// The town set down in Empyrean: every rule of the town, shifted to where it lies there. The town's own state is ws.town.
// Old saves with the city that stood here before are carried over by how many of its gates were open.

import { veldt, jump, fixed, inTown as onStreets, Story } from './veldt.js';
import { inTown, toTown, toWorld, within, hem, CLOTH, WHOLE } from './veldtplace.js';
import { roomAt } from './veldtrooms.js';
import { quarterAt, MAIN, SITE, OPEN_QUARTERS, WOOD_ONLY } from './veldtmap.js';
import { onWay } from './veldtway.js';
import { clear } from './veldttown.js';

const { DONE, MASTER, ROPES, CELLAR, GUARDS, HALL } = Story;
const LAY = OPEN_QUARTERS.join();
/** The town's state, made or mended. (lay: which quarters stood when it was saved.) */
export function town(ws) {
  let t = ws.town; if (!t) { const g = (ws.gates ?? []).filter(Boolean).length; t = ws.town = { t: 0, step: 0, won: false }; if (!ws.gates && !ws.won) t.lay = LAY; fixed(t); const s = ws.won ? DONE : ws.tasks?.[3]?.done && g === 3 ? MASTER : [0, ROPES, CELLAR, GUARDS][g] ?? 0; if (s) jump(t, s); }
  fixed(t); if (ws.won && !t.won) { if (t.step < DONE) jump(t, DONE); t.won = true; t.fly = t.t; } if (!ws.won && t.won) { t.won = false; if (t.step >= DONE) t.step = MASTER; } return t;
}
/** A save from when other quarters stood: the story goes on at the next step there is, and whoever stood in a quarter or a
 *  room that is not there any more is set down in the street where that step is. */
function relaid(ws, out) {
  const t = town(ws); if (t.lay === LAY) return; t.lay = LAY; const won = t.won; jump(t, t.step); t.won = won; t.snip = {};
  const to = t.step >= HALL ? [SITE.gate[0] + 420, SITE.gate[1] - 300] : Story.STEPS[t.step][1];
  for (const p of out) {
    if (p.puppet) continue; const [x, y] = toTown(p.x, p.y), room = !onStreets(x); if (!room && !(x > WHOLE.x0 && x < WHOLE.x1 && y > WHOLE.y0 && y < WHOLE.y1)) continue;
    if (!room && !p.vg && quarterAt(x, y) && inTown(p.x, p.y) && !solid(ws, p.x, p.y, p)) continue;
    veldt.settle(p); const [a, b] = clear(...to); [p.x, p.y] = toWorld(a, b - 24); p.frozen = 0;
  }
}
/** Is this player the town's business: on its cloth or in one of its rooms, and not on the Puppet Master's own stage? */
export const here = p => !!p && !p.puppet && inTown(p.x, p.y);
const call = (p, f) => within([p], () => f(p));
export const solid = (ws, x, y, p) => { const [a, b] = toTown(x, y); return p && here(p) ? call(p, q => veldt.solid(ws.town ? ws.town : town(ws), a, b, q)) : veldt.solid(town(ws), a, b); };
export const slide = (ws, p, x, y) => { const to = toTown(x, y), r = call(p, q => veldt.slide(town(ws), q, to[0], to[1])); return toWorld(r[0], r[1]); };
export const speed = (ws, p) => call(p, q => veldt.speed(town(ws), q));
export const walked = (state, ws, p) => call(p, q => veldt.walked(state, town(ws), q));
export const target = (state, ws, p) => { const t = call(p, q => veldt.target(state, town(ws), q)); if (!t) return null; const [x, y] = toWorld(t.x, t.y); return { x, y }; };
/** (Everybody in the town is counted in its own numbers while it happens: some doors take two people through.) */
export const use = (state, ws, p) => { const them = Object.values(state.players ?? {}).filter(q => q !== p && q.area === 'planet' && here(q)); return within([p, ...them], () => veldt.use(state, town(ws), p)); };
export const music = (ws, p) => call(p, q => veldt.music(town(ws), q));
export const objectives = ws => veldt.objectives(town(ws));
export const ready = ws => ws.won || town(ws).step >= MASTER;
export function tick(state, ws, out) { relaid(ws, out); const t = town(ws), them = out.filter(here); within(them, () => veldt.tick(state, t, them)); }
/** The town's guards, in Empyrean's numbers. */
export const foes = (state, ws) => veldt.foes(state, town(ws)).map(f => { const [x, y] = toWorld(f.x, f.y); return { ...f, x, y, hit: (p, out, d) => call(p, q => f.hit(q, out, d)), pull: f.pull && ((a, b) => f.pull(...toTown(a, b))) }; });
/** Somebody whose place makes no sense any more (an old save): in a wall, or in a fight that is over. */
export function mend(ws, p) {
  if (p.gate) delete p.gate; if (p.puppet || p.hover?.on || !inTown(p.x, p.y)) return; const [x, y] = toTown(p.x, p.y); if (!onStreets(x) || p.hop || p.power) return;
  if (solid(ws, p.x, p.y, p)) p.vstuck = (p.vstuck ?? 0) + 1; else p.vstuck = 0; if (p.vstuck > 30) { p.vstuck = 0; const s = [[0, 0]]; for (let r = 40; r < 500; r += 40) for (let k = 0; k < 12; k++) s.push([Math.cos(k / 6 * Math.PI) * r, Math.sin(k / 6 * Math.PI) * r]); const at = s.find(([a, b]) => inTown(p.x + a, p.y + b) && !solid(ws, p.x + a, p.y + b, p)); if (at) { p.x += at[0]; p.y += at[1]; } else [p.x, p.y] = toWorld(3560, 6080); } // (out into the nearest street)
}
/** The town's own page of the M map: its box, its names (the same words as on the signs and in the notepad), where the story goes on. */
const TONES = { gate: [186, 138, 86], wool: [214, 222, 236], dye: [160, 160, 166], loom: [150, 104, 122], none: [168, 132, 84] };
const PLACES = [['TOWN GATE', 2950, 5640], ['WOOD QUARTER', 4500, 6560], ['BAND QUARTER', 5290, 3000], ['PAINT QUARTER', 7600, 4500], ['COSTUME QUARTER', 10500, 6900], ['GREAT HALL', SITE.hall[0], SITE.hall[1] - 240]].filter(([n]) => !WOOD_ONLY || ['TOWN GATE', 'WOOD QUARTER', 'GREAT HALL'].includes(n)).map(([n, x, y]) => [n, ...toWorld(x, y)]);
const [ZX, ZY] = toWorld(CLOTH.x0, CLOTH.y0);
export function zone(ws, p) {
  const t = town(ws), [x, y] = toTown(p.x, p.y), R = roomAt(x, y), next = Story.STEPS[Math.min(t.step, MASTER)][1], me = onStreets(x) ? [x, y] : R ? [R.b.dx, R.b.dy] : next;
  return { id: 'town', title: 'VELDT', x: ZX, y: ZY, w: CLOTH.x1 - CLOTH.x0, h: CLOTH.y1 - CLOTH.y0, tone: [TONES.none, [58, 40, 44]], ground: (a, b) => { const [u, v] = toTown(a, b); return onWay(MAIN, u, v)[1] < 46 ? [244, 190, 84] : TONES[quarterAt(u, v)]; }, // the main street, in gold
     places: PLACES, me: toWorld(...me), next: t.step > MASTER || ws.won ? null : toWorld(...next) };
}
/** What Empyrean's own map shows of it: [words, x, y]. */
export const MARKS = [['THE CITY', ...toWorld(2950, 5640)]];
export const settle = p => veldt.settle(p);
export function toCity(state, ws, out) { town(ws); for (const p of out) [p.x, p.y] = toWorld(3560, 6080); within(out, () => veldt.toCity(state, ws.town, out)); }
export function toLeader(state, ws, out, i, end) { town(ws); for (const p of out) [p.x, p.y] = toWorld(3560, 6080); within(out, () => veldt.toLeader(state, ws.town, out, i, end)); }
/** The town as it is at a step, everybody at that step's place (the hover jumps). */
export function toStep(ws, s) { town(ws); jump(ws.town, s); }
export { hem, inTown, toTown, toWorld, HALL, MASTER };
