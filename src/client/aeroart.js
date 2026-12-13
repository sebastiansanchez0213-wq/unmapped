// How the sky city over Stormloom looks (sim/aero.js): glossy, glassy and bright - white polished deck, green lawns,
// aqua glass - all in big square pixels, four to a dot. Every standing thing is painted once on a small canvas.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as A from '../sim/aero.js';

const P = 4; // one art dot
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const tone = (h, to, k) => '#' + hex(h).map((v, i) => Math.round(v + (hex(to)[i] - v) * k).toString(16).padStart(2, '0')).join('');
const clear = (h, a) => `rgba(${hex(h).join(',')},${a})`;
const lot = (a, b) => { const h = Math.imul((a | 0) * 374761393 + (b | 0) * 668265263, 1274126177); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };

// ---- the glossy shapes, drawn on whichever small canvas is in hand ----
let pad;
const R = (x, y, w, h, c) => { pad.fillStyle = c; pad.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
/** Deep outline, light top to rich bottom, a hard white shine across the upper half, a glow along the foot. */
function shine(has, [x0, y0, x1, y1], c, gloss = true) {
  const line = tone(c, '#0c3478', 0.6);
  for (let y = Math.floor(y0) - 1; y <= y1 + 1; y++) for (let x = Math.floor(x0) - 1; x <= x1 + 1; x++) {
    if (!has(x, y)) { if (has(x + 1, y) || has(x - 1, y) || has(x, y - 1) || has(x, y + 1)) R(x, y, 1, 1, line); continue; }
    const u = (x - x0) / Math.max(1, x1 - x0), v = (y - y0) / Math.max(1, y1 - y0);
    let t = v < 0.2 ? tone(c, '#ffffff', 0.3) : v < 0.55 ? c : v < 0.82 ? tone(c, '#1450a0', 0.14) : tone(c, '#1450a0', 0.26);
    if (!has(x + 2, y)) t = tone(c, '#0c3478', 0.28);
    if (!has(x, y + 2)) t = tone(c, '#ffffff', 0.45);
    if (gloss && v < 0.46 - (u - 0.5) ** 2 * 0.5 && has(x - 2, y) && has(x + 2, y) && has(x, y - 2)) t = tone(t, '#ffffff', v < 0.16 ? 0.8 : 0.55);
    R(x, y, 1, 1, t);
  }
}
const pill = (x, y, w, h, r, c, g) => shine((a, b) => { if (a < x || a >= x + w || b < y || b >= y + h) return false; const dx = Math.max(x + r - a - 0.5, 0, a + 0.5 - (x + w - r)), dy = Math.max(y + r - b - 0.5, 0, b + 0.5 - (y + h - r)); return dx * dx + dy * dy <= r * r; }, [x, y, x + w - 1, y + h - 1], c, g);
const orb = (cx, cy, rx, ry, c, g) => shine((a, b) => ((a - cx) / (rx + 0.3)) ** 2 + ((b - cy) / (ry + 0.3)) ** 2 <= 1, [cx - rx, cy - ry, cx + rx, cy + ry], c, g);
const slab = (Q, c, g) => { const xs = Q.map(p => p[0]), ys = Q.map(p => p[1]); shine((x, y) => { let on = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const [a, b] = Q[i], [d, e] = Q[j]; if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) on = !on; } return on; }, [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], c, g); };
const leaf = (x, y, r) => { R(x - 1, y - r, 3, r + 1, '#a87048'); orb(x, y - r - r + 1, r, r, '#48c82c'); };

/** A picture painted once: `w` by `h` dots, with its foot (the spot it stands on) at (ax, ay). */
const made = new Map();
function art(key, w, h, ax, ay, draw) {
  let a = made.get(key);
  if (!a) {
    const c = canvas(w, h);
    pad = c.getContext('2d');
    draw();
    made.set(key, a = { c, ax, ay });
  }
  return a;
}
const put = (ctx, a, x, y) => ctx.drawImage(a.c, Math.round(x / P - a.ax) * P, Math.round(y / P - a.ay) * P, a.c.width * P, a.c.height * P);

const towerArt = o => art(`tower${o.w},${o.h},${o.c}`, o.w + 20, o.h + 14, (o.w >> 1) + 10, o.h + 10, () => {
  const x = (o.w >> 1) + 10, base = o.h + 10, w = o.w, h = o.h;
  pill(x - (w >> 1), base - h, w, h, w >> 1, o.c);
  for (let y = base - h + 16; y < base - 30; y += 8) { R(x - (w >> 1) + 1, y, w - 2, 1, 'rgba(255,255,255,0.8)'); R(x - (w >> 1) + 1, y + 1, w - 2, 1, 'rgba(12,60,140,0.25)'); }
  R(x - (w >> 1) + 5, base - h + 9, 2, h - 20, 'rgba(255,255,255,0.65)');
  pill(x - (w >> 1) - 5, base - h + Math.round(h * 0.34), w + 10, 6, 3, '#f4fcff');
  pill(x - 9, base - 22, 18, 22, 8, '#f4faff'); R(x - 5, base - 16, 10, 16, '#1878c0'); R(x - 4, base - 15, 2, 13, '#a0e8ff'); R(x, base - 16, 1, 16, '#c0f0ff'); // the door
  pill(x - (w >> 1) - 2, base - 3, w + 4, 6, 2, '#e8f4ff');
  if (w >= 40) { R(x - 1, base - h - 8, 2, 9, '#f4fcff'); orb(x, base - h - 8, 3, 3, '#80ffd0'); }
});
const houseArt = o => art(`house${o.c}`, 76, 52, 38, 46, () => {
  pill(8, 12, 60, 36, 16, '#f4faff'); pill(14, 6, 48, 12, 6, o.c);
  for (const x of [16, 27, 44, 55]) { R(x - 1, 23, 7, 11, '#2870b8'); R(x, 24, 5, 9, '#40c0f0'); R(x, 24, 5, 3, '#d8fcff'); }
  R(32, 30, 12, 18, '#2870b8'); R(34, 32, 8, 16, '#1c98d8'); R(35, 33, 2, 13, '#b0f0ff');
  pill(30, 45, 16, 5, 2, '#d8ecf8');
});
const treeArt = r => art(`tree${r}`, r * 2 + 10, r * 3 + 8, r + 5, r * 3 + 4, () => { R(r + 1, r * 3 + 3, 9, 1, 'rgba(10,60,120,0.3)'); leaf(r + 5, r * 3 + 3, r); });
const lampArt = () => art('lamp', 18, 44, 9, 40, () => { R(8, 12, 3, 28, '#e8f4ff'); R(10, 12, 1, 28, '#80b0d8'); orb(9, 8, 6, 6, '#a0f8e0'); pill(4, 38, 11, 5, 2, '#e8f4ff'); });
const padArt = () => art('pad', 90, 36, 45, 18, () => { orb(45, 18, 42, 14, '#f4faff'); orb(45, 17, 30, 8, '#30c0f0'); orb(45, 17, 22, 5, '#e8fcff'); });
const postArt = () => art('post', 26, 56, 13, 52, () => { pill(9, 14, 9, 40, 3, '#f4faff'); orb(13, 9, 8, 8, '#a0f8e0'); R(11, 24, 5, 2, '#30c0f0'); });
const domeArt = o => art(`dome${o.rx},${o.ry},${o.trees}`, o.rx * 2 + 16, o.ry + 22, o.rx + 8, o.ry + 12, () => {
  const cx = o.rx + 8, base = o.ry + 8;
  orb(cx, base, o.rx - 4, 6, '#58d028', false);
  for (let k = 0; k < o.trees; k++) leaf(Math.round(cx + (k - (o.trees - 1) / 2) * (o.rx * 1.5 / o.trees)), base - (k % 2) * 3, Math.round(o.ry * (0.17 + lot(k, o.rx) * 0.07)));
  const has = (x, y) => y <= base && ((x - cx) / (o.rx + 0.3)) ** 2 + ((y - base) / (o.ry + 0.3)) ** 2 <= 1;
  for (let y = base - o.ry - 1; y <= base; y++) for (let x = cx - o.rx - 1; x <= cx + o.rx + 1; x++) {
    if (!has(x, y)) { if (has(x + 1, y) || has(x - 1, y) || has(x, y + 1)) R(x, y, 1, 1, '#1c78c8'); continue; }
    const d = Math.hypot((x - cx) / o.rx, (y - base) / o.ry);
    R(x, y, 1, 1, d > 0.93 ? 'rgba(235,255,255,0.75)' : 'rgba(150,230,255,0.24)');
    if (d > 0.68 && d < 0.82 && x < cx - o.rx * 0.15 && y < base - o.ry * 0.3) R(x, y, 1, 1, 'rgba(255,255,255,0.9)');
    if ((x - cx) % 16 === 0 && d <= 0.93) R(x, y, 1, 1, 'rgba(255,255,255,0.4)');
  }
  pill(cx - o.rx - 3, base, o.rx * 2 + 7, 8, 2, '#e8f0f8');
});
const bubbleArt = r => art(`bubble${r}`, r * 2 + 3, r * 2 + 3, r + 1, r + 1, () => {
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y) / (r + 0.3); if (d <= 1) R(x + r + 1, y + r + 1, 1, 1, d > 0.75 ? 'rgba(255,255,255,0.75)' : 'rgba(210,250,255,0.18)'); }
  R(r * 0.5 + 1, r * 0.5 + 1, Math.max(1, r / 3), Math.max(1, r / 3), '#ffffff');
});
const puffArt = w => art(`puff${w}`, w * 2 + 6, w + 8, w + 3, w / 2 + 3, () => {
  const x = w + 3, y = w / 2 + 3, Q = [[-w * 0.6, 2, w * 0.35], [0, -w * 0.15, w * 0.5], [w * 0.55, 1, w * 0.4], [0, 4, w * 0.7]];
  shine((a, b) => Q.some(([dx, dy, r]) => ((a - x - dx) / r) ** 2 + ((b - y - dy) / (r * 0.55)) ** 2 <= 1), [x - w * 0.95, y - w * 0.45, x + w * 0.95, y + 4 + w * 0.4], '#eefaff', false);
});

const AQUAS = ['#40c8e8', '#58d890', '#48a8f8'];
const decorArt = o => art(`decor${o.kind}${o.v}`, 56, 56, 28, 50, () => {
  const c = AQUAS[o.v];
  if (o.kind === 'planter') {
    for (let k = 0; k < 5; k++) orb(12 + k * 8, 40 - (k % 2) * 3, 5, 5, '#48c82c');
    for (let k = 0; k < 6; k++) R(11 + k * 7, 35 + (k * 3) % 5, 2, 2, ['#ffffff', '#ff88c8', '#ffe060'][(k + o.v) % 3]);
    pill(6, 42, 44, 10, 4, '#f4faff'); R(9, 47, 38, 1, c);
  } else if (o.kind === 'bench') {
    for (const x of [12, 40]) R(x, 40, 4, 11, '#80a8d0');
    pill(8, 30, 40, 7, 3, c); pill(7, 40, 42, 7, 3, '#f4faff');
  } else if (o.kind === 'column') {
    pill(21, 12, 14, 36, 6, c); for (let k = 0; k < 5; k++) { R(25 + (k * 5) % 7, 42 - k * 6, 2, 2, '#ffffff'); }
    pill(17, 46, 22, 7, 3, '#f4faff'); pill(17, 8, 22, 7, 3, '#f4faff');
  } else {
    pill(10, 22, 36, 30, 8, '#f4faff'); orb(28, 20, 22, 9, c); R(16, 30, 24, 12, '#2870b8'); R(18, 32, 20, 8, '#60d0f8'); R(18, 32, 20, 2, '#e0ffff');
    R(27, 4, 2, 8, '#e8f4ff'); orb(28, 5, 3, 3, '#a0f8e0');
  }
});
/** The fountain in the middle pool: a tall bowl and its falling water. */
function fountain(ctx, x, y, clock) {
  put(ctx, art('fountain', 60, 80, 30, 72, () => { orb(30, 70, 16, 6, '#e8f4ff'); pill(26, 24, 9, 46, 3, '#f4faff'); orb(30, 44, 16, 4, '#d8f0ff'); orb(30, 23, 10, 4, '#d8f0ff'); orb(30, 14, 5, 5, '#a0f8e0'); }), x, y);
  for (let k = 0; k < 40; k++) {
    const t = ((clock * 1.2 + k * 9) % 90) / 90, side = k % 2 ? 1 : -1, far = 40 + (k % 5) * 30;
    ctx.fillStyle = k % 3 ? '#ffffff' : '#b8f8ff';
    ctx.fillRect(Math.round((x + side * far * t) / P) * P, Math.round((y - 230 - 150 * t + 390 * t * t) / P) * P, P, P * 2);
  }
}

// ---- the cloud people: a heap of cloud and nothing else ----
const TINTS = [['#ffffff', '#eaf4ff', '#c6dcf8', '#93b2e4'], ['#fff6f4', '#ffdcea', '#f2b2d6', '#bc80c0'], ['#f4f0ff', '#dcd0ff', '#b49cf0', '#7c68bc']];
const folkArt = v => art(`folk${v}`, 24, 26, 12, 25, () => {
  const seed = v * 7 + 3, T = TINTS[v % 3], s = 0.55, gw = Math.ceil(40 * s), gh = Math.ceil(44 * s);
  const puffs = [[-7, 12, 6, 5], [7, 11, 6, 6], [1, 6, 7, 6], [-2, 13, 10, 7], [9, 16, 5, 4], [-10, 17, 4, 4], [0, 21, 8, 6], [-6, 24, 5, 4], [6, 23, 5, 5], [1, 28, 5, 4], [-2, 33, 3.5, 3], [2, 37, 2.4, 2],
    [-14, 23, 2.6, 2.4], [15, 20, 3, 2.6], [-11, 8, 3.4, 3], [11, 6, 3, 2.8], [-3, 2.5, 4, 3], [6, 3.5, 3, 2.6], [-4, 18, 5, 4], [5, 11, 5, 4]]
    .map(([x, y, a, b], n) => [x + (lot(seed, n) - 0.5) * 3, y + (lot(n, seed) - 0.5) * 2, a, b]);
  const at = (i, j) => { const x = (i + 0.5) / s - 20, y = (j + 0.5) / s; for (let n = puffs.length - 1; n >= 0; n--) { const [px, py, a, b] = puffs[n]; if (((x - px) / a) ** 2 + ((y - py) / b) ** 2 <= 1) return n; } return -1; };
  for (let j = -1; j <= gh; j++) for (let i = -1; i <= gw; i++) {
    const n = at(i, j);
    if (n < 0) { if (at(i + 1, j) >= 0 || at(i - 1, j) >= 0 || at(i, j + 1) >= 0 || at(i, j - 1) >= 0) R(i + 1, j + 1, 1, 1, '#33508c'); continue; }
    const [px, py, a, b] = puffs[n], nx = ((i + 0.5) / s - 20 - px) / a, ny = ((j + 0.5) / s - py) / b, d = nx * nx + (ny + 0.3) ** 2;
    R(i + 1, j + 1, 1, 1, T[ny > 0.5 && d > 0.85 ? 3 : d < 0.3 ? 0 : d < 0.85 ? 1 : 2]);
  }
});

// ---- the sky up here ----
let blue = null;
function heavenPicture() {
  if (blue) return blue;
  const w = W / P, h = H / P;
  blue = canvas(w, h);
  pad = blue.getContext('2d');
  const bands = ['#0860d0', '#0c74dc', '#1888e6', '#2ca0ee', '#48b8f4', '#6ccef8', '#98e0fc', '#c4f0fe', '#e8fcff'];
  bands.forEach((c, i) => R(0, i * h / bands.length, w, h, c));
  for (const [base, amp, len, c, th] of [[46, 16, 41, '#80ffc8', 12], [72, 13, 29, '#b0f8ff', 8], [28, 10, 53, '#d0ff90', 6]])
    for (let x = 0; x < w; x++) { const y = Math.round(base + Math.sin(x / len * 1.4 + base) * amp - x * 0.06); R(x, y, 1, th, clear(c, 0.2)); R(x, y, 1, Math.ceil(th / 3), clear(c, 0.3)); R(x, y, 1, 1, clear('#ffffff', 0.55)); }
  for (const [r, a] of [[28, 0.1], [18, 0.18], [9, 0.4], [4, 0.95]]) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) R(w - 36 + x, 26 + y, 1, 1, `rgba(255,255,235,${a})`);
  return blue;
}
/** The bright sky, faded in by `k` over whatever is there, with clouds and bubbles drifting by. */
export function heaven(ctx, cx, cy, clock, k) {
  const smooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = k;
  ctx.drawImage(heavenPicture(), 0, 0, W, H);
  const wrap = (v, m) => ((v % m) + m) % m;
  for (let i = 0; i < 7; i++) put(ctx, puffArt(14 + (i % 3) * 7), wrap(i * 431 - cx * 0.2 + clock * 0.15, W + 300) - 150, wrap(i * 263 - cy * 0.2, H + 160) - 80);
  for (let i = 0; i < 12; i++) put(ctx, bubbleArt(3 + (i % 4) * 2), wrap(i * 173 - cx * 0.45 + Math.sin(clock * 0.02 + i) * 14, W + 80) - 40, wrap(i * 97 - cy * 0.45 - clock * 0.3, H + 80) - 40);
  ctx.globalAlpha = 1;
  ctx.imageSmoothingEnabled = smooth;
}

// ---- the deck itself, painted a square at a time ----
const SIZE = 120, SPAN = SIZE * P, HULL = 46; // dots, units, and how deep the hull hangs below the deck
const chunks = new Map();
const rgb = h => hex(h);
const inOval = (x, y, [ox, oy, rx, ry]) => ((x - ox) / rx) ** 2 + ((y - oy) / ry) ** 2;
function dotColour(x, y, i, j) {
  if (!A.onDeck(x, y)) {
    let d = 1;
    while (d <= HULL && !A.onDeck(x, y - d * P)) d++;
    if (d > HULL) return null;
    if (d === 1 || d === HULL) return '#2c6cb0';
    if (d < 5) return '#f4fcff';
    if (d < 7) return '#80b4e0';
    const u = ((i % 22) + 22) % 22;
    if (d > 14 && d < 21 && u > 4 && u < 13) return d === 15 ? '#d0ffff' : u === 5 || u === 12 || d === 20 ? '#1c5c98' : '#40b8e8';
    if (d === 27 || d === 28) return '#40f0f8';
    if (u === 0) return '#8cacd0';
    return d < 24 ? '#d4e6f6' : d < 36 ? '#b8d0ea' : '#98b4d8';
  }
  if (!A.onDeck(x, y + 9) || !A.onDeck(x - 9, y) || !A.onDeck(x + 9, y) || !A.onDeck(x, y - 9)) return '#2c6cb0';
  if (!A.onDeck(x, y + 34) || !A.onDeck(x - 34, y) || !A.onDeck(x + 34, y) || !A.onDeck(x, y - 34)) return !A.onDeck(x, y + 20) ? '#c8e0f4' : '#ffffff';
  for (const w of A.WINDOWS) {
    const d = inOval(x, y, w);
    if (d <= 1) return d > 0.82 ? '#f4faff' : d > 0.74 ? '#68a8d8' : '#0c4c98';
    if (d <= 1.12) return '#8cbce0';
  }
  for (const p of A.POOLS) {
    const d = inOval(x, y, p);
    if (d <= 1) return d > 0.84 ? '#f4faff' : d > 0.76 ? '#58a0d0' : lot(i >> 3, j) < 0.06 ? '#d8ffff' : y < p[1] - p[3] * 0.3 ? '#1898d8' : '#20b8ec';
    if (d <= 1.14) return '#88b8dc';
  }
  const bank = Math.abs(y - A.canalY(x)) - A.CANAL;
  const bridge = A.BRIDGES.some(b => Math.abs(x - b) < 190), rail = A.BRIDGES.some(b => Math.abs(Math.abs(x - b) - 170) < 12);
  if (bridge && bank < 34) return rail ? (bank > 24 ? '#2c6cb0' : '#e8ffff') : ((j % 6) + 6) % 6 === 0 ? '#a8d0ec' : '#e8f8ff';
  if (bank < 0) return bank > -12 ? '#e0ffff' : lot((i + j * 3) >> 3, j) < 0.07 ? '#c8fcff' : y < A.canalY(x) - 30 ? '#1494d0' : '#30c0f0';
  if (bank < 24) return bank < 8 ? '#2c6cb0' : '#f4faff';
  for (const l of A.LAWNS) {
    const d = inOval(x, y, l);
    if (d > 1.1) continue;
    if (d > 1) return '#f4faff';
    if (d > 0.93) return '#2c8c30';
    const h = lot(i, j);
    if (h < 0.004) return '#ffffff';
    if (h < 0.007) return '#ffe870';
    if (lot(i, j >> 1) < 0.05) return '#90ee48';
    const band = Math.sin((x + y * 1.7) / 190);
    return band > 0.55 ? '#74dc38' : band < -0.6 ? '#48bc28' : '#5cd02c';
  }
  // inlaid in the floor: two aqua walks crossing the city, and rings round the water and the windows
  const walk = Math.min(Math.abs(x - A.CITY.x), Math.abs(y - 3620));
  if (walk < 110) return walk > 92 ? '#48b8e8' : walk > 80 ? '#ffffff' : (((i + j) % 16) + 16) % 16 < 2 ? '#e0ffff' : '#bcecfc';
  for (const w of [...A.POOLS, ...A.WINDOWS]) {
    const d = Math.sqrt(inOval(x, y, w));
    if (d > 1.2 && d < 1.27) return '#70d0f0';
    if (d > 1.38 && d < 1.42) return '#a8e8c8';
  }
  // the polished floor: big pale tiles, each a little brighter at the top
  const tx = ((i % 32) + 32) % 32, ty = ((j % 24) + 24) % 24;
  if (tx === 0 || ty === 0) return '#b4d8f0';
  if (tx === 1 || ty === 1) return '#ffffff';
  if (tx + ty > 8 && tx + ty < 13 && ty < 10) return '#fafeff';
  return ty < 9 ? '#eef8fe' : ty < 17 ? '#e2f2fc' : '#d8ecfa';
}
function chunk(cx, cy) {
  const key = `${cx},${cy}`;
  let c = chunks.get(key);
  if (c !== undefined) return c;
  c = canvas(SIZE, SIZE);
  const g = c.getContext('2d'), img = g.createImageData(SIZE, SIZE), known = new Map();
  let any = false;
  for (let v = 0; v < SIZE; v++) for (let u = 0; u < SIZE; u++) {
    const i = cx * SIZE + u, j = cy * SIZE + v, col = dotColour(i * P + 2, j * P + 2, i, j);
    if (!col) continue;
    let k = known.get(col);
    if (!k) known.set(col, k = rgb(col));
    const o = (v * SIZE + u) * 4;
    img.data[o] = k[0]; img.data[o + 1] = k[1]; img.data[o + 2] = k[2]; img.data[o + 3] = 255;
    any = true;
  }
  g.putImageData(img, 0, 0);
  if (!any) c = null;
  if (chunks.size > 140) chunks.delete(chunks.keys().next().value);
  chunks.set(key, c);
  return c;
}

/** A fan seen from above (or face on): three bright arms winding round. */
function fan(ctx, x, y, rx, ry, turn, dark) {
  const n = Math.round(rx / P), m = Math.round(ry / P);
  for (let v = -m; v <= m; v++) for (let u = -n; u <= n; u++) {
    const a = u / n, b = v / m, d = Math.hypot(a, b);
    if (d > 1 || (((Math.atan2(b, a) + d * 2.4 - turn) / (Math.PI / 3)) % 1 + 1) % 1 > 0.42) continue;
    ctx.fillStyle = d < 0.5 ? '#e0ffff' : dark;
    ctx.fillRect((Math.round(x / P) + u) * P, (Math.round(y / P) + v) * P, P, P);
  }
}
/** Under the deck: the thrusters with their jets, and the great heart of the engine. */
function engines(ctx, cx, cy, clock) {
  for (const [x, y, w, long] of [[14000, 4850, 56, 60], [15000, 5250, 72, 80], [17000, 5250, 72, 80], [18000, 4850, 56, 60]]) {
    const sx = x - cx, sy = y - cy + 60;
    if (sx < -200 || sx > W + 200 || sy < -500 || sy > H + 100) continue;
    for (let k = 0; k < long; k += 1) {
      const half = Math.max(1, Math.round((w / 2 - 6) * (1 - k / long) + Math.sin(k * 0.5 - clock * 0.4) * 1.5));
      ctx.fillStyle = k < long * 0.3 ? '#ffffff' : k < long * 0.65 ? 'rgba(130,250,255,0.85)' : 'rgba(60,190,255,0.55)';
      ctx.fillRect((Math.round(sx / P) - half) * P, (Math.round(sy / P) + 30 + k) * P, half * 2 * P, P);
    }
    put(ctx, art(`thruster${w}`, w + 8, 40, (w >> 1) + 4, 2, () => { slab([[4, 4], [w + 4, 4], [w - 4, 30], [12, 30]], '#b8d0e8'); pill(2, 1, w + 4, 8, 3, '#eef6ff'); R(14, 20, w - 20, 3, '#40e0f8'); }), sx, sy);
  }
  const x = A.CITY.x - cx, y = 5640 - cy;
  if (y < -300 || y > H + 300 || x < -300 || x > W + 300) return;
  put(ctx, art('heart', 90, 90, 45, 45, () => { orb(45, 45, 42, 42, '#e8f4ff'); orb(45, 45, 33, 33, '#1cc8e8'); }), x, y);
  fan(ctx, x, y, 128, 128, clock * 0.05, '#d8ffff');
  put(ctx, art('hub', 20, 20, 10, 10, () => orb(10, 10, 8, 8, '#ffffff')), x, y);
}

/** The cable from the isles to the city, strung over the ground. */
export function cable(ctx, cx, cy) {
  const x0 = A.PORT.x, y0 = A.PORT.y - 140, x1 = A.DOCK.x, y1 = A.DOCK.y - 140;
  const t = v => (v - y0) / (y1 - y0), from = Math.max(0, Math.min(t(cy - 40), 1)), to = Math.max(0, Math.min(t(cy + H + 40), 1)), len = Math.hypot(x1 - x0, y1 - y0);
  for (let s = from * len; s < to * len; s += P) {
    const u = s / len, x = Math.round((x0 + (x1 - x0) * u - cx) / P) * P, y = Math.round((y0 + (y1 - y0) * u - cy) / P) * P;
    ctx.fillStyle = '#2868a8'; ctx.fillRect(x, y, P, P);
    ctx.fillStyle = '#e8fcff'; ctx.fillRect(x, y + P, P, P);
  }
}

/** The ground of the city (and the cable), under everyone. */
export function paintCity(ctx, cx, cy, clock) {
  const B = A.BOUNDS;
  if (cx + W < B.x0 - 400 || cx > B.x1 + 400 || cy > B.y1 + 600 || cy + H < B.y0 - 300) return;
  const smooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  engines(ctx, cx, cy, clock);
  const px = Math.round(cx / P) * P, py = Math.round(cy / P) * P;
  for (let j = Math.floor(cy / SPAN); j <= Math.floor((cy + H) / SPAN); j++) for (let i = Math.floor(cx / SPAN); i <= Math.floor((cx + W) / SPAN); i++) {
    const c = chunk(i, j);
    if (c) ctx.drawImage(c, i * SPAN - px, j * SPAN - py, SPAN, SPAN);
  }
  for (const [x, y, rx, ry] of A.WINDOWS) {
    if (x + rx < cx || x - rx > cx + W || y + ry < cy || y - ry > cy + H) continue;
    fan(ctx, x - cx, y - cy, rx * 0.7, ry * 0.7, clock * 0.035, '#40e0f8');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x - cx - 20, y - cy - 8, 40, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(x - cx - rx * 0.55, y - cy - ry * 0.5, rx * 0.5, P);
  }
  for (const [x, y, rx, ry] of A.POOLS) { // glints, and the fountain in the middle one
    if (x + rx < cx || x - rx > cx + W || y + ry < cy - 200 || y - ry > cy + H) continue;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let k = 0; k < 6; k++) { const u = lot(k, x) - 0.5, v = lot(x, k) - 0.5; if ((clock + k * 23) % 90 < 45) ctx.fillRect(Math.round((x + u * rx * 1.4 - cx) / P) * P, Math.round((y + v * ry - cy) / P) * P, 16, P); }
  }
  ctx.imageSmoothingEnabled = smooth;
}

/** Everything that stands on the deck, and whoever drifts about it, for the y-sort. `labels` writes a name at a spot. */
export function standingCity(g, ws, cx, cy, clock) {
  const ctx = g.ctx, out = [], seen = (x, y, wide, tall) => x > cx - wide && x < cx + W + wide && y > cy - 60 && y < cy + H + tall;
  const add = (id, y, draw) => out.push({ id, y, draw: () => { const was = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; draw(); ctx.imageSmoothingEnabled = was; } });
  const dock = A.DOCK;
  if (seen(dock.x, dock.y, 300, 320)) add('dock', dock.y - 20, () => {
    put(ctx, padArt(), dock.x - cx, dock.y - cy);
    put(ctx, postArt(), dock.x - cx, dock.y - cy - 30);
    g.label('BUBBLE CAR TO THE SKY CITY', dock.x - cx, dock.y - cy - 240, 1, '#ffffff');
  });
  const B = A.BOUNDS;
  if (cx + W < B.x0 || cx > B.x1 || cy > B.y1 + 100 || cy + H < B.y0 - 100) return out;
  if (seen(A.PORT.x, A.PORT.y, 300, 320)) add('port', A.PORT.y - 60, () => {
    put(ctx, padArt(), A.PORT.x - cx, A.PORT.y - cy);
    g.label('BUBBLE CAR DOWN', A.PORT.x - cx, A.PORT.y - cy + 70, 1, '#1860a8');
  });
  if (seen(A.PORT.x, A.PORT.y, 100, 260)) add('portpost', A.PORT.y - 30, () => put(ctx, postArt(), A.PORT.x - cx, A.PORT.y - cy - 30));
  for (const o of A.DECOR) if (seen(o.x, o.y, 160, 260)) add(`decor${o.x},${o.y}`, o.y, () => put(ctx, decorArt(o), o.x - cx, o.y - cy));
  const mid = A.POOLS[0];
  if (seen(mid[0], mid[1], 300, 500)) add('fountain', mid[1] + 20, () => fountain(ctx, mid[0] - cx, mid[1] - cy + 20, clock));
  for (const o of A.TOWERS) if (seen(o.x, o.y, o.w * 4, o.h * P + 100)) add(`tower${o.x},${o.y}`, o.y, () => put(ctx, towerArt(o), o.x - cx, o.y - cy));
  for (const o of A.DOMES) if (seen(o.x, o.y, o.rx * P + 60, o.ry * P + 100)) add(`dome${o.x}`, o.y, () => put(ctx, domeArt(o), o.x - cx, o.y - cy));
  for (const o of A.HOUSES) if (seen(o.x, o.y, 200, 220)) add(`house${o.x},${o.y}`, o.y, () => put(ctx, houseArt(o), o.x - cx, o.y - cy));
  for (const o of A.TREES) if (seen(o.x, o.y, 100, 220)) add(`atree${o.x},${o.y}`, o.y, () => put(ctx, treeArt(o.r), o.x - cx, o.y - cy));
  for (const o of A.LAMPS) if (seen(o.x, o.y, 60, 180)) add(`alamp${o.x},${o.y}`, o.y, () => put(ctx, lampArt(), o.x - cx, o.y - cy));
  for (const o of A.TURBINES) if (seen(o.x, o.y, 200, 500)) add(`turbine${o.x}`, o.y, () => {
    const x = o.x - cx, y = o.y - cy;
    put(ctx, art('mast', 12, 92, 6, 90, () => { R(4, 2, 4, 88, '#f4fcff'); R(7, 2, 1, 88, '#80a8d0'); pill(1, 84, 10, 7, 2, '#e8f4ff'); }), x, y);
    for (let a = 0; a < 3; a++) for (let k = 2; k < 36; k++) {
      const t = clock * 0.03 + a * 2.094, half = k < 24 ? 2 : 1;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round((x + Math.cos(t) * k * P) / P) * P, Math.round((y - 352 + Math.sin(t) * k * P) / P) * P, half * P, half * P);
    }
    put(ctx, art('nub', 12, 12, 6, 6, () => orb(6, 6, 4, 4, '#58c0f8')), x, y - 348);
  });
  for (const [a, b, high] of A.TUBES) {
    const p = A.TOWERS[a], q = A.TOWERS[b], x0 = p.x + p.w * 2, x1 = q.x - q.w * 2, y = Math.max(p.y, q.y);
    if (x1 < cx - 100 || x0 > cx + W + 100 || y - high * P < cy - 300 || y - high * P > cy + H + 300) continue;
    add(`tube${a},${b}`, y + 1, () => { // a glass tube high overhead, from one tower's side to the other's
      for (let x = x0; x < x1; x += P) {
        const u = (x - x0) / (x1 - x0), ty = Math.round((p.y + (q.y - p.y) * u - high * P - cy) / P) * P, sx = Math.round((x - cx) / P) * P, rib = Math.round(x / P) % 14 === 0;
        ctx.fillStyle = '#1c78c8'; ctx.fillRect(sx, ty - P, P, P); ctx.fillRect(sx, ty + 8 * P, P, P);
        ctx.fillStyle = rib ? '#e8f6ff' : 'rgba(160,236,255,0.5)'; ctx.fillRect(sx, ty, P, 8 * P);
        ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.fillRect(sx, ty + P, P, P);
      }
    });
  }
  A.WALKERS.forEach((w, k) => {
    const f = A.walkerAt(k, clock);
    if (!seen(f.x, f.y, 80, 160)) return;
    add(`cloudfolk${k}`, f.y, () => {
      const lift = P * (3 + Math.round(Math.sin(clock * 0.05 + k)));
      ctx.fillStyle = 'rgba(10,60,120,0.2)'; ctx.fillRect(Math.round((f.x - cx - 20) / P) * P, Math.round((f.y - cy) / P) * P - 2 * P, 40, 3 * P);
      put(ctx, folkArt(k % 12), f.x - cx, f.y - cy - lift);
    });
  });
  return out;
}

/** The glass bubble round whoever is on the cable. (x, y) is where they are on screen. */
export function capsule(ctx, o, x, y) {
  if (!o.ride) return;
  const was = ctx.imageSmoothingEnabled, up = y - (o.lift ?? 0);
  ctx.imageSmoothingEnabled = false;
  put(ctx, art('capsule', 50, 58, 25, 34, () => {
    R(24, 0, 3, 9, '#e8f4ff'); pill(19, 0, 13, 6, 3, '#b8d0e8');
    for (let v = -23; v <= 23; v++) for (let u = -23; u <= 23; u++) { const d = Math.hypot(u, v) / 23.3; if (d > 1) continue; R(25 + u, 31 + v, 1, 1, d > 0.93 ? '#f4ffff' : d > 0.86 ? 'rgba(200,248,255,0.7)' : 'rgba(150,232,255,0.2)'); if (d > 0.66 && d < 0.8 && u < -4 && v < -6) R(25 + u, 31 + v, 1, 1, '#ffffff'); }
    pill(6, 45, 39, 11, 5, '#f4faff'); R(11, 49, 29, 2, '#30c0f0');
  }), x, up + 4);
  ctx.imageSmoothingEnabled = was;
}

/** The city on the M sheet: the deck, its water, lawns and towers. */
let sheet = null;
export function cityChart() {
  if (sheet) return sheet;
  const B = A.BOUNDS, s = 16, w = Math.ceil((B.x1 - B.x0) / s), h = Math.ceil((B.y1 - B.y0) / s);
  const c = canvas(w, h);
  pad = c.getContext('2d');
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = B.x0 + i * s, y = B.y0 + j * s;
    if (!A.onDeck(x, y)) continue;
    R(i, j, 1, 1, A.inCanal(x, y) || A.POOLS.some(p => inOval(x, y, p) <= 1) ? '#30c0f0' : A.WINDOWS.some(p => inOval(x, y, p) <= 1) ? '#0c4c98' : A.LAWNS.some(l => inOval(x, y, l) <= 1) ? '#5cd02c' : '#e8f4fe');
  }
  for (const o of [...A.TOWERS, ...A.HOUSES, ...A.DOMES]) { const i = (o.x - B.x0) / s, j = (o.y - B.y0) / s, r = Math.round((o.w ?? (o.rx ? o.rx * 2 : 60)) * P / s / 2); R(i - r - 1, j - r - 1, r * 2 + 2, r + 3, '#1860a8'); R(i - r, j - r, r * 2, r + 1, o.c ?? '#a0e8ff'); }
  return sheet = { picture: c, at: (x, y) => [(x - B.x0) / s, (y - B.y0) / s] };
}
