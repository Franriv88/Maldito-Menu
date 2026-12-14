// script.js — Admin del menú (multi-tenant con auth)

// ── Redes sociales ────────────────────────────────────────────

const SOCIAL_NETS = {
    instagram: { label:'Instagram', color:'#E1306C', path:'M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z' },
    facebook:  { label:'Facebook',  color:'#1877F2', path:'M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z' },
    tiktok:    { label:'TikTok',    color:'#010101', path:'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z' },
    twitter:   { label:'X',         color:'#000000', path:'M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z' },
    youtube:   { label:'YouTube',   color:'#FF0000', path:'M23.495 6.205a3.007 3.007 0 0 0-2.088-2.088c-1.87-.501-9.396-.501-9.396-.501s-7.507-.01-9.396.501A3.007 3.007 0 0 0 .527 6.205a31.247 31.247 0 0 0-.522 5.805 31.247 31.247 0 0 0 .522 5.783 3.007 3.007 0 0 0 2.088 2.088c1.868.502 9.396.502 9.396.502s7.506 0 9.396-.502a3.007 3.007 0 0 0 2.088-2.088 31.247 31.247 0 0 0 .5-5.783 31.247 31.247 0 0 0-.5-5.805zM9.609 15.601V8.408l6.264 3.602z' },
    whatsapp:  { label:'WhatsApp',  color:'#25D366', path:'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z' },
    linkedin:  { label:'LinkedIn',  color:'#0A66C2', path:'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z' },
    email:     { label:'Email',     color:'#5B6B7B', path:'M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z' },
};

let footerSocials = [];
let footerNoticeStyle = {};   // config/footer.noticeStyle: { bold, size: sm|md|lg|xl, color, bg }

// Parte fija del link de cada red: el usuario escribe solo su usuario y se guarda la URL completa.
// site + sub = lo que se ve delante del campo; sub = lo que va entre el sitio y el usuario.
const SOCIAL_LINKS = {
    instagram: { site: 'instagram.com/', sub: '',    hosts: 'instagram\\.com',            hint: 'tuusuario' },
    facebook:  { site: 'facebook.com/',  sub: '',    hosts: '(?:facebook|fb)\\.com',      hint: 'tupagina' },
    tiktok:    { site: 'tiktok.com/',    sub: '@',   hosts: 'tiktok\\.com',               hint: 'tuusuario' },
    twitter:   { site: 'x.com/',         sub: '',    hosts: '(?:x|twitter)\\.com',        hint: 'tuusuario' },
    youtube:   { site: 'youtube.com/',   sub: '@',   hosts: 'youtube\\.com',              hint: 'tucanal' },
    linkedin:  { site: 'linkedin.com/',  sub: 'in/', hosts: 'linkedin\\.com',             hint: 'tuperfil' },
    whatsapp:  { site: 'wa.me/',         sub: '',    hosts: 'wa\\.me',                    hint: '5491112345678' },
};

// Separa lo guardado, escrito o pegado en { prefix, value }. Acepta «usuario», «@usuario» o el link completo.
// Los links con otra forma no se pierden: youtube.com/channel/… y linkedin.com/company/… muestran solo el sitio
// como prefijo, y los de otro dominio (vm.tiktok.com, bit.ly) quedan enteros, sin prefijo.
function socialParts(network, raw) {
    const n = SOCIAL_LINKS[network], s = String(raw || '').trim(), prefix = n.site + n.sub;
    if (network === 'whatsapp') return { prefix, value: waNumber(s) };
    const m = s.match(new RegExp(`^(?:https?://)?(?:(?!v[mt]\\.)[\\w-]+\\.)*${n.hosts}(?:/(.*))?$`, 'i'));
    if (m) {
        const path = (m[1] || '').replace(/#.*$/, '').replace(/^(?!profile\.php)([^?]*)\?.*$|^(profile\.php\?id=\d+).*$/, '$1$2').replace(/^\/+|\/+$/g, '');
        if (!n.sub) return { prefix, value: path.replace(/^@/, '') };
        if (path.startsWith(n.sub)) return { prefix, value: path.slice(n.sub.length).split('/')[0] };
        return path ? { prefix: n.site, value: path } : { prefix, value: '' };
    }
    if (/^https?:\/\//i.test(s) || /^[\w-]+(\.[\w-]+)+\//.test(s)) return { prefix: '', value: s };
    const value = s.replace(/^[@/]+/, '').replace(/\s+/g, '');
    return { prefix: n.sub && value.includes('/') ? n.site : prefix, value };
}

// URL completa que se guarda (la que abre el menú público)
function socialUrl(network, raw) {
    if (!SOCIAL_LINKS[network]) return raw || '';
    const { prefix, value } = socialParts(network, raw);
    if (!value) return '';
    return /^https?:\/\//i.test(value) ? value : `https://${prefix}${value}`;
}

// Email: el usuario escribe solo la dirección; se guarda como mailto:
const emailFromUrl = url => String(url || '').replace(/^mailto:/i, '').trim();

// Número (solo dígitos) a partir de lo guardado o pegado: wa.me/…, api.whatsapp.com/send?phone=…, "+54 9 11…"
function waNumber(value) {
    const s = String(value || '');
    const phone = s.match(/[?&]phone=\+?(\d+)/);
    return (phone ? phone[1] : s.replace(/^\s*(https?:\/\/)?(www\.)?(wa\.me|api\.whatsapp\.com)\/?/i, '')).replace(/\D/g, '');
}

function socialSvg(network, color, size = 18) {
    const n = SOCIAL_NETS[network];
    if (!n) return '';
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${color || n.color}"><path d="${n.path}"/></svg>`;
}

// Campo «instagram.com/ | tuusuario»
function socialField(s, i) {
    const n = SOCIAL_LINKS[s.network];
    if (!n) return '';
    const { prefix, value } = socialParts(s.network, s.url), wa = s.network === 'whatsapp';
    return `
                <label class="social-url-prefixed" title="${wa ? 'Código de país + área + número, sin espacios ni el +. Ej: 54 9 11 1234-5678 → 5491112345678' : 'Escribí solo tu usuario, o pegá el link completo'}">
                    <span class="social-url-prefix">${esc(prefix)}</span>
                    <input class="social-user-input" data-idx="${i}" value="${esc(value)}" placeholder="${n.hint}"
                           aria-label="${SOCIAL_NETS[s.network].label}" autocomplete="${wa ? 'tel' : 'off'}" autocapitalize="off" spellcheck="false"${wa ? ' inputmode="tel"' : ''}>
                </label>`;
}

function renderSocialsEditor() {
    const container = document.getElementById('socialsContainer');
    const picker    = document.getElementById('socialPickerRow');
    if (!container || !picker) return;

    // Lista de redes ya agregadas
    if (!footerSocials.length) {
        container.innerHTML = '<p class="social-empty">Sin redes ni contactos agregados</p>';
    } else {
        container.innerHTML = footerSocials.map((s, i) => `
            <div class="social-row" draggable="true" data-idx="${i}">
                <span class="social-drag">${licon('grip-vertical', 14)}</span>
                ${socialSvg(s.network, s.color, 16)}
                ${s.network === 'email' ? `
                <input class="social-url-input social-email-input" data-idx="${i}" value="${esc(emailFromUrl(s.url))}"
                       type="email" inputmode="email" autocomplete="email" aria-label="Email" placeholder="contacto@turestaurante.com">` : socialField(s, i)}
                <input type="color" class="social-color-input" data-idx="${i}" value="${s.color || SOCIAL_NETS[s.network]?.color || '#c8b89a'}">
                <button class="social-remove-btn" data-idx="${i}">${licon('x', 13)}</button>
            </div>`).join('');

        // Eventos en la lista
        container.querySelectorAll('.social-user-input').forEach(inp => {
            inp.addEventListener('input', () => {
                const s = footerSocials[+inp.dataset.idx], { prefix, value } = socialParts(s.network, inp.value);
                if (inp.value !== value) inp.value = value;   // pegó el link completo o escribió la @
                inp.previousElementSibling.textContent = prefix;
                // Con el prefijo del sitio solo (youtube.com/channel/…) hay que armar el link con él
                s.url = value ? (prefix ? `https://${prefix}${value}` : socialUrl(s.network, value)) : '';
            });
        });
        container.querySelectorAll('.social-email-input').forEach(inp => {
            inp.addEventListener('input', e => {
                const email = emailFromUrl(e.target.value);
                footerSocials[+e.target.dataset.idx].url = email ? `mailto:${email}` : '';
            });
        });
        container.querySelectorAll('.social-color-input').forEach(inp => {
            inp.addEventListener('change', e => {
                footerSocials[+e.target.dataset.idx].color = e.target.value;
                renderSocialsEditor();
            });
        });
        container.querySelectorAll('.social-remove-btn').forEach(btn => {
            btn.addEventListener('click', e => {
                footerSocials.splice(+e.target.dataset.idx, 1);
                renderSocialsEditor();
            });
        });
        initSocialDrag();
    }

    // ── Preset colores de íconos ──────────────────────────────
    const presetsEl = document.getElementById('socialColorPresets');
    if (presetsEl) {
        if (footerSocials.length) {
            presetsEl.style.display = 'flex';
            presetsEl.innerHTML = `
                <button class="social-color-preset-btn" data-preset="titles">Color de títulos</button>
                <button class="social-color-preset-btn" data-preset="texts">Color de textos</button>
                <button class="social-color-preset-btn" data-preset="original">Originales</button>`;
            presetsEl.querySelectorAll('.social-color-preset-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const root = document.documentElement;
                    let color;
                    if (btn.dataset.preset === 'titles')   color = getComputedStyle(root).getPropertyValue('--title-color').trim() || document.getElementById('cfg-titleColor')?.value;
                    if (btn.dataset.preset === 'texts')    color = getComputedStyle(root).getPropertyValue('--text-color').trim()  || document.getElementById('cfg-textColor')?.value;
                    footerSocials.forEach((s, i) => {
                        footerSocials[i].color = btn.dataset.preset === 'original'
                            ? SOCIAL_NETS[s.network]?.color || '#c8b89a'
                            : color || '#c8b89a';
                    });
                    renderSocialsEditor();
                });
            });
        } else {
            presetsEl.style.display = 'none';
        }
    }

    // Picker: grid de redes disponibles (no duplicadas)
    const used = new Set(footerSocials.map(s => s.network));
    picker.className = 'social-picker-grid';
    picker.innerHTML = Object.entries(SOCIAL_NETS).map(([key, net]) => `
        <button class="social-pick-btn" data-net="${key}" title="Agregar ${net.label}"
                ${used.has(key) ? 'disabled' : ''}>
            ${socialSvg(key, net.color, 20)}
            <span class="social-pick-name">${net.label}</span>
        </button>`).join('');
    picker.querySelectorAll('.social-pick-btn:not([disabled])').forEach(btn => {
        btn.addEventListener('click', () => {
            const net = btn.dataset.net;
            footerSocials.push({ network: net, url: '', color: SOCIAL_NETS[net].color });
            renderSocialsEditor();
        });
    });
}

function initSocialDrag() {
    const rows = document.querySelectorAll('.social-row');
    let dragIdx = null;
    rows.forEach(row => {
        row.addEventListener('dragstart', () => { dragIdx = +row.dataset.idx; row.classList.add('dragging'); });
        row.addEventListener('dragend',   () => row.classList.remove('dragging'));
        row.addEventListener('dragover',  e => { e.preventDefault(); row.classList.add('drag-over'); });
        row.addEventListener('dragleave', () => row.classList.remove('drag-over'));
        row.addEventListener('drop', e => {
            e.preventDefault(); row.classList.remove('drag-over');
            const dropIdx = +row.dataset.idx;
            if (dragIdx === null || dragIdx === dropIdx) return;
            const [moved] = footerSocials.splice(dragIdx, 1);
            footerSocials.splice(dropIdx, 0, moved);
            renderSocialsEditor();
        });
    });
}

const IMG_PLACEHOLDER = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">' +
    '<rect width="400" height="300" fill="#1a1a1a"/>' +
    '<g transform="translate(150,95)" fill="none" stroke="rgba(124,108,92,0.3)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">' +
    '<rect width="100" height="75" rx="5"/>' +
    '<circle cx="28" cy="24" r="10"/>' +
    '<polyline points="0,55 28,30 55,48 75,28 100,55"/>' +
    '</g></svg>'
);

const SECCIONES_CONFIG = [
    { categorias: ['CAFÉ DE ESPECIALIDAD', 'CAFÉ FRÍO'],  layout: 'normal',   imgKey: 'img1', imgDefault: IMG_PLACEHOLDER },
    { categorias: ['BEBIDAS', 'EXTRAS'],                  layout: 'reversed', imgKey: 'img2', imgDefault: IMG_PLACEHOLDER },
    { categorias: ['SALADOS', 'LAMINADOS'],               layout: 'normal',   imgKey: 'img3', imgDefault: IMG_PLACEHOLDER, premium: true },
    { categorias: ['DULCES'],                             layout: 'reversed', imgKey: 'img4', imgDefault: IMG_PLACEHOLDER, premium: true },
];

// Orden de las secciones elegido por el restaurante (config/images.sectionOrder: ['img3','img1',…]).
// Las que no figuran (ej. nuevas) van al final en su orden original. Igual en menu-viewers.js.
function orderedSections(list, order) {
    const pos = k => { const i = (order || []).indexOf(k); return i === -1 ? 100 + list.findIndex(s => s.imgKey === k) : i; };
    return [...list].sort((a, b) => pos(a.imgKey) - pos(b.imgKey));
}

// ── Secciones y títulos dinámicos ─────────────────────────────
// config/images.sections = [{ key: 'img1', cats: ['CAFÉ DE ESPECIALIDAD'] }, { key: 'img5', cats: ['c_lx2k9a'] }, …]
// El orden de la lista es el orden del menú. Cada sección tiene uno o más títulos (cats),
// cada uno con sus productos; el texto visible de cada título está en config/categoryTitles.
// Si todavía no existe (restaurantes anteriores) se arma desde SECCIONES_CONFIG, mostrando
// solo las categorías con productos (la primera siempre). Igual en menu-viewers.js.
const LEGACY_CATS = SECCIONES_CONFIG.flatMap(s => s.categorias);
// Títulos genéricos para las secciones iniciales que todavía no tienen título ni productos
const DEFAULT_TITLES = { 'CAFÉ DE ESPECIALIDAD': 'Entradas', 'BEBIDAS': 'Platos principales', 'SALADOS': 'Bebidas', 'DULCES': 'Postres' };
// Sin el beneficio "Secciones adicionales" solo se editan las 2 secciones iniciales
const FREE_SECTIONS = ['img1', 'img2'];
const canAddSections = () => !!hasBenefit(window.userBenefits, 'extra_sections');

function resolveSections(imageConfig, byCategory) {
    if (Array.isArray(imageConfig.sections) && imageConfig.sections.length) {
        return imageConfig.sections.filter(s => s?.key).map(s => ({ key: s.key, cats: (s.cats || []).filter(Boolean), col: s.col === 1 ? 1 : 0, sheet: Math.max(0, parseInt(s.sheet) || 0) }));
    }
    return orderedSections(SECCIONES_CONFIG, imageConfig.sectionOrder)
        .map(sec => ({ key: sec.imgKey, cats: sec.categorias.filter((c, i) => i === 0 || (byCategory[c] || []).length), col: 0, sheet: 0 }));
}

// ── Hojas y columnas (config/images.sheets) ──────────────────
// El menú puede tener una o varias hojas, una debajo de la otra: cada sección va en la suya (sections[].sheet) y cada hoja
// puede tener título, texto corto, fondo y colores propios ('' = los generales) y 1 o 2 columnas:
//   sheets: [{ title, note, bg, titleColor, textColor, columns: 1|2, colStyle: [{ bg, titleColor, textColor, arch }, …] }, …]
// Con 2 columnas cada sección va en la suya (sections[].col: 0 izquierda, 1 derecha). Con 1 columna se conserva la
// columna de cada sección (por si se vuelve a 2). Sin «sheets» (menús anteriores): una sola hoja con images.columns e
// images.colStyle, que se siguen escribiendo con lo de la primera. Igual en menu-viewers.js.
const MAX_SHEETS = 12;
const isHex = v => (/^#[0-9a-f]{6}$/i.test(v || '') ? v : '');
function normalizeSheet(s) {
    s = s || {};
    return {
        title: String(s.title || ''), note: String(s.note || ''),
        bg: isHex(s.bg), titleColor: isHex(s.titleColor), textColor: isHex(s.textColor),
        columns: s.columns === 2 ? 2 : 1,
        colStyle: [0, 1].map(i => ({ ...(Array.isArray(s.colStyle) ? s.colStyle[i] : null) })),
    };
}
const resolveSheets = cfg => (Array.isArray(cfg.sheets) && cfg.sheets.length
    ? cfg.sheets.slice(0, MAX_SHEETS) : [{ columns: cfg.columns, colStyle: cfg.colStyle }]).map(normalizeSheet);

window.menuSheets  = [normalizeSheet()];
window.activeSheet = 0;   // la que se edita desde la barra lateral
const currentSheet = () => window.menuSheets[window.activeSheet] || window.menuSheets[0];
// Lo que se guarda en config/images
const sheetFields = () => ({ sheets: window.menuSheets, columns: window.menuSheets[0].columns, colStyle: window.menuSheets[0].colStyle });

function sheetHTML(sheet, i) {
    return `<div class="menu-sheet" data-sheet="${i}">
        <button class="sheet-tag" type="button" title="Editar el fondo, el título y las columnas de esta hoja">${licon('palette', 13)} <span></span></button>
        <div class="sheet-head"></div>
        ${columnsShellHTML(sheet.columns)}
    </div>`;
}
function columnsShellHTML(n) {
    return `<div class="menu-cols cols-${n}">` +
        Array.from({ length: n }, (_, c) => `<div class="menu-col" data-col="${c}">${addSectionHTML()}</div>`).join('') +
        `</div>`;
}

// Título, fondo y colores de cada hoja; fondo, colores y arco de cada columna (solo con 2 columnas)
function applyColumnStyles() {
    const sheets = window.menuSheets, many = sheets.length > 1;
    const paint = (el, st) => [['--primary-color', st.bg], ['--title-color', st.titleColor], ['--text-color', st.textColor]]
        .forEach(([k, v]) => (isHex(v) ? el.style.setProperty(k, v) : el.style.removeProperty(k)));
    document.querySelectorAll('#admin-menu-container .menu-sheet').forEach(el => {
        const i = +el.dataset.sheet, sheet = sheets[i] || normalizeSheet();
        paint(el, sheet);
        el.classList.toggle('sheet-colored', !!sheet.bg);
        el.classList.toggle('sheet-active', many && i === window.activeSheet);
        const tag = el.querySelector(':scope > .sheet-tag');
        tag.hidden = !many;
        tag.querySelector('span').textContent = `Hoja ${i + 1}`;
        el.querySelector(':scope > .sheet-head').innerHTML =
            (sheet.title ? `<p class="sheet-title">${esc(sheet.title)}</p>` : '') + (sheet.note ? `<p class="sheet-note">${esc(sheet.note)}</p>` : '');
        el.querySelectorAll('.menu-col').forEach(col => {
            const st = sheet.columns === 2 ? (sheet.colStyle[+col.dataset.col] || {}) : {};
            paint(col, st);
            col.classList.toggle('col-colored', !!isHex(st.bg));
            col.classList.toggle('col-arch', !!isHex(st.bg) && !!st.arch);
        });
    });
}

const sheetEl = i => document.querySelector(`#admin-menu-container .menu-sheet[data-sheet="${i}"]`);

// Pasa la hoja elegida a 1 o 2 columnas sin recargar: las secciones se mueven a su columna
function setColumns(n, { save = true } = {}) {
    const el = sheetEl(window.activeSheet), shell = el?.querySelector(':scope > .menu-cols');
    if (!shell) return;
    const sheet = currentSheet();
    const sections = [...shell.querySelectorAll('.menu-section[data-img-key]')];
    if (n === 2 && sections.length > 1 && !sections.some(s => s.dataset.col === '1')) {
        // Primera vez en 2 columnas: la mitad de abajo pasa a la derecha (después se acomodan arrastrando)
        const half = Math.ceil(sections.length / 2);
        sections.forEach((s, i) => { s.dataset.col = i < half ? '0' : '1'; });
    }
    if (sheet.columns === 2 && n === 1) {
        // De 2 a 1: primero la izquierda y después la derecha
        sections.sort((a, b) => (+a.dataset.col || 0) - (+b.dataset.col || 0));
    }
    sheet.columns = n;
    shell.outerHTML = columnsShellHTML(n);
    placeSections(el, sections);
    applyColumnStyles();
    updateSectionMoveButtons();
    if (save) saveSections(sheetFields());
}
// Pone las secciones (en orden) al final de su columna dentro de la hoja
function placeSections(el, sections) {
    const cols = el.querySelectorAll('.menu-col');
    sections.forEach(s => (cols[cols.length === 2 ? (+s.dataset.col || 0) : 0]).querySelector(':scope > .add-section-wrap').before(s));
}

// Hoja nueva al final, con los colores de la elegida
function addSheet() {
    if (isReadonly || window.menuSheets.length >= MAX_SHEETS) return;
    const base = currentSheet();
    window.menuSheets.push(normalizeSheet({ bg: base.bg, titleColor: base.titleColor, textColor: base.textColor }));
    const i = window.activeSheet = window.menuSheets.length - 1;
    sheetEl(i - 1).insertAdjacentHTML('afterend', sheetHTML(window.menuSheets[i], i));
    applyColumnStyles();
    updateSectionMoveButtons();
    syncColumnControls();
    sheetEl(i).scrollIntoView({ behavior: 'smooth', block: 'center' });
    saveSections(sheetFields());
}
// Quita la hoja elegida; sus secciones pasan a la anterior (o a la siguiente, si es la primera)
function removeSheet() {
    if (isReadonly || window.menuSheets.length < 2) return;
    const i = window.activeSheet, el = sheetEl(i), to = sheetEl(i ? i - 1 : 1);
    const sections = [...el.querySelectorAll('.menu-section[data-img-key]')];
    if (i) placeSections(to, sections);
    else to.querySelectorAll('.menu-col').forEach((col, c, all) => {
        col.prepend(...sections.filter(s => all.length === 1 || (+s.dataset.col || 0) === c));
    });
    el.remove();
    window.menuSheets.splice(i, 1);
    document.querySelectorAll('#admin-menu-container .menu-sheet').forEach((x, k) => { x.dataset.sheet = k; });
    window.activeSheet = Math.max(0, i - 1);
    applyColumnStyles();
    updateSectionMoveButtons();
    syncColumnControls();
    saveSections(sheetFields());
}
function selectSheet(i, { scroll = false } = {}) {
    window.activeSheet = i;
    applyColumnStyles();
    syncColumnControls();
    if (scroll) sheetEl(i)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Título del editor: el guardado; si no hay, el nombre viejo (es lo que ya ve el público)
// o uno genérico si la categoría todavía está vacía
function categoryTitle(cat, catTitles, byCategory) {
    if (typeof catTitles[cat] === 'string') return catTitles[cat];
    if (!LEGACY_CATS.includes(cat)) return '';
    return (byCategory[cat] || []).length ? cat : (DEFAULT_TITLES[cat] || '');
}

const newCatKey = () => 'c_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

const restaurantId    = new URLSearchParams(location.search).get('r');
// Solo lectura: vista previa del superadmin. Sin el código de soporte del dueño es SIEMPRE solo lectura
// (además lo hacen cumplir las reglas de Firestore); con el código, el superadmin edita en "modo soporte".
let isReadonly        = new URLSearchParams(location.search).get('readonly') === '1';
let supportGrant      = null;
const SUPERADMIN_EMAIL = 'frivasv2388@gmail.com';

// ── Auth guard ────────────────────────────────────────────────

auth.onAuthStateChanged(async user => {
    if (!user) { if (!window.__loggingOut) window.location.href = './login.html'; return; }
    if (!restaurantId) { window.location.href = './dashboard.html'; return; }

    // Verificar que el usuario es dueño (o superadmin en modo vista)
    try {
        const restDoc    = await db.collection('restaurants').doc(restaurantId).get();
        const isSuperAdmin = user.email === SUPERADMIN_EMAIL;
        if (!restDoc.exists || (!isSuperAdmin && restDoc.data().ownerId !== user.uid)) {
            window.location.href = './dashboard.html';
            return;
        }

        const restData = restDoc.data();
        const nombre   = restData.nombre || 'Mi Restaurante';
        const isOwnerUser = restData.ownerId === user.uid;
        if (isSuperAdmin && !isOwnerUser) {
            supportGrant = await SupportAccess.grant(restaurantId);
            if (!supportGrant?.active) isReadonly = true;
            else isReadonly = false;
        }

        // Solo lectura por el plan (restaurants/{id}.locked): se elige cuáles editar en «Mis restaurantes»
        if (!isSuperAdmin && restData.locked) { window.location.href = './dashboard.html?sololectura=1'; return; }

        // Suscripción: prueba de 14 días, plan activo (con su nivel) o vencido → elegir plan
        if (!isSuperAdmin) {
            const [uSnap, pSnap] = await Promise.all([
                db.collection('users').doc(user.uid).get(),
                db.collection('appConfig').doc('plans').get().catch(() => null),
            ]);
            const plansCfg = normalizePlans(pSnap?.exists ? pSnap.data() : {});
            let sub  = uSnap.data()?.subscription || null;
            let info = subscriptionInfo(sub, plansCfg);
            if (info.state === 'none' && info.trialAvailable) {
                sub  = await startTrialIfAvailable(user) || sub;   // cuenta nueva: arranca la prueba gratis
                info = subscriptionInfo(sub, plansCfg);
            }
            if (info.state === 'blocked') { window.location.href = './login.html?reason=blocked'; return; }
            if (info.state !== 'trial' && info.state !== 'active') { window.location.href = './checkout.html'; return; }
            window.userBenefits = info.benefits;   // null = todo incluido (prueba)
        } else if (supportGrant?.active) {
            // Modo soporte: se edita con los beneficios del plan del DUEÑO, no con los del superadmin
            const [oSnap, pSnap] = await Promise.all([
                db.collection('users').doc(restData.ownerId).get(),
                db.collection('appConfig').doc('plans').get().catch(() => null),
            ]);
            const info = subscriptionInfo(oSnap.data()?.subscription, normalizePlans(pSnap?.exists ? pSnap.data() : {}));
            window.userBenefits = info.benefits ?? null;
        } else {
            window.userBenefits = null; // superadmin en su propio restaurante o en vista previa
        }

        // Topbar
        document.getElementById('topbarRestName').textContent  = nombre;
        document.getElementById('adminRestName').textContent   = nombre;
        const restNameInp = document.getElementById('cfg-restName');
        if (restNameInp) restNameInp.value = nombre;
        document.getElementById('topbarUserName').textContent  = user.displayName || user.email;
        document.getElementById('viewMenuLink').href = `./menu.html?r=${restaurantId}`;
        document.getElementById('ordersLink').href   = `./pedidos.html?r=${restaurantId}`;
        document.getElementById('logoutBtn').addEventListener('click', () => { window.__loggingOut = true; auth.signOut().then(() => window.location.href = './'); });   // a cubierto.menu
        document.getElementById('saveMenuBtn').addEventListener('click', guardarMenu);
        initThemeToggle('themeBtn');

        // Listener en tiempo real — cierra sesión si el admin bloquea la cuenta
        if (!isReadonly) {
            db.collection('users').doc(user.uid).onSnapshot(snap => {
                if (snap.exists && snap.data().subscription?.status === 'blocked') {
                    auth.signOut().then(() => window.location.href = './login.html?reason=blocked');
                }
            }, err => console.warn('Error watching subscription:', err));
        }

        await renderAdminMenu();
        applyBenefitGating();
        initBgImageControls();
        initColumnControls();

        if (isReadonly && isSuperAdmin) enterPreviewMode(nombre, !isOwnerUser);
        else if (supportGrant?.active) enterSupportMode(nombre, supportGrant.expiresAt);

        // Instructivo: se abre solo la primera vez que el dueño entra al editor; después, con el botón
        if (typeof CubiertoGuide !== 'undefined') CubiertoGuide.setup({
            id: 'editor', title: 'Cómo armar tu menú', steps: GUIDE_STEPS.editor, imgVersion: GUIDE_IMG_VERSION,
            uid: user.uid, auto: isOwnerUser && !isReadonly,
        });
    } catch (err) {
        console.error('Error verificando acceso:', err);
        document.getElementById('admin-menu-container').innerHTML = '<p style="color:red;padding:2rem">Error al cargar. Intentá de nuevo.</p>';
    }
});

// ── Referencia al restaurante ─────────────────────────────────

function restRef() {
    return db.collection('restaurants').doc(restaurantId);
}

// ── Modo vista (superadmin impersonation) ─────────────────────

// Modo soporte: el superadmin edita con el código que le dio el dueño. Se corta solo al vencer
// o si el dueño lo revoca (se recarga en solo lectura).
function enterSupportMode(restName, expiresAt) {
    const backBtn = document.querySelector('.btn-back');
    if (backBtn) { backBtn.href = './superadmin.html'; backBtn.textContent = '← SuperAdmin'; }
    const topbarLeft = document.querySelector('.topbar-left');
    if (topbarLeft) {
        const badge = document.createElement('span');
        badge.className = 'preview-badge support-badge';
        badge.innerHTML = `${licon('life-buoy', 13)} Modo soporte · ${esc(restName)} · hasta ${SupportAccess.when(expiresAt)}`;
        badge.title = 'El cliente te dio acceso con un código. Lo puede revocar cuando quiera.';
        topbarLeft.appendChild(badge);
    }
    setTimeout(() => location.reload(), Math.min(Math.max(expiresAt - Date.now(), 0) + 1000, 2 ** 31 - 1));
    db.collection('supportGrants').doc(restaurantId).onSnapshot(d => {
        if (!d.exists || d.data().active !== true) location.reload();
    }, () => location.reload());
}

function enterPreviewMode(restName, needsCode) {
    document.body.classList.add('preview-mode');

    // Cambiar botón de volver → SuperAdmin
    const backBtn = document.querySelector('.btn-back');
    if (backBtn) { backBtn.href = './superadmin.html'; backBtn.textContent = '← SuperAdmin'; }

    // Badge en el topbar
    const topbarLeft = document.querySelector('.topbar-left');
    if (topbarLeft) {
        const badge = document.createElement('span');
        badge.className = 'preview-badge';
        badge.innerHTML = `${licon('eye', 13)} Vista previa · ${restName}${needsCode ? ' · solo lectura' : ''}`;
        if (needsCode) badge.title = 'Para editar, el cliente tiene que darte un código de soporte desde su panel.';
        topbarLeft.appendChild(badge);
    }
}

// ── Renderizado del menú ──────────────────────────────────────

async function renderAdminMenu() {
    const container = document.getElementById('admin-menu-container');

    try {
        const [productsSnap, imagesDoc, stylesDoc, footerDoc, catTitlesDoc, imageDataSnap] = await Promise.all([
            restRef().collection('productos').orderBy('orden', 'asc').orderBy('ordenProducto', 'asc').get(),
            restRef().collection('config').doc('images').get().catch(() => ({ exists: false, data: () => ({}) })),
            restRef().collection('config').doc('styles').get().catch(() => ({ exists: false, data: () => ({}) })),
            restRef().collection('config').doc('footer').get().catch(() => ({ exists: false, data: () => ({}) })),
            restRef().collection('config').doc('categoryTitles').get().catch(() => ({ exists: false, data: () => ({}) })),
            restRef().collection('imageData').get().catch(() => ({ forEach() {} })),
        ]);

        const imageConfig  = imagesDoc.exists     ? imagesDoc.data()     : {};
        // Cada imagen de sección vive en su propio documento (imageData/{imgN}); las viejas
        // pueden seguir dentro de config/images hasta que se migran (ver migrateLegacyImages)
        const imageData = {};
        imageDataSnap?.forEach?.(d => { imageData[d.id] = d.data()?.src; });
        const sectionImage = key => imageData[key] || imageConfig[key] || null;
        const styleConfig  = stylesDoc.exists     ? stylesDoc.data()     : {};
        const footerConfig = footerDoc.exists     ? footerDoc.data()     : {};
        const catTitles    = catTitlesDoc.exists  ? catTitlesDoc.data()  : {};

        // Cargar pie del menú
        document.getElementById('cfg-footerNotice').value  = footerConfig.notice  || '';
        document.getElementById('cfg-footerAddress').value = footerConfig.address || '';
        footerSocials = footerConfig.socials || [];
        footerNoticeStyle = footerConfig.noticeStyle || {};
        initNoticeStyleControls();
        renderSocialsEditor();

        // Selectores de tipografía desde el catálogo (Js/fonts.js) y todas las fuentes para previsualizarlas
        if (typeof fontOptionsHTML === 'function') {
            document.getElementById('cfg-titleFontFamily').innerHTML = fontOptionsHTML({ sameAsBody: true });
            document.getElementById('cfg-fontFamily').innerHTML      = fontOptionsHTML();
            loadAllFonts();
        }
        applyStyles(styleConfig);
        populateStyleControls(styleConfig);
        // Imagen de fondo ya subida antes de esta función: tomar su color una sola vez
        if (styleConfig.menuBgImage && styleConfig.menuBgColorFrom !== bgImageKey(styleConfig.menuBgImage)) syncMenuBgColorFromImage(styleConfig.menuBgImage);
        applyFontGating();   // los selectores se acaban de armar: volver a bloquear las premium
        initStyleControls();
        initSidebarUX();
        syncNoticeStyleControls();   // ya están los colores del menú (vista previa del aviso)
        updateAdminHeader();

        const byCategory = {};
        productsSnap.forEach(doc => {
            const d = doc.data();
            if (!byCategory[d.categoria]) byCategory[d.categoria] = [];
            byCategory[d.categoria].push({ id: doc.id, ...d });
        });

        window.imageConfigLoaded = imageConfig;
        window.menuSections = resolveSections(imageConfig, byCategory);
        window.menuSections.forEach(s => { if (!s.cats.length) s.cats.push(newCatKey()); });
        const ctx = { imageConfig, sectionImage, catTitles, byCategory };
        window.menuSheets  = resolveSheets(imageConfig);
        window.activeSheet = 0;
        container.innerHTML = window.menuSheets.map(sheetHTML).join('');
        window.menuSections
            .filter(s => canAddSections() || FREE_SECTIONS.includes(s.key))
            .forEach(s => {
                const i = Math.min(s.sheet, window.menuSheets.length - 1);
                sheetEl(i).querySelector(`.menu-col[data-col="${window.menuSheets[i].columns === 2 ? s.col : 0}"] > .add-section-wrap`)
                    .insertAdjacentHTML('beforebegin', buildSectionHTML(s, ctx));
            });
        applyColumnStyles();
        syncColumnControls();
        container.addEventListener('click', handleContainerClick);
        container.addEventListener('input', e => { if (e.target.matches('.input-description')) autosizeDescription(e.target); });
        container.addEventListener('keydown', handleDescriptionKeydown);
        requestAnimationFrame(() => container.querySelectorAll('.input-description').forEach(autosizeDescription));
        initDropZones();
        initCategoryTitleEditors();
        initSectionDrag(container);
        updateSectionMoveButtons();
        if (!isReadonly) migrateLegacyImages(imageConfig, imageData); // en segundo plano

    } catch (err) {
        console.error('Error cargando menú:', err);
        container.innerHTML = '<p style="color:red;padding:1rem">Error al cargar el menú.</p>';
    }
}

// Una sección del editor: títulos con sus productos + imagen con sus controles
function buildSectionHTML(sec, { imageConfig, sectionImage, catTitles, byCategory }) {
            const key = sec.key;
            const effectiveLayout = imageConfig[`${key}_layout`] || SECCIONES_CONFIG.find(s => s.imgKey === key)?.layout || 'normal';
            const layoutClass = effectiveLayout === 'reversed' ? 'layout-reversed' : '';
            const imgSrc  = sectionImage(key) || IMG_PLACEHOLDER;
            const heightVal = typeof imageConfig[`${key}_height`] === 'number' ? imageConfig[`${key}_height`] : 300;
            const flipH  = imageConfig[`${key}_flipH`]  === true;
            const { posX, posY, zoom, shiftX, shiftY } = imageFrame(imageConfig, key);
            const mode = SECTION_MODES.includes(imageConfig[`${key}_mode`]) ? imageConfig[`${key}_mode`] : 'text-image';
            const refW = mode === 'image-wide' ? IMG_REF_WIDE : IMG_REF_WIDTH;
            const widthVal = imgWidth(imageConfig, key);

            const contentHTML = sec.cats.map(cat =>
                catBlockHTML(cat, categoryTitle(cat, catTitles, byCategory), byCategory[cat] || [])).join('');

            return `
            <div class="menu-section ${layoutClass} mode-${mode}" data-img-key="${key}" data-mode="${mode}" data-col="${sec.col === 1 ? 1 : 0}" style="position:relative;--img-w:${widthVal}%">
                <div class="section-toolbar">
                    <button class="sec-grip" type="button" title="Arrastrá para mover la sección (arriba, abajo o a la otra columna). También podés mantener presionada la sección.">${licon('grip-vertical', 15)}</button>
                    <button class="sec-move" type="button" data-dir="up" title="Subir la sección completa">${licon('chevron-up', 15)}</button>
                    <button class="sec-move" type="button" data-dir="down" title="Bajar la sección completa">${licon('chevron-down', 15)}</button>
                    <button class="layout-picker-btn" type="button" title="Elegir qué va en cada lado de esta sección">${licon('layout-panel-top', 13)} Diseño</button>
                    <button class="sec-delete" type="button" title="Eliminar la sección completa">${licon('trash-2', 14)}</button>
                </div>
                ${layoutPickerHTML()}
                <div class="menu-content">${contentHTML}
                    <button class="add-cat-btn" type="button">${licon('plus', 14)} Agregar nuevo título y sus productos</button>
                </div>
                <div class="menu-image drop-zone" data-img-key="${key}" data-pos-x="${posX}" data-pos-y="${posY}" data-ref-w="${refW}"
                     style="aspect-ratio:${refW} / ${heightVal};height:auto;min-height:0;">
                    <div class="image-bg${flipH ? ' img-flipped' : ''}" style="background-image:url('${imgSrc}');background-position:${posX}% ${posY}%;background-size:auto ${zoom}%;transform:${frameTransform(shiftX, shiftY, flipH)};"></div>
                    <div class="drop-overlay"><span>${sectionImage(key) ? 'Clic para ajustar la imagen · arrastrala para encuadrar' : 'Clic o arrastrá una foto acá para subirla'}</span></div>
                    <div class="img-res-warning" hidden>${licon('alert-triangle', 12)} Con este zoom puede verse pixelada: subí una imagen más grande</div>
                    <button class="img-edit-btn" type="button" ${sectionImage(key) ? '' : 'hidden'} title="Ajustar tamaño, posición y recuadro de la foto">${licon('sliders-horizontal', 14)} Ajustar imagen</button>
                    ${imageDockHTML({ shiftX, shiftY, zoom, heightVal, widthVal, flipH, hasImg: !!sectionImage(key) })}
                </div>
            </div>`;
}

// Panel para ajustar la imagen de una sección. Vive dentro del recuadro (.drop-zone) para que los manejadores
// lo encuentren, pero se muestra FIJO abajo de la pantalla al editar: no se mueve aunque la foto cambie de tamaño.
function imageDockHTML({ shiftX, shiftY, zoom, heightVal, widthVal, flipH, hasImg }) {
    const row = (cls, icon, label, help, min, max, val, lo, hi, unit = '') => `
        <label class="dock-row${cls === 'width-slider' ? ' width-cell' : ''}" title="${help}">
            <span class="dock-label">${licon(icon, 15)} <b>${label}</b>${unit ? `<span class="dock-val" data-unit="${unit}">${val}${unit}</span>` : ''}</span>
            <span class="dock-range"><small>${lo}</small><input type="range" class="${cls}" min="${min}" max="${max}" value="${val}" aria-label="${label}"><small>${hi}</small></span>
        </label>`;
    return `
        <div class="pos-controls img-dock" role="dialog" aria-label="Ajustar imagen">
            <div class="dock-head">
                <span class="dock-title">${licon('image', 16)} Ajustar imagen</span>
                <span class="dock-hint">${licon('hand', 13)} También podés arrastrar la foto para moverla</span>
                <button class="dock-done" type="button" title="Cerrar el panel">${licon('check', 15)} Listo</button>
            </div>
            <div class="dock-body">
                <div class="dock-group">
                    <p class="dock-group-title">La foto</p>
                    ${row('zoom-slider', 'zoom-in', 'Tamaño de la foto', 'Agrandá o achicá la foto dentro del recuadro', 20, 500, zoom, 'Más chica', 'Más grande', '%')}
                    ${row('pos-slider', 'move-horizontal', 'Mover a los costados', 'Corré la foto a la izquierda o a la derecha', -100, 100, shiftX, 'Izquierda', 'Derecha')}
                    ${row('posy-slider', 'move-vertical', 'Mover arriba o abajo', 'Bajá o subí la foto', -100, 100, -shiftY, 'Bajar', 'Subir')}
                </div>
                <div class="dock-group">
                    <p class="dock-group-title">El recuadro</p>
                    ${row('height-slider', 'unfold-vertical', 'Alto', 'Qué tan alto es el espacio de la foto en el menú', 150, 900, heightVal, 'Más bajo', 'Más alto', ' px')}
                    ${row('width-slider', 'unfold-horizontal', 'Ancho', 'Cuánto lugar ocupa la foto al lado de los productos', IMG_W_MIN, IMG_W_MAX, widthVal, 'Más angosto', 'Más ancho', '%')}
                </div>
            </div>
            <div class="dock-actions">
                <button class="img-change-btn" type="button" title="Elegir otra foto">${licon('replace', 14)} Cambiar foto</button>
                <button class="img-flip-btn${flipH ? ' active' : ''}" type="button" title="Espejar la foto (izquierda ↔ derecha)">${licon('flip-horizontal', 14)} Voltear</button>
                <button class="img-removebg-btn" type="button" ${hasImg ? '' : 'hidden'} title="Quitar el fondo de la foto (deja solo el producto)">${licon('sparkles', 14)} Quitar fondo</button>
                <button class="img-reset-btn" type="button" title="Volver al tamaño y la posición originales">${licon('rotate-ccw', 14)} Restablecer</button>
                <button class="img-delete-btn" type="button" ${hasImg ? '' : 'hidden'} title="Eliminar la foto de esta sección">${licon('trash-2', 14)} Eliminar</button>
            </div>
        </div>`;
}

// Un título con sus productos dentro de una sección
function catBlockHTML(cat, title, productos) {
    const itemsHTML = productos.length ? productos.map(p => buildItemHTML(p)).join('') : buildItemHTML({});
    return `
        <div class="cat-block" data-cat-key="${esc(cat)}">
            <div class="cat-title-row">
                <input class="input-category-title" value="${esc(title)}" data-cat-key="${esc(cat)}" placeholder="Título">
                <button class="remove-cat-btn" type="button" title="Quitar este título y sus productos">${licon('trash-2', 14)}</button>
            </div>
            <div class="admin-category" data-categoria="${esc(cat)}">${itemsHTML}</div>
            <button class="add-item-btn" data-categoria="${esc(cat)}">+ Agregar</button>
        </div>`;
}

// Botón circular al final del menú para sumar una sección nueva
function addSectionHTML() {
    return `
        <div class="add-section-wrap">
            <button class="add-section-btn" type="button" title="Agregar una sección nueva">${licon('plus', 24)}</button>
            <span class="add-section-label">Agregar sección</span>
            <p class="add-section-lock" hidden>${licon('lock', 12)} Las secciones adicionales no están incluidas en tu plan.</p>
        </div>`;
}

// p.sub (con nota: true): subtítulo que agrupa a los productos de abajo (ej. «MALBEC» dentro de «VINOS TINTOS»)
// p.nota: aviso suelto (ej. «*Todos los cafés pueden ser fríos»): sin precio, en letra chica, no se pide desde la mesa
function buildItemHTML(p) {
    return `<div class="menu-item admin-item${p.nota ? ' is-note' : ''}${p.sub ? ' is-sub' : ''}"${p.nota ? ' data-nota="1"' : ''}${p.sub ? ' data-sub="1"' : ''}>
        <div class="item-header">
            <button class="note-badge" type="button" title="${p.sub ? 'Es un subtítulo: agrupa a los productos de abajo. Clic para convertirlo en producto' : 'Es una nota (sin precio, en letra chica). Clic para convertirla en producto'}">${licon(p.sub ? 'heading' : 'sticky-note', 12)} ${p.sub ? 'Subtítulo' : 'Nota'}</button>
            <span class="producto"><input class="input-product" value="${esc(p.nombre || '')}" placeholder="${p.sub ? 'Subtítulo' : p.nota ? 'Texto de la nota' : 'Nombre del producto'}"></span>
            <span class="precio">$<input class="input-price" type="number" value="${esc(p.precio ?? '')}" placeholder="—" min="0" title="Dejalo vacío para publicar el producto sin precio"></span>
        </div>
        <div class="item-details visible">
            <textarea class="input-description" rows="1" placeholder="Descripción (opcional) · empezá una línea con «- » para hacer una lista">${esc(p.descripcion || '')}</textarea>
        </div>
        <button class="delete-item-btn" type="button" title="Eliminar">${licon('x', 13)}</button>
    </div>`;
}

// ── Descripción de productos (texto multilínea y listas) ─────
// Enter en una línea "- …" continúa la lista; Enter en una viñeta vacía la cierra.
// Shift+Enter siempre inserta un salto de línea simple.
function autosizeDescription(ta) {
    ta.style.height = 'auto';
    ta.style.height = ta.scrollHeight + 'px';
}

function handleDescriptionKeydown(e) {
    const ta = e.target;
    if (!ta.matches?.('.input-description') || e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
    const { selectionStart: pos, selectionEnd: end, value } = ta;
    const lineStart = value.lastIndexOf('\n', pos - 1) + 1;
    const line      = value.slice(lineStart, pos);
    const bullet    = line.match(/^(\s*)([-•*]\s+)/);
    if (!bullet) return; // texto normal: Enter hace un salto de línea común

    e.preventDefault();
    if (line.trim() === bullet[2].trim()) {
        // viñeta vacía → salir de la lista
        ta.setRangeText('', lineStart, end, 'end');
    } else {
        ta.setRangeText('\n' + bullet[1] + bullet[2], pos, end, 'end');
    }
    autosizeDescription(ta);
}

function handleContainerClick(e) {
    // Etiqueta «Hoja N»: la elige y abre sus controles
    const sheetTag = e.target.closest('.sheet-tag');
    if (sheetTag) { openSheetControls(+sheetTag.closest('.menu-sheet').dataset.sheet); return; }
    const deleteBtn = e.target.closest('.delete-item-btn');
    if (deleteBtn) { deleteBtn.closest('.admin-item').remove(); return; }
    // Nota → producto (vuelve a tener precio)
    const noteBadge = e.target.closest('.note-badge');
    if (noteBadge) {
        const item = noteBadge.closest('.admin-item');
        item.classList.remove('is-note', 'is-sub');
        delete item.dataset.nota;
        delete item.dataset.sub;
        item.querySelector('.input-product').placeholder = 'Nombre del producto';
        item.querySelector('.input-price')?.focus();
        return;
    }

    // ── Mover la sección completa arriba / abajo ──
    const moveBtn = e.target.closest('.sec-move');
    if (moveBtn) {
        moveSection(moveBtn.closest('.menu-section'), moveBtn.dataset.dir);
        return;
    }

    // ── Selector de diseño de la sección ──
    const pickerBtn = e.target.closest('.layout-picker-btn');
    if (pickerBtn) {
        const picker = pickerBtn.closest('.menu-section').querySelector('.layout-picker');
        const open = picker.hidden;
        document.querySelectorAll('.layout-picker').forEach(p => { p.hidden = true; });
        picker.hidden = !open;
        if (open) renderLayoutPicker(pickerBtn.closest('.menu-section'));
        return;
    }
    const lpOpt = e.target.closest('.lp-opt');
    if (lpOpt) {
        const section = lpOpt.closest('.menu-section');
        const sides = sectionSides(section);
        sides[lpOpt.closest('.lp-side').dataset.side === 'left' ? 0 : 1] = lpOpt.dataset.v;
        setSectionSides(section, sides);
        return;
    }
    if (e.target.closest('.lp-textonly')) {
        const section = e.target.closest('.menu-section');
        setSectionSides(section, ['text', 'image'], 'text-only');
        return;
    }
    if (e.target.closest('.lp-swap')) {
        const section = e.target.closest('.menu-section');
        setSectionSides(section, sectionSides(section).reverse());
        return;
    }
    if (e.target.closest('.lp-close')) {
        e.target.closest('.layout-picker').hidden = true;
        return;
    }

    // ── Títulos y secciones nuevas ──
    const addCatBtn = e.target.closest('.add-cat-btn');
    if (addCatBtn) { addCategoryBlock(addCatBtn); return; }
    const removeCatBtn = e.target.closest('.remove-cat-btn');
    if (removeCatBtn) { removeCategoryBlock(removeCatBtn.closest('.cat-block')); return; }
    const addSecBtn = e.target.closest('.add-section-btn');
    if (addSecBtn) { addSection(addSecBtn); return; }
    const secDelete = e.target.closest('.sec-delete');
    if (secDelete) { deleteSection(secDelete.closest('.menu-section')); return; }

    if (e.target.classList.contains('add-item-btn')) {
        const catDiv = e.target.previousElementSibling;
        catDiv.insertAdjacentHTML('beforeend', buildItemHTML({}));
        autosizeDescription(catDiv.lastElementChild.querySelector('.input-description'));
        catDiv.lastElementChild.querySelector('.input-product').focus();
    }
}

function esc(str) {
    return String(str)
        .replace(/&/g, '&amp;').replace(/"/g, '&quot;')
        .replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// ── Drag & Drop e imágenes ────────────────────────────────────

function initDropZones() {
    document.querySelectorAll('.drop-zone').forEach(zone => {
        if (zone.dataset.dropInitialized) return;
        zone.dataset.dropInitialized = 'true';

        const overlay = zone.querySelector('.drop-overlay span');

        zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('drag-over'); });
        zone.addEventListener('dragleave', e => { if (!zone.contains(e.relatedTarget)) zone.classList.remove('drag-over'); });
        zone.addEventListener('drop', async e => {
            e.preventDefault(); zone.classList.remove('drag-over');
            const file = e.dataTransfer.files[0];
            if (file && file.type.startsWith('image/')) await uploadImage(file, zone.dataset.imgKey, zone, overlay);
        });
        const pickFile = () => {
            const input = document.createElement('input');
            input.type = 'file'; input.accept = 'image/*';
            input.onchange = async ev => {
                const file = ev.target.files[0];
                if (file) await uploadImage(file, zone.dataset.imgKey, zone, overlay);
            };
            input.click();
        };
        const hasImage = () => !zone.querySelector('.img-delete-btn')?.hidden;
        // Clic en la foto: si ya hay una, abre el panel para ajustarla; si no, elegir una para subir
        zone.addEventListener('click', e => {
            if (e.target.closest('.pos-controls, .img-edit-btn')) return;
            if (zone._justDragged) { zone._justDragged = false; return; } // fue un arrastre, no un clic
            if (zone.classList.contains('img-editing')) return;
            if (hasImage()) openImageDock(zone); else pickFile();
        });
        zone.querySelector('.img-edit-btn')?.addEventListener('click', e => { e.stopPropagation(); openImageDock(zone); });
        zone.querySelector('.img-change-btn')?.addEventListener('click', e => { e.stopPropagation(); pickFile(); });
        zone.querySelector('.dock-done')?.addEventListener('click', e => { e.stopPropagation(); closeImageDock(); });
        // Los valores que se muestran al lado de cada control (zoom %, alto px, ancho %)
        const dock = zone.querySelector('.img-dock');
        // (en captura: los controles frenan el evento; con setTimeout, para leer el valor ya aplicado, ej. «Restablecer»)
        ['input', 'change', 'click'].forEach(t => dock?.addEventListener(t, () => setTimeout(() => refreshDockValues(zone)), true));

        // Encuadre: horizontal, vertical y zoom (se aplican juntos al fondo de la imagen)
        const saveFrame = fields => restRef().collection('config').doc('images')
            .set(Object.fromEntries(Object.entries(fields).map(([k, v]) => [`${zone.dataset.imgKey}_${k}`, v])), { merge: true })
            .catch(err => console.error('Error guardando encuadre:', err));

        // Horizontal: derecha = mueve a la derecha (shiftX). Vertical: derecha = sube (shiftY = -valor).
        [['.pos-slider', 'shiftX', v => v], ['.posy-slider', 'shiftY', v => -v], ['.zoom-slider', 'zoom', v => v]].forEach(([sel, field, toSaved]) => {
            const s = zone.querySelector(sel);
            if (!s) return;
            s.addEventListener('input', e => { e.stopPropagation(); applyImageFrame(zone); });
            s.addEventListener('change', e => { e.stopPropagation(); saveFrame({ [field]: toSaved(parseInt(s.value)) }); });
        });

        // Quitar el fondo de la imagen ya cargada (sin volver a subirla)
        zone.querySelector('.img-removebg-btn')?.addEventListener('click', async e => {
            e.stopPropagation();
            const bg  = zone.querySelector('.image-bg');
            const url = (bg?.style.backgroundImage.match(/^url\((["']?)(.*)\1\)$/) || [])[2];
            if (!url || zone.classList.contains('uploading')) return;
            const ok = await confirmModal({
                title: 'Quitar el fondo de la imagen',
                html: `<p>Se va a quitar el fondo de la imagen actual y se guardará así.</p>
                       <p class="cm-hint">Puede tardar unos segundos. Si no te gusta el resultado, volvé a subir la imagen original.</p>`,
                confirmText: 'Quitar fondo',
            });
            if (!ok) return;
            try {
                const blob = await (await fetch(url)).blob();
                await uploadImage(new File([blob], 'imagen', { type: blob.type || 'image/png' }), zone.dataset.imgKey, zone, overlay, { removeBg: true });
            } catch (err) {
                console.error('No se pudo leer la imagen actual:', err);
                alert('No se pudo leer la imagen actual. Probá volviendo a subirla y después usá "Quitar fondo".');
            }
        });

        // Eliminar la imagen cargada: el menú público deja de mostrarla (la sección queda sin imagen)
        zone.querySelector('.img-delete-btn')?.addEventListener('click', async e => {
            e.stopPropagation();
            if (zone.classList.contains('uploading')) return;
            const ok = await confirmModal({
                title: 'Eliminar la imagen',
                html: `<p>Se va a eliminar la imagen de esta sección.</p>
                       <p class="cm-hint">En el menú, los productos pasan a ocupar todo el ancho. Podés subir otra cuando quieras.</p>`,
                confirmText: 'Eliminar imagen',
            });
            if (!ok) return;
            const key = zone.dataset.imgKey;
            try {
                const prev = (await restRef().collection('imageData').doc(key).get()).data()?.src;
                await restRef().collection('imageData').doc(key).delete();
                await restRef().collection('config').doc('images').set({ [key]: firebase.firestore.FieldValue.delete() }, { merge: true });
                deleteOldSectionImage(prev, null);
            } catch (err) {
                console.error('No se pudo eliminar la imagen:', err);
                alert('No se pudo eliminar la imagen. Intentá de nuevo.');
                return;
            }
            const bg = zone.querySelector('.image-bg');
            if (bg) bg.style.backgroundImage = `url('${IMG_PLACEHOLDER}')`;
            zone.querySelectorAll('.img-removebg-btn, .img-delete-btn, .img-edit-btn').forEach(b => { b.hidden = true; });
            closeImageDock();
            if (overlay) overlay.textContent = zoneOverlayText(zone);
            applyImageFrame(zone);
        });

        zone.querySelector('.img-reset-btn')?.addEventListener('click', e => {
            e.stopPropagation();
            zone.querySelector('.pos-slider').value  = 0;
            zone.querySelector('.posy-slider').value = 0;
            zone.querySelector('.zoom-slider').value = 100;
            zone.dataset.posX = 50;
            zone.dataset.posY = 50;
            applyImageFrame(zone);
            saveFrame({ pos: 50, posY: 50, shiftX: 0, shiftY: 0, zoom: 100 });
        });

        initImageDrag(zone, () => saveFrame({
            shiftX: parseInt(zone.querySelector('.pos-slider').value),
            shiftY: -parseInt(zone.querySelector('.posy-slider').value),
        }));

        const widthSlider = zone.querySelector('.width-slider');
        if (widthSlider) {
            widthSlider.addEventListener('input', e => {
                e.stopPropagation();
                zone.closest('.menu-section')?.style.setProperty('--img-w', widthSlider.value + '%');
                updateResolutionWarning(zone);
            });
            widthSlider.addEventListener('change', async e => {
                e.stopPropagation();
                try {
                    await restRef().collection('config').doc('images').set(
                        { [`${zone.dataset.imgKey}_width`]: parseInt(widthSlider.value) }, { merge: true }
                    );
                } catch (err) { console.error('Error guardando ancho:', err); }
            });
        }

        const heightSlider = zone.querySelector('.height-slider');
        if (heightSlider) {
            heightSlider.addEventListener('input', e => {
                e.stopPropagation();
                // El alto se guarda "al ancho de referencia": el recuadro mantiene la proporción
                zone.style.aspectRatio = `${zone.dataset.refW || IMG_REF_WIDTH} / ${heightSlider.value}`;
                const bg = zone.querySelector('.image-bg');
                if (bg) { bg.style.top = '0'; bg.style.bottom = '0'; }
                updateResolutionWarning(zone); // el alto del recuadro también cambia el tamaño mostrado
            });
            heightSlider.addEventListener('change', async e => {
                e.stopPropagation();
                try {
                    await restRef().collection('config').doc('images').set(
                        { [`${zone.dataset.imgKey}_height`]: parseInt(heightSlider.value) }, { merge: true }
                    );
                } catch (err) { console.error('Error guardando tamaño:', err); }
            });
        }

        const flipBtn = zone.querySelector('.img-flip-btn');
        if (flipBtn) {
            flipBtn.addEventListener('click', async e => {
                e.stopPropagation();
                flipBtn.classList.toggle('active');
                const isFlipped = flipBtn.classList.contains('active');
                zone.querySelector('.image-bg')?.classList.toggle('img-flipped', isFlipped);
                applyImageFrame(zone); // conserva el desplazamiento vertical al voltear
                try {
                    await restRef().collection('config').doc('images').set(
                        { [`${zone.dataset.imgKey}_flipH`]: isFlipped }, { merge: true }
                    );
                } catch (err) { console.error('Error guardando flip:', err); }
            });
        }

    });
}

// ── Panel fijo para ajustar la imagen de una sección ──────────
let activeImageZone = null;

const zoneOverlayText = zone => (zone.querySelector('.img-delete-btn')?.hidden
    ? 'Clic o arrastrá una foto acá para subirla'
    : 'Clic para ajustar la imagen · arrastrala para encuadrar');

function refreshDockValues(zone) {
    zone.querySelectorAll('.img-dock .dock-row').forEach(row => {
        const val = row.querySelector('.dock-val'), inp = row.querySelector('input[type=range]');
        if (val && inp) val.textContent = inp.value + val.dataset.unit;
    });
}

// Centrado sobre la columna del menú (en celular ocupa el ancho de la pantalla, ver CSS)
function positionImageDock() {
    const dock = activeImageZone?.querySelector('.img-dock');
    const col  = document.querySelector('.admin-menu-editor');
    if (!dock || !col) return;
    const r = col.getBoundingClientRect();
    dock.style.setProperty('--dock-x', `${r.left + r.width / 2}px`);
    dock.style.setProperty('--dock-w', `${Math.min(720, r.width - 24)}px`);
}

function openImageDock(zone) {
    if (document.body.classList.contains('preview-mode')) return;
    if (activeImageZone && activeImageZone !== zone) closeImageDock();
    activeImageZone = zone;
    zone.classList.add('img-editing');
    zone.closest('.menu-section')?.classList.add('sec-img-editing');   // por encima de las otras secciones
    document.body.classList.add('img-dock-open');
    positionImageDock();
    refreshDockValues(zone);
    // Que la foto quede a la vista, arriba del panel
    requestAnimationFrame(() => {
        const r = zone.getBoundingClientRect();
        const dockH = zone.querySelector('.img-dock')?.offsetHeight || 0;
        const free = innerHeight - dockH - 24;
        const tb = document.querySelector('.admin-topbar');
        const top = (tb && getComputedStyle(tb).position !== 'static' ? tb.offsetHeight : 0) + 12;   // debajo de la barra superior
        if (r.bottom > free || r.top < top) window.scrollBy({ top: r.top - Math.max(top, top + (free - top - r.height) / 2), behavior: 'smooth' });
    });
}

const zoneIsActive = section => !!activeImageZone && section.contains(activeImageZone);

function closeImageDock() {
    if (!activeImageZone) return;
    activeImageZone.classList.remove('img-editing');
    activeImageZone.closest('.menu-section')?.classList.remove('sec-img-editing');
    activeImageZone = null;
    document.body.classList.remove('img-dock-open');
}

window.addEventListener('resize', positionImageDock);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && activeImageZone && !document.querySelector('.swal2-container')) closeImageDock(); });
// Tocar afuera de la foto y del panel lo cierra (no si es una ventana de confirmación)
document.addEventListener('pointerdown', e => {
    if (!activeImageZone || activeImageZone.contains(e.target) || e.target.closest('.swal2-container')) return;
    closeImageDock();
});

// ── Diseño de la sección: qué va en cada lado ─────────────────
// Modos guardados en config/images como imgN_mode (+ imgN_layout para el orden):
//   text-image  Texto | Imagen (layout normal) o Imagen | Texto (layout reversed)
//   text-text   Texto | Texto  → los productos se reparten en 2 columnas
//   image-wide  Imagen | Imagen → imagen a lo ancho, con los productos debajo
//   text-only   Solo texto: sin imagen, los productos a todo el ancho (las secciones importadas de un PDF)
// text-text e image-wide requieren el beneficio de plan "section_layouts".
const SECTION_MODES = ['text-image', 'text-text', 'image-wide', 'text-only'];

function layoutPickerHTML() {
    const side = (name, label) => `
        <div class="lp-side" data-side="${name}">
            <span class="lp-side-label">${label}</span>
            <div class="lp-opts">
                <button type="button" class="lp-opt" data-v="image">${licon('image', 18)}<span>Imagen</span></button>
                <button type="button" class="lp-opt" data-v="text">${licon('type', 18)}<span>Texto</span></button>
            </div>
        </div>`;
    return `
        <div class="layout-picker" hidden>
            <div class="lp-head">
                <span>Elegí qué va en cada lado</span>
                <button type="button" class="lp-close" aria-label="Cerrar">${licon('x', 14)}</button>
            </div>
            <div class="lp-sides">
                ${side('left', 'Izquierda')}
                <button type="button" class="lp-swap" title="Intercambiar lados">${licon('arrow-left-right', 16)}</button>
                ${side('right', 'Derecha')}
            </div>
            <button type="button" class="lp-textonly">${licon('align-left', 15)} Solo texto, sin imagen</button>
            <p class="lp-hint">Texto + Texto: los productos en dos columnas · Imagen + Imagen: solo la imagen a lo ancho, sin productos · Solo texto: los productos a todo el ancho, sin foto.</p>
            <p class="lp-lock" hidden>${licon('lock', 12)} Texto + Texto e Imagen a lo ancho no están incluidos en tu plan.</p>
        </div>`;
}

const canUseSectionLayouts = () => !!hasBenefit(window.userBenefits, 'section_layouts');

function sectionSides(section) {
    const mode = section.dataset.mode || 'text-image';
    if (mode === 'text-text')  return ['text', 'text'];
    if (mode === 'image-wide') return ['image', 'image'];
    return section.classList.contains('layout-reversed') ? ['image', 'text'] : ['text', 'image'];
}

function renderLayoutPicker(section) {
    const picker = section.querySelector('.layout-picker');
    const [l, r] = sectionSides(section);
    const textOnly = section.dataset.mode === 'text-only';
    picker.querySelectorAll('.lp-side').forEach(s => {
        const v = s.dataset.side === 'left' ? l : r;
        s.querySelectorAll('.lp-opt').forEach(b => b.classList.toggle('active', !textOnly && b.dataset.v === v));
    });
    picker.querySelector('.lp-textonly')?.classList.toggle('active', textOnly);
    picker.querySelector('.lp-lock').hidden = canUseSectionLayouts();
}

async function setSectionSides(section, [l, r], forced) {
    const mode = forced || (l === r ? (l === 'text' ? 'text-text' : 'image-wide') : 'text-image');
    if ((mode === 'text-text' || mode === 'image-wide') && !canUseSectionLayouts()) {
        const lock = section.querySelector('.lp-lock');
        lock.hidden = false;
        lock.classList.remove('pulse'); void lock.offsetWidth; lock.classList.add('pulse');
        return;
    }
    const prevMode = section.dataset.mode || 'text-image';

    // "Solo imagen" no tiene productos: si la sección tiene, se confirman y se eliminan
    if (mode === 'image-wide' && prevMode !== 'image-wide') {
        const items = [...section.querySelectorAll('.admin-item')];
        const names = items.map(i => i.querySelector('.input-product')?.value.trim()).filter(Boolean);
        if (names.length) {
            const lista = names.slice(0, 8).map(n => `<li>${esc(n)}</li>`).join('') + (names.length > 8 ? `<li>y ${names.length - 8} más…</li>` : '');
            const ok = await confirmModal({
                title: 'Convertir en sección solo imagen',
                html: `<p>Esta sección tiene <b>${names.length} producto${names.length === 1 ? '' : 's'}</b>. Al convertirla en solo imagen se van a <b>eliminar</b>:</p>
                       <ul class="cm-list">${lista}</ul>
                       <p class="cm-hint">Esta acción no se puede deshacer.</p>`,
                confirmText: 'Eliminar productos y continuar',
            });
            if (!ok) return;
            try {
                await deleteSectionProducts(section);
            } catch (err) {
                console.error('No se pudieron eliminar los productos:', err);
                alert('No se pudieron eliminar los productos. Intentá de nuevo.');
                return;
            }
        }
        items.forEach(i => i.remove());
    }
    // Al volver a un diseño con texto, cada categoría vacía arranca con un renglón para cargar
    if (prevMode === 'image-wide' && mode !== 'image-wide') {
        section.querySelectorAll('.admin-category').forEach(cat => {
            if (!cat.querySelector('.admin-item')) {
                cat.insertAdjacentHTML('beforeend', buildItemHTML({}));
                autosizeDescription(cat.lastElementChild.querySelector('.input-description'));
            }
        });
    }
    const reversed = mode === 'text-image' && l === 'image';
    if (zoneIsActive(section)) closeImageDock();
    section.classList.remove(...SECTION_MODES.map(m => `mode-${m}`));
    section.classList.add(`mode-${mode}`);
    section.classList.toggle('layout-reversed', reversed);
    section.dataset.mode = mode;

    // El recuadro de imagen cambia de referencia (columna 344 px o ancho completo 860 px)
    const zone = section.querySelector('.drop-zone');
    if (zone) {
        zone.dataset.refW = mode === 'image-wide' ? IMG_REF_WIDE : IMG_REF_WIDTH;
        zone.style.aspectRatio = `${zone.dataset.refW} / ${zone.querySelector('.height-slider')?.value || 300}`;
        updateResolutionWarning(zone);
    }
    renderLayoutPicker(section);
    restRef().collection('config').doc('images').set({
        [`${section.dataset.imgKey}_mode`]: mode,
        [`${section.dataset.imgKey}_layout`]: reversed ? 'reversed' : 'normal',
    }, { merge: true }).catch(err => console.error('Error guardando diseño de sección:', err));
}

// ── Orden de las secciones ────────────────────────────────────
// Intercambia la sección completa (texto, imagen, diseño y encuadre) con la de arriba o abajo.
function moveSection(section, dir) {
    const sibling = dir === 'up' ? section.previousElementSibling : section.nextElementSibling;
    if (!sibling?.matches('.menu-section[data-img-key]')) return;
    if (dir === 'up') sibling.before(section); else sibling.after(section);
    updateSectionMoveButtons();
    section.classList.remove('just-moved'); void section.offsetWidth; section.classList.add('just-moved');
    section.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    saveSections();
}

// Secciones tal como están en el editor (orden y títulos de cada una)
function currentSections() {
    const shown = [...document.querySelectorAll('#admin-menu-container .menu-section[data-img-key]')].map(s => {
        const sheet = +s.closest('.menu-sheet')?.dataset.sheet || 0;
        if (window.menuSheets[sheet]?.columns === 2) s.dataset.col = s.closest('.menu-col')?.dataset.col || '0';
        return {
            key:  s.dataset.imgKey,
            cats: [...s.querySelectorAll('.cat-block')].map(b => b.dataset.catKey),
            col:  s.dataset.col === '1' ? 1 : 0,
            sheet,
        };
    });
    // Las que no se muestran en el editor (plan sin secciones adicionales) conservan su lugar al final
    const hidden = (window.menuSections || []).filter(s => !shown.some(x => x.key === s.key));
    return [...shown, ...hidden];
}

// Guarda la estructura (secciones, orden y títulos). sectionOrder se mantiene por compatibilidad.
function saveSections(extra = {}) {
    if (isReadonly) return Promise.resolve();
    window.menuSections = currentSections();
    return restRef().collection('config').doc('images')
        .set({ sections: window.menuSections, sectionOrder: window.menuSections.map(s => s.key), ...extra }, { merge: true })
        .catch(err => console.error('Error guardando las secciones:', err));
}

// "+ Agregar nuevo título y sus productos" dentro de la misma sección
function addCategoryBlock(btn) {
    btn.insertAdjacentHTML('beforebegin', catBlockHTML(newCatKey(), '', []));
    const block = btn.previousElementSibling;
    autosizeDescription(block.querySelector('.input-description'));
    block.querySelector('.input-category-title').focus();
    saveSections();
}

// Quita un título con sus productos (la sección siempre conserva al menos uno)
async function removeCategoryBlock(block) {
    if (block.parentElement.querySelectorAll('.cat-block').length <= 1) return;
    const names = [...block.querySelectorAll('.input-product')].map(i => i.value.trim()).filter(Boolean);
    const title = block.querySelector('.input-category-title').value.trim();
    if (names.length) {
        const lista = names.slice(0, 8).map(n => `<li>${esc(n)}</li>`).join('') + (names.length > 8 ? `<li>y ${names.length - 8} más…</li>` : '');
        const ok = await confirmModal({
            title: title ? `Quitar «${esc(title)}»` : 'Quitar este título',
            html: `<p>Se van a <b>eliminar</b> el título y sus ${names.length} producto${names.length === 1 ? '' : 's'}:</p>
                   <ul class="cm-list">${lista}</ul>
                   <p class="cm-hint">Esta acción no se puede deshacer.</p>`,
            confirmText: 'Quitar título y productos',
        });
        if (!ok) return;
        try {
            const snap = await restRef().collection('productos').where('categoria', '==', block.dataset.catKey).get();
            await Promise.all(snap.docs.map(d => d.ref.delete()));
        } catch (err) {
            console.error('No se pudieron eliminar los productos:', err);
            alert('No se pudieron eliminar los productos. Intentá de nuevo.');
            return;
        }
    }
    block.remove();
    saveSections();
}

// Botón "+" del final: agrega una sección nueva con un título y un producto vacíos
async function addSection(btn) {
    if (isReadonly) return;
    const wrap = btn?.closest('.add-section-wrap') || document.querySelector('#admin-menu-container .add-section-wrap');
    const col = +wrap.closest('.menu-col')?.dataset.col || 0;
    if (!canAddSections()) {
        const lock = wrap.querySelector('.add-section-lock');
        lock.hidden = false;
        lock.classList.remove('pulse'); void lock.offsetWidth; lock.classList.add('pulse');
        return;
    }
    // Clave nueva que nunca se haya usado (tampoco por una sección eliminada)
    const used = [...(window.menuSections || []).map(s => s.key),
                  ...Object.keys(window.imageConfigLoaded || {}).map(k => (k.match(/^(img\d+)_/) || [])[1]).filter(Boolean)];
    const key = `img${Math.max(4, ...used.map(k => parseInt(k.slice(3)) || 0)) + 1}`;
    const layout = document.querySelectorAll('#admin-menu-container .menu-section[data-img-key]').length % 2 ? 'reversed' : 'normal';
    (window.imageConfigLoaded ||= {})[`${key}_layout`] = layout;

    wrap.insertAdjacentHTML('beforebegin', buildSectionHTML({ key, cats: [newCatKey()], col },
        { imageConfig: { [`${key}_layout`]: layout }, sectionImage: () => null, catTitles: {}, byCategory: {} }));
    const section = wrap.previousElementSibling;
    autosizeDescription(section.querySelector('.input-description'));
    initDropZones();
    updateSectionMoveButtons();
    section.classList.add('just-moved');
    section.scrollIntoView({ behavior: 'smooth', block: 'center' });
    section.querySelector('.input-category-title').focus({ preventScroll: true });
    saveSections({ [`${key}_layout`]: layout, [`${key}_mode`]: 'text-image' });
}

// Elimina la sección completa: productos, imagen y configuración
async function deleteSection(section) {
    const all = document.querySelectorAll('#admin-menu-container .menu-section[data-img-key]');
    if (all.length <= 1) { alert('El menú necesita al menos una sección.'); return; }
    const names = [...section.querySelectorAll('.input-product')].map(i => i.value.trim()).filter(Boolean);
    const lista = names.slice(0, 8).map(n => `<li>${esc(n)}</li>`).join('') + (names.length > 8 ? `<li>y ${names.length - 8} más…</li>` : '');
    const ok = await confirmModal({
        title: 'Eliminar la sección',
        html: `<p>Se va a <b>eliminar</b> la sección completa, con su imagen${names.length ? ` y ${names.length === 1 ? 'este producto' : `estos ${names.length} productos`}:` : '.'}</p>
               ${names.length ? `<ul class="cm-list">${lista}</ul>` : ''}
               <p class="cm-hint">Esta acción no se puede deshacer.</p>`,
        confirmText: 'Eliminar sección',
    });
    if (!ok) return;
    const key = section.dataset.imgKey;
    try {
        await deleteSectionProducts(section);
        await restRef().collection('imageData').doc(key).delete().catch(() => {});
    } catch (err) {
        console.error('No se pudo eliminar la sección:', err);
        alert('No se pudo eliminar la sección. Intentá de nuevo.');
        return;
    }
    section.remove();
    window.menuSections = (window.menuSections || []).filter(s => s.key !== key);
    updateSectionMoveButtons();
    // Borra también su encuadre/diseño guardado y la imagen vieja (si quedaba en config/images)
    const del = firebase.firestore.FieldValue.delete();
    const fields = { [key]: del };
    ['layout', 'height', 'flipH', 'pos', 'posY', 'shiftX', 'shiftY', 'zoom', 'mode', 'vAlign'].forEach(f => { fields[`${key}_${f}`] = del; });
    saveSections(fields);
}

// La primera no puede subir y la última no puede bajar
function updateSectionMoveButtons() {
    document.querySelectorAll('#admin-menu-container .menu-col').forEach(col => {
        const sections = [...col.querySelectorAll(':scope > .menu-section[data-img-key]')];
        sections.forEach((s, i) => {
            s.querySelector('.sec-move[data-dir="up"]').disabled   = i === 0;
            s.querySelector('.sec-move[data-dir="down"]').disabled = i === sections.length - 1;
        });
        col.classList.toggle('col-empty', !sections.length);
    });
}

// ── Arrastrar secciones ───────────────────────────────────────
// Manteniendo presionada una sección (o al instante desde la manija ⠿) se la agarra: se la puede subir, bajar
// o pasar a la otra columna. Mientras se arrastra, la sección se ve como una tarjeta chica que sigue al puntero
// y un hueco marca dónde va a quedar. Esc la deja donde estaba. Funciona con mouse y con el dedo.
const SEC_HOLD_MS = 450;

function initSectionDrag(container) {
    if (container.dataset.secDragReady) return;
    container.dataset.secDragReady = '1';
    let hold = null, drag = null;

    const cancelHold = () => {
        if (!hold) return;
        clearTimeout(hold.timer);
        hold.section.classList.remove('sec-holding');
        hold = null;
    };

    container.addEventListener('pointerdown', e => {
        if (isReadonly || drag || (e.pointerType === 'mouse' && e.button !== 0)) return;
        const section = e.target.closest('.menu-section[data-img-key]');
        if (!section || !container.contains(section)) return;
        const grip = e.target.closest('.sec-grip');
        // La foto se arrastra para encuadrarla; botones, selectores y el panel de la foto tienen su propio uso
        if (!grip && e.target.closest('.drop-zone, .layout-picker, .img-dock, button, select, a, input[type=range]')) return;
        hold = { section, x: e.clientX, y: e.clientY, id: e.pointerId, grip: !!grip };
        if (grip) { e.preventDefault(); return; }   // desde la manija arranca al mover, sin esperar
        section.classList.add('sec-holding');
        hold.timer = setTimeout(() => { const h = hold; hold = null; h.section.classList.remove('sec-holding'); startDrag(h, h.x, h.y); }, SEC_HOLD_MS);
    });

    document.addEventListener('pointermove', e => {
        if (hold && e.pointerId === hold.id) {
            const moved = Math.hypot(e.clientX - hold.x, e.clientY - hold.y);
            if (hold.grip && moved > 4) { const h = hold; hold = null; startDrag(h, e.clientX, e.clientY); }
            else if (!hold.grip && moved > 8) cancelHold();   // se movió antes de tiempo: era un clic, selección o desplazamiento
            return;
        }
        if (drag && e.pointerId === drag.id) { drag.x = e.clientX; drag.y = e.clientY; moveDrag(); }
    });
    const up = e => {
        if (hold && e.pointerId === hold.id) cancelHold();
        if (drag && e.pointerId === drag.id) endDrag(e.type === 'pointercancel');
    };
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
    // Con el dedo: mientras se arrastra, la pantalla no se desplaza (la mueve el autoscroll)
    document.addEventListener('touchmove', e => { if (drag) e.preventDefault(); }, { passive: false });
    // Mantener presionado en el celular no abre el menú del navegador
    container.addEventListener('contextmenu', e => { if (hold || drag) e.preventDefault(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && drag) { e.preventDefault(); endDrag(true); } });

    function startDrag(h, x, y) {
        const { section } = h;
        if (!section.isConnected) return;
        closeImageDock();
        document.activeElement?.blur?.();
        window.getSelection?.()?.removeAllRanges();
        const titles = [...section.querySelectorAll('.input-category-title')].map(i => i.value.trim()).filter(Boolean);
        const count = [...section.querySelectorAll('.input-product')].filter(i => i.value.trim()).length;
        const ghost = document.createElement('div');
        ghost.className = 'sec-ghost';
        ghost.innerHTML = `${licon('grip-vertical', 16)}<span><b>${esc(titles.join(' · ') || 'Sección sin título')}</b>
            <small>${count === 1 ? '1 producto' : `${count} productos`}</small></span>`;
        document.body.appendChild(ghost);
        const ph = document.createElement('div');
        ph.className = 'sec-placeholder';
        ph.innerHTML = `<span>${licon('move', 14)} Soltala acá</span>`;
        section.before(ph);
        section.classList.add('sec-dragging');
        document.body.classList.add('sec-drag-active');
        drag = { section, ghost, ph, id: h.id, x, y, raf: 0 };
        if (navigator.vibrate) try { navigator.vibrate(15); } catch { /* sin vibración */ }
        moveDrag();
        autoScroll();
    }

    function moveDrag() {
        if (!drag) return;
        const { x, y, ghost, ph } = drag;
        ghost.style.transform = `translate(${x + 14}px, ${y - 18}px)`;
        // Columna bajo el puntero (o la más cercana)
        const cols = [...container.querySelectorAll('.menu-col')];
        let col = cols[0], best = Infinity;
        cols.forEach(c => {
            const r = c.getBoundingClientRect();
            const d = (x < r.left ? r.left - x : x > r.right ? x - r.right : 0)
                + (y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0);   // con varias hojas, la que está a esa altura
            if (d < best) { best = d; col = c; }
        });
        if (!col) return;
        // Antes de la primera sección cuyo centro quede debajo del puntero
        const secs = [...col.querySelectorAll(':scope > .menu-section[data-img-key]:not(.sec-dragging)')];
        const before = secs.find(s => { const r = s.getBoundingClientRect(); return y < r.top + r.height / 2; });
        const anchor = before || col.querySelector(':scope > .add-section-wrap');
        if (anchor && ph.nextElementSibling !== anchor) anchor.before(ph);
    }

    // Cerca del borde de arriba o de abajo de la pantalla, la página se desplaza sola
    function autoScroll() {
        if (!drag) return;
        const edge = 80, { y } = drag;
        const tb = document.querySelector('.admin-topbar');
        const top = (tb && getComputedStyle(tb).position !== 'static' ? tb.offsetHeight : 0) + edge;
        let dy = 0;
        if (y < top) dy = -Math.ceil((top - y) / 4);
        else if (y > innerHeight - edge) dy = Math.ceil((y - (innerHeight - edge)) / 4);
        if (dy) { window.scrollBy(0, Math.max(-28, Math.min(28, dy))); moveDrag(); }
        drag.raf = requestAnimationFrame(autoScroll);
    }

    function endDrag(cancel) {
        const d = drag;
        drag = null;
        cancelAnimationFrame(d.raf);
        d.ghost.remove();
        document.body.classList.remove('sec-drag-active');
        d.section.classList.remove('sec-dragging');
        // La sección no se movió durante el arrastre (solo el hueco): si el hueco quedó pegado a ella, no cambió nada
        const changed = !cancel && d.ph.previousElementSibling !== d.section && d.ph.nextElementSibling !== d.section;
        if (changed) d.ph.replaceWith(d.section); else d.ph.remove();
        if (!changed) return;
        if (d.section.closest('.menu-cols.cols-2')) d.section.dataset.col = d.section.closest('.menu-col').dataset.col;
        updateSectionMoveButtons();
        d.section.classList.remove('just-moved'); void d.section.offsetWidth; d.section.classList.add('just-moved');
        saveSections();
    }
}

// Borra de Firestore los productos de las categorías de la sección
async function deleteSectionProducts(section) {
    const cats = [...section.querySelectorAll('.admin-category')].map(c => c.dataset.categoria).filter(Boolean);
    if (!cats.length) return;
    const snap = await restRef().collection('productos').where('categoria', 'in', cats).get();
    await Promise.all(snap.docs.map(d => d.ref.delete()));
}

// Cerrar el selector al hacer clic afuera
document.addEventListener('click', e => {
    if (e.target.closest('.layout-picker, .layout-picker-btn')) return;
    document.querySelectorAll('.layout-picker').forEach(p => { p.hidden = true; });
});

// ── Encuadre de imágenes de sección ───────────────────────────
// Modelo (igual en el editor y en el menú público):
// - posX / posY: punto de anclaje de la imagen dentro del recuadro (0–100). Es también
//   el centro desde el que se aplica el zoom. Valores viejos fuera de rango se acotan.
// - shiftX / shiftY: desplazamiento directo en % del ancho/alto del recuadro.
//   Funcionan con cualquier zoom y con PNG con bordes transparentes.
// - zoom: alto de la imagen en % del alto del recuadro (20 = achica, 300 = agranda).
// - img_height: alto del recuadro cuando mide IMG_REF_WIDTH px de ancho (el ancho de la
//   columna de imagen en el menú de escritorio). El recuadro mantiene esa PROPORCIÓN en
//   cualquier pantalla, así la imagen se ve igual en celular, solo más chica.
const IMG_REF_WIDTH = 344;
const IMG_REF_WIDE  = 860; // "Imagen a lo ancho": referencia = ancho completo del menú
const clamp01 = v => Math.max(0, Math.min(100, v));
// - img_width: ancho de la columna de imagen en % de la sección (Texto + Imagen). Al agrandarla,
//   el recuadro crece en ancho y alto (mantiene la proporción) y se acerca a los textos.
const IMG_W_MIN = 25, IMG_W_MAX = 70, IMG_W_DEFAULT = 40;
const imgWidth = (imageConfig, key) => {
    const v = imageConfig[`${key}_width`];
    return typeof v === 'number' ? Math.max(IMG_W_MIN, Math.min(IMG_W_MAX, v)) : IMG_W_DEFAULT;
};

function imageFrame(imageConfig, key) {
    const legacyY = { top: 0, center: 50, bottom: 100 }[imageConfig[`${key}_vAlign`]] ?? 50;
    const num = (field, def) => typeof imageConfig[`${key}_${field}`] === 'number' ? imageConfig[`${key}_${field}`] : def;
    return {
        posX: clamp01(num('pos', 50)), posY: clamp01(num('posY', legacyY)),
        zoom: num('zoom', 100), shiftX: num('shiftX', 0), shiftY: num('shiftY', 0),
    };
}

// translate primero y después el volteo: así "derecha" es siempre derecha en pantalla
const frameTransform = (sx, sy, flipped) => `translate(${sx}%, ${sy}%)${flipped ? ' scaleX(-1)' : ''}`;

function applyImageFrame(zone) {
    const bg = zone.querySelector('.image-bg');
    if (!bg) return;
    const sx = +(zone.querySelector('.pos-slider')?.value ?? 0);
    const sy = -(zone.querySelector('.posy-slider')?.value ?? 0);
    const z  = +(zone.querySelector('.zoom-slider')?.value ?? 100);
    bg.style.backgroundPosition = `${zone.dataset.posX ?? 50}% ${zone.dataset.posY ?? 50}%`;
    bg.style.backgroundSize = `auto ${z}%`;
    bg.style.transform = frameTransform(sx, sy, bg.classList.contains('img-flipped'));
    updateResolutionWarning(zone);
}

// Aviso si el zoom muestra la imagen más grande que su resolución real
function updateResolutionWarning(zone) {
    const warn = zone.querySelector('.img-res-warning');
    const bg = zone.querySelector('.image-bg');
    if (!warn || !bg) return;
    const url = (bg.style.backgroundImage.match(/^url\((["']?)(.*)\1\)$/) || [])[2];
    if (!url || url === IMG_PLACEHOLDER) { warn.hidden = true; return; }   // el dibujo de "sin imagen" no cuenta
    if (zone._natUrl !== url) {
        zone._natUrl = url; zone._natH = null;
        const img = new Image();
        img.onload = () => { if (zone._natUrl === url) { zone._natH = img.naturalHeight; updateResolutionWarning(zone); } };
        img.src = url;
        return;
    }
    if (!zone._natH) return;
    // alto mostrado (px de pantalla) vs. píxeles reales de la imagen; tolera un 15 %
    const shownH = zone.clientHeight * (+zone.querySelector('.zoom-slider').value / 100) * Math.min(window.devicePixelRatio || 1, 2);
    warn.hidden = shownH <= zone._natH * 1.15;
}

// Arrastrar la imagen para encuadrarla: los píxeles movidos se convierten en
// desplazamiento directo (% del recuadro), igual que los controles.
function initImageDrag(zone, onDone) {
    const bg = zone.querySelector('.image-bg');
    if (!bg || isReadonly) return; // en la vista previa del superadmin no se modifica nada
    let start = null;
    updateResolutionWarning(zone);

    zone.addEventListener('pointerdown', e => {
        if (e.button !== 0 || e.target.closest('.pos-controls')) return;
        start = {
            x: e.clientX, y: e.clientY, moved: false, id: e.pointerId,
            px: +zone.querySelector('.pos-slider').value,
            py: +zone.querySelector('.posy-slider').value,
        };
    });

    zone.addEventListener('pointermove', e => {
        if (!start || e.pointerId !== start.id) return;
        const dx = e.clientX - start.x, dy = e.clientY - start.y;
        if (!start.moved && Math.hypot(dx, dy) < 5) return; // todavía es un clic
        if (!start.moved) { start.moved = true; zone.setPointerCapture(e.pointerId); zone.classList.add('dragging-image'); }

        const W = zone.clientWidth, H = zone.clientHeight;
        const clamp = v => Math.max(-100, Math.min(100, Math.round(v)));
        zone.querySelector('.pos-slider').value  = clamp(start.px + dx * 100 / W);  // derecha = derecha
        zone.querySelector('.posy-slider').value = clamp(start.py - dy * 100 / H);  // el slider vertical: derecha = sube
        applyImageFrame(zone);
    });

    const end = e => {
        if (!start || e.pointerId !== start.id) return;
        if (start.moved) {
            zone._justDragged = true;              // evita que el clic abra el selector de archivo
            setTimeout(() => { zone._justDragged = false; }, 400);
            zone.classList.remove('dragging-image');
            onDone();
        }
        start = null;
    };
    zone.addEventListener('pointerup', end);
    zone.addEventListener('pointercancel', end);
}

async function uploadImage(file, imgKey, zone, overlaySpan, opts = {}) {
    const textoOriginal = overlaySpan.textContent;
    zone.classList.add('uploading');
    let fileToProcess = file;

    // 1. La imagen se sube tal cual; el fondo solo se quita con el botón "Quitar fondo" (opts.removeBg)
    const removeBg = !!opts.removeBg;
    if (removeBg) try {
        overlaySpan.textContent = 'Eliminando fondo…';
        const { removeBackground } = await import('https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.4.5/+esm');
        let blob      = await removeBackground(file, { debug: true });
        blob          = await cleanAlphaEdges(blob);
        fileToProcess = new File([blob], 'img.png', { type: 'image/png' });
    } catch (bgErr) {
        console.error('❌ Background removal error:', bgErr);
        overlaySpan.textContent = `Error: ${bgErr.message?.slice(0, 80) ?? 'ver consola'}`;
        await new Promise(r => setTimeout(r, 5000));
        // Sobre una imagen ya cargada no tiene sentido re-guardar la misma: se deja como estaba
        if (opts.removeBg) { overlaySpan.textContent = textoOriginal; zone.classList.remove('uploading'); return; }
    }

    // 2. Alta resolución (hasta 1600 px) en Firebase Storage, para poder agrandarla sin
    //    pixelar. WebP conserva la transparencia y pesa poco. Si Storage falla, se usa
    //    el método anterior (base64 chico dentro de Firestore).
    try {
        overlaySpan.textContent = 'Procesando…';
        const isPng = fileToProcess.type === 'image/png';
        let url = null, storageErr = null;
        try {
            url = await uploadSectionImage(fileToProcess, imgKey, isPng);
        } catch (stErr) {
            storageErr = stErr;
            console.warn('Storage falló, se guarda en baja resolución:', stErr);
        }
        if (!url) {
            url = await compressToBase64(fileToProcess, isPng ? 500 : 900, isPng ? 500 : 675,
                isPng ? 'image/png' : 'image/jpeg', 0.72);
        }

        // 3. Guardar la referencia en Firestore
        overlaySpan.textContent = 'Guardando…';
        // Cada imagen en su propio documento (sin el límite de 1 MB compartido); si quedaba una
        // versión vieja dentro de config/images se borra para liberar ese documento.
        const prev = (await restRef().collection('imageData').doc(imgKey).get()).data()?.src;
        await saveSectionImageData(imgKey, url);
        const imageBg = zone.querySelector('.image-bg');
        if (imageBg) imageBg.style.backgroundImage = `url('${url}')`;
        applyImageFrame(zone); // recalcula el aviso de resolución
        deleteOldSectionImage(prev, url);
        // ya hay una imagen propia: se le puede quitar el fondo o eliminarla
        zone.querySelectorAll('.img-removebg-btn, .img-delete-btn, .img-edit-btn').forEach(b => { b.hidden = false; });
        // Si no se pudo usar Storage, avisarlo (antes pasaba en silencio y no se sabía por qué)
        if (storageErr || window.storageUnavailable) {
            const why = storageErr ? (storageErr.code || storageErr.message || 'error') : 'Storage no respondió antes en esta sesión';
            const msg = `La imagen se guardó en calidad reducida porque no se pudo subir en alta calidad (${why}).`;
            if (window.Swal) Swal.fire({ toast: true, position: 'bottom-end', icon: 'warning', title: msg, timer: 9000, showConfirmButton: false });
            else alert(msg);
        }

    } catch (error) {
        console.error('Error al procesar imagen:', error);
        alert('Error al procesar la imagen. Intentá con un archivo más chico.');
    } finally {
        overlaySpan.textContent = zoneOverlayText(zone);
        zone.classList.remove('uploading');
    }
}

// ── Imágenes de sección en su propio documento ────────────────
// Antes las 4 imágenes iban juntas dentro de config/images (límite de 1 MB por documento:
// MALIK llegó a 1022 KB y no podía subir más). Ahora cada una va en imageData/{imgN}.
// Primero se escribe el documento nuevo y recién después se borra la copia vieja.
async function saveSectionImageData(imgKey, src) {
    await restRef().collection('imageData').doc(imgKey).set({ src, updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
    await restRef().collection('config').doc('images').set({ [imgKey]: firebase.firestore.FieldValue.delete() }, { merge: true });
}

// Migración automática al abrir el editor: mueve las imágenes viejas a su propio documento
// y, si eran PNG/JPEG, las convierte a WebP 90 % (solo si así pesan menos).
async function migrateLegacyImages(imageConfig, imageData) {
    for (const { imgKey } of SECCIONES_CONFIG) {
        const legacy = imageConfig[imgKey];
        if (!legacy) continue;
        try {
            if (imageData[imgKey]) {
                // ya migrada: solo falta liberar la copia vieja
                await restRef().collection('config').doc('images').set({ [imgKey]: firebase.firestore.FieldValue.delete() }, { merge: true });
                continue;
            }
            let src = legacy;
            if (/^data:image\/(png|jpeg)/.test(legacy)) {
                const blob  = await (await fetch(legacy)).blob();
                const isPng = blob.type === 'image/png';
                // mismas dimensiones (ya eran ≤ 500/900 px); calidad alta para no degradar
                const lighter = await compressToBase64(new File([blob], imgKey, { type: blob.type }),
                    isPng ? 500 : 900, isPng ? 500 : 675, isPng ? 'image/png' : 'image/jpeg', 1);
                if (lighter.length < legacy.length) src = lighter;
            }
            await saveSectionImageData(imgKey, src);
            console.info(`Imagen ${imgKey} migrada: ${Math.round(legacy.length * 0.75 / 1024)} KB → ${Math.round(src.length * 0.75 / 1024)} KB`);
        } catch (err) {
            console.warn(`No se pudo migrar la imagen ${imgKey} (queda donde estaba):`, err);
        }
    }
}

// Redimensiona (lado mayor ≤ 1600 px) y sube a Storage. Devuelve la URL pública.
// Nombre plano restaurants/{id}/section-{img}-{ts}.{ext} (coincide con storage.rules).
async function uploadSectionImage(file, imgKey, keepAlpha) {
    if (!storage || !restaurantId) return null;
    const MAX = 1600;
    const bitmap = await createImageBitmap(file);
    const ratio  = Math.min(1, MAX / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width  = Math.round(bitmap.width * ratio);
    canvas.height = Math.round(bitmap.height * ratio);
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    // El formato que menos pese: WebP (si el navegador lo genera) o PNG/JPEG
    const toBlob = (type, q) => new Promise(r => canvas.toBlob(r, type, q));
    const webp   = await toBlob('image/webp', WEBP_QUALITY);
    const legacy = keepAlpha ? await toBlob('image/png') : await toBlob('image/jpeg', WEBP_QUALITY);
    const blob   = webp?.type === 'image/webp' && webp.size < legacy.size ? webp : legacy;
    const ext = blob.type.split('/')[1].replace('jpeg', 'jpg');

    // Si Storage no responde (ej. el bucket no está activado), el SDK reintenta hasta 10 min
    // y la subida queda "Procesando…". Se corta a los 45 s y se usa el guardado alternativo;
    // tras un fallo no se reintenta Storage en esta sesión.
    if (window.storageUnavailable) return null;
    const ref  = storage.ref(`restaurants/${restaurantId}/section-${imgKey}-${Date.now()}.${ext}`);
    const task = ref.put(blob, { contentType: blob.type, cacheControl: 'public, max-age=31536000' });
    let timer;
    try {
        await Promise.race([
            task,
            new Promise((_, reject) => { timer = setTimeout(() => { try { task.cancel(); } catch {} reject(new Error('Storage no respondió a tiempo')); }, STORAGE_TIMEOUT_MS); }),
        ]);
    } catch (err) {
        window.storageUnavailable = true;
        throw err;
    } finally {
        clearTimeout(timer);
    }
    return ref.getDownloadURL();
}
const STORAGE_TIMEOUT_MS = 45000;   // fotos grandes desde un celular con poca señal

// Borra del Storage la imagen anterior de la sección (solo si era nuestra)
function deleteOldSectionImage(prevUrl, newUrl) {
    if (!storage || !prevUrl || prevUrl === newUrl || !/\/section-img\d/.test(decodeURIComponent(prevUrl))) return;
    try { storage.refFromURL(prevUrl).delete().catch(() => {}); } catch { /* URL ajena */ }
}

// Calidad WebP: 0.9 mantiene las imágenes reales de los menús por encima de ~40 dB PSNR
// (indistinguible a simple vista) y pesa 80–90 % menos que los PNG que se guardaban antes.
const WEBP_QUALITY = 0.9;

function compressToBase64(file, maxW, maxH, mimeType, quality) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = reject;
        reader.onload = e => {
            const img = new Image();
            img.onerror = reject;
            img.onload = () => {
                let { width, height } = img;
                if (width > maxW || height > maxH) {
                    const ratio = Math.min(maxW / width, maxH / height);
                    width  = Math.round(width  * ratio);
                    height = Math.round(height * ratio);
                }
                const canvas = document.createElement('canvas');
                canvas.width = width; canvas.height = height;
                const ctx = canvas.getContext('2d');
                if (mimeType === 'image/jpeg') {
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(0, 0, width, height);
                }
                ctx.imageSmoothingQuality = 'high';
                ctx.drawImage(img, 0, 0, width, height);
                // Se guarda en el formato que menos pese: WebP al 90 % (visualmente igual,
                // conserva la transparencia y pesa ~80 % menos que PNG) o el formato pedido.
                const legacy = canvas.toDataURL(mimeType, quality);
                const webp   = canvas.toDataURL('image/webp', WEBP_QUALITY);
                resolve(webp.startsWith('data:image/webp') && webp.length < legacy.length ? webp : legacy);
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    });
}

// ── Guardar en Firestore ──────────────────────────────────────

async function guardarMenu() {
    if (isReadonly) return;
    setSaveBtnState('saving');

    // Títulos agregados que quedaron vacíos (sin texto ni productos) se descartan,
    // salvo que sean el único de su sección
    document.querySelectorAll('#admin-menu-container .cat-block').forEach(block => {
        const empty = !block.querySelector('.input-category-title').value.trim()
            && ![...block.querySelectorAll('.input-product')].some(i => i.value.trim());
        if (empty && block.parentElement.querySelectorAll('.cat-block').length > 1) block.remove();
    });

    // Texto de cada título (así el menú público muestra exactamente lo que se ve en el editor)
    const titulos = {};
    document.querySelectorAll('#admin-menu-container .input-category-title').forEach(inp => {
        titulos[inp.dataset.catKey] = inp.value.trim();
    });

    const productosParaGuardar = [];
    document.querySelectorAll('.admin-category').forEach((catDiv, catIndex) => {
        const categoria = catDiv.dataset.categoria;
        catDiv.querySelectorAll('.admin-item').forEach((item, index) => {
            const nombre      = item.querySelector('.input-product').value.trim();
            const precioNum   = parseFloat(item.querySelector('.input-price').value);
            // Precio vacío (o inválido) = producto sin precio. Antes estos productos se descartaban.
            const precio      = !isNaN(precioNum) && precioNum >= 0 ? precioNum : null;
            const descripcion = item.querySelector('.input-description')?.value.trim() ?? '';
            const nota        = item.dataset.nota === '1';
            if (nombre) {
                productosParaGuardar.push({
                    nombre, precio: nota ? null : precio, categoria, descripcion,
                    ...(nota ? { nota: true } : {}), ...(nota && item.dataset.sub === '1' ? { sub: true } : {}),
                    orden: catIndex + 1,
                    ordenProducto: index
                });
            }
        });
    });

    // Productos sin precio: confirmar antes de publicarlos así
    // (si el menú entero se publica sin precios, no hace falta preguntar)
    const sinPrecio = productosParaGuardar.filter(p => p.precio === null && !p.nota);
    if (sinPrecio.length && !document.getElementById('cfg-hidePrices')?.checked) {
        const lista = sinPrecio.slice(0, 8).map(p => `<li>${esc(p.nombre)}</li>`).join('')
            + (sinPrecio.length > 8 ? `<li>y ${sinPrecio.length - 8} más…</li>` : '');
        const ok = await confirmModal({
            title: sinPrecio.length === 1 ? '1 producto sin precio' : `${sinPrecio.length} productos sin precio`,
            html: `<p>Estos productos se van a publicar <b>sin precio</b> en el menú:</p>
                   <ul class="cm-list">${lista}</ul>
                   <p class="cm-hint">Si fue un olvido, cancelá y completá el precio.</p>`,
            confirmText: 'Publicar sin precio',
        });
        if (!ok) { setSaveBtnState('idle'); return; }
    }

    const imageConfigActual = {};
    document.querySelectorAll('.drop-zone[data-img-key]').forEach(zone => {
        const key = zone.dataset.imgKey;
        if (!key) return;
        const posSlider    = zone.querySelector('.pos-slider');
        const posYSlider   = zone.querySelector('.posy-slider');
        const zoomSlider   = zone.querySelector('.zoom-slider');
        const heightSlider = zone.querySelector('.height-slider');
        const flipBtn      = zone.querySelector('.img-flip-btn');
        if (posSlider)    imageConfigActual[`${key}_shiftX`] = parseInt(posSlider.value);
        if (posYSlider)   imageConfigActual[`${key}_shiftY`] = -parseInt(posYSlider.value);
        if (zone.dataset.posX !== undefined) imageConfigActual[`${key}_pos`]  = parseInt(zone.dataset.posX);
        if (zone.dataset.posY !== undefined) imageConfigActual[`${key}_posY`] = parseInt(zone.dataset.posY);
        if (zoomSlider)   imageConfigActual[`${key}_zoom`]   = parseInt(zoomSlider.value);
        if (heightSlider) imageConfigActual[`${key}_height`] = parseInt(heightSlider.value);
        const widthSlider = zone.querySelector('.width-slider');
        if (widthSlider)  imageConfigActual[`${key}_width`]  = parseInt(widthSlider.value);
        if (flipBtn)      imageConfigActual[`${key}_flipH`]  = flipBtn.classList.contains('active');
    });
    document.querySelectorAll('.menu-section[data-img-key]').forEach(section => {
        const key = section.dataset.imgKey;
        imageConfigActual[`${key}_layout`] = section.classList.contains('layout-reversed') ? 'reversed' : 'normal';
        imageConfigActual[`${key}_mode`]   = section.dataset.mode || 'text-image';
    });
    if (document.querySelector('#admin-menu-container .menu-section[data-img-key]')) {
        window.menuSections = currentSections();
        imageConfigActual.sections     = window.menuSections;
        imageConfigActual.sectionOrder = window.menuSections.map(s => s.key);
        Object.assign(imageConfigActual, sheetFields());
    }
    // Productos de secciones que este plan no muestra en el editor: se conservan tal cual
    const shownKeys  = [...document.querySelectorAll('#admin-menu-container .menu-section[data-img-key]')].map(s => s.dataset.imgKey);
    const hiddenCats = (window.menuSections || []).filter(s => !shownKeys.includes(s.key)).flatMap(s => s.cats);

    try {
        const ref = restRef();
        const snap = await ref.collection('productos').get();
        await Promise.all(snap.docs.filter(doc => !hiddenCats.includes(doc.data().categoria)).map(doc => doc.ref.delete()));
        await Promise.all(productosParaGuardar.map(p => ref.collection('productos').add(p)));
        if (Object.keys(imageConfigActual).length > 0) {
            await ref.collection('config').doc('images').set(imageConfigActual, { merge: true });
        }
        if (Object.keys(titulos).length) {
            await ref.collection('config').doc('categoryTitles').set(titulos, { merge: true });
        }
        // Guardar pie del menú
        await ref.collection('config').doc('footer').set({
            notice:  document.getElementById('cfg-footerNotice')?.value.trim()  || '',
            noticeStyle: footerNoticeStyle,
            address: document.getElementById('cfg-footerAddress')?.value.trim() || '',
            socials: footerSocials.map(s => ({ network: s.network, url: socialUrl(s.network, s.url), color: s.color || SOCIAL_NETS[s.network]?.color || '#c8b89a' }))
        });
        setSaveBtnState('saved');
        document.dispatchEvent(new Event('menusaved'));
    } catch (error) {
        console.error('Error al guardar:', error);
        setSaveBtnState('error');
    }
}

// ── Formato del aviso al pie: negrita, tamaño, color y fondo (se guarda al instante) ──
// Mismo cálculo que noticeInlineStyle() en Js/menu-viewers.js (menú público)
function noticeInlineStyle(st) {
    st = st || {};
    const SIZES = { sm: '.7rem', md: '.9rem', lg: '1.1rem', xl: '1.4rem' };
    const hex = v => (/^#[0-9a-f]{6}$/i.test(v || '') ? v : '');
    const out = [`font-size:${SIZES[st.size] || SIZES.sm}`];
    if (st.bold) out.push('font-weight:700');
    if (hex(st.color)) out.push(`color:${hex(st.color)}`, 'opacity:1');
    if (hex(st.bg)) out.push(`background:${hex(st.bg)}`, 'opacity:1', 'display:inline-block', 'padding:.45em 1em', 'border-radius:10px');
    return out.join(';');
}

function renderNoticePreview() {
    const p = document.getElementById('noticePreview');
    if (!p) return;
    const text = document.getElementById('cfg-footerNotice')?.value.trim();
    p.textContent = text || 'Escribí un aviso para verlo acá';
    p.classList.toggle('is-empty', !text);
    p.setAttribute('style', noticeInlineStyle(footerNoticeStyle));
}

let noticeSaveTimer = null;
function saveNoticeStyle() {
    clearTimeout(noticeSaveTimer);
    noticeSaveTimer = setTimeout(() => {
        if (isReadonly) return;
        restRef().collection('config').doc('footer').set({ noticeStyle: footerNoticeStyle }, { merge: true })
            .catch(err => console.error('Error guardando el formato del aviso:', err));
    }, 300);
}

function syncNoticeStyleControls() {
    const st = footerNoticeStyle;
    document.getElementById('cfg-noticeBold')?.setAttribute('aria-pressed', String(!!st.bold));
    document.querySelectorAll('#cfg-noticeSize .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.value === (st.size || 'sm')));
    const color = document.getElementById('cfg-noticeColor'), bg = document.getElementById('cfg-noticeBg');
    const textColor = getComputedStyle(document.documentElement).getPropertyValue('--text-color').trim();
    if (color) { color.value = st.color || (/^#[0-9a-f]{6}$/i.test(textColor) ? textColor : '#c8b89a'); color.classList.toggle('is-auto', !st.color); }
    if (bg)    { bg.value = st.bg || '#c8b89a'; bg.classList.toggle('is-auto', !st.bg); }
    document.getElementById('cfg-noticeColorClear').hidden = !st.color;
    document.getElementById('cfg-noticeBgClear').hidden = !st.bg;
    renderNoticePreview();
}

let noticeControlsReady = false;
function initNoticeStyleControls() {
    syncNoticeStyleControls();
    if (noticeControlsReady) return;
    noticeControlsReady = true;
    const set = (patch, save = true) => {
        footerNoticeStyle = { ...footerNoticeStyle, ...patch };
        Object.keys(footerNoticeStyle).forEach(k => { if (footerNoticeStyle[k] === '' || footerNoticeStyle[k] == null) delete footerNoticeStyle[k]; });
        syncNoticeStyleControls();
        if (save) saveNoticeStyle();
    };
    document.getElementById('cfg-footerNotice')?.addEventListener('input', renderNoticePreview);
    document.getElementById('cfg-noticeBold')?.addEventListener('click', () => set({ bold: !footerNoticeStyle.bold }));
    document.querySelectorAll('#cfg-noticeSize .seg-btn').forEach(b => b.addEventListener('click', () => set({ size: b.dataset.value })));
    const color = document.getElementById('cfg-noticeColor'), bg = document.getElementById('cfg-noticeBg');
    color?.addEventListener('input', () => set({ color: color.value }, false));
    color?.addEventListener('change', () => set({ color: color.value }));
    bg?.addEventListener('input', () => set({ bg: bg.value }, false));
    bg?.addEventListener('change', () => set({ bg: bg.value }));
    document.getElementById('cfg-noticeColorClear')?.addEventListener('click', () => set({ color: '' }));
    document.getElementById('cfg-noticeBgClear')?.addEventListener('click', () => set({ bg: '' }));
}

// Estados del botón Guardar (reemplaza los alert() del navegador)
let saveBtnTimer = null;
function setSaveBtnState(state) {
    const btn = document.getElementById('saveMenuBtn');
    if (!btn) return;
    const STATES = {
        idle:   { icon: 'save',           text: 'Guardar menú' },
        saving: { icon: 'loader-2',       text: 'Guardando…' },
        saved:  { icon: 'check',          text: '¡Guardado!' },
        error:  { icon: 'alert-triangle', text: 'No se pudo guardar' },
    };
    const st = STATES[state] || STATES.idle;
    clearTimeout(saveBtnTimer);
    btn.className = state === 'idle' ? '' : `is-${state}`;
    btn.disabled = state === 'saving';
    btn.innerHTML = `${licon(st.icon, 17)}<span>${st.text}</span>`;
    if (state === 'saved' || state === 'error') saveBtnTimer = setTimeout(() => setSaveBtnState('idle'), state === 'saved' ? 2200 : 4000);
}

// ── Estilos del menú ──────────────────────────────────────────

// Devuelve true si el archivo PNG/WebP ya tiene píxeles transparentes
function checkTransparency(file) {
    if (!file.type.includes('png') && !file.type.includes('webp')) return Promise.resolve(false);
    return new Promise(resolve => {
        const reader = new FileReader();
        reader.onerror = () => resolve(false);
        reader.onload = e => {
            const img = new Image();
            img.onerror = () => resolve(false);
            img.onload = () => {
                const S = 150;
                const c = document.createElement('canvas');
                c.width = S; c.height = S;
                const ctx = c.getContext('2d');
                ctx.drawImage(img, 0, 0, S, S);
                const d = ctx.getImageData(0, 0, S, S).data;
                for (let i = 3; i < d.length; i += 4) {
                    if (d[i] < 240) { resolve(true); return; }
                }
                resolve(false);
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    });
}

// Elimina halos y semitransparencias residuales del algoritmo de remoción
function cleanAlphaEdges(blob) {
    const url = URL.createObjectURL(blob);
    return new Promise(resolve => {
        const img = new Image();
        img.onerror = () => { URL.revokeObjectURL(url); resolve(blob); };
        img.onload = () => {
            URL.revokeObjectURL(url);
            const c = document.createElement('canvas');
            c.width = img.width; c.height = img.height;
            const ctx = c.getContext('2d');
            ctx.drawImage(img, 0, 0);
            const id = ctx.getImageData(0, 0, c.width, c.height);
            const d  = id.data;
            for (let i = 3; i < d.length; i += 4) {
                if (d[i] < 25)       d[i] = 0;    // elimina halo invisible
                else if (d[i] > 230) d[i] = 255;  // solidifica bordes opacos
            }
            ctx.putImageData(id, 0, 0);
            c.toBlob(b => resolve(b ?? blob), 'image/png');
        };
        img.src = url;
    });
}

function hexToRgb(hex) {
    const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return m ? { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) } : null;
}

function contrastColor(hex) {
    const rgb = hexToRgb(hex);
    if (!rgb) return '#c8b89a';
    const lin = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    const L = 0.2126 * lin(rgb.r) + 0.7152 * lin(rgb.g) + 0.0722 * lin(rgb.b);
    return L > 0.179 ? '#3a2e22' : '#c8b89a';
}

// ── Vista previa del fondo del menú en el editor ──────────────
// Misma estructura que applyMenuBackground() de menu-viewers.js: así se ve igual antes de publicar.
const editorMenuBg = { image: '', blur: 0, color: '#000000', opacity: 0, posX: 50, posY: 50, zoom: 100 };
// Encuadre de la imagen de fondo del menú (igual que menuBgFrameCss en menu-viewers.js):
// menuBgPosX / menuBgPosY = background-position (0–100), menuBgZoom = 50–300 % sobre "cover" (escala desde ese punto)
function menuBgFrameCss(posX, posY, zoom) {
    const x = Math.max(0, Math.min(100, +posX || 0)), y = Math.max(0, Math.min(100, +posY || 0));
    const z = Math.max(50, Math.min(300, +zoom || 100)) / 100;
    return { backgroundPosition: `${x}% ${y}%`, transformOrigin: `${x}% ${y}%`, transform: z === 1 ? '' : `scale(${z})` };
}
function applyEditorMenuBg() {
    const host = document.querySelector('.admin-menu-editor');
    if (!host) return;
    let wrap = host.querySelector(':scope > .menu-bg-wrap');
    if (!editorMenuBg.image) {
        wrap?.remove();
        document.documentElement.classList.remove('has-menu-bg');
        return;
    }
    if (!wrap) {
        wrap = document.createElement('div');
        wrap.className = 'menu-bg-wrap';
        wrap.innerHTML = '<div class="menu-bg-img"></div><div class="menu-bg-overlay"></div>';
        host.prepend(wrap);
    }
    const img = wrap.querySelector('.menu-bg-img'), ovl = wrap.querySelector('.menu-bg-overlay');
    img.style.backgroundImage = `url('${editorMenuBg.image}')`;
    img.style.filter          = `blur(${editorMenuBg.blur}px)`;
    Object.assign(img.style, menuBgFrameCss(editorMenuBg.posX, editorMenuBg.posY, editorMenuBg.zoom));
    ovl.style.backgroundColor = editorMenuBg.color || 'transparent';
    ovl.style.opacity         = editorMenuBg.opacity / 100;
    document.documentElement.classList.add('has-menu-bg');
}

function applyStyles(cfg) {
    const r = document.documentElement;
    // Fuentes con nombre viejo (ej. Cormorant Garant) → nombre actual en Google Fonts
    if (typeof normalizeFontCss === 'function') { cfg = { ...cfg, fontFamily: cfg.fontFamily && normalizeFontCss(cfg.fontFamily), titleFontFamily: cfg.titleFontFamily && normalizeFontCss(cfg.titleFontFamily) }; }
    if (cfg.fontFamily)      r.style.setProperty('--main-font-family',  cfg.fontFamily);
    if (cfg.titleFontFamily) r.style.setProperty('--title-font-family', cfg.titleFontFamily);
    if (cfg.titleColor)      r.style.setProperty('--title-color',       cfg.titleColor);
    if (cfg.textColor)       r.style.setProperty('--text-color',        cfg.textColor);
    if (cfg.bgPage)          document.body.style.backgroundColor = cfg.bgPage;
    applyEditorPageBg(cfg.pageBgImage || '');
    if (cfg.bgMenu)          r.style.setProperty('--primary-color',     cfg.bgMenu);
    if (cfg.fontSize)        r.style.setProperty('--base-font-size',    cfg.fontSize + 'px');
    if (cfg.titleFontSize)   r.style.setProperty('--title-font-size',   cfg.titleFontSize + 'px');
    if (cfg.logoSize)        r.style.setProperty('--logo-size',         cfg.logoSize + 'px');
    if (cfg.logoOpacity != null) r.style.setProperty('--logo-opacity',  (cfg.logoOpacity / 100).toString());
    r.style.setProperty('--logo-pos', `${Math.max(0, Math.min(100, cfg.logoPosX ?? 50))}%`);
    r.style.setProperty('--title-font-weight', cfg.titleBold === false ? '400' : '700');
    r.style.setProperty('--title-font-style',  cfg.titleItalic ? 'italic' : 'normal');
    // Alineación de títulos y productos (styles.titleAlign / itemAlign: left | center | right) → html[data-*-align]
    applyTextAlign(cfg);
    // Vista previa del fondo del menú (imagen + desenfoque + capa de color), igual que el menú público
    Object.assign(editorMenuBg, {
        image: cfg.menuBgImage || '', blur: cfg.menuBgBlur || 0,
        color: cfg.menuBgOverlayColor || '#000000', opacity: cfg.menuBgOverlayOpacity || 0,
        posX: cfg.menuBgPosX ?? 50, posY: cfg.menuBgPosY ?? 50, zoom: cfg.menuBgZoom ?? 100,
    });
    syncMenuBgFrameControls();
    applyEditorMenuBg();
    const logoPreview    = document.getElementById('logoPreview');
    const logoRemove     = document.getElementById('logoRemoveBtn');
    const logoRemoveBgNow = document.getElementById('logoRemoveBgNowBtn');
    if (cfg.logoBase64) {
        if (logoPreview)    { logoPreview.src = cfg.logoBase64; logoPreview.style.display = 'block'; }
        if (logoRemove)     logoRemove.style.display     = 'block';
        if (logoRemoveBgNow) logoRemoveBgNow.style.display = 'block';
    }

    // Fondos de imagen (menuBg / pageBg)
    ['menuBg', 'pageBg'].forEach(key => {
        const field = key === 'menuBg' ? 'menuBgImage' : 'pageBgImage';
        if (cfg[field]) {
            const thumb  = document.getElementById(`${key}Thumb`);
            const remove = document.getElementById(`${key}Remove`);
            const extras = document.getElementById(`${key}Extras`);
            if (thumb)  thumb.style.backgroundImage = `url('${cfg[field]}')`;
            if (remove) remove.style.display = '';
            if (extras) extras.style.display = '';
        }
    });
    // Valores de blur y overlay del menuBg
    const blurSlider = document.getElementById('menuBgBlur');
    const blurVal    = document.getElementById('menuBgBlurVal');
    if (blurSlider && cfg.menuBgBlur != null) {
        blurSlider.value = cfg.menuBgBlur;
        if (blurVal) blurVal.textContent = `${cfg.menuBgBlur}px`;
    }
    const ovlColor   = document.getElementById('menuBgOverlayColor');
    const ovlOpacity = document.getElementById('menuBgOverlayOpacity');
    const ovlVal     = document.getElementById('menuBgOverlayVal');
    if (ovlColor   && cfg.menuBgOverlayColor)   ovlColor.value   = cfg.menuBgOverlayColor;
    if (ovlOpacity && cfg.menuBgOverlayOpacity != null) {
        ovlOpacity.value = cfg.menuBgOverlayOpacity;
        if (ovlVal) ovlVal.textContent = `${cfg.menuBgOverlayOpacity}%`;
    }
}

const logoPosLabel = v => (v <= 3 ? 'Izquierda' : v >= 97 ? 'Derecha' : Math.abs(v - 50) <= 2 ? 'Centro' : `${Math.round(v)}%`);

// Controles del encuadre del fondo del menú. Horizontal: «Derecha» mueve la foto a la derecha (= posición 0 %).
// Vertical: «Subir» muestra más de abajo (= posición 100 %).
function syncMenuBgFrameControls() {
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
    set('menuBgZoom', editorMenuBg.zoom);
    set('menuBgPosX', 100 - editorMenuBg.posX);
    set('menuBgPosY', editorMenuBg.posY);
    const zv = document.getElementById('menuBgZoomVal');
    if (zv) zv.textContent = `${editorMenuBg.zoom}%`;
    const thumb = document.getElementById('menuBgThumb');
    if (thumb) Object.assign(thumb.style, { backgroundPosition: `${editorMenuBg.posX}% ${editorMenuBg.posY}%`, backgroundSize: editorMenuBg.zoom === 100 ? '' : `${Math.max(100, editorMenuBg.zoom)}% auto` });
}

// ── Hojas y columnas: controles de la barra lateral ───────────
// Los recuadros (.col-style) son de la hoja elegida: data-sheet-style = la hoja, data-col = cada columna
function syncColumnControls() {
    const sheets = window.menuSheets, many = sheets.length > 1, sheet = currentSheet();
    const tabs = document.getElementById('sheetTabs');
    if (!tabs) return;
    tabs.innerHTML = many ? sheets.map((s, i) => `<button type="button" class="sheet-tab${i === window.activeSheet ? ' active' : ''}" data-i="${i}">
        <i style="background:${s.bg || 'var(--primary-color)'}"></i>Hoja ${i + 1}</button>`).join('') : '';
    document.getElementById('sheetAdd').hidden = sheets.length >= MAX_SHEETS;
    document.getElementById('sheetBox').hidden = !many;
    const setText = (id, v) => { const el = document.getElementById(id); if (el !== document.activeElement) el.value = v; };
    setText('sheetTitle', sheet.title); setText('sheetNote', sheet.note);
    document.querySelectorAll('#columnsCtrl .seg-btn').forEach(b => b.classList.toggle('active', +b.dataset.value === sheet.columns));
    document.getElementById('columnsLabel').textContent = many ? `La hoja ${window.activeSheet + 1} va en` : 'El menú va en';
    document.getElementById('colStyleBox').hidden = sheet.columns !== 2;
    document.querySelectorAll('[data-group="columns"] .col-style').forEach(sec => {
        const st = sec.hasAttribute('data-sheet-style') ? sheet : (sheet.colStyle[+sec.dataset.col] || {});
        sec.querySelectorAll('input[type=checkbox][data-k]').forEach(cb => {
            const k = cb.dataset.k;
            cb.checked = k === 'arch' ? !!st.arch : !!isHex(st[k]);
            const color = sec.querySelector(`input[type=color][data-k="${k}"]`);
            if (color) { if (cb.checked) color.value = st[k]; color.disabled = !cb.checked; }
        });
    });
    const sum = document.getElementById('sbSumColumns');
    if (sum) sum.textContent = `${many ? `${sheets.length} hojas · ` : ''}${sheet.columns === 2 ? '2 columnas' : '1 columna'}`;
}

// Desde la etiqueta «Hoja N» del menú: la elige y muestra sus controles (en pantallas angostas abre el panel Diseño)
function openSheetControls(i) {
    selectSheet(i);
    const openBtn = document.getElementById('sbOpenBtn');
    if (openBtn?.offsetParent) openBtn.click();
    const group = document.querySelector('.sb-group[data-group="columns"]');
    if (!group) return;
    group.open = true;
    setTimeout(() => group.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
}

let colStyleSaveTimer = null;
function initColumnControls() {
    const group = document.querySelector('.sb-group[data-group="columns"]');
    if (!group) return;
    document.querySelectorAll('#columnsCtrl .seg-btn').forEach(btn => btn.addEventListener('click', () => {
        if (isReadonly) return;
        const n = +btn.dataset.value;
        if (n === currentSheet().columns) return;
        setColumns(n);
        syncColumnControls();
    }));
    document.getElementById('sheetTabs').addEventListener('click', e => {
        const t = e.target.closest('.sheet-tab');
        if (t) selectSheet(+t.dataset.i, { scroll: true });
    });
    document.getElementById('sheetAdd').addEventListener('click', addSheet);
    document.getElementById('sheetRemove').addEventListener('click', removeSheet);

    const onChange = (e, save) => {
        const sheet = currentSheet(), sec = e.target.closest('.col-style');
        if (e.target.id === 'sheetTitle') sheet.title = e.target.value.trim();
        else if (e.target.id === 'sheetNote') sheet.note = e.target.value.trim();
        else if (sec) {
            const st = sec.hasAttribute('data-sheet-style') ? sheet : (sheet.colStyle[+sec.dataset.col] ||= {});
            sec.querySelectorAll('input[type=checkbox][data-k]').forEach(cb => {
                const k = cb.dataset.k;
                const color = sec.querySelector(`input[type=color][data-k="${k}"]`);
                if (color) color.disabled = !cb.checked;
                st[k] = k === 'arch' ? cb.checked : cb.checked ? color.value : '';
            });
        } else return;
        applyColumnStyles();
        if (!save || isReadonly) return;
        syncColumnControls();
        clearTimeout(colStyleSaveTimer);
        colStyleSaveTimer = setTimeout(() => restRef().collection('config').doc('images')
            .set(sheetFields(), { merge: true })
            .catch(err => console.error('Error guardando las hojas:', err)), 250);
    };
    group.addEventListener('input', e => onChange(e, false));
    group.addEventListener('change', e => onChange(e, true));
}

// ── Barra lateral del editor: grupos plegables con resumen y panel en pantallas angostas ──
const SB_OPEN_KEY = 'editor_sidebar_open';
function renderSidebarSummaries() {
    const $ = id => document.getElementById(id);
    const set = (id, html) => { const el = $(id); if (el) el.innerHTML = html; };
    const optText = sel => sel?.selectedOptions?.[0]?.textContent?.replace(/\s*✦\s*/g, '').trim() || '';
    const mode = $('headerModeCtrl')?.querySelector('.seg-btn.active')?.dataset.value || 'text';
    const hasLogo = $('logoPreview')?.style.display !== 'none' && !!$('logoPreview')?.getAttribute('src');
    set('sbSumHeader', mode === 'logo'
        ? (hasLogo ? 'Tu logo' : 'Tu logo · <span class="sb-warn">todavía no lo subiste</span>')
        : `Título: ${esc($('cfg-restName')?.value || '')}`);
    const titleFont = $('cfg-titleFontFamily')?.value ? optText($('cfg-titleFontFamily')) : optText($('cfg-fontFamily'));
    set('sbSumFonts', `${esc(titleFont)} · ${esc(optText($('cfg-fontFamily')))} · ${$('cfg-titleFontSize')?.value || 20}/${$('cfg-fontSize')?.value || 14} px`);
    const dot = id => `<i class="sb-dot" style="background:${esc($(id)?.value || '#000')}"></i>`;
    const imgs = ['menuBgThumb', 'pageBgThumb'].filter(id => ($(id)?.style.backgroundImage || 'none') !== 'none').length;
    set('sbSumColors', `${dot('cfg-titleColor')}${dot('cfg-textColor')}${dot('cfg-bgMenu')}${dot('cfg-bgPage')}${imgs ? ` · ${imgs === 1 ? '1 imagen' : '2 imágenes'} de fondo` : ''}`);
    const langs = ['ES', ...[...document.querySelectorAll('.cfg-menuLang:checked')].map(b => b.value.toUpperCase())];
    set('sbSumOptions', `${$('cfg-hidePrices')?.checked ? 'Sin precios' : 'Con precios'} · ${langs.join(', ')}`);
    const nets = (typeof footerSocials !== 'undefined' ? footerSocials : []).length;
    set('sbSumFooter', [$('cfg-footerAddress')?.value ? 'Dirección' : '', nets ? `${nets} ${nets === 1 ? 'red' : 'redes'}` : '',
        $('cfg-showDisclaimer')?.checked ? 'Cartel de la carta' : ''].filter(Boolean).join(' · ') || 'Sin datos');
}

function initSidebarUX() {
    // La barra lateral queda fija debajo de la barra superior (su alto cambia si se parte en dos líneas)
    const topbar = document.querySelector('.admin-topbar');
    const setTopbarH = () => document.documentElement.style.setProperty('--topbar-h', (topbar?.offsetHeight || 0) + 'px');
    setTopbarH();
    window.addEventListener('resize', setTopbarH);
    const aside = document.getElementById('adminSidebar');
    if (!aside || aside.dataset.uxReady) return;
    aside.dataset.uxReady = '1';

    // Qué grupos quedaron abiertos (la primera vez: Encabezado)
    let open;
    try { open = JSON.parse(localStorage.getItem(SB_OPEN_KEY)); } catch { open = null; }
    if (!Array.isArray(open)) open = ['header'];
    aside.querySelectorAll('.sb-group').forEach(g => {
        g.open = open.includes(g.dataset.group);
        g.addEventListener('toggle', () => {
            const now = [...aside.querySelectorAll('.sb-group[open]')].map(x => x.dataset.group);
            try { localStorage.setItem(SB_OPEN_KEY, JSON.stringify(now)); } catch { /* modo privado */ }
        });
    });

    // Título del menú = nombre del restaurante (también se ve en el panel)
    const nameInp = document.getElementById('cfg-restName');
    nameInp?.addEventListener('input', () => {
        const v = nameInp.value.trim();
        document.getElementById('adminRestName').textContent = v;
        document.getElementById('topbarRestName').textContent = v;
    });
    nameInp?.addEventListener('change', async () => {
        const v = nameInp.value.trim();
        if (!v) { nameInp.value = document.getElementById('topbarRestName').textContent || ''; return; }
        if (isReadonly) return;
        try { await restRef().update({ nombre: v }); }
        catch (err) { console.error('No se pudo guardar el nombre:', err); }
    });

    // Resúmenes: se actualizan con cualquier cambio de la barra (y cuando cambia el logo o las redes)
    aside.addEventListener('input', renderSidebarSummaries);
    aside.addEventListener('change', renderSidebarSummaries);
    aside.addEventListener('click', () => setTimeout(renderSidebarSummaries, 50));
    ['logoPreview', 'menuBgThumb', 'pageBgThumb', 'socialsContainer'].forEach(id => {
        const el = document.getElementById(id);
        if (el) new MutationObserver(renderSidebarSummaries).observe(el, { attributes: true, childList: true, subtree: id === 'socialsContainer' });
    });
    renderSidebarSummaries();

    // Pantallas angostas: la barra se abre como panel lateral con el botón "Diseño"
    const backdrop = document.getElementById('sbBackdrop');
    const toggleDrawer = on => {
        document.body.classList.toggle('sb-drawer-open', on);
        if (backdrop) backdrop.hidden = !on;
    };
    document.getElementById('sbOpenBtn')?.addEventListener('click', () => toggleDrawer(true));
    document.getElementById('sbCloseBtn')?.addEventListener('click', () => toggleDrawer(false));
    backdrop?.addEventListener('click', () => toggleDrawer(false));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') toggleDrawer(false); });
}

// Alineación de los textos del menú: html[data-title-align] y html[data-item-align] (CSS en menu-styles.css)
function applyTextAlign(cfg) {
    const ok = v => ['left', 'center', 'right'].includes(v) ? v : 'left';
    const r = document.documentElement;
    if ('titleAlign' in cfg || !r.dataset.titleAlign) r.dataset.titleAlign = ok(cfg.titleAlign);
    if ('itemAlign'  in cfg || !r.dataset.itemAlign)  r.dataset.itemAlign  = ok(cfg.itemAlign);
}
// cfg completo (al cargar) o parcial ({ titleAlign: 'center' } al hacer clic: solo cambian esos botones)
function syncAlignButtons(cfg, partial = false) {
    document.querySelectorAll('.align-btn').forEach(btn => {
        const f = btn.dataset.alignField;
        if (partial && !(f in cfg)) return;
        const v = ['left', 'center', 'right'].includes(cfg[f]) ? cfg[f] : 'left';
        btn.setAttribute('aria-pressed', String(btn.dataset.align === v));
    });
}

function populateStyleControls(cfg) {
    const setVal = (id, val) => { const el = document.getElementById(id); if (el && val !== undefined) el.value = val; };
    document.getElementById('cfg-titleBold')?.setAttribute('aria-pressed', String(cfg.titleBold !== false));
    document.getElementById('cfg-titleItalic')?.setAttribute('aria-pressed', String(!!cfg.titleItalic));
    syncAlignButtons(cfg);
    const norm = v => (v && typeof normalizeFontCss === 'function') ? normalizeFontCss(v) : v;
    setVal('cfg-fontFamily',      norm(cfg.fontFamily));
    setVal('cfg-titleFontFamily', norm(cfg.titleFontFamily) || '');
    setVal('cfg-fontSize',        cfg.fontSize);
    setVal('cfg-titleFontSize',   cfg.titleFontSize || 20);
    setVal('cfg-titleColor',      cfg.titleColor);
    setVal('cfg-textColor',       cfg.textColor);
    setVal('cfg-bgPage',          cfg.bgPage);
    setVal('cfg-bgMenu',          cfg.bgMenu);
    setVal('cfg-logoSize',        cfg.logoSize    || 200);
    setVal('cfg-logoOpacity',     cfg.logoOpacity != null ? cfg.logoOpacity : 100);
    setVal('cfg-logoPosX',        cfg.logoPosX ?? 50);
    const lpv = document.getElementById('cfg-logoPosXVal');
    if (lpv) lpv.textContent = logoPosLabel(cfg.logoPosX ?? 50);
    const hidePricesBox = document.getElementById('cfg-hidePrices');
    if (hidePricesBox) hidePricesBox.checked = !!cfg.hidePrices;
    const disclaimerBox = document.getElementById('cfg-showDisclaimer');
    if (disclaimerBox) disclaimerBox.checked = cfg.showDisclaimer !== false;
    // Idiomas del menú además del español (sin configurar: inglés, igual que el menú público)
    const menuLangs = Array.isArray(cfg.menuLangs) ? cfg.menuLangs : ['en'];
    document.querySelectorAll('.cfg-menuLang').forEach(b => { b.checked = menuLangs.includes(b.value); });
    document.body.classList.toggle('prices-hidden', !!cfg.hidePrices);

    const sv = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    sv('cfg-fontSizeVal',       (cfg.fontSize       || 14) + 'px');
    sv('cfg-titleFontSizeVal',  (cfg.titleFontSize  || 20) + 'px');
    sv('cfg-logoSizeVal',       (cfg.logoSize       || 200) + 'px');
    sv('cfg-logoOpacityVal',    (cfg.logoOpacity != null ? cfg.logoOpacity : 100) + '%');

    // Sync hex text inputs with color pickers
    [['cfg-titleColor','cfg-titleColorHex'], ['cfg-textColor','cfg-textColorHex'],
     ['cfg-bgPage','cfg-bgPageHex'],         ['cfg-bgMenu','cfg-bgMenuHex']].forEach(([inpId, hexId]) => {
        const inp = document.getElementById(inpId), hex = document.getElementById(hexId);
        if (inp && hex) hex.value = inp.value;
    });

    // Sin elección guardada: logo si ya hay uno (igual que el menú público), si no el título
    const headerMode = cfg.headerMode || ((cfg.logoBase64 || cfg.logoStorageUrl) ? 'logo' : 'text');
    document.getElementById('headerModeCtrl')?.querySelectorAll('.seg-btn')
        .forEach(b => b.classList.toggle('active', b.dataset.value === headerMode));
    syncHeaderModePanels();
}

// Debajo de "Un título / Tu logo" se ve solo lo que corresponde: el campo del título o la carga del logo
function syncHeaderModePanels() {
    const mode = document.getElementById('headerModeCtrl')?.querySelector('.seg-btn.active')?.dataset.value || 'text';
    document.querySelectorAll('.sb-mode-panel').forEach(el => { el.hidden = el.dataset.mode !== mode; });
}

function updateAdminHeader() {
    const mode    = document.getElementById('headerModeCtrl')
        ?.querySelector('.seg-btn.active')?.dataset.value ?? 'text';
    const logoPrev = document.getElementById('logoPreview');
    const logoSrc  = (logoPrev?.style.display !== 'none' && logoPrev?.src) ? logoPrev.src : null;

    const nameEl   = document.getElementById('adminRestName');
    const logoEl   = document.getElementById('adminLogoPreview');
    if (!nameEl || !logoEl) return;

    const headerEl = document.getElementById('adminHeader');
    if (headerEl) headerEl.style.justifyContent = mode === 'logo' && logoSrc ? 'flex-start' : 'center';
    if (mode === 'logo' && logoSrc) {
        nameEl.style.display  = 'none';
        logoEl.src            = logoSrc;
        logoEl.style.display  = 'block';
        logoEl.style.maxWidth = 'min(100%, var(--logo-size, 200px))';
        logoEl.style.opacity  = 'var(--logo-opacity, 1)';
    } else {
        nameEl.style.display  = '';
        logoEl.style.display  = 'none';
    }
}

async function saveStyleField(key, value) {
    try {
        await restRef().collection('config').doc('styles').set({ [key]: value }, { merge: true });
    } catch(e) { console.error('Error guardando estilo:', e); }
}

async function saveCategoryTitle(key, title) {
    try {
        await restRef().collection('config').doc('categoryTitles').set({ [key]: title }, { merge: true });
    } catch(e) { console.error('Error guardando título:', e); }
}

// Delegado en el contenedor: también funciona con los títulos y secciones que se agregan después.
// Un título vacío es válido (los productos se muestran sin encabezado).
function initCategoryTitleEditors() {
    const container = document.getElementById('admin-menu-container');
    const isTitle = el => el?.matches?.('.input-category-title');
    container.addEventListener('focusin', e => { if (isTitle(e.target)) e.target.dataset.prev = e.target.value; });
    container.addEventListener('focusout', e => {
        const inp = e.target;
        if (!isTitle(inp) || isReadonly) return;
        inp.value = inp.value.trim();
        if (inp.value !== inp.dataset.prev) saveCategoryTitle(inp.dataset.catKey, inp.value);
    });
    container.addEventListener('keydown', e => {
        const inp = e.target;
        if (!isTitle(inp)) return;
        if (e.key === 'Enter')  { e.preventDefault(); inp.blur(); }
        if (e.key === 'Escape') { inp.value = inp.dataset.prev ?? inp.value; inp.blur(); }
    });
}

// Ventana de confirmación con la estética del proyecto (claro/oscuro)
async function confirmModal({ title, html, confirmText = 'Confirmar', cancelText = 'Cancelar' }) {
    const light = document.body.classList.contains('light');
    const r = await Swal.fire({
        title, html,
        showCancelButton: true,
        confirmButtonText: confirmText,
        cancelButtonText: cancelText,
        reverseButtons: true,
        focusCancel: true,
        background: light ? '#fffdf9' : '#1a1a1a',
        color: light ? '#3a2e22' : '#ddd0bb',
        confirmButtonColor: light ? '#6b5135' : '#c8b89a',
        cancelButtonColor: light ? 'rgba(100,80,50,.25)' : 'rgba(124,108,92,.3)',
        customClass: { popup: 'cm-popup', confirmButton: 'cm-confirm' },
    });
    return r.isConfirmed;
}

function initStyleControls() {
    const root = document.documentElement;

    // ── Cartel "Consulta por productos fuera de carta" (opcional, se guarda al instante) ──
    const disclaimerBox = document.getElementById('cfg-showDisclaimer');
    if (disclaimerBox) disclaimerBox.addEventListener('change', () =>
        saveStyleField('showDisclaimer', disclaimerBox.checked));

    // ── Idiomas del menú ──
    document.querySelectorAll('.cfg-menuLang').forEach(box => box.addEventListener('change', () =>
        saveStyleField('menuLangs', [...document.querySelectorAll('.cfg-menuLang:checked')].map(b => b.value))));

    // ── Publicar el menú sin precios (pide confirmación al activarlo) ──
    const hidePricesBox = document.getElementById('cfg-hidePrices');
    if (hidePricesBox) hidePricesBox.addEventListener('change', async () => {
        const enable = hidePricesBox.checked;
        if (enable) {
            const ok = await confirmModal({
                title: 'Publicar el menú sin precios',
                html: `<p>Los precios <b>no se van a mostrar</b> en el menú público ni en los pedidos desde la mesa.</p>
                       <p class="cm-hint">Los precios que cargaste se conservan: podés volver a mostrarlos cuando quieras desmarcando esta opción.</p>`,
                confirmText: 'Publicar sin precios',
            });
            if (!ok) { hidePricesBox.checked = false; return; }
        }
        document.body.classList.toggle('prices-hidden', enable);
        await saveStyleField('hidePrices', enable);
    });

    // ── Fuente de cuerpo ──────────────────────────────────────
    const fontSel = document.getElementById('cfg-fontFamily');
    if (fontSel) fontSel.addEventListener('change', async () => {
        root.style.setProperty('--main-font-family', fontSel.value);
        document.querySelectorAll('.input-product, .input-price, .input-description')
            .forEach(el => el.style.fontFamily = fontSel.value);
        await saveStyleField('fontFamily', fontSel.value);
    });

    // ── Títulos en negrita / cursiva ──────────────────────────
    [['cfg-titleBold', 'titleBold', '--title-font-weight', on => on ? '700' : '400'],
     ['cfg-titleItalic', 'titleItalic', '--title-font-style', on => on ? 'italic' : 'normal']].forEach(([id, field, cssVar, val]) => {
        const btn = document.getElementById(id);
        btn?.addEventListener('click', () => {
            const on = btn.getAttribute('aria-pressed') !== 'true';
            btn.setAttribute('aria-pressed', String(on));
            root.style.setProperty(cssVar, val(on));
            saveStyleField(field, on);
        });
    });

    // ── Alineación de títulos / productos ─────────────────────
    document.querySelectorAll('.align-btn').forEach(btn => btn.addEventListener('click', () => {
        const field = btn.dataset.alignField, val = btn.dataset.align;
        applyTextAlign({ [field]: val });
        syncAlignButtons({ [field]: val }, true);
        saveStyleField(field, val);
    }));

    // ── Fuente de títulos ─────────────────────────────────────
    const titleFontSel = document.getElementById('cfg-titleFontFamily');
    if (titleFontSel) titleFontSel.addEventListener('change', async () => {
        const val = titleFontSel.value;
        root.style.setProperty('--title-font-family', val || 'inherit');
        document.querySelectorAll('.menu-content h2').forEach(el => el.style.fontFamily = val || '');
        await saveStyleField('titleFontFamily', val);
    });

    // ── Tamaño fuente cuerpo ──────────────────────────────────
    const sizeInp  = document.getElementById('cfg-fontSize');
    const sizeSpan = document.getElementById('cfg-fontSizeVal');
    if (sizeInp) {
        sizeInp.addEventListener('input', () => {
            const val = sizeInp.value + 'px';
            root.style.setProperty('--base-font-size', val);
            document.querySelectorAll('.menu-item').forEach(el => el.style.fontSize = val);
            if (sizeSpan) sizeSpan.textContent = val;
        });
        sizeInp.addEventListener('change', () => saveStyleField('fontSize', parseInt(sizeInp.value)));
    }

    // ── Tamaño fuente títulos ─────────────────────────────────
    const titleSizeInp  = document.getElementById('cfg-titleFontSize');
    const titleSizeSpan = document.getElementById('cfg-titleFontSizeVal');
    if (titleSizeInp) {
        titleSizeInp.addEventListener('input', () => {
            const val = titleSizeInp.value + 'px';
            root.style.setProperty('--title-font-size', val);
            document.querySelectorAll('.menu-content h2').forEach(el => el.style.fontSize = val);
            if (titleSizeSpan) titleSizeSpan.textContent = val;
        });
        titleSizeInp.addEventListener('change', () => saveStyleField('titleFontSize', parseInt(titleSizeInp.value)));
    }

    // ── Helpers color con feedback ─────────────────────────────
    function syncColorInputs(colorId, hexId, val) {
        const c = document.getElementById(colorId), h = document.getElementById(hexId);
        if (c) c.value = val;
        if (h) h.value = val;
    }

    function setTitleColor(hex) {
        root.style.setProperty('--title-color', hex);
        document.querySelectorAll('.menu-content h2').forEach(el => el.style.color = hex);
        syncColorInputs('cfg-titleColor', 'cfg-titleColorHex', hex);
    }
    function setTextColor(hex) {
        root.style.setProperty('--text-color', hex);
        document.querySelectorAll('.menu-item, .producto').forEach(el => el.style.color = hex);
        syncColorInputs('cfg-textColor', 'cfg-textColorHex', hex);
    }

    // Helper: bind color picker + hex text input together
    function bindColor(colorId, hexId, onInput, onSave) {
        const colorEl = document.getElementById(colorId);
        const hexEl   = document.getElementById(hexId);
        if (colorEl) {
            colorEl.addEventListener('input',  () => onInput(colorEl.value));
            colorEl.addEventListener('change', () => onSave(colorEl.value));
        }
        if (hexEl) {
            hexEl.addEventListener('input', () => {
                const v = hexEl.value.trim();
                if (/^#[0-9a-fA-F]{6}$/.test(v)) {
                    onInput(v);
                    if (colorEl) colorEl.value = v;
                }
            });
            hexEl.addEventListener('blur', () => {
                const v = hexEl.value.trim();
                if (/^#[0-9a-fA-F]{6}$/.test(v)) onSave(v);
                else if (colorEl) hexEl.value = colorEl.value;
            });
        }
    }

    bindColor('cfg-titleColor', 'cfg-titleColorHex',
        hex => setTitleColor(hex),
        hex => saveStyleField('titleColor', hex));

    bindColor('cfg-textColor', 'cfg-textColorHex',
        hex => setTextColor(hex),
        hex => saveStyleField('textColor', hex));

    bindColor('cfg-bgPage', 'cfg-bgPageHex',
        hex => { document.body.style.backgroundColor = hex; },
        hex => saveStyleField('bgPage', hex));

    bindColor('cfg-bgMenu', 'cfg-bgMenuHex',
        hex => {
            root.style.setProperty('--primary-color', hex);
            const contrast = contrastColor(hex);
            setTitleColor(contrast); setTextColor(contrast);
        },
        async hex => {
            const contrast = contrastColor(hex);
            await Promise.all([
                saveStyleField('bgMenu',     hex),
                saveStyleField('titleColor', contrast),
                saveStyleField('textColor',  contrast),
            ]);
        });

    // ── Logo: tamaño y opacidad ───────────────────────────────
    const logoSizeInp    = document.getElementById('cfg-logoSize');
    const logoSizeSpan   = document.getElementById('cfg-logoSizeVal');
    const logoOpacityInp = document.getElementById('cfg-logoOpacity');
    const logoOpSpan     = document.getElementById('cfg-logoOpacityVal');

    function applyLogoStyle() {
        const size = logoSizeInp?.value || 200;
        const op   = logoOpacityInp?.value || 100;
        root.style.setProperty('--logo-size',    size + 'px');
        root.style.setProperty('--logo-opacity', (op / 100).toString());
        const img = document.getElementById('adminLogoPreview');
        if (img) { img.style.maxWidth = size + 'px'; img.style.opacity = op / 100; }
    }
    if (logoSizeInp) {
        logoSizeInp.addEventListener('input', () => {
            if (logoSizeSpan) logoSizeSpan.textContent = logoSizeInp.value + 'px';
            applyLogoStyle();
        });
        logoSizeInp.addEventListener('change', () => saveStyleField('logoSize', parseInt(logoSizeInp.value)));
    }
    if (logoOpacityInp) {
        logoOpacityInp.addEventListener('input', () => {
            if (logoOpSpan) logoOpSpan.textContent = logoOpacityInp.value + '%';
            applyLogoStyle();
        });
        logoOpacityInp.addEventListener('change', () => saveStyleField('logoOpacity', parseInt(logoOpacityInp.value)));
    }

    // ── Logo: posición horizontal (control y arrastrando el logo en el menú) ──
    const logoPosInp  = document.getElementById('cfg-logoPosX');
    const logoPosSpan = document.getElementById('cfg-logoPosXVal');
    const setLogoPos = v => {
        v = Math.max(0, Math.min(100, Math.round(v)));
        root.style.setProperty('--logo-pos', v + '%');
        if (logoPosInp)  logoPosInp.value = v;
        if (logoPosSpan) logoPosSpan.textContent = logoPosLabel(v);
        return v;
    };
    logoPosInp?.addEventListener('input', () => setLogoPos(+logoPosInp.value));
    logoPosInp?.addEventListener('change', () => saveStyleField('logoPosX', +logoPosInp.value));
    const headerLogo = document.getElementById('adminLogoPreview');
    if (headerLogo && !isReadonly) {
        headerLogo.title = 'Arrastrá el logo a la izquierda o a la derecha';
        headerLogo.draggable = false;
        let start = null;
        headerLogo.addEventListener('pointerdown', e => {
            if (e.button !== 0 || document.body.classList.contains('preview-mode')) return;
            e.preventDefault();
            start = { x: e.clientX, v: +(logoPosInp?.value ?? 50), id: e.pointerId };
            headerLogo.setPointerCapture(e.pointerId);
            headerLogo.classList.add('logo-dragging');
        });
        headerLogo.addEventListener('pointermove', e => {
            if (!start || e.pointerId !== start.id) return;
            const header = document.getElementById('adminHeader');
            const cs = getComputedStyle(header);
            const free = header.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - headerLogo.offsetWidth;
            if (free <= 0) return;   // el logo ocupa todo el ancho: no hay para dónde moverlo
            setLogoPos(start.v + (e.clientX - start.x) * 100 / free);
        });
        const end = e => {
            if (!start || e.pointerId !== start.id) return;
            start = null;
            headerLogo.classList.remove('logo-dragging');
            saveStyleField('logoPosX', +(logoPosInp?.value ?? 50));
        };
        headerLogo.addEventListener('pointerup', end);
        headerLogo.addEventListener('pointercancel', end);
    }

    // ── Encabezado del menú ───────────────────────────────────
    const headerModeCtrl = document.getElementById('headerModeCtrl');
    if (headerModeCtrl) {
        headerModeCtrl.querySelectorAll('.seg-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                headerModeCtrl.querySelectorAll('.seg-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                syncHeaderModePanels();
                updateAdminHeader();
                renderSidebarSummaries();
                await saveStyleField('headerMode', btn.dataset.value);
            });
        });
    }

    // ── Logo ──────────────────────────────────────────────────
    initMiniDrop('logoDrop',    'logoPreview',    'logoRemoveBtn',    'logoBase64',    false, null); // el fondo se quita con el botón "Quitar fondo"

    document.getElementById('logoRemoveBgNowBtn')?.addEventListener('click', function () {
        removeBgFromPreview('logoPreview', 'logoBase64', false, this);
    });

    document.getElementById('logoRemoveBtn')?.addEventListener('click', async () => {
        const del = firebase.firestore.FieldValue.delete();
        await restRef().collection('config').doc('styles').update({ logoBase64: del, logoStorageUrl: del });
        if (storage) storage.ref(`restaurants/${restaurantId}/logo.png`).delete().catch(() => {});
        const p = document.getElementById('logoPreview'), b = document.getElementById('logoRemoveBtn'), g = document.getElementById('logoRemoveBgNowBtn');
        if (p) { p.src = ''; p.style.display = 'none'; }
        if (b) b.style.display = 'none';
        if (g) g.style.display = 'none';
        updateAdminHeader();
    });
}

function initMiniDrop(dropId, previewId, removeBtnId, firestoreKey, isFavicon, bgCheckId) {
    const zone = document.getElementById(dropId);
    if (!zone) return;
    const dropTextId  = dropId.replace('Drop', 'DropText');
    const getBgRemove = () => bgCheckId ? (document.getElementById(bgCheckId)?.checked ?? false) : false;

    const handleFile = file => uploadMiniImage(file, previewId, removeBtnId, firestoreKey, isFavicon, getBgRemove(), dropTextId);

    zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('drag-over'); });
    zone.addEventListener('dragleave', e => { if (!zone.contains(e.relatedTarget)) zone.classList.remove('drag-over'); });
    zone.addEventListener('drop', async e => {
        e.preventDefault(); zone.classList.remove('drag-over');
        const file = e.dataTransfer.files[0];
        if (file?.type.startsWith('image/')) await handleFile(file);
    });
    zone.addEventListener('click', () => {
        const inp = document.createElement('input');
        inp.type = 'file'; inp.accept = 'image/*';
        inp.onchange = async ev => { const file = ev.target.files[0]; if (file) await handleFile(file); };
        inp.click();
    });
}

// Sube el logo/favicon a Firebase Storage y devuelve la URL pública HTTP
async function uploadLogoToStorage(base64DataUrl, isFavicon) {
    if (!storage || !restaurantId) return null;
    try {
        const filename = isFavicon ? 'favicon.png' : 'logo.png';
        const resp = await fetch(base64DataUrl);
        const blob = await resp.blob();
        const ref  = storage.ref(`restaurants/${restaurantId}/${filename}`);
        await ref.put(blob, { contentType: 'image/png' });
        return await ref.getDownloadURL();
    } catch (e) {
        console.warn('Storage upload falló (no crítico):', e);
        return null;
    }
}

async function uploadMiniImage(file, previewId, removeBtnId, firestoreKey, isFavicon, removeBg, dropTextId) {
    const statusEl = dropTextId ? document.getElementById(dropTextId) : null;
    const setStatus = txt => { if (statusEl) statusEl.textContent = txt; };
    const origText = statusEl?.textContent || 'Arrastrá o clic';

    let fileToProcess = file;

    if (removeBg) {
        setStatus('Analizando…');
        const alreadyTransparent = await checkTransparency(file);
        if (alreadyTransparent) {
            setStatus('Sin fondo detectado, usando original');
            await new Promise(r => setTimeout(r, 800));
        } else {
            setStatus('Quitando fondo…');
            try {
                const { removeBackground } = await import('https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.4.5/+esm');
                let resultBlob = await removeBackground(file, { debug: true });
                resultBlob     = await cleanAlphaEdges(resultBlob);
                fileToProcess  = new File([resultBlob], 'img.png', { type: 'image/png' });
            } catch (bgErr) {
                console.error('Background removal falló:', bgErr);
                setStatus('Error al quitar fondo');
                await new Promise(r => setTimeout(r, 2500));
            }
        }
    }

    setStatus('Guardando…');
    const size = isFavicon ? 64 : 600;
    const mime = (removeBg || fileToProcess.type === 'image/png') ? 'image/png' : 'image/jpeg';
    const base64 = await compressToBase64(fileToProcess, size, size, mime, 0.9);
    await saveStyleField(firestoreKey, base64);

    const prev   = document.getElementById(previewId);
    const rmvBtn = document.getElementById(removeBtnId);
    const bgBtn  = document.getElementById(removeBtnId.replace('RemoveBtn', 'RemoveBgNowBtn'));
    if (prev)   { prev.src = base64; prev.style.display = 'block'; }
    if (rmvBtn) rmvBtn.style.display = 'block';
    if (bgBtn)  bgBtn.style.display  = 'block';
    setStatus(origText);
    updateAdminHeader();

    // Sube a Storage en segundo plano para tener URL pública (og:image, favicon real)
    const storageKey = isFavicon ? 'faviconStorageUrl' : 'logoStorageUrl';
    uploadLogoToStorage(base64, isFavicon).then(url => {
        if (url) saveStyleField(storageKey, url);
    });

    if (isFavicon) {
        let link = document.querySelector('link[rel="icon"]');
        if (!link) { link = document.createElement('link'); link.rel = 'icon'; document.head.appendChild(link); }
        link.href = base64;
    }
}

async function removeBgFromPreview(previewId, firestoreKey, isFavicon, btn) {
    const prev = document.getElementById(previewId);
    if (!prev?.src || prev.style.display === 'none') return;

    const origLabel = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Procesando…';

    try {
        const res  = await fetch(prev.src);
        const blob = await res.blob();
        const file = new File([blob], 'image.png', { type: blob.type || 'image/png' });

        const { removeBackground } = await import('https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.4.5/+esm');
        let resultBlob  = await removeBackground(file, { debug: true });
        resultBlob      = await cleanAlphaEdges(resultBlob);
        const processed = new File([resultBlob], 'img.png', { type: 'image/png' });

        const size   = isFavicon ? 64 : 400;
        const base64 = await compressToBase64(processed, size, size, 'image/png', 0.9);
        await saveStyleField(firestoreKey, base64);
        prev.src = base64;
        updateAdminHeader();

        const storageKey = isFavicon ? 'faviconStorageUrl' : 'logoStorageUrl';
        uploadLogoToStorage(base64, isFavicon).then(url => {
            if (url) saveStyleField(storageKey, url);
        });

        btn.textContent = '✓ Listo';
        setTimeout(() => { btn.textContent = origLabel; btn.disabled = false; }, 2000);

        if (isFavicon) {
            const link = document.querySelector('link[rel="icon"]') || document.createElement('link');
            link.rel  = 'icon';
            link.href = base64;
            if (!link.parentNode) document.head.appendChild(link);
        }
    } catch (err) {
        console.error('Error al quitar fondo:', err);
        btn.textContent = 'Error — reintentá';
        setTimeout(() => { btn.textContent = origLabel; btn.disabled = false; }, 3000);
    }
}

// ── Beneficios del plan ───────────────────────────────────────

// Tipografías premium (✦ caligráficas, pizarra, estilo asiático): solo si el plan tiene "extra_fonts"
// (lo configura el superadmin en cada nivel). Se vuelve a aplicar cada vez que se arman los selectores.
function applyFontGating() {
    const locked = !!window.userBenefits && !hasBenefit(window.userBenefits, 'extra_fonts');
    document.body.classList.toggle('no-extra-fonts', locked);
    document.querySelectorAll('optgroup[data-premium="extra_fonts"] option').forEach(o => {
        // La que ya está elegida se conserva (no se cambia sola el menú publicado)
        o.disabled = locked && !o.selected;
    });
    document.querySelectorAll('.premium-fonts-note').forEach(n => { n.hidden = !locked; });
}
// Si se cambia de una premium a otra fuente, la premium queda bloqueada
document.addEventListener('change', e => { if (e.target.matches?.('#cfg-titleFontFamily, #cfg-fontFamily')) applyFontGating(); });

function applyBenefitGating() {
    const b = window.userBenefits;
    if (!b) return; // null = superadmin o plan sin restrictions definidas → acceso total

    if (!hasBenefit(b, 'descriptions')) {
        document.body.classList.add('no-descriptions');
    }
    if (!hasBenefit(b, 'socials')) {
        document.getElementById('socialsSection')?.classList.add('feature-locked');
        document.getElementById('socialsBadge')?.classList.add('visible');
    }
    applyFontGating();
    if (!hasBenefit(b, 'bulk_prices')) {
        document.getElementById('bulkPrices')?.classList.add('feature-locked');
        document.getElementById('bulkPricesBadge')?.classList.add('visible');
    }
    if (!hasBenefit(b, 'menu_bg')) {
        document.getElementById('menuBgSection')?.classList.add('feature-locked');
        document.getElementById('menuBgBadge')?.classList.add('visible');
    }
    if (!hasBenefit(b, 'page_bg')) {
        document.getElementById('pageBgSection')?.classList.add('feature-locked');
        document.getElementById('pageBgBadge')?.classList.add('visible');
    }
}

// ── Controles de imagen de fondo (menuBg / pageBg) ───────────

// ── Color de fondo del menú tomado de la imagen de fondo ──
// Con imagen de fondo, el color hexadecimal "Fondo del menú" pasa a ser el color predominante de esa imagen
// (lo usan la vista previa del aviso al pie y cualquier lugar que muestre el color liso). menuBgColorFrom
// recuerda de qué imagen salió, así se calcula una sola vez por imagen (también para las que ya estaban subidas).
const bgImageKey = src => `${src.length}:${src.slice(-40)}`;

function dominantColor(src) {
    return new Promise(resolve => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
            try {
                const N = 64, c = document.createElement('canvas');
                c.width = N; c.height = N;
                const ctx = c.getContext('2d', { willReadFrequently: true });
                ctx.drawImage(img, 0, 0, N, N);
                const d = ctx.getImageData(0, 0, N, N).data;
                const buckets = new Map();   // colores agrupados (5 bits por canal) → cantidad y suma
                for (let i = 0; i < d.length; i += 4) {
                    if (d[i + 3] < 128) continue;   // transparente
                    const k = (d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | (d[i + 2] >> 3);
                    const b = buckets.get(k) || { n: 0, r: 0, g: 0, b: 0 };
                    b.n++; b.r += d[i]; b.g += d[i + 1]; b.b += d[i + 2];
                    buckets.set(k, b);
                }
                let best = null;
                buckets.forEach(b => { if (!best || b.n > best.n) best = b; });
                if (!best) return resolve(null);
                const hex = v => Math.round(v / best.n).toString(16).padStart(2, '0');
                resolve(`#${hex(best.r)}${hex(best.g)}${hex(best.b)}`);
            } catch (err) { console.warn('No se pudo leer el color de la imagen:', err); resolve(null); }
        };
        img.onerror = () => resolve(null);
        img.src = src;
    });
}

async function syncMenuBgColorFromImage(src, { notify = false } = {}) {
    if (!src || isReadonly) return;
    const hex = await dominantColor(src);
    if (!hex) return;
    document.documentElement.style.setProperty('--primary-color', hex);
    const inp = document.getElementById('cfg-bgMenu'), hexInp = document.getElementById('cfg-bgMenuHex');
    if (inp) inp.value = hex;
    if (hexInp) hexInp.value = hex;
    renderSidebarSummaries?.();
    try {
        await restRef().collection('config').doc('styles').set({ bgMenu: hex, menuBgColorFrom: bgImageKey(src) }, { merge: true });
    } catch (e) { console.error('Error guardando el color de fondo:', e); }
    if (notify && window.Swal) Swal.fire({ toast: true, position: 'bottom-end', icon: 'info', timer: 4500, showConfirmButton: false,
        title: `El color de fondo del menú ahora es ${hex}, el predominante de tu imagen` });
}

// Imagen de fondo de página en el editor: a los costados del menú, igual que en el menú público
function applyEditorPageBg(img) {
    const b = document.body.style;
    b.backgroundImage      = img ? `url('${img}')` : '';
    b.backgroundSize       = img ? 'cover' : '';
    b.backgroundPosition   = img ? 'center' : '';
    b.backgroundAttachment = img ? 'fixed' : '';
}

function initBgImageControls() {
    ['menuBg', 'pageBg'].forEach(key => {
        const btn    = document.getElementById(`${key}Btn`);
        const input  = document.getElementById(`${key}File`);
        const remove = document.getElementById(`${key}Remove`);
        const thumb  = document.getElementById(`${key}Thumb`);
        if (!btn) return;

        const showExtras = has => {
            const extras = document.getElementById(`${key}Extras`);
            if (extras) extras.style.display = has ? '' : 'none';
        };

        btn.addEventListener('click', () => input?.click());
        input?.addEventListener('change', async () => {
            const file = input.files[0];
            if (!file) return;
            const origLabel = btn.textContent;
            btn.textContent = 'Subiendo…';
            btn.disabled = true;
            try {
                const base64 = await compressToBase64(file, 1200, 800, 'image/jpeg', 0.8);
                const field  = key === 'menuBg' ? 'menuBgImage' : 'pageBgImage';
                await restRef().collection('config').doc('styles').set({ [field]: base64 }, { merge: true });
                if (thumb)  thumb.style.backgroundImage = `url('${base64}')`;
                if (key === 'menuBg') { editorMenuBg.image = base64; applyEditorMenuBg(); syncMenuBgColorFromImage(base64, { notify: true }); }
                else applyEditorPageBg(base64);
                if (remove) remove.style.display = '';
                showExtras(true);
            } catch (err) { console.error('Error subiendo fondo:', err); }
            finally { btn.textContent = origLabel; btn.disabled = false; input.value = ''; }
        });
        remove?.addEventListener('click', async () => {
            const field = key === 'menuBg' ? 'menuBgImage' : 'pageBgImage';
            await restRef().collection('config').doc('styles').set(
                { [field]: '', [`${key}Blur`]: 0, [`${key}OverlayColor`]: '', [`${key}OverlayOpacity`]: 0 },
                { merge: true }
            );
            if (thumb)  thumb.style.backgroundImage = '';
            if (remove) remove.style.display = 'none';
            showExtras(false);
            if (key === 'menuBg') {
                Object.assign(editorMenuBg, { image: '', blur: 0, opacity: 0, posX: 50, posY: 50, zoom: 100 });
                applyEditorMenuBg(); syncMenuBgFrameControls();
                restRef().collection('config').doc('styles').set({ menuBgPosX: 50, menuBgPosY: 50, menuBgZoom: 100 }, { merge: true }).catch(() => {});
            }
            else applyEditorPageBg('');
        });
    });

    // Encuadre del fondo del menú: acercar/alejar y mover (se ve en vivo, se guarda al soltar)
    const saveFrame = () => restRef().collection('config').doc('styles').set(
        { menuBgPosX: editorMenuBg.posX, menuBgPosY: editorMenuBg.posY, menuBgZoom: editorMenuBg.zoom }, { merge: true }
    ).catch(err => console.error('Error guardando el encuadre del fondo:', err));
    const frameInputs = { menuBgZoom: v => { editorMenuBg.zoom = v; }, menuBgPosX: v => { editorMenuBg.posX = 100 - v; }, menuBgPosY: v => { editorMenuBg.posY = v; } };
    Object.entries(frameInputs).forEach(([id, apply]) => {
        const el = document.getElementById(id);
        el?.addEventListener('input', () => { apply(+el.value); applyEditorMenuBg(); syncMenuBgFrameControls(); });
        el?.addEventListener('change', saveFrame);
    });
    document.getElementById('menuBgFrameReset')?.addEventListener('click', () => {
        Object.assign(editorMenuBg, { posX: 50, posY: 50, zoom: 100 });
        applyEditorMenuBg(); syncMenuBgFrameControls(); saveFrame();
    });
    const thumbEl = document.getElementById('menuBgThumb');
    if (thumbEl && !isReadonly) {
        let start = null;
        thumbEl.title = 'Arrastrá para mover la imagen de fondo';
        thumbEl.addEventListener('pointerdown', e => {
            if (!editorMenuBg.image || e.button !== 0) return;
            e.preventDefault();
            start = { x: e.clientX, y: e.clientY, px: editorMenuBg.posX, py: editorMenuBg.posY, id: e.pointerId };
            thumbEl.setPointerCapture(e.pointerId);
            thumbEl.classList.add('dragging');
        });
        thumbEl.addEventListener('pointermove', e => {
            if (!start || e.pointerId !== start.id) return;
            const k = 100 / Math.max(20, thumbEl.clientWidth);   // arrastrar todo el ancho = recorrer de punta a punta
            editorMenuBg.posX = Math.round(Math.max(0, Math.min(100, start.px - (e.clientX - start.x) * k)));
            editorMenuBg.posY = Math.round(Math.max(0, Math.min(100, start.py - (e.clientY - start.y) * k)));
            applyEditorMenuBg(); syncMenuBgFrameControls();
        });
        const end = e => { if (!start || e.pointerId !== start.id) return; start = null; thumbEl.classList.remove('dragging'); saveFrame(); };
        thumbEl.addEventListener('pointerup', end);
        thumbEl.addEventListener('pointercancel', end);
    }

    // Blur slider (menuBg only)
    const blurSlider = document.getElementById('menuBgBlur');
    const blurVal    = document.getElementById('menuBgBlurVal');
    if (blurSlider) {
        blurSlider.addEventListener('input', () => {
            if (blurVal) blurVal.textContent = `${blurSlider.value}px`;
            editorMenuBg.blur = parseInt(blurSlider.value) || 0; applyEditorMenuBg();   // se ve en vivo
        });
        blurSlider.addEventListener('change', async () => {
            await restRef().collection('config').doc('styles').set(
                { menuBgBlur: parseInt(blurSlider.value) }, { merge: true }
            );
        });
    }

    // Overlay color + opacity (menuBg only)
    const ovlColor   = document.getElementById('menuBgOverlayColor');
    const ovlOpacity = document.getElementById('menuBgOverlayOpacity');
    const ovlVal     = document.getElementById('menuBgOverlayVal');
    const saveOverlay = async () => {
        await restRef().collection('config').doc('styles').set({
            menuBgOverlayColor:   ovlColor?.value   || '#000000',
            menuBgOverlayOpacity: parseInt(ovlOpacity?.value || '0'),
        }, { merge: true });
    };
    ovlColor?.addEventListener('change', saveOverlay);
    ovlColor?.addEventListener('input', () => { editorMenuBg.color = ovlColor.value; applyEditorMenuBg(); });
    ovlOpacity?.addEventListener('input', () => {
        if (ovlVal) ovlVal.textContent = `${ovlOpacity.value}%`;
        editorMenuBg.opacity = parseInt(ovlOpacity.value) || 0; applyEditorMenuBg();
    });
    ovlOpacity?.addEventListener('change', saveOverlay);
}
