// The Spark King on screen (sim/sparkking.js): the marked ground, the great sparkbot on its four gold strings, and
// the warning before you are pulled back to Primer. Square pixels only.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as K from '../sim/sparkking.js';
import { G, rgb } from './g.js';
import { sprite } from './planetdraw.js';
import { textWidth } from './pixeltext.js';

// a outline, b iron, c light, d shade, e face plate, f red eye, g gold, h spark
const PAL = [[16, 12, 20], [104, 108, 124], [170, 176, 192], [66, 68, 84], [36, 20, 28], [255, 70, 62], [255, 204, 64], [255, 250, 180]].map(c => rgb(...c));
const KING = [
  '..........g..g..g..........',
  '..........gg.g.gg..........',
  '..........ggggggg..........',
  '............aha............',
  '.....aaaaaaaaaaaaaaaaa.....',
  '.....accccccccccccbbda.....',
  '.....acaaaaaaaaaaaaada.....',
  '.....acaeeeeeeeeeeeada.....',
  '.....acaeffeeeeeffeada.....',
  '.....acaeffeeeeeffeada.....',
  '.....abaeeeeeeeeeeeada.....',
  '.....abaeehehehehehada.....',
  '.....abaaaaaaaaaaaaada.....',
  '.....addddddddddddddda.....',
  '..aaaaaaaaaaaaaaaaaaaaaaa..',
  '.accaaabbbbbbbbbbbbbaaacca.',
  'acbbaabbbbbgggggbbbbbaabbda',
  'acbdaabbbbggghgggbbbbaacbda',
  'acbdaabbbbbgggggbbbbbaacbda',
  'aaaaaabbbbbbbbbbbbbbbaaaaaa',
  'a.a.aaddddddddddddddaaa.a.a',
  '.....aaaaaaaaaaaaaaaaa.....',
  '......abba.......abba......',
  '.....abbbba.....abbbba.....',
  '.....aaaaaa.....aaaaaa.....',
];
const PX = 6;
// where the four strings are tied, from the middle of its feet
const TIES = [[-66, -52], [-34, -126], [34, -126], [66, -52]];

export function drawKingGround(g, k, cx, cy, clock) {
  const box = (x, y, w, h, colour) => { g.color(...colour); g.fill(Math.round(x - cx), Math.round(y - cy), Math.round(w), Math.round(h)); };
  const { x0, x1, y0, y1 } = K.ARENA;
  // the yard, ringed in gold studs
  for (let x = x0; x <= x1; x += 40) { box(x - 5, y0 - 5, 10, 10, [255, 204, 64]); box(x - 5, y1 - 5, 10, 10, [255, 204, 64]); }
  for (let y = y0; y <= y1; y += 40) { box(x0 - 5, y - 5, 10, 10, [255, 204, 64]); box(x1 - 5, y - 5, 10, 10, [255, 204, 64]); }
  const struck = k.t >= K.WARN, flash = Math.floor(clock / 6) % 2;
  const fill = struck ? [255, 232, 96, 235] : [230, 60, 50, flash ? 120 : 80];
  const edge = struck ? [255, 255, 230] : [255, 90, 70];
  const mark = (x, y, w, h) => {
    box(x, y, w, h, fill);
    box(x, y, w, 4, edge); box(x, y + h - 4, w, 4, edge); box(x, y, 4, h, edge); box(x + w - 4, y, 4, h, edge);
    if (struck) for (let n = 0; n < (w * h) / 2600; n++) box(x + ((n * 67 + clock * 13) % (w - 8)), y + ((n * 41 + clock * 7) % (h - 8)), 6, 6, [255, 255, 255]);
  };
  if (k.s === 'charge' && k.lane) mark(x0, k.lane.y - K.LANE, x1 - x0, K.LANE * 2);
  if (k.s === 'sparks') for (const m of k.marks) mark(m.x - K.SPOT, m.y - K.SPOT, K.SPOT * 2, K.SPOT * 2);
  if (k.s === 'cross') for (const m of k.marks) { mark(x0, m.y - K.SPOT, x1 - x0, K.SPOT * 2); mark(m.x - K.SPOT, y0, K.SPOT * 2, y1 - y0); }
}

/** The King itself, as a thing standing on the ground (drawn in order with everyone else). */
export function kingStanding(g, k, cx, cy, clock) {
  return {
    id: 'sparkking',
    y: k.y + 10,
    draw() {
      const dying = k.s === 'dying', spent = k.s === 'spent';
      const shake = k.s === 'wake' || dying ? ((clock % 4) < 2 ? 4 : -4) : 0;
      const x = Math.round(k.x - cx) + shake;
      const lift = spent || dying ? 0 : k.s === 'charge' ? 8 : 26 + Math.round(Math.sin(clock * 0.07) * 3) * 3;
      const y = Math.round(k.y - cy) + 24 - lift;
      g.color(0, 0, 0, 80); g.fill(x - 66, Math.round(k.y - cy) + 18, 132, 12);
      // the strings go up out of sight: the cut ones hang loose
      TIES.forEach(([tx, ty], i) => {
        const gone = i < k.cuts;
        const top = y + ty;
        if (gone) {
          for (let n = 0; n < 6; n++) { g.color(255, 204, 64, 220); g.fill(x + tx + Math.round(Math.sin(clock * 0.05 + n + i) * 2) * 3, top + n * 9, 4, 9); }
          return;
        }
        for (let sy = -20; sy < top; sy += 12) {
          const lean = Math.round((top - sy) / 90) * (tx < 0 ? -3 : 3);
          g.color(255, 204, 64); g.fill(x + tx + lean, sy, 4, 12);
          g.color(255, 245, 190); g.fill(x + tx + lean, sy + (clock + i * 5) % 12, 4, 3);
        }
      });
      sprite(g, dying ? KING.slice(0, Math.max(6, KING.length - Math.floor(k.t / 8))) : KING, PAL, x, y, PX);
      if (spent) {
        g.color(255, 255, 255);
        for (let n = 0; n < 3; n++) g.fill(x - 30 + n * 28, y - 172 - (Math.floor(clock / 8 + n) % 3) * 6, 8, 8);
        g.shadowed('E: CUT A STRING', x - textWidth('E: CUT A STRING') / 2, y + 8, 1, rgb(255, 232, 140));
      } else if (!dying) { // crackling
        for (let n = 0; n < 6; n++) { g.color(255, 250, 180); g.fill(x - 80 + ((clock * 9 + n * 53) % 160), y - 120 + ((clock * 5 + n * 31) % 100), 5, 5); }
      }
    },
  };
}

/** Over whatever screen you are on: you are about to be pulled back. */
export function drawRecall(ctx, state) {
  const r = state.recall;
  if (!r) return;
  const g = new G(ctx);
  const say = (text, y, scale, ink) => g.shadowed(text, Math.round((W - textWidth(text, scale)) / 2), y, scale, ink);
  g.color(12, 8, 16, 225); g.fill(0, H / 2 - 62, W, 124);
  g.color(255, 204, 64); g.fill(0, H / 2 - 62, W, 4); g.fill(0, H / 2 + 58, W, 4);
  say('PIP: COME BACK TO PRIMER!', H / 2 - 40, 3, rgb(255, 236, 170));
  say('SOMETHING WITH GOLD STRINGS HAS GOT INTO MY SCHOOL', H / 2 - 4, 1, '#fff');
  say(`PULLING YOU BACK IN ${Math.ceil((K.RECALL - r.t) / 50)}`, H / 2 + 22, 2, rgb(255, 120, 100));
}
