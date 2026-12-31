// Empyrean.paint: soft white heaven and burning hell (the ground and its fire vents; what stands on it is in
// empyreanwild.js), the town, the great stage, and heaven's gates.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as E from '../sim/empyrean.js';
import * as Boss from '../sim/puppet.js';
import { pixelled } from './pixelled.js';
import { paintGates, paintEnding, paintStage, overStage } from './puppetart.js';
import { paintHeaven, hudHeaven } from './heavenart.js';
import { scatter } from './planetdraw.js';
import { apart } from './apart.js';
import { paintCity, covers, inside, shadeCity, cameraCity, hudCity } from './cityart.js';
import { inCity } from '../sim/puppetcity.js';
import { bareLand, paintEnds, ventMouth } from './empyreanlands.js';

let last = { ws: null, viewer: null, camX: 0, camY: 0 };

export function paintEmpyrean(g, ws, cx, cy, clock, viewer) {
  last = { ws, viewer, camX: cx, camY: cy };

  if (Boss.fighting(ws) && viewer?.puppet) return paintStage(g, ws, clock, viewer);
  if (covers(cx, cy)) return paintCity(g, ws, cx, cy, clock, viewer);
  const risen = ws.won && ws.after >= 1;
  const on = (x, y, pad) => x - cx > -pad && y - cy > -pad && x - cx < W + pad && y - cy < H + pad;
  bareLand(g.ctx, ws, cx, cy);
  if (ws.won && !risen) { // the light running down into the fire
    g.color(255, 244, 214, 235 * ws.after);
    g.fill(0, 0, W, H);
  }
  if (!ws.won) {
    scatter(700, 611, 0.4, 120, cx, cy, (x, y, h) => { // fire vents
      if (E.heaven(ws, x, y) || Math.hypot(x - E.PAD.x, y - E.PAD.y) <= 500 || inCity(x, y)) return;
      ventMouth(g.ctx, x, y, E.vent(h, ws.clock), cx, cy);
    });
  }
  paintEnds(g.ctx, ws, cx, cy); // beyond the edges of the land
  paintCity(g, ws, cx, cy, clock, viewer);
  if (ws.won && on(E.HEAVEN.x, E.HEAVEN.y, 900)) apart('gates', () => paintGates(g, E.HEAVEN.x - cx, E.HEAVEN.y - cy, clock));
  if (risen) paintHeaven(g, ws, cx, cy, clock, viewer, E.DEEDS);
}
export function shadeEmpyrean(g, ws, x, y, clock, player) {

  if (Boss.fighting(ws) && player.puppet) return overStage(g, ws, player, clock);
  if (inside(player)) { shadeCity(g, ws, x, y, clock, player); if (ws.won) paintEnding(g, ws.wonT ?? 0); return; }
  const light = E.heaven(ws, player.x, player.y);
  g.color(...(light ? [255, 240, 200, 24] : [120, 20, 0, 24]));
  g.fill(0, 0, W, H);
  if (ws.won) paintEnding(g, ws.wonT ?? 0);
}

/** While you fight the Puppet Master the view holds still on his stage, and the notepad is put away. */
export const cameraEmpyrean = (ws, player) => (Boss.fighting(ws) && player.puppet ? Boss.ARENA : inside(player) ? cameraCity(ws, player) : null);

export const bannerEmpyrean = () => null;

/** The gold arrow to the next thing, when it is off the screen. */
export function hudEmpyrean(g, ws) {
  if (last.viewer && inside(last.viewer)) return void (ws && hudCity(g, ws)); // in the town nothing points: it shows the way itself
  if (ws?.won && ws.after >= 1 && last.viewer && !Boss.fighting(ws)) hudHeaven(g, ws, last.viewer);
  const v = last.viewer;
  const to = ws && E.empyrean.next(ws);
  if (!v || !to) return;
  const dx = to[0] - v.x, dy = to[1] - v.y, d = Math.hypot(dx, dy);
  if (d < 420) return;
  const a = Math.atan2(dy, dx), x = W / 2 + Math.cos(a) * 250, y = H / 2 + Math.sin(a) * 200;
  const tip = (along, side) => [x + Math.cos(a) * along - Math.sin(a) * side, y + Math.sin(a) * along + Math.cos(a) * side];
  const draw = (colour, grow) => {
    const p = [tip(18 + grow, 0), tip(-10 - grow, 12 + grow), tip(-10 - grow, -12 - grow)];
    const sharp = pixelled(g, 0, 0, 3);
    sharp.color(...colour);
    sharp.poly(p.map(c => c[0]), p.map(c => c[1]));
  };
  draw([60, 40, 10], 3);
  draw([255, 214, 90], 0);
}
