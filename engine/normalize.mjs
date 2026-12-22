// Fills in everything the author left out (timing, cast, locations) so renderer and sound agree on the same numbers.
const len = s => String(s).replace(/\[\[|\]\]/g, '').length;
export const CPS = 26;
export function normalize(story) {
  const st = structuredClone(story), cast = st.cast || {}, locs = st.locations || {}; const errs = [];
  const fix = (s, n) => {
    if (s.loc) { const L = locs[s.loc]; if (!L) errs.push(`scene ${n}: location "${s.loc}" does not exist`); else { const { props = [], ...r } = L; for (const k in r) s[k] ??= structuredClone(r[k]); s.props = [...structuredClone(props), ...(s.props || [])]; } }
    s.characters = (s.characters || []).map(c => { if (typeof c === 'string') c = { id: c }; const b = cast[c.id] || {}; return { ...structuredClone(b), ...c, look: { ...(b.look || {}), ...(c.look || {}) } }; });
    for (const c of s.characters) { c.look ??= {}; for (const k of ['hairstyle', 'skin', 'glasses', 'stubble', 'beard', 'mustache']) if (c[k] !== undefined) c.look[k] ??= c[k]; if (c.walkTo) (c.moves ??= []).push({ to: c.walkTo, at: c.walkStart ?? 0, end: c.walkEnd }); if (c.pose === 'walk') delete c.pose; }
    let cur = 0.35; for (const b of s.bubbles || []) { if (!s.characters.some(c => c.id === b.who) && b.who && !s.split) errs.push(`scene ${n}: bubble speaker "${b.who}" is not in the scene`); b.cps ??= st.typeSpeed || CPS; if (b.at == null) b.at = +cur.toFixed(2); b.type_dur = len(b.text) / b.cps; b.dur ??= +(b.type_dur + Math.max(0.95, len(b.text) * 0.036)).toFixed(2); b.dur = Math.max(b.dur, b.type_dur + 0.4); const sp = s.characters.find(c => c.id === b.who); b.tone ??= sp?.bubble || sp?.labelColor; cur = b.at + b.dur + 0.18; }
    for (const n of s.narrations || (s.narration_box ? [s.narration_box] : [])) { n.at ??= 0.15; n.dur ??= Math.max(2.2, len(n.text) * 0.055); cur = Math.max(cur, n.at + n.dur); } if (s.narration_box) s.narrations = [s.narration_box];
    return cur;
  };
  st.scenes = (st.scenes || []).filter(s => !s.skip).map((s, i) => { let cur = 0; if (s.split) { s.split.forEach(p => { cur = Math.max(cur, fix(p, i)); }); const all = []; s.bubbles?.length && (cur = Math.max(cur, fix(s, i))); } else cur = fix(s, i); if (s.duration == null) s.duration = +Math.max(cur + 0.35, s.insert ? 3 : 2.4, ...(s.insert?.messages || []).map(m => (m.at || 0) + 1.6)).toFixed(2); const pass = q => { q.duration = s.duration; for (const c of q.characters || []) for (const m of c.moves || []) { m.at ??= 0; m.end ??= s.duration; } }; pass(s); (s.split || []).forEach(pass); if (s.insert?.type === 'map' && !s.insert.places && s.insert.pins) s.insert.places = s.insert.pins.map((p, j) => ({ id: 'p' + j, name: p.label, x: p.x / 720, y: p.y / 1280 })), s.insert.route = s.insert.places.map(p => p.id); if (!s.insert && !s.split) s.set ??= 'village'; return s; });
  st.fps ??= 24; if (errs.length) { const e = new Error('Story problems:\n - ' + errs.join('\n - ')); e.list = errs; throw e; } return st;
}
