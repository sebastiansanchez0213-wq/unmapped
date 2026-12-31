// Circuitra's small life, where sim/wilds.js says it lies: glass fibre that grows in tufts, coils of cable, dead screens,
// scrap, and the five harmless animals. Things are 4 px a dot, animals 3. Drawing only.

import { picture, stamp, bar, lump, dot } from './dots.js';
import { WILDS, wildsOf, near, beastAt, FLY } from '../sim/wilds.js';
import { WORLDS } from '../sim/worlds.js';
import { INK, TIN, COPPER, GOLD, MINT, PALE, AMBER, resin, sheet, flake, wound, print, growth, led, drift, tone, mix, hash, raw, rect, poly, quad, line, rough } from './circuitkit.js';
import { SAND, ASH, GLASS, RUST, BOARD, FLOOR } from './circuitground.js';

const kept = (n, w, h, f, rag = 0.1) => picture(`circuit small ${n}`, w, h, () => { rough(rag); f(w >> 1, h - 3); rough(0); });
const DARKEN = '#191438';

// ---- things, by their number in sim/wilds.js; v: which of three, z: the country it lies in, f: a frame of two
const THING = [
  (v, z) => kept(`bits ${v} ${z}`, 22, 13, (x, b) => { // what has come off: ends of wire, clinker, splinters, bolts, grit
    for (let i = 0; i < 4 + v; i++) { const a = 3 + Math.floor(hash(i, v, 1) * 15), y = b - 1 - Math.floor(hash(i, v, 2) * 8), w = 2 + Math.floor(hash(i, v, 3) * 3);
      if (z === 4) { rect(a, y, w + 1, 1, TIN); rect(a, y + 1, w + 1, 1, '#1f5540'); raw(a, y, '#f0f4f0'); } else if (z === 2) { poly([[a, y + 2], [a + w, y - 2], [a + w + 1, y + 2]], '#7cc4c0', null, { edge: '#2f6a78' }); } else { const c = z === 1 ? '#6e6a7a' : z === 3 ? '#c8854c' : '#6b68a4'; quad(a, y - 1, w, 2, c, null, { edge: tone(FLOOR[z], -0.42) }); } }
  }),
  (v, z) => kept(`rock ${v} ${z === 3}`, 26, 21, (x, b) => { // a lump of raw silicon, in flat facets
    const c = z === 3 ? '#6a4a62' : '#5a5e90', p = [[[x - 9, b], [x - 11, b - 6], [x - 5, b - 14], [x + 2, b - 15], [x + 9, b - 8], [x + 10, b]], [[x - 10, b], [x - 8, b - 9], [x - 1, b - 12], [x + 6, b - 11], [x + 11, b - 4], [x + 8, b]], [[x - 8, b], [x - 7, b - 12], [x - 3, b - 17], [x + 3, b - 10], [x + 9, b - 9], [x + 10, b]]][v];
    poly(p, c); poly([p[1], p[2], [x, b - 6], [x - 6, b - 1]], tone(c, 0.26), null, { bare: true }); poly([p[2], p[3], [x + 4, b - 5], [x, b - 6]], tone(c, 0.44), null, { bare: true }); poly([[x, b - 6], [x + 4, b - 5], p[5], [x + 1, b]], tone(c, -0.24), null, { bare: true }); line(p[2][0] + 1, p[2][1] + 1, x, b - 6, '#c8d4f0'); drift(x - 11, x + 12, b, tone(FLOOR[z], -0.06), 2, v);
  }),
  (v, z) => kept(`coil ${v}`, 24, 14, (x, b) => { // a cable that was never wound up
    const c = ['#d0604c', '#4a78c4', '#d8a640'][v]; for (const [r, k] of [[9, 0], [6, 1]]) for (let i = 0; i < 40; i++) { const a = i * 0.157, X = x - 2 + Math.round(Math.cos(a) * r), Y = b - 4 - k + Math.round(Math.sin(a) * r * 0.42); rect(X, Y, 2, 2, INK); }
    for (const [r, k] of [[9, 0], [6, 1]]) for (let i = 0; i < 40; i++) { const a = i * 0.157, X = x - 2 + Math.round(Math.cos(a) * r), Y = b - 5 - k + Math.round(Math.sin(a) * r * 0.42); rect(X, Y, 2, 1, Math.sin(a) < 0 ? c : tone(c, 0.24)); raw(X, Y + 1, tone(c, -0.24)); }
    line(x + 6, b - 3, x + 9, b - 1, c); quad(x + 8, b - 3, 3, 3, TIN);
  }),
  (v, z, f) => kept(`screen ${v} ${f}`, 24, 27, (x, b) => { // an old monitor, still talking to itself
    quad(x - 5, b - 4, 11, 4, '#4a4a66'); quad(x - 9, b - 21, 19, 18, '#a8a48e', (p, q, c) => (p > x + 6 ? tone(c, -0.24) : q > b - 6 ? tone(c, -0.12) : c)); quad(x - 7, b - 19, 14, 12, '#18302e', null, { light: 0, shade: 0 });
    for (let i = 0; i < 4; i++) { const l = 3 + Math.floor(hash(i, v, 5) * 8); if (i < 3 || f) rect(x - 6, b - 18 + i * 3, Math.min(11, l), 1, i ? '#3cb888' : MINT); } led(x + 3, b - 5, AMBER, 2, 1); growth(x - 8, x + 9, b - 20, ['#3f9a7c', '#62c89e'], 0.4, 5, v);
  }),
  (v, z) => kept(`scrap ${v} ${z}`, 28, 21, (x, b) => { // a heap of parts
    poly([[x - 11, b], [x - 9, b - 5], [x - 3, b - 10], [x + 4, b - 9], [x + 10, b - 3], [x + 11, b]], '#6a5a6a', flake); quad(x - 8 + v * 3, b - 14, 6, 8, '#8a94a8', sheet); poly([[x + 2, b - 8], [x + 8, b - 13], [x + 11, b - 10], [x + 5, b - 5]], ['#c07c44', '#3c62aa', '#9a4460'][v], (p, q, c) => (p % 4 ? c : tone(c, -0.3)));
    line(x - 10, b - 4, x - 6, b - 13, TIN); line(x - 9, b - 4, x - 5, b - 13, '#7c86a0'); quad(x - 5, b - 5, 5, 4, GOLD); drift(x - 12, x + 13, b, tone(FLOOR[z], -0.04), 2, v);
  }),
  (v) => kept(`crate ${v}`, 24, 21, (x, b) => { const c = ['#4c7a8a', '#8a6a4a', '#6a5a8a'][v]; quad(x - 9, b - 10, 18, 10, tone(c, -0.12), sheet); quad(x - 9, b - 16, 18, 6, tone(c, 0.14)); rect(x - 8, b - 11, 16, 1, tone(c, 0.42)); for (const k of [-7, 5]) quad(x + k, b - 15, 2, 15, TIN); quad(x - 2, b - 11, 4, 5, AMBER); raw(x - 1, b - 9, INK); }),
  (v, z) => kept(`drop ${v}`, 18, 24, (x, b) => { const c = ['#d88a3c', '#3c8ac0', '#c8584c'][v]; for (const s of [-3, 2]) { rect(x + s - 1, b - 8, 3, 9, INK); rect(x + s, b - 8, 1, 8, TIN); } lump(x, b - 13, 6, 6.6, c, (p, q, k) => (q > b - 10 ? tone(k, -0.2) : k), { n: 2.6, k: 0.03, ph: v }); print(['104', '22', '47'][v], x - (v ? 3 : 5), b - 15, tone(c, -0.5)); rect(x - 3, b - 18, 3, 1, tone(c, 0.6)); }),
  (v) => kept(`pole ${v}`, 30, 48, (x, b) => { // a post, with the last of its lines hanging
    quad(x - 1, b - 41, 3, 41, '#8a7060', (p, q, c) => (q % 9 === 0 ? tone(c, -0.4) : q % 9 === 1 ? tone(c, 0.2) : p > x ? tone(c, -0.2) : c)); quad(x - 10, b - 38, 21, 2, '#6e5a56'); for (const k of [-9, -4, 5, 9]) { quad(x + k, b - 42, 2, 4, '#a8d8d0'); }
    const c = ['#2c2a44', '#a8443c', '#3c62aa'][v]; let q = b - 36; for (let i = 0; i < 9; i++) { rect(x - 9 - (i >> 2), q, 1, 3, c); q += 3; } for (let i = 0; i < 5 + v * 2; i++) rect(x + 9 + (i >> 2), b - 36 + i * 3, 1, 3, c); quad(x - 3, b - 3, 7, 3, '#6a6478');
  }),
  (v, z, f) => kept(`fern ${v} ${f} ${z === 0}`, 28, 25, (x, b) => { // glass fibre: it grows, and its tips are alight
    const n = 9 + v * 2; for (let i = 0; i < n; i++) { const u = (i / (n - 1) * 2 - 1), h = 11 + Math.floor(hash(i, v, 8) * 8) - Math.abs(u) * 5, X = u * (9 + v) + (f ? 0.8 : 0); let px = x + u * 2, py = b; for (let j = 0; j < h; j++) { const t = j / h, qx = x + u * 2 + (X - u * 2) * t * t; dot(qx, b - j, t > 0.75 ? '#8adcc0' : j % 3 === 0 ? '#2c7470' : '#46a294'); if (j < h * 0.5) dot(qx + 1, b - j, '#23585c'); px = qx; py = b - j; } dot(px, py - 1, (i + f * 2) % 5 < 3 ? PALE : MINT); if (i % 2) dot(px + 1, py - 1, MINT); }
    rect(x - 4, b, 8, 1, '#1d4a4c');
  }, 0),
  (v, z, f) => kept(`cell ${f}`, 14, 19, (x, b) => { quad(x - 3, b - 12, 6, 12, '#3a3a58', (p, q, c) => (q < b - 7 ? '#d88a44' : c)); quad(x - 1, b - 14, 2, 2, TIN); rect(x - 2, b - 11, 1, 10, tone('#d88a44', 0.4)); if (f) { raw(x + 2, b - 12, PALE); raw(x + 3, b - 13, PALE); raw(x + 4, b - 14, PALE); } }),
  (v) => kept(`puddle ${v}`, 30, 13, (x, b) => { lump(x, b - 4, 11 + v, 4, '#c8d4c8', null, { k: 0.2, ph: v * 2, n: 2.4, edge: '#8a9890', light: 0, shade: 0 }); lump(x, b - 4, 9 + v, 3, '#35b2ca', (p, q, c) => (q < b - 5 ? '#2a9fbe' : c), { k: 0.2, ph: v * 2, n: 2.4, bare: true, light: 0, shade: 0 }); rect(x - 4, b - 4, 5, 1, '#a4ecec'); }),
  (v, z) => kept(`head ${v} ${z}`, 26, 21, (x, b) => { // the shell of something that worked here: a slot, a jaw plate, one bolt gone
    poly([[x - 9, b], [x - 9, b - 9], [x - 5, b - 14], [x + 5, b - 14], [x + 9, b - 9], [x + 9, b]], ['#8a94a8', '#a8805c', '#7a8a7c'][v], sheet); quad(x - 7, b - 9, 13, 3, '#232240', null, { light: 0 }); rect(x + 1, b - 8, 3, 1, '#4a8a80'); quad(x - 11, b - 8, 3, 5, '#6a6478'); line(x + 4, b - 14, x + 7, b - 18, TIN); drift(x - 12, x + 13, b, tone(FLOOR[z], -0.04), 3, v);
  }),
];
const BLINK = { 3: 16, 8: 26, 9: 20 };
const LOW = new Set([0, 2, 8, 10]); // lie flat: drawn with the ground (but the fibre stands)

// ---- animals, 3 px a dot
const BEAST = [
  f => kept(`cursor ${f}`, 20, 18, (x, b) => { // a pointer that got away: it runs on four pins and trails its cord
    for (const [k, s] of [[-3, 0], [0, 1], [3, 0], [5, 1]]) rect(x + k + (f === s ? 1 : 0), b - 3, 1, 4, INK); poly([[x - 5, b - 13], [x + 6, b - 7], [x + 1, b - 6], [x + 5, b - 2], [x + 2, b - 1], [x - 1, b - 5], [x - 5, b - 2]], '#e8ecf4', null, { edge: INK }); line(x + 5, b - 2, x + 8, b - 5 + f, '#4a78c4'); raw(x + 9, b - 6 + f * 2, '#4a78c4');
  }, 0),
  f => kept(`crab ${f}`, 24, 17, (x, b) => { // nine squares of light that walk sideways
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const q = x + s * (6 + i); rect(q, b - 5 + i + ((i + f) & 1), 1, 5 - i, INK); rect(q + s, b - 6 + i + ((i + f) & 1), 1, 2, '#6a5a8a'); } for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const c = ['#d85a5a', '#58c878', '#4a78d8', '#48445e'][(i * 2 + j * 3 + f) % 4]; rect(x - 6 + i * 3, b - 12 + j * 3, 3, 3, INK); rect(x - 6 + i * 3, b - 12 + j * 3, 2, 2, c); } rect(x + 6, b - 12, 1, 9, INK); rect(x - 7, b - 13, 14, 1, INK);
  }, 0),
  f => kept(`glowfly ${f}`, 17, 15, (x, b) => { const w = f ? -3 : 0; for (const s of [-1, 1]) { line(x, b - 7, x + s * 6, b - 9 + w, '#a8d8d0'); line(x, b - 7, x + s * 5, b - 5 + w, '#6aa8a8'); } rect(x - 1, b - 10, 2, 4, INK); quad(x - 1, b - 6, 2, 4, '#ffe08a', null, { edge: '#7a5a2c' }); raw(x, b - 5, '#fffbe0'); raw(x - 2, b - 12, INK); raw(x + 1, b - 12, INK); }, 0),
  f => kept(`snail ${f}`, 26, 19, (x, b) => { // a drop of solder that never set, under a coil of copper
    const s = f ? 1 : 0; poly([[x - 10 - s, b], [x - 9 - s, b - 3], [x - 3, b - 5], [x + 7, b - 4], [x + 10 + s, b - 1], [x + 10 + s, b]], '#c8d0d8', null, { edge: '#5a6480' }); for (let i = 0; i < 4; i++) { const w = 13 - i * 3; quad(x - 5 + i * 1.5, b - 6 - i * 3, w, 3, '#c07c44', wound); } line(x - 9 - s, b - 3, x - 11 - s, b - 7, '#8892a6'); raw(x - 11 - s, b - 8, MINT); line(x - 7 - s, b - 4, x - 8 - s, b - 8, '#8892a6'); raw(x - 8 - s, b - 9, MINT);
  }, 0),
  f => kept(`drone ${f}`, 28, 20, (x, b) => { // four fans about an empty frame, with one claw
    for (const [i, j] of [[-10, -13], [4, -14], [-8, -8], [6, -9]]) { rect(x + i, b + j, 7, 1, f ? '#c8d4e0' : '#8a98b0'); rect(x + i + (f ? 1 : 2), b + j - 1, 4 - f, 1, '#eef4f4'); rect(x + i + 3, b + j + 1, 1, 2, INK); } quad(x - 5, b - 11, 11, 4, '#4a5a7a', sheet); quad(x - 2, b - 8, 5, 3, '#2c3450'); raw(x, b - 7, AMBER); rect(x, b - 5, 1, 3, INK); rect(x - 1, b - 2, 1, 2, INK); rect(x + 1, b - 2, 1, 2, INK);
  }, 0),
];

/** The pictures of all of it, one at a time, to have them ready. */
export const smallOnes = () => [...THING.flatMap((make, k) => [0, 1, 2].flatMap(v => ([0, 1, 9, 11, 4].includes(k) ? [0, 1, 2, 3] : [4]).flatMap(z => (BLINK[k] ? [0, 1] : [0]).map(f => () => make(v, z, f))))), ...BEAST.flatMap(make => [() => make(0), () => make(1)])];
const HEART = [[1, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [1, 2], [2, 2], [3, 2], [2, 3]];
/** All of it: { flat, up }, two lists of { id, y, draw }. */
export function wildList(ctx, ws, cx, cy, tick, Y) {
  const flat = [], up = []; if (!ws.wild) return { flat, up };
  const cfg = WILDS.Circuitra, made = wildsOf('Circuitra', WORLDS.Circuitra), a = Y(cy - 120), b = Y(cy + 860), y0 = Math.min(a, b), y1 = Math.max(a, b);
  for (const t of near(made, cx - 140, y0, cx + 1100, y1)) {
    if (ws.wild.gone[t.i]) continue;
    const kd = cfg.kinds[t.k], v = t.seed % 3, y = Y(t.y); if ((t.k === 0 && (t.zone === 4 || t.seed % 7 > 0)) || (t.k === 8 && t.seed % 16 > 0) || (t.k === 2 && t.seed % 9 > 0) || (t.k === 10 && t.seed % 9 > 0)) continue; // (what only lies about lies here and there, not in heaps)
    const f = BLINK[t.k] ? Math.floor((tick + t.seed) / BLINK[t.k]) % 2 : 0, left = (ws.wild.shake[t.i] ?? 0) - tick, dx = left > 0 && left <= 10 ? (left & 2 ? 4 : -4) : 0;
    const p = THING[t.k](v, t.zone, f), draw = () => { if (kd.solid) shade(ctx, t.x, y, kd.solid * 2 + 14, cx, cy); stamp(ctx, p, t.x + dx, y + 8, cx, cy); };
    (LOW.has(t.k) && t.k !== 8 ? flat : up).push({ id: `wild tree ${t.i}`, y: y - 26, draw });
  }
  for (const c of made.beasts) {
    const pet = ws.wild.pets[c.i], home = pet && pet.until > tick ? pet : c;
    if (home.x < cx - 160 || home.x > cx + 1120 || home.y < y0 - 60 || home.y > y1 + 60) continue;
    const at = beastAt(cfg, ws, c, tick), fly = cfg.beasts[c.k].move === FLY, y = Y(at.y), z = fly ? 30 + Math.sin((tick + c.t) * 0.07 + c.k) * 8 : 0, p = BEAST[c.k](Math.floor((tick + c.t) / (fly ? 4 : 8)) % 2);
    up.push({ id: `wild beast ${c.i}`, y: y - 26, draw: () => {
      shade(ctx, at.x, y, p.width * 2, cx, cy); stamp(ctx, p, at.x, y + 6 - z, cx, cy, 3, at.vx > 0.05);
      if (pet && tick - pet.petted < 50) { const age = tick - pet.petted; ctx.fillStyle = '#ff6a88'; for (const [i, j] of HEART) ctx.fillRect(Math.round(at.x) - 8 + i * 3 - cx, Math.round(y - 56 - age * 0.6) + j * 3 - cy, 3, 3); }
    } });
  }
  return { flat, up };
}
const SH = 'rgba(25,20,56,0.34)';
/** A flat shadow in two steps, on the dots. */
export const shade = (ctx, x, y, w, cx, cy) => { const X = Math.round((x - w / 2) / 4) * 4 - cx, V = Math.round(y / 4) * 4 - cy, w4 = Math.round(w / 4) * 4; ctx.fillStyle = SH; ctx.fillRect(X + 4, V - 4, w4 - 4, 4); ctx.fillRect(X, V, w4 + 4, 4); ctx.fillRect(X + 8, V + 4, w4 - 12, 4); };
