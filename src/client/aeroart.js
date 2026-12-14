// How the sky city over Stormloom looks (sim/aero.js): glossy, glassy and bright - white polished deck, green lawns,
// aqua glass - all in big square pixels, four to a dot. Every standing thing is painted once on a small canvas.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as A from '../sim/aero.js';

const P = 8; // one dot on screen: big and chunky
const S = 4; // the sketches below are measured in 4s, and thinned out to P as they are painted
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const tone = (h, to, k) => '#' + hex(h).map((v, i) => Math.round(v + (hex(to)[i] - v) * k).toString(16).padStart(2, '0')).join('');
const clear = (h, a) => `rgba(${hex(h).join(',')},${a})`;
const lot = (a, b) => { let h = Math.imul((a | 0) * 374761393 + (b | 0) * 668265263, 1274126177); h = Math.imul(h ^ (h >>> 13), 1911520717); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const wrap = (v, m) => ((v % m) + m) % m;
const snap = v => Math.round(v / P) * P;

/** Smooth lumpy noise, for lawns and water. */
function noise(x, y, size, salt = 0) {
  const u = x / size, v = y / size, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b);
  const at = (p, q) => lot(p + salt * 57, q - salt * 31);
  return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t;
}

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
  for (const x of [26, 90]) slab([[x, 76], [x + 1, 30], [x + 5, 30], [x + 6, 76]], '#f4faff', false);
  slab([[32, 34], [90, 34], [90, 62], [32, 62]], '#a8e8f8', false); R(36, 38, 4, 20, '#f4ffff'); R(32, 62, 58, 4, '#20a8e0');
  slab([[6, 30], [18, 12], [114, 4], [110, 22]], '#20b8e0', false); R(16, 24, 92, 3, '#ffffff');
  slab([[52, 0], [72, -2], [72, 12], [52, 14]], '#ffc830', false);
});
const kioskPostArt = () => art('cloudpost', 80, 76, 40, 68, () => {
  orb(40, 47, 28, 22, '#f4faff'); orb(40, 26, 34, 14, '#ff9840'); orb(40, 49, 17, 11, '#2870b8'); orb(40, 49, 14, 8, '#c8f4ff');
  orb(33, 52, 6, 4, '#ffc870'); orb(48, 50, 6, 5, '#ffc870');
  R(38, 0, 3, 14, '#e8f4ff'); R(41, 1, 12, 7, '#ff9840');
});
const stageArt = () => art('stage', 190, 96, 95, 84, () => {
  slab([[20, 66], [24, 26], [166, 26], [170, 66]], '#c8f0f8', false); for (let x = 44; x < 160; x += 24) R(x, 30, 3, 36, '#ffffff');
  slab([[4, 30], [40, 4], [150, 4], [186, 30]], '#38c868', false); R(8, 27, 176, 4, '#ffffff');
  for (const x of [12, 170]) slab([[x, 82], [x + 1, 30], [x + 7, 30], [x + 8, 82]], '#f4faff', false);
  slab([[4, 82], [14, 66], [176, 66], [186, 82]], '#f4faff', false); R(14, 74, 162, 2, '#30c0f0');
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

// ---- the deck itself, painted a square at a time: grass, water, white paving and glassy paths ----
const SIZE = 60, SPAN = SIZE * P, HULL = 23; // dots, units, and how deep the hull hangs below the deck
const chunks = new Map();
const PAVE = A.CENTRES;
/** How far out from the middle of an eight-cornered square: 1 is its edge. */
const corner = (x, y, [cx, cy, a, b]) => { const u = Math.abs(x - cx) / a, v = Math.abs(y - cy) / b; return Math.max(u, v, (u + v) / 1.45); };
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
  if (!A.onDeck(x, y + 16) || !A.onDeck(x - 16, y) || !A.onDeck(x + 16, y) || !A.onDeck(x, y - 16)) return '#2c6cb0';
  if (!A.onDeck(x, y + 56) || !A.onDeck(x - 56, y) || !A.onDeck(x + 56, y) || !A.onDeck(x, y - 56)) return '#ffffff';
  const road = A.roadFar(x, y);
  if (road < A.ROAD) return road > A.ROAD - 9 ? '#38a0e0' : road > A.ROAD - 18 ? '#ffffff' : road < 7 ? '#ffffff' : noise(x, y, 170, 2) > 0.62 ? '#e8fcff' : '#bcecff';
  let water = 0, rim = -999;
  for (const p of A.POOLS) {
    const d = Math.sqrt(((x - p[0]) / p[2]) ** 2 + ((y - p[1]) / p[3]) ** 2), px = (1 - d) * Math.min(p[2], p[3]);
    water = Math.max(water, px);
    rim = Math.max(rim, px);
  }
  if (water > 0) {
    if (water < 9) return '#e8ffff';
    const ripple = noise(x * 0.5, y * 1.7, 110, 6);
    return ripple > 0.74 ? '#a8f4ff' : ripple < 0.22 ? '#0878d0' : water < 40 ? '#48d0f0' : '#10a0e8';
  }
  if (rim > -20) return '#ffffff';
  if (rim > -36) return '#78c8e8';
  for (const p of PAVE) {
    const d = corner(x, y, p);
    if (d > 1.07) continue;
    if (d > 1) return '#58b838';
    if (d > 0.95) return '#ffffff';
    const ring = wrap(d * 4.2, 1);
    return ring < 0.1 ? '#b4e0f8' : ring < 0.5 ? '#f4fbff' : '#e4f4fc';
  }
  // the lawns: soft rolling light and shade, with a daisy now and then
  const h = lot(i, j);
  if (h < 0.0025) return '#ffffff';
  if (h < 0.004) return '#fff060';
  const roll = noise(x, y * 1.6, 520, 7) + noise(x, y, 130, 8) * 0.18;
  return roll > 0.74 ? '#a0ec48' : roll > 0.58 ? '#7cdc38' : roll > 0.36 ? '#5cca30' : '#48b62c';
}
function chunk(cx, cy) {
  const key = `${cx},${cy}`;
  let c = chunks.get(key);
  if (c !== undefined) return c;
  c = canvas(SIZE, SIZE);
  const g = c.getContext('2d'), img = g.createImageData(SIZE, SIZE), known = new Map();
  let any = false;
  for (let v = 0; v < SIZE; v++) for (let u = 0; u < SIZE; u++) {
    const i = cx * SIZE + u, j = cy * SIZE + v, col = dotColour(i * P + P / 2, j * P + P / 2, i, j);
    if (!col) continue;
    let k = known.get(col);
    if (!k) known.set(col, k = hex(col));
    const o = (v * SIZE + u) * 4;
    img.data[o] = k[0]; img.data[o + 1] = k[1]; img.data[o + 2] = k[2]; img.data[o + 3] = 255;
    any = true;
  }
  g.putImageData(img, 0, 0);
  if (!any) c = null;
  if (chunks.size > 200) chunks.delete(chunks.keys().next().value);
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
const edgeY = x => { let lo = A.CITY.y, hi = A.CITY.y + A.HH + 500; for (let n = 0; n < 20; n++) { const mid = (lo + hi) / 2; if (A.onDeck(x, mid)) lo = mid; else hi = mid; } return lo; };
const THRUSTERS = [];
for (let x = A.CITY.x - 1800; x <= A.CITY.x + 1800; x += 600) THRUSTERS.push({ x, y: edgeY(x), w: 60 + (Math.abs(x - A.CITY.x) % 1200 ? 0 : 24) });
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

/** The ground of the city, under everyone. Indoors it is the room instead. */
export function paintCity(ctx, cx, cy, clock, ws, viewer) {
  if (viewer?.ride) scenery(ctx, cx, cy, clock);
  const smooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  const mid = [cx + W / 2, cy + H / 2], room = cy > A.CITY.y + 4000 && cy < A.SKYLINE ? A.roomAt(...mid) : null;
  if (room) { paintRoom(ctx, room, cx, cy, clock); ctx.imageSmoothingEnabled = smooth; return; }
  const B = A.BOUNDS;
  if (cx + W < B.x0 || cx > B.x1 || cy > B.y1 + 600 || cy + H < B.y0 - 300) { ctx.imageSmoothingEnabled = smooth; return; }
  engines(ctx, cx, cy, clock);
  const px = snap(cx), py = snap(cy);
  for (let j = Math.floor(cy / SPAN); j <= Math.floor((cy + H) / SPAN); j++) for (let i = Math.floor(cx / SPAN); i <= Math.floor((cx + W) / SPAN); i++) {
    const c = chunk(i, j);
    if (c) ctx.drawImage(c, i * SPAN - px, j * SPAN - py, SPAN, SPAN);
  }
  for (const [x, y, rx, ry] of A.POOLS) { // glints on the water
    if (x + rx < cx || x - rx > cx + W || y + ry < cy || y - ry > cy + H) continue;
    for (let k = 0; k < 8; k++) { const u = lot(k, x) - 0.5, v = lot(x, k) - 0.5; if ((clock + k * 23) % 90 < 45) fill(ctx, x + u * rx * 1.4 - cx, y + v * ry - cy, 24, P, '#ffffff'); }
  }
  for (const s of A.SPOTS) if (Math.abs(s.x - cx - W / 2) < 1500 && Math.abs(s.y - cy - H / 2) < 1200) floorOf(ctx, s, cx, cy, clock, ws, viewer);
  for (const r of A.ROOMS) { // the glow on each doorstep
    const d = r.door ? [r.door.x, r.door.y + 40] : [A.FALL.x, A.FALL.y + 40];
    if (!r.door) continue;
    const w = 40 + Math.round(Math.sin(clock * 0.06 + r.k) * 2) * P;
    fill(ctx, d[0] - cx - w, d[1] - cy, w * 2, P, '#ffffff'); fill(ctx, d[0] - cx - w + 16, d[1] - cy + P, w * 2 - 32, P, '#a0f8ff');
  }
  ctx.imageSmoothingEnabled = smooth;
}

// ---- indoors: a bright bubble of a room, with windows full of sky ----
const rooms = new Map();
function roomPicture(r) {
  let c = rooms.get(r.key);
  if (c) return c;
  const hw = A.ROOM_W / P, hh = A.ROOM_H / P, w = hw * 2 + 20, h = hh * 2 + 30;
  c = canvas(Math.ceil(w), Math.ceil(h));
  pad = c.getContext('2d');
  const mx = w / 2, my = h / 2 + 4, wallH = 24;
  const inside = (x, y, grow) => (Math.abs(x - mx) / (hw + grow)) ** 4 + (Math.abs(y - my) / (hh + grow)) ** 4 <= 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!inside(x, y, 6)) continue;
    if (!inside(x, y, 3)) R(x, y, 1, 1, '#2c6cb0');
    else if (!inside(x, y, 0)) R(x, y, 1, 1, '#ffffff');
    else if (y < my - hh + wallH) R(x, y, 1, 1, y > my - hh + wallH - 3 ? '#ffffff' : y < my - hh + 8 ? tone(r.wall, '#ffffff', 0.35) : r.wall);
    else {
      const ring = wrap(Math.hypot((x - mx) / hw, (y - my) / hh) * 3.4, 1);
      R(x, y, 1, 1, ring < 0.09 ? '#ffffff' : ring < 0.5 ? r.floor : tone(r.floor, '#ffffff', 0.45));
    }
  }
  for (const u of r.key === 'grotto' ? [] : [-0.62, -0.21, 0.21, 0.62]) { // round windows: sky, hill and a shine
    const wx = Math.round(mx + u * hw), wy = Math.round(my - hh + 12);
    orb(wx, wy, 9, 8, '#ffffff', false); orb(wx, wy, 7, 6, '#58b8f8', false);
    for (let x = -6; x <= 6; x++) { const top = Math.round(2 + Math.sin(x / 3 + u * 9) * 1.4); R(wx + x, wy + top, 1, Math.max(0, 5 - top - Math.floor(Math.abs(x) / 4)), '#58d030'); }
    R(wx - 4, wy - 4, 3, 2, '#ffffff'); R(wx - 1, wy - 3, 1, 1, '#ffffff');
  }
  orb(Math.round(mx), Math.round(my + hh - 6), 12, 5, '#40c8e8'); orb(Math.round(mx), Math.round(my + hh - 6), 8, 3, '#e8fcff', false);
  c.ox = mx * P; c.oy = my * P;
  rooms.set(r.key, c);
  return c;
}
function paintRoom(ctx, r, cx, cy, clock) {
  fill(ctx, -P, -P, W + P * 2, H + P * 2, r.key === 'grotto' ? '#082038' : '#0c3c80');
  for (let k = 0; k < 14; k++) put(ctx, bubbleArt(3 + (k % 3) * 2), wrap(k * 211 + Math.sin(clock * 0.02 + k) * 20, W), wrap(k * 137 - clock * 0.6, H + 60) - 30);
  const c = roomPicture(r);
  ctx.drawImage(c, snap(r.x - c.ox - cx), snap(r.y - c.oy - cy), c.width * P, c.height * P);
}

/** What stands in a room. */
function furniture(ctx, o, x, y, clock) {
  const still = (w, h, ax, ay, draw) => put(ctx, art(`in.${o.kind}`, w, h, ax, ay, draw), x, y);
  if (o.kind === 'counter') still(130, 60, 65, 52, () => { pill(8, 22, 114, 32, 15, '#f4faff'); pill(4, 16, 122, 11, 5, '#48c8e8'); orb(30, 12, 6, 6, '#ff88c8'); orb(46, 11, 4, 5, '#a0f8e0'); orb(98, 12, 7, 6, '#ffd048'); });
  else if (o.kind === 'cup') still(44, 66, 22, 60, () => { pill(8, 16, 28, 46, 11, '#c8f4ff'); pill(11, 30, 22, 29, 9, '#e0a860'); for (let k = 0; k < 9; k++) orb(15 + (k % 3) * 7, 46 + Math.floor(k / 3) * 4, 2, 2, '#402818'); pill(6, 12, 32, 8, 3, '#ff88c8'); R(24, 0, 4, 14, '#48d890'); });
  else if (o.kind === 'table') still(50, 40, 25, 34, () => { orb(25, 32, 9, 4, '#80a8d0'); R(23, 20, 4, 12, '#f4faff'); orb(25, 18, 22, 8, '#f4faff'); orb(18, 13, 4, 4, '#48c8f8'); orb(30, 14, 3, 3, '#ff88c8'); });
  else if (o.kind === 'plant') still(30, 56, 15, 50, () => { orb(15, 46, 9, 7, '#f4faff'); for (const [a, b, r] of [[15, 30, 9], [8, 22, 6], [22, 20, 7], [15, 12, 6]]) orb(a, b, r, r, '#48c82c'); });
  else if (o.kind === 'shelf') still(84, 60, 42, 52, () => { pill(4, 6, 76, 48, 14, '#f4faff'); for (const y2 of [22, 40]) { pill(8, y2, 68, 4, 2, '#48c8e8'); for (let k = 0; k < 6; k++) orb(16 + k * 11, y2 - 5, 4, 4, ['#ff88c8', '#ffd048', '#58e878', '#58a8ff', '#a878ff', '#ff9840'][(k + y2) % 6]); } });
  else if (o.kind === 'balloons') { still(40, 76, 20, 70, () => { for (const [a, b, c] of [[12, 18, '#ff7890'], [28, 14, '#58a8ff'], [20, 30, '#ffd048']]) { R(a, b, 1, 68 - b, '#f4faff'); orb(a, b, 9, 11, c); } orb(20, 68, 7, 4, '#f4faff'); }); }
  else if (o.kind === 'parcels') still(50, 48, 25, 42, () => { for (const [a, b, r, c] of [[14, 32, 11, '#e8a860'], [35, 34, 10, '#f0b870'], [25, 16, 9, '#e0985c']]) { orb(a, b, r, r - 1, c); R(a - 1, b - r + 2, 3, r * 2 - 3, '#f04860'); R(a - r + 2, b - 1, r * 2 - 3, 3, '#f04860'); } });
  else if (o.kind === 'bed') still(66, 44, 33, 38, () => { pill(4, 16, 58, 24, 11, '#f4faff'); pill(22, 12, 38, 24, 11, '#48a8f8'); orb(15, 19, 9, 6, '#ffffff'); });
  else if (o.kind === 'crystal') still(40, 60, 20, 52, () => { orb(20, 50, 16, 6, '#b8d0e8'); for (const [a, t, hw] of [[11, 26, 5], [29, 22, 4], [20, 6, 7]]) slab([[a - hw, 50], [a - hw, t + 8], [a, t], [a + hw, t + 8], [a + hw, 50]], a === 20 ? '#80e8ff' : '#c8a0ff'); });
  else if (o.kind === 'tree') put(ctx, greenArt(16, (Math.round(o.x) % 3 + 3) % 3), x, y);
  else if (o.kind === 'globe') { still(50, 66, 25, 58, () => { pill(14, 50, 22, 10, 4, '#f4faff'); R(23, 40, 4, 12, '#80a8d0'); orb(25, 24, 20, 20, '#30a8f0'); orb(18, 20, 7, 6, '#58d030', false); orb(32, 30, 6, 5, '#58d030', false); }); }
  else if (o.kind === 'telescope') put(ctx, telescopeArt(), x, y);
  else if (o.kind === 'pond') {
    put(ctx, art('in.pond', 80, 48, 40, 24, () => { orb(40, 24, 37, 21, '#f4faff'); orb(40, 24, 32, 17, '#20b0f0', false); }), x, y);
    for (let k = 0; k < 4; k++) { const a = clock * 0.012 + k * 1.6; fill(ctx, x + Math.cos(a) * 90, y + Math.sin(a) * 44, 32, 16, k % 2 ? '#ff9830' : '#ffffff'); fill(ctx, x + Math.cos(a) * 90 - Math.sign(-Math.sin(a)) * 16, y + Math.sin(a) * 44, 8, 16, '#ffc060'); }
  } else if (o.kind === 'tank') {
    put(ctx, art('in.tank', 90, 70, 45, 62, () => { pill(4, 44, 82, 20, 8, '#f4faff'); pill(8, 4, 74, 44, 16, '#48c8f8'); orb(20, 40, 5, 4, '#58d030'); orb(70, 39, 6, 5, '#58d030'); }), x, y);
    for (let k = 0; k < 4; k++) { const t = Math.sin(clock * 0.02 + k * 1.9 + o.x), fx = x + t * 100, fy = y - 190 + k * 30; fill(ctx, fx, fy, 24, 16, ['#ff9830', '#ffe048', '#ff70c0', '#ffffff'][k]); fill(ctx, fx + (Math.cos(clock * 0.02 + k * 1.9 + o.x) > 0 ? -8 : 24), fy, 8, 16, '#ffc060'); }
  } else if (o.kind === 'fan') {
    put(ctx, art('in.fanframe', 110, 70, 55, 35, () => { orb(55, 35, 52, 32, '#f4faff'); orb(55, 35, 46, 27, '#0c4c98', false); }), x, y - 100);
    fan(ctx, x, y - 100, 170, 100, clock * 0.035, '#40e0f8', P);
    fill(ctx, x - 16, y - 108, 32, 16, '#ffffff');
  } else if (o.kind === 'keeper') folk(ctx, x, y, Math.round(Math.abs(o.x) / 100), clock);
}

// ---- the things outdoors ----
// ---- the buildings: straight white walls, pitched and stepped roofs, tall blue glass ----
const flat = (Q, c) => slab(Q, c, false);
/** A pane of glass: white frame, sky in the top of it, and a streak of light across. */
function glass(x, y, w, h) {
  R(x - 2, y - 2, w + 4, h + 4, '#ffffff');
  R(x, y, w, h, '#1c78c8');
  R(x, y, w, Math.round(h * 0.45), '#48b0f0');
  for (let k = 0; k < Math.min(w, h); k += 1) R(x + k, y + Math.min(w, h) - 2 - k, 2, 2, '#c8f4ff');
}
/** Walls that lean in a touch as they rise, on a pale stone foot. */
function walls(x, b, hw, h, c = '#f4faff') {
  flat([[x - hw, b], [x - hw + 3, b - h], [x + hw - 3, b - h], [x + hw, b]], c);
  R(x - hw - 2, b - 6, hw * 2 + 4, 6, '#a8d0f0');
}
function door(x, b) {
  flat([[x - 11, b], [x - 11, b - 24], [x - 6, b - 30], [x + 6, b - 30], [x + 11, b - 24], [x + 11, b]], '#ffffff');
  R(x - 7, b - 22, 14, 22, '#1870b8'); R(x - 5, b - 20, 4, 18, '#88e0ff'); R(x + 3, b - 12, 2, 4, '#ffe060');
}
/** A striped shop blind. */
function awning(x, y, hw, c) {
  flat([[x - hw - 4, y + 10], [x - hw + 4, y - 4], [x + hw - 4, y - 4], [x + hw + 4, y + 10]], c);
  for (let k = -hw + 8; k < hw - 6; k += 18) slab([[x + k + 2, y - 2], [x + k + 8, y - 2], [x + k + 6, y + 8], [x + k - 2, y + 8]], '#ffffff', false);
}
const rows = (x, b, hw, from, n, step, cols, w = 12, h = 18) => {
  for (let j = 0; j < n; j++) for (let i = 0; i < cols; i++) glass(Math.round(x - hw + (hw * 2) * (i + 0.5) / cols - w / 2), b - from - j * step - h, w, h);
};
const greens = (x, y, hw) => { for (let k = -hw + 6; k < hw - 4; k += 11) orb(x + k, y - 4 - (k & 2), 6, 5, k % 3 ? '#44c430' : '#78dc38'); };
const ROOF = {
  gable(x, y, hw, c) { flat([[x - hw - 8, y + 5], [x - 4, y - 30], [x + 4, y - 30], [x + hw + 8, y + 5]], c); R(x - hw - 6, y + 3, hw * 2 + 12, 4, '#ffffff'); glass(x - 6, y - 14, 12, 10); },
  mansard(x, y, hw, c) { flat([[x - hw - 6, y + 3], [x - hw + 10, y - 26], [x + hw - 10, y - 26], [x + hw + 6, y + 3]], c); R(x - hw + 10, y - 28, hw * 2 - 20, 4, '#ffffff'); for (const s of [-1, 1]) { const u = x + s * hw * 0.45; flat([[u - 11, y - 8], [u, y - 20], [u + 11, y - 8]], '#ffffff'); glass(u - 5, y - 8, 10, 9); } R(x - hw - 6, y + 1, hw * 2 + 12, 4, '#ffffff'); },
  shed(x, y, hw, c) { flat([[x - hw + 2, y + 2], [x + hw - 2, y - 24], [x + hw - 2, y + 2]], '#e4f2fc'); flat([[x - hw - 8, y + 4], [x + hw + 8, y - 30], [x + hw + 8, y - 20], [x - hw - 8, y + 13]], c); for (let k = 0; k < 4; k++) R(x - hw + 12 + k * (hw / 2), y - 1 - k * 6, 10, 2, '#e0ffff'); },
};
function house(x, b, hw, h, roof, c, floors, cols) {
  walls(x, b, hw, h);
  rows(x, b, hw - 4, 42, floors, 30, cols);
  R(x - hw, b - 38, hw * 2, 4, c);
  glass(x - hw + 8, b - 28, 18, 20); glass(x + hw - 26, b - 28, 18, 20);
  door(x, b);
  ROOF[roof](x, b - h, hw, c);
}
/** A tall glass block with its top cut on the slant. */
function office(x, b, hw, h, c) {
  flat([[x - hw, b], [x - hw + 5, b - h], [x + hw - 5, b - h - 28], [x + hw, b]], c);
  for (let y = b - 44; y > b - h + 4; y -= 18) { R(x - hw + 4, y, hw * 2 - 8, 2, '#e8ffff'); R(x - hw + 4, y + 2, hw * 2 - 8, 2, tone(c, '#0c3478', 0.25)); }
  for (let k = -hw + 18; k < hw - 8; k += 18) R(x + k, b - h + 6, 2, h - 44, '#c8f0ff');
  for (let k = 0; k < hw; k++) { R(x - hw + 8 + k, b - h + 40 - k, 4, 2, '#f0ffff'); R(x - hw + 8 + k, b - h + 56 - k, 2, 2, '#f0ffff'); }
  slab([[x - hw + 1, b - h + 2], [x + hw - 1, b - h - 30], [x + hw - 1, b - h - 22], [x - hw + 1, b - h + 10]], '#ffffff', false);
  walls(x, b, hw + 4, 34); glass(x - hw + 4, b - 28, 18, 20); glass(x + hw - 22, b - 28, 18, 20); door(x, b);
}
/** Stepped back floor by floor, with a garden on every step. */
function terrace(x, b, hw, c) {
  walls(x, b, hw, 48); rows(x, b, hw - 4, 24, 1, 30, 1, 14, 16); glass(x - hw + 8, b - 30, 18, 18); glass(x + hw - 26, b - 30, 18, 18);
  R(x - hw - 4, b - 52, hw * 2 + 8, 6, c); greens(x, b - 52, hw);
  flat([[x - hw + 12, b - 54], [x - hw + 14, b - 96], [x + hw - 14, b - 96], [x + hw - 12, b - 54]], '#f4faff'); rows(x, b, hw - 16, 64, 1, 30, 3);
  R(x - hw + 8, b - 100, hw * 2 - 16, 6, c); greens(x, b - 100, hw - 14);
  flat([[x - hw + 24, b - 102], [x - hw + 26, b - 138], [x + hw - 26, b - 138], [x + hw - 24, b - 102]], '#f4faff'); rows(x, b, hw - 28, 110, 1, 30, 2);
  ROOF.shed(x, b - 138, hw - 24, c);
  door(x, b);
}
const sign = (x, y, draw) => { flat([[x - 18, y], [x - 18, y - 22], [x - 12, y - 28], [x + 12, y - 28], [x + 18, y - 22], [x + 18, y]], '#ffffff'); draw(x, y - 14); };
/** A shop: two floors, a blind over the window and its mark on the roof. */
function shop(x, b, c, roof, mark) {
  walls(x, b, 42, 84);
  rows(x, b, 36, 50, 1, 30, 3, 16, 22);
  glass(x - 36, b - 30, 22, 24); glass(x + 14, b - 30, 22, 24);
  door(x, b);
  awning(x, b - 40, 42, c);
  ROOF[roof](x, b - 84, 42, c);
  sign(x, b - (roof === 'shed' ? 108 : 110), mark);
}
const HOUSES = {
  tea: (x, b) => shop(x, b, '#ff68a8', 'mansard', (u, v) => { flat([[u - 8, v - 7], [u + 8, v - 7], [u + 5, v + 10], [u - 5, v + 10]], '#f0c080'); for (let k = -1; k <= 1; k++) R(u + k * 4 - 1, v + 5, 2, 2, '#503018'); R(u + 2, v - 15, 3, 10, '#38c868'); }),
  toy: (x, b) => shop(x, b, '#9878f8', 'gable', (u, v) => { flat([[u, v - 12], [u + 10, v], [u, v + 12], [u - 10, v]], '#ffc830'); R(u - 1, v - 10, 2, 20, '#ff68a8'); R(u - 8, v - 1, 16, 2, '#ff68a8'); }),
  fish: (x, b) => shop(x, b, '#3890f0', 'mansard', (u, v) => { flat([[u - 9, v], [u - 2, v - 7], [u + 7, v], [u - 2, v + 7]], '#ff9830'); flat([[u + 5, v], [u + 13, v - 7], [u + 13, v + 7]], '#ff9830'); R(u - 4, v - 2, 2, 2, '#402010'); }),
  post: (x, b) => shop(x, b, '#ff9830', 'gable', (u, v) => { flat([[u - 11, v - 7], [u + 11, v - 7], [u + 11, v + 8], [u - 11, v + 8]], '#fff0d0'); slab([[u - 11, v - 7], [u + 11, v - 7], [u, v + 2]], '#ff9830', false); }),
  gable0: (x, b) => house(x, b, 34, 104, 'gable', '#38c868', 2, 2),
  gable1: (x, b) => house(x, b, 36, 76, 'gable', '#ff68a8', 1, 2),
  mansard0: (x, b) => house(x, b, 40, 104, 'mansard', '#20b8e0', 2, 3),
  mansard1: (x, b) => house(x, b, 36, 134, 'mansard', '#9878f8', 3, 2),
  shed0: (x, b) => house(x, b, 36, 92, 'shed', '#3890f0', 2, 2),
  shed1: (x, b) => house(x, b, 34, 122, 'shed', '#38c868', 3, 2),
  step0: (x, b) => terrace(x, b, 44, '#20b8e0'),
  step1: (x, b) => terrace(x, b, 44, '#38c868'),
  glass0: (x, b) => office(x, b, 32, 180, '#30a8e8'),
  glass1: (x, b) => office(x, b, 30, 150, '#28c0b0'),
  first(x, b) {
    walls(x, b, 52, 70); rows(x, b, 46, 40, 1, 30, 4, 12, 20); glass(x - 44, b - 30, 22, 22); glass(x + 22, b - 30, 22, 22); R(x - 58, b - 76, 116, 8, '#20b8e0');
    for (const [y, hw, tall, c] of [[78, 36, 76, '#48b0f0'], [160, 26, 62, '#30c8d0'], [228, 16, 44, '#48d890']]) {
      flat([[x - hw, b - y], [x - hw + 5, b - y - tall], [x + hw - 5, b - y - tall], [x + hw, b - y]], c);
      for (let k = -hw + 10; k < hw - 6; k += 12) R(x + k, b - y - tall + 4, 2, tall - 8, '#e0fcff');
      flat([[x - hw - 6, b - y - tall], [x - hw, b - y - tall - 8], [x + hw, b - y - tall - 8], [x + hw + 6, b - y - tall]], '#ffffff');
    }
    flat([[x - 10, b - 280], [x - 2, b - 330], [x + 2, b - 330], [x + 10, b - 280]], '#f4faff');
    flat([[x, b - 344], [x + 7, b - 334], [x, b - 324], [x - 7, b - 334]], '#80ffd0');
    door(x, b);
  },
  engine(x, b) {
    walls(x, b, 52, 100);
    flat([[x - 62, b - 96], [x, b - 140], [x + 62, b - 96]], '#20b8e0'); R(x - 60, b - 98, 120, 5, '#ffffff');
    flat([[x - 26, b - 92], [x - 12, b - 106], [x + 12, b - 106], [x + 26, b - 92], [x + 26, b - 54], [x + 12, b - 40], [x - 12, b - 40], [x - 26, b - 54]], '#0c4c98');
    for (const s of [-1, 1]) { flat([[x + s * 40 - 9, b], [x + s * 40 - 7, b - 92], [x + s * 40 + 7, b - 92], [x + s * 40 + 9, b]], '#48b0f0'); R(x + s * 40 - 2, b - 84, 3, 70, '#e0fcff'); }
    door(x, b);
  },
  ark(x, b) { // a glasshouse with a pitched roof in facets, trees behind the panes
    const Q = [[x - 66, b], [x - 66, b - 56], [x - 40, b - 92], [x, b - 116], [x + 40, b - 92], [x + 66, b - 56], [x + 66, b]];
    flat(Q, '#a8ecf8');
    for (const [dx, r] of [[-46, 15], [-18, 21], [18, 19], [45, 14]]) { R(x + dx - 2, b - 30, 4, 24, '#a87850'); orb(x + dx, b - 36, r, r - 2, '#48c838'); }
    for (const dx of [-44, -22, 0, 22, 44]) R(x + dx - 1, b - (dx ? (Math.abs(dx) > 30 ? 86 : 102) : 114), 2, dx ? (Math.abs(dx) > 30 ? 84 : 100) : 112, '#f4ffff');
    R(x - 66, b - 58, 132, 3, '#ffffff'); slab([[x - 56, b - 56], [x - 34, b - 86], [x - 26, b - 90], [x - 50, b - 56]], '#ffffff', false);
    R(x - 68, b - 6, 136, 6, '#a8d0f0');
    door(x, b);
  },
};
const bldArt = o => art(`bld.${o.style}`, 200, 360, 100, 350, () => HOUSES[o.style](100, 350));
const LABEL = { tea: 'BOBA BUBBLE', fish: 'FISH LIBRARY', toy: 'PUFF AND SPIN', post: 'CLOUD POST', home1: 'PEARL HOUSE', home2: 'TIDY POD', tower: 'THE FIRST TOWER', green: 'THE GLASS ARK', engine: 'ENGINE WINDOW' };
const TREES = ['#48c82c', '#ff90c8', '#20c0a0'];
const greenArt = (r, v) => art(`green${r}.${v}`, r * 2 + 16, r * 3 + 16, r + 8, r * 3 + 10, () => {
  const x = r + 8, base = r * 3 + 9, c = TREES[v];
  R(x - 2, base - r - 2, 4, r + 2, '#a87048');
  orb(x - r * 0.55, base - r * 1.5, r * 0.7, r * 0.7, c); orb(x + r * 0.55, base - r * 1.55, r * 0.7, r * 0.7, c); orb(x, base - r * 2, r, r, c);
});
const bushArt = v => art(`bush${v}`, 54, 34, 27, 30, () => { for (const [a, b, r] of [[14, 22, 9], [39, 22, 10], [26, 16, 12]]) orb(a, b, r, r - 1, '#34b038'); for (let k = 0; k < 7; k++) orb(12 + lot(k, v) * 30, 9 + lot(v, k) * 18, 2, 2, [['#ff70a8', '#ffffff'], ['#ffe048', '#ff9830'], ['#a878ff', '#70d8ff']][v][k % 2]); });
/** The waterfall in the corner: there is a way in behind it. */
function falls(ctx, x, y, clock) {
  put(ctx, art('cliff', 120, 90, 60, 82, () => { for (const [a, b, r] of [[26, 58, 22], [94, 58, 22], [42, 34, 22], [80, 34, 22], [61, 22, 20]]) orb(a, b, r, r, '#a8c4e0'); orb(61, 64, 16, 22, '#08305c', false); orb(32, 30, 12, 6, '#58d030'); orb(90, 30, 12, 6, '#58d030'); }), x, y);
  for (let k = 0; k < 40; k++) { const u = k % 8, t = ((clock * 3 + k * 37) % 100) / 100; fill(ctx, x - 64 + u * 16, y - 230 + t * 210, 8, 24, (u + k) % 3 ? 'rgba(150,235,255,0.75)' : '#ffffff'); }
  for (let k = 0; k < 7; k++) put(ctx, bubbleArt(3 + (k % 2) * 2), x - 90 + k * 30, y - 8 + Math.sin(clock * 0.1 + k) * 8);
}

function thingArt(ctx, o, x, y, clock) {
  if (o.kind === 'bld') {
    put(ctx, bldArt(o), x, y);
    if (o.style === 'engine') fan(ctx, x, y - 290, 96, 96, clock * 0.035, '#40e0f8', P);
  } else if (o.kind === 'tree') put(ctx, greenArt(o.r, o.v), x, y);
  else if (o.kind === 'bush') put(ctx, bushArt(o.v), x, y);
  else if (o.kind === 'falls') falls(ctx, x, y, clock);
  else if (o.kind === 'lamp') put(ctx, lampArt(), x, y);
  else if (o.kind === 'bench' || o.kind === 'planter') put(ctx, decorArt({ style: o.kind, v: o.v }), x, y);
  else if (o.kind === 'fountain') fountain(ctx, x, y, clock);
  else if (o.kind === 'station') put(ctx, stationArt(), x, y);
  else if (o.kind === 'post') put(ctx, kioskPostArt(), x, y);
  else if (o.kind === 'telescope') put(ctx, telescopeArt(), x, y);
  else if (o.kind === 'pillar') put(ctx, pillarArt(), x, y);
  else if (o.kind === 'arch') put(ctx, archArt(), x, y);
  else if (o.kind === 'stage') { put(ctx, stageArt(), x, y); for (let k = 0; k < 3; k++) folk(ctx, x - 140 + k * 140, y - 60, k * 4 + 1, clock); }
  else if (o.kind === 'turbine') {
    put(ctx, art('mast', 12, 92, 6, 90, () => { R(4, 2, 4, 88, '#f4fcff'); R(7, 2, 1, 88, '#80a8d0'); pill(1, 84, 10, 7, 2, '#e8f4ff'); }), x, y);
    for (let a = 0; a < 3; a++) for (let k = 2; k < 36; k += 2) { const t = clock * 0.03 + a * 2.094, half = k < 24 ? 2 : 1; fill(ctx, x + Math.cos(t) * k * S, y - 352 + Math.sin(t) * k * S, half * P, half * P, '#ffffff'); }
    put(ctx, art('nub', 12, 12, 6, 6, () => orb(6, 6, 4, 4, '#58c0f8')), x, y - 348);
  } else if (o.kind === 'wheel') {
    const hx = x, hy = y - 480;
    for (const side of [-1, 1]) for (let t = 0; t <= 1; t += 0.03) fill(ctx, hx + side * 240 * t - 8, hy + 480 * t, 20, 20, '#e8f4ff');
    for (let a = 0; a < Math.PI * 2; a += 0.018) { fill(ctx, hx + Math.cos(a) * 470, hy + Math.sin(a) * 470, P * 2, P * 2, '#2c6cb0'); fill(ctx, hx + Math.cos(a) * 462, hy + Math.sin(a) * 462, P, P, '#ffffff'); }
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4 + clock * 0.006;
      for (let t = 0.08; t < 1; t += 0.06) fill(ctx, hx + Math.cos(a) * 470 * t, hy + Math.sin(a) * 470 * t, P, P, '#e8f8ff');
      put(ctx, bubbleArt(14), hx + Math.cos(a) * 470, hy + Math.sin(a) * 470);
    }
    put(ctx, art('axle', 30, 30, 15, 15, () => orb(15, 15, 12, 12, '#40c8e8')), hx, hy);
  }
}

const pearlArt = () => art('pearl', 22, 22, 11, 11, () => { orb(11, 11, 8, 8, '#ffd8f4'); R(7, 6, 3, 3, '#ffffff'); });

/** Everything that stands on the deck or in a room, and whoever drifts about, for the y-sort. */
export function standingCity(g, ws, cx, cy, clock, viewer) {
  const ctx = g.ctx, out = [], seen = (x, y, wide, tall) => x > cx - wide && x < cx + W + wide && y > cy - 60 && y < cy + H + tall;
  const add = (id, y, draw) => out.push({ id, y, draw: () => { const was = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; draw(); ctx.imageSmoothingEnabled = was; } });
  const dock = A.DOCK, me = viewer;
  if (seen(dock.x, dock.y, 300, 320)) add('dock', dock.y - 20, () => {
    put(ctx, padArt(), dock.x - cx, dock.y - cy);
    put(ctx, postArt(), dock.x - cx, dock.y - cy - 30);
    g.label('BUBBLE CAR TO THE SKY CITY', dock.x - cx, dock.y - cy - 240, 1, '#ffffff');
  });
  const pearl = ([x, y], n) => { if (!ws.pearls?.includes(n) && seen(x, y, 60, 90)) add(`pearl${n}`, y, () => { const bob = Math.sin(clock * 0.07 + n) * 8; fill(ctx, x - cx - 16, y - cy - 4, 32, 8, 'rgba(10,60,120,0.25)'); put(ctx, pearlArt(), x - cx, y - cy - 40 + bob); if ((clock + n * 31) % 100 < 20) { fill(ctx, x - cx + 20, y - cy - 76 + bob, 8, 24, '#ffffff'); fill(ctx, x - cx + 12, y - cy - 68 + bob, 24, 8, '#ffffff'); } }); };
  const room = cy > A.CITY.y + 4000 && cy < A.SKYLINE ? A.roomAt(cx + W / 2, cy + H / 2) : null;
  if (room) {
    room.things.forEach((o, n) => add(`in${room.k}.${n}`, o.y, () => furniture(ctx, o, o.x - cx, o.y - cy, clock)));
    A.PEARLS.forEach((p, n) => { if (A.roomAt(...p) === room) pearl(p, n); });
    add('roomname', room.y - A.ROOM_H, () => g.label(room.name, room.x - cx, room.y - A.ROOM_H - cy - 24, 2, '#ffffff'));
    add('exit', room.y + A.ROOM_H - 40, () => g.label('OUT', room.x - cx, room.y + A.ROOM_H - cy - 20, 1, '#0c4890'));
    return out;
  }
  const B = A.BOUNDS;
  if (cx + W < B.x0 || cx > B.x1 || cy > B.y1 + 100 || cy + H < B.y0 - 100) return out;
  if (seen(A.PORT.x, A.PORT.y, 300, 320)) {
    add('port', A.PORT.y - 60, () => { put(ctx, padArt(), A.PORT.x - cx, A.PORT.y - cy); g.label('BUBBLE CAR DOWN', A.PORT.x - cx, A.PORT.y - cy + 70, 1, '#1860a8'); });
    add('portpost', A.PORT.y - 30, () => put(ctx, postArt(), A.PORT.x - cx, A.PORT.y - cy - 30));
  }
  A.THINGS.forEach((o, n) => {
    if (!seen(o.x, o.y, o.kind === 'wheel' || o.kind === 'arch' || o.style === 'ark' ? 800 : 420, o.kind === 'wheel' ? 1100 : 1600)) return;
    add(`t${n}`, o.y, () => thingArt(ctx, o, o.x - cx, o.y - cy, clock));
    if (o.key) add(`n${n}`, o.y + 1, () => g.label(LABEL[o.key], o.x - cx, o.y - cy + 66, 1, '#063870'));
  });
  A.PEARLS.forEach(pearl);
  for (const s of A.SPOTS) {
    if (!seen(s.x, s.y, 1100, 700)) continue;
    if (s.kind === 'race') s.rings.forEach(([x, y], n) => add(`ring${s.id}.${n}`, y, () => {
      const run = me?.game?.id === s.id ? me.game : null, next = run?.next === n, done = run && n < run.next;
      for (let a = 0; a < Math.PI * 2; a += 0.1) fill(ctx, x - cx + Math.cos(a) * 80, y - cy - 110 + Math.sin(a) * 100, P * 2, P * 2, done ? '#80ff90' : next ? (clock % 20 < 10 ? '#ffe040' : '#ffb020') : '#ffffff');
      g.label(String(n + 1), x - cx, y - cy - 118, 2, next ? '#c06000' : '#1860a8');
    }));
    if (s.kind === 'pop') s.at.forEach(([x, y], n) => {
      const run = me?.game?.id === s.id ? me.game : null;
      if (run?.got.includes(n)) return;
      add(`pop${s.id}.${n}`, y, () => { fill(ctx, x - cx - 24, y - cy - 4, 48, 8, 'rgba(10,60,120,0.2)'); put(ctx, bubbleArt(run ? 12 : 8), x - cx, y - cy - 60 + Math.sin(clock * 0.05 + n) * 10); });
    });
    add(`sign${s.id}`, s.y - 1, () => {
      const name = s.kind === 'tube' ? s.name : A.NAMES[s.kind], won = ws.done?.[s.id];
      g.label(name, s.x - cx, s.y - cy + 30, 1, '#063870');
      if (won) { const sx = s.x - cx, sy = s.y - cy + 52; fill(ctx, sx - 4, sy - 12, 8, 24, '#ffb000'); fill(ctx, sx - 12, sy - 4, 24, 8, '#ffb000'); }
    });
  }
  for (const w of A.WALKERS) {
    const f = A.walkerAt(w.n, clock);
    if (seen(f.x, f.y, 80, 160)) add(`cloudfolk${w.n}`, f.y, () => folk(ctx, f.x - cx, f.y - cy, w.n, clock));
  }
  for (const m of A.MARKS) if (seen(m.x, m.y, 500, 300)) add(`sight${m.id}`, m.y - 1, () => {
    put(ctx, art('plaque', 34, 30, 17, 26, () => { pill(4, 4, 26, 16, 5, '#f4faff'); R(9, 9, 16, 2, '#2870b8'); R(9, 13, 12, 2, '#2870b8'); R(15, 20, 4, 7, '#80a8d0'); }), m.x - cx, m.y - cy);
    g.label(m.name, m.x - cx, m.y - cy + 30, 1, '#063870');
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
/** The words at the top of the screen while something is going on. */
export function cityHud(g, ws, me, clock) {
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
    line(`PARCEL: ${Math.round(Math.hypot(to.x - me.x, to.y - me.y) / 100)} PACES ${to.y < me.y - 600 ? 'NORTH ' : to.y > me.y + 600 ? 'SOUTH ' : ''}${to.x < me.x - 600 ? 'WEST' : to.x > me.x + 600 ? 'EAST' : ''}`, 96, '#ffc070');
  }
}

/** The city on the M sheet: the deck, its water, paths and lawns, and every roof. */
let sheet = null;
export function cityChart() {
  if (sheet) return sheet;
  const B = A.BOUNDS, s = 9, w = Math.ceil((B.x1 - B.x0) / s), h = Math.ceil((B.y1 - 300 - B.y0) / s);
  const c = canvas(w, h);
  pad = c.getContext('2d');
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = B.x0 + i * s + 4, y = B.y0 + j * s + 4;
    if (!A.onDeck(x, y)) continue;
    R(i, j, 1, 1, A.onLane(x, y) ? '#c8f0ff' : A.wet(x, y) ? '#18a8e8' : PAVE.some(p => corner(x, y, p) <= 1) ? '#eef8ff' : '#62cc34');
  }
  for (const o of A.THINGS) {
    const i = Math.round((o.x - B.x0) / s), j = Math.round((o.y - B.y0) / s);
    if (o.kind === 'bld') {
      const c = { tea: '#ff68a8', toy: '#9878f8', fish: '#3890f0', post: '#ff9830', first: '#48b0f0', ark: '#a8ecf8', engine: '#20b8e0' }[o.style] ?? { g: '#38c868', m: '#9878f8', s: '#3890f0', t: '#20b8e0' }[o.style[0]] ?? '#f4faff';
      const hw = Math.round(o.w / s);
      R(i - hw, j - 6, hw * 2, 7, '#f4faff'); R(i - hw + 2, j - 13, hw * 2 - 4, 3, c); R(i - hw, j - 10, hw * 2, 4, c);
    }
    else if (o.kind === 'tree') R(i - 1, j - 2, 3, 3, '#2c8c30');
  }
  return sheet = { picture: c, at: (x, y) => [(x - B.x0) / s, (y - B.y0) / s] };
}
