/* I WANT IT — Checkout: formulario, validación y pago con Wompi (Widget con respaldo a Web Checkout). */
(function () {
  'use strict';
  var d = document, w = window, IWI = w.IWI;
  var form = d.getElementById('coForm'), payBtn = d.getElementById('payBtn'), alertBox = d.getElementById('coAlert');
  var SAVE_KEY = 'iwi_customer_v1';
  var CITIES = {
    'Amazonas': ['Leticia'], 'Antioquia': ['Medellín', 'Bello', 'Envigado', 'Itagüí', 'Sabaneta', 'Rionegro', 'La Estrella', 'Apartadó'], 'Arauca': ['Arauca'],
    'Atlántico': ['Barranquilla', 'Soledad', 'Malambo', 'Puerto Colombia'], 'Bogotá D.C.': ['Bogotá'], 'Bolívar': ['Cartagena', 'Magangué', 'Turbaco'],
    'Boyacá': ['Tunja', 'Duitama', 'Sogamoso'], 'Caldas': ['Manizales', 'La Dorada', 'Chinchiná'], 'Caquetá': ['Florencia'], 'Casanare': ['Yopal'],
    'Cauca': ['Popayán', 'Santander de Quilichao'], 'Cesar': ['Valledupar', 'Aguachica'], 'Chocó': ['Quibdó'], 'Córdoba': ['Montería', 'Cereté', 'Lorica'],
    'Cundinamarca': ['Soacha', 'Chía', 'Zipaquirá', 'Facatativá', 'Fusagasugá', 'Mosquera', 'Madrid', 'Funza', 'Cajicá', 'Girardot'], 'Guainía': ['Inírida'],
    'Guaviare': ['San José del Guaviare'], 'Huila': ['Neiva', 'Pitalito', 'Garzón'], 'La Guajira': ['Riohacha', 'Maicao'], 'Magdalena': ['Santa Marta', 'Ciénaga'],
    'Meta': ['Villavicencio', 'Acacías', 'Granada'], 'Nariño': ['Pasto', 'Ipiales', 'Tumaco'], 'Norte de Santander': ['Cúcuta', 'Ocaña', 'Pamplona', 'Villa del Rosario'],
    'Putumayo': ['Mocoa'], 'Quindío': ['Armenia', 'Calarcá'], 'Risaralda': ['Pereira', 'Dosquebradas', 'Santa Rosa de Cabal'], 'San Andrés y Providencia': ['San Andrés'],
    'Santander': ['Bucaramanga', 'Floridablanca', 'Girón', 'Piedecuesta', 'Barrancabermeja', 'San Gil'], 'Sucre': ['Sincelejo'], 'Tolima': ['Ibagué', 'Espinal'],
    'Valle del Cauca': ['Cali', 'Palmira', 'Buenaventura', 'Tuluá', 'Jamundí', 'Yumbo', 'Cartago', 'Buga'], 'Vaupés': ['Mitú'], 'Vichada': ['Puerto Carreño']
  };

  d.addEventListener('click', function (e) { if (e.target.closest('[data-open-cart]')) { e.preventDefault(); IWI.openCart(); } });

  function el(id) { return d.getElementById(id); }
  function setError(name, msg) {
    var input = form.elements[name]; if (!input) return;
    var f = input.closest('.field'); if (!f) return;
    f.classList.toggle('has-error', !!msg);
    var e = f.querySelector('.err'); if (e) e.textContent = msg || '';
  }
  function showAlert(msg) {
    alertBox.innerHTML = msg ? '<div class="alert alert--err" role="alert">' + IWI.esc(msg) + '</div>' : '';
    if (msg) alertBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  /* Resumen del pedido */
  function renderSummary() {
    if (!IWI.data) return;
    var q = IWI.cart.quote(IWI.data);
    var empty = !q.lines.length;
    el('coEmpty').hidden = !empty; form.hidden = empty;
    if (empty) return;
    el('sumCount').textContent = '(' + IWI.cart.count() + ')';
    el('sumLines').innerHTML = q.lines.map(function (l) {
      return '<div class="sum-line"><div class="sum-line__img"><img src="' + l.product.images[0] + '" alt=""><b>' + l.item.qty + '</b></div>' +
        '<div><strong>' + IWI.esc(l.product.name) + '</strong><small>' + IWI.esc(IWI.optsText(l)) + '</small></div><div class="line__price">' + IWI.fmt(l.total) + '</div></div>';
    }).join('');
    el('sumSub').textContent = IWI.fmt(q.subtotal);
    el('sumShip').textContent = q.shipping ? IWI.fmt(q.shipping) : 'Gratis';
    el('sumTotal').textContent = IWI.fmt(q.total);
    var missing = q.freeFrom - q.subtotal;
    el('sumFree').textContent = missing > 0 ? 'Agrega ' + IWI.fmt(missing) + ' más y el envío es gratis.' : '';
  }

  /* Formulario: listas, datos guardados y validación en vivo */
  function fillSelects(co) {
    el('legalIdType').innerHTML = co.tiposDocumento.map(function (t) { return '<option value="' + t.id + '">' + IWI.esc(t.label) + '</option>'; }).join('');
    el('department').innerHTML = '<option value="">Selecciona…</option>' + co.departamentos.map(function (x) { return '<option>' + IWI.esc(x) + '</option>'; }).join('');
    el('department').addEventListener('change', function () {
      var list = CITIES[this.value] || [];
      el('cities').innerHTML = list.map(function (c) { return '<option value="' + IWI.esc(c) + '">'; }).join('');
      if (this.value === 'Bogotá D.C.' && !el('city').value) el('city').value = 'Bogotá';
    });
    try {
      var saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (saved) Object.keys(saved).forEach(function (k) { if (form.elements[k] && saved[k]) form.elements[k].value = saved[k]; });
      if (saved && saved.department) el('department').dispatchEvent(new Event('change'));
    } catch (e) {}
  }
  var rules = {
    fullName: function (v) { return v.trim().length >= 5 && /\s/.test(v.trim()) ? '' : 'Escribe tu nombre y apellido.'; },
    email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Correo electrónico inválido.'; },
    phone: function (v) { return /^3\d{9}$/.test(v.replace(/\D/g, '')) ? '' : 'Celular de 10 dígitos que empiece por 3.'; },
    legalId: function (v) { return v.replace(/[^0-9A-Za-z]/g, '').length >= 5 ? '' : 'Número de documento inválido.'; },
    department: function (v) { return v ? '' : 'Elige un departamento.'; },
    city: function (v) { return v.trim().length >= 3 ? '' : 'Escribe la ciudad o municipio.'; },
    address: function (v) { return v.trim().length >= 6 ? '' : 'Escribe la dirección completa.'; }
  };
  Object.keys(rules).forEach(function (k) {
    var input = form.elements[k];
    input.addEventListener('blur', function () { if (input.value) setError(k, rules[k](input.value)); });
    input.addEventListener('input', function () { if (input.closest('.field').classList.contains('has-error')) setError(k, rules[k](input.value)); });
  });
  el('phone').addEventListener('input', function () {
    var v = this.value.replace(/\D/g, '').slice(0, 10);
    this.value = v.replace(/^(\d{3})(\d{0,3})(\d{0,4}).*/, function (_, a, b, c) { return [a, b, c].filter(Boolean).join(' '); });
  });

  function collect() {
    var f = form.elements;
    return {
      customer: { fullName: f.fullName.value, email: f.email.value, phone: f.phone.value.replace(/\D/g, ''), legalIdType: f.legalIdType.value, legalId: f.legalId.value },
      shipping: { department: f.department.value, city: f.city.value, address: f.address.value, details: f.details.value, notes: f.notes.value }
    };
  }

  /* Wompi */
  function loadWidget() {
    if (w.WidgetCheckout) return Promise.resolve();
    return new Promise(function (res, rej) {
      var s = d.createElement('script');
      s.src = 'https://checkout.wompi.co/widget.js';
      s.onload = function () { w.WidgetCheckout ? res() : rej(new Error('widget')); };
      s.onerror = function () { rej(new Error('widget')); };
      d.head.appendChild(s);
      setTimeout(function () { rej(new Error('timeout')); }, 9000);
    });
  }
  function webCheckoutUrl(p) {
    var q = [
      ['public-key', p.publicKey], ['currency', p.currency], ['amount-in-cents', p.amountInCents], ['reference', p.reference],
      ['signature:integrity', p.signature.integrity], ['redirect-url', p.redirectUrl],
      ['customer-data:email', p.customerData.email], ['customer-data:full-name', p.customerData.fullName],
      ['customer-data:phone-number', p.customerData.phoneNumber], ['customer-data:phone-number-prefix', p.customerData.phoneNumberPrefix],
      ['customer-data:legal-id', p.customerData.legalId], ['customer-data:legal-id-type', p.customerData.legalIdType],
      ['shipping-address:address-line-1', p.shippingAddress.addressLine1], ['shipping-address:address-line-2', p.shippingAddress.addressLine2],
      ['shipping-address:country', p.shippingAddress.country], ['shipping-address:region', p.shippingAddress.region], ['shipping-address:city', p.shippingAddress.city],
      ['shipping-address:name', p.shippingAddress.name], ['shipping-address:phone-number', p.shippingAddress.phoneNumber]
    ].filter(function (x) { return x[1] != null && x[1] !== ''; })
      .map(function (x) { return encodeURIComponent(x[0]).replace(/%3A/g, ':') + '=' + encodeURIComponent(x[1]); }).join('&');
    return 'https://checkout.wompi.co/p/?' + q;
  }
  function payWithWompi(res) {
    var p = res.wompi;
    try { sessionStorage.setItem('iwi_pending', JSON.stringify({ reference: res.reference, total: res.quote.total, at: Date.now() })); } catch (e) {}
    return loadWidget().then(function () {
      var checkout = new w.WidgetCheckout({
        currency: p.currency, amountInCents: p.amountInCents, reference: p.reference, publicKey: p.publicKey,
        signature: { integrity: p.signature.integrity }, redirectUrl: p.redirectUrl,
        customerData: p.customerData, shippingAddress: p.shippingAddress
      });
      checkout.open(function (result) {
        var tx = result && result.transaction;
        if (tx && tx.id) location.href = '/pedido?id=' + encodeURIComponent(tx.id);
        else setLoading(false);
      });
      // El widget toma el control; si el cliente lo cierra sin pagar, reactivamos el botón
      setTimeout(function () { setLoading(false); }, 2500);
    }).catch(function () {
      // Si el widget no carga (bloqueador, red), usamos el Web Checkout por redirección
      location.href = webCheckoutUrl(p);
    });
  }

  /* Modo demostración (sin llaves de Wompi): pedido por WhatsApp */
  function demoFlow(res) {
    var q = IWI.cart.quote(IWI.data), data = collect();
    var lines = q.lines.map(function (l) { return '• ' + l.item.qty + ' x ' + l.product.name + (IWI.optsText(l) ? ' (' + IWI.optsText(l) + ')' : '') + ' — ' + IWI.fmt(l.total); });
    var msg = 'Hola I WANT IT 👋 Quiero hacer este pedido:\n\nPedido: ' + res.reference + '\n' + lines.join('\n') +
      '\n\nEnvío: ' + (res.quote.shipping ? IWI.fmt(res.quote.shipping) : 'Gratis') + '\nTotal: ' + IWI.fmt(res.quote.total) +
      '\n\nNombre: ' + data.customer.fullName + '\nCiudad: ' + data.shipping.city + ', ' + data.shipping.department + '\nDirección: ' + data.shipping.address + (data.shipping.details ? ' — ' + data.shipping.details : '');
    var url = 'https://wa.me/' + (res.whatsapp || w.IWI_CONFIG.whatsapp) + '?text=' + encodeURIComponent(msg);
    var m = IWI.openModal(
      '<span class="eyebrow">Pedido ' + IWI.esc(res.reference) + '</span>' +
      '<h3 class="h-m" style="margin:14px 0 12px">¡Casi <span class="accent gold-text">listo!</span></h3>' +
      '<p class="muted">Los pagos en línea se están activando. Mientras tanto, envíanos tu pedido por WhatsApp y te confirmamos disponibilidad y el link de pago.</p>' +
      '<div class="totals" style="margin:20px 0"><div class="total"><span>Total</span><span>' + IWI.fmt(res.quote.total) + '</span></div></div>' +
      '<a class="btn btn--gold btn--block" id="waOrder" href="' + url + '" target="_blank" rel="noopener">Enviar pedido por WhatsApp</a>' +
      '<p class="muted" style="font-size:12px;margin-top:14px;text-align:center">Modo demostración: aún no se configuran las llaves de Wompi.</p>', true);
    m.querySelector('#waOrder').addEventListener('click', function () { setTimeout(function () { IWI.cart.clear(); IWI.closeModal(); location.href = '/'; }, 600); });
  }

  function setLoading(on) { payBtn.classList.toggle('is-loading', on); payBtn.disabled = on; }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    showAlert('');
    var data = collect(), first = null, bad = false;
    Object.keys(rules).forEach(function (k) {
      var m = rules[k](form.elements[k].value); setError(k, m);
      if (m && !first) first = form.elements[k];
      if (m) bad = true;
    });
    if (bad) { first.focus(); first.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    if (!el('terms').checked) { showAlert('Debes aceptar los términos y la política de datos para continuar.'); return; }
    var items = IWI.cart.items();
    if (!items.length) return renderSummary();
    try {
      var keep = { fullName: data.customer.fullName, email: data.customer.email, phone: form.elements.phone.value, legalIdType: data.customer.legalIdType, department: data.shipping.department, city: data.shipping.city, address: data.shipping.address, details: data.shipping.details };
      localStorage.setItem(SAVE_KEY, JSON.stringify(keep));
    } catch (er) {}
    setLoading(true);
    fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: items, customer: data.customer, shipping: data.shipping }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, status: r.status, j: j }; }); })
      .then(function (res) {
        if (!res.ok) {
          setLoading(false);
          if (res.j.fields) Object.keys(res.j.fields).forEach(function (k) { setError(k, res.j.fields[k]); });
          showAlert(res.j.error || 'No pudimos iniciar el pago. Intenta de nuevo.');
          return;
        }
        if (res.j.mode === 'demo') { setLoading(false); return demoFlow(res.j); }
        return payWithWompi(res.j);
      })
      .catch(function () { setLoading(false); showAlert('Sin conexión. Revisa tu internet e intenta de nuevo.'); });
  });

  /* Aviso de modo de pagos */
  fetch('/api/status').then(function (r) { return r.json(); }).then(function (s) {
    var box = el('modeNote');
    if (s.payments === 'sandbox') box.innerHTML = '<div class="sandbox-note"><b>Modo de pruebas (sandbox):</b> no se cobra dinero real. Tarjeta aprobada: <b>4242 4242 4242 4242</b> (cualquier fecha futura y CVC). Nequi aprobado: <b>3991111111</b>. PSE: elige “Banco que aprueba”.</div>';
    else if (s.payments === 'demo') box.innerHTML = '<div class="sandbox-note"><b>Pagos en línea en activación:</b> al continuar registraremos tu pedido y podrás enviarlo por WhatsApp para recibir el link de pago.</div>';
  }).catch(function () {});

  IWI.ready.then(function () {
    renderSummary();
    d.addEventListener('cart:change', renderSummary);
    return fetch('/data/colombia.json').then(function (r) { return r.json(); }).then(fillSelects);
  });
})();
