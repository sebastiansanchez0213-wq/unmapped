// Which planets exist, which are unlocked, and where each one is in space.
// From Progress.java and StarChart.java. No drawing, no input.

import { JavaRandom, javaHash } from './rng.js';
import { BUILT } from './worlds.js';

export const PLANETS = ['Primer', 'Vigil', 'Flesheng', 'Corona', 'Circuitra', 'Osseon', 'Tempus',
  'Derma', 'Empyrean'];
const LEVELS = [0, 5, 2, 3, 4, 1, 5,
  4, 6];
export const FINAL = 6;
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
export const canFold = progress => progress.done.includes('Empyrean') || PLANETS.every(name => progress.done.includes(name));

export function isDone(progress, name) {
  return progress.done.includes(name);
}

/** The hardest level you may meet in space now. */
export function maxLevel(progress) {
  if (progress.unlockAll) return FINAL;
  for (let l = 0; l <= FINAL; l++) {
    // only planets you can walk on hold you back: the rest cannot be finished in the browser yet
    const walkable = PLANETS.filter((n, i) => LEVELS[i] === l && BUILT.has(n));
    if (walkable.length === 0 || walkable.some(n => !isDone(progress, n))) return l;
  }
  return FINAL;
}

/** Only these are in the game for now; the rest wait their turn. */
const SURFACED = ['Primer', 'Osseon'];

export function unlocked(progress, name) {
  if (!progress.unlockAll && !SURFACED.includes(name)) return false;
  const l = level(name);
  return l >= 0 && l <= maxLevel(progress);
}

/** The planets that are out there now. */
export function planetsOut(progress) {
  const top = maxLevel(progress);
  return PLANETS.filter(n => (progress.unlockAll || SURFACED.includes(n)) && (level(n) <= top || isDone(progress, n)));
}

const positions = new Map();

/** The planet's place in space (the start is 0, 0). */
export function planetPos(name) {
  let p = positions.get(name);
  if (p) return p;
  const lv = Math.max(0, level(name));
  const same = PLANETS.filter(n => level(n) === lv);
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
export function reach(progress) {
  let r = RING;
  for (const n of planetsOut(progress)) {
    const p = planetPos(n);
    r = Math.max(r, Math.abs(p.x), Math.abs(p.y));
  }
  return r * 1.12;
}
