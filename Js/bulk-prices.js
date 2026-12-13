// bulk-prices.js — «Cambiar todos los precios» del editor: sube o baja todo el menú un monto fijo o un porcentaje.
// Solo cambia los precios en pantalla (se pueden revisar y deshacer): se publican con «Guardar menú».
// Beneficio opt-in del plan: bulk_prices (applyBenefitGating en script.js bloquea la sección).

(() => {
    const $ = id => document.getElementById(id);
    const money = n => '$' + n.toLocaleString('es-AR');

    // Precio nuevo. dir: 1 sube, −1 baja · unit: 'amount' | 'percent' · step: redondeo del porcentaje ($1, $10, $50, $100…)
    function newPrice(price, { dir, unit, value, step }) {
        if (unit === 'amount') return Math.round((price + dir * value) * 100) / 100;
        const next = Math.round(Math.round(price * (100 + dir * value)) / 100 / step) * step;
        return dir > 0 ? Math.max(next, price) : Math.min(next, price);   // el redondeo nunca va para el otro lado
    }

    const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const QUICK = { percent: [5, 10, 15, 20], amount: [500, 1000, 1500, 2000] };   // valores de un toque

    // En qué terminan los precios con cada redondeo
    const ENDS = { 10: '0', 50: '00 o 50', 100: '00', 500: '000 o 500' };

    let undo = null;   // [{ input, before, after }] del último cambio

    function init() {
        const box = $('bulkPrices');
        if (!box) return;
        const seg = id => $(id).querySelector('button.active').dataset.value;
        const opts = () => ({
            dir: seg('bpDir') === 'down' ? -1 : 1, unit: seg('bpUnit'),
            value: parseFloat($('bpValue').value) || 0, step: Number(seg('bpRound')),
        });
        // Productos con precio cargado (los vacíos, los de $0 y las notas no cambian)
        const items = () => [...document.querySelectorAll('#admin-menu-container .admin-item')]
            .filter(i => i.dataset.nota !== '1' && i.querySelector('.input-product').value.trim())
            .map(i => ({ item: i, input: i.querySelector('.input-price'), price: parseFloat(i.querySelector('.input-price').value) }))
            .filter(x => x.price > 0);

        // Vista previa: un ejemplo con un producto del menú y cualquier problema antes de aplicar
        function check() {
            const o = opts(), list = items(), msg = $('bpPreview'), btn = $('bpApply');
            $('bpRoundRow').hidden = o.unit !== 'percent';
            $('bpQuick').innerHTML = QUICK[o.unit].map(v => `<button type="button" data-v="${v}" class="${v === o.value ? 'active' : ''}" aria-pressed="${v === o.value}">${o.unit === 'percent' ? `${v}%` : money(v)}</button>`).join('');
            btn.textContent = o.dir > 0 ? 'Subir todos los precios' : 'Bajar todos los precios';
            const changes = list.map(x => ({ ...x, next: newPrice(x.price, o) }));
            const bad = changes.filter(x => x.next <= 0);
            // Qué hace el redondeo elegido, con un precio del menú que de verdad cambie al redondearse
            const exact = x => newPrice(x.price, { ...o, step: 1 });
            const r = o.value > 0 && !bad.length ? changes.find(x => exact(x) !== x.next) || changes[0] : null;
            $('bpRoundHelp').textContent = o.step === 1
                ? `Queda el resultado exacto del porcentaje${r ? `, por ejemplo ${money(exact(r))}` : ''}.`
                : `Los precios terminan en ${ENDS[o.step]}${r && exact(r) !== r.next ? `: ${money(exact(r))} queda en ${money(r.next)}` : ''}.`;
            msg.classList.toggle('bad', !!(o.value > 0 && bad.length));
            btn.disabled = !(o.value > 0 && list.length && !bad.length);
            if (!list.length) msg.textContent = 'Todavía no hay productos con precio.';
            else if (!(o.value > 0)) msg.textContent = `Va a cambiar ${list.length === 1 ? '1 producto' : `${list.length} productos`}.`;
            else if (bad.length) msg.textContent = `No se puede: ${bad.length === 1 ? `«${bad[0].item.querySelector('.input-product').value.trim()}» quedaría` : `${bad.length} productos quedarían`} en $0 o menos.`;
            else {
                const ex = changes[0];
                msg.innerHTML = `<span class="pl-ex"><span>${esc(ex.item.querySelector('.input-product').value.trim())}</span><s>${money(ex.price)}</s><b>${money(ex.next)}</b></span>`
                    + `<small>Ejemplo. Cambia ${list.length === 1 ? '1 producto' : `${list.length} productos`}.</small>`;
            }
            return btn.disabled ? null : changes;
        }

        function apply() {
            const changes = check();
            if (!changes || box.classList.contains('feature-locked')) return;
            const inDesc = document.querySelectorAll('#admin-menu-container .admin-item').length
                ? [...document.querySelectorAll('#admin-menu-container .input-description')].filter(d => /\$\s?\d/.test(d.value)).length : 0;
            undo = changes.filter(x => x.next !== x.price).map(x => ({ input: x.input, before: x.input.value, after: String(x.next) }));
            undo.forEach(u => { u.input.value = u.after; u.input.classList.add('price-changed'); });
            $('bpValue').value = '';   // así un segundo clic no vuelve a aplicar el aumento
            check();
            $('bpDoneText').innerHTML = `<b>${undo.length === 1 ? 'Cambió 1 precio' : `Cambiaron ${undo.length} precios`} en el editor.</b> Revisalos y tocá <b>Guardar menú</b> para publicarlos.`
                + (inDesc ? ` Hay ${inDesc === 1 ? '1 descripción' : `${inDesc} descripciones`} con precios escritos: ${inDesc === 1 ? 'esa no cambió, corregila' : 'esas no cambiaron, corregilas'} a mano.` : '');
            $('bpDone').hidden = false;
        }

        const clear = () => { $('bpDone').hidden = true; undo?.forEach(u => u.input.classList.remove('price-changed')); undo = null; };
        ['bpDir', 'bpUnit', 'bpRound'].forEach(id => $(id).addEventListener('click', e => {
            const b = e.target.closest('button');
            if (!b || b.classList.contains('active')) return;
            $(id).querySelectorAll('button').forEach(x => { x.classList.toggle('active', x === b); x.setAttribute('aria-pressed', String(x === b)); });
            if (id === 'bpUnit') $('bpValue').value = '';   // 1500 pesos no son 1500 %
            check();
        }));
        $('bpQuick').addEventListener('click', e => {
            const v = e.target.closest('button')?.dataset.v;
            if (!v) return;
            $('bpValue').value = v;
            check();
            $('bpQuick').querySelector(`[data-v="${v}"]`).focus();   // check() vuelve a dibujar los botones
        });
        $('bpValue').addEventListener('input', check);
        $('bpValue').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); clearAndApply(); } });
        const clearAndApply = () => { if (check()) { clear(); apply(); } };
        $('bpApply').addEventListener('click', clearAndApply);
        $('bpUndo').addEventListener('click', () => {
            // No pisa los precios que se corrigieron a mano después
            undo?.forEach(u => { if (u.input.value === u.after) u.input.value = u.before; });
            clear(); check();
        });
        document.addEventListener('menusaved', clear);   // ya publicado: el editor y el menú coinciden
        box.closest('details')?.addEventListener('toggle', check);
        check();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

    window.BulkPrices = { newPrice };
})();
