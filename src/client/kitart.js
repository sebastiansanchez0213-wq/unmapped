// The quest kit (sim/questkit.js) on screen: the people, finds, pillars, rites and trials of the second round of
// Osseon, Tempus, Gambit and Circuitra, their creatures, and a trial's arena with its telegraphed hazards.
// Hard square pixels only. Everything returns [{ id, y, draw }] to be sorted in with the crew.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { DEFS, qk, ensure, nextPillar, isReady } from '../sim/questkit.js';
import { rgb } from './g.js';
import { textWidth } from './pixeltext.js';

const U = 3;
const box = (g, c, x, y, w, h) => { g.color(...c); g.fill(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const dk = (c, k = 0.6) => c.map(v => Math.round(v * k));
const lt = (c, k = 0.35) => c.map(v => Math.round(v + (255 - v) * k));
const shadow = (g, x, y, w) => box(g, [0, 0, 0, 64], x - w / 2, y - 3, w, 7);
const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));

// ---- the people: one figure, dressed from the planet's own table ----

/** Alien bodies, for people that are not robed figures: o.form is blob, stalk, floater or mosaic (colours from o.robe / o.trim / o.eye). */
function alien(g, x, y, pal, o, clock, id) {
  const body = o.robe ?? pal.mid, trim = o.trim ?? pal.light, eye = o.eye ?? pal.glow, t = clock * 0.06 + id * 1.9, bob = Math.round(Math.sin(t) * 2);
  shadow(g, x, y, o.form === 'blob' ? 54 : 34);
  if (o.form === 'blob') { // a stepped mound with many unequal eyes and a skirt of drips
    for (let r = 0; r < 6; r++) { const w = 54 - r * 6 - (r > 3 ? 6 : 0); box(g, r % 2 ? dk(body, 0.85) : body, x - w / 2, y - 12 - r * 6 + bob, w, 6); }
    box(g, lt(body, 0.2), x - 18, y - 40 + bob, 12, 3);
    [[-12, -26, 9], [3, -30, 6], [12, -22, 9], [-3, -20, 6]].forEach(([ex, ey, s], k) => { box(g, pal.light, x + ex, y + ey + bob, s, s); box(g, pal.ink, x + ex + Math.round(Math.sin(t * 0.5 + k) * 1.5) + 1, y + ey + 3 + bob, 3, 3); });
    for (let k = 0; k < 5; k++) box(g, dk(body, 0.7), x - 24 + k * 12, y - 6 + (Math.floor(t * 2 + k) % 2) * 3, 6, 6 + k % 3 * 3);
  } else if (o.form === 'stalk') { // a tall ringed stalk crowned with three eyes on stems
    for (let r = 0; r < 9; r++) box(g, r % 2 ? dk(body, 0.8) : body, x - 6 - (r > 6 ? 3 : 0), y - 8 - r * 6 + bob, 12 + (r > 6 ? 6 : 0), 6);
    for (let k = -1; k <= 1; k++) { const sw = Math.round(Math.sin(t + k) * 3); box(g, dk(body, 0.7), x + k * 9 + sw, y - 74 + bob, 3, 14); box(g, pal.light, x + k * 9 - 3 + sw, y - 83 + bob, 9, 9); box(g, pal.ink, x + k * 9 + sw, y - 80 + bob, 3, 3); }
    box(g, trim, x - 9, y - 18 + bob, 18, 3);
  } else if (o.form === 'floater') { // a bulb with one great eye and five trailing threads
    for (let k = 0; k < 5; k++) for (let s = 0; s < 5; s++) box(g, dk(body, 0.75), x - 12 + k * 6 + Math.round(Math.sin(t * 1.3 + k + s * 0.7) * (s + 1)), y - 30 + s * 6 + bob, 3, 6);
    box(g, dk(body, 0.8), x - 18, y - 62 + bob, 36, 33); box(g, body, x - 15, y - 65 + bob, 30, 33); box(g, lt(body, 0.25), x - 12, y - 62 + bob, 6, 6);
    box(g, pal.light, x - 9, y - 54 + bob, 18, 15); box(g, eye, x - 3 + Math.round(Math.sin(t * 0.4) * 3), y - 51 + bob, 9, 9); box(g, pal.ink, x + Math.round(Math.sin(t * 0.4) * 3), y - 48 + bob, 3, 3);
  } else { // a mosaic: cubes drifting round a bright core
    for (let k = 0; k < 8; k++) { const a = t * 0.8 + k * 0.785, rx = 21 + (k % 3) * 6; box(g, k % 2 ? body : dk(body, 0.75), x + Math.round(Math.cos(a) * rx) - 6, y - 36 + Math.round(Math.sin(a) * 18) - (k % 3) * 3 + bob, 12 - (k % 3) * 3, 12 - (k % 3) * 3); }
    box(g, eye, x - 6, y - 42 + bob, 12, 12); box(g, lt(eye, 0.6), x - 3, y - 39 + bob, 6, 6); box(g, trim, x - 3, y - 8, 6, 3);
  }
}

function figure(g, x, y, pal, o, clock, id) {
  if (o.form) return alien(g, x, y, pal, o, clock, id);
  const sway = Math.round(Math.sin(clock * 0.06 + id * 1.7) * 1), robe = o.robe ?? pal.mid, trim = o.trim ?? pal.light, sit = o.sit;
  shadow(g, x, y, 34);
  const top = y - (sit ? 30 : 48) + sway;
  // robe
  box(g, dk(robe, 0.7), x - 12, top + 18, 24, sit ? 16 : 28);
  box(g, robe, x - 9, top + 18, 18, sit ? 16 : 28);
  box(g, trim, x - 9, top + 18 + (sit ? 12 : 22), 18, 3);
  box(g, dk(robe, 0.8), x - 15, top + 21, 6, 14); box(g, dk(robe, 0.8), x + 9, top + 21, 6, 14); // sleeves
  box(g, o.skin ?? pal.skin ?? pal.light, x - 15, top + 33, 6, 3); box(g, o.skin ?? pal.skin ?? pal.light, x + 9, top + 33, 6, 3);
  // head
  const head = o.head ?? 'hood', skin = o.skin ?? pal.skin ?? lt(pal.light, 0.2);
  if (head === 'hood' || head === 'mask') {
    box(g, dk(robe, 0.8), x - 12, top + 3, 24, 18); box(g, robe, x - 9, top, 18, 6);
    box(g, head === 'mask' ? pal.light : dk(robe, 0.35), x - 6, top + 6, 12, 12);
    if (head === 'mask') { box(g, pal.ink, x - 4, top + 9, 3, 5); box(g, pal.ink, x + 1, top + 9, 3, 5); box(g, pal.ink, x - 3, top + 15, 6, 2); }
    else { box(g, pal.glow, x - 4, top + 10, 3, 3); box(g, pal.glow, x + 1, top + 10, 3, 3); }
  } else if (head === 'horns') {
    box(g, skin, x - 8, top + 4, 16, 14); box(g, trim, x - 11, top - 3, 4, 10); box(g, trim, x + 7, top - 3, 4, 10);
    box(g, pal.ink, x - 5, top + 9, 3, 3); box(g, pal.ink, x + 2, top + 9, 3, 3);
  } else if (head === 'crown') {
    box(g, skin, x - 8, top + 5, 16, 13); box(g, pal.glow, x - 8, top, 16, 4); box(g, pal.glow, x - 8, top - 4, 3, 4); box(g, pal.glow, x - 1, top - 5, 3, 5); box(g, pal.glow, x + 5, top - 4, 3, 4);
    box(g, pal.ink, x - 5, top + 10, 3, 3); box(g, pal.ink, x + 2, top + 10, 3, 3);
  } else if (head === 'visor') {
    box(g, skin, x - 9, top + 3, 18, 15); box(g, pal.ink, x - 8, top + 8, 16, 5); box(g, pal.glow, x - 6 + (Math.floor(clock / 30 + id) % 3) * 3, top + 9, 3, 3);
    box(g, trim, x - 1, top - 6, 2, 8); box(g, pal.glow, x - 2, top - 8, 4, 3); // an aerial
  } else if (head === 'dial') {
    box(g, pal.light, x - 9, top + 2, 18, 17); box(g, pal.ink, x - 7, top + 4, 14, 13);
    const a = clock * 0.05 + id; // a clock for a face: two hands
    box(g, pal.glow, x - 1, top + 10, 2, 2); box(g, pal.glow, x - 1 + Math.round(Math.cos(a) * 4), top + 10 + Math.round(Math.sin(a) * 4), 2, 2);
    box(g, pal.glow, x - 1 + Math.round(Math.cos(a / 12) * 3), top + 10 + Math.round(Math.sin(a / 12) * 3), 2, 2);
  } else if (head === 'bob') {
    box(g, skin, x - 8, top + 4, 16, 14); box(g, o.hair ?? pal.dark, x - 9, top, 18, 7);
    box(g, pal.ink, x - 5, top + 10, 3, 3); box(g, pal.ink, x + 2, top + 10, 3, 3);
  }
  // what it holds
  if (o.prop === 'lantern') { box(g, pal.dark, x + 14, top + 12, 2, 24); box(g, pal.mid, x + 11, top + 8, 8, 8); box(g, clock % 40 < 30 ? pal.glow : lt(pal.glow, 0.4), x + 13, top + 10, 4, 4); }
  else if (o.prop === 'staff') { box(g, pal.dark, x + 15, top - 2, 3, 40); box(g, pal.glow, x + 13, top - 6, 7, 6); }
  else if (o.prop === 'book') { box(g, pal.dark, x + 9, top + 30, 10, 8); box(g, pal.light, x + 10, top + 31, 8, 6); }
  else if (o.prop === 'rod') { box(g, pal.dark, x + 12, top + 10, 2, 30); box(g, pal.light, x + 12, top + 10, 14, 2); box(g, pal.glow, x + 26, top + 12, 2, 8); }
}

// ---- finds and fixtures ----

const done = (ws, t) => !!ws.qk?.done?.[t.id];

const LOOKS = {
  wick: (g, x, y, c) => { shadow(g, x, y, 24); box(g, c.pal.mid, x - 3, y - 18, 6, 18); box(g, c.pal.light, x - 3, y - 18, 3, 18); box(g, c.pal.warm, x - 1, y - 24, 2, 6); },
  lamp: (g, x, y, c) => {
    shadow(g, x, y, 44);
    box(g, c.pal.dark, x - 12, y - 8, 24, 8); box(g, c.pal.mid, x - 8, y - 38, 16, 30); box(g, c.pal.light, x - 8, y - 38, 6, 30);
    box(g, c.pal.dark, x - 14, y - 44, 28, 6);
    if (c.done) { const f = Math.floor(c.clock / 7) % 3; box(g, c.pal.glow, x - 4, y - 62 - f, 8, 18 + f); box(g, lt(c.pal.glow, 0.6), x - 2, y - 56 - f, 4, 10); for (let k = 0; k < 4; k++) { const a = c.clock / 30 + k * 1.6; box(g, c.pal.glow, x + Math.cos(a) * 20 - 1, y - 52 + Math.sin(a) * 14 - 1, 3, 3); } }
    else { box(g, c.pal.dark, x - 4, y - 50, 8, 6); }
  },
  tablet: (g, x, y, c) => { shadow(g, x, y, 36); box(g, c.pal.dark, x - 14, y - 40, 28, 40); box(g, c.pal.mid, x - 12, y - 38, 24, 36); for (let i = 0; i < 4; i++) box(g, done(c.ws, c.t) ? c.pal.glow : c.pal.dark, x - 8, y - 32 + i * 7, 6 + (i * 5) % 9, 2); },
  pillar: (g, x, y, c) => {
    const lit = done(c.ws, c.t), col = c.rune[c.t.rune ?? 0];
    shadow(g, x, y, 34); box(g, c.pal.dark, x - 11, y - 8, 22, 8); box(g, c.pal.mid, x - 8, y - 56, 16, 50); box(g, c.pal.light, x - 8, y - 56, 5, 50); box(g, c.pal.dark, x - 12, y - 62, 24, 8);
    const glyph = [[0, 0, 1, 1, 0, 0], [0, 1, 0, 0, 1, 0], [1, 0, 1, 1, 0, 1], [1, 1, 0, 0, 1, 1]][(c.t.rune ?? 0) % 4];
    box(g, lit ? col : dk(col, 0.35), x - 4, y - 46, 8, 3); box(g, lit ? col : dk(col, 0.35), x - 6, y - 38, 12, 3); box(g, lit ? col : dk(col, 0.35), x - 4, y - 30, 8, 3);
    glyph.forEach((v, i) => v && box(g, lit ? col : dk(col, 0.35), x - 9 + i * 3, y - 22, 3, 3));
    if (lit) { const f = Math.floor(c.clock / 6) % 3; box(g, col, x - 3, y - 74 - f, 6, 10 + f); box(g, lt(col, 0.6), x - 1, y - 70 - f, 2, 5); }
  },
  altar: (g, x, y, c) => { shadow(g, x, y, 60); box(g, c.pal.dark, x - 26, y - 14, 52, 14); box(g, c.pal.mid, x - 22, y - 26, 44, 14); box(g, c.pal.light, x - 22, y - 26, 44, 3); const open = done(c.ws, c.t); box(g, open ? c.pal.glow : c.pal.dark, x - 10, y - 24, 20, 8); },
  bottle: (g, x, y, c) => { shadow(g, x, y, 20); box(g, [90, 150, 130], x - 4, y - 14, 8, 14); box(g, [120, 190, 165], x - 3, y - 14, 3, 12); box(g, c.pal.warm, x - 2, y - 18, 4, 4); box(g, c.pal.light, x - 3, y - 9, 6, 4); },
  boat: (g, x, y, c) => {
    const up = done(c.ws, c.t);
    shadow(g, x, y, 80);
    if (!up) { box(g, c.pal.dark, x - 16, y - 6, 32, 6); box(g, c.pal.mid, x - 14, y - 12, 4, 6); box(g, c.pal.mid, x + 8, y - 14, 4, 8); return; }
    box(g, c.pal.dark, x - 36, y - 14, 72, 14); box(g, c.pal.mid, x - 32, y - 20, 64, 8); box(g, c.pal.light, x - 32, y - 20, 64, 3); box(g, c.pal.dark, x - 2, y - 56, 4, 38); box(g, c.pal.light, x + 2, y - 54, 20, 18);
  },
  chest: (g, x, y, c) => { shadow(g, x, y, 34); const open = done(c.ws, c.t); box(g, c.pal.dark, x - 14, y - 16, 28, 16); box(g, [150, 100, 50], x - 12, y - 14, 24, 12); box(g, [200, 160, 80], x - 12, y - open ? 24 : 18, 24, 5); if (open) box(g, c.pal.glow, x - 8, y - 14, 16, 4); else box(g, [230, 200, 90], x - 2, y - 12, 4, 5); },
  grave: (g, x, y, c) => { shadow(g, x, y, 50); box(g, c.pal.dark, x - 20, y - 6, 40, 6); box(g, c.pal.mid, x - 18, y - 10, 36, 6); box(g, c.pal.mid, x - 6, y - 34, 12, 24); box(g, c.pal.light, x - 6, y - 34, 4, 24); box(g, c.pal.light, x - 12, y - 28, 24, 4); if (done(c.ws, c.t)) for (let i = 0; i < 3; i++) box(g, c.pal.glow, x - 12 + i * 10, y - 12, 4, 4); },
  shell: (g, x, y, c) => { shadow(g, x, y, 26); box(g, c.pal.light, x - 8, y - 12, 16, 12); box(g, c.pal.mid, x - 6, y - 16, 12, 6); box(g, c.pal.dark, x - 2, y - 8, 4, 4); box(g, c.pal.warm, x + 4, y - 14, 3, 3); },
  flask: (g, x, y, c) => { shadow(g, x, y, 22); box(g, c.pal.dark, x - 6, y - 14, 12, 14); box(g, c.pal.glow, x - 4, y - 10, 8, 8); box(g, c.pal.light, x - 3, y - 20, 6, 8); box(g, c.pal.warm, x - 2, y - 22, 4, 3); },
  starstone: (g, x, y, c) => { shadow(g, x, y, 54); box(g, c.pal.dark, x - 22, y - 8, 44, 8); box(g, c.pal.mid, x - 18, y - 40, 36, 34); for (let i = 0; i < 12; i++) box(g, (Math.floor(c.clock / 12) + i) % 6 === 0 ? c.pal.glow : c.pal.dark, x - 14 + (i * 7) % 28, y - 36 + (i * 11) % 26, 3, 3); },
  scrap: (g, x, y, c) => { shadow(g, x, y, 22); box(g, c.pal.light, x - 8, y - 12 + Math.round(Math.sin(c.clock / 20) * 1), 16, 12); box(g, c.pal.warm, x - 6, y - 10, 8, 2); box(g, c.pal.dark, x - 6, y - 6, 12, 2); },
  relic: (g, x, y, c) => {
    const f = Math.round(Math.sin(c.clock / 14 + c.i) * 3), k = (Math.floor(c.clock / 9) + c.i) % 4;
    shadow(g, x, y, 22); box(g, c.pal.glow, x - 5, y - 26 + f, 10, 10); box(g, lt(c.pal.glow, 0.6), x - 3, y - 24 + f, 4, 4);
    box(g, [...c.pal.glow, 90], x - 10, y - 31 + f, 20, 20); if (k === 0) box(g, c.pal.light, x + 8, y - 32 + f, 3, 3); if (k === 2) box(g, c.pal.light, x - 12, y - 20 + f, 3, 3);
  },
  trial: (g, x, y, c) => {
    shadow(g, x, y, 56); box(g, c.pal.dark, x - 22, y - 10, 44, 10); box(g, c.pal.mid, x - 16, y - 34, 32, 26); box(g, c.pal.light, x - 16, y - 34, 32, 3);
    const won = done(c.ws, c.t); box(g, won ? c.pal.mid : c.pal.glow, x - 6, y - 28, 12, 12); if (!won && c.clock % 50 < 25) box(g, lt(c.pal.glow, 0.6), x - 2, y - 24, 4, 4);
  },
};
LOOKS.clock = (g, x, y, c) => {
  const on = done(c.ws, c.t), a = c.clock * (on ? 0.12 : 0), pal = c.pal;
  shadow(g, x, y, 54); box(g, pal.dark, x - 20, y - 8, 40, 8); box(g, pal.mid, x - 14, y - 70, 28, 64); box(g, pal.light, x - 14, y - 70, 6, 64);
  box(g, pal.dark, x - 18, y - 76, 36, 8); box(g, pal.light, x - 11, y - 62, 22, 22); box(g, pal.ink, x - 9, y - 60, 18, 18);
  box(g, on ? pal.glow : pal.mid, x - 1, y - 51, 2, 2);
  const hx = on ? Math.round(Math.cos(a) * 6) : 0, hy = on ? Math.round(Math.sin(a) * 6) : -6;
  box(g, on ? pal.glow : pal.mid, x - 1 + hx, y - 51 + hy, 2, 2); box(g, on ? pal.glow : pal.mid, x - 1 + Math.round(hx / 2), y - 51 + Math.round(hy / 2), 2, 2);
  const sw = on ? Math.round(Math.sin(c.clock / 9) * 8) : 0; box(g, pal.warm, x - 2 + sw, y - 28, 4, 4); box(g, pal.dark, x - 1 + Math.round(sw / 2), y - 38, 2, 10);
};
LOOKS.hourglass = (g, x, y, c) => {
  const pal = c.pal, on = done(c.ws, c.t), k = Math.floor(c.clock / 8) % 6;
  shadow(g, x, y, 30); box(g, pal.dark, x - 12, y - 4, 24, 4); box(g, pal.dark, x - 12, y - 40, 24, 4);
  box(g, [150, 210, 230, 190], x - 9, y - 36, 18, 6); box(g, [150, 210, 230, 190], x - 6, y - 30, 12, 6); box(g, [150, 210, 230, 190], x - 2, y - 24, 4, 4);
  box(g, [150, 210, 230, 190], x - 6, y - 20, 12, 6); box(g, [150, 210, 230, 190], x - 9, y - 14, 18, 10);
  box(g, pal.warm, x - 6, y - 8, 12, 4); box(g, pal.warm, x - 3, y - 12, 6, 4); box(g, pal.warm, x - 1, y - 26 + (k % 3) * 2, 2, 3);
  if (on) box(g, pal.glow, x - 4, y - 46 - Math.round(Math.sin(c.clock / 10) * 2), 8, 3);
};
LOOKS.spring = (g, x, y, c) => {
  const pal = c.pal; shadow(g, x, y, 28);
  for (let i = 0; i < 6; i++) { box(g, i % 2 ? pal.light : pal.mid, x - 12 + (i % 2) * 2, y - 4 - i * 4, 24 - (i % 2) * 4, 3); }
  box(g, pal.glow, x - 1, y - 32 - Math.round(Math.abs(Math.sin(c.clock / 18)) * 3), 3, 3);
};
LOOKS.gear = (g, x, y, c) => {
  const pal = c.pal, a = c.clock / 40, on = done(c.ws, c.t);
  shadow(g, x, y, 30); box(g, pal.warm, x - 10, y - 24, 20, 20); box(g, pal.dark, x - 4, y - 18, 8, 8);
  for (let k = 0; k < 4; k++) { const q = a + k * Math.PI / 2; box(g, pal.warm, x - 2 + Math.round(Math.cos(q) * 14), y - 15 + Math.round(Math.sin(q) * 14), 4, 4); }
  if (on) box(g, pal.glow, x - 3, y - 34, 6, 3);
};
LOOKS.letter = (g, x, y, c) => { shadow(g, x, y, 22); box(g, c.pal.light, x - 9, y - 12 + Math.round(Math.sin(c.clock / 17) * 1), 18, 12); box(g, [90, 130, 220], x - 2, y - 8, 4, 4); box(g, c.pal.dark, x - 9, y - 12, 18, 2); };
LOOKS.banner = (g, x, y, c) => { const w = Math.round(Math.sin(c.clock / 12) * 2); shadow(g, x, y, 22); box(g, c.pal.dark, x - 1, y - 40, 3, 40); box(g, c.pal.ink, x + 2, y - 38, 16 + w, 18); box(g, c.pal.light, x + 7, y - 33, 6, 8); box(g, c.pal.light, x + 5, y - 27, 10, 3); };
LOOKS.pole = (g, x, y, c) => {
  const on = done(c.ws, c.t), w = on ? Math.round(Math.sin(c.clock / 10) * 3) : 0;
  shadow(g, x, y, 30); box(g, c.pal.dark, x - 8, y - 6, 16, 6); box(g, c.pal.mid, x - 2, y - 74, 4, 70); box(g, c.pal.light, x - 2, y - 74, 2, 70); box(g, c.pal.warm, x - 3, y - 78, 6, 5);
  if (on) { box(g, c.pal.ink, x + 2, y - 72, 28 + w, 22); box(g, c.pal.light, x + 12, y - 66, 8, 10); box(g, c.pal.light, x + 10, y - 58, 12, 3); }
};
LOOKS.token = (g, x, y, c) => { shadow(g, x, y, 20); box(g, c.pal.dark, x - 7, y - 10, 14, 10); box(g, c.pal.warm, x - 5, y - 12, 10, 10); box(g, c.pal.ink, x - 2, y - 9, 4, 4); };
LOOKS.card = (g, x, y, c) => {
  shadow(g, x, y, 22); box(g, c.pal.dark, x - 2, y - 30, 4, 30); box(g, c.pal.light, x - 10, y - 38, 20, 16); box(g, c.pal.ink, x - 8, y - 36, 4, 4); box(g, c.pal.ink, x, y - 36, 4, 4); box(g, c.pal.ink, x - 4, y - 32, 4, 4); box(g, c.pal.ink, x + 4, y - 32, 4, 4);
};
LOOKS.step = (g, x, y, c) => { shadow(g, x, y, 28); box(g, c.pal.dark, x - 12, y - 6, 24, 6); box(g, (Math.floor(c.clock / 40) % 2 ? c.pal.light : c.pal.ink), x - 10, y - 10, 20, 6); box(g, c.pal.glow, x - 2, y - 9, 4, 3); };
LOOKS.throne = (g, x, y, c) => {
  const on = done(c.ws, c.t); shadow(g, x, y, 40);
  box(g, c.pal.dark, x - 14, y - 8, 28, 8); box(g, c.pal.mid, x - 10, y - 30, 20, 24); box(g, c.pal.light, x - 10, y - 30, 4, 24); box(g, c.pal.mid, x - 12, y - 44, 24, 16); box(g, c.pal.light, x - 12, y - 44, 24, 3);
  if (on) for (let k = 0; k < 4; k++) { const a = c.clock / 30 + k * 1.57; box(g, c.pal.glow, x + Math.cos(a) * 20 - 1, y - 30 + Math.sin(a) * 12 - 1, 3, 3); }
};
LOOKS.fuse = (g, x, y, c) => { shadow(g, x, y, 20); box(g, c.pal.dark, x - 3, y - 20, 6, 4); box(g, [170, 220, 230, 200], x - 4, y - 16, 8, 14); box(g, c.pal.warm, x - 1, y - 14 + (Math.floor(c.clock / 6) % 3), 2, 8); box(g, c.pal.dark, x - 4, y - 3, 8, 3); };
LOOKS.cabinet = (g, x, y, c) => {
  const on = done(c.ws, c.t); shadow(g, x, y, 44);
  box(g, c.pal.dark, x - 16, y - 8, 32, 8); box(g, c.pal.mid, x - 14, y - 48, 28, 42); box(g, c.pal.light, x - 14, y - 48, 4, 42); box(g, c.pal.ink, x - 8, y - 42, 16, 12);
  for (let k = 0; k < 3; k++) box(g, on ? c.pal.glow : c.pal.dark, x - 8 + k * 6, y - 26, 4, 4);
  if (on) box(g, c.pal.glow, x - 6, y - 40 + (Math.floor(c.clock / 10) % 3) * 2, 12, 2);
};
LOOKS.mast = (g, x, y, c) => {
  const on = done(c.ws, c.t); shadow(g, x, y, 34); box(g, c.pal.dark, x - 8, y - 8, 16, 8); box(g, c.pal.mid, x - 3, y - (on ? 110 : 30), 6, on ? 104 : 24);
  if (on) { for (let k = 0; k < 5; k++) box(g, c.pal.light, x - 8 + (k % 2) * 8, y - 100 + k * 18, 8, 2); const a = Math.floor(c.clock / 12) % 4; box(g, c.pal.glow, x - 6 + a * 3, y - 116, 6, 4); }
};
LOOKS.chip = (g, x, y, c) => { shadow(g, x, y, 26); box(g, c.pal.ink, x - 10, y - 16, 20, 14); box(g, c.pal.mid, x - 8, y - 14, 16, 10); for (let k = 0; k < 4; k++) { box(g, c.pal.warm, x - 12, y - 14 + k * 3, 3, 2); box(g, c.pal.warm, x + 9, y - 14 + k * 3, 3, 2); } box(g, c.pal.glow, x - 2, y - 10, 4, 3); };
LOOKS.seg = (g, x, y, c) => { shadow(g, x, y, 36); box(g, c.pal.dark, x - 16, y - 10, 32, 10); box(g, c.pal.mid, x - 14, y - 12, 28, 8); box(g, c.pal.light, x - 14, y - 12, 28, 2); for (let k = 0; k < 3; k++) box(g, c.pal.ink, x - 8 + k * 8, y - 8, 3, 3); };
LOOKS.fin = (g, x, y, c) => { shadow(g, x, y, 22); for (let k = 0; k < 4; k++) { box(g, k % 2 ? c.pal.warm : [200, 130, 70], x - 8 + k * 4, y - 22, 3, 22); } box(g, c.pal.dark, x - 10, y - 3, 20, 3); };
LOOKS.packet = (g, x, y, c) => { shadow(g, x, y, 22); box(g, c.pal.mid, x - 8, y - 16, 16, 14); box(g, c.pal.light, x - 8, y - 16, 16, 3); box(g, c.pal.glow, x - 2 + (Math.floor(c.clock / 20) % 2) * 3, y - 10, 3, 3); };
LOOKS.door = (g, x, y, c) => { box(g, c.pal.dark, x - 12, y - 3, 24, 3); box(g, done(c.ws, c.t) ? c.pal.mid : c.pal.glow, x - 9, y - 3, 18, 3); };
LOOKS.cache = (g, x, y, c) => (done(c.ws, c.t) ? LOOKS.chest(g, x, y, c) : LOOKS.chest(g, x, y, { ...c, ws: { qk: { done: {} } } }));

const PEOPLE = new Set(['npc']);

/** What a thing looks like: its own `look`, or a default for its kind. */
function drawThing(g, def, ws, t, x, y, clock, i) {
  const pal = def.pal, c = { pal, ws, t, clock, i, rune: def.rune ?? [[230, 240, 255], [255, 150, 60], [190, 130, 255], [90, 160, 255]] };
  if (t.kind === 'npc' || PEOPLE.has(t.look)) return figure(g, x, y, pal, def.people?.[t.look] ?? def.people?.npc ?? {}, clock, i);
  const draw = def.looks?.[t.look] ?? LOOKS[t.look] ?? LOOKS[t.kind === 'read' ? 'tablet' : t.kind === 'rite' ? 'lamp' : t.kind === 'pillar' ? 'pillar' : t.kind === 'trial' ? 'trial' : 'chest'];
  c.done = done(ws, t);
  draw(g, x, y, c);
}

// ---- creatures ----

function drawMob(g, def, m, x, y, clock) {
  const pal = def.pal, t = clock + m.t, k = m.kind;
  if (k === 'lurker') {
    const alert = m.s === 'stalk', b = Math.round(Math.sin(t / 8) * 2);
    shadow(g, x, y, 40); box(g, dk(pal.mid, 0.5), x - 18, y - 22 + b, 36, 22); box(g, pal.mid, x - 15, y - 26 + b, 30, 16);
    box(g, alert ? [255, 80, 70] : pal.glow, x - 9, y - 20 + b, 5, 5); box(g, alert ? [255, 80, 70] : pal.glow, x + 4, y - 20 + b, 5, 5);
    for (let i = 0; i < 4; i++) box(g, pal.light, x - 12 + i * 8, y - 6 + b, 4, 6 + (alert ? 3 : 0));
  } else if (k === 'charger') {
    const wind = m.s === 'wind', lunge = m.s === 'lunge', rest = m.s === 'rest', sx = wind ? Math.round(Math.sin(t) * 2) : 0;
    shadow(g, x, y, 54); box(g, dk(pal.mid, 0.55), x - 26 + sx, y - 24, 52, 24); box(g, pal.mid, x - 22 + sx, y - 30, 44, 16);
    box(g, pal.light, x - 30 + sx, y - 26, 6, 10); box(g, pal.light, x + 24 + sx, y - 26, 6, 10);
    box(g, wind || lunge ? [255, 90, 60] : pal.glow, x - 10 + sx, y - 24, 6, 6); box(g, wind || lunge ? [255, 90, 60] : pal.glow, x + 4 + sx, y - 24, 6, 6);
    if (rest) { box(g, pal.light, x - 4, y - 42, 3, 3); box(g, pal.light, x + 4, y - 46, 3, 3); }
    if (wind && m.dx !== undefined) for (let i = 1; i <= 8; i++) box(g, [255, 80, 60, 150 - i * 10], x + m.dx * i * 14, y - 10 + m.dy * i * 14, 6, 6);
  } else if (k === 'orbiter') {
    const f = Math.floor(t / 4) % 4;
    shadow(g, x, y, 30); box(g, pal.glow, x - 8, y - 22, 16, 16); box(g, lt(pal.glow, 0.6), x - 4, y - 18, 8, 8);
    for (let i = 0; i < 4; i++) { const a = (f + i) * Math.PI / 2; box(g, pal.light, x + Math.round(Math.cos(a) * 14) - 2, y - 14 + Math.round(Math.sin(a) * 14) - 2, 4, 4); }
  } else if (k === 'spitter') {
    const aim = m.s === 'aim';
    shadow(g, x, y, 36); box(g, dk(pal.mid, 0.6), x - 14, y - 14, 28, 14); box(g, pal.mid, x - 10, y - 30, 20, 18);
    box(g, aim ? [255, 90, 60] : pal.glow, x - 4, y - 26, 8, 8); box(g, pal.dark, x - 3, y - 12, 6, 4);
    if (aim && m.dx !== undefined) for (let i = 1; i <= 6; i++) box(g, [255, 80, 60, 140 - i * 15], x + m.dx * i * 16, y - 18 + m.dy * i * 16, 4, 4);
  } else {
    const hop = Math.abs(Math.round(Math.sin(t / 10) * 3));
    shadow(g, x, y, 22); box(g, pal.light, x - 7, y - 12 - hop, 14, 10); box(g, pal.mid, x - 5, y - 16 - hop, 10, 6); box(g, pal.ink, x - 3, y - 14 - hop, 2, 2); box(g, pal.ink, x + 1, y - 14 - hop, 2, 2);
  }
}

// ---- the arena of a trial ----

function paintArena(g, def, ws, t, ax, ay, cx, cy, clock) {
  const r = t.r ?? 460, T = ws.qk?.tr?.id === t.id ? ws.qk.tr : null, pal = def.pal, cell = 24;
  const x0 = Math.max(ax - r - cell, cx), x1 = Math.min(ax + r + cell, cx + W), y0 = Math.max(ay - r - cell, cy), y1 = Math.min(ay + r + cell, cy + H);
  const dim = done(ws, t);
  for (let y = Math.floor(y0 / cell) * cell; y < y1; y += cell) {
    for (let x = Math.floor(x0 / cell) * cell; x < x1; x += cell) {
      const d = Math.hypot(x + cell / 2 - ax, y + cell / 2 - ay);
      if (d > r + 14) continue;
      const edge = d > r - cell, chk = ((x / cell + y / cell) & 1) === 0;
      box(g, edge ? pal.dark : mix(chk ? pal.mid : dk(pal.mid, 0.88), pal.ink, dim ? 0.25 : 0.0), x - cx, y - cy, cell, cell);
      if (edge && ((x / cell + y / cell) % 3 === 0)) box(g, pal.light, x - cx + 6, y - cy + 6, 12, 12);
    }
  }
  // the middle: a rune ring, and the core when it rises
  for (let a = 0; a < 24; a++) { const th = a * Math.PI / 12; box(g, T ? pal.glow : dk(pal.glow, 0.5), ax - cx + Math.cos(th) * 70 - 3, ay - cy + Math.sin(th) * 70 - 3, 6, 6); }
  if (T) {
    const waves = (t.waves ?? def.waveCount?.(t)) ?? 0;
    const txt = T.phase === 'core' ? `HOLD THE CORE  ${Math.round(Math.min(1, T.core / (t.hold ?? 140)) * 100)}%` : `WAVE ${Math.min(T.wave + 1, waves || 99)}${waves ? ` OF ${waves}` : ''}`;
    const tw = textWidth(txt);
    box(g, [10, 8, 14, 200], ax - cx - tw / 2 - 5, ay - cy - r - 24, tw + 10, 14);
    g.text(txt, ax - cx - tw / 2, ay - cy - r - 21, 1, rgb(255, 240, 200));
    if (T.phase === 'core') {
      const pulse = Math.floor(clock / 5) % 3, s = 14 + pulse * 2;
      box(g, [...pal.glow, 70], ax - cx - s * 2, ay - cy - s * 2, s * 4, s * 4);
      box(g, pal.glow, ax - cx - s, ay - cy - s, s * 2, s * 2); box(g, lt(pal.glow, 0.7), ax - cx - s / 2, ay - cy - s / 2, s, s);
      box(g, [10, 8, 14, 200], ax - cx - 30, ay - cy + 36, 60, 7); box(g, pal.warm, ax - cx - 29, ay - cy + 37, 58 * Math.min(1, T.core / (t.hold ?? 140)), 5);
    }
  }
}

const ring = (g, col, x, y, r, step = 6) => {
  const n = Math.max(12, Math.round(Math.PI * 2 * r / step));
  for (let i = 0; i < n; i++) { const a = i * Math.PI * 2 / n; box(g, col, x + Math.cos(a) * r - step / 2, y + Math.sin(a) * r - step / 2, step, step); }
};

function paintHazards(g, def, T, cx, cy, clock) {
  const warnC = [255, 170, 60], hotC = [255, 70, 60];
  for (const h of T.hz) {
    if (h.k === 'c') {
      const wait = h.age < h.w, k = Math.min(1, h.age / h.w), x = h.x - cx, y = h.y - cy;
      if (!h.x && !h.y) continue;
      if (wait) { ring(g, warnC.concat([140]), x, y, h.r, 6); const rr = h.r * k; if (rr > 8) ring(g, warnC.concat([60 + 120 * k]), x, y, rr, 6); }
      else for (let yy = -h.r; yy <= h.r; yy += 8) for (let xx = -h.r; xx <= h.r; xx += 8) if (xx * xx + yy * yy <= h.r * h.r) box(g, hotC.concat([(clock + xx + yy) % 16 < 8 ? 230 : 190]), x + xx - 4, y + yy - 4, 8, 8);
    } else if (h.k === 'ring') {
      const x = h.x - cx, y = h.y - cy;
      if (h.age < h.w) { // the gap shows in the floor while it gathers
        const r = T.r - 10, n = 40;
        for (let i = 0; i < n; i++) { const a = i * Math.PI * 2 / n - Math.PI; if (Math.abs(Math.atan2(Math.sin(a - h.g), Math.cos(a - h.g))) < h.gap / 2) box(g, [120, 255, 160, 150], x + Math.cos(a) * r - 6, y + Math.sin(a) * r - 6, 12, 12); else box(g, warnC.concat([110]), x + Math.cos(a) * r - 3, y + Math.sin(a) * r - 3, 6, 6); }
        continue;
      }
      const rad = (h.age - h.w) * h.v + 24, n = Math.max(24, Math.round(rad * 0.9));
      for (let i = 0; i < n; i++) { const a = i * Math.PI * 2 / n - Math.PI; if (Math.abs(Math.atan2(Math.sin(a - h.g), Math.cos(a - h.g))) < h.gap / 2) continue; box(g, hotC, x + Math.cos(a) * rad - 6, y + Math.sin(a) * rad - 6, 12, 12); }
    } else if (h.k === 'beam') {
      const wait = h.age < h.w, a = h.a0 + h.om * Math.max(0, h.age - h.w), x = h.x - cx, y = h.y - cy;
      for (let d = 30; d < T.r + 40; d += 10) box(g, wait ? warnC.concat([150]) : hotC, x + Math.cos(a) * d - (wait ? 2 : 6), y + Math.sin(a) * d - (wait ? 2 : 6), wait ? 4 : 12, wait ? 4 : 12);
    } else if (h.k === 'lane') {
      const wait = h.age < h.w, live = !wait, col = live ? hotC.concat([210]) : warnC.concat([70 + 90 * Math.min(1, h.age / h.w)]);
      if (h.ax) box(g, col, h.p - cx - 36, T.cy - cy - T.r, 72, T.r * 2); else box(g, col, T.cx - cx - T.r, h.p - cy - 36, T.r * 2, 72);
    } else if (h.k === 'orb') {
      const x = h.x - cx, y = h.y - cy, f = Math.floor(clock / 4) % 2;
      box(g, hotC.concat([80]), x - 26, y - 26, 52, 52); box(g, hotC, x - 14 - f, y - 14 - f, 28 + f * 2, 28 + f * 2); box(g, [255, 230, 160], x - 6, y - 6, 12, 12);
    }
  }
}

/** The sprites to sort in with the crew, for a planet that runs on the quest kit. */
export function standingQuest(name, g, ws, cx, cy, clock, viewer) {
  const def = DEFS[name];
  if (!def?.spec || !ws.qk) return [];
  const out = [], pos = ensure(def, ws), d = qk(ws);
  def.things.forEach((t, i) => {
    const [x, y] = pos[t.id];
    if (t.kind === 'trial') {
      if (x + (t.r ?? 460) + 60 < cx || x - (t.r ?? 460) - 60 > cx + W || y + (t.r ?? 460) + 60 < cy || y - (t.r ?? 460) - 60 > cy + H) return;
      out.push({ id: `qa ${t.id}`, y: -1e9 + i, draw: () => paintArena(g, def, ws, t, x, y, cx, cy, clock) });
    } else if (x < cx - 90 || x > cx + W + 90 || y < cy - 30 || y > cy + H + 150) return;
    if (t.hidden?.(ws) || (d.done[t.id] && t.kind === 'cache' && t.look === 'relic')) return;
    out.push({
      id: `qt ${t.id}`, y,
      draw: () => {
        drawThing(g, def, ws, t, Math.round(x - cx), Math.round(y - cy), clock, i);
        if (viewer && Math.hypot(viewer.x - x, viewer.y - y) < 170 && (t.kind === 'npc' || (!d.done[t.id] && t.kind !== 'trial'))) {
          const ready = isReady(ws, t) && (t.kind !== 'pillar' || nextPillar(def, ws, t.group)?.id !== undefined);
          const text = t.name ?? '', w = textWidth(text);
          if (text) { box(g, [16, 10, 20, 190], Math.round(x - cx - w / 2 - 4), Math.round(y - cy - 84), w + 8, 13); g.text(text, Math.round(x - cx - w / 2), Math.round(y - cy - 81), 1, ready ? rgb(255, 235, 170) : rgb(170, 170, 180)); }
        }
        const T = ws.qk.tr;
        if (T && t.kind === 'trial' && T.id === t.id) paintHazards(g, def, T, cx, cy, clock);
      },
    });
  });
  for (const m of Object.values(d.mob)) {
    if (m.x < cx - 90 || m.x > cx + W + 90 || m.y < cy - 30 || m.y > cy + H + 90) continue;
    out.push({ id: `qm ${m.id}`, y: m.y, draw: () => drawMob(g, def, m, Math.round(m.x - cx), Math.round(m.y - cy), clock) });
  }
  for (const s of d.shots) out.push({ id: `qs ${s.x | 0}`, y: s.y, draw: () => { box(g, [255, 120, 70, 120], Math.round(s.x - cx) - 8, Math.round(s.y - cy) - 18, 16, 16); box(g, [255, 220, 160], Math.round(s.x - cx) - 4, Math.round(s.y - cy) - 14, 8, 8); } });
  return out;
}
