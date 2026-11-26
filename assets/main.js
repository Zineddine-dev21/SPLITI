/* SPLITi — shared behaviour. No dependencies. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var fmt = function (v) { return v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var fmt0 = function (v) { return Math.round(v).toLocaleString('en-US'); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function toast(msg) {
    var t = $('#toast'); if (!t) return;
    $('#toast-t').textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 3600);
  }

  /* ---- header + mobile menu ---- */
  var hdr = $('#hdr');
  function onScroll() { if (hdr) hdr.classList.toggle('scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  var burger = $('#burger'), mnav = $('#mnav');
  if (burger && mnav) {
    burger.addEventListener('click', function () {
      var open = mnav.classList.toggle('open');
      burger.setAttribute('aria-expanded', open); document.body.style.overflow = open ? 'hidden' : '';
    });
    $$('a', mnav).forEach(function (a) { a.addEventListener('click', function () { mnav.classList.remove('open'); document.body.style.overflow = ''; }); });
  }

  /* ---- scroll reveal (robust: IntersectionObserver, instant fallback) ---- */
  var rv = $$('.rv');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    rv.forEach(function (el) { io.observe(el); });
    // safety net: never leave content hidden
    setTimeout(function () { rv.forEach(function (el) { var r = el.getBoundingClientRect(); if (r.top < innerHeight) el.classList.add('in'); }); }, 1200);
  } else { rv.forEach(function (el) { el.classList.add('in'); }); }

  /* ---- count-up numbers (final value is in the HTML, so it is always visible) ---- */
  $$('.count').forEach(function (el) {
    var to = parseFloat(el.dataset.to), pre = el.dataset.prefix || '', suf = el.dataset.suffix || '', dec = +(el.dataset.dec || 0);
    var show = function (v) { el.textContent = pre + (dec ? v.toFixed(dec) : fmt0(v)) + suf; };
    if (reduce || !('IntersectionObserver' in window)) return;
    var done = false;
    var o = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting || done) return; done = true; o.disconnect();
        var t0 = performance.now(), dur = 1400;
        (function step(t) {
          var p = Math.min(1, (t - t0) / dur), eased = 1 - Math.pow(1 - p, 4);
          show(to * eased); if (p < 1) requestAnimationFrame(step); else show(to);
        })(t0);
      });
    }, { threshold: 0.4 });
    o.observe(el);
  });

  /* ---- FAQ accordions ---- */
  $$('.faq-b').forEach(function (b) {
    b.addEventListener('click', function () {
      var item = b.closest('.faq-i'), grp = item.parentElement, open = item.classList.contains('open');
      if (grp.dataset.single !== 'false') $$('.faq-i.open', grp).forEach(function (i) { i.classList.remove('open'); $('.faq-b', i).setAttribute('aria-expanded', 'false'); });
      item.classList.toggle('open', !open); b.setAttribute('aria-expanded', String(!open));
    });
  });

  /* ---- forms (front-end demo) ---- */
  $$('form.js-waitlist').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var i = $('input', f);
      if (!i.value || !/^\S+@\S+\.\S+$/.test(i.value)) { i.focus(); toast('Please enter a valid email address.'); return; }
      toast("You're on the list — we'll be in touch before launch."); f.reset();
    });
  });
  $$('form.js-partner').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!f.checkValidity()) { f.reportValidity(); return; }
      var ok = $('.form-ok', f.parentElement); f.style.display = 'none'; if (ok) ok.style.display = 'block'; toast('Application received. Our partnerships team replies within 2 business days.');
    });
  });

  /* ---- instalment calculator ---- */
  var calc = $('#calc');
  if (calc) {
    var defs = {
      p3: { label: 'Pay in 3', name: 'Pay in 3 · monthly', n: 3, cad: 'monthly', unit: 'month' },
      p4: { label: 'Pay in 4', name: 'Pay in 4 · every 2 weeks', n: 4, cad: 'every 2 weeks', unit: 'week' },
      p6: { label: 'Pay in 6', name: 'Pay in 6 · monthly', n: 6, cad: 'monthly', unit: 'month' }
    };
    var st = { amount: +$('#amt').value, plan: 'p4' };
    var draw = function () {
      var d = defs[st.plan], a = st.amount;
      var per = Math.floor(a / d.n * 100) / 100, last = Math.round((a - per * (d.n - 1)) * 100) / 100;
      $('#amtOut').textContent = fmt0(a); $('#totOut').textContent = fmt0(a);
      $('#planName').textContent = d.name; $('#perOut').textContent = fmt(per);
      $('#nOut').textContent = d.n; $('#cadOut').textContent = d.cad;
      var h = '';
      for (var i = 0; i < d.n; i++) {
        var when = i === 0 ? 'Today, at checkout' : d.unit === 'week' ? 'In ' + (i * 2) + ' weeks' : 'In ' + i + (i === 1 ? ' month' : ' months');
        h += '<div class="rrow"><span class="rdot' + (i === 0 ? ' first' : '') + '">' + (i + 1) + '</span><span style="flex:1;font-size:15px">' + when + '</span><span class="mono" style="font-size:16px;font-weight:600">' + fmt(i === d.n - 1 ? last : per) + '</span></div>';
      }
      $('#sched').innerHTML = h;
      var pct = (a - 200) / (20000 - 200) * 100;
      $('#amt').style.background = 'linear-gradient(90deg,#FF7A33 ' + pct + '%,rgba(255,255,255,.18) ' + pct + '%)';
      $$('.plan-btn', calc).forEach(function (b) { var on = b.dataset.plan === st.plan; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    };
    $('#amt').addEventListener('input', function (e) { st.amount = +e.target.value; draw(); });
    $$('.plan-btn', calc).forEach(function (b) { b.addEventListener('click', function () { st.plan = b.dataset.plan; draw(); }); });
    draw();
  }

  /* ---- shop filter ---- */
  var shop = $('#shopGrid');
  if (shop) {
    var cat = 'all', q = '';
    var apply = function () {
      var n = 0;
      $$('.store', shop).forEach(function (s) {
        var ok = (cat === 'all' || s.dataset.cat === cat) && (!q || (s.dataset.name + ' ' + s.dataset.cat).toLowerCase().indexOf(q) > -1);
        s.style.display = ok ? '' : 'none'; if (ok) n++;
      });
      $('#shopEmpty').style.display = n ? 'none' : 'block'; $('#shopCount').textContent = n + (n === 1 ? ' store' : ' stores');
    };
    $('#shopSearch').addEventListener('input', function (e) { q = e.target.value.trim().toLowerCase(); apply(); });
    $$('.chipf[data-cat]').forEach(function (c) {
      c.addEventListener('click', function () { cat = c.dataset.cat; $$('.chipf[data-cat]').forEach(function (x) { x.classList.toggle('on', x === c); x.setAttribute('aria-pressed', x === c); }); apply(); });
    });
    apply();
  }

  /* ---- help center search + categories ---- */
  var help = $('#helpList');
  if (help) {
    var hc = 'all', hq = '';
    var hApply = function () {
      var n = 0;
      $$('.faq-i', help).forEach(function (i) {
        var txt = i.textContent.toLowerCase();
        var ok = (hc === 'all' || i.dataset.cat === hc) && (!hq || txt.indexOf(hq) > -1);
        i.style.display = ok ? '' : 'none'; if (ok) n++;
      });
      $('#helpEmpty').style.display = n ? 'none' : 'block';
    };
    $('#helpSearch').addEventListener('input', function (e) { hq = e.target.value.trim().toLowerCase(); hApply(); });
    $$('.chipf[data-cat]').forEach(function (c) {
      c.addEventListener('click', function () { hc = c.dataset.cat; $$('.chipf[data-cat]').forEach(function (x) { x.classList.toggle('on', x === c); }); hApply(); });
    });
  }

  /* ---- phone mockup tabs ---- */
  $$('.phone').forEach(function (ph) {
    var tabs = $$('.ptab', ph), panes = $$('.pane', ph);
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        tabs.forEach(function (x) { x.classList.toggle('on', x === t); x.setAttribute('aria-selected', x === t); });
        panes.forEach(function (p) { p.classList.toggle('on', p.id === t.dataset.pane); });
        var s = $('.scr', ph); if (s) s.scrollTop = 0;
      });
    });
    var pay = $('.js-payearly', ph);
    if (pay) pay.addEventListener('click', function () { toast('Demo: early payment of 600.00 MAD — no penalty, limit restored instantly.'); });
  });

  /* ---- merchant ROI calculator ---- */
  var roi = $('#roi');
  if (roi) {
    var rd = function () {
      var s = +$('#roiSales').value, share = +$('#roiShare').value / 100, uplift = 0.24, fee = 0.04;
      var extra = s * uplift, vol = (s + extra) * share, fees = vol * fee, net = extra - fees;
      $('#roiSalesOut').textContent = fmt0(s); $('#roiShareOut').textContent = Math.round(share * 100);
      $('#roiExtra').textContent = fmt0(extra); $('#roiFee').textContent = fmt0(fees); $('#roiNet').textContent = fmt0(net);
      $('#roiAnnual').textContent = fmt0(net * 12);
      [['#roiSales', 20000, 2000000], ['#roiShare', 10, 80]].forEach(function (x) {
        var el = $(x[0]), p = (+el.value - x[1]) / (x[2] - x[1]) * 100;
        el.style.background = 'linear-gradient(90deg,#EA5C12 ' + p + '%,rgba(28,21,17,.14) ' + p + '%)';
      });
    };
    $('#roiSales').addEventListener('input', rd); $('#roiShare').addEventListener('input', rd); rd();
  }

  /* ---- checkout demo ---- */
  var co = $('#co');
  if (co) {
    var S = { method: 'split', step: 0, plan: 'p4' }, TOTAL = 2400;
    var plans = {
      p3: { title: 'Pay in 3', sub: 'Monthly · 0% interest', n: 3, per: 'per month', next: 'is due in 1 month' },
      p4: { title: 'Pay in 4', sub: 'Every 2 weeks · 0% interest', n: 4, per: 'every 2 weeks', next: 'is due in 2 weeks' },
      p6: { title: 'Pay in 6', sub: 'Monthly · 0% interest', n: 6, per: 'per month', next: 'is due in 1 month' }
    };
    var modal = $('#modal');
    var render = function () {
      var split = S.method === 'split', p = plans[S.plan];
      $('#optSplit').classList.toggle('on', split); $('#optCard').classList.toggle('on', !split);
      $('#optSplit').setAttribute('aria-checked', split); $('#optCard').setAttribute('aria-checked', !split);
      $('#splitPrev').style.display = split ? '' : 'none';
      $('#ctaLabel').textContent = split ? 'Continue with SPLITi' : 'Pay 2,400.00 MAD';
      modal.style.display = S.step > 0 ? 'flex' : 'none';
      [1, 2, 3].forEach(function (k) {
        $('#s' + k).style.display = S.step === k ? 'block' : 'none';
        var d = $('#dot' + k); d.style.width = (k === S.step ? 22 : 6) + 'px'; d.style.background = k <= S.step ? '#FF7A33' : 'rgba(255,255,255,.25)';
      });
      var h = '';
      Object.keys(plans).forEach(function (id) {
        var d = plans[id];
        h += '<button type="button" class="plan' + (id === S.plan ? ' on' : '') + '" data-plan="' + id + '"><span><span style="display:block;font-weight:600">' + d.title + '</span><span style="display:block;font-size:13px;color:var(--muted);margin-top:3px">' + d.sub + '</span></span><span class="mono" style="font-size:16px;font-weight:600;text-align:right">' + fmt(TOTAL / d.n) + '<span style="display:block;font:500 12px InterV,sans-serif;color:var(--muted)">MAD ' + d.per + '</span></span></button>';
      });
      $('#planList').innerHTML = h;
      $$('#planList .plan').forEach(function (b) { b.addEventListener('click', function () { S.plan = b.dataset.plan; render(); }); });
      $$('.dueToday').forEach(function (e) { e.textContent = fmt(TOTAL / p.n); });
      $('#nextWhen').textContent = p.next;
      var bars = ''; for (var i = 0; i < p.n; i++) bars += '<span style="flex:1;height:8px;border-radius:4px;background:' + (i === 0 ? '#FF7A33' : '#E4DED5') + '"></span>';
      $('#bars').innerHTML = bars;
      if (S.step === 1) { var o = $('.otp'); if (o && document.activeElement !== o) setTimeout(function () { $('#verifyBtn').focus(); }, 0); }
    };
    $('#optSplit').addEventListener('click', function () { S.method = 'split'; render(); });
    $('#optCard').addEventListener('click', function () { S.method = 'card'; render(); });
    $('#cta').addEventListener('click', function () { if (S.method === 'split') { S.step = 1; render(); } else toast('Card payment — not part of this demo. Try SPLITi!'); });
    $('#verifyBtn').addEventListener('click', function () { S.step = 2; render(); });
    $('#payBtn').addEventListener('click', function () { S.step = 3; render(); });
    $('#backBtn').addEventListener('click', function () { S.step = 1; render(); });
    $$('.closeM').forEach(function (b) { b.addEventListener('click', function () { S.step = 0; render(); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && S.step) { S.step = 0; render(); } });
    // OTP inputs: auto-advance
    var otps = $$('.otp');
    otps.forEach(function (o, i) {
      o.addEventListener('input', function () { o.value = o.value.replace(/\D/g, '').slice(0, 1); if (o.value && otps[i + 1]) otps[i + 1].focus(); });
      o.addEventListener('keydown', function (e) { if (e.key === 'Backspace' && !o.value && otps[i - 1]) otps[i - 1].focus(); });
    });
    // resend countdown
    var sec = 24, rs = $('#resend');
    setInterval(function () { if (S.step === 1) { sec = sec > 0 ? sec - 1 : 24; rs.textContent = '0:' + (sec < 10 ? '0' : '') + sec; } }, 1000);
    render();
  }
})();
