// The freeze switch of Tempus: a broken clock let into a block of sandstone. Its long hand sticks out past the rim and has a
// grip on the end. Up, time runs; pulled down, it stands still, and the light behind the face goes cold. Four pixels to a dot.

import { tone, part, poly, bar, line, raw, rect, rough, at, picture } from './dots.js';

const STONE = '#b39468', BRASS = '#8a6638', FACE = '#e2d2a6', LIVE = '#7fd0e0', COLD = '#5d7390', TAU = Math.PI * 2;
export const timeSwitch = (frozen, f = 0) => picture(`timeswitch ${frozen} ${f}`, 34, 34, () => at(0, 3, () => {
  const was = rough(0.1), x = 14, y = 13, b = 29, E = { edge: '#2e2018', light: 0.24, shade: 0.28 }, light = frozen ? COLD : f ? tone(LIVE, 0.22) : LIVE, a = frozen ? 0.62 : -0.86, far = (p, q) => Math.max(Math.abs(p - x) * 0.94, Math.abs(q - y) * 0.94, (Math.abs(p - x) + Math.abs(q - y)) * 0.68);
  // the block, in two worn steps, with sand blown up against it
  poly([[3, 25], [25, 25], [28, b], [1, b]], STONE, (p, q, c) => (p % 9 === 4 ? tone(c, -0.3) : q < 27 ? tone(c, 0.12) : c), E);
  poly([[6, 17], [22, 17], [24, 25], [5, 25]], STONE, (p, q, c) => (q === 21 || (q < 21 ? p === 11 : p === 17) ? tone(c, -0.3) : p > 19 ? tone(c, -0.16) : c), E);
  poly([[0, b + 1], [3, 27.6], [8, 28.4], [12, b + 1]], '#d0b07c', null, { ...E, edge: '#8a6c48' });
  // the rim: brass, eight-sided, with a bite out of it at the upper left
  part((p, q) => far(p, q) < 11.4 && !(p < 7 && q < 8 && p + q < 12), [x - 12, y - 12, x + 12, y + 12], BRASS, (p, q, c) => ((Math.round(Math.atan2(q - y, p - x) / TAU * 16) + 16) % 2 ? tone(c, -0.18) : tone(c, 0.12)), E);
  part((p, q) => far(p, q) < 8.6 && !(p < 9 && q < 9 && p + q < 15), [x - 9, y - 9, x + 9, y + 9], FACE, (p, q, c) => { const d = far(p, q); return d < 4.6 ? (p + q < x + y - 2 ? tone(light, 0.4) : light) : d < 5.6 ? tone(light, -0.5) : p + q > x + y + 6 ? tone(c, -0.16) : c; }, { edge: '#3a2818', light: 0.1, shade: 0.2, rag: 0 });
  for (let k = 0; k < 12; k++) if (k !== 7 && k !== 8) { const t = k / 12 * TAU, r = 7; rect(x + Math.cos(t) * r - 0.5, y + Math.sin(t) * r - 0.5, k % 3 ? 1 : 2, k % 3 ? 1 : 2, '#4a3222'); }
  line(9, 5, 11, 9, '#4a3222'); line(11, 9, 10, 12, '#4a3222'); // a crack, from the bite inward
  // the short hand, stopped long ago; and the long one, that you pull
  bar([[x, y, 1], [x - 4, y + 4, 0.6]], '#4a3222', null, { bare: true, light: 0, shade: 0, rag: 0 });
  const ux = Math.cos(a), uy = Math.sin(a), o = { edge: '#1c1420', light: 0.3, shade: 0.3, rag: 0 };
  bar([[x - ux * 4, y - uy * 4, 1.5], [x + ux * 13, y + uy * 13, 0.9]], '#5a5668', null, o);
  bar([[x + ux * 13, y + uy * 13, 1.7], [x + ux * 18, y + uy * 18, 1.7]], '#b5533a', (p, q, c) => (Math.round((p - x) * ux + (q - y) * uy) % 3 === 0 ? tone(c, -0.34) : c), o);
  poly([[x - 2, y - 2], [x + 1, y - 2.4], [x + 2.4, y + 1], [x, y + 2.4], [x - 2.4, y + 1]], BRASS, null, o); raw(x - 1, y - 1, '#f0d898');
  rough(was);
}));
