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

const ICONS = { // 7 by 7 little pictures, drawn in the ink colour
  play: ['#......', '###....', '#####..', '#######', '#####..', '###....', '#......'],
  gear: ['..#.#..', '.#####.', '##...##', '#.....#', '##...##', '.#####.', '..#.#..'],
  book: ['.#####.', '##...##', '#.###.#', '#.....#', '#.###.#', '#.....#', '#######'],
  star: ['...#...', '...#...', '#######', '.#####.', '..###..', '.##.##.', '##...##'],
};

/** A colour moved toward white (k above 0) or black (below 0). */
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16), to = k > 0 ? 255 : 0, m = Math.abs(k);
  const mix = v => Math.round(v + (to - v) * m);
  return `rgb(${mix(n >> 16)},${mix((n >> 8) & 255)},${mix(n & 255)})`;
}

export function pixelButton(ctx, [x, y, w, h], text, { tone = 'blue', over = false, scale = 2, icon = null } = {}) {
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
    const fh = h - 7;
    // the face in bands: lighter above, darker below, a hard line between
    ctx.fillStyle = shade(face, 0.14); ctx.fillRect(x + 6, top + 3, w - 12, Math.floor(fh / 2) - 3);
    ctx.fillStyle = shade(face, -0.12); ctx.fillRect(x + 6, top + Math.floor(fh / 2) + 2, w - 12, Math.floor(fh / 2) - 5);
    ctx.fillStyle = shade(face, -0.3); ctx.fillRect(x + 6, top + Math.floor(fh / 2), w - 12, 2);
    // scan lines
    ctx.fillStyle = 'rgba(0,0,0,0.07)';
    for (let r = top + 6; r < top + fh - 3; r += 4) ctx.fillRect(x + 6, r, w - 12, 1);
    // a stepped shine across the right
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    for (let r = 0; r < fh - 10; r += 2) ctx.fillRect(x + w - 56 + Math.floor((fh - 10 - r) / 2), top + 5 + r, 7, 2);
    // the groove round the label
    ctx.fillStyle = shade(face, -0.42); ctx.fillRect(x + 11, top + 8, w - 22, 2); ctx.fillRect(x + 11, top + fh - 9, w - 22, 2);
    ctx.fillStyle = shade(face, 0.4); ctx.fillRect(x + 11, top + 10, w - 22, 1); ctx.fillRect(x + 11, top + fh - 7, w - 22, 1);
    // the lit top edge and four rivets
    ctx.fillStyle = lit; ctx.fillRect(x + 8, top + 3, w - 16, 3); ctx.fillRect(x + 5, top + 6, 3, 3);
    ctx.fillStyle = '#fff'; ctx.fillRect(x + 10, top + 3, 6, 3);
    for (const [rx, ry] of [[x + 8, top + 12], [x + w - 13, top + 12], [x + 8, top + fh - 14], [x + w - 13, top + fh - 14]]) {
      ctx.fillStyle = shade(face, -0.5); ctx.fillRect(rx + 1, ry + 1, 4, 4);
      ctx.fillStyle = lit; ctx.fillRect(rx, ry, 3, 3);
    }
    ctx.fillStyle = shade(lip, -0.3); ctx.fillRect(x + 6, top + h - 3, w - 12, 2); // the lip's underside
  }
  const pic = !small && icon ? ICONS[icon] : null, room = pic ? 34 : 0;
  while (scale > 1 && textWidth(text, scale) > w - 28 - room) scale--;
  const tw = textWidth(text, scale), start = Math.round(x + (w - tw - room) / 2) + room;
  const ty = Math.round(top + (h - 7 * scale) / 2) - (small ? 0 : 2);
  if (pic) {
    const px = Math.max(2, Math.floor(scale * 0.9)), ix = start - room + 2, iy = Math.round(top + (h - 7 - 7 * px) / 2) - 1;
    pic.forEach((row, r) => [...row].forEach((c, k) => {
      if (c !== '#') return;
      if (ink === '#ffffff') { ctx.fillStyle = lip; ctx.fillRect(ix + k * px + 1, iy + r * px + 1, px, px); }
      ctx.fillStyle = ink; ctx.fillRect(ix + k * px, iy + r * px, px, px);
    }));
  }
  if (ink === '#ffffff') drawText(ctx, text, start + scale, ty + scale, scale, lip);
  drawText(ctx, text, start, ty, scale, ink);
}
