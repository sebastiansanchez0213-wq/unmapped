// THE BADGE BOOK (web only): an open book with every badge on the left page and the one you point at on the right.
// Opened from the BADGES tab. Square pixels only.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { BADGES } from '../sim/badges.js';
import { label } from '../sim/starchart.js';
import { drawText, textWidth } from './pixeltext.js';
import { sfx } from './audio.js';

// a 7 by 7 emblem for each, in the order of BADGES
const EMBLEMS = [
  '.##.##.#######################.#####...###.....#.', // heart
  '...#.....###.....#.....###....###....#####.#####.', // king
  '....##....##....##....#####....##....##....##....', // bolt
  '#######.#.#.#..#.#.#...#.#....#.#................', // fangs
  '.#####.#######.#.#.#..#####..#.#.#.#..#..##.#.#.#', // the captain: his hat, his face and his arms
  '#######.#...#...#.#.....#.....#.#...#...#.#######', // hourglass
  '#..#..#.#.#.#...#.#.....#.....#.#...#...#........', // cut strings
  '#.....##.#.#.#######...###....###....###...#####.', // four hooks on a stalk
];

const inside = (p, x, y, w, h) => p.x >= x && p.x < x + w && p.y >= y && p.y < y + h;
const CLOSE = [W - 118, 56, 30, 30];
const cell = i => [92 + (i % 3) * 122, 112 + Math.floor(i / 3) * 76, 112, 70];

/** One badge: a stepped shield with its emblem, or its dark shape if not yet won. */
export function medal(ctx, i, x, y, px, colours, won) {
  const [main, , trim] = colours;
  const fill = (cx, cy, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x + cx * px), Math.round(y + cy * px), w * px, h * px); };
  const rgb = c => `rgb(${c.join(',')})`;
  const edge = won ? '#f3cf62' : '#8c7f68', face = won ? rgb(main.map(v => Math.trunc(v * 0.75))) : '#b8ab90';
  // [indent, row]: a square-shouldered shield
  const rows = [2, 1, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 4];
  rows.forEach((indent, row) => fill(indent, row, 13 - indent * 2, 1, edge));
  rows.slice(1, -1).forEach((indent, k) => fill(indent + 1, k + 1, 11 - indent * 2, 1, face));
  const ink = won ? rgb(trim) : '#8c7f68';
  const bits = EMBLEMS[i];
  for (let k = 0; k < 49; k++) if (bits[k] === '#') fill(3 + (k % 7), 2 + Math.floor(k / 7), 1, 1, ink);
  if (won) fill(2, 2, 1, 2, '#fff');
}

export class BadgeBook {
  constructor(styles) {
    this.styles = styles; // planet -> [main, second, trim]
    this.up = false;
    this.at = 0;
  }

  open() { this.up = true; sfx('open'); }

  update(input) {
    const move = (input.pressed.has('arrowright') || input.pressed.has('d') ? 1 : 0) - (input.pressed.has('arrowleft') || input.pressed.has('a') ? 1 : 0)
      + 3 * ((input.pressed.has('arrowdown') || input.pressed.has('s') ? 1 : 0) - (input.pressed.has('arrowup') || input.pressed.has('w') ? 1 : 0));
    if (move) { this.at = (this.at + move + BADGES.length) % BADGES.length; sfx('tip', 50); }
    const m = input.mouse;
    if (m.inside !== false) BADGES.forEach((_, i) => { if (inside(m, ...cell(i))) this.at = i; });
    if (input.pressed.has('escape') || input.clicks.some(c => inside(c, ...CLOSE))) { this.up = false; sfx('close'); }
  }

  draw(ctx, state) {
    const fill = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
    const text = (t, x, y, s, c) => drawText(ctx, t, Math.round(x), Math.round(y), s, c);
    const middle = (t, cx, y, s, c) => text(t, cx - textWidth(t, s) / 2, y, s, c);
    fill(0, 0, W, H, 'rgba(0,0,0,0.6)');
    fill(60, 46, W - 120, H - 92, '#5a2f22'); // the cover
    fill(72, 56, W / 2 - 76, H - 112, '#efe4c8'); // two pages
    fill(W / 2 + 4, 56, W / 2 - 76, H - 112, '#e8dcbd');
    fill(W / 2 - 4, 46, 8, H - 92, '#3d1f17');
    const won = BADGES.map(b => b.has(state));
    text('BADGE BOOK', 92, 72, 3, '#4a2d20');
    text(`${won.filter(Boolean).length} OF ${BADGES.length}`, 300, 80, 1, '#7a5a44');
    BADGES.forEach((badge, i) => {
      const [x, y, w, h] = cell(i);
      if (i === this.at) fill(x, y, w, h, 'rgba(120,80,40,0.18)');
      medal(ctx, i, x + w / 2 - 26, y + 4, 4, badge.colours ?? this.styles[badge.planet], won[i]);
      middle(won[i] ? badge.name : badge.planet.toUpperCase(), x + w / 2, y + 60, 1, won[i] ? '#4a2d20' : '#8c7f68');
    });

    const badge = BADGES[this.at], cx = W * 3 / 4 - 16;
    medal(ctx, this.at, cx - 65, 96, 10, badge.colours ?? this.styles[badge.planet], won[this.at]);
    middle(badge.name, cx, 250, 3, '#4a2d20');
    middle(`${badge.planet.toUpperCase()}  -  ${label(badge.planet)}`, cx, 288, 1, '#7a5a44');
    middle(`CAPTAIN: ${badge.captain}`, cx, 320, 2, '#9a2c2c');
    middle(won[this.at] ? 'YOURS' : 'TO WIN IT:', cx, 368, 2, won[this.at] ? '#2f7a3a' : '#4a2d20');
    if (!won[this.at]) middle(badge.how, cx, 394, 1, '#4a2d20');
    middle('POINT OR USE THE ARROWS    ESC CLOSES', cx, H - 82, 1, '#8c7f68');
    const [x, y, w, h] = CLOSE;
    fill(x, y, w, h, '#9a2c2c');
    middle('X', x + w / 2, y + 8, 2, '#fff');
  }
}
