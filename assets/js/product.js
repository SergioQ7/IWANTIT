/* I WANT IT — Página de producto: galería con zoom, opciones, compra y productos relacionados. */
(function () {
  'use strict';
  var d = document, w = window, IWI = w.IWI, ICONS = w.IWI_ICONS;
  var id = new URLSearchParams(location.search).get('id');

  function notFound() {
    d.getElementById('pdp').innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:60px 0"><h1 class="h-l">Producto no encontrado</h1><p class="lead" style="margin:16px auto 26px">Puede que ya no esté disponible.</p><a class="btn btn--gold" href="/tienda">Ir a la tienda</a></div>';
    d.getElementById('relatedSec').remove();
  }

  IWI.ready.then(function (data) {
    var p = data.byId[id];
    if (!p) return notFound();
    var cat = (data.categories.filter(function (c) { return c.id === p.category; })[0] || {}).name || 'Tienda';
    var st = IWI.defaultState(p);
    d.title = p.name + ' · I WANT IT';
    var md = d.querySelector('meta[name="description"]'); if (md) md.setAttribute('content', p.short + ' Envío a toda Colombia.');
    var cc = d.getElementById('crumbCat'); cc.textContent = cat; cc.href = '/tienda?cat=' + p.category;
    d.getElementById('crumbName').textContent = p.name;

    /* Galería */
    var thumbs = d.getElementById('thumbs'), main = d.getElementById('mainImg'), mainImg = main.querySelector('img');
    mainImg.src = p.images[0]; mainImg.alt = p.name;
    thumbs.innerHTML = p.images.map(function (src, i) { return '<button aria-label="Imagen ' + (i + 1) + '" aria-current="' + (i === 0) + '" data-i="' + i + '"><img src="' + src + '" alt="" loading="lazy"></button>'; }).join('');
    thumbs.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      thumbs.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-current', String(x === b)); });
      mainImg.style.opacity = '0';
      setTimeout(function () { mainImg.src = p.images[+b.getAttribute('data-i')]; mainImg.onload = function () { mainImg.style.opacity = '1'; }; }, 180);
    });
    if (IWI.finePointer) {
      main.addEventListener('pointerenter', function () { main.classList.add('is-zoom'); });
      main.addEventListener('pointerleave', function () { main.classList.remove('is-zoom'); });
      main.addEventListener('pointermove', function (e) {
        var r = main.getBoundingClientRect();
        main.style.setProperty('--zx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
        main.style.setProperty('--zy', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
      });
    } else {
      main.addEventListener('click', function () { main.classList.toggle('is-zoom'); });
    }

    /* Información */
    var ship = data.config.shipping;
    var notes = p.notes ? '<div><div class="opt-label" style="margin-bottom:10px">Pirámide olfativa</div><div class="notes">' +
      '<div class="note"><small>Salida</small><span>' + IWI.esc(p.notes.salida) + '</span></div>' +
      '<div class="note"><small>Corazón</small><span>' + IWI.esc(p.notes.corazon) + '</span></div>' +
      '<div class="note"><small>Fondo</small><span>' + IWI.esc(p.notes.fondo) + '</span></div></div></div>' : '';
    var badges = (p.badges || []).map(function (b) { return '<span class="badge">' + IWI.esc(b) + '</span>'; }).join(' ');
    var info = d.getElementById('info');
    info.innerHTML =
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' + badges + '</div>' +
      '<div><span class="pdp__type">' + IWI.esc(p.type) + ' · ' + IWI.esc(p.gender) + '</span><h1 style="margin-top:8px">' + IWI.esc(p.name) + '</h1></div>' +
      '<div data-price>' + IWI.priceHTML(p, st.variant) + '</div>' +
      '<p class="pdp__short">' + IWI.esc(p.short) + '</p>' +
      '<div data-opts style="display:grid;gap:22px">' + IWI.optionsHTML(p, st) + '</div>' +
      '<div class="pdp__buy"><div class="qty" aria-label="Cantidad"><button data-qty="-1" aria-label="Menos">−</button><span id="qtyVal">1</span><button data-qty="1" aria-label="Más">+</button></div>' +
        '<button class="btn btn--gold btn--block" id="addBtn">Agregar al carrito ' + ICONS.cart + '</button></div>' +
      '<button class="btn btn--block" id="buyNow">Comprar ahora</button>' +
      '<div class="pdp__perks">' +
        '<div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg><span>Envío ' + (ship.flatRate ? IWI.fmt(ship.flatRate) : '') + ' · <b style="color:var(--text)">gratis desde ' + IWI.fmt(ship.freeShippingFrom) + '</b> · ' + IWI.esc(ship.estimate) + '</span></div>' +
        '<div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg><span>Paga seguro con Nequi, PSE, tarjetas o Bancolombia (Wompi)</span></div>' +
        '<div>' + ICONS.wa.replace('<svg', '<svg style="width:20px;height:20px;color:var(--gold)"') + '<a data-wa href="https://wa.me/' + w.IWI_CONFIG.whatsapp + '?text=' + encodeURIComponent('Hola, tengo una pregunta sobre ' + p.name) + '" target="_blank" rel="noopener" style="text-decoration:underline;text-underline-offset:3px">¿Dudas? Pregúntanos por WhatsApp</a></div>' +
      '</div>' + notes +
      '<div class="acc">' +
        '<details open><summary>Descripción</summary><div class="acc__body"><p>' + IWI.esc(p.description) + '</p></div></details>' +
        (p.details && p.details.length ? '<details><summary>Detalles</summary><div class="acc__body"><ul>' + p.details.map(function (x) { return '<li>' + IWI.esc(x) + '</li>'; }).join('') + '</ul></div></details>' : '') +
        '<details><summary>Envíos y cambios</summary><div class="acc__body"><p>Enviamos a toda Colombia en ' + IWI.esc(ship.estimate) + '. Envío gratis en compras desde ' + IWI.fmt(ship.freeShippingFrom) + '. Si necesitas un cambio, escríbenos. <a class="link-u" href="/politicas#cambios" style="margin-top:10px">Ver políticas</a></p></div></details>' +
      '</div>';

    var qty = 1, qtyEl = d.getElementById('qtyVal'), max = data.config.maxQtyPerItem || 10;
    function refreshPrice() {
      info.querySelector('[data-price]').innerHTML = IWI.priceHTML(p, st.variant);
      d.getElementById('sbPrice').textContent = IWI.fmt(IWI.unitPrice(p, st.variant).price);
    }
    IWI.bindOptions(info, p, st, refreshPrice);
    info.addEventListener('click', function (e) {
      var b = e.target.closest('[data-qty]'); if (!b) return;
      qty = Math.max(1, Math.min(max, qty + Number(b.getAttribute('data-qty')))); qtyEl.textContent = qty;
    });
    function add() {
      if (!IWI.validateState(info, p, st)) { info.querySelector('[data-opts]').scrollIntoView({ behavior: 'smooth', block: 'center' }); return false; }
      st.qty = qty; IWI.addToCart(p, st); return true;
    }
    d.getElementById('addBtn').addEventListener('click', add);
    d.getElementById('buyNow').addEventListener('click', function () { if (add()) location.href = '/checkout'; });

    /* Barra fija en móvil */
    var sb = d.getElementById('stickyBuy');
    d.getElementById('sbName').textContent = p.name;
    refreshPrice();
    d.getElementById('sbBtn').addEventListener('click', add);
    var addBtn = d.getElementById('addBtn');
    if ('IntersectionObserver' in w) new IntersectionObserver(function (en) {
      var on = !en[0].isIntersecting && en[0].boundingClientRect.top < 0;
      sb.classList.toggle('is-on', on); d.body.classList.toggle('has-sticky-buy', on);
    }).observe(addBtn);

    /* Datos estructurados (SEO) */
    var ld = d.createElement('script'); ld.type = 'application/ld+json';
    ld.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.short, image: p.images.map(function (s) { return location.origin + s; }), brand: { '@type': 'Brand', name: 'I WANT IT' },
      offers: { '@type': 'Offer', priceCurrency: 'COP', price: IWI.minPrice(p), availability: 'https://schema.org/InStock', url: location.href } });
    d.head.appendChild(ld);

    /* Relacionados: misma categoría primero y un toque de la otra */
    var same = data.products.filter(function (x) { return x.id !== p.id && x.category === p.category; });
    var other = data.products.filter(function (x) { return x.category !== p.category && x.featured; });
    var rel = same.slice(0, 3).concat(other.slice(0, 1));
    var rg = d.getElementById('related');
    rg.innerHTML = rel.map(IWI.cardHTML).join('');
    IWI.enhanceCards(rg);
  }).catch(notFound);
})();
