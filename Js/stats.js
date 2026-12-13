// stats.js — Estadísticas de ventas (estadisticas.html). Los números los calcula la function salesStats
// (functions/chains.js), que además valida el plan; acá solo se suman los locales elegidos y se dibuja.

(() => {
    const $ = id => document.getElementById(id);
    const esc   = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const money = n => '$' + Math.round(n).toLocaleString('es-AR');
    const num   = n => Math.round(n).toLocaleString('es-AR');
    const day   = d => new Date(d + 'T12:00:00').toLocaleDateString('es-AR', { day: 'numeric', month: 'short' });
    const pct   = (a, b) => b ? Math.round((a - b) / b * 100) : null;
    let days = 30, rest = '', cache = {};

    initThemeToggle('themeBtn');
    auth.onAuthStateChanged(user => {
        if (!user) { location.href = './login.html'; return; }
        document.querySelectorAll('[data-days]').forEach(b => b.addEventListener('click', () => load(+b.dataset.days)));
        $('stRest').addEventListener('change', e => { rest = e.target.value; draw(); });
        load(days);
    });

    async function load(n) {
        days = n;
        document.querySelectorAll('[data-days]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.days === n)));
        if (!cache[n]) {
            $('stBody').classList.add('loading');
            try { cache[n] = await SupportAccess.call('salesStats', { days: n }); }
            catch (e) {
                if (days !== n) return;
                $('stBody').classList.remove('loading');
                const plan = /plan/i.test(e.message);
                $('stBody').innerHTML = message(plan ? 'Estadísticas de ventas' : 'No pudimos cargar las estadísticas',
                    plan ? 'Mirá qué se vende más, en qué horarios y cómo le va a cada local. Está incluido en el plan para cadenas.' : e.message,
                    plan ? '<a class="btn-tool" href="./checkout.html?renovar=1">Ver planes</a>' : '');
                return;
            }
        }
        if (days !== n) return;   // eligió otro período mientras cargaba
        $('stBody').classList.remove('loading');
        const list = cache[n].restaurants, sel = $('stRest');
        sel.hidden = list.length < 2;
        sel.innerHTML = '<option value="">Todos los locales</option>' + list.map(r => `<option value="${esc(r.id)}">${esc(r.nombre)}</option>`).join('');
        sel.value = rest;
        draw();
    }

    const message = (title, text, extra = '') => `<div class="st-card st-msg"><h3>${esc(title)}</h3><p>${esc(text)}</p>${extra}</div>`;

    function merge(list) {
        const out = { n: 0, t: 0, h: {}, items: new Map(), prev: { n: 0, t: 0 } };
        list.forEach(r => {
            out.n += r.n; out.t += r.t; out.prev.n += r.prev.n; out.prev.t += r.prev.t;
            Object.entries(r.h).forEach(([h, n]) => { out.h[h] = (out.h[h] || 0) + n; });
            r.items.forEach(x => {
                const i = out.items.get(x.n) || { n: x.n, q: 0, t: 0 };
                i.q += x.q; i.t += x.t; out.items.set(x.n, i);
            });
        });
        out.items = [...out.items.values()].sort((a, b) => b.q - a.q || b.t - a.t);
        return out;
    }

    function delta(a, b) {
        const p = pct(a, b);
        if (p === null) return '<small>Sin ventas en el período anterior</small>';
        return `<small>${licon(p > 0 ? 'trending-up' : p < 0 ? 'trending-down' : 'minus', 14)} ${p > 0 ? '+' : ''}${p} % que los ${days} días anteriores</small>`;
    }
    const bar = (v, max) => `<span class="st-bar"><i style="width:${max ? Math.max(1, v / max * 100) : 0}%"></i></span>`;

    function draw() {
        const data = cache[days];
        if (!data) return;
        $('stRange').textContent = `${day(data.from)} al ${day(data.to)}`;
        const all = data.restaurants, d = merge(rest ? all.filter(r => r.id === rest) : all);
        if (!d.n) {
            $('stBody').innerHTML = message('Todavía no hay ventas en este período',
                'Cuando tus clientes pidan desde la mesa con el QR o el NFC, acá vas a ver qué se vende más y en qué horarios.');
            return;
        }
        const avg = d.t / d.n, prevAvg = d.prev.n ? d.prev.t / d.prev.n : 0;
        const top = d.items.slice(0, 10), maxQ = top[0]?.q || 0;
        const used = Object.keys(d.h).map(Number), from = Math.min(...used), to = Math.max(...used);
        const hours = Array.from({ length: to - from + 1 }, (_, i) => ({ h: from + i, n: d.h[from + i] || 0 }));
        const maxH = Math.max(...hours.map(x => x.n)), peak = hours.find(x => x.n === maxH), step = Math.ceil(hours.length / 8);
        const locals = [...all].sort((a, b) => b.t - a.t), maxT = locals[0]?.t || 0;

        $('stBody').innerHTML = `
            <div class="st-kpis">
                <div class="st-card st-kpi"><span>Ventas</span><strong>${money(d.t)}</strong>${delta(d.t, d.prev.t)}</div>
                <div class="st-card st-kpi"><span>Pedidos</span><strong>${num(d.n)}</strong>${delta(d.n, d.prev.n)}</div>
                <div class="st-card st-kpi"><span>Promedio por pedido</span><strong>${money(avg)}</strong>${delta(avg, prevAvg)}</div>
            </div>
            <div class="st-grid">
                ${all.length > 1 && !rest ? `<section class="st-card wide"><h3>Comparación entre locales</h3><p class="st-sub">Ventas de cada local en el período</p>
                    <table class="st-table"><thead><tr><th>Local</th><th>Ventas</th><th>Pedidos</th><th>Promedio</th></tr></thead><tbody>
                    ${locals.map(r => `<tr><td>${esc(r.nombre)}${bar(r.t, maxT)}</td><td>${money(r.t)}</td><td>${num(r.n)}</td><td>${r.n ? money(r.t / r.n) : '–'}</td></tr>`).join('')}
                    </tbody></table></section>` : ''}
                <section class="st-card"><h3>Lo más pedido${d.items.length >= 10 ? ' (Top 10)' : ''}</h3><p class="st-sub">${d.items.length > 10 ? 'Los 10 productos con más unidades vendidas' : 'Unidades vendidas'}</p>
                    <table class="st-table"><thead><tr><th>Producto</th><th>Unidades</th><th>Ventas</th></tr></thead><tbody>
                    ${top.map(x => `<tr><td>${esc(x.n)}${bar(x.q, maxQ)}</td><td>${num(x.q)}</td><td>${money(x.t)}</td></tr>`).join('')}
                    </tbody></table></section>
                <section class="st-card"><h3>Horarios</h3><p class="st-sub">Más pedidos entre las ${peak.h} y las ${(peak.h + 1) % 24} h: ${num(maxH)}</p>
                    <div class="st-hours">${hours.map(x => `<button type="button" data-tip="${x.h} a ${(x.h + 1) % 24} h · ${num(x.n)} pedido${x.n === 1 ? '' : 's'}" aria-label="De ${x.h} a ${(x.h + 1) % 24} h: ${x.n} pedidos">${x.n ? `<i style="height:${Math.max(2, x.n / maxH * 100)}%"></i>` : ''}</button>`).join('')}</div>
                    <div class="st-axis" aria-hidden="true">${hours.map((x, i) => `<span>${i % step ? '' : x.h + ' h'}</span>`).join('')}</div>
                </section>
            </div>`;
    }

    // Detalle de cada hora (mouse, teclado o toque)
    const tip = $('stTip');
    const show = e => {
        const b = e.target.closest?.('[data-tip]');
        if (!b) { tip.hidden = true; return; }
        const r = b.getBoundingClientRect(), i = b.querySelector('i')?.getBoundingClientRect();
        tip.textContent = b.dataset.tip; tip.hidden = false;
        const half = tip.offsetWidth / 2 + 8;
        tip.style.left = Math.min(Math.max(r.left + r.width / 2, half), innerWidth - half) + 'px';
        tip.style.top  = (i ? i.top : r.bottom) + 'px';
    };
    document.addEventListener('mouseover', show);
    document.addEventListener('focusin', show);
    document.addEventListener('scroll', () => { tip.hidden = true; }, { passive: true });
})();
