// Flesheng: the small life and the Wrangler, and the mouths in the ground. Pictures only, 3 pixels a dot for what walks
// and 4 for the ground, each painted once and kept. (The shoks have files of their own.)

import * as K from './dots.js';
import { part, poly, bar, lump } from './fleshflora.js';

const { tone, hash, dot, rect, line, picture } = K;
const EDGE = '#3a1430';

// ---- the mite: an open crook of shell round a bead of hot blood, one horn longer than the other, on five hooks; seen from above
const TINT = { wild: { b: '#7a1c3a', c: '#b03a58', d: '#d46478', f: '#e8963a', g: '#ffd27a', a: '#5a1834', e: '#e8c8b8', l: '#5a1834' }, tame: { b: '#8a4a5c', c: '#c88088', d: '#e8b0a8', f: '#e8963a', g: '#ffe09a', a: '#6a3048', e: '#f4e0d0', l: '#6a3048' }, friend: { b: '#96602c', c: '#d8a04c', d: '#f4cc7c', f: '#fff0b0', g: '#ffffff', a: '#6a3c24', e: '#fff0d0', l: '#6a3c24' } };
const CROOK = [[-2.6, -7.2], [-3.6, -4.6], [-5, -1.6], [-4.8, 1.8], [-2.2, 4.6], [1.4, 4.8], [4.4, 2.6], [5, -0.6], [3.2, -3.4], [1.6, -2.6], [2, 0], [0.6, 1.6], [-1.4, 1.4], [-2.2, -0.8], [-1.4, -3.6]];
const LEGS = [-2.75, -3.75, 1.75, 0.62, -0.28]; // round from the right, clockwise, none across from another
/** One of its steps, turned to one of eight headings, on the dots whichever way it faces. */
export const mite = (step, eighth, kind) => picture(`flesh mite ${step} ${eighth} ${kind}`, 21, 21, () => {
  const p = TINT[kind], h = eighth * Math.PI / 4, c = Math.cos(h), s = Math.sin(h), turn = (u, v) => [10 + u * c - v * s, 10 + u * s + v * c];
  LEGS.forEach((t, i) => { // each hook: out, and bent at the end
    const a = t + ((step + i) % 2 ? 0.2 : -0.2), from = turn(Math.cos(t) * 3.6, Math.sin(t) * 3.6), knee = turn(Math.cos(a) * 7, Math.sin(a) * 7), tip = turn(Math.cos(a + 0.34) * 8.2, Math.sin(a + 0.34) * 8.2);
    for (const [x, y] of [knee, tip]) for (const [i2, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) dot(Math.round(x) + i2, Math.round(y) + j, EDGE);
    line(Math.round(from[0]), Math.round(from[1]), Math.round(knee[0]), Math.round(knee[1]), p.l); line(Math.round(knee[0]), Math.round(knee[1]), Math.round(tip[0]), Math.round(tip[1]), p.e); dot(Math.round(knee[0]), Math.round(knee[1]), p.c);
  });
  const g = [], inside = (x, y) => K.inPoly(CROOK, (x - 10) * c + (y - 10) * s, -(x - 10) * s + (y - 10) * c);
  for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) if (inside(x, y)) g.push([x, y]);
  for (const [x, y] of g) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!inside(x + i, y + j)) dot(x + i, y + j, EDGE);
  for (const [x, y] of g) {
    const u = (x - 10) * c + (y - 10) * s, v = -(x - 10) * s + (y - 10) * c, seam = Math.abs(((Math.atan2(v, u) * 2.3 + 20) % 1)) < 0.2;
    dot(x, y, !inside(x - 1, y - 1) ? p.d : !inside(x + 1, y + 1) ? p.b : v < -5 ? p.e : seam ? p.b : p.c);
  }
  const [bx, by] = turn(0.2, -0.4).map(Math.round); // the bead it holds
  for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) dot(bx + i - 0, by + j - 0, p.f);
  dot(bx, by, p.g);
});
export const curled = kind => picture(`flesh ball ${kind}`, 17, 16, () => {
  const p = TINT[kind], E = { rag: 0, edge: EDGE };
  bar([[11, 5, 1.4], [13, 2, 0.8], [15.5, 2.5, 0.4]], p.e, null, E); // the long horn is left sticking out
  poly([[3, 6], [6, 3], [11, 4], [14, 8], [13, 12], [9, 14], [4, 13], [2, 10]], p.c, (x, y, c) => ((x + y * 2) % 6 === 0 ? tone(c, -0.36) : c), E);
  line(5, 7, 9, 6, p.b); line(9, 6, 11, 9, p.b); line(11, 9, 9, 11, p.b); line(9, 11, 6, 10, p.b); line(6, 10, 7, 8, p.b); line(3, 12, 6, 14, p.d);
  rect(8, 8, 2, 2, p.f); dot(8, 8, p.g);
  for (const [x, y] of [[2, 13], [13, 14], [15, 9]]) dot(x, y, p.e);
});
export const treat = () => picture('flesh treat', 9, 9, () => { poly([[1, 5], [2, 3], [5, 2], [7, 4], [7, 7], [4, 8], [1, 7]], '#ecd8dc', null, { rag: 0, edge: '#5c2048' }); rect(2, 5, 2, 2, '#c02c48'); rect(5, 4, 1, 2, '#c02c48'); line(3, 2, 5, 7, '#8a4a70'); dot(2, 1, '#b87898'); dot(5, 1, '#b87898'); dot(6, 0, '#b87898'); });
/** A pest: a tick, all jaws: three fangs gaping upward round a black gullet, on three crooked legs. f is its step. */
export const pest = (f, pale, hurt) => picture(`flesh pest ${f} ${pale} ${hurt}`, 21, 17, () => {
  const c = hurt ? '#ffd8d0' : pale ? '#d8c4c4' : '#a83850', l = pale ? '#8a6c80' : '#5c1830', fang = '#f4e4cc', E = { rag: 0, edge: EDGE }, o = f % 2;
  for (const [ax, ay, kx, ky, ex, ey, k] of [[6, 11, 2, 9, 1, 15, 0], [14, 11, 18, 10, 19, 14, 1], [11, 12, 14, 14, 13, 16, 0]]) { const up = o === k ? 1 : 0; line(ax, ay, kx, ky - up, l, 2); line(kx, ky - up, ex, ey - up, l); dot(kx, ky - up, fang); }
  // the three fangs, unequal, and the far one first
  bar([[10, 8, 2.2], [11 + o, 3, 1.3], [8 + o, 1, 0.4]], c, null, E);
  poly([[3, 10], [6, 7], [13, 6], [16, 9], [14, 13], [8, 14], [4, 13]], c, (x, y, q) => ((x + y * 2) % 7 === 0 ? tone(q, -0.26) : q), E);
  poly([[6, 9], [9, 7], [13, 8], [11, 11], [8, 11]], '#2c0a1e', null, { rag: 0, edge: '#e88c98', light: 0, shade: 0 });
  bar([[5, 9, 2], [2 - o, 6, 1.2], [3 - o, 2, 0.4]], c, null, E); bar([[14, 10, 1.9], [18 + o, 10, 1.1], [19, 13 - o, 0.4]], c, null, E);
  for (const [x, y] of [[3 - o, 3], [19, 13 - o], [8 + o, 2], [7, 9], [12, 9], [9, 11]]) dot(x, y, fang);
});

// ---- the Wrangler: pale as the grove it guards, a maw with branches for a crown, on four long arms. It faces left.
const SKIN = '#dcc6c0', DIM = '#a98797';
const POSE = { walk0: { r: 0, l: 0, o: 0.45, s: 3 }, walk1: { r: 1, l: 0, o: 0.55, s: -3 }, rear: { r: 11, l: 6, o: 1, s: 0 }, lunge: { r: -9, l: -15, o: 0.9, s: 6 } };
export const wrangler = pose => picture(`flesh wrangler ${pose}`, 104, 92, () => {
  const { r, l, o, s } = POSE[pose], x = 56, b = 86, by = b - 19 - r * 0.6, ring = (u, v, c) => ((u + v) % 5 === 0 ? tone(c, -0.3) : (u + v) % 5 === 1 ? tone(c, 0.16) : c), E = { edge: EDGE, rag: 0.12 };
  const arm = (hx, hy, kx, ky, fx, fy, c) => { bar([[hx, hy, 3], [kx, ky, 2.2], [fx, fy, 1.5]], c, ring, E); lump(kx, ky, 3, 2.8, tone(c, 0.08), null, { k: 0, n: 2.4, edge: EDGE }); for (const q of [-4, -1, 3]) { line(fx, fy, fx + q, fy + 3, EDGE, 2); line(fx, fy, fx + q, fy + 2, c); } };
  arm(x + 10, by, x + 19, by - 15, x + 29 - s, b - 4, DIM); arm(x - 2, by, x - 12 + l * 0.4, by - 13, x - 17 + s + l * 0.5, b - 5, DIM);
  lump(x + 6, by, 13, 8.5, SKIN, (u, v, c) => { const m = (((u - Math.round((v - by) * 0.5)) % 5) + 5) % 5; return m === 0 ? '#9c5870' : m === 1 ? tone(c, 0.2) : c; }, { n: 2.4, k: 0.05, edge: EDGE });
  const hx = x - 8 + l, hy = by - 25 - r * 0.8; bar([[x + 1, by - 3, 5.4], [x + 4 + l * 0.2, by - 12, 4.4], [hx + 5, hy + 7, 4]], SKIN, ring, E);
  for (const [a, L, w] of [[-2.5, 13, 1], [-2.05, 18, 1.2], [-1.55, 20, 1.3], [-1.05, 18, 1.2], [-0.5, 16, 1.1], [0.1, 12, 1]]) { const c = Math.cos(a), q = Math.sin(a), mx = hx + 4 + c * L * 0.62, my = hy + q * L * 0.62; bar([[hx + 4 + c * 5, hy + q * 5, w + 0.6], [mx, my, w], [hx + 4 + c * L + q * 2, hy + q * L, 0.7]], SKIN, null, { edge: EDGE, rag: 0 }); line(mx, my, mx + Math.cos(a - 0.7) * L * 0.36, my + Math.sin(a - 0.7) * L * 0.36, SKIN); line(mx, my, mx + Math.cos(a + 0.8) * L * 0.3, my + Math.sin(a + 0.8) * L * 0.3, tone(SKIN, -0.14)); }
  lump(hx + 3, hy, 9, 9.5, SKIN, (u, v, c) => (hash(u >> 1, v >> 1, 41) > 0.85 ? '#b8708a' : c), { n: 2.3, k: 0.05, edge: EDGE });
  const h = 4 + o * 7; poly([[hx + 6, hy], [hx - 1, hy - h * 0.8], [hx - 9, hy - h], [hx - 6, hy], [hx - 9, hy + h], [hx - 1, hy + h * 0.8]], '#8c1434', (u, v, c) => (u > hx + 1 ? '#3c0820' : (u + v * 2) % 6 === 0 ? '#c02c48' : c), { edge: EDGE, light: 0.1, shade: 0.2 });
  for (let i = 0; i < 4; i++) for (const q of [-1, 1]) { const u = hx - 8 + i * 3, v = hy + q * h * (0.98 - i * 0.07); dot(u, v - q, '#fff4e0'); dot(u, v - q * 2, '#fff4e0'); dot(u + 1, v - q, '#e4ccb8'); }
  arm(x + 15, by + 2, x + 27, by - 9, x + 35 + s * 0.5, b - 1, SKIN); arm(x - 3, by + 2, x - 16 + l * 0.7, by - 7 - (pose === 'rear' ? 7 : 0), x - 26 - s + l, pose === 'rear' ? b - 20 : b - 1, SKIN);
});
export const gob = () => picture('flesh gob', 11, 10, () => { lump(5, 5, 3.6, 3.2, '#ece4e4', null, { n: 2.6, k: 0.08, edge: '#7a5a74' }); rect(3, 3, 2, 2, '#ffffff'); });

// ---- the mouths in the ground
/** The hole the Wrangler comes out of, opened k steps of 5. */
export const hole = k => picture(`flesh hole ${k}`, 46, 26, () => { const w = 5 + k * 3.2, h = 1.6 + k * 1.7, on = e => (x, y) => (Math.abs(x - 23) / (w + e)) ** 2.4 + (Math.abs(y - 13) / (h + e * 0.7)) ** 2.4 < 1; const B = e => [23 - w - e, 13 - h - e, 23 + w + e, 13 + h + e]; part(on(3), B(3), '#e0c4cc', (x, y, c) => (Math.floor(Math.atan2(y - 13, x - 23) * 5) % 3 === 0 ? tone(c, -0.18) : c), { edge: '#6c4060' }); part(on(1), B(1), '#b8587a', null, { bare: true }); part(on(0), B(0), '#2a0820', null, { bare: true, light: 0, shade: 0 }); });
/** The raw ground closing over somebody, k steps of 8: a lip with teeth that climbs from the feet up. */
export const gulp = k => picture(`flesh gulp ${k}`, 36, 32, () => {
  const h = 3 + k * 2.9, w = 14 - k * 0.5, top = x => 28 - h * Math.sqrt(Math.max(0, 1 - ((x - 18) / (w + 2)) ** 2)) + (k < 7 ? 1.4 * Math.sin(x * 1.1) : 0);
  for (let i = -3; i <= 3; i++) { const x = 18 + i * 3.6, y = top(x); poly([[x - 1.8, y + 2], [x, y - 4 + Math.abs(i) * 0.6], [x + 1.8, y + 2]], '#f4e4d4', null, { edge: EDGE }); }
  part((x, y) => Math.abs(x - 18) < w + 2 && y > top(x) && y < 30, [18 - w - 2, 28 - h - 2, 20 + w, 30], '#ea6c90', (x, y, c) => { const m = Math.round(y - top(x)), f = ((m % 5) + 5) % 5; return f === 0 ? '#b83a66' : f === 1 ? '#ffb4c2' : f === 2 ? '#fb8ca6' : c; }, { edge: '#4a1632' });
  for (let x = 0; x < 36; x++) { if (hash(x >> 1, k, 42) > 0.4) dot(x, 29, null); dot(x, 30, null); }
});
