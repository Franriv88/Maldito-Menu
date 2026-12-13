// chains.js — «Mis restaurantes» con varios locales: límite de restaurantes del plan (elegir cuáles se editan),
// copiar el menú o los precios a otros locales y acceso a las estadísticas. El servidor (functions/chains.js) valida todo.
// Usa de dashboard.js: grid, myRestaurants, esc. Lo carga dashboard.html antes que dashboard.js.

const Chains = (() => {
    const $ = id => document.getElementById(id);
    let info = null, access = null, seq = 0;
    const fecha  = ms => new Date(ms).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' });
    const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
    const isSuper = () => auth.currentUser?.email === 'frivasv2388@gmail.com';
    const has = id => isSuper() ? id !== 'priority_support'
        : !!info && (info.state === 'trial' || info.state === 'active') && !!hasBenefit(info.benefits, id) && !(id === 'priority_support' && info.state === 'trial');
    const planLabel = () => info?.tier?.label || '';
    const isLocked = id => !!access?.locked.includes(id);

    // ── Estado ────────────────────────────────────────────────
    function setPlan(i) { info = i; paint(); refresh(); }

    async function refresh() {
        if (!info) return;
        const mine = ++seq, rests = myRestaurants;
        // Con un solo restaurante no hay límite que revisar (salvo que haya quedado bloqueado)
        const next = rests.length > 1 || rests.some(r => r.data.locked)
            ? await SupportAccess.call('restaurantAccess', {}).catch(e => { console.warn('restaurantAccess:', e.message); return null; }) : null;
        if (mine !== seq) return;   // llegó un pedido más nuevo
        // Si el servidor no respondió, se muestra lo último que guardó
        access = next || { over: false, locked: rests.filter(r => r.data.locked).map(r => r.id), editable: [], limit: null };
        paint();
        if (access.over && !access.chosen && !access.startsAt && !modal.asked) { modal.asked = true; openPicker(); }
    }

    function paint() {
        const many = myRestaurants.length > 1;
        $('copyMenuBtn').hidden = !(many && has('multi_menu'));
        $('statsLink').hidden   = !(myRestaurants.length && has('sales_stats'));
        grid.querySelectorAll('.rest-card').forEach(card => {
            const locked = isLocked(card.dataset.rest), note = card.querySelector('[data-locked]');
            card.classList.toggle('locked', locked);
            card.querySelectorAll('[data-needs-edit]').forEach(b => { b.hidden = locked; });
            card.querySelector('.btn-rename').hidden = locked;
            note.hidden = !locked;
            note.innerHTML = locked ? `${licon('lock', 13)} <span>Solo lectura: tus clientes ven el menú, pero no se puede editar ni recibe pedidos.</span>` : '';
        });
        const el = $('limitNote');
        el.hidden = !access?.over;
        if (!access?.over) return;
        const kept = access.editable.map(id => esc(myRestaurants.find(r => r.id === id)?.data.nombre || '')).join(', ');
        const one = access.limit === 1;
        el.innerHTML = `${licon('lock', 18)}
            <div><b>${access.startsAt ? `Desde el ${fecha(access.startsAt)}, tu plan ${esc(access.plan)} incluye ${plural(access.limit, 'restaurante', 'restaurantes')}`
                : `Tu plan incluye ${plural(access.limit, 'restaurante', 'restaurantes')} y tenés ${myRestaurants.length}`}</b>
            <span>${access.chosen ? `${access.startsAt ? 'Vas a seguir editando' : 'Estás editando'}: ${kept}.`
                : access.startsAt ? `Elegí ${one ? 'cuál querés' : 'cuáles querés'} seguir editando. Si no elegís, ${one ? `queda el más antiguo: ${kept}` : `quedan los más antiguos: ${kept}`}.`
                : `Por ahora podés editar ${kept}. Elegí ${one ? 'cuál querés' : 'cuáles querés'} conservar.`}
                Los demás ${access.startsAt ? 'van a quedar' : 'quedan'} visibles para tus clientes, pero sin edición ni pedidos.
                ${access.changeFrom ? `Podés cambiar la elección desde el ${fecha(access.changeFrom)}.` : ''}</span></div>
            <div class="limit-actions">
                ${access.changeFrom ? '' : `<button type="button" class="btn-tool" data-pick>${access.chosen ? 'Cambiar' : 'Elegir'}</button>`}
                <a class="btn-tool" href="./checkout.html?renovar=1">Mejorar plan</a>
            </div>`;
        el.querySelector('[data-pick]')?.addEventListener('click', openPicker);
    }

    // ── Modal ─────────────────────────────────────────────────
    const modal = {
        asked: false,
        open({ title, html, ok, cancel = 'Cancelar', onOk }) {
            $('chainsTitle').textContent = title;
            $('chainsBody').innerHTML = html;
            $('chainsError').textContent = '';
            $('chainsCancel').textContent = cancel;
            const btn = $('chainsOk');
            btn.textContent = ok || ''; btn.hidden = !ok; btn.disabled = false;
            this.busy = false;
            btn.onclick = async () => {
                $('chainsError').textContent = '';
                this.busy = true; btn.disabled = true; btn.textContent = 'Un momento…';
                try { await onOk(); }
                catch (e) { $('chainsError').textContent = e.message; btn.disabled = false; btn.textContent = ok; this.busy = false; }
            };
            $('chainsModal').classList.add('visible');
        },
        close() { if (!this.busy) $('chainsModal').classList.remove('visible'); },
        done() { this.busy = false; this.close(); },
    };
    const restName = r => esc(r.data.nombre || 'Sin nombre');

    // ── Elegir qué restaurantes se siguen editando ────────────
    function openPicker() {
        if (!access?.over) return;
        const one = access.limit === 1, type = one ? 'radio' : 'checkbox';
        modal.open({
            title: one ? '¿Con qué restaurante querés seguir?' : `Elegí los ${access.limit} restaurantes que querés seguir editando`,
            html: `<p class="chains-text">${access.startsAt ? `Desde el ${fecha(access.startsAt)} tu` : 'Tu'} plan incluye ${plural(access.limit, 'restaurante', 'restaurantes')}.
                    Los demás quedan visibles para tus clientes, pero no se pueden editar ni reciben pedidos. No se borra nada: si mejorás el plan, los recuperás como estaban.</p>
                <div class="chains-list">${myRestaurants.map(r => `<label><input type="${type}" name="keepRest" value="${r.id}" ${access.chosen && access.editable.includes(r.id) ? 'checked' : ''}><span>${restName(r)}</span></label>`).join('')}</div>
                <p class="chains-text small">${access.startsAt ? 'Hasta esa fecha podés cambiar la elección cuando quieras.' : 'Vas a poder cambiar la elección dentro de 30 días.'}</p>`,
            ok: 'Confirmar', cancel: 'Ahora no',
            onOk: async () => {
                const keep = [...$('chainsBody').querySelectorAll('input:checked')].map(i => i.value);
                if (keep.length !== access.limit) throw new Error(`Elegí ${plural(access.limit, 'restaurante', 'restaurantes')}.`);
                access = await SupportAccess.call('restaurantAccess', { keep });
                paint(); modal.done();
            },
        });
    }

    // ── Copiar el menú o los precios a otros locales ──────────
    function openCopy() {
        const list = myRestaurants.filter(r => !isLocked(r.id));
        modal.open({
            title: 'Copiar menú entre locales',
            html: `<label class="chains-field">Copiar desde
                    <select id="copyFrom" class="sa-select">${myRestaurants.map(r => `<option value="${r.id}">${restName(r)}</option>`).join('')}</select></label>
                <div class="chains-field">Hacia
                    <label class="chains-all"><input type="checkbox" id="copyAll" checked> Todos</label>
                    <div class="chains-list" id="copyTo"></div></div>
                <div class="chains-field">Qué copiar
                    <div class="chains-list">
                        <label><input type="radio" name="copyMode" value="prices" checked><span><b>Solo los precios</b><small>Actualiza los productos que se llaman igual. No cambia nada más.</small></span></label>
                        <label><input type="radio" name="copyMode" value="menu"><span><b>Todo el menú</b><small>Reemplaza secciones, productos, precios y fotos.</small></span></label>
                        <label class="chains-sub" id="copyDesignRow" hidden><input type="checkbox" id="copyDesign" checked><span><b>También el diseño</b><small>Colores, tipografías, fondos, logo e idiomas.</small></span></label>
                    </div></div>
                <p class="chains-text small" id="copyHint"></p>`,
            ok: 'Copiar',
            onOk: async () => {
                const to = [...$('copyTo').querySelectorAll('input:checked')].map(i => i.value);
                if (!to.length) throw new Error('Elegí al menos un local de destino.');
                const mode = document.querySelector('input[name=copyMode]:checked').value;
                const { results } = await SupportAccess.call('copyMenu', { from: $('copyFrom').value, to, mode, design: $('copyDesign').checked });
                showResults(results, mode);
            },
        });
        const paintTo = () => {
            const from = $('copyFrom').value;
            $('copyTo').innerHTML = list.filter(r => r.id !== from).map(r => `<label><input type="checkbox" value="${r.id}" ${$('copyAll').checked ? 'checked' : ''}><span>${restName(r)}</span></label>`).join('')
                || '<p class="chains-text small">No hay otro local que se pueda editar.</p>';
        };
        const paintMode = () => {
            const full = document.querySelector('input[name=copyMode]:checked').value === 'menu';
            $('copyDesignRow').hidden = !full;
            $('copyHint').textContent = full
                ? 'No cambia la dirección, las redes, las mesas ni los pedidos de cada local. Si te arrepentís, en el editor de cada uno tenés «Volver al menú anterior».'
                : 'Guardá antes los cambios en el editor del local de origen.';
        };
        $('copyFrom').addEventListener('change', paintTo);
        $('copyAll').addEventListener('change', () => $('copyTo').querySelectorAll('input').forEach(i => { i.checked = $('copyAll').checked; }));
        $('copyTo').addEventListener('change', () => { $('copyAll').checked = [...$('copyTo').querySelectorAll('input')].every(i => i.checked); });
        document.querySelectorAll('input[name=copyMode]').forEach(i => i.addEventListener('change', paintMode));
        paintTo(); paintMode();
    }

    function showResults(results, mode) {
        const line = r => {
            if (!r.ok) return 'No se pudo copiar. Intentá de nuevo.';
            if (mode === 'menu') return `Menú copiado: ${plural(r.products, 'producto', 'productos')}.`;
            const base = r.updated ? `${plural(r.updated, 'precio actualizado', 'precios actualizados')}.` : 'Ya tenía los mismos precios.';
            return base + (r.missingCount ? ` Sin cambios porque no ${r.missingCount === 1 ? 'está' : 'están'} en el local de origen: ${r.missing.slice(0, 8).map(esc).join(', ')}${r.missingCount > 8 ? ` y ${r.missingCount - 8} más` : ''}.` : '');
        };
        modal.open({
            title: results.every(r => r.ok) ? 'Listo' : 'Se copió con errores',
            html: `<ul class="chains-results">${results.map(r => `<li class="${r.ok ? '' : 'bad'}">${licon(r.ok ? 'check' : 'alert-circle', 15)}<span><b>${esc(r.nombre)}</b>${line(r)}</span></li>`).join('')}</ul>`,
            ok: '', cancel: 'Cerrar',
        });
    }

    document.addEventListener('DOMContentLoaded', () => {
        $('copyMenuBtn').addEventListener('click', openCopy);
        $('chainsCancel').addEventListener('click', () => modal.close());
        $('chainsModal').addEventListener('click', e => { if (e.target === e.currentTarget) modal.close(); });
        document.addEventListener('keydown', e => { if (e.key === 'Escape') modal.close(); });
    });

    return { setPlan, refresh, has, planLabel };
})();
