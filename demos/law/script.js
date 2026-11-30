(function () {
  var d = document, root = d.documentElement;
  root.classList.add('js');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Scroll reveal: only elements that start below the fold are hidden, so all text is visible on first paint.
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.remove('pre'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    d.querySelectorAll('.rv').forEach(function (el) {
      if (el.getBoundingClientRect().top > window.innerHeight) { el.classList.add('pre'); io.observe(el); }
    });
  }

  // Sliders: buttons, dots and arrow keys. No auto-advance.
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

  // Demo forms: show a confirmation, send nothing.
  d.querySelectorAll('form[data-demo]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!f.checkValidity()) { f.reportValidity(); return; }
      f.classList.add('sent');
      var ok = f.querySelector('.ok');
      ok.focus();
    });
  });

  // Mobile menu closes after choosing a link.
  d.querySelectorAll('.menu-panel a').forEach(function (a) {
    a.addEventListener('click', function () { a.closest('details').removeAttribute('open'); });
  });

  // Demo chat: preset questions and answers only.
  var chat = d.querySelector('.chat');
  if (chat) {
    var tog = chat.querySelector('.chat-toggle'), panel = chat.querySelector('.chat-panel');
    var log = chat.querySelector('.chat-log'), close = chat.querySelector('.chat-close');
    function setOpen(o) {
      panel.hidden = !o;
      tog.setAttribute('aria-expanded', o ? 'true' : 'false');
      if (o) { var first = chat.querySelector('.chat-qs button'); if (first) first.focus(); } else { tog.focus(); }
    }
    tog.addEventListener('click', function () { setOpen(panel.hidden); });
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
