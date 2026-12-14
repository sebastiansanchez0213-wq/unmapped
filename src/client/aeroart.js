// How the sky city over Stormloom looks (sim/aero.js): glossy, glassy and bright - white polished deck, green lawns,
// aqua glass - all in big square pixels, four to a dot. Every standing thing is painted once on a small canvas.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as A from '../sim/aero.js';
import { DISTRICTS, districtAt, roadAt, ROAD } from '../sim/aeroplan.js';
import { LOOK, sectorArt, floorDot, roadDot, noise } from './aerosectors.js';

const P = 8; // one dot on screen: big and chunky
const S = 4; // the sketches below are measured in 4s, and thinned out to P as they are painted
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const tone = (h, to, k) => '#' + hex(h).map((v, i) => Math.round(v + (hex(to)[i] - v) * k).toString(16).padStart(2, '0')).join('');
const clear = (h, a) => `rgba(${hex(h).join(',')},${a})`;
const lot = (a, b) => { let h = Math.imul((a | 0) * 374761393 + (b | 0) * 668265263, 1274126177); h = Math.imul(h ^ (h >>> 13), 1911520717); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const wrap = (v, m) => ((v % m) + m) % m;
const snap = v => Math.round(v / P) * P;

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

/** Thins a sketch to the chunkier grid: each dot takes the commonest colour under it, then gets a dark rim. */
function thin(src) {
  const k = P / S, w = Math.ceil(src.width / k) + 2, h = Math.ceil(src.height / k) + 2, from = src.getContext('2d').getImageData(0, 0, src.width, src.height).data;
  const c = canvas(w, h), g = c.getContext('2d'), img = g.createImageData(w, h), to = img.data;
  for (let y = 0; y < h - 2; y++) for (let x = 0; x < w - 2; x++) {
    const seen = new Map();
    let empty = 0, best = -1, most = 0;
    for (const fy of [0.25, 0.75]) for (const fx of [0.25, 0.75]) {
      const u = Math.floor((x + fx) * k), v = Math.floor((y + fy) * k), o = (v * src.width + u) * 4;
      if (u >= src.width || v >= src.height || from[o + 3] < 30) { empty++; continue; }
      const key = (from[o] << 24 | from[o + 1] << 16 | from[o + 2] << 8 | from[o + 3]) >>> 0, n = (seen.get(key) ?? 0) + 1;
      seen.set(key, n);
      if (n > most) { most = n; best = o; }
    }
    if (empty > 2 || best < 0) continue;
    to.set(from.subarray(best, best + 4), ((y + 1) * w + x + 1) * 4);
  }
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && to[(y * w + x) * 4 + 3] > 200;
  const rim = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (to[(y * w + x) * 4 + 3]) continue;
    const n = [[0, -1], [-1, 0], [1, 0], [0, 1]].find(([a, b]) => solid(x + a, y + b));
    if (n) rim.push([(y * w + x) * 4, ((y + n[1]) * w + x + n[0]) * 4]);
  }
  for (const [o, n] of rim) { to[o] = to[n] * 0.45; to[o + 1] = to[n + 1] * 0.4; to[o + 2] = to[n + 2] * 0.45 + 30; to[o + 3] = 255; }
  g.putImageData(img, 0, 0);
  return c;
}
/** A picture painted once: `w` by `h` dots, with its foot (the spot it stands on) at (ax, ay). */
const made = new Map();
function art(key, w, h, ax, ay, draw) {
  let a = made.get(key);
  if (!a) {
    const c = canvas(w, h);
    const was = pad;
    pad = c.getContext('2d');
    draw();
    pad = was;
    made.set(key, a = { c: thin(c), ax: ax * S / P + 1, ay: ay * S / P + 1 });
  }
  return a;
}
const put = (ctx, a, x, y) => ctx.drawImage(a.c, Math.round(x / P - a.ax) * P, Math.round(y / P - a.ay) * P, a.c.width * P, a.c.height * P);
const fill = (ctx, x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(snap(x), snap(y), w, h); };

const AQUAS = ['#40c8e8', '#58d890', '#48a8f8'];
const towerArt = o => art(`tower${o.w},${o.h},${o.c}`, o.w + 20, o.h + 14, (o.w >> 1) + 10, o.h + 10, () => {
  const x = (o.w >> 1) + 10, base = o.h + 10, w = o.w, h = o.h;
  pill(x - (w >> 1), base - h, w, h, w >> 1, o.c);
  for (let y = base - h + 16; y < base - 30; y += 8) { R(x - (w >> 1) + 1, y, w - 2, 1, 'rgba(255,255,255,0.8)'); R(x - (w >> 1) + 1, y + 1, w - 2, 1, 'rgba(12,60,140,0.25)'); }
  R(x - (w >> 1) + 5, base - h + 9, 2, h - 20, 'rgba(255,255,255,0.65)');
  pill(x - (w >> 1) - 5, base - h + Math.round(h * 0.34), w + 10, 6, 3, '#f4fcff');
  if (h > 200) for (const k of [0.56, 0.75]) pill(x - (w >> 1) - 7, base - h + Math.round(h * k), w + 14, 7, 3, '#f4fcff');
  pill(x - 9, base - 22, 18, 22, 8, '#f4faff'); R(x - 5, base - 16, 10, 16, '#1878c0'); R(x - 4, base - 15, 2, 13, '#a0e8ff'); R(x, base - 16, 1, 16, '#c0f0ff');
  pill(x - (w >> 1) - 2, base - 3, w + 4, 6, 2, '#e8f4ff');
  if (w >= 40) { R(x - 1, base - h - 8, 2, 9, '#f4fcff'); orb(x, base - h - 8, 3, 3, '#80ffd0'); }
});
const houseArt = o => art(`house${o.c}`, 76, 52, 38, 46, () => {
  pill(8, 12, 60, 36, 16, '#f4faff'); pill(14, 6, 48, 12, 6, o.c);
  for (const x of [19, 57]) { orb(x, 28, 6, 7, '#2870b8'); orb(x, 28, 4, 5, '#40c0f0'); }
  orb(38, 36, 9, 10, '#2870b8'); orb(38, 38, 6, 8, '#1c98d8');
  pill(30, 45, 16, 5, 2, '#d8ecf8');
});
const treeArt = r => art(`tree${r}`, r * 2 + 10, r * 3 + 8, r + 5, r * 3 + 4, () => { R(r + 1, r * 3 + 3, 9, 1, 'rgba(10,60,120,0.3)'); leaf(r + 5, r * 3 + 3, r); });
const lampArt = () => art('lamp', 18, 44, 9, 40, () => { R(8, 12, 3, 28, '#e8f4ff'); R(10, 12, 1, 28, '#80b0d8'); orb(9, 8, 6, 6, '#a0f8e0'); pill(4, 38, 11, 5, 2, '#e8f4ff'); });
const padArt = () => art('pad', 90, 36, 45, 18, () => { orb(45, 18, 42, 14, '#f4faff'); orb(45, 17, 30, 8, '#30c0f0'); orb(45, 17, 22, 5, '#e8fcff'); });
const postArt = () => art('post', 26, 56, 13, 52, () => { pill(9, 14, 9, 40, 3, '#f4faff'); orb(13, 9, 8, 8, '#a0f8e0'); R(11, 24, 5, 2, '#30c0f0'); });
const domeArt = o => art(`dome${o.rx},${o.ry},${o.trees}`, o.rx * 2 + 16, o.ry + 22, o.rx + 8, o.ry + 12, () => {
  const cx = o.rx + 8, base = o.ry + 8;
  orb(cx, base, o.rx - 4, 6, '#58d028', false);
  for (let k = 0; k < o.trees; k++) leaf(Math.round(cx + (k - (o.trees - 1) / 2) * (o.rx * 1.6 / o.trees)), base - (k % 2) * 3, Math.round(o.ry * (0.15 + lot(k, o.rx) * 0.08)));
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
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y) / (r + 0.3); if (d <= 1) R(x + r + 1, y + r + 1, 1, 1, d > 0.75 ? 'rgba(255,255,255,0.8)' : 'rgba(210,250,255,0.2)'); }
  R(r * 0.5 + 1, r * 0.5 + 1, Math.max(1, r / 3), Math.max(1, r / 3), '#ffffff');
});
const puffArt = w => art(`puff${w}`, w * 2 + 6, w + 8, w + 3, w / 2 + 3, () => {
  const x = w + 3, y = w / 2 + 3, Q = [[-w * 0.6, 2, w * 0.35], [0, -w * 0.15, w * 0.5], [w * 0.55, 1, w * 0.4], [0, 4, w * 0.7]];
  shine((a, b) => Q.some(([dx, dy, r]) => ((a - x - dx) / r) ** 2 + ((b - y - dy) / (r * 0.55)) ** 2 <= 1), [x - w * 0.95, y - w * 0.45, x + w * 0.95, y + 4 + w * 0.4], '#eefaff', false);
});
const decorArt = o => art(`decor${o.style}${o.v}`, 56, 56, 28, 50, () => {
  const c = AQUAS[o.v];
  if (o.style === 'planter') {
    for (let k = 0; k < 5; k++) orb(12 + k * 8, 40 - (k % 2) * 3, 5, 5, '#48c82c');
    for (let k = 0; k < 6; k++) R(11 + k * 7, 35 + (k * 3) % 5, 2, 2, ['#ffffff', '#ff88c8', '#ffe060'][(k + o.v) % 3]);
    orb(28, 46, 22, 6, '#f4faff'); orb(28, 49, 14, 2, c);
  } else if (o.style === 'bench') {
    for (const x of [15, 41]) orb(x, 47, 3, 5, '#80a8d0');
    orb(28, 32, 19, 4, c); orb(28, 41, 22, 5, '#f4faff');
  } else if (o.style === 'column') {
    pill(21, 12, 14, 36, 6, c); for (let k = 0; k < 5; k++) R(25 + (k * 5) % 7, 42 - k * 6, 2, 2, '#ffffff');
    pill(17, 46, 22, 7, 3, '#f4faff'); pill(17, 8, 22, 7, 3, '#f4faff');
  } else {
    orb(28, 38, 18, 15, '#f4faff'); orb(28, 22, 23, 9, c); orb(28, 37, 12, 7, '#2870b8'); orb(28, 37, 10, 5, '#60d0f8');
    R(27, 4, 2, 8, '#e8f4ff'); orb(28, 5, 3, 3, '#a0f8e0');
  }
});
const stationArt = () => art('station', 120, 86, 60, 76, () => {
  orb(60, 52, 52, 24, '#f4faff'); orb(60, 30, 52, 20, '#40c8e8');
  orb(60, 62, 23, 19, '#1870b8'); orb(60, 63, 19, 16, '#60d8f8'); orb(52, 57, 4, 7, '#e0ffff');
  R(58, 0, 4, 12, '#e8f4ff'); orb(60, 6, 5, 5, '#ffe060');
  for (const x of [20, 100]) orb(x, 56, 6, 6, '#a0f8e0');
});
const kioskPostArt = () => art('cloudpost', 80, 76, 40, 68, () => {
  orb(40, 47, 28, 22, '#f4faff'); orb(40, 26, 34, 14, '#ff9840'); orb(40, 49, 17, 11, '#2870b8'); orb(40, 49, 14, 8, '#c8f4ff');
  orb(33, 52, 6, 4, '#ffc870'); orb(48, 50, 6, 5, '#ffc870');
  R(38, 0, 3, 14, '#e8f4ff'); R(41, 1, 12, 7, '#ff9840');
});
const stageArt = () => art('stage', 190, 96, 95, 84, () => {
  orb(95, 30, 86, 28, '#58d890'); R(10, 30, 172, 30, 'rgba(0,0,0,0)');
  for (const x of [14, 168]) pill(x, 26, 9, 56, 3, '#f4faff');
  pill(8, 66, 174, 20, 8, '#f4faff'); R(14, 74, 162, 2, '#30c0f0');
});
const telescopeArt = () => art('telescope', 44, 56, 22, 50, () => {
  R(20, 30, 4, 20, '#80a8d0'); pill(12, 46, 20, 7, 3, '#f4faff');
  slab([[6, 30], [34, 8], [40, 18], [12, 38]], '#48a8f8'); orb(37, 12, 6, 6, '#a0f8e0');
});
const pillarArt = () => art('pillar', 34, 66, 17, 58, () => { pill(9, 8, 16, 52, 6, '#f4faff'); pill(5, 52, 24, 10, 4, '#e8f4ff'); orb(17, 10, 9, 9, '#a0f8e0'); });
const archArt = () => art('arch', 370, 200, 185, 190, () => {
  const colours = ['#ff7080', '#ffa048', '#ffe058', '#68e860', '#48c8f8', '#9878f8'];
  for (let y = 0; y <= 190; y++) for (let x = 0; x < 370; x++) {
    const d = Math.hypot(x - 185, (y - 190) * 1.05), k = Math.floor((178 - d) / 5);
    if (k >= 0 && k < 6) R(x, y, 1, 1, clear(colours[k], 0.85));
    if (k === 0 && d > 176.5) R(x, y, 1, 1, '#ffffff');
  }
});
/** The fountain: a tall bowl and its falling water. */
function fountain(ctx, x, y, clock) {
  put(ctx, art('fountain', 60, 80, 30, 72, () => { orb(30, 70, 16, 6, '#e8f4ff'); pill(26, 24, 9, 46, 3, '#f4faff'); orb(30, 44, 16, 4, '#d8f0ff'); orb(30, 23, 10, 4, '#d8f0ff'); orb(30, 14, 5, 5, '#a0f8e0'); }), x, y);
  for (let k = 0; k < 40; k++) {
    const t = ((clock * 1.2 + k * 9) % 90) / 90, side = k % 2 ? 1 : -1, far = 40 + (k % 5) * 30;
    fill(ctx, x + side * far * t, y - 230 - 150 * t + 390 * t * t, P, P * 2, k % 3 ? '#ffffff' : '#b8f8ff');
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
function folk(ctx, x, y, k, clock) {
  const lift = P * (3 + Math.round(Math.sin(clock * 0.05 + k)));
  fill(ctx, x - 20, y - 2 * P, 40, 3 * P, 'rgba(10,60,120,0.2)');
  put(ctx, folkArt(k % 12), x, y - lift);
}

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
  for (let i = 0; i < 7; i++) put(ctx, puffArt(14 + (i % 3) * 7), wrap(i * 431 - cx * 0.2 + clock * 0.15, W + 300) - 150, wrap(i * 263 - cy * 0.2, H + 160) - 80);
  for (let i = 0; i < 12; i++) put(ctx, bubbleArt(3 + (i % 4) * 2), wrap(i * 173 - cx * 0.45 + Math.sin(clock * 0.02 + i) * 14, W + 80) - 40, wrap(i * 97 - cy * 0.45 - clock * 0.3, H + 80) - 40);
  ctx.globalAlpha = 1;
  ctx.imageSmoothingEnabled = smooth;
}

// ---- what passes by on the long way up ----
const whaleArt = () => art('whale', 170, 80, 85, 40, () => {
  slab([[120, 34], [160, 12], [154, 38], [164, 62], [122, 48]], '#5890e8');
  orb(74, 40, 62, 28, '#5890e8'); orb(74, 52, 46, 13, '#d8f0ff', false);
  R(30, 34, 5, 5, '#0c2458'); R(31, 35, 2, 2, '#ffffff'); R(18, 48, 28, 1, '#2858a8');
  slab([[70, 56], [96, 74], [92, 54]], '#4880d8');
});
const isletArt = () => art('islet', 110, 66, 55, 26, () => { slab([[8, 26], [102, 26], [76, 44], [56, 62], [34, 44]], '#b8d0e8'); orb(55, 24, 50, 10, '#f4faff'); orb(55, 22, 40, 6, '#58d028', false); leaf(28, 24, 8); leaf(80, 24, 6); R(52, 6, 3, 18, '#e8f4ff'); orb(53, 6, 5, 5, '#a0f8e0'); });
const balloonArt = v => art(`balloon${v}`, 50, 74, 25, 40, () => { orb(25, 24, 22, 23, ['#ff7890', '#ffb048', '#78d8ff'][v]); R(20, 4, 4, 40, 'rgba(255,255,255,0.55)'); for (const x of [13, 36]) R(x, 42, 1, 18, '#2870b8'); pill(14, 58, 23, 12, 4, '#f4faff'); });
const SCENERY = [];
for (let n = 0; n < 46; n++) {
  const u = 0.08 + n / 46 * 0.86, x = A.DOCK.x + (A.PORT.x - A.DOCK.x) * u, y = A.DOCK.y + (A.PORT.y - A.DOCK.y) * u;
  SCENERY.push({ x: x + (n % 2 ? 1 : -1) * (230 + lot(n, 4) * 190), y: y - 150, kind: n % 9 === 4 ? 'whale' : ['puff', 'balloon', 'islet', 'puff', 'ring'][n % 5], n });
}
function scenery(ctx, cx, cy, clock) {
  for (const s of SCENERY) {
    const x = s.x - cx + Math.sin(clock * 0.012 + s.n) * 30, y = s.y - cy + Math.sin(clock * 0.02 + s.n * 3) * 14;
    if (x < -500 || x > W + 500 || y < -300 || y > H + 300) continue;
    if (s.kind === 'whale') put(ctx, whaleArt(), x + Math.sin(clock * 0.004 + s.n) * 260, y);
    else if (s.kind === 'balloon') put(ctx, balloonArt(s.n % 3), x, y);
    else if (s.kind === 'islet') { put(ctx, isletArt(), x, y); folk(ctx, x + 60, y - 4, s.n, clock); }
    else if (s.kind === 'puff') put(ctx, puffArt(18 + (s.n % 3) * 8), x, y);
    else for (let k = 0; k < 7; k++) put(ctx, bubbleArt(3 + (k % 3) * 2), x + Math.cos(k * 0.9 + clock * 0.01) * 90, y + Math.sin(k * 0.9 + clock * 0.01) * 90);
  }
}

// ---- the deck itself, painted a square at a time ----
const SIZE = 60, SPAN = SIZE * P, HULL = 23; // dots, units, and how deep the hull hangs below the deck
const chunks = new Map();
function dotColour(x, y, i, j) {
  if (!A.onDeck(x, y)) {
    let d = 1;
    while (d <= HULL && !A.onDeck(x, y - d * P)) d++;
    if (d > HULL) return null;
    if (d === 1 || d === HULL) return '#2c6cb0';
    if (d < 4) return '#f4fcff';
    if (d < 5) return '#80b4e0';
    const port = Math.hypot(wrap(i, 12) - 6, d - 9);
    if (port < 3) return port < 2 ? '#d0ffff' : '#1c5c98';
    if (d === 15) return '#40f0f8';
    return d < 12 ? '#d4e6f6' : d < 18 ? '#b8d0ea' : '#98b4d8';
  }
  if (!A.onDeck(x, y + 9) || !A.onDeck(x - 9, y) || !A.onDeck(x + 9, y) || !A.onDeck(x, y - 9)) return '#2c6cb0';
  if (!A.onDeck(x, y + 34) || !A.onDeck(x - 34, y) || !A.onDeck(x + 34, y) || !A.onDeck(x, y - 34)) return !A.onDeck(x, y + 20) ? '#c8e0f4' : '#ffffff';
  const sector = DISTRICTS[districtAt(x + (noise(x, y, 420, 1) - 0.5) * 1900 + (noise(x, y, 90, 3) - 0.5) * 520 + (lot(i, j) - 0.5) * 120,
    y + (noise(x, y, 420, 2) - 0.5) * 1900 + (noise(x, y, 90, 4) - 0.5) * 520 + (lot(j, i) - 0.5) * 120)].key, look = LOOK[sector];
  const cell = A.cellAt(x, y);
  if (cell) {
    for (const w of cell.windows) {
      const d = ((x - w[0]) / w[2]) ** 2 + ((y - w[1]) / w[3]) ** 2;
      if (d <= 1) return d > 0.82 ? '#f4faff' : d > 0.74 ? '#68a8d8' : '#0c4c98';
      if (d <= 1.12) return '#8cbce0';
    }
    for (const p of cell.pools) {
      const d = ((x - p[0]) / p[2]) ** 2 + ((y - p[1]) / p[3]) ** 2;
      if (d <= 1) return d > 0.84 ? look.lawn[0] : d > 0.76 ? look.water[2] : noise(x * 0.45, y * 1.6, 110, 6) > 0.8 ? look.water[0] : y < p[1] - p[3] * 0.3 ? look.water[2] : look.water[3];
      if (d <= 1.14) return '#88b8dc';
    }
  }
  for (const base of A.CANALS) {
    if (Math.abs(y - base) > 700) continue;
    const bank = Math.abs(y - A.canalY(x, base)) - A.CANAL;
    if (A.onBridge(x, y) && bank < 34) {
      const r = roadAt(x, y);
      return bank > 22 ? look.water[2] : r.d < ROAD ? roadDot(sector, r.d, r.along, i, j) : floorDot(sector, x, y, i, j);
    }
    if (bank < 0) return bank > -12 ? look.water[0] : noise(x * 0.45, y * 1.6, 90, 5) > 0.74 ? look.water[1] : y < A.canalY(x, base) - 30 ? look.water[2] : look.water[3];
    if (bank < 24) return bank < 8 ? '#2c6cb0' : '#f4faff';
  }
  const road = roadAt(x, y);
  if (road.d < ROAD) return roadDot(sector, road.d, road.along, i, j);
  if (cell) {
    for (const l of cell.lawns) {
      const d = ((x - l[0]) / l[2]) ** 2 + ((y - l[1]) / l[3]) ** 2;
      if (d > 1.1) continue;
      const [kerb, edge, speck, fleck, tuft, high, low, mid] = look.lawn;
      if (d > 1) return kerb;
      if (d > 0.93) return edge;
      return noise(x, y, 230, 7) > 0.56 ? high : mid;
    }
    for (const w of [...cell.pools, ...cell.windows]) {
      const d = Math.sqrt(((x - w[0]) / w[2]) ** 2 + ((y - w[1]) / w[3]) ** 2);
      if (d > 1.2 && d < 1.27) return look.chart[1];
      if (d > 1.38 && d < 1.42) return look.lawn[0];
    }
  }
  return floorDot(sector, x, y, i, j);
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
    if (!k) known.set(col, k = hex(col));
    const o = (v * SIZE + u) * 4;
    img.data[o] = k[0]; img.data[o + 1] = k[1]; img.data[o + 2] = k[2]; img.data[o + 3] = 255;
    any = true;
  }
  g.putImageData(img, 0, 0);
  if (!any) c = null;
  if (chunks.size > 160) chunks.delete(chunks.keys().next().value);
  chunks.set(key, c);
  return c;
}

/** A fan seen from above (or face on): three bright arms winding round. */
function fan(ctx, x, y, rx, ry, turn, dark, step = P) {
  const n = Math.round(rx / step), m = Math.round(ry / step);
  for (let v = -m; v <= m; v++) for (let u = -n; u <= n; u++) {
    const a = u / n, b = v / m, d = Math.hypot(a, b);
    if (d > 1 || (((Math.atan2(b, a) + d * 2.4 - turn) / (Math.PI / 3)) % 1 + 1) % 1 > 0.42) continue;
    fill(ctx, x + u * step, y + v * step, step, step, d < 0.5 ? '#e0ffff' : dark);
  }
}
/** Where the deck's south edge is, at x. */
const edgeY = x => { let lo = A.CITY.y, hi = A.CITY.y + A.HH + 800; for (let n = 0; n < 20; n++) { const mid = (lo + hi) / 2; if (A.onDeck(x, mid)) lo = mid; else hi = mid; } return lo; };
const THRUSTERS = [];
for (let x = A.CITY.x - 17500; x <= A.CITY.x + 17500; x += 2500) THRUSTERS.push({ x, y: edgeY(x), w: 60 + (Math.abs(x - A.CITY.x) % 5000 ? 0 : 24) });
/** Under the deck: the thrusters with their jets. */
function engines(ctx, cx, cy, clock) {
  for (const { x, y, w } of THRUSTERS) {
    const sx = x - cx, sy = y - cy + 120, long = Math.round(w * S / P);
    if (sx < -200 || sx > W + 200 || sy < -500 || sy > H + 100) continue;
    for (let k = 0; k < long; k++) {
      const half = Math.max(1, Math.round((w / 2 - 6) * S / P * (1 - k / long) + Math.sin(k * 0.7 - clock * 0.4)));
      fill(ctx, sx - half * P, sy + 30 * S + k * P, half * 2 * P, P, k < long * 0.3 ? '#ffffff' : k < long * 0.65 ? 'rgba(130,250,255,0.85)' : 'rgba(60,190,255,0.55)');
    }
    put(ctx, art(`thruster${w}`, w + 8, 40, (w >> 1) + 4, 2, () => { slab([[4, 4], [w + 4, 4], [w - 4, 30], [12, 30]], '#b8d0e8'); pill(2, 1, w + 4, 8, 3, '#eef6ff'); R(14, 20, w - 20, 3, '#40e0f8'); }), sx, sy);
  }
}

/** The cable from the isles to the city, strung over the ground. */
export function cable(ctx, cx, cy) {
  const x0 = A.PORT.x, y0 = A.PORT.y - 140, x1 = A.DOCK.x, y1 = A.DOCK.y - 140;
  const t = v => (v - y0) / (y1 - y0), from = Math.max(0, Math.min(t(cy - 40), 1)), to = Math.max(0, Math.min(t(cy + H + 40), 1)), len = Math.hypot(x1 - x0, y1 - y0);
  for (let s = from * len; s < to * len; s += P) {
    const u = s / len, x = x0 + (x1 - x0) * u - cx, y = y0 + (y1 - y0) * u - cy;
    fill(ctx, x, y, P, P, '#2868a8');
    fill(ctx, x, y + P, P, P, '#e8fcff');
  }
}

/** The cells the screen touches, or comes near: `up` and `down` are how far past its edges to look. */
function* cells(cx, cy, side, up, down) {
  const i0 = Math.floor((cx - side - A.X0) / A.CELL), i1 = Math.floor((cx + W + side - A.X0) / A.CELL);
  const j0 = Math.floor((cy - up - A.Y0) / A.CELL), j1 = Math.floor((cy + H + down - A.Y0) / A.CELL);
  for (let j = Math.max(0, j0); j <= Math.min(A.ROWS - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(A.COLS - 1, i1); i++) yield A.CELLS[j * A.COLS + i];
}
const PADS = ['#ff7890', '#ffd048', '#58e878', '#58a8ff'];

/** What is drawn on the floor for each thing to do. */
function floorOf(ctx, s, cx, cy, clock, ws, me) {
  const x = s.x - cx, y = s.y - cy, g = me?.game?.id === s.id ? me.game : null;
  const spot = (sx, sy, rx, ry, c) => { for (let v = -ry; v <= ry; v += P) { const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (v / ry) ** 2)) / P) * P; fill(ctx, sx - half, sy + v, half * 2, P, c); } };
  if (s.kind === 'bounce') {
    const beat = Math.abs(Math.sin(clock * 0.08)) * 8;
    spot(x, y, 130, 76, '#2c6cb0'); spot(x, y - 6, 118, 66, '#f4faff'); spot(x, y - 10 - beat, 92, 50, '#ff70c0'); spot(x, y - 14 - beat, 54, 28, '#ffd0ec');
  } else if (s.kind === 'simon') {
    const show = g ? Math.floor((clock - g.start - 60) / 45) : -1, lit = g && show >= 0 && show < g.order.length && (clock - g.start - 60) % 45 < 30 ? g.order[show] : g?.on ?? -1;
    s.pads.forEach(([px, py], k) => { spot(px - cx, py - cy, 120, 90, '#2c6cb0'); spot(px - cx, py - cy - 6, 106, 78, k === lit ? '#ffffff' : PADS[k]); spot(px - cx, py - cy - 14, 62, 40, k === lit ? PADS[k] : '#ffffff'); spot(px - cx, py - cy - 12, 52, 32, PADS[k]); });
  } else if (s.kind === 'rush') {
    s.tiles.forEach(([px, py], n) => { const lit = g?.lit.includes(n); spot(px - cx, py - cy, 114, 100, '#2c6cb0'); spot(px - cx, py - cy - 6, 102, 88, lit ? '#80ff90' : '#d8f4ff'); spot(px - cx - 18, py - cy - 30, 52, 34, lit ? '#d8ffd8' : '#ffffff'); });
  } else if (s.kind === 'garden') {
    s.beds.forEach(([px, py], n) => {
      spot(px - cx, py - cy, 120, 80, '#f4faff'); spot(px - cx, py - cy - 4, 106, 68, '#8a5c40');
      const bloom = ws?.beds?.[`${s.id}.${n}`];
      for (let k = 0; k < 9; k++) {
        const fx = px - cx - 70 + (k % 3) * 70 + (k % 2) * 8, fy = py - cy - 34 + Math.floor(k / 3) * 30;
        fill(ctx, fx, fy - 8, P, 16, '#38a028');
        if (bloom) { const c = ['#ff70a8', '#ffd848', '#ffffff', '#a878ff'][(k + n) % 4]; fill(ctx, fx - 8, fy - 16, 20, 8, c); fill(ctx, fx - 4, fy - 20, 12, 16, c); fill(ctx, fx, fy - 16, P, P, '#ffffff'); } else fill(ctx, fx - 4, fy - 12, 12, 8, '#48b830');
      }
    });
  } else if (s.kind === 'feed' || s.kind === 'fish') {
    const p = s.kind === 'feed' ? s.pool : s.hole, fed = me?.fed?.id === s.id;
    if (s.kind === 'feed') for (let k = 0; k < 9; k++) {
      const a = clock * (fed ? 0.03 : 0.008) * (k % 2 ? 1 : -1) + k * 2.3, far = fed ? 0.35 : 0.45 + (k % 3) * 0.18, fx = p[0] - cx + Math.cos(a) * p[2] * far, fy = fed ? p[1] - cy + p[3] * 0.5 + Math.sin(a) * p[3] * 0.3 : p[1] - cy + Math.sin(a) * p[3] * far;
      fill(ctx, fx - 16, fy - 4, 32, 12, k % 3 ? '#ff9830' : '#f4faff'); fill(ctx, fx + (Math.sin(a) > 0 ? 16 : -28), fy - 8, 12, 20, '#ffc060');
    }
    if (g?.kind === 'fish') {
      const bite = clock >= g.bite, bx = p[0] - cx + Math.sin(clock * 0.05) * 16, by = p[1] - cy + (bite ? 12 + Math.sin(clock * 0.9) * 8 : Math.sin(clock * 0.1) * 4);
      for (let t = 0; t <= 1; t += 0.03) fill(ctx, x + (bx - x) * t, y - 40 + (by - y + 40) * t - Math.sin(t * Math.PI) * 50, P, P, '#e8fcff');
      put(ctx, bubbleArt(3), bx, by); fill(ctx, bx - 4, by - 4, 8, 8, '#ff5060');
      if (bite) { fill(ctx, bx - 6, by - 80, 12, 40, '#ffd030'); fill(ctx, bx - 6, by - 32, 12, 12, '#ffd030'); }
    }
  }
}

/** The ground of the city, under everyone. */
export function paintCity(ctx, cx, cy, clock, ws, viewer) {
  if (viewer?.ride) scenery(ctx, cx, cy, clock);
  const B = A.BOUNDS;
  if (cx + W < B.x0 || cx > B.x1 || cy > B.y1 + 600 || cy + H < B.y0 - 300) return;
  const smooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  engines(ctx, cx, cy, clock);
  const px = snap(cx), py = snap(cy);
  for (let j = Math.floor(cy / SPAN); j <= Math.floor((cy + H) / SPAN); j++) for (let i = Math.floor(cx / SPAN); i <= Math.floor((cx + W) / SPAN); i++) {
    const c = chunk(i, j);
    if (c) ctx.drawImage(c, i * SPAN - px, j * SPAN - py, SPAN, SPAN);
  }
  for (const cell of cells(cx, cy, 200, 200, 200)) {
    for (const [x, y, rx, ry] of cell.windows) {
      if (x + rx < cx || x - rx > cx + W || y + ry < cy || y - ry > cy + H) continue;
      fan(ctx, x - cx, y - cy, rx * 0.7, ry * 0.7, clock * 0.035, '#40e0f8', rx > 500 ? P * 2 : P);
      fill(ctx, x - cx - 20, y - cy - 8, 40, 16, '#ffffff');
    }
    for (const [x, y, rx, ry] of cell.pools) {
      if (x + rx < cx || x - rx > cx + W || y + ry < cy - 200 || y - ry > cy + H) continue;
      for (let k = 0; k < 6; k++) { const u = lot(k, x) - 0.5, v = lot(x, k) - 0.5; if ((clock + k * 23) % 90 < 45) fill(ctx, x + u * rx * 1.4 - cx, y + v * ry - cy, 16, P, 'rgba(255,255,255,0.85)'); }
    }
    if (cell.spot) floorOf(ctx, cell.spot, cx, cy, clock, ws, viewer);
  }
  ctx.imageSmoothingEnabled = smooth;
}

const theirs = sectorArt({ R, art, put, fill, P: S });
function thingArt(ctx, o, x, y, clock) {
  if (o.d !== 'harbour' && theirs(ctx, o, x, y, clock)) return;
  if (o.kind === 'tower') put(ctx, towerArt(o), x, y);
  else if (o.kind === 'house') put(ctx, houseArt(o), x, y);
  else if (o.kind === 'tree') put(ctx, treeArt(o.r), x, y);
  else if (o.kind === 'lamp') put(ctx, lampArt(), x, y);
  else if (o.kind === 'dome') put(ctx, domeArt(o), x, y);
  else if (o.kind === 'decor') put(ctx, decorArt(o), x, y);
  else if (o.kind === 'fountain') fountain(ctx, x, y, clock);
  else if (o.kind === 'station') put(ctx, stationArt(), x, y);
  else if (o.kind === 'post') put(ctx, kioskPostArt(), x, y);
  else if (o.kind === 'telescope') put(ctx, telescopeArt(), x, y);
  else if (o.kind === 'pillar') put(ctx, pillarArt(), x, y);
  else if (o.kind === 'arch') put(ctx, archArt(), x, y);
  else if (o.kind === 'stage') { put(ctx, stageArt(), x, y); for (let k = 0; k < 3; k++) folk(ctx, x - 140 + k * 140, y - 60, k * 4 + 1, clock); }
  else if (o.kind === 'turbine') {
    put(ctx, art('mast', 12, 92, 6, 90, () => { R(4, 2, 4, 88, '#f4fcff'); R(7, 2, 1, 88, '#80a8d0'); pill(1, 84, 10, 7, 2, '#e8f4ff'); }), x, y);
    for (let a = 0; a < 3; a++) for (let k = 2; k < 36; k++) {
      const t = clock * 0.03 + a * 2.094, half = k < 24 ? 2 : 1;
      fill(ctx, x + Math.cos(t) * k * P, y - 352 + Math.sin(t) * k * P, half * P, half * P, '#ffffff');
    }
    put(ctx, art('nub', 12, 12, 6, 6, () => orb(6, 6, 4, 4, '#58c0f8')), x, y - 348);
  } else if (o.kind === 'wheel') {
    const hx = x, hy = y - 480;
    for (const side of [-1, 1]) for (let t = 0; t <= 1; t += 0.02) fill(ctx, hx + side * 240 * t - 8, hy + 480 * t, 20, 20, '#e8f4ff');
    for (let a = 0; a < Math.PI * 2; a += 0.012) { fill(ctx, hx + Math.cos(a) * 470, hy + Math.sin(a) * 470, P * 3, P * 3, '#2c6cb0'); fill(ctx, hx + Math.cos(a) * 470, hy + Math.sin(a) * 470, P * 2, P * 2, '#f4faff'); }
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4 + clock * 0.006;
      for (let t = 0.06; t < 1; t += 0.035) fill(ctx, hx + Math.cos(a) * 470 * t, hy + Math.sin(a) * 470 * t, P * 2, P * 2, '#b8d8f0');
      put(ctx, bubbleArt(14), hx + Math.cos(a) * 470, hy + Math.sin(a) * 470);
    }
    put(ctx, art('axle', 30, 30, 15, 15, () => orb(15, 15, 12, 12, '#40c8e8')), hx, hy);
  }
}
function tube(ctx, cx, cy, [p, q, high]) {
  const x0 = Math.min(p.x, q.x) + p.w * 2, x1 = Math.max(p.x, q.x) - q.w * 2, a = p.x < q.x ? p : q, b = p.x < q.x ? q : p;
  for (let x = Math.max(x0, snap(cx - 8)); x < Math.min(x1, cx + W + 8); x += P) {
    const u = (x - x0) / (x1 - x0), ty = a.y + (b.y - a.y) * u - high * S + Math.sin(u * Math.PI) * 130 - cy, sx = x - cx;
    fill(ctx, sx, ty - P, P, P, '#1c78c8'); fill(ctx, sx, ty + 8 * P, P, P, '#1c78c8');
    fill(ctx, sx, ty, P, 8 * P, 'rgba(160,236,255,0.5)');
    fill(ctx, sx, ty + P, P, P, 'rgba(255,255,255,0.95)');
  }
}

/** Everything that stands on the deck, and whoever drifts about it, for the y-sort. */
export function standingCity(g, ws, cx, cy, clock, viewer) {
  const ctx = g.ctx, out = [], seen = (x, y, wide, tall) => x > cx - wide && x < cx + W + wide && y > cy - 60 && y < cy + H + tall;
  const add = (id, y, draw) => out.push({ id, y, draw: () => { const was = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; draw(); ctx.imageSmoothingEnabled = was; } });
  const dock = A.DOCK, me = viewer;
  if (seen(dock.x, dock.y, 300, 320)) add('dock', dock.y - 20, () => {
    put(ctx, padArt(), dock.x - cx, dock.y - cy);
    put(ctx, postArt(), dock.x - cx, dock.y - cy - 30);
    g.label('BUBBLE CAR TO THE SKY CITY', dock.x - cx, dock.y - cy - 240, 1, '#ffffff');
  });
  const B = A.BOUNDS;
  if (cx + W < B.x0 || cx > B.x1 || cy > B.y1 + 100 || cy + H < B.y0 - 100) return out;
  if (seen(A.PORT.x, A.PORT.y, 300, 320)) {
    add('port', A.PORT.y - 60, () => { put(ctx, padArt(), A.PORT.x - cx, A.PORT.y - cy); g.label('BUBBLE CAR DOWN', A.PORT.x - cx, A.PORT.y - cy + 70, 1, '#1860a8'); });
    add('portpost', A.PORT.y - 30, () => put(ctx, postArt(), A.PORT.x - cx, A.PORT.y - cy - 30));
  }
  for (const cell of cells(cx, cy, 900, 200, 1500)) {
    if (!cell.built) continue;
    for (const o of cell.objs) {
      const wide = o.kind === 'arch' || o.kind === 'dome' ? 800 : 620, tall = o.kind === 'tower' ? o.h * P + 100 : o.kind === 'wheel' ? 1100 : 900;
      if (seen(o.x, o.y, wide, tall)) add(`a${o.kind}${o.x},${o.y}`, o.y, () => thingArt(ctx, o, o.x - cx, o.y - cy, clock));
    }
    if (cell.tube) add(`tube${cell.i},${cell.j}`, Math.max(cell.tube[0].y, cell.tube[1].y) + 1, () => tube(ctx, cx, cy, cell.tube));
    const s = cell.spot;
    if (s && seen(s.x, s.y, 800, 400)) {
      if (s.kind === 'race') s.rings.forEach(([x, y], n) => add(`ring${s.id}.${n}`, y, () => {
        const run = me?.game?.id === s.id ? me.game : null, next = run?.next === n, done = run && n < run.next;
        for (let a = 0; a < Math.PI * 2; a += 0.07) fill(ctx, x - cx + Math.cos(a) * 80, y - cy - 110 + Math.sin(a) * 100, P * 3, P * 3, done ? '#80ff90' : next ? (clock % 20 < 10 ? '#ffe040' : '#ffb020') : '#f4faff');
        g.label(String(n + 1), x - cx, y - cy - 118, 2, next ? '#c06000' : '#1860a8');
      }));
      if (s.kind === 'pop') s.at.forEach(([x, y], n) => {
        const run = me?.game?.id === s.id ? me.game : null;
        if (run?.got.includes(n)) return;
        add(`pop${s.id}.${n}`, y, () => { fill(ctx, x - cx - 24, y - cy - 4, 48, 8, 'rgba(10,60,120,0.2)'); put(ctx, bubbleArt(run ? 12 : 8), x - cx, y - cy - 60 + Math.sin(clock * 0.05 + n) * 10); });
      });
      add(`sign${s.id}`, s.y - 1, () => {
        const name = s.kind === 'tube' ? s.name : A.NAMES[s.kind], won = ws.done?.[s.id];
        g.label(name, s.x - cx, s.y - cy + 30, 1, '#0c4890');
        if (won) { const sx = s.x - cx, sy = s.y - cy + 52; fill(ctx, sx - 4, sy - 12, 8, 24, '#ffb000'); fill(ctx, sx - 12, sy - 4, 24, 8, '#ffb000'); fill(ctx, sx - 4, sy - 4, 8, 8, '#fff0a0'); }
        if (s.kind === 'stage' && s.sung && clock - s.sung < 500) for (let k = 0; k < 8; k++) { const t = ((clock + k * 40) % 160) / 160, nx = s.x - cx - 180 + k * 52, ny = s.y - cy - 420 - t * 160; fill(ctx, nx, ny, 12, 12, '#7040d0'); fill(ctx, nx + 8, ny - 28, P, 32, '#7040d0'); }
      });
    }
    for (const w of cell.folk ?? []) {
      const f = A.walkerAt(w.n, clock);
      if (seen(f.x, f.y, 80, 160)) add(`cloudfolk${w.n}`, f.y, () => folk(ctx, f.x - cx, f.y - cy, w.n, clock));
    }
  }
  for (const m of A.MARKS) if (seen(m.x, m.y, 500, 300)) add(`sight${m.id}`, m.y - 1, () => {
    put(ctx, art('plaque', 34, 30, 17, 26, () => { pill(4, 4, 26, 16, 5, '#f4faff'); R(9, 9, 16, 2, '#2870b8'); R(9, 13, 12, 2, '#2870b8'); R(15, 20, 4, 7, '#80a8d0'); }), m.x - cx, m.y - cy);
    g.label(m.name, m.x - cx, m.y - cy + 30, 1, '#0c4890');
  });
  return out;
}

/** The glass bubble round whoever is on the cable or in the tube, and the bubbles that drift past. */
export function capsule(ctx, o, x, y) {
  const tubed = o.hop?.kind === 'tube';
  if (!o.ride && !tubed && o.hop?.kind !== 'wheel') return;
  const was = ctx.imageSmoothingEnabled, up = y - (o.lift ?? 0);
  ctx.imageSmoothingEnabled = false;
  put(ctx, art(o.ride ? 'capsule' : 'pod', 50, 58, 25, 34, () => {
    if (o.ride) { R(24, 0, 3, 9, '#e8f4ff'); pill(19, 0, 13, 6, 3, '#b8d0e8'); }
    for (let v = -23; v <= 23; v++) for (let u = -23; u <= 23; u++) { const d = Math.hypot(u, v) / 23.3; if (d > 1) continue; R(25 + u, 31 + v, 1, 1, d > 0.93 ? '#f4ffff' : d > 0.86 ? 'rgba(200,248,255,0.7)' : 'rgba(150,232,255,0.2)'); if (d > 0.66 && d < 0.8 && u < -4 && v < -6) R(25 + u, 31 + v, 1, 1, '#ffffff'); }
    pill(6, 45, 39, 11, 5, '#f4faff'); R(11, 49, 29, 2, '#30c0f0');
  }), x, up + 4);
  const b = o.ride ? A.rideBubble(o.ride.t) : null;
  if (b && !o.ride.popped?.includes(b.n)) {
    put(ctx, bubbleArt(11), x + b.x, up + b.y);
    if (b.near) { fill(ctx, x + b.x - 60, up + b.y - 4, 16, 8, '#ffe040'); fill(ctx, x + b.x + 44, up + b.y - 4, 16, 8, '#ffe040'); }
  }
  ctx.imageSmoothingEnabled = was;
}

/** The words at the top of the screen while something is going on. */
let inSector = null, since = 0;
export function cityHud(g, ws, me, clock) {
  if (me.y < A.SKYLINE && !me.ride) {
    const now = districtAt(me.x, me.y);
    if (now !== inSector) { inSector = now; since = clock; }
    if (clock - since < 150 && !me.game && !me.post) g.label(DISTRICTS[now].name, W / 2, 96, 3, '#ffffff');
  }
  const line = (text, y, c = '#ffffff') => { g.color(8, 40, 96, 210); g.fill(W / 2 - text.length * 6 - 10, y - 12, text.length * 12 + 20, 24); g.label(text, W / 2, y, 2, c); };
  const time = t => `${Math.floor(t / 3000)}:${String(Math.floor(t / 50) % 60).padStart(2, '0')}`;
  const game = me.game, s = game && A.SPOTS[game.id];
  if (me.ride) line(`${me.ride.down ? 'THE ISLES' : 'THE SKY CITY'} IN ${time(A.RIDE - me.ride.t)}    BUBBLES ${me.ride.popped?.length ?? 0}`, 96);
  else if (s && game.kind !== 'fish') {
    const left = Math.max(0, Math.ceil((game.end - clock) / 50));
    line(game.kind === 'race' ? `RING ${game.next + 1} OF ${s.rings.length}    ${left}S` : game.kind === 'pop' ? `BUBBLES ${game.got.length} OF ${s.at.length}    ${left}S`
      : game.kind === 'rush' ? `TILES ${game.lit.length} OF ${s.tiles.length}    ${left}S` : clock < game.start + 60 + game.order.length * 45 ? 'WATCH THE PADS' : `YOUR TURN  ${game.at} OF ${game.order.length}`, 96, '#ffe060');
  } else if (me.post && me.y < A.SKYLINE) {
    const to = A.SPOTS[me.post.to];
    line(`PARCEL: ${Math.round(Math.hypot(to.x - me.x, to.y - me.y) / 100)} PACES ${to.y < me.y - 1500 ? 'NORTH ' : to.y > me.y + 1500 ? 'SOUTH ' : ''}${to.x < me.x - 1500 ? 'WEST' : to.x > me.x + 1500 ? 'EAST' : ''}`, 96, '#ffc070');
  }
}

/** The city on the M sheet: the deck, its water, lanes and lawns, and where everything is. */
let sheet = null;
export function cityChart() {
  if (sheet) return sheet;
  const B = A.BOUNDS, s = 100, w = Math.ceil((B.x1 - B.x0) / s), h = Math.ceil((B.y1 - B.y0) / s);
  const c = canvas(w, h);
  pad = c.getContext('2d');
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = B.x0 + i * s + 50, y = B.y0 + j * s + 50;
    if (!A.onDeck(x, y)) continue;
    const cell = A.cellAt(x, y), inside = list => list.some(o => A.inOval(x, y, o)), look = LOOK[DISTRICTS[districtAt(x, y)].key];
    R(i, j, 1, 1, A.CANALS.some(b => Math.abs(y - A.canalY(x, b)) <= 70) ? '#30c0f0' : roadAt(x, y).d <= 90 ? look.chart[1] : cell && inside(cell.pools) ? '#30c0f0' : cell && inside(cell.windows) ? '#0c4c98' : cell && inside(cell.lawns) ? look.lawn[7] : look.chart[0]);
  }
  for (const cell of A.CELLS) for (const o of cell.objs) if (o.kind === 'tower' || o.kind === 'dome') { const i = Math.round((o.x - B.x0) / s), j = Math.round((o.y - B.y0) / s), r = o.kind === 'dome' ? (o.rx > 100 ? 6 : 3) : o.w > 90 ? 4 : 1; R(i - r, j - r, r * 2 + 1, r * 2 + 1, o.d !== 'harbour' && o.kind === 'tower' ? LOOK[o.d].chart[2] : o.c ?? '#80e0d0'); }
  return sheet = { picture: c, at: (x, y) => [(x - B.x0) / s, (y - B.y0) / s] };
}
