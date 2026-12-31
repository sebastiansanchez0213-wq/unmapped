// The small life of Derma: one kind to each kind of skin, in herds and beds with empty ground between. None of it bites,
// none of it has a face. 3 pixels a dot. Where each one is follows from the clock and fixed numbers, so nothing is saved.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as S from '../sim/derma.js';
import { spot, hash as roll } from '../sim/smallplanet.js';
import * as K from './dots.js';
import { RAMP } from './dermaskin.js';
import { body, flat, shaft, collar, sunk, HAIR } from './dermaflora.js';

const { picture, stamp, tone, hash, noise, raw, rect, line, lump } = K, P = 3;
const mod = (a, b) => a - Math.floor(a / b) * b;
const pic = (key, w, h, f) => picture(`derma life ${key}`, w, h, () => { K.rough(0); f(w >> 1, h - 3); });
const run = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const HORN = RAMP[S.NAIL], VEIN = RAMP[10];

/** A finger growing out of the ground, bent `to` one side; `up` 0 is only its nail showing. */
const finger = (v, to, up) => pic(`finger ${v} ${to} ${up}`, 46, 52, (x, b) => {
  const R = RAMP[S.FAIR], L = up ? 25 + v * 5 : 3, w = 5 + v % 2; let tip = null;
  collar(R, x, b, w - 1, (X, Y) => {
    const p = run(60, t => { const a = t < 0.36 ? 0 : t < 0.7 ? 0.32 : 0.75, q = t ** 1.8; return [X + to * L * 0.42 * q + (a ? 0 : 0), Y - L * (t - Math.abs(to) * 0.16 * t * t), w * (t > 0.9 ? 1 - (t - 0.9) * 3 : 1 - t * 0.12)]; });
    shaft(p, R[5], { plain: 1 }); tip = p[52];
    if (up) for (const t of [22, 40]) { const [px, py, pw] = p[t]; for (const d of [-1.5, 1]) for (let i = -pw + 1; i < pw - 1; i++) raw(px + i, py + d + to * i * 0.3, R[2]); raw(px - pw + 1, py, R[8]); }
  });
  const [tx, ty] = tip; for (let j = -5; j <= 3; j++) for (let i = -3; i <= 3; i++) if (Math.abs(i) + Math.max(0, -j - 2) < 5) raw(tx + i + to, ty + j - 1, Math.abs(i) === 3 || j === 3 ? '#9a5a58' : j > 0 ? '#fff4e8' : i < 0 ? '#fbdccc' : '#efc2b2');
});
/** A follicle mite: a long ringed bag with eight stubs at the front end, blind. */
const mite = (v, f) => pic(`mite ${v} ${f}`, 62, 26, (x, b) => {
  const c = ['#dfb890', '#d2a48a', '#e6c8a0'][v], wave = (t, k) => Math.sin(t * 5 + k * 1.57) * 1.8 * (1 - t);
  for (let k = 0; k < 4; k++) { const X = x + 6 + k * 5, up = (k + f) % 2 ? 1 : 0; rect(X - 1, b - 5, 4, 6 - up, tone(c, -0.6)); rect(X, b - 5, 2, 5 - up, tone(c, -0.24)); rect(X + 2, b - up, 2, 1, tone(c, -0.6)); }
  shaft(run(90, t => [x - 27 + t * 52, b - 8 + wave(t, f), 1 + 5.4 * Math.sin(Math.min(1, t * 1.25) * Math.PI / 2)]), c, { ring: 4 });
  const X = x + 25, Y = b - 8; lump(X, Y + 1, 5.4, 6, tone(c, -0.12), body([tone(c, -0.6), tone(c, -0.5), tone(c, -0.36), tone(c, -0.24), tone(c, -0.16), tone(c, -0.08), c, tone(c, 0.24), tone(c, 0.4)], X, Y, 6, 7), { ...flat, edge: tone(c, -0.62), n: 2.6, ph: 1 }); rect(X + 5, Y + 1, 4, 2, tone(c, -0.5)); rect(X + 5, Y + 5, 4, 2, tone(c, -0.5));
});
/** A shield louse: a flat plate you can half see through, dark blood in it, six hooks to hold on with. */
const louse = (v, f) => pic(`louse ${v} ${f}`, 48, 34, (x, b) => {
  const c = ['#8e8794', '#a08a86', '#787690'][v], e = '#2c2030'; for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { const up = (k + (s > 0 ? 1 : 0) + f) % 2 * 2, X = x + s * (9 + k), Y = b - 15 + k * 5; for (const [a, d, q, r] of [[X, Y, X + s * 7, Y - 3], [X + s * 7, Y - 3, X + s * 9, Y + 5 - up], [X + s * 9, Y + 5 - up, X + s * 6, Y + 6 - up]]) line(a, d, q, r, e, 2); }
  lump(x, b - 12, 13, 10, c, (i, j, q) => { const l = (i - x) / 13 * 0.5 + (j - b + 12) / 10 * 0.86, d = Math.hypot((i - x) / 6, (j - b + 13) / 5); return d < 1 ? (l < 0 ? '#7a2c40' : '#5a1f34') : mod(j - b + 60, 4) < 1 ? tone(q, -0.26) : l < -0.45 ? tone(q, 0.36) : l < 0 ? tone(q, 0.16) : l < 0.5 ? q : tone(q, -0.2); }, { ...flat, edge: e, n: 2.5, ph: v, k: 0.04 });
  rect(x - 3, b - 24, 6, 3, e); rect(x - 2, b - 24, 4, 2, tone(c, -0.1)); line(x - 3, b - 24, x - 6, b - 27, e); line(x + 3, b - 24, x + 6, b - 27, e); rect(x - 8, b - 18, 4, 2, '#f0eef4');
});
/** A freckle. Until you come close: then it has two dozen legs. */
const freckle = (v, f) => pic(`freckle ${v} ${f}`, 40, 22, (x, b) => {
  const F = RAMP[S.FRECKLED], w = 10 + v * 2; if (f === 2) { lump(x, b - 4, w, 5, F[2], (i, j) => (noise(i, j, 5, v) > 0.6 ? F[3] : F[2]), { bare: true, light: 0, shade: 0, n: 2.4, ph: v * 2, k: 0.16 }); return; }
  for (let i = -w + 2; i < w; i += 3) { const q = (i + f * 2 + 40) % 4 < 2 ? 1 : 0; rect(x + i + (q ? 1 : 0), b - 5, 1, 6 - q, '#24141c'); }
  lump(x, b - 9, w, 5.4, F[2], body(['#24141c', '#3a2026', '#48282a', '#54302e', '#613a32', '#6e443a', '#7e5244', '#986a54', '#b88a6c'], x, b - 9, w, 5.4, (i, j) => (noise(i, j, 5, v) > 0.64 ? 1 : 0)), { ...flat, edge: '#24141c', n: 2.4, ph: v * 2, k: 0.12 });
});
/** A downy: cold skin with nothing in it. Its hairs lie flat until something passes. */
const downy = (v, up) => pic(`downy ${v} ${up}`, 44, 42, (x, b) => {
  const R = RAMP[S.GOOSE], h = HAIR[S.GOOSE][v], r = 9 + v; lump(x, b - 2, r, 3, R[2], null, { bare: true, light: 0, shade: 0, n: 2.4, ph: 1 });
  lump(x, b - r * 0.8 - 1, r + 1, r * 0.86, R[5], body(R, x, b - r * 0.8, r, r * 0.86), { ...flat, edge: R[0], n: 3, ph: v, k: 0.05 });
  for (let k = 0; k < 7; k++) { const a = Math.PI * (0.1 + k / 6 * 0.8), px = x - Math.cos(a) * r * 0.8, py = b - r * 0.8 - Math.sin(a) * r * 0.62; for (const [q, c] of [[1, R[2]], [0, h]]) { if (up) line(px + q, py, px - Math.cos(a) * 9 + q, py - Math.sin(a) * (8 + k % 2 * 3), c); else if (k % 2) { line(px + q - 2, py + q, px + 3, py + q - 1, q ? R[3] : R[2]); line(px + 3, py + q - 1, px + 7, py + q, q ? R[3] : R[2]); } } raw(px - 1, py - 1, R[8]); }
});
/** A stitcher: a bobbin on three steel pins with a needle in front, sewing at the ground. */
const stitcher = (v, f) => pic(`stitcher ${v} ${f}`, 62, 54, (x, b) => {
  const T = ['#5a4a70', '#7a3a4e', '#3c6a72'][v], pin = (a, c, d, e) => { line(a, c, d, e, '#23243a', 3); line(a, c, d, e, '#98a2b2', 2); line(a, c, d, e, '#e4eaea', 1); };
  const s = f === 1 ? 3 : f === 2 ? -2 : 0; pin(x - 6, b - 26, x - 13 + s, b - 1); pin(x + 1, b - 26, x + 2 - s, b); pin(x + 6, b - 27, x + 12 + s * 0.5, b - 2);
  lump(x - 1, b - 32, 11, 9, T, (i, j, c) => { const q = mod(i * 0.7 + j * 1.3 + (i > x ? 2 : 0), 4), l = (i - x) * 0.05 + (j - b + 32) * 0.09; return q < 1 ? tone(c, -0.44) : l < -0.4 ? tone(c, 0.36) : l < 0.1 ? tone(c, 0.12) : tone(c, -0.14); }, { ...flat, edge: tone(T, -0.7), n: 2.7, ph: v });
  for (const d of [-9, 7]) { rect(x + d - 1, b - 42, 4, 20, '#23243a'); rect(x + d, b - 41, 2, 18, '#b4bec8'); rect(x + d, b - 41, 1, 9, '#ffffff'); }
  const dip = f === 3 ? 14 : f === 0 ? 0 : 4; pin(x + 9, b - 33, x + 19, b - 28 + dip); pin(x + 19, b - 28 + dip, x + 25, b - 17 + dip); rect(x + 12, b - 33 + (dip >> 2), 3, 2, '#23243a');
  for (let i = 0; i < 20; i++) raw(x - 11 - i * 0.8, b - 30 + i * 1.4 + Math.sin(i * 0.5) * 2, i % 3 ? T : tone(T, 0.3));
});
/** A slate crab: it goes about under one flake of the ground. */
const crab = (v, f) => pic(`crab ${v} ${f}`, 48, 28, (x, b) => {
  const R = RAMP[S.DRY], w = 15 + v; if (f < 2) for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { const up = (k + f + (s > 0 ? 1 : 0)) % 2 * 2; line(x + s * (5 + k * 3), b - 8, x + s * (9 + k * 4), b - 11 + k, '#4c3034', 2); line(x + s * (9 + k * 4), b - 11 + k, x + s * (11 + k * 4), b - up, '#6e4a44', 2); }
  const y = b - (f < 2 ? 11 : 6), inn = (i, j) => Math.abs((i - x) / w) ** 2.8 + Math.abs((j - y - (i - x) * 0.08) / 5.4) ** 2.4 + (noise(i, j, 5, v + 3) - 0.5) * 0.5 <= 1;
  for (let j = y - 8; j <= y + 12; j++) for (let i = x - w - 3; i <= x + w + 3; i++) { if (inn(i, j)) { raw(i, j, !inn(i - 1, j - 1) ? R[8] : R[mod(i * 0.4 + j * 2, 9) < 1 ? 4 : noise(i, j, 8, v) > 0.6 ? 7 : 6]); continue; } let q = 0; for (let m = 1; m <= 5; m++) if (inn(i, j - m)) { q = m; break; } if (q) raw(i, j, q === 5 ? R[0] : R[[7, 3, 5, 2][q - 1]]); else if (inn(i, j + 1) || inn(i + 1, j) || inn(i - 1, j)) raw(i, j, R[0]); }
});
/** A beating worm: it stands rooted over a vein and swells when the vein does. */
const worm = (v, to, beat) => pic(`worm ${v} ${to} ${beat}`, 50, 62, (x, b) => {
  const R = RAMP[S.VEIN], L = 26 + v * 9, c = ['#6f84c2', '#8a72b8', '#5a8cb4'][v]; let e = null;
  collar(R, x, b, 4.6, (X, Y) => { const p = run(80, t => [X + Math.sin(t * 2.4) * to * 9, Y - L * t, 4 + Math.sin(t * 9 + v) * 0.6 + (beat ? 1.4 * Math.sin(t * Math.PI) : 0)]); shaft(p, beat ? tone(c, 0.16) : c, { ring: 5 }); e = p[80]; });
  const [X, Y] = e; for (let j = -4; j <= 4; j++) for (let i = -7; i <= 7; i++) { const q = Math.abs(i / 7.4) ** 2.4 + Math.abs(j / 4.4) ** 2.4; if (q <= 1) raw(X + i, Y - 2 + j, q > 0.74 ? VEIN[0] : q > 0.44 ? (j < 0 ? VEIN[8] : VEIN[7]) : beat ? '#c86a9a' : '#4a2c5c'); }
  for (let k = 0; k < 7; k++) raw(X - 6 + k * 2, Y - 7 - (k % 2) * 2 - (beat ? 1 : 0), VEIN[6]);
});
/** A limpet of horn: a ridged cap on a wet pink foot, clamped down when you are near. */
const limpet = (v, up) => pic(`limpet ${v} ${up}`, 44, 36, (x, b) => {
  const w = 9 + v * 3, h = 9 + v * 4, t = up ? 3 : 0; if (up) { lump(x, b - 2, w * 0.86, 3.4, '#d07a84', (i, j, c) => (j < b - 2 ? tone(c, 0.2) : c), { edge: '#5a1f34', n: 2.6, ph: 1 }); }
  K.poly([[x - w, b - t], [x - w * 0.72, b - t - h * 0.5], [x - w * 0.2, b - t - h], [x + w * 0.12, b - t - h - 1], [x + w * 0.6, b - t - h * 0.55], [x + w, b - t]], HORN[5], (i, j) => { const u = (j - b + t + h) / h, q = (i - x) / (w * (0.2 + u * 0.8)), k = Math.floor((q + 1) * 4.5); return HORN[Math.max(0, Math.min(8, 5 + (q < -0.45 ? 2 : q < 0 ? 1 : q < 0.5 ? -1 : -2) + (k % 2 ? 0 : -1) + (mod(j + v, 7) < 1 ? -1 : 0)))]; }, { ...flat, edge: HORN[0], rag: 0 });
  rect(x - 1, b - t - h - 1, 2, 2, HORN[8]);
});

// kind: [how it lives, how many, how far apart, the picture for (variant, what it is doing)]
const KIND = {
  finger: { still: true, n: [5, 8], wide: 125, w: 22 }, worm: { still: true, n: [4, 7], wide: 130, w: 22 }, limpet: { still: true, n: [6, 10], wide: 120, w: 30 },
  mite: { file: true, n: [4, 6], w: 46, speed: 0.42 }, louse: { roam: 60, n: [3, 5], wide: 130, w: 36, speed: 0.011 }, freckle: { hide: true, n: [6, 9], wide: 130, w: 30 },
  downy: { roam: 16, n: [5, 8], wide: 125, w: 28, speed: 0.008 }, stitcher: { roam: 80, n: [3, 4], wide: 120, w: 40, speed: 0.009 }, crab: { roam: 70, n: [4, 6], wide: 140, w: 38, speed: 0.013 },
};
const HOME = [['finger', 'mite', 'finger'], ['louse', 'mite'], ['mite', 'finger'], ['freckle'], ['downy'], ['stitcher'], ['crab'], ['worm'], ['limpet']];
const CELL = 820, SEED = 6100, herds = new Map(), free = (x, y) => !S.derma.solid(null, x, y) && !S.derma.solid(null, x, y - 24) && !S.derma.solid(null, x - 34, y) && !S.derma.solid(null, x + 34, y);
/** The herd of one square of the map, or null: { kind, x, y, all: [{ x, y, v, h }] }. */
function herd(i, j) {
  const key = i * 1009 + j; let g = herds.get(key); if (g !== undefined) return g; g = null;
  const s = spot(CELL, SEED, 0.74, i, j);
  if (s) {
    const [x, y, h] = s, r = S.region(x, y), kind = HOME[r][Math.floor(roll(i, j, SEED + 1) * HOME[r].length)], k = KIND[kind], n = k.n[0] + Math.floor(h * (k.n[1] - k.n[0] + 1)), all = [];
    if (![...S.ODD, S.VALVE, S.NAVEL].some(o => Math.abs(o.x - x) < 480 && Math.abs(o.y - y) < 330) && Math.hypot(x - S.PAD.x, y - S.PAD.y) > 460 && Math.hypot(x - S.PAD.x, y - S.PAD.down) > 460 && x > 200 && y > 200 && x < S.MW - 200 && y < S.MH - 200) {
      if (k.file) { if ([0, 1, 2, 3, 4, 5, 6, 7].every(q => free(...ringAt(x, y, q / 8)))) for (let q = 0; q < n; q++) all.push({ x, y, v: q % 3, h: q }); } // they go round in single file
      else for (let q = 0; q < n * 3 && all.length < n; q++) { const a = roll(i + q * 7, j, SEED + 2) * 6.28, d = Math.sqrt(roll(i, j + q * 5, SEED + 3)) * k.wide, X = x + Math.cos(a) * d * 1.25, Y = y + Math.sin(a) * d * 0.72; if (free(X, Y) && all.every(o => Math.abs(o.x - X) > k.w * 1.5 || Math.abs(o.y - Y) > 26)) all.push({ x: X, y: Y, v: Math.floor(roll(i + q, j, SEED + 4) * 3), h: roll(i, j + q, SEED + 5) }); }
    }
    if (all.length > 1) g = { kind, x, y, all };
  }
  if (herds.size > 2000) herds.clear(); herds.set(key, g); return g;
}
const ringAt = (x, y, t) => { const a = mod(t, 1) * Math.PI * 2; return [x + Math.cos(a) * 190 + Math.sin(a * 2) * 26, y + Math.sin(a) * 92 + Math.cos(a * 3) * 14]; };
/** Everything small and alive near the view, to be drawn in turn with whoever stands about. */
export function standingLife(ctx, cx, cy, clock, viewer, keep) {
  const out = [], beat = clock % 130 < 34 || (clock % 130 > 40 && clock % 130 < 60);
  for (let j = Math.floor((cy - 300) / CELL); j <= Math.floor((cy + H + 360) / CELL); j++) for (let i = Math.floor((cx - 340) / CELL); i <= Math.floor((cx + W + 340) / CELL); i++) {
    const g = herd(i, j); if (!g) continue; const k = KIND[g.kind];
    g.all.forEach((o, n) => {
      let { x, y } = o, face = 1, f = 0; const v = o.v, t = clock * (k.speed ?? 0) + o.h * 40;
      if (k.file) { const at = clock * k.speed / 880 - n * 0.085; [x, y] = ringAt(g.x, g.y, at); face = ringAt(g.x, g.y, at + 0.01)[0] >= x ? 1 : -1; f = Math.floor(clock / 9 + n) % 4; }
      if (k.roam) { x += Math.sin(t) * k.roam; y += Math.sin(t * 0.73 + n) * k.roam * 0.4; face = Math.cos(t) >= 0 ? 1 : -1; }
      let d = viewer ? Math.hypot(x - viewer.x, y - viewer.y) : 9999;
      if (g.kind === 'freckle') { f = 2; if (d < 210) { const p = (210 - d) * 1.1, dx = (x - viewer.x) / (d || 1), dy = (y - viewer.y) / (d || 1); x += dx * p; y += dy * p * 0.7; f = Math.floor(clock / 3 + n) % 2; face = dx < 0 ? -1 : 1; } }
      else if ((g.kind === 'stitcher' || g.kind === 'louse') && d < 130) { const p = (130 - d) * 0.8; x += (x - viewer.x) / (d || 1) * p; y += (y - viewer.y) / (d || 1) * p * 0.7; }
      const at = keep ? keep.out(x, y, 24, 40) : { x, y }; if (!at) return; ({ x, y } = at);
      if (x < cx - 110 || x > cx + W + 110 || y < cy - 10 || y > cy + H + 200) return;
      const to = viewer && d < 420 ? Math.sign(Math.round((viewer.x - x) / 60)) : Math.round(Math.sin(clock * 0.012 + o.h * 9));
      const p = g.kind === 'finger' ? finger(v, d < 96 ? 0 : to, d < 96 ? 0 : 1) : g.kind === 'worm' ? worm(v, Math.round(Math.sin(clock * 0.02 + o.h * 9)), beat ? 1 : 0) : g.kind === 'limpet' ? limpet(v, d > 150 && Math.sin(clock * 0.006 + o.h * 20) > 0 ? 1 : 0)
        : g.kind === 'mite' ? mite(v, f) : g.kind === 'louse' ? louse(v, Math.floor(clock / 10 + n) % 2) : g.kind === 'freckle' ? freckle(v, f) : g.kind === 'downy' ? downy(v, d < 170 ? 1 : 0) : g.kind === 'crab' ? crab(v, d < 150 ? 2 : Math.floor(clock / 8 + n) % 2) : stitcher(v, Math.floor(clock / 14 + n * 1.7) % 4);
      out.push({ id: `life ${i},${j},${n}`, y, draw() { if (!k.still && f !== 2) { ctx.fillStyle = 'rgba(70,26,44,0.28)'; ctx.fillRect(Math.round((x - k.w) / 3) * 3 - cx, Math.round((y - 2) / 3) * 3 - cy, k.w * 2, 6); ctx.fillRect(Math.round((x - k.w + 9) / 3) * 3 - cx, Math.round((y + 4) / 3) * 3 - cy, k.w * 2 - 18, 3); } stamp(ctx, p, x, y + 6, cx, cy, P, face < 0); } });
    });
  }
  return out;
}
void [sunk, hash];
