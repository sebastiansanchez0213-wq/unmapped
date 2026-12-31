// Coldcourt's seven houses. From outside each looks like what it is inside: a pot with a lid for a roof, a cottage under a
// mitten, one under a bell, one under a sled, one sawn out of ice, one made like a bed, and a toy box with a crown on. The
// boards with a picture, the fire on the square, the wood yard. Then the seven rooms (coldcourtroomsart.js draws those).

import { rect, dot, quad, poly, lump, bar, line, stack, tone, mix, hash, course, rows, tiles, knit, grain, steel, quilt, snowOn, icicles, rough, SNOWLIT, FROST, RED, AMBER, GOLD, BRASS, WOOD, INK, SNOW } from './coldcourtkit.js';
import { shade, W, roof } from './coldcourtdots.js';

export const BRONZE = '#b87838', DARKW = '#2c3468';
/** A window two or three dots thick in its frame: gold when there is light behind it, else dark blue with frost in the corners. */
export function pane(x, y, w, h, on) {
  quad(x - 2, y - 2, w + 4, h + 4, '#6c4c50'); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const bar_ = (w > 5 && i === w >> 1) || (h > 6 && j === h >> 1), f = Math.min(i, w - 1 - i) + (h - 1 - j) < 3; dot(x + i, y + j, bar_ ? '#5a3040' : on ? (j < h / 2 ? '#ffe49a' : i % 4 === 3 ? '#e89040' : '#f8b450') : f ? '#8cb0e0' : j < h / 2 ? '#1c2454' : '#28346c'); }
  rect(x - 3, y + h + 2, w + 6, 1, SNOWLIT); rect(x - 3, y + h + 3, w + 6, 1, '#8c98d4'); if (!on) icicles(x - 2, x + w + 2, y + h + 4, x & 7, 3);
}
/** A door you can go in at: planks, a big handle, a step swept clean, and a lamp over it. */
export function door(x, b, col, on, w = 14, h = 22) {
  quad(x - (w >> 1) - 3, b - h - 4, w + 6, h + 4, '#5c4048', course({ h: 5, l: 6 })); rect(x - (w >> 1), b - h, w, h, INK); for (let i = 0; i < w; i++) rect(x - (w >> 1) + i, b - h + (i === 0 || i === w - 1 ? 2 : 0), 1, h - (i === 0 || i === w - 1 ? 2 : 0), tone(col, i % 4 === 3 ? -0.34 : i % 4 === 0 ? 0.16 : 0));
  for (const y of [6, h - 5]) rect(x - (w >> 1), b - y, w, 2, tone(col, -0.45)); rect(x + (w >> 1) - 4, b - (h >> 1) - 1, 2, 3, '#ffe08a'); if (on) rect(x - (w >> 1), b - 1, w, 1, '#ffd070');
  rect(x - (w >> 1) - 5, b, w + 10, 2, '#c8b8d8'); rect(x - (w >> 1) - 5, b + 2, w + 10, 1, '#5c5494'); quad(x - 2, b - h - 9, 5, 5, on ? AMBER : '#48508c'); dot(x, b - h - 7, on ? '#fff4c0' : '#8c9cd8'); rect(x - 1, b - h - 10, 3, 1, INK);
}
const S = (x, b, w, h, col, s = 3) => quad(x - w / 2, b - h, w, h, col, course({ h: 6, l: 11, k: 0.07, s, frost: 0.3 }));
const plume = (x, y, on) => { if (!on) return; for (const [i, j, r] of [[0, 0, 3], [3, -6, 4], [9, -13, 5]]) { rect(x + i - r, y + j - r + 1, r * 2, r * 2 - 1, '#b8bce4'); rect(x + i - r + 1, y + j - r, r * 2 - 2, r, '#dce4fa'); } };

const HOUSE = [
  (x, b, on) => { // the soup house: a pot, its lid, and what ran over
    shade(x - 38, 76, b); for (const k of [-26, 20]) quad(x + k, b - 7, 7, 7, '#38305c'); for (const s of [-1, 1]) bar([[x + s * 34, b - 40, 3], [x + s * 43, b - 40, 3], [x + s * 43, b - 28, 3], [x + s * 35, b - 28, 3]], '#4c4880', null, {});
    stack(x, b - 52, b - 4, 34, 37, '#5a5a9c', (p, q, c) => ((q - b + 100) % 16 === 0 ? tone(c, -0.34) : (q - b + 100) % 16 === 1 ? tone(c, 0.18) : (p - x + 100) % 14 === 0 && (q - b + 100) % 16 === 8 ? '#a8acdc' : steel(p, q, c)), { h: 6, q: 1, p: 0.5, s: 2, j: 0 });
    for (const [k, n] of [[-30, 14], [-24, 22], [-19, 9], [15, 11], [22, 26], [28, 13]]) { rect(x + k, b - 50, 4, n, '#f08848'); rect(x + k, b - 50, 1, n, '#ffb870'); rect(x + k + 1, b - 50 + n, 2, 2, '#d86c38'); }
    quad(x - 38, b - 56, 76, 6, '#8488c4', steel); roof(x, b - 80, b - 55, 7, 37, '#6c6cae', 6, 0.5, 0.62); quad(x - 5, b - 87, 10, 8, RED); rect(x - 4, b - 88, 8, 1, SNOWLIT); plume(x + 17, b - 80, on);
    pane(x - 29, b - 33, 11, 11, on); pane(x + 18, b - 33, 11, 11, on); door(x, b - 2, '#c86038', on); line(x + 40, b - 2, x + 45, b - 58, '#c8905c', 2); lump(x + 46, b - 62, 4, 6, '#d8a468', null, { k: 0 });
  },
  (x, b, on) => { // the mitten house: they knitted it a mitten, because it was cold
    for (const s of [-1, 1]) { line(x - s * 8, b - 44, x + s * 43, b - 92, '#e8d4b0', 2); quad(x + s * 43 - 2, b - 96, 6, 6, GOLD); } shade(x - 34, 68, b); S(x, b, 62, 34, '#7c80b8', 5);
    stack(x + 37, b - 58, b - 34, 6, 9, '#c83c4c', knit, { h: 4, q: 1, s: 2, j: 0 }); snowOn(x + 28, x + 47, b - 62, b - 52, 3, 4);
    stack(x - 3, b - 92, b - 32, 10, 34, '#d04452', (p, q, c) => { const r = (q - b + 200) % 26; return r > 20 && r < 25 ? ((p + (r - 21)) % 6 < 3 ? '#f8ecd8' : tone(c, -0.12)) : knit(p, q, c); }, { h: 4, q: 1, p: 0.38, s: 5, j: 0.4 });
    quad(x - 40, b - 34, 76, 9, '#f0e6da', (p, q, c) => (p % 4 === 0 ? tone(c, -0.26) : p % 4 === 1 ? tone(c, 0.1) : c)); snowOn(x - 40, x + 30, b - 95, b - 70, 3, 7); icicles(x - 38, x + 34, b - 25, 3, 5);
    pane(x - 26, b - 18, 10, 9, on); pane(x + 16, b - 18, 10, 9, on); door(x, b - 1, '#e0a03c', on, 14, 20); lump(x - 40, b - 7, 7, 7, '#5c9cc8', (p, q, c) => ((p + q) % 4 === 0 ? tone(c, -0.26) : c), { k: 0 }); lump(x - 32, b - 5, 5, 5, '#e8b848', (p, q, c) => ((p - q + 90) % 4 === 0 ? tone(c, -0.26) : c), { k: 0 });
  },
  (x, b, on) => { // the bell mender's: a bell nobody could lift off again
    shade(x - 34, 68, b); S(x, b, 60, 32, '#8088c0', 8); quad(x - 8, b - 98, 4, 10, BRONZE); quad(x + 4, b - 98, 4, 10, BRONZE); quad(x - 8, b - 101, 16, 5, '#d89848');
    stack(x, b - 90, b - 38, 12, 34, BRONZE, (p, q, c) => { const u = (p - x) / 34, r = b - q; return r === 78 || r === 77 || r === 52 || r === 51 ? '#e8b458' : u < -0.5 ? tone(c, 0.2) : u > 0.55 ? tone(c, -0.28) : (p * 5 + q * 3) % 31 === 0 ? tone(c, 0.24) : c; }, { h: 4, q: 1, p: 1.7, s: 5, j: 0 }); quad(x - 40, b - 40, 80, 8, '#d89848', (p, q, c) => (q === b - 34 ? tone(c, -0.3) : (p + 3) % 11 === 0 ? tone(c, -0.18) : c));
    for (const [i, j] of [[8, 88], [10, 84], [7, 80], [10, 75], [13, 71], [11, 66], [15, 61]]) { rect(x + i, b - j, 2, 4, INK); } quad(x + 1, b - 76, 20, 4, '#e8cca0'); quad(x + 8, b - 83, 4, 18, '#e8cca0'); for (const [i, j] of [[3, 75], [17, 75], [9, 81], [9, 67]]) dot(x + i, b - j, INK); // cracked, and stuck together with two boards
    snowOn(x - 34, x + 34, b - 103, b - 58, 3, 6); icicles(x - 38, x + 39, b - 32, 9, 5); pane(x - 25, b - 21, 10, 10, on); pane(x + 16, b - 21, 10, 10, on); door(x, b - 1, '#a84458', on); stack(x + 38, b - 13, b, 3, 7, '#c8943c', null, { h: 4, q: 1, p: 1.6, j: 0 }); rect(x + 36, b - 2, 5, 2, INK);
  },
  (x, b, on) => { // the sled shop: one of them, upside down, keeps the snow out
    shade(x - 36, 72, b); quad(x - 33, b - 36, 66, 36, '#a06848', rows({ h: 6, k: 0.09, s: 7, l: 28 })); for (const k of [-34, 29]) quad(x + k, b - 37, 5, 37, '#7c4c40');
    poly([[x - 44, b - 34], [x - 34, b - 56], [x + 34, b - 56], [x + 44, b - 34]], '#c8503c', rows({ h: 6, k: 0.1, s: 4, l: 60 })); for (const k of [-24, -2, 20]) quad(x + k, b - 58, 5, 25, '#8c3434'); snowOn(x - 44, x + 45, b - 60, b - 38, 4, 5);
    for (const [y, c] of [[b - 63, '#d8a058'], [b - 74, '#f0c078']]) bar([[x - 40, y, 2], [x + 30, y, 2], [x + 40, y - 3, 2], [x + 45, y - 11, 2], [x + 41, y - 18, 2], [x + 34, y - 17, 2]], c); for (const k of [-30, -6, 18]) quad(x + k, b - 74, 4, 18, '#a86c44'); snowOn(x - 42, x + 30, b - 78, b - 70, 2, 3);
    icicles(x - 42, x + 43, b - 34, 2, 6); pane(x - 25, b - 24, 11, 10, on); pane(x + 15, b - 24, 11, 10, on); door(x, b - 1, '#3c7c94', on);
    for (const [k, c] of [[-46, '#4c8cb4'], [-40, '#e8b040']]) { bar([[x + k, b - 1, 1.6], [x + k + 2, b - 26, 1.6], [x + k + 6, b - 31, 1.6]], c); } quad(x + 36, b - 20, 12, 3, '#d87c94'); quad(x + 36, b - 12, 12, 3, '#d87c94'); line(x + 38, b - 1, x + 38, b - 26, '#c8905c', 2); line(x + 45, b - 1, x + 45, b - 26, '#c8905c', 2);
  },
  (x, b, on) => { // the ice cutter's: he sawed his house out of the pond, with whatever was in it
    shade(x - 36, 72, b); const c = '#86bce4', ice = (p, q, k) => { const t = course({ h: 14, l: 21, k: 0.09, s: 12, joint: 0.3 })(p, q, k), r = ((q % 14) + 14) % 14; return r === 1 ? mix(t, '#ffffff', 0.55) : (p + q * 2) % 29 === 0 ? mix(t, '#ffffff', 0.4) : t; };
    for (const [y, w] of [[0, 72], [28, 60], [56, 42], [76, 22]]) { const h = [30, 30, 22, 14][[0, 28, 56, 76].indexOf(y)]; quad(x - w / 2 + (y === 28 ? 2 : y === 56 ? -3 : 0), b - y - h, w, h, tone(c, y / 400), ice); snowOn(x - w / 2 - 2, x + w / 2 + 3, b - y - h - 2, b - y - h + 3, 3, y + 3); }
    const F = '#3c5c9c'; poly([[x - 23, b - 38], [x - 23, b - 50], [x - 17, b - 50], [x - 17, b - 43], [x - 11, b - 42], [x - 11, b - 38]], F, null, { bare: true }); lump(x + 15, b - 45, 7, 4, F, null, { bare: true, k: 0 }); poly([[x + 21, b - 45], [x + 27, b - 50], [x + 27, b - 40]], F, null, { bare: true }); lump(x - 3, b - 68, 4, 5, F, null, { bare: true, k: 0 }); quad(x - 7, b - 65, 9, 7, F, null, { bare: true }); dot(x - 5, b - 69, '#e8f6ff'); dot(x - 2, b - 69, '#e8f6ff'); dot(x + 11, b - 46, '#e8f6ff');
    pane(x - 28, b - 22, 10, 10, on); pane(x + 18, b - 22, 10, 10, on); door(x, b - 1, '#c87838', on); poly([[x + 38, b - 2], [x + 43, b - 2], [x + 51, b - 44], [x + 46, b - 44]], '#ccd4f0', (p, q, k) => (q % 4 < 2 && p > x + 43 + (b - q) * 0.16 ? tone(k, -0.4) : k)); quad(x + 45, b - 51, 8, 8, '#a8603c');
  },
  (x, b, on) => { // the inn: a bed for somebody very tall, stood on end so that it would fit
    shade(x - 34, 68, b); quad(x - 34, b - 92, 68, 92, '#8c5450', rows({ h: 7, k: 0.06, s: 9, l: 34 })); for (const k of [-40, 33]) { quad(x + k, b - 100, 7, 100, '#6c3c44'); lump(x + k + 3, b - 103, 5, 5, GOLD, null, { k: 0 }); }
    poly([[x - 33, b - 90], [x - 22, b - 100], [x + 22, b - 100], [x + 33, b - 90]], '#a86458'); lump(x, b - 86, 27, 9, '#f0ecfa', (p, q, c) => ((p - q * 2 + 900) % 13 === 0 ? tone(c, -0.14) : c), { k: 0.04, ph: 1 });
    poly([[x - 36, b - 78], [x + 36, b - 78], [x + 39, b - 44], [x + 12, b - 47], [x + 10, b - 52], [x - 10, b - 52], [x - 12, b - 47], [x - 39, b - 44]], '#5c74c0', quilt(['#5c74c0', '#d05868', '#e8b858', '#6ca4a0', '#8c6cb8'])); quad(x - 37, b - 81, 74, 6, '#f4f0fa'); snowOn(x - 36, x + 36, b - 104, b - 84, 3, 5); icicles(x - 38, x - 12, b - 44, 4, 6); icicles(x + 13, x + 39, b - 44, 6, 6);
    door(x, b - 1, '#3c6c8c', on, 16, 47); for (const s of [-28, 18]) { pane(x + s, b - 34, 10, 13, on); } for (const k of [-46, 41]) { quad(x + k, b - 5, 11, 5, '#c84c5c'); quad(x + k, b - 9, 6, 5, '#e08090'); } // his slippers, in case
  },
  (x, b, on) => { // the toy maker's: a box of toys, and all of them are kings
    shade(x - 36, 72, b); quad(x - 35, b - 42, 70, 42, '#3c8094', (p, q, c) => { const u = ((p - x + 210) % 14) - 7, v = ((q - b + 210) % 14) - 7; return Math.abs(u) + Math.abs(v) < 4 ? '#e8b848' : Math.abs(u) + Math.abs(v) < 6 ? tone(c, 0.22) : c; }); for (const k of [-37, 31]) quad(x + k, b - 44, 6, 44, '#c84858'); quad(x - 38, b - 48, 76, 7, '#c84858', rows({ h: 7, k: 0.04 }));
    lump(x, b - 58, 26, 13, '#f0c0a8', null, { k: 0 }); for (const s of [-1, 1]) { rect(x + s * 9 - 2, b - 60, 4, 3, INK); lump(x + s * 16, b - 55, 3, 2, '#e88878', null, { k: 0, bare: true }); } quad(x - 3, b - 58, 6, 6, '#d88c74'); for (const [i, w] of [[0, 30], [1, 24], [2, 12]]) rect(x - w / 2, b - 52 + i, w, 1, '#f8f4ff'); // the big one sticks his head out
    quad(x - 27, b - 75, 54, 9, GOLD, grain); for (const i of [-24, -12, 0, 12, 24]) { poly([[x + i - 5, b - 74], [x + i + 5, b - 74], [x + i, b - 89]], '#f0bc48'); quad(x + i - 2, b - 92, 4, 4, i % 24 ? '#5cb4d8' : RED); } for (const i of [-18, -6, 6, 18]) quad(x + i - 2, b - 73, 4, 4, i % 12 === 6 ? '#e04858' : '#58b0a0'); snowOn(x - 27, x + 28, b - 94, b - 76, 2, 9); snowOn(x - 38, x - 26, b - 50, b - 44, 2, 5); snowOn(x + 26, x + 39, b - 50, b - 44, 2, 6);
    pane(x - 27, b - 26, 10, 10, on); pane(x + 17, b - 26, 10, 10, on); door(x, b - 1, '#d87c38', on); quad(x + 37, b - 24, 7, 4, BRASS); for (const j of [-31, -19]) lump(x + 48, b + j, 5, 5, BRASS, (p, q, c) => (Math.hypot(p - x - 48, q - b - j) < 2.4 ? '#48508c' : c), { k: 0 }); // and it winds up
  },
];

/** The picture for each house, on a board: about 18 by 14 dots round (x, y). */
export const SIGNS = [
  (x, y) => { poly([[x - 9, y], [x + 9, y], [x + 5, y + 7], [x - 5, y + 7]], '#5a74c0'); rect(x - 8, y - 1, 16, 2, '#f08848'); for (const k of [-5, 0, 5]) { rect(x + k, y - 7, 1, 3, '#a87860'); rect(x + k + 1, y - 5, 1, 3, '#a87860'); } },
  (x, y) => { quad(x + 4, y - 1, 5, 5, RED); lump(x - 1, y - 1, 6, 7, RED, knit, { k: 0 }); quad(x - 7, y + 4, 12, 4, '#fff6ea'); },
  (x, y) => { stack(x, y - 7, y + 4, 3, 7, GOLD, null, { h: 3, q: 1, p: 1.5, j: 0 }); quad(x - 9, y + 3, 18, 3, '#c88430'); rect(x - 1, y + 6, 3, 2, INK); },
  (x, y) => { bar([[x - 9, y + 5, 1], [x + 5, y + 5, 1], [x + 9, y + 1, 1], [x + 8, y - 3, 1]], '#6c3c44'); quad(x - 8, y - 2, 13, 3, RED); for (const k of [-6, 2]) rect(x + k, y + 1, 1, 4, '#6c3c44'); },
  (x, y) => { quad(x - 8, y - 6, 12, 12, '#7cc0ec', (p, q, c) => ((p + q) % 7 === 0 ? '#ffffff' : c)); poly([[x + 3, y + 7], [x + 6, y + 7], [x + 10, y - 7], [x + 7, y - 7]], '#7c84b4'); },
  (x, y) => { quad(x - 9, y - 6, 3, 13, '#6c3c44'); quad(x + 7, y - 1, 3, 8, '#6c3c44'); quad(x - 6, y, 13, 5, '#5a74c0'); quad(x - 6, y - 3, 5, 4, '#ffffff'); },
  (x, y) => { quad(x - 8, y + 2, 16, 5, GOLD); for (const k of [-6, 0, 6]) poly([[x + k - 3, y + 3], [x + k + 3, y + 3], [x + k, y - 6]], '#f0bc48'); for (const k of [-5, 1, 6]) rect(x + k - 1, y + 4, 2, 2, RED); },
];
function board(x, b, v) { // a post, an arm, and a picture that hangs
  shade(x - 4, 8, b); quad(x - 15, b - 46, 3, 46, WOOD); quad(x - 17, b - 47, 32, 3, WOOD); rect(x - 17, b - 48, 32, 1, SNOWLIT); for (const k of [-8, 11]) rect(x + k, b - 44, 1, 4, '#c8b0a0'); quad(x - 11, b - 40, 26, 21, '#e8c890', rows({ h: 7, k: 0.04, s: v, l: 40 })); snowOn(x - 11, x + 15, b - 42, b - 38, 2, v); icicles(x - 9, x + 14, b - 19, v + 2, 4); SIGNS[v](x + 2, b - 29);
}
const plank = rows({ h: 3, k: 0.12, s: 6, l: 12 });
export const VILLAGE = {
  home: { n: 14, size: () => [116, 118], m: 5, p: (v, x, b) => { rough(0); HOUSE[v >> 1](x, b, !!(v & 1)); } },
  board: { n: 7, size: () => [42, 56], m: 5, p: (v, x, b) => { rough(0); board(x, b, v); } },
  firepit: { n: 1, size: () => [48, 26], m: 5, p: (v, x, b) => { rough(0); shade(x - 18, 36, b); lump(x, b - 7, 21, 8, '#4c4478', (p, q, c) => (Math.abs(p - x) / 15 + Math.abs(q - b + 9) / 5 < 1 ? (hash(p >> 1, q >> 1, 4) < 0.5 ? '#2c2440' : '#4c3448') : course({ h: 4, l: 7, s: 4 })(p, q, '#8088bc')), { k: 0, n: 2.4 }); snowOn(x - 22, x + 22, b - 17, b - 10, 1, 3); } },
  woodpile: { n: 2, size: () => [60, 44], m: 5, p: (v, x, b) => { rough(0); shade(x - 24, 48, b); for (const [j, n] of [[0, 6], [1, 5], [2, 4], ...(v ? [] : [[3, 3], [4, 2]])]) for (let i = 0; i < n; i++) { const u = x + Math.round((i - (n - 1) / 2) * 8), y = b - 4 - j * 7; lump(u, y, 4, 4, '#a86c50', null, { k: 0 }); rect(u - 2, y - 2, 4, 4, '#e0b080'); rect(u - 1, y - 1, 2, 2, '#b88058'); } snowOn(x - 26, x + 26, b - 40, b - 20, 2, v + 4); quad(x - 28, b - 22, 3, 22, WOOD); quad(x + 25, b - 22, 3, 22, WOOD); } },
  trestle: { n: 2, size: () => [44, 24], m: 5, p: (v, x, b) => { rough(0); shade(x - 14, 28, b); for (const k of [-10, 8]) { line(x + k - 3, b - 1, x + k + 3, b - 13, '#c8905c', 2); line(x + k + 3, b - 1, x + k - 3, b - 13, '#8c5c44', 2); } quad(x - 18, b - 16, 36, 7, '#8a5a48', plank); quad(x + 15, b - 16, 4, 7, '#e0b080'); if (v) { rect(x + 1, b - 24, 1, 14, '#dce4fa'); rect(x + 2, b - 24, 2, 14, '#8c98c8'); } for (const [i, j] of [[-6, 1], [-2, 2], [4, 1], [7, 2]]) rect(x + i, b - j, 2, 1, '#ecc88c'); } },
};
