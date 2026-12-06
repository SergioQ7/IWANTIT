/* I WANT IT — Estado del pedido tras volver de Wompi (consulta /api/transaction). */
(function () {
  'use strict';
  var d = document, w = window, IWI = w.IWI;
  var qs = new URLSearchParams(location.search);
  var txId = qs.get('id');
  var pending = null;
  try { pending = JSON.parse(sessionStorage.getItem('iwi_pending') || 'null'); } catch (e) {}
  var icon = d.getElementById('stIcon'), title = d.getElementById('stTitle'), text = d.getElementById('stText'), eyebrow = d.getElementById('stEyebrow');
  var receipt = d.getElementById('receipt'), actions = d.getElementById('stActions');
  var ICON_OK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
  var ICON_ERR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M7 7l10 10M17 7 7 17"/></svg>';
  var METHODS = { CARD: 'Tarjeta', PSE: 'PSE', NEQUI: 'Nequi', DAVIPLATA: 'Daviplata', BANCOLOMBIA_TRANSFER: 'Botón Bancolombia', BANCOLOMBIA_QR: 'QR Bancolombia', BANCOLOMBIA_BNPL: 'Compra y paga después', BANCOLOMBIA_COLLECT: 'Corresponsal Bancolombia', PCOL: 'Puntos Colombia', SU_PLUS: 'SU+ Pay' };
  var wa = function (msg) { return 'https://wa.me/' + w.IWI_CONFIG.whatsapp + '?text=' + encodeURIComponent(msg); };

  function set(state, eb, t, p) {
    icon.className = 'status__icon ' + state;
    icon.innerHTML = state === 'ok' ? ICON_OK : state === 'err' ? ICON_ERR : '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="1.2" fill="currentColor"/></svg>';
    eyebrow.textContent = eb; title.innerHTML = t; text.textContent = p;
  }
  function showReceipt(tx) {
    var rows = [
      ['Referencia', tx.reference], ['Transacción', tx.id], ['Medio de pago', METHODS[tx.paymentMethodType] || tx.paymentMethodType || '—'],
      ['Valor', IWI.fmt((tx.amountInCents || 0) / 100)], ['Fecha', tx.createdAt ? new Date(tx.createdAt).toLocaleString('es-CO') : '—']
    ];
    var items = tx.order && tx.order.items ? '<div style="margin-top:18px;padding-top:16px;border-top:1px solid var(--line-2)">' + tx.order.items.map(function (l) {
      return '<div style="display:flex;justify-content:space-between;gap:12px;font-size:14px;padding:4px 0"><span>' + l.qty + ' × ' + IWI.esc(l.name) + [l.variant, l.size ? 'Talla ' + l.size : null, l.color].filter(Boolean).map(function (x) { return ' · ' + IWI.esc(x); }).join('') + '</span><b>' + IWI.fmt(l.lineTotal) + '</b></div>';
    }).join('') + '</div>' : '';
    receipt.innerHTML = '<dl>' + rows.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + IWI.esc(r[1]) + '</dd>'; }).join('') + '</dl>' + items;
    receipt.hidden = false;
  }
  function done(tx) {
    if (tx.status === 'APPROVED') {
      var name = tx.order && tx.order.firstName ? ', ' + tx.order.firstName : '';
      set('ok', 'Pago aprobado', '¡Gracias' + IWI.esc(name) + '! <span class="accent gold-text">Ya es tuyo.</span>', 'Recibimos tu pago y estamos preparando tu pedido. Te contactaremos por WhatsApp con la guía de envío.');
      IWI.cart.clear();
      try { sessionStorage.removeItem('iwi_pending'); } catch (e) {}
      actions.innerHTML = '<a class="btn btn--gold" href="/tienda">Seguir comprando</a><a class="btn" data-wa target="_blank" rel="noopener" href="' + wa('Hola I WANT IT, hice el pedido ' + tx.reference + ' y quiero hacerle seguimiento.') + '">Escribir por WhatsApp</a>';
      celebrate();
    } else if (tx.status === 'PENDING') {
      set('wait', 'En proceso', 'Tu pago está <span class="accent gold-text">en proceso</span>', 'Algunos medios (como PSE o corresponsales) tardan unos minutos. Te avisaremos cuando se confirme; puedes revisar esta página más tarde.');
      actions.innerHTML = '<button class="btn" onclick="location.reload()">Actualizar estado</button>';
    } else {
      var reason = tx.statusMessage ? ' Motivo: ' + tx.statusMessage : '';
      set('err', tx.status === 'VOIDED' ? 'Pago anulado' : 'Pago no aprobado', 'El pago <span class="accent gold-text">no se completó</span>', 'No se realizó ningún cobro.' + reason + ' Puedes intentarlo de nuevo con otro medio de pago; tu carrito sigue guardado.');
      actions.innerHTML = '<a class="btn btn--gold" href="/checkout">Intentar de nuevo</a><a class="btn" target="_blank" rel="noopener" href="' + wa('Hola I WANT IT, tuve un problema pagando el pedido ' + tx.reference + '.') + '">Pedir ayuda</a>';
    }
    showReceipt(tx);
  }

  function celebrate() {
    if (IWI.reduced) return;
    var c = d.createElement('canvas'); c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:150';
    d.body.appendChild(c);
    var ctx = c.getContext('2d'), W = c.width = innerWidth, H = c.height = innerHeight, parts = [];
    for (var i = 0; i < 140; i++) parts.push({ x: W / 2, y: H * 0.35, vx: (Math.random() - 0.5) * 14, vy: Math.random() * -14 - 4, s: Math.random() * 5 + 2, r: Math.random() * 6, c: ['#f6e3a6', '#d4af6a', '#9c7a3a', '#f3ece0'][i % 4], life: 0 });
    (function f() {
      ctx.clearRect(0, 0, W, H); var alive = 0;
      parts.forEach(function (p) { p.life++; p.vy += 0.32; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += 0.1; if (p.y < H + 20) alive++; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.globalAlpha = Math.max(0, 1 - p.life / 160); ctx.fillRect(-p.s / 2, -p.s, p.s, p.s * 2); ctx.restore(); });
      if (alive && parts[0].life < 170) requestAnimationFrame(f); else c.remove();
    })();
  }

  var tries = 0;
  function poll() {
    fetch('/api/transaction?id=' + encodeURIComponent(txId)).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; }); })
      .then(function (res) {
        if (res.status === 503) {
          set('wait', 'Pedido recibido', 'Recibimos <span class="accent gold-text">tu pedido</span>', 'Estamos verificando el pago con Wompi. Te confirmaremos por WhatsApp o correo.');
          actions.innerHTML = '<a class="btn btn--gold" href="/">Volver al inicio</a>';
          return;
        }
        if (res.status === 404) {
          if (++tries < 6) return setTimeout(poll, 2500);
          set('err', 'No encontrado', 'No encontramos <span class="accent gold-text">la transacción</span>', 'Si hiciste un pago, escríbenos con tu referencia y lo revisamos.');
          actions.innerHTML = '<a class="btn btn--gold" target="_blank" rel="noopener" href="' + wa('Hola I WANT IT, no veo la confirmación de mi pago. Transacción: ' + txId) + '">Escribir por WhatsApp</a>';
          return;
        }
        if (!res.ok) throw new Error('fail');
        var tx = res.j;
        if (tx.status === 'PENDING' && ++tries < 40) {
          set('wait', 'Verificando', 'Estamos confirmando <span class="accent gold-text">tu pago</span>', tries > 6 ? 'Tu banco está procesando el pago. Esto puede tomar un momento…' : 'Esto toma solo unos segundos. No cierres esta página.');
          return setTimeout(poll, tries < 10 ? 2500 : 5000);
        }
        done(tx);
      })
      .catch(function () {
        if (++tries < 6) return setTimeout(poll, 3000);
        set('err', 'Sin conexión', 'No pudimos <span class="accent gold-text">verificar</span>', 'Revisa tu conexión y actualiza la página.');
        actions.innerHTML = '<button class="btn btn--gold" onclick="location.reload()">Actualizar</button>';
      });
  }

  if (!txId) {
    set('wait', 'Tu pedido', pending ? 'Pedido <span class="accent gold-text">' + IWI.esc(pending.reference) + '</span>' : 'No hay <span class="accent gold-text">pago</span> para mostrar', pending ? 'Si completaste el pago, recibirás la confirmación por correo. Si no, puedes intentarlo de nuevo.' : 'Cuando completes un pago, aquí verás su estado.');
    icon.className = 'status__icon';
    actions.innerHTML = pending ? '<a class="btn btn--gold" href="/checkout">Volver al pago</a>' : '<a class="btn btn--gold" href="/tienda">Ir a la tienda</a>';
  } else {
    poll();
  }
})();
