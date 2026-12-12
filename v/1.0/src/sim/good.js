// THE GOOD GOD'S POWERS (web only): what the wings give once taken, beyond flying.
// Bloom: wherever you fly, a plant comes up here and there for a while (state.good.blooms[planet]: [x, y, kind, born]). A few
// of that planet's own wildlife come out when the wings first open
// (state.good.life[planet]: [x, y, species, born]); none come up in the trail.
// No drawing, no input.

import { took, winging } from './worn.js';
import { tubes } from './ark.js';

export const LASTS = 1000; // ticks (20 seconds) before what came up behind you is gone again
const MOST_FLOWERS = 250, MOST_LIFE = 30, STRIDE = 64;
// the life of the worlds the Ark takes nothing living from: [name, how it is built, its colour]
const MORE = {
  Primer: [['MEADOW BUNNY', 'hop', [236, 232, 220]], ['PUFF MOTH', 'fly', [180, 220, 255]], ['GRASS SNAIL', 'snail', [160, 210, 120]]],
  Corridor: [['PAPER BIRD', 'fly', [240, 236, 220]], ['CHALK MOUSE', 'hop', [220, 220, 230]], ['ERASER BEETLE', 'scuttle', [230, 130, 150]]],
  Null: [['GREY GHOST', 'ghost', [190, 190, 200]], ['GREY HOPPER', 'hop', [140, 140, 150]], ['STATIC MOTH', 'fly', [230, 120, 200]]],
  Empyrean: [['DOVE', 'fly', [250, 250, 255]], ['WHITE STAG', 'beast', [240, 232, 214]], ['HALO MOTH', 'fly', [255, 224, 120]], ['LAMB', 'hop', [250, 246, 236]], ['SKY KOI', 'fish', [255, 196, 90]], ['PEARL SNAIL', 'snail', [236, 214, 240]]],
};
// (nobody wants the first three coming up out of the ground; the rest are drawn by their own worlds, or not at all)
const NOT_WILD = ['THE PAUSE', 'SOULMAW', 'LEVIATHAN', 'CLOTLING', 'PEST', 'IVORY WORM', 'VESPER', 'SHEETBACK', 'FOLD STALKER', 'LATTICE CRAB', 'SPARK DRIFTER', 'DUNE FOLDER',
  'GHOST STAG', 'SPIRIT MOUSE', 'GRAVE CROW', 'GHOST MOLE', 'HOOKNECK', 'BELLBACK', 'LAMPLOOKER', 'HALO STRIDER', 'SERAPH JELLY', 'EYE WHEEL', 'CHOIR WORM', 'TOWER SNAIL', 'WINGED KNOT',
  'GRINNER', 'FIVE LEGS', 'LONG NECK', 'EAR MOTH', 'THE LOOKERS', 'BACKWARDS ONE', 'PALE FEEDERS', 'WRONG STAG'];
const kinds = new Map();
/** The living things of one planet, as [name, shape, colour]. */
export function speciesOf(planet) {
  if (!kinds.has(planet)) {
    const own = tubes().filter(t => t.kind === 'life' && t.world === planet && !NOT_WILD.includes(t.name)).map(t => [t.name, t.shape, t.colour]);
    kinds.set(planet, own.length ? own : MORE[planet] ?? MORE.Primer);
  }
  return kinds.get(planet);
}
/** The good god's record, made the first time it is wanted. */
const good = state => (state.good ??= { blooms: {} });
function flower(g, planet, x, y, tick) {
  const list = (g.blooms[planet] ??= []);
  list.push([Math.round(x), Math.round(y), (list.length * 5 + tick) % 4, tick]);
  if (list.length > MOST_FLOWERS) list.splice(0, list.length - MOST_FLOWERS);
}

function creature(g, planet, x, y, tick) {
  const list = ((g.life ??= {})[planet] ??= []);
  g.born = (g.born ?? 0) + 1; // each in its turn, so that every kind comes up
  list.push([Math.round(x), Math.round(y), g.born, tick]); // (which kind: the picture side chooses, natives.js)
  if (list.length > MOST_LIFE) list.splice(0, list.length - MOST_LIFE);
}

/** Every tick on the ground: plants behind whoever is flying. */
export function goodTick(state, out) {
  if (took(state) !== 'wings' || !state.landed) return;
  const g = good(state), name = state.landed, grown = g.blooms[name];
  if (grown?.some(f => state.tick - f[3] >= LASTS)) g.blooms[name] = grown.filter(f => state.tick - f[3] < LASTS);
  for (const p of out) {
    if (!winging(state, p)) { delete p.bloomAt; continue; }
    if (!p.bloomAt) { // wings just opened: a few come up round you at once
      for (let k = g.life?.[name]?.length ?? 0; k < 5; k++) creature(g, name, p.x + Math.cos(k * 1.3) * 120, p.y + 30 + Math.sin(k * 1.3) * 80, state.tick + k * 5);
    }
    const [lx, ly] = p.bloomAt ?? [p.x - STRIDE, p.y];
    if (Math.hypot(p.x - lx, p.y - ly) < STRIDE) continue;
    p.bloomAt = [Math.round(p.x), Math.round(p.y)];
    const a = (state.tick * 13) % 628 / 100, r = 8 + (state.tick * 7) % 34; // one plant at a time, and no animals
    flower(g, name, p.x + Math.cos(a) * r, p.y + 28 + Math.sin(a) * r * 0.6, state.tick);
  }
}
