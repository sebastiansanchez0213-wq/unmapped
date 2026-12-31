// The creatures' pictures, as they stand (x, y: under their feet on the screen): the new ones and the Stilton from
// assets/art/pals, the others the same as their own worlds draw.

import { frame } from './gameart.js';
import { sprite } from './planetdraw.js';
import { KINDS as SKIN, PAL as SKIN_PAL } from './dermaswarm.js';

const mite = new Map();
/** One of the meat mite's four steps (assets/flesh), once it has loaded. */
function miteStep(clock) {
  const n = 1 + Math.floor(clock / 6) % 4;
  if (!mite.has(n)) { const image = new Image(); image.src = `assets/flesh/mite${n}.png`; mite.set(n, image); }
  const image = mite.get(n);
  return image.complete && image.naturalWidth ? image : null;
}

// `most`: [wild, trailing] biggest size across, instead of a scale; `own`: draws itself.
// `near`: how big when wild; `tail`: how big trailing you; `left`: the picture looks left; `up`: how far off the ground
const PIC = {
  stride: { get: () => frame('pals/stilton', 1), near: 1, tail: 0.5 },
  swim: { get: (clock, left) => frame('osseon/ray', 24, left ? 12 : 0), near: 0.8, tail: 0.4, turned: true, up: 24 },
  glow: { get: (clock, left, wary) => frame(`vigil/vesper_${wary ? 'wary' : 'calm'}_0`, 40, Math.floor(clock / 8) % 40), near: 1, tail: 0.5, up: 16 },
  // Needlefin and Skitterleg, from Corona's own pictures; Tongue Slug and Hand Spider, from Derma's own letters
  float: { get: (clock, left) => frame('corona/species4', 10, 4 + Math.floor(clock / 14) % 2, { flip: left }), most: [96, 54], turned: true, up: 22 },
  smash: { letters: 'TONGUE SLUG', near: 7, tail: 3 },
  pull: { letters: 'HAND SPIDER', near: 7, tail: 3 },
  climb: { get: (clock, left) => frame('corona/species8', 10, Math.floor(clock / 8) % 2, { flip: left }), most: [96, 54], turned: true },
  gnaw: { get: miteStep, most: [80, 54] },
  unlock: { get: (clock, left) => frame(`wilds1/b0_${Math.floor(clock / 6) % 2}_${left ? 1 : 0}`, 1), most: [96, 44], turned: true },
};

/** One creature. `trailing` draws it small; `wary` the Vesper before it is calm. */
export function drawCreature(g, kind, x, y, clock, { goingLeft = false, trailing = false, wary = false, moving = trailing } = {}) {
  const p = PIC[kind];
  if (p.letters) {
    const k = SKIN.find(q => q.name === p.letters);
    sprite(g, k.art[moving ? Math.floor(clock / 8) % k.art.length : 0], SKIN_PAL, x, y, trailing ? p.tail : p.near, goingLeft);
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