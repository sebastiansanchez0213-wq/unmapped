// One look for the buttons on the canvas: a chunky pixel slab with notched corners, a lit top, a shaded lip and a
// shadow. It rises when pointed at. Square pixels only.

import { drawText, textWidth } from './pixeltext.js';

const TONES = { // face, lit, lip, ink
  gold: ['#f2b53a', '#ffe08a', '#a86a1c', '#3a1f06'],
  teal: ['#2f9fb4', '#7fe3ea', '#1b5c78', '#ffffff'],
  blue: ['#4457b8', '#8fa2f0', '#27306e', '#ffffff'],
  green: ['#4f9a56', '#9fe09a', '#2c5c36', '#ffffff'],
  red: ['#b83a52', '#f08a98', '#6e1f34', '#ffffff'],
  grey: ['#5a5870', '#8a88a0', '#363448', '#b9b7cc'],
};

/** A rectangle with its four corners stepped off. */
function slab(ctx, x, y, w, h, colour) {
  ctx.fillStyle = colour;
  ctx.fillRect(x + 6, y, w - 12, h);
  ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
  ctx.fillRect(x, y + 6, w, h - 12);
}

export function pixelButton(ctx, [x, y, w, h], text, { tone = 'blue', over = false, scale = 2 } = {}) {
  const [face, lit, lip, ink] = TONES[tone], up = over ? 3 : 0, small = h < 32;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(x + 6, y + h - 2, w - 8, 6);
  const top = y - up;
  if (small) { // too low for steps: a plain bevel
    ctx.fillStyle = '#120e22'; ctx.fillRect(x, top, w, h);
    ctx.fillStyle = face; ctx.fillRect(x + 2, top + 2, w - 4, h - 4);
    ctx.fillStyle = lit; ctx.fillRect(x + 2, top + 2, w - 4, 2);
    ctx.fillStyle = lip; ctx.fillRect(x + 2, top + h - 5, w - 4, 3);
  } else {
    slab(ctx, x - 3, top - 3, w + 6, h + 6, over ? '#fff3c4' : '#120e22');
    slab(ctx, x, top, w, h, lip);
    slab(ctx, x, top, w, h - 7, face);
    ctx.fillStyle = lit;
    ctx.fillRect(x + 8, top + 4, w - 16, 3);
    ctx.fillRect(x + 5, top + 7, 3, 3);
    ctx.fillStyle = '#fff';
    ctx.fillRect(x + 10, top + 4, 6, 3);
  }
  while (scale > 1 && textWidth(text, scale) > w - 10) scale--;
  const tx = Math.round(x + (w - textWidth(text, scale)) / 2), ty = Math.round(top + (h - 7 * scale) / 2) - (small ? 0 : 2);
  if (ink === '#ffffff') drawText(ctx, text, tx + scale, ty + scale, scale, lip);
  drawText(ctx, text, tx, ty, scale, ink);
}