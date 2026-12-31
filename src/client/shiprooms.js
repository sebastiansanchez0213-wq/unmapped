// The hauler from the inside, and its shell, in 4 px dots: every room is one picture, painted once and kept, with the
// few things that move laid over it. The same white, orange and blue as the ship that stands on the ground (parkedship.js).
// Pictures only.

import { picture, quad, poly, rect, dot, line, tone, hash, noise, under, D as DOT } from './dots.js';
import * as D from '../sim/deck.js';

const WHITE = '#c4c0d0', GREY = '#85829a', DARK = '#241d30', EDGE = '#16101e', ORANGE = '#d8662e', BLUE = '#4a9cc4', GOLD = '#e8bc5c', WOOD = '#8a5c42', CREAM = '#d8c8ae';
const PINK = '#c8688c', GREEN = '#6c9c5c', RED = '#c84c48';
const { floor, max, min, abs, round, sin } = Math;

const ribs = (x, y, c) => (x % 5 === 0 ? tone(c, -0.26) : x % 5 === 1 ? tone(c, 0.1) : c);
const slats = (x, y, c) => (y % 4 === 0 ? tone(c, -0.26) : c);

// ---- floors: big quiet plates, boards, tiles or rubber
const FLOOR = {
  plate: (x, y, c) => { const r = floor(y / 19), k = x + (r % 2) * 13 + r * 5, h = hash(floor(k / 27), r, 41); if (y % 19 === 0 || k % 27 === 0) return tone(c, -0.16); return h < 0.2 ? tone(c, 0.05) : h > 0.86 ? tone(c, -0.07) : c; },
  board: (x, y, c) => { const r = floor(y / 7), k = x + r * 17; return y % 7 === 6 || k % 41 === 0 ? tone(c, -0.2) : hash(floor(k / 41), r, 42) < 0.3 ? tone(c, -0.07) : c; },
  tile: (x, y, c) => (x % 12 === 0 || y % 10 === 0 ? tone(c, -0.15) : hash(floor(x / 12), floor(y / 10), 43) < 0.14 ? tone(c, 0.07) : c),
  grate: (x, y, c) => (x % 24 === 0 || y % 16 === 0 ? tone(c, 0.08) : y % 4 === 1 && x % 24 > 3 && x % 24 < 21 ? tone(c, -0.13) : c),
};
const worn = (x, y, c) => (noise(x, y, 17, 5) > 0.77 ? tone(c, -0.06) : c);

// what each room is made of: its floor, the colour of its stripe and light, where its sign hangs (dots from the left)
const LOOK = {
  passage: { c: '#38374c', f: 'plate', a: ORANGE },
  0: { c: '#37415a', f: 'plate', a: '#8cc4dc', sign: 24, wall: 24 }, 1: { c: '#333c56', f: 'plate', a: '#8ab8e0', sign: 22, wall: 24 },
  2: { c: '#47394e', f: 'plate', a: '#d890a8', sign: 88 }, 3: { c: '#304a4e', f: 'tile', a: '#7cc8b8', sign: 88 },
  4: { c: '#4e605c', f: 'tile', a: '#dcd8c8', sign: 28 }, 5: { c: '#443632', f: 'grate', a: '#e88848', sign: 28 },
  6: { c: '#2f445c', f: 'plate', a: '#68a8dc', sign: 88 }, 7: { c: '#4c402f', f: 'grate', a: '#e0a850', sign: 28 },
  8: { c: '#46402e', f: 'board', a: '#90b878', sign: 100 }, 9: { c: '#47424a', f: 'plate', a: '#a4b4cc', sign: 80 },
  10: { c: '#5a4040', f: 'board', a: '#a08cc0', sign: 90 }, 11: { c: '#5a4838', f: 'tile', a: '#e09060', sign: 30 },
  12: { c: '#35505a', f: 'tile', a: '#78c8a8', sign: 30 }, 13: { c: '#504232', f: 'board', a: '#d8b870', sign: 88 },
  14: { c: '#3c424c', f: 'grate', a: '#80c0d8', sign: 30 },
};
export const lightOf = k => LOOK[k].a;
/** Where room r's name hangs, clear of a doorway in its back wall. */
export const signOf = (k, deck, r) => {
  const at = LOOK[k].sign * DOT, way = deck.doors.find(d => d.w > d.h && abs(d.y + d.h / 2 - r.y + 20) < 4 && d.x > r.x - 80 && d.x + d.w < r.x + r.w + 80);
  if (!way) return at; const mid = way.x + way.w / 2 - r.x;
  return abs(mid - at) > 180 ? at : mid < r.w / 2 ? r.w - 104 : 104;
};

// ---- furniture (x, y: the middle of its foot)

/** A console: a sloped desk with keys, and the dark glass the moving part is drawn into. */
function desk(x, y, a, w = 24) {
  under(x - w / 2, w, y); quad(x - w / 2, y - 7, w, 7, GREY, ribs); quad(x - w / 2 - 1, y - 11, w + 2, 5, WHITE);
  for (let i = 0; i < w - 5; i += 3) rect(x - w / 2 + 3 + i, y - 9, 2, 1, hash(i, w, 44) < 0.35 ? a : tone(GREY, -0.3));
  quad(x - w / 2 + 2, y - 22, w - 4, 11, DARK); rect(x - w / 2 + 4, y - 20, w - 8, 7, '#0e1420'); rect(x - w / 2, y - 3, w, 1, a);
}
function crate(x, y, w, h, c = WOOD) { under(x, w, y + h); quad(x, y, w, h, c, slats); rect(x, y + 4, w, 1, tone(c, 0.25)); rect(x + 2, y, 2, h, tone(c, -0.3)); rect(x + w - 4, y, 2, h, tone(c, -0.3)); }
function drum(x, y, c) { under(x, 14, y + 20); quad(x, y, 14, 20, c, (i, j, q) => (j - y === 6 || j - y === 14 ? tone(q, 0.25) : q)); rect(x + 1, y, 13, 4, tone(c, 0.2)); rect(x + 4, y + 1, 5, 2, tone(c, -0.35)); }
function tank(x, y, w, h) { under(x, w, y + h); quad(x, y, w, h, GREY, ribs); rect(x + 3, y + 4, w - 5, h - 8, '#141c28'); rect(x, y + 2, w, 1, WHITE); }
function bed(x, y, c) { under(x, 30, y + 17); quad(x, y, 30, 17, WOOD); quad(x + 1, y + 1, 28, 13, c, (i, j, q) => (i % 9 === 0 ? tone(q, -0.12) : q)); quad(x + 2, y + 2, 7, 10, CREAM); rect(x + 10, y + 1, 2, 13, tone(c, 0.3)); }
function mat(x, y, w, h, c) { rect(x, y, w, h, tone(c, -0.12)); rect(x + 2, y + 2, w - 4, h - 4, c); for (let i = 1; i < h; i += 2) { rect(x - 1, y + i, 1, 1, tone(c, 0.12)); rect(x + w, y + i, 1, 1, tone(c, 0.12)); } }
const pipe = (pts, c) => { for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], x = min(a[0], b[0]), y = min(a[1], b[1]), w = abs(a[0] - b[0]) + 3, h = abs(a[1] - b[1]) + 3; rect(x - 1, y - 1, w + 2, h + 2, EDGE); rect(x, y, w, h, c); rect(x, y, w === 3 ? 1 : w, w === 3 ? h : 1, tone(c, 0.25)); } };

const FURNISH = {
  0(w, h) { // the bridge: the captain's table on its rug, two empty places at the glass
    mat(38, 72, 64, 38, '#4a4264'); for (const x of [18, 100]) { under(x, 24, 40); quad(x, 31, 24, 9, GREY, ribs); quad(x - 1, 27, 26, 5, WHITE); for (let i = 3; i < 22; i += 4) rect(x + i, 29, 2, 1, i % 3 ? GOLD : BLUE); }
    desk(70, 68, '#8cc4dc', 34); quad(12, 100, 12, 14, WOOD, slats); rect(13, 104, 10, 1, GOLD);
  },
  1(w) { // the cockpit: the long board under the glass
    under(54, 54, 40); quad(54, 32, 54, 8, GREY, ribs); quad(53, 27, 56, 6, WHITE); for (let i = 3; i < 50; i += 4) rect(54 + i, 29 + (i % 3 ? 0 : 1), 2, 1, [GOLD, BLUE, RED, tone(GREY, -0.3)][floor(hash(i, 3, 45) * 4)]);
    desk(35, 40, '#8ab8e0', 26); mat(62, 62, 32, 20, '#4a4264');
  },
  2() { // shields: a humming coil, and the plates kept for the hull
    desk(80, 35, '#d890a8'); under(52, 16, 74); quad(50, 66, 20, 8, GREY, ribs); quad(54, 40, 12, 27, DARK); for (let i = 0; i < 6; i++) rect(52, 42 + i * 4, 16, 2, i % 2 ? PINK : tone(PINK, 0.25)); quad(51, 36, 18, 5, WHITE);
    under(20, 22, 72); for (let i = 0; i < 4; i++) quad(20 + (i % 2) * 2, 64 - i * 3, 20, 5, i === 2 ? ORANGE : WHITE); line(44, 71, 48, 56, WOOD, 2);
  },
  3() { // life support: water and air
    desk(75, 35, '#7cc8b8'); tank(8, 24, 15, 34); tank(26, 24, 15, 34); pipe([[15, 60], [15, 72], [52, 72]], '#5c8c94'); quad(52, 58, 16, 18, GREY, slats); rect(55, 62, 10, 9, DARK); quad(94, 44, 12, 22, WHITE, slats);
  },
  4() { // the medbay
    desk(27, 35, '#dcd8c8'); bed(70, 26, '#7ca4ac'); quad(97, 38, 8, 12, WHITE); rect(100, 41, 2, 6, RED); rect(98, 43, 6, 2, RED); bed(12, 58, '#7ca4ac'); rect(45, 50, 1, 24, GREY); rect(9, 50, 37, 1, GREY);
  },
  5() { // the reactor: a caged core as big as a van
    desk(37, 35, '#e88848'); pipe([[80, 16], [80, 50]], '#a06848'); pipe([[104, 74], [140, 74], [140, 18]], '#a06848'); pipe([[24, 74], [56, 74]], '#a06848'); quad(12, 64, 14, 22, GREY, slats);
    under(52, 56, 106); poly([[58, 48], [102, 48], [110, 56], [110, 96], [102, 104], [58, 104], [50, 96], [50, 56]], GREY, ribs); poly([[62, 53], [98, 53], [105, 60], [105, 92], [98, 99], [62, 99], [55, 92], [55, 60]], DARK); rect(50, 74, 6, 4, ORANGE); rect(104, 74, 6, 4, ORANGE);
    for (let i = 0; i < 4; i++) { quad(100 + i * 9, 18, 5, 18, DARK); rect(102 + i * 9, 21, 2, 12, tone(ORANGE, i === 2 ? -0.4 : 0)); }
  },
  6() { // coolant: the great tank and its pump
    desk(82, 35, '#68a8dc'); tank(12, 28, 26, 48); pipe([[38, 60], [54, 60], [54, 82], [100, 82], [100, 18]], '#4c7ca4'); quad(47, 52, 18, 16, GREY, ribs); quad(49, 54, 14, 12, DARK);
  },
  7() { // fuel
    desk(37, 35, '#e0a850'); drum(92, 40, '#b07838'); drum(110, 44, '#b07838'); drum(98, 62, '#a05c34'); drum(116, 66, '#b07838'); pipe([[70, 16], [70, 84], [94, 84]], '#8a7048'); quad(66, 56, 11, 9, GREY); rect(69, 58, 5, 5, GOLD);
  },
  8() { // the greenhouse: four planters under warm lamps
    desk(107, 35, '#90b878'); for (const [x, y] of [[20, 54], [47, 59], [75, 54], [102, 59]]) { under(x - 11, 22, y + 9); quad(x - 11, y - 2, 22, 11, WOOD, slats); rect(x - 9, y - 1, 19, 4, '#33241e'); }
    quad(62, 86, 9, 10, '#7c8c98'); rect(71, 88, 4, 1, '#7c8c98'); quad(112, 84, 16, 14, '#6c5844', slats); rect(114, 85, 12, 3, '#33241e');
  },
  9() { // storage
    desk(75, 35, '#a4b4cc'); under(8, 40, 38); quad(8, 16, 40, 22, WOOD); for (const y of [18, 28]) { rect(10, y, 36, 8, DARK); for (let i = 0; i < 6; i++) if (hash(i, y, 46) < 0.8) quad(11 + i * 6, y + 3, 4, 5, [CREAM, ORANGE, BLUE, GREY][floor(hash(i, y, 47) * 4)]); }
    crate(8, 50, 18, 15); crate(12, 66, 15, 13, '#7c6858'); crate(84, 70, 14, 13);
  },
  10() { // crew quarters
    mat(40, 46, 26, 34, '#74505c'); bed(72, 60, '#6878a8'); bed(8, 44, '#a86064'); quad(104, 58, 8, 12, WOOD); rect(105, 60, 6, 3, GOLD); under(54, 24, 28); quad(54, 5, 24, 23, WOOD); rect(65, 7, 1, 20, EDGE); rect(63, 16, 1, 3, GOLD); rect(67, 16, 1, 3, GOLD); quad(8, 76, 14, 10, WOOD); rect(10, 78, 6, 4, CREAM);
  },
  11() { // the galley: the stove, and one long table
    under(18, 30, 35); quad(18, 25, 30, 10, GREY, ribs); quad(17, 19, 32, 7, WHITE); rect(21, 21, 8, 3, DARK); rect(33, 21, 8, 3, DARK); quad(21, 14, 9, 7, RED); rect(20, 16, 1, 2, EDGE); rect(24, 28, 14, 5, '#3c1c18'); rect(26, 30, 10, 2, ORANGE);
    under(26, 40, 69); quad(26, 54, 40, 9, WOOD); rect(29, 63, 3, 6, tone(WOOD, -0.3)); rect(60, 63, 3, 6, tone(WOOD, -0.3)); quad(34, 56, 6, 3, CREAM); quad(50, 57, 4, 3, BLUE); for (const x of [32, 52]) quad(x, 72, 7, 5, '#7c5444'); quad(90, 46, 9, 26, WOOD, slats);
  },
  12() { // the laboratory
    under(16, 32, 35); quad(16, 26, 32, 9, GREY, ribs); quad(15, 21, 34, 6, WHITE); quad(20, 14, 5, 8, '#78c8a8'); quad(28, 16, 4, 6, PINK); quad(37, 12, 8, 10, DARK); rect(39, 14, 4, 4, '#a8f0d0'); under(18, 44, 68); quad(18, 54, 44, 14, GREY, ribs); quad(17, 50, 46, 6, WHITE); for (let i = 0; i < 3; i++) { quad(22 + i * 13, 38, 8, 14, '#28424c'); rect(24 + i * 13, 44, 5, 6, ['#78c8a8', '#c88ca8', '#d8b870'][i]); }
  },
  13() { // the cargo hold
    under(68, 34, 35); quad(68, 26, 34, 9, WOOD, slats); quad(67, 21, 36, 6, '#a87850'); rect(72, 22, 8, 2, GREY); line(86, 23, 94, 22, ORANGE); quad(76, 6, 18, 9, '#6c4c38'); line(80, 8, 80, 12, WHITE); line(85, 8, 85, 13, WHITE); line(90, 8, 90, 11, WHITE);
    crate(78, 48, 24, 17); crate(68, 66, 17, 14, '#7c6858'); crate(86, 66, 20, 15, '#a07048'); rect(88, 48, 2, 17, ORANGE); crate(8, 58, 14, 13);
  },
  14(w, h, up) { // the airlock: suits, the winch, the hatch
    for (let i = 0; i < 2; i++) { const s = (up ? 40 : 54) + i * 13; quad(s, 4, 11, 15, DARK); quad(s + 3, 8, 5, 9, [WHITE, ORANGE][i]); rect(s + 4, 6, 3, 3, BLUE); }
    under(16, 18, 69); quad(16, 60, 18, 9, GREY, ribs); quad(18, 53, 14, 8, WOOD, ribs); rect(33, 55, 5, 2, ORANGE); rect(37, 51, 2, 6, ORANGE);
    const y = up ? 30 : 52; for (let i = 0; i < 40; i++) for (const j of [0, 27]) if (i % 8 < 5) rect(62 + i, y - 4 + j, 1, 2, GOLD); for (let j = 0; j < 27; j++) for (const i of [0, 38]) if (j % 8 < 5) rect(62 + i, y - 4 + j, 2, 1, GOLD);
    if (up) { quad(68, 0, 29, 16, DARK); quad(70, 2, 25, 13, WHITE, ribs); rect(82, 2, 1, 13, EDGE); rect(70, 11, 25, 2, GOLD); }
    else { quad(68, h - 5, 29, 5, DARK); quad(70, h - 4, 25, 3, WHITE, ribs); rect(82, h - 4, 1, 3, EDGE); }
  },
};
const PASSAGES = [
  w => { crate(40, 38, 13, 11); quad(206, 14, 8, 10, RED); rect(208, 16, 4, 2, WHITE); },
  () => { quad(24, 14, 34, 7, GREEN); for (let i = 0; i < 9; i++) line(26 + i * 4, 20, 25 + i * 4 + (i % 3), 23 + (i * 5) % 6, tone(GREEN, i % 2 ? -0.2 : 0.1)); quad(23, 18, 36, 4, WOOD); quad(130, 36, 22, 7, WOOD, slats); rect(131, 43, 2, 4, DARK); rect(149, 43, 2, 4, DARK); },
  () => { quad(150, 13, 9, 12, WHITE); rect(153, 15, 3, 7, RED); rect(151, 17, 7, 3, RED); },
];

/** The room's own picture: floor, walls, what stands in it. `tops`, `foots`: how far along its upper and lower walls the doorways are. */
function paint(k, w, h, tops, foots, up, which) {
  const o = LOOK[k], face = o.wall ?? 14, fl = FLOOR[o.f], wall = tone(WHITE, -0.3);
  rect(0, 0, w, h, EDGE); rect(1, 1, w - 2, h - 2, WHITE); rect(2, 2, w - 4, h - 4, EDGE);
  for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) dot(x, y, worn(x, y, fl(x, y, o.c)));
  // the back wall: panels, a stripe of the room's colour, its shadow on the floor
  for (let y = 3; y < face; y++) for (let x = 3; x < w - 3; x++) {
    const seam = (x + 9) % 31 === 0, s = y - face; dot(x, y, s >= -2 ? tone(wall, -0.45) : s === -5 ? o.a : s === -4 ? tone(o.a, -0.35) : seam ? tone(wall, -0.25) : (x + 9) % 31 === 1 ? tone(wall, 0.15) : y === 3 ? tone(wall, 0.2) : wall);
  }
  rect(3, face, w - 6, 1, EDGE); for (let x = 3; x < w - 3; x++) { dot(x, face + 1, tone(o.c, -0.4)); dot(x, face + 2, tone(o.c, x % 2 ? -0.4 : -0.15)); }
  rect(3, face + 1, 1, h - face - 4, tone(o.c, -0.3)); rect(w - 4, face + 1, 1, h - face - 4, tone(o.c, -0.3)); rect(3, h - 4, w - 6, 1, tone(o.c, -0.3));
  if (k === 0 || k === 1) { quad(10, 4, w - 20, 15, DARK); rect(12, 6, w - 23, 11, '#070610'); } // the glass (the stars are drawn over it)
  if (k === 'passage') { // the runner, and lamps along the wall
    for (let x = 4; x < w - 4; x++) for (let y = floor(h / 2) + 1; y < floor(h / 2) + 15; y++) if (y - floor(h / 2) < 3 || y - floor(h / 2) > 12 || x % 18 > 1) dot(x, y, tone(o.c, y - floor(h / 2) === 2 || y - floor(h / 2) === 13 ? 0.16 : -0.14));
    for (let x = 18; x < w - 12; x += 43) if (!tops.some(d => abs(d - x) < 28)) { rect(x - 1, 5, 12, 3, EDGE); rect(x, 5, 10, 2, '#f0d8a0'); }
    PASSAGES[which](w, h);
  } else FURNISH[k](w, h, up);
  for (const d of tops) { rect(d - 20, 0, 40, face + 1, tone(o.c, -0.1)); rect(d - 22, 0, 2, face + 1, EDGE); rect(d + 20, 0, 2, face + 1, EDGE); rect(d - 24, 1, 2, face, WHITE); rect(d + 22, 1, 2, face, WHITE); }
  for (const d of foots) rect(d - 20, h - 4, 40, 4, tone(o.c, -0.1));
}

const blit = (ctx, c, x, y) => { ctx.imageSmoothingEnabled = false; ctx.drawImage(c, round(x), round(y), c.width * DOT, c.height * DOT); };

/** Draws walled room n of the deck with its corner at (x, y) on the screen. */
export function room(ctx, deck, n, x, y) {
  const r = deck.walled[n], w = r.w / DOT, h = r.h / DOT, k = n < 3 ? 'passage' : n === 3 ? D.NAV : n < 9 ? n + 6 : n === 9 ? 0 : n - 8;
  const c = picture(`shiproom ${n} ${deck.up}`, w, h, () => {
    const across = deck.doors.filter(d => d.w > d.h && (d.a === n || d.b === n)), low = d => d.y + d.h / 2 > r.y + r.h / 2, along = d => (d.x + d.w / 2 - r.x) / DOT;
    paint(k, w, h, across.filter(d => !low(d)).map(along), across.filter(low).map(along), deck.up, n);
  });
  blit(ctx, c, x, y);
}

// ---- what moves in the rooms (x, y: the room's corner on the screen; all in whole dots)

export function moving(g, state, i, x, y, clock) {
  const a = state.aboard, ctx = g.ctx, X = round(x), Y = round(y), px = (u, v, w, h, c, alpha = 1) => { if (w <= 0 || h <= 0) return; ctx.globalAlpha = alpha; ctx.fillStyle = c; ctx.fillRect(X + round(u) * DOT, Y + round(v) * DOT, round(w) * DOT, round(h) * DOT); ctx.globalAlpha = 1; };
  const slow = floor(clock / 12);
  if (i === D.BRIDGE || i === D.NAV) { // stars going by the glass
    const w = (i === D.BRIDGE ? 140 : 115) - 25;
    for (let k = 0; k < 13; k++) px(13 + ((k * 37 - floor(clock / (10 + k % 3 * 7))) % w + w) % w, 7 + (k * 7) % 9, 1, 1, k % 4 ? '#9c98c0' : '#f4ecd8');
    for (let k = 1; k < 4; k++) px(12 + k * w / 4, 6, 1, 11, DARK);
  }
  if (i === D.REACTOR) {
    const beat = a.reactor === 0 ? 0 : 1 + (floor(clock / (a.reactor === 2 ? 10 : 20)) % 3), hot = a.heat >= 80 ? '#f05838' : a.heat >= 65 ? '#f08c40' : '#58c0c8';
    if (beat) { px(66 - beat, 62 - beat, 28 + beat * 2, 28 + beat * 2, hot, 0.25); px(70 - beat, 66 - beat, 20 + beat * 2, 20 + beat * 2, hot, 0.5); }
    px(72, 68, 16, 16, beat ? hot : '#40384c'); px(76, 72, 8, 8, beat ? '#fff0d0' : '#544a60'); px(79, 54, 2, 44, GREY); px(56, 75, 48, 2, GREY);
  } else if (i === D.COOLANT) {
    const full = round(a.coolant * 40 / 100); px(15, 72 - full, 21, full, '#4890c8'); if (full) px(15, 72 - full, 21, 1, '#a8dcf0');
    const turn = a.pumpOn && a.coolant > 0 ? floor(clock / 6) % 2 : 0; px(55, 55, 2, 10, turn ? '#304c68' : '#80b8dc'); px(51, 59, 10, 2, turn ? '#80b8dc' : '#304c68');
  } else if (i === D.LIFE) {
    [[8, a.water, '#4890c8'], [26, a.filter, '#a8c8a0']].forEach(([u, v, c], k) => { const full = round(v * 26 / 100); px(u + 3, 54 - full, 10, full, c); if (full > 4) px(u + 5 + (slow + k) % 5, 52 - (slow * 2 + k * 7) % (full - 2), 1, 1, '#e8f8f0'); });
    px(57 + (floor(clock / 8) % 4) * 2, 64, 1, 5, '#7cc8b8');
  } else if (i === D.SHIELDS) px(54, 42 + (floor(clock / 9) % 6) * 4, 12, 2, '#ffd8e4');
  else if (i === D.GREEN) [[20, 54], [47, 59], [75, 54], [102, 59]].forEach(([u, v], k) => {
    const n = a.crop[k], tall = 1 + floor(n / 100 * 9), c = ['#6c9c5c', '#7ca858', '#5c9470', '#88a050'][k];
    for (let s = 0; s < 4; s++) { const q = u - 8 + s * 5, t = max(1, tall - (s % 2)); px(q, v + 1 - t, 1, t, tone(c, -0.25)); if (n > 25) { px(q - 1, v + 1 - t, 3, 1, c); px(q - 2, v + 3 - t, 2, 1, c); } if (n >= 100) { px(q - 1, v - t, 3, 3, k % 2 ? '#e0a040' : '#d8584c'); px(q - 1, v - t, 1, 1, '#ffe0a8'); } }
  });
}

const DESK = [[70, 68, 34], [35, 40, 26], [80, 35, 24], [75, 35, 24], [27, 35, 24], [37, 35, 24], [82, 35, 24], [37, 35, 24], [107, 35, 24], [75, 35, 24]]; // as they stand in FURNISH

/** The living glass of a system's console: a few bars, or a line. (x, y): the room's corner on the screen. */
export function glass(g, i, x, y, clock) {
  const [mid, foot, w] = DESK[i], c = LOOK[i].a, wide = w - 8, X = round(x) + (mid - w / 2 + 4) * DOT, Y = round(y) + (foot - 20) * DOT, px = (u, v, a, b, q) => { g.color(q); g.fill(X + u * DOT, Y + v * DOT, a * DOT, b * DOT); };
  if (i === D.MED || i === D.LIFE || i === D.NAV) { const t = floor(clock / 6); for (let u = 0; u < wide; u++) { const p = (u + t) % 14; px(u, p === 5 ? 1 : p === 6 ? 5 : p === 4 ? 4 : 3, 1, 1, u === wide - 1 ? '#fff4d8' : c); } }
  else for (let k = 0; k * 3 < wide - 1; k++) { const n = 1 + (k * 7 + i * 5 + floor(clock / 24)) % 6; px(1 + k * 3, 7 - n, 2, n, k % 3 === 1 ? tone(c, 0.35) : c); }
}
// ---- doors

/** Two leaves that slide into the walls. (x, y) is the doorway's corner on the screen; apart: 0 shut to 1 open. */
export function door(g, d, x, y, apart, open, clock) {
  const px = (u, v, w, h, c) => { g.color(c); g.fill(round(x + u), round(y + v), round(w), round(h)); }, snap = v => round(v / DOT) * DOT;
  if (d.w < d.h) { // between rooms side by side
    px(0, 0, d.w, d.h, '#302e42'); px(0, -12, d.w, 12, EDGE); px(0, -8, d.w, 4, WHITE); px(0, d.h, d.w, 12, EDGE); px(0, d.h + 4, d.w, 4, WHITE);
    for (let v = 8; v < d.h - 4; v += 16) px(d.w / 2 - 2, v, 4, 8, '#3c3a50');
    if (d.arch) return;
    const leaf = snap(d.h / 2 * (1 - apart * 0.92));
    for (const v of [0, d.h - leaf]) { px(28, v, 32, leaf, EDGE); px(32, v, 24, leaf - (v ? 0 : 4), GREY); px(32, v, 4, leaf - (v ? 0 : 4), WHITE); if (leaf > 24) px(40, v ? v + 8 : leaf - 20, 12, 8, ORANGE); }
    px(d.w / 2 - 6, -10, 12, 8, open ? '#8ce08c' : floor(clock / 30) % 2 ? '#e86050' : '#8c3c40');
    return;
  }
  const h = d.h + 12; // through the wall you look at from below
  px(0, 0, d.w, h, '#302e42'); px(-8, 20, 8, h - 20, EDGE); px(d.w, 20, 8, h - 20, EDGE);
  const leaf = snap(d.w / 2 * (1 - apart * 0.92));
  for (const u of [0, d.w - leaf]) {
    px(u, 24, leaf, h - 24, EDGE); if (leaf < 12) continue;
    px(u + 4, 28, leaf - 8, h - 36, GREY); px(u + 4, 28, leaf - 8, 4, WHITE); px(u + 4, 56, leaf - 8, 8, ORANGE);
    if (leaf > 40) { px(u ? u + 12 : leaf - 24, 36, 12, 12, DARK); px(u ? u + 12 : leaf - 24, 36, 12, 4, BLUE); }
  }
  px(d.w / 2 - 12, 14, 24, 8, EDGE); px(d.w / 2 - 8, 14, 16, 4, open ? '#8ce08c' : floor(clock / 30) % 2 ? '#e86050' : '#8c3c40');
}

export function seat(ctx, x, y) {
  const c = picture('shipseat', 26, 28, () => { under(5, 16, 23); quad(10, 18, 6, 5, GREY); quad(5, 4, 16, 16, DARK); quad(6, 2, 14, 12, ORANGE, (i, j, q) => (j === 7 ? tone(q, -0.2) : q)); quad(6, 13, 14, 6, tone(ORANGE, -0.15)); quad(2, 10, 4, 9, GREY); quad(20, 10, 4, 9, GREY); rect(3, 11, 2, 1, GOLD); rect(21, 11, 2, 1, RED); });
  blit(ctx, c, x - 52, y - 56);
}

// ---- the shell

const plates = () => picture('shipshell plates', 40, 40, () => { for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) { const r = floor(y / 10), k = (x + r * 13) % 20, h = hash(floor((x + r * 13) % 40 / 20), r, 51); dot(x, y, y % 10 === 0 || k === 0 ? tone(WHITE, -0.2) : h < 0.22 ? tone(WHITE, -0.08) : h > 0.86 ? tone(WHITE, 0.12) : WHITE); } });
const engine = () => picture('shipshell engine', 34, 26, () => { poly([[2, 1], [14, 5], [14, 21], [2, 25]], '#54506a', (x, y, c) => (x % 4 === 0 ? tone(c, -0.25) : c)); rect(1, 3, 2, 20, DARK); quad(13, 3, 20, 20, GREY, ribs); rect(22, 3, 4, 20, ORANGE); });
const nose = h => picture(`shipshell nose ${h}`, 40, h, () => { poly([[0, 1], [14, 10], [22, 10], [22, h * 0.24], [32, h * 0.24], [32, h * 0.38], [38, h * 0.38], [38, h * 0.62], [32, h * 0.62], [32, h * 0.76], [22, h * 0.76], [22, h - 10], [14, h - 10], [0, h - 1]], WHITE, (x, y, c) => (x > 27 ? ORANGE : x % 11 === 0 || y % 27 === 0 ? tone(c, -0.18) : c)); });
const mast = () => picture('shipshell mast', 40, 34, () => { rect(18, 8, 2, 26, GREY); quad(8, 2, 24, 7, WHITE, slats); rect(12, 14, 14, 2, GREY); rect(19, 0, 1, 3, RED); });
const wing = () => picture('shipshell wing', 90, 30, () => { poly([[2, 28], [24, 3], [56, 3], [88, 28]], ORANGE, (x, y, c) => (y < 8 ? WHITE : (x + y) % 17 === 0 ? tone(c, -0.18) : c)); });

/** The ship round its rooms: engines at the stern, a blunt nose, patched white plating with an orange line. */
export function shell(g, deck, cx, cy, clock, burn, W, H) {
  const ctx = g.ctx, stern = deck.rooms[D.REACTOR], bow = deck.rooms[D.NAV];
  const seen = (x, y, w, h) => x < W && y < H && x + w > 0 && y + h > 0;
  const put = (c, x, y, flip = false) => { const w = c.width * DOT, h = c.height * DOT; if (!seen(x, y, w, h)) return; if (!flip) return blit(ctx, c, x, y); ctx.save(); ctx.translate(round(x), round(y) + h); ctx.scale(1, -1); blit(ctx, c, 0, 0); ctx.restore(); };
  for (const [k, v] of [[0, 40], [1, 226], [2, 412]]) {
    const x = stern.x - cx - 152, y = stern.y - cy + v;
    if (burn > 0 && x > -260) for (let n = 0; n < 9; n++) { const long = (5 + (n * 7 + floor(clock / 4) * 5 + k * 3) % 9) * burn, thin = abs(n - 4); g.color(thin < 2 ? '#fff0c0' : thin < 3 ? '#f8c050' : '#e06830'); g.fill(x + 4 - max(1, round(long - thin * 1.6)) * 4, y + 34 + n * 4, max(1, round(long - thin * 1.6)) * 4, 4); }
    put(engine(), x, y);
  }
  put(nose(110), bow.x + bow.w + 36 - cx, bow.y - cy);
  const cool = deck.rooms[D.COOLANT], fuel = deck.rooms[D.FUEL], life = deck.rooms[D.LIFE];
  for (const r of [cool, fuel]) { const above = r.y + r.h / 2 < D.MAP_H / 2; put(wing(), r.x + 40 - cx, above ? r.y - 152 - cy : r.y + r.h + 32 - cy, !above); }
  { const above = life.y + life.h / 2 < D.MAP_H / 2; put(mast(), life.x + 180 - cx, above ? life.y - 172 - cy : life.y + life.h + 36 - cy, !above); }
  const around = out => deck.walled.map(r => [r.x - cx - out, r.y - cy - out, r.w + out * 2, r.h + out * 2]).filter(q => seen(...q));
  g.color(EDGE); for (const [x, y, w, h] of around(48)) g.fill(x, y, w, h + 12);
  g.color(GREY); for (const [x, y, w, h] of around(44)) g.fill(x, y, w, h + 12);
  const skin = around(44); if (!skin.length) return;
  ctx.save(); ctx.beginPath(); for (const q of skin) ctx.rect(...q); ctx.clip();
  const c = plates(), m = v => ((v % 160) + 160) % 160;
  for (let x = -m(cx); x < W; x += 160) for (let y = -m(cy); y < H; y += 160) blit(ctx, c, x, y);
  ctx.restore();
  g.color(tone(WHITE, -0.3)); for (const [x, y, w, h] of around(8)) g.fill(x, y, w, h);
}

/** Open space behind it: a few square stars in two depths. */
export function space(g, sx, sy, W, H) {
  g.color('#080712'); g.fill(0, 0, W, H);
  for (const [cell, depth, size, c] of [[92, 0.25, 4, '#4c4870'], [170, 0.6, 4, '#c8c0d8']]) {
    const ox = floor(sx * depth), oy = floor(sy * depth);
    for (let j = floor(oy / cell); j * cell < oy + H; j++) for (let i = floor(ox / cell); i * cell < ox + W; i++) {
      const h = hash(i, j, cell); if (h < 0.35) continue;
      g.color(h > 0.95 ? GOLD : c); g.fill(floor(i * cell + hash(i, j, 3) * (cell - 8) - ox), floor(j * cell + hash(i, j, 4) * (cell - 8) - oy), size, size);
    }
  }
}

// ---- the ship out in space, from above: 26 by 46 dots, nose up, turned a whole dot at a time

const far = () => picture('shipfar', 30, 48, () => {
  poly([[1, 38], [9, 24], [9, 40]], ORANGE); poly([[29, 38], [21, 24], [21, 40]], ORANGE);
  for (const x of [5, 12, 19]) { quad(x, 39, 6, 6, GREY, ribs); rect(x + 1, 45, 4, 1, DARK); }
  poly([[11, 3], [19, 3], [22, 9], [22, 16], [24, 20], [24, 36], [22, 41], [8, 41], [6, 36], [6, 20], [8, 16], [8, 9]], WHITE, (x, y, c) => (y === 17 || y === 29 || (x === 15 && y > 29) ? tone(c, -0.2) : hash(floor(x / 6), floor(y / 7), 61) < 0.2 ? tone(c, -0.08) : c));
  rect(11, 3, 8, 2, ORANGE); quad(11, 8, 8, 6, DARK); rect(12, 9, 7, 4, BLUE); rect(12, 9, 7, 1, tone(BLUE, 0.4)); rect(15, 9, 1, 4, DARK);
  rect(7, 32, 17, 2, ORANGE); quad(9, 20, 6, 6, '#a9785a', ribs); quad(17, 20, 5, 7, GREY, slats); rect(12, 36, 7, 2, tone(GREY, -0.3)); dot(6, 22, RED); dot(23, 22, '#8ce08c');
});
const turned = new Map(), STEPS = 48, R = 27;

/** (x, y): the middle of the ship on the screen; angle: where it is heading; burn: 0 to 1. */
export function drawFar(ctx, x, y, angle, burn, clock) {
  const step = ((round(angle / (Math.PI * 2) * STEPS) % STEPS) + STEPS) % STEPS;
  let c = turned.get(step);
  if (!c) { // every dot looks up where it came from, so the dots stay square to the screen
    const from = far(), a = from.getContext('2d').getImageData(0, 0, from.width, from.height).data, q = step / STEPS * Math.PI * 2 + Math.PI / 2, co = Math.cos(q), si = sin(q);
    c = Object.assign(document.createElement('canvas'), { width: R * 2, height: R * 2 }); const k = c.getContext('2d'), im = k.createImageData(R * 2, R * 2);
    for (let v = 0; v < R * 2; v++) for (let u = 0; u < R * 2; u++) {
      const dx = u + 0.5 - R, dy = v + 0.5 - R, i = floor(dx * co + dy * si + from.width / 2), j = floor(-dx * si + dy * co + from.height / 2);
      if (i < 0 || j < 0 || i >= from.width || j >= from.height) continue;
      const s = (j * from.width + i) * 4; im.data.set([a[s], a[s + 1], a[s + 2], a[s + 3]], (v * R * 2 + u) * 4);
    }
    k.putImageData(im, 0, 0); turned.set(step, c);
  }
  const dx = Math.cos(step / STEPS * Math.PI * 2), dy = sin(step / STEPS * Math.PI * 2), X = round(x), Y = round(y);
  if (burn > 0) for (const side of [-7, 0, 7]) { // three flames, thinning out behind
    const long = 5 + round(burn * 9) + floor(clock / 3 + side * 3) % 3;
    for (let n = 0; n < long; n++) { const wide = n < 2 ? 2 : n < long * 0.6 ? 1 : 0; for (let w = -wide; w <= wide; w++) { const b = 22 + n, s = side + w; ctx.fillStyle = n < long * 0.3 ? '#fff0c0' : n < long * 0.65 ? '#f8c050' : '#e06830'; ctx.fillRect(X + round(-dx * b - dy * s) * DOT, Y + round(-dy * b + dx * s) * DOT, DOT, DOT); } }
  }
  ctx.imageSmoothingEnabled = false; ctx.drawImage(c, X - R * DOT, Y - R * DOT, R * 2 * DOT, R * 2 * DOT);
}
