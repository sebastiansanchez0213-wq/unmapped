// The sky city's sectors and roads (sim/aero.js). Seven sectors, each with its own look, and a handful of winding
// roads between them: every road is its own shape, so no two stretches of the city are laid out alike. No drawing.

const CX = 16000, CY = -20000; // the middle of the city (CITY in aero.js)
const rel = (x, y) => [CX + x, CY + y];

export const DISTRICTS = [
  { key: 'harbour', name: 'THE HARBOUR', at: rel(0, 10800) },
  { key: 'old', name: 'THE OLD TOWN', at: rel(0, 500) },
  { key: 'works', name: 'THE ENGINE WORKS', at: rel(-12000, -6500) },
  { key: 'glass', name: 'THE GLASS GARDENS', at: rel(12000, -6500) },
  { key: 'lagoon', name: 'THE LAGOON', at: rel(-12000, 6500) },
  { key: 'market', name: 'THE RAINBOW MARKET', at: rel(12000, 6500) },
  { key: 'night', name: 'THE NIGHT QUARTER', at: rel(0, -10500) },
];
/** Which sector this spot belongs to. The borders wander. */
export function districtAt(x, y) {
  const px = x + Math.sin(y / 830) * 420 + Math.sin(y / 2100 + 2) * 600, py = y + Math.sin(x / 970) * 380 + Math.sin(x / 2400) * 500;
  let best = 0, near = Infinity;
  for (let i = 0; i < DISTRICTS.length; i++) {
    const [a, b] = DISTRICTS[i].at, d = (px - a) ** 2 + ((py - b) * 1.25) ** 2;
    if (d < near) { near = d; best = i; }
  }
  return best;
}

export const ROAD = 110; // half a road's width
const ROUTES = [
  [[0, 13500], [700, 11300], [-700, 9100], [500, 6400], [-1100, 4300], [300, 2500], [1000, 2000]],
  [[-700, 9100], [-3600, 10300], [-6400, 8300], [-8900, 9400], [-11000, 8300]],
  [[700, 11300], [3900, 9500], [6300, 10800], [8900, 8300], [11000, 8000]],
  [[300, 2500], [-2500, 900], [-3800, -2100], [-7300, -3200], [-8600, -5700], [-11000, -5700]],
  [[1000, 2000], [3500, 500], [6100, -1100], [6700, -4100], [9300, -4500], [11000, -5700]],
  [[1000, 2000], [2700, -1400], [500, -3900], [-1600, -6900], [200, -9500], [1900, -11900]],
  [[-11000, -5700], [-8300, -9900], [-5200, -8500], [-1600, -6900]],
  [[200, -9500], [3900, -8600], [6000, -10900], [9500, -9100], [11000, -5700]],
  [[-11000, -5700], [-15400, -3500], [-13900, 700], [-16600, 3900], [-14100, 6200], [-11000, 8300]],
  [[11000, -5700], [15300, -2600], [13100, 1500], [16700, 4100], [14300, 6600], [11000, 8000]],
  [[-3800, -2100], [-5600, 800], [-9200, 500], [-10100, 3400], [-13900, 700]],
  [[6100, -1100], [8800, 1900], [7400, 4700], [8900, 8300]],
  [[500, 6400], [3600, 5200], [3900, 2900], [7400, 4700]],
];

// each route is rounded off and given a small wobble of its own, then cut into short straight pieces
export const PIECES = []; // [ax, ay, bx, by, how far along its road]
const curve = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
ROUTES.forEach((route, r) => {
  const P = route.map(([x, y]) => rel(x, y));
  let last = P[0], along = 0;
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i - 1] ?? P[i], b = P[i], c = P[i + 1], d = P[i + 2] ?? c, len = Math.hypot(c[0] - b[0], c[1] - b[1]), n = Math.max(2, Math.ceil(len / 260));
    for (let k = 1; k <= n; k++) {
      const t = k / n, nx = -(c[1] - b[1]) / len, ny = (c[0] - b[0]) / len, w = Math.sin(t * Math.PI) * Math.sin(t * Math.PI * (2 + (r + i) % 3) + r * 1.9 + i) * 170;
      const p = [curve(a[0], b[0], c[0], d[0], t) + nx * w, curve(a[1], b[1], c[1], d[1], t) + ny * w];
      PIECES.push([last[0], last[1], p[0], p[1], along]);
      along += Math.hypot(p[0] - last[0], p[1] - last[1]);
      last = p;
    }
  }
});

const SQ = 1000, FAR = 600, near = new Map();
for (const s of PIECES)
  for (let i = Math.floor((Math.min(s[0], s[2]) - FAR) / SQ); i <= Math.floor((Math.max(s[0], s[2]) + FAR) / SQ); i++)
    for (let j = Math.floor((Math.min(s[1], s[3]) - FAR) / SQ); j <= Math.floor((Math.max(s[1], s[3]) + FAR) / SQ); j++) {
      const key = i * 1000 + j;
      if (!near.has(key)) near.set(key, []);
      near.get(key).push(s);
    }
/** How far to the nearest road (anything past 600 is just "far"), and how far along it that spot is. */
export function roadAt(x, y) {
  let d = FAR * FAR, along = 0;
  for (const [ax, ay, bx, by, s] of near.get(Math.floor(x / SQ) * 1000 + Math.floor(y / SQ)) ?? []) {
    const vx = bx - ax, vy = by - ay, len = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / len));
    const e = (x - ax - vx * t) ** 2 + (y - ay - vy * t) ** 2;
    if (e < d) { d = e; along = s + t * Math.sqrt(len); }
  }
  return { d: Math.sqrt(d), along };
}
export const roadFar = (x, y) => roadAt(x, y).d;
