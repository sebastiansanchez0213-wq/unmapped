// The bot you can watch: it plays the whole of Osseon's story by itself, walking everywhere it needs to go.

import * as M from './map.js';
import * as Q from './quest.js';
import * as R from './roam.js';
import * as Rays from './rays.js';
import { roster } from './battle.js';

const SPEED = 8, CELL = 48;
const dist = (a, b, x, y) => Math.hypot(a - x, b - y);
const open = (x, y) => !M.blocked(x, y, () => true, true);

/** A way round the walls from you to (tx, ty): a list of points, or just the place itself. */
function route(x, y, tx, ty) {
  const x0 = Math.min(x, tx) - 600, y0 = Math.min(y, ty) - 600, w = Math.ceil((Math.abs(x - tx) + 1200) / CELL), h = Math.ceil((Math.abs(y - ty) + 1200) / CELL);
  const at = (i, j) => [x0 + i * CELL, y0 + j * CELL];
  const start = Math.round((x - x0) / CELL) + Math.round((y - y0) / CELL) * w;
  const from = new Map([[start, -1]]), queue = [start];
  for (let n = 0; n < queue.length; n++) {
    const c = queue[n], i = c % w, j = Math.floor(c / w), [px, py] = at(i, j);
    if (dist(px, py, tx, ty) < 60) {
      const path = [[tx, ty]];
      for (let k = c; k >= 0; k = from.get(k)) path.unshift(at(k % w, Math.floor(k / w)));
      return path;
    }
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const a = i + di, b = j + dj, k = a + b * w;
      if (a < 0 || b < 0 || a >= w || b >= h || from.has(k)) continue;
      const [qx, qy] = at(a, b);
      if (!open(qx, qy) || !open((px + qx) / 2, (py + qy) / 2)) continue;
      from.set(k, c);
      queue.push(k);
    }
  }
  return [[tx, ty]];
}

function walk(p, tx, ty, speed) {
  const d = dist(p.x, p.y, tx, ty);
  if (d < 1) return true;
  const k = Math.min(1, speed / d), dx = (tx - p.x) * k, dy = (ty - p.y) * k;
  p.x += dx;
  p.y += dy;
  p.moving = true;
  p.face = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
  return d <= speed;
}

export function tick(state, ws, p, world) {
  const b = ws.bot, o = roster(state);
  p.os ??= {};
  if (p.area !== 'planet') return;
  p.talk = null;
  p.moving = false;
  ws.god = true; // it came to show you the story, not to lose
  delete p.drift;
  const h = R.hero(o), cmd = c => world.command(state, ws, p, { type: 'os', ...c });
  if (R.offer(h)) cmd({ act: 'pick', n: 0 });
  if (ws.mount) { // on the ray whenever there is water under you
    const wet = M.coast(p.x, p.y) < 40 && M.terrain(p.x, p.y) === M.ACID;
    if (wet && ws.riding !== p.id) { ws.riding = p.id; ws.ray = { x: p.x, y: p.y, k: 6 }; }
    else if (!wet && M.coast(p.x, p.y) > 80) ws.riding = null;
  }
  const swing = (m, keep) => { // face it, circle it, cut it
    const f = R.body(o, p), a = state.tick / 45, d = dist(p.x, p.y, m.x, m.y) || 1;
    walk(p, m.x + Math.cos(a) * keep, m.y + Math.sin(a) * keep * 0.7, 5);
    f.face = [(m.x - p.x) / d, (m.y - p.y) / d];
    p.face = Math.abs(m.x - p.x) > Math.abs(m.y - p.y) ? (m.x < p.x ? 'left' : 'right') : m.y < p.y ? 'up' : 'down';
    cmd({ act: 'attack', k: 'click' });
  };
  if (ws.fight) { const boss = ws.mobs.find(m => m.boss); if (boss) swing(boss, 120); return; }
  if (b.wait > 0) { b.wait--; return; }
  const s = Q.current(ws, o);
  b.goal = s ? s.text(ws) : 'THE END';
  b.act = s ? Q.ACTS[s.act] : 'THE END';
  if (!s) return;
  const key = `${s.id} ${s.text(ws)}`; // if nothing changes for a few minutes, it gives itself a push
  if (key !== b.key) { b.key = key; b.at = state.tick; } else if (state.tick - b.at > 9000) { Q.skip(ws, o); b.pushed = (b.pushed ?? 0) + 1; return; }
  const quest = ws.mobs.find(m => m.quest && m.s !== 'die' && dist(p.x, p.y, m.x, m.y) < 750);
  if (quest) return swing(quest, quest.k === 'gullet' ? 130 : quest.k === 'champion' ? 95 : 70);
  const near = ws.mobs.find(m => !m.boss && m.k !== 'gullet' && m.s !== 'die' && m.s !== 'rise' && dist(p.x, p.y, m.x, m.y) < 130);
  if (near) return swing(near, 70);
  let [tx, ty] = s.at(ws, p);
  if (s.kind === 'tame') { const r = Rays.nearest(ws, p.x, p.y); if (r && dist(p.x, p.y, r.x, r.y) < 1400) [tx, ty] = [r.x, r.y]; }
  const d = dist(p.x, p.y, tx, ty);
  if (d > 1500) { // a long way: skip most of it
    const k = (d - 900) / d;
    p.x += (tx - p.x) * k;
    p.y += (ty - p.y) * k;
    b.path = null;
    b.wait = 40;
    if (ws.mount && M.coast(p.x, p.y) < 0) { ws.riding = p.id; ws.ray = { x: p.x, y: p.y, k: 6 }; }
    return;
  }
  const t = d < 120 ? world.target(state, ws, p) : null;
  const wanted = { sift: 'node', talk: 'person', bell: 'bell', gather: 'part', deliver: 'part', chimes: 'part', ring: 'ring', tame: 'tame' }[s.kind];
  if (t && t.what === wanted && (wanted !== 'person' || t.id === s.who)) {
    world.use(state, ws, p);
    b.path = null;
    b.wait = wanted === 'person' || wanted === 'bell' ? 220 : 35;
    return;
  }
  if (d < 30) { b.wait = 20; b.path = null; return; }
  if (!b.path?.length || dist(...b.to, tx, ty) > 80) { b.path = route(p.x, p.y, tx, ty); b.to = [tx, ty]; }
  if (walk(p, ...b.path[0], SPEED)) b.path.shift();
}
