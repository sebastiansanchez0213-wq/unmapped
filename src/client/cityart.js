// The town drawn in Empyrean: a great cloth with a fringe, spread over the clouds, and the town on it (veldtart.js, which
// counts in the town's own numbers; here they are shifted). Drawing only.

import { artVeldt, goldLine } from './veldtart.js';
import { OX, OY, FARX, CLOTH, inTown, toTown } from '../sim/veldtplace.js';
import { town, here } from '../sim/veldtlink.js';
import { DEEP, clipToCloth, fringe } from './cityhem.js';
import { listen } from './veldtears.js';

const { floor, max, min, sin, round } = Math;
const at = { p: null, there: false };
const local = p => { if (!p) return null; const q = { ...p }; [q.x, q.y] = toTown(p.x, p.y); return q; };
const shift = x => (x > 50000 ? FARX : OX);
/** Is the whole view on the cloth (or in one of the town's rooms)? Then nothing of Empyrean's own ground shows. */
export const covers = (cx, cy) => cx > 50000 || (cx > OX + CLOTH.x0 + DEEP && cx + 960 < OX + CLOTH.x1 - DEEP && cy > OY + CLOTH.y0 + DEEP && cy + 640 < OY + CLOTH.y1 - DEEP);
const touches = (cx, cy) => cx > 50000 || (cx + 1000 > OX + CLOTH.x0 && cx < OX + CLOTH.x1 + 40 && cy + 680 > OY + CLOTH.y0 && cy < OY + CLOTH.y1 + 40);
export const inside = p => here(p);
/** The runner from the rocket to the town: a long red carpet with a gold edge, and his string down the middle. */
const LEAD = [[7060, 15046], [9000, 15110], [11200, 14990], [13400, 15120], [15040, 15370], [OX + 900, OY + 6060], [OX + 1700, OY + 6200], [OX + 2060, OY + 6160]];
function runner(ctx, cx, cy, clock) {
  if (cx > OX + CLOTH.x0 + 60 || cy > 15800 || cy + 640 < 14600) return;
  for (let i = 1; i < LEAD.length; i++) {
    const [ax, ay] = LEAD[i - 1], [bx, by] = LEAD[i]; if (bx < cx - 8 || ax > cx + 968) continue;
    for (let X = floor(max(ax, cx - 8) / 8) * 8; X < min(bx, cx + 968); X += 8) {
      const t = (X - ax) / (bx - ax), y = floor((ay + (by - ay) * t + sin(X / 260) * 14) / 4) * 4 - cy, x = X - cx, n = X / 8, bit = (a, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y + a, 8, h); };
      bit(-36, 80, '#5c2430'); bit(-32, 68, n % 9 < 4 ? '#a83440' : '#983040'); bit(-28, 4, '#e0a838'); bit(28, 4, '#e0a838'); if (n % 9 === 2) { bit(-16, 4, '#e0a838'); bit(16, 4, '#e0a838'); }
    }
  }
  goldLine(ctx, LEAD, cx, cy, clock);
}
export function paintCity(g, ws, cx, cy, clock, viewer) {
  at.p = viewer; at.there = inside(viewer); const ctx = g.ctx; cx = round(cx); cy = round(cy); if (!covers(cx, cy)) runner(ctx, cx, cy, clock); if (!touches(cx, cy)) return;
  const t = town(ws), X = cx - shift(cx), Y = cy - OY, p = at.there ? local(viewer) : null; listen(t, p); if (covers(cx, cy)) return void artVeldt.paint(g, t, X, Y, clock, p);
  ctx.save(); clipToCloth(ctx, X, Y); artVeldt.paint(g, t, X, Y, clock, p); ctx.restore(); fringe(ctx, X, Y, clock);
}
/** Everything that stands in the town, in Empyrean's numbers. */
export function standingCity(g, ws, cx, cy, clock) {
  if (!touches(cx, cy)) return []; return artVeldt.standing(g, town(ws), round(cx) - shift(cx), round(cy) - OY, clock, at.there ? local(at.p) : null).map(o => ({ ...o, y: o.y + OY }));
}
export const shadeCity = (g, ws, x, y, clock, p) => artVeldt.shade(g, town(ws), x, y, clock, local(p));
export const hudCity = (g, ws) => { if (at.there) artVeldt.hud(g, town(ws)); };
export function cameraCity(ws, p) { const c = artVeldt.camera(town(ws), local(p)); return c && { x: c.x + shift(p.x), y: c.y + OY }; }
