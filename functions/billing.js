// Planes, precios, descuentos y cambios de plan. Solo cálculos: no lee ni escribe en la base ni llama a Mercado Pago.
// Pruebas: npm test (functions/test/billing.test.js)
const { FieldValue, Timestamp } = require("firebase-admin/firestore");

// ══════════════════════════════════════════════════════════════
//  PLANES = niveles × períodos (appConfig/plans). Misma lógica que Js/benefits-config.js
//  { tiers: [{ id, label, monthlyPrice, benefits, recommended }],
//    periods: { monthly|quarterly|annual|biennial: { discount (%), enabled } } }
// ══════════════════════════════════════════════════════════════
const PERIODS_DEFAULT = {
    monthly:   { label: "Mensual",    months: 1,  discount: 0,  enabled: true },
    quarterly: { label: "Trimestral", months: 3,  discount: 10, enabled: true },
    annual:    { label: "Anual",      months: 12, discount: 20, enabled: true },
    biennial:  { label: "Bienal",     months: 24, discount: 30, enabled: true },
};
const PERIOD_ORDER = ["monthly", "quarterly", "annual", "biennial"];
const TRIAL_DAYS   = 14;
const DAY_MS       = 24 * 3600 * 1000;
const MIN_CHARGE   = 100;   // ARS: una mejora más barata que esto se aplica sin cobrar

function normalizePlans(data) {
    data = data || {};
    let tiers = Array.isArray(data.tiers) ? data.tiers : (data.list || [])
        .filter(p => !p.durationDays || Number(p.durationDays) <= 31)
        .map(p => ({ id: p.id, label: p.label, monthlyPrice: Number(p.price) || 0, benefits: p.benefits || null, recommended: !!p.recommended }));
    tiers = tiers.map(t => ({ ...t, monthlyPrice: Number(t.monthlyPrice) || 0 }));
    const periods = {};
    PERIOD_ORDER.forEach(id => {
        const d = PERIODS_DEFAULT[id], c = (data.periods || {})[id] || {};
        periods[id] = {
            label: d.label, months: d.months,
            discount: Math.min(Math.max(Number(c.discount ?? d.discount) || 0, 0), 90),
            enabled: id === "monthly" ? true : (c.enabled ?? d.enabled) !== false,
        };
    });
    return { tiers, periods };
}

const periodPrice = (tier, periodId, cfg) => {
    const p = cfg.periods[periodId] || cfg.periods.monthly;
    return Math.round(tier.monthlyPrice * p.months * (1 - p.discount / 100));
};
const addMonths   = (ms, n) => { const d = new Date(ms); d.setMonth(d.getMonth() + n); return d.getTime(); };
// La duración va en meses. Los cupones viejos en días cubren meses enteros (14 días = 1 mes, 45 días = 2 meses)
const durationMonths = d => d.unit === "days" ? Math.max(1, Math.ceil(d.value / 31)) : d.value;
const addDuration = (ms, d) => addMonths(ms, durationMonths(d));

// ── Descuentos (cupones de %) ─────────────────────────────────
// subscription.discount: { code, percent, duration: { value, unit: months }, planIds: [...]|null, from, until }
//  - La duración empieza con el primer cobro con descuento (from/until se completan ahí), no al canjear.
//  - Se descuentan meses enteros (durationMonths): el mensual paga el % completo en cada mes cubierto, y 30 % por
//    6 meses en un plan anual rebaja 6 de los 12 meses.
//  - No se acumula con el descuento por período (trimestral, anual…): en cada mes rige el mayor de los dos.
// Misma cuenta en Js/benefits-config.js (para mostrarla); el monto que se cobra es siempre el de acá.
const toMs = v => v?.toMillis?.() || (typeof v === "number" ? v : 0);

function activeDiscount(sub, now) {
    const d = sub?.discount;
    if (!d || !(d.percent > 0)) return null;
    const from = toMs(d.from);
    return from && addDuration(from, d.duration) <= now ? null : d;
}

// Precio de lista de un nivel: { tierId, monthly, months, periodDiscount }
const listPrice = (tier, periodId, cfg) => {
    const p = cfg.periods[periodId] || cfg.periods.monthly;
    return { tierId: tier.id, monthly: tier.monthlyPrice, months: p.months, periodDiscount: p.discount };
};

// Cómo se arma un cobro hecho en la fecha `at`: [{ months, percent, amount }], los meses con cupón primero
function priceParts(lp, discount, at) {
    const pd = lp.periodDiscount || 0, part = (months, percent) => ({ months, percent, amount: Math.round(lp.monthly * months * (100 - percent) / 100) });
    let covered = 0;
    if (discount && discount.percent > pd && (!discount.planIds?.length || discount.planIds.includes(lp.tierId))) {
        const from = toMs(discount.from) || at, until = addDuration(from, discount.duration);
        // Un mes está cubierto si el descuento abarca su mayor parte (los cobros se corren unas horas o días)
        for (let m = 0; m < lp.months; m++) {
            const a = addMonths(at, m), b = addMonths(at, m + 1);
            if ((Math.min(b, until) - Math.max(a, from)) / (b - a) > 0.5) covered++;
        }
    }
    return [...(covered ? [part(covered, discount.percent)] : []), ...(covered < lp.months ? [part(lp.months - covered, pd)] : [])];
}
const priceFor = (lp, discount, at) => priceParts(lp, discount, at).reduce((s, p) => s + p.amount, 0);

// Débito automático: si un cobro falla (o el primero todavía no llegó), el plan sigue activo
// estos días después del vencimiento mientras la suscripción de MP siga autorizada.
const GRACE_MS = 5 * 24 * 3600 * 1000;

// Suscripción efectiva: un cambio programado (downgrade / cambio de período) rige desde su fecha
function effectiveSub(sub, now) {
    sub = sub || {};
    const ms = v => v?.toMillis?.() || 0;
    let planType = sub.planType, period = sub.period || "monthly", scheduled = sub.scheduled || null, due = false;
    if (scheduled && ms(scheduled.startsAt) <= now) { planType = scheduled.planType; period = scheduled.period || period; scheduled = null; due = true; }
    const paidUntil = ms(sub.paidUntil), trialEndsAt = ms(sub.trialEndsAt);
    const billingOn = sub.billing?.status === "authorized";
    // Vencido hace menos de 5 días con débito automático activo: en gracia (esperando el cobro)
    const inGrace   = billingOn && sub.status === "active" && paidUntil <= now && paidUntil + GRACE_MS > now;
    // Terminó la prueba con la suscripción ya autorizada: activo mientras llega el primer cobro
    const trialToPaid = billingOn && sub.status === "trial" && trialEndsAt <= now && trialEndsAt + GRACE_MS > now;
    return {
        active: (sub.status === "active" && paidUntil > now) || inGrace || trialToPaid,
        trial:  sub.status === "trial" && trialEndsAt > now,
        pastDue: inGrace || trialToPaid, billingOn,
        planType, period, scheduled, scheduledDue: due, paidUntil: trialToPaid ? trialEndsAt : paidUntil, trialEndsAt,
        scheduledStart: scheduled ? ms(scheduled.startsAt) : 0,
    };
}

// Qué significa comprar tierId + periodId para esta suscripción y cuánto cuesta:
//  - sin plan / en prueba / vencido → "new": arranca ya (o al terminar la prueba)
//  - activo y nivel más caro        → "upgrade": rige ya; paga la diferencia por los días que le quedan
//  - activo y mismo nivel o más barato, o cambio de período → "renew": se suma al final; si cambia
//    de nivel o período, el cambio queda programado para cuando termina lo ya pagado
function quotePurchase(sub, cfg, tierId, periodId, now) {
    const tier = cfg.tiers.find(t => t.id === tierId);
    if (!tier || !(tier.monthlyPrice > 0)) return { error: "Plan inexistente" };
    const per = cfg.periods[periodId];
    if (!per || !per.enabled) return { error: "Período no disponible" };
    const e = effectiveSub(sub, now);
    const discount = activeDiscount(sub, now);
    if (e.active) {
        const cur = cfg.tiers.find(t => t.id === e.planType);
        if (cur && tierId !== e.planType && tier.monthlyPrice > cur.monthlyPrice) {
            // Con el cobro del período en curso sin acreditar no hay días pagados sobre los que calcular la diferencia
            if (e.pastDue) return { error: "Todavía no se acreditó el cobro de tu plan actual. Cuando Mercado Pago lo confirme, vas a poder mejorar el plan." };
            // Diferencia entre lo que cuesta este período con cada plan, por la parte que falta usar
            const curEnd = e.scheduled ? e.scheduledStart : e.paidUntil;   // hasta cuándo dura el nivel actual
            const start  = addMonths(curEnd, -PERIODS_DEFAULT[e.period].months);
            const diff   = priceFor(listPrice(tier, e.period, cfg), discount, start)
                         - priceFor(agreedPrice(sub.billing, cur, e.period, cfg), discount, start);
            const amount = Math.max(0, Math.round(diff * Math.max(0, curEnd - now) / (curEnd - start)));
            return { kind: "upgrade", tier, period: e.period, amount, until: curEnd, from: cur };
        }
        if (e.scheduled && (e.scheduled.planType !== tierId || (e.scheduled.period || e.period) !== periodId)) {
            return { error: "Ya tenés un cambio de plan programado. Podés renovar con ese mismo plan o escribirnos desde Soporte." };
        }
        return { kind: "renew", tier, period: periodId, amount: priceFor(listPrice(tier, periodId, cfg), discount, e.paidUntil), startsAt: e.paidUntil };
    }
    const startsAt = e.trial ? Math.max(now, e.trialEndsAt) : now;   // en prueba: lo pago empieza cuando termina la prueba
    return { kind: "new", tier, period: periodId, amount: priceFor(listPrice(tier, periodId, cfg), discount, startsAt), startsAt };
}

// Precio pactado: quien ya tiene débito automático sigue con el precio con el que contrató, aunque cambie la lista
// (un aumento se avisa antes y se aplica aparte). Para otro nivel o período, el de lista.
function agreedPrice(billing, tier, periodId, cfg) {
    const lp = listPrice(tier, periodId, cfg);
    return billing?.tierId === tier.id && billing.period === periodId && billing.monthlyPrice > 0
        ? { ...lp, monthly: billing.monthlyPrice, periodDiscount: billing.periodDiscount || 0 } : lp;
}

// Próximo débito automático: cuándo es, de qué plan y cuánto. null si no hay débito o ya está en proceso de cobro
function nextCharge(sub, cfg, now) {
    const b = sub?.billing;
    if (b?.status !== "authorized" || !b.preapprovalId) return null;
    const at = sub.status === "trial" ? toMs(sub.trialEndsAt) : toMs(sub.paidUntil);
    if (at <= now) return null;
    const tierId = sub.scheduled ? sub.scheduled.planType : sub.planType;
    const period = (sub.scheduled && sub.scheduled.period) || sub.period || "monthly";
    const tier   = cfg.tiers.find(t => t.id === tierId);
    if (!tier || period !== b.period) return null;
    const lp = agreedPrice(b, tier, period, cfg);
    const discount = activeDiscount(sub, now);
    return { at, tier, period, lp, discount, amount: priceFor(lp, discount, at) };
}

// Campos de subscription a escribir (merge) para aplicar una compra ya pagada (o un cupón)
function purchaseFields(sub, q, now) {
    const e = effectiveSub(sub, now);
    const del = FieldValue.delete();
    if (q.kind === "upgrade") {
        // Un cambio programado que todavía no se pagó queda sin efecto: el próximo débito es del plan mejorado
        // (si el cambio era de período, se respeta el período). Si ese tramo ya está pago (cupón), se conserva.
        let scheduled = e.scheduledDue ? del : undefined;
        if (e.scheduled && e.scheduledStart >= e.paidUntil - DAY_MS) {
            const per = e.scheduled.period || e.period;
            scheduled = per === e.period ? del : { planType: q.tier.id, period: per, startsAt: Timestamp.fromMillis(e.scheduledStart) };
        }
        return {
            status: "active", planType: q.tier.id, period: e.period, paidUntil: Timestamp.fromMillis(e.paidUntil),
            ...(scheduled !== undefined && { scheduled }),
        };
    }
    const months = PERIODS_DEFAULT[q.period].months;
    if (q.kind === "renew" && e.active) {
        const base = e.paidUntil;
        const change = !e.scheduled && (q.tier.id !== e.planType || q.period !== e.period);
        return {
            status: "active", planType: e.planType, period: e.period,
            paidUntil: Timestamp.fromMillis(addMonths(base, months)),
            ...(change ? { scheduled: { planType: q.tier.id, period: q.period, startsAt: Timestamp.fromMillis(base) } }
                       : e.scheduledDue ? { scheduled: del } : {}),
        };
    }
    // Nuevo (o "renovación" de algo que ya venció)
    const start = e.trial ? Math.max(now, e.trialEndsAt) : now;
    return {
        status: "active", planType: q.tier.id, period: q.period,
        paidUntil: Timestamp.fromMillis(addMonths(start, months)), scheduled: del,
    };
}

module.exports = {
    PERIODS_DEFAULT, PERIOD_ORDER, TRIAL_DAYS, MIN_CHARGE, GRACE_MS, DAY_MS, addMonths, addDuration, durationMonths, normalizePlans,
    listPrice, priceFor, priceParts, periodPrice, activeDiscount, effectiveSub, quotePurchase, purchaseFields, nextCharge,
};
