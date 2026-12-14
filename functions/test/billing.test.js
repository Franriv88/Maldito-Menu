// Pruebas de planes, cupones y cambios de plan con Firestore y Mercado Pago simulados: npm test
const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");
const { FieldValue, Timestamp } = require("firebase-admin/firestore");
const axios = require("axios");

const DAY = 864e5;
let NOW = Date.UTC(2027, 2, 1, 12);
Date.now = () => NOW;

// ── Firestore en memoria ──
const store = new Map();
const isPlain = v => v && typeof v === "object" && Object.getPrototypeOf(v) === Object.prototype;
const isDel = v => v instanceof FieldValue && v.isEqual(FieldValue.delete());
const isTs  = v => v instanceof FieldValue && v.isEqual(FieldValue.serverTimestamp());
function merge(into, from) {
    for (const [k, v] of Object.entries(from)) {
        if (isDel(v)) delete into[k];
        else if (isTs(v)) into[k] = Timestamp.fromMillis(NOW);
        else if (isPlain(v)) into[k] = merge(isPlain(into[k]) ? into[k] : {}, v);
        else into[k] = v;
    }
    return into;
}
let auto = 0;
const ref = path => ({
    id: path.split("/").pop(), path,
    get: async () => ({ exists: store.has(path), id: path.split("/").pop(), ref: ref(path), data: () => store.get(path) && merge({}, store.get(path)) }),
    set: async (d, o) => { store.set(path, merge(o?.merge ? merge({}, store.get(path) || {}) : {}, d)); },
});
const fakeDb = {
    collection: c => ({
        doc: id => ref(`${c}/${id || "auto" + ++auto}`),
        where: (f, _, v) => ({ limit: () => ({ get: async () => {
            const docs = [...store].filter(([k, d]) => k.startsWith(c + "/") && d[f] === v).map(([k, d]) => ({ id: k.split("/")[1], exists: true, data: () => d }));
            return { docs, empty: !docs.length };
        } }) }),
    }),
    runTransaction: async fn => {
        const writes = [];
        const r = await fn({ get: r => r.get(), set: (r, d, o) => writes.push([r, d, o]) });
        for (const [r2, d, o] of writes) await r2.set(d, o);
        return r;
    },
};

// ── Mercado Pago simulado ──
const mp = { pre: {}, plan: {}, pay: {}, prefs: [], failPut: false, planOnly: false };
axios.post = async (url, body) => {
    if (url.endsWith("/preapproval_plan")) { const id = "plan" + (Object.keys(mp.plan).length + 1); mp.plan[id] = { id, ...body }; return { data: { id, init_point: "mp://" + id } }; }
    if (url.endsWith("/checkout/preferences")) { mp.prefs.push(body); return { data: { init_point: "mp://pref" } }; }
    throw new Error("POST " + url);
};
axios.put = async (url, body) => {
    if (mp.failPut) throw new Error("MP caído");
    if (url.includes("/preapproval_plan/")) {
        const id = url.split("/").pop(), n = body.auto_recurring.transaction_amount;
        for (const p of Object.values(mp.pre)) if (p.preapproval_plan_id === id) p.auto_recurring.transaction_amount = n;
        return { data: {} };
    }
    if (mp.planOnly && body.auto_recurring) throw new Error("monto definido por el plan");
    const p = mp.pre[url.split("/").pop()];
    if (body.status) p.status = body.status;
    if (body.auto_recurring) Object.assign(p.auto_recurring, body.auto_recurring);
    return { data: p };
};
// El cliente autoriza el link del plan con su cuenta de MP: recién ahí existe la suscripción (sin external_reference)
function authorize(planId) {
    const id = "pre" + (Object.keys(mp.pre).length + 1), { reason, auto_recurring } = mp.plan[planId];
    mp.pre[id] = { id, preapproval_plan_id: planId, reason, auto_recurring: { ...auto_recurring }, status: "authorized", payer_email: "otro@mail.com" };
    return id;
}
axios.get = async url => {
    if (url.includes("/preapproval/search")) return { data: { results: Object.values(mp.pre).filter(p => p.preapproval_plan_id === new URL(url).searchParams.get("preapproval_plan_id")) } };
    const id = url.split("/").pop(); return { data: url.includes("/preapproval/") ? mp.pre[id] : mp.pay[id] }; };

const load = Module._load;
Module._load = function (name, ...r) {
    if (name === "firebase-admin/app") return { initializeApp() {} };
    if (name === "firebase-admin/auth") return { getAuth: () => ({ verifyIdToken: async t => ({ uid: t, email: `${t}@mail.com` }) }) };
    if (name === "firebase-admin/firestore") return { ...load.call(this, name, ...r), FieldValue, Timestamp, getFirestore: () => fakeDb };
    if (name === "firebase-functions/v2/https") return { onRequest: (_, fn) => fn || _ };
    if (name === "firebase-functions/v2/firestore") return { onDocumentWritten: (_, fn) => fn };
    return load.call(this, name, ...r);
};
const fns = require("../index.js");
const { priceFor, listPrice, addMonths } = require("../billing.js");

async function call(name, uid, body = {}, extra = {}) {
    const out = { code: 200 };
    const res = { status(c) { out.code = c; return this; }, json(d) { out.body = d; }, send(d) { out.body = d; } };
    await fns[name]({ method: "POST", headers: { authorization: `Bearer ${uid}` }, query: {}, body, ...extra }, res);
    return out;
}
const hook = (type, id) => call("mpWebhook", "mp", { type, data: { id } });
const sub  = uid => store.get(`users/${uid}`).subscription;
const at   = v => v.toMillis();

const PLANS = {
    tiers: [{ id: "bas", label: "BÁSICO", monthlyPrice: 18000 }, { id: "std", label: "STANDARD", monthlyPrice: 28000 }, { id: "ult", label: "ULTRA", monthlyPrice: 48000 }],
    periods: { monthly: {}, quarterly: { discount: 5 }, annual: { discount: 15 }, biennial: { enabled: false } },
};
function reset() {
    store.clear(); NOW = Date.UTC(2027, 2, 1, 12); payN = 1000;
    Object.assign(mp, { pre: {}, plan: {}, pay: {}, prefs: [], failPut: false, planOnly: false });
    store.set("appConfig/plans", structuredClone(PLANS));
    store.set("appConfig/coupons", { list: [
        { code: "LANZA30", type: "discount", percent: 30, duration: { value: 6, unit: "months" }, usesMax: 2, usesCount: 0, active: true },
        { code: "SOLOULT", type: "discount", percent: 50, duration: { value: 1, unit: "months" }, planIds: ["ult"], usesMax: 0, active: true },
        { code: "VENCIDO", type: "discount", percent: 30, duration: { value: 1, unit: "months" }, usesMax: 0, active: true, expiresAt: 5 },
        { code: "REGALO", planId: "std", period: "monthly", usesMax: 0, active: true },
    ] });
    store.set("users/ana", { email: "ana@mail.com", subscription: {} });
}
let payN = 1000;
// MP cobra el débito: usa el monto que tenga la suscripción en ese momento
async function charge(preId) {
    const id = String(++payN), p = mp.pre[preId], amount = p.auto_recurring.transaction_amount;
    mp.pay[id] = { id, status: "approved", transaction_amount: p.auto_recurring.transaction_amount, external_reference: p.external_reference, metadata: { preapproval_id: preId }, payer: {} };
    const r = await hook("payment", id);
    return { id, amount, code: r.code };
}
async function subscribe(planId, period = "monthly") {
    const r = await call("subscribe", "ana", { planId, period });
    assert.equal(r.code, 200, JSON.stringify(r.body));
    if (r.body.changed) return null;
    const id = authorize(r.body.url.replace("mp://", ""));
    assert.equal((await hook("subscription_preapproval", id)).code, 200);
    return id;
}
async function payUpgrade(planId) {
    const r = await call("createPayment", "ana", { planId, period: "monthly" });
    assert.equal(r.code, 200, JSON.stringify(r.body));
    if (r.body.applied) return r.body;
    const pref = mp.prefs.at(-1), id = String(++payN);
    mp.pay[id] = { id, status: "approved", transaction_amount: pref.items[0].unit_price, external_reference: pref.external_reference, payer: {} };
    return { ...r.body, payId: id, res: await hook("payment", id) };
}

test("precio con cupón: solo los meses cubiertos, sin acumular con el descuento anual", () => {
    const cfg = { periods: { monthly: { months: 1, discount: 0 }, annual: { months: 12, discount: 15 } } };
    const t = { id: "bas", monthlyPrice: 18000 }, d = (value, unit, percent = 30) => ({ percent, duration: { value, unit } });
    assert.equal(priceFor(listPrice(t, "monthly", cfg), d(6, "months"), NOW), 12600);
    assert.equal(priceFor(listPrice(t, "annual", cfg), d(6, "months"), NOW), 6 * 12600 + 6 * 15300);
    assert.equal(priceFor(listPrice(t, "annual", cfg), d(12, "months", 10), NOW), 12 * 15300);
});

test("tabla de precios: sin cupón, y 90 % por 14 días / 1 mes / 6 meses; el cliente calcula lo mismo", () => {
    const web = new Function(require("fs").readFileSync(require("path").join(__dirname, "../../Js/benefits-config.js"), "utf8") + ";return { normalizePlans, discountedPrice, priceParts }")();
    const cfg = web.normalizePlans(PLANS), c = (value, unit) => ({ percent: 90, duration: { value, unit }, planIds: ["std"] });
    const none = { bas: [18000, 51300, 183600], std: [28000, 79800, 285600], ult: [48000, 136800, 489600] };
    const cases = [[null, none], [c(14, "days"), { ...none, std: [2800, 2800 + 53200, 2800 + 11 * 23800] }], [c(1, "months"), { ...none, std: [2800, 56000, 264600] }],
        [c(45, "days"), { ...none, std: [2800, 5600 + 26600, 5600 + 238000] }], [c(6, "months"), { ...none, std: [2800, 8400, 16800 + 6 * 23800] }], [c(12, "months"), { ...none, std: [2800, 8400, 33600] }]];
    for (let day = 0; day < 365; day++) {
        const when = NOW + day * DAY;
        for (const [coupon, want] of cases) for (const t of cfg.tiers) ["monthly", "quarterly", "annual"].forEach((p, i) => {
            assert.equal(priceFor(listPrice(t, p, cfg), coupon, when), want[t.id][i], `${t.id} ${p} ${JSON.stringify(coupon)} día ${day}`);
            assert.equal(web.discountedPrice(t, p, cfg, coupon, when), want[t.id][i]);
        });
    }
});

test("cupón de 90 % por 14 días: el primer mes entero con 90 % y el segundo a precio normal", async () => {
    reset();
    store.get("appConfig/coupons").list.push({ code: "FRAN", type: "discount", percent: 90, duration: { value: 14, unit: "days" }, planIds: ["std"], usesMax: 0, active: true });
    await call("redeemCoupon", "ana", { code: "FRAN" });
    const q = (await call("subscribe", "ana", { planId: "std", period: "quarterly", preview: true })).body;
    assert.equal(q.amount, 56000); assert.deepEqual(q.parts, [{ months: 1, percent: 90, amount: 2800 }, { months: 2, percent: 5, amount: 53200 }]);
    const id = await subscribe("std"), paid = [];
    for (let i = 0; i < 3; i++) { paid.push((await charge(id)).amount); NOW = at(sub("ana").paidUntil); }
    assert.deepEqual(paid, [2800, 28000, 28000]);
});

test("cupón 30 % por 6 meses: 6 cobros con descuento y el 7.º a precio normal", async () => {
    reset();
    assert.equal((await call("redeemCoupon", "ana", { code: "lanza30" })).code, 200);
    assert.match((await call("redeemCoupon", "ana", { code: "SOLOULT" })).body.error, /descuento activo/);
    const q = (await call("subscribe", "ana", { planId: "bas", period: "monthly", preview: true })).body;
    assert.equal(q.amount, 12600); assert.equal(q.fullAmount, 18000); assert.equal(q.discount.percent, 30);
    const id = await subscribe("bas"), paid = [];
    for (let i = 0; i < 8; i++) { paid.push((await charge(id)).amount); NOW = at(sub("ana").paidUntil); }
    assert.deepEqual(paid, [12600, 12600, 12600, 12600, 12600, 12600, 18000, 18000]);
});

test("cupón durante la prueba: la duración corre desde el primer cobro", async () => {
    reset();
    await call("startTrial", "ana"); await call("redeemCoupon", "ana", { code: "LANZA30" });
    const id = await subscribe("std");
    assert.equal(mp.pre[id].auto_recurring.transaction_amount, 19600);
    assert.equal(at(sub("ana").discount.from), at(sub("ana").trialEndsAt));
    // Cambia de idea durante la prueba: empieza con el plan nuevo, sin programar nada
    assert.equal(await subscribe("bas"), null);
    assert.equal(mp.pre[id].auto_recurring.transaction_amount, 12600);
    assert.equal(sub("ana").scheduled, undefined);
    NOW = at(sub("ana").trialEndsAt); await charge(id);
    assert.equal(sub("ana").planType, "bas"); assert.equal(sub("ana").status, "active");
});

test("cupón con el débito ya activo: rebaja desde el próximo cobro; límites de uso, plan y vencimiento", async () => {
    reset();
    const id = await subscribe("bas"); await charge(id);
    assert.match((await call("redeemCoupon", "ana", { code: "VENCIDO" })).body.error, /vencido/);
    await call("redeemCoupon", "ana", { code: "LANZA30" });
    assert.equal(mp.pre[id].auto_recurring.transaction_amount, 12600);
    assert.equal(at(sub("ana").discount.from), at(sub("ana").paidUntil));
    store.set("users/b", { subscription: {} }); store.set("users/c", { subscription: {} });
    assert.equal((await call("redeemCoupon", "b", { code: "LANZA30" })).code, 200);
    assert.match((await call("redeemCoupon", "c", { code: "LANZA30" })).body.error, /límite/);
    await call("redeemCoupon", "c", { code: "SOLOULT" });
    const prev = async planId => (await call("subscribe", "c", { planId, period: "monthly", preview: true })).body.amount;
    assert.equal(await prev("bas"), 18000); assert.equal(await prev("ult"), 24000);
});

test("cupón de regalo: sigue funcionando", async () => {
    reset();
    assert.equal((await call("redeemCoupon", "ana", { code: "REGALO" })).body.plan, "STANDARD");
    assert.equal(sub("ana").planType, "std"); assert.equal(at(sub("ana").paidUntil), addMonths(NOW, 1));
});

test("mejora: cobra la diferencia por los días que quedan y sube el próximo débito", async () => {
    reset();
    const id = await subscribe("bas"); await charge(id);
    const end = at(sub("ana").paidUntil), start = addMonths(end, -1);
    NOW = start + 10 * DAY;
    const r = await payUpgrade("std");
    assert.equal(r.amount, Math.round(10000 * (end - NOW) / (end - start)));
    assert.equal(sub("ana").planType, "std"); assert.equal(at(sub("ana").paidUntil), end);
    assert.equal(mp.pre[id].auto_recurring.transaction_amount, 28000);
    await hook("payment", r.payId);   // aviso repetido
    assert.equal(sub("ana").planType, "std");
    NOW = end; assert.equal((await charge(id)).amount, 28000); assert.equal(sub("ana").planType, "std");
});

test("mejora el primer día nunca cuesta más que la diferencia de un mes; con cupón, la diferencia también baja", async () => {
    reset();
    await call("redeemCoupon", "ana", { code: "LANZA30" });
    const id = await subscribe("bas"); await charge(id);
    const q = (await call("createPayment", "ana", { planId: "std", preview: true })).body;
    assert.ok(q.amount <= 7000 && q.amount > 6990, String(q.amount));
    await payUpgrade("std");
    assert.equal(mp.pre[id].auto_recurring.transaction_amount, 19600);
});

test("baja: sigue el plan pagado hasta el vencimiento y el período siguiente cobra el plan menor", async () => {
    reset();
    const id = await subscribe("ult"); await charge(id);
    const end = at(sub("ana").paidUntil); NOW += 5 * DAY;
    await subscribe("bas");
    assert.equal(sub("ana").planType, "ult"); assert.equal(sub("ana").scheduled.planType, "bas"); assert.equal(at(sub("ana").scheduled.startsAt), end);
    assert.equal(mp.pre[id].auto_recurring.transaction_amount, 18000);
    NOW = end; assert.equal((await charge(id)).amount, 18000);
    assert.equal(sub("ana").planType, "bas"); assert.equal(sub("ana").scheduled, undefined);
});

test("baja y después se arrepiente o mejora: el cambio programado queda sin efecto", async () => {
    reset();
    const id = await subscribe("std"); await charge(id); NOW += 5 * DAY;
    await subscribe("bas"); await subscribe("std");
    assert.equal(sub("ana").scheduled, undefined); assert.equal(mp.pre[id].auto_recurring.transaction_amount, 28000);
    await subscribe("bas"); await payUpgrade("ult");
    assert.equal(sub("ana").planType, "ult"); assert.equal(sub("ana").scheduled, undefined);
    assert.equal(mp.pre[id].auto_recurring.transaction_amount, 48000);
});

test("cambio de mensual a anual: suscripción nueva al vencer y se cancela la anterior; mejorar respeta el anual", async () => {
    reset();
    const a = await subscribe("bas"); await charge(a); NOW += 5 * DAY;
    const b = await subscribe("bas", "annual");
    assert.equal(mp.pre[a].status, "cancelled"); assert.equal(sub("ana").scheduled.period, "annual");
    await payUpgrade("std");
    assert.deepEqual([sub("ana").planType, sub("ana").scheduled.planType, sub("ana").scheduled.period], ["std", "std", "annual"]);
    assert.equal(mp.pre[b].auto_recurring.transaction_amount, 28000 * 12 * 0.85);
    NOW = at(sub("ana").paidUntil); await charge(b);
    assert.equal(sub("ana").period, "annual"); assert.equal(at(sub("ana").paidUntil), addMonths(NOW, 12));
});

test("no se puede mejorar gratis con un débito sin acreditar", async () => {
    reset();
    const id = await subscribe("bas"); await charge(id);
    NOW = at(sub("ana").paidUntil) + DAY;
    const r = await call("createPayment", "ana", { planId: "ult" });
    assert.equal(r.code, 400); assert.match(r.body.error, /acreditó/); assert.equal(sub("ana").planType, "bas");
});

test("una cotización vieja pagada después de renovar no se aplica", async () => {
    reset();
    const id = await subscribe("bas"); await charge(id);
    NOW = at(sub("ana").paidUntil) - DAY;
    await call("createPayment", "ana", { planId: "ult" });
    const pref = mp.prefs.at(-1);
    NOW += DAY; await charge(id);
    mp.pay["77"] = { id: "77", status: "approved", transaction_amount: pref.items[0].unit_price, external_reference: pref.external_reference };
    await hook("payment", "77");
    assert.equal(sub("ana").planType, "bas"); assert.equal(store.get("unmatchedPayments/77").reason, "cotizacion_vencida");
});

test("si MP no acepta el monto nuevo: la mejora gratis se deshace y el webhook pide reintento", async () => {
    reset();
    const id = await subscribe("bas"); await charge(id);
    const end = at(sub("ana").paidUntil);
    NOW = end - 60 * 1000; mp.failPut = true;
    assert.equal((await call("createPayment", "ana", { planId: "std" })).code, 502);
    assert.equal(sub("ana").planType, "bas");
    NOW = end - 10 * DAY;
    const r = await payUpgrade("std");
    assert.equal(r.res.code, 500); assert.equal(sub("ana").planType, "std");
    mp.failPut = false;
    assert.equal((await hook("payment", r.payId)).code, 200);
    assert.equal(mp.pre[id].auto_recurring.transaction_amount, 28000);
});

test("una mejora en proceso no apaga el plan activo", async () => {
    reset();
    const id = await subscribe("bas"); await charge(id);
    mp.pay["88"] = { id: "88", status: "in_process", external_reference: "ana|q|x" };
    await call("checkPayment", "ana", { paymentId: "88" });
    assert.equal(sub("ana").status, "active");
});

test("si subís los precios, quien ya está suscripto conserva el suyo", async () => {
    reset();
    const id = await subscribe("bas"); await charge(id);
    store.get("appConfig/plans").tiers[0].monthlyPrice = 25000;
    NOW = at(sub("ana").paidUntil); await charge(id);
    assert.equal(mp.pre[id].auto_recurring.transaction_amount, 18000);
});

test("se puede pagar con cualquier cuenta de MP: no se manda ningún email y la espera va en días sin cobro", async () => {
    reset();
    const r = await call("subscribe", "ana", { planId: "std", period: "monthly" });
    assert.ok(!JSON.stringify(mp.plan.plan1).includes("@")); assert.equal(mp.plan.plan1.auto_recurring.free_trial, undefined);
    const subId = new URL(mp.plan.plan1.back_url).searchParams.get("sub");
    assert.equal((await call("checkSubscription", "ana", { subId })).body.status, "pending");   // volvió sin autorizar
    authorize(r.body.url.replace("mp://", ""));
    assert.equal((await call("checkSubscription", "ana", { subId })).body.status, "authorized");
    assert.equal(sub("ana").billing.preapprovalId, "pre1"); assert.equal(sub("ana").planType, "std");
    reset(); await call("startTrial", "ana"); NOW += 3.5 * DAY;
    await call("subscribe", "ana", { planId: "std", period: "monthly" });
    assert.deepEqual(mp.plan.plan1.auto_recurring.free_trial, { frequency: 11, frequency_type: "days" });
});

test("si el aviso del cobro llega antes que el de la autorización, se aplica igual y una sola vez", async () => {
    reset();
    await call("subscribe", "ana", { planId: "std", period: "monthly" });
    const id = authorize("plan1"); await charge(id);
    assert.equal(sub("ana").billing.status, "authorized"); const end = at(sub("ana").paidUntil);
    assert.ok(end >= addMonths(NOW, 1) && end < addMonths(NOW, 1) + DAY);
    await hook("subscription_preapproval", id); await hook("payment", String(payN));
    assert.equal(at(sub("ana").paidUntil), end);
    assert.equal([...store.keys()].some(k => k.startsWith("unmatchedPayments/")), false);
});

test("link autorizado dos veces o de una cuenta eliminada: la suscripción de más se cancela", async () => {
    reset();
    const a = await subscribe("std"), dup = authorize("plan1");
    await hook("subscription_preapproval", dup);
    assert.deepEqual([mp.pre[a].status, mp.pre[dup].status, sub("ana").billing.preapprovalId], ["authorized", "cancelled", a]);
    await hook("subscription_preapproval", dup);   // aviso de esa cancelación: no toca la buena
    assert.equal(sub("ana").billing.status, "authorized");
    reset(); await call("subscribe", "ana", { planId: "std", period: "monthly" }); store.delete("users/ana");
    const late = authorize("plan1"); await hook("subscription_preapproval", late);
    assert.equal(mp.pre[late].status, "cancelled");
});

test("si MP no deja cambiar el monto en la suscripción, se cambia en su plan", async () => {
    reset(); mp.planOnly = true;
    const id = await subscribe("ult"); await charge(id);
    await subscribe("bas");
    assert.equal(mp.pre[id].auto_recurring.transaction_amount, 18000); assert.equal(sub("ana").scheduled.planType, "bas");
});

test("las suscripciones anteriores (sin plan, por external_reference) siguen funcionando", async () => {
    reset();
    store.set("billingSubs/old", { uid: "ana", preapprovalId: "preOld", tierId: "bas", period: "monthly", amount: 18000, startAt: Timestamp.fromMillis(NOW), status: "pending" });
    mp.pre.preOld = { id: "preOld", external_reference: "ana|s|old", status: "authorized", auto_recurring: { transaction_amount: 18000 } };
    await hook("subscription_preapproval", "preOld"); await charge("preOld");
    assert.equal(sub("ana").planType, "bas"); assert.equal(sub("ana").status, "active");
});

test("autoriza tarde un link generado en la prueba: conserva la edición hasta el cobro real", async () => {
    const { effectiveSub } = require("../billing.js");
    reset(); await call("redeemCoupon", "ana", { code: "LANZA30" }); await call("startTrial", "ana"); NOW += 4 * DAY;   // quedan 10 días
    await call("subscribe", "ana", { planId: "std", period: "monthly" });
    NOW += 12 * DAY;   // la prueba terminó hace 2 días
    assert.equal(effectiveSub(sub("ana"), NOW).active, false);
    const id = authorize("plan1"), chargeAt = NOW + 10 * DAY;
    const subId = new URL(mp.plan.plan1.back_url).searchParams.get("sub");
    const r = (await call("checkSubscription", "ana", { subId })).body;
    assert.deepEqual([r.status, r.startsAt], ["authorized", chargeAt]);
    assert.equal(at(sub("ana").paidUntil), chargeAt); assert.equal(at(sub("ana").discount.from), chargeAt);
    for (let d = 0; d <= 10; d++) assert.equal(effectiveSub(sub("ana"), NOW + d * DAY).active, true, `día ${d}`);
    NOW = chargeAt; assert.equal((await charge(id)).amount, 19600);
    assert.equal(at(sub("ana").paidUntil), addMonths(chargeAt, 1));
    // Todavía en prueba: se corre el final
    reset(); await call("startTrial", "ana"); await call("subscribe", "ana", { planId: "std", period: "monthly" }); NOW += 9 * DAY;
    await hook("subscription_preapproval", authorize("plan1"));
    assert.equal(sub("ana").status, "trial"); assert.equal(at(sub("ana").trialEndsAt), NOW + 14 * DAY);
});

test("autorizar a tiempo no regala días; un link muy viejo, o por segunda vez, se cancela", async () => {
    reset(); await call("startTrial", "ana"); const end = at(sub("ana").trialEndsAt); NOW += 3.5 * DAY;
    await call("subscribe", "ana", { planId: "std", period: "monthly" }); NOW += 36e5;
    await hook("subscription_preapproval", authorize("plan1"));
    assert.equal(at(sub("ana").trialEndsAt), end); assert.equal(sub("ana").lateStartAt, undefined);
    // Anual pagado: el link quedó abierto 200 días
    reset(); const a = await subscribe("std", "annual"); await charge(a); const paid = at(sub("ana").paidUntil);
    await call("subscribe", "ana", { planId: "std", period: "monthly" }); NOW += 200 * DAY;
    const subId = new URL(mp.plan.plan2.back_url).searchParams.get("sub"), old = authorize("plan2");
    assert.equal((await call("checkSubscription", "ana", { subId })).body.status, "expired");
    assert.deepEqual([mp.pre[old].status, mp.pre[a].status, at(sub("ana").paidUntil), sub("ana").scheduled], ["cancelled", "authorized", paid, undefined]);
    // Segunda vez
    reset(); await call("startTrial", "ana"); await call("subscribe", "ana", { planId: "std", period: "monthly" }); NOW += 9 * DAY;
    store.get("users/ana").subscription.lateStartAt = Timestamp.fromMillis(NOW - DAY);
    const again = authorize("plan1"); await hook("subscription_preapproval", again);
    assert.equal(mp.pre[again].status, "cancelled"); assert.equal(sub("ana").billing, undefined);
});
