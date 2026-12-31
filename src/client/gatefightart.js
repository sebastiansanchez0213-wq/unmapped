// The gate puppets' own places, each drawn in dots of 3: the Hinge's joinery, the Long Mask's gallery, the Old
// Marionette's forge loft; and what each of them brings down on you there. Drawing only.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as F from '../sim/gatefight.js';
import { rgb } from './g.js';
import { textWidth } from './pixeltext.js';
import { holdBar } from './planetdraw.js';
import { part, stamp, ramp, WOOD, DARKWOOD, IRON, GOLD, BONE, RED, PURPLE, TEAL } from './pix.js';
import { gatePuppet } from './cityfolk.js';

const D = 3, OX = W / 2, OY = H / 2;
const snap = v => Math.round(v / D) * D;
const hs = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const words = (g, text, y, size, colour) => g.text(text, Math.round((W - textWidth(text, size)) / 2), y, size, colour);
/** A rectangle given from the middle of the screen. */
const R = (ctx, x, y, w, h, colour) => { ctx.fillStyle = colour; ctx.fillRect(snap(OX + x), snap(OY + y), snap(w), snap(h)); };
const INK = '#120a0e';

// ---- the three places, each painted once ----

const rooms = [];
function room(i) {
  if (rooms[i]) return rooms[i];
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), ctx = c.getContext('2d');
  [joinery, gallery, loft][i](ctx);
  return (rooms[i] = c);
}

/** THE HINGE's joinery: a moonlit workshop of tools and unfinished heads, over a floor of trapdoors. */
function joinery(ctx) {
  R(ctx, -480, -270, 960, 540, '#1c0f12');
  for (let x = -480, n = 0; x < 480; x += 48, n++) { R(ctx, x, -270, 45, 195, ['#3a1f22', '#341c1f', '#422426'][n % 3]); R(ctx, x, -270, 3, 195, '#4e2c2c'); for (let k = 0; k < 3; k++) R(ctx, x + 12 + hs(n, k) * 18, -250 + k * 60 + hs(k, n) * 20, 6, 9, '#24120f'); }
  // the round window, with a moon
  for (let r = 66, k = 0; k < 4; k++, r -= [9, 6, 0, 0][k - 1] ?? 0) { const rr = [66, 57, 51, 51][k], col = ['#160c10', '#7a5a40', '#1e2c4c', '#1e2c4c'][k]; for (let j = -rr; j < rr; j += 3) { const w = snap(Math.sqrt(rr * rr - j * j)); R(ctx, -w, -168 + j, w * 2, 3, col); } }
  for (let j = -18; j < 18; j += 3) { const w = snap(Math.sqrt(324 - j * j)); R(ctx, 12 - w, -183 + j, w * 2, 3, '#e8e4c8'); }
  R(ctx, -54, -171, 108, 6, '#7a5a40'); R(ctx, -3, -222, 6, 108, '#7a5a40');
  // shelves of heads waiting for faces
  for (const [x0, y] of [[-456, -168], [-456, -108], [276, -168], [276, -108]]) {
    R(ctx, x0, y, 180, 9, '#8a5a34'); R(ctx, x0, y + 9, 180, 6, '#4a2c18');
    for (let k = 0; k < 4; k++) stamp(ctx, part(`shelfhead${k}`, 12, 14, p => { p.blob(6, 7, 5, 6, [WOOD, BONE, DARKWOOD, WOOD][k], 0.05); if (k !== 2) p.dot(3, 6, INK, 2, 2); if (k !== 1) p.dot(8, 6, INK, 2, 2); if (k % 2) p.dot(4, 10, INK, 4, 1); }), OX + x0 + 26 + k * 44 + (y > -130 ? 14 : 0), OY + y - 21);
  }
  // tools on the wall
  const saw = part('wallsaw', 40, 14, p => { p.poly([[0, 2], [30, 2], [30, 9], [0, 6]], IRON); for (let i = 1; i < 30; i += 3) p.dot(i, 7 + Math.floor(i / 12), '#a8a4b4', 1, 2); p.box(30, 0, 10, 12, DARKWOOD); });
  const hammer = part('wallhammer', 16, 34, p => { p.box(6, 6, 4, 28, WOOD); p.box(0, 0, 16, 8, IRON); });
  const clamp = part('wallclamp', 22, 30, p => { p.box(2, 0, 4, 30, IRON); p.box(2, 0, 18, 4, IRON); p.box(2, 22, 16, 4, IRON); p.box(16, 4, 3, 6, DARKWOOD); });
  for (const [s, x, y] of [[saw, -198, -210], [hammer, -126, -138], [clamp, -228, -126], [saw, 186, -132], [hammer, 210, -204], [clamp, 126, -216]]) stamp(ctx, s, OX + x, OY + y);
  R(ctx, -480, -84, 960, 12, '#160c10'); R(ctx, -480, -81, 960, 3, '#6a4228');
  // the floor of trapdoors
  const T = F.TILE;
  R(ctx, -441, T.y0 - 3, 882, T.h * 3 + 9, INK);
  for (let r = 0; r < T.rows; r++) for (let q = 0; q < T.cols; q++) {
    const x = T.x0 + q * T.w, y = T.y0 + r * T.h;
    for (let k = 0; k < 4; k++) { const a = x + 3 + k * 25.5, tone = ['#8a5a36', '#7e5030', '#96643c'][Math.floor(hs(q * 4 + k, r) * 3)]; R(ctx, a, y + 3, 24, T.h - 6, tone); R(ctx, a, y + 3, 24, 3, '#b08050'); R(ctx, a, y + T.h - 6, 24, 3, '#5a3620'); for (let n = 0; n < 2; n++) R(ctx, a + 6 + hs(k + n, q + r) * 9, y + 18 + n * 36 + hs(n, k + q) * 18, 3, 12, '#6a4228'); }
    for (const [dx, dy] of [[9, 9], [T.w - 15, 9], [9, T.h - 15], [T.w - 15, T.h - 15]]) { R(ctx, x + dx, y + dy, 6, 6, '#46434f'); R(ctx, x + dx, y + dy, 3, 3, '#a8a4b4'); }
    for (const dx of [15, T.w - 39]) { R(ctx, x + dx, y, 24, 9, '#46434f'); R(ctx, x + dx, y, 24, 3, '#8a8698'); }
  }
  // sawdust, shavings and the edges of the room
  for (let k = 0; k < 380; k++) R(ctx, -430 + hs(k, 1) * 860, -66 + hs(k, 2) * 312, 3 + (k % 3) * 3, 3, ['#d8b074', '#c49a60', '#ecc890'][k % 3]);
  for (const s of [-1, 1]) for (let y = -70; y < 270; y += 33) { R(ctx, s * 462 - 18, y, 36, 30, '#2c1618'); R(ctx, s * 462 - 18, y, 36, 3, '#4a2a28'); }
  R(ctx, -480, 246, 960, 24, '#160c10');
}

/** THE LONG MASK's gallery: black and jade marble, every face it ever took on the wall, pillars to hide behind. */
function gallery(ctx) {
  R(ctx, -480, -270, 960, 540, '#0c1416');
  for (let x = -480, n = 0; x < 480; x += 96, n++) { R(ctx, x, -270, 93, 192, n % 2 ? '#14282a' : '#112224'); R(ctx, x + 9, -261, 75, 3, '#2a4a48'); R(ctx, x + 9, -96, 75, 3, '#2a4a48'); }
  // the collection, in gold frames
  for (let k = 0; k < 18; k++) {
    const row = Math.floor(k / 9), x = -416 + (k % 9) * 104 + row * 8, y = -222 + row * 84;
    if (Math.abs(x) < 90) continue;
    R(ctx, x - 30, y - 34, 60, 69, '#4a2c08'); R(ctx, x - 27, y - 31, 54, 63, '#e0ac34'); R(ctx, x - 21, y - 25, 42, 51, '#1a0c14');
    const kind = Math.floor(hs(k, 7) * 4);
    stamp(ctx, part(`portrait${kind}`, 13, 16, p => {
      p.blob(6, 8, 5.4, 7, [BONE, RED, TEAL, PURPLE][kind], 0.04);
      p.dot(3, 6, INK, 2, kind === 2 ? 1 : 3); p.dot(8, 6, INK, 2, kind === 2 ? 1 : 3);
      p.dot(4, 11, kind === 1 ? '#fff8e8' : INK, 5, kind % 2 + 1);
      if (kind === 3) p.dot(2, 8, '#ffe288', 1, 5);
    }), OX + x, OY + y);
  }
  // crimson drapes either side of where it hangs
  for (const s of [-1, 1]) for (let k = 0; k < 14; k++) { const x = s * (96 + k * 6), len = 180 - k * 7; R(ctx, x - 3, -270, 6, len, ['#7a1424', '#b42438', '#8c1a2c', '#560c1a'][k % 4]); R(ctx, x - 3, -270 + len, 6, 6, '#e0ac34'); }
  R(ctx, -480, -84, 960, 12, '#4a2c08'); R(ctx, -480, -81, 960, 3, '#e0ac34');
  // the marble, in squares that run back into the hall
  for (let y = -72, r = 0; y < 270; y += 48, r++) for (let x = -480, q = 0; x < 480; x += 60, q++) {
    const dark = (q + r) % 2;
    R(ctx, x, y, 60, 48, dark ? '#10201f' : '#2c5450'); R(ctx, x, y, 60, 3, dark ? '#1c3432' : '#48807a');
    for (let n = 0; n < 4; n++) { const a = x + hs(q + n, r) * 48, b = y + 6 + hs(r + n, q) * 33; R(ctx, a, b, 9, 3, dark ? '#24403c' : '#6aa49a'); R(ctx, a + 6, b + 3, 6, 3, dark ? '#24403c' : '#6aa49a'); }
  }
  // the runner down the middle
  R(ctx, -51, -72, 102, 342, '#7a1424'); R(ctx, -51, -72, 6, 342, '#e0ac34'); R(ctx, 45, -72, 6, 342, '#e0ac34');
  for (let y = -60; y < 260; y += 36) { R(ctx, -6, y, 12, 12, '#e0ac34'); R(ctx, -3, y + 3, 6, 6, '#b42438'); }
  R(ctx, -480, -72, 45, 342, '#081012'); R(ctx, 435, -72, 45, 342, '#081012'); R(ctx, -480, 246, 960, 24, '#081012');
}

/** THE OLD MARIONETTE's loft: iron walkways hung over the furnaces of Cinder Market. */
function loft(ctx) {
  R(ctx, -480, -270, 960, 540, '#140806');
  for (let y = -270, r = 0; y < 270; y += 18, r++) for (let x = -480 - (r % 2) * 24; x < 480; x += 48) R(ctx, x, y, 45, 15, ['#2a120c', '#241009', '#32160e'][Math.floor(hs(x, r) * 3)]);
  // the depths glow: rings of heat below
  for (const [cx, cy, big] of [[-168, 60, 90], [180, 36, 78], [-24, -150, 60], [330, -40, 48], [-360, -30, 54]]) for (const [f, col] of [[1.35, '#3c1208'], [1, '#6a1c08'], [0.72, '#a8300c'], [0.46, '#e05a14'], [0.22, '#ffb030']]) { const rr = big * f; for (let j = -rr * 0.6; j < rr * 0.6; j += 6) { const w = snap(Math.sqrt(Math.max(0, rr * rr - (j / 0.6) * (j / 0.6)))); R(ctx, cx - w, cy + j, w * 2, 6, col); } }
  // the great chimney and its mouth
  R(ctx, -150, -270, 300, 186, '#1c0c08'); R(ctx, -138, -270, 276, 180, '#3a1a10');
  for (let y = -264, r = 0; y < -96; y += 24, r++) for (let x = -138 + (r % 2) * 30; x < 108; x += 60) { R(ctx, x, y, 57, 21, '#4a2216'); R(ctx, x, y, 57, 3, '#6a3420'); }
  // iron gears on the walls
  for (const [x, y, r] of [[-330, -168, 26], [-282, -126, 16], [318, -180, 22], [366, -138, 17]]) stamp(ctx, part(`gear${r}`, r * 2 + 6, r * 2 + 6, p => { const m = r + 3; for (let k = 0; k < 10; k++) p.box(Math.round(m + Math.cos(k * 0.628) * r) - 2, Math.round(m + Math.sin(k * 0.628) * r) - 2, 5, 5, IRON); p.blob(m, m, r - 1, r - 1, IRON, 0); p.blob(m, m, r / 2.4, r / 2.4, DARKWOOD, 0); p.blob(m, m, 2.5, 2.5, GOLD, 0); }), OX + x, OY + y);
  // hanging chains
  for (const [x, len] of [[-432, 210], [-234, 150], [222, 135], [444, 240]]) for (let y = -270, k = 0; y < -270 + len; y += 15, k++) { R(ctx, x - (k % 2 ? 3 : 6), y, k % 2 ? 6 : 12, 18, '#46434f'); R(ctx, x - (k % 2 ? 3 : 6), y, 3, 18, '#8a8698'); }
  // the walkways: shadow, plates, grating, rivets
  for (const [a, b, c, d] of [...F.DECKS, ...F.BRIDGES]) { R(ctx, a - 6, b - 3, c - a + 12, d - b + 30, '#0c0404'); R(ctx, a, d + 6, c - a, 12, '#2c2a34'); for (let x = a + 12; x < c - 6; x += 48) R(ctx, x, d + 18, 6, 24, '#1c1a22'); }
  for (const [a, b, c, d] of F.BRIDGES) { R(ctx, a, b, c - a, d - b, '#4a2c1c'); const across = c - a > d - b; for (let k = 0; k < (across ? c - a : d - b) - 6; k += 15) { if (across) { R(ctx, a + k, b + 3, 12, d - b - 6, '#8a5a34'); R(ctx, a + k, b + 3, 3, d - b - 6, '#b4804c'); } else { R(ctx, a + 3, b + k, c - a - 6, 12, '#8a5a34'); R(ctx, a + 3, b + k, c - a - 6, 3, '#b4804c'); } } }
  for (const [a, b, c, d] of F.DECKS) {
    R(ctx, a, b, c - a, d - b, '#54505e'); R(ctx, a, b, c - a, 6, '#8a8698'); R(ctx, a, d - 6, c - a, 6, '#34323c');
    for (let y = b + 12, r = 0; y < d - 12; y += 15, r++) for (let x = a + 12 + (r % 2) * 9; x < c - 15; x += 18) { R(ctx, x, y, 9, 6, '#2c1610'); R(ctx, x + 3, y + 3, 6, 3, '#7a2c10'); }
    for (let x = a + 6; x < c - 6; x += 30) for (const y of [b + 3, d - 9]) { R(ctx, x, y, 6, 6, '#2c2a34'); R(ctx, x, y, 3, 3, '#c4c0d0'); }
    for (const x of [a + 3, c - 9]) { R(ctx, x, b - 27, 6, 30, '#6a3e28'); R(ctx, x - 3, b - 30, 12, 6, '#d29a60'); }
    R(ctx, a + 6, b - 21, c - a - 12, 3, '#c4a474');
  }
}

/** A pillar of the gallery, standing on its foot (so that you pass behind it). */
const pillar = () => part('pillar', 30, 56, p => {
  p.box(1, 48, 28, 7, IRON); p.box(4, 44, 22, 5, GOLD);
  p.box(6, 9, 18, 36, ramp('#0c2220', '#2c5c54', '#4a8a7c', '#8cc4b0'));
  for (const x of [10, 15, 20]) p.line(x, 11, x, 42, TEAL, 1);
  p.line(8, 14, 14, 30, BONE, 1); p.line(14, 30, 12, 40, BONE, 1);
  p.box(3, 4, 24, 6, GOLD); p.box(0, 0, 30, 5, IRON); p.blob(15, 7, 2.5, 2.5, RED, 0);
});
export const standingFight = ws => (ws.gf?.i === 1 ? F.PILLARS.map(([a, , c, d], k) => ({ id: `pillar ${k}`, y: F.STAGE.y + d, draw: g => stamp(g, pillar(), OX + (a + c) / 2, OY + d - 84) })) : []);

// ---- what moves ----

function live(ctx, ws, clock) {
  const f = ws.gf;
  if (f.i === 0) for (let k = 0; k < 40; k++) R(ctx, -400 + hs(k, 3) * 800 + Math.sin(clock / 50 + k) * 12, -250 + ((hs(k, 4) * 500 + clock * (0.25 + hs(k, 5) * 0.3)) % 500), 3, 3, 'rgba(236,200,144,0.55)');
  else if (f.i === 1) for (const x of [-390, -186, 186, 390]) { // candles
    const tall = 9 + 3 * ((Math.floor(clock / 5) + x) % 3 & 3);
    R(ctx, x - 9, -105, 18, 6, '#e0ac34'); R(ctx, x - 3, -135, 6, 30, '#e8dcc6'); R(ctx, x - 3, -135 - tall, 6, tall, '#ffb030'); R(ctx, x, -135 - tall + 3, 3, tall - 3, '#fff0a0');
    R(ctx, x - 24, -159, 48, 45, 'rgba(255,190,80,0.09)'); R(ctx, x - 39, -171, 78, 69, 'rgba(255,190,80,0.05)');
  } else {
    for (let k = 0; k < 54; k++) { const up = (hs(k, 9) * 540 + clock * (0.8 + hs(k, 8))) % 540; R(ctx, -470 + hs(k, 7) * 940 + Math.sin(clock / 18 + k) * 9, 270 - up, up > 300 ? 3 : 6, up > 300 ? 3 : 6, k % 3 ? '#ff8a20' : '#ffd86a'); }
    for (let k = 0; k < 7; k++) { const tall = 24 + 12 * ((Math.floor(clock / 6) + k) % 3); R(ctx, -96 + k * 30, -96 - tall, 18, tall, '#e05a14'); R(ctx, -93 + k * 30, -96 - tall * 0.6, 12, tall * 0.6, '#ffb030'); }
  }
}

/** The things its strings are tied to: a winch, a candelabrum's mirror, an anvil. */
function post(ctx, i, k, x, y, cut, clock) {
  const art = i === 0 ? part(`winch${cut}`, 26, 26, p => { p.box(1, 18, 24, 7, DARKWOOD); p.box(3, 8, 4, 12, WOOD); p.box(19, 8, 4, 12, WOOD); p.blob(13, 11, 7, 7, cut ? IRON : GOLD, 0); for (let n = 0; n < 6; n++) p.line(13, 11, Math.round(13 + Math.cos(n) * 9), Math.round(11 + Math.sin(n) * 9), cut ? IRON : WOOD, 2); p.blob(13, 11, 2, 2, IRON, 0); })
    : i === 1 ? part(`mirror${cut}`, 22, 34, p => { p.box(4, 30, 14, 4, IRON); p.box(9, 24, 4, 7, GOLD); p.blob(11, 13, 10, 13, GOLD, 0.06); p.blob(11, 13, 7, 10, cut ? IRON : ramp('#10242c', '#3c7488', '#6cb0c4', '#d0f4ff'), 0); if (cut) { p.line(5, 6, 14, 18, IRON, 0); p.line(14, 8, 8, 20, IRON, 0); } else p.line(7, 9, 11, 5, BONE, 3, 2); p.blob(11, 1.5, 2, 1.6, RED, 0); })
      : part(`anvil${cut}`, 30, 22, p => { p.poly([[1, 3], [29, 3], [22, 10], [20, 10], [20, 14], [25, 21], [5, 21], [10, 14], [10, 10], [6, 9]], IRON); if (!cut) { p.box(8, 3, 14, 3, ramp('#6a1400', '#c23c18', '#ff7a20', '#ffe27a')); } });
  stamp(ctx, art, x, y - (i === 1 ? 33 : 24));
  if (!cut) { const hop = (Math.floor(clock / 14) % 2) * 3, top = y - (i === 1 ? 108 : 84) - hop; ctx.fillStyle = INK; ctx.fillRect(x - 12, top, 24, 24); ctx.fillStyle = '#ffe288'; ctx.fillRect(x - 9, top + 3, 18, 18); ctx.fillStyle = INK; for (const [a, b, w, h] of [[-3, 6, 3, 12], [-3, 6, 9, 3], [-3, 11, 6, 3], [-3, 15, 9, 3]]) ctx.fillRect(x + a, top + b, w, h); }
}

function hazards(ctx, ws, clock) {
  const f = ws.gf, T = F.TILE;
  for (const h of f.haz) {
    const warn = h.t < 0, soon = warn ? Math.max(0, 1 + h.t / 70) : 1, blink = Math.floor(clock / 5) % 2;
    if (h.k === 'trap') for (const q of h.tiles) {
      const x = T.x0 + (q % T.cols) * T.w, y = T.y0 + Math.floor(q / T.cols) * T.h;
      if (warn) { // it rattles
        const jit = blink ? 3 : -3;
        R(ctx, x + 6 + jit, y + 6, T.w - 12, T.h - 12, `rgba(235,50,60,${0.14 + 0.4 * soon})`);
        for (const [a, b, w, hh] of [[0, 0, T.w, 6], [0, T.h - 6, T.w, 6], [0, 0, 6, T.h], [T.w - 6, 0, 6, T.h]]) R(ctx, x + a + jit, y + b, w, hh, '#e8445c');
      } else if (h.t < h.life) { // gone: the drop, the leaves hanging, the cogs far below
        R(ctx, x + 3, y + 3, T.w - 6, T.h - 6, '#05020a'); R(ctx, x + 3, y + 3, T.w - 6, 15, '#1c0c10');
        R(ctx, x + 3, y + 3, 12, T.h - 21, '#5a3620'); R(ctx, x + T.w - 15, y + 3, 12, T.h - 21, '#4a2c18');
        const spin = Math.floor(clock / 8) % 2;
        for (const [a, b] of [[36, 60], [66, 45]]) { R(ctx, x + a, y + b, 24, 24, '#46434f'); R(ctx, x + a + (spin ? 9 : -3), y + b + (spin ? -3 : 9), spin ? 6 : 30, spin ? 30 : 6, '#46434f'); R(ctx, x + a + 9, y + b + 9, 6, 6, '#14121a'); }
      }
    }
    else if (h.k === 'sweep') {
      const y = T.y0 + h.row * T.h;
      if (warn) for (let x = -420; x < 420; x += 60) { const a = x + (blink ? 6 : 0); R(ctx, a, y + 45, 24, 12, '#e8445c'); R(ctx, a + (h.dir > 0 ? 18 : -6), y + 39, 12, 24, '#e8445c'); }
      else if (h.t < h.life) stamp(ctx, part('shutter', 22, 40, p => { p.box(1, 1, 20, 38, DARKWOOD); p.box(4, 4, 14, 14, WOOD); p.box(4, 22, 14, 13, WOOD); for (const j of [3, 32]) p.box(0, j, 22, 4, IRON); for (let j = 4; j < 38; j += 8) { p.box(0, j, 3, 3, BONE); p.box(19, j, 3, 3, BONE); } }), OX + F.sweepX(h), OY + y + 42);
    } else if (h.k === 'gaze') {
      const a = F.gazeAngle(h), [ex, ey] = F.EYE;
      for (let d = 30; d < 660; d += 9) {
        const x = ex + Math.cos(a) * d, y = ey + Math.sin(a) * d;
        if (y > 250 || Math.abs(x) > 432) break;
        if (F.PILLARS.some(([p0, q0, p1, q1]) => x > p0 && x < p1 && y > q0 - 60 && y < q1)) break;
        const half = snap(d * 0.075);
        if (warn) { if (blink) R(ctx, x - 3, y - 3, 6, 6, '#ffd030'); }
        else if (h.t < h.life) { R(ctx, x - half, y - 6, half * 2, 12, 'rgba(255,200,40,0.45)'); R(ctx, x - half / 2, y - 4, half, 9, 'rgba(255,240,180,0.8)'); }
      }
    } else if (h.k === 'face') {
      if (h.t >= h.life) { for (let k = 0; k < 8; k++) R(ctx, h.x + Math.cos(k) * (h.t - h.life) * 4, h.y - 24 + Math.sin(k) * (h.t - h.life) * 4, 6, 6, '#e8dcc6'); continue; }
      const mask = part(`flying${h.face}`, 16, 19, p => { p.blob(8, 9.5, 7, 9, [BONE, RED, PURPLE][h.face], 0.05); p.dot(4, 7, INK, 3, 3); p.dot(10, 7, INK, 3, 3); p.dot(5, 8, '#ffd030'); p.dot(11, 8, '#ffd030'); p.dot(5, 13, INK, 7, h.face === 1 ? 3 : 1); });
      if (warn) { if (blink) stamp(ctx, mask, OX + h.x, OY + h.y - 24, 2); }
      else { R(ctx, h.x - 15, h.y + 3, 30, 6, 'rgba(0,0,0,0.4)'); stamp(ctx, mask, OX + h.x, OY + h.y - 24 + Math.sin((clock + h.face * 9) / 6) * 4); }
    } else if (h.k === 'flare') {
      const [a, b, c, d] = F.DECKS[h.deck];
      if (warn) R(ctx, a, b, c - a, d - b, `rgba(255,90,20,${0.12 + 0.45 * soon + (blink ? 0.08 : 0)})`);
      else if (h.t < h.life) { R(ctx, a, b, c - a, d - b, 'rgba(255,120,20,0.6)'); for (let x = a + 6, k = 0; x < c - 12; x += 18, k++) for (let y = b + 30; y <= d; y += 42) { const tall = 18 + 15 * ((Math.floor(clock / 4) + k + y) % 3); R(ctx, x, y - tall, 12, tall, '#ff7a20'); R(ctx, x + 3, y - tall * 0.6, 6, tall * 0.6, '#ffe27a'); } }
    } else if (h.k === 'swing') {
      if (warn) for (let x = -430; x < 430; x += 45) R(ctx, x + (blink ? 12 : 0), h.y - 3, 21, 9, '#e8445c');
      else if (h.t < h.life) { const x = F.sweepX(h); for (let k = 0; k < 24; k++) R(ctx, x * (k / 24), -270 + (h.y + 240) * (k / 24), 6, 9, '#8a8698'); stamp(ctx, part('hook', 34, 40, p => { p.box(14, 0, 6, 16, IRON); p.blob(17, 24, 15, 13, IRON, 0.02); p.blob(17, 20, 9, 9, [INK, INK, INK, INK], 0); p.box(2, 8, 12, 14, [INK, INK, INK, INK]); p.poly([[2, 24], [10, 22], [3, 10]], IRON); }), OX + x, OY + h.y - 24); }
    } else {
      const art = part(`limbpart${h.limb}`, 18, 18, p => { if (h.limb === 0) { p.blob(9, 9, 7.5, 7.5, WOOD, 0.06); p.dot(5, 7, INK, 3, 3); p.dot(11, 7, INK, 3, 3); p.dot(6, 13, INK, 7, 2); } else if (h.limb === 1) { p.line(3, 3, 14, 14, WOOD, 2, 4); p.blob(3, 4, 3, 3, IRON, 0); p.blob(14, 14, 3, 3, IRON, 0); } else { p.blob(9, 11, 5, 4, WOOD, 0); for (const a of [3, 7, 11]) p.box(a, 1, 3, 9, WOOD); } });
      const shade = warn ? soon : 1, w = snap(78 * (0.35 + 0.65 * shade));
      if (h.t < h.life) { R(ctx, h.x - w / 2, h.y - 9, w, 18, `rgba(235,50,60,${0.2 + 0.4 * shade})`); R(ctx, h.x - w / 2 + 9, h.y - 15, w - 18, 30, `rgba(235,50,60,${0.15 + 0.3 * shade})`); }
      if (warn && h.t > -28) stamp(ctx, art, OX + h.x, OY + h.y - 18 + h.t * 11);
      else if (!warn) { stamp(ctx, art, OX + h.x, OY + h.y - 18); if (h.t < 12) for (let k = 0; k < 8; k++) R(ctx, h.x + Math.cos(k * 0.8) * (20 + h.t * 4), h.y + Math.sin(k * 0.8) * (10 + h.t * 2), 6, 6, '#d29a60'); }
    }
  }
}

// ---- the whole picture ----

/** Everything under the players. */
export function paintFight(g, ws, clock) {
  const f = ws.gf, ctx = g.ctx, cuts = f.cut.filter(Boolean).length;
  ctx.drawImage(room(f.i), 0, 0);
  live(ctx, ws, clock);
  // the puppet hangs at the back, swaying, and its strings run to the three posts
  const [wx, wy] = F.swing(f), px = snap(OX + wx + (f.sting > 0 ? (f.sting % 4 < 2 ? 8 : -8) : 0)), py = snap(OY + wy + (f.daze > 0 ? 24 : 0)); // (it hangs lower while it reels)
  F.ARENAS[f.i].posts.forEach(([x, y], k) => {
    if (f.cut[k]) return;
    const a = OX + x, b = OY + y - 36, hx = px + (k - 1) * 90, hy = py - 24;
    for (let s = 0; s <= 56; s++) { const u = s / 56, sag = Math.sin(u * Math.PI) * 18; ctx.fillStyle = s % 7 === Math.floor(clock / 4) % 7 ? '#fff' : '#d8cca8'; ctx.fillRect(snap(a + (hx - a) * u), snap(b + (hy - b) * u + sag), D, D); }
  });
  const gaze = f.haz.find(h => h.k === 'gaze' && h.t < h.life);
  gatePuppet(ctx, f.i, px, py, clock, D, { angry: cuts > 0, gazing: !!gaze, top: -10 });
  hazards(ctx, ws, clock);
  F.ARENAS[f.i].posts.forEach(([x, y], k) => post(ctx, f.i, k, OX + x, OY + y, f.cut[k], clock));
}

const PULLS = [['#6a4028', '#8a5a34', '#4a2c1c'], ['#8c1a2c', '#b42438', '#560c1a'], ['#2c2a34', '#54505e', '#1c1a22']];
/** Over everything: the way in (shutters, curtains, iron doors), the name, your hearts. */
export function overFight(g, ws, player) {
  const f = ws.gf, ctx = g.ctx, cols = PULLS[f.i];
  const open = Math.max(0, Math.min(1, (f.t + F.INTRO - 50) / 70)), side = snap((W / 2) * (1 - open));
  if (side > 0) for (const [x0, dir] of [[0, 1], [W, -1]]) {
    for (let x = 0; x < side; x += 12) {
      const a = dir > 0 ? x : x0 - x - 12, k = x / 12;
      ctx.fillStyle = cols[[0, 0, 1, 0, 2][k % 5]]; ctx.fillRect(a, 0, 12, H);
      if (f.i === 0 && k % 5 === 4) for (let y = 30; y < H; y += 120) { ctx.fillStyle = '#8a8698'; ctx.fillRect(a, y, 12, 12); }
      if (f.i === 2) for (let y = 24; y < H; y += 90) { ctx.fillStyle = '#8a8698'; ctx.fillRect(a + 3, y, 6, 6); }
    }
    ctx.fillStyle = '#e0ac34'; ctx.fillRect(dir > 0 ? side - 6 : W - side, 0, 6, H);
  }
  const wide = textWidth(F.NAMES[f.i], 3) + 36;
  ctx.fillStyle = '#4a2c08'; ctx.fillRect(W / 2 - wide / 2, 6, wide, 36); ctx.fillStyle = '#e0ac34'; ctx.fillRect(W / 2 - wide / 2 + 3, 9, wide - 6, 30); ctx.fillStyle = '#1a0c14'; ctx.fillRect(W / 2 - wide / 2 + 6, 12, wide - 12, 24);
  words(g, F.NAMES[f.i], 14, 3, rgb(255, 232, 176));
  if (f.t < -40) words(g, ['IT SLAMS YOU INSIDE!', 'IT DRAWS YOU IN!', 'IT HAULS YOU UP!'][f.i], H / 2 - 20, 5, rgb(255, 232, 176));
  else if (f.t < 300) words(g, ['CUT ITS STRINGS AT THE THREE WINCHES. HOLD E', 'CUT ITS STRINGS AT THE THREE MIRRORS. HIDE FROM ITS EYES', 'CUT ITS STRINGS AT THE THREE ANVILS. HOLD E'][f.i], H - 20, 2, rgb(255, 232, 176));
  for (let k = 0; k < (player.vg?.most ?? F.HEARTS); k++) {
    const x = 18 + k * 39, y = 12, full = k < (player.vg?.hp ?? 0);
    const R2 = (a, b, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x + a, y + b, w, h); };
    for (const [a, b, w, h] of [[3, 0, 12, 6], [18, 0, 12, 6], [0, 3, 33, 12], [3, 15, 27, 6], [9, 21, 15, 3], [12, 24, 9, 3]]) R2(a, b, w, h, INK);
    for (const [a, b, w, h] of [[6, 3, 6, 3], [21, 3, 6, 3], [3, 6, 27, 9], [6, 15, 21, 3], [12, 18, 9, 3], [15, 21, 3, 3]]) R2(a, b, w, h, full ? '#e8445c' : '#3c2a30');
    if (full) R2(6, 6, 6, 3, '#ff9aa0');
  }
  if (f.hold) { const [x, y] = F.ARENAS[f.i].posts[f.hold.k]; holdBar(g, OX + x, OY + y - 118, f.hold.t / F.CUT_TICKS); }
}
