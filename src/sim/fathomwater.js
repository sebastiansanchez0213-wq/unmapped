// Fathom's water, and how you swim in it. You float well above the floor and pass over nearly everything on it; what must
// stay shut is shut by water that pushes: the Race round the islands, the cold current out of the trench, the heat over the
// boiling crack. Streams carry you on; chimneys throw you up, and while you are high the heat cannot reach you.
// walk() in primer.js does the moving; this says how fast, how slippery, and which way the water goes. No drawing, no input.

import * as L from './fathomlay.js';

const { FEET } = L, me = p => (p.fa ??= {});
export const HIGH = 156, UP = 104, HOT = 9; // ticks a chimney holds you up, how high, and how fast the heat blows you back
export const TUBE = 50, STREAM = 70; // half widths
const say = (p, text) => { p.notice = text; p.noticeId = (p.noticeId ?? 0) + 1; };

/** The nearest point of a line to (x, y): how far off, how far along, which way it goes there, and the way back to it. */
export function onLine(path, x, y) {
  let best = null, s = 0; for (let i = 1; i < path.length; i++) { const [a, b] = path[i - 1], [c, e] = path[i], ux = c - a, uy = e - b, n = Math.hypot(ux, uy), t = Math.max(0, Math.min(1, ((x - a) * ux + (y - b) * uy) / (n * n))), ox = a + ux * t - x, oy = b + uy * t - y, d = Math.hypot(ox, oy); if (!best || d < best.d) best = { d, s: s + n * t, dx: ux / n, dy: uy / n, ox, oy }; s += n; } best.left = s - best.s; return best;
}
const box = path => { const xs = path.map(q => q[0]), ys = path.map(q => q[1]); return [Math.min(...xs) - 90, Math.min(...ys) - 90, Math.max(...xs) + 90, Math.max(...ys) + 90]; };
const FLOWB = L.FLOWS.map(f => box(f.p)), STREAMB = L.STREAMS.map(s => box(s.p)), inBox = (b, x, y) => x > b[0] && x < b[2] && y > b[1] && y < b[3];

/** Out of the Race, most of it to the south: which way the water goes at (x, y) in the gully. */
export function race(x, y) { const u = (x - 7305) / 1065, v = (y - 3625) / 462 + 0.4; let a = Math.sign(u) * Math.abs(u) ** 3 * 4 / 1065, b = Math.sign(v) * Math.abs(v) ** 4 * 5 / 462 + (v < 0 ? -1 : 1) * 1e-4; const n = Math.hypot(a, b) || 1; a /= n; b /= n; return [a * 5.2 - (b > 0 ? 1.8 : 0), b * 5.2]; }

export const runs = (ws, i) => L.FLOWS[i].on(ws.gates) && !(i === 4 && ws.step < 2);
/** What the water does where you are: { k kind, vx, vy the push, own: how much of your own way is left to you, grip }. */
export function water(ws, p) {
  const x = p.x, y = p.y + FEET, f = p.fa ?? {}; if (f.mouth || x > 16000) return null;
  if (x > L.GULLY[0] - 60 && x < L.GULLY[2] + 60 && y > L.GULLY[1] - 160 && y < L.GULLY[3] + 260) {
    for (let i = 0; i < L.FLOWS.length; i++) { if (!runs(ws, i) || !inBox(FLOWB[i], x, y)) continue; const q = onLine(L.FLOWS[i].p, x, y); if (q.d > TUBE || q.left < 6) continue; const v = Math.min(7.5, 2.4 + q.s * 0.05), c = 0.09; return { k: 'flow', i, vx: q.dx * v + q.ox * c, vy: q.dy * v + q.oy * c, own: 0.35, grip: 0.12, s: q.s }; }
    if (L.inGully(x, y)) { const [a, b] = race(x, y); return { k: 'race', vx: a, vy: b, own: 0.4, grip: 0.25 }; }
  }
  if (ws.step < 6 && x > 8900 && L.inTrench(x, y)) return { k: 'cold', vx: -7, vy: 0, own: 0.3, grip: 0.25 };
  const r = L.rim(x, y); if (r < 70) { const e = 12, gx = L.rim(x + e, y) - L.rim(x - e, y), gy = L.rim(x, y + e) - L.rim(x, y - e), n = Math.hypot(gx, gy) || 1, v = (70 - r) * 0.075; return { k: 'edge', vx: gx / n * v, vy: gy / n * v, own: 0.8, grip: 0.12 }; }
  for (let i = 0; i < L.STREAMS.length; i++) { const s = L.STREAMS[i]; if (!inBox(STREAMB[i], x, y) || s.on && !s.on(ws)) continue; const q = onLine(s.p, x, y); if (q.d > STREAM) continue; const v = 7.6 * Math.min(1, (f.ride ?? 0) / 30) * Math.min(1, q.left / 160) * (1 - 0.5 * (q.d / STREAM) ** 3), k = p.keys ?? {}, across = Math.min(1, Math.abs((k.x ?? 0) * -q.dy + (k.y ?? 0) * q.dx)), c = 0.05 * (1 - across ** 4); return { k: 'stream', i, vx: q.dx * v + q.ox * c, vy: q.dy * v + q.oy * c, own: 1, grip: 0.1, s: q.s }; }
  return null;
}
export const high = p => (p.fa?.high ?? 0) > 0;

// ---- what walk() asks
/** How quickly you come to the speed you want: slow to stop, quick to turn back. */
export function grip(ws, p) {
  const k = p.keys ?? {}, v = p.drift, w = water(ws, p); if (w && w.grip > 0.12) return w.grip; if (!(k.x || k.y)) return 0.055; const back = v && v.x * (k.x ?? 0) + v.y * (k.y ?? 0) < -0.5; return back ? 0.17 : 0.105;
}
export function speed(ws, p) { const f = me(p), w = water(ws, p), kick = p.keys?.shift && !p.winded ? 1.08 + 0.16 * Math.max(0, Math.sin((ws.t ?? 0) * 0.21)) : 1; return 1.2 * kick * (w?.own ?? 1) * (f.high > 0 ? 1.3 : 1); }

const glide = (p, vx, vy, solid) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(vx), Math.abs(vy)) / 8)); for (let i = 0; i < n; i++) { if (!solid(p.x + vx / n, p.y)) p.x += vx / n; if (!solid(p.x, p.y + vy / n)) p.y += vy / n; } };
const push = (p, dx, dy, v) => { const d = (p.drift ??= { x: 0, y: 0 }); d.x += dx * v; d.y += dy * v; const n = Math.hypot(d.x, d.y); if (n > 20) { d.x *= 20 / n; d.y *= 20 / n; } };

/** Once a tick, after you have swum: strong kicks, dashes, and the water's own pushing. */
export function swim(state, ws, p, solid) {
  const f = me(p), k = p.keys ?? {}, n = Math.hypot(k.x ?? 0, k.y ?? 0);
  if (k.shift && !f.sh && n && !p.winded && !(p.frozen > 0) && ws.t - (f.kick ?? -99) > 40) { f.kick = ws.t; push(p, k.x / n, k.y / n, 3.2); } f.sh = !!k.shift;
  if (state.moveFx?.length) for (const m of state.moveFx) if (m.kind === 'dash' && m.who === p.id && !m.wet) { m.wet = true; f.burst = [ws.t, Math.round(p.x), Math.round(p.y), Math.round(m.dx * 100) / 100, Math.round(m.dy * 100) / 100]; if ((m.variant ?? 'dash') === 'dash') { m.gone = true; const w = water(ws, p); push(p, m.dx, m.dy, w && w.own < 1 ? 7 : 17); } } else if (m.kind === 'dash' && m.wet && m.trail?.length > 1) m.trail = [m.trail.at(-1)]; // (the better dashes do what they do; only the bubbles are ours)
  if (state.moveFx?.some(m => m.gone)) state.moveFx = state.moveFx.filter(m => !m.gone);
  if (f.back) { const [x, y] = f.back, d = Math.hypot(x - p.x, y - p.y); p.moving = false; p.frozen = 2; delete p.drift; if (d < HOT) { p.x = x; p.y = y; f.back = null; p.frozen = 0; } else { p.x += (x - p.x) / d * HOT; p.y += (y - p.y) / d * HOT; } return; }
  const w = water(ws, p); f.in = w?.k ?? null; f.ride = w?.k === 'stream' ? Math.min(40, (f.ride ?? 0) + 1) : 0;
  if (w && !high(p)) { glide(p, w.vx, w.vy, solid); if (w.k === 'flow') f.tube = w.i; }
  if (w?.k === 'race' && !f.tube && f.told !== 'race') { f.told = 'race'; say(p, 'THE RACE IS TOO STRONG. ONLY A CURRENT GOES IN'); } if (w?.k === 'cold' && f.told !== 'cold') { f.told = 'cold'; say(p, 'A COLD CURRENT OUT OF THE TRENCH THROWS YOU BACK'); } if (!w && f.told && ws.t % 300 === 0) f.told = null;
  // the heat over the boiling crack
  const fy = p.y + FEET, hot = L.inBoil(p.x, fy); if (f.high > 0) f.high--; p.lift = f.high > 0 ? Math.round(UP * Math.min(1, (HIGH - f.high) / 18, f.high / 60)) : 0;
  if (!hot) { if (!(f.high > 0) && !L.inBoil(p.x, fy + 28) && !L.inBoil(p.x, fy - 28) && !L.inBoil(p.x + 28, fy) && !L.inBoil(p.x - 28, fy)) f.cool = [Math.round(p.x), Math.round(p.y)]; } else if (!(f.high > 0)) { f.back = f.cool ?? [5330, 8640]; f.burn = ws.t; say(p, 'HOT! IT THROWS YOU BACK'); }
  for (const v of L.VENTS) if ((ws.t + v.ph) % L.BEAT === L.BLOW && Math.hypot(p.x - v.x, (fy - v.y) * 1.2) < 64) { f.high = HIGH; f.shot = ws.t; if (f.told !== 'up') { f.told = 'up'; say(p, 'UP! SWIM WHILE THE BUBBLES HOLD YOU'); } }
}
