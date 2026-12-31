// Flesheng: the small life, and the mouth in the ground. Pictures only, 3 pixels a dot for what walks
// and 4 for the ground, each painted once and kept. (The shoks have files of their own.)

import * as K from './dots.js';
import { part, poly, bar, lump } from './fleshflora.js';

const { tone, hash, dot, line, picture } = K;
const EDGE = '#3a1430';

/** A pest: a mouth that walks on its own jaws. Two hooked prongs from one knuckle, toothed down the inside, a tongue hung in the fork. f is its step. */
export const pest = (f, pale, hurt) => picture(`pest ${f} ${pale} ${hurt}`, 25, 21, () => {
  const c = hurt ? '#ffe4dc' : pale ? '#d6d2c4' : '#82906e', edge = pale ? '#38283c' : '#1c2018', fang = '#fbf0d6', o = f % 2, E = { rag: 0, edge }, band = (x, y, q) => (Math.floor(y + x * 0.4) % 4 === 0 ? tone(q, -0.3) : q);
  const L = [[11, 5, 2.4], [5 - o, 7, 2.5], [3 - o, 12, 1.9], [5 + o, 16, 1.2], [7 + o * 2, 18 - o, 0.5]], R = [[13, 5, 2.4], [18 + o, 8, 2.3], [20 + o, 12, 1.8], [19 - o, 16, 1.1], [17 - o * 2, 17 + o, 0.5]];
  bar([[13, 4, 1.5], [17, 2, 1], [20, 3 - o, 0.4]], tone(c, -0.2), null, E); // a spur, off to one side
  bar(R, tone(c, -0.14), band, E);
  poly([[8, 6], [16, 6], [15, 10], [12, 11 + o], [9, 10]], '#4c0c1c', null, { rag: 0, edge, light: 0, shade: 0.3 }); bar([[12, 9, 1], [12 + o, 13, 1.1]], '#d8707c', null, { rag: 0, edge: '#4c0c1c' });
  bar(L, c, band, E); lump(12, 4.6, 3.6, 2.8, c, null, { rag: 0, n: 2.6, k: 0.05, ph: 2, edge }); line(10, 4, 13, 4, edge); dot(9, 3, tone(c, 0.5));
  for (const [x, y] of [[8 - o, 9], [6 - o, 11], [6 - o, 14]]) { dot(x, y, fang); dot(x + 1, y + 0.6, fang); } for (const [x, y] of [[16 + o, 10], [17 + o, 12], [17, 15]]) { dot(x, y, fang); dot(x - 1, y + 0.6, fang); }
  dot(7 + o * 2, 18 - o, fang); dot(6 + o * 2, 17 - o, fang); dot(17 - o * 2, 17 + o, fang); dot(18 - o * 2, 16 + o, fang);
});

/** The raw ground closing over somebody, k steps of 8: a lip with teeth that climbs from the feet up. */
export const gulp = k => picture(`flesh gulp ${k}`, 36, 32, () => {
  const h = 3 + k * 2.9, w = 14 - k * 0.5, top = x => 28 - h * Math.sqrt(Math.max(0, 1 - ((x - 18) / (w + 2)) ** 2)) + (k < 7 ? 1.4 * Math.sin(x * 1.1) : 0);
  for (let i = -3; i <= 3; i++) { const x = 18 + i * 3.6, y = top(x); poly([[x - 1.8, y + 2], [x, y - 4 + Math.abs(i) * 0.6], [x + 1.8, y + 2]], '#f4e4d4', null, { edge: EDGE }); }
  part((x, y) => Math.abs(x - 18) < w + 2 && y > top(x) && y < 30, [18 - w - 2, 28 - h - 2, 20 + w, 30], '#ea6c90', (x, y, c) => { const m = Math.round(y - top(x)), f = ((m % 5) + 5) % 5; return f === 0 ? '#b83a66' : f === 1 ? '#ffb4c2' : f === 2 ? '#fb8ca6' : c; }, { edge: '#4a1632' });
  for (let x = 0; x < 36; x++) { if (hash(x >> 1, k, 42) > 0.4) dot(x, 29, null); dot(x, 30, null); }
});
