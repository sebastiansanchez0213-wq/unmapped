// The living things and the street furniture of the worlds out in the galaxies (civ.js). Every creature and plant is
// generated from a seed out of parts, so each world has its own; all in square pixels, four paces to a dot.

import { hash } from '../sim/smallplanet.js';

export const D = 4;
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.ceil(w), height: Math.ceil(h) });
export const str = ([r, g, b], a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;
export function hsl(h, s, l) {
  h = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}
const shade = (c, k) => c.map(v => Math.max(0, Math.min(255, v * k)));

/** Light from the upper left, dark at the lower right, and a skin pattern: what turns flat shapes into a body. */
function finish(image, pattern, seed) {
  const c = image.getContext('2d'), w = image.width, h = image.height, data = c.getImageData(0, 0, w, h), px = data.data, src = new Uint8ClampedArray(px);
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] > 200;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (src[i + 3] < 200) continue;
    let k = 1;
    if (!solid(x - 1, y) || !solid(x, y - 1)) k = 1.28;
    else if (!solid(x + 1, y) || !solid(x, y + 1)) k = 0.62;
    else if (!solid(x + 2, y)) k = 0.82;
    else if (pattern === 1 && y % 3 === 0) k = 0.78; // bands
    else if (pattern === 2 && hash(x >> 1, y >> 1, seed) > 0.78) k = 1.3; // spots
    else if (pattern === 3 && (x + y) % 4 === 0) k = 0.8; // weave
    else if (hash(x, y, seed + 1) > 0.9) k = 1.1;
    for (let j = 0; j < 3; j++) px[i + j] = Math.min(255, src[i + j] * k);
  }
  c.putImageData(data, 0, 0);
  return image;
}

const SYL = ['VA', 'RU', 'THO', 'KI', 'ME', 'ZA', 'QUO', 'AE', 'NY', 'SO', 'HE', 'MI', 'CA', 'DRA', 'UL', 'OR', 'ISS', 'ENN', 'YX', 'OTH', 'EL', 'GHA', 'PU', 'TIR', 'WEN', 'SHA', 'LO', 'BRI'];
export const coin = (seed, n = 2) => Array.from({ length: n }, (_, k) => SYL[Math.floor(hash(seed, k, 210) * SYL.length)]).join('');

const made = new Map();
const MOVES = ['DRIFTER', 'STRIDER', 'TRIPOD', 'RUNNER', 'CRAWLER', 'TRAILER'];

/** A creature out of parts. `smart` ones are a people: taller than you, and wearing their machines. `z` is its size.
 *  Returns { frames: [two canvases], w, h, name, kind }. */
export function creature(seed, smart = false, glow = [255, 255, 255], z = 1) {
  const key = `${seed} ${smart} ${glow} ${z}`;
  let out = made.get(key);
  if (out) return out;
  const q = k => hash(seed, k, 201), pick = (k, n) => Math.floor(q(k) * n);
  const body = pick(1, 8), move = pick(2, 6), head = pick(3, 7), extra = pick(4, 6), pattern = pick(5, 4);
  const hue = q(6) * 360, base = hsl(hue, 0.3 + q(7) * 0.45, 0.32 + q(8) * 0.24), belly = hsl(hue + 25, 0.3, 0.62), accent = hsl(hue + 140 + q(9) * 80, 0.7, 0.6);
  const eye = smart ? glow : hsl(hue + 180, 0.9, 0.78), dark = shade(base, 0.45);
  const bw = (4 + pick(10, 5)) * z, bh = (7 + pick(11, 8)) * z, legH = move === 0 ? 0 : (3 + pick(12, 6)) * z, hover = move === 0 || move === 5;
  const W = Math.ceil(bw * 4 + 14 * z + 8), H = Math.ceil(bh + legH + 18 * z + 10), cx = W >> 1;
  const frames = [0, 1].map(f => {
    const image = canvas(W, H), c = image.getContext('2d');
    const R = (x, y, w, h, col) => { c.fillStyle = str(col); c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
    const M = (dx, y, w, h, col) => { R(cx + dx, y, w, h, col); R(cx - dx - Math.max(1, Math.round(w)), y, w, h, col); };
    const ell = (x, y, rx, ry, col) => { for (let j = -Math.ceil(ry); j <= ry; j++) { const k = 1 - (j / ry) ** 2; if (k > 0) { const half = rx * Math.sqrt(k); R(x - half, y + j, half * 2 + 1, 1, col); } } };
    const ground = H - 2, bottom = ground - legH - (hover ? 3 * z + f : 0), top = bottom - bh, t = Math.max(1, z);
    // ---- what it stands on ----
    const legs = [0, 2, 3, 4, 8, 0][move];
    for (let i = 0; i < legs; i++) {
      const side = legs === 3 && i === 2 ? 0 : i % 2 ? 1 : -1, pair = i >> 1, step = (i + f) % 2;
      const hip = side * (bw * (legs > 4 ? 0.3 + pair * 0.25 : 0.55)), foot = side * (bw * (0.8 + pair * 0.5) + (legs > 4 ? 2 : 0)) + (side === 0 ? 0 : step * side);
      for (let j = 0; j <= legH; j++) { const k = j / legH, x = cx + hip + (foot - hip) * k + side * Math.sin(k * 3.14) * (legs > 4 ? 3 : 1.5) * z; R(x - t / 2, bottom - 1 + j - (j === legH && step ? 1 : 0), t, 1, dark); }
      R(cx + foot - t, ground - step, t * 2, 1, dark);
    }
    if (move === 5) for (let i = 0; i < 5; i++) for (let j = 0; j < legH + 3 * z; j++) R(cx + (i - 2) * bw * 0.4 + Math.sin(j * 0.6 + i + f * 1.5) * 1.6, bottom - 1 + j, 1, 1, j % 3 ? base : accent);
    // ---- the body ----
    const mid = (top + bottom) / 2;
    if (body === 0) ell(cx, mid, bw, bh / 2, base);
    else if (body === 1) { ell(cx, top + bw * 0.8, bw * 0.8, bw * 0.8, base); R(cx - bw * 0.8, top + bw * 0.8, bw * 1.6 + 1, bh - bw * 1.6, base); ell(cx, bottom - bw * 0.8, bw * 0.8, bw * 0.8, base); }
    else if (body === 2) ell(cx, bottom - bh * 0.3, bw * 1.5, bh * 0.3, base);
    else if (body === 3) for (let s = 0; s < 4; s++) ell(cx + (s % 2 ? 1 : -1) * (f ? 1 : 0), bottom - (s + 0.5) * bh / 4, bw * (1 - s * 0.16), bh / 7 + 1, s % 2 ? base : shade(base, 1.12));
    else if (body === 4) for (let j = 0; j < bh; j++) { const half = 1.5 + (j / bh) * bw * 1.1; R(cx - half, top + j, half * 2 + 1, 1, base); }
    else if (body === 5) for (const [dx, k] of [[-0.7, 0.7], [0, 1], [0.7, 0.8]]) for (let j = 0; j < bh * k; j++) { const half = Math.min(j, bh * k - j) * 0.45 + 0.5; R(cx + dx * bw - half, bottom - bh * k + j, half * 2 + 1, 1, base); }
    else if (body === 6) { for (let j = 0; j < bh * 0.7; j++) { const half = bw * 1.2 * Math.sqrt(1 - (1 - j / (bh * 0.7)) ** 2); R(cx - half, top + j, half * 2 + 1, 1, base); } R(cx - bw * 1.3, top + bh * 0.7, bw * 2.6 + 1, t, accent); }
    else { ell(cx, mid, bw * 1.1, bh / 2, base); c.clearRect(Math.round(cx - bw * 0.4), Math.round(mid - bh * 0.2), Math.round(bw * 0.8) + 1, Math.round(bh * 0.4)); }
    if (body < 3) ell(cx, bottom - bh * 0.22, bw * 0.45, bh * 0.16, belly);
    // ---- extras ----
    if (extra === 1) for (let j = 0; j < bh * 0.8; j++) M(bw * 0.9 + (f ? 0 : 1), top + bh * 0.15 + j * (f ? 0.7 : 1), (bh * 0.8 - j) * 0.7, 1, j % 3 ? accent : shade(accent, 0.7)); // wings or fins
    if (extra === 2) for (let s = 0; s < 4; s++) R(cx - 0.5, top - 1 - s % 2 * z + s * bh * 0.08, 1, 2 * z, accent); // a crest
    if (extra === 3) for (let j = 0; j < 9 * z; j++) R(cx + bw * 0.8 + j * 0.8, bottom - 2 - Math.sin(j * 0.5 + f) * 2.5 * z, t, t, j > 6 * z ? accent : base); // a tail
    if (extra === 4) for (let s = 0; s < 4; s++) M(bw * 0.35, top + bh * (0.25 + s * 0.17), t, t, eye); // lights down the sides
    if (extra === 5) for (const s of [-1, 1]) { const y = mid + (f ? -1 : 1) * s; R(cx + s * (bw + 3 * z) - t, y, t * 2, t * 2, base); R(cx + s * (bw + 3 * z) - t, y + t * 2, t, t, accent); } // hands that are not attached
    // ---- the head, or what it has instead ----
    const ht = top - 1;
    if (head === 0) { const n = 2 + pick(13, 4); for (let e = 0; e < n; e++) R(cx + (e - (n - 1) / 2) * 2.4 * t - t / 2, top + bh * 0.28 + (e % 2) * t, t, t, eye); }
    else if (head === 1) { const n = 2 + pick(13, 2); for (let e = 0; e < n; e++) { const x = cx + (e - (n - 1) / 2) * 3.5 * z, hgt = (5 + e % 2 * 2) * z; for (let j = 0; j < hgt; j++) R(x + Math.sin(j * 0.5 + f) * 0.6, ht - j, 1, 1, dark); R(x - t / 2, ht - hgt - t, t + 1, t + 1, eye); } }
    else if (head === 2) { R(cx - t / 2, ht - 4 * z, t, 4 * z, dark); ell(cx, ht - 6.5 * z, 3 * z, 3 * z, belly); ell(cx, ht - 6.5 * z, 1.4 * z, 1.4 * z, eye); R(cx - 0.5, ht - 7 * z, 1, t, [10, 10, 20]); }
    else if (head === 3) { ell(cx, ht - 2.5 * z, bw * 0.75, 4 * z, base); R(cx - bw * 0.5, ht - 4.5 * z, bw + 1, 4 * z, belly); R(cx - bw * 0.4, ht - 3 * z, bw * 0.8 + 1, t, eye); }
    else if (head === 4) { ell(cx, ht - 2 * z, bw * 0.6, 3 * z, base); for (let j = 0; j < 7 * z; j++) M(bw * 0.3 + j * 0.5, ht - 3 * z - j, t, 1, accent); M(bw * 0.2, ht - 2 * z, t, t, eye); }
    else if (head === 5) { for (let j = 0; j < 9 * z; j++) R(cx - t / 2 + Math.sin(j * 0.3) * 1.5, ht - j, t, 1, base); ell(cx + 1, ht - 10 * z, 2.5 * z, 2 * z, base); for (let s = -2; s <= 2; s++) R(cx + s * 1.6 * z, ht - 13 * z - (2 - Math.abs(s)) * z, 1, 2 * z, accent); R(cx + z, ht - 10.5 * z, t, t, eye); }
    else { ell(cx, ht - 6 * z - f, 3.2 * z, 3.2 * z, base); R(cx - 2 * z, ht - 6.5 * z - f, 4 * z + 1, t, eye); R(cx - 0.5, ht - 2 * z, 1, 1, eye); } // a head that floats free
    if (smart) { // their machines go where they go
      const hy = Math.max(1, ht - (head === 5 ? 16 : head === 1 ? 9 : 11) * z);
      R(cx - bw * 0.7, hy, bw * 1.4 + 1, 1, glow); R(cx - bw * 0.7 - 1, hy + 1, 1, 1, glow); R(cx + bw * 0.7 + 1, hy + 1, 1, 1, glow);
      R(cx - bw * 0.6, top + bh * 0.12, bw * 1.2 + 1, 1, glow);
      for (const s of [-1, 1]) R(cx + s * (bw * 1.4 + 3) * (f ? 1 : 0.85), mid - (f ? 3 : 0) * s, t, t, glow);
    }
    return finish(image, pattern, seed);
  });
  out = { frames, w: W, h: H, name: `${coin(seed)} ${MOVES[move]}`, hover, move };
  made.set(key, out);
  return out;
}

const KINDS = ['BULB', 'FAN', 'SPIRAL', 'SHARD', 'PUFF', 'TENDRIL TREE', 'CAP', 'REED', 'ROSETTE'];
/** A plant out of parts: `size` 0 small, 1 bush, 2 tree. Returns { image, name }. */
export function plant(seed, tint, size = 1) {
  const key = `p${seed} ${tint} ${size}`;
  let out = made.get(key);
  if (out) return out;
  const q = k => hash(seed, k, 220), style = Math.floor(q(1) * 9), big = [8, 16, 34][size] * (0.8 + q(2) * 0.5);
  const leaf = shade(tint.map((v, i) => v + (q(3 + i) - 0.5) * 70), 0.9 + q(6) * 0.3), stem = shade(leaf, 0.55), bloom = hsl(q(7) * 360, 0.8, 0.66), glows = q(8) > 0.6;
  const W = Math.ceil(big * 1.6 + 8), H = Math.ceil(big * 1.5 + 6), cx = W >> 1, g = H - 2, image = canvas(W, H), c = image.getContext('2d');
  const R = (x, y, w, h, col) => { c.fillStyle = str(col); c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  const ell = (x, y, rx, ry, col) => { for (let j = -Math.ceil(ry); j <= ry; j++) { const k = 1 - (j / ry) ** 2; if (k > 0) { const half = rx * Math.sqrt(k); R(x - half, y + j, half * 2 + 1, 1, col); } } };
  const th = size === 2 ? 3 : 1;
  if (style === 0) { for (let j = 0; j < big; j++) R(cx - th / 2 + Math.sin(j * 0.2 + seed) * 2, g - j, th, 1, stem); ell(cx + Math.sin(big * 0.2 + seed) * 2, g - big, big * 0.3, big * 0.36, glows ? bloom : leaf); }
  else if (style === 1) { const fan = (x, y, a, len, d) => { for (let k = 0; k < len; k++) R(x + Math.cos(a) * k, y + Math.sin(a) * k, d > 1 ? th : 1, 1, d ? leaf : bloom); if (d) for (const da of [-0.5, 0, 0.5]) fan(x + Math.cos(a) * len, y + Math.sin(a) * len, a + da, len * 0.62, d - 1); }; fan(cx, g, -1.57, big * 0.45, 3); }
  else if (style === 2) for (let k = 0; k < big * 4; k++) { const a = k * 0.22, r = big * 0.5 * (1 - k / (big * 4)); R(cx + Math.cos(a) * r, g - k / 3 - big * 0.15 + Math.sin(a) * r * 0.3, th, th, k % 7 ? leaf : bloom); }
  else if (style === 3) for (let s = 0; s < 3 + size * 2; s++) { const x = cx + (s - 1 - size) * big * 0.22, h = big * (0.5 + hash(seed, s, 221) * 0.6); for (let j = 0; j < h; j++) { const half = Math.min(j * 0.5, (h - j) * 0.4, big * 0.1) + 0.5; R(x - half + (s - 1 - size) * j * 0.06, g - j, half * 2 + 1, 1, j % 5 === 0 && glows ? bloom : leaf); } }
  else if (style === 4) { R(cx - th / 2, g - big * 0.5, th, big * 0.5, stem); for (let s = 0; s < 4 + size * 3; s++) ell(cx + (hash(seed, s, 222) - 0.5) * big, g - big * (0.4 + hash(s, seed, 223) * 0.5), big * 0.2, big * 0.18, s % 3 ? leaf : bloom); }
  else if (style === 5) { for (let j = 0; j < big * 0.8; j++) R(cx - th / 2 + Math.sin(j * 0.15) * 2, g - j, th + (j < 4 ? 2 : 0), 1, stem); ell(cx, g - big * 0.95, big * 0.6, big * 0.3, leaf); for (let s = 0; s < 7; s++) for (let j = 0; j < big * (0.3 + hash(seed, s, 224) * 0.4); j++) R(cx + (s - 3) * big * 0.17 + Math.sin(j * 0.4 + s) * 1.2, g - big * 0.85 + j, 1, 1, j % 4 ? leaf : bloom); }
  else if (style === 6) { R(cx - th, g - big * 0.7, th * 2, big * 0.7, shade(leaf, 1.4)); for (let j = 0; j < big * 0.35; j++) { const half = big * 0.7 * Math.sqrt(1 - (1 - j / (big * 0.35)) ** 2); R(cx - half, g - big * 1.05 + j, half * 2 + 1, 1, j < 2 ? bloom : leaf); } for (let i = -big * 0.6; i < big * 0.6; i += 2) R(cx + i, g - big * 0.7, 1, 2, glows ? bloom : stem); }
  else if (style === 7) for (let s = 0; s < 6 + size * 5; s++) { const x = cx + (hash(seed, s, 225) - 0.5) * big * 1.2, h = big * (0.5 + hash(s, seed, 226) * 0.7); for (let j = 0; j < h; j++) R(x + j * (hash(seed, s, 227) - 0.5) * 0.4, g - j, 1, 1, j > h - 3 ? bloom : leaf); }
  else for (let s = 0; s < 8; s++) for (let k = 0; k < big * 0.6; k++) { const a = s * 0.785; R(cx + Math.cos(a) * k, g - big * 0.12 + Math.sin(a) * k * 0.4, 2, 1, k > big * 0.45 ? bloom : leaf); }
  out = { image: finish(image, 0, seed), name: `${coin(seed + 9)} ${KINDS[style]}`, w: W, h: H };
  made.set(key, out);
  return out;
}

/** Put a small canvas down with its foot at (x, y). */
export function stamp(ctx, image, x, y, flip = false) {
  const w = image.width * D, h = image.height * D;
  ctx.imageSmoothingEnabled = false;
  if (flip) { ctx.save(); ctx.translate(Math.round(x), 0); ctx.scale(-1, 1); ctx.drawImage(image, -w / 2, Math.round(y - h + 8), w, h); ctx.restore(); }
  else ctx.drawImage(image, Math.round(x - w / 2), Math.round(y - h + 8), w, h);
}

// ---- street furniture, drawn straight on in dots from the foot (x, y) ----
export const dots = (ctx, x, y) => (dx, dy, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x / D + dx) * D, Math.round(y / D + dy) * D, Math.max(1, Math.round(w)) * D, Math.max(1, Math.round(h)) * D); };

export const PROP = {
  stall(ctx, x, y, t, glow, n) {
    const R = dots(ctx, x, y), a = str(glow), b = str(hsl(n * 67, 0.7, 0.6));
    R(-13, -2, 26, 4, 'rgba(0,0,0,0.3)'); R(-12, -8, 24, 7, '#2a2c3c'); R(-12, -9, 24, 1, '#5a6080');
    for (let i = 0; i < 6; i++) R(-11 + i * 4, -12 + (i + n) % 2, 3, 3, str(hsl(n * 40 + i * 55, 0.75, 0.62)));
    R(-12, -24, 1, 16, '#8088a8'); R(11, -24, 1, 16, '#8088a8');
    for (let i = 0; i < 13; i++) { R(-13 + i * 2, -27, 2, 3, i % 2 ? a : b); R(-13 + i * 2, -24, 2, 1 + (i % 2), i % 2 ? a : b); }
    R(-2, -31 + Math.round(Math.sin(t * 0.05 + n)), 4, 3, a); // a sign that floats
  },
  crates(ctx, x, y, t, glow, n) {
    const R = dots(ctx, x, y);
    for (let i = 0; i < 2 + n % 3; i++) { const cx = -8 + i * 7, cy = -(i % 2) * 6; R(cx, cy - 6, 6, 6, '#4a4458'); R(cx, cy - 6, 6, 1, '#7a7490'); R(cx + 5, cy - 6, 1, 6, '#2c2838'); R(cx + 2, cy - 4, 2, 2, str(glow)); }
  },
  lamp(ctx, x, y, t, glow) {
    const R = dots(ctx, x, y);
    R(0, -22, 1, 22, '#6a7090'); R(-2, -25 + Math.round(Math.sin(t * 0.04 + x)), 5, 3, str(glow)); R(-1, -24 + Math.round(Math.sin(t * 0.04 + x)), 3, 1, '#ffffff');
    ctx.fillStyle = str(glow, 0.1); ctx.fillRect(Math.round(x - 44), Math.round(y - 20), 88, 40);
  },
  tank(ctx, x, y, t, glow, n) {
    const R = dots(ctx, x, y), level = 6 + Math.round((Math.sin(t * 0.01 + n) + 1) * 7);
    R(-8, -2, 16, 4, 'rgba(0,0,0,0.3)'); R(-7, -26, 14, 26, '#343a52'); R(-7, -26, 4, 26, '#565e80'); R(4, -26, 3, 26, '#20243a'); R(-7, -28, 14, 2, '#7a84a8');
    R(-2, -22, 4, 20, '#0c0e18'); R(-2, -2 - level, 4, level, str(glow));
    for (let i = 0; i < 12; i++) R(8 + i, -4, 1, 2, (i + Math.floor(t / 4)) % 6 ? '#454c68' : str(glow)); // a pipe, with something going along it
  },
  board(ctx, x, y, t, glow) {
    const R = dots(ctx, x, y);
    R(-12, -2, 24, 3, 'rgba(0,0,0,0.3)'); R(-10, -6, 2, 6, '#6a7090'); R(8, -6, 2, 6, '#6a7090'); R(-12, -24, 24, 18, '#181a2a'); R(-12, -25, 24, 1, str(glow)); R(-12, -7, 24, 1, str(glow));
    for (let j = 0; j < 4; j++) R(-9, -21 + j * 4, 8 + (j * 5 + Math.floor(t / 40)) % 9, 2, j === Math.floor(t / 30) % 4 ? '#ffffff' : str(glow, 0.8));
  },
  banner(ctx, x, y, t, glow) {
    const R = dots(ctx, x, y);
    R(0, -34, 1, 34, '#8088a8');
    for (let j = 0; j < 16; j++) R(1 + Math.round(Math.sin(t * 0.08 + j * 0.4) * 1.2), -33 + j, 7 - (j > 12 ? j - 12 : 0), 1, j % 5 === 2 ? '#ffffff' : str(glow));
  },
  pad(ctx, x, y, t, glow) {
    const R = dots(ctx, x, y);
    for (let j = -11; j <= 11; j++) { const half = Math.round(34 * Math.sqrt(1 - (j / 11) ** 2)); R(-half, j - 2, half * 2, 1, Math.abs(j) > 9 || half < 12 ? '#565e80' : '#2a2e44'); }
    for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; R(Math.cos(a) * 30, Math.sin(a) * 9 - 2, 2, 1, (k + Math.floor(t / 8)) % 4 ? str(glow, 0.5) : '#ffffff'); }
  },
  /** A ship of theirs: `n` picks the hull, `up` is how far off the ground it is. */
  ship(ctx, x, y, t, glow, n, up = 0) {
    const R = dots(ctx, x, y - up * D), S = dots(ctx, x, y), hull = n % 4, a = str(glow);
    S(-16 + up * 0.1, -1, 32 - up * 0.2, 3, 'rgba(0,0,0,0.35)');
    if (hull === 0) { for (let j = 0; j < 9; j++) { const half = 20 * Math.sqrt(1 - ((j - 4) / 5) ** 2); R(-half, -8 - j, half * 2, 1, j < 4 ? '#3c4260' : '#aab2d0'); } R(-6, -22, 12, 6, '#d8e0f8'); R(-4, -21, 8, 3, a); for (let i = -3; i < 4; i++) R(i * 5, -9, 2, 1, (i + Math.floor(t / 6)) % 3 ? a : '#fff'); }
    else if (hull === 1) { for (let j = 0; j < 30; j++) { const half = Math.min(j * 0.5 + 1, 7, (30 - j) * 1.2 + 2); R(-half, -36 + j, half * 2, 1, '#c8cce0'); R(-half, -36 + j, half * 0.6, 1, '#f0f4ff'); } R(-11, -14, 4, 10, '#6a7090'); R(7, -14, 4, 10, '#6a7090'); R(-2, -28, 4, 5, a); }
    else if (hull === 2) { for (let j = 0; j < 14; j++) { R(-22 + j, -8 - j, 44 - j * 2, 1, j % 4 ? '#22263a' : a); } R(-3, -26, 6, 6, a); R(-1, -24, 2, 2, '#fff'); }
    else { for (const s of [-1, 1]) { for (let j = 0; j < 12; j++) R(s * 10 - 4, -10 - j, 8, 1, '#b0a890'); R(s * 10 - 2, -24, 4, 3, a); } R(-10, -16, 20, 4, '#807860'); R(-3, -20, 6, 8, '#e8e0c8'); }
    if (up > 0) for (let j = 0; j < Math.min(14, up); j++) R(-3 + (j % 2), -6 + j, 6 - (j % 2) * 2, 1, j < 3 ? '#fff' : str(glow, 1 - j / 14));
  },
  fire(ctx, x, y, t) {
    const R = dots(ctx, x, y);
    R(-9, -3, 18, 5, '#1a1418'); for (let i = 0; i < 5; i++) R(-8 + i * 4, -5 - (i % 2) * 2, 3, 4, '#2c2428');
    for (let i = 0; i < 9; i++) { const life = (t * 0.6 + i * 7) % 16; R(-6 + (i * 5) % 12 + Math.sin(life + i), -5 - life, 2, 2, life < 5 ? '#ffe890' : life < 10 ? '#ff8a30' : 'rgba(80,70,80,0.7)'); }
  },
  relic(ctx, x, y, t, glow) {
    const R = dots(ctx, x, y), up = Math.round(Math.sin(t * 0.05 + x) * 2);
    R(-4, -1, 8, 2, 'rgba(0,0,0,0.3)'); R(-2, -10 + up, 4, 6, str(glow)); R(-1, -12 + up, 2, 10, str(glow)); R(-1, -9 + up, 2, 3, '#ffffff');
  },
  ore(ctx, x, y, t, glow, n) {
    const R = dots(ctx, x, y), a = str(hsl(n * 83, 0.7, 0.6));
    R(-9, -2, 18, 4, 'rgba(0,0,0,0.3)'); R(-8, -7, 16, 7, '#5a5660'); R(-6, -10, 10, 3, '#74707c'); R(-8, -7, 5, 7, '#84808c');
    for (let i = 0; i < 5; i++) R(-6 + i * 3, -9 + (i * 3) % 6, 2, 2, (i + Math.floor(t / 20)) % 5 ? a : '#fff');
  },
  shuttle(ctx, x, y) {
    const R = dots(ctx, x, y);
    R(-12, -1, 24, 3, 'rgba(0,0,0,0.35)'); for (let j = 0; j < 22; j++) { const half = Math.min(j * 0.6 + 2, 8); R(-half, -30 + j, half * 2, 1, '#e8e8f0'); R(-half, -30 + j, half * 0.6, 1, '#ffffff'); }
    R(-3, -24, 6, 5, '#3a78c8'); R(-12, -10, 4, 9, '#c85040'); R(8, -10, 4, 9, '#c85040'); R(-8, -8, 16, 1, '#e8883c');
  },
};
