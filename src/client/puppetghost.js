// The Puppet Master himself, from hat to tail: a ghost with a mask. His collar, sleeves and tail are one ragged cloth that thins out
// downwards into wisps; his hands float loose from the sleeves and hold the strings. Drawing only. (The fight's stage is puppetart.js.)
// Everything is in dots on one grid: (0, 0) is the middle of the top of his face, whose middle is row 16. Pictures are made once and kept.

import { rounded } from './solid.js';
import { turned, view, ball, drum, limb, tones } from './model3d.js';
import { facePicture, hatPicture, PURPLE } from './puppetart.js';

const { round, floor, abs, sin, cos, hypot, min, max, sign, ceil } = Math;
const W = 184, H = 150, OX = 92, OY = 34; // the sheet, and where (0, 0) is on it
const CLOTH = 'rgb(70,24,102)', COLLAR = 'rgb(104,40,142)', LIGHT = 'rgb(124,78,170)', DARK = 'rgb(16,2,26)', HAND = 'rgb(142,82,190)', GOLD = 'rgb(255,230,150)', PINK = 'rgb(255,60,150)';
const WOOD = 'rgb(206,146,92)', LEG = 'rgb(150,98,60)', DRESS = ['rgb(150,24,88)', 'rgb(92,34,128)'], WISP = 'rgb(112,56,156)', SEE = [0, 0.4, 0.7, 1]; // how much of a dot is there
export const FRAMES = 24, EVERY = 5; // pictures to one slow curl of his tail, ticks to a picture
export const FOOT = 74; // how far under the middle of his face the tail ends, in dots

const hash = (a, b) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };
const mix = (a, b, u) => a + (b - a) * u, both = (a, b, u) => [mix(a[0], b[0], u), mix(a[1], b[1], u)];

class Sheet {
  constructor() { this.c = new Array(W * H).fill(''); this.a = new Uint8Array(W * H); }
  put(x, y, c, a = 3) { x = round(x) + OX; y = round(y) + OY; if (x < 0 || y < 0 || x >= W || y >= H) return; const k = y * W + x; if (this.a[k] > a) return; this.c[k] = c; this.a[k] = a; }
  poly(c, pts, a = 3) {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    for (let y = floor(min(...ys)); y <= max(...ys); y++) for (let x = floor(min(...xs)); x <= max(...xs); x++) {
      let is = false; const px = x + 0.5, py = y + 0.5;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, ay] = pts[i], [bx, by] = pts[j]; if ((ay > py) !== (by > py) && px < (bx - ax) * (py - ay) / (by - ay) + ax) is = !is; }
      if (is) this.put(x, y, c, a);
    }
  }
  line(c, a, b, sag = 0) { const n = max(1, ceil(max(abs(b[0] - a[0]), abs(b[1] - a[1])))); for (let i = 0; i <= n; i++) this.put(mix(a[0], b[0], i / n), mix(a[1], b[1], i / n) + sin(i / n * Math.PI) * sag, c); }
  /** Lays another sheet on this one, with a dark edge `thick` dots wide round what is whole, and a pale one inside it on the left. */
  lay(s, thick = 2, light = false) {
    for (let k = W * 2; k < W * (H - 2); k++) {
      if (s.a[k]) { this.a[k] = max(this.a[k], s.a[k]); this.c[k] = light && s.c[k] === CLOTH && !s.a[k - 1] ? LIGHT : s.c[k]; continue; }
      const near = o => s.a[k + o] === 3;
      if (near(1) || near(-1) || near(W) || near(-W) || (thick > 1 && (near(2) || near(-2) || near(W + 1) || near(W - 1) || near(1 - W) || near(-1 - W)))) { this.c[k] = DARK; this.a[k] = 3; }
    }
  }
}

/** A strip of his cloth along a curve: half as wide as wide(u) says, whole up to `whole`, then coming apart, chunk by chunk, till nothing is left. */
function strip(s, at, long, wide, whole, f, drape = 0) {
  const n = ceil(long * 1.6);
  for (let i = 0; i <= n; i++) {
    const u = i / n, [x, y] = at(u), [x2, y2] = at(min(1, u + 0.02)), [x1, y1] = at(max(0, u - 0.02)), d = hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / d, ny = (x2 - x1) / d, r = wide(u);
    for (let w = -r; w <= r; w += 0.5) for (let h = 0; h <= drape * u; h++) {
      const px = round(x + nx * w), py = round(y + ny * w + h), gone = (u - whole) / (1 - whole);
      if (gone > 0) { const a = hash((px + 200) >> 1, (((py - f * 2 + 480) % 48) >> 1)); if (a < gone * 0.95) continue; s.put(px, py, gone < 0.2 ? CLOTH : WISP, gone < 0.2 ? 3 : gone < 0.6 ? 2 : 1); } else s.put(px, py, CLOTH);
    }
  }
}
const bend = (a, b, c) => u => { const v = 1 - u; return [v * v * a[0] + 2 * v * u * b[0] + u * u * c[0], v * v * a[1] + 2 * v * u * b[1] + u * u * c[1]]; };

const DOWN = ['.HHH..', 'HHHHH.', 'HHHHHH', 'HHHHHH', 'H.H.HH', 'H.H.H.', 'H.H.H.', 'H.H.H.', '..H...'], OUT = ['..HHHHHH.', '.HHH.....', 'HHHHHHHHH', 'HHHH.....', 'HHHHHHHH.', '.HHH.....', '..HHHH...'];
/** A hand, floating: down, up, or out to the side it is on. Gives back where its fingers end. */
function hand(sheet, [x, y], way, s) {
  x = round(x); y = round(y); const h = new Sheet(), rows = way === 'out' ? OUT : way === 'up' ? [...DOWN].reverse() : DOWN, w = rows[0].length, tall = rows.length, turn = way === 'out' ? s < 0 : s > 0;
  const X = i => x - (w >> 1) + (turn ? w - 1 - i : i), Y = j => y - (tall >> 1) + j;
  rows.forEach((r, j) => [...r].forEach((c, i) => { if (c === 'H') h.put(X(i), Y(j), HAND); })); sheet.lay(h, 1);
  return way === 'out' ? [[X(9), Y(0)], [X(9), Y(2)], [X(8), Y(4)]] : [0, 2, 4].map(i => [X(i), Y(way === 'up' ? -1 : i === 2 ? 9 : 8)]);
}
/** A little puppet with its feet at (x, y). l, r: how high its hands are. Gives back where its strings are tied. */
function little(sheet, x, y, l, r, kick, dress, limp) {
  x = round(x); y = round(y); const s = new Sheet();
  if (limp) { s.poly(DRESS[dress], [[x - 7, y - 4], [x + 3, y - 5], [x + 3, y], [x - 7, y]]); s.poly(WOOD, [[x + 3, y - 6], [x + 9, y - 6], [x + 9, y], [x + 3, y]]); s.line(LEG, [x - 8, y - 2], [x - 12, y - 1]); s.put(x + 5, y - 3, DARK); s.put(x + 7, y - 3, DARK); sheet.lay(s, 1); return [[x - 5, y - 6], [x + 5, y - 7], [x + 1, y - 6]]; }
  for (const k of [-1, 1]) for (let i = 0; i < 6; i++) s.put(x + k * (2 + kick * (i > 2 ? 1 : 0)), y - 5 + i, LEG);
  s.line(WOOD, [x - 2, y - 11], [x - 6, y - 10 - l]); s.line(WOOD, [x + 3, y - 11], [x + 7, y - 10 - r]);
  s.poly(DRESS[dress], [[x - 2, y - 13], [x + 3, y - 13], [x + 5, y - 5], [x - 4, y - 5]]); s.poly(WOOD, [[x - 3, y - 19], [x + 4, y - 19], [x + 4, y - 13], [x - 3, y - 13]]); s.put(x - 1, y - 16, DARK); s.put(x + 2, y - 16, DARK);
  sheet.lay(s, 1); return [[x - 6, y - 11 - l], [x, y - 20], [x + 7, y - 11 - r]];
}

// ---- the poses. L, R: where his hands are; way: how they are held; tail: the bend and the end of it; dolls: he has his puppets with him ----
const POSES = {
  stand: { L: [-35, 53], R: [35, 53], way: ['down', 'down'], bend: [0, 64], end: [6, 89], dolls: true },
  loose: { L: [-34, 50], R: [34, 50], way: ['down', 'down'], bend: [0, 64], end: [6, 89] },
  drift: { L: [-39, 45], R: [28, 55], way: ['down', 'down'], bend: [-3, 60], end: [-24, 84], dolls: true, lean: 1 }, // (these face right: the others are turned over for the left)
  wind: { L: [-46, 27], R: [-38, 3], way: ['up', 'up'], bend: [8, 62], end: [18, 82], lean: -2, glare: true },
  lunge: { L: [32, 57], R: [47, 40], way: ['out', 'out'], bend: [-16, 52], end: [-62, 46], lean: 4, glare: true },
  throw: { L: [-40, 26], R: [45, 44], way: ['up', 'out'], bend: [-2, 62], end: [-14, 87], lean: 1, glare: true },
  cards: { L: [-45, 32], R: [45, 32], way: ['up', 'up'], bend: [0, 64], end: [4, 89], glare: true, cards: true },
  pull: { L: [-34, 8], R: [34, 8], way: ['up', 'up'], bend: [0, 62], end: [-5, 86], glare: true },
  hurt: { L: [-44, 16], R: [42, 24], way: ['up', 'up'], bend: [-8, 58], end: [16, 82], lean: -2 },
  dazed: { L: [-32, 60], R: [31, 63], way: ['down', 'down'], bend: [4, 58], end: [-20, 78], dolls: true, limp: true },
  hung: { L: [-43, 28], R: [43, 28], way: ['up', 'up'], bend: [0, 64], end: [5, 89] },
  grab: { L: [-50, 24], R: [50, 24], way: ['down', 'down'], bend: [0, 64], end: [6, 89] },
  fallen: { L: [-34, 47], R: [30, 54], way: ['down', 'down'], bend: [14, 56], end: [76, 49], flat: true },
  peek: { L: [-19, 25], R: [19, 25], way: ['down', 'down'], bend: [0, 50], end: [0, 52], none: true },
  grip: { L: [-17, 25], R: [17, 25], way: ['down', 'down'], bend: [0, 50], end: [0, 52], none: true, bare: true },
};
export const POSE_NAMES = Object.keys(POSES);

/** Makes a picture of all of him but his face and hat. */
function draw(name, turn, f, { tail, gone, slack, from, u }) {
  const A = POSES[name], B = from ? POSES[from] : A, k = from ? u / 4 : 1, on = v => (turn < 0 ? [-v[0], v[1]] : v), side = i => (turn < 0 ? 1 - i : i);
  const get = (P, i) => { const v = P[side(i) ? 'R' : 'L']; return P === A || from ? on(v) : v; };
  const beat = f / FRAMES * Math.PI * 2, still = A.limp || A.flat ? 0.3 : 1, sheet = new Sheet(), cloth = new Sheet();
  const hands = [0, 1].map(i => { const v = both(get(B, i), get(A, i), k), work = A.dolls && !A.limp ? max(0, sin(beat + i * Math.PI)) * -6 : 0; if (slack?.[i]) { v[0] = (i ? 1 : -1) * 27; v[1] = 60; } return [v[0] + sin(beat + i * 2) * 1.2 * still, v[1] + work + cos(beat + i * 2.4) * 1.5 * still]; });
  // the tail: whole for less than half of its way, curling like smoke
  const b = on(both(B.bend, A.bend, k)), e = on(both(B.end, A.end, k)), short = tail / 6, spine = bend([0, 36], b, e), root = min(1, short * (1 - gone * 0.9));
  const flat = A.flat, at = v => { const w = v * root, [x, y] = spine(w), c = sin(beat - w * 4.6) * 9 * w * w * still; return flat ? [x, y + c * 0.4] : abs(e[0]) > 50 ? [x, y + c] : [x + c, y]; };
  if (!A.none && root > 0.12) {
    const long = hypot(e[0], e[1] - 36) * root * 1.1; strip(cloth, at, long, v => mix(13, 1.6, v ** 0.75) - sin(min(1, v * 3) * Math.PI) * 1.6, max(0, 0.46 - gone * 0.6), f);
    for (const [v, s, w] of [[0.2, -1, 9], [0.3, 1, 10], [0.47, -1, 9], [0.58, 1, 8]]) { // torn points down both its sides, like the collar's
      if (v > 1 - gone * 1.6) continue; const [x, y] = at(v), [x2, y2] = at(v + 0.16), [x1, y1] = at(v - 0.05), d = hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / d * s, ny = (x2 - x1) / d * s, r = mix(13, 3, v ** 0.8) * 0.6;
      cloth.poly(CLOTH, [[x1 + nx * r, y1 + ny * r], [x2 + nx * (r + w * 0.75), y2 + ny * (r + w * 0.75)], [x2 + nx * r * 0.3, y2 + ny * r * 0.3]], v > 0.5 ? 2 : 3);
    }
  }
  // the sleeves, out of the points of the collar, wider and thinner to their ends
  hands.forEach((h, i) => {
    const s = i ? 1 : -1; if (A.none || gone > 0.85) return; const a = h[0] * s < -8 ? [-s * 7, 27] : [s * 15, 30], d = hypot(h[0] - a[0], h[1] - a[1]) || 1, stop = 1 - 11 / d, w = both(a, h, max(0.2, stop)), m = [mix(a[0], w[0], 0.55) + s * 3, mix(a[1], w[1], 0.45) - 3];
    const path = bend(a, m, w); strip(cloth, path, d, v => 3.4 + v * 2.4, 0.86 - gone * 0.7, f, 5 * min(1, abs(w[0] - a[0]) / 16));
    const [ax, ay] = path(0.8), [bx, by] = w, g = hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / g, uy = (by - ay) / g; // the torn end of it
    if (gone < 0.4) for (const [q, long] of [[-5, 6], [0.5, 4], [6, 7]]) cloth.poly(CLOTH, [[ax - uy * (q - 2.5), ay + ux * (q - 2.5)], [bx + ux * long - uy * q, by + uy * long + ux * q + (q > 0 ? 3 : 0)], [ax - uy * (q + 2.5), ay + ux * (q + 2.5) + (q > 0 ? 3 : 0)]]);
  });
  // the collar, and what hangs off it
  if (gone < 0.97 && !A.bare) { const P = p => [...p, ...p.slice().reverse().map(([x, y]) => [1 - x, y])]; cloth.poly(CLOTH, P([[0, 22], [7, 24], [15, 18], [16, 25], [27, 25], [21, 31], [23, 38], [15, 36], [12, 44], [6, 39], [0, 46]])); }
  sheet.lay(cloth, 2, true);
  if (gone < 0.97 && !A.bare) { const c = new Sheet(); for (const s of [-1, 1]) c.poly(COLLAR, [[0.5, 24], [0.5 + s * 14, 20], [0.5 + s * 12, 28], [0.5 + s * 7, 26], [0.5 + s * 5, 33], [0.5, 36]]); for (let k = 0; k < c.a.length; k++) if (c.a[k] && sheet.c[k] === CLOTH) sheet.c[k] = COLLAR; ['.qqq.', 'qpqpq', 'qpppq', 'qpppq', '.qpq.', '.qpq.', '..q..'].forEach((r, j) => [...r].forEach((v, i) => { if (v !== '.') sheet.put(i - 2, 30 + j, v === 'p' ? PINK : DARK); })); }
  // hands, strings and puppets
  const tips = gone > 0.75 ? null : hands.map((h, i) => hand(sheet, h, slack?.[i] ? 'down' : (from && k < 0.5 ? B : A).way[side(i)], i ? 1 : -1));
  if (slack) hands.forEach((h, i) => { if (slack[i] && tips) tips[i].forEach(([x, y], q) => sheet.line(GOLD, [x, y], [x + sin(beat + q) * 2, y + 6 + q * 3])); });
  if (A.dolls && !from && tail >= 6 && tips) tips.forEach((t, i) => {
    const up = max(0, sin(beat + i * Math.PI)), way = round(sin(beat * 2 + i)), limp = A.limp, x = hands[i][0] + (limp ? (i ? 5 : -5) : 0), ties = little(sheet, x, (limp ? 80 : 90) - up * 4, limp ? 0 : up * 5 + way, limp ? 0 : (1 - up) * 4 - way, limp ? 0 : up > 0.5 ? 1 : 0, i, limp);
    t.slice().sort((p, q) => p[0] - q[0]).forEach((p, q) => sheet.line(GOLD, p, ties[q], limp ? 5 - q * 3 : 0));
  });
  if (A.cards && tips) hands.forEach(([x, y]) => { for (const q of [-1, 0, 1]) { const c = new Sheet(), cx = round(x) + q * 6, cy = round(y) - 11 - (q ? 0 : 2); c.poly('rgb(240,230,206)', [[cx - 2, cy - 3], [cx + 3, cy - 3], [cx + 3, cy + 4], [cx - 2, cy + 4]]); c.put(cx, cy, 'rgb(146,18,50)'); c.put(cx, cy + 1, 'rgb(146,18,50)'); sheet.lay(c, 1); } });
  // loose dots, drifting off him and fading
  if (!A.none && short > 0.8) for (let i = 0; i < 20 + gone * 24; i++) {
    const p = (f / FRAMES + hash(i, 1)) % 1, q = mix(0.4 - gone * 0.3, 1, hash(i, 2)), [x, y] = at(q), a = p < 0.35 ? 3 : p < 0.7 ? 2 : 1, big = p < 0.4 && i % 3 === 0 ? 2 : 1, dx = (hash(i, 3) - 0.5) * 30 * p + (e[0] > 0 ? 1 : -1) * p * 5, dy = -p * (6 + hash(i, 4) * 14 + gone * 30);
    for (let j = 0; j < big; j++) for (let l = 0; l < big; l++) sheet.put(x + (hash(i, 5) - 0.5) * 16 + dx + j, y + dy + l, i % 3 ? WISP : LIGHT, a);
  }
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), ctx = c.getContext('2d');
  for (let y = 0; y < H; y++) for (let x = 0; x < W;) { const i = y * W + x, a = sheet.a[i]; let n = 1; if (a) { while (x + n < W && sheet.a[i + n] === a && sheet.c[i + n] === sheet.c[i]) n++; ctx.globalAlpha = SEE[a]; ctx.fillStyle = sheet.c[i]; ctx.fillRect(x, y, n, 1); } x += n; }
  return Object.assign(c, { tips: tips ?? [[], []], hands, lean: round(mix(B.lean ?? 0, A.lean ?? 0, k)) * turn, glare: A.glare });
}

const kept = new Map();
/** One picture of him. from, u: on his way from another pose, u of 4 quarters there. tail: sixths of it that are out. gone: tenths of him that are dissolved. slack: which hands hang free. */
function pictureOf(name, turn, f, o) {
  const key = `${name} ${turn} ${f} ${o.from ?? ''}${o.u} ${o.tail} ${o.gone} ${o.slack ?? ''}`; let c = kept.get(key);
  if (c) { kept.delete(key); kept.set(key, c); return c; }
  c = rounded(draw(name, turn, f, { ...o, gone: o.gone / 10 })); c.key = key; kept.set(key, c); if (kept.size > 240) kept.delete(kept.keys().next().value); return c;
}

// ---- him as a body, for when he is out on the boards: the same poses made of solid parts, seen from whichever side you are ----
const SHELL = new Map(), SKY = 96, PITCH = 0.2, CP = cos(PITCH), SP = sin(PITCH), FOOT3 = 130;
const up = y => (SKY - y) / CP; // from a dot's height on the sheet to a height in the model
const T = { cloth: ['#7a34a8', '#4f1a74', '#37105a', '#220838'], collar: ['#9a4cc4', '#6c2a92', '#4c1a6c', '#2e0c46'], hand: ['#b684e0', '#8e52be', '#693494', '#45206a'], hat: ['#563084', '#2a1042', '#1c0830', '#10021c'], hood: ['#6a2a90', '#46186a', '#32104e', '#200834'],
  wood: tones('#ce925c'), leg: tones('#96623c'), dress: [tones('#a81a62'), tones('#5c2280')], gold: tones('#ffe696'), pink: ['#ffd6ea', '#ff3c96', '#c42870', '#8c1a50'], card: tones('#e6dcc0'), red: tones('#b01840'), dark: tones('#14041e'), wisp: ['#9a62c8', '#70389c', '#522478', '#361250'] };
const solidBall = (x, y, z, r, t, id) => ball(x, up(y), z, r, r / 1, r, t, id);
const join = (pts, t, id) => limb(pts.map(([x, y, z, r]) => [x, up(y), z, r]), t, id);
/** His mask: a curved shell, each dot of the drawn face a bead on it. */
function maskShell(cracks, flash, dim, look, glare, lean) {
  const key = `${cracks} ${flash} ${dim} ${look} ${glare} ${lean}`; let list = SHELL.get(key); if (list) return list;
  const m = document.createElement('canvas'); m.width = 25; m.height = 32;
  const g = m.getContext('2d', { willReadFrequently: true }); g.drawImage(facePicture('split', PURPLE, cracks, flash), 0, 0);
  const dot = (i, j, w, h, col) => { g.fillStyle = col; g.fillRect(i, j, w, h); };
  dot(12, 6, 1, 25, '#22083a'); const eye = dim ? '#8c2860' : '#ff3c96'; dot(6 + look, 12, 2, dim ? 1 : 2, eye); dot(17 + look, 13, 2, dim ? 1 : 2, eye);
  if (!dim) { dot(6 + look, 12, 1, 1, '#ffd6ea'); dot(17 + look, 13, 1, 1, '#ffd6ea'); }
  if (glare) { dot(5 + look, 11, 1, 1, '#ff3c96'); dot(19 + look, 12, 1, 1, '#ff3c96'); }
  const d = g.getImageData(0, 0, 25, 32).data; list = [];
  for (let j = 0; j < 32; j++) for (let i = 0; i < 25; i++) {
    const q = (j * 25 + i) * 4; if (d[q + 3] < 128) continue;
    const hex = `#${[0, 1, 2].map(k => d[q + k].toString(16).padStart(2, '0')).join('')}`, ax = (i - 11.5) / 13.5, ay = (j - 15) / 19;
    const z = 3 + 9 * Math.sqrt(max(0.05, 1 - ax * ax)) + 2 * max(0, 1 - ay * ay), set = tones(hex);
    const p = ball(i - 12 + lean, up(j + 0.5), z, 1.15, 1.15, 1.15, set, 'mask'); p.skin = () => [set, ax * 0.9, -ay * 0.45, 1]; list.push(p);
  }
  SHELL.set(key, list); return list;
}
function body(name, turn, f, { tail, gone, slack, from, u, cracks, flash, dim, look, bare }) {
  const A = POSES[name], B = from ? POSES[from] : A, k = from ? u / 4 : 1, on = v => (turn < 0 ? [-v[0], v[1]] : v), side = i => (turn < 0 ? 1 - i : i);
  const get = (P, i) => { const v = P[side(i) ? 'R' : 'L']; return P === A || from ? on(v) : v; };
  const beat = f / FRAMES * Math.PI * 2, still = A.limp || A.flat ? 0.3 : 1, parts = [], add = (...p) => parts.push(...p.flat());
  const lean = round(mix(B.lean ?? 0, A.lean ?? 0, k)) * turn;
  const hands = [0, 1].map(i => { const v = both(get(B, i), get(A, i), k), work = A.dolls && !A.limp ? max(0, sin(beat + i * Math.PI)) * -6 : 0; if (slack?.[i]) { v[0] = (i ? 1 : -1) * 27; v[1] = 60; } return [v[0] + sin(beat + i * 2) * 1.2 * still, v[1] + work + cos(beat + i * 2) * 1.5 * still]; });
  const HZ = hands.map((h, i) => (slack?.[i] ? 2 : A.flat ? 8 : 13)); // how far forward his hands float
  // head: the hood behind, the mask in front, the hat on top
  add(ball(lean, up(15), -1, 10.5, 14 / CP, 10, T.hood, 'hood'), maskShell(cracks, flash, dim, look, A.glare, lean), join([[lean + 0.5, 13, 13, 1.3], [lean + 0.5, 18, 17, 1.5]], T.collar, 'mask')); // (and a nose)
  if (!bare && gone < 0.9) {
    const hx = lean; add(drum(hx, up(3), up(-15), 1, 10, 9, T.hat, 'hat'), drum(hx, up(-12), up(-16), 1, 11.6, 10.5, T.hat, 'hat'), drum(hx, up(6), up(2.5), 1, 13, 12, T.hat, 'brim'), drum(hx, up(-6), up(-8), 1, 10.4, 9.4, T.collar, 'band'));
    for (const s of [-1, 1]) add(join([[hx + s * 11, 5, 1, 2.2], [hx + s * 14, 1, 1, 0.6]], T.hat, 'brim'));
  }
  // chest and collar
  if (gone < 0.97 && !A.bare) {
    add(ball(0, up(33), -1, 13, 11, 9, T.cloth, 'chest'), ball(0, up(41), -1, 10, 10, 8, T.cloth, 'chest'));
    for (const s of [-1, 1]) {
      for (const [tx, ty, tz, r] of [[15, 18, 2, 4.5], [27, 25, -1, 5], [23, 38, 3, 4.5], [12, 44, 5, 4]]) add(join([[s * 6, 31, 2, r], [s * tx, ty, tz, 0.6]], T.cloth, `spike${s}${ty}`));
      for (const [tx, ty] of [[14, 20], [12, 28], [5, 34]]) add(join([[s * 2, 27, 8, 2.8], [s * tx, ty, 7, 0.6]], T.collar, `lapel${s}`));
    }
    add(ball(0.5, up(37), 12, 2.8, 3.6, 2, T.pink, 'heart'), ball(0.5, up(34), 11.5, 1.8, 1.8, 1.5, T.pink, 'heart'));
  }
  // the tail: curling round behind him and back as it goes
  const b = on(both(B.bend, A.bend, k)), e = on(both(B.end, A.end, k)), short = tail / 6, spine = bend([0, 36], b, e), root = min(1, short * (1 - gone * 0.9));
  const at = v => { const w = v * root, [x, y] = spine(w), c = sin(beat - w * 4.6) * 9 * w * w * still; return A.flat ? [x, y + c * 0.4, -2] : abs(e[0]) > 50 ? [x, y + c, -2 - w * 8] : [x + c, y, sin(w * 3.4 + beat) * 11 * w]; };
  if (!A.none && root > 0.12) {
    const N = 12, whole = 0.62 - gone * 0.5;
    add(join(Array.from({ length: N + 1 }, (_, i) => { const v = i / N * whole, [x, y, z] = at(v); return [x, y, z, mix(11.5, 2.5, v ** 0.8)]; }), T.cloth, 'tail'));
    for (const [v, s] of [[0.14, -1], [0.22, 1], [0.38, -1], [0.46, 1]]) { if (v > whole) continue; const [x, y, z] = at(v), [x2, y2, z2] = at(v + 0.16); add(join([[x + s * 5, y, z, 3.5], [x2 + s * 13, y2, z2, 0.5]], T.cloth, `torn${v}`)); }
    for (let i = 0; i < 34; i++) { const v = whole + (1 - whole) * hash(i, 2), [x, y, z] = at(v), p = (f / FRAMES + hash(i, 1)) % 1, r = max(0.6, (1 - v) * 7 * (1 - p)); add(solidBall(x + (hash(i, 3) - 0.5) * 12 * (v + p * 0.5), y - p * 5, z + (hash(i, 4) - 0.5) * 12, r, i % 3 ? T.wisp : T.cloth, 'wisp')); }
  }
  // arms in wide sleeves, then the hands loose beyond them
  const tips = [[], []];
  hands.forEach((h, i) => {
    const s = i ? 1 : -1, z = HZ[i];
    if (!A.none && gone <= 0.85) {
      const a = h[0] * s < -8 ? [-s * 7, 27] : [s * 15, 30], d = hypot(h[0] - a[0], h[1] - a[1]) || 1, w = both(a, h, max(0.2, 1 - 11 / d)), m = [mix(a[0], w[0], 0.55) + s * 5, mix(a[1], w[1], 0.55) - 3], path = bend(a, m, w);
      add(join([0, 0.25, 0.5, 0.75, 1].map(v => { const [x, y] = path(v); return [x, y, mix(1, z - 3, v), 3.6 + v * 2.6]; }), T.cloth, `arm${i}`));
      const [ax, ay] = path(0.8), g = hypot(w[0] - ax, w[1] - ay) || 1, ux = (w[0] - ax) / g, uy = (w[1] - ay) / g;
      for (const q of [-5, 0.5, 6]) add(join([[w[0] - uy * q * 0.8, w[1] + ux * q * 0.8, z - 3, 2.6], [w[0] + ux * 6 - uy * q, w[1] + uy * 6 + ux * q + 2, z - 3, 0.5]], T.cloth, `cuff${i}`));
    }
    if (gone > 0.75) return;
    const way = slack?.[i] ? 'down' : (from && k < 0.5 ? B : A).way[side(i)], dir = way === 'up' ? [0, -1] : way === 'out' ? [s, 0] : [0, 1], [x, y] = h, id = `hand${i}`;
    add(solidBall(x, y, z, 3.4, T.hand, id));
    for (const q of [-1, 0, 1]) { const px = x + (dir[1] ? q * 2.4 : dir[0] * 3), py = y + (dir[1] ? dir[1] * 3 : q * 2.4), tip = [px + dir[0] * 4 + (dir[1] ? q * 0.6 : 0), py + dir[1] * (q ? 4 : 5)]; add(join([[px, py, z + 1, 1.3], [tip[0], tip[1], z + 2, 0.8]], T.hand, id)); tips[i].push([tip[0], tip[1], z + 2]); }
    add(join([[x - s * 2, y, z, 1.4], [x - s * 5, y + dir[1] * 2 + (dir[1] ? 0 : 3), z + 2, 0.8]], T.hand, id));
    if (slack?.[i]) tips[i].forEach(([tx, ty, tz], q) => add(join([[tx, ty, tz, 0.55], [tx + sin(beat + q) * 2, ty + 6 + q * 3, tz, 0.55]], T.gold, 'string')));
  });
  // the little ones he works
  if (A.dolls && !from && tail >= 6 && gone <= 0.75) tips.forEach((t, i) => {
    const raised = max(0, sin(beat + i * Math.PI)), wag = round(sin(beat * 2 + i)), limp = A.limp, x = hands[i][0] + (limp ? (i ? 5 : -5) : 0), y = (limp ? 80 : 90) - raised * 4, l = limp ? 0 : raised * 5 + wag, r = limp ? 0 : (1 - raised) * 4 - wag, kick = limp ? 0 : raised * 2, z = HZ[i] + 2, id = `doll${i}`;
    for (const s of [-1, 1]) add(join([[x + s * 2, y - 6, z, 1.2], [x + s * (2 + kick), y, z + (s > 0 ? kick : 0), 1.2]], T.leg, `${id}leg`));
    add(solidBall(x, y - 7.5, z, 3.8, T.dress[i], id), solidBall(x, y - 11, z, 2.8, T.dress[i], id), solidBall(x, y - 16, z, 3.8, T.wood, `${id}head`));
    for (const s of [-1, 1]) add(solidBall(x + s * 1.4, y - 16.5, z + 3.6, 0.75, T.dark, `${id}eye`), join([[x + s * 2, y - 11, z, 0.9], [x + s * 6, y - 10 - (s < 0 ? l : r), z + 1, 0.9]], T.wood, `${id}arm`));
    const ties = [[x - 6, y - 11 - l, z + 1], [x, y - 20, z], [x + 6, y - 11 - r, z + 1]];
    t.slice().sort((p, q) => p[0] - q[0]).forEach(([tx, ty, tz], q) => add(join([[tx, ty, tz, 0.5], [ties[q][0], ties[q][1], ties[q][2], 0.5]], T.gold, 'string')));
  });
  if (A.cards && gone <= 0.75) hands.forEach(([x, y], i) => { for (const q of [-1, 0, 1]) { const cx = x + q * 6.5, cy = y - 11 - (q ? 0 : 2), z = HZ[i] + 1 - abs(q) * 2; add(ball(cx, up(cy), z, 2.9, 4.2, 1.2, T.card, `card${i}${q}`), ball(cx, up(cy), z + 1.3, 1.1, 1.4, 0.6, T.red, `pip${i}${q}`)); } });
  return { parts, hands: hands.map((h, i) => [h[0], h[1], HZ[i]]), tips };
}
/** His body from one side, and where the ends of his hands come to in that picture, in dots of the flat sheet. */
function seenFrom(key, yaw, name, turn, f, o) {
  let made = null; const make = () => made ??= body(name, turn, f, o);
  const picture_ = turned(`ghost3 ${key}`, yaw, a => view(make().parts, a, { W, H, foot: FOOT3, edge: '#10021a', pitch: PITCH }));
  const angle = round(yaw / STEP) * STEP, cy = cos(angle), sy = sin(angle), of = make();
  const on = ([x, y, z]) => [x * cy + z * sy, FOOT3 - (SP * sy * x + CP * up(y) - SP * cy * z) - OY];
  return { picture: picture_, hands: of.hands.map(on), tips: of.tips.map(t => t.map(on)) };
}
const STEP = Math.PI / 12;
/**
 * Him: the middle of his face at (x, y), s pixels to a dot. pose: see POSES; turn: 1 to the right, -1 to the left; age: ticks since he took the pose
 * (with `from`, he comes out of that one). Gives back { hands, tips }: where his hands and fingers are, in pixels.
 */
export function ghost(g, x, y, s, pose = 'stand', { clock = 0, turn = 1, from = null, age = 99, tail = 6, gone = 0, slack = null, cracks = 0, hurt = 0, bare = false, head = true, body = true, dim = false, quick = 4, yaw = null } = {}) {
  const u = min(4, floor(age / quick)), going = from && from !== pose && u < 4 ? from : null, f = floor(clock / EVERY) % FRAMES, ctx = g.ctx;
  const c = pictureOf(pose, turn, ((f % FRAMES) + FRAMES) % FRAMES, { from: going, u: going ? u : 4, tail, gone: round(gone * 10), slack: slack?.map(v => (v ? 1 : 0)) });
  const left = round(x - s / 2), top = round(y - 16 * s), smooth = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  if (yaw !== null && body) { // out on the boards: a body, seen from where you are
    const flash = hurt % 6 > 2, look = c.glare ? turn : round(sin(clock * 0.03));
    const o = { tail: round(tail), gone: round(gone * 10) / 10, slack, from: going, u: going ? u : 4, cracks, flash, dim, look, bare };
    const seen = seenFrom(`${c.key} ${cracks} ${flash} ${dim} ${look} ${bare}`, yaw, pose, turn, f, o);
    ctx.drawImage(seen.picture, left + s / 2 - OX * s, top - OY * s, W * s, H * s); ctx.imageSmoothingEnabled = smooth;
    const at = ([a, b]) => [left + s / 2 + a * s, top + b * s];
    return { hands: seen.hands.map(at), tips: seen.tips.map(t => t.map(at)) };
  }
  if (body) ctx.drawImage(c, left - OX * s, top - OY * s, W * s, H * s);
  if (head) {
    const hx = left + (c.lean - 12) * s, dot = (i, j, w, h) => ctx.fillRect(hx + i * s, top + j * s, w * s, h * s), face = facePicture('split', PURPLE, cracks, hurt % 6 > 2);
    ctx.drawImage(face, hx, top, face.width * s, face.height * s); ctx.fillStyle = 'rgb(34,8,50)'; dot(12, 6, 1, 25);
    const look = c.glare ? turn : round(sin(clock * 0.03)); ctx.fillStyle = dim ? 'rgb(140,40,96)' : PINK; dot(6 + look, 12, 2, dim ? 1 : 2); dot(17 + look, 13, 2, dim ? 1 : 2);
    if (!dim) { ctx.fillStyle = 'rgb(255,214,234)'; dot(6 + look, 12, 1, 1); dot(17 + look, 13, 1, 1); }
    if (c.glare) { ctx.fillStyle = PINK; dot(5 + look, 11, 1, 1); dot(19 + look, 12, 1, 1); }
    if (!bare) { const hat = hatPicture(); ctx.drawImage(hat, hx - 2 * s, top - 16 * s, hat.width * s, hat.height * s); }
  }
  ctx.imageSmoothingEnabled = smooth; const px = ([a, b]) => [left + a * s, top + b * s];
  return { hands: c.hands.map(px), tips: c.tips.map(t => t.map(px)) };
}
/** A gold string in squares of s pixels, on his grid. */
export function thread(g, [ax, ay], [bx, by], s, sag = 0, ink = [255, 230, 150]) {
  const n = max(1, ceil(max(abs(bx - ax), abs(by - ay)) / s)); g.color(...ink);
  for (let i = 0; i <= n; i++) g.ctx.fillRect(round((ax + (bx - ax) * i / n) / s) * s, round((ay + (by - ay) * i / n + sin(i / n * Math.PI) * sag) / s) * s, s, s);
}
