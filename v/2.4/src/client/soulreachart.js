// How Soulreach's quest looks (sim/soulreach.js): the warden under the lamps, and the five braziers.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { soulPlaces } from '../sim/osseon.js';
import { lacunari } from './towns/os3sprites.js';

const D = 3; // one pixel of these, the same as the townsfolk
function pen(ctx, x, y) {
  const ox = Math.round(x / D) * D, oy = Math.round(y / D) * D;
  const R = (dx, dy, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(ox + Math.round(dx) * D, oy + Math.round(dy) * D, Math.max(1, Math.round(w)) * D, Math.max(1, Math.round(h)) * D); };
  const oval = (dx, dy, rx, ry, c) => { for (let j = -Math.ceil(ry); j <= ry; j++) { const k = 1 - (j / ry) ** 2; if (k > 0) { const half = rx * Math.sqrt(k); R(dx - half, dy + j, half * 2 + 1, 1, c); } } };
  return { R, oval };
}

export function standingSoul(g, ws, cx, cy, clock) {
  const P = soulPlaces(), sr = ws.sr, ctx = g.ctx, list = [];
  const seen = (x, y) => x > cx - 200 && x < cx + W + 200 && y > cy - 100 && y < cy + H + 240;
  const add = (id, x, y, draw) => { if (seen(x, y)) list.push({ id, y, draw }); };
  const [wx, wy] = P.warden;
  add('warden', wx, wy + 16, () => {
    lacunari(ctx, wx - cx, wy - cy + 16, { robe: [200, 144, 48], way: 0, step: -1, px: 3 });
    g.label('WARDEN YSOL', wx - cx, wy - cy + 30, 1, '#ffe8a0');
    if (!sr?.met || (!sr.paid && sr.lit.every(Boolean))) g.label('!', wx - cx, wy - cy - 74 + Math.sin(clock / 10) * 3, 3, '#ffd840');
  });
  for (const [dx, dy] of [[-320, -170], [330, -170], [-320, 240], [330, 240]]) { // the lamps that keep the ward
    const x = P.ward[0] + dx, y = P.ward[1] + dy;
    add(`ward${dx}${dy}`, x, y, () => {
      const { R, oval } = pen(ctx, x - cx, y - cy);
      oval(0, 0, 14, 5, 'rgba(255,200,90,0.18)'); R(-1, -18, 2, 19, '#503c28'); R(-3, -24, 7, 7, '#281c14'); R(-2, -23, 5, 5, '#ffc850'); R(-1, -22, 2, 2, '#fff4c0');
    });
  }
  P.braziers.forEach(([x, y], i) => add(`braz${i}`, x, y, () => {
    const { R, oval } = pen(ctx, x - cx, y - cy), lit = sr?.lit[i];
    if (lit) { oval(0, -2, 34, 15, 'rgba(90,220,255,0.13)'); oval(0, -2, 20, 9, 'rgba(120,240,255,0.18)'); }
    oval(0, 2, 12, 4, 'rgba(0,0,0,0.35)'); R(-3, -8, 6, 11, '#6c5c4c'); R(-7, 1, 14, 3, '#8c7860'); R(-10, -15, 20, 7, '#a89478'); R(-10, -15, 20, 2, '#d8c8a8'); R(-8, -13, 16, 3, '#302420');
    if (lit) for (let k = -3; k <= 3; k++) { const h = 9 - Math.abs(k) * 2 + Math.sin(clock / 5 + k * 2) * 3; R(k * 2 - 1, -15 - h, 3, h, '#40c8ff'); R(k * 2 - 1, -15 - h * 0.55, 2, h * 0.55, '#d0fcff'); }
    else { R(-4, -17, 8, 2, '#201818'); g.label('SOUL BRAZIER', x - cx, y - cy + 20, 1, '#b0e8ff'); }
  }));
  return list;
}
