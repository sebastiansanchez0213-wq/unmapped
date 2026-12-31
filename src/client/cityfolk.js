// The puppet people of the city (no two alike), the things they have lost
// All painted with the pixel workshop (pix.js). Drawing only.

import { part, stamp, ramp, WOOD, DARKWOOD, IRON, GOLD, BONE, RED, PURPLE, TEAL, SKIN, CLOTH } from './pix.js';

const INK = '#1a0c10';
const HAIR = [ramp('#2a1408', '#8a4a18', '#c87424', '#f0a84c'), IRON, ramp('#14100c', '#3a2c22', '#5a4434', '#806448'), RED, BONE];

// ---- the townsfolk ----

/** One body, 22 by 34. `role` 0..3 are the four who ask for help; 4 and up are their neighbours. */
function folk(role) {
  return part(`folk${role}`, 22, 34, p => {
    const coat = role < 4 ? [TEAL, WOOD, RED, PURPLE][role] : [GOLD, IRON, DARKWOOD, BONE, RED, WOOD, PURPLE, TEAL][(role - 4) % 8];
    const hair = HAIR[(role * 3 + 1) % 5];
    // legs of turned wood, with a ball at each knee
    for (const x of [7, 13]) { p.box(x, 24, 3, 4, WOOD); p.blob(x + 1, 28, 2, 1.6, DARKWOOD, 0); p.box(x, 29, 3, 3, WOOD); p.box(x - 1, 31, 5, 3, DARKWOOD); }
    // arms
    for (const [x, dir] of [[4, -1], [17, 1]]) { p.line(x, 16, x + dir * 2, 22, coat, 1, 2); p.blob(x + dir * 2 + 0.5, 23.5, 1.8, 1.8, SKIN, 0); }
    p.poly([[7, 15], [15, 15], [18, 25], [4, 25]], coat);
    p.box(10, 16, 2, 8, GOLD);
    // head, with a painted face and the seam of its jaw
    p.blob(11, 9.5, 6.2, 6, SKIN, 0.05);
    p.dot(8, 9, INK, 2, 2); p.dot(13, 9, INK, 2, 2); p.dot(8, 9, '#fff'); p.dot(13, 9, '#fff');
    p.dot(7, 12, '#d8705c', 2, 1); p.dot(14, 12, '#d8705c', 2, 1);
    p.dot(9, 13, '#6a3428', 5, 1); p.dot(9, 14, '#6a3428'); p.dot(13, 14, '#6a3428');
    if (role === 0) { // the lamplighter: a tall soft cap, and her pole with its flame
      p.poly([[5, 6], [17, 6], [14, 0], [9, 0]], TEAL); p.box(4, 5, 14, 2, GOLD);
      p.line(20, 4, 20, 26, DARKWOOD, 2, 1); p.blob(20, 2.5, 1.8, 2.6, GOLD, 0); p.dot(20, 2, '#fff6c0');
    } else if (role === 1) { // the carpenter: a flat cap, a white beard, an apron and a saw
      p.blob(11, 4.5, 7, 3, DARKWOOD, 0.04); p.poly([[7, 13], [15, 13], [13, 19], [9, 19]], BONE);
      p.box(8, 19, 7, 6, WOOD); p.line(9, 21, 13, 21, DARKWOOD, 1);
      p.poly([[0, 22], [4, 20], [4, 30], [2, 30]], IRON); p.box(2, 17, 3, 4, DARKWOOD);
    } else if (role === 2) { // the cinderwife: red hair in a knot, goggles, a hammer
      p.blob(11, 4.5, 6.5, 3.4, HAIR[0], 0.14); p.blob(11, 1.5, 3, 2.2, HAIR[0], 0.1);
      for (const x of [7, 12]) { p.box(x, 6, 4, 3, IRON); p.dot(x + 1, 7, '#ffb030', 2, 1); }
      p.line(20, 14, 20, 27, DARKWOOD, 2, 1); p.box(17, 11, 5, 4, IRON);
    } else if (role === 3) { // the usher: a tall hat, a monocle, tails
      p.box(7, 0, 9, 5, DARKWOOD); p.box(4, 5, 15, 2, DARKWOOD); p.box(7, 3, 9, 2, RED);
      p.dot(12, 8, '#e0ac34', 4, 1); p.dot(12, 11, '#e0ac34', 4, 1); p.dot(16, 9, '#e0ac34', 1, 2);
      p.poly([[4, 23], [8, 25], [3, 31]], PURPLE); p.poly([[18, 23], [14, 25], [19, 31]], PURPLE);
      p.box(9, 15, 4, 2, RED);
    } else { // neighbours: hair, hats and pigtails, no two the same
      p.blob(11, 5, 6.6, 3.2, hair, 0.16);
      if (role % 4 === 0) for (const x of [4, 18]) p.blob(x, 10, 2.2, 3.4, hair, 0.1);
      else if (role % 4 === 1) { p.box(5, 3, 12, 3, coat); p.blob(11, 1.5, 4, 2, coat, 0); }
      else if (role % 4 === 2) p.blob(11, 2, 2.6, 2.6, hair, 0.1);
      else p.poly([[5, 5], [17, 5], [11, 0]], CLOTH(role));
    }
  });
}

const strings = (ctx, x, y, top, wide, sway) => {
  ctx.fillStyle = '#f4ead2';
  for (const s of [-wide, wide]) for (let t = y; t > top; t -= 6) ctx.fillRect(Math.round((x + s + sway * (y - t) / (y - top)) / 3) * 3, t, 3, 4);
};

/** Standing with its feet on (x, y). `who` is the role above. */
export function person(ctx, x, y, who, clock) {
  const bob = (Math.floor(clock / 16) % 2) * 3;
  stamp(ctx, folk(who), x, y - 51 - bob, 3);
}

/** Strung up by the wrists, swinging. */
export function hung(ctx, x, y, who, clock) {
  const swing = Math.round(Math.sin(clock / 34) * 3) * 3, cy = y - 75;
  strings(ctx, x + swing, cy - 6, cy - 200, 27, -swing);
  stamp(ctx, folk(who), x + swing, cy, 3);
  ctx.fillStyle = '#d9a93c';
  for (const s of [-27, 24]) ctx.fillRect(x + swing + s, cy - 9, 6, 6);
}

// ---- what the districts want doing ----

export function lamp(ctx, x, y, lit, clock) {
  stamp(ctx, part(`lamp${lit}`, 16, 44, p => {
    p.box(6, 14, 4, 27, IRON); p.box(3, 39, 10, 4, IRON); p.box(2, 12, 12, 3, IRON);
    p.box(3, 3, 10, 10, lit ? ramp('#8a4a08', '#e8941c', '#ffc848', '#fff4b0') : ramp('#0c0a10', '#1c1a24', '#2c2a36', '#46434f'));
    p.line(8, 3, 8, 12, IRON, 1); p.poly([[1, 4], [8, -1], [15, 4]], IRON);
  }), x, y - 66, 3);
  if (lit) { const f = (Math.floor(clock / 9) % 2) * 6; ctx.fillStyle = 'rgba(255,196,90,0.16)'; ctx.fillRect(x - 36 - f / 2, y - 138 - f / 2, 72 + f, 66 + f); ctx.fillRect(x - 54, y - 12, 108, 15); }
}

/** The apprentice's head, out on its own. */
export function head(ctx, x, y, clock) {
  stamp(ctx, part(`runhead${Math.floor(clock / 12) % 2}`, 18, 18, p => {
    p.blob(9, 10, 7.5, 7, SKIN, 0.05); p.blob(9, 4, 8, 3.4, HAIR[0], 0.18);
    p.dot(5, 8, INK, 3, 3); p.dot(11, 8, INK, 3, 3); p.dot(5, 8, '#fff'); p.dot(11, 8, '#fff');
    p.dot(6, 13, '#6a3428', 7, Math.floor(clock / 12) % 2 ? 3 : 1); p.box(7, 16, 4, 2, WOOD);
  }), x, y - 27, 3);
}

const BELL_COLOURS = [GOLD, ramp('#2c3038', '#8a94a8', '#c0ccdc', '#f4f8ff'), ramp('#3a1408', '#a85a28', '#d8823c', '#ffb870'), TEAL];
export function bell(ctx, x, y, k, ringing, clock) {
  const swing = ringing ? (Math.floor(clock / 4) % 2 ? 6 : -6) : 0;
  stamp(ctx, part('bellframe', 30, 36, p => { p.box(2, 3, 4, 33, DARKWOOD); p.box(24, 3, 4, 33, DARKWOOD); p.box(0, 1, 30, 5, WOOD); }), x, y - 54, 3);
  stamp(ctx, part(`bell${k}`, 18, 20, p => { p.box(7, 0, 4, 4, IRON); p.poly([[5, 3], [13, 3], [15, 14], [17, 17], [1, 17], [3, 14]], BELL_COLOURS[k]); p.blob(9, 18, 2, 1.8, IRON, 0); }), x + swing, y - 57, 3);
  if (ringing) { ctx.fillStyle = '#fff6c0'; for (const [a, b] of [[-57, -90], [48, -84], [-48, -39], [54, -45]]) { ctx.fillRect(x + a, y + b, 9, 3); ctx.fillRect(x + a + 3, y + b - 3, 3, 9); } }
}

/** A market stall with its keeper behind the counter. */
export function stall(ctx, x, y, k, clock) {
  stamp(ctx, part(`awning${k}`, 44, 48, p => {
    const c = [RED, IRON, TEAL][k];
    p.box(2, 10, 3, 37, DARKWOOD); p.box(39, 10, 3, 37, DARKWOOD);
    for (let i = 0; i < 6; i++) p.poly([[2 + i * 7, 2], [9 + i * 7, 2], [10 + i * 7, 12], [6 + i * 7, 15], [1 + i * 7, 12]], i % 2 ? BONE : c);
  }), x, y - 72, 3);
  person(ctx, x, y - 24, 30 + k, clock + k * 11);
  stamp(ctx, part(`counter${k}`, 40, 18, p => {
    p.box(0, 4, 40, 5, WOOD); p.box(2, 9, 36, 9, DARKWOOD);
    if (k === 0) { p.blob(10, 3, 6, 3.4, IRON, 0); p.dot(7, 1, '#d98a2c', 7, 1); p.blob(30, 3, 3, 2, BONE, 0); }
    else if (k === 1) for (const [a, b] of [[8, 3], [13, 4], [11, 1], [29, 3], [33, 4]]) p.blob(a, b, 3, 2.4, IRON, 0.2);
    else { p.poly([[5, 0], [18, 2], [18, 5], [5, 7]], RED); p.box(18, 3, 6, 2, IRON); p.box(28, 1, 8, 3, IRON); }
  }), x, y - 27, 3);
}

// ---- the lost things ----

const THING = [
  () => part('wick', 16, 18, p => { p.box(5, 8, 6, 9, BONE); p.box(4, 15, 8, 3, GOLD); p.line(8, 8, 8, 6, DARKWOOD, 1); p.blob(8, 3.5, 2.4, 3.4, ramp('#8a2c08', '#f07018', '#ffb030', '#fff0a0'), 0); }),
  () => part('hand', 18, 18, p => { p.blob(9, 12, 5, 4.5, WOOD, 0.04); for (const [x, h] of [[4, 7], [7, 9], [10, 9], [13, 7]]) { p.box(x, 10 - h, 3, h, WOOD); p.dot(x, 10 - h / 2, '#2a140e', 3, 1); } p.line(3, 13, 1, 9, WOOD, 2, 2); p.blob(9, 16.5, 3, 1.5, IRON, 0); }),
  () => part('ember', 18, 18, p => { p.blob(9, 11, 7, 5.5, IRON, 0.2); p.blob(8, 10, 4.5, 3.6, ramp('#6a1400', '#c23c18', '#ff7a20', '#ffe27a'), 0.18); p.dot(7, 9, '#fff6c0', 2, 1); p.blob(12, 3, 1.2, 2, RED, 0); p.blob(5, 4, 1, 1.4, GOLD, 0); }),
  () => part('ticket', 22, 16, p => { p.poly([[1, 4], [20, 2], [21, 11], [18, 13], [19, 9], [15, 13], [2, 14]], ramp('#4a2c10', '#d0a860', '#f4d27a', '#fff0b8')); p.line(4, 7, 14, 6, RED, 2); p.line(4, 10, 12, 10, RED, 1); p.dot(16, 6, '#b42438', 2, 3); }),
];
export function thing(ctx, x, y, i, clock) {
  const up = Math.round(Math.sin(clock / 14) * 3) * 3;
  ctx.fillStyle = 'rgba(255,214,90,0.22)';
  for (const [w, h] of [[60, 9], [42, 15], [24, 21]]) ctx.fillRect(x - w / 2, y - h / 2 - 3, w, h);
  stamp(ctx, THING[i](), x, y - 36 + up, 3);
  ctx.fillStyle = '#fff6c0';
  const s = Math.floor(clock / 9) % 4, [a, b] = [[-24, -54], [24, -42], [18, -66], [-18, -30]][s];
  ctx.fillRect(x + a, y + b + up, 3, 9); ctx.fillRect(x + a - 3, y + b + 3 + up, 9, 3);
}
