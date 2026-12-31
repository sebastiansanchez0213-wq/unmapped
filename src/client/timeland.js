// Tempus out of doors, put together: what lies flat on the ground, what stands on it (from the back to the front), and
// what passes over it. The pictures are in timethings.js and timeclocks.js, the ground in timeground.js.

import * as T from '../sim/tempus.js';
import { water, DEEP } from '../sim/timelands.js';
import { stamp, noise, hash } from './dots.js';
import { shade } from './bonelandart.js';
import { apart } from './apart.js';
import { D, FOOT, BIG, SMALL, bush } from './timethings.js';
import { RAMP } from './timeground.js';
import { drawClock, standingMarks, flatMarks } from './timeclocks.js';
export { timeGround } from './timeground.js';

const W = 960, H = 640, snap = v => Math.round(v / D) * D;

// ---- flat on the ground
const flats = new Map(), sheet = (key, w, h, fn) => { let c = flats.get(key); if (c) return c; c = Object.assign(document.createElement('canvas'), { width: w, height: h }); const k = c.getContext('2d'); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const f = fn(x, y); if (f) { k.fillStyle = f; k.fillRect(x, y, 1, 1); } } flats.set(key, c); return c; };
/** Light lying on the ground, in three flat steps with ragged edges. */
const glow = (rx, ry, rgb) => sheet(`glow ${rx} ${ry} ${rgb}`, rx * 2, ry * 2, (x, y) => { const d = Math.hypot((x + 0.5 - rx) / rx, (y + 0.5 - ry) / ry) + (noise(x, y, 4, 5) - 0.5) * 0.2, a = d < 0.4 ? 0.3 : d < 0.68 ? 0.19 : d < 0.95 ? 0.1 : 0; return a && `rgba(${rgb},${a})`; });
/** What a thing keeps the sun off, to the right of it: the sun is on the left. */
const cast = (rx, ry) => sheet(`cast ${rx} ${ry}`, rx * 2, ry * 2, (x, y) => Math.hypot((x + 0.5 - rx) / rx, (y + 0.5 - ry) / ry) + (noise(x, y, 4, 6) - 0.5) * 0.26 < 0.94 && 'rgba(36,16,44,0.27)');
const lay = (ctx, c, x, y, X, Y) => ctx.drawImage(c, snap(x) - (c.width >> 1) * D - X, snap(y) - (c.height >> 1) * D - Y, c.width * D, c.height * D);
/** Light on the water: short glints that come and go. */
function glints(ctx, X, Y, clock) {
  for (let j = Math.floor(Y / 66); j * 66 < Y + H; j++) for (let i = Math.floor(X / 90); i * 90 < X + W; i++) {
    const t = (clock * 0.012 + hash(i, j, 84) * 6) % 6; if (t > 1) continue; const n = Math.floor((clock * 0.012 + hash(i, j, 84) * 6) / 6), x = snap((i + hash(i + n * 7, j, 85)) * 90), y = snap((j + hash(i, j + n * 5, 86)) * 66), w = water(x, y); if (w < 26) continue;
    const l = Math.round(Math.sin(t * Math.PI) * 3); ctx.fillStyle = RAMP.water[w > DEEP ? 4 : 5]; ctx.fillRect(x - l * D - X, y - Y, (l * 2 + 1) * D, D);
  }
}
const quietFor = (boss, t) => boss && Math.hypot(t.x - boss.cx, t.y - boss.cy) < 560;
let held = 0; // while time is frozen, everything stays as it was in that moment
/** The shadow of each big thing: [half its width, half its depth, how far to the right, how far up], in dots. */
const SHADOW = { butte: [42, 15, 13, 11], mesa: [70, 21, 16, 17], spires: [31, 9, 10, 5], arch: [54, 6, 7, 2], boulder: [19, 5, 5, 2], fin: [44, 5, 5, 0], log: [42, 4, 3, 0], tree: [30, 9, 9, 0], snag: [15, 4, 5, 0] };
export function flatTimeland(g, ws, cx, cy, clock) {
  const ctx = g.ctx, X = Math.round(cx), Y = Math.round(cy), boss = ws.freeze?.boss; ctx.imageSmoothingEnabled = false; if (!ws.freeze) held = clock;
  if (!boss) glints(ctx, X, Y, held);
  for (const t of T.giants.inside(X - 560, Y - 140, X + W + 440, Y + H + 260)) if (!quietFor(boss, t)) { const [rx, ry, right, up] = SHADOW[t.k]; lay(ctx, cast(rx, ry), t.x + right * D, t.y - up * D, X, Y); }
  flatMarks(g, ws, X, Y, (x, y) => { ctx.globalAlpha = 0.65 + 0.35 * Math.sin(clock * 0.05); lay(ctx, glow(48, 20, '255,238,190'), x, y, X, Y); ctx.globalAlpha = 1; });
}

// ---- what stands
/** What of a big thing can hide you: [half as wide, from how high, down to where, how far from its middle], in px. */
const HIDES = { butte: [[196, 190, 0, 0], [140, 400, 100, 0]], mesa: [[340, 200, 0, 0], [270, 430, 120, 0]], spires: [[140, 330, 0, 0]], arch: [[280, 280, 186, 0], [66, 200, 0, -214], [64, 200, 0, 216]], boulder: [[88, 120, 0, 0]], fin: [[210, 120, 0, 0]], log: [[232, 74, 0, 0]], tree: [[180, 430, 196, 0], [34, 210, 0, 0]], snag: [[96, 280, 110, 0], [30, 130, 0, 0]] };
function drawBig(ctx, t, X, Y, hidden) {
  ctx.globalAlpha = HIDES[t.k].some(([half, high, low, at]) => hidden(t.x + at, t.y, half, high, low)) ? 0.42 : 1; stamp(ctx, BIG[t.k](t.v, t.s), t.x, t.y + FOOT * D, X, Y, D, t.flip); ctx.globalAlpha = 1;
}
const CH = 32, chunks = new Map();
/** The small things of one square of 32 cells. */
function chunk(i, j) {
  const key = i * 4096 + j; let out = chunks.get(key); if (out) return out; out = [];
  for (let y = j * CH; y < (j + 1) * CH; y++) for (let x = i * CH; x < (i + 1) * CH; x++) { const kind = T.propAt(x, y), u = snap(x * T.CELL + 5), v = snap(y * T.CELL + 11); if (kind >= 0) out.push({ key: `${x},${y}`, kind, i: x, j: y, x: u, y: v, v: Math.floor(hash(x, y, 8) * 3) }); else if (T.bushAt(x, y)) out.push({ key: `${x},${y}`, bush: T.biomeAt(x * T.CELL + 5, y * T.CELL + 5), x: u, y: v }); }
  if (chunks.size > 900) chunks.clear(); chunks.set(key, out); return out;
}
/** How wide the shadow of each small thing is (reeds stand in the water: they have none), and how high those are that can hide you. */
const BROAD = { 0: 96, 1: 84, 2: 108, 3: 84, 8: 90, 9: 110, 10: 0, 11: 76, 14: 110 }, TALL = { 0: 190, 10: 150, 11: 130 };
function drawSmall(ctx, ws, t, X, Y, hidden) {
  const full = (t.kind === 10 || t.kind === 11) && T.fruiting(t.kind, t.i, t.j) && T.ripe(ws, t.key); if (BROAD[t.kind]) shade(ctx, t.x + 6, t.y, BROAD[t.kind], X, Y, 'rgba(36,16,44,0.27)');
  ctx.globalAlpha = TALL[t.kind] && hidden(t.x, t.y, 54, TALL[t.kind]) ? 0.42 : 1; stamp(ctx, SMALL[t.kind](t.v, full), t.x, t.y + FOOT * D, X, Y, D, t.kind > 9 && hash(t.i, t.j, 7) > 0.5); ctx.globalAlpha = 1;
}
/** All of it, to be sorted with the people. */
export function standingTimeland(g, ws, cx, cy, clock, viewer) {
  if (viewer?.area && viewer.area !== 'planet') return [];
  if (!ws.freeze) held = clock;
  const ctx = g.ctx, X = Math.round(cx), Y = Math.round(cy), boss = ws.freeze?.boss, out = [], s = CH * T.CELL, vx = viewer?.x ?? -1e6, vf = (viewer?.y ?? 0) + 24, now = held;
  /** You are behind this: its foot is at (x, y), it is `half` wide to each side, and covers what is between `high` and `low` over its foot. */
  const hidden = (x, y, half, high, low = 0) => y > vf + 4 && Math.abs(x - vx) < half + 14 && vf - 26 > y - high && vf - 48 < y - low;
  for (let j = Math.floor((cy - 40) / s); j * s < cy + 860; j++) for (let i = Math.floor((cx - 130) / s); i * s < cx + 1090; i++) for (const t of chunk(i, j)) {
    if (t.y < cy - 20 || t.y > cy + 860 || t.x < cx - 130 || t.x > cx + 1090 || quietFor(boss, t)) continue;
    if (t.bush !== undefined) out.push({ id: `bush ${t.key}`, y: t.y - 24, draw: () => { shade(ctx, t.x + 6, t.y, 120, X, Y, 'rgba(36,16,44,0.27)'); stamp(ctx, bush(t.bush, !T.bushPicked(ws, t.key)), t.x, t.y + FOOT * D, X, Y, D); } });
    else if (!ws.chopped[t.key]) out.push({ id: `tree ${t.key}`, y: t.y - 24, draw: () => drawSmall(ctx, ws, t, X, Y, hidden) });
  }
  for (const t of T.giants.inside(X - 420, Y - 30, X + W + 420, Y + H + 500)) if (!quietFor(boss, t)) out.push({ id: `great ${t.id}`, y: t.y - 24, draw: () => drawBig(ctx, t, X, Y, hidden) });
  for (const c of T.clocksIn(cx - 260, cy - 160, cx + 1120, cy + 1000)) out.push({ id: `clock ${c.i}`, y: c.y + 42, draw: () => drawClock(g, c, X, Y, ws) });
  out.push(...standingMarks(g, ws, X, Y, now, (x, y, half, high) => (hidden(x, y, half, high) ? 0.42 : 1)));
  return out.map(o => ({ ...o, draw: () => apart(o.id, o.draw) }));
}

// ---- what passes over it
const CLOUD = [2100, 1500], cloud = v => sheet(`cloud ${v}`, 170, 96, (x, y) => { const d = Math.hypot((x - 85) / 85, (y - 48) / 48), n = noise(x + v * 200, y, 46, 7) * 0.6 + noise(x + v * 200, y, 17, 8) * 0.28 + noise(x + v * 200, y, 6, 9) * 0.12; return n > 0.36 + d * 0.3 && 'rgba(38,20,50,0.17)'; });
/** The shadows of clouds go slowly over the land. */
export function airTimeland(g, ws, cx, cy, viewer) {
  if (viewer?.area !== 'planet' || ws.freeze?.boss) return; const ctx = g.ctx, X = Math.round(cx), Y = Math.round(cy), far = held * 0.24; ctx.imageSmoothingEnabled = false;
  for (let j = Math.floor((Y - 580) / CLOUD[1]); j * CLOUD[1] < Y + H; j++) for (let i = Math.floor((X - far - 1020) / CLOUD[0]); i * CLOUD[0] < X - far + W; i++) if (hash(i, j, 87) < 0.6) ctx.drawImage(cloud(Math.floor(hash(i, j, 88) * 3)), snap((i + hash(i, j, 89) * 0.5) * CLOUD[0] + far) - X, snap((j + hash(i, j, 90) * 0.6) * CLOUD[1]) - Y, 170 * D, 96 * D);
}
