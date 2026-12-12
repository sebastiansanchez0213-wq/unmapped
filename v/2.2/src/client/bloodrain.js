// BLOOD RAIN on Flesheng (web only): spells of it come over the planet, and it always pours while the Shokking is up.
// Only a picture: nothing is hurt by it. Slanting streaks near and far, and little crowns of splashes on the ground.

import { VIEW_W, VIEW_H } from '../sim/space.js';

const EVERY = 7500, LASTS = 2600, EASE = 300; // ticks: how often a spell comes, how long it lasts, how it swells
const rnd = (a, b) => {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const wrap = (v, n) => ((v % n) + n) % n;

/** How hard it is raining, 0 to 1. */
export function rainAt(ws, tick) {
  if (ws.king) return 1;
  const t = (tick + EVERY - 1200) % EVERY; // the first spell comes soon after the world begins
  return t < LASTS ? Math.min(1, t / EASE, (LASTS - t) / EASE) * 0.7 : 0;
}

/** Over everything on the ground. (camX, camY) is the corner of the view in the world. */
export function drawRain(g, hard, camX, camY, clock) {
  if (hard <= 0) return;
  g.color(70, 0, 14, Math.round(46 * hard)); // the sky darkens red
  g.fill(0, 0, VIEW_W, VIEW_H);
  // splashes, each where it fell on the ground
  const CELL = 96;
  for (let j = Math.floor(camY / CELL); j <= (camY + VIEW_H) / CELL; j++) {
    for (let i = Math.floor(camX / CELL); i <= (camX + VIEW_W) / CELL; i++) {
      const seed = i * 7919 + j, beat = 34 + Math.floor(rnd(seed, 1) * 30), at = clock + Math.floor(rnd(seed, 2) * beat);
      const age = at % beat, turn = Math.floor(at / beat);
      if (age >= 12 || rnd(seed + turn, 3) > hard) continue;
      const x = Math.round(i * CELL + rnd(seed + turn, 4) * CELL - camX), y = Math.round(j * CELL + rnd(seed + turn, 5) * CELL - camY);
      const out = 3 + age, up = Math.round(Math.sin(age / 12 * Math.PI) * 7);
      g.color(214, 22, 34, 220 - age * 15);
      g.fill(x - out, y - up, 3, 3);
      g.fill(x + out - 2, y - up, 3, 3);
      g.fill(x - 1, y - up - 3, 3, 3);
      g.color(120, 6, 18, 170 - age * 12);
      g.fill(x - out - 1, y + 2, out * 2 + 2, 2);
    }
  }
  // the drops: a far thin layer and a near heavy one, blown the same way
  for (const [count, speed, long, wide, colour, alpha] of [[170, 9, 12, 2, [150, 10, 28], 170], [90, 14, 22, 3, [222, 30, 42], 220]]) {
    const n = Math.round(count * hard), parallax = speed / 14;
    for (let k = 0; k < n; k++) {
      const fast = speed * (0.85 + rnd(k, speed) * 0.3), fall = clock * fast;
      const y = wrap(rnd(k, 11 + speed) * (VIEW_H + 80) + fall - camY * parallax, VIEW_H + 80) - 40;
      const x = wrap(rnd(k, 23 + speed) * (VIEW_W + 80) - fall * 0.24 - camX * parallax, VIEW_W + 80) - 40;
      g.color(...colour, alpha);
      for (let s = 0; s < 3; s++) g.fill(Math.round(x - s * long * 0.08), Math.round(y + s * long / 3), wide, Math.ceil(long / 3));
      g.color(255, 120, 120, alpha);
      g.fill(Math.round(x - long * 0.2), Math.round(y + long), wide, wide); // the bead at the bottom of it
    }
  }
}
