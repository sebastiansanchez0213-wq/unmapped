// The Earth-like planets: grass, water, woods, a few villages and five sights to find. One set of rules for all of
// them; each planet is only a row of numbers and colours. The galaxy screen (client/cosmos.js) makes more of them
// on the spot, with `advanced` set, which turns the woods into cities. No drawing, no input.

import { fbm, hash } from './smallplanet.js';

export const MW = 12000, MH = 9000;
export const PAD = { x: 6000, y: 4500, down: 5700 };
export const WATER = 0, SAND = 1, GRASS = 2, WOODS = 3, ROCK = 4, PATH = 5;

export const EARTHS = [
  { name: 'Verdalis', seed: 301, blurb: 'GREEN HILLS AND RIVERS', glow: [90, 255, 220], music: 'tune_breeze', tree: 'round', wet: 0.34, high: 0.7, woods: 0.55,
    water: [52, 122, 196], sand: [214, 196, 140], grass: [92, 160, 74], forest: [66, 128, 60], rock: [128, 128, 120], leaf: [46, 112, 52], roof: [190, 92, 66] },
  { name: 'Pelagos', seed: 417, blurb: 'A THOUSAND WARM ISLANDS', glow: [255, 200, 80], music: 'tune_drift', tree: 'palm', wet: 0.47, high: 0.74, woods: 0.57,
    water: [36, 140, 178], sand: [236, 216, 158], grass: [104, 176, 92], forest: [72, 146, 78], rock: [150, 134, 116], leaf: [40, 138, 70], roof: [222, 150, 60] },
  { name: 'Marigold', seed: 523, blurb: 'GOLDEN PRAIRIE TO THE SKY', glow: [190, 130, 255], music: 'tune_road', tree: 'round', wet: 0.28, high: 0.76, woods: 0.64,
    water: [64, 132, 188], sand: [206, 180, 118], grass: [196, 166, 62], forest: [168, 138, 48], rock: [140, 118, 92], leaf: [196, 104, 36], roof: [120, 74, 60] },
  { name: 'Sakurel', seed: 631, blurb: 'IT IS ALWAYS IN BLOOM', glow: [110, 200, 255], music: 'tune_long', tree: 'blossom', wet: 0.35, high: 0.72, woods: 0.52,
    water: [86, 150, 202], sand: [226, 208, 184], grass: [126, 176, 106], forest: [108, 156, 96], rock: [150, 142, 146], leaf: [240, 150, 188], roof: [86, 92, 140] },
  { name: 'Redmesa', seed: 743, blurb: 'CANYON COUNTRY', glow: [80, 240, 255], music: 'tune_neon', tree: 'cactus', wet: 0.24, high: 0.6, woods: 0.62,
    water: [60, 150, 160], sand: [226, 180, 118], grass: [204, 142, 90], forest: [188, 126, 80], rock: [156, 78, 52], leaf: [70, 128, 72], roof: [236, 222, 190] },
  { name: 'Highpine', seed: 857, blurb: 'COLD LAKES AND TALL PINES', glow: [255, 110, 140], music: 'tune_drift', tree: 'pine', wet: 0.37, high: 0.64, woods: 0.46,
    water: [44, 96, 148], sand: [170, 170, 156], grass: [96, 134, 96], forest: [64, 102, 80], rock: [186, 192, 200], leaf: [30, 80, 58], roof: [150, 60, 52] },
];

const SIGHTS = [
  ['arch', 'THE JUMP GATE', 'It opens onto another galaxy. The people who built it use it for errands.'],
  ['tower', 'THE ORBITAL NEEDLE', 'It does not stop at the sky. It goes on to their ring round the sun.'],
  ['tree', 'THE CAGED STAR', 'A real sun, folded small enough to park. It powers one afternoon of their weather.'],
  ['probe', 'A FALLEN PROBE', 'Human letters on the side. Beside it, a label in their writing: "primitive, do not tease".'],
  ['stones', 'THE STORM PYLONS', 'They are not catching the lightning. They are making it, to order.'],
];
const villagesOf = new Map();
/** Where the villages and sights are: the same every visit. */
export function layout(d) {
  let l = villagesOf.get(d.name);
  if (l) return l;
  const turn = hash(1, 2, d.seed) * 6.28;
  const villages = [0, 1, 2].map(i => {
    const a = turn + i * 2.1, far = 1700 + hash(i, 4, d.seed) * 1100;
    const x = Math.round(PAD.x + Math.cos(a) * far), y = Math.round(PAD.y + Math.sin(a) * far * 0.8);
    const houses = Array.from({ length: 6 }, (_, k) => {
      const b = k * 1.256 + hash(i, k, d.seed) * 0.5, r = k ? 450 + hash(k, i, d.seed + 1) * 120 : 0;
      return { x: Math.round(x + Math.cos(b) * r * 1.25), y: Math.round(y + Math.sin(b) * r * 0.85 - 140), kind: 'house', n: k ? k + i * 5 : i, r: 120 };
    });
    return { x, y, houses };
  });
  const sights = (d.sights ?? SIGHTS).map(([kind, name, text], i) => {
    const a = turn + 1 + i * 1.256, far = 2900 + hash(i, 9, d.seed) * 1100;
    return { kind, name, text, i, r: 74, x: Math.round(PAD.x + Math.cos(a) * far * 1.25), y: Math.round(PAD.y + Math.sin(a) * far * 0.9) };
  });
  villagesOf.set(d.name, l = { villages, sights });
  return l;
}

const toLine = (x, y, a, b) => {
  const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - a.x - dx * t, y - a.y - dy * t);
};
export const street = v => ((v % 720) + 720) % 720 < 110;

export function terrain(d, x, y) {
  const { villages, sights } = layout(d);
  const wob = (fbm(x, y, 380, d.seed + 40) - 0.5) * 150;
  for (const v of villages) if (toLine(x + wob, y + wob, PAD, v) < 46 || Math.hypot(x - v.x, (y - v.y) * 1.2) + wob * 0.3 < 560) return PATH;
  if (d.advanced && (street(x) || street(y))) return PATH;
  if (Math.hypot(x - PAD.x, y - PAD.y) < 520 || Math.hypot(x - PAD.x, y - PAD.down) < 420) return GRASS;
  for (const v of villages) if (Math.hypot(x - v.x, y - v.y) < 820) return GRASS;
  for (const s of sights) if (Math.hypot(x - s.x, y - s.y) < 300) return GRASS;
  const e = fbm(x, y, 2400, d.seed);
  if (e < d.wet) return WATER;
  if (e < d.wet + 0.025) return SAND;
  if (e > d.high) return ROCK;
  return fbm(x, y, 1300, d.seed + 9) > d.woods ? WOODS : GRASS;
}

const cells = new Map();
/** The tree, rock or tower standing in one square of the planet, if any. */
function growth(d, i, j) {
  const key = `${d.name} ${i} ${j}`;
  let p = cells.get(key);
  if (p !== undefined) return p;
  p = null;
  const size = d.advanced ? 330 : 150;
  const x = Math.round((i + 0.2 + hash(i, j, d.seed + 2) * 0.6) * size), y = Math.round((j + 0.2 + hash(i, j, d.seed + 3) * 0.6) * size);
  const k = terrain(d, x, y), h = hash(i, j, d.seed + 4);
  const { villages, sights } = layout(d);
  const free = !villages.some(v => Math.hypot(x - v.x, y - v.y) < 860) && !sights.some(s => Math.hypot(x - s.x, y - s.y) < 300)
    && Math.hypot(x - PAD.x, y - PAD.y) > (d.advanced ? 270 : 620) && Math.hypot(x - PAD.x, y - PAD.down) > (d.advanced ? 270 : 520);
  const n = Math.floor(hash(i, j, d.seed + 5) * 1000);
  if (free && d.advanced) {
    if ((k === GRASS && h < 0.8) || (k === WOODS && h < 0.95)) {
      if (!street(x) && !street(y)) p = { x, y, kind: 'spire', n, r: 100 };
    } else if (k === GRASS && h > 0.9) p = { x, y, kind: 'tree', n, r: 24 };
  } else if (free) {
    if ((k === WOODS && h < 0.72) || (k === GRASS && h < 0.07)) p = { x, y, kind: 'tree', n, r: 26 };
    else if (k === ROCK && h < 0.4) p = { x, y, kind: 'rock', n, r: 34 };
    else if (k === GRASS && h > 0.8) p = { x, y, kind: 'flowers', n, r: 0 };
  }
  if (cells.size > 40000) cells.clear();
  cells.set(key, p);
  return p;
}

/** Everything standing between those corners. */
export function things(d, x0, y0, x1, y1) {
  const size = d.advanced ? 330 : 150, out = [];
  for (let j = Math.floor(y0 / size); j <= y1 / size; j++) for (let i = Math.floor(x0 / size); i <= x1 / size; i++) {
    const p = growth(d, i, j);
    if (p) out.push(p);
  }
  const { villages, sights } = layout(d);
  for (const t of [...villages.flatMap(v => v.houses), ...sights]) if (t.x > x0 && t.x < x1 && t.y > y0 && t.y < y1) out.push(t);
  return out;
}

export function blocked(d, x, y) {
  if (x < 40 || y < 40 || x > MW - 40 || y > MH - 40) return true;
  if (terrain(d, x, y) === WATER) return true;
  return things(d, x - 160, y - 160, x + 160, y + 160).some(t => t.r && Math.hypot(x - t.x, (y - t.y) * 1.5) < t.r);
}

const near = (d, p) => layout(d).sights.find(s => Math.hypot(p.x - s.x, p.y - s.y) < 170);
const say = (p, text) => { p.notice = text; p.noticeId++; };
const tell = (p, ...lines) => { p.talk = { n: (p.talk?.n ?? 0) + 1, lines }; };
const count = ws => ws.found.filter(Boolean).length;

export const earthWorld = d => ({
  name: d.name,
  mapW: MW,
  mapH: MH,
  pad: PAD,
  create: () => ({ found: [false, false, false, false, false] }),
  solid: (ws, x, y) => blocked(d, x, y),
  arrive(state, ws, player) {
    tell(player, `${d.name.toUpperCase()}: ${d.blurb}.`, 'Air you can breathe, water you could swim in. Glowing roads lead out to three of their machine complexes.', 'Five sights are worth finding. Nothing here is in a hurry.');
  },
  walked() {},
  tick() {},
  target: (state, ws, player) => { const s = near(d, player); return s && !ws.found[s.i] ? { x: s.x, y: s.y } : null; },
  use(state, ws, player) {
    const s = near(d, player);
    if (!s) return;
    ws.found[s.i] = true;
    say(player, `${s.name} (${count(ws)} OF 5)`);
    tell(player, `${s.name}.`, s.text);
  },
  objectives: ws => layout(d).sights.map(s => [ws.found[s.i] ? `${s.name}: SEEN` : `FIND ${s.name}`, ws.found[s.i]]),
  music: () => d.music,
});

// each of these worlds was settled by a different people, who build their own way (client/cultures.js)
EARTHS.forEach((d, i) => { d.culture = i + 1; d.cseed = i * 7 + 3; });
