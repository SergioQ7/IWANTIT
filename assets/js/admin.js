/* I WANT IT — Panel de pedidos (requiere ADMIN_KEY configurada en Vercel). */
(function () {
  'use strict';
  var d = document, IWI = window.IWI;
  var KEY = 'iwi_admin_key';
  var login = d.getElementById('login'), dash = d.getElementById('dash'), rows = d.getElementById('rows');
  var orders = [], filter = '';
  var LABEL = { APPROVED: 'Aprobado', PENDING: 'Pendiente', DECLINED: 'Rechazado', VOIDED: 'Anulado', ERROR: 'Error', REVIEW: 'Revisar' };

  function key() { try { return sessionStorage.getItem(KEY) || ''; } catch (e) { return ''; } }
  function load() {
    return fetch('/api/orders', { headers: { 'x-admin-key': key() } }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; }); })
      .then(function (res) {
        if (!res.ok) {
          if (res.status === 401) try { sessionStorage.removeItem(KEY); } catch (e) {}
          login.hidden = false; dash.hidden = true;
          d.getElementById('loginErr').textContent = res.j.error || 'No autorizado.';
          return;
        }
        login.hidden = true; dash.hidden = false;
        var j = res.j;
        d.getElementById('statusRow').innerHTML =
          '<span class="pill ' + (j.payments === 'production' ? 'ok' : j.payments === 'sandbox' ? 'warn' : 'err') + '">Pagos: ' + ({ production: 'Producción', sandbox: 'Pruebas (sandbox)', demo: 'Sin configurar' }[j.payments]) + '</span>' +
          '<span class="pill ' + (j.webhook ? 'ok' : 'err') + '">Webhook: ' + (j.webhook ? 'configurado' : 'falta WOMPI_EVENTS_SECRET') + '</span>' +
          '<span class="pill ' + (j.storage ? 'ok' : 'err') + '">Pedidos guardados: ' + (j.storage ? 'sí (Vercel Blob)' : 'no (conecta un Blob store)') + '</span>' +
          '<span class="pill">' + j.orders.length + ' pedidos</span>';
        orders = j.orders; render();
      });
  }
  function render() {
    var list = orders.filter(function (o) { return !filter || o.status === filter || (filter === 'DECLINED' && /DECLINED|ERROR|VOIDED/.test(o.status)); });
    if (!list.length) { rows.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:40px;color:var(--muted)">No hay pedidos todavía.</td></tr>'; return; }
    rows.innerHTML = list.map(function (o, i) {
      var c = o.customer || {}, s = o.shippingAddress || {};
      var items = (o.items || []).map(function (l) { return l.qty + '× ' + IWI.esc(l.name) + [l.variant, l.size, l.color].filter(Boolean).map(function (x) { return ' · ' + IWI.esc(x); }).join(''); }).join('<br>');
      return '<tr class="row" data-i="' + i + '"><td>' + new Date(o.createdAt).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' }) + '</td><td><b>' + IWI.esc(o.reference) + '</b>' + (o.environment && o.environment !== 'production' ? '<br><small class="muted">' + IWI.esc(o.environment) + '</small>' : '') + '</td>' +
        '<td>' + IWI.esc(c.fullName) + '<br><small class="muted">' + IWI.esc(c.phone) + '</small></td><td>' + IWI.esc(s.city) + '<br><small class="muted">' + IWI.esc(s.department) + '</small></td>' +
        '<td>' + items + '</td><td><b>' + IWI.fmt(o.total) + '</b></td><td><span class="st st--' + IWI.esc(o.status) + '">' + (LABEL[o.status] || IWI.esc(o.status)) + '</span></td></tr>' +
        '<tr class="detail" hidden data-d="' + i + '"><td colspan="7"><b>Envío:</b> ' + IWI.esc([s.address, s.details, s.city, s.department].filter(Boolean).join(', ')) +
        ' · <b>Doc:</b> ' + IWI.esc((c.legalIdType || '') + ' ' + (c.legalId || '')) + ' · <b>Correo:</b> ' + IWI.esc(c.email) +
        (s.notes ? '<br><b>Notas:</b> ' + IWI.esc(s.notes) : '') + (o.transactionId ? '<br><b>Transacción Wompi:</b> ' + IWI.esc(o.transactionId) + ' (' + IWI.esc(o.paymentMethodType || '') + ')' : '') +
        '<br><b>Historial:</b> ' + (o.history || []).map(function (h) { return new Date(h.at).toLocaleString('es-CO') + ' — ' + IWI.esc(h.status) + (h.note ? ' (' + IWI.esc(h.note) + ')' : ''); }).join(' · ') +
        ' · <a class="link-u" target="_blank" rel="noopener" href="https://wa.me/57' + IWI.esc(c.phone) + '">Escribir al cliente</a></td></tr>';
    }).join('');
  }
  rows.addEventListener('click', function (e) {
    var tr = e.target.closest('tr.row'); if (!tr || e.target.closest('a')) return;
    var det = rows.querySelector('[data-d="' + tr.getAttribute('data-i') + '"]'); det.hidden = !det.hidden;
  });
  d.getElementById('stFilter').addEventListener('click', function (e) {
    var b = e.target.closest('[data-st]'); if (!b) return;
    filter = b.getAttribute('data-st');
    this.querySelectorAll('[data-st]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    render();
  });
  login.addEventListener('submit', function (e) {
    e.preventDefault();
    try { sessionStorage.setItem(KEY, d.getElementById('key').value); } catch (er) {}
    d.getElementById('loginErr').textContent = '';
    load();
  });
  d.getElementById('refresh').addEventListener('click', load);
  d.getElementById('logout').addEventListener('click', function () { try { sessionStorage.removeItem(KEY); } catch (e) {} location.reload(); });
  d.getElementById('csv').addEventListener('click', function () {
    var head = ['fecha', 'referencia', 'estado', 'total', 'cliente', 'documento', 'correo', 'celular', 'departamento', 'ciudad', 'direccion', 'detalles', 'productos'];
    var q = function (v) { v = String(v == null ? '' : v); return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var lines = orders.map(function (o) {
      var c = o.customer || {}, s = o.shippingAddress || {};
      return [o.createdAt, o.reference, o.status, o.total, c.fullName, (c.legalIdType || '') + ' ' + (c.legalId || ''), c.email, c.phone, s.department, s.city, s.address, s.details,
        (o.items || []).map(function (l) { return l.qty + 'x ' + l.name + [l.variant, l.size, l.color].filter(Boolean).map(function (x) { return ' ' + x; }).join(''); }).join(' | ')].map(q).join(',');
    });
    var blob = new Blob(['﻿' + head.join(',') + '\n' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    var a = d.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'pedidos-iwantit.csv'; a.click();
  });
  if (key()) load(); else login.hidden = false;
})();
