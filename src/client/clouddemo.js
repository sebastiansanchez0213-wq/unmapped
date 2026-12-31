// The little moving picture over the "which cloud shot?" question: you, throwing the kind on offer at four straw dummies, over and
// over. It is the real thing: the throw, the flight, the arcs, the bursts and the damage all come from sim/moves.js, in a tiny
// world of its own that nothing else can see.

import { TICK_MS } from '../sim/space.js';
import { movesCommand, movesTick } from '../sim/moves.js';
import { CLOUD_KINDS } from '../sim/works.js';
import { standingProving } from './provingart.js';
import { drawMoves } from './moveart.js';
import { drawCrewMember } from './outfitart.js';
import { textWidth } from './pixeltext.js';
import { rgb } from './g.js';

export const DEMO_H = 248;
const LOOP = 120, THROW = 14; // ticks to a showing, and when the cloud leaves your hand
const YOU = [70, 176];
const STRAW = [[320, 176], [460, 176], [378, 140], [378, 232]]; // the one you aim at, one behind it, and one to each side
const SHADES = ['#323c64', '#3a4672'];

let show = null; // { kind, state, ws, at }

function begin(kind) {
  const bags = STRAW.map(([x, y]) => ({ kind: 'dummy', x, y, hx: x, hy: y, vx: 0, vy: 0, hp: 40, max: 40, hurt: 0, held: 0, down: 0, last: 0, taken: 0 }));
  const ws = { clock: 0, total: 0, bags };
  const you = { id: 'demo', x: YOU[0], y: YOU[1], area: 'planet', face: 'right', keys: { x: 0, y: 0 }, kit: { slots: ['slash', 'rod'], cool: [0, 0, 0], n: 0, cloud: kind } };
  const state = { tick: 1, landed: 'Proving', worlds: { Proving: ws }, players: { demo: you }, primer: { drops: [], bag: [] }, hidden: { Proving: [] }, moved: {}, moveFx: [], moveN: 0 };
  return { kind, state, ws, you, t: 0, at: performance.now() };
}

function tick(s) {
  s.t++;
  s.state.tick++;
  s.ws.clock++;
  if (s.t === THROW) movesCommand(s.state, s.you, { type: 'move', slot: 1, ax: STRAW[0][0], ay: STRAW[0][1] - 14 });
  movesTick(s.state);
  for (const b of s.ws.bags) { // knocked about, and back to where it stood
    if (b.hurt) b.hurt--;
    b.taken = 0; // (no running total under each)
    b.vx = (b.vx + (b.hx - b.x) * 0.04) * 0.86;
    b.vy = (b.vy + (b.hy - b.y) * 0.04) * 0.86;
    b.x += b.vx;
    b.y += b.vy;
  }
}

/** Draws the showing of `player`'s kind of cloud in the box at (x, y), `w` wide and DEMO_H tall. */
export function drawCloudDemo(g, player, x, y, w) {
  const kind = player.kit?.cloud ?? null, now = performance.now(), ctx = g.ctx;
  if (!show || show.kind !== kind || now - show.at > 1000) show = begin(kind);
  for (let n = 0; now - show.at >= TICK_MS && n < 10; n++) {
    show.at += TICK_MS;
    tick(show);
    if (show.t >= LOOP) show = { ...begin(kind), at: show.at };
  }
  const { state, ws, you } = show, cx = -x, cy = -y;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, DEMO_H); ctx.clip();
  for (let j = 0; j * 48 < DEMO_H; j++) for (let i = 0; i * 48 < w; i++) { ctx.fillStyle = SHADES[(i + j) % 2]; ctx.fillRect(x + i * 48, y + j * 48, 48, 48); }
  const list = [...standingProving(g, ws, cx, cy), { y: you.y, draw: () => drawCrewMember(ctx, player.outfit, you.x - cx, you.y - cy, 60, 'right', false, 0) }];
  list.sort((a, b) => a.y - b.y).forEach(o => o.draw());
  const quiet = { ...state, moveN: Infinity, moveFx: state.moveFx.map(f => ({ ...f, n: 0 })) }; // (n 0: heard already, so the showing makes no sound)
  drawMoves(ctx, quiet, cx, cy, show.t, 'Proving', 'ground');
  drawMoves(ctx, quiet, cx, cy, show.t, 'Proving', 'air');
  const i = Math.max(0, CLOUD_KINDS.findIndex(q => q[0] === kind)), count = `${i + 1} OF ${CLOUD_KINDS.length}`;
  g.shadowed(CLOUD_KINDS[i][1], x + 12, y + 12, 2, rgb(255, 232, 144));
  g.shadowed(count, x + w - 12 - textWidth(count, 1), y + 14, 1, '#fff');
  ctx.restore();
  g.color(190, 160, 255); g.rect(x, y, w - 1, DEMO_H - 1);
}
