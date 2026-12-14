// table-ordering.js — pedidos desde la mesa (lado comensal)
// Se activa solo si la URL trae ?r={restaurante}&mesa={idMesa} (QR o sticker NFC)
// y el restaurante tiene los pedidos habilitados en config/ordering.

(function () {
    const params       = new URLSearchParams(location.search);
    const restaurantId = params.get('r');
    const mesaId       = params.get('mesa');
    if (!restaurantId || !mesaId) return;

    const FUNCTIONS_BASE = 'https://us-central1-maldito-cafe.cloudfunctions.net';
    // Textos en el idioma elegido en la guía (Js/menu-i18n.js); la clave es el texto en español
    const T = (es, v) => window.MenuI18n ? MenuI18n.t(es, v) : (v ? es.replace(/\{(\w+)\}/g, (m, k) => k in v ? v[k] : m) : es);
    const CART_KEY   = `cart_${restaurantId}_${mesaId}`;
    const ORDERS_KEY = `orders_${restaurantId}`;

    const STATUS = {
        pendiente: { label: 'Esperando confirmación', cls: 'st-wait' },
        en_cocina: { label: 'En preparación',         cls: 'st-cook' },
        listo:     { label: '¡Listo! Ya sale',         cls: 'st-ready' },
        entregado: { label: 'Entregado',              cls: 'st-done' },
        rechazado: { label: 'No aceptado — consultá al mozo', cls: 'st-rej' },
    };

    let menuOnly = false;   // el plan del restaurante no incluye pedidos (o quedó en solo lectura): solo se ve el menú
    let cfg = null, table = null, hidePrices = false, active = false, tableOpen = false;
    let cart = load(sessionStorage, CART_KEY, {});        // { productId: { qty, name, price } }
    const restrictions = new Set();                       // ids de RESTRICTIONS marcados en el pedido actual
    // "Mis pedidos" vive en el celular: se limpia cuando el mozo cierra la mesa o, como máximo, a las 6 h
    const MY_ORDERS_TTL = 6 * 3600 * 1000;
    const isFresh = o => Date.now() - (o.at || 0) < MY_ORDERS_TTL;
    let myOrders = load(localStorage, ORDERS_KEY, []).filter(isFresh);   // [{ id, number, at, mesa }]
    save(localStorage, ORDERS_KEY, myOrders);
    const NAME_KEY = `diner_name_${restaurantId}`;         // nombre del comensal (obligatorio), recordado para el próximo pedido
    const ADDR_KEY = `diner_addr_${restaurantId}`;         // catering: últimas direcciones de entrega usadas en este celular (máx. 3)
    let ordersTab = 'mine', tableData = null, tablePoll = null;
    // "Pedidos" solo aparece si hay algo para mostrar: pedidos de este celular o de la mesa
    let tableHasOrders = false, tableCheck = null;
    const orderUnsubs = {};
    const orderState  = {};

    function load(store, key, fallback) {
        try { return JSON.parse(store.getItem(key)) ?? fallback; } catch { return fallback; }
    }
    function save(store, key, val) {
        try { store.setItem(key, JSON.stringify(val)); } catch { /* modo privado */ }
    }
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const parsePrice = p => Number(String(p ?? '').replace(/[^\d.,]/g, '').replace(/\.(?=\d{3}\b)/g, '').replace(',', '.')) || 0;
    const money = n => '$' + Math.round(n).toLocaleString('es-AR');

    // ── API pública para menu-viewers.js ──────────────────────
    window.TableOrdering = {
        decorate(container) {
            if (!active) return;
            container.querySelectorAll('.menu-item[data-id]').forEach(item => {
                if (item.querySelector('.to-add')) return;
                const btn = document.createElement('button');
                btn.className = 'to-add';
                btn.type = 'button';
                btn.setAttribute('aria-label', T('Agregar al pedido'));
                btn.textContent = '+';
                btn.addEventListener('click', e => {
                    e.stopPropagation(); // no abrir el acordeón
                    addToCart(item.dataset.id, item.querySelector('.producto')?.textContent || '', parsePrice(item.dataset.price));
                    btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop');
                });
                // "−" con el mismo borde circular: aparece recién cuando el producto ya está en el pedido
                const sub = document.createElement('button');
                sub.className = 'to-add to-sub';
                sub.type = 'button';
                sub.hidden = true;
                sub.setAttribute('aria-label', T('Quitar uno del pedido'));
                sub.textContent = '−';
                sub.addEventListener('click', e => {
                    e.stopPropagation();
                    const id = item.dataset.id;
                    if (cart[id]) setQty(id, cart[id].qty - 1);
                    sub.classList.remove('pop'); void sub.offsetWidth; sub.classList.add('pop');
                });
                item.querySelector('.item-header')?.append(sub, btn);
                updateItemBadge(item);
            });
        },
    };

    document.addEventListener('DOMContentLoaded', () => {
        if (typeof db === 'undefined') return;
        const restRef = db.collection('restaurants').doc(restaurantId);

        restRef.onSnapshot(doc => {
            const off = !!(doc.data()?.locked || doc.data()?.noOrders);
            if (off === menuOnly) return;
            menuOnly = off;
            if (cfg) refresh();
        }, () => {});
        restRef.collection('config').doc('ordering').onSnapshot(doc => {
            cfg = doc.exists ? doc.data() : {};
            refresh();
        }, err => console.warn('ordering config:', err));
        function refresh() {
            table = (cfg.tables || []).find(t => t.id === mesaId) || null;
            const wasActive = active;
            active = !!(cfg.enabled && table) && !menuOnly;
            if (active && !wasActive) mountUI();
            if (!active && wasActive) unmountUI();
            if (active) renderBar();
            // Guía de primera visita (en catering el último paso no habla de la mesa)
            window.MenuGuide?.show(active ? 'order' : 'view', active && isCat() ? { steps: [
                ['Tocá un producto', 'para ver su descripción.'],
                ['Agregalo con +', 'y quitalo con −. Podés sumar varios.'],
                ['Revisá tu pedido', asksAddress() ? 'en la barra de abajo, confirmá tu nombre y la dirección, y tocá Enviar pedido.' : 'en la barra de abajo, confirmá tu nombre y tocá Enviar pedido.'],
                ['Seguí el estado', 'en Pedidos: ahí te avisamos cuando lo confirmamos y cuando está listo.'],
            ] } : undefined);
        }

        // Estado de la mesa (abierta por el mozo → el pedido va directo a cocina)
        restRef.collection('mesas').doc(mesaId).onSnapshot(doc => {
            const m = doc.data();
            const last = m?.lastActivityAt?.toMillis?.() || m?.openedAt?.toMillis?.() || 0;
            tableOpen = !!m?.open && Date.now() - last < 6 * 3600 * 1000;
            // Mesa cerrada por el mozo: los pedidos anteriores de este celular ya no se muestran
            const closedAt = m?.closedAt?.toMillis?.() || 0;
            const stale = o => (o.mesa || mesaId) === mesaId && (o.at || 0) < closedAt;
            if (closedAt && myOrders.some(stale)) {
                myOrders = myOrders.filter(o => !stale(o));
                save(localStorage, ORDERS_KEY, myOrders);
                tableHasOrders = false;
            }
            if (active) renderBar();
        }, () => {});

        restRef.collection('config').doc('styles').onSnapshot(doc => {
            hidePrices = !!doc.data()?.hidePrices;
            if (active) renderBar();
            setTimeout(applyContrast, 0); // después de que menu-viewers.js aplique los colores
        }, () => {});

        myOrders.forEach(o => watchOrder(o.id));
    });

    document.addEventListener('menulang', () => {
        if (!active) return;
        renderBar();
        document.querySelectorAll('.to-add:not(.to-sub)').forEach(b => b.setAttribute('aria-label', T('Agregar al pedido')));
        document.querySelectorAll('.to-sub').forEach(b => b.setAttribute('aria-label', T('Quitar uno del pedido')));
        const sheet = document.querySelector('#toSheet.open .to-sheet');
        if (sheet?.querySelector('.to-orders')) openOrders();
        else if (sheet?.querySelector('#toSend')) {
            reopenCart(sheet);
        }
    });

    // ── Contraste de los botones de pedido ────────────────────
    // Los botones usan el color de los títulos sobre el fondo del menú. Si esos dos colores casi
    // no se distinguen (o el fondo es transparente porque el menú tiene imagen de fondo), el
    // fondo de los botones pasa a blanco o negro, el que mejor contraste con el color de títulos.
    function cssColor(value) {
        const probe = document.createElement('span');
        probe.style.color = value;
        probe.style.display = 'none';
        document.body.appendChild(probe);
        const parts = (getComputedStyle(probe).color.match(/[\d.]+/g) || [0, 0, 0]).map(Number);
        probe.remove();
        return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 };
    }
    function luminance({ r, g, b }) {
        const ch = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
        return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
    }
    function contrast(a, b) {
        const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
        return (hi + 0.05) / (lo + 0.05);
    }
    let contrastKey = '';
    function applyContrast() {
        const root   = document.documentElement;
        const accent = cssColor('var(--title-color)');
        let surface  = cssColor('var(--primary-color)');
        const hasBgImage = root.classList.contains('has-menu-bg');
        // Solo recalcular si cambiaron los colores del menú (evita el ciclo con el observador)
        const key = JSON.stringify([accent, surface, cssColor('var(--text-color)'), hasBgImage]);
        if (key === contrastKey) return;
        contrastKey = key;
        const white = { r: 255, g: 255, b: 255 }, black = { r: 20, g: 20, b: 20 };
        const bestOn = bg => contrast(white, bg) >= contrast(black, bg) ? white : black;
        let acc = accent;
        if (!hasBgImage && surface.a >= 0.9) {
            // Fondo liso: el acento ("+", "−", bordes) tiene que leerse sobre ese mismo fondo
            if (contrast(acc, surface) < 3) acc = bestOn(surface);
        } else {
            // Imagen de fondo o fondo transparente: los botones llevan su propio fondo liso
            surface = bestOn(accent);
            if (contrast(acc, surface) < 3) acc = bestOn(surface);
        }
        // Texto común sobre ese fondo (guía de bienvenida): el color de productos si se lee, si no el de acento
        const text = cssColor('var(--text-color)');
        const txt  = contrast(text, surface) >= 4.5 ? text : acc;
        root.style.setProperty('--to-accent',  `rgb(${acc.r}, ${acc.g}, ${acc.b})`);
        root.style.setProperty('--to-surface', `rgb(${surface.r}, ${surface.g}, ${surface.b})`);
        root.style.setProperty('--to-text',    `rgb(${txt.r}, ${txt.g}, ${txt.b})`);
    }

    // ── UI ────────────────────────────────────────────────────
    function mountUI() {
        applyContrast();
        // menu-viewers.js aplica los colores del restaurante cuando llegan (en cualquier orden):
        // cada cambio de estilo o de imagen de fondo en <html> vuelve a calcular el contraste
        if (!window._toContrastObs) {
            window._toContrastObs = new MutationObserver(() => applyContrast());
            window._toContrastObs.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'class'] });
        }
        document.body.classList.add('ordering-on');
        document.getElementById('shareBtn')?.style.setProperty('display', 'none', 'important');

        const banner = document.createElement('div');
        banner.id = 'toBanner';
        banner.className = 'to-banner';
        document.querySelector('.page-wrapper')?.prepend(banner);

        const bar = document.createElement('div');
        bar.id = 'toBar';
        bar.className = 'to-bar';
        document.body.appendChild(bar);

        // ¿La mesa ya tiene pedidos (de otros comensales)? Se consulta al abrir y cada minuto
        // mientras todavía no haya ninguno
        fetchTableOrders();
        clearInterval(tableCheck);
        tableCheck = setInterval(() => { if (!tableHasOrders && !document.hidden) fetchTableOrders(); }, 60000);

        const sheet = document.createElement('div');
        sheet.id = 'toSheet';
        sheet.className = 'to-sheet-backdrop';
        sheet.innerHTML = '<div class="to-sheet" role="dialog" aria-modal="true"></div>';
        sheet.addEventListener('click', e => { if (e.target === sheet) closeSheet(); });
        document.body.appendChild(sheet);

        const toast = document.createElement('div');
        toast.id = 'toToast';
        toast.className = 'to-toast';
        document.body.appendChild(toast);

        const container = document.getElementById('menu-container');
        if (container) window.TableOrdering.decorate(container);
    }

    function unmountUI() {
        document.body.classList.remove('ordering-on');
        clearInterval(tableCheck);
        ['toBanner', 'toBar', 'toSheet', 'toToast'].forEach(id => document.getElementById(id)?.remove());
        document.querySelectorAll('.to-add, .to-sub, .to-qty-badge').forEach(el => el.remove());
    }

    // ── Catering / pedidos a distancia ────────────────────────
    // Cada "mesa" es un cliente (ej. «Marcela»): no hay mozo ni local, y el pedido es «Pedido de Marcela».
    const isCat = () => cfg?.businessType === 'catering';
    // ¿A dónde se envía? Se pide en cada pedido (no siempre es el mismo lugar), salvo que el catering lo haya apagado
    const asksAddress = () => isCat() && cfg.askAddress !== false;

    // ── Pausa y límite de pedidos (config/ordering.pause / capacityFullUntil) ──
    // Mismo texto por defecto y mismo {hasta} que functions/index.js
    const DEFAULT_CAPACITY_MSG = 'Por ahora no podemos recibir más pedidos. Vas a poder volver a pedir desde el {hasta}.';
    const DEFAULT_PAUSE_MSG    = 'Por ahora no estamos tomando pedidos. Volvemos el {hasta}.';
    const fmtUntil = ms => {   // "miércoles 7 de octubre a las 00:00 h" (igual que formatArDate en functions)
        const p = Object.fromEntries(new Intl.DateTimeFormat('es-AR', { timeZone: 'America/Argentina/Buenos_Aires',
            weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
            .formatToParts(new Date(ms)).map(x => [x.type, x.value]));
        if (window.MenuI18n && MenuI18n.lang() !== 'es') {
            return new Intl.DateTimeFormat(MenuI18n.locale(), { timeZone: 'America/Argentina/Buenos_Aires',
                weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(new Date(ms));
        }
        return `${p.weekday} ${p.day} de ${p.month} a las ${p.hour}:${p.minute} h`;
    };
    let reopenTimer = null;
    function closedInfo() {
        const now = Date.now();
        const pause = cfg?.pause?.until?.toMillis?.() || 0;
        if (pause > now) return { until: pause, msg: String(cfg.pause.message || T(DEFAULT_PAUSE_MSG)).split('{hasta}').join(fmtUntil(pause)) };
        const full = cfg?.capacityFullUntil?.toMillis?.() || 0;
        if (cfg?.limits?.enabled && full > now) return { until: full, msg: String(cfg.limits.message || T(DEFAULT_CAPACITY_MSG)).split('{hasta}').join(fmtUntil(full)) };
        return null;
    }

    function cartCount() { return Object.values(cart).reduce((s, l) => s + l.qty, 0); }
    function cartTotal() { return Object.values(cart).reduce((s, l) => s + l.qty * l.price, 0); }

    function renderBar() {
        const closed = closedInfo();
        document.body.classList.toggle('ordering-closed', !!closed);
        clearTimeout(reopenTimer);
        if (closed) reopenTimer = setTimeout(renderBar, Math.min(closed.until - Date.now() + 1000, 2 ** 31 - 1));

        const banner = document.getElementById('toBanner');
        if (banner) {
            if (closed) banner.innerHTML = `<span class="to-banner-dot off"></span> ${esc(closed.msg)}`;
            else if (isCat()) banner.innerHTML = `<span class="to-banner-dot"></span> ${T('Pedido de {name} · Agregá productos tocando {plus}', { name: esc(table.label), plus: '<b>+</b>' })}`
                + (cfg.approvalMode !== 'direct' ? `<small class="to-banner-sub">${T('Te confirmamos el pedido en breve')}</small>` : '');
            else banner.innerHTML = `<span class="to-banner-dot"></span> ${T('{name} · Pedí desde acá tocando {plus}', { name: esc(table.label), plus: '<b>+</b>' })}`
                + (cfg.tableSessions !== false && !tableOpen ? `<small class="to-banner-sub">${T('El mozo confirma tu primer pedido')}</small>` : '');
        }

        const bar = document.getElementById('toBar');
        if (!bar) return;
        if (myOrders.some(o => !isFresh(o))) {
            myOrders = myOrders.filter(isFresh);
            save(localStorage, ORDERS_KEY, myOrders);
        }
        const n = cartCount();
        const live = myOrders.filter(o => !['entregado', 'rechazado'].includes(orderState[o.id]?.status));
        const hasOrders = myOrders.some(isFresh) || tableHasOrders;
        bar.innerHTML = `
            ${hasOrders ? `<button class="to-bar-orders" type="button">${T('Pedidos')}${live.length ? ` <span class="to-pill">${live.length}</span>` : ''}</button>` : ''}
            <button class="to-bar-cart" type="button" ${n && !closed ? '' : 'disabled'}>
                ${closed ? T('Pedidos cerrados por ahora')
                    : n ? `${T(n === 1 ? 'Ver pedido · {n} producto' : 'Ver pedido · {n} productos', { n })}${hidePrices ? '' : ` · ${money(cartTotal())}`}` : T('Agregá productos con +')}
            </button>`;
        bar.querySelector('.to-bar-cart')?.addEventListener('click', openCart);
        bar.querySelector('.to-bar-orders')?.addEventListener('click', openOrders);
        document.querySelectorAll('.menu-item[data-id]').forEach(updateItemBadge);
    }

    function updateItemBadge(item) {
        const qty = cart[item.dataset.id]?.qty || 0;
        const sub = item.querySelector('.to-sub');
        if (sub) sub.hidden = !qty;
        // La cantidad ocupa siempre su lugar (vacía si es 0): así el "−" y el "+" quedan en columna en todos los productos
        let badge = item.querySelector('.to-qty-badge');
        if (!badge) {
            badge = document.createElement('span');
            badge.className = 'to-qty-badge';
            item.querySelector('.to-add:not(.to-sub)')?.before(badge);
        }
        badge.textContent = qty ? `×${qty}` : '';
    }

    function addToCart(id, name, price) {
        cart[id] = cart[id] || { qty: 0, name: name.trim(), price };
        cart[id].qty = Math.min(cart[id].qty + 1, 20);
        save(sessionStorage, CART_KEY, cart);
        renderBar();
    }

    function setQty(id, qty) {
        if (qty <= 0) delete cart[id];
        else cart[id].qty = Math.min(qty, 20);
        save(sessionStorage, CART_KEY, cart);
        renderBar();
    }

    function openSheet(html) {
        const sheet = document.getElementById('toSheet');
        sheet.querySelector('.to-sheet').innerHTML = html;
        sheet.classList.add('open');
        document.body.style.overflow = 'hidden';
        return sheet.querySelector('.to-sheet');
    }
    function closeSheet() {
        document.getElementById('toSheet')?.classList.remove('open');
        document.body.style.overflow = '';
        clearInterval(tablePoll); tablePoll = null;
    }

    // Vuelve a dibujar el pedido sin perder lo que ya se escribió
    function reopenCart(el) {
        const draft = ['#toNote', '#toName', '#toAddress'].map(id => [id, el.querySelector(id)?.value]);
        openCart();
        draft.forEach(([id, v]) => {
            const field = document.querySelector(`#toSheet ${id}`);
            if (field && v !== undefined) field.value = v;
        });
    }

    function openCart() {
        const addresses = asksAddress() ? load(localStorage, ADDR_KEY, []) : [];
        const lines = Object.entries(cart);
        if (!lines.length) { closeSheet(); return; }
        const el = openSheet(`
            <div class="to-sheet-head">
                <h3>${T('Tu pedido · {mesa}', { mesa: esc(table.label) })}</h3>
                <button class="to-x" type="button" aria-label="${T('Cerrar')}">×</button>
            </div>
            <div class="to-lines">
                ${lines.map(([id, l]) => `
                    <div class="to-line" data-id="${esc(id)}">
                        <div class="to-line-name">${esc(l.name)}${hidePrices || !l.price ? '' : `<small>${money(l.price * l.qty)}</small>`}</div>
                        <div class="to-stepper">
                            <button type="button" data-d="-1" aria-label="${T('Quitar uno')}">−</button>
                            <span>${l.qty}</span>
                            <button type="button" data-d="1" aria-label="${T('Agregar uno')}">+</button>
                        </div>
                    </div>`).join('')}
            </div>
            ${typeof RESTRICTIONS === 'undefined' ? '' : `
            <div class="to-field">${T('¿Alguna restricción? (opcional)')}
                <div class="to-restrictions">
                    ${RESTRICTIONS.map(x => `
                        <button type="button" class="to-restr${restrictions.has(x.id) ? ' on' : ''}" data-r="${x.id}" aria-pressed="${restrictions.has(x.id)}">
                            ${restrictionIcon(x.id, 18)}<span>${esc(T(x.label))}</span>
                        </button>`).join('')}
                </div>
            </div>`}
            <label class="to-field">${T('Otras aclaraciones (opcional)')}
                <textarea id="toNote" maxlength="300" rows="2" placeholder="${T('Ej: leche de almendras, la carne bien cocida…')}"></textarea>
            </label>
            <label class="to-field">${T('Tu nombre')}
                <input id="toName" maxlength="60" required autocomplete="given-name" placeholder="${T('¿A nombre de quién?')}" value="${esc(load(localStorage, NAME_KEY, ''))}">
            </label>
            ${asksAddress() ? `
            <label class="to-field">${T('¿A dónde te lo enviamos?')}
                <input id="toAddress" maxlength="160" required autocomplete="street-address" placeholder="${T('Calle, número, piso y localidad')}" value="${esc(addresses[0] || '')}">
            </label>
            ${addresses.length > 1 ? `<div class="to-addrs" aria-label="${T('Direcciones que ya usaste')}">${addresses.map(a => `<button type="button" class="to-addr">${esc(a)}</button>`).join('')}</div>` : ''}` : ''}
            ${hidePrices ? '' : `<div class="to-total"><span>${T('Total')}</span><b>${money(cartTotal())}</b></div>`}
            ${isCat() ? '' : `<p class="to-hint">${T('Pagás al final, en el local.')}</p>`}
            <p class="to-error" id="toError"></p>
            <button class="to-send" type="button" id="toSend">${T('Enviar pedido')}</button>`);

        el.querySelector('.to-x').addEventListener('click', closeSheet);
        el.querySelectorAll('.to-addr').forEach(b => b.addEventListener('click', () => {
            const input = el.querySelector('#toAddress');
            input.value = b.textContent;
            input.classList.remove('to-invalid');
        }));
        el.querySelectorAll('.to-restr').forEach(b => b.addEventListener('click', () => {
            const on = !restrictions.has(b.dataset.r);
            if (on) restrictions.add(b.dataset.r); else restrictions.delete(b.dataset.r);
            b.classList.toggle('on', on);
            b.setAttribute('aria-pressed', on);
        }));
        el.querySelectorAll('.to-stepper button').forEach(b => b.addEventListener('click', () => {
            const id = b.closest('.to-line').dataset.id;
            setQty(id, (cart[id]?.qty || 0) + Number(b.dataset.d));
            reopenCart(el);
        }));
        el.querySelector('#toSend').addEventListener('click', () => sendOrder(el));
    }

    function getLocation() {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) { reject(new Error(T('Tu navegador no permite compartir la ubicación.'))); return; }
            navigator.geolocation.getCurrentPosition(
                pos => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy }),
                err => reject(new Error(err.code === 1
                    ? T('Para pedir desde la mesa tenés que permitir el acceso a tu ubicación (lo usamos solo para confirmar que estás en el local).')
                    : T('No pudimos obtener tu ubicación. Activá el GPS e intentá de nuevo.'))),
                { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
            );
        });
    }

    async function sendOrder(el) {
        const btn = el.querySelector('#toSend');
        const errEl = el.querySelector('#toError');
        errEl.textContent = '';
        const nameInput = el.querySelector('#toName');
        // Nombre de quien pide, obligatorio también en catering: el QR/NFC identifica al cliente
        // (ej. «Agencia AGP», mesaLabel) y el nombre a la persona (ej. «Juan», customerName)
        const missing = (input, msg) => {
            errEl.textContent = T(msg);
            input.classList.add('to-invalid');
            input.focus();
            input.addEventListener('input', () => input.classList.remove('to-invalid'), { once: true });
        };
        if (!nameInput.value.trim()) return missing(nameInput, 'Escribí tu nombre para enviar el pedido.');
        const addrInput = el.querySelector('#toAddress');
        const address = addrInput?.value.trim() || '';
        if (addrInput && address.length < 4) return missing(addrInput, 'Escribí la dirección de entrega.');
        btn.disabled = true;

        const payload = {
            r: restaurantId,
            mesa: mesaId,
            items: Object.entries(cart).map(([id, l]) => ({ id, qty: l.qty })),
            note: el.querySelector('#toNote').value.trim(),
            name: el.querySelector('#toName').value.trim(),
            restrictions: [...restrictions],
            ...(address && { address }),
        };
        const post = async body => {
            const r = await fetch(`${FUNCTIONS_BASE}/placeOrder`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });
            return { ok: r.ok, data: await r.json().catch(() => ({})) };
        };

        try {
            // Primero sin ubicación: si la mesa está abierta o el comensal está en el
            // Wi-Fi del local, el servidor ya lo verifica y no hace falta pedir GPS.
            btn.textContent = T('Enviando…');
            let { ok, data } = await post(payload);
            if (!ok && data.code === 'need_location') {
                btn.textContent = T('Verificando ubicación…');
                const coords = await getLocation();
                btn.textContent = T('Enviando…');
                ({ ok, data } = await post({ ...payload, coords }));
            }
            if (!ok && (data.code === 'capacity' || data.code === 'closed') && data.until) {
                // Se llenó (o se pausó) mientras armaba el pedido: el menú pasa a mostrar el aviso
                const until = { toMillis: () => data.until };
                cfg = data.code === 'closed' ? { ...cfg, pause: { ...(cfg.pause || {}), until } } : { ...cfg, capacityFullUntil: until };
                renderBar();
            }
            if (!ok) throw new Error(data.error ? T(data.error) : T('No se pudo enviar el pedido.'));

            cart = {};
            restrictions.clear();
            save(sessionStorage, CART_KEY, cart);
            myOrders.unshift({ id: data.orderId, number: data.number, at: Date.now(), mesa: mesaId });
            myOrders = myOrders.slice(0, 20);
            save(localStorage, ORDERS_KEY, myOrders);
            if (payload.name) save(localStorage, NAME_KEY, payload.name);
            if (address) save(localStorage, ADDR_KEY, [address, ...load(localStorage, ADDR_KEY, []).filter(a => a !== address)].slice(0, 3));
            tableData = null; // que "Pedidos de la mesa" se recargue
            watchOrder(data.orderId);
            renderBar();
            openSheet(`
                <div class="to-done">
                    <div class="to-done-num">#${data.number}</div>
                    <h3>${T('¡Pedido enviado!')}</h3>
                    <p>${data.status === 'pendiente'
                        ? T('El equipo lo confirma en un momento y pasa a cocina.')
                        : T('Ya está en cocina.')}</p>
                    <p class="to-hint">${T('Podés seguir su estado en <b>Pedidos</b>.')}</p>
                    <button class="to-send" type="button">${T('Seguir mirando el menú')}</button>
                </div>`).querySelector('.to-send').addEventListener('click', closeSheet);
        } catch (e) {
            errEl.textContent = e.message;
            btn.disabled = false;
            btn.textContent = T('Enviar pedido');
        }
    }

    // ── Pedidos: "Mis pedidos" (este celular) y "Pedidos de la mesa" (todos) ──

    const countsForBill = o => o.status !== 'rechazado';

    // En catering no hay mozo: el rechazo se explica distinto
    const statusInfo = s => {
        const x = s === 'rechazado' && isCat() ? { label: 'No aceptado — contactanos', cls: 'st-rej' } : STATUS[s];
        return x && { ...x, label: T(x.label) };
    };

    function orderBlock(o, { title, mine = false }) {
        const st = statusInfo(o.status) || { label: T('Cargando…'), cls: '' };
        return `
        <div class="to-order${mine ? ' mine' : ''}">
            <div class="to-order-head"><b>${title}</b><span class="to-status ${st.cls}">${st.label}</span></div>
            ${o.items ? `<ul>${o.items.map(i => `<li><span>${i.qty} × ${esc(i.nombre)}</span>${hidePrices || !i.precio ? '' : `<span>${money(i.precio * i.qty)}</span>`}</li>`).join('')}</ul>` : ''}
            ${o.deliveryAddress ? `<p class="to-hint">${T('Se envía a: {dir}', { dir: esc(o.deliveryAddress) })}</p>` : ''}
            ${o.restrictions?.length ? `<div class="to-order-restr">${o.restrictions.map(x => `<span>${restrictionIcon(x.id, 13)} ${esc(T(x.label))}</span>`).join('')}</div>` : ''}
            ${!hidePrices && o.items ? `<div class="to-order-total"><span>${o.status === 'rechazado' ? T('No se cobra') : T('Subtotal')}</span><b>${money(o.total)}</b></div>` : ''}
        </div>`;
    }

    function mineHTML() {
        const mine = myOrders.filter(isFresh);
        if (!mine.length) return `<p class="to-empty">${T('Todavía no hiciste pedidos desde este celular.')}</p>`;
        const total = mine.reduce((s, o) => s + (orderState[o.id] && countsForBill(orderState[o.id]) ? orderState[o.id].total || 0 : 0), 0);
        return mine.map(o => orderBlock({ ...(orderState[o.id] || {}), status: orderState[o.id]?.status },
                { title: T('Pedido #{n}', { n: o.number }), mine: true })).join('')
            + (hidePrices ? '' : `<div class="to-sum"><span>${T('Tu total')}</span><b>${money(total)}</b></div>`);
    }

    function tableHTML() {
        if (!tableData) return `<p class="to-empty">${isCat() ? T('Cargando los pedidos…') : T('Cargando los pedidos de la mesa…')}</p>`;
        if (tableData.error) return `<p class="to-empty">${esc(T(tableData.error))}</p>`;
        if (!tableData.orders.length) return `<p class="to-empty">${isCat() ? T('Todavía no hay pedidos de {name}.', { name: esc(table.label) }) : T('Todavía no hay pedidos en esta mesa.')}</p>`;
        const mineIds = new Set(myOrders.map(o => o.id));
        const total = tableData.orders.filter(countsForBill).reduce((s, o) => s + o.total, 0);
        return tableData.orders.slice().reverse().map(o => orderBlock(o, {
                title: `#${o.number} · ${esc(o.customerName || T('Sin nombre'))}${mineIds.has(o.id) ? ' ' + T('(vos)') : ''}`,
                mine: mineIds.has(o.id),
            })).join('')
            + (hidePrices ? '' : `<div class="to-sum"><span>${isCat() ? T('Total') : T('Total de la mesa')}</span><b>${money(total)}</b></div>`);
    }

    async function fetchTableOrders() {
        try {
            const r = await fetch(`${FUNCTIONS_BASE}/tableOrders`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ r: restaurantId, mesa: mesaId }),
            });
            const data = await r.json().catch(() => ({}));
            tableData = r.ok ? { orders: data.orders || [] } : { error: data.error || 'No se pudieron cargar los pedidos.' };
            if (r.ok) {
                const had = tableHasOrders;
                tableHasOrders = (data.orders || []).length > 0;
                if (had !== tableHasOrders && active) renderBar();
            }
        } catch {
            tableData = tableData || { error: 'Sin conexión. Reintentando…' };
        }
        if (ordersTab === 'table' && document.querySelector('#toSheet.open .to-orders')) openOrders('table');
    }

    function openOrders(tab = ordersTab) {
        ordersTab = tab;
        const sheetBody = document.querySelector('#toSheet .to-sheet');
        const keepScroll = document.querySelector('#toSheet.open .to-orders') ? sheetBody.scrollTop : 0;
        const el = openSheet(`
            <div class="to-sheet-head">
                <h3>${T('Pedidos · {mesa}', { mesa: esc(table.label) })}</h3>
                <button class="to-x" type="button" aria-label="${T('Cerrar')}">×</button>
            </div>
            <div class="to-tabs" role="tablist">
                <button type="button" role="tab" class="to-tab${tab === 'mine' ? ' on' : ''}" data-tab="mine" aria-selected="${tab === 'mine'}">${T('Mis pedidos')}</button>
                <button type="button" role="tab" class="to-tab${tab === 'table' ? ' on' : ''}" data-tab="table" aria-selected="${tab === 'table'}">${isCat() ? T('Pedidos de {name}', { name: esc(table.label) }) : T('Pedidos de la mesa')}</button>
            </div>
            <div class="to-orders">${tab === 'mine' ? mineHTML() : tableHTML()}</div>`);
        el.scrollTop = keepScroll;
        el.querySelector('.to-x').addEventListener('click', closeSheet);
        el.querySelectorAll('.to-tab').forEach(b => b.addEventListener('click', () => openOrders(b.dataset.tab)));

        // La vista de la mesa se actualiza cada 15 s mientras está abierta
        if (tab === 'table' && !tablePoll) {
            fetchTableOrders();
            tablePoll = setInterval(fetchTableOrders, 15000);
        } else if (tab === 'mine' && tablePoll) {
            clearInterval(tablePoll); tablePoll = null;
        }
    }

    function watchOrder(id) {
        if (orderUnsubs[id] || typeof db === 'undefined') return;
        orderUnsubs[id] = db.collection('restaurants').doc(restaurantId).collection('pedidos').doc(id)
            .onSnapshot(doc => {
                if (!doc.exists) return;
                const prev = orderState[id]?.status;
                orderState[id] = doc.data();
                const now = orderState[id].status;
                if (prev && prev !== now && STATUS[now]) toast(T('Pedido #{n}: {status}', { n: orderState[id].number, status: statusInfo(now).label }));
                if (active) renderBar();
                if (document.querySelector('#toSheet.open .to-orders')) openOrders();
            }, () => {});
    }

    function toast(msg) {
        const t = document.getElementById('toToast');
        if (!t) return;
        t.textContent = msg;
        t.classList.add('show');
        if (navigator.vibrate) navigator.vibrate(200);
        clearTimeout(t._h);
        t._h = setTimeout(() => t.classList.remove('show'), 4500);
    }
})();
