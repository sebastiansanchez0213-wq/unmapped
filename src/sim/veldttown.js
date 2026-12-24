// Veldt's town, looked up quickly: which houses and things are near a spot, what you cannot walk through, who stands
// where. Built once from veldtcity.js; nothing here changes while you play.

import { HOUSES as ROWS, PROPS as THINGS, SOLID, SPOTS } from './veldtcity.js';
import { footOf, doorOf, sizeOf, hits, segDist } from './veldtplan.js';
import { MW, MH, RIVERS, LANES, BRIDGES, FENCES, POSTS, DYE, bank, quarterAt, along, long, hash } from './veldtmap.js';
import { wild, SIZE } from './veldtwild.js';

const CELL = 320, key = (i, j) => i * 4096 + j;
const into = (map, x0, y0, x1, y1, what) => { for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) { const k = key(i, j); (map.get(k) ?? map.set(k, []).get(k)).push(what); } };
const feet = new Map(), looks = new Map(), standsBy = new Map(), wetBy = new Map();

/** Every building: its row, plus foot (in the world), box (where its picture is) and doorstep dx, dy. */
export const HOUSES = ROWS.map(([k, q, x, y, seed, w, h, rd, sl, door, room, bare, id], i) => {
  const b = { i, k, q, x, y, seed, w, h, rd, sl, door, in: room || null, bare: !!bare, id: id || null }, foot = footOf(b).map(([a, c]) => [a + x, c + y]), [hw, hh] = sizeOf(b), d = doorOf(b);
  b.foot = foot; b.box = [x - hw, y - hh, x + hw, y + 36]; if (d) { b.dx = x + d[0]; b.dy = y + d[1]; }
  into(feet, Math.min(...foot.map(p => p[0])) - 14, Math.min(...foot.map(p => p[1])) - 14, Math.max(...foot.map(p => p[0])) + 14, Math.max(...foot.map(p => p[1])) + 14, b); into(looks, ...b.box, b); return b;
});
export const byId = id => HOUSES.find(b => b.id === id);
/** Everything standing about: { k, x, y, v, w, d } (w is half its width, d how deep it stands). */
const OUTSIDE = wild((x, y, r) => HOUSES.some(b => x > b.box[0] - 90 && x < b.box[2] + 90 && y > b.box[1] - 40 && y < b.box[3] + 110) || THINGS.some(t => Math.abs(t[1] - x) < r + 34 && Math.abs(t[2] - y) < r + 16));
const trees = [], roomy = ([k, x, y]) => { if (k !== 'plume' || !quarterAt(x, y)) return true; if (trees.some(t => Math.abs(t[0] - x) < 170 && Math.abs(t[1] - y) < 80)) return false; trees.push([x, y]); return true; }; // no walls of trees in town
export const THING = [...THINGS.filter(roomy), ...OUTSIDE].map(([k, x, y, v]) => { const [w, d] = SOLID[k] ?? SIZE[k] ?? [0, 0], p = { k, x, y, v, w, d, thing: true }; if (w) into(feet, x - w - 10, y - d - 10, x + w + 10, y + 10, p); into(looks, x - 100, y - 240, x + 100, y + 20, p); return p; });
for (const f of FENCES) for (let i = 1; i < f.length; i++) { const p = { fence: [...f[i - 1], ...f[i]] }; into(feet, Math.min(f[i - 1][0], f[i][0]) - 20, Math.min(f[i - 1][1], f[i][1]) - 20, Math.max(f[i - 1][0], f[i][0]) + 20, Math.max(f[i - 1][1], f[i][1]) + 20, p); }
for (const [x, y, w, d] of [...POSTS, ...DYE.vats.map(v => [...v, 40, 30]), ...DYE.poles.map(v => [...v, 5, 6]), [...DYE.basket, 24, 16], [...DYE.trough, 40, 18]]) into(feet, x - w - 10, y - d - 10, x + w + 10, y + 10, { thing: true, x, y, w, d });
for (const r of RIVERS) for (let i = 2; i < r.length; i++) into(wetBy, Math.min(r[i - 1][0], r[i][0]) - 110, Math.min(r[i - 1][1], r[i][1]) - 110, Math.max(r[i - 1][0], r[i][0]) + 110, Math.max(r[i - 1][1], r[i][1]) + 110, [r[0], r[i - 1], r[i]]);

const at = (map, x, y) => map.get(key(Math.floor(x / CELL), Math.floor(y / CELL)));
/** What there is to draw in a window of the world: buildings and things. */
export function seen(x0, y0, x1, y1) { const s = new Set(); for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (const b of looks.get(key(i, j)) ?? []) s.add(b); return s; }
export const wetNear = (x, y) => at(wetBy, x, y);
export const wet = (x, y, m = 0) => { const r = at(wetBy, x, y); return !!r && bank(x, y, r) < m; };
/** On a bridge's planks (the feet's own spot). */
export const bridged = (x, y, m = 30) => BRIDGES.some(b => segDist(x, y, b.ax, b.ay, b.bx, b.by) < m);
/** Can feet not stand at (x, y)? r: how thick the feet are. */
export function blocked(x, y, r = 9) {
  if (x < 50 || y < 70 || x > MW - 50 || y > MH - 40) return true;
  if (wet(x, y, 4) && !bridged(x, y)) return true;
  for (const b of at(feet, x, y) ?? []) {
    if (b.fence) { if (segDist(x, y, ...b.fence) < r + 3) return true; } else if (b.thing) { if (Math.abs(x - b.x) < b.w + r * 0.6 && y > b.y - b.d - r * 0.5 && y < b.y + r * 0.5) return true; } else if (hits(b.foot, x, y, r)) return true;
  }
  return false;
}
/** The building whose picture hides a spot on the ground, if any. */
export const hiding = (x, y) => { for (const b of at(looks, x, y) ?? []) if (!b.thing && b.y > y + 6) { const [x0, y0, x1] = b.box; if (x > x0 + 34 && x < x1 - 34 && y > y0 + 50) return b; } return null; };
/** The nearest free ground to (x, y). */
export function clear(x, y) { for (let r = 0; r < 260; r += 12) for (let k = 0; k < (r ? 16 : 1); k++) { const a = x + Math.cos(k * 0.3927) * r, b = y + Math.sin(k * 0.3927) * r * 0.8; if (!blocked(a, b, 12)) return [Math.round(a), Math.round(b)]; } return [x, y]; }

// ---- who lives here. Everyone's spot is where their feet are.
export const KINDS = { gate: ['horned', 'peddler', 'hooded', 'stack', 'potcrab', 'brute', 'button', 'masked'], wool: ['brute', 'snail', 'horned', 'button', 'hooded', 'snail'], dye: ['heron', 'potcrab', 'moth', 'stack', 'lamp', 'heron'], loom: ['weaver', 'moth', 'masked', 'spindle', 'lamp', 'spindle', 'snail'] };
const some = (q, h) => { const a = KINDS[q] ?? KINDS.gate; return a[Math.floor(h * a.length)]; };
export const PEOPLE = SPOTS.filter(([x, y]) => !blocked(x, y, 12)).map(([x, y], i) => ({ i, x, y, kind: some(quarterAt(x, y), hash(i, 3, 5)), flip: hash(i, 4, 5) < 0.5, q: quarterAt(x, y) ?? 'gate' }));
/** Owners of unpicked houses: they stand by their doors and cannot think why. */
export const BLANKS = HOUSES.filter(b => b.bare && !b.id && b.dx !== undefined).map(b => { for (const [a, c] of [[52, 26], [-52, 26], [64, 40], [-64, 40], [0, 44], [90, 34], [-90, 34]]) if (!blocked(b.dx + a, b.dy + c, 12) && !hiding(b.dx + a, b.dy + c)) return { i: 500 + b.i, x: b.dx + a, y: b.dy + c, kind: some(b.q, hash(b.i, 9, 5)), flip: a > 0, blank: b.i, q: b.q }; return null; }).filter(Boolean);
for (const p of [...PEOPLE, ...BLANKS]) into(standsBy, p.x - 60, p.y - 130, p.x + 60, p.y + 20, p);
export function standing(x0, y0, x1, y1) { const s = new Set(); for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (const b of standsBy.get(key(i, j)) ?? []) s.add(b); return s; }

/** People out walking: always somewhere on their lane, by the clock alone. */
const WALKS = LANES.filter(l => l[0] !== 'field').map(([q, , ...p]) => ({ q, p, n: long(p) }));
export const WALKERS = Array.from({ length: 52 }, (_, i) => { const w = WALKS[i % WALKS.length]; return { i, q: w.q, p: w.p, n: w.n, kind: some(w.q, hash(i, 7, 6)), pace: 0.7 + hash(i, 8, 6) * 0.8, off: hash(i, 9, 6) * 9000, side: hash(i, 10, 6) * 30 - 15 }; });
export function walkerAt(w, t) { const m = (w.off + t * w.pace) % (w.n * 2), back = m > w.n, [x, y, dx, dy] = along(w.p, back ? w.n * 2 - m : m); return { x: x - dy * w.side, y: y + dx * w.side, flip: back ? dx > 0 : dx < 0 }; }
