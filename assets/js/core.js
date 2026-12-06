/* I WANT IT — Lógica común: catálogo, carrito, animaciones, cursor, modales y notificaciones. */
(function () {
  'use strict';
  var d = document, w = window;
  var ICONS = w.IWI_ICONS || {};
  var reduced = w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = w.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var CART_KEY = 'iwi_cart_v1';
  var IWI = w.IWI = w.IWI || {};
  IWI.reduced = reduced;
  IWI.finePointer = finePointer;

  /* ---------------- utilidades ---------------- */
  var nf = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0, minimumFractionDigits: 0 });
  IWI.fmt = function (n) { return nf.format(n || 0).replace(/\s/g, ' '); };
  IWI.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  IWI.$ = function (sel, root) { return (root || d).querySelector(sel); };
  IWI.$$ = function (sel, root) { return Array.prototype.slice.call((root || d).querySelectorAll(sel)); };

  /* ---------------- catálogo ---------------- */
  var catalogPromise;
  IWI.catalog = function () {
    if (!catalogPromise) {
      catalogPromise = fetch('/data/products.json', { cache: 'no-cache' }).then(function (r) {
        if (!r.ok) throw new Error('catalog');
        return r.json();
      }).then(function (data) {
        data.byId = {};
        data.products.forEach(function (p) { data.byId[p.id] = p; });
        if (data.config) {
          w.IWI_CONFIG.whatsapp = data.config.whatsapp || w.IWI_CONFIG.whatsapp;
          w.IWI_CONFIG.instagram = data.config.instagram || w.IWI_CONFIG.instagram;
        }
        return data;
      });
    }
    return catalogPromise;
  };
  IWI.minPrice = function (p) {
    if (p.variants && p.variants.length) return Math.min.apply(null, p.variants.map(function (v) { return v.price; }));
    return p.price;
  };
  IWI.unitPrice = function (p, variantId) {
    if (p.variants && p.variants.length) {
      var v = p.variants.filter(function (x) { return x.id === variantId; })[0] || p.variants[0];
      return { price: v.price, compareAt: v.compareAt || null, label: v.label };
    }
    return { price: p.price, compareAt: p.compareAt || null, label: null };
  };

  /* ---------------- carrito ---------------- */
  function readCart() {
    try { var c = JSON.parse(localStorage.getItem(CART_KEY) || '[]'); return Array.isArray(c) ? c : []; } catch (e) { return []; }
  }
  function writeCart(items) {
    try { localStorage.setItem(CART_KEY, JSON.stringify(items)); } catch (e) { /* modo privado */ }
    d.dispatchEvent(new CustomEvent('cart:change', { detail: items }));
  }
  function keyOf(it) { return [it.id, it.variant || '', it.size || '', it.color || ''].join('|'); }
  IWI.cart = {
    items: readCart,
    count: function () { return readCart().reduce(function (s, i) { return s + i.qty; }, 0); },
    add: function (item) {
      var items = readCart(), k = keyOf(item), found = null;
      items.forEach(function (i) { if (keyOf(i) === k) found = i; });
      var max = (IWI.data && IWI.data.config && IWI.data.config.maxQtyPerItem) || 10;
      if (found) found.qty = Math.min(max, found.qty + (item.qty || 1));
      else items.push({ id: item.id, variant: item.variant || null, size: item.size || null, color: item.color || null, qty: Math.min(max, item.qty || 1) });
      writeCart(items);
    },
    setQty: function (k, qty) {
      var max = (IWI.data && IWI.data.config && IWI.data.config.maxQtyPerItem) || 10;
      var items = readCart().map(function (i) { if (keyOf(i) === k) i.qty = Math.max(1, Math.min(max, qty)); return i; });
      writeCart(items);
    },
    remove: function (k) { writeCart(readCart().filter(function (i) { return keyOf(i) !== k; })); },
    clear: function () { writeCart([]); },
    key: keyOf,
    // Calcula totales con el catálogo (solo para mostrar: el servidor recalcula siempre)
    quote: function (data) {
      var items = readCart().filter(function (i) { return data.byId[i.id]; });
      var lines = items.map(function (i) {
        var p = data.byId[i.id], u = IWI.unitPrice(p, i.variant);
        return { key: keyOf(i), item: i, product: p, unit: u.price, variantLabel: u.label, total: u.price * i.qty };
      });
      var subtotal = lines.reduce(function (s, l) { return s + l.total; }, 0);
      var ship = data.config.shipping || {};
      var shipping = subtotal === 0 ? 0 : (subtotal >= ship.freeShippingFrom ? 0 : ship.flatRate);
      return { lines: lines, subtotal: subtotal, shipping: shipping, total: subtotal + shipping, freeFrom: ship.freeShippingFrom };
    }
  };

  function optsText(l) {
    return [l.variantLabel, l.item.size ? 'Talla ' + l.item.size : null, l.item.color].filter(Boolean).join(' · ');
  }
  IWI.optsText = optsText;

  /* ---------------- drawer del carrito ---------------- */
  var drawer, overlay, lastFocus;
  function renderCart() {
    var countEl = d.getElementById('cartCount');
    var n = IWI.cart.count();
    if (countEl) { countEl.textContent = n; countEl.classList.toggle('has-items', n > 0); }
    if (!IWI.data) return;
    var q = IWI.cart.quote(IWI.data);
    var body = d.getElementById('drawerBody'), foot = d.getElementById('drawerFoot'), meter = d.getElementById('shipMeter');
    var dc = d.getElementById('drawerCount');
    if (dc) dc.textContent = n ? '(' + n + ')' : '';
    if (!body) return;
    if (!q.lines.length) {
      body.innerHTML = '<div class="empty"><img class="empty__bag" src="/assets/img/brand/bag.svg" alt="" width="64" height="83"><h4>Tu carrito está vacío</h4><p>Lo quieres, lo tienes. Empieza por aquí:</p><a class="btn btn--gold" href="/tienda">Ver la tienda ' + ICONS.arrow + '</a></div>';
      foot.innerHTML = ''; meter.style.display = 'none';
      return;
    }
    meter.style.display = '';
    var missing = Math.max(0, q.freeFrom - q.subtotal);
    meter.innerHTML = (missing > 0 ? 'Te faltan <b>' + IWI.fmt(missing) + '</b> para el <b>envío gratis</b>' : '¡Genial! Tu pedido tiene <b>envío gratis</b> ✦') +
      '<div class="ship-meter__bar"><i style="transform:scaleX(' + Math.min(1, q.subtotal / q.freeFrom).toFixed(3) + ')"></i></div>';
    body.innerHTML = q.lines.map(function (l) {
      return '<div class="line" data-key="' + IWI.esc(l.key) + '">' +
        '<a href="/producto?id=' + l.product.id + '"><img src="' + l.product.images[0] + '" alt="" width="84" height="105" loading="lazy"></a>' +
        '<div><a class="line__name" href="/producto?id=' + l.product.id + '">' + IWI.esc(l.product.name) + '</a><div class="line__opts">' + IWI.esc(optsText(l)) + '</div>' +
          '<div class="qty"><button data-q="-1" aria-label="Quitar uno">−</button><span>' + l.item.qty + '</span><button data-q="1" aria-label="Agregar uno">+</button></div></div>' +
        '<div><div class="line__price">' + IWI.fmt(l.total) + '</div><button class="line__remove" data-remove>Quitar</button></div>' +
      '</div>';
    }).join('');
    foot.innerHTML = '<div class="totals"><div><span>Subtotal</span><span>' + IWI.fmt(q.subtotal) + '</span></div>' +
      '<div><span>Envío</span><span>' + (q.shipping ? IWI.fmt(q.shipping) : 'Gratis') + '</span></div>' +
      '<div class="total"><span>Total</span><span>' + IWI.fmt(q.total) + '</span></div></div>' +
      '<a class="btn btn--gold btn--block" href="/checkout">Finalizar compra ' + ICONS.arrow + '</a>' +
      '<p style="text-align:center;margin-top:12px;font-size:12px;color:var(--muted)">Pago seguro con Wompi · Nequi · PSE · Tarjetas</p>';
  }
  IWI.renderCart = renderCart;

  IWI.openCart = function () {
    drawer = drawer || d.getElementById('drawer'); overlay = overlay || d.getElementById('overlay');
    if (!drawer) return;
    lastFocus = d.activeElement;
    drawer.classList.add('is-open'); overlay.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    d.body.classList.add('no-scroll');
    if (IWI.lenis) IWI.lenis.stop();
    setTimeout(function () { drawer.focus(); }, 50);
  };
  IWI.closeCart = function () {
    if (!drawer) return;
    drawer.classList.remove('is-open'); overlay.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    d.body.classList.remove('no-scroll');
    if (IWI.lenis) IWI.lenis.start();
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  };

  function bindCart() {
    var btn = d.getElementById('cartBtn');
    if (btn) btn.addEventListener('click', IWI.openCart);
    d.addEventListener('click', function (e) {
      var t = e.target;
      if (t.closest('[data-close-drawer]') || t.id === 'overlay') { IWI.closeCart(); closeModal(); }
      var line = t.closest('.line');
      if (line) {
        var k = line.getAttribute('data-key');
        var qb = t.closest('[data-q]');
        if (qb) {
          var item = IWI.cart.items().filter(function (i) { return IWI.cart.key(i) === k; })[0];
          if (item) { var nq = item.qty + Number(qb.getAttribute('data-q')); if (nq < 1) IWI.cart.remove(k); else IWI.cart.setQty(k, nq); }
        }
        if (t.closest('[data-remove]')) {
          line.style.transition = 'opacity .3s, transform .3s'; line.style.opacity = '0'; line.style.transform = 'translateX(30px)';
          setTimeout(function () { IWI.cart.remove(k); }, 260);
        }
      }
    });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape') { IWI.closeCart(); closeModal(); closeMenu(); } });
    d.addEventListener('cart:change', function () {
      renderCart();
      var c = d.getElementById('cartCount');
      if (c) { c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
    });
    w.addEventListener('storage', function (e) { if (e.key === CART_KEY) renderCart(); });
  }

  /* ---------------- toasts ---------------- */
  IWI.toast = function (o) {
    var box = d.getElementById('toasts');
    if (!box) return;
    var el = d.createElement('div');
    el.className = 'toast';
    el.innerHTML = (o.img ? '<img src="' + o.img + '" alt="">' : '') + '<div><b>' + IWI.esc(o.title || '') + '</b>' + (o.text ? '<span class="muted">' + IWI.esc(o.text) + '</span>' : '') + '</div>' + (o.action ? '<a href="#" data-act>' + IWI.esc(o.action) + '</a>' : '');
    box.appendChild(el);
    if (o.action && o.onAction) el.querySelector('[data-act]').addEventListener('click', function (e) { e.preventDefault(); o.onAction(); el.remove(); });
    setTimeout(function () { el.classList.add('out'); setTimeout(function () { el.remove(); }, 420); }, o.ms || 3800);
  };

  IWI.addToCart = function (p, state) {
    IWI.cart.add({ id: p.id, variant: state.variant, size: state.size, color: state.color, qty: state.qty || 1 });
    var u = IWI.unitPrice(p, state.variant);
    IWI.toast({ title: 'Agregado al carrito', text: p.name + (u.label ? ' · ' + u.label : '') + (state.size ? ' · Talla ' + state.size : ''), img: p.images[0], action: 'Ver carrito', onAction: IWI.openCart });
  };

  /* ---------------- opciones de producto (presentación / talla / color) ---------------- */
  IWI.defaultState = function (p) {
    return { variant: p.variants && p.variants.length ? p.variants[0].id : null, size: null, color: p.colors && p.colors.length ? p.colors[0].name : null, qty: 1 };
  };
  IWI.optionsHTML = function (p, st) {
    var h = '';
    if (p.variants && p.variants.length) {
      h += '<div class="opt-group"><div class="opt-label">Presentación <b data-show="variant">' + IWI.esc((p.variants.filter(function (v) { return v.id === st.variant; })[0] || {}).label || '') + '</b></div><div class="opts">' +
        p.variants.map(function (v) { return '<button type="button" class="opt" data-opt="variant" data-val="' + v.id + '" aria-pressed="' + (v.id === st.variant) + '">' + IWI.esc(v.label) + ' <small>' + IWI.fmt(v.price) + '</small></button>'; }).join('') + '</div></div>';
    }
    if (p.colors && p.colors.length) {
      h += '<div class="opt-group"><div class="opt-label">Color <b data-show="color">' + IWI.esc(st.color || '') + '</b></div><div class="opts">' +
        p.colors.map(function (c) { return '<button type="button" class="opt opt--color" data-opt="color" data-val="' + IWI.esc(c.name) + '" aria-pressed="' + (c.name === st.color) + '" aria-label="' + IWI.esc(c.name) + '" style="--c:' + c.hex + '"><i></i></button>'; }).join('') + '</div></div>';
    }
    if (p.sizes && p.sizes.length) {
      h += '<div class="opt-group"><div class="opt-label">Talla <b data-show="size">' + IWI.esc(st.size || 'Elige tu talla') + '</b></div><div class="opts">' +
        p.sizes.map(function (s) { return '<button type="button" class="opt" data-opt="size" data-val="' + s + '" aria-pressed="' + (s === st.size) + '">' + s + '</button>'; }).join('') + '</div><div class="opt-error" data-size-error></div></div>';
    }
    return h;
  };
  IWI.bindOptions = function (root, p, st, onChange) {
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-opt]');
      if (!b || !root.contains(b)) return;
      var k = b.getAttribute('data-opt'), v = b.getAttribute('data-val');
      st[k] = v;
      IWI.$$('[data-opt="' + k + '"]', root).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      var show = IWI.$('[data-show="' + k + '"]', root);
      if (show) show.textContent = k === 'variant' ? (p.variants.filter(function (x) { return x.id === v; })[0] || {}).label : v;
      if (k === 'size') { var er = IWI.$('[data-size-error]', root); if (er) er.textContent = ''; }
      if (onChange) onChange(st, k);
    });
  };
  IWI.validateState = function (root, p, st) {
    if (p.sizes && p.sizes.length && !st.size) {
      var er = IWI.$('[data-size-error]', root);
      if (er) er.textContent = 'Elige tu talla para continuar.';
      var g = IWI.$('[data-opt="size"]', root);
      if (g && g.parentNode.animate) g.parentNode.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(0)' }], { duration: 360 });
      return false;
    }
    return true;
  };
  IWI.priceHTML = function (p, variantId, cls) {
    var u = IWI.unitPrice(p, variantId);
    var save = u.compareAt ? Math.round((1 - u.price / u.compareAt) * 100) : 0;
    return '<div class="' + (cls || 'pdp__price') + '"><span>' + IWI.fmt(u.price) + '</span>' + (u.compareAt ? '<s>' + IWI.fmt(u.compareAt) + '</s><span class="save">-' + save + '%</span>' : '') + '</div>';
  };

  /* ---------------- tarjetas de producto ---------------- */
  IWI.cardHTML = function (p, i) {
    var min = IWI.minPrice(p);
    var hasRange = p.variants && p.variants.length > 1;
    var cmp = p.variants && p.variants.length ? p.variants[0].compareAt : p.compareAt;
    var badges = (p.badges || []).map(function (b) { return '<span class="badge">' + IWI.esc(b) + '</span>'; }).join('');
    if (cmp) badges += '<span class="badge badge--sale">Oferta</span>';
    var sw = p.colors ? '<div class="swatches">' + p.colors.map(function (c) { return '<i style="background:' + c.hex + '" title="' + IWI.esc(c.name) + '"></i>'; }).join('') + '</div>' : '';
    return '<article class="card" data-reveal style="--d:' + ((i || 0) % 4 * 0.08) + 's">' +
      '<div class="card__mwrap"><a class="card__media" href="/producto?id=' + p.id + '" data-cursor="Ver" aria-label="' + IWI.esc(p.name) + '">' +
        '<img class="main" src="' + p.images[0] + '" alt="' + IWI.esc(p.name) + '" width="900" height="1125" loading="lazy" decoding="async">' +
        (p.images[1] ? '<img class="alt" src="' + p.images[1] + '" alt="" width="900" height="1125" loading="lazy" decoding="async">' : '') +
        '<span class="card__glare"></span>' +
        (badges ? '<span class="badges">' + badges + '</span>' : '') +
      '</a>' +
      '<button class="card__quick" data-quick="' + p.id + '" aria-label="Compra rápida: ' + IWI.esc(p.name) + '">' + ICONS.cart + '<span>Compra rápida</span></button></div>' +
      '<div class="card__info"><div><a class="card__name" href="/producto?id=' + p.id + '">' + IWI.esc(p.name) + '</a><div class="card__type">' + IWI.esc(p.type) + ' · ' + IWI.esc(p.gender) + '</div></div>' +
        '<div class="price">' + (hasRange ? '<small>Desde</small>' : '') + IWI.fmt(min) + (cmp ? '<s>' + IWI.fmt(cmp) + '</s>' : '') + '</div></div>' + sw +
    '</article>';
  };
  IWI.enhanceCards = function (root) {
    IWI.observeReveals(root);
    if (!finePointer || reduced) return;
    IWI.$$('.card__mwrap', root).forEach(function (m) {
      if (m._tilt) return; m._tilt = true;
      var raf;
      m.addEventListener('pointermove', function (e) {
        var r = m.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(function () {
          m.style.transform = 'perspective(900px) rotateY(' + ((x - .5) * 8).toFixed(2) + 'deg) rotateX(' + ((.5 - y) * 8).toFixed(2) + 'deg)';
          m.style.setProperty('--gx', (x * 100).toFixed(1) + '%'); m.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
        });
      });
      m.addEventListener('pointerleave', function () { cancelAnimationFrame(raf); m.style.transition = 'transform .7s cubic-bezier(.16,1,.3,1)'; m.style.transform = ''; setTimeout(function () { m.style.transition = ''; }, 700); });
    });
  };

  /* ---------------- modal (compra rápida y mensajes) ---------------- */
  var modalEl;
  function ensureModal() {
    if (modalEl) return modalEl;
    modalEl = d.createElement('div');
    modalEl.className = 'modal'; modalEl.setAttribute('role', 'dialog'); modalEl.setAttribute('aria-modal', 'true');
    modalEl.innerHTML = '<div class="modal__bg" data-close-modal></div><div class="modal__box" data-lenis-prevent><button class="icon-btn modal__close" data-close-modal aria-label="Cerrar">' + ICONS.close + '</button><div class="modal__content"></div></div>';
    d.body.appendChild(modalEl);
    modalEl.addEventListener('click', function (e) { if (e.target.closest('[data-close-modal]')) closeModal(); });
    return modalEl;
  }
  function openModal(html, small) {
    var m = ensureModal();
    m.classList.toggle('modal--sm', !!small);
    m.querySelector('.modal__content').innerHTML = html;
    lastFocus = d.activeElement;
    requestAnimationFrame(function () { m.classList.add('is-open'); });
    d.body.classList.add('no-scroll'); if (IWI.lenis) IWI.lenis.stop();
    setTimeout(function () { var f = m.querySelector('.modal__close'); if (f) f.focus(); }, 60);
    return m;
  }
  function closeModal() {
    if (!modalEl || !modalEl.classList.contains('is-open')) return;
    modalEl.classList.remove('is-open');
    d.body.classList.remove('no-scroll'); if (IWI.lenis) IWI.lenis.start();
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  IWI.openModal = openModal; IWI.closeModal = closeModal;

  IWI.quickView = function (id) {
    var p = IWI.data && IWI.data.byId[id];
    if (!p) return;
    var st = IWI.defaultState(p);
    var m = openModal('<div class="qv"><div class="qv__media"><img src="' + p.images[0] + '" alt="' + IWI.esc(p.name) + '"></div>' +
      '<div class="qv__info"><span class="eyebrow">' + IWI.esc(p.type) + '</span><h3 class="h-m">' + IWI.esc(p.name) + '</h3><div data-price>' + IWI.priceHTML(p, st.variant) + '</div>' +
      '<p class="muted">' + IWI.esc(p.short) + '</p><div data-opts style="display:grid;gap:18px">' + IWI.optionsHTML(p, st) + '</div>' +
      '<button class="btn btn--gold btn--block" data-add>Agregar al carrito ' + ICONS.cart + '</button>' +
      '<a class="link-u" href="/producto?id=' + p.id + '" style="align-self:flex-start">Ver detalles</a></div></div>');
    var box = m.querySelector('.qv__info');
    IWI.bindOptions(box, p, st, function () { box.querySelector('[data-price]').innerHTML = IWI.priceHTML(p, st.variant); });
    box.querySelector('[data-add]').addEventListener('click', function () {
      if (!IWI.validateState(box, p, st)) return;
      IWI.addToCart(p, st); closeModal();
    });
  };
  d.addEventListener('click', function (e) {
    var q = e.target.closest('[data-quick]');
    if (q) { e.preventDefault(); IWI.quickView(q.getAttribute('data-quick')); }
  });

  /* ---------------- header y menú ---------------- */
  function closeMenu() {
    if (!d.body.classList.contains('menu-open')) return;
    d.body.classList.remove('menu-open');
    var t = d.getElementById('menuToggle'); if (t) { t.setAttribute('aria-expanded', 'false'); t.setAttribute('aria-label', 'Abrir menú'); }
    var mm = d.getElementById('mmenu'); if (mm) mm.setAttribute('aria-hidden', 'true');
    if (IWI.lenis) IWI.lenis.start();
  }
  function bindHeader() {
    var hdr = d.getElementById('hdr'), t = d.getElementById('menuToggle'), mm = d.getElementById('mmenu');
    if (t) t.addEventListener('click', function () {
      var open = !d.body.classList.contains('menu-open');
      if (!open) return closeMenu();
      d.body.classList.add('menu-open'); t.setAttribute('aria-expanded', 'true'); t.setAttribute('aria-label', 'Cerrar menú'); mm.setAttribute('aria-hidden', 'false');
      if (IWI.lenis) IWI.lenis.stop();
    });
    if (mm) mm.addEventListener('click', function (e) { if (e.target.closest('a')) closeMenu(); });
    var lastY = 0, ticking = false;
    function onScroll() {
      var y = w.scrollY || 0;
      if (hdr) {
        hdr.classList.toggle('is-solid', y > 40);
        var hide = y > 320 && y > lastY + 2 && !d.body.classList.contains('menu-open');
        if (y < lastY - 2 || y < 320) hide = false;
        if (Math.abs(y - lastY) > 2) { hdr.classList.toggle('is-hidden', hide); d.body.classList.toggle('hdr-visible', !hide && y > 40); }
      }
      lastY = y; ticking = false;
    }
    w.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    onScroll();
    // enlaces #contacto con scroll suave
    d.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a) return;
      var id = a.getAttribute('href').slice(1); var target = id && d.getElementById(id);
      if (target) { e.preventDefault(); if (IWI.lenis) IWI.lenis.scrollTo(target, { offset: -20 }); else target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); }
    });
  }

  /* ---------------- scroll suave (Lenis + GSAP) ---------------- */
  function initSmooth() {
    if (w.gsap && w.ScrollTrigger) w.gsap.registerPlugin(w.ScrollTrigger);
    if (reduced || !w.Lenis || d.body.hasAttribute('data-no-lenis')) return;
    var lenis = IWI.lenis = new w.Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true });
    if (w.gsap && w.ScrollTrigger) {
      lenis.on('scroll', w.ScrollTrigger.update);
      w.gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
      w.gsap.ticker.lagSmoothing(0);
    } else {
      (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(0);
    }
  }

  /* ---------------- revelados ---------------- */
  var io;
  IWI.observeReveals = function (root) {
    var els = IWI.$$('[data-reveal]:not(.is-in), .img-reveal:not(.is-in)', root);
    if (reduced || !('IntersectionObserver' in w)) { els.forEach(function (e) { e.classList.add('is-in'); }); return; }
    io = io || new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach(function (e) { io.observe(e); });
  };

  /* ---------------- cursor y botones magnéticos ---------------- */
  function initCursor() {
    if (!finePointer || reduced) return;
    var c = d.querySelector('.cursor'), dot = d.querySelector('.cursor-dot'), label = c && c.querySelector('.cursor__label');
    if (!c) return;
    var x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y, shown = false;
    w.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      x = e.clientX; y = e.clientY;
      dot.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      if (!shown) { shown = true; d.documentElement.classList.add('has-cursor'); cx = x; cy = y; }
    });
    d.addEventListener('mouseleave', function () { d.documentElement.classList.remove('has-cursor'); shown = false; });
    (function loop() { cx += (x - cx) * 0.18; cy += (y - cy) * 0.18; c.style.transform = 'translate(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px)'; requestAnimationFrame(loop); })();
    d.addEventListener('pointerover', function (e) {
      var lab = e.target.closest('[data-cursor]');
      var hov = e.target.closest('a, button, [role="button"], input, select, textarea, label');
      c.classList.toggle('is-label', !!lab);
      c.classList.toggle('is-hover', !lab && !!hov);
      if (lab) label.textContent = lab.getAttribute('data-cursor');
    });
    w.addEventListener('pointerdown', function () { c.classList.add('is-down'); });
    w.addEventListener('pointerup', function () { c.classList.remove('is-down'); });
  }
  IWI.magnetic = function (root) {
    if (!finePointer || reduced) return;
    IWI.$$('[data-magnetic]', root).forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var mx = (e.clientX - r.left - r.width / 2) * 0.28, my = (e.clientY - r.top - r.height / 2) * 0.35;
        el.style.transform = 'translate(' + mx.toFixed(1) + 'px,' + my.toFixed(1) + 'px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  };

  /* ---------------- newsletter ---------------- */
  function bindNewsletter() {
    IWI.$$('[data-newsletter]').forEach(function (f) {
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var input = f.querySelector('input[type=email]'), note = f.parentNode.querySelector('.form-note'), btn = f.querySelector('button');
        var email = (input.value || '').trim();
        function say(msg, ok) { if (note) { note.textContent = msg; note.className = 'form-note ' + (ok ? 'ok' : 'err'); } }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return say('Escribe un correo válido.', false);
        btn.classList.add('is-loading');
        fetch('/api/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email }) })
          .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; }); })
          .then(function (res) {
            if (res.ok) { say('¡Listo! Te avisaremos de lanzamientos y ofertas.', true); input.value = ''; }
            else if (res.status === 503) say('La lista de correos se activa muy pronto. Mientras tanto, síguenos en Instagram.', false);
            else say(res.j.error || 'No pudimos registrar tu correo.', false);
          })
          .catch(function () { say('Sin conexión. Intenta de nuevo.', false); })
          .then(function () { btn.classList.remove('is-loading'); });
      });
    });
  }

  function applyConfigLinks() {
    var cfg = w.IWI_CONFIG;
    IWI.$$('[data-wa]').forEach(function (a) { a.href = a.href.replace(/wa\.me\/\d+/, 'wa.me/' + cfg.whatsapp); });
    IWI.$$('[data-ig]').forEach(function (a) { a.href = 'https://instagram.com/' + cfg.instagram; if (/^@/.test(a.textContent)) a.textContent = '@' + cfg.instagram; });
  }

  /* ---------------- inicio ---------------- */
  function init() {
    initSmooth();
    bindHeader();
    bindCart();
    initCursor();
    IWI.magnetic();
    bindNewsletter();
    IWI.observeReveals();
    renderCart();
    IWI.ready = IWI.catalog().then(function (data) {
      IWI.data = data;
      applyConfigLinks();
      renderCart();
      return data;
    }).catch(function (err) { console.error('No se pudo cargar el catálogo', err); throw err; });
    d.dispatchEvent(new CustomEvent('iwi:init'));
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
})();
