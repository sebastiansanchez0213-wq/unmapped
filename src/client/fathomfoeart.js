// What hunts in Fathom, drawn dot by dot: the threader and its hole, the lid under the sand, the deaf one by the trench, the
// glass, the lamp-eater with the town's lamps in its belly, and the old keeper in its broken lighthouse. Their health, their
// warnings, the pearls they leave, and the hearts of the player. Drawing only.

import { tone, hash, rect, dot, poly, quad, line, bar, picture, stamp } from './dots.js';
import * as F from '../sim/fathom.js';
import { glow, bubbles } from './fathomsea.js';

const X = F.Foes, { FEET } = F.Lay, flo = Math.floor, snap = v => Math.round(v / 4) * 4, NAVY = '#1c2f7c', DEEP = '#141f5c', PALE = '#a8c4f4', LIT = '#e4f4ff', GLOW = '#58c0ff', VIO = '#6a52d0', BONE = '#8fb2e6';
const plates = n => (p, q, c) => ((q + 200) % n === 0 ? tone(c, -0.34) : (q + 200) % n === 1 ? tone(c, 0.14) : hash(p, q, 7) < 0.06 ? tone(c, 0.12) : c), skin = (p, q, c) => (hash(flo(p / 3), flo(q / 2), 5) < 0.16 ? tone(c, 0.16) : hash(p, q, 6) < 0.08 ? tone(c, -0.2) : c);
const teeth = (x0, x1, y, h, up, c = LIT) => { for (let x = x0; x <= x1; x += 4) for (let j = 0; j < h; j++) rect(x + flo(j / 2), y + (up ? -j : j), Math.max(1, 3 - j), 1, c); };

// ---- the threader
const hole = () => picture('fo hole', 34, 20, () => { poly([[1, 18], [2, 9], [8, 3], [24, 2], [31, 8], [33, 18]], '#3a62ae', plates(5)); poly([[6, 18], [8, 10], [13, 6], [21, 6], [26, 10], [28, 18]], '#060c28'); rect(4, 18, 27, 2, '#2c4c90'); });
const link = i => picture('fo link' + i, 13, 13, () => { poly([[2, 1], [10, 1], [12, 5], [11, 10], [7, 12], [2, 11], [0, 6]], [VIO, '#4c44b4', '#3c3aa0'][i]); rect(3, 3, 6, 2, tone(VIO, 0.36)); rect(4, 10, 5, 1, '#241e6c'); if (i === 1) { rect(5, 5, 3, 3, GLOW); dot(6, 6, LIT); } });
const head = open => picture('fo head' + open, 26, 22, () => { if (open) { poly([[1, 6], [9, 2], [18, 1], [25, 5], [14, 9], [2, 11]], VIO, skin); poly([[1, 12], [12, 14], [23, 18], [16, 21], [5, 19]], '#4c44b4', skin); teeth(12, 22, 8, 3, false); teeth(12, 20, 16, 3, true); rect(4, 11, 9, 2, '#160c34'); } else { poly([[1, 6], [9, 3], [20, 5], [25, 10], [19, 16], [4, 18]], VIO, skin); line(12, 13, 24, 11, '#241e6c'); teeth(15, 21, 12, 2, false); } rect(11, open ? 4 : 7, 4, 3, LIT); rect(13, open ? 5 : 8, 2, 2, '#0a1040'); for (let i = 0; i < 4; i++) rect(1 + i * 2, (open ? 4 : 5) - i % 2, 1, 3, GLOW); });
function eel(ctx, f, cx, cy, t) {
  const n = flo(f.len / 26), c = Math.cos(f.a), s = Math.sin(f.a), flip = c < 0; stamp(ctx, hole(), f.x, f.y + 40, cx, cy); if (f.s === 'idle' && f.len < 4) { if (flo(t / 60) % 4) { ctx.fillStyle = LIT; const w = snap(f.x - cx); ctx.fillRect(w - 12, snap(f.y + 6 - cy), 4, 4); ctx.fillRect(w + 4, snap(f.y + 6 - cy), 4, 4); } return; }
  const at = u => { const w = Math.sin(u / 34 + t / 7) * Math.min(1, u / 60) * (f.s === 'stuck' ? 14 : 6); return [f.x + c * u - s * w, f.y + s * u + c * w]; };
  for (let i = 0; i <= n; i++) { const [x, y] = at(i * 26); stamp(ctx, lit(f, link(i % 3)), x, y + 26, cx, cy); } const [x, y] = at(f.len + 16); stamp(ctx, lit(f, head(f.s === 'peek' && f.t > 20 || f.s === 'out' || f.s === 'stuck' ? 1 : 0)), x, y + 42, cx, cy, 4, flip);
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

// ---- the deaf one
const deafPic = (s, k) => picture(`fo deaf${s}${k}`, 78, 58, () => {
  const up = s === 'raise', down = s === 'slam' || s === 'stuck', y = k ? 1 : 0; for (let i = 0; i < 4; i++) { const x = 14 + i * 9; bar([[x + 4, 40, 2], [x - 4 + (i + k) % 2 * 3, 48, 1.6], [x - 6 + (i + k) % 2 * 5, 56, 1.2]], '#223a86', skin); }
  poly([[4, 40 + y], [6, 22 + y], [16, 11 + y], [32, 8 + y], [46, 14 + y], [54, 26 + y], [52, 40 + y], [38, 46 + y], [16, 46 + y]], '#3458b4', plates(7)); for (let i = 0; i < 5; i++) rect(12 + i * 8, 10 + Math.abs(i - 2) * 2 + y, 4, 3, PALE);
  poly([[44, 22 + y], [56, 21 + y], [62, 28 + y], [60, 38 + y], [46, 40 + y]], '#2a489c', plates(4)); rect(52, 26 + y, 8, 2, '#1a2c70'); rect(56, 33 + y, 5, 2, '#0a1040'); for (const [a, b] of [[60, 12], [66, 17], [70, 24]]) line(57, 24 + y, a, b + y, PALE); // no eyes: feelers
  const h = up ? [58, 2] : down ? [60, 42] : [58, 34 + y]; bar([[44, 34 + y, 3.4], [up ? 50 : 54, up ? 22 : 40, 3], [h[0] + 5, h[1] + 8, 2.6]], '#2a489c', skin); quad(h[0], h[1], 19, 14, '#5a7cd4', plates(5)); rect(h[0] + 1, h[1] + 1, 17, 2, LIT); rect(h[0] + 14, h[1] + 3, 4, 10, BONE); });
function deaf(ctx, f, cx, cy, t) {
  const x = f.x, y = f.y + FEET + 26, walk = f.ear && f.s === 'idle' ? flo(t / 9) % 2 : 0; stamp(ctx, lit(f, deafPic(f.s, walk)), x, y, cx, cy, 4, f.face < 0); if (f.s === 'raise') { ctx.fillStyle = f.t / 38 > 0.5 ? '#ffb45a' : '#7ab4ff'; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; ctx.fillRect(snap(x + f.face * 46 + Math.cos(a) * 122 - cx), snap(f.y + 10 + Math.sin(a) * 111 - cy), 8, 8); } }
  if (f.s === 'slam') for (let i = 0; i < 10; i++) { ctx.fillStyle = '#9cc4f4'; const a = i / 10 * Math.PI * 2, r = 50 + f.t * 9; ctx.fillRect(snap(x + f.face * 90 + Math.cos(a) * r - cx), snap(y - 20 + Math.sin(a) * r * 0.5 - cy), 8, 8); } if (f.s === 'stuck') bubbles(ctx, x + f.face * 110 - cx, y - 20 - cy, t * 2, 9, 4, 80);
}

// ---- the glass
const heart = () => picture('fo heart', 13, 13, () => { poly([[6, 0], [12, 6], [6, 12], [0, 6]], '#58c0ff'); poly([[6, 3], [9, 6], [6, 9], [3, 6]], LIT); });
function glass(ctx, f, cx, cy, t) {
  const point = f.s === 'point' || f.s === 'dart', bare = f.s === 'loose'; glow(ctx, f.x - cx, f.y - cy, bare ? 34 : 18, [120, 200, 255], bare ? 0.5 : 0.24); stamp(ctx, lit(f, heart()), f.x, f.y + 26, cx, cy); if (f.s === 'point') path(ctx, f.x, f.y, f.a, 70, 420, f.t / 42, cx, cy);
  for (let i = 0; i < 16; i++) { const b = i / 16 * Math.PI * 2 + t / (bare ? 60 : 26), r = (f.wide ?? 52) * (0.8 + 0.34 * hash(i, 3, 9)), x = f.x + Math.cos(b) * r, y = f.y + Math.sin(b) * r * 0.86, a = point ? f.a : b + (bare ? 0 : Math.PI / 2 + 0.3); for (let j = -3; j <= 3; j++) { ctx.fillStyle = j === 3 ? '#ffffff' : j > 0 ? '#c8e8ff' : '#5a94e4'; ctx.fillRect(snap(x + Math.cos(a) * j * 5 - cx), snap(y + Math.sin(a) * j * 5 - cy), 4, 4); } }
}

// ---- the lamp-eater
const LAMPS = [[24, 38], [33, 44], [42, 37], [30, 33], [40, 46]];
const eaterPic = (m, k) => picture(`fo eater${m}${k}`, 96, 66, () => {
  const y = k ? 1 : 0; poly([[2, 14 + y], [10, 22 + y], [16, 30], [10, 42], [1, 50 - y], [6, 34]], '#2a2f8c', plates(4)); // tail
  poly([[12, 36], [16, 20], [30, 8], [50, 4], [70, 8], [84, 20], [88, 32], [84, 46], [66, 58], [40, 61], [22, 54]], NAVY, plates(8)); for (let i = 0; i < 6; i++) poly([[28 + i * 8, 9 - (i > 1 && i < 5 ? 3 : 0)], [32 + i * 8, 0 + Math.abs(i - 3)], [35 + i * 8, 8 - (i > 1 && i < 5 ? 3 : 0)]], VIO);
  poly([[17, 38], [22, 28], [36, 25], [50, 30], [54, 42], [46, 54], [30, 56], [20, 50]], '#2c56b8', (p, q, c) => ((p + q) % 9 === 0 ? tone(c, 0.18) : c)); for (const [a, b] of LAMPS) { quad(a - 3, b - 4, 7, 8, '#16306e', null, { rag: 0 }); rect(a - 1, b - 2, 4, 4, m === 'soft' ? LIT : GLOW); } // a belly full of lamps
  poly([[36, 52], [44, 56], [40, 64 - y], [30, 65 - y], [30, 58]], '#2a2f8c', plates(3)); rect(66, 14, 7, 6, LIT); rect(69, 16, 3, 3, '#0a0c30'); if (m === 'soft') { rect(66, 14, 7, 3, NAVY); }
  if (m === 'open') { poly([[60, 34], [72, 22], [88, 18], [95, 28], [95, 46], [86, 56], [70, 52]], '#4a5ad0', plates(5)); poly([[66, 36], [76, 26], [88, 23], [92, 32], [91, 44], [84, 51], [73, 47]], '#0c0828'); teeth(72, 88, 25, 5, false); teeth(74, 86, 49, 5, true); }
  else { poly([[62, 34], [88, 28], [93, 35], [86, 44], [66, 46]], '#3a48b4', plates(5)); line(64, 38, 92, m === 'soft' ? 40 : 35, '#0c0828', 2); teeth(68, 86, 37, 4, false); if (m === 'soft') rect(76, 41, 5, 4, '#8a78f0'); } });
function eater(ctx, f, cx, cy, t, ws) {
  const s = f.s, m = s === 'suck' || s === 'breathe' && f.t > 18 || s === 'puff' ? 'open' : F.Foes.soft(f) || s === 'burst' ? 'soft' : 'shut', wob = Math.sin(t / 16) * 6 + (s === 'dizzy' ? Math.sin(t / 5) * 8 : 0) + (s === 'aim' ? (flo(t / 2) % 2) * 4 : 0), y = f.y + 132 + wob, mx = f.x + f.face * 150, my = f.y + 10;
  if (s === 'burst') { if (f.t < 90) stamp(ctx, lit(f, eaterPic('soft', 0)), f.x, y + f.t * 0.5, cx, cy, 4, f.face < 0); for (let i = 0; i < 5; i++) { const u = Math.max(0, f.t - i * 9) / 90, a = -2 + i * 0.4, X0 = f.x + Math.cos(a) * u * 260 - cx, Y0 = f.y + Math.sin(a) * u * 330 - cy; ctx.fillStyle = '#16306e'; ctx.fillRect(snap(X0) - 12, snap(Y0) - 16, 24, 32); ctx.fillStyle = LIT; ctx.fillRect(snap(X0) - 8, snap(Y0) - 8, 16, 16); glow(ctx, X0, Y0, 24, [150, 215, 255], 0.5); } bubbles(ctx, f.x - cx, f.y - cy, t * 2, 3, 14, 260); return; }
  if (s === 'aim') path(ctx, f.x, f.y, f.a, 120, 460, f.t / 46, cx, cy, 70); stamp(ctx, lit(f, eaterPic(m, flo(t / 14) % 2)), f.x, y, cx, cy, 4, f.face < 0); glow(ctx, f.x - f.face * 60 - cx, f.y + 24 - cy, m === 'soft' ? 44 : 28, [130, 205, 255], m === 'soft' ? 0.42 : 0.22);
  if (s === 'suck' || s === 'breathe' && f.t > 18) for (let i = 0; i < 26; i++) { const u = 1 - ((t * (s === 'suck' ? 0.02 : 0.008) + hash(i, 1, 4)) % 1), a = (hash(i, 2, 4) - 0.5) * 1.5, r = 40 + u * 520; ctx.fillStyle = i % 3 ? '#7ab4ff' : LIT; const l = s === 'suck' ? 20 : 8; ctx.fillRect(snap(mx + f.face * Math.cos(a) * r - cx), snap(my + Math.sin(a) * r - cy), l, 4); }
  if (s === 'puff') { ctx.fillStyle = '#0c0828'; for (let i = 0; i < 6; i++) ctx.fillRect(snap(mx - f.face * 40 + Math.cos(i * 2 + t / 6) * 24 - cx), snap(my + Math.sin(i * 2 + t / 6) * 24 - cy), 12, 12); }
}
const blot = () => picture('fo blot', 17, 17, () => { poly([[3, 3], [9, 0], [15, 5], [16, 12], [9, 16], [2, 13], [0, 7]], '#170f44'); poly([[5, 6], [9, 4], [12, 8], [8, 12], [4, 10]], '#3a2c90'); });

// ---- the old keeper: something large that lives in the top of a fallen lighthouse
const keeperPic = (m, k) => picture(`fo keeper${m}${k}`, 86, 84, () => {
  const out = m !== 'ruin', y = out ? 0 : 8; if (out) for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) bar([[43 + s * (14 + i * 4), 70, 2.6], [43 + s * (26 + i * 5), 64 + i * 4 - k * 2, 2.2], [43 + s * (30 + i * 5), 80, 1.4]], '#2c3f9c', skin); bar([[43 + s * 16, 66, 3], [43 + s * 31, 58 - k, 3], [43 + s * 33, 48 - k * 2, 2.4]], '#3a50b4', skin); poly([[43 + s * 27, 49 - k * 2], [43 + s * 26, 38 - k * 2], [43 + s * 33, 33 - k * 2], [43 + s * 34, 42 - k * 2], [43 + s * 41, 36 - k * 2], [43 + s * 41, 47 - k * 2], [43 + s * 34, 52 - k * 2]], '#5a7cd4', plates(4)); }
  poly([[20, 78], [23, 48 + y], [63, 48 + y], [67, 78]], '#3e64b2', (p, q, c) => { const r = flo(q / 6), j = (p + r % 2 * 6) % 12; return q % 6 === 0 || j === 0 ? tone(c, -0.34) : hash(flo((p + r % 2 * 6) / 12), r, 3) < 0.3 ? tone(c, -0.12) : c; }); quad(17, 44 + y, 52, 5, BONE); // the tower that is left
  quad(27, 22 + y, 32, 22, '#0e1c50', null, { rag: 0 }); if (m === 'beam') { quad(33, 26 + y, 20, 15, '#ffd98a', null, { rag: 0 }); rect(38, 29 + y, 10, 9, '#fff6d8'); } else quad(36, 30 + y, 14, 9, '#22408c', null, { rag: 0 }); for (const x of [27, 37, 48, 58]) rect(x, 22 + y, 1, 22, BONE); poly([[23, 22 + y], [32, 9 + y], [43, 4 + y], [55, 10 + y], [63, 22 + y]], VIO, plates(5)); rect(42, 0 + y, 2, 5, BONE); poly([[56, 10 + y], [63, 22 + y], [54, 22 + y], [50, 15 + y]], '#0a1440'); // (a hole in the roof)
  if (m === 'dark') { poly([[27, 80], [28, 62], [43, 56], [58, 62], [59, 80]], '#4a62c8', skin); for (const s of [-1, 1]) { rect(43 + s * 7 - 2, 63, 5, 5, LIT); rect(43 + s * 7 - 1, 65, 3, 3, '#0a0c30'); } rect(39, 73, 9, 2, '#1a2460'); rect(33, 70, 3, 2, GLOW); rect(50, 70, 3, 2, GLOW); } else { poly([[33, 78], [33, 66], [43, 61], [53, 66], [53, 78]], '#080e30'); if (out) { rect(38, 69, 3, 3, LIT); rect(46, 69, 3, 3, LIT); } } });
function keeper(ctx, f, cx, cy, t) {
  const m = f.s === 'idle' || f.s === 'done' ? 'ruin' : f.s === 'beam' ? 'beam' : f.s === 'dark' ? 'dark' : 'out', j = f.s === 'wake' ? (flo(t / 3) % 2) * 4 : 0; stamp(ctx, lit(f, keeperPic(m, f.pinch ? 1 : flo(t / 20) % 2)), f.x + j, f.y + FEET + 60, cx, cy); if (f.pinch) { ctx.fillStyle = '#ffb45a'; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; ctx.fillRect(snap(f.x + Math.cos(a) * 124 - cx), snap(f.y + Math.sin(a) * 112 - cy), 8, 8); } }
  if (m === 'ruin') glow(ctx, f.x - cx, f.y - 40 - cy, 14, [120, 180, 255], 0.16);
}
/** Its beam lies over everything. */
function ray(ctx, f, cx, cy) {
  if (f.s !== 'beam' && !(f.s === 'wake' && f.t > 30)) return; const on = f.s === 'beam', c = Math.cos(f.a), s = Math.sin(f.a), x = f.x - cx, y = f.y - 50 - cy; glow(ctx, x, y, on ? 40 : 20, [255, 220, 150], on ? 0.5 : 0.25);
  const seen = new Set(); for (let r = 44; r < X.RAYS; r += 8) { const w = r * X.HALF, k = on ? 0.4 - flo(r / 110) * 0.07 : 0.12; ctx.fillStyle = `rgba(255,236,176,${k.toFixed(2)})`; for (let q = -w; q <= w; q += 8) { const u = Math.round((x + c * r - s * q) / 12), v = Math.round((y + 50 * r / X.RAYS + s * r + c * q) / 12), id = u * 1000 + v; if (!seen.has(id)) { seen.add(id); ctx.fillRect(u * 12, v * 12, 12, 12); } } }
}

const pearl = () => picture('fo pearl', 9, 9, () => { poly([[4, 0], [8, 4], [4, 8], [0, 4]], '#a8dcff'); rect(3, 2, 3, 3, '#ffffff'); }), DRAW = { eel, lid, deaf, glass, eater, keeper }, HIGH = { eel: 70, lid: 120, deaf: 110, glass: 90, eater: 150, keeper: 230 };
/** One frame's creatures, sorted in with everything else. */
export function draw(ctx, ws, cx, cy, t, add) {
  const list = X.alive(ws); if (ws.minis?.keeper?.done) list.push({ ...ws.minis.keeper, s: 'done' });
  for (const f of list) { if (f.x < cx - 420 || f.x > cx + 1380 || f.y < cy - 420 || f.y > cy + 1060) continue; const flat = f.k === 'lid' && !X.soft(f) || f.k === 'eel' && f.s === 'idle';
    add(flat ? f.y - 200 : f.y + FEET, () => { if (!flat && f.k !== 'eel' && f.k !== 'lid') { ctx.fillStyle = 'rgba(4,8,32,0.4)'; const w = { deaf: 150, glass: 90, eater: 240, keeper: 200 }[f.k], y = snap(f.y + FEET + (f.k === 'eater' ? 110 : f.k === 'glass' ? 60 : 24) - cy); ctx.fillRect(snap(f.x - w / 2 - cx), y, w, 8); ctx.fillRect(snap(f.x - w / 2 + 16 - cx), y - 4, w - 32, 16); } DRAW[f.k](ctx, f, cx, cy, t, ws); if (f.clang > 5) { ctx.fillStyle = '#dcecff'; for (let i = 0; i < 6; i++) ctx.fillRect(snap(f.x + Math.cos(i) * (70 - f.clang * 3) - cx), snap(f.y + Math.sin(i * 1.1) * 40 - cy), 8, 4); } }); }
  for (const o of ws.ink ?? []) add(o.y + 90, () => { stamp(ctx, blot(), o.x, o.y + 34, cx, cy); });
  for (const o of ws.pearls ?? []) add(o.y + FEET, () => { const y = o.y + 20 + Math.sin(t / 14) * 5; glow(ctx, o.x - cx, y - 16 - cy, 20, [160, 220, 255], 0.5); stamp(ctx, pearl(), o.x, y, cx, cy); });
  for (const o of ws.gone ?? []) add(o.y + 60, () => { const u = (ws.t - o.t) / 40; for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 20 + u * (50 + hash(i, 1, 2) * 90); ctx.fillStyle = i % 3 ? '#7ab4ff' : LIT; const z = u > 0.6 ? 4 : 8; ctx.fillRect(snap(o.x + Math.cos(a) * r - cx), snap(o.y + Math.sin(a) * r * 0.8 - u * 40 - cy), z, z); } });
}
const life = (ctx, x, y, w, k, c) => { ctx.fillStyle = '#081030'; ctx.fillRect(snap(x - w / 2) - 4, snap(y) - 4, w + 8, 16); ctx.fillStyle = '#24387c'; ctx.fillRect(snap(x - w / 2), snap(y), w, 8); ctx.fillStyle = c; ctx.fillRect(snap(x - w / 2), snap(y), Math.max(4, snap(w * k)), 8); };
/** Over everything: beam, health bars, the wake of a cut, and the player's hearts. */
export function over(g, ws, p, cx, cy, t) {
  const ctx = g.ctx; if (ws.minis?.keeper && !ws.minis.keeper.done && Math.hypot(ws.minis.keeper.x - cx - 480, ws.minis.keeper.y - cy - 320) < 1100) ray(ctx, ws.minis.keeper, cx, cy);
  for (const f of X.alive(ws)) { const K = X.KIND[f.k]; if (K.boss) { if (f.s !== 'idle' && f.s !== 'burst' && Math.hypot(f.x - p.x, f.y - p.y) < 900) { life(ctx, 480, 584, 360, f.hp / K.hp, '#58c0ff'); g.shadowed(K.name, 480 - K.name.length * 6, 556, 2, LIT); } } else if (f.hp < K.hp && f.x > cx - 60 && f.x < cx + 1020 && f.y > cy && f.y < cy + 700) life(ctx, f.x - cx, f.y - HIGH[f.k] - cy, 72, f.hp / K.hp, X.soft(f) ? '#e4f4ff' : '#58c0ff'); }
  const w = p.fa?.wake, u = w ? ws.t - w[0] : 99; if (u < 16) { ctx.fillStyle = u < 8 ? '#c8e8ff' : '#5a94e4'; for (let i = 0; i < 7; i++) { const a = w[3] + (i - 3) * 0.24, r = 60 + u * 5; ctx.fillRect(snap(w[1] + Math.cos(a) * r - cx), snap(w[2] + Math.sin(a) * r * 0.9 - cy), 8, 4); } }
  if (p.x < 16000 && !p.fa?.mouth && !p.hover?.on && X.danger(ws, p)) { const n = X.most(ws), hp = p.fa?.wp ?? n; for (let i = 0; i < n; i++) { const x = 480 - n * 16 + i * 32, y = 20; ctx.fillStyle = '#081030'; ctx.fillRect(x, y, 28, 24); ctx.fillStyle = i < hp ? (p.fa?.winv > 60 && flo(t / 4) % 2 ? '#ffffff' : '#58c0ff') : '#1c2a66'; ctx.fillRect(x + 4, y + 4, 8, 8); ctx.fillRect(x + 16, y + 4, 8, 8); ctx.fillRect(x + 4, y + 8, 20, 8); ctx.fillRect(x + 8, y + 16, 12, 4); if (i < hp) { ctx.fillStyle = '#e4f4ff'; ctx.fillRect(x + 8, y + 8, 4, 4); } } }
}
/** Pictures to make beforehand, one at a time. */
export const FIRST = [hole, () => link(0), () => link(1), () => link(2), () => head(0), () => head(1), () => lidPic(0), () => lidPic(1), () => lidPic(2), bud, heart, blot, pearl, ...['idle', 'raise', 'slam', 'stuck'].flatMap(s => [() => deafPic(s, 0), () => deafPic(s, 1)])];
export const LATER = [...['shut', 'open', 'soft'].flatMap(m => [() => eaterPic(m, 0), () => eaterPic(m, 1)]), ...['ruin', 'out', 'beam', 'dark'].flatMap(m => [() => keeperPic(m, 0), () => keeperPic(m, 1)])];
