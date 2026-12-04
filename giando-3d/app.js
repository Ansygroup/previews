import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const { createElement: h, useState, useEffect, useRef, memo } = React;
const html = htm.bind(h);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const eio = t => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const sineio = t => -(Math.cos(Math.PI * t) - 1) / 2;
const bez = (x1, y1, x2, y2) => t => {
  let lo = 0, hi = 1, s = t;
  for (let i = 0; i < 22; i++) { s = (lo + hi) / 2; const x = 3 * (1 - s) ** 2 * s * x1 + 3 * (1 - s) * s * s * x2 + s ** 3; if (x < t) lo = s; else hi = s; }
  return 3 * (1 - s) ** 2 * s * y1 + 3 * (1 - s) * s * s * y2 + s ** 3;
};
const glide = bez(.25, .75, .2, 1);
const intro16 = bez(.16, 1, .3, 1);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE = matchMedia('(pointer:fine)').matches;

/* ---------- data (menu is the restaurant's own fine dining menu) ---------- */
const DISHES = [
  { name: 'Penne alla Vodka', col: '#f2a98a', note: 'Pasta', pasta: 'penne' },
  { name: 'Rigatoni Filetto di Pomodoro', col: '#d9675a', note: 'Pasta', pasta: 'rigatoni' },
  { name: 'Linguini White Clam Sauce', col: '#e6d6a8', note: 'Pasta', pasta: 'linguini' },
  { name: 'Gnocchi Bolognese', col: '#c98d6a', note: 'Pasta', pasta: 'gnocchi' },
  { name: 'Orecchiette Broccoli & Sausage', col: '#a9c48a', note: 'Pasta', pasta: 'orecchiette' },
];
const PH = ['g2', 'g3', 'g11', 'g13', 'g4'].map(n => `img/${n}.jpg`);
const STEPS = [
  { head: ['THE WATER', 'IS RIGHT THERE'], cap: ['Private riverfront', 'on the East River.'], img: 'img/g13.jpg' },
  { head: ['THREE BRIDGES,', 'ONE SKYLINE'], cap: ['Window walls.', 'Manhattan across the water.'], img: 'img/g1.jpg' },
  { head: ['OPEN', 'SEVEN DAYS'], cap: ['Lunch or dinner.', 'Reservations advised.'], img: 'img/g14.jpg' },
  { head: null, cap: ['Italian and seafood,', 'from the fine dining menu.'], img: 'img/g3.jpg' },
];
const FLIPS = [0, 180, 360, 720];
const BH = 1;
const HS = .9;

/* ---------- react markup ---------- */
const MARK = 'M18 8c3 3.2 5.2 6.2 5.2 9.6 0 3.8-2.4 6.4-5.2 6.4s-5.2-2.6-5.2-6.4C12.8 14.200 15 11.200 18 8z M9 25.500h18v1.800H9z';
const Mark = () => html`<svg viewBox="0 0 36 36"><path d="M12 10v7c0 2 1.200 3.200 3 3.400V28h2V20.400c1.800-.2 3-1.400 3-3.400v-7h-1.600v6h-1V10h-1.600v6h-1v-6zM24.500 10c-1.800 1.600-2.800 4.200-2.800 7 0 1.800.8 3 2 3.400V28h2V10z"/></svg>`;
const Arrow = () => html`<svg viewBox="0 0 24 24"><path d="M4 12h15M13 6l6 6-6 6"/></svg>`;

const Nav = ({ cart, bump }) => html`<nav id="nav">
  <a class="brand" href="#flavors"><div class="mark"><${Mark}/></div><span>GIANDO</span></a>
  <div class="pill" id="pill"><i id="hl"></i>
    <a href="#flavors" data-s="flavors" class="on">Pastas</a><a href="#inside" data-s="inside">The water</a><a href="#shop" data-s="shop">Menu</a><a href="#range" data-s="range">Trio</a></div>
  <div class="nr">
    <div class="chip off mono" style=${{ fontWeight: 500 }}>Open daily</div>
    <div class=${'chip basket' + (bump ? ' bump' : '')} id="basket" aria-label="My table"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4.500"/></svg><span class=${'badge' + (cart ? ' on' : '')} key=${cart}>${cart}</span></div>
    <a class="cta" href="tel:+17183877000">Reserve</a>
  </div></nav>`;

const Hero = memo(() => html`<section id="flavors" class="hero">
  <div class="reveal" id="reveal"></div><div class="rings"></div>
  <div id="bits">${PH.map((s, i) => html`<img key=${i} class="bit" data-i=${i} src=${s} alt="" style=${{ animationDelay: `${300 + 90 * i}ms,0ms`, animationDuration: `900ms,${7000 + 900 * i}ms` }}/>`)}</div>
  <div class="arc" id="arc"></div>
  <button id="play" aria-label="Next pasta"><${Arrow}/></button>
  <h1 id="title" class="disp" aria-live="polite"></h1>
  <div id="count" class="disp">02</div>
  <button id="auto" aria-pressed="true" aria-label="Toggle autoplay"><i><svg viewBox="0 0 10 10" id="autoIc"><rect x="1.500" y="1" width="2.400" height="8" rx="1"/><rect x="6.100" y="1" width="2.400" height="8" rx="1"/></svg></i>AUTOPLAY</button>
</section>`);

const Icons = [
  html`<svg viewBox="0 0 24 24"><path d="M5 19c0-9 5-14 14-14 0 9-5 14-14 14zM5 19l7-7"/></svg>`,
  html`<svg viewBox="0 0 24 24"><path d="M12 3v18M12 8c-2-3-5-3-6-1 1 2 4 3 6 1zM12 8c2-3 5-3 6-1-1 2-4 3-6 1zM12 14c-2-3-5-3-6-1 1 2 4 3 6 1zM12 14c2-3 5-3 6-1-1 2-4 3-6 1z"/></svg>`,
  html`<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.500-7-10a4 4 0 0 1 7-2.500A4 4 0 0 1 19 10c0 5.500-7 10-7 10z"/></svg>`,
  html`<svg viewBox="0 0 24 24"><path d="M13 3L5 14h6l-1 7 8-11h-6z"/></svg>`,
];
const Inside = memo(() => html`<section id="inside"><div class="pin">
  <div class="in-dark" id="inDark"></div>
  <div class="frame" id="frameBack">
    <div class="in-num disp" id="inNum">01</div>
    <div id="inBar"></div>
    <div class="in-photo" id="inPhoto">${STEPS.map((s, i) => html`<img key=${i} src=${s.img} alt="" class=${i ? '' : 'on'}/>`)}</div>
  </div></div></section>
  <div id="inFront"><div class="frame" id="frameFront">
    <div class="in-head disp" id="inHead"></div>
    <div class="in-icons" id="inIcons">${['Real place', 'The menu', 'Every day', 'Your pasta'].map((l, i) => html`<button key=${i} data-i=${i} aria-label=${`Step ${i + 1}: ${l}`}>${Icons[i]}</button>`)}</div>
    <div class="in-cap" id="inCap"></div></div>
    ${Array.from({ length: 20 }, (_, i) => html`<img key=${i} class="st" src=${PH[i % 5]} alt=""/>`)}</div>`);

const Shop = ({ addOne }) => html`<section id="shop">
  <div id="shH" class="sh-h disp"><span><b>The</b></span><span><b>pastas</b></span></div>
  <p class="sh-cap" id="shC">Five from the fine dining menu. Pick one to see it sit down at the table.</p>
  <div class="cards" id="cards">${DISHES.map((d, i) => html`<div key=${i} class="card" data-d=${i} style=${{ background: d.col, transitionDelay: `${i * 80}ms,0s,0s` }}>
    <h3 class="disp">${d.name.split(/ (.*)/s).slice(0, 2).map((t, j) => html`<span key=${j} style=${{ display: 'block' }}>${t}</span>`)}</h3>
    <div class="pk" data-d=${i}></div>
    <div class="meta">Fine dining menu</div>
    <button class="add" aria-label=${`Add ${d.name} to my table`} onClick=${e => addOne(i, e.currentTarget.parentElement.querySelector('.pk'))}><svg viewBox="0 0 20 20" fill="none"><path d="M10 4v12M4 10h12"/></svg></button></div>`)}</div>
  <p class="note">Plate names are from the restaurant's fine dining menu. The 3D plates are illustrations of those names, not photos of their food.</p>
  <div class="kitchen"><p class="mono k-t">From their kitchen (photos from giandoonthewater.com)</p>
    <div class="k-row">${['g2', 'g3', 'plate_of_food'].map(n => html`<img key=${n} src=${`img/${n}.jpg`} alt="Food at Giando on the Water" loading="lazy"/>`)}</div></div></section>`;

const SLOTPOS = [[50.2, 37], [34.8, 59.3], [64.8, 59.3]];
const Builder = ({ addTrio, selRef }) => {
  const [slots, setSlots] = useState([null, null, null]);
  const [g, setG] = useState('rgba(238,158,92,.72)');
  const [pulse, setPulse] = useState(0);
  const [btn, setBtn] = useState('idle');
  const touched = useRef(false);
  const el = useRef(null);
  const sRef = useRef(slots); sRef.current = slots;
  const n = slots.filter(s => s !== null).length;
  const setS = (a, col) => { touched.current = true; setSlots(a); if (col) { setG(col); setPulse(p => p + 1); } };
  const addThumb = i => { const k = slots.indexOf(null); if (k < 0) return; const a = [...slots]; a[k] = i; setS(a, hexA(DISHES[i].col)); };
  const rem = k => { const a = [...slots]; a[k] = null; setS(a); };
  useEffect(() => {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting && !touched.current) {
        io.disconnect(); const s = selRef.current;
        [0, 1, 2].forEach((k, j) => setTimeout(() => { if (touched.current && j === 0) return; setSlots(p => { const a = [...p]; a[j] = (s + j) % 5; return a; }); setG(hexA(DISHES[(s + j) % 5].col)); setPulse(x => x + 1); }, [250, 410, 570][j]));
      }
    }), { threshold: .3 });
    io.observe(el.current); return () => io.disconnect();
  }, []);
  const buy = () => {
    if (n < 3 || btn !== 'idle') return;
    const srcs = $$('.slot .pk', el.current);
    addTrio(srcs, slots);
    setTimeout(() => { setSlots([null, null, null]); setBtn('done'); setTimeout(() => setBtn('idle'), 1600); }, 60);
    setTimeout(() => {}, 0);
  };
  const cnt = i => slots.filter(s => s === i).length;
  return html`<section id="range" ref=${el}>
    <h2 id="bH" class="b-h disp"><span><b>Build your</b></span><span><b><em>3</em> plate</b></span><span><b>tasting</b></span></h2>
    <div class=${'glow' + (pulse % 2 ? ' pulse' : '')} key=${'g' + (pulse % 2)} style=${{ '--g': g, }}>
      ${SLOTPOS.map((p, k) => html`<div key=${k} class=${'slot' + (slots[k] !== null ? ' f' : '')} style=${{ left: p[0] + '%', top: p[1] + '%' }}>
        ${slots[k] !== null && html`<div class="pk" data-d=${slots[k]} key=${slots[k] + '-' + k}></div>`}
        <button class="x" aria-label=${slots[k] !== null ? 'Remove this plate' : 'Empty plate'} onClick=${() => slots[k] !== null && rem(k)}><svg viewBox="0 0 20 20" fill="none"><path d="M10 3v14M3 10h14"/></svg></button></div>`)}
    </div>
    <div class="ths">${DISHES.map((d, i) => html`<button key=${i} class="th" onClick=${() => addThumb(i)} aria-label=${`Add ${d.name}`}>
      <span class="sq" style=${{ background: d.col }}><span class="pk" data-d=${i}></span><span class=${'ring' + (cnt(i) ? ' on' : '')}>${cnt(i) > 1 ? cnt(i) : '\u2713'}</span></span><small>${d.name}</small></button>`)}</div>
    <button id="buy" class=${btn === 'done' ? 'done' : ''} disabled=${n < 3 && btn === 'idle'} onClick=${buy}>${btn === 'done' ? 'Added to my table' : n < 3 ? `Pick ${3 - n} more` : html`Add trio to my table <span>3 plates</span>`}</button>
    <div class="foot">
      <div class="photos">${['g11', 'g10', 'g2', 'g9'].map(n => html`<img key=${n} src=${`img/${n}.jpg`} alt="Giando on the Water, Brooklyn" loading="lazy"/>`)}</div>
      <div class="f-row"><div><b>Giando on the Water</b><br/>400 Kent Ave, Brooklyn, NY 11249<br/>Open seven days. Reservations advised.</div><div><b>718.387.7000</b><br/>Photos and menu: giandoonthewater.com</div></div>
      <p class="disc">Preview concept from Stash Camp. Not affiliated with, or endorsed by, Giando on the Water. Photos and menu belong to the restaurant and are used here only to show a design idea.</p>
    </div></section>`;
};
function hexA(hx) { const n = parseInt(hx.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},.72)`; }

function App() {
  const [cart, setCart] = useState(0);
  const [bump, setBump] = useState(false);
  const selRef = useRef(1);
  useEffect(() => { window.__selRef = selRef; }, []);
  const flyTo = (srcs, cols, done) => {
    const b = $('#basket').getBoundingClientRect(); const bx = b.left + b.width / 2, by = b.top + b.height / 2;
    srcs.forEach((s, i) => {
      const r = s.getBoundingClientRect(); const sz = Math.min(r.width, r.height) * .8;
      const d = document.createElement('div'); d.className = 'fly';
      d.style.cssText = `left:${r.left + r.width / 2 - sz / 2}px;top:${r.top + r.height / 2 - sz / 2}px;width:${sz}px;height:${sz}px;background:radial-gradient(circle,#fff 0 46%,${cols[i]} 48%);`;
      document.body.appendChild(d);
      const dx = bx - (r.left + r.width / 2), dy = by - (r.top + r.height / 2), k = Math.min(.2, 30 / sz);
      if (RM) { d.remove(); if (i === srcs.length - 1) done(); return; }
      const a = d.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx * .4}px,${dy * .4 - Math.min(160, .35 * Math.abs(dy) + 60)}px) scale(${.45 + k}) rotate(-10deg)`, opacity: 1, offset: .45 }, { transform: `translate(${dx}px,${dy}px) scale(${k}) rotate(-18deg)`, opacity: .15 }], { duration: 900, delay: i * 120, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'both' });
      a.onfinish = () => { d.remove(); setBump(true); setTimeout(() => setBump(false), 330); if (i === srcs.length - 1) done(); };
    });
  };
  const addOne = (i, src) => flyTo([src], [DISHES[i].col], () => setCart(c => c + 1));
  const addTrio = (srcs, slots) => flyTo(srcs, slots.map(s => DISHES[s].col), () => setCart(c => c + 1));
  return html`<${React.Fragment}>
    <div id="intro"><button class="skip" id="skip">Skip intro</button><div class="stamp"><div class="mark"><svg viewBox="0 0 36 36" fill="#f8f2ea"><path d="M12 10v7c0 2 1.200 3.200 3 3.400V28h2V20.400c1.800-.2 3-1.400 3-3.400v-7h-1.600v6h-1V10h-1.600v6h-1v-6zM24.500 10c-1.800 1.600-2.800 4.200-2.800 7 0 1.800.8 3 2 3.400V28h2V10z"/></svg></div><div><b>GIANDO</b><small>ON THE WATER, BROOKLYN</small></div></div></div>
    <${Nav} cart=${cart} bump=${bump}/>
    <${Hero}/><${Inside}/><${Shop} addOne=${addOne}/><${Builder} addTrio=${addTrio} selRef=${selRef}/>
  <//>`;
}

ReactDOM.flushSync(() => ReactDOM.createRoot($('#root')).render(h(App)));

/* ---------- 3D: pasta dishes ---------- */
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const mats = {};
const M = (k, col, o = {}) => (mats[k] ||= new THREE.MeshPhysicalMaterial({ color: col, roughness: .5, metalness: 0, clearcoat: .15, side: THREE.DoubleSide, ...o }));
const dummy = new THREE.Object3D();
function buildDish(d, idx) {
  const R = rng(97 + idx * 31), buckets = {};
  const put = (geo, key, mat, p, rot, sc) => {
    dummy.position.set(p[0]*1.1,p[1]*1.12,p[2]*1.1); dummy.rotation.set(...(rot || [0, 0, 0])); dummy.scale.set(...(sc || [1, 1, 1]).map(v => v * (key === 'leaf' ? 1.2 : 1.28))); dummy.updateMatrix();
    const g = geo.clone(); g.applyMatrix4(dummy.matrix); (buckets[key] ||= { mat, list: [] }).list.push(g.index ? g.toNonIndexed() : g);
  };
  const g = new THREE.Group();
  /* plate */
  const prof = [[0, 0], [.16, 0], [.19, .012], [.3, .026], [.43, .05], [.495, .088], [.5, .098], [.488, .102], [.44, .076], [.3, .05], [.16, .042], [0, .04]].map(p => new THREE.Vector2(p[0], p[1]));
  const plate = new THREE.Mesh(new THREE.LatheGeometry(prof, 72), M('plate', '#ece5d6', { roughness: .3, clearcoat: .5, clearcoatRoughness: .2, envMapIntensity: .55 }));
  g.add(plate);
  const band = new THREE.Mesh(new THREE.TorusGeometry(.43, .0055, 8, 90), M('band', '#2f3c14', { roughness: .4 }));
  band.rotation.x = Math.PI / 2; band.position.y = .068; g.add(band);
  const band2 = new THREE.Mesh(new THREE.TorusGeometry(.405, .0035, 8, 90), M('gold', '#c79a3a', { metalness: .6, roughness: .35 }));
  band2.rotation.x = Math.PI / 2; band2.position.y = .062; g.add(band2);
  /* sauce */
  const sc = { penne: '#e0714f', rigatoni: '#c93a2b', linguini: '#efe3bd', gnocchi: '#a8452a', orecchiette: '#d9b568' }[d.pasta];
  const sauce = new THREE.Mesh(new THREE.SphereGeometry(.37, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2), M('s' + idx, sc, { roughness: .3, clearcoat: .6 }));
  sauce.scale.y = .09; sauce.position.y = .04; g.add(sauce);
  const pile = (n, rmax0, fn) => { for (let i = 0; i < n; i++) { const rmax = rmax0 * 1.12; const r = Math.sqrt(R()) * rmax, a = R() * 6.283; const y = .055 + (1 - r / rmax) ** .8 * .075 + R() * .018; fn(i, Math.cos(a) * r, y, Math.sin(a) * r); } };
  const tube = (rad, len, open) => new THREE.CylinderGeometry(rad, rad, len, 14, 1, open);
  const leaf = (x, y, z, a) => put(new THREE.SphereGeometry(.05, 14, 8), 'leaf', M('leaf', '#3f8a3f', { roughness: .45 }), [x, y, z], [.2, a, .3], [1, .13, .58]);
  if (d.pasta === 'penne') {
    pile(46, .27, (i, x, y, z) => put(tube(.017, .1, true), 'penne', M('penne', '#f1d58b', { roughness: .55 }), [x, y, z], [R() * .7 - .35, R() * 6.28, 1.45 + R() * .3 - .15]));
    leaf(.02, .15, .02, .6); leaf(-.04, .14, .05, 2);
  } else if (d.pasta === 'rigatoni') {
    pile(34, .27, (i, x, y, z) => put(tube(.027, .085, true), 'rig', M('rig', '#eab079', { roughness: .55 }), [x, y, z], [R() * .7 - .35, R() * 6.28, 1.45 + R() * .3 - .15]));
    leaf(.03, .16, -.02, 1); leaf(-.05, .15, .04, 2.4);
  } else if (d.pasta === 'linguini') {
    for (let k = 0; k < 14; k++) {
      const pts = []; const r0 = .08 + R() * .17, ph = R() * 6.28, hh = .06 + R() * .06;
      for (let j = 0; j <= 18; j++) { const a = ph + j / 18 * (4 + R() * .4) + Math.sin(j) * .1; const r = r0 * (1 + .3 * Math.sin(j * .9 + k)); pts.push(new THREE.Vector3(Math.cos(a) * r, hh + .03 * Math.sin(j * 1.3 + k) + (1 - j / 18) * .02, Math.sin(a) * r)); }
      put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 70, .0065, 6), 'ling', M('ling', '#f1e2b0', { roughness: .5 }), [0, 0, 0]);
    }
    for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28 + .3, r = .12 + R() * .1; put(new THREE.SphereGeometry(.036, 14, 8, 0, 6.283, 0, 1.45), 'clam', M('clam', '#7a6652', { roughness: .4 }), [Math.cos(a) * r, .115, Math.sin(a) * r], [R() * 1.2 - .6, R() * 6, R() * 1.2 - .6], [1, .6, 1.25]); }
    pile(40, .27, (i, x, y, z) => put(new THREE.BoxGeometry(.008, .003, .008), 'pars', M('pars', '#2c7a2f'), [x, y + .05, z], [R(), R() * 6, R()]));
  } else if (d.pasta === 'gnocchi') {
    pile(24, .26, (i, x, y, z) => put(new THREE.SphereGeometry(.036, 14, 10), 'gn', M('gn', '#efdcae', { roughness: .6 }), [x, y + .01, z], [R() * 6, R() * 6, R() * 6], [1.5, .85, .95]));
    pile(48, .27, (i, x, y, z) => put(new THREE.IcosahedronGeometry(.017, 0), 'bol', M('bol', '#6b2a17', { roughness: .5 }), [x, y + .035, z], [R() * 6, R() * 6, R() * 6]));
    leaf(.0, .17, 0, 1.2); leaf(.05, .165, .04, 0);
  } else {
    pile(30, .27, (i, x, y, z) => put(new THREE.SphereGeometry(.036, 14, 8, 0, 6.283, 0, 1.5), 'or', M('or', '#ecdba8', { roughness: .6 }), [x, y, z], [R() * .8 - .4 + (R() > .5 ? 0 : 0), R() * 6, R() * .8 - .4], [1, .7, 1]));
    pile(14, .25, (i, x, y, z) => { put(new THREE.IcosahedronGeometry(.03, 1), 'br', M('br', '#4d8a35', { roughness: .65 }), [x, y + .04, z], [R() * 6, R() * 6, R() * 6], [1, .85, 1]); put(new THREE.CylinderGeometry(.007, .009, .04, 6), 'brs', M('brs', '#8fb067'), [x, y + .015, z]); });
    pile(9, .24, (i, x, y, z) => put(new THREE.CylinderGeometry(.034, .034, .016, 14), 'sa', M('sa', '#8b4a2c', { roughness: .45 }), [x, y + .03, z], [R() * .8, R() * 6, R() * .8]));
  }
  for (const k in buckets) { const b = buckets[k]; const m = new THREE.Mesh(mergeGeometries(b.list, false), b.mat); g.add(m); }
  return g;
}
const SH_TEX = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const gr = x.createRadialGradient(64, 64, 4, 64, 64, 60); gr.addColorStop(0, 'rgba(30,18,24,.55)'); gr.addColorStop(1, 'rgba(30,18,24,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();

const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
scene.add(new THREE.AmbientLight(0xffffff, .55));
const key = new THREE.DirectionalLight(0xffffff, 1.0); key.position.set(-.6, .9, 1.4); scene.add(key);
const camera = new THREE.PerspectiveCamera(30, 1, 10, 6000);
const DISH_G = DISHES.map((d, i) => buildDish(d, i));
const pool = DISHES.map(() => []); const used = DISHES.map(() => 0);
const ray = new THREE.Raycaster();
function makeInst(di) {
  const outer = new THREE.Group(), tilt = new THREE.Group(), spin = new THREE.Group();
  const body = DISH_G[di].clone(true);
  spin.add(body); tilt.add(spin); outer.add(tilt);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshBasicMaterial({ map: SH_TEX, transparent: true, depthWrite: false, opacity: .5 }));
  sh.position.set(0, -.12, -.2); sh.renderOrder = -1; outer.add(sh);
  scene.add(outer); outer.visible = false;
  return { outer, tilt, spin, sh, di };
}
function acquire(di) { const p = pool[di]; if (used[di] >= p.length) p.push(makeInst(di)); return p[used[di]++]; }
let VW = innerWidth, VH = innerHeight, Dcam = 1500;
function resize() {
  VW = innerWidth; VH = innerHeight;
  const phone = VW < 820;
  renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.75 : 2));
  renderer.setSize(VW, VH, false); canvas.style.height = VH + 'px';
  Dcam = clamp(1500 * Math.min(VW / 1440, VH / 900), 1000, 2200);
  camera.aspect = VW / VH; camera.fov = 2 * Math.atan((VH / 2) / Dcam) * 180 / Math.PI; camera.position.set(0, 0, Dcam); camera.far = 4 * Dcam; camera.updateProjectionMatrix();
  const root = document.documentElement.style;
  root.setProperty('--w', (VW / 1440) + 'px'); root.setProperty('--n', Math.min(VW / 1440, 1) + 'px');
  const hh = $('#flavors').offsetHeight;
  const u = phone ? Math.min(VW / 560, hh / 980) : Math.min(VW / 1440, VH / 900);
  root.setProperty('--u', u + 'px'); Hs.u = u; Hs.hh = hh; Hs.phone = phone;
  root.setProperty('--wk', phone ? 1 : 0);
  const fk = phone ? Math.min(VW / 390, VH / 780) : Math.min(VW / 1440, VH / 900);
  ['frameBack', 'frameFront'].forEach(id => { $('#' + id).style.transform = `translate(-50%,-50%) scale(${fk})`; });
  Hs.fk = fk; fitTitle(); positionHL();
  const intro = $('#intro'); if (intro) intro.style.setProperty('--u', u + 'px');
  const BITS = [[.12, .20, 120, -18], [.86, .18, 96, 22], [.07, .74, 84, 12], [.655, .15, 78, -10], [.205, .885, 70, 30]];
  $$('.bit').forEach((e, i) => { const b = BITS[i], sz = b[2] * u * (phone ? 1.3 : 1); e.style.cssText += `;left:${b[0] * 100}%;top:${b[1] * 100}%;width:${sz}px;height:${sz}px;margin:${-sz / 2}px 0 0 ${-sz / 2}px;transform:rotate(${b[3]}deg);display:${phone && (i !== 0) ? 'none' : 'block'}`; });
}
const Hs = { u: 1, hh: 900, phone: false, fk: 1 };
const placeI = (it, s) => {
  const op = s.op ?? 1;
  if (op <= .01) { it.outer.visible = false; return; }
  it.outer.visible = true;
  const sc = s.h / BH * (op < 1 ? .4 + .6 * op : 1);
  it.outer.position.set(s.x - VW / 2, VH / 2 - s.y, s.z || 0);
  it.outer.scale.set(sc * (s.sx || 1), sc * (s.sy || 1), sc);
  it.outer.rotation.order = 'ZYX';
  it.outer.rotation.set((s.rx || 0) * Math.PI / 180, (s.ry || 0) * Math.PI / 180, -(s.rz || 0) * Math.PI / 180);
  it.tilt.rotation.x = Math.PI / 2 - (s.tilt ?? .62);
  it.spin.rotation.y = s.spin || 0;
  const sf = s.shadow ?? 1;
  it.sh.material.opacity = .5 * op * sf; it.sh.scale.set(Math.max(.3, Math.abs(Math.cos((s.ry || 0) * Math.PI / 180))), 1, 1);
};

/* ---------- engine state ---------- */
const N = 5;
let target = 1, pos = -2.6, sel = 1, selReveal = 1;
let tween = null, drag = null, lastInter = performance.now(), autoOn = !RM, entered = false;
let flip = { from: 0, to: 0, t0: 0, dur: 1, at: 0 }, stepNow = 0;
const mod = n => ((n % N) + N) % N;
const root = document.documentElement;

const SLOT = [[0, 0, 430, 0, 0], [245, 24, 330, 4, 16], [452, 44, 312, 8, 26], [660, 80, 296, 12, 34], [860, 118, 280, 15, 40]];
function arcState(k, j, now) {
  const ak = Math.min(Math.abs(k), 4), i0 = Math.floor(ak), i1 = Math.min(4, i0 + 1), f = ak - i0, sg = k < 0 ? -1 : 1;
  const a = SLOT[i0], b = SLOT[i1], u = Hs.u, ph = Hs.phone;
  const sp = ph ? 1.02 : 1;
  const dx = lerp(a[0], b[0], f) * sg * u * sp, dy = lerp(a[1], b[1], f) * u, hgt = lerp(a[2], b[2], f) * u * HS;
  const rz = lerp(a[3], b[3], f) * sg, ry = lerp(a[4], b[4], f) * sg;
  const cx = VW / 2, cy = ph ? Hs.hh * .4 : Hs.hh / 2 - (VH < 560 ? 125 : 78) * u;
  const bb = Math.sin(now / 4600 * 6.2832 + 1.37 * j);
  const op = ak <= 3.3 ? 1 : clamp(1 - (ak - 3.3) / .6);
  return { x: cx + dx, y: cy + dy - (.5 * bb + .5) * 9 * u, h: hgt, rz: rz + .4 * bb, ry, rx: 0, z: -ak * 34 * u, op, shadow: 1, spin: 0, cy };
}
function setPos(p) { pos = p; }
function goTo(t, dur0) {
  const tg = Math.round(t);
  const from = pos;
  const d = Math.abs(tg - from);
  const dur = RM ? 0 : (dur0 || 650 + 160 * Math.max(0, d - 1));
  target = tg; lastInter = performance.now();
  tween = { from, to: tg, t0: performance.now(), dur, ease: glide, fired: false };
  if (!dur) { pos = tg; tween = null; changeRecipe(tg, tg > from ? 1 : -1); }
}
function changeRecipe(tg, dir) {
  const r = mod(tg); if (r === selReveal) return; selReveal = r;
  const col = DISHES[r].col;
  if (RM) { root.style.setProperty('--flav', col); setSel(r, dir, true); return; }
  finishReveal(); const el = $('#reveal'); root.style.setProperty('--rv', col);
  rv = { t0: performance.now(), dur: 420, col };
  setSel(r, dir);
}
let rv = null;
function finishReveal() { if (!rv) return; root.style.setProperty('--flav', rv.col); root.style.setProperty('--rv', 'transparent'); const el = $('#reveal'); el.style.maskImage = el.style.webkitMaskImage = ''; rv = null; }
function setSel(r, dir, instant) {
  sel = r; window.__selRef.current = r;
  $$('.card').forEach(c => c.classList.toggle('live', +c.dataset.d === r));
  setTitle(DISHES[r].name.toUpperCase(), dir || 1, instant);
  setCount(String(r + 1).padStart(2, '0'), instant);
  if (stepNow === 3) swapText(3, true);
}
/* title */
let fitW = {};
const mctx = document.createElement('canvas').getContext('2d');
function nameW(t) { mctx.font = '100px "Archivo Black"'; return mctx.measureText(t).width; }
function titleSize(name) {
  const u = Hs.u;
  if (!Hs.phone) return Math.min(96 * u, 760 * u * 100 / nameW(name));
  const longest = Math.max(...name.split(' ').map(nameW));
  return Math.min(clamp(VW * .11, 34, 48), (VW - 36) * 100 / longest);
}
function fitTitle() { const t = $('#title'); if (!t) return; const nm = DISHES[sel].name.toUpperCase(); t.style.fontSize = titleSize(nm) + 'px'; }
function buildTL(name, cls) {
  const tl = document.createElement('span'); tl.className = 'tl ' + (cls || ''); const chars = [];
  name.split(' ').forEach((w, wi, arr) => {
    const wd = document.createElement('span'); wd.className = 'wd';
    [...w].forEach(c => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; wd.appendChild(s); chars.push(s); });
    tl.appendChild(wd); if (wi < arr.length - 1) tl.appendChild(document.createTextNode(' '));
  });
  return { tl, chars };
}
function setTitle(name, dir, instant) {
  const t = $('#title'); t.style.fontSize = titleSize(name) + 'px';
  const old = $('.tl', t);
  const nu = buildTL(name);
  if (instant || !old) { t.innerHTML = ''; t.appendChild(nu.tl); t.setAttribute('aria-label', name); return; }
  old.classList.add('old');
  $$('.tl.old', t).forEach((o, k) => { if (o !== old) o.remove(); });
  [...old.querySelectorAll('.ch')].forEach((c, i) => c.animate([{ transform: 'none', opacity: 1 }, { transform: `translateY(${-110 * dir}%)`, opacity: 0 }], { duration: 300, delay: i * 11, easing: 'cubic-bezier(.45,0,.75,.3)', fill: 'forwards' }));
  t.appendChild(nu.tl);
  nu.chars.forEach((c, i) => c.animate([{ transform: `translateY(${110 * dir}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 620, delay: 120 + i * 22, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }));
  setTimeout(() => old.remove(), 900);
}
function crossfade(el, set, instant, outD = 240, inD = 460) {
  if (instant) { set(); return; }
  el.animate([{ translate: '0 0', opacity: 1 }, { translate: '0 -10px', opacity: 0 }], { duration: outD, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
  setTimeout(() => { set(); el.animate([{ translate: '0 14px', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: inD, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }); }, outD + 40);
}
function setCount(txt, instant) { const c = $('#count'); crossfade(c, () => { c.textContent = txt; }, instant, 220, 380); }
/* inside text */
function headFor(i) {
  if (STEPS[i].head) return { lines: STEPS[i].head, small: false };
  const ws = DISHES[sel].name.toUpperCase().split(' '); return { lines: ws, small: ws.some(w => w.length > 9) };
}
function swapText(i, instantHead) {
  const hd = headFor(i), el = $('#inHead');
  const phone = Hs.phone;
  const set = () => {
    el.innerHTML = hd.lines.map(l => `<div>${l.replace('&', '&amp;')}</div>`).join('');
    el.style.fontSize = phone ? (i === 3 ? '30px' : '40px') : hd.small ? '50px' : '64px';
    if (i === 3) { el.style.fontSize = phone ? (hd.small ? '26px' : '32px') : hd.small ? '52px' : (hd.lines.length > 3 ? '64px' : '72px'); }
    $('#inNum').textContent = '0' + (i + 1); const c = $('#inCap'); c.innerHTML = STEPS[i].cap.join('<br>');
    $$('#inIcons button').forEach((b, k) => b.classList.toggle('on', k === i));
    $$('#inPhoto img').forEach((im, k) => im.classList.toggle('on', k === i));
  };
  if (instantHead) { el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 }); set(); return; }
  const dly = clamp(0, 0, 1);
  [$('#inHead'), $('#inNum'), $('#inCap')].forEach((e, k) => crossfade(e, k === 0 ? set : () => {}, false));
}
function setStep(i) {
  if (i === stepNow) return;
  const prev = stepNow; stepNow = i;
  const to = FLIPS[i], from = flip.at;
  const halves = clamp(Math.abs(to - from) / 180, .4, 2);
  const dur = RM ? 0 : 720 * halves;
  flip = { from, to, t0: performance.now(), dur, at: from };
  setTimeout(() => swapText(i), RM ? 0 : .38 * Math.min(dur, 720));
  if (RM) { flip.at = to; swapText(i); }
}
/* ---------- interaction ---------- */
const arcEl = $('#arc');
let down = null;
arcEl.addEventListener('pointerdown', e => {
  if (e.button !== 0 && e.pointerType === 'mouse') return;
  down = { x: e.clientX, y: e.clientY, pos0: pos, id: e.pointerId, moved: false, t: performance.now(), vx: 0, lx: e.clientX, lt: performance.now() };
  lastInter = performance.now();
});
addEventListener('pointermove', e => {
  if (down && e.pointerId === down.id) {
    const dx = e.clientX - down.x;
    if (!down.moved && Math.abs(dx) > 6) { down.moved = true; tween = null; try { arcEl.setPointerCapture(e.pointerId); } catch (_) {} document.body.classList.add('dragging'); }
    if (down.moved) {
      const slotPx = 245 * Hs.u * (Hs.phone ? 1.02 : 1); pos = down.pos0 - dx / slotPx;
      const now = performance.now(), dt = Math.max(1, now - down.lt); const v = -(e.clientX - down.lx) / slotPx / dt; down.vx = lerp(down.vx, v, .4); down.lx = e.clientX; down.lt = now; lastInter = now;
    }
  } else if (FINE && !down && e.target === arcEl) { hover(e); }
});
function hover(e) { const hit = pickAt(e.clientX, e.clientY); arcEl.style.cursor = hit ? 'pointer' : ''; }
function end(e, cancel) {
  if (!down || e.pointerId !== down.id) return; const d = down; down = null; document.body.classList.remove('dragging');
  if (d.moved) {
    if (cancel && Math.abs(pos - Math.round(pos)) < .02) return;
    goTo(pos + clamp(d.vx * 220, -2, 2));
  } else if (!cancel) {
    const hit = pickAt(e.clientX, e.clientY); if (hit) { const k = hit.j - pos; const kk = Math.round(k); if (kk) goTo(target + kk); else if (hit.j === Math.round(pos)) goTo(target + 1); }
  }
}
addEventListener('pointerup', e => end(e, false)); addEventListener('pointercancel', e => end(e, true));
let lastArc = [];
function pickAt(cx, cy) {
  ray.setFromCamera(new THREE.Vector2(cx / VW * 2 - 1, -(cy / VH) * 2 + 1), camera);
  let best = null, bd = 1e9;
  for (const a of lastArc) { if (!a.it.outer.visible) continue; const hits = ray.intersectObject(a.it.outer, true); if (hits.length && hits[0].distance < bd) { bd = hits[0].distance; best = a; } }
  return best;
}
$('#play').addEventListener('click', () => goTo(target + 1));
addEventListener('keydown', e => {
  const r = $('#flavors').getBoundingClientRect(); const vis = clamp((Math.min(r.bottom, VH) - Math.max(r.top, 0)) / r.height) >= .5;
  if (!vis) return; if (e.key === 'ArrowRight') goTo(target + 1); else if (e.key === 'ArrowLeft') goTo(target - 1);
});
$('#auto').addEventListener('click', () => { autoOn = !autoOn; const b = $('#auto'); b.setAttribute('aria-pressed', autoOn); $('#autoIc').innerHTML = autoOn ? '<rect x="1.5" y="1" width="2.4" height="8" rx="1"/><rect x="6.1" y="1" width="2.4" height="8" rx="1"/>' : '<path d="M2.5 1l6.500 4-6.500 4z"/>'; });
setInterval(() => {
  if (!autoOn || !entered || document.hidden || down || tween) return;
  const r = $('#flavors').getBoundingClientRect(); if (clamp((Math.min(r.bottom, VH) - Math.max(r.top, 0)) / r.height) < .6) return;
  if (performance.now() - lastInter >= 3200) goTo(target + 1);
}, 400);
$$('#inIcons button').forEach(b => b.addEventListener('click', () => { const s = $('#inside'); const top = s.getBoundingClientRect().top + scrollY; const H = s.offsetHeight - VH; scrollTo({ top: top + (+b.dataset.i * .19 + .095) * H, behavior: RM ? 'auto' : 'smooth' }); }));
/* cards */
$$('.card').forEach(c => {
  const pk = $('.pk', c);
  c.addEventListener('pointermove', e => { if (!FINE || e.pointerType !== 'mouse') return; const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; c.classList.add('tilting'); c.style.transform = `translateY(-8px) rotateX(${-y * 12}deg) rotateY(${x * 12}deg)`; c._t = [x, y]; });
  c.addEventListener('pointerleave', () => { c.classList.remove('tilting'); c.style.transform = ''; c._t = null; });
  c.addEventListener('pointerdown', () => c.classList.add('press')); ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => c.addEventListener(t, () => c.classList.remove('press')));
  pk.addEventListener('click', () => { pk.classList.remove('poke'); void pk.offsetWidth; pk.classList.add('poke'); });
});
/* reveal on view */
const vio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vis'); vio.unobserve(e.target); } }), { threshold: .18 });
['#shH', '#shC', '#bH'].forEach(s => vio.observe($(s)));
$$('.card').forEach(c => vio.observe(c));
/* nav */
function positionHL() { const a = $('#pill a.on') || $('#pill a'); const hl = $('#hl'); if (!a || !hl) return; hl.style.left = a.offsetLeft + 'px'; hl.style.width = a.offsetWidth + 'px'; }
function updNav() {
  const ids = ['flavors', 'inside', 'shop', 'range']; let act = 'flavors';
  ids.forEach(id => { if ($('#' + id).getBoundingClientRect().top < VH * .35) act = id; });
  $$('#pill a').forEach(a => a.classList.toggle('on', a.dataset.s === act));
  positionHL();
  $('#pill').classList.toggle('light', act === 'shop'); $('#nav').classList.toggle('dark', act === 'range');
}
addEventListener('scroll', updNav, { passive: true });

/* ---------- main loop ---------- */
let storm = null;
const stormRand = (() => { const r = rng(7); return Array.from({ length: 20 }, (_, i) => ({ a: r() * 6.283, ph: i / 20 + r() * .03, spin: (r() * 2 - 1) * 360, sz: .7 + r() * .7, food: r() < .7 || false, r: r() })); })();
const STFOOD = ['img/g2.jpg', 'img/g3.jpg', 'img/plate_of_food.jpg'];
const stEls = $$('.st');
stormRand.forEach((s, i) => { stEls[i].src = s.food ? STFOOD[i % 3] : PH[(i * 3) % 5]; });
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  used.fill(0);
  /* tween */
  if (tween) {
    const t = clamp((now - tween.t0) / tween.dur); pos = lerp(tween.from, tween.to, tween.ease(t));
    if (!tween.fired && t >= .12) { tween.fired = true; changeRecipe(tween.to, tween.to > tween.from ? 1 : -1); }
    if (t >= 1) { pos = tween.to; if (!tween.fired) changeRecipe(tween.to, 1); tween = null; }
  }
  if (rv) {
    const t = clamp((now - rv.t0) / rv.dur); const cx = VW / 2, cy = Hs.phone ? Hs.hh * .4 : Hs.hh / 2 - 78 * Hs.u;
    const far = Math.hypot(Math.max(cx, VW - cx), Math.max(cy, Hs.hh - cy)); const Rr = 1.45 * far; const r = Rr * glide(t); const f = Math.max(60, .35 * r);
    const m = `radial-gradient(circle at ${cx}px ${cy}px, #000 ${Math.max(0, r - f)}px, transparent ${r}px)`; const el = $('#reveal'); el.style.maskImage = m; el.style.webkitMaskImage = m;
    if (t >= 1) finishReveal();
  }
  /* flip */
  if (flip.dur > 0 && now - flip.t0 < flip.dur) { const t = (now - flip.t0) / flip.dur; flip.at = lerp(flip.from, flip.to, sineio(t)); flip.hop = Math.sin(Math.PI * t); }
  else { flip.at = flip.to; flip.hop = 0; }
  /* geometry of sections */
  const hero = $('#flavors'), inside = $('#inside'), shop = $('#shop');
  const iR = inside.getBoundingClientRect(), sR = shop.getBoundingClientRect();
  const p = clamp(-iR.top / (iR.height - VH));
  const nstep = Math.floor(Math.min(p, .759) / .19);
  if (nstep !== stepNow) setStep(nstep);
  const q = clamp((p - .76) / .24);
  /* front layer */
  const fr = $('#inFront'); const showF = iR.bottom > 0 && iR.top < VH;
  fr.style.visibility = showF ? 'visible' : 'hidden';
  if (showF) {
    const pinY = iR.top > 0 ? iR.top : iR.bottom < VH ? iR.bottom - VH : 0; fr.style.transform = `translateY(${pinY}px)`;
    $('#frameFront').style.opacity = 1 - clamp(4 * q); $('#inNum').style.opacity = 1 - clamp(4 * q);
    $('#inDark').style.opacity = clamp(3.5 * q) * .42;
    /* storm */
    const R_ = .55 * Math.hypot(VW, VH), base = .085 * Math.min(VW, VH); const bar = $('#inBar').getBoundingClientRect(); const cx = bar.left + bar.width / 2, cy = bar.top + bar.height / 2 - Math.min(0, pinY) * 0;
    stormRand.forEach((s, i) => {
      const e = stEls[i]; const sx = clamp((q - .45 * s.ph) / .55);
      if (RM || q <= 0 || q >= 1 || sx <= 0 || sx >= 1) { e.style.opacity = 0; return; }
      const rad = (.06 + sx ** 1.5 * .95) * R_; const x = cx + Math.cos(s.a) * rad, y = cy + Math.sin(s.a) * rad * .8;
      const size = base * s.sz * (.2 + 1.7 * sx); e.style.width = e.style.height = size + 'px';
      e.style.transform = `translate(${x - size / 2}px,${y - size / 2 - pinY}px) rotate(${s.spin * sx}deg)`;
      e.style.opacity = Math.sin(Math.PI * sx) * clamp(5 * q) * clamp(6 * (1 - q));
    });
  }
  /* arc dishes */
  lastArc = [];
  const tj = Math.round(target); const base0 = Math.floor(pos);
  const p1 = clamp(1 - iR.top / VH), p3 = clamp((VH - sR.top) / (.7 * VH));
  const heroSeen = hero.getBoundingClientRect().bottom > -50;
  if (heroSeen || p1 > 0) {
    for (let j = base0 - 5; j <= base0 + 5; j++) {
      const isT = j === tj; const k = j - pos; if (!entered && false) continue;
      const di = mod(j); const A = arcState(k, j, now);
      A.spin = j * 1.7 + now / 14000; A.tilt = .62;
      if (isT) continue;
      A.op *= 1 - clamp(1.6 * p1); if (!heroSeen) continue;
      if (!Hs.phone && false) continue;
      const it = acquire(di); placeI(it, A); lastArc.push({ it, j });
    }
    /* traveller */
    const di = mod(tj); const kT = tj - pos; const A = arcState(kT, tj, now); A.spin = .5 * Math.sin(now / 2800); A.tilt = .62;
    let S = A;
    if (p1 > 0 || p3 > 0) {
      const br = $('#inBar').getBoundingClientRect();
      const hop = flip.hop || 0; const bob = RM ? 0 : Math.sin(now / 2600 * 6.2832) * 6;
      const Bsp = (flip.at + 720 * q) * Math.PI / 180;
      const B = { x: br.left + br.width / 2, y: br.top + br.height / 2 + bob - hop * 24, h: Math.min(br.width, br.height) * HS * 1.0, rz: 10, ry: 0, rx: hop * 22, z: 0, op: 1, shadow: 1, spin: Bsp, tilt: .66 - hop * .3 };
      const lf = (a, b, t) => { const o = {}; for (const f in a) o[f] = lerp(a[f], b[f] ?? a[f], t); return o; };
      S = A; if (p1 > 0) S = lf(A, B, eio(p1));
      if (p3 > 0) {
        const card = $(`.card[data-d="${di}"]`); const pk = $('.pk', card); const cr = pk.getBoundingClientRect(); const t = card._t || [0, 0];
        const turns = Math.round(Bsp / 6.2832) * 6.2832;
        const C = { x: cr.left + cr.width / 2, y: cr.top + cr.height / 2, h: cr.height * .86, rz: 0, ry: t[0] * 14, rx: -t[1] * 14, z: 30, op: 1, shadow: .7, spin: turns, tilt: .74, sx: cr.width / cr.height };
        S = lf(S.sx ? S : { ...S, sx: 1 }, C, eio(p3));
      }
    }
    if (heroSeen || p1 > 0) { const it = acquire(di); placeI(it, S); if (p1 === 0 && p3 === 0) lastArc.push({ it, j: tj }); }
  }
  /* shop cards, builder slots, thumbs: static plates */
  const staticPk = [];
  if (sR.top < VH + 200 || true) {
    $$('.card .pk').forEach(pk => { const di = +pk.dataset.d; if (di === selReveal && p3 >= 0 && (p1 > 0 || p3 > 0 || true) && di === mod(tj)) return; staticPk.push([pk, di]); });
    $$('#range .pk').forEach(pk => staticPk.push([pk, +pk.dataset.d]));
  }
  staticPk.forEach(([pk, di], i) => {
    const r = pk.getBoundingClientRect(); if (r.bottom < -60 || r.top > VH + 60 || !r.width) return;
    const c = pk.closest('.card'); const t = c && c._t || [0, 0];
    const it = acquire(di);
    placeI(it, { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height * .86, sx: r.width / r.height, rz: 0, ry: t[0] * 14, rx: -t[1] * 14, z: 30, op: 1, shadow: .7, spin: i * 1.3 + now / 16000, tilt: .74 });
  });
  pool.forEach((pl, di) => { for (let i = used[di]; i < pl.length; i++) pl[i].outer.visible = false; });
  renderer.render(scene, camera);
}

/* ---------- intro / entrance ---------- */
function enter() {
  if (entered) return; entered = true;
  const intro = $('#intro'); intro.classList.add('hide'); setTimeout(() => intro.remove(), 600);
  document.body.classList.remove('locked');
  $('#nav').classList.add('in'); $('#flavors').classList.add('in');
  lastInter = performance.now();
  if (RM) { pos = 1; return; }
  tween = { from: -2.6, to: 1, t0: performance.now(), dur: 1700, ease: intro16, fired: true };
}
(async function init() {
  resize(); addEventListener('resize', () => { resize(); setSel(sel, 1, true); });
  try { await Promise.all([document.fonts.load('100px "Archivo Black"'), document.fonts.load('400 12px "DM Mono"'), document.fonts.load('500 12px "DM Mono"'), document.fonts.load('700 12px Inter')]); } catch (_) {}
  sel = 1; selReveal = 1; root.style.setProperty('--flav', DISHES[1].col); setSel(1, 1, true); setStep(0); stepNow = 0; swapText(0, true); updNav(); resize();
  requestAnimationFrame(frame);
  const skip = () => enter(); $('#skip').addEventListener('click', skip);
  window.__enter = enter;
  if (RM || /[?&]skip/.test(location.search)) enter(); else { setTimeout(enter, 1500 + 600); setTimeout(enter, 9000); }
})();
