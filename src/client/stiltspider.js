// The STILT SPIDER of Corona: harmless, and insanely tall. It walks a slow round by the landing place, so its legs go
// past you and up off the top of the screen. Stand still between them and the view climbs until you see its face.
// The picture is the one the player made, the legs drawn out long (assets/art/corona/stiltspider.png, a dot to a block).

import { VIEW_W, VIEW_H } from '../sim/space.js';
import { frame } from './gameart.js';

const S = 3, SPLIT = 140, LEFT = 72, RIGHT = 112; // rows: body and knees above SPLIT; columns: left legs, thread, right legs
const picture = () => frame('corona/stiltspider', 1);
// where each foot is in the picture: its column, and how many rows short of the bottom it ends (the back ones end higher)
const FEET = [[[30, 16], [47, 1], [66, 42]], [[124, 42], [135, 1], [150, 16]]];
const snap = v => Math.round(v / S) * S;

/** Where it stands at a tick: the spot on the ground in the middle of its feet. */
export function spiderAt(clock) {
  const a = clock * 0.00055 + 2.4;
  return [34960 + Math.cos(a) * 920, 22990 + Math.sin(a) * 520];
}

let head = null;
/** Its body and face by themselves, for the gallery. */
export function spiderHead() {
  const img = picture();
  if (head || !img) return head;
  head = Object.assign(document.createElement('canvas'), { width: img.width * 2, height: SPLIT * 2 });
  const c = head.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.drawImage(img, 0, 0, img.width, SPLIT, 0, 0, img.width * 2, SPLIT * 2);
  return head;
}

const under = (p, fx, fy) => !!p && !p.coronaDeep && !p.vride && !p.mounted && Math.abs(p.x - fx) < 330 && p.y > fy - 260 && p.y < fy + 280;

function shade(ctx, x, y) {
  ctx.fillStyle = 'rgba(30,0,10,0.2)';
  for (let row = -48; row < 48; row += 6) {
    const half = snap(250 * Math.sqrt(1 - ((row + 3) / 48) ** 2));
    ctx.fillRect(x - half, y + row, half * 2, 6);
  }
}

function draw(g, camX, camY, clock, viewer) {
  const img = picture();
  if (!img) return;
  const [fx, fy] = spiderAt(clock), W = img.width, H = img.height;
  const x = snap(fx - camX) - W * S / 2, y = snap(fy - camY) - H * S;
  if (x > VIEW_W || x + W * S < 0 || y > VIEW_H || y + H * S + 60 < 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  shade(ctx, x + W * S / 2, snap(fy - camY) - 12);
  // it walks: one side's legs lift and swing while the other side's stand, the body rising a little with each step
  const step = clock * 0.035, bob = Math.round(Math.sin(step * 2)) * S, long = (H - SPLIT) * S;
  const sides = [[0, LEFT, step], [RIGHT, W, step + Math.PI]].map(([from, to, at]) => [from, to, Math.cos(at) * 15, Math.max(0, Math.sin(at)) * 24]);
  ctx.fillStyle = 'rgba(30,0,10,0.34)'; // where each foot is (or is about to be) set down
  sides.forEach(([, , swing, lift], side) => {
    for (const [col, short] of FEET[side]) {
      const px = snap(x + col * S + swing), py = y + (H - short) * S, wide = lift > 8 ? 9 : 15;
      ctx.fillRect(px - wide, py - 3, wide * 2, 6);
      ctx.fillRect(px - wide + 6, py - 6, wide * 2 - 12, 12);
    }
  });
  for (const [from, to, swing, lift] of sides) {
    ctx.save();
    ctx.translate(x, y + SPLIT * S + bob);
    ctx.transform(1, 0, swing / long, (long - lift - bob) / long, 0, 0); // (hung from the knees: only the feet move far)
    ctx.drawImage(img, from, SPLIT, to - from, H - SPLIT, from * S, 0, (to - from) * S, long);
    ctx.restore();
  }
  for (let row = SPLIT; row < H; row += 12) { // the thread it trails, stirring
    const deep = Math.min(12, H - row), sway = Math.round(Math.sin(clock * 0.022 + row * 0.014) * (row - SPLIT) / (H - SPLIT) * 5) * S;
    ctx.drawImage(img, LEFT, row, RIGHT - LEFT, deep, x + LEFT * S + sway, y + row * S + bob, (RIGHT - LEFT) * S, deep * S);
  }
  ctx.drawImage(img, 0, 0, W, SPLIT, x, y + bob, W * S, SPLIT * S);
  ctx.restore();
  if (under(viewer, fx, fy) && look === 0) g.label('STAND STILL TO LOOK UP', viewer.x - camX, viewer.y - camY - 76, 1, '#f3e9d8');
  else if (look > H * S * 0.7) g.label('STILT SPIDER', x + W * S / 2, y + 40 + bob, 1, '#f3e9d8');
}

/** It is a thing standing on the ground like any other: what is further south than its feet is drawn over it. */
export function standingSpider(g, ws, camX, camY, clock, viewer) {
  if (viewer?.coronaDeep) return [];
  return [{ y: spiderAt(clock)[1], draw: () => draw(g, camX, camY, clock, viewer) }];
}

let look = 0, still = 0, lastX = 0, lastY = 0;
/** How far the view has climbed above you: you stand still under it and it goes up to the face; you move, it drops. */
export function lookSpider(ws, p, clock) {
  const [fx, fy] = spiderAt(clock), img = picture();
  const moved = Math.abs(p.x - lastX) + Math.abs(p.y - lastY) > 0.5;
  lastX = p.x;
  lastY = p.y;
  still = img && !moved && under(p, fx, fy) ? still + 1 : 0;
  const to = still > 45 ? Math.max(0, p.y - (fy - img.height * S + 290)) : 0;
  look += Math.max(-220, Math.min(60, (to - look) * (to ? 0.04 : 0.18)));
  if (look < 1) look = 0;
  return Math.round(look);
}
