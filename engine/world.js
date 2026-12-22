// Inked 3D world: flat colours, painted textures, screen-space ink lines, soft contact shadows, fog, grade.
import * as THREE from 'three';
import { clamp, lerp, hash, rng } from './util.js';
export { THREE };

// ------------------------------------------------------------------ geometry builder: many parts -> one mesh
const col = new THREE.Color();
let pidN = 1;
export class Kit {
  constructor() { this.g = []; this.m = new THREE.Matrix4(); }
  add(geo, color, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], same) {
    geo = geo.index ? geo.toNonIndexed() : geo; const e = new THREE.Euler(...rot); this.m.compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(e), new THREE.Vector3(...scale)); geo.applyMatrix4(this.m);
    const n = geo.attributes.position.count, c = new Float32Array(n * 3), p = new Float32Array(n), id = same ? this.last : (pidN = (pidN * 1.618 + 0.37) % 97) / 97; this.last = id; col.set(color); for (let i = 0; i < n; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; p[i] = id; }
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); geo.setAttribute('pid', new THREE.BufferAttribute(p, 1)); geo.deleteAttribute('uv'); this.g.push(geo); return this;
  }
  box(w, h, d, c, p, r, same) { return this.add(new THREE.BoxGeometry(w, h, d), c, p, r, undefined, same); }
  cyl(a, b, h, c, p, r, s = 14, same) { return this.add(new THREE.CylinderGeometry(a, b, h, s), c, p, r, undefined, same); }
  ball(r, c, p, sc, d = 12) { return this.add(new THREE.SphereGeometry(r, d, Math.max(6, d - 3)), c, p, undefined, sc); }
  cone(r, h, c, p, rot, s = 8) { return this.add(new THREE.ConeGeometry(r, h, s), c, p, rot); }
  torus(R, r, c, p, rot, s = 20) { return this.add(new THREE.TorusGeometry(R, r, 8, s), c, p, rot); }
  lump(r, c, p, sc, seed = 1, flat) { const g = new THREE.IcosahedronGeometry(r, flat ? 1 : 2); const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const X = a.getX(i) / r, Y = a.getY(i) / r, Z = a.getZ(i) / r; const k = flat ? 0.86 + 0.28 * hash(seed + X.toFixed(2) + Y.toFixed(2) + Z.toFixed(2)) : 1 + 0.07 * Math.sin(X * 4.3 + seed * 1.7) * Math.cos(Z * 3.9 + seed) + 0.05 * Math.sin(Y * 6.1 + X * 3 + seed * 2.3); a.setXYZ(i, a.getX(i) * k, a.getY(i) * k, a.getZ(i) * k); } if (flat) g.computeVertexNormals(); else { const n = g.attributes.normal; for (let i = 0; i < a.count; i++) { const l = Math.hypot(a.getX(i), a.getY(i), a.getZ(i)) || 1; n.setXYZ(i, a.getX(i) / l, a.getY(i) / l, a.getZ(i) / l); } } return this.add(g, c, p, undefined, sc); }
  tube(pts, r, c, s = 6) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q))), pts.length * 6, r, s), c); }
  shape(pts, depth, c, p, r) { const s = new THREE.Shape(pts.map(q => new THREE.Vector2(...q))); return this.add(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }), c, p, r); }
  geo() { let n = 0; for (const g of this.g) n += g.attributes.position.count; const o = new THREE.BufferGeometry(); for (const [k, w] of [['position', 3], ['normal', 3], ['color', 3], ['pid', 1]]) { const a = new Float32Array(n * w); let i = 0; for (const g of this.g) { a.set(g.attributes[k].array, i); i += g.attributes[k].array.length; } o.setAttribute(k, new THREE.BufferAttribute(a, w)); } return o; }
  mesh(opt) { const m = new THREE.Mesh(this.geo(), kitMat(opt)); m.castShadow = m.receiveShadow = true; return tagId(m); }
}
let kmat = {};
const kitMat = (o = {}) => { const k = JSON.stringify(o); return (kmat[k] ??= new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, ...o })); };
// every mesh gets its own id for the ink pass
let idN = 0;
export function tagId(m, v) { const id = v ?? (idN = (idN + 0.6180339) % 1); m.userData.ink = id; m.onBeforeRender = (r, s, c, g, mat) => { if (mat.uniforms?.uId) { mat.uniforms.uId.value = id; mat.uniformsNeedUpdate = true; } }; return m; }
export function fx(m) { m.traverse(o => o.layers.set(1)); return m; } // layer 1: coloured only, never inked

export function canvasTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; }
export function plane(w, h, map, pos, rot, o = {}) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, ...o })); m.position.set(...pos); m.rotation.set(...(rot || [0, 0, 0])); m.receiveShadow = true; return tagId(m); }
export function glowSprite(color, size, op = 0.8) { const t = (glowSprite.t ??= canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); })); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.scale.set(size, size, 1); s.layers.set(1); return s; }

// ------------------------------------------------------------------ painted surfaces
const speck = (g, w, h, n, c, r0, r1, R) => { for (let i = 0; i < n; i++) { g.beginPath(); g.ellipse(R() * w, R() * h, lerp(r0, r1, R()), lerp(r0, r1, R()) * 0.55, R() * 3, 0, 7); g.fillStyle = c; g.fill(); } };
const crack = (g, w, h, R, c = 'rgba(30,28,20,.55)') => { let x = R() * w, y = R() * h, a = R() * 6.3; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 5; i++) { a += (R() - 0.5) * 1.4; x += Math.cos(a) * w * 0.07; y += Math.sin(a) * h * 0.07; g.lineTo(x, y); } g.strokeStyle = c; g.lineWidth = 1.6; g.stroke(); };
export const PAINT = {
  concrete: (c = '#aaa48f') => (g, w, h, R = rng(3)) => { g.fillStyle = c; g.fillRect(0, 0, w, h); speck(g, w, h, 26, 'rgba(60,55,40,.07)', 20, 90, R); speck(g, w, h, 20, 'rgba(255,250,225,.06)', 20, 80, R); speck(g, w, h, 40, 'rgba(50,46,34,.28)', 1, 4, R); for (let i = 0; i < 4; i++) crack(g, w, h, R); },
  tile: (c = '#d8d0b8', l = '#a39b84') => (g, w, h, R = rng(5)) => { const n = 4; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = c; g.fillRect(i * w / n, j * h / n, w / n, h / n); g.fillStyle = `rgba(${R() < 0.5 ? '90,80,50' : '255,255,235'},${R() * 0.07})`; g.fillRect(i * w / n, j * h / n, w / n, h / n); } g.strokeStyle = l; g.lineWidth = 3; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * w / n, 0); g.lineTo(i * w / n, h); g.moveTo(0, i * h / n); g.lineTo(w, i * h / n); g.stroke(); } speck(g, w, h, 5, 'rgba(70,60,40,.07)', 20, 60, R); },
  wood: (c = '#8a6440') => (g, w, h, R = rng(7)) => { const n = 6; for (let i = 0; i < n; i++) { g.fillStyle = c; g.fillRect(0, i * h / n, w, h / n); g.fillStyle = `rgba(0,0,0,${R() * 0.14})`; g.fillRect(0, i * h / n, w, h / n); g.strokeStyle = 'rgba(30,18,8,.2)'; g.lineWidth = 1; for (let k = 0; k < 4; k++) { const y = (i + R()) * h / n; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 5, w * 0.6, y - 5, w, y); g.stroke(); } g.strokeStyle = 'rgba(25,16,8,.85)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, i * h / n); g.lineTo(w, i * h / n); const x = R() * w; g.moveTo(x, i * h / n); g.lineTo(x, (i + 1) * h / n); g.stroke(); } },
  boards: (c = '#d9d2ba', trim) => (g, w, h, R = rng(9)) => { g.fillStyle = c; g.fillRect(0, 0, w, h); const n = 12; for (let i = 0; i < n; i++) { g.fillStyle = `rgba(70,60,35,${R() * 0.07})`; g.fillRect(0, i * h / n, w, h / n); g.strokeStyle = 'rgba(35,30,18,.6)'; g.lineWidth = 1.7; g.beginPath(); g.moveTo(0, i * h / n); g.lineTo(w, i * h / n); g.stroke(); } for (let i = 0; i < 14; i++) { const x = R() * w, y = Math.floor(R() * n) * h / n; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + h / n); g.stroke(); } },
  plaster: (c = '#dccda6') => (g, w, h, R = rng(11)) => { g.fillStyle = c; g.fillRect(0, 0, w, h); speck(g, w, h, 16, 'rgba(110,90,50,.05)', 30, 120, R); speck(g, w, h, 26, 'rgba(70,60,40,.22)', 1, 3.5, R); const gr = g.createLinearGradient(0, h * 0.8, 0, h); gr.addColorStop(0, 'rgba(70,60,35,0)'); gr.addColorStop(1, 'rgba(70,60,35,.16)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); },
  corrugated: (c = '#a9a797') => (g, w, h, R = rng(13)) => { const n = 24; for (let i = 0; i < n; i++) { g.fillStyle = c; g.fillRect(i * w / n, 0, w / n, h); g.fillStyle = i % 2 ? 'rgba(20,22,16,.17)' : 'rgba(255,255,235,.04)'; g.fillRect(i * w / n, 0, w / n, h); } speck(g, w, h, 9, 'rgba(110,70,35,.12)', 10, 60, R); },
  grass: (c = '#65763f') => (g, w, h, R = rng(17)) => { g.fillStyle = c; g.fillRect(0, 0, w, h); speck(g, w, h, 40, 'rgba(30,50,20,.12)', 14, 60, R); speck(g, w, h, 30, 'rgba(200,205,120,.09)', 12, 50, R); g.strokeStyle = 'rgba(25,35,14,.42)'; g.lineWidth = 1.5; for (let i = 0; i < 90; i++) { const x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 7, y - 5 - R() * 7); g.stroke(); } },
  dirt: (c = '#7c6a4c') => (g, w, h, R = rng(19)) => { g.fillStyle = c; g.fillRect(0, 0, w, h); speck(g, w, h, 40, 'rgba(35,26,14,.12)', 10, 70, R); speck(g, w, h, 30, 'rgba(240,215,160,.07)', 10, 60, R); speck(g, w, h, 80, 'rgba(35,28,16,.45)', 1.5, 6, R); speck(g, w, h, 30, 'rgba(220,205,170,.25)', 1, 4, R); },
  asphalt: (c = '#4a4b47') => (g, w, h, R = rng(23)) => { g.fillStyle = c; g.fillRect(0, 0, w, h); speck(g, w, h, 26, 'rgba(15,15,12,.13)', 12, 60, R); speck(g, w, h, 90, 'rgba(180,180,160,.13)', 1, 3, R); for (let i = 0; i < 3; i++) crack(g, w, h, R, 'rgba(15,15,12,.6)'); },
  sand: (c = '#c7af7a') => (g, w, h, R = rng(29)) => { PAINT.dirt(c)(g, w, h, R); },
  paving: (c = '#8f8a7a') => (g, w, h, R = rng(31)) => { g.fillStyle = c; g.fillRect(0, 0, w, h); const n = 8; g.strokeStyle = 'rgba(30,28,20,.5)'; g.lineWidth = 2; for (let j = 0; j < n; j++) for (let i = -1; i < n / 2 + 1; i++) { const x = (i + (j % 2) / 2) * w / (n / 2), y = j * h / n; g.fillStyle = `rgba(${R() < 0.5 ? '0,0,0' : '255,250,220'},${R() * 0.07})`; g.fillRect(x, y, w / (n / 2), h / n); g.strokeRect(x, y, w / (n / 2), h / n); } },
  water: (c = '#4d7680') => (g, w, h, R = rng(37)) => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(225,240,235,.3)'; g.lineWidth = 2; for (let i = 0; i < 30; i++) { const x = R() * w, y = R() * h, l = 14 + R() * 40; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 4, x + l, y); g.stroke(); } },
  paddy: (c = '#6f8a3e') => (g, w, h, R = rng(41)) => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(35,60,18,.45)'; g.lineWidth = 2.6; for (let i = 0; i < 26; i++) { g.beginPath(); g.moveTo((i + 0.5) * w / 26, 0); g.lineTo((i + 0.5) * w / 26, h); g.stroke(); } speck(g, w, h, 14, 'rgba(215,225,120,.14)', 14, 60, R); },
  field: (c = '#5c4a33') => (g, w, h, R = rng(43)) => { g.fillStyle = c; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(25,18,10,.38)'; g.fillRect(i * w / 8, 0, w / 22, h); for (let j = 0; j < 12; j++) { g.beginPath(); g.ellipse((i + 0.62) * w / 8, (j + R() * 0.6) * h / 12, 8, 6, 0, 0, 7); g.fillStyle = R() < 0.5 ? '#587546' : '#6a8a52'; g.fill(); } } },
};
export const surf = (kind, w, d, color, tile = 3) => { const t = canvasTex(512, 512, (PAINT[kind] || PAINT.concrete)(color), [w / tile, d / tile]); return t; };
export const GROUND_TILE = { concrete: 4, tile: 2.4, wood: 2.2, grass: 5, dirt: 5, asphalt: 6, sand: 6, paving: 2.4, paddy: 5, field: 4, water: 8 };
export function ground(kind, w, d, color, pos = [0, 0, 0]) { const m = plane(w, d, surf(kind, w, d, color, GROUND_TILE[kind] || 4), pos, [-Math.PI / 2, 0, 0]); return m; }

let blobT;
export function blob(w, d, pos, op = 0.42) { blobT ??= canvasTex(128, 128, g => { const r = g.createRadialGradient(64, 64, 8, 64, 64, 64); r.addColorStop(0, 'rgba(12,12,8,1)'); r.addColorStop(0.45, 'rgba(12,12,8,.62)'); r.addColorStop(1, 'rgba(12,12,8,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobT, transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.rotation.x = -Math.PI / 2; m.scale.set(w, d, 1); m.position.set(pos[0], pos[1] + 0.012, pos[2]); m.renderOrder = 2; return fx(m); }

// ------------------------------------------------------------------ sky
export const TIMES = {
  day: { top: '#7f9fae', bot: '#d3ddd3', fog: '#c3cfc4', hemi: 2.1, sun: 1.5, sunCol: '#fff3d6', gnd: '#8f8c70', tint: '#f3f0dc', pup: '#f4f1e2', cloud: '#eef0e6', shadow: 0.34 },
  morning: { top: '#8aa3ad', bot: '#e6d3b0', fog: '#d9ccb0', hemi: 1.9, sun: 1.7, sunCol: '#ffe0ac', gnd: '#8f8260', tint: '#fbeed2', pup: '#f8eed8', cloud: '#f7ead2', shadow: 0.36 },
  fog: { top: '#8c9a98', bot: '#b6c0b8', fog: '#a9b5ae', hemi: 2.0, sun: 0.35, sunCol: '#eaf0ea', gnd: '#7d8274', tint: '#e2e8dc', pup: '#dfe4da', cloud: '#c6cfc8', shadow: 0.12 },
  overcast: { top: '#7f8d92', bot: '#c0c8c2', fog: '#aeb9b4', hemi: 1.95, sun: 0.5, sunCol: '#f0f0e8', gnd: '#7d8070', tint: '#e8eadf', pup: '#e6e8dc', cloud: '#cdd4cf', shadow: 0.16 },
  dusk: { top: '#43303f', bot: '#cf5f33', fog: '#a35a3c', hemi: 1.45, sun: 1.3, sunCol: '#ff9d5c', gnd: '#6b4a34', tint: '#ffdcb8', pup: '#eccfae', cloud: '#8a4a42', shadow: 0.3 },
  night: { top: '#060a10', bot: '#16242e', fog: '#0e171d', hemi: 0.5, sun: 0.28, sunCol: '#8fb0d6', gnd: '#141a1c', tint: '#cfdde6', pup: '#5d6a72', cloud: '#1c2a34', shadow: 0.18 },
  rain: { top: '#5d6b70', bot: '#98a5a3', fog: '#8a9896', hemi: 1.6, sun: 0.25, sunCol: '#dfe8ea', gnd: '#5e655e', tint: '#d8e2de', pup: '#ccd5d0', cloud: '#7e8b8e', shadow: 0.1 },
};
export function sky(scene, T, R, tick, o = {}) {
  const geo = new THREE.SphereGeometry(420, 24, 24), a = geo.attributes.position, c = []; const t = new THREE.Color(T.top), b = new THREE.Color(T.bot); for (let i = 0; i < a.count; i++) { const k = clamp(a.getY(i) / 420 * 1.75 + 0.02, 0, 1); const q = b.clone().lerp(t, Math.pow(k, 0.75)); c.push(q.r, q.g, q.b); } geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  scene.add(fx(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }))));
  if (o.clouds !== false) { const tex = [0, 1, 2].map(s => canvasTex(512, 160, g => { const q = rng('cl' + s); g.fillStyle = '#fff'; for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(110 + q() * 290, 92 + q() * 16, 60 + q() * 90, 18 + q() * 22, 0, 0, 7); g.fill(); } g.beginPath(); g.ellipse(256, 108, 235, 24, 0, 0, 7); g.fill(); }));
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(90, 26), new THREE.MeshBasicMaterial({ map: tex[i % 3], color: T.cloud, transparent: true, opacity: 0.62, depthWrite: false, fog: false })); const x0 = -190 + i * 46 + R() * 20, y = 52 + R() * 78; m.position.set(x0, y, -300); m.scale.setScalar(0.65 + R() * 0.7); fx(m); scene.add(m); const v = 1.1 + R() * 1.3; tick.push(tt => { m.position.x = ((x0 + tt * v + 220) % 440) - 220; }); } }
  if (T === TIMES.night) { const p = new Float32Array(260 * 3); for (let i = 0; i < 260; i++) { const u = (R() - 0.5) * 3.6, v = 0.12 + R() * 1.1; p[i * 3] = Math.sin(u) * Math.cos(v) * 400; p[i * 3 + 1] = Math.sin(v) * 400; p[i * 3 + 2] = -Math.cos(u) * Math.cos(v) * 400; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ color: '#cfdcec', size: 2, sizeAttenuation: false, transparent: true, opacity: 0.6, fog: false, depthWrite: false })); scene.add(fx(m)); tick.push(tt => { m.material.opacity = 0.5 + 0.14 * Math.sin(tt * 2.1); });
    if (o.moon) { const s = glowSprite('#dfe8f0', 46, 0.5); s.position.set(60, 170, -330); scene.add(s); const d = new THREE.Mesh(new THREE.CircleGeometry(9, 28), new THREE.MeshBasicMaterial({ color: '#e6ecdf', fog: false })); d.position.set(60, 170, -329); scene.add(fx(d)); } }
}

// ------------------------------------------------------------------ renderer with ink + grade
const gVert = `attribute float pid; varying vec3 vN; varying float vD; varying float vP; varying vec2 vUv;
void main(){ vec4 p=vec4(position,1.0); vec3 n=normal;
#ifdef USE_INSTANCING
 p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
#endif
 vec4 mv=modelViewMatrix*p; vN=normalize(normalMatrix*n); vD=-mv.z; vP=pid; vUv=uv; gl_Position=projectionMatrix*mv; }`;
const quadV = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }';
export class Inker {
  constructor(canvas, W, H, ss = 1) {
    this.W = W; this.H = H; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(W, H, false); r.outputColorSpace = THREE.SRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.autoClear = false; r.info.autoReset = true;
    this.gm = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uId: { value: 0 } }, vertexShader: gVert, fragmentShader: 'uniform float uId; varying vec3 vN; varying float vD; varying float vP; void main(){ vec3 n=normalize(vN)*(gl_FrontFacing?1.0:-1.0); gl_FragColor=vec4(n.xy, fract(uId+vP*7.13), 1.0/vD); }' });
    this.edge = new THREE.ShaderMaterial({ uniforms: { g: { value: null }, px: { value: new THREE.Vector2() } }, vertexShader: quadV, depthTest: false, depthWrite: false, fragmentShader: `uniform sampler2D g; uniform vec2 px; varying vec2 vUv;
      void main(){ vec4 c=texture2D(g,vUv), l=texture2D(g,vUv-vec2(px.x,0.)), r=texture2D(g,vUv+vec2(px.x,0.)), u=texture2D(g,vUv+vec2(0.,px.y)), d=texture2D(g,vUv-vec2(0.,px.y));
      float e=0.; if(c.b<-.5||l.b<-.5||r.b<-.5||u.b<-.5||d.b<-.5){ gl_FragColor=vec4(0.); return; }
      vec4 i4=vec4(l.b,r.b,u.b,d.b); vec4 dz=vec4(l.a,r.a,u.a,d.a)-c.a; float m=max(c.a,max(max(l.a,r.a),max(u.a,d.a)));
      if(any(greaterThan(abs(i4-c.b),vec4(.0015)))) e=1.;
      float lap=abs(l.a+r.a-2.*c.a)+abs(u.a+d.a-2.*c.a); if(lap/m>.05) e=1.;
      float nd=distance(l.rg,r.rg)+distance(u.rg,d.rg); if(nd>.55) e=max(e,.85);
      gl_FragColor=vec4(e,m,0.,1.); }` });
    this.comp = new THREE.ShaderMaterial({ uniforms: { c: { value: null }, e: { value: null }, px: { value: new THREE.Vector2() }, t: { value: 0 }, tint: { value: new THREE.Color('#fff') }, ink: { value: 1 }, fogN: { value: 1e3 }, fogF: { value: 2e3 }, vig: { value: 1 }, sat: { value: 0.86 }, expo: { value: 1 }, fogA: { value: 0 }, fade: { value: 1 }, focus: { value: new THREE.Vector3(0.5, 0.5, 0) } }, vertexShader: quadV, depthTest: false, depthWrite: false, fragmentShader: `uniform sampler2D c,e; uniform vec2 px; uniform float t,ink,fogN,fogF,vig,sat,expo,fogA,fade; uniform vec3 tint; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+t*3.1)*43758.5453); }
      void main(){ vec3 a=texture2D(c,vUv).rgb; vec2 s=vec2(0.); float w=0.;
      for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){ float k=(i==0?1.:.62)*(j==0?1.:.62); s+=texture2D(e,vUv+vec2(float(i),float(j))*px).rg*vec2(k,0.); w+=k; }
      float m=texture2D(e,vUv).g; float ed=clamp(s.x/w*2.1,0.,1.); float dist=1./max(m,.0004); float f=fogA*smoothstep(fogN,fogF,dist); ed*=ink*(1.-f*.92)*mix(1.,.45,smoothstep(25.,140.,dist));
      a=mix(a,a*.12+vec3(.012,.012,.008),ed);
      a=min(mix(vec3(dot(a,vec3(.3,.59,.11))),a,sat)*tint*expo,vec3(1.15)); a=a*a*(-.32)+a*1.26; a=mix(a,a*vec3(.95,1.,.9),.6);
      vec2 q=vUv-.5; float v=1.-vig*(smoothstep(.18,.78,length(q*vec2(1.05,.92)))*.62); a*=v;
      gl_FragColor=vec4(max(a,0.),1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(h(floor(vUv/px*.7))-.5)*.013; gl_FragColor.rgb*=fade; }` });
    this.cam2 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.q); this.rt = {};
  }
  targets(w, h) { const k = w + 'x' + h; return (this.rt[k] ??= { a: new THREE.WebGLRenderTarget(w, h, { samples: 4, type: THREE.HalfFloatType }), g: new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, type: THREE.FloatType }), e: new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType }) }); }
  render(world, cam, t, rect = [0, 0, this.W, this.H]) {
    const r = this.r, [x, y, w, h] = rect, T = this.targets(w, h), S = world.scene, L = world.look; const px = new THREE.Vector2(1 / w, 1 / h);
    cam.layers.enableAll(); r.setRenderTarget(T.a); r.setClearColor(L.fog, 1); r.clear(); r.render(S, cam);
    const bg = S.background; S.background = null; r.shadowMap.autoUpdate = false; r.setRenderTarget(T.g); r.setClearColor(0, 0); r.clear(); cam.layers.set(0); S.overrideMaterial = this.gm; r.render(S, cam); S.overrideMaterial = null;
    cam.layers.set(2); for (const p of world.puppets) p.mesh.material = p.gmat; r.render(S, cam); for (const p of world.puppets) p.mesh.material = p.mat; S.background = bg;
    const E = this.edge.uniforms; E.g.value = T.g.texture; E.px.value = px; this.q.material = this.edge; r.setRenderTarget(T.e); r.clear(); r.render(this.qs, this.cam2);
    const C = this.comp.uniforms; C.c.value = T.a.texture; C.e.value = T.e.texture; C.px.value = px; C.t.value = Math.floor(t * 12) / 12; C.tint.value.set(L.tint); C.fogN.value = L.fogN; C.fogF.value = L.fogF; C.fogA.value = L.fogOn ? 1 : 0; C.vig.value = L.vignette ?? 1; C.sat.value = L.sat ?? 0.86; C.expo.value = L.expo ?? 1; C.ink.value = L.ink ?? 1; C.fade.value = 1;
    this.q.material = this.comp; r.setRenderTarget(null); r.setViewport(x, this.H - y - h, w, h); r.setScissor(x, this.H - y - h, w, h); r.setScissorTest(true); r.render(this.qs, this.cam2); r.setScissorTest(false); r.setViewport(0, 0, this.W, this.H);
  }
}
