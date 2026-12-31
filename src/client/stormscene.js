// Stormloom's islands, put together: which of the standing things are on the screen, the berry bushes, the breath of the
// gas vents, the rope bridges, the wind you can see, and the water closing round your legs. Drawing only.

import { D, tone, hash, picture, stamp, quad, line, rect, dot } from './dots.js';
import * as S from '../sim/stormloom.js';
import { putStand, reach, berryBush, standPicture } from './stormstands.js';
import { ground } from './stormground.js';

const W = 960, H = 640;
const snap = v => Math.round(v / D) * D;
const made = new Set(); let turn = false;
/** Everything standing in sight, as things sorted by where their feet are. A few pictures are painted a frame, those on the screen first. */
export function standsAround(ctx, cx, cy, clock, swap = () => null) { // swap: another picture for a thing, now and then
  const out = [], t0 = performance.now(), soon = []; let far = null;
  const paint = s => { made.add(s.k + s.v % 5); standPicture(s.k, s.v % 5); };
  for (const s of S.standsOf()) {
    const [l, r, up] = reach(s.k), seen = s.x + r > cx && s.x - l < cx + W && s.y + 20 > cy && s.y - up < cy + H, done = made.has(s.k + s.v % 5);
    if (!seen) { if (!done && !far && Math.abs(s.x - cx - W / 2) < 1200 && Math.abs(s.y - cy - H / 2) < 1000) far = s; continue; }
    if (!done) { soon.push(s); continue; } out.push({ id: `stand${s.x},${s.y}`, y: s.y - S.FEET, draw: () => putStand(ctx, s, cx, cy, clock, swap(s)) });
  }
  for (const s of soon) { if (!made.has(s.k + s.v % 5)) { if (performance.now() - t0 > 24) continue; paint(s); } out.push({ id: `stand${s.x},${s.y}`, y: s.y - S.FEET, draw: () => putStand(ctx, s, cx, cy, clock, swap(s)) }); }
  if (far && !soon.length && (turn = !turn)) paint(far);
  return out;
}export const putBerry = (ctx, x, y, cx, cy, full) => stamp(ctx, berryBush(full), x + 8, y + 12, cx, cy);

/** The breath of a vent, in flat square steps: wisps while it rests, a boil before it goes, then the column that throws you. */
export function putVent(ctx, x, y, st, t, i) {
  x = snap(x); y = snap(y); const box = (a, b, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x + snap(a), y + snap(b), snap(w), snap(h)); };
  const puff = (a, b, r, k = 0) => { const s = Math.max(1, Math.round(r / D)) * D; box(a - s, b - s * 0.6, s * 2, s * 1.2, '#b4a4c8'); box(a - s * 0.6, b - s, s * 1.2, s * 2, '#b4a4c8'); box(a - s, b - s * 0.6, s * 1.7, s * 0.9, k ? '#fffaf4' : '#ded0ea'); box(a - s * 0.6, b - s, s, s * 1.4, '#f6eefa'); };
  if (st.rest) { for (let n = 0; n < 3; n++) { const up = (t * 0.5 + n * 34 + i * 13) % 102; if (up < 84) puff(up * 0.42 + Math.sin(up * 0.08 + n) * 6, -6 - up, up < 20 ? 4 : up > 66 ? 4 : 8); } return; }
  if (st.warn) {
    const shake = Math.sin(t * 0.9) * (2 + st.u * 5); for (let n = 0; n < 7; n++) { const up = ((t * 0.9 + n * 17) % 44) * (0.6 + st.u); puff(shake + (n - 3) * 11 + up * 0.2, 4 - up, 6 + st.u * 10, n % 2); }
    for (let n = 0; n < 6; n++) { const j = (t * 0.7 + n * 23) % 26, a = n * 1.05 + i; box(Math.cos(a) * 60, Math.sin(a) * 30 - Math.sin(j / 26 * 3.14) * 22 * st.u, 8, 8, '#cfae94'); box(Math.cos(a) * 60, Math.sin(a) * 30 - Math.sin(j / 26 * 3.14) * 22 * st.u, 4, 4, '#f0e0c4'); } // loose crust, jumping
    return;
  }
  const rise = Math.min(1, st.u * 5), gone = st.u > 0.7 ? (st.u - 0.7) / 0.3 : 0, top = 344 * rise, from = 344 * gone * gone;
  for (let h = Math.floor(from / D) * D; h < top; h += D) { // the column: three flat tones, its sides torn into steps
    const n = Math.floor((h + t * 9) / 28), w = 40 + h * 0.13 + hash(n, i, 51) * 22, w2 = 40 + h * 0.13 + hash(n, i + 5, 52) * 22, bend = h * h * 0.00036; box(bend - w, -h - 4, w + w2, D, '#c0aed6'); box(bend - w + 8, -h - 4, w + w2 - 20, D, '#e6d8f2'); if (hash(n, i, 53) > 0.2) box(bend - w * 0.5, -h - 4, w * 0.86, D, '#fff8ff');
  }
  if (top > 60) for (let n = 0; n < 7; n++) puff(344 * 344 * 0.00036 * rise * rise + (n - 3) * 26, -top + Math.abs(n - 3) * 9 + Math.sin(t * 0.3 + n) * 6, 24 - Math.abs(n - 3) * 3, 1);
  if (!gone) for (let n = 0; n < 9; n++) { const a = n * 0.7 + i, q = 56 + ((t * 3 + n * 19) % 60); puff(Math.cos(a) * q, Math.sin(a) * q * 0.5 + 4, 10, 1); }
}

// ---- the rope bridges: planks across, two ropes with a sag to them, a post at every fourth plank
const plank = v => picture(`storm-plank-${v}`, 8, 24, () => { const c = tone('#a07a5c', [-0.12, 0, 0.1, -0.04, 0.05][v]); quad(1.5, 1 + (v % 3) * 0.7, 5, 21 - (v % 2) - (v % 3), c, (x, y, k) => ((x * 5 + y) % 9 === 0 ? tone(k, -0.2) : x === 3 ? tone(k, 0.14) : y === 4 || y === 18 ? tone(k, -0.36) : k), { rag: 0.2 }); });
const post = () => picture('storm-post', 5, 9, () => { quad(1.5, 1, 2, 7, '#6a4c50'); rect(1, 2, 3, 1, '#e4d2ac'); rect(1, 3, 3, 1, '#a08a78'); });
export function paintBridges(ctx, cx, cy) {
  for (const [a, b] of S.BRIDGES) {
    const [ax, ay] = S.ISLES[a], [bx, by] = S.ISLES[b], x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), at = x => ay + (by - ay) * (x - ax) / (bx - ax);
    if (x1 < cx - 60 || x0 > cx + W + 60 || Math.max(ay, by) < cy - 90 || Math.min(ay, by) > cy + H + 90) continue;
    const step = 26, out = x => S.rim(a, x, at(x)) < 6 && S.rim(b, x, at(x)) < 6, n0 = Math.max(0, Math.floor((cx - 40 - x0) / step)), n1 = Math.min((x1 - x0) / step, (cx + W + 40 - x0) / step);
    const dip = x => { const y = snap(at(x)) - cy, hang = Math.abs((((x - x0) / 104) % 1) - 0.5) * -12 + 6; return [y, snap(hang)]; };
    for (let n = n0; n <= n1; n++) { const x = x0 + n * step; if (out(x)) stamp(ctx, plank((n * 7) % 5), x, at(x) + 48 + (n % 3 === 1 ? 4 : 0), cx, cy); }
    for (const side of [-46, 42]) for (let x = Math.floor((Math.max(cx, x0)) / D) * D; x < Math.min(cx + W, x1); x += D) { if (!out(x)) continue; const [y, h] = dip(x); ctx.fillStyle = '#4c3440'; ctx.fillRect(x - snap(cx), y + side + h - 16, D, D); ctx.fillStyle = (x / D) % 3 ? '#c8b08c' : '#8a7260'; ctx.fillRect(x - snap(cx), y + side + h - 20, D, D); }
    for (let n = n0 - (n0 % 4); n <= n1; n += 4) { const x = x0 + n * step; if (out(x)) { stamp(ctx, post(), x, at(x) - 38, cx, cy); stamp(ctx, post(), x, at(x) + 52, cx, cy); } }
  }
}

/** The wind itself: long thin streaks going by, all one way. */
export function paintWind(ctx, cx, cy, t) {
  for (let n = 0; n < 5; n++) {
    const v = 5 + hash(n, 1, 61) * 4, span = 1500, far = t * v + hash(n, 2, 61) * span * 3, lane = Math.floor(far / span), x = ((far - cx * 0.96) % span + span) % span - 270, y = ((hash(n, lane, 62) * 900 - cy + x * 0.2) % 760 + 760) % 760 - 60, L = 40 + hash(n, 3, 63) * 90, X = snap(x), Y = snap(y + Math.sin(x * 0.012 + n) * 14);
    ctx.fillStyle = 'rgba(255,248,232,0.34)'; for (let a = 0; a < L; a += D) ctx.fillRect(X + a, Y + snap(a * 0.16 + Math.sin(a * 0.05 + n) * 4), D, D);
  }
}
/** The water a wader stands in, drawn again over the legs in rippling rows. (x, y) on the screen, (wx, wy) in the world. */
export function waterOver(ctx, x, y, wx, wy, deep, t) {
  const cx = wx - x, cy = wy - y, top = snap(wy + (deep ? 4 : 12)) - cy, X = Math.round(x), px = X - 80, py = Math.round(y) - 40;
  for (let r = 0; r < (deep ? 28 : 20); r += D) { const w = snap(22 - r * 0.3), sway = snap(Math.sin(t * 0.08 + r * 0.6) * 4); ctx.save(); ctx.beginPath(); ctx.rect(X - w, top + r, w * 2, D); ctx.clip(); ctx.translate(px + sway, py); ground(ctx, cx + px, cy + py, 160, 120); ctx.restore(); }
  ctx.fillStyle = '#d8f0e4'; for (let a = -5; a < 5; a++) if (hash(a, Math.floor(t / 14), 71) > 0.35) ctx.fillRect(X + a * D, top, D, D); // foam where it meets you
}
