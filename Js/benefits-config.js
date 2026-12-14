// Js/benefits-config.js — Definición de beneficios por plan (compartido entre admin, superadmin, checkout, dashboard)

const BENEFITS_CONFIG = [
    { id: 'restaurants',    label: 'Restaurantes',              type: 'number', options: [1, 3, 5, 10] },
    { id: 'menu_bg',        label: 'Imagen de fondo del menú',  type: 'bool' },
    { id: 'page_bg',        label: 'Imagen de fondo de página', type: 'bool' },
    { id: 'extra_fonts',    label: 'Tipografías premium',       type: 'bool' },
    { id: 'descriptions',   label: 'Descripción de productos',  type: 'bool' },
    { id: 'extra_sections', label: 'Secciones adicionales',     type: 'bool' },
    { id: 'socials',        label: 'Redes sociales',            type: 'bool' },
    // optIn: solo habilitado si el plan lo marca explícitamente (los planes viejos no lo heredan)
    { id: 'table_orders',   label: 'Pedidos desde la mesa (QR/NFC)', type: 'bool', optIn: true },
    { id: 'section_layouts', label: 'Diseños de sección (texto + texto, imagen a lo ancho)', type: 'bool', optIn: true },
    { id: 'bulk_prices',     label: 'Subir o bajar todos los precios juntos ($ o %)', type: 'bool', optIn: true },
    // Para cadenas (los controla el servidor: OPT_IN en functions/chains.js)
    { id: 'multi_menu',       label: 'Copiar el menú y los precios a todos tus locales', type: 'bool', optIn: true },
    { id: 'sales_stats',      label: 'Estadísticas de ventas y comparación entre locales', type: 'bool', optIn: true },
    { id: 'priority_support', label: 'Soporte prioritario', type: 'bool', optIn: true },
];

// ══════════════════════════════════════════════════════════════
//  PLANES = niveles × períodos  (appConfig/plans)
//  { tiers:   [{ id, label, monthlyPrice, benefits, recommended }],
//    periods: { monthly|quarterly|annual|biennial: { discount (%), enabled } } }
//  Precio de un período = precio mensual × meses × (1 − descuento).
//  La misma lógica está en functions/index.js (el servidor es el que cobra).
// ══════════════════════════════════════════════════════════════
const PERIODS_DEFAULT = {
    monthly:   { label: 'Mensual',    months: 1,  discount: 0,  enabled: true },
    quarterly: { label: 'Trimestral', months: 3,  discount: 10, enabled: true },
    annual:    { label: 'Anual',      months: 12, discount: 20, enabled: true },
    biennial:  { label: 'Bienal',     months: 24, discount: 30, enabled: true },
};
const PERIOD_ORDER = ['monthly', 'quarterly', 'annual', 'biennial'];
const TRIAL_DAYS = 14;
const GRACE_DAYS = 5;   // débito automático fallido: días de gracia antes de bloquear la edición (igual que GRACE_MS en functions)
const MP_SUBSCRIPTIONS_URL = 'https://www.mercadopago.com.ar/subscriptions';   // donde el cliente cambia la tarjeta

// Acepta el formato nuevo (tiers) o el viejo (list con precio y duración por plan)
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
            enabled: id === 'monthly' ? true : (c.enabled ?? d.enabled) !== false,
        };
    });
    return { tiers, periods };
}
const periodPrice   = (tier, periodId, cfg) => { const p = cfg.periods[periodId] || cfg.periods.monthly; return Math.round(tier.monthlyPrice * p.months * (1 - p.discount / 100)); };
const periodMonthly = (tier, periodId, cfg) => Math.round(periodPrice(tier, periodId, cfg) / (cfg.periods[periodId] || cfg.periods.monthly).months);
const periodSavings = (tier, periodId, cfg) => tier.monthlyPrice * (cfg.periods[periodId] || cfg.periods.monthly).months - periodPrice(tier, periodId, cfg);

// ── Cupones de descuento (subscription.discount) ──────────────
// { code, percent, duration: { value, unit: months }, planIds, from, until }. Misma cuenta que functions/billing.js
// (el monto que se cobra lo calcula siempre el servidor): se rebajan los meses enteros que cubre el cupón y
// no se acumula con el descuento por período (rige el mayor de los dos).
const _addMonths   = (ms, n) => { const d = new Date(ms); d.setMonth(d.getMonth() + n); return d.getTime(); };
// La duración va en meses. Los cupones viejos en días cubren meses enteros (14 días = 1 mes, 45 días = 2 meses)
const durationMonths = d => d.unit === 'days' ? Math.max(1, Math.ceil(d.value / 31)) : d.value;
const monthsText     = n => `${n} ${n === 1 ? 'mes' : 'meses'}`;
const _addDuration = (ms, d) => _addMonths(ms, durationMonths(d));
const _tsMs        = v => v?.toMillis?.() ?? (v?.seconds != null ? v.seconds * 1000 : (typeof v === 'number' ? v : 0));

// Descuento vigente o esperando el primer cobro (null si no hay o ya terminó)
function discountInfo(sub, now = Date.now()) {
    const d = sub?.discount;
    if (!d || !(d.percent > 0)) return null;
    const from = _tsMs(d.from), until = from ? _addDuration(from, d.duration) : 0;
    return until && until <= now ? null : { ...d, from, until };
}
// Cómo se arma un cobro: [{ months, percent, amount }], los meses con cupón primero
function priceParts(tier, periodId, cfg, discount, at) {
    const p = cfg.periods[periodId] || cfg.periods.monthly;
    const part = (months, percent) => ({ months, percent, amount: Math.round(tier.monthlyPrice * months * (100 - percent) / 100) });
    let covered = 0;
    if (discount && discount.percent > p.discount && (!discount.planIds?.length || discount.planIds.includes(tier.id))) {
        const from = discount.from || at, until = _addDuration(from, discount.duration);
        for (let m = 0; m < p.months; m++) {
            const a = _addMonths(at, m), b = _addMonths(at, m + 1);
            if ((Math.min(b, until) - Math.max(a, from)) / (b - a) > 0.5) covered++;
        }
    }
    return [...(covered ? [part(covered, discount.percent)] : []), ...(covered < p.months ? [part(p.months - covered, p.discount)] : [])];
}
const discountedPrice = (tier, periodId, cfg, discount, at) => priceParts(tier, periodId, cfg, discount, at).reduce((s, p) => s + p.amount, 0);

// Estado efectivo de users/{uid}.subscription:
//  trial (14 días con todo) · active (con su nivel; un cambio programado se aplica al llegar su fecha)
//  · expired · none (nunca tuvo plan) · pending (pago en proceso) · blocked
function subscriptionInfo(sub, cfg, now = Date.now()) {
    sub = sub || {};
    const ms = v => v?.toMillis?.() ?? (v?.seconds != null ? v.seconds * 1000 : (typeof v === 'number' ? v : 0));
    const days = until => Math.max(0, Math.ceil((until - now) / 864e5));
    if (sub.status === 'blocked') return { state: 'blocked' };
    if (sub.status === 'pending_payment') return { state: 'pending' };
    // Débito automático (Mercado Pago Suscripciones): si un cobro falla o todavía no llegó,
    // el plan sigue activo GRACE_DAYS días después del vencimiento
    const b = sub.billing || null;
    const billing = b ? { status: b.status, amount: b.amount, period: b.period, tierId: b.tierId,
                          lastFailureAt: ms(b.lastFailureAt), authorized: b.status === 'authorized' } : null;
    const graceEnd = until => until + GRACE_DAYS * 864e5;
    if (sub.status === 'trial') {
        const until = ms(sub.trialEndsAt);
        if (until > now) return { state: 'trial', until, daysLeft: days(until), benefits: null, billing,
                                  nextPlan: billing?.authorized ? cfg.tiers.find(t => t.id === sub.planType) || null : null };
        // Terminó la prueba con la suscripción ya autorizada: activo mientras llega el primer cobro
        if (billing?.authorized && graceEnd(until) > now) {
            const tier = cfg.tiers.find(t => t.id === sub.planType) || null;
            return { state: 'active', until, daysLeft: 0, tierId: sub.planType, tier, period: sub.period || 'monthly', scheduled: null,
                     benefits: tier ? (tier.benefits || null) : null, billing, pastDue: true, firstCharge: true, graceUntil: graceEnd(until) };
        }
        return { state: 'expired', wasTrial: true, until };
    }
    if (sub.status === 'active') {
        const until = ms(sub.paidUntil);
        const inGrace = until && until <= now && billing?.authorized && graceEnd(until) > now;
        if (until && until <= now && !inGrace) return { state: 'expired', until, tierId: sub.planType, tier: cfg.tiers.find(t => t.id === sub.planType) || null };
        let tierId = sub.planType, period = sub.period || 'monthly', scheduled = sub.scheduled || null;
        if (scheduled && ms(scheduled.startsAt) <= now) { tierId = scheduled.planType; period = scheduled.period || period; scheduled = null; }
        const tier = cfg.tiers.find(t => t.id === tierId) || null;
        return {
            state: 'active', until, daysLeft: until ? days(until) : null, tierId, tier, period,
            scheduled: scheduled ? { ...scheduled, startsAt: ms(scheduled.startsAt), tier: cfg.tiers.find(t => t.id === scheduled.planType) || null } : null,
            benefits: tier ? (tier.benefits || null) : null, coupon: sub.coupon || null,
            billing, pastDue: !!inGrace, firstCharge: !!inGrace && !ms(b?.lastChargeAt), graceUntil: inGrace ? graceEnd(until) : null,
        };
    }
    return { state: 'none', trialAvailable: !sub.trialUsed };
}

// Pide al servidor la prueba gratis de 14 días (solo una vez por cuenta). Devuelve la suscripción nueva o null.
async function startTrialIfAvailable(user) {
    try {
        const token = await user.getIdToken();
        const r = await fetch('https://us-central1-maldito-cafe.cloudfunctions.net/startTrial', {
            method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: '{}',
        });
        const data = await r.json().catch(() => ({}));
        return r.ok && data.subscription ? data.subscription : null;
    } catch { return null; }
}

// Devuelve el objeto benefits del plan que coincide con planType, o null si no se encuentra
// (plans puede ser la lista de niveles o la lista vieja)
function getPlanBenefits(plans, planType) {
    if (!plans || !planType) return null;
    const plan = plans.find(p => p.id === planType);
    return plan?.benefits ?? null;
}

// true si el beneficio está habilitado (benefits=null = acceso total, ej: superadmin)
function hasBenefit(benefits, id) {
    if (!benefits) return true;
    if (id === 'restaurants') return benefits.restaurants || 1;
    if (BENEFITS_CONFIG.find(b => b.id === id)?.optIn) return benefits[id] === true;
    return benefits[id] !== false;
}

// Límite de restaurantes para el plan (Infinity si no hay benefits definidos)
function getRestaurantLimit(benefits) {
    if (!benefits) return Infinity;
    return benefits.restaurants || 1;
}
