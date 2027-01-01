// CAPTAIN INKBEARD himself, and the blast of his powder kegs. He went down with his ship and wears what is left of it: the
// bow lies upside down over his head like a shell. Under it is only the dark and the light of his eyes, and out of the
// dark pours a beard of ink that has grown arms. Four pixels to a dot. (The fight round him is tidemotherart.js.)

import { rounded } from './solid.js';
import { tone, hash, noise, part, poly, lump, bar, line, raw, get, rect, rough, at, picture } from './dots.js';

const W = 126, H = 138, LEFT = 3, HIGH = 6, D = 4, TAU = Math.PI * 2, clamp = v => Math.max(0, Math.min(1, v));
const WOOD = '#a08a70', KEEL = '#6c5146', BONE = '#e0d2ae', DARK = '#120c22', COAT = '#33487c', LINING = '#7c3450', GOLD = '#c99c48', SKIN = '#2f8c86', CLAW = '#b8453f', INK = '#40316a', WEED = '#5c7a48', IRON = '#6f7c94';
const EDGE = '#1a1430', skin = edge => ({ edge, light: 0.24, shade: 0.28 });
/** Where the light of his eyes is, in dots from the top left, for each mood. */
const LOOK = { 1: [[49, 64], [76, 61]], 2: [[48, 62], [77, 58]] };
export const EYES = Object.fromEntries(Object.entries(LOOK).map(([mood, two]) => [mood, two.map(([x, y]) => [x + LEFT, y + HIGH])]));
const along = pts => x => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, b] = pts[i - 1], [c, d] = pts[i]; return b + (d - b) * clamp((x - a) / (c - a)); } return pts[pts.length - 1][1]; };
const ROOF = along([[8, 41], [15, 32], [26, 24], [42, 18], [60, 16], [78, 19], [92, 26], [104, 36]]), RIM = along([[8, 42], [17, 50], [30, 56], [48, 59], [66, 58], [84, 54], [96, 48], [104, 44]]);
const big = new Map();

/** The captain. `f` waves the arms; `mood` 0 spent, 1 as he is, 2 in a rage. */
export function captain(f, mood) {
  const key = `${f} ${mood}`; let c = big.get(key); if (c) return c;
  const small = picture(`inkbeard ${key}`, W, H, () => { const was = rough(0.12); at(LEFT, HIGH, () => paint(f, mood)); rough(was); });
  c = Object.assign(document.createElement('canvas'), { width: W * D, height: H * D }); const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(small, 0, 0, W * D, H * D);
  c = rounded(c, D); big.set(key, c); return c;
}

function paint(f, mood) {
  const ph = f * TAU / 4, spent = mood === 0, rage = mood === 2, sway = Math.round(Math.sin(ph));
  // how the wreck sits on him: straight, slid down over his face, or thrown back
  const lean = spent ? 0.2 : rage ? -0.13 : 0, drop = (spent ? 11 : rage ? -3 : 0) + (spent ? 0 : sway > 0 ? 1 : 0), sit = (x, y) => [x, y + drop + (x - 58) * lean], top = x => ROOF(x) + drop + (x - 58) * lean, low = x => RIM(x) + drop + (x - 58) * lean;

  // ---- behind him: two arms of the squid
  for (const [x0, way, k] of [[30, -1, 0], [92, 1, 1]]) if (!spent) arm([[x0, 126, 5], [x0 + way * 12, 116, 4.4], [x0 + way * 19 + sway, 104, 3.4], [x0 + way * (15 + k * 3), 95 + sway * (k ? -1 : 1), 2.4], [x0 + way * 9, 94, 1.5]], SKIN, 1);

  // ---- the coat: torn at the hem, buttoned with what he found down there
  poly([[40, 70], [80, 70], [95, 78], [101, 92], [97, 110], [105, 131], [96, 127], [90, 132], [82, 126], [72, 132], [60, 127], [48, 132], [38, 126], [30, 132], [23, 127], [15, 131], [23, 110], [19, 92], [26, 78]], COAT, (x, y, c) => (y > 96 && (x === 30 || x === 31 || x === 89 || x === 41) ? tone(c, -0.36) : y > 96 && (x === 33 || x === 86) ? tone(c, 0.16) : x > 82 ? tone(c, -0.2) : c), skin(EDGE));
  poly([[42, 72], [54, 74], [50, 104], [38, 96]], LINING, (x, y, c) => (y % 7 === 0 ? tone(c, -0.2) : c), skin(EDGE)); poly([[78, 72], [66, 74], [70, 104], [83, 96]], tone(LINING, -0.2), null, skin(EDGE));
  for (const [x, y, q] of [[31, 98, GOLD], [30, 107, BONE], [28, 116, GOLD], [89, 97, BONE], [91, 107, GOLD], [93, 117, IRON]]) { rect(x - 1, y - 1, 4, 4, EDGE); rect(x, y, 2, 2, q); raw(x, y, tone(q, 0.5)); }
  // shoulders: a limpet on each, with a fringe of gold
  for (const [x, way] of [[28, -1], [92, 1]]) {
    for (let i = -8; i <= 8; i += 3) line(x + i, 80, x + i + way, 87 + (i % 2 ? 1 : 0) - Math.abs(i) / 4, i % 2 ? GOLD : tone(GOLD, -0.35), 1);
    poly([[x - 11, 82], [x - 8, 76], [x - 2 * way - 2, 70], [x + 2 - 2 * way, 70], [x + 8, 75], [x + 11, 82], [x, 84]], BONE, (p, q, c) => (Math.round(Math.atan2(p - x + 2 * way, q - 68) * 9) % 3 === 0 ? tone(c, -0.3) : q > 80 ? tone(c, -0.16) : c), skin('#3a2838'));
  }

  // ---- his right arm: a sleeve, a gold cuff and the great claw
  const nip = spent ? 1.5 : [0, 1.5, 3, 1.5][f] * (rage ? 1.6 : 1);
  let front = null;
  if (spent) { bar([[26, 86, 8], [15, 98, 7], [15, 104, 6.5]], COAT, null, skin(EDGE)); bar([[7, 104, 2.4], [23, 106, 2.4]], GOLD, null, { ...skin('#3a2418'), rag: 0 }); claw(16, 113, -1, nip); }
  else front = () => { bar([[27, 88, 7.6], [18, 103, 7.4], [15, 99, 6.6]], COAT, (x, y, c) => (y > 104 ? tone(c, -0.2) : c), skin(EDGE)); bar([[7, 97, 2.4], [23, 95, 2.4]], GOLD, null, { ...skin('#3a2418'), rag: 0 }); claw(16, 86 + (rage ? -3 : 0), 1, nip); };

  // ---- his left arm: no hand at all, one of the squid's arms wound round an anchor
  if (spent) { anchor(103, 98); arm([[93, 88, 7], [103, 98, 5.6], [108, 109, 4.4], [104, 119, 3.2], [98, 123, 2]], SKIN, -1); }
  else {
    const y = (rage ? 47 : 53) + sway; arm([[93, 87, 7], [104, 93, 6], [112, 86, 5], [113, 76, 4.2]], SKIN, -1); anchor(106, y);
    arm([[113, 76, 4], [108, y + 19, 3.6], [101, y + 17, 3], [101, y + 12, 2.6], [108, y + 9, 2.2], [112, y + 5, 1.5]], SKIN, 0);
  }

  // ---- the dark under the wreck, and what looks out of it
  poly([sit(22, 48), sit(98, 42), [92, 66], [84, 78], [60, 82], [38, 78], [28, 66]], DARK, (x, y, c) => (y > 72 ? '#1f1638' : c), { edge: DARK, light: 0, shade: 0, rag: 0 });
  if (spent) for (const [x, y, w] of [[40, 69, 11], [68, 75, 12]]) { rect(x, y, w, 1, '#8a5a24'); rect(x + 2, y + 1, w - 5, 1, '#c8892e'); }
  else for (const [i, [x, y]] of LOOK[mood].entries()) { // two slits, one of them wider than the other: light, and no eye in it
    const n = (i ? 8 : 6) + (rage ? 1 : 0), way = i ? -1 : 1, h = (i ? 4 : 3) + (rage ? 2 : 0);
    const slit = (m, col) => { for (let u = -n + m; u <= n - m; u++) { const t = (u * way + n) / (2 * n), a = Math.round(y - h + t * h * 1.2 + m), b = Math.round(y + 1 + t * 2 - m * 0.4 - (t > 0.85 || t < 0.12 ? 1 : 0)); for (let v = a; v <= b; v++) raw(x + u, v, col); } };
    slit(0, '#b8481e'); slit(1, '#f08a28'); slit(2, '#ffd45a'); slit(3, rage ? '#ffffff' : '#fff3c0');
  }

  // ---- the beard: ink that has grown arms
  const flare = rage ? 1 : 0, limp = spent ? 1 : 0;
  const BEARD = [[38, -21, 44, 5.4, 0], [83, 21, 42, 5.4, 1], [44, -14, 50, 5.6, 1], [77, 15, 48, 5.6, 0], [51, -7, 47, 5.4, 0], [69, 7, 52, 5.6, 1], [60, 0, 42, 6, 0]];
  BEARD.forEach(([x, out, long, r, pale], n) => {
    const side = Math.abs(out) > 10 ? 1 : 0, col = pale ? tone(INK, 0.1) : INK, pts = [], way = out < 0 ? -1 : out > 0 ? 1 : (f % 2 ? 1 : -1) * 0.3;
    for (let k = 0; k <= 9; k++) {
      const t = k / 9, wave = Math.sin(t * 5 + ph + n * 1.7) * 3 * t * (limp ? 0.3 : 1), curl = Math.max(0, t - 0.68);
      const u = x + out * (limp ? 0.7 : 1 + flare * side * 0.75) * t * t + wave + way * curl * (limp ? 34 : 26), v = (spent ? 80 : 74 - (13 - Math.abs(out)) * 0.35) + long * (spent ? 0.9 : 1) * Math.sin(Math.min(1, t * 1.12) * Math.PI / 2) - (limp ? 0 : curl * 42) - flare * side * Math.max(0, t - 0.35) * 52;
      pts.push([u, Math.min(127, v), r * (1 - t * 0.78)]);
    }
    bar(pts, col, (p, q, c) => { const m = Math.floor((q + p * 0.3 * way) / 1) % 9; return m === 0 ? tone(c, -0.3) : c; }, { edge: '#120a24', light: 0.42, shade: 0.34 });
    for (let k = 2; k < 8; k++) { const [u, v, w] = pts[k]; if (w > 1.9 && n % 2 === 0) { rect(u + way * w * 0.36 - 0.5, v, 2, 2, '#93c8bc'); raw(u + way * w * 0.36 + 0.5, v + 1, '#2f6a6c'); } }
  });
  for (const [x, y] of [[34, 78], [87, 76]]) for (let i = 0; i < 5; i++) if (!limp) raw(x + (x < 60 ? -i : i) * 0.4, y + i * 2 + f % 2, i % 2 ? INK : tone(INK, 0.3)); // it drips

  front?.();

  // ---- the wreck: keel up, bow to one side, broken off at the other with its ribs bare
  for (const [x, y, u, v] of [[94, 28, 112, 20], [98, 35, 117, 31], [96, 43, 114, 44]]) { const [a, b] = sit(x, y), [p, q] = sit(u, v); bar([[a, b, 2.2], [(a + p) / 2 + 1, (b + q) / 2 - 2.5, 1.9], [p, q, 1]], BONE, null, skin('#3a2838')); }
  const [mx, my] = sit(66, 17); bar([[mx, my, 2.6], [mx + 7 - lean * 18, my - 13, 2.1]], KEEL, (x, y, c) => (y % 5 === 0 ? tone(c, -0.3) : c), skin('#241420')); // the stump of the bowsprit, and a rag still on it
  const px = mx + 7 - lean * 18, py = my - 12, wv = [0, 1, 0, -1][f]; if (!spent) poly([[px + 1, py], [px + 11, py - 2 + wv], [px + 22, py + 1 - wv], [px + 17, py + 4 - wv], [px + 24, py + 8], [px + 12, py + 7 + wv], [px + 1, py + 9]], '#96405a', (x, y, c) => ((x + y) % 8 === 0 ? tone(c, -0.22) : c), skin('#2c1020')); else poly([[px - 1, py], [px + 4, py + 1], [px + 6, py + 12], [px + 3, py + 10], [px + 1, py + 15], [px - 2, py + 9]], '#96405a', null, skin('#2c1020'));
  part((x, y) => x >= 8 && x < 97 + [0, 5, 2, 7, 3, 0, 4][Math.floor((y + 40) / 4) % 7] && y >= top(x) && y <= low(x), [8, 4, 106, 90], WOOD, (x, y, c) => {
    const t = (y - top(x)) / Math.max(1, low(x) - top(x)) * 5, row = Math.floor(t), frac = t - row, gap = (low(x) - top(x)) / 5, seam = frac < 1.05 / gap, cell = Math.floor((x + row * 13) / 24);
    if (seam && row > 0) return rage && hash(x >> 2, row, 3) < 0.62 ? (x % 3 ? '#ff9a38' : '#ffd668') : tone(KEEL, -0.42); // in a rage his light comes through the seams
    if ((x + row * 13) % 24 === 0) return tone(KEEL, -0.3);
    const base = hash(cell, row, 5) < 0.3 ? tone(c, -0.14) : hash(cell, row, 5) > 0.75 ? tone(c, 0.12) : c, m = (x + row * 13) % 24;
    return (m === 2 || m === 22) && Math.abs(frac - 0.5) < 0.12 ? tone(KEEL, -0.2) : frac < 2.1 / gap ? tone(base, 0.16) : x > 78 ? tone(base, -0.18) : row === 4 ? tone(base, -0.14) : base;
  }, { edge: '#2a1a26', light: 0.2, shade: 0.3 });
  // a hole stove in it, with a rib across
  { const [x, y] = sit(77, 33); poly([[x - 12, y - 1], [x - 6, y - 3], [x - 5, y - 7], [x + 1, y - 4], [x + 8, y - 6], [x + 7, y - 1], [x + 12, y + 2], [x + 3, y + 3], [x + 1, y + 7], [x - 3, y + 3], [x - 9, y + 4]], rage ? '#f08a28' : DARK, rage ? (p, q, c) => (Math.abs(p - x) * 0.6 + Math.abs(q - y) < 4 ? '#ffd45a' : c) : null, { edge: '#2a1a26', light: 0, shade: 0 }); bar([[x - 7, y - 8, 1.3], [x - 3, y, 1.5], [x - 4, y + 8, 1.3]], BONE, null, skin('#3a2838')); }
  // the keel along the top, and the bow, curled over
  bar([12, 22, 34, 48, 62, 76, 88, 97].map(x => [x, top(x), 2.4]), KEEL, (x, y, c) => (x % 9 === 0 ? tone(c, -0.34) : x % 9 === 4 && y < top(x) ? tone(c, 0.3) : c), skin('#241420'));
  bar([sit(13, 42), sit(6, 36), sit(4, 27), sit(8, 20), sit(14, 21), sit(14, 26)].map(([x, y], i) => [x, y, [3.4, 3.2, 2.9, 2.5, 2, 1.4][i]]), KEEL, (x, y, c) => ((x + y * 2) % 9 === 0 ? tone(c, -0.3) : c), skin('#241420'));
  // the rim, bound with a strake of gold that has mostly gone
  for (let x = 14; x < 100; x++) { const y = low(x); if (hash(x >> 3, 2, 9) < 0.66) { raw(x, y - 1, tone(GOLD, 0.2)); raw(x, y, GOLD); raw(x, y + 1, tone(GOLD, -0.5)); } }
  // what has grown on it: limpets and weed
  for (const [x, y, r] of [[24, 41, 3], [30, 43, 2], [27, 46, 2], [52, 28, 2.4], [90, 40, 2.4]]) { const [a, b] = sit(x, y); poly([[a - r, b + r * 0.8], [a - r * 0.5, b - r * 0.7], [a + r * 0.5, b - r * 0.8], [a + r, b + r * 0.8]], '#cfc6b4', null, { ...skin('#4a3a48'), rag: 0 }); raw(a, b, '#8a7c84'); raw(a - 1, b + 1, '#8a7c84'); }
  for (const [x, n] of [[22, 11], [25, 7], [37, 9], [86, 12], [89, 8], [94, 10]]) for (let i = 0; i < n; i++) { const a = x + Math.sin(i * 0.6 + ph + x) * (i / n) * 1.6, b = low(x) + 1 + i; raw(a, b, i % 4 === 3 ? tone(WEED, 0.24) : WEED); if (i < n - 3) raw(a + 1, b, tone(WEED, -0.4)); }
}

/** One of the squid's arms, along points [x, y, half width]; suckers on one side. */
function arm(pts, col, suck) {
  bar(pts, col, (x, y, c) => ((x + y * 2) % 11 === 0 ? tone(c, -0.22) : c), { edge: '#0c2632', light: 0.3, shade: 0.34 });
  if (suck) for (let i = 1; i < pts.length; i++) for (const t of [0.25, 0.75]) { const [a, b, r] = pts[i - 1], [c, d, s] = pts[i], w = r + (s - r) * t, l = Math.hypot(c - a, d - b) || 1; if (w < 2) continue; const x = a + (c - a) * t - (d - b) / l * w * 0.45 * suck, y = b + (d - b) * t + (c - a) / l * w * 0.45 * suck; rect(x - 0.5, y - 0.5, 2, 2, '#a8d8c8'); raw(x + 0.5, y + 0.5, '#2f6a6c'); }
}
/** The claw, from its wrist at (x, y): up (1) or hanging (-1). */
function claw(x, y, up, nip) {
  const o = skin('#3a0f1e'), tex = (p, q, c) => ((p * 3 + q * 5) % 23 === 0 ? tone(c, 0.3) : (p + q * 2) % 13 === 0 ? tone(c, -0.2) : c);
  const v = up > 0 ? q => y - q : q => y + q * 0.55;
  bar([[x + 5, v(3), 4], [x + 10 + nip, v(11), 3.4], [x + 9 + nip, v(19), 2.2], [x + 5 + nip * 0.6, v(24), 0.9]], tone(CLAW, -0.14), tex, o);
  lump(x, v(2), 10, 8, CLAW, tex, { ...o, k: 0.07, ph: 2 });
  bar([[x - 4, v(5), 5.6], [x - 9 - nip, v(15), 5], [x - 8 - nip, v(25), 3.6], [x - 1 - nip * 0.6, v(32), 1.1]], CLAW, tex, o);
  for (const [a, b] of [[-3, 13], [-3, 18], [-2, 23]]) { rect(x + a - nip, v(b), 2, 2, BONE); raw(x + a - nip + 1, v(b) + 1, tone(BONE, -0.4)); }
  for (const [a, b] of [[-9, 12], [-11, 18], [-6, 2], [3, 4]]) { raw(x + a, v(b), tone(CLAW, 0.5)); raw(x + a + 1, v(b) + 1, tone(CLAW, -0.4)); }
}
/** The anchor he carries, its ring at (x, y). */
function anchor(x, y) {
  const o = { edge: '#161a2c', light: 0.34, shade: 0.3, rag: 0 }, rust = (p, q, c) => (noise(p, q, 4, 12) > 0.66 ? '#8c5a44' : c);
  bar([[x, y + 6, 1.8], [x, y + 36, 2.2]], IRON, rust, o); bar([[x - 9, y + 9, 1.5], [x + 9, y + 9, 1.5]], tone(KEEL, 0.1), null, o);
  bar([[x - 13, y + 27, 1.4], [x - 9, y + 35, 2.4], [x, y + 38, 2.8], [x + 9, y + 35, 2.4], [x + 13, y + 27, 1.4]], IRON, rust, o);
  for (const s of [-1, 1]) poly([[x + s * 17, y + 30], [x + s * 13, y + 23], [x + s * 8, y + 29]], IRON, rust, o);
  bar([[x - 3, y + 3, 1], [x - 2, y, 1], [x + 2, y, 1], [x + 3, y + 3, 1], [x, y + 6, 1], [x - 3, y + 3, 1]], IRON, null, o);
}

// ---- the powder keg going up: four tongues of fire along the lines of its cross
export const BLAST = 6;
const FIRE = [['#ffe9a0', '#fffbe8'], ['#ffc24a', '#fff0b4'], ['#f58a30', '#ffc850'], ['#c8502c', '#f08a34'], ['#6a4358', '#b85034'], ['#554a68', '#6a4a60']], SMOKE = '#584c6a';
/** Step n (0 to 5) of the blast, 128 dots square; its arms reach 60 dots and are 15 wide, as far as it hurts. */
export const kegBlast = n => picture(`inkbeard keg ${n}`, 128, 128, () => {
  const was = rough(0.2), C = 64, grow = [0.62, 1, 1, 0.98, 0.94, 0.88][n], thin = [0.55, 1, 1.05, 0.86, 0.62, 0.38][n], WAY = [[1, 0], [0, 1], [-1, 0], [0, -1]], puffs = [];
  for (const [w, [ux, uy]] of WAY.entries()) for (let i = 0; i < 7; i++) { const h = q => hash(i, w, q + 60), far = (6 + i * 8.2) * grow, side = (h(1) - 0.5) * 5; puffs.push([C + ux * far - uy * side, C + uy * far + ux * side - (n > 2 ? (n - 2) * (1 + h(2) * 2) : 0), (8.4 - i * 0.62 + h(3) * 1.6) * thin, i, h(4), ux, uy]); }
  puffs.sort((a, b) => a[1] - b[1]);
  if (n < 3) for (const [ux, uy] of WAY) { const p = 60 * grow; poly([[C - uy * 6, C - ux * 6], [C + ux * p * 0.7 - uy * 5 * thin, C + uy * p * 0.7 + ux * 5 * thin], [C + ux * p, C + uy * p], [C + ux * p * 0.7 + uy * 5 * thin, C + uy * p * 0.7 - ux * 5 * thin], [C + uy * 6, C + ux * 6]], FIRE[n][0], null, { edge: '#7a2430', light: 0, shade: 0 }); }
  if (n) for (const [x, y, r, i, h] of puffs) if (n < 4 || h > (n - 3) * 0.28) lump(x + 1, y + 1, r + 1.6, r + 1, n > 3 ? SMOKE : tone(FIRE[Math.min(5, n + 1)][0], -0.2), null, { edge: n > 3 ? '#2a2038' : '#5a1c30', light: n > 3 ? 0.18 : 0.1, shade: 0.24, n: 2.5, k: 0.12, ph: i * 2 + h * 5 });
  if (n < 5) for (const [x, y, r, i, h, ux, uy] of puffs) { if (n > 3 && h > 0.45) continue; const hot = i < 5 - n ? 1 : 0; lump(x - 0.6, y - 1, r * 0.78, r * 0.7, FIRE[n][0], null, { bare: true, light: 0.2, shade: 0.12, n: 2.4, k: 0.14, ph: i + h * 6 }); if (n < 4) lump(x - 1.4 - ux, y - 1.8 - uy, r * (hot ? 0.52 : 0.34), r * (hot ? 0.46 : 0.28), FIRE[n][1], null, { bare: true, light: 0.12, shade: 0, n: 2.3, k: 0.12, ph: h * 9 }); }
  if (n < 3) { const r = [15, 14, 10][n]; poly(Array.from({ length: 16 }, (_, k) => { const a = k / 16 * TAU + 0.2, d = r * (k % 2 ? 0.62 : 1 + hash(k, n, 71) * 0.4); return [C + Math.cos(a) * d, C + Math.sin(a) * d]; }), '#ffdf80', null, { edge: '#f08a34', light: 0, shade: 0 }); lump(C, C, r * 0.52, r * 0.48, '#fffdf0', null, { bare: true, light: 0, shade: 0, n: 2.4 }); }
  // the staves of the keg and its hoops, thrown out between the arms
  for (let k = 0; k < 9; k++) {
    if (n > 4 && k % 2) continue; const a = (Math.floor(k * 4 / 9) + 0.5) * TAU / 4 + (hash(k, 1, 72) - 0.5) * 1.05, d = (13 + hash(k, 2, 72) * 12) + n * (4.2 + hash(k, 3, 72) * 3.4), x = C + Math.cos(a) * d, y = C + Math.sin(a) * d * 0.9 - Math.sin(n / 5 * Math.PI) * 6, t = a + n * 0.9 + k, l = k % 3 === 2 ? 3 : 4.4;
    if (k % 3 === 2) bar([[x - l, y, 0.8], [x - l * 0.4, y - 3, 0.8], [x + l * 0.5, y - 3, 0.8], [x + l, y, 0.8]], IRON, null, { edge: '#161a2c', rag: 0 });
    else { bar([[x - Math.cos(t) * l, y - Math.sin(t) * l, 1.4], [x + Math.cos(t) * l, y + Math.sin(t) * l, 1.1]], '#96683e', null, { edge: '#2c1622', rag: 0 }); if (n < 4) raw(x + Math.cos(t) * l, y + Math.sin(t) * l, '#ffc24a'); }
  }
  for (let k = 0; k < 14; k++) { const a = hash(k, 5, 73) * TAU, d = 18 + n * 6 + hash(k, 6, 73) * 14; if (n > 0 && n < 5) rect(C + Math.cos(a) * d, C + Math.sin(a) * d, k % 3 ? 1 : 2, k % 3 ? 1 : 2, n < 3 ? '#ffd668' : '#f08a34'); }
  rough(was);
});
