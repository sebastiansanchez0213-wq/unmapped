// What grows on Derma: hairs as tall as trees, and the giants of each kind of skin. 4 pixels a dot, each one a kept picture.

import * as K from './dots.js';
import * as S from '../sim/derma.js';
import { RAMP } from './dermaskin.js';
import { GIANT } from './dermagiants.js';

const { picture, tone, hash, noise, raw, rough, lump } = K;
const clamp = v => (v < 0 ? 0 : v > 8 ? 8 : v);

/** Skin on a rounded body: flat bands of tone from the upper left to the lower right, with `pat` for its marks. */
export const body = (R, cx, cy, rx, ry, pat, base = 5) => (x, y) => {
  const l = (x - cx) / rx * 0.5 + (y - cy) / ry * 0.86 + (noise(x, y, 7, 3) - 0.5) * 0.24;
  return R[clamp(base + (l < -0.86 ? 3 : l < -0.55 ? 2 : l < -0.18 ? 1 : l < 0.2 ? 0 : l < 0.5 ? -1 : l < 0.8 ? -2 : -3) + (pat ? pat(x, y, l) : 0))];
};
/** Creases of the skin, in diamonds, some of them missing. */
export const crease = (x, y) => { const X = x + (noise(x, y, 20, 1) - 0.5) * 9, Y = y + (noise(x, y, 20, 2) - 0.5) * 7, u = X / 12 + Y / 8, v = X / 12 - Y / 8, i = Math.floor(u), j = Math.floor(v); return (u - i < 0.15 && hash(i, j, 7) > 0.4) || (v - j < 0.15 && hash(i, j, 8) > 0.4) ? -1 : 0; };
/** No creases: the giants are plain skin. */
export const smooth = () => 0;
export const flat = { light: 0.1, shade: 0.12 };

let floor = null; // (inside a collar nothing shows below its near lip)
const sq = (x, y, w, c) => { if (w < 0.7) { raw(x, y, c); return; } for (let j = Math.round(y - w); j <= Math.round(y + w) - 1; j++) for (let i = Math.round(x - w); i <= Math.round(x + w) - 1; i++) if (!floor || j <= floor(i)) raw(i, j, c); };
/** What fn draws with shaft() ends at the height y(x): it comes up out of something. */
export const sunk = (y, fn) => { floor = y; fn(); floor = null; };
/** A hair: along the points [x, y, half width], lit on the left, scaled like bark all the way up. */
export function shaft(pts, col, o = {}) {
  const dk = tone(col, -0.64), sh = tone(col, -0.3), li = tone(col, 0.24), hi = tone(col, 0.46), rim = tone(col, -0.44);
  for (const [x, y, w] of pts) sq(x, y, w + 1, dk);
  for (const [x, y, w] of pts) sq(x, y, w, sh);
  for (const [x, y, w] of pts) if (w >= 0.7) sq(x - w * 0.24, y - w * 0.1, w * 0.78, col);
  for (const [x, y, w] of pts) if (w >= 1.4) sq(x - w * 0.56, y - w * (o.shine ? 0.4 : 0.2), Math.max(0.6, w * 0.26), li);
  if (o.shine) pts.forEach(([x, y, w], i) => { if (w >= 2 && i % 34 < 20) sq(x - w * 0.5, y - w * 0.42, Math.max(0.6, w * 0.13), o.shine); });
  let next = 5;
  if (o.ring || o.ply) { // growth rings straight across, or the turns of a twisted thread
    let far = 0; for (let i = 1; i < pts.length; i++) { const [x, y, w] = pts[i], [ax, ay] = pts[i - 1], d = Math.hypot(x - ax, y - ay) || 1; far += d; if (w < 1.2) continue; const gap = o.ply ? 5 : o.ring; if (Math.floor(far / gap) === Math.floor((far - d) / gap)) continue; const tx = (x - ax) / d, ty = (y - ay) / d; for (let j = -w; j < w - 0.4; j += 0.5) { const k = o.ply ? j * 0.8 : Math.abs(j) * 0.2; raw(x - ty * j + tx * k, y + tx * j + ty * k, rim); if (j < w * 0.3) raw(x - ty * j + tx * (k - 1.3), y + tx * j + ty * (k - 1.3), j < -w * 0.4 ? hi : li); } }
  }
  for (let i = 1; i < pts.length - 1 && !o.ring && !o.ply && !o.plain; i++) { // the scales: a dark lip bent upward at both sides, a light one over it
    const [x, y, w] = pts[i], [ax, ay] = pts[i - 1], d = Math.hypot(x - ax, y - ay) || 1; next -= d; if (next > 0 || w < 1.5) continue;
    next = 4.5 + w * 0.7 + hash(i, pts.length, 4) * 3; const tx = (x - ax) / d, ty = (y - ay) / d, skip = hash(i, 5, pts.length);
    for (let j = -w; j < w - 0.4; j += 0.5) { const u = j / w; if (skip < 0.4 && u * (skip < 0.2 ? 1 : -1) > 0.1) continue; const k = Math.abs(j) * 0.55; raw(x - ty * j + tx * k, y + tx * j + ty * k, rim); if (u < 0.3) raw(x - ty * j + tx * (k - 1.2), y + tx * j + ty * (k - 1.2), u < -0.4 ? hi : li); }
  }
  if (o.cut) { const [x, y, w] = pts[pts.length - 1]; for (let i = -Math.ceil(w); i <= w; i++) { const h = 1 + Math.floor(hash(i, 3, o.cut) * 4); for (let j = 0; j < h; j++) raw(x + i, y - 1 - j, j === h - 1 ? dk : i < 0 ? tone(col, 0.55) : tone(col, 0.3)); } }
}
/** Points of a hair L dots long from (x, b), its tip `reach` dots to the side and hanging by `droop`. */
export function strand(x, b, L, w0, reach, droop, from = 0, to = 1, tip = 0.6) {
  const pts = [], n = Math.ceil(L * 1.3 * (to - from)); for (let i = 0; i <= n; i++) { const t = from + (to - from) * i / n; pts.push([x + reach * t ** 1.9 + Math.sin(t * 5 + L) * 1.6 * t, b - L * (t - droop * t ** 3.2), Math.max(tip, w0 * (1 - t * 0.92) ** 0.62)]); } return pts;
}
/** The raised collar a hair grows from; plant() draws the hair between its far side and its near lip. */
export function collar(R, x, b, w, plant) {
  lump(x, b - 4.5, w + 7, 5.8, R[5], body(R, x, b - 5, w + 7, 6), { ...flat, edge: R[1], ph: x });
  for (let j = -3; j <= 2; j++) for (let i = -Math.ceil(w + 3); i <= w + 3; i++) if (Math.abs(i / (w + 3)) ** 2.6 + Math.abs(j / 3) ** 2.6 <= 1) raw(x + i, b - 7 + j, j < -1 ? R[1] : R[0]);
  floor = i => b - 6 + 3.6 * Math.sqrt(Math.max(0, 1 - ((i - x) / (w + 4.5)) ** 2)); plant(x, b - 6); floor = null;
  for (let i = -Math.ceil(w + 4); i <= w + 4; i++) { const y = b - 7 + Math.round(3.6 * Math.sqrt(Math.max(0, 1 - (i / (w + 4.5)) ** 2))); raw(x + i, y, i < w * 0.4 ? R[8] : R[7]); raw(x + i, y + 1, i < w ? R[7] : R[5]); raw(x + i, y + 2, i < 0 ? R[6] : R[4]); }
}
export const HAIR = [['#7a4a36', '#85523a', '#6a4038'], ['#5e3e34', '#523630', '#6a463a'], ['#7a4a36'], ['#85523a', '#754632', '#8e5a3e'], ['#6a4038', '#7a4a3c', '#5e3a34'], ['#7a4e42', '#6a4038'], ['#8a6048', '#7a5442', '#946a50'], ['#6a4038', '#754838', '#5e3a34'], ['#7a5242']];
/** Six ways to grow: [length, half width at the root, droop, hairs in the clump, split]. */
const SPOTS = [[], [[0, 0]], [[-11, -4], [8, 0]], [[2, -7], [-15, -2], [13, 0]]]; // where the stems of a clump stand
const WAYS = [[74, 4.4, 0.16, 1, 0], [98, 5.6, 0.12, 1, 0], [84, 4.8, 0.3, 2, 0], [102, 6, 0.1, 1, 1], [62, 3.6, 0.36, 3, 0], [90, 5, 0.42, 1, 0]];
function hairPic(t, sway) {
  const c = Math.floor(t.h * 97) % HAIR[t.r].length, q = Math.sign(t.lean) * Math.max(1, Math.round(Math.abs(t.lean) * 3)), key = `derma hair ${t.v} ${t.r} ${c} ${q} ${sway}`;
  return [key, 190, 116, () => {
    const R = RAMP[t.r], col = HAIR[t.r][c], [L, w0, droop, many, split] = WAYS[t.v], old = t.r === S.DRY, x = 95, b = 112;
    SPOTS[many].forEach(([dx, dy], k) => {
      const len = L * (k ? 0.8 - k * 0.06 : 1), reach = q / 3 * len * (0.5 + k * 0.08) + sway * len * 0.035, w = w0 * (k ? 0.86 : 1);
      collar(R, x + dx, b + dy, w, (X, Y) => {
        if (old && (k || t.v % 2)) return shaft(strand(X, Y, len, w, reach, 0, 0, 0.5 + (t.v % 3) * 0.1), col, { cut: t.v + 1 });
        if (split || (old && !k)) { const s = strand(X, Y, len, w, reach, droop, 0, 0.62), [ex, ey, ew] = s[s.length - 1]; for (const d of [1, -1]) { const p = []; for (let i = 0; i <= 44; i++) { const u = i / 44; p.push([ex + (reach * 0.018 + d * 0.3) * i * (d > 0 ? 0.9 : 0.7) + d * ew * 0.4, ey - i * (d > 0 ? 0.74 : 0.95) * len / 100 + u * u * (d > 0 ? 9 : 2), Math.max(0.6, ew * 0.72 * (1 - u))]); } shaft(p, col); } shaft(s, col); return; }
        shaft(strand(X, Y, len, w, reach, droop), col);
      });
    });
  }];
}
/** Short new hairs, pushing up in a tuft. */
function bristlePic(t) {
  const c = Math.floor(t.h * 97) % HAIR[t.r].length, q = Math.sign(t.lean); return [`derma bristle ${t.v} ${t.r} ${c} ${q}`, 48, 50, () => {
    const R = RAMP[t.r], col = HAIR[t.r][c], x = 24, b = 46; collar(R, x, b, 3 + t.v % 3 * 0.6, (X, Y) => { shaft(strand(X, Y, 24 + t.v * 3, 2.6 + t.v % 3 * 0.5, q * (6 + t.v), 0.1), col); });
  }];
}
const cut = new Map();
/** The picture, trimmed to what is painted on it: { c, x, y }, (x, y) its corner from the foot, in dots. */
function make([key, w, h, f]) {
  let o = cut.get(key); if (o) return o;
  const p = picture(key, w, h, () => { rough(0); f(); }), a = p.getContext('2d').getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0, i = 3; y < h; y++) for (let x = 0; x < w; x++, i += 4) if (a[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const c = Object.assign(document.createElement('canvas'), { width: Math.max(1, x1 - x0 + 1), height: Math.max(1, y1 - y0 + 1) }); c.getContext('2d').drawImage(p, -x0, -y0);
  cut.set(key, o = { c, x: x0 - w / 2, y: y0 - h }); return o;
}
const made = new Set();
const giantPic = t => GIANT[t.kind](t);
const picOf = (t, sway) => (t.kind === 'hair' ? hairPic(t, sway) : t.kind === 'bristle' ? bristlePic(t) : giantPic(t));

let queue = [], looked = 0;
/** One picture a frame, made before it is needed. */
export function prepare(cx, cy) {
  if (queue.length) { const j = queue.pop(); if (!made.has(j[0])) { made.add(j[0]); make(j); } return; }
  if (looked++ % 12) return;
  for (const t of S.things(cx - 500, cy - 300, cx + 1460, cy + 1300)) for (const s of t.kind === 'hair' ? [0, 1, -1] : [0]) { const j = picOf(t, s); if (!made.has(j[0])) queue.push(j); }
}
/** Does this thing stand between you and whoever looks? Then it is drawn half clear. */
function hides(t, v) {
  const up = t.y - v.y, [, , w, h] = S.KIND[t.kind], s = Math.sign(t.lean); if (up < 14 || up > h * 0.94) return false;
  if (t.kind === 'hair') { // every stem of the clump by itself
    const [L, , , many] = WAYS[t.v], q = s * Math.max(1, Math.round(Math.abs(t.lean) * 3));
    return SPOTS[many].some(([dx, dy], k) => { const len = L * (k ? 0.8 - k * 0.06 : 1), rise = up + dy * 4; return rise > 8 && rise < len * 3.9 && Math.abs(v.x - t.x - dx * 4 - q / 3 * len * 2 * (rise / (len * 4)) ** 1.9) < 38; });
  }
  if (t.kind === 'bristle' || t.kind === 'staple' || t.kind === 'arch') return false;
  if (t.kind === 'elder') return Math.abs(v.x - t.x + s * 104 - s * 264 * (up / 600) ** 1.9) < 62; return Math.abs(v.x - t.x) < w - 24 && up < h - 50;
}
/** Everything that stands on the skin near the view, to be drawn in turn with whoever walks there. */
export function standingFlora(ctx, cx, cy, clock, viewer) {
  prepare(cx, cy);
  return S.things(cx - 400, cy - 20, cx + 1360, cy + 640 + 640).map(t => ({ y: t.y - 4, draw() {
    let j = picOf(t, 0);
    if (t.kind === 'hair') { const s = Math.sin(clock * 0.018 - t.x * 0.004 - t.y * 0.002), k = s > 0.45 ? 1 : s < -0.45 ? -1 : 0; if (k) { const o = picOf(t, k); if (made.has(o[0])) j = o; } } // a slow wind goes through the grove
    made.add(j[0]); const c = make(j), behind = viewer && hides(t, viewer);
    const X = Math.round(t.x / 4 + c.x) * 4 - cx, Y = Math.round(t.y / 4 + 3 + c.y) * 4 - cy, w = c.c.width * 4, h = c.c.height * 4; if (X > 960 || Y > 640 || X + w < 0 || Y + h < 0) return;
    if (behind) ctx.globalAlpha = 0.5;
    ctx.imageSmoothingEnabled = false; ctx.drawImage(c.c, X, Y, w, h); if (behind) ctx.globalAlpha = 1;
  } }));
}
