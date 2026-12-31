// Flesheng is a planet of blood. Everything on it is dyed to blood reds here, bone and white tissue stay pale, and
// blood lies on the ground in pools and streams, is flung about in splashes, runs down whatever stands, and spurts.

import { hash, noise, fbm, raw, dye, stamp, picture, rect, dot } from './dots.js';
import * as L from '../sim/fleshland.js';

const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
/** Wet blood, from the bottom of a pool to the light on it. These are never dyed. */
export const WET = ['#4c0009', '#6c020c', '#8e0612', '#b40e18', '#dc2a26', '#ff8c78'];
const ASIS = new Set(WET);

// ---- the dye
const RAMP = [[0, 14, 2, 6], [0.12, 44, 4, 9], [0.22, 84, 8, 16], [0.32, 134, 15, 24], [0.42, 168, 25, 31], [0.52, 196, 42, 40], [0.62, 216, 70, 58], [0.74, 232, 122, 102], [0.86, 244, 184, 160], [1, 255, 242, 232]];
const ramp = l => { let i = 1; while (i < RAMP.length - 1 && RAMP[i][0] < l) i++; const a = RAMP[i - 1], b = RAMP[i], t = cl((l - a[0]) / (b[0] - a[0]), 0, 1); return [1, 2, 3].map(k => a[k] + (b[k] - a[k]) * t); };
const hex = v => '#' + v.map(n => cl(Math.round(n), 0, 255).toString(16).padStart(2, '0')).join('');
export function gore(c, key = '') {
  if (c[0] !== '#' || c.length !== 7 || ASIS.has(c) || /treat/.test(key)) return c;
  const r = parseInt(c.slice(1, 3), 16), g = parseInt(c.slice(3, 5), 16), b = parseInt(c.slice(5, 7), 16);
  if (r > 1.7 * Math.max(g, b) && b < r * 0.3) return c; // red already
  if (r > 200 && g > 120 && b < g * 0.72) return c; // a light
  const l = (r * 0.3 + g * 0.59 + b * 0.11) / 255, top = Math.max(r, g, b), s = top ? (top - Math.min(r, g, b)) / top : 0, red = ramp(l);
  let k = cl(0.16 + (s - 0.13) * 5, 0.16, 0.92); // what has hardly any colour is bone or tissue, and stays pale
  if (l < 0.34) k = 0.92; if (g > b * 1.2 && r > g) k = Math.min(k, 0.62); // fat keeps some of its yellow
  const hue = /tree|elder|log|post|curtain/.test(key) ? +key.split(' ').slice(3, 4) : 0; // three kinds of tree: blood red, nearly black, pale flesh
  if (hue === 1) return hex(red.map((v, i) => v * [0.5, 0.42, 0.62][i] + [8, 0, 6][i]));
  if (hue === 2) k *= l < 0.3 ? 1 : 0.42;
  if (/raw/.test(key)) k = 0.6; // the ground that swallows is pinker than anything else, so that it shows
  return hex([r * 1.03, g * 0.93, b * 0.8].map((v, i) => v * (1 - k) + red[i] * k));
}
/** Blood running down a picture from its upper edges, over whatever is there. */
function soak(G, key) {
  if (/mite|ball|treat|pest|gob|hole|gulp|raw|wrangler|gash/.test(key)) return;
  const w = G.w, h = G.h, a = G.a, s = [...key].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) % 9973, 5), pale = /ring|coral|tuft/.test(key) ? 0.17 : 0.3;
  for (let x = 1; x < w - 1; x++) {
    const near = hash(x >> 2, s, 401), run = near < pale ? 1 : 0; if (!run && hash(x, s, 402) > 0.05) continue;
    let left = 0, was = false;
    for (let y = 1; y < h - 1; y++) {
      const i = y * w + x, on = !!a[i];
      if (on && !was && hash(x >> 2, s + (y >> 4), 403) < 0.7) left = 3 + Math.floor(hash(x, s + (y >> 4), 404) * 15);
      if (on && left > 0) { const edge = !a[i - 1] || !a[i + 1] || !a[i - w]; a[i] = edge ? WET[1] : left === 1 ? WET[4] : hash(x, y, 405) > 0.9 ? WET[4] : left < 5 ? WET[3] : WET[2]; left--; }
      was = on;
    }
  }
}
dye('flesh', gore, soak);

// ---- blood on the ground (its dots are six pixels, like the ground's)
/** Pools: how high the blood stands here, and from what height on it covers the ground of country `id`. */
export const lake = (x, y) => fbm(x * 0.8 + y * 0.66, y * 0.88 - x * 0.56, 40, 413);
const FULL = { [L.GROVE]: 0.8, [L.BONE]: 0.77, [L.FAT]: 0.79, [L.POOLS]: 0.64, [L.MARSH]: 0.66, [L.HOLLOW]: 0.75, [L.FIELD]: 0.77 };
export const FROM = id => FULL[id] ?? 0.74;
/** Standing blood, thick and dark: a is 0 at the bank that takes the light, 1 in the shadow of the other, 0.5 between. */
export function liquid(x, y, a) {
  if (a > 0.9) return '#2a070d'; if (a < 0.1) return '#6e151a'; const g = noise(x * 0.3, y * 1.3, 4, 412); return g > 0.8 ? '#8a1f20' : g > 0.66 ? '#5a0f16' : '#480b13';
}
/** Pools, over the colour c of the ground of country `id`. */
export function blood(x, y, c, id) { return lake(x, y) > FROM(id) ? liquid(x, y, 0.5) : c; }
/** Old splashes, dried in: a ragged stain and a few drops flung out to one side. put(x, y, colour) paints one dot. */
const CELL = 64;
export function splash(x0, y0, n, put = raw) {
  const spot = (x, y, c) => { if (x >= x0 && y >= y0 && x < x0 + n && y < y0 + n) put(x, y, c); };
  for (let v = Math.floor((y0 - 18) / CELL); v * CELL < y0 + n + 18; v++) for (let u = Math.floor((x0 - 18) / CELL); u * CELL < x0 + n + 18; u++) {
    if (hash(u, v, 421) > 0.3) continue; const X = Math.floor((u + hash(u, v, 422)) * CELL), Y = Math.floor((v + hash(u, v, 423)) * CELL); if (X < x0 - 18 || Y < y0 - 18 || X > x0 + n + 18 || Y > y0 + n + 18) continue;
    const R = 1.5 + hash(u, v, 424) * 2, way = hash(u, v, 425) * 6.283, drops = 3 + Math.floor(hash(u, v, 426) * 4), rx = Math.ceil(R * 1.6);
    for (let b = -rx; b <= rx; b++) for (let a = -rx; a <= rx; a++) if (Math.hypot(a * 0.75, b * 1.4) + (hash(X + a, Y + b, 427) - 0.5) * 1.6 < R) spot(X + a, Y + b, '#54161a');
    for (let k = 0; k < drops; k++) { const far = R + 2 + hash(u * 40 + k, v, 429) ** 1.4 * 11, t = way + (hash(u * 40 + k, v, 430) - 0.5) * 1.3; spot(Math.round(X + Math.cos(t) * far), Math.round(Y + Math.sin(t) * far * 0.75), '#54161a'); }
  }
}

// ---- wounds that spurt with the pulse
const FIELD = 520, gash = () => picture('flesh gash', 20, 9, () => { for (let x = 1; x < 19; x++) { const h = Math.max(1, Math.round(3.2 * Math.sin((x - 0.5) / 18.5 * Math.PI) + (hash(x, 3, 441) - 0.5) * 1.4)); rect(x, 4 - h, 1, h * 2 + 1, WET[1]); rect(x, 5 - h, 1, Math.max(1, h * 2 - 1), '#2a0006'); dot(x, 4 - h, WET[4]); if (h > 2) dot(x, 4 + h - 1, WET[3]); } });
const snap = v => Math.round(v / 4) * 4, open = new Map();
const wound = (i, j) => { const key = i * 1009 + j; let w = open.get(key); if (w === undefined) { const x = (i + 0.15 + hash(i, j, 442) * 0.7) * FIELD, y = (j + 0.15 + hash(i, j, 443) * 0.7) * FIELD; w = hash(i, j, 444) < 0.22 && L.seaness(x, y) < 0.02 && !L.blocked(x, y) && Math.hypot(x - L.PAD.x, y - L.PAD.y) > 330 ? { x: snap(x), y: snap(y), way: hash(i, j, 445) < 0.5 ? -1 : 1, at: Math.floor(hash(i, j, 446) * 90) } : null; if (open.size > 900) open.clear(); open.set(key, w); } return w; };
export function spurts(ctx, cx, cy, clock) {
  for (let j = Math.floor((cy - 80) / FIELD); j * FIELD < cy + 760; j++) for (let i = Math.floor((cx - 120) / FIELD); i * FIELD < cx + 1080; i++) {
    const w = wound(i, j); if (!w || w.x < cx - 120 || w.x > cx + 1080 || w.y < cy - 60 || w.y > cy + 740) continue;
    stamp(ctx, gash(), w.x, w.y + 18, cx, cy);
    for (let k = 0; k < 14; k++) { // each drop goes up, over and down, in beats
      const t = (((clock + w.at - k * 2) % 74) + 74) % 74 / 30; if (t >= 1.12) continue;
      const far = 26 + hash(k, i + j * 7, 447) * 64, high = 40 + hash(k, i + j * 7, 448) * 46, side = (hash(k, i, 449) - 0.5) * 30;
      if (t < 1) { ctx.fillStyle = k % 4 === 0 ? WET[4] : WET[3]; const x = snap(w.x + w.way * far * t) - cx, y = snap(w.y + side * t - high * 4 * t * (1 - t)) - cy; ctx.fillRect(x, y, 4, k % 3 ? 8 : 4); } else { ctx.fillStyle = WET[3]; ctx.fillRect(snap(w.x + w.way * far) - cx - 4, snap(w.y + side) - cy, 12, 4); }
    }
  }
}

