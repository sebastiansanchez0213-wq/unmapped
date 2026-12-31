// The town's people: nine trades of puppet, each built another way out of what a theatre has lying about. None has a face you could smile back at.
// While they work they hang by thin gold threads from a little wooden cross; once cut free, only the loose ends are left.
// Everything is painted once, a dot at a time, and kept. Drawing only.

import { picture, stamp, tone, mix, hash, rect, dot, quad, poly, lump, bar, line, rough, at } from './dots.js';

const { round, sin, cos, floor, abs, PI } = Math;
const WOOD = '#c48a4e', DARK = '#6a4028', PALE = '#ecd2a0', LINEN = '#cdb083', BONE = '#efe2c6', BRASS = '#e2a934', STEEL = '#b9b7cc', INK = '#24121a', PIT = '#2a1024', GOLD = '#ffc83c', S = { rag: 0.1 }, T = { rag: 0 };
export const W = 56, H = 58, B = 54; // the picture, and the row its feet stand on
const X0 = 28, UP = 46; // the middle, and how high over the feet the wooden cross hangs
const m = (a, n) => ((a % n) + n) % n;
const grain = (x, y, c) => (m(x * 2 + floor(y / 5), 7) === 0 ? tone(c, -0.2) : m(y, 9) === 4 && m(x, 5) === 2 ? tone(c, -0.3) : c);
const weft = (x, y, c) => (m(x + y, 4) === 0 && m(y, 3) ? tone(c, -0.12) : m(x - y, 6) === 0 ? tone(c, 0.1) : c);
const folds = n => (x, y, c) => (m(x + floor(y / 9), n) === 0 ? tone(c, -0.34) : m(x + floor(y / 9), n) === 1 ? tone(c, 0.13) : c);
const stripe = (a, b) => (x, y) => (m(floor(y / 2), 3) === 1 ? b : a), check = (a, b) => (x, y) => (m(floor(x / 3) + floor(y / 3), 2) ? b : a);
/** The quarter's cloths: [coat, trimming], three to a quarter. */
const COATS = {
  gate: [['#a8382e', '#eab85a'], ['#2f7a6c', '#e6c884'], ['#c87a26', '#6a2c3c']], wool: [['#6c3f94', '#f0be52'], ['#1f7480', '#efd9a4'], ['#a82f48', '#eac070']],
  dye: [['#c8402e', '#f4cf6a'], ['#24877c', '#f2dcae'], ['#8a4aa4', '#f2b478']], loom: [['#8c2c62', '#f0be62'], ['#3a4a94', '#e8c4a0'], ['#b03038', '#e8b04a']],
};
const knob = (x, y, c = PALE) => { rect(x - 1, y - 1, 3, 3, DARK); dot(x, y, c); dot(x - 1, y - 1, WOOD); };
/** A thread, one dot wide; `loose` is a cut end that hangs. */
const thread = (x0, y0, x1, y1) => { const n = Math.max(1, abs(round(y1 - y0))); for (let i = 0; i <= n; i++) dot(round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n), i % 6 === 5 ? '#c8902c' : GOLD); };
const loose = (x, y, n = 5) => { for (let i = 0; i < n; i++) dot(x + (i > 2 ? 1 : 0), y + i, i % 3 === 2 ? '#c8902c' : GOLD); };
/** The cross the strings hold: tipped a little by what the hands do. */
const cross = (x, y, k) => { bar([[x - 12, y + k, 1], [x + 12, y - k, 1]], WOOD, null, T); bar([[x - 3, y + 2, 0.9], [x + 3, y - 2, 0.9]], '#a86e3c', null, T); dot(x - 11, y + k, PALE); dot(x + 11, y - k, PALE); };
/** A leg or an arm in two pieces with a knob between them; it answers where it ends. */
const limb = (x, y, kx, ky, ex, ey, w, col, tex, o = T) => { bar([[x, y, w], [kx, ky, w]], col, tex, o); bar([[kx, ky, w], [ex, ey, w * 0.9]], col, tex, o); return [round(ex), round(ey)]; };
const shoe = (x, y, c = DARK, s = 1) => { rect(s > 0 ? x - 1 : x - 3, y - 1, 5, 2, c); rect(s > 0 ? x - 1 : x - 1, y - 2, 3, 1, tone(c, 0.25)); };

/** What the arms do, from the shoulder: [left elbow, left hand, right elbow, right hand]. */
const ARMS = {
  work: f => [[-5, 4], [-2, 8], [6, [2, 0, -3, 0][f]], [10, [4, -1, -7, -1][f]]], play: f => [[-5, 3], [-1, 1 - f % 2], [6, 3], [9, 1 + f % 2]],
  hang: () => [[-5, -3], [-8, -11], [6, -2], [9, -9]], sit: () => [[-5, 3], [-7, 8], [5, 3], [7, 8]], look: f => [[-5, 4], [-6, 9], [6, -1], [6 + f % 2, -8]],
  walk: f => [[-4, 4], [-6 + [3, 0, -2, 0][f], 9 - f % 2], [4, 4], [6 + [-3, 0, 3, 0][f], 9 - f % 2]], carry: () => [[-6, 2], [-11, -3], [6, 2], [11, -3]],
};
/** Two walking legs. `turn` bends the knees out (1) or back (-1). */
function legs(o, x, y, gap, w, col, tex, foot, turn = 1) {
  const k = [2, 0, -2, 0][o.f] * (o.step ? 1.6 : 0);
  for (const s of [-1, 1]) {
    if (o.sit) { const [ex, ey] = limb(x + s * gap, y, x + s * (gap + 5), y - 2, x + s * (gap + 8), B - 1, w, col, tex); knob(round(x + s * (gap + 5)), y - 2); foot(ex, ey + 1, s); continue; }
    const lift = o.step && o.f % 2 === 1 && (o.f === 1) === (s < 0) ? 2 : 0, ex = x + s * gap + (o.hang ? s * 1 : s * k), ey = B - 1 - lift - (o.hang && s > 0 ? 2 : 0), h = (y + ey) / 2;
    const [a, b] = limb(x + s * gap, y, x + s * (gap + turn) + s * k * 0.5, h, ex, ey, w, col, tex); knob(round(x + s * (gap + turn) + s * k * 0.5), round(h)); foot(a, b + 1, o.step ? 1 : s);
  }
}

// Every kind: hip (rows from the ground to where its body begins), shoulders [half width, height over the hip], its sleeve, and how it is painted from that hip.
const KIND = {
  /** A long split peg with a wire spring round its middle and a nose like a chisel. */
  peg: { hip: 17, arm: [5, 9], sleeve: () => [WOOD, grain, 1.1], hand: WOOD,
    legs(o, x, y) { const k = [3, 0, -2, 0][o.f] * (o.step ? 1 : 0); for (const s of [-1, 1]) { const ex = o.sit ? x + s * 13 : x + s * (4 + k), ey = o.sit ? B : B - (o.hang && s > 0 ? 3 : 0); poly([[x + s * 0.6, y - 3], [x + s * 5.6, y - 3], [ex + s * 2.6, ey], [ex - s * 1.4, ey]], s < 0 ? WOOD : '#b07a42', grain, S); } },
    body(o, x, y, c) { quad(x - 5, y - 11, 11, 11, WOOD, grain, S); poly([[x - 6, y - 12], [x + 7, y - 12], [x + 6, y - 4], [x + 1, y - 2], [x - 5, y - 5]], c[0], folds(5), S); rect(x - 5, y - 12, 11, 2, c[1]);
      for (let i = 0; i < 3; i++) { rect(x - 6, y - 1 + i * 2, 13, 1, i % 2 ? '#8f8ca6' : STEEL); rect(x - 6, y + i * 2, 13, 1, '#4a3440'); } line(x + 7, y - 1, x + 10, y + 3, STEEL);
      const u = o.look ? 1 : 0; quad(x - 2, y - 14, 5, 3, '#a86e3c', null, T); poly([[x - 4, y - 24], [x + 4, y - 25], [x + 4, y - 13], [x - 3, y - 13]], '#d8a464', (a, b, k) => (m(a * 3 + floor(b / 4), 8) === 0 ? tone(k, -0.2) : k), S); poly([[x + 1, y - 21], [x + 4, y - 21], [x + 4, y - 19], [x + 1, y - 19]], INK, null, { ...T, bare: true, light: 0, shade: 0 });
      bar([[x + 4, y - 18, 1.3], [x + 13, y - 19 - u * 4, 0.8]], '#e8bc7c', null, T); rect(x + 13, y - 20 - u * 4, 2, 2, '#a8382e'); line(x + 1, y - 15, x + 3, y - 15, INK);
      poly([[x - 5, y - 23], [x - 8, y - 20], [x - 6, y - 26], [x + 2, y - 28], [x + 5, y - 24]], c[0], null, S); rect(x - 5, y - 24, 10, 1, c[1]); },
    hold(o, x, y) { line(x - 1, y + 3, x + 1, y - 4, DARK, 2); quad(x - 3, y - 8, 9, 5, '#9a5a34', grain, T); rect(x - 3, y - 7, 1, 3, PALE); } },
  /** A studio dummy: legs that fold backwards, arms too long, and a split block for a head. */
  joint: { hip: 15, arm: [6, 13], long: 1.35, sleeve: () => [PALE, null, 1.2], hand: PALE, legs(o, x, y) { legs(o, x, y, 3, 1.4, PALE, null, (a, b, s) => { poly([[a - 2, b], [a - 1, b - 3], [a + 1, b - 3], [a + 4, b]], '#cfa66c', null, T); }, 3); },
    body(o, x, y, c) { poly([[x - 5, y - 3], [x + 5, y - 3], [x + 3, y + 2], [x - 3, y + 2]], '#d8b47c', null, S); knob(x, y - 4); knob(x, y - 5); poly([[x - 7, y - 15], [x + 7, y - 15], [x + 4, y - 6], [x - 3, y - 6]], PALE, grain, S);
      poly([[x - 7, y - 15], [x - 3, y - 16], [x + 5, y - 7], [x + 2, y - 5]], c[0], null, S); poly([[x + 2, y - 5], [x + 5, y - 6], [x + 9, y + 3], [x + 5, y + 5]], c[0], folds(4), S); rect(x + 2, y - 7, 3, 3, c[1]); knob(x + 1, y - 17);
      const u = o.look ? 2 : 0; poly([[x - 1, y - 18], [x + 8, y - 19 - u * 0.3], [x + 7, y - 15], [x + 2, y - 14]], '#b87e46', null, T); poly([[x - 1, y - 20], [x - 3, y - 27 - u], [x, y - 31 - u], [x + 6, y - 30 - u * 1.4], [x + 9, y - 21 - u * 1.4]], '#e6c48c', (a, b, k) => (a > x + 3 + (b < y - 26 ? 0 : 1) ? tone(k, -0.24) : k), T); line(x, y - 19, x + 8, y - 20 - u, PIT); line(x + 3, y - 30 - u, x + 4, y - 26 - u, '#8a5a34'); line(x + 4, y - 26 - u, x + 5, y - 21 - u, '#8a5a34'); line(x - 2, y - 26 - u, x + 7, y - 26 - u * 1.3, '#8a5a34'); knob(x - 1, y - 19); },
    hold(o, x, y) { quad(x - 3, y - 2, 4, 5, '#8a3a2c', null, T); poly([[x + 1, y - 2], [x + 14, y - 1], [x + 14, y + 1], [x + 1, y + 3]], STEEL, null, T); for (let i = 2; i < 13; i += 2) dot(x + i, y + 3, INK); } },
  /** A sack with no head at all: open at the top, with its trade sticking out of it. */
  sack: { hip: 4, arm: [11, 13], sleeve: c => [LINEN, weft, 1.8], hand: LINEN, legs(o, x, y) { const k = [2, 0, -2, 0][o.f] * (o.step ? 1 : 0); for (const s of [-1, 1]) { const ex = x + s * 6 + (o.sit ? s * 6 : k), l = o.step && o.f % 2 && (o.f === 1) === (s < 0) ? 2 : 0; poly([[ex - 4, y - 3], [ex + 4, y - 3], [ex + 3, B - 1 - l], [ex - 3, B - 1 - l]], '#b2946a', weft, S); for (const i of [-3, -1, 2]) line(ex + i, B - 1 - l, ex + i * 1.4, B + 1 - l, '#e0b44a'); } },
    body(o, x, y, c) { const q = o.q, u = o.look ? 1 : 0;
      poly([[x - 9, y - 19], [x + 8, y - 22], [x + 9, y - 17], [x - 8, y - 15]], PIT, null, S);
      for (const [i, n, e] of [[-7, 4, -3], [-4, 6, -1], [1, 5, 1], [5, 6, 3], [8, 3, 4]]) line(x + i, y - 18, x + i + e, y - 20 - n - u, i % 2 ? '#e8c25c' : '#c8962e');
      if (q === 'wool') { bar([[x - 2, y - 18, 1], [x - 3, y - 26, 1.4], [x - 7, y - 30, 3.4]], BRASS, null, T); rect(x - 9, y - 31, 4, 2, '#7a4a1c'); line(x + 4, y - 19, x + 7, y - 31, DARK, 1); rect(x + 6, y - 33, 3, 3, BONE); } else if (q === 'dye') { line(x - 4, y - 18, x - 7, y - 28, DARK, 2); rect(x - 9, y - 32, 5, 5, '#c8402e'); rect(x - 8, y - 33, 2, 1, '#c8402e'); line(x + 4, y - 19, x + 5, y - 27, DARK, 2); rect(x + 4, y - 32, 4, 5, '#24877c'); dot(x + 5, y - 33, '#24877c'); }
      else if (q === 'loom') { bar([[x - 3, y - 18, 2.6], [x - 5, y - 30, 2.6]], c[1], stripe(c[1], c[0]), T); poly([[x + 2, y - 18], [x + 4, y - 30], [x + 9, y - 33], [x + 8, y - 25], [x + 5, y - 18]], '#24877c', folds(3), S); } else { bar([[x + 5, y - 18, 1.7], [x - 5, y - 31, 1.7]], '#a46a3a', grain, T); bar([[x - 5, y - 18, 1.6], [x + 1, y - 26, 1.6]], PALE, null, T); poly([[x + 4, y - 18], [x + 10, y - 27], [x + 13, y - 25], [x + 8, y - 17]], WOOD, grain, T); }
      poly([[x - 9, y + 2], [x - 12, y - 3], [x - 11, y - 11], [x - 9, y - 17], [x + 9, y - 19], [x + 11, y - 11], [x + 13, y - 4], [x + 9, y + 2]], LINEN, weft, { rag: 0.2 }); bar([[x - 10, y - 16, 1.8], [x - 2, y - 15, 1.8], [x + 9, y - 19, 1.8]], '#e2c898', null, S);
      for (const [i, j, n] of [[-4, -13, 3], [-5, -10, 3], [-4, -7, 3], [-6, -4, 3]]) rect(x + i, y + j, 2, n, PIT); for (const j of [-13, -10, -7, -4]) line(x - 8, y + j + 1, x - 1, y + j - 1 + m(j, 2), c[0]); line(x - 3, y - 6, x + 1, y - 2, '#e8c25c'); line(x - 4, y - 4, x - 1, y + 1, '#c8962e');
      quad(x + 3, y - 5, 7, 6, c[0], check(c[0], c[1]), T); quad(x + 3, y - 14, 5, 4, c[1], null, T); },
    hold(o, x, y) { quad(x - 1, y - 2, 8, 6, '#a4683a', grain, T); rect(x + 2, y - 2, 1, 6, '#e8c25c'); } },
  /** A tailcoat with a brass horn for a head. */
  horner: { hip: 11, arm: [6, 11], sleeve: c => [c[0], null, 1.5], hand: BONE, legs(o, x, y) { legs(o, x, y, 3, 1.2, '#3c2440', null, (a, b, s) => shoe(a, b, '#8a2c34', s)); },
    body(o, x, y, c) { poly([[x - 5, y - 2], [x + 5, y - 2], [x + 10, y + 6], [x + 6, y + 6], [x, y + 1], [x - 6, y + 6], [x - 10, y + 6]], tone(c[0], -0.2), folds(5), S); poly([[x - 7, y - 13], [x + 7, y - 13], [x + 5, y - 5], [x + 6, y], [x - 6, y], [x - 5, y - 5]], c[0], null, S); for (let i = 0; i < 3; i++) { rect(x - 4, y - 10 + i * 3, 3, 1, c[1]); rect(x + 2, y - 10 + i * 3, 3, 1, c[1]); } rect(x, y - 12, 1, 12, tone(c[0], -0.5)); rect(x - 9, y - 13, 4, 2, c[1]); rect(x + 6, y - 13, 4, 2, c[1]); lump(x, y - 14, 6, 2, BONE, folds(3), T);
      const u = o.look ? 3 : 0, p = o.play ? o.f % 2 : 0; bar([[x, y - 15, 1.6], [x - 5, y - 17, 1.6], [x - 6, y - 22, 1.8], [x - 1, y - 25 - u * 0.5, 2.4]], '#c48a24', null, T); poly([[x - 3, y - 27 - u], [x + 4, y - 33 - u - p], [x + 9, y - 19 - u + p], [x - 1, y - 22 - u]], BRASS, null, S); lump(x + 7, y - 25 - u, 5.4 + p * 0.6, 7.4 + p, '#f0c04c', null, { rag: 0, k: 0.09, ph: 1 }); lump(x + 7.6, y - 24.6 - u, 3.4, 5, '#8a4a1c', null, { rag: 0, k: 0.03, ph: 1, bare: true, light: -0.4, shade: -0.2 }); lump(x + 8, y - 24.4 - u, 2, 3, PIT, null, { rag: 0, k: 0, bare: true, light: 0, shade: 0 });
      if (o.play || o.work) for (const [a, b] of o.f % 2 ? [[15, -31], [17, -24], [15, -18]] : [[16, -28], [16, -21]]) rect(x + a, y + b - u, 2, 1, '#fff0a8'); },
    hold(o, x, y) { quad(x - 2, y - 3, 7, 6, BONE, null, T); for (const j of [-2, 0, 2]) rect(x - 1, y + j, 5, 1, '#6c3f94'); } },
  /** A laced drum on three turned legs. Two cymbals on a spring are the whole of its head. */
  drum: { hip: 8, arm: [11, 8], both: true, sleeve: c => [c[0], null, 1.4], hand: BONE, legs(o, x, y) { const k = [2, 0, -2, 0][o.f] * (o.step ? 1 : 0); for (const [s, e] of o.sit ? [[-7, -5], [7, 5]] : [[0, 0], [-7, -2 - k], [7, 2 + k]]) { const l = s === 0 ? 2 : 0; bar([[x + s, y - 1, 1.8], [x + s + e, B - 1 - l, 1.2]], s ? WOOD : '#8a5a34', null, T); rect(round(x + s + e) - 1, B - l - 1, 3, 2, BRASS); } },
    body(o, x, y, c) { poly([[x - 11, y - 12], [x + 11, y - 12], [x + 10, y], [x + 5, y + 2], [x - 5, y + 2], [x - 10, y]], c[0], null, S); for (let i = 0; i < 22; i++) { const z = abs(m(i, 8) - 4); dot(x - 11 + i, y - 9 + z * 2, BONE); dot(x - 11 + i, y - 8 + z * 2, BONE); } bar([[x - 10, y, 1.2], [x - 4, y + 2, 1.2], [x + 4, y + 2, 1.2], [x + 10, y, 1.2]], c[1], null, T); lump(x, y - 13, 12, 4, c[1], null, { rag: 0, k: 0, n: 2.4 }); lump(x, y - 13.4, 9.6, 2.6, BONE, null, { rag: 0, k: 0, n: 2.4, bare: true, light: 0.2 }); rect(x - 2, y - 13, 5, 1, '#c8ab80');
      const g = o.work || o.play ? [1, 3, 1, 3][o.f] : o.look ? 4 : 2; for (let i = 0; i < 4; i++) { rect(x - 2 + (i % 2), y - 15 - i * 2, 4, 1, STEEL); rect(x - 1, y - 16 - i * 2, 3, 1, '#4a3440'); } poly([[x - 9, y - 22], [x + 9, y - 22], [x + 3, y - 20], [x - 3, y - 20]], '#c48a24', null, T); rect(x - 5, y - 22 - g, 11, g, PIT); poly([[x - 9, y - 22 - g], [x - 3, y - 26 - g], [x + 3, y - 26 - g], [x + 9, y - 22 - g]], BRASS, null, T); rect(x - 5, y - 24 - g, 9, 1, '#b87a20'); knob(x, y - 28 - g, c[0]); },
    hold(o, x, y, s) { line(x, y + 1, x - s * 5, y + (o.f % 2 === (s > 0 ? 0 : 1) ? -5 : 2), DARK, 1); rect(x - s * 5 - 1, y + (o.f % 2 === (s > 0 ? 0 : 1) ? -7 : 1), 3, 3, BONE); } },
  /** A glazed jar with its lid ajar. Something in there holds on to the rim. */
  pot: { hip: 5, arm: [12, 12], sleeve: () => ['#5a4a62', null, 0.9], hand: '#cf7a4a', legs(o, x, y) { const k = [2, 0, -2, 0][o.f] * (o.step ? 1 : 0); for (const s of [-1, 1]) { const e = x + s * 6 + (o.sit ? s * 3 : k * s), l = o.step && o.f % 2 && (o.f === 1) === (s < 0) ? 2 : 0; poly([[e - 3, y - 2], [e + 3, y - 2], [e + 2, B - l], [e - 2, B - l]], '#a4523a', null, T); } },
    body(o, x, y, c) { for (const s of [-1, 1]) bar([[x + s * 7, y - 17, 1.2], [x + s * 12, y - 16, 1.2], [x + s * 12, y - 11, 1.2], [x + s * 9, y - 9, 1.2]], '#a4523a', null, T);
      poly([[x - 6, y + 1], [x - 10, y - 6], [x - 10, y - 13], [x - 6, y - 18], [x + 6, y - 18], [x + 10, y - 13], [x + 10, y - 6], [x + 6, y + 1]], '#cf7a4a', (a, b, k) => { const d = [6, 8, 5, 9, 7, 4, 8][m(floor(a / 3), 7)]; return b < y - 17 + d ? c[0] : b < y - 16 + d ? tone(c[0], -0.35) : b === y - 3 ? c[1] : b === y - 5 && m(a, 4) < 2 ? c[1] : k; }, S); line(x + 4, y - 8, x + 2, y - 5, '#6a2c28'); line(x + 2, y - 5, x + 4, y - 1, '#6a2c28');
      const g = o.look ? 5 : o.hang ? 1 : 3 + (o.f % 2); quad(x - 7, y - 21, 14, 3, tone(c[0], 0.12), null, T); rect(x - 5, y - 21 - g, 11, g, PIT); if (g > 1) for (const [i, a, n] of [[-6, 1, 6], [-3, 2, 9], [0, 2, 7]]) { rect(x + i - 1, y - 20, 4, n - a, '#5a2438'); rect(x + i, y - 20 - a, 2, n, BONE); rect(x + i, y - 21 - a + n, 2, 1, '#8a5a6a'); dot(x + i + 1, y - 18, '#b89a80'); }
      poly([[x - 9, y - 22 - g], [x + 8, y - 24 - g], [x + 5, y - 28 - g], [x - 4, y - 27 - g]], c[0], null, S); line(x - 7, y - 23 - g, x + 7, y - 25 - g, c[1]); knob(x, y - 30 - g, c[1]); },
    hold(o, x, y) { line(x, y + 3, x + 2, y - 4, DARK, 2); rect(x + 1, y - 6, 3, 2, STEEL); const k = ['#c8402e', '#e8b02c', '#24877c'][o.f % 3]; rect(x, y - 10, 5, 4, k); rect(x + 1, y - 12, 2, 2, k); } },
  /** A tall cloak that wears three masks, one over the other, and nobody inside. */
  faces: { hip: 1, arm: [7, 20], sleeve: c => [tone(c[0], -0.25), null, 1.6], hand: BONE, legs(o, x, y) { const k = o.step ? [2, 0, -2, 0][o.f] : 0; for (const s of [-1, 1]) rect(x + s * 5 - 1 + k, B - 1, 4, 2, '#8a2c34'); },
    body(o, x, y, c) { const d = o.sit ? 6 : 0, k = o.step ? [1, 0, -1, 0][o.f] : 0; poly([[x - 6, y - 29 + d], [x + 6, y - 30 + d], [x + 8, y - 20 + d], [x + 9 + k + d / 2, y - 2], [x + 6, y], [x + 3 + k, y - 2], [x, y], [x - 4 + k, y - 2], [x - 7, y], [x - 10 + k - d / 2, y - 2], [x - 8, y - 18 + d]], tone(c[0], -0.22), folds(5), S); rect(x - 7, y - 4, 15, 1, c[1]);
      const mask = (a, b, w, h, col, way) => { poly([[a - w, b - h], [a + w, b - h], [a + w + 0.6, b], [a + w * 0.55, b + h], [a - w * 0.55, b + h], [a - w - 0.6, b]], col, null, T); const e = way === 'weep' ? [1, 0] : way === 'shout' ? [0, 0] : [0, 1]; line(a - 4, b - 2 + e[0], a - 2, b - 2 + e[1] * 0, PIT, 1); line(a + 2, b - 2, a + 4, b - 2 + e[0], PIT, 1); dot(a, b, tone(col, -0.3)); dot(a, b + 1, tone(col, -0.3)); if (way === 'weep') { rect(a - 3, b, 1, 4, '#3a4a94'); rect(a + 3, b, 1, 3, '#3a4a94'); rect(a - 1, b + 4, 3, 1, PIT); dot(a - 2, b + 5, PIT); dot(a + 2, b + 5, PIT); } else if (way === 'shout') { rect(a - 2, b + 2, 4, 3, PIT); rect(a - 4, b - 3, 3, 2, PIT); rect(a + 2, b - 3, 3, 2, PIT); } else rect(a - 2, b + 3, 4, 1, '#8a2c34'); };
      const n = o.look ? 1 : 0; mask(x + 2, y - 11 + d * 0.7, 5, 5.4, c[1], 'shout'); mask(x - 2, y - 22 + d, 5.4, 5.6, '#2c8a80', 'flat'); poly([[x - 4, y - 38 + d], [x - 8, y - 43 + d], [x - 1, y - 40 + d]], '#a8382e', null, T); poly([[x + 4, y - 40 + d], [x + 10, y - 44 + d], [x + 8, y - 37 + d]], '#a8382e', null, T); mask(x + 1 + n, y - 34 - n + d, 6, 6.4, BONE, 'weep'); },
    hold(o, x, y) { line(x, y + 4, x + 1, y - 2, DARK, 1); poly([[x - 4, y - 11], [x + 6, y - 11], [x + 5, y - 4], [x + 1, y - 1], [x - 3, y - 4]], '#e0a030', null, T); rect(x - 2, y - 8, 2, 1, PIT); rect(x + 2, y - 8, 2, 1, PIT); rect(x, y - 5, 2, 2, PIT); } },
  /** Reels on a pair of shears, with a threaded needle standing where a head would. */
  spool: { hip: 13, arm: [8, 8], sleeve: () => [WOOD, null, 1], hand: STEEL, legs(o, x, y) { const k = o.sit ? 8 : o.step ? [4, 1, -1, 1][o.f] : o.hang ? -1 : 1; for (const s of [-1, 1]) poly([[x - s * 2.6, y - 3], [x + s * 1.6, y - 3], [x + s * (5 + k), o.sit ? B - 3 : y + 7], [x + s * (4 + k * 1.2), B + 1]], s < 0 ? STEEL : '#8f8ca6', null, T); knob(x, y + 1, GOLD); },
    body(o, x, y, c) { quad(x - 6, y - 12, 13, 9, c[0], (a, b, k) => (m(b * 2 + a, 6) < 2 ? tone(k, -0.26) : m(b * 2 + a, 6) === 3 ? tone(k, 0.18) : k), T); poly([[x - 8, y - 5], [x + 9, y - 5], [x + 8, y - 1], [x - 7, y - 1]], WOOD, null, S); poly([[x - 7, y - 15], [x + 8, y - 15], [x + 9, y - 11], [x - 8, y - 11]], WOOD, null, S); quad(x - 3, y - 18, 7, 4, c[1], (a, b, k) => (m(b * 2 + a, 4) === 0 ? tone(k, -0.26) : k), T); quad(x - 5, y - 19, 11, 2, WOOD, null, T);
      const t = o.look ? 0 : 1; poly([[x - 1, y - 19], [x + 2, y - 19], [x + 4 + t, y - 22], [x + 4 + t, y - 28], [x + 1 + t, y - 32], [x - 2 + t, y - 28], [x - 2 + t, y - 22]], '#d4d2e4', null, T); rect(x + t, y - 28, 2, 6, PIT); for (const [a, b, d, e] of [[1 + t, -24, 9, -23], [9, -23, 11, -16], [11, -16, 6, -8], [t, -26, -6, -28], [-6, -28, -9, -22], [-9, -22, -8, -18]]) line(x + a, y + b, x + d, y + e, c[0] === '#8c2c62' ? '#e0588c' : tone(c[0], 0.25)); },
    hold(o, x, y) { line(x - 3, y + 3, x + 7, y - 7, '#e8e6f4'); line(x - 2, y + 3, x + 8, y - 7, '#6a6484'); line(x - 3, y + 4, x - 6, y + 8, GOLD); } },
  /** A pincushion on six bent pins, sewn up where it burst. Its arms are measuring tape. */
  cushion: { hip: 8, arm: [13, 8], sleeve: () => ['#eac24a', (a, b, k) => (m(a + b, 3) === 0 ? '#6a4428' : k), 1.2], hand: '#a03c50', legs(o, x, y) { const k = o.step ? [2, 0, -2, 0][o.f] : 0; for (const [i, a] of [-10, -6, -2, 3, 7, 11].entries()) { const s = a < 0 ? -1 : 1, e = x + a * (o.sit ? 1.5 : 1.15) + s * 2 + (i % 2 ? k : -k), l = i % 2 === 0 ? 2 : 0, kx = x + a * 1.2 + s * 3, ky = y + (o.sit ? -1 : 1); for (const [d, q] of [[1, '#4a3440'], [0, i % 2 ? '#d4d2e4' : '#a8a5bc']]) { line(x + a, y, kx + d, ky, q); line(kx + d, ky, e + d, B - l, q); } } },
    body(o, x, y, c) { const g = [[-8, -15, 9, '#eac24a'], [-3, -18, 10, '#2c8a80'], [3, -17, 13, BONE], [8, -15, 9, '#eac24a'], [11, -12, 6, '#d85a3a']]; for (const [a, b, n, k] of g) { line(x + a, y + b + 3, x + a * 1.35, y + b - n + 5, '#d4d2e4'); quad(round(x + a * 1.35) - 1, y + b - n + 2, 3, 3, k, null, T); }
      lump(x, y - 7, 14, 9, c[0], (a, b, k) => { const u = (a - x) / (1 + 0.35 * abs(b - y + 7) / 9 * -1), z = abs(u); return (z > 4 && z < 5.4) || (z > 9.6 && z < 10.8) ? tone(k, -0.32) : (z >= 5.4 && z < 6.4) ? tone(k, 0.14) : weft(a, b, k); }, { rag: 0.12, k: 0.05, ph: 2, n: 2.7 });
      poly([[x - 7, y - 16], [x - 1, y - 18], [x + 6, y - 16], [x + 9, y - 12], [x + 3, y - 14], [x + 1, y - 10], [x - 2, y - 14], [x - 8, y - 12]], '#2c7a5c', null, S); line(x - 9, y - 9, x - 4, y - 5, PIT); line(x - 4, y - 5, x - 2, y, PIT); for (const [a, b] of [[-9, -6], [-7, -4], [-5, -2]]) line(x + a, y + b, x + a + 4, y + b - 4, BONE); quad(x + 3, y - 8, 5, 5, c[1], check(c[1], '#8a2c34'), T); line(x + 9, y - 1, x + 10, y + 3, GOLD); poly([[x + 8, y + 3], [x + 13, y + 3], [x + 11, y + 8]], tone(c[0], 0.15), null, T); },
    hold(o, x, y) { quad(x - 2, y - 3, 9, 6, c1(o), stripe(c1(o), '#8a2c34'), T); rect(x - 2, y - 1, 9, 1, '#5a2438'); } },
};
const c1 = o => o.c[1];
/** The one that knows the way: half as high as the rest, a thimble on a wound-up bobbin, with its key still turning. */
function guide(o) {
  const x = X0, y = B - 7 - (o.step ? o.f % 2 : 0), k = o.step ? [2, 0, -2, 0][o.f] : 0;
  for (const s of [-1, 1]) { line(x + s * 3, y, x + s * 3 + k * s, B - 1, DARK, 2); rect(x + s * 3 + k * s - (s < 0 ? 2 : 0), B - 1, 4, 2, '#8a2c34'); }
  const w = [3, 2, 1, 2][o.f]; rect(x - 11, y - 6, 5, 2, BRASS); quad(x - 13 - (w > 1 ? 1 : 0), y - 5 - w, w > 1 ? 4 : 2, w * 2, BRASS, null, T); quad(x - 13, y - 5, 3, 1, '#c48a24', null, T);
  limb(x - 5, y - 8, x - 8, y - 3, x - 7, y + 1, 1.1, WOOD, null); poly([[x - 5, y - 10], [x + 5, y - 10], [x + 7, y + 2], [x - 7, y + 2]], '#c8402e', folds(4), S); rect(x - 6, y - 1, 13, 1, '#f4cf6a'); poly([[x - 5, y - 9], [x, y - 12], [x + 5, y - 9], [x + 2, y - 6], [x - 3, y - 6]], '#24877c', null, T);
  poly([[x - 6, y - 12], [x + 7, y - 12], [x + 5, y - 10], [x - 4, y - 10]], BRASS, null, T); poly([[x - 4, y - 20], [x + 4, y - 21], [x + 4, y - 12], [x - 4, y - 12]], BONE, null, T); for (const [i, n] of [[-4, 5], [-1, 3], [3, 7]]) { rect(x + i, y - 20, 2, n, '#fff6dc'); dot(x + i + 1, y - 20 + n, '#c8b08c'); } rect(x, y - 23, 1, 3, INK);
  const z = [0, 1, 0, -1][o.f]; poly([[x - 2, y - 24], [x - 1 + z, y - 28], [x + 1 + z, y - 32 - o.f % 2], [x + 3, y - 27], [x + 3, y - 24], [x + 1, y - 22]], '#f08a2c', null, { ...T, edge: '#a8382e' }); rect(x, y - 27, 2, 4, '#ffe48a'); dot(x, y - 28, '#fff6dc');
  const [a, b] = limb(x + 5, y - 9, x + 9, y - 9, x + 8, B - 21, 1.1, WOOD, null); rect(a - 1, b - 1, 3, 3, PALE);
}
function paintDoll(kind, q, v, pose, f, shadow = true) {
  const was = rough(0), K = KIND[kind], c = (COATS[q] ?? COATS.gate)[v % 3], o = { kind, q, v, c, f, [pose]: true, step: pose === 'walk' || pose === 'carry' }, x = X0, base = B - (o.sit ? Math.min(K.hip, 4) : K.hip), y = base - (o.step && f % 2 ? 1 : 0) + (o.work && f === 0 ? 1 : 0);
  if (shadow) for (let j = 0; j < 3; j++) for (let i = -11 + j * 2; i <= 12 - j * 2; i++) if (hash(i >> 1, j, 3) > 0.12) dot(x + i, B - 1 + j, '#3a2030');
  if (kind === 'peg' && q === 'dye') { guide(o); rough(was); return; }
  const A = ARMS[pose](f), n = K.long ?? 1, [sx, sy] = K.arm, [col, tex, w] = K.sleeve(c), low = kind === 'faces' && o.sit ? 6 : 0;
  const end = s => { const [e, h] = s < 0 ? [A[0], A[1]] : [A[2], A[3]]; let hx = h[0] * n, hy = h[1] * n; if (o.carry) { hx = s * 14 - s * sx; hy = B - 25 - (y - sy); } if (kind === 'drum' && (o.work || o.play)) { hx = -s * 1 + s * 4; hy = -8 + ((f % 2 === 0) === (s > 0) ? -2 : 1); } if (o.hang) hy = Math.max(hy, B - 40 - (y - sy)); return { x: x + s * sx, y: y - sy + low, ex: x + s * sx + e[0] * n, ey: y - sy + low + (o.carry ? (hy > 0 ? hy * 0.6 : 2) : e[1] * n), hx: round(x + s * sx + hx), hy: round(y - sy + low + hy) }; };
  const L = end(-1), R = end(1), arm = a => { limb(a.x, a.y, a.ex, a.ey, a.hx, a.hy, w, col, tex); knob(round(a.ex), round(a.ey)); quad(a.hx - 1, a.hy - 1, 3, 3, K.hand, null, T); }, tied = o.work || o.hang || o.carry;
  if (tied) { const k = o.work ? [1, 0, -1, 0][f] : o.hang ? 1 : 0, top = B - UP + 1; thread(L.hx, L.hy, x - 11, top + k); thread(R.hx, R.hy, x + 11, top - k); thread(x - 7, y - 2, x - 7, top); thread(x + 7, y - 2, x + 7, top); }
  arm(L); if (K.both && (o.work || o.play)) K.hold(o, L.hx, L.hy, -1);
  K.legs(o, x, base); K.body(o, x, y, c); arm(R); if (o.work || o.play && kind !== 'horner') K.hold(o, R.hx, R.hy, 1); if (tied) cross(x, B - UP, o.work ? [1, 0, -1, 0][f] : o.hang ? 1 : 0); else { loose(L.hx - 1, L.hy + 2); loose(R.hx + 1, R.hy + 2, 4); }
  rough(was);
}
/** pose: work, play, hang, sit, look, walk, carry. f: 0 to 3. */
export function doll(kind, q, v = 0, pose = 'work', f = 0) { if (!KIND[kind]) kind = 'sack'; v %= 6; return picture(`vdoll ${kind} ${q} ${v % 3} ${pose} ${f}`, W, H, () => paintDoll(kind, q, v, pose, f)); }
const cord = (k, f, n) => picture(`vcord ${k} ${f} ${n}`, 62, 92, () => { for (let a = 0; a < n; a++) for (let j = 0; j < 90; j++) { if (j > 40 && j % 3 === 0) continue; if (j > 62 && j % 2) continue; if (j > 78 && j % 4) continue; dot(floor(31 + (n > 1 ? (a ? 5 : -4) : 0) + k * j * 0.055), 91 - j, (j + f * 4) % 24 < 2 ? '#fff0a8' : j % 5 === 0 ? '#c8902c' : GOLD); } });
/** The strings that hold a doll up from (x, y): they go out of sight, and all of them lean toward the great hall (lean: -1 to 1). */
export function strings(ctx, x, y, cx, cy, clock, lean = 0, n = 2) { stamp(ctx, cord(round(lean * 5), floor(clock / 5) % 6, n), x, y, cx, cy, 2); }
/** How high over a doll's feet its strings are tied, in the world's own pixels. */
export const TIED = UP * 2;

// ---- what the carriers bring to the show: a yoke over the shoulders, and a load at either end of it. (0, 0) is the middle of the yoke.
const hook = (x, y, n) => { line(x, y, x, y + n, '#c8902c'); };
const GOODS = [
  // new arms and legs from the carvers, and a bundle of boards
  k => { hook(-24, 1, 4); at(-24 + k, 0, () => { for (const [i, h, c] of [[-6, 20, '#a86e3c'], [-2, 23, WOOD], [2, 19, '#b87c44']]) quad(i, 4, 4, h, c, grain, S); rect(-6, 10, 12, 2, '#e8c25c'); rect(-6, 18, 12, 2, '#e8c25c'); }); at(24 - k, 0, () => { hook(-3, 1, 5); hook(4, 1, 3); limb(-3, 7, -5, 13, -2, 19, 1.5, PALE, null); knob(-5, 13); shoe(-3, 21, '#8a2c34', -1); limb(4, 5, 7, 11, 4, 16, 1.4, WOOD, null); knob(7, 11); quad(2, 16, 4, 4, PALE, null, T); }); },
  // a great brass horn, and a drum
  k => { hook(-24, 1, 3); at(-24 + k, 0, () => { bar([[3, 5, 1.4], [5, 11, 1.4], [3, 17, 1.6], [-3, 17, 1.8], [-5, 12, 2.6]], '#c48a24', null, T); poly([[-10, 5], [2, 5], [-2, 12], [-7, 12]], BRASS, null, S); quad(-8, 5, 8, 2, PIT, null, { rag: 0, bare: true }); rect(0, 9, 5, 1, PALE); rect(1, 12, 4, 1, PALE); }); at(24 - k, 0, () => { line(0, 1, -6, 8, '#c8902c'); line(0, 1, 6, 8, '#c8902c'); quad(-8, 9, 16, 10, '#a82f48', null, T); for (let i = 0; i < 16; i++) dot(-8 + i, 11 + abs(m(i, 6) - 3) * 2, BONE); quad(-9, 7, 18, 3, BONE, null, T); rect(-8, 18, 17, 2, '#f0be52'); }); },
  // a string of wet masks, and a tub of paint
  k => { hook(-24, 1, 4); at(-24 + k, 0, () => { poly([[-6, 4], [6, 4], [5, 12], [0, 15], [-5, 12]], BONE, null, T); rect(-4, 7, 3, 1, PIT); rect(2, 7, 3, 1, PIT); rect(-1, 11, 3, 2, PIT); rect(-3, 8, 1, 3, '#24877c'); poly([[-4, 16], [6, 16], [5, 23], [1, 26], [-3, 23]], '#e0a030', null, T); rect(-2, 19, 2, 1, PIT); rect(2, 19, 2, 1, PIT); rect(0, 22, 3, 1, '#8a2c34'); }); at(24 - k, 0, () => { line(0, 1, -6, 8, '#6a6484'); line(0, 1, 6, 8, '#6a6484'); poly([[-8, 8], [8, 8], [6, 20], [-6, 20]], '#a4683a', folds(4), T); rect(-7, 12, 15, 1, STEEL); quad(-7, 7, 14, 2, '#c8402e', null, T); for (const [i, n] of [[-5, 5], [-2, 3], [3, 7]]) rect(i, 9, 2, n, '#c8402e'); }); },
  // an empty costume on its hanger, and a rolled curtain with its tassels
  k => { hook(-24, 1, 3); at(-24 + k, 0, () => { line(-6, 7, 0, 4, DARK); line(0, 4, 6, 7, DARK); poly([[-7, 8], [-2, 6], [3, 6], [8, 8], [10, 17], [6, 18], [5, 13], [7, 26], [-6, 26], [-4, 13], [-6, 18], [-9, 17]], '#3a4a94', folds(4), S); rect(-6, 24, 13, 1, GOLD); rect(0, 8, 1, 14, GOLD); quad(-2, 5, 5, 2, BONE, null, T); }); at(24 - k, 0, () => { line(0, 1, -5, 6, '#c8902c'); line(0, 1, 5, 6, '#c8902c'); bar([[-6, 9, 4], [6, 11, 4]], '#a82f3c', (a, b, c) => (m(a - b, 5) === 0 ? tone(c, -0.35) : c), S); rect(-6, 6, 2, 8, GOLD); rect(4, 7, 2, 9, GOLD); for (const i of [-7, -3, 3, 7]) { rect(i, 15, 2, 4, GOLD); dot(i, 19, '#c8902c'); } }); },
];
const YW = 84, yoke = () => { bar([[-31, 2, 1.4], [-14, -1, 1.7], [14, -1, 1.7], [31, 2, 1.4]], '#8a5630', grain, T); };
/** The yoke and its load alone, held by its middle. */
export const goods = q => picture(`vgoods ${q}`, YW, 36, () => at(YW / 2, 5, () => { yoke(); GOODS[q](0); }));
/** A doll of quarter q under its yoke, walking: one picture for each of the four steps, on a wider canvas than a doll alone. */
export const carrier = (kind, q, name, v, f) => picture(`vcarrier ${kind} ${q} ${v % 3} ${f}`, YW, H, () => { const x = YW / 2; at(x, B - 26 - f % 2, () => { yoke(); GOODS[q]([1, 0, -1, 0][f]); }); at(x - X0, 0, () => paintDoll(kind, name, v, 'carry', f)); for (const s of [-1, 1]) for (let j = 0; j < 2; j++) for (let i = -6 + j * 2; i <= 6 - j * 2; i++) dot(x + s * 24 + i, B + j, '#3a2030'); });

// ---- one quarter's look laid over a picture: grey (the colour is out of it), snow, or autumn leaves
const kept = { grey: new WeakMap(), snow: new WeakMap(), fall: new WeakMap(), flash: new WeakMap() };
export const varied = (c, how) => kept[how].has(c);
export function vary(c, how) {
  const m = kept[how]; let r = m.get(c); if (r) return r; r = Object.assign(document.createElement('canvas'), { width: c.width, height: c.height }); if (c.smoke) r.smoke = []; const k = r.getContext('2d'); k.drawImage(c, 0, 0); const im = k.getImageData(0, 0, c.width, c.height), d = im.data, w = c.width, h = c.height;
  if (how === 'grey') for (let i = 0; i < d.length; i += 4) { const l = round((d[i] * 0.34 + d[i + 1] * 0.5 + d[i + 2] * 0.16) * 0.86 + 26); d[i] = l; d[i + 1] = l; d[i + 2] = l + 5; }
  else if (how === 'flash') for (let i = 0; i < d.length; i += 4) { d[i] = 255; d[i + 1] = 244; d[i + 2] = 224; }
  else if (how === 'fall') for (let i = 0; i < d.length; i += 4) { if (d[i + 1] >= d[i] * 0.92 && d[i + 1] > d[i + 2] + 8) { const l = d[i + 1], z = hash((i >> 2) % w >> 2, ((i >> 2) / w | 0) >> 2, 7); d[i] = Math.min(255, l * (z < 0.5 ? 1.42 : 1.3) + 26); d[i + 1] = l * (z < 0.3 ? 0.46 : z < 0.7 ? 0.68 : 0.98); d[i + 2] = l * 0.2; } }
  else { let top = h; for (let y = 0; y < h && top === h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3]) { top = y; break; } const deep = top + (h - top) * (h > 40 ? 0.42 : 0.2); // snow lies on what faces the sky
    const put = (x, y, r2, g2, b2, a = 1) => { const i = (y * w + x) * 4; d[i] = d[i] + (r2 - d[i]) * a; d[i + 1] += (g2 - d[i + 1]) * a; d[i + 2] += (b2 - d[i + 2]) * a; };
    for (let x = 0; x < w; x++) { let run = 0; for (let y = 0; y < h; y++) { const on = d[(y * w + x) * 4 + 3] > 0; if (!on) { run = 0; continue; } const n = 3 + floor(hash(x >> 1, 4, 9) * 3); if (run < n && y < h - 8) put(x, y, ...(run === n - 1 ? [176, 192, 216] : [240, 244, 250])); else if (y < deep && hash(x >> 2, y >> 2, 3) * 0.55 + hash(x >> 4, y >> 3, 5) * 0.6 > 0.42) put(x, y, 226, 234, 244, 0.82); else put(x, y, 150, 170, 206, 0.16); run++; } } }
  k.putImageData(im, 0, 0); m.set(c, r); return r;
}
