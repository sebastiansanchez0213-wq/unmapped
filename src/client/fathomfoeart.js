// What hunts in Fathom, drawn dot by dot: the threader and its hole, the lid under the sand, the deaf one by the trench, the
// glass. Their health, their warnings, the pearls they leave, the great pearl, and the hearts of the player. Drawing only.

import { tone, hash, rect, dot, poly, quad, line, bar, picture, stamp } from './dots.js';
import * as F from '../sim/fathom.js';
import { glow, bubbles } from './fathomsea.js';

const X = F.Foes, { FEET } = F.Lay, flo = Math.floor, snap = v => Math.round(v / 4) * 4, NAVY = '#1c2f7c', DEEP = '#141f5c', PALE = '#a8c4f4', LIT = '#e4f4ff', GLOW = '#58c0ff';
const plates = n => (p, q, c) => ((q + 200) % n === 0 ? tone(c, -0.34) : (q + 200) % n === 1 ? tone(c, 0.14) : hash(p, q, 7) < 0.06 ? tone(c, 0.12) : c), skin = (p, q, c) => (hash(flo(p / 3), flo(q / 2), 5) < 0.16 ? tone(c, 0.16) : hash(p, q, 6) < 0.08 ? tone(c, -0.2) : c);
const teeth = (x0, x1, y, h, up, c = LIT) => { for (let x = x0; x <= x1; x += 4) for (let j = 0; j < h; j++) rect(x + flo(j / 2), y + (up ? -j : j), Math.max(1, 3 - j), 1, c); };

// ---- the threader: a needle on a stack of horn cups that slide out of one another, as long as it has to be. Its hole is walled with cups it
// has shed, and two of its threads lie out over the sand. dir is an eighth of a turn, 0 to the right, clockwise
const CUP = '#b8745f', HORN = '#d6c09a', THROAT = '#54203a', turned = (dir, c) => { const a = dir * Math.PI / 4, k = Math.cos(a), s = Math.sin(a); return { p: l => l.map(([u, v, w]) => [c + u * k - v * s, c + u * s + v * k, w]), u: (x, y) => (x + 0.5 - c) * k + (y + 0.5 - c) * s, v: (x, y) => (y + 0.5 - c) * k - (x + 0.5 - c) * s }; };
const shard = (x, y, w, h, l, c = CUP) => { poly([[x - w * 0.7, y], [x - w + l, y - h], [x + w + l, y - h + 1], [x + w * 0.7, y]], c, null, { rag: 0 }); rect(x - w + l, y - h, w * 2, 1, HORN); };
const hole = () => picture('fo hole', 52, 24, () => {
  for (const [a, y, d] of [[0, 20, 1], [51, 17, -1]]) for (let i = 0; i < 15; i++) dot(a + d * i, y - flo(Math.sin(i / 4.4) * 2.4) - (i > 9 ? 1 : 0), i % 5 === 4 ? HORN : '#8f86a6');
  poly([[9, 21], [11, 14], [16, 9], [34, 8], [41, 13], [43, 21], [37, 23], [15, 23]], '#6a6590', (x, y, c) => (hash(x >> 2, y >> 1, 41) < 0.22 ? tone(c, 0.16) : c));
  shard(16, 13, 3, 7, -1); shard(23, 11, 3, 9, 0, '#a0655c'); shard(30, 11, 3, 6, 1); shard(37, 13, 3, 8, 2, '#a0655c');
  poly([[14, 17], [17, 12], [24, 10], [32, 11], [37, 14], [38, 18], [32, 20], [18, 20]], '#1c1030', null, { rag: 0, light: 0, shade: 0 }); });
/** The near side of the wall, in front of whatever comes out. */
const lip = () => picture('fo hole lip', 52, 24, () => { poly([[10, 19], [15, 19], [20, 20], [32, 20], [38, 18], [42, 18], [43, 21], [37, 23], [15, 23]], '#787298', null, { rag: 0 }); shard(14, 22, 2, 6, -1); shard(20, 23, 3, 4, 0, '#a0655c'); shard(34, 23, 3, 5, 0); shard(40, 21, 2, 6, 1, '#a0655c'); });
const tips = () => picture('fo tips', 16, 11, () => { bar([[5, 10, 1.3], [3, 6, 1.1], [5, 3, 0.6]], HORN, null, { rag: 0 }); bar([[11, 10, 1.3], [12, 7, 1.1], [11, 5, 0.6]], HORN, null, { rag: 0 }); bar([[8, 10, 1.3], [8, 1.5, 0.6]], tone(HORN, 0.3), null, { rag: 0 }); });
const link = (size, dir) => picture(`fo cup${size} ${dir}`, 26, 26, () => { const T = turned(dir, 13), s = [4.2, 5.2, 6.2, 7.4][size]; poly(T.p([[-6, -s * 0.62], [1.5, -s * 0.86], [2, -s], [4.8, -s], [4.8, s], [2, s], [1.5, s * 0.86], [-6, s * 0.62]]), CUP, (x, y, c) => { const u = T.u(x, y), v = T.v(x, y); return u > 2 ? HORN : u > 0.8 ? tone(c, -0.42) : Math.abs(v + s * 0.2) < 1 ? tone(c, 0.18) : c; }, { rag: 0 }); });
/** how: 0 folded to a point, 1 spread to grab, 2 shut on nothing. */
const head = (how, dir) => picture(`fo head${how} ${dir}`, 44, 44, () => {
  const T = turned(dir, 22), B = (l, c = HORN) => bar(T.p(l), c, null, { rag: 0 });
  const neck = () => poly(T.p([[-9, -3], [-4, -6], [0, -6.6], [2, -5], [2, 5], [0, 6.6], [-4, 6], [-9, 3]]), CUP, (x, y, c) => { const u = T.u(x, y), v = T.v(x, y); return u > 0.6 ? THROAT : u > -1.4 ? HORN : u > -2.4 ? tone(c, -0.42) : Math.abs(v + 1.4) < 1 ? tone(c, 0.18) : c; }, { rag: 0 });
  if (how === 0) { neck(); B([[1, -3.4, 1.9], [7, -3, 1.6], [13, -0.6, 0.7]]); B([[1, 3.4, 1.9], [7, 3, 1.6], [13, 0.6, 0.7]], tone(HORN, -0.16)); B([[1, 0, 1.4], [16, 0, 0.6]], tone(HORN, 0.3)); }
  else if (how === 1) { neck(); B([[0, 4.4, 2.2], [5, 9.4, 2], [11, 10, 1.6], [15, 5.6, 0.8]], tone(HORN, -0.12)); B([[0, -4.4, 2.2], [4, -10.6, 2.1], [11, -12, 1.7], [17, -6.4, 0.8]]); B([[1, 0, 1.5], [19, 0.6, 0.6]], tone(HORN, 0.3)); }
  else { B([[1, 0, 1.4], [8, 1.4, 1.2], [12, 5.6, 0.9], [11, 9.6, 0.6]], tone(HORN, 0.3)); neck(); B([[0, 4.4, 2.2], [5, 5.6, 1.9], [10, 0.6, 1.4], [13, -4.4, 0.8]], tone(HORN, -0.12)); B([[0, -4.4, 2.2], [5, -6, 2], [11, -1.6, 1.5], [16, 3.4, 0.8]]); }
});
function eel(ctx, f, cx, cy, t) {
  const n = flo(f.len / 26), c = Math.cos(f.a), s = Math.sin(f.a), stuck = f.s === 'stuck'; stamp(ctx, hole(), f.x, f.y + 48, cx, cy); if (f.s === 'idle' && f.len < 4) { if (flo(t / 60) % 4) stamp(ctx, tips(), f.x, f.y + 32 + (flo(t / 14) % 4 ? 0 : 4), cx, cy); stamp(ctx, lip(), f.x, f.y + 48, cx, cy); return; }
  const at = u => { const w = Math.sin(u / 34 + t / 7) * Math.min(1, u / 60) * (stuck ? 14 : 6); return [f.x + c * u - s * w, f.y + s * u + c * w]; }, way = u => { const [a, b] = at(u - 9), [d, e] = at(u + 9); return (Math.round(Math.atan2(e - b, d - a) / (Math.PI / 4)) + 8) % 8; };
  // from the needle back to the hole, so that every cup sits in the mouth of the one behind it
  const tip = f.len + 20, [x, y] = at(tip); stamp(ctx, lit(f, head(stuck ? 2 : f.s === 'peek' && f.t > 20 || f.s === 'out' ? 1 : 0, way(tip - 10))), x, y + 88, cx, cy);
  for (let i = n; i >= 0; i--) { const [a, b] = at(i * 26); stamp(ctx, lit(f, link(Math.min(3, flo((n - i) / 2)), way(i * 26))), a, b + 52, cx, cy); } if (s < 0.5) stamp(ctx, lip(), f.x, f.y + 48, cx, cy);
  if (f.s === 'peek') path(ctx, f.x, f.y, f.a, 60, 320, f.t / 46, cx, cy);
}
/** Where a blow is going to fall: a row of dots that fills up. */
function path(ctx, x, y, a, from, to, k, cx, cy, wide = 0) { for (let r = from, i = 0; r < to; r += 32, i++) { ctx.fillStyle = r < from + (to - from) * k ? '#ffb45a' : '#7ab4ff'; for (const w of wide ? [-wide, wide] : [0]) ctx.fillRect(snap(x + Math.cos(a) * r - Math.sin(a) * w - cx), snap(y + Math.sin(a) * r + Math.cos(a) * w - cy), 8, 8); } }
const white = new Map(), lit = (f, c) => { if (!(f.hurt > 4)) return c; let w = white.get(c); if (!w) { w = Object.assign(document.createElement('canvas'), { width: c.width, height: c.height }); const k = w.getContext('2d'); k.drawImage(c, 0, 0); k.globalCompositeOperation = 'source-atop'; k.fillStyle = 'rgba(228,244,255,0.75)'; k.fillRect(0, 0, c.width, c.height); white.set(c, w); } return w; };

// ---- the lid
const lidPic = o => picture('fo lid' + o, 62, 48, () => { if (o === 0) { for (let i = 0; i < 46; i++) { const u = i / 45 * Math.PI, x = 31 - Math.cos(u) * 27; if (hash(i, 1, 3) < 0.7) dot(x, 40 - Math.sin(u) * 8, '#2a4a9c'); if (hash(i, 2, 3) < 0.7) dot(x, 40 + Math.sin(u) * 6, '#2a4a9c'); } } else {
  const top = o === 1 ? 14 : 2; poly([[4, 38], [31, 32], [58, 38], [50, 46], [12, 46]], '#2a3a94', plates(4)); poly([[8, 37], [31, 33], [54, 37], [46, 42], [16, 42]], '#8a4ac0', skin); teeth(10, 50, 37, 4, true);
  poly([[5, 34], [6, top + 14], [16, top + 3], [31, top], [46, top + 3], [56, top + 14], [57, 34], [46, top + 22], [31, top + 18], [16, top + 22]], '#3450b0', plates(5)); poly([[11, 31], [14, top + 20], [31, top + 15], [48, top + 20], [51, 31], [31, top + 24]], '#5a2c94', skin); teeth(12, 48, 31, 4, false); } });
const bud = () => picture('fo bud', 11, 16, () => { rect(5, 9, 1, 7, '#2a68b8'); poly([[1, 6], [5, 1], [9, 6], [5, 10]], '#48a8f0'); rect(4, 4, 3, 3, LIT); });
function lid(ctx, f, cx, cy, t) {
  const j = f.s === 'shake' ? (flo(t / 2) % 2 ? 4 : -4) : 0, y = f.y + FEET + 28; if (f.s === 'idle' || f.s === 'shake' || f.s === 'sink' && f.t > 16) { stamp(ctx, lidPic(0), f.x + j, y, cx, cy); stamp(ctx, bud(), f.x + j, y - 30, cx, cy); glow(ctx, f.x - cx, y - 74 - cy, 16, [130, 205, 255], 0.4); if (f.s === 'shake') { ctx.fillStyle = '#ffb45a'; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; ctx.fillRect(snap(f.x + Math.cos(a) * 104 - cx), snap(f.y + 30 + Math.sin(a) * 70 - cy), 8, 8); } bubbles(ctx, f.x - cx, y - 40 - cy, t * 3, 5, 6, 60); } return; }
  stamp(ctx, lit(f, lidPic(f.s === 'snap' && f.t < 4 || f.s === 'sink' ? 1 : 2)), f.x, y, cx, cy); if (f.s === 'gape') { glow(ctx, f.x - cx, y - 60 - cy, 26, [190, 120, 255], 0.34); }
}

// ---- the deaf one: an archway of old hide that walks. Two ear trumpets on its back, both packed with stones; no head, no eyes, and one arm
// from its front end with a hammer of horn grown on it
const HIDE = '#8f9a7e', CRUST = '#b8806a', STONE = '#7480a0';
/** Hide that has run down over itself like wax: every strand ends at its own height. */
const runs = (x, y, c) => { const i = flo((x + 40) / 4), k = (x + 40) % 4, e = (y + flo(hash(i, 1, 51) * 17)) % 17; return e === 0 && k < 3 ? tone(c, -0.34) : e < 4 && k === 0 ? tone(c, 0.2) : k === 3 && e > 6 ? tone(c, -0.15) : c; };
const deafPic = (s, k) => picture(`fo deaf${s}${k}`, 88, 72, () => {
  const up = s === 'raise', down = s === 'slam' || s === 'stuck', b = 71, X = 5, g = down ? 5 : 0, h = up ? 3 : 0, wk = k && !down && !up ? 1 : 0, hw = down && k ? 1 : 0, P = (l, c, t, o) => poly(l.map(([x, y]) => [X + x, b - y]), c, t, o), B = (l, c, t, o) => bar(l.map(([x, y, w]) => [X + x, b - y, w]), c, t, o), far = '#5c6a6c';
  // the far prop, seen through the arch
  P([[25 + wk * 3, 2 + wk], [28 + wk * 2, 6], [28, 30], [37, 30], [35 + wk * 2, 7], [38 + wk * 3, 2 + wk]], far, null, { rag: 0 });
  // the trumpets: horn that opens all at once, each packed with broken stone; the front one is snapped off short
  const grain = (p, q, t) => ((p + q * 2) % 7 === 0 ? tone(t, -0.2) : t), rock = (l, c) => P(l, c, null, { rag: 0 });
  B([[36, 44 + h, 3], [39, 52 + h - g, 3.4]], tone(CRUST, -0.16), grain, { rag: 0 }); P([[33, 53 + h - g], [34, 57 + h - g], [37, 55 + h - g], [40, 59 + h - g], [43, 56 + h - g], [44, 51 + h - g], [38, 50 + h - g]], '#d8b89a', null, { rag: 0 }); rock([[35, 54 + h - g], [36, 60 + h - g], [40, 62 + h - g], [42, 58 + h - g], [41, 54 + h - g]], STONE);
  B([[20, 42 + h, 3.4], [15, 50 + h, 3.4], [12, 55 + h, 4.2]], CRUST, grain, { rag: 0 }); P([[-2, 62 + h], [2, 57 + h], [7, 53 + h], [16, 53 + h], [21, 57 + h], [23, 63 + h], [17, 66 + h], [5, 66 + h]], CRUST, grain, { rag: 0 }); P([[-3, 62 + h], [3, 60 + h], [17, 60 + h], [24, 63 + h], [18, 66 + h], [4, 66 + h]], '#d8b89a', null, { rag: 0 });
  const z = up ? -2 : h; rock([[12, 61 + z], [13, 69 + z], [18, 68 + z], [21, 63 + z], [18, 61 + z]], tone(STONE, -0.18)); rock([[1, 62 + z], [3, 67 + z], [8, 66 + z], [10, 61 + z]], tone(STONE, 0.12)); rock([[7, 61 + z], [8, 68 + z], [12, 70 + z], [15, 66 + z], [14, 60 + z]], STONE);
  // the body: one bent slab, its feet spread where they stand
  P([[-3, 1], [3, 6], [5, 18], [6, 30], [10, 40 + h], [18, 46 + h], [30, 48 + h], [43, 45 + h - g], [51, 38 + h - g], [55, 28 - g], [55, 14], [58, 6], [64, 1], [37, 1], [41, 7], [40, 16 - (g >> 1)], [36, 24 - (g >> 1)], [30, 27], [24, 25], [20, 17], [19, 8], [24, 1]].map(([x, y]) => [x + (wk && y < 9 ? (x > 32 ? 3 : -3) : 0), y]), HIDE, runs, { rag: 0.2 });
  for (const [x, y, l] of [[23, 25, 4], [27, 27, 8], [31, 28, 4], [35, 26, 6]]) rect(X + x, b - y + (x > 30 ? g >> 1 : 0), 2, l, tone(HIDE, -0.36)); // rags hanging into the arch
  // crust along the back, in slabs that no longer fit it
  P([[5, 36 + h], [8, 43 + h], [17, 49 + h], [21, 45 + h], [17, 39 + h], [11, 34 + h]], CRUST, null, { rag: 0.2 }); P([[20, 47 + h], [25, 52 + h], [35, 51 + h - (g >> 1)], [37, 45 + h - (g >> 1)], [29, 42 + h], [22, 43 + h]], tone(CRUST, -0.12), null, { rag: 0.2 }); P([[38, 46 + h - g], [41, 50 + h - g], [51, 43 + h - g], [53, 37 + h - g], [47, 36 + h - g], [40, 41 + h - g]], CRUST, null, { rag: 0.2 });
  for (const [x, y] of [[50, 27], [54, 25], [51, 22]]) rect(X + x, b - y + g, 1, 4, '#3e2440'); // it breathes through these
  // the arm and its hammer
  const [ex, ey, wx, wy] = up ? [62, 48, 63, 58] : down ? [66, 34 + hw, 69, 14 + hw] : [66, 40, 68, 22 - wk], y = wy, ring = (p, q, c) => ((q + 300) % 5 === 0 ? tone(c, -0.24) : c); B([[47, 34 - g + h, 5], [ex, ey, 3.8], [wx, wy, 3]], HIDE, runs, { rag: 0 }); B([[ex - 1, ey + 2, 2.6], [ex + 2, ey + 1, 2]], CRUST, null, { rag: 0 });
  if (up) P([[54, 58], [53, 68], [57, 70], [74, 69], [77, 64], [75, 56], [66, 54]], HORN, ring, { rag: 0.14 }); else P([[60, y - 1], [65, y + 2], [73, y + 1], [77, y - 4], [80, y - 14], [76, y - 18], [61, y - 18], [57, y - 13]].map(([a, q]) => [a, Math.max(down ? 1 : 2, q)]), HORN, ring, { rag: 0.14 });
  if (down) P([[52, 0], [55, 4], [60, 3], [64, 5], [70, 2], [76, 5], [80, 3], [82, 0]], '#4a68ae', null, { rag: 0.2 }); // sunk in
});
function deaf(ctx, f, cx, cy, t) {
  const x = f.x, y = f.y + FEET + 26, walk = f.ear && f.s === 'idle' ? flo(t / 9) % 2 : 0; stamp(ctx, lit(f, deafPic(f.s, walk)), x, y, cx, cy, 4, f.face < 0); if (f.s === 'raise') { ctx.fillStyle = f.t / 38 > 0.5 ? '#ffb45a' : '#7ab4ff'; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; ctx.fillRect(snap(x + f.face * 46 + Math.cos(a) * 122 - cx), snap(f.y + 10 + Math.sin(a) * 111 - cy), 8, 8); } }
  if (f.s === 'slam') for (let i = 0; i < 10; i++) { ctx.fillStyle = '#9cc4f4'; const a = i / 10 * Math.PI * 2, r = 50 + f.t * 9; ctx.fillRect(snap(x + f.face * 90 + Math.cos(a) * r - cx), snap(y - 20 + Math.sin(a) * r * 0.5 - cy), 8, 8); } if (f.s === 'stuck') bubbles(ctx, x + f.face * 110 - cx, y - 20 - cy, t * 2, 9, 4, 80);
}

// ---- the glass
const heart = () => picture('fo heart', 13, 13, () => { poly([[6, 0], [12, 6], [6, 12], [0, 6]], '#58c0ff'); poly([[6, 3], [9, 6], [6, 9], [3, 6]], LIT); });
function glass(ctx, f, cx, cy, t) {
  const point = f.s === 'point' || f.s === 'dart', bare = f.s === 'loose'; glow(ctx, f.x - cx, f.y - cy, bare ? 34 : 18, [120, 200, 255], bare ? 0.5 : 0.24); if (!point) stamp(ctx, lit(f, heart()), f.x, f.y + 26, cx, cy); if (f.s === 'point') path(ctx, f.x, f.y, f.a, 70, 420, f.t / 42, cx, cy);
  if (point) { // all sixteen drawn up into one spearhead before the heart, the longest at the point, trembling
    const k = f.s === 'dart' ? 1 : Math.min(1, (f.t ?? 0) / 16), c = Math.cos(f.a), s = Math.sin(f.a), N = Array.from({ length: 16 }, (_, i) => { const side = i % 2 ? 1 : -1, n = i >> 1, b = i / 16 * Math.PI * 2, u = 62 - n * 13 + (f.s === 'point' ? (flo(t / 3) + i) % 3 * 2 - 2 : 0), v = side * (6 + n * 8), r = f.wide ?? 52; return { x: (c * u - s * v) * k + Math.cos(b) * r * (1 - k), y: (s * u + c * v) * k + Math.sin(b) * r * 0.86 * (1 - k), a: f.a - side * 0.04 * n, h: 5 - (n >> 2) }; });
    const dab = (q, j, z, o) => ctx.fillRect(snap(f.x + q.x + Math.cos(q.a) * j * 5 - cx) - o, snap(f.y + q.y + Math.sin(q.a) * j * 5 - cy) - o, z, z);
    ctx.fillStyle = '#16245e'; for (const q of N) for (let j = -q.h; j <= q.h; j++) dab(q, j, 12, 4); for (const q of N) for (let j = -q.h; j <= q.h; j++) { ctx.fillStyle = j > q.h - 2 ? '#ffffff' : j > 0 ? '#c8e8ff' : j > -q.h + 1 ? '#8cbcf0' : '#5a94e4'; dab(q, j, 4, 0); }
    stamp(ctx, lit(f, heart()), f.x - c * 14 * k, f.y + 26 - s * 14 * k, cx, cy); return;
  }
  for (let i = 0; i < 16; i++) { const b = i / 16 * Math.PI * 2 + t / (bare ? 60 : 26), r = (f.wide ?? 52) * (0.8 + 0.34 * hash(i, 3, 9)), x = f.x + Math.cos(b) * r, y = f.y + Math.sin(b) * r * 0.86, a = b + (bare ? 0 : Math.PI / 2 + 0.3); for (let j = -3; j <= 3; j++) { ctx.fillStyle = j === 3 ? '#ffffff' : j > 0 ? '#c8e8ff' : '#5a94e4'; ctx.fillRect(snap(x + Math.cos(a) * j * 5 - cx), snap(y + Math.sin(a) * j * 5 - cy), 4, 4); } }
}

/** The great pearl, in the open shell it lies in. */
export const greatPearl = () => picture('fo great pearl', 48, 34, () => {
  poly([[4, 22], [6, 8], [15, 2], [24, 0], [33, 2], [42, 8], [44, 22], [34, 17], [24, 15], [14, 17]], '#3a5cba', (x, y, c) => { const a = flo((Math.atan2(y - 27, x - 24) + 4) * 7) % 2; return a ? tone(c, -0.2) : hash(x >> 1, y >> 1, 21) < 0.14 ? tone(c, 0.2) : c; }); poly([[9, 21], [12, 11], [24, 6], [36, 11], [39, 21], [24, 18]], '#20347e', null, { rag: 0 });
  poly([[17, 21], [18, 14], [22, 11], [27, 11], [31, 14], [32, 21], [28, 25], [21, 25]], '#a8dcff', (x, y, c) => (x + y < 38 ? '#e4f6ff' : x + y > 47 ? '#6cb0ec' : c), { rag: 0 }); rect(21, 14, 3, 3, '#ffffff');
  poly([[2, 22], [14, 25], [24, 27], [34, 25], [46, 22], [42, 30], [32, 33], [16, 33], [6, 30]], '#456cc8', (x, y, c) => { const a = flo((Math.atan2(y - 16, x - 24) + 4) * 7) % 2; return a ? tone(c, -0.2) : y < 26 ? tone(c, 0.2) : c; });
});
const pearl = () => picture('fo pearl', 9, 9, () => { poly([[4, 0], [8, 4], [4, 8], [0, 4]], '#a8dcff'); rect(3, 2, 3, 3, '#ffffff'); }), DRAW = { eel, lid, deaf, glass }, HIGH = { eel: 70, lid: 120, deaf: 110, glass: 90 };
/** One frame's creatures, sorted in with everything else. */
export function draw(ctx, ws, cx, cy, t, add) {
  const list = X.alive(ws), [px, py] = X.PEARL;
  if (!ws.heart && px > cx - 140 && px < cx + 1100 && py > cy - 160 && py < cy + 860) add(py + FEET, () => { ctx.fillStyle = 'rgba(4,8,32,0.4)'; ctx.fillRect(snap(px - 84 - cx), snap(py + FEET - cy), 168, 8); glow(ctx, px - cx, py - 28 - cy, 30 + (flo(t / 24) % 2) * 2, [160, 220, 255], 0.5); stamp(ctx, greatPearl(), px, py + FEET + 4, cx, cy); if (t % 200 < 120) bubbles(ctx, px + 30 - cx, py - 60 - cy, t, 6, 3, 90); });
  for (const f of list) { if (f.x < cx - 420 || f.x > cx + 1380 || f.y < cy - 420 || f.y > cy + 1060) continue; const flat = f.k === 'lid' && !X.soft(f) || f.k === 'eel' && f.s === 'idle';
    add(flat ? f.y - 200 : f.y + FEET, () => { if (!flat && f.k !== 'eel' && f.k !== 'lid') { ctx.fillStyle = 'rgba(4,8,32,0.4)'; const w = { deaf: 150, glass: 90 }[f.k], y = snap(f.y + FEET + (f.k === 'glass' ? 60 : 24) - cy); ctx.fillRect(snap(f.x - w / 2 - cx), y, w, 8); ctx.fillRect(snap(f.x - w / 2 + 16 - cx), y - 4, w - 32, 16); } DRAW[f.k](ctx, f, cx, cy, t); if (f.clang > 5) { ctx.fillStyle = '#dcecff'; for (let i = 0; i < 6; i++) ctx.fillRect(snap(f.x + Math.cos(i) * (70 - f.clang * 3) - cx), snap(f.y + Math.sin(i * 1.1) * 40 - cy), 8, 4); } }); }
  for (const o of ws.pearls ?? []) add(o.y + FEET, () => { const y = o.y + 20 + Math.sin(t / 14) * 5; glow(ctx, o.x - cx, y - 16 - cy, 20, [160, 220, 255], 0.5); stamp(ctx, pearl(), o.x, y, cx, cy); });
  for (const o of ws.gone ?? []) add(o.y + 60, () => { const u = (ws.t - o.t) / 40; for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 20 + u * (50 + hash(i, 1, 2) * 90); ctx.fillStyle = i % 3 ? '#7ab4ff' : LIT; const z = u > 0.6 ? 4 : 8; ctx.fillRect(snap(o.x + Math.cos(a) * r - cx), snap(o.y + Math.sin(a) * r * 0.8 - u * 40 - cy), z, z); } });
}
const life = (ctx, x, y, w, k, c) => { ctx.fillStyle = '#081030'; ctx.fillRect(snap(x - w / 2) - 4, snap(y) - 4, w + 8, 16); ctx.fillStyle = '#24387c'; ctx.fillRect(snap(x - w / 2), snap(y), w, 8); ctx.fillStyle = c; ctx.fillRect(snap(x - w / 2), snap(y), Math.max(4, snap(w * k)), 8); };
/** Over everything: health bars, the wake of a cut, and the player's hearts. */
export function over(g, ws, p, cx, cy, t) {
  const ctx = g.ctx;
  for (const f of X.alive(ws)) { const K = X.KIND[f.k]; if (f.hp < K.hp && f.x > cx - 60 && f.x < cx + 1020 && f.y > cy && f.y < cy + 700) life(ctx, f.x - cx, f.y - HIGH[f.k] - cy, 72, f.hp / K.hp, X.soft(f) ? '#e4f4ff' : '#58c0ff'); }
  const w = p.fa?.wake, u = w ? ws.t - w[0] : 99; if (u < 16) { ctx.fillStyle = u < 8 ? '#c8e8ff' : '#5a94e4'; for (let i = 0; i < 7; i++) { const a = w[3] + (i - 3) * 0.24, r = 60 + u * 5; ctx.fillRect(snap(w[1] + Math.cos(a) * r - cx), snap(w[2] + Math.sin(a) * r * 0.9 - cy), 8, 4); } }
  if (p.x < 16000 && !p.hover?.on && X.danger(ws, p)) { const n = X.most(ws), hp = p.fa?.wp ?? n; for (let i = 0; i < n; i++) { const x = 480 - n * 16 + i * 32, y = 20; ctx.fillStyle = '#081030'; ctx.fillRect(x, y, 28, 24); ctx.fillStyle = i < hp ? (p.fa?.winv > 60 && flo(t / 4) % 2 ? '#ffffff' : '#58c0ff') : '#1c2a66'; ctx.fillRect(x + 4, y + 4, 8, 8); ctx.fillRect(x + 16, y + 4, 8, 8); ctx.fillRect(x + 4, y + 8, 20, 8); ctx.fillRect(x + 8, y + 16, 12, 4); if (i < hp) { ctx.fillStyle = '#e4f4ff'; ctx.fillRect(x + 8, y + 8, 4, 4); } } }
}
/** Pictures to make beforehand, one at a time. */
export const FIRST = [hole, lip, tips, ...[0, 1, 2, 3, 4, 5, 6, 7].flatMap(d => [...[0, 1, 2, 3].map(i => () => link(i, d)), ...[0, 1, 2].map(i => () => head(i, d))]), () => lidPic(0), () => lidPic(1), () => lidPic(2), bud, heart, pearl, ...['idle', 'raise', 'slam', 'stuck'].flatMap(s => [() => deafPic(s, 0), () => deafPic(s, 1)])];
export const LATER = [greatPearl];
