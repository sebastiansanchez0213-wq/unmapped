// The town's dolls: cloth, wood and stitching, on thin gold strings. No round eyes: stitched slits, one button, or nothing.
// Each kind has its trade in its hands. Everything is painted once, 4 pixels a dot, and kept. Drawing only.

import { picture, stamp, tone, mix, hash, rect, dot, quad, poly, lump, bar, line, rough } from './dots.js';

const { round, sin, cos, floor, abs, PI } = Math;
const WOOD = '#c08a54', DARK = '#6a4428', PALE = '#e0c08c', INK = '#24121a', GOLD = '#ffc83c', S = { rag: 0 };
export const W = 40, H = 46, B = 42; // the picture, and the row its feet stand on
const grain = (x, y, c) => (y % 5 === 0 && (x + y) % 3 ? tone(c, -0.16) : c), weft = (x, y, c) => ((x + y) % 4 === 0 ? tone(c, -0.13) : (x - y + 80) % 4 === 0 ? tone(c, 0.08) : c);
const stripe = (a, b) => (x, y) => (floor(y / 2) % 3 === 1 ? b : a), check = (a, b) => (x, y) => ((floor(x / 3) + floor(y / 3)) % 2 ? b : a);
const joint = (x, y) => { rect(x - 1, y - 1, 3, 3, DARK); dot(x, y, PALE); };
const COATS = { gate: [['#a8583a', '#e0b070'], ['#5a7a4a', '#d8c48c'], ['#8a5a3a', '#e8c890']], wool: [['#3f6a8a', '#e4d4b0'], ['#8a3a48', '#e8c878'], ['#4a5a8a', '#d8d0c0']], dye: [['#d8604a', '#f4d08a'], ['#4a8a7a', '#f0e0b8'], ['#8a5aa0', '#f4c0a0']], loom: [['#7a4a78', '#e8b868'], ['#a03c50', '#f0d8a8'], ['#4a4a78', '#d8a8b0']] };
/** Stitches along a line. */
const stitch = (x0, y0, n, c = INK) => { for (let i = 0; i < n; i++) if (i % 3 !== 2) dot(x0 + i, y0, c); for (let i = 1; i < n; i += 3) { dot(x0 + i, y0 - 1, c); dot(x0 + i, y0 + 1, c); } };
const button = (x, y, c = '#d8604a') => { rect(x - 1, y - 1, 3, 3, c); dot(x, y, INK); dot(x - 1, y - 1, tone(c, 0.4)); };
function face(x, y, v) { if (v % 3 === 0) { stitch(x - 5, y, 4); stitch(x + 2, y, 4); } else if (v % 3 === 1) { button(x - 3, y, '#4a8a7a'); stitch(x + 2, y, 4); } else { line(x - 4, y, x - 2, y, INK); line(x + 2, y, x + 4, y, INK); } for (let i = -3; i <= 3; i++) dot(x + i, y + 4 + (abs(i) === 3 ? -1 : 0), '#7a2430'); for (const i of [-2, 0, 2]) dot(x + i, y + 5, '#7a2430'); }

/** What it does with its arms: [left elbow, left hand, right elbow, right hand], each from its shoulder. */
const ARMS = {
  hang: () => [[-4, -4], [-6, -10], [4, -4], [6, -10]], sit: () => [[-3, 4], [0, 7], [3, 4], [0, 7]], look: f => [[-4, 3], [-2 + f, 0], [4, 3], [2 - f, 0]],
  work: f => [[-3, 3], [2, 5], [4, 1 - [0, 2, 4, 2][f]], [8, 3 - [0, 4, 8, 4][f]]], play: f => [[-3, 1], [2, -2 - (f % 2)], [4, 1], [6, -1 - (f % 2)]], carry: () => [[-3, 2], [-1, 5], [3, 2], [4, 5]], walk: f => [[-3, 3], [-4 + f, 6], [3, 3], [4 - f, 6]],
};
const BODY = { // shoulder height above the feet, and how each kind is built
  peg(x, y, c, v) { quad(x - 5, y, 11, 13, c[0], stripe(c[0], c[1]), S); lump(x, y - 6, 6, 6, WOOD, grain, { ...S, k: 0.03 }); rect(x - 6, y - 13, 13, 2, DARK); quad(x - 4, y - 17, 9, 5, c[0], null, S); face(x, y - 6, v); },
  joint(x, y, c, v) { poly([[x - 6, y], [x + 7, y], [x + 4, y + 7], [x + 5, y + 13], [x - 4, y + 13], [x - 3, y + 7]], WOOD, grain, S); joint(x, y + 7); lump(x, y - 6, 5, 6, PALE, grain, { ...S, k: 0.02 }); line(x, y - 11, x, y - 2, tone(PALE, -0.25)); stitch(x - 3, y - 6, 7, DARK); },
  sack(x, y, c, v) { lump(x, y + 6, 8, 8, '#c8a878', weft, { ...S, k: 0.05 }); lump(x, y - 5, 6, 5, '#c8a878', weft, { ...S, k: 0.05 }); rect(x - 3, y, 7, 2, c[0]); poly([[x - 3, y - 10], [x - 5, y - 14], [x, y - 12], [x + 4, y - 15], [x + 3, y - 10]], '#b89868', weft, S); quad(x + 1, y + 6, 6, 5, c[0], check(c[0], c[1]), S); face(x, y - 5, v + 1); },
  horner(x, y, c, v) { quad(x - 6, y, 13, 14, c[0], (p, q, k) => (abs(p - x) < 1 ? c[1] : q % 4 === 1 && abs(p - x) < 5 ? tone(c[1], -0.1) : k), S); for (const s of [-1, 1]) bar([[x + s * 4, y - 9, 2.4], [x + s * 9, y - 12, 2.2], [x + s * 11, y - 7, 1.6], [x + s * 8, y - 5, 1]], '#e8d8b8', (p, q, k) => ((p + q) % 3 === 0 ? '#a8505a' : k), S); lump(x, y - 6, 6, 6, '#d8c09c', weft, { ...S, k: 0.03 }); face(x, y - 6, v); },
  drum(x, y, c, v) { quad(x - 8, y + 1, 17, 12, c[0], (p, q, k) => ((p + q * 2) % 7 === 0 ? c[1] : k), S); rect(x - 9, y, 19, 2, '#f0e4c8'); rect(x - 9, y + 12, 19, 2, DARK); lump(x, y - 6, 5, 5, PALE, grain, { ...S, k: 0.02 }); poly([[x - 5, y - 10], [x, y - 17], [x + 6, y - 10]], c[1], stripe(c[1], c[0]), S); face(x, y - 6, v); },
  pot(x, y, c, v) { quad(x - 6, y, 13, 14, '#e4d4b8', (p, q, k) => (hash(p >> 1, q >> 1, v) > 0.72 ? [c[0], c[1], '#4a8a9a'][(p + q) % 3] : k), S); lump(x, y - 5, 5, 5, PALE, null, { ...S, k: 0.02 }); quad(x - 6, y - 16, 13, 8, '#9a9098', null, S); rect(x - 5, y - 16, 11, 2, c[0]); for (const [i, n] of [[-5, 4], [-2, 7], [3, 5]]) rect(x + i, y - 14, 2, n, c[0]); face(x, y - 4, v); },
  faces(x, y, c, v) { poly([[x - 5, y], [x + 6, y], [x + 9, y + 14], [x - 8, y + 14]], c[0], weft, S); lump(x, y - 6, 6, 7, '#f4ead8', null, { ...S, k: 0.01 }); line(x - 4, y - 7, x - 2, y - 8, INK); line(x + 2, y - 8, x + 4, y - 7, INK); for (let i = -4; i <= 4; i++) dot(x + i, y - 2 - (abs(i) > 2 ? 1 : 0), '#c23c4a'); rect(x - 5, y - 5, 2, 2, '#f0a0a0'); rect(x + 4, y - 5, 2, 2, '#f0a0a0'); for (const s of [-1, 1]) line(x + s * 6, y - 7, x + s * 8, y - 3, c[1]); },
  spool(x, y, c, v) { quad(x - 5, y + 1, 11, 11, c[0], (p, q, k) => (q % 2 ? tone(k, -0.18) : (p + q) % 7 === 0 ? tone(k, 0.25) : k), S); quad(x - 8, y - 1, 17, 3, WOOD, grain, S); quad(x - 8, y + 12, 17, 3, WOOD, grain, S); lump(x, y - 7, 5, 5, '#e0cca8', weft, { ...S, k: 0.03 }); for (const [a, b] of [[-5, -11], [-2, -13], [2, -13], [5, -11]]) line(x + a, y + b, x + a * 1.5, y + b + 7, c[1]); face(x, y - 7, v); },
  cushion(x, y, c, v) { lump(x, y + 4, 10, 10, c[0], weft, { ...S, k: 0.05 }); for (const [a, b, k] of [[-6, -7, '#ffc83c'], [-2, -10, '#4a8a9a'], [3, -9, '#f0e4c8'], [7, -6, '#ffc83c']]) { line(x + a, y + b, x + a, y + b + 4, '#c8c8d0'); rect(x + a - 1, y + b - 1, 2, 2, k); } face(x, y + 2, v); },
};
const HOLD = { // what is in its hands: at the right hand (x, y), frame f
  peg(x, y, f) { quad(x - 1, y - 6, 7, 4, '#8a8698', null, S); line(x + 2, y - 2, x + 1, y + 3, DARK, 2); }, joint(x, y, f) { quad(x - 1, y - 2, 10, 4, '#b8b8c4', (p, q, c) => (q === y + 1 && p % 2 ? INK : c), S); rect(x - 2, y - 2, 3, 4, DARK); },
  sack(x, y) { quad(x - 2, y - 1, 9, 6, '#a07048', grain, S); }, horner(x, y) { bar([[x - 6, y - 1, 1], [x + 2, y - 1, 1.4], [x + 7, y - 2, 3.4]], '#e8b23c', null, S); }, drum(x, y, f) { line(x - 2, y + 2, x + 2, y - 3, DARK, 1); rect(x + 1, y - 5, 3, 3, '#f0e4c8'); },
  pot(x, y, f) { line(x, y + 1, x + 2, y - 6, DARK, 2); rect(x + 1, y - 9, 3, 4, ['#d8604a', '#ecb830', '#4a8a9a'][f % 3]); }, faces(x, y) { lump(x + 2, y - 1, 5, 6, '#f4ead8', null, { ...S, k: 0.01 }); line(x, y - 3, x + 1, y - 3, INK); line(x + 3, y - 3, x + 4, y - 3, INK); line(x, y + 2, x + 4, y + 2, '#c23c4a'); }, spool(x, y, f) { line(x, y + 2, x + 5, y - 5, '#d8d8e4'); }, cushion(x, y) { quad(x - 3, y, 10, 4, '#a03c50', stripe('#a03c50', '#e8c878'), S); },
};
/** pose: work, play, hang, sit, look, walk, carry. f: 0 to 3. */
export function doll(kind, q, v = 0, pose = 'work', f = 0) {
  if (!BODY[kind]) kind = 'sack'; v %= 6; return picture(`vdoll ${kind} ${q} ${v} ${pose} ${f}`, W, H, () => {
    const was = rough(0), c = (COATS[q] ?? COATS.gate)[v % 3], x = 18, sit = pose === 'sit', hang = pose === 'hang', y = B - (sit ? 17 : 21) - (pose === 'walk' && f % 2 ? 1 : 0), leg = kind === 'cushion' || kind === 'sack' ? 5 : 7, top = sit ? B - 4 : y + 14;
    if (!hang) for (let i = -9; i <= 9; i++) for (let j = 0; j < 3; j++) if (abs(i) + j * 3 < 11) dot(x + i, B - 1 + j, '#3a2430');
    if (sit) for (const s of [-1, 1]) { bar([[x + s * 3, B - 4, 1.8], [x + s * 7, B - 2, 1.8]], WOOD, grain, S); rect(x + s * 9 - 1, B - 5, 3, 5, DARK); } else for (const s of [-1, 1]) { const k = hang ? s * 3 : pose === 'walk' ? s * (f === 1 ? 2 : f === 3 ? -2 : 0) : 0; bar([[x + s * 3, top - 1, 1.6], [x + s * 3 + k * 0.4, top + 3, 1.5], [x + s * 3 + k, B - 1, 1.6]], WOOD, grain, S); joint(round(x + s * 3 + k * 0.4), top + 3); rect(round(x + s * 3 + k) - 1, B - 1, 4, 2, DARK); }
    const A = ARMS[pose === 'work' && (kind === 'horner') ? 'play' : pose](f), arm = s => { const [e, h] = s < 0 ? [A[0], A[1]] : [A[2], A[3]], X = x + s * (kind === 'cushion' ? 9 : 6), Y = y + 2; bar([[X, Y, 1.5], [X + e[0] * 0.6, Y + e[1], 1.4], [X + h[0], Y + h[1], 1.5]], tone(c[0], -0.12), weft, S); rect(round(X + h[0]) - 1, round(Y + h[1]) - 1, 3, 3, PALE); return [round(X + h[0]), round(Y + h[1])]; };
    arm(-1); BODY[kind](x, y, c, v); const [hx, hy] = arm(1); if (pose === 'work' || pose === 'play') HOLD[kind]?.(hx, hy, f); rough(was);
  });
}
const cord = (k, f, n) => picture(`vcord ${k} ${f} ${n}`, 62, 92, () => { for (let a = 0; a < n; a++) for (let j = 0; j < 90; j++) { if (j > 40 && j % 3 === 0) continue; if (j > 62 && j % 2) continue; if (j > 78 && j % 4) continue; dot(floor(31 + (n > 1 ? (a ? 5 : -4) : 0) + k * j * 0.055), 91 - j, (j + f * 4) % 24 < 2 ? '#fff0a8' : j % 5 === 0 ? '#c8902c' : GOLD); } });
/** The strings that hold a doll up from (x, y): they go out of sight, and all of them lean toward the great hall (lean: -1 to 1). */
export function strings(ctx, x, y, cx, cy, clock, lean = 0, n = 2) { stamp(ctx, cord(round(lean * 5), floor(clock / 5) % 6, n), x, y, cx, cy, 2); }

// ---- what the carriers bring to the show
const GOODS = [
  () => { quad(2, 6, 24, 4, '#b8804c', grain, S); quad(4, 2, 24, 4, '#d0a068', grain, S); joint(8, 4); joint(22, 8); }, () => { bar([[4, 8, 1.4], [14, 8, 2], [22, 6, 5]], '#e8b23c', null, S); rect(6, 4, 2, 5, '#c8902c'); rect(10, 4, 2, 5, '#c8902c'); },
  () => { lump(9, 7, 6, 6, '#f4ead8', null, { ...S, k: 0.01 }); line(6, 5, 7, 5, INK); line(11, 5, 12, 5, INK); line(6, 9, 12, 9, '#c23c4a'); lump(20, 7, 6, 6, '#e0a0a8', null, { ...S, k: 0.01 }); line(17, 6, 18, 5, INK); line(22, 5, 23, 6, INK); line(18, 10, 22, 10, '#5a2438'); }, () => { quad(3, 3, 24, 7, '#a03c50', stripe('#a03c50', '#e8c878'), S); rect(3, 10, 24, 1, '#ffc83c'); for (let i = 4; i < 26; i += 3) rect(i, 11, 1, 2, '#ffc83c'); },
];
export const goods = q => picture(`vgoods ${q}`, 30, 14, GOODS[q]);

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
