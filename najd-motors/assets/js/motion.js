/* ============================================================
   ANSY DESIGN KIT — motion layer
   ~4KB, no dependencies. Everything degrades to a static page.
   Hooks: [data-reveal] [data-reveal-mask] [data-stagger]
          [data-parallax] [data-magnetic] [data-header]
   ============================================================ */
(function () {
  "use strict";

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  var prefersReduced = function () { return reduced.matches; };
  var supportsIO = "IntersectionObserver" in window;

  /* ---------- 1. scroll reveal ---------- */
  function initReveal() {
    var nodes = document.querySelectorAll("[data-reveal], [data-reveal-mask]");
    if (!nodes.length) return;

    if (!supportsIO || prefersReduced()) {
      nodes.forEach(function (n) { n.classList.add("is-in"); });
      return;
    }

    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
    );
    nodes.forEach(function (n) { io.observe(n); });
  }

  /* ---------- 2. staggered entrances ---------- */
  function initStagger() {
    document.querySelectorAll("[data-stagger]").forEach(function (group) {
      var step = parseFloat(group.getAttribute("data-stagger")) || 70;
      var kids = group.querySelectorAll("[data-reveal], [data-reveal-mask]");
      kids.forEach(function (kid, i) {
        kid.style.setProperty("--i", String(i));
        kid.style.transitionDelay = "calc(var(--i) * " + step + "ms)";
      });
    });
  }

  /* ---------- 3. parallax ---------- */
  function initParallax() {
    var layers = Array.prototype.slice.call(document.querySelectorAll("[data-parallax]"));
    if (!layers.length || prefersReduced()) return;

    var ticking = false;
    function frame() {
      ticking = false;
      var vh = window.innerHeight;
      layers.forEach(function (el) {
        var rect = el.getBoundingClientRect();
        if (rect.bottom < -200 || rect.top > vh + 200) return;
        var factor = parseFloat(el.getAttribute("data-parallax")) || 0.1;
        var progress = (rect.top + rect.height / 2 - vh / 2) / vh;
        el.style.transform = "translate3d(0," + (progress * factor * -100).toFixed(2) + "px,0)";
      });
    }
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(frame);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    frame();
  }

  /* ---------- 4. magnetic buttons ---------- */
  function initMagnetic() {
    if (prefersReduced() || window.matchMedia("(hover: none)").matches) return;
    document.querySelectorAll("[data-magnetic]").forEach(function (el) {
      var strength = parseFloat(el.getAttribute("data-magnetic")) || 8;
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
        var y = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
        el.style.transform = "translate(" + (x * strength).toFixed(2) + "px," + (y * strength).toFixed(2) + "px)";
      });
      el.addEventListener("pointerleave", function () { el.style.transform = ""; });
    });
  }

  /* ---------- 5. header state ---------- */
  function initHeader() {
    var header = document.querySelector("[data-header]");
    if (!header) return;
    var last = window.scrollY > 8;
    header.classList.toggle("is-scrolled", last);
    window.addEventListener(
      "scroll",
      function () {
        var now = window.scrollY > 8;
        if (now !== last) {
          last = now;
          header.classList.toggle("is-scrolled", now);
        }
      },
      { passive: true }
    );
  }

  /* ---------- 6. page transition in ---------- */
  function initPageEnter() {
    requestAnimationFrame(function () {
      document.documentElement.classList.add("is-loaded");
      document.body.classList.add("is-loaded");
    });
  }


  /* ---------- 7. pointer-reactive media ---------- */
  function initReactive() {
    if (prefersReduced() || window.matchMedia("(hover: none)").matches) return;
    document.querySelectorAll("[data-reactive]").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty("--mx", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
        el.style.setProperty("--my", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
      });
      el.addEventListener("pointerleave", function () {
        el.style.setProperty("--mx", 0);
        el.style.setProperty("--my", 0);
      });
    });
  }

  /* ---------- 8. scroll-linked reading progress ---------- */
  function initProgress() {
    var bar = document.querySelector("[data-progress]");
    if (!bar || prefersReduced()) return;
    function update() {
      var el = document.documentElement;
      var max = el.scrollHeight - el.clientHeight;
      bar.style.transform = "scaleX(" + (max > 0 ? el.scrollTop / max : 0).toFixed(4) + ")";
    }
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  /* ---------- boot ---------- */
  function boot() {
    initPageEnter();
    initStagger();
    initReveal();
    initParallax();
    initMagnetic();
    initHeader();
    initReactive();
    initProgress();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  /* re-run reveals for content added later (e.g. filters) */
  window.ansyMotion = { initReveal: initReveal };
})();
