# I WANT IT · Tienda en línea

Tienda de perfumes y camisas con pasarela de pagos para Colombia (**Wompi**), hecha en HTML/CSS/JS
sin frameworks y con funciones serverless de **Vercel**.

- Página de inicio con video, animación 3D que se mueve con el scroll, marquees, galería horizontal y microinteracciones (GSAP, ScrollTrigger, SplitText y Lenis).
- Tienda con filtros, búsqueda y orden; página de producto con zoom, tallas, colores y presentaciones.
- Carrito lateral con barra de “envío gratis”, compra rápida y notificaciones.
- Checkout con datos de envío para Colombia (departamentos, tipos de documento) y pago con Wompi:
  **Nequi, PSE, tarjetas, Botón Bancolombia, Daviplata y corresponsales**.
- Página de estado del pago, webhook de eventos, panel privado de pedidos (`/admin`) y políticas legales.

## Estructura

```
index.html, tienda.html, producto.html, checkout.html, pedido.html, politicas.html, admin.html, 404.html
assets/css/styles.css          Estilos (negro + dorado)
assets/js/                     layout.js (header/footer), core.js (carrito, animaciones), una por página
assets/img/products/           Fotos de producto (900×1125, WEBP)
assets/seq/                    144 cuadros de la animación del scroll
assets/video/                  Video del inicio (MP4 + WEBM, escritorio y móvil)
data/products.json             CATÁLOGO: productos, precios, envío, WhatsApp e Instagram
data/colombia.json             Departamentos y tipos de documento
api/checkout.js                Crea el pedido, recalcula el total y firma el pago (firma de integridad)
api/transaction.js             Consulta el estado del pago en Wompi (con la llave privada)
api/webhook.js                 Recibe los eventos de Wompi y verifica el checksum
api/orders.js                  Lista de pedidos para /admin (protegida con ADMIN_KEY)
api/subscribe.js, status.js    Newsletter y modo de pagos
tools/dev-server.mjs           Servidor local que imita Vercel
tools/test-api.mjs             Pruebas de firmas y precios
tools/studio/                  Estudio 3D con el que se renderizaron los perfumes
tools/logo/                    Tu logo original y los scripts que lo pasan a vector (logo, favicon, imagen para redes)
```

## Probar en tu computador

```bash
npm install
npm run dev        # http://localhost:3000
npm run test:api   # pruebas de la lógica de pagos
```

Sin llaves de Wompi la tienda funciona en **modo demostración**: el cliente completa el checkout y
envía el pedido por WhatsApp.

## Activar los pagos con Wompi (paso a paso)

1. Crea tu cuenta de comercio en **https://comercios.wompi.co** (es gratis; solo pagas comisión por venta).
2. En el panel ve a **Desarrolladores → Llaves del API** y copia las llaves de **pruebas (sandbox)**:
   llave pública (`pub_test_…`), llave privada (`prv_test_…`), secreto de integridad (`test_integrity_…`)
   y secreto de eventos (`test_events_…`).
3. En **Vercel → tu proyecto → Settings → Environment Variables** agrega:

   | Variable | Valor |
   | --- | --- |
   | `WOMPI_PUBLIC_KEY` | llave pública |
   | `WOMPI_PRIVATE_KEY` | llave privada |
   | `WOMPI_INTEGRITY_SECRET` | secreto de integridad |
   | `WOMPI_EVENTS_SECRET` | secreto de eventos |
   | `ADMIN_KEY` | una clave larga que tú inventes (mínimo 12 caracteres) para entrar a `/admin` |
   | `SITE_URL` | (opcional) tu dominio, p. ej. `https://iwantit.com.co` |

   Nunca compartas estas llaves por chat ni las subas al repositorio.
4. En Wompi, **Desarrolladores → URL de eventos**, pon: `https://TU-DOMINIO/api/webhook`
   (hazlo tanto en pruebas como en producción).
5. Para guardar los pedidos: **Vercel → Storage → Create → Blob**, conéctalo al proyecto
   (agrega `BLOB_READ_WRITE_TOKEN` automáticamente).
6. Vuelve a desplegar (Deployments → Redeploy). El checkout mostrará “Modo de pruebas”.

**Datos de prueba (sandbox):** tarjeta `4242 4242 4242 4242` (aprobada) o `4111 1111 1111 1111`
(rechazada), cualquier fecha futura y CVC; Nequi `3991111111` (aprobado) / `3992222222` (rechazado);
PSE: elige “Banco que aprueba”.

**Pasar a producción:** cuando Wompi apruebe tu comercio, reemplaza las 4 variables por las llaves
de producción (`pub_prod_…`, `prv_prod_…`, `prod_integrity_…`, `prod_events_…`) y vuelve a desplegar.

### Seguridad del pago
- El navegador nunca define el precio: el servidor recalcula el total desde `data/products.json`.
- El monto se firma con el secreto de integridad (SHA-256), así nadie puede alterarlo.
- Los eventos del webhook se validan con el checksum de Wompi y se comparan con el monto del pedido.
- La llave privada solo se usa en el servidor.

## Editar productos

Todo el catálogo está en `data/products.json`:

- `config`: WhatsApp (`573244440081`), Instagram, costo de envío (`flatRate`), envío gratis desde (`freeShippingFrom`).
- Cada producto: `id`, `name`, `category` (`perfumes` o `camisas`), `price`, `variants` (presentaciones con su
  precio), `sizes`, `colors`, `images`, `badges`, `featured`, `short`, `description`, `notes`, `details`.
- Para una oferta agrega `compareAt` (precio anterior) al producto o a la presentación.
- Imágenes: 900×1125 px (proporción 4:5) en `assets/img/products/`.

> ⚠️ Los productos, precios y fotos actuales son **de demostración**. Reemplázalos por los tuyos
> antes de vender. Completa también los datos entre corchetes en `politicas.html`
> (razón social, NIT, correo), que Wompi revisa al aprobar el comercio.

## Créditos de imágenes

- Logo: el logo original de I WANT IT, vectorizado en `assets/img/brand/` (`logo.svg` completo,
  `logo-h.svg` horizontal para el encabezado, `bag.svg`, `wordmark.svg`). Para regenerarlo:
  `python3 tools/logo/trace_logo.py && node tools/logo/build.cjs`.
- Perfumes, video y animación: renders 3D originales hechos para esta tienda (`tools/studio`).
- Fotos de camisas y lookbook: [Unsplash](https://unsplash.com) (licencia Unsplash, uso comercial permitido).
  IDs: 1581655353564-df123a1eb820, 1574180566232-aaad1b5b8450, 1571455786673-9d9d6c194f90,
  1618354691373-d851c5c3a990, 1622519407650-3df9883f76a5, 1586363104862-3a5e2ab60d99,
  1604695573706-53170668f6a6, 1596755094514-f87e34085b2c, 1603252109303-2751441dd157,
  1598033129183-c4f50c736f10, 1617127365659-c47fa864d8bc, 1607345366928-199ea26cfe3e,
  1633966887768-64f9a867bdba, 1622470953794-aa9c70b0fb9d, 1602810318383-e386cc2a3ccf,
  1489987707025-afc232f7ea0f, 1523381210434-271e8be1f52b, 1586790170083-2f9ceadc732d,
  1503341504253-dff4815485f1
  (`https://images.unsplash.com/photo-<ID>`).
- Tipografías: Montserrat y Cormorant Garamond (SIL Open Font License).
- Animación: GSAP (licencia estándar gratuita) y Lenis (MIT).
