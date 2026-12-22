// Paper-puppet characters. A 3D skeleton (so it can turn, reach and walk) is projected
// onto a camera-facing plane and inked as flat 2D shapes: that is what makes the look "2D".
import { clamp, lerp, ease, mix3, hash } from './util.js';

export const INK = '#15150f';
const V = (x, y, z) => [x, y, z];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const len = a => Math.hypot(...a);
const rotX = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c]; };
const rotY = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; };
const rotZ = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]]; };
function ik(a, b, l1, l2, hint) { // two-bone IK, returns [joint, end]
  let d = sub(b, a), L = len(d); const max = (l1 + l2) * 0.999; if (L > max) { d = mul(d, max / L); L = max; b = add(a, d); } if (L < 0.05) L = 0.05;
  const u = mul(d, 1 / L), x = clamp((l1 * l1 - l2 * l2 + L * L) / (2 * L), -l1, l1), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  let n = sub(hint, mul(u, hint[0] * u[0] + hint[1] * u[1] + hint[2] * u[2])); const nl = len(n) || 1; n = mul(n, 1 / nl);
  return [add(add(a, mul(u, x)), mul(n, h)), b];
}
export function shade(hex, k) { // k<0 darker, >0 lighter
  const n = parseInt(hex.slice(1), 16); let c = [n >> 16, (n >> 8) & 255, n & 255]; c = c.map(v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
}

// ------------------------------------------------------------------ poses
// hands are in chest space (metres, x mirrored per side), feet in root space
const BASE = { hip: 0.812, lean: 0, tilt: 0, twist: 0, headYaw: 0, headPitch: 0, headRoll: 0, hr: V(0.185, -0.585, 0.03), hl: V(0.185, -0.585, 0.03), er: V(0.28, -1, -0.6), el: V(0.28, -1, -0.6), fr: V(0.085, 0, 0), fl: V(0.085, 0, 0), kn: V(0.12, 0, 1) };
export const POSES = {
  stand: {}, relaxed: { hr: V(0.18, -0.58, 0.05), hl: V(0.17, -0.57, 0.07), lean: 0.02 },
  talk: { hr: V(0.24, -0.2, 0.3) }, explain: { hr: V(0.27, -0.16, 0.3), hl: V(0.26, -0.22, 0.28) }, offer: { hr: V(0.12, -0.13, 0.46), lean: 0.05 },
  finger: { hr: V(0.24, 0.08, 0.24) }, chest: { hr: V(-0.02, -0.12, 0.16), headPitch: 0.06 }, shrug: { hr: V(0.36, -0.12, 0.18), hl: V(0.36, -0.12, 0.18), headRoll: 0.12 },
  phone: { hr: V(0.165, 0.2, 0.09), er: V(0.9, -0.6, 0.4), headRoll: -0.09, headPitch: 0.03 }, lookphone: { hr: V(0.03, -0.12, 0.3), headPitch: 0.42, lean: 0.03 },
  point: { hr: V(0.2, 0.02, 0.53) }, pointup: { hr: V(0.22, 0.42, 0.24), headPitch: -0.22 }, wave: { hr: V(0.33, 0.36, 0.06), er: V(1, -0.2, 0) }, hips: { hr: V(0.17, -0.42, 0.03), hl: V(0.17, -0.42, 0.03), er: V(1, 0, -0.3), el: V(1, 0, -0.3) },
  crossed: { hr: V(-0.1, -0.2, 0.18), hl: V(-0.08, -0.25, 0.16), er: V(0.6, -0.8, 0.5), el: V(0.6, -0.8, 0.5) }, think: { hr: V(0.03, 0.05, 0.17), hl: V(-0.06, -0.24, 0.17), headPitch: 0.1, headRoll: 0.06 },
  write: { hr: V(0.05, -0.26, 0.38), hl: V(0.12, -0.3, 0.36), lean: 0.22, headPitch: 0.36 }, type: { hr: V(0.09, -0.28, 0.38), hl: V(0.09, -0.28, 0.38), headPitch: 0.16, lean: 0.06 },
  reach: { hr: V(0.1, -0.2, 0.5), lean: 0.24, headPitch: 0.2 }, give: { hr: V(0.06, -0.14, 0.52), lean: 0.1 }, handshake: { hr: V(0.03, -0.18, 0.5), lean: 0.08 }, carry: { hr: V(0.12, -0.26, 0.32), hl: V(0.12, -0.26, 0.32), lean: -0.05 },
  hold: { hr: V(0.14, -0.22, 0.27) }, drink: { hr: V(0.05, 0.12, 0.2), headPitch: -0.16 }, eat: { hr: V(0.03, 0.1, 0.21) }, nose: { hr: V(0.03, 0.15, 0.2), headPitch: 0.1, headRoll: 0.08 }, facepalm: { hr: V(0.03, 0.2, 0.2), headPitch: 0.38 },
  headhold: { hr: V(0.17, 0.26, 0.05), hl: V(0.17, 0.26, 0.05), er: V(1, 0.1, 0.3), el: V(1, 0.1, 0.3), headPitch: 0.15 }, pray: { hr: V(0.015, -0.1, 0.24), hl: V(0.015, -0.1, 0.24), headPitch: 0.25 }, cheer: { hr: V(0.26, 0.45, 0.05), hl: V(0.26, 0.45, 0.05), er: V(1, 0, 0.2), el: V(1, 0, 0.2), headPitch: -0.15 },
  lookdown: { headPitch: 0.5, lean: 0.05 }, lookup: { headPitch: -0.4 }, sad: { headPitch: 0.36, lean: 0.09, hr: V(0.16, -0.55, 0.08), hl: V(0.16, -0.55, 0.08) }, bow: { lean: 0.55, headPitch: 0.3, hr: V(0.12, -0.5, 0.22), hl: V(0.12, -0.5, 0.22) },
  bend: { lean: 0.85, hip: 0.74, headPitch: 0.1, hr: V(0.1, -0.36, 0.38), hl: V(0.12, -0.42, 0.28), fr: V(0.1, 0, 0.1), fl: V(0.1, 0, -0.12) },
  sit: { hip: 0.47, fr: V(0.1, 0, 0.4), fl: V(0.1, 0, 0.36), hr: V(0.13, -0.42, 0.26), hl: V(0.13, -0.42, 0.26), kn: V(0.1, 1, 0.6) }, sitfloor: { hip: 0.13, fr: V(-0.08, 0, 0.36), fl: V(-0.1, 0, 0.3), kn: V(1, 0.5, 0.2), hr: V(0.2, -0.36, 0.3), hl: V(0.2, -0.36, 0.3), lean: 0.12 },
  crouch: { hip: 0.33, lean: 0.38, fr: V(0.1, 0, 0.16), fl: V(0.12, 0, -0.06), hr: V(0.1, -0.34, 0.36), hl: V(0.12, -0.3, 0.3), kn: V(0.3, 0.6, 1), headPitch: 0.12 }, kneel: { hip: 0.42, lean: 0.16, fr: V(0.1, 0, 0.3), fl: V(0.09, 0.03, -0.38), hr: V(0.1, -0.34, 0.34), kn: V(0.1, 0.1, 1) },
  ride: { hip: 0.80, lean: 0.12, fr: V(0.13, 0.3, 0.36), fl: V(0.13, 0.3, 0.36), hr: V(0.24, -0.2, 0.45), hl: V(0.24, -0.2, 0.45), kn: V(0.3, 0.7, 1) }, pillion: { hip: 0.86, lean: 0.1, fr: V(0.16, 0.3, 0.2), fl: V(0.16, 0.3, 0.2), hr: V(0.17, -0.34, 0.3), hl: V(0.17, -0.34, 0.3), kn: V(0.4, 0.5, 1) },
  climb: { lean: 0.35, hr: V(0.14, 0.3, 0.36), hl: V(0.14, 0.02, 0.4), fr: V(0.1, 0.3, 0.26), fl: V(0.1, 0, -0.1), headPitch: -0.3 }, run: { lean: 0.22 }, walk: {}, scared: { hr: V(0.06, -0.02, 0.2), hl: V(0.06, -0.02, 0.2), lean: -0.12, headPitch: 0.05 }, flashlight: { hr: V(0.17, -0.24, 0.34) }, sleep: { hip: 0.47, lean: 0.7, headPitch: 0.5, fr: V(0.1, 0, 0.4), fl: V(0.1, 0, 0.36), hr: V(0.05, -0.16, 0.36), hl: V(0.05, -0.18, 0.34), kn: V(0.1, 1, 0.6) },
};
const HOLD_OF = { phone: 'phone', lookphone: 'phone', write: 'pen', flashlight: 'flashlight', drink: 'cup' };
const KEYS = Object.keys(BASE);
const full = p => ({ ...BASE, ...(POSES[p] || {}) });
function blend(a, b, k) { const o = {}; for (const q of KEYS) o[q] = Array.isArray(a[q]) ? mix3(a[q], b[q], k) : lerp(a[q], b[q], k); return o; }
const backOut = k => { const c = 1.1; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };

// ------------------------------------------------------------------ acting: what the body does at time t
// info: { t, dur, speaking, typing, speechAge, lookYaw (body space), lookPitch, move:{speed, dist, kind} }
export function act(c, info) {
  const t = info.t, ph = c.phase ?? hash(c.id || 'x') * 20, energy = c.energy ?? 1;
  const list = [{ at: -9, pose: c.pose || 'stand', hold: c.hold, face: c.face }, ...(c.actions || [])].sort((a, b) => a.at - b.at);
  let i = 0; while (i + 1 < list.length && list[i + 1].at <= t) i++;
  const cur = list[i], prev = list[Math.max(0, i - 1)];
  const curPose = cur.pose || prev.pose || c.pose || 'stand';
  const k = i ? backOut(clamp((t - cur.at) / (cur.blend ?? 0.38), 0, 1)) : 1;
  const get = (a, name) => { const p = full(name); if (a.aim && (name === 'point' || name === 'reach' || name === 'give' || name === 'flashlight')) { const d = a.aim; p.hr = [d[0] * 0.53, d[1] * 0.53, d[2] * 0.53]; p.hr[0] *= 1; p._aim = true; } return p; };
  let P = blend(get(prev, prev.pose || c.pose || 'stand'), get(cur, curPose), k);
  let gest = 0;
  // speaking gestures: hands come up on the first beat, then keep small beats while text is typing
  const quietHands = ['stand', 'relaxed', 'sit', 'walk', 'sad'].includes(curPose);
  if (info.speaking && quietHands && c.gesture !== false) {
    const g = ['talk', 'explain', 'finger', 'offer', 'chest', 'shrug', 'talk', 'explain'][Math.floor(hash((c.id || '') + info.speechKey) * 8)];
    const a = info.speechAge; gest = clamp(a / 0.28, 0, 1) * (1 - clamp((a - Math.max(0.9, info.typeDur + 0.15)) / 0.45, 0, 1)); gest = ease(gest);
    const G = full(g), beat = Math.sin(a * 8.5) * 0.028 * (info.typing ? 1 : 0.2);
    P.hr = mix3(P.hr, add(G.hr, [0, beat, beat]), gest); if (POSES[g].hl) P.hl = mix3(P.hl, add(G.hl, [0, -beat, beat]), gest);
    P.er = mix3(P.er, G.er, gest); P.headRoll = lerp(P.headRoll, G.headRoll, gest * 0.6);
  }
  if (info.typing) { P.headPitch += Math.sin(t * 9 + ph) * 0.045 * energy; P.headRoll += Math.sin(t * 5.3 + ph) * 0.03 * energy; P.lean += Math.sin(t * 4.2 + ph) * 0.012; }
  // listener nods
  if (info.listening) { const n = Math.sin(clamp((info.speechAge - 0.9) % 2.6, 0, 0.5) / 0.5 * Math.PI * 2); P.headPitch += Math.max(0, n) * 0.11 * energy; }
  // idle life: breathing, weight shift, hand drift, tiny head turns
  const br = Math.sin(t * 1.9 + ph);
  const shift = Math.sin(t * 0.62 + ph) * 0.6 + Math.sin(t * 0.27 + ph * 2) * 0.4;
  const sitting = P.hip < 0.6; P.tilt += shift * 0.016 * energy; P.hip += br * 0.0025 - (sitting ? 0 : Math.abs(shift) * 0.004);
  const sway = sitting ? 0 : shift * 0.016 * energy;
  P.hr = add(P.hr, [0.006 * Math.sin(t * 1.3 + ph), br * 0.006, 0.01 * Math.sin(t * 0.9 + ph)]); P.hl = add(P.hl, [0.006 * Math.sin(t * 1.1 + ph + 2), br * 0.006, 0.01 * Math.sin(t * 0.8 + ph + 1)]);
  const gl = t * 0.42 + ph; const step = Math.floor(gl), f = ease(clamp((gl - step) / 0.16, 0, 1)); const hy = n => (hash(n + (c.id || '')) - 0.5);
  P.headYaw += lerp(hy(step), hy(step + 1), f) * 0.34 * energy * (info.lookYaw == null ? 1 : 0.35); P.headPitch += lerp(hy(step + 50), hy(step + 51), f) * 0.1 * energy;
  if (info.lookYaw != null) { P.headYaw += clamp(info.lookYaw, -1.25, 1.25); P.headPitch += clamp(info.lookPitch || 0, -0.5, 0.5); }
  // continuous motions
  if (curPose === 'wave') P.hr = add(P.hr, [Math.sin(t * 10) * 0.09, 0, 0]);
  if (curPose === 'write') P.hr = add(P.hr, [Math.sin(t * 13) * 0.016 + Math.sin(t * 1.4) * 0.05, Math.sin(t * 17) * 0.006, 0]);
  if (curPose === 'type') { P.hr[1] += Math.max(0, Math.sin(t * 17)) * 0.022; P.hl[1] += Math.max(0, Math.sin(t * 17 + 2)) * 0.022; }
  if (curPose === 'handshake') P.hr[1] += Math.sin(t * 11) * 0.03; if (curPose === 'eat') { const e = Math.max(0, Math.sin(t * 2.4)); P.hr = mix3(P.hr, [0.1, -0.28, 0.32], 1 - e); }
  if (curPose === 'lookphone') P.hr[0] += Math.sin(t * 6) * 0.004; if (curPose === 'scared') { P.tilt += Math.sin(t * 32) * 0.008; } if (curPose === 'cheer') P.hip += Math.abs(Math.sin(t * 7)) * 0.05;
  if (curPose === 'sleep') P.hip += Math.sin(t * 1.4) * 0.006; if (curPose === 'headhold') P.headYaw += Math.sin(t * 3) * 0.15;
  let lift = 0;
  if (info.move && info.move.kind === 'walk') { // foot planted walk: phase comes from distance, so feet do not slide
    const w = info.move.w, run = info.move.speed > 2.2, st = run ? 0.42 : 0.27, a = info.move.dist / (st * 4) * Math.PI * 2;
    const foot = a => { const c2 = Math.cos(a), s2 = Math.sin(a); return [0.07, Math.max(0, -s2) * (run ? 0.2 : 0.1), c2 * st]; };
    P.fr = mix3(P.fr, foot(a), w); P.fl = mix3(P.fl, foot(a + Math.PI), w); lift = -Math.abs(Math.cos(a)) * 0.035 * w + (run ? Math.abs(Math.sin(a)) * 0.05 * w : 0); P.lean += (run ? 0.2 : 0.05) * w; P.tilt += Math.sin(a) * 0.02 * w;
    if (quietHands) { const z = Math.cos(a); if (run) { P.hr = mix3(P.hr, [0.17, -0.24, 0.16 - z * 0.24], w); P.hl = mix3(P.hl, [0.17, -0.24, 0.16 + z * 0.24], w); } else { P.hr = mix3(P.hr, [0.2, -0.53, -z * 0.2 + 0.02], w); P.hl = mix3(P.hl, [0.2, -0.53, z * 0.2 + 0.02], w); } }
  }
  P.hip += lift;
  // eyes
  const bl = t * 0.31 + ph * 0.7, bi = Math.floor(bl); const bt = (bl - bi) / 0.31 - hash(bi + (c.id || '') + 'b') * 1.6; const blink = bt > 0 && bt < 0.13;
  let face = c.face; for (const a of list) if (a.at <= t && a.face) face = a.face;
  let hold = c.hold; for (const a of list) if (a.at <= t && a.hold !== undefined) hold = a.hold; if (hold === undefined) hold = HOLD_OF[curPose];
  const mouth = info.typing ? [0.15, 0.9, 0.45, 1, 0.3, 0.7][Math.floor(t * 11 + ph) % 6] : 0;
  return { P, face: face || 'neutral', blink, mouth, hold, sway, pose: curPose, t, ph };
}

// ------------------------------------------------------------------ drawing
const SKIN = { paper: '#e9e6db', light: '#e8c9a4', tan: '#c99a6b', brown: '#9a6a43', dark: '#6b4730' };
export function draw(g, c, A, theta, S, ox, oy) { // S = px per metre, (ox,oy) = canvas position of the feet
  const L = c.look || {}, P = A.P; const skin = SKIN[L.skin] || L.skin || SKIN.paper;
  const top = L.top || '#3b4f6e', bottom = L.bottom || '#33363a', shoes = L.shoes || '#26211d', hair = L.hair || '#1b1a18';
  const wear = c.wear || L.wear || 'jacket', legC = wear === 'dress' && !L.bottom ? shade(top.length === 7 ? top : '#444444', -0.3) : bottom, o = 0.0078, scaleC = c.scale || 1, wide = c.width || 1; S *= scaleC;
  const hem = wear === 'raincoat' || wear === 'dress' ? -0.34 : -0.03;
  const chestOf = q => { let r = rotZ(rotX(rotY(q, P.twist), P.lean), P.tilt); return r; };
  const root = V(A.sway, P.hip, 0), C = add(root, chestOf(V(0, 0.52, 0)));
  const toBody = q => add(C, chestOf(q));
  const view = p => rotY(p, theta), px = p => { const v = view(p); return [ox + v[0] * S, oy - v[1] * S, v[2]]; };
  const sh = s => toBody(V(0.145 * wide * s, -0.045, 0));
  const arm = (s, h, e) => { const a = sh(s); const tgt = toBody(V(h[0] * s, h[1] - 0.0, h[2])); const hint = chestOf(V(e[0] * s, e[1], e[2])); const [j, b] = ik(a, tgt, 0.275, 0.285, hint); return [a, j, b]; };
  const leg = (s, f) => { const a = add(root, V(0.072 * wide * s, 0.0, 0)); const b = V(f[0] * s + (P.hip > 0.6 ? 0 : 0), f[1] + 0.075, f[2]); const [j, e] = ik(a, b, 0.375, 0.37, V(P.kn[0] * s, P.kn[1], P.kn[2])); return [a, j, e]; };
  const armR = arm(-1, P.hr, P.er), armL = arm(1, P.hl, P.el), legR = leg(-1, P.fr), legL = leg(1, P.fl);
  g.lineJoin = g.lineCap = 'round'; const lw = o * S * 1.9;
  const ink = (f, w = lw) => { if (f) { g.fillStyle = f; g.fill(); } g.strokeStyle = INK; g.lineWidth = w; g.stroke(); };
  const thin = (col = INK, w = 0.55) => { g.strokeStyle = col; g.lineWidth = lw * w; g.stroke(); };
  const seg = (a, b, wa, wb) => { // tapered capsule path
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1e-4, an = Math.atan2(dy, dx); const q = Math.asin(clamp((wa - wb) / d, -1, 1));
    g.moveTo(a[0] + Math.cos(an + Math.PI / 2 - q) * wa, a[1] + Math.sin(an + Math.PI / 2 - q) * wa); g.arc(a[0], a[1], wa, an + Math.PI / 2 - q, an - Math.PI / 2 + q + Math.PI * 2 - Math.PI * 2 + (0), false);
    g.arc(b[0], b[1], wb, an - Math.PI / 2 + q, an + Math.PI / 2 - q, false); g.closePath(); };
  const limb = (pts, w, col, cols) => { const q = pts.map(px), r = w.map(v => v * S), e = o * S * 0.95;
    g.fillStyle = INK; for (let i = 0; i < q.length - 1; i++) { g.beginPath(); seg(q[i], q[i + 1], r[i] + e, r[i + 1] + e); g.fill(); }
    for (let i = 0; i < q.length - 1; i++) { g.fillStyle = cols ? cols[i] : col; g.beginPath(); seg(q[i], q[i + 1], r[i] - e * 0.9, r[i + 1] - e * 0.9); g.fill(); } return q; };

  // ---- hands and what they hold
  const drawItem = (item, h, el, back) => { if (!item) return; const d = Math.atan2(h[1] - el[1], h[0] - el[0]); g.save(); g.translate(h[0], h[1]); const u = S;
    if (item === 'phone') { g.rotate(A.pose === 'phone' ? -0.25 * Math.sign(Math.cos(theta) || 1) : 0.12); g.beginPath(); g.roundRect(-0.032 * u, -0.085 * u, 0.064 * u, 0.13 * u, 0.01 * u); ink('#23262a', lw * 0.8); if (A.pose !== 'phone') { g.beginPath(); g.rect(-0.024 * u, -0.074 * u, 0.048 * u, 0.1 * u); g.fillStyle = '#9fc4cc'; g.fill(); } }
    if (item === 'pen') { g.rotate(-0.7); g.beginPath(); g.roundRect(-0.006 * u, -0.1 * u, 0.012 * u, 0.13 * u, 0.004 * u); ink('#2b4c9b', lw * 0.6); }
    if (item === 'cup') { g.beginPath(); g.roundRect(-0.035 * u, -0.06 * u, 0.07 * u, 0.08 * u, 0.008 * u); ink('#efe9d8', lw * 0.8); }
    if (item === 'glass') { g.beginPath(); g.roundRect(-0.03 * u, -0.08 * u, 0.06 * u, 0.1 * u, 0.006 * u); ink('#a86a38', lw * 0.8); }
    if (item === 'flashlight') { g.rotate(d); g.beginPath(); g.roundRect(-0.03 * u, -0.022 * u, 0.13 * u, 0.044 * u, 0.008 * u); ink('#2c2f33', lw * 0.8); g.beginPath(); g.roundRect(0.09 * u, -0.032 * u, 0.035 * u, 0.064 * u, 0.006 * u); ink('#ffe9a8', lw * 0.8); }
    if (item === 'book' || item === 'paper') { g.rotate(0.06); g.beginPath(); g.roundRect(-0.1 * u, -0.12 * u, 0.2 * u, 0.15 * u, 0.006 * u); ink(item === 'book' ? '#2f5d95' : '#efece0', lw * 0.8); if (item === 'paper') for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-0.075 * u, (-0.09 + i * 0.026) * u); g.lineTo((0.07 - (i % 2) * 0.03) * u, (-0.09 + i * 0.026) * u); thin('#6d6a60', 0.4); } }
    if (item === 'bag' || item === 'bucket') { g.beginPath(); g.arc(0, 0.05 * u, 0.06 * u, Math.PI, 0); thin(INK, 1); g.beginPath(); g.moveTo(-0.075 * u, 0.05 * u); g.lineTo(0.075 * u, 0.05 * u); g.lineTo(0.095 * u, 0.24 * u); g.lineTo(-0.095 * u, 0.24 * u); g.closePath(); ink(item === 'bag' ? '#d9d3c0' : '#2f5f9a'); }
    if (item === 'plate') { g.beginPath(); g.ellipse(0, -0.015 * u, 0.13 * u, 0.028 * u, 0, 0, 7); ink('#f0ece0'); for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse((-0.075 + i * 0.036) * u, (-0.04 - (i % 2) * 0.018) * u, 0.03 * u, 0.02 * u, 0.3, 0, 7); ink('#c98a35', lw * 0.6); } }
    if (item === 'box') { g.beginPath(); g.rect(-0.17 * u, -0.17 * u, 0.34 * u, 0.24 * u); ink('#b08a58'); g.beginPath(); g.moveTo(0, -0.17 * u); g.lineTo(0, 0.07 * u); thin(INK, 0.5); }
    if (item === 'stick' || item === 'broom') { g.beginPath(); g.roundRect(-0.011 * u, -0.45 * u, 0.022 * u, 1.12 * u, 0.008 * u); ink('#8a6338', lw * 0.8); if (item === 'broom') { g.beginPath(); g.moveTo(-0.03 * u, 0.55 * u); g.lineTo(0.03 * u, 0.55 * u); g.lineTo(0.1 * u, 0.78 * u); g.lineTo(-0.1 * u, 0.78 * u); g.closePath(); ink('#c6a35b'); } }
    if (item === 'umbrella') { g.beginPath(); g.roundRect(-0.008 * u, -0.62 * u, 0.016 * u, 0.68 * u, 0.004 * u); ink('#555', lw * 0.7); g.beginPath(); g.arc(0, -0.5 * u, 0.44 * u, Math.PI, 0); for (let i = 0; i < 4; i++) g.quadraticCurveTo((0.33 - i * 0.22) * u, -0.58 * u, (0.22 - i * 0.22) * u, -0.5 * u); ink('#a8322a'); }
    if (item === 'mic') { g.beginPath(); g.roundRect(-0.014 * u, -0.06 * u, 0.028 * u, 0.12 * u, 0.008 * u); ink('#222', lw * 0.7); g.beginPath(); g.arc(0, -0.08 * u, 0.028 * u, 0, 7); ink('#8b8f92', lw * 0.7); }
    if (item === 'camera') { g.beginPath(); g.roundRect(-0.075 * u, -0.07 * u, 0.15 * u, 0.1 * u, 0.012 * u); ink('#25282b'); g.beginPath(); g.arc(0, -0.02 * u, 0.034 * u, 0, 7); ink('#567786', lw * 0.7); }
    if (item === 'magnifier') { g.rotate(-0.5); g.beginPath(); g.roundRect(-0.01 * u, -0.05 * u, 0.02 * u, 0.12 * u, 0.006 * u); ink('#5a3b22', lw * 0.7); g.beginPath(); g.arc(0, -0.11 * u, 0.06 * u, 0, 7); ink('rgba(200,230,235,.55)'); }
    g.restore(); };
  const drawHand = (q, h, side) => { const w = q[2], e = q[1], r = 0.044 * S, an = Math.atan2(w[1] - e[1], w[0] - e[0]); const glove = L.gloves; const col = glove || skin;
    const it = side < 0 ? (typeof A.hold === 'string' ? A.hold : A.hold?.r) : (A.hold && typeof A.hold === 'object' ? A.hold.l : null);
    const behind = ['flashlight', 'phone', 'stick', 'broom', 'bag', 'bucket', 'plate', 'box', 'umbrella'].includes(it); if (behind) drawItem(it, w, e);
    g.save(); g.translate(w[0], w[1]); g.rotate(an); const open = !it && ['talk', 'explain', 'offer', 'shrug', 'wave', 'cheer', 'stand', 'give', 'reach', 'relaxed'].includes(A.pose) && P.hr[1] > -0.4 && side < 0;
    const pointing = side < 0 && ['point', 'pointup', 'finger'].includes(A.pose);
    if (open || pointing) { const n = pointing ? [0] : [-0.5, -0.17, 0.17, 0.5]; for (const a of n) { g.beginPath(); const x = Math.cos(a) * r * 1.85, y = Math.sin(a) * r * 1.75; g.moveTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5); g.lineTo(x, y); g.strokeStyle = INK; g.lineWidth = r * 0.62 + lw; g.stroke(); g.strokeStyle = col; g.lineWidth = r * 0.62 - lw * 0.7; g.stroke(); } }
    g.beginPath(); g.ellipse(r * 0.25, 0, r * 1.12, r * 0.98, 0, 0, 7); ink(col); 
    if (open || pointing) { g.beginPath(); g.ellipse(r * 0.6, 0, r * 0.6, r * 0.62, 0, 0, 7); g.fillStyle = col; g.fill(); }
    g.beginPath(); g.moveTo(r * 0.1, r * 0.55 * side); g.quadraticCurveTo(r * 0.7, r * 0.9 * side, r * 0.95, r * 0.25 * side); thin(INK, 0.6); g.restore();
    if (!behind) drawItem(it, w, e); };
  const drawArm = (pts, side) => { const bare = wear === 'tshirt' || wear === 'apron', cols = bare ? [top, skin] : [L.sleeves || top, L.sleeves || top]; const w = [0.063 * wide, 0.052, 0.041];
    const q = pts.map(px); if (bare) { const m = [lerp(pts[0][0], pts[1][0], 0.86), lerp(pts[0][1], pts[1][1], 0.86), lerp(pts[0][2], pts[1][2], 0.86)]; limb(pts, [0.05, 0.045, 0.036], skin); limb([pts[0], m], [0.066 * wide, 0.063], top); } else { limb(pts, w, null, cols); g.beginPath(); const a = q[2], b = q[1], d = Math.atan2(a[1] - b[1], a[0] - b[0]); const cx = a[0] - Math.cos(d) * 0.045 * S, cy = a[1] - Math.sin(d) * 0.045 * S; g.moveTo(cx - Math.sin(d) * 0.04 * S, cy + Math.cos(d) * 0.04 * S); g.lineTo(cx + Math.sin(d) * 0.04 * S, cy - Math.cos(d) * 0.04 * S); thin(INK, 0.5); }
    // elbow crease
    const e = q[1]; g.beginPath(); g.arc(e[0], e[1], 0.03 * S, 0.4, 1.7); thin('rgba(20,20,14,.45)', 0.5); drawHand(q, pts, side); };
  const drawLeg = (pts, f, side) => { const skirt = wear === 'dress' || L.legs === 'skirt' || L.legs === 'sarong'; const shorts = L.legs === 'shorts';
    const q = pts.map(px); const w = [0.088 * wide, 0.07, 0.056]; const foot = pts[2]; const fd = V(0, 0, 1); const fy = q3 => { q3[1] += q3[2] * 0.2 * S * (P.hip > 0.6 ? 1 : 0.5); return q3; }; const a = px(foot), b = fy(px(add(foot, V(0, -0.035, 0.12)))), heel = fy(px(add(foot, V(0, -0.035, -0.035))));
    const r = 0.044 * S, e = o * S * 0.95; if (shorts) { limb(pts, [0.06, 0.05, 0.04], skin); const m = mix3(pts[0], pts[1], 0.9); limb([pts[0], m], [0.092 * wide, 0.085], bottom); }
    // shoe under the trouser cuff
    g.fillStyle = INK; g.beginPath(); seg(heel, b, r + e, r * 0.86 + e); g.fill(); g.fillStyle = shoes; g.beginPath(); seg(heel, b, r - e * 0.9, r * 0.86 - e * 0.9); g.fill();
    g.beginPath(); g.moveTo(heel[0] - r * 0.7 * Math.sign(b[0] - heel[0] || 1), heel[1] + r * 0.45); g.lineTo(b[0] + r * 0.6 * Math.sign(b[0] - heel[0] || 1), b[1] + r * 0.45); thin(shade(shoes, 0.35), 0.8);
    if (!shorts) limb(pts, w, legC); if (!shorts) { g.beginPath(); g.arc(q[1][0], q[1][1], 0.045 * S, 0.5, 2.2); thin('rgba(15,15,10,.4)', 0.5); } };

  // ---- torso
  const ct = Math.cos(theta + P.twist), st = Math.sin(theta + P.twist);
  const width = (f, d) => Math.sqrt((f * ct) ** 2 + (d * st) ** 2);
  const axisA = px(add(root, chestOf(V(0, hem, 0)))), axisB = px(C); const an = Math.atan2(axisB[0] - axisA[0], axisA[1] - axisB[1]); const H = Math.hypot(axisB[0] - axisA[0], axisB[1] - axisA[1]);
  const wT = width(0.185, 0.125) * S * wide, wB = width(wear === 'dress' || wear === 'raincoat' ? 0.235 : 0.172, 0.135) * S * (wide * 1.0) * (c.belly ? 1.14 : 1);
  const drawTorso = () => { g.save(); g.translate(axisA[0], axisA[1]); g.rotate(an); const T = () => { g.beginPath(); g.moveTo(-wB, 0); g.bezierCurveTo(-wB * 1.02, -H * 0.4, -wT * (c.belly ? 1.12 : 1.0), -H * 0.55, -wT, -H * 0.8); g.quadraticCurveTo(-wT * 0.98, -H * 1.0, -wT * 0.42, -H * 1.035); g.lineTo(wT * 0.42, -H * 1.035); g.quadraticCurveTo(wT * 0.98, -H, wT, -H * 0.8); g.bezierCurveTo(wT * (c.belly ? 1.12 : 1.0), -H * 0.55, wB * 1.02, -H * 0.4, wB, 0); g.quadraticCurveTo(0, H * 0.045, -wB, 0); g.closePath(); };
    T(); ink(top); g.save(); T(); g.clip(); // cloth: soft worn patches + folds
    const front = ct > -0.12, cx = st * 0.115 * S;
    for (const [x, y, w, h, a] of [[-0.35, -0.72, 0.5, 0.13, 0.1], [0.2, -0.36, 0.62, 0.16, 0.08], [-0.5, -0.2, 0.3, 0.12, 0.07]]) { g.beginPath(); g.ellipse(x * wT + cx * 0.4, y * H, w * wT, h * H, 0.2, 0, 7); g.fillStyle = `rgba(255,255,240,${a})`; g.fill(); }
    g.fillStyle = 'rgba(10,12,20,.16)'; g.beginPath(); g.ellipse(-wT * 1.05, -H * 0.4, wT * 0.42, H * 0.8, 0, 0, 7); g.fill();
    if (front) { const zx = y => cx * (1 - 0.15 * y);
      if (['jacket', 'raincoat', 'hoodie', 'vest', 'uniform', 'shirt', 'suit'].includes(wear)) { if (wear === 'suit') { g.beginPath(); g.moveTo(zx(0) - 0.055 * S, -H * 1.04); g.lineTo(zx(0), -H * 0.52); g.lineTo(zx(0) + 0.055 * S, -H * 1.04); g.closePath(); ink('#ecebe2', lw * 0.7); g.beginPath(); g.moveTo(zx(0) - 0.012 * S, -H * 0.96); g.lineTo(zx(0) + 0.012 * S, -H * 0.96); g.lineTo(zx(0) + 0.016 * S, -H * 0.62); g.lineTo(zx(0), -H * 0.56); g.lineTo(zx(0) - 0.016 * S, -H * 0.62); g.closePath(); ink(L.accent || '#8c2a2a', lw * 0.6); g.beginPath(); g.moveTo(zx(0), -H * 0.52); g.lineTo(zx(0), 0); thin(INK, 0.7); }
        else if (wear !== 'hoodie') { g.beginPath(); g.moveTo(zx(0), -H * 1.03); g.quadraticCurveTo(cx * 1.08, -H * 0.5, zx(0), H * 0.03); thin(INK, 0.7); }
        if (wear === 'shirt' || wear === 'uniform') for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(cx + 0.012 * S, -H * (0.86 - i * 0.18), 0.0055 * S, 0, 7); g.fillStyle = INK; g.fill(); }
        for (const s of [-1, 1]) { const qx = (s * 0.092 * ct + 0.1 * st) * S; if (wear === 'uniform' || wear === 'shirt') { if (s > 0 || wear === 'uniform') { g.beginPath(); g.rect(qx - 0.036 * S * Math.abs(ct), -H * 0.74, 0.072 * S * Math.abs(ct), 0.066 * S); thin(INK, 0.55); } } else if (wear !== 'suit') { g.beginPath(); g.moveTo(qx - 0.03 * S * ct, -H * 0.3); g.lineTo(qx + 0.03 * s * S * ct, -H * 0.16); thin(INK, 0.65); } } }
      if (wear === 'hoodie') { g.beginPath(); g.moveTo(cx - 0.1 * S * ct, -H * 0.12); g.lineTo(cx - 0.065 * S * ct, -H * 0.38); g.lineTo(cx + 0.065 * S * ct, -H * 0.38); g.lineTo(cx + 0.1 * S * ct, -H * 0.12); thin(INK, 0.65); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 0.022 * S, -H * 0.98); g.lineTo(cx + s * 0.026 * S, -H * 0.76); thin('#e8e4d6', 0.8); } }
      if (wear === 'apron') { g.beginPath(); g.moveTo(cx - 0.075 * S * ct, -H * 0.86); g.lineTo(cx + 0.075 * S * ct, -H * 0.86); g.lineTo(cx + 0.14 * S * ct, -H * 0.5); g.lineTo(cx + 0.15 * S * ct, H * 0.02); g.lineTo(cx - 0.15 * S * ct, H * 0.02); g.lineTo(cx - 0.14 * S * ct, -H * 0.5); g.closePath(); ink(L.accent || '#d9d0b4', lw * 0.8); }
      if (L.badge) { g.beginPath(); g.arc((-0.085 * ct + 0.1 * st) * S, -H * 0.66, 0.02 * S, 0, 7); ink(L.badge, lw * 0.5); } }
    if (L.stripes) { for (let i = 0; i < 5; i++) { g.fillStyle = L.stripes; g.fillRect(-wT * 1.2, -H * (0.92 - i * 0.19), wT * 2.4, H * 0.07); } }
    if (L.reflective || c.vest) { for (const y of [0.52, 0.3]) { g.fillStyle = '#e4e6da'; g.fillRect(-wT * 1.3, -H * y, wT * 2.6, H * 0.075); g.beginPath(); g.moveTo(-wT * 1.3, -H * y); g.lineTo(wT * 1.3, -H * y); thin(INK, 0.45); g.beginPath(); g.moveTo(-wT * 1.3, -H * (y - 0.075)); g.lineTo(wT * 1.3, -H * (y - 0.075)); thin(INK, 0.45); } }
    if (L.belt !== false && hem > -0.1 && !['hoodie', 'tshirt'].includes(wear)) { g.beginPath(); g.moveTo(-wB * 1.1, -H * 0.085); g.quadraticCurveTo(0, -H * 0.05, wB * 1.1, -H * 0.085); thin(INK, 0.6); }
    if (c.bag && c.bag !== 'none') { for (const s of [-1, 1]) { const qx = (s * 0.1 * ct + 0.09 * st) * S; if (ct > -0.1) { g.beginPath(); g.moveTo(qx * 0.9, -H * 1.05); g.quadraticCurveTo(qx * 1.25, -H * 0.7, (s * 0.15 * ct) * S, -H * 0.34); g.strokeStyle = INK; g.lineWidth = 0.034 * S; g.stroke(); g.strokeStyle = shade(c.bagColor || '#33373b', 0.12); g.lineWidth = 0.02 * S; g.stroke(); } } }
    if (c.sling) { g.beginPath(); g.moveTo((-0.13 * ct) * S, -H * 1.02); g.lineTo((0.17 * ct + 0.05 * st) * S, -H * 0.1); g.strokeStyle = INK; g.lineWidth = 0.034 * S; g.stroke(); g.strokeStyle = c.sling === true ? '#5a4630' : c.sling; g.lineWidth = 0.02 * S; g.stroke(); }
    g.restore();
    // collar / hood / scarf
    if (['jacket', 'shirt', 'uniform', 'raincoat', 'suit'].includes(wear)) { g.beginPath(); const w = width(0.075, 0.07) * S; g.moveTo(-w, -H * 1.05); if (ct > -0.12) { g.lineTo(-w * 0.9 + cx * 0.3, -H * 0.93); g.lineTo(cx * 0.8, -H * 0.99); g.lineTo(w * 0.9 + cx * 0.3, -H * 0.93); } else g.quadraticCurveTo(0, -H * 0.96, w, -H * 1.05); g.lineTo(w, -H * 1.05); g.closePath(); ink(shade(top, 0.12), lw * 0.8); }
    if (wear === 'hoodie' || L.hood) { g.beginPath(); g.ellipse(-st * 0.05 * S, -H * 1.02, width(0.125, 0.12) * S, 0.05 * S, 0, 0, 7); ink(shade(top, -0.12)); }
    const sc = c.scarf || L.scarf; if (sc) { g.beginPath(); g.ellipse(0, -H * 1.03, width(0.1, 0.1) * S, 0.04 * S, 0, 0, 7); ink(sc); const sx = (0.06 * ct + 0.05 * st) * S; g.beginPath(); g.moveTo(sx - 0.03 * S, -H * 1.0); g.lineTo(sx + 0.03 * S, -H * 1.0); g.lineTo(sx + 0.035 * S, -H * 0.62); g.lineTo(sx - 0.025 * S, -H * 0.64); g.closePath(); ink(sc, lw * 0.8); }
    g.restore(); };
  // ---- backpack
  const drawBag = () => { if (!c.bag || c.bag === 'none') return; const big = c.bag === 'carrier', col = c.bagColor || (big ? '#2b2e31' : '#5d6468'); const bh = big ? 0.72 : 0.44, bw = big ? 0.34 : 0.31, bd = big ? 0.2 : 0.16; g.save(); g.translate(axisA[0], axisA[1]); g.rotate(an); const cx = -st * (0.12 + bd / 2) * S, w = width(bw / 2, bd / 2) * S, y0 = -H * (big ? 0.03 : 0.2), y1 = y0 - bh * S;
    if (big) { g.beginPath(); g.roundRect(cx - w * 0.92, y1 - 0.09 * S, w * 1.84, 0.13 * S, 0.055 * S); ink(shade(col, 0.14)); }
    g.beginPath(); g.roundRect(cx - w, y1, w * 2, y0 - y1, 0.05 * S); ink(col); 
    if (ct < 0.2) { const k = Math.abs(ct); g.beginPath(); g.roundRect(cx - w * 0.66 * k, y0 - bh * 0.4 * S, w * 1.32 * k, bh * 0.3 * S, 0.03 * S); ink(shade(col, 0.1), lw * 0.7); for (const y of [0.52, 0.76]) { g.beginPath(); g.moveTo(cx - w, y0 - bh * y * S); g.lineTo(cx + w, y0 - bh * y * S); g.strokeStyle = '#8f9596'; g.lineWidth = 0.014 * S; g.stroke(); } if (big) for (const s of [-0.72, 0.72]) { g.beginPath(); g.moveTo(cx + s * w, y0 - 0.06 * S); g.lineTo(cx + s * w, y1 + 0.05 * S); g.strokeStyle = '#8f9596'; g.lineWidth = 0.012 * S; g.stroke(); } }
    else { g.beginPath(); g.moveTo(cx - w, y0 - bh * 0.55 * S); g.lineTo(cx + w, y0 - bh * 0.55 * S); thin('#8f9596', 1); } g.restore(); };
  // ---- skirt / dress lower part
  const drawSkirt = () => { if (!(wear === 'dress' || L.legs === 'skirt' || L.legs === 'sarong')) return; const a = px(root), f1 = px(legR[2]), f2 = px(legL[2]), w0 = width(0.16, 0.13) * S * wide; const l = Math.min(f1[0], f2[0]), r = Math.max(f1[0], f2[0]), yb = Math.max(f1[1], f2[1]) - 0.0 * S, pad = 0.085 * S;
    const kn1 = px(legR[1]), kn2 = px(legL[1]); const sit = P.hip < 0.6; g.beginPath(); g.moveTo(a[0] - w0, a[1] - 0.03 * S); if (sit) { const kx = Math.abs(kn1[0] - a[0]) > Math.abs(kn2[0] - a[0]) ? kn1[0] : kn2[0], ky = Math.min(kn1[1], kn2[1]) - 0.08 * S; if (kx > a[0]) { g.lineTo(a[0] + w0 * 0.6, a[1] - 0.05 * S); g.lineTo(kx, ky); g.lineTo(r + pad, yb); g.lineTo(l - pad * 0.6, yb); g.lineTo(kx - 0.13 * S, a[1] + 0.09 * S); g.lineTo(a[0] - w0, a[1] + 0.09 * S); } else { g.lineTo(a[0] + w0, a[1] - 0.03 * S); g.lineTo(a[0] + w0, a[1] + 0.09 * S); g.lineTo(kx + 0.13 * S, a[1] + 0.09 * S); g.lineTo(r + pad * 0.6, yb); g.lineTo(l - pad, yb); g.lineTo(kx, ky); } } else { g.lineTo(a[0] + w0, a[1] - 0.03 * S); g.quadraticCurveTo(a[0] + w0 * 1.2, a[1] + 0.3 * S, Math.max(r + pad, a[0] + w0), yb); g.quadraticCurveTo((l + r) / 2, yb + 0.03 * S, Math.min(l - pad, a[0] - w0), yb); g.quadraticCurveTo(a[0] - w0 * 1.2, a[1] + 0.3 * S, a[0] - w0, a[1] - 0.03 * S); } g.closePath(); ink(wear === 'dress' ? top : bottom);
    for (const s of [-0.4, 0.15, 0.55]) { g.beginPath(); g.moveTo(a[0] + s * w0, a[1] + 0.12 * S); g.lineTo((l + r) / 2 + s * w0 * 1.3, yb - 0.05 * S); thin('rgba(15,15,10,.35)', 0.5); } };

  // ---- head: a sphere whose hairline and features are projected, so it can turn freely
  const drawHead = () => { const R = 0.168, hc = px(toBody(V(0, 0.235, 0.012 + Math.max(0, P.headPitch) * 0.05))), r = R * S; const hy = theta + P.twist + P.headYaw, hp = P.headPitch + P.lean * 0.55;
    const dir = (yaw, pit) => { let p = V(Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit)); p = rotX(p, hp); return rotY(p, hy); };
    const at = (yaw, pit) => { const p = dir(yaw, pit); return [p[0] * r, -p[1] * r * 1.04, p[2]]; }; const cf = Math.cos(hy), sf = Math.sin(hy);
    // neck
    const nb = px(toBody(V(0, -0.01, 0.005))); g.fillStyle = INK; g.beginPath(); seg(nb, hc, 0.058 * S, 0.058 * S); g.fill(); g.fillStyle = shade(skin, -0.1); g.beginPath(); seg(nb, hc, 0.043 * S, 0.043 * S); g.fill();
    g.save(); g.translate(hc[0], hc[1]); g.rotate(P.headRoll * (cf >= 0 ? 1 : -1) + P.tilt * -1);
    const style = L.hairstyle || 'short', hat = c.hat, hatC = c.hatColor || '#3a3f42'; const hijab = style === 'hijab'; const headC = () => { g.beginPath(); g.ellipse(0, 0, r, r * 1.04, 0, 0, 7); };
    // things behind the head
    if (style === 'ponytail' && cf > -0.3) { const q = at(Math.PI, 0.35); const sw = Math.sin(A.t * 3 + A.ph) * 0.01 * S; g.beginPath(); g.moveTo(q[0], q[1]); g.quadraticCurveTo(q[0] - sf * 0.16 * S, q[1] + 0.03 * S, q[0] - sf * 0.13 * S + sw, q[1] + 0.26 * S); g.quadraticCurveTo(q[0] - sf * 0.04 * S, q[1] + 0.16 * S, q[0], q[1]); ink(hair); }
    if (style === 'bun') { const q = at(Math.PI, 0.75); g.beginPath(); g.arc(q[0] * 1.15, q[1] * 1.15, 0.065 * S, 0, 7); ink(hair); }
    if (hijab) { const col = L.hijab || '#5b7a80', w = width(0.2, 0.2) * S; g.beginPath(); g.moveTo(-w, 0); g.quadraticCurveTo(-w * 1.15, 0.2 * S, -w * 1.15, 0.33 * S); g.quadraticCurveTo(0, 0.42 * S, w * 1.15, 0.33 * S); g.quadraticCurveTo(w * 1.15, 0.2 * S, w, 0); g.closePath(); ink(col); g.beginPath(); g.ellipse(0, 0, r * 1.09, r * 1.11, 0, 0, 7); ink(col); }
    const ear = s => { const p = at(s * Math.PI / 2, -0.05); if (p[2] > -0.25 && !hijab && style !== 'long' && style !== 'bob') { g.beginPath(); g.ellipse(p[0] * 1.03, p[1], r * (0.13 + 0.12 * Math.max(0, p[2])), r * 0.2, 0, 0, 7); ink(skin, lw * 0.9); if (p[2] > 0.3) { g.beginPath(); g.arc(p[0] * 1.03, p[1], r * 0.1, -1.6, 1.4); thin(INK, 0.5); } } };
    for (const s of [-1, 1]) if (at(s * Math.PI / 2, 0)[2] <= 0.3) ear(s);
    // skull: hair colour, then the face area on top
    if (!hijab) { if (style === 'curly' || style === 'messy') { g.beginPath(); const n = style === 'curly' ? 15 : 9; for (let i = 0; i <= n * 2; i++) { const a = Math.PI * (0.92 + 1.16 * i / (n * 2)); const rr = r * (i % 2 ? 1.17 : 1.04); const x = Math.cos(a) * rr, y = Math.sin(a) * rr * 1.03; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.lineTo(r * 0.8, r * 0.3); g.lineTo(-r * 0.8, r * 0.3); g.closePath(); ink(hair); }
      headC(); ink(style === 'bald' ? skin : hair); if (style !== 'bald') { g.save(); headC(); g.clip(); g.strokeStyle = 'rgba(255,255,245,.13)'; g.lineWidth = lw * 0.6; for (let i = 0; i < 16; i++) { const y = -Math.PI + i * 0.42 + 0.2; const a = at(y, 1.25), b = at(y, 0.1); if (b[2] > 0 || a[2] > 0) { g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo((a[0] + b[0]) * 0.62, (a[1] + b[1]) * 0.62, b[0], b[1]); g.stroke(); } } if (L.gray) { for (let i = 0; i < 40; i++) { const p = at(hash(i + 'g') * 6.3, hash(i + 'h') * 1.4 - 0.1); if (p[2] > 0.05) { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] + 0.004 * S, p[1] + 0.012 * S); g.strokeStyle = 'rgba(240,240,232,.7)'; g.lineWidth = lw * 0.5; g.stroke(); } } } g.restore(); } }
    if (style !== 'bald' || hijab) { const pts = [], N = 48; let any = false; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; const u = Math.sin(a), v = Math.cos(a); // hairline: wide jaw, fringe on top
        let yaw = u * (hijab ? 0.98 : v < 0 ? 1.22 + 0.62 * Math.min(1, -v * 2.2) * clamp(cf * 2.5 + 0.4, 0, 1) : 1.22), pit = -0.12 + v * (v > 0 ? (hijab ? 0.72 : 0.62) : 1.3); if (!hijab && style === 'side' && v > 0) pit += u * 0.22; if (style === 'fringe' && v > 0) pit -= 0.2; 
        let p = at(yaw, clamp(pit, -1.5, 1.5)); if (p[2] < 0) { const l = Math.hypot(p[0], p[1] / 1.04) || 1; p = [p[0] / l * r, p[1] / l * r, p[2]]; } else any = true; pts.push(p); }
      if (any && at(0, -0.1)[2] > -0.12) { g.save(); headC(); if (!hijab) g.clip(); g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = skin; g.fill(); thin(INK, 0.75); g.restore(); if (!hijab) { headC(); thin(INK, 1); } } }
    for (const s of [-1, 1]) if (at(s * Math.PI / 2, 0)[2] > 0.3) ear(s);
    // ---- features
    const F = A.face, vis = at(0, -0.1)[2] > -0.35; if (vis && F !== 'blank') { g.save(); headC(); g.clip();
      const blot = at(0.25, -0.3); g.beginPath(); g.ellipse(blot[0], blot[1], r * 0.42, r * 0.38, 0, 0, 7); g.fillStyle = 'rgba(120,110,80,.07)'; g.fill();
      if (L.stubble || L.beard) { for (let i = 0; i < (L.beard ? 0 : 60); i++) { const p = at((hash(i + 's') - 0.5) * 2, -0.35 - hash(i + 'q') * 0.7); if (p[2] > 0.1) { g.beginPath(); g.arc(p[0], p[1], 0.0022 * S, 0, 7); g.fillStyle = 'rgba(40,38,32,.55)'; g.fill(); } } if (L.beard) { g.beginPath(); for (let i = 0; i <= 20; i++) { const u = -1.15 + i / 20 * 2.3; const p = at(u, -0.38 - 0.1 * Math.cos(u * 2.7)); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.lineTo(r * 1.2, r * 1.3); g.lineTo(-r * 1.2, r * 1.3); g.closePath(); g.fillStyle = L.beard === true ? hair : L.beard; g.fill(); thin(INK, 0.6); } }
      const mood = { neutral: [0, 0], smile: [0.04, -1], happy: [0.06, -1], sad: [0.0, 1], angry: [-0.02, 0.6], shock: [0.12, 0], scared: [0.1, 0.8], tired: [-0.02, 0.5], suspicious: [0, 0.2], smug: [0.02, -0.6], cry: [0.03, 1], laugh: [0.08, -1], confused: [0.03, 0.3] }[F] || [0, 0];
      for (const s of [-1, 1]) { const e = at(s * 0.36, 0.03); if (e[2] < 0.12) continue; const fx = clamp(e[2] * 1.05, 0.3, 1), w = r * 0.13 * fx; g.save(); g.translate(e[0], e[1]);
        const closed = A.blink || F === 'happy' || F === 'laugh' || F === 'sleep'; const big = F === 'shock' || F === 'scared' ? 1.5 : 1; const half = F === 'tired' || F === 'suspicious' || F === 'smug';
        if (closed) { g.beginPath(); if (F === 'happy' || F === 'laugh') { g.moveTo(-w * 0.9, r * 0.03); g.quadraticCurveTo(0, -r * 0.13, w * 0.9, r * 0.03); } else { g.moveTo(-w * 0.9, 0); g.quadraticCurveTo(0, r * 0.05, w * 0.9, 0); } thin(INK, 0.95); }
        else { const hh = r * 0.125 * big; g.beginPath(); g.ellipse(0, 0, w * big * 0.98, hh, 0, 0, 7); g.fillStyle = '#fbfaf2'; g.fill(); thin(INK, 0.7); g.save(); g.clip(); const lx = clamp((A.eyeX || 0), -1, 1) * w * 0.4, ly = clamp(A.eyeY || 0, -1, 1) * hh * 0.35; g.beginPath(); g.arc(lx, ly, r * 0.076 * (big > 1 ? 0.75 : 1), 0, 7); g.fillStyle = INK; g.fill(); g.beginPath(); g.arc(lx + r * 0.02, ly - r * 0.022, r * 0.018, 0, 7); g.fillStyle = '#fff'; g.fill(); if (half) { g.fillStyle = shade(skin, -0.08); g.fillRect(-w * 2, -hh * 1.2, w * 4, hh * 1.05); g.beginPath(); g.moveTo(-w * 1.5, -hh * 0.15); g.lineTo(w * 1.5, -hh * 0.15); thin(INK, 0.8); } g.restore(); }
        if (F === 'tired' || F === 'sad' || L.old) { g.beginPath(); g.moveTo(-w * 0.8, r * 0.19); g.quadraticCurveTo(0, r * 0.25, w * 0.8, r * 0.18); thin('rgba(20,20,14,.5)', 0.5); }
        if (F === 'cry') { const ty = ((A.t * 0.9 + (s > 0 ? 0.5 : 0)) % 1); g.beginPath(); g.ellipse(0, r * (0.18 + ty * 0.7), r * 0.045, r * 0.075, 0, 0, 7); ink('#a9cfe0', lw * 0.5); }
        // brow
        const bi = { angry: 0.42, sad: -0.4, scared: -0.36, cry: -0.42, tired: -0.2, suspicious: s > 0 ? 0.3 : -0.05, confused: s > 0 ? -0.3 : 0.18, smug: s > 0 ? -0.2 : 0.1 }[F] ?? 0.02; const by = -r * (0.235 + mood[0] * 0.8 + (A.mouth > 0.6 ? 0.025 : 0)); g.save(); g.translate(0, by); g.rotate(bi * s); g.beginPath(); g.moveTo(-w * 1.05, 0); g.quadraticCurveTo(0, -r * 0.045, w * 1.05, 0); g.strokeStyle = L.gray ? '#6e6c66' : hair === '#1b1a18' ? INK : shade(hair, -0.3); g.lineWidth = lw * (L.brow || 1.25); g.stroke(); g.restore(); g.restore(); }
      const n = at(0.02, -0.14); if (n[2] > 0.0) { g.beginPath(); const d = sf >= 0 ? 1 : -1; g.moveTo(n[0] - r * 0.01 * d, n[1] - r * 0.04); g.quadraticCurveTo(n[0] + r * 0.07 * d, n[1] + r * 0.05, n[0] - r * 0.02 * d, n[1] + r * 0.055); thin(INK, 0.6); }
      const m = at(0.0, -0.46); if (m[2] > 0.05) { const w = r * 0.19 * clamp(m[2] * 1.15, 0.35, 1), cv = mood[1]; const open = Math.max(A.mouth, F === 'shock' ? 0.8 : F === 'laugh' ? 0.75 : F === 'scared' ? 0.4 : 0); g.beginPath(); if (open > 0.12) { if (cv < 0) { g.moveTo(m[0] - w * 1.05, m[1] - r * 0.02); g.quadraticCurveTo(m[0], m[1] + r * 0.02, m[0] + w * 1.05, m[1] - r * 0.02); g.quadraticCurveTo(m[0], m[1] + r * (0.1 + 0.22 * open), m[0] - w * 1.05, m[1] - r * 0.02); } else g.ellipse(m[0], m[1], w * (0.75 - open * 0.15), r * (0.035 + 0.1 * open), 0, 0, 7); g.fillStyle = '#4a1f1c'; g.fill(); thin(INK, 0.85); } else { g.moveTo(m[0] - w, m[1] + cv * r * 0.045); g.quadraticCurveTo(m[0] + (F === 'smug' ? w * 0.5 : 0), m[1] - cv * r * 0.075, m[0] + w, m[1] + (F === 'smug' ? -r * 0.06 : cv * r * 0.045)); thin(INK, 0.9); } 
        if (L.mustache) { g.beginPath(); g.moveTo(m[0] - w * 1.25, m[1] - r * 0.05); g.quadraticCurveTo(m[0], m[1] - r * 0.22, m[0] + w * 1.25, m[1] - r * 0.05); g.quadraticCurveTo(m[0], m[1] - r * 0.09, m[0] - w * 1.25, m[1] - r * 0.05); g.fillStyle = hair; g.fill(); } if (L.lips) { g.beginPath(); g.ellipse(m[0], m[1] + r * 0.02, w * 0.55, r * 0.045, 0, 0, 7); g.fillStyle = '#a8443e'; if (open <= 0.12) g.fill(); } }
      if (L.old) for (const s of [-1, 1]) { const a = at(s * 0.3, -0.3), b = at(s * 0.42, -0.55); if (a[2] > 0.1) { g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(a[0] + s * r * 0.08, (a[1] + b[1]) / 2, b[0], b[1]); thin('rgba(20,20,14,.55)', 0.5); } }
      if (['happy', 'laugh', 'shy'].includes(F)) for (const s of [-1, 1]) { const p = at(s * 0.62, -0.25); if (p[2] > 0.2) { g.beginPath(); g.ellipse(p[0], p[1], r * 0.12, r * 0.07, 0, 0, 7); g.fillStyle = 'rgba(200,90,70,.25)'; g.fill(); } }
      g.restore();
      if (L.glasses) { const q = [at(-0.36, 0.03), at(0.36, 0.03)]; for (const p of q) if (p[2] > 0.1) { g.beginPath(); g.ellipse(p[0], p[1], r * 0.23 * clamp(p[2] * 1.05, 0.35, 1), r * 0.215, 0, 0, 7); g.fillStyle = 'rgba(210,235,240,.18)'; g.fill(); thin(INK, 1.05); } if (q[0][2] > 0.1 && q[1][2] > 0.1) { g.beginPath(); g.moveTo(q[0][0] + r * 0.2, q[0][1]); g.lineTo(q[1][0] - r * 0.2, q[1][1]); thin(INK, 1); } } }
    else if (vis && F === 'blank') { const b = at(0.1, -0.15); g.save(); headC(); g.clip(); g.beginPath(); g.ellipse(b[0], b[1], r * 0.5, r * 0.56, 0, 0, 7); g.fillStyle = 'rgba(150,120,80,.13)'; g.fill(); g.restore(); }
    // ---- long hair from behind
    if ((style === 'long' || style === 'bob') && cf <= 0) { const l = style === 'long' ? 0.24 : 0.09; g.beginPath(); const w = width(0.178, 0.15) * S; g.moveTo(-w * 0.95, -0.03 * S); g.lineTo(-w * 0.95, r + l * S); g.quadraticCurveTo(0, r + l * S * 1.15, w * 0.95, r + l * S); g.lineTo(w * 0.95, -0.03 * S); ink(hair); g.fillStyle = hair; g.fillRect(-w * 0.9, -0.05 * S, w * 1.8, 0.04 * S); }
    // ---- headwear
    const brim = (y, w, h, col) => { g.beginPath(); g.ellipse(sf * 0.02 * S, y * S, w * S, h * S * (1 + Math.max(-0.5, hp) * 2.2), 0, 0, 7); ink(col); };
    const dome = (y, k, col, top = 1.1) => { g.beginPath(); g.moveTo(-r * k, y * S); g.bezierCurveTo(-r * k, -r * top * 1.28, r * k, -r * top * 1.28, r * k, y * S); g.quadraticCurveTo(0, y * S + 0.035 * S * (1 + hp * 2), -r * k, y * S); g.closePath(); ink(col); };
    if (hat === 'cap') { const vx = sf * 0.15 * S; if (cf < 0) { g.beginPath(); g.ellipse(vx, -0.055 * S, width(0.1, 0.12) * S, 0.024 * S, 0, 0, 7); ink(shade(hatC, -0.2)); } dome(-0.055, 1.05, hatC); if (cf >= 0) { g.beginPath(); g.ellipse(vx, -0.05 * S + cf * 0.012 * S, width(0.12, 0.12) * S, (0.02 + 0.02 * cf) * S, 0, 0, 7); ink(shade(hatC, -0.18)); } }
    if (hat === 'beanie') { dome(-0.045, 1.06, hatC, 1.14); g.beginPath(); g.roundRect(-r * 1.07, -0.085 * S, r * 2.14, 0.06 * S, 0.02 * S); ink(shade(hatC, 0.12)); }
    if (hat === 'bucket' || hat === 'straw') { brim(-0.07, hat === 'straw' ? 0.29 : 0.24, 0.045, hatC); dome(-0.08, 0.92, hatC, 1.06); g.beginPath(); g.moveTo(-r * 0.9, -0.1 * S); g.quadraticCurveTo(0, -0.07 * S, r * 0.9, -0.1 * S); g.strokeStyle = c.hatBand || shade(hatC, -0.45); g.lineWidth = 0.022 * S; g.stroke(); }
    if (hat === 'caping') { g.beginPath(); g.moveTo(-0.32 * S, -0.03 * S); g.quadraticCurveTo(-0.1 * S, -0.16 * S, 0, -0.27 * S); g.quadraticCurveTo(0.1 * S, -0.16 * S, 0.32 * S, -0.03 * S); g.quadraticCurveTo(0, 0.03 * S, -0.32 * S, -0.03 * S); ink(c.hatColor || '#c9ab6b'); for (const s of [-0.5, 0, 0.5]) { g.beginPath(); g.moveTo(0, -0.27 * S); g.lineTo(s * 0.4 * S, -0.01 * S); thin('rgba(30,25,10,.4)', 0.5); } }
    if (hat === 'helmet') { dome(0.0, 1.17, hatC, 1.22); g.beginPath(); g.moveTo(-r * 1.17, -0.005 * S); g.lineTo(-r * 1.1, 0.075 * S); g.quadraticCurveTo(-r * 0.95, 0.1 * S, -r * 0.86, 0.03 * S); thin(INK, 1); if (cf > -0.2) { g.beginPath(); g.ellipse(sf * 0.08 * S, -0.0 * S, width(0.17, 0.13) * S, 0.02 * S, 0, 0, 7); ink(shade(hatC, -0.25)); } }
    if (hat === 'hardhat') { brim(-0.06, 0.215, 0.03, hatC); dome(-0.065, 1.03, hatC, 1.13); g.beginPath(); g.moveTo(sf * 0.03 * S, -r * 1.12); g.lineTo(sf * 0.03 * S, -0.06 * S); g.strokeStyle = INK; g.lineWidth = lw * 1.8; g.stroke(); }
    if (hat === 'peci') { g.beginPath(); g.moveTo(-r * 0.99, -0.055 * S); g.lineTo(-r * 0.88, -r * 1.2); g.quadraticCurveTo(0, -r * 1.3, r * 0.88, -r * 1.2); g.lineTo(r * 0.99, -0.055 * S); g.quadraticCurveTo(0, -0.03 * S, -r * 0.99, -0.055 * S); ink(c.hatColor || '#1e1e22'); }
    if (hat === 'hood') { g.beginPath(); g.ellipse(0, 0, r * 1.2, r * 1.24, 0, 0, 7); const f = at(0, -0.1); g.ellipse(f[0] * 0.5, f[1] * 0.5 + r * 0.05, r * 0.82 * Math.max(0.35, Math.abs(cf)), r * 0.88, 0, 0, 7, true); if (cf > 0) { g.fillStyle = top; g.fill('evenodd'); thin(INK, 1); } else { g.beginPath(); g.ellipse(0, 0, r * 1.2, r * 1.24, 0, 0, 7); ink(top); } }
    if (c.headlamp) { g.beginPath(); g.moveTo(-r * 1.02, -0.07 * S); g.quadraticCurveTo(0, -0.04 * S, r * 1.02, -0.07 * S); g.strokeStyle = INK; g.lineWidth = 0.03 * S; g.stroke(); const q = at(0, 0.42); if (q[2] > -0.1) { g.beginPath(); g.arc(q[0], q[1], 0.03 * S, 0, 7); ink('#fff2b8'); } }
    A.headPx = [hc[0], hc[1], r]; g.restore(); };

  const hairBack = () => { const style = L.hairstyle; if (style !== 'long' && style !== 'bob') return; const cf = Math.cos(theta + P.twist + P.headYaw), sf = Math.sin(theta + P.twist + P.headYaw), hc = px(toBody(V(0, 0.235, 0.012))), r = 0.168 * S; g.save(); g.translate(hc[0], hc[1]); g.rotate(P.headRoll * (cf >= 0 ? 1 : -1) - P.tilt);
    if (style === 'long' || style === 'bob') { const l = style === 'long' ? 0.24 : 0.09; g.beginPath(); const bx = -sf * 0.035 * S, w = width(0.185, 0.15) * S; g.moveTo(bx - w, -0.02 * S); g.quadraticCurveTo(bx - w * 1.08, r + l * S * 0.6, bx - w * 0.8, r + l * S); g.quadraticCurveTo(bx, r + l * S * 1.08, bx + w * 0.8, r + l * S); g.quadraticCurveTo(bx + w * 1.08, r + l * S * 0.6, bx + w, -0.02 * S); g.closePath(); if (cf > 0) ink(hair); }
    g.restore(); };
  // ---- paint order from depth
  const z = p => view(p)[2]; const items = [];
  items.push([z(mix3(legR[0], legR[2], 0.4)) - 0.02 - (P.hip < 0.6 ? 0 : 0.1), () => drawLeg(legR, P.fr, -1)], [z(mix3(legL[0], legL[2], 0.4)) - 0.02 - (P.hip < 0.6 ? 0 : 0.1), () => drawLeg(legL, P.fl, 1)]);
  const tz = 0.0; if (P.hip < 0.6 || Math.abs(ct) > 0.2) { for (const it of items) if (P.hip >= 0.6) it[0] = Math.min(it[0], -0.04); }
  items.push([-0.35, hairBack], [tz, drawTorso], [P.hip < 0.6 ? 0.02 : -0.01, drawSkirt], [z(C) + 0.02 + (ct < -0.2 ? 0.0 : 0.01), drawHead]);
  items.push([ct < 0.15 ? 0.11 : -0.12, drawBag]);
  for (const [pts, s] of [[armR, -1], [armL, 1]]) { const d = Math.max(z(pts[2]), z(pts[0])) * 0.6 + z(pts[1]) * 0.4, up = pts[2][1] > C[1] + 0.05; items.push([Math.abs(ct) > 0.5 && z(pts[2]) > -0.12 ? 0.04 + (up ? 0.1 : 0) : d + (d > 0 ? 0.03 + (up ? 0.1 : 0) : -0.03), () => drawArm(pts, s)]); }
  items.sort((a, b) => a[0] - b[0]); for (const i of items) i[1]();
  // soft light from above
  g.save(); g.globalCompositeOperation = 'source-atop'; const gr = g.createLinearGradient(0, oy - 1.75 * S, 0, oy); gr.addColorStop(0, 'rgba(255,252,225,.05)'); gr.addColorStop(0.5, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(18,20,16,.26)'); g.fillStyle = gr; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.restore();
  const hw = add(C, chestOf(V(0, 0.235, 0))); return { head: view(hw), headY: hw[1] * scaleC, handR: armR[2], handL: armL[2], chest: C };
}
