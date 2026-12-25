// Hush: the animals, drawn. Big ones are 4 pixels a dot, small ones 3. Every pose is one picture, painted once and kept.
// They all look west; the caller flips them. A picture's foot is 2 dots above its bottom edge.

import * as K from './dots.js';

const { tone, hash, fbm, sow, int, pick, dot, rect, line, poly, quad, bar, picture } = K;
export const INK = '#1a0c28';
const kept = (name, w, h, f, rag = 0) => picture(`hush beast ${name}`, w, h, () => { K.rough(rag); f(w >> 1, h - 3); K.rough(0); });
const eye = (x, y) => rect(x, y, 1, 1, INK); // small, dark and plain, on everything that has one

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

// ---- the longneck
const hide = (x, y, c) => { const m = fbm(x, y * 1.2, 7, 61); return m > 0.6 ? tone(c, -0.34) : m > 0.56 ? tone(c, -0.16) : m < 0.36 ? tone(c, 0.18) : c; };
const COATS = ['#e08a4a', '#d8784c', '#e49a50', '#cc7050'];
/** pose: graze (head down), up (listening), a, b (walking), pull (the lip round a fruit), chew. */
export const longneck = (k, pose) => kept(`neck ${k} ${pose}`, 98, 88, (x, b) => {
  const col = COATS[k], P = (p, c, t, o) => poly(p.map(([a, q]) => [x - a, b + q]), c, t, o), X = d => x - d, step = pose === 'a' ? [3, -3, 3, -3, 3, -3] : pose === 'b' ? [-3, 3, -3, 3, -3, 3] : [0, 0, 0, 0, 0, 0];
  [-11, 0, 11].forEach((a, i) => { const s = step[i]; P([[a - 2, -18], [a + 2, -18], [a + 1 + s / 2, -9], [a + 2 + s, -3], [a - 2 + s, -3], [a - 1 + s / 2, -9]], tone(col, -0.46)); });
  bar([[X(-15), b - 25, 2.6], [X(-22), b - 27, 1.7], [X(-26), b - 20, 1.2]], col, hide); P([[-28, -21], [-24, -21], [-23, -14], [-26, -11], [-29, -15]], '#e8c060');
  P([[-17, -22], [-13, -29], [-4, -32], [9, -32], [16, -28], [17, -19], [11, -14], [-12, -14], [-17, -17]], col, hide); P([[-11, -17], [12, -17], [9, -13], [-9, -13]], '#f8d0a4', null, { bare: true });
  [-16, -4, 9].forEach((a, i) => { const s = step[i + 3]; P([[a - 1, -18], [a + 4, -18], [a + 3 + s / 2, -9], [a + 4 + s, 0], [a + s, 0], [a + s / 2, -9]], col); P([[a + s, -6], [a + 3 + s, -6], [a + 4 + s, 0], [a + s, 0]], '#6a3a58', null, { bare: true }); });
  P([[-15, -27], [-9, -34], [3, -36], [13, -31], [14, -25], [11, -21], [9, -25], [6, -19], [3, -25], [-1, -18], [-4, -25], [-8, -19], [-10, -25], [-14, -21]], '#2f9a90', (p, q, c) => (fbm(p, q, 4, 62) > 0.6 ? tone(c, 0.28) : (p * 3 + q) % 7 === 0 ? tone(c, -0.24) : hash(p, q, 72) > 0.88 ? tone(c, 0.3) : c), { rag: 0.4 }); for (const [a, q] of [[-6, -34], [2, -35], [8, -31]]) rect(X(a), b + q, 2, 2, '#ffb0dc');
  // the neck, bent for what it is doing; [hx, hy] is the back of the head
  const down = pose === 'graze', high = pose === 'up', N = down ? [[13, -27, 5], [23, -30, 3.6], [29, -20, 2.9]] : high ? [[13, -27, 5], [16, -42, 3.4], [15, -60, 2.8]] : pose === 'pull' ? [[13, -27, 5], [21, -42, 3.4], [23, -58, 2.8]] : [[13, -27, 5], [20, -40, 3.4], [20, -54, 2.8]];
  bar(N.map(([a, q, w]) => [X(a), b + q, w]), col, hide);
  for (let i = 0; i < 5; i++) { const u = (i + 0.5) / 5 * 2, s = Math.min(1, Math.floor(u)), t = u - s, a = N[s][0] + (N[s + 1][0] - N[s][0]) * t, q = N[s][1] + (N[s + 1][1] - N[s][1]) * t; if (down) P([[a - 1, q - 2], [a + 2, q - 6], [a + 4, q - 2]], '#2f9a90'); else P([[a - 1, q + 2], [a - 5, q - 1], [a - 1, q - 3]], '#2f9a90'); }
  const [hx, hy] = down ? [27, -15] : high ? [12, -62] : pose === 'pull' ? [20, -61] : [16, -56]; const H = p => p.map(([a, q]) => [a + hx, q + hy]);
  P(H(down ? [[0, 0], [3, -6], [9, -5], [15, 1], [15, 6], [9, 7], [1, 4]] : [[0, -1], [2, -7], [8, -8], [15, -4], [17, 2], [12, 4], [2, 3]]), tone(col, 0.1));
  const lip = down ? [[13, 4, 2.2], [15, 8, 1.8], [12, 12, 1.4]] : pose === 'pull' ? [[14, -1, 2.4], [20, -4, 1.9], [23, -9, 1.6], [20, -12, 1.2]] : high ? [[14, 0, 2.2], [17, 3, 1.6]] : [[15, -1, 2.4], [20, 2, 1.9], [22, 7, 1.6], [19, 9, 1.2]];
  bar(lip.map(([a, q, w]) => [X(a + hx), b + q + hy, w]), '#f8d0a4', (p, q, c) => (q % 3 === 0 ? tone(c, -0.2) : c)); if (pose === 'pull') { quad(X(hx + 24), b + hy - 17, 5, 6, '#e8a03c'); }
  rect(X(hx + 7), b + hy - 4, 2, 2, INK);
  for (const [a, h, e] of [[2, 14, high ? -3 : 0], [6, 16, high ? 3 : 0]]) { line(X(hx + a), b + hy - 7, X(hx + a - 1 + e), b + hy - h, '#6a3a58'); quad(X(hx + a - 1 + e) - 1, b + hy - h - 3, 3, 4, '#58dcc4'); dot(X(hx + a - 1 + e), b + hy - h - 2, '#eafff4'); }
});

// ---- the river-backs: drawn with their water line at the picture's foot
const SHELL = ['#c86a4a', '#b85a78', '#c8844a', '#a8609c'];
/** state: up, low (about to dive), eat, sink (hardly there). */
export const pan = (k, state) => kept(`pan ${k} ${state}`, 46, 34, (x, b) => {
  const c = SHELL[k], y = b - 11, sink = state === 'sink' ? 7 : state === 'low' ? 3 : 0, cut = b - 3;
  for (let j = 0; j < 3; j++) for (let i = -16 + j * 2; i < 17 - j * 2; i++) dot(x + i, b - 2 + j, j === 1 && (i + k) % 4 < 2 ? '#8ceee0' : '#125a78');
  const top = (p, q, t) => { if (q > cut) return '#1c80a0'; const u = Math.abs(p - x), v = (u + (q - y) + 60) % 7 | 0; return u < 1.5 ? tone(t, q < y - 5 ? 0.42 : 0.26) : v === 0 ? tone(t, -0.4) : v === 1 ? tone(t, 0.22) : u > 10 ? tone(t, -0.12) : hash(p >> 1, q >> 1, 73) > 0.9 ? tone(t, 0.14) : t; };
  poly([[x - 17, b - 1], [x - 17, b - 6 + sink], [x - 14, b - 6 + sink], [x - 13, b - 11 + sink], [x - 9, b - 11 + sink], [x - 8, b - 15 + sink], [x - 2, b - 15 + sink], [x - 1, b - 17 + sink], [x + 6, b - 17 + sink], [x + 7, b - 14 + sink], [x + 11, b - 14 + sink], [x + 12, b - 9 + sink], [x + 15, b - 9 + sink], [x + 16, b - 1]], c, top);
  if (!sink || state === 'low') { for (const [q, h, w] of [[-9, 13, 6], [4, 16, 5]]) { rect(x + q, b - h + sink, w, 2, '#2c9088'); rect(x + q + 1, b - h - 1 + sink, w - 3, 1, '#58c0a0'); } if (k % 2) { line(x - 6, b - 14 + sink, x - 6, b - 18 + sink, '#2c9088'); rect(x - 7, b - 20 + sink, 3, 2, '#ffb0dc'); } }
  if (state !== 'sink') { // the head, which has noticed or has not
    const hx = x - 17, hy = b - 5 + (state === 'low' ? 1 : 0); poly([[hx - 5, hy + 3], [hx - 5, hy - 3], [hx - 1, hy - 6], [hx + 3, hy - 4], [hx + 3, hy + 3]], '#3f9a8a'); rect(hx - 3, hy - 2, 2, 1, INK); if (state === 'eat') { rect(hx - 6, hy + 1, 3, 3, '#e8a03c'); }
  }
  for (let q = -19; q < 19; q++) if (hash(q, k, 74) > 0.35) dot(x + q, b - (Math.abs(q) > 14 ? 1 : 0), '#8ceee0');
});

// ---- the burl: horned, near-sighted, very cross about noise
const plates = (o) => (p, q, c) => { const m = ((p - o) % 8 + 8) % 8; return m === 0 ? tone(c, -0.4) : m === 1 ? tone(c, 0.26) : hash(p >> 1, q >> 1, 75) > 0.92 ? tone(c, -0.14) : c; };
export const burl = pose => kept(`burl ${pose}`, 80, 46, (x, b) => {
  if (pose === 'back') { for (const a of [-12, 7]) quad(x + a, b - 8, 6, 8, '#3c4470'); poly([[x - 15, b - 6], [x - 16, b - 20], [x - 9, b - 28], [x + 9, b - 28], [x + 16, b - 20], [x + 15, b - 6], [x + 8, b - 3], [x - 8, b - 3]], '#5a68a8', (p, q, c) => (q % 7 === 0 ? tone(c, -0.4) : q % 7 === 1 ? tone(c, 0.24) : c)); for (let i = 0; i < 3; i++) poly([[x - 3, b - 10 - i * 8], [x, b - 19 - i * 8], [x + 3, b - 10 - i * 8]], '#e8dcc6'); bar([[x - 10, b - 27, 2.4], [x - 16, b - 32, 1.8], [x - 15, b - 38, 0.8]], '#e8dcc6'); bar([[x + 10, b - 27, 2.4], [x + 16, b - 32, 1.8], [x + 15, b - 38, 0.8]], '#e8dcc6'); line(x, b - 5, x + 2, b - 1, '#2c3258', 2); return; }
  const run = pose === 'run a' || pose === 'run b', s = pose === 'a' || pose === 'run a' ? 3 : pose === 'b' || pose === 'run b' ? -3 : 0, low = run || pose === 'paw' ? 4 : 0, sleep = pose === 'sleep', d = sleep ? 5 : 0;
  if (!sleep) { for (const a of [-7, 12]) quad(x + a - s, b - 6, 5, 5, '#2c3258'); for (const [a, k] of [[-12, 1], [7, -1]]) quad(x + a + s * k, b - 8, 6, pose === 'paw' && k > 0 ? 5 : 8, '#3c4470'); }
  poly([[x - 17, b - 9 + d], [x - 15, b - 20 + d], [x - 6, b - 26 + d], [x + 8, b - 25 + d], [x + 17, b - 18 + d], [x + 18, b - 7 + d], [x + 10, b - 4 + d], [x - 12, b - 4 + d]], '#5a68a8', plates(x));
  for (const [q, h, w] of [[-3, 24, 7], [8, 20, 6]]) { rect(x + q, b - h + d, w, 2, '#2c8488'); rect(x + q + 1, b - h - 1 + d, 3, 1, '#58c0a0'); }
  for (let i = 0; i < 4; i++) poly([[x - 11 + i * 8, b - 23 + d - (i === 1 || i === 2 ? 2 : 0)], [x - 8 + i * 8, b - 31 + d - (i % 3 ? 2 : 0)], [x - 4 + i * 8, b - 23 + d]], '#e8dcc6');
  bar([[x + 17, b - 14 + d, 1.8], [x + 23, b - 17 + d + (s > 0 ? 3 : 0), 1.3], [x + 25, b - 12 + d, 1]], '#5a68a8');
  const h = low + (sleep ? 4 : 0), hx = x - (run ? 2 : 0); poly([[hx - 28, b - 6 + h * 0.5], [hx - 26, b - 16 + h], [hx - 18, b - 20 + h], [hx - 11, b - 17 + h], [hx - 11, b - 5 + h * 0.4], [hx - 20, b - 2 + h * 0.3]], '#6e7cbc');
  bar([[hx - 24, b - 14 + h, 3], [hx - 32, b - 18 + h, 2], [hx - 35, b - 26 + h + (low ? 5 : 0), 0.8]], '#e8dcc6', (p, q, c) => ((p + q) % 4 === 0 ? tone(c, -0.24) : c));
  if (sleep) { rect(hx - 27, b - 4 + h * 0.4, 4, 1, INK); return; }
  rect(hx - 21, b - 12 + h, 2, 2, INK); if (pose === 'daze') { for (const [q, r] of [[-30, -28], [-22, -32], [-10, -27], [-16, -30]]) { rect(hx + q, b + r, 2, 2, '#b8a8d0'); dot(hx + q + 2, b + r + 1, '#8a78a8'); } return; } // chips and dust
  rect(hx - 23, b - 14 + h, 5, 1, '#3c4470'); rect(hx - 26, b - 6 + h * 0.5, 7, 1, INK); rect(hx - 27, b - 9 + h * 0.5, 2, 1, INK);
  if (pose === 'paw') for (const [q, r] of [[-33, -6], [-36, -9], [-35, -4]]) rect(hx + q, b + r, 3, 2, '#e8dcf0');
}, 0.16);

// ---- the bird that steals fruit
export const snatcher = (f, has) => kept(`snatcher ${f} ${has}`, 40, 30, (x, b) => {
  const c = '#3c6cc0', up = f === 0; poly(up ? [[x, b - 14], [x + 4, b - 25], [x + 13, b - 27], [x + 17, b - 22], [x + 9, b - 11]] : [[x, b - 14], [x + 7, b - 9], [x + 13, b - 1], [x + 6, b], [x - 1, b - 8]], tone(c, -0.2), (p, q, k) => ((p + q) % 4 === 0 ? tone(k, -0.24) : k));
  poly([[x + 8, b - 13], [x + 17, b - 15], [x + 18, b - 11], [x + 9, b - 9]], '#f0c040'); poly([[x - 7, b - 13], [x, b - 17], [x + 9, b - 14], [x + 9, b - 9], [x, b - 7], [x - 6, b - 9]], c); poly([[x - 13, b - 17], [x - 8, b - 20], [x - 4, b - 17], [x - 5, b - 11], [x - 11, b - 11]], tone(c, 0.12)); poly([[x - 13, b - 16], [x - 19, b - 13], [x - 18, b - 11], [x - 12, b - 12]], '#f0c040'); eye(x - 10, b - 17);
  poly(up ? [[x - 4, b - 13], [x - 2, b - 24], [x + 6, b - 28], [x + 9, b - 24], [x + 5, b - 11]] : [[x - 4, b - 13], [x + 3, b - 10], [x + 7, b - 1], [x, b + 1], [x - 5, b - 7]], c, (p, q, k) => ((p - q + 90) % 4 === 0 ? tone(k, -0.24) : k)); for (const q of [-1, 3]) line(x + q, b - 7, x + q - 1, b - 4, '#f0c040'); if (has) { quad(x - 2, b - 5, 5, 5, '#e8a03c'); }
});

// ---- the small ones, everywhere
export const moth = f => kept(`moth ${f}`, 19, 15, (x, b) => { const u = f ? 3 : 0; for (const s of [-1, 1]) { poly([[x + s * 6, b - 10 + u], [x + s * 2, b - 9 + u * 0.5], [x, b - 6], [x + s * 2, b - 4], [x + s * 5, b - 5 + u * 0.5]], '#ffe08a'); poly([[x + s * 3, b - 4], [x, b - 5], [x + s, b - 1], [x + s * 4, b - 2 - u * 0.4]], '#f0a860'); rect(x + s * 4, b - 8 + u, 1, 1, '#c0509a'); dot(x + s, b - 11, INK); } rect(x, b - 9, 1, 7, INK); });
export const hopper = f => kept(`hopper ${f}`, 20, 19, (x, b) => { const u = f ? 2 : 0; poly([[x - 3, b - 6 - u], [x + 2, b - 8 - u], [x + 6, b - 5 - u], [x + 5, b - 1 - u], [x - 2, b - 1 - u]], '#e8c848', (p, q, c) => ((p - x + 20) % 4 === 0 ? tone(c, -0.24) : c)); quad(x - 4, b - 3, 3, f ? 4 : 3, '#a8801c'); quad(x + 3, b - 3, f ? 6 : 4, f ? 2 : 3, '#a8801c'); poly([[x - 6, b - 8 - u], [x - 3, b - 10 - u], [x + 1, b - 8 - u], [x, b - 4 - u], [x - 5, b - 4 - u]], '#f4dc78'); eye(x - 5, b - 7 - u); line(x - 4, b - 10 - u, x - 6, b - 13 - u, '#6a4a14'); line(x - 1, b - 10 - u, x + 1, b - 13 - u, '#6a4a14'); dot(x - 6, b - 14 - u, '#ff9060'); dot(x + 1, b - 14 - u, '#ff9060'); });
/** A woolly thing with a horn like a question mark. k: its wool. pose: graze, up, a, b. */
export const tuftling = (k, pose) => kept(`tuft ${k} ${pose}`, 34, 30, (x, b) => {
  const c = ['#e8d8f0', '#c8a8d8', '#f0c8c8', '#a8d0d0'][k], s = pose === 'a' ? 2 : pose === 'b' ? -2 : 0; for (const [q, m] of [[-6, 1], [-2, -1], [3, 1], [7, -1]]) quad(x + q + s * m, b - 5, 2, 5, '#4a3460');
  poly([[x - 9, b - 5], [x - 11, b - 11], [x - 7, b - 17], [x, b - 19], [x + 8, b - 17], [x + 11, b - 11], [x + 9, b - 4], [x + 2, b - 3], [x - 4, b - 3]], c, (p, q, t) => { const m = ((p + (q >> 2) * 2) % 5 + 5) % 5, n = q & 3; return n === 3 && m < 2 ? tone(t, -0.3) : n === 1 && m === 3 ? tone(t, 0.4) : hash(p >> 1, q >> 1, 76) > 0.88 ? tone(t, -0.14) : t; }, { rag: 0.5 });
  const [hx, hy] = pose === 'graze' ? [x - 12, b - 4] : pose === 'up' ? [x - 11, b - 17] : [x - 12, b - 13]; poly([[hx - 3, hy + 3], [hx - 4, hy - 2], [hx, hy - 5], [hx + 4, hy - 3], [hx + 3, hy + 3]], '#6a4a88'); eye(hx - 2, hy - 2); if (pose !== 'graze') { bar([[hx + 1, hy - 4, 1], [hx, hy - 8, 0.9], [hx + 4, hy - 9, 0.8]], '#ffd890'); } else bar([[hx + 2, hy - 4, 1], [hx - 1, hy - 7, 0.9], [hx + 2, hy - 9, 0.8]], '#ffd890'); poly([[hx + 2, hy - 2], [hx + 6, hy - 1], [hx + 4, hy + 1]], '#e88aa8');
});
/** One of a long line of beetles, each carrying a bit of leaf. curled: playing at being a pebble. */
export const beetle = (f, load, curled) => kept(`beetle ${f} ${load} ${curled}`, 22, 20, (x, b) => { if (curled) { poly([[x - 5, b], [x - 6, b - 4], [x - 2, b - 7], [x + 3, b - 7], [x + 6, b - 3], [x + 5, b]], '#8478a4'); rect(x - 2, b - 5, 3, 1, '#b0a4c8'); return; } for (const q of [-4, 0, 4]) line(x + q, b - 2, x + q + (f ? 1 : -1) * (q ? 1 : -1), b, INK); poly([[x - 5, b - 2], [x - 4, b - 6], [x, b - 8], [x + 5, b - 6], [x + 6, b - 2]], '#c84c5c', (p, q, c) => (p === x ? tone(c, -0.44) : c)); quad(x - 8, b - 5, 4, 4, '#4a2040'); line(x - 8, b - 6, x - 9, b - 8, INK); if (load) { const c = ['', '#38b09c', '#ffb0dc', '#ffd070'][load]; poly([[x - 3, b - 9], [x - 1, b - 14], [x + 5, b - 13], [x + 6, b - 9]], c); } });
/** A snail with a lamp on its back. inside: gone in, light out. */
export const snail = inside => kept(`snail ${inside}`, 26, 22, (x, b) => { if (!inside) { poly([[x - 11, b], [x - 10, b - 4], [x - 4, b - 4], [x + 8, b - 3], [x + 10, b]], '#a8849c'); for (const q of [-10, -7]) { line(x + q, b - 4, x + q - 1, b - 9, '#d8a0c0'); dot(x + q - 1, b - 10, INK); } } poly([[x - 4, b - 2], [x - 6, b - 9], [x - 2, b - 15], [x + 5, b - 15], [x + 9, b - 9], [x + 8, b - 2]], inside ? '#4a6c94' : '#58dcc4', (p, q, c) => { const u = Math.max(Math.abs(p - x - 1), Math.abs(q - b + 8)); return u === 5 || u === 2 ? tone(c, -0.34) : !inside && u < 2 ? '#f0fff8' : c; }); });
/** Stands in the reeds and looks like reeds. open: it was not reeds. */
export const stilt = open => kept(`stilt ${open}`, 42, 48, (x, b) => { const c = '#4ab49c'; line(x - 2, b, x - 1, b - 17, '#7ee0b8'); line(x + 3, b, x + 2, b - 17, '#4ab49c'); if (open) { for (const s of [-1, 1]) poly([[x + s * 2, b - 21], [x + s * 10, b - 34], [x + s * 18, b - 33], [x + s * 17, b - 25], [x + s * 8, b - 15]], s < 0 ? '#58c4ac' : '#3c9c88', (p, q, k) => ((p + q) % 5 === 0 ? tone(k, -0.3) : k)); } poly([[x - 5, b - 17], [x - 4, b - 25], [x + 2, b - 28], [x + 6, b - 23], [x + 8, b - 15], [x + 2, b - 14]], c, (p, q, k) => (p % 3 === 0 ? tone(k, -0.26) : hash(p, q, 77) > 0.85 ? tone(k, 0.4) : k)); bar(open ? [[x - 2, b - 25, 1.8], [x - 7, b - 31, 1.4], [x - 6, b - 37, 1.4]] : [[x - 2, b - 26, 1.8], [x - 3, b - 34, 1.3], [x - 2, b - 40, 1.3]], c); const [hx, hy] = open ? [x - 7, b - 38] : [x - 2, b - 41]; if (open) poly([[hx - 9, hy + 1], [hx - 1, hy - 2], [hx - 1, hy + 2]], '#e8a03c'); else quad(hx - 1, hy - 5, 3, 6, '#8a3c78'); eye(hx, hy); });
/** Stands up out of its hole to see who said that. */
export const listener = (pose, k = 0) => kept(`listener ${pose} ${k}`, 20, 27, (x, b) => { const c = ['#c89468', '#b87c70', '#d8ac70'][k]; for (let i = -7; i < 8; i++) for (let j = 0; j < 3; j++) if (Math.abs(i) < 8 - Math.abs(j - 1) * 2) dot(x + i, b - 1 + j, '#3a2458'); if (pose === 'gone') return; const h = pose === 'half' ? 8 : 16; poly([[x - 4, b], [x - 4, b - h + 3], [x - 2, b - h], [x + 3, b - h], [x + 4, b - h + 3], [x + 4, b]], c, (p, q, k2) => (p > x - 3 && p < x + 2 && q > b - h + 6 ? tone(k2, 0.4) : k2)); for (const s of [-1, 1]) poly([[x + s * 2, b - h], [x + s * 4, b - h - 6], [x + s * 7, b - h - 5], [x + s * 5, b - h + 1]], tone(c, -0.16)); eye(x - 3, b - h + 2); eye(x + 1, b - h + 2); if (h > 10) { rect(x - 5, b - 7, 2, 3, tone(c, -0.3)); rect(x + 4, b - 7, 2, 3, tone(c, -0.3)); } for (let i = -6; i < 7; i++) dot(x + i, b + 1, i % 3 ? '#8a68b4' : '#6a4c98'); });
/** A rock, until you stand beside it. */
export const cobble = f => kept(`cobble ${f}`, 36, 26, (x, b) => { const up = f === 'sit' ? 0 : 4, w = f === 'b' ? 2 : -1; if (up) for (const q of [-9, -3, 3, 8]) quad(x + q + (q % 2 ? w : -w), b - 5, 3, 5, '#5a4a78'); poly([[x - 14, b - up], [x - 14, b - 7 - up], [x - 10, b - 7 - up], [x - 9, b - 13 - up], [x - 2, b - 14 - up], [x - 1, b - 17 - up], [x + 6, b - 17 - up], [x + 8, b - 11 - up], [x + 13, b - 9 - up], [x + 14, b - up]], '#8478a4', (p, q, c) => { const j = b - up - q, m = j % 5; return m === 0 ? tone(c, -0.3) : m === 4 ? tone(c, 0.16) : hash((p + (Math.floor(j / 5)) * 5) >> 3, Math.floor(j / 5), 78) < 0.3 ? tone(c, -0.12) : c; }); rect(x + 2, b - 12 - up, 6, 2, '#2c8488'); rect(x - 8, b - 6 - up, 4, 2, '#2c8488'); });
/** A sheet of a thing that sails over everything. */
export const ray = f => kept(`ray ${f}`, 62, 40, (x, b) => { const y = b - 18, u = f ? 3 : -3, c = '#4c8cc8'; bar([[x + 10, y, 2], [x + 20, y + 2, 1.3], [x + 28, y - u, 0.9]], c); poly([[x - 16, y], [x - 8, y - 6], [x + 2, y - 17 + u], [x + 8, y - 15 + u], [x + 9, y - 4], [x + 13, y], [x + 9, y + 5], [x + 7, y + 15 - u], [x + 1, y + 17 - u], [x - 8, y + 6]], c, (p, q, k) => { const d = Math.abs(q - y); return d < 2 && p < x + 8 ? tone(k, 0.3) : (p + d) % 6 === 0 ? tone(k, -0.24) : hash(p >> 1, q >> 1, 79) > 0.9 ? '#8ceee0' : k; }); eye(x - 12, y - 3); eye(x - 12, y + 2); for (const [p, q] of [[0, -8], [3, -11], [0, 8], [3, 11]]) rect(x + p, y + q, 2, 2, '#ffb0dc'); });
export const rayShade = () => kept('ray shade', 44, 20, (x, b) => { for (let j = -8; j < 9; j++) for (let i = -18; i < 19; i++) if (Math.abs(i) / 18 + Math.abs(j) / 8 < 1) dot(x + i, b - 8 + j, '#1e1432'); });
export const fish = f => kept(`fish ${f}`, 24, 20, (x, b) => { const s = f === 0 ? -1 : 1, c = '#f08a5c'; bar([[x - 7, b - 8 - s * 3, 1.6], [x - 1, b - 8, 3.2], [x + 5, b - 8 + s * 3, 1.6]], c, (p, q, k) => ((p + q) % 4 === 0 ? tone(k, -0.24) : k)); poly([[x + 5, b - 8 + s * 3], [x + 10, b - 11 + s * 4], [x + 10, b - 4 + s * 4]], '#ffd070'); eye(x - 6, b - 9 - s * 2, 1); });
/** What was in the egg: mostly beak. */
export const hatchling = f => kept(`hatch ${f}`, 24, 24, (x, b) => { for (const q of [-2, 3]) { line(x + q, b - 5, x + q + (f ? (q > 0 ? 1 : -1) : 0), b, '#e8a03c'); } poly([[x - 5, b - 4], [x - 6, b - 10], [x, b - 14], [x + 6, b - 10], [x + 7, b - 5], [x + 2, b - 3]], '#a8dcd4', (p, q, c) => (hash(p >> 1, q >> 1, 80) > 0.74 ? '#5c8cb4' : c), { rag: 0.4 }); poly([[x - 5, b - 9], [x - 12, b - 6], [x - 4, b - 5]], '#f0b04c'); eye(x - 4, b - 12); for (const q of [-1, 1, 3]) line(x + q, b - 14, x + q + 1, b - 17, '#5c8cb4'); });

export const sheet = () => [['cub', cub('stand'), 3], ['cub a', cub('a', 'west'), 3], ['cub p', cub('p', 'split'), 3], ['cub b', cub('b', 'east'), 3], ['cub q', cub('q'), 3], ['flat', cub('flat', 'down'), 3], ['sit', cub('sit'), 3], ['swim', cub('swim'), 3], ['shut', cub('sit', 'down', 'shut'), 3], ['bite', cub('stand', 'west', 'bite'), 3], ['peek', peek(0), 3], ['peek', peek(1), 3],
  ...['graze', 'up', 'a', 'pull'].map((p, i) => [`neck ${p}`, longneck(i, p), 3]), ...[0, 1, 2, 3].map(k => [`pan ${k}`, pan(k, ['up', 'low', 'eat', 'sink'][k])]), ...['a', 'paw', 'run a', 'daze', 'sleep', 'back'].map(p => [`burl ${p}`, burl(p)]),
  ['snatcher', snatcher(0, 0), 3], ['with fruit', snatcher(1, 1), 3], ['moth', moth(0), 3], ['moth', moth(1), 3], ['hopper', hopper(0), 3], ['hopper', hopper(1), 3], ...[0, 1, 2, 3].map(k => ['tuftling', tuftling(k, ['graze', 'up', 'a', 'b'][k]), 3]), ['beetle', beetle(0, 1, 0), 3], ['beetle', beetle(1, 2, 0), 3], ['curled', beetle(0, 0, 1), 3], ['snail', snail(0), 3], ['inside', snail(1), 3], ['stilt', stilt(0), 3], ['open', stilt(1), 3], ['listener', listener('up'), 3], ['half', listener('half', 1), 3], ['gone', listener('gone'), 3], ['cobble', cobble('sit'), 3], ['cobble', cobble('a'), 3], ['ray', ray(0), 3], ['ray', ray(1), 3], ['shade', rayShade(), 3], ['fish', fish(0), 3], ['fish', fish(1), 3], ['hatchling', hatchling(0), 3]];
