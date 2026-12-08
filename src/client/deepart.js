// Little letter-art pictures, made once and kept, for the second round of Doodlum and Hollowhall (sim/deepkit.js).
// A picture is rows of letters; each letter is a colour in the palette; '.' is nothing. Square pixels only.

import { rgb } from './g.js';

export const PAL = {
  k: [38, 34, 48], w: [252, 250, 244], g: [170, 164, 176], G: [110, 104, 118], r: [224, 64, 60], y: [244, 200, 48], b: [60, 108, 224], o: [240, 138, 44],
  n: [76, 176, 80], v: [144, 80, 192], p: [240, 150, 170], e: [150, 100, 60], c: [120, 200, 230], s: [214, 190, 150], l: [220, 214, 200], m: [90, 60, 40],
  t: [60, 200, 190], d: [30, 20, 50], u: [200, 150, 255], f: [255, 236, 160], a: [255, 255, 255],
};

const cache = new Map();

/** A canvas for `rows`, each pixel `scale` square. `grey` washes the colours out to pencil. */
export function sprite(key, rows, scale = 4, pal = PAL, grey = false) {
  const id = `${key}|${scale}|${grey}`;
  let image = cache.get(id);
  if (image) return image;
  const h = rows.length, w = Math.max(...rows.map(r => r.length));
  image = document.createElement('canvas');
  image.width = w * scale;
  image.height = h * scale;
  const ctx = image.getContext('2d');
  rows.forEach((row, j) => {
    [...row].forEach((ch, i) => {
      let c = pal[ch];
      if (!c) return;
      if (grey) { const v = Math.round(c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15) * 0.8 + 40; c = [v, v, v + 6]; }
      ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
      ctx.fillRect(i * scale, j * scale, scale, scale);
    });
  });
  cache.set(id, image);
  return image;
}

/** Stands the picture with its feet on (x, y), screen coordinates. */
export function stand(g, image, x, y, flip = false) {
  const px = Math.round(x - image.width / 2), py = Math.round(y - image.height);
  if (!flip) { g.ctx.drawImage(image, px, py); return; }
  g.ctx.save();
  g.ctx.translate(px + image.width, py);
  g.ctx.scale(-1, 1);
  g.ctx.drawImage(image, 0, 0);
  g.ctx.restore();
}

export const shadow = (g, x, y, w = 30) => { g.color(0, 0, 0, 46); g.fill(Math.round(x - w / 2), Math.round(y - 3), w, 6); };

/** A name tag over somebody near. */
export function tag(g, text, x, y) {
  g.color(14, 10, 20, 210);
  const wide = text.length * 6 + 8;
  g.fill(Math.round(x - wide / 2), Math.round(y), wide, 12);
  g.text(text, Math.round(x - wide / 2 + 4), Math.round(y + 3), 1, rgb(250, 244, 220));
}

/** A pixel disc: filled squares, so no circles. */
export function disc(g, x, y, r, step = 3) {
  for (let j = -r; j <= r; j += step) for (let i = -r; i <= r; i += step) if (i * i + j * j <= r * r) g.fill(Math.round(x + i), Math.round(y + j), step, step);
}
