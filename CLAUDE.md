# CLAUDE.md — Maldito Menú / Cubierto

Guía de referencia rápida para Claude Code. Leer esto antes de explorar archivos.

---

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | HTML + JS vanilla (sin bundler) |
| Auth | Firebase Auth: Google Sign-In o email + contraseña (registro en index «Crear cuenta», ingreso y «¿Olvidaste tu contraseña?» en login.html; ojito en Js/password-toggle.js). Cerrar sesión lleva a la página de inicio (`./`) |
| DB | Firestore (multi-tenant) |
| Storage | Firebase Storage `maldito-cafe.firebasestorage.app` (US-EAST1, gratis): imágenes de sección, logos, favicons. Reglas en storage.rules (dueño o superadmin con código de soporte; cross-service a Firestore: la cuenta `service-471022150149@gcp-sa-firebasestorage.iam.gserviceaccount.com` necesita el rol **Firebase Rules Firestore Service Agent**, si falta → storage/unauthorized). CORS del bucket (leer imágenes con fetch, ej. "Quitar fondo"): `cors.json`, se aplica con `node fix-cors.js` |
| Hosting | Firebase Hosting → **`cubierto.menu`** (los dominios `maldito-cafe.*` redirigen por JS; no mostrar "Maldito" en nada visible) |
| Pagos | Mercado Pago (redirect + webhook client-side) |
| Íconos | **Lucide Icons v0.309.0** via jsDelivr CDN |
| Fuentes | Google Fonts, catálogo en `Js/fonts.js` (modernas, clásicas, caligráficas, pizarra, estilo asiático) |

---

## Archivos clave

```
admin.html          Panel del restaurante (tenant) — edita menú, estilos, logo, redes
script.js           Toda la lógica del admin (47KB+)
superadmin.html     Panel del dueño del SaaS (frivasv2388@gmail.com)
dashboard.html      Lista de restaurantes del usuario
Js/dashboard.js     Lógica del dashboard
Js/menu-viewers.js  Menú público (solo lectura, listeners Firestore en tiempo real)
menu.html           Menú público del restaurante
checkout.html       Pantalla de pago / selección de plan
login.html          Login con Google
styles.css          Estilos del admin + superadmin (dark/light mode)
Css/menu-styles.css Estilos del menú público (CSS variables)
Js/theme.js         Toggle dark/light + helper licon() global
Js/firebase-config.js Config de Firebase (compartida)
pedidos.html        Pedidos en mesa (restaurante): tablero/comandera, mesas QR/NFC, config
Js/pedidos.js       Lógica de pedidos.html (impresión desde navegador, QR, Web NFC)
Js/table-ordering.js Carrito del comensal en menu.html (se activa con ?mesa=)
Js/menu-i18n.js     Idioma del menú público (es/en/de/fr): textos fijos con diccionario (t), textos del
                    restaurante traducidos solos por la function translateMenu (Cloud Translation) (tc).
                    Se elige en la guía de bienvenida o en el panel retráctil del borde derecho, a la altura del logo (#mgPanel: se asoma
                    al entrar y se esconde solo; idiomas + "?" para volver a ver la guía)
nfc.html + Js/nfc.js Grabar stickers NFC desde el celular (QR desde Pedidos → Mesas; sin login). Web NFC:
                    graba con overwrite:false y, si ya tiene algo, lo muestra y pregunta; bloqueo permanente opcional;
                    la clave (NTAG PWD) solo con la app NFC Tools. Siempre libera el NFC (si no, Android no lee otros tags)
ayuda.html          Preguntas frecuentes (buscador; #id abre la pregunta, ej. ayuda.html#subir-plan)
terminos.html       Términos y condiciones · privacidad.html  Política de privacidad (Ley 25.326)
                    ← estilos Css/docs.css; Js/docs.js completa el contacto desde appConfig/support.
                    Si cambia cómo funcionan planes, cobros, datos guardados o pedidos, actualizar estos textos.
                    Enlazados desde index (abajo a la derecha), login, checkout y el modal de soporte del dashboard
Js/guide.js         Instructivo paso a paso (botón flotante «Instructivo» + ventana con pasos). Se abre solo la 1ª vez
                    que el DUEÑO entra (localStorage + users/{uid}.guidesSeen.{editor|pedidos}); después, con el botón
Js/guide-steps.js   Textos de cada paso (editor y pedidos; pedidos tiene variante catering). Las imágenes son capturas
                    reales en img/guide/{id}-{n}[c]-{dark|light}.webp: si cambia la pantalla, actualizar texto y captura
                    (y subir GUIDE_IMG_VERSION) · estilos en Css/guide.css
Js/pdf-menu-parser.js Lee la estructura de un menú del texto de un PDF (sin DOM; se puede probar en Node con pdfjs-dist):
                    columnas (franja vertical del medio sin texto, que no sea la de los precios), títulos (letra ≥ 1,3× el cuerpo), productos (negrita
                    más usada), precios, notas sueltas, encabezado (arriba del 1.er título) y pie.
                    Sin negritas (o si quedan precios sueltos) manda el precio (`priceCols`): cada precio se une al texto a su altura y de
                    ahí sale qué letra es nombre, descripción o subtítulo
Js/pdf-import.js    «Importar desde PDF» del editor: PDF.js (jsDelivr) → páginas → parser + colores tomados de la página
                    dibujada en canvas (fondo, columna con fondo propio/arco, color de títulos/productos) + encabezado
                    recortado como PNG sin fondo (logo). Cada página = una hoja (images.sheets) con sus colores, editables en la vista previa. Antes de escribir guarda config/importBackup («Volver al menú anterior»)
functions/index.js  Cloud Functions: OTP, pagos MP, cupones, placeOrder, printerPoll
Js/bulk-prices.js   «Cambiar todos los precios» del editor (+/− % o monto fijo; beneficio opt-in `bulk_prices`): cambia los inputs en
                    pantalla, se deshace ahí mismo y se publica con «Guardar menú» (evento `menusaved`)
functions/chains.js Varios restaurantes por cuenta: límite del plan (restaurantAccess + triggers onPlanChanged / onRestaurantListChanged),
                    copyMenu (copiar menú o precios entre locales) y salesStats. Cliente: Js/chains.js (dashboard)
estadisticas.html + Js/stats.js + Css/stats.css  Ventas de los pedidos desde la mesa: totales, lo más pedido, horarios, locales
functions/billing.js Cálculos de planes, precios, cupones de % y cambios de plan (sin base ni MP). Antes de tocar cobros:
                    `cd functions && npm test` (test/billing.test.js simula Firestore y Mercado Pago)
```

---

## Íconos — Lucide v0.309.0

**IMPORTANTE**: En v0.309.0, `createElement` recibe la **definición** del ícono, no un string.

```javascript
// ✅ Correcto
const def = lucide['Sun'];          // PascalCase lookup
const el  = lucide.createElement(def);

// ❌ Incorrecto — falla silenciosamente
lucide.createElement('sun');
```

El helper `licon(name, size)` en `Js/theme.js` maneja esto automáticamente y es **global** en todas las páginas que carguen theme.js. Para checkout.html (que no carga theme.js) hay una copia local idéntica.

```javascript
licon('sun', 16)          // → SVG string listo para innerHTML
licon('trash-2', 13)      // kebab-case, se convierte a PascalCase internamente
```

**Aliases** (íconos renombrados en versiones más nuevas de Lucide). Ojo: los nombres nuevos NO existen en
v0.309, por eso `licon` prueba el alias y si no existe cae al nombre original:
```javascript
'check-circle-2' → 'circle-check-big'
'x-circle'       → 'circle-x'
'alert-triangle' → 'triangle-alert'
```

Para HTML estático usar `<i data-lucide="name"></i>` + llamar `lucide.createIcons()` en DOMContentLoaded.

---

## Firestore — Estructura multi-tenant

```
restaurants/{restaurantId}/
  productos/          ← items del menú
    {docId}: { nombre, precio, categoria, descripcion, orden, ordenProducto, nota? }
             ← nota: true = aviso suelto (sin precio, letra chica, no se pide desde la mesa; ej. «*Todos los cafés…»);
                          con sub: true es un subtítulo que agrupa a los de abajo (ej. «MALBEC»)

  config/
    styles:      { fontFamily, titleFontFamily, fontSize, titleFontSize,
                   titleColor, textColor, bgPage, bgMenu, headerMode,
                   logoBase64, logoStorageUrl, faviconBase64, faviconStorageUrl,
                   logoSize, logoOpacity, titleAlign / itemAlign ('left'|'center'|'right' → html[data-title-align|data-item-align]), logoPosX (0–100, posición horizontal del logo; 50 = centro → --logo-pos),
                   menuBgPosX / menuBgPosY (0–100, background-position) y menuBgZoom (50–300 %, escala sobre cover)
                     ← encuadre de la imagen de fondo del menú (menuBgFrameCss en script.js = applyMenuBackground del menú),
                   menuLangs: ['en', 'de', 'fr']  ← idiomas además del español (sin el campo: ['en']; [] = solo español).
                                                     Lo respetan el menú (MenuI18n.setAllowed) y translateMenu (403) }
    images:      { (img1..img4 viejos: se migran solos a imageData al abrir el editor),
                   img1_layout, img1_height, img1_flipH,
                   encuadre: img1_pos / img1_posY (anclaje 0–100 = centro del zoom),
                   img1_shiftX / img1_shiftY (desplazamiento en % del recuadro),
                   img1_zoom (20–500, % del alto del recuadro), img1_height (150–900),
                   img1_width (25–70, % de la sección que ocupa la imagen en Texto + Imagen; por defecto 40),
                   img1_mode: text-image | text-text (2 columnas) | image-wide (SOLO imagen a lo ancho; sus productos no se muestran)
                              | text-only (sin imagen, productos a todo el ancho; lo usan las secciones importadas de un PDF),
                   columns: 1 | 2  ← hoja en 2 columnas, cada sección en la suya (sections[].col 0 izq / 1 der). En celular se apilan
                   sheets: [{ title, note, bg, titleColor, textColor, columns, colStyle }, …]  ← hojas, una debajo de la otra ('' = colores
                                                                                     generales); sections[].sheet dice en cuál va cada sección.
                                                                                     Sin el campo: una hoja con columns/colStyle (que siguen siendo los de la 1.ª)
                   colStyle: [{ bg, titleColor, textColor, arch }, …]  ← por columna ('' = colores generales; arch = arco arriba) }
                 ← text-text / image-wide requieren el beneficio opt-in "section_layouts" del plan
    images.sections: [{ key: 'img1', cats: ['CAFÉ DE ESPECIALIDAD'], col: 0 }, { key: 'img5', cats: ['c_lx2k9a', …], col: 1 }, …]
                 ← en el editor se mueven con ▲▼ o arrastrando (mantener presionada la sección o la manija ⠿; initSectionDrag)
                 ← secciones dinámicas EN ORDEN (botón "+" agrega imgN nuevas, nunca reutiliza una clave);
                   cada sección tiene 1+ títulos (cats) con sus productos. Sin este campo (restaurantes
                   anteriores) se arma desde SECCIONES_CONFIG + images.sectionOrder (que se sigue escribiendo)
                 ← imágenes de sección en Storage: restaurants/{id}/section-imgN-{ts}.webp (≤1600 px)
    footer:      { notice, address, socials: [{network, url, color}] }
    importBackup: { at, products, images, styles, footer, categoryTitles, partial }  ← copia previa a «Importar desde PDF»
    categoryTitles: { 'CAFÉ DE ESPECIALIDAD': 'Entradas', c_lx2k9a: 'Pastas', c_x: '' }  ← '' = sin encabezado

  translations/{en|de|fr}: { t: { sha1(texto): traducción }, updatedAt }  ← caché de la function translateMenu

serverState/translationUsage: { month, day, monthChars, dayChars }  ← solo servidor. Tope para no pagar Cloud Translation:
  400 000 caracteres/mes (Google regala 500 000) y 25 000/día (TR_MONTH_CAP / TR_DAY_CAP); al llegar, lo que falta queda en español

users/{uid}/
  { email, displayName, lastLogin, createdAt,
    subscription: { status: trial|active|unpaid|pending_payment|blocked, planType (id de nivel), period,
                    paidUntil, trialEndsAt, trialUsed, scheduled: { planType, period, startsAt }, coupon,
                    mpPaymentId, paidAt, paymentInitiated } }
    ← estado efectivo: subscriptionInfo() en Js/benefits-config.js (= effectiveSub() en functions)

  imageData/{imgN}: { src }       ← cada imagen de sección en SU PROPIO documento (límite 1 MB c/u;
                                     antes iban todas juntas en config/images y MALIK llegó a 1022 KB)
  config/ordering:  { enabled, businessType: 'restaurant'|'catering', approvalMode: 'manual'|'direct', tableSessions, wifiCheck,
                     limits: { enabled, max, period: 'day'|'week'|'hours', hours, message }, pause: { until, message },
                     capacityFullUntil (lo escribe placeOrder al llenarse),
                     geo: {enabled, lat, lng, radius},
                     tables: [{id, label}], printMode: 'browser'|'epson'|'star'|'none', paperWidth,
                     stickerPrint: { perPage: 9|12|20|30, name (% del tamaño), hint, rest } (ventana «Imprimir los QR» de pedidos.html),
                     stickerLogo (bool, solo catering: logo del negocio en el centro del QR),
                     askAddress (solo catering; sin el campo = true): placeOrder exige la dirección → pedidos.deliveryAddress,
                     stickerNfcLogo (bool: los stickers impresos llevan el logo de NFC; solo restaurante) }
  mesas/{tableId}:  { open, openedAt, lastActivityAt, openedBy }  ← "mesa abierta" (vence a las 6 h sin actividad)
  private/ordering: { printerKey, webhookUrl, webhookSecret, counter, counterDay, rate, knownIps }  ← solo dueño
  pedidos/{id}:     { number, mesaId, mesaLabel, items, total, note, customerName,
                     status: pendiente|en_cocina|listo|entregado|rechazado,
                     printStatus: none|queued|printing|printed }  ← los crea solo placeOrder

appConfig/
  coupons:  { list: [{ code, usesMax, usesCount, redeemedBy, active, ...
              descuento: type:'discount', percent (1–90), duration:{value, unit:'months'}, planIds:[] (= todos), expiresAt
              regalo (sin type): planId, period }] }  ← NO legible por clientes; se canjea con la function redeemCoupon
  plans:    { tiers: [{ id, label, monthlyPrice, benefits, recommended }],
              periods: { monthly|quarterly|annual|biennial: { discount, enabled } } }
            ← precio = mensual × meses × (1 − descuento). El formato viejo { list } se convierte solo (normalizePlans)
  support:  { email, whatsapp, hours }  ← botón "Soporte" del dashboard (se edita en el superadmin)
  payments: { mpLinkMonthly, mpLinkQuarterly }  ← legacy, migrar a plans
```

**Estados de suscripción**: `trial` | `active` | `unpaid` | `pending_payment` | `blocked`

paymentQuotes/{id}: { uid, tierId, period, kind: new|renew|upgrade, amount, usedAt, paymentId } ← solo servidor

supportGrants/{restaurantId}: { ownerId, restaurantName, codeHash, createdAt, expiresAt, active, redeemedAt } ← solo servidor
  **Acceso de soporte con código del cliente**: el superadmin NO puede modificar un restaurante ajeno ni ver sus pedidos/private
  salvo que el dueño genere un código (dashboard → Soporte → Dar acceso a soporte; createSupportCode) y el superadmin lo canjee
  (superadmin → "Entrar con código de soporte"; redeemSupportCode). Vale 24 h desde que se genera; revokeSupportCode lo corta.
  Lo exigen las reglas (supportActive) y registerDevice. admin.html sin código = solo lectura aunque la URL no diga readonly;
  con código = "modo soporte" con los beneficios del plan del dueño. Js/support-access.js (cliente).
**Bajas y eliminación segura** (function adminDeleteAccount { uid, action }): "preview" (finanzas: pagos del período,
  parte no usada, arrepentimiento ≤ 10 días del primer pago), "cancelRenewal" (corta el débito en MP; queda en "Bajas" =
  subscription.billing.status 'cancelled'), "delete" (corta el débito → devolución por MP opcional: none|proportional|full,
  del pago más reciente hacia atrás → constancia en accountDeletions → recursiveDelete → borra el login de Firebase Auth, así el email
  queda libre). action "purgeDeletedLogins" (la llama el superadmin al abrir) borra logins de cuentas eliminadas antes de eso. Sin pedido del cliente exige
  confirmEmail (segunda confirmación). Si MP falla, no se borra nada. billingSubs.accountDeleted: un débito tardío va a
  unmatchedPayments (applyRecurringCharge nunca recrea un usuario borrado).

---

## Secciones y categorías

Las 4 secciones iniciales (y sus categorías viejas) siguen en `SECCIONES_CONFIG`, solo como punto de partida
y para los restaurantes que todavía no tienen `config/images.sections`:

```javascript
// En script.js — SECCIONES_CONFIG (copia en Js/menu-viewers.js)
['CAFÉ DE ESPECIALIDAD', 'CAFÉ FRÍO']   → img1
['BEBIDAS', 'EXTRAS']                   → img2
['SALADOS', 'LAMINADOS']                → img3
['DULCES']                              → img4
```

- Las categorías nuevas usan claves `c_xxxx` (`newCatKey()`); la clave es `productos.categoria` y nunca cambia.
- El texto visible está en `config/categoryTitles`. Sin título guardado: las categorías viejas muestran su
  nombre (como siempre) y el editor propone uno genérico (`DEFAULT_TITLES`) si están vacías.
  "Guardar Menú" guarda todos los títulos tal cual se ven en el editor.
- Sin el beneficio `extra_sections` el editor solo muestra img1 e img2; el resto se conserva intacto.

---

## CSS Variables (menu-styles.css)

```css
--main-font-family   /* fuente del cuerpo */
--title-font-family  /* fuente de títulos h2 */
--text-color         /* color productos */
--title-color        /* color títulos */
--primary-color      /* fondo del menú */
--bg-page            /* fondo de página */
--base-font-size     /* tamaño fuente cuerpo */
--title-font-size    /* tamaño fuente títulos (en celular/tablet se escala, ver media queries) */
--title-font-weight  /* 700 o 400 (styles.titleBold) */
--title-font-style   /* normal o italic (styles.titleItalic) */
--logo-size          /* ancho máximo del logo */
--logo-opacity       /* opacidad del logo */
```

---

## Patrones frecuentes

### Guardar un campo de estilo
```javascript
await restRef().collection('config').doc('styles').set({ [key]: value }, { merge: true });
// Helper ya disponible:
await saveStyleField('titleColor', '#7C6C5C');
```

### Guardar un título de categoría
```javascript
await saveCategoryTitle('CAFÉ DE ESPECIALIDAD', 'Mi Café');
```

### Renderizar después de cambio dinámico
`renderSocialsEditor()`, `renderPlans()`, `renderTable()`, `renderStats()` — todas re-renderizan su sección.

### Preview mode (superadmin impersonando cliente)
URL: `admin.html?r={id}&readonly=1`  
CSS: `body.preview-mode` deshabilita todos los controles.
Sin código de soporte vigente (supportGrants) el superadmin queda SIEMPRE en preview mode en restaurantes ajenos.

---

## Auth

- **Superadmin**: `frivasv2388@gmail.com` — único usuario con acceso a `superadmin.html`
- **Tenants**: cualquier cuenta Google con restaurante en Firestore
- El admin verifica `restDoc.data().ownerId === user.uid` (o superadmin bypass)

---

## Light mode

Clase `body.light` agregada por `Js/theme.js` al cargar (lee localStorage).  
Todos los overrides en `styles.css` bajo `body.light .clase { ... }`.  
Los inputs hardcodeados con `background: #111` necesitan override `body.light` para funcionar.

---

## Flujo de pago (Mercado Pago)

**`users/{uid}.subscription` solo la escribe el servidor** (o el superadmin) — las reglas lo bloquean al cliente.

- **Prueba gratis**: 14 días con todo incluido (`startTrial`, una vez por cuenta, la piden dashboard/admin).
  Al vencer, el editor manda al checkout; el menú público sigue visible.
- **Cambios de plan** (`quotePurchase` en functions): sin plan/en prueba/vencido → `new` (en prueba arranca
  al terminar la prueba); activo + nivel más caro → `upgrade` inmediato pagando la diferencia proporcional a los
  días restantes (vencimiento igual; < $100 se aplica sin cobrar); activo + mismo nivel, más barato u otro
  período → `renew`: se suma al final y el cambio queda en `subscription.scheduled` hasta esa fecha.

- **Débito automático** (Mercado Pago Suscripciones / preapproval): altas, renovaciones, downgrades y cambios de
  período van por `subscribe` (con `preview: true` solo cotiza). `billingSubs/{id}` + `subscription.billing`;
  cada alta crea un `preapproval_plan` propio y se vincula por `billingSubs.planMpId` = `preapproval_plan_id`: así el
  cliente paga con **cualquier cuenta de MP** (no volver a POST /preapproval: exige `payer_email` y MP rechaza a quien
  entra con otro email). La espera hasta el primer débito va como `free_trial` en días, que MP cuenta
  desde que se autoriza: si autoriza tarde, `firstChargeAt` corre la prueba/vencimiento hasta ese cobro (1 vez por cuenta, ≤ 15 días; si no, se cancela el link). Las suscripciones viejas se
  vinculan por `external_reference = "uid|s|billingSubId"`. Cada débito aprobado (`applyRecurringCharge`, idempotente por
  `processedPayments/{paymentId}`) extiende `paidUntil` un período. Downgrade con el mismo período = PUT del monto
  del preapproval (rige el próximo débito); cambio de período = preapproval nuevo que arranca al terminar lo pagado
  (al autorizarse se cancela el anterior). Débito fallido → `billing.lastFailureAt`, **5 días de gracia** (GRACE_MS /
  GRACE_DAYS) antes de bloquear la edición. En prueba, el primer débito es el día que termina. `cancelSubscription`
  cancela la renovación (el plan sigue hasta el vencimiento). El webhook de MP tiene que tener activados los temas de
  pagos y de suscripciones (subscription_preapproval y subscription_authorized_payment).
- `createPayment` solo cobra la **diferencia de un upgrade** (pago único) y después ajusta el monto de los débitos.
  Diferencia = (precio del período con el plan nuevo − con el actual) × parte del período que falta. El link vence en 2 h y solo
  admite medios inmediatos. No se puede mejorar con el débito actual sin acreditar (gracia). Un downgrade programado queda sin efecto.
- **Cupón de descuento**: queda en `subscription.discount { code, percent, duration, planIds, from, until }`. La duración corre desde el
  primer cobro con descuento. Cubre **meses enteros** (`durationMonths`: 14 días = 1 mes) y solo esos meses del período (`priceParts`); no se acumula con el descuento por período (rige el mayor).
  `syncBillingAmount` deja en MP el monto del próximo débito después de cada cobro, mejora o canje (así vuelve al precio normal);
  si MP falla, el webhook responde 500 para que MP reintente. La cuenta está duplicada en Js/benefits-config.js (`discountedPrice`).
- **Dar días** (superadmin → Clientes, `grantDays`): extiende la prueba o el vencimiento; a una cuenta sin plan o vencida le reactiva la prueba.
  Con débito automático autorizado no se puede (Mercado Pago cobraría igual en su fecha).
- **Precio pactado**: `billing.monthlyPrice/periodDiscount`. Cambiar los precios de la lista no cambia lo que paga quien ya está suscripto.

1. `checkout.html` llama a `createPayment {planId, period}` (con `preview: true` solo cotiza) → guarda la
   cotización en `paymentQuotes` y crea la preferencia con `external_reference = "uid|q|quoteId"`
2. `mpWebhook` (firma HMAC obligatoria) consulta el pago a la API de MP y aplica la cotización (idempotente:
   la cotización guarda el paymentId; un pago menor o una cotización reusada van a `unmatchedPayments`)
3. Al volver, `checkout.html` llama a `checkPayment` (respaldo del webhook; nunca confía en `?status=`)
4. Pagos que no se pueden asociar quedan en la colección `unmatchedPayments`
5. `mpLink` en los planes es legacy: ya no se usa

## Varios restaurantes y plan para cadenas (functions/chains.js)

- **Límite de restaurantes** (`benefits.restaurants`): si el plan vigente no alcanza, el dueño elige cuáles edita
  (`subscription.keep { ids, at }`, vía `restaurantAccess {keep}`; cambiar la elección cada 30 días; con una baja programada puede elegir antes).
  Sin elección quedan los más antiguos. El servidor escribe en `restaurants/{id}`: **`locked`** (solo lectura: las reglas rechazan
  la edición y placeOrder los pedidos; el menú sigue público y se puede borrar) y **`noOrders`** (el plan no incluye `table_orders`:
  el menú con ?mesa= se muestra sin carrito). El cliente no puede escribir esos campos. Sin plan vigente, `locked` no cambia.
- Beneficios opt-in de cadenas: `multi_menu`, `sales_stats`, `priority_support` (OPT_IN en chains.js = optIn en BENEFITS_CONFIG).
  `tiers[].tagline` = para quién es el plan (se ve en el checkout).
- `copyMenu {from, to, mode: 'prices'|'menu', design}`: los precios se emparejan por nombre + título de sección (los ids de productos
  cambian en cada guardado). El menú completo duplica los archivos de Storage y guarda `config/importBackup` (source: 'copy') en el destino.
- `salesStats {days}`: solo pedidos en_cocina/listo/entregado; días cerrados resumidos en `private/stats_AAAA-MM`.

## Pedidos en mesa (beneficio `table_orders`, opt-in por plan)

- **Catering** (`businessType: 'catering'`): las mesas son clientes ("Pedido de Marcela"), sin verificación de
  presencia; los pedidos llevan `kind: 'catering'`. **Límite y pausa** valen para ambos tipos y los aplica placeOrder
  en la transacción (los rechazados no cuentan); `{hasta}` en el mensaje = fecha de reapertura.
- Nombre del comensal obligatorio (cliente y placeOrder), también en catering: el QR/NFC identifica al cliente o mesa
  (mesaLabel, ej. «Agencia AGP») y el nombre a la persona (customerName, ej. «Juan»). Arranca vacío; se recuerda el último usado.

- URL de mesa: `menu.html?r={id}&mesa={tableId}` (mismo link en QR y sticker NFC)
- `placeOrder` valida plan del dueño, mesa, precios desde Firestore y límite por mesa
- Verificación de presencia, en orden: mesa abierta → mismo Wi-Fi que el tablero (IP registrada por
  `registerDevice` cada 5 min, válida 30 min; IPv6 se compara por prefijo /64) → GPS (solo si lo anterior falla).
  Va directo a cocina si la mesa está abierta, o si el modo es `direct` y se verificó por Wi-Fi/GPS.
  Si no, queda `pendiente`; al aceptarlo el mozo, la mesa se abre.
- La IP del cliente es la ÚLTIMA entrada de X-Forwarded-For (las anteriores las puede falsificar el cliente)
- Comanderas: navegador (cualquier impresora, `--kiosk-printing`), Epson Server Direct Print y
  Star CloudPRNT vía `printerPoll?r=&k=&t=epson|star`, y webhook firmado para POS (`onOrderWritten`)

---

## Gotchas conocidos

- `licon()` puede devolver `''` si el ícono no existe — fallar silenciosamente está intencional
- `textContent` borra íconos SVG — usar `innerHTML` para restaurar contenido con íconos
- `lucide.createIcons()` solo procesa `<i data-lucide>` existentes al momento del call
- Tipografías: catálogo único en `Js/fonts.js` (FONT_GROUPS). El editor arma los selectores y carga todas; el menú
  público descarga solo las elegidas (`loadMenuFonts`). Para sumar una fuente, agregarla ahí (no en los HTML)
- `SECCIONES_CONFIG` también existe en `Js/menu-viewers.js` (copia local para el menú público)
- El helper `licon` es global vía `theme.js`, pero `checkout.html` tiene su propia copia (no carga theme.js)
