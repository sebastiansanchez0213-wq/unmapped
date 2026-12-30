// Hush: the animals, drawn. Big ones are 4 pixels a dot, small ones 3. Every pose is one picture, painted once and kept.
// They all look west; the caller flips them. A picture's foot is 2 dots above its bottom edge.

import * as K from './dots.js';

const { tone, hash, fbm, sow, int, pick, dot, rect, line, poly, quad, bar, picture } = K;
export const INK = '#1a0c28';
const kept = (name, w, h, f, rag = 0) => picture(`hush beast ${name}`, w, h, () => { K.rough(rag); f(w >> 1, h - 3); K.rough(0); });

// ---- the cub: a small one of her kind. All leg, a plate of horn, two slits to breathe through, ears that each go their own way. No eyes
const HIDE = '#a88a96', DULL = '#745a74', HORN = '#c0b2c0', EAR = '#bc8a84', MOSSY = '#2c8488';
const mangy = (x, y, c) => (hash(x, y >> 2, 171) > 0.74 ? tone(c, -0.28) : hash(x, (y + 1) >> 2, 172) > 0.8 ? tone(c, 0.18) : c);
/** A long ear from (x, y) to its tip (u, v), its hollow side toward you. */
const leaf = (x, y, u, v, w) => {
  const d = Math.hypot(u - x, v - y) || 1, nx = -(v - y) / d, ny = (u - x) / d, at = (t, s) => [x + (u - x) * t + nx * s, y + (v - y) * t + ny * s];
  poly([at(0, -1.3), at(0.4, -w), at(0.76, -w * 0.8), at(1, 0), at(0.78, w * 0.7), at(0.36, w), at(0, 1.3)], DULL, null, { rag: 0, light: 0.24 }); poly([at(0.16, -0.7), at(0.42, -w * 0.5), at(0.74, -w * 0.4), at(0.92, 0), at(0.7, w * 0.3), at(0.36, w * 0.45)], EAR, (p, q, c) => ((p + q * 2) % 5 === 0 ? tone(c, -0.3) : c), { bare: true, rag: 0, light: 0, shade: 0 });
};
const EARS = { up: [[-3, -14], [7, -13]], west: [[-11, -10], [-7, -13]], east: [[12, -11], [13, -7]], split: [[-10, -11], [13, -9]], down: [[9, 4], [12, 1]] };
/** pose: stand, a, p, b, q (four steps of a walk), flat, sit, swim. ears: up, west, east, split, down. mood: '', shut (head low, nosing at something), bite. */
export const cub = (pose, ears = 'up', mood = '') => kept(`cub ${pose} ${ears} ${mood}`, 48, 42, (x0, b) => {
  const x = x0 + 3, flat = pose === 'flat', sit = pose === 'sit', swim = pose === 'swim', up = pose === 'p' || pose === 'q' ? 1 : 0, y = b - up + (flat ? 8 : swim ? 6 : 0), low = mood === 'shut' ? 7 : 0;
  const leg = (q, top, f, lift, far) => bar([[x + q, y - top, 1], [x + q + (q < 0 ? -1.4 : 1.6) + f * 0.4, y - 6 - lift * 0.5, 0.8], [x + q + f, b - 1 - lift, 0.9]], far ? tone(DULL, -0.2) : DULL, null, { rag: 0 });
  const S = { stand: [[-6, 0, 0], [-3, 0, 0], [7, 0, 0], [10, 0, 0]], a: [[-6, -5, 0], [-3, 4, 0], [7, 4, 0], [10, -4, 0]], p: [[-6, -1, 0], [-3, 1, 4], [7, 1, 0], [10, -2, 4]], b: [[-6, 4, 0], [-3, -5, 0], [7, -4, 0], [10, 4, 0]], q: [[-6, 1, 4], [-3, -1, 0], [7, -2, 4], [10, 1, 0]] }[pose];
  if (S) { leg(S[1][0], 10, S[1][1], S[1][2], 1); leg(S[3][0], 9, S[3][1], S[3][2], 1); }
  if (sit) { leg(-3, 10, 0, 0, 1); bar([[x + 9, b - 5, 2.4], [x + 3, b - 2, 1.4], [x - 1, b - 1, 1]], DULL, null, { rag: 0 }); }
  if (flat) { bar([[x + 8, b - 3, 2], [x + 2, b - 1, 1.2]], DULL, null, { rag: 0 }); bar([[x - 6, b - 2, 1.4], [x - 13, b - 1, 1]], DULL, null, { rag: 0 }); }
  // a thin rope of a tail with a rag at its end
  if (!swim) { const [tx, ty] = sit || flat ? [x + 17, b - 2] : [x + 16 + (pose === 'a' ? 1 : pose === 'b' ? -1 : 0), y - 5]; line(x + 11, y - (sit ? 5 : 12), tx, ty - 3, DULL, 1); for (const [q, r] of [[-1, 1], [1, 0], [0, 3]]) line(tx + q, ty - 2 + Math.abs(q), tx + q, ty + r, q ? '#4c3a5a' : '#6a5270'); }
  poly(sit ? [[x - 8, y - 16], [x - 2, y - 18], [x + 6, y - 12], [x + 11, y - 5], [x + 9, b - 1], [x + 3, b - 2], [x - 2, y - 8], [x - 7, y - 9]] : [[x - 9, y - 16], [x - 3, y - 18], [x + 4, y - 16], [x + 11, y - 14], [x + 13, y - 11], [x + 11, y - 8], [x + 2, y - 10], [x - 7, y - 9]], HIDE, mangy, { rag: 0.6 });
  if (!swim && !flat) for (let q = -7; q < 11; q += 1) { const l = Math.floor(hash(q, 5, 173) * 4); if (sit && q > 1) break; for (let k = 0; k < l; k++) dot(x + q, y - 9 + (q > 2 ? 1 : 0) + k, k === l - 1 ? '#5a4460' : tone(HIDE, -0.3)); } // hair coming away in rags
  for (const [q, r] of sit ? [[-3, 18], [2, 15], [6, 11]] : [[-4, 18], [1, 17], [6, 15]]) poly([[x + q - 2, y - r + 2], [x + q - 1, y - r - 1], [x + q + 3, y - r], [x + q + 3, y - r + 3]], HORN, null, { rag: 0 }); rect(x - 8, y - 16, 3, 2, MOSSY); dot(x - 8, y - 14, MOSSY); dot(x - 6, y - 14, tone(MOSSY, 0.3));
  if (S) { leg(S[0][0], 10, S[0][1], S[0][2], 0); leg(S[2][0], 9, S[2][1], S[2][2], 0); } if (sit) leg(-6, 11, 0, 0, 0);
  // the neck and the head: long, blunt, and mostly somewhere else
  const hx = x - 13 - (low ? 3 : flat ? 3 : 0), hy = (flat ? b - 5 : y - 21 + low), E = EARS[ears]; bar([[x - 6, y - 14, 2.8], [hx + 4, hy + 2, 1.9]], HIDE, mangy, { rag: 0.4 });
  const hear = i => leaf(hx + (i ? 4 : 1), hy - 2, hx + (i ? 4 : 1) + E[i][0], hy - 2 + E[i][1], 2.7); hear(1);
  poly([[hx - 9, hy + 4], [hx - 10, hy], [hx - 7, hy - 3], [hx + 1, hy - 5], [hx + 6, hy - 2], [hx + 6, hy + 2], [hx + 2, hy + 5], [hx - 6, hy + 5]], HIDE, mangy, { rag: 0.3 }); poly([[hx - 10, hy + 1], [hx - 7, hy - 3], [hx + 1, hy - 5], [hx + 3, hy - 3], [hx - 1, hy], [hx - 6, hy + 1]], HORN, (p, q, c) => ((p * 2 + q + 60) % 5 === 0 ? tone(c, -0.3) : c), { rag: 0 });
  line(hx - 8, hy + 3, hx - 2, hy + 3, '#2c1838'); for (const q of [0, 2, 4]) line(hx + q, hy + 1 - (q >> 1), hx + q + 1, hy + 4 - (q >> 1), tone(DULL, -0.24)); for (const [q, l] of [[-6, 3], [-4, 2], [-1, 3]]) line(hx + q, hy + 6, hx + q - 1, hy + 5 + l, '#9cc8c0'); if (mood === 'bite') rect(hx - 11, hy + 2, 5, 2, '#e8b040'); hear(0);
  if (swim) { rect(x0 - 17, b - 6, 35, 6, '#1c80a0'); for (let q = -17; q < 18; q++) if (hash(q, 3, 71) > 0.3) dot(x0 + q, b - 7 + (Math.abs(q) > 12 ? 1 : 0), '#8ceee0'); rect(x0 - 10, b - 4, 6, 1, '#3fb0c4'); rect(x0 + 5, b - 3, 7, 1, '#3fb0c4'); }
});
/** What can be seen of the cub over the top of a spade plant: ears. twitch: each at something else. */
export const peek = twitch => kept(`peek ${twitch}`, 34, 26, (x, b) => { const E = EARS[twitch ? 'split' : 'up']; leaf(x + 3, b - 5, x + 3 + E[1][0], b - 5 + E[1][1], 2.8); poly([[x - 8, b], [x - 7, b - 4], [x - 2, b - 7], [x + 4, b - 5], [x + 6, b]], HORN, (p, q, c) => ((p * 2 + q + 60) % 5 === 0 ? tone(c, -0.3) : c), { rag: 0 }); leaf(x - 1, b - 5, x - 1 + E[0][0], b - 5 + E[0][1], 2.8); });

// ---- the longneck: a felted sack slung between three tall arched legs, with one long uncurling frond where the legs join. No head
const hide = (x, y, c) => { const m = fbm(x, y * 1.2, 7, 61); return m > 0.6 ? tone(c, -0.3) : m > 0.56 ? tone(c, -0.14) : m < 0.36 ? tone(c, 0.15) : c; };
const folds = (x, y, c) => { const m = (((y + Math.round(Math.sin(x / 5) * 2.4)) % 7) + 7) % 7; return m === 0 ? tone(c, -0.34) : m === 1 ? tone(c, 0.16) : hide(x, y, c); };
const COATS = ['#bc7a5c', '#aa6470', '#bd8c58', '#9e5c60'];
const PALE = '#e4b8a0', MOSS = '#2f8a84';
const moss = (p, q, c) => (fbm(p, q, 4, 62) > 0.6 ? tone(c, 0.24) : (p * 3 + q) % 7 === 0 ? tone(c, -0.26) : hash(p, q, 72) > 0.9 ? tone(c, 0.28) : c);
/** pose: graze (the frond down at the ground), up (listening: straight up, its end fanned open), a, b (walking), pull (the end round a fruit), chew. */
export const longneck = (k, pose) => kept(`neck ${k} ${pose}`, 98, 88, (x, b) => {
  const col = COATS[k], far = tone(col, -0.42), P = (p, c, t, o) => poly(p.map(([a, q]) => [x + a, b + q]), c, t, o), B = (p, c, t, o) => bar(p.map(([a, q, w]) => [x + a, b + q, w]), c, t, o);
  const s = pose === 'a' ? 3 : pose === 'b' ? -3 : 0, lift = s > 0 ? [2, 0, 0] : s < 0 ? [0, 2, 2] : [0, 0, 0];
  /** A leg: from the joint up over a high knee and down to a foot of three splayed pads. */
  const leg = (knee, foot, c, up) => {
    const [kx, ky] = knee, f = foot, y = -up;
    B([[2, -43, 3.4], [kx, ky, 2.5]], c, hide); B([[kx, ky, 2.5], [(kx + f) / 2 + Math.sign(kx - 2) * 2.5, (ky + y) / 2, 1.7], [f, y - 2.5, 1.6]], c, hide);
    P([[f - 5, y + 1], [f - 2, y - 3], [f + 2, y - 3], [f + 5, y + 1], [f + 2, y], [f, y + 1], [f - 2, y]], tone(c, -0.2), null, { rag: 0 });
    P([[kx - 2, ky - 1], [kx, ky - 4], [kx + 2, ky - 1], [kx, ky + 2]], PALE, null, { rag: 0 });
  };
  leg([9, -36], 7 - s, far, lift[2]);
  leg([-20, -46], -19 + s, col, lift[0]);
  // the sack, lopsided and heavy at the back, with cords trailing under it
  for (const [a, q, h] of [[-7, -15, 7], [-3, -12, 9], [2, -13, 6], [7, -12, 8], [12, -15, 5]]) { line(x + a, b + q, x + a - (s > 0 ? 1 : s < 0 ? -1 : 0), b + q + h, tone(col, -0.3)); rect(x + a - (s > 0 ? 1 : s < 0 ? -1 : 0), b + q + h, 2, 2, PALE); }
  P([[-6, -44], [5, -46], [12, -40], [18, -30], [19, -20], [13, -12], [3, -10], [-6, -13], [-11, -21], [-12, -31], [-10, -39]], col, folds, { rag: 0.14 });
  P([[-10, -22], [-4, -18], [6, -17], [14, -19], [17, -18], [12, -12], [3, -10], [-6, -13]], PALE, (p, q, c) => ((p + (q >> 1)) % 4 === 0 ? tone(c, -0.26) : c), { bare: true, light: 0 });
  for (const [a, q] of [[9, -31], [13, -25], [8, -21]]) { line(x + a - 1, b + q - 2, x + a + 1, b + q + 1, '#4a2440', 2); dot(x + a + 2, b + q + 2, tone(col, 0.3)); }
  leg([22, -53], 23 - s, col, lift[1]);
  // the growth it carries: a cap of moss over the joint, hanging in rags down its back
  P([[-9, -40], [-6, -47], [1, -49], [8, -47], [14, -41], [17, -32], [14, -26], [12, -34], [9, -30], [7, -39], [3, -37], [1, -30], [-1, -40], [-5, -36]], MOSS, moss, { rag: 0.4 });
  for (const [a, q] of [[-4, -46], [6, -45], [12, -38]]) rect(x + a, b + q, 2, 2, '#f0a8cc');
  // the frond, bent for what it is doing
  const N = pose === 'graze' ? [[-2, -46, 4.4], [-16, -53, 3.4], [-29, -47, 2.8], [-35, -31, 2.3], [-35, -12, 1.9], [-35, -7, 1.7]]
    : pose === 'up' ? [[-1, -46, 4.4], [-5, -58, 3.5], [-12, -67, 2.8], [-13, -74, 2.2]]
      : pose === 'pull' ? [[-2, -46, 4.4], [-13, -59, 3.4], [-25, -70, 2.7], [-36, -76, 2.2], [-43, -77, 1.8], [-46, -72, 1.5], [-43, -69, 1.2]]
        : [[-2, -46, 4.4], [-8, -61, 3.5], [-19, -69, 2.8], [-29, -67, 2.3], [-32, -59, 1.9], [-28, -54, 1.6], [-23, -56, 1.4], [-23, -60, 1.1]];
  const teeth = pose === 'graze' ? 4 : 3; // leaves along the outer side of it
  for (let i = 0; i < teeth; i++) { const [a, q, w] = N[i], [c, d] = N[i + 1], u = (a + c) / 2, v = (q + d) / 2, l = Math.hypot(c - a, d - q) || 1, nx = -(d - q) / l, ny = (c - a) / l, e = w + 3.5; P([[u + nx * (w - 1) - (c - a) / l * 2.5, v + ny * (w - 1) - (d - q) / l * 2.5], [u + nx * e + (c - a) / l * 2, v + ny * e + (d - q) / l * 2], [u + nx * (w - 1) + (c - a) / l * 2.5, v + ny * (w - 1) + (d - q) / l * 2.5]], MOSS, null, { rag: 0 }); }
  B(N, tone(col, 0.08), hide);
  if (pose === 'pull') quad(x - 44, b - 77, 5, 6, '#e8a03c');
  const [ex, ey] = N[N.length - 1];
  if (pose === 'graze') for (const [a, q] of [[-8, 0], [-3, 1], [5, 0]]) B([[ex, ey, 1.6], [ex + a * 0.7, ey + 3, 1.1], [ex + a, q - 1, 0.7]], PALE, null, { rag: 0 });
  else if (pose === 'up') for (const [a, q] of [[-8, -4], [-3, -8], [5, -6]]) { B([[ex, ey, 1.6], [ex + a * 0.6, ey + q * 0.6, 1.3], [ex + a, ey + q, 0.7]], PALE, null, { rag: 0 }); rect(x + ex + a - 1, b + ey + q - 1, 2, 2, '#f0a8cc'); }
  else if (pose === 'pull') for (const [a, q] of [[-1, 4], [4, 1]]) B([[ex, ey, 1.2], [ex + a, ey + q, 0.6]], PALE, null, { rag: 0 });
  else for (const [a, q] of [[4, -2], [5, 2]]) B([[ex, ey, 1], [ex + a, ey + q, 0.6]], PALE, null, { rag: 0 });
});

// ---- the river-backs: a squeeze-box lying in the water, with a flat lid to step on and a row of hollow reeds to listen through
const SHELL = ['#c86a4a', '#b85a78', '#c8844a', '#a8609c'];
/** One hollow reed of the river-back, open at the top: its foot at (x, y), `h` high. */
const pipe = (x, y, h, c) => { quad(x, y - h, 2, h, c, null, { rag: 0 }); rect(x, y - h - 1, 2, 1, tone(c, 0.42)); rect(x, y - h, 2, 1, INK); };
/** state: up, low (about to dive), eat, sink (hardly there). */
export const pan = (k, state) => kept(`pan ${k} ${state}`, 52, 34, (x, b) => {
  const c = SHELL[k], sink = state === 'sink' ? 8 : state === 'low' ? 3 : 0, shut = state === 'low' ? 1 : state === 'sink' ? 2 : 0, reed = '#3f9a8a', cut = b - 2, wet = f => (p, q, t) => (q > cut ? '#1c80a0' : f(p, q, t)), h = state === 'low' ? 5 : 0, eat = state === 'eat';
  for (let j = 0; j < 3; j++) for (let i = -17 + j * 2; i < 19 - j * 2; i++) dot(x + i, b - 1 + j, j === 1 && (i + k) % 4 < 2 ? '#8ceee0' : '#125a78');
  if (state !== 'sink') { pipe(x - 17, b - 8, 10 - h, tone(reed, -0.24)); pipe(x - 21, b - 7, (eat ? 4 : 7) - h * 0.6, tone(reed, -0.24)); }
  // the folds, front to back, that open and shut when it breathes
  const L = x - 15 + shut, R = x + 17 - shut, saw = p => (((p - L) % 3) + 3) % 3, zig = []; for (let u = L; u <= R; u += 3) zig.push([u, b - 9 + sink], [u + 1.5, b - 12 + sink]); zig.push([R, b - 9 + sink], [R, b + 1], [L, b + 1]);
  poly(zig, c, wet((p, q, t) => { const m = saw(p); return q > b - 4 + sink ? tone(t, m === 1 ? -0.24 : -0.5) : m === 0 ? tone(t, -0.4) : m === 1 ? tone(t, 0.26) : t; }), { rag: 0 });
  for (const u of [L - 2, R]) quad(u, b - 11 + sink, 2, 12 - sink, tone(c, -0.3), wet((p, q, t) => t), { rag: 0 }); // the boards at its two ends
  // the lid
  poly([[x - 7, b - 12 + sink], [x - 4, b - 15 + sink], [x + 6, b - 15 + sink], [x + 9, b - 12 + sink], [x + 9, b + 1], [x - 7, b + 1]], tone(c, -0.2), wet((p, q, t) => (q & 1 ? tone(t, -0.24) : t)), { rag: 0 });
  poly([[x - 7, b - 12 + sink], [x - 4, b - 15 + sink], [x + 6, b - 15 + sink], [x + 9, b - 12 + sink], [x + 9, b - 5 + sink], [x + 6, b - 3 + sink], [x - 4, b - 3 + sink], [x - 7, b - 5 + sink]], tone(c, 0.24), wet((p, q, t) => { const u = Math.max(Math.abs(p + 0.5 - x - 1) - 1, Math.abs(q + 0.5 - (b - 9 + sink)) + 1); return u > 4 && u < 5 ? tone(t, -0.26) : hash(p >> 1, q, 74) > 0.93 ? tone(t, 0.3) : t; }), { rag: 0 });
  if (state !== 'sink') { rect(x + 3, b - 14 + sink, 5, 2, '#2c9088'); rect(x + 4, b - 14 + sink, 2, 1, '#58c0a0'); rect(x + 8, b - 12 + sink, 1, 3, '#2c9088'); if (k % 2) { line(x + 8, b - 13 + sink, x + 9, b - 17 + sink, '#2c9088'); rect(x + 8, b - 19 + sink, 3, 2, '#ffb0dc'); }
    pipe(x - 24, b - 2, 9 - h, reed); pipe(x - 20, b - 1, (eat ? 8 : 13) - h, reed); if (eat) { quad(x - 22, b - 14, 5, 4, '#e8a03c', null, { rag: 0 }); dot(x - 21, b - 13, '#ffd890'); }
  } else for (const [q, l] of [[-23, 2], [-19, 4], [-16, 2]]) { rect(x + q, b - l, 2, l, reed); rect(x + q, b - l, 2, 1, tone(reed, 0.42)); }
  for (let q = -25; q < 21; q++) if (hash(q, k, 74) > 0.35) dot(x + q, b - (Math.abs(q + 2) > 18 ? 1 : 0), '#8ceee0');
});

// ---- the burl: a battering ram that grew. Ringed bark on five stumps, end-grain for a face, three pipes that hear every noise and hate it
const IVORY = '#e8dcc6', LOG = '#5a68a8', STUMP = '#3c4470';
const bark = (x, b) => (p, q, c) => { const m = (((p - x + Math.round(Math.sin(q / 3.2) * 1.3)) % 9) + 9) % 9, r = hash(p >> 1, q >> 2, 75); return m === 0 ? tone(c, -0.42) : m === 1 ? tone(c, 0.24) : r > 0.9 ? tone(c, -0.24) : r < 0.08 ? tone(c, 0.12) : c; };
const grain = (cx, cy, rx, ry) => (p, q, c) => { const u = Math.abs(p + 0.5 - cx) / rx, v = Math.abs(q + 0.5 - cy) / ry, r = Math.max(u, v, (u + v) * 0.74); return r < 0.2 ? '#8a6a72' : Math.floor(r * 6.2 + hash(p >> 1, q >> 2, 81) * 0.3) % 2 ? tone(c, -0.28) : c; };
export const burl = pose => kept(`burl ${pose}`, 80, 46, (x, b) => {
  const P = (p, c, t, o) => poly(p.map(([u, v]) => [x + u, b + v]), c, t, o), rung = (p, q, c) => ((q - b + 60) % 4 === 0 ? tone(c, -0.26) : c);
  /** One of its three ears: a crooked pipe of old wood with a flared end. */
  const ear = (u, v, w, h, lean, shut) => { bar([[x + u, b + v, w * 0.62], [x + u + lean * 0.2, b + v - h * 0.6, w * 0.5], [x + u + lean, b + v - h + 3, w * 0.5]], IVORY, rung, { rag: 0 }); P([[u + lean - w * 0.9, v - h - 2], [u + lean + w * 0.9, v - h - 2], [u + lean + w * 0.55, v - h + 2], [u + lean - w * 0.55, v - h + 2]], tone(IVORY, 0.2), null, { rag: 0 }); if (!shut) { rect(x + u + lean - w * 0.55, b + v - h - 2, w * 1.1, 1, '#6a4c5c'); rect(x + u + lean - w * 0.4, b + v - h - 1, w * 0.8, 1, '#2c1838'); } };
  /** A stump: thick at the top, and splayed at the foot like the bottom of a tree. */
  const foot = (u, v, far, l = 10) => P([[u, v - l], [u + 6, v - l], [u + 5.5, v - 3], [u + 7, v], [u + 4, v], [u + 3, v - 1], [u + 2, v], [u - 1, v], [u + 0.5, v - 3]], far ? tone(STUMP, -0.3) : STUMP, (p, q, c) => ((p - x - u + 30) % 3 < 1 ? tone(c, -0.22) : c), { rag: 0 });
  if (pose === 'back') { // going away from you: the far rim of the ram, the bark, and the splinters it drags behind
    foot(-14, 0, false); foot(8, 0, false); foot(-3, 1, true);
    P([[-17, -29], [-12, -37], [-4, -40], [5, -40], [12, -37], [17, -29], [13, -25], [-13, -25]], IVORY, (p, q, c) => ((Math.max(Math.abs(p - x) * 0.55, 0) + (q - b + 60)) % 5 < 1.2 ? tone(c, -0.3) : c), { rag: 0.1 });
    P([[-15, -6], [-17, -15], [-15, -27], [-9, -31], [9, -31], [15, -27], [17, -15], [15, -6], [11, -3], [8, -7], [5, -2], [1, -6], [-3, -2], [-6, -6], [-10, -2]], LOG, (p, q, c) => { const m = (((q - b + 90 + Math.round(Math.sin(p / 3) * 1.2)) % 8) + 8) % 8; return m === 0 ? tone(c, -0.42) : m === 1 ? tone(c, 0.24) : hash(p >> 2, q >> 1, 75) > 0.9 ? tone(c, -0.2) : c; }, { rag: 0.16 });
    for (const [q, h, w] of [[-12, 25, 5], [7, 15, 6]]) { rect(x + q, b - h, w, 2, '#2c8488'); rect(x + q + 1, b - h, w - 3, 1, '#58c0a0'); } ear(-1, -21, 6, 9, -3, false); ear(2, -13, 5, 8, 3, false); ear(-1, -7, 4, 6, -2, false); return;
  }
  const run = pose === 'run a' || pose === 'run b', s = pose === 'a' || pose === 'run a' ? 2 : pose === 'b' || pose === 'run b' ? -2 : 0, sleep = pose === 'sleep', d = sleep ? 6 : run && s > 0 ? -1 : 0, low = run ? 3 : pose === 'paw' ? 3 : sleep ? 1 : 0, fx = run ? -3 : pose === 'paw' ? 1 : 0;
  const stump = (u, k, far, up = 0) => foot(u + s * k * (run ? 2 : 1), -(up || (k === Math.sign(s) && s ? 1 : 0)), far);
  if (!sleep) { stump(-7, -1, true); stump(9, 1, true); }
  for (const [u, v, l] of [[22, -21, 8], [23, -16, 10], [22, -11, 7]]) P([[u, v + d - 2], [u + l, v + d], [u, v + d + 3]], tone(LOG, -0.1), null, { rag: 0 }); // it was broken off something, once
  const back = run ? 5 : 0; for (const [u, v, w, h, n] of [[-6, -25, 6, 13, -4], [5, -24, 5, 11, 3], [14, -21, 4, 8, 4]]) ear(u, v + d, w, sleep ? 6 : pose === 'paw' ? h + 1 : h - back * 0.4, sleep ? n * 0.5 : n + back, sleep);
  P([[-22, -6 + d], [-23, -18 + d], [-21, -27 + d], [-12, -29 + d], [3, -28 + d], [15, -26 + d], [22, -22 + d], [25, -15 + d], [23, -8 + d], [14, -5 + d], [-10, -4 + d]], LOG, bark(x, b));
  for (const [q, h, w] of [[-15, 27, 6], [7, 26, 5], [17, 22, 5]]) { rect(x + q, b - h + d, w, 2, '#2c8488'); rect(x + q + 1, b - h + d, w - 3, 1, '#58c0a0'); dot(x + q + 1, b - h + 2 + d, '#2c8488'); dot(x + q + w - 2, b - h + 2 + d, '#2c8488'); }
  if (!sleep) { stump(-16, 1, false, pose === 'paw' ? 4 : 0); stump(1, -1, false); stump(15, 1, false); } else for (const u of [-13, 1, 14]) P([[u, -3], [u + 6, -3], [u + 8, 0], [u - 1, 0]], STUMP, null, { rag: 0 });
  // the ram: a collar of bark, and the face, all rings
  const cx = -28 + fx, cy = -16 + low + (sleep ? 3 : 0), O = (u, rx, ry) => [[u - rx * 0.5, cy - ry], [u + rx * 0.5, cy - ry], [u + rx, cy - ry * 0.5], [u + rx, cy + ry * 0.5], [u + rx * 0.5, cy + ry], [u - rx * 0.5, cy + ry], [u - rx, cy + ry * 0.5], [u - rx, cy - ry * 0.5]];
  P(O(cx + 7, 7, 13), LOG, bark(x + 3, b), { rag: 0.2 }); P(O(cx + 3, 7.5, 14), '#6e7cbc', (p, q, c) => (q % 4 === 0 ? tone(c, -0.3) : c), { rag: 0.2 }); P(O(cx, 7, 13), IVORY, grain(x + cx, b + cy, 7, 13), { rag: 0.1 });
  line(x + cx - 5, b + cy - 5, x + cx - 2, b + cy - 1, '#6a4c5c'); line(x + cx + 2, b + cy + 3, x + cx + 4, b + cy + 8, '#6a4c5c');
  if (pose === 'daze') { line(x + cx + 1, b + cy - 12, x + cx - 2, b + cy + 2, '#4a2c4c'); line(x + cx - 2, b + cy + 2, x + cx + 2, b + cy + 11, '#4a2c4c'); for (const [q, r, w] of [[-38, -24, 2], [-34, -34, 3], [-25, -36, 2], [-19, -40, 2], [-37, -7, 3]]) { rect(x + q, b + r, w, 2, '#d8ccb8'); dot(x + q + w, b + r + 1, '#8a78a8'); } } // chips and dust
  if (pose === 'paw') for (const [q, r] of [[-20, -3], [-23, -1], [-16, -1], [-33, -1]]) rect(x + q, b + r, 3, 2, '#e8dcf0');
}, 0.16);

// ---- what steals the fruit: a bladder that flies by squeezing itself, and two arms that are all reach
export const snatcher = (f, has) => kept(`snatcher ${f} ${has}`, 44, 32, (x, b) => {
  const c = '#3c6cc0', G = '#f0c040', P = (p, k, t, o) => poly(p.map(([u, v]) => [x + u, b + v]), k, t, o), w = f ? 2 : 0;
  const arm = (p, far) => { bar(p.slice(0, 3).map(([u, v, r]) => [x + u, b + v, r]), tone(c, far ? -0.34 : -0.1), null, { rag: 0 }); bar(p.slice(2).map(([u, v]) => [x + u, b + v, 0.8]), far ? tone(G, -0.24) : G, null, { rag: 0 }); };
  if (has) quad(x - 5, b - 6, 6, 6, '#e8a03c', (p, q, k) => (p - x + 5 === 1 && q - b + 6 < 3 ? '#ffd890' : k), { rag: 0 });
  arm(has ? [[4, -11, 1.2], [8, -7, 1], [4, -4, 0.9], [1, -1], [-1, -2]] : [[4, -11, 1.2], [10 + w, -8, 1], [11 + w, -3, 0.9], [8 + w, 0], [6 + w, -2]], true);
  for (const [v, l] of [[-22, 4], [-19, 6], [-16, 6], [-13, 4]]) { line(x - 10, b + v + 2, x - 11 - l, b + v + (f ? 1 : 0), '#a8c4f0'); dot(x - 12 - l, b + v + (f ? 1 : 0), G); } // the comb it hears you with
  P(f ? [[-13, -17], [-11, -21], [-3, -23], [6, -22], [12, -19], [16, -18], [19, -20], [19, -13], [16, -15], [11, -13], [4, -11], [-5, -11], [-11, -13]] : [[-12, -18], [-10, -24], [-3, -28], [5, -27], [10, -22], [14, -19], [17, -20], [17, -14], [14, -16], [10, -13], [4, -10], [-5, -10], [-10, -13]], c, (p, q, k) => { const v = q - b + 18, u = p - x + 2, m = (((u + Math.sign(u) * Math.round(-v * v / 16)) % 5) + 5) % 5; return u > 14 ? k : m === 0 ? tone(k, -0.34) : m === 1 && v < 2 ? tone(k, 0.26) : v > 3 ? tone(k, -0.12) : k; }, { rag: 0 });
  P(f ? [[18, -21], [21, -21], [21, -12], [18, -12]] : [[16, -20], [18, -20], [18, -14], [16, -14]], G, null, { rag: 0 }); if (f) for (const q of [-19, -16, -14]) dot(x + 21, b + q, INK);
  arm(has ? [[-6, -11, 1.4], [-11, -8, 1.1], [-8, -4, 1], [-5, -1], [-2, -2]] : [[-6, -11, 1.4], [-10 + w, -8, 1.1], [-7 + w, -3, 1], [-4 + w, 0], [-1 + w, -2]], false);
});

// ---- the small ones, everywhere
/** Two blades spinning about one bead. */
export const moth = f => kept(`moth ${f}`, 21, 20, (x, b) => {
  const P = (p, c) => poly(p.map(([u, v]) => [x + 0.5 + u, b - 6.5 + v]), c, null, { rag: 0, shade: 0.2 }), [A, B] = f ? [[[-2, -7], [0, -8], [1.5, -5], [1, 0], [2, 7], [0, 8], [-1.5, 5], [-1, 0]], [[-9, 0], [-7, -2], [0, -1], [8, -1], [9, 0], [7, 2], [0, 1], [-8, 1]]] : [[[-9, -4], [-7, -5], [0, -1.2], [8, 2], [9, 4], [6, 4.6], [0, 1.2], [-8, -2]], [[-5, 6], [-6, 4], [-1, 0], [4, -7], [6, -7], [6, -4], [1, 1], [-3, 6]]];
  P(B, '#f0a860'); P(A, '#ffe08a'); quad(x - 1, b - 8, 3, 3, '#c0509a', null, { rag: 0, edge: INK }); dot(x - 1, b - 8, '#ffc0e0');
});
/** A bell on one spring. f: 0 squashed down, 1 let go. */
export const hopper = f => kept(`hopper ${f}`, 20, 29, (x, b) => {
  const y = b - (f ? 11 : 6), S = '#a8801c', C = '#e8c848'; quad(x - 4, b - 1, 8, 1, tone(S, -0.2), null, { rag: 0 });
  const n = f ? 4 : 3, up = (b - 1 - y) / n; for (let i = 0; i < n; i++) { const v = b - 2 - i * up, w = 4 - (i === n - 1 ? 1 : 0); line(x - w, v, x + w - 1, v - up * 0.7, tone(S, -0.44)); line(x - w, v - (f ? 1 : 0), x + w - 1, v - up * 0.7 - (f ? 1 : 0), i & 1 ? tone(S, 0.34) : '#d8a838'); }
  rect(x - 1, y + 1, 2, f ? 3 : 2, '#ff9060'); poly([[x - 6, y], [x - 5, y - 5], [x - 3, y - 8], [x + 3, y - 8], [x + 5, y - 5], [x + 6, y]], C, (p, q, c) => ((p - x + 20) % 4 === 0 ? tone(c, -0.26) : c), { rag: 0 });
  quad(x - 7, y - 1, 14, 2, '#f4dc78', null, { rag: 0 }); for (const q of [-4, -1, 2]) rect(x + q, y - 4, 1, 2, '#6a4a14'); for (const [q, r] of [[-3, 11], [0, 13], [2, 11]]) { line(x + q, y - 9, x + q, y - r, '#6a4a14'); dot(x + q, y - r - (f ? 0 : 0), '#ff9060'); }
});
/** A muff of long fibres on a fringe of little feet, open at one end, with one spoon to listen with. k: its colour. pose: graze (the open end down, the spoon laid along its back), up (the spoon high), a, b. */
export const tuftling = (k, pose) => kept(`tuft ${k} ${pose}`, 36, 32, (x, b) => {
  const c = ['#e8d8f0', '#c8a8d8', '#f0c8c8', '#a8d0d0'][k], s = pose === 'a' ? 1 : pose === 'b' ? 2 : 0, graze = pose === 'graze', Y = '#ffd890', DEEP = '#4a3460', P = (p, t, f, o) => poly(p.map(([u, v]) => [x + u, b + v]), t, f, { rag: 0, ...o }), bob = s === 2 ? 1 : 0;
  for (let i = 0; i < 7; i++) { const q = x - 8 + i * 3, l = s && (i + s) % 2 ? 1 : 0; rect(q, b - 5, 2, 5 - l, DEEP); rect(q - 1, b - 1 - l, 3, 1, '#7a5a94'); }
  const off = p => (hash(p, 1, 76) * 9) | 0, hair = (p, q, t) => { const r = hash(p >> 1, (q + off(p >> 1)) >> 3, 76), e = (q + off(p >> 1)) & 7; return (p & 1) === 0 && e > 1 && r < 0.6 ? tone(t, -0.24) : e === 0 && r > 0.3 ? tone(t, -0.36) : r > 0.74 ? tone(t, 0.42) : t; };
  P([[-9, -5], [-11, -10], [-9, -15 - bob], [-4, -18 - bob], [4, -18 - bob], [9, -15 - bob], [12, -10], [12, -5]], c, hair);
  for (let q = -10; q < 14; q++) { const l = 1 + ((hash(q >> 1, 2, 76) * 4) | 0); for (let j = 0; j < l; j++) dot(x + q, b - 5 + j, j === l - 1 || (q & 1 && hash(q >> 1, 2, 76) > 0.6) ? tone(c, -0.52) : q & 1 ? tone(c, -0.28) : tone(c, -0.1)); }
  for (const [u, v, l] of [[-6, -18, 2], [-1, -20, 2], [8, -18, 3], [11, -14, 4], [13, -9, 5]]) for (let j = 0; j < l; j++) dot(x + u + (j > 1 ? 1 : 0), b + v + j - bob, tone(c, j === l - 1 ? -0.36 : -0.12)); // loose ends
  const e = graze ? 3 : 0; P([[-15, -6 + e], [-15, -11 + e], [-12, -15 + e], [-8, -13 + e], [-7, -8 + e], [-9, -4 + e], [-12, -3 + e]], tone(c, 0.16), (p, q, t) => ((p + q) % 3 === 0 ? tone(t, -0.24) : t)); P([[-14, -7 + e], [-14, -11 + e], [-12, -13 + e], [-10, -12 + e], [-9, -8 + e], [-11, -5 + e]], DEEP, null, { bare: true, light: 0, shade: 0 });
  for (const [u, v] of [[-13, -8], [-11, -7], [-12, -11]]) line(x + u, b + v + e, x + u, b + v + 1 + e, '#e88aa8');
  const [stalk, bowl] = graze ? [[[2, -18], [7, -22], [11, -20]], [[9, -20], [14, -20], [15, -16], [12, -14], [9, -16]]] : pose === 'up' ? [[[2, -18], [4, -23], [1, -25]], [[-6, -28], [0, -28], [1, -25], [-1, -22], [-5, -23]]] : [[[2, -18 - bob], [3, -21 - bob], [-1, -23 - bob]], [[-7, -26 - bob], [-2, -25 - bob], [-1, -22 - bob], [-3, -19 - bob], [-7, -21 - bob]]];
  bar(stalk.map(([u, v]) => [x + u, b + v, 0.9]), Y, null, { rag: 0 }); P(bowl, Y); const [bx, by] = bowl[0]; if (graze) rect(x + bx + 1, b + by + 4, 4, 1, '#a85c80'); else rect(x + bx + 1, b + by + 1, 2, 4, '#a85c80');
});
/** An arch of plates that walks on its two ends, one of a long line, each with a bit of leaf held up in its prongs. curled: shut into a ring, playing at being a pebble. */
export const beetle = (f, load, curled) => kept(`beetle ${f} ${load} ${curled}`, 24, 22, (x, b) => {
  const c = '#c84c5c', slab = (sy, n) => (p, q, t) => { const m = (Math.atan2(sy - q, p + 0.5 - x) * n / Math.PI + 9) % 1; return m < 0.24 ? tone(t, -0.46) : m > 0.72 ? tone(t, 0.3) : t; };
  if (curled) { poly([[x - 6, b], [x - 7, b - 4], [x - 4, b - 8], [x + 3, b - 8], [x + 7, b - 4], [x + 6, b]], '#8478a4', slab(b - 4, 4), { rag: 0 }); rect(x - 1, b - 5, 3, 1, '#4a3a68'); dot(x, b - 4, '#4a3a68'); return; }
  const w = f ? 5 : 7, y = b - (f ? 10 : 8);
  if (load) { const l = ['', '#38b09c', '#ffb0dc', '#ffd070'][load]; poly([[x - 7, y - 5], [x - 3, y - 8], [x + 4, y - 7], [x + 8, y - 4], [x + 3, y - 2], [x - 2, y - 2]], l, (p, q, t) => ((p + q * 2 + 90) % 5 === 0 ? tone(t, -0.28) : t), { rag: 0 }); line(x - 5, y - 5, x + 5, y - 5, tone(l, -0.4)); }
  bar([[x - w, b - 1, 1.5], [x - w, b - 5, 2], [x - 2, y, 2.5], [x + 3, y, 2.4], [x + w, b - 5, 2], [x + w, b - 1, 1.5]], c, slab(b - 2, 9), { rag: 0 });
  for (const q of [-3, 3]) line(x + q, y - 2, x + q + Math.sign(q), y - 5, '#4a2040'); for (const [q, r] of [[-2, -7], [-3, -5], [-2, -3]]) line(x - w - 1, b + r + 1, x - w + q - 1, b + r, '#4a2040'); rect(x - w - 1, b - 1, 3, 1, '#f0a8a0'); rect(x + w - 1, b - 1, 3, 1, '#d88a88');
});
/** A stack of rings with a light down the middle, sliding along on a skirt. inside: shut tight, light out. */
export const snail = inside => kept(`snail ${inside}`, 26, 31, (x, b) => {
  const hoop = (w, y, u, c) => quad(x + u - w, b + y, w * 2, 2, c, (p, q, t) => ((p + y + 90) % 5 === 0 ? tone(t, -0.28) : t), { rag: 0 });
  if (inside) { for (const [w, y] of [[7, -2], [6, -5], [8, -8]]) hoop(w, y, 0, '#4a6c94'); rect(x - 6, b - 9, 12, 1, '#7c9cbc'); rect(x - 4, b - 8, 8, 1, '#2c4468'); return; }
  poly([[x - 12, b], [x - 10, b - 3], [x - 6, b - 5], [x + 5, b - 5], [x + 9, b - 3], [x + 12, b]], '#a8849c', (p, q, c) => ((p + (q >> 1) + 60) % 4 === 0 ? tone(c, -0.3) : c), { rag: 0 }); for (let q = -11; q < 12; q++) if ((q + 30) % 4 < 2) dot(x + q, b, '#d8a0c0');
  for (const [w, y, u] of [[3, -7, 0], [3, -12, -1], [4, -17, 0]]) { rect(x + u - w, b + y - 2, w * 2, 5, '#1c5c60'); rect(x + u - w + 1, b + y - 2, w * 2 - 2, 5, '#b8f4d8'); rect(x + u - 1, b + y - 2, 2, 5, '#fffbe0'); } // the light down the middle
  hoop(6, -8, 0, '#58dcc4'); hoop(5, -13, -1, '#58dcc4');
  poly([[x - 9, b - 22], [x + 8, b - 22], [x + 6, b - 18], [x - 6, b - 18]], '#58dcc4', (p, q, c) => ((p + 90) % 4 === 0 ? tone(c, -0.28) : c), { rag: 0 }); rect(x - 7, b - 22, 14, 1, '#1c5c60'); rect(x - 5, b - 22, 10, 1, '#fffbe0'); rect(x - 4, b - 23, 8, 1, '#b8f4d8'); for (const [u, v, l] of [[-4, -6, 5], [0, 1, 6], [3, 6, 4]]) { line(x + u, b - 23, x + (u + v) / 2, b - 24 - l * 0.6, '#d8a0c0'); line(x + (u + v) / 2, b - 24 - l * 0.6, x + v, b - 22 - l, '#d8a0c0'); dot(x + v, b - 22 - l, '#ffe0f0'); }
});
/** Three stalks and a pod that stand in the reeds and look like reeds. open: the pod has burst into a rattle as wide as it is tall. */
export const stilt = open => kept(`stilt ${open}`, 46, 48, (x, b) => {
  const c = '#4ab49c', L = '#7ee0b8', D = '#3c9c88', V = '#8a3c78', rib = (p, q, k) => ((p - x + 30) % 3 === 0 ? tone(k, -0.3) : hash(p, q >> 1, 77) > 0.86 ? tone(k, 0.4) : k);
  if (!open) {
    for (const [u, v, k] of [[1, 3, D], [-1, -4, L], [0, 0, c]]) line(x + u, b - 15, x + v, b, k); line(x - 3, b - 17, x - 7, b - 31, L); quad(x - 8, b - 36, 2, 5, V, null, { rag: 0 }); line(x + 4, b - 18, x + 7, b - 33, c); quad(x + 6, b - 38, 2, 5, V, null, { rag: 0 });
    poly([[x - 2, b - 14], [x - 4, b - 20], [x - 3, b - 29], [x, b - 35], [x + 3, b - 29], [x + 4, b - 20], [x + 2, b - 14]], c, rib, { rag: 0 }); line(x, b - 36, x, b - 39, L); quad(x - 1, b - 44, 2, 5, V, null, { rag: 0 }); return;
  }
  for (const [k, foot, col] of [[[3, -8], [2, 0], D], [[-9, -10], [-12, 0], L], [[10, -10], [14, 0], c]]) { line(x + 1, b - 15, x + k[0], b + k[1], col, 2); line(x + k[0], b + k[1], x + foot[0], b + foot[1], col); rect(x + k[0], b + k[1] - 1, 2, 2, V); rect(x + foot[0] - 1, b, 3, 1, col); }
  // the rattle: seven rods in a skin that is torn between them, a hollow seed at the end of each
  const rod = i => { const a = Math.PI * (0.97 - i * 0.94 / 6), l = [17, 21, 20, 24, 21, 22, 16][i]; return r => [x + 0.5 + Math.cos(a) * l * r, b - 18 - Math.sin(a) * l * r]; };
  for (let i = 0; i < 6; i++) { const p = rod(i), q = rod(i + 1), m = [(p(0.62)[0] + q(0.62)[0]) / 2, (p(0.62)[1] + q(0.62)[1]) / 2 + 2]; poly([p(0.1), p(0.84), m, q(0.84), q(0.1)], i & 1 ? '#58c4ac' : D, null, { rag: 0, shade: 0.2 }); }
  for (let i = 0; i < 7; i++) { const p = rod(i), [u, v] = p(1).map(Math.round); line(...p(0.15), ...p(0.95), i % 2 ? '#c8f0d0' : L); quad(u - 1, v - 2, 3, 4, V, null, { rag: 0 }); dot(u - 1, v - 2, '#f0a8d8'); }
  // and the pod it was folded up in, split down the front
  poly([[x - 1, b - 13], [x - 6, b - 17], [x - 9, b - 23], [x - 8, b - 28], [x - 3, b - 21], [x, b - 16]], c, rib, { rag: 0 }); poly([[x + 2, b - 13], [x + 7, b - 17], [x + 10, b - 22], [x + 9, b - 27], [x + 4, b - 21], [x + 1, b - 16]], tone(c, -0.12), rib, { rag: 0 }); for (const [u, v] of [[-1, -20], [1, -22], [3, -19]]) { line(x + u, b - 16, x + u, b + v, '#c8783c'); dot(x + u, b + v, '#ffd890'); }
});
/** One ear on a stalk, as big as the rest of it. It stands up out of its hole on three roots to hear who that was. */
export const listener = (pose, k = 0) => kept(`listener ${pose} ${k}`, 24, 32, (x, b) => {
  const c = ['#c89468', '#b87c70', '#d8ac70'][k], P = (p, t, f, o) => poly(p.map(([u, v]) => [x + u, b + v]), t, f, { rag: 0, ...o }); for (let i = -7; i < 8; i++) for (let j = 0; j < 3; j++) if (Math.abs(i) < 8 - Math.abs(j - 1) * 2) dot(x + i, b - 1 + j, '#3a2458');
  if (pose === 'gone') return;
  if (pose === 'half') { P([[-3, 1], [-4, -6], [-3, -11], [0, -14], [3, -10], [4, -5], [3, 1]], c, (p, q, t) => ((p - x + 21) % 3 === 0 ? tone(t, -0.34) : t)); line(x - 2, b - 9, x - 1, b - 3, '#4a2440'); P([[1, -14], [4, -13], [5, -9], [3, -9]], tone(c, 0.2)); }
  else {
    for (const [u, v] of [[5, -1], [-5, -1], [0, 1]]) bar([[x, b - 8, 1.3], [x + u * 0.8, b - 5, 1], [x + u, b + v, 0.9]], tone(c, u > 0 ? -0.34 : -0.16), null, { rag: 0 });
    bar([[x, b - 8, 1.6], [x + 2, b - 12, 1.4]], c, null, { rag: 0 });
    // one sheet curled round on itself into a hood: its folds outside, the hollow deep at the back, and the bead that trembles in front of it
    P([[1, -10], [-4, -12], [-8, -14], [-9, -17], [-8, -20], [-9, -23], [-7, -27], [-2, -29], [4, -27], [8, -23], [9, -17], [6, -12]], tone(c, -0.1), (p, q, t) => ((Math.round(Math.hypot((p - x + 6) * 0.9, q - b + 20)) % 4) === 0 ? tone(t, -0.34) : t));
    P([[-8, -16], [-7, -20], [-8, -23], [-6, -26], [-2, -27], [2, -24], [3, -19], [1, -15], [-3, -13], [-6, -14]], tone(c, 0.5), (p, q, t) => ((q - b + 60 + ((p - x) >> 2)) % 4 === 0 ? tone(c, 0.04) : t), { bare: true, light: 0.2, shade: 0 });
    P([[-2, -27], [2, -24], [3, -19], [1, -15], [-3, -13], [-1, -17], [0, -20], [-1, -24]], '#4a2440', null, { bare: true, light: 0, shade: 0 }); line(x + 1, b - 20, x - 6, b - 21, '#e08c8c'); rect(x - 8, b - 22, 2, 2, '#ffe8c8');
  }
  for (let i = -6; i < 7; i++) dot(x + i, b + 1, i % 3 ? '#8a68b4' : '#6a4c98');
});
/** A rock, until you stand beside it. */
export const cobble = f => kept(`cobble ${f}`, 36, 26, (x, b) => { const up = f === 'sit' ? 0 : 4, w = f === 'b' ? 2 : -1; if (up) for (const q of [-9, -3, 3, 8]) quad(x + q + (q % 2 ? w : -w), b - 5, 3, 5, '#5a4a78'); poly([[x - 14, b - up], [x - 14, b - 7 - up], [x - 10, b - 7 - up], [x - 9, b - 13 - up], [x - 2, b - 14 - up], [x - 1, b - 17 - up], [x + 6, b - 17 - up], [x + 8, b - 11 - up], [x + 13, b - 9 - up], [x + 14, b - up]], '#8478a4', (p, q, c) => { const j = b - up - q, m = j % 5; return m === 0 ? tone(c, -0.3) : m === 4 ? tone(c, 0.16) : hash((p + (Math.floor(j / 5)) * 5) >> 3, Math.floor(j / 5), 78) < 0.3 ? tone(c, -0.12) : c; }); rect(x + 2, b - 12 - up, 6, 2, '#2c8488'); rect(x - 8, b - 6 - up, 4, 2, '#2c8488'); });
/** A skin stretched between five ribs that sails over everything, rippling, with threads let down to feel for sound. (These two and the leaper lead with their EAST end: whoever sends them across turns them that way.) */
export const ray = f => kept(`ray ${f}`, 62, 44, (x, b) => {
  const c = '#4c8cc8', R = [0, 1, 2, 3, 4].map(i => { const u = -21 + i * 10, h = [6, 11, 12, 9, 5][i], y = b - 22 + Math.round(Math.sin(i * 1.35 + (f ? 3.1 : 0)) * 3); return { t: [x + u + h * 0.6, y - h], b: [x + u - h * 0.6, y + h] }; }), mid = (p, q, k) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + k];
  R.forEach(({ b: [p, q] }, i) => { const l = [5, 8, 6, 8, 5][i]; let u = p; for (let j = 1; j < l; j++) { u = p - Math.round(j * 0.35 + Math.sin(j * 0.8 + i + f * 2)); dot(u, q + j, '#8ceee0'); } rect(u, q + l, 2, 2, '#ffb0dc'); });
  const rim = []; R.forEach(({ t }, i) => { if (i) rim.push(mid(R[i - 1].t, t, 5)); rim.push(t); }); for (let i = 4; i >= 0; i--) { rim.push(R[i].b); if (i) rim.push(mid(R[i - 1].b, R[i].b, -5)); }
  const side = (p, q) => { let n = 0; for (const { t, b: e } of R) if ((e[0] - t[0]) * (q - t[1]) - (e[1] - t[1]) * (p - t[0]) < 0) n++; return n; }; // which panel a dot is in
  poly(rim, c, (p, q, k) => { const n = side(p + 0.5, q + 0.5), l = side(p - 0.5, q + 0.5), m = side(p + 1.5, q + 0.5), g = side(p - 3, q + 0.5); return l !== n ? '#b4dcf0' : m !== n ? tone(k, -0.36) : g !== n ? tone(k, 0.2) : hash(p >> 1, q >> 1, 79) > 0.97 ? '#8ceee0' : n & 1 ? tone(k, -0.12) : k; }, { light: 0.36, shade: 0.24, rag: 0 });
  R.forEach(({ t }) => quad(t[0] - 1, t[1] - 1, 2, 2, '#ffb0dc', null, { rag: 0, edge: '#24486c' }));
  const n = R[4]; for (const [u, v] of [[8, -4], [9, 1]]) line(n.t[0] - 2, n.t[1] + 5, n.t[0] + u - 2, n.t[1] + 5 + v + (f ? 1 : -1), '#a4d0e8');
});
export const rayShade = () => kept('ray shade', 44, 20, (x, b) => { const p = [[-19, 3], [-15, -4], [-10, -2], [-5, -8], [1, -5], [6, -7], [11, -4], [18, -5], [14, 3], [9, 2], [2, 7], [-4, 5], [-11, 7], [-14, 3]].map(([u, v]) => [x + u, b - 8 + v]); for (let j = -9; j < 9; j++) for (let i = -20; i < 20; i++) if (K.inPoly(p, x + i + 0.5, b - 8 + j + 0.5)) dot(x + i, b - 8 + j, '#1e1432'); });
/** A flat hoop that skips out of the water with its ribbons behind it. f: 0 going up, 1 coming down. */
export const fish = f => kept(`fish ${f}`, 30, 30, (x, b) => {
  const a = f ? 0.5 : -0.5, ca = Math.cos(a), sa = Math.sin(a), at = (u, v) => [x + 4 + u * ca - v * sa, b - 10 + u * sa + v * ca], c = '#f08a5c', loc = (p, q) => [(p - x - 4) * ca + (q - b + 10) * sa, -(p - x - 4) * sa + (q - b + 10) * ca];
  const O = [[-8, 0], [-6, -3], [-1, -5], [5, -4], [8, -1], [7, 2], [2, 4.4], [-5, 3.4]], H = [[-4, 0], [-2, -1.6], [2, -2], [4.6, -0.6], [3, 1.4], [-2, 1.6]];
  [[-2.6, '#f0a860'], [0, '#ffd070'], [2.4, '#ffe8a8']].forEach(([v, k], i) => { let was = at(-6, v * 0.7); for (let j = 1; j < 7; j++) { const n = at(-6 - j * 2, v * (0.7 + j * 0.16) + Math.sin(j * 1.3 + i * 1.9 + f) * 1.2); line(...was, ...n, k); was = n; } });
  K.part((p, q) => { const [u, v] = loc(p, q); return K.inPoly(O, u, v) && !K.inPoly(H, u, v); }, [x - 6, b - 19, x + 14, b - 1], c, (p, q, t) => { const [u, v] = loc(p + 0.5, q + 0.5), m = (Math.atan2(v * 1.7, u) * 2.2 + 20) % 1; return v > 2.4 ? '#ffd9a0' : m < 0.3 ? tone(t, -0.32) : m > 0.8 ? tone(t, 0.24) : t; }, { rag: 0, light: 0.36 });
});
/** What was in the egg: half of it still on, three twigs of legs, and one funnel, which has never heard anything before. */
export const hatchling = f => kept(`hatch ${f}`, 24, 33, (x, b) => {
  const O = '#e8a03c', T = '#a8dcd4', w = f ? 1 : -1, P = (p, t, g, o) => poly(p.map(([u, v]) => [x + u, b + v]), t, g, { rag: 0, ...o }); for (const [u, k, v] of [[-2, -4, -3 - f], [1, 2, 1], [4, 6, 5 + f]]) { line(x + u, b - 6, x + k, b - 3, O); line(x + k, b - 3, x + v, b, O); }
  bar([[x + 1, b - 11, 2.6], [x + 2, b - 16, 1.4], [x + w, b - 20, 1.2]], '#d08494', (p, q, c) => (q % 3 === 0 ? tone(c, -0.26) : c), { rag: 0 });
  P([[-1 + w, -20], [-3 + w * 2, -23], [-7 + w * 2, -26], [-3 + w * 2, -27], [1 + w * 2, -26], [4 + w * 2, -27], [7 + w * 2, -25], [3 + w * 2, -22], [2 + w, -20]], '#f0b04c', (p, q, c) => ((p - x + 20) % 3 === 0 ? tone(c, -0.26) : c)); rect(x - 4 + w * 2, b - 26, 8, 1, '#6a3048'); rect(x - 2 + w * 2, b - 25, 5, 1, '#6a3048'); dot(x + w * 2, b - 26, '#ffe0a0');
  P([[-7, -11], [-5, -9], [-3, -12], [-1, -9], [2, -11], [4, -9], [6, -13], [8, -10], [7, -6], [4, -3], [-2, -3], [-6, -6]], T, (p, q, c) => (hash(p >> 1, q >> 1, 80) > 0.74 ? '#5c8cb4' : c));
});

export const sheet = () => [['cub', cub('stand'), 3], ['cub a', cub('a', 'west'), 3], ['cub p', cub('p', 'split'), 3], ['cub b', cub('b', 'east'), 3], ['cub q', cub('q'), 3], ['flat', cub('flat', 'down'), 3], ['sit', cub('sit'), 3], ['swim', cub('swim'), 3], ['shut', cub('sit', 'down', 'shut'), 3], ['bite', cub('stand', 'west', 'bite'), 3], ['peek', peek(0), 3], ['peek', peek(1), 3],
  ...['graze', 'up', 'a', 'pull'].map((p, i) => [`neck ${p}`, longneck(i, p), 3]), ...[0, 1, 2, 3].map(k => [`pan ${k}`, pan(k, ['up', 'low', 'eat', 'sink'][k])]), ...['a', 'paw', 'run a', 'daze', 'sleep', 'back'].map(p => [`burl ${p}`, burl(p)]),
  ['snatcher', snatcher(0, 0), 3], ['with fruit', snatcher(1, 1), 3], ['moth', moth(0), 3], ['moth', moth(1), 3], ['hopper', hopper(0), 3], ['hopper', hopper(1), 3], ...[0, 1, 2, 3].map(k => ['tuftling', tuftling(k, ['graze', 'up', 'a', 'b'][k]), 3]), ['beetle', beetle(0, 1, 0), 3], ['beetle', beetle(1, 2, 0), 3], ['curled', beetle(0, 0, 1), 3], ['snail', snail(0), 3], ['inside', snail(1), 3], ['stilt', stilt(0), 3], ['open', stilt(1), 3], ['listener', listener('up'), 3], ['half', listener('half', 1), 3], ['gone', listener('gone'), 3], ['cobble', cobble('sit'), 3], ['cobble', cobble('a'), 3], ['ray', ray(0), 3], ['ray', ray(1), 3], ['shade', rayShade(), 3], ['fish', fish(0), 3], ['fish', fish(1), 3], ['hatchling', hatchling(0), 3]];
