/* SPLITi · how the site works. No dependencies: everything here runs without motion.js. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  // Languages: the English text is the key. On other pages assets/<language>.js (made by build.py) brings the translations.
  var WORDS = window.SPLITI_WORDS || {};
  var tr = function (s, v) { s = WORDS[s] || s; return v ? s.replace(/\{(\w+)\}/g, function (m, k) { return v[k]; }) : s; };
  var num = function (v, d) { return v.toLocaleString(WORDS.locale || 'en-US', { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/\u202f/g, '\u00a0'); };
  var fmt = function (v) { return num(v, 2); }, fmt0 = function (v) { return num(Math.round(v), 0); };
  var plain = function (s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u0153/g, 'oe').toLowerCase(); };   // for searching: é finds e
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var App = window.SPLITI = { tr: tr, num: fmt0 };

  /* ---- payment meter: a card cut into n parts, the first `paid` ones filled (build.py draws the same one) ---- */
  App.parts = function (n, paid, size) {
    var gap = n === 6 ? 5 : 6, big = n === 6 ? 8.5 : 13, small = n === 6 ? 2.5 : 3.5, w = (100 - gap * (n - 1)) / n, out = '';
    for (var i = 0; i < n; i++) {
      var a = i ? small : big, b = i === n - 1 ? big : small, h = (w - a - b).toFixed(2);
      out += '<path class="w' + (i < paid ? ' on' : '') + '" d="M' + (i * (w + gap) + a).toFixed(2) + ' 6h' + h + 'a' + b + ' ' + b + ' 0 0 1 ' + b + ' ' + b + 'v' + (88 - 2 * b) + 'a' + b + ' ' + b + ' 0 0 1 -' + b + ' ' + b +
        'h-' + h + 'a' + a + ' ' + a + ' 0 0 1 -' + a + ' -' + a + 'v-' + (88 - 2 * a) + 'a' + a + ' ' + a + ' 0 0 1 ' + a + ' -' + a + 'z"/>';
    }
    return '<svg class="prt" width="' + size + '" height="' + size + '" viewBox="0 0 100 100" aria-hidden="true">' + out + '</svg>';
  };
  App.fill = function (el, paid) { $$('.w', el).forEach(function (w, i) { w.classList.toggle('on', i < paid); }); };

  function toast(msg, note) {   // note: something to fix or to know, so no green tick
    var t = $('#toast'); if (!t) return;
    $('#toast-t').textContent = msg; t.classList.toggle('note', !!note); t.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('show'); }, 4200);
  }
  $$('[data-toast]').forEach(function (b) { b.addEventListener('click', function () { toast(b.dataset.toast); }); });

  /* ---- header and mobile menu ---------------------------------------------------------------- */
  var hdr = $('#hdr'), burger = $('#burger'), mnav = $('#mnav');
  var onScroll = function () { hdr.classList.toggle('scrolled', window.scrollY > 40); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  function menu(open) {
    mnav.classList.toggle('open', open); hdr.classList.toggle('menu', open);
    burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', open ? tr('Close menu') : tr('Open menu'));
    document.body.style.overflow = open ? 'hidden' : '';
    $('#main').inert = open; $('.foot').inert = open;
    if (App.lenis) App.lenis[open ? 'stop' : 'start']();
  }
  burger.addEventListener('click', function () { menu(!mnav.classList.contains('open')); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && mnav.classList.contains('open')) { menu(false); burger.focus(); } });
  matchMedia('(min-width:901px)').addEventListener('change', function (e) { if (e.matches) menu(false); });
  App.menu = menu;
  $$('[data-lang]').forEach(function (a) { a.addEventListener('click', function () { a.hash = location.hash; }); });   // the other language opens at the same place

  /* ---- segmented controls: a thumb that slides to the chosen button --------------------------- */
  function seg(el) {
    var thumb = $('.thumb', el); if (!thumb) return;
    var place = function () { var b = $('.on', el); if (!b) return; thumb.style.width = b.offsetWidth + 'px'; thumb.style.transform = 'translateX(' + b.offsetLeft + 'px)'; };
    place(); new ResizeObserver(place).observe(el); el.addEventListener('segchange', place);
  }
  $$('.seg').forEach(seg);

  /* ---- numbers that count up (the final value is already in the HTML) ------------------------- */
  if (!calm) $$('.count').forEach(function (el) {
    var to = +el.dataset.to, pre = el.dataset.prefix || '', suf = el.dataset.suffix || '';
    var o = new IntersectionObserver(function (es) {
      if (!es.some(function (e) { return e.isIntersecting; })) return;
      o.disconnect(); var t0 = performance.now();
      (function step(t) {
        var p = Math.min(1, Math.max(0, (t - t0) / 1500)), e = 1 - Math.pow(1 - p, 4);
        el.textContent = pre + fmt0(to * e) + suf; if (p < 1) requestAnimationFrame(step);
      })(t0);
    }, { threshold: .5 });
    o.observe(el);
  });

  /* ---- accordions ----------------------------------------------------------------------------- */
  $$('.faq-b').forEach(function (b, k) {
    var item = b.closest('.faq-i'), box = $('.faq-a', item), group = item.closest('.faq');
    box.id = box.id || 'faq-' + k; b.setAttribute('aria-controls', box.id);
    b.addEventListener('click', function () {
      var open = item.classList.contains('open');
      if (group.dataset.single !== 'false') $$('.faq-i.open', group).forEach(function (i) { i.classList.remove('open'); $('.faq-b', i).setAttribute('aria-expanded', 'false'); });
      item.classList.toggle('open', !open); b.setAttribute('aria-expanded', String(!open));
    });
  });

  /* ---- forms: nothing is sent yet, and the messages say so. Change them when the forms are connected ---- */
  $$('form.js-waitlist').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var i = $('input', f), ok = /^\S+@\S+\.\S+$/.test(i.value);
      i.setAttribute('aria-invalid', String(!ok));
      if (!ok) { i.focus(); toast(tr('Please enter a valid email address.'), true); return; }
      toast(tr('That address works. This is a prototype, so nothing was sent.')); f.reset(); i.removeAttribute('aria-invalid');
    });
  });
  $$('form.js-partner').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault(); if (!f.checkValidity()) { f.reportValidity(); return; }
      var ok = $('.form-ok', f.parentElement); f.hidden = true; if (ok) { ok.hidden = false; ok.focus(); }
      toast(tr('All fields look good. This is a prototype, so nothing was sent.'));
    });
  });

  /* ---- hero: four purchases, each split in four ------------------------------------------------ */
  var split = $('#split');
  if (split) {
    var scenes = App.scenes = [
      { name: tr('Runner One sneakers'), shop: 'Atlas Kicks', total: 2400 }, { name: tr('Three-seat leather sofa'), shop: 'Medina Home', total: 6800 },
      { name: tr('Floral satin heels'), shop: 'Kaftan Studio', total: 1600 }, { name: tr('Fixed-gear bicycle'), shop: 'Tanja Cycles', total: 4800 }];
    var hero = App.hero = {
      k: 0, el: split,
      label: function (k) {
        $('#stName').textContent = scenes[k].name; $('#stShop').textContent = scenes[k].shop + ' · ' + tr('{amount} MAD', { amount: fmt0(scenes[k].total) });
        $$('.split-nav [data-go]').forEach(function (b, i) { b.classList.toggle('on', i === k); if (i === k) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
      },
      go: function (k) {   // the calm version; motion.js replaces it
        $$('.sc', split).forEach(function (s) { s.classList.toggle('on', +s.dataset.k === k); });
        $$('.js-amt', split).forEach(function (a) { a.textContent = fmt0(scenes[k].total / 4); });
        hero.k = k; hero.label(k);
      }
    };
    $$('.split-nav [data-go]').forEach(function (b) { b.addEventListener('click', function () { hero.go(+b.dataset.go, true); }); });
    if (calm) $('#stPause').hidden = true;
  }

  /* ---- instalment calculator -------------------------------------------------------------------- */
  var calc = $('#calc');
  if (calc) {
    var defs = {
      p3: { name: tr('Pay in 3 · monthly'), n: 3, cad: tr('monthly'), unit: 'month' }, p4: { name: tr('Pay in 4 · every 2 weeks'), n: 4, cad: tr('every 2 weeks'), unit: 'week' },
      p6: { name: tr('Pay in 6 · monthly'), n: 6, cad: tr('monthly'), unit: 'month' }
    };
    var amt = $('#amt'), st = { amount: +amt.value, plan: 'p4' }, sched = $('#sched'), rng = $('#rng'), thumb = $('#thumb'), shown = 0;
    sched.innerHTML = '<li class="blk"><span></span><b></b></li>'.repeat(6);
    var blks = $$('.blk', sched);
    var draw = function () {
      var d = defs[st.plan], a = st.amount, per = Math.floor(a / d.n * 100) / 100, last = Math.round((a - per * (d.n - 1)) * 100) / 100, v = (a - 200) / 19800;
      $('#amtOut').textContent = fmt0(a); $('#totOut').textContent = fmt0(a); $('#planName').textContent = d.name;
      $('#perOut').textContent = fmt(per); $('#nOut').textContent = d.n; $('#cadOut').textContent = d.cad; sched.dataset.n = d.n;
      blks.forEach(function (b, i) {
        var on = i < d.n; b.classList.toggle('off', !on); b.setAttribute('aria-hidden', !on); if (!on) return;
        b.firstChild.textContent = i === 0 ? tr('Today') : d.unit === 'week' ? tr('In {n} weeks', { n: i * 2 }) : i === 1 ? tr('In {n} month', { n: i }) : tr('In {n} months', { n: i });
        b.lastChild.textContent = fmt(i === d.n - 1 ? last : per);
      });
      rng.style.setProperty('--v', v); amt.setAttribute('aria-valuetext', tr('{amount} MAD', { amount: fmt0(a) }));
      if (shown !== d.n) { thumb.innerHTML = App.parts(d.n, 1, 70); shown = d.n; }
      $$('.plan-btn', calc).forEach(function (b) { var on = b.dataset.plan === st.plan; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      $('.seg', calc).dispatchEvent(new Event('segchange'));
    };
    App.calc = { el: calc, touched: false, set: function (a) { st.amount = a; amt.value = a; draw(); } };
    amt.addEventListener('input', function () { App.calc.touched = true; st.amount = +amt.value; draw(); });
    $$('.plan-btn', calc).forEach(function (b) { b.addEventListener('click', function () { App.calc.touched = true; st.plan = b.dataset.plan; draw(); }); });
    draw();
  }

  /* ---- how it works: one purchase, cut into 3, 4 or 6 parts ------------------------------------- */
  if ($('#htSeg')) {
    var box = $('#htParts'), TOTAL_HT = 2400;
    var slice = function (n) {
      var out = '';
      for (var i = 0; i < n; i++) {
        var k = n === 4 ? i * 2 : i;
        out += '<div' + (i ? '' : ' class="on"') + '><span>' + (!i ? tr('Today') : n === 4 ? tr('{n} weeks', { n: k }) : k === 1 ? tr('{n} month', { n: k }) : tr('{n} months', { n: k })) + '</span><b>' + TOTAL_HT / n + '</b></div>';
      }
      box.dataset.n = n; box.innerHTML = out;
    };
    $$('#htSeg button').forEach(function (b) {
      b.addEventListener('click', function () {
        var n = +b.dataset.n; slice(n);
        $$('#htSeg button').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
        $('#htSeg').dispatchEvent(new Event('segchange'));
        var v = { n: n, each: TOTAL_HT / n };
        $('#htNote').textContent = n === 4 ? tr('2,400 MAD becomes {n} payments of {each} MAD, every 2 weeks.', v) : tr('2,400 MAD becomes {n} payments of {each} MAD, monthly.', v);
      });
    });
  }

  /* ---- filterable lists: the shop and the help center. Every word typed has to be there, in any order, with or without a final s ---- */
  function filterList(o) {
    var root = $(o.root); if (!root) return;
    var items = $$(o.item, root), chips = $$('.chipf[data-cat]'), input = $(o.search), cat = 'all', q = [], label = {};
    chips.forEach(function (c) { label[c.dataset.cat] = c.textContent; });
    var texts = items.map(function (i) { return plain(o.text(i, label) + ' ' + (i.dataset.tags || '')); });
    function apply(animate) {
      var before = animate && !calm ? items.map(function (i) { return i.hidden ? null : i.getBoundingClientRect(); }) : null, n = 0;
      items.forEach(function (i, k) { var ok = (cat === 'all' || i.dataset.cat === cat) && q.every(function (w) { return texts[k].indexOf(w) > -1; }); i.hidden = !ok; if (ok) n++; });
      root.classList.toggle('filtered', n < items.length);
      $(o.empty).hidden = n > 0; if (o.count) o.count(n, cat === 'all' ? '' : label[cat]);
      if (before) items.forEach(function (i, k) {   // the ones that stay glide to their new place
        if (i.hidden) return; var b = before[k], a = i.getBoundingClientRect();
        if (b) { if (a.top !== b.top || a.left !== b.left) i.animate([{ transform: 'translate(' + (b.left - a.left) + 'px,' + (b.top - a.top) + 'px)' }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.16,1,.3,1)' }); }
        else i.animate([{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.16,1,.3,1)' });
      });
      if (window.ScrollTrigger) { clearTimeout(apply.t); apply.t = setTimeout(function () { window.ScrollTrigger.refresh(); }, 700); }
    }
    function pick(c) {
      cat = c;
      chips.forEach(function (x) { var on = x.dataset.cat === c, row = x.parentNode; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); if (on) row.scrollTo({ left: x.offsetLeft - (row.clientWidth - x.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' }); });
      apply(true);
    }
    input.addEventListener('input', function () { q = plain(input.value).split(/[\s'\u2019]+/).filter(Boolean).map(function (w) { return w.length > 3 ? w.replace(/[sx]$/, '') : w; }); apply(true); });
    var form = input.closest('form'); if (form) form.addEventListener('submit', function (e) { e.preventDefault(); root.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }); });
    chips.forEach(function (c) { c.addEventListener('click', function () { pick(c.dataset.cat); }); });
    // arriving with a category in the address (shop.html#fashion): filter, and show the filter and its results together
    var wanted = location.hash.slice(1).toLowerCase(), hit = chips.filter(function (c) { return wanted && c.dataset.cat !== 'all' && c.dataset.cat.toLowerCase().replace(/\s+/g, '-') === wanted; })[0];
    if (hit) { pick(hit.dataset.cat); for (var y = -100, e = hit; e; e = e.offsetParent) y += e.offsetTop; window.scrollTo(0, y); } else apply(false);
  }
  filterList({ root: '#shopGrid', item: '.store', search: '#shopSearch', empty: '#shopEmpty', text: function (s, label) { return s.dataset.name + ' ' + label[s.dataset.cat]; }, count: function (n, title) {
    var one = new Intl.PluralRules(document.documentElement.lang).select(n) === 'one';   // English says 0 stores, French says 0 boutique
    $('#shopCount').textContent = one ? tr('{n} store', { n: n }) : tr('{n} stores', { n: n }); $('#shopTitle').textContent = title || tr('Partner stores');
  } });
  filterList({ root: '#helpList', item: '.faq-i', search: '#helpSearch', empty: '#helpEmpty', text: function (i) { return i.textContent; } });

  /* ---- the phone: tabs, and an "early payment" you can actually make ----------------------------- */
  $$('.phone').forEach(function (ph) {
    var tabs = $$('.ptab', ph), panes = $$('.pane', ph), box = $('.panes', ph);
    function show(id) {
      tabs.forEach(function (t) { var on = t.dataset.pane === id; t.classList.toggle('on', on); t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; });
      panes.forEach(function (p) { p.classList.toggle('on', p.id === id); }); box.scrollTop = 0;
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { show(t.dataset.pane); });
      t.addEventListener('keydown', function (e) { var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault(); var n = tabs[(i + d + tabs.length) % tabs.length]; show(n.dataset.pane); n.focus(); });
    });
    $$('[data-go]', ph).forEach(function (b) { b.addEventListener('click', function () { show(b.dataset.go); }); });
    show('pane-home');
    var paid = 1, LIMIT = 12000, others = 551 + 2875, text = function (s, v) { $$(s, ph).forEach(function (e) { e.textContent = v; }); };
    var pay = $('.js-payearly', ph);
    if (pay) pay.addEventListener('click', function () {
      paid = paid === 4 ? 1 : paid + 1; var used = others + (4 - paid) * 600, done = paid === 4;
      text('.js-avail', fmt(LIMIT - used)); text('.js-used', fmt(used)); text('.js-atlas-tag', done ? tr('Paid') : tr('{n} of 4 paid', { n: paid }));
      text('.js-atlas-next', done ? tr('All 4 payments done') : paid === 1 ? tr('Payment {k} of 4 · Fri', { k: 2 }) : tr('Payment {k} of 4 · in {n} weeks', { k: paid + 1, n: (paid - 1) * 2 })); text('.js-atlas-amt', done ? tr('Paid') : fmt(600));
      $$('.js-limbar', ph).forEach(function (e) { e.style.setProperty('--v', used / LIMIT); });
      $$('.js-atlas .prt', ph).forEach(function (c) { App.fill(c, paid); });
      toast(done ? tr('Demo: Atlas Kicks is fully paid. Your limit is back.') : paid === 1 ? tr('Demo reset: back to 1 of 4 paid.') : tr('Demo: paid 600.00 MAD early. No penalty, limit restored instantly.'));
    });
  });

  /* ---- what could SPLITi add to a store? ---------------------------------------------------------- */
  if ($('#roi')) {
    var sales = $('#roiSales'), shr = $('#roiShare');
    var roi = function () {
      var s = +sales.value, share = +shr.value / 100, extra = s * .24, fees = (s + extra) * share * .04, net = extra - fees;
      $('#roiSalesOut').textContent = fmt0(s); $('#roiShareOut').textContent = Math.round(share * 100); $('#roiExtra').textContent = fmt0(extra);
      $('#roiFee').textContent = fmt0(fees); $('#roiNet').textContent = fmt0(net); $('#roiAnnual').textContent = fmt0(net * 12);
      [sales, shr].forEach(function (i) { i.style.setProperty('--v', (i.value - i.min) / (i.max - i.min)); });
      var bars = $('#roiBars'); if (bars) { bars.style.setProperty('--a', s / 2480000); bars.style.setProperty('--b', extra / 2480000); }
    };
    sales.addEventListener('input', roi); shr.addEventListener('input', roi); roi();
  }

  /* ---- checkout demo ------------------------------------------------------------------------------- */
  if ($('#co')) {
    var S = { method: 'split', step: 0, plan: 'p4' }, TOTAL = 2400, modal = $('#modal'), sheet = $('.sheet', modal), opener;
    var plans = { p3: { title: tr('Pay in 3'), sub: tr('Monthly'), n: 3, per: tr('per month'), next: tr('is due in 1 month') }, p4: { title: tr('Pay in 4'), sub: tr('Every 2 weeks'), n: 4, per: tr('every 2 weeks'), next: tr('is due in 2 weeks') }, p6: { title: tr('Pay in 6'), sub: tr('Monthly'), n: 6, per: tr('per month'), next: tr('is due in 1 month') } };
    $('#planList').innerHTML = Object.keys(plans).map(function (id) {
      var d = plans[id]; return '<button type="button" role="radio" class="plan" data-plan="' + id + '">' + App.parts(d.n, 1, 54) + '<span><b>' + d.title + '</b><small>' + tr('{every} · 0% interest', { every: d.sub }) + '</small></span><span class="r num"><b>' + fmt(TOTAL / d.n) + '</b><small>' + tr('MAD {per}', { per: d.per }) + '</small></span></button>';
    }).join('');
    var render = function (prev) {
      var isSplit = S.method === 'split', p = plans[S.plan];
      [['#optSplit', isSplit], ['#optCard', !isSplit]].forEach(function (x) { $(x[0]).classList.toggle('on', x[1]); $(x[0]).setAttribute('aria-checked', x[1]); $(x[0]).tabIndex = x[1] ? 0 : -1; });
      $('#splitPrev').hidden = !isSplit; $('#ctaLabel').textContent = isSplit ? tr('Continue with SPLITi') : tr('Pay 2,400.00 MAD');
      modal.classList.toggle('open', S.step > 0); document.body.style.overflow = S.step ? 'hidden' : ''; if (App.lenis) App.lenis[S.step ? 'stop' : 'start']();
      [1, 2, 3].forEach(function (k) { $('#s' + k).hidden = S.step !== k; $('#dot' + k).classList.toggle('on', k <= S.step); });
      $$('#planList .plan').forEach(function (b) { var on = b.dataset.plan === S.plan; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
      $$('.dueToday').forEach(function (e) { e.textContent = fmt(TOTAL / p.n); });
      $('#nextWhen').textContent = p.next; $('#bars').innerHTML = App.parts(p.n, S.step === 3 ? 1 : 0, 190);
      if (S.step && S.step !== prev) { var h = $('#s' + S.step + ' h2'); h.tabIndex = -1; h.focus({ preventScroll: true }); if (App.sheet) App.sheet(S.step); }
      if (!S.step && prev) opener && opener.focus();
    };
    var to = function (s) { var p = S.step; S.step = s; render(p); };
    ['split', 'card'].forEach(function (m) { $(m === 'split' ? '#optSplit' : '#optCard').addEventListener('click', function () { S.method = m; render(); }); });
    $('#cta').addEventListener('click', function () { opener = this; if (S.method === 'split') to(1); else toast(tr('Card payment is not part of this demo. Try SPLITi.'), true); });
    $('#planList').addEventListener('click', function (e) { var b = e.target.closest('.plan'); if (b) { S.plan = b.dataset.plan; render(S.step); } });
    $('#verifyBtn').addEventListener('click', function () {
      if ($$('.otp').some(function (o) { return !o.value; })) { $$('.otp').filter(function (o) { return !o.value; })[0].focus(); toast(tr('Enter all 4 digits to continue.'), true); return; }
      to(2);
    });
    $('#payBtn').addEventListener('click', function () { to(3); }); $('#backBtn').addEventListener('click', function () { to(1); });
    $$('.closeM').forEach(function (b) { b.addEventListener('click', function () { to(0); }); });
    modal.addEventListener('click', function (e) { if (e.target === modal) to(0); });
    document.addEventListener('keydown', function (e) {
      if (!S.step) return; if (e.key === 'Escape') return to(0);
      if (e.key === 'Tab') {   // keep focus inside the sheet
        var f = $$('button,input,a[href]', sheet).filter(function (x) { return x.offsetParent; }), a = f[0], z = f[f.length - 1];
        if (e.shiftKey && (document.activeElement === a || !sheet.contains(document.activeElement))) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    });
    var otps = $$('.otp');
    otps.forEach(function (o, i) {
      o.addEventListener('focus', function () { o.select(); });
      o.addEventListener('input', function () { o.value = o.value.replace(/\D/g, '').slice(-1); if (o.value && otps[i + 1]) otps[i + 1].focus(); });
      o.addEventListener('keydown', function (e) { if (e.key === 'Backspace' && !o.value && otps[i - 1]) otps[i - 1].focus(); });
    });
    var sec = 24, rs = $('#resend');
    setInterval(function () { if (S.step === 1) { sec = sec > 0 ? sec - 1 : 24; rs.textContent = '0:' + (sec < 10 ? '0' : '') + sec; } }, 1000);
    render();
  }
})();
