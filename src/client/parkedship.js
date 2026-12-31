// The parked ship from outside, in 4 px dots: a stubby cargo hauler in the rocket's own white, orange and blue, mended a
// few times. Its solid box is sim/primer.js's hullRect (190 by 110); fins and feet reach a little past it.

import { picture, quad, poly, rect, dot, line, tone, hash, under, D } from './dots.js';

const WHITE = '#d8d6e0', GREY = '#8d8ba0', ORANGE = '#e0662c', DARK = '#2c2838', BLUE = '#3f9fd0', GOLD = '#f0c860';
export const PW = 64, PH = 48, BX = 8, BY = 14; // the picture, and where the solid box begins in it

const plates = (x, y, c) => { const r = Math.floor(y / 7), k = (x + (r % 2) * 5) % 11, h = hash(Math.floor((x + (r % 2) * 5) / 11), r, 21); if (y % 7 === 0 || k === 0) return tone(c, -0.22); if (k === 2 && y % 7 === 2) return tone(c, -0.36); return h < 0.16 ? tone(c, -0.1) : h > 0.9 ? tone(c, 0.16) : c; };
const ribs = (x, y, c) => (x % 5 === 0 ? tone(c, -0.3) : x % 5 === 1 ? tone(c, 0.12) : c);

function engine(x, y) { quad(x, y, 7, 11, GREY, ribs); rect(x + 1, y + 11, 5, 2, DARK); rect(x + 2, y + 12, 3, 1, '#c86a2c'); rect(x, y + 3, 7, 1, ORANGE); }
function foot(x, y) { line(x, y - 5, x, y, tone(GREY, -0.2), 2); rect(x - 1, y, 5, 2, tone(GREY, -0.4)); }

function ship(up) {
  const x = BX, y = BY, w = 48, h = 28, face = 11; // the roof, and the wall under it
  under(x - 2, w + 4, y + h - 2); foot(x + 2, y + h); foot(x + w - 5, y + h);
  engine(x - 6, y + 8); engine(x + w - 1, y + 8);
  poly([[x - 5, y + 9], [x + 3, y - 3], [x + 7, y - 3], [x + 5, y + 12]], ORANGE); poly([[x + w + 5, y + 9], [x + w - 3, y - 3], [x + w - 7, y - 3], [x + w - 5, y + 12]], ORANGE); // the two fins
  poly([[x + 5, y - 2], [x + w - 5, y - 2], [x + w, y + 4], [x + w, y + h - face], [x, y + h - face], [x, y + 4]], WHITE, plates);
  quad(x, y + h - face, w, face, tone(WHITE, -0.24), plates); rect(x + 1, y + h - face, w - 1, 1, tone(WHITE, 0.4)); rect(x + 1, y + h - face + 3, w - 1, 2, ORANGE); for (let i = 3; i < w; i += 9) rect(x + i, y + h - face + 3, 2, 2, tone(ORANGE, -0.3));
  // the cockpit's glass, the vents, a patch of another ship, soot
  quad(x + 17, y + 2, 14, 8, DARK); rect(x + 18, y + 3, 12, 6, BLUE); rect(x + 18, y + 3, 12, 2, tone(BLUE, 0.35)); rect(x + 23, y + 3, 1, 6, DARK); line(x + 19, y + 7, x + 21, y + 5, '#c8f0ff');
  for (let i = 0; i < 4; i++) rect(x + 36, y + 3 + i * 2, 7, 1, tone(GREY, -0.35)); quad(x + 5, y + 6, 8, 6, '#a9785a', ribs); dot(x + 6, y + 7, GOLD); dot(x + 12, y + 7, GOLD); dot(x + 6, y + 11, GOLD); dot(x + 12, y + 11, GOLD);
  line(x + 41, y - 2, x + 41, y - 11, GREY); rect(x + 39, y - 11, 5, 1, GREY); rect(x + 41, y - 13, 1, 2, '#e04848'); // the mast and its lamp
  for (let i = 0; i < 26; i++) { const a = x + Math.floor(hash(i, 1, 31) * w), b = y + h - 1 - Math.floor(hash(i, 2, 32) ** 2 * 7); dot(a, b, tone('#7c6a5c', hash(i, 3, 33) < 0.5 ? 0 : -0.2)); }
  // the hatch, on the side the ground line runs
  const hx = x + 18;
  if (up) { quad(hx, y - 3, 12, 5, DARK); rect(hx + 1, y - 2, 10, 2, GOLD); rect(hx + 3, y - 1, 6, 1, '#fff0b0'); quad(hx + 1, y - 7, 10, 4, GREY, ribs); rect(hx, y - 7, 1, 4, GOLD); rect(hx + 11, y - 7, 1, 4, GOLD); }
  else { quad(hx, y + h - face + 1, 12, face - 1, DARK); rect(hx + 1, y + h - face + 2, 10, face - 3, GOLD); rect(hx + 3, y + h - face + 4, 6, face - 5, '#fff0b0'); quad(hx + 1, y + h - 1, 10, 4, GREY, ribs); rect(hx, y + h - 1, 1, 4, GOLD); rect(hx + 11, y + h - 1, 1, 4, GOLD); }
}

/** Draws it with its solid box at (x, y) on the screen; `up`: the hatch is in the top side. */
export function parked(ctx, x, y, up) {
  const c = picture(up ? 'ship-up' : 'ship-down', PW, PH, () => ship(up)), was = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  ctx.drawImage(c, Math.round(x) - BX * D, Math.round(y) - BY * D, PW * D, PH * D); ctx.imageSmoothingEnabled = was;
}