// The creepy ones, all in browns: the Watchsack, Topsy, the Dangler, the Swallow Hole and the Sand Heap.
// Each is painted on a 64 by 64 board with a darker rim, light from the top left and a little grain.

const S = 64;
const made = new Map();

function paint(draw) {
  const cv = Object.assign(document.createElement('canvas'), { width: S, height: S }), c = cv.getContext('2d', { willReadFrequently: true });
  const dot = (x, y, col, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
  const ell = (cx, cy, rx, ry, col) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) dot(x, y, col); };
  const line = (pts, col, w0 = 2, w1 = w0) => {
    const total = pts.length - 1;
    for (let i = 0; i < total; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1], n = Math.ceil(Math.hypot(bx - ax, by - ay)) * 2 || 1;
      for (let k = 0; k <= n; k++) { const t = k / n, w = Math.max(1, Math.round(w0 + (w1 - w0) * (i + t) / total)); dot(ax + (bx - ax) * t - w / 2, ay + (by - ay) * t - w / 2, col, w, w); }
    }
  };
  draw({ dot, ell, line });
  const img = c.getImageData(0, 0, S, S), d = img.data, was = d.slice(), on = (x, y) => x >= 0 && y >= 0 && x < S && y < S && was[(y * S + x) * 4 + 3] > 0;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    if (!on(x, y)) continue;
    const i = (y * S + x) * 4;
    let k = !on(x - 1, y) || !on(x + 1, y) || !on(x, y + 1) ? 0.62 : !on(x, y - 1) || !on(x - 2, y - 2) ? 1.16 : !on(x + 3, y + 3) ? 0.8 : 1;
    if (Math.abs(Math.sin(x * 12.9 + y * 78.23) * 43758.5) % 1 > 0.86) k *= 0.9;
    for (let n = 0; n < 3; n++) d[i + n] = Math.min(255, d[i + n] * k);
  }
  c.putImageData(img, 0, 0);
  return cv;
}

const HOLLOW = '#26120a', TOOTH = '#bfa67e';

const DRAW = {
  watchsack: ({ dot, ell, line }) => {
    for (const x of [20, 27, 36, 44]) line([[x, 46], [x - 3, 54], [x + 1, 62]], '#3a2417', 4, 1);
    ell(32, 32, 20, 22, '#573a27'); ell(22, 20, 9, 8, '#573a27'); ell(46, 40, 10, 11, '#573a27');
    line([[18, 40], [26, 46], [24, 52]], '#743a21', 1); line([[44, 18], [40, 26], [48, 30]], '#743a21', 1); line([[30, 12], [34, 20]], '#743a21', 1);
    for (const [x, y, r, col, px, py] of [[27, 27, 7, '#bca582', 2, 1], [43, 24, 4, '#c08c34', -1, 0], [40, 40, 5, '#ae9674', -1, -1], [22, 41, 3, '#bca582', 1, 0], [33, 49, 2, '#c08c34', 0, 0], [20, 17, 3, '#9c7a58', 0, 1], [48, 44, 2, '#bca582', 0, 0]]) {
      ell(x, y, r + 1, r + 1, HOLLOW); ell(x, y, r, r * 0.8, col); ell(x + px, y + py, Math.max(1, r / 2.6), Math.max(1, r / 2.2), '#140804');
      dot(x - r + 2, y, '#743a21', 2, 1);
    }
  },
  topsy: ({ dot, ell, line }) => {
    ell(14, 59, 12, 4, '#3d2819'); ell(20, 57, 7, 4, '#3d2819');
    line([[15, 58], [9, 44], [20, 32], [10, 18], [22, 7], [38, 8], [45, 18]], '#5c3f2a', 7, 5);
    for (const [x, y] of [[11, 48], [14, 38], [17, 28], [12, 20], [18, 11], [30, 6]]) dot(x, y, '#7c5a3e', 3, 2);
    ell(46, 30, 11, 14, '#8a6848');
    ell(42, 36, 3, 3, HOLLOW); ell(51, 36, 3, 3, HOLLOW); dot(42, 36, '#ffe060'); dot(51, 36, '#ffe060');
    ell(46, 23, 6, 3, HOLLOW); for (let x = 42; x <= 50; x += 3) dot(x, 21, TOOTH, 2, 3);
    dot(45, 29, '#5c3f2a', 3, 3);
    for (const [x, l] of [[39, 14], [43, 19], [48, 16], [54, 12]]) line([[x, 40], [x + 1, 40 + l]], '#24150b', 2, 1);
  },
  dangler: ({ dot, ell, line }) => {
    for (const [x, y] of [[32, 14], [11, 34], [54, 30], [24, 38]]) for (let k = 0; k < y; k += 2) dot(x + (x - 32) * (1 - k / y) * 0.1, k, '#8c7254');
    line([[27, 28], [16, 30], [11, 35], [13, 48]], '#62432c', 3, 2); line([[37, 28], [48, 22], [54, 30], [58, 44]], '#62432c', 3, 2);
    line([[29, 42], [22, 50], [27, 62]], '#62432c', 4, 2); line([[35, 42], [40, 54], [34, 63]], '#62432c', 4, 2);
    ell(32, 34, 7, 11, '#62432c');
    for (let i = 0; i < 3; i++) line([[27, 30 + i * 4], [37, 31 + i * 4]], '#2a190d', 1);
    ell(37, 19, 10, 9, '#7a583a');
    ell(40, 17, 4, 4, HOLLOW); dot(40, 17, '#ff7030', 2, 2);
    line([[29, 18], [33, 22]], '#2a190d', 1); line([[29, 22], [33, 18]], '#2a190d', 1);
    line([[32, 25], [38, 27], [43, 24]], HOLLOW, 2);
  },
  swallow: ({ dot, ell, line }) => {
    ell(32, 48, 30, 13, '#58392a'); ell(32, 47, 25, 10, '#4e2c1a'); ell(32, 47, 19, 7, HOLLOW); ell(32, 48, 9, 3, '#0e0502');
    for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, x = 32 + Math.cos(a) * 22, y = 47 + Math.sin(a) * 8.5; line([[x, y], [x - Math.cos(a) * 6, y - Math.sin(a) * 3 - 3]], TOOTH, 3, 1); }
    line([[28, 47], [14, 34], [18, 18], [9, 9]], '#70452a', 6, 2);
    line([[36, 47], [48, 30], [40, 18], [52, 6]], '#70452a', 6, 2);
    line([[32, 46], [30, 30], [34, 24]], '#70452a', 5, 2);
    for (const [x, y] of [[16, 28], [45, 25], [31, 34], [12, 13]]) dot(x, y, '#946844', 2, 2);
    dot(6, 44, '#ffe060', 3, 2); dot(56, 44, '#ffe060', 3, 2);
  },

};

export const isCreepy = kind => kind === 'heap' || kind in DRAW;
export function creepyImage(kind, flash) {
  const key = `${kind}${flash ? '*' : ''}`;
  let image = made.get(key);
  if (image) return image;
  image = paint(DRAW[kind]);
  if (flash) { const c = image.getContext('2d'); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#fff'; c.fillRect(0, 0, S, S); }
  made.set(key, image);
  return image;
}

// The Sand Heap, 44 by 28 squares the size of the ground's own, in the ground's own colours and speckle. It has no
// outline anywhere: its skirts break up into loose squares until you cannot say where it ends and the ground begins.
export const HW = 44, HH = 28;
const GROUND = [[112, 80, 58], [134, 98, 70], [92, 64, 48]];
const hash = (x, y) => Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
const hump = (x, at, wide, high) => high * Math.max(0, 1 - ((x - at) / wide) ** 2);
const heaps = [];
export function heapImage(flash) {
  const n = flash ? 1 : 0;
  if (heaps[n]) return heaps[n];
  const cv = Object.assign(document.createElement('canvas'), { width: HW, height: HH }), c = cv.getContext('2d');
  const top = x => HH - 2 - Math.max(hump(x, 22, 13, 24), hump(x, 14, 9, 15), hump(x, 31, 10, 17), hump(x, 22, 22, 7));
  for (let x = 0; x < HW; x++) for (let y = 0; y < HH; y++) {
    const edge = top(x) + (hash(x, 3) - 0.5) * 1.6;
    if (y < edge) continue;
    const skirt = Math.max(0, (Math.abs(x - HW / 2) - 12) / 10, (y - (HH - 7)) / 7); // 0 in the body, 1 at the very edge
    if (hash(x + 7, y + 11) < skirt * 0.95) continue;
    const r = hash(x, y);
    let col = GROUND[r > 0.9 ? 1 : r < 0.1 ? 2 : 0];
    let k = y - edge < 1.3 ? 1.24 : y - edge < 3 ? 1.1 : 1; // light along the crest
    if (x > 26 && y - edge > 3) k *= 0.88;
    if (Math.abs(Math.sin(x * 0.55 + Math.sin(y * 0.4) * 2.2)) < 0.14 && y - edge > 2) k *= 0.8; // sand sliding down it
    if (y > 9 && y < 12 && Math.abs(x - 22) < 11) k *= 0.78; // under the brow
    k = 1 + (k - 1) * Math.max(0, 1 - skirt * 1.6);
    if (Math.abs(x - 22) < 7 && y >= 17 && y <= 19 && !(y === 17 && x % 3 === 0) && !(y === 19 && x % 3 === 2)) k = 0.38; // the mouth: a ragged crack
    c.fillStyle = flash ? '#fff' : `rgb(${col.map(v => Math.round(v * k)).join()})`;
    c.fillRect(x, y, 1, 1);
  }
  return (heaps[n] = cv);
}