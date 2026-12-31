// Inside Coldcourt's seven houses. Each room is one still picture (240 by 160 dots: the wall 44 high, the floor in front
// of it), and on it whatever moves or stands in front of you, sorted by its feet. Drawing only.

import { D, pic, picture, stamp, hash, rect, dot, quad, poly, lump, bar, line, stack, tone, mix, course, rows, tiles, knit, grain, steel, quilt, fbm, snowOn, icicles, rough, SNOWLIT, RED, GOLD, BRASS, WOOD, INK } from './coldcourtkit.js';
import { pane, SIGNS, BRONZE } from './coldcourthomesart.js';
import { HOMES, origin, lit, BELLS4, ICE4 } from '../sim/coldcourthomes.js';

const m = (a, n) => ((a % n) + n) % n, L = 20, R = 220, T = 10, FL = 56, B = 152, PAD = 8;
const boards = (c, s = 3) => rows({ h: 8, k: 0.06, s, l: 44 }), stone = (s = 3) => course({ h: 8, l: 15, k: 0.06, s, frost: 0.2 });
const flag = (a, b, w = 14, h = 10) => (x, y) => { const j = Math.floor(y / h), i = Math.floor((x + (j % 2) * (w >> 1)) / w), c = (i + j) % 2 ? a : b, u = m(x + (j % 2) * (w >> 1), w), v = m(y, h), t = (hash(i, j, 5) - 0.5) * 0.16; return u === 0 || v === 0 ? tone(c, t - 0.24) : v === 1 ? tone(c, t + 0.12) : tone(c, t); };
/** Walls, floor, the way out at the bottom, two windows. */
function shell(floor, wall, wtex, trim, on, windows = [40, 190]) {
  rect(0, 0, 240, 160, '#120c26'); rough(0); for (let y = FL; y < B; y++) for (let x = L; x < R; x++) dot(x, y, floor(x, y)); for (let y = FL; y < FL + 5; y++) for (let x = L; x < R; x++) if ((x + y) % 2 || y < FL + 3) dot(x, y, '#2a2050');
  quad(L - 5, T - 5, R - L + 10, 6, tone(trim, -0.2)); quad(L, T, R - L, FL - T, wall, wtex, { rag: 0 }); quad(L, FL - 5, R - L, 5, trim, null, { rag: 0 }); for (const x of [L - 6, R]) quad(x, T - 5, 6, B - T + 9, tone(trim, -0.25), rows({ h: 9, k: 0.05 }), { rag: 0 });
  quad(L - 6, B, 86, 5, tone(trim, -0.25), null, { rag: 0 }); quad(140, B, 86, 5, tone(trim, -0.25), null, { rag: 0 }); rect(100, B, 40, 6, '#8c98d4'); rect(104, B + 6, 32, 2, '#6c78b8'); quad(105, B - 12, 30, 10, '#b86c48', (x, y, c) => (x < 108 || x > 131 || y < B - 10 || y > B - 5 ? '#e0a858' : (x + y) % 3 === 0 ? tone(c, 0.14) : c), { rag: 0 });
  for (const x of windows) { pane(x, T + 10, 14, 16, false); if (on) { for (let j = 0; j < 16; j++) for (let i = 0; i < 14; i++) if (i !== 7 && j !== 8) dot(x + i, T + 10 + j, j < 8 ? '#4c64ac' : '#5c78c0'); } }
}
const shelf = (x, y, w, f) => { quad(x, y, w, 3, WOOD); for (const k of [2, w - 4]) rect(x + k, y + 3, 2, 3, '#4c3048'); f?.(y); };
const jar = (x, y, c, h = 6) => { quad(x, y - h, 5, h, c); rect(x, y - h - 1, 5, 1, '#f0e4d0'); };
const sconce = (x, y, on) => { quad(x - 1, y, 3, 5, '#4c3048'); if (on) { rect(x - 1, y - 5, 3, 4, '#ffd060'); dot(x, y - 6, '#fff4c0'); } };
/** A wooden king: they are all the same one. */
export const king = (x, b, c = '#c83c50', s = 0) => { x = Math.round(x); b = Math.round(b); rect(x - 3, b - 6, 7, 6, INK); rect(x - 2, b - 6, 5, 5, c); rect(x - 2, b - 1, 5, 1, '#fbf4ea'); dot(x, b - 4, GOLD); rect(x - 2, b - 10, 5, 5, INK); rect(x - 1, b - 9, 3, 3, '#f0c0a0'); dot(x - 1, b - 8, INK); dot(x + 1, b - 8, INK); rect(x - 1, b - 7 + (s ? 0 : 1), 3, 1, '#f8f4ff'); rect(x - 2, b - 11, 5, 2, GOLD); for (const k of [-2, 0, 2]) dot(x + k, b - 12, '#ffe080'); };
const nap = (x, y, k) => { const c = ['#8ab8f0', '#7488e0', '#9cd8f0', '#8878d8'][k % 4], h = [RED, '#e8a838', '#68b088', '#d87c94'][k % 4]; rect(x - 4, y - 4, 9, 5, INK); rect(x - 3, y - 4, 7, 4, c); rect(x - 3, y - 4, 7, 1, mix(c, '#ffffff', 0.6)); rect(x - 2, y - 2, 2, 1, INK); rect(x + 1, y - 2, 2, 1, INK); rect(x - 4, y - 7, 8, 3, h); rect(x - 6, y - 8, 4, 2, h); dot(x - 7, y - 7, '#ffffff'); rect(x - 4, y - 5, 8, 1, '#fff4e4'); };

const ROOM = {
  soup(on) {
    shell(flag('#c07c58', '#d8b08c'), '#a4684c', course({ h: 7, l: 12, k: 0.08, s: 5 }), '#6c4048', on, [34]);
    quad(66, T - 4, 118, 40, '#7c5058', stone(9)); quad(62, T + 34, 126, 6, '#946470'); quad(72, 48, 106, 38, '#38284c', stone(4)); for (let i = 0; i < 11; i++) { const h = (on ? 9 : 4) + Math.floor(hash(i, 3, 3) * (on ? 8 : 3)); poly([[78 + i * 9, 86], [82 + i * 9, 86 - h], [87 + i * 9, 86]], on ? '#f08030' : '#a84430', null, { bare: true }); poly([[80 + i * 9, 86], [82 + i * 9, 86 - h * 0.5], [85 + i * 9, 86]], on ? '#ffd050' : '#e07038', null, { bare: true }); }
    stack(125, 34, 80, 44, 40, '#54549a', steel, { h: 8, q: 1, p: 0.5, j: 0 }); quad(76, 28, 98, 9, '#8488c4', steel); quad(82, 29, 86, 5, '#e07c40', (x, y, c) => ((x * 3 + y * 7) % 19 === 0 ? '#ffc070' : (x + y) % 11 === 0 ? tone(c, -0.2) : c), { bare: true, rag: 0 }); for (const [x, c] of [[96, '#f4b060'], [118, '#a8cc70'], [140, '#f4b060'], [156, '#e8e0f0']]) rect(x, 30, 5, 2, c); for (const [x, n] of [[84, 14], [130, 9], [164, 17]]) rect(x, 36, 3, n, '#f08848');
    for (const s of [79, 84]) line(s, 88, s + 2, 34, '#d8a868', 1); for (let i = 0; i < 9; i++) rect(79, 40 + i * 5, 8, 1, '#a87848');
    shelf(24, 40, 0); shelf(192, 24, 26, y => { for (const [i, c] of ['#d87c50', '#70a878', '#c0506c', '#e0b050'].entries()) jar(193 + i * 6, y, c); }); shelf(192, 38, 26, y => { for (let i = 0; i < 4; i++) { rect(193 + i * 6, y - 3, 5, 3, '#6c84d0'); rect(193 + i * 6, y - 3, 5, 1, '#a8b8f0'); } });
    for (const [x, y, c] of [[190, 70, '#c0a070'], [203, 72, '#d0a878'], [197, 62, '#b89468']]) { lump(x, y - 6, 9, 9, c, grain, { k: 0.06, ph: 2 }); rect(x - 2, y - 16, 4, 3, tone(c, -0.3)); } for (let i = 0; i < 7; i++) lump(188 + i * 4, 76 + (i % 2) * 3, 2.4, 2.4, i % 3 ? '#e0b0c8' : '#e88840', null, { k: 0 });
    for (const [x, y] of [[60, 130], [170, 120], [150, 138], [90, 104]]) { rect(x, y, 6, 2, '#e08848'); rect(x + 2, y + 2, 2, 1, '#e08848'); }
  },
  mitten(on) {
    shell((x, y) => { const c = rows({ h: 9, k: 0.06, s: 2, l: 40 })(x, y, '#9c6858'), d = Math.hypot((x - 120) / 1.9, y - 110); return d < 34 ? (d > 32 ? '#f4e8d8' : ['#c84858', '#e8b858', '#5c9cb8', '#f0e0d0', '#8c68b0'][Math.floor(d / 5) % 5]) : c; }, '#6c5c98', rows({ h: 6, k: 0.05, s: 6, l: 30 }), '#4c3c74', on, [32, 194]);
    for (const [j, y] of [22, 36].entries()) for (const x0 of [56, 150]) shelf(x0, y, 32, q => { for (let i = 0; i < 4; i++) { const c = ['#d04858', '#e8b040', '#5ca0c8', '#78b078', '#b078c0', '#f0e4d8'][(i + j * 3 + (x0 > 99 ? 2 : 0)) % 6]; lump(x0 + 4 + i * 8, q - 4, 4, 4, c, (a, b, k) => ((a + b) % 3 === 0 ? tone(k, -0.24) : k), { k: 0 }); } });
    for (const [x, y, w] of [[36, 82, 20], [196, 86, 22]]) { quad(x - w / 2, y - 10, w, 10, '#b88454', (a, b, c) => (((a >> 1) + (b >> 1)) % 2 ? tone(c, -0.2) : c)); for (let i = 0; i < 3; i++) lump(x - 6 + i * 6, y - 11 - (i % 2) * 2, 4, 4, ['#d04858', '#5ca0c8', '#e8b040'][i], (a, b, k) => ((a - b + 90) % 3 === 0 ? tone(k, -0.24) : k), { k: 0 }); }
  },
  bell(on) {
    shell(flag('#6c74a8', '#7c86b8', 18, 12), '#5c6498', stone(7), '#484c80', on, [30, 196]); quad(L, 20, 200, 6, WOOD, rows({ h: 3, l: 50 })); for (const x of [36, 120, 200]) quad(x, 20, 6, 34, '#6c4448');
    quad(186, 94, 34, 20, '#5a5a90', steel); quad(182, 88, 40, 7, '#8488bc', steel); stack(202, 64, 88, 4, 13, BRONZE, null, { h: 3, q: 1, p: 1.7, j: 0 }); quad(187, 86, 30, 4, '#d89848'); for (const [x, y] of [[204, 66], [206, 70], [203, 74], [206, 79]]) rect(x, y, 1, 4, INK); quad(196, 73, 12, 3, '#e8cca0'); // the one he is working on
    for (const [x, y, c] of [[40, 130, 6], [54, 136, 4], [30, 118, 5]]) { stack(x, y - c * 2, y, 2, c, '#c08038', null, { h: 2, q: 1, p: 1.6, j: 0 }); } for (const [x, y] of [[172, 126], [180, 130], [164, 132]]) { rect(x, y, 4, 2, '#d89848'); } line(150, 124, 160, 130, '#c8905c', 2); quad(158, 126, 8, 6, '#8488bc');
  },
  sled(on) {
    shell((x, y) => { const c = rows({ h: 8, k: 0.07, s: 9, l: 36 })(x, y, '#b07c54'); return fbm(x, y, 12, 8) > 0.7 && hash(x >> 1, y, 3) < 0.5 ? '#ecc890' : c; }, '#8c5c48', rows({ h: 7, k: 0.08, s: 4, l: 40 }), '#5c3c44', on, [32]);
    const sled = (x, y, c, s = 1) => { bar([[x - 13 * s, y + 5, 1.2], [x + 9 * s, y + 5, 1.2], [x + 14 * s, y + 1, 1.2], [x + 13 * s, y - 4, 1.2]], '#e0b070'); quad(x - 12 * s, y - 2, 21 * s, 4, c, rows({ h: 2, l: 30 })); for (const k of [-9, 4]) rect(x + k * s, y + 2, 2, 3, '#7c4c40'); };
    sled(78, 22, '#c84858'); sled(114, 24, '#4c8cb4'); sled(78, 38, '#e0a838'); sled(114, 40, '#78a868'); for (const x of [78, 114]) rect(x, 12, 1, 8, '#4c3048');
    poly([[150, 48], [150, 41], [147, 41], [147, 37], [170, 37], [170, 30], [176, 30], [178, 40], [172, 48]], '#24306c', (x, y) => (hash(x, y, 4) < 0.12 ? '#ffffff' : y > 44 ? '#8ca4dc' : '#2c3c80'), { bare: true }); for (let i = 0; i < 9; i++) line(146 + i * 4, 36 - (i % 3) * 2, 144 + i * 4, 31 - (i % 2) * 3, '#3c2838'); lump(162, 58, 16, 4, '#dfeafb', null, { k: 0.1, edge: '#8c9cd4' }); // straight through the wall
    for (const [x, c] of [[190, '#4c8cb4'], [195, '#4c8cb4'], [203, '#e8b040'], [208, '#e8b040']]) bar([[x, 54, 1], [x, 20, 1], [x + 3, 15, 1]], c); for (const [x, y] of [[60, 116], [66, 119], [50, 121], [180, 100]]) { rect(x, y, 5, 1, '#f8dca8'); rect(x + 1, y - 1, 3, 1, '#e0b070'); }
  },
  ice(on) {
    shell((x, y) => { const j = Math.floor(y / 12), i = Math.floor((x + (j % 2) * 9) / 18), t = (hash(i, j, 6) - 0.5) * 0.16; return m(x + (j % 2) * 9, 18) === 0 || m(y, 12) === 0 ? '#5c88c0' : (x + y * 2) % 37 < 2 ? '#c8ecff' : tone('#7cb0dc', t); }, '#6ca4d4', course({ h: 11, l: 20, k: 0.1, s: 3, joint: 0.3 }), '#4c74b0', on, [30, 196]); icicles(L + 2, R - 2, T, 4, 9);
    line(66, 14, 66, 46, '#4c3c5c', 1); for (const [x, w] of [[74, 0], [96, 1], [160, 2]]) { if (w === 0) { poly([[74, 18], [79, 18], [84, 50], [80, 50]], '#ccd4f0', (a, b, c) => (b % 4 < 2 && a > 81 ? tone(c, -0.4) : c)); quad(72, 13, 9, 7, '#a8603c'); } else if (w === 1) { bar([[96, 16, 1.2], [92, 26, 1.2], [97, 38, 1.2]], '#4c4870'); bar([[96, 16, 1.2], [104, 26, 1.2], [99, 38, 1.2]], '#4c4870'); } else { line(160, 16, 160, 48, '#c8905c', 2); quad(154, 14, 14, 7, '#8488bc', steel); } }
    for (const [x, y] of [[126, 52], [140, 52], [133, 41]]) quad(x - 7, y - 11, 14, 11, '#9cd0f0', (a, b, c) => ((a + b) % 9 === 0 ? '#ffffff' : c)); for (let i = 0; i < 40; i++) { const x = 30 + Math.floor(hash(i, 1, 9) * 180), y = 100 + Math.floor(hash(i, 2, 9) * 46); rect(x, y, 2, 1, '#e8f8ff'); }
  },
  inn(on) {
    shell((x, y) => { if (y > 112 && y < 134) return y === 113 || y === 133 ? '#e8b858' : (x + y) % 5 === 0 ? '#a83848' : '#bc4454'; return rows({ h: 9, k: 0.06, s: 5, l: 44 })(x, y, '#7c5058'); }, '#5c7c74', (x, y, c) => (m(x, 14) < 7 ? tone(c, 0.12) : m(x, 14) === 10 && m(y, 9) === 4 ? '#e8c878' : c), '#4c3848', on, [32]);
    quad(24, 34, 192, 22, '#6c3c44', rows({ h: 6, l: 50 })); for (const x of [20, 212]) { quad(x, 24, 8, 66, '#7c4448'); lump(x + 4, 21, 6, 6, GOLD, null, { k: 0 }); } quad(28, 54, 184, 34, '#5a74c0', quilt(['#5c74c0', '#d05868', '#e8b858', '#6ca4a0', '#8c6cb8'])); quad(26, 46, 186, 10, '#f0ecfa'); quad(24, 86, 192, 6, '#6c3c44'); lump(44, 46, 15, 8, '#ffffff', (p, q, c) => ((p - q * 2 + 900) % 11 === 0 ? '#d4d0ec' : c), { k: 0.04, ph: 1 });
    for (let i = 0; i < 6; i++) { const x = 70 + i * 25; lump(x, 58, 9, 6, ['#5c74c0', '#d05868', '#e8b858', '#6ca4a0', '#8c6cb8', '#5c74c0'][i], null, { k: 0 }); nap(x, 52, i); }
    quad(178, 14, 26, 19, '#e8c878', null); quad(181, 16, 20, 15, '#3c4c7c'); rect(189, 18, 4, 13, INK); rect(190, 17, 2, 2, INK); for (let i = 0; i < 12; i++) rect(62, 12 + i * 3, i % 4 ? 3 : 6, 1, '#e8d8a8'); rect(61, 11, 1, 38, '#e8d8a8'); poly([[70, 12], [76, 9], [76, 15]], RED); // the measure on the wall: the mark is at the very top
    for (const x of [168, 190]) { quad(x, 96, 18, 9, '#c84c5c'); quad(x, 92, 10, 6, '#e08090'); }
  },
  toys(on) {
    shell(flag('#e8d4b0', '#7c98b0', 12, 12), '#a84c60', (x, y, c) => (m(x, 18) < 9 ? tone(c, 0.1) : m(x, 18) === 13 && m(y, 10) === 5 ? '#f0c860' : c), '#6c3044', on, [30]);
    for (const [j, y] of [27, 42].entries()) for (const [x0, n] of [[58, 7], [132, 7]]) shelf(x0, y, 62, q => { for (let i = 0; i < n; i++) king(x0 + 6 + i * 8.6, q, j === 1 && x0 > 99 && i === 4 ? '#4c8cb4' : '#c83c50'); });
    quad(24, 66, 34, 14, '#8a5a48', rows({ h: 7, l: 30 })); for (const k of [26, 52]) quad(k, 80, 4, 9, '#6c4448'); king(34, 66, '#d8b080'); king(46, 66, '#d8b080'); rect(38, 63, 3, 3, '#ecc890'); quad(196, 66, 22, 24, '#3c8094', (p, q, c) => ((p + q) % 9 === 0 || (p - q + 90) % 9 === 0 ? '#e8b848' : c)); quad(194, 62, 26, 5, '#c84858'); for (let i = 0; i < 4; i++) rect(202 + (i % 2) * 2, 58 - i * 3, 8, 2, '#c8ccec'); lump(207, 41, 8, 7, '#f0c0a0', null, { k: 0 }); rect(203, 39, 2, 2, INK); rect(209, 39, 2, 2, INK); rect(202, 44, 10, 2, '#f8f4ff'); quad(199, 31, 16, 4, GOLD); for (const k of [200, 206, 212]) poly([[k - 1, 32], [k + 4, 32], [k + 1, 26]], '#f0bc48');
    for (const [x, y] of [[74, 128], [172, 132], [180, 112], [60, 108]]) { king(x, y); }
  },
};

// ---- what moves in them, or stands in front of you
const sledThing = () => picture('ccrsled', 40, 22, () => { bar([[5, 18, 1.4], [28, 18, 1.4], [34, 13, 1.4], [32, 6, 1.4]], '#e0b070'); quad(6, 10, 24, 5, RED, rows({ h: 2, l: 30 })); for (const k of [9, 24]) rect(k, 15, 2, 3, '#7c4c40'); });
export const table = () => picture('ccrtable', 64, 26, () => { for (const k of [4, 54]) quad(k, 10, 5, 14, '#6c4448'); quad(1, 4, 62, 8, '#9a6450', rows({ h: 4, l: 26 })); for (const k of [8, 26, 44]) { rect(k, 1, 10, 3, '#6c84d0'); rect(k, 0, 10, 1, '#f08848'); } });
const bench = () => picture('ccrbench', 46, 26, () => { for (const k of [4, 36]) quad(k, 10, 5, 14, '#6c4448'); quad(1, 6, 44, 6, '#9a6450', rows({ h: 3, l: 20 })); bar([[8, 5, 1], [28, 5, 1], [34, 1, 1]], '#e0b070'); rect(12, 2, 14, 2, '#d8a468'); });
const desk = () => picture('ccrdesk', 46, 28, () => { quad(2, 8, 42, 18, '#8c5450', rows({ h: 6, l: 24 })); quad(0, 5, 46, 5, '#a86c58'); quad(12, 1, 16, 5, '#fbf4e4'); rect(20, 1, 1, 5, '#a898c8'); rect(14, 3, 4, 1, '#8c84c8'); rect(34, 0, 3, 5, '#f8f0e0'); dot(35, 0, '#ffd060'); });
const toyTable = () => picture('ccrtoy', 108, 32, () => { for (const k of [4, 98]) quad(k, 10, 6, 20, '#6c4448'); quad(0, 4, 108, 10, '#a8704c', rows({ h: 5, l: 40 })); rect(0, 4, 108, 1, '#e0b080'); });
const doll = () => picture('ccrking', 9, 14, () => king(4, 13));
const basket = () => picture('ccrbasket', 44, 28, () => { quad(2, 12, 40, 14, '#b88454', (a, b, c) => (((a >> 1) + (b >> 1)) % 2 ? tone(c, -0.2) : c)); for (const [x, y, c] of [[10, 9, '#d04858'], [21, 6, '#d04858'], [32, 9, '#d04858'], [16, 13, '#a83448'], [27, 13, '#e06070']]) lump(x, y, 6, 6, c, (a, b, k) => ((a + b) % 3 === 0 ? tone(k, -0.24) : k), { k: 0 }); });
const mitt = () => picture('ccrmitt', 168, 62, () => { // as wide as the room; it hangs from the beam
  lump(134, 32, 30, 11, '#c83c4c', knit, { k: 0, n: 2.6 }); lump(76, 28, 70, 27, '#d04452', (p, q, c) => { const r = m(p, 34); return r > 26 ? (m(p + q, 6) < 3 ? '#f8ecd8' : tone(c, -0.1)) : knit(p, q, c); }, { k: 0, n: 3 }); quad(2, 0, 18, 58, '#f4eade', (p, q, c) => (q % 4 === 0 ? tone(c, -0.26) : q % 4 === 1 ? tone(c, 0.1) : c)); line(150, 1, 120, 60, '#e8d4b0', 2); line(112, 0, 146, 60, '#d8bc90', 2); });
const bellPic = k => { const h = [16, 22, 29, 37][k]; return picture('ccrbell' + k, h + 14, h + 12, () => { const x = (h + 14) >> 1; quad(x - 2, 0, 4, 5, '#d89848'); stack(x, 4, h + 4, h * 0.16, h * 0.44, BRONZE, (p, q, c) => { const u = (p - x) / (h * 0.44); return q === h - 2 ? '#e8b458' : u < -0.4 ? tone(c, 0.2) : u > 0.5 ? tone(c, -0.28) : c; }, { h: 3, q: 1, p: 1.7, j: 0 }); quad(x - h * 0.52, h + 3, h * 1.04, 4, '#d89848'); rect(x - 2, h + 7, 4, 3, INK); }); };
const block = (k, n) => picture(`ccrblock${k}${n}`, 36, 40, () => {
  if (n >= 3) { for (const [x, w, h] of [[4, 9, 6], [16, 7, 9], [26, 8, 5]]) quad(x, 38 - h, w, h, '#8cc8ec', (a, b, c) => ((a + b) % 7 === 0 ? '#ffffff' : c)); return; }
  quad(1, 2, 34, 36, '#7cbce8', (a, b, c) => ((a + b * 2) % 23 < 2 ? '#d8f4ff' : a < 4 || b < 5 ? tone(c, 0.24) : a > 31 ? tone(c, -0.2) : c)); const F = '#38589c';
  if (k === 0) { poly([[10, 32], [10, 12], [19, 12], [19, 23], [27, 25], [27, 32]], F, null, { bare: true }); rect(10, 14, 9, 2, '#6c8ccc'); } else if (k === 1) { lump(16, 21, 10, 6, F, null, { bare: true, k: 0 }); poly([[24, 21], [31, 14], [31, 28]], F, null, { bare: true }); rect(9, 19, 3, 3, '#f0faff'); dot(10, 20, INK); } else if (k === 2) { lump(18, 15, 6, 6, F, null, { bare: true, k: 0 }); quad(11, 19, 14, 13, F, null, { bare: true }); rect(14, 14, 2, 2, '#f0faff'); rect(20, 14, 2, 2, '#f0faff'); quad(24, 20, 5, 5, '#5878b8'); } else { lump(18, 20, 9, 9, F, (a, b, c) => (Math.hypot(a - 18, b - 20) < 4 ? '#9cd4f4' : c), { bare: true, k: 0 }); for (const [x, y] of [[16, 8], [16, 28], [6, 18], [26, 18]]) quad(x, y, 5, 4, F, null, { bare: true }); }
  if (n > 0) { line(8, 4, 16, 14, '#ffffff'); line(16, 14, 12, 22, '#ffffff'); line(16, 14, 25, 18, '#ffffff'); } if (n > 1) { line(30, 6, 20, 18, '#ffffff'); line(12, 22, 20, 34, '#ffffff'); line(25, 18, 30, 30, '#ffffff'); poly([[26, 2], [35, 2], [35, 11]], '#120c26', null, { bare: true }); } });

export const roomPic = (i, on) => pic(`ccroom${i}${on ? 1 : 0}`, 240, 160, () => ROOM[HOMES[i].id](on));
/** The floor and the walls of house `i`. cy: already with the 26 px that the feet are drawn lower. */
export function drawRoom(ctx, ws, i, cx, cy) {
  const [ox, oy] = origin(i); ctx.fillStyle = '#120c26'; ctx.fillRect(0, 0, 960, 640); const c = roomPic(i, lit(ws, i)); if (c) ctx.drawImage(c, ox - cx, oy - cy, 960, 640);
}
/** What stands in it, each added with where its feet are. mini(m): draws one of the staff. */
export function roomThings(ctx, ws, i, cx, cy, add, mini, glow) {
  const [ox, oy] = origin(i), h = ws.home ?? {}, t = ws.t ?? 0, id = HOMES[i].id, put = (c, x, y, up = 0, flip = false) => add(oy + y, () => stamp(ctx, c, ox + x, oy + y - up, cx, cy, D, flip)), box = (x, y, w, q, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round((ox + x) / 4) * 4 - cx, Math.round((oy + y) / 4) * 4 - cy, w, q); };
  const [job, wx, wy] = HOMES[i].who; mini({ x: ox + wx, y: oy + wy, job, pose: { soup: 'stoke', mitten: 'knit', bell: t % 400 < 60 ? 'fall' : 'saw', sled: 'shovel', ice: 'saw', inn: 'salute', toys: 'fold' }[id], dir: 'down', t, k: i + 40 });
  if (id === 'soup') { put(table(), 216, 500); add(oy + 346, () => { for (let k = 0; k < 4; k++) { const u = (t * 0.7 + k * 24) % 96; box(400 + k * 60 + Math.sin(u * 0.08 + k) * 10, 104 - u, 12 + (u >> 5) * 4, 8, `rgba(240,236,255,${0.55 - u / 200})`); } }); }
  if (id === 'mitten') {
    const u = t - (h.pull ?? -9999), k = u < 0 || u > 620 ? 1 : u < 170 ? 1 - u / 170 : (u - 170) / 450, rowsLeft = Math.max(3, Math.round(62 * k)); add(oy + 266, () => { ctx.imageSmoothingEnabled = false; ctx.drawImage(mitt(), 0, 0, 168, rowsLeft, ox + 144 - cx, oy + 44 - cy, 672, rowsLeft * 4); if (u >= 0 && u < 620) { ctx.fillStyle = '#d04452'; for (let j = 0; j < 40; j++) { const a = j / 39; ctx.fillRect(Math.round((ox + 480 + (770 - 480) * a) / 4) * 4 - cx, Math.round((oy + 44 + rowsLeft * 4 + (400 - 44 - rowsLeft * 4) * a + Math.sin(j * 0.9 + t * 0.2) * 14) / 4) * 4 - cy, 8, 4); } } }); put(basket(), 770, 480);
  }
  if (id === 'bell') { BELLS4.forEach(([x, y], k) => { const u = t - (h.ring?.[k] ?? -999), s = u >= 0 && u < 90 ? Math.round(Math.sin(u * 0.32) * (90 - u) / 90 * 5) * 4 : 0, c = bellPic(k); add(oy + 280 + k, () => { box(x - 2, 100, 4, 60, '#e8c898'); stamp(ctx, c, ox + x + s, oy + 160 + c.height * 4 - 12, cx, cy); if (u >= 0 && u < 30) for (const q of [-1, 1]) for (let j = 0; j < 3; j++) box(x + q * (c.width * 2 + 8 + u + j * 12), 200 + j * 8 - 12, 4, 20, '#ffe9a0'); }); }); const f = t - (h.fell ?? -9999); if (f >= 0 && f < 700) add(oy + 474, () => { const q = Math.min(1, f / 18), y = 470 - (1 - q * q) * 460, w = f > 600 ? Math.max(20, 150 - (f - 600)) : 150; for (const [a, b] of [[1, 0], [0.8, 16], [0.5, 32], [0.24, 44]]) box(700 - w * a / 2, y - b - 16, Math.round(w * a / 4) * 4, 20, b > 20 ? '#ffffff' : '#d4e2fa'); }); }
  if (id === 'sled') { put(bench(), 205, 440); if (!ws.sled) { put(sledThing(), 600, 336); } }
  if (id === 'ice') ICE4.forEach(([x], k) => { const n = h.ice?.[k] ?? 0, u = t - (h.chip?.[k] ?? -99); put(block(k, n), x, 396, u >= 0 && u < 6 ? 4 : 0); if (u >= 0 && u < 22) add(oy + 398, () => { for (let j = 0; j < 8; j++) box(x + (j - 3.5) * (6 + u), 340 + u * u * 0.3 - hash(j, k, 3) * 40, 8, 8, j % 2 ? '#ffffff' : '#a8dcf8'); }); if (n >= 3 && k === 2) { const w = Math.min(460, Math.max(0, u - 20) * 1.6); if (u < 330) mini({ x: ox + x, y: oy + 420 + Math.min(150, w), job: 'kid', pose: u < 30 ? 'shiver' : 'walk', dir: 'down', t, k: 2, carry: 'mug' }); } });
  if (id === 'inn') { put(desk(), 195, 540); }
  if (id === 'toys') { put(toyTable(), 480, 452); const u = t - (h.wind ?? -9999); add(oy + 453, () => { for (let k = 0; k < 6; k++) { const go = u >= 0 && u < 260 ? Math.max(0, u - k * 9) * 2.1 : 0, x = 300 + k * 44 + go, off = x > 690 ? (x - 690) / 2.1 : 0, y = 348 + Math.min(104, off * off * 0.5); stamp(ctx, doll(), ox + Math.min(x, 720), oy + y - (go && !off ? ((t + k) >> 2 & 1) * 4 : 0), cx, cy); } }); }
}
