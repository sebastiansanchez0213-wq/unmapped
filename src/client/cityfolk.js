// The puppet people of the city (no two alike), the things they have lost, and the three great gate puppets, jointed
// and strung. All painted with the pixel workshop (pix.js). Drawing only.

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

// ---- the gate puppets ----

/** A jointed limb: beads of wood (or whatever) from (ax, ay) through an elbow to (bx, by), in screen pixels. */
function limb(ctx, key, rmp, ax, ay, ex, ey, bx, by, r, d) {
  const bead = part(`bead${key}${r}`, r * 2 + 2, r * 2 + 2, p => p.blob(r + 0.5, r + 0.5, r, r, rmp, 0));
  const joint = part(`joint${key}${r}`, r * 2 + 4, r * 2 + 4, p => { p.blob(r + 1.5, r + 1.5, r + 1.2, r + 1.2, IRON, 0); p.dot(r + 1, r + 1, '#d8d4e4', 2, 2); });
  for (const [x0, y0, x1, y1] of [[ax, ay, ex, ey], [ex, ey, bx, by]]) {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / (r * d)));
    for (let s = 0; s <= n; s++) stamp(ctx, bead, x0 + (x1 - x0) * s / n, y0 + (y1 - y0) * s / n, d);
  }
  stamp(ctx, joint, ex, ey, d);
}

/** THE HINGE: a walking cupboard of a puppet. Its doors swing open on the cogs inside; its hands are slabs of door. */
function hinge(ctx, x, y, clock, d, angry) {
  const open = Math.floor(clock / (angry ? 14 : 30)) % 3 === 0, breathe = Math.sin(clock / 20) * d * 1.5, u = v => v * d;
  const hand = part('hingehand', 20, 30, p => { p.box(1, 1, 18, 28, DARKWOOD); p.box(4, 4, 12, 10, WOOD); p.box(4, 17, 12, 9, WOOD); for (const j of [3, 24]) { p.box(0, j, 8, 3, IRON); p.dot(2, j + 1, '#ffe288'); p.dot(5, j + 1, '#ffe288'); } p.blob(15, 16, 1.6, 1.6, GOLD, 0); });
  const swing = Math.sin(clock / 26) * u(8);
  for (const s of [-1, 1]) {
    const hx = x + s * u(48) + swing, hy = y + u(14) - (angry ? Math.abs(Math.sin(clock / 9 + s)) * u(14) : 0);
    limb(ctx, 'w', WOOD, x + s * u(22), y - u(6), x + s * u(42), y - u(14) + breathe, hx, hy - u(10), 3, d);
    stamp(ctx, hand, hx, hy, d, s > 0);
    limb(ctx, 'w', WOOD, x + s * u(12), y + u(20), x + s * u(20), y + u(30), x + s * u(17), y + u(40), 3, d);
    stamp(ctx, part('hingefoot', 16, 9, p => { p.box(1, 2, 14, 6, DARKWOOD); p.box(1, 6, 14, 2, IRON); }), x + s * u(18), y + u(43), d, s > 0);
  }
  const body = part(open ? 'hingeopen' : 'hingeshut', 52, 50, p => {
    p.poly([[4, 6], [48, 6], [50, 46], [2, 46]], WOOD);
    p.box(2, 2, 48, 6, DARKWOOD); p.box(0, 44, 52, 5, DARKWOOD);
    if (open) {
      p.box(10, 11, 32, 30, ramp('#0c0608', '#160c10', '#1e1016', '#2c1820'));
      for (const [cx, cy, r, m] of [[20, 22, 8, GOLD], [33, 32, 6, IRON], [32, 17, 4, RED]]) { for (let k = 0; k < 8; k++) p.box(Math.round(cx + Math.cos(k * 0.785) * r) - 1, Math.round(cy + Math.sin(k * 0.785) * r) - 1, 3, 3, m); p.blob(cx, cy, r - 1, r - 1, m, 0); p.blob(cx, cy, 2, 2, DARKWOOD, 0); }
      p.box(3, 10, 6, 32, DARKWOOD); p.box(43, 10, 6, 32, DARKWOOD);
    } else {
      p.box(8, 11, 17, 31, DARKWOOD); p.box(27, 11, 17, 31, DARKWOOD);
      for (const x0 of [11, 30]) { p.box(x0, 14, 11, 11, WOOD); p.box(x0, 29, 11, 10, WOOD); }
      p.blob(22, 27, 2, 2, GOLD, 0); p.blob(30, 27, 2, 2, GOLD, 0);
    }
    for (const j of [12, 36]) { p.box(4, j, 9, 4, IRON); p.box(39, j, 9, 4, IRON); p.dot(6, j + 1, '#d8d4e4'); p.dot(44, j + 1, '#d8d4e4'); }
    p.line(14, 8, 18, 9, DARKWOOD, 1); p.line(36, 43, 45, 42, DARKWOOD, 1);
  });
  stamp(ctx, body, x, y - u(1) + breathe, d);
  const jaw = Math.abs(Math.sin(clock / (angry ? 6 : 18))) * u(5);
  stamp(ctx, part('hingejaw', 30, 13, p => { p.poly([[2, 1], [28, 1], [24, 12], [6, 12]], WOOD); for (let i = 4; i < 26; i += 4) p.box(i, 0, 3, 4, BONE); }), x, y - u(27) + jaw + breathe, d);
  stamp(ctx, part('hingehead', 34, 30, p => {
    p.poly([[4, 8], [30, 6], [32, 28], [2, 29]], WOOD);
    p.poly([[0, 10], [8, 1], [27, 0], [34, 9]], RED);
    for (const i of [6, 13, 20, 27]) p.line(i, 3, i - 1, 9, RED, 1);
    p.blob(11, 17, 6, 6, IRON, 0); p.blob(11, 17, 4, 4, ramp('#5a1c00', '#c86010', '#ffb030', '#fff0a0'), 0); p.dot(10, 15, INK, 2, 5);
    p.blob(24, 17, 4, 4, BONE, 0); p.dot(22, 15, INK, 5, 1); p.dot(22, 19, INK, 5, 1); p.dot(24, 15, INK, 1, 5);
    for (let i = 3; i < 31; i += 4) p.box(i, 25, 3, 4, BONE);
  }), x, y - u(40) + breathe, d);
}

/** THE LONG MASK: a face as tall as a door on a ragged robe, with too many thin arms, each holding a smaller face. */
function longmask(ctx, x, y, clock, d, angry, gazing) {
  const u = v => v * d, float = Math.sin(clock / 24) * u(3);
  y += float;
  const little = k => part(`little${k}`, 14, 17, p => {
    p.blob(7, 8.5, 6, 7.5, [BONE, RED, TEAL][k], 0.04);
    p.dot(3, 6, INK, 3, 2); p.dot(9, 6, INK, 3, 2);
    if (k === 0) p.dot(5, 12, INK, 5, 2); else if (k === 1) { p.dot(4, 11, INK, 7, 1); p.dot(5, 12, INK, 5, 2); } else { p.dot(5, 13, INK, 5, 1); p.dot(4, 8, '#8fd8ff', 1, 4); }
  });
  for (const [s, k, len] of [[-1, 0, 52], [1, 1, 56], [-1, 2, 40], [1, 0, 42]]) {
    const low = len < 50 ? 1 : 0, wave = Math.sin(clock / 22 + k * 2 + s) * u(5);
    const hx = x + s * u(len) + wave, hy = y + u(low ? 26 : -16) - wave;
    limb(ctx, 'b', BONE, x + s * u(12), y + u(low ? 4 : -8), x + s * u(len * 0.62), y + u(low ? 4 : -30), hx, hy, 1.5, d);
    stamp(ctx, little((k + (s > 0 ? 1 : 0)) % 3), hx, hy + u(8), d);
  }
  stamp(ctx, part(`robe${Math.floor(clock / 14) % 2}`, 60, 62, p => {
    const t = Math.floor(clock / 14) % 2;
    p.poly([[18, 2], [42, 2], [54, 52], [6, 52]], PURPLE);
    for (let i = 0; i < 8; i++) { const a = 6 + i * 6, long = 60 - ((i + t) % 3) * 3; p.poly([[a, 50], [a + 7, 50], [a + 3 + t, long]], PURPLE); }
    for (const [a, b] of [[20, 14], [40, 14]]) { p.line(a, b, a + (a < 30 ? -7 : 7), 48, PURPLE, 1, 2); }
    p.line(30, 30, 30, 56, PURPLE, 1, 2);
    for (let j = 32; j < 50; j += 7) p.blob(30, j, 2, 2, GOLD, 0);
    p.poly([[14, 2], [30, 16], [46, 2], [46, 12], [30, 26], [14, 12]], GOLD);
  }), x, y + u(14), d);
  stamp(ctx, part(gazing ? 'maskfaceg' : angry ? 'maskfacea' : 'maskface', 34, 62, p => {
    p.blob(17, 28, 15, 26, BONE, 0.03); p.poly([[5, 40], [29, 40], [17, 61]], BONE);
    p.poly([[3, 14], [17, 2], [31, 14], [17, 9]], GOLD); p.blob(17, 7, 2.5, 2.5, RED, 0);
    const eye = gazing ? '#ffd030' : angry ? '#ff3850' : INK;
    for (const [a, s] of [[5, 1], [20, -1]]) { p.poly([[a, 22 - (s > 0 ? 3 : 0)], [a + 9, 22 - (s > 0 ? 0 : 3)], [a + 9, 26], [a, 26]], [INK, INK, INK, INK]); p.dot(a + 2, 23, eye, 5, gazing ? 3 : 2); }
    p.line(9, 27, 9, 44, RED, 2, 2); p.dot(8, 45, '#b42438', 4, 3);
    p.line(17, 28, 16, 42, BONE, 1); p.dot(15, 42, '#bcae9c', 4, 2);
    p.blob(17, 49, angry ? 6 : 4, angry ? 4 : 2, RED, 0); if (angry) p.blob(17, 49, 4, 2.6, [INK, INK, INK, INK], 0);
    p.line(27, 10, 22, 20, IRON, 1); p.line(22, 20, 26, 30, IRON, 1);
  }), x, y - u(30), d);
}

/** THE OLD MARIONETTE: a crooked, patched doll, mostly joints, still holding the scissors it was mended with. */
function marionette(ctx, x, y, clock, d, angry) {
  const u = v => v * d, t = clock / (angry ? 7 : 16), jig = Math.sin(t) * u(5), tilt = Math.round(Math.sin(t * 0.5) * 2) * d;
  limb(ctx, 'd', DARKWOOD, x - u(8), y + u(16), x - u(20), y + u(28) - jig / 2, x - u(14), y + u(44), 2.5, d);
  limb(ctx, 'w', WOOD, x + u(8), y + u(16), x + u(22), y + u(24) + jig / 2, x + u(18), y + u(44) - Math.max(0, jig), 2.5, d);
  for (const [s, fy] of [[-1, 45], [1, 45]]) stamp(ctx, part('marfoot', 14, 8, p => p.blob(7, 4, 6, 3, RED, 0.1)), x + s * u(17), y + u(fy) - (s > 0 ? Math.max(0, jig) : 0), d, s > 0);
  const lx = x - u(34), ly = y + u(4) + jig, rx = x + u(36), ry = y - u(10) - jig;
  limb(ctx, 'w', WOOD, x - u(12), y - u(8), x - u(28), y - u(14) - jig, lx, ly, 2.5, d);
  limb(ctx, 'd', DARKWOOD, x + u(12), y - u(8), x + u(30), y + u(8), rx, ry, 2.5, d);
  const snip = Math.floor(clock / 10) % 2;
  stamp(ctx, part(`shears${snip}`, 26, 34, p => {
    const o = snip ? 2 : 6;
    p.line(13, 20, 13 - o, 1, IRON, 3, 3); p.line(13, 20, 13 + o, 1, IRON, 2, 3);
    for (const a of [7, 19]) { p.blob(a, 27, 5, 5, ramp('#2a1004', '#7a3c10', '#a8581c', '#d07c30'), 0); p.blob(a, 27, 2, 2, [INK, INK, INK, INK], 0); }
    p.blob(13, 19, 2, 2, GOLD, 0);
  }), rx, ry - u(14), d);
  stamp(ctx, part('marhand', 12, 12, p => { p.blob(6, 5, 4, 4, WOOD, 0); for (const a of [2, 5, 8]) p.box(a, 7, 2, 5, WOOD); }), lx, ly + u(3), d);
  stamp(ctx, part('marbody', 34, 34, p => {
    p.poly([[5, 2], [29, 3], [26, 24], [9, 25]], TEAL);
    p.poly([[9, 23], [26, 22], [30, 32], [5, 33]], ramp('#2a1408', '#6a3a20', '#8a5030', '#b07048'));
    p.box(15, 3, 4, 20, DARKWOOD); for (let j = 6; j < 22; j += 6) p.blob(17, j, 1.6, 1.6, GOLD, 0);
    p.box(7, 13, 7, 7, RED); for (let i = 7; i < 14; i += 2) { p.dot(i, 12, '#f4ead2'); p.dot(i, 20, '#f4ead2'); }
    p.line(22, 8, 27, 16, BONE, 2);
  }), x, y + u(6), d);
  stamp(ctx, part(angry ? 'marheada' : 'marhead', 38, 38, p => {
    p.blob(19, 20, 15, 15, WOOD, 0.07);
    for (let i = 0; i < 9; i++) { const a = 3.5 + i * 0.3; p.line(Math.round(19 + Math.cos(a) * 11), Math.round(20 + Math.sin(a) * 11), Math.round(19 + Math.cos(a) * 19 + (i % 2) * 2), Math.round(20 + Math.sin(a) * 19), GOLD, 2, 2); }
    p.blob(12, 18, 5.5, 5.5, BONE, 0); p.blob(12, 18, 2.6, 2.6, angry ? RED : TEAL, 0); p.dot(12, 17, INK, 1, 3);
    p.blob(26, 17, 4.5, 4.5, IRON, 0); p.dot(24, 17, '#ffe288', 5, 1); p.dot(26, 15, '#ffe288', 1, 5);
    p.poly([[10, 27], [29, 26], [26, angry ? 33 : 31], [13, angry ? 34 : 31]], [INK, INK, INK, INK]);
    for (let i = 12; i < 27; i += 4) { p.dot(i, 27, '#fff8e8', 2, 2); p.dot(i + 1, angry ? 32 : 30, '#e8dcc6', 2, 1); }
    p.line(20, 5, 24, 12, DARKWOOD, 0); p.line(24, 12, 21, 16, DARKWOOD, 0);
    p.box(5, 24, 6, 5, RED); p.dot(4, 26, '#f4ead2', 2, 1); p.dot(11, 25, '#f4ead2', 2, 1);
  }), x + tilt, y - u(22), d);
}

/**
 * A gate puppet with its middle at (x, y). `d` is the size of its dots (2 at a gate, 3 on its own floor).
 * It hangs from its strings up to `top`.
 */
export function gatePuppet(ctx, i, x, y, clock, d = 3, { angry = false, gazing = false, top = y - 70 * d } = {}) {
  strings(ctx, x, y - 20 * d, top, 30 * d, Math.sin(clock / 30) * 9);
  if (i === 0) hinge(ctx, x, y, clock, d, angry);
  else if (i === 1) longmask(ctx, x, y, clock, d, angry, gazing);
  else marionette(ctx, x, y, clock, d, angry);
}
