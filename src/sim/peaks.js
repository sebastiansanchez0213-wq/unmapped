// Midden's mountains (web only): ranges of heaped rubbish you cannot cross, with passes through them, and a few lone
// heaps. Built the same on every screen from fixed numbers; nothing here changes, so none of it is saved.

import { hash, spot } from './smallplanet.js';
import { PLACES } from './villages.js';

const RANGES = [
  [[1800, 7600], [6000, 7800], [8200, 6600], [9000, 2600]],
  [[9600, 6800], [11400, 7100], [13000, 7600], [14600, 6400], [15400, 3000]],
  [[15900, 5200], [17800, 8000], [22200, 8400]],
  [[1800, 12600], [4600, 11700], [6800, 10200], [9300, 10300]],
  [[9500, 10800], [9300, 12900], [11400, 15000], [11800, 17200]],
  [[13900, 10900], [15200, 12700], [18200, 12400], [22200, 13400]],
];
const STEP = 220, CELL = 600;
// where nothing may be heaped: the pad, the jobs, the villages and everything else worth walking to
const clearings = () => {
  const P = PLACES.Midden;
  return [
    [12000, 9600, 950], [12000, 11200, 650], [12000, 3800, 800],
    ...[[9400, 8200], [14800, 8000], [12600, 12200], [8000, 11600], [16400, 11400], [12000, 5400]].map(([x, y]) => [x, y, 560]),
    ...[[7000, 6600], [17200, 6200], [10200, 14200], [15600, 14000]].map(([x, y]) => [x, y, 520]),
    ...P.villages.map(v => [v.x, v.y, 900]), ...P.sights.map(v => [v.x, v.y, 460]), ...P.parts.map(v => [v.x, v.y, 360]), [P.child.x, P.child.y, 460],
  ];
};

let made = null;
/** Every mountain: { x, y, r, v } (r: half its width; its foot is an oval-ish block 1.2 r deep), and a grid of them. */
export function peaks() {
  if (made) return made;
  const list = [], grid = new Map(), clear = clearings();
  const add = (x, y, r) => {
    if (clear.some(([a, b, c]) => Math.hypot(x - a, y - b) < c + r * 0.6)) return;
    const peak = { x: Math.round(x), y: Math.round(y), r: Math.round(r), v: Math.floor(hash(Math.round(x), Math.round(y), 811) * 5) };
    list.push(peak);
    const key = `${Math.floor(peak.x / CELL)},${Math.floor(peak.y / CELL)}`;
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push(peak);
  };
  RANGES.forEach((line, n) => {
    let k = n * 4;
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1], [bx, by] = line[i], long = Math.hypot(bx - ax, by - ay);
      for (let d = 0; d < long; d += STEP, k++) {
        if (k % 12 >= 8) continue; // a pass
        const x = ax + (bx - ax) * d / long + (hash(k, n, 801) - 0.5) * 90, y = ay + (by - ay) * d / long + (hash(k, n, 802) - 0.5) * 90;
        add(x, y, 150 + hash(k, n, 803) * 70);
      }
    }
  });
  for (let j = 0; j < 18000 / 1500; j++) {
    for (let i = 0; i < 24000 / 1500; i++) {
      const s = spot(1500, 804, 0.3, i, j);
      if (s) add(s[0], s[1], 130 + s[2] * 110);
    }
  }
  return made = { list, grid };
}

/** The mountains whose middles are within the box. */
export function peaksIn(x0, y0, x1, y1) {
  const { grid } = peaks(), out = [];
  for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) {
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) {
      for (const p of grid.get(`${i},${j}`) ?? []) if (p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1) out.push(p);
    }
  }
  return out;
}

/** Is (x, y) inside the foot of a mountain? */
export const underPeak = (x, y) => peaksIn(x - 240, y - 180, x + 240, y + 180).some(p => ((x - p.x) / p.r) ** 2 + ((y - p.y) / (p.r * 0.6)) ** 2 < 1);
