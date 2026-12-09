// The four starters, drawn from shapes on a 40 by 40 grid. Each shape gets a rim a shade darker than itself.

const N = 40;
function shaded(parts, put) {
  const grid = Array(N * N).fill(null);
  parts.forEach((q, id) => {
    const [kind, col, ...a] = q;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let hit = false;
      if (kind === 'e') hit = ((x + .5 - a[0]) / a[2]) ** 2 + ((y + .5 - a[1]) / a[3]) ** 2 <= 1;
      else if (kind === 'r') hit = x >= a[0] && x < a[0] + a[2] && y >= a[1] && y < a[1] + a[3];
      else {
        const [x0, y0, x1, y1, xe, ye, w0, w1] = a;
        for (let t = 0; t <= 1 && !hit; t += .02) {
          const bx = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * x1 + t * t * xe, by = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * y1 + t * t * ye;
          hit = Math.hypot(x + .5 - bx, y + .5 - by) <= (w0 + (w1 - w0) * t) / 2;
        }
      }
      if (hit) grid[y * N + x] = { col, id };
    }
  });
  const at = (x, y) => (x < 0 || y < 0 || x >= N || y >= N ? null : grid[y * N + x]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const c = at(x, y);
    if (!c) continue;
    const other = (dx, dy) => { const n = at(x + dx, y + dy); return !n || n.id < c.id; };
    let k = 1;
    if (c.col[3] !== 'flat') {
      if (other(1, 0) || other(0, 1)) k = .62;
      else if (other(-1, 0) || other(0, -1)) k = 1.22;
      else if (!at(x + 3, y + 2) || at(x + 3, y + 2).id !== c.id) k = .84;
      else if ((x * 7 + y * 13) % 23 === 0) k = 1.12;
    }
    put(x, y, c.col.slice(0, 3).map(v => v * k));
  }
}

const f = (r, g, b) => [r, g, b, 'flat'];
const eye = (x, y, r) => [['e', f(255, 232, 150), x, y, r, r], ['r', f(60, 24, 16), Math.floor(x), Math.floor(y - r / 3), Math.max(1, r / 2 | 0), Math.ceil(r * .9)]];
const bone = [214, 190, 152], wood = [120, 76, 46], leg = [78, 48, 32], black = f(30, 16, 10), shine = f(212, 170, 120);

const KNUCKLE = [
  ['e', bone, 33, 32, 3, 3], ['e', bone, 28, 33, 4, 3.5], ['e', bone, 22, 31, 4.5, 4], ['e', bone, 17, 27, 4.5, 4.5], ['e', bone, 15, 20, 5, 5],
  ['l', bone, 28, 31, 30, 27, 31, 26, 2.5, 1], ['l', bone, 22, 28, 25, 23, 27, 22, 2.5, 1], ['l', bone, 19, 23, 23, 18, 25, 18, 2.5, 1],
  ['e', bone, 17, 13, 7.5, 6.5], ['l', bone, 13, 9, 9, 6, 11, 2, 3, 1], ['l', bone, 21, 8, 25, 5, 24, 2, 3, 1], ...eye(15, 13, 3),
];
const edge = f(66, 38, 22), face = f(126, 82, 49), lid = f(162, 110, 68), side = f(102, 63, 38);
const box4 = (col, x, y, w, h) => ['r', col, x, y, w, h];
// one stilt, drawn from the hip down: thigh, a knobbly knee, shin, a long flat foot. out: which way the toes point
const stilt = (x, out) => [
  box4(edge, x, 27, 5, 5), box4(edge, x - 1, 31, 7, 4), box4(edge, x, 34, 5, 3), box4(edge, out < 0 ? x - 4 : x, 36, 9, 3),
  box4(face, x + 1, 27, 3, 5), box4(lid, x, 32, 5, 2), box4(face, x + 1, 34, 3, 3), box4(face, out < 0 ? x - 3 : x + 1, 37, 7, 1),
  box4(lid, x + 1, 28, 1, 3),
];
const PEG = [
  ...stilt(13, -1), ...stilt(23, 1),
  // the square head, with a clean dark edge all round it
  box4(edge, 10, 8, 21, 21), box4(edge, 9, 9, 23, 19),
  box4(face, 10, 9, 21, 19), box4(lid, 10, 9, 21, 4), box4(edge, 10, 13, 21, 1), box4(side, 28, 14, 3, 14), box4(side, 10, 26, 21, 2),
  box4(side, 11, 24, 3, 1), box4(side, 24, 24, 3, 1), box4(side, 17, 24, 7, 1),
  box4(f(12, 6, 4), 13, 19, 4, 4), box4(f(12, 6, 4), 23, 19, 4, 4),
];
// a hermit's spiral shell, far too big, with something that is mostly eyes and feelers living in the mouth of it
const shell = [196, 154, 108], band = [138, 86, 82], skin = [172, 92, 128], pale = [214, 134, 150];
const HERMIT = [
  ['l', skin, 22, 31, 27, 36, 33, 37, 3, 1.2], ['l', skin, 18, 31, 17, 35, 22, 37, 3, 1.2], ['l', skin, 13, 30, 7, 32, 9, 37, 3, 1.2],
  ['e', shell, 25, 23, 11.5, 10.5], ['e', shell, 30, 16, 7.5, 7], ['e', shell, 34, 10, 4.8, 4.5], ['l', shell, 34, 9, 37, 5, 39, 2, 4, 1],
  ['l', band, 18, 16, 28, 18, 32, 31, 2.5, 2], ['l', band, 25, 11, 33, 13, 36, 22, 2, 1.5], ['l', band, 31, 7, 36, 8, 38, 13, 1.6, 1],
  ['l', bone, 28, 14, 29, 10, 27, 7, 2.5, .8], ['l', bone, 34, 21, 38, 20, 39, 17, 2.5, .8],
  ['e', f(52, 22, 30), 18, 26, 6.5, 7],
  ['e', skin, 15, 28, 6, 5],
  ['l', skin, 13, 25, 4, 20, 7, 10, 2.2, 1.6], ['l', skin, 16, 24, 17, 15, 13, 5, 2.2, 1.6], ['l', skin, 18, 26, 22, 19, 21, 15, 1.8, 1.4],
  ['l', pale, 12, 31, 10, 35, 13, 36, 2, .8], ['l', pale, 16, 31, 17, 34, 15, 36, 2, .8],
  ['l', pale, 11, 29, 3, 28, 4, 33, 3, 4], ['e', pale, 5, 33, 4, 3], ['r', f(52, 22, 30), 3, 33, 4, 1],
  ...eye(7, 10, 3.2), ...eye(13, 5, 2.6), ...eye(21, 14, 1.9), ...eye(15, 27, 1.7),
];

// SCREE: broken rocks and round pebbles huddled together, every one of them looking at you.
// Each is [colour, eyes, eye x, eye y, then either 'o', cx, cy, rx, ry or the corners of a broken piece]
const A = [122, 100, 82], B = [100, 80, 68], C = [80, 64, 58], D = [112, 86, 68];
const ROCKS = [
  [C, 'two', 12, 13, 6, 9, 13, 7, 19, 13, 16, 21, 6, 19],
  [B, 'half', 27, 14, 'o', 27, 15, 6, 6.5],
  [D, 'odd', 8, 27, 2, 25, 7, 20, 14, 24, 13, 34, 4, 33],
  [B, 'one', 31, 28, 'o', 31, 28, 5.5, 5.5],
  [A, 'two', 20, 24, 12, 20, 19, 16, 27, 21, 25, 33, 15, 34],
  [D, 'half', 21, 34, 'o', 21, 34, 5, 3.5],
];
function scree(put, view) {
  const grid = Array(N * N).fill(-1);
  ROCKS.forEach(([, , , , ...s], id) => {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x + 0.5, v = y + 0.5;
      let hit = false;
      if (s[0] === 'o') hit = ((u - s[1]) / s[3]) ** 2 + ((v - s[2]) / s[4]) ** 2 <= 1;
      else for (let i = 0, j = s.length - 2; i < s.length; j = i, i += 2) if ((s[i + 1] > v) !== (s[j + 1] > v) && u < (s[j] - s[i]) * (v - s[i + 1]) / (s[j + 1] - s[i + 1]) + s[i]) hit = !hit;
      if (hit) grid[y * N + x] = id;
    }
  });
  const at = (x, y) => (x < 0 || y < 0 || x >= N || y >= N ? -1 : grid[y * N + x]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const id = at(x, y);
    if (id < 0) continue;
    const [c, , ex, ey] = ROCKS[id], lit = -(x - ex) / 7 * 0.5 - (y - ey) / 7 * 0.85;
    let k = lit > 0.5 ? 1.22 : lit > 0.12 ? 1.08 : lit > -0.35 ? 0.93 : 0.76;
    if ((x * 7 + y * 13 + id) % 19 === 0) k *= 1.12;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => at(x + a, y + b) !== id && at(x + a, y + b) < id)) k = 0.55;
    put(x, y, c.map(v => v * k));
  }
  const socket = [30, 18, 14], rim = [176, 104, 34], pale = [255, 214, 110];
  if (view === 'back') return;
  ROCKS.forEach(([c, kind, ex, y]) => {
    const x = ex - (view === 'side' ? 2 : 0);
    const eye = (cx, cy, shut) => { // a dark socket, amber round a pale middle, a slit and a glint
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
        if (Math.abs(i) === 2 && Math.abs(j) === 2) continue;
        let col = Math.abs(i) === 2 || Math.abs(j) === 2 ? socket : i === 0 ? [24, 10, 8] : j === 0 ? pale : rim;
        if (shut && j < 0) col = j === -1 ? socket : c.map(v => v * 0.75);
        put(cx + i, cy + j, col);
      }
      if (!shut) put(cx - 1, cy - 1, [255, 250, 230]);
    };
    if (kind === 'one') eye(x, y);
    else if (kind === 'odd') { eye(x - 2, y); put(x + 2, y - 1, pale); put(x + 3, y - 1, rim); }
    else { eye(x - 3, y, kind === 'half'); eye(x + 3, y, kind === 'half'); }
  });
}

const PARTS = { knuckleworm: KNUCKLE, peglet: PEG, shellbit: HERMIT };
export const STARTER_ART = ['knuckleworm', 'peglet', 'shellbit', 'scree'];
/** One starter as a little picture, one dot to a pixel, trimmed so its feet are on the bottom edge. */
export function starterImage(kind, flash, view = 'front') {
  const dots = new Map();
  const put = (x, y, c) => { if (x >= 0 && y >= 0 && x < N && y < N) dots.set(y * N + x, [x, y, c]); };
  const isEye = q => ['255,232,150', '60,24,16', '12,6,4'].includes(q[1].slice(0, 3).join());
  if (kind === 'scree') scree(put, view);
  else shaded(view === 'back' ? PARTS[kind].filter(q => !isEye(q)) // from behind there is no face
    : view === 'side' && kind === 'peglet' ? PARTS[kind].map(q => (isEye(q) ? [q[0], q[1], q[2] - 3, ...q.slice(3)] : q)) : PARTS[kind], put);
  let x0 = N, y0 = N, x1 = 0, y1 = 0;
  for (const [x, y] of dots.values()) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const image = Object.assign(document.createElement('canvas'), { width: x1 - x0 + 1, height: y1 - y0 + 1 }), c = image.getContext('2d');
  for (const [x, y, col] of dots.values()) {
    c.fillStyle = flash ? '#fff' : `rgb(${col.map(v => Math.min(255, v) | 0)})`;
    c.fillRect(x - x0, y - y0, 1, 1);
  }
  return image;
}
