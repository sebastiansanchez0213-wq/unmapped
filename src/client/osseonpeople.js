// Two people of Osseon who are not like the rest: the Pier Keeper, and the clerk of the Ray Center. Three pixels to a dot.

import { tone, poly, bar, line, raw, rect, picture, stamp } from './dots.js';

const BLACK = '#120a10', GLOW = '#ffd848', BONE = '#dccba4', TAU = Math.PI * 2;
const skin = (edge, light = 0.24, shade = 0.26) => ({ edge, light, shade, rag: 0 });
const slit = (x, y, h) => { rect(x, y, 1, h, GLOW); raw(x, y, '#fff2b0'); };

/** The Pier Keeper: stands in the shallows on three long stilts, under a shell. Out of the back grows a rod with a lure at the end of it. */
const keeper = f => picture(`ospeople keeper ${f}`, 38, 42, () => {
  const x = 18, b = 40, sw = f ? 1 : 0, OIL = '#46605e', ROPE = '#c09a62', SHELL = '#bfa888', E = skin('#16201f');
  // the rod, bent by what hangs on it
  bar([[24, 27, 1.5], [29, 17, 1.3], [30, 8, 1.1], [27, 3, 0.9], [32, 2, 0.7], [35, 5, 0.6]], BONE, (p, q, c) => (q % 5 === 0 ? tone(c, -0.34) : c), skin('#3a2a2a'));
  line(35, 6, 35, 11 + sw, '#8a7a68'); poly([[33, 13 + sw], [35, 11 + sw], [37, 13 + sw], [36.6, 17 + sw], [35, 19 + sw], [33.4, 17 + sw]], '#58c8a8', (p, q, c) => (p < 35 && q < 16 + sw ? '#d8fff0' : c), skin('#14443e', 0.4, 0.2));
  // the stilts: no two bend the same way
  for (const [p, q, u, v] of [[14, 30, 9, b], [22, 30, 27, b], [18, 31, 18 + sw, b + 1]]) { bar([[p, q, 1.2], [(p + u) / 2 + (u < 14 ? -1.6 : u > 22 ? 1.6 : 0), (q + v) / 2, 1], [u, v - 1, 0.8]], '#8f7a64', (m, n, c) => (n === 35 ? tone(c, -0.4) : c), skin('#2a1e20')); rect(u - 2, v - 1, 4, 1, '#5e4c44'); }
  // the oilskin, in ragged tails
  poly([[13, 15], [23, 15], [26, 22], [28, 30], [27, 34], [24, 31], [21, 35], [18, 32], [14, 35], [12, 31], [9, 33], [9, 28], [11, 21]], OIL, (p, q, c) => (p === 13 + (q > 26 ? -1 : 0) || p === 24 ? tone(c, -0.3) : q > 28 && p % 4 === 1 ? tone(c, -0.2) : p === 15 ? tone(c, 0.14) : c), E);
  // a mooring rope round and round the middle, with a loop hanging, and the passes strung on it
  for (const [i, y] of [24, 26].entries()) { bar([[10.5 - i * 0.4, y + (i % 2), 1], [18, y + 1.4, 1], [26 + i * 0.4, y, 1]], ROPE, (p, q, c) => ((p + q) % 3 === 0 ? tone(c, -0.36) : c), { ...skin('#4a2e22', 0.2, 0.2) }); }
  bar([[12, 27, 0.9], [10, 32, 0.9], [13, 34, 0.9], [15, 28, 0.9]], ROPE, (p, q, c) => ((p + q) % 3 === 0 ? tone(c, -0.36) : c), skin('#4a2e22', 0.2, 0.2));
  for (const [p, c] of [[19, '#d8684e'], [22, '#efe2c4'], [25, '#5fb0a8']]) { rect(p - 1, 28, 3, 5, '#2a1a20'); rect(p, 28, 2, 4, c); raw(p, 29, tone(c, -0.4)); }
  // one long hand, held out for the fare
  bar([[12, 19, 1.5], [6, 22, 1.2], [3, 20 + sw, 1]], OIL, null, E); for (const [u, v] of [[1, 17], [3, 16], [5, 17]]) line(3, 20 + sw, u, v + sw, BONE); raw(0, 18 + sw, BONE);
  // the face, and the limpet it lives under
  poly([[11, 12], [25, 12], [24, 18], [21, 20], [15, 20], [12, 18]], BLACK, null, { edge: BLACK, light: 0, shade: 0, rag: 0 }); slit(15, 16, 2); slit(20, 15, 4);
  poly([[4, 13], [7, 9], [11, 5], [14, 1.5], [17, 1], [22, 5], [28, 9], [32, 13], [27, 14.6], [18, 15.4], [9, 14.6]], SHELL, (p, q, c) => { const a = Math.round(Math.atan2(p - 15.5, q + 1) * 10); return a % 3 === 0 ? tone(c, -0.3) : q === 9 || q === 5 ? tone(c, -0.14) : a > 5 ? tone(c, -0.14) : c; }, skin('#33242a', 0.3, 0.3));
  for (const [p, q] of [[9, 12], [23, 8], [26, 12]]) { rect(p, q, 2, 2, '#efe6d0'); raw(p + 1, q + 1, '#6a5a58'); } for (const p of [7, 12, 25, 29]) { raw(p, 15, '#5c7a48'); raw(p, 16, '#5c7a48'); if (p % 2) raw(p, 17, '#7c9a58'); }
});

/** The clerk: a cowl like a ray with its wings let down, a chest of little drawers for a chest, and four thin arms, all of them busy. */
const clerk = f => picture(`ospeople clerk ${f}`, 42, 40, () => {
  const x = 21, b = 38, up = f ? 2 : 0, RAY = '#4c9490', ROBE = '#6a3f58', WOOD = '#a3764c', E = skin('#241022');
  // the tail of the cowl, down the back and along the ground
  bar([[27, 20, 1.6], [34, 28, 1.3], [35, 35, 1], [40, 37 - (f ? 1 : 0), 0.7]], tone(RAY, -0.14), (p, q, c) => ((p + q) % 5 === 0 ? tone(c, -0.3) : c), skin('#12302f'));
  // the robe under the drawers
  poly([[14, 17], [28, 17], [30, 26], [33, 36], [30, 39], [27, 37], [23, 39], [19, 37], [15, 39], [12, 37], [9, 38], [12, 26]], ROBE, (p, q, c) => (q > 30 && p % 5 === 2 ? tone(c, -0.3) : q > 30 && p % 5 === 4 ? tone(c, 0.14) : c), E);
  // the drawers: three rows, one pulled out with its papers up
  poly([[13, 18], [29, 18], [30, 33], [12, 33]], WOOD, (p, q, c) => (p > 26 ? tone(c, -0.2) : c), skin('#2e1a1c'));
  for (const [r, y] of [19, 24, 29].entries()) for (const [i, l] of [14, 19, 24].entries()) { rect(l, y, 4, 4, tone(WOOD, -0.42)); rect(l, y, 4, 3, (r + i) % 3 === 1 ? '#c49a64' : '#b48658'); raw(l, y, '#e0be88'); raw(l + 1, y + 1, BONE); raw(l + 2, y + 1, '#4a2c22'); }
  rect(18, 25, 6, 5, '#2e1a1c'); rect(19, 26, 4, 3, '#c49a64'); rect(19, 26, 4, 1, '#e0be88'); raw(20, 27, BONE); for (const [p, q, c] of [[19, 23, '#f4ead0'], [21, 22, '#e6d6b0'], [22, 24, '#f4ead0']]) rect(p, q, 2, 26 - q, c);
  // the arms: one stamps, one writes, two hold the great book
  const arm = pts => bar(pts, '#8c7890', null, skin('#241022'));
  arm([[29, 20, 1.1], [34, 22, 1], [37, 20 + up, 0.9]]); rect(33, 24 + up, 8, 5, '#2e1a1c'); rect(35, 20 + up, 4, 5, '#2e1a1c'); rect(36, 21 + up, 2, 4, '#c49a64'); rect(34, 25 + up, 6, 2, '#b48658'); rect(34, 27 + up, 6, 1, '#d8684e');
  arm([[13, 19, 1.1], [6, 20, 1], [5, 26, 0.9]]); arm([[13, 27, 1.1], [9, 32, 1], [6, 31, 0.9]]);
  poly([[0, 27], [6, 28.6], [13, 26.6], [13, 32], [6, 34], [0, 32]], '#f0e4c4', (p, q, c) => (p === 6 ? '#8a5a4a' : q % 2 && p > 1 && p < 12 && p !== 5 && p !== 7 && q > 28 ? tone(c, -0.3) : c), skin('#3a2026', 0.2, 0.16));
  arm([[14, 22, 1], [9, 23, 0.9], [9, 27 + (f ? 1 : 0), 0.8]]); line(9, 26 + (f ? 1 : 0), 13, 20 + (f ? 1 : 0), '#fff6dc'); raw(8, 28 + (f ? 1 : 0), '#2a3a6a');
  // the face, far down in the cowl
  poly([[14, 11], [28, 11], [27, 17], [24, 19], [18, 19], [15, 17]], BLACK, null, { edge: BLACK, light: 0, shade: 0, rag: 0 }); slit(18, 13, 4); slit(24, 13, 4);
  rect(16, 12, 5, 1, '#a88a48'); rect(16, 17, 5, 1, '#a88a48'); rect(16, 12, 1, 6, '#a88a48'); rect(20, 12, 1, 6, '#7a6030'); raw(21, 14, '#a88a48'); // one glass
  // the cowl: wide wings with pale spots, and the two lobes in front curled down beside the face
  poly([[21, 2], [27, 5], [34, 9], [41, 17], [36, 17.6], [31, 15], [28, 12], [21, 11], [14, 12], [11, 15], [6, 17.6], [1, 17], [8, 9], [15, 5]], RAY, (p, q, c) => { const d = Math.abs(p - x); return d < 1 ? tone(c, 0.2) : (d === 5 && q === 8) || (d === 9 && q === 11) || (d === 13 && q === 14) || (d === 3 && q === 5) ? '#cfeedd' : d > 15 ? tone(c, -0.2) : p > x + 6 ? tone(c, -0.14) : c; }, skin('#12302f', 0.28, 0.3));
  for (const s of [-1, 1]) bar([[x + s * 7, 11, 1.6], [x + s * 8, 15, 1.4], [x + s * 6, 18, 0.9]], tone(RAY, s < 0 ? 0.12 : -0.1), null, skin('#12302f'));
});
const WHO = { keeper, clerk };
/** One of them, with the feet at (x, y) on the screen; now and then something moves. */
export const osseonPerson = (ctx, who, x, y, clock) => stamp(ctx, WHO[who](Math.floor(clock / 26) % 5 === 0 ? 1 : 0), Math.round(x), Math.round(y), 0, 0, 3);
