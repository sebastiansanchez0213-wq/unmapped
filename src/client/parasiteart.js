// THE PARASITE of Derma on the screen (sim/parasite.js) and what belongs to its story (sim/dermastory.js): the lump under the skin
// and its track, the tunnel mouths, the ring of folds, the flakes, the skin on your suit. 6 pixels a dot, few flat tones.

import { wormUp } from './bosses3d.js';
import { toYou, view, ball, limb, tones } from './model3d.js';
import { rounded } from './solid.js';
import * as K from './dots.js';
import * as W from '../sim/parasite.js';
import * as T from '../sim/dermastory.js';

const { picture, poly, lump, bar, rect, raw } = K, D = 6, A = W.ARENA;
const PALE = '#ecdcc4', BACK = '#cfae9a', MAW = '#8c2c40', EDGE = '#5a2c3c', DEEP = '#3a1424', RIM = '#c08474', SKIN = '#e4ae93', LIGHT = '#f4cdb4', DARK = '#b67866', LINE = '#94584e';
const O = { edge: EDGE, light: 0.25, shade: 0.2, rag: 0.12 }, FLAT = { edge: LINE, light: 0.16, shade: 0.16, rag: 0.2 };
const mod = (a, n) => ((a % n) + n) % n, snap = v => Math.round(v / D) * D;
/** A picture with its middle (or, low, its foot) at a world spot. */
function put(ctx, c, x, y, cx, cy, low = 0, flip = false) {
  const w = c.width * D, h = c.height * D, X = snap(x - w / 2) - cx, Y = snap(low ? y - h : y - h / 2) - cy; if (X > 960 || Y > 640 || X + w < 0 || Y + h < 0) return;
  ctx.imageSmoothingEnabled = false; if (flip) { ctx.save(); ctx.translate(X + w, Y); ctx.scale(-1, 1); ctx.drawImage(c, 0, 0, w, h); ctx.restore(); } else ctx.drawImage(c, X, Y, w, h);
}
const box = (ctx, c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };

// ---- the pictures
/** A hole torn in the skin; the more it is pulled in, the narrower. */
const hole = s => picture(`parasite hole ${s}`, 30, 16, () => { const r = 11 - s * 2.6; if (r < 1) { for (let i = 5; i < 25; i++) raw(i, 8 + (mod(i, 6) < 3 ? 0 : 1), LINE); for (let i = 7; i < 24; i += 4) rect(i, 6, 1, 5, DARK); return; } lump(15, 8, r + 3, 5.4 - s * 0.4, RIM, null, { ...O, ph: 1 }); lump(15, 8, r, 3.5 - s * 0.4, DEEP, null, { ...O, ph: 1, bare: 1, light: 0, shade: 0 }); });
/** The lump under the skin: how high it stands (0 to 2), and three steps of its crawling. */
const bulge = (s, f) => picture(`parasite bulge ${s} ${f}`, 30, 18, () => { const w = 8 + s * 2.4; lump(15 + f - 1, 10, w, 4 + s, SKIN, null, { ...FLAT, ph: f, light: 0.3, shade: 0.24 }); rect(12 + f - s, 7 - s, 5 + s, 1, LIGHT); rect(13 + f, 11, 5, 1, DARK); });
const cracks = s => picture(`parasite cracks ${s}`, 30, 20, () => { for (let k = 0; k < 7; k++) { const a = k * 0.9 + 0.3, r = 5 + s * 2.6 + (k % 3); let x = 15, y = 10; for (let i = 1; i <= 4; i++) { const u = i / 4 * r, X = 15 + Math.cos(a + (i % 2 ? 0.2 : -0.14)) * u, Y = 10 + Math.sin(a + (i % 2 ? 0.2 : -0.14)) * u * 0.62; K.line(x, y, X, Y, s > 1 ? MAW : EDGE); x = X; y = Y; } } });
const scar = () => picture('parasite scar', 26, 12, () => { lump(13, 6, 9, 3, '#cb8f78', null, { ...FLAT, bare: 1 }); for (let k = 0; k < 5; k++) K.line(13, 6, 13 + Math.cos(k * 1.3) * 9, 6 + Math.sin(k * 1.3) * 4, LINE); });
/** Standing up out of its hole, four hooks spread. f: how the hooks sway; g: how far they are closed; hurt: pale all over. */
const up = (f, g, hurt = 0) => rounded(picture(`parasite up ${f} ${g} ${hurt}`, 66, 53, () => {
  const p = hurt ? '#fff6ea' : PALE, b = hurt ? '#f4dccc' : BACK, x = 33, q = g * 6, s = f - 1;
  lump(x, 46, 13, 5, RIM, null, O); lump(x, 46, 10, 3.2, DEEP, null, { ...O, bare: 1, light: 0, shade: 0 });
  bar([[x - 3 + s, 25, 4], [x - 9 + s * 2 + q * 0.6, 13, 3.4], [x - 5 + s + q * 0.6, 4, 1.4]], b, null, O); bar([[x + 3 + s, 25, 4], [x + 9 + s * 2 - q * 0.6, 13, 3.4], [x + 5 + s - q * 0.6, 4, 1.4]], b, null, O);
  bar([[x, 45, 7.4], [x - 1 + s, 37, 6.6], [x + s, 28, 7.2]], p, null, O); for (let i = 0; i < 3; i++) rect(x - 5 + (i ? s : 0), 46 - i * 5, 10, 2, b);
  bar([[x - 5 + s, 26, 5], [x - 18 + s + q, 20, 4.4], [x - 26 - s + q * 1.6, 9, 3.6], [x - 21 - s + q * 1.8, 1, 1.4]], p, null, O); bar([[x + 5 + s, 26, 5], [x + 18 + s - q, 20, 4.4], [x + 26 + s - q * 1.6, 9, 3.6], [x + 21 + s - q * 1.8, 1, 1.4]], p, null, O);
  lump(x + s, 27, 8, 6, p, null, { ...O, ph: 1 }); poly([[x - 2 + s, 21], [x + 2 + s, 21], [x + 3 + s, 32], [x - 3 + s, 32]], MAW, null, { ...O, light: 0 });
}));
export const WAYS = 16;
/** Thrown down along the floor, one of sixteen ways; its hole is in the middle of the picture. */
const lying = new Map();
/** Stretched out on the ground, head toward the k-th of the ways: a body with four jaws, out of its own hole. */
function lie(k, hurt = 0) {
  const key = `${k} ${hurt}`; let c = lying.get(key); if (c) return c;
  const a = k / WAYS * Math.PI * 2, pale = tones(hurt ? '#fff6ea' : PALE), back = tones(hurt ? '#f4dccc' : BACK), crease = [pale[1], pale[2], pale[3], pale[3]], parts = [];
  for (let i = 0; i < 30; i++) { const q = i / 30 * Math.PI * 2; parts.push(ball(Math.cos(q) * 12, 0, Math.sin(q) * 12, 3.2, 2.8, 3.2, tones(RIM), 'rim')); }
  parts.push(ball(0, -1, 0, 11, 1.2, 11, tones(DEEP), 'hole'));
  for (const p of limb([[0, 0, -2, 6], [0, 5, 10, 6.6], [0, 6, 23, 6.8]], pale, 'body')) parts.push({ ...p, skin: (x, y, z) => [((z % 4.6) + 4.6) % 4.6 < 1 ? crease : pale] });
  for (const s of [-1, 1]) {
    parts.push(...limb([[s * 4, 5, 22, 4.2], [s * 13, 7, 29, 3.7], [s * 17, 6, 37, 3], [s * 11, 4, 43, 1.2]], pale, `jaw${s}`));
    parts.push(...limb([[s * 3, 9, 24, 3.4], [s * 8, 12, 32, 2.8], [s * 5, 9, 39, 1.2]], back, `fang${s}`));
    for (let i = 0; i < 4; i++) parts.push(...limb([[s * 4, 9, 4 + i * 5, 1.6], [s * 7, 12, 2 + i * 5, 0.6]], back, `hook${s}${i}`));
  }
  parts.push(ball(0, 5.5, 24, 7.4, 6.4, 6.4, pale, 'head'), ball(0, 6, 29.5, 3.6, 3.4, 3, tones(MAW), 'maw'));
  c = view(parts, Math.atan2(Math.cos(a), Math.sin(a)), { W: 100, H: 88, foot: 44, edge: '#6a4238', pitch: 0.9 });
  lying.set(key, c); return c;
}
const gob = f => picture(`parasite gob ${f}`, 9, 8, () => lump(4.5, 4, 2.8 + f * 0.4, 2.8, '#c8d08a', null, { ...O, rag: 0, edge: '#5c5a30' }));
/** A roll of skin that goes all the way round: n 2 is an oval, more is squarer. */
const roll = (w, h, rx, ry, n, thick, tones) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = (i - w / 2) * D / rx, y = (j - h / 2) * D / ry, e = (Math.abs(x) ** n + Math.abs(y) ** n) ** (1 / n) + (K.noise(i, j, 8, 3) - 0.5) * thick * 0.5, v = (e - 1) / thick; if (Math.abs(v) > 1.25) continue; const X = Math.sign(x) * Math.abs(x) ** (n - 1), Y = Math.sign(y) * Math.abs(y) ** (n - 1), top = -v * (X * 0.5 + Y * 0.86) / (Math.hypot(X, Y) || 1); raw(i, j, Math.abs(v) > 1.05 ? LINE : mod(Math.atan2(y, x) * 9 + K.noise(i, j, 5, 4), 1) < 0.07 ? tones[3] : top > 0.4 ? tones[0] : top > -0.3 ? tones[1] : top > -0.7 ? tones[2] : tones[3]); } };
const ring = () => picture('parasite ring', 128, 96, () => roll(128, 96, T.RING[0], T.RING[1], 2, 0.11, [LIGHT, '#dcb195', '#c49478', '#ac7c62']));
const edge = () => picture('parasite edge', 168, 88, () => roll(168, 88, 464, 234, 9, 0.05, [LIGHT, '#ecbca2', '#cb8f78', DARK]));
const flake = k => picture(`parasite flake ${k}`, 17, 12, () => { poly([[2, 5], [6, 1 + k], [13, 2], [15, 6], [11, 10], [4, 10]], '#efd0b7', null, { edge: '#6a4238', light: 0.3, shade: 0.3, rag: 0.2 }); rect(6, 5, 5, 1, '#c49478'); });
const pore = f => picture(`parasite pore ${f}`, 24, 16, () => { if (f) { lump(12, 9, 8 + f % 2, 5, LIGHT, null, { ...FLAT, ph: f, light: 0.4, shade: 0.3 }); rect(10, 7, 4, 2, DEEP); } else { lump(12, 9, 5, 3, DARK, null, { ...FLAT, ph: 1 }); rect(10, 8, 4, 2, DEEP); } });

/** Everything that takes a moment to paint, a piece each tick while the fight opens. */
const slow = [...Array.from({ length: WAYS }, (_, k) => () => lie(k)), ...Array.from({ length: WAYS }, (_, k) => () => lie(k, 1)), ...[0, 1, 2].flatMap(f => [0, 1].flatMap(g => [() => up(f, g), () => up(f, g, 1)]))];
let warmed = 0;

// ---- the story, flat on the ground
const near = (x, y, cx, cy, m = 420) => x > cx - m && x < cx + 960 + m && y > cy - m && y < cy + 640 + m;
/** How far a tunnel's mouth is shut, 0 to 4 (4: a seam). */
function mouth(t, k) { if (t.shut[k]) return 4; return Math.min(3, k === 0 ? Math.floor(t.pore.n * 0.7) : k === 1 ? t.turn.n : k === 2 ? t.flakes.filter(f => f[2]).length : 0); }
export function storyFloor(ctx, ws, cx, cy, clock) {
  const t = ws.tale; if (!t) return;
  const R = T.TUNNELS[2]; if (near(R.x, R.y, cx, cy)) put(ctx, ring(), R.x, R.y, cx, cy);
  T.TUNNELS.forEach((q, k) => { if (k !== 3 && near(q.x, q.y, cx, cy, 200)) { if (!t.old || k) put(ctx, hole(mouth(t, k)), q.x, q.y, cx, cy); } });
  const F = T.TUNNELS[0]; if (near(F.x, F.y, cx, cy)) T.PORES.forEach(([a, b], k) => put(ctx, pore(t.stage && !t.shut[0] && t.pore.k === k ? 1 + Math.floor(clock / 9) % 2 : 0), F.x + a, F.y + b, cx, cy));
  const l = t.lump; if (l && !ws.worm && ['come', 'go'].includes(l.st)) {
    const way = [...l.trail, [l.x, l.y]]; for (let i = 1; i < way.length; i++) for (let u = 0; u < 3; u++) { const x = way[i - 1][0] + (way[i][0] - way[i - 1][0]) * u / 3, y = way[i - 1][1] + (way[i][1] - way[i - 1][1]) * u / 3; if (!near(x, y, cx, cy, 40)) continue; const w = i > way.length - 5 ? 24 : i > way.length - 11 ? 18 : 12, X = snap(x - w / 2) - cx, Y = snap(y) - cy; box(ctx, DARK, X, Y + 6, w, 6); box(ctx, '#ecbca2', X, Y - 6, w, 12); box(ctx, LIGHT, X, Y - 6, w - 6, 6); } // the track it leaves
    put(ctx, bulge(l.st === 'come' ? 2 : 1, Math.floor(clock / 7) % 3), l.x, l.y, cx, cy);
  }
}
/** What stands: the flakes, and the needle over the valve. */
export function storyThings(ctx, ws, cx, cy, clock, viewer) {
  const t = ws.tale, out = []; if (!t) return out;
  if (ws.worm) out.push(...fightThings(ctx, ws, cx, cy, clock));
  if (!t.shut[2]) t.flakes.forEach(([x, y, gone], k) => { if (!gone && near(x, y, cx, cy, 80)) out.push({ id: `flake ${k}`, y: y - 10, draw: () => put(ctx, flake(k), x, y + 12, cx, cy, 1) }); });
  const V = T.VALVE_AT; if (t.stage && !t.shut[1] && viewer && Math.hypot(viewer.x - V.x, viewer.y - V.y) < 260) out.push({ y: V.y + 400, draw: () => { const x = viewer.x - 72 - cx, y = viewer.y - 96 - cy; box(ctx, EDGE, x - 6, y - 6, 156, 30); box(ctx, '#fbe2cc', x, y, 144, 18); box(ctx, '#7cae5c', x + 144 * T.GREEN[0], y, 144 * (T.GREEN[1] - T.GREEN[0]), 18); box(ctx, MAW, x + 138 * Math.min(1, t.turn.p), y - 6, 6, 30); for (let i = 0; i < T.TURNS; i++) { box(ctx, EDGE, x + 45 + i * 18, y - 24, 12, 12); if (i < t.turn.n) box(ctx, '#7cae5c', x + 48 + i * 18, y - 21, 6, 6); } } });
  if (t.stir > 0 && !t.cure && viewer?.keys?.e) out.push({ y: viewer.y + 500, draw: () => { const x = viewer.x - 48 - cx, y = viewer.y - 66 - cy; box(ctx, EDGE, x - 3, y - 3, 102, 15); box(ctx, '#c8d08a', x, y, 96 * t.stir / T.STIR, 9); } });
  return out;
}

// ---- the skin on your suit: [x, y, w, h] from the middle of the figure, in px, by stage
const ON = [[], [[-12, -6, 12, 9]], [[-9, 6, 9, 12], [3, 12, 6, 9]], [[6, -6, 9, 12], [-15, 0, 6, 9]], [[-12, -21, 9, 15], [-3, -21, 12, 6]]];
export function patches(ctx, ws, o, x, y) {
  const n = T.stage(ws), up = o.lift ?? 0; if (o.sink) { ctx.imageSmoothingEnabled = false; const b = bulge(0, Math.floor(o.sink.t / 5) % 3); ctx.drawImage(b, snap(x - 90), snap(y - 20), b.width * D, b.height * D); return; }
  for (let s = 1; s <= n; s++) for (const [a, b, w, h] of ON[s]) { const X = x + (o.face === 'left' ? -a - w : a), Y = y + b - up; box(ctx, '#a8604e', X, Y, w, h); box(ctx, SKIN, X, Y, w - 3, h); if (h > 3) box(ctx, LIGHT, X, Y, 3, 3); }
  const f = ws.tale?.fell; if (ws.parasiteBeaten && f > 0 && f < 150) for (let s = 1; s < 5; s++) ON[s].forEach(([a, b, w, h], i) => { const u = Math.max(0, f - 20 - s * 9 - i * 5), Y = Math.min(26, b + u * u * 0.04); if (f > 120 && f % 6 < 3) return; box(ctx, '#a8604e', x + a + a * u * 0.02, y + Y, w, Y < 26 ? h : 3); box(ctx, SKIN, x + a + a * u * 0.02, y + Y, w - 3, Y < 26 ? h : 3); }); // it comes off
}

// ---- the fight
export function fightFloor(ctx, ws, cx, cy, clock) {
  const f = ws.worm; if (!f) return; const x = f.x + A.x, y = f.y + A.y; if (warmed < slow.length) slow[warmed++]();
  put(ctx, edge(), A.x, A.y + 48, cx, cy); // the edge: the skin has pulled up into a roll
  if (f.t > -INSIDE) put(ctx, scar(), A.x, A.y + 18, cx, cy); else put(ctx, hole(0), A.x, A.y + 18, cx, cy); // the navel has pulled shut behind it
  for (const [a, b] of f.cracks) put(ctx, cracks(0), A.x + a, A.y + b, cx, cy);
  f.holes.forEach((h, k) => { if (f.k === k && f.st === 'peek') put(ctx, bulge(2, Math.floor(clock / 4) % 3), A.x + h.x, A.y + h.y, cx, cy); put(ctx, hole(h.gone ? 4 : Math.min(3, Math.floor(h.k / W.HOLD * 4))), A.x + h.x, A.y + h.y, cx, cy); });
  if (f.t < 0) return;
  if (['run', 'seek'].includes(f.st)) { for (let k = 1; k < 4; k++) box(ctx, '#d0957d', snap(x + Math.sin(clock * 0.1 + k) * 18 - 9) - cx, snap(y + k * 6) - cy, 18, 6); put(ctx, bulge(1, Math.floor(clock / 5) % 3), x, y, cx, cy); }
  if (f.st === 'swell') { const u = f.s / W.WARN; put(ctx, bulge(u < 0.4 ? 1 : 2, Math.floor(clock / (u < 0.6 ? 5 : 2)) % 3), x, y, cx, cy); put(ctx, cracks(u < 0.4 ? 0 : u < 0.75 ? 1 : 2), x, y, cx, cy); rim(ctx, x - cx, y - cy, W.BURST, u > 0.7 && clock % 6 < 3 ? '#fff6ea' : MAW); }
  if (f.st === 'peek') rim(ctx, x - cx, y - cy, 58, clock % 6 < 3 ? '#fff6ea' : MAW);
  if (f.st === 'up') { // the line it is going to fall along
    const far = f.snatch ? W.SNATCH : W.LONG, set = f.s >= W.AIM, c = Math.cos(f.a), s = Math.sin(f.a), n = Math.min(1, f.s / 20);
    for (let u = 60; u < far * n; u += 24) for (const v of [-W.WIDE, W.WIDE]) box(ctx, set ? '#fff6ea' : MAW, snap(x + c * u - s * v - 3) - cx, snap(y + (s * u + c * v) / 1.25 - 3) - cy, 12, 6);
  }
}
const INSIDE = 90;
/** A ring of short dashes: here it will hurt. */
function rim(ctx, x, y, r, c) { for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; box(ctx, c, snap(x + Math.cos(a) * r - 6), snap(y + Math.sin(a) * r / 1.25), 12, 6); } }
export function fightThings(ctx, ws, cx, cy, clock) {
  const f = ws.worm, out = [], x = f.x + A.x, y = f.y + A.y, hurt = f.hurt !== undefined && f.t - f.hurt < 7 ? 1 : 0, sway = [0, 1, 2, 1][Math.floor(clock / 10) % 4];
  const rise = (c, deep) => { const h = Math.max(1, c.height - Math.round(deep / D)); ctx.imageSmoothingEnabled = false; ctx.drawImage(c, 0, 0, c.width, h, snap(x - c.width * D / 2) - cx, snap(y + 42) - h * D - cy, c.width * D, h * D); }; // coming up, going down
  if (f.dying) { const s = f.dying, sh = s < 90 ? (s % 6 < 3 ? 6 : -6) : 0; out.push({ id: 'worm', y, draw: () => { const c = wormUp(sway, s < 120 ? 1 : 0, s < 90 && s % 8 < 4 ? 1 : 0, toYou('worm', x - cx, y - cy)); ctx.save(); ctx.translate(sh, 0); rise(c, Math.max(0, s - 110) * 3); ctx.restore(); if (s > 210) put(ctx, scar(), x, y, cx, cy); } }); return out; }
  if (f.t < 0) return out;
  if (f.st === 'lie' || f.st === 'stun') out.push({ id: 'worm', y: y + Math.max(0, Math.sin(f.a) * 90), draw: () => put(ctx, lie(mod(Math.round(f.a / (Math.PI * 2) * WAYS), WAYS), hurt), x, y, cx, cy) });
  else if (['up', 'stuck', 'spit', 'hold'].includes(f.st)) out.push({ id: 'worm', y, draw: () => {
    const g = f.st === 'hold' || (f.st === 'up' && f.s > W.AIM) || (f.st === 'spit' && f.s % 30 > 20) ? 1 : 0; rise(wormUp(sway, g, hurt, toYou('worm', x - cx, y - cy)), f.s < 8 ? (8 - f.s) * 42 : 0);
    const p = f.grab?.at; if (p) for (const [c, w] of [[EDGE, 24], [LIGHT, 12]]) for (let k = 0; k <= 30; k++) { const u = k / 30; box(ctx, c, snap(x + (p[0] - x) * u) - w / 2 - cx, snap(y - 116 + (p[1] - y + 110) * u + Math.sin(u * 3.14) * 24) - w / 2 - cy, w, w); } // your skin, stretched
  } });
  else if (f.st === 'dive' && f.s < 22) out.push({ id: 'worm', y, draw: () => rise(wormUp(1, 1, 0, toYou('worm', x - cx, y - cy)), f.s * 18) });
  for (const q of f.gobs) out.push({ y: q.y + A.y + 8, draw: () => { box(ctx, '#b67866', q.x + A.x - cx - 9, q.y + A.y - cy + 12, 18, 6); put(ctx, gob(Math.floor(clock / 5) % 2), q.x + A.x, q.y + A.y - 8, cx, cy); } });
  return out;
}
/** Hearts, what is left of it, and what E does. */
export function fightHud(g, ws, p) {
  const f = ws.worm, c = g.ctx; if (!f || !p?.worm) return; const hp = p.worm.hp;
  for (let i = 0; i < W.HEARTS; i++) { const x = 28 + i * 36, y = 592, k = i < hp; box(c, EDGE, x, y + 4, 28, 12); box(c, EDGE, x + 4, y, 8, 24); box(c, EDGE, x + 16, y, 8, 24); box(c, EDGE, x + 8, y + 4, 12, 24); const m = k ? '#e8485c' : '#a07a74'; box(c, m, x + 4, y + 4, 8, 8); box(c, m, x + 16, y + 4, 8, 8); box(c, m, x + 4, y + 8, 20, 8); box(c, m, x + 8, y + 16, 12, 4); box(c, m, x + 12, y + 20, 4, 4); }
  if (f.t < -20) return;
  const max = W.LIFE[f.phase] * (1 + (f.crowd - 1) * 0.4); g.label('THE PARASITE', 480, 50, 2, '#ffe9d8'); box(c, EDGE, 324, 66, 312, 18); box(c, '#a07a74', 330, 72, 300, 6); box(c, '#e8485c', 330, 72, Math.round(300 * Math.max(0, f.hp) / max / 6) * 6, 6);
  for (let i = 0; i < 3; i++) { box(c, EDGE, 645 + i * 18, 69, 12, 12); box(c, i < f.phase || f.dying ? '#a07a74' : '#e8485c', 648 + i * 18, 72, 6, 6); }
  const word = f.grab?.id === p.id ? `E, E, E: TEAR FREE (${f.grab.left})` : p.worm.pull >= 0 && f.holes[p.worm.pull] && !f.holes[p.worm.pull].gone ? 'E: HIT IT SHUT' : p.worm.down > 0 ? 'DOWN. REST A MOMENT' : '';
  if (word) g.label(word, 480, 566, 2, '#fff2d0');
}
export const poses = { up, lie, bulge, cracks, hole, ring, flake, pore, gob, scar };
