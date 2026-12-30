// Flesheng: the raw ground that breathes and swallows. Wet and bright, with a lip round it and a mouth in the middle,
// in four stages of one breath. The same outline as the rules use (fleshland.js, outward). 4 pixels a dot.

import { picture, stamp, tone, hash, noise, dot, get } from './dots.js';
import { SHAPES, outward } from '../sim/fleshland.js';

const RED = ['#b83a66', '#d5527c', '#ea6c90', '#fb8ca6', '#ffb4c2'], PALE = ['#c8708e', '#dd8aa4', '#eea4b8', '#fabfcb', '#ffdce0'], BEAT = [0, 1, 2, 3, 3, 2, 1, 0];

export const raw = (shape, up) => {
  const [, radius, pale] = SHAPES[shape], R = Math.ceil(radius / 4) + 6, S = pale ? PALE : RED;
  return picture(`flesh raw ${shape} ${up}`, R * 2, R * 2, () => {
    const lift = up / 3, lip = 4 / R * (1 + lift * 0.5), wide = 0.13 + lift * 0.06;
    for (let y = 0; y < R * 2; y++) for (let x = 0; x < R * 2; x++) {
      const i = x - R, j = y - R, q0 = outward(shape, i * 4 + 2, j * 4 + 2); if (q0 > 1.14) continue;
      const a = Math.atan2(j, i), lit = -(i + j) / (Math.hypot(i, j) * 1.414 || 1), n = noise(x, y, 11, 61 + shape), q = q0 + (n - 0.5) * 0.05; let c;
      if (q0 >= 1) { const o = (q0 - 1) / lip; if (o > 1.35) continue; c = o > 1 ? '#4a1632' : lit > 0.2 ? (o > 0.5 ? S[4] : S[3]) : lit > -0.4 ? S[2] : S[1]; if (o <= 1 && Math.floor(a * R / 5) % 4 === 0) c = tone(c, -0.18); } // the lip, outside: you see it before you stand on it
      else if (q0 > 1 - 2.4 / R) c = '#7c1c46';
      else if (q < wide) c = q < wide * 0.7 ? '#2a0820' : '#5a1034';
      else if (q < wide + 0.035) c = S[4];
      else if (q < wide + 0.1 && Math.floor((a + 3.2) * 2.6) % 2 && hash(Math.floor((a + 3.2) * 2.6), shape, 62) > 0.2) c = q < wide + 0.08 ? '#f8eadc' : '#caa49c'; // teeth, lying in the folds
      else {
        const t = q * R / 9 + (n - 0.5) * 1.2 - lift * 1.4, f = t - Math.floor(t), k = Math.floor(t); // folds that travel outward as it swells
        c = S[f < 0.16 ? 0 : f < 0.44 ? 1 : f < 0.8 ? 2 : 3]; if (lift > 0.5 && f > 0.62) c = S[3]; if (f > 0.84 && lit > 0.1) c = S[4];
        if (q > 0.8 && Math.floor(a * R / 4 + n * 3) % 5 === 0) c = tone(c, -0.16); const g = hash(Math.floor((x + k * 5) / 5), y, 63 + shape); if (g > 0.975 && f > 0.45) c = '#fff0f0';
      }
      dot(x, y, c);
    }
    for (let y = 1; y < R * 2 - 1; y++) for (let x = 1; x < R * 2 - 1; x++) if (get(x, y) === '#4a1632' && hash(x, y, 64) > 0.8) dot(x, y, '#6a2648');
  });
};
const ready = new Set();
/** Paints the next stage nobody has seen yet; false when there is none left to do for these patches. */
export function warmRaw(patches) { for (const p of patches) for (let up = 0; up < 4; up++) { const k = p.shape * 4 + up; if (!ready.has(k)) { ready.add(k); raw(p.shape, up); return true; } } return false; }
export function drawRaw(ctx, p, camX, camY, clock) {
  const t = Math.floor(clock / 11 + (p.x + p.y) * 0.013) % 8; let up = BEAT[(t + 8) % 8]; while (up && !ready.has(p.shape * 4 + up)) up--; ready.add(p.shape * 4);
  const c = raw(p.shape, up); stamp(ctx, c, p.x, p.y + c.height * 2, camX, camY);
}
