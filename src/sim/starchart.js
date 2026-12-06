// Which planets exist, which are unlocked, and where each one is in space.
// From Progress.java and StarChart.java. No drawing, no input.

import { JavaRandom, javaHash } from './rng.js';
import { BUILT } from './worlds.js';

import { FRONTIER, GALAXIES, specOf, galaxyOf } from './frontier/specs.js';

// the first system: the planets that make up the levels
export const CORE_PLANETS = ['Primer', 'Vigil', 'Doodlum', 'Hollowhall', 'Flesheng', 'Corona', 'Tesseron', 'Gambit', 'Circuitra', 'Osseon', 'Tempus', 'Null',
  'Corridor', 'Mire', 'Midden', 'Derma', 'Lethe', 'Loom', 'Murmur', 'Swarm', 'Empyrean'];
// then the galaxies beyond it (frontier/specs.js): each planet has a level for how hard it is, but none holds a level shut
export const PLANETS = [...CORE_PLANETS, ...FRONTIER.map(p => p.name)];
const LEVELS = [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 5,
  1, 2, 3, 4, 4, 3, 4, 3, 6, ...FRONTIER.map(p => p.level)];
export const FINAL = 6;
export const isFrontier = name => specOf(name) !== null;

/** The part of space a planet lies in: the first system ('HOME'), or one of the galaxies. */
export const regionOf = name => galaxyOf(name)?.id ?? 'HOME';
export const REGIONS = ['HOME', ...GALAXIES.map(g => g.id)];
export const regionName = id => (id === 'HOME' ? 'THE FIRST SYSTEM' : GALAXIES.find(g => g.id === id).name);
export const regionOrigin = id => { const g = GALAXIES.find(x => x.id === id); return g ? { x: g.x, y: g.y } : { x: 0, y: 0 }; };
/** Which region a point in space is nearest to. */
export function regionAt(x, y) {
  let best = 'HOME', d = Math.hypot(x, y) - 60000;
  for (const g of GALAXIES) { const e = Math.hypot(x - g.x, y - g.y) - 16000; if (e < d) { d = e; best = g.id; } }
  return best;
}
const WORD = ['TUTORIAL', 'EASY', 'GENTLE', 'MEDIUM', 'HARD', 'VERY HARD', 'FINAL'];

/** How far apart the difficulty levels are, in space pixels. */
export const RING = 36000;

export function level(name) {
  const i = PLANETS.indexOf(name);
  return i < 0 ? -1 : LEVELS[i];
}

export function label(name) {
  const l = level(name);
  return l < 0 ? '' : l >= FINAL ? 'THE FINAL LEVEL' : `LEVEL ${l}: ${WORD[l]}`;
}

// `progress` is { done: [planet names], unlockAll: boolean }.

/** Every planet finished, or Empyrean beaten: the ship can fold space (the Fold Drive, G). */
export const canFold = progress => progress.done.includes('Empyrean') || CORE_PLANETS.every(name => progress.done.includes(name));

export function isDone(progress, name) {
  return progress.done.includes(name);
}

/** The hardest level you may meet in space now. */
export function maxLevel(progress) {
  if (progress.unlockAll) return FINAL;
  for (let l = 0; l <= FINAL; l++) {
    // only planets you can walk on hold you back: the rest cannot be finished in the browser yet
    const walkable = PLANETS.filter((n, i) => LEVELS[i] === l && BUILT.has(n) && !isFrontier(n));
    if (walkable.length === 0 || walkable.some(n => !isDone(progress, n))) return l;
  }
  return FINAL;
}

export function unlocked(progress, name) {
  const l = level(name);
  return l >= 0 && l <= maxLevel(progress);
}

/** The planets that are out there now. */
export function planetsOut(progress) {
  const top = maxLevel(progress);
  return PLANETS.filter(n => level(n) <= top || isDone(progress, n));
}

const positions = new Map();

/** The planet's place in space (the start is 0, 0). */
export function planetPos(name) {
  let p = positions.get(name);
  if (p) return p;
  const lv = Math.max(0, level(name));
  const far = specOf(name);
  if (far) { p = { x: far.x, y: far.y }; positions.set(name, p); return p; }
  const same = CORE_PLANETS.filter(n => level(n) === lv);
  const mine = Math.max(0, same.indexOf(name));
  const r = new JavaRandom(BigInt(javaHash(name)) * 31n + 7n);
  if (lv === 0) p = { x: 18000, y: -1200 };
  else {
    const a = Math.PI * 2 * mine / Math.max(1, same.length) + lv * 1.9 + (r.nextDouble() - 0.5) * 0.5;
    const d = lv * RING + (r.nextDouble() - 0.5) * 900;
    p = { x: Math.cos(a) * d, y: Math.sin(a) * d };
  }
  positions.set(name, p);
  return p;
}

/** How far from the start the chart has to reach. */
export function reach(progress, region = 'HOME') {
  const o = regionOrigin(region);
  let r = region === 'HOME' ? RING : 6000;
  for (const n of planetsOut(progress)) {
    if (regionOf(n) !== region) continue;
    const p = planetPos(n);
    r = Math.max(r, Math.abs(p.x - o.x), Math.abs(p.y - o.y));
  }
  return r * 1.12;
}
