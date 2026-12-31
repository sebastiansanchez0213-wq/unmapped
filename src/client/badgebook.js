// THE BADGE BOOK (web only): an open book with every badge on the left page and the one you point at on the right.
// Opened from the BADGES tab. Square pixels only.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { BADGES } from '../sim/badges.js';
import { label } from '../sim/starchart.js';
import { drawText, textWidth } from './pixeltext.js';
import { sfx } from './audio.js';
import { NEWS } from './newworlds.js';

// an 11 by 11 picture for each, in the order of BADGES; a letter is a colour
const INK = { w: '#f2ead6', k: '#262030', s: '#a8a4b8', y: '#f0c858', o: '#d8923e', n: '#8a5638', f: '#ec8c94', d: '#a84a5c', r: '#e05048', g: '#74c878', e: '#3a7a52', c: '#86d4e4', b: '#4a86b8', t: '#58a89c', a: '#2e6a6c' };
const EMBLEMS = [
  '...........|.....y.....|...yyyyy...|.yyyyyyyyy.|.ooyyyyynn.|.ooooynnnn.|.oooonnnnn.|.oooonnnnn.|...oonnn...|.....n.....|...........', // the practice cube
  '....www....|..wwwwww...|.wwwwwwwww.|wwwwwwwwwww|.sssssssss.|.....yyy...|....yyy....|...yyyyy...|.....yy....|....yy.....|....y......', // a cloud and its bolt
  '..ff...ff..|.ffff.ffff.|fwwffffffff|fwfffffffff|fffffffffff|ffffffffffd|.fffffffdd.|..fffffdd..|...fffdd...|....fdd....|.....d.....', // the heart
  '.sssssssss.|swwwwwwwwws|skkkkkkkkks|skkkgkkkkks|skkkgkkkkks|sggkggkgggs|skkgkggkkks|skkkkkgkkks|skkkkkkkkks|.sssssssss.|...s...s...', // the pacemaker
  '...........|...wwwwwwww|...wwwwwwww|...w......w|...w......w|...w......w|...w......w|.www....www|wwww...wwww|wws....wws.|...........', // the song
  '.w..w.w..w.|.ww.w.w.ww.|..wwwwwww..|...fffff...|...ddddd...|....fffff..|....ddddd..|...fffff...|..ddddd....|..ffff.....|...........', // four hooks on a stalk
  '..g.....g..|...g...g...|....eee....|.g.ggkgg.g.|..gggkggg..|g.ggwkwgg.g|.ggggkgggg.|..gggkggg..|.g.ggkgg.g.|g...gkg...g|...........', // the bug
  '....nnn....|...nnnnn...|y..syyys..y|.y.sywys.y.|...sywys...|y..syyys..y|...sssss...|....www....|....bbb....|...wwwww...|...bbbbb...', // the great light
  'wwwwwwwwwww|swwswwwswws|.ww..w..ww.|.ww..w..ww.|..w.....w..|.....c.....|....ccc....|...ccwcc...|...cwwcc...|....ccc....|...........', // fangs over a soul
  '...kkkkk...|..kkkwkkk..|.kkkkwkkkk.|yyyyyyyyyyy|..ttttttt..|..ttttttt..|..attttta..|.t.t.t.t.t.|t..t.a.t..t|t.a..t..a.t|..t.....t..', // the captain: his hat and his arms
  '..ooooooo..|.owwwwwwwo.|owwwwwwwwwo|owwkkwkkwwo|owwkkwkkwwo|owwkkwkkwwo|owwkkwkkwwo|owwkkwkkwwo|owwwwwwwwwo|.owwwwwwwo.|..ooooooo..', // a clock that stands still
  '...........|c....c....c|c....c....c|cc..ccc..cc|ccc.cwc.ccc|cwcccwcccwc|cwccccccccc|bbbbbbbbbbb|yyyyyyyyyyy|oyyoyyyoyyo|...........', // the cold crown
  'nnnnnnnnnnn|ooooooooooo|.w...w...w.|.w...w...w.|.w.......w.|.....w.....|...........|.w.......w.|.w..nnn..w.|..n.nnn.n..|...nnnnn...', // cut strings
].map(s => s.split('|'));
const inside = (p, x, y, w, h) => p.x >= x && p.x < x + w && p.y >= y && p.y < y + h;
const CLOSE = [W - 118, 56, 30, 30];
const cell = i => [90 + (i % 3) * 122, 100 + Math.floor(i / 3) * 93, 116, 91];

/** One badge, 17 by 19 dots: a stepped shield with its picture, or its dark shape if not yet won. */
export function medal(ctx, i, x, y, px, colours, won) {
  const [main] = colours, rgb = (c, k) => `rgb(${c.map(v => Math.min(255, Math.trunc(v * k))).join(',')})`;
  const fill = (cx, cy, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x + cx * px), Math.round(y + cy * px), w * px, h * px); };
  const rows = [2, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 5, 7]; // how far each row steps in
  rows.forEach((n, row) => fill(n, row, 17 - n * 2, 1, won ? (row < 9 ? '#f3cf62' : '#c8923e') : '#8c7f68'));
  const lum = main[0] * 0.3 + main[1] * 0.6 + main[2] * 0.1, k = lum > 130 ? 72 / lum : 0.75; // (pale planets are darkened, so that the picture reads)
  rows.slice(1, -1).forEach((n, r) => fill(n + 1, r + 1, 15 - n * 2, 1, won ? rgb(main, r < 1 ? k * 1.35 : r > 10 ? k * 0.8 : k) : '#b8ab90'));
  EMBLEMS[i].forEach((line, r) => [...line].forEach((c, q) => { if (c !== '.') fill(3 + q, 3 + r, 1, 1, won ? INK[c] : '#94876e'); }));
}
export class BadgeBook {
  constructor(styles) {
    this.styles = styles; // planet -> [main, second, trim]
    this.up = false;
    this.at = 0;
  }

  look(badge) { return badge.colours ?? this.styles[badge.planet] ?? NEWS[badge.planet].menu; }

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
    text('BADGE BOOK', 92, 68, 3, '#4a2d20');
    text(`${won.filter(Boolean).length} OF ${BADGES.length}`, 300, 76, 1, '#7a5a44');
    BADGES.forEach((badge, i) => {
      const [x, y, w, h] = cell(i);
      if (i === this.at) fill(x, y, w, h, 'rgba(120,80,40,0.18)');
      medal(ctx, i, x + w / 2 - 34, y + 2, 4, this.look(badge), won[i]);
      middle(won[i] ? badge.name : badge.planet.toUpperCase(), x + w / 2, y + 81, 1, won[i] ? '#4a2d20' : '#8c7f68');
    });

    const badge = BADGES[this.at], cx = W * 3 / 4 - 16;
    medal(ctx, this.at, cx - 68, 88, 8, this.look(badge), won[this.at]);
    middle(badge.name, cx, 250, 3, '#4a2d20');
    middle(`${badge.planet.toUpperCase()}  -  ${label(badge.planet)}`, cx, 288, 1, '#7a5a44');
    middle(badge.foe, cx, 320, 2, '#9a2c2c');
    middle(won[this.at] ? 'YOURS' : 'TO WIN IT:', cx, 368, 2, won[this.at] ? '#2f7a3a' : '#4a2d20');
    if (!won[this.at]) middle(badge.how, cx, 394, 1, '#4a2d20');
    middle('POINT OR USE THE ARROWS    ESC CLOSES', cx, H - 82, 1, '#8c7f68');
    const [x, y, w, h] = CLOSE;
    fill(x, y, w, h, '#9a2c2c');
    middle('X', x + w / 2, y + 8, 2, '#fff');
  }
}
