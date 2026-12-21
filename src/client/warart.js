// The war on Empyrean, drawn: Aurelia (white stone, gold, sky glass, too many eyes) and Cinderhold (basalt, horn, fire, too many teeth),
// their soldiers and marshals, the banners on the line and everything that is thrown. Buildings are painted once each, square by square
// (3 screen pixels to a square), lit from the top left with a darker line round them. Drawing only.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as War from '../sim/war.js';
import { BUILT, SIDES, CITIES, ENGINES, STANDARDS, POND, at, cityAt, ground, other } from '../sim/warcity.js';
import { edge } from '../sim/empyrean.js';
import { hash, noise } from '../sim/smallplanet.js';
import { shadow, holdBar } from './planetdraw.js';
import { textWidth } from './pixeltext.js';
import { rgb } from './g.js';

const S = 3;
// ---- colours: [light, main, shade, dark] ----
const LOOK = {
  up: { ink: '#5a4634', wall: ['#fffcf0', '#eee4cc', '#d0c2a2', '#a8967a'], roof: ['#fff0a0', '#f0c448', '#cc922a', '#96601e'], alt: ['#c4e8ff', '#7ab4ec', '#4e80c4', '#32548c'],
    trim: ['#ffffff', '#f6d874', '#cc9a34', '#8c6220'], glass: ['#e8fbff', '#8cd4f8', '#4a96d0'], door: ['#a87848', '#7c5230'], cloth: ['#8cc4ff', '#4a86dc', '#3060ac'], glow: '#fff6c0', dark: '#4c4260' },
  down: { ink: '#0e060c', wall: ['#8c7686', '#5e4a58', '#403040', '#281c2a'], roof: ['#f07848', '#b83828', '#80201e', '#501216'], alt: ['#6c5a74', '#463852', '#30243a', '#1e1626'],
    trim: ['#fff4d0', '#dcc89c', '#a88e66', '#6c563e'], glass: ['#fff4a0', '#ffb030', '#e45a18'], door: ['#5c2420', '#341014'], cloth: ['#ff7048', '#cc2c28', '#841820'], glow: '#ffd050', dark: '#1a0a10' },
};

/** A sheet of squares to paint on, and what comes of it: a picture with a line round it. */
function sheet(w, h, ink, paint) {
  const c = new Array(w * h).fill(null);
  const b = {
    w, h,
    set(x, y, col) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h) c[y * w + x] = col; },
    get: (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? c[y * w + x] : null),
    rect(x, y, a, d, col) { for (let j = 0; j < d; j++) for (let i = 0; i < a; i++) b.set(x + i, y + j, col); },
    /** Stonework: lit on the left, shaded on the right, in courses. */
    stone(x, y, a, d, t, courses = 4) {
      for (let j = 0; j < d; j++) for (let i = 0; i < a; i++) {
        let col = i < 2 ? t[0] : i >= a - Math.max(2, a / 6 | 0) ? t[2] : t[1];
        if (courses && j % courses === courses - 1 && i >= 2) col = i >= a - 3 ? t[3] : t[2];
        else if (courses && i > 2 && i < a - 3 && (i + (Math.floor(j / courses) % 2) * 4) % 8 === 0) col = t[2];
        if (j === 0) col = t[0];
        b.set(x + i, y + j, col);
      }
    },
    /** Rows of half-widths going down from (x, y): a roof, a dome, a spike. */
    taper(x, y, widths, t, band = 0) {
      widths.forEach((q, j) => { for (let i = -q; i <= q; i++) { const k = q ? i / q : 0; b.set(x + i, y + j, band && j % band === band - 1 ? t[k > 0.4 ? 3 : 2] : k < -0.55 ? t[0] : k > 0.62 ? t[3] : k > 0.2 ? t[2] : t[1]); } });
    },
    dome(x, y, r, t, tall = 1) { const n = Math.round(r * tall); b.taper(x, y - n, Array.from({ length: n }, (_, j) => Math.round(r * Math.sqrt(1 - ((n - j - 1) / n) ** 2 * 0.98))), t); },
    line(x0, y0, x1, y1, col) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) b.set(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, col); },
  };
  paint(b);
  const canvas = Object.assign(document.createElement('canvas'), { width: w + 2, height: h + 2 }), ctx = canvas.getContext('2d');
  for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
    const col = b.get(x, y) ?? (b.get(x - 1, y) || b.get(x + 1, y) || b.get(x, y - 1) || b.get(x, y + 1) ? ink : null);
    if (col) { ctx.fillStyle = col; ctx.fillRect(x + 1, y + 1, 1, 1); }
  }
  return canvas;
}

// ---- parts ----
const steps = (n, f) => Array.from({ length: n }, (_, j) => Math.round(f(j)));
function windowAt(b, L, x, y, h = 6) { // arched and paned in the light; a slit with fire in it below
  b.rect(x - 1, y + 1, 5, h, L.dark); b.set(x, y, L.dark); b.set(x + 1, y, L.dark); b.set(x + 2, y, L.dark);
  b.rect(x, y + 1, 3, h - 1, L.glass[1]); b.rect(x, y + 1, 1, h - 1, L.glass[0]); b.rect(x + 2, y + 2, 1, h - 2, L.glass[2]);
}
function doorAt(b, L, x, y, w, h) { // its foot on the row y
  b.rect(x - 1, y - h, w + 2, h, L.trim[2]); b.rect(x, y - h - 1, w, 1, L.trim[1]);
  b.rect(x, y - h + 1, w, h - 1, L.door[0]); b.rect(x + Math.floor(w / 2), y - h + 1, 1, h - 1, L.door[1]); b.rect(x + w - 1, y - h + 1, 1, h - 1, L.door[1]);
}
function eye(b, L, x, y, r, side) { // the light watches; the fire watches back
  for (let j = -r; j <= r; j++) { const q = Math.round((r * 1.7) * (1 - Math.abs(j) / (r + 0.6))); for (let i = -q; i <= q; i++) b.set(x + i, y + j, side === 'up' ? '#ffffff' : '#ffd050'); }
  const i = Math.max(1, Math.floor(r * 0.6));
  if (side === 'up') { b.rect(x - i, y - i, i * 2 + 1, i * 2 + 1, L.cloth[1]); b.rect(x - (i >> 1), y - (i >> 1), (i >> 1) * 2 + 1, (i >> 1) * 2 + 1, '#1c2444'); } else b.rect(x, y - r + 1, 1, r * 2 - 1, '#1a0508');
}
function horns(b, L, x, y, r, tall) { // a pair, curling up
  for (const s of [-1, 1]) for (let j = 0; j < tall; j++) { const w = Math.max(1, Math.round((1 - j / tall) * 3)), cx = x + s * (r + Math.sin(j / tall * 2.4) * tall * 0.4); for (let i = 0; i < w; i++) b.set(cx + i * s, y - j, L.trim[j > tall * 0.7 ? 0 : i ? 2 : 1]); }
}
function halo(b, L, x, y, r) { for (let i = -r; i <= r; i++) { b.set(x + i, y + (Math.abs(i) > r - 2 ? 0 : 1), L.trim[2]); if (Math.abs(i) < r - 1) b.set(x + i, y - 1, L.trim[1]); } }
function battlements(b, x, y, w, t) { for (let i = 0; i < w; i += 6) { b.rect(x + i, y, Math.min(4, w - i), 4, t[1]); b.rect(x + i, y, 1, 4, t[0]); b.rect(x + i, y, Math.min(4, w - i), 1, t[0]); if (i + 3 < w) b.rect(x + i + 3, y + 1, 1, 3, t[2]); } }
function spikes(b, x, y, w, t, step = 7, tall = 6) { for (let i = 3; i < w - 1; i += step) b.taper(x + i, y - tall, steps(tall, j => j * 2 / tall), t); }
function fangs(b, x, y, w, col, up = false) { for (let i = 0; i < w; i++) { const n = [3, 2, 1, 0][i % 4]; for (let j = 0; j < n; j++) b.set(x + i, y + (up ? -j : j), col); } }
function cloth(b, L, x, y, w, h, side) { b.rect(x, y, w, h, L.cloth[1]); b.rect(x, y, 1, h, L.cloth[0]); b.rect(x + w - 1, y, 1, h, L.cloth[2]); for (let i = 0; i < w; i++) if (i % 3 !== 1) b.set(x + i, y + h, L.cloth[1]); const m = x + (w >> 1), k = y + (h >> 1); if (side === 'up') { b.rect(m - 1, k - 1, 3, 3, L.trim[1]); b.set(m, k, '#1c2444'); } else { b.set(m - 1, k - 2, L.trim[1]); b.set(m + 1, k - 2, L.trim[1]); b.rect(m - 1, k - 1, 3, 2, L.trim[1]); b.set(m, k + 1, L.trim[1]); } }

// ---- the buildings: [squares wide, squares tall, paint(b, L, side, n)] ----
const MAKE = {
  wall: [40, 32, (b, L, side) => { b.stone(0, 6, 40, 26, L.wall); side === 'up' ? battlements(b, 0, 2, 40, L.wall) : spikes(b, 0, 7, 40, L.trim, 8, 6); b.rect(0, 8, 40, 2, L.trim[1]); b.rect(0, 10, 40, 1, L.trim[3]); b.rect(0, 29, 40, 3, L.wall[2]); }],
  inner: [40, 38, (b, L, side) => { b.stone(0, 6, 40, 32, side === 'up' ? L.wall : L.alt); side === 'up' ? battlements(b, 0, 2, 40, L.roof) : spikes(b, 0, 7, 40, L.roof, 5, 7); b.rect(0, 9, 40, 2, L.trim[1]); b.rect(0, 11, 40, 1, L.trim[3]); for (const x of [8, 28]) cloth(b, L, x, 14, 7, 12, side); }],
  tower: [34, 74, (b, L, side, n) => {
    const t = L.wall;
    b.stone(4, 28, 26, 46, t); b.rect(2, 26, 30, 3, L.trim[1]); b.rect(2, 29, 30, 1, L.trim[3]); b.rect(2, 71, 30, 3, t[2]);
    if (side === 'up') { battlements(b, 2, 22, 30, t); b.stone(8, 16, 18, 8, t, 0); b.dome(17, 17, 10, n ? L.roof : L.alt, 1.1); b.rect(16, 2, 2, 4, L.trim[1]); halo(b, L, 17, 2, 5); }
    else { b.taper(17, 4, steps(22, j => 1 + j * 0.62 + Math.sin(j * 0.6)), n ? L.roof : L.alt, 5); horns(b, L, 16, 25, 12, 16); }
    windowAt(b, L, 15, 38, 8); if (n) cloth(b, L, 13, 50, 9, 14, side); else windowAt(b, L, 15, 54, 7);
  }],
  house: [38, 50, (b, L, side, n) => {
    const k = n % 4, r = k % 2 ? L.alt : L.roof;
    b.stone(4, 26, 30, 24, L.wall, 5); b.rect(4, 47, 30, 3, L.wall[2]);
    if (side === 'up') {
      if (k === 0) { b.taper(19, 9, steps(18, j => 2 + j), r, 4); b.rect(18, 5, 2, 5, L.trim[1]); }
      else if (k === 1) { b.rect(3, 24, 32, 3, L.trim[1]); b.dome(19, 25, 15, r, 1); b.rect(18, 6, 2, 5, L.trim[1]); }
      else if (k === 2) { b.stone(6, 14, 26, 14, L.wall, 5); b.rect(3, 25, 32, 2, L.trim[1]); battlements(b, 5, 10, 28, L.wall); windowAt(b, L, 17, 16); for (const x of [7, 26]) { b.rect(x, 7, 5, 4, '#7cc070'); b.rect(x, 7, 2, 2, '#b4e8a0'); } } // a garden on the roof
      else { b.taper(12, 13, steps(14, j => 1 + j * 0.8), r, 4); b.taper(27, 10, steps(17, j => 1 + j * 0.55), L.roof, 4); b.rect(2, 26, 34, 2, L.trim[1]); }
    } else if (k === 0) { b.taper(19, 4, steps(23, j => 1 + j * 0.75 + (j % 6 > 3 ? 1 : 0)), r, 6); b.rect(18, 1, 1, 4, L.trim[0]); }
    else if (k === 1) { b.taper(19, 12, steps(15, j => 6 + j * 0.8), r, 4); horns(b, L, 18, 18, 8, 14); }
    else if (k === 2) { b.stone(6, 16, 26, 12, L.wall, 5); spikes(b, 5, 17, 28, L.trim, 6, 7); windowAt(b, L, 17, 19); b.rect(26, 6, 5, 11, L.wall[2]); b.rect(26, 6, 5, 2, L.trim[1]); b.rect(27, 4, 3, 2, L.glass[1]); }
    else { for (const [x, y] of [[10, 10], [19, 5], [28, 12]]) b.taper(x, y, steps(27 - y, j => 0.5 + j * 0.28), r, 5); b.rect(3, 26, 32, 2, L.trim[2]); }
    doorAt(b, L, 16, 50, 7, 13); windowAt(b, L, 8, 33); windowAt(b, L, 27, 33);
    if (side === 'down') fangs(b, 16, 38, 7, L.trim[0]);
  }],
  barracks: [92, 58, (b, L, side, n) => {
    b.stone(4, 24, 84, 34, L.wall); b.rect(2, 22, 88, 3, L.trim[1]); b.rect(2, 25, 88, 1, L.trim[3]);
    if (side === 'up') { battlements(b, 3, 18, 86, L.wall); for (const x of [16, 76]) { b.stone(x - 8, 14, 17, 12, L.wall, 0); b.dome(x, 15, 10, n ? L.alt : L.roof, 0.9); } } else { b.taper(46, 6, steps(17, j => 26 + j * 1.1), n ? L.alt : L.roof, 4); horns(b, L, 45, 14, 34, 14); spikes(b, 22, 7, 48, L.trim, 8, 6); }
    doorAt(b, L, 37, 58, 18, 22); if (side === 'down') { fangs(b, 37, 37, 18, L.trim[0]); }
    for (const x of [10, 22, 64, 76]) { b.taper(x + 3, 38, [3, 3, 3, 3, 2, 2, 1, 0], L.cloth.concat(L.ink)); b.set(x + 3, 40, L.trim[1]); b.set(x + 3, 41, L.trim[1]); } // shields along the wall
    for (const x of [12, 30, 60, 78]) windowAt(b, L, x, 28, 5);
  }],
  stall: [36, 30, (b, L, side, n) => {
    b.rect(3, 10, 2, 20, L.trim[2]); b.rect(31, 10, 2, 20, L.trim[3]);
    for (let i = 0; i < 34; i++) for (let j = 0; j < 9; j++) b.set(1 + i, 3 + j, (Math.floor((i + n * 2) / 4) % 2 ? L.cloth : L.trim)[j < 2 ? 0 : j > 6 ? 2 : 1]);
    for (let i = 0; i < 34; i++) if (i % 4 !== 3) b.set(1 + i, 12, (Math.floor((i + n * 2) / 4) % 2 ? L.cloth : L.trim)[2]);
    b.stone(2, 20, 32, 9, [L.door[0], L.door[0], L.door[1], L.door[1]], 4);
    const goods = side === 'up' ? [['#ffd860', '#fff4b0'], ['#ff9cc0', '#ffd8e8'], ['#8cd4f8', '#e0f8ff']] : [['#e8dcc0', '#fff8e0'], ['#d83830', '#ff8060'], ['#9c60c8', '#d0a0f0']];
    for (let i = 0; i < 5; i++) { const [c, l] = goods[(i + n) % 3]; b.rect(5 + i * 6, 16, 4, 4, c); b.rect(5 + i * 6, 16, 2, 2, l); if ((i + n) % 2) b.rect(6 + i * 6, 14, 2, 2, c); }
  }],
  library: [112, 74, (b, L, side) => {
    b.stone(6, 30, 100, 40, L.wall); b.rect(2, 68, 108, 3, L.wall[1]); b.rect(0, 71, 112, 3, L.wall[2]);
    for (let i = 0; i < 7; i++) { const x = 11 + i * 14; b.rect(x, 36, 6, 32, L.wall[1]); b.rect(x, 36, 2, 32, L.wall[0]); b.rect(x + 5, 36, 1, 32, L.wall[3]); b.rect(x - 1, 34, 8, 2, L.trim[1]); b.rect(x - 1, 66, 8, 2, L.trim[2]); if (i < 6 && i !== 3) windowAt(b, L, x + 8, 42, 14); }
    b.rect(3, 28, 106, 5, L.trim[1]); b.rect(3, 32, 106, 1, L.trim[3]);
    if (side === 'up') { b.taper(56, 10, steps(18, j => 2 + j * 2.9), L.wall); eye(b, L, 56, 20, 5, side); for (const x of [14, 98]) { b.dome(x, 28, 10, L.alt, 1); b.rect(x, 13, 1, 5, L.trim[1]); } } // an eye over the door: it reads you first
    else { b.taper(56, 6, steps(22, j => 6 + j * 2 + (j % 5 > 2 ? 3 : 0)), L.alt, 5); eye(b, L, 56, 19, 5, side); horns(b, L, 55, 26, 46, 20); }
    doorAt(b, L, 50, 68, 13, 20);
  }],
  temple: [128, 96, (b, L, side) => {
    b.rect(0, 92, 128, 4, L.wall[2]); b.rect(4, 88, 120, 4, L.wall[1]); b.stone(10, 48, 108, 40, L.wall);
    for (let i = 0; i < 8; i++) { const x = 14 + i * 13.4 | 0; b.rect(x, 52, 6, 36, L.wall[0]); b.rect(x + 3, 52, 2, 36, L.wall[1]); b.rect(x + 5, 52, 1, 36, L.wall[3]); b.rect(x - 1, 50, 8, 2, L.trim[1]); }
    b.rect(6, 45, 116, 5, L.trim[1]); b.rect(6, 49, 116, 1, L.trim[3]);
    if (side === 'up') {
      b.stone(38, 34, 52, 12, L.wall, 0); b.dome(64, 36, 25, L.roof, 1.05); for (const x of [-14, 0, 14]) b.line(64 + x * 0.3, 12, 64 + x * 1.4, 35, L.roof[2]);
      for (const x of [20, 108]) { b.stone(x - 6, 30, 13, 16, L.wall, 0); b.dome(x, 31, 8, L.alt, 1.2); halo(b, L, x, 16, 5); }
      b.rect(63, 4, 3, 7, L.trim[1]); halo(b, L, 64, 3, 9); eye(b, L, 64, 28, 6, side);
    } else { // a skull with the doors in its mouth
      b.taper(64, 8, [14, 20, 24, 27, 29, 30, 31, 32, 32, 32, 32, 32, 32, 31, 31, 30, 30, 29, 28, 27, 26, 25, 24, 24, 24, 24, 23, 23, 22, 22, 22, 22, 22, 21, 21, 21, 21, 20], L.trim);
      for (const s of [-1, 1]) for (let j = 0; j < 9; j++) { const q = [3, 5, 6, 6, 6, 6, 5, 4, 2][j]; for (let i = -q; i <= q; i++) b.set(64 + s * 13 + i, 20 + j, L.dark); b.rect(64 + s * 13 - 1, 23, 3, 3, L.glass[1]); b.set(64 + s * 13, 24, L.glass[0]); }
      b.taper(64, 31, [0, 1, 2, 2], [L.dark, L.dark, L.dark, L.dark]); horns(b, L, 63, 22, 32, 30);
      for (const x of [16, 111]) b.taper(x, 20, steps(26, j => 0.5 + j * 0.35), L.alt, 5);
    }
    doorAt(b, L, 55, 88, 18, 30); if (side === 'down') { fangs(b, 55, 59, 18, L.trim[0]); b.rect(56, 64, 16, 22, L.dark); fangs(b, 55, 87, 18, L.trim[0], true); b.rect(60, 70, 8, 16, L.glass[2]); b.rect(62, 74, 4, 12, L.glass[1]); }
  }],
  forge: [128, 92, (b, L, side) => {
    b.stone(4, 44, 120, 48, L.wall); b.rect(2, 41, 124, 4, L.trim[1]); b.rect(2, 45, 124, 1, L.trim[3]);
    for (const [x, y] of [[16, 8], [64, 0], [104, 12]]) { b.stone(x, y + 4, 12, 42 - y, side === 'up' ? L.wall : L.alt, 5); b.rect(x - 1, y + 2, 14, 3, L.trim[1]); b.rect(x + 2, y, 8, 2, L.glass[1]); b.rect(x + 2, y, 3, 2, L.glass[0]); }
    b.taper(40, 26, steps(16, j => 8 + j * 1.2), L.roof, 4); b.taper(92, 28, steps(14, j => 6 + j * 0.6), L.alt, 4);
    for (const x of [14, 52, 90]) { // the three mouths of the furnace
      b.taper(x + 12, 58, [6, 9, 11, 12, 12, 12], [L.trim[1], L.trim[1], L.trim[2], L.trim[3]]); b.rect(x, 64, 25, 28, L.trim[2]); b.rect(x + 2, 62, 21, 30, L.dark);
      const f = L.glass; for (let i = 0; i < 19; i++) { const h = 10 + Math.round(Math.sin(i * 1.3 + x) * 4 + Math.sin(i * 0.5) * 4); b.rect(x + 3 + i, 92 - h, 1, h, f[2]); b.rect(x + 3 + i, 92 - Math.round(h * 0.65), 1, Math.round(h * 0.65), f[1]); if (i % 3) b.rect(x + 3 + i, 92 - Math.round(h * 0.3), 1, Math.round(h * 0.3), f[0]); }
      if (side === 'down') fangs(b, x + 2, 62, 21, L.trim[0]);
    }
  }],
  spire: [38, 120, (b, L, side, n) => {
    b.stone(6, 60, 26, 60, L.wall); b.stone(9, 36, 20, 24, side === 'up' ? L.wall : L.alt); b.rect(4, 58, 30, 3, L.trim[1]); b.rect(7, 35, 24, 2, L.trim[1]);
    if (side === 'up') { b.taper(19, 8, steps(27, j => 0.6 + j * 0.42), n % 2 ? L.alt : L.roof, 6); halo(b, L, 19, 6, 6); for (const s of [-1, 1]) for (let j = 0; j < 16; j++) for (let i = 0; i < 9 - (j >> 1); i++) if (19 + s * (13 + i) >= 0) b.set(19 + s * (13 + i), 60 + j - i, i > 6 - (j >> 1) ? L.wall[2] : L.wall[0]); }
    else { b.taper(19, 2, steps(33, j => 0.5 + j * 0.3 + (j % 8 > 5 ? 1.5 : 0)), L.roof, 8); horns(b, L, 18, 58, 12, 22); }
    eye(b, L, 19, 46, 5, side); for (const y of [68, 84]) { windowAt(b, L, 11, y, 7); windowAt(b, L, 24, y, 7); } doorAt(b, L, 15, 120, 9, 16);
  }],
  keep: [150, 132, (b, L, side) => {
    b.rect(0, 128, 150, 4, L.wall[2]); b.stone(6, 76, 138, 52, L.wall); b.rect(3, 73, 144, 4, L.trim[1]); b.rect(3, 77, 144, 1, L.trim[3]);
    b.stone(34, 44, 82, 32, side === 'up' ? L.wall : L.alt); b.rect(31, 41, 88, 4, L.trim[1]); b.rect(31, 45, 88, 1, L.trim[3]);
    for (const x of [18, 131]) { b.stone(x - 11, 50, 23, 78, L.wall); b.rect(x - 13, 48, 27, 3, L.trim[1]); if (side === 'up') { b.dome(x, 49, 13, L.alt, 1.3); halo(b, L, x, 29, 7); } else { b.taper(x, 20, steps(29, j => 0.5 + j * 0.44), L.roof, 6); horns(b, L, x - 1, 48, 11, 16); } windowAt(b, L, x - 1, 62, 9); windowAt(b, L, x - 1, 84, 9); }
    if (side === 'up') { // a dome that looks at you, and wings on its shoulders
      for (const s of [-1, 1]) for (let j = 0; j < 34; j++) { const q = Math.round(28 * Math.sin((j + 4) / 38 * Math.PI) - j * 0.2); for (let i = 0; i < q; i++) b.set(75 + s * (24 + i), 12 + j - Math.round(i * 0.35), (i + j) % 7 === 0 ? L.wall[2] : i > q - 3 ? L.wall[3] : j < 8 ? L.wall[0] : L.wall[1]); }
      b.dome(75, 43, 30, L.roof, 1); eye(b, L, 75, 28, 9, side); b.rect(74, 6, 3, 8, L.trim[1]); halo(b, L, 75, 4, 13);
    } else { // a horned head, open mouthed
      b.taper(75, 8, [16, 22, 27, 30, 32, 34, 35, 36, 36, 37, 37, 37, 37, 37, 36, 36, 35, 34, 33, 32, 31, 30, 30, 29, 29, 28, 28, 28, 28, 27, 27, 26, 25], L.roof);
      horns(b, L, 74, 26, 36, 40); for (const s of [-1, 1]) eye(b, L, 75 + s * 15, 21, 5, side);
      b.rect(58, 31, 35, 9, L.dark); fangs(b, 58, 31, 35, L.trim[0]); fangs(b, 59, 39, 33, L.trim[0], true); b.rect(66, 35, 18, 3, L.glass[2]);
    }
    for (const x of [44, 58, 89, 103]) windowAt(b, L, x, 54, 12);
    doorAt(b, L, 62, 128, 27, 38); if (side === 'down') fangs(b, 62, 91, 27, L.trim[0]);
    for (const x of [40, 100]) cloth(b, L, x, 84, 12, 28, side);
  }],
  statue: [22, 46, (b, L, side, n) => {
    b.stone(2, 34, 18, 12, L.wall, 4); b.rect(1, 32, 20, 3, L.wall[0]); b.rect(1, 34, 20, 1, L.wall[3]);
    const t = side === 'up' ? L.roof : L.alt;
    if (side === 'up') { b.taper(11, 12, steps(20, j => 2 + j * 0.28), t); b.dome(11, 13, 4, t, 1.6); for (const s of [-1, 1]) for (let j = 0; j < 12; j++) for (let i = 0; i < 7 - (j >> 1); i++) b.set(11 + s * (4 + i), 14 + j - i, i > 4 - (j >> 1) ? t[2] : t[0]); if (n) b.rect(11, 0, 1, 6, L.trim[0]); else halo(b, L, 11, 5, 4); }
    else { b.taper(11, 12, steps(20, j => 3 + Math.sin(j * 0.5) * 1.5 + j * 0.12), t); b.taper(11, 6, [2, 4, 5, 5, 5, 4, 3], t); b.set(9, 9, L.glow); b.set(13, 9, L.glow); horns(b, L, 10, 8, 5, 8); if (n) { b.rect(18, 8, 2, 24, L.trim[2]); b.rect(16, 6, 6, 5, L.trim[1]); } }
  }],
  fountain: [50, 46, (b, L, side) => {
    b.taper(25, 28, [16, 20, 23, 24, 24], [L.wall[0], L.wall[1], L.wall[2], L.wall[3]]); b.rect(3, 31, 44, 5, L.glass[1]); b.rect(5, 31, 20, 2, L.glass[0]); b.rect(28, 34, 16, 1, L.glass[2]); b.stone(1, 36, 48, 9, L.wall, 4); b.rect(1, 36, 48, 1, L.trim[1]);
    b.stone(22, 12, 7, 20, L.wall, 0); b.rect(16, 14, 19, 3, L.trim[1]); b.rect(16, 17, 19, 1, L.trim[3]);
    if (side === 'up') { eye(b, L, 25, 7, 5, side); halo(b, L, 25, 0, 6); } else { b.taper(25, 3, [3, 5, 6, 6, 5, 4, 4, 3], L.trim); b.set(23, 6, L.dark); b.set(27, 6, L.dark); horns(b, L, 24, 6, 6, 6); }
    for (const s of [-1, 1]) for (let j = 0; j < 14; j++) { b.set(25 + s * (9 + j * 0.45), 18 + j, L.glass[0]); b.set(25 + s * (10 + j * 0.45), 18 + j, L.glass[1]); }
  }],
  tree: [30, 34, (b, L, side, n) => {
    if (side === 'up') { const t = [['#fff0a0', '#f4c840', '#d09428', '#94641c'], ['#ffe0ec', '#ff9cc4', '#d8689c', '#9c4470'], ['#d4f4b0', '#8ccc70', '#5c9c54', '#3c6c40']][n % 3]; b.rect(13, 20, 4, 14, '#a07a54'); b.rect(16, 20, 1, 14, '#74553a'); for (const [x, y, r] of [[9, 18, 7], [21, 17, 7], [15, 12, 9], [15, 22, 8]]) b.dome(x, y, r, t, 1); for (const [x, y] of [[8, 13], [20, 11], [14, 7], [18, 17]]) b.set(x, y, t[0]); } // round and full
    else { const t = L.trim; for (const [a, c, d, e] of [[15, 33, 14, 16], [14, 20, 5, 9], [15, 18, 24, 6], [8, 13, 3, 6], [21, 10, 27, 9], [15, 14, 14, 3]]) { b.line(a, c, d, e, t[1]); b.line(a + 1, c, d + 1, e, t[2]); } for (const [x, y] of [[4, 8], [24, 5], [3, 5], [27, 8], [14, 2]]) { b.rect(x, y, 2, 2, L.glass[1]); b.set(x, y, L.glass[0]); } } // a tree of bone, alight at the ends
  }],
  lamp: [9, 30, (b, L, side) => { b.rect(4, 9, 2, 20, L.trim[2]); b.rect(4, 9, 1, 20, L.trim[1]); b.rect(2, 28, 6, 2, L.trim[3]); if (side === 'up') { b.rect(2, 3, 6, 6, L.glass[0]); b.rect(3, 4, 4, 4, '#ffffff'); b.rect(1, 2, 8, 1, L.trim[1]); b.rect(1, 9, 8, 1, L.trim[2]); } else { b.rect(1, 7, 8, 3, L.wall[2]); b.taper(4, 1, [0, 1, 2, 2, 3, 2], [L.glass[0], L.glass[1], L.glass[1], L.glass[2]]); } }],
  well: [22, 26, (b, L) => { b.stone(2, 16, 18, 10, L.wall, 4); b.rect(4, 15, 14, 2, L.dark); b.rect(3, 6, 2, 11, L.door[0]); b.rect(17, 6, 2, 11, L.door[1]); b.taper(11, 0, steps(7, j => 3 + j), L.roof, 3); }],
  butt: [14, 24, (b, L, side) => { b.rect(6, 8, 2, 16, L.door[0]); for (const [r, c] of [[6, '#e8d8a8'], [4, L.cloth[1]], [2, '#fff4d0']]) for (let j = -r; j <= r; j++) { const q = r - (Math.abs(j) > r - 2 ? 2 : 0); for (let i = -q; i <= q; i++) b.set(7 + i, 7 + j, c); } b.set(7, 7, L.ink); if (side === 'down') b.line(9, 5, 13, 1, L.trim[0]); }],
  engine: [40, 62, (b, L, side) => { // the ward engines: a prism on an altar, or a heart in a cage
    b.stone(4, 44, 32, 18, L.wall); b.rect(2, 41, 36, 4, L.trim[1]); b.rect(2, 45, 36, 1, L.trim[3]);
    for (const x of [6, 31]) { b.rect(x, 12, 3, 30, L.trim[1]); b.rect(x + 2, 12, 1, 30, L.trim[3]); }
    if (side === 'up') { b.taper(20, 6, [...steps(14, j => 1 + j * 0.65), ...steps(18, j => 9 - j * 0.5)], L.glass.concat('#2c62a0')); eye(b, L, 20, 20, 4, side); halo(b, L, 20, 3, 9); } else { b.taper(20, 10, [5, 8, 10, 11, 11, 11, 11, 10, 10, 9, 8, 8, 7, 6, 5, 4, 3, 2, 1, 1], ['#ff9070', '#dc3028', '#981820', '#5c0c18']); b.line(14, 14, 20, 22, '#5c0c18'); b.line(26, 13, 21, 20, '#5c0c18'); b.rect(17, 4, 3, 7, '#981820'); b.rect(22, 5, 3, 6, '#dc3028'); horns(b, L, 19, 40, 14, 12); }
    for (const y of [14, 26, 38]) b.rect(8, y, 24, 1, side === 'up' ? L.trim[2] : L.trim[2]);
  }],
};
const pics = new Map();
/** A building's picture, painted the first time it is wanted. */
function pic(kind, side, n = 0) {
  const looks = { house: 4, tower: 2, barracks: 2, stall: 6, spire: 2, statue: 2, tree: 3 }[kind] ?? 1, k = `${kind} ${side} ${n % looks}`;
  if (!pics.has(k)) { const [w, h, paint] = MAKE[kind]; pics.set(k, sheet(w, h, LOOK[side].ink, b => paint(b, LOOK[side], side, n % looks))); }
  return pics.get(k);
}
const stand = (g, image, x, y, wide = image.width * S, tall = image.height * S, flip = false) => {
  const ctx = g.ctx;
  ctx.imageSmoothingEnabled = false;
  if (flip) { ctx.save(); ctx.translate(Math.round(x), 0); ctx.scale(-1, 1); ctx.drawImage(image, -Math.round(wide / 2), Math.round(y - tall), Math.round(wide), Math.round(tall)); ctx.restore(); } else ctx.drawImage(image, Math.round(x - wide / 2), Math.round(y - tall), Math.round(wide), Math.round(tall));
};

/** A piece of wall running up the screen: you see its top, and its face where it ends. */
function sideWall(g, b, x, y, side, inner) {
  const L = LOOK[side], t = inner && side === 'down' ? L.alt : L.wall, w = b.x1 - b.x0, d = b.y1 - b.y0, tall = inner ? 100 : 84, x0 = Math.round(x - w / 2), ctx = g.ctx, box = (a, c, e, f, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x0 + a), Math.round(y + c), Math.round(e), Math.round(f)); };
  box(-S, -d - tall, w + S * 2, d + tall, L.ink);
  box(0, -d - tall, w, d, t[1]); box(0, -d - tall, 6, d, t[0]); box(w - 9, -d - tall, 9, d, t[2]);
  for (let k = 0; k < d - 6; k += 24) { box(0, -d - tall + k, 9, 15, side === 'up' ? t[0] : L.trim[1]); box(w - 9, -d - tall + k, 9, 15, side === 'up' ? t[2] : L.trim[2]); box(12, -d - tall + k + 18, w - 24, 3, t[2]); }
  box(0, -tall, w, tall, t[2]); box(0, -tall, 6, tall, t[1]); box(0, -tall + 6, w, 6, L.trim[2]);
  for (let k = 24; k < tall; k += 12) box(0, -tall + k, w, 3, t[3]);
}

// ---- the ground ----
const paint = list => list.map(c => rgb(...c));
const FLOOR = {
  up: { pave: paint([[236, 228, 206], [224, 214, 190], [208, 196, 168]]), road: paint([[252, 246, 226], [242, 232, 204], [218, 202, 164]]), kerb: paint([[240, 204, 104], [222, 180, 80], [196, 150, 60]]), plaza: paint([[206, 228, 248], [190, 216, 242], [160, 190, 224]]), star: paint([[255, 238, 170], [250, 224, 136], [226, 190, 96]]),
    yard: paint([[232, 212, 160], [222, 200, 146], [206, 182, 126]]), garden: paint([[178, 220, 146], [164, 208, 134], [142, 188, 116]]), bank: paint([[236, 220, 170], [226, 208, 156], [206, 186, 134]]), pond: paint([[140, 206, 246], [122, 190, 238], [196, 234, 255]]), court: paint([[250, 246, 236], [232, 226, 212], [206, 196, 176]]), carpet: paint([[92, 148, 230], [80, 134, 218], [246, 214, 110]]) },
  down: { pave: paint([[62, 48, 58], [54, 40, 50], [40, 28, 38]]), road: paint([[86, 66, 72], [76, 58, 64], [54, 38, 46]]), kerb: paint([[214, 84, 34], [190, 66, 28], [130, 40, 22]]), plaza: paint([[92, 34, 34], [80, 28, 30], [56, 18, 22]]), star: paint([[196, 62, 32], [172, 48, 28], [110, 28, 22]]),
    yard: paint([[92, 62, 48], [82, 54, 42], [66, 42, 34]]), garden: paint([[52, 44, 46], [44, 36, 40], [74, 62, 58]]), bank: paint([[112, 40, 24], [96, 32, 20], [70, 22, 16]]), pond: paint([[255, 136, 34], [240, 104, 24], [255, 214, 84]]), court: paint([[48, 34, 46], [40, 28, 38], [28, 18, 28]]), carpet: paint([[166, 30, 34], [146, 24, 30], [226, 170, 70]]) },
};
const MUD = { up: paint([[206, 192, 160], [190, 174, 142], [168, 150, 120]]), down: paint([[78, 34, 24], [64, 28, 22], [48, 20, 18]]) };
/** The colour underfoot (one square of the ground, 10 across) where the war has a say in it, or null. */
export function warGround(i, j, x, y) {
  const c = cityAt(x, y);
  if (c) {
    const k = ground(c.u, c.v), F = FLOOR[c.side][k];
    if (!F) return null;
    if (k === 'garden' || k === 'yard' || k === 'bank') { const n = noise(x / 60, y / 60, 662); return F[n > 0.66 ? 2 : n < 0.4 ? 1 : 0]; }
    if (k === 'pond') return F[(i + j * 3) % 11 === 0 ? 2 : noise(x / 50, y / 30, 663) > 0.5 ? 1 : 0];
    if (k === 'carpet') return Math.abs(c.u) > 58 ? F[2] : F[j % 2];
    if (k === 'star') return F[(Math.round((c.u / 330) * 12) + Math.round((c.v - 800) / 26)) % 2 ? 1 : 0];
    const w = k === 'road' ? 5 : 4, row = Math.floor(j / 3); // flagstones
    return F[j % 3 === 2 || (i + (row % 2) * 2) % w === 0 ? 2 : hash(Math.floor((i + (row % 2) * 2) / w), row, 664) > 0.6 ? 1 : 0];
  }
  if (x < 8000 || x > 12800) return null;
  const e = edge(x), far = Math.abs(y - e), side = y < e ? 'up' : 'down';
  // the way from each main gate down to the line, and the churned ground along it
  if (Math.abs(x - 10400) < 90 + noise(y / 90, 1, 665) * 40 && y > CITIES.up.gate && y < CITIES.down.gate) return MUD[side][noise(x / 40, y / 40, 666) > 0.55 ? 1 : 0];
  if (far > 560) return null;
  const n = noise(x / 150, y / 110, 667) - far / 1500;
  return n > 0.42 ? MUD[side][n > 0.62 ? 2 : n > 0.52 ? 1 : 0] : null;
}

// ---- the soldiers: half of each is written down (its left), the rest is its mirror ----
// a outline, b main, c light, d shade, e gold or bone, f eye, g pupil, h second colour
const FOOT = {
  up: ['...eeeee', '..ee....', '....aaaa', '...acccb', '..accbff', '..acbffg', '..acbffg', '..abbbff', 'aa..abbb', 'caa..aee', 'ccbaacbb', 'acbbachh', '.acbachh', '..aaabhh', '...acbbh', '...acbbh', '..acbbbb', '..acbbdd', '.acbbddd', '.aaaaaaa'],
  down: ['aa......', 'aea.....', 'aeea.aaa', '.aeeaccb', '..aacbbb', '..acbfff', '..acffgg', '..abffgg', '..abbfff', '..abeaea', '..abaeae', '...aaaaa', '..accbhh', '.acbabhh', '.aba.abh', '.aea.acb', '....acba', '....aba.', '...aeea.', '...aaaa.'],
};
const BOW = {
  up: ['....eeee', '...e....', '...aaaaa', '..ahhhhh', '.ahhcchh', '.ahaaaaa', '.ahafgaf', '.ahaaaaa', '.ahhbbbb', '..ahhbbb', '...aaeee', '..achhhh', '.acbahhh', '.acbahhh', '..aaahhh', '...ahhhh', '...ahhdd', '..ahhddd', '..aaaaaa'],
  down: ['.......a', '....a.ae', '...aeaae', '....aacb', '...accbb', '..acbbbb', '..abffbb', '..abfgba', '..abbbbb', '...abeae', '....aaaa', '...accbb', '..acbahh', '..aba.ah', '..aea.ab', '.....acb', '....acba', '....aea.', '....aaa.'],
};
const BRUTE = {
  up: ['.....aaaa', '...aaeeee', '..aecccbb', '.aecbbbbb', '.aecbaaaa', 'aecbba...', 'aefcba.aa', 'aegfba.af', 'aefcba.af', 'aecbba.aa', 'aecbba...', '.aecbaaaa', '.aefgfbbb', '..aecccbb', '...aaefge', '.....aaaa'],
  down: ['..aa...aa', '.aeea.acb', '.aeeaacbb', '..aaccbbb', '.accbfffb', 'accbbfgfb', 'acbbbbbbb', 'abbaaaaaa', 'abaeaeaea', 'abaaaaaaa', 'abaahhhhh', 'abaahhhhh', 'abaeaeaea', 'abbaaaaaa', '.adbbbbbb', '..aaddbbb', '..aeaaadd', '..aeea.aa', '.aeeea...', '.aaaaa...'],
};
const CHIEF = { // the marshals
  up: ['..............eeeee', '...........eee.....', '.aaa......e...aaaaa', 'accba........aeeeee', 'accbba......aeccccc', '.accbba....aecbbbbb', '..accbba...aebaaaaa', 'aaaaccbba..aeaffffg', 'accbaacbba.aeaffggg', 'acccbbacba.aebaffff', '.acccbbabba.aebaaaa', '..aacccbabba.aeeeee', '....aaccbabaacccbbb', '.aaaaaaccbaachhhhhh', 'accccbbbaaaacheeeee', '.accccbbbbacbhehhhh', '..aaccccbacbahehfgf', '....aaaaacbaahehhff', '.......acbaaahhehhh', '.......aeaaachhehhh', '........a..acbhhehh', '...........acbbhehh', '..........acbbbbhhh', '..........acbbbbbdd', '.........acbbbbdddd', '........acbbbbddddd', '........aaaaaaaaaaa'],
  down: ['aa.................', 'aea................', 'aeea...............', '.aeea......aa...aaa', '.aeeea....aea..aecc', '..aeeeaa.aeeaaaeccc', '...aaeeeaaeeaaecccc', '.....aaeeeeaaeccccc', '.......aaaaaecfffcc', '...........aeffggfc', '...aaaa....aecffffc', '..acccbaa..aecccccc', '.acbbebbba..aecccaa', '.abbeeebbba.aaeaeae', 'aeabbebbbbaaaaaaaaa', '.aabbbbbbdahaeaeaea', '..acbaaaaaahhaaaaaa', '..acba..accbbhhhhhh', '..abba.accbbbbhffhh', '..acba.acbbbbbbhfhh', '..aeea.acbbeebbbhhh', '.aeaea.adbeeeebbbhh', '.aa.a..aaddeebbbbbh', '........aeaaaaaaaaa', '.......acbbda......', '.......acbbda......', '......aeeeeea......', '......aaaaaaa......'],
};
const INKS = {
  up: { foot: ['#4a3a34', '#f0e8d4', '#ffffff', '#c4b898', '#f4c840', '#ffffff', '#2c4ca8', '#5c9cec'], bow: ['#3a3450', '#e8dcc4', '#ffffff', '#3c6cb4', '#f4c840', '#ffffff', '#1c2444', '#5c94e0'], brute: ['#5a3c1c', '#e8b83c', '#fff0a0', '#b07c24', '#fff6d0', '#ffffff', '#2c4ca8', '#7ab4ec'], chief: ['#4a3426', '#ece2cc', '#ffffff', '#c0b090', '#f4c840', '#ffffff', '#2440a0', '#5088dc'] },
  down: { foot: ['#1a080c', '#c4342c', '#f4704c', '#841c20', '#e8d8b0', '#ffe060', '#1a080c', '#44303c'], bow: ['#160810', '#7c4a90', '#b07cc4', '#50305c', '#e8d8b0', '#ffe060', '#160810', '#b83028'], brute: ['#180a0e', '#8c3a34', '#c86450', '#5c2024', '#f0e0b8', '#ffd040', '#180a0e', '#ff7020'], chief: ['#140609', '#a02824', '#e8d4a8', '#641418', '#d8c090', '#ffd040', '#140609', '#40283c'] },
};
const troops = new Map();
function troop(team, kind, flash = false) {
  const k = `${team} ${kind} ${flash}`;
  if (troops.has(k)) return troops.get(k);
  const rows = { foot: FOOT, bow: BOW, brute: BRUTE, chief: CHIEF }[kind][team], half = Math.max(...rows.map(r => r.length)), pal = INKS[team][kind];
  const canvas = Object.assign(document.createElement('canvas'), { width: half * 2, height: rows.length }), ctx = canvas.getContext('2d');
  rows.forEach((r, j) => [...r].forEach((c, i) => { const col = pal[c.charCodeAt(0) - 97]; if (!col) return; ctx.fillStyle = flash && c !== 'a' ? '#ffffff' : col; ctx.fillRect(i, j, 1, 1); ctx.fillStyle = flash && c !== 'a' ? '#ffffff' : c === 'c' ? pal[1] : col; ctx.fillRect(half * 2 - 1 - i, j, 1, 1); })); // (lit from the left)
  troops.set(k, canvas);
  return canvas;
}
const put = (g, x, y, w, h, col) => { g.ctx.fillStyle = col; g.ctx.fillRect(Math.round(x / S) * S, Math.round(y / S) * S, w, h); };
function stroke(g, x0, y0, x1, y1, col, w = S) { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / S)); for (let i = 0; i <= n; i++) put(g, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, w, w, col); }

function soldier(g, m, x, y, clock) {
  const K = War.KINDS[m.kind], bob = m.kind === 'brute' && m.team === 'up' ? Math.sin(clock * 0.06 + m.n) * 6 - 8 : m.team === 'up' ? Math.sin(clock * 0.1 + m.n) * 3 - 4 : Math.abs(Math.sin(clock * 0.18 + m.n)) * -4;
  shadow(g, x, y, K.r * 1.8);
  const image = troop(m.team, m.kind, m.hurt > 3), px = m.kind === 'brute' ? 4 : 3, by = Math.round((y + bob) / S) * S, wind = m.s === 'wind' ? Math.min(1, m.t / K.wind) : 0;
  const gold = m.team === 'up' ? '#f4c840' : '#e8d8b0', edgeC = m.team === 'up' ? '#ffffff' : '#ff8048', f = m.face, hx = x + f * (K.r - 2), hy = by - 24;
  const weapon = () => {
    if (m.kind === 'foot') { const a = -1.2 + wind * -0.7 + (m.cool > K.rest - 8 ? 1.9 : 0), c = Math.cos(a) * f, s = Math.sin(a); stroke(g, hx - c * 10, hy - s * 10, hx + c * 30, hy + s * 30, gold); stroke(g, hx + c * 27, hy + s * 27, hx + c * 39, hy + s * 39, edgeC, 6); }
    if (m.kind === 'bow') { for (let i = -6; i <= 6; i++) put(g, hx + f * (8 - i * i * 0.22), hy + i * 4, S, S * 1.4, gold); if (wind) { stroke(g, hx - f * wind * 12, hy, hx + f * 12, hy, edgeC); put(g, hx + f * 12, hy - 3, 6, 6, '#ffffff'); } }
  };
  if (f < 0) weapon();
  stand(g, image, x, by, image.width * px, image.height * px, f > 0 && m.kind !== 'brute');
  if (f > 0) weapon();
  if (m.kind === 'brute' && wind) { // where it is about to land
    const r = Math.round(K.reach * wind); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; put(g, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.55, 6, 6, m.team === 'up' ? '#ffe890' : '#ff6030'); }
  }
  if (m.team === 'up' && m.kind === 'brute') for (let i = 0; i < 6; i++) { const a = clock * 0.05 + i * 1.047; put(g, x + Math.cos(a) * 44, by - 32 + Math.sin(a) * 38, 6, 6, i % 2 ? '#fff6d0' : '#f4c840'); }
}

function chief(g, ws, b, x, y, clock) {
  const team = War.foe(ws), image = troop(team, 'chief', b.hurt > 4), px = 4, dead = b.dead ? Math.min(1, b.t / 90) : 0, rise = b.s === 'rise' ? Math.max(0, 1 - b.t / 60) : 0;
  const shake = b.s === 'gather' || b.dead ? Math.round(Math.sin(clock * 2.1)) * 3 : 0, bob = b.s === 'rest' ? 6 : Math.round(Math.sin(clock * 0.08) * 2) * 3;
  if (b.s === 'aim') for (let i = 1; i < 16; i++) { const k = i * 24; for (const w of [-36, 36]) put(g, x + b.dx * k - b.dy * w, y + (b.dy * k + b.dx * w), 9, 9, (i + (clock >> 2)) % 3 ? '#ff4030' : '#ffe0a0'); }
  if (b.s === 'gather') for (let i = 0; i < 20; i++) { const a = i * 0.314 + clock * 0.03, r = 130 * Math.max(0.1, 1 - b.t / 34); put(g, x + Math.cos(a) * r, y - 40 + Math.sin(a) * r * 0.7, 6, 6, team === 'up' ? '#ffe890' : '#ff7030'); }
  shadow(g, x, y, 120);
  const tall = image.height * px * (1 - rise) * (1 - dead * 0.7);
  if (b.s === 'charge') for (let i = 3; i > 0; i--) { g.ctx.globalAlpha = 0.16 * (4 - i); stand(g, image, x - b.dx * i * 26, y - b.dy * i * 26 - bob, image.width * px, image.height * px); }
  g.ctx.globalAlpha = 1 - dead * 0.6;
  stand(g, image, x + shake, y - bob, image.width * px, tall);
  g.ctx.globalAlpha = 1;
  if (b.dead) for (let i = 0; i < 26; i++) { const a = i * 2.399, u = b.t * (0.6 + (i % 5) * 0.3); put(g, x + Math.cos(a) * u, y - 50 + Math.sin(a) * u * 0.7 - u * 0.4, 6, 6, i % 2 ? LOOK[team].trim[0] : LOOK[team].cloth[1]); }
  if (b.s === 'rest') g.label('NOW', x, y - 134, 2, rgb(255, 236, 140));
}

/** A banner or a standard on its pole, moving in the wind. */
function flag(g, side, x, y, clock, tall = 120, hurt = false, big = 1) {
  const L = side ? LOOK[side] : null, cols = L ? L.cloth : ['#d8d0c4', '#a89e94', '#786e68'], ink = L ? L.ink : '#3a3230', w = 48 * big, h = 57 * big;
  put(g, x - 6, y - tall - 3, 12, tall + 3, ink); put(g, x - 3, y - tall, 6, tall, L ? L.trim[1] : '#8c7458'); put(g, x - 9, y - tall - 12, 18, 12, ink); put(g, x - 6, y - tall - 9, 12, 6, L ? L.trim[0] : '#b89c78');
  for (let i = 0; i < w; i += S) { const sway = Math.round(Math.sin(clock * 0.09 - i * 0.09) * i / 16) * S, len = h - (Math.floor(i / 9) % 2 ? 0 : 9); put(g, x + 3 + i, y - tall + 3 + sway, S, len + 6, ink); put(g, x + 3 + i, y - tall + 6 + sway, S, len, hurt ? '#ffffff' : i < 9 ? cols[0] : i > w - 12 ? cols[2] : cols[1]); }
  if (L) { const ox = x + 3 + w / 2, oy = y - tall + 6 + h / 2 - 6 + Math.round(Math.sin(clock * 0.09 - w * 0.045) * w / 32) * S; if (side === 'up') { put(g, ox - 12, oy - 3, 24, 9, '#ffffff'); put(g, ox - 6, oy - 6, 12, 15, '#ffffff'); put(g, ox - 3, oy - 3, 6, 9, '#1c2444'); } else { put(g, ox - 12, oy - 12, 6, 9, L.trim[1]); put(g, ox + 6, oy - 12, 6, 9, L.trim[1]); put(g, ox - 9, oy - 3, 18, 9, L.trim[1]); put(g, ox - 6, oy, 3, 3, L.ink); put(g, ox + 3, oy, 3, 3, L.ink); put(g, ox - 6, oy + 6, 12, 6, L.trim[1]); } }
}

// what is left lying on the ground they fight over
const LITTER = [['..e..', '..e..', 'eeeee', '..e..', '..d..', '..d..'], ['.ddd.', 'dcbbd', 'dbccd', 'dbbcd', '.ddd.'], ['d.....d', '.d...d.', '..d.d..', '...d...', '..d.d..', '.d...d.', 'd.....d'], ['...cc...', '..cbbc..', '.cbddbc.', 'cb.dd.bc', '.b.dd.b.']];

/** The people of a city, going about in its streets: nobody fights them, and they are gone when soldiers come in. */
function folk(g, ws, side, cx, cy, clock, out) {
  const w = ws.war;
  if (w?.side && w.side !== side && w.stage !== 'done') return;
  const rounds = [[[-1200, 60], [1200, 60], [1200, 1960], [1200, 60]], [[0, 80], [0, 700], [-300, 800], [-1180, 800], [-300, 800], [0, 700]], [[60, 80], [60, 1120], [600, 1140], [1180, 1140], [600, 1140], [60, 1120]], [[-600, 80], [-600, 1140], [-60, 1140], [-60, 600], [-60, 1140], [-600, 1140]], [[620, 80], [620, 1140]]];
  for (let i = 0; i < 22; i++) {
    const road = rounds[i % rounds.length], legs = road.map((a, k) => [a, road[(k + 1) % road.length]]), long = legs.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1])), all = long.reduce((a, b) => a + b, 0);
    let s = (clock * (0.7 + (i % 4) * 0.16) + i * 733) % all, k = 0;
    while (s > long[k]) s -= long[k++];
    const [a, b] = legs[k], t = s / long[k], [x, y] = at(side, a[0] + (b[0] - a[0]) * t + (i % 3) * 18 - 18, a[1] + (b[1] - a[1]) * t + (i % 5) * 7 - 14);
    if (x < cx - 60 || x > cx + W + 60 || y < cy - 60 || y > cy + H + 90) continue;
    out.push({ id: `citizen ${side}${i}`, y, draw: () => { shadow(g, x - cx, y - cy, 30); const im = troop(side, i % 3 ? 'bow' : 'foot'); stand(g, im, x - cx, y - cy + Math.round(Math.sin(clock * 0.14 + i)) * 3, im.width * (i % 4 ? 2 : 3), im.height * (i % 4 ? 2 : 3), i % 2 > 0); } });
  }
}

/** Everything of the war that stands on the ground near the view. */
export function standingWar(g, ws, cx, cy, clock, viewer) {
  const w = War.war(ws), out = [], near = (x, y, a, b) => x + a > cx && x - a < cx + W && y > cy - 20 && y - b < cy + H;
  const add = (id, y, draw) => out.push({ id, y, draw });
  for (const side of SIDES) {
    const c = CITIES[side], mid = c.gate + c.dir * 900;
    if (Math.abs(cx + W / 2 - c.x) > 1300 + W || Math.abs(cy + H / 2 - mid) > 900 + H + 200) continue;
    for (const b of BUILT[side]) {
      if (!near(b.x, b.y, 260, 420)) continue;
      const x = b.x - cx, y = b.y - cy, wide = b.x1 - b.x0;
      if (b.kind === 'side' || b.kind === 'innerside') { add(`war ${side}${b.id}`, b.y, () => sideWall(g, b, x, y, side, b.kind === 'innerside')); continue; }
      if (b.kind === 'wall' || b.kind === 'inner') { add(`war ${side}${b.id}`, b.y, () => { const im = pic(b.kind, side); stand(g, im, x, y + S, wide + S, im.height * S); }); continue; }
      add(`war ${side}${b.id}`, b.y, () => {
        const im = pic(b.kind, side, b.n);
        put(g, x - wide / 2 + 6, y - 9, wide + 9, 18, 'rgba(20,8,20,0.22)'); put(g, x - wide / 2 + 18, y + 9, wide - 21, 6, 'rgba(20,8,20,0.16)');
        const hides = viewer && viewer.y < b.y0 + 10 && viewer.y > b.y - im.height * S + 20 && Math.abs(viewer.x - b.x) < im.width * S / 2; // you are behind it: see through
        if (hides) g.ctx.globalAlpha = 0.4;
        stand(g, im, x, y + S);
        g.ctx.globalAlpha = 1;
        if (b.kind === 'forge') for (let i = 0; i < 9; i++) { const q = (clock * 0.9 + i * 31) % 150, k = i % 3; put(g, x + [-126, 18, 138][k] + Math.sin(q * 0.05 + i) * 9, y - [250, 274, 238][k] - q, 9 + q / 12, 9 + q / 12, side === 'up' ? `rgba(255,255,255,${0.7 - q / 220})` : `rgba(60,44,52,${0.8 - q / 200})`); }
        if (b.kind === 'lamp') { g.color(...(side === 'up' ? [255, 246, 190, 40] : [255, 120, 40, 50 + Math.sin(clock * 0.2 + b.id) * 18])); g.fill(x - 27, y - 102, 54, 54); }
      });
    }
    // the gates, when they are shut
    const bars = War.shut(ws);
    for (const [name, u, v, wide] of [['main', 0, 0, 240], ['citadel', 0, 1180, 180]]) {
      const [x, y0] = at(side, u, v), y = Math.max(y0, at(side, u, v + 38)[1]);
      if (bars(side, name) && near(x, y, 200, 200)) add(`gate ${side}${name}`, y, () => {
        const L = LOOK[side], a = x - cx - wide / 2, b = y - cy, tall = 108;
        put(g, a, b - tall, wide, tall, L.ink); for (let i = 0; i < wide; i += 18) { put(g, a + i + 3, b - tall + 6, 12, tall - 6, L.trim[1]); put(g, a + i + 3, b - tall + 6, 3, tall - 6, L.trim[0]); put(g, a + i + 12, b - tall + 6, 3, tall - 6, L.trim[2]); }
        for (const k of [24, 66]) { put(g, a, b - tall + k, wide, 12, L.trim[2]); put(g, a, b - tall + k, wide, 3, L.trim[1]); }
      });
    }
    folk(g, ws, side, cx, cy, clock, out);
    // the standards inside: theirs while they stand, yours once they are down
    STANDARDS.forEach(([u, v], i) => {
      const [x, y] = at(side, u, v);
      if (!near(x, y, 90, 220)) return;
      const lost = w.side && side !== w.side && (w.standards[i] <= 0 || w.stage === 'done');
      add(`standard ${side}${i}`, y, () => { shadow(g, x - cx, y - cy, 60); flag(g, lost ? w.side : side, x - cx, y - cy, clock + i * 20, 150, w.hits2 && w.t - w.hits2[i] < 6 && side !== w.side, 1.3); });
    });
    ENGINES.forEach((q, i) => {
      const [x, y] = at(side, ...q), theirs = w.side && side !== w.side;
      if (!near(x, y, 90, 240) || (theirs && (w.engines[i] <= 0 || !['front', 'gate'].includes(w.stage)))) return;
      add(`engine ${side}${i}`, y, () => { shadow(g, x - cx, y - cy, 130); stand(g, pic('engine', side), x - cx, y - cy); const p = 0.5 + Math.sin(clock * 0.12 + i) * 0.5; g.color(...(side === 'up' ? [160, 220, 255, 30 + p * 50] : [255, 70, 40, 30 + p * 50])); g.fill(x - cx - 36, y - cy - 174, 72, 84); if (theirs && w.hits && w.t - w.hits[i] < 6) { g.color(255, 255, 255, 130); g.fill(x - cx - 48, y - cy - 180, 96, 180); } });
    });
  }
  // the banners on the line
  War.FRONTS.forEach((x, i) => {
    const y = edge(x), f = w.fronts[i];
    if (!near(x, y, 150, 260)) return;
    add(`front ${i}`, y, () => {
      shadow(g, x - cx, y - cy, 80);
      for (let k = 0; k < 9; k++) put(g, x - cx - 36 + (k * 23) % 72, y - cy - 9 + (k * 5) % 12, 12, 9, k % 2 ? '#8c7c70' : '#645850');
      flag(g, f.own, x - cx, y - cy, clock + i * 30, 168 - (f.up ? f.up / War.RAISE * 40 : 0), false, 1.5);
      if (f.up) holdBar(g, x - cx, y - cy - 180, f.up / War.RAISE);
      else if (f.clear && !f.own) g.label('HOLD E', x - cx, y - cy + 18, 1, rgb(255, 236, 170));
    });
  });
  // the heralds
  if (w.stage === 'choose') for (const [side, [x, y]] of Object.entries(War.heralds(edge))) if (near(x, y, 120, 200)) add(`herald ${side}`, y, () => {
    const im = troop(side, 'foot');
    shadow(g, x - cx, y - cy, 60); flag(g, side, x - cx + 42, y - cy - 3, clock, 132);
    stand(g, im, x - cx, y - cy + Math.round(Math.sin(clock * 0.07)) * 3, im.width * 4, im.height * 4, true);
    g.label(`HERALD OF ${CITIES[side].name}`, x - cx, y - cy + 14, 1, side === 'up' ? rgb(255, 240, 170) : rgb(255, 150, 110));
  });
  for (const m of w.men) if (near(m.x, m.y, 60, 120)) add(`man ${m.n}`, m.y, () => soldier(g, m, m.x - cx, m.y - cy, clock));
  if (w.boss && w.stage === 'marshal' && w.boss.s !== 'wait' && near(w.boss.x, w.boss.y, 420, 420)) add('marshal', w.boss.y, () => chief(g, ws, w.boss, w.boss.x - cx, w.boss.y - cy, clock));
  // litter
  for (let j = Math.floor(cy / 150); j <= (cy + H) / 150; j++) for (let i = Math.floor(cx / 150); i <= (cx + W) / 150; i++) {
    const x = (i + 0.2 + hash(i, j, 671) * 0.6) * 150, y = (j + 0.2 + hash(i, j, 672) * 0.6) * 150;
    if (hash(i, j, 673) > 0.55 || x < 8050 || x > 12750 || Math.abs(y - edge(x)) > 480 || Math.abs(x - 10400) < 110) continue;
    const rows = LITTER[Math.floor(hash(i, j, 674) * 4)], up = hash(i, j, 675) > 0.5, pal = { b: up ? '#e8dcc4' : '#8c3a34', c: up ? '#ffffff' : '#c86450', d: '#5a4634', e: up ? '#c8b070' : '#b8a888' };
    add(`litter ${i},${j}`, y - 6, () => rows.forEach((r, b) => [...r].forEach((c, a) => { if (pal[c]) { g.ctx.fillStyle = pal[c]; g.ctx.fillRect(Math.round(x - cx) + a * 4, Math.round(y - cy) + b * 4, 4, 4); } })));
  }
  return out;
}

/** Marks on the ground, under everybody. */
export function paintWarMarks(g, ws, cx, cy, clock) {
  const w = ws.war;
  if (!w) return;
  for (const k of w.marks) {
    const x = k.x - cx, y = k.y - cy, u = Math.min(1, k.t / k.at), up = War.foe(ws) === 'up';
    if (x < -120 || x > W + 120 || y < -200 || y > H + 120) continue;
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; for (const r of [k.r, k.r * u]) put(g, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.66, 6, 6, k.t >= k.at ? '#ffffff' : up ? '#ffd860' : '#ff5028'); }
    g.color(...(up ? [255, 230, 120, 30 + u * 60] : [255, 60, 20, 30 + u * 60])); g.fill(x - k.r * 0.7, y - k.r * 0.45, k.r * 1.4, k.r * 0.9);
  }
}

/** What flies, and the pillars that come down, over everybody. */
export function overWar(g, ws, cx, cy, clock) {
  const w = ws.war;
  if (!w) return;
  for (const s of w.shots) {
    const x = s.x - cx, y = s.y - cy, c = s.team === 'up' ? ['#8c6220', '#f4c840', '#fffbe0'] : ['#5c0c10', '#ff5a28', '#ffe080'], b = s.big ? 2 : 1;
    if (x < -40 || x > W + 40 || y < -40 || y > H + 40) continue;
    for (let i = 3; i > 0; i--) { g.ctx.globalAlpha = 0.5 - i * 0.12; put(g, x - s.vx * i * 2 - 3 * b, y - s.vy * i * 2 - 3 * b, 6 * b, 6 * b, c[1]); }
    g.ctx.globalAlpha = 1;
    put(g, x - 6 * b, y - 6 * b, 12 * b, 12 * b, c[0]); put(g, x - 3 * b - S, y - 3 * b, 6 * b + S * 2, 6 * b, c[1]); put(g, x - 3 * b, y - 3 * b - S, 6 * b, 6 * b + S * 2, c[1]); put(g, x - S, y - S, 6, 6, c[2]);
  }
  for (const k of w.marks) if (k.t >= k.at) { const u = (k.t - k.at) / 16, up = War.foe(ws) === 'up', x = k.x - cx, y = k.y - cy; for (const [q, col] of [[1, up ? '#f4c840' : '#c82818'], [0.66, up ? '#fff0a0' : '#ff7a28'], [0.3, '#ffffff']]) { const wide = Math.round(k.r * q * (1 - u) / S) * S; g.ctx.globalAlpha = 0.85 * (1 - u * 0.6); put(g, x - wide / 2, y - 300, wide, 306, col); put(g, x - wide, y - 6, wide * 2, 15, col); } g.ctx.globalAlpha = 1; }
}

const HEART = ['.aa.aa.', 'abbabba', 'abcbbba', 'abbbbba', '.abbba.', '..aba..', '...a...'];
/** Your hearts and the state of the fight, at the top. */
export function hudWar(g, ws, viewer) {
  const w = ws?.war;
  if (!w?.side || w.stage === 'done' || !viewer) return;
  const hp = w.hp[viewer.id]?.hp ?? War.HEARTS, x0 = W / 2 - War.HEARTS * 12, pal = on => ({ a: '#1a0810', b: on ? '#e83850' : '#48303c', c: on ? '#ffb0b8' : '#48303c' });
  for (let k = 0; k < War.HEARTS; k++) { const p = pal(k < hp); HEART.forEach((r, j) => [...r].forEach((c, i) => { if (p[c]) { g.ctx.fillStyle = p[c]; g.ctx.fillRect(x0 + k * 24 + i * S, 44 + j * S, S, S); } })); }
  if (w.stage === 'front') { const i = War.FRONTS.findIndex((x, k) => !w.fronts[k].own && Math.hypot(viewer.x - x, viewer.y - edge(x)) < 900); if (i >= 0) { const left = w.fronts[i].left + w.men.filter(m => m.f === i && m.team !== w.side).length, text = left ? `${left} OF THEM LEFT AT THIS BANNER` : 'THE BANNER IS YOURS TO TAKE'; g.shadowed(text, W / 2 - textWidth(text) / 2, 72, 1, '#ffe8b0'); } }
  const b = w.boss;
  if (w.stage === 'marshal' && b && !b.dead && b.s !== 'wait') { const name = War.MARSHAL[other(w.side)]; g.shadowed(name, W / 2 - textWidth(name, 2) / 2, 74, 2, '#ffe8b0'); }
}
