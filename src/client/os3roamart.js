import { blue } from './os3art.js';
// What free roam puts on the ground: the aliens that come for you, everything flying about, the quest people, the
// things to pick up, the pier, the sea cave and the graves. All square pixels.

import * as M from '../sim/os3/map.js';
import { SPECIES } from '../sim/os3/data.js';
import * as Q from '../sim/os3/quest.js';
import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { alien, lacunari } from './os3sprites.js';
import { isCreepy, creepyImage, heapImage, HW, HH } from './os3creepy.js';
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
function heapBody(g, m, x, y, clock) {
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

function mob(g, m, x, y, clock, viewer) {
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
  blue(g.ctx, ['keeper', 'ray', 'ferry'].includes(q.id), () => lacunari(g.ctx, x, y + 16 + Math.round(Math.sin(clock / 18 + q.tone) * 2), { tone: q.tone * 3 + 1, px: 4 }));
  label(g, q.name, x, y - 70);
};

function thing(g, n, x, y, clock) {
  const col = Q.GOODS[n.kind].col, glint = Math.floor(clock / 10 + x) % 8 === 0;
  shadow(g, x, y + 8, 22);
  box(g, [...col, 50], x - 14, y - 16, 28, 24);
  box(g, col.map(v => v * 0.55), x - 8, y - 4, 16, 10); box(g, col, x - 6, y - 12, 12, 12); box(g, col.map(v => Math.min(255, v + 60)), x - 4, y - 10, 4, 4);
  if (glint) { box(g, [255, 255, 255], x + 4, y - 20, 4, 12); box(g, [255, 255, 255], x, y - 16, 12, 4); }
}

export function roamArt(g, ws, cx, cy, clock, add, viewer) {
  for (const m of ws.mobs ?? []) if (m.k === 'heap') add(`m${m.id}`, m.x, m.y - 8, () => heapBody(g, m, m.x - cx, m.y - cy, clock));
  const { people, fish, cave, graves, nodes } = Q.places();
  for (const q of people) add(`q${q.id}`, q.x, q.y + 16, () => person(g, q, q.x - cx, q.y - cy, clock));
  for (const n of nodes) if (Q.grown(ws, n)) add(`n${n.id}`, n.x, n.y, () => thing(g, n, n.x - cx, n.y - cy, clock));
  add('pier', fish.x, fish.y - 20, () => {
    const x = fish.x - cx, y = fish.y - cy;
    for (let i = 0; i < 5; i++) { box(g, [60, 44, 32], x - 44 + i * 18, y - 8, 16, 30); box(g, [142, 112, 80], x - 42 + i * 18, y - 8, 12, 26); }
    for (let i = 0; i < 6; i++) dot(g, x + 10 + i * 5, y - 44 + i * 6, 5, [220, 200, 160]);
    label(g, 'THE PIER', x, y - 64);
  });
  add('cave', cave.x, cave.y - 10, () => {
    const x = cave.x - cx, y = cave.y - cy;
    for (const [w, h, c] of [[180, 40, [66, 48, 42]], [150, 70, [84, 62, 52]], [110, 96, [100, 76, 62]], [64, 112, [112, 86, 70]]]) box(g, c, x - w / 2, y - h, w, h);
    box(g, [10, 22, 26], x - 36, y - 58, 72, 58); box(g, [10, 22, 26], x - 24, y - 74, 48, 18);
    for (let i = 0; i < 6; i++) dot(g, x - 24 + i * 10, y - 8 - ((clock + i * 17) % 40), 4, [110, 230, 220], 160);
    label(g, 'THE SEA CAVE', x, y - 134);
  });
  graves.forEach((q, i) => add(`gr${i}`, q.x, q.y - 6, () => {
    const x = q.x - cx, y = q.y - cy, done = ws.dug?.includes(i);
    box(g, [74, 52, 40], x - 40, y - 4, 80, 20); box(g, [150, 130, 108], x - 12, y - 48, 24, 46); box(g, [176, 156, 132], x - 8, y - 44, 16, 6); box(g, [150, 130, 108], x - 24, y - 36, 48, 10);
    if (!done) label(g, 'OLD GRAVE', x, y - 66);
  }));
  // scattered bones and stones, so open country has something to walk past
  for (let gy = Math.floor((cy - 40) / 260); gy <= (cy + H + 40) / 260; gy++) for (let gx = Math.floor((cx - 40) / 300); gx <= (cx + W + 40) / 300; gx++) {
    const h = Math.abs(Math.sin(gx * 127.1 + gy * 311.7) * 43758.5453) % 1;
    if (h > 0.55) continue;
    const x = gx * 300 + (h * 977 % 1) * 220, y = gy * 260 + (h * 313 % 1) * 180;
    if (M.terrain(x, y) !== M.WILD) continue;
    add(`d${gx},${gy}`, x, y, () => {
      const sx = x - cx, sy = y - cy;
      shadow(g, sx, sy + 2, 30);
      if (h < 0.2) { box(g, [24, 16, 10], sx - 18, sy - 16, 36, 18); box(g, [50, 36, 24], sx - 14, sy - 22, 24, 14); box(g, [68, 50, 34], sx - 10, sy - 20, 10, 6); }
      else if (h < 0.4) for (let i = 0; i < 3; i++) { box(g, [32, 22, 14], sx - 26 + i * 20, sy - 30 + i * 4, 10, 32 - i * 4); box(g, [92, 74, 54], sx - 24 + i * 20, sy - 30 + i * 4, 6, 28 - i * 4); box(g, [92, 74, 54], sx - 20 + i * 20, sy - 34 + i * 4, 10, 6); }
      else { box(g, [32, 22, 14], sx - 16, sy - 18, 32, 20); box(g, [92, 74, 54], sx - 12, sy - 22, 24, 18); box(g, [10, 5, 3], sx - 8, sy - 16, 6, 6); box(g, [10, 5, 3], sx + 4, sy - 16, 6, 6); }
    });
  }
}

/** The fight itself, drawn after the evening haze so that nothing coming for you is lost in it. */
export function roamOver(g, ws, cx, cy, clock, viewer) {
  for (const q of ws.traps ?? []) for (let i = -4; i <= 4; i++) dot(g, q.x - cx + i * 10, q.y - cy + 12 + (i % 2) * 6, 8, Math.floor(clock / 6 + i) % 3 ? q.col : [255, 240, 180]);
  for (const m of [...(ws.mobs ?? [])].sort((a, b) => a.y - b.y)) if (!m.boss && Math.abs(m.x - cx - W / 2) < W && Math.abs(m.y - cy - H / 2) < H) mob(g, m, m.x - cx, m.y - cy, clock, viewer);
  over(g, ws, cx, cy, clock);
}