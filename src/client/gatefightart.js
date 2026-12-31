// The rooms behind four gates of the town, each drawn in dots of 3: the joinery, the gallery, the forge loft, the costume store; in
// each the bar that the gate's last strings hang from. Drawing only.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as F from '../sim/gatefight.js';
import { rgb } from './g.js';
import { textWidth } from './pixeltext.js';
import { holdBar } from './planetdraw.js';
import { part, stamp, ramp, WOOD, DARKWOOD, IRON, GOLD, BONE, RED, PURPLE, TEAL } from './pix.js';
import * as Dot from './dots.js';
import { cut } from './puppetlord.js';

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
  [joinery, gallery, loft, store][i](ctx);
  return (rooms[i] = c);
}

/** The joinery: a moonlit workshop of tools and unfinished heads, over a floor of trapdoors. */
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

/** The gallery: black and jade marble, every face it ever took on the wall, pillars to hide behind. */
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
  // crimson drapes either side of the bar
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

/** The loft: iron walkways hung over the furnaces of Cinder Market. */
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

/** The costumes on the rails, 6 pixels a dot: six great plain shapes, each hung by its shoulders from a wooden bar. */
const COSTUME = [
  m => { // the ringmaster's coat: tails, one row of gold
    for (const s of [-1, 1]) cut([[m + s * 6, 3], [m + s * 9, 5], [m + s * 9, 15], [m + s * 6, 15]], '#8c2c40', 0); cut([[m - 6, 2], [m + 6, 2], [m + 6, 13], [m + 7, 21], [m + 2, 21], [m, 15], [m - 2, 21], [m - 7, 21], [m - 6, 13]], '#b03a48', 2);
    Dot.rect(m - 1, 2, 2, 12, '#6c2038'); Dot.rect(m - 4, 5, 2, 2, '#e0ac34'); Dot.rect(m - 4, 9, 2, 2, '#e0ac34');
  },
  m => { cut([[m - 4, 2], [m + 4, 2], [m + 3, 8], [m + 9, 21], [m - 9, 21], [m - 3, 8]], '#3a7c80', 3); Dot.rect(m - 3, 7, 6, 2, '#e8d0a0'); }, // a ball gown
  m => { cut([[m - 5, 3], [m + 5, 3], [m + 9, 20], [m - 9, 20]], '#c08a3c', 3); cut([[m - 6, 2], [m + 6, 2], [m + 7, 7], [m, 9], [m - 7, 7]], '#ecd8b0', 2); }, // a cloak with a great collar
  m => { cut([[m - 5, 2], [m + 5, 2], [m + 9, 9], [m + 6, 11], [m + 7, 21], [m + 1, 21], [m, 16], [m - 1, 21], [m - 7, 21], [m - 6, 11], [m - 9, 9]], '#e4cfa4', 2); for (const y of [5, 10]) Dot.rect(m - 1, y, 3, 3, '#b03a48'); }, // a clown's suit, two pompoms
  m => { cut([[m - 6, 2], [m + 6, 2], [m + 9, 19], [m - 9, 19]], '#7c4a80', 3); cut([[m - 9, 18], [m + 9, 18], [m + 9, 22], [m - 9, 22]], '#ecd8b0', 2); Dot.rect(m - 1, 3, 2, 15, '#e0ac34'); }, // a king's robe
  m => { for (const s of [-1, 1]) cut([[m + s * 6, 3], [m + s * 9, 5], [m + s * 9, 14], [m + s * 6, 14]], '#345c78', 0); cut([[m - 6, 2], [m + 6, 2], [m + 7, 18], [m - 7, 18]], '#467894', 2); for (let k = 0; k < 11; k++) Dot.rect(m - 5 + k, 4 + k, 2, 2, '#ecd8b0'); }, // a tin soldier's coat, one belt across
];
const costume = k => Dot.picture(`storecostume ${k}`, 22, 25, () => { const was = Dot.rough(0); COSTUME[k](11); Dot.rect(10, 0, 2, 2, '#5c3428'); Dot.rough(was); });

/** The costume store: six great costumes on two rails, the store's own curtain between them, a plain floor and one plain rug. */
function store(ctx) {
  R(ctx, -480, -270, 960, 540, '#4a2e3c'); R(ctx, -480, -270, 960, 30, '#34202e');
  [0, 1, 2, 3, 4, 5].forEach(k => { const c = costume(k); ctx.imageSmoothingEnabled = false; ctx.drawImage(c, OX + [-462, -342, -222, 90, 210, 330][k], OY - 228, c.width * 6, c.height * 6); });
  for (const x of [-456, 96]) { R(ctx, x, -234, 360, 12, '#b07a48'); R(ctx, x, -222, 360, 6, '#6c4230'); for (const e of [x - 6, x + 354]) R(ctx, e, -240, 12, 30, '#e0ac34'); }
  R(ctx, -78, -270, 156, 192, '#5e2438'); for (const x of [-54, -6, 42]) R(ctx, x, -270, 18, 192, '#7a3046'); R(ctx, -78, -90, 156, 12, '#e0ac34'); // the curtain
  R(ctx, -480, -84, 960, 12, '#2c1a26');
  for (let y = -72, r = 0; y < 240; y += 78, r++) { R(ctx, -480, y, 960, 78, r % 2 ? '#946548' : '#8c5e42'); R(ctx, -480, y + 72, 960, 6, '#744a38'); }
  R(ctx, -222, 72, 444, 156, '#5c2c44'); R(ctx, -234, 84, 468, 132, '#5c2c44'); R(ctx, -204, 96, 408, 108, '#7a3e56');
  for (const s of [-1, 1]) R(ctx, s * 462 - 18, -72, 36, 342, '#2c1a26'); R(ctx, -480, 246, 960, 24, '#22141e');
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
  if (f.i === 0 || f.i === 3) for (let k = 0; k < (f.i ? 14 : 40); k++) R(ctx, -400 + hs(k, 3) * 800 + Math.sin(clock / 50 + k) * 12, -250 + ((hs(k, 4) * 500 + clock * (0.25 + hs(k, 5) * 0.3)) % 500), 3, 3, 'rgba(236,200,144,0.55)');
  else if (f.i === 1) for (const x of [-390, -186, 186, 390]) { // candles
    const tall = 9 + 3 * ((Math.floor(clock / 5) + x) % 3 & 3);
    R(ctx, x - 9, -105, 18, 6, '#e0ac34'); R(ctx, x - 3, -135, 6, 30, '#e8dcc6'); R(ctx, x - 3, -135 - tall, 6, tall, '#ffb030'); R(ctx, x, -135 - tall + 3, 3, tall - 3, '#fff0a0');
    R(ctx, x - 24, -159, 48, 45, 'rgba(255,190,80,0.09)'); R(ctx, x - 39, -171, 78, 69, 'rgba(255,190,80,0.05)');
  } else {
    for (let k = 0; k < 54; k++) { const up = (hs(k, 9) * 540 + clock * (0.8 + hs(k, 8))) % 540; R(ctx, -470 + hs(k, 7) * 940 + Math.sin(clock / 18 + k) * 9, 270 - up, up > 300 ? 3 : 6, up > 300 ? 3 : 6, k % 3 ? '#ff8a20' : '#ffd86a'); }
    for (let k = 0; k < 7; k++) { const tall = 24 + 12 * ((Math.floor(clock / 6) + k) % 3); R(ctx, -96 + k * 30, -96 - tall, 18, tall, '#e05a14'); R(ctx, -93 + k * 30, -96 - tall * 0.6, 12, tall * 0.6, '#ffb030'); }
  }
}

/** A winch: an oak drum on its side in an iron cradle, wound fat with string; cut, the drum is bare and the string lies in loops. */
const winch = cut => Dot.picture(`gatewinch ${cut ? 1 : 0}`, 40, 32, () => {
  const { quad, poly, bar, rect, line, dot, tone, lump } = Dot, S = { rag: 0 }, OAK = '#8e5c3c', IR = '#6a6678', ROPE = '#d8bc88', b = 28;
  for (let y = b - 1; y < b + 3; y++) for (let x = 3 + (y - b + 1); x < 37 - (y - b + 1); x++) if (y < b + 1 || (x + y) % 2) dot(x, y, '#1c1016'); // its shadow
  quad(3, b - 5, 33, 5, '#5c3a30', (x, y, c) => (x % 11 === 4 ? tone(c, -0.3) : c), S); // the sledge it is bolted to
  for (const x of [6, 14, 24, 32]) rect(x, b - 3, 2, 2, '#a8a4b4');
  poly([[4, b - 4], [7, b - 20], [11, b - 20], [13, b - 4]], IR, (x, y, c) => (y % 8 === 3 ? tone(c, -0.22) : c), S); poly([[26, b - 4], [28, b - 19], [32, b - 19], [35, b - 4]], IR, (x, y, c) => (y % 8 === 3 ? tone(c, -0.22) : c), S);
  if (cut) { // the same winch with nothing on it: a thin bare spindle
    rect(11, b - 20, 17, 14, '#1c1016'); quad(11, b - 16, 17, 6, OAK, null, S);
  } else { // wound fat, a turn on a turn, uneven
    lump(19.5, b - 13.5, 10, 7.6, ROPE, (x, y, c) => { const t = (x * 2 + (y >> 2) + 40) % 5; return t === 0 ? tone(c, -0.42) : t === 1 ? tone(c, 0.2) : y > b - 11 ? tone(c, -0.16) : c; }, { ph: 1, k: 0.05, rag: 0 });
    line(13, b - 20, 12, b - 24, ROPE, 2);
  }
  for (const x of [9, 28]) { poly([[x - 1, b - 22], [x + 3, b - 23], [x + 4, b - 6], [x, b - 5]], tone(OAK, -0.12), (px, y, c) => (y % 4 === 0 ? tone(c, -0.24) : c), S); rect(x, b - 15, 3, 3, '#e0a838'); } // the flanges
  if (cut) { quad(10, b - 4, 19, 6, ROPE, (x, y, c) => (y === b - 1 ? tone(c, -0.42) : c), S); quad(13, b - 8, 12, 4, ROPE, null, S); rect(29, b + 1, 7, 1, ROPE); line(32, b - 14, 37, b - 6, IR, 2); rect(35, b - 6, 4, 3, OAK); } // all its rope in one heap, the crank hanging
 else { line(32, b - 14, 37, b - 21, IR, 2); rect(35, b - 24, 4, 4, OAK); rect(35, b - 24, 4, 1, tone(OAK, 0.3)); }
});
/** A dressmaker's dummy, the strings pinned to its coat; cut, the coat has slid down round its foot. */
const dummy = cut => Dot.picture(`gatedummy ${cut ? 1 : 0}`, 26, 38, () => {
  const { quad, poly, rect, tone } = Dot, S = { rag: 0, light: 0 }, OAK = '#8e5c3c', LINEN = '#dcc49c', COAT = '#a03044', b = 35, m = 13;
  rect(3, b, 20, 2, '#1c1016'); quad(m - 1, b - 14, 3, 12, OAK, null, S); quad(m - 6, b - 4, 13, 4, OAK, null, S); quad(m - 2, b - 34, 5, 5, OAK, null, S); // the stand, and a knob for a head
  poly([[m - 7, b - 28], [m + 8, b - 28], [m + 5, b - 20], [m + 7, b - 11], [m - 6, b - 11], [m - 4, b - 20]], LINEN, null, S);
  if (cut) { poly([[m - 11, b], [m - 8, b - 6], [m + 3, b - 8], [m + 10, b - 5], [m + 12, b]], COAT, null, S); rect(m - 8, b - 2, 17, 2, '#e0ac34'); }
  else { poly([[m - 10, b - 28], [m + 11, b - 28], [m + 11, b - 18], [m + 8, b - 18], [m + 10, b - 5], [m - 9, b - 5], [m - 7, b - 18], [m - 10, b - 18]], COAT, null, S); rect(m, b - 27, 1, 21, tone(COAT, -0.5)); rect(m - 8, b - 7, 18, 2, '#e0ac34'); rect(m - 3, b - 24, 2, 2, '#e0ac34'); rect(m - 3, b - 18, 2, 2, '#e0ac34'); }
});
/** The things the strings are tied to: a winch, a candelabrum's mirror, an anvil, a dummy. */
function post(ctx, i, k, x, y, cut, clock) {
  if (i === 0) { const c = winch(cut); ctx.imageSmoothingEnabled = false; ctx.drawImage(c, snap(x) - 60, snap(y) - 81, c.width * D, c.height * D); }
  if (i === 3) { const c = dummy(cut); ctx.imageSmoothingEnabled = false; ctx.drawImage(c, snap(x) - 39, snap(y) - 105, c.width * D, c.height * D); }
  const art = i === 0 || i === 3 ? null
    : i === 1 ? part(`mirror${cut}`, 22, 34, p => { p.box(4, 30, 14, 4, IRON); p.box(9, 24, 4, 7, GOLD); p.blob(11, 13, 10, 13, GOLD, 0.06); p.blob(11, 13, 7, 10, cut ? IRON : ramp('#10242c', '#3c7488', '#6cb0c4', '#d0f4ff'), 0); if (cut) { p.line(5, 6, 14, 18, IRON, 0); p.line(14, 8, 8, 20, IRON, 0); } else p.line(7, 9, 11, 5, BONE, 3, 2); p.blob(11, 1.5, 2, 1.6, RED, 0); })
      : part(`anvil${cut}`, 30, 22, p => { p.poly([[1, 3], [29, 3], [22, 10], [20, 10], [20, 14], [25, 21], [5, 21], [10, 14], [10, 10], [6, 9]], IRON); if (!cut) { p.box(8, 3, 14, 3, ramp('#6a1400', '#c23c18', '#ff7a20', '#ffe27a')); } });
  if (art) stamp(ctx, art, x, y - (i === 1 ? 33 : 24));
  if (!cut) { const hop = (Math.floor(clock / 14) % 2) * 3, top = y - (i === 2 ? 84 : i === 3 ? 135 : 108) - hop; ctx.fillStyle = INK; ctx.fillRect(x - 12, top, 24, 24); ctx.fillStyle = '#ffe288'; ctx.fillRect(x - 9, top + 3, 18, 18); ctx.fillStyle = INK; for (const [a, b, w, h] of [[-3, 6, 3, 12], [-3, 6, 9, 3], [-3, 11, 6, 3], [-3, 15, 9, 3]]) ctx.fillRect(x + a, top + b, w, h); }
}

// ---- the whole picture ----

/** The gate's own bar, up under the roof: crossed beams of oak and horn that every last string of it hangs from. It is the
 * size of a cart. When the last string goes it comes down. */
const gateBar = () => Dot.picture('gatebar', 112, 40, () => {
  const { bar, quad, rect, line, dot, tone, lump } = Dot, S = { rag: 0 }, OAK = '#8a5838', HORN = '#d8c8a8', IR = '#6a6678', grain = (x, y, c) => ((x + (y >> 1) * 7) % 23 < 9 && y % 3 === 0 ? tone(c, -0.24) : c);
  bar([[56, 2, 2], [55, 14, 3.4], [57, 27, 3], [54, 37, 1.6]], tone(OAK, -0.2), grain, S);
  bar([[3, 22, 1.4], [14, 17, 2.8], [34, 16, 3.6], [56, 13, 4.4], [78, 17, 3.6], [98, 19, 2.8], [109, 26, 1.4]], OAK, grain, S);
  for (const [x, y, s] of [[3, 22, -1], [109, 26, 1]]) bar([[x, y, 1.8], [x + s, y + 6, 1.4], [x - s * 2, y + 11, 0.7]], HORN, null, S);
  for (const [x, y] of [[20, 13], [38, 12], [73, 13], [91, 14]]) { rect(x, y, 4, 9, IR); rect(x, y, 4, 1, tone(IR, 0.4)); rect(x + 1, y + 9, 2, 2, tone(IR, -0.5)); }
  lump(56, 14, 7, 7, IR, (x, y, c) => ((x + y) % 7 === 0 ? tone(c, -0.24) : c), { ph: 2, k: 0.04, rag: 0 }); quad(53, 11, 5, 5, '#e0a838', null, S);
  for (const x of [28, 48, 64, 84]) line(x, 20, x + (x % 3) - 1, 27, '#d8bc88');
});
const threadTo = (ctx, a, b, c, d, sag, clock) => { const n = Math.ceil(Math.hypot(c - a, d - b) / D); for (const under of [1, 0]) for (let s = 0; s <= n; s++) { const u = s / n, x = snap(a + (c - a) * u), y = snap(b + (d - b) * u + Math.sin(u * Math.PI) * sag); if (under) { ctx.fillStyle = '#4a3028'; ctx.fillRect(x, y + D, D, D); continue; } ctx.fillStyle = (s - Math.floor(clock / 3)) % 34 === 0 ? '#fff6c0' : s % 5 === 0 ? '#b0945c' : '#dcc490'; ctx.fillRect(x, y, D, D); } };

/** Everything under the players. */
export function paintFight(g, ws, clock) {
  const f = ws.gf, ctx = g.ctx, posts = F.ARENAS[f.i].posts, fell = f.fell ?? 0, cuts = f.cut.filter(Boolean).length;
  ctx.fillStyle = '#0c060c'; ctx.fillRect(0, 0, W, H); ctx.drawImage(room(f.i), 0, 0); // (the room is not as high as the screen)
  live(ctx, ws, clock);
  const jolt = f.at !== undefined && f.t - f.at < 16 ? Math.round(Math.sin((f.t - f.at) * 1.4) * (16 - f.t + f.at) / 3) * D : 0;
  const drop = fell > 14 ? Math.min(1, ((fell - 14) / 22) ** 2) : 0, bx = OX + jolt + snap(Math.sin(clock / 60) * 4), by = snap(120 + cuts * 9 + drop * (OY - 24 - 146));
  if (fell && drop < 1) { ctx.fillStyle = 'rgba(12,4,10,0.45)'; ctx.fillRect(snap(OX - 150 * drop), OY - 12, snap(300 * drop), 18); }
  if (drop < 1) for (const [dx, k] of [[-150, 0], [-60, 1], [66, 2], [147, 3]]) threadTo(ctx, bx + dx, by - 12, bx + dx + (k - 1.5) * 24, -40, 0, clock); // it hangs from the dark
  posts.forEach(([x, y], k) => { // a string to each thing it is tied to; a cut one runs up and away
    const a = OX + x, b = OY + y - (f.i === 1 ? 60 : 63), hx = bx + (k - 1) * 135, hy = by + 24;
    if (!f.cut[k]) threadTo(ctx, a, b, hx, hy, 15, clock);
    else { const left = f.last === k && f.t - f.at < 24 ? 1 - (f.t - f.at) / 24 : 0; if (left > 0) threadTo(ctx, hx + (a - hx) * left, hy + (b - hy) * left, hx, hy, 45, clock); else if (drop < 1) threadTo(ctx, hx + Math.sin(clock / 14 + k) * 9, hy + 48, hx, hy, 0, clock); }
  });
  const c = gateBar(); ctx.imageSmoothingEnabled = false; ctx.drawImage(c, snap(bx - c.width * D / 2), snap(by - 54), c.width * D, c.height * D);
  if (drop === 1) { const t = fell - 36; if (t < 40) for (let k = 0; k < 26; k++) { const a = k * 2.4, s = 30 + t * (3 + hs(k, 2) * 4); R(ctx, Math.cos(a) * s * 1.6, -26 + Math.sin(a) * s * 0.35 - t * hs(k, 1), t < 20 ? 9 : 6, t < 20 ? 9 : 6, ['#d8c0a0', '#a88c74', '#e8dcc6'][k % 3]); } }
  posts.forEach(([x, y], k) => post(ctx, f.i, k, OX + x, OY + y, f.cut[k], clock));
}

const PULLS = [['#6a4028', '#8a5a34', '#4a2c1c'], ['#8c1a2c', '#b42438', '#560c1a'], ['#2c2a34', '#54505e', '#1c1a22'], ['#5c3a68', '#743a54', '#3c2448']];
/** Over everything: the way in and out (shutters, curtains, iron doors), and what to do. */
export function overFight(g, ws) {
  const f = ws.gf, ctx = g.ctx, cols = PULLS[f.i], out = Math.max(0, ((f.fell ?? 0) - F.FALLING + 30) / 30);
  const open = Math.max(0, Math.min(1, (f.t + F.INTRO - 20) / 50)) * (1 - out), side = snap((W / 2) * (1 - open));
  if (side > 0) for (const [x0, dir] of [[0, 1], [W, -1]]) {
    for (let x = 0; x < side; x += 12) {
      const a = dir > 0 ? x : x0 - x - 12, k = x / 12;
      ctx.fillStyle = cols[[0, 0, 1, 0, 2][k % 5]]; ctx.fillRect(a, 0, 12, H);
      if (f.i === 0 && k % 5 === 4) for (let y = 30; y < H; y += 120) { ctx.fillStyle = '#8a8698'; ctx.fillRect(a, y, 12, 12); }
      if (f.i === 2) for (let y = 24; y < H; y += 90) { ctx.fillStyle = '#8a8698'; ctx.fillRect(a + 3, y, 6, 6); }
    }
    ctx.fillStyle = '#e0ac34'; ctx.fillRect(dir > 0 ? side - 6 : W - side, 0, 6, H);
  }
  if (f.t >= 0 && !f.fell) words(g, ['CUT ITS STRINGS AT THE THREE WINCHES. HOLD E', 'CUT ITS STRINGS AT THE THREE MIRRORS. HOLD E', 'CUT ITS STRINGS AT THE THREE ANVILS. HOLD E', 'CUT ITS STRINGS AT THE THREE DUMMIES. HOLD E'][f.i], H - 20, 2, rgb(255, 232, 176));
  if (f.hold) { const [x, y] = F.ARENAS[f.i].posts[f.hold.k]; holdBar(g, OX + x, OY + y - 118, f.hold.t / F.CUT_TICKS); }
}