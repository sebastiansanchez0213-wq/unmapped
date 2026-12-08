// How HOLLOWHALL looks (Hollowhall.draw): drawn small (480 x 320) and blown up two to one, dark, with pools of light.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as M from '../sim/hollowhall.js';
import { textWidth } from './pixeltext.js';
import { rgb } from './g.js';
import { apart } from './apart.js';
import { deepGround, deepOrder } from './hollowdeepart.js';

const LW = W / 2, LH = H / 2, S = 0.5;
const small = (w, h) => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, g: canvas.getContext('2d') };
};
const GW = LW / 4 + 1, GH = LH / 4 + 1;
let low = null, dark = null, glow = null;

let g = null, clock = 0, cx = 0, cy = 0, lights = [];
const col = (r, gr, b, a) => { g.fillStyle = rgb(r, gr, b, a); };
const rect = (x, y, w, h) => { if (w > 0 && h > 0) g.fillRect(x, y, w, h); };
const sx = x => Math.round((x - cx) * S);
const sy = y => Math.round((y - cy) * S);
const even = v => v & ~1;
const light = (x, y, r, cr, cg, cb, k) => lights.push([sx(x), sy(y), r * S, cr, cg, cb, k]);
const onScreen = (x, y, m) => x > cx - m && x < cx + W + m && y > cy - m && y < cy + H + m + 120;
/** What the second round (hollowdeepart.js) borrows: the pen, the lights and where the screen is. */
const api = { col, rect, sx, sy, even, light, onScreen, S, W, H, get cx() { return cx; }, get cy() { return cy; }, get clock() { return clock; } };

// ---- the things of the moor ----

function scenery(o, y) {
  const [kind, wx, , size, sd] = o;
  const X = even(sx(wx)), Yy = even(sy(y)), z = Math.max(2, Math.trunc(size * S));
  if (kind === 0) { // a dead tree
    const h = z, lean = (sd & 1) === 0 ? 1 : -1;
    col(0, 0, 0, 70); rect(X - 6, Yy - 1, 14, 3);
    for (let j = 0; j < h; j += 2) {
      const off = Math.trunc(j * lean / 8), wide = j < h / 5 ? 9 : j < h / 2 ? 6 : 4;
      col(...(j % 6 === 0 ? [30, 20, 36] : [20, 14, 26])); rect(X - Math.trunc(wide / 2) + off, Yy - j - 2, wide, 2);
      if (j < 6) { col(20, 14, 26); rect(X - Math.trunc(wide / 2) - 3 + off, Yy - j - 1, wide + 6, 1); }
    }
    for (let b = 0; b < 7; b++) {
      const by = Yy - Math.trunc(h / 3) - Math.trunc(b * h / 10), dir = ((sd >> b) & 1) === 0 ? 1 : -1, len = 10 + ((sd >> (b + 3)) & 15);
      const bx = X + Math.trunc((h - (Yy - by)) * lean / 8);
      col(22, 14, 28);
      for (let t = 0; t < len; t += 2) rect(bx + dir * t, by - Math.trunc(t / 2), 2, 2);
      if (b === 1 && (sd & 7) === 3) {
        col(30, 26, 40); rect(bx + dir * len, by - Math.trunc(len / 2), 1, 5);
        const on = (Math.trunc(clock / 9) + sd) % 23 !== 0;
        col(...(on ? [140, 120, 255] : [60, 50, 90])); rect(bx + dir * len - 1, by - Math.trunc(len / 2) + 5, 3, 3);
        if (on) light(wx + dir * len / S, y - h / S / 2, 60, 140, 120, 255, 0.6);
      }
    }
  } else if (kind === 1) { // a gravestone
    const w = z, h = z + Math.trunc(z / 2), x0 = X - Math.trunc(w / 2);
    col(0, 0, 0, 70); rect(X - z, Yy - 1, z * 2, 3);
    col(70, 64, 86); rect(x0, Yy - h, w, h); rect(x0 + 2, Yy - h - 2, w - 4, 2);
    col(100, 94, 120); rect(x0, Yy - h, 2, h); rect(x0 + 2, Yy - h - 2, w - 4, 1);
    col(40, 36, 52); rect(X - Math.trunc(w / 4), Yy - h + 4, Math.trunc(w / 2), 1); rect(X - Math.trunc(w / 4), Yy - h + 7, Math.trunc(w / 3), 1);
    if ((sd & 3) === 0) { col(80, 120, 90); rect(x0, Yy - 3, Math.trunc(w / 2), 2); }
    if ((sd & 15) === 6) { col(60, 50, 70); rect(X + 1, Yy - h + 2, 1, Math.trunc(h / 2)); }
  } else if (kind === 2) { // a cross
    col(0, 0, 0, 70); rect(X - z, Yy - 1, z * 2, 3);
    col(60, 54, 76); rect(X - 1, Yy - z - 4, 3, z + 4); rect(X - Math.trunc(z / 2), Yy - z, z, 3);
    col(90, 84, 110); rect(X - 1, Yy - z - 4, 1, z + 4);
  } else if (kind === 3) { // melted candles
    const n = 2 + (sd & 3);
    for (let c = 0; c < n; c++) {
      const x = X - 4 + c * 3, tall = 3 + ((sd >> (c * 2)) & 3) * 2;
      col(200, 190, 210); rect(x, Yy - tall, 2, tall);
      col(230, 224, 240); rect(x, Yy - tall, 1, tall);
      const flicker = (Math.trunc(clock / 6) + c + sd) % 3;
      col(110, 140, 255); rect(x, Yy - tall - 2 - (flicker === 0 ? 1 : 0), 2, 2);
      col(220, 230, 255); rect(x, Yy - tall - 1, 1, 1);
    }
    col(200, 190, 210, 160); rect(X - 5, Yy - 1, n * 3 + 2, 1);
    if ((sd & 1) === 0) light(wx, y - 6, 44, 110, 140, 255, 0.5);
  } else if (kind === 4) { // an iron fence post
    col(24, 18, 30);
    rect(X, Yy - z - 4, 2, z + 4); rect(X - 1, Yy - z - 4, 4, 1); rect(X, Yy - z - 6, 2, 2); rect(X - 14, Yy - z, 14, 1); rect(X - 14, Yy - 3, 14, 1);
  } else if (kind === 5) { // a glow-gourd
    col(0, 0, 0, 70); rect(X - 5, Yy - 1, 10, 2);
    col(110, 50, 150); rect(X - 5, Yy - 7, 10, 7);
    col(140, 70, 180); rect(X - 5, Yy - 7, 10, 1); rect(X - 1, Yy - 7, 2, 7);
    col(40, 90, 60); rect(X, Yy - 9, 1, 2);
    const on = (Math.trunc(clock / 12) + sd) % 31 !== 0;
    col(...(on ? [160, 200, 255] : [50, 30, 70])); rect(X - 3, Yy - 5, 1, 1); rect(X + 2, Yy - 5, 1, 1); rect(X - 3, Yy - 3, 6, 1);
    if (on) light(wx, y - 6, 34, 140, 180, 255, 0.4);
  } else { // bones
    col(190, 184, 200); rect(X - 4, Yy - 2, 8, 1); rect(X - 5, Yy - 3, 2, 3); rect(X + 3, Yy - 3, 2, 3);
    if ((sd & 1) === 0) { rect(X + 6, Yy - 5, 4, 4); col(30, 20, 40); rect(X + 7, Yy - 4, 1, 1); rect(X + 9, Yy - 4, 1, 1); }
  }
}

function fire(x, y, strength, sd, k = 1) {
  const X = even(sx(x)), Yy = even(sy(y));
  const h = Math.trunc(6 + strength * 14 * k), w = Math.trunc(4 + strength * 6 * k);
  col(30, 20, 40); rect(X - 4, Yy - 1, 8, 2);
  col(50, 40, 60); rect(X - 3, Yy - 2, 2, 1); rect(X + 1, Yy - 2, 2, 1);
  const flicker = (Math.trunc(clock / 4) + sd) % 3;
  for (let r = 0; r < h; r++) {
    const t = r / h, wide = Math.trunc(Math.max(1, w * (1 - t * t))) + (r % 3 === flicker ? 1 : 0);
    const sway = Math.trunc(Math.sin(clock * 0.15 + r * 0.6 + sd) * t * 2);
    col(...(t < 0.25 ? [200, 210, 255] : t < 0.55 ? [110, 120, 255] : [150, 80, 240, 220]));
    rect(X - Math.trunc(wide / 2) + sway, Yy - 2 - r, Math.max(1, wide), 1);
  }
  if ((Math.trunc(clock / 7) + sd) % 5 === 0) { col(220, 200, 255); rect(X + (sd % 5) - 2, Yy - h - 3 - (clock % 6), 1, 1); }
  light(x, y - 10, 60 + strength * 110 * k, 120, 110, 255, 0.5 + strength * 0.5);
}

// THE TALLOW HERD: a colony of three fused candles that has no legs. It travels by melting forward and pulling itself after
// its own puddle. A wick flame crowns each candle; the middle one has two dark pits in it that watch which way it is going.
function stag(x, y, face, walking) {
  const X = even(sx(x)), Yy = even(sy(y)), t = Math.trunc(clock / (walking ? 5 : 12)), spread = walking ? (t % 4) : Math.trunc(t / 2) % 2;
  col(0, 0, 0, 70); rect(X - 9, Yy - 1, 18, 2);
  col(190, 178, 190); rect(X - 8 - spread, Yy - 3, 16 + spread * 2, 3); // the puddle it is dragging
  col(226, 218, 222); rect(X - 7 - spread, Yy - 4, 14 + spread * 2, 1);
  if (walking) { col(190, 178, 190); rect(X - face * (10 + spread), Yy - 2, 3, 2); rect(X - face * (14 + spread), Yy - 1, 2, 1); } // drips left behind
  [[-5, 8, 0], [0, 14, 1], [5, 10, 2]].forEach(([dx, h, i]) => {
    const lean = walking ? face * ((t + i) % 2) : 0;
    col(226, 218, 220); rect(X + dx - 2 + lean, Yy - 4 - h, 4, h);
    col(246, 242, 240); rect(X + dx - 2 + lean, Yy - 4 - h, 1, h);
    col(196, 186, 194); rect(X + dx + 1 + lean, Yy - 4 - h, 1, h);
    for (let d = 0; d < 2; d++) rect(X + dx - 2 + lean + d * 3, Yy - 4 - h + 1 + ((t + i + d) % 3), 1, 2 + (i + d) % 2); // runnels of wax
    const flick = (t + i * 2) % 3;
    col(110, 140, 255); rect(X + dx - 1 + lean, Yy - 7 - h - flick, 2, 3 + flick);
    col(220, 232, 255); rect(X + dx - 1 + lean, Yy - 6 - h, 1, 2);
    light(x + dx, y - 24 - h, 38, 120, 140, 255, 0.35);
  });
  col(30, 20, 50); rect(X - 2 + face, Yy - 14, 1, 2); rect(X + 1 + face, Yy - 14, 1, 2); // the pits
  col(120, 150, 255); rect(X - 2 + face * 2, Yy - 14, 1, 1);
}

// THE WICKWORM: a loose coil of burnt wick that is alive only at its tip. It unspools and respools, and the lit end leans out
// and tests the air like a thought it has not finished.
function mouse(x, y, k) {
  const X = even(sx(x)), Yy = even(sy(y)), t = Math.trunc(clock / 4) + k;
  col(0, 0, 0, 60); rect(X - 4, Yy - 1, 8, 1);
  col(70, 60, 80);
  for (let q = 0; q < 6; q++) rect(X - 4 + q + (q > 3 ? 1 : 0), Yy - 1 - ((q + t) % 6 < 3 ? 1 : 0) - (q % 2), 2, 2);
  col(120, 110, 130); rect(X - 3, Yy - 3, 4, 1);
  const lean = Math.round(Math.sin(clock * 0.07 + k * 3) * 2);
  col(70, 60, 80); rect(X + 3, Yy - 4, 1, 3); rect(X + 3 + lean, Yy - 6, 1, 2);
  col(120, 150, 255); rect(X + 2 + lean, Yy - 8 - t % 2, 2, 2);
  col(230, 236, 255); rect(X + 3 + lean, Yy - 7, 1, 1);
}

function ghost(x, y, kind, seed, k, calm) {
  const X = even(sx(x)), Yy = even(sy(y + Math.sin(clock * 0.05 + seed) * 6));
  const w = [12, 18, 14][kind], h = [12, 18, 26][kind], half = w / 2;
  const a = 170 + Math.trunc(Math.sin(clock * 0.07 + k) * 40);
  const body = kind === 2 ? [110, 70, 170] : [150, 70, 210];
  col(body[0] / 3, body[1] / 3, body[2] / 2, a / 3); rect(X - half - 1, Yy - h - 1, w + 2, h + 2);
  col(...body, a); rect(X - half, Yy - h + 2, w, h - 2); rect(X - half + 2, Yy - h, w - 4, 2);
  col(body[0] + 40, body[1] + 40, body[2] + 30, a); rect(X - half + 2, Yy - h + 1, w - 4, 1); rect(X - half, Yy - h + 3, 1, Math.trunc(h / 2));
  const tail = (Math.trunc(clock / 8) + k) % 2;
  col(...body, a);
  for (let q = 0; q < w; q += 3) rect(X - half + q, Yy, 2, 2 + ((Math.trunc(q / 3) + tail) % 2) * 2);
  const eyes = Yy - h + (kind === 2 ? 5 : 3), quarter = Math.trunc(w / 4), third = Math.trunc(w / 3);
  col(...(calm ? [220, 210, 255] : [255, 255, 255])); rect(X - quarter - 2, eyes, 3, 3); rect(X + quarter - 1, eyes, 3, 3);
  col(...(calm ? [120, 100, 160] : [255, 70, 120])); rect(X - quarter - 1, eyes + 1, 1, 1); rect(X + quarter - 1, eyes + 1, 1, 1);
  col(30, 10, 40, a); rect(X - third, eyes + 4, Math.trunc(w * 2 / 3), 1);
  if (!calm) {
    rect(X - third, eyes + 3, 1, 1); rect(X + third - 1, eyes + 3, 1, 1);
    col(255, 255, 255, a); rect(X - 1, eyes + 4, 1, 1); rect(X + 1, eyes + 4, 1, 1);
  }
  if (kind === 2) {
    col(70, 40, 110, a); rect(X - half - 2, Yy - Math.trunc(h / 2), 2, 4); rect(X + half, Yy - Math.trunc(h / 2), 2, 4);
    light(x, y - 10, 50, 170, 100, 255, 0.35);
  }
}

function wisp(w, k) {
  const X = even(sx(w.x)), Yy = even(sy(w.y - 30 + Math.sin(clock * 0.1 + k) * 5));
  col(200, 180, 255, 40); rect(X - 7, Yy - 7, 14, 14);
  col(...[[200, 180, 255], [160, 255, 240], [255, 200, 255]][(Math.trunc(clock / 3) + k) % 3]);
  rect(X - 2, Yy - 2, 4, 4); rect(X - 1, Yy - 4, 2, 8); rect(X - 4, Yy - 1, 8, 2);
  col(255, 255, 255); rect(X - 1, Yy - 1, 2, 2);
  for (let q = 1; q < 5; q++) { col(200, 180, 255, 160 - q * 30); rect(X - q * 2 - 2, Yy + q, 2, 1); }
  light(w.x, w.y - 30, 70, 200, 180, 255, 0.7);
}

function brazier(x, y, k, lit) {
  const X = even(sx(x)), Yy = even(sy(y));
  col(0, 0, 0, 80); rect(X - 28, Yy - 2, 56, 5);
  col(36, 30, 48); rect(X - 6, Yy - 28, 12, 28); rect(X - 16, Yy - 4, 32, 4);
  col(50, 44, 64); rect(X - 6, Yy - 28, 2, 28);
  col(56, 50, 72); rect(X - 24, Yy - 40, 48, 12);
  col(80, 72, 100); rect(X - 24, Yy - 40, 48, 2);
  col(40, 34, 54); rect(X - 20, Yy - 30, 40, 2);
  col(30, 24, 40);
  for (let q = -20; q <= 18; q += 8) rect(X + q, Yy - 44, 4, 4);
  if (lit) {
    fire(x - 10, y - 70, 1, k * 7, 2); fire(x + 10, y - 70, 1, k * 7 + 3, 2); fire(x, y - 76, 1, k * 7 + 5, 2);
    light(x, y - 70, 320, 140, 120, 255, 1);
    return;
  }
  // a cold bowl still calls to you: a pale beam straight up into the sky
  const pulse = Math.trunc(70 + 30 * Math.sin(clock * 0.08 + k));
  for (let j = Yy - 44; j > Yy - 300 && j > -2; j -= 2) {
    const a = Math.max(0, pulse - Math.trunc((Yy - 44 - j) / 8));
    col(170, 150, 255, a); rect(X - 6, j, 12, 2);
    col(220, 210, 255, a * 2); rect(X - 1, j, 2, 2);
  }
  light(x, y - 40, 200, 150, 130, 255, 0.6);
  if (Math.trunc(clock / 30) % 2 === 0) { col(200, 190, 255); rect(X - 2, Yy - 48, 4, 4); }
}

const risen = new Map(); // grave -> the tick this screen first saw it open
function grave(x, y, k, dug) {
  const X = even(sx(x)), Yy = even(sy(y));
  if (dug < M.DIG) {
    risen.delete(k);
    col(44, 18, 70); rect(X - 9, Yy - 4, 18, 5);
    col(58, 26, 90); rect(X - 7, Yy - 6, 14, 2);
    const dig = Math.trunc(dug / M.DIG * 8);
    if (dig > 0) { col(10, 4, 16); rect(X - Math.trunc(dig / 2), Yy - 4, dig, 3); }
    if ((Math.trunc(clock / 8) + k) % 6 < 3) { col(170, 220, 255, 140); rect(X - 3 + (k % 5), Yy - 8 - (Math.trunc(clock / 4) + k) % 6, 1, 2); }
    light(x, y - 4, 24, 150, 210, 255, 0.4);
    return;
  }
  col(10, 4, 16); rect(X - 7, Yy - 4, 14, 4);
  col(60, 30, 80); rect(X - 9, Yy - 1, 4, 2); rect(X + 6, Yy - 1, 4, 2);
  if (!risen.has(k)) risen.set(k, clock);
  const t = clock - risen.get(k);
  if (t >= 400) return;
  const rise = Math.trunc(t / 6), a = Math.max(0, 230 - t * 0.6);
  col(190, 230, 255, a); rect(X - 3, Yy - 12 - rise, 6, 7); rect(X - 2, Yy - 14 - rise, 4, 2); rect(X - 1, Yy - 5 - rise, 2, 3);
  col(40, 60, 100, a); rect(X - 2, Yy - 10 - rise, 1, 1); rect(X + 1, Yy - 10 - rise, 1, 1);
  light(x, y - 20 - rise / S, 40, 180, 220, 255, a / 255);
}

// THE SNUFFER: a pale bell with one slit in it that rises out of the dirt over a grave, rocking, looking for a flame to put out.
function mole(x, y, t) { // t runs 0 to 120 while it is up
  const X = even(sx(x)), Yy = even(sy(y));
  const up = Math.max(0, Math.min(8, Math.trunc(Math.min(t, 120 - t) / 3))), rock = Math.round(Math.sin(t * 0.25) * (up > 3 ? 1 : 0));
  col(30, 12, 44); rect(X - 6, Yy - 2, 12, 3);
  if (!up) return;
  col(150, 140, 160); rect(X - 4 + rock, Yy - 2 - up, 8, up);
  col(200, 192, 210); rect(X - 3 + rock, Yy - 3 - up, 6, 1); rect(X - 2 + rock, Yy - 4 - up, 4, 1);
  col(210, 202, 218); rect(X - 4 + rock, Yy - 2 - up, 1, up);
  col(110, 100, 124); rect(X + 3 + rock, Yy - 2 - up, 1, up);
  if (up > 3) { col(20, 10, 30); rect(X - 3 + rock, Yy - 1 - up, 6, 1); col(255, 120, 180); rect(X - 1 + rock + (t % 20 < 10 ? 0 : 1), Yy - 1 - up, 1, 1); } // the slit, and what is looking out
  if (up > 6) { col(255, 255, 255, 60); rect(X - 5 + rock, Yy - 12, 1, 3); rect(X + 5 + rock, Yy - 11, 1, 2); } // the smoke it breathes
}

// THE CINDER-SHEET: a flat black flake of burnt paper with embers in it, that flies by flapping its whole self in half.
function crow(x, y, k, flying) {
  const X = even(sx(x)), Yy = even(sy(y - (flying ? 50 : 0))), f = (Math.trunc(clock / 4) + k) % 3;
  if (flying) { col(0, 0, 0, 50); rect(sx(x) - 3, sy(y), 7, 2); }
  col(16, 10, 22);
  if (f === 0) { rect(X - 5, Yy - 3, 10, 3); rect(X - 3, Yy - 4, 6, 1); }
  else if (f === 1) { rect(X - 4, Yy - 5, 3, 4); rect(X + 1, Yy - 5, 3, 4); rect(X - 1, Yy - 3, 2, 2); }
  else { rect(X - 2, Yy - 7, 4, 6); rect(X - 1, Yy - 8, 2, 1); }
  col(60, 50, 70); rect(X - 4, Yy - 3, 1, 1); rect(X + 3, Yy - 2, 1, 1);
  for (let e = 0; e < 3; e++) { col(255, ((clock >> 3) + e + k) % 3 ? 90 : 160, 40); rect(X - 3 + e * 3, Yy - 3 - (e % 2) - (f === 2 ? 2 : 0), 1, 1); }
  if (flying) { col(80, 70, 90, 140); rect(X - 1, Yy + 1 + (Math.trunc(clock / 5) + k) % 3, 1, 1); } // ash trailing down
}

function waxwright(ws) {
  const y = M.Y(ws, M.HUT[1]);
  for (let q = 0; q < 10; q++) {
    const a = q * Math.PI / 5, x = sx(M.WAX[0] + Math.cos(a) * 46), j = sy(y + Math.sin(a) * 26);
    col(220, 210, 226); rect(x, j - 4, 2, 4);
    col(120, 150, 255); rect(x, j - 6 - (Math.trunc(clock / 5) + q) % 2, 2, 2);
  }
  const x = even(sx(M.WAX[0])), j = even(sy(y));
  col(0, 0, 0, 80); rect(x - 6, j - 1, 12, 2);
  col(226, 218, 220); rect(x - 4, j - 22, 8, 22);
  col(245, 240, 240); rect(x - 4, j - 22, 2, 22);
  col(205, 196, 200); rect(x - 6, j - 3, 12, 3); rect(x + 3, j - 16, 2, 6); rect(x - 5, j - 15, 2, 5); rect(x - 7, j - 14, 3, 2); rect(x + 4, j - 13, 3, 2);
  const flicker = Math.trunc(clock / 5) % 3;
  col(110, 140, 255); rect(x - 3, j - 30 - flicker, 6, 8 + flicker);
  col(200, 220, 255); rect(x - 2, j - 27, 4, 4);
  col(20, 20, 60); rect(x - 2, j - 26, 1, 1); rect(x + 1, j - 26, 1, 1);
  light(M.WAX[0], y - 26, 90, 120, 150, 255, 0.8);
}

/** The purple sand: ripples, darker hollows, lilac grit. */
function sand() {
  for (let y = 0; y < LH; y += 2) {
    for (let x = 0; x < LW; x += 2) {
      const wx = cx + x / S, wy = cy + y / S;
      const d = Math.sin(wx * 0.0021 + Math.sin(wy * 0.0013) * 2) * 0.5 + Math.sin(wy * 0.0031 + wx * 0.0008) * 0.5;
      const v = Math.trunc(d * 7);
      let r = 67 + v, gr = 31 + Math.trunc(v / 2), b = 105 + v;
      const h = (Math.imul(Math.floor(wx / 8), 73856093) ^ Math.imul(Math.floor(wy / 8), 19349663)) >>> 5;
      if (h % 11 === 0) { r -= 10; gr -= 6; b -= 12; } else if (h % 29 === 0) { r += 22; gr += 14; b += 26; }
      g.fillStyle = `rgb(${r},${gr},${b})`;
      g.fillRect(x, y, 2, 2);
    }
  }
}

/** The dark, with pools of light, in 8 pixel blocks. */
function darkness(done) {
  const L = new Float32Array(GW * GH), R = new Float32Array(GW * GH), Gr = new Float32Array(GW * GH), B = new Float32Array(GW * GH);
  for (const [lx, ly, radius, r, gr, b, k] of lights) {
    const c0 = Math.max(0, Math.trunc((lx - radius) / 4)), c1 = Math.min(GW - 1, Math.trunc((lx + radius) / 4));
    const r0 = Math.max(0, Math.trunc((ly - radius / 1.2) / 4)), r1 = Math.min(GH - 1, Math.trunc((ly + radius / 1.2) / 4));
    for (let row = r0; row <= r1; row++) {
      for (let c = c0; c <= c1; c++) {
        const dx = c * 4 - lx, dy = (row * 4 - ly) * 1.2, d = Math.sqrt(dx * dx + dy * dy);
        if (d >= radius) continue;
        const v = (1 - d / radius) * k, i = row * GW + c;
        L[i] += v; R[i] += r * v; Gr[i] += gr * v; B[i] += b * v;
      }
    }
  }
  const a = dark.data.data, c = glow.data.data;
  for (let i = 0; i < GW * GH; i++) {
    const level = L[i], at = i * 4, n = Math.max(0.01, level);
    a[at] = 8; a[at + 1] = 2; a[at + 2] = 20;
    a[at + 3] = Math.round((done ? 55 : 105) * Math.max(0, 1 - Math.min(1, level)) / 20) * 20;
    c[at] = Math.min(255, R[i] / n); c[at + 1] = Math.min(255, Gr[i] / n); c[at + 2] = Math.min(255, B[i] / n);
    c[at + 3] = level > 0.05 ? Math.min(1, level) * 40 : 0;
  }
  for (const layer of [dark, glow]) {
    layer.g.putImageData(layer.data, 0, 0);
    g.drawImage(layer.canvas, 0, 0, GW * 4, GH * 4);
  }
}

export function paintHollow(screen, ws, camX, camY, tick, viewer) {
  if (!low) {
    low = small(LW, LH);
    for (const layer of [dark = small(GW, GH), glow = small(GW, GH)]) layer.data = layer.g.createImageData(GW, GH);
  }
  g = low.g;
  g.imageSmoothingEnabled = false;
  clock = tick; cx = camX; cy = camY; lights = [];
  const m = M.land(), at = y => M.Y(ws, y);
  sand();
  deepGround(api, ws);

  const order = [];
  const inLow = { ctx: g, k: W / LW };
  const FB = m.FB, top = Math.min(at(cy), at(cy + H));
  for (let by = Math.trunc(top / FB) - 1; by <= Math.trunc((top + H) / FB) + 2; by++) {
    for (let bx = Math.trunc(cx / FB) - 1; bx <= Math.trunc((cx + W) / FB) + 1; bx++) {
      if (bx < 0 || by < 0 || bx >= m.FBW || by >= m.FBH) continue;
      for (const o of m.scen[by * m.FBW + bx]) if (onScreen(o[1], at(o[2]), 140)) order.push([at(o[2]), () => scenery(o, at(o[2])), `scenery ${o[1]},${o[2]}`]);
    }
  }
  m.fires.forEach(([x, y, , seed], k) => { if (onScreen(x, at(y), 60)) order.push([at(y), () => fire(x, at(y), M.fireStrength(ws, k), seed), `fire ${k}`]); });
  // waxstags wander their own patch, with their wickmice about them
  const stags = m.stags.map(([x, y, seed]) => {
    const p = tick * 0.003 + seed;
    return [x + Math.sin(p) * 160, at(y) + Math.cos(p * 0.77) * 90, Math.cos(p) < 0 ? -1 : 1];
  });
  stags.forEach(([x, y, face], i) => { if (onScreen(x, y, 60)) order.push([y, () => stag(x, y, face, true), `stag ${i}`]); });
  m.mice.forEach(([k, seed], i) => {
    let x = stags[k][0] + Math.cos(tick * 0.02 + seed) * 40, y = stags[k][1] + 20 + Math.sin(tick * 0.03 + seed) * 16;
    const d = Math.hypot(x - viewer.x, y - viewer.y);
    if (d < 90 && d > 1) { x += (x - viewer.x) / d * (90 - d); y += (y - viewer.y) / d * (90 - d); } // they scatter from you
    if (onScreen(x, y, 20)) order.push([y, () => mouse(x, y, i), `mouse ${i}`]);
  });
  M.BRAZIER.forEach(([x, y], k) => { if (onScreen(x, at(y), 80)) order.push([at(y), () => brazier(x, at(y), k, ws.lit[k]), `brazier ${k}`]); });
  m.souls.forEach(([x, y], k) => { if (onScreen(x, at(y), 40)) order.push([at(y), () => grave(x, at(y), k, ws.dug[k] ?? 0), `grave ${k}`]); });
  m.sticks.forEach(([x, y], k) => {
    if (ws.taken[k] || !onScreen(x, at(y), 20)) return;
    apart(`stick ${k}`, () => {
    const X = even(sx(x)), Yy = even(sy(at(y)));
    col(90, 60, 40); rect(X - 6, Yy - 2, 12, 2); rect(X + 2, Yy - 4, 2, 2);
    col(130, 90, 60); rect(X - 6, Yy - 2, 12, 1);
    if ((Math.trunc(tick / 20) + k) % 4 === 0) { col(255, 255, 220); rect(X, Yy - 3, 1, 1); }
    }, inLow);
  });
  for (const [x, y, seed] of m.moles) {
    const t = (tick + seed * 7) % 720;
    if (t < 120 && onScreen(x, at(y), 20)) order.push([at(y), () => mole(x, at(y), t), `mole ${x},${y}`]);
  }
  if (onScreen(M.HUT[0], at(M.HUT[1]), 200)) order.push([at(M.HUT[1]), () => waxwright(ws), 'waxwright']);
  deepOrder(api, ws, viewer, order);
  order.sort((a, b) => a[0] - b[0]).forEach(o => apart(o[2], o[1], inLow));

  // moths round the brightest fires
  m.fires.forEach(([x, y], k) => {
    if (!onScreen(x, at(y), 40) || M.fireStrength(ws, k) < 0.5) return;
    for (let i = 0; i < 2; i++) {
      apart(`fire moth ${k},${i}`, () => {
      const a = tick * 0.08 * (i === 0 ? 1 : -1.3) + k, X = sx(x + Math.cos(a) * 26), Yy = sy(at(y) - 30 + Math.sin(a * 1.3) * 12);
      col(210, 200, 230); rect(X - 1, Yy, 1, 1); rect(X + 1, Yy, 1, 1);
      col(120, 110, 140); rect(X, Yy, 1, 1);
      }, inLow);
    }
  });
  // bone crows burst up when you come near
  m.crows.forEach(([x, y, seed], k) => {
    const d = Math.hypot(x - viewer.x, at(y) - viewer.y);
    const away = d < 200 ? (200 - d) * 2 : 0;
    const px = x + Math.cos(seed) * away, py = at(y) + Math.sin(seed) * away;
    if (onScreen(px, py, 30)) apart(`crow ${k}`, () => crow(px, py, k, away > 0), inLow);
  });
  m.ghosts.forEach(([, , kind, seed], k) => {
    const near = ws.near[k];
    const [x, y] = near ? [near.x, near.y] : M.ghostHome(ws, k, tick);
    if (onScreen(x, y, 60)) apart(`ghost ${k}`, () => ghost(x, y, kind, seed, k, M.calmAt(ws, x, y)), inLow);
  });
  ws.wisps.forEach((w, k) => { if (!ws.caught[k] && onScreen(w.x, w.y, 60)) apart(`wisp ${k}`, () => wisp(w, k), inLow); });
  light(viewer.x, viewer.y - 20, viewer.torch ? 170 : 70, 170, 150, 255, 0.9);
  darkness(ws.done);
  // fog banks drifting
  for (let k = 0; k < 14; k++) {
    const fx = ((k * 1777 + tick * 0.3 * (1 + k % 3)) % (M.MW + 800)) - 400, fy = (k * 613) % M.MH;
    const X = sx(fx), Yy = sy(fy), fw = Math.trunc((300 + (k % 4) * 120) * S), fh = Math.trunc((40 + (k % 3) * 20) * S);
    if (X > LW || X + fw < 0 || Yy > LH || Yy + fh < 0) continue;
    col(150, 120, 200, 14); rect(X, Yy, fw, fh); rect(X + fw / 5, Yy - fh / 3, fw * 3 / 5, fh / 3);
  }

  screen.ctx.imageSmoothingEnabled = false;
  screen.ctx.drawImage(low.canvas, 0, 0, W, H);
}

/** The stick or torch in someone's hand. */
export function overHollow(screen, player, x, y) {
  if (!player.stick && !player.torch) return;
  const hx = x + 12, hy = y - 10;
  screen.color(110, 76, 50); screen.fill(hx, hy - 14, 3, 16);
  screen.color(150, 110, 70); screen.fill(hx, hy - 14, 1, 16);
  if (!player.torch) return;
  const f = Math.floor(performance.now() / 80) % 3;
  screen.color(140, 110, 255); screen.fill(hx - 2, hy - 24 - f, 7, 10 + f);
  screen.color(200, 210, 255); screen.fill(hx, hy - 20, 3, 5);
}

/** The ghost's fright, and the arrow to what comes next. `x, y` is where this player is on the screen. */
export function shadeHollow(screen, ws, x, y, tick, player) {
  if (player.spooked > 60) { screen.color(140, 60, 220, (player.spooked - 60) * 4); screen.fill(0, 0, W, H); }
  const to = M.hollowhall.next(ws, player);
  if (!to) return;
  const dx = to[0] - player.x, dy = to[1] - player.y;
  if (Math.hypot(dx, dy) < 260) return;
  const a = Math.atan2(dy, dx);
  const ax = Math.max(16, Math.min(W - 16, Math.trunc(W / 2 + Math.cos(a) * 270)));
  const ay = Math.max(16, Math.min(H - 50, Math.trunc(H / 2 + Math.sin(a) * 170)));
  screen.color(190, 160, 255, 230);
  screen.poly([ax + Math.cos(a) * 11, ax + Math.cos(a + 2.5) * 8, ax + Math.cos(a - 2.5) * 8], [ay + Math.sin(a) * 11, ay + Math.sin(a + 2.5) * 8, ay + Math.sin(a - 2.5) * 8]);
  screen.shadowed(to[2], Math.max(4, Math.min(W - 4 - textWidth(to[2]), ax - textWidth(to[2]) / 2)), ay + 10, 1, rgb(200, 180, 255));
}

export const bannerHollow = ws => `BRAZIERS ${ws.lit.filter(Boolean).length}/6`;
