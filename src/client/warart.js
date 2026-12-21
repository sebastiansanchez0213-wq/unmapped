// The war on Empyrean, drawn: Aurelia (white stone, gold, sky glass, too many eyes) and Cinderhold (basalt, horn, fire, too many teeth),
// their soldiers and marshals, the banners on the line and everything that is thrown. Buildings are painted once each, square by square
// (6 screen pixels to a square: big, plain shapes), lit from the top left with a darker line round them. Drawing only.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as War from '../sim/war.js';
import { SIDES, CITIES, ENGINES, HALF, DEEP, GATE, at, cityAt, ground, other, standingIn, town } from '../sim/warcity.js';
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
function eye(b, L, x, y, r, side) { // the light watches; the fire watches back
  for (let j = -r; j <= r; j++) { const q = Math.round((r * 1.7) * (1 - Math.abs(j) / (r + 0.6))); for (let i = -q; i <= q; i++) b.set(x + i, y + j, side === 'up' ? '#ffffff' : '#ffd050'); }
  const i = Math.max(1, Math.floor(r * 0.6));
  if (side === 'up') { b.rect(x - i, y - i, i * 2 + 1, i * 2 + 1, L.cloth[1]); b.rect(x - (i >> 1), y - (i >> 1), (i >> 1) * 2 + 1, (i >> 1) * 2 + 1, '#1c2444'); } else b.rect(x, y - r + 1, 1, r * 2 - 1, '#1a0508');
}
// ---- the buildings: [squares wide, squares tall, paint(b, L, side, n)], six screen pixels to a square: big plain shapes ----
const B = 6;
const ROOFS = {
  up: [LOOK.up.roof, LOOK.up.alt, ['#d4f4dc', '#8cd0ac', '#589c80', '#386858'], ['#ffe4dc', '#f0aca0', '#c47c74', '#884c50']],
  down: [LOOK.down.roof, LOOK.down.alt, ['#c08cd0', '#84509c', '#543064', '#341e40'], ['#d8a868', '#a06c3c', '#6c4428', '#442818']],
};
/** A plain wall: lit on the left, dark on the right, a few stones showing. */
function plain(b, x, y, a, d, t) { for (let j = 0; j < d; j++) for (let i = 0; i < a; i++) b.set(x + i, y + j, i < 1 || j < 1 ? t[0] : i >= a - Math.max(1, Math.round(a / 7)) ? t[2] : t[1]); for (let j = 3; j < d - 1; j += 4) for (let i = 2 + (j * 5) % 7; i < a - 4; i += 9) b.rect(x + i, y + j, 2, 1, t[2]); }
const pane = (b, L, x, y, h = 3) => { b.rect(x, y, 2, h, L.glass[1]); b.rect(x, y, 1, h - 1, L.glass[0]); b.rect(x, y + h, 2, 1, L.wall[3]); };
function gate(b, L, side, x, y, w, h) { b.rect(x - 1, y - h, w + 2, h, L.trim[2]); b.rect(x - 1, y - h, w + 2, 1, L.trim[1]); b.rect(x, y - h + 1, w, h - 1, L.door[0]); b.rect(x + (w >> 1), y - h + 1, w - (w >> 1), h - 1, L.door[1]); if (side === 'down') for (let i = 0; i < w; i += 2) b.set(x + i, y - h + 1, L.trim[0]); }
const teeth = (b, side, x, y, w, t) => { for (let i = 0; i < w; i += 4) if (side === 'up') { b.rect(x + i, y, Math.min(2, w - i), 2, t[1]); b.set(x + i, y, t[0]); } else { b.set(x + i + 1, y - 1, t[0]); b.rect(x + i, y, Math.min(3, w - i), 1, t[1]); b.rect(x + i, y + 1, Math.min(3, w - i), 1, t[2]); } };
const horn = (b, L, x, y, r, tall) => { for (const s of [-1, 1]) for (let j = 0; j < tall; j++) { const w = j > tall * 0.6 ? 1 : 2, cx = Math.round(x + s * (r + Math.sin(j / tall * 2.4) * tall * 0.4)); for (let i = 0; i < w; i++) b.set(cx + i * s, y - j, L.trim[j > tall * 0.7 ? 0 : 1 + i]); } };
const ring = (b, L, x, y, r) => { b.rect(x - r, y, r * 2 + 1, 1, L.trim[1]); b.set(x - r, y, L.trim[2]); b.set(x + r, y, L.trim[2]); };
const hang = (b, L, x, y, w, h) => { b.rect(x, y, w, h, L.cloth[1]); b.rect(x, y, 1, h, L.cloth[0]); b.rect(x + w - 1, y, 1, h, L.cloth[2]); b.rect(x + (w >> 1), y + (h >> 1) - 1, 1, 2, L.trim[0]); };
const slope = (b, x, y, n, grow, t, from = 0) => b.taper(x, y, steps(n, j => from + j * grow), t);
// ---- the houses: no two alike. Each is put together from its own number: wings, storeys, roofs and what people have hung on it ----
const TINT = {
  up: [LOOK.up.wall, ['#f4f8ff', '#d8e2f0', '#b4c2d8', '#8494b0'], ['#fff0e0', '#f4d4b8', '#d4ac8c', '#a47c60'], ['#fff6cc', '#ecdca0', '#ccb878', '#988450'], ['#f8f0ff', '#e0d4ec', '#beaed0', '#8c7ca0']],
  down: [LOOK.down.wall, ['#806c98', '#584870', '#3e3254', '#281e38'], ['#a07058', '#744838', '#523026', '#341c18'], ['#807c78', '#585452', '#3e3a3a', '#262224'], ['#985058', '#6c343c', '#4c222c', '#30141c']],
};
const ROOF = {
  up: [...ROOFS.up, ['#ecdcff', '#bca0e4', '#8c70bc', '#584484'], ['#ffd8a0', '#ec9c54', '#bc6c34', '#7c441c'], ['#c8f4f4', '#74c8cc', '#469a a4'.replace(' ', ''), '#2c646c']],
  down: [...ROOFS.down, ['#8c8890', '#5c5862', '#403c46', '#28242e'], ['#e88858', '#b85030', '#803020', '#501a14'], ['#a8a070', '#747048', '#504c30', '#322e1c']],
};
const TOPS = { // a roof from (x, y), w wide and d deep
  gable: (b, x, y, w, d, t) => b.taper(x + (w - 1) / 2, y, steps(d, j => j / (d - 1) * w / 2), t, 3),
  hip: (b, x, y, w, d, t) => b.taper(x + (w - 1) / 2, y, steps(d, j => w * (0.26 + 0.24 * j / (d - 1))), t, 3),
  dome: (b, x, y, w, d, t) => { b.taper(x + (w - 1) / 2, y + 2, steps(d - 2, j => w / 2 * Math.sqrt(1 - (1 - (j + 1) / (d - 2)) ** 2)), t, 4); b.rect(x + (w >> 1), y, 1, 3, t[0]); },
  barn: (b, x, y, w, d, t) => b.taper(x + (w - 1) / 2, y, steps(d, j => { const u = j / (d - 1); return w / 2 * (u < 0.45 ? 0.15 + u * 1.3 : 0.735 + (u - 0.45) * 0.48); }), t, 3),
  onion: (b, x, y, w, d, t) => b.taper(x + (w - 1) / 2, y, steps(d, j => { const u = j / (d - 1); return u < 0.3 ? u * 2 : w / 2 * Math.min(1, 0.12 + Math.sin((u - 0.3) / 0.7 * 2.3) * 0.92); }), t, 5),
  stepped: (b, x, y, w, d, t) => { for (let k = 0; k < 3; k++) { const q = Math.round(w * (0.3 - k * 0.12)), a = y + Math.round(d * k / 3), e = Math.round(d / 3) + 1; b.rect(x + q, a, w - q * 2, e, t[1]); b.rect(x + q, a, w - q * 2, 1, t[0]); b.rect(x + w - q - 2, a + 1, 2, e - 1, t[2]); b.rect(x + q, a + e - 1, w - q * 2, 1, t[3]); } },
  twin: (b, x, y, w, d, t) => { const q = (w - 1) / 4, k = Math.max(3, Math.round(d * 0.75)); b.taper(x + q, y + d - k, steps(k, j => j / (k - 1) * q), t, 3); b.taper(x + q * 3, y, steps(d, j => j / (d - 1) * q), t, 3); },
  lean: (b, x, y, w, d, t, r, s) => { for (let j = 0; j < d; j++) { const q = Math.round((1 - j / (d - 1)) * w * 0.8); for (let i = 0; i < w - q; i++) b.set(s ? x + i : x + w - 1 - i, y + j, j % 3 === 2 ? t[2] : i > w - q - 3 ? t[0] : t[1]); } },
  flat: (b, x, y, w, d, t, r, s, side, wall) => { plain(b, x + 1, y + 3, w - 2, d - 2, wall); teeth(b, side, x, y + 1, w, t); b.rect(x, y + 3, w, 1, t[2]); },
  spike: (b, x, y, w, d, t) => { b.taper(x + (w - 1) / 2, y, steps(d, j => (j / (d - 1)) ** 1.8 * w / 2), t, 4); },
};
const TOP_NAMES = Object.keys(TOPS);
function paintHouse(b, L, side, n) {
  let z = (n * 7 + 13) & 0x7fffffff;
  const r = () => { z = (Math.imul(z, 1103515245) + 12345) & 0x7fffffff; return (z >>> 8) / 8388608; }, any = a => a[Math.floor(r() * a.length)], { w, h } = b, walls = any(TINT[side]), tops = any(ROOF[side]);
  const stack = (x, y, d) => { b.rect(x, y, 3, d, walls[2]); b.rect(x, y, 1, d, walls[1]); b.rect(x - 1, y, 5, 1, L.trim[1]); if (side === 'down') b.rect(x, y - 1, 3, 1, L.glass[1]); };
  const part = (x, wide, tall, roof, wall, front) => {
    const y = h - tall, kind = wide < 10 ? any(['gable', 'spike', 'dome', 'lean', 'onion']) : any(TOP_NAMES), most = kind === 'spike' ? 0.5 : kind === 'flat' || kind === 'stepped' ? 0.34 : 0.44;
    const d = Math.max(5, Math.min(Math.round(tall * (most - r() * 0.14)), Math.round(wide * (kind === 'spike' ? 1.3 : 0.85)) + 2)), top = y + d;
    if (r() < 0.55 && kind !== 'flat') stack(x + 2 + Math.floor(r() * Math.max(1, wide - 7)), Math.max(1, y + Math.floor(r() * d * 0.4)), d);
    plain(b, x + 1, top - 1, wide - 2, h - top + 1, wall);
    TOPS[kind](b, x, y, wide, d, roof, r, r() < 0.5, side, wall);
    b.rect(x, top, wide, 1, roof[3]);
    if (wide > 14 && d > 9 && ['gable', 'hip', 'barn'].includes(kind) && r() < 0.6) { const c = x + (wide >> 1) - 1; b.rect(c - 1, top - 5, 5, 5, wall[1]); b.taper(c + 1, top - 7, [1, 2, 3], roof); pane(b, L, c, top - 4, 3); } // a room in the roof
    let floors = 0;
    for (let f = h - 8; f - 7 >= top; f -= 8) { // the storeys above the street
      floors++;
      if (r() < 0.4) { b.rect(x, f, wide, 1, roof[1]); b.rect(x, f + 1, wide, 1, wall[3]); } // built out over the one below
      const many = Math.max(1, Math.floor((wide - 3) / 5)), gap = (wide - 2) / many, style = Math.floor(r() * 4), porch = r() < 0.22;
      for (let i = 0; i < many; i++) { const a = Math.round(x + 1 + gap * (i + 0.5) - 1); if (r() < 0.12) continue; if (style === 3) { b.rect(a - 1, f - 5, 4, 4, wall[3]); b.rect(a, f - 4, 2, 3, r() < 0.5 ? L.glow : L.glass[1]); } else pane(b, L, a, f - 5, style === 1 ? 4 : 3); if (style === 2) { b.rect(a - 1, f - 5, 1, 3, roof[1]); b.rect(a + 2, f - 5, 1, 3, roof[2]); } }
      if (porch) { b.rect(x - (x > 0 ? 1 : 0), f - 1, wide + 1, 1, L.trim[1]); for (let i = 0; i < wide; i += 2) b.set(x + i, f - 2, L.trim[2]); }
    }
    if (front) {
      const dw = wide > 16 ? 5 : 3, dx = x + 2 + Math.floor(r() * (wide - dw - 3)), k = r();
      gate(b, L, side, dx, h, dw, 7);
      for (const a of [dx - 4, dx + dw + 2]) if (a > x + 1 && a + 2 < x + wide - 1) pane(b, L, a, h - 6);
      if (k < 0.28 && wide > 13) { const c = r() < 0.5 ? roof : L.cloth; for (let i = 1; i < wide - 1; i++) { b.rect(x + i, h - 10, 1, 3, (i >> 1) % 2 ? c[1] : L.trim[0]); b.set(x + i, h - 8, (i >> 1) % 2 ? c[2] : L.trim[1]); } } else if (k < 0.42) hang(b, L, x + (dx > x + wide / 2 ? 2 : wide - 5), h - 13, 3, 6);
    }
    return { y, top, floors, c: x + (wide >> 1) };
  };
  const roof2 = r() < 0.6 ? tops : any(ROOF[side]), wall2 = r() < 0.7 ? walls : any(TINT[side]), k = r();
  let main;
  if (w >= 23 && k < 0.75) { // a house and its wing, on one side or the other
    const a = Math.round(w * (0.52 + r() * 0.14)), left = r() < 0.5, low = Math.round(h * (0.55 + r() * 0.25));
    part(left ? a - 1 : 0, w - a + 1, low, roof2, wall2, r() < 0.5);
    main = part(left ? 0 : w - a, a, h, tops, walls, true);
  } else if (w >= 19 && k > 0.6) { // a tower built onto the corner
    main = part(0, w, Math.round(h * 0.76), tops, walls, true);
    part(r() < 0.5 ? 0 : w - 8, 8, h, roof2, wall2, false);
  } else main = part(0, w, h, tops, walls, true);
  if (side === 'down') { if (r() < 0.3 && w > 14) horn(b, L, main.c, main.top - 1, Math.min(w >> 2, 6), 7); } else if (r() < 0.16) ring(b, L, main.c, Math.max(0, main.y), 2);
  if (r() < 0.14) { const y = Math.min(h - 14, main.top + 4); b.rect(main.c - 2, y, 5, 4, L.trim[1]); b.rect(main.c - 1, y + 1, 3, 2, side === 'up' ? '#ffffff' : L.glow); b.rect(main.c, y + 1, 1, 2, '#1c1430'); } // the house looks back
  if (r() < 0.3) { const green = side === 'up' ? ['#7cc070', '#b4e8a0', '#ff9cc4'] : ['#6c4438', '#9c5c40', '#ffb030'], a = 1 + Math.floor(r() * (w - 6)); b.rect(a, h - 2, 4, 2, green[0]); b.rect(a, h - 2, 2, 1, green[1]); b.set(a + 1, h - 3, green[2]); }
}
const MAKE = {
  post: [10, 18, (b, L, side) => { plain(b, 0, 3, 10, 15, L.wall); teeth(b, side, 0, 1, 10, side === 'up' ? L.wall : L.trim); b.rect(0, 5, 10, 1, L.trim[1]); b.rect(0, 16, 10, 2, L.wall[2]); }], // the city wall, a stretch at a time
  ipost: [10, 21, (b, L, side) => { plain(b, 0, 3, 10, 18, side === 'up' ? L.wall : L.alt); teeth(b, side, 0, 1, 10, L.roof); b.rect(0, 5, 10, 1, L.trim[1]); hang(b, L, 3, 9, 4, 6); }],
  tower: [17, 38, (b, L, side, n) => {
    plain(b, 2, 15, 13, 23, L.wall); b.rect(1, 14, 15, 1, L.trim[1]); b.rect(1, 36, 15, 2, L.wall[2]);
    if (side === 'up') { teeth(b, side, 1, 12, 15, L.wall); b.dome(8, 13, 6, n ? L.roof : L.alt, 1.2); b.rect(8, 3, 1, 3, L.trim[1]); ring(b, L, 8, 2, 2); } else { slope(b, 8, 2, 12, 0.55, n ? L.roof : L.alt); horn(b, L, 8, 13, 6, 8); }
    pane(b, L, 7, 19, 4); if (n) hang(b, L, 6, 26, 5, 7); else pane(b, L, 7, 28, 4);
  }],
  store: [15, 18, (b, L, side, n) => { const r = ROOFS[side][n]; plain(b, 1, 8, 13, 10, L.wall); b.taper(7, 2, [3, 5, 6, 7, 7, 7], r); gate(b, L, side, 4, 18, 7, 7); if (side === 'down') teeth(b, side, 2, 2, 11, L.trim); }],
  barracks: [45, 29, (b, L, side, n) => {
    plain(b, 2, 13, 41, 16, L.wall); b.rect(1, 12, 43, 1, L.trim[1]); b.rect(2, 28, 41, 1, L.wall[2]);
    const r = n ? L.alt : L.roof;
    if (side === 'up') { teeth(b, side, 2, 10, 41, L.wall); for (const x of [7, 37]) b.dome(x, 12, 6, r, 1); } else { b.taper(22, 5, steps(7, j => 13 + j * 1.2), r); horn(b, L, 22, 9, 17, 8); }
    gate(b, L, side, 18, 29, 9, 11); for (const x of [6, 12, 31, 37]) pane(b, L, x, 16); for (const x of [8, 34]) hang(b, L, x, 21, 3, 5);
  }],
  stall: [15, 13, (b, L, side, n) => {
    b.rect(1, 5, 1, 8, L.trim[2]); b.rect(13, 5, 1, 8, L.trim[3]); const c = ROOFS[side][n % 4], d = n > 3 ? L.cloth : L.trim;
    for (let i = 0; i < 15; i++) { const t = Math.floor(i / 3) % 2 ? c : d; b.rect(i, 1, 1, 4, t[1]); b.set(i, 1, t[0]); b.set(i, 4, t[2]); }
    b.rect(2, 9, 11, 4, L.door[0]); b.rect(2, 12, 11, 1, L.door[1]); for (let i = 0; i < 4; i++) b.rect(3 + i * 3 - (i > 2 ? 1 : 0), 7, 2, 2, ['#ffd860', '#ff7c70', '#8cd4a0', '#e8dcc0'][(i + n) % 4]);
  }],
  library: [56, 38, (b, L, side) => {
    plain(b, 3, 17, 50, 18, L.wall); b.rect(1, 34, 54, 2, L.wall[1]); b.rect(0, 36, 56, 2, L.wall[2]);
    for (let i = 0; i < 6; i++) { const x = 5 + i * 9 - (i > 2 ? 1 : 0); b.rect(x, 18, 3, 16, L.wall[0]); b.rect(x + 2, 18, 1, 16, L.wall[3]); }
    b.rect(1, 16, 54, 2, L.trim[1]); b.rect(1, 18, 54, 1, L.trim[2]);
    if (side === 'up') { slope(b, 28, 7, 9, 2.9, L.wall, 1); for (const x of [7, 48]) b.dome(x, 16, 5, L.alt, 1); } else { slope(b, 28, 4, 12, 2, L.alt, 3); horn(b, L, 28, 15, 23, 11); }
    eye(b, L, 28, 12, 2, side); gate(b, L, side, 25, 34, 6, 10);
  }],
  temple: [64, 52, (b, L, side) => {
    b.rect(0, 50, 64, 2, L.wall[2]); b.rect(2, 48, 60, 2, L.wall[1]); plain(b, 5, 28, 54, 20, L.wall);
    for (let i = 0; i < 8; i++) { const x = 7 + Math.round(i * 6.7); b.rect(x, 29, 3, 19, L.wall[0]); b.rect(x + 2, 29, 1, 19, L.wall[3]); }
    b.rect(3, 26, 58, 2, L.trim[1]); b.rect(3, 28, 58, 1, L.trim[2]);
    if (side === 'up') { plain(b, 19, 20, 26, 6, L.wall); b.dome(32, 21, 13, L.roof, 1.05); for (const x of [10, 54]) b.dome(x, 26, 5, L.alt, 1.2); b.rect(32, 4, 1, 4, L.trim[1]); ring(b, L, 32, 3, 4); eye(b, L, 32, 16, 3, side); } else { // a skull with the doors in its mouth
      b.taper(32, 5, [7, 10, 12, 14, 15, 16, 16, 16, 16, 16, 15, 15, 14, 13, 12, 12, 12, 11, 11, 11, 10], L.trim);
      for (const s of [-1, 1]) { b.rect(32 + s * 7 - 2, 11, 5, 5, L.dark); b.rect(32 + s * 7, 13, 1, 2, L.glass[1]); } b.rect(31, 18, 3, 2, L.dark); horn(b, L, 32, 13, 16, 14);
      for (const x of [8, 56]) slope(b, x, 15, 11, 0.4, L.alt);
    }
    gate(b, L, side, 27, 48, 10, 15); if (side === 'down') { b.rect(29, 38, 6, 10, L.glass[2]); b.rect(31, 42, 3, 6, L.glass[1]); }
  }],
  forge: [64, 46, (b, L, side) => {
    plain(b, 2, 23, 60, 23, L.wall); b.rect(1, 21, 62, 2, L.trim[1]); b.rect(1, 23, 62, 1, L.trim[2]);
    for (const [x, y] of [[6, 3], [30, 0], [50, 5]]) { plain(b, x, y + 2, 6, 19 - y, side === 'up' ? L.wall : L.alt); b.rect(x - 1, y + 1, 8, 1, L.trim[1]); b.rect(x + 1, y, 4, 1, L.glass[1]); }
    slope(b, 20, 13, 8, 0.8, L.roof, 3); slope(b, 43, 14, 7, 0.5, L.alt, 3);
    for (const x of [7, 26, 45]) { b.rect(x, 31, 12, 15, L.trim[2]); b.rect(x, 31, 12, 1, L.trim[1]); b.rect(x + 1, 32, 10, 14, L.dark); for (let i = 0; i < 10; i++) { const h = [5, 7, 9, 7, 10, 8, 6, 9, 7, 5][i]; b.rect(x + 1 + i, 46 - h, 1, h, L.glass[2]); b.rect(x + 1 + i, 46 - (h * 0.6 | 0), 1, h * 0.6 | 0, L.glass[1]); if (i % 3) b.rect(x + 1 + i, 44, 1, 2, L.glass[0]); } }
  }],
  arena: [70, 50, (b, L, side) => { // a ring of arches with sand in it
    const oval = (ry, cy, rx) => x => cy + ry * Math.sqrt(Math.max(0, 1 - ((x - 34.5) / rx) ** 2)), low = oval(13, 18, 35), high = oval(-13, 18, 35), inLow = oval(9, 17, 28), inHigh = oval(-9, 17, 28);
    for (let x = 0; x < 70; x++) {
      const t = x < 8 ? L.wall[0] : x > 56 ? L.wall[2] : L.wall[1], foot = Math.round(low(x)) + 18;
      for (let y = Math.round(high(x)); y < foot; y++) b.set(x, y, y < low(x) ? L.wall[0] : t);
      for (const d of [2, 10]) { b.set(x, Math.round(low(x)) + d - 1, L.trim[1]); if (x % 6 > 1 && x > 2 && x < 67) for (let y = 1; y < 6; y++) b.set(x, Math.round(low(x)) + d + y, y === 1 && (x % 6 === 2 || x % 6 === 5) ? t : L.dark); }
      if (x > 6 && x < 63) for (let y = Math.round(inHigh(x)); y < inLow(x); y++) b.set(x, y, y < inHigh(x) + 4 ? L.wall[y % 2 ? 2 : 3] : side === 'up' ? '#ecd8a0' : '#8c4830');
    }
    for (const x of [8, 22, 47, 61]) { b.rect(x, Math.round(high(x)) - 5, 1, 6, L.trim[2]); hang(b, L, x + 1, Math.max(0, Math.round(high(x)) - 5), 4, 4); }
    gate(b, L, side, 30, 49, 9, 12);
  }],
  spire: [17, 62, (b, L, side, n) => {
    plain(b, 2, 32, 13, 30, L.wall); plain(b, 4, 20, 9, 12, side === 'up' ? L.wall : L.alt); b.rect(1, 31, 15, 1, L.trim[1]); b.rect(3, 19, 11, 1, L.trim[1]); b.rect(2, 60, 13, 2, L.wall[2]);
    slope(b, 8, 4, 15, 0.4, ROOFS[side][n]); if (side === 'up') ring(b, L, 8, 3, 3); else horn(b, L, 8, 30, 6, 11);
    eye(b, L, 8, 25, 2, side); for (const y of [36, 45]) { pane(b, L, 5, y, 4); pane(b, L, 11, y, 4); } gate(b, L, side, 6, 62, 5, 9);
  }],
  keep: [100, 100, (b, L, side) => {
    b.rect(0, 97, 100, 3, L.wall[2]); plain(b, 4, 62, 92, 35, L.wall); b.rect(2, 60, 96, 2, L.trim[1]); b.rect(2, 62, 96, 1, L.trim[2]);
    plain(b, 22, 40, 56, 20, side === 'up' ? L.wall : L.alt); b.rect(20, 38, 60, 2, L.trim[1]); b.rect(20, 40, 60, 1, L.trim[2]);
    for (const x of [11, 88]) { plain(b, x - 8, 36, 17, 61, L.wall); b.rect(x - 9, 35, 19, 1, L.trim[1]); if (side === 'up') { b.dome(x, 35, 9, L.alt, 1.4); ring(b, L, x, 20, 4); } else { slope(b, x, 14, 21, 0.45, L.roof); horn(b, L, x, 35, 8, 11); } for (const y of [44, 58, 72]) pane(b, L, x, y, 6); }
    for (const x of [30, 70]) { plain(b, x - 5, 26, 11, 13, L.wall); if (side === 'up') b.dome(x, 26, 6, L.alt, 1.3); else slope(b, x, 13, 13, 0.5, L.alt); }
    if (side === 'up') { b.dome(50, 39, 19, L.roof, 1.15); eye(b, L, 50, 28, 5, side); b.rect(50, 11, 1, 7, L.trim[1]); ring(b, L, 50, 9, 7); ring(b, L, 50, 5, 4); } else { // a horned head, open mouthed
      b.taper(50, 12, [11, 15, 18, 20, 21, 22, 23, 23, 23, 23, 23, 22, 22, 21, 20, 20, 19, 19, 18, 18, 18, 17, 17, 16, 16, 16], L.roof); horn(b, L, 50, 24, 22, 23); for (const s of [-1, 1]) eye(b, L, 50 + s * 10, 21, 3, side);
      b.rect(39, 28, 23, 7, L.dark); for (let i = 0; i < 23; i += 3) { b.rect(39 + i, 28, 2, 2, L.trim[0]); b.rect(40 + i, 33, 1, 2, L.trim[0]); } b.rect(45, 31, 11, 2, L.glass[2]);
    }
    for (const x of [27, 36, 62, 71]) pane(b, L, x, 46, 7);
    gate(b, L, side, 42, 97, 17, 25); for (const x of [26, 67]) hang(b, L, x, 68, 7, 18);
  }],
  statue: [11, 25, (b, L, side, n) => {
    plain(b, 1, 18, 9, 7, L.wall); b.rect(0, 17, 11, 1, L.trim[1]); const t = side === 'up' ? L.roof : L.alt;
    slope(b, 5, 8, 9, 0.2, t, 1.5); b.rect(4, 4, 3, 4, t[1]); b.set(4, 4, t[0]);
    if (side === 'up') { for (const s of [-1, 1]) for (let j = 0; j < 6; j++) for (let i = 0; i < 4 - (j >> 1); i++) b.set(5 + s * (2 + i), 8 + j - i, t[i > 1 ? 2 : 0]); if (n) b.rect(9, 1, 1, 9, L.trim[0]); else ring(b, L, 5, 2, 2); } else { b.set(4, 6, L.glow); b.set(6, 6, L.glow); horn(b, L, 5, 4, 2, 4); if (n) b.rect(9, 3, 1, 13, L.trim[1]); }
  }],
  fountain: [25, 23, (b, L, side) => {
    b.taper(12, 13, [9, 11, 12, 12, 12], [L.glass[0], L.glass[1], L.glass[1], L.glass[2]]); plain(b, 0, 17, 25, 6, L.wall); b.rect(0, 17, 25, 1, L.trim[1]);
    b.rect(11, 5, 3, 11, L.wall[1]); b.rect(13, 5, 1, 11, L.wall[2]); b.rect(8, 7, 9, 1, L.trim[1]); if (side === 'up') eye(b, L, 12, 3, 2, side); else { b.rect(10, 1, 5, 4, L.trim[1]); b.set(11, 3, L.dark); b.set(13, 3, L.dark); horn(b, L, 12, 3, 3, 3); }
    for (const s of [-1, 1]) for (let j = 0; j < 6; j++) b.set(12 + s * (5 + (j >> 1)), 8 + j, L.glass[0]);
  }],
  tree: [15, 18, (b, L, side, n) => {
    if (side === 'up') { const t = [['#fff0a0', '#f4c840', '#d09428', '#94641c'], ['#ffe0ec', '#ff9cc4', '#d8689c', '#9c4470'], ['#d4f4b0', '#8ccc70', '#5c9c54', '#3c6c40']][n % 3]; b.rect(6, 11, 2, 7, '#a07a54'); for (const [x, y, r] of [[4, 10, 4], [10, 9, 4], [7, 6, 5], [7, 12, 4]]) b.dome(x, y, r, t, 1); } else { const t = L.trim; for (const [a, c, d, e] of [[7, 17, 7, 9], [7, 11, 2, 5], [7, 10, 12, 4], [4, 7, 1, 4], [7, 8, 7, 2]]) b.line(a, c, d, e, t[1]); b.line(8, 17, 8, 10, t[2]); for (const [x, y] of [[2, 4], [12, 3], [7, 1], [1, 3]]) b.set(x, y, L.glass[n % 3]); }
  }],
  lamp: [5, 16, (b, L, side) => { b.rect(2, 5, 1, 11, L.trim[2]); b.rect(1, 15, 3, 1, L.trim[3]); b.rect(1, 2, 3, 3, L.glass[0]); b.rect(1, 1, 3, 1, side === 'up' ? L.trim[1] : L.glass[1]); if (side === 'down') { b.set(2, 0, L.glass[2]); b.rect(0, 5, 5, 1, L.wall[2]); } }],
  well: [11, 13, (b, L) => { plain(b, 1, 8, 9, 5, L.wall); b.rect(2, 7, 7, 1, L.dark); b.rect(1, 3, 1, 5, L.door[0]); b.rect(9, 3, 1, 5, L.door[1]); slope(b, 5, 0, 4, 1.2, L.roof, 1); }],
  butt: [7, 12, (b, L) => { b.rect(3, 6, 1, 6, L.door[0]); b.rect(1, 0, 5, 7, '#e8d8a8'); b.rect(0, 1, 7, 5, '#e8d8a8'); b.rect(2, 1, 3, 5, L.cloth[1]); b.rect(1, 2, 5, 3, L.cloth[1]); b.rect(3, 3, 1, 1, '#fff4d0'); }],
  engine: [20, 31, (b, L, side) => { // the ward engines: a prism on an altar, or a heart in a cage
    plain(b, 2, 22, 16, 9, L.wall); b.rect(1, 21, 18, 1, L.trim[1]); for (const x of [2, 17]) b.rect(x, 6, 1, 15, L.trim[1]);
    if (side === 'up') { b.taper(10, 3, [...steps(7, j => 1 + j * 0.65), ...steps(9, j => 5 - j * 0.5)], L.glass.concat('#2c62a0')); eye(b, L, 10, 10, 2, side); ring(b, L, 10, 1, 4); } else { b.taper(10, 5, [3, 5, 6, 6, 6, 6, 5, 5, 4, 4, 3, 2, 1, 1], ['#ff9070', '#dc3028', '#981820', '#5c0c18']); b.rect(8, 2, 2, 4, '#981820'); b.rect(11, 3, 2, 3, '#dc3028'); }
    for (const y of [7, 19]) b.rect(3, y, 14, 1, L.trim[2]);
  }],
};
const LOOKS = { tower: 2, barracks: 2, stall: 8, spire: 4, statue: 2, tree: 3, store: 4 }, pics = new Map();
/** A building's picture, painted the first time it is wanted. Every house has one of its own. */
function pic(kind, side, n = 0, own = null) {
  const k = own ? `${side}${own.id}` : `${kind} ${side} ${n % (LOOKS[kind] ?? 1)}`;
  if (!pics.has(k)) {
    if (pics.size > 1400) pics.clear();
    const [w, h, paint] = own ? [own.w, own.h, paintHouse] : MAKE[kind];
    pics.set(k, sheet(w, h, own && side === 'down' ? '#160a12' : LOOK[side].ink, b => paint(b, LOOK[side], side, own ? n : n % (LOOKS[kind] ?? 1))));
  }
  return pics.get(k);
}
const stand = (g, image, x, y, wide = image.width * B, tall = image.height * B, flip = false) => {
  const ctx = g.ctx;
  ctx.imageSmoothingEnabled = false;
  if (flip) { ctx.save(); ctx.translate(Math.round(x), 0); ctx.scale(-1, 1); ctx.drawImage(image, -Math.round(wide / 2), Math.round(y - tall), Math.round(wide), Math.round(tall)); ctx.restore(); } else ctx.drawImage(image, Math.round(x - wide / 2), Math.round(y - tall), Math.round(wide), Math.round(tall));
};

// ---- the ground ----
const paint = list => list.map(c => rgb(...c));
const FLOOR = {
  up: { pave: paint([[236, 228, 206], [224, 214, 190], [208, 196, 168]]), road: paint([[252, 246, 226], [242, 232, 204], [218, 202, 164]]), kerb: paint([[240, 204, 104], [222, 180, 80], [196, 150, 60]]), plaza: paint([[206, 228, 248], [190, 216, 242], [160, 190, 224]]), star: paint([[255, 238, 170], [250, 224, 136], [226, 190, 96]]),
    yard: paint([[232, 212, 160], [222, 200, 146], [206, 182, 126]]), garden: paint([[178, 220, 146], [164, 208, 134], [142, 188, 116]]), bank: paint([[236, 220, 170], [226, 208, 156], [206, 186, 134]]), pond: paint([[140, 206, 246], [122, 190, 238], [196, 234, 255]]), court: paint([[250, 246, 236], [232, 226, 212], [206, 196, 176]]), carpet: paint([[92, 148, 230], [80, 134, 218], [246, 214, 110]]), bridge: paint([[250, 240, 214], [236, 222, 188], [214, 192, 146]]), lane: paint([[224, 212, 188], [212, 198, 172], [192, 176, 148]]) },
  down: { pave: paint([[62, 48, 58], [54, 40, 50], [40, 28, 38]]), road: paint([[86, 66, 72], [76, 58, 64], [54, 38, 46]]), kerb: paint([[214, 84, 34], [190, 66, 28], [130, 40, 22]]), plaza: paint([[92, 34, 34], [80, 28, 30], [56, 18, 22]]), star: paint([[196, 62, 32], [172, 48, 28], [110, 28, 22]]),
    yard: paint([[92, 62, 48], [82, 54, 42], [66, 42, 34]]), garden: paint([[52, 44, 46], [44, 36, 40], [74, 62, 58]]), bank: paint([[112, 40, 24], [96, 32, 20], [70, 22, 16]]), pond: paint([[255, 136, 34], [240, 104, 24], [255, 214, 84]]), court: paint([[48, 34, 46], [40, 28, 38], [28, 18, 28]]), carpet: paint([[166, 30, 34], [146, 24, 30], [226, 170, 70]]), bridge: paint([[132, 112, 96], [118, 98, 84], [92, 74, 64]]), lane: paint([[72, 54, 60], [62, 46, 52], [46, 32, 40]]) },
};
const MUD = { up: paint([[206, 192, 160], [190, 174, 142], [168, 150, 120]]), down: paint([[78, 34, 24], [64, 28, 22], [48, 20, 18]]) };
/** The colour underfoot (one square of the ground, 10 across) where the war has a say in it, or null. */
export function warGround(i, j, x, y) {
  const c = cityAt(x, y);
  if (c) {
    const k = ground(c.side, c.u, c.v), F = FLOOR[c.side][k];
    if (!F) return null;
    if (k === 'garden' || k === 'yard' || k === 'bank') { const n = noise(x / 60, y / 60, 662); return F[n > 0.66 ? 2 : n < 0.4 ? 1 : 0]; }
    if (k === 'pond') return F[(i + j * 3) % 11 === 0 ? 2 : noise(x / 50, y / 30, 663) > 0.5 ? 1 : 0];
    if (k === 'carpet') return Math.abs(c.u) > 58 ? F[2] : F[(j >> 2) % 2 ? 1 : 0];
    if (k === 'bridge') return F[(j >> 1) % 4 === 0 ? 2 : (j >> 1) % 2];
    if (k === 'star') return F[(Math.floor(c.u / 50) + Math.floor(c.v / 50)) % 2 ? 1 : 0];
    const slab = hash(Math.floor(i / 6), Math.floor(j / 4), 664); // big flagstones, near enough one colour
    return F[slab > 0.97 ? 2 : slab > 0.7 ? 1 : 0];
  }
  if (x < CITIES.up.x - 2400 || x > CITIES.up.x + 2400) return null;
  const e = edge(x), far = Math.abs(y - e), side = y < e ? 'up' : 'down';
  // the way from each main gate down to the line, and the churned ground along it
  if (Math.abs(x - CITIES.up.x) < 90 + noise(y / 90, 1, 665) * 40 && y > CITIES.up.gate && y < CITIES.down.gate) return MUD[side][noise(x / 40, y / 40, 666) > 0.55 ? 1 : 0];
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
  for (const q of town(side).walks) { // to and fro along their own bit of street
    const i = q.n, s = (clock * (0.6 + (i % 4) * 0.16) + i * 733) % (q.long * 2), k = (s < q.long ? s : q.long * 2 - s) / q.long, x = q.x0 + (q.x1 - q.x0) * k, y = q.y0 + (q.y1 - q.y0) * k;
    if (x < cx - 60 || x > cx + W + 60 || y < cy - 60 || y > cy + H + 90) continue;
    out.push({ id: `citizen ${side}${i}`, y, draw: () => { shadow(g, x - cx, y - cy, 30); const im = troop(side, i % 3 ? 'bow' : 'foot'); stand(g, im, x - cx, y - cy + Math.round(Math.sin(clock * 0.14 + i)) * 3, im.width * (i % 4 ? 2 : 3), im.height * (i % 4 ? 2 : 3), i % 2 > 0); } });
  }
}
/** Everything of the war that stands on the ground near the view. */
export function standingWar(g, ws, cx, cy, clock, viewer) {
  const w = War.war(ws), out = [], near = (x, y, a, b) => x + a > cx && x - a < cx + W && y > cy - 20 && y - b < cy + H;
  const add = (id, y, draw) => out.push({ id, y, draw });
  for (const side of SIDES) {
    const c = CITIES[side], mid = c.gate + c.dir * DEEP / 2;
    if (Math.abs(cx + W / 2 - c.x) > HALF + W || Math.abs(cy + H / 2 - mid) > DEEP / 2 + H + 300) continue;
    for (const b of standingIn(side, cx - 310, cy - 200, cx + W + 310, cy + H + 610)) {
      if (!near(b.x, b.y, 310, 610)) continue;
      const x = b.x - cx, y = b.y - cy, wide = b.x1 - b.x0;
      if (b.kind === 'post' || b.kind === 'ipost') { add(`war ${side}${b.id}`, b.y, () => stand(g, pic(b.kind, side), x, y + B)); continue; }
      add(`war ${side}${b.id}`, b.y, () => {
        const im = pic(b.kind, side, b.n, b.kind === 'house' ? b : null);
        put(g, x - wide / 2 + 6, y - 9, wide + 9, 18, 'rgba(20,8,20,0.22)'); put(g, x - wide / 2 + 18, y + 9, wide - 21, 6, 'rgba(20,8,20,0.16)');
        const hides = viewer && viewer.y < b.y0 + 10 && viewer.y > b.y - im.height * B + 20 && Math.abs(viewer.x - b.x) < im.width * B / 2; // you are behind it: see through
        if (hides) g.ctx.globalAlpha = 0.4;
        stand(g, im, x, y + B);
        g.ctx.globalAlpha = 1;
        if (b.kind === 'forge') for (let i = 0; i < 9; i++) { const q = (clock * 0.9 + i * 31) % 150, k = i % 3; put(g, x + [-138, 6, 126][k] + Math.sin(q * 0.05 + i) * 9, y - [264, 282, 252][k] - q, 12 + q / 12, 12 + q / 12, side === 'up' ? `rgba(255,255,255,${0.7 - q / 220})` : `rgba(60,44,52,${0.8 - q / 200})`); }
        if (b.kind === 'lamp') { g.color(...(side === 'up' ? [255, 246, 190, 40] : [255, 120, 40, 50 + Math.sin(clock * 0.2 + b.id) * 18])); g.fill(x - 27, y - 102, 54, 54); }
      });
    }
    // the gates, when they are shut
    const bars = War.shut(ws);
    for (const [name, u, v, wide] of [['main', 0, GATE.main[2], 240], ['citadel', 0, GATE.citadel[2], 180]]) {
      const [x, y0] = at(side, u, v), y = Math.max(y0, at(side, u, v + 38)[1]);
      if (bars(side, name) && near(x, y, 200, 200)) add(`gate ${side}${name}`, y, () => {
        const L = LOOK[side], a = x - cx - wide / 2, b = y - cy, tall = 108;
        put(g, a, b - tall, wide, tall, L.ink); for (let i = 0; i < wide; i += 18) { put(g, a + i + 3, b - tall + 6, 12, tall - 6, L.trim[1]); put(g, a + i + 3, b - tall + 6, 3, tall - 6, L.trim[0]); put(g, a + i + 12, b - tall + 6, 3, tall - 6, L.trim[2]); }
        for (const k of [24, 66]) { put(g, a, b - tall + k, wide, 12, L.trim[2]); put(g, a, b - tall + k, wide, 3, L.trim[1]); }
      });
    }
    folk(g, ws, side, cx, cy, clock, out);
    // the standards inside: theirs while they stand, yours once they are down
    town(side).standards.forEach(([u, v], i) => {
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
    if (hash(i, j, 673) > 0.55 || Math.abs(x - CITIES.up.x) > 2350 || Math.abs(y - edge(x)) > 480 || Math.abs(x - CITIES.up.x) < 110) continue;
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
