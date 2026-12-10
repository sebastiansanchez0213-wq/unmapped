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

const HOLLOW = '#26120a', TOOTH = '#efe0bc';

const DRAW = {
  watchsack: ({ dot, ell, line }) => {
    for (const x of [20, 27, 36, 44]) line([[x, 46], [x - 3, 54], [x + 1, 62]], '#4a2c1a', 4, 1);
    ell(32, 32, 20, 22, '#6e4527'); ell(22, 20, 9, 8, '#6e4527'); ell(46, 40, 10, 11, '#6e4527');
    line([[18, 40], [26, 46], [24, 52]], '#a4522c', 1); line([[44, 18], [40, 26], [48, 30]], '#a4522c', 1); line([[30, 12], [34, 20]], '#a4522c', 1);
    for (const [x, y, r, col, px, py] of [[27, 27, 7, '#ecdcb8', 2, 1], [43, 24, 4, '#f0c050', -1, 0], [40, 40, 5, '#e0cfa8', -1, -1], [22, 41, 3, '#ecdcb8', 1, 0], [33, 49, 2, '#f0c050', 0, 0], [20, 17, 3, '#d8b088', 0, 1], [48, 44, 2, '#ecdcb8', 0, 0]]) {
      ell(x, y, r + 1, r + 1, HOLLOW); ell(x, y, r, r * 0.8, col); ell(x + px, y + py, Math.max(1, r / 2.6), Math.max(1, r / 2.2), '#140804');
      dot(x - r + 2, y, '#a4522c', 2, 1);
    }
  },
  topsy: ({ dot, ell, line }) => {
    ell(14, 59, 12, 4, '#4e321e'); ell(20, 57, 7, 4, '#4e321e');
    line([[15, 58], [9, 44], [20, 32], [10, 18], [22, 7], [38, 8], [45, 18]], '#8a603c', 7, 5);
    for (const [x, y] of [[11, 48], [14, 38], [17, 28], [12, 20], [18, 11], [30, 6]]) dot(x, y, '#c49a6c', 3, 2);
    ell(46, 30, 11, 14, '#cfa978');
    ell(42, 36, 3, 3, HOLLOW); ell(51, 36, 3, 3, HOLLOW); dot(42, 36, '#ffe060'); dot(51, 36, '#ffe060');
    ell(46, 23, 6, 3, HOLLOW); for (let x = 42; x <= 50; x += 3) dot(x, 21, TOOTH, 2, 3);
    dot(45, 29, '#8a603c', 3, 3);
    for (const [x, l] of [[39, 14], [43, 19], [48, 16], [54, 12]]) line([[x, 40], [x + 1, 40 + l]], '#321e10', 2, 1);
  },
  dangler: ({ dot, ell, line }) => {
    for (const [x, y] of [[32, 14], [11, 34], [54, 30], [24, 38]]) for (let k = 0; k < y; k += 2) dot(x + (x - 32) * (1 - k / y) * 0.1, k, '#d8c098');
    line([[27, 28], [16, 30], [11, 35], [13, 48]], '#96683e', 3, 2); line([[37, 28], [48, 22], [54, 30], [58, 44]], '#96683e', 3, 2);
    line([[29, 42], [22, 50], [27, 62]], '#96683e', 4, 2); line([[35, 42], [40, 54], [34, 63]], '#96683e', 4, 2);
    ell(32, 34, 7, 11, '#96683e');
    for (let i = 0; i < 3; i++) line([[27, 30 + i * 4], [37, 31 + i * 4]], '#3c2412', 1);
    ell(37, 19, 10, 9, '#bc905e');
    ell(40, 17, 4, 4, HOLLOW); dot(40, 17, '#ff7030', 2, 2);
    line([[29, 18], [33, 22]], '#3c2412', 1); line([[29, 22], [33, 18]], '#3c2412', 1);
    line([[32, 25], [38, 27], [43, 24]], HOLLOW, 2);
  },
  swallow: ({ dot, ell, line }) => {
    ell(32, 48, 30, 13, '#6a4428'); ell(32, 47, 25, 10, '#7c4424'); ell(32, 47, 19, 7, HOLLOW); ell(32, 48, 9, 3, '#0e0502');
    for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, x = 32 + Math.cos(a) * 22, y = 47 + Math.sin(a) * 8.5; line([[x, y], [x - Math.cos(a) * 6, y - Math.sin(a) * 3 - 3]], TOOTH, 3, 1); }
    line([[28, 47], [14, 34], [18, 18], [9, 9]], '#a8683a', 6, 2);
    line([[36, 47], [48, 30], [40, 18], [52, 6]], '#a8683a', 6, 2);
    line([[32, 46], [30, 30], [34, 24]], '#a8683a', 5, 2);
    for (const [x, y] of [[16, 28], [45, 25], [31, 34], [12, 13]]) dot(x, y, '#dcae78', 2, 2);
    dot(6, 44, '#ffe060', 3, 2); dot(56, 44, '#ffe060', 3, 2);
  },
  heap: ({ dot, ell, line }) => {
    // a mound that is simply the ground standing up: wide skirts, sliding sand, two yellow eyes
    ell(32, 59, 31, 5, '#7a5436');
    ell(32, 52, 25, 10, '#86603e'); ell(31, 42, 19, 14, '#926a46'); ell(34, 30, 13, 13, '#9c744e'); ell(31, 21, 8, 8, '#a47c54');
    ell(13, 51, 8, 7, '#86603e'); ell(51, 50, 9, 8, '#86603e');
    for (const [x, y, l] of [[22, 26, 14], [43, 31, 16], [16, 44, 12], [37, 16, 8], [50, 46, 10], [29, 44, 13]]) line([[x, y], [x - 1, y + l / 2], [x + 2, y + l]], '#6c482c', 2, 1);
    for (let i = 0; i < 90; i++) { const x = (i * 37 % 58) + 3, y = 22 + (i * 23 % 38); if (((x - 32) / (8 + (y - 14) * 0.55)) ** 2 < 1) dot(x, y, i % 3 ? '#bc946a' : '#5e3e26'); }
    for (let i = 0; i < 14; i++) dot((i * 47 % 62) + 1, 62 + (i % 2), '#86603e', 2, 1);
    ell(25, 31, 5, 4, HOLLOW); ell(40, 30, 5, 4, HOLLOW);
    dot(23, 30, '#ffd820', 5, 3); dot(38, 29, '#ffd820', 5, 3); dot(25, 30, '#fff6b0', 2, 1); dot(40, 29, '#fff6b0', 2, 1);
    ell(33, 44, 9, 4, HOLLOW);
    for (let x = 27; x <= 39; x += 4) { dot(x, 40, '#a47c54', 2, 3); dot(x + 2, 46, '#a47c54', 2, 2); }
  },
};

export const isCreepy = kind => kind in DRAW;
export function creepyImage(kind, flash) {
  const key = `${kind}${flash ? '*' : ''}`;
  let image = made.get(key);
  if (image) return image;
  image = paint(DRAW[kind]);
  if (flash) { const c = image.getContext('2d'); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#fff'; c.fillRect(0, 0, S, S); }
  made.set(key, image);
  return image;
}
