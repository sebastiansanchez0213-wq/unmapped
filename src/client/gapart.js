// THE GAP: the thing that hunts by ear on Hush. A torn hole in the shape of somebody, black all through, with a ragged violet rim
// that shivers. The ground and the plants behind it lose their colour where it stands. Drawing only.
const N = 6, W = 150, H = 100, AT = [78, 90], DEEP = '#2c1248', RIM = '#7434a8';
const h = (a, b, s = 1) => { const v = Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
/** The rips it is made of: lists of [x, y, half width], its foot at (0, 0), facing left. */
function rips(pose, f) {
  if (pose === 'fold') return [[[-26, -2, 2], [-14, -8, 5], [0, -11, 7], [13, -8, 6], [25, -2, 2]], [[-12, -9, 3], [-24, -13, 2], [-34, -5, 1.8], [-42, -2, 0.6]], [[4, -14, 3], [9, -21, 1.8], [5, -25, 0.6]], [[-2, -14, 3], [-6, -20, 1.6], [-13, -22, 0.6]], [[16, -7, 3], [27, -9, 1.8], [35, -1, 0.7]]];
  const run = pose === 'chase', ear = pose === 'listen', lean = run ? 0.42 : ear ? 0.1 : 0, r = [], s = f ? 1 : 0;
  r.push([[0, -58, 4], [2, -48, 5.5], [-1, -38, 4], [2, -31, 5]], [[-1, -58, 3.4], [-5, -68, 2.6], [-3, -79, 0.7]], [[3, -58, 3], [8, -64, 1.8], [7, -71, 0.6]]); // a body, and a head torn in two
  const hand = run ? [-45, -40 + s * 12] : ear ? [-31, -82] : [-20 + s * 5, -9];
  r.push(run ? [[-2, -54, 3], [-20, -56 + s * 5, 2.3], [-33, -42 + s * 7, 1.9], [...hand, 1.6]] : ear ? [[-2, -54, 3], [-17, -62, 2.3], [-22, -76, 1.9], [...hand, 1.4]] : [[-2, -54, 3], [-17, -47, 2.3], [-13 + s * 2, -26, 1.9], [...hand, 1.6]]);
  for (const [x, y] of [[-8, 1], [-7, 6], [-3, 9], [3, 8]]) r.push([[...hand, 1.4], [hand[0] + x, hand[1] + (ear ? -y * 0.4 : y), 0.6]]);
  r.push([[4, -36, 2.6], [15, -42, 1.9], [21, -30, 1.4], [17, -22, 0.6]]);
  if (run) r.push([[0, -33, 3.4], [-15 + s * 14, -23, 2.4], [-13 + s * 18, -10, 1.8], [-24 + s * 22, 0, 1]], [[3, -33, 3.4], [15 - s * 12, -25, 2.4], [22 - s * 22, -10, 1.7], [36 - s * 44, -8 + s * 6, 0.8]]);
  else r.push([[0, -33, 3.4], [-8 + s * 3, -20, 2.4], [-2 + s * 5, -10, 1.8], [-7 + s * 11, 0, 1]], [[3, -33, 3.4], [11 - s * 3, -22, 2.4], [6 - s * 4, -12, 1.7], [12 - s * 10, -s * 2, 1]]);
  r.push([[2, -31, 2.4], [3, -18, 1.4], [1, -12, 0.6]]);
  return r.map(p => p.map(([x, y, q]) => [x + y * lean, y * (run ? 0.9 : 1), q]));
}
const kept = new Map();
/** pose: calm, listen, chase, fold. f: which step (0, 1). shiver: 0 or 1, two tremblings of the rim. */
export function gap(pose, f = 0, shiver = 0) {
  const key = pose + f + shiver; let c = kept.get(key); if (c) return c;
  c = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const g = c.getContext('2d'), on = new Set(), K = (x, y) => y * 1000 + x;
  const set = (x, y) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H) on.add(K(x, y)); };
  rips(pose, f).forEach((p, n) => { for (let i = 1; i < p.length; i++) {
    const [a, b, r] = p[i - 1], [d, e, q] = p[i], m = Math.max(1, Math.ceil(Math.hypot(d - a, e - b))), steep = Math.abs(e - b) > Math.abs(d - a);
    for (let t = 0; t <= m; t++) {
      const u = t / m, k = Math.floor(t / 3) + i * 40, R = Math.max(0.6, r + (q - r) * u + (h(k, 1, 30 + n) - 0.5) * 1.8), L = Math.max(0.6, r + (q - r) * u + (h(k, 2, 30 + n) - 0.5) * 1.8), X = AT[0] + a + (d - a) * u, Y = AT[1] + b + (e - b) * u;
      for (let v = -L; v <= R; v++) steep ? set(X + v, Y) : set(X, Y + v);
    }
  } });
  const near = (x, y, r) => { for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (Math.abs(a) + Math.abs(b) <= r && on.has(K(x + a, y + b))) return true; return false; }, loud = pose === 'calm' || pose === 'fold' ? 0 : 1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (on.has(K(x, y))) g.fillStyle = '#000000';
    else { const s = h(x >> 1, y >> 1, 5 + shiver * 3); if (near(x, y, 1)) g.fillStyle = h(x, y, 8 + shiver) < 0.16 ? DEEP : RIM; else if (near(x, y, 2) ? s < 0.8 : s < 0.2 + loud * 0.12 && near(x, y, 3 + loud)) g.fillStyle = DEEP; else continue; }
    g.fillRect(x, y, 1, 1);
  }
  if (pose !== 'fold') for (let i = 0, all = [...on]; i < (loud ? 12 : 5); i++) { const k = all[Math.floor(h(i, 3, 11 + shiver) * all.length)], X = k % 1000, x = X + (pose === 'chase' ? 9 + h(i, 2) * 16 : (h(i, 3) - 0.5) * 26), y = (k - X) / 1000 - h(i, 4) * 6; g.fillStyle = '#000000'; g.fillRect(Math.round(x), Math.round(y), 2, 1); } // loose scraps
  kept.set(key, c); return c;
}
const snap = v => Math.round(v / 2) * 2;
/** It stands with its foot at (x, y); right: it faces right. */
export function drawGap(ctx, pic, x, y, cx, cy, right) {
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(snap(x) - cx, snap(y) - cy); if (right) ctx.scale(-1, 1);
  ctx.drawImage(pic, -AT[0] * N, -AT[1] * N, W * N, H * N); ctx.restore();
}
let grey = null, dusk = null;
function patch(colour, a) {
  const c = Object.assign(document.createElement('canvas'), { width: 72, height: 32 }), g = c.getContext('2d'); g.fillStyle = colour;
  for (let y = 0; y < 32; y++) for (let x = 0; x < 72; x++) { const e = Math.hypot((x - 36) / 34, (y - 16) / 14.5) + (h(x >> 1, y >> 1, 12) - 0.5) * 0.22; if (e > 1) continue; g.globalAlpha = e < 0.75 ? a : a * 0.55; g.fillRect(x, y, 1, 1); }
  return c;
}
/** The colour goes out of whatever is drawn already, round its foot. k: how much of it, 0 to 1. */
export function drain(ctx, x, y, cx, cy, k = 1) {
  if (k <= 0) return; grey ??= patch('#808080', 0.95); dusk ??= patch('#120820', 0.24);
  const X = snap(x) - cx - 216, Y = snap(y) - cy - 96; ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = k;
  ctx.globalCompositeOperation = 'saturation'; ctx.drawImage(grey, X, Y, 432, 192); ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(dusk, X, Y, 432, 192); ctx.restore();
}
