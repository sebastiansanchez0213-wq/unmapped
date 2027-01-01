// How the powers of Lodestone, Mossvale and Derma's Burrow look (the rules are in sim/movesnew.js). Square dots only.

import { GROUND, AIR, bk, hash as part } from './movesnewart.js';

const { cos, sin, min, max, PI, round } = Math;
const EDGE = '#14101e';
/** A whole number from those, the same every time. */
const hash = (a, b, c) => Math.floor(part(a, b, c) * 100000);
/** One chunk with a dark edge, so it reads on any ground. */
const chunk = (ctx, x, y, s, colour) => { bk(ctx, x, y, s + 6, s + 6, EDGE); bk(ctx, x, y, s, s, colour); };
const fade = f => min(1, (f.life - f.t) / 20);

// ---- MAGNET BURST: scrap flies in to one place, then the knot goes off ----
AIR.magnet = (ctx, f) => {
  if (f.t < 45) {
    for (let i = 0; i < 34; i++) {
      const a = hash(f.n, i) % 628 / 100 + f.t * 0.05, far = (60 + hash(i, f.n) % 220) * (1 - ((f.t + i * 3) % 45) / 45);
      chunk(ctx, f.x + cos(a) * far, f.y - 14 + sin(a) * far * 0.6, i % 3 ? 9 : 12, i % 2 ? '#ff5a50' : '#5ab4ff');
    }
    chunk(ctx, f.x, f.y - 14, 15 + round(f.t / 3), '#c8384a');
    return;
  }
  const u = (f.t - 45) / (f.life - 45);
  for (let i = 0; i < 30; i++) {
    const a = i / 30 * PI * 2, far = 20 + u * (90 + hash(i, f.n) % 50);
    chunk(ctx, f.x + cos(a) * far, f.y - 14 + sin(a) * far * 0.6, max(3, round(12 * (1 - u))), i % 2 ? '#ffffff' : '#5ab4ff');
  }
};

// ---- SHARD STORM: long slivers going round you ----
AIR.ironstorm = (ctx, f) => {
  const out = 92 * min(1, f.t / 14) * fade(f);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * PI * 2 + f.t * 0.11, x = f.x + cos(a) * out, y = f.y - 12 + sin(a) * out * 0.62;
    for (let k = 3; k >= 0; k--) chunk(ctx, x - cos(a + PI / 2) * k * 9, y - sin(a + PI / 2) * k * 6, 15 - k * 3, ['#ffffff', '#7fe6ff', '#2f9fe8', '#1c5a9c'][k]);
  }
};

// ---- SPORE BLOOM: a slow cloud of pale spores, and the pod it came out of ----
GROUND.spores = (ctx, f) => { if (f.t < f.life - 10) { chunk(ctx, f.x, f.y, 24, '#b06ad8'); bk(ctx, f.x - 3, f.y - 6, 9, 6, '#ffd6ff'); } };
AIR.spores = (ctx, f) => {
  const r = min(130, 40 + f.t * 2), n = round(70 * fade(f));
  for (let i = 0; i < n; i++) {
    const a = hash(f.n, i) % 628 / 100 + sin(f.t * 0.02 + i) * 0.4, far = r * Math.sqrt(hash(i, 7, f.n) % 1000 / 1000), rise = (f.t + hash(i, 3) % 40) % 40;
    chunk(ctx, f.x + cos(a) * far, f.y + sin(a) * far * 0.6 - rise, i % 5 ? 6 : 12, ['#d6ff8a', '#a8e05a', '#6fae4a', '#f4ffd0'][i % 4]);
  }
};

// ---- ROOT SNARE: roots come up round the spot and round whatever they caught ----
function root(ctx, x, y, tall, seed) {
  for (let k = 0; k < tall; k++) {
    const sway = round(sin(k * 0.7 + seed) * 5);
    chunk(ctx, x + sway, y - k * 7, max(4, 11 - k), k > tall - 3 ? '#b0c862' : k % 3 ? '#7a5a34' : '#96744a');
  }
}
AIR.roots = (ctx, f) => {
  const grown = min(1, f.t / 12) * fade(f);
  for (let i = 0; i < 11; i++) {
    const a = i / 11 * PI * 2, far = 60 + hash(i, f.n) % 90;
    root(ctx, f.x + cos(a) * far, f.y + sin(a) * far * 0.6, round((4 + hash(f.n, i) % 5) * grown), i);
  }
  for (const [, x, y, r] of f.caught ?? []) for (const side of [-1, 1]) root(ctx, x + side * (r + 4), y + 10, round(7 * grown), side);
};

// ---- BURROW: a ridge of broken ground goes where you go ----
AIR.burrow = (ctx, f) => {
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * PI * 2, far = 20 + hash(i, f.n) % 14, hop = (f.t + i * 5) % 12 < 6 ? 5 : 0;
    chunk(ctx, f.x + cos(a) * far, f.y + 16 + sin(a) * far * 0.45 - hop, 9 + hash(f.n, i) % 7, ['#c98a86', '#a4605e', '#e3aca4'][i % 3]);
  }
  chunk(ctx, f.x, f.y + 6, 30, '#b87672');
  bk(ctx, f.x - 6, f.y, 12, 6, '#e3aca4');
};
