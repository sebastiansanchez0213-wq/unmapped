// Circuitra's big things, one drawing for each design in sim/circuitra.js `BIG` (which also says how much ground each
// covers): chips the size of houses, cans, resistors, cogs, screws, burnt heatsinks, broken panes, magnets. 4 px a dot.

import { picture, bar, lump } from './dots.js';
import { BIG } from '../sim/circuitra.js';
import { INK, TIN, COPPER, GOLD, MINT, PALE, AMBER, GREEN, resin, sheet, flake, wound, soot, print, growth, leg, sideLeg, led, drift, tone, mix, hash, raw, get, rect, poly, quad, part, line, rough } from './circuitkit.js';
import { RUINS } from './circuitruins.js';

const VERDI = ['#3f9a7c', '#62c89e'], VOID = '#14122a';
const kept = (n, w, h, f, rag = 0.2) => picture(`circuit ${n}`, w, h, () => { rough(rag); f(h - 3); rough(0); });

// ---- the board: chips on their legs
function chip(v) {
  const [w, d] = BIG.chip[v], wall = [17, 15, 14, 19, 12][v], gap = v === 4 ? 4 : 7, H = d + wall + gap + 14;
  return kept(`chip ${v}`, w + 26, H, b => {
    const side = v === 1, x0 = 13 + (side ? 11 : 0), W = w - (side ? 22 : 0), x1 = x0 + W, yb = b - gap, yt = yb - wall, y0 = yt - d;
    const col = ['#4c4864', '#474a62', '#524a60', '#7c5670', '#3a7c62'][v], front = tone(col, -0.34), pale = tone(col, 0.52);
    rect(x0 + 1, yb - 1, W - 2, gap, VOID);
    if (side) for (let y = y0 + 6; y < yb - 6; y += 9) { sideLeg(x0 - 1, y, -1); sideLeg(x1, y, 1); }
    quad(x0, yt, W, wall, front, (x, y, c) => { const j = y - yt; return j === (wall >> 1) ? tone(c, -0.4) : j === (wall >> 1) + 1 ? tone(c, 0.18) : resin(x, y + 3, j > wall / 2 ? tone(c, -0.12) : c); });
    quad(x0, y0, W, d, col, resin);
    rect(x0 + 1, yt - 1, W - 2, 1, tone(col, 0.34)); rect(x0 + 1, yt, W - 2, 1, tone(front, -0.3));
    for (let x = x0 + 4; x < x1 - 4; x++) { raw(x, y0 + 4, tone(col, -0.2)); raw(x, yt - 5, tone(col, 0.14)); } // the step moulded round its lid
    for (let y = y0 + 4; y < yt - 4; y++) { raw(x0 + 4, y, tone(col, -0.2)); raw(x1 - 5, y, tone(col, 0.14)); }
    if (v === 4) { // a chip under a metal lid, on balls of solder
      for (let x = x0 + 4; x < x1 - 5; x += 7) { rect(x - 1, yb - 1, 6, gap + 2, INK); rect(x, yb, 4, gap, TIN); rect(x, yb, 2, 2, '#f0f4f0'); rect(x + 3, yb + 1, 1, gap - 1, '#7c86a0'); }
      quad(x0 + 9, y0 + d - 10, W - 18, 7, '#7e889e', sheet); quad(x0 + 9, y0 - 1, W - 18, d - 9, '#a3adbc', resin); rect(x0 + 10, y0 + d - 11, W - 20, 1, '#e8f0ee');
      print('VX9', x0 + 14, y0 + 4, '#5e6880', 2, 0.03); print('NO-BOX', x0 + 14, y0 + 17, '#6c768e', 1, 0.04); quad(x1 - 21, y0 + 4, 6, 5, AMBER, null, { light: 0.4 });
      growth(x0 + 2, x1 - 2, yt, VERDI, 0.4, 8, 5); return;
    }
    for (let x = x0 + (side ? 4 : 5), i = 0; x < x1 - 6; x += side ? 8 : 9, i++) leg(x, yt + (wall >> 1) - 1, b, v === 2 && i === 6 ? 2 : v === 0 && i === 5 ? -2 : 0);
    if (v === 0) { quad(x0 - 1, y0 + (d >> 1) - 5, 5, 9, tone(col, -0.5)); print('CD40', x0 + 13, y0 + 7, pale, 2, 0.04); print('SER 17-009', x0 + 13, y0 + 21, tone(col, 0.32), 1, 0.05); led(x1 - 14, y0 + 8, AMBER, 4, 3); }
    if (v === 1) { quad(x0 + 6, y0 + 6, 5, 5, tone(col, -0.4), null, { light: 0, shade: -0.3 }); print('KX9', x0 + 9, y0 + 14, pale, 2, 0.04); print('9 MHZ', x0 + 9, y0 + 27, tone(col, 0.3), 1, 0.05); }
    if (v === 2) { rect(x0 + 1, y0 + 8, 9, d - 14, '#c4bca8'); rect(x0 + 1, y0 + 8, 9, 1, '#eae4d0'); quad(x0 - 1, y0 + (d >> 1) - 5, 5, 8, tone(col, -0.5)); print('ROM 03', x0 + 16, y0 + 7, pale, 2, 0.04); led(x1 - 20, yt + 3, MINT, 4, 2); led(x1 - 12, yt + 3, AMBER, 4, 2); }
    if (v === 3) { // the die can be seen through a quartz window
      quad(x0 + 15, y0 + 5, W - 30, d - 12, GOLD, null, { light: 0.35 }); quad(x0 + 18, y0 + 7, W - 36, d - 16, '#3c4a86', (x, y, c) => (x % 5 === 0 ? tone(c, 0.3) : y % 4 === 0 ? tone(c, 0.2) : hash(x >> 1, y >> 1, 3) > 0.82 ? MINT : c));
      line(x0 + 20, y0 + d - 12, x0 + 27, y0 + 8, '#a8c8e8'); line(x0 + 21, y0 + d - 12, x0 + 28, y0 + 8, '#a8c8e8'); quad(x0 - 1, y0 + (d >> 1) - 4, 4, 7, tone(col, -0.5));
    }
    if (v === 0 || v === 3) { // a corner knocked off: the bond wires of gold inside it
      poly([[x1 + 1, yt - 9], [x1 + 1, yb - 4], [x1 - 6, yb - 2], [x1 - 10, yt + 3], [x1 - 7, yt - 5]], '#2a2840', resin); line(x1 - 6, yt - 2, x1 - 1, yt + 3, GOLD); line(x1 - 7, yt + 3, x1 - 1, yt + 8, GOLD); line(x1 - 5, yt + 8, x1 - 1, yt + 11, GOLD);
    }
    growth(x0 + 1, x1 - 1, yt, VERDI, [0.42, 0.34, 0.3, 0.5][v], 9, v + 1); growth(x0 + 1, x1 - 1, y0 + 1, VERDI, 0.26, 4, v + 11);
  });
}
/** Cans of electrolyte, standing like towers. */
function can(v) {
  const [w] = BIG.can[v], tall = [46, 27, 58, 37][v];
  return kept(`can ${v}`, w + 12, tall + 20, b => {

    const x0 = 6, x1 = x0 + w, yt = b - tall, col = ['#3c62aa', '#9a4460', '#4f4a72', '#2c8088'][v], pale = ['#c4d4e4', '#ecc8b4', '#b8b4cc', '#c4e4d8'][v];
    const e = 6, half = w >> 1, sleeve = (x, y, c) => { const u = (x - x0) / w, r = Math.floor((y - yt) / 13), m = (y - yt) - r * 13; let k = u > 0.32 && u < 0.56 ? pale : hash(r, v, 4) < 0.4 ? tone(c, -0.08) : c; if (u > 0.36 && u < 0.52 && m > 4 && m < 7) k = c; if (m === 12) k = tone(k, -0.3); else if (m === 0) k = tone(k, 0.14); if (y > b - 9 && y < b - 6) k = tone(c, y === b - 8 ? -0.45 : 0.2); return u < 0.12 ? tone(k, 0.18) : u > 0.88 ? tone(k, -0.4) : u > 0.68 ? tone(k, -0.22) : k; };
    quad(x0 - 1, b - 4, w + 2, 4, '#33304e'); // the black base it stands on
    poly([[x0, yt], [x1, yt], [x1, b - 4], [x1 - 2, b - 2], [x0 + 2, b - 2], [x0, b - 4]], col, sleeve);
    poly([[x0, yt], [x0 + 2, yt - e + 2], [x0 + 7, yt - e], [x1 - 7, yt - e], [x1 - 2, yt - e + 2], [x1, yt], [x1 - 2, yt + e - 2], [x1 - 7, yt + e], [x0 + 7, yt + e], [x0 + 2, yt + e - 2]], tone(col, -0.2));
    poly([[x0 + 2, yt], [x0 + 4, yt - e + 3], [x0 + 8, yt - e + 1], [x1 - 8, yt - e + 1], [x1 - 4, yt - e + 3], [x1 - 2, yt], [x1 - 4, yt + e - 4], [x1 - 8, yt + e - 2], [x0 + 8, yt + e - 2], [x0 + 4, yt + e - 4]], '#a8b4c0', (x, y, c) => (x + y * 2 < x0 + half + yt * 2 - 4 ? tone(c, 0.22) : c), { bare: true });
    if (v !== 2) { rect(x0 + 6, yt, w - 12, 1, '#66728a'); for (let j = -3; j < 4; j++) rect(x0 + half + (j >> 1), yt + j, 1, 1, '#66728a'); } else { // burst: its lid peeled back, dried salts down one side
      poly([[x0 + 7, yt + 1], [x0 + 5, yt - 9], [x0 + 12, yt - 4]], '#b8c4cc'); poly([[x0 + half, yt - 3], [x0 + half + 5, yt - 13], [x0 + half + 8, yt - 2]], '#c8d2d6'); poly([[x1 - 7, yt + 1], [x1 - 2, yt - 7], [x1 - 3, yt + 2]], '#9aa6b4'); rect(x0 + 9, yt - 1, w - 18, 3, VOID);
      growth(x0 + 2, x0 + 20, yt + 5, ['#c8c08c', '#e4deb0'], 0.8, 22, 3); growth(x0, x1, b - 6, ['#c8c08c', '#e4deb0'], 0.5, 5, 8);
    }
    growth(x0 + 1, x1 - 1, yt + 7, VERDI, v === 2 ? 0.2 : 0.36, 9, v + 21);
  });
}
/** Resistors, lying on their own two legs. */
function ohm(v) {
  const [w] = BIG.ohm[v];
  return kept(`ohm ${v}`, w + 8, 34, b => {
    const x0 = 4, x1 = x0 + w, y = b - 15, col = ['#cdae7e', '#7fb4c0', '#c08a60'][v], bands = [['#8a4a34', '#2c2a40', '#c8463c', GOLD], ['#c8463c', '#7a4a90', '#2c2a40', GOLD], ['#3c62aa', '#d88a3c', '#2c2a40', '#b8c0c8']][v];
    for (const [x, s] of [[x0, 1], [x1 - 4, -1]]) { bar([[x + 2, b - 1, 1.6], [x + 2, y + 2, 1.6], [x + 2 + s * 5, y, 1.6]], TIN); rect(x - 1, b - 1, 7, 2, '#a4acb8'); }
    const body = (x, yy, c) => { const j = yy - (y - 9); return j < 3 ? tone(c, 0.24) : j > 14 ? tone(c, -0.34) : j > 10 ? tone(c, -0.16) : hash(x >> 3, j >> 2, 6) < 0.2 ? tone(c, -0.07) : c; };
    poly([[x0 + 7, y - 6], [x0 + 9, y - 9], [x0 + 16, y - 9], [x0 + 19, y - 7], [x1 - 19, y - 7], [x1 - 16, y - 9], [x1 - 9, y - 9], [x1 - 7, y - 6], [x1 - 7, y + 5], [x1 - 9, y + 8], [x1 - 16, y + 8], [x1 - 19, y + 6], [x0 + 19, y + 6], [x0 + 16, y + 8], [x0 + 9, y + 8], [x0 + 7, y + 5]], col, (x, yy, c) => { const at = [x0 + 11, x0 + 23, x0 + 31, x1 - 14], k = at.findIndex(a => x >= a && x < a + 4); return body(x, yy, k >= 0 ? bands[k] : c); });
    growth(x0 + 8, x1 - 8, y + 1, VERDI, 0.3, 8, v + 31);
  });
}
/** Crystals in a silver can, with their number stamped on the lid. */
function xtal(v) {
  const [w, d] = BIG.xtal[v];
  return kept(`xtal ${v}`, w + 10, d + 28, b => {
    const x0 = 5, x1 = x0 + w, yt = b - 15, cut = (a, y0, y1, k) => [[x0 + a, y0 + k], [x0 + a + k, y0], [x1 - a - k, y0], [x1 - a, y0 + k], [x1 - a, y1 - k], [x1 - a - k, y1], [x0 + a + k, y1], [x0 + a, y1 - k]];
    poly(cut(0, b - 7, b, 2), '#8892a6'); poly(cut(2, yt - 2, b - 3, 3), '#8f9ab0', sheet); poly(cut(2, yt - d, yt + 1, 4), '#b4bfc8', (x, y, c) => (hash(x >> 3, y >> 2, 7) < 0.2 ? tone(c, -0.08) : c));
    print(['16.000', '32 KHZ'][v], x0 + [9, 6][v], yt - d + 5, '#5e6880'); rect(x0 + 6, yt, w - 12, 1, '#e8f0ee'); growth(x0 + 3, x1 - 3, yt + 3, VERDI, 0.4, 7, v + 41);
  }, 0.06);
}

const MAKE = { chip, can, ohm, xtal, ...RUINS };
/** The picture of one big thing. Its foot is the middle of the bottom edge. */
export const giant = (k, v) => MAKE[k](v);
