// CAPTAIN INKBEARD himself, and the blast of his powder kegs. He went down with his ship and wears what is left of it: the
// bow lies upside down over his head like a shell. Under it is only the dark and the light of his eyes, and out of the
// dark pours a beard of ink that has grown arms. Four pixels to a dot. (The fight round him is tidemotherart.js.)

import { turned, view, ball, limb, tones } from './model3d.js';
import { tone, hash, noise, part, poly, lump, bar, line, raw, get, rect, rough, at, picture } from './dots.js';

const W = 126, H = 138, LEFT = 3, HIGH = 6, D = 4, TAU = Math.PI * 2, clamp = v => Math.max(0, Math.min(1, v));
const WOOD = '#a08a70', KEEL = '#6c5146', BONE = '#e0d2ae', DARK = '#120c22', COAT = '#33487c', LINING = '#7c3450', GOLD = '#c99c48', SKIN = '#2f8c86', CLAW = '#b8453f', INK = '#40316a', WEED = '#5c7a48', IRON = '#6f7c94';
const EDGE = '#1a1430', skin = edge => ({ edge, light: 0.24, shade: 0.28 });
/** Where the light of his eyes is, in dots from the top left, for each mood. */
const LOOK = { 1: [[49, 64], [76, 61]], 2: [[48, 62], [77, 58]] };
export const EYES = Object.fromEntries(Object.entries(LOOK).map(([mood, two]) => [mood, two.map(([x, y]) => [x + LEFT, y + HIGH])]));
const along = pts => x => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, b] = pts[i - 1], [c, d] = pts[i]; return b + (d - b) * clamp((x - a) / (c - a)); } return pts[pts.length - 1][1]; };
const ROOF = along([[8, 41], [15, 32], [26, 24], [42, 18], [60, 16], [78, 19], [92, 26], [104, 36]]), RIM = along([[8, 42], [17, 50], [30, 56], [48, 59], [66, 58], [84, 54], [96, 48], [104, 44]]);
// ---- him, made of solid parts, so that he can be seen from any side. They are placed by the dots of his front view ----
const SY = 128, CP = Math.cos(0.2), SP = Math.sin(0.2), FOOT = H - 4;
const up = y => (SY - y) / CP, mx = x => x + LEFT - W / 2; // a dot of the front view, as a place in him: x from his middle, y up, z out of his front
const T = Object.fromEntries(Object.entries({ wood: WOOD, keel: KEEL, bone: BONE, dark: '#1c1434', coat: COAT, lining: LINING, gold: GOLD, skin: SKIN, claw: CLAW, claw2: '#99343a', ink: INK, ink2: '#4e3d80', weed: WEED, iron: IRON, rag: '#96405a', pale: '#93c8bc', seam: '#4a342e', hole: '#140c20', fire: '#f08a28', shell: '#cfc6b4', plank: '#8a755e', plank2: '#b29c80' }).map(([n, v]) => [n, tones(v)]));
const flat = c => [c, c, c, c];
const BEARD = [[38, -21, 44, 5.4, 0], [83, 21, 42, 5.4, 1], [44, -14, 50, 5.6, 1], [77, 15, 48, 5.6, 0], [51, -7, 47, 5.4, 0], [69, 7, 52, 5.6, 1], [60, 0, 42, 6, 0]];
const made = new Map(), big = new WeakMap();
function body(f, mood) {
  const key = `${f} ${mood}`; let list = made.get(key); if (list) return list;
  list = [];
  const spent = mood === 0, rage = mood === 2, ph = f * TAU / 4, sway = Math.round(Math.sin(ph));
  const lean = spent ? 0.2 : rage ? -0.13 : 0, drop = (spent ? 11 : rage ? -3 : 0) + (spent ? 0 : sway > 0 ? 1 : 0), tip = x => drop + (x - 58) * lean;
  const B = (x, y, z, rx, ry, rz, t, id) => { const p = ball(mx(x), up(y), z, rx, ry, rz, t, id); list.push(p); return p; };
  const L = (pts, t, id) => list.push(...limb(pts.map(([x, y, z, r]) => [mx(x), up(y), z, r]), t, id));
  const at = (px, py) => [px - LEFT + W / 2, SY - py * CP];

  // the wreck over his head: the bow upside down, a hull with its own depth
  const wide = x => 23 * Math.sqrt(Math.max(0.05, 1 - ((x - 56) / 50) ** 2)) + 3;
  const span = x => { const a = ROOF(x) + tip(x), z = RIM(x) + tip(x); return [a, z, (a + z) / 2, Math.max(1, (z - a) / 2)]; };
  for (let x = 12; x <= 100; x += 2.5) {
    const [a, z, mid, r] = span(x), d = wide(x), p = B(x, mid, -2, 4.5, r, d, T.wood, 'hull');
    p.skin = (px, py, pz) => {
      const [X, Y] = at(px, py), t = (Y - a) / Math.max(1, z - a) * 5, row = Math.floor(t), m = (((X + row * 13) % 24) + 24) % 24;
      let set = hash(Math.floor((X + row * 13) / 24), row, 5) < 0.3 ? T.plank : row === 1 ? T.plank2 : T.wood;
      if (Y > z - 3.2) set = hash(X >> 3, 2, 9) < 0.66 ? T.gold : T.seam;
      else if (t - row < 0.2 && row > 0) set = rage && hash(X >> 2, row, 3) < 0.62 ? flat('#ff9a38') : T.seam;
      else if (m < 1.4) set = T.seam;
      if (pz > 0 && Math.abs(X - 77) + Math.abs(Y - 33 - tip(77)) * 1.7 < 12) set = rage ? T.fire : T.hole;
      return [set, (X - 56) / 75, (mid - Y) / r, (pz + 2) / d];
    };
  }
  const zOn = (x, y) => { const [, , mid, r] = span(x); return -2 + wide(x) * Math.sqrt(Math.max(0.05, 1 - ((y - mid) / r) ** 2)); };
  L([12, 22, 34, 48, 62, 76, 88, 97].map(x => [x, ROOF(x) + tip(x), -2, 2.6]), T.keel, 'keel');
  L([[13, 42], [6, 36], [4, 27], [8, 20], [14, 21], [14, 26]].map(([x, y], i) => [x, y + tip(x), -2, [3.6, 3.4, 3, 2.6, 2.1, 1.5][i]]), T.keel, 'curl');
  [[94, 28, 112, 20, 11], [98, 35, 117, 31, -4], [96, 43, 114, 44, 8]].forEach(([x, y, u, v, z], i) => L([[x, y + tip(x), z, 2.2], [(x + u) / 2 + 1, (y + v) / 2 - 2.5 + tip(x), z, 1.9], [u, v + tip(u), z, 1]], T.bone, `rib${i}`));
  const qx = 73 - lean * 18, qy = 4 + tip(66);
  L([[66, 17 + tip(66), 0, 2.6], [qx, qy, 0, 2.1]], T.keel, 'mast');
  if (!spent) for (let i = 0; i < 8; i++) B(qx + 2 + i * 3, qy + 5 + Math.sin(i * 0.9 + ph) * 1.5, Math.sin(i * 0.8 + ph) * 2.5, 2.4, i % 3 === 0 ? 3.2 : 4.2, 1, T.rag, 'flag');
  for (const [x, y, r] of [[24, 41, 3], [30, 43, 2], [27, 46, 2], [52, 28, 2.4], [90, 40, 2.4]]) B(x, y + tip(x), zOn(x, y + tip(x)), r, r * 0.8, r, T.shell, `limpet${x}`);
  for (const [x, n] of [[22, 11], [25, 7], [37, 9], [86, 12], [89, 8], [94, 10]]) { const y = RIM(x) + tip(x) - 1, z = zOn(x, y - 2); L([[x, y, z, 1.2], [x + Math.sin(ph + x) * 1.5, y + n, z - 1, 0.7]], T.weed, `weed${x}`); }

  // the dark under it, and the two lights
  B(60, 63 + (spent ? 3 : 0), -3, 30, 19, 17, T.dark, 'head');
  if (spent) for (const [x, y] of [[45, 69], [74, 75]]) B(x, y, 15, 5.5, 0.9, 1.5, flat('#c8892e'), 'eye');
  else LOOK[mood].forEach(([x, y], i) => {
    const n = (i ? 8 : 6) + (rage ? 1 : 0), way = i ? -1 : 1, h = (i ? 4 : 3) + (rage ? 2 : 0);
    for (let k = 0; k <= 6; k++) { const t = k / 6, X = x + (t * 2 - 1) * n * way, top = y - h + t * h * 1.2, low = y + 1 + t * 2, r = Math.max(0.6, (low - top) / 2); B(X, (top + low) / 2, 15, n / 4, r, 2, flat('#f08a28'), 'eye'); B(X, (top + low) / 2 + 0.6, 16.5, n / 5, r * 0.45, 1.5, flat(rage ? '#ffffff' : '#ffd45a'), 'eye'); }
  });

  // the coat: a body under it all, torn at the hem
  const torso = (y, rx, ry, rz, id) => {
    const p = B(60, y, -4, rx, ry, rz, T.coat, id);
    p.skin = (px, py, pz) => { const [X, Y] = at(px, py), dx = Math.abs(X - 60); return [pz < 0 ? (Y >= 83 && Y < 86 ? T.gold : dx < 1 && Y > 86 ? T.dark : T.coat) : Y > 71 && dx > 12 && dx < 12 + Math.max(0, 12 - Math.abs(Y - 86) * 0.5) ? T.lining : T.coat]; };
  };
  torso(88, 33, 20, 19, 'chest'); torso(110, 40, 23, 22, 'skirt');
  for (const x of [22, 34, 48, 60, 72, 86, 98]) for (const s of [-1, 1]) { const z = -4 + s * 19 * Math.sqrt(Math.max(0.12, 1 - ((x - 60) / 44) ** 2)); L([[x, 119, z * 0.9, 6], [x + (x - 60) * 0.08, 132, z, 0.6]], T.coat, 'skirt'); }
  for (const [x, y, t] of [[31, 98, T.gold], [30, 107, T.bone], [28, 116, T.gold], [89, 97, T.bone], [91, 107, T.gold], [93, 117, T.iron]]) B(x, y, -3 + 22 * Math.sqrt(Math.max(0.05, 1 - ((x - 60) / 40) ** 2 - ((y - 110) / 23) ** 2)), 2, 2, 2, t, `button${x}${y}`);
  for (const [x, way] of [[28, -1], [92, 1]]) {
    B(x - way * 2, 78, 3, 11.5, 9, 13, T.bone, `shoulder${way}`);
    for (let i = -8; i <= 8; i += 4) { const z = 15 - Math.abs(i) * 0.5; L([[x + i, 81, z, 1.2], [x + i + way, 88 - Math.abs(i) / 4, z, 0.9]], T.gold, `fringe${way}`); }
  }

  // his right arm and the great claw
  const nip = spent ? 1.5 : [0, 1.5, 3, 1.5][f] * (rage ? 1.6 : 1), cy = spent ? 113 : 86 + (rage ? -3 : 0), v = q => (spent ? cy + q * 0.55 : cy - q), cx = 16;
  L(spent ? [[26, 86, 4, 8], [15, 98, 9, 7], [15, 104, 11, 6.5]] : [[27, 88, 5, 7.6], [18, 103, 13, 7.4], [15, 99, 15, 6.6]], T.coat, 'sleeve');
  L(spent ? [[7, 104, 12, 2.6], [23, 106, 12, 2.6]] : [[7, 97, 19, 2.6], [23, 95, 19, 2.6]], T.gold, 'cuff');
  L([[cx + 5, v(3), 15, 4], [cx + 10 + nip, v(11), 16, 3.4], [cx + 9 + nip, v(19), 17, 2.2], [cx + 5 + nip * 0.6, v(24), 17, 0.9]], T.claw2, 'nipper');
  B(cx, v(2), 16, 10, 8, 8, T.claw, 'claw');
  L([[cx - 4, v(5), 17, 5.6], [cx - 9 - nip, v(15), 18, 5], [cx - 8 - nip, v(25), 18, 3.6], [cx - 1 - nip * 0.6, v(32), 18, 1.1]], T.claw, 'pincer');
  for (const [a, b] of [[-3, 13], [-3, 18], [-2, 23]]) B(cx + a - nip, v(b), 22, 1.3, 1.3, 1.3, T.bone, 'tooth');

  // his left arm, one of the squid's, wound round an anchor; two more behind
  const anchor = (x, y, z) => {
    L([[x, y + 6, z, 1.8], [x, y + 36, z, 2.2]], T.iron, 'anchor'); L([[x - 9, y + 9, z, 1.6], [x + 9, y + 9, z, 1.6]], T.keel, 'stock');
    L([[x - 13, y + 27, z, 1.4], [x - 9, y + 35, z, 2.4], [x, y + 38, z, 2.8], [x + 9, y + 35, z, 2.4], [x + 13, y + 27, z, 1.4]], T.iron, 'fluke');
    for (const s of [-1, 1]) L([[x + s * 13, y + 28, z, 2.6], [x + s * 16, y + 23, z, 0.6]], T.iron, 'fluke');
    L([[x - 3, y + 3, z, 1], [x - 2, y, z, 1], [x + 2, y, z, 1], [x + 3, y + 3, z, 1], [x, y + 6, z, 1], [x - 3, y + 3, z, 1]], T.iron, 'ring');
  };
  if (spent) { anchor(103, 98, 14); L([[93, 88, 4, 7], [103, 98, 9, 5.6], [108, 109, 11, 4.4], [104, 119, 13, 3.2], [98, 123, 15, 2]], T.skin, 'arm'); }
  else {
    const y = (rage ? 47 : 53) + sway;
    L([[93, 87, 2, 7], [104, 93, 7, 6], [112, 86, 10, 5], [113, 76, 11, 4.2]], T.skin, 'arm'); anchor(106, y, 13);
    L([[113, 76, 11, 4], [108, y + 19, 18, 3.6], [101, y + 17, 15, 3], [101, y + 12, 9, 2.6], [108, y + 9, 8, 2.2], [112, y + 5, 16, 1.5]], T.skin, 'coil');
    for (const [x0, way, k] of [[30, -1, 0], [92, 1, 1]]) L([[x0, 126, -15, 5], [x0 + way * 12, 116, -21, 4.4], [x0 + way * 19 + sway, 104, -24, 3.4], [x0 + way * (15 + k * 3), 95 + sway * (k ? -1 : 1), -22, 2.4], [x0 + way * 9, 94, -17, 1.5]], T.skin, `back${way}`);
  }

  // the beard: ink that has grown arms, each coming forward out of the dark and curling its own way
  const flare = rage ? 1 : 0, limp = spent ? 1 : 0;
  BEARD.forEach(([x, out, long, r, pale], n) => {
    const side = Math.abs(out) > 10 ? 1 : 0, way = out < 0 ? -1 : out > 0 ? 1 : (f % 2 ? 1 : -1) * 0.3, pts = [];
    for (let k = 0; k <= 9; k++) {
      const t = k / 9, wave = Math.sin(t * 5 + ph + n * 1.7) * 3 * t * (limp ? 0.3 : 1), curl = Math.max(0, t - 0.68);
      const u = x + out * (limp ? 0.7 : 1 + flare * side * 0.75) * t * t + wave + way * curl * (limp ? 34 : 26), w = (spent ? 80 : 74 - (13 - Math.abs(out)) * 0.35) + long * (spent ? 0.9 : 1) * Math.sin(Math.min(1, t * 1.12) * Math.PI / 2) - (limp ? 0 : curl * 42) - flare * side * Math.max(0, t - 0.35) * 52;
      pts.push([u, Math.min(127, w), 14 - Math.abs(out) * 0.2 + Math.sin(t * Math.PI) * 9 + Math.sin(t * 4 + n * 1.7 + ph) * 3 * t, r * (1 - t * 0.78)]);
    }
    L(pts, pale ? T.ink2 : T.ink, `beard${n}`);
    if (n % 2 === 0) for (let k = 2; k < 8; k++) { const [u, w, z, q] = pts[k]; if (q > 1.9) B(u + way * q * 0.36, w, z + q * 0.85, 1.2, 1.2, 1.2, T.pale, `beard${n}`); }
  });
  made.set(key, list); return list;
}
/** The captain from one side. `f` waves the arms; `mood` 0 spent, 1 as he is, 2 in a rage; `yaw` 0 is his front. */
export function captain(f, mood, yaw = 0) {
  const seen = turned(`captain ${f} ${mood}`, yaw, a => view(body(f, mood), a, { W, H, foot: FOOT, edge: EDGE, pitch: 0.2 })); let c = big.get(seen); if (c) return c;
  c = Object.assign(document.createElement('canvas'), { width: W * D, height: H * D }); const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(seen, 0, 0, W * D, H * D);
  big.set(seen, c); return c;
}
/** Where his two lights are in that picture, in dots; none when his back is to you. */
export function eyeSpots(mood, yaw) {
  const a = Math.round(yaw / (Math.PI / 12)) * Math.PI / 12, cos = Math.cos(a), sin = Math.sin(a); // (the sides its pictures are painted from)
  if (cos < 0.3 || !EYES[mood]) return [];
  return LOOK[mood].map(([x, y]) => [Math.round(W / 2 + cos * mx(x) + sin * 16), Math.round(y + HIGH + SP * (16 * cos - mx(x) * sin))]);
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
