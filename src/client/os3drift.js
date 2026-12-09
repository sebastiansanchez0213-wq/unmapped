import { starterImage, STARTER_ART } from './os3starters.js';
import { recolour, typeOfArt } from './os3types.js';
import { pickedImage, PICKED_ART } from './os3picked.js';
// The drifting aliens of Osseon: DRIFT, PARASOL, DUSKHORN and WICK, each drawn on a 32 by 32 grid with a dark outline.

const N = 32;
const tone = (c, k) => c.map(v => Math.max(0, Math.min(255, Math.round(v * k))));
function sheet() {
  const px = new Map();
  const put = (x, y, c) => { x = Math.floor(x); y = Math.floor(y); if (x >= 0 && y >= 0 && x < N && y < N) px.set(y * N + x, c); };
  const each = (cx, cy, rx, ry, f) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry; if (u * u + v * v <= 1) f(x, y, u, v); } };
  const flat = (cx, cy, rx, ry, c) => each(cx, cy, rx, ry, (x, y) => put(x, y, c));
  const blob = (cx, cy, rx, ry, c) => each(cx, cy, rx, ry, (x, y, u, v) => put(x, y, tone(c, v + u * 0.6 < -0.65 ? 1.28 : v + u * 0.5 > 0.55 ? 0.74 : 1)));
  const line = (pts, w0, w1, c) => { for (let s = 0; s < pts.length - 1; s++) for (let t = 0; t <= 1; t += 0.05) { const w = w0 + (w1 - w0) * ((s + t) / (pts.length - 1)); flat(pts[s][0] + (pts[s + 1][0] - pts[s][0]) * t, pts[s][1] + (pts[s + 1][1] - pts[s][1]) * t, w, w, c); } };
  const body = (cx, cy, rx, ry, c, n = 4, long = 8) => { // a drifter: a dome with a ragged skirt
    for (let i = 0; i < n; i++) { const x = cx - rx + 1.5 + i * (2 * rx - 3) / (n - 1), sway = i % 2 ? 1.6 : -1.6; line([[x, cy + 2], [x + sway, cy + long * 0.6 + 2], [x - sway * 0.4, cy + long + (i % 3)]], 1.7, 0.5, tone(c, i % 2 ? 0.74 : 0.9)); }
    blob(cx, cy, rx, ry, c);
    for (let x = Math.ceil(cx - rx + 1); x < cx + rx - 1; x++) if (x % 3 !== 0) put(x, cy + ry * 0.72, tone(c, 0.74));
  };
  const eye = (x, y, tall = 3, c = [255, 220, 150]) => { for (let j = -1; j <= tall; j++) for (let i = -1; i <= 2; i++) if (!((i === -1 || i === 2) && (j === -1 || j === tall))) put(x + i, y + j, [28, 15, 10]); for (let j = 0; j < tall; j++) for (let i = 0; i < 2; i++) put(x + i, y + j, c); put(x, y, [255, 250, 230]); };
  return { px, put, flat, blob, line, body, eye };
}

/** WISPBONE: a thin wandering bone with one bloodshot eye and a blue-purple flame on its end. 40 by 24.
 *  flame: which of three flickers. eye: -1, 0, 1 where it looks, or 'shut'. Its edges are darker shades, never black. */
function wispbone(flash, flame = 0, eye = 0) {
  const W = 40, H = 24, px = Array(W * H).fill(null);
  const set = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H) px[y * W + x] = c; };
  const LIGHT = [226, 209, 174], BONE = [190, 169, 134], SHADE = [140, 118, 94], DEEP = [82, 62, 54], WHITE = [222, 216, 194], RED = [158, 34, 30];
  const mid = x => 15 + Math.round(Math.sin(x / 3.6) * 0.9);
  const half = { 18: 2, 19: 2, 20: 3, 21: 3, 22: 3, 23: 3, 24: 3, 25: 3, 26: 2, 27: 2 };
  for (let x = 9; x <= 34; x++) { const m = mid(x), t = half[x] ?? (x === 15 || x === 30 ? 2 : 1); for (let y = -t; y <= t; y++) set(x, m + y, y === -t ? LIGHT : y === t ? SHADE : BONE); }
  const end = mid(34);
  for (const [x, y] of [[34, -3], [35, -3], [33, -2], [34, -2], [35, -2], [36, -2], [34, -1], [35, -1], [36, -1], [35, 0], [34, 1], [35, 1], [36, 1], [33, 2], [34, 2], [35, 2]]) set(x, end + y, y < -1 ? LIGHT : y > 0 ? SHADE : BONE);
  for (const x of [13, 16, 29, 32]) { set(x, mid(x), SHADE); set(x, mid(x) - 1, SHADE); }
  const ex = 23, ey = mid(23);
  const row = (y, a, b, c) => { for (let x = a; x <= b; x++) set(ex + x, ey + y, c); };
  row(-3, -2, 2, DEEP); for (const y of [-2, -1, 0, 1]) row(y, -4, 4, DEEP); row(2, -2, 2, DEEP);
  if (eye === 'shut') { row(0, -3, 3, SHADE); row(-1, -2, 2, BONE); }
  else {
    row(-2, -2, 2, WHITE); row(-1, -3, 3, WHITE); row(0, -3, 3, WHITE); row(1, -2, 2, WHITE.map(n => n * 0.76));
    for (const y of [-1, 0]) row(y, eye - 1, eye + 1, RED); row(-2, eye, eye, RED); row(-1, eye, eye, [18, 4, 6]); row(0, eye, eye, [18, 4, 6]);
    set(ex + eye - 1, ey - 1, [255, 255, 255]);
    for (const [x, y] of [[-3, 0], [3, -1], [2, 1]]) set(ex + x, ey + y, [176, 68, 58]);
  }
  row(-4, -3, 3, SHADE); row(-5, -1, 1, LIGHT); set(ex - 4, ey - 3, SHADE); set(ex + 4, ey - 3, SHADE);
  for (const [x, y] of [[-5, 1], [-6, 2], [5, -1], [6, -2], [3, 3], [4, 4]]) set(ex + x, ey + y, DEEP);
  const FIRE = [[58, 34, 120], [94, 56, 184], [112, 104, 232], [166, 188, 255]];
  const rows = [[-10, 5, 1], [-9, 4, 2], [-8, 4, 2], [-7, 3, 1], [-7, 5, 2], [-6, 4, 4], [-5, 3, 5], [-4, 2, 7], [-3, 2, 8], [-2, 1, 10], [-1, 1, 10], [0, 1, 10], [1, 2, 8], [2, 2, 7], [3, 4, 4]];
  for (const [dy, a, w] of rows) {
    const sway = dy < -3 ? Math.round(Math.sin(flame * 2.1 + dy * 0.7) * (-dy - 3) / 4) : 0;
    for (let i = 0; i < w; i++) { const d = Math.min(i, w - 1 - i); set(a + i + sway, mid(9) + dy, FIRE[Math.min(3, dy < -6 ? Math.min(d, 1) : Math.floor(d / 1.2))]); }
  }
  for (const [x, y, n] of [[2, 6, 1], [9, 4, 2], [8, 1, 1]]) set(x + (flame - 1), y - flame, FIRE[n]);
  const image = Object.assign(document.createElement('canvas'), { width: W, height: H }), c = image.getContext('2d');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let col = px[y * W + x];
    if (!col) { const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([i, j]) => (x + i >= 0 && x + i < W && y + j >= 0 && y + j < H ? px[(y + j) * W + x + i] : null)).find(Boolean); if (!near) continue; col = near.map(n => n * 0.62); }
    c.fillStyle = flash ? '#fff' : `rgb(${col.map(Math.round)})`; c.fillRect(x, y, 1, 1);
  }
  return image;
}

export const DRIFTERS = {
  knuckleworm: null, peglet: null, shellbit: null, scree: null,
  leechee: null, fumaro: null, tindrin: null, craggler: null, scapula: null, hollowex: null, soulmite: null,
  wispbone: null, // drawn its own way, above
  drift: p => { p.body(16, 13, 10, 9, [112, 68, 44], 5, 12); p.eye(11, 11, 4); p.eye(19, 11, 4); for (const [x, y] of [[15, 6], [18, 7], [12, 7], [16, 8]]) p.put(x, y, [172, 120, 80]); p.flat(16, 18, 2, 1, [48, 24, 16]); },
  parasol: p => { const c = [128, 52, 48]; p.body(16, 17, 6, 6, [168, 120, 96], 3, 10); p.blob(16, 10, 13, 6, c); p.flat(16, 5, 3, 2, c); for (let x = 5; x < 29; x += 4) p.flat(x, 14, 1, 1.5, [220, 180, 130]); p.flat(10, 9, 1.6, 1.2, [220, 180, 130]); p.flat(21, 7, 1.2, 1, [220, 180, 130]); p.eye(15, 17, 3); },
  duskhorn: p => { for (const s of [-1, 1]) p.line([[16 + s * 6, 9], [16 + s * 12, 7], [16 + s * 13, 2], [16 + s * 10, 1]], 2, 0.5, [208, 184, 150]); p.body(16, 15, 9, 9, [96, 56, 70], 4, 11); p.eye(11, 12, 2, [255, 170, 190]); p.eye(19, 12, 2, [255, 170, 190]); p.flat(16, 19, 2.6, 2.6, [48, 20, 32]); p.flat(16, 19, 1.4, 1.4, [255, 170, 190]); },
  wick: p => { p.line([[18, 9], [21, 3], [27, 3], [28, 7]], 0.8, 0.8, [100, 70, 36]); p.flat(28, 10, 3.2, 3.2, [120, 70, 30]); p.flat(28, 10, 2.2, 2.2, [255, 214, 110]); p.put(27, 9, [255, 250, 220]); p.body(14, 16, 9, 8, [170, 126, 62], 4, 10); p.eye(9, 14, 3, [255, 240, 200]); p.eye(17, 14, 3, [255, 240, 200]); for (const x of [11, 14, 17]) p.flat(x, 9.5, 0.8, 0.8, [110, 76, 36]); },
};

/** The picture of one drifter, one canvas dot to a square (with a dot of room all round for the outline). */
export function drifter(kind, flash, flame, eye) {
  if (PICKED_ART.includes(kind)) return pickedImage(kind, flash);
  if (STARTER_ART.includes(kind)) return starterImage(kind, flash); // already in colour
  const image = plain(kind, flash, flame, eye);
  return flash ? image : recolour(image, typeOfArt(kind));
}
function plain(kind, flash, flame, eye) {
  if (kind === 'wispbone') return wispbone(flash, flame, eye);
  const p = sheet();
  DRIFTERS[kind](p);
  const image = Object.assign(document.createElement('canvas'), { width: N + 2, height: N + 2 }), c = image.getContext('2d');
  const block = (x, y, col) => { c.fillStyle = col; c.fillRect(x + 1, y + 1, 1, 1); };
  for (const k of p.px.keys()) { const x = k % N, y = Math.floor(k / N); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (x + dx < 0 || x + dx >= N || !p.px.has((y + dy) * N + x + dx)) block(x + dx, y + dy, '#1e100a'); }
  for (const [k, col] of p.px) block(k % N, Math.floor(k / N), flash ? '#fff' : `rgb(${col})`);
  return image;
}
