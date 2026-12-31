// The nine oddities lost in the skin of Derma, the pressure valve and the navel. 4 pixels a dot; what lies flat is
// painted with the ground, what stands is drawn in its turn.

import * as K from './dots.js';
import * as S from '../sim/derma.js';
import { RAMP } from './dermaskin.js';
import { body, crease, flat, shaft, strand, collar, HAIR } from './dermaflora.js';

const { picture, stamp, tone, mix, hash, noise, raw, rect, lump, inPoly } = K;
const clamp = v => (v < 0 ? 0 : v > 8 ? 8 : v), mod = (a, b) => a - Math.floor(a / b) * b;
const kept = (key, w, h, f) => () => picture(`derma odd ${key}`, w, h, () => { K.rough(0); f(w >> 1, h >> 1, h); });
/** Every dot of the picture through f(i, j) with (0, 0) in the middle: a colour or nothing. */
const each = (x, y, f) => { for (let j = -y; j < y; j++) for (let i = -x; i < x; i++) { const c = f(i, j); if (c) raw(x + i, y + j, c); } };
const FAIR = RAMP[S.FAIR], RED = RAMP[9], BRASS = ['#402a22', '#6e4a2a', '#9a6e34', '#c4944a', '#dcb260', '#eecb80', '#fae4a8', '#fff4d0', '#ffffff'];

const dimple = kept('whorl', 34, 24, (x, y) => each(x, y, (i, j) => { const e = Math.hypot(i / 14, j / 9.5), l = i / 14 * 0.5 + j / 9.5 * 0.86; return e > 1 ? null : RAMP[2][e < 0.35 ? 0 : clamp(3 + Math.round(l * 3.4) - (e < 0.6 ? 1 : 0))]; }));

/** Blue ink gone soft in the skin: an anchor, a rope, and a name nobody can read. */
const ink = k => mix(FAIR[5], '#203c78', k);
const anchor = kept('anchor', 100, 124, (x, y) => each(x, y, (i, j) => {
  const wob = (noise(i + 60, j + 70, 9, 3) - 0.5) * 2.4, a = i + wob, b = j + wob * 0.6, thin = noise(i + 60, j + 70, 6, 5) > 0.68 ? -0.17 : 0;
  const y0 = 3 + Math.sin(a * 0.09) * 3.4, on = Math.abs(a) < 41 && b > y0 && b < y0 + 14, tail = Math.abs(a) >= 36 && Math.abs(a) < 47 && b > y0 + 6 && b < y0 + 19 && !(Math.abs(a) > 42 && Math.abs(b - y0 - 12.5) < (Math.abs(a) - 42) * 0.8);
  if (on) { // the ribbon over it
    const rim = Math.abs(a) > 39.4 || b < y0 + 1.5 || b > y0 + 12.4; if (rim) return ink(0.74 + thin); const k = Math.floor((a + 34) / 7), u = mod(a + 34, 7), v = b - y0; if (Math.abs(a) > 33) return ink(0.12);
    const h = hash(k, 5, 1); return (u < 1.4 && v > 3 + h * 2 && v < 11) || (u >= 1.4 && u < 5 && Math.abs(v - (h < 0.5 ? 4 + u * 0.8 : 10 - u * h * 2)) < 0.9) || (h > 0.6 && u > 3.6 && u < 5 && v > 5 && v < 11) ? ink(0.66 + thin) : ink(0.1);
  }
  if (tail) return ink(Math.abs(b - y0 - 12.5) > 5 || Math.abs(a) > 45.6 || Math.abs(a) < 37.4 ? 0.74 + thin : 0.3);
  const rope = Math.abs(a - 10 * Math.sin(b * 0.15 + 0.6)), wound = b > -22 && b < 42;
  if (wound && rope < 2.6 && Math.cos(b * 0.15 + 0.6) > -0.2) return ink(rope > 1.7 ? 0.78 + thin : mod(a + b, 4) < 1.4 ? 0.62 : 0.24);
  const ring = Math.abs(Math.hypot(a, b + 47) - 8.4), arc = Math.abs(Math.hypot(a, b - 8) - 32), fl = inPoly([[-41, 22], [-19, 21], [-31, 38]], a, b) || inPoly([[41, 22], [19, 21], [31, 38]], a, b);
  const d = Math.min(ring - 2.6, Math.max(Math.abs(a) - 3.6, Math.abs(b - 1) - 39), Math.max(Math.abs(b + 28) - 2.8, Math.abs(a) - 21), Math.hypot(Math.abs(a) - 22, b + 28) - 4.4, b > 22 ? arc - 3.6 : 9, inPoly([[-8, 38], [8, 38], [0, 51]], a, b) ? -2 : 9, fl ? -1.6 : 9);
  if (d > 0) return d < 1.6 && noise(i + 9, j + 9, 4, 8) > 0.6 ? ink(0.2) : null; return ink((d > -1.2 ? 0.78 : a > 0 && mod(i + j, 3) < 1 ? 0.66 : 0.5) + thin);
}));

const PEARL = ['#3c3450', '#6a6282', '#948cac', '#b6b0c8', '#ccc6d6', '#dcd6e0', '#e8e4ea', '#f4f1f2', '#ffffff'];
/** A shirt button as wide as a pond, with the thread still in it. */
const button = kept('button', 104, 88, (x, y) => {
  each(x, y, (i, j) => { const e = (u, v) => Math.abs(u / 43) ** 2.3 + Math.abs(v / 32) ** 2.3; if (e(i, j) > 1) { for (let k = 1; k <= 7; k++) if (e(i, j - k) <= 1) return PEARL[k === 7 ? 0 : i < -12 ? 4 : i < 14 ? 3 : 2]; return e(i - 5, j - 9) <= 1 ? mix(FAIR[2], '#4a2c40', 0.2) : null; }
    const q = e(i, j), l = i / 43 * 0.5 + j / 32 * 0.86, sheen = noise(i + 70, j + 70, 17, 4); let c = q > 0.9 ? (l < 0 ? 8 : 4) : q > 0.6 ? (l < -0.3 ? 7 : l < 0.2 ? 6 : 5) : q > 0.5 ? (l < 0 ? 3 : 7) : l < -0.15 ? 4 : l < 0.2 ? 5 : 6;
    const p = PEARL[c]; return q > 0.94 && l > 0.2 ? PEARL[3] : sheen > 0.62 ? mix(p, '#a8d0d8', 0.3) : sheen < 0.36 ? mix(p, '#e0a8c8', 0.26) : p; });
  for (const [hx, hy] of [[-11, -8], [11, -8], [-11, 8], [11, 8]]) for (let j = -5; j <= 5; j++) for (let i = -6; i <= 6; i++) { const e = Math.abs(i / 6) ** 2.6 + Math.abs(j / 5) ** 2.6; if (e <= 1) raw(x + hx + i, y + hy + j, e > 0.6 && i + j > 0 ? PEARL[8] : e > 0.6 ? PEARL[1] : '#4a2434'); }
  const line = (a, b, q) => { const p = []; for (let i = 0; i <= 60; i++) { const t = i / 60; p.push([x + a[0] + (b[0] - a[0]) * t, y + a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * q, 2.1]); } shaft(p, '#4e868a', { ply: 1 }); };
  line([-11, 8], [11, -8], -3); line([11, 8], [44, 30], 5); line([44, 30], [49, 20], 3);
});

/** A scar with teeth, half undone, and dark warm depth in the gap. */
const zipAt = s => kept(`zip ${s}`, 176, 72, (x, y) => { // s of 8: how far it has been pulled shut
  const go = Math.round(s * 69 / 8);
  const gap = i => (i < 8 + go ? 0 : i > 66 ? Math.max(0, 15 - (i - 66) * 1.4) : Math.min(15, (i - 8 - go) * 0.36)), mid = i => Math.sin(i * 0.045) * 3;
  each(x, y, (i, j) => {
    const g = gap(i), v = j - mid(i), a = Math.abs(v), end = Math.abs(i) > 74 ? (Math.abs(i) - 74) * 1.5 : 0, w = g + 13 - end + (noise(i + 99, j + 99, 7, 6) - 0.5) * 3; if (w < 0 || a > w + 4) return null;
    if (a < g - 1) return a < g * 0.45 ? '#2a0c18' : v < 0 ? '#3e1220' : '#6a2432';
    if (a > w) return v > 0 ? (a < w + 2 ? RED[1] : RED[3]) : mod(i + 200, 11) < 1 ? RED[2] : null;
    const d = a - g, up = v < 0; return RED[clamp(5 + (up ? (d > 9 ? 2 : d > 6 ? 1 : d > 3 ? 0 : -1) : d > 10 ? -3 : d > 7 ? -1 : d > 3 ? 1 : 2) + (mod(i + 200 + Math.floor(d), 11) < 1 && d > 7 ? -2 : 0))];
  });
  for (let k = -11; k <= 9; k++) for (const s of [-1, 1]) { // the teeth, meeting on the left, apart on the right
    const i = k * 7 + (s > 0 ? 3 : 0), g = gap(i), c = Math.round(mid(i)), top = g < 1.5 ? (s < 0 ? -5 : -2) : s < 0 ? -Math.round(g) - 4 : Math.round(g) - 3; if (Math.abs(i) > 74) continue;
    for (let b = 0; b < 8; b++) for (let a = 0; a < 5; a++) raw(x + i + a, y + c + top + b, a === 0 && b < 7 ? BRASS[5] : a === 4 || b === 7 ? BRASS[0] : b < 2 ? BRASS[6] : b < 5 ? BRASS[4] : BRASS[3]);
  }
  const X = x + 3 + go, Y = y + Math.round(mid(5 + go)); // the slider and its tab
  for (let b = -10; b <= 10; b++) for (let a = -8; a <= 9; a++) { const w = 9 - (a < 0 ? 0 : a * 0.2); if (Math.abs(b) > w) continue; raw(X + a, Y + b, Math.abs(b) > w - 1 || a === -8 || a === 9 ? BRASS[0] : b < -6 ? BRASS[7] : a < -4 ? BRASS[6] : b > 5 ? BRASS[2] : Math.abs(b) < 3 ? BRASS[2] : BRASS[4]); }
  for (let b = -5; b <= 5; b++) for (let a = -30; a <= -4; a++) { const X2 = X + a, Y2 = Y + b + Math.round((-4 - a) * 0.34); if (a > -26 && a < -19 && Math.abs(b) < 2) { raw(X2, Y2, RED[4]); continue; } raw(X2, Y2, Math.abs(b) === 5 || a === -30 ? BRASS[0] : b < -2 ? BRASS[7] : b < 2 ? BRASS[5] : BRASS[3]); }
});

/** A long cut, sewn shut with neat black knots. */
const cut = kept('cut', 176, 64, (x, y) => {
  const mid = i => Math.sin(i * 0.05 + 0.6) * 5;
  each(x, y, (i, j) => {
    const v = j - mid(i), a = Math.abs(v), t = 1 - Math.abs(i / 76) ** 3; if (t <= 0) return null; const n = (noise(i + 99, j + 99, 9, 6) - 0.5) * 6, w = 8 * t;
    if (a < 1.6 * t) return v < 0 ? '#2a0c18' : '#5a1f34'; if (a < w) return v < 0 ? RED[a < 3.4 ? 4 : a < 6 ? 7 : 6] : RED[a < 2.8 ? 7 : a < 5 ? 5 : 3]; if (a < w + 1.4) return v > 0 ? RED[1] : RED[3]; return a < w + 9 * t + n ? (a < w + 4 * t + n ? RED[5] : mix(RED[6], FAIR[5], 0.5)) : null;
  });
  for (let k = -3; k <= 3; k++) {
    const i = k * 21, c = Math.round(mid(i)), s = k % 2 ? 1 : -1, p = []; for (let q = -13; q <= 13; q++) p.push([x + i + q * 0.22, y + c + q, 1.7]);
    shaft(p, '#453a54', { ply: 1 }); for (const e of [-14, 14]) rect(x + i + Math.round(e * 0.22) - 2, y + c + e - 1, 4, 2, RED[0]);
    const X = x + i + s * 2, Y = y + c - 9; for (const [dx, dy] of [[-1, -1], [1, -0.7]]) { const q = []; for (let m = 0; m <= 6; m++) q.push([X + dx * m, Y + dy * m + m * m * 0.06, 1.2]); shaft(q, '#54466a', { plain: 1 }); } rect(X - 3, Y - 2, 6, 5, '#1e1626'); rect(X - 2, Y - 1, 4, 3, '#54466a'); rect(X - 2, Y - 1, 2, 1, '#8a7ca4');
  }
});

/** Seven freckles in the shape of a ladle, with smaller ones strung between. */
const STARS = [[-60, -15], [-35, -23], [-10, -18], [12, -10], [22, 13], [52, 15], [55, -10]];
const ladle = kept('ladle', 156, 80, (x, y) => {
  const F = RAMP[S.FRECKLED], line = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]];
  for (const [a, b] of line) for (let k = 1; k < 5; k++) { const t = k / 5, i = STARS[a][0] + (STARS[b][0] - STARS[a][0]) * t, j = STARS[a][1] + (STARS[b][1] - STARS[a][1]) * t + Math.sin(k * 3) * 1.2; rect(x + i - 1, y + j, 4, 2, F[2]); rect(x + i, y + j - 1, 2, 4, F[2]); }
  STARS.forEach(([i, j], k) => {
    const r = 9 + k * 3 % 4; lump(x + i, y + j, r + 4, (r + 4) * 0.78, F[7], (a, b) => ((a - x - i) * 0.5 + b - y - j < 0 ? F[7] : F[6]), { bare: true, light: 0, shade: 0, n: 2.5, ph: k });
    lump(x + i, y + j, r, r * 0.78, F[1], body(['#24141c', '#2e1a20', '#3a2026', '#48282a', '#54302e', '#603834', '#6e443c', '#845646', '#a07058'], x + i, y + j, r, r * 0.78, (a, b) => (noise(a, b, 4, 5) > 0.68 ? 1 : 0)), { ...flat, edge: '#24141c', n: 2.5, ph: k });
  });
});

const PLASTER = ['#6e4632', '#9c6a48', '#c08c62', '#d6a87a', '#e2b98c', '#ecc89e', '#f3d5b0', '#fae4c8', '#fff4e0'];
/** A plaster longer than a bus, one corner peeling off skin that is new and very pink. */
const plaster = kept('plaster', 148, 84, (x, y) => {
  const put = (i, j) => [i * 0.99 + j * 0.16, j * 0.99 - i * 0.16], inn = (u, v) => Math.abs(v) < 19 && Math.abs(u) < 60 && (Math.abs(u) < 46 || ((Math.abs(u) - 46) / 14) ** 2.4 + Math.abs(v / 19) ** 2.4 < 1), off = (u, v) => u - v * 0.7 > 50;
  each(x, y, (i, j) => {
    const [u, v] = put(i, j);
    if (!inn(u, v)) { if (inn(...put(i, j - 2)) && !off(...put(i, j - 2))) return PLASTER[0]; return inn(...put(i - 2, j - 5)) ? FAIR[3] : null; }
    if (off(u, v)) return u - v * 0.7 > 57 ? RED[7] : u - v * 0.7 > 52 ? RED[6] : RED[4]; // what was under it
    if (!inn(...put(i, j + 1))) return PLASTER[0];
    const edge = !inn(...put(i - 1, j - 2)); if (Math.abs(u) < 20 && Math.abs(v) < 15) { const e = Math.abs(u) > 18.6 || Math.abs(v) > 13.6; const st = Math.hypot((u - 3) / 11, (v + 1) / 8) + (noise(i + 80, j + 80, 6, 9) - 0.5) * 0.6; return e ? (u + v < 0 ? '#fffaf0' : '#b8a498') : st < 0.6 ? '#d8a08c' : st < 1 ? '#ecc8b0' : mod(i, 3) < 1 !== mod(j, 3) < 1 ? '#e6dcd0' : '#f6efe4'; }
    const hu = mod(u + 100, 8), hv = mod(v + 100 + (mod(Math.floor((u + 100) / 8), 2) ? 4 : 0), 8); if (Math.abs(v) < 16 && hu < 2 && hv < 2) return PLASTER[1]; if (Math.abs(v) < 16 && hu < 3 && hv < 3) return PLASTER[7];
    return edge ? PLASTER[8] : PLASTER[clamp(5 + (v < -8 ? 1 : v > 10 ? -1 : 0) + (noise(i + 80, j + 80, 15, 2) > 0.62 ? 1 : 0) + (Math.abs(u) > 20 && Math.abs(u) < 22.5 ? -1 : 0))];
  });
  const [cx, cy] = [x + 46, y - 6]; for (let k = 0; k < 24; k++) { const w = Math.round(Math.sin(k / 24 * Math.PI) * 7 + 5), X = cx - 4 + Math.round(k * 0.66), Y = cy + 17 - k; for (let a = -w; a <= 2; a++) raw(X + a, Y - Math.round((a + w) * 0.24), a === -w || a === 2 ? PLASTER[0] : a > -2 ? PLASTER[2] : a > -w * 0.6 ? '#fff7ea' : PLASTER[7]); } // the peeled end, rolled back
});

const N = S.NAVEL;
/** The navel: folds going down, one inside the other, into the dark. */
const navel = kept('navel', 148, 112, (x, y) => each(x, y, (i, j) => {
  const a = Math.atan2(j * 1.3, i), e = (Math.abs(i / 68) ** 2.3 + Math.abs(j / 50) ** 2.3) ** (1 / 2.3) + (noise(i + 90, j + 90, 20, 3) - 0.5) * 0.16, l = i * 0.42 + j * 0.9 < 0, m = mod(a * 11 / Math.PI / 2 * 2 + e * 1.6 + 40, 2) < 0.13 && e > 0.55; if (e > 1.06) return null;
  if (e > 0.94) return FAIR[(l ? 7 : 3) - (m ? 1 : 0)]; if (e > 0.86) return FAIR[(l ? 8 : 5) - (m ? 2 : 0)]; if (e > 0.76) return FAIR[(l ? 4 : 7) - (m ? 2 : 0)];
  if (e > 0.7) return RED[(l ? 2 : 7) - (m ? 1 : 0)]; if (e > 0.62) return RED[(l ? 5 : 5) - (m ? 2 : 0)]; if (e > 0.54) return RED[l ? 1 : 6]; if (e > 0.44) return l ? '#3e1426' : RED[2]; if (e > 0.32) return l ? '#2a0e1c' : '#4e1a2c'; return e > 0.18 ? '#200a16' : '#160710';
}));
const breath = kept('breath', 148, 112, (x, y) => each(x, y, (i, j) => { const e = (Math.abs(i / 68) ** 2.3 + Math.abs(j / 50) ** 2.3) ** (1 / 2.3); return e < 0.18 ? '#ffe0b0' : e < 0.32 ? '#ff9a78' : e < 0.46 ? '#d85a5c' : null; }));

const dent = kept('dent', 72, 34, (x, y) => each(x, y, (i, j) => { const e = Math.abs(i / 34) ** 2.5 + Math.abs(j / 15) ** 2.5, l = i / 34 * 0.5 + j / 15 * 0.86, R = RAMP[S.region(S.ODD[6].x, S.ODD[6].y)]; return e > 1 ? null : R[e > 0.8 ? (l < 0 ? 3 : 7) : e > 0.5 ? (l < 0 ? 2 : 6) : 3]; }));
const TOOTH = ['#5a4a58', '#8a7a80', '#b4a49c', '#d2c6b4', '#e4dbc8', '#efe9da', '#f7f3e8', '#fffdf6', '#ffffff'];
/** One loose tooth, lying where it fell. */
const tooth = kept('tooth', 60, 64, (x, y, h) => {
  const b = h - 5, P = (u, v) => [x + u * 0.96 + v * 0.22, b - 24 + v * 0.96 - u * 0.2], out = [[-17, -22], [-8, -26], [-1, -22], [7, -26], [17, -21], [19, -8], [15, 3], [14, 14], [9, 24], [5, 22], [4, 11], [0, 6], [-4, 11], [-7, 22], [-12, 23], [-15, 12], [-16, 2], [-19, -8]].map(([u, v]) => P(u, v));
  K.poly(out, TOOTH[5], (i, j) => { const u = (i - x) * 0.96 - (j - b + 24) * 0.2, v = (j - b + 24) * 0.96 + (i - x) * 0.2, l = u / 19 * 0.6 + v / 26 * 0.7, gum = v > 1 + Math.sin(u * 0.4) * 1.6; let c = 5 + (l < -0.6 ? 2 : l < -0.25 ? 1 : l < 0.2 ? 0 : l < 0.5 ? -1 : -2); if (Math.abs(v + 21 + Math.abs(mod(u + 40, 16) - 8) * 0.3) < 1) c -= 1; if (Math.abs(u) < 1 && v > -20 && v < -12) c -= 2; return gum ? mix(TOOTH[clamp(c - 1)], '#d8a070', v > 14 ? 0.5 : 0.32) : TOOTH[clamp(c)]; }, { ...flat, edge: TOOTH[0], rag: 0.1 });
  rect(x - 14, b - 40, 3, 7, '#ffffff'); rect(x - 11, b - 42, 5, 2, '#ffffff');
});
/** A gold ring slipped down one giant hair. */
const ring = kept('ring', 150, 172, (x, y, h) => {
  const R = RAMP[S.region(S.ODD[8].x, S.ODD[8].y)], col = HAIR[1][2], b = h - 4, q = x - 20;
  collar(R, q, b, 9, (X, Y) => {
    const p = strand(X, Y, 150, 8.6, 62, 0.16), c = p.find(o => o[1] < Y - 52), cx = Math.round(c[0]) + 2, cy = Math.round(c[1]);
    const half = (i, s) => cy + Math.round(s * 6 * Math.sqrt(Math.max(0, 1 - (i / 19) ** 2)) + i * 0.16);
    for (let i = -19; i <= 19; i++) { const t = half(i, -1); for (let k = 0; k < 11; k++) raw(cx + i, t + k, k === 0 || Math.abs(i) > 18 ? BRASS[0] : k === 1 ? BRASS[5] : BRASS[i < 0 ? 1 : 2]); }
    shaft(p, col);
    for (let i = -20; i <= 20; i++) { const t = half(i, 1), u = i / 20; for (let k = -1; k <= 11; k++) { const c2 = Math.abs(i) > 19 || k === -1 || k === 11 ? 0 : k === 0 ? 7 : k > 9 ? 2 : u < -0.75 ? 4 : u < -0.42 ? 8 : u < -0.1 ? 6 : u < 0.3 ? 5 : u < 0.62 ? 4 : u < 0.76 ? 7 : 3; raw(cx + i, t + k, BRASS[k > 3 && k < 8 && Math.abs(i) < 14 && hash(Math.floor((i + 40) / 4), 2, 5) < 0.8 && mod(i + 40, 4) < 2 && (k + Math.floor((i + 40) / 4)) % 3 ? Math.max(0, c2 - 3) : c2]); } }
  });
});

const IRON = ['#241a24', '#42303a', '#66463e', '#8a5a44', '#a4704e', '#b98a62', '#cda47c', '#e2c4a0', '#f6e4cc'], PAINT = ['#12303c', '#1e4a54', '#2e6668', '#43827e', '#569692', '#6caaa2', '#8ac0b4', '#b8dccc', '#ecfaee'];
/** The pressure valve: an old iron neck in swollen skin, and a wheel with most of its paint. */
const valve = on => kept(`valve ${on}`, 72, 76, (x, y, h) => {
  const b = h - 4, R = on ? FAIR : RED, bolts = (yy, n, r) => { for (let k = 0; k < n; k++) { const i = Math.round((k / (n - 1) * 2 - 1) * r), Y = yy + Math.round(3.4 * Math.sqrt(1 - (i / (r + 2)) ** 2)); rect(x + i - 2, Y - 2, 4, 4, IRON[0]); rect(x + i - 1, Y - 1, 2, 2, IRON[6]); raw(x + i - 1, Y - 1, IRON[8]); } };
  lump(x, b - 8, 30, 10, R[5], body(R, x, b - 8, 30, 10, crease), { ...flat, edge: R[0], ph: 1 }); lump(x + 1, b - 13, 21, 8, R[5], body(R, x + 1, b - 13, 21, 8, crease), { ...flat, edge: R[1], ph: 3 });
  const pipe = (y0, y1, r) => { for (let j = y0; j <= y1; j++) for (let i = -r - 1; i <= r + 1; i++) { const Y = j + Math.round(3 * Math.sqrt(Math.max(0, 1 - (i / (r + 1)) ** 2))), u = i / r, rust = noise(i + 40, j + 40, 7, 4); raw(x + i, Y, Math.abs(i) > r ? IRON[0] : IRON[clamp((u < -0.6 ? 6 : u < -0.2 ? 5 : u < 0.3 ? 4 : u < 0.7 ? 3 : 2) + (rust > 0.62 ? 1 : rust < 0.34 ? -1 : 0))]); } };
  pipe(b - 32, b - 15, 11); pipe(b - 37, b - 32, 16); for (let i = -16; i <= 16; i++) for (let j = -3; j <= 3; j++) if ((i / 17) ** 2 + (j / 3.6) ** 2 <= 1) raw(x + i, b - 38 + j, IRON[i + j * 3 < -4 ? 7 : 6]); bolts(b - 36, 5, 13); pipe(b - 53, b - 40, 4);
  for (let i = -11; i <= 11; i++) if (Math.abs(i) > 9) for (let j = b - 28; j < b - 18; j += 5) raw(x + i, j, IRON[1]);
  const cy = b - 56, turn = on ? 0.62 : 0; // the wheel, seen from above at a slant
  for (let j = -18; j <= 22; j++) for (let i = -28; i <= 28; i++) {
    const at = (p, q) => { const r = Math.hypot(p / 25, q / 14.5), a = Math.atan2(q / 14.5, p / 25) + turn, w = Math.abs(mod(a, Math.PI * 2 / 5) - Math.PI / 5) * r; return r <= 1 && (r > 0.78 || r < 0.24 || w < 0.1); };
    if (at(i, j)) { const r = Math.hypot(i / 25, j / 14.5), chip = noise(i + 50, j + 50, 5, 6) > 0.7; raw(x + i, cy + j, (chip ? IRON : PAINT)[!at(i - 1, j - 1) ? 7 : r < 0.24 ? 6 : r > 0.9 ? (i + j * 2 < 0 ? 6 : 4) : 5]); } else { let d = 0; for (let k = 1; k <= 4; k++) if (at(i, j - k)) { d = k; break; } if (d) raw(x + i, cy + j, d === 4 ? PAINT[0] : PAINT[d === 1 ? 3 : 2]); else if (at(i, j + 1) || at(i + 1, j) || at(i - 1, j)) raw(x + i, cy + j, PAINT[0]); }
  }
  rect(x - 2, cy - 4, 4, 3, IRON[7]);
});
const SHUT = valve(false), OPEN = valve(true);

const FLAT = [dimple, anchor, button, () => zipAt(0), cut, ladle, dent, plaster, null];
const near = (o, cx, cy, m = 420) => o.x > cx - m && o.x < cx + 960 + m && o.y > cy - m && o.y < cy + 640 + m;
const mid = (ctx, c, x, y, cx, cy) => stamp(ctx, c, x, y + c.height * 2, cx, cy);
/** What lies flat in the skin. */
export function paintOdd(ctx, ws, cx, cy, clock) {
  S.ODD.forEach((o, i) => { if (near(o, cx, cy) && FLAT[i]) mid(ctx, (i === 3 ? zipAt(ws.tale?.shut[3] ? 8 : Math.floor((ws.tale?.zip ?? 0) * 8)) : FLAT[i])(), o.x, o.y + (i === 6 ? -8 : 0), cx, cy); });
  if (near(N, cx, cy) && !ws.worm) { mid(ctx, navel(), N.x, N.y, cx, cy); if (ws.listened) { const k = Math.round((Math.sin(clock * 0.045) * 0.5 + 0.5) * 4) / 4; ctx.globalAlpha = 0.25 + k * 0.45; mid(ctx, breath(), N.x, N.y, cx, cy); ctx.globalAlpha = 1; } }
  // the zipper leaks warm air
  const Z = S.ODD[3]; if (near(Z, cx, cy) && !ws.tale?.shut[3]) puffs(ctx, Z.x + 200 - cx, Z.y - 20 - cy, clock, 3, 110, 60);
}
function puffs(ctx, x, y, clock, n, wide, rise) { ctx.fillStyle = '#fbe6da'; for (let k = 0; k < n; k++) { const u = mod(clock * 0.7 + k * 97, 90) / 90, s = 8 + Math.floor(u * 4) * 4; ctx.globalAlpha = u < 0.6 ? 0.42 : 0.2; ctx.fillRect(Math.round((x + (hash(k, Math.floor((clock * 0.7 + k * 97) / 90), 5) - 0.5) * wide + Math.sin(u * 5 + k) * 8) / 4) * 4, Math.round((y - u * rise) / 4) * 4, s, s - 4); } ctx.globalAlpha = 1; }
/** Glints round an oddity nobody has looked at yet. */
function glints(ctx, i, x, y, clock) { ctx.fillStyle = '#fff6d8'; const W = [70, 170, 170, 260, 260, 250, 90, 230, 60][i], H = [44, 190, 130, 60, 60, 90, 150, 90, 260][i]; for (let k = 0; k < 4; k++) { const t = mod(clock + k * 31 + i * 13, 124), n = Math.floor((clock + k * 31 + i * 13) / 124); if (t > 26) continue; const s = t < 7 ? 0 : t < 19 ? 1 : 0, X = Math.round((x + (hash(k, n, 7) * 2 - 1) * W) / 4) * 4, Y = Math.round((y + (i === 6 || i === 8 ? -hash(k, n, 8) * H : (hash(k, n, 8) * 2 - 1) * H)) / 4) * 4; ctx.fillRect(X, Y, 4, 4); if (s) { ctx.fillRect(X - 4, Y, 12, 4); ctx.fillRect(X, Y - 4, 4, 12); } } }
/** What stands: the tooth, the hair with the ring, the valve; and the glints over what is still to be found. */
export function standingOdd(ctx, ws, cx, cy, clock) {
  const out = []; for (const [i, pic, id] of [[6, tooth, 'oddity 6'], [8, ring, 'oddity 8']]) { const o = S.ODD[i]; if (o.x > cx - 320 && o.x < cx + 1280 && o.y > cy - 30 && o.y < cy + 1300) out.push({ id, y: o.y, draw: () => stamp(ctx, pic(), o.x, o.y + 12, cx, cy) }); }
  const V = S.VALVE; if (near(V, cx, cy, 340)) out.push({ id: 'valve', y: V.y, draw: () => { stamp(ctx, (ws.valve ? OPEN : SHUT)(), V.x, V.y + 12, cx, cy); if (!ws.valve) puffs(ctx, V.x - cx, V.y - 60 - cy, clock * 2.2, 5, 90, 130); } });
  S.ODD.forEach((o, i) => { if (!ws.odd[i] && near(o, cx, cy, 60)) out.push({ y: o.y + 60, draw: () => glints(ctx, i, o.x - cx, o.y - cy, clock) }); });
  return out;
}
void tone;
