// Stash Camp template: lazy 3D hero scenes. Bundled with three.js (MIT, (c) 2010-2024 three.js authors) by build-3d.mjs.
// Loaded only by site.js after: hero visible + no reduced motion + capable device + WebGL. Abstract shapes only, no people.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Color, Vector2, Vector3,
  HemisphereLight, DirectionalLight, AmbientLight,
  MeshStandardMaterial, LatheGeometry, CapsuleGeometry, CylinderGeometry, BoxGeometry,
  TorusGeometry, SphereGeometry, ExtrudeGeometry, Shape, Path, TubeGeometry, CatmullRomCurve3, IcosahedronGeometry
} from 'three';

const mat = (c, o = {}) => new MeshStandardMaterial({ color: new Color(c), roughness: 0.45, metalness: 0.05, ...o });
const ext = (shape, depth, bevel = 0.03) => {
  const g = new ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 24 });
  g.center();
  return g;
};
function roundRect(w, h, r) {
  const s = new Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
function orbiters(group, color, n = 5, r = 1.9) {
  const g = new SphereGeometry(0.07, 16, 12), m = mat(color, { roughness: 0.3 });
  const list = [];
  for (let i = 0; i < n; i++) { const s = new Mesh(g, m); s.userData.a = (i / n) * Math.PI * 2; s.userData.r = r + (i % 2) * 0.25; group.add(s); list.push(s); }
  return (t) => list.forEach((s, i) => { const a = s.userData.a + t * 0.25; s.position.set(Math.cos(a) * s.userData.r, Math.sin(a * 1.3 + i) * 0.5, Math.sin(a) * s.userData.r * 0.5); });
}

const SCENES = {
  // Soft, tooth-like form: lathe crown + two rounded roots.
  tooth(c) {
    const g = new Group();
    const pts = [new Vector2(0.001, 0.93)];
    for (let i = 0; i <= 24; i++) { const t = i / 24; const y = 0.9 - t * 1.0; const r = 0.08 + Math.sin(Math.min(1, t * 1.15) * Math.PI) * 0.78 + (t < 0.15 ? 0.1 : 0); pts.push(new Vector2(Math.max(0.02, r), y)); }
    pts.reverse(); // bottom-to-top so lathe normals face outwards
    const crown = new Mesh(new LatheGeometry(pts, 64), mat(c[2] || '#ffffff', { roughness: 0.25 }));
    crown.scale.set(1, 1, 0.85); g.add(crown);
    const rootM = mat(c[2] || '#ffffff', { roughness: 0.3 });
    [-0.36, 0.36].forEach((x, i) => { const r = new Mesh(new CapsuleGeometry(0.24, 0.7, 8, 24), rootM); r.position.set(x, -0.45, 0); r.rotation.z = i ? -0.18 : 0.18; g.add(r); });
    const ring = new Mesh(new TorusGeometry(1.55, 0.015, 8, 160), mat(c[0], { roughness: 0.6 })); ring.rotation.x = Math.PI / 2.4; g.add(ring);
    const orb = orbiters(g, c[1] || c[0]);
    return { g, tick: (t) => { g.rotation.y = t * 0.35; g.rotation.x = Math.sin(t * 0.5) * 0.08; ring.rotation.z = t * 0.2; orb(t); } };
  },
  // Classical columns with a pediment.
  columns(c) {
    const g = new Group(), stone = mat(c[2] || '#f3efe6', { roughness: 0.55 }), gold = mat(c[1] || '#c9a227', { metalness: 0.5, roughness: 0.35 });
    const base = new Mesh(new BoxGeometry(2.6, 0.16, 1.0), stone); base.position.y = -1.0; g.add(base);
    const step = new Mesh(new BoxGeometry(2.9, 0.12, 1.2), mat(c[0])); step.position.y = -1.14; g.add(step);
    for (let i = 0; i < 4; i++) {
      const col = new Mesh(new CylinderGeometry(0.15, 0.17, 1.6, 20), stone); col.position.set(-0.9 + i * 0.6, -0.12, 0); g.add(col);
      const cap = new Mesh(new BoxGeometry(0.42, 0.08, 0.42), stone); cap.position.set(-0.9 + i * 0.6, 0.72, 0); g.add(cap);
    }
    const beam = new Mesh(new BoxGeometry(2.6, 0.14, 0.9), stone); beam.position.y = 0.83; g.add(beam);
    const tri = new Shape(); tri.moveTo(-1.35, 0); tri.lineTo(1.35, 0); tri.lineTo(0, 0.55); tri.lineTo(-1.35, 0);
    const ped = new Mesh(ext(tri, 0.7, 0.02), mat(c[0])); ped.position.y = 1.15; g.add(ped);
    const disc = new Mesh(new TorusGeometry(0.16, 0.035, 12, 48), gold); disc.position.set(0, 1.12, 0.4); g.add(disc);
    return { g, tick: (t) => { g.rotation.y = -0.5 + Math.sin(t * 0.3) * 0.45; g.position.y = Math.sin(t * 0.8) * 0.04; disc.rotation.z = t; } };
  },
  // Cup and saucer with rising steam.
  cup(c) {
    const g = new Group(), body = mat(c[2] || '#fffdf9', { roughness: 0.3 });
    const pts = [new Vector2(0.001, -0.55), new Vector2(0.42, -0.55), new Vector2(0.52, -0.45), new Vector2(0.62, 0.0), new Vector2(0.68, 0.45), new Vector2(0.64, 0.47), new Vector2(0.57, 0.02), new Vector2(0.001, -0.4)];
    const cup = new Mesh(new LatheGeometry(pts, 64), body); g.add(cup);
    const coffee = new Mesh(new CylinderGeometry(0.6, 0.6, 0.02, 48), mat('#5a3214', { roughness: 0.2 })); coffee.position.y = 0.32; g.add(coffee);
    const handle = new Mesh(new TorusGeometry(0.22, 0.06, 16, 48, Math.PI * 1.2), body); handle.position.set(0.7, 0.0, 0); handle.rotation.z = -Math.PI * 0.6; g.add(handle);
    const saucer = new Mesh(new CylinderGeometry(1.0, 0.75, 0.08, 64), mat(c[0], { roughness: 0.4 })); saucer.position.y = -0.6; g.add(saucer);
    const steam = [], sm = mat(c[1] || '#f5d0a9', { transparent: true, opacity: 0.6, roughness: 1 });
    for (let i = 0; i < 3; i++) {
      const pts3 = []; for (let k = 0; k <= 12; k++) { const y = k * 0.09; pts3.push(new Vector3(Math.sin(k * 0.9 + i * 2) * 0.09 + (i - 1) * 0.2, y, 0)); }
      const tube = new Mesh(new TubeGeometry(new CatmullRomCurve3(pts3), 48, 0.025, 8, false), sm.clone()); tube.position.y = 0.45; tube.userData.o = i / 3; g.add(tube); steam.push(tube);
    }
    return { g, tick: (t) => { g.rotation.y = Math.sin(t * 0.4) * 0.6; steam.forEach((s) => { const p = (t * 0.35 + s.userData.o) % 1; s.position.y = 0.42 + p * 0.5; s.material.opacity = Math.sin(p * Math.PI) * 0.65; s.scale.setScalar(0.8 + p * 0.4); }); } };
  },
  // Scissors that open and close, with a comb.
  scissors(c) {
    const g = new Group(), steel = mat(c[2] || '#e8eceb', { metalness: 0.7, roughness: 0.25 }), acc = mat(c[1] || '#8fd6b8', { roughness: 0.4 });
    const blade = new Shape(); blade.moveTo(0, -0.06); blade.quadraticCurveTo(1.0, -0.14, 1.75, 0); blade.quadraticCurveTo(1.0, 0.06, 0, 0.08); blade.lineTo(0, -0.06);
    const mk = (s) => { const p = new Group(); const b = new Mesh(new ExtrudeGeometry(blade, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2, curveSegments: 24 }), steel); p.add(b); const h = new Mesh(new TorusGeometry(0.26, 0.05, 16, 48), acc); h.position.set(-0.42, s * 0.18, 0.02); p.add(h); const arm = new Mesh(new BoxGeometry(0.3, 0.06, 0.04), steel); arm.position.set(-0.15, s * 0.07, 0.02); arm.rotation.z = s * 0.45; p.add(arm); return p; };
    const a = mk(1), b = mk(-1); b.position.z = 0.06; g.add(a, b);
    const pin = new Mesh(new CylinderGeometry(0.05, 0.05, 0.16, 20), acc); pin.rotation.x = Math.PI / 2; pin.position.z = 0.04; g.add(pin);
    const comb = new Group(), cm = mat(c[0], { roughness: 0.5 });
    const spine = new Mesh(new BoxGeometry(1.6, 0.16, 0.06), cm); comb.add(spine);
    const tg = new BoxGeometry(0.035, 0.36, 0.05);
    for (let i = 0; i < 22; i++) { const tth = new Mesh(tg, cm); tth.position.set(-0.75 + i * 0.0714, -0.25, 0); comb.add(tth); }
    comb.position.set(0.3, -1.05, -0.3); comb.rotation.z = 0.08; g.add(comb);
    g.position.x = -0.2;
    return { g, tick: (t) => { const o = (Math.sin(t * 1.4) * 0.5 + 0.5) * 0.32; a.rotation.z = o; b.rotation.z = -o; g.rotation.y = Math.sin(t * 0.35) * 0.5; g.rotation.x = 0.15; comb.position.y = -1.05 + Math.sin(t * 0.9) * 0.05; } };
  },
  // House outline and a wrench.
  house(c) {
    const g = new Group();
    const hs = new Shape(); hs.moveTo(-0.85, -0.8); hs.lineTo(0.85, -0.8); hs.lineTo(0.85, 0.25); hs.lineTo(0, 0.95); hs.lineTo(-0.85, 0.25); hs.lineTo(-0.85, -0.8);
    const door = new Path(); door.moveTo(-0.18, -0.8 + 0.001); door.lineTo(0.18, -0.8 + 0.001); door.lineTo(0.18, -0.25); door.lineTo(-0.18, -0.25); door.lineTo(-0.18, -0.8 + 0.001);
    const win = new Path(); win.moveTo(0.35, 0.05); win.lineTo(0.6, 0.05); win.lineTo(0.6, -0.2); win.lineTo(0.35, -0.2); win.lineTo(0.35, 0.05);
    hs.holes.push(win);
    const house = new Mesh(ext(hs, 0.5, 0.04), mat(c[2] || '#ffffff', { roughness: 0.4 })); g.add(house);
    const roof = new Shape(); roof.moveTo(-1.05, 0.2); roof.lineTo(0, 1.08); roof.lineTo(1.05, 0.2); roof.lineTo(0.9, 0.12); roof.lineTo(0, 0.88); roof.lineTo(-0.9, 0.12); roof.lineTo(-1.05, 0.2);
    const rf = new Mesh(ext(roof, 0.62, 0.02), mat(c[0])); rf.position.y = 0.42; g.add(rf);
    const doorM = new Mesh(new BoxGeometry(0.34, 0.52, 0.06), mat(c[1] || '#f59e0b')); doorM.position.set(-0.2, -0.56, 0.3); g.add(doorM);
    const wr = new Shape(); wr.absarc(0, 0, 0.26, 0.6, Math.PI * 2 - 0.6, false); wr.lineTo(0.08, -0.1); wr.lineTo(0.08, 0.1); wr.lineTo(Math.cos(0.6) * 0.26, Math.sin(0.6) * 0.26);
    const handle = new Shape(); handle.moveTo(0.2, -0.07); handle.lineTo(1.25, -0.07); handle.quadraticCurveTo(1.32, 0, 1.25, 0.07); handle.lineTo(0.2, 0.07); handle.lineTo(0.2, -0.07);
    const wrench = new Group(), wm = mat(c[3] || '#94a3b8', { metalness: 0.6, roughness: 0.3 });
    wrench.add(new Mesh(new ExtrudeGeometry(wr, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2, curveSegments: 32 }), wm));
    wrench.add(new Mesh(new ExtrudeGeometry(handle, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2, curveSegments: 16 }), wm));
    wrench.position.set(0.55, -0.95, 0.6); wrench.rotation.z = 0.5; g.add(wrench);
    return { g, tick: (t) => { g.rotation.y = -0.45 + Math.sin(t * 0.35) * 0.4; wrench.rotation.z = 0.5 + Math.sin(t * 1.2) * 0.18; g.position.y = Math.sin(t * 0.8) * 0.05; } };
  },
  // Stacked website pages for the studio landing page.
  pages(c) {
    const g = new Group(), list = [];
    const cols = [c[0], c[1], c[2]];
    for (let i = 0; i < 3; i++) {
      const p = new Group();
      const panel = new Mesh(ext(roundRect(1.6, 1.1, 0.1), 0.05, 0.02), mat('#fffdf8', { roughness: 0.5 })); p.add(panel);
      const bar = new Mesh(new BoxGeometry(1.5, 0.14, 0.03), mat(cols[i])); bar.position.set(0, 0.42, 0.05); p.add(bar);
      for (let k = 0; k < 3; k++) { const ln = new Mesh(new BoxGeometry(k === 0 ? 1.0 : 0.7 - k * 0.12, 0.07, 0.03), mat(k === 0 ? '#14110f' : '#cfc6b8')); ln.position.set(-0.25 + (k === 0 ? 0.0 : -0.15 + k * 0.06), 0.16 - k * 0.16, 0.05); p.add(ln); }
      const btn = new Mesh(new BoxGeometry(0.45, 0.14, 0.03), mat(cols[(i + 1) % 3])); btn.position.set(-0.45, -0.34, 0.05); p.add(btn);
      p.position.set(-0.55 + i * 0.55, 0.45 - i * 0.45, -i * 0.45); p.rotation.y = -0.35; p.userData.o = i;
      g.add(p); list.push(p);
    }
    const ico = new Mesh(new IcosahedronGeometry(0.22, 0), mat(c[1], { flatShading: true })); ico.position.set(1.2, 0.9, 0.3); g.add(ico);
    return { g, tick: (t) => { list.forEach((p) => { p.position.y = 0.45 - p.userData.o * 0.45 + Math.sin(t * 0.9 + p.userData.o) * 0.06; }); g.rotation.y = Math.sin(t * 0.3) * 0.25; ico.rotation.x = t * 0.6; ico.rotation.y = t * 0.4; } };
  }
};

export function start(host) {
  const shape = host.getAttribute('data-3d');
  const colors = (host.getAttribute('data-3d-colors') || '#333333').split(',');
  const build = SCENES[shape];
  if (!build) return null;
  const canvas = document.createElement('canvas');
  canvas.className = 'h3d';
  canvas.setAttribute('aria-hidden', 'true');
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.1, 50);
  camera.position.set(0, 0.2, 6.2);
  scene.add(new HemisphereLight(0xffffff, new Color(colors[0]), 1.1));
  scene.add(new AmbientLight(0xffffff, 0.35));
  const key = new DirectionalLight(0xffffff, 1.6); key.position.set(3, 4, 5); scene.add(key);
  const rim = new DirectionalLight(new Color(colors[1] || colors[0]), 1.0); rim.position.set(-4, 1, -3); scene.add(rim);
  const { g, tick } = build(colors);
  const off = (host.getAttribute('data-3d-offset') || '0,0').split(',').map(Number);
  const sc = Number(host.getAttribute('data-3d-scale') || 1);
  const tilt = new Group(); tilt.add(g); tilt.scale.setScalar(sc); scene.add(tilt);
  const place = (w) => { const k = w < 420 ? 0.3 : 1; tilt.position.set((off[0] || 0) * k, (off[1] || 0), 0); };
  host.insertBefore(canvas, host.firstChild ? host.firstChild.nextSibling : null);
  const size = () => { const r = host.getBoundingClientRect(); const w = Math.max(1, r.width), h = Math.max(1, r.height); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); camera.position.z = w / h < 0.9 ? 7.4 : 6.2; place(w); };
  size();
  const ro = 'ResizeObserver' in window ? new ResizeObserver(size) : null; if (ro) ro.observe(host);
  let visible = true, raf = 0, t0 = performance.now(), px = 0, py = 0;
  host.addEventListener('pointermove', (e) => { const r = host.getBoundingClientRect(); px = (e.clientX - r.left) / r.width - 0.5; py = (e.clientY - r.top) / r.height - 0.5; }, { passive: true });
  const loop = (now) => { raf = 0; if (!visible || document.hidden) return; const t = (now - t0) / 1000; tick(t); tilt.rotation.x += (py * 0.3 - tilt.rotation.x) * 0.05; tilt.rotation.y += (px * 0.5 - tilt.rotation.y) * 0.05; renderer.render(scene, camera); raf = requestAnimationFrame(loop); };
  const go = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(loop); };
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; go(); }).observe(host);
  document.addEventListener('visibilitychange', go);
  renderer.render(scene, camera);
  host.classList.add('is3d');
  go();
  return { renderer };
}
