// What lives on Tempus. None of it has a head, or eyes: things here smell the wind through pits in their sides. Six pixels
// to a dot. They all look east; the caller flips them. Pictures 0 to 3 are the way they move, 4 and 5 what they do when they stop.
// The user picked them out of seventeen ideas, and wanted them in the colours of the land.

import { tone, mix, hash, noise, part, poly, lump, bar, line, raw, get, rect, scaled, rough, picture } from './dots.js';

const TAU = Math.PI * 2, mod = (a, n) => ((a % n) + n) % n;
/** How many dots a picture reaches below the ground it stands on. */
export const LOW = 3;
const made = (name, w, h, s, paint, rag = 0.08) => { const W = Math.ceil(w * s), H = Math.ceil((h - LOW - 1) * s) + LOW + 1; return picture(`timebeast ${name} ${s}`, W, H, () => { const was = rough(rag); scaled(s, () => paint((W >> 1) / s, (H - LOW - 1) / s)); rough(was); }); };
const skin = edge => ({ edge, light: 0.12, shade: 0.16 });
/** The two that roll: how far round picture f is, 0 to 1, from one foot to the next. */
const turned = f => (f > 9 ? (f - 10) / 12 : f / 4);
/** Where a foot is in its step: [forward, up]. */
const step = (f, off, far = 3, up = 3) => { const a = (f / 4 + off) * TAU; return f > 3 ? [0, 0] : [Math.cos(a) * far, Math.max(0, Math.sin(a)) * up]; };

// ---- the spring, on stone and sand: a dark husk on one leg, with quills that it folds when it leaps. It opens down its front
const SPRING = { husk: '#7d6547', dark: '#54402b', quill: '#e8d8ac', tip: '#a85c34', leg: '#a08660', in: '#28180f', edge: '#251a11' };
function spring(f, s) {
  return made(`spring ${f}`, 48, 52, s, (x, b) => {
    const P = SPRING, E = skin(P.edge), up = [8, 13, 9, 3, 2, 2][f], B = b - up, fold = [0.5, 1, 0.3, 0, -0.1, -0.35][f];
    // the leg: folded in three, and thrown straight when it jumps
    const [kx, ky, hx, hy, tx, ty] = f === 1 ? [1, 5, -2, 9, 0, 12] : f === 0 ? [6, 2, -4, 5, 1, 7] : f === 2 ? [5, 3, -4, 6, 0, 8] : [8, 0, -6, 1, 3, up];
    bar([[x, B - 5, 2.3], [x + kx, B + ky - 1, 1.6]], P.leg, null, E); bar([[x + kx, B + ky - 1, 1.4], [x + hx, B + hy - 1, 1]], tone(P.leg, -0.14), null, E); for (const d of [5, 0, -4]) bar([[x + hx, B + hy - 1, 0.9], [x + tx + d * 0.5, Math.min(b, B + ty), 0.8], [x + tx + d, Math.min(b, B + ty) + (d ? 0 : 1), 0.5]], d ? P.leg : tone(P.leg, 0.1), null, E);
    // the quills, long and thin, no two the same: they lie back along it in the air, and spread when it lands
    for (const [a, l, k] of [[-1.75, 13, -3], [-1.2, 19, -4], [-0.72, 15, -2], [-0.28, 21, -3], [0.5, 10, 2]]) {
      const t = a * (1 - fold * 0.34) - fold * 0.5, ex = x - 1 + Math.sin(t) * l, ey = B - 17 - Math.cos(t) * l, mx = x - 1 + Math.sin(t + k * 0.05) * l * 0.55, my = B - 17 - Math.cos(t + k * 0.05) * l * 0.55;
      bar([[x - 1 + Math.sin(t) * 3, B - 16, 1.1], [mx, my, 0.8], [ex, ey, 0.4]], P.quill, (p, q, c) => { const d = Math.hypot(p - ex, q - ey); return d < 4 ? P.tip : mod(Math.floor(d), 5) === 0 ? tone(c, -0.26) : c; }, { edge: P.edge, light: 0, shade: 0.12 });
    }
    poly([[x - 2, B - 2], [x - 6, B - 6], [x - 8, B - 12], [x - 6, B - 18], [x - 2, B - 21], [x + 3, B - 20], [x + 7, B - 16], [x + 8, B - 10], [x + 5, B - 5], [x + 2, B - 2]], P.husk, (p, q, c) => { const v = Math.floor(q - B + 22 + Math.abs(p - x - 2) * 0.5 + (noise(p, q, 5, 36) - 0.5) * 2); return mod(v, 5) === 0 ? P.dark : mod(v, 5) === 1 ? tone(c, 0.2) : p < x - 4 && q < B - 12 ? tone(c, 0.12) : c; }, E);
    // the mouth, from top to bottom
    const w = f === 5 ? 2 : f === 4 ? 1 : 0; for (let v = -18; v < -5; v++) { const k = Math.max(0, w - (Math.abs(v + 11) > 4 ? 1 : 0)); rect(x + 3 - k, B + v, 1 + k * 2, 1, P.in); if (mod(v, 2)) { raw(x + 2 - k, B + v, P.quill); raw(x + 4 + k, B + v, P.quill); } else if (k > 1) raw(x + 3, B + v, P.tip); }
    for (const [u, v] of [[-5, -14], [-4, -10], [-2, -17]]) raw(x + u, B + v, P.edge);
  });
}

// ---- the slab, on the dunes: carries plates of stone, in the same bands as the rocks. When it sits down it is one
const BANDS = ['#a06c5a', '#94604f', '#e0cda6', '#d6c096', '#bd7a52', '#b0704c', '#945f4c', '#d8c49c', '#b5744f', '#a4664a', '#94593f', '#7d4a3a'];
const RISE = Array.from({ length: 37 }, (_, i) => { const u = (i - 18) / 18.5, h = 5 + 11.5 * Math.sqrt(1 - u * u) - (i > 24 ? 1.4 : 0) + (hash(i >> 2, 7, 45) - 0.5) * 2.4; return Math.max(4, Math.round(h)); });
function slab(f, s) {
  return made(`slab ${f}`, 60, 30, s, (x, b) => {
    const E = skin('#2e1a1c'), sit = f > 3, B = b + (sit ? 2 : -1) - (f === 1 || f === 3 ? 1 : 0), c0 = '#cda37e', top = u => RISE[Math.max(0, Math.min(36, Math.round(u) + 18))];
    if (!sit) for (let i = 0; i < 9; i++) { const w = mod(i + f, 4), u = -14 + i * 3.6 + (w === 1 ? 1 : w === 3 ? -1 : 0); bar([[x + u, B - 4, 1.1], [x + u + (w - 1.5) * 0.7, b - (w === 1 ? 2 : 0), 0.7]], i % 2 ? '#8a6252' : '#64423e', null, { edge: '#2e1a1c', light: 0, shade: 0 }); }
    for (const [k, o] of [[-1, 0], [1, 2]]) { const d = f === 5 ? 1 : 0, w = sit ? 0 : [0, 1, 0, -1][mod(f + o, 4)]; bar(sit ? [[x + 16, B - 5, 1.3], [x + 20 + d, B - 4 + k, 0.9], [x + 22 + d * 2, B - 2, 0.6]] : [[x + 16, B - 6, 1.4], [x + 21, B - 9 + w + k, 1], [x + 25, B - 6 + w * 2 + k, 0.7], [x + 27, B - 1 + w, 0.6]], k < 0 ? tone(c0, -0.24) : c0, (p, q, c) => (mod(Math.floor(p), 3) === 0 ? tone(c, -0.2) : c), E); }
    const pts = [[x - 19, B - 2]]; for (let u = -18; u <= 18; u++) pts.push([x + u - 0.5, B - top(u)], [x + u + 0.5, B - top(u)]); pts.push([x + 19, B - 3], [x + 14, B - 2], [x + 4, B - 1], [x - 8, B - 1], [x - 15, B - 2]);
    poly(pts, BANDS[4], (p, q) => { const u = Math.round(p - x), dip = Math.round((noise(u + 90, 1, 9, 42) - 0.5) * 4), n = Math.max(0, Math.min(11, Math.floor(q - B + 17 + dip))), r = n >> 2, seam = mod(u + 40 + r * 3, 8), c = BANDS[n]; return seam === 0 && n > 1 ? tone(c, -0.36) : seam === 1 && n > 1 ? tone(c, 0.12) : q - B + top(u) < 1 ? tone(c, 0.3) : hash(Math.floor((u + 40 + r * 3) / 8), r, 44) < 0.35 ? tone(c, -0.12) : c; }, E);
    for (const [u, h, c] of [[-10, 3, '#7f8c62'], [-9, 5, '#a3ac7c'], [-7, 4, '#7f8c62'], [-6, 2, '#a3ac7c'], [6, 3, '#a3ac7c'], [7, 4, '#7f8c62'], [9, 2, '#a3ac7c']]) { const y = B - top(u); line(x + u, y, x + u + (f === 5 || f === 1 ? 1 : 0), y - h, c); }
    for (const u of [-13, -8, 8, 13]) { rect(x + u, B - 5, 2, 1, '#2e1a1c'); raw(x + u, B - 6, tone(BANDS[8], 0.3)); }
  });
}

// ---- the bell, by the water: it stands on three long legs, and fishes with what hangs out of it
const BELL = { bell: '#cdbd8c', rib: '#9a8a5a', cap: '#7f7a45', leg: '#75654a', thread: '#ece0bc', old: '#d3c59c', knot: '#b0a078', bead: '#b8743a', edge: '#2a2416' };
function bell(f, s) {
  return made(`bell ${f}`, 48, 52, s, (x, b) => {
    const P = BELL, E = skin(P.edge), low = f > 3 ? 9 : 0, B = b + low + (f === 1 || f === 3 ? 1 : 0), leg = (hx, kx, fx, off, c) => { const [u, v] = step(f, off, 3.4, 4), out = low ? 1.35 : 1; bar([[x + hx, B - 28, 1.3], [x + kx * out + u * 0.4, B - 15 - low * 0.75 - v * 0.6, 1], [x + fx * (low ? 1.12 : 1) + u, b - v, 0.7]], c, null, { edge: P.edge, light: 0.1, shade: 0 }); lump(x + kx * out + u * 0.4, B - 15 - low * 0.75 - v * 0.6, 1.6, 1.6, tone(c, 0.3), null, { edge: P.edge, k: 0 }); line(x + fx * (low ? 1.12 : 1) + u - 2, b - v + 1, x + fx * (low ? 1.12 : 1) + u + 2, b - v + 1, P.edge); };
    leg(1, 3, 1, 0.33, tone(P.leg, -0.2));
    for (let i = 0; i < 7; i++) { const u = -7 + i * 2.3, L = (low ? 25 : 13 + (i * 5) % 7) - (low ? (i * 3) % 4 : 0); let px = x + u; for (let v = 0; v < L; v++) { const y = B - 27 + v; if (y > b) break; px = x + u + Math.sin(v * 0.42 + i * 1.7 + f * TAU / 4) * (v / L) * 1.8; raw(px, y, v % 5 === 4 ? P.knot : i % 2 ? P.thread : P.old); } raw(px, Math.min(b, B - 27 + L), P.bead); if (i % 2 === 0) raw(px, Math.min(b, B - 26 + L), tone(P.bead, -0.2)); }
    leg(-7, -12, -12, 0, P.leg); leg(8, 13, 13, 0.66, P.leg);
    poly([[x - 11, B - 27], [x - 11, B - 31], [x - 8, B - 36], [x - 3, B - 39], [x + 3, B - 39], [x + 8, B - 36], [x + 12, B - 31], [x + 12, B - 27], [x + 8, B - 25], [x + 4, B - 27], [x, B - 25], [x - 4, B - 27], [x - 8, B - 25]], P.bell, (p, q, c) => { const v = q - B + 39, w = 3 + v * 0.72, k = Math.abs((p - x) / w); return v < 5 + (hash(p >> 1, 5, 51) < 0.5 ? 1 : 0) ? (hash(p >> 1, q >> 1, 52) < 0.25 ? tone(P.cap, 0.3) : P.cap) : q > B - 29 ? tone(c, 0.3) : Math.abs(k - 0.34) < 0.09 || Math.abs(k - 0.78) < 0.08 ? P.rib : c; }, E);
    for (const u of [-6, 0, 6]) rect(x + u, B - 31, 1, 2, P.edge);
  });
}

// ---- the purse, in the mud at the edge: five short arms and a mouth on top
const PURSE = { hide: '#77804f', wart: '#b9b06c', lip: '#b8743f', in: '#38241a', feel: '#ecd8b0', edge: '#20201a' };
function purse(f, s) {
  return made(`purse ${f}`, 34, 24, s, (x, b) => {
    const P = PURSE, E = skin(P.edge), open = f > 3, hop = f < 4 ? [0, 2, 1, 0][f] : 0, B = b - hop, tex = (p, q, c) => (hash(p >> 1, q >> 1, 61) < 0.16 ? P.wart : hash(p, q, 62) < 0.1 ? tone(c, -0.2) : c);
    for (const [i, [u, v]] of [[-9, -4], [9, -4], [-7, 0], [0, 1], [7, 0]].entries()) { const k = f < 4 && mod(i + f, 2) ? 1.5 : 0; bar([[x + u * 0.4, B - 4, 3], [x + u * (1 + k * 0.1), b + v - 1 - (k ? hop * 0.5 : 0), 2.2]], i < 2 ? tone(P.hide, -0.18) : P.hide, tex, E); }
    poly([[x - 8, B - 4], [x - 7, B - 8], [x - 4, B - 11], [x + 4, B - 11], [x + 7, B - 8], [x + 8, B - 4], [x + 4, B - 1], [x - 4, B - 1]], P.hide, tex, E);
    if (open) { lump(x, B - 11, 6.4, 2.6, P.lip, null, { ...E, k: 0.05 }); for (let u = -4; u <= 4; u++) for (let v = -1; v <= 0; v++) if (Math.abs(u) < 5 - (v ? 1 : 0)) raw(x + u, B - 11 + v, P.in); for (const [i, u] of [-5, -3, -1, 1, 3, 5].entries()) { const h = 4 + (i + f) % 3; line(x + u, B - 12, x + u * 1.35 + ((i + f) % 2 ? 0.6 : -0.4), B - 12 - h, P.feel); raw(x + u * 1.35 + ((i + f) % 2 ? 0.6 : -0.4), B - 12 - h, P.lip); } }
    else { line(x - 4, B - 11, x + 4, B - 11, P.lip); line(x - 3, B - 10, x + 3, B - 10, P.in); raw(x - 5, B - 10, P.lip); raw(x + 5, B - 10, P.lip); }
  });
}

// ---- the drift, over everything: a cluster of thin bags of warm air, tied together, that hangs its threads in the wind
const DRIFT = { bag: '#cdb894', rib: '#a88f6e', lit: '#efe3c4', seed: '#6f4454', cord: '#8a6a5c', thread: '#b79c86', tip: '#c4705a', edge: '#5a4238' };
function drift(f, s) {
  return made(`drift ${f}`, 46, 62, s, (x, b) => {
    const P = DRIFT, t = f % 4, sway = [0, 1, 0, -1][t], y = b - 44, bags = [[2, 0, 11, 9.4], [-12, 6, 5.6, 6], [11, 11, 4.4, 4.8], [-4, 15, 3.6, 4], [5, 19, 2.4, 2.8]].map(([u, v, rx, ry], i) => [x + u + (i ? Math.round(Math.sin(t * TAU / 4 + i * 1.7)) : 0), y + v + (i % 2 ? sway : 0), rx, ry]);
    const hang = (u, v, L, n) => { for (let q = 0; q < L; q++) raw(u - q * 0.2 + Math.sin(q * 0.3 + n * 1.9 - t * TAU / 4) * (q / L) * 2.6, v + q, q > L - 3 ? P.tip : mod(q, 4) === 3 ? tone(P.thread, -0.24) : P.thread); };
    for (const [n, [i, d, L]] of [[0, -7, 26], [0, -2, 20], [0, 4, 33], [0, 8, 17], [1, -2, 24], [1, 2, 15], [2, 0, 21], [2, 2, 12], [3, 0, 23], [4, 0, 16]].entries()) hang(bags[i][0] + d, bags[i][1] + bags[i][3] - 1, L, n);
    for (const [a, c] of [[0, 1], [0, 2], [0, 3], [3, 4], [2, 4]]) line(bags[a][0], bags[a][1] + 3, bags[c][0], bags[c][1] - bags[c][3] + 1, P.cord);
    for (const [i, [u, v, rx, ry]] of [...bags.entries()].reverse()) lump(u, v, rx, ry, P.bag, (p, q, c) => { // you can see into them
      const a = (p - u) / rx, w = (q - v) / ry, r = ((a - 0.08) / 0.4) ** 2 + ((w - 0.4) / 0.3) ** 2; return r < 1 ? (r > 0.5 ? mix(P.seed, c, 0.5) : P.seed) : a < -0.1 && a > -0.6 && w < -0.26 && w > -0.7 ? P.lit : a * a + w * w > 0.62 ? tone(c, 0.1) : i < 1 && mod(Math.floor(p - u + w * w * 2 + 40), 5) === 0 ? P.rib : tone(c, -0.06);
    }, { edge: P.edge, light: 0.1, shade: 0.12, n: 2.3, k: 0.05, ph: i * 2 });
    const [u, v, , ry] = bags[0]; poly([[u - 6, v - ry + 2], [u - 8, v - ry - 3], [u - 3, v - ry - 1], [u, v - ry - 6 - (sway > 0 ? 1 : 0)], [u + 3, v - ry - 1], [u + 7, v - ry - 2], [u + 6, v - ry + 2]], P.seed, (p, q, c) => (q < v - ry - 2 ? tone(c, 0.24) : c), { edge: P.edge, light: 0, shade: 0 });
  });
}

// ---- the tall one, in the air: tall thin bags of warm air, grown together, that hang their threads in the wind
const TALL = { bag: '#c8b384', rib: '#97825a', lit: '#efe2ba', gut: '#7a4f38', thread: '#b09a70', tip: '#b8763e', edge: '#40321f' };
function tall(f, s) {
  return made(`tall ${f}`, 48, 66, s, (x, b) => {
    const P = TALL, t = f % 4, y = b - 44, sw = i => Math.round(Math.sin(t * TAU / 4 + i * 1.7)), bags = [[1, 0, 8.4, 13], [-10, 5, 5, 8.6], [10.5, 7, 4.4, 7], [-17, 11, 2.8, 5], [16.5, 14, 2.4, 4]].map(([u, v, rx, ry], i) => [x + u, y + v + (i ? sw(i) : 0), rx, ry]);
    const hang = (u, v, L, n) => { for (let q = 0; q < L; q++) raw(u - q * 0.22 + Math.sin(q * 0.3 + n * 1.9 - t * TAU / 4) * (q / L) * 2.8, v + q, q > L - 3 ? P.tip : mod(q, 4) === 3 ? tone(P.thread, -0.3) : P.thread); };
    for (const [n, [i, d, L]] of [[0, -5, 20], [0, -1, 27], [0, 3, 17], [0, 6, 23], [1, -2, 22], [1, 2, 13], [2, -1, 19], [2, 2, 11], [3, 0, 15], [4, 0, 12]].entries()) hang(bags[i][0] + d, bags[i][1] + bags[i][3] - 1, L, n);
    // what it steers with: three stiff hairs
    for (const [d, l] of [[-3, 6], [1, 9], [5, 5]]) { const k = sw(d); line(x + d, y - 11, x + d + (d - 1) * 0.5 + k, y - 12 - l, P.edge); raw(x + d + (d - 1) * 0.5 + k, y - 12 - l, P.tip); }
    for (const [i, [u, v, rx, ry]] of [...bags.entries()].reverse()) {
      const pts = [[0, -1], [0.62, -0.8], [0.98, -0.2], [0.9, 0.36], [0.5, 0.86], [0, 1], [-0.52, 0.84], [-0.92, 0.32], [-0.98, -0.24], [-0.6, -0.82]].map(([p, q]) => [u + p * rx, v + q * ry]);
      poly(pts, P.bag, (p, q, c) => { const w = (q - v) / ry, wide = Math.sqrt(Math.max(0.05, 1 - w * w)) * rx, a = (p - u) / wide; if (i < 1 && Math.abs(p - u - 1 - Math.sin(w * 4.4) * 2.2) < 1 && w > -0.6 && w < 0.86) return P.gut; return Math.abs(Math.abs(a) - 0.52) < 0.5 / wide ? P.rib : a < -0.52 && w < 0.1 && w > -0.62 ? P.lit : w > 0.6 ? tone(c, -0.16) : a > 0.52 ? tone(c, -0.12) : c; }, { edge: P.edge, light: 0.14, shade: 0.16 });
    }
  });
}

// ---- the train, in the air: a string of thin bags, warm air in each and a dark seed, going where the wind goes
const TRAIN = { bag: '#d9b678', rib: '#ab7f4a', seed: '#6e452f', fin: '#b87e48', thread: '#c2a880', edge: '#33241a' };
function train(f, s) {
  return made(`train ${f}`, 60, 50, s, (x, b) => {
    const P = TRAIN, E = skin(P.edge), t = f % 4, y = b - 32, bags = [[15, 0, 8, 9], [1, -3, 7, 8], [-11, 0, 5.4, 6.4], [-20, 5, 3.8, 4.6], [-26, 10, 2.4, 3]].map(([u, v, rx, ry], i) => [x + u, y + v + Math.round(Math.sin(t * TAU / 4 + i * 1.3) * 1.2), rx, ry]);
    for (const [i, [u, v, , ry]] of bags.entries()) for (const [k, d] of [-2, 2].entries()) { const L = [[24, 17], [12, 21], [15, 9], [8, 11], [6, 4]][i][k]; for (let q = 0; q < L; q++) raw(u + d - q * 0.24 + Math.sin(q * 0.36 + i * 2 + k - t * TAU / 4) * (q / L) * 2.2, v + ry + q - 1, q === L - 1 ? P.fin : q % 4 === 3 ? tone(P.thread, -0.24) : P.thread); }
    for (let i = bags.length - 1; i > 0; i--) { const [a, c] = bags[i], [d, e, r] = bags[i - 1]; bar([[a, c, 1.4], [d - r * 0.6, e + 1, 1.2]], P.seed, null, E); }
    for (let i = bags.length - 1; i >= 0; i--) {
      const [u, v, rx, ry] = bags[i]; if (i < 4) for (const d of [-1, 1]) poly([[u + d * rx * 0.3, v + ry * 0.7], [u + d * rx * 0.9, v + ry * 0.9 + ((i + t + (d > 0 ? 1 : 0)) & 1)], [u + d * rx * 0.7, v + ry * 1.35], [u + d * rx * 0.1, v + ry]], P.fin, null, E);
      lump(u, v, rx, ry, P.bag, (p, q, c) => { const a = (p - u) / rx, w = (q - v) / ry, r = ((a - 0.1) / 0.42) ** 2 + ((w - 0.34) / 0.34) ** 2; return r < 1 ? (r > 0.45 ? mix(P.seed, c, 0.35) : P.seed) : a < -0.12 && a > -0.62 && w < -0.2 && w > -0.72 ? tone(c, 0.42) : i < 3 && Math.abs(Math.abs(a) - 0.62) < 0.09 ? P.rib : w > 0.7 ? tone(c, -0.14) : c; }, { ...E, n: 2.4, k: 0.04, ph: i * 2 });
    }
    const [u, v] = bags[0]; for (const d of [-2, 0, 2]) raw(u + 8, v + d, P.fin);
  });
}

// ---- the wheel, on the dunes: a hoop of plates that rolls. What hangs in the middle of it never turns
const WHEEL = { plate: '#cbb28a', dark: '#63482f', foot: '#8c7050', core: '#8f5a32', web: '#e6d8b8', tip: '#b8743a', edge: '#2c2016' };
function wheel(f, s) {
  return made(`wheel ${f}`, 44, 40, s, (x, b) => {
    const P = WHEEL, E = skin(P.edge), sit = f > 3 && f < 10, R = 14, r = 8.4, fy = sit ? 0.84 : 1, cy = b - (R + 2) * fy, one = TAU / 8, rot = (sit ? 0.5 : turned(f)) * one, far = (p, q) => Math.hypot(p - x, (q - cy) / fy), part8 = (p, q) => (Math.atan2((q - cy) / fy, p - x) - rot + TAU * 2) / one;
    for (let i = 0; i < 8; i++) { const a = i * one + rot + one / 2, c = Math.cos(a), d = Math.sin(a); bar([[x + c * (R - 1), cy + d * (R - 1) * fy, 1.6], [x + c * (R + 3), Math.min(b, cy + d * (R + 3) * fy), 0.9]], P.foot, null, E); }
    for (const [a, l] of [[-2.5, r], [-0.64, r], [0.7, r], [2.44, r], [-1.5, r]]) line(x, cy, x + Math.cos(a) * l, cy + Math.sin(a) * l * fy, P.web);
    if (sit) for (const [d, k] of [[-3, 0], [0, 1], [3, 0]]) for (let v = 2; v < b - cy; v++) raw(x + d + Math.sin(v * 0.5 + f * 2 + d) * 0.8, cy + v, v > b - cy - 3 ? P.tip : k ? P.web : tone(P.web, -0.2));
    part((p, q) => { const m = far(p, q), w = Math.abs(mod(part8(p, q), 1) - 0.5); return m < R - (w > 0.4 ? 1.3 : 0) && m > r; }, [x - R, cy - R, x + R, cy + R], P.plate, (p, q, c) => { const k = part8(p, q), m = far(p, q); return mod(k, 1) < 0.1 ? P.dark : m < r + 1.7 ? tone(c, -0.3) : Math.floor(k) % 2 ? tone(c, -0.14) : m > R - 2 ? tone(c, 0.16) : c; }, E);
    lump(x, cy + 1, 3.6, 3, P.core, (p, q, c) => (q < cy ? tone(c, 0.24) : c), E);
  });
}

// ---- the chimney, on the stone: a tall mouth on a skirt of roots. It lights up from the bottom to the top as it breathes
const CHIMNEY = { hide: '#9a8a60', ring: '#635636', vent: '#f0c060', lip: '#b9683c', root: '#ab9a70', in: '#24170f', edge: '#231a10' };
function chimney(f, s) {
  return made(`chimney ${f}`, 46, 68, s, (x, b) => {
    const P = CHIMNEY, E = skin(P.edge), lean = [0, 1.4, 2.4, 1.2, 0, 0][f], top = b - 54 + (f === 5 ? 3 : 0), at = y => x + lean * ((b - y) / 54) ** 2 * 2;
    for (const i of [-3, 3, -2, 2, -1, 1, 0]) { const [u, v] = step(f, i * 0.29, 3, 3); bar([[x + i * 1.5, b - 8, 2.2], [x + i * 4.4, b - 5, 1.4], [x + i * 6.4 + u, b - v, 0.6]], i % 2 ? tone(P.root, -0.18) : P.root, null, E); }
    bar([[at(b - 6), b - 6, 6.4], [at(b - 20), b - 20, 5], [at(b - 36), b - 36, 3.8], [at(top + 5), top + 5, 3.2]], P.hide, (p, q, c) => { const v = mod(b - q + (Math.abs(p - at(q)) > 2 ? 1 : 0), 6); return v === 0 ? P.ring : v === 1 ? tone(c, 0.18) : c; }, E);
    const m = at(top); poly([[m - 3, top + 8], [m - 8, top + 1], [m - 6, top - 3], [m - 3, top], [m, top - 4], [m + 3, top], [m + 7, top - 2], [m + 8, top + 2], [m + 3, top + 8]], P.lip, (p, q, c) => (q > top + 4 ? tone(c, -0.16) : q < top ? tone(c, 0.22) : c), E); rect(m - 4, top + 1, 8, 2, P.in);
    for (let i = 0; i < 6; i++) { const y = b - 13 - i * 6, on = f === 5 || f < 4 && mod(i - f, 4) === 0; rect(at(y) + (i % 2 ? 1 : -2), y, 2, 2, on ? P.vent : tone(P.ring, -0.36)); if (on) raw(at(y) + (i % 2 ? 1 : -2), y, '#fff0c0'); }
    if (f > 3) for (const [u, v] of f === 4 ? [[-1, -6], [2, -8]] : [[-3, -7], [1, -9], [4, -6], [-1, -12], [3, -13]]) raw(m + u, top + v, P.vent);
  });
}

// ---- the triple, on the grass: three arms and no top or bottom. It goes head over heels, and has no head
const TRIPLE = { limb: '#a88058', band: '#553b28', pad: '#dcc292', hub: '#7d5c3e', vent: '#241710', edge: '#2a1c12' };
function triple(f, s) {
  return made(`triple ${f}`, 56, 50, s, (x, b) => {
    const P = TRIPLE, E = skin(P.edge), sit = f > 3 && f < 10, reach = 21, rot = (sit ? 0.5 : turned(f)) * TAU / 3, arms = [0, 1, 2].map(i => Math.PI / 2 + rot + i * TAU / 3), cy = b - 1 - Math.max(...arms.map(a => Math.sin(a))) * reach;
    for (const [i, a0] of arms.entries()) {
      const free = sit && Math.sin(a0) < -0.5, a = a0 + (free ? (f === 5 ? 0.3 : -0.2) : 0), k = a + (free ? 0.5 : 0.34), ex = x + Math.cos(k) * reach * 0.55, ey = cy + Math.sin(k) * reach * 0.55, tx = x + Math.cos(a) * reach, ty = cy + Math.sin(a) * reach;
      bar([[x, cy, 3.2], [ex, ey, 2.4], [tx, ty, 1.3]], i ? P.limb : tone(P.limb, 0.1), (p, q, c) => { const d = Math.hypot(p - x, q - cy); return d > reach * 0.52 && d < reach * 0.64 ? P.band : mod(Math.floor(d), 5) === 0 ? tone(c, -0.2) : c; }, E);
      lump(tx, ty - (Math.sin(a) > 0.3 ? 1 : 0), 2.8, 2, P.pad, null, E); if (free) for (const d of [-0.5, 0, 0.5]) line(tx, ty, tx + Math.cos(a + d) * 4, ty + Math.sin(a + d) * 4, P.pad);
    }
    lump(x, cy, 6, 5.8, P.hub, (p, q, c) => { const d = Math.hypot(p - x, q - cy), a = Math.atan2(q - cy, p - x) - rot; return mod(a + d * 0.5, TAU / 3) < 0.44 && d > 1.4 ? P.vent : d < 1.6 ? P.pad : c; }, { ...E, n: 2.6, k: 0.06, ph: 2 });
  });
}

// ---- the yoke, on the grass: two sets of legs and an arch between them, with a curtain that combs the ground
const YOKE = { arch: '#8a7d45', dark: '#5a5230', ridge: '#dccb95', leg: '#6f6540', veil: '#e2d2a4', bead: '#b57c3a', edge: '#28220f' };
function yoke(f, s) {
  return made(`yoke ${f}`, 66, 52, s, (x, b) => {
    const P = YOKE, E = skin(P.edge), sit = f > 3, B = b + (f === 1 || f === 3 ? 1 : 0), hi = sit ? 34 : 40, y = u => B - 13 - (hi - 13) * Math.sqrt(Math.max(0, 1 - (u / 21) ** 2));
    const legs = (side, c) => { for (const [i, d] of [-1, 1, 0].entries()) { const [u, v] = step(f, i * 0.33 + (side > 0 ? 0.5 : 0), 3, 3); bar([[x + side * 21, B - 13, 2.6], [x + side * 21 + d * 5, B - 9, 1.6], [x + side * 21 + d * 7 + u, b - v, 0.7]], i === 2 ? tone(c, 0.12) : c, null, E); } };
    legs(-1, P.leg);
    for (let u = -16; u <= 16; u += 2) { const t = y(u) + 3, l = b - t - (sit ? 0 : 2 + Math.floor(hash(u, 3, 53) * 6)); for (let q = 0; q < l; q++) raw(x + u + Math.sin(q * 0.22 + u - f * TAU / 4) * (q / l) * 1.7, t + q, q > l - 2 ? P.bead : mod(q + u, 5) === 0 ? tone(P.veil, -0.3) : u % 4 ? tone(P.veil, -0.12) : P.veil); const g = Math.floor(hash(u, 4, 54) * l * 0.8); if (hash(u, 5, 55) < 0.5) rect(x + u, t + g, 2, 2, P.bead); }
    const pts = []; for (let i = 0; i <= 14; i++) { const a = Math.PI - i / 14 * Math.PI, u = Math.cos(a) * 21; pts.push([x + u, y(u), 3.7 - Math.abs(u) * 0.05]); }
    bar(pts, P.arch, (p, q, c) => { const a = Math.atan2((q - B + 13) / (hi - 13), (p - x) / 21), k = mod(a * 9, 1), d = Math.hypot((p - x) / 21, (q - B + 13) / (hi - 13)); return k < 0.24 ? P.dark : d > 1.05 ? P.ridge : c; }, E);
    legs(1, tone(P.leg, 0.06)); for (const u of [-13, -5, 5, 13]) rect(x + u - 1, y(u), 2, 1, P.edge);
  });
}

// ---- the knot, by the water: one long cord with no ends, that pulls itself along through its own loops
const KNOT = { cord: '#c2a87c', pale: '#ecdcb2', dark: '#8c7250', edge: '#33241a' };
function knot(f, s) {
  return made(`knot ${f}`, 62, 38, s, (x, b) => {
    const P = KNOT, E = skin(P.edge), t = f > 3 ? 0.1 + (f - 4) * 0.08 : f / 4, loops = [[-10, 19, 8, 0], [11, 17, 7, 0], [-18, 12, 6, 1], [1, 25, 9, 1], [19, 11, 6, 1]];
    for (const [k, [u, h, w, near]] of loops.entries()) {
      const g = (t + k * 0.37) % 1, H = h + Math.sin(g * TAU) * 3.4, c = x + u + Math.cos(g * TAU) * 2, pts = Array.from({ length: 11 }, (_, j) => { const a = Math.PI * j / 10; return [c - Math.cos(a) * w, b - 2 - Math.sin(a) * H, 2.5]; });
      bar(pts, near ? P.cord : P.dark, (p, q, o) => { const a = Math.atan2((b - 2 - q) / H, (p - c) / w) / Math.PI * 9 + t * 3; return mod(a, 1.5) < 0.4 ? (near ? P.pale : tone(P.pale, -0.34)) : o; }, E);
    }
    for (const [u, w] of [[-25, 5], [-8, 6], [10, 6], [25, 5]]) bar([[x + u - w, b - 1.4, 1.6], [x + u + w, b - 1.4, 1.6]], tone(P.cord, -0.1), (p, q, c) => (mod(Math.floor(p - t * 8), 6) === 0 ? P.pale : c), E);
  });
}

const KIND = { spring, slab, bell, purse, drift, tall, train, wheel, chimney, triple, yoke, knot };
export const TIME_KINDS = Object.keys(KIND);
/** Picture f of one of them; a young one is smaller. */
export const timeBeast = (kind, f, young = false) => KIND[kind](f, young ? 0.68 : 1);
