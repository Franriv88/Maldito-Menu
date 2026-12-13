// Varios restaurantes por cuenta: cuáles se pueden editar según el plan, copiar el menú entre locales y estadísticas
// de ventas. Pruebas: npm test (functions/test/chains.test.js)
const crypto = require("crypto");
const { Timestamp } = require("firebase-admin/firestore");
const { effectiveSub, DAY_MS } = require("./billing");

const KEEP_CHANGE_DAYS = 30;         // cada cuánto se puede cambiar qué restaurantes quedan editables
const AR_OFFSET = 3 * 3600 * 1000;   // Argentina: UTC−3 todo el año
const toMs = v => v?.toMillis?.() || (typeof v === "number" ? v : 0);

// ══════════════════════════════════════════════════════════════
//  CÁLCULOS (sin base de datos)
// ══════════════════════════════════════════════════════════════

const tierLimit = benefits => benefits ? Number(benefits.restaurants) || 1 : Infinity;

// Qué permite el plan ahora (benefits null = todo incluido; limit null = sin plan vigente)
function planAccess(sub, cfg, now) {
    const e = effectiveSub(sub, now);
    if (e.trial) return { active: true, limit: Infinity, benefits: null, e };
    if (!e.active) return { active: false, limit: null, benefits: {}, e };
    const benefits = cfg.tiers.find(t => t.id === e.planType)?.benefits || null;
    return { active: true, limit: tierLimit(benefits), benefits, e };
}

// Límite que va a regir cuando empiece un cambio ya programado (o el plan elegido durante la prueba)
function upcomingAccess(sub, cfg, now) {
    const { e } = planAccess(sub, cfg, now);
    const next = e.trial && e.billingOn ? { id: sub.planType, at: e.trialEndsAt }
        : e.scheduled ? { id: e.scheduled.planType, at: e.scheduledStart } : null;
    const tier = next && cfg.tiers.find(t => t.id === next.id);
    return tier ? { limit: tierLimit(tier.benefits), at: next.at, plan: tier.label } : null;
}

// Qué restaurantes quedan editables: los elegidos por el dueño y, si no eligió (o sobra lugar), los más antiguos
function editableIds(ids, limit, keep) {
    if (ids.length <= limit) return [...ids];
    const chosen = (keep || []).filter(id => ids.includes(id)).slice(0, limit);
    return [...chosen, ...ids.filter(id => !chosen.includes(id))].slice(0, limit);
}

// Igual que hasBenefit en Js/benefits-config.js (optIn: solo si el plan lo marca)
const OPT_IN = new Set(["table_orders", "section_layouts", "multi_menu", "sales_stats", "priority_support"]);
const allows = (access, id) => access.active && (!access.benefits || (OPT_IN.has(id) ? access.benefits[id] === true : access.benefits[id] !== false));

// ── Copiar precios: empareja cada producto del destino con el del local de origen ──
const norm = s => String(s ?? "").trim().toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/\s+/g, " ");
// Por nombre + sección; si no, por nombre, siempre que no haya dudas (una sola vez en cada local)
function matchPrices(src, dst) {
    const group = (list, key) => {
        const m = new Map();
        for (const p of list) { const k = key(p); if (!m.has(k)) m.set(k, []); m.get(k).push(p); }
        return m;
    };
    const byBoth = p => `${norm(p.nombre)}|${norm(p.titulo)}`, byName = p => norm(p.nombre);
    const valid = p => !p.nota && norm(p.nombre);
    const S = src.filter(valid), D = dst.filter(valid);
    const sBoth = group(S, byBoth), dBoth = group(D, byBoth), sName = group(S, byName), dName = group(D, byName);
    const changes = [], missing = [];
    for (const p of D) {
        const a = sBoth.get(byBoth(p)), b = dBoth.get(byBoth(p));
        let from = null;
        if (a) { if (a.length === b.length) from = a[b.indexOf(p)]; }
        else if (sName.get(byName(p))?.length === 1 && dName.get(byName(p)).length === 1) from = sName.get(byName(p))[0];
        if (!from) { missing.push(p.nombre); continue; }
        if (String(from.precio ?? "") !== String(p.precio ?? "")) changes.push({ id: p.id, precio: from.precio ?? null });
    }
    return { changes, missing, matched: D.length - missing.length };
}

// ── Estadísticas ──
const arDay    = ms => new Date(ms - AR_OFFSET).toISOString().slice(0, 10);
const arHour   = ms => new Date(ms - AR_OFFSET).getUTCHours();
const dayStart = day => Date.parse(day + "T00:00:00Z") + AR_OFFSET;
const daysBack = (today, n) => Array.from({ length: n }, (_, i) => arDay(dayStart(today) - (n - 1 - i) * DAY_MS));
const SOLD = new Set(["en_cocina", "listo", "entregado"]);   // sin los rechazados ni los que nadie confirmó

function dayTotals(orders) {
    const out = { n: 0, t: 0, h: {}, items: [] }, items = new Map();
    for (const o of orders) {
        out.n++; out.t += Number(o.total) || 0;
        const h = arHour(o.at); out.h[h] = (out.h[h] || 0) + 1;
        for (const l of o.items || []) {
            const i = items.get(l.nombre) || { n: l.nombre || "", q: 0, t: 0 };
            const q = Number(l.qty) || 0;
            i.q += q; i.t += (Number(l.precio) || 0) * q;
            items.set(l.nombre, i);
        }
    }
    out.items = [...items.values()].sort((a, b) => b.q - a.q).slice(0, 300);
    return out;
}
function sumDays(days) {
    const out = { n: 0, t: 0, h: {}, items: [] }, items = new Map();
    for (const d of days) {
        out.n += d.n; out.t += d.t;
        for (const [h, n] of Object.entries(d.h || {})) out.h[h] = (out.h[h] || 0) + n;
        for (const x of d.items || []) {
            const i = items.get(x.n) || { n: x.n, q: 0, t: 0 };
            i.q += x.q; i.t += x.t; items.set(x.n, i);
        }
    }
    out.items = [...items.values()].sort((a, b) => b.q - a.q || b.t - a.t).slice(0, 200);
    return out;
}

// ══════════════════════════════════════════════════════════════
//  FUNCTIONS
// ══════════════════════════════════════════════════════════════
module.exports = ({ db, requireUser, getPlanConfig, onRequest, onDocumentWritten, getStorage, SUPERADMIN_EMAIL }) => {
    const restRef = r => db.collection("restaurants").doc(r);
    const restaurantsOf = async uid => (await db.collection("restaurants").where("ownerId", "==", uid).get()).docs
        .map(d => ({ ...d.data(), id: d.id }))
        .sort((a, b) => toMs(a.createdAt) - toMs(b.createdAt) || (a.id < b.id ? -1 : 1));

    async function ownerState(uid) {
        const [uSnap, cfg, rests] = await Promise.all([db.collection("users").doc(uid).get(), getPlanConfig(), restaurantsOf(uid)]);
        const u = uSnap.exists ? uSnap.data() || {} : null;
        const isSuper = u?.email === SUPERADMIN_EMAIL, now = Date.now();
        const access  = isSuper ? { active: true, limit: Infinity, benefits: null } : planAccess(u?.subscription, cfg, now);
        return { u, rests, access, upcoming: isSuper ? null : upcomingAccess(u?.subscription, cfg, now), keep: u?.subscription?.keep || null };
    }

    // Escribe en cada restaurante lo que exigen las reglas y lee el menú público:
    //  locked   → solo lectura: no se edita ni recibe pedidos (el plan no alcanza para todos)
    //  noOrders → el plan no incluye pedidos desde la mesa: el QR de la mesa muestra solo el menú
    async function syncAccess(uid, state) {
        const s = state || await ownerState(uid);
        if (!s.u) return s;   // cuenta eliminada
        const ids = s.rests.map(r => r.id);
        // Sin plan vigente nadie edita (lo controla el editor): los bloqueos quedan como estaban
        const editable = s.access.limit === null ? s.rests.filter(r => !r.locked).map(r => r.id)
            : editableIds(ids, s.access.limit, s.keep?.ids);
        const noOrders = !allows(s.access, "table_orders");
        await Promise.all(s.rests.map(async r => {
            const locked = !editable.includes(r.id);
            if (!!r.locked === locked && !!r.noOrders === noOrders) return;
            Object.assign(r, { locked, noOrders });
            try { await restRef(r.id).update({ locked, noOrders }); }
            catch (err) { if (err.code !== 5) throw err; }   // 5 = se borró recién
        }));
        return s;
    }

    // Lo que necesita «Mis restaurantes». Con un cambio programado a un plan con menos lugares se puede elegir por adelantado
    function accessView(s) {
        const n = s.rests.length, ids = s.rests.map(r => r.id);
        const up = s.access.active && s.upcoming && s.upcoming.limit < n && s.upcoming.limit < s.access.limit ? s.upcoming : null;
        const limit  = up ? up.limit : s.access.limit;
        const over   = s.access.active && n > limit;
        const chosen = over && (s.keep?.ids || []).some(id => ids.includes(id));
        const changeFrom = toMs(s.keep?.at) + KEEP_CHANGE_DAYS * DAY_MS;
        return {
            over, limit: Number.isFinite(limit) ? limit : null, chosen,
            editable: over ? editableIds(ids, limit, s.keep?.ids) : ids,
            locked: s.rests.filter(r => r.locked).map(r => r.id),
            startsAt: up ? up.at : null, plan: up ? up.plan : null,
            changeFrom: over && !up && chosen && changeFrom > Date.now() ? changeFrom : null,
        };
    }

    const fns = {};

    // Estado de los restaurantes según el plan. Con { keep: [ids] } el dueño elige cuáles quedan editables
    fns.restaurantAccess = onRequest({ cors: true, invoker: "public" }, async (req, res) => {
        if (req.method !== "POST") { res.status(405).send("Method Not Allowed"); return; }
        const user = await requireUser(req, res);
        if (!user) return;
        try {
            const s = await ownerState(user.uid);
            const keep = req.body?.keep;
            if (keep !== undefined) {
                const v = accessView(s), ids = s.rests.map(r => r.id);
                if (!v.over) { res.status(400).json({ error: "Tu plan ya incluye todos tus restaurantes." }); return; }
                const pick = [...new Set(Array.isArray(keep) ? keep : [])].filter(id => ids.includes(id));
                if (pick.length !== v.limit) { res.status(400).json({ error: `Elegí ${v.limit} restaurante${v.limit === 1 ? "" : "s"}.` }); return; }
                // Una vez que rige el límite no se puede ir rotando el restaurante editable todos los días
                const dropped = (s.keep?.ids || []).filter(id => ids.includes(id) && !pick.includes(id));
                if (v.changeFrom && dropped.length) {
                    res.status(409).json({ error: `Vas a poder cambiar la elección desde el ${arDay(v.changeFrom).split("-").reverse().join("/")}.` }); return;
                }
                s.keep = { ids: pick, at: Timestamp.fromMillis(Date.now()) };
                await db.collection("users").doc(user.uid).set({ subscription: { keep: s.keep } }, { merge: true });
            }
            res.json(accessView(await syncAccess(user.uid, s)));
        } catch (err) {
            console.error("restaurantAccess:", err.message);
            res.status(500).json({ error: "No se pudo revisar tu plan. Intentá de nuevo." });
        }
    });

    // Cambió la suscripción (cobro, cambio de plan, cupón, edición del superadmin) → se actualizan los bloqueos
    const planKey = d => {
        const s = d?.subscription || {};
        return JSON.stringify([s.status, s.planType, toMs(s.paidUntil), toMs(s.trialEndsAt), s.scheduled?.planType, toMs(s.scheduled?.startsAt),
            s.billing?.status, s.keep?.ids]);
    };
    fns.onPlanChanged = onDocumentWritten({ document: "users/{uid}", region: "southamerica-west1" }, async event => {
        const before = event.data?.before?.data(), after = event.data?.after?.data();
        if (!after || planKey(before) === planKey(after)) return;
        await syncAccess(event.params.uid);
    });
    // Se creó o se borró un restaurante
    fns.onRestaurantListChanged = onDocumentWritten({ document: "restaurants/{r}", region: "southamerica-west1" }, async event => {
        const before = event.data?.before?.data(), after = event.data?.after?.data();
        if (!!before === !!after) return;
        const uid = (after || before).ownerId;
        if (uid) await syncAccess(uid);
    });

    // ── Copiar el menú o los precios a otros locales ──────────
    async function readMenu(r) {
        const conf = restRef(r).collection("config");
        const [prods, images, styles, footer, titles, imgs] = await Promise.all([
            restRef(r).collection("productos").get(), conf.doc("images").get(), conf.doc("styles").get(), conf.doc("footer").get(),
            conf.doc("categoryTitles").get(), restRef(r).collection("imageData").get(),
        ]);
        return {
            products: prods.docs.map(d => ({ id: d.id, data: d.data() })),
            images: images.data() || {}, styles: styles.data() || {}, footer: footer.data() || {}, categoryTitles: titles.data() || {},
            imageData: Object.fromEntries(imgs.docs.map(d => [d.id, d.data()?.src || null])),
        };
    }
    async function commit(ops) {
        for (let i = 0; i < ops.length; i += 400) {
            const b = db.batch();
            ops.slice(i, i + 400).forEach(op => op(b));
            await b.commit();
        }
    }

    // Las imágenes subidas se duplican: si el local de origen cambia una foto se borra su archivo, y el otro quedaría sin imagen
    const STORAGE_URL = /^https:\/\/firebasestorage\.googleapis\.com\/v0\/b\/([^/]+)\/o\/([^?]+)/;
    async function copyFile(bucketName, path, to) {
        const name = path.split("/").pop(), dot = name.lastIndexOf(".");
        const base = (dot > 0 ? name.slice(0, dot) : name).replace(/-\d{10,}$/, ""), ext = dot > 0 ? name.slice(dot) : "";
        const dest = `restaurants/${to}/${base}-${Date.now()}${ext}`, token = crypto.randomUUID();
        const file = getStorage().bucket(bucketName).file(path);
        const [meta] = await file.getMetadata();
        await file.copy(getStorage().bucket(bucketName).file(dest), {
            contentType: meta.contentType, cacheControl: meta.cacheControl, metadata: { firebaseStorageDownloadTokens: token },
        });
        return `https://firebasestorage.googleapis.com/v0/b/${bucketName}/o/${encodeURIComponent(dest)}?alt=media&token=${token}`;
    }
    // Recorre cualquier dato y cambia los links a archivos del local de origen por los de su copia
    async function copyFiles(value, from, to, done) {
        if (typeof value === "string") {
            const m = value.match(STORAGE_URL), path = m && decodeURIComponent(m[2]);
            if (!path || !path.startsWith(`restaurants/${from}/`)) return value;
            if (!done.has(value)) done.set(value, copyFile(m[1], path, to));
            return done.get(value);
        }
        if (Array.isArray(value)) return Promise.all(value.map(v => copyFiles(v, from, to, done)));
        if (value && Object.getPrototypeOf(value) === Object.prototype) {
            return Object.fromEntries(await Promise.all(Object.entries(value).map(async ([k, v]) => [k, await copyFiles(v, from, to, done)])));
        }
        return value;
    }

    // Menú que se reemplaza: lo restaura «Volver al menú anterior» del editor (mismo formato que Js/pdf-import.js + imageData)
    function backupOf(m) {
        const b = { at: Date.now(), source: "copy", products: m.products.map(p => p.data), images: { ...m.images }, styles: { ...m.styles },
                    footer: m.footer, categoryTitles: m.categoryTitles, imageData: { ...m.imageData }, partial: false };
        const tooBig = () => Buffer.byteLength(JSON.stringify(b)) > 900000;   // un documento admite hasta 1 MB
        const heavy = [...["menuBgImage", "pageBgImage", "faviconBase64", "logoBase64"].map(k => [b.styles, k]),
            ...Object.keys(b.imageData).map(k => [b.imageData, k]), ...Object.keys(b.images).map(k => [b.images, k])];
        for (const [obj, k] of heavy) {
            if (!tooBig()) break;
            if (String(obj[k] || "").startsWith("data:")) { delete obj[k]; b.partial = true; }
        }
        return b;
    }

    async function copyWholeMenu(from, to, src, withDesign) {
        const prev = await readMenu(to), ref = restRef(to), conf = ref.collection("config"), files = new Map();
        // Primero se duplican los archivos: si algo falla, el menú del destino queda intacto
        const images    = await copyFiles(src.images, from, to, files);
        const imageData = await copyFiles(src.imageData, from, to, files);
        const styles    = withDesign ? await copyFiles(src.styles, from, to, files) : null;
        await conf.doc("importBackup").set(backupOf(prev));
        // Las traducciones ya hechas sirven igual en el otro local (la caché es por texto)
        const langs = (styles || prev.styles).menuLangs || ["en"];
        const trs   = await Promise.all(langs.map(async l => [l, (await restRef(from).collection("translations").doc(l).get()).data()]));
        await commit([
            b => b.set(conf.doc("images"), images),
            b => b.set(conf.doc("categoryTitles"), src.categoryTitles),
            ...(styles ? [b => b.set(conf.doc("styles"), styles)] : []),
            ...Object.keys(prev.imageData).filter(k => !imageData[k]).map(k => b => b.delete(ref.collection("imageData").doc(k))),
            ...Object.entries(imageData).filter(([, v]) => v).map(([k, v]) => b => b.set(ref.collection("imageData").doc(k), { src: v })),
            ...trs.filter(([, d]) => d).map(([l, d]) => b => b.set(ref.collection("translations").doc(l), d)),
            ...prev.products.map(p => b => b.delete(ref.collection("productos").doc(p.id))),
            ...src.products.map(p => b => b.set(ref.collection("productos").doc(), p.data)),
        ]);
        return { products: src.products.filter(p => !p.data.nota).length };
    }

    async function copyPrices(to, src) {
        const dst  = await readMenu(to);
        const list = m => m.products.map(p => ({ ...p.data, id: p.id, titulo: m.categoryTitles[p.data.categoria] ?? p.data.categoria }));
        const r = matchPrices(list(src), list(dst));
        await commit(r.changes.map(c => b => b.update(restRef(to).collection("productos").doc(c.id), { precio: c.precio })));
        return { updated: r.changes.length, matched: r.matched, missing: r.missing.slice(0, 30), missingCount: r.missing.length };
    }

    // { from, to: [ids], mode: "menu" | "prices", design: bool }. No toca la dirección, las redes, las mesas ni los pedidos
    fns.copyMenu = onRequest({ cors: true, invoker: "public", timeoutSeconds: 300, memory: "512MiB" }, async (req, res) => {
        if (req.method !== "POST") { res.status(405).send("Method Not Allowed"); return; }
        const user = await requireUser(req, res);
        if (!user) return;
        const { from, to, mode, design } = req.body || {};
        if (typeof from !== "string" || !Array.isArray(to) || !["menu", "prices"].includes(mode)) { res.status(400).json({ error: "Datos inválidos" }); return; }
        try {
            const s = await syncAccess(user.uid);
            if (!allows(s.access, "multi_menu")) { res.status(403).json({ error: "Tu plan no incluye copiar el menú entre locales." }); return; }
            const mine = new Map(s.rests.map(r => [r.id, r]));
            const targets = [...new Set(to)].filter(id => id !== from);
            if (!mine.has(from) || !targets.length || targets.some(id => !mine.has(id))) { res.status(403).json({ error: "Elegí restaurantes de tu cuenta." }); return; }
            if (targets.some(id => mine.get(id).locked)) { res.status(403).json({ error: "Uno de los restaurantes está en solo lectura por tu plan." }); return; }
            const src = await readMenu(from);
            if (!src.products.length) { res.status(400).json({ error: "Ese restaurante todavía no tiene productos guardados." }); return; }
            const results = [];
            for (const id of targets) {
                const r = { id, nombre: mine.get(id).nombre || "" };
                try { results.push({ ...r, ok: true, ...(mode === "menu" ? await copyWholeMenu(from, id, src, !!design) : await copyPrices(id, src)) }); }
                catch (err) { console.error("copyMenu:", id, err.message); results.push({ ...r, ok: false }); }
            }
            res.json({ results });
        } catch (err) {
            console.error("copyMenu:", err.message);
            res.status(500).json({ error: "No se pudo copiar el menú. Intentá de nuevo." });
        }
    });

    // ── Estadísticas de ventas ────────────────────────────────
    // Los días cerrados se guardan resumidos en private/stats_AAAA-MM { days: { DD: totales } }: no se vuelven a leer sus pedidos.
    // Ayer todavía puede cambiar (pedidos que se cierran después de medianoche), así que se recalcula.
    async function restaurantStats(r, days) {
        const ref = restRef(r), open = new Set(days.slice(-2));
        const months = [...new Set(days.map(d => d.slice(0, 7)))];
        const docs = await Promise.all(months.map(m => ref.collection("private").doc(`stats_${m}`).get()));
        const byDay = {};
        docs.forEach((d, i) => Object.entries(d.data()?.days || {}).forEach(([k, v]) => { byDay[`${months[i]}-${k}`] = v; }));
        const missing = days.filter(d => open.has(d) || !byDay[d]);
        const snap = await ref.collection("pedidos")
            .where("createdAt", ">=", Timestamp.fromMillis(dayStart(missing[0])))
            .select("createdAt", "status", "items", "total").get();
        const orders = {}, save = {};
        snap.docs.forEach(d => {
            const o = d.data(), at = toMs(o.createdAt), day = at && arDay(at);
            if (day && SOLD.has(o.status)) (orders[day] = orders[day] || []).push({ ...o, at });
        });
        missing.forEach(d => {
            byDay[d] = dayTotals(orders[d] || []);
            if (!open.has(d)) (save[d.slice(0, 7)] = save[d.slice(0, 7)] || {})[d.slice(8)] = byDay[d];
        });
        await Promise.all(Object.entries(save).map(([m, v]) => ref.collection("private").doc(`stats_${m}`).set({ days: v }, { merge: true })));
        return days.map(d => byDay[d]);
    }

    // { days: 7 | 30 | 90 } → { from, to, restaurants: [{ id, nombre, n: pedidos, t: ventas, h: { hora: pedidos }, items, prev: { n, t } }] }
    fns.salesStats = onRequest({ cors: true, invoker: "public", timeoutSeconds: 120, memory: "512MiB" }, async (req, res) => {
        if (req.method !== "POST") { res.status(405).send("Method Not Allowed"); return; }
        const user = await requireUser(req, res);
        if (!user) return;
        const n = [7, 30, 90].includes(Number(req.body?.days)) ? Number(req.body.days) : 30;
        try {
            const s = await ownerState(user.uid);
            if (!allows(s.access, "sales_stats")) { res.status(403).json({ error: "Tu plan no incluye las estadísticas de ventas.", code: "plan" }); return; }
            const days = daysBack(arDay(Date.now()), n * 2), out = [];
            for (let i = 0; i < s.rests.length; i += 4) {
                out.push(...await Promise.all(s.rests.slice(i, i + 4).map(async r => {
                    const all = await restaurantStats(r.id, days), prev = sumDays(all.slice(0, n));
                    return { id: r.id, nombre: r.nombre || "", ...sumDays(all.slice(n)), prev: { n: prev.n, t: prev.t } };
                })));
            }
            res.json({ from: days[n], to: days[days.length - 1], restaurants: out });
        } catch (err) {
            console.error("salesStats:", err.message);
            res.status(500).json({ error: "No se pudieron calcular las estadísticas. Intentá de nuevo." });
        }
    });

    return { fns, syncAccess };
};
Object.assign(module.exports, { planAccess, upcomingAccess, editableIds, matchPrices, dayTotals, sumDays, daysBack, arDay });
