/* Privacy-friendly CTA tracking for Stash Camp (first-party, no cookies, no storage, no third-party scripts).
   Clicks on elements with data-ev are counted in memory for this page view only. Nothing is sent unless
   ENDPOINT is set to a first-party URL you control (e.g. the template's lead Worker /e route); it is empty here. */
(function () {
  var ENDPOINT = '';
  var p = new URLSearchParams(location.search), utm = {};
  ['utm_source', 'utm_medium', 'utm_campaign'].forEach(function (k) { var v = p.get(k); if (v) utm[k] = v.slice(0, 80); });
  var counts = {};
  window.stashcampEvents = counts;
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('[data-ev]');
    if (!el) return;
    var ev = el.getAttribute('data-ev');
    counts[ev] = (counts[ev] || 0) + 1;
    if (ENDPOINT && navigator.sendBeacon) {
      try { navigator.sendBeacon(ENDPOINT, new Blob([JSON.stringify({ site: 'stashcamp-services', ev: ev, path: location.pathname, utm: utm })], { type: 'application/json' })); } catch (x) {}
    }
  });
})();
