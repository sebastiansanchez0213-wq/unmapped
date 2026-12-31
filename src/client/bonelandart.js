// Osseon out of doors: dark dunes with old bone showing through, a teal shore, the acid, and the great bones.
// Kept quiet on purpose: wide plain sand, three tones to a thing, and little on the screen at once.

import * as O from '../sim/osseon.js';
import * as Towns from '../sim/towns.js';
import { SIZE } from '../sim/boneland.js';
import { scaled, land, picture, stamp, noise, fbm, tone, hash, bar, lump, poly, rect, line } from './dots.js';
import { calmCanvas } from './dots.js';
import { frame } from './gameart.js';
import { apart } from './apart.js';
import { floorDot } from './soulreachground.js';

// ---- the ground
// Sand, from its deepest pit to its brightest grain: dark, and every dot of it is a grain.
const SAND = ['#1a1214', '#261c1c', '#312423', '#3d2e2a', '#574338', '#87725d'], TEAL = ['#122d36', '#1a3e46', '#234e54', '#2f6062', '#4a807a', '#93c4b2'];
const WET = '#16343c', ACID = ['#0f6578', '#15798a', '#1f90a0'], BAY = ['#1f5f98', '#2672b0', '#3a86c4'], FOAM = '#a6e6d4', CHIP = ['#7d6f5c', '#9c8d75'];
const waves = (x, y, tones, s) => { const n = fbm(x * 0.55, y * 1.9, 34, s); return n > 0.62 ? tones[2] : n < 0.4 ? tones[0] : tones[1]; };
/** What lies where, in plain colours. The sand gets its grain afterwards. */
export function colour(x, y) {
  const X = x * 4 + 2, Y = y * 4 + 2, w = (noise(x, y, 11, 501) - 0.5) * 0.09, bay = Towns.bay(X, Y), sea = Math.max(O.amount(O.SEA, X, Y), bay) + w;
  if (sea >= 0.5) return sea < 0.545 ? FOAM : bay >= 0.5 ? waves(x, y, BAY, 502) : sea > 0.62 && sea < 0.65 && noise(x, y, 26, 503) > 0.5 ? tone(ACID[2], 0.3) : waves(x, y, ACID, 502);
  return O.amount(O.BLUE, X, Y) + w > 0.5 ? (sea > 0.4 ? WET : TEAL[2]) : sea > 0.4 ? SAND[1] : SAND[2];
}
/** How high the light lies on a dune, 0 to 1: a bright crest, shade under it, then a slope that slowly comes up again. */
const slope = (x, y, long, s) => { const d = fbm(x + noise(x, y, 60, s) * 30, y * 1.6, long, s + 1) * 4, t = d - Math.floor(d), much = Math.min(1, Math.max(0, (noise(x, y, 70, s + 2) - 0.34) * 4)); return 0.5 + ((t < 0.07 ? 0.86 : t < 0.55 ? 0.24 + (t - 0.07) * 0.54 : 0.5) - 0.5) * much; };
const KIND = new Map([[SAND[2], SAND], [SAND[1], SAND], [TEAL[2], TEAL], [WET, TEAL]]);
function grain(x, y, c, near) {
  const h = hash(x, y, 521); if (c === FOAM) return h < 0.16 ? '#74c3b8' : c; if (!KIND.has(c)) return c;
  const o = near(Math.floor(hash(x, y, 518) * 7) - 3, Math.floor(hash(x, y, 519) * 7) - 3); if (KIND.has(o)) c = o; // one sand frays into the other
  const P = KIND.get(c), light = slope(x, y, P === SAND ? 150 : 120, P === SAND ? 509 : 505) + (h - 0.5) * 0.34 + (hash(x >> 1, y >> 1, 522) - 0.5) * 0.2;
  let k = light < 0.38 ? 1 : light > 0.64 ? 3 : 2;
  if (noise(x, y, 46, 523) > 0.52) { const r = Math.sin(y * 0.8 + Math.sin(x * 0.07) * 2 + noise(x, y, 26, 524) * 8); if (r > 0.88 && h > 0.2) k--; else if (r < -0.9 && h > 0.4) k++; } // wind ripples, here and there
  if (h > 0.955) k++; else if (h < 0.045) k--;
  if (P === SAND) { const many = (fbm(x, y, 84, 507) - 0.66) * 0.5; if (many > 0) { if (hash(x >> 1, y, 525) < many) return CHIP[h > 0.5 ? 1 : 0]; if (hash(x >> 1, y - 1, 525) < many) return P[0]; } } // chips of old bone, each with its shadow
  if (P === SAND && y > 10399 && y < 13400 && x > 8349 && x < 13750) return floorDot(x, y, h > 0.9965 ? P[5] : P[Math.max(0, Math.min(4, k))], Math.max(0, Math.min(3, k)), h);
  if (h > 0.9965) return P[5];
  if (c === WET || c === SAND[1]) k--;
  return P[Math.max(0, Math.min(4, k))];
}
export const bareGround = land(colour, { calm: 2, keep: 70, grain });
const quiets = new Map();
/** One of the game's own pictures with the small marks taken out of it. */
export function quiet(name, r = 1, times = 2) { let c = quiets.get(name); if (c) return c; const i = frame(name, 1); if (!i) return null; c = Object.assign(document.createElement('canvas'), { width: i.width, height: i.height }); c.getContext('2d').drawImage(i, 0, 0); quiets.set(name, calmCanvas(c, r, times)); return c; }

// ---- the bones, and what grows
const BONE = '#d2c4a4', OLD = '#ad9d80', FAR = '#85765f', INK = { edge: '#30242a' }, HOLE = '#2a1e24';
/** Six pixels to a dot, like the towns, with five dots left free under the foot. (The sizes below are written at four.) */
const Q = 2 / 3, FOOT = 5;
const made = (key, w, h, paint) => { const a = Math.ceil(w * Q), b = Math.ceil(h * Q); return picture(`bone ${key}`, a, b, () => scaled(Q, () => paint((a >> 1) / Q, (b - FOOT) / Q))); };
/** Sand blown up against the foot of something. */
const drift = (x0, x1, b, high, P, s) => { for (let x = x0; x <= x1; x++) { const t = (x - x0) / (x1 - x0), h = Math.round(high * Math.sin(t * Math.PI) ** 0.6 * (0.55 + noise(x, s, 9, 511) * 0.7)); for (let v = 1; v <= h; v++) { const q = hash(x, v, s + 530); rect(x, b - v, 1, 1, P[v === h ? (q > 0.5 ? 4 : 3) : q < 0.22 ? 1 : q > 0.8 ? 3 : 2]); } } };
const MAKE = {
  ribs: v => made(`ribs ${v}`, 124, 82, (x, b) => {
    const H = v ? [32, 48, 60, 54, 38] : [44, 62, 66, 50, 30];
    H.forEach((h, i) => bar([[x - 32 + i * 19, b - 11, 2.6], [x - 25 + i * 19, b - 10 - h * 0.45, 2.4], [x - 31 + i * 19, b - 9 - h * 0.82, 1.5]], FAR, null, INK));
    for (let i = 0; i < 9; i++) lump(x - 48 + i * 12, b - 6, 5.6, 4.4, OLD, null, INK);
    H.forEach((h, i) => bar([[x - 46 + i * 20, b - 1, 4.4], [x - 55 + i * 20, b - h * 0.45, 4], [x - 50 + i * 20, b - h * 0.82, 3], [x - 37 + i * 20, b - h, 1.5]], BONE, null, INK));
    drift(x - 60, x + 58, b + 3, 7, SAND, 1);
  }),
  skull: v => made(`skull ${v}`, 86, 60, (x, b) => { // some long-headed thing, on its side in the sand
    if (v) bar([[x + 16, b - 34, 4.4], [x + 26, b - 47, 3.4], [x + 14, b - 52, 1.4]], OLD, null, INK);
    poly([[x - 36, b - 4], [x - 35, b - 14], [x - 14, b - 20], [x - 3, b - 34], [x + 13, b - 39], [x + 28, b - 31], [x + 32, b - 16], [x + 24, b - 4], [x + 8, b - 1]], BONE, null, INK);
    lump(x + 5, b - 22, 6.4, 5.6, HOLE, null, { light: 0, shade: 0, edge: OLD }); lump(x + 20, b - 20, 3.6, 5, FAR, null, { edge: OLD }); lump(x - 27, b - 12, 3, 1.8, HOLE, null, { bare: true, light: 0, shade: 0 });
    for (let i = 0; i < 6; i++) poly([[x - 34 + i * 6, b - 5], [x - 29 + i * 6, b - 5], [x - 32 + i * 6, b + 2 - (i % 2)]], '#e6dcc2', null, INK);
    drift(x - 12, x + 40, b + 3, 8, SAND, 2);
  }),
  spine: v => made(`spine ${v}`, 108, 40, (x, b) => { for (let i = 0; i < 8; i++) { const s = 1.1 - i * 0.075, u = x - 44 + i * 12.6, y = b - 3 - Math.sin(i / 7 * Math.PI) * (v ? 6 : 3); bar([[u, y - 6 * s, 3 * s], [u - 4, y - 19 * s, 1.3]], OLD, null, INK); lump(u, y - 4 * s, 5.8 * s, 5.4 * s, BONE, null, INK); } drift(x - 52, x + 52, b + 3, 5, SAND, 3); }),
  tree: v => made(`tree ${v}`, 66, 80, (x, b) => {
    const c = '#b9ab8d', T = (...p) => bar(p, c, null, INK);
    T([x, b, 5], [x - 2, b - 18, 3.6], [x + 2, b - 38, 2.6]); T([x + 1, b - 30, 2.6], [x + 14, b - 43, 2], [x + 17, b - 58, 1.1]); T([x - 1, b - 22, 2.6], [x - 15, b - 33, 2], [x - 21, b - 50, 1.1]); T([x + 2, b - 37, 2.3], [x - 4, b - 52, 1.7], [x + 1, b - 66, 1]);
    if (v) for (const [a, h] of [[17, 59], [-21, 51], [1, 67], [-14, 33]]) lump(x + a, b - h, 4.4, 3.6, '#6fb8cc', null, { edge: '#214250' }); // (soul light caught in it)
  }),
  femur: v => made(`femur ${v}`, 40, 66, (x, b) => { const k = v ? 5 : 0; bar([[x - k, b, 5], [x, b - 22, 3.8], [x + k, b - 44, 4.8]], BONE, null, INK); lump(x + k - 5.5, b - 49, 6, 5.4, BONE, null, INK); lump(x + k + 5, b - 47, 5.4, 5, BONE, null, INK); drift(x - 14, x + 14, b + 3, 5, SAND, 4); }),
  tuft: v => made(`tuft ${v}`, 24, 22, (x, b) => { for (const [a, h, d] of [[-5, 7, -5], [-2, 11, -3], [1, 13, 1], [4, 9, 4], [6, 6, 6]]) line(x + a, b, x + a + (v ? d : -d) * 0.6 + a * 0.4, b - h, a === 1 ? '#a38f66' : '#7d6c4f'); }),
  wisp: (v, f) => made(`wisp ${f}`, 18, 26, (x, b) => { const s = [0, 1, 0, -1][f]; poly([[x - 4, b - 2], [x - 5, b - 7], [x - 1 + s, b - 16 - (f & 1) * 2], [x + 4, b - 7], [x + 3, b - 2]], '#3f9ab8', null, { edge: '#1d4a60', rag: 0.2 }); rect(x - 1, b - 7, 3, 4, '#c4f2fa'); }),
  conch: v => made(`conch ${v}`, 72, 52, (x, b) => { const c = v ? '#c8786c' : '#c9a07a', T = (u, w, k) => ((u - w + 400) % 11 < 3 ? tone(k, -0.16) : k), e = { edge: '#4a2430' }; for (const [a, h, r] of [[-28, 31, 5], [-20, 26, 8], [-9, 21, 12]]) lump(x + a, b - h, r, r * 0.86, c, T, e); lump(x + 9, b - 16, 20, 16, c, T, e); lump(x + 17, b - 10, 9, 7.4, '#5a2836', null, { edge: tone(c, 0.3) }); drift(x - 26, x + 32, b + 3, 6, TEAL, 5); }),
  coral: v => made(`coral ${v}`, 64, 62, (x, b) => { const c = v ? '#c06274' : '#cf9450', e = { edge: '#43203a' }, limb = (px, py, a, l, r, n) => { const qx = px + Math.sin(a) * l, qy = py - Math.cos(a) * l; bar([[px, py, r], [qx, qy, r * 0.8]], c, null, e); if (n) { limb(qx, qy, a - 0.5, l * 0.78, r * 0.8, n - 1); limb(qx, qy, a + 0.55, l * 0.74, r * 0.8, n - 1); } }; limb(x, b, 0, 15, 4, 3); }),
  palm: v => made(`palm ${v}`, 92, 92, (x, b) => {
    const s = v ? 1 : 0.8, tx = x + 12 * s, ty = b - 62 * s, ends = [[-34, 10], [-28, -12], [-8, -22], [16, -20], [32, -6], [33, 16]];
    bar([[x - 5, b, 4.6], [x - 2, b - 22 * s, 3.6], [x + 4, b - 44 * s, 3], [tx, ty, 2.6]], '#8f8a7c', (u, w, c) => (w % 8 < 2 ? tone(c, -0.3) : c), INK);
    ends.forEach(([a, h], i) => bar([[tx, ty, 2.2], [tx + a * 0.5, ty + h * 0.5 - 6, 4.2], [tx + a, ty + h + 5, 1.1]], i % 2 ? '#2b8f7d' : '#237668', null, { edge: '#0f3a3c' }));
  }),
  reeds: v => made(`reeds ${v}`, 30, 32, (x, b) => { for (const [a, h] of [[-8, 13], [-4, 20], [0, 24], [4, 17], [8, 11]]) { line(x + a, b, x + a * 1.4 + (v ? 2 : -2), b - h, a % 8 ? '#4fa88c' : '#357f6c', 2); } }),
  stones: v => made(`stones ${v}`, 34, 22, (x, b) => { lump(x - 6, b - 5, 7, 5.4, '#5f7c7a', null, { edge: '#143c40' }); lump(x + 6, b - 3, 5, 4, '#6f8c88', null, { edge: '#143c40' }); }),
};
const TALL = { ribs: 264, skull: 150, spine: 80, tree: 270, femur: 220, conch: 140, coral: 200, palm: 300 };
/** A flat shadow in steps, on the dots. */
export const shade = (ctx, x, y, w, cx, cy, c = 'rgba(16,10,26,0.34)') => { const X = Math.round((x - w / 2) / 6) * 6 - cx, V = Math.round(y / 6) * 6 - cy, wide = Math.round(w / 6) * 6; ctx.fillStyle = c; ctx.fillRect(X + 12, V - 6, wide - 24, 6); ctx.fillRect(X, V, wide, 6); ctx.fillRect(X + 12, V + 6, wide - 24, 6); };
/** What stands, for the list that is drawn from the back to the front. What would hide you lets you show through. */
export function standingBones(g, ws, cx, cy, clock, viewer) {
  if (viewer?.area && viewer.area !== 'planet') return [];
  const ctx = g.ctx, X = Math.round(cx), Y = Math.round(cy), vx = viewer?.x ?? -1e6, vf = (viewer?.y ?? 0) + 24;
  return O.bonesIn(cx - 260, cy - 40, cx + 1220, cy + 980).map(t => ({ id: `bone ${t.id}`, y: t.y - 24, draw: () => apart(`bone ${t.id}`, () => {
    const f = Math.floor((clock + hash(t.x, t.y, 5) * 40) / 12) % 4, hw = SIZE[t.k]?.[0] ?? 0, wide = { tree: 80, palm: 96, coral: 100, femur: 70 }[t.k] ?? hw * 2 + 20;
    if (hw) shade(ctx, t.x, t.y, wide, X, Y);
    ctx.globalAlpha = hw && t.y > vf + 4 && Math.abs(t.x - vx) < Math.max(hw, 60) + 10 && vf - 26 > t.y - TALL[t.k] ? 0.45 : 1;
    stamp(ctx, MAKE[t.k](t.v, t.k === 'wisp' ? f : 0), t.x, t.y + FOOT * 6, X, Y, 6, t.flip); ctx.globalAlpha = 1;
  }) }));
}
