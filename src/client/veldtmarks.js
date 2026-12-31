// The big things the town's story is about, its guards, and its small finds. 4 pixels a dot, painted once. Drawing only.
// Every picture stands on its bottom row but four (shadow), as the things in veldtprops.js do.

import { picture, stamp, tone, mix, hash, fbm, rect, dot, quad, poly, lump, bar, line, rough, planks, boards, shingle, block } from './dots.js';
import { textWidth } from './pixeltext.js';

const { round, sin, cos, floor, abs, min, max, PI } = Math;
const WOOD = '#9a6844', DARK = '#4e3230', PALE = '#d8b080', ROPE = '#d8bc88', IRON = '#6a6678', BRASS = '#e0a838', GOLD = '#ffc83c', INK = '#24121a', BONE = '#f0e4cc', S = { rag: 0 };
const pic = (key, w, h, f) => picture('vmark ' + key, w, h + 4, () => { const was = rough(0); f(h); rough(was); });
const shade = (x, b, w) => { for (let j = 0; j < 4; j++) for (let i = j * 2; i < w - j * 2; i++) if (j < 2 || (i + j) % 2 === 0) dot(x + i, b + j, '#1c1018'); };
const winding = (x, y, c) => (y % 3 === 0 ? tone(c, -0.34) : (x + y) % 5 === 0 ? tone(c, 0.24) : c);

// ---- the wall of great sewing pins
const HEADS = ['#d8504a', '#e8b83c', '#4a8a9a', '#f0e4cc', '#7a4a90', '#5a8a4a'];
export const pin = (v, small, snow = false) => pic(`pin ${v} ${small} ${snow}`, 13, small ? 26 : 36, b => { shade(2, b, 8); const n = small ? 20 : 30, x = 5 + (v % 3 === 0 ? 1 : 0); for (let y = b - n; y < b; y++) { dot(x, y, '#d8d8e4'); dot(x + 1, y, '#8a8698'); dot(x - 1, y, INK); dot(x + 2, y, INK); } const c = snow ? '#e8eef6' : HEADS[v % 6]; lump(x + 1, b - n - 1, 4, 4, c, null, { ...S, k: 0.02 }); rect(x - 1, b - n - 4, 2, 2, tone(c, 0.6)); });
/** The thread from pin to pin, sagging. */
export function wallThread(ctx, a, b, cx, cy, h) { const n = max(1, round(abs(b.x - a.x) / 4)), up = b.x === a.x ? round(abs(b.y - a.y) / 4) : 0; for (const [k, col] of [[0.86, '#d8504a'], [0.48, '#e8c878']]) for (let i = 0; i <= (up || n); i++) { const t = i / (up || n), X = floor((a.x + (b.x - a.x) * t) / 4) * 4 - cx, Y = floor((a.y + (b.y - a.y) * t - h * k + sin(t * PI) * 7) / 4) * 4 - cy; ctx.fillStyle = i % 4 === 3 ? tone(col, -0.3) : col; ctx.fillRect(X, Y, 4, 4); ctx.fillStyle = INK; ctx.fillRect(X, Y + 4, 4, 4); } }

// ---- the three winches' looks, and what stands over them
function drum(x, y, w, f, c = ROPE) { quad(x, y, w, 9, c, winding, S); for (const i of [x - 3, x + w]) quad(i, y - 2, 4, 13, WOOD, null, S); const a = f * PI / 4; line(x + w + 6, y + 4, x + w + 6 + round(cos(a) * 6), y + 4 + round(sin(a) * 6), IRON, 2); rect(x + w + 5 + round(cos(a) * 6), y + 3 + round(sin(a) * 6), 4, 4, '#d8504a'); }
export const wellArt = f => pic(`well ${f}`, 48, 54, b => { shade(5, b, 38); for (const x of [7, 37]) quad(x, b - 40, 4, 34, WOOD, planks, S); poly([[2, b - 38], [12, b - 50], [36, b - 50], [46, b - 38]], '#a8463a', shingle, S); drum(14, b - 34, 18, f); line(22, b - 25, 22, b - 14, GOLD); quad(5, b - 13, 38, 13, '#b0988a', block, S); quad(9, b - 14, 30, 4, '#1c1826', null, S); rect(11, b - 12, 26, 2, '#2c5a78'); });
export const winchArt = f => pic(`winch ${f}`, 44, 40, b => { shade(4, b, 34); for (const x of [6, 32]) { poly([[x - 3, b], [x + 1, b - 26], [x + 4, b - 26], [x + 8, b]], WOOD, planks, S); } drum(12, b - 24, 17, f); quad(2, b - 4, 38, 4, DARK, null, S); });

/** The big door: a great door, standing by itself, that is all face. n: angry or not. */
export const doorArt = (f, gone) => pic(`door ${f} ${gone}`, 74, 88, b => {
  shade(4, b, 66); quad(5, b - 80, 64, 80, '#6a4436', block, S); poly([[3, b - 74], [10, b - 86], [64, b - 86], [71, b - 74]], '#a8463a', shingle, S); quad(13, b - 66, 48, 66, '#1c1018', null, S);
  if (gone) { rect(14, b - 65, 46, 64, '#120a14'); quad(56, b - 64, 7, 64, '#a87848', planks, S); for (const y of [b - 56, b - 14]) rect(54, y, 8, 5, BRASS); return; }
  quad(15, b - 64, 44, 64, '#b07c4c', planks, S); for (const y of [b - 58, b - 12]) { rect(15, y, 40, 5, IRON); rect(15, y, 40, 1, '#a8a4b4'); rect(10, y - 2, 8, 9, BRASS); rect(12, y, 2, 2, INK); rect(12, y + 4, 2, 2, INK); }
  const o = f ? 3 : 1; for (const x of [23, 41]) { rect(x, b - 45, 11, 2 + o, INK); for (let i = 0; i < 11; i += 3) rect(x + i, b - 47, 1, 2, '#d8504a'); if (f) rect(x + 4, b - 44, 3, 3, GOLD); } quad(33, b - 40, 8, 10, BRASS, null, S); rect(36, b - 32, 2, 3, INK); poly([[21, b - 25], [53, b - 25], [49, b - 17 + o], [25, b - 17 + o]], '#2a1018', null, S); for (let i = 25; i < 50; i += 5) rect(i, b - 24, 3, 3, BONE);
});
/** The forge: bells and horns were cast here. lit: the fire is in. */
export const forgeArt = (f, open) => pic(`forge ${f} ${open}`, 82, 108, b => {
  shade(3, b, 76); quad(6, b - 58, 70, 58, '#8a7278', block, S); poly([[1, b - 54], [14, b - 82], [68, b - 82], [81, b - 54]], '#4a5a74', shingle, S); quad(56, b - 104, 13, 30, '#7a6468', block, S); quad(54, b - 106, 17, 4, '#a89498', null, S);
  quad(24, b - 76, 24, 17, '#2a1a24', null, S); line(36, b - 76, 36, b - 68, GOLD); lump(36, b - 65, 5, 4, BRASS, null, S); // the loft's hatch, with a bell in it
  bar([[12, b - 46, 2], [22, b - 47, 3], [30, b - 44, 7]], BRASS, null, S); rect(16, b - 51, 2, 4, '#c8902c'); rect(20, b - 51, 2, 4, '#c8902c'); // a horn over the door, the sign of the house
  quad(27, b - 36, 28, 36, '#2a1420', null, S); if (open) { rect(29, b - 33, 24, 32, '#120a14'); rect(29, b - 12, 24, 11, '#7a2c1c'); } else { quad(29, b - 34, 11, 34, WOOD, planks, S); quad(42, b - 34, 11, 34, WOOD, planks, S); for (const [x, y] of [[36, 20], [39, 16], [42, 20]]) { rect(x, b - y, 3, 5, BRASS); rect(x + 1, b - y + 1, 1, 2, INK); } }
  quad(60, b - 26, 15, 26, '#3a2430', null, S); for (let i = 0; i < 11; i++) { const h = 5 + floor(hash(i, f, 7) * 11); for (let j = 0; j < h; j++) dot(62 + i, b - 3 - j, j < h * 0.35 ? '#fff0a8' : j < h * 0.7 ? '#ffb43c' : '#e8602c'); } rect(60, b - 3, 15, 2, '#8a3a20');
  for (let i = 0; i < 3; i++) quad(9 + i * 5, b - 22 + i % 2 * 4, 4, 9, '#ffc878', null, S);
});
/** The long wall: a gallery wall that is one long painted face. */
export const maskArt = (f, gone) => pic(`mask ${f} ${gone}`, 84, 102, b => {
  shade(3, b, 78); quad(4, b - 88, 76, 88, '#7a6a80', block, S); quad(1, b - 94, 82, 8, '#a898a8', null, S); for (const x of [6, 70]) { quad(x, b - 86, 8, 86, '#c8b8c0', (p, q, c) => (p % 3 === 0 ? tone(c, -0.2) : c), S); }
  if (gone) { quad(18, b - 80, 48, 80, '#2a1c30', null, S); quad(28, b - 34, 28, 34, '#120a14', null, S); return; }
  poly([[24, b - 82], [60, b - 82], [66, b - 60], [62, b - 24], [50, b - 6], [34, b - 6], [22, b - 24], [18, b - 60]], '#f0e4d4', (p, q, c) => (hash(p >> 1, q >> 1, 5) > 0.93 ? tone(c, -0.12) : c), S);
  for (const [x, s] of [[27, 1], [47, -1]]) { poly([[x, b - 60 + (s > 0 ? 3 : 0)], [x + 11, b - 60 + (s > 0 ? 0 : 3)], [x + 10, b - 54], [x + 1, b - 54]], '#2a1420', null, S); if (f) rect(x + 4 + (f - 1) * 2, b - 59, 3, 4, '#d8504a'); line(x - 1, b - 66 + (s > 0 ? 2 : 0), x + 11, b - 66 + (s > 0 ? 0 : 2), '#4a2a5a', 2); }
  poly([[40, b - 56], [44, b - 56], [47, b - 34], [37, b - 34]], '#d8c4b4', null, S); for (let i = 0; i < 24; i++) { const y = b - 22 + round(sin(i / 23 * PI) * -5); rect(30 + i, y, 1, 3, '#c23c4a'); dot(30 + i, y + 1, INK); } rect(26, b - 46, 5, 5, '#e89a9a'); rect(53, b - 46, 5, 5, '#e89a9a'); for (const [x, y] of [[42, 78], [38, 73], [46, 73]]) rect(x, b - y, 3, 3, '#7a4a90');
});
/** The mill wheel: tied fast, or turning. */
export const millArt = (f, tied) => pic(`mill ${f} ${tied}`, 52, 68, b => {
  shade(4, b, 44); const X = 26, Y = b - 30, a0 = f * PI / 24; for (let k = 0; k < 8; k++) { const a = a0 + k * PI / 4; line(X, Y, X + cos(a) * 24, Y + sin(a) * 26, DARK, 3); line(X, Y, X + cos(a) * 24, Y + sin(a) * 26, WOOD, 2); }
  for (let i = 0; i < 160; i++) { const a = i / 160 * PI * 2, r = [22, 23, 24]; for (const q of r) dot(X + cos(a) * q, Y + sin(a) * (q + 2), q === 24 ? DARK : q === 22 ? DARK : (i >> 2) % 3 ? '#b88454' : '#8a5a38'); } for (let k = 0; k < 8; k++) { const a = a0 + PI / 8 + k * PI / 4, x = X + cos(a) * 24, y = Y + sin(a) * 26; quad(round(x) - 3, round(y) - 2, 7, 5, ['#d8604a', '#ecb830', '#4a8a9a', '#8a5aa0'][k % 4], null, S); }
  lump(X, Y, 5, 5, IRON, null, S); quad(20, b - 6, 14, 6, '#8a7a80', block, S); if (tied) for (const [x, i] of [[9, 0], [25, 1], [42, 2]]) if (tied & (1 << i)) for (let y = b - 48 + abs(x - 25) / 2; y < b; y++) { rect(x, y, 3, 1, (y + x) % 4 < 2 ? ROPE : '#8a744c'); dot(x - 1, y, INK); dot(x + 3, y, INK); }
});
export const brazier = (lit, f) => pic(`brazier ${lit} ${f}`, 26, 36, b => { shade(5, b, 16); for (const s of [-1, 1]) line(13, b - 10, 13 + s * 7, b - 1, IRON, 2); poly([[3, b - 17], [23, b - 17], [19, b - 8], [7, b - 8]], IRON, null, S); rect(3, b - 18, 20, 2, '#a8a4b4'); if (lit) for (let i = 0; i < 15; i++) { const h = 6 + floor(hash(i, f, 8) * 11) - floor(abs(i - 7) * 0.5); for (let j = 0; j < h; j++) dot(6 + i, b - 18 - j, j < h * 0.35 ? '#fff0a8' : j < h * 0.7 ? '#ffb43c' : '#e8602c'); } else { rect(6, b - 20, 13, 2, '#3a2c34'); rect(8, b - 21, 8, 1, '#e8eef6'); } });
export const hatchArt = open => pic(`hatch ${open}`, 34, 20, b => { quad(2, b - 13, 28, 14, WOOD, boards, S); if (open) { quad(5, b - 11, 22, 10, '#120a14', null, S); for (const x of [11, 19]) line(x, b - 11, x, b - 3, PALE); for (const y of [b - 9, b - 5]) rect(11, y, 9, 1, PALE); } else { rect(5, b - 11, 22, 9, '#5a3a2c'); rect(13, b - 8, 6, 2, IRON); } });
export const kettle = f => pic(`kettle ${f}`, 40, 30, b => { shade(4, b, 30); quad(3, b - 8, 34, 6, WOOD, boards, S); for (const x of [5, 32]) rect(x, b - 3, 3, 3, DARK); lump(12, b - 14, 6, 5, '#c23c4a', null, S); line(18, b - 15, 21, b - 18, '#c23c4a', 2); rect(10, b - 20, 5, 2, INK); quad(26, b - 13, 6, 5, BONE, null, S); for (let i = 0; i < 3; i++) dot(21 + ((f + i) % 3), b - 21 - i * 3, '#f4ecd8'); });
export const ringPost = hot => pic(`ring ${hot}`, 18, 44, b => { shade(4, b, 9); quad(7, b - 34, 3, 34, WOOD, null, S); for (let i = 0; i < 40; i++) { const a = i / 40 * PI * 2; for (const r of [5, 6]) dot(8.5 + cos(a) * r, b - 38 + sin(a) * r * 0.95, hot ? (r === 5 ? '#fff0a8' : GOLD) : '#8a8698'); } });
export const plateArt = on => pic(`plate ${on}`, 24, 14, b => { quad(1, b - 11, 21, 11, on ? GOLD : '#9a8a90', null, S); rect(5, b - 7, 13, 3, on ? '#fff0a8' : '#6a5a64'); });
export const crateArt = open => pic(`crate ${open}`, 26, 26, b => { shade(3, b, 20); quad(3, b - 17, 20, 17, WOOD, planks, S); if (open) { quad(5, b - 15, 16, 7, '#120a14', null, S); return; } rect(3, b - 18, 20, 3, PALE); for (const x of [8, 16]) rect(x, b - 18, 3, 18, ROPE); rect(3, b - 10, 20, 3, ROPE); rect(10, b - 12, 6, 6, '#a8905c'); });
export const patchArt = f => pic(`patch ${f}`, 17, 18, b => { const y = b - 13 - [0, 1, 2, 1][f]; quad(2, y, 12, 11, '#d8504a', (p, q, c) => ((floor(p / 3) + floor(q / 3)) % 2 ? '#f0c8a0' : c), S); for (let i = 0; i < 12; i += 3) { dot(2 + i, y - 1, BONE); dot(3 + i, y + 11, BONE); } });
const signs = new Map();
/** A name board: two posts, a plank, gold letters. The notepad uses the same words. */
export function sign(g, text, x, y, cx, cy) {
  const ctx = g.ctx, w = textWidth(text, 2) + 28, X = round((x - w / 2) / 4) * 4 - cx, Y = round(y / 4) * 4 - cy - 76; if (X > 960 || X + w < 0 || Y > 640 || Y < -80) return; const W4 = floor(w / 4) * 4; ctx.fillStyle = INK; ctx.fillRect(X - 4, Y - 4, W4 + 8, 40); ctx.fillRect(X + 12, Y + 32, 12, 44); ctx.fillRect(X + W4 - 24, Y + 32, 12, 44); ctx.fillStyle = '#7a5038'; ctx.fillRect(X + 16, Y + 32, 4, 44); ctx.fillRect(X + W4 - 20, Y + 32, 4, 44);
  ctx.fillStyle = '#8a4a34'; ctx.fillRect(X, Y, W4, 32); ctx.fillStyle = '#b06844'; ctx.fillRect(X, Y, W4, 4); ctx.fillStyle = '#5c3028'; ctx.fillRect(X, Y + 28, W4, 4); ctx.fillStyle = GOLD; for (const a of [4, W4 - 8]) ctx.fillRect(X + a, Y + 4, 4, 4); g.text(text, X + 14, Y + 10, 2, '#ffe8b0');
}
/** Footlights along the main street: small shells with a flame, as at the edge of a stage. */
export const footlight = f => pic(`foot ${f}`, 12, 13, b => { poly([[1, b - 1], [2, b - 7], [6, b - 10], [10, b - 7], [11, b - 1]], BRASS, (p, q, c) => (p % 3 === 0 ? tone(c, -0.24) : c), S); rect(4, b - 4 - (f % 2), 4, 3, '#fff0a8'); rect(5, b - 6 - (f % 2), 2, 2, GOLD); });

// ---- the guards are drawn in veldtguards.js
export { shieldArt, boxArt, jackArt, twinArt, spitArt } from './veldtguards.js';
/** Where something is about to land: a broken ring of dots on the ground, closing in. */
export function mark(ctx, x, y, r, k, cx, cy, col = '#ff5a3c') { ctx.fillStyle = col; const R = r * (1.7 - 0.7 * min(1, k)); for (let i = 0; i < 26; i++) { if ((i + floor(k * 12)) % 3 === 0) continue; const a = i / 26 * PI * 2; ctx.fillRect(floor((x + cos(a) * R) / 4) * 4 - cx, floor((y + sin(a) * R * 0.62) / 4) * 4 - cy, 8, 4); } }
export const heart = (full, patched) => pic(`heart ${full} ${patched}`, 11, 7, () => { const c = full ? (patched ? '#e8b83c' : '#d8404a') : '#3a2430'; for (const [y, a, b] of [[0, 1, 4], [0, 6, 9], [1, 0, 10], [2, 0, 10], [3, 0, 10], [4, 1, 9], [5, 2, 8], [6, 3, 7], [7, 4, 6], [8, 5, 5]]) rect(a, y, b - a + 1, 1, INK); for (const [y, a, b] of [[1, 1, 4], [1, 6, 9], [2, 1, 9], [3, 1, 9], [4, 2, 8], [5, 3, 7], [6, 4, 6], [7, 5, 5]]) rect(a, y, b - a + 1, 1, c); if (full) { rect(2, 2, 2, 1, tone(c, 0.5)); for (const x of [3, 5, 7]) dot(x, 4, tone(c, -0.5)); } });
