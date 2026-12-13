// Límite de restaurantes, copia entre locales y estadísticas (solo cálculos): npm test
const test = require("node:test");
const assert = require("node:assert/strict");
const { Timestamp } = require("firebase-admin/firestore");
const { planAccess, upcomingAccess, editableIds, matchPrices, dayTotals, sumDays, daysBack, arDay } = require("../chains.js");

const DAY = 864e5, NOW = Date.UTC(2027, 2, 1, 12), ts = ms => Timestamp.fromMillis(ms);
const cfg = { tiers: [
    { id: "bas", label: "BÁSICO", benefits: { restaurants: 1 } },
    { id: "std", label: "STANDARD", benefits: { restaurants: 3, table_orders: true } },
    { id: "ult", label: "ULTRA", benefits: { restaurants: 10, table_orders: true, multi_menu: true } },
] };

test("límite de restaurantes: antes y después de un cambio programado", () => {
    const sub = { status: "active", planType: "std", period: "monthly", paidUntil: ts(NOW + 10 * DAY), billing: { status: "authorized" },
        scheduled: { planType: "bas", period: "monthly", startsAt: ts(NOW + 10 * DAY) } };
    assert.equal(planAccess(sub, cfg, NOW).limit, 3);
    assert.equal(upcomingAccess(sub, cfg, NOW).limit, 1);
    const later = { ...sub, paidUntil: ts(NOW + 40 * DAY) };
    assert.equal(planAccess(later, cfg, NOW + 11 * DAY).limit, 1);
    assert.equal(upcomingAccess(later, cfg, NOW + 11 * DAY), null);
});
test("prueba gratis: sin límite; vencido: no se toca nada", () => {
    assert.equal(planAccess({ status: "trial", trialEndsAt: ts(NOW + DAY) }, cfg, NOW).limit, Infinity);
    assert.equal(planAccess({ status: "active", planType: "std", paidUntil: ts(NOW - 30 * DAY) }, cfg, NOW).limit, null);
});
test("restaurantes editables: los elegidos; sin elección, los más antiguos", () => {
    assert.deepEqual(editableIds(["a", "b", "c"], 1, null), ["a"]);
    assert.deepEqual(editableIds(["a", "b", "c"], 1, ["c"]), ["c"]);
    assert.deepEqual(editableIds(["a", "b", "c"], 2, ["c", "borrado"]), ["c", "a"]);
    assert.deepEqual(editableIds(["a", "b"], 3, ["b"]), ["a", "b"]);
});
test("copiar precios: por nombre y sección, sin adivinar cuando hay dudas", () => {
    const src = [
        { nombre: "Café", titulo: "Calientes", precio: "3000" }, { nombre: "Café", titulo: "Fríos", precio: "3500" },
        { nombre: "Medialuna", titulo: "Dulces", precio: "1500" }, { nombre: "Tostado", titulo: "Salados", precio: "6000" },
    ];
    const dst = [
        { id: "1", nombre: "cafe ", titulo: "CALIENTES", precio: "2500" }, { id: "2", nombre: "Café", titulo: "Otra", precio: "1" },
        { id: "3", nombre: "Medialuna", titulo: "Panadería", precio: "1000" }, { id: "4", nombre: "Tostado", titulo: "Salados", precio: "6000" },
        { id: "5", nombre: "Solo acá", titulo: "X", precio: "9" }, { id: "6", nombre: "Aviso", nota: true },
    ];
    const r = matchPrices(src, dst);
    assert.deepEqual(r.changes, [{ id: "1", precio: "3000" }, { id: "3", precio: "1500" }]);
    assert.deepEqual(r.missing, ["Café", "Solo acá"]);
    assert.equal(r.matched, 3);
});
test("estadísticas: hora argentina, suma por día y por producto", () => {
    const at = Date.UTC(2027, 2, 2, 1, 30);   // 22:30 del 1/3 en Argentina
    assert.equal(arDay(at), "2027-03-01");
    const d = dayTotals([{ at, total: 7000, items: [{ nombre: "Café", qty: 2, precio: 3500 }] }, { at, total: 3500, items: [{ nombre: "Café", qty: 1, precio: 3500 }] }]);
    assert.deepEqual(d, { n: 2, t: 10500, h: { 22: 2 }, items: [{ n: "Café", q: 3, t: 10500 }] });
    assert.deepEqual(sumDays([d, d]).items, [{ n: "Café", q: 6, t: 21000 }]);
    assert.deepEqual(daysBack("2027-03-01", 3), ["2027-02-27", "2027-02-28", "2027-03-01"]);
});
