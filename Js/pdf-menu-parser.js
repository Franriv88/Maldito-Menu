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
//  - Menús sin negritas (o donde ese camino deja precios sin producto): manda el precio (ver priceCols). Cada precio se
//    une al texto que tiene a su altura, aunque no estén en la misma línea exacta, y ESE texto es el nombre. De ahí sale
//    la letra de los nombres; lo más chico es descripción y un texto sin precio arriba de otros con precio, un subtítulo.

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
                const currency = seg && /^\s*(?:\$|ARS|US\$|U\$S|€)\s*$/i.test(seg.text) && /^\s*\d/.test(it.str);   // «$» y «3800» por separado
                if (seg && !boldToRegular && gap < Math.max(5, 0.9 * Math.min(it.size, seg.size)) && (sameKind || currency || gap < 1.5)) {
                    seg.text += (gap > 0.15 * it.size && !/\s$/.test(seg.text) && !/^\s/.test(it.str) ? ' ' : '') + it.str;
                    seg.x1 = Math.max(seg.x1, it.x1);
                    seg.parts.push(it);
                } else {
                    seg = { text: it.str, x0: it.x, x1: it.x1, y: row.y, ownY: it.y, parts: [it] };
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
            // La franja entre los nombres y sus precios no separa columnas: lo primero que hay a su derecha son precios
            const near = textSegs.filter(s => s.x0 >= x && s.x0 <= e + W * 0.06);
            const onlyPrices = near.length && near.filter(s => s.isPrice).length / near.length > 0.6;
            if (!onlyPrices && (!best || e - x > best[1] - best[0])) best = [x, e];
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
        // Una letra grande que casi siempre lleva un precio al lado es la de los productos, no la de los títulos
        const sizeKey = s => Math.round(s.size * 2) / 2;
        const withPrice = {};
        titles.forEach(t => {
            const w = (withPrice[sizeKey(t)] ||= { n: 0, p: 0 });
            w.n++;
            if (textSegs.some(p => p.isPrice && p.col === t.col && p.x0 >= t.x1 - 2 && Math.abs(p.y - t.y) < Math.min(t.size, p.size) * 0.8)) w.p++;
        });
        titles = titles.filter(t => withPrice[sizeKey(t)].p < Math.max(1, withPrice[sizeKey(t)].n * 0.4));
        // Con títulos bien grandes (2 o más), lo apenas mayor que el cuerpo es un subtítulo («MALBEC» dentro de «VINOS TINTOS»)
        const mainSize = Math.max(0, ...titles.filter(t => t.top > H * 0.08 && t.top < H * 0.9
            && titles.some(o => o !== t && Math.abs(o.size - t.size) < t.size * 0.05 && o.top > H * 0.08 && o.top < H * 0.9)).map(t => t.size));
        titles = titles.filter(t => t.size >= mainSize * 0.55 || t.size >= body * 1.7);
        // El texto más grande de arriba de todo (nombre del local escrito con letras) es encabezado, no un título
        titles.sort((a, b) => a.top - b.top);
        if (titles.length >= 2) {
            const restMed = median(titles.slice(1).map(t => t.size));
            if (titles[0].size >= restMed * 1.35 || (titles[0].top < H * 0.2 && titles[0].col === -1 && split != null)) titles = titles.slice(1);
        }
        // Texto gigante de abajo de todo («& MERIENDAS )», la otra mitad del nombre de la hoja): tampoco es un título
        if (titles.length >= 3) {
            const med = median(titles.map(t => t.size));
            titles = titles.filter(t => !(t.size >= med * 1.6 && t.top > H * 0.85));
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

        // 8b. ¿Conviene guiarse por los precios? Sí, si no hay nombres en negrita o si quedaron precios sin su producto
        const tally = list => {
            const its = list.flatMap(c => c.sections.flatMap(s => s.items));
            return { priced: its.filter(i => !i.note && i.precio != null).length, loose: its.filter(i => i.note && i.precio != null).length };
        };
        const nPrices = bodySegs.filter(s => s.isPrice).length;
        const byStyle = tally(cols);
        let byPrice = null;
        if (!(mainName?.bold && byStyle.priced >= nPrices * 0.6)) {
            const alt = priceCols({ bodySegs, footer, titleSet, split, nCols, W });
            if (alt) {
                const t = tally(alt.cols);
                if (t.priced - t.loose > byStyle.priced - byStyle.loose) byPrice = alt;
            }
        }
        const outCols = byPrice?.cols || cols;
        const isName = byPrice ? s => byPrice.names.has(s) : isNameSeg;
        const footerSegs = footer.filter(s => !byPrice?.used.has(s) && s.size < (median(titles.map(t => t.size)) || Infinity) * 1.6);

        // Nombre de la hoja («( BEBIDAS )»): el texto más grande del encabezado; si abre un paréntesis que se cierra abajo, se une
        const titleMed = median(titles.map(t => t.size));
        const big = list => list.filter(s => titleMed && !s.isPrice && s.size >= titleMed * 1.35 && /\p{L}{3}/u.test(s.text)).sort((a, b) => b.size - a.size)[0];
        const headSeg = big(header), footSeg = big(footer);
        let heading = headSeg?.text || '', splitHeading = null;
        if (heading && footSeg && /\(/.test(heading) && !/\)/.test(heading) && /\)/.test(footSeg.text)) {
            heading += ' ' + footSeg.text;
            // Escrito mitad arriba y mitad abajo: va como texto, y se saca de la imagen del encabezado
            splitHeading = { x0: headSeg.x0, x1: headSeg.x1, top: headSeg.top, bottom: headSeg.bottom };
        }

        // 9. Tamaños y tipografías detectados
        const titleSizes = titles.map(t => t.size);
        const fontCount = (list) => {
            const m = {};
            list.forEach(s => { m[s.font] = (m[s.font] || 0) + s.chars; });
            return Object.entries(m).sort((a, b) => b[1] - a[1])[0]?.[0] || '';
        };
        return {
            W, H, split, columns: nCols, cols: outCols, heading: heading.replace(/\s+/g, ' ').trim(), splitHeading,
            header: { segments: header.map(s => ({ text: s.text, x0: s.x0, x1: s.x1, top: s.top, bottom: s.bottom, size: s.size, font: s.font })), bottom: headerBottom,
                lines: groupLines(header.filter(s => s !== headSeg).sort((a, b) => a.y - b.y || a.x0 - b.x0)) },
            footer: { lines: groupLines(footerSegs), top: footerTop },
            sizes: { body, desc: descSize, name: byPrice?.nameSize || mainName?.size || descSize, title: median(titleSizes) || body * 1.4 },
            fonts: {
                title: fontCount(titles), name: byPrice?.nameFont || mainName?.font || '', desc: descSig?.font || '',
                titleBold: titles.length ? titles.filter(t => t.bold).length > titles.length / 2 : true,
            },
            titleSegs: titles.map(t => ({ text: t.text, x0: t.x0, x1: t.x1, top: t.top, bottom: t.bottom, col: t.col })),
            nameSegs: bodySegs.filter(isName).map(s => ({ x0: s.x0, x1: s.x1, top: s.top, bottom: s.bottom, col: s.col })),
            descSegs: bodySegs.filter(s => !isName(s) && !titleSet.has(s) && !s.isPrice).map(s => ({ x0: s.x0, x1: s.x1, top: s.top, bottom: s.bottom, col: s.col })),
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
            // Lo contiguo se une («DESAYUNO -» + «DE 8 A 12 HS»); lo separado y los «@usuario» van aparte
            const out = [];
            let prev = null;
            for (const p of l.parts) {
                if (prev && p.x0 - prev.x1 < p.size && !/^@/.test(p.text) && !/@/.test(prev.text)) out[out.length - 1] += ' ' + p.text;
                else out.push(p.text);
                prev = p;
            }
            return out;
        });
    }

    // ── Lectura guiada por los precios ───────────────────────
    // Devuelve { cols, names (segmentos que son nombres), used (renglones del pie que pasaron al menú), nameSize, nameFont } o null.
    const BULLET = /^\s*[-–•*·]\s*/;
    // «Café con leche ........ $3800» en un solo texto → nombre y precio (no toca «+ $6500» ni listas con varios precios)
    function splitInlinePrice(s) {
        const m = s.text.match(/^(.*?[^\s.…_+\-–$/])[\s.…_\-–]*((?:US)?\$\s?\d[\d.,]*)$/i) || s.text.match(/^(.*?\p{L}.*?)\s*[.…_]{3,}\s*(\d[\d.,]{2,})$/u);
        if (s.isPrice || !m || /\$\s?\d/.test(m[1]) || !/\p{L}/u.test(m[1]) || /[+/]\s*$/.test(s.text.slice(0, s.text.length - m[2].length))) return [s];
        const w = s.x1 - s.x0, cut = s.x0 + w * m[1].length / s.text.length;
        return [{ ...s, text: m[1].trim(), x1: cut, chars: m[1].length}, { ...s, text: m[2], x0: cut + 1, isPrice: true, chars: m[2].length }];
    }

    // Renglón que sigue a una lista de precios («JAMON $3000 / HUEVO $2500 /» + «PARMESANO $3000»): no es un producto
    const inPriceList = (s, all) => all.some(o => o !== s && o.font === s.font && Math.abs(o.size - s.size) < 0.3
        && Math.abs(o.y - s.y) < s.size * 1.6 && (o.text.match(/\$\s?\d/g) || []).length >= 2);

    function priceCols({ bodySegs, footer, titleSet, split, nCols, W }) {
        const names = new Set(), used = new Set(), out = [], votesAll = {};
        let matched = 0;
        const colIdx = s => nCols === 1 ? 0 : s.col !== -1 ? s.col : (split - s.x0 >= s.x1 - split ? 0 : 1);

        for (let c = 0; c < nCols; c++) {
            // Altura propia de cada texto (la del renglón puede venir corrida por la otra columna)
            const raw = bodySegs.filter(s => colIdx(s) === c).map(s => ({ ...s, y: s.ownY, orig: s }));
            // Viñeta suelta («-» y «CLÁSICA CON CHIPS» como textos distintos): se une a lo que sigue
            for (const b of raw.filter(s => /^[-–•*·]$/.test(s.text))) {
                const t = raw.find(o => o !== b && !o.isPrice && Math.abs(o.y - b.y) < b.size * 0.4 && o.x0 >= b.x1 - 1 && o.x0 - b.x1 < b.size * 1.5);
                if (t) { t.text = `- ${t.text}`; t.x0 = b.x0; raw.splice(raw.indexOf(b), 1); }
            }
            const segs = raw.flatMap(s => titleSet.has(s.orig) || inPriceList(s, raw) ? [s] : splitInlinePrice(s));
            const texts = segs.filter(s => !s.isPrice && !titleSet.has(s.orig));
            const x0 = raw.length ? Math.min(...raw.map(s => s.x0)) : (c ? split : 0);
            const x1 = raw.length ? Math.max(...raw.map(s => s.x1)) : (c ? W : split ?? W);
            const colW = Math.max(1, x1 - x0);

            // 1. Precios a la misma altura = un grupo (chico / grande)
            const groups = [];
            for (const p of segs.filter(s => s.isPrice && (/\$|€|ARS/i.test(s.text) || s.x0 > x0 + colW * 0.4)).sort((a, b) => a.y - b.y || a.x0 - b.x0)) {
                const g = groups[groups.length - 1];
                if (g && Math.abs(g.y - p.y) < p.size * 0.5) g.segs.push(p); else groups.push({ y: p.y, size: p.size, x0: p.x0, segs: [p] });
            }
            // 2. Cada precio con el texto más cercano en altura (los pares más parejos primero; uno a uno)
            // Solo cuentan los textos que arrancan su renglón: lo que está a la derecha de otro es aclaración
            const leads = texts.filter(t => !texts.some(o => o !== t && o.x1 <= t.x0 + 1 && Math.abs(o.y - t.y) < o.size * 0.5 && t.x0 - o.x0 > o.size));
            const pairs = [];
            groups.forEach(g => leads.forEach(t => {
                const d = Math.abs(g.y - t.y);
                if (t.x0 < g.x0 && d <= Math.max(g.size, t.size) * 0.8) pairs.push({ g, t, d });
            }));
            pairs.sort((a, b) => a.d - b.d);
            const priceOf = new Map(), doneG = new Set();
            for (const { g, t } of pairs) if (!doneG.has(g) && !priceOf.has(t)) { priceOf.set(t, g); doneG.add(g); }
            matched += priceOf.size;

            // 3. Letra de los nombres: la de los textos que quedaron con precio
            const votes = {};
            const key = s => `${s.size.toFixed(1)}`;
            priceOf.forEach((g, t) => { votes[key(t)] = (votes[key(t)] || 0) + 1; (votesAll[key(t) + '|' + t.font] ||= 0); votesAll[key(t) + '|' + t.font]++; });
            const minName = Math.min(...Object.entries(votes).filter(([, n]) => n >= 2 || priceOf.size < 4).map(([k]) => +k));
            const upper = t => { const l = t.replace(/[^\p{L}]/gu, ''); return l.length > 1 && l === l.toUpperCase(); };

            // 4. Recorrer la columna: títulos, nombres (1 o más renglones), subtítulos y descripciones
            const nameLike = s => priceOf.has(s) || (leads.includes(s) && s.size >= minName - 0.3 && !!votes[key(s)] && !/^\(/.test(s.text)) || (leads.includes(s) && s.size > minName + 0.3 && !votes[key(s)]);
            const lines = texts.filter(nameLike).sort((a, b) => a.y - b.y);
            const titlesHere = segs.filter(s => titleSet.has(s.orig)).sort((a, b) => a.y - b.y || a.x0 - b.x0);
            const titleBetween = (a, b) => titlesHere.some(t => t.y > a.y && t.y <= b.y);
            // Renglones sin precio pegados a otro de la misma letra: son el mismo nombre partido
            const blocks = lines.map(l => ({ lines: [l], g: priceOf.get(l) || null }));
            for (let i = 0; i < blocks.length; i++) {
                const b = blocks[i];
                if (b.g) continue;
                const l = b.lines[0];
                const can = o => {
                    if (!o) return Infinity;
                    const other = o.y0 < l.y ? o.lines[o.lines.length - 1] : o.lines[0];
                    const gap = Math.abs(other.y - l.y);
                    const [a, z] = other.y < l.y ? [other, l] : [l, other];
                    return Math.abs(other.size - l.size) < 0.4 && other.font === l.font && Math.abs(other.x0 - l.x0) < l.size * 2
                        && upper(other.text) === upper(l.text) && gap <= l.size * 1.4 && !titleBetween(a, z) && !BULLET.test(z.text) ? gap : Infinity;
                };
                blocks.forEach(x => { x.y0 = x.lines[0].y; });
                const up = can(blocks[i - 1]), down = can(blocks[i + 1]);
                if (up === Infinity && down === Infinity) continue;
                const to = up <= down ? blocks[i - 1] : blocks[i + 1];
                to.lines = [...to.lines, ...b.lines].sort((p, q) => p.y - q.y);
                blocks.splice(i, 1);
                i = Math.max(-1, i - 2);
            }
            const prods = blocks.map((b, i) => {
                const text = b.lines.map(l => l.text).join(' ').replace(/\s+/g, ' ').trim();
                const next = blocks[i + 1];
                // Sin precio y arriba de otro que sí tiene («MALBEC», «COOKIES»): agrupa a los que siguen
                const sub = !b.g && !!next?.g && !titleBetween(b.lines[0], next.lines[0])
                    && (b.lines[0].size > next.lines[0].size + 0.3 || BULLET.test(next.lines[0].text));
                return { kind: 'prod', y: b.lines[0].y, yEnd: b.lines[b.lines.length - 1].y, x0: b.lines[0].x0, x1: Math.max(...b.lines.map(l => l.x1)),
                    lines: b.lines, size: b.lines[0].size, nombre: text.replace(BULLET, ''), sub, prices: b.g ? b.g.segs : [], desc: [] };
            });
            prods.forEach(p => p.lines.forEach(l => names.add(l.orig)));

            // 5. El resto: a la derecha de un nombre = su aclaración; abajo y pegado = su descripción; suelto = nota
            const nodes = [...prods];
            const groupRows = [];
            for (const s of texts.filter(t => !lines.includes(t)).sort((a, b) => a.y - b.y || a.x0 - b.x0)) {
                const r = groupRows[groupRows.length - 1];
                if (r && Math.abs(r.y - s.y) < 0.4 * Math.max(s.size, r.size)) {
                    r.parts = [...r.parts, s].sort((a, b) => a.x0 - b.x0);
                    r.text = r.parts.map(p => p.text).join(' ');
                    Object.assign(r, { x0: r.parts[0].x0, x1: Math.max(r.x1, s.x1), y: r.parts[0].y, size: Math.max(r.size, s.size) });
                }
                else groupRows.push({ y: s.y, x0: s.x0, x1: s.x1, size: s.size, text: s.text, bold: s.bold, parts: [s] });
            }
            let lastOwner = null;   // { node, y, bold } último renglón agregado
            for (const r of groupRows) {
                let best = null;
                for (const p of prods) for (const l of p.lines) {
                    const d = Math.abs(l.y - r.y);
                    if (r.x0 >= l.x1 - 2 && d <= l.size * 0.9 && (!best || d < best.d)) best = { p, d };
                }
                const above = nodes.filter(n => n.y <= r.y).sort((a, b) => b.y - a.y)[0];
                if (best) { best.p.desc.push(r.text); lastOwner = { node: best.p, y: Math.max(r.y, best.p.yEnd), bold: r.bold }; continue; }
                const ref = above && lastOwner?.node === above ? lastOwner.y : above ? (above.yEnd ?? above.y) : -Infinity;
                const sameKind = !lastOwner || lastOwner.node !== above || above.kind === 'prod' || lastOwner.bold === r.bold;
                if (above && !above.sub && !titleBetween({ y: above.y }, r) && sameKind && r.y - ref <= (above.desc.length ? r.size : Math.max(above.size, r.size)) * 1.9
                    && (above.kind === 'note' || r.x0 - above.x0 <= colW * 0.35)) {
                    above.desc.push(r.text);
                    lastOwner = { node: above, y: r.y, bold: r.bold };
                    continue;
                }
                const note = { kind: 'note', y: r.y, yEnd: r.y, x0: r.x0, x1: r.x1, size: r.size, desc: [r.text] };
                nodes.push(note);
                lastOwner = { node: note, y: r.y, bold: r.bold };
            }
            // Precios que no encontraron texto: del producto de arriba (quedan a la vista en su descripción)
            groups.filter(g => !doneG.has(g)).forEach(g => {
                const p = prods.filter(n => n.y <= g.y + g.size * 0.5 && !n.sub).pop();
                if (p && g.y - p.yEnd < g.size * 3) p.prices = [...p.prices, ...g.segs];
            });

            // 6. Secciones en orden
            const sections = [];
            let sec = null;
            const flow = [...nodes, ...titlesHere.map(t => ({ kind: 'title', y: t.y, x0: t.x0, text: t.text }))].sort((a, b) => a.y - b.y || a.x0 - b.x0);
            let prevTitle = null;
            for (const n of flow) {
                if (n.kind === 'title') {
                    if (prevTitle && Math.abs(prevTitle.y - n.y) < 4 && !sec.items.length) { sec.title += ' ' + n.text; continue; }
                    sec = { title: n.text, items: [] }; sections.push(sec); prevTitle = n;
                    continue;
                }
                if (!sec) { sec = { title: '', items: [] }; sections.push(sec); }
                if (n.kind === 'note') sec.items.push({ nombre: n.desc.join(' ').replace(/\s+/g, ' ').trim(), precio: null, descripcion: '', note: true, priceText: '' });
                else if (n.sub) {
                    sec.items.push({ nombre: n.nombre.replace(/:$/, ''), precio: null, descripcion: '', note: true, sub: true, priceText: '' });
                    if (n.desc.length) sec.items.push({ nombre: joinDesc(n.desc), precio: null, descripcion: '', note: true, priceText: '' });
                } else sec.items.push(finishItem({ nombre: n.nombre.replace(/:$/, ''), desc: cleanDesc(n.desc), prices: n.prices.map(p => ({ text: p.text, line: -1 })), note: false }));
            }
            // 7. Renglones con precios que quedaron en el pie, en esta columna («ADICIONAL: crema $1800 / leche $1500»)
            const extra = footer.filter(s => s.col === c || nCols === 1).sort((a, b) => a.y - b.y || a.x0 - b.x0);
            extra.forEach((s, i) => {
                if (s.isPrice || (s.text.match(/\$\s?\d/g) || []).length < 1 || !sections.length) return;
                const label = extra[i - 1] && /:$/.test(extra[i - 1].text) && s.y - extra[i - 1].y < s.size * 2 ? extra[i - 1] : null;
                if (!label && (s.text.match(/\$\s?\d/g) || []).length < 2) return;
                used.add(s); if (label) used.add(label);
                sections[sections.length - 1].items.push({ nombre: `${label ? label.text + ' ' : ''}${s.text}`, precio: null, descripcion: '', note: true, priceText: '' });
            });
            out.push({ x0, x1, sections: sections.map(s => ({ ...s, items: s.items.filter(Boolean) })).filter(s => s.title || s.items.length) });
        }
        if (matched < 3) return null;
        const main = Object.entries(votesAll).sort((a, b) => b[1] - a[1])[0][0].split('|');
        return { cols: out, names, used, nameSize: +main[0], nameFont: main[1] };
    }

    // «(menta y limón)» → «menta y limón»; «-Rúcula, peras. -» → «Rúcula, peras.» (los guiones y paréntesis eran adorno)
    function cleanDesc(lines) {
        const list = lines.filter(l => BULLET.test(l) && /\p{L}/u.test(l)).length >= 2;
        const text = joinDesc(lines);
        if (list) return text.split('\n').map(l => l.replace(BULLET, '- '));
        let t = text.trim();
        if (/^[-–].*[-–]$/.test(t)) t = t.replace(/^[-–]\s*|\s*[-–]$/g, '');
        if (/^\([^()]*\)$/.test(t)) t = t.slice(1, -1).trim();
        return t ? [t] : [];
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
