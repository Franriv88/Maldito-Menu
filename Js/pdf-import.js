// Js/pdf-import.js — «Importar desde PDF» del editor (admin.html).
// 1. El dueño elige el PDF de su carta y las páginas que son menú (se preseleccionan las que tienen precios).
// 2. Cada página se lee con PDF.js: el texto con su posición va a PdfMenuParser (Js/pdf-menu-parser.js), que arma
//    columnas, títulos, productos, precios, notas, encabezado y pie. La página se dibuja en un canvas para tomar
//    los colores (fondo, fondo propio de cada columna y si tiene arco, color de títulos y de productos) y para
//    recortar el encabezado (el logo, aunque sea un dibujo) como imagen PNG sin fondo.
//    Cada página es una hoja del menú (config/images.sheets), con sus columnas y sus colores.
// 3. Vista previa con lo detectado (los colores de cada hoja se pueden cambiar ahí) y opciones (reemplazar o agregar
//    al final; copiar o no el diseño).
// 4. Antes de escribir se guarda una copia del menú actual en config/importBackup: «Volver al menú anterior».
// Usa globales de script.js: restRef, isReadonly, newCatKey, canAddSections, esc, licon, confirmModal,
// uploadLogoToStorage, SOCIAL_NETS, menuSheets, normalizeSheet, MAX_SHEETS; y de Js/fonts.js: FONT_GROUPS, ALL_FONTS.

(function () {
    'use strict';
    const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38';
    const MENU_W = 860;            // ancho del menú en pantalla (px): referencia para convertir tamaños del PDF
    const MAX_PAGES_LIST = 24;     // páginas que se muestran para elegir
    let pdfjs = null;

    async function loadPdfJs() {
        if (pdfjs) return pdfjs;
        pdfjs = await import(`${PDFJS}/build/pdf.min.mjs`);
        pdfjs.GlobalWorkerOptions.workerSrc = `${PDFJS}/build/pdf.worker.min.mjs`;
        return pdfjs;
    }

    // ── Utilidades de color ──────────────────────────────────
    const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const toHex = c => '#' + c.slice(0, 3).map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
    const hexToRgbArr = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    // Color más frecuente (agrupando parecidos)
    function modeColor(samples) {
        const m = new Map();
        for (const c of samples) {
            const k = (c[0] >> 4) << 8 | (c[1] >> 4) << 4 | (c[2] >> 4);
            const b = m.get(k) || { n: 0, r: 0, g: 0, b: 0 };
            b.n++; b.r += c[0]; b.g += c[1]; b.b += c[2];
            m.set(k, b);
        }
        let best = null;
        m.forEach(b => { if (!best || b.n > best.n) best = b; });
        return best ? [best.r / best.n, best.g / best.n, best.b / best.n] : null;
    }

    // Imagen de la página dibujada (para leer colores)
    function pixelReader(canvas) {
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        const { width: w, height: h } = canvas;
        const data = ctx.getImageData(0, 0, w, h).data;
        const at = (x, y) => {
            x = Math.max(0, Math.min(w - 1, Math.round(x))); y = Math.max(0, Math.min(h - 1, Math.round(y)));
            const i = (y * w + x) * 4;
            return [data[i], data[i + 1], data[i + 2]];
        };
        return { w, h, at, data };
    }

    // Color del texto dentro de un recuadro: lo que más se diferencia del fondo del recuadro
    function textColorIn(px, x0, y0, x1, y1) {
        const pts = [];
        const stepX = Math.max(1, (x1 - x0) / 120), stepY = Math.max(1, (y1 - y0) / 18);
        for (let y = y0; y <= y1; y += stepY) for (let x = x0; x <= x1; x += stepX) pts.push(px.at(x, y));
        if (pts.length < 6) return null;
        const bg = modeColor(pts);
        const ds = pts.map(p => dist(p, bg));
        const maxD = Math.max(...ds);
        if (maxD < 45) return null;
        const ink = pts.filter((p, i) => ds[i] >= maxD * 0.72);
        const avg = [0, 1, 2].map(k => ink.reduce((t, p) => t + p[k], 0) / ink.length);
        return { color: avg, bg };
    }
    // El color que más se repite entre varios textos
    function dominantOf(list) {
        const ok = list.filter(Boolean);
        return ok.length ? modeColor(ok) : null;
    }

    // Dibujos del encabezado que siguen por debajo de él (ej. la cola de una letra grande del logo): se toman enteros.
    // Las líneas largas o finas (la que separa las columnas) no son del logo: se devuelven aparte para sacarlas.
    function hangingInk(px, bg, y0) {
        const ink = (x, y) => x >= 0 && y >= 0 && x < px.w && y < px.h && dist(px.at(x, y), bg) > 40;
        const mask = new Set(), lines = [], done = new Set();
        let bottom = y0 - 1;
        for (let sx = 2; sx < px.w - 2; sx++) {
            if (!ink(sx, y0) || !ink(sx, y0 - 1) || done.has(y0 * px.w + sx)) continue;
            const comp = [], stack = [[sx, y0]];
            let minX = sx, maxX = sx, maxY = y0;
            while (stack.length) {
                const [x, y] = stack.pop(), k = y * px.w + x;
                if (y < y0 || done.has(k) || !ink(x, y)) continue;
                done.add(k); comp.push(k);
                minX = Math.min(minX, x); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
                stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
            }
            if (maxY - y0 > px.h * 0.15 || maxX - minX < 6 || maxX - minX > px.w * 0.5) {
                let top = y0;
                while (top > 0 && ink(sx, top - 1) && !ink(sx - 8, top - 1) && !ink(sx + 8, top - 1)) top--;
                let end = sx;
                while (ink(end + 1, y0)) end++;
                lines.push([sx, end, top]);
                continue;
            }
            // Se incluye también el borde suavizado (1 px alrededor)
            comp.forEach(k => [0, 1, -1, px.w, -px.w].forEach(d => mask.add(k + d)));
            bottom = Math.max(bottom, maxY + 1);
        }
        return { mask, lines: lines.filter(([a, b]) => b - a < px.w * 0.02), bottom };
    }

    // ── Diseño de la página: colores, columnas con fondo propio y logo ──
    async function extractDesign(page, analysis, { withLogo = true } = {}) {
        const vp1 = page.getViewport({ scale: 1 });
        const s = Math.min(2.5, 1600 / vp1.width);
        const vp = page.getViewport({ scale: s });
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(vp.width); canvas.height = Math.ceil(vp.height);
        await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
        const px = pixelReader(canvas);

        // Fondo de la página: el color de los bordes
        const edge = [];
        for (let x = 4; x < px.w - 4; x += 6) { edge.push(px.at(x, 3)); edge.push(px.at(x, px.h - 4)); }
        for (let y = 4; y < px.h - 4; y += 6) { edge.push(px.at(3, y)); edge.push(px.at(px.w - 4, y)); }
        const pageBg = modeColor(edge) || [255, 255, 255];

        const segsOf = (list, c) => list.filter(sg => analysis.columns === 1 || sg.col === c);
        const cols = analysis.cols.map((col, c) => {
            const all = [...segsOf(analysis.titleSegs, c), ...segsOf(analysis.nameSegs, c), ...segsOf(analysis.descSegs, c)];
            const out = { bg: null, colored: false, arch: false, titleColor: null, textColor: null, ex: null };
            if (!all.length) return out;
            const top = Math.min(...all.map(a => a.top)), bottom = Math.max(...all.map(a => a.bottom));
            // Fondo de la columna: el color más frecuente en su zona de texto
            const samp = [];
            for (let y = top * s; y <= bottom * s; y += Math.max(2, (bottom - top) * s / 80))
                for (let x = col.x0 * s; x <= col.x1 * s; x += Math.max(2, (col.x1 - col.x0) * s / 60)) samp.push(px.at(x, y));
            const colBg = modeColor(samp) || pageBg;
            out.bg = colBg;
            out.colored = dist(colBg, pageBg) > 28;
            if (out.colored) {
                // Hasta dónde llega el fondo de color (a lo ancho y hacia arriba) y si arriba termina en arco
                const midY = ((top + bottom) / 2) * s, cx = ((col.x0 + col.x1) / 2) * s;
                const same = p => dist(p, colBg) < 32;
                let ex0 = cx, ex1 = cx;
                while (ex0 > 0 && (same(px.at(ex0 - 1, midY)) || same(px.at(ex0 - 3, midY)))) ex0--;
                while (ex1 < px.w - 1 && (same(px.at(ex1 + 1, midY)) || same(px.at(ex1 + 3, midY)))) ex1++;
                // borde de arriba: subiendo por el costado izquierdo de la zona de color (sin texto)
                const probeX = ex0 + Math.max(4, (ex1 - ex0) * 0.5);
                let ey0 = midY, miss = 0;
                for (let y = midY; y > 0; y--) {
                    if (dist(px.at(probeX, y), pageBg) < 32) { if (++miss >= 6) { ey0 = y + 6; break; } }
                    else { miss = 0; ey0 = y; }
                }
                const probeY = ey0 + (ex1 - ex0) * 0.12;
                out.arch = probeY < midY && dist(px.at(ex0 + 3, probeY), pageBg) < 40 && same(px.at((ex0 + ex1) / 2, probeY));
                out.ex = [ex0, ex1];
            }
            const tc = segsOf(analysis.titleSegs, c).map(t => textColorIn(px, t.x0 * s, t.top * s, t.x1 * s, t.bottom * s)?.color);
            const nc = segsOf(analysis.nameSegs, c).map(t => textColorIn(px, t.x0 * s, t.top * s, t.x1 * s, t.bottom * s)?.color);
            const dc = segsOf(analysis.descSegs, c).slice(0, 40).map(t => textColorIn(px, t.x0 * s, t.top * s, t.x1 * s, t.bottom * s)?.color);
            out.titleColor = dominantOf(tc);
            out.textColor = dominantOf(nc) || dominantOf(dc);
            return out;
        });

        // Encabezado: todo lo dibujado arriba del primer título (logo, aunque sea un dibujo, y la bajada)
        let logo = null;
        if (withLogo && isFinite(analysis.header.bottom) && analysis.header.bottom > 8) {
            const bandH = Math.min(analysis.header.bottom * s, px.h * 0.4);
            const skip = cols.filter(c => c.colored && c.ex).map(c => [c.ex[0] - 5, c.ex[1] + 5]);
            let bx0 = Infinity, by0 = Infinity, bx1 = -1, by1 = -1;
            const sh = analysis.splitHeading;
            const inHeading = (x, y) => sh && x >= sh.x0 * s - 4 && x <= sh.x1 * s + 4 && y >= sh.top * s - 6 && y <= sh.bottom * s + 4;
            const hang = hangingInk(px, pageBg, Math.ceil(bandH));
            const drawn = (x, y) => (y < bandH ? !inHeading(x, y) && !hang.lines.some(([a, b, top]) => x >= a - 1 && x <= b + 1 && y >= top) : hang.mask.has(y * px.w + x));
            for (let y = 2; y < Math.max(bandH, hang.bottom + 1); y++) {
                for (let x = 2; x < px.w - 2; x++) {
                    if (!drawn(x, y) || skip.some(([a, b]) => x >= a && x <= b)) continue;
                    const i = (y * px.w + x) * 4;
                    const p = [px.data[i], px.data[i + 1], px.data[i + 2]];
                    if (dist(p, pageBg) > 40) { if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; }
                }
            }
            if (bx1 - bx0 > 12 && by1 - by0 > 8) {
                const pad = Math.round(4 * s);
                bx0 = Math.max(0, bx0 - pad); by0 = Math.max(0, by0 - pad);
                bx1 = Math.min(px.w - 1, bx1 + pad); by1 = Math.min(px.h - 1, by1 + pad);
                const bw = bx1 - bx0 + 1, bh = by1 - by0 + 1;
                const out = document.createElement('canvas');
                out.width = bw; out.height = bh;
                const octx = out.getContext('2d');
                const img = octx.createImageData(bw, bh);
                // Se quita el color de fondo de la página (queda PNG transparente, sin bordes con halo)
                for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
                    const si = ((y + by0) * px.w + (x + bx0)) * 4, di = (y * bw + x) * 4;
                    if (!drawn(x + bx0, y + by0)) continue;
                    const c = [px.data[si], px.data[si + 1], px.data[si + 2]];
                    const a = Math.max(0, Math.min(1, (dist(c, pageBg) - 14) / 70));
                    for (let k = 0; k < 3; k++) img.data[di + k] = a > 0 ? Math.max(0, Math.min(255, (c[k] - (1 - a) * pageBg[k]) / a)) : 0;
                    img.data[di + 3] = Math.round(a * 255);
                }
                octx.putImageData(img, 0, 0);
                // ≤ 600 px de ancho (lo mismo que un logo subido a mano)
                let final = out;
                if (bw > 600) {
                    final = document.createElement('canvas');
                    final.width = 600; final.height = Math.round(bh * 600 / bw);
                    const fctx = final.getContext('2d');
                    fctx.imageSmoothingQuality = 'high';
                    fctx.drawImage(out, 0, 0, final.width, final.height);
                }
                const wf = bw / px.w, c = (bx0 + bw / 2) / px.w;
                logo = {
                    dataUrl: final.toDataURL('image/png'),
                    size: Math.max(40, Math.min(MENU_W, Math.round(bw / s * MENU_W / vp1.width))),
                    posX: wf >= 0.98 ? 50 : Math.round(Math.max(0, Math.min(100, (c - wf / 2) / (1 - wf) * 100))),
                };
            }
        }
        return { pageBg, cols, logo, preview: canvas };
    }

    // ── Tipografía del PDF → la más parecida del catálogo (Js/fonts.js) ──
    const ALIASES = [
        [/betty|deco|broadway|parisian|bauhaus|gatsby|charleston|odalisque|federo|marquee|metropolis1920|aloha/, 'Federo'],
        [/poiret|josefinsanslight|thin.*deco/, 'Poiret One'],
        [/limelight|fascinate|monoton/, 'Limelight'],
        [/helvetica|arial|nimbussans|liberationsans|swiss|segoe|calibri|carlito|arimo/, 'Arial'],
        [/times|tinos|nimbusroman|liberationserif|cambria/, 'Times New Roman'],
        [/futura|centurygothic|avenir|gotham|proxima|nunito|sourcesans|opensans|inter|worksans|dmsans|glacial|tt ?norms|sofia/, 'Montserrat'],
        [/garamond|minion|caslon|sabon|ebgaramond/, 'Cormorant Garamond'],
        [/didot|bodoni|playfair|abril/, 'Playfair Display'],
        [/baskerville/, 'Libre Baskerville'],
        [/din|oswald|leaguegothic|anton|impact|franklingothiccond|bebas/, 'Oswald'],
        [/brandon|josefin|quicksand|comfortaa|kollektif|codepro|lemonmilk/, 'Josefin Sans'],
        [/lobster/, 'Lobster'], [/pacifico/, 'Pacifico'], [/greatvibes|allura|alexbrush|signature|parisienne/, 'Great Vibes'],
        [/script|brush|hand|dancing|amsterdam|hello|honey|cursive/, 'Dancing Script'],
        [/chalk|marker|sketch|amatic|kg|eraser/, 'Amatic SC'],
        [/typewriter|elite|courier/, 'Special Elite'],
        [/rockwell|slab|archer|museo ?slab/, 'Roboto Slab'],
        [/cond|narrow|compressed/, 'Oswald'], [/commuters|extended|wide/, 'Montserrat'], [/archivo|grotes|gothic|sans/, 'Arial'],
        [/georgia/, 'Georgia'], [/verdana/, 'Verdana'], [/trebuchet/, 'Trebuchet MS'],
    ];
    const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    function mapFont(pdfName) {
        if (!pdfName || typeof ALL_FONTS === 'undefined') return null;
        const raw = PdfMenuParser.cleanFontName(pdfName);
        const base = norm(raw.replace(/[-_,].*$/, '').replace(/(MT|PS|Pro|Std|LT|W\d+)$/g, ''));
        const full = norm(raw);
        const byName = n => ALL_FONTS.find(f => norm(f.name.replace(/\s*\(.*\)$/, '')) === n);
        let font = ALL_FONTS.find(f => { const n = norm(f.name.replace(/\s*\(.*\)$/, '')); return n.length >= 4 && (base === n || base.startsWith(n) || full.startsWith(n)); });
        if (!font) for (const [re, name] of ALIASES) if (re.test(full)) { font = byName(norm(name)); break; }
        if (!font) return null;
        // Tipografías premium (✦) sin el beneficio: una parecida de las incluidas
        const premium = FONT_GROUPS.find(g => g.fonts.includes(font))?.premium;
        if (premium && window.userBenefits && typeof hasBenefit === 'function' && !hasBenefit(window.userBenefits, 'extra_fonts')) {
            font = byName(/cursive/.test(font.css) ? 'playfairdisplay' : 'montserrat') || font;
        }
        return { css: font.css, name: font.name, from: raw };
    }

    // ── Pie: @usuario → Instagram, links y mails → su red; el resto es el aviso ──
    function parseFooter(lines) {
        const socials = [], notes = [];
        for (const line of lines) {
            const t = line.trim();
            const handle = t.match(/^@([\w.]{2,40})$/);
            if (handle) { socials.push({ network: 'instagram', url: `https://instagram.com/${handle[1]}` }); continue; }
            const url = t.match(/(https?:\/\/\S+|www\.\S+)/i)?.[0];
            if (url) {
                const net = ['instagram', 'facebook', 'tiktok', 'youtube', 'linkedin'].find(n => url.toLowerCase().includes(n))
                    || (/wa\.me|whatsapp/i.test(url) ? 'whatsapp' : /x\.com|twitter/i.test(url) ? 'twitter' : null);
                if (net) { socials.push({ network: net, url: /^https?:/i.test(url) ? url : `https://${url}` }); continue; }
            }
            const mail = t.match(/^[\w.+-]+@[\w-]+\.[\w.]+$/);
            if (mail) { socials.push({ network: 'email', url: `mailto:${t}` }); continue; }
            if (t) notes.push(t);
        }
        return { socials, notice: notes.join(' · ') };
    }

    // ── Lectura de una página ────────────────────────────────
    async function readPage(doc, n) {
        const page = await doc.getPage(n);
        const vp = page.getViewport({ scale: 1 });
        const tc = await page.getTextContent();
        try { await page.getOperatorList(); } catch { /* sin nombres de fuente: igual se analiza */ }
        const items = tc.items.filter(it => typeof it.str === 'string').map(it => {
            const [, , c, d, e, f] = it.transform;
            const [x, y] = vp.convertToViewportPoint(e, f);
            let font = it.fontName;
            try { font = page.commonObjs.get(it.fontName)?.name || font; } catch { /* fuente todavía no cargada */ }
            return { str: it.str, x, y, size: Math.hypot(c, d), w: it.width, font };
        });
        const analysis = PdfMenuParser.analyzePage({ items, W: vp.width, H: vp.height });
        const products = analysis ? analysis.cols.flatMap(c => c.sections.flatMap(s => s.items.filter(i => !i.note))) : [];
        return { n, page, analysis, chars: items.reduce((t, i) => t + i.str.trim().length, 0), products: products.length, priced: products.filter(p => p.precio != null).length };
    }

    // ── Arma el menú a importar: una hoja por página elegida ──
    const flat = t => String(t || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
    function buildPlan(pages, designs) {
        const first = pages[0].analysis;
        const footerPage = pages.find(p => p.analysis.footer.lines.length);
        const footer = parseFooter(footerPage ? footerPage.analysis.footer.lines : []);
        // «IG: @usuario» del encabezado → Instagram
        const ig = pages.flatMap(p => p.analysis.header.lines).map(l => l.match(/^(?:ig|instagram)?\s*:?\s*@([\w.]{3,40})$/i)?.[1]).find(Boolean);
        if (ig && !footer.socials.some(s => s.network === 'instagram')) footer.socials.push({ network: 'instagram', url: `https://instagram.com/${ig.toLowerCase()}` });

        // Lo que se repite de una hoja a otra (encabezado y pie) va una sola vez
        const seen = [flat(first.header.segments.map(s => s.text).join('')), ...(footerPage ? footerPage.analysis.footer.lines.map(flat) : [])];
        const repeated = t => { const f = flat(t); return !f || seen.some(s => s.includes(f)); };
        let heading = first.heading;
        const sheets = pages.slice(0, MAX_SHEETS).map((p, i) => {
            const a = p.analysis;
            const cols = [0, 1].map(c => (a.cols[c]?.sections || [])
                .map(s => ({ ...s, items: s.items.filter(it => !it.note || it.sub || !(footerPage && footerPage !== p) || !footerPage.analysis.footer.lines.some(l => flat(it.nombre).includes(flat(l)) && flat(l).length > 8)) }))
                .filter(s => s.title || s.items.length));
            // La 1.ª hoja ya tiene su encabezado copiado como imagen
            // (salvo que esté escrito mitad arriba y mitad abajo de la página: ver splitHeading)
            const title = (i ? a.heading && flat(a.heading) !== flat(heading) : a.splitHeading) ? a.heading : '';
            if (a.heading) heading = a.heading;
            const note = i ? a.header.lines.filter(l => !repeated(l)).join('\n').slice(0, 300) : '';
            const { general, colStyle } = designColors(designs[i]);
            return { n: p.n, columns: a.columns, cols, title, note, colors: general, colStyle };
        });
        // Colores generales del menú = los de la 1.ª hoja
        const scale = MENU_W / first.W;
        const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(v)));
        // Tipografías: las de la primera página que las tenga claras
        const font = k => pages.map(p => mapFont(p.analysis.fonts[k])).find(Boolean) || null;
        return {
            sheets, footer, fonts: { title: font('title'), body: font('name') || font('desc') }, design: designs[0],
            sizes: {
                fontSize: clamp(first.sizes.name * scale, 11, 20),
                titleFontSize: clamp(first.sizes.title * scale, 14, 42),
            },
            titleBold: first.fonts.titleBold,
        };
    }

    // ── Ventana ──────────────────────────────────────────────
    let modal = null, state = null;

    function open() {
        if (isReadonly) return;
        close();
        state = { doc: null, pages: [], selected: new Set(), plan: null, design: null, fileName: '' };
        modal = document.createElement('div');
        modal.className = 'pim-backdrop';
        modal.innerHTML = `
            <div class="pim-card" role="dialog" aria-modal="true" aria-label="Importar menú desde PDF">
                <div class="pim-head">
                    <span>${licon('file-up', 18)} <b>Importar menú desde PDF</b></span>
                    <button type="button" class="pim-x" aria-label="Cerrar">${licon('x', 18)}</button>
                </div>
                <div class="pim-body"></div>
                <div class="pim-foot"></div>
            </div>`;
        document.body.appendChild(modal);
        modal.querySelector('.pim-x').addEventListener('click', close);
        modal.addEventListener('pointerdown', e => { if (e.target === modal && !state.busy) close(); });
        document.addEventListener('keydown', onKey);
        stepPick();
    }
    function close() {
        modal?.remove(); modal = null;
        document.removeEventListener('keydown', onKey);
        try { state?.doc?.destroy(); } catch { /* ya cerrado */ }
    }
    const onKey = e => { if (e.key === 'Escape' && state && !state.busy && !document.querySelector('.swal2-container')) close(); };
    const body = () => modal.querySelector('.pim-body');
    const foot = () => modal.querySelector('.pim-foot');
    const setBusy = (on, text) => {
        state.busy = on;
        if (on) { body().innerHTML = `<div class="pim-loading">${licon('loader-2', 28)}<p>${esc(text)}</p></div>`; foot().innerHTML = ''; }
    };

    // Paso 1: elegir el archivo
    function stepPick(error) {
        body().innerHTML = `
            ${error ? `<p class="pim-error">${licon('alert-triangle', 15)} ${error}</p>` : ''}
            <label class="pim-drop">
                <input type="file" accept="application/pdf,.pdf" hidden>
                ${licon('file-text', 34)}
                <b>Arrastrá el PDF de tu carta acá</b>
                <span>o hacé clic para elegirlo</span>
            </label>
            <ul class="pim-tips">
                <li>Funciona con PDFs que tienen el texto escrito (los que se exportan de Canva, Illustrator, Word o InDesign).</li>
                <li>Si tu carta es una foto o un escaneo, no se puede leer el texto: en ese caso cargala a mano.</li>
                <li>Se copian secciones, productos, precios, descripciones, columnas, colores, logo y tipografías parecidas. Después ajustás lo que quieras.</li>
            </ul>`;
        foot().innerHTML = `<button type="button" class="pim-btn" data-act="cancel">Cancelar</button>`;
        foot().querySelector('[data-act=cancel]').addEventListener('click', close);
        const drop = body().querySelector('.pim-drop'), input = drop.querySelector('input');
        input.addEventListener('change', () => input.files[0] && loadFile(input.files[0]));
        drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
        drop.addEventListener('dragleave', () => drop.classList.remove('over'));
        drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f) loadFile(f); });
    }

    async function loadFile(file) {
        if (!/pdf$/i.test(file.type) && !/\.pdf$/i.test(file.name)) return stepPick('Ese archivo no es un PDF.');
        if (file.size > 300 * 1024 * 1024) return stepPick('El PDF es muy pesado (más de 300 MB). Exportá solo las páginas del menú.');
        state.fileName = file.name;
        setBusy(true, 'Leyendo el PDF…');
        try {
            const lib = await loadPdfJs();
            const data = new Uint8Array(await file.arrayBuffer());
            state.doc = await lib.getDocument({
                data, cMapUrl: `${PDFJS}/cmaps/`, cMapPacked: true, standardFontDataUrl: `${PDFJS}/standard_fonts/`,
            }).promise;
            const n = Math.min(state.doc.numPages, MAX_PAGES_LIST);
            state.pages = [];
            for (let i = 1; i <= n; i++) {
                body().querySelector('.pim-loading p').textContent = `Leyendo la página ${i} de ${n}…`;
                state.pages.push(await readPage(state.doc, i));
            }
            if (!state.pages.some(p => p.chars > 20)) {
                state.busy = false;
                return stepPick('Este PDF no tiene texto que se pueda leer (parece una imagen o un escaneo). Cargá el menú a mano o probá con el PDF original exportado desde el programa de diseño.');
            }
            // Se preseleccionan las páginas que parecen menú (varios productos con precio)
            state.selected = new Set(state.pages.filter(p => p.priced >= 3).map(p => p.n));
            if (!state.selected.size) state.selected = new Set(state.pages.filter(p => p.products >= 3).map(p => p.n));
            if (!state.selected.size) state.selected.add(state.pages[0].n);
            state.busy = false;
            stepPages();
        } catch (err) {
            console.error('No se pudo leer el PDF:', err);
            state.busy = false;
            stepPick(err?.name === 'PasswordException' ? 'El PDF tiene contraseña. Guardalo sin contraseña y probá de nuevo.' : 'No se pudo leer el PDF. Probá exportarlo de nuevo desde el programa de diseño.');
        }
    }

    // Paso 2: elegir las páginas
    async function stepPages() {
        const more = state.doc.numPages > state.pages.length ? `<p class="pim-hint">Se muestran las primeras ${state.pages.length} páginas.</p>` : '';
        body().innerHTML = `
            <p class="pim-lead">Marcá las páginas que son parte del menú (las que tienen precios ya están marcadas).
               Si hay varias, se suman una detrás de otra.</p>
            <div class="pim-pages">${state.pages.map(p => `
                <label class="pim-page${state.selected.has(p.n) ? ' on' : ''}" data-n="${p.n}">
                    <input type="checkbox" ${state.selected.has(p.n) ? 'checked' : ''}>
                    <canvas></canvas>
                    <span class="pim-page-n">Página ${p.n}</span>
                    <small>${p.priced ? `${p.priced} precios` : p.products ? `${p.products} productos, sin precios` : 'Sin productos'}</small>
                </label>`).join('')}
            </div>${more}`;
        foot().innerHTML = `
            <button type="button" class="pim-btn" data-act="back">Elegir otro PDF</button>
            <button type="button" class="pim-btn primary" data-act="next">Analizar</button>`;
        foot().querySelector('[data-act=back]').addEventListener('click', () => stepPick());
        const next = foot().querySelector('[data-act=next]');
        const sync = () => { next.disabled = !state.selected.size; next.textContent = state.selected.size === 1 ? 'Analizar 1 página' : `Analizar ${state.selected.size} páginas`; };
        sync();
        body().querySelectorAll('.pim-page').forEach(el => el.querySelector('input').addEventListener('change', e => {
            const n = +el.dataset.n;
            e.target.checked ? state.selected.add(n) : state.selected.delete(n);
            el.classList.toggle('on', e.target.checked);
            sync();
        }));
        next.addEventListener('click', analyze);
        // Miniaturas (de a una, sin bloquear)
        for (const p of state.pages) {
            if (!modal) return;
            const cv = body().querySelector(`.pim-page[data-n="${p.n}"] canvas`);
            if (!cv) return;
            const vp = p.page.getViewport({ scale: 150 / p.page.getViewport({ scale: 1 }).width });
            cv.width = Math.ceil(vp.width); cv.height = Math.ceil(vp.height);
            try { await p.page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise; } catch { /* miniatura opcional */ }
        }
    }

    // Paso 3: analizar diseño y mostrar la vista previa
    async function analyze() {
        const pages = state.pages.filter(p => state.selected.has(p.n) && p.analysis);
        if (!pages.length) return;
        setBusy(true, 'Copiando el diseño…');
        try {
            const designs = [];
            for (const [i, p] of pages.entries()) {
                if (pages.length > 1) body().querySelector('.pim-loading p').textContent = `Copiando el diseño de la hoja ${i + 1} de ${pages.length}…`;
                designs.push(await extractDesign(p.page, p.analysis, { withLogo: i === 0 }));
            }
            state.design = designs[0];
            state.plan = buildPlan(pages, designs);
            state.busy = false;
            stepPreview();
        } catch (err) {
            console.error('No se pudo analizar el PDF:', err);
            state.busy = false;
            stepPick('No se pudo analizar el PDF. Probá con otro archivo.');
        }
    }

    // Colores de una página (los de la hoja salen de la primera columna sin fondo propio)
    function designColors(d) {
        const plain = d.cols.find(c => !c.colored) || d.cols[0] || {};
        const hex = c => (c ? toHex(c) : null);
        const general = { bg: hex(d.pageBg), title: hex(plain.titleColor) || hex(plain.textColor), text: hex(plain.textColor) || hex(plain.titleColor) };
        const colStyle = d.cols.map(c => {
            const st = {};
            if (c.colored) { st.bg = hex(c.bg); st.arch = !!c.arch; }
            const t = hex(c.titleColor), x = hex(c.textColor);
            if (t && (c.colored || t !== general.title)) st.titleColor = t;
            if (x && (c.colored || x !== general.text)) st.textColor = x;
            return st;
        });
        return { general, colStyle };
    }

    function stepPreview() {
        const { plan, design } = state;
        const many = plan.sheets.length > 1, extra = canAddSections();
        const secs = plan.sheets.flatMap(sh => sh.cols.flat());
        const items = secs.flatMap(s => s.items);
        const prods = items.filter(i => !i.note).length, notes = items.length - prods;
        const noPrice = items.filter(i => !i.note && i.precio == null).length;
        const money = v => v == null ? '' : `$${Number(v).toLocaleString('es-AR')}`;
        const colHTML = (sh, i) => `
            <div class="pim-col">
                ${sh.columns === 2 ? `<p class="pim-col-h">${i ? 'Columna derecha' : 'Columna izquierda'}</p>` : ''}
                ${sh.cols[i].map(s => `
                    <details class="pim-sec">
                        <summary><b>${esc(s.title || 'Sin título')}</b><small>${s.items.filter(x => !x.note).length} productos</small></summary>
                        <ul>${s.items.map(it => it.note
                            ? `<li class="${it.sub ? 'sub' : 'note'}">${esc(it.nombre)}</li>`
                            : `<li><span>${esc(it.nombre)}</span><em>${money(it.precio)}</em>${it.descripcion ? `<small>${esc(it.descripcion)}</small>` : ''}</li>`).join('')}</ul>
                    </details>`).join('') || '<p class="pim-hint">Sin secciones</p>'}
            </div>`;
        // Colores de cada hoja: se pueden cambiar antes de importar
        const pick = (si, k, label) => `<label class="pim-sw"><input type="color" data-s="${si}" data-k="${k}" value="${plan.sheets[si].colors[k] || (k === 'bg' ? '#ffffff' : '#222222')}">${label}</label>`;
        const sheetHTML = (sh, si) => `
            <div class="pim-sheet">
                <p class="pim-sheet-h"><b>${many ? `Hoja ${si + 1}` : 'Colores del menú'}</b>
                    ${pick(si, 'bg', 'Fondo')}${pick(si, 'title', 'Títulos')}${pick(si, 'text', 'Productos')}
                    ${sh.columns === 2 ? sh.colStyle.map((c, i) => c.bg ? `<span class="pim-sw"><i style="background:${c.bg}"></i>Columna ${i ? 'derecha' : 'izquierda'}${c.arch ? ' (en arco)' : ''}</span>` : '').join('') : ''}</p>
                ${sh.title || sh.note ? `<p class="pim-sheet-t">${[sh.title && `<b>${esc(sh.title)}</b>`, sh.note && esc(sh.note)].filter(Boolean).join(' · ')}</p>` : ''}
                <div class="pim-cols">${Array.from({ length: sh.columns }, (_, i) => colHTML(sh, i)).join('')}</div>
            </div>`;
        const fontLine = (f, label, fallback) => `<li><span>${label}</span><b>${f ? esc(f.name) : fallback}</b>${f?.from ? `<small>en el PDF: ${esc(f.from)}</small>` : ''}</li>`;
        body().innerHTML = `
            <div class="pim-preview">
                <div class="pim-pageimg"></div>
                <div class="pim-info">
                    <p class="pim-stats"><b>${many ? `${plan.sheets.length} hojas` : plan.sheets[0].columns === 2 ? '2 columnas' : '1 columna'}</b> · ${secs.length} ${secs.length === 1 ? 'sección' : 'secciones'} · ${prods} productos${notes ? ` · ${notes} ${notes === 1 ? 'nota o subtítulo' : 'notas y subtítulos'}` : ''}${noPrice ? ` · <b>${noPrice} sin precio</b>` : ''}</p>
                    <p class="pim-hint" style="margin:-4px 0 10px">${many ? 'Cada página queda como una hoja con su propio fondo. ' : ''}Tocá un color si querés cambiarlo; después también se puede desde el editor.</p>
                    ${many && !extra ? `<p class="pim-error">${licon('alert-triangle', 15)} Las hojas con fondos distintos necesitan secciones adicionales, que no están en tu plan: se va a importar todo en una sola hoja.</p>` : ''}
                    <div class="pim-sheets">${plan.sheets.map(sheetHTML).join('')}</div>
                    <div class="pim-design">
                        <p class="pim-col-h">Diseño</p>
                        ${design.logo ? `<div class="pim-logo"><img src="${design.logo.dataUrl}" alt="Logo"><small>Encabezado copiado como imagen</small></div>` : ''}
                        <ul class="pim-fonts">
                            ${fontLine(plan.fonts.title, 'Títulos', 'la actual')}
                            ${fontLine(plan.fonts.body, 'Productos', 'la actual')}
                        </ul>
                        ${plan.footer.notice || plan.footer.socials.length ? `<p class="pim-hint">Pie: ${esc([plan.footer.notice, ...plan.footer.socials.map(s => s.url.replace(/^mailto:|^https?:\/\/(www\.)?/, ''))].filter(Boolean).join(' · '))}</p>` : ''}
                    </div>
                </div>
            </div>
            <div class="pim-opts">
                <label><input type="radio" name="pim-mode" value="replace" checked> <span><b>Reemplazar mi menú actual</b><small>Se borran las secciones y productos que tenés ahora (queda una copia para volver atrás).</small></span></label>
                <label><input type="radio" name="pim-mode" value="append"> <span><b>Agregar al final de mi menú</b><small>Se suma a lo que ya tenés, en hojas nuevas con sus colores. Tu logo, tipografías y pie no cambian.</small></span></label>
                <label class="pim-check"><input type="checkbox" name="pim-design" checked> <span><b>Copiar también el diseño</b><small>Colores, columnas, tipografías, tamaños, logo y pie. Si lo desmarcás, solo se copian los productos.</small></span></label>
            </div>`;
        const img = design.preview;
        img.className = 'pim-canvas';
        body().querySelector('.pim-pageimg').appendChild(img);
        body().querySelectorAll('.pim-sheets input[type=color]').forEach(inp => inp.addEventListener('input', () => {
            plan.sheets[+inp.dataset.s].colors[inp.dataset.k] = inp.value;
        }));
        foot().innerHTML = `
            <button type="button" class="pim-btn" data-act="back">Volver</button>
            <button type="button" class="pim-btn primary" data-act="go">${licon('download', 15)} Importar</button>`;
        foot().querySelector('[data-act=back]').addEventListener('click', stepPages);
        foot().querySelector('[data-act=go]').addEventListener('click', () => {
            const replace = body().querySelector('input[name=pim-mode]:checked').value === 'replace';
            const withDesign = body().querySelector('input[name=pim-design]').checked;
            doImport({ replace, withDesign });
        });
    }

    // ── Escritura en Firestore ───────────────────────────────
    async function commitInBatches(ops) {
        for (let i = 0; i < ops.length; i += 400) {
            const batch = db.batch();
            ops.slice(i, i + 400).forEach(op => op(batch));
            await batch.commit();
        }
    }

    async function saveBackup() {
        const ref = restRef();
        const [prods, images, styles, footer, titles] = await Promise.all([
            ref.collection('productos').get(),
            ref.collection('config').doc('images').get(),
            ref.collection('config').doc('styles').get(),
            ref.collection('config').doc('footer').get(),
            ref.collection('config').doc('categoryTitles').get(),
        ]);
        const backup = {
            at: Date.now(),
            products: prods.docs.map(d => d.data()),
            images: images.data() || {},
            styles: styles.data() || {},
            footer: footer.data() || {},
            categoryTitles: titles.data() || {},
            partial: false,
        };
        // Un documento de Firestore admite hasta 1 MB: si las imágenes en base64 no entran, se guardan sus links
        if (JSON.stringify(backup).length > 900000) {
            backup.partial = true;
            ['menuBgImage', 'pageBgImage', 'faviconBase64'].forEach(k => { delete backup.styles[k]; });
            if (JSON.stringify(backup).length > 900000) delete backup.styles.logoBase64;
        }
        await ref.collection('config').doc('importBackup').set(backup);
    }

    async function doImport({ replace, withDesign }) {
        const { plan, design } = state;
        setBusy(true, 'Guardando una copia de tu menú actual…');
        try {
            await saveBackup();
            const ref = restRef();
            const extra = canAddSections();
            const current = (window.menuSections || []).map(s => ({ ...s, cats: [...s.cats] }));
            const used = [...current.map(s => s.key),
                ...Object.keys(window.imageConfigLoaded || {}).map(k => (k.match(/^(img\d+)/) || [])[1]).filter(Boolean)];
            let nextNum = Math.max(4, ...used.map(k => parseInt(k.slice(3)) || 0)) + 1;

            // Hojas: una por página, con sus colores. Los de la 1.ª pasan a ser los generales del menú (al reemplazar),
            // y en las hojas que tienen esos mismos colores quedan vacíos: si después se cambia el general, cambian también.
            // Sin copiar el diseño, o sin el beneficio de secciones adicionales, va todo en una sola hoja.
            const useSheets = withDesign && extra;
            const before = window.menuSheets.map(s => normalizeSheet(s));
            const general = replace && withDesign ? plan.sheets[0].colors : null;
            const own = (sh, k) => (sh.colors[k] && sh.colors[k] !== general?.[k] ? sh.colors[k] : '');
            const asSheet = sh => normalizeSheet({
                title: sh.title, note: sh.note, columns: sh.columns, colStyle: sh.colStyle,
                bg: own(sh, 'bg'), titleColor: own(sh, 'title'), textColor: own(sh, 'text'),
            });
            let sheets;
            if (useSheets) sheets = replace ? plan.sheets.map(asSheet) : [...before, ...plan.sheets.map(asSheet)].slice(0, MAX_SHEETS);
            else if (withDesign && replace) sheets = [normalizeSheet({ columns: plan.sheets[0].columns, colStyle: plan.sheets[0].colStyle })];
            else sheets = replace ? [normalizeSheet({ columns: before[0].columns, colStyle: before[0].colStyle })] : before;
            const sheetOf = i => useSheets ? Math.min((replace ? 0 : before.length) + i, sheets.length - 1) : sheets.length - 1;

            // Secciones nuevas: una por título (sin el beneficio de secciones adicionales, todo en las 2 iniciales)
            const titles = {}, products = [], imagesPatch = {};
            let catIdx = 0, orden = 1;
            const addCat = (title, items) => {
                const key = newCatKey() + (catIdx++).toString(36);
                titles[key] = title || '';
                items.forEach((it, i) => products.push({
                    nombre: it.nombre, precio: it.note ? null : it.precio, categoria: key, descripcion: it.descripcion || '',
                    ...(it.note ? { nota: true } : {}), ...(it.sub ? { sub: true } : {}), orden, ordenProducto: i,
                }));
                orden++;
                return key;
            };
            let sections;
            if (extra) {
                const fresh = [];
                plan.sheets.forEach((sh, i) => sh.cols.forEach((list, c) => list.forEach(s => {
                    const key = `img${nextNum++}`;
                    fresh.push({ key, cats: [addCat(s.title, s.items)], col: sh.columns === 2 ? c : 0, sheet: sheetOf(i) });
                    imagesPatch[`${key}_mode`] = 'text-only';
                    imagesPatch[`${key}_layout`] = 'normal';
                })));
                sections = replace ? fresh : [...current, ...fresh];
            } else {
                const base = replace ? [{ key: 'img1', cats: [], col: 0, sheet: 0 }, { key: 'img2', cats: [], col: 1, sheet: 0 }]
                    : ['img1', 'img2'].map((k, i) => current.find(s => s.key === k) || { key: k, cats: [], col: i, sheet: 0 });
                plan.sheets.forEach(sh => sh.cols.forEach((list, c) => list.forEach(s => base[sh.columns === 2 ? c : 0].cats.push(addCat(s.title, s.items)))));
                if (replace) base.forEach(s => { imagesPatch[`${s.key}_mode`] = 'text-only'; imagesPatch[`${s.key}_layout`] = 'normal'; });
                sections = replace ? base.filter(s => s.cats.length) : [...base, ...current.filter(s => !['img1', 'img2'].includes(s.key))];
            }
            if (!sections.length) throw new Error('No se encontraron productos');

            // Productos
            body().querySelector('.pim-loading p').textContent = 'Cargando los productos…';
            const ops = [];
            if (replace) (await ref.collection('productos').get()).docs.forEach(d => ops.push(b => b.delete(d.ref)));
            products.forEach(p => ops.push(b => b.set(ref.collection('productos').doc(), p)));
            await commitInBatches(ops);

            // Estructura y títulos
            await ref.collection('config').doc('images').set({
                ...imagesPatch,
                sections, sectionOrder: sections.map(s => s.key),
                sheets, columns: sheets[0].columns, colStyle: sheets[0].colStyle,
            }, { merge: true });
            await ref.collection('config').doc('categoryTitles').set(titles, { merge: true });

            // Diseño general (al agregar, el menú conserva el suyo: los colores nuevos van en sus hojas)
            if (withDesign && replace) {
                body().querySelector('.pim-loading p').textContent = 'Copiando el diseño…';
                const styles = {
                    ...(general.bg ? { bgMenu: general.bg } : {}),
                    ...(general.title ? { titleColor: general.title } : {}),
                    ...(general.text ? { textColor: general.text } : {}),
                    fontSize: plan.sizes.fontSize, titleFontSize: plan.sizes.titleFontSize,
                    titleBold: !!plan.titleBold, titleItalic: false,
                    menuBgImage: '', menuBgBlur: 0, menuBgOverlayOpacity: 0,
                    showDisclaimer: false,
                };
                if (plan.fonts.body) styles.fontFamily = plan.fonts.body.css;
                if (plan.fonts.title) styles.titleFontFamily = plan.fonts.title.css === plan.fonts.body?.css ? '' : plan.fonts.title.css;
                if (design.logo) Object.assign(styles, { headerMode: 'logo', logoBase64: design.logo.dataUrl, logoSize: design.logo.size, logoPosX: design.logo.posX, logoOpacity: 100 });
                await ref.collection('config').doc('styles').set(styles, { merge: true });
                if (design.logo) {
                    const url = await uploadLogoToStorage(design.logo.dataUrl, false);
                    if (url) await ref.collection('config').doc('styles').set({ logoStorageUrl: url }, { merge: true });
                }
                // Pie: el aviso y las redes que no estaban
                const fdoc = (await ref.collection('config').doc('footer').get()).data() || {};
                const socials = [...(fdoc.socials || [])];
                plan.footer.socials.forEach(s => {
                    if (!socials.some(x => x.network === s.network)) socials.push({ ...s, color: SOCIAL_NETS[s.network]?.color || '#c8b89a' });
                });
                await ref.collection('config').doc('footer').set({
                    ...fdoc, socials, ...(plan.footer.notice ? { notice: plan.footer.notice } : {}),
                }, { merge: true });
            }
            body().querySelector('.pim-loading p').textContent = '¡Listo! Abriendo tu menú…';
            setTimeout(() => location.reload(), 500);
        } catch (err) {
            console.error('No se pudo importar:', err);
            state.busy = false;
            body().innerHTML = `<p class="pim-error">${licon('alert-triangle', 15)} No se pudo terminar la importación (${esc(err.message || 'error')}). Si quedó a medias, usá «Volver al menú anterior».</p>`;
            foot().innerHTML = `<button type="button" class="pim-btn" data-act="close">Cerrar</button>`;
            foot().querySelector('[data-act=close]').addEventListener('click', () => location.reload());
        }
    }

    // ── Volver al menú anterior a la importación ─────────────
    async function undo() {
        const ref = restRef();
        const snap = await ref.collection('config').doc('importBackup').get();
        if (!snap.exists) return;
        const b = snap.data();
        const when = new Date(b.at).toLocaleString('es-AR', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
        // La copia la hace esta importación o «Copiar a mis locales» (functions/chains.js, source: 'copy', con las imágenes)
        const ok = await confirmModal({
            title: 'Volver al menú anterior',
            html: `<p>Se va a restaurar el menú como estaba antes de ${b.source === 'copy' ? 'copiarle el de otro local' : 'importar el PDF'} (${esc(when)}): secciones, productos, diseño y pie.</p>
                   <p class="cm-hint">Lo que cambiaste después se pierde.${b.partial ? ' Las imágenes de fondo no se pudieron guardar en la copia: si tenías, volvé a subirlas.' : ''}</p>`,
            confirmText: 'Restaurar',
        });
        if (!ok) return;
        const btn = document.getElementById('pdfUndoBtn');
        if (btn) { btn.disabled = true; btn.textContent = 'Restaurando…'; }
        try {
            const ops = [];
            (await ref.collection('productos').get()).docs.forEach(d => ops.push(x => x.delete(d.ref)));
            (b.products || []).forEach(p => ops.push(x => x.set(ref.collection('productos').doc(), p)));
            await commitInBatches(ops);
            await ref.collection('config').doc('images').set(b.images || {});
            await ref.collection('config').doc('styles').set(b.styles || {}, { merge: !!b.partial });
            await ref.collection('config').doc('footer').set(b.footer || {});
            await ref.collection('config').doc('categoryTitles').set(b.categoryTitles || {});
            if (b.imageData) {
                const now = (await ref.collection('imageData').get()).docs;
                await commitInBatches([
                    ...(b.partial ? [] : now.filter(d => !b.imageData[d.id]).map(d => x => x.delete(d.ref))),
                    ...Object.entries(b.imageData).filter(([, src]) => src).map(([k, src]) => x => x.set(ref.collection('imageData').doc(k), { src })),
                ]);
            }
            await ref.collection('config').doc('importBackup').delete();
            location.reload();
        } catch (err) {
            console.error('No se pudo restaurar:', err);
            alert('No se pudo restaurar el menú anterior. Intentá de nuevo.');
            if (btn) { btn.disabled = false; btn.textContent = 'Volver al menú anterior'; }
        }
    }

    // ── Botones de la barra lateral ──────────────────────────
    async function init() {
        const btn = document.getElementById('pdfImportBtn');
        if (!btn || btn.dataset.ready) return;
        btn.dataset.ready = '1';
        btn.addEventListener('click', open);
        const undoBtn = document.getElementById('pdfUndoBtn');
        undoBtn?.addEventListener('click', undo);
        // Espera a que el editor sepa de qué restaurante es (script.js) para ver si hay una copia
        const check = async () => {
            if (typeof restRef !== 'function' || !window.menuSections) return setTimeout(check, 800);
            if (isReadonly) { btn.disabled = true; return; }
            try {
                const snap = await restRef().collection('config').doc('importBackup').get();
                if (undoBtn) undoBtn.hidden = !snap.exists;
            } catch { /* sin permiso: no se muestra */ }
        };
        check();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

    window.PdfImport = { open, undo, mapFont, parseFooter };
})();
