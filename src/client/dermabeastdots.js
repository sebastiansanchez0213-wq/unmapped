// The bodies of the hunters of Derma, painted once and kept: 4 pixels a dot. Their legs, tongues and
// pincers move, so those are drawn live (dermabeastart.js).

import * as K from './dots.js';
import { RAMP } from './dermaskin.js';
import { body, crease, flat, shaft } from './dermaflora.js';

const { picture, stamp, hash, raw, rect, line, lump } = K;
export const HIDE = ['#260e1e', '#451a2e', '#672a3c', '#86404c', '#9a5056', '#ab6062', '#bd7872', '#d89c8e', '#f0c6b2'];
const HOT = ['#4a0c1c', '#7c1428', '#ac2836', '#cc4244', '#de5850', '#ea6e5c', '#f48a70', '#fcb090', '#ffdcb8'], PALE = ['#5c2440', '#8c4460', '#b86c80', '#d68e98', '#e4a2a6', '#eeb4b2', '#f6c8c0', '#fcdcd0', '#fff2e6'];
const HORN = ['#4a3840', '#7a6458', '#a48a70', '#c4aa88', '#d6bf9c', '#e4d0ae', '#efe0c2', '#f8eed8', '#ffffff'], mod = (a, b) => a - Math.floor(a / b) * b;
const kept = (key, w, h, f) => picture(`derma beast ${key}`, w, h, () => { K.rough(0); f(w >> 1, h - 3, h >> 1); });
export const oval = (x, y, rx, ry, c, n = 2.5) => { for (let j = -Math.ceil(ry); j <= ry; j++) for (let i = -Math.ceil(rx); i <= rx; i++) if (Math.abs(i / rx) ** n + Math.abs(j / ry) ** n <= 1) { const v = typeof c === 'string' ? c : c(i, j); if (v) raw(x + i, y + j, v); } };
export const path = p => { const out = []; for (let i = 1; i < p.length; i++) { const [a, b, u] = p[i - 1], [c, d, v] = p[i], n = Math.ceil(Math.hypot(c - a, d - b) * 1.5) || 1; for (let k = 0; k < n; k++) { const t = k / n; out.push([a + (c - a) * t, b + (d - b) * t, u + (v - u) * t]); } } out.push(p[p.length - 1]); return out; };
/** The picture p with its middle at (x, y) of the screen, on the same grid as the ground. */
export const put = (ctx, p, x, y, cx, cy) => stamp(ctx, p, x + cx, y + cy + p.height * 2, cx, cy);
/** The same, standing at (x, y). */
export const stand = (ctx, p, x, y, cx, cy) => stamp(ctx, p, x + cx, y + cy + 12, cx, cy);

// ---- the hunters
/** One joint of the crawling spine: hide stretched over a knob of bone. */
export const joint = v => kept(`joint ${v}`, 24, 22, (x, b, m) => { lump(x, m, 7.4, 6.6, HIDE[5], body(HIDE, x, m, 7.4, 6.6), { ...flat, edge: HIDE[0], n: 2.6, ph: v }); lump(x, m - 1, 3.6, 3.4, HORN[4], body(HORN, x, m - 1, 3.6, 3.4), { ...flat, edge: HIDE[1], n: 2.6, ph: v + 1 }); for (const d of [-1, 1]) { rect(x + d * 6 - 1, m - 1, 3, 2, HORN[3]); raw(x + d * 6 - 1, m - 1, HORN[6]); } });
/** Its soft end: swollen, pale, beating. */
export const softEnd = k => kept(`soft ${k}`, 30, 28, (x, b, m) => { const r = 8 + k; lump(x, m, r, r * 0.92, PALE[5], body(PALE, x, m, r, r * 0.92), { ...flat, edge: PALE[0], n: 2.5, ph: 2 }); for (const a of [0.6, 2.2, 3.9, 5.2]) line(x, m, x + Math.cos(a) * (r - 1), m + Math.sin(a) * (r - 2), '#c2485c'); rect(x - 4, m - 5, 4, 2, PALE[8]); });
/** Its head has pits instead of eyes. */
export const spineHead = hot => kept(`head ${hot}`, 32, 28, (x, b, m) => { const R = hot ? HOT : HIDE; lump(x, m, 9.6, 8.4, R[5], body(R, x, m, 9.6, 8.4, crease), { ...flat, edge: R[0], n: 2.8, ph: 1 }); for (const [i, j] of [[-6, -3], [-2, -5], [3, -5], [6, -2], [-5, 2], [0, -1]]) { rect(x + i - 1, m + j - 1, 3, 2, R[0]); rect(x + i - 1, m + j + 1, 3, 1, R[7]); } });
const WHITE = ['#6a4450', '#a08488', '#c4aea6', '#dccdbc', '#ece2d0', '#f6eede', '#fffaf0'];
/** The starer is one eye. (dx, dy) is where it looks, -1 to 1 each; lid 0 shut, 1 half, 2 open. */
export const eyeball = (dx, dy, lid, hot) => kept(`eye ${dx} ${dy} ${lid} ${hot}`, 48, 44, (x, b, m) => {
  const R = hot ? PALE : HIDE, fold = (i, j) => (mod(Math.hypot((i - x) * 0.8, j - m) + 100, 3.4) < 0.9 ? -1 : 0);
  for (let k = 0; k < 9; k++) { const a = Math.PI * (1.12 + k * 0.095); shaft(path([[x + Math.cos(a) * 16, m + Math.sin(a) * 14, 1.2], [x + Math.cos(a) * 21, m + Math.sin(a) * 19 - 1, 0.6]]), '#4a2a34', { plain: 1 }); }
  lump(x, m, 18, 16, R[5], body(R, x, m, 18, 16, fold), { ...flat, edge: R[0], n: 2.6, k: 0.05, ph: 2 }); if (!lid) { for (let i = -14; i <= 14; i++) { const y = m + 3 + Math.round(3 * (1 - (i / 14) ** 2)); rect(x + i, y, 1, 2, R[0]); raw(x + i, y + 2, R[7]); if (mod(i, 4) === 0) rect(x + i, y + 2, 1, 3, R[1]); } return; }
  oval(x, m + 1, 13.6, 11, R[0]); const px = x + dx * 4.5, py = m + 1 + dy * 3.4;
  oval(x, m + 1, 12.6, 10, (i, j) => {
    const q = Math.hypot(i / 12.6, j / 10), X = x + i, Y = m + 1 + j, d = Math.hypot(X - px, Y - py), a = Math.atan2(j, i); if (d < 6.6) { const s = Math.abs(X - px) < 1.7 - Math.abs(Y - py) * 0.2 && Math.abs(Y - py) < 5.6; return s ? '#12060e' : d > 5.6 ? '#5a2a18' : mod(Math.atan2(Y - py, X - px) * 6, 2) < 0.7 ? '#a8641e' : Y < py ? '#c8842a' : '#e6ae48'; }
    if (q > 0.6 && Math.abs(mod(a * 2.6 + Math.sin(q * 9) * 0.3, 1) - 0.5) < 0.09) return '#c0404c'; return WHITE[q > 0.9 ? (j < 0 ? 1 : 3) : q > 0.74 ? (j < 0 ? 2 : 4) : i + j < -4 ? 6 : 5];
  });
  rect(px - 4, py - 4, 2, 2, '#ffffff'); if (lid === 1) for (let j = -11; j <= 0; j++) for (let i = -14; i <= 14; i++) if (Math.hypot(i / 13.6, j / 11) <= 1) raw(x + i, m + 1 + j, j === 0 ? R[0] : j === -1 ? R[7] : R[mod(j, 4) === 0 ? 3 : 4]);
});
/** The leaper from above (a shield in bands), and thrown on its back (soft, with a ring of teeth). */
export const shield = v => kept(`shield ${v}`, 34, 28, (x, b, m) => { lump(x, m, 12, 9.6, HIDE[4], body(HIDE, x, m, 12, 9.6, (i, j) => { const q = mod(j - m + Math.abs(i - x) * 0.4 + 60, 5); return q < 1 ? -3 : q < 2 ? 1 : 0; }), { ...flat, edge: HIDE[0], n: 2.6, ph: 3 }); for (let k = -3; k <= 3; k++) { rect(x - 1, m + k * 2, 2, 1, HORN[6]); } rect(x - 1, m - 7, 1, 15, HIDE[0]); });
export const belly = v => kept(`belly ${v}`, 34, 28, (x, b, m) => { lump(x, m, 12, 9.6, PALE[5], body(PALE, x, m, 12, 9.6, (i, j) => (mod(i + 60, 5) < 1 ? -1 : 0)), { ...flat, edge: HIDE[0], n: 2.6, ph: 3 }); oval(x - 2, m + 1, 5.6, 4.6, HIDE[0]); oval(x - 2, m + 1, 4.6, 3.6, v ? '#7a1c34' : '#3a0c1c'); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28 + v * 0.3; line(x - 2 + Math.cos(a) * 5, m + 1 + Math.sin(a) * 4, x - 2 + Math.cos(a) * 3, m + 1 + Math.sin(a) * 2.4, HORN[7]); } });
/** The listener under the skin, and the buds it puts up to look with. */
export const bulge = (R, k) => kept(`bulge ${R} ${k}`, 40, 26, (x, b, m) => { const r = 14 * (0.4 + k * 0.3), Q = RAMP[R]; lump(x, m, r, r * 0.62, Q[5], body(Q, x, m, r, r * 0.62, crease), { ...flat, edge: Q[1], n: 2.5, ph: k }); for (let i = 0; i < 5; i++) line(x - r * 0.7 + i * r * 0.3, m - 2, x - r * 0.6 + i * r * 0.34, m + r * 0.4, Q[3]); });
export const hole = k => kept(`hole ${k}`, 44, 28, (x, b, m) => { oval(x, m, 16, 9, HIDE[1]); oval(x, m, 13, 7, HIDE[0]); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28 + k; line(x + Math.cos(a) * 15, m + Math.sin(a) * 8.4, x + Math.cos(a) * 21, m + Math.sin(a) * 12, HIDE[i % 2]); } });
export const bud = (v, dx) => kept(`bud ${v} ${dx}`, 16, 16, (x, b, m) => { const r = 3 + v; lump(x, m, r, r, '#c8842a', (i, j) => (Math.abs(j - m) < 1 && Math.abs(i - x - dx) < r - 1 ? '#12060e' : j < m - 1 ? '#e6ae48' : j < m + 2 ? '#c8842a' : '#94561c'), { ...flat, edge: HIDE[0], n: 2.5, ph: v }); raw(x - 2, m - 2, '#fff2c8'); });
/** What is left of any of them. */
export const husk = v => kept(`husk ${v}`, 56, 32, (x, b) => { for (let k = 0; k < 10; k++) { const a = k / 9 * Math.PI, d = Math.cos(a), h = 6 + k % 3 * 3; shaft(path([[x + d * 11, b - 6, 1.6], [x + d * 19, b - 7 - h, 1.3], [x + d * 23, b - 2 + Math.sin(a) * 2, 0.8]]), '#7a4a54', { plain: 1 }); } const R = HIDE.map(c => K.mix(c, '#8a7a80', 0.45)); lump(x, b - 7, 15, 6.6, R[5], body(R, x, b - 7, 15, 6.6, (i, j) => (mod(i + Math.floor(j * 0.6) + 60, 5) < 1 ? -2 : 0)), { ...flat, edge: R[0], n: 2.4, k: 0.12, ph: v }); });
