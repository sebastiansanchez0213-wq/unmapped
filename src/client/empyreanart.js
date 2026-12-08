// Empyrean.paint: soft white heaven and burning hell, the engraved records, the great stage, and heaven's gates.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as E from '../sim/empyrean.js';
import * as Boss from '../sim/puppet.js';
import { pixelled } from './pixelled.js';
import { paintGreatStage, paintGates, paintEnding, paintStage, overStage } from './puppetart.js';
import { hash, noise, fbm } from '../sim/smallplanet.js';
import { rgb } from './g.js';
import { paintHeaven, hudHeaven } from './heavenart.js';
import { textWidth } from './pixeltext.js';
import { cachedPixels, scatter, sprite, shadow, holdBar } from './planetdraw.js';
import { apart } from './apart.js';
import { groundOf } from './empyreanwild.js';

const CLOUD = [rgb(246, 240, 222), rgb(236, 228, 204), rgb(255, 250, 236), rgb(226, 214, 180), rgb(240, 214, 140)];
const ROCK = [rgb(60, 18, 14), rgb(46, 12, 10), rgb(74, 26, 18), rgb(30, 8, 6), rgb(255, 120, 30), rgb(255, 200, 60)];
const ASH = [rgb(120, 116, 110), rgb(104, 100, 96), rgb(136, 132, 124)];
// a gold, b white, c dark, d grey metal, e cloud, f bark, g leaf white, h red
const PAL = [rgb(230, 190, 80), rgb(250, 248, 240), rgb(30, 22, 24), rgb(80, 74, 84), rgb(255, 252, 244), rgb(150, 120, 90), rgb(240, 236, 220), rgb(160, 40, 30)];
const GOLD = [rgb(255, 236, 170), rgb(250, 248, 240), rgb(120, 100, 60)];
const RED = [rgb(170, 60, 50), rgb(110, 30, 26), rgb(30, 10, 8)];
const PILLAR = ['aaaa', '.bb.', '.bb.', '.bb.', '.bb.', '.bb.', 'aaaa'];
const TREE = ['.ggg.', 'ggggg', 'ggggg', '.gfg.', '..f..', '..f..', '.fff.'];
const CLOUDLET = ['..ee..', '.eeee.', 'eeeeee'];
const SPIRE = ['..c..', '..c..', '.ccc.', '.chc.', 'ccccc', 'ccccc'];
const CHAIN = ['d..', '.d.', 'd..', '.d.', 'd..', 'cc.'];
const SHRINE = ['..aaaaa..', '.abbbbba.', '..abcba..', '...abba...', '...abba...', '..abcbba..', '..abbbba..', '.abbbbbba.', 'aabbbbbbaa'];
const RECORD = ['...a...', '..aba..', '.ababa.', 'abacaba', 'abacaba', 'abacaba', '.ababa.', '..bbb..', '..b.b..'];

const diamond = (g, x, y, rx, ry) => g.poly([x, x + rx, x, x - rx], [y - ry, y, y + ry, y]);
let last = { ws: null, viewer: null, camX: 0, camY: 0 };

export function paintEmpyrean(g, ws, cx, cy, clock, viewer) {
  last = { ws, viewer, camX: cx, camY: cy };
  if (Boss.fighting(ws) && viewer?.puppet) return paintStage(g, ws, clock);
  const risen = ws.won && ws.after >= 1;
  const on = (x, y, pad) => x - cx > -pad && y - cy > -pad && x - cx < W + pad && y - cy < H + pad;
  const wy = E.PAD.y, wx = E.WX;
  const q = pixelled(g, -Math.round(cx), -Math.round(cy), 3); // for shapes: square pixels that stay put on the ground
  cachedPixels(g, `empyrean ${risen}`, 10, cx, cy, (i, j) => {
    const x = i * 10 + 5, y = j * 10 + 5, e = E.edge(x);
    if (y < e || risen) {
      if (y > e - 30 && !risen) return CLOUD[4];
      const land = groundOf(ws, i, j, x, y);
      if (land) return land;
      const n = fbm(x, y, 260, 602);
      return CLOUD[n > 0.62 ? 2 : n < 0.38 ? 3 : hash(i, j, 603) > 0.95 ? 1 : 0];
    }
    if (y < e + 30) return ROCK[5];
    const c = Math.abs(noise(x / 500, y / 500, 604) - 0.5);
    if (c < 0.007) return ROCK[(i + j) % 7 === 0 ? 5 : 4]; // lava cracks
    const land = groundOf(ws, i, j, x, y);
    if (land) return land;
    const n = noise(x / 120, y / 120, 606);
    return ROCK[n > 0.66 ? 2 : n < 0.3 ? 1 : hash(i, j, 607) > 0.96 ? 3 : 0];
  });
  if (ws.won && !risen) { // the light running down into the fire
    g.color(255, 244, 214, 235 * ws.after);
    g.fill(0, 0, W, H);
  }
  // beyond the edges of the land
  if (cy < E.top(ws)) { g.color(255, 252, 240); g.fill(0, 0, W, E.top(ws) - cy); }
  if (cy + H > E.bottom(ws)) { g.color(16, 2, 2); g.fill(0, E.bottom(ws) - cy, W, H - (E.bottom(ws) - cy)); }
  // heaven: pillars, white trees, little clouds; hell: rock spires and chains
  scatter(520, 621, 0.4, 200, cx, cy, (x, y, h) => {
    if (Math.hypot(x - wx, y - wy) < 900 || Math.hypot(x - E.HEAVEN.x, y - E.HEAVEN.y) < 600 || Math.hypot(x - E.PAD.x, y - E.PAD.y) < 300 || y < E.top(ws) || y > E.bottom(ws)) return;
    if (E.heaven(ws, x, y)) apart(`pillar ${x},${y}`, () => sprite(g, h < 0.13 ? PILLAR : h < 0.26 ? TREE : CLOUDLET, PAL, x - cx, y - cy, 7, h > 0.3));
    else if (!ws.won) apart(`spire ${x},${y}`, () => sprite(g, h < 0.2 ? SPIRE : CHAIN, PAL, x - cx, y - cy, 7, h > 0.3));
  });
  if (!ws.won) {
    scatter(700, 611, 0.4, 120, cx, cy, (x, y, h) => { // fire vents
      if (E.heaven(ws, x, y) || Math.hypot(x - E.PAD.x, y - E.PAD.y) <= 500 || (Math.abs(x - wx) < 750 && Math.abs(y - wy) < 800)) return;
      const v = E.vent(h, ws.clock), a = x - cx, b = y - cy;
      q.color(20, 6, 4); diamond(q, a, b, 44, 18);
      if (v > 0.3) { q.color(255, 140, 40, v * 120); diamond(q, a, b, 64, 30); }
      if (v > 0.6) {
        for (let k = 0; k < 6; k++) {
          g.color(...(k % 2 === 0 ? [255, 200, 60] : [255, 110, 30]));
          g.fill(a - 16 + k * 6, b - 40 - (k * 37 + clock * 3) % 90, 8, 26);
        }
      }
    });
  }
  // engraved records
  E.DEEDS.forEach(([, name], i) => {
    if (ws.deed[i] === E.NONE) return;
    const [x, y] = E.spot(ws, i);
    if (!on(x, y, 120)) return;
    const up = ws.deed[i] === E.HELPED || ws.atoned[i];
    apart(`record ${i}`, () => {
    if (up) { q.color(255, 236, 160, 50); diamond(q, x - cx, y - cy - 40, 76, 92); }
    q.color(0, 0, 0, 60); diamond(q, x - cx, y - cy, 34, 10);
    sprite(g, RECORD, up ? GOLD : RED, x - cx, y - cy, 6);
    g.shadowed(name, x - cx - textWidth(name) / 2, y - cy - 80, 1, up ? rgb(255, 236, 170) : rgb(255, 140, 120));
    });
    if (ws.atoneWho === i) holdBar(g, x - cx, y - cy - 44, ws.atoneT / E.ATONE);
  });
  // the eight trial shrines: a pillar with a lit bowl, gold in the light and red in the fire; the bowl fills as you hold E
  (ws.trial ?? []).forEach((done, i) => {
    const [x, y] = E.trialSpot(ws, i);
    if (!on(x, y, 160)) return;
    const up = E.heaven(ws, x, y), pal = up ? GOLD : RED, name = E.TRIALS[i][0], fill = done ? 1 : (ws.trialT?.[i] ?? 0) / E.TRIAL_TICKS;
    apart(`trial ${i}`, () => {
      q.color(0, 0, 0, 60); diamond(q, x - cx, y - cy, 44, 12);
      sprite(g, SHRINE, pal, x - cx, y - cy, 6);
      const bx = Math.round((x - cx) / 3) * 3, by = Math.round((y - cy - 108) / 3) * 3, lit = Math.floor(fill * 4);
      for (let k = 0; k < 4; k++) { g.color(...(k < lit || done ? (up ? [255, 236, 160] : [255, 150, 60]) : [60, 52, 60])); g.fill(bx - 12 + k * 6, by, 6, 6); }
      if (done || fill > 0) { const f = Math.floor(clock / 6 + i) % 3; g.color(...(up ? [255, 250, 220] : [255, 210, 90])); g.fill(bx - 3, by - 12 - f * 3, 6, 6 + f * 3); }
      g.shadowed(name, x - cx - textWidth(name) / 2, y - cy - 132, 1, done ? rgb(160, 240, 170) : up ? rgb(255, 236, 170) : rgb(255, 140, 120));
    });
    if (!done && ws.trialWho === i) holdBar(g, x - cx, y - cy - 150, fill);
  });
  if (on(wx, wy, 1100)) apart('great stage', () => paintGreatStage(g, wx - cx, wy - cy, clock, { locked: !ws.won && E.locked(ws), beaten: ws.won }));
  if (ws.won && on(E.HEAVEN.x, E.HEAVEN.y, 900)) apart('gates', () => paintGates(g, E.HEAVEN.x - cx, E.HEAVEN.y - cy, clock));
  if (risen) paintHeaven(g, ws, cx, cy, clock, viewer, E.DEEDS);
}

export function shadeEmpyrean(g, ws, x, y, clock, player) {
  if (Boss.fighting(ws) && player.puppet) return overStage(g, ws, player, clock);
  const light = E.heaven(ws, player.x, player.y);
  g.color(...(light ? [255, 240, 200, 24] : [120, 20, 0, 40]));
  g.fill(0, 0, W, H);
  if (ws.won) paintEnding(g, ws.wonT ?? 0);
}

/** While you fight the Puppet Master the view holds still on his stage, and the notepad is put away. */
export const cameraEmpyrean = (ws, player) => (Boss.fighting(ws) && player.puppet ? Boss.ARENA : null);

export const bannerEmpyrean = () => null;

/** The gold arrow to the next thing, when it is off the screen. */
export function hudEmpyrean(g, ws) {
  if (ws?.won && ws.after >= 1 && last.viewer && !Boss.fighting(ws)) hudHeaven(g, ws, last.viewer);
  const v = last.viewer, to = ws && E.empyrean.next(ws);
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
