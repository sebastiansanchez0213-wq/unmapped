// Veldt's town, looked up quickly: which houses and things are near a spot, what you cannot walk through, who stands
// where. Built once from veldtcity.js; nothing here changes while you play.

import { HOUSES as ROWS, PROPS, SOLID, SPOTS } from './veldtcity.js';
import { footOf, doorOf, sizeOf, hits, segDist } from './veldtplan.js';
import { MW, MH, RIVERS, LANES, SQUARES, BRIDGES, FENCES, POSTS, DYE, WALL, YARDS, MARKS, BRAZIERS, REST, OPEN_GROUND, bank, quarterAt, laneDist, along, long, hash, kept, moved, SITE, WOOD_ONLY } from './veldtmap.js';
import { hem } from './veldtplace.js';
import { wild, SIZE } from './veldtwild.js';

const CELL = 320, key = (i, j) => i * 4096 + j;
const into = (map, x0, y0, x1, y1, what) => { for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) { const k = key(i, j); (map.get(k) ?? map.set(k, []).get(k)).push(what); } };
const feet = new Map(), looks = new Map(), standsBy = new Map(), wetBy = new Map();

/** The town is kept clear: few things, and those big; nothing where the story happens, and no house before it. */
const crosses = ([x0, y0, x1, y1]) => OPEN_GROUND.some(r => x0 < r[2] && x1 > r[0] && y0 < r[3] && y1 > r[1]);
const wallNear = (x, y) => { let d = 1e9; for (const w of WALL) for (let i = 1; i < w.length; i++) d = Math.min(d, segDist(x, y, ...w[i - 1], ...w[i])); return d; };
const LARGE = { plume: [250, 130], well: [900, 700], statue: [700, 500], stall: [500, 360], kiosk: [600, 420], cart: [560, 380], lamp: [240, 160], line: [460, 260], vat: [420, 260], loom: [600, 420], hay: [420, 260] };
/** The town's own things, thinned: a kind keeps its distance from its like, small ones stand by a wall or not at all. */
const THINGS = (() => {
  const out = []; for (const row of PROPS) { const [k, x, y] = row; if (!kept(x, y)) continue; const [gx, gy] = LARGE[k] ?? [430, 300], big = !!LARGE[k]; if (k === 'sign' || crosses([x - 30, y - (big ? 90 : 30), x + 30, y + 6]) || wallNear(x, y) < 70) continue; if (!big && laneDist(x, y) < 14) continue; if (out.some(o => (big ? o[0] === k : !LARGE[o[0]]) && Math.abs(o[1] - x) < gx && Math.abs(o[2] - y) < gy)) continue; out.push(row); } return out;
})();
/** Fewer houses, each with an owner and a door, all along a street. */
const homes = ROWS.filter(r => r[12]).map(r => (r[12] === 'hall' ? [...SITE.hall] : [moved(r[1], r[2]), r[3]])), lane = (x, y) => Math.min(laneDist(x, y), laneDist(x, y + 60));
/** Every building: its row, plus foot (in the world), box (where its picture is) and doorstep dx, dy. */
export const HOUSES = ROWS.map(r => (r[12] === 'hall' ? [r[0], WOOD_ONLY ? 'gate' : r[1], ...SITE.hall, ...r.slice(4)] : [r[0], r[1], moved(r[1], r[2]), ...r.slice(3)])).map(([k, q, x, y, seed, w, h, rd, sl, door, room, bare, id], i) => {
  const b = { i, k, q, x, y, seed, w, h, rd, sl, door, in: room || null, bare: !!bare, id: id || null }, foot = footOf(b).map(([a, c]) => [a + x, c + y]), [hw, hh] = sizeOf(b), d = doorOf(b);
  b.foot = foot; b.box = [x - hw, y - hh, x + hw, y + 36]; if (d) { b.dx = x + d[0]; b.dy = y + d[1]; }
  into(feet, Math.min(...foot.map(p => p[0])) - 14, Math.min(...foot.map(p => p[1])) - 14, Math.max(...foot.map(p => p[0])) + 14, Math.max(...foot.map(p => p[1])) + 14, b); b.drop = !b.id && (!b.in || lane(x, y) > 210 || homes.some(([a, c]) => Math.abs(a - x) < 250 && Math.abs(c - y) < 150) || wallNear(x, y) < 60 || foot.some(([a, c]) => wallNear(a, c) < 46) || crosses([b.box[0] + 46, b.box[1] + 60, b.box[2] - 46, y])); if (b.drop) { for (const m of [feet]) for (const l of m.values()) { const j = l.indexOf(b); if (j >= 0) l.splice(j, 1); } return b; } homes.push([x, y]); into(looks, ...b.box, b); return b;
}).filter(b => !b.drop);
export const byId = id => HOUSES.find(b => b.id === id);
/** Everything standing about: { k, x, y, v, w, d } (w is half its width, d how deep it stands). */
const OUTSIDE = wild((x, y, r) => HOUSES.some(b => x > b.box[0] - 90 && x < b.box[2] + 90 && y > b.box[1] - 40 && y < b.box[3] + 110) || THINGS.some(t => Math.abs(t[1] - x) < r + 34 && Math.abs(t[2] - y) < r + 16));
const trees = [], roomy = ([k, x, y]) => { if (k !== 'plume' || !quarterAt(x, y)) return true; if (trees.some(t => Math.abs(t[0] - x) < 170 && Math.abs(t[1] - y) < 80)) return false; trees.push([x, y]); return true; }; // no walls of trees in town
export const THING = [...THINGS.filter(roomy), ...OUTSIDE.filter(([, x, y]) => hem(x, y) > 90 && wallNear(x, y) > 80)].map(([k, x, y, v], n) => { const [w, d] = SOLID[k] ?? SIZE[k] ?? [0, 0], p = { k, x, y, v, w, d, n, q: quarterAt(x, y), thing: true }; if (w) into(feet, x - w - 10, y - d - 10, x + w + 10, y + 10, p); into(looks, x - 100, y - 240, x + 100, y + 20, p); return p; });
for (const f of FENCES) for (let i = 1; i < f.length; i++) { const p = { fence: [...f[i - 1], ...f[i]] }; into(feet, Math.min(f[i - 1][0], f[i][0]) - 20, Math.min(f[i - 1][1], f[i][1]) - 20, Math.max(f[i - 1][0], f[i][0]) + 20, Math.max(f[i - 1][1], f[i][1]) + 20, p); }
for (const [x, y, w, d] of [...POSTS, ...DYE.vats.map(v => [...v, 40, 30]), ...DYE.poles.map(v => [...v, 5, 6]), [...DYE.basket, 24, 16], [...DYE.trough, 40, 18]]) into(feet, x - w - 10, y - d - 10, x + w + 10, y + 10, { thing: true, x, y, w, d });
for (const m of Object.values(MARKS)) if (m.w) into(feet, m.x - m.w - 10, m.y - m.d - 10, m.x + m.w + 10, m.y + 10, { thing: true, x: m.x, y: m.y, w: m.w, d: m.d });
for (const [x, y] of BRAZIERS) into(feet, x - 40, y - 40, x + 40, y + 10, { thing: true, x, y, w: 22, d: 16 });
for (const [x, y] of REST) into(feet, x - 60, y - 40, x + 60, y + 10, { thing: true, x, y, w: 40, d: 14 });
/** The pins: every line of them (the wall and the little yards), and each pin's own spot. */
export const PINS = [...WALL, ...Object.values(YARDS).flatMap(({ x, y, hw, hh, way }) => (way ? [[[x - hw, y - 34], [x - hw, y - hh], [x + hw, y - hh], [x + hw, y + hh], [x - hw, y + hh], [x - hw, y + 34]]] : [[[x - hw, y - hh], [x + hw, y - hh], [x + hw, y + hh], [x - hw, y + hh], [x - hw, y - hh]]]))];
export const PIN = PINS.flatMap((w, k) => { const out = [], n = long(w), m = Math.round(n / (k < WALL.length ? 46 : 38)); for (let i = 0; i <= m; i++) { const [x, y] = along(w, n * i / m); out.push({ x: Math.round(x), y: Math.round(y), v: (i * 7 + k * 3) % 12, small: k >= WALL.length, last: i === m }); } return out; });
for (const w of PINS) for (let i = 1; i < w.length; i++) { const [ax, ay] = w[i - 1], [bx, by] = w[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 300)); for (let k = 0; k < n; k++) { const s = [ax + (bx - ax) * k / n, ay + (by - ay) * k / n, ax + (bx - ax) * (k + 1) / n, ay + (by - ay) * (k + 1) / n]; into(feet, Math.min(s[0], s[2]) - 24, Math.min(s[1], s[3]) - 24, Math.max(s[0], s[2]) + 24, Math.max(s[1], s[3]) + 24, { fence: s }); } }
for (const r of RIVERS) for (let i = 2; i < r.length; i++) into(wetBy, Math.min(r[i - 1][0], r[i][0]) - 110, Math.min(r[i - 1][1], r[i][1]) - 110, Math.max(r[i - 1][0], r[i][0]) + 110, Math.max(r[i - 1][1], r[i][1]) + 110, [r[0], r[i - 1], r[i]]);

const at = (map, x, y) => map.get(key(Math.floor(x / CELL), Math.floor(y / CELL)));
/** What there is to draw in a window of the world: buildings and things. */
export function seen(x0, y0, x1, y1) { const s = new Set(); for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (const b of looks.get(key(i, j)) ?? []) s.add(b); return s; }
export const wetNear = (x, y) => at(wetBy, x, y);
export const wet = (x, y, m = 0) => { const r = at(wetBy, x, y); return !!r && bank(x, y, r) < m; };
/** On a bridge's planks (the feet's own spot). */
export const bridged = (x, y, m = 30) => BRIDGES.some(b => segDist(x, y, b.ax, b.ay, b.bx, b.by) < m);
/** Can feet not stand at (x, y)? r: how thick the feet are. */
export function blocked(x, y, r = 9, skip = null) {
  if (x < 50 || y < 70 || x > MW - 50 || y > MH - 40) return true;
  if (wet(x, y, 4) && !bridged(x, y)) return true;
  for (const b of at(feet, x, y) ?? []) {
    if (skip?.(b)) continue; if (b.fence) { if (segDist(x, y, ...b.fence) < r + 3) return true; } else if (b.thing) { if (Math.abs(x - b.x) < b.w + r * 0.6 && y > b.y - b.d - r * 0.5 && y < b.y + r * 0.5) return true; } else if (hits(b.foot, x, y, r)) return true;
  }
  return false;
}
/** The building whose picture hides a spot on the ground, if any. */
export const hiding = (x, y) => { for (const b of at(looks, x, y) ?? []) if (!b.thing && b.y > y + 6) { const [x0, y0, x1] = b.box; if (x > x0 + 34 && x < x1 - 34 && y > y0 + 50) return b; } return null; };
/** The nearest free ground to (x, y). */
export function clear(x, y) { for (let r = 0; r < 260; r += 12) for (let k = 0; k < (r ? 16 : 1); k++) { const a = x + Math.cos(k * 0.3927) * r, b = y + Math.sin(k * 0.3927) * r * 0.8; if (!blocked(a, b, 12)) return [Math.round(a), Math.round(b)]; } return [x, y]; }

// ---- the dolls. Everyone's spot is where its feet are.
/** What each quarter makes for the show, and who makes it. */
export const KINDS = { gate: ['peg', 'joint', 'peg', 'sack'], wool: ['horner', 'drum', 'sack', 'horner'], dye: ['pot', 'faces', 'sack', 'pot'], loom: ['spool', 'cushion', 'spool', 'peg'] };
export const PEOPLE = []; for (const [x, y] of SPOTS) { const q = quarterAt(x, y), i = PEOPLE.length; if (!q || !kept(x, y) || blocked(x, y, 14) || PEOPLE.some(p => Math.abs(p.x - x) < 230 && Math.abs(p.y - y) < 150) || SQUARES.some(s => s[0] !== 'field' && Math.hypot(x - s[1], (y - s[2]) * 1.3) < s[3] * 0.72) || LANES.some(l => l[0] === 'main' && nearLine(l.slice(2), x, y) < 40)) continue; PEOPLE.push({ i, x, y, q, kind: KINDS[WOOD_ONLY && i % 5 > 2 ? ['wool', 'dye', 'loom'][i % 3] : q][Math.floor(hash(i, 3, 5) * 4)], flip: hash(i, 4, 5) < 0.5 }); }
for (const p of PEOPLE) into(standsBy, p.x - 60, p.y - 130, p.x + 60, p.y + 20, p);
export function standing(x0, y0, x1, y1) { const s = new Set(); for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (const b of standsBy.get(key(i, j)) ?? []) s.add(b); return s; }

function nearLine(p, x, y) { let d = 1e9; for (let i = 1; i < p.length; i++) d = Math.min(d, segDist(x, y, ...p[i - 1], ...p[i])); return d; }
