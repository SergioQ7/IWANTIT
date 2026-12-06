/* I WANT IT — Estructura común (barra de anuncios, header, menú, carrito, footer).
   Se carga sin "defer" justo después de <body> para que el header aparezca sin parpadeos. */
(function () {
  'use strict';
  var d = document;
  d.documentElement.classList.remove('no-js');
  d.documentElement.classList.add('js');

  var ICONS = {
    bag: '<svg viewBox="0 0 175 220" fill="none" stroke-linecap="round" stroke-linejoin="round"><defs><linearGradient id="bagG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6e3a6"/><stop offset=".45" stop-color="#d4af6a"/><stop offset="1" stop-color="#8a6a2f"/></linearGradient></defs><g stroke="url(#bagG)" stroke-width="9"><path pathLength="1" d="M12 48 L117 73 L117 210 L10 185 Q8 120 12 48 Z"/><path pathLength="1" d="M117 73 L163 52 L163 188 L117 210"/><path pathLength="1" d="M12 48 L62 39 L163 52"/><path pathLength="1" d="M57 58 C58 30 74 24 84 24 C96 24 102 40 101 67"/><path pathLength="1" d="M97 40 C99 18 110 12 121 12 C134 12 140 25 140 48"/></g></svg>',
    cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7h14l-1.2 12.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 7Z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16M14 6l6 6-6 6"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm0 18.15h-.01a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.23 8.23 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 0 1 2.41 5.83c0 4.54-3.7 8.23-8.23 8.23Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43s.17-.25.25-.41c.08-.17.04-.31-.02-.43s-.56-1.34-.76-1.84c-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.23.25-.86.85-.86 2.07s.89 2.4 1.01 2.56c.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.16-.47-.28Z"/></svg>',
    ig: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg>'
  };
  window.IWI_ICONS = ICONS;

  var cfg = window.IWI_CONFIG = window.IWI_CONFIG || { whatsapp: '573244440081', instagram: 'iwantit_killa' };
  var path = location.pathname.replace(/\/+$/, '') || '/';
  var qs = new URLSearchParams(location.search);
  var cat = qs.get('cat');
  function cur(href) {
    var h = href.split('?');
    var hp = h[0];
    var hc = h[1] ? new URLSearchParams(h[1]).get('cat') : null;
    if (hp === '/') return path === '/' || path === '/index' ? ' aria-current="page"' : '';
    if (path === hp || path === hp + '.html') return (hc || null) === (cat || null) ? ' aria-current="page"' : '';
    return '';
  }
  var nav = [['/', 'Inicio'], ['/tienda?cat=perfumes', 'Perfumes'], ['/tienda?cat=camisas', 'Camisas'], ['/tienda', 'Tienda']];
  var navHTML = nav.map(function (n) { return '<a href="' + n[0] + '"' + cur(n[0]) + '>' + n[1] + '</a>'; }).join('') + '<a href="#contacto">Contacto</a>';

  var msgs = ['Envío a toda Colombia', 'Envío gratis desde $250.000', 'Paga con Nequi, PSE, tarjetas y Bancolombia', 'Pago 100% seguro con Wompi', '¿Lo quieres? Lo tienes'];
  var track = '';
  for (var i = 0; i < 2; i++) track += msgs.map(function (m) { return '<span>' + m + '</span>'; }).join('');

  var top =
    '<a class="skip" href="#main">Saltar al contenido</a>' +
    '<div class="announce" role="region" aria-label="Anuncios"><div class="announce__track">' + track + '</div></div>' +
    '<header class="hdr" id="hdr"><div class="wrap hdr__in">' +
      '<div class="hdr__left"><nav class="nav" aria-label="Principal">' + navHTML + '</nav>' +
        '<button class="icon-btn menu-toggle" id="menuToggle" aria-label="Abrir menú" aria-expanded="false" aria-controls="mmenu"><span></span><span></span><span></span></button></div>' +
      '<a class="brand" href="/" aria-label="I WANT IT, inicio"><span class="brand__bag">' + ICONS.bag + '</span><span class="brand__name">I WANT IT</span></a>' +
      '<div class="hdr__actions">' +
        '<a class="icon-btn" href="/tienda?buscar=1" aria-label="Buscar productos">' + ICONS.search + '</a>' +
        '<button class="icon-btn" id="cartBtn" aria-label="Abrir carrito" aria-controls="drawer">' + ICONS.cart + '<b class="cart-count" id="cartCount">0</b></button>' +
      '</div>' +
    '</div></header>' +
    '<div class="mmenu" id="mmenu" aria-hidden="true">' +
      '<nav aria-label="Menú móvil">' +
        '<a class="big" href="/">Inicio</a>' +
        '<a class="big" href="/tienda?cat=perfumes">Perfumes <span class="accent">fragancias</span></a>' +
        '<a class="big" href="/tienda?cat=camisas">Camisas <span class="accent">estilo</span></a>' +
        '<a class="big" href="/tienda">Tienda</a>' +
        '<a class="big" href="#contacto">Contacto</a>' +
      '</nav>' +
      '<div class="mmenu__foot"><a data-wa href="https://wa.me/' + cfg.whatsapp + '">WhatsApp</a><a data-ig href="https://instagram.com/' + cfg.instagram + '" target="_blank" rel="noopener">Instagram</a><a href="/politicas">Políticas</a></div>' +
    '</div>' +
    '<div class="overlay" id="overlay"></div>' +
    '<aside class="drawer" id="drawer" aria-label="Carrito de compras" aria-hidden="true" tabindex="-1">' +
      '<div class="drawer__head"><h3>Tu carrito <span id="drawerCount"></span></h3><button class="icon-btn" data-close-drawer aria-label="Cerrar carrito">' + ICONS.close + '</button></div>' +
      '<div class="ship-meter" id="shipMeter"></div>' +
      '<div class="drawer__body" id="drawerBody" data-lenis-prevent></div>' +
      '<div class="drawer__foot" id="drawerFoot"></div>' +
    '</aside>' +
    '<div class="cursor" aria-hidden="true"><span class="cursor__label"></span></div><div class="cursor-dot" aria-hidden="true"></div>' +
    '<div class="toasts" id="toasts" aria-live="polite"></div>' +
    '<a class="wa-float" data-wa href="https://wa.me/' + cfg.whatsapp + '?text=' + encodeURIComponent('Hola I WANT IT 👋 Quiero más información') + '" target="_blank" rel="noopener" aria-label="Escríbenos por WhatsApp">' + ICONS.wa + '</a>';

  var s = d.currentScript;
  s.insertAdjacentHTML('beforebegin', top);

  function footer() {
    var el = d.getElementById('site-footer');
    if (!el) return;
    el.outerHTML =
      '<footer class="ftr" id="contacto"><div class="wrap">' +
        '<div class="ftr__grid">' +
          '<div class="ftr__brand"><a class="brand" href="/" style="justify-self:start"><span class="brand__bag">' + ICONS.bag + '</span><span class="brand__name">I WANT IT</span></a>' +
            '<p>Perfumes y camisas con actitud. Lo quieres, lo tienes: compra fácil, paga seguro y recibe en toda Colombia.</p>' +
            '<div class="social"><a data-ig href="https://instagram.com/' + cfg.instagram + '" target="_blank" rel="noopener" aria-label="Instagram">' + ICONS.ig + '</a><a data-wa href="https://wa.me/' + cfg.whatsapp + '" target="_blank" rel="noopener" aria-label="WhatsApp">' + ICONS.wa + '</a></div></div>' +
          '<div><h5>Tienda</h5><ul><li><a href="/tienda?cat=perfumes">Perfumes</a></li><li><a href="/tienda?cat=camisas">Camisas</a></li><li><a href="/tienda?orden=nuevos">Nuevos</a></li><li><a href="/tienda">Ver todo</a></li></ul></div>' +
          '<div><h5>Ayuda</h5><ul><li><a href="/politicas#envios">Envíos</a></li><li><a href="/politicas#cambios">Cambios y devoluciones</a></li><li><a href="/politicas#terminos">Términos y condiciones</a></li><li><a href="/politicas#privacidad">Privacidad</a></li></ul></div>' +
          '<div><h5>Contacto</h5><ul><li><a data-wa href="https://wa.me/' + cfg.whatsapp + '" target="_blank" rel="noopener">WhatsApp</a></li><li><a data-ig href="https://instagram.com/' + cfg.instagram + '" target="_blank" rel="noopener">@' + cfg.instagram + '</a></li><li><a href="/politicas#pagos">Pagos seguros con Wompi</a></li></ul></div>' +
        '</div>' +
        '<div class="ftr__big" aria-hidden="true">I WANT IT</div>' +
        '<div class="ftr__bottom"><span>© <span data-year></span> I WANT IT · Hecho en Colombia</span><span>Pagos procesados por Wompi · <a href="/politicas">Políticas</a></span></div>' +
      '</div></footer>';
    var y = d.querySelector('[data-year]');
    if (y) y.textContent = new Date().getFullYear();
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', footer); else footer();
})();
