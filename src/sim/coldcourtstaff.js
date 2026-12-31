// The staff of Coldcourt: several hundred tiny people, about as clever as fish. A job is a habit: they do what the one in
// front does, forget what they are carrying, queue for nothing, walk into walls, fall in the soup, run from a noise and
// crowd round anything warm. (The hats are the King's idea.) Where everyone is follows from the clock alone (ws.t), so
// nothing about them is saved, everybody sees the same crowd, and only those near the screen cost any time. A crew is a
// line on a path, a queue, a load being carried, a row of scrubbers, a heap of people reaching for something. In every
// line somebody slips at the same bad spot, and the rest arrive on top. No drawing, no input.

import { hash } from './smallplanet.js';
import { ROADS, LIFTS, HOMES, solid } from './coldcourtmap.js';
import { inHome } from './coldcourthomes.js';

export const JOBS = ['cook', 'scrub', 'guard', 'wash', 'lamp', 'page', 'stoker', 'dust', 'bell', 'knit', 'clerk', 'shovel', 'kid', 'bare'];
const LIE = 84; // how long somebody who slipped lies there

/** A path with its lengths. `round`: it comes back to where it began. */
function road(pts, round = true) {
  const p = round ? [...pts, pts[0]] : pts, len = [0];
  for (let i = 1; i < p.length; i++) len.push(len[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return { p, len, L: len[len.length - 1] };
}
function along(r, d) {
  d = Math.max(0, Math.min(r.L, d));
  let i = 1; while (i < r.len.length - 1 && r.len[i] < d) i++;
  const [a, b] = [r.p[i - 1], r.p[i]], k = (d - r.len[i - 1]) / (r.len[i] - r.len[i - 1] || 1), dx = b[0] - a[0], dy = b[1] - a[1];
  return [a[0] + dx * k, a[1] + dy * k, Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down'];
}
/** How far along you are after t ticks, if you lie down for a while at each bad spot: [distance, ticks you have lain there, or -1]. */
function pace(c, t) {
  const L = c.r.L, T = L / c.v + LIE * c.slips.length; let tt = ((t % T) + T) % T, d = 0;
  for (const s of c.slips) { const n = (s * L - d) / c.v; if (tt < n) return [d + tt * c.v, -1]; tt -= n; d = s * L; if (tt < LIE) return [d, tt]; tt -= LIE; }
  return [d + tt * c.v, -1];
}
/** There on one side of a way and back on the other. */
function both(pts, off = 16) {
  const side = s => pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1; return [p[0] - dy / n * off * s, p[1] + dx / n * off * s]; });
  return [...side(1), ...side(-1).reverse()];
}
const oval = (x, y, rx, ry, n = 10) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * Math.PI * 2) * rx, y + Math.sin(i / n * Math.PI * 2) * ry]);

const CREWS = [];
const add = (kind, room, o) => { const c = { id: CREWS.length, kind, room, jobs: ['page'], v: 1.6, gap: 34, slips: [], n: 1, from: 0, to: 99, ...o }; if (o.pts) c.r = road(o.pts, kind === 'line' || (kind === 'haul' && !o.once)); const xs = o.pts ? o.pts.map(p => p[0]) : [o.x], ys = o.pts ? o.pts.map(p => p[1]) : [o.y], m = (o.rx ?? 40) + 60; c.box = [Math.min(...xs) - m, Math.min(...ys) - m - (o.lift ?? 0), Math.max(...xs) + m + (o.wide ?? 0), Math.max(...ys) + m + (o.trip ? 130 : 0)]; CREWS.push(c); return c; };
const line = (room, pts, n, jobs, o = {}) => add('line', room, { pts, n, jobs, ...o });
const crowd = (room, x, y, rx, ry, n, jobs, mode = 'idle', o = {}) => add('crowd', room, { x, y, rx, ry, n, jobs, mode, ...o });
const haul = (room, pts, thing, n, o = {}) => add('haul', room, { pts, thing, n, wide: 160, jobs: ['page', 'wash', 'scrub'], ...o });
const scrub = (room, x, y, n, o = {}) => add('scrub', room, { x, y, n, wide: n * 34, jobs: ['scrub'], ...o });
const heap = (room, x, y, n, jobs, o = {}) => add('heap', room, { x, y, n, jobs, lift: n * 24, ...o });
const climb = (room, x, y, h, n, jobs, o = {}) => add('climb', room, { x, y, n, jobs, lift: h, ...o });
const bump = (room, x, y, dx, dy, n, jobs) => add('bump', room, { x, y, dx, dy, n, jobs, rx: 130 }); // a wall, and which way is away from it
const relay = (room, pts, n, item, jobs, o = {}) => add('relay', room, { pts, n, item, jobs, ...o });

// ---- outside
const bit = (r, a, b) => { const q = ROADS[r][1]; return q.slice(Math.floor(q.length * a), Math.ceil(q.length * b)); };
// The one thing that happens in this village: whatever is warm is carried up the street to the King, on the right, and
// they come back down the other side with nothing. half 1: only the way up is loaded. When he is beaten it turns round.
const STREET = bit(0, 0.17, 1);
line('out', both(STREET, 34), 46, ['page', 'cook', 'stoker', 'knit', 'wash', 'shovel'], { gap: 216, v: 1.5, slips: [0.21], carry: ['wood', 'soup', 'blanket', 'coal', 'wood', 'soup', 'bread'], half: 1, to: 7 });
line('out', both(STREET, 34), 46, ['page', 'cook', 'stoker', 'knit', 'wash', 'shovel'], { gap: 216, v: 1.5, slips: [0.71], carry: ['wood', 'soup', 'blanket', 'coal', 'wood', 'soup', 'bread'], half: 2, from: 8 });
haul('out', STREET, 'log', 10, { v: 1.2, once: 4700, off: 300, to: 7 }); haul('out', STREET, 'pillow', 8, { v: 1.2, once: 4700, off: 2500, to: 7 });
haul('out', [...STREET].reverse(), 'log', 10, { v: 1.2, once: 4700, off: 300, from: 8 });
// each lane has somebody on it who is on his way to the house at the end
line('out', both(ROADS[1][1], 13), 5, ['scrub', 'page'], { gap: 120, v: 1.1, slips: [0.4], carry: ['ice', 'ice', null], half: 2 }); line('out', both(ROADS[2][1], 13), 4, ['clerk', 'page'], { gap: 130, v: 1.1, carry: ['blanket', null] });
line('out', both(ROADS[3][1], 13), 4, ['bell'], { gap: 120, v: 1, slips: [0.45], carry: ['lantern', null] }); line('out', both(ROADS[4][1], 13), 4, ['lamp', 'kid'], { gap: 130, v: 1.1, carry: ['parcel', null] });
// the wood yard, where it begins
crowd('out', 4060, 9226, 90, 14, 7, ['stoker', 'shovel'], 'saw'); crowd('out', 3960, 9110, 60, 16, 4, ['shovel'], 'shovel'); line('out', both([[4010, 9120], [3900, 8990], [3900, 8850]], 13), 8, ['stoker', 'page'], { gap: 74, v: 1.2, carry: ['wood'], half: 1 });
// the square: cold hands round a cold fire, and afterwards a feast
crowd('out', 7150, 8140, 130, 46, 14, ['shovel', 'cook', 'knit', 'kid', 'page', 'wash'], 'shiver', { to: 1 }); crowd('out', 7150, 8140, 150, 58, 20, ['shovel', 'cook', 'knit', 'kid', 'page', 'wash'], 'warm', { from: 2, to: 7 });
for (const [x, y, i] of [[6990, 8040, 0], [7310, 8040, 1], [6990, 8200, 2], [7310, 8200, 3]]) crowd('out', x, y - 72, 78, 6, 7, ['cook', 'page', 'wash', 'guard', 'kid'], 'feast', { from: 8, carry: ['mug', 'bread', 'soup'], seed: i });
line('out', oval(7150, 8130, 216, 116, 16), 13, ['kid', 'cook', 'bell', 'page', 'knit', 'stoker'], { gap: 84, v: 1.5, from: 8, dance: true, slips: [0.4] }); crowd('out', 7150, 8330, 120, 14, 9, ['bell', 'lamp', 'knit'], 'sing', { from: 8 });
// and in the houses
const inside = (i, x, y, rx, ry, n, jobs, mode, o = {}) => crowd('home' + i, ...inHome(i, x, y), rx, ry, n, jobs, mode, o);
inside(0, 210, 414, 96, 6, 5, ['page', 'wash', 'kid'], 'feast', { carry: ['soup'] }); inside(0, 210, 530, 90, 10, 3, ['kid', 'page'], 'sit'); inside(0, 780, 420, 60, 30, 5, ['stoker', 'cook'], 'warm'); climb('home0', ...inHome(0, 330, 352), 120, 2, ['cook'], { carry: ['oar'] });
inside(1, 480, 286, 280, 8, 9, ['knit'], 'knit'); inside(1, 330, 236, 200, 6, 6, ['knit'], 'knit', { lift: 116 }); inside(1, 620, 500, 90, 30, 5, ['knit', 'kid'], 'knit');
inside(2, 780, 500, 50, 24, 3, ['bell'], 'saw'); inside(2, 280, 460, 120, 30, 5, ['bell', 'kid'], 'cheer');
inside(3, 210, 470, 100, 14, 4, ['shovel'], 'saw'); line('home3', [[420, 540], [840, 530], [846, 500], [430, 510]].map(q => inHome(3, ...q)), 4, ['kid', 'shovel'], { gap: 210, v: 3, skate: true, slips: [0.48] });
inside(4, 300, 530, 160, 24, 5, ['scrub', 'page'], 'saw'); inside(4, 720, 530, 90, 24, 4, ['scrub'], 'shiver');
inside(5, 700, 500, 90, 24, 4, ['page', 'wash'], 'fold');
inside(6, 200, 330, 70, 20, 4, ['lamp', 'kid'], 'saw'); inside(6, 780, 400, 60, 40, 5, ['kid'], 'cheer');
line('out', [[4010, 1500], [4014, 1200], [4062, 1062], [4220, 1004], [4700, 990], [10760, 990], [11240, 1004], [11398, 1062], [11446, 1200], [11450, 1500], [11450, 6400], [11444, 6760], [11394, 6906], [11240, 6962], [10760, 6980], [4700, 6980], [4220, 6962], [4066, 6906], [4014, 6760], [4010, 6400]], 60, ['kid', 'page', 'guard', 'cook', 'knit', 'wash'], { gap: 180, v: 3.4, skate: true, slips: [0.43, 0.9] });
line('out', [[7900, 6930], [9000, 6900], [10400, 6940], [10400, 7060], [9000, 7070], [7900, 7060]], 10, ['kid', 'kid', 'guard'], { gap: 44, v: 3, skate: true, slips: [0.5] });
line('out', [[7000, 6900], [7600, 6930], [7600, 7060], [6900, 7050], [6200, 7020], [6300, 6900]], 11, ['page', 'cook', 'bell'], { gap: 40, v: 2.8, skate: true, slips: [0.3] });
add('queue', 'out', { pts: [[7700, 6792], [7450, 6800], [7020, 6780], [6560, 6810], [6000, 6780]], n: 34, gap: 42, jobs: ['page', 'cook', 'wash', 'lamp', 'bell', 'scrub', 'knit', 'stoker'], trip: true });
heap('out', 4120, 8300, 5, ['kid']); crowd('out', 4260, 8330, 50, 20, 5, ['kid'], 'cheer');
crowd('out', 10420, 9150, 70, 34, 6, ['shovel', 'page'], 'sit');
line('out', oval(11150, 9330, 900, 300, 14), 16, ['kid', 'cook', 'page', 'guard'], { gap: 120, v: 3, skate: true, slips: [0.2, 0.62] });
line('out', both(bit(8, 0.12, 0.6), 16), 8, ['shovel', 'lamp', 'kid'], { gap: 90, slips: [0.6], carry: [null, 'lantern', null] });
crowd('out', 12900, 3040, 60, 26, 7, ['kid'], 'cheer');
line('out', both(bit(6, 0.12, 0.45), 14), 7, ['stoker', 'shovel'], { gap: 80, slips: [0.4], carry: ['wood', null] });
line('out', both(bit(7, 0.1, 0.9), 16), 12, ['page', 'cook'], { gap: 90, slips: [0.35, 0.7], carry: ['fish', 'basket'] });
bump('out', 8700, 6716, 0, 1, 5, ['page', 'cook', 'wash']); crowd('out', 8050, 6838, 56, 20, 7, ['guard', 'page', 'kid'], 'warm');

// ---- the gatehouse
line('gate', [[7000, 6000], [7900, 5930], [8600, 6010], [8600, 6120], [7900, 6070], [7000, 6120]], 18, ['page', 'clerk', 'guard'], { gap: 44, slips: [0.2, 0.66], carry: ['plate', 'parcel', null] });
crowd('gate', 7440, 5860, 60, 22, 7, ['clerk'], 'idle', { carry: ['parcel'] }); bump('gate', 8690, 5676, 0, 1, 3, ['clerk', 'page']); crowd('gate', 7620, 6296, 70, 18, 9, ['page', 'lamp', 'knit'], 'warm');
scrub('gate', 8060, 6220, 7); heap('gate', 8560, 6280, 4, ['page', 'dust']);
crowd('gate', 7180, 5850, 150, 10, 10, ['guard'], 'salute'); crowd('gate', 8420, 5850, 150, 10, 8, ['page', 'lamp', 'bell'], 'sit');
haul('gate', [[6860, 6180], [7560, 6210], [8300, 6190], [8720, 6120], [8300, 6150], [7560, 6170]], 'key', 8, { v: 1.2, slips: [0.3] });

// ---- the kitchens
for (const [i, x, y] of [[0, 4720, 5202], [1, 5180, 5232], [2, 5660, 5192]]) line('kitchen', oval(x, y, 74, 24, 12), 5 + i, ['cook'], { gap: 62, v: 0.8, lift: 176, carry: ['oar'] });
for (const [x, y] of [[4810, 5240], [5272, 5270], [5752, 5232]]) climb('kitchen', x, y, 176, 3, ['cook', 'stoker']);
relay('kitchen', [[4520, 4950], [4620, 5120], [4640, 5290]], 9, 'onion', ['cook', 'wash']);
relay('kitchen', [[6080, 4990], [5920, 5070], [5760, 5290]], 9, 'plate', ['page', 'wash']);
haul('kitchen', [[5960, 5120], [5900, 5420], [5300, 5470], [4720, 5400], [5300, 5500], [5920, 5450]], 'spoon', 10, { v: 1.3, slips: [0.28] });
line('kitchen', [[5900, 6200], [5560, 6060], [5240, 5560], [5180, 5330], [5120, 5560], [5420, 6110]], 16, ['cook', 'cook', 'scrub'], { gap: 46, slips: [0.4], carry: ['slice', 'slice', null] });
crowd('kitchen', 5900, 6200, 150, 6, 8, ['cook'], 'saw'); scrub('kitchen', 4840, 6180, 9, { rows: 5 });
crowd('kitchen', 5200, 4950, 260, 14, 14, ['stoker'], 'stoke'); line('kitchen', [[4430, 5380], [4620, 5480], [4900, 4960], [4700, 4950], [4500, 5200]], 10, ['stoker'], { gap: 56, slips: [0.55], carry: ['coal'] });
crowd('kitchen', 6200, 5180, 70, 34, 6, ['cook'], 'salute'); crowd('kitchen', 5420, 5830, 420, 40, 9, ['kid', 'page', 'scrub'], 'sleep'); heap('kitchen', 6066, 5000, 5, ['wash', 'cook']);
for (const [x, y, n] of [[4720, 5202, 1], [5180, 5232, 2], [5660, 5192, 1]]) add('soup', 'kitchen', { x, y, n, lift: 172, jobs: ['cook', 'stoker', 'scrub'] }); // it happens every day
bump('kitchen', 6474, 5860, -1, 0, 3, ['cook', 'scrub']); add('queue', 'kitchen', { pts: [[6330, 5730], [6300, 5960], [6120, 6060], [5960, 6070]], n: 12, gap: 40, jobs: ['cook', 'page', 'wash', 'kid'] }); crowd('kitchen', 5480, 4990, 150, 14, 12, ['kid', 'page', 'scrub', 'bell'], 'warm');

// ---- the yard: these run under your feet
export const YARD = [
  line('yard', [[7010, 4090], [7090, 4090], [7090, 5230], [7010, 5230]], 8, ['wash', 'page'], { gap: 58, v: 2.1, slips: [0.3, 0.8], carry: ['sheet', null] }),
  line('yard', [[7420, 5230], [7360, 5230], [7360, 4120], [7420, 4120]], 12, ['cook', 'shovel'], { gap: 54, v: 2.3, slips: [0.2, 0.62], carry: ['bread', null, 'fish'] }),
  line('yard', [[7420, 4330], [8380, 4330], [8380, 4400], [7420, 4400]], 9, ['guard'], { gap: 48, v: 1.8, slips: [0.35] }),
  line('yard', [[8130, 4470], [8200, 4470], [8200, 5230], [8130, 5230]], 8, ['page', 'bell', 'clerk'], { gap: 50, v: 2.2, slips: [0.25, 0.75], carry: ['bread', null] }),
  line('yard', [[8640, 5200], [8570, 5200], [8570, 4170], [8640, 4170]], 9, ['stoker', 'lamp'], { gap: 60, v: 1.9, slips: [0.5], carry: ['coal', 'lantern'] }),
  line('yard', [[7480, 5180], [8020, 5180], [8020, 5100], [7480, 5100]], 7, ['kid'], { gap: 42, v: 2.7, skate: true, slips: [0.4] }),
];
crowd('yard', 7560, 4080, 50, 16, 5, ['shovel'], 'shovel'); heap('yard', 7930, 4660, 6, ['scrub', 'dust']); heap('yard', 7150, 4316, 3, ['lamp']); crowd('yard', 8560, 4040, 50, 14, 5, ['cook'], 'salute', { to: 1 });
crowd('yard', 6780, 4590, 30, 170, 10, ['clerk', 'kid', 'knit', 'lamp'], 'cheer'); crowd('yard', 8800, 4720, 34, 230, 14, ['kid', 'wash', 'page', 'cook', 'bell'], 'cheer', { carry: ['mug', null, null] }); scrub('yard', 7770, 4960, 7, { rows: 3 }); heap('yard', 6830, 4180, 4, ['page', 'kid']); crowd('yard', 7560, 5250, 130, 10, 9, ['bell', 'knit', 'shovel', 'kid'], 'sing'); bump('yard', 7800, 3994, 0, 1, 5, ['page', 'cook', 'guard']); crowd('yard', 7150, 5072, 60, 18, 7, ['shovel', 'kid', 'wash'], 'warm');

// ---- the laundry
line('wash1', [[9180, 4240], [9560, 4200], [9960, 4260], [9960, 4400], [9560, 4500], [9180, 4420]], 14, ['wash'], { gap: 48, slips: [0.3, 0.75], carry: ['sheet', 'basket', null] });
crowd('wash1', 9300, 4190, 120, 14, 8, ['wash'], 'scrub'); crowd('wash1', 9300, 6200, 80, 14, 6, ['wash'], 'scrub'); scrub('wash1', 9480, 5170, 8, { rows: 2 });
line('wash1', [[9160, 5920], [9500, 5930], [9900, 5900], [9960, 6100], [9660, 6180], [9260, 6260]], 13, ['wash', 'scrub'], { gap: 50, slips: [0.45], carry: ['sock', 'basket'] });
for (const y of [4558, 4858, 5158]) line('wash2', [[10250, y], [11010, y], [11010, y + 2], [10250, y + 2]], 6, ['wash'], { gap: 150, v: 1.1, lift: 126, carry: ['peg'] });
crowd('wash2', 10560, 4180, 120, 40, 9, ['wash'], 'fold'); line('wash2', [[10240, 4320], [10640, 4400], [11020, 4340], [11020, 4260], [10640, 4280]], 12, ['wash', 'page'], { gap: 54, slips: [0.6], carry: ['sheet', 'sock'] });
crowd('wash2', 10520, 6130, 170, 40, 10, ['wash', 'kid'], 'idle', { carry: ['basket', null] }); heap('wash2', 10640, 4640, 4, ['wash']); bump('wash1', 9126, 5130, 1, 0, 3, ['wash']);

// ---- the gallery: the two loads are what you hide behind
export const COVER = [
  haul('gallery', [[5940, 4226], [5330, 4226]], 'carpet', 14, { v: 1.55, once: 620, off: 0 }),
  haul('gallery', [[5290, 4232], [4500, 4232]], 'mirror', 12, { v: 1.35, once: 860, off: 160, slips: [0.45] }),
];
heap('gallery', 6180, 4070, 5, ['dust']); heap('gallery', 5560, 4064, 4, ['dust']); heap('gallery', 4900, 4066, 6, ['dust']); scrub('gallery', 6060, 4410, 8, { rows: 1 }); crowd('gallery', 5640, 4430, 120, 8, 6, ['dust', 'page'], 'salute'); crowd('gallery', 4980, 4430, 90, 8, 5, ['lamp', 'dust'], 'idle');

// ---- the bell stairs, the armoury, the bedroom
crowd('bells', 4960, 3240, 40, 14, 4, ['bell'], 'idle'); crowd('bells', 4800, 2320, 20, 10, 2, ['bell'], 'sleep'); crowd('bells', 4640, 1800, 110, 20, 9, ['bell'], 'cheer'); heap('bells', 4420, 1990, 4, ['bell']);
for (const [i, x, y] of [[0, 5740, 1900], [2, 6160, 1900], [5, 5980, 2344], [8, 6612, 2362]]) climb('arms', x, y, 210, 2 + (i % 2), ['dust', 'scrub'], { carry: ['rag'] });
add('drill', 'arms', { x: 5900, y: 2560, rx: 150, ry: 70, n: 20, jobs: ['guard'] }); line('arms', both([[5520, 2150], [6000, 2100], [6600, 2140]], 14), 14, ['guard', 'scrub'], { gap: 52, slips: [0.3], carry: ['spear', 'rag'] });
heap('arms', 5530, 2640, 4, ['dust', 'clerk']); heap('arms', 5670, 2636, 3, ['clerk']); crowd('arms', 5760, 2700, 40, 10, 4, ['clerk'], 'idle');
haul('bed', [[5560, 3690], [6000, 3700], [6560, 3640], [6000, 3720]], 'pillow', 8, { v: 1, slips: [0.4] }); crowd('bed', 6060, 3420, 270, 40, 12, ['kid', 'wash', 'page'], 'bounce', { lift: 130 }); crowd('bed', 6460, 3200, 50, 16, 4, ['wash'], 'fold');

// ---- inside the walls, and the staff's own rooms
line('crawl', [[6770, 1494], [9230, 1494], [9230, 1532], [6770, 1532]], 40, ['page', 'cook', 'scrub', 'lamp', 'wash', 'stoker'], { gap: 90, v: 2.4, slips: [0.2, 0.7], carry: ['lantern', 'parcel', null, 'bread', 'rag', null] });
crowd('staff', 10860, 2640, 120, 40, 18, ['page', 'cook', 'scrub', 'stoker', 'wash', 'bare'], 'shiver', { to: 6 }); crowd('staff', 10860, 2640, 130, 46, 26, ['page', 'cook', 'scrub', 'stoker', 'wash', 'bare'], 'warm', { from: 7 });
crowd('staff', 10800, 2790, 280, 170, 110, JOBS.slice(0, 13), 'warm', { from: 7, to: 7 }); line('staff', [[9240, 1800], [9480, 2120], [10000, 2140], [10480, 2360], [10620, 2620], [10400, 2380], [9980, 2170], [9440, 2150]], 34, JOBS.slice(0, 13), { gap: 46, v: 1.5, slips: [0.3], from: 7, to: 7 }); // everybody in the castle, because the one in front went
crowd('staff', 9820, 1950, 60, 8, 5, ['page', 'wash'], 'sit', { not: 7 }); crowd('staff', 10110, 1940, 60, 8, 5, ['cook', 'bare'], 'sit', { not: 7 }); crowd('staff', 10500, 1960, 130, 12, 10, ['scrub', 'bell', 'bare'], 'sit', { not: 7 }); crowd('staff', 10900, 1950, 50, 8, 5, ['guard', 'bare'], 'sit', { not: 7 });
crowd('staff', 9600, 2000, 40, 14, 6, ['kid'], 'idle', { not: 7 }); crowd('staff', 9480, 3430, 330, 10, 14, ['bare'], 'sleep'); crowd('staff', 10920, 3400, 150, 10, 7, ['bare'], 'sleep');
line('staff', [[9700, 3200], [10300, 3240], [10700, 3420], [10300, 3400], [9900, 3380]], 14, ['bare', 'scrub', 'page'], { gap: 60, v: 1, slips: [0.5], carry: [null, 'mug'], not: 7 }); crowd('staff', 10160, 3460, 130, 20, 8, ['knit', 'kid'], 'knit', { not: 7 });

// ---- the throne hall, afterwards: the King is asleep in his chair, and everybody is helping
line('throne', oval(7800, 2960, 780, 330, 18), 46, ['page', 'cook', 'scrub', 'guard', 'wash', 'lamp', 'bell', 'stoker', 'kid', 'clerk', 'dust', 'knit'], { gap: 62, v: 1.5, from: 8, dance: true, slips: [0.3, 0.8] });
for (const [i, x] of [[0, 7300], [1, 7560], [2, 8040], [3, 8300]]) crowd('throne', x, 2766, 44, 6, 6, ['cook', 'page', 'wash', 'guard', 'kid'], 'cheer', { from: 8, lift: 96, carry: ['mug', 'bread'], seed: i });
crowd('throne', 7800, 2980, 540, 60, 26, ['cook', 'bell', 'scrub', 'kid', 'stoker', 'dust'], 'feast', { from: 8, lift: 152, carry: ['mug', 'bread', null] });
crowd('throne', 7800, 2280, 300, 90, 40, ['page', 'cook', 'guard', 'wash', 'lamp', 'kid', 'knit', 'dust', 'bell'], 'dance', { from: 8 }); crowd('throne', 7300, 2200, 90, 30, 8, ['bell', 'lamp'], 'sing', { from: 8 }); crowd('throne', 8320, 2240, 90, 40, 9, ['kid'], 'cheer', { from: 8 });
line('throne', oval(7800, 3420, 560, 110, 16), 26, ['kid', 'cook', 'bell', 'wash', 'page', 'stoker'], { gap: 48, v: 1.7, from: 8, dance: true, slips: [0.45] }); crowd('throne', 7440, 3440, 110, 40, 9, ['bell', 'lamp', 'knit'], 'sing', { from: 8 }); crowd('throne', 8160, 3420, 110, 40, 12, ['page', 'cook', 'clerk', 'dust'], 'dance', { from: 8, carry: ['mug', null] });
line('throne', both([[7800, 3460], [7800, 2700], [7790, 2170]], 34), 26, ['cook', 'page', 'kid', 'wash', 'guard'], { gap: 96, v: 1.4, from: 8, slips: [0.36], carry: ['mug', 'mug', 'bread'] }); // his supper, on its way
crowd('throne', 7800, 1944, 1, 1, 1, ['king'], 'sleep', { from: 8, lift: 116 });
for (const [x, y] of [[7060, 2150], [8540, 2150], [7060, 3190], [8540, 3190]]) crowd('throne', x, y, 60, 16, 6, ['stoker', 'page', 'cook'], 'warm', { from: 8 });

/** The groups that wait on the bell stairs: which floor, which group. */
export const BELLS = LIFTS.map((l, k) => l.groups.map(([x, y, n], i) => ({ k, i, x, y, n })));
export const HEADS = CREWS.reduce((a, c) => a + (c.from === 0 && c.to === 99 ? c.n : 0), 0) + LIFTS.reduce((a, l) => a + l.groups.reduce((b, g) => b + g[2], 0), 0);
export { CREWS };

const SLIDE = 60;
/** Where number `i` of a crowd stands (never inside a wall or a barrel): [x, y, side]. */
function stand(c, i) {
  const s = c.seed ?? c.id, a = c.n > 1 && c.ry <= 16 ? (i + 0.5) / c.n * 2 - 1 : hash(i, s, 31) * 2 - 1, b = c.ry <= 16 ? hash(i, s, 32) * 2 - 1 : (i + 0.5) / c.n * 2 - 1, x = c.x + a * c.rx, y = c.y + b * c.ry;
  if (!c.lift) for (let r = 0; r < 160; r += 16) for (let k = 0; k < 8; k++) { const u = x + Math.cos(k * 0.785 + i) * r, v = y + Math.sin(k * 0.785 + i) * r * 0.8; if (!solid(null, u, v)) return [u, v, a]; }
  return [x, y, a];
}
/** The stove is lit: the halls are empty, and what they were carrying lies where they were. */
export const deserted = (ws, c) => ws.step === 7 && !['out', 'crawl', 'staff', 'throne'].includes(c.room) && !c.room.startsWith('home');
const NOISE = 150; // how long a loud noise lasts in them
/** Where everyone in crew `c` is at ws.t. Each: { x, y, job, pose, dir, t (their own clock), carry, lift, k (who they are) } */
export function crewAt(ws, c) {
  const t = ws.t ?? 0, out = [], won = (ws.step ?? 0) >= 8;
  const who = (i, x, y, pose, dir, o = {}) => { const k = c.id * 100 + i; out.push({ x, y, job: c.jobs[Math.floor(hash(k, 3, 17) * 97 + i) % c.jobs.length], pose, dir, t: t + Math.floor(hash(k, 5, 17) * 400), carry: null, lift: 0, k, ...o }); };
  const holds = i => (c.carry ? c.carry[i % c.carry.length] : null), things = c.carry?.filter(Boolean) ?? [];
  if (deserted(ws, c)) {
    if (['sleep', 'bounce'].includes(c.mode)) { const [x, y] = stand(c, 0); who(0, x, y, c.mode, 'right', { lift: (c.lift ?? 0) + (c.mode === 'bounce' ? Math.round(Math.abs(Math.sin(t * 0.07)) * 44) : 0) }); return out; } // (nobody woke this one)
    if (c.lift && c.kind !== 'heap') return out;
    if (c.kind === 'line' && c.id % 4 === 0) { const [d] = pace({ ...c, slips: [] }, t), [x, y, dir] = along(c.r, d); who(0, x, y, 'walk', dir); } // (and this one was at the back)
    for (let i = 0; i < c.n; i += 3) { const [x, y] = c.r ? along(c.r, hash(i, c.id, 3) * c.r.L) : c.rx && c.ry ? stand(c, i) : [c.x + (i - c.n / 2) * 22, c.y]; who(i + 1, x, y, 'lost', i % 2 ? 'left' : 'right', { carry: things[i % (things.length || 1)] ?? { scrub: 'brush', drill: 'spear', climb: 'rag', relay: c.item }[c.kind] ?? ['mitten', 'mug', 'sock'][i % 3] }); }
    return out;
  }
  if (c.kind === 'line') {
    const lag = c.gap / c.v, L = c.r.L, lose = things.length && !c.lift && !c.half && L > 600 ? (0.34 + hash(c.id, 7, 19) * 0.3) * L : 1e9; // where they forget what they are carrying
    for (let i = 0; i < c.n; i++) {
      const [d, fell] = pace(c, t - i * lag), [x, y, dir] = along(c.r, d), hop = (((t - i * 7 + c.id * 131) % 700) + 700) % 700 < 18; // (the first one hops, so the next one hops)
      const pile = fell >= 0 ? Math.min(3, Math.floor((LIE - 1 - fell) / lag)) : 0;
      who(i, x + (fell >= 0 ? (hash(i, 9, c.id) - 0.5) * 18 : 0), y + (fell >= 0 ? pile : 0), fell >= 0 ? (fell > LIE - 14 ? 'panic' : 'fall') : c.dance || (won && !c.skate && i % 3 === 0) ? 'dance' : c.skate ? 'skate' : hop ? 'hop' : 'walk', dir, { carry: fell >= 0 || d > lose || (c.half && (d < L / 2) !== (c.half === 1)) ? null : holds(i), lift: (c.lift ?? 0) + pile * 9, fell });
    }
    if (lose < L) for (let i = 0; i < 5; i++) { const [x, y] = along(c.r, lose + (i - 2) * 13); who(50 + i, x + (hash(i, c.id, 23) - 0.5) * 22, y - 8 + hash(i, c.id, 24) * 16, 'lost', i % 2 ? 'left' : 'right', { carry: things[i % things.length] }); }
  } else if (c.kind === 'bump') { // into the wall, down, up, round, off again, and into the wall
    for (let i = 0; i < c.n; i++) { const u = (((t - i * 24 + c.id * 57) % 330) + 330) % 330, far = u < 100 ? 1 - u / 100 : u < 230 ? 0.08 : (u - 230) / 100, s = (i - (c.n - 1) / 2) * 34, to = c.dx ? (c.dx > 0 ? ['left', 'right'] : ['right', 'left']) : ['up', 'down']; who(i, c.x + c.dx * far * 120 + (c.dx ? 0 : s), c.y + c.dy * far * 110 + (c.dx ? s * 0.7 : 0), u < 100 || u >= 230 ? 'walk' : u < 196 ? 'fall' : 'panic', to[u < 230 ? 0 : 1]); }
  } else if (c.kind === 'soup') { // off the rim, in, round, out, and back on the rim
    for (let i = 0; i < c.n; i++) { const u = (t + i * 330 + c.id * 77) % 660, a = u * 0.022, in_ = Math.max(0, Math.min(1, u < 420 ? (u - 60) / 24 : 1 - (u - 420) / 40)); who(i, c.x + 70 * (1 - in_) + Math.cos(a) * 34 * in_, c.y + Math.sin(a) * 9 * in_, u < 60 ? 'panic' : u < 84 ? 'fall' : u < 420 ? 'dip' : u < 460 ? 'climb' : 'shiver', Math.sin(a) > 0 ? 'left' : 'right', { lift: c.lift - Math.round(34 * in_) + (u >= 60 && u < 84 ? Math.round(Math.sin(in_ * Math.PI) * 26) : 0) }); }
  } else if (c.kind === 'queue') {
    const trip = c.trip && ws.trip > 0 ? ws.trip : 0, step = 260, u = (t % step) / step, go = u < 0.16 ? u / 0.16 : 1;
    for (let i = 0; i < c.n; i++) {
      const [x, y, dir] = along(c.r, (i + 1 - go) * c.gap), s = trip - i * 4, back = Math.max(0, trip - 330 - i * 3);
      if (s > 0 && back < SLIDE) { const q = Math.min(1, s / 40) * (1 - back / SLIDE); who(i, x + q * 40 * (hash(i, 2, 5) - 0.3), y + q * (70 + hash(i, 4, 5) * 90), back > 0 ? 'walk' : s < 200 + i ? 'fall' : 'panic', back > 0 ? 'up' : dir); } else who(i, x, y, go < 1 ? 'walk' : i % 5 === 3 ? 'hop' : 'idle', dir === 'left' ? 'right' : dir, { carry: c.trip && i % 4 === 1 ? 'letter' : null });
    }
  } else if (c.kind === 'haul') {
    const h = load(ws, c); if (h) for (let i = 0; i < c.n; i++) { const w = WIDTH[c.thing] - 26, a = (i >> 1) / Math.max(1, (c.n >> 1) - 1) - 0.5; who(i, h.x + a * w, h.y + (i % 2 ? 5 : -7), h.fell >= 0 ? (i % 3 ? 'fall' : 'panic') : 'carry', h.dir); }

  } else if (c.kind === 'scrub') {
    const rows = c.rows ?? 3, cyc = 240 * rows, u = t % (cyc * 2), row = (u < cyc ? u : cyc * 2 - u) / 240; // side by side, a strip at a time
    for (let i = 0; i < c.n; i++) { const s = Math.sin(t * 0.11 + i * 0.5) * 9; who(i, c.x + (i - (c.n - 1) / 2) * 34 + s, c.y - row * 26, won && i % 3 === 0 ? 'dance' : 'scrub', s > 0 ? 'right' : 'left', { swing: s }); }
  } else if (c.kind === 'heap') { // on each other's shoulders, until it goes wrong
    const T = 760, u = (t + c.id * 131) % T, fall = u > 640;
    for (let i = 0; i < c.n; i++) {
      const up = Math.max(0, Math.min(1, (u - 40 - i * 34) / 30)), sway = Math.sin(t * 0.05 + c.id) * i * 1.5 * (u > 540 ? 2.6 : 1);
      if (fall) { const q = Math.min(1, (u - 640) / 16), s = i % 2 ? 1 : -1; who(i, c.x + s * q * i * 13, c.y + q * (i % 3) * 7, u > 725 ? 'panic' : i ? 'fall' : 'idle', 'down', { lift: Math.round(i * 23 * (1 - q * q)) }); }
      else who(i, c.x + (up < 1 ? (1 - up) * (i % 2 ? 40 : -40) : sway), c.y + i * 0.2, up < 1 ? 'walk' : i === c.n - 1 ? 'reach' : 'hold', up < 1 ? (i % 2 ? 'left' : 'right') : 'up', { lift: up < 1 ? 0 : i * 23 });
    }
  } else if (c.kind === 'climb') {
    for (let i = 0; i < c.n; i++) { const T = c.lift * 3.2, u = (t + i * T * 2 / c.n) % (T * 2), k = u < T ? u / T : 2 - u / T; who(i, c.x, c.y + 1, 'climb', 'up', { lift: Math.round(k * c.lift), carry: holds(i) }); }
  } else if (c.kind === 'relay') {
    for (let i = 0; i < c.n; i++) { const [x, y] = along(c.r, c.r.L * i / (c.n - 1)), u = (t / 26 - i) % 3; who(i, x, y, 'give', Math.floor(t / 26 + i) % 2 ? 'left' : 'right', { carry: ((u % 3) + 3) % 3 < 1 ? c.item : null }); }
  } else if (c.kind === 'drill') { // guards, marching on the spot in rows, all but one
    const turn = Math.floor(t / 90) % 4;
    for (let i = 0; i < c.n; i++) { const odd = i === 13, a = i % 5, b = Math.floor(i / 5); who(i, c.x + (a - 2) * 58, c.y + (b - 1.5) * 40, won && i % 3 === 0 ? 'dance' : 'drill', ['down', 'right', 'up', 'left'][(turn + (odd ? 2 : 0)) % 4], { carry: 'spear' }); }
  } else if (c.kind === 'snowball') {
    for (let i = 0; i < c.n; i++) { const s = i % 2 ? 1 : -1, T = 150, u = (t + i * 37) % T, hit = (t + i * 61) % 410 < 60; who(i, c.x + s * (c.rx - 50 + (i % 3) * 26), c.y + (i / c.n - 0.5) * c.ry * 2, hit ? 'fall' : u < 20 ? 'throw' : 'hop', s > 0 ? 'left' : 'right', { ball: !hit && u >= 12 && u < 62 ? [s, (u - 12) / 50] : null }); }
  } else { // a crowd, standing about in its own way
    for (let i = 0; i < c.n; i++) {
      const [x, y, a] = (c.at ??= [])[i] ??= stand(c, i); let pose = c.mode, lift = c.lift ?? 0;
      if (won && i % 3 === 0 && c.room !== 'throne' && ['stoke', 'saw', 'salute', 'fold', 'scrub', 'shovel'].includes(pose)) pose = 'dance';
      if (pose === 'bounce') lift += Math.round(Math.abs(Math.sin(t * 0.07 + i * 1.7)) * 44);
      who(i, x, y, pose === 'queue' ? 'idle' : pose, a > 0 ? 'left' : 'right', { lift, carry: holds(i) });
    }
  }
  const n = ws.loud, u = n ? (t - n[2]) / NOISE : 1; // away from the noise, and then back to see what it was
  if (u >= 0 && u < 1 && !c.lift && c.kind !== 'haul') for (const m of out) { const dx = m.x - n[0], dy = m.y - n[1], d = Math.hypot(dx, dy) || 1, k = Math.sin(Math.min(1, u < 0.2 ? u * 2.5 : 0.5 + (u - 0.2) * 0.625) * Math.PI) * (340 - d) * 0.5; if (d > 340 || m.lift > 8 || m.pose === 'lost') continue; const x = m.x + dx / d * k, y = m.y + dy / d * k; if (!solid(null, x, y)) { m.x = x; m.y = y; } m.pose = u < 0.6 ? 'panic' : 'walk'; m.dir = (dx > 0) === (u < 0.2) ? 'right' : 'left'; m.carry = null; }
  return out;
}
export const WIDTH = { log: 150, mitten: 130, key: 170, spoon: 230, carpet: 300, mirror: 250, pillow: 150 };
/** The load crew `c` has on its shoulders: { x, y, dir, fell, thing }, or null while they are off fetching the next one. */
export function load(ws, c) {
  if (deserted(ws, c)) { const [x, y] = along(c.r, c.r.L * 0.4); return { x, y, dir: 'right', fell: 40, thing: c.thing }; }
  if (c.once) { // out of one door and in at another, again and again
    const T = c.once, u = ((ws.t ?? 0) + c.off) % T, sl = c.slips.length ? c.slips[0] * c.r.L : -1; let d = u * c.v, fell = -1;
    if (sl >= 0 && d > sl) { const n = sl / c.v; if (u < n + LIE) { fell = u - n; d = sl; } else d = (u - LIE) * c.v; }
    if (d > c.r.L) return null;
    const [x, y, dir] = along(c.r, d); return { x, y, dir, fell, thing: c.thing };
  }
  const [d, fell] = pace({ ...c, r: c.r }, ws.t ?? 0), [x, y, dir] = along(c.r, d);
  return { x, y, dir, fell, thing: c.thing };
}
/** Every crew at work in the box, for these steps of the story. `rooms`: only what is in one of them. */
export function crewsIn(ws, x0, y0, x1, y1, rooms) {
  return CREWS.filter(c => c.box[0] < x1 && c.box[2] > x0 && c.box[1] < y1 && c.box[3] > y0 && ws.step >= c.from && ws.step <= c.to && ws.step !== c.not && (!rooms || rooms.includes(c.room)));
}
