// Js/dashboard.js

const grid        = document.getElementById('restaurantsGrid');
const newRestModal = document.getElementById('newRestModal');
const qrModal      = document.getElementById('qrModal');

// ── Auth guard ────────────────────────────────────────────────

auth.onAuthStateChanged(async user => {
    if (!user) { window.location.href = window.__loggingOut ? './' : './login.html'; return; }   // al cerrar sesión: a cubierto.menu

    document.getElementById('userName').textContent = user.displayName || user.email;
    document.getElementById('logoutBtn').addEventListener('click', () => { window.__loggingOut = true; auth.signOut(); });
    if (user.email === 'frivasv2388@gmail.com') {
        document.getElementById('superAdminLink').style.display = 'inline-flex';
    }
    initThemeToggle('themeBtn');
    initSupport(user);

    // Registrar/actualizar perfil en Firestore
    try {
        const userRef = db.collection('users').doc(user.uid);
        const userDoc = await userRef.get();
        await userRef.set({
            email:       user.email,
            displayName: user.displayName || user.email.split('@')[0],
            lastLogin:   firebase.firestore.FieldValue.serverTimestamp(),
            ...(!userDoc.exists && { createdAt: firebase.firestore.FieldValue.serverTimestamp() }),
        }, { merge: true });

        // Verificar suscripción
        const sub = userDoc.exists ? userDoc.data().subscription : null;
        if (sub?.status === 'blocked') { showBlockedScreen(); return; }
        if (sub?.status === 'pending_payment') { window.location.href = './checkout.html'; return; }
        // Cuenta nueva (o que nunca tuvo plan): arranca la prueba gratis de 14 días
        if (user.email !== 'frivasv2388@gmail.com' && subscriptionInfo(sub, normalizePlans({})).state === 'none' && !sub?.trialUsed) {
            await startTrialIfAvailable(user);
        }
    } catch (err) {
        console.warn('Error actualizando perfil:', err);
    }

    watchSubscriptionStatus(user.uid);
    await loadRestaurants(user.uid);
});

function watchSubscriptionStatus(uid) {
    const plansPromise = db.collection('appConfig').doc('plans').get()
        .then(s => normalizePlans(s.exists ? s.data() : {})).catch(() => normalizePlans({}));
    db.collection('users').doc(uid).onSnapshot(async snap => {
        if (snap.exists && snap.data().subscription?.status === 'blocked') {
            auth.signOut().then(() => {
                window.location.href = './login.html?reason=blocked';
            });
            return;
        }
        const sub = snap.exists ? snap.data().subscription : null, plansCfg = await plansPromise;
        renderPlanBanner(sub, plansCfg);
        Chains.setPlan(subscriptionInfo(sub, plansCfg));
    }, err => console.warn('Error watching subscription:', err));
}

// ── Plan actual (siempre visible arriba de los restaurantes) ──
function renderPlanBanner(sub, plansCfg) {
    const el = document.getElementById('planBanner');
    if (!el) return;
    const isSuper = auth.currentUser?.email === 'frivasv2388@gmail.com';
    const info    = subscriptionInfo(sub, plansCfg);
    const fecha   = ms => new Date(ms).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' });
    const quedan  = d => d === 1 ? 'queda 1 día' : `quedan ${d} días`;

    let state, title, detail, action;
    if (info.state === 'trial') {
        state  = info.daysLeft <= 3 ? 'warn' : 'ok';
        title  = 'Prueba gratis · todo incluido';
        if (info.nextPlan) {
            state  = 'ok';
            detail = `Hasta el ${fecha(info.until)} · ${quedan(info.daysLeft)}. Ese día empieza tu plan ${esc(info.nextPlan.label)} con débito automático.`;
            action = `<a class="plan-banner-btn" href="./checkout.html?renovar=1">Ver mi plan</a>`;
        } else {
            detail = `Hasta el ${fecha(info.until)} · ${quedan(info.daysLeft)}. Elegí un plan antes para no perder la edición de tu menú.`;
            action = `<a class="plan-banner-btn primary" href="./checkout.html?renovar=1">Elegir un plan</a>`;
        }
    } else if (info.state === 'active' && info.pastDue && !info.firstCharge) {
        // Débito automático rechazado: 5 días de gracia antes de bloquear la edición
        state  = 'off';
        title  = 'No pudimos cobrar tu plan';
        detail = `Revisá tu tarjeta en Mercado Pago (se reintenta el cobro). Tenés hasta el ${fecha(info.graceUntil)} antes de que se bloquee la edición del menú.`;
        action = `<a class="plan-banner-btn primary" href="${MP_SUBSCRIPTIONS_URL}" target="_blank" rel="noopener">Ir a Mercado Pago</a>`;
    } else if (info.state === 'active') {
        const auto = info.billing?.authorized;
        state  = info.firstCharge ? 'ok' : !auto && info.daysLeft != null && info.daysLeft <= 5 ? 'warn' : 'ok';
        title  = `Plan ${esc(info.tier?.label || info.tierId || 'activo')} · ${esc(plansCfg.periods[info.period]?.label.toLowerCase() || 'mensual')}`;
        detail = info.firstCharge ? 'Mercado Pago está procesando tu primer cobro. Ya podés usar tu plan.'
            : auto ? `Se renueva automáticamente el ${fecha(info.until)} (${'$' + Math.round(info.billing.amount || 0).toLocaleString('es-AR')})`
            : info.until ? `Activo hasta el ${fecha(info.until)} · ${quedan(info.daysLeft)}${info.billing?.status === 'cancelled' ? ' · renovación automática cancelada' : ' · sin débito automático'}` : 'Activo';
        if (info.scheduled) detail += ` · desde el ${fecha(info.scheduled.startsAt)} pasás al plan ${esc(info.scheduled.tier?.label || info.scheduled.planType)} (${esc(plansCfg.periods[info.scheduled.period]?.label.toLowerCase() || '')})`;
        const disc = discountInfo(sub);
        if (disc) detail += ` · ${disc.percent} % de descuento ${disc.until ? `hasta el ${fecha(disc.until)}` : 'en tu próximo cobro'}`;
        if (info.coupon) detail += ' · activado con cupón';
        action = `<a class="plan-banner-btn" href="./checkout.html?renovar=1">${auto ? 'Cambiar de plan' : 'Activar débito automático o cambiar de plan'}</a>`;
    } else if (isSuper && (info.state === 'none' || info.state === 'expired')) {
        state = 'ok'; title = 'SuperAdmin'; detail = 'Acceso total a todas las funciones'; action = '';
    } else if (info.state === 'pending') {
        state = 'warn'; title = 'Pago en proceso'; detail = 'Tu plan se activa cuando Mercado Pago acredite el pago.'; action = '';
    } else {
        state  = 'off';
        title  = info.wasTrial ? 'Terminó tu prueba gratis' : info.state === 'expired' ? `Plan ${esc(info.tier?.label || '')} vencido` : 'Sin plan activo';
        detail = info.state === 'expired' ? `Venció el ${fecha(info.until)}. Tu menú sigue visible: elegí un plan para volver a editarlo.` : 'Elegí un plan para publicar y editar tu menú.';
        action = `<a class="plan-banner-btn primary" href="./checkout.html?renovar=1">Elegir un plan</a>`;
    }
    el.className = `plan-banner ${state}`;
    el.innerHTML = `
        <div class="plan-banner-icon">${licon(state === 'off' ? 'alert-circle' : 'badge-check', 20)}</div>
        <div class="plan-banner-text">
            <span class="plan-banner-label">Tu plan</span>
            <strong>${title}</strong>
            <span class="plan-banner-detail">${detail}</span>
        </div>
        ${action}`;
    el.hidden = false;
}

function showBlockedScreen() {
    document.querySelector('.dash-main').innerHTML = `
        <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:60vh;gap:1.2rem;text-align:center;padding:2rem">
            <div style="color:rgba(200,184,154,.5)">${licon('ban', 40)}</div>
            <h2 style="color:#c8b89a;font-size:1.3rem;margin:0">Cuenta suspendida</h2>
            <p style="color:rgba(200,184,154,.5);max-width:380px;font-size:.9rem;line-height:1.6;margin:0">
                Tu suscripción está vencida o fue suspendida.<br>
                Contactá al administrador para regularizar tu cuenta.
            </p>
            <a href="mailto:frivasv2388@gmail.com" style="margin-top:.5rem;color:#c8b89a;font-size:.85rem;border:1px solid rgba(200,184,154,.25);padding:.5rem 1.2rem;border-radius:8px;text-decoration:none">
                Contactar soporte
            </a>
            <span style="color:rgba(200,184,154,.3);font-size:.78rem">frivasv2388@gmail.com</span>
        </div>`;
}

// ── Cargar restaurantes ────────────────────────────────────────
let myRestaurants = [];

async function loadRestaurants(uid) {
    try {
        const snap = await db.collection('restaurants')
            .where('ownerId', '==', uid)
            .get();

        if (snap.empty) {
            myRestaurants = [];
            Chains.refresh();
            grid.innerHTML = `<div class="empty-state">
                Todavía no tenés restaurantes.<br>
                Hacé clic en <strong>+ Nuevo restaurante</strong> para empezar.
            </div>`;
            return;
        }

        const docs = [];
        snap.forEach(doc => docs.push({ id: doc.id, data: doc.data() }));
        docs.sort((a, b) => (b.data.createdAt?.seconds ?? 0) - (a.data.createdAt?.seconds ?? 0));
        myRestaurants = docs;

        grid.innerHTML = '';
        docs.forEach(({ id, data }) => grid.appendChild(buildCard(id, data)));
        docs.forEach(({ id }) => paintSupportBadge(id));
        Chains.refresh();   // límite de restaurantes del plan, copiar el menú y estadísticas (Js/chains.js)
    } catch (err) {
        console.error(err);
        grid.innerHTML = `<div class="empty-state">Error al cargar. Recargá la página.</div>`;
    }
}

function buildCard(id, data) {
    const menuUrl = `${location.origin}/menu.html?r=${id}`;
    const card = document.createElement('div');
    card.className = 'rest-card';
    card.dataset.rest = id;
    card.innerHTML = `
        <div class="card-name-row">
            <h3 class="rest-name">${esc(data.nombre)}</h3>
            <button class="btn-rename" data-rename="${id}" title="Renombrar">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
            </button>
        </div>
        <div class="card-support" data-support="${id}" hidden></div>
        <div class="card-locked" data-locked="${id}" hidden></div>
        <div class="card-actions">
            <a href="admin.html?r=${id}" class="btn-card btn-edit" data-needs-edit>${licon('pencil',13)} Editar menú</a>
            <a href="pedidos.html?r=${id}" class="btn-card" data-needs-edit>${licon('chef-hat',13)} Pedidos</a>
            <a href="${menuUrl}" target="_blank" class="btn-card">${licon('eye',13)} Ver menú</a>
            <button class="btn-card" data-qr="${id}" data-name="${esc(data.nombre)}">${licon('qr-code',13)} QR / Link</button>
            <button class="btn-card btn-delete" data-del="${id}" data-name="${esc(data.nombre)}">${licon('trash-2',13)} Eliminar</button>
        </div>`;
    return card;
}

// Delegación de clicks en la grilla
grid.addEventListener('click', e => {
    const qrBtn     = e.target.closest('[data-qr]');
    const delBtn    = e.target.closest('[data-del]');
    const renameBtn = e.target.closest('[data-rename]');
    if (qrBtn)     showQR(qrBtn.dataset.qr, qrBtn.dataset.name);
    if (delBtn)    deleteRestaurant(delBtn.dataset.del, delBtn.dataset.name);
    if (renameBtn) startRename(renameBtn);
});

function startRename(btn) {
    const row  = btn.closest('.card-name-row');
    const h3   = row.querySelector('.rest-name');
    const id   = btn.dataset.rename;
    const prev = h3.textContent.trim();

    const input = document.createElement('input');
    input.type      = 'text';
    input.value     = prev;
    input.className = 'rename-input';
    h3.replaceWith(input);
    btn.style.visibility = 'hidden';
    input.focus();
    input.select();

    const finish = async () => {
        const next = input.value.trim() || prev;
        const newH3 = document.createElement('h3');
        newH3.className   = 'rest-name';
        newH3.textContent = next;
        input.replaceWith(newH3);
        btn.style.visibility = '';

        if (next !== prev) {
            try {
                await db.collection('restaurants').doc(id).update({ nombre: next });
            } catch (err) {
                console.error('Error al renombrar:', err);
                newH3.textContent = prev;
            }
        }
    };

    input.addEventListener('blur', finish);
    input.addEventListener('keydown', e => {
        if (e.key === 'Enter')  input.blur();
        if (e.key === 'Escape') { input.value = prev; input.blur(); }
    });
}

// ── Crear restaurante ──────────────────────────────────────────

document.getElementById('newRestBtn').addEventListener('click', () => {
    document.getElementById('newRestName').value = '';
    newRestModal.classList.add('visible');
    setTimeout(() => document.getElementById('newRestName').focus(), 50);
});

document.getElementById('cancelNewRest').addEventListener('click', () => {
    newRestModal.classList.remove('visible');
});

newRestModal.addEventListener('click', e => {
    if (e.target === newRestModal) newRestModal.classList.remove('visible');
});

document.getElementById('confirmNewRest').addEventListener('click', createRestaurant);
document.getElementById('newRestName').addEventListener('keydown', e => {
    if (e.key === 'Enter') createRestaurant();
});

async function createRestaurant() {
    const nombre = document.getElementById('newRestName').value.trim();
    if (!nombre) { document.getElementById('newRestName').focus(); return; }

    const btn = document.getElementById('confirmNewRest');
    btn.disabled = true;
    btn.textContent = 'Creando...';

    try {
        const user = auth.currentUser;

        // Verificar límite de restaurantes del plan
        const [existingSnap, userSnap, plansSnap] = await Promise.all([
            db.collection('restaurants').where('ownerId', '==', user.uid).get(),
            db.collection('users').doc(user.uid).get(),
            db.collection('appConfig').doc('plans').get().catch(() => null),
        ]);
        const info     = subscriptionInfo(userSnap.data()?.subscription, normalizePlans(plansSnap?.exists ? plansSnap.data() : {}));
        const limit    = user.email === 'frivasv2388@gmail.com' ? Infinity
            : (info.state === 'trial' || info.state === 'active') ? getRestaurantLimit(info.benefits) : 1;
        if (existingSnap.size >= limit) {
            alert(`Tu plan permite hasta ${limit} restaurante${limit === 1 ? '' : 's'}. Para agregar más, cambiá a un plan superior.`);
            btn.disabled = false;
            btn.textContent = 'Crear';
            return;
        }

        const docRef = await db.collection('restaurants').add({
            ownerId:   user.uid,
            nombre,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        window.location.href = `admin.html?r=${docRef.id}`;
    } catch (err) {
        console.error(err);
        alert('Error al crear el restaurante.');
        btn.disabled = false;
        btn.textContent = 'Crear';
    }
}

// ── Eliminar restaurante ───────────────────────────────────────

async function deleteRestaurant(id, nombre) {
    if (!confirm(`¿Eliminar "${nombre}"? Se borrarán su menú, imágenes, mesas y pedidos. Esta acción no se puede deshacer.`)) return;

    try {
        // Se borra TODO lo del restaurante (lo promete la política de privacidad): menú, configuración,
        // imágenes, mesas, pedidos (con los nombres de los comensales), traducciones y datos privados.
        // Firestore no borra subcolecciones solas; lotes de hasta 450 operaciones.
        const restRef = db.collection('restaurants').doc(id);
        const SUBS = ['productos', 'config', 'imageData', 'mesas', 'pedidos', 'translations', 'private'];
        const refs = [];
        for (const sub of SUBS) {
            const snap = await restRef.collection(sub).get();
            snap.forEach(d => refs.push(d.ref));
        }
        for (let i = 0; i < refs.length; i += 450) {
            const batch = db.batch();
            refs.slice(i, i + 450).forEach(r => batch.delete(r));
            await batch.commit();
        }
        await restRef.delete();

        // Recargar
        const uid = auth.currentUser.uid;
        await loadRestaurants(uid);
    } catch (err) {
        console.error(err);
        alert('Error al eliminar.');
    }
}

// ── QR Modal ──────────────────────────────────────────────────

async function showQR(id, nombre) {
    const url = `${location.origin}/menu.html?r=${id}`;
    document.getElementById('qrRestName').textContent = nombre;
    document.getElementById('qrUrl').value = url;
    document.getElementById('qrDownloadBtn').removeAttribute('href');
    qrModal.classList.add('visible');

    const canvas = document.getElementById('qrCanvas');
    const ctx    = canvas.getContext('2d');
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    let logoBase64 = null;
    try {
        const doc = await db.collection('restaurants').doc(id).collection('config').doc('styles').get();
        if (doc.exists) logoBase64 = doc.data().logoBase64 || null;
    } catch (_) {}

    const dataUrl = await buildQRDataUrl(url, logoBase64);
    if (!dataUrl) return;

    try {
        const img = await loadImage(dataUrl);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        document.getElementById('qrDownloadBtn').href = dataUrl;
    } catch (_) {}
}

async function buildQRDataUrl(url, logoBase64) {
    const SIZE = 340;

    // ── Intento 1: QRCodeStyling (módulos redondeados, logo nativo) ──
    if (typeof QRCodeStyling !== 'undefined') {
        try {
            const opts = {
                width: SIZE, height: SIZE,
                data: url,
                margin: 12,
                qrOptions: { errorCorrectionLevel: 'H' },
                dotsOptions:          { color: '#000000', type: 'extra-rounded' },
                cornersSquareOptions: { color: '#000000', type: 'extra-rounded' },
                cornersDotOptions:    { color: '#000000', type: 'dot' },
                backgroundOptions:    { color: '#ffffff' },
            };
            if (logoBase64) {
                opts.image = logoBase64;
                opts.imageOptions = { margin: 6, imageSize: 0.3, hideBackgroundDots: true };
            }
            const qr   = new QRCodeStyling(opts);
            const blob = await qr.getRawData('png');
            if (blob) return await blobToDataUrl(blob);
        } catch (e) {
            console.warn('QRCodeStyling falló, usando fallback:', e);
        }
    }

    // ── Fallback: qrserver.com + logo manual en canvas ──────────────
    const apiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${SIZE}x${SIZE}&ecc=H&data=${encodeURIComponent(url)}`;
    try {
        const resp = await fetch(apiUrl);
        if (!resp.ok) throw new Error('QR API error');
        const qrDataUrl = await blobToDataUrl(await resp.blob());

        const canvas = document.createElement('canvas');
        canvas.width = SIZE; canvas.height = SIZE;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(await loadImage(qrDataUrl), 0, 0, SIZE, SIZE);

        if (logoBase64) {
            const LOGO = Math.round(SIZE * 0.2);
            const x = (SIZE - LOGO) / 2, y = (SIZE - LOGO) / 2, pad = 6;
            const logoImg = await loadImage(logoBase64);
            ctx.fillStyle = '#ffffff';
            qrRoundRect(ctx, x - pad, y - pad, LOGO + pad * 2, LOGO + pad * 2, 8);
            ctx.fill();
            ctx.drawImage(logoImg, x, y, LOGO, LOGO);
        }
        return canvas.toDataURL('image/png');
    } catch (err) {
        console.error('Error generando QR:', err);
        return null;
    }
}

function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload  = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
}

function loadImage(src) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload  = () => resolve(img);
        img.onerror = () => reject(new Error('No se pudo cargar la imagen'));
        img.src = src;
    });
}

function qrRoundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);     ctx.arcTo(x + w, y,     x + w, y + r,     r);
    ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);     ctx.arcTo(x, y + h,     x, y + h - r,     r);
    ctx.lineTo(x, y + r);         ctx.arcTo(x, y,         x + r, y,         r);
    ctx.closePath();
}

document.getElementById('closeQrModal').addEventListener('click', () => qrModal.classList.remove('visible'));
qrModal.addEventListener('click', e => { if (e.target === qrModal) qrModal.classList.remove('visible'); });

document.getElementById('copyUrlBtn').addEventListener('click', () => {
    const input = document.getElementById('qrUrl');
    const btn   = document.getElementById('copyUrlBtn');
    navigator.clipboard.writeText(input.value).then(() => {
        btn.textContent = '¡Copiado!';
        btn.classList.add('copied');
        setTimeout(() => { btn.textContent = 'Copiar'; btn.classList.remove('copied'); }, 2000);
    });
});

// ── Helpers ───────────────────────────────────────────────────

function esc(str) {
    return String(str)
        .replace(/&/g, '&amp;').replace(/"/g, '&quot;')
        .replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// ── Acceso de soporte con código (Js/support-access.js) ──────────
// Aviso en la tarjeta mientras haya un código vigente ("sin usar" o "con acceso"), con botón para revocar
async function paintSupportBadge(id) {
    const el = document.querySelector(`[data-support="${id}"]`);
    if (!el) return;
    const g = await SupportAccess.grant(id);
    el.hidden = !g;
    if (!g) { el.innerHTML = ''; return; }
    el.className = `card-support${g.active ? ' on' : ''}`;
    el.innerHTML = `${licon('life-buoy', 13)} <span>${g.active ? 'Soporte tiene acceso' : 'Código de soporte sin usar'} hasta ${SupportAccess.when(g.expiresAt)}</span>
        <button type="button" data-revoke="${id}">Revocar</button>`;
    el.querySelector('[data-revoke]').addEventListener('click', () => revokeSupport(id));
}
async function revokeSupport(id) {
    if (!confirm('¿Revocar el acceso de soporte? El código deja de servir y, si ya lo usaron, el acceso se corta en el momento.')) return;
    try { await SupportAccess.revoke(id); } catch (e) { alert(e.message); }
    paintSupportBadge(id);
    const box = document.getElementById('supportCodeBox');
    if (box && document.getElementById('supportRest')?.value === id) { box.hidden = true; box.innerHTML = ''; }
}
function initSupportAccess() {
    const sel = document.getElementById('supportRest'), btn = document.getElementById('supportGenBtn');
    const box = document.getElementById('supportCodeBox'), wrap = document.getElementById('supportAccess');
    if (!sel || !btn) return;
    const fill = () => {
        wrap.hidden = !myRestaurants.length;
        sel.innerHTML = myRestaurants.map(r => `<option value="${r.id}">${esc(r.data.nombre || 'Sin nombre')}</option>`).join('');
        sel.hidden = myRestaurants.length < 2;
        box.hidden = true; box.innerHTML = '';
        btn.textContent = 'Generar código';
    };
    document.getElementById('supportBtn').addEventListener('click', fill);
    btn.addEventListener('click', async () => {
        const id = sel.value;
        btn.disabled = true; btn.textContent = 'Generando…';
        try {
            const { code, expiresAt } = await SupportAccess.create(id);
            box.innerHTML = `<div class="sa-code-val" aria-live="polite">${code}</div>
                <p>Pasale este código a soporte. Vale hasta el <b>${SupportAccess.when(expiresAt)}</b>.
                Si generás otro, este deja de servir.</p>
                <div class="sa-code-actions"><button type="button" data-copy>Copiar</button><button type="button" data-revoke>Revocar acceso</button></div>`;
            box.hidden = false;
            box.querySelector('[data-copy]').addEventListener('click', async e => {
                try { await navigator.clipboard.writeText(code); e.target.textContent = '¡Copiado!'; } catch { e.target.textContent = code; }
            });
            box.querySelector('[data-revoke]').addEventListener('click', () => revokeSupport(id));
            paintSupportBadge(id);
        } catch (e) {
            box.innerHTML = `<p class="sa-err">${esc(e.message)}</p>`;
            box.hidden = false;
        }
        btn.disabled = false; btn.textContent = 'Generar otro código';
    });
}

// ── Soporte: contacto con el administrador de Cubierto (appConfig/support) ──
function initSupport(user) {
    const modal = document.getElementById('supportModal');
    const DEFAULT_EMAIL = 'frivasv2388@gmail.com';
    let cfg = null;
    const load = () => cfg ? Promise.resolve(cfg) : db.collection('appConfig').doc('support').get()
        .then(s => (cfg = s.exists ? s.data() : {})).catch(() => (cfg = {}));

    document.getElementById('supportBtn').addEventListener('click', async () => {
        const c = await load();
        const email = c.email || DEFAULT_EMAIL;
        const priority = Chains.has('priority_support');
        const msg = `${priority ? `[Soporte prioritario · Plan ${Chains.planLabel()}] ` : ''}Hola, necesito ayuda con Cubierto. Mi cuenta: ${user.email}`;
        document.getElementById('supportPriority').hidden = !priority;
        const opts = [];
        if (c.whatsapp) opts.push(`<a class="support-opt wa" href="https://wa.me/${encodeURIComponent(c.whatsapp)}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">
            ${licon('message-circle', 18)}<span><b>WhatsApp</b><small>Respuesta más rápida</small></span></a>`);
        opts.push(`<a class="support-opt" href="mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(priority ? `[Prioritario · ${Chains.planLabel()}] Soporte Cubierto` : 'Soporte Cubierto')}&body=${encodeURIComponent(msg + '\n\n')}">
            ${licon('mail', 18)}<span><b>Email</b><small>${esc(email)}</small></span></a>`);
        document.getElementById('supportOptions').innerHTML = opts.join('');
        const hours = document.getElementById('supportHours');
        hours.hidden = !c.hours;
        hours.innerHTML = c.hours ? `${licon('clock', 13)} ${esc(c.hours)}` : '';
        modal.classList.add('visible');
    });
    initSupportAccess();
    document.getElementById('closeSupport').addEventListener('click', () => modal.classList.remove('visible'));
    modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('visible'); });
}
