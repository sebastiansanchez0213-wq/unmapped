// The war on Empyrean, drawn: Aurelia (white stone, gold, sky glass, too many eyes) and Cinderhold (basalt, horn, fire, too many teeth),
// their soldiers and marshals, the banners on the line and everything that is thrown. Buildings are painted once each, square by square
// (6 screen pixels to a square: big, plain shapes), lit from the top left with a darker line round them. Drawing only.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as War from '../sim/war.js';
import { SIDES, CITIES, ENGINES, HALF, DEEP, SIZE, BULK, GATE, at, cityAt, ground, other, standingIn, town } from '../sim/warcity.js';
import { edge } from '../sim/empyrean.js';
import { hash, noise } from '../sim/smallplanet.js';
import { shadow, holdBar } from './planetdraw.js';
import { textWidth } from './pixeltext.js';
import { rgb } from './g.js';
import { citizen } from './citizenart.js';

const S = 3;
// ---- colours: [light, main, shade, dark] ----
const LOOK = {
  up: { ink: '#3c2a28', wall: ['#fffcf0', '#eee4cc', '#d0c2a2', '#a8967a'], roof: ['#fff0a0', '#f0c448', '#cc922a', '#96601e'], alt: ['#c4e8ff', '#7ab4ec', '#4e80c4', '#32548c'],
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
function paintHouse(b, L, side, n, own) {
  let z = (n * 7 + 13) & 0x7fffffff;
  const r = () => { z = (Math.imul(z, 1103515245) + 12345) & 0x7fffffff; return (z >>> 8) / 8388608; }, any = a => a[Math.floor(r() * a.length)], int = (a, c) => a + Math.floor(r() * (c - a + 1));
  const { w, h } = b, up = side === 'up', anyWall = any(TINT[side]), anyRoof = any(ROOF[side]), walls = own.tint === undefined || r() < 0.15 ? anyWall : TINT[side][own.tint], roof = own.roof === undefined || r() < 0.2 ? anyRoof : ROOF[side][own.roof], trim = any(ROOF[side]), mid = w >> 1, half = (w - 1) >> 1;
  const wood = up ? ['#c89868', '#a87848', '#7c5230', '#543418'] : ['#8c5040', '#66342c', '#44201e', '#281012'];
  const lit = () => (r() < 0.5 ? L.glow : L.glass[1]);
  const round = (x, y) => { b.rect(x, y - 1, 4, 5, walls[3]); b.rect(x + 1, y - 2, 2, 1, walls[3]); b.rect(x + 1, y - 1, 2, 4, lit()); b.rect(x, y, 4, 2, lit()); };
  const door = (x, dw = 3, dh = 7) => gate(b, L, side, x, h, dw, dh);
  const arch = (x, y, dw, dh) => { b.rect(x, y - dh + 2, dw, dh - 2, L.dark); b.rect(x + 1, y - dh + 1, dw - 2, 1, L.dark); b.rect(x + 2, y - dh, Math.max(1, dw - 4), 1, L.dark); };
  const cyl = (x, y, cw, ch, t) => { for (let i = 0; i < cw; i++) { const k = i / (cw - 1); b.rect(x + i, y, 1, ch, k < 0.22 ? t[0] : k > 0.82 ? t[3] : k > 0.62 ? t[2] : t[1]); } };
  const green = up ? ['#5c9c54', '#8ccc70', '#ff9cc4', '#fff0a0'] : ['#5c3428', '#9c5c40', '#ffb030', '#ff6040'];
  const SHAPES = {
    hut() { const body = int(9, Math.max(9, h - 10)), top = h - body; cyl(1, top, w - 2, body, walls); if (r() < 0.5) b.taper(mid, 0, steps(top + 2, j => 0.5 + j / (top + 1) * (half - 0.5)), roof, 3); else b.dome(mid, top + 1, half, roof, Math.min(1.25, top / half)); b.rect(0, top, w, 1, roof[3]); door(mid - 1); if (body > 15) round(mid - 2, top + 3); },
    long() { const top = int(8, 10); plain(b, 1, top, w - 2, h - top, walls); const kind = int(0, 2); if (kind === 0) b.taper(mid, 0, steps(top + 1, j => half - 6 + j * 0.7), roof, 3); else if (kind === 1) for (let i = 0; i < 3; i++) { const q = Math.floor(w / 3 / 2); b.taper(i * Math.floor(w / 3) + q, 2, steps(top - 1, j => j / (top - 2) * q), roof, 3); } else { b.rect(0, top - 5, w, 6, roof[1]); for (let i = 0; i < w; i += 4) b.rect(i, top - 5, 2, 6, roof[2]); b.rect(0, top - 6, w, 1, roof[0]); } b.rect(0, top, w, 1, roof[3]); for (let x = 3; x < w - 4; x += 8) if (r() < 0.45) door(x); else { arch(x, h - 3, 5, 7); b.rect(x + 1, h - 8, 3, 4, lit()); } },
    tower() { const top = int(12, 15), tw = w - 4; plain(b, 2, top, tw, h - top, walls); const kind = int(0, 2); if (kind === 0) b.taper(mid, 0, steps(top + 1, j => (j / top) ** 1.6 * (half - 0.5)), roof, 4); else if (kind === 1) { b.rect(0, top - 6, w, 7, wood[1]); b.rect(0, top - 6, w, 1, wood[0]); for (let i = 2; i < w; i += 3) b.rect(i, top - 5, 1, 6, wood[2]); b.taper(mid, top - 11, steps(5, j => 2 + j * (half - 2) / 4), roof); } else { b.dome(mid, top - 3, half - 2, roof, 1.1); teeth(b, side, 1, top - 2, w - 2, walls); } for (let y = top + 4; y < h - 12; y += 9) if (r() < 0.5) round(mid - 2, y); else { arch(mid - 2, y + 6, 4, 6); b.rect(mid - 1, y + 2, 2, 4, lit()); } door(mid - 1); },
    shop() { const top = int(9, 12); plain(b, 1, top, w - 2, h - top, walls); b.rect(1, top - 6, w - 2, 6, walls[1]); b.rect(mid - 4, top - 8, 9, 2, walls[1]); b.rect(1, top - 6, w - 2, 1, L.trim[1]); b.rect(mid - 4, top - 8, 9, 1, L.trim[1]); b.rect(3, top - 4, w - 6, 5, wood[2]); for (let i = 4; i < w - 4; i += 3) b.rect(i, top - 3, 2, 3, any([L.trim[0], lit(), green[2]])); for (let i = 0; i < w; i++) { const c = (i >> 1) % 2 ? roof : ['#fff', L.trim[0], L.trim[1], L.trim[2]]; b.rect(i, h - 12, 1, 4, c[1]); if (i % 4 !== 3) b.set(i, h - 8, c[2]); } const left = r() < 0.5, dx = left ? 2 : w - 6; door(dx, 4); const a = left ? 8 : 2, ww = w - 10; b.rect(a, h - 7, ww, 6, L.trim[2]); b.rect(a + 1, h - 6, ww - 2, 4, lit()); for (let i = a + 3; i < a + ww - 2; i += 3) b.rect(i, h - 4, 2, 2, any(roof)); },
    tent() { const t = roof, o = any(ROOF[side]); for (let j = 0; j < h - 2; j++) { const q = Math.round((j / (h - 3)) ** 0.7 * half); for (let i = -q; i <= q; i++) { const stripe = Math.floor((i / (q + 1) + 1) * 3) % 2; b.set(mid + i, j + 2, (stripe ? t : o)[i < -q * 0.5 ? 0 : i > q * 0.5 ? 2 : 1]); } } for (let j = 0; j < 8; j++) for (let i = -Math.round(j * 0.55); i <= Math.round(j * 0.55); i++) b.set(mid + i, h - 8 + j, L.dark); b.rect(mid, 0, 1, 3, wood[2]); b.rect(mid + 1, 0, 3, 2, L.cloth[1]); },
    aframe() { for (let j = 0; j < h; j++) { const q = Math.round(j / (h - 1) * half); for (let i = -q; i <= q; i++) b.set(mid + i, j, Math.abs(i) > q - 3 ? roof[i < 0 ? 0 : 2] : walls[i < 0 ? 1 : 2]); if (j % 4 === 3) for (const s of [-1, 1]) b.rect(mid + s * q - (s > 0 ? 2 : 0), j, 3, 1, roof[3]); } round(mid - 2, Math.round(h * 0.45)); door(mid - 2, 4); },
    stack() { let y = h, x = int(0, 3), bw = w - 4; for (let k = 0; y > 9; k++) { const tall = Math.min(y - 6, int(9, 12)), t = TINT[side][(n + k * 2) % TINT[side].length]; y -= tall; plain(b, x, y, bw, tall, t); b.rect(x - 1, y, bw + 2, 1, L.trim[2]); if (k === 0) door(x + int(2, Math.max(2, bw - 6))); else { pane(b, L, x + 3, y + 4, 4); if (bw > 11) round(x + bw - 7, y + 4); b.line(x + (k % 2 ? 1 : bw - 2), y + tall, x + (k % 2 ? 3 : bw - 4), y + tall + 2, wood[2]); } bw = Math.max(9, bw - int(0, 3)); x = Math.max(1, Math.min(w - bw - 1, x + (k % 2 ? -1 : 1) * int(2, 4))); } TOPS[any(['gable', 'lean', 'dome', 'hip'])](b, Math.max(0, x - 1), Math.max(0, y - 7), Math.min(w, bw + 2), Math.min(8, y + 1), roof, r, r() < 0.5, side, walls); },
    court() { const low = h - int(10, 12), a = int(8, 11), left = r() < 0.5, tx = left ? 0 : w - a; plain(b, tx, 8, a, h - 8, walls); TOPS[any(['gable', 'hip', 'dome', 'barn'])](b, tx, 0, a, 9, roof, r, false, side, walls); pane(b, L, tx + 2, 12, 4); door(tx + (a >> 1) - 1); const wx = left ? a : 0, ww = w - a; b.rect(wx, low - 4, ww, 4, green[0]); for (let i = 1; i < ww - 2; i += 4) { b.dome(wx + i + 2, low - 3, 3, [green[1], green[1], green[0], green[0]], 1.3); b.set(wx + i + 1, low - 5, green[int(2, 3)]); } plain(b, wx, low, ww, h - low, TINT[side][(n + 1) % TINT[side].length]); b.rect(wx, low, ww, 1, trim[1]); arch(wx + (ww >> 1) - 3, h, 6, 8); },
    glass() { const base = h - int(8, 10); plain(b, 1, base, w - 2, h - base, walls); const tall = base - 2, t = up ? ['#eafcff', '#a8e4f0', '#68b8d8', '#3c7ca0'] : ['#ffc890', '#e8743c', '#a83c28', '#601c1c']; b.dome(mid, base, half, t, Math.min(1.4, tall / half)); for (const k of [-0.55, 0, 0.55]) for (let j = 0; j < tall; j++) { const x = Math.round(mid + k * half * Math.sin(Math.min(1, (j + 2) / tall) * 1.57)); if (b.get(x, base - tall + j)) b.set(x, base - tall + j, t[3]); } for (let i = 4; i < w - 4; i += 5) { b.rect(i, base - 3, 2, 3, green[0]); b.set(i, base - 4, green[2]); } b.rect(0, base, w, 1, L.trim[1]); door(mid - 2, 4); },
    mill() { const top = int(11, 14); for (let y = top; y < h; y++) { const q = Math.round(half * 0.6 + (y - top) / (h - top) * half * 0.35); for (let i = -q; i <= q; i++) b.set(mid + i, y, i < -q + 2 ? walls[0] : i > q - 3 ? walls[2] : walls[1]); } b.dome(mid, top + 1, Math.round(half * 0.65), roof, 0.9); const cx = mid, cy = top + 2, len = Math.min(half, top) - 1; for (const [sx, sy] of [[1, -1], [-1, 1], [1, 1], [-1, -1]]) for (let k = 2; k <= len; k++) { b.set(cx + sx * k, cy + sy * k, wood[2]); b.set(cx + sx * k + sx, cy + sy * k, L.trim[0]); b.set(cx + sx * k + sx * 2, cy + sy * k, L.trim[1]); } b.rect(cx - 1, cy - 1, 3, 3, wood[0]); door(mid - 2, 4); },
    works() { const top = int(11, 13); plain(b, 1, top, w - 2, h - top, walls); for (let i = 0; i < 3; i++) { const a = 1 + i * Math.floor((w - 2) / 3), q = Math.floor((w - 2) / 3); for (let j = 0; j < 6; j++) b.rect(a, top - 6 + j, Math.max(1, Math.round(q * (j + 1) / 6)), 1, j % 2 ? roof[2] : roof[1]); b.rect(a, top - 6, 1, 6, L.glass[1]); } const sx = r() < 0.5 ? 3 : w - 7; b.rect(sx, 0, 4, top - 5, trim[2]); b.rect(sx, 0, 1, top - 5, trim[1]); b.rect(sx - 1, 0, 6, 2, L.trim[1]); b.rect(sx - 1, 3, 6, 1, trim[3]); arch(3, h, 11, 11); for (let i = 5; i < 12; i += 2) b.rect(i, h - int(2, 5), 1, 2, L.glass[1]); for (let x = 17; x < w - 4; x += 6) pane(b, L, x, h - 9, 4); },
    shell() { const rad = Math.min(half, h - 8), cy = h - rad - 3; for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) { const d = Math.hypot(x, y); if (d > rad) continue; const turn = (d / 3.6 + Math.atan2(y, x) / 6.283 + 8) % 1; b.set(mid + x, cy + y, turn < 0.2 ? roof[3] : x + y < -rad * 0.5 ? roof[0] : x + y > rad * 0.6 ? roof[2] : roof[1]); } plain(b, 2, h - 8, w - 4, 8, walls); door(mid - 2, 4); round(2 + int(1, 2), h - 7); if (up) ring(b, L, mid, Math.max(0, cy - rad - 1), 3); else horn(b, L, mid, cy - 2, rad - 2, 6); },
    steps() { let y = h, bw = w; const t = [walls, TINT[side][(n + 1) % TINT[side].length]]; for (let k = 0; k < 4 && bw >= 7 && y > 7; k++) { const tall = Math.min(y - 3, k ? 7 : 9), x = (w - bw) >> 1; y -= tall; plain(b, x, y, bw, tall, t[k % 2]); b.rect(x, y, bw, 2, roof[1]); b.rect(x, y, bw, 1, roof[0]); if (k) for (let i = x + 3; i < x + bw - 3; i += 6) pane(b, L, i, y + 3, 2); bw -= int(6, 8); } door(mid - 2, 4); if (r() < 0.5) eye(b, L, mid, Math.max(3, y - 1), 2, side); else b.rect(mid, Math.max(0, y - 6), 1, 6, L.trim[1]); },
    gatehouse() { const top = int(12, 14); plain(b, 1, top, w - 2, h - top, walls); for (const x of [0, w - 8]) { plain(b, x, 9, 8, h - 9, walls); b.taper(x + 4, 0, steps(10, j => j * 0.45), roof, 3); pane(b, L, x + 3, 13, 4); pane(b, L, x + 3, 22, 4); } teeth(b, side, 8, top - 2, w - 16, walls); arch(mid - 5, h, 10, 14); hang(b, L, mid - 2, top + 1, 4, 5); },
    mushroom() { const cap = int(12, 16); cyl(mid - 6, cap - 2, 12, h - cap + 2, up ? TINT.up[0] : TINT.down[4]); b.dome(mid, cap, half, roof, Math.min(1, cap / half)); b.rect(mid - half, cap, half * 2 + 1, 2, roof[3]); for (let i = 0; i < 6; i++) { const x = mid + int(-half + 3, half - 4), y = int(3, cap - 4); if (b.get(x, y) && b.get(x + 2, y + 1)) b.rect(x, y, 3, 2, up ? '#fff8e8' : L.glow); } door(mid - 2, 4); round(mid - 2, cap + 3); },
  };
  // the odd builds: none of these is a box with a hat
  const MAT = side === 'up'
    ? [['#f4f0e4', '#d0c8b4', '#a49c88', '#706858'], ['#ffd0b0', '#e89470', '#bc6448', '#7c3c2c'], ['#f8e8a0', '#d8bc5c', '#a88c38', '#6c5820'], ['#d0f0d8', '#88c8a0', '#549870', '#306048'], ['#d8e4ff', '#a0b4ec', '#7084c0', '#44507c']]
    : [['#a89c98', '#746864', '#504644', '#2c2424'], ['#c86850', '#94402c', '#642818', '#38140c'], ['#c09c54', '#8c6c30', '#5c441c', '#30220c'], ['#709078', '#486450', '#2c4434', '#14241c'], ['#8878a8', '#5c4c7c', '#3c3054', '#201830']];
  const mat = MAT[int(0, 4)], mat2 = MAT[int(0, 4)];
  const ball = (cx, cy, rx, ry, t) => { for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) { const d = (i / (rx + 0.5)) ** 2 + (j / (ry + 0.5)) ** 2; if (d <= 1) b.set(cx + i, cy + j, i + j < -(rx + ry) * 0.34 ? t[0] : i + j > (rx + ry) * 0.34 ? t[2] : t[1]); } };
  const port = (cx, cy, q) => { ball(cx, cy, q + 1, q + 1, [mat[3], mat[3], mat[3]]); ball(cx, cy, q, q, [L.glass[0], lit(), L.glass[2]]); };
  const hole = (cx, q, tall) => { for (let j = 0; j < tall; j++) { const k = j > tall - q - 1 ? Math.round(Math.sqrt(Math.max(0, q * q - (j - (tall - q - 1)) ** 2))) : q; b.rect(cx - k, h - 1 - j, k * 2 + 1, 1, L.dark); } };
  const ODD = {
    arch() { const q = half; for (let j = 0; j < h - 2; j++) for (let i = -q; i <= q; i++) { const y = h - 1 - j, d = (i / q) ** 2 + (j / (h - 3)) ** 2, inner = (i / (q * 0.5)) ** 2 + (j / (h * 0.45)) ** 2; if (d <= 1 && inner > 1) b.set(mid + i, y, i < -q * 0.45 ? mat[0] : i > q * 0.45 ? mat[2] : mat[1]); } for (const s of [-1, 1]) { gate(b, L, side, mid + s * Math.round(q * 0.72) - 1, h, 3, 6); port(mid + s * Math.round(q * 0.6), Math.round(h * 0.55), 1); } port(mid, Math.round(h * 0.28), 2); },
    pods() { const r1 = Math.max(4, Math.round(w * 0.26)); for (const [x, y, q] of [[mid - r1, h - r1 - 9, r1], [mid + r1, h - r1 - 14, r1 - 1], [mid - 1, r1 + 1, r1]]) { b.line(x, y, mid, h - 1, mat2[2]); b.line(x + 1, y, mid + 1, h - 1, mat2[3]); ball(x, y, q, q, mat); port(x, y, Math.max(1, q - 3)); } b.rect(mid - 3, h - 2, 8, 2, mat2[3]); },
    crystal() { for (const [x, top, q] of [[mid - half * 0.55, h * 0.35, half * 0.4], [mid + half * 0.55, h * 0.5, half * 0.38], [mid, 0, half * 0.55]]) for (let y = Math.round(top); y < h; y++) { const k = Math.round(Math.min(q, (y - top) * 0.8)); for (let i = -k; i <= k; i++) b.set(Math.round(x) + i, y, i < -k * 0.3 ? mat[0] : i > k * 0.3 ? mat[2] : mat[1]); } hole(mid, 2, 8); b.line(mid - 2, 6, mid - 2, h - 12, '#ffffff'); },
    barrel() { const ry = Math.round(h * 0.34), cy = h - ry - 4; ball(mid, cy, half, ry, mat); for (let x = mid - half + 4; x < mid + half - 2; x += 6) for (let y = cy - ry; y <= cy + ry; y++) if (b.get(x, y)) b.set(x, y, mat[3]); for (const s of [-1, 1]) b.rect(mid + s * Math.round(half * 0.6) - 1, cy + ry - 1, 3, h - cy - ry + 1, mat2[3]); port(mid + Math.round(half * 0.45), cy, 3); hole(mid - Math.round(half * 0.3), 3, 10); b.rect(mid + 2, cy - ry - 5, 3, 6, mat2[2]); },
    pyramid() { for (let y = 2; y < h; y++) { const k = Math.round((y - 2) / (h - 3) * half); for (let i = -k; i <= k; i++) b.set(mid + i, y, i < 0 ? (y % 4 ? mat[1] : mat[2]) : (y % 4 ? mat[2] : mat[3])); } hole(mid, 3, 9); port(mid, Math.round(h * 0.42), 2); ball(mid, 2, 2, 2, [L.glow, L.glow, L.glass[1]]); },
    igloo() { const ry = Math.min(h - 3, Math.round(half * 0.9)); for (let j = 0; j <= ry; j++) { const k = Math.round(half * Math.sqrt(1 - (j / (ry + 1)) ** 2)); for (let i = -k; i <= k; i++) b.set(mid + i, h - 1 - j, j % 5 === 0 || (i + (Math.floor(j / 5) % 2) * 4 + 99) % 8 === 0 ? mat[2] : i < -k * 0.4 ? mat[0] : mat[1]); } const s = r() < 0.5 ? -1 : 1; ball(mid + s * Math.round(half * 0.4), h - 6, 7, 6, mat2); hole(mid + s * Math.round(half * 0.4), 3, 8); port(mid - s * Math.round(half * 0.4), h - Math.round(ry * 0.6), 2); },
    stilts() { const top = int(4, 8), low = h - int(12, 16); for (const x of [2, Math.round(w * 0.35), Math.round(w * 0.65), w - 3]) b.line(x, low, x + (x < mid ? -1 : 1), h - 1, wood[2]); b.line(2, low + 2, w - 3, h - 3, wood[1]); plain(b, 1, top + 4, w - 2, low - top - 4, mat); b.rect(0, top + 2, w, 3, mat2[2]); for (let i = 0; i < w; i += 2) b.rect(i, top + (i % 4 ? 0 : 1), 2, 3, mat2[1]); for (let x = 4; x < w - 5; x += 7) port(x + 1, top + 9, 2); for (let y = low; y < h; y += 3) b.rect(mid - 3, y, 6, 1, wood[0]); b.line(mid - 3, low, mid - 3, h - 1, wood[1]); b.line(mid + 3, low, mid + 3, h - 1, wood[1]); },
    disks() { b.rect(mid - 2, 6, 5, h - 6, mat2[2]); b.rect(mid - 2, 6, 2, h - 6, mat2[1]); let q = half; for (let y = h - 14; y > 4; y -= 10) { ball(mid, y, q, 3, mat); for (let i = -q + 3; i < q - 1; i += 4) b.rect(mid + i, y, 2, 1, lit()); q = Math.max(4, q - int(1, 3)); } ball(mid, 5, 3, 3, mat); hole(mid, 2, 7); },
    horn() { const s = r() < 0.5 ? -1 : 1; for (let k = 0; k <= 40; k++) { const u = k / 40, x = mid + s * Math.round(Math.sin(u * 3.6) * half * 0.55 * u), y = Math.round(h - 8 - u * (h - 12)), q = Math.max(2, Math.round((1 - u) * half * 0.75) + 1); ball(x, y, q, Math.max(2, Math.round(q * 0.7)), k % 5 === 0 ? [mat[2], mat[2], mat[3]] : mat); } hole(mid, 3, 10); port(mid, h - 17, 2); },
    garden() { const top = Math.max(8, h - int(16, 22)); plain(b, 1, top, w - 2, h - top, mat); b.rect(0, top - 2, w, 3, mat[3]); for (let i = 3; i < w - 3; i += int(4, 7)) { const kind = int(0, 2); if (kind === 0) ball(i, top - 5, 3, 3, [green[1], green[0], green[0]]); else if (kind === 1) { b.line(i, top - 3, i, top - 10, wood[2]); ball(i, top - 11, 2, 2, [green[2], green[2], green[3]]); } else { b.line(i - 2, top - 3, i, top - 8, mat2[1]); b.line(i + 2, top - 3, i, top - 8, mat2[1]); } } for (let x = 4; x < w - 6; x += int(6, 10)) { const y = top + int(3, 5); if (r() < 0.5) port(x + 1, y + 2, 2); else { b.rect(x, y, 3, 6, mat[3]); b.rect(x + 1, y + 1, 1, 4, lit()); } } hole(int(6, Math.max(7, w - 7)), 3, 9); },
    mound() { const ry = Math.min(h - 6, Math.round(half * 0.75)); for (let j = 0; j <= ry; j++) { const k = Math.round(half * Math.sqrt(1 - (j / (ry + 1)) ** 2) + Math.sin(j * 1.7) * 1.2); for (let i = -k; i <= k; i++) b.set(mid + Math.max(-half, Math.min(half, i)), h - 1 - j, j > ry * 0.55 ? (i < -k * 0.3 ? green[1] : green[0]) : i < -k * 0.4 ? mat[1] : i > k * 0.4 ? mat[3] : mat[2]); } port(mid, h - 8, 5); b.rect(mid - 4, h - 3, 9, 3, L.dark); for (const s of [-1, 1]) port(mid + s * Math.round(half * 0.6), h - 7, 2); b.rect(mid + 5, h - ry - 6, 3, 7, mat2[2]); },
    ribs() { const base = h - 1; for (let k = 0; k < 4; k++) { const x = 3 + k * Math.floor((w - 7) / 3), top = 4 + Math.abs(k - 1.5) * 4; b.line(x, base, x, Math.round(top + 8), '#e8dcc0'); b.line(x, Math.round(top + 8), x + 3, Math.round(top), '#fff8e8'); b.line(x + 1, base, x + 1, Math.round(top + 8), '#b8a888'); } for (let y = Math.round(h * 0.4); y < base; y++) for (let x = 5; x < w - 5; x++) if (!b.get(x, y)) b.set(x, y, (x + y) % 7 === 0 ? mat[2] : mat[1]); b.line(2, Math.round(h * 0.4), w - 3, Math.round(h * 0.3), '#fff8e8'); hole(mid, 3, 10); port(int(8, mid - 2), h - 14, 2); },
    tilt() { const lean = (r() < 0.5 ? -1 : 1) * 0.28, bw = w - Math.round(h * 0.3), top = int(3, 8); for (let y = top; y < h; y++) { const x0 = Math.round((w - bw) / 2 + (h / 2 - y) * lean * 0.6); for (let i = 0; i < bw; i++) b.set(x0 + i, y, y < top + 3 ? mat2[1] : i < 2 ? mat[0] : i > bw - 4 ? mat[2] : mat[1]); } for (let y = top + 6; y < h - 11; y += 8) port(mid + Math.round((h / 2 - y) * lean * 0.6) + int(-3, 3), y, 2); hole(mid - Math.round(h * lean * 0.25), 3, 9); },
    bell() { for (let y = 4; y < h; y++) { const u = (y - 4) / (h - 5), k = Math.round(half * (0.3 + 0.32 * Math.min(1, u * 3) + 0.38 * u ** 4)); for (let i = -k; i <= k; i++) b.set(mid + i, y, y > h - 5 ? mat2[1] : i < -k * 0.45 ? mat[0] : i > k * 0.4 ? mat[2] : mat[1]); } ball(mid, 3, 3, 3, mat2); for (const s of [-1, 0, 1]) port(mid + s * Math.round(half * 0.35), Math.round(h * 0.45) + Math.abs(s) * 3, 1); hole(mid, 3, 9); },
  };
  (ODD[own.t] ?? SHAPES[own.t] ?? SHAPES.hut)();
  if (r() < 0.25) { const x = r() < 0.5 ? 0 : w - 4; b.rect(x, h - 3, 4, 3, wood[1]); b.rect(x, h - 3, 4, 1, wood[0]); b.set(x + 1, h - 4, green[int(2, 3)]); b.set(x + 2, h - 5, green[1]); }
  // windows wherever a stretch of bare wall is wide enough for one, with shutters or a flower box here and there
  if (!ODD[own.t]) {
    const bare = new Set(TINT[side].map(t => t[1])), clear = (x, y) => { for (let j = -1; j < 7; j++) for (let i = -1; i < 5; i++) if (!bare.has(b.get(x + i, y + j))) return false; return true; }, shutter = any(ROOF[side])[2];
    for (let y = 2; y < h - 8; y++) for (let x = 2; x < w - 5; x++) {
      if (!clear(x, y) || r() < 0.25) continue;
      b.rect(x, y, 4, 5, L.dark); b.rect(x + 1, y + 1, 2, 3, r() < 0.4 ? L.glow : L.glass[1]); b.set(x + 1, y + 1, L.glass[0]); b.rect(x, y + 5, 4, 1, L.trim[1]);
      const extra = r();
      if (extra < 0.2) { b.rect(x - 1, y, 1, 5, shutter); b.rect(x + 4, y, 1, 5, shutter); } else if (extra < 0.32) { b.rect(x, y + 5, 4, 1, wood[1]); for (let i = 0; i < 4; i++) b.set(x + i, y + 4, green[i % 2 ? 2 : 1]); }
    }
  }
  // the plainer builds sway and grow odd parts; the odd ones are left as they are
      if (ODD[own.t]) return;
  const amp = 1 + r() * 2, per = 4 + r() * 9, ph = r() * 6.3;
  for (let y = 0; y < h - 9; y++) {
    const dx = Math.round(Math.sin(y / per + ph) * amp * Math.min(1, (h - 9 - y) / 8));
    if (!dx) continue;
    const row = []; for (let x = 0; x < w; x++) row.push(b.get(x, y));
    for (let x = 0; x < w; x++) b.set(x, y, row[x - dx] || null);
  }
  const skin = any(ROOF[side]), orb = up ? ['#fff', L.glow] : [L.glow, '#ff6040'];
  const bulb = (cx, cy, q) => { for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) if (i * i + j * j <= q * q + 1) b.set(cx + i, cy + j, i + j < -q * 0.6 ? skin[0] : i + j > q * 0.6 ? skin[2] : skin[1]); };
  for (let k = r() < 0.25 ? 1 : 0; k > 0; k--) {
    if (r() < 0.75) { // something sprouting from the roof
      const x = int(2, w - 3); let y = 0; while (y < h && !b.get(x, y)) y++;
      if (y >= h || y < 3) continue;
      const tall = int(2, Math.min(9, y - 1)), lean = r() < 0.5 ? -1 : 1, kind = int(0, 2);
      let tx = x; for (let j = 1; j <= tall; j++) { if (j % 3 === 0) tx += lean; b.set(tx, y - j, skin[2]); if (kind === 1) b.set(tx + 1, y - j, skin[1]); }
      if (kind === 0) { bulb(tx, y - tall, 2); b.set(tx, y - tall, orb[0]); } else if (kind === 2) { b.set(tx - 1, y - tall - 1, orb[1]); b.set(tx + 1, y - tall - 1, orb[1]); b.set(tx, y - tall, orb[0]); }
    } else { // a growth on one side
      const s = r() < 0.5 ? -1 : 1, y = int(4, h - 9), q = int(1, 2); let x = s < 0 ? 0 : w - 1; while (x >= 0 && x < w && !b.get(x, y)) x -= s;
      if (x < 0 || x >= w) continue;
      bulb(Math.max(q, Math.min(w - 1 - q, x)), y, q); 
    }
  }
}
const MAKE = {
  skyisle: [50, 84, (b, L, side, n) => { // a lump of ground that left, with its house still on it
    const rock = side === 'up' ? ['#f0e4d0', '#c8b498', '#94806c', '#5c4a40'] : ['#8c6468', '#5c3c44', '#40282e', '#1c0c12'];
    for (let y = 36; y < 62; y++) { const q = Math.round(24 * (1 - ((y - 36) / 27) ** 0.8) + Math.sin(y * 1.3 + n) * 2); for (let i = -q; i <= q; i++) b.set(25 + i, y, y < 39 ? (side === 'up' ? '#8ccc70' : '#e05020') : i < -q * 0.4 ? rock[0] : i > q * 0.4 ? rock[2] : rock[1]); }
    for (const [x, y] of [[9, 62], [34, 66], [22, 70]]) { b.rect(x, y, 4, 3, rock[1]); b.rect(x, y, 4, 1, rock[0]); }
    plain(b, 13, 20, 22, 17, TINT[side][(n + 1) % 5]); b.dome(24, 21, 13 - (n % 2) * 3, ROOF[side][n % ROOF[side].length], 1.1 + (n % 3) * 0.35);
    b.rect(24, 0, 1, 8, L.trim[1]); hang(b, L, 25, 1, 7, 5); pane(b, L, 16, 25, 5); pane(b, L, 30, 25, 5); gate(b, L, side, 21, 37, 6, 9);
    b.line(8, 40, 3, 58, L.trim[2]); b.rect(1, 58, 5, 5, L.glow);
  }],
  barge: [42, 36, (b, L, side, n) => { // a round boat with somebody's home in it
    const hull = side === 'up' ? ['#e8b468', '#c08440', '#8c5c2c', '#54361a'] : ['#786478', '#4c3c50', '#34283a', '#140c18'];
    for (let y = 24; y < 34; y++) { const q = Math.round(20 - (y - 24) ** 2 * 0.09); for (let i = -q; i <= q; i++) b.set(21 + i, y, y < 26 ? hull[0] : y % 3 === 0 ? hull[2] : hull[1]); }
    plain(b, 10, 13, 20, 11, TINT[side][n % 5]); b.dome(20, 14, 12, ROOF[side][(n + 2) % ROOF[side].length], 0.95); pane(b, L, 13, 17, 4); gate(b, L, side, 20, 24, 6, 8);
    b.rect(35, 3, 1, 21, L.trim[2]); for (let j = 0; j < 12; j++) b.rect(36, 4 + j, Math.max(1, 6 - Math.abs(j - 6)), 1, j % 4 < 2 ? L.cloth[1] : L.cloth[0]);
    for (const x of [2, 8, 32, 38]) b.rect(x, 34, 4, 1, side === 'up' ? '#ffffff' : '#ffd050');
  }],  // ---- the great odd ones ----
  hive: [84, 72, (b, L, side) => { // a comb of bulging cells, a door in every one at the bottom
    const t = side === 'up' ? ['#fff2a8', '#f6cc50', '#d09830', '#7c5420'] : ['#c08cd0', '#84509c', '#543064', '#341e40'];
    for (const [x, y, r] of [[42, 30, 22], [22, 42, 17], [62, 42, 17], [13, 62, 12], [33, 60, 15], [56, 62, 14], [73, 63, 11], [42, 14, 11]]) {
      for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r && y + j < 72) b.set(x + i, y + j, i + j < -r * 0.6 ? t[0] : i + j > r * 0.6 ? t[2] : t[1]);
      for (let a = 0; a < 6.3; a += 0.08) b.set(Math.round(x + Math.cos(a) * r), Math.min(71, Math.round(y + Math.sin(a) * r)), t[3]);
      const q = Math.round(r * 0.45); for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) if (Math.abs(i) + Math.abs(j) * 1.4 <= q * 1.4) b.set(x + i, y + j, j < -q * 0.3 ? L.glass[1] : L.glow);
    }
    for (const x of [13, 33, 56, 73]) gate(b, L, side, x - 3, 72, 6, 10);
  }],
  conch: [96, 74, (b, L, side) => { // one enormous shell, lived in
    const t = side === 'up' ? ['#ffe4ea', '#f8b0c4', '#d47c9c', '#80405c'] : ['#fff8e0', '#e4d4ac', '#b89c70', '#5c4430'];
    for (let y = 0; y < 74; y++) for (let x = 0; x < 96; x++) { const dx = x - 44, dy = (y - 42) * 1.25, d = Math.hypot(dx, dy); if (d > 40) continue; const turn = (d / 9 + Math.atan2(dy, dx) / 6.283 + 8) % 1; b.set(x, y, turn < 0.14 ? t[3] : turn < 0.3 ? t[0] : dx + dy > 18 ? t[2] : t[1]); }
    for (let k = 0; k < 22; k++) { const q = Math.round(14 - k * 0.6); b.rect(70 + k, 70 - q - (k >> 2), 2, q, k % 5 ? t[1] : t[2]); }
    plain(b, 14, 58, 60, 16, L.wall); b.rect(13, 57, 62, 2, t[3]); for (const x of [20, 32, 56, 66]) pane(b, L, x, 61, 6); gate(b, L, side, 40, 74, 11, 15);
    for (const [x, y] of [[30, 28], [52, 20], [62, 38]]) { b.rect(x, y, 5, 6, t[3]); b.rect(x + 1, y + 1, 3, 4, L.glow); }
  }],
  mawhall: [86, 78, (b, L, side) => { // a bud as big as a hill, its petals shut over the halls inside
    const t = side === 'up' ? ['#ffe4ea', '#f8b0c4', '#d47c9c', '#80405c'] : ['#c08cd0', '#84509c', '#543064', '#341e40'];
    const petal = (tip, lean, wide, shade) => { for (let y = tip; y < 66; y++) { const u = (y - tip) / (66 - tip), q = Math.round(wide * Math.sin(Math.min(1, u * 1.15) * 2.2)), x = 43 + Math.round(lean * (1 - (1 - u) ** 2 * 0.4) - lean * (1 - u) * 0.3); for (let i = -q; i <= q; i++) b.set(x + i, y, i <= -q + 1 ? t[0] : i >= q - 1 ? t[3] : shade); } };
    petal(20, -26, 14, t[2]); petal(20, 26, 14, t[2]); petal(9, -14, 17, t[1]); petal(9, 14, 17, t[1]); petal(2, 0, 19, t[1]);
    for (const y of [26, 38]) for (const x of [30, 41, 52]) { b.rect(x, y + (x === 41 ? -6 : 0), 5, 8, t[3]); b.rect(x + 1, y + 1 + (x === 41 ? -6 : 0), 3, 6, L.glow); }
    plain(b, 8, 64, 70, 14, L.wall); b.rect(6, 62, 74, 3, t[3]); for (const x of [15, 25, 58, 68]) pane(b, L, x, 67, 6); gate(b, L, side, 37, 78, 12, 15);
  }],
  hole: [20, 16, (b, L, side) => { // a stair going down under the street
    b.rect(0, 4, 20, 12, L.wall[3]); b.rect(1, 5, 18, 10, L.dark);
    for (let i = 0; i < 4; i++) b.rect(3 + i, 13 - i * 2, 14 - i * 2, 2, i % 2 ? L.wall[2] : L.wall[1]);
    for (const x of [0, 18]) { b.rect(x, 0, 2, 16, L.wall[1]); b.rect(x, 0, 1, 16, L.wall[0]); b.rect(x, 0, 2, 2, L.glow); }
  }],
  ringtower: [60, 88, (b, L, side) => { // a stalk with a ring about it that touches nothing
    const t = side === 'up' ? ['#d4f0ff', '#90c8f4', '#5e98d8', '#30508c'] : ['#e8a060', '#b06838', '#784020', '#38180c'];
    for (let y = 16; y < 88; y++) { const q = Math.round(5 + ((y - 16) / 72) ** 3 * 12); for (let i = -q; i <= q; i++) b.set(30 + i, y, i < -q * 0.5 ? L.wall[0] : i > q * 0.4 ? L.wall[2] : L.wall[1]); }
    b.dome(30, 20, 13, t, 1.1); b.rect(29, 0, 3, 8, L.trim[1]);
    for (let a = 0; a < 6.3; a += 0.015) { const x = Math.round(30 + Math.cos(a) * 28), y = Math.round(38 + Math.sin(a) * 8); b.rect(x, y, 2, 4, Math.sin(a) > 0 ? t[1] : t[2]); b.set(x, y, t[0]); if (Math.sin(a) > 0 && x % 6 === 0) b.rect(x, y + 1, 2, 2, L.glow); }
    for (let y = 48; y < 70; y += 9) pane(b, L, 29, y, 5); gate(b, L, side, 25, 88, 10, 13);
  }],  post: [10, 18, (b, L, side) => { plain(b, 0, 3, 10, 15, L.wall); teeth(b, side, 0, 1, 10, side === 'up' ? L.wall : L.trim); b.rect(0, 5, 10, 1, L.trim[1]); b.rect(0, 16, 10, 2, L.wall[2]); }], // the city wall, a stretch at a time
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
  clutter: [14, 14, (b, L, side, n) => { // what people leave in the street
    const up = side === 'up', wood = up ? ['#d8a86c', '#b07c48', '#7c5230', '#4c3018'] : ['#8c5040', '#66342c', '#44201e', '#281012'], leaf = up ? ['#8ccc70', '#5c9c54', '#ff9cc4'] : ['#9c5c40', '#5c3428', '#ffb030'];
    const barrel = x => { b.rect(x, 7, 5, 7, wood[1]); b.rect(x, 7, 1, 7, wood[0]); b.rect(x + 4, 7, 1, 7, wood[2]); b.rect(x, 8, 5, 1, L.trim[2]); b.rect(x, 12, 5, 1, L.trim[2]); b.rect(x + 1, 6, 3, 1, wood[0]); };
    const crate = (x, y, q) => { b.rect(x, y, q, q, wood[1]); b.rect(x, y, q, 1, wood[0]); b.rect(x, y + q - 1, q, 1, wood[2]); b.line(x, y, x + q - 1, y + q - 1, wood[2]); };
    [() => { barrel(1); barrel(7); },
      () => { crate(1, 8, 6); crate(7, 9, 5); crate(3, 3, 5); },
      () => { b.rect(1, 9, 12, 2, wood[0]); b.rect(1, 6, 12, 2, wood[1]); b.rect(2, 11, 1, 3, wood[2]); b.rect(11, 11, 1, 3, wood[2]); },
      () => { b.rect(2, 10, 10, 4, L.wall[2]); b.rect(2, 10, 10, 1, L.wall[0]); b.dome(7, 10, 5, [leaf[0], leaf[0], leaf[1], leaf[1]], 1); for (const [x, y] of [[5, 7], [9, 8], [7, 5]]) b.set(x, y, leaf[2]); },
      () => { b.rect(3, 9, 8, 5, L.wall[1]); b.rect(3, 9, 8, 1, L.wall[0]); b.rect(4, 3, 1, 6, wood[2]); b.rect(9, 3, 1, 6, wood[2]); b.taper(6, 0, [1, 3, 5], ROOFS[side][0]); b.rect(5, 9, 4, 1, L.glass[1]); },
      () => { b.rect(1, 7, 11, 4, wood[1]); b.rect(1, 7, 11, 1, wood[0]); for (const x of [3, 6, 9]) b.dome(x, 7, 1, ROOFS[side][3], 2); for (const x of [3, 9]) { b.rect(x - 1, 11, 3, 3, wood[3]); b.set(x, 12, wood[0]); } b.line(11, 8, 13, 5, wood[2]); },
      () => { for (const [x, y] of [[4, 10], [9, 10], [7, 7]]) { b.dome(x, y + 4, 3, [L.wall[0], L.wall[1], L.wall[2], L.wall[3]], 1.3); b.set(x, y, wood[2]); } },
      () => { b.rect(6, 5, 2, 9, wood[2]); b.rect(1, 2, 12, 6, wood[1]); b.rect(1, 2, 12, 1, wood[0]); b.rect(3, 4, 8, 1, L.trim[0]); b.rect(4, 6, 5, 1, L.trim[0]); },
    ][n % 8]();
  }],
  bunting: [34, 24, (b, L, side, n) => { // flags and lanterns strung across the avenue
    const pole = side === 'up' ? L.trim : ['#a88e66', '#6c563e', '#44201e', '#281012'];
    for (const x of [0, 32]) { b.rect(x, 2, 2, 22, pole[2]); b.rect(x, 2, 1, 22, pole[1]); b.rect(x, 0, 2, 2, L.glass[1]); }
    for (let x = 2; x < 32; x++) {
      const y = 3 + Math.round(Math.sin((x - 2) / 29 * Math.PI) * 4); b.set(x, y, pole[3]);
      if (n % 2) { if (x % 6 === 4) { b.rect(x - 1, y + 1, 3, 3, L.glow); b.set(x, y + 4, pole[2]); b.set(x - 1, y + 1, L.glass[0]); } }
      else if (x % 4 === 3) { const c = ROOFS[side][(x + n >> 2) % 4][1]; b.rect(x - 1, y + 1, 3, 2, c); b.set(x, y + 3, c); }
    }
  }],
  washing: [18, 12, (b, L, side, n) => { // a line of washing
    for (let x = 0; x < 18; x++) b.set(x, 1 + Math.round(Math.sin(x / 17 * Math.PI) * 2), L.dark);
    for (let i = 0; i < 3; i++) { const x = 2 + i * 5, y = 2 + Math.round(Math.sin((x + 1) / 17 * Math.PI) * 2), t = ROOFS[side][(i + n) % 4]; b.rect(x, y, 4, 4 + (i + n) % 3, t[1]); b.rect(x, y, 4, 1, t[0]); b.rect(x + 3, y + 1, 1, 3, t[2]); }
  }],
  landmark: [40, 76, (b, L, side, n) => {
    const up = side === 'up', roof = ROOFS[side][n % 4], roof2 = ROOFS[side][(n + 1) % 4], wall = TINT[side][n % 3];
    const course = y => { b.rect(3, y, 34, 2, L.trim[1]); b.rect(3, y + 2, 34, 1, L.trim[3]); };
    const lancet = (x, y, w, h) => { b.rect(x, y, w, h, L.dark); b.rect(x + 1, y - 1, w - 2, 1, L.dark); b.rect(x + 1, y, w - 2, h - 1, L.glass[1]); b.rect(x + 1, y, 1, h - 2, L.glass[0]); };
    const spire = (cx, y, q, tall, t) => { b.taper(cx, y - tall, steps(tall, j => (j / (tall - 1)) ** 1.3 * q), t, 4); b.rect(cx, y - tall - 4, 1, 4, L.trim[1]); b.rect(cx - 1, y - tall - 3, 3, 1, L.trim[1]); };
    if (n % 3 === 0) { // the clock tower
      plain(b, 11, 22, 18, 54, wall); plain(b, 5, 54, 30, 22, wall); spire(19.5, 22, 11, 16, roof); course(52);
      b.rect(9, 20, 22, 3, L.trim[1]);
      for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) { const d = i * i + j * j; if (d <= 56) b.set(20 + i, 31 + j, d > 40 ? L.trim[2] : '#fffdf0'); }
      for (const [x, y] of [[20, 26], [25, 31], [20, 36], [15, 31]]) b.rect(x, y, 1, 1, L.dark); b.line(20, 31, 20, 27, L.dark); b.line(20, 31, 23, 33, L.dark);
      for (const x of [15, 22]) { lancet(x, 42, 4, 8); lancet(x - 7, 60, 4, 8); lancet(x + 7, 60, 4, 8); }
    } else if (n % 3 === 1) { // the domed house
      plain(b, 3, 46, 34, 30, wall); plain(b, 10, 32, 20, 15, wall); b.dome(20, 33, 12, roof, 1.25); b.rect(19, 12, 3, 7, L.trim[1]); b.rect(20, 6, 1, 6, L.trim[2]);
      for (const x of [3, 32]) { plain(b, x, 30, 5, 17, wall); b.dome(x + 2, 31, 3, roof2, 2); b.rect(x + 2, 20, 1, 5, L.trim[1]); }
      course(44); for (let x = 6; x < 34; x += 6) lancet(x, 51, 4, 11); for (let x = 12; x < 28; x += 5) lancet(x, 36, 3, 7);
    } else { // the belfry, two towers and a bridge between
      for (const x of [3, 25]) { plain(b, x, 24, 12, 52, wall); spire(x + 5.5, 24, 8, 18, roof); lancet(x + 3, 30, 6, 10); lancet(x + 4, 48, 4, 8); lancet(x + 4, 62, 4, 8); b.rect(x + 5, 35, 2, 4, L.trim[1]); }
      plain(b, 15, 44, 10, 32, TINT[side][(n + 2) % 5]); spire(19.5, 44, 6, 8, roof2); lancet(17, 50, 6, 9); course(72);
    }
    gate(b, L, side, 16, 76, 8, 11);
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
const LOOKS = { skyisle: 4, barge: 4, tower: 2, barracks: 2, landmark: 3, washing: 4, mawhall: 4, conch: 4, hive: 4, ringtower: 4, stall: 8, clutter: 8, bunting: 4, spire: 4, statue: 2, tree: 3, store: 4 }, pics = new Map();
// ---- the finish: each drawing is redone four times finer so that it can be given real surfaces ----
const FINE = 3; // world pixels to one pixel of a finished building
const grain = (x, y, s) => { let n = Math.imul(x + 7919, 374761393) ^ Math.imul(y + 104729, 668265263) ^ Math.imul(s + 31, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const lum = c => (c & 255) * 0.3 + ((c >> 8) & 255) * 0.6 + ((c >> 16) & 255) * 0.1;
/** How light each spot of a surface is, 1 being as it was painted. */
const SURFACE = {
  stone(x, y, s) { // blocks of different widths in mortar, each its own tone, lit along the top and left
    const row = y / 8 | 0, shift = (row & 1) * 7 + (grain(row, 0, s) * 5 | 0), id = (x + shift) / 14 | 0, u = (x + shift) % 14, v = y % 8, tone = 0.9 + grain(id, row, s) * 0.18;
    if (v === 7 || u === 13) return 0.7;
    if (v === 0 || u === 0) return tone * 1.14;
    if (v === 6 || u === 12) return tone * 0.87;
    return grain(x, y, s) > 0.93 ? tone * 0.9 : tone;
  },
  tiles(x, y, s) { // rows of round-ended roof tiles, each row throwing a shadow on the one below
    const row = y / 7 | 0, shift = (row & 1) * 5, id = (x + shift) / 10 | 0, u = (x + shift) % 10, v = y % 7, end = u === 0 || u === 9 ? 3 : u === 1 || u === 8 ? 5 : 6, tone = 0.92 + grain(id, row, s) * 0.16;
    if (v > end) return 0.62;
    if (v === end) return tone * 0.78;
    if (v === 0) return tone * 0.82;
    return u < 4 && v < 4 ? tone * 1.13 : u > 6 ? tone * 0.9 : tone;
  },
  wood(x, y, s) { // upright boards with a wavy grain, knots and nails
    const id = x / 9 | 0, u = x % 9, len = 30 + (grain(id, 3, s) * 30 | 0), at = (y + (grain(id, 5, s) * len | 0)) % len, tone = 0.9 + grain(id, 1, s) * 0.2;
    if (u === 0 || at === 0) return 0.64;
    if (at === 3 && (u === 2 || u === 6)) return 1.35;
    if (u === 1) return tone * 1.14;
    return u === 3 + Math.round(Math.sin(y / 5 + id * 2)) || u === 6 + Math.round(Math.sin(y / 7 + id)) ? tone * 0.85 : tone;
  },
};
/** Stonework, roof tiles or timber, going by each colour of a building and how high up it is. */
function finish(small, seed) {
  const w = small.width, h = small.height, src = new Uint32Array(small.getContext('2d').getImageData(0, 0, w, h).data.buffer), many = new Map();
  for (let i = 0; i < src.length; i++) { const c = src[i]; if (!(c >>> 24)) continue; const m = many.get(c) ?? many.set(c, { n: 0, y: 0 }).get(c); m.n++; m.y += i / w | 0; }
  const kind = new Map();
  for (const [c, m] of many) {
    const r = c & 255, g = (c >> 8) & 255, b = (c >> 16) & 255;
    if (m.n <= 14 || lum(c) <= 45 || c >>> 24 !== 255) continue;
    kind.set(c, r > g * 1.12 && g > b * 1.2 && r < 215 ? SURFACE.wood : m.y / m.n < h * 0.55 ? SURFACE.tiles : SURFACE.stone);
  }
  let sum = 0, all = 0; for (const [c, m] of many) { sum += lum(c) * m.n; all += m.n; }
  const gain = sum / (all || 1) < 105 ? 1.14 : 1; // the fire city's stone catches its own light
  const K = 4, W = w * K, H = h * K, out = document.createElement('canvas');
  out.width = W; out.height = H;
  const img = out.getContext('2d').createImageData(W, H), px = new Uint32Array(img.data.buffer), at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : src[y * w + x]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const sx = x / K | 0, sy = y / K | 0, c = src[sy * w + sx];
    if (!(c >>> 24)) continue;
    const surface = kind.get(c);
    let k = 1;
    if (surface) {
      k = surface(x, y, seed) * (1.1 - 0.16 * y / H - 0.08 * x / W); // lit from the top left
      const up = at(sx, sy - 1), up2 = at(sx, sy - 2);
      if (up >>> 24 && up !== c && lum(up) < lum(c)) k *= 0.7; // the shade under an eave, a sill or a ledge
      else if (up2 >>> 24 && up2 !== c && lum(up2) < lum(c)) k *= 0.85;
      if (at(sx + 1, sy) !== c && x % K === K - 1) k *= 0.85;
    } else if (y % K === 0 && x % K === 0 && lum(c) > 120) k = 1.18; // a glint on glass and metal
    k *= gain;
    const r = Math.min(255, (c & 255) * k), g = Math.min(255, ((c >> 8) & 255) * k), b = Math.min(255, ((c >> 16) & 255) * k);
    px[y * W + x] = ((c & 0xff000000) | (b << 16) | (g << 8) | r) >>> 0;
  }
  out.getContext('2d').putImageData(img, 0, 0);
  return out;
}
/** A building's picture, painted the first time it is wanted. Every house has one of its own. */
export function pic(kind, side, n = 0, own = null) {
  const k = own ? `${side}${own.id}` : `${kind} ${side} ${n % (LOOKS[kind] ?? 1)}`;
  if (!pics.has(k)) {
    if (pics.size > 320) pics.delete(pics.keys().next().value);
    const [w, h, paint] = own ? [own.w, own.h, paintHouse] : MAKE[kind];
    const made = finish(sheet(w, h, own && side === 'down' ? '#160a12' : LOOK[side].ink, b => paint(b, LOOK[side], side, own ? n : n % (LOOKS[kind] ?? 1), own)), own ? own.n : n * 31 + kind.length), turn = ['mawhall', 'conch', 'hive', 'ringtower'].includes(kind) ? (n % 4) * (side === 'up' ? 85 : -8) : 0;
    pics.set(k, turn ? dyed(made, turn) : made);
  }
  return pics.get(k);
}
/** The same great hall in another colouring, so no two near each other match. */
function dyed(im, turn) {
  const out = Object.assign(document.createElement('canvas'), { width: im.width, height: im.height }), c = out.getContext('2d');
  c.filter = `hue-rotate(${turn}deg)`; c.drawImage(im, 0, 0);
  return out;
}
const SMALL = { stall: 0.72, clutter: 0.8, lamp: 0.85 }; // street things are drawn smaller than the houses
const stand = (g, image, x, y, wide = image.width * FINE, tall = image.height * FINE, flip = false) => {
  const ctx = g.ctx;
  ctx.imageSmoothingEnabled = false;
  if (flip) { ctx.save(); ctx.translate(Math.round(x), 0); ctx.scale(-1, 1); ctx.drawImage(image, -Math.round(wide / 2), Math.round(y - tall), Math.round(wide), Math.round(tall)); ctx.restore(); } else ctx.drawImage(image, Math.round(x - wide / 2), Math.round(y - tall), Math.round(wide), Math.round(tall));
};

// ---- the ground ----
const paint = list => list.map(c => rgb(...c));
const FLOOR = {
  up: { pave: paint([[216, 204, 180], [205, 192, 167], [184, 170, 146]]), road: paint([[174, 157, 140], [166, 149, 133], [142, 126, 112]]), kerb: paint([[248, 242, 224], [232, 222, 196], [186, 170, 138]]), plaza: paint([[206, 228, 248], [190, 216, 242], [160, 190, 224]]), star: paint([[255, 238, 170], [250, 224, 136], [226, 190, 96]]),
    yard: paint([[232, 212, 160], [222, 200, 146], [206, 182, 126]]), garden: paint([[178, 220, 146], [164, 208, 134], [142, 188, 116]]), bank: paint([[236, 220, 170], [226, 208, 156], [206, 186, 134]]), pond: paint([[140, 206, 246], [122, 190, 238], [196, 234, 255]]), court: paint([[250, 246, 236], [232, 226, 212], [206, 196, 176]]), carpet: paint([[92, 148, 230], [80, 134, 218], [246, 214, 110]]), bridge: paint([[250, 240, 214], [236, 222, 188], [214, 192, 146]]), lane: paint([[224, 212, 188], [212, 198, 172], [192, 176, 148]]) },
  down: { pave: paint([[62, 48, 58], [54, 40, 50], [40, 28, 38]]), road: paint([[122, 98, 94], [110, 88, 86], [80, 62, 64]]), kerb: paint([[150, 82, 56], [128, 66, 46], [86, 40, 30]]), plaza: paint([[92, 34, 34], [80, 28, 30], [56, 18, 22]]), star: paint([[196, 62, 32], [172, 48, 28], [110, 28, 22]]),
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
    const wet = (du, dy) => ground(c.side, c.u + du, c.v + dy * CITIES[c.side].dir) === 'pond'; // dy: up or down the screen
    if (k === 'pond') {
      if (!wet(0, -22)) return (i + (j >> 1) % 2 * 3) % 6 === 0 || j % 3 === 0 ? FLOOR[c.side].road[2] : FLOOR[c.side].road[hash(i >> 1, j >> 1, 668) > 0.5 ? 0 : 1]; // the quay wall on the far bank
      if (!wet(0, -32)) return F[0];
      const ripple = (j + Math.round(Math.sin(i / 3 + j / 11) * 1.6)) % 7 === 0 && hash(i >> 2, j, 669) > 0.55;
      return F[ripple ? 2 : noise(x / 70, y / 40, 663) > 0.5 ? 1 : 0];
    }    if (k === 'carpet') return Math.abs(c.u) > 58 ? F[2] : F[(j >> 2) % 2 ? 1 : 0];
    if (k === 'bridge') { // stone setts, with a parapet and its posts along each side over the water
      const R = FLOOR[c.side].road, K = FLOOR[c.side].kerb;
      if (wet(14, 0) || wet(-14, 0) || wet(0, 14) || wet(0, -14)) return K[2]; // the parapet's face
      if (wet(28, 0) || wet(-28, 0) || wet(0, 28) || wet(0, -28)) return (i + j * 2) % 6 === 0 ? K[2] : K[0]; // and its coping stones
      const row = j >> 1, col = i + (row & 1) * 2;
      return j % 2 === 0 || col % 4 === 0 ? R[hash(i, j, 667) > 0.45 ? 2 : 1] : R[hash(col >> 2, row, 664) > 0.7 ? 1 : 0];
    }    if (k === 'star') return F[(Math.floor(c.u / 50) + Math.floor(c.v / 50)) % 2 ? 1 : 0];
    if (k === 'pave') { // what has pushed up between the slabs: little gardens in the light, fire in the dark
      const n = noise(x / 170, y / 130, 672);
      if (c.side === 'up' && n > 0.7) { const G = FLOOR.up.garden, h = hash(i, j, 673); return h > 0.965 ? [[255, 150, 196], [255, 240, 130], [255, 255, 255]].map(q => rgb(...q))[(i + j) % 3] : G[n > 0.76 ? (h > 0.7 ? 2 : 1) : 0]; }
      if (c.side === 'down' && n > 0.66 && Math.abs(noise(x / 28, y / 22, 674) - 0.5) < 0.035) return FLOOR.down.pond[n > 0.74 ? 2 : 1];
    }
    // cobbles in the roads and paths, laid slabs everywhere else
    const tall = k === 'road' || k === 'lane' || k === 'kerb' ? 2 : 4, row = Math.floor(j / tall), col = i + (row & 1) * tall;
    if (j % tall === 0 || col % (tall * 2) === 0) return F[hash(i, j, 667) > 0.45 ? 2 : 1];
    const slab = hash(Math.floor(col / (tall * 2)), row, 664);
    return F[slab > 0.95 ? 2 : slab > 0.65 ? 1 : 0];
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
  for (const q of town(side).walks) for (let j = 0; j < (q.n % 3 ? 1 : 2); j++) { // to and fro along their own bit of street, some in company
    const i = q.n + j * 4001, s = (clock * (0.6 + (i % 4) * 0.16) + i * 733 + j * q.long * 0.9) % (q.long * 2), k = (s < q.long ? s : q.long * 2 - s) / q.long, x = q.x0 + (q.x1 - q.x0) * k, y = q.y0 + (q.y1 - q.y0) * k;
    if (x < cx - 60 || x > cx + W + 60 || y < cy - 60 || y > cy + H + 90) continue;
    out.push({ id: `citizen ${side}${i}`, y, draw: () => { shadow(g, x - cx, y - cy, 18); const own = citizen(side, i, Math.floor(clock / 5) + i), im = own ?? troop(side, i % 3 ? 'bow' : 'foot'), k = own ? 1 : i % 4 ? 2 : 3; stand(g, im, x - cx, y - cy + (own ? 0 : Math.round(Math.sin(clock * 0.14 + i)) * 3), im.width * k, im.height * k, i % 2 > 0); } });
  }
}
/** Everything of the war that stands on the ground near the view. */
export function standingWar(g, ws, cx, cy, clock, viewer) {
  const w = War.war(ws), out = [], near = (x, y, a, b) => x + a > cx && x - a < cx + W && y > cy - 20 && y - b < cy + H;
  const add = (id, y, draw) => out.push({ id, y, draw });
  for (const side of SIDES) {
    const c = CITIES[side], mid = c.gate + c.dir * DEEP * SIZE / 2;
    if (Math.abs(cx + W / 2 - c.x) > HALF * SIZE + W + 2900 || Math.abs(cy + H / 2 - mid) > DEEP * SIZE / 2 + H + 2900) continue;
    for (const b of standingIn(side, cx - 420 * SIZE, cy - 270 * SIZE, cx + W + 420 * SIZE, cy + H + 820 * SIZE)) {
      if (!near(b.x, b.y, 420 * SIZE, 820 * SIZE)) continue;
      const x = b.x - cx, y = b.y - cy, wide = b.x1 - b.x0;
      if (b.kind === 'skyisle') { add(`war ${side}${b.id}`, b.y + 220 * SIZE, () => { const bob = Math.round(Math.sin(b.id + performance.now() / 700) * 2) * B; put(g, x - 90 * SIZE, y - 12, 180 * SIZE * BULK, 24, 'rgba(20,8,20,0.24)'); g.ctx.globalAlpha = viewer && Math.abs(viewer.x - b.x) < 150 * SIZE && viewer.y < b.y + 20 && viewer.y > b.y - 520 * SIZE ? 0.4 : 1; stand(g, pic(b.kind, side, b.n), x, y - 36 * SIZE + bob); g.ctx.globalAlpha = 1; }); continue; }
      if (b.kind === 'post' || b.kind === 'ipost') { add(`war ${side}${b.id}`, b.y, () => stand(g, pic(b.kind, side), x, y + B)); continue; }
      add(`war ${side}${b.id}`, b.y, () => {
        const im = pic(b.kind, side, b.n, b.kind === 'house' ? b : null);
        put(g, x - wide / 2 + 6, y - 9, wide + 9, 18, 'rgba(20,8,20,0.22)'); put(g, x - wide / 2 + 18, y + 9, wide - 21, 6, 'rgba(20,8,20,0.16)');
        const hides = viewer && viewer.y < b.y0 + 10 && viewer.y > b.y - im.height * FINE + 20 && Math.abs(viewer.x - b.x) < im.width * FINE / 2; // you are behind it: see through
        if (hides) g.ctx.globalAlpha = 0.55;
        const q = SMALL[b.kind] ?? 1;
        stand(g, im, x, y + B * SIZE, im.width * FINE * q, im.height * FINE * q);
        g.ctx.globalAlpha = 1;
        if (b.kind === 'house' && b.n % 5 === 0 && !hides) for (let i = 0; i < 5; i++) { const q = (clock * 0.5 + i * 24 + b.id * 17) % 120; put(g, x + wide * 0.22 + Math.sin(q * 0.06 + b.id) * 9, y + 18 - im.height * FINE * 0.82 - q * 1.1, 9 + q / 15, 9 + q / 15, side === 'up' ? `rgba(255,255,255,${0.6 - q / 210})` : `rgba(40,26,36,${0.7 - q / 180})`); } // somebody's chimney
      if (b.kind === 'forge') for (let i = 0; i < 9; i++) { const q = (clock * 0.9 + i * 31) % 150, k = i % 3; put(g, x + [-138, 6, 126][k] * SIZE * BULK + Math.sin(q * 0.05 + i) * 9, y - [264, 282, 252][k] * SIZE - q, 12 + q / 12, 12 + q / 12, side === 'up' ? `rgba(255,255,255,${0.7 - q / 220})` : `rgba(60,44,52,${0.8 - q / 200})`); }
        if (b.kind === 'lamp') { g.color(...(side === 'up' ? [255, 246, 190, 40] : [255, 120, 40, 50 + Math.sin(clock * 0.2 + b.id) * 18])); g.fill(x - 27 * SIZE, y - 102 * SIZE, 54 * SIZE, 54 * SIZE); }
      });
    }
    // doves wheel over the light; embers climb out of the fire
    if (cityAt(cx + W / 2, cy + H / 2)?.side === side) add(`air ${side}`, 1e9, () => {
      for (let i = 0; i < (side === 'up' ? 9 : 46); i++) {
        const seed = i * 977 + (side === 'up' ? 3 : 7), px = (((seed * 53 - cx * 0.9 + clock * (side === 'up' ? 1.6 + (i % 3) * 0.5 : 0.3)) % (W + 120)) + W + 120) % (W + 120) - 60;
        const py = ((((seed * 31 - cy * 0.9 - (side === 'up' ? Math.sin(clock * 0.02 + i) * 40 : clock * (0.7 + (i % 4) * 0.3))) % (H + 120)) + H + 120) % (H + 120)) - 60;
        if (side === 'up') { // a dove: a body, a head, and two wings that beat
          const up = Math.floor(clock / 8 + i) % 2, wing = up ? [-3, -2, -1] : [1, 1, 0], bits = [[-1, 0], [0, 0], [1, 0], [2, -0.5], ...wing.flatMap((q, j) => [[-4 + j, q], [4 - j, q]])];
          if (i > 5) continue;
          for (const [a, d] of bits) put(g, px + a * 5 - 3, py + d * 5 - 3, 11, 11, '#4a3a48');
          for (const [a, d] of bits) put(g, px + a * 5, py + d * 5, 5, 5, '#ffffff');
          put(g, px + 15, py - 2, 5, 3, '#f0a020'); put(g, px - 6, py + 92, 18, 6, 'rgba(60,40,40,0.18)');
        }
        else put(g, px + Math.sin(clock * 0.05 + i) * 12, py, i % 5 ? 3 : 6, i % 5 ? 3 : 6, i % 3 ? 'rgba(255,150,40,0.85)' : 'rgba(255,224,110,0.9)');
      }
    });
    // the gates, when they are shut
      const bars = War.shut(ws);
    for (const [name, u, v, wide] of [['main', 0, GATE.main[2], 240 * SIZE * BULK], ['citadel', 0, GATE.citadel[2], 180 * SIZE * BULK]]) {
      const [x, y0] = at(side, u, v), y = Math.max(y0, at(side, u, v + 38)[1]);
      if (bars(side, name) && near(x, y, 200, 200)) add(`gate ${side}${name}`, y, () => {
        const L = LOOK[side], a = x - cx - wide / 2, b = y - cy, tall = 108 * SIZE * BULK;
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
      add(`engine ${side}${i}`, y, () => { shadow(g, x - cx, y - cy, 130); stand(g, pic('engine', side), x - cx, y - cy); const p = 0.5 + Math.sin(clock * 0.12 + i) * 0.5; g.color(...(side === 'up' ? [160, 220, 255, 30 + p * 50] : [255, 70, 40, 30 + p * 50])); g.fill(x - cx - 54, y - cy - 261, 108, 126); if (theirs && w.hits && w.t - w.hits[i] < 6) { g.color(255, 255, 255, 130); g.fill(x - cx - 72, y - cy - 270, 144, 270); } });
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
