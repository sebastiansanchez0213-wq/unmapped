// Veldt outside the town: small places in the long grass, each with its own reason to be there. Groves, stone rings,
// rows of prayer poles, hay being cut, washing out to dry, cold camps. The same every time, and never in the way.

import { MW, MH, PAD, bank, laneDist, quarterAt, hash, fbm } from './veldtmap.js';

const { floor, round, cos, sin, abs, hypot, PI } = Math;
/** What stands only out here: [half width, how deep]. */
export const SIZE = { pole: [8, 8], stone: [26, 16], sheaf: [22, 14], fire: [22, 14] };
/** Goats that belong to nobody in a hurry: [x, y, how many]. */
export const GRAZE = [];
const ring = (n, r, k, v = () => 0) => Array.from({ length: n }, (_, i) => [k, cos(i / n * PI * 2 + 0.4) * r, sin(i / n * PI * 2 + 0.4) * r * 0.72, v(i)]);
const loose = (n, r, k, s, v = 6) => Array.from({ length: n }, (_, i) => { const a = hash(s, i, 61) * PI * 2, d = r * (0.25 + 0.75 * hash(s, i, 62)); return [k, cos(a) * d, sin(a) * d * 0.75, floor(hash(s, i, 63) * v)]; });
const PLACES = {
  grove: s => [...loose(9, 260, 'plume', s), ...loose(3, 240, 'bush', s + 1), ...loose(2, 200, 'stump', s + 2)],
  rocks: s => [...loose(7, 190, 'rock', s), ...loose(2, 170, 'bush', s + 1), ['plume', 20, -30, s % 6]],
  ring: s => [...ring(7, 170, 'stone', i => (i + s) % 6), ['fire', 0, 10, 0]],
  poles: s => { const a = (hash(s, 1, 60) - 0.5) * 1.1, n = 5 + s % 3; return Array.from({ length: n }, (_, i) => ['pole', (i - n / 2) * 104 * cos(a), (i - n / 2) * 104 * sin(a) + (hash(s, i, 64) - 0.5) * 26, (i + s) % 6]); },
  hay: s => [...[0, 1, 2, 3, 4, 5, 6, 7].filter(i => hash(s, i, 65) < 0.84).map(i => ['sheaf', (i % 4 - 1.5) * 112 + (hash(s, i, 66) - 0.5) * 24, floor(i / 4) * 104 - 40, i % 3]), ['hay', 20, -150, s % 2], ['cart', 190, 170, s % 2]],
  wash: s => [['line', -90, -40, s % 6], ['line', 110, 40, (s + 2) % 6], ['line', -60, 130, (s + 4) % 6], ['trough', 230, 60, 0], ['bales', -230, 60, s % 2]],
  camp: s => [['fire', 0, 0, 0], ['bench', -10, -74, 0], ['bench', 20, 86, 1], ['crates', -150, 10, s % 2], ['barrel', 140, 14, s % 2], ['pole', 176, -76, s % 6]],
  yard: s => [['loom', -60, -30, s % 2], ['wheel', 90, 30, s % 2], ['bales', 60, -110, 0], ['stump', -140, 70, 1], ['crates', -170, -60, 0]],
  thicket: s => [...loose(8, 210, 'bush', s), ...loose(2, 160, 'rock', s + 3)],
  herd: s => [['trough', 0, -50, s % 2], ['rock', 170, 60, s % 6], ['bush', -180, -40, s % 6]],
};
/** Rows like the town's own things. taken(x, y, r) says whether something stands there already. */
export function wild(taken) {
  const out = [], W = 760, H = 610, names = Object.keys(PLACES); let last = '';
  for (let j = 0; j * H < MH; j++) for (let i = 0; i * W < MW; i++) {
    const s = j * 41 + i + 3, cx = i * W + 200 + hash(i, j, 51) * (W - 400), cy = j * H + 180 + hash(i, j, 52) * (H - 330); if (cx < 260 || cx > MW - 260 || cy < 300 || cy > MH - 260 || quarterAt(cx, cy) || bank(cx, cy) < 150 || laneDist(cx, cy) < 110) continue;
    const z = fbm(i * 1.7, j * 1.7, 3, 53), h = hash(i, j, 54), pick = z > 0.6 ? ['rocks', 'ring', 'thicket', 'poles'] : z < 0.42 ? ['hay', 'wash', 'herd', 'yard'] : ['grove', 'herd', 'poles', 'camp', 'grove', 'hay']; let k = pick[floor(h * pick.length)]; if (k === last) k = names[(names.indexOf(k) + 1 + s % 5) % names.length]; last = k;
    if (k === 'herd') GRAZE.push([round(cx), round(cy + 60), 4 + s % 4]);
    for (const [t, dx, dy, v] of PLACES[k](s)) { const x = round(cx + dx), y = round(cy + dy), r = SIZE[t]?.[0] ?? 40; if (x < 120 || x > MW - 120 || y < 260 || y > MH - 90 || quarterAt(x, y) || bank(x, y) < 70 || laneDist(x, y) < 50 + r || hypot(x - PAD.x, y - PAD.y) < 360 || taken(x, y, 44) || out.some(o => abs(o[1] - x) < 74 && abs(o[2] - y) < 58)) continue; out.push([t, x, y, v]); }
  }
  return out;
}
