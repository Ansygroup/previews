(function () {
  "use strict";

  var header = document.querySelector(".site-header");
  var revealItems = Array.prototype.slice.call(document.querySelectorAll(".reveal"));

  // Header turns solid once the page has moved past the top of the hero.
  var onScroll = function () {
    if (!header) return;
    if (window.scrollY > 24) header.classList.add("is-solid");
    else header.classList.remove("is-solid");
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  // Reveal sections as they enter the viewport. Content is never hidden without JS.
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealItems.forEach(function (el) { el.classList.add("is-in"); });
    return;
  }

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var el = entry.target;
      var siblings = el.parentElement ? Array.prototype.slice.call(el.parentElement.children).filter(function (c) { return c.classList.contains("reveal"); }) : [];
      var index = Math.max(0, siblings.indexOf(el));
      el.style.transitionDelay = Math.min(index, 4) * 70 + "ms";
      el.classList.add("is-in");
      observer.unobserve(el);
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });

  revealItems.forEach(function (el) { observer.observe(el); });

  // Safety net: if the observer never fires for an element (print, odd viewport),
  // show everything after a moment rather than leaving content hidden.
  window.setTimeout(function () {
    revealItems.forEach(function (el) { el.classList.add("is-in"); });
  }, 2500);
})();
