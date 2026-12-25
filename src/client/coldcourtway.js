// They make way: whoever of the King's staff would walk into a player, or stand in front of one, steps round, so that there
// is always a clear space about 70 px wide with you in the middle of it. Only a matter of drawing: where they really are
// (coldcourtstaff.js) stays the same for everybody.

import { solid } from '../sim/coldcourtmap.js';

const off = new Map(); // who: [how far aside, how far down, when last seen]
const BELOW = 74, ABOVE = 42, SIDE = 50, LONG = 128; // (somebody below you is in front of you, so he keeps further off)

/** Where to stand instead. half: half the width of what is being carried by many. */
function aside(m, q, half, walks) {
  const dx = m.x - q.x, dy = m.y - q.y, s = Math.abs(dy) < 5 ? (m.k % 2 ? 1 : -1) : Math.sign(dy), tall = s > 0 ? BELOW : ABOVE;
  if (walks) { // passing by: only ever up or down, so he goes round and not through
    const u = Math.abs(dx) / (LONG + half); if (u >= 1) return null; const want = tall * Math.min(1, 1.7 * (1 - u * u)); return Math.abs(dy) >= want ? null : [0, s * want - dy];
  }
  const a = dx / (SIDE + half), b = dy / tall, d = Math.hypot(a, b); if (d >= 1.7) return null;
  const k = 1 + d * 0.412, c = d < 0.08 ? (m.k % 2 ? 1 : -1) : a / d, e = d < 0.08 ? 0 : b / d; return [c * k * (SIDE + half) - dx, e * k * tall - dy];
}

/** Moves m out of everybody's way, a little more each frame. */
export function makeWay(ws, m, people, now, half = 0) {
  if (m.lift > 8 || m.pose === 'lost' || m.pose === 'fall') return m;
  let x = 0, y = 0; const walks = half > 0 || ((m.pose === 'walk' || m.pose === 'hop' || m.pose === 'dance') && (m.dir === 'left' || m.dir === 'right'));
  for (const q of people) { if (Math.abs(q.x - m.x) > 340 || Math.abs(q.y - m.y) > 160) continue; const a = aside(m, q, half, walks); if (!a) continue; const [u, v] = a; if (!solid(ws, m.x + u, m.y + v)) { x += u; y += v; } else if (walks && !solid(ws, m.x, m.y - v)) y -= v; }
  let o = off.get(m.k); if (!o) { if (!x && !y) return m; off.set(m.k, o = [x, y, now]); if (off.size > 400) off.delete(off.keys().next().value); }
  if (now - o[2] > 400 || now < o[2]) { o[0] = x; o[1] = y; } else { const k = Math.min(1, (now - o[2]) / 90); o[0] += (x - o[0]) * k; o[1] += (y - o[1]) * k; }
  o[2] = now; if (!x && !y && Math.abs(o[0]) + Math.abs(o[1]) < 1) { off.delete(m.k); return m; }
  m.x += o[0]; m.y += o[1]; return m;
}
