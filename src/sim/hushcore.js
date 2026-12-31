// Hush: the small shared pieces of its rules. Sound, jumping, and finding who is near. No drawing, no input.

import { FOOT, blocked, rocky, level, TRAILS, RESTS, RASPS, country, wet, tile } from './hushmap.js';

/** ws.step: which part of the story comes next. */
/** (ws.deep goes from HOLLOW to AWAKE by itself: what lies west of the violet wood is there for whoever wants it.) */
export const S = { CUB: 0, FRUIT: 1, RIVER: 2, BURL: 3, MUTE: 4, VIOLET: 5, GLASS: 6, HOLLOW: 7, VALLEY: 8, CORDS: 9, AWAKE: 10, RUN: 20, END: 21 };
export const WILD_HP = 5; // hearts, out in the wild

export const RUN_R = 420, WALK_R = 90, DARK_WALK_R = 170, POD_R = 620, BELL_R = 900;
export const say = (p, text) => { p.notice = text; p.noticeId = (p.noticeId ?? 0) + 1; };
export const tell = (players, x, y, r, text) => { for (const p of players) if (Math.hypot(p.x - x, p.y + FOOT - y) < r) say(p, text); };
/** What Hush remembers about one player. Everything in it can be lost without harm. */
export const me = p => (p.hu ??= { still: 0, quiet: 200, step: 0, px: p.x, py: p.y, pods: 0 });
export const people = players => players.filter(p => !p.bot);
export const dist = (a, x, y) => Math.hypot(a.x - x, a.y - y);
/** The player whose feet are nearest (x, y): [player, distance]. */
export function nearest(players, x, y) {
  let best = null, d = 1e9;
  for (const p of players) { const e = Math.hypot(p.x - x, p.y + FOOT - y); if (!p.bot && !(p.hu?.down > 0) && e < d) { best = p; d = e; } }
  return [best, d];
}
/** The wind on the highland: it blows and takes every sound with it, and then it holds its breath. */
export const GUST_T = 120, CALM_T = 210;
export const gust = ws => { const k = ws.beat % (GUST_T + CALM_T); return { on: k < GUST_T, k: k < GUST_T ? k : k - GUST_T, soon: k > GUST_T + CALM_T - 36 }; };
const CARRIED = new Set(['step', 'run', 'pod', 'knock', 'glass', 'slash', 'copy', 'howl', 'scream', 'clang', 'spring', 'tick']);
/** How much of a sound this place lets out: 0 where something louder, or the ground itself, swallows it. */
export function carry(ws, x, y) {
  if (RESTS.some(([a, b]) => Math.hypot(a - x, b - y) < 150) || RASPS.some(([a, b]) => Math.hypot(a - x, b - y) < 210)) return 0;
  const c = country(x, y); if (c === 'mute') return 0; if (c === 'violet') return 1.7; if (c === 'high') return gust(ws).on ? 0.3 : 1.2;
  const t = tile(x, y); return (t.river || t.edge || t.pools.length) && wet(x, y, t) < 90 ? 0.45 : 1;
}
/** A sound goes out from (x, y) and is heard as far as r. Kinds: step, run, pod, bell, burl, breath, cord. */
export function sound(ws, x, y, r, k, more) {
  const q = CARRIED.has(k) ? Math.round(r * carry(ws, x, y)) : r; ws.sounds.push({ x: Math.round(x), y: Math.round(y), r: q || 20, k, b: ws.beat, ...(q < 24 && r > 60 ? { lost: 1, r: 20 } : {}), ...more });
  if (ws.sounds.length > 22) ws.sounds.shift();
}
/** The loudest of these sounds that reaches (x, y), at least `least` loud at its source. It is marked as heard, for the ring. */
export function heard(fresh, x, y, least = 300, mark = 1) { let best = null; for (const s of fresh) if (!s.lost && s.r >= least && (!best || s.r > best.r) && Math.hypot(s.x - x, s.y - y) < s.r) best = s; if (best && mark) best.h = 1; return best ?? undefined; }

/** Take a jump to (x, y) for the feet, n ticks long and h pixels high. */
export const leap = (p, x, y, n, h, more = {}) => { p.hop = { x0: p.x, y0: p.y, x1: x, y1: y - FOOT, t: 0, n, h, ...more }; p.moving = false; };
/** One tick of a jump: true when it has just landed. */
export function leaping(p) {
  const j = p.hop, u = Math.min(1, ++j.t / j.n);
  p.x = j.x0 + (j.x1 - j.x0) * u; p.y = j.y0 + (j.y1 - j.y0) * u; p.lift = Math.round(4 * j.h * u * (1 - u));
  if (u < 1) return false;
  p.hop = null; p.lift = 0; return true;
}
/** Free ground for feet near (x, y), looking outwards in steps. */
export function freeNear(x, y, far = 420, solid = blocked) {
  for (let r = 0; r <= far; r += 24) for (let k = 0; k < (r ? 12 : 1); k++) { const a = k * Math.PI / 6, q = x + Math.cos(a) * r, s = y + Math.sin(a) * r * 0.8; if (!solid(q, s) && !solid(q - 14, s) && !solid(q + 14, s)) return [Math.round(q), Math.round(s)]; }
  return [x, y];
}
/** The nearest free spot on an animal trail: always somewhere you can walk on from. */
export function onTrail(x, y) {
  let best = [2300, 7780], d = 1e9;
  for (const line of TRAILS) for (let k = 1; k < line.length; k++) for (let u = 0; u < 1; u += 0.1) { const a = line[k - 1], b = line[k], q = a[0] + (b[0] - a[0]) * u, s = a[1] + (b[1] - a[1]) * u, e = Math.hypot(q - x, s - y); if (e < d && !blocked(q, s)) { best = [q, s]; d = e; } }
  return best;
}
/** Walk an animal towards (tx, ty), round whatever is in the way. True when it is there. */
export function stroll(o, tx, ty, sp, solid = blocked) {
  const dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy);
  if (d <= sp + 1) { o.x = tx; o.y = ty; return true; }
  const a = Math.atan2(dy, dx), side = o.side ?? 1;
  for (const turn of [0, 0.5, 1, 1.5, -0.5, -1, -1.5, 9]) {
    const w = a + (turn === 9 ? 0 : turn * side), x = o.x + Math.cos(w) * sp, y = o.y + Math.sin(w) * sp;
    if (turn !== 9 && solid(x + Math.cos(w) * 10, y + Math.sin(w) * 10)) continue;
    if (turn < 0) o.side = -side;
    o.x = x; o.y = y; break;
  }
  if (Math.abs(dx) > 6) o.face = dx < 0 ? -1 : 1;
  return false;
}
export { FOOT, blocked, rocky, level };
