// Two places inside the town that are not rooms: the market hall with its clapping doors, and the cellar under the
// river. Both are floors of 4-pixel dots, painted once. Drawing only.

import { land, picture, stamp, tone, mix, hash, fbm, rect, dot, quad, rough } from './dots.js';
import { stone, brick, planks } from './veldthouses.js';
import { RUN, CEL, shutter } from '../sim/veldt.js';
import { MARKS } from '../sim/veldtmap.js';

const { floor, round, abs, sin } = Math, S = { rag: 0 };
const VOID = '#120a14', RX = RUN.x / 4, RY = RUN.y / 4, RW = RUN.w / 4, RH = RUN.h / 4;
const CLOTHS = [['#a03c50', '#e8c878'], ['#3f6a8a', '#e4d4b0'], ['#5a7a4a', '#d8c48c'], ['#7a4a78', '#e8b868']];
/** The market hall: boards underfoot, stalls painted on the back wall, a gold edge like a stage. */
export const runFloor = land((x, y) => {
  const a = x - RX, b = y - RY; if (a < -3 || a > RW + 3 || b < -34 || b > RH + 5) return VOID; if (a < 0 || a > RW) return a < -2 || a > RW + 2 ? '#24121a' : '#5a3a2c';
  if (b < 8) { const n = floor(a / 40), u = a - n * 40, [c, e] = CLOTHS[((n % 4) + 4) % 4]; if (b < -31) return '#24121a'; if (b < -26) return tone('#8a5a38', b === -31 ? 0.3 : 0); if (b > 5) return b === 6 ? '#24121a' : '#4e3230'; if (u < 4) return planks(x, y, '#8a5a38'); if (b < -14) { const s = floor(u / 4) % 2, low = -14 - ((u % 8) < 4 ? 0 : 1); return b > low - 1 ? '#24121a' : s ? c : e; } if (b < -2) { const h = hash(floor(u / 5), n, 4); return (u % 5 === 0 || b < -13 + floor(h * 6)) ? '#2a1a24' : [c, e, '#d8b080', '#8a8698'][floor(h * 39) % 4]; } return planks(x, y, '#a8764a'); }
  if (b > RH) return b > RH + 3 ? '#24121a' : '#e0a838'; const r = floor(b / 5), m = ((b % 5) + 5) % 5, c = hash(floor((a + r * 13) / 30), r, 6) < 0.4 ? '#b4804e' : '#a87346'; return m === 4 ? tone(c, -0.3) : (a + r * 13) % 30 === 0 ? tone(c, -0.35) : m === 0 ? tone(c, 0.12) : c;
}, { n: 32, keep: 110 });
const leaf = (s, f) => picture(`vrun ${s} ${f}`, 13, 54, () => { const was = rough(0), h = s === 2 ? 46 : s === 1 ? 14 + f * 3 : 10; quad(1, 1, 10, h, '#8a3440', (x, y, c) => (x === 6 ? tone(c, -0.3) : y % 9 === 0 ? tone(c, -0.18) : c), S); rect(1, h - 3, 10, 2, '#e0a838'); if (s === 2) { rect(3, 14, 6, 2, '#24121a'); rect(3, 20, 6, 3, '#f0e4cc'); rect(3, 21, 6, 1, '#24121a'); } rough(was); });
/** The doors, as things that stand in the hall. */
export function runStanding(ctx, ws, cx, cy, clock) {
  const list = []; RUN.doors.forEach(([d], i) => { const s = shutter(ws, i), x = RUN.x + d; if (x < cx - 60 || x > cx + 1020) return; list.push({ y: s === 2 ? RUN.y + RUN.h - 26 : RUN.y + 20, draw: () => stamp(ctx, leaf(s, floor(clock / 3) % 2), x + (s === 1 && clock % 4 < 2 ? 4 : 0), RUN.y + 218, cx, cy) }); }); return list;
}

/** The cellar: wet flagstones, thick walls, and a gold thread along the way through. */
const CX = CEL.x / 4, CY = CEL.y / 4, WALLS = CEL.walls.map(r => r.map(v => v / 4)), WAY = [[86, 120], [200, 400], [330, 580], [500, 640], [590, 420], [640, 180], [800, 130], [900, 300], [960, 560], [1100, 640], [1190, 420], [1280, 150], [1420, 180], [1460, 420], [1480, 640]];
export const cellarFloor = land((x, y) => {
  const a = x - CX, b = y - CY, w = CEL.w / 4, h = CEL.h / 4; if (a < -4 || b < -26 || a > w + 4 || b > h + 4) return VOID;
  const face = (top, u) => (top < 0 ? '#24121a' : brick(x, y, tone('#6a5668', -top * 0.012)));
  if (b < 7) return b < -24 ? '#24121a' : face(b + 24, a); if (a < 5 || a > w - 5 || b > h - 2) return brick(x, y, '#4a3a4c');
  for (const [u, v, W2, H2] of WALLS) if (a >= u && a < u + W2 && b >= v - 14 && b < v + H2) return a === u || a >= u + W2 - 1 || b < v - 13 ? '#1c1018' : b > v + H2 - 15 ? face(b - (v + H2 - 15), a) : brick(x, y, '#54445a');
  const wet = fbm(x, y, 16, 88); if (wet > 0.62) return wet > 0.66 ? ((x + y * 3) % 17 < 4 && y % 4 === 0 ? '#5a8aa0' : '#2c4a62') : '#3a3a4c'; return stone(x, y, fbm(x, y, 11, 89) > 0.55 ? '#74667a' : '#6a5c70');
}, { n: 32, keep: 110 });
const ladderUp = picture.bind(null, 'vladderup', 16, 48, () => { for (const x of [2, 11]) quad(x, 0, 3, 46, '#d0a870', null, S); for (let y = 3; y < 45; y += 6) { rect(4, y, 8, 2, '#e4c48c'); rect(4, y + 2, 8, 1, '#4e3230'); } });
export function cellarPaint(ctx, ws, cx, cy, clock, line) { cellarFloor(ctx, cx, cy); line(WAY.map(([x, y]) => [CEL.x + x, CEL.y + y])); }
export const cellarStanding = (ctx, cx, cy) => CEL.ladders.map(([, x, y]) => ({ y: CEL.y + y - 40, draw: () => stamp(ctx, ladderUp(), CEL.x + x, CEL.y + y + 6, cx, cy) }));
export const cellarLights = () => CEL.ladders.map(([, x, y]) => [CEL.x + x, CEL.y + y - 20, 26]);
export { MARKS };
