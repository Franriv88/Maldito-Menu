// Js/pdf-menu-parser.js — Lee la estructura de un menú desde el texto de un PDF (sin DOM: también corre en Node).
// Entrada: los textos de UNA página con su posición (de PDF.js, ya en coordenadas de pantalla: y crece hacia abajo).
// Salida: columnas (1 o 2) con sus títulos y productos, encabezado, pie y los tamaños/tipografías detectados.
//
// Cómo decide (heurística, pensada para menús armados en Canva / Illustrator / Word):
//  - Renglones: textos con la misma línea de base. Un hueco grande dentro de un renglón separa "segmentos"
//    (ej. el nombre a la izquierda y el precio a la derecha).
//  - 2 columnas: si hay una franja vertical en el medio que casi ningún texto cruza, con texto a ambos lados.
//  - Títulos de sección: letra bastante más grande que la del cuerpo (≥ 1,3×).
//  - Encabezado: todo lo que está arriba del primer título. Pie: renglones que cruzan las columnas abajo de todo.
//  - Nombre de producto: la tipografía en negrita más usada (o la más grande que el cuerpo si no hay negritas).
//  - Precio: un segmento tipo "$ 13.000", "13000" o "$3000/$4500".
//  - Lo que sigue a un producto (pegado y alineado) es su descripción; lo que queda suelto es una nota.

(function (root) {
    'use strict';

    const PRICE_RE = /^(?:\$|ARS|US\$|U\$S|€)?\s?\d[\d.,]*(?:\s*(?:\/|-|–)\s*(?:\$|ARS|US\$|U\$S|€)?\s?\d[\d.,]*)*\s*(?:\$|€)?$/i;
    const isBoldName = n => /bold|black|heavy|semibold|demibold|extrabold|ultra|fett|negrita|-bd|_bd/i.test(n || '');
    const median = arr => { if (!arr.length) return 0; const s = [...arr].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
    const weightedMedian = pairs => {   // [[valor, peso]]
        const s = pairs.filter(p => p[1] > 0).sort((a, b) => a[0] - b[0]);
        const total = s.reduce((t, p) => t + p[1], 0);
        let acc = 0;
        for (const [v, w] of s) { acc += w; if (acc >= total / 2) return v; }
        return s.length ? s[s.length - 1][0] : 0;
    };

    // "$ 13.000" → 13000 · "$8.500,50" → 8500.5 · "13000" → 13000
    function parsePrice(text) {
        const m = String(text).match(/\d[\d.,]*/);
        if (!m) return null;
        let s = m[0].replace(/[.,]$/, '');
        const lastSep = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','));
        if (lastSep !== -1 && s.length - lastSep - 1 !== 3) {
            // el último separador es decimal (1 o 2 cifras después)
            s = s.slice(0, lastSep).replace(/[.,]/g, '') + '.' + s.slice(lastSep + 1);
        } else {
            s = s.replace(/[.,]/g, '');   // separadores de miles
        }
        const n = parseFloat(s);
        return isFinite(n) ? n : null;
    }
    const isPriceText = t => PRICE_RE.test(String(t).trim()) && /\d/.test(t) && String(t).trim().length <= 28;

    // Texto con la familia "limpia": "ZCKSDU+HelveticaLTPro-Bold" → "HelveticaLTPro-Bold"
    const cleanFontName = n => String(n || '').replace(/^[A-Z]{6}\+/, '');

    function analyzePage({ items, W, H }) {
        // 1. Textos útiles
        const its = items
            .filter(it => it && typeof it.str === 'string' && it.str.trim() && it.size > 0.5)
            .map(it => ({ ...it, font: cleanFontName(it.font), x1: it.x + Math.max(it.w, 0) }));
        if (!its.length) return null;

        // 2. Renglones (misma línea de base) y segmentos (texto contiguo dentro del renglón)
        its.sort((a, b) => a.y - b.y || a.x - b.x);
        const rows = [];
        for (const it of its) {
            const row = rows.length ? rows[rows.length - 1] : null;
            if (row && Math.abs(it.y - row.y) < Math.max(1.5, 0.35 * Math.min(it.size, row.size))) row.items.push(it);
            else rows.push({ y: it.y, size: it.size, items: [it] });
        }
        const segments = [];
        for (const row of rows) {
            row.items.sort((a, b) => a.x - b.x);
            let seg = null;
            for (const it of row.items) {
                const gap = seg ? it.x - seg.x1 : Infinity;
                const sameKind = seg && isPriceText(it.str.trim()) === isPriceText(seg.text.trim());
                // De negrita a texto normal en el mismo renglón = nombre + descripción en línea («AFFECTION rooibos, …»)
                const lastPart = seg?.parts.filter(p => p.str.trim()).pop();
                const boldToRegular = lastPart && it.str.trim() && isBoldName(lastPart.font) && !isBoldName(it.font);
                if (seg && !boldToRegular && gap < Math.max(5, 0.9 * Math.min(it.size, seg.size)) && (sameKind || gap < 1.5)) {
                    seg.text += (gap > 0.15 * it.size && !/\s$/.test(seg.text) && !/^\s/.test(it.str) ? ' ' : '') + it.str;
                    seg.x1 = Math.max(seg.x1, it.x1);
                    seg.parts.push(it);
                } else {
                    seg = { text: it.str, x0: it.x, x1: it.x1, y: row.y, parts: [it] };
                    segments.push(seg);
                }
            }
        }
        for (const s of segments) {
            s.text = s.text.replace(/\s+/g, ' ').trim();
            // tipografía y tamaño dominantes (por cantidad de letras)
            const byFont = {};
            let sz = 0, n = 0;
            for (const p of s.parts) {
                const k = p.font + '|' + p.size.toFixed(1);
                byFont[k] = (byFont[k] || 0) + p.str.trim().length;
                sz += p.size * p.str.trim().length; n += p.str.trim().length;
            }
            const top = Object.entries(byFont).sort((a, b) => b[1] - a[1])[0][0].split('|');
            s.font = top[0];
            s.size = +top[1];
            s.avgSize = n ? sz / n : s.size;
            s.bold = isBoldName(s.font) || s.parts.some(p => p.bold && p.str.trim());
            s.isPrice = isPriceText(s.text);
            s.top = s.y - s.size * 0.85;
            s.bottom = s.y + s.size * 0.25;
            s.chars = s.text.length;
        }
        const textSegs = segments.filter(s => s.text);

        // 3. Tamaño del cuerpo (mediana ponderada por letras, sin precios)
        const body = weightedMedian(textSegs.filter(s => !s.isPrice).map(s => [s.size, s.chars])) || 10;

        // 4. ¿Dos columnas? Franja vertical del medio que (casi) ningún texto cruza
        const bins = new Array(Math.ceil(W) + 1).fill(0);
        for (const s of textSegs) for (let x = Math.max(0, Math.floor(s.x0)); x <= Math.min(W, Math.ceil(s.x1)); x++) bins[x]++;
        const lo = Math.floor(W * 0.25), hi = Math.ceil(W * 0.75);
        // Se admiten unos pocos textos que cruzan (el pie, un aviso a lo ancho): la franja más ancha con esa cobertura
        const allow = Math.max(2, Math.round(textSegs.length * 0.03));
        let best = null;
        for (let x = lo; x <= hi; x++) {
            if (bins[x] > allow) continue;
            let e = x;
            while (e + 1 <= hi && bins[e + 1] <= allow) e++;
            if (!best || e - x > best[1] - best[0]) best = [x, e];
            x = e;
        }
        let split = null;
        if (best && best[1] - best[0] >= W * 0.015) {
            // el corte va en el punto menos cruzado de la franja
            let mid = best[0], minC = Infinity;
            for (let x = best[0]; x <= best[1]; x++) if (bins[x] < minC || (bins[x] === minC && Math.abs(x - (best[0] + best[1]) / 2) < Math.abs(mid - (best[0] + best[1]) / 2))) { minC = bins[x]; mid = x; }
            // A cada lado tiene que haber texto de verdad (no solo precios alineados a la derecha)
            const words = textSegs.filter(s => !s.isPrice);
            const total = words.reduce((t, s) => t + s.chars, 0) || 1;
            const L = words.filter(s => s.x1 <= mid), R = words.filter(s => s.x0 >= mid);
            const lc = L.reduce((t, s) => t + s.chars, 0), rc = R.reduce((t, s) => t + s.chars, 0);
            if (L.length >= 4 && R.length >= 4 && lc / total >= 0.15 && rc / total >= 0.15) split = mid;
        }
        const colOf = s => split == null ? 0 : (s.x1 <= split + 1 ? 0 : s.x0 >= split - 1 ? 1 : -1);
        for (const s of textSegs) s.col = colOf(s);

        // 5. Títulos: letra ≥ 1,3× el cuerpo (y que no sean precios ni párrafos largos)
        let titles = textSegs.filter(s => !s.isPrice && s.size >= body * 1.3 && s.chars <= 60);
        // El texto más grande de arriba de todo (nombre del local escrito con letras) es encabezado, no un título
        titles.sort((a, b) => a.top - b.top);
        if (titles.length >= 2) {
            const restMed = median(titles.slice(1).map(t => t.size));
            if (titles[0].size >= restMed * 1.35 || (titles[0].top < H * 0.2 && titles[0].col === -1 && split != null)) titles = titles.slice(1);
        }
        const titleSet = new Set(titles);

        // 6. Pie: renglones que cruzan las columnas en el cuarto de abajo (o textos sueltos muy abajo)
        let footerTop = Infinity;
        const spanBottom = textSegs.filter(s => s.col === -1 && s.top > H * 0.75 && !titleSet.has(s));
        if (spanBottom.length) footerTop = Math.min(...spanBottom.map(s => s.top)) - body * 0.6;
        // también: textos en el 12 % de abajo separados del resto por un hueco grande
        const sortedByTop = [...textSegs].sort((a, b) => a.top - b.top);
        for (let i = 1; i < sortedByTop.length; i++) {
            const s = sortedByTop[i];
            if (s.top < H * 0.88 || s.top >= footerTop) continue;
            const prevBottom = Math.max(...sortedByTop.slice(0, i).filter(p => p.col === s.col || p.col === -1 || s.col === -1).map(p => p.bottom), 0);
            if (s.top - prevBottom > body * 4) { footerTop = Math.min(footerTop, s.top - body * 0.6); break; }
        }
        // Encabezado: arriba del primer título
        const firstTitleTop = titles.length ? Math.min(...titles.map(t => t.top)) : null;
        const headerBottom = firstTitleTop != null ? firstTitleTop - body * 0.3 : -Infinity;

        const region = s => s.bottom <= headerBottom ? 'header' : s.top >= footerTop ? 'footer' : 'body';
        const header = textSegs.filter(s => region(s) === 'header');
        const footer = textSegs.filter(s => region(s) === 'footer').sort((a, b) => a.top - b.top || a.x0 - b.x0);
        const bodySegs = textSegs.filter(s => region(s) === 'body');

        // 7. Estilo de los nombres de producto
        const sig = s => s.font + '|' + Math.round(s.size * 2) / 2;
        const sigStats = {};
        for (const s of bodySegs) {
            if (s.isPrice || titleSet.has(s)) continue;
            (sigStats[sig(s)] ||= { font: s.font, size: s.size, bold: s.bold, chars: 0, count: 0 });
            sigStats[sig(s)].chars += s.chars; sigStats[sig(s)].count++;
        }
        const sigList = Object.entries(sigStats).map(([k, v]) => ({ k, ...v }));
        const descSig = sigList.filter(v => !v.bold).sort((a, b) => b.chars - a.chars)[0] || sigList.sort((a, b) => b.chars - a.chars)[0];
        const descSize = descSig?.size || body;
        let nameSigs = sigList.filter(v => v.bold && v.size >= descSize * 0.92 && v.count >= 2);
        if (!nameSigs.length) nameSigs = sigList.filter(v => v.size >= descSize * 1.08 && v.count >= 2);
        // Se queda con la más usada y las parecidas (misma tipografía, tamaño cercano)
        nameSigs.sort((a, b) => b.count - a.count);
        const mainName = nameSigs[0] || null;
        const isNameSeg = s => !!mainName && !s.isPrice && !titleSet.has(s)
            && nameSigs.some(v => v.font === s.font && Math.abs(v.size - s.size) <= Math.max(0.6, v.size * 0.08))
            && Math.abs(s.size - mainName.size) <= mainName.size * 0.2;

        // 8. Recorrer cada columna de arriba hacia abajo
        const nCols = split == null ? 1 : 2;
        const cols = [];
        for (let c = 0; c < nCols; c++) {
            const segs = bodySegs.filter(s => s.col === c || (s.col === -1 && nCols === 1)).sort((a, b) => a.y - b.y || a.x0 - b.x0);
            // los que cruzan el medio dentro del cuerpo: van a la columna donde tienen más superficie
            if (nCols === 2) for (const s of bodySegs.filter(x => x.col === -1)) {
                const leftPart = Math.max(0, split - s.x0), rightPart = Math.max(0, s.x1 - split);
                if ((leftPart >= rightPart ? 0 : 1) === c) segs.push(s);
            }
            segs.sort((a, b) => a.y - b.y || a.x0 - b.x0);
            const x0 = segs.length ? Math.min(...segs.map(s => s.x0)) : (c ? split : 0);
            const x1 = segs.length ? Math.max(...segs.map(s => s.x1)) : (c ? W : split ?? W);
            const colW = Math.max(1, x1 - x0);

            // renglones de la columna
            const crow = [];
            for (const s of segs) {
                const r = crow.length ? crow[crow.length - 1] : null;
                if (r && Math.abs(s.y - r.y) < 0.4 * Math.min(s.size, r.size)) r.segs.push(s);
                else crow.push({ y: s.y, size: s.size, segs: [s] });
            }

            const sections = [];
            let sec = null, prod = null, last = null;   // last = último renglón agregado a un producto/nota
            const newSection = (title, seg) => { sec = { title, titleSeg: seg || null, items: [] }; sections.push(sec); prod = null; last = null; };
            const finishLine = (row, text) => ({ y: row.y, x0: Math.min(...row.segs.map(s => s.x0)), size: row.size, text });

            for (const row of crow) {
                row.segs.sort((a, b) => a.x0 - b.x0);
                const tSegs = row.segs.filter(s => titleSet.has(s));
                if (tSegs.length) {
                    newSection(tSegs.map(s => s.text).join(' ').trim(), tSegs[0]);
                    const rest = row.segs.filter(s => !titleSet.has(s));
                    if (!rest.length) continue;
                    row.segs = rest;
                }
                const prices = row.segs.filter(s => s.isPrice && (s.x0 > x0 + colW * 0.4 || /^\s*\$/.test(s.text)));
                const main = row.segs.filter(s => !prices.includes(s));
                const text = main.map(s => s.text).join(' ').replace(/\s+/g, ' ').trim();
                const lineX0 = main.length ? main[0].x0 : row.segs[0].x0;
                if (!sec) newSection('', null);

                if (main.length && isNameSeg(main[0])) {
                    const name = main[0].text.trim();
                    const inlineDesc = main.slice(1).map(s => s.text).join(' ').replace(/\s+/g, ' ').trim();
                    // ¿Continúa el nombre del renglón anterior? (nombre partido en 2 renglones, en minúscula)
                    if (prod && !prod.note && last && last.kind === 'name' && !prod.prices.length && !prod.desc.length
                        && /^[a-záéíóúñü(]/.test(name) && row.y - last.y < row.size * 1.6) {
                        prod.nombre += ' ' + name;
                    } else {
                        prod = { nombre: name, desc: [], prices: [], note: false, x0: lineX0, y: row.y, nameSeg: main[0] };
                        sec.items.push(prod);
                    }
                    if (inlineDesc) prod.desc.push(inlineDesc);
                    prices.forEach(p => prod.prices.push({ text: p.text, line: inlineDesc ? prod.desc.length - 1 : -1 }));
                    last = { kind: 'name', y: row.y };
                    continue;
                }
                if (!main.length && prices.length) {
                    // precio solo en su renglón: es del producto actual
                    if (prod) prices.forEach(p => prod.prices.push({ text: p.text, line: prod.desc.length - 1 }));
                    continue;
                }
                // Descripción (pegada al producto y alineada) o nota suelta
                const lineH = Math.max(row.size, last ? 0 : row.size) * 1.9;
                // Un renglón centrado en la columna (y corrido respecto del producto) es un aviso, no la descripción
                const lineX1 = Math.max(...row.segs.map(s => s.x1));
                const centered = lineX0 - prod?.x0 > row.size && Math.abs((lineX0 + lineX1) / 2 - (x0 + x1) / 2) < colW * 0.06;
                const attached = prod && !prod.note && last && !centered && (row.y - last.y) <= Math.max(lineH, (prod.nameSeg?.size || row.size) * 1.9)
                    && Math.abs(lineX0 - prod.x0) <= colW * 0.2;
                if (attached) {
                    prod.desc.push(text);
                    prices.forEach(p => prod.prices.push({ text: p.text, line: prod.desc.length - 1 }));
                    last = { kind: 'desc', y: row.y };
                    continue;
                }
                const contNote = prod && prod.note && last && (row.y - last.y) <= row.size * 1.7;
                if (contNote) {
                    prod.desc.push(text);
                    prices.forEach(p => prod.prices.push({ text: p.text, line: prod.desc.length - 1 }));
                } else {
                    prod = { nombre: '', desc: [text], prices: prices.map(p => ({ text: p.text, line: 0 })), note: true, x0: lineX0, y: row.y };
                    sec.items.push(prod);
                }
                last = { kind: 'note', y: row.y };
            }

            // Armar los productos finales
            for (const s of sections) {
                s.items = s.items.map(p => finishItem(p)).filter(Boolean);
                // Un solo precio para toda la sección (ej. «Té en hebras … $7500» a la altura del medio): vale para todos
                const prods = s.items.filter(p => !p.note), priced = prods.filter(p => p.precio != null);
                if (priced.length === 1 && prods.length >= 3 && !/\//.test(priced[0].priceText)) prods.forEach(p => { p.precio = priced[0].precio; });
            }
            cols.push({ x0, x1, sections: sections.filter(s => s.title || s.items.length) });
        }

        // 9. Tamaños y tipografías detectados
        const titleSizes = titles.map(t => t.size);
        const fontCount = (list) => {
            const m = {};
            list.forEach(s => { m[s.font] = (m[s.font] || 0) + s.chars; });
            return Object.entries(m).sort((a, b) => b[1] - a[1])[0]?.[0] || '';
        };
        return {
            W, H, split, columns: nCols, cols,
            header: { segments: header.map(s => ({ text: s.text, x0: s.x0, x1: s.x1, top: s.top, bottom: s.bottom, size: s.size, font: s.font })), bottom: headerBottom },
            footer: { lines: groupLines(footer), top: footerTop },
            sizes: { body, desc: descSize, name: mainName?.size || descSize, title: median(titleSizes) || body * 1.4 },
            fonts: {
                title: fontCount(titles), name: mainName?.font || '', desc: descSig?.font || '',
                titleBold: titles.length ? titles.filter(t => t.bold).length > titles.length / 2 : true,
            },
            titleSegs: titles.map(t => ({ text: t.text, x0: t.x0, x1: t.x1, top: t.top, bottom: t.bottom, col: t.col })),
            nameSegs: bodySegs.filter(isNameSeg).map(s => ({ x0: s.x0, x1: s.x1, top: s.top, bottom: s.bottom, col: s.col })),
            descSegs: bodySegs.filter(s => !isNameSeg(s) && !titleSet.has(s) && !s.isPrice).map(s => ({ x0: s.x0, x1: s.x1, top: s.top, bottom: s.bottom, col: s.col })),
        };
    }

    function groupLines(segs) {
        const out = [];
        for (const s of segs) {
            const l = out.length ? out[out.length - 1] : null;
            if (l && Math.abs(s.y - l.y) < 0.4 * s.size) l.parts.push(s);
            else out.push({ y: s.y, parts: [s] });
        }
        return out.flatMap(l => {
            l.parts.sort((a, b) => a.x0 - b.x0);
            return l.parts.map(p => p.text);   // cada segmento por separado (ej. «texto» y «@usuario»)
        });
    }

    // Descripción: los renglones se unen (el menú vuelve a acomodar el texto); se respeta el salto
    // si el renglón anterior termina en punto / dos puntos o el siguiente arranca con viñeta.
    function joinDesc(lines) {
        let out = '';
        for (const raw of lines) {
            const l = raw.trim();
            if (!l) continue;
            if (!out) { out = l; continue; }
            if (/[a-záéíóúñü]-$/i.test(out) && /^[a-záéíóúñü]/.test(l)) { out = out.slice(0, -1) + l; continue; }
            if (/[.:;!?]$/.test(out) || /^[-•*·]/.test(l) || /^\(/.test(l) && /\)$/.test(out)) out += '\n' + l;
            else out += ' ' + l;
        }
        return out;
    }

    function finishItem(p) {
        const prices = p.prices.filter(x => x.text);
        const multi = prices.length > 1 || prices.some(x => /\d\s*[/–-]\s*\$?\s?\d/.test(x.text));
        const desc = [...p.desc];
        if (multi) {
            // Varios precios (tamaños o variantes): se muestran todos en la descripción, en su renglón,
            // y el precio del producto es el primero (el que se usa para pedir desde la mesa)
            prices.forEach(x => {
                if (x.line >= 0 && desc[x.line] != null) desc[x.line] = `${desc[x.line]} ${x.text.replace(/\s+/g, '')}`;
                else desc.unshift(`Precios: ${x.text.replace(/\s+/g, '')}`);
            });
        }
        let nombre = p.nombre.trim();
        let descripcion = joinDesc(desc);
        if (p.note) {
            // Nota suelta (ej. «*Todos los cafés pueden ser fríos»): producto sin precio, con el texto como nombre
            nombre = descripcion.replace(/\n/g, ' ');
            descripcion = '';
            if (!nombre) return null;
        }
        if (!nombre) return null;
        const precio = prices.length ? parsePrice(prices[0].text) : null;
        return { nombre, precio, descripcion, note: !!p.note, priceText: prices.map(x => x.text).join(' ') };
    }

    const api = { analyzePage, parsePrice, isPriceText, cleanFontName, isBoldName, joinDesc };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else root.PdfMenuParser = api;
})(typeof window !== 'undefined' ? window : globalThis);
