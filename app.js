/* Ahl Albayt v1.1 mockup: behaviour and arch-led motion */
(function () {
  'use strict';
  // Arabic pages carry lang="ar": every message below has both languages
  var AR = document.documentElement.lang === 'ar';
  var L = function (en, ar) { return AR ? ar : en; };
  var blk = function (n) { return L('Block ', 'بلوك ') + n; };
  // Arabic counted noun for plots: 1 قطعة واحدة, 2 قطعتان, 3-10 قطع, 11+ قطعة
  var plotsTxt = function (p) {
    if (!AR) return p + (p === 1 ? ' plot' : ' plots');
    if (p === 1) return 'قطعة واحدة'; if (p === 2) return 'قطعتان';
    return p + (p <= 10 ? ' قطع' : ' قطعة');
  };
  var doc = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;
  var hasGsap = !!(window.gsap && window.ScrollTrigger) && !reduce;
  if (hasIO && !reduce) doc.classList.add('motion');
  if (hasGsap) doc.classList.add('gsap-on');

  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function sget(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function sset(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  function sdel(k) { try { sessionStorage.removeItem(k); } catch (e) {} }
  var pageEl = $('[data-page]');
  var pageName = pageEl ? pageEl.getAttribute('data-page') : 'home';
  var introKey = 'aab-intro-' + pageName;
  var gsap = window.gsap, ST = window.ScrollTrigger, lenis = null;
  if (hasGsap) gsap.registerPlugin(ST);

  /* ---------- Toast ---------- */
  var toastEl = $('.toast'), toastTimer;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg; toastEl.classList.add('is-on');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 3600);
  }

  /* ---------- Split headings into words that rise ---------- */
  function splitWords(el) {
    if (el.getAttribute('data-split-done')) return;
    var text = el.textContent.trim();
    el.setAttribute('aria-label', text);
    el.innerHTML = text.split(/\s+/).map(function (w, i) {
      return '<span class="sw" aria-hidden="true"><span style="--i:' + i + '">' + w.replace(/[<>&]/g, '') + '</span></span>';
    }).join(' ');
    el.setAttribute('data-split-done', '1');
  }
  $$('.aab-section-head__text').forEach(function (head) {
    var h = $('h2', head);
    if (h && !$('.aab-reveal-line', h)) splitWords(h);
    head.setAttribute('data-reveal', '');
    head.classList.add('head-reveal');
  });
  $$('[data-split]').forEach(splitWords);

  /* ---------- Vision text: one span per word (lit by scroll) ---------- */
  $$('.vision__text').forEach(function (p) {
    var words = p.textContent.trim().split(/\s+/);
    p.setAttribute('aria-label', p.textContent.trim());
    p.innerHTML = words.map(function (w) { return '<span class="w" aria-hidden="true">' + w.replace(/[<>&]/g, '') + '</span>'; }).join(' ');
  });

  /* ---------- Curtain between company and project (arch shaped) ---------- */
  var curtain = $('.curtain');
  if (curtain && curtain.classList.contains('is-on')) {
    requestAnimationFrame(function () { requestAnimationFrame(function () { curtain.classList.add('is-leaving'); }); });
    setTimeout(function () { curtain.classList.add('no-tr'); curtain.classList.remove('is-on', 'is-leaving'); requestAnimationFrame(function () { curtain.classList.remove('no-tr'); }); }, 1100);
  }
  $$('a[data-curtain]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || !curtain) return;
      e.preventDefault();
      var href = a.getAttribute('href');
      sset('aab-curtain', '1');
      curtain.classList.toggle('curtain--company', a.getAttribute('data-curtain') === 'company');
      var word = $('.curtain__word', curtain);
      if (word) word.textContent = a.getAttribute('data-curtain-label') || '';
      requestAnimationFrame(function () { curtain.classList.add('is-on'); });
      setTimeout(function () { window.location.href = href; }, reduce ? 50 : 950);
    });
  });

  /* ---------- Header ---------- */
  var header = $('.site-header');
  var actionBar = $('.aab-action-bar'), formInView = false, introRunning = false;
  var lastY = window.scrollY, ticking = false;
  var toned = $$('[data-tone]');
  function updateHeader() {
    ticking = false;
    if (!header) return;
    var y = window.scrollY, probe = 40, tone = 'dark';
    for (var i = 0; i < toned.length; i++) {
      var r = toned[i].getBoundingClientRect();
      if (r.top <= probe && r.bottom > probe) tone = toned[i].getAttribute('data-tone');
    }
    header.classList.toggle('aab-header--over-world', tone === 'dark');
    header.classList.toggle('aab-header--solid', tone !== 'dark');
    var menuOpen = document.body.classList.contains('menu-open');
    if (!menuOpen && y > 400 && y > lastY + 4) header.classList.add('aab-header--hidden');
    else if (y < lastY - 4 || y <= 400) header.classList.remove('aab-header--hidden');
    lastY = y;
    if (actionBar) actionBar.classList.toggle('is-visible', !introRunning && y > window.innerHeight * 0.8 && !formInView && !menuOpen);
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(updateHeader); } }, { passive: true });
  window.addEventListener('resize', updateHeader);
  var formSection = $('[data-form-section]');
  if (formSection && hasIO) new IntersectionObserver(function (es) { formInView = es[0].isIntersecting; updateHeader(); }, { threshold: 0.15 }).observe(formSection);
  updateHeader();

  /* ---------- Menu ---------- */
  var menu = $('.menu');
  function setMenu(open) {
    if (!menu) return;
    menu.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
    $$('[data-menu-open]').forEach(function (b) { b.setAttribute('aria-expanded', open ? 'true' : 'false'); });
    if (open) { var c = $('[data-menu-close]', menu); if (c) c.focus(); }
    updateHeader();
  }
  $$('[data-menu-open]').forEach(function (b) { b.addEventListener('click', function () { setMenu(true); }); });
  $$('[data-menu-close], .menu__links a').forEach(function (b) { b.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Placeholder links ---------- */
  // [data-lang] links go to the other language's page
  $$('[data-demo]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); toast(a.getAttribute('data-demo')); }); });
  $$('[data-brochure]').forEach(function (a) { a.addEventListener('click', function () { var cb = $('#p-brochure') || $('#c-brochure'); if (cb) cb.checked = true; }); });
  $$('[data-replay-intro]').forEach(function (b) { b.addEventListener('click', function () { sdel(introKey); sset('aab-curtain', '0'); window.scrollTo(0, 0); window.location.reload(); }); });

  /* ---------- Reveals (IntersectionObserver; masked items watched through their parent) ---------- */
  if (doc.classList.contains('motion')) {
    var watchMap = new Map();
    var rio = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        (watchMap.get(en.target) || []).forEach(function (t) { t.classList.add('is-in'); });
        rio.unobserve(en.target);
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
    $$('[data-reveal]').forEach(function (el) {
      var watch = el.classList.contains('aab-reveal-img') ? el.parentElement : el;
      if (!watchMap.has(watch)) watchMap.set(watch, []);
      watchMap.get(watch).push(el);
      rio.observe(watch);
    });
    var aio = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-drawing'); aio.unobserve(en.target); } });
    }, { threshold: 0.3 });
    $$('.aab-arch-lines[data-draw]').forEach(function (el) { el.classList.remove('is-drawing'); aio.observe(el); });
  } else {
    $$('[data-reveal]').forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- Forms ---------- */
  $$('form[data-enquiry]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var firstBad = null;
      $$('[required]', form).forEach(function (input) {
        var field = input.closest('.aab-field') || input.closest('.aab-check');
        var msg = field ? $('.aab-field__error', field) : null;
        var ok = input.type === 'checkbox' ? input.checked : input.value.trim() !== '' && (input.type !== 'email' || /.+@.+\..+/.test(input.value));
        if (field && field.classList.contains('aab-field')) field.classList.toggle('aab-field--error', !ok);
        if (msg) msg.hidden = ok;
        input.setAttribute('aria-invalid', ok ? 'false' : 'true');
        if (!ok && !firstBad) firstBad = input;
      });
      if (firstBad) { firstBad.focus(); return; }
      var done = $('.form-status', form);
      $$('.aab-field, .aab-choices, .aab-check, .form-actions', form).forEach(function (el) { el.hidden = true; });
      if (done) { done.hidden = false; done.focus(); }
    });
  });

  /* ---------- Masterplan ---------- */
  var mp = $('.mp');
  if (mp) {
    var setZone = function (id) {
      $$('.zone', mp).forEach(function (z) { z.classList.toggle('is-active', z.getAttribute('data-zone') === id); });
      $$('.hotspot', mp).forEach(function (h) { h.classList.toggle('is-active', h.getAttribute('data-zone') === id); });
      $$('.mp__list button', mp).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-zone') === id ? 'true' : 'false'); });
    };
    $$('button[data-zone]', mp).forEach(function (el) {
      ['click', 'mouseenter', 'focus'].forEach(function (ev) { el.addEventListener(ev, function () { setZone(el.getAttribute('data-zone')); }); });
    });
    setZone('1');
  }

  /* ---------- Brochure download (artifact frame needs the downloads capability) ---------- */
  var dlApi = null;
  if (window.claude && window.claude.use) { window.claude.use('downloads').then(function (d) { dlApi = d; }, function () {}); }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[download][href$=".pdf"]');
    if (!a || !dlApi) return;
    e.preventDefault();
    var label = a.querySelector('span:not([aria-hidden])') || a, old = a.getAttribute('aria-busy');
    a.setAttribute('aria-busy', 'true');
    fetch(a.getAttribute('href')).then(function (r) { if (!r.ok) throw new Error('fetch'); return r.blob(); })
      .then(function (b) { return dlApi.save({ filename: a.getAttribute('download') || 'brochure.pdf', data: b }); })
      .catch(function (err) { if (!err || err.code !== 'declined') window.location.href = a.getAttribute('href'); })
      .then(function () { a.removeAttribute('aria-busy'); });
  });

  /* ---------- Blog filter ---------- */
  var bf = $('[data-blog-filter]');
  if (bf) {
    bf.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var f = b.getAttribute('data-filter'), shown = 0;
      $$('button', bf).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      $$('.blog-list [data-cat]').forEach(function (c) { var on = f === 'all' || c.getAttribute('data-cat') === f; c.classList.toggle('is-hidden', !on); if (on) shown++; });
      var em = $('[data-blog-empty]'); if (em) em.hidden = shown > 0;
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    });
  }

  /* ---------- Plot finder ---------- */
  var bdata = $('#block-data'), chips = $('[data-block-chips]');
  if (bdata && chips) {
    var blocks = JSON.parse(bdata.textContent);
    var bcard = $('[data-block-card]'), bimg = $('[data-block-img]'), bask = $('[data-block-ask]');
    var m2 = function (n) { return n.toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' m²'; };
    var setBlock = function (b, reveal) {
      $$('button', chips).forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-n') === String(b.n) ? 'true' : 'false'); });
      $('[data-block-title]').textContent = blk(b.n);
      $('[data-block-area]').textContent = m2(b.a);
      $('[data-block-plots]').textContent = b.p;
      $('[data-block-use]').textContent = b.u || L('See the plot schedule', 'انظر جدول القطع');
      $('[data-block-sizes]').textContent = b.s;
      bask.textContent = L('Ask about block ', 'اسأل عن بلوك ') + b.n; bask.setAttribute('data-n', b.n);
      var src = 'img/blocks/b' + b.n + '.jpg';
      if (bimg.getAttribute('src') !== src) {
        bimg.classList.add('is-swapping');
        var pre = new Image();
        pre.onload = pre.onerror = function () { bimg.src = src; bimg.alt = L('Block ' + b.n + ' from above, with its numbered plots', 'بلوك ' + b.n + ' من الأعلى مع أرقام قطعه'); requestAnimationFrame(function () { bimg.classList.remove('is-swapping'); }); };
        pre.src = src;
      }
      if (reveal && window.innerWidth < 1024) {
        var r = bcard.getBoundingClientRect();
        if (r.top > window.innerHeight * 0.6 || r.bottom < 0) { if (lenis) lenis.scrollTo(bcard, { offset: -72 }); else bcard.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      }
    };
    blocks.forEach(function (b) {
      var btn = document.createElement('button');
      btn.type = 'button'; btn.textContent = b.n; btn.setAttribute('data-n', b.n); btn.setAttribute('aria-pressed', 'false'); btn.setAttribute('aria-label', blk(b.n));
      btn.addEventListener('click', function () { setBlock(b, true); });
      chips.appendChild(btn);
    });
    setBlock(blocks[0], false);
    bask.addEventListener('click', function () { var f = $('#p-block'); if (f) f.value = bask.getAttribute('data-n'); });
  }

  /* ---------- Film window (hero) ---------- */
  var filmModal = $('[data-film-modal]');
  if (filmModal) {
    var fv = $('video', filmModal), lastFocus = null;
    var closeFilm = function () { filmModal.hidden = true; if (fv) fv.pause(); if (lenis) lenis.start(); doc.style.overflow = ''; if (lastFocus) lastFocus.focus(); };
    $$('[data-film-open]').forEach(function (b) {
      b.addEventListener('click', function () {
        lastFocus = b; filmModal.hidden = false; if (lenis) lenis.stop(); doc.style.overflow = 'hidden';
        if (fv) { fv.muted = false; var p = fv.play(); if (p && p.catch) p.catch(function () {}); }
        var c = $('[data-film-close]', filmModal); if (c) c.focus();
      });
    });
    $$('[data-film-close]', filmModal).forEach(function (b) { b.addEventListener('click', closeFilm); });
    filmModal.addEventListener('click', function (e) { if (e.target === filmModal) closeFilm(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !filmModal.hidden) closeFilm(); });
  }

  /* ---------- Location: the route draws as you scroll ---------- */
  var rmap = $('.map--photo'), rpath = rmap ? $('.rd.major', rmap) : null;
  if (rmap && rpath) {
    var rhead = $('.route-head', rmap), rsteps = $$('[data-step]', rmap), rlis = $$('[data-corridor] li'), rcor = $('[data-corridor]');
    var rscroll = rmap.closest('.route-scroll');
    var rth = [0, 0.19, 0.55, 0.76, 0.98], rlen = 0;
    try { rlen = rpath.getTotalLength(); } catch (e) {}
    var setRoute = function (p) {
      rpath.style.strokeDashoffset = String(1 - p);
      if (rhead && rlen) {
        var pt = rpath.getPointAtLength(rlen * p);
        rhead.style.left = (pt.x / 10) + '%'; rhead.style.top = (pt.y / 314 * 100) + '%';
        rhead.classList.toggle('is-on', p > 0.005 && p < 0.995);
      }
      rsteps.forEach(function (s) { s.classList.toggle('is-on', p >= rth[+s.getAttribute('data-step')] - 0.005); });
      rlis.forEach(function (l) { l.classList.toggle('is-on', p >= rth[+l.getAttribute('data-step')] - 0.005); });
    };
    var hot = function (i, on) {
      rsteps.concat(rlis).forEach(function (el) { if (el.getAttribute('data-step') === String(i)) el.classList.toggle('is-hot', on); });
    };
    rsteps.concat(rlis).forEach(function (el) {
      var i = el.getAttribute('data-step');
      el.addEventListener('mouseenter', function () { hot(i, true); });
      el.addEventListener('mouseleave', function () { hot(i, false); });
      el.addEventListener('focus', function () { hot(i, true); });
      el.addEventListener('blur', function () { hot(i, false); });
    });
    rlis.forEach(function (li) {
      li.addEventListener('click', function () {
        var pin = $('[data-step="' + li.getAttribute('data-step') + '"]', rmap);
        if (pin && rscroll && rscroll.scrollWidth > rscroll.clientWidth) rscroll.scrollTo({ left: pin.offsetLeft - rscroll.clientWidth / 2, behavior: 'smooth' });
        hot(li.getAttribute('data-step'), true); setTimeout(function () { hot(li.getAttribute('data-step'), false); }, 1600);
      });
    });
    if (hasGsap) {
      rmap.classList.add('is-route'); if (rcor) rcor.classList.add('is-route');
      setRoute(0);
      (window.__aabPins = window.__aabPins || []).push(function (mm) {
        mm.add('(min-width: 1024px)', function () {
          ST.create({ trigger: '#location', start: 'top top', end: '+=110%', pin: true, scrub: 0.6, onUpdate: function (s) { setRoute(s.progress); } });
        });
        mm.add('(max-width: 1023px)', function () {
          ST.create({ trigger: rmap, start: 'top 80%', end: 'bottom 30%', scrub: 0.6, onUpdate: function (s) {
            setRoute(s.progress);
            if (rscroll) rscroll.scrollLeft = s.progress * (rscroll.scrollWidth - rscroll.clientWidth);
          } });
        });
      });
    } else setRoute(1);
  }

  /* ---------- Interactive masterplan ---------- */
  var mpx = $('[data-mpx]'), mdata = $('#block-data');
  if (mpx && mdata) {
    var mblocks = JSON.parse(mdata.textContent), mby = {};
    mblocks.forEach(function (b) { mby[b.n] = b; });
    var mshapes = {}; try { mshapes = JSON.parse($('#block-shapes').textContent); } catch (e) {}
    var msvg = $('.mpx__svg', mpx), mtip = $('.mpx__tip', mpx), mcanvas = $('.mpx__canvas', mpx), mscroll = $('[data-mpx-scroll]', mpx);
    var mpanel = $('[data-mpx-panel]', mpx), mcard = $('[data-mpx-card]', mpx), mempty = $('[data-mpx-empty]', mpx), msel = $('[data-mpx-select]', mpx), mask = $('[data-mpx-ask]', mpx), mdraw = $('[data-mpx-draw]', mpx);
    var cur = null, NS = 'http://www.w3.org/2000/svg', mmin = $('[data-mpx-min]', mpx);
    var m2f = function (n) { return n.toLocaleString('en-US', { maximumFractionDigits: 2 }) + L(' m²', ' م²'); };
    var pathOf = function (n) { return $('#mpx-b' + n, msvg); };
    var showTip = function (path, e) {
      if (!mtip || window.innerWidth < 1024) return;
      var b = mby[path.getAttribute('data-n')], r = mcanvas.getBoundingClientRect(), x, y;
      if (e && e.clientX) { x = e.clientX - r.left; y = e.clientY - r.top; }
      else { var bb = path.getBoundingClientRect(); x = bb.left + bb.width / 2 - r.left; y = bb.top - r.top; }
      mtip.textContent = blk(b.n) + ' · ' + plotsTxt(b.p);
      mtip.style.left = x + 'px'; mtip.style.top = y + 'px'; mtip.hidden = false;
    };
    // Draw the block from the plan: outline, plot lines where they match the schedule, block number
    var drawBlock = function (n) {
      var s = mshapes[n], note = $('[data-mpx-note]', mcard);
      mdraw.innerHTML = '';
      if (!s) { mdraw.hidden = true; note.textContent = L('This block is in the plot schedule but is not marked on the plan.', 'هذا البلوك مدرج في جدول القطع لكنه غير محدد على المخطط.'); return; }
      mdraw.hidden = false;
      var svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', '0 0 ' + s.w + ' ' + s.h); svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', L('Shape of block ' + n + (s.c.length ? ', with its ' + s.c.length + ' plots' : ''), 'شكل بلوك ' + n + (s.c.length ? ' مع ' + plotsTxt(s.c.length) : '')));
      var add = function (d, cls) { var p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('class', cls); svg.appendChild(p); return p; };
      s.o.forEach(function (d) { add(d, 'mpx__d-fill'); });
      s.c.forEach(function (d, i) { var p = add(d, 'mpx__d-plot'); p.style.setProperty('--i', i); });
      s.o.forEach(function (d) { add(d, 'mpx__d-edge'); });
      var r = s.r ? Math.min(s.r * 1.08, Math.min(s.w, s.h) * 0.3) : Math.min(s.w, s.h) * 0.14;
      var c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', s.lx); c.setAttribute('cy', s.ly); c.setAttribute('r', r); c.setAttribute('class', 'mpx__d-disc'); svg.appendChild(c);
      var t = document.createElementNS(NS, 'text'); t.setAttribute('x', s.lx); t.setAttribute('y', s.ly); t.setAttribute('class', 'mpx__d-num'); t.setAttribute('font-size', (r * 0.95).toFixed(1)); t.textContent = n; svg.appendChild(t);
      mdraw.appendChild(svg);
      note.textContent = L('Plot layout traced from the masterplan. Plot numbers and exact sizes are in the plot schedule.', 'توزيع القطع مأخوذ من المخطط العام. أرقام القطع ومساحاتها الدقيقة في جدول القطع.');
    };
    var select = function (n, opts) {
      opts = opts || {};
      var b = mby[n]; if (!b) return;
      cur = b.n;
      $$('.mpx__block', msvg).forEach(function (p) { var on = p.getAttribute('data-n') === String(n); p.classList.toggle('is-selected', on); p.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      mpx.classList.add('has-sel');
      $('[data-mpx-title]', mcard).textContent = blk(b.n);
      $('[data-mpx-area]', mcard).textContent = m2f(b.a);
      $('[data-mpx-plots]', mcard).textContent = b.p;
      $('[data-mpx-use]', mcard).textContent = b.u || L('See the plot schedule', 'انظر جدول القطع');
      $('[data-mpx-sizes]', mcard).textContent = b.s;
      mask.textContent = L('Ask about block ', 'اسأل عن بلوك ') + b.n; mask.setAttribute('data-n', b.n);
      drawBlock(b.n);
      if (msel) msel.value = String(b.n);
      mempty.hidden = true; mcard.hidden = false;
      mcard.classList.remove('is-in'); void mcard.offsetWidth; mcard.classList.add('is-in');
      var path = pathOf(n);
      if (opts.reveal && path && mscroll && mscroll.scrollWidth > mscroll.clientWidth) {
        var bb = path.getBoundingClientRect(), sr = mscroll.getBoundingClientRect();
        mscroll.scrollTo({ left: mscroll.scrollLeft + (bb.left + bb.width / 2) - (sr.left + sr.width / 2), behavior: 'smooth' });
      }
      setMin(false);
    };
    var setMin = function (on) {
      mpx.classList.toggle('is-min', on);
      if (mmin) { mmin.setAttribute('aria-expanded', on ? 'false' : 'true'); mmin.setAttribute('aria-label', on ? L('Show block details', 'إظهار تفاصيل البلوك') : L('Hide block details', 'إخفاء تفاصيل البلوك')); }
    };
    var clearSel = function () {
      cur = null; mpx.classList.remove('has-sel');
      $$('.mpx__block', msvg).forEach(function (p) { p.classList.remove('is-selected'); p.setAttribute('aria-pressed', 'false'); });
      mcard.hidden = true; mempty.hidden = false; if (msel) msel.value = '';
    };
    $$('.mpx__block', msvg).forEach(function (p) {
      p.setAttribute('aria-pressed', 'false');
      p.addEventListener('mouseenter', function (e) { p.classList.add('is-hover'); mpx.classList.add('has-hover'); showTip(p, e); });
      p.addEventListener('mousemove', function (e) { showTip(p, e); });
      p.addEventListener('mouseleave', function () { p.classList.remove('is-hover'); mpx.classList.remove('has-hover'); if (mtip) mtip.hidden = true; });
      p.addEventListener('focus', function () { p.classList.add('is-hover'); showTip(p); });
      p.addEventListener('blur', function () { p.classList.remove('is-hover'); if (mtip) mtip.hidden = true; });
      p.addEventListener('click', function () { select(+p.getAttribute('data-n'), { fromPlan: true }); });
      p.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(+p.getAttribute('data-n')); } });
    });
    if (msel) msel.addEventListener('change', function () { if (msel.value) select(+msel.value, { reveal: true }); else clearSel(); });
    $$('[data-mpx-step]', mpx).forEach(function (b) {
      b.addEventListener('click', function () {
        var i = mblocks.findIndex(function (x) { return x.n === cur; });
        var step = +b.getAttribute('data-mpx-step');
        var nx = i < 0 ? (step > 0 ? mblocks[0] : mblocks[mblocks.length - 1]) : mblocks[(i + step + mblocks.length) % mblocks.length];
        select(nx.n, { reveal: true });
      });
    });
    if (mmin) mmin.addEventListener('click', function () { setMin(!mpx.classList.contains('is-min')); });
    mask.addEventListener('click', function () { var f = $('#p-block'); if (f) f.value = mask.getAttribute('data-n'); });
    if (doc.classList.contains('motion') && hasIO) {
      new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { mpx.classList.add('is-in'); o.disconnect(); } }, { threshold: 0.3 }).observe(mcanvas);
    } else mpx.classList.add('is-in');
  }

  /* ---------- Life in the project: one image, a list that drives it ---------- */
  var lifex = $('[data-lifex-root]');
  if (lifex) {
    var lItems = $$('[data-lifex]', lifex), lImgs = $$('[data-lifex-img]', lifex), lCur = 0, lTimer = null;
    var lShow = function (i) {
      lCur = i;
      lItems.forEach(function (li, k) { li.classList.toggle('is-on', k === i); $('button', li).setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
      lImgs.forEach(function (im, k) { im.classList.toggle('is-on', k === i); });
    };
    var lStop = function () { if (lTimer) { clearInterval(lTimer); lTimer = null; } };
    lItems.forEach(function (li, k) {
      var btn = $('button', li);
      btn.addEventListener('click', function () { lStop(); lShow(k); });
      li.addEventListener('mouseenter', function () { if (window.matchMedia('(hover: hover)').matches) { lStop(); lShow(k); } });
    });
    // Advance on its own while in view, until someone chooses an item
    if (!reduce && hasIO) new IntersectionObserver(function (es) {
      if (es[0].isIntersecting && !lTimer && !lifex.dataset.touched) lTimer = setInterval(function () { lShow((lCur + 1) % lItems.length); }, 4200);
      else if (!es[0].isIntersecting) lStop();
    }, { threshold: 0.4 }).observe(lifex);
    lifex.addEventListener('pointerdown', function () { lifex.dataset.touched = '1'; lStop(); });
    lifex.addEventListener('mouseenter', function () { lifex.dataset.touched = '1'; lStop(); });
  }

  /* ---------- Port: the location diagram draws when it comes into view ---------- */
  var pmap = $('[data-port-map]');
  if (pmap) {
    if (doc.classList.contains('motion') && hasIO) new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { pmap.classList.add('is-drawn'); o.disconnect(); } }, { threshold: 0.35 }).observe(pmap);
    else pmap.classList.add('is-drawn');
  }

  /* ---------- Port: the location sequence plays when it comes into view ---------- */
  var pfilm = $('[data-port-film]');
  if (pfilm) {
    var pv = $('video', pfilm), prep = $('[data-port-replay]', pfilm);
    var pplay = function () { pv.currentTime = 0; var r = pv.play(); if (r && r.catch) r.catch(function () {}); if (prep) prep.hidden = true; };
    pv.addEventListener('ended', function () { if (prep) prep.hidden = false; });
    if (prep) prep.addEventListener('click', pplay);
    if (hasIO && !reduce) new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { pplay(); o.disconnect(); } }, { threshold: 0.5 }).observe(pv);
    else { pv.setAttribute('controls', ''); }
  }

  /* ---------- Map simulation ---------- */
  var map = $('.map:not(.map--photo)');
  if (map) {
    if (doc.classList.contains('motion')) {
      map.classList.add('is-ready');
      new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { map.classList.add('is-drawn'); o.disconnect(); } }, { threshold: 0.35 }).observe(map);
    } else map.classList.add('is-drawn');
    $$('.filters button').forEach(function (b) {
      b.addEventListener('click', function () {
        var cat = b.getAttribute('data-cat');
        $$('.filters button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        $$('.pin', map).forEach(function (p) { p.classList.toggle('is-hidden', cat !== 'all' && p.getAttribute('data-cat') !== cat); });
        $$('.distances li').forEach(function (li) { li.hidden = cat !== 'all' && li.getAttribute('data-cat') !== cat; });
      });
    });
  }

  /* ---------- Gallery ---------- */
  var gal = $('.gallery');
  if (gal) {
    var slides = $$('.gallery__slide', gal), idx = 0;
    var track = $('.gallery__track', gal), count = $('.gallery__count', gal), cap = $('.gallery__caption', gal);
    var go = function (n) {
      idx = (n + slides.length) % slides.length;
      track.style.transform = 'translateX(-' + (idx * 100) + '%)';
      slides.forEach(function (s, i) { s.classList.toggle('is-current', i === idx); s.setAttribute('aria-hidden', i === idx ? 'false' : 'true'); });
      count.textContent = String(idx + 1).padStart(2, '0') + ' / ' + String(slides.length).padStart(2, '0');
      cap.textContent = slides[idx].getAttribute('data-caption');
    };
    $('[data-gal-prev]', gal).addEventListener('click', function () { go(idx - 1); });
    $('[data-gal-next]', gal).addEventListener('click', function () { go(idx + 1); });
    var sx = null;
    track.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    track.addEventListener('touchend', function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) go(idx + (dx < 0 ? 1 : -1)); sx = null; });
    go(0);
  }

  /* ---------- Amenities arrows ---------- */
  var amenTrack = $('.amen__track');
  $$('[data-amen]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (!amenTrack) return;
      var dir = b.getAttribute('data-amen') === 'next' ? 1 : -1;
      if (window.__amenST) window.scrollTo({ top: window.__amenST.scroll() + dir * 380, behavior: 'smooth' });
      else amenTrack.scrollBy({ left: dir * 384, behavior: 'smooth' });
    });
  });

  /* ---------- Hero video: play only when it can ---------- */
  $$('video[data-hero]').forEach(function (v) {
    v.muted = true;
    if (reduce) { v.removeAttribute('autoplay'); v.pause(); return; }
    var p = v.play(); if (p && p.catch) p.catch(function () {});
  });

  /* ---------- Project film: sound toggle ---------- */
  $$('[data-film-sound]').forEach(function (b) {
    b.addEventListener('click', function () {
      var v = $('video[data-film]'); if (!v) return;
      v.muted = !v.muted;
      if (!v.muted) { v.currentTime = 0; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      b.textContent = v.muted ? L('Play with sound', 'تشغيل مع الصوت') : L('Mute', 'كتم الصوت');
    });
  });

  /* ---------- Arch geometry helpers ---------- */
  function archInset(el, w, h, alignBottom) {
    var W = el.offsetWidth, H = el.offsetHeight;
    var side = Math.max(0, (W - w) / 2);
    var top = alignBottom ? Math.max(0, H - h) : Math.max(0, (H - h) / 2);
    var bottom = alignBottom ? 0 : top;
    return 'inset(' + top + 'px ' + side + 'px ' + bottom + 'px ' + side + 'px round ' + (w / 2) + 'px ' + (w / 2) + 'px 0px 0px)';
  }
  var FULL = 'inset(0px 0px 0px 0px round 0px 0px 0px 0px)';

  /* ---------- Intro: logo assembles, an arch window rises and opens into the hero video ---------- */
  var hero = $('.hero');
  var introBrand = hero ? $('.intro-brand', hero) : null;
  function finishIntroState() {
    doc.classList.remove('intro-pending');
    if (!hero) return;
    hero.classList.remove('is-intro');
    if (introBrand) introBrand.hidden = true;
    var win = $('.hero__window', hero); if (win) win.style.clipPath = '';
    var skip = $('.intro-skip'); if (skip) skip.hidden = true;
    doc.classList.remove('intro-lock');
    introRunning = false;
    if (lenis) lenis.start();
    updateHeader();
  }
  function runIntro() {
    var fromCurtain = sget('aab-curtain') === '1';
    sset('aab-curtain', '0');
    if (!hero || !introBrand || !hasGsap || fromCurtain) { finishIntroState(); return; }
    try { history.scrollRestoration = 'manual'; } catch (e) {}
    window.scrollTo(0, 0);
    introRunning = true;
    doc.classList.add('intro-lock');
    if (lenis) lenis.stop();
    hero.classList.add('is-intro');
    var win = $('.hero__window', hero);
    var small = window.innerWidth < 600;
    var aw = small ? Math.min(150, window.innerWidth * 0.4) : 210, ah = small ? Math.min(230, window.innerHeight * 0.3) : Math.min(300, window.innerHeight * 0.36);
    var hidden = archInset(win, aw, 0, true).replace(/round [^)]+/, 'round ' + aw / 2 + 'px ' + aw / 2 + 'px 0px 0px');
    var risen = archInset(win, aw, ah, true);
    var q = function (s) { return $$(s, hero); };
    var tl = gsap.timeline({ defaults: { ease: 'power3.out' }, onComplete: finishIntroState });
    gsap.set(win, { clipPath: hidden, scale: 1 });
    gsap.set(q('.hero__copy > *, .scroll-cue, .concept-tag, .project-facts'), { autoAlpha: 0, y: 24 });
    gsap.set(header, { yPercent: -100, autoAlpha: 0 });
    tl.fromTo(q('.intro-logo .aab-intro__mark'), { clipPath: 'inset(100% 0% 0% 0%)', y: 14 }, { clipPath: 'inset(0% 0% 0% 0%)', y: 0, duration: 1, ease: 'power2.inOut' }, 0.2)
      .fromTo(q('.intro-logo .aab-intro__name'), { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.7 }, 0.85)
      .fromTo(q('.intro-logo .aab-intro__inv'), { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.6 }, 1.0)
      .fromTo(q('.intro-logo .aab-intro__rule'), { scaleX: 0 }, { scaleX: 1, duration: 0.9, ease: 'power2.out' }, 1.1)
      .fromTo(q('.intro-logo .aab-intro__shine'), { autoAlpha: 1, backgroundPosition: '100% 0' }, { backgroundPosition: '0% 0', duration: 0.8, ease: 'power1.inOut' }, 1.25)
      .fromTo(q('.intro-flank--l'), { autoAlpha: 0, x: 40 }, { autoAlpha: 1, x: 0, duration: 1 }, 1.2)
      .fromTo(q('.intro-flank--r'), { autoAlpha: 0, x: -40 }, { autoAlpha: 1, x: 0, duration: 1 }, 1.2)
      .fromTo(q('.intro-line'), { scaleY: 0 }, { scaleY: 1, duration: 0.7, ease: 'power2.inOut' }, 1.6)
      .fromTo(win, { clipPath: hidden }, { clipPath: risen, duration: 1, ease: 'power3.out', immediateRender: false }, 2.0)
      .fromTo(q('.hero__video'), { scale: 1.35 }, { scale: 1.15, duration: 1, ease: 'power2.out' }, 2.0)
      .fromTo(win, { clipPath: risen }, { clipPath: FULL, duration: 1.3, ease: 'power3.inOut', immediateRender: false }, 3.0)
      .to(q('.hero__video'), { scale: 1, duration: 1.3, ease: 'power3.inOut' }, 3.0)
      .to(introBrand, { autoAlpha: 0, y: -30, scale: 0.94, duration: 0.8, ease: 'power2.in' }, 3.0)
      .to(q('.hero__copy > *'), { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.09 }, 3.7)
      .to(q('.scroll-cue, .concept-tag, .project-facts'), { autoAlpha: 1, y: 0, duration: 0.7 }, 4.0)
      .to(header, { yPercent: 0, autoAlpha: 1, duration: 0.7, ease: 'power2.out', clearProps: 'transform,opacity,visibility' }, 3.9);
    doc.classList.remove('intro-pending');
    var skip = $('.intro-skip');
    if (skip) { skip.hidden = false; skip.addEventListener('click', function () { tl.progress(1); }); }
  }

  /* ---------- GSAP scroll motion ---------- */
  function initScroll() {
    if (!hasGsap) return;
    if (window.Lenis) {
      lenis = new window.Lenis({ duration: 1.15, smoothWheel: true });
      lenis.on('scroll', ST.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    }

    // Pinned sections first, in page order, so later triggers measure the pin spacing
    var mm0 = gsap.matchMedia();
    (window.__aabPins || []).forEach(function (f) { f(mm0); });
    // Amenities: pinned sideways scroll on desktop
    var mm = gsap.matchMedia();
    mm.add('(min-width: 1024px)', function () {
      var sec = $('.amen'), tr = $('.amen__track');
      if (!sec || !tr) return;
      var dist = function () { return Math.max(0, tr.scrollWidth - tr.parentElement.clientWidth); };
      var tween = gsap.to(tr, { x: function () { return -dist(); }, ease: 'none', scrollTrigger: { trigger: sec, start: 'top top', end: function () { return '+=' + dist(); }, pin: true, scrub: true, invalidateOnRefresh: true } });
      window.__amenST = tween.scrollTrigger;
      return function () { window.__amenST = null; };
    });
    // Arch stage: a small arch window opens to full screen while the words part
    $$('.arch-stage').forEach(function (stage) {
      var win = $('.arch-stage__window', stage), img = $('img, video', win);
      var wl = $('.arch-stage__word--l', stage), wr = $('.arch-stage__word--r', stage), cap = $('.arch-stage__caption', stage);
      var small = window.innerWidth < 600;
      var w = small ? Math.min(170, window.innerWidth * 0.46) : 260, h = small ? Math.min(250, window.innerHeight * 0.36) : Math.min(360, window.innerHeight * 0.46);
      var tl = gsap.timeline({ scrollTrigger: { trigger: stage, start: 'top top', end: '+=140%', pin: true, scrub: true, invalidateOnRefresh: true } });
      tl.fromTo(win, { clipPath: function () { return archInset(win, w, h, false); } }, { clipPath: FULL, ease: 'power2.inOut', duration: 1 }, 0)
        .fromTo(img, { scale: 1.4 }, { scale: 1, ease: 'power2.inOut', duration: 1 }, 0)
        .to(wl, { xPercent: -60, autoAlpha: 0, ease: 'power2.in', duration: 0.7 }, 0)
        .to(wr, { xPercent: 60, autoAlpha: 0, ease: 'power2.in', duration: 0.7 }, 0)
        .fromTo(cap, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.3 }, 0.75);
    });


    // Stacked panels: the covered panel shrinks and dims as the next arrives
    $$('.stack').forEach(function (stack) {
      var kids = $$(':scope > .panel, :scope > .over', stack);
      kids.forEach(function (panel, i) {
        var next = kids[i + 1];
        if (!next || !panel.classList.contains('panel')) return;
        var inner = $('.panel__inner', panel), media = $('.panel__media', panel), dim = $('.panel__dim', panel);
        var tl = gsap.timeline({ scrollTrigger: { trigger: next, start: 'top bottom', end: 'top top', scrub: true } });
        if (media) tl.to(media, { scale: 0.94, ease: 'none' }, 0);
        if (inner) tl.to(inner, { yPercent: -10, opacity: 0.3, ease: 'none' }, 0);
        if (dim) tl.to(dim, { opacity: 0.6, ease: 'none' }, 0);
      });
    });

    // Arch-topped panels flatten as they land
    $$('[data-arch-enter]').forEach(function (el) {
      gsap.fromTo(el, { clipPath: 'inset(0px 0px 0px 0px round 50vw 50vw 0vw 0vw)' }, {
        clipPath: 'inset(0px 0px 0px 0px round 0vw 0vw 0vw 0vw)', ease: 'none',
        scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 5%', scrub: true }
      });
    });

    // Arch frames grow from a narrow arch to the full frame, image settles
    $$('[data-arch-grow]').forEach(function (el) {
      var img = $('img', el);
      var tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 95%', end: 'center 55%', scrub: true } });
      tl.fromTo(el, { clipPath: 'inset(22% 26% 0% 26% round 999px 999px 0px 0px)' }, { clipPath: 'inset(0% 0% 0% 0% round 999px 999px 6px 6px)', ease: 'none' }, 0);
      if (img) tl.fromTo(img, { scale: 1.35 }, { scale: 1, ease: 'none' }, 0);
    });

    // Gentle parallax inside frames
    $$('[data-parallax]').forEach(function (frame) {
      var img = $('img', frame); if (!img) return;
      gsap.fromTo(img, { yPercent: -7, scale: 1.14 }, { yPercent: 7, scale: 1.14, ease: 'none', scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    // Big type moving sideways with the scroll
    $$('.marquee__track').forEach(function (tr) {
      gsap.fromTo(tr, { xPercent: 0 }, { xPercent: -38, ease: 'none', scrollTrigger: { trigger: tr.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    // Vision: words light up while scrolling
    var words = $$('.vision__text .w');
    if (words.length) gsap.to(words, { opacity: 1, ease: 'none', stagger: 0.05, scrollTrigger: { trigger: '.vision__text', start: 'top 80%', end: 'bottom 45%', scrub: true } });

    // Curved arch text turns slowly as the arch panel rises
    $$('.arch-text').forEach(function (svg) {
      gsap.fromTo($('textPath', svg), { attr: { startOffset: '60%' } }, { attr: { startOffset: '50%' }, ease: 'none', scrollTrigger: { trigger: svg, start: 'top bottom', end: 'top 20%', scrub: true } });
    });

    ST.refresh();
  }

  function start() { initScroll(); runIntro(); }
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
})();
