// The creatures' pictures, as they stand (x, y: under their feet on the screen): the new ones and the Stilton from
// assets/art/pals, the others the same as their own worlds draw.

import { frame } from './gameart.js';
import { drawHelper } from './helperart.js';

const mite = new Map();
/** One of the meat mite's four steps (assets/flesh), once it has loaded. */
function miteStep(clock) {
  const n = 1 + Math.floor(clock / 6) % 4;
  if (!mite.has(n)) { const image = new Image(); image.src = `assets/flesh/meatmite${n}.png`; mite.set(n, image); }
  const image = mite.get(n);
  return image.complete && image.naturalWidth ? image : null;
}

// `most`: [wild, trailing] biggest size across, instead of a scale; `own`: draws itself.
// `near`: how big when wild; `tail`: how big trailing you; `left`: the picture looks left; `up`: how far off the ground
const PIC = {
  stride: { get: () => frame('pals/stilton', 1), near: 1, tail: 0.5 },
  swim: { get: (clock, left) => frame('osseon/ray', 24, left ? 12 : 0), near: 0.8, tail: 0.4, turned: true, up: 24 },
  glow: { get: (clock, left, wary) => frame(`vigil/vesper_${wary ? 'wary' : 'calm'}_0`, 40, Math.floor(clock / 8) % 40), near: 1, tail: 0.5, up: 16 },
  float: { get: clock => frame('vigil/floater_0', 6, 4 + Math.floor(clock / 14) % 2), near: 1, tail: 0.45, up: 22 },
  dig: { get: () => frame('pals/worm', 1), near: 2, tail: 1, left: true },
  smash: { get: () => frame('pals/bellback', 1), near: 2, tail: 1 },
  reveal: { get: () => frame('pals/lamplooker', 1), near: 2, tail: 1 },
  pull: { get: () => frame('pals/hookneck', 1), near: 2, tail: 1, left: true },
  climb: { own: true, near: 1.8, tail: 1 },
  gnaw: { get: miteStep, crop: [376, 280, 500, 652], most: [108, 54] },
  unlock: { get: (clock, left) => frame(`wilds1/b0_${Math.floor(clock / 6) % 2}_${left ? 1 : 0}`, 1), most: [96, 44], turned: true },
};

/** One creature. `trailing` draws it small; `wary` the Vesper before it is calm. */
export function drawCreature(g, kind, x, y, clock, { goingLeft = false, trailing = false, wary = false, moving = trailing } = {}) {
  const p = PIC[kind];
  if (p.own) { // the Lusk, as it is drawn when it comes with you
    const c = g.ctx, s = trailing ? p.tail : p.near;
    c.save();
    c.translate(Math.round(x), Math.round(y));
    c.scale(s, s);
    drawHelper(c, 'lusk', 0, -27, goingLeft ? 'left' : 'right', moving, clock);
    c.restore();
    return;
  }
  const image = p.get(clock, goingLeft, wary);
  if (!image) return;
  const [fx, fy, fw, fh] = p.crop ?? [0, 0, image.width, image.height]; // (the part with the animal in it)
  const s = p.most ? p.most[trailing ? 1 : 0] / Math.max(fw, fh) : trailing ? p.tail : p.near;
  const w = Math.round(fw * s), h = Math.round(fh * s);
  const up = p.up ? p.up + Math.round(Math.sin(clock * 0.06) * 2) * 3 : (Math.floor(clock / 14) % 2) * 2;
  const c = g.ctx;
  c.save();
  c.translate(Math.round(x), Math.round(y - up * (trailing ? 0.5 : 1)));
  if (!p.turned && goingLeft !== !!p.left) c.scale(-1, 1);
  c.imageSmoothingEnabled = false;
  c.drawImage(image, fx, fy, fw, fh, -Math.round(w / 2), -h, w, h);
  c.restore();
}