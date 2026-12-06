/* I WANT IT — Tienda: filtros, búsqueda y orden (sincronizados con la URL). */
(function () {
  'use strict';
  var d = document, w = window, IWI = w.IWI;
  var qs = new URLSearchParams(location.search);
  var st = { cat: qs.get('cat') || '', gender: qs.get('genero') || '', sale: qs.get('ofertas') === '1', q: qs.get('q') || '', sort: qs.get('orden') || '' };
  var grid = d.getElementById('grid'), count = d.getElementById('count'), q = d.getElementById('q'), sort = d.getElementById('sort');
  var titles = {
    '': ['La <span class="accent gold-text">tienda</span>', 'Perfumes y camisas seleccionados para que te veas y huelas increíble.', 'Tienda'],
    perfumes: ['<span class="accent gold-text">Perfumes</span>', 'Fragancias que dejan huella: eau de parfum, extrait y frescos para todos los días.', 'Perfumes'],
    camisas: ['<span class="accent gold-text">Camisas</span>', 'Camisas, polos y camisetas con carácter. Algodón de calidad y cortes modernos.', 'Camisas']
  };
  q.value = st.q; sort.value = st.sort;

  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function onSale(p) { return !!(p.compareAt || (p.variants || []).some(function (v) { return v.compareAt; })); }

  function syncUI() {
    d.querySelectorAll('[data-cat]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-cat') === st.cat)); });
    d.querySelectorAll('[data-gender]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-gender') === st.gender)); });
    var sb = d.querySelector('[data-sale]'); if (sb) sb.setAttribute('aria-pressed', String(st.sale));
    var t = titles[st.cat] || titles[''];
    d.getElementById('shopTitle').innerHTML = t[0];
    d.getElementById('shopDesc').textContent = t[1];
    d.getElementById('crumbCat').textContent = t[2];
    d.title = t[2] + ' · I WANT IT';
    var p = new URLSearchParams();
    if (st.cat) p.set('cat', st.cat);
    if (st.gender) p.set('genero', st.gender);
    if (st.sale) p.set('ofertas', '1');
    if (st.q) p.set('q', st.q);
    if (st.sort) p.set('orden', st.sort);
    try { history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : '')); } catch (e) { /* navegador sin historial */ }
  }

  function render(data) {
    var list = data.products.slice();
    if (st.cat) list = list.filter(function (p) { return p.category === st.cat; });
    if (st.gender) list = list.filter(function (p) { return p.gender === st.gender; });
    if (st.sale) list = list.filter(onSale);
    if (st.q) {
      var words = norm(st.q).split(/\s+/).filter(Boolean);
      list = list.filter(function (p) {
        var hay = norm([p.name, p.type, p.gender, p.short, p.category, p.notes ? Object.values(p.notes).join(' ') : ''].join(' '));
        return words.every(function (x) { return hay.indexOf(x) >= 0; });
      });
    }
    var idx = {}; data.products.forEach(function (p, i) { idx[p.id] = i; });
    var sorters = {
      'precio-asc': function (a, b) { return IWI.minPrice(a) - IWI.minPrice(b); },
      'precio-desc': function (a, b) { return IWI.minPrice(b) - IWI.minPrice(a); },
      nombre: function (a, b) { return a.name.localeCompare(b.name, 'es'); },
      nuevos: function (a, b) { return ((b.badges || []).indexOf('Nuevo') >= 0) - ((a.badges || []).indexOf('Nuevo') >= 0) || idx[a.id] - idx[b.id]; },
      '': function (a, b) { return (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || idx[a.id] - idx[b.id]; }
    };
    list.sort(sorters[st.sort] || sorters['']);
    count.textContent = list.length === 1 ? '1 producto' : list.length + ' productos';
    grid.innerHTML = list.length ? list.map(IWI.cardHTML).join('') :
      '<div class="no-results"><h3 class="h-m" style="margin-bottom:12px">Sin resultados</h3><p>No encontramos productos con esos filtros.</p><button class="btn" style="margin-top:22px" id="resetF">Ver todo</button></div>';
    IWI.enhanceCards(grid);
    var r = d.getElementById('resetF');
    if (r) r.addEventListener('click', function () { st = { cat: '', gender: '', sale: false, q: '', sort: st.sort }; q.value = ''; update(); });
  }

  var data;
  function update() { syncUI(); if (data) render(data); }

  d.getElementById('catFilters').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-cat')) st.cat = b.getAttribute('data-cat');
    if (b.hasAttribute('data-gender')) st.gender = st.gender === b.getAttribute('data-gender') ? '' : b.getAttribute('data-gender');
    if (b.hasAttribute('data-sale')) st.sale = !st.sale;
    update();
  });
  var t;
  q.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { st.q = q.value.trim(); update(); }, 180); });
  sort.addEventListener('change', function () { st.sort = sort.value; update(); });
  if (qs.get('buscar')) setTimeout(function () { q.focus(); }, 300);

  syncUI();
  IWI.ready.then(function (dt) { data = dt; render(data); });
})();
