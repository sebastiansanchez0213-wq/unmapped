// COLOUR ANYTHING (web only): on Doodlum your paint shows on whatever stands where you brushed, not only on the
// ground. Things that stay put are washed where the paint lies; animals that move keep the colour they were given.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as D from '../sim/doodlum.js';

let mask = null, strokes = null;
const dyes = new Map(), made = new WeakMap(); // creature -> colour; picture -> colour -> tinted copy

const blank = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

/** Start of a frame: the strokes in view, as paintLayer left them. */
export function beginWash(canvas, x, y, w, h) {
  mask ??= blank(W, H);
  mask.getContext('2d').clearRect(0, 0, W, H);
  strokes = [canvas, x, y, w, h];
}

function tinted(image, colour) {
  let by = made.get(image);
  if (!by) made.set(image, by = new Map());
  let copy = by.get(colour);
  if (!copy) {
    copy = blank(image.width, image.height);
    const c = copy.getContext('2d');
    c.drawImage(image, 0, 0);
    c.globalCompositeOperation = 'source-atop';
    c.globalAlpha = 0.72;
    c.fillStyle = `rgb(${colour.join(',')})`;
    c.fillRect(0, 0, image.width, image.height);
    by.set(colour, copy);
  }
  return copy;
}

/** The colour brushed onto something this big, standing here, if any. */
function brushed(ws, x, y, w, h) {
  const cells = D.paintOf(ws);
  for (const fy of [0.55, 0.8, 0.3]) {
    for (const fx of [0.5, 0.3, 0.7]) {
      const i = Math.floor((x + w * fx) / D.PC), j = Math.floor((y + h * fy) / D.PC);
      const v = i >= 0 && j >= 0 && i < D.PW && j < D.PH ? cells[j * D.PW + i] : 0;
      if (v) return v & 127;
    }
  }
  return 0;
}

/** Draws one thing at screen (x, y). With a `key` it is a creature, and remembers its colour. */
export function thing(g, ws, image, x, y, camX, camY, palette, key) {
  if (key !== undefined) {
    const v = brushed(ws, x + camX, y + camY, image.width, image.height);
    if (v) dyes.set(key, v);
    const colour = dyes.get(key);
    g.ctx.drawImage(colour ? tinted(image, palette[colour - 1]) : image, x, y);
    return;
  }
  g.ctx.drawImage(image, x, y);
  mask?.getContext('2d').drawImage(image, x, y);
}

/** End of the frame: the paint again, only where it falls on something standing. */
export function endWash(g) {
  if (!mask || !strokes) return;
  const m = mask.getContext('2d'), [canvas, x, y, w, h] = strokes;
  m.save();
  m.globalCompositeOperation = 'source-in';
  m.imageSmoothingEnabled = false;
  m.drawImage(canvas, x, y, w, h);
  m.restore();
  g.ctx.save();
  g.ctx.globalAlpha = 0.8;
  g.ctx.drawImage(mask, 0, 0);
  g.ctx.restore();
  strokes = null;
}