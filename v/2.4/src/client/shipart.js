// Pictures for the ship deck, each painted once (ShipArt.java): metal, light, flame and the dark round the edges.

import { JavaRandom } from '../sim/rng.js';
import { G } from './g.js';

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

const cache = new Map();
function once(key, make) {
  let image = cache.get(key);
  if (!image) cache.set(key, image = make());
  return image;
}

/** A soft round patch of colour, fading to nothing at the edge. */
export function glow(size, r, g, b, alpha) {
  return once(`glow ${size},${r},${g},${b},${alpha}`, () => {
    const c = canvas(size, size), ctx = c.getContext('2d');
    const data = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const d = Math.hypot(x - size / 2, y - size / 2) / (size / 2);
        const a = d >= 1 ? 0 : alpha * (1 - d) * (1 - d * d * 0.3);
        data.data.set([r, g, b, a], (y * size + x) * 4);
      }
    }
    ctx.putImageData(data, 0, 0);
    return c;
  });
}

/** One 160 px plate of the hull: bevelled edges, rivets, a few scratches. */
export function hull() {
  return once('hull', () => {
    const c = canvas(160, 160), g = new G(c.getContext('2d')), r = new JavaRandom(11);
    g.color(169, 169, 169); g.fill(0, 0, 160, 160);
    for (let i = 0; i < 240; i++) {
      const v = r.nextInt(18) - 9;
      g.color(162 + v, 162 + v, 162 + v);
      const x = r.nextInt(156), y = r.nextInt(156);
      g.fill(x, y, 4 + r.nextInt(14), 2);
    }
    g.color(201, 201, 201); g.fill(0, 0, 160, 3); g.fill(0, 0, 3, 160);
    g.color(142, 142, 142); g.fill(0, 156, 160, 4); g.fill(156, 0, 4, 160);
    for (const x of [10, 144]) {
      for (const y of [10, 144]) {
        g.color(64, 64, 64); g.oval(x, y + 1, 7, 7);
        g.color(225, 225, 225); g.oval(x - 1, y, 6, 6);
      }
    }
    return c;
  });
}

/** A whole room floor: bright bevelled plates with a tread pattern. */
export function floor(w, h) {
  return once(`floor ${w}x${h}`, () => {
    const c = canvas(w, h), g = new G(c.getContext('2d')), r = new JavaRandom(5), t = 67;
    for (let y = 0; y < h; y += t) {
      for (let x = 0; x < w; x += t) {
        const v = r.nextInt(14) - 7 + (Math.floor((x + y) / t) % 2 === 0 ? 6 : -4);
        g.color(218 + v, 218 + v, 216 + v); g.fill(x, y, t, t);
        g.color(235, 235, 235); g.fill(x, y, t, 2); g.fill(x, y, 2, t);
        g.color(173, 173, 173); g.fill(x, y + t - 2, t, 2); g.fill(x + t - 2, y, 2, t);
        g.color(189, 189, 189);
        for (let k = 0; k < 3; k++) g.line(x + 14 + k * 16, y + 24, x + 22 + k * 16, y + 16);
        for (let k = 0; k < 3; k++) g.line(x + 14 + k * 16, y + 44, x + 22 + k * 16, y + 52);
      }
    }
    return c;
  });
}

/** Frame f of a flame, in one of three sizes (0 small .. 2 big). Its base sits near the bottom middle. */
export function flame(size, f) {
  const k = f & 7;
  return once(`flame ${size} ${k}`, () => {
    const w = 14, h = 20, px = 3 + size * 2;
    const c = canvas(w * px, h * px), g = new G(c.getContext('2d'));
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const up = (h - 1 - y) / (h - 1); // 0 at the base, 1 at the tip
        const phase = k * Math.PI / 4;
        const sway = Math.sin(up * 5 - phase) * 1.8 * up;
        const lick = Math.sin(x * 1.7 + y * 0.9 + phase * 2) * 0.12 + Math.sin(x * 0.6 - y * 1.9 + phase * 3) * 0.1;
        const half = (w / 2 - 0.5) * (up < 0.2 ? 0.7 + up * 1.5 : 1 - (up - 0.2) * 1.2);
        const heat = 1 - Math.abs(x - (w - 1) / 2 - sway) / Math.max(0.5, half) - up * 0.35 + lick;
        if (heat <= 0.02 || half <= 0) continue;
        if (heat > 0.62) g.color(255, 250, 205, 245);
        else if (heat > 0.42) g.color(255, 205, 70, 238);
        else if (heat > 0.22) g.color(250, 128, 28, 220);
        else g.color(200, 52, 18, 165);
        g.fill(x * px, y * px, px, px);
      }
    }
    return c;
  });
}

/** Darkness gathering at the edges of the screen. */
export function vignette(w, h) {
  return once(`vignette ${w}x${h}`, () => {
    const c = canvas(w, h), g = new G(c.getContext('2d'));
    for (let y = 0; y < h; y += 8) {
      for (let x = 0; x < w; x += 8) {
        const d = Math.hypot((x + 4 - w / 2) / (w / 2), (y + 4 - h / 2) / (h / 2));
        const a = Math.trunc(Math.max(0, Math.min(150, (d - 0.62) * 190)));
        if (a > 0) {
          g.color(8, 8, 8, a * 2 / 3);
          g.fill(x, y, 8, 8);
        }
      }
    }
    return c;
  });
}
