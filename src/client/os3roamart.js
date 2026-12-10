import { blue } from './os3art.js';
// What free roam puts on the ground: the aliens that come for you, everything flying about, the quest people, the
// things to pick up, the pier, the sea cave and the graves. All square pixels.

import * as M from '../sim/os3/map.js';
import { SPECIES } from '../sim/os3/data.js';
import * as Q from '../sim/os3/quest.js';
import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { alien, lacunari } from './os3sprites.js';
import { isCreepy, creepyImage, heapImage, HW, HH } from './os3creepy.js';
import { gulletImage } from './os3gullet.js';
import { cultureArt } from './os3culture.js';
import { rayfolk } from './os3rayfolk.js';
import { shadow } from './planetdraw.js';

const box = (g, c, x, y, w, h) => { g.color(...c); g.fill(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const dot = (g, x, y, s, c, a = 255) => box(g, [c[0], c[1], c[2], a], Math.round((x - s / 2) / 4) * 4, Math.round((y - s / 2) / 4) * 4, Math.max(4, Math.round(s / 4) * 4), Math.max(4, Math.round(s / 4) * 4));

function marks(g, m, x, y, top, clock) { // the warning, the stars and the health bar
  if (m.s === 'wind') { box(g, [30, 6, 4], x - 6, y - top - 28, 12, 26); box(g, [255, 70, 50], x - 3, y - top - 25, 6, 12); box(g, [255, 70, 50], x - 3, y - top - 10, 6, 5); }
  if (m.s === 'stun') for (let i = 0; i < 3; i++) dot(g, x + Math.cos(clock / 6 + i * 2.1) * 20, y - top + 6 + Math.sin(clock / 6 + i * 2.1) * 5, 6, [255, 230, 110]);
  if (m.hp < m.max) { box(g, [10, 4, 3], x - 24, y - top, 48, 8); box(g, [236, 80, 60], x - 22, y - top + 2, 44 * Math.max(0, m.hp / m.max), 4); }
}

// how big the heap stands just now: shrunk, it is hardly more than a swelling in the ground
const heapShape = m => {
  const size = m.size ?? 1, rise = m.s === 'rise' ? Math.max(0.05, 1 - m.t / 45) : 1;
  return { w: HW * 4 * size, h: HH * 4 * Math.pow(size, 1.4) * rise };
};
const under = m => m.s === 'idle' || m.s === 'stalk' || (m.s === 'rest' && m.t <= 30);
const trails = new Map();
function hump(g, x, y, half, high) {
  const X = Math.round(x / 4) * 4, Y = Math.round(y / 4) * 4;
  box(g, [12, 7, 4, 170], X - half - 4, Y + 4, half * 2 + 8, 8);
  for (let row = 0; row < high; row += 4) {
    const k = row / high, w = Math.round(half * Math.sqrt(1 - k * k) / 4) * 4;
    box(g, k > 0.66 ? [124, 92, 60] : k > 0.33 ? [94, 68, 43] : [66, 46, 29], X - w, Y - row, w * 2, 4);
    box(g, [42, 29, 18], X + w - 8, Y - row, 8, 4); // its shaded side
  }
}
function burrower(g, m, x, y, clock) {
  const t = trails.get(m.id) ?? trails.set(m.id, []).get(m.id), end = t[t.length - 1];
  if (!end || Math.hypot(end[0] - m.x, end[1] - m.y) > 7) { t.push([m.x, m.y]); if (t.length > 30) t.shift(); }
  const ox = x - m.x, oy = y - m.y;
  t.forEach(([a, b], i) => { // the furrow, fading out behind it
    const k = i / t.length, wig = (i % 2 ? 4 : -4);
    box(g, [14, 9, 5, 70 + 150 * k], Math.round((a + ox + wig) / 4) * 4 - 10, Math.round((b + oy) / 4) * 4 + 4, 20, 8);
    if (i % 3 === 0) { box(g, [92, 66, 42, 200 * k], Math.round((a + ox - 18) / 4) * 4, Math.round((b + oy) / 4) * 4, 8, 4); box(g, [92, 66, 42, 200 * k], Math.round((a + ox + 14) / 4) * 4, Math.round((b + oy) / 4) * 4 + 8, 8, 4); }
  });
  for (let i = 4; i >= 0; i--) {
    const [a, b] = t[Math.max(0, t.length - 1 - i * 4)] ?? [m.x, m.y], heave = Math.sin(clock / 4 - i * 1.4);
    hump(g, (i ? a : m.x) + ox + Math.sin(clock / 6 - i * 1.7) * (i ? 10 : 2), (i ? b : m.y) + oy + 8, 52 - i * 8 + Math.round(heave * 4), 34 - i * 5 + Math.round(heave * 6));
  }
  for (let i = 0; i < 6; i++) { // cracks opening round its head
    const a = i * 1.05 + Math.floor(clock / 14) * 0.5;
    for (let k = 0; k < 3; k++) box(g, [10, 6, 3, 210], Math.round((x + Math.cos(a) * (58 + k * 8)) / 4) * 4, Math.round((y + 10 + Math.sin(a) * (24 + k * 5)) / 4) * 4, 4, 4);
  }
  for (let i = 0; i < 12; i++) { // sand spitting up off it
    const k = (clock / 22 + i / 12) % 1, a = i * 2.4;
    dot(g, x + Math.cos(a) * (32 + k * 40), y + 6 + Math.sin(a) * 14 - Math.sin(k * Math.PI) * 34, i % 3 ? 4 : 8, i % 2 ? [150, 116, 78] : [100, 74, 48]);
  }
  if (m.hit > 0) hump(g, x, y + 8, 30, 24);
}

function heapBody(g, m, x, y, clock) {
  if (under(m)) return burrower(g, m, x, y, clock);
  const { w, h } = heapShape(m), c = g.ctx;
  for (let i = 0; i < 18; i++) { // loose sand creeping in towards it
    const k = 1 - ((clock / 90 + i / 18) % 1), a = i * 2.4;
    dot(g, x + Math.cos(a) * w * (0.42 + k * 0.3), y + 14 + Math.sin(a) * 18 * (0.5 + k), 4, i % 2 ? [54, 38, 23] : [30, 20, 11]);
  }
  c.save();
  c.imageSmoothingEnabled = false;
  c.globalAlpha = m.s === 'die' ? m.t / 24 : 1;
  c.drawImage(heapImage(m.hit > 0 || (m.s === 'wind' && clock % 8 < 3)), Math.round(x - w / 2), Math.round(y + 26 - h), Math.round(w), Math.round(h));
  c.restore();
}
function heapEyes(g, m, x, y, clock) {
  const { w, h } = heapShape(m), blink = (clock + m.id * 37) % 190 < 7;
  if (m.s === 'die') return;
  if (under(m)) return marks(g, m, x, y, 46, clock);
  const ex = n => x - w / 2 + (n / HW) * w, ey = y + 26 - h + (7 / HH) * h, s = w / HW;
  for (const n of [16, 24]) {
    box(g, [34, 18, 8], ex(n) - s * 0.5, ey - s * 0.5, s * 5, s * (blink ? 1.5 : 3));
    if (blink) continue;
    box(g, [255, 214, 32], ex(n) + s * 0.5, ey, s * 3, s * 2);
    box(g, [255, 246, 170], ex(n) + s * 1.5, ey, s, s);
  }
  if (m.s !== 'rise') marks(g, m, x, y, Math.max(46, h - 10), clock);
}

function creep(g, m, x, y, clock, viewer) {
  if (m.k === 'heap') return heapEyes(g, m, x, y, clock);
  const wind = m.s === 'wind', dead = m.s === 'die', c = g.ctx;
  const rise = m.s === 'rise' ? Math.max(0.08, 1 - m.t / 45) : 1;
  const size = 1;
  const w = 128 * size, tall = 128 * size * (m.k === 'swallow' && wind ? 1.15 : 1);
  const shake = wind ? (clock % 4 < 2 ? 3 : -3) : 0;
  const bob = m.k === 'dangler' ? Math.sin(clock / 5 + m.id) * 8 + 6 : m.k === 'watchsack' ? Math.abs(Math.sin(clock / 11 + m.id)) * 5 : Math.sin(clock / 13 + m.id) * 2;
  const foot = y + 22 + (m.k === 'swallow' ? 20 : 0); // the hole lies flat in the ground
  if (m.k !== 'swallow') shadow(g, x, y + 20, 70 * size);
  if (rise < 1) for (let i = 0; i < 14; i++) dot(g, x + Math.cos(i * 2.1 + clock / 9) * (w * 0.42), foot - 4 + Math.sin(i * 1.7 + clock / 7) * 8, 8, i % 2 ? [134, 96, 62] : [90, 62, 42]);
  c.save();
  c.imageSmoothingEnabled = false;
  c.globalAlpha = dead ? m.t / 24 : 1;
  c.translate(Math.round(x + shake), Math.round(foot - bob));
  if (viewer.x < m.x) c.scale(-1, 1);
  const rows = Math.max(2, Math.round(64 * rise)); // it comes up out of the ground a row at a time
  c.drawImage(creepyImage(m.k, m.hit > 0 || (wind && clock % 8 < 3)), 0, 0, 64, rows, -w / 2, -tall * rows / 64, w, tall * rows / 64);
  c.restore();
  if (m.k === 'topsy' && (m.s === 'lunge' || m.s === 'back')) { // the neck stretches all the way from its hole
    const hx = x + (m.hx - m.x), hy = y + (m.hy - m.y), n = Math.ceil(Math.hypot(hx - x, hy - y) / 10);
    for (let i = 1; i <= n; i++) { const k = i / n; dot(g, x + (hx - x) * k + Math.sin(i * 0.8 + clock / 3) * 6, y - 20 + (hy - y + 26) * k, 16, i % 3 ? [138, 96, 60] : [196, 154, 108]); }
  }
  if (!dead && rise === 1) marks(g, m, x, y, (m.k === 'swallow' ? 96 : 116) * size, clock);
}

/** The giant. Under the sand it is a great moving hill; up, it towers over everything. */
function gulletArt(g, m, x, y, clock) {
  const c = g.ctx, bar = top => { if (m.hp < m.max) { box(g, [10, 4, 3], x - 62, y - top, 124, 10); box(g, [236, 80, 60], x - 60, y - top + 2, 120 * Math.max(0, m.hp / m.max), 6); } };
  const rise = m.s === 'up' ? Math.min(1, (280 - m.t) / 16) : m.s === 'rest' ? Math.max(0, (m.t - 60) / 30) : m.s === 'die' ? 1 : 0;
  if (rise <= 0) { // still underneath
    if (m.s === 'wind') { // the ground is about to give way
      for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; box(g, clock % 10 < 5 ? [255, 90, 60] : [180, 60, 40], Math.round((x + Math.cos(a) * 140) / 4) * 4, Math.round((y + 8 + Math.sin(a) * 80) / 4) * 4, 8, 8); }
    }
    const shake = m.s === 'wind' ? (clock % 4 < 2 ? 4 : -4) : Math.sin(clock / 6) * 4;
    burrower(g, m, x, y, clock);
    hump(g, x + shake, y + 16, 92, 48);
    for (let i = -2; i <= 2; i++) { box(g, [164, 131, 92], Math.round((x + shake + i * 28) / 4) * 4, Math.round((y - 36 + Math.abs(i) * 8) / 4) * 4, 8, 12); box(g, [195, 165, 120], Math.round((x + shake + i * 28) / 4) * 4, Math.round((y - 40 + Math.abs(i) * 8) / 4) * 4, 4, 8); }
    bar(76);
    return;
  }
  shadow(g, x, y + 20, 220);
  c.save();
  c.imageSmoothingEnabled = false;
  c.globalAlpha = m.s === 'die' ? m.t / 24 : 1;
  c.beginPath(); c.rect(x - 200, y - 330, 400, 358); c.clip(); // it comes up out of the ground, not down onto it
  if (m.hit > 0) c.filter = 'brightness(1.7)';
  c.drawImage(gulletImage(), Math.round(x - 180), Math.round(y - 308 + (1 - rise) * 330), 320, 344);
  c.restore();
  if (m.s !== 'up') return;
  const mx = x - 64, my = y - 192;
  for (let i = 0; i < 26; i++) { // everything loose is going down its throat
    const k = 1 - ((clock / 34 + i / 26) % 1), a = i * 2.4;
    dot(g, mx + Math.cos(a) * (50 + k * 150), my + Math.sin(a) * (40 + k * 120) + k * 90, i % 3 ? 4 : 8, i % 2 ? [150, 116, 78] : [110, 82, 54]);
  }
  bar(332);
}

function mob(g, m, x, y, clock, viewer) {
  if (['hush', 'caster', 'champion'].includes(m.k)) return foeArt(g, m, x, y, clock);
  if (isCreepy(m.k)) return creep(g, m, x, y, clock, viewer);
  const s = SPECIES[m.k], flip = viewer.x < m.x;
  if (m.s === 'rise') { // the sand heaves before anything shows
    const k = 1 - m.t / 45;
    for (let i = 0; i < 12; i++) dot(g, x + Math.cos(i * 2.1 + clock / 5) * (34 - k * 14), y + 10 + Math.sin(i * 1.7 + clock / 4) * 9, 8, [70, 46, 34]);
    box(g, [20, 8, 6, 200], x - 22 * k - 6, y + 6, 44 * k + 12, 10);
    if (k > 0.45) alien(g.ctx, s.art, s.col, x, y + 16 + (1 - k) * 18, 4, { flip, alpha: k });
    return;
  }
  const dead = m.s === 'die', wind = m.s === 'wind';
  const bob = m.s === 'stalk' ? Math.abs(Math.sin(clock / 5 + m.id)) * 6 : 0, shake = wind ? (clock % 4 < 2 ? 3 : -3) : 0;
  shadow(g, x, y + 14, 54);
  if (!dead) { box(g, [255, 60, 40, 34], x - 34, y + 6, 68, 16); box(g, [255, 60, 40, 34], x - 22, y, 44, 28); } // an angry glow under it
  if (dead) for (let i = 0; i < 14; i++) dot(g, x + Math.cos(i * 0.9) * (24 - m.t) * 3, y - 10 + Math.sin(i * 0.9) * (24 - m.t) * 2, 8, s.col, m.t * 10);
  alien(g.ctx, s.art, s.col, x + shake, y + 16 - bob, 4, { flip, flash: m.hit > 0 || (wind && clock % 8 < 3), alpha: dead ? m.t / 24 : 1 });
  if (dead) return;
  if (wind) { box(g, [30, 6, 4], x - 6, y - 92, 12, 26); box(g, [255, 70, 50], x - 3, y - 89, 6, 12); box(g, [255, 70, 50], x - 3, y - 74, 6, 5); }
  if (m.s === 'stun') for (let i = 0; i < 3; i++) dot(g, x + Math.cos(clock / 6 + i * 2.1) * 18, y - 48 + Math.sin(clock / 6 + i * 2.1) * 5, 6, [255, 230, 110]);
  if (m.hp < m.max) { box(g, [10, 4, 3], x - 22, y - 64, 44, 8); box(g, [236, 80, 60], x - 20, y - 62, 40 * Math.max(0, m.hp / m.max), 4); }
}

function over(g, ws, cx, cy, clock) {
  for (const s of ws.shots ?? []) {
    const x = s.x - cx, y = s.y - cy;
    for (let i = 3; i >= 0; i--) dot(g, x - s.vx * i * 1.3, y - s.vy * i * 1.3, 14 - i * 3, s.bad ? [255, 70, 60] : s.col, 255 - i * 55);
    dot(g, x, y, 6, [255, 250, 230]);
  }
  for (const v of ws.fx ?? []) {
    const x = v.x - cx, y = v.y - cy;
    if (v.kind === 'num') g.label(String(v.n), x, y - v.t * 0.8, 2, `rgb(${v.col.join()})`);
    else if (v.kind === 'trail') dot(g, x, y, 24 - v.t * 2, v.col, 150 - v.t * 14);
    else if (v.kind === 'ring') {
      const r = v.r * Math.min(1, (v.t + 3) / 12), a = 255 - v.t * 13;
      for (let i = 0; i < 40; i++) dot(g, x + Math.cos(i / 40 * 6.283) * r, y + Math.sin(i / 40 * 6.283) * r * 0.75, 10, v.col, a);
    } else if (v.kind === 'slash') for (const lift of v.twin ? [-14, 14] : [0]) {
      const sweep = Math.min(1, v.t / 7);
      for (let i = 0; i < 16; i++) {
        const k = i / 15;
        if (k > sweep + 0.2) break;
        const a = v.a - 1.25 + k * 2.5;
        dot(g, x + Math.cos(a) * 40 - Math.cos(v.a) * 12, y + lift + Math.sin(a) * 40 - Math.sin(v.a) * 12, 6 + Math.sin(k * 3.14) * 10, v.col, 255 - v.t * 13);
      }
    }
  }
  for (const q of ws.falls ?? []) {
    const k = 1 - q.t / q.of, w = 16 + k * 40;
    box(g, [0, 0, 0, 90], q.x - cx - w / 2, q.y - cy + 8, w, 10);
    if (q.t < 22) { const y = q.y - cy - q.t * 13; box(g, q.col, q.x - cx - 10, y - 10, 20, 20); box(g, [255, 246, 220], q.x - cx - 4, y - 4, 8, 8); }
  }
}

const label = (g, text, x, y) => { const w = text.length * 6 + 12; box(g, [24, 13, 9, 215], x - w / 2, y - 3, w, 14); g.label(text, x, y, 1, '#ffe8a0'); };
const person = (g, q, x, y, clock) => {
  shadow(g, x, y + 14, 34);
  blue(g.ctx, ['ferry', 'sula', 'murk'].includes(q.id), () => lacunari(g.ctx, x, y + 16 + Math.round(Math.sin(clock / 18 + q.tone) * 2), { tone: q.tone * 3 + 1, px: 4 }));
  label(g, q.name, x, y - 70);
};

/** A city's bell in its frame: dull while it is silent, bright and swinging once rung. */
function belfry(g, x, y, clock, rung, wanted) {
  shadow(g, x, y + 8, 90);
  for (const s of [-40, 32]) { box(g, [58, 40, 26], x + s, y - 92, 8, 100); box(g, [96, 68, 44], x + s, y - 92, 4, 100); }
  box(g, [58, 40, 26], x - 48, y - 100, 96, 12); box(g, [96, 68, 44], x - 48, y - 100, 96, 4);
  const sway = rung ? Math.round(Math.sin(clock / 9) * 3) * 4 : 0, gold = rung ? [[244, 196, 84], [255, 232, 150], [176, 128, 48]] : [[110, 92, 66], [138, 118, 86], [72, 60, 42]];
  [[16, -84], [28, -76], [32, -68], [32, -60], [32, -52], [40, -44], [52, -36]].forEach(([w, dy]) => { box(g, gold[0], x + sway - w / 2, y + dy, w, 8); box(g, gold[1], x + sway - w / 2 + 4, y + dy, 4, 8); box(g, gold[2], x + sway + w / 2 - 8, y + dy, 8, 8); });
  box(g, gold[2], x + sway * 2 - 4, y - 28, 8, 12);
  if (rung) for (let i = 0; i < 3; i++) { const k = ((clock / 50 + i / 3) % 1) * 50; for (const s of [-1, 1]) box(g, [255, 232, 150, 220 - k * 4], x + s * (48 + k), y - 64 - k / 3, 4, 20); }
  if (wanted) label(g, 'RING THE BELL (E)', x, y - 126);
}

/** Whatever the quest wants: something to pick up, somebody to call on, a stone to strike, a gate to ride through. */
function prize(g, q, x, y, clock) {
  const bob = Math.round(Math.sin(clock / 12 + x) * 2) * 4, glow = c => { box(g, [...c, 60], x - 24, y - 40 + bob, 48, 44); };
  if (q.look === 'gate') {
    for (const s of [-60, 52]) { box(g, [40, 90, 110], x + s, y - 70, 8, 78); box(g, [255, 140, 90], x + s - 4, y - 84, 16, 16); box(g, [240, 250, 250, 120], x + s - 12, y + 8, 32, 6); }
    for (let i = 0; i < 6; i++) box(g, (i + Math.floor(clock / 10)) % 2 ? [255, 226, 130] : [255, 255, 255], x - 50 + i * 18, y - 64, 10, 8);
  } else if (q.look === 'stone') {
    const c = [[220, 70, 60], [240, 190, 60], [90, 200, 100], [80, 150, 240]][q.i];
    shadow(g, x, y + 8, 56); box(g, [60, 52, 46], x - 22, y - 36, 44, 44); box(g, [96, 86, 74], x - 18, y - 40, 36, 8); box(g, c, x - 10, y - 28, 20, 24); box(g, [255, 255, 255, 120], x - 10, y - 28, 8, 8);
  } else if (q.look === 'parcel') {
    blue(g.ctx, false, () => lacunari(g.ctx, x, y + 16, { tone: q.i * 5 + 2, px: 4 }));
    box(g, [255, 226, 90], x - 4, y - 96 + bob, 8, 16); box(g, [255, 226, 90], x - 4, y - 76 + bob, 8, 8);
  } else if (q.look === 'lamp' || q.look === 'lantern') {
    box(g, [48, 34, 22], x - 4, y - 44, 8, 52); box(g, [48, 34, 22], x - 16, y - 68, 32, 28); box(g, [70, 76, 80], x - 10, y - 62, 20, 18);
  } else if (q.look === 'key') {
    box(g, [30, 20, 12], x - 28, y + 4, 56, 12); box(g, [190, 176, 144], x - 16, y - 36, 32, 44); box(g, [216, 204, 174], x - 12, y - 40, 24, 8); box(g, [92, 80, 60], x - 4, y - 28, 8, 24); box(g, [92, 80, 60], x - 12, y - 20, 24, 8);
  } else if (q.look === 'cargo') {
    box(g, [230, 250, 245, 100], x - 32, y + 4, 64, 8); box(g, [110, 76, 44], x - 22, y - 30 + bob, 44, 36); box(g, [150, 110, 66], x - 22, y - 30 + bob, 44, 6); box(g, [70, 48, 30], x - 4, y - 30 + bob, 8, 36);
  } else if (q.look === 'net') {
    for (let i = 0; i < 6; i++) { box(g, [200, 225, 220], x - 28 + i * 11, y - 30, 3, 36); box(g, [200, 225, 220], x - 28, y - 30 + i * 7, 58, 3); } box(g, [255, 110, 90], x - 6, y - 16, 14, 14);
  } else if (q.look === 'ore') {
    shadow(g, x, y + 8, 48); [[-20, -16, 24, 24], [-2, -28, 22, 36], [10, -8, 18, 16]].forEach(([a, b, w, h]) => { box(g, [70, 60, 62], x + a, y + b, w, h); box(g, [255, 140, 60], x + a + 6, y + b + 6, 6, 6); });
  } else if (q.look === 'page') {
    glow([240, 230, 190]); box(g, [236, 226, 196], x - 14, y - 34 + bob, 28, 34); for (let i = 0; i < 4; i++) box(g, [110, 80, 56], x - 8, y - 28 + i * 7 + bob, 16, 3);
  } else {
    glow([255, 214, 90]); [[8, -28], [20, -20], [32, -12], [36, -4], [24, 4]].forEach(([w, dy]) => { box(g, [244, 196, 84], x - w / 2, y + dy + bob, w, 8); box(g, [255, 232, 150], x - w / 2, y + dy + bob, 4, 8); });
  }
  label(g, q.label, x, y - 112);
}

/** The Hush, and everybody who wants a duel. */
function foeArt(g, m, x, y, clock) {
  const big = m.k === 'champion', dead = m.s === 'die', wind = m.s === 'wind', c = g.ctx;
  const look = m.k === 'hush' ? 'grayscale(1) brightness(1.15) contrast(1.2)' : m.k === 'caster' ? 'hue-rotate(250deg) saturate(1.8) brightness(1.2)'
    : m.name === 'KESS' ? 'hue-rotate(-40deg) saturate(2.4) brightness(1.4)' : m.name?.includes('HUSH') ? 'grayscale(1) brightness(0.7) contrast(1.4)' : 'hue-rotate(20deg) saturate(1.7) brightness(1.6)';
  const shake = wind ? (clock % 4 < 2 ? 4 : -4) : 0, hop = m.s === 'stalk' ? Math.abs(Math.sin(clock / 6 + m.id)) * 8 : 0;
  shadow(g, x, y + 16, big ? 70 : 40);
  if (!dead) box(g, [255, 60, 40, 40], x - (big ? 46 : 28), y + 8, big ? 92 : 56, 14);
  c.save();
  c.globalAlpha = dead ? m.t / 24 : 1;
  c.filter = m.hit > 0 ? 'brightness(3)' : look;
  lacunari(c, x + shake, y + 18 - hop, { tone: m.id % 11, px: big ? 7 : 4 });
  c.restore();
  if (dead) return;
  const eye = y - (big ? 66 : 32) - hop;
  box(g, [255, 70, 50], x + shake - (big ? 12 : 8), eye, big ? 8 : 4, 4); box(g, [255, 70, 50], x + shake + (big ? 6 : 4), eye, big ? 8 : 4, 4);
  if (m.name) label(g, m.name, x, y - 142);
  marks(g, m, x, y, big ? 122 : 78, clock);
}
/** A mound of sand with something glinting in it. */
function thing(g, n, x, y, clock) {
  shadow(g, x, y + 10, 40);
  [[44, 8, [58, 40, 25]], [36, 2, [88, 64, 42]], [24, -4, [112, 84, 56]], [12, -8, [134, 104, 70]]].forEach(([w, dy, c]) => box(g, c, x - w / 2, y + dy, w, 8));
  for (let i = 0; i < 5; i++) box(g, [150, 122, 88], x - 16 + ((i * 13) % 32), y - 4 + ((i * 7) % 12), 4, 4);
  const beat = Math.floor(clock / 8 + x) % 6;
  if (beat < 3) { const gx = x - 8 + beat * 8, gy = y - 14 - beat * 2; box(g, [255, 232, 150], gx, gy - 4, 4, 12); box(g, [255, 232, 150], gx - 4, gy, 12, 4); }
  label(g, 'SIFT (E)', x, y - 36);
}

export function roamArt(g, ws, cx, cy, clock, add, viewer) {
  for (const m of ws.mobs ?? []) if (m.k === 'heap') add(`m${m.id}`, m.x, m.y - 8, () => heapBody(g, m, m.x - cx, m.y - cy, clock));
  for (const m of ws.mobs ?? []) if (m.k === 'gullet') add(`m${m.id}`, m.x, m.y, () => gulletArt(g, m, m.x - cx, m.y - cy, clock)); // it stands among things, so you can walk in front of it
  const { people, nodes, bells } = Q.places(), now = ws.flags ? Q.current(ws) : null;
  cultureArt(g, cx, cy, clock, add);
  const raft = (x, y, w) => { box(g, [235, 255, 252, 160], x - w / 2 - 8, y + 22, w + 16, 8); box(g, [34, 66, 150], x - w / 2, y, w, 14); box(g, [24, 46, 108], x - w / 2 + 10, y + 14, w - 20, 10); box(g, [190, 225, 255], x - w / 2, y, w, 4); };
  for (const t of M.TOWNS) if (t.water) { const b = bells[t.id]; add(`r${t.id}`, b.x, b.y - 1, () => raft(b.x - cx, b.y - cy, 130)); }
  for (const t of M.TOWNS) { const b = bells[t.id], quest = Q.STORY.find(s => s.town === t.id); add(`b${t.id}`, b.x, b.y, () => belfry(g, b.x - cx, b.y - cy, clock, !!ws.flags?.[quest?.id], now === quest)); }
  for (const q of Q.markers(ws)) add(`p${q.id}`, q.x, q.y, () => prize(g, q, q.x - cx, q.y - cy, clock));
  for (const q of people) add(`q${q.id}`, q.x, q.y + 16, () => {
    if (!M.townAt(q.x, q.y)?.water) return person(g, q, q.x - cx, q.y - cy, clock);
    rayfolk(g.ctx, q.x - cx, q.y - cy, { i: 1, way: 0, clock, px: 4 }); // out here everybody is one of the Risen
    label(g, q.name, q.x - cx, q.y - cy - 130);
  });
  for (const n of nodes) if (!Q.exploring(ws) && Q.grown(ws, n)) add(`n${n.id}`, n.x, n.y, () => thing(g, n, n.x - cx, n.y - cy, clock));
  // scattered bones and stones, so open country has something to walk past
  for (let gy = Math.floor((cy - 40) / 260); gy <= (cy + H + 40) / 260; gy++) for (let gx = Math.floor((cx - 40) / 300); gx <= (cx + W + 40) / 300; gx++) {
    const h = Math.abs(Math.sin(gx * 127.1 + gy * 311.7) * 43758.5453) % 1;
    if (h > 0.55) continue;
    const x = gx * 300 + (h * 977 % 1) * 220, y = gy * 260 + (h * 313 % 1) * 180;
    if (M.terrain(x, y) !== M.WILD || M.onIsle(x, y)) continue; // the island has its own rocks
    add(`d${gx},${gy}`, x, y, () => {
      const sx = x - cx, sy = y - cy;
      if (h < 0.4) shadow(g, sx, sy + 2, 30);
      if (h < 0.2) { box(g, [24, 16, 10], sx - 18, sy - 16, 36, 18); box(g, [50, 36, 24], sx - 14, sy - 22, 24, 14); box(g, [68, 50, 34], sx - 10, sy - 20, 10, 6); }
      else if (h < 0.4) for (let i = 0; i < 3; i++) { box(g, [32, 22, 14], sx - 26 + i * 20, sy - 30 + i * 4, 10, 32 - i * 4); box(g, [92, 74, 54], sx - 24 + i * 20, sy - 30 + i * 4, 6, 28 - i * 4); box(g, [92, 74, 54], sx - 20 + i * 20, sy - 34 + i * 4, 10, 6); }
      else { // two eyes and a mouth in the sand, a little paler than it, and no head round them
        for (const e of [-20, 8]) { box(g, [72, 54, 34], sx + e, sy - 22, 12, 4); box(g, [72, 54, 34], sx + e - 4, sy - 18, 20, 4); box(g, [14, 9, 5], sx + e + 4, sy - 18, 4, 4); box(g, [72, 54, 34], sx + e, sy - 14, 12, 4); }
        box(g, [72, 54, 34], sx - 16, sy, 4, 4); box(g, [72, 54, 34], sx - 12, sy + 4, 24, 4); box(g, [72, 54, 34], sx + 12, sy, 4, 4); box(g, [14, 9, 5], sx - 12, sy, 24, 4);
      }
    });
  }
}

/** The fight itself, drawn after the evening haze so that nothing coming for you is lost in it. */
export function roamOver(g, ws, cx, cy, clock, viewer) {
  for (const q of ws.traps ?? []) for (let i = -4; i <= 4; i++) dot(g, q.x - cx + i * 10, q.y - cy + 12 + (i % 2) * 6, 8, Math.floor(clock / 6 + i) % 3 ? q.col : [255, 240, 180]);
  for (const m of [...(ws.mobs ?? [])].sort((a, b) => a.y - b.y)) if (!m.boss && m.k !== 'gullet' && Math.abs(m.x - cx - W / 2) < W && Math.abs(m.y - cy - H / 2) < H) mob(g, m, m.x - cx, m.y - cy, clock, viewer);
  over(g, ws, cx, cy, clock);
}