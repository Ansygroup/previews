/* Stash Camp template runtime (shared by every site). No cookies, no storage, no third-party calls.
   Reads <script id="site-cfg" type="application/json">: {site, mode, endpoint, events, minMs, thanks, phone, tel}.
   mode "demo": forms validate and show the thank-you step, nothing is sent.
   mode "endpoint": forms POST JSON to cfg.endpoint (the template lead Worker), then show the thank-you step.
   mode "google_form": lead CTAs link to an external form; no on-page form is rendered. */
(function () {
  var d = document, w = window, root = d.documentElement;
  root.classList.add('js');
  var mq = function (q) { return w.matchMedia && w.matchMedia(q).matches; };
  var reduce = mq('(prefers-reduced-motion: reduce)');
  var cfg = {};
  try { cfg = JSON.parse((d.getElementById('site-cfg') || {}).textContent || '{}'); } catch (x) {}

  // ---------- UTM (kept in memory for this page view, copied into the lead)
  var utm = {}, qs = new URLSearchParams(location.search);
  ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'].forEach(function (k) {
    var v = qs.get(k); if (v) utm[k] = v.slice(0, 80);
  });

  // ---------- First-party event counts: CTA, call and WhatsApp taps, submits.
  var counts = {};
  w.siteEvents = counts;
  function track(ev) {
    counts[ev] = (counts[ev] || 0) + 1;
    if (cfg.events && navigator.sendBeacon) {
      try { navigator.sendBeacon(cfg.events, new Blob([JSON.stringify({ site: cfg.site, ev: ev, path: location.pathname, utm: utm })], { type: 'text/plain' })); } catch (x) {}  // text/plain keeps the beacon a simple CORS request
    }
  }
  d.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('[data-ev]');
    if (el) track(el.getAttribute('data-ev'));
  });

  // ---------- Scroll reveal: only elements that start below the fold are hidden, so text is visible on first paint.
  if (!reduce && 'IntersectionObserver' in w) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.remove('pre'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    d.querySelectorAll('.rv').forEach(function (el) {
      if (el.getBoundingClientRect().top > w.innerHeight) { el.classList.add('pre'); io.observe(el); }
    });
  }

  // ---------- Lazy 3D hero. Loads only when: hero visible + no reduced motion + no Save-Data + capable device + WebGL.
  function capable() {
    if (reduce) return false;
    var c = navigator.connection;
    if (c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''))) return false;
    var mem = navigator.deviceMemory, cores = navigator.hardwareConcurrency;
    if (!((mem && mem >= 4) || (cores && cores >= 4))) return false;
    try {
      var cv = d.createElement('canvas'), gl = cv.getContext('webgl2') || cv.getContext('webgl');
      if (!gl) return false;
      // Software WebGL (SwiftShader, llvmpipe) renders on the CPU and makes phones hot and slow: keep the static art.
      // ?force3d=1 overrides this for QA screenshots only.
      var dbg = gl.getExtension('WEBGL_debug_renderer_info');
      var ren = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
      if (/swiftshader|llvmpipe|software|basic render/i.test(ren) && !/[?&]force3d=1/.test(location.search)) return false;
      return true;
    } catch (x) { return false; }
  }
  var host = d.querySelector('[data-3d]');
  if (host && 'IntersectionObserver' in w && w.innerWidth >= Number(host.getAttribute('data-3d-min') || 0) && capable()) {
    var hio = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      hio.disconnect();
      var src = new URL(host.getAttribute('data-3d-src'), location.href).href;
      import(src).then(function (m) { m.start(host); }).catch(function () { /* keep the static fallback */ });
    }, { rootMargin: '100px' });
    hio.observe(host);
  }

  // ---------- Sliders: buttons, dots and arrow keys. No auto-advance.
  var snap = function () { root.classList.add('snap'); };
  w.addEventListener('load', function () { setTimeout(snap, 1500); });
  ['pointerdown', 'touchstart', 'keydown', 'wheel'].forEach(function (t) { w.addEventListener(t, snap, { once: true, passive: true }); });
  d.querySelectorAll('[data-slider]').forEach(function (s) {
    var track = s.querySelector('.slides'), items = [].slice.call(track.children);
    var dots = s.querySelector('.dots'), prev = s.querySelector('[data-prev]'), next = s.querySelector('[data-next]');
    var cur = 0;
    items.forEach(function (it, i) {
      var b = d.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Show slide ' + (i + 1) + ' of ' + items.length);
      b.addEventListener('click', function () { go(i); });
      dots.appendChild(b);
    });
    function mark(i) {
      cur = i;
      [].forEach.call(dots.children, function (b, j) { b.setAttribute('aria-current', j === i ? 'true' : 'false'); });
    }
    function go(i) {
      i = Math.max(0, Math.min(items.length - 1, i));
      track.scrollTo({ left: items[i].offsetLeft - track.offsetLeft, behavior: reduce ? 'auto' : 'smooth' });
      mark(i);
    }
    prev.addEventListener('click', function () { go(cur - 1); });
    next.addEventListener('click', function () { go(cur + 1); });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
    });
    var t;
    track.addEventListener('scroll', function () {
      clearTimeout(t);
      t = setTimeout(function () {
        var x = track.scrollLeft, best = 0, bd = 1e9;
        items.forEach(function (it, i) { var dd = Math.abs(it.offsetLeft - track.offsetLeft - x); if (dd < bd) { bd = dd; best = i; } });
        mark(best);
      }, 80);
    }, { passive: true });
    mark(0);
  });

  // ---------- Lead forms: honeypot + time-to-submit on the page, server checks again (see template/lead-worker).
  function thanks(f, sent) {
    var box = d.createElement('div');
    box.className = 'thanks';
    box.setAttribute('role', 'status');
    box.setAttribute('tabindex', '-1');
    var h = d.createElement('h3'), p = d.createElement('p');
    if (sent) {
      h.textContent = (cfg.thanks && cfg.thanks.title) || 'Thank you, we got your request';
      p.textContent = (cfg.thanks && cfg.thanks.text) || ('We will get back to you soon. Need us sooner? Call ' + (cfg.phone || 'us') + '.');
    } else {
      h.textContent = 'Demo: nothing was sent';
      p.textContent = 'This is a sample page, so your details were not sent or stored. On a live site, the business would get your request here and you would see this thank-you step.';
    }
    box.appendChild(h); box.appendChild(p);
    if (cfg.tel) {
      var a = d.createElement('a'); a.className = 'btn btn-ghost'; a.href = cfg.tel; a.setAttribute('data-ev', 'call_thanks'); a.textContent = 'Call ' + (cfg.phone || '');
      box.appendChild(a);
    }
    f.hidden = true;
    f.parentNode.insertBefore(box, f.nextSibling);
    box.focus();
  }
  function err(f, msg) { var e = f.querySelector('.form-err'); if (e) { e.textContent = msg; e.hidden = false; } }
  d.querySelectorAll('form[data-lead]').forEach(function (f) {
    var t0 = Date.now();
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!f.checkValidity()) { f.reportValidity(); return; }
      var hp = f.querySelector('input[name="website"]');
      var elapsed = Date.now() - t0;
      if (hp && hp.value) { thanks(f, cfg.mode !== 'demo'); return; }          // bot: pretend success, send nothing
      if (elapsed < (cfg.minMs || 2500)) { err(f, 'That was quick. Please check your details and press the button again.'); return; }
      track('submit_' + (f.getAttribute('data-type') || 'lead'));
      if (cfg.mode !== 'endpoint' || !cfg.endpoint) { thanks(f, false); return; }
      var data = { site: cfg.site, type: f.getAttribute('data-type') || 'lead', page: location.pathname, utm: utm, elapsed_ms: elapsed, website: '', fields: {} };
      [].forEach.call(f.elements, function (el) {
        if (!el.name || el.name === 'website' || el.type === 'submit') return;
        if (el.name === 'cf-turnstile-response') { data.turnstile = el.value; return; }
        data.fields[el.name] = String(el.value || '').slice(0, 2000);
      });
      var btn = f.querySelector('[type="submit"]'); if (btn) btn.disabled = true;
      fetch(cfg.endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { if (!r.ok) throw new Error(r.status); thanks(f, true); })
        .catch(function () { if (btn) btn.disabled = false; err(f, 'Sorry, that did not go through. Please call ' + (cfg.phone || 'us') + ' or try again.'); });
    });
  });

  // ---------- Mobile menu closes after choosing a link.
  d.querySelectorAll('.menu-panel a').forEach(function (a) {
    a.addEventListener('click', function () { a.closest('details').removeAttribute('open'); });
  });

  // ---------- Demo chat: preset questions and answers only.
  var chat = d.querySelector('.chat');
  if (chat) {
    var tog = chat.querySelector('.chat-toggle'), panel = chat.querySelector('.chat-panel');
    var log = chat.querySelector('.chat-log'), close = chat.querySelector('.chat-close');
    var setOpen = function (o) {
      panel.hidden = !o;
      tog.setAttribute('aria-expanded', o ? 'true' : 'false');
      if (o) { var first = chat.querySelector('.chat-qs button'); if (first) first.focus(); } else { tog.focus(); }
    };
    tog.addEventListener('click', function () { setOpen(panel.hidden); track('chat_open'); });
    close.addEventListener('click', function () { setOpen(false); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) setOpen(false); });
    chat.querySelectorAll('.chat-qs button').forEach(function (b) {
      b.addEventListener('click', function () {
        var q = d.createElement('div'); q.className = 'msg me'; q.textContent = b.textContent;
        var a = d.createElement('div'); a.className = 'msg bot'; a.textContent = b.getAttribute('data-a');
        log.appendChild(q); log.appendChild(a);
        log.scrollTop = log.scrollHeight;
      });
    });
  }
})();
