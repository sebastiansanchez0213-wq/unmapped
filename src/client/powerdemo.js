// Little moving pictures of the newest powers: you, doing it over and over. It is the real thing: everything in them comes
// from sim/moves.js and sim/movesnew.js. Two uses: over the "take it?" question when you find one (in a tiny world of its own,
// on the yard's tiles, with straw dummies), and in _powers.html on each power's own planet.

import { TICK_MS } from '../sim/space.js';
import { movesCommand, movesTick } from '../sim/moves.js';
import { standingProving } from './provingart.js';
import { drawMoves } from './moveart.js';
import { drawCrewMember } from './outfitart.js';

/**
 * What is done in each, tick by tick. loop: how long it takes. straw: the dummies in the yard, from where you begin.
 * act(t, s): s.keys(x, y), s.press(dx, dy) and s.aim(dx, dy), measured from where you began.
 */
export const SHOWS = {
  riptide: {
    loop: 250, straw: [[330, -70], [420, 60]],
    act(t, s) {
      if (t === 12) { s.keys(1, 0); s.press(300, 0); }
      if (t === 36) s.keys(1, 1);
      if (t === 48) s.keys(1, -1);
      if (t === 66) s.keys(1, 0);
      if (t === 84) s.keys(0, 0);
      if (t === 104) s.keys(-1, 0);
      if (t === 128) s.keys(-1, 0);
      if (t === 190) s.keys(0, 0);
    },
  },
};

Object.assign(SHOWS, {
  snowball: {
    loop: 200, straw: [[190, -8], [300, 24], [430, -20], [560, 20], [680, 20], [760, 110], [790, -10]],
    act(t, s) { if (t === 14) s.press(400, 10); if (t === 44) s.aim(900, 60); if (t === 104) s.press(600, 0); },
  },
  iceslide: {
    loop: 220, straw: [[120, 0], [230, 14], [330, -8]],
    act(t, s) { if (t === 12) { s.keys(1, 0); s.press(300, 0); } if (t === 40) s.keys(0, 0); if (t === 74) s.keys(-1, 0); if (t === 130) s.keys(0, 0); },
  },
  quiet: {
    loop: 300, straw: [[230, 0], [120, -70], [90, 70]],
    act(t, s) { if (t === 24) s.press(200, 0); if (t === 60) s.keys(1, 0); if (t === 104) s.keys(0, 0); if (t === 150) s.keys(-1, 0); if (t === 196) s.keys(0, 0); if (t === 232) s.press(200, 0); },
  },
  bell: {
    loop: 250, straw: [[170, 0], [110, 90], [250, 60], [330, -40]],
    act(t, s) { if (t === 10) s.press(170, 0); if (t === 36) s.keys(1, 0); if (t === 56) s.keys(0, 0); if ([74, 104, 134, 164].includes(t)) s.hit(170, 0); },
  },
  strings: {
    loop: 330, straw: [[210, 70], [330, -60], [450, 60]],
    act(t, s) { if (t === 14) s.press(200, 0); if (t === 40) s.keys(1, 0); if (t === 74) s.keys(1, 1); if (t === 92) s.keys(1, -1); if (t === 122) s.keys(1, 0); if (t === 150) s.keys(0, 0); if (t === 176) s.keys(-1, 0); if (t === 280) s.keys(0, 0); },
  },
  geyser: {
    loop: 230, straw: [[190, 10], [250, 40], [330, -30]],
    act(t, s) { if (t === 12) s.press(190, 10); if (t === 96) { s.keys(1, 0); s.press(-60, -200); } if (t === 150) s.keys(0, 0); },
  },
  doll: {
    loop: 260, straw: [[190, 0], [250, 60], [240, -60]],
    act(t, s) { if (t === 12) s.press(110, 0); if (t === 30) s.keys(-1, 0); if (t === 66) s.keys(0, 0); if (t === 120) s.press(0, 0); if (t === 160) s.press(0, 0); },
  },
});

Object.assign(SHOWS, {
  magnet: {
    loop: 130, straw: [[50, -62], [228, -40], [196, 72], [58, 78], [250, 18]],
    act(t, s) { if (t === 12) s.press(132, 14); },
  },
  shards: {
    loop: 330, straw: [[130, -50], [200, 50], [310, -30], [400, 60]],
    act(t, s) { if (t === 12) s.press(200, 0); if (t === 50) s.keys(1, 0); if (t === 150) s.keys(0, 0); if (t === 190) s.keys(-1, 0); if (t === 290) s.keys(0, 0); },
  },
  spores: {
    loop: 300, straw: [[84, -46], [196, 12], [112, 58], [214, -58]],
    act(t, s) { if (t === 12) s.press(136, 0); },
  },
  roots: {
    loop: 240, straw: [[96, -44], [176, 34], [222, -50]],
    act(t, s) { if (t === 12) s.press(140, 0); },
  },
  burrow: {
    loop: 190, straw: [[240, -40], [310, 40], [370, -20]],
    act(t, s) { if (t === 12) { s.press(200, 0); s.keys(1, 0); } if (t === 62) s.keys(0, 0); if (t === 140) s.keys(-1, 0); if (t === 178) s.keys(0, 0); },
  },
  grafts: {
    loop: 300, straw: [[150, -40], [200, 40], [110, 60]],
    act(t, s) { if (t === 12) s.press(140, 10); },
  },
  scrap: {
    loop: 260, straw: [[120, -14], [170, 40], [200, -50]],
    act(t, s) { if (t === 12) s.press(0, 0); if (t === 48) s.keys(1, 0); if (t === 80) s.keys(0, 0); if (t === 140) s.press(0, 0); if (t === 180) s.keys(-1, 0); if (t === 212) s.keys(0, 0); },
  },
  bloodrush: {
    loop: 420, straw: [[130, 0], [210, -40], [230, 40]],
    act(t, s) { if (t === 12) s.press(0, 0); if (t === 40) s.keys(1, 0); if (t === 56) s.keys(0, 0); if ([70, 100, 130].includes(t)) s.hit(220, 0); if (t === 200) s.keys(-1, 0); if (t === 216) s.keys(0, 0); },
  },
  strider: {
    loop: 260, straw: [[210, 0], [270, 44], [150, -60]],
    act(t, s) { if (t === 12) s.press(0, 0); if (t === 40) s.keys(1, 0); if (t === 80) s.keys(0, 0); if (t === 130) s.keys(-1, 0); if (t === 170) s.keys(0, 0); if (t === 200) s.press(0, 0); },
  },
});

const ASIDE = { magnet: 78, spores: 78, roots: 80 }; // (these land a little way off: look between you and the place)
/** What to watch in a showing: the thing itself, if it goes off without you. */
export function eye(state, me, id) {
  const f = id === 'snowball' ? state.moveFx?.find(q => q.kind === id) : null, b = id === 'snowball' && !f ? state.moveFx?.find(q => q.kind === 'snowburst') : null, q = f ?? b;
  return q ? [q.x * 0.9 + me.x * 0.1 + 20, q.y * 0.9 + me.y * 0.1 - 20] : [me.x + (ASIDE[id] ?? 30), me.y - (id === 'magnet' ? 22 : 10) - (me.hurl ? (me.floatY ?? 0) * 0.7 : 0)];
}

/** The controls a showing has over its player. */
export const hands = (state, me, id, slot, send) => { const x0 = me.x, y0 = me.y; return { me, keys: (x, y) => send({ type: 'keys', x, y, e: false, shift: false }), press: (dx, dy) => send({ type: 'move', slot, ax: x0 + dx, ay: y0 + dy }), hit: (dx, dy) => send({ type: 'move', slot: 0, ax: x0 + dx, ay: y0 + dy }), aim: (dx, dy) => send({ type: 'moveAim', ax: x0 + dx, ay: y0 + dy }) }; };

const SHADES = ['#323c64', '#3a4672'], AT = [900, 1100];
let show = null; // { id, state, ws, you, t, at, cam }
function begin(id) {
  const spec = SHOWS[id], bags = (spec.straw ?? []).map(([dx, dy]) => ({ kind: 'dummy', x: AT[0] + dx, y: AT[1] + dy, hx: AT[0] + dx, hy: AT[1] + dy, vx: 0, vy: 0, hp: 60, max: 60, hurt: 0, held: 0, down: 0, last: 0, taken: 0 }));
  const ws = { clock: 0, total: 0, bags }, you = { id: 'demo', x: AT[0], y: AT[1], area: 'planet', face: 'right', keys: { x: 0, y: 0 }, kit: { slots: ['slash', id], cool: [0, 0, 0], n: 0 } };
  const state = { tick: 1, landed: 'Proving', worlds: { Proving: ws }, players: { demo: you }, primer: { drops: [], bag: [] }, hidden: { Proving: [] }, moved: {}, moveFx: [], moveN: 0 };
  const s = { id, state, ws, you, t: 0, at: performance.now(), cam: eye(state, you, id) };
  s.hands = hands(state, you, id, 1, c => (c.type === 'keys' ? Object.assign(you.keys, { x: c.x, y: c.y }) : movesCommand(state, you, c)));
  return s;
}
function tick(s) {
  const { you, state, ws } = s;
  s.t++; state.tick++; ws.clock++;
  SHOWS[s.id].act(s.t, s.hands);
  movesTick(state);
  if (you.frozen > 0) you.frozen--; else if (!you.power && !you.hurl) { you.x += you.keys.x * 3; you.y += you.keys.y * 3; if (you.keys.x || you.keys.y) you.face = you.keys.x < 0 ? 'left' : you.keys.x > 0 ? 'right' : you.keys.y < 0 ? 'up' : 'down'; }
  if (you.power) { if (++you.power.t > you.power.life) { delete you.power; delete you.floatY; } }
  for (const b of ws.bags) { if (b.hurt) b.hurt--; b.taken = 0; if (b.held > 0) { b.held--; continue; } b.vx = (b.vx + (b.hx - b.x) * 0.02) * 0.86; b.vy = (b.vy + (b.hy - b.y) * 0.02) * 0.86; b.x += b.vx; b.y += b.vy; }
}
/** Is there one for this power? */
export const hasDemo = id => !!SHOWS[id];
/** Draws the showing of a power in the box at (x, y), w by h. */
export function drawPowerDemo(g, outfit, id, x, y, w, h) {
  const now = performance.now(), ctx = g.ctx;
  if (!show || show.id !== id || now - show.at > 1000) show = begin(id);
  for (let n = 0; now - show.at >= TICK_MS && n < 10; n++) { show.at += TICK_MS; tick(show); if (show.t >= SHOWS[id].loop) show = { ...begin(id), at: show.at }; }
  const { state, ws, you, cam } = show;
  const [ex, ey] = eye(state, you, id);
  cam[0] += (ex - cam[0]) * 0.1; cam[1] += (ey - cam[1]) * 0.1;
  const vx = Math.round(cam[0] - w / 2), vy = Math.round(cam[1] - h / 2), cx = vx - x, cy = vy - y;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  for (let j = Math.floor(vy / 48); j * 48 < vy + h; j++) for (let i = Math.floor(vx / 48); i * 48 < vx + w; i++) { ctx.fillStyle = SHADES[(i + j) & 1]; ctx.fillRect(i * 48 - cx, j * 48 - cy, 48, 48); }
  const quiet = { ...state, moveFx: state.moveFx.map(f => ({ ...f, n: -f.n })) }; // (never "new", so the showing makes no sound)
  drawMoves(ctx, quiet, cx, cy, show.t, 'Proving', 'ground');
  const list = [...standingProving(g, ws, cx, cy), { y: you.y, draw: () => you.dug ? null : drawCrewMember(ctx, outfit, Math.round(you.x - cx), Math.round(you.y - cy - (you.floatY ?? 0)), 60, you.face, false, 0) }];
  list.sort((a, b) => a.y - b.y).forEach(o => o.draw());
  drawMoves(ctx, quiet, cx, cy, show.t, 'Proving', 'air');
  ctx.restore();
}
