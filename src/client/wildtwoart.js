// Lodestone and Mossvale on the screen. Gray metal plants and a metal ground; moss on everything.
// Whatever stands at y is drawn 26 px lower, which is where your own feet are drawn.

import { grid, rnd, rect, line, get, dot, poly, quad, lump, bar, tone, mix, hash, noise, fbm, land, picture, stamp } from './dots.js';
import { standPicture } from './stormstands.js';
import { stormBeast } from './stormbeasts.js';
import { LAND } from './stormground.js';
import * as S from '../sim/wildtwo.js';

const F = 26, D = 4, BW = 56, BH = 58, MID = 28, FOOT = 55;
const R = (a, b) => a + rnd() * (b - a);

// ---- shapes shared by both ----
function leaf(x, y, a, l, w, p) {
  const ex = x + Math.sin(a) * l, ey = y - Math.cos(a) * l, mx = (x + ex) / 2, my = (y + ey) / 2, nx = Math.cos(a) * w, ny = Math.sin(a) * w;
  poly([[x, y], [mx - nx, my - ny], [ex, ey], [mx, my]], p[0], null, { bare: true });
  poly([[x, y], [mx + nx, my + ny], [ex, ey], [mx, my]], p[1], null, { bare: true });
  line(x, y, mx, my, p[2]);
}

// ---- LODESTONE: the twelve plants ----
const LEAF = [['#ffffff', '#bcc4d4', '#4a5264'], ['#dce2ee', '#7e879a', '#2a2f3e'], ['#8a93a6', '#474e62', '#1a1d29']];
const stem = pts => { bar(pts, '#4a5162'); for (let k = 1; k < pts.length; k++) line(pts[k - 1][0] - pts[k - 1][2] * 0.5, pts[k - 1][1], pts[k][0] - pts[k][2] * 0.5, pts[k][1], '#dde3ee'); };
const clump = (x, y, rx, ry, n, l, w) => {
  lump(x, y + 1, rx * 0.95, ry * 0.95, '#3a4052', null, { k: 0.22 });
  for (let k = 0; k < n; k++) {
    const a = rnd() * 6.283, d = Math.sqrt(rnd()), px = x + Math.cos(a) * d * rx, py = y + Math.sin(a) * d * ry;
    leaf(px, py, R(-2.6, 2.6), l * R(0.7, 1.2), w, LEAF[(px - x) / rx * 0.6 + (py - y) / ry > 0.25 ? 2 : (py - y) / ry < -0.3 ? 0 : 1]);
  }
};
const METAL = [
  (x, b) => { stem([[x, b, 4], [x - 2, b - 12, 3], [x + 1, b - 22, 2]]); stem([[x - 1, b - 14, 2], [x - 13, b - 26, 1]]); stem([[x, b - 17, 2], [x + 14, b - 28, 1]]); clump(x - 12, b - 29, 11, 8, 40, 6, 2); clump(x + 13, b - 30, 11, 8, 40, 6, 2); clump(x, b - 36, 14, 10, 65, 6, 2); },
  (x, b) => { stem([[x + 2, b, 4], [x - 3, b - 16, 3], [x + 2, b - 34, 2]]); for (let k = -5; k <= 5; k++) { const top = b - 40 + Math.abs(k) * 1.6, ex = x + k * 4.6, len = R(15, 30); stem([[x + 1, b - 33, 1], [x + k * 3, top, 0.7], [ex, top + 6, 0.5]]); for (let d = 0; d < len; d += 3) leaf(ex + Math.sin(d / 7 + k) * 1.6, top + 6 + d, d % 6 ? 2.6 : -2.6, 5, 1.5, LEAF[d < 8 ? 0 : d < 18 ? 1 : 2]); } },
  (x, b) => { stem([[x, b, 3.5], [x, b - 44, 1]]); for (let t = 0; t < 9; t++) { const y = b - 9 - t * 4.4, r = 19 - t * 1.8; for (const s of [-1, 1]) for (let q = 2; q < r; q += 3) { leaf(x + s * q, y + q * 0.28, s * R(2, 2.6), 6, 1.7, LEAF[s < 0 ? 0 : 1]); leaf(x + s * q, y + q * 0.2, s * 1.3, 4, 1.3, LEAF[s < 0 ? 1 : 2]); } } leaf(x, b - 42, 0, 8, 2, LEAF[0]); },
  (x, b) => { const br = (px, py, a, l, w, d) => { const ex = px + Math.sin(a) * l, ey = py - Math.cos(a) * l; stem([[px, py, w], [ex, ey, w * 0.6]]); if (d > 0) { br(ex, ey, a - R(0.4, 0.9), l * 0.75, w * 0.6, d - 1); br(ex, ey, a + R(0.4, 0.9), l * 0.75, w * 0.6, d - 1); } else if (rnd() < 0.8) clump(ex, ey, 4, 3, 5, 4, 1.4); }; br(x, b, -0.1, 16, 4.5, 3); },
  (x, b) => { for (const [a, l] of [[-1.25, 26], [1.25, 27], [-0.65, 34], [0.7, 32], [0.05, 36]]) { let px = x, py = b - 2, q = a * 0.35; for (let k = 0; k < 11; k++) { q += a * 0.11; const ex = px + Math.sin(q) * l / 11, ey = py - Math.cos(q) * l / 11; stem([[px, py, 0.9], [ex, ey, 0.6]]); const s = 8 - k * 0.55; leaf(ex, ey, q - 1.25, s, 1.6, LEAF[0]); leaf(ex, ey, q + 1.25, s, 1.6, LEAF[1]); px = ex; py = ey; } } },
  (x, b) => { for (const dx of [-9, 0, 10]) stem([[x, b, 2], [x + dx, b - 12, 0.8]]); clump(x - 12, b - 10, 10, 8, 38, 6, 2); clump(x + 12, b - 11, 11, 9, 40, 6, 2); clump(x, b - 18, 14, 11, 60, 6, 2); for (const [dx, dy] of [[-10, 17], [4, 25], [13, 12], [-2, 10]]) lump(x + dx, b - dy, 2.4, 2.4, '#f2f5fa', null, { n: 2.2, k: 0.02 }); },
  (x, b) => { for (let k = 0; k < 30; k++) { const bx = x + R(-12, 12), a = (bx - x) / 26 + R(-0.25, 0.25), l = R(14, 30), mx = bx + Math.sin(a) * l * 0.6, my = b - l * 0.7, ex = mx + Math.sin(a * 2.4) * l * 0.4, ey = my - Math.cos(a * 2.4) * l * 0.4; bar([[bx, b, 1.3], [mx, my, 0.9], [ex, ey, 0.4]], LEAF[k % 3][1], null, { bare: true }); line(bx - 1, b, mx - 1, my, LEAF[k % 3][0]); line(mx - 1, my, ex, ey, LEAF[k % 3][0]); } },
  (x, b) => { for (const [dx, h] of [[-14, 27], [-6, 39], [3, 33], [11, 42], [17, 22]]) { const tx = x + dx * 1.15; stem([[x + dx * 0.5, b, 1.3], [x + dx * 0.8, b - h * 0.5, 1], [tx, b - h, 0.8]]); leaf(x + dx * 0.6, b - 4, dx < 0 ? -0.8 : 0.8, 16, 2, LEAF[1]); for (let k = 0; k < 8; k += 2) { leaf(tx, b - h + k, -0.7, 4.5, 1.6, LEAF[0]); leaf(tx, b - h + k, 0.7, 4.5, 1.6, LEAF[1]); } leaf(tx, b - h, 0, 5, 1.6, LEAF[0]); } },
  (x, b) => { for (const [a, h, l, w] of [[-1.15, 10, 18, 7], [1.2, 9, 19, 7], [-0.5, 21, 19, 8], [0.6, 19, 20, 8], [0, 10, 18, 7]]) { const sx = x + Math.sin(a) * h, sy = b - Math.cos(a) * h; stem([[x, b, 2], [sx, sy, 1]]); leaf(sx, sy, a * 1.15, l, w, LEAF[a < 0 ? 0 : 1]); for (let k = 5; k < l - 4; k += 4) { const px = sx + Math.sin(a * 1.15) * k, py = sy - Math.cos(a * 1.15) * k; for (const s of [-0.9, 0.9]) line(px, py, px + Math.sin(a * 1.15 + s) * w * 0.6, py - Math.cos(a * 1.15 + s) * w * 0.6, '#3c4352'); } } },
  (x, b) => { for (const [dx, h, r] of [[-13, 21, 7], [1, 34, 9], [14, 24, 8]]) { stem([[x + dx * 0.4, b, 1.4], [x + dx * 0.8, b - h * 0.5, 1], [x + dx, b - h, 0.9]]); leaf(x + dx * 0.6, b - h * 0.35, dx < 0 ? -1.2 : 1.2, 10, 3, LEAF[1]); for (let k = 0; k < 7; k++) leaf(x + dx, b - h, k / 7 * 6.283 + 0.3, r, 2.8, LEAF[k < 2 || k > 4 ? 0 : 1]); lump(x + dx, b - h, 2.4, 2.4, '#343a4a', null, { n: 2.2 }); rect(x + dx - 1, b - h - 1, 1, 1, '#ffffff'); } clump(x, b - 3, 16, 3, 16, 6, 2); },
  (x, b) => { lump(x - 2, b - 7, 14, 8, '#586072', null, { k: 0.16 }); line(x - 12, b - 11, x - 2, b - 14, '#e8edf6'); for (const [s, len] of [[-1, 20], [1, 22]]) { let px = x + s * 3, py = b - 16; for (let k = 0; k < len; k += 3) { const ex = x + s * (3 + k), ey = Math.min(b - 1, b - 16 + k * 0.6 + Math.sin(k / 4) * 3); stem([[px, py, 1], [ex, ey, 0.8]]); leaf(ex, ey, s * (k % 6 ? 0.5 : 2.4), 6.5, 2.6, LEAF[k % 6 ? 0 : 1]); px = ex; py = ey; } } clump(x - 2, b - 15, 9, 4, 14, 6, 2.4); },
  (x, b) => { for (const [n, l, w, y, p] of [[7, 22, 5, 5, 1], [6, 17, 4.6, 8, 0], [4, 11, 4, 11, 0]]) for (let k = 0; k < n; k++) { const a = -1.5 + 3 * (k + 0.5) / n; leaf(x, b - y, a, l * (1 - Math.abs(a) * 0.1), w, LEAF[Math.min(2, p + (k > n / 2 ? 1 : 0))]); } },
];

METAL.push(
  (x, b) => { for (const [dx, h, w] of [[-11, 20, 5], [10, 26, 5], [0, 42, 8]]) { poly([[x + dx - w, b], [x + dx - w, b - h], [x + dx, b - h - w], [x + dx, b]], '#eef4ff'); poly([[x + dx, b], [x + dx, b - h - w], [x + dx + w, b - h], [x + dx + w, b]], '#59627a'); line(x + dx, b - 1, x + dx, b - h - w, '#ffffff'); } },
  (x, b) => { lump(x - 4, b - 9, 14, 10, '#8a93a6', null, { k: 0.18 }); lump(x + 12, b - 5, 9, 6, '#5c6478', null, { k: 0.2 }); line(x - 13, b - 13, x - 3, b - 17, '#f4f8ff'); },
);

// more trees, so that no area has only one
METAL.push(
  (x, b) => { stem([[x, b, 4.5], [x + 8, b - 12, 3.5], [x - 7, b - 26, 2.6], [x + 5, b - 38, 1.6]]); clump(x + 13, b - 20, 8, 5, 20, 5, 2); clump(x - 13, b - 32, 9, 6, 24, 5, 2); clump(x + 7, b - 43, 12, 7, 40, 5, 2); },
  (x, b) => { stem([[x, b, 3], [x, b - 22, 2]]); clump(x, b - 36, 18, 16, 130, 5, 1.8); },
  (x, b) => { stem([[x + 3, b, 3.5], [x - 2, b - 18, 2.6], [x, b - 36, 2]]); for (const a of [-2.3, -1.6, -0.9, -0.2, 0.2, 0.9, 1.6, 2.3]) { let px = x, py = b - 36, q = a * 0.7; for (let k = 0; k < 6; k++) { q += a * 0.13; const ex = px + Math.sin(q) * 4.2, ey = py - Math.cos(q) * 4.2; leaf(ex, ey, q - 1.5, 7 - k * 0.6, 1.7, LEAF[0]); leaf(ex, ey, q + 1.5, 7 - k * 0.6, 1.7, LEAF[1]); stem([[px, py, 0.9], [ex, ey, 0.6]]); px = ex; py = ey; } } },
  (x, b) => { stem([[x, b, 3.5], [x, b - 20, 2.4]]); for (const [dx, dy] of [[-13, 34], [12, 36], [-1, 46], [-7, 22], [9, 23]]) { stem([[x, b - 18, 1.4], [x + dx, b - dy, 0.8]]); poly([[x + dx - 5, b - dy], [x + dx, b - dy - 9], [x + dx, b - dy + 5]], '#eef4ff'); poly([[x + dx, b - dy - 9], [x + dx + 5, b - dy], [x + dx, b - dy + 5]], '#59627a'); } },
);

// ---- MOSSVALE: moss on everything ----
const moss = (x, y, c) => { const h = hash(x >> 1, y >> 1, 6); return noise(x, y, 4, 2) > 0.66 ? tone(c, 0.24) : h < 0.18 ? tone(c, -0.28) : h > 0.86 ? tone(c, 0.34) : y % 5 === 0 && h < 0.5 ? tone(c, -0.14) : c; };
const trunk = (x, b, h, w) => {
  bar([[x - w * 1.8, b, 1.5], [x - w * 0.6, b - 5, 2.4]], '#456030', moss); bar([[x + w * 1.8, b, 1.5], [x + w * 0.6, b - 5, 2.4]], '#456030', moss);
  bar([[x, b - 2, w + 1.5], [x - 2, b - h * 0.5, w], [x + 1, b - h, w * 0.75]], '#557438', moss);
};
const crown = (x, y, rx, ry, hang) => {
  lump(x, y, rx, ry, '#66883a', moss, { k: 0.2 });
  for (let k = -rx + 3; k < rx - 2; k += 5) { const l = 3 + (hash(k, rx, 1) * hang | 0); bar([[x + k, y + ry - 4, 1.8], [x + k + (hash(k, ry, 2) * 4 - 2), y + ry + l, 0.5]], '#7a9a48'); }
};
const tuft = (x, b, c) => { for (let d = -3; d <= 3; d++) bar([[x + d, b, 1.1], [x + d * 4, b - 12 + Math.abs(d) * 2.4, 0.4]], tone(c, (d & 1) * 0.16)); };
const cushion = (x, b, rx, ry, c) => { lump(x, b - ry, rx, ry, c, moss); for (let d = 0; d < 6; d++) rect(x - rx + 2 + (hash(d, rx, 3) * (rx * 2 - 4) | 0), b - ry * 2 + 2 + (hash(d, ry, 4) * ry | 0), 2, 2, tone(c, 0.34)); };
const MOSSY = [
  (x, b) => { trunk(x, b, 36, 5); crown(x, b - 40, 24, 11, 18); },
  (x, b) => { trunk(x, b, 30, 6); crown(x - 8, b - 32, 16, 9, 14); crown(x + 10, b - 40, 15, 9, 20); },
  (x, b) => { trunk(x, b, 44, 4); crown(x, b - 45, 15, 9, 24); crown(x + 2, b - 26, 9, 5, 10); },
  (x, b) => { trunk(x, b, 28, 7); crown(x, b - 33, 22, 13, 9); crown(x - 6, b - 44, 11, 7, 6); },
  (x, b) => { cushion(x, b, 17, 9, '#5c7c34'); cushion(x + 10, b, 9, 5, '#7c9c3c'); },
  (x, b) => { cushion(x - 6, b, 11, 8, '#48682c'); cushion(x + 8, b, 10, 6, '#6c8c34'); tuft(x + 1, b, '#7c9c3c'); },
  (x, b) => tuft(x, b, '#6c8c34'),
  (x, b) => { tuft(x - 7, b, '#54742c'); tuft(x + 8, b, '#7c9c3c'); },
  (x, b) => { tuft(x, b, '#54742c'); for (const [dx, h] of [[-8, 12], [1, 17], [9, 10]]) { rect(x + dx, b - h, 1, h, '#c8b458'); quad(x + dx - 1, b - h - 3, 3, 3, '#f0d870'); } },
  (x, b) => { for (const [dx, h, r] of [[-8, 9, 4], [3, 15, 5], [11, 7, 3]]) { rect(x + dx - 1, b - h, 2, h, '#4c6c58'); lump(x + dx, b - h - 2, r, r - 1, '#a8f0b0', null, { n: 2.2 }); } cushion(x, b, 13, 3, '#48682c'); },
  (x, b) => { lump(x, b - 11, 9, 10, '#a89468', moss); rect(x - 3, b - 23, 7, 3, '#2a1c18'); cushion(x, b, 12, 3, '#54742c'); },
  (x, b) => { poly([[x - 16, b], [x - 14, b - 20], [x - 5, b - 27], [x + 2, b - 16], [x + 11, b - 22], [x + 16, b]], '#556c40', moss); poly([[x - 6, b], [x - 6, b - 9], [x, b - 13], [x + 4, b]], '#1a2018'); },
];

MOSSY.push(
  (x, b) => { bar([[x, b, 6], [x - 3, b - 22, 4], [x + 4, b - 40, 3]], '#557438', moss); for (let k = -5; k <= 5; k++) { const top = b - 46 + Math.abs(k) * 2, ex = x + k * 4.4, len = 14 + (hash(k, 3, 8) * 24 | 0); bar([[x + 2, b - 40, 1.4], [ex, top, 1]], '#66883a', moss); bar([[ex, top, 1.8], [ex + Math.sin(k) * 2, top + len, 0.5]], k % 2 ? '#90a850' : '#6c8c34'); } lump(x + 3, b - 44, 13, 7, '#7c9c3c', moss); },
  (x, b) => { trunk(x - 9, b, 30, 4); trunk(x + 8, b, 42, 4); crown(x - 12, b - 33, 13, 9, 10); crown(x + 10, b - 44, 14, 10, 14); },
  (x, b) => { for (const [dx, h, r] of [[-8, 34, 13], [10, 20, 9]]) { bar([[x + dx, b, 4.5], [x + dx - 3, b - h * 0.6, 3], [x + dx, b - h, 2.4]], '#c8c0a0'); poly([[x + dx - r, b - h], [x + dx - r * 0.3, b - h - r], [x + dx, b - h - r * 1.25], [x + dx + r * 0.3, b - h - r], [x + dx + r, b - h]], '#4c9088'); for (let d = 0; d < 3; d++) rect(x + dx - r * 0.5 + d * r * 0.4, b - h - 4 - d % 2 * 4, 2, 2, '#c8f8d8'); } },
);

const sink = (c, amount) => { for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) { const was = get(x, y); if (was) dot(x, y, mix(was, c, amount)); } };
MOSSY.push(
  (x, b) => { for (const [dx, h, r] of [[-12, 16, 9], [11, 22, 11], [1, 36, 15]]) { bar([[x + dx, b, 4], [x + dx, b - h, 2.6]], '#c8c0a0'); lump(x + dx, b - h - 3, r, r * 0.55, '#8a6ab0', null, { n: 2.4 }); for (let d = 0; d < 4; d++) rect(x + dx - r + 3 + (hash(d, r, 2) * (r * 2 - 7) | 0), b - h - 6 + (hash(d, r, 5) * 5 | 0), 2, 2, '#d8f8e0'); } },
  (x, b) => { for (const [dx, h] of [[-11, 26], [-3, 36], [5, 30], [12, 22]]) { line(x + dx, b, x + dx, b - h, '#8cac58', 2); quad(x + dx - 1, b - h, 4, 9, '#8a5a38'); rect(x + dx, b - h - 4, 1, 4, '#c8b458'); } tuft(x, b, '#4c6c38'); },
  (x, b) => { for (const [dx, h, c] of [[-13, 9, '#f8f0d8'], [-5, 15, '#f0a8c0'], [4, 8, '#f0d060'], [11, 13, '#f8f0d8'], [16, 6, '#f0a8c0']]) { rect(x + dx, b - h, 1, h, '#5c7c34'); quad(x + dx - 2, b - h - 4, 5, 4, c); rect(x + dx, b - h - 3, 1, 1, '#a86830'); } tuft(x, b, '#88a840'); },
  (x, b) => { lump(x, b - 8, 24, 9, '#24443c', null, { n: 2.2, k: 0.14 }); for (const [dx, dy] of [[-12, 8], [3, 11], [13, 5]]) { lump(x + dx, b - dy, 7, 3, '#78a848', null, { n: 2.2, k: 0.03 }); rect(x + dx, b - dy - 1, 6, 1, '#24443c'); } rect(x - 4, b - 6, 8, 1, '#8cc8c0'); },
);

const plant = (set, name, k, v) => picture(`${name}${k}.${v}`, BW, BH, () => { set[k](MID, FOOT); if (v) sink(name === 'ls' ? '#565d70' : '#1c3018', 0.4); });
const at = (ctx, c, x, y, cx, cy) => stamp(ctx, c, x, y + F + (BH - FOOT) * D, cx, cy, D);

// ---- the ground ----
const RIPPLE = (x, y) => Math.sin((y + x * 0.3 + noise(x, y, 40, 5) * 34) / 7);
const metalGround = land((x, y) => {
  const d = Math.min(...S.POOLS.map(([px, py]) => Math.abs(Math.hypot(x * D - px, y * D - py) - (S.INNER + S.OUTER) / 2))) + (noise(x, y, 6, 3) - 0.5) * 26;
  const half = (S.OUTER - S.INNER) / 2;
  if (d < half) { const s = Math.sin(d / 17 + noise(x, y, 18, 8) * 6); return d > half - 9 ? '#3a4050' : s > 0.86 ? '#ffffff' : s > 0.4 ? '#d4dcea' : '#aab4c8'; }
  const wx = x + (noise(x, y, 23, 31) - 0.5) * 26, wy = y + (noise(x, y, 19, 32) - 0.5) * 22, v = fbm(wx, wy, 46, 41), r = RIPPLE(wx, wy), h = hash(x >> 1, y >> 1, 2);
  if (h < 0.02) return '#565d70';
  if (r > 0.93) return '#a6adba';
  if (r < -0.95) return '#666d7d';
  return v > 0.62 ? '#8d94a2' : v > 0.4 ? '#7e8592' : '#737a89';
}, { d: D });
const mossGround = land((x, y) => {
  const n = fbm(x, y, 34, 5), h = hash(x >> 1, y >> 1, 4);
  const rx = x * D + (noise(x, y, 11, 31) - 0.5) * 190 + (noise(x, y, 3, 33) - 0.5) * 44, ry = y * D + (noise(x, y, 11, 32) - 0.5) * 190 + (noise(x, y, 3, 34) - 0.5) * 44, a = S.areaAt(S.MOSS_SEED, rx, ry);
  const walk = S.offWalk(x * D, y * D);
  if (walk < 50) { const c = tone('#8a6a4c', hash(Math.floor(x / 5), 2, 9) < 0.4 ? -0.14 : 0.04); return walk > 42 ? tone(c, -0.45) : x % 5 === 0 ? tone(c, -0.4) : h < 0.08 ? tone(c, 0.18) : c; }
  if (S.deep(rx, ry)) return n > 0.55 ? '#2a7480' : h < 0.02 ? '#9adcd4' : h < 0.1 ? '#1c5560' : '#1f6270';
  if (a === 1) return n > 0.56 ? LAND.moss[0] : n > 0.4 ? LAND.moss[1] : LAND.moss[2];
  const [hi, mid, low] = [['#5c7c34', '#476628', '#355024'], ['#4c6c48', '#3c5a40', '#2e4834'], ['#3c5450', '#2e4244', '#243238'], ['#a0b448', '#8aa040', '#748c38']][a];
  const c = n > 0.6 ? hi : n > 0.42 ? mid : low;
  return h < 0.09 ? tone(c, 0.18) : h > 0.92 ? tone(c, -0.22) : noise(x, y, 6, 12) > 0.7 ? tone(c, 0.1) : c;
}, { d: D });

// ---- what stands ----
// Lantern Marsh's own plants, moved here: -1 stilt tree, -2 great pod, -3 pod plant
const MARSHY = { '-1': 'stilt', '-2': 'podG', '-3': 'pod' };
function growing(ctx, out, seed, keep, set, name, cx, cy, viewer) {
  for (let j = Math.floor((cy - 60) / S.CH); j <= Math.floor((cy + 900) / S.CH); j++) for (let i = Math.floor((cx - 130) / S.CW); i <= Math.floor((cx + 1090) / S.CW); i++) {
    const q = S.plantAt(seed, keep, i, j); if (!q) continue;
    const hides = q.y > viewer.y - 20 && q.y - viewer.y < (q.big ? 220 : 130) && Math.abs(q.x - viewer.x) < (q.big ? 130 : 90); // (a clearing round you, so you are never lost in it)
    out.push({ y: q.y, draw: () => { if (hides) ctx.globalAlpha = 0.16; if (q.k < 0) stamp(ctx, standPicture(MARSHY[q.k], (i * 7 + j * 13) & 3), q.x, q.y + F + 4 * D, cx, cy, D);
      else stamp(ctx, plant(set, name, q.k, (i * 7 + j * 13) & 1), q.x, q.y + F + (BH - FOOT) * D, cx, cy, D, hash(i, j, 77) < 0.5);
      ctx.globalAlpha = 1; } });
  }
}

// the five pieces of the beacon, each its own shape
const PIECE = [
  () => { lump(MID, FOOT - 17, 14, 8, '#d8e0f0', null, { n: 2.2, k: 0.03 }); lump(MID, FOOT - 19, 9, 4, '#5a6276', null, { n: 2.2, k: 0.02 }); bar([[MID, FOOT - 19, 1], [MID + 6, FOOT - 29, 0.8]], '#f4f8ff'); bar([[MID, FOOT - 10, 3], [MID, FOOT - 3, 3]], '#8a94ac'); },
  () => { for (let k = 0; k < 5; k++) { quad(MID - 9, FOOT - 27 + k * 5, 18, 3, '#e8a868'); quad(MID - 9, FOOT - 25 + k * 5, 18, 1, '#8c5c3c'); } quad(MID - 2, FOOT - 31, 4, 30, '#8a94ac'); },
  () => { quad(MID - 6, FOOT - 9, 12, 7, '#5a6276'); lump(MID, FOOT - 18, 9, 11, '#8cf0ff', null, { n: 2.2, k: 0.02 }); rect(MID - 4, FOOT - 25, 3, 5, '#ffffff'); quad(MID - 2, FOOT - 33, 4, 5, '#5a6276'); },
  () => { bar([[MID - 9, FOOT - 3, 2.4], [MID - 1, FOOT - 31, 2]], '#aab2c4'); bar([[MID + 9, FOOT - 3, 2.4], [MID + 1, FOOT - 31, 2]], '#8a94ac'); for (const y of [9, 17, 25]) bar([[MID - 7 + (y / 5 | 0), FOOT - y, 1], [MID + 7 - (y / 5 | 0), FOOT - y, 1]], '#d8e0f0'); },
  () => { poly([[MID, FOOT - 32], [MID + 11, FOOT - 17], [MID, FOOT - 3], [MID - 11, FOOT - 17]], '#e8762e'); poly([[MID, FOOT - 32], [MID + 11, FOOT - 17], [MID, FOOT - 17]], '#ffb060'); poly([[MID, FOOT - 17], [MID, FOOT - 3], [MID - 11, FOOT - 17]], '#a84c1c'); rect(MID - 5, FOOT - 23, 3, 3, '#fff0d0'); },
];
const part = i => picture(`lspart${i}`, BW, BH, PIECE[i]);
const post = on => picture(`lspost${on}`, BW, BH, () => { bar([[MID, FOOT, 5], [MID, FOOT - 24, 3]], '#5a6276'); lump(MID, FOOT - 30, 8, 8, '#c8d0e0', null, { n: 2.2 }); rect(MID - 4, FOOT - 34, 3, 3, '#ffffff'); rect(MID - 5, FOOT - 14, 11, 2, on); quad(MID - 9, FOOT - 3, 18, 3, '#3c4252'); });
/** The ground broken open over a buried piece. */
const crack = () => picture('lscrack', BW, BH, () => { lump(MID, FOOT - 5, 19, 6, '#3c4252', null, { k: 0.3 }); for (let k = 0; k < 14; k++) rect(MID - 24 + (hash(k, 1, 41) * 48 | 0), FOOT - 13 + (hash(k, 2, 41) * 15 | 0), 3, 2, k % 2 ? '#d8e0f0' : '#5a6276'); });
const stub = () => picture('lsstub', BW, 96, () => { poly([[MID - 16, 92], [MID - 9, 68], [MID - 3, 74], [MID + 2, 62], [MID + 8, 72], [MID + 16, 92]], '#8a94ac'); line(MID - 8, 72, MID - 12, 90, '#e8eef8'); quad(MID - 22, 91, 44, 4, '#3c4252'); rect(MID - 2, 80, 5, 4, '#1c2030'); });
const beacon = () => picture('lsbeacon', BW, 96, () => { poly([[MID - 14, 92], [MID - 4, 56], [MID, 50], [MID, 94]], '#aab2c4'); poly([[MID, 50], [MID + 5, 58], [MID + 15, 92], [MID, 94]], '#3c4252'); for (const y of [66, 78]) line(MID - 8, y, MID - 1, y - 5, '#e8eef8'); quad(MID - 22, 91, 44, 4, '#3c4252'); lump(MID, 41, 9, 10, '#8cf0ff', null, { n: 2.2, k: 0.02 }); rect(MID - 5, 35, 3, 5, '#ffffff'); bar([[MID - 20, 56, 1.4], [MID, 53, 1.4], [MID + 20, 56, 1.4]], '#e8a868'); });

const magnet = () => picture('lsmagnet', 16, 16, () => { bar([[3, 13, 2], [3, 7, 2], [5, 3, 2], [8, 2, 2], [11, 3, 2], [13, 7, 2], [13, 13, 2]], '#e8762e'); rect(1, 11, 5, 4, '#f4f8ff'); rect(11, 11, 5, 4, '#f4f8ff'); });
/** What you carry rides beside you. */
const carried = (ctx, out, c, viewer, cx, cy, clock, crumbs) => out.push({ y: viewer.y + 1, draw: () => {
  const t = performance.now() / 400, x = viewer.x + 44, y = viewer.y - 2 + Math.sin(t) * 4;
  stamp(ctx, c, x, y + F, cx, cy, D);
  if (crumbs) for (let k = 0; k < 6; k++) { ctx.fillStyle = k % 2 ? '#ffffff' : '#3c4252'; ctx.fillRect(Math.round((viewer.x + Math.cos(t * 2 + k) * 38) / D) * D - cx, Math.round((viewer.y + F - 30 + Math.sin(t * 2 + k) * 18) / D) * D - cy, D, D); }
} });
const dot4 = (ctx, x, y, c, cx, cy) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x / D) * D - cx, Math.round(y / D) * D - cy, D, D); };

function lodeStanding(g, ws, cx, cy, clock, viewer) {
  const ctx = g.ctx, out = [], add = (x, y, c) => out.push({ y, draw: () => at(ctx, c, x, y, cx, cy) });
  growing(ctx, out, S.LODE_SEED, S.LODE_KEEP, METAL, 'ls', cx, cy, viewer);
  for (const p of S.POSTS) for (const [x, y] of [p.bank, p.isle]) add(x, y, post('#e8762e'));
  if (ws.step === 1) add(S.MAGNET[0], S.MAGNET[1], magnet());
  if (ws.has) carried(ctx, out, magnet(), viewer, cx, cy, clock, true);
  // each buried piece: a little more of it out of the ground with every pull
  S.PIECES.forEach(([x, y], i) => {
    const pulls = ws.dug?.[i] ?? 0; if (pulls >= S.PULLS) return;
    const pulling = ws.pull?.i === i, k = (pulls + (pulling ? ws.pull.t / S.PULL : 0)) / S.PULLS;
    out.push({ y: y - 4, draw: () => {
      at(ctx, crack(), x, y + 8, cx, cy);
      const line = y + F - cy, shake = pulling ? ((clock >> 2) % 3 - 1) * D : 0;
      ctx.save(); ctx.beginPath(); ctx.rect(x - cx - 80, line - 200, 160, 200); ctx.clip();
      at(ctx, part(i), x + shake, y + Math.round((1 - k) * 24) * D, cx, cy); ctx.restore();
      if (pulling) {
        for (let n = 0; n < 10; n++) dot4(ctx, x + (hash(n, clock >> 3, 3) - 0.5) * 90, y + F - hash(n, clock >> 3, 4) * 34, n % 2 ? '#ffffff' : '#3c4252', cx, cy);
        for (let n = 0; n < 7; n++) { const f = ((clock * 0.02 + n / 7) % 1); dot4(ctx, x + (viewer.x + 34 - x) * f, y + F - 40 + (viewer.y - 30 - y + 40) * f, '#ffb060', cx, cy); }
      }
    } });
  });
  const [nx, ny] = S.NEEDLE; out.push({ y: ny, draw: () => stamp(ctx, ws.won ? beacon() : stub(), nx, ny + F + 2 * D, cx, cy, D) });
  // the pieces you have dug out wait round the foot of it
  if (!ws.won) S.PIECES.forEach((p, i) => { if ((ws.dug?.[i] ?? 0) >= S.PULLS && ws.step === 3) add(nx - 140 + i * 70, ny + 40 + (i % 2) * 24, part(i)); });
  return out;
}
// the moss that is coming for the ship, the powder, and the great tree
const patch = i => picture(`mssick2${i}`, BW, BH, () => {
  const c = ['#8a7424', '#998428', '#a89430'][i];
  for (const [dx, dy, r] of [[-12, 2, 11], [10, 1, 12], [-2, 8 + i * 3, 10]]) cushion(MID + dx, FOOT - dy + 2, r, r * 0.55, c);
  for (let k = 0; k < 9; k++) rect(MID - 18 + (hash(k, i, 31) * 36 | 0), FOOT - 18 + (hash(k, i, 32) * 14 | 0), 2, 2, k % 3 ? '#d8c860' : '#5c4c1c');
});
const dust = () => picture('msdust', BW, BH, () => { for (let k = 0; k < 70; k++) { const x = MID - 20 + (hash(k, 1, 4) * 40 | 0), y = FOOT - 9 + (hash(k, 2, 4) * 9 | 0); rect(x, y, 2, 1, k % 3 ? '#f4f0d8' : '#c8f0f0'); } });
const spot = () => picture('msspot', BW, BH, () => { for (let k = 0; k < 18; k++) rect(MID - 15 + (k % 9) * 4, FOOT - 6 + (k > 8 ? 5 : 0), 2, 1, '#d8d4a8'); });
const beds = () => picture('msbeds', 80, 40, () => { for (const [x, y, rx] of [[24, 30, 18], [52, 34, 22], [44, 24, 16]]) { lump(x, y, rx, rx * 0.42, '#e8e4c8', null, { k: 0.14 }); for (let k = 0; k < 12; k++) rect(x - rx + 4 + (hash(k, x, 2) * (rx * 2 - 8) | 0), y - 6 + (hash(k, y, 3) * 9 | 0), 2, 2, k % 2 ? '#ffffff' : '#90e0e0'); } });
const pouch = n => picture(`mspouch${n}`, 18, 20, () => { lump(9, 13, 7, 6, '#b89868', null, { n: 2.4 }); quad(6, 3, 6, 5, '#b89868'); rect(5, 7, 8, 2, '#6a4a28'); for (let k = 0; k < n; k++) rect(5 + (k % 3) * 3, 11 + (k > 2 ? 4 : 0), 2, 2, '#f8f8e0'); });
const BW2 = 168, BH2 = 74;
const great = well => picture(`msgreat2${well}`, BW2, BH2, () => {
  const m = 84, f = 70, bark = well ? '#7c5a38' : '#585c38', sick = well ? undefined : moss;
  const leaves = well ? ['#3c6c2c', '#4c8434', '#649c3c', '#80b448'] : ['#4c4c28', '#645c28', '#7c7030', '#94843c'];
  for (const [dx, k] of [[-64, -1], [-30, -0.5], [28, 0.5], [62, 1]]) bar([[m + k * 9, f - 20, 8], [m + k * 30, f - 7, 5], [m + dx, f - 1, 2]], bark, sick);
  bar([[m - 2, f - 4, 17], [m - 5, f - 20, 11], [m + 3, f - 38, 9]], bark, sick);
  for (const [dx, dy] of [[-56, 36], [54, 39], [-26, 45], [28, 47], [0, 50]]) bar([[m, f - 30, 6], [m + dx * 0.5, f - dy + 5, 4], [m + dx, f - dy, 2]], bark, sick);
  for (const x of [-7, 0, 6]) bar([[m + x, f - 8, 1], [m + x - 2, f - 40, 0.8]], well ? '#5c3c24' : '#3c4428');
  // the crown: darkest clumps first and lowest, lightest on top
  for (let layer = 0; layer < 4; layer++) for (let k = 0; k < 26 - layer * 4; k++) {
    const a = hash(k, layer, 21) * 6.283, r = Math.sqrt(hash(k, layer, 22)), x = m + Math.cos(a) * r * (70 - layer * 9), y = f - 40 - layer * 3 + Math.sin(a) * r * (14 - layer * 2.5);
    lump(x, y, 8 + hash(k, layer, 23) * 5, 5 + hash(k, layer, 24) * 3, leaves[layer], sick, { k: 0.34 });
  }
  // long vines: heavy with sick moss, or with glowing berries
  for (let k = 0; k < 27; k++) {
    const x = m - 68 + k * 5.2 + (hash(k, 1, 9) * 3 | 0), top = f - 36 + (hash(k, 3, 9) * 7 | 0) + (Math.abs(x - m) < 20 ? -4 : 0), len = 6 + (hash(k, 2, 9) * 17 | 0), end = x + Math.sin(k) * 3;
    bar([[x, top, 0.9], [end, top + len, 0.5]], well ? '#5c9434' : '#8c8c44');
    if (well) for (let d = len; d > 4; d -= 11) { const bx = x + (end - x) * d / len; rect(bx - 2, top + d - 1, 4, 3, '#f8b830'); rect(bx - 1, top + d - 2, 2, 5, '#f8b830'); rect(bx - 1, top + d - 1, 2, 1, '#fff8c0'); }
    else for (let d = len; d > 4; d -= 11) lump(x + (end - x) * d / len, top + d, 2.4, 3.2, '#a89838', null, { k: 0.4 });
  }
  if (!well) for (const [dx, dy] of [[-30, 14], [14, 30], [-8, 8], [34, 9], [-52, 8]]) cushion(m + dx, f - dy, 11, 6, '#8a7c2c');
});
const bunch = () => picture('msbunch2', BW, BH, () => {
  bar([[MID, FOOT - 26, 0.9], [MID, FOOT - 6, 0.6]], '#5c9434');
  for (const [dx, dy] of [[-4, 14], [3, 18], [1, 7], [-2, 22], [5, 10]]) { rect(MID + dx - 2, FOOT - dy - 1, 4, 3, '#f8b830'); rect(MID + dx - 1, FOOT - dy - 2, 2, 5, '#f8b830'); rect(MID + dx - 1, FOOT - dy - 1, 2, 1, '#fff8c0'); }
});
const halo = (ctx, x, y, r) => { for (const [k, a] of [[1, 0.07], [0.66, 0.1], [0.4, 0.13]]) { ctx.fillStyle = `rgba(255,214,90,${a})`; const w = Math.round(r * k / D) * D, h = Math.round(r * k * 0.7 / D) * D; ctx.fillRect(x - w, y - h, w * 2, h * 2); } };

function mossStanding(g, ws, cx, cy, clock, viewer) {
  const ctx = g.ctx, out = [], add = (x, y, c) => out.push({ y, draw: () => at(ctx, c, x, y, cx, cy) });
  growing(ctx, out, S.MOSS_SEED, S.MOSS_KEEP, MOSSY, 'ms', cx, cy, viewer);
  // the marsh's animals: boglets that hop off when you come, and mire striders out on the water
  for (const [x, y, k] of [[3330, 7300, 20], [4170, 7830, 20], [2500, 8670, 20], [3830, 9170, 20], [13830, 8830, 20], [13170, 9920, 20], [2830, 7670, 22], [4330, 8500, 22], [13580, 9580, 22]]) {
    if (Math.abs(x - cx - 480) > 640 || Math.abs(y - cy - 320) > 480) continue;
    const mood = Math.max(0, 1 - Math.hypot(viewer.x - x, viewer.y - y) / 320);
    out.push({ y, draw: () => stormBeast(ctx, x - cx, y + F - cy, k, clock, x % 200 < 100, mood) });
  }
  // the infection round the ship, as near as it has got
  const creep = ws.creep ?? S.CREEP_FROM;
  for (let ring = 0; ring < 5; ring++) { const r = creep + ring * 85, n = Math.round(r / 17); for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + hash(i, ring, 5) * 0.12, x = Math.round(S.PAD.x + Math.cos(a) * (r + hash(i, ring, 6) * 50)), y = Math.round(S.PAD.y + Math.sin(a) * (r + hash(i, ring, 7) * 50) / 1.25);
    if (r <= S.CREEP_FROM + 90 && x > cx - 130 && x < cx + 1090 && y > cy - 60 && y < cy + 760) add(x, y, patch((i + ring) % 3));
  } }
  if (ws.ring) S.RING.forEach(([x, y], i) => { if (ws.ring[i]) add(x, y - 6, dust()); else if (ws.step === 1) add(x, y - 6, spot()); });
  add(...S.POWDER, beds());
  const [tx, ty] = S.TREE, well = ws.step >= 3 ? 1 : 0;
  out.push({ y: ty + 210, draw: () => { if (well) halo(ctx, tx - cx, ty + 60 - cy, 380); ctx.globalAlpha = viewer.y < ty + 190 && viewer.y > ty - 200 && Math.abs(viewer.x - tx) < 300 ? 0.35 : 1; stamp(ctx, great(well), tx, ty + F + 52 * D, cx, cy, D); ctx.globalAlpha = 1; } });
  if (ws.step === 2 && ws.roots) S.ROOTS.forEach(([x, y], i) => { add(x, y, ws.roots[i] ? dust() : spot()); });
  if (ws.step === 3) S.BERRY.forEach(([x, y], i) => { if (!ws.berries[i]) out.push({ y, draw: () => { halo(ctx, x - cx, y - 40 - cy, 60); at(ctx, bunch(), x, y, cx, cy); } }); });
  if (ws.pouch > 0) carried(ctx, out, pouch(ws.pouch), viewer, cx, cy, clock);
  return out;
}

let me = null; // (whose suit the plates show)
export const artLodestone = {
  paint: (g, ws, cx, cy, clock, viewer) => { me = viewer; metalGround(g.ctx, cx, cy - F); },
  standing: lodeStanding,
  hud(g) {
    if (!me || (me.iron ?? 5) >= 5) return;
    for (let i = 0; i < 5; i++) {
      g.ctx.fillStyle = '#14101e'; g.ctx.fillRect(312 + i * 21, 48, 18, 18);
      g.ctx.fillStyle = i < me.iron ? '#d8e2f0' : '#4a4a5c'; g.ctx.fillRect(315 + i * 21, 51, 12, 12);
    }
  },
};
export const artMossvale = { paint: (g, ws, cx, cy) => mossGround(g.ctx, cx, cy - F), standing: mossStanding };

/** For the Test world's hall and the slideshow (client/gallery). */
export const PIECES = { low: BH - FOOT, metal: k => plant(METAL, 'ls', k, 0), mossy: k => plant(MOSSY, 'ms', k, 0), post, part, stub, beacon, magnet, crack, patch, dust, beds, pouch, great, bunch };