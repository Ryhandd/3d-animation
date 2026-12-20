// 2d-animation renderer: toon-shaded 3D scenes that read as flat 2D illustration.
// Driven frame by frame from render.mjs via window.setup(story) and window.renderFrame(i, t).
import * as THREE from 'three';

// ---------------------------------------------------------------- utilities
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = k => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
const easeOutBack = k => { const c = 1.7; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const v3 = (a, d = [0, 0, 0]) => new THREE.Vector3(...(a || d));
const esc = s => String(s ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
  .replace(/\[\[(.+?)\]\]/g, '<span class="redact">$1</span>'); // [[text]] = censored bar

const TAG_COLORS = { blue: '#2d4f8e', green: '#2e6a3c', red: '#a8322a', orange: '#c4611f', gray: '#4d5254', purple: '#5b3d86', brown: '#6b4a2b', teal: '#1f6b6b', black: '#1a1a1a' };
const tagColor = c => TAG_COLORS[c] || c || TAG_COLORS.gray;

// ---------------------------------------------------------------- toon materials
const gradientMap = (() => {
  const d = new Uint8Array([105, 105, 105, 255, 185, 185, 185, 255, 255, 255, 255, 255]);
  const t = new THREE.DataTexture(d, 3, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
})();
const matCache = new Map();
function toon(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!opts.map && matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshToonMaterial({ color, gradientMap, ...opts });
  if (!opts.map) matCache.set(key, m);
  return m;
}
function outlineMat(th) {
  const m = new THREE.MeshBasicMaterial({ color: 0x141414, side: THREE.BackSide });
  m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${th.toFixed(4)};`); };
  return m;
}
const OUT = { s: outlineMat(0.012), m: outlineMat(0.02), l: outlineMat(0.045) };

// add a mesh (+ ink outline) to parent
function part(parent, geo, color, pos = [0, 0, 0], rot = [0, 0, 0], outline = 'm', matOpts) {
  if (!Array.isArray(rot)) rot = [0, 0, 0];
  const g = new THREE.Group();
  const m = new THREE.Mesh(geo, matOpts?.basic ? new THREE.MeshBasicMaterial({ color, ...matOpts.basic }) : toon(color, matOpts || {}));
  g.add(m);
  if (outline) g.add(new THREE.Mesh(geo, OUT[outline]));
  g.position.set(...pos); g.rotation.set(...rot);
  parent.add(g); return g;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (rt, rb, h, s = 14) => new THREE.CylinderGeometry(rt, rb, h, s);
const sph = (r, ...a) => new THREE.SphereGeometry(r, 20, 14, ...a);

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// ---------------------------------------------------------------- characters
const faceTex = {};
function getFace(kind, open) {
  const k = kind + (open ? 'o' : 'c');
  if (faceTex[k]) return faceTex[k];
  return (faceTex[k] = canvasTex(128, 128, (g) => {
    g.strokeStyle = '#151515'; g.fillStyle = '#151515'; g.lineCap = 'round'; g.lineWidth = 5;
    const eyeY = 54;
    if (kind === 'sad' || kind === 'tired') { g.beginPath(); g.moveTo(28, 40); g.lineTo(50, 46); g.moveTo(100, 40); g.lineTo(78, 46); g.stroke(); }
    else if (kind === 'angry') { g.beginPath(); g.moveTo(28, 38); g.lineTo(52, 48); g.moveTo(100, 38); g.lineTo(76, 48); g.stroke(); }
    else { g.beginPath(); g.moveTo(30, 40); g.lineTo(50, 38); g.moveTo(98, 40); g.lineTo(78, 38); g.stroke(); }
    if (kind === 'tired') { g.beginPath(); g.moveTo(32, eyeY); g.lineTo(48, eyeY); g.moveTo(80, eyeY); g.lineTo(96, eyeY); g.stroke(); }
    else if (kind === 'shock') { g.beginPath(); g.arc(40, eyeY, 7, 0, 7); g.arc(88, eyeY, 7, 0, 7); g.fill(); }
    else { g.beginPath(); g.arc(40, eyeY, 5.5, 0, 7); g.fill(); g.beginPath(); g.arc(88, eyeY, 5.5, 0, 7); g.fill(); }
    g.lineWidth = 4;
    if (open || kind === 'shock') { g.beginPath(); g.ellipse(64, 90, 9, open ? 9 : 11, 0, 0, 7); g.fill(); }
    else if (kind === 'sad') { g.beginPath(); g.arc(64, 98, 12, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
    else if (kind === 'smile') { g.beginPath(); g.arc(64, 80, 13, Math.PI * 0.15, Math.PI * 0.85); g.stroke(); }
    else { g.beginPath(); g.moveTo(54, 90); g.lineTo(74, 90); g.stroke(); }
  }));
}
const vestTex = (color) => canvasTex(128, 128, (g) => { g.fillStyle = color; g.fillRect(0, 0, 128, 128); g.fillStyle = '#d9dcd6'; g.fillRect(0, 70, 128, 12); g.fillRect(0, 96, 128, 10); });

const DEFAULT_LOOK = { skin: '#e8e8e2', hair: '#161616', top: '#3b4f6e', bottom: '#2c2f33', shoes: '#151515' };
function buildCharacter(c) {
  const L = { ...DEFAULT_LOOK, ...(c.look || {}) };
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  const hips = new THREE.Group(); hips.position.y = 0.86; body.add(hips);
  const legs = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(0.075 * s, 0, 0); hips.add(p);
    part(p, cyl(0.062, 0.055, 0.8), L.bottom, [0, -0.4, 0]); part(p, box(0.12, 0.08, 0.2), L.shoes, [0, -0.82, 0.04], [0, 0, 0], 's'); return p; });
  const torso = new THREE.Group(); torso.position.y = 0.86; body.add(torso);
  part(torso, cyl(0.15, 0.13, 0.62), L.top, [0, 0.3, 0]);
  if (c.vest) part(torso, cyl(0.162, 0.142, 0.52), '#ffffff', [0, 0.33, 0], [0, 0, 0], 's', { map: vestTex(c.vest === true ? '#e2711d' : c.vest) });
  if (c.scarf) part(torso, cyl(0.1, 0.14, 0.08), c.scarf, [0, 0.6, 0], [0, 0, 0], 's');
  if (c.bag) { const big = c.bag === 'carrier'; part(torso, box(big ? 0.36 : 0.3, big ? 0.78 : 0.44, big ? 0.24 : 0.17), c.bagColor || (big ? '#1d1d1d' : '#2f3e4f'), [0, big ? 0.42 : 0.33, -0.22]);
    if (big) part(torso, box(0.4, 0.04, 0.26), '#9aa0a3', [0, 0.55, -0.22], [0, 0, 0], 's'); }
  const arms = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(0.2 * s, 0.56, 0); torso.add(p);
    part(p, cyl(0.045, 0.04, 0.6), c.sleeves || L.top, [0, -0.3, 0]); part(p, sph(0.05), L.skin, [0, -0.62, 0], [0, 0, 0], 's'); p.rotation.z = 0.06 * s; return p; });
  const head = new THREE.Group(); head.position.y = 0.86 + 0.82; body.add(head);
  part(head, sph(0.17), L.skin, [0, 0, 0]);
  if (c.hat !== 'beanie' && c.hat !== 'helmet') part(head, sph(0.178, 0, Math.PI * 2, 0, Math.PI * 0.42), L.hair, [0, 0.01, -0.015], [-0.25, 0, 0], 's');
  if (c.hat === 'beanie') part(head, sph(0.182, 0, Math.PI * 2, 0, Math.PI * 0.45), c.hatColor || '#3d3d3d', [0, 0.015, 0], [-0.12, 0, 0], 's');
  if (c.hat === 'helmet') part(head, sph(0.19, 0, Math.PI * 2, 0, Math.PI * 0.5), c.hatColor || '#e9e9e9', [0, 0.02, 0], [-0.1, 0, 0], 's');
  if (c.hat === 'bucket') { part(head, cyl(0.15, 0.18, 0.12), c.hatColor || '#8b7b55', [0, 0.14, 0], [0, 0, 0], 's'); part(head, cyl(0.27, 0.27, 0.015, 20), c.hatColor || '#8b7b55', [0, 0.085, 0], [0, 0, 0], 's'); }
  if (c.hat === 'cap') { part(head, sph(0.18, 0, Math.PI * 2, 0, Math.PI * 0.45), c.hatColor || '#2a3a5a', [0, 0.02, 0], [-0.1, 0, 0], 's'); part(head, box(0.2, 0.02, 0.14), c.hatColor || '#2a3a5a', [0, 0.06, 0.16], [0.15, 0, 0], 's'); }
  if (c.headlamp) part(head, cyl(0.03, 0.03, 0.03), '#ffe9a0', [0, 0.07, 0.17], [Math.PI / 2, 0, 0], 's', { basic: {} });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.24), new THREE.MeshBasicMaterial({ map: getFace(c.face || 'neutral', false), transparent: true, depthWrite: false }));
  face.position.set(0, -0.01, 0.168); head.add(face);
  let phone = null;
  if (c.pose === 'phone') { phone = part(arms[1], box(0.05, 0.1, 0.012), '#111', [0.0, -0.66, 0.03], [0, 0, 0], 's'); }
  root.userData = { c, body, hips, legs, arms, torso, head, face, phone };
  return root;
}

// ---------------------------------------------------------------- props
const PROPS = {
  desk: (g, p = {}) => { const c = p.color || '#5b3a22'; part(g, box(1.5, 0.06, 0.75), c, [0, 0.76, 0]); for (const [x, z] of [[-.7, -.33], [.7, -.33], [-.7, .33], [.7, .33]]) part(g, box(0.06, 0.76, 0.06), c, [x, 0.38, z], 0, 's');
    part(g, box(0.3, 0.02, 0.22), '#e9e9e4', [0.2, 0.8, 0.05], 0, 's'); part(g, box(0.26, 0.05, 0.18), '#2b5d9a', [-0.35, 0.81, 0.1], 0, 's'); part(g, cyl(0.04, 0.035, 0.1), '#d8d0b8', [0.55, 0.84, -0.1], 0, 's'); },
  chair: (g, p = {}) => { const c = p.color || '#3d8a4a'; part(g, box(0.48, 0.05, 0.46), c, [0, 0.46, 0]); part(g, box(0.48, 0.5, 0.05), c, [0, 0.72, -0.22]);
    for (const [x, z] of [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]]) part(g, cyl(0.02, 0.02, 0.46, 6), c, [x, 0.23, z], 0, 's'); },
  cabinet: (g, p = {}) => { part(g, box(0.55, 1.3, 0.5), p.color || '#55595b', [0, 0.65, 0]); for (const y of [0.35, 0.75, 1.1]) part(g, box(0.18, 0.03, 0.02), '#ccc', [0, y, 0.26], 0, null); },
  shelf: (g, p = {}) => { const c = p.color || '#3c3f40'; for (const y of [0.3, 0.8, 1.3, 1.8]) part(g, box(1.2, 0.04, 0.45), c, [0, y, 0], 0, 's'); for (const x of [-0.58, 0.58]) part(g, box(0.04, 1.9, 0.45), c, [x, 0.95, 0], 0, 's');
    part(g, box(0.3, 0.3, 0.3), '#c46a2a', [-0.3, 0.47, 0]); part(g, box(0.4, 0.25, 0.3), '#8a7f63', [0.25, 0.95, 0]); part(g, cyl(0.12, 0.12, 0.6), '#d36b23', [0.3, 1.62, 0], [0, 0, Math.PI / 2]); },
  board: (g, p = {}) => { const t = canvasTex(256, 160, (x, w, h) => { x.fillStyle = p.kind === 'map' ? '#7d9b72' : '#b08a5a'; x.fillRect(0, 0, w, h);
      if (p.kind === 'map') { x.strokeStyle = '#5c7a52'; x.lineWidth = 3; for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse(130, 80, 20 + i * 12, 10 + i * 7, 0.3, 0, 7); x.stroke(); } }
      else { x.fillStyle = '#efe9d6'; for (let i = 0; i < 6; i++) x.fillRect(16 + (i % 3) * 80, 14 + Math.floor(i / 3) * 74, 60, 56); } });
    part(g, box(p.w || 1.4, p.h || 0.9, 0.04), '#ffffff', [0, p.y || 1.6, 0], 0, 'm', { map: t }); },
  clock: (g, p = {}) => { part(g, cyl(0.16, 0.16, 0.04, 20), '#f2f2ee', [0, p.y || 2.2, 0], [Math.PI / 2, 0, 0]); },
  lamp: (g, p = {}) => { part(g, box(1.1, 0.06, 0.16), '#f5f5ee', [0, p.y || 2.9, 0], 0, 's', { basic: {} }); },
  window: (g, p = {}) => { part(g, box(p.w || 1.4, p.h || 1, 0.03), p.color || '#cfe0dc', [0, p.y || 1.5, 0], 0, 'm', { basic: {} }); part(g, box(0.04, p.h || 1, 0.05), '#2b2b2b', [0, p.y || 1.5, 0.01], 0, null); },
  door: (g, p = {}) => { part(g, box(0.95, 2.1, 0.06), p.color || '#6f5034', [0, 1.05, 0]); part(g, sph(0.04), '#d8c27a', [0.35, 1.0, 0.05], 0, 's'); },
  poster: (g, p = {}) => { part(g, box(p.w || 0.5, p.h || 0.7, 0.02), p.color || '#efe9d6', [0, p.y || 1.7, 0], 0, 's'); },
  motor: (g, p = {}) => { const c = p.color || '#1f1f1f'; for (const z of [-0.55, 0.55]) part(g, new THREE.TorusGeometry(0.22, 0.07, 10, 20), '#121212', [0, 0.27, z], [0, Math.PI / 2, 0], 's');
    part(g, box(0.28, 0.32, 0.9), c, [0, 0.5, -0.05]); part(g, box(0.3, 0.1, 0.62), '#2a2a2a', [0, 0.72, -0.2]); part(g, box(0.22, 0.55, 0.12), c, [0, 0.75, 0.42], [-0.3, 0, 0]);
    part(g, cyl(0.02, 0.02, 0.55, 6), '#333', [0, 1.05, 0.5], [0, 0, Math.PI / 2], 's'); if (p.accent) part(g, box(0.3, 0.2, 0.3), p.accent, [0, 0.62, 0.15]); },
  tent: (g, p = {}) => { part(g, new THREE.ConeGeometry(1.1, 1.2, 4), p.color || '#c8562a', [0, 0.6, 0], [0, Math.PI / 4, 0]); },
  tree: (g, p = {}, r) => { const h = (p.scale || 1) * (0.8 + (r ? r() : 0.5) * 0.6); part(g, cyl(0.08 * h, 0.12 * h, 1.4 * h, 6), '#3a2b1e', [0, 0.7 * h, 0], 0, 's');
    const col = p.color || '#2e3f2a'; for (let i = 0; i < 4; i++) part(g, new THREE.ConeGeometry((1.15 - i * 0.24) * h, 1.3 * h, 7), col, [0, (1.3 + i * 0.75) * h, 0], 0, 'l'); },
  deadtree: (g, p = {}) => { const h = p.scale || 1; part(g, cyl(0.05 * h, 0.12 * h, 4 * h, 6), '#3b342c', [0, 2 * h, 0], 0, 's'); for (let i = 0; i < 4; i++) part(g, cyl(0.02 * h, 0.04 * h, 1.2 * h, 5), '#3b342c', [0, (1.8 + i * 0.6) * h, 0], [0.9 * (i % 2 ? 1 : -1), i, 0.4], 's'); },
  rock: (g, p = {}) => { part(g, new THREE.DodecahedronGeometry(0.5 * (p.scale || 1)), p.color || '#6b6a5e', [0, 0.2 * (p.scale || 1), 0], 0, 'm', { flatShading: true }); },
  bench: (g, p = {}) => { const c = p.color || '#6e4a2c'; part(g, box(1.6, 0.06, 0.4), c, [0, 0.45, 0]); for (const x of [-0.7, 0.7]) part(g, box(0.06, 0.45, 0.36), c, [x, 0.22, 0], 0, 's'); },
  flag: (g, p = {}) => { part(g, cyl(0.03, 0.03, 5, 6), '#cfcfcf', [0, 2.5, 0], 0, 's'); part(g, box(0.9, 0.3, 0.01), '#c9302c', [0.45, 4.8, 0], 0, 's'); part(g, box(0.9, 0.3, 0.01), '#f2f2f2', [0.45, 4.5, 0], 0, 's'); },
  sign: (g, p = {}) => { const t = canvasTex(512, 160, (x, w, h) => { x.fillStyle = p.color || '#1f5130'; x.fillRect(0, 0, w, h); x.fillStyle = '#f1e9c6'; x.font = 'bold 54px Arial'; x.textAlign = 'center'; x.fillText(p.text || 'POS', w / 2, 72); x.font = '30px Arial'; x.fillText(p.sub || '', w / 2, 122); });
    for (const x of [-0.8, 0.8]) part(g, cyl(0.04, 0.04, 1.6, 6), '#4a3a2a', [x, 0.8, 0], 0, 's'); part(g, box(2, 0.62, 0.06), '#ffffff', [0, 1.5, 0], 0, 'm', { map: t }); },
  shelter: (g, p = {}) => { for (const [x, z] of [[-1.8, -1.2], [1.8, -1.2], [-1.8, 1.2], [1.8, 1.2]]) part(g, cyl(0.05, 0.05, 2.5, 6), '#5a4a3a', [x, 1.25, z], 0, 's'); part(g, box(4.2, 0.08, 3), p.color || '#3f4a3c', [0, 2.6, 0], [0.12, 0, 0]); },
  house: (g, p = {}) => { part(g, box(4, 2.6, 3.5), p.color || '#cbbf9f', [0, 1.3, 0]); part(g, new THREE.ConeGeometry(3.2, 1.4, 4), p.roof || '#7a3b2a', [0, 3.3, 0], [0, Math.PI / 4, 0]); part(g, box(0.9, 1.8, 0.05), '#4f3a28', [0, 0.9, 1.76], 0, 's'); },
  fence: (g, p = {}) => { const n = p.n || 6; for (let i = 0; i < n; i++) part(g, box(0.08, 0.9, 0.08), '#5c4632', [i * 0.8, 0.45, 0], 0, 's'); part(g, box(n * 0.8, 0.06, 0.05), '#5c4632', [(n - 1) * 0.4, 0.7, 0], 0, 's'); },
  bag: (g, p = {}) => { part(g, box(0.36, 0.5, 0.22), p.color || '#1d1d1d', [0, 0.25, 0], [0.4, 0, 0]); },
  bodybag: (g, p = {}) => { part(g, new THREE.CapsuleGeometry(0.22, 1.2, 4, 10), p.color || '#d0661f', [0, 0.22, 0], [0, 0, Math.PI / 2]); },
  stick: (g, p = {}) => { part(g, cyl(0.015, 0.015, 1.2, 6), '#9a9a9a', [0, 0.03, 0], [0, 0, Math.PI / 2], 's'); },
  laptop: (g, p = {}) => { part(g, box(0.36, 0.02, 0.25), '#2b2b2b', [0, 0.01, 0], 0, 's'); part(g, box(0.36, 0.24, 0.015), '#2b2b2b', [0, 0.13, -0.12], [-0.2, 0, 0], 's'); },
  table: (g, p = {}) => { const c = p.color || '#6b4a2e'; part(g, cyl(0.6, 0.6, 0.05, 20), c, [0, 0.74, 0]); part(g, cyl(0.05, 0.08, 0.72, 8), c, [0, 0.37, 0], 0, 's'); },
  cup: (g, p = {}) => { part(g, cyl(0.05, 0.04, 0.1, 10), p.color || '#efe9d6', [0, (p.y || 0.77) + 0.05, 0], 0, 's'); },
  plant: (g, p = {}) => { part(g, cyl(0.16, 0.12, 0.3, 10), p.color || '#8a4a2a', [0, 0.15, 0], 0, 's'); for (let i = 0; i < 5; i++) part(g, sph(0.16), '#3f6b3a', [Math.cos(i * 1.3) * 0.12, 0.45 + (i % 2) * 0.12, Math.sin(i * 1.3) * 0.12], 0, 's'); },
  bed: (g, p = {}) => { part(g, box(1.1, 0.4, 2.0), p.color || '#5b4632', [0, 0.2, 0]); part(g, box(1.05, 0.15, 1.95), '#e9e6dc', [0, 0.47, 0], 0, 's'); part(g, box(0.6, 0.12, 0.35), '#ffffff', [0, 0.6, -0.75], 0, 's'); },
  tv: (g, p = {}) => { part(g, box(1.2, 0.7, 0.06), '#151515', [0, p.y || 1.4, 0], 0, 's'); part(g, box(1.1, 0.6, 0.01), p.screen || '#3a5560', [0, p.y || 1.4, 0.035], 0, null, { basic: {} }); },
  sofa: (g, p = {}) => { const c = p.color || '#6a4f6e'; part(g, box(1.9, 0.42, 0.85), c, [0, 0.21, 0]); part(g, box(1.9, 0.5, 0.2), c, [0, 0.62, -0.33]); for (const x of [-0.92, 0.92]) part(g, box(0.18, 0.62, 0.85), c, [x, 0.31, 0]); },
  car: (g, p = {}) => { const c = p.color || '#7d2a2a'; part(g, box(1.7, 0.6, 3.8), c, [0, 0.6, 0]); part(g, box(1.5, 0.5, 2), c, [0, 1.15, -0.2]); part(g, box(1.52, 0.38, 1.9), '#9fb3b8', [0, 1.16, -0.2], 0, null, { basic: {} });
    for (const [x, z] of [[-0.85, 1.2], [0.85, 1.2], [-0.85, -1.2], [0.85, -1.2]]) part(g, cyl(0.33, 0.33, 0.22, 16), '#121212', [x, 0.33, z], [0, 0, Math.PI / 2], 's'); },
  streetlamp: (g, p = {}) => { part(g, cyl(0.05, 0.07, 4, 8), '#3a3d3f', [0, 2, 0], 0, 's'); part(g, box(0.6, 0.1, 0.25), '#3a3d3f', [0.25, 4, 0], 0, 's'); part(g, box(0.4, 0.04, 0.18), '#fff3c4', [0.3, 3.94, 0], 0, null, { basic: {} }); },
  building: (g, p = {}) => { const h = p.h || 8, w = p.w || 6; const t = canvasTex(128, 256, (x, W, H) => { x.fillStyle = p.color || '#b7b0a0'; x.fillRect(0, 0, W, H); x.fillStyle = p.windows || '#5d6b70'; for (let r = 0; r < 8; r++) for (let c = 0; c < 3; c++) x.fillRect(14 + c * 40, 14 + r * 30, 22, 16); });
    part(g, box(w, h, 5), '#ffffff', [0, h / 2, 0], 0, 'l', { map: t }); },
  whiteboard: (g, p = {}) => { const t = canvasTex(512, 256, (x, W, H) => { x.fillStyle = '#f4f4f0'; x.fillRect(0, 0, W, H); x.fillStyle = p.ink || '#1e3a8a'; x.font = 'bold 44px Arial'; x.textAlign = 'center'; x.fillText(p.text || '', W / 2, H / 2 - 10); x.font = '30px Arial'; x.fillText(p.sub || '', W / 2, H / 2 + 40); });
    part(g, box(p.w || 2.2, p.h || 1.1, 0.04), '#ffffff', [0, p.y || 1.6, 0], 0, 'm', { map: t }); },
  box: (g, p = {}) => { part(g, box(p.w || 0.5, p.h || 0.5, p.d || 0.5), p.color || '#9b7b55', [0, (p.h || 0.5) / 2, 0]); },
};

// ---------------------------------------------------------------- environments
const TIMES = {
  day:   { skyTop: '#a9b4b0', skyBot: '#d3d8d0', fog: '#bfc6bf', amb: 0.95, sun: 0.75, sunCol: '#fff8e8' },
  fog:   { skyTop: '#9aa39e', skyBot: '#b9c0ba', fog: '#aab2ac', amb: 1.0, sun: 0.4, sunCol: '#eef2ee' },
  dusk:  { skyTop: '#4a3550', skyBot: '#c06a46', fog: '#9b6650', amb: 0.8, sun: 0.7, sunCol: '#ffc49a' },
  night: { skyTop: '#070b10', skyBot: '#18222a', fog: '#10181d', amb: 0.4, sun: 0.12, sunCol: '#8aa0c0' },
};
const GROUNDS = { sand: '#cdb98a', park: '#6f8a4f', grass: '#6c7350', dry: '#b0924a', dirt: '#77705f', ash: '#8a877d', night: '#1a2019', road: '#4b4d4c', tile: '#d9d3bf' };

function skyDome(t) {
  const geo = new THREE.SphereGeometry(400, 24, 12); const top = new THREE.Color(t.skyTop), bot = new THREE.Color(t.skyBot); const cols = [];
  const pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) { const k = clamp(pos.getY(i) / 400 * 1.6 + 0.1, 0, 1); const c = bot.clone().lerp(top, k); cols.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false }));
}
function floorTex(kind) {
  if (kind === 'tile') return canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#ddd7c3'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a9a28d'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } });
  if (kind === 'wood') return canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#8a6a48'; g.fillRect(0, 0, w, h); g.strokeStyle = '#5f4630'; g.lineWidth = 3; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); } });
  return null;
}
function wallTex(base, trim) {
  return canvasTex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 2; for (let y = 0; y < h; y += 22) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    if (trim) { g.fillStyle = trim; g.fillRect(0, h * 0.62, w, 10); g.fillRect(0, h - 14, w, 14); } });
}

function buildSet(scene, s, R) {
  const set = s.set || 'forest'; const time = TIMES[s.time || (set === 'office' ? 'day' : 'fog')] || TIMES.day;
  const fogAmt = s.fog ?? (set === 'office' ? 0 : 0.55);
  const amb = new THREE.HemisphereLight(0xffffff, 0x666655, time.amb); scene.add(amb);
  const sun = new THREE.DirectionalLight(time.sunCol, time.sun); sun.position.set(4, 10, 6); scene.add(sun);
  const ctx = { lights: [] };
  if (set === 'office' || set === 'room') {
    const Wd = s.room?.w || 8, D = s.room?.d || 6, H = s.room?.h || 3.1;
    const wall = s.room?.wall || '#e4dcc4', trim = s.room?.trim || '#2f5a3a';
    scene.background = new THREE.Color('#d4cfbd');
    const ft = floorTex(s.room?.floor || 'tile'); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(Wd / 1.6, D / 1.6);
    part(scene, box(Wd, 0.05, D), '#ffffff', [0, -0.025, 0], 0, null, { map: ft });
    const wt = wallTex(wall, trim); wt.wrapS = THREE.RepeatWrapping; wt.repeat.set(3, 1);
    part(scene, box(Wd, H, 0.1), '#ffffff', [0, H / 2, -D / 2], 0, null, { map: wt });
    part(scene, box(0.1, H, D), '#ffffff', [-Wd / 2, H / 2, 0], 0, null, { map: wt });
    part(scene, box(0.1, H, D), '#ffffff', [Wd / 2, H / 2, 0], 0, null, { map: wt });
    part(scene, box(Wd, 0.06, D), s.room?.ceiling || '#cfcbbd', [0, H, 0], 0, null);
    for (let x = -Wd / 2 + 1; x < Wd / 2; x += 2) part(scene, box(0.12, 0.14, D), '#3a3a36', [x, H - 0.07, 0], 0, null);
    part(scene, box(Wd, 0.14, 0.12), '#3a3a36', [0, H - 0.07, 0], 0, null);
    if (s.room?.window !== false) PROPS.window(addGroup(scene, [Wd / 2 - 0.06, 0, -0.5], [0, -Math.PI / 2, 0]), { w: 1.6, h: 1.1 });
    if (s.room?.lamps !== false) for (const z of [-1.2, 1.2]) PROPS.lamp(addGroup(scene, [0, 0, z]), { y: H - 0.12 });
    const fill = new THREE.PointLight(0xfff4dd, 0.6, 20); fill.position.set(0, H - 0.4, 1); scene.add(fill);
  } else {
    const gcol = GROUNDS[s.ground || (s.time === 'night' ? 'night' : set === 'savanna' ? 'dry' : set === 'summit' ? 'ash' : set === 'beach' ? 'sand' : set === 'city' ? 'dirt' : set === 'park' ? 'park' : 'grass')] || s.ground;
    scene.add(skyDome(time));
    part(scene, new THREE.CircleGeometry(300, 32), gcol, [0, 0, 0], [-Math.PI / 2, 0, 0], null);
    if (fogAmt > 0) scene.fog = new THREE.Fog(time.fog, lerp(60, 4, fogAmt), lerp(260, 38, fogAmt));
    const mtn = s.mountain ?? !['village', 'city', 'park', 'beach'].includes(set);
    if (mtn) { part(scene, new THREE.ConeGeometry(70, 46, 9), s.mountainColor || '#596452', [-10, 23, -150], 0, null, { flatShading: true });
      part(scene, new THREE.ConeGeometry(52, 30, 8), '#4c5747', [60, 15, -130], 0, null, { flatShading: true }); }
    const density = s.trees ?? ({ forest: 70, mountain: 30, savanna: 18, summit: 0, basecamp: 22, village: 10, trail: 55, road: 25, city: 0, park: 14, beach: 0 }[set] ?? 30);
    for (let i = 0; i < density; i++) { const a = R() * Math.PI * 2, d = 7 + R() * 60; const x = Math.cos(a) * d, z = -Math.abs(Math.sin(a) * d) - 2;
      if (Math.abs(x) < 3 && z > -9) continue; PROPS[s.deadTrees && R() < 0.4 ? 'deadtree' : 'tree'](addGroup(scene, [x, 0, z]), { scale: 1.6 + R() * 1.6, color: s.treeColor }, R); }
    if (set === 'summit' || set === 'mountain') for (let i = 0; i < 14; i++) PROPS.rock(addGroup(scene, [(R() - 0.5) * 30, 0, -R() * 30 - 2]), { scale: 0.4 + R() * 1.4 });
    if (set === 'basecamp') { PROPS.shelter(addGroup(scene, [-3, 0, -4])); PROPS.sign(addGroup(scene, [3.5, 0, -5]), { text: s.signText || 'POS PENDAKIAN', sub: s.signSub || '' }); }
    if (set === 'village') for (let i = 0; i < 5; i++) PROPS.house(addGroup(scene, [-14 + i * 7, 0, -12 - R() * 6], [0, (R() - 0.5) * 0.6, 0]), { color: ['#cbbf9f', '#b9c4b0', '#d2b9a0'][i % 3] });
    if (set === 'road' || set === 'city') part(scene, box(set === 'city' ? 7 : 4, 0.02, 200), '#4b4d4c', [0, 0.01, -60], 0, null);
    if (set === 'city') { part(scene, box(2, 0.12, 200), '#9c9a92', [-4.5, 0.06, -60], 0, null); part(scene, box(2, 0.12, 200), '#9c9a92', [4.5, 0.06, -60], 0, null);
      for (let i = 0; i < 14; i++) for (const side of [-1, 1]) PROPS.building(addGroup(scene, [side * (9 + R() * 2), 0, 6 - i * 9]), { h: 6 + R() * 14, w: 6 + R() * 2, color: ['#b7b0a0', '#a7b2ad', '#c2b39a', '#9da3a8'][Math.floor(R() * 4)] });
      for (let i = 0; i < 8; i++) PROPS.streetlamp(addGroup(scene, [-3.8, 0, 2 - i * 12])); }
    if (set === 'beach') { part(scene, new THREE.CircleGeometry(300, 32, Math.PI, Math.PI), '#4f7f8f', [0, 0.02, -14], [-Math.PI / 2, 0, 0], null); }
  }
  return ctx;
}
function addGroup(parent, pos = [0, 0, 0], rot = [0, 0, 0]) { const g = new THREE.Group(); g.position.set(...pos); g.rotation.set(...rot); parent.add(g); return g; }

// ---------------------------------------------------------------- world state
let W = 720, H = 1280, story, renderer, cam, built = -1, world = null;
const $ = id => document.getElementById(id);

window.setup = (s) => {
  story = s; W = s.width || 720; H = s.height || 1280;
  const st = $('stage'); st.style.setProperty('--w', W + 'px'); st.style.setProperty('--h', H + 'px'); st.style.setProperty('--u', (W / 720) + 'px');
  st.style.setProperty('--brand', s.brand?.color || '#a3161b'); st.style.setProperty('--brand2', s.brand?.color2 || '#e0453a');
  renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const b = s.brand || {};
  $('brand').style.display = b.name === '' || b.show === false ? 'none' : 'flex';
  $('brand').querySelector('.name').textContent = b.name ?? 'Channel Kamu';
  $('brand').querySelector('.logo span').textContent = b.initials ?? (b.name || 'CK').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  $('handle').textContent = b.handle ?? '';
  return true;
};

function buildScene(i) {
  const s = story.scenes[i]; const scene = new THREE.Scene(); const R = rng((s.seed ?? i * 7919) + 13);
  buildSet(scene, s, R);
  for (const p of s.props || []) { const fn = PROPS[p.type]; if (!fn) continue; fn(addGroup(scene, p.pos || [0, 0, 0], [0, (p.rot || 0) * Math.PI / 180, 0]), p, R); }
  const chars = (s.characters || []).map(c => { const m = buildCharacter(c); m.position.set(...(c.pos || [0, 0, 0])); m.rotation.y = (c.rot || 0) * Math.PI / 180; scene.add(m);
    if (c.flashlight || (s.time === 'night' && c.headlamp)) { const sp = new THREE.SpotLight(0xfff1c8, 14, 30, 0.42, 0.5, 1.0); sp.position.set(0, 1.6, 0.2); const tg = new THREE.Object3D(); tg.position.set(0, 0.2, 8); m.add(sp); m.add(tg); sp.target = tg;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(2.6, 9, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0.11, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      cone.position.set(0, 1.4, 4.6); cone.rotation.x = -Math.PI / 2 + 0.12; m.add(cone); }
    return m; });
  const cm = s.camera || {}; cam = new THREE.PerspectiveCamera(cm.fov || 60, W / H, 0.05, 900);
  return { scene, chars, s };
}

// ---------------------------------------------------------------- animation
function animateChar(m, s, t, dur) {
  const u = m.userData, c = u.c; const k = clamp(t / dur, 0, 1);
  // movement
  let walking = false;
  if (c.walkTo) { const w0 = c.walkStart ?? 0, w1 = c.walkEnd ?? dur; const kk = clamp((t - w0) / Math.max(0.01, w1 - w0), 0, 1); walking = kk > 0 && kk < 1;
    const a = v3(c.pos), b = v3(c.walkTo); m.position.copy(a.lerp(b, kk)); const dir = v3(c.walkTo).sub(v3(c.pos)); if (dir.lengthSq() > 0.001 && walking) m.rotation.y = Math.atan2(dir.x, dir.z); }
  const pose = walking ? 'walk' : (c.pose || 'stand');
  const ph = t * (c.speed || 7) + (c.phase || 0);
  // reset
  u.body.position.y = 0; u.body.rotation.set(0, 0, 0); u.torso.rotation.set(0, 0, 0); u.head.rotation.set(0, 0, 0);
  u.legs.forEach(l => l.rotation.set(0, 0, 0)); u.arms.forEach((a, i) => a.rotation.set(0, 0, i ? -0.06 : 0.06));
  const breathe = Math.sin(t * 2.2 + (c.phase || 0)) * 0.012;
  u.torso.scale.y = 1 + breathe;
  if (pose === 'walk') { const sw = Math.sin(ph); u.legs[0].rotation.x = sw * 0.55; u.legs[1].rotation.x = -sw * 0.55; u.arms[0].rotation.x = -sw * 0.45; u.arms[1].rotation.x = sw * 0.45; u.body.position.y = Math.abs(Math.cos(ph)) * 0.035; }
  if (pose === 'phone') { u.arms[1].rotation.set(-2.5, 0, -0.55); u.head.rotation.z = -0.08; }
  if (pose === 'point') { u.arms[1].rotation.set(-1.45, 0, -0.1); }
  if (pose === 'wave') { u.arms[1].rotation.set(0, 0, -2.6 + Math.sin(t * 9) * 0.35); }
  if (pose === 'handshake') { u.arms[1].rotation.set(-1.2 + Math.sin(t * 10) * 0.08, 0, 0.1); }
  if (pose === 'write') { u.arms[1].rotation.set(-0.9 + Math.sin(t * 14) * 0.05, 0, 0.25); u.torso.rotation.x = 0.25; u.head.rotation.x = 0.25; }
  if (pose === 'sit') { u.body.position.y = -0.38; u.legs.forEach(l => (l.rotation.x = -1.5)); u.arms.forEach(a => (a.rotation.x = -0.6)); }
  if (pose === 'crouch') { u.body.position.y = -0.36; u.legs.forEach(l => (l.rotation.x = -1.2)); u.torso.rotation.x = 0.45; u.head.rotation.x = 0.3; u.arms.forEach(a => (a.rotation.x = -0.9)); }
  if (pose === 'lookdown') { u.head.rotation.x = 0.45; u.torso.rotation.x = 0.08; }
  if (pose === 'think') { u.arms[1].rotation.set(-2.3, 0, 0.6); u.head.rotation.x = 0.1; }
  if (pose === 'carry') { u.arms.forEach(a => (a.rotation.x = -1.1)); }
  if (pose === 'lie') { u.body.rotation.x = -Math.PI / 2; u.body.position.y = 0.18; }
  if (c.lookAt) { const tgt = v3(c.lookAt); const d = tgt.sub(m.position); u.head.rotation.y = clamp(Math.atan2(d.x, d.z) - m.rotation.y, -0.9, 0.9); }
  // talking mouth
  const talking = (s.bubbles || []).some(b => b.who === c.id && t >= (b.at || 0) && t <= (b.at || 0) + (b.dur || 2.5));
  const open = talking && Math.floor(t * 9 + (c.phase || 0)) % 2 === 0;
  u.face.material.map = getFace(c.face || 'neutral', open);
  return talking;
}

function project(obj, yOff) {
  const p = new THREE.Vector3(); obj.getWorldPosition(p); p.y += yOff; p.project(cam);
  return { x: (p.x * 0.5 + 0.5) * W, y: (-p.y * 0.5 + 0.5) * H, vis: p.z < 1 && p.z > -1 };
}

// ---------------------------------------------------------------- inserts (2D close-ups)
function insertHTML(ins, t, dur) {
  const at = (x) => t >= (x || 0);
  if (ins.type === 'chat') {
    const msgs = (ins.messages || []).filter(m => at(m.at)).map(m => m.day ? `<div class="daystamp">${esc(m.day)}</div>` :
      `<div class="msg ${m.me ? 'me' : ''}">${m.from ? `<div class="who">${esc(m.from)}</div>` : ''}${m.photo ? '<div class="pic"></div>' : ''}${esc(m.text)}<div class="time">${esc(m.time || '')}</div></div>`).join('');
    const tilt = Math.sin(t * 0.8) * 0.6;
    return `<div class="ins-chat"><div class="phone" style="transform:translate(-50%,-50%) rotate(${-4 + tilt}deg) scale(${1 + t * 0.004})"><div class="screen"><div class="chathead"><div class="av"></div><div><b>${esc(ins.title || 'Grup Warga')}</b><small>${esc(ins.subtitle || '128 anggota')}</small></div></div><div class="msgs">${msgs}</div></div></div></div>`;
  }
  if (ins.type === 'calendar') {
    const days = ['SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB', 'MIN']; const start = ins.startWeekday ?? 0; const n = ins.days || 30;
    const marks = ins.marks || []; let cells = ''; let d = 1 - start;
    for (let r = 0; r < 6 && d <= n; r++) { cells += '<tr>'; for (let c = 0; c < 7; c++, d++) { if (d < 1 || d > n) { cells += '<td></td>'; continue; }
      const mk = marks.find(m => m.day === d); let svg = '';
      if (mk && mk.mark && at(mk.at)) { const k = clamp((t - (mk.at || 0)) / 0.45, 0, 1);
        svg = mk.mark === 'circle' ? `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="none" stroke="#c9302c" stroke-width="7" stroke-dasharray="277" stroke-dashoffset="${277 * (1 - k)}"/></svg>`
          : `<svg viewBox="0 0 100 100"><path d="M10 10 L90 90" stroke="#151515" stroke-width="9" stroke-linecap="round" stroke-dasharray="114" stroke-dashoffset="${114 * (1 - clamp(k * 2, 0, 1))}"/><path d="M90 10 L10 90" stroke="#151515" stroke-width="9" stroke-linecap="round" stroke-dasharray="114" stroke-dashoffset="${114 * (1 - clamp(k * 2 - 1, 0, 1))}"/></svg>`; }
      cells += `<td>${d}${mk?.note ? `<small>${esc(mk.note)}</small>` : ''}${svg}</td>`; } cells += '</tr>'; }
    return `<div class="ins-wall"><div class="cal" style="transform:rotate(1.5deg) scale(${1 + t * 0.006})"><div class="hd">${esc(ins.title || 'NOVEMBER')}</div><table><tr>${days.map(x => `<th>${x}</th>`).join('')}</tr>${cells}</table></div></div>`;
  }
  if (ins.type === 'document') {
    const cols = ins.columns || []; const rows = (ins.rows || []).filter((r, i) => at(ins.rowTimes?.[i] ?? 0));
    return `<div class="ins-doc"><div class="paper" style="transform:rotate(-1.5deg) scale(${1 + t * 0.006})"><h2>${esc(ins.title || 'BUKU CATATAN')}<small>${esc(ins.subtitle || '')}</small></h2><table><tr>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr>${rows.map((r, i) => `<tr class="${ins.highlight === i ? 'hl' : ''}">${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div></div>`;
  }
  if (ins.type === 'map') {
    const k = clamp(t / (ins.drawTime || dur * 0.8), 0, 1); const path = ins.path || 'M360 1180 C 330 1000, 420 900, 380 760 S 300 560, 370 420';
    const ringCols = ['#8b7b62', '#9a8a6a', '#a39470', '#7f9a6f', '#6f8f62', '#64855a', '#5c7d52', '#56754d', '#506d48'];
    let rings = ''; for (let i = 8; i >= 0; i--) rings += `<ellipse cx="370" cy="420" rx="${80 + i * 70}" ry="${60 + i * 95}" fill="${ringCols[i]}" stroke="rgba(40,50,35,.35)" stroke-width="3"/>`;
    const pins = (ins.pins || []).map(p => `<g transform="translate(${p.x},${p.y})"><circle r="12" fill="#f2c230" stroke="#151515" stroke-width="4"/><rect x="22" y="-26" rx="6" width="${(p.label || '').length * 16 + 24}" height="44" fill="#151515" opacity=".85"/><text x="34" y="9" fill="#fff" font-family="Arial, sans-serif" font-weight="800" font-size="26">${esc(p.label)}</text></g>`).join('');
    return `<div class="ins-map"><svg viewBox="0 0 720 1280" style="transform:scale(${1.05 + t * 0.01})">${rings}<path d="${path}" fill="none" stroke="#f2d23a" stroke-width="10" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${1 - k}"/>${pins}</svg></div>`;
  }
  if (ins.type === 'title') {
    return `<div class="ins-title" style="background:${ins.bg || 'radial-gradient(circle,#b4161b,#4a0606)'}"><div style="color:#fff;opacity:${clamp(t / 0.6, 0, 1)}"><div style="font:800 calc(var(--u)*64) Arial,sans-serif;letter-spacing:-1px">${esc(ins.title)}</div><div style="font:600 calc(var(--u)*26) Arial,sans-serif;margin-top:16px;opacity:.85">${esc(ins.subtitle || '')}</div></div></div>`;
  }
  return '';
}

// ---------------------------------------------------------------- per-frame entry point
window.renderFrame = (i, t) => {
  const s = story.scenes[i]; const dur = s.duration;
  const fade = $('fade'); const tr = s.transition || 'cut'; const fi = s.fadeIn ?? (tr === 'fade' ? 0.5 : 0), fo = s.fadeOut ?? 0;
  fade.style.opacity = Math.max(fi ? 1 - clamp(t / fi, 0, 1) : 0, fo ? clamp((t - (dur - fo)) / fo, 0, 1) : 0);
  const ov = $('overlay'); let html = '';
  const insEl = $('insert');
  if (s.insert) { insEl.style.display = 'block'; insEl.innerHTML = insertHTML(s.insert, t, dur); $('gl').style.visibility = 'hidden'; }
  else {
    insEl.style.display = 'none'; $('gl').style.visibility = 'visible';
    if (built !== i) { world?.scene.traverse(o => o.geometry?.dispose()); world = buildScene(i); built = i; }
    const k = ease(clamp(t / dur, 0, 1)); const cm = s.camera || {};
    const p0 = v3(cm.pos, [0, 1.6, 5.5]), p1 = cm.toPos ? v3(cm.toPos) : p0.clone().lerp(v3(cm.target, [0, 1.2, 0]), cm.push ?? 0.06);
    const t0 = v3(cm.target, [0, 1.2, 0]), t1 = cm.toTarget ? v3(cm.toTarget) : t0;
    cam.position.copy(p0.lerp(p1, k)); cam.lookAt(t0.lerp(t1, k));
    if (cm.shake) { cam.position.x += Math.sin(t * 13) * 0.01 * cm.shake; cam.position.y += Math.sin(t * 17) * 0.008 * cm.shake; }
    cam.updateMatrixWorld();
    for (const m of world.chars) animateChar(m, s, t, dur);
    renderer.render(world.scene, cam);
    // role tags + speech bubbles anchored to heads
    for (const m of world.chars) { const c = m.userData.c; const hp = project(m.userData.head, 0.34); if (!hp.vis) continue;
      if (c.label && (c.labelAt ?? 0) <= t) { const tx = clamp(hp.x, W * 0.17, W * 0.83); html += `<div class="tag" style="left:${tx}px;top:${hp.y}px;background:${tagColor(c.labelColor)}">${esc(c.label)}</div>`; } }
    for (const b of s.bubbles || []) { const at0 = b.at || 0, d = b.dur || 2.5; if (t < at0 || t > at0 + d) continue;
      const ch = world.chars.find(x => x.userData.c.id === b.who); let x = W * 0.5, y = H * 0.3; if (ch) { const hp = project(ch.userData.head, 0.45); x = hp.x; y = hp.y; }
      const pop = easeOutBack(clamp((t - at0) / 0.22, 0, 1)); const out = clamp((at0 + d - t) / 0.15, 0, 1); const left = b.side === 'left' || (b.side !== 'right' && x > W * 0.62);
      const u = W / 720, mw = 330 * u, m = 14 * u; const bx = left ? `right:${clamp(W - x + 26 * u, m, W - m - mw)}px` : `left:${clamp(x + 26 * u, m, W - m - mw)}px`;
      y = clamp(y, H * 0.2, H * 0.9);
      html += `<div class="bubble ${left ? 'left' : ''}" style="${bx};bottom:${H - y + 6 * u}px;transform:scale(${pop * out})">${esc(b.text)}</div>`; }
  }
  if (s.caption) { const c = s.caption; const a0 = c.at || 0, d = c.dur || dur - a0; if (t >= a0 && t <= a0 + d) { const o = Math.min(clamp((t - a0) / 0.4, 0, 1), clamp((a0 + d - t) / 0.4, 0, 1));
    html += `<div class="caption" style="${c.pos === 'bottom' ? 'bottom:16%' : 'top:' + (c.top || 22) + '%'};opacity:${o}"><div class="t">${esc(c.title)}</div>${c.sub ? `<div class="s">${esc(c.sub)}</div>` : ''}</div>`; } }
  ov.innerHTML = html;
  return true;
};
window.__ready = true;
