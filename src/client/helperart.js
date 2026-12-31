// The alien who comes with you, drawn in the place a crew member would be: (cx, cy) is the middle of a 60 px box.
// The Lusk and the Lacunari are the game's own pictures; Wisp, Ember and BOLT the robot are square pixels of their own.

import { frame } from './gameart.js';
import { sprite } from './planetdraw.js';
import { fig } from './dots.js';

const LUSK_W = 76, LUSK_H = 70; // one picture in assets/pip.png: row 0 faces right, row 1 left
let lusk = null;

// a outline, b body, c light, d shade, e white, f eye, g glow, h hot (BOLT's own letters are further down)
// Wisp: a thin torn skin of pale stuff that hangs in the air and curls over at the top. No face.
const WISP_PAL = { p: '#d4dccc', q: '#94bcb4', r: '#557c84', s: '#34505e' };
const WISP = [
  ['......ppp.....', '....ppppppq...', '...ppqqq.pqq..', '..ppq.....qr..', '..pqq....r....', '..pqqr........', '...pqqr.......', '...pqqqrr.....', '..ppq.qqqr....', '..pq...qqrr...', '.ppqq.qqqr....', '.pq.qqqqr.....', '....pqqqr.....', '...pq.qr.r....', '...q..qr..s...', '..r...r.......', '..s....s......', '.......s......'],
  ['.......ppp....', '.....ppppppq..', '....ppqqq.pq..', '...ppq....qr..', '...pqq....r...', '...pqqr.......', '...pqqr.......', '..pqqqrr......', '..pq.qqqr.....', '.ppq...qrr....', '.pqqq.qqr.....', '..pqqqqqr.....', '..pq.pqqr.....', '..q...qr.r....', '...q..r...s...', '...r.r........', '...s..s.......', '......s.......'],
];
// Ember (the Clotling): a outline, b body, c light, d shade, e white, f eye, g glow, h hot
const EMBER_PAL = ['#3a0c14', '#d8465a', '#ff8c7c', '#8c1c30', '#fff4e8', '#1a0408', '#ffb45c', '#ffe08c'];
const EMBER = [
  ['.g....g.....g.', '..g..g.....g..', '...aaaaaaaa...', '..abccccbbba..', '.abccbbbbbbba.', 'gabeebbbbeebag', '.abefbbbbfeba.', '.abbbbhhbbbba.', 'gabbbhhhhbbbag', '.abbbbhhbbbda.', '..addbbbbdda..', '...aaaaaaaa...', '..g..g..g..g..', '.g...g...g..g.'],
  ['g....g.....g..', '.g..g.....g...', '...aaaaaaaa...', '..abccccbbba..', '.abccbbbbbbba.', '.abeebbbbeeba.', 'gabfebbbbefbag', '.abbbbhhbbbba.', '.abbbhhhhbbba.', 'gabbbbhhbbbdag', '..addbbbbdda..', '...aaaaaaaa...', '...g.g...g.g..', '..g..g....g.g.'],
];
const made = {};
const written = (kind, k) => made[kind + k] ??= fig(WISP[k], WISP_PAL, true, '#1c2438');
// a outline, b body, c light, d shade, e screen, f eye, g lamp
const BOLT_PAL = ['#14121c', '#8a96ac', '#cdd8ea', '#525c74', '#101a28', '#6ef0ff', '#ffcf4a'];
const BOLT = [
  ['......gg......', '......aa......', '...aaaaaaaa...', '..accccccbba..', '..aeeeeeeeea..', '..aefeeeefea..', '..aeeeeeeeea..', '...aaaaaaaa...', '.aaabbbbbbaaa.', '.abacbggbdaba.', '.abacbbbbdaba.', '.a.abddddba.a.', '....aaaaaa....', '....ab..ba....', '...aaa..aaa...'],
  ['......gg......', '......aa......', '...aaaaaaaa...', '..accccccbba..', '..aeeeeeeeea..', '..aefeeeefea..', '..aeeeeeeeea..', '...aaaaaaaa...', '.aaabbbbbbaaa.', '.abacbggbdaba.', '.abacbbbbdaba.', '.a.abddddba.a.', '....aaaaaa....', '...ab....ba...', '..aaa....aaa..'],
];

export function drawHelper(ctx, kind, cx, cy, face = 'down', moving = false, clock = 0) {
  const foot = Math.round(cy + 27), x = Math.round(cx), was = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  if (kind === 'lacunari') {
    const way = ['down', 'up', 'left', 'right'].includes(face) ? face : 'down';
    const image = frame(`osseon/lacuraniwalk${way}`, 1);
    const bob = moving ? Math.trunc(clock / 8) % 2 * 3 : 0;
    if (image) ctx.drawImage(image, x - 33, foot - 62 - bob, 66, 66);
  } else if (kind === 'bolt') {
    sprite({ ctx }, BOLT[moving ? Math.trunc(clock / 7) % 2 : 0], BOLT_PAL, x, foot, 3, face === 'left');
  } else if (kind === 'corona') {
    const up = moving ? Math.trunc(clock / 7) % 2 * 6 : 0;
    ctx.fillStyle = 'rgba(255,150,90,0.16)';
    ctx.fillRect(x - 27, foot - 57 - up, 54, 54);
    sprite({ ctx }, EMBER[Math.trunc(clock / (moving ? 9 : 24)) % 2], EMBER_PAL, x, foot - up, 3, face === 'left');
  } else if (kind === 'hushed') {
    const k = Math.trunc(clock / (moving ? 9 : 24)) % 2;
    const up = 6 + Math.round(Math.sin(clock * 0.07) * 2) * 3;
    const c = written(kind, k), w = c.width * 3, h = c.height * 3, left = x - Math.trunc(w / 2), top = foot - up - h;
    if (face === 'left') { ctx.save(); ctx.translate(left + w, top); ctx.scale(-1, 1); ctx.drawImage(c, 0, 0, w, h); ctx.restore(); } else ctx.drawImage(c, left, top, w, h);
  } else {
    if (!lusk) { lusk = new Image(); lusk.src = 'assets/pip.png'; }
    const f = moving ? Math.trunc(clock / 3) % 16 : 16 + Math.trunc(clock / 20) % 2;
    if (lusk.complete !== false && lusk.width !== 0) ctx.drawImage(lusk, f * LUSK_W, face === 'left' ? LUSK_H : 0, LUSK_W, LUSK_H, x - LUSK_W / 2, foot - LUSK_H + 6, LUSK_W, LUSK_H);
  }
  ctx.imageSmoothingEnabled = was;
}