// Which planets exist, which are unlocked, and where each one is in space.
// From Progress.java and StarChart.java. No drawing, no input.

import { JavaRandom, javaHash } from './rng.js';

export const PLANETS = ['Primer', 'Verdalis', 'Pelagos', 'Marigold', 'Sakurel', 'Flesheng', 'Redmesa', 'Highpine', 'Corona', 'Circuitra', 'Derma', 'Osseon', 'Tempus', 'Empyrean'];
const LEVELS = [0, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 5, 5, 6];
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

/** Nothing is locked: the Fold Drive (G) is yours from the start. */
export const canFold = () => true;

export function isDone(progress, name) {
  return progress.done.includes(name);
}

/** The hardest level you may meet in space now: all of them, always. */
export const maxLevel = () => FINAL;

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
