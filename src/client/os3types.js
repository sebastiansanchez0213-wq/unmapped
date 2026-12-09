// Every alien wears the colour of its type. The drawings keep their light and shade; only the colour changes.

import { SPECIES } from '../sim/os3/data.js';

// dark, middle, light
export const RAMPS = {
  water: [[14, 30, 76], [52, 114, 204], [180, 228, 255]],
  fire: [[80, 16, 10], [224, 84, 28], [255, 214, 120]],
  grass: [[16, 48, 22], [70, 142, 56], [198, 234, 130]],
  rock: [[40, 34, 30], [126, 112, 98], [212, 200, 184]],
  bone: [[90, 70, 52], [208, 190, 158], [252, 244, 224]],
  ghost: [[20, 8, 36], [80, 44, 120], [172, 132, 218]],
};

const lum = (r, g, b) => r * 0.3 + g * 0.59 + b * 0.11;
// yellow eyes and bloodshot ones stay as they are; these are every colour in Wispbone's one eye
const BLOODSHOT = new Set([[222, 216, 194], [169, 164, 147], [168, 164, 147], [158, 34, 30], [176, 68, 58], [18, 4, 6], [255, 255, 255]].map(([r, g, b]) => r * 65536 + g * 256 + b));
const isEye = (r, g, b) => (r > 235 && g > 200 && b > 105 && b < 185) || (r > 170 && g < 60 && b < 60) || (r === 12 && g === 6 && b === 4) || BLOODSHOT.has(r * 65536 + g * 256 + b);

/** The same picture, recoloured for a type. */
export function recolour(image, type) {
  const ramp = RAMPS[type];
  if (!ramp) return image;
  const out = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height }), c = out.getContext('2d');
  c.drawImage(image, 0, 0);
  const data = c.getImageData(0, 0, out.width, out.height), d = data.data;
  let low = 255, high = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] && !isEye(d[i], d[i + 1], d[i + 2])) {
    const l = lum(d[i], d[i + 1], d[i + 2]);
    low = Math.min(low, l); high = Math.max(high, l);
  }
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] && !isEye(d[i], d[i + 1], d[i + 2])) {
    const t = 0.1 + 0.82 * (lum(d[i], d[i + 1], d[i + 2]) - low) / Math.max(1, high - low);
    const [a, b, k] = t < 0.5 ? [ramp[0], ramp[1], t * 2] : [ramp[1], ramp[2], t * 2 - 1];
    for (let n = 0; n < 3; n++) d[i + n] = a[n] + (b[n] - a[n]) * k;
  }
  c.putImageData(data, 0, 0);
  return out;
}

export const typeOfArt = art => SPECIES[art]?.type;
