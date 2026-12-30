// The Test world's hall of pieces: every animal, plant, rock, building and thing of every planet, each with its name.
// The lists are in this folder, one file for each planet:
//   export default [[GROUP, [x, y] of a calm piece of that planet's ground (or null: a dark floor), [[NAME, how, { … }], …]], …];
// `how` is one of three, and is asked for its picture number f (f counts from 0 to n - 1):
//   f => picture           a picture in dots; its foot is the middle of its bottom edge, `low` dots up; `d` px to a dot
//   paint((g, x, y, f) =>) something that draws itself on the game's screen, with its foot at (x, y)
//   from(planet, x, y, id) what stands at (x, y) on the planet itself, by the id its `standing` gives it (or a pattern)
// and { d: 6, low: 0, n: 1, every: 10 (ticks to a picture), air: 0 (px off the ground), k: 1 (how much of its size) }.
// sim/testplan.js says where each piece stands. It is made by the page _gallery.html: make it again when a list changes.

import { G } from '../g.js';
import { stateOf } from '../../sim/testworld.js';
import { picture as load } from '../inventory.js';

let ART = {};
export const bindKit = a => { ART = a; };

// ---- a sheet to draw on: the game's screen (960 by 640) with room to spare on every side, and a foot at (480, 560)
const LEFT = 420, UP = 520, WIDE = 1800, HIGH = 1500, FX = 480, FY = 560; let sheet = null;
function clean() {
  if (!sheet) { const c = Object.assign(document.createElement('canvas'), { width: WIDE, height: HIGH }), x = c.getContext('2d', { willReadFrequently: true }); sheet = { c, x, g: new G(x) }; }
  const { x } = sheet; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, WIDE, HIGH); x.imageSmoothingEnabled = false; x.translate(LEFT, UP); return sheet;
}
/** What is on the sheet, cut out: { fx, fy } is where its foot is in it. Null if there is nothing. */
function cut(x) {
  const u = new Uint32Array(x.getImageData(0, 0, WIDE, HIGH).data.buffer); let x0 = WIDE, y0 = HIGH, x1 = -1, y1 = -1;
  for (let v = 0, i = 0; v < HIGH; v++) for (let w = 0; w < WIDE; w++, i++) if (u[i] >>> 24 > 24) { if (w < x0) x0 = w; if (w > x1) x1 = w; if (v < y0) y0 = v; y1 = v; }
  if (x1 < 0) return null; const p = Object.assign(document.createElement('canvas'), { width: x1 - x0 + 1, height: y1 - y0 + 1 }); p.getContext('2d').drawImage(sheet.c, -x0, -y0);
  p.fx = LEFT + FX - x0; p.fy = UP + FY - y0; return p;
}
export const paint = draw => f => { const { x, g } = clean(); x.save(); draw(g, FX, FY, f); x.restore(); return cut(x); };

const quiet = { touches: () => false, out: (x, y) => ({ x, y }) }, nobody = { id: 'nobody', x: -1e6, y: -1e6, area: 'planet', keys: {}, tools: [] };
/** `set(ws)` may change the planet's state for the moment of the drawing, and gives back what undoes it. */
export const from = (planet, x, y, id, set = null, viewer = nobody) => f => {
  const ws = stateOf(planet), undo = set?.(ws), s = clean(); s.x.save();
  try { const o = ART[planet].standing(s.g, ws, Math.round(x) - FX, Math.round(y) - FY, 900 + f * 10, viewer, quiet, { players: {}, worlds: { [planet]: ws }, tick: 900 }).find(q => q && (typeof id === 'string' ? q.id === id : id.test(q.id ?? ''))); o?.draw(); } finally { s.x.restore(); undo?.(); }
  return cut(s.x);
};
/** What lies flat on the ground around (x, y), w by h px. */
export const flat = (planet, x, y, w, h) => f => { const ws = stateOf(planet), s = clean(); s.x.save(); s.x.beginPath(); s.x.rect(FX - w / 2, FY - h, w, h); s.x.clip(); ART[planet].paint(s.g, ws, Math.round(x) - FX, Math.round(y) - FY + Math.round(h / 2), 900 + f * 10, nobody); s.x.restore(); return cut(s.x); };
/** The inside of a building: `viewer` is somebody who stands in it, [x, y, w, h] the part of the screen the room takes up. */
export const inside = (planet, viewer, cx, cy, part = [0, 0, 960, 640]) => f => {
  const ws = stateOf(planet), s = clean(), who = { ...nobody, ...viewer }; s.x.save(); s.x.beginPath(); s.x.rect(...part); s.x.clip();
  ART[planet].paint(s.g, ws, cx, cy, 900 + f * 10, who); (ART[planet].standing?.(s.g, ws, cx, cy, 900 + f * 10, who, quiet, { players: {}, worlds: { [planet]: ws }, tick: 900 }) ?? []).filter(Boolean).sort((a, b) => a.y - b.y).forEach(o => o.draw()); s.x.restore(); return cut(s.x);
};
/** A thing for the bag, by its id in sim/items.js. */
export const item = (id, folder = 'art/items') => () => load(id, folder);
/** One picture of a sheet of them. `sheet()` gives the sheet, or nothing while it is loading. */
export const tile = (sheet, x, y, w, h) => { const i = sheet(); if (!i) return null; const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); c.getContext('2d').drawImage(i, x, y, w, h, 0, 0, w, h); return c; };
/** The same thing in several looks: many('BUTTE', 4, v => BIG.butte(v)) is BUTTE 1 to BUTTE 4. */
export const many = (name, n, how, o) => Array.from({ length: n }, (_, v) => [n > 1 ? `${name} ${v + 1}` : name, how.length > 1 ? f => how(v, f) : () => how(v), o]);

// ---- for the hall, and for the page that lays it out
const lists = new Map(), groups = new Map();
/** Every piece of a planet, one after another, or null while the list is still coming. */
export function piecesOf(planet) {
  if (!lists.has(planet)) { lists.set(planet, null); import(`./${planet.toLowerCase()}.js`).then(m => lists.set(planet, m.default.flatMap(([group, , list]) => { list.forEach(q => groups.set(q, group)); return list; })), e => { lists.set(planet, []); console.warn(`no pieces of ${planet}: ${e.message}`); }); }
  return lists.get(planet);
}
/** The group a piece stands under in its planet's list. */
export const groupOf = piece => groups.get(piece);
const kept = new Map();
/** Picture f of a piece, or null while it is not there yet. `may()` says if there is time to make one now. */
export function pictureOf(piece, f, may = () => true) {
  let l = kept.get(piece); if (!l) kept.set(piece, l = { at: 0, tries: 0, f: [] }); l.at = performance.now(); if (l.f[f]) return l.f[f]; if (l.tries > 60 || !may()) return l.f.find(Boolean) ?? null;
  let c = null; try { c = piece[1](f); } catch (e) { if (!l.tries) console.warn(`${piece[0]}: ${e.message}`); } if (c && c.width) l.f[f] = c; else l.tries++; return l.f[f] ?? null;
}
/** Lets go of what nobody has looked at for a while. */
export function tidy() { if (kept.size < 260) return; const old = performance.now() - 20000; for (const [k, l] of kept) if (l.at < old) kept.delete(k); }
/** How a picture lies about its foot, in px: [to the left, up, wide, high]. */
export const lie = (c, o = {}) => { if (c.fx !== undefined) return [c.fx, c.fy, c.width, c.height]; const d = o.d ?? 6; return [Math.round(c.width / 2) * d, (c.foot ?? c.height - (o.low ?? 0)) * d, c.width * d, c.height * d]; };
