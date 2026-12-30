// The animals of Osseon and Tempus (timebeasts.js). Where they are follows from the clock and fixed numbers, so nothing is saved, and
// everyone sees the same herd. They walk a little, stop to feed, and shy away from you. None of them bites.

import * as O from '../sim/osseon.js';
import * as T from '../sim/tempus.js';
import * as Land from '../sim/timelands.js';
import { cityDist } from '../sim/ysmere.js';
import { stamp, hash } from './dots.js';
import { beast } from './faunafigs.js';
import { timeBeast, TIME_KINDS, LOW } from './timebeasts.js';
import { shade } from './bonelandart.js';
import { apart } from './apart.js';

/** How many go together, how far they roam (px), and how wide a shadow. */
const HERD = { strider: [2, 4, 300, 76], beetle: [3, 6, 170, 48], crab: [2, 4, 150, 54], wader: [2, 5, 220, 44], skimmer: [1, 3, 620, 60], spring: [2, 4, 330, 48], slab: [1, 2, 170, 180], bell: [2, 3, 240, 90], purse: [2, 3, 150, 78], drift: [1, 2, 520, 90],
  tall: [1, 2, 460, 84], train: [1, 2, 560, 150], wheel: [1, 3, 640, 108], chimney: [1, 3, 200, 108], triple: [1, 3, 640, 96], yoke: [1, 2, 340, 264], knot: [1, 2, 200, 300] };
const LIVES = {
  Osseon: (x, y) => (O.water(x, y) || O.cityAt(x, y) ? null : O.amount(O.BLUE, x, y) > 0.5 ? ['crab', 'wader', 'wader', 'skimmer'] : ['strider', 'beetle', 'strider', 'skimmer', 'beetle']),
  Tempus: (x, y) => { if (cityDist(x, y) < 460) return null; const w = Land.water(x, y); if (w > -160) return w < 60 && ['bell', 'purse', 'knot', 'bell']; const b = T.biomeAt(x, y); return b === T.STONE ? ['spring', 'chimney', 'tall', 'spring', 'slab', 'chimney'] : b === T.RIVER ? ['yoke', 'triple', 'drift', 'yoke', 'triple', 'train'] : ['wheel', 'slab', 'drift', 'wheel', 'train', 'spring', 'tall']; },
};
const WORLD = { Osseon: O.osseon, Tempus: T.tempus }, CELL = 680, PACE = 420, herds = new Map();
function herdIn(name, ws, i, j) {
  const key = `${name} ${i},${j}`; let h = herds.get(key); if (h !== undefined) return h; h = null;
  if (hash(i, j, 801) < (name === 'Tempus' ? 0.6 : 0.72)) {
    const x = (i + 0.2 + hash(i, j, 802) * 0.6) * CELL, y = (j + 0.2 + hash(i, j, 803) * 0.6) * CELL, open = (u, v) => !WORLD[name].solid(ws, u, v, null) && !!LIVES[name](u, v), kinds = open(x, y) && LIVES[name](x, y);
    if (kinds) { const k = kinds[Math.floor(hash(i, j, 804) * kinds.length)], [a, b] = HERD[k]; h = { k, x, y, open, n: a + Math.floor(hash(i, j, 805) * (b - a + 1)), s: i * 131 + j * 17 }; }
  }
  if (herds.size > 1500) herds.clear(); herds.set(key, h); return h;
}
/** How high the flying ones are, in px. */
const AIR = { skimmer: 74, drift: 84, tall: 90, train: 104 }, SLOW = { slab: 14, bell: 14, drift: 18, tall: 18, train: 18, chimney: 22, yoke: 13, knot: 10 }, OURS = new Set(TIME_KINDS);
/** The two that roll: how many px it is from one foot to the next. */
const ROLL = { wheel: 66, triple: 218 };
/** Where the n-th of a herd is at `clock`: it goes to a new place, then stays there a while. */
function where(h, n, clock) {
  const at = clock + hash(h.s, n, 806) * PACE * 9, seg = Math.floor(at / PACE), t = Math.min(1, (at / PACE - seg) / 0.55), fly = AIR[h.k] !== undefined, far = HERD[h.k][2];
  const side = (n / h.n + hash(h.s, 5, 809)) * Math.PI * 2, own = h.n > 1 ? far * 0.55 : 0, roam = h.n > 1 ? 0.9 : 1.6; // each has its own side of the herd's ground
  const goal = q => { const x = h.x + Math.cos(side) * own + (hash(h.s + n, q, 807) - 0.5) * far * roam, y = h.y + (Math.sin(side) * own + (hash(h.s + n, q, 808) - 0.5) * far * roam) * (ROLL[h.k] ? 0.24 : 0.7); return fly || h.open(x, y) ? [x, y] : [h.x + n * 70 - 70, h.y + (n % 2) * 50]; };
  const seen = (h.at ??= [])[n]; if (seen?.seg !== seg) h.at[n] = { seg, from: goal(seg - 1), to: goal(seg) };
  const [ax, ay] = h.at[n].from, [bx, by] = h.at[n].to, e = t * t * (3 - 2 * t); return { x: ax + (bx - ax) * e, y: ay + (by - ay) * e, going: t < 1, left: bx < ax, run: Math.hypot(bx - ax, by - ay) * e };
}
export function standingFauna(name, g, ws, cx, cy, clock, viewer) {
  if (!ws || (viewer?.area && viewer.area !== 'planet') || ws.fight || ws.tide || ws.freeze) return [];
  const ctx = g.ctx, X = Math.round(cx), Y = Math.round(cy), out = [];
  for (let j = Math.floor((cy - 500) / CELL); j * CELL < cy + 1420; j++) for (let i = Math.floor((cx - 760) / CELL); i * CELL < cx + 1700; i++) {
    const h = herdIn(name, ws, i, j); if (!h) continue;
    for (let n = 0; n < h.n; n++) {
      const fly = AIR[h.k] !== undefined, p = where(h, n, clock); let { x, y } = p, still = false;
      if (viewer && !fly) { const dx = x - viewer.x, dy = y - viewer.y - 24, d = Math.hypot(dx, dy) || 1; if (h.k === 'slab') still = d < 230; else if (h.k === 'chimney') still = d < 190; else if (d < 150) { x += dx / d * (150 - d) * 0.8; y += dy / d * (150 - d) * 0.8; } } // (two do not run: a slab sits down and is a rock, and a chimney lights up)
      if (x < cx - 220 || x > cx + 1180 || y < cy - 20 || y > cy + 1130) continue;
      const rate = SLOW[h.k] ?? 9, moving = (p.going || fly) && !still; let f, z = fly ? AIR[h.k] + Math.sin((clock + n * 40) * 0.03) * 10 : 0;
      if (!OURS.has(h.k)) f = moving ? Math.floor((clock + n * 5) / rate) % 2 : 2;
      else if (h.k === 'spring' && moving) { const a = ((clock + n * 9) * 0.036) % 1; f = a < 0.2 ? 3 : a < 0.38 ? 0 : a < 0.7 ? 1 : a < 0.9 ? 2 : 3; z = Math.sin(Math.PI * Math.max(0, Math.min(1, (a - 0.2) / 0.7))) * 44; }
      else if (ROLL[h.k] && moving) f = 10 + Math.floor(p.run / ROLL[h.k] * 12) % 12;
      else if (h.k === 'chimney' && still) f = 5;
      else f = moving ? Math.floor((clock + n * 5) / rate) % 4 : 4 + (still ? 0 : Math.floor((clock + n * 41) / (rate * 5)) % 2);
      const young = OURS.has(h.k) && h.n > 2 && n === h.n - 1;
      out.push({ id: `fauna ${i},${j},${n}`, y: y - 24, draw: () => { shade(ctx, x, y, HERD[h.k][3] * (young ? 0.66 : 1), X, Y); if (OURS.has(h.k)) stamp(ctx, timeBeast(h.k, f, young), x, y + 6 + LOW * 6 - z, X, Y, 6, p.left); else stamp(ctx, beast(h.k, f), x, y + 6 - z, X, Y, 6, p.left); } });
    }
  }
  return out.map(o => ({ ...o, draw: () => apart(o.id, o.draw) }));
}
