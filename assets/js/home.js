/* I WANT IT — Página de inicio: preloader, video, secuencia 3D con scroll, destacados y galería. */
(function () {
  'use strict';
  var d = document, w = window, IWI = w.IWI;
  var gsap = w.gsap, ST = w.ScrollTrigger;
  var reduced = IWI.reduced;
  var mobile = w.matchMedia('(max-width: 700px)').matches;
  if (gsap && ST) gsap.registerPlugin(ST);
  if (gsap && w.SplitText) gsap.registerPlugin(w.SplitText);

  /* ---------------- video del hero ---------------- */
  var video = d.getElementById('heroVideo');
  var videoReady = new Promise(function (resolve) {
    if (!video) return resolve();
    var portrait = w.matchMedia('(max-width: 700px) and (orientation: portrait)').matches;
    if (portrait) video.poster = video.getAttribute('data-mobile-poster');
    if (reduced) return resolve();
    var webm = video.canPlayType('video/webm; codecs="vp9"') === 'probably';
    var file = video.getAttribute(portrait ? 'data-mobile' : 'data-desktop');
    video.src = webm ? file.replace(/\.mp4$/, '.webm') : file;
    video.preload = 'auto';
    var done = false;
    function ok() { if (!done) { done = true; resolve(); } }
    video.addEventListener('canplay', ok, { once: true });
    video.addEventListener('error', ok, { once: true });
    setTimeout(ok, 3500);
    video.load();
  });
  if (video && !reduced && 'IntersectionObserver' in w) {
    new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) { var p = video.play(); if (p && p.catch) p.catch(function () {}); } else video.pause(); });
    }, { threshold: 0.05 }).observe(video);
  }

  /* ---------------- secuencia de cuadros (canvas) ---------------- */
  var FRAMES = 144;
  var canvas = d.getElementById('seqCanvas');
  var ctx = canvas && canvas.getContext('2d');
  var imgs = new Array(FRAMES), loaded = 0, current = -1, wanted = 0;
  function src(i) { return '/assets/seq/' + String(i + 1).padStart(3, '0') + '.webp'; }
  function loadFrame(i) {
    if (imgs[i]) return imgs[i]._p;
    var im = new Image(); im.decoding = 'async';
    im._p = new Promise(function (res) { im.onload = function () { im._ok = true; loaded++; res(); if (i === wanted || current === -1) draw(wanted, true); }; im.onerror = res; });
    im.src = src(i); imgs[i] = im;
    return im._p;
  }
  function nearestLoaded(i) {
    for (var k = 0; k < FRAMES; k++) {
      if (imgs[i - k] && imgs[i - k]._ok) return i - k;
      if (imgs[i + k] && imgs[i + k]._ok) return i + k;
    }
    return -1;
  }
  function sizeCanvas() {
    if (!canvas) return;
    var dpr = Math.min(w.devicePixelRatio || 1, 2);
    var r = canvas.getBoundingClientRect();
    canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    current = -1; draw(wanted, true);
  }
  function draw(i, force) {
    if (!ctx) return;
    wanted = i;
    var j = imgs[i] && imgs[i]._ok ? i : nearestLoaded(i);
    if (j < 0 || (j === current && !force)) return;
    current = j;
    var im = imgs[j], cw = canvas.width, ch = canvas.height;
    var s = Math.max(cw / im.naturalWidth, ch / im.naturalHeight);
    // En pantallas verticales se aleja un poco para mostrar la colección completa al final
    if (cw / ch < 0.8) s *= 0.92 + 0.08 * (1 - i / (FRAMES - 1));
    var dw = im.naturalWidth * s, dh = im.naturalHeight * s;
    ctx.fillStyle = '#090806'; ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(im, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
  }
  function preloadSequence() {
    // Primero cuadros espaciados (vista previa rápida) y luego el resto
    var order = [];
    for (var step = 16; step >= 1; step = step / 2 | 0) {
      for (var i = 0; i < FRAMES; i += step) if (order.indexOf(i) < 0) order.push(i);
      if (step === 1) break;
    }
    var idx = 0, active = 0;
    function next() {
      while (active < 6 && idx < order.length) {
        active++;
        loadFrame(order[idx++]).then(function () { active--; next(); });
      }
    }
    next();
  }

  /* ---------------- preloader ---------------- */
  function runPreloader() {
    var pl = d.getElementById('preloader');
    var seen = false;
    try { seen = sessionStorage.getItem('iwi_seen') === '1'; sessionStorage.setItem('iwi_seen', '1'); } catch (e) {}
    loadFrame(0);
    if (!pl) return Promise.resolve();
    if (!gsap || reduced) { pl.remove(); d.documentElement.classList.add('loaded'); return Promise.resolve(); }
    var bag = pl.querySelectorAll('.pl-bag path'), letters = pl.querySelectorAll('.pl-letter'), tag = pl.querySelector('.pl-tag'), fill = pl.querySelector('.pl-fill'), pct = pl.querySelector('.preloader__pct');
    var minTime = seen ? 0.6 : 2.1;
    var prog = { v: 0 };
    gsap.set(fill, { scaleX: 0, transformOrigin: '0% 50%', opacity: 1 });
    // Logo original: la bolsa se dibuja, "I WANT IT" sube letra por letra y la barra del logo marca el progreso
    var tl = gsap.timeline();
    tl.to(bag, { strokeDashoffset: 0, duration: seen ? 0.6 : 1.4, ease: 'power2.inOut' }, 0)
      .to(bag, { fillOpacity: 1, strokeOpacity: 0, duration: 0.6, ease: 'power1.out' }, seen ? 0.3 : 1.05)
      .fromTo(letters, { yPercent: -110, opacity: 1 }, { yPercent: 0, duration: 0.8, ease: 'power3.out', stagger: 0.05 }, seen ? 0.1 : 0.55)
      .fromTo(tag, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power2.out' }, seen ? 0.25 : 1.05);
    var assets = Promise.all([videoReady, d.fonts ? d.fonts.ready : null, imgs[0]._p]);
    var timeout = new Promise(function (r) { setTimeout(r, 5000); });
    var loadedP = Promise.race([assets, timeout]);
    var tw = gsap.to(prog, { v: 0.85, duration: minTime, ease: 'power1.out', onUpdate: upd });
    function upd() { gsap.set(fill, { scaleX: prog.v }); pct.textContent = Math.round(prog.v * 100) + '%'; }
    return Promise.all([loadedP, new Promise(function (r) { setTimeout(r, minTime * 1000); })]).then(function () {
      tw.kill();
      return new Promise(function (resolve) {
        gsap.timeline({ onComplete: function () { pl.remove(); d.documentElement.classList.add('loaded'); resolve(); } })
          .to(prog, { v: 1, duration: 0.35, ease: 'power2.out', onUpdate: upd })
          .to(pl.querySelector('.preloader__in'), { y: -30, opacity: 0, duration: 0.5, ease: 'power2.in' })
          .to(pl, { yPercent: -100, duration: 0.9, ease: 'expo.inOut' }, '-=0.15');
      });
    });
  }

  /* ---------------- animaciones del hero ---------------- */
  function heroIntro() {
    if (!gsap || reduced) return;
    var lines = d.querySelectorAll('#heroTitle .tline__in');
    gsap.set(lines, { yPercent: 110, display: 'inline-block' });
    gsap.set('[data-hero-in]', { y: 30, opacity: 0 });
    gsap.set('.hero__foot', { opacity: 0 });
    var tl = gsap.timeline({ delay: 0.05 });
    tl.fromTo('.hero__media', { scale: 1.15 }, { scale: 1, duration: 2.2, ease: 'expo.out' }, 0)
      .to(lines, { yPercent: 0, duration: 1.3, ease: 'expo.out', stagger: 0.12 }, 0.15)
      .to('[data-hero-in]', { y: 0, opacity: 1, duration: 1, ease: 'power3.out', stagger: 0.1 }, 0.55)
      .to('.hero__foot', { opacity: 1, duration: 1 }, 1);
    // Parallax del hero al hacer scroll
    gsap.to('.hero__content, .hero__bottom', { y: function () { return -innerHeight * 0.18; }, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.hero__media video', { scale: 1.12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    // Movimiento sutil con el mouse
    if (IWI.finePointer) {
      var qx = gsap.quickTo('.hero__title', 'x', { duration: 1.2, ease: 'power3.out' }), qy = gsap.quickTo('.hero__title', 'y', { duration: 1.2, ease: 'power3.out' });
      d.querySelector('.hero').addEventListener('pointermove', function (e) { qx((e.clientX / innerWidth - 0.5) * -18); qy((e.clientY / innerHeight - 0.5) * -10); });
    }
  }

  /* ---------------- títulos divididos ---------------- */
  function splitHeadings() {
    var els = d.querySelectorAll('[data-split]');
    if (!gsap || !ST || reduced || !w.SplitText) return;
    els.forEach(function (el) {
      var sp = w.SplitText.create(el, { type: 'words', mask: 'words' });
      gsap.from(sp.words, { yPercent: 115, duration: 1.1, ease: 'expo.out', stagger: 0.07, scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    });
  }

  /* ---------------- marquee que reacciona al scroll ---------------- */
  function marquees() {
    var rows = d.querySelectorAll('[data-marquee]');
    if (!rows.length || reduced) return;
    var x = 0, vel = 0, lastY = w.scrollY;
    function tick() {
      var y = w.scrollY, dy = y - lastY; lastY = y;
      vel += (dy * 0.12 - vel) * 0.1;
      x += 0.6 + Math.abs(vel) * 2.4;
      rows.forEach(function (r) {
        var dir = Number(r.getAttribute('data-marquee')), half = r.scrollWidth / 2;
        var pos = (x % half);
        r.style.transform = 'translate3d(' + (dir > 0 ? -pos : pos - half).toFixed(1) + 'px,0,0)';
      });
      requestAnimationFrame(tick);
    }
    tick();
  }

  /* ---------------- secuencia con scroll ---------------- */
  function sequence() {
    if (!canvas) return;
    sizeCanvas();
    w.addEventListener('resize', function () { clearTimeout(sequence._t); sequence._t = setTimeout(sizeCanvas, 150); });
    var steps = d.querySelectorAll('.seq__step');
    var pctEl = d.getElementById('seqPct'), barEl = d.getElementById('seqBar');
    var windows = [[0.02, 0.3], [0.38, 0.62], [0.8, 1.01]];
    if (reduced || !ST) {
      loadFrame(FRAMES - 1).then(function () { draw(FRAMES - 1, true); });
      steps.forEach(function (s, i) { s.style.opacity = i === 2 ? 1 : 0; });
      return;
    }
    // Empieza a cargar cuando la sección está cerca
    ST.create({ trigger: '.seq', start: 'top 250%', once: true, onEnter: preloadSequence });
    ST.create({
      trigger: '.seq', start: 'top top', end: 'bottom bottom', scrub: true,
      onUpdate: function (self) {
        var p = self.progress;
        draw(Math.round(p * (FRAMES - 1)));
        steps.forEach(function (s, i) {
          var a = windows[i][0], b = windows[i][1], f = 0.06;
          var o = p < a ? 0 : p < a + f ? (p - a) / f : p < b - f ? 1 : p < b ? (b - p) / f : 0;
          if (i === 2 && p >= b - f) o = 1;
          var y = (1 - o) * 30 * (p < (a + b) / 2 ? 1 : -1);
          s.style.opacity = o.toFixed(3);
          s.style.transform = (s.classList.contains('final') ? 'translateX(-50%) ' : (mobile ? '' : 'translateY(-50%) ')) + 'translateY(' + y.toFixed(1) + 'px)';
          s.style.pointerEvents = o > 0.5 ? 'auto' : 'none';
        });
        if (pctEl) pctEl.textContent = String(Math.round(p * 100)).padStart(2, '0');
        if (barEl) barEl.style.transform = 'scaleX(' + p.toFixed(3) + ')';
      }
    });
  }

  /* ---------------- destacados con pestañas ---------------- */
  function featured(data) {
    var grid = d.getElementById('featGrid'), tabs = d.getElementById('featTabs');
    if (!grid) return;
    var ink = tabs.querySelector('.tabs__ink');
    function pick(tab) {
      var list = data.products.filter(function (p) { return tab === 'all' ? p.featured : p.category === tab; });
      if (tab === 'all' && list.length < 8) list = list.concat(data.products.filter(function (p) { return !p.featured; })).slice(0, 8);
      return list.slice(0, 8);
    }
    function moveInk(btn) { ink.style.width = btn.offsetWidth + 'px'; ink.style.transform = 'translateX(' + btn.offsetLeft + 'px)'; }
    function render(tab, animate) {
      grid.innerHTML = pick(tab).map(IWI.cardHTML).join('');
      IWI.enhanceCards(grid);
      if (animate && gsap && !reduced) {
        var cards = grid.querySelectorAll('.card');
        cards.forEach(function (c) { c.classList.add('is-in'); });
        gsap.fromTo(cards, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out', stagger: 0.05, clearProps: 'transform' });
      }
      if (ST) ST.refresh();
    }
    tabs.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tab]');
      if (!b || b.getAttribute('aria-selected') === 'true') return;
      tabs.querySelectorAll('[data-tab]').forEach(function (x) { x.setAttribute('aria-selected', String(x === b)); });
      moveInk(b);
      if (gsap && !reduced) gsap.to(grid.children, { y: -20, opacity: 0, duration: 0.3, stagger: 0.02, onComplete: function () { render(b.getAttribute('data-tab'), true); } });
      else render(b.getAttribute('data-tab'));
    });
    render('all');
    var first = tabs.querySelector('[aria-selected="true"]');
    moveInk(first);
    w.addEventListener('resize', function () { moveInk(tabs.querySelector('[aria-selected="true"]')); });
    // Cifras reales del catálogo
    var nP = data.products.filter(function (p) { return p.category === 'perfumes'; }).length;
    var nC = data.products.filter(function (p) { return p.category === 'camisas'; }).length;
    var counts = d.querySelectorAll('[data-count]');
    if (counts[0]) counts[0].setAttribute('data-count', nP);
    if (counts[1]) counts[1].setAttribute('data-count', nC);
  }

  /* ---------------- galería horizontal ---------------- */
  function hgallery() {
    var sec = d.getElementById('lookbook'), track = d.getElementById('hTrack');
    if (!sec || !track || reduced || !gsap || !ST) return;
    function dist() { return Math.max(0, track.scrollWidth - innerWidth); }
    function setH() { sec.style.height = (dist() + innerHeight) + 'px'; }
    setH();
    w.addEventListener('resize', setH);
    var tween = gsap.to(track, { x: function () { return -dist(); }, ease: 'none', scrollTrigger: { trigger: sec, start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true } });
    track.querySelectorAll('.hpanel img').forEach(function (img) {
      gsap.fromTo(img, { xPercent: -6 }, { xPercent: 6, ease: 'none', scrollTrigger: { trigger: img.parentNode, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
    });
  }

  /* ---------------- parallax y contadores ---------------- */
  function extras() {
    if (!gsap || !ST || reduced) {
      d.querySelectorAll('[data-count]').forEach(function (el) { el.textContent = el.getAttribute('data-count') + (el.getAttribute('data-suffix') || ''); });
      return;
    }
    d.querySelectorAll('.img-parallax').forEach(function (img) {
      gsap.fromTo(img, { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: img.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    d.querySelectorAll('[data-count]').forEach(function (el) {
      var o = { v: 0 };
      ST.create({ trigger: el, start: 'top 90%', once: true, onEnter: function () {
        var to = Number(el.getAttribute('data-count')), suf = el.getAttribute('data-suffix') || '';
        gsap.to(o, { v: to, duration: 1.8, ease: 'power3.out', onUpdate: function () { el.textContent = Math.round(o.v) + suf; } });
      } });
    });
  }

  /* ---------------- arranque ---------------- */
  var intro = runPreloader();
  marquees();
  sequence();
  hgallery();
  extras();
  intro.then(function () {
    heroIntro();
    splitHeadings();
    if (ST) ST.refresh();
  });
  if (!gsap || reduced) heroIntro();
  IWI.ready.then(function (data) { featured(data); if (ST) ST.refresh(); });
  w.addEventListener('load', function () { if (ST) ST.refresh(); });
})();
