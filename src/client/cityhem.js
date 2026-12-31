// The edge of the great cloth the town lies on: it has frayed, so it wanders in and out, with gold along it and tassels.
// Where the river comes to it, the water comes apart into blue threads. Drawing only: where one can walk is not changed.

import { CLOTH, worn } from '../sim/veldtplace.js';
import { hash, fbm, bank, laneDist, WOOD_ONLY } from '../sim/veldtmap.js';
import { HOUSES } from '../sim/veldttown.js';

const { floor, max, min, sin, abs, hypot } = Math;
/** How far in from its rectangle the edge may lie. */
export const DEEP = WOOD_ONLY ? 1340 : 264;
const SIDE = { 1: d => at => [CLOTH.x0 + d, at], 2: d => at => [CLOTH.x1 - d, at], 3: d => at => [at, CLOTH.y0 + d], 4: d => at => [at, CLOTH.y1 - d] };
const known = new Map();

/** One spot of a side (1 left, 2 right, 3 top, 4 bottom): how far in it has frayed, never at a house or a lane; and is it river? */
function look(s, w) {
  const step = floor(w / 8), key = step * 8 + s, had = known.get(key);
  if (had) return had;
  const at = step * 8 + 4;
  if (WOOD_ONLY) { const v = { d: floor((worn(s, at) + hash(floor(at / 24), s, 6) * 26) / 8) * 8, water: false }; known.set(key, v); return v; }
  let room = 1, water = false;
  for (const d of [20, 120, 220]) {
    const [x, y] = SIDE[s](d)(at), b = bank(x, y);
    if (d === 20) water = b < 0;
    room = min(room, (b - 10) / 200, (laneDist(x, y) - 70) / 200);
  }
  const [mx, my] = SIDE[s](120)(at);
  for (const h of HOUSES) if (abs(h.x - mx) < 520 && abs(h.y - my) < 520) room = min(room, (hypot(h.x - mx, h.y - 60 - my) - 230) / 160);
  const wave = min(1, max(0, (fbm(at, s * 900, 520, 61) - 0.24) * 1.7));
  const v = { d: floor(((DEEP - 36) * wave * max(0, room) + hash(floor(at / 24), s, 6) * 26) / 8) * 8, water };
  known.set(key, v);
  return v;
}
/** Does this spot of a side still belong to the cloth, or has the side round the corner eaten it? */
function on(s, w) {
  if (WOOD_ONLY) { const [x, y] = SIDE[s](look(s, w).d)(w); return s < 3 ? y >= CLOTH.y0 + look(3, x).d && y < CLOTH.y1 - look(4, x).d : x >= CLOTH.x0 + look(1, y).d && x < CLOTH.x1 - look(2, y).d; }
  const [a, b, lo, hi] = s < 3 ? [3, 4, CLOTH.y0, CLOTH.y1] : [1, 2, CLOTH.x0, CLOTH.x1], end = s % 2 ? (s < 3 ? CLOTH.x0 : CLOTH.y0) + 40 : (s < 3 ? CLOTH.x1 : CLOTH.y1) - 40;
  return w >= lo + look(a, end).d && w < hi - look(b, end).d;
}
const first = (edge, far) => floor((max(0, edge) + far) / 8) * 8 - far; // (steps of 8 that hold still while the camera moves)

/** Everything drawn after this stays on the cloth. X, Y: the corner of the view, in the town's own numbers. */
export function clipToCloth(ctx, X, Y) {
  const x0 = CLOTH.x0 - X, x1 = CLOTH.x1 - X, y0 = CLOTH.y0 - Y, y1 = CLOTH.y1 - Y;
  if (x0 > -DEEP || x1 < 960 + DEEP) {
    ctx.beginPath();
    for (let y = first(y0, Y); y < 640; y += 8) { const a = max(x0 + look(1, y + Y).d, -8), b = min(x1 - look(2, y + Y).d, 968); if (b > a) ctx.rect(a, y, b - a, 8); }
    ctx.clip();
  }
  if (y0 > -DEEP || y1 < 640 + DEEP) {
    ctx.beginPath();
    for (let x = first(x0, X); x < 960; x += 8) { const a = max(y0 + look(3, x + X).d, -8), b = min(y1 - look(4, x + X).d, 648); if (b > a) ctx.rect(x, a, 8, b - a); }
    ctx.clip();
  }
}

const BLUE = ['#3f7f9c', '#7cc4d0', '#2c5f84', '#c8f0ea'], GOLD = '#e0a838', RED = '#a83440', DARK = '#5c2430';
/** The gold edge, its tassels, and the threads of the river. */
export function fringe(ctx, X, Y, clock) {
  const bit = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  for (const s of [1, 2, 3, 4]) {
    const flat = s > 2, d = s % 2 ? 1 : -1, edge = (s === 1 ? CLOTH.x0 : s === 2 ? CLOTH.x1 : s === 3 ? CLOTH.y0 : CLOTH.y1) - (flat ? Y : X), size = flat ? 640 : 960;
    if (edge < -DEEP - 140 || edge > size + DEEP + 140) continue;
    const far = flat ? X : Y, from = first((flat ? CLOTH.x0 : CLOTH.y0) - far, far), to = min(flat ? 960 : 640, (flat ? CLOTH.x1 : CLOTH.y1) - far);
    // u: across the edge (out of the cloth is minus d), v: along it
    const put = (u, v, w, h, c) => (flat ? bit(v, u, h, w, c) : bit(u, v, w, h, c));
    for (let v = from; v < to; v += 8) {
      const w = v + far; if (!on(s, w)) continue;
      const q = look(s, w), u = edge + q.d * d, was = edge + look(s, w - 8).d * d, n = floor(w / 8), k = ((n % 4) + 4) % 4, out = (from, len, c, thick = 4) => put(d > 0 ? u - from - len : u + from, v, len, thick, c);
      if (was !== u && on(s, w - 8)) put(min(was, u), v - ((was - u) * d < 0 ? 4 : 0), abs(was - u), 4, GOLD); // (from one step to the next)
      if (q.water) { const l = 36 + floor(hash(n, s, 8) * 12) * 8 + floor(sin(clock / 14 + n) * 2) * 4; out(0, s === 3 ? 16 : l, BLUE[k]); if (n % 2 && s !== 3) out(l - 8, 12, BLUE[1], 8); continue; }
      out(0, 4, DARK, 8); put(d > 0 ? u : u - 4, v, 4, 8, GOLD);
      if (n % 3 === 0) out(4, (s === 3 ? 4 : 12) + floor(hash(n, s, 9) * 4) * 4, n % 6 ? GOLD : RED);
    }
  }
}
