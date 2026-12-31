// Flesheng: the raw ground that breathes and swallows. Here the scab has not held: a ring of lifted crust round a raw red
// sink that steps down, broken and uneven, to a hole full of dark blood, in four stages of one breath. The same outline as
// the rules use (fleshland.js, outward). 6 pixels a dot, like the ground.

import { picture, stamp, mix, hash, noise, dot } from './dots.js';
import { SHAPES, outward } from '../sim/fleshland.js';

// from the hole up: the blood, two steps of raw meat, the lifted crust
const RED = ['#4c0b14', '#8e2823', '#bf4632', '#a8463a'], PALE = ['#4c0b14', '#9c4c40', '#c07a64', '#d3a592'], BEAT = [0, 1, 2, 3, 3, 2, 1, 0], DOT = 6;
const tone = (c, k) => (k < 0 ? mix(c, '#22070a', -k) : mix(c, '#ffc796', k));

export const raw = (shape, up) => {
  const [, radius, pale] = SHAPES[shape], R = Math.ceil(radius / DOT) + 5, S = pale ? PALE : RED, w = R * 2;
  return picture(`swallow ${shape} ${up}`, w, w, () => {
    const lift = up / 3, at = [0.3 + lift * 0.11, 0.53 + lift * 0.08, 0.78 + lift * 0.02], lie = new Int8Array(w * w).fill(-1), seam = new Uint8Array(w * w), C = 6;
    const lies = (x, y) => (x < 0 || y < 0 || x >= w || y >= w ? -1 : lie[y * w + x]);
    /** Which step a whole chip belongs to: every edge breaks along the chips. */
    const known = new Map(), chip = (i, j) => {
      const key = i * 1000 + j; let v = known.get(key); if (v) return v; const x = (i + 0.08 + hash(i, j, 70 + shape) * 0.84) * C, y = (j + 0.08 + hash(i, j, 90 + shape) * 0.84) * C * 0.8, a = x - R, b = y - R;
      const q = outward(shape, a * DOT + 3, b * DOT + 3) * 0.55 + Math.hypot(a, b * 1.12) / R * 0.62 + (hash(i, j, 110 + shape) - 0.5) * 0.12; let l = 3; for (let n = 2; n >= 0; n--) if (q < at[n]) l = n; known.set(key, v = [x, y, l]); return v;
    };
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
      if (outward(shape, (x - R) * DOT + 3, (y - R) * DOT + 3) >= 1) continue; const fx = x + (noise(x, y, 4, 61 + shape) - 0.5) * 2.4, fy = y + (noise(x, y, 4, 62 + shape) - 0.5) * 2.4, i = Math.floor(fx / C), j = Math.floor(fy / C / 0.8); let a = 1e9, b = 1e9, l = 3, m = 3;
      for (let v = j - 1; v <= j + 1; v++) for (let u = i - 1; u <= i + 1; u++) { const p = chip(u, v), e = Math.hypot(p[0] - fx, (p[1] - fy) * 1.25); if (e < a) { b = a; m = l; a = e; l = p[2]; } else if (e < b) { b = e; m = p[2]; } }
      lie[y * w + x] = l; if (l === 3 && m === 3 && b - a < 0.95 && noise(x, y, 14, 63 + shape) > 0.42) seam[y * w + x] = 1;
    }
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
      const l = lies(x, y), h = hash(x * 3 + 1, y * 5 + 2, 64 + shape);
      if (l < 0) { // the crust stands up from the ground: its broken front, and a shadow
        const n = lies(x, y - 1) >= 0 ? 1 : lies(x, y - 2) >= 0 ? 2 : lies(x, y - 3) >= 0 ? 3 : 0; if (n) dot(x, y, n === 1 ? tone(S[3], h > 0.2 ? -0.42 : -0.25) : n === 2 ? tone(S[3], -0.62) : '#2a0a0c'); else if (lies(x - 1, y) >= 0) dot(x, y, '#2a0a0c'); continue;
      }
      let n = 0; while (n < 4 && lies(x, y - n) <= l) n++; const c = S[l], over = S[Math.min(3, l + 1)]; let t;
      if (n && n < 3 && lies(x, y - n) > l) dot(x, y, tone(over, n === 1 ? (h < 0.2 ? -0.28 : -0.42) : -0.6)); // the wall under the step above
      else {
        if ((n === 3 && lies(x, y - 3) > l) || lies(x - 1, y) > l) t = -0.34; else if (l === 0) { const g = noise(x * 0.3, y * 1.3, 4, 65 + shape); dot(x, y, g > 0.78 ? '#c2483a' : g > 0.62 ? '#7a1a1e' : c); continue; }
        else if (lies(x, y + 1) < l) t = 0.3; else if (seam[y * w + x]) t = -0.44; else if (lies(x - 1, y) < l) t = 0.14; else if (lies(x + 1, y) < l) t = -0.17;
        else t = (noise(x, y, 11, 66 + shape) + (h - 0.5) * 0.12 > 0.56 ? -0.14 : 0) + (h < 0.05 ? -0.12 : h > 0.955 ? 0.12 : 0);
        dot(x, y, t ? tone(c, Math.round(t * 100) / 100) : c);
      }
    }
  });
};
const ready = new Set();
/** Paints the next stage nobody has seen yet; false when there is none left to do for these patches. */
export function warmRaw(patches) { for (const p of patches) for (let up = 0; up < 4; up++) { const k = p.shape * 4 + up; if (!ready.has(k)) { ready.add(k); raw(p.shape, up); return true; } } return false; }
export function drawRaw(ctx, p, camX, camY, clock) {
  const t = Math.floor(clock / 11 + (p.x + p.y) * 0.013) % 8; let up = BEAT[(t + 8) % 8]; while (up && !ready.has(p.shape * 4 + up)) up--; ready.add(p.shape * 4);
  const c = raw(p.shape, up); stamp(ctx, c, p.x, p.y + c.height * DOT / 2, camX, camY, DOT);
}
