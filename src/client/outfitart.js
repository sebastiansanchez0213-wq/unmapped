// The astronaut: the game's own walking pictures, kept at high resolution, with the suit tinted and a little
// something added per outfit. Every astronaut anywhere is this picture: walking, sitting or weightless.

import { OUTFITS } from '../sim/crew.js';
import { drawCrab } from './crabart.js';

const KEEP = 240; // the size each picture is kept at: four times the 60 px you are drawn at
const GRID = 40; // accessories are placed on the 40 px grid Player.java drew these on
// the game's file names: "walkup" is you coming toward the camera, "walkdown" going away
const FILE = { down: 'walkup', up: 'walkdown', left: 'walkleft', right: 'walkright' };
const sources = {};
const cache = new Map();

export function loadOutfitArt(loadImage) {
  return Promise.all(Object.entries(FILE).map(async ([face, file]) => {
    sources[face] = await Promise.all([1, 2].map(n => loadImage(`assets/${file}${n}.png`)));
  }));
}

const rgbOf = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

/** One facing of one outfit. */
function sprite(outfit, face, frame) {
  const key = `${outfit} ${face} ${frame}`;
  let c = cache.get(key);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = c.height = KEEP;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(sources[face][frame], 0, 0, KEEP, KEEP);
  const o = OUTFITS[outfit], suit = o.suit && rgbOf(o.suit);
  const data = ctx.getImageData(0, 0, KEEP, KEEP), px = data.data;
  let top = KEEP;
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 40) { px[i + 3] = 0; continue; } // (one picture has a faint white haze round it)
    if (px[i + 3] > 100) top = Math.min(top, Math.floor(i / 4 / KEEP));
    if (!suit) continue;
    const light = (px[i] + px[i + 1] + px[i + 2]) / 3;
    const spread = Math.max(px[i], px[i + 1], px[i + 2]) - Math.min(px[i], px[i + 1], px[i + 2]);
    if (light < 90 || spread > 60) continue; // the visor, the outline and coloured fittings keep their colours
    for (let k = 0; k < 3; k++) px[i + k] = Math.min(255, suit[k] * light / 205);
  }
  ctx.putImageData(data, 0, 0);
  c.top = top * GRID / KEEP; // the top of the helmet, so accessories sit on it
  cache.set(key, c);
  return c;
}

/** How far above the centre of a 60-pixel crew member the top of the helmet is, so worn things sit on it. */
export const headTop = (outfit, face) => Math.round(sprite(OUTFITS[outfit] ? outfit : 0, face, 0).top * 60 / GRID) - 30;

/** An outfit centred on (x, y), `size` pixels square, facing 'down' (toward you), 'up', 'left' or 'right'. */
/** `float`, when you are weightless: { mode: 'drift', 'glide' or 'hold', t: a clock in ticks }. */
export function drawCrewMember(ctx, outfit, x, y, size, face = 'down', seated = false, frame = 0, float = null) {
  if (outfit === 'crab') return drawCrab(ctx, x, y, size, face, frame, float && !seated ? float : null);
  const index = OUTFITS[outfit] ? outfit : 0, o = OUTFITS[index];
  const weightless = float && !seated;
  // adrift or gliding, your legs paddle slowly; holding on, they are still
  const image = sprite(index, face, weightless ? (float.mode === 'hold' ? 0 : Math.floor(float.t / (float.mode === 'glide' ? 14 : 34)) % 2) : frame % 2);
  const top = image.top, px = size / GRID, suit = o.suit || '#d4d6e0';
  const side = face === 'left' || face === 'right', ahead = face === 'right' ? 1 : -1;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (weightless) { // the same picture, leaning into a glide or turning gently as you drift
    const lean = float.mode === 'glide' ? (side ? ahead * 24 : 0) + Math.sin(float.t * 0.09) * 3 : float.mode === 'drift' ? Math.sin(float.t * 0.028) * 11 : 0;
    ctx.rotate(Math.round(lean) * Math.PI / 180);
  }
  ctx.translate(-Math.round(size / 2), -Math.round(size / 2));
  const rect = (col, row, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(col * px, row * px, w * px, h * px);
  };
  if (o.extra === 'cape') { // behind you, flaring out toward the hem
    for (let k = 0; k < 14; k++) {
      const wide = 10 + Math.round(k * 0.6);
      rect(face === 'right' ? 18 - wide / 2 - k * 0.4 : face === 'left' ? 22 - wide / 2 + k * 0.4 : 20 - wide / 2, top + 16 + k, wide, 1, o.trim);
    }
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, 0, 0, size, size);

  switch (o.extra) {
    case 'antenna':
      rect(19, top - 5, 2, 6, '#14101c');
      rect(17, top - 8, 6, 4, o.trim);
      break;
    case 'ears':
      rect(11, top - 4, 5, 7, suit);
      rect(24, top - 4, 5, 7, suit);
      break;
    case 'bow':
      rect(11, top - 2, 6, 5, o.trim);
      rect(20, top - 2, 6, 5, o.trim);
      rect(16, top - 1, 5, 3, o.trim);
      break;
    case 'crown':
      rect(13, top - 2, 14, 3, o.trim);
      for (const col of [13, 19, 25]) rect(col, top - 6, 2, 5, o.trim);
      break;
    case 'horns':
      for (const [col, tip] of [[12, 11], [25, 27]]) { rect(col, top - 3, 3, 5, o.trim); rect(tip, top - 6, 2, 4, o.trim); }
      break;
    case 'halo':
      rect(14, top - 6, 12, 2, o.trim);
      rect(12, top - 5, 2, 2, o.trim);
      rect(26, top - 5, 2, 2, o.trim);
      break;
    case 'scarf':
      rect(14, top + 12, 12, 3, o.trim);
      rect(side ? 20 - ahead * 10 - 3 : 23, top + (side ? 12 : 14), side ? 7 : 3, side ? 3 : 7, o.trim);
      break;
    case 'headphones':
      rect(13, top - 2, 14, 2, o.trim);
      for (const col of side ? [18] : [9, 27]) rect(col, top + 3, 4, 8, o.trim);
      break;
    case 'cap':
      rect(13, top - 2, 14, 5, o.trim);
      if (face !== 'up') rect(side ? (ahead > 0 ? 26 : 8) : 11, top + 2, side ? 6 : 18, 2, o.trim);
      break;
    case 'flower':
      rect(24, top - 4, 2, 8, o.trim);
      rect(21, top - 1, 8, 2, o.trim);
      rect(24, top - 1, 2, 2, '#ffd65a');
      break;
    case 'mohawk':
      for (let k = 0; k < (side ? 5 : 1); k++) rect(side ? 14 + k * 3 : 18, top - (side ? 4 : 6), side ? 2 : 4, side ? 5 : 7, o.trim);
      break;
    case 'goggles':
      rect(12, top + 1, 16, 2, o.trim);
      if (face !== 'up') for (const col of side ? [20 + ahead * 4 - 2] : [14, 22]) { rect(col, top - 1, 5, 5, o.trim); rect(col + 1, top, 3, 2, '#9cf0ff'); }
      break;
  }
  ctx.restore();
}
