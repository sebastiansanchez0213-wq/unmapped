// VELDT, the Puppet Master's town in Empyrean: a show that never ends. He has everybody on strings, playing the same happy
// day over and over for nobody. Four quarters make what the show needs (stage wood, the band, paint and faces, costumes)
// and the dolls carry it up the one main street to the great hall. You cut them free, a quarter at a time: every step is
// a different thing to do, every leader leaves you a tool, and he waits behind the great hall's door (puppet.js).
// The town counts in its own numbers; veldtlink.js sets it down in Empyrean. No drawing, no input.

import { MW, MH, PAD, SITE, PEN, DYE, MARKS, BRAZIERS, REST, BARS, HARP, YARDS, SQUARES, along, long, quarterAt, hash } from './veldtmap.js';
import { HOUSES, PEOPLE, byId, blocked, clear, standing } from './veldttown.js';
import { segDist } from './veldtplan.js';
import { roomAt, roomSolid, roomsOf, room, FAR } from './veldtrooms.js';
import * as Story from './veldtstory.js';
import * as Foes from './veldtfoes.js';
import * as Gate from './gatefight.js';
import * as Boss from './veldtboss.js';
import * as Say from './veldtsay.js';
import { route, STEPS, LAP, LEG } from './veldtstory.js';
import { way, onWay } from './veldtway.js';

export { MW, MH, PAD, MW as mapW };
const { GATE, WELL, PLATES, DOORS, HINGE, ROPES, FIRE, GOATS, RACE, MARIONETTE, CELLAR, MILL, DYES, FIVE, MASK, GUARDS, ROOFS_, PLANKS, TOWER, UNPICKER, BELL, HALL, MASTER, DONE, partOf, LEADER, QNAME, TOOL } = Story;
export { Story };
const { hypot, abs, min, max, floor, round, cos, sin, PI } = Math;
const say = (p, s) => { p.notice = s; p.noticeId = (p.noticeId ?? 0) + 1; };
const tell = (p, list, i = 0) => { p.vsay = (p.vsay ?? 0) + 1; say(p, list[(i + p.vsay) % list.length]); };
const buzz = p => { p.zapped = (p.zapped ?? 0) + 1; };
const far = (p, x, y) => hypot(p.x - x, p.y + 24 - y);
export const inTown = x => x < MW + 400;
export const done = (ws, q) => (ws.step ?? 0) > LEADER[q];
export const has = (ws, tool) => done(ws, tool); // 0 shears, 1 lamp, 2 mask, 3 needle
export const night = ws => ws.step >= BELL && !ws.won;

// ---- the stages, past the rooms: two roofs, the planks, the great loom, the leaders' floors, the hall of doors, the cellar
const SX = 80000;
byId('chase2').bare = true; byId('weaver').bare = true;
export const ROOFS = [
  { id: 'weaver', lx: 60, cols: 5, rows: 3, seen: 4, over: (c, r) => (c + r) % 2 === 0 },
  { id: 'chase2', lx: 108, cols: 6, rows: 4, seen: 4, over: (c, r) => ((c - r) % 4 + 4) % 4 < 2 },
].map((r, k) => { const b = byId(r.id), w = (r.cols + r.seen) * 64, h = r.rows * 48; return { ...r, k, b, x: SX + k * 2000, y: 2000, w, h, x0: SX + k * 2000 - w / 2, y0: 2000 - h / 2, ladder: [b.x + r.lx, b.y] }; });
export const roofAt = (x, y) => (x > FAR && x < SX + 3000 && y < 3500 ? ROOFS[round((x - SX) / 2000)] ?? null : null);
export function crossing(R, x, y) { const c = floor((x - R.x0) / 64) - R.seen, r = floor((y + 24 - R.y0) / 48); return c >= 0 && c < R.cols && r >= 0 && r < R.rows ? [c, r] : null; }
export const right = (R, w, c, r) => (w[r * R.cols + c] === '1') === R.over(c + R.seen, r);
export const columnRight = (R, w, c) => { for (let r = 0; r < R.rows; r++) if (!right(R, w, c, r)) return false; return true; };
const tangled = R => { let s = ''; for (let r = 0; r < R.rows; r++) for (let c = 0; c < R.cols; c++) s += (R.over(c + R.seen, r) !== ((c * 7 + r * 5 + R.k) % 5 < 2 || (c === R.cols - 1 && r === 0))) ? '1' : '0'; return s; };

export const PLANK = { x: SX, y: 5000, roofs: [[-560, -250, -110, 120], [-30, 230, -170, 90], [450, 760, -110, 130]], planks: [[-260, -20, 30], [220, 460, -70]] };
export const onPlank = (x, y) => x > SX - 1500 && x < SX + 1500 && y > 3500 && y < 6500;
/** Which roof of the crossing holds these feet (3: a plank; -1: nothing). */
export function plankFloor(x, y) { const a = x - PLANK.x, b = y + 24 - PLANK.y, i = PLANK.roofs.findIndex(([x0, x1, y0, y1]) => a > x0 && a < x1 && b > y0 && b < y1); return i >= 0 ? i : PLANK.planks.some(([x0, x1, py]) => a > x0 && a < x1 && abs(b - py) < 27) ? 3 : -1; }

/** The market hall, all doors: shutters that clap across it, one after another. */
export const RUN = { x: 88000, y: 2000, w: 2080, h: 210, winch: [1990, 96], doors: [[320, 0, 150], [570, 60, 150], [820, 110, 140], [910, 40, 140], [1190, 20, 130], [1440, 80, 130], [1530, 15, 130], [1740, 60, 120]] };
export const inRun = (x, y) => x > RUN.x - 400 && x < RUN.x + 2700 && y < 3500;
/** 0 open, 1 rattling, 2 shut. */
export function shutter(ws, i) { const [, off, per] = RUN.doors[i], t = (ws.t + off) % per; return t < per * 0.52 ? 0 : t < per * 0.52 + 22 ? 1 : 2; }
/** The dark cellar under the river: three ladders, four walls, and something in the corner. */
export const CEL = { x: 88000, y: 5000, w: 1560, h: 760, walls: [[320, 0, 52, 500], [640, 260, 52, 500], [960, 0, 52, 480], [1260, 240, 52, 520]], ladders: [['hatchW', 86, 120], ['hatchG', 830, 690], ['hatchD', 1480, 640]], patch: [1150, 690] };
export const inCellar = (x, y) => x > CEL.x - 400 && x < CEL.x + 2400 && y > 4000 && y < 6500;
const cellSolid = (x, y) => { const a = x - CEL.x, b = y - CEL.y; return a < 26 || a > CEL.w - 26 || b < 34 || b > CEL.h - 10 || CEL.walls.some(([u, v, w, h]) => a > u - 12 && a < u + w + 12 && b > v - 6 && b < v + h + 8); };
export const place = p => (!p || inTown(p.x) ? 'town' : roomAt(p.x, p.y) ? 'room' : p.vg && Gate.inStage(p.x, p.y) ? 'stage' : Boss.inArena(p.x, p.y) ? 'loom' : roofAt(p.x, p.y) ? 'roof' : onPlank(p.x, p.y) ? 'plank' : inRun(p.x, p.y) ? 'run' : inCellar(p.x, p.y) ? 'cellar' : Gate.inStage(p.x, p.y) ? 'stage' : 'town');

// ---- what has come back: warmth and colour run outward from where you did it; the hung things come down by thirds
const reached = (ws, list, x, y) => (list ?? []).some(([a, b, t, r]) => { const d = hypot(x - a, (y - b) * 1.2); return d < r && (ws.t - t) * 9 > d; });
export const thawed = (ws, x, y) => ws.step > MARIONETTE + 2 || reached(ws, ws.warm, x, y);
export const dyed = (ws, x, y) => ws.step > MASK + 2 || reached(ws, ws.tint, x, y);
/** How high a thing of the wood quarter hangs, in pixels. */
export function lift(ws, x, y, i) { if (ws.step >= FIRE) return 0; const f = ws.fell?.[i % 3]; if (f) { const t = ws.t - f - (i % 7) * 5; if (t > 46) return 0; return t < 0 ? high(ws, i) : high(ws, i) * (1 - (t / 46) ** 2); } return high(ws, i); }
const high = (ws, i) => 58 + hash(i, 5, 9) * 66 + sin((ws.t + i * 37) / 40) * 5;

/** How a doll of the street is: { lift, act (at its one thing), free (no string), sit, ice, grey, fray, t (since it was freed) }. */
export function dollAt(ws, q) {
  const k = QNAME.indexOf(q.q), t = ws.snip?.[q.i] ? ws.t - ws.snip[q.i] : ws.freed?.[k] ? ws.t - ws.freed[k] - hypot(q.x - STEPS[LEADER[k]][1][0], q.y - STEPS[LEADER[k]][1][1]) / 9 : done(ws, k) ? 9999 : -1, free = t > 0;
  if (free) return { lift: 0, free, t, act: t > 200, sit: t < 200, ice: false };
  return { lift: k === 0 ? lift(ws, q.x, q.y, q.i) : 0, free, t: 0, act: k !== 1 || thawed(ws, q.x, q.y), ice: k === 1 && !thawed(ws, q.x, q.y), fray: k === 3 };
}
/** The carriers: up the main street, all day, with what their quarter makes. In a free quarter nobody carries any more. */
const FROM = [[4320, 5560], [5280, 3640], [7560, 3900], [9300, 4960]];
export const CARRIERS = FROM.flatMap((a, q) => { const pts = way(a, [SITE.hall[0], SITE.hall[1] + 60]), n = long(pts), m = [7, 6, 5, 3][q]; return Array.from({ length: m }, (_, i) => ({ q, i, n, pts, off: n * i / m })); });
export function carrierAt(ws, c) { const s = (c.off + ws.t * 1.05) % c.n, [x, y, dx, dy] = along(c.pts, s); return { x: x - dy * 26, y: y + dx * 26, flip: dx < 0, up: dy < -0.7, s }; }
export const carrying = (ws, c) => !night(ws) && !ws.won && !done(ws, c.q) && !(c.q === 1 && ws.step < RACE) && !(c.q === 0 && ws.step < HINGE);

/** Is this house's pattern gone just now? In the costume quarter all are, until its leader is beaten. */
export function bareNow(ws, b) { const k = ROOFS.findIndex(r => r.b === b); if (k >= 0) return !ws.roofs?.[k]; return b.q === 'loom' && b.id !== 'hall' && b.id !== 'mover' && !(ws.step > UNPICKER) && hash(b.i, 8, 3) < 0.7; }

// ---- the bell, the vats
export const ROPE = [byId('bell').x + 56, byId('bell').y + 6];
const BEAT = [112, 94, 80, 68, 100], bell = byId('bell'), mover = byId('mover'), hall = byId('hall');
export const swing = ws => ((ws.t - (ws.bell?.t0 ?? 0)) % BEAT[min(4, ws.bell?.n ?? 0)]) / BEAT[min(4, ws.bell?.n ?? 0)];
export const low = ws => abs(swing(ws) - 0.5) < 0.14;
export function vat(ws, i) { if (ws.step < DYES) return [0, 0]; const h = (ws.t + i * 83) % 250; return h < 100 ? [0, h / 100] : h < 150 ? [1, (h - 100) / 50] : h < 232 ? [2, (h - 150) / 82] : [3, (h - 232) / 18]; }
export const WANT = [3, 6, 5]; // orange, green, purple: red is 1, yellow 2, blue 4; 8 is mud

/** Everybody you freed, quarter by quarter, when the bell calls them. */
export const CROWD = Array.from({ length: 36 }, (_, i) => { const g = i % 4, k = floor(i / 4), sx = (k % 2 ? 1 : -1) * (150 + floor(k / 2) * 66 + (g * 31) % 50), to = clear(SITE.plaza[0] + sx, SITE.plaza[1] + 150 + g * 40), all = way(FROM[g], to), n = long(all), from = max(0, n - 1500), pts = [along(all, from).slice(0, 2), ...all.slice(1).filter((_, j) => long(all.slice(0, j + 2)) > from)]; return { i, g, k, pts, n: long(pts) }; });
export function crowdAt(ws, c) { const t0 = ws.rung?.[c.g]; if (t0 === undefined) return null; const s = (ws.t - t0) * 3.1 - c.k * 62; if (s < 0) return null; const [x, y, dx] = along(c.pts, s); return { x, y, still: s >= c.n, flip: s >= c.n ? x > SITE.plaza[0] : dx < 0 }; }

// ---- things to find: a patch for each tool and one from the porter; each is one more heart
export const PATCHES = [{ tool: 0, at: clear(4200, 6420) }, { tool: 1, at: [CEL.x + CEL.patch[0], CEL.y + CEL.patch[1]] }, { tool: 2, at: [YARDS.mask.x + 30, YARDS.mask.y + 10] }, { tool: 3, at: [YARDS.needle.x + 50, YARDS.needle.y + 6] }, { tool: -1, at: clear(4990, 7700) }];
/** Rings on posts: with needle and thread you swing from the one to the other. */
export const RINGS = [[[4070, 6180], [YARDS.needle.x - 72, YARDS.needle.y + 24]], [[10360, 2930], [9640, 5560]], [[7800, 5540], [4840, 5880]], [[10700, 5230], [11180, 6480]]].map(([a, b], i) => [clear(...a), i ? clear(...b) : b]);
/** Two quiet spots, kept free for the hidden powers. */
export const QUIET = [clear(7664, 7330), clear(11190, 6540)];
export const FLOCKS = [[2900, 4500], [3000, 7900], [12300, 5400], [8700, 2300]].map(p => clear(...p));

// ---- goats: they know the way home, but only go when you are behind them
const F = 32, FX = 3300, FY = 2500, FW = 128, FH = 168; let field = null, front = null;
function flow() {
  if (!field) { field = new Int16Array(FW * FH).fill(-1); const s = floor((PEN.y - FY) / F) * FW + floor((PEN.x - FX) / F); field[s] = 0; front = [s]; }
  for (let n = 0; n < 260 && front.length; n++) { const k = front.shift(), i = k % FW, j = floor(k / FW); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= FW || y >= FH || field[y * FW + x] !== -1) continue; if (blocked(FX + x * F + 16, FY + y * F + 16, 12)) field[y * FW + x] = -2; else { field[y * FW + x] = field[k] + 1; front.push(y * FW + x); } } }
}
export const homeward = (x, y) => {
  const i = floor((x - FX) / F), j = floor((y - FY) / F); if (!field || i < 1 || j < 1 || i > FW - 2 || j > FH - 2) return null; let best = field[j * FW + i], d = null; if (best < 0) best = 9999; const open = (a, b) => field[(j + b) * FW + i + a] >= 0;
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const v = field[(j + b) * FW + i + a]; if (v < 0 || v >= best || (a && b && !(open(a, 0) && open(0, b)))) continue; best = v; const X = FX + (i + a + 0.5) * F - x, Y = FY + (j + b + 0.5) * F - y, n = hypot(X, Y) || 1; d = [X / n, Y / n]; }
  return d;
};
export const penned = (x, y) => abs(x - PEN.x) < PEN.hw - 14 && abs(y - PEN.y) < PEN.hh - 14;
export const herd = () => [[0, 5440, 3560], [1, 4930, 3080], [2, 5740, 3150]].map(([c, x, y]) => { const [a, b] = clear(x, y); return { c, x: a, y: b, in: 0, hx: 1, hy: 0, run: 0, m: 0, stuck: 0 }; });
function goat(ws, g, out) {
  const p = out.filter(q => inTown(q.x)).sort((a, b) => far(a, g.x, g.y) - far(b, g.x, g.y))[0], d = p ? far(p, g.x, g.y) : 1e9; g.m = 0;
  if (g.in) { if ((ws.t + g.c * 40) % 130 < 26) { const a = (floor((ws.t + g.c * 40) / 130) * 2.4 + g.c) % 6.28, x = g.x + cos(a) * 1.2, y = g.y + sin(a) * 0.8; if (penned(x, y) && !blocked(x, y, 10)) { g.x = x; g.y = y; g.hx = cos(a); g.m = 1; } } return; }
  const go = (x, y, v) => { let moved = false; if (!blocked(g.x + x * v, g.y, 11)) { g.x += x * v; moved = abs(x) > 0.2; } if (!blocked(g.x, g.y + y * v, 11)) { g.y += y * v; moved ||= abs(y) > 0.2; } if (moved) { g.hx = x; g.hy = y; g.m = 1; } return moved; };
  const h = homeward(g.x, g.y), closeHome = abs(g.x - PEN.x) < 250 && abs(g.y - PEN.y) < 120;
  if (g.run > 0) { g.run--; if (h && !go(h[0], h[1], 4.4)) { g.x = (floor((g.x + h[0] * F - FX) / F) + 0.5) * F + FX; g.y = (floor((g.y + h[1] * F - FY) / F) + 0.5) * F + FY; g.m = 1; } }
  else if (d < 175 || (closeHome && d < 420)) {
    const ax = (g.x - p.x) / (d || 1), ay = (g.y - p.y - 24) / (d || 1); let best = null, score = -0.35;
    if (h && (closeHome || ax * h[0] + ay * h[1] > 0.05)) { if (go(h[0], h[1], d < 100 ? 3.9 : 2.9)) g.stuck = 0; else if (++g.stuck > 6) { g.run = 8; g.stuck = 0; } } else {
    if (h && ax * h[0] + ay * h[1] < -0.3) { if (d < 82) { g.run = 36; say(p, 'IT JUMPS RIGHT PAST YOU'); } else if (d < 150) go(ax, ay, 1.1); return; }
    for (let k = 0; k < 16; k++) { const a = k * PI / 8, x = cos(a), y = sin(a); if (blocked(g.x + x * 18, g.y + y * 18, 11) || blocked(g.x + x * 40, g.y + y * 40, 8)) continue; const s = x * ax + y * ay + (h ? (x * h[0] + y * h[1]) * (closeHome ? 1.6 : 0.75) : 0) + (x * g.hx + y * g.hy) * 0.2; if (s > score) { score = s; best = [x, y]; } }
    if (best && go(best[0], best[1], d < 100 ? 3.9 : 2.9)) g.stuck = 0; else if ((g.stuck = (g.stuck ?? 0) + 1) > 20) { g.run = 30; g.stuck = 0; } }
  } else if ((ws.t + g.c * 61) % 210 < 24) { const a = floor((ws.t + g.c * 61) / 210) * 2.1; go(cos(a), sin(a) * 0.7, 0.9); }
  if (penned(g.x, g.y)) { g.in = 1; const n = ws.goats.filter(q => q.in).length; for (const q of out) if (far(q, g.x, g.y) < 900) say(q, `CLINK. IT COUGHED UP A KEY  ${n}/3`); if (n === 3) advance(ws, RACE, out); }
}

// ---- the story's joints
function advance(ws, step, out) {
  if (ws.step >= step) return; ws.step = step; ws.since = ws.t; ws.riv = null; const t = ws.t;
  if (step === PLATES || step === DOORS || step === HINGE) { ws.fell ??= [0, 0, 0]; ws.fell[step - PLATES] = t; }
  const q = LEADER.indexOf(step - 1); if (q >= 0) { (ws.freed ??= [0, 0, 0, 0])[q] = t; for (const f of ws.foes) if (f.q === QNAME[q] && f.k !== 'porter' && !f.free) { f.free = t; f.s = 'free'; f.low = 1; } if (q === 1) (ws.warm ??= []).push([5290, 3452, t, 9999]); if (q === 2) (ws.tint ??= []).push([7700, 6230, t, 9999]); for (const p of out ?? []) { p.vgot = { k: q, t: 170 }; p.vhp = Foes.hearts(ws); } }
  if (step === GOATS) ws.goats = herd(); if (step === DYES) (ws.tint ??= []).push([6970, 5050, t, 760]); if (step === FIVE) (ws.tint ??= []).push([7640, 5320, t, 1050]);
}
/** The town as it would be at the start of a step: for old saves, the test menu, and tests. */
export function jump(ws, step) {
  const t = ws.t = max(ws.t ?? 0, 6000), old = t - 4000, up = q => step > LEADER[q]; Object.assign(ws, { step, since: t - 300, won: false, gf: null, boss: null, riv: null, show: null, five: null, race: null, off: 0, gate: step > GATE ? [1, 1] : [0, 0], fell: [step >= PLATES ? old : 0, step >= DOORS ? old : 0, step >= HINGE ? old : 0], freed: [0, 1, 2, 3].map(q => (up(q) ? old - 3000 : 0)), fire: [0, 1, 2, 3, 4].map(() => (step > FIRE ? 1 : 0)), warm: [], tint: [], mill: step > MILL ? [1, 1, 1] : [0, 0, 0], hung: step > DYES ? [1, 1, 1] : [0, 0, 0], roofs: step > ROOFS_ ? [1, 1] : [0, 0], weave: [null, null], bell: { n: step > BELL ? 4 : 0, t0: 0 }, rung: step > BELL ? [old, old, old, old] : [], tied: { ...ws.tied, north: step > ROPES ? 1 : 0 } });
  if (step > FIRE) ws.warm = BRAZIERS.map(([x, y]) => [x, y, old, 420]); if (up(1)) ws.warm.push([5290, 3452, old, 9999]); if (step > MILL) ws.tint.push([6970, 5050, old, 760]); if (step > DYES) ws.tint.push([7640, 5320, old, 1050]); if (up(2)) ws.tint.push([7700, 6230, old, 9999]);
  ws.goats = herd(); if (step > GOATS) ws.goats.forEach((g, k) => { g.in = 1; g.x = PEN.x + (k - 1) * 60; g.y = PEN.y + (k % 2) * 30; }); if (step < GOATS) ws.goats = []; const was = ws.porter; ws.foes = Foes.muster(); for (const f of ws.foes) if (f.k === 'porter' ? was : up(QNAME.indexOf(f.q))) { f.free = 1; f.s = 'free'; f.low = 1; } return ws;
}
export const fixed = ws => { ws.t ??= 0; ws.step ??= 0; if (!ws.foes) { const s = ws.won ? DONE : min(DONE, ws.step), won = ws.won; jump(ws, s); ws.won = !!won; } ws.snip ??= {}; ws.patch ??= [0, 0, 0, 0, 0]; ws.tied ??= {}; ws.flocks ??= FLOCKS.map(() => -9999); return ws; };

const put = (p, x, y, face = 'down') => { Object.assign(p, { x: round(x), y: round(y), face, frozen: 10, vfade: 16 }); delete p.drift; delete p.lift; };
const by = (p, [x, y], k = 0) => { const [a, b] = clear(x + k * 46, y); put(p, a, b - 24, 'down'); };
const outside = (p, b) => put(p, b.dx, b.dy + 2, 'down');
const go = (p, R, x, y, face) => put(p, R.x + x, R.y + y - 24, face);
const crew = (p, out, r = 420) => out.filter(q => q === p || (inTown(q.x) && inTown(p.x) && hypot(q.x - p.x, q.y - p.y) < r && !q.hop && !q.watch));
/** The last heart: a kind doll sews you up again, at the nearest kettle. */
const faint = (ws, p) => { const r = REST.reduce((a, b) => (hypot(a[0] - p.x, a[1] - p.y) + (reachable(ws, a) ? 0 : 1e6) < hypot(b[0] - p.x, b[1] - p.y) + (reachable(ws, b) ? 0 : 1e6) ? a : b)); by(p, [r[0], r[1] + 50]); p.vhp = Foes.hearts(ws); p.vinv = 150; p.frozen = 40; delete p.vfire; say(p, 'YOU CAME APART. A DOLL SEWED YOU UP AGAIN'); };
const reachable = (ws, [x, y]) => QNAME.indexOf(quarterAt(x, y)) <= min(3, partOf(ws.step));

/** Shut ways, as they are now. */
export const shut = (ws, k) => (k === 'gate' ? ws.step === GATE : BARS[k].by === 'ropes' ? !ws.tied?.[k] : !has(ws, 2));
const barred = (ws, x, y) => { for (const k in BARS) { const { a, b } = BARS[k]; if (abs(x - a[0]) < 300 && abs(y - a[1]) < 300 && shut(ws, k) && segDist(x, y, a[0], a[1], b[0], b[1]) < 17) return true; } if (!has(ws, 2) && abs(x - YARDS.mask.x + YARDS.mask.hw) < 16 && abs(y - YARDS.mask.y) < 44) return true; if (ws.step < HALL && abs(x - 10440) < 400 && abs(y - 5000) < 400) for (let i = 1; i < HARP.length; i++) if (segDist(x, y, ...HARP[i - 1], ...HARP[i]) < 14) return true; return false; };

// ---- E held down: strings, ropes, winches
export const PLATE = [[5250, 7230], [5530, 7300]], KNOTS = [[3585, 5946], [3705, 5946]], MROPES = [[6900, 5086], [6972, 5104], [7048, 5086]], CRATE = PATCHES[0].at;
function holds(ws, p) {
  const list = [], add = (id, x, y, r, n, f, no) => { if (far(p, x, y) < r) list.push({ id, x, y, n, f, no, d: far(p, x, y) }); }, s = ws.step, shears = has(ws, 0) ? null : 'TOO THICK FOR YOUR HANDS. YOU NEED SHEARS';
  if (inRun(p.x, p.y)) { if (s === DOORS) add('run', RUN.x + RUN.winch[0], RUN.y + RUN.winch[1], 80, 70, out => { advance(ws, HINGE, out); const m = byId('market'); for (const q of out) if (inRun(q.x, q.y)) outside(q, m); }); return list; }
  if (!inTown(p.x)) return list;
  if (s === GATE) KNOTS.forEach(([x, y], i) => { if (!ws.gate[i]) add('g' + i, x, y, 74, 55, out => { ws.gate[i] = ws.t || 1; if (ws.gate[0] && ws.gate[1]) advance(ws, WELL, out); else say(p, 'SNAP. THE PORTER SITS DOWN AND LOOKS AT ITS HANDS'); }); });
  if (s === WELL) add('well', MARKS.well.x, MARKS.well.y + 20, 104, 90, out => advance(ws, PLATES, out), Foes.guarded(ws, 4680, 5790, 200) ? 'TWO SHIELD DOLLS GUARD IT. GET BEHIND THEM' : null);
  if (!ws.tied.north) add('north', 5305, 4100, 96, 80, out => { ws.tied.north = ws.t || 1; if (s === ROPES) advance(ws, FIRE, out); }, shears); if (!ws.tied.west) add('west', 3600, 3050, 96, 60, () => { ws.tied.west = ws.t || 1; say(p, 'THE WEST GATE IS OPEN. A SHORT WAY OUT'); }, shears);
  if (!ws.tied.crate) add('crate', CRATE[0], CRATE[1], 70, 50, () => { ws.tied.crate = ws.t || 1; patch(ws, p, 0); }, shears);
  if (s === MILL) MROPES.forEach(([x, y], i) => { if (!ws.mill[i]) add('m' + i, x, y, 60, 52, out => { ws.mill[i] = ws.t || 1; const n = ws.mill.filter(Boolean).length; if (n === 3) advance(ws, DYES, out); else say(p, `SNIP. THE WHEEL SHUDDERS  ${n}/3`); }); });
  for (const q of standing(p.x - 120, p.y - 100, p.x + 120, p.y + 160)) { const a = dollAt(ws, q); if (!a.free && a.lift < 20) add('d' + q.i, q.x, q.y, 64, 45, () => { ws.snip[q.i] = ws.t || 1; ws.cuts = (ws.cuts ?? 0) + 1; if ((p.vhp ?? 0) < Foes.hearts(ws)) p.vhp++; say(p, Say.CUT[ws.cuts % Say.CUT.length]); }); }
  return list;
}
function patch(ws, p, i) { if (ws.patch[i]) return; ws.patch[i] = 1; p.vhp = Foes.hearts(ws); say(p, 'A PATCH! ONE MORE HEART'); }
function holding(ws, p, out) {
  if (!p.keys?.e || p.vscene || p.hop || p.watch || p.vg || p.vb) { if (p.vhold) p.vhold = null; return; } const h = holds(ws, p).sort((a, b) => a.d - b.d)[0]; if (!h) { p.vhold = null; return; }
  if (h.no) { if (p.vhold?.id !== h.id) { p.vhold = { id: h.id, t: 0, n: 0, x: h.x, y: h.y }; say(p, h.no); } return; } if (p.vhold?.id !== h.id) p.vhold = { id: h.id, t: 0, n: h.n, x: h.x, y: h.y }; if (++p.vhold.t >= h.n) { p.vhold = null; h.f(out); }
}

/** Everything a press of E could do from here: { x, y (where the sign points), d (how near), f }. */
function acts(ws, p) {
  const list = [], add = (x, y, r, f, up = 62, first = 0) => { const d = far(p, x, y); if (d < r) list.push({ x, y: y - up, d: d - first, f }); }, s = ws.step, where = place(p);
  if (p.hop || p.watch || p.vscene) return list; for (const h of holds(ws, p)) list.push({ x: h.x, y: h.y - 70, d: h.d, f: () => {} });
  const R = where === 'room' ? roomAt(p.x, p.y) : null;
  if (R) {
    if (R.stairs) add(R.x + R.stairs.x, R.y + R.stairs.y + 14, 54, () => { const U = room(R.n + 1); go(p, U, U.down.x, U.down.y + 34, 'down'); }, 96);
    if (R.down) add(R.x + R.down.x, R.y + R.down.y, 56, () => { const D = room(R.n - 1); go(p, D, D.stairs.x, D.stairs.y + 26, 'down'); }, 20);
    if (R.open) add(R.x + R.open.x, R.y + 20, 60, () => { const first = R.id === 'chase1'; put(p, PLANK.x + (first ? -500 : 700), PLANK.y + (first ? 6 : -40), first ? 'right' : 'left'); p.vroof = first ? 0 : 2; say(p, 'OUT ON THE ROOFS. MIND THE PLANKS'); }, 90);
    for (const q of R.folk) add(q.x, q.y, 78, () => { if (ws.snip[q.i] || done(ws, QNAME.indexOf(q.q))) return tell(p, Say.FREE, q.i); if (p.vtalk !== q.i) { p.vtalk = q.i; return tell(p, Say.SHOW[q.q] ?? Say.SHOW.gate, q.i); } ws.snip[q.i] = ws.t || 1; ws.cuts = (ws.cuts ?? 0) + 1; if ((p.vhp ?? 0) < Foes.hearts(ws)) p.vhp++; say(p, Say.CUT[ws.cuts % Say.CUT.length]); }, 62);
    return list;
  }
  if (where === 'plank') { for (const [x, b] of [[-540, 'chase1'], [740, 'chase2']]) add(PLANK.x + x, PLANK.y - 10, 66, () => { const U = roomsOf(byId(b))[1]; go(p, U, U.open.x, 44, 'down'); }, 40); return list; }
  if (where === 'roof') { const S = roofAt(p.x, p.y), at = crossing(S, p.x, p.y); if (at && !ws.roofs[S.k]) list.push({ x: S.x0 + (at[0] + S.seen) * 64 + 32, y: S.y0 + at[1] * 48 + 10, d: 0, f: () => flip(ws, S, at, p) }); add(S.x - S.w / 2 + 30, S.y + S.h / 2 + 74, 60, () => put(p, S.ladder[0], S.ladder[1] + 4, 'down'), 50); return list; }
  if (where === 'run') { add(RUN.x + 40, RUN.y + 100, 70, () => outside(p, byId('market')), 60); return list; }
  if (where === 'cellar') { for (const [k, x, y] of CEL.ladders) add(CEL.x + x, CEL.y + y, 66, () => { const m = MARKS[k]; by(p, [m.x, m.y + 34]); if (s === CELLAR && k !== 'hatchW') advance(ws, MILL, crewAll(p)); }, 70); if (!ws.patch[1]) add(...PATCHES[1].at, 60, () => patch(ws, p, 1), 40); return list; }
  if (where !== 'town') return list;
  // the story
  if (s === HINGE) add(MARKS.door.x, MARKS.door.y + 20, 110, () => begin(ws, 0, p), 130); if (s === MARIONETTE) add(MARKS.forge.x, MARKS.forge.y + 20, 120, () => begin(ws, 2, p), 130); if (s === MASK) add(MARKS.mask.x, MARKS.mask.y + 20, 120, () => begin(ws, 1, p), 130);
  if (s === UNPICKER) add(mover.dx, mover.dy + 14, 90, () => { const all = crew(p, crewAll(p)); for (const q of all) say(q, 'THE ROOF STANDS UP'); all.forEach((q, k) => { q.hop = { kind: 'pulled', t: 0, n: 50, x0: q.x, y0: q.y, x1: mover.x, y1: mover.y - 80, k }; }); }, 130);
  if (s >= FIRE && s <= GOATS) add(MARKS.forge.x + 96, MARKS.forge.y + 14, 86, () => { p.vfire = 1250; say(p, 'A BURNING STICK. IT LASTS A WHILE. NOT LONG'); }, 70);
  if (s === FIRE) BRAZIERS.forEach(([x, y], i) => { if (!ws.fire[i]) add(x, y + 14, 74, () => { if (!p.vfire) return say(p, 'COLD AS A STONE. FETCH FIRE AT THE FORGE'); ws.fire[i] = ws.t || 1; (ws.warm ??= []).push([x, y, ws.t, 420]); p.vfire = 1250; const n = ws.fire.filter(Boolean).length; say(p, `IT CATCHES. SOMEBODY PLAYS A NOTE  ${n}/5`); if (n === 5) advance(ws, GOATS, crewAll(p)); }, 80); });
  if (s === RACE && !ws.race) add(MARKS.forge.x + 60, MARKS.forge.y + 130, 90, () => { ws.race = { t: -150, u: 0, leg: 0 }; for (const q of crew(p, crewAll(p))) say(q, 'READY'); }, 90);
  if (s === FIVE) five(ws, p, add);
  if (has(ws, 1)) for (const [k, x, y] of CEL.ladders) add(MARKS[k].x, MARKS[k].y + 8, 72, () => { put(p, CEL.x + x + (k === 'hatchD' ? -50 : 50), CEL.y + y - 20, 'right'); if (s === CELLAR) say(p, 'DARK, AND WET. FOLLOW THE THREAD ON THE FLOOR'); }, 60); else for (const k of ['hatchW', 'hatchD', 'hatchG']) add(MARKS[k].x, MARKS[k].y + 8, 66, () => say(p, 'TOO DARK DOWN THERE WITHOUT A LAMP'), 60);
  if (s === DYES || s > MASK) dyeing(ws, p, add);
  for (const r of ROOFS) if (s >= ROOFS_) add(r.ladder[0], r.ladder[1] + 8, 48, () => { ws.weave[r.k] ??= tangled(r); put(p, r.x - r.w / 2 + 40, r.y + r.h / 2 + 34, 'up'); say(p, ws.roofs[r.k] ? 'IT IS WHOLE. IT HUMS UNDER YOUR BOOTS' : 'CARRY THE BRIGHT PATTERN ON. E TURNS A CROSSING'); }, 110, 10);
  const T = byId('tower'); if (s >= TOWER) add(T.x, T.y + 16, 62, () => { p.watch = { x: T.x, y: T.y - 300 }; say(p, s === TOWER ? 'LOOK AROUND. PRESS E ON THE ROOF THAT MOVES' : 'THE WHOLE TOWN. E ON THE TOWER TO CLIMB DOWN'); }, 120); else add(T.x, T.y + 16, 50, () => say(p, 'LOCKED. THE DOLL OF YOU HAS THE KEY'), 120);
  add(ROPE[0], ROPE[1], 50, () => ring(ws, p), 60, 12);
  if (has(ws, 3)) RINGS.forEach((r, i) => r.forEach(([x, y], k) => add(x, y, 72, () => { const [a, b] = r[1 - k], n = max(34, hypot(a - x, b - y) / 17); p.hop = { kind: 'swing', t: 0, n: round(n), x0: p.x, y0: p.y, x1: a, y1: b - 14 }; say(p, 'WHEEE'); }, 100)));
  PATCHES.forEach((q, i) => { if (!ws.patch[i] && i > 1 && (i !== 4 || ws.porter)) add(q.at[0], q.at[1], 56, () => patch(ws, p, i), 40); });
  REST.forEach(([x, y], i) => add(x, y, 76, () => { p.vhp = Foes.hearts(ws); tell(p, Say.REST, i); }, 80));
  for (const q of standing(p.x - 160, p.y - 160, p.x + 160, p.y + 200)) { const a = dollAt(ws, q); if (a.free) add(q.x, q.y, 70, () => tell(p, Say.FREE, q.i), 92); else if (a.lift >= 20) add(q.x, q.y, 60, () => tell(p, Say.HANGING, q.i), 60 + a.lift); }
  for (const b of HOUSES) if (b.in && abs(b.dx - p.x) < 60 && abs(b.dy - p.y) < 90) add(b.dx, b.dy + 14, 46, () => { if (b.id === 'market' && s === DOORS) return put(p, RUN.x + 90, RUN.y + 90, 'right'); if (b.id === 'mover' && s <= UNPICKER) return say(p, 'THE DOOR IS WARM. IT BREATHES'); if (b.id === 'hall') return; const [H] = roomsOf(b); if (H) go(p, H, H.door[0], H.h - 30, 'up'); }, 100, 4);
  return list;
}
let folk = null; const crewAll = p => (folk?.includes(p) ? folk : [p]);

function begin(ws, i, p) { const all = crew(p, crewAll(p)); Gate.begin(ws, i, all, ws.patch.filter(Boolean).length); }
const AFTER = [HINGE, MASK, MARIONETTE]; // whose fight is whose step
function over(ws, all) { return (i, here, won) => { const st = AFTER[i], q = LEADER.indexOf(st), at = STEPS[st][1]; here.forEach((p, k) => { delete p.vg; by(p, [at[0], at[1] + 40], k); p.vhp = Foes.hearts(ws); if (!won) say(p, `${Gate.NAMES[i]} THROWS YOU OUT. KNOCK AGAIN`); else say(p, `${Gate.NAMES[i]} FOLDS UP. YOU TAKE ${TOOL[q]}`); }); if (won) advance(ws, st + 1, all); }; }

function dyeing(ws, p, add) {
  const held = p.vcloth, on = ws.step === DYES, no = held === undefined || held === null;
  add(...DYE.basket, 60, () => { p.vcloth = 0; say(p, 'A WHITE CLOTH. TWO DIPS MAKE A NEW COLOUR'); }, 46);
  DYE.vats.forEach(([x, y], i) => add(x, y + 14, 66, () => {
    if (no) return say(p, 'YOU NEED A CLOTH. THE BASKET IS BY THE WALL'); if (held === 8) return say(p, 'MUD IS MUD. RINSE IT IN THE TROUGH');
    const [s] = vat(ws, i), c = 1 << i; p.vdip = ws.t; p.frozen = 16; if (s !== 2) { p.vcloth = 8; buzz(p); return say(p, 'TOO EARLY! IT CAME OUT MUD. WAIT FOR THE BRIGHT BOIL'); }
    if (held & c) return say(p, 'IT IS AS ' + ['RED', 'YELLOW', 'BLUE'][i] + ' AS IT GETS'); const two = [1, 2, 4].filter(k => held & k).length; if (two > 1) { p.vcloth = 8; return say(p, 'THREE COLOURS MAKE MUD'); }
    p.vcloth = held | c; say(p, two ? `${{ 3: 'ORANGE', 6: 'GREEN', 5: 'PURPLE' }[held | c]}! HANG IT UNDER ITS FLAG` : `${['RED', 'YELLOW', 'BLUE'][i]}. ONE MORE DIP, IN ANOTHER VAT`);
  }, 70, 8));
  add(...DYE.trough, 66, () => { if (no) return say(p, 'RINSING WATER'); p.vcloth = 0; say(p, 'WHITE AGAIN. NOBODY SAW'); }, 46);
  DYE.poles.forEach(([x, y], i) => { if (on && !ws.hung[i]) add(x, y + 10, 52, () => {
    if (no || held !== WANT[i]) return say(p, held === 8 ? 'IT WANTS A COLOUR. THAT IS A PUDDLE' : `THIS FLAG WANTS ${['ORANGE', 'GREEN', 'PURPLE'][i]}`);
    ws.hung[i] = ws.t || 1; p.vcloth = null; const n = ws.hung.filter(Boolean).length; say(p, `THAT IS THE ONE  ${n}/3`); if (n === 3) advance(ws, FIVE, crewAll(p));
  }, 110, 6); });
}
function flip(ws, S, [c, r], p) {
  const w = ws.weave[S.k] ?? tangled(S), i = r * S.cols + c; if (columnRight(S, w, c)) return say(p, 'THAT ROW IS RIGHT. LEAVE IT BE'); ws.weave[S.k] = w.slice(0, i) + (w[i] === '1' ? '0' : '1') + w.slice(i + 1); ws.flipped = [S.k, c, r, ws.t];
  if (Array.from({ length: S.cols }, (_, k) => columnRight(S, ws.weave[S.k], k)).every(Boolean)) { ws.roofs[S.k] = ws.t || 1; const n = ws.roofs.filter(Boolean).length; say(p, `THE ROOF REMEMBERS ITS PATTERN  ${n}/2`); if (n === 2) { for (const q of crewAll(p)) if (roofAt(q.x, q.y)) { const L = roofAt(q.x, q.y).ladder; put(q, L[0], L[1] + 4, 'down'); } advance(ws, PLANKS, crewAll(p)); } }
}
function ring(ws, p) {
  p.vpull = ws.t; if (!low(ws)) { ws.clunk = ws.t; buzz(p); return say(p, 'CLUNK. PULL WHEN THE KNOT IS LOW AND GOLD'); }
  ws.dong = ws.t; if (ws.step !== BELL) return say(p, ws.step < BELL ? 'DONG. NOBODY MAY COME' : 'DONG. THEY ARE ALL HERE');
  ws.bell.n++; ws.bell.t0 = ws.t; ws.rung[ws.bell.n - 1] = ws.t; if (ws.bell.n >= 4) { ws.open = ws.t; advance(ws, HALL, crewAll(p)); } else say(p, `DONG! THE ${Story.PART[ws.bell.n - 1]} COMES, LAMPS AND ALL`);
}

// ---- the doll of you: your own coat, with seams. It turns up in every quarter, and gets better at being you.
const MID = 5390, BOX = [5424, 7190, 5640, 7360];
function rival(ws, out) {
  const s = ws.step, near = (x, y, r) => out.filter(p => inTown(p.x) && !p.hop && !p.vscene && far(p, x, y) < r).sort((a, b) => far(a, x, y) - far(b, x, y))[0], first = out[0];
  if (s === PLATES) {
    const r = ws.riv ??= { x: 5530, y: 7240, face: 'down', m: 0, o: first?.outfit ?? 0 }, p = near(MID - 90, 7240, 330); r.m = 0; if (p) { r.o = p.outfit ?? r.o; const dx = p.x - (r.px ?? p.x), dy = p.y - (r.py ?? p.y); if (abs(dx) + abs(dy) < 60) { r.x = max(BOX[0], min(BOX[2], r.x - dx)); r.y = max(BOX[1], min(BOX[3], r.y + dy)); } r.px = p.x; r.py = p.y; r.m = p.moving ? 1 : 0; r.face = p.face === 'left' ? 'right' : p.face === 'right' ? 'left' : p.face; } else { r.px = r.py = null; }
    const on = [out.some(q => inTown(q.x) && far(q, ...PLATE[0]) < 34), hypot(r.x - PLATE[1][0], r.y - PLATE[1][1]) < 34 || out.some(q => inTown(q.x) && far(q, ...PLATE[1]) < 34)]; ws.on = on; ws.both = on[0] && on[1] ? (ws.both ?? 0) + 1 : 0; if (ws.both > 40) { for (const q of out) if (far(q, MID, 7240) < 700) say(q, 'CLUNK. THE SECOND WINCH LETS GO'); advance(ws, DOORS, out); }
  } else if (s === RACE) race(ws, out);
  else if (s === FIVE) { const p = near(MARKS.mask.x, MARKS.mask.y + 170, 420), f = ws.five ??= { n: 0, k: 3, h: [] }; if (p) { const [x, y] = [MARKS.mask.x, MARKS.mask.y + 190]; f.h.unshift([round((p.x - x) * 0.3), round((p.y + 24 - y) * 0.3), p.face, p.moving ? 1 : 0]); if (f.h.length > 24) f.h.length = 24; f.o = p.outfit ?? 0; } }
  else if (s === PLANKS) planks(ws, out);
}
/** The five dolls: where each stands and how it moves; one of them is late. */
export const FIVE_AT = [-190, -96, 0, 96, 190].map(x => [MARKS.mask.x + x, MARKS.mask.y + 100]);
export function fiveAt(ws, i) { const f = ws.five, h = f?.h[i === f.k ? min(f.h.length - 1, f.n ? 13 : 20) : 0] ?? [0, 0, 'down', 0]; return { x: FIVE_AT[i][0] + max(-34, min(34, h[0])), y: FIVE_AT[i][1] + max(-26, min(26, h[1])), face: h[2], m: h[3] }; }
function five(ws, p, add) { if (!ws.five) return; FIVE_AT.forEach((_, i) => { const a = fiveAt(ws, i); add(a.x, a.y, 78, () => { const f = ws.five; if (i !== f.k) { buzz(p); f.k = (f.k + 2) % 5; f.h = []; return say(p, 'NOT LATE AT ALL. THEY CHANGE PLACES'); } f.n++; f.k = (f.k + 3) % 5; f.h = []; if (f.n >= 2) { advance(ws, MASK, crewAll(p)); } else say(p, 'THAT ONE! NOW THEY ARE QUICKER  1/2'); }, 90, 60); }); }
function race(ws, out) {
  const n = long(LAP), r = ws.riv ??= { x: MARKS.forge.x + 60, y: MARKS.forge.y + 130, face: 'down', m: 0, o: out[0]?.outfit ?? 0 }, c = ws.race; r.m = 0; if (!c) { r.x = MARKS.forge.x + 60; r.y = MARKS.forge.y + 130; r.face = 'down'; return; }
  c.t++; if (c.t < 0) { if (c.t === -100 || c.t === -50) for (const p of out) if (far(p, r.x, r.y) < 600) say(p, c.t === -100 ? 'STEADY' : 'GO WHEN IT GOES'); return; }
  const run = out.filter(p => inTown(p.x)), best = run.length ? max(...run.map(p => { if (c.leg < LEG.length && far(p, ...LEG[c.leg]) < 150) { c.leg++; say(p, c.leg < LEG.length ? `${c.leg}/${LEG.length}` : 'NOW BACK TO THE FORGE!'); } return onLap(c, p); })) : 0, lead = c.u - best, v = (lead > 330 ? 3.1 : lead > 120 ? 4.1 : lead < -260 ? 5.4 : 4.6) * max(0.8, 1 - (ws.laps ?? 0) * 0.05); c.u = min(n, c.u + v); const [x, y, dx, dy] = along(LAP, c.u); r.x = x; r.y = y; r.m = 1; r.face = abs(dx) > abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
  const win = c.leg >= LEG.length ? run.find(p => far(p, MARKS.forge.x, MARKS.forge.y + 130) < 110) : null; if (win) { for (const p of out) say(p, 'YOU WON. IT DROPS THE KEYS AND CLAPS, ONCE'); ws.race = null; return advance(ws, MARIONETTE, out); }
  if (c.u >= n) { ws.race = null; ws.laps = (ws.laps ?? 0) + 1; for (const p of run) if (far(p, 5290, 3300) < 1500) say(p, 'IT WON. IT BOWS, WAY TOO LOW. E TO TRY AGAIN'); }
}
const onLap = (c, p) => { const [u, off] = onWay(LAP, p.x, p.y + 24), n = long(LAP); return off > 400 ? 0 : c.leg === 0 && u > n * 0.6 ? 0 : c.leg >= LEG.length - 1 && u < n * 0.3 ? n : u; };
/** On the roofs it stands where your steps, turned about, would put it. */
function planks(ws, out) {
  const p = out.find(q => onPlank(q.x, q.y)); ws.off ??= 0; if (!p) { ws.riv = null; return; } const a = p.x - PLANK.x, b = p.y + 24 - PLANK.y, [x, y] = ws.off === 0 ? [200 - a, -40 - b] : [a + 1040, b + 10], r = ws.riv; if (ws.offT > ws.t) return;
  const f = plankFloor(PLANK.x + x, PLANK.y + y - 24); if (!r || r.fall) { if (r?.fall) { r.y += 9; if (ws.t - r.fall < 40) return; ws.riv = null; } if (f >= 0 && f < 3) ws.riv = { x: PLANK.x + x, y: PLANK.y + y, face: 'left', m: 0, o: p.outfit ?? 0, up: 1, a: 0 }; return; }
  r.x = PLANK.x + x; r.y = PLANK.y + y; r.m = p.moving ? 1 : 0; r.face = ws.off ? p.face : { left: 'right', right: 'left', up: 'down', down: 'up' }[p.face] ?? 'left'; r.a = f < 0 ? r.a + 1 : 0;
  if (r.a > 5) { r.fall = ws.t; ws.off++; ws.offT = ws.t + 1; for (const q of out) if (onPlank(q.x, q.y)) say(q, ws.off < 2 ? 'IT WALKED STRAIGHT OFF. IT IS COMING BACK UP  1/2' : 'IT WALKED OFF AGAIN. THE TOWER KEY LIES ON THE ROOF'); if (ws.off >= 2) { for (const q of out) if (onPlank(q.x, q.y)) outside(q, byId('chase1')); advance(ws, TOWER, out); } }
}

/** On the great hall's steps: his strings take you, and the doll of you cuts you loose. The last thing it does is its own. */
function seized(ws, out) {
  const s = ws.show; if (!s) { if (ws.step !== HALL || ws.t - ws.since < 60) return; const p = out.find(q => inTown(q.x) && !q.hop && !q.vscene && far(q, hall.x, hall.y + 40) < 190); if (!p) return; const all = crew(p, out, 500); ws.show = { t: 0, who: all.map(q => q.id) }; ws.riv = { x: 10440, y: 5290, face: 'up', m: 1, o: p.outfit ?? 0 }; all.forEach((q, k) => { q.hop = { kind: 'caught', x: hall.x + (k - (all.length - 1) / 2) * 70, y: hall.y + 70 }; say(q, 'HIS STRINGS HAVE YOU'); }); return; }
  s.t++; const r = ws.riv ??= { x: 10440, y: 5290, face: 'up', m: 1, o: 0 }, t = s.t; for (const p of out) if (p.hop?.kind === 'caught') { const h = p.hop; if (t < 190) { p.x += (h.x - p.x) * 0.08; p.y += (h.y - p.y) * 0.08; p.lift = min(58, t * 1.2) + sin(t / 9) * 4; p.face = 'down'; } else { p.lift = max(0, (p.lift ?? 0) - 6); if (!p.lift) { delete p.lift; delete p.hop; } } }
  r.m = 0; if (t > 80 && t < 180) { const d = r.y - (hall.y + 150); if (d > 3) { r.y -= 2.8; r.m = 1; } } if (t === 186) for (const p of out) if (s.who.includes(p.id)) say(p, 'SNIP. THE DOLL OF YOU CUT YOU LOOSE'); if (t === 250) { r.cut = ws.t; r.face = 'down'; for (const p of out) if (s.who.includes(p.id)) say(p, 'IT CUTS ITS OWN STRING. IT WAVES, ALL BY ITSELF'); } if (t > 330) { ws.show = null; const keep = { ...r, x: 10560, y: 5080, sit: 1, face: 'down', m: 0 }; advance(ws, MASTER, out); ws.riv = keep; }
}

function watching(ws, p) { const w = p.watch; if (!inTown(p.x)) { p.watch = null; return; } p.frozen = 3; const v = p.keys?.shift ? 17 : 11; w.x = max(3500, min(11900, w.x + (p.keys?.x ?? 0) * v)); w.y = max(1900, min(8100, w.y + (p.keys?.y ?? 0) * v)); }
export const spotted = (ws, p) => !!p.watch && ws.step === TOWER && hypot(p.watch.x - mover.x, p.watch.y - (mover.y - 150)) < 150;

// ---- the scenes, and the small doll that knows the way
export const SCENE = 210;
const scenic = p => inTown(p.x) && !p.hop && !p.watch && !p.vg && !p.vb && !p.puppet && !(p.vfade > 4) && !(p.vfoe && p.vinv > 0);
/** The guide: it walks ahead along the thread, waits, and waves. */
function leading(ws, out) {
  const r = ws.step > HALL ? null : route(ws.step); if (!r) { ws.lead = null; return; } const p = out.find(q => inTown(q.x) && !q.hop); if (!p) return; const n = long(r), l = ws.lead?.s === ws.step ? ws.lead : (ws.lead = { s: ws.step, u: 0, m: 0 }), [u, off] = onWay(r, p.x, p.y + 24), want = min(n - 10, u + (off > 300 ? 60 : 210)), d = want - l.u; l.m = 0;
  if (abs(d) > 900) l.u = want; else if (abs(d) > 26) { l.u += max(-5.4, min(5.4, d * 0.08)); l.m = 1; } const [x, y, dx] = along(r, l.u); l.x = x; l.y = y; l.f = dx < 0; l.end = l.u > n - 60 ? 1 : 0;
}

export const active = ws => ({ q: ws.step >= BELL || ws.race ? null : QNAME[partOf(ws.step)], porter: ws.step > HINGE && !ws.won && !ws.porter });

export const veldt = {
  name: 'Veldt', mapW: MW, mapH: MH, pad: PAD,
  create: () => fixed({ t: 0, step: 0, won: false }),
  arrive(state, ws, p) { fixed(ws); veldt.settle(p); },
  /** Nothing half done is carried over from another visit. */
  settle(p) { for (const f of ['vb', 'vg', 'watch', 'hop', 'vcloth', 'vfire', 'vscene', 'vhold', 'lift', 'vgot', 'vinv', 'vfoe', 'vseen', 'gate']) delete p[f]; },
  solid(ws, x, y, p) {
    if (inTown(x)) return blocked(x, y + 24, 10, b => b.k && b.thing && b.q === 'gate' && ws.step <= HINGE && lift(ws, b.x, b.y, b.n) > 30) || barred(ws, x, y + 24); const R = roomAt(x, y); if (R) return roomSolid(R, x, y + 24);
    if (Gate.inStage(x, y)) return Gate.walled(x, y, ws.gf?.i ?? 0); if (Boss.inArena(x, y)) return Boss.solid(ws, x, y); const S = roofAt(x, y); if (S) return abs(x - S.x) > S.w / 2 + 22 || abs(y + 24 - S.y) > S.h / 2 + 84;
    if (onPlank(x, y)) return x < PLANK.x - 556 || x > PLANK.x + 756 || abs(y + 24 - PLANK.y) > 240; if (inRun(x, y)) { const a = x - RUN.x, b = y + 24 - RUN.y; return a < 24 || a > RUN.w - 24 || b < 40 || b > RUN.h || RUN.doors.some(([d], i) => abs(a - d) < 17 && shutter(ws, i) === 2); } if (inCellar(x, y)) return cellSolid(x, y + 24); return true;
  },
  /** Round a corner instead of stopping on it. */
  slide(ws, p, x, y) {
    const dx = x - p.x, dy = y - p.y; if ((dx && dy) || !veldt.solid(ws, x, y, p)) return [x, y]; const ok = (a, b, n) => !veldt.solid(ws, a + (dx ? Math.sign(dx) * n : 0), b + (dx ? 0 : Math.sign(dy) * n), p);
    for (const [ks, steps] of [[[1, 2, 3, 6, 9, 12, 15, 18, 21], [0, 7, 16, 26]], [[3, 6, 9, 12, 15, 18, 21], [0, 7]]]) for (const k of ks) for (const s of [-1, 1]) { const a = dx ? p.x : p.x + s * k, b = dx ? p.y + s * k : p.y; if (steps.every(n => ok(a, b, n))) return dx ? [p.x, p.y + s * min(3, k)] : [p.x + s * min(3, k), p.y]; }
    return [x, y];
  },
  speed: (ws, p) => (p.vb ? 1.34 : inTown(p.x) ? 1.15 : 1),
  free: () => true,
  walked(state, ws, p) {
    if (p.vfade > 0) p.vfade--; if (p.hop || p.watch) return; const k = place(p);
    if (k === 'room') { const R = roomAt(p.x, p.y); if (R.door && p.y + 24 > R.y + R.h + 12) outside(p, R.b); return; }
    if (k === 'plank') { const f = plankFloor(p.x, p.y); if (f >= 0) { if (f < 3) p.vroof = f; p.voff = 0; } else if ((p.voff = (p.voff ?? 0) + 1) > 5) { p.voff = 0; const [x0, x1, y0, y1] = PLANK.roofs[p.vroof ?? 0]; put(p, PLANK.x + (x0 + x1) / 2, PLANK.y + (y0 + y1) / 2, 'down'); buzz(p); say(p, 'YOU FELL IN THE HAY. SO DID IT, PROBABLY'); } return; }
    if (k === 'stage' && (!p.vg || !ws.gf)) { delete p.vg; by(p, STEPS[AFTER[ws.gf?.i ?? 0]][1]); return; } if (k === 'loom' && (!p.vb || !ws.boss)) { delete p.vb; by(p, [mover.dx, mover.dy + 60]); return; }
    if (k === 'run') { if (p.x < RUN.x + 30) outside(p, byId('market')); return; } if (k === 'cellar') return; if (p.x > MW && k === 'town') return put(p, PAD.x, PAD.y + 120);
    if (k === 'town') { if (p.vb) delete p.vb; if (p.vg) delete p.vg; }
  },
  tick(state, ws, out) {
    fixed(ws); ws.t++; folk = out; const s = ws.step, town = out.filter(p => inTown(p.x));
    if (s >= ROPES && s <= GOATS + 1) flow(); if (s === GOATS) for (const g of ws.goats) goat(ws, g, out); else if (s > GOATS && ws.goats.length) for (const g of ws.goats) { if (!g.in) { g.in = 1; [g.x, g.y] = [PEN.x + (g.c - 1) * 60, PEN.y + (g.c % 2) * 30]; } goat(ws, g, []); }
    if (s < DONE) { rival(ws, out); seized(ws, out); if (ws.t % 2 === 0) leading(ws, town.length ? town : out); Foes.tick(ws, town.filter(p => !p.watch && !p.vg && !p.hop), active(ws), p => faint(ws, p)); }
    if (s === GUARDS && town.some(p => p.x > 8900)) advance(ws, ROOFS_, out);
    for (const p of out) {
      p.vhp ??= Foes.hearts(ws); if (p.vhp > Foes.hearts(ws)) p.vhp = Foes.hearts(ws); if (p.vgot && --p.vgot.t <= 0) delete p.vgot;
      if (p.vfire > 0 && --p.vfire === 0) { delete p.vfire; say(p, 'THE FIRE WENT OUT. FETCH MORE'); }
      if (inTown(p.x) && !p.vfoe && p.vhp < Foes.hearts(ws) && ws.t % 45 === 0 && REST.some(([x, y]) => far(p, x, y) < 130)) p.vhp++;
      if (p.vscene) { p.frozen = 3; if (++p.vscene.t > SCENE || !inTown(p.x)) delete p.vscene; } else if (s < MASTER && p.vseen !== s && scenic(p) && ws.t - (ws.since ?? 0) > 20 && !p.hover?.on) { p.vseen = s; p.vscene = { s, t: 0 }; p.vhold = null; }
      if (p.watch) watching(ws, p); holding(ws, p, out);
      if (inRun(p.x, p.y) && !p.hop) RUN.doors.forEach(([d], i) => { if (abs(p.x - RUN.x - d) < 20 && shutter(ws, i) === 2) { put(p, RUN.x + (i && d - RUN.doors[i - 1][0] < 130 ? RUN.doors[i - 1][0] : d) - 84, p.y, 'right'); p.vfade = 5; buzz(p); say(p, 'CLAP! BACK YOU GO'); } });
      const h = p.hop; if (h?.kind === 'swing') { h.t++; const k = min(1, h.t / h.n); p.x = h.x0 + (h.x1 - h.x0) * k; p.y = h.y0 + (h.y1 - h.y0) * k; p.lift = sin(k * PI) * min(200, h.n * 2.2); p.face = h.x1 > h.x0 ? 'right' : 'left'; if (k >= 1) { delete p.hop; delete p.lift; const [a, b] = clear(p.x, p.y + 24); p.x = a; p.y = b - 24; } }
      if (h?.kind === 'pulled') { h.t++; const k = min(1, h.t / h.n), e = k * k; p.x = h.x0 + (h.x1 - h.x0) * e; p.y = h.y0 + (h.y1 - h.y0) * e; if (h.t >= h.n) { p.vfade = 20; Boss.enter(ws, p, out.filter(q => q.vb).length); } }
      if (h?.kind === 'caught' && !ws.show) { delete p.hop; delete p.lift; }
    }
    if (ws.gf) Gate.tick(ws, out, over(ws, out));
    if (ws.boss) Boss.tick(ws, out, who => { who.forEach((p, k) => { delete p.vb; by(p, [mover.dx, mover.dy + 60], k); say(p, 'THE UNPICKER COMES APART. YOU TAKE THE NEEDLE AND THREAD'); }); ws.fly = ws.t; advance(ws, BELL, out); }, p => { delete p.vb; by(p, [mover.dx, mover.dy + 60]); p.frozen = 40; say(p, 'IT UNPICKED YOU. YOU ARE MOSTLY BACK TOGETHER. TRY AGAIN'); });
    FLOCKS.forEach(([x, y], i) => { if (ws.t - ws.flocks[i] > 900 && town.some(p => far(p, x, y) < 150)) ws.flocks[i] = ws.t; });
  },
  foes: (state, ws) => [...Foes.targets(ws, active(ws)), ...Gate.foe(ws), ...Boss.foe(ws)],
  target(state, ws, p) { if (p.vscene || p.vg) return null; const t = Boss.inArena(p.x, p.y) ? Boss.target(ws, p) : null; if (t) return t; let best = null; for (const a of acts(ws, p)) if (!best || a.d < best.d) best = a; return best && { x: best.x, y: best.y }; },
  use(state, ws, p) {
    if (p.vscene) { if (p.vscene.t > 12) delete p.vscene; return true; } if (p.vg || p.vb) return true;
    if (p.watch) { if (spotted(ws, p)) { p.watch = null; say(p, 'THAT IS NOT A ROOF'); advance(ws, UNPICKER, crewAll(p)); return true; } const T = byId('tower'); if (hypot(p.watch.x - T.x, p.watch.y - T.y + 200) < 230 || ws.step !== TOWER) { p.watch = null; p.frozen = 0; say(p, 'DOWN THE LADDER'); return true; } say(p, 'JUST A ROOF. IT IS HOLDING STILL'); return true; }
    let best = null; for (const a of acts(ws, p)) if (!best || a.d < best.d) best = a; best?.f(); return !!best;
  },
  next: () => null, // the town itself shows the way
  objectives(ws) {
    const s = ws.step ?? 0, part = partOf(min(s, MASTER)), n = { [FIRE]: `  ${(ws.fire ?? []).filter(Boolean).length}/5`, [GOATS]: `  ${(ws.goats ?? []).filter(g => g.in).length}/3`, [MILL]: `  ${(ws.mill ?? []).filter(Boolean).length}/3`, [DYES]: `  ${(ws.hung ?? []).filter(Boolean).length}/3`, [FIVE]: `  ${ws.five?.n ?? 0}/2`, [ROOFS_]: `  ${(ws.roofs ?? []).filter(Boolean).length}/2`, [PLANKS]: `  ${ws.off ?? 0}/2`, [BELL]: `  ${ws.bell?.n ?? 0}/4` }, rows = [];
    for (let q = 0; q < 4; q++) if (done(ws, q)) rows.push([`${Story.PART[q]}: FREE`, true]); if (ws.won || s >= DONE) return [...rows, ['THE SHOW IS OVER. THE TOWN IS FREE', true]]; rows.push([STEPS[s][0] + (n[s] ?? ''), false]);
    if (part < 4 && s !== GATE) { const left = LEADER[part] - s; if (left > 0) rows.push([`THEN: ${['THE HINGE', 'THE OLD MARIONETTE', 'THE LONG MASK', 'THE UNPICKER'][part]}, WHO RUNS THE ${Story.PART[part]}`, false, true]); } if (ws.cuts) rows.push([`DOLLS CUT FREE BY HAND  ${ws.cuts}`, true, true]); const k = (ws.patch ?? []).filter(Boolean).length; if (s > HINGE) rows.push([`PATCHES FOUND (HEARTS)  ${k}/5`, k === 5, true]); return rows;
  },
  /** At the gate of the town, ready to start. */
  toCity(state, ws, out) { ws.foes = null; ws.step = 0; ws.won = false; Object.assign(ws, { snip: {}, cuts: 0, patch: [0, 0, 0, 0, 0], tied: {}, porter: 0 }); fixed(ws); out.forEach((p, k) => { veldt.settle(p); by(p, [3560 + k * 60, 6080]); p.vhp = 4; }); },
  /** Into the fight of leader i: 0 the Hinge, 1 the Old Marionette, 2 the Long Mask, 3 the Unpicker. */
  toLeader(state, ws, out, i, end = false) { fixed(ws); jump(ws, LEADER[i]); folk = out; out.forEach(p => { veldt.settle(p); p.vseen = LEADER[i]; }); if (i < 3) { Gate.begin(ws, [0, 2, 1][i], out, ws.patch.filter(Boolean).length); if (end) Gate.toEnd(ws); } else { out.forEach((p, k) => { Boss.enter(ws, p, k); p.vfade = 16; }); if (end) Boss.toEnd(ws, out); } },
  music: (ws, p) => (p?.vb ? 'veldt_boss' : p?.vg ? 'puppet' : night(ws) || (ws.step <= MARIONETTE && ws.step >= FIRE && p && quarterAt(p.x, p.y) === 'wool' && !thawed(ws, p.x, p.y)) ? 'veldt_night' : 'veldt'),
};
