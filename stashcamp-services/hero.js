/* Lazy 3D hero for the Stash Camp page. Loads ../demos/_shared/hero3d.js (three.js r170, MIT) only when the
   hero is visible, motion is allowed, Save-Data is off, the device has >=4 GB memory or >=4 cores, and WebGL works.
   Otherwise the static SVG stays. Also reveals the sample cards as they scroll in. No cookies, no storage. */
(function () {
  var d = document, w = window;
  d.documentElement.classList.add('js');
  var reduce = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce && 'IntersectionObserver' in w) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.remove('pre'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    d.querySelectorAll('.rv').forEach(function (el) { if (el.getBoundingClientRect().top > w.innerHeight) { el.classList.add('pre'); io.observe(el); } });
  }
  var host = d.querySelector('[data-3d]');
  if (!host || reduce || !('IntersectionObserver' in w)) return;
  var c = navigator.connection;
  if (c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''))) return;
  var mem = navigator.deviceMemory, cores = navigator.hardwareConcurrency;
  if (!((mem && mem >= 4) || (cores && cores >= 4))) return;
  try {
    var cv = d.createElement('canvas'), gl = cv.getContext('webgl2') || cv.getContext('webgl');
    if (!gl) return;
    // Software WebGL (SwiftShader, llvmpipe) renders on the CPU: keep the static art. ?force3d=1 is for QA screenshots only.
    var dbg = gl.getExtension('WEBGL_debug_renderer_info'), ren = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    if (/swiftshader|llvmpipe|software|basic render/i.test(ren) && !/[?&]force3d=1/.test(location.search)) return;
  } catch (x) { return; }
  var hio = new IntersectionObserver(function (es) {
    if (!es[0].isIntersecting) return;
    hio.disconnect();
    import(new URL(host.getAttribute('data-3d-src'), location.href).href).then(function (m) { m.start(host); }).catch(function () {});
  }, { rootMargin: '100px' });
  hio.observe(host);
})();
