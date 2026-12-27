/* SPLITi · how the site moves (GSAP, ScrollTrigger, SplitText, Lenis).
   One idea runs through all of it: a whole that comes apart in four.
   Nothing here is needed to read or use the site. */
(function () {
  'use strict';
  var root = document.documentElement, App = window.SPLITI;
  window.__spliti = true;
  if (!root.classList.contains('motion') || !window.gsap || !App) { root.classList.remove('motion', 'arriving'); return; }
  gsap.registerPlugin(ScrollTrigger, SplitText);
  gsap.defaults({ ease: 'expo.out', duration: 1.1 });
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = gsap.utils.toArray, mm = gsap.matchMedia();
  var MOB = '(max-width:900px)', DESK = '(min-width:901px)', SPLIT = 'power4.inOut';

  // start point for one-off entrances: also right for things already on screen at load, and for the very end of a page
  function at(part) { return function (t) { return Math.min(t.trigger.getBoundingClientRect().top + scrollY - innerHeight * part, ScrollTrigger.maxScroll(window) - 2); }; }

  /* ---- smooth scrolling ------------------------------------------------------------------------- */
  var lenis = App.lenis = new Lenis({ lerp: .115, anchors: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(function (t) { lenis.raf(t * 1000); }); gsap.ticker.lagSmoothing(0);

  /* ---- moving between pages: four strips close, four strips open --------------------------------- */
  var wipe = $('#wipe'), strips = $$('#wipe i');
  var arriving = root.classList.contains('arriving');
  function clear() { gsap.set(strips, { scaleY: 0 }); gsap.set(wipe, { visibility: 'hidden' }); root.classList.remove('arriving'); }
  if (arriving) { gsap.set(wipe, { visibility: 'visible' }); gsap.fromTo(strips, { scaleY: 1, transformOrigin: '50% 0%' }, { scaleY: 0, duration: .75, stagger: .06, ease: SPLIT, onComplete: clear }); }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button || a.target || a.hasAttribute('download')) return;
    var u = new URL(a.href, location.href);
    if (u.protocol !== location.protocol || u.host !== location.host || !/\.html$/.test(u.pathname)) return;
    if (u.pathname === location.pathname) { if ($('#mnav').classList.contains('open')) App.menu(false); if (u.hash) { e.preventDefault(); try { history.pushState(null, '', u.hash); } catch (x) { /* some embedded frames refuse this */ } lenis.scrollTo(u.hash); } return; }
    e.preventDefault(); try { sessionStorage.spliti_wipe = 1; } catch (x) { /* private mode */ }
    gsap.set(wipe, { visibility: 'visible' });
    gsap.fromTo(strips, { scaleY: 0, transformOrigin: '50% 100%' }, { scaleY: 1, duration: .6, stagger: .05, ease: SPLIT, onComplete: function () { location.href = u.href; } });
  });
  window.addEventListener('pageshow', function (e) { if (e.persisted) clear(); });

  /* ---- headlines rise line by line ---------------------------------------------------------------- */
  document.fonts.ready.then(function () {
    $$('[data-split]').forEach(function (h) {
      SplitText.create(h, {
        type: 'lines', mask: 'lines', autoSplit: true, linesClass: 'sl-line', onSplit: function (s) {
          gsap.set(h, { visibility: 'visible' });
          return gsap.from(s.lines, { yPercent: 142, duration: 1.25, stagger: .1, delay: +(h.dataset.delay || 0) + (arriving ? .3 : 0), scrollTrigger: { trigger: h, start: at(.88), once: true } });
        }
      });
    });
    ScrollTrigger.refresh();
    var there = document.getElementById(location.hash.slice(1)); if (there) lenis.scrollTo(there, { immediate: true });   // scroll-padding-top in the stylesheet clears the header
  });

  /* ---- quiet reveals ------------------------------------------------------------------------------- */
  ScrollTrigger.batch('[data-r]', { start: at(.90), once: true, onEnter: function (els) { gsap.set(els, { transition: 'none' }); gsap.to(els, { opacity: 1, y: 0, duration: 1.15, overwrite: true, stagger: { each: .09, onComplete: function () { var e = this.targets()[0]; e.classList.add('in'); gsap.set(e, { clearProps: 'opacity,transform,translate,rotate,scale,transition' }); } } }); } });

  /* ---- pictures uncovered by four strips ----------------------------------------------------------- */
  $$('[data-slices]').forEach(function (el) {
    var c = document.createElement('div'); c.className = 'slc'; c.innerHTML = '<i></i><i></i><i></i><i></i>'; el.appendChild(c); el.classList.add('cutup');
    gsap.timeline({ scrollTrigger: { trigger: el, start: at(.78), once: true }, onComplete: function () { c.remove(); } })
      .to(c.children, { scaleY: 0, duration: 1.15, stagger: .08, ease: SPLIT }).fromTo(el.querySelector('img'), { scale: 1.22 }, { scale: 1, duration: 1.7, ease: 'power3.out' }, 0);
  });

  /* ---- hero ------------------------------------------------------------------------------------------ */
  (function () {
    var H = App.hero; if (!H) { gsap.fromTo('.hdr-in', { y: -30, opacity: 0 }, { y: 0, opacity: 1, duration: 1, delay: arriving ? .35 : .05 }); return; }
    var st = H.el, cols = $$('.sl', st), pays = $$('.pay', st), tag = $('.split-tag', st), nav = $('.split-nav', st), busy = false, timer, stopped = false, seen = true;
    var N = App.scenes.length, HOLD = 3.6, bars = $$('.split-nav [data-go]', st);
    var gap = function () { return parseFloat(getComputedStyle(st).columnGap) || 0; }, R = function () { return parseFloat(getComputedStyle(cols[1]).getPropertyValue('--rr')) || Math.min(40, Math.max(20, innerWidth * .025)); };
    var whole = { x: function (i) { return (1.5 - i) * (gap() + .8); }, borderRadius: function (i) { var r = R() + 'px'; return i === 0 ? r + ' 0px 0px ' + r : i === 3 ? '0px ' + r + ' ' + r + ' 0px' : '0px'; } };
    var parts = { x: 0, borderRadius: function () { return R() + 'px'; } };
    var W = function (k) { return $$('.sc[data-k="' + k + '"] .sc-w', st); }, S = function (k) { return $$('.sc[data-k="' + k + '"]', st); };
    // the picture itself floats a little and follows the pointer
    var pics = $$('.sc-w img', st); pics.forEach(function (p) { gsap.set(p, { x: 0, y: 0, xPercent: -50, yPercent: -50, rotation: parseFloat(getComputedStyle(p.parentNode).getPropertyValue('--rot')) || 0 }); });
    gsap.to(pics, { y: -12, duration: 2.8, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    if (matchMedia('(hover:hover)').matches) { var qx = gsap.quickTo(pics, 'x', { duration: 1, ease: 'power3' }); st.addEventListener('pointermove', function (e) { var b = st.getBoundingClientRect(); qx((e.clientX - b.left - b.width / 2) / b.width * -36); }); }

    function amounts(k) {
      $$('.js-amt', st).forEach(function (a, i) {
        var box = a.parentNode, b = document.createElement('span'); b.className = 'js-amt'; b.textContent = App.num(App.scenes[k].total / 4); box.appendChild(b); a.classList.remove('js-amt');
        gsap.set(b, { position: 'absolute', left: 0, top: 0 }); gsap.set(box, { position: 'relative', width: 'auto' });
        gsap.fromTo(b, { yPercent: 110 }, { yPercent: 0, duration: .8, delay: i * .06 }); gsap.to(a, { yPercent: -110, duration: .8, delay: i * .06, onComplete: function () { a.remove(); gsap.set(b, { position: 'static' }); } });
      });
    }
    function wait() {
      clearTimeout(timer); if (timer && timer.kill) timer.kill();
      if (stopped || !seen) return;
      timer = gsap.fromTo(bars[H.k], { '--p': 0 }, { '--p': 1, duration: HOLD, ease: 'none', onComplete: function () { H.go((H.k + 1) % N); } });
    }
    H.go = function (k, byHand) {
      if (busy || k === H.k) return; busy = true; if (timer && timer.kill) timer.kill();
      if (byHand) { stopped = true; pauseUi(); }
      var from = H.k, dir = 1;
      S(k).forEach(function (s) { s.classList.add('on'); s.style.zIndex = 2; }); S(from).forEach(function (s) { s.style.zIndex = 1; });
      gsap.timeline({ onComplete: function () { S(from).forEach(function (s) { s.classList.remove('on'); s.style.zIndex = ''; }); gsap.set(W(from), { xPercent: 0 }); busy = false; wait(); } })
        .to(pays, { yPercent: 135, duration: .45, stagger: .04, ease: 'power3.in' }, 0)
        .to(cols, Object.assign({ duration: .75, ease: SPLIT }, whole), .12)
        .fromTo(W(k), { xPercent: 100 * dir }, { xPercent: 0, duration: .95, ease: SPLIT }, .55).to(W(from), { xPercent: -28 * dir, duration: .95, ease: SPLIT }, .55)
        .add(function () { H.k = k; H.label(k); gsap.set(bars, { '--p': 1 }); amounts(k); }, .95)
        .to(cols, Object.assign({ duration: .95, ease: SPLIT }, parts), 1.32)
        .to(pays, { yPercent: 0, duration: .9, stagger: .07 }, 1.8);
    };
    var btn = $('#stPause');
    function pauseUi() { btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (stopped ? '<path d="M8 5.5v13l10.500-6.500L8 5.500z"/>' : '<path d="M9 6v12M15 6v12"/>') + '</svg>'; btn.setAttribute('aria-pressed', stopped); btn.setAttribute('aria-label', stopped ? App.tr('Play the slideshow') : App.tr('Pause the slideshow')); if (stopped) gsap.set(bars, { '--p': 1 }); }
    btn.addEventListener('click', function () { stopped = !stopped; pauseUi(); if (stopped) { if (timer && timer.kill) timer.kill(); } else if (!busy) wait(); });
    ScrollTrigger.create({ trigger: st, start: 'top bottom', end: 'bottom top', onToggle: function (s) { seen = s.isActive; if (seen) { if (!busy) wait(); } else if (timer && timer.kill) timer.kill(); } });

    // arrival: the picture lands whole, then the second half of the sentence splits it
    var tl = gsap.timeline({ delay: arriving ? .45 : .1, onComplete: function () { busy = false; wait(); } }); busy = true;
    gsap.set(cols, whole); gsap.set(pays, { yPercent: 135 }); gsap.set([tag, nav], { autoAlpha: 0 });
    tl.fromTo('.hdr-in', { y: -26, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1 }, 0)
      .fromTo('.hero .ln:nth-of-type(1)>span', { yPercent: 112, y: 0 }, { yPercent: 0, duration: 1.15 }, 0)
      .fromTo(st, { opacity: 0, y: 130 }, { opacity: 1, y: 0, duration: 1.3 }, .1)
      .fromTo(W(0).map(function (w) { return w.querySelector('img'); }), { scale: 1.3 }, { scale: 1, duration: 1.7 }, .1)
      .fromTo('.hero-row', { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 1.1 }, .35)
      .to(cols, Object.assign({ duration: 1.05, ease: SPLIT }, parts), .82)
      .fromTo('.hero .ln:nth-of-type(2)>span', { yPercent: 112, y: 0 }, { yPercent: 0, duration: 1.2 }, 1.02)
      .to(pays, { yPercent: 0, duration: 1, stagger: .08 }, 1.35).to([tag, nav], { autoAlpha: 1, duration: .7 }, 1.6);
  })();

  /* ---- three taps ------------------------------------------------------------------------------------- */
  (function () {
    var how = $('.how'); if (!how) return;
    var li = $$('.how-list>li:not(.how-bar)'), v = $('.how-v'), bar = $('.how-bar'), now = 0;
    function to(s) { if (s === now) return; now = s; v.dataset.s = s; li.forEach(function (l, i) { l.classList.toggle('on', i === s); }); if (s === 2) App.fill(v.querySelector('.js-prt-l'), 0), setTimeout(function () { App.fill(v.querySelector('.js-prt-l'), 1); }, 700); }
    ScrollTrigger.create({ trigger: how, start: 'top top', end: 'bottom bottom', onUpdate: function (s) { bar.style.setProperty('--p', s.progress); to(Math.min(2, Math.floor(s.progress * 3))); } });
    gsap.from('.how-v .ph', { y: 180, rotation: 5, duration: 1.4, scrollTrigger: { trigger: how, start: 'top 55%', once: true } });
    // the headings are also a way to jump
    li.forEach(function (l, i) { l.addEventListener('click', function (e) { if (e.target.closest('a')) return; var r = how.getBoundingClientRect().top + scrollY, d = how.offsetHeight - innerHeight; lenis.scrollTo(r + d * (i + .5) / 3); }); });
  })();

  /* ---- calculator: the amount runs up to 2,400 ---------------------------------------------------------- */
  if (App.calc) {
    var o = { v: 200 }; App.calc.set(200);
    gsap.to(o, { v: 2400, duration: 1.7, ease: 'power3.inOut', onUpdate: function () { if (!App.calc.touched) App.calc.set(Math.round(o.v / 100) * 100); }, scrollTrigger: { trigger: '.calc-amt', start: at(.80), once: true } });
    gsap.set('.blks .blk', { transition: 'none' });   // the blocks also fade by CSS when the plan changes: one driver at a time
    gsap.from('.blks .blk', { yPercent: 60, opacity: 0, duration: 1.1, stagger: .08, clearProps: 'all', scrollTrigger: { trigger: '.blks', start: at(.92), once: true } });
  }

  /* ---- one price becomes four: the price card turns over, and the payments fan out ------------------------- */
  if ($('.deck')) mm.add({ wide: DESK, slim: MOB }, function (c) {
    var wide = c.conditions.wide, box = $('.deck-c'), all = $('.pc-all'), li = $$('.deck li'), ln = $$('.deck .ln>span');
    var R = wide ? [-9, -3, 3, 9] : [-2.5, 2.5, 2.5, -2.5], Y = wide ? [12, 0, 0, 12] : [0, 0, 0, 0];
    var toMid = function (i, e) { return box.offsetWidth / 2 - e.offsetLeft - e.offsetWidth / 2; }, toRow = function (i, e) { return all.offsetTop + all.offsetHeight / 2 - e.offsetTop - e.offsetHeight / 2; };
    var alone = function () { var a = ln[0].parentNode, h = a.parentNode; return h.offsetWidth / 2 - (a.offsetLeft - h.offsetLeft) - a.offsetWidth / 2; };   // the first half of the headline starts centred
    gsap.set(ln[0].parentNode, { zIndex: 1 }); gsap.set([all, li], { transformPerspective: 1400 });
    gsap.set(li, { zIndex: function (i) { return 4 - i; }, rotation: 0, autoAlpha: 0 });   // today's payment is on top of the pile
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.deck', start: 'top top', end: 'bottom bottom', scrub: .4, invalidateOnRefresh: true } })
      .fromTo(ln[0].parentNode, { x: alone }, { x: 0, duration: 1.1, ease: 'power2.inOut' }, 1.35)
      .fromTo(ln[1], { yPercent: 142 }, { yPercent: 0, duration: 1, ease: 'power3.out' }, 2.4)
      .fromTo('.deck .lead', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .8 }, 3.3)
      .fromTo(all, { rotation: 0, rotationY: 0 }, { rotationY: 90, duration: .8, ease: 'power2.in' }, .5).set(all, { autoAlpha: 0 }, 1.3)
      .set(li, { autoAlpha: 1 }, 1.3)
      .fromTo(li, { x: toMid, y: toRow, yPercent: 0, rotation: 0, rotationY: -90 }, { x: toMid, y: toRow, yPercent: 0, rotation: 0, rotationY: 0, duration: .8, ease: 'power2.out' }, 1.3)
      .to(li, { x: 0, y: 0, yPercent: function (i) { return Y[i]; }, rotation: function (i) { return R[i]; }, duration: 2, stagger: { each: .12, from: 'end' }, ease: 'power3.inOut' }, 2.1)
      .to({}, { duration: 1 });
    gsap.from('.deck-s', { y: 110, duration: 1.4, scrollTrigger: { trigger: '.deck', start: 'top 60%', once: true } });
  });

  /* ---- the wheel of stores ---------------------------------------------------------------------------------- */
  (function () {
    var w = $('#wheel'); if (!w) return; var items = [].slice.call(w.children), n = items.length, step = function () { return parseFloat(getComputedStyle(w).getPropertyValue('--st')); };
    var tail = function () { return innerWidth < 900 ? 1.1 : 1.9; };   // where it stops: a phone shows one card at a time, so the last one gets to the middle
    var turn = gsap.fromTo(w, { rotation: function () { return step() * .9; } }, { rotation: function () { return -step() * (n - tail()); }, ease: 'none', scrollTrigger: { trigger: '.whl', start: 'top 70%', end: function () { return innerWidth < 900 ? 'bottom bottom' : 'bottom 90%'; }, scrub: .5, invalidateOnRefresh: true } });
    w.addEventListener('focusin', function (e) {   // with the keyboard, the wheel turns to the card you are on
      if (!e.target.matches(':focus-visible')) return; var t = turn.scrollTrigger, k = items.indexOf(e.target.closest('.whl-i'));
      lenis.scrollTo(t.start + (t.end - t.start) * Math.min(1, (.9 + k) / (.9 + n - tail())), { duration: .9 });
    });
  })();

  /* ---- the bento is alive while you look at it ----------------------------------------------------------------- */
  function alive(sel, make) { var el = $(sel); if (!el) return; var tl = make(el); tl.pause(0); ScrollTrigger.create({ trigger: el, start: 'top 82%', end: 'bottom top', onToggle: function (s) { if (s.isActive) tl.play(); else tl.pause(); } }); }
  alive('.b1', function (b) { return gsap.timeline().from(b.querySelectorAll('.stairs i'), { scaleY: 0, duration: 1.2, stagger: .1 }).from(b.querySelectorAll('.stairs .tick'), { scale: 0, duration: .7, stagger: .1, ease: 'back.out(2.4)' }, .45); });
  alive('.b2', function (b) { return gsap.timeline({ repeat: -1, yoyo: true }).fromTo(b.querySelectorAll('.zero-w .w'), { y: 5 }, { y: -5, duration: 2.6, stagger: .5, ease: 'sine.inOut' }); });
  alive('.b3', function (b) {
    var c = b.querySelectorAll('.chip'); return gsap.timeline({ repeat: -1, repeatDelay: 1.4 }).fromTo(c, { y: -46, opacity: 0, scale: .9 }, { y: 0, opacity: 1, scale: 1, duration: .9, stagger: .85, ease: 'back.out(1.5)' }).to(c, { opacity: 0, y: 24, duration: .45, stagger: .05, ease: 'power2.in' }, '+=2.4');
  });
  alive('.b4', function (b) { return gsap.timeline().from(b.querySelectorAll('.prot-r i'), { scale: .4, opacity: 0, duration: .8, stagger: .1, ease: 'back.out(1.7)' }).from(b.querySelector('.tag'), { y: 20, opacity: 0, duration: .7 }, '-=.3'); });
  alive('.b5', function (b) {
    var c = b.querySelector('.prt'), t = gsap.timeline({ repeat: -1, repeatDelay: 1.2 }); [1, 2, 3, 4].forEach(function (k) { t.add(function () { App.fill(c, k); }, .3 + k * .22); });
    return t.fromTo(c, { scale: 1 }, { scale: 1.1, duration: .28, yoyo: true, repeat: 1, ease: 'power2.out' }, 1.2).add(function () { App.fill(c, 1); }, 3.1);
  });

  /* ---- how it works: cards stack, each one stepping back as the next arrives ------------------------------------ */
  $$('.stk-i').forEach(function (c, i, all) {
    if (i === all.length - 1) return;
    gsap.to(c, { scale: 1 - (all.length - i) * .012, ease: 'none', scrollTrigger: { trigger: all[i + 1], start: 'top bottom', end: 'top 120px', scrub: true } });
  });

  /* ---- shop: products float around the search, near ones move more than far ones ------------------------------- */
  (function () {
    var f = $('#float'); if (!f) return; var P = $$('#float span');
    P.forEach(function (s, i) {
      var d = +s.dataset.d, im = s.firstElementChild; gsap.set(s, { x: 0, y: 0, xPercent: -50, yPercent: -50 });
      gsap.from(im, { scale: .3, autoAlpha: 0, duration: 1.3, delay: .15 + i * .07 + (arriving ? .3 : 0), ease: 'back.out(1.5)' });
      gsap.to(s, { y: -16 * d, duration: 2.6 + i * .23, yoyo: true, repeat: -1, ease: 'sine.inOut' });
      gsap.to(f.children[i], { yPercent: -70 * d, ease: 'none', scrollTrigger: { trigger: f, start: 'top top', end: 'bottom top', scrub: .5 } });
      s.qx = gsap.quickTo(im, 'x', { duration: 1.1, ease: 'power3' }); s.qr = gsap.quickTo(im, 'y', { duration: 1.1, ease: 'power3' });
    });
    if (matchMedia('(hover:hover)').matches) f.parentNode.addEventListener('pointermove', function (e) {
      var x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5; P.forEach(function (s) { s.qx(-46 * x * s.dataset.d); s.qr(-34 * y * s.dataset.d); });
    });
  })();

  /* ---- business: the photo grows column by column, then the money travels ---------------------------------------- */
  if ($('#rise')) {
    var rise = $$('#rise i'), rr = getComputedStyle(rise[0]).clipPath.match(/round\s+(.+)\)/);
    gsap.fromTo(rise, { clipPath: 'inset(100% 0% 0% 0% round ' + (rr ? rr[1] : '30px') + ')' }, { clipPath: function (i, e) { return 'inset(' + (100 - 100 * getComputedStyle(e).getPropertyValue('--h')) + '% 0% 0% 0% round ' + (rr ? rr[1] : '30px') + ')'; }, duration: 1.5, stagger: .11, ease: SPLIT, delay: arriving ? .3 : .05 });
    gsap.from('#rise img', { scale: 1.2, duration: 2.1, transformOrigin: '50% 100%', ease: 'power3.out', delay: arriving ? .3 : .05 });
    gsap.from('.grow i', { scaleY: 0, duration: 1.2, stagger: .1, scrollTrigger: { trigger: '.grow', start: 'top 80%', once: true } });
  }
  if ($('#flow')) gsap.fromTo('#flow .flow-l', { '--p': 0 }, { '--p': 1, ease: 'none', scrollTrigger: { trigger: '#flow', start: 'top 82%', end: 'top 26%', scrub: .5 } });
  if ($('#code')) {   // the snippet types itself, line by line
    gsap.from('#code .cl', { autoAlpha: 0, x: -14, duration: .5, stagger: .13, ease: 'power2.out', scrollTrigger: { trigger: '#code', start: at(.85), once: true } });
  }

  /* ---- app, about, security ---------------------------------------------------------------------------------------- */
  if ($('.at')) {
    var ad = arriving ? .3 : .05; gsap.fromTo('.at .ln>span', { yPercent: 112, y: 0 }, { yPercent: 0, duration: 1.3, stagger: .12, delay: ad });
    gsap.from('.at .phone', { yPercent: 46, rotation: -6, duration: 1.6, delay: ad }); var bar = $('.lim .p-lim i'); gsap.fromTo(bar, { '--v': 0 }, { '--v': bar.style.getPropertyValue('--v'), duration: 1.4, scrollTrigger: { trigger: '.lim', start: 'top 80%', once: true } });
  }
  $$('#four>div').forEach(function (d, i) {   // four places, one country: columns part, then drift at their own pace
    gsap.from(d, { x: function () { return (1.5 - i) * (parseFloat(getComputedStyle(d.parentNode).columnGap) || 0); }, clipPath: 'inset(' + (i % 2 ? '100% 0% 0% 0%' : '0% 0% 100% 0%') + ' round 40px)', duration: 1.5, delay: .1 + i * .09 + (arriving ? .3 : 0), ease: SPLIT, clearProps: 'clipPath,transform' });
    gsap.fromTo(d.firstElementChild, { yPercent: i % 2 ? -6 : 6 }, { yPercent: i % 2 ? 6 : -6, ease: 'none', scrollTrigger: { trigger: '#four', start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  if ($('#vault')) { gsap.from('.vt', { y: 120, rotation: 8, autoAlpha: 0, duration: 1.5, delay: arriving ? .3 : .1 }); gsap.from('.vt-o i', { y: 24, autoAlpha: 0, duration: .7, stagger: .1, delay: arriving ? .9 : .7 }); gsap.from('.vault .chip', { y: 34, autoAlpha: 0, scale: .9, duration: .9, stagger: .18, delay: arriving ? 1.5 : 1.3, ease: 'back.out(1.6)' }); }
  $$('.ask img').forEach(function (g) { gsap.from(g, { yPercent: 26, ease: 'none', scrollTrigger: { trigger: g.parentNode, start: 'top bottom', end: 'top 35%', scrub: .5 } }); });

  /* ---- checkout: each step of the sheet arrives in order -------------------------------------------------------------- */
  App.sheet = function (k) {
    gsap.set('#s' + k + '>*', { transition: 'none' });
    gsap.from('#s' + k + '>*', { y: 26, opacity: 0, duration: .8, stagger: .05, clearProps: 'opacity,transform,translate,rotate,scale,transition' });
    if (k === 1) gsap.from('.otp', { scale: .6, opacity: 0, duration: .7, stagger: .07, ease: 'back.out(1.8)', clearProps: 'opacity,transform,translate,rotate,scale' });
    if (k === 3) { var c = $('#bars .prt'); App.fill(c, 0); gsap.fromTo(c, { scale: .6 }, { scale: 1, duration: 1.1, ease: 'back.out(1.5)' }); setTimeout(function () { App.fill(c, 1); }, 650); }
  };

  /* ---- three languages, one offer ---------------------------------------------------------------------------------- */
  $$('.lang-r').forEach(function (r) { var t = gsap.timeline({ repeat: -1 }); [1, 2, 3].forEach(function (k) { t.to(r, { yPercent: -25 * k, duration: .8, ease: SPLIT }, '+=1.7'); }); });

  /* ---- parallax ------------------------------------------------------------------------------------------------------ */
  $$('.end-v img').forEach(function (g) { gsap.fromTo(g, { yPercent: -10 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: g.closest('.end'), start: 'top bottom', end: 'bottom bottom', scrub: true } }); });
  $$('[data-par]').forEach(function (e) { gsap.fromTo(e, { yPercent: +e.dataset.par }, { yPercent: -e.dataset.par, ease: 'none', scrollTrigger: { trigger: e.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } }); });
  $$('.app-bg .prt').forEach(function (c) { gsap.fromTo(c.querySelectorAll('.w'), { y: function (i) { return i % 2 ? -9 : 9; } }, { y: function (i) { return i % 2 ? 9 : -9; }, ease: 'none', scrollTrigger: { trigger: c.closest('.panel'), start: 'top bottom', end: 'bottom top', scrub: .8 } }); });
  mm.add(DESK, function () { if ($('.app .phone')) gsap.from('.app .phone', { y: 170, rotation: -5, ease: 'none', scrollTrigger: { trigger: '.app', start: 'top bottom', end: 'top 30%', scrub: .6 } }); });

  /* ---- the footer name comes together ----------------------------------------------------------------------------------- */
  gsap.timeline({ scrollTrigger: { trigger: '.giant', start: 'top bottom', end: 'max', scrub: .5 } }).fromTo('.g-a', { xPercent: -13 }, { xPercent: 0, ease: 'none' }, 0).fromTo('.g-b', { xPercent: 13 }, { xPercent: 0, ease: 'none' }, 0);

  App.arriving = arriving; App.SPLIT = SPLIT; App.mm = mm;
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
