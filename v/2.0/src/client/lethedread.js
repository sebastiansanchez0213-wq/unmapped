// What is wrong with Lethe: eyes in the velvet that shut when you come near, hands that come up out of it, writing
// nobody remembers writing, somebody's bare footprints following yours, and tall dark ones who stand far off, watch,
// and are not there when you get to them. Only to look at: it follows from where things are and the clock, nothing is
// saved, and none of it does any harm. Square pixels.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as L from '../sim/lethe.js';
import { hash } from '../sim/smallplanet.js';
import { rgb } from './g.js';
import { sprite } from './planetdraw.js';
import { textWidth } from './pixeltext.js';

const PALE = [rgb(214, 204, 200), rgb(150, 132, 140), rgb(20, 6, 12), rgb(250, 246, 236)];
const HAND = [
  ['.........', '.........', '...a.a...', '.a.a.a.a.', '.abababa.'],
  ['...a.a...', '.a.a.a.a.', '.a.a.a.a.', '.aaaaaaa.', '..aaaab..'],
  ['.a.a.a.a.', '.a.a.a.a.', 'a.aaaaaa.', '.aaaaaab.', '...aaab..'],
];
const SAID = ['YOU WERE HERE', 'DO NOT LOOK AWAY', 'WHO ARE YOU', 'IT KNOWS YOUR NAME', 'COME BACK TO BED', 'THERE WERE TWO OF YOU',
  'SHE IS STILL WAITING', 'COUNT YOUR FINGERS', 'THIS IS NOT YOUR HOUSE', 'YOU SAID THAT ALREADY'];

const keptOff = (x, y) => Math.hypot(x - L.PAD.x, y - L.PAD.y) < 260 || Math.hypot(x - L.SHRINE.x, y - L.SHRINE.y) < 260;

/** Calls f(i, j, x, y) for one place in each cell near the view that has something (as likely as `many`). */
function each(cx, cy, cell, seed, many, f) {
  for (let j = Math.floor((cy - 220) / cell); j <= Math.floor((cy + H + 220) / cell); j++) {
    for (let i = Math.floor((cx - 220) / cell); i <= Math.floor((cx + W + 220) / cell); i++) {
      if (hash(i, j, seed) > many) continue;
      const x = Math.round((i + 0.15 + hash(i, j, seed + 1) * 0.7) * cell), y = Math.round((j + 0.15 + hash(i, j, seed + 2) * 0.7) * cell);
      if (!keptOff(x, y)) f(i, j, x, y);
    }
  }
}

// where the one looking has been, for the prints that follow
const trail = [];
function followed(g, cx, cy, clock, viewer) {
  const last = trail[trail.length - 1];
  if (!last || clock < last.t || Math.hypot(viewer.x - last.x, viewer.y - last.y) > 400) { trail.length = 0; trail.push({ x: viewer.x, y: viewer.y, t: clock, side: 1 }); return; }
  const dx = viewer.x - last.x, dy = viewer.y - last.y, d = Math.hypot(dx, dy);
  if (d >= 34) trail.push({ x: viewer.x, y: viewer.y, t: clock, side: -last.side, ux: dx / d, uy: dy / d });
  while (trail.length > 40) trail.shift();
  for (const p of trail) {
    const age = clock - p.t;
    if (age < 90 || age > 600 || !p.ux) continue; // they appear a while after you have gone by
    const x = Math.round((p.x - p.uy * p.side * 9 - 30 * p.uy - cx) / 3) * 3, y = Math.round((p.y + p.ux * p.side * 9 + 30 * p.ux - cy) / 3) * 3;
    const alpha = Math.min(190, (600 - age) * 2, (age - 90) * 12), ax = Math.round(p.ux), ay = Math.round(p.uy);
    g.color(26, 0, 6, alpha);
    g.fill(x - 6, y - 6, 12, 12);
    g.fill(x - 3 - ax * 9, y - 3 - ay * 9, 9, 9);
    for (let k = -2; k <= 1; k++) g.fill(x + ax * 12 - ay * k * 6, y + ay * 12 + ax * k * 6, 3, 3); // toes
  }
}

/** On the ground: under everything that stands. */
export function dreadGround(g, cx, cy, clock, viewer) {
  each(cx, cy, 330, 811, 0.55, (i, j, x, y) => { // eyes: open while you keep your distance
    const d = viewer ? Math.hypot(x - viewer.x, y - viewer.y) : 999;
    const a = x - cx, b = y - cy, blink = Math.floor(clock / 5 + i * 31 + j * 17) % 47 === 0;
    const open = d > 190 && !blink;
    const look = viewer ? Math.sign(Math.round((viewer.x - x) / 90)) * 3 : 0, wide = hash(i, j, 814) > 0.7 ? 3 : 2;
    for (const side of [-1, 1]) {
      const ex = a + side * 12 * wide;
      g.color(40, 0, 10); g.fill(ex - 9 * wide, b - 3, 18 * wide, 6);
      if (!open) continue;
      g.color(40, 0, 10); g.fill(ex - 9 * wide, b - 6 * wide, 18 * wide, 12 * wide);
      g.color(236, 224, 206); g.fill(ex - 6 * wide, b - 3 * wide, 12 * wide, 6 * wide);
      g.color(16, 0, 4); g.fill(ex - 3 + look * wide, b - 3 * wide, 6, 6 * wide);
    }
  });
  each(cx, cy, 760, 821, 0.5, (i, j, x, y) => { // writing, a letter or two of it wrong each time you look
    const text = SAID[Math.floor(hash(i, j, 824) * SAID.length)], a = Math.round(x - cx - textWidth(text, 2) / 2), b = y - cy;
    const slip = Math.floor(clock / 140 + i * 3 + j) % 5 === 0 ? Math.floor(clock / 140) % text.length : -1;
    const shown = slip < 0 ? text : text.slice(0, slip) + ' ' + text.slice(slip + 1);
    g.label(shown, a + textWidth(text, 2) / 2, b, 2, rgb(232, 196, 196, 215));
  });
  if (viewer) followed(g, cx, cy, clock, viewer);
}

/** Things that stand: hands out of the ground, and the watchers. */
export function standingDread(g, cx, cy, clock, viewer, keep) {
  const out = [];
  each(cx, cy, 420, 831, 0.45, (i, j, x, y) => { // a hand: it comes up, feels about, goes under
    if (keep?.touches(x, y, 60, 60)) return;
    const at = (clock + Math.floor(hash(i, j, 834) * 600)) % 600;
    if (at > 330) return;
    const up = Math.min(1, at / 70, (330 - at) / 70), rows = HAND[at > 70 && at < 260 && Math.floor(clock / 24) % 3 === 0 ? 2 : 1];
    const show = Math.max(1, Math.round(rows.length * up)), art = up < 0.5 ? HAND[0] : rows.slice(0, show);
    out.push({ id: `hand ${i},${j}`, y, draw: () => {
      g.color(30, 0, 8, 150); g.fill(x - cx - 33, y - cy - 8, 66, 12);
      sprite(g, art, PALE, x - cx, y - cy, 8, hash(i, j, 835) > 0.5);
    } });
  });
  each(cx, cy, 900, 841, 0.7, (i, j, x, y) => { // a watcher
    const d = viewer ? Math.hypot(x - viewer.x, y - viewer.y) : 999;
    const alpha = Math.max(0, Math.min(1, (d - 230) / 130));
    if (alpha <= 0 || keep?.touches(x, y, 60, 190)) return;
    out.push({ id: `watcher ${i},${j}`, y, draw: () => {
      const a = x - cx, b = y - cy, tall = 150 + Math.floor(hash(i, j, 844) * 60);
      const tilt = Math.floor(clock / 190 + i + j) % 4 === 0 ? 12 : 0; // now and then its head goes over to one side
      const ink = (c, alphaOf = 1) => g.color(c[0], c[1], c[2], Math.round(255 * alpha * alphaOf));
      ink([8, 0, 4], 0.5); g.fill(a - 24, b - 6, 48, 9);
      ink([150, 36, 62], 0.8); // a thin sick light round it, so that it stands out of the dark
      for (const [x0, y0, w, h] of [[-15, -69, 12, 69], [3, -69, 12, 69], [-18, -tall + 27, 36, tall - 84], [-27, -tall + 33, 12, tall - 54], [15, -tall + 33, 12, tall - 42], [-15 + tilt, -tall - 9, 30, 42]]) g.fill(a + x0, b + y0, w, h);
      ink([10, 2, 8]);
      g.fill(a - 12, b - 66, 6, 66); g.fill(a + 6, b - 66, 6, 66); // legs
      g.fill(a - 15, b - tall + 30, 30, tall - 90); // body
      g.fill(a - 24, b - tall + 36, 6, tall - 60); g.fill(a + 18, b - tall + 36, 6, tall - 48); // arms, one too long
      g.fill(a - 12 + tilt, b - tall - 6, 24, 36); // head
      const look = viewer ? Math.sign(Math.round((viewer.x - x) / 120)) * 3 : 0;
      if (Math.floor(clock / 7 + i * 13) % 61) { ink([255, 250, 236]); g.fill(a - 6 + tilt + look, b - tall + 6, 3, 3); g.fill(a + 6 + tilt + look, b - tall + 6, 3, 3); }
    } });
  });
  return out;
}
