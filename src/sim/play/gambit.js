// Auto play on Gambit: the notepad's lost pawns, rogue captures and boards. The story, and its game of chess,
// are marked optional there and are left to you. The map is too big for one search on foot, so the way is found
// square by square first and then walked a few squares at a time.

import { TILE, TX, TY, AREAS, PAWN_T, regionAt } from '../gambit.js';
import { shipPlace } from '../primer.js';
import { DEF } from '../gambitquest.js';
import { questJob } from './kitplay.js';
import { NAV } from './nav.js';

const SAMPLES = [[120, 120], [120, 190], [120, 50], [50, 120], [190, 120]];
const tileOf = p => [Math.floor(p.x / TILE), Math.floor(p.y / TILE)];

/** The squares from where you stand to the nearest one `goal(x, y)` likes, as points to walk through. */
export function route(h, goal) {
  const blocked = h.blocked();
  const spot = (x, y) => {
    const s = SAMPLES.find(([i, j]) => !blocked(x * TILE + i, y * TILE + j));
    return s ? { x: x * TILE + s[0], y: y * TILE + s[1] } : null;
  };
  const [sx, sy] = tileOf(h.me), start = sy * TX + sx;
  const came = new Map([[start, -1]]), queue = [start], spots = new Map();
  for (let at = 0; at < queue.length; at++) {
    const k = queue[at], x = k % TX, y = Math.floor(k / TX);
    if (goal(x, y)) {
      const tiles = [];
      for (let n = k; n !== start; n = came.get(n)) tiles.push(n);
      tiles.reverse();
      // a point at every turn, and no leg longer than three squares
      const out = [];
      let run = 0;
      for (let i = 0; i < tiles.length; i++) {
        const before = i ? tiles[i - 1] : start, after = tiles[i + 1];
        if (++run >= 3 || after === undefined || after - tiles[i] !== tiles[i] - before) { out.push(spots.get(tiles[i])); run = 0; }
      }
      return out;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, n = ny * TX + nx;
      if (nx < 0 || ny < 0 || nx >= TX || ny >= TY || came.has(n)) continue;
      const p = spot(nx, ny);
      if (!p && !(goal(nx, ny) && regionAt(nx, ny))) continue;
      came.set(n, k);
      spots.set(n, p ?? { x: nx * TILE + 120, y: ny * TILE + 120 });
      queue.push(n);
    }
  }
  return null;
}

export function* travel(h, points, stop = null) {
  for (const p of points) {
    if (stop?.()) return;
    yield* h.walk(p, 40, stop);
  }
}

/** The long way back to the hatch. */
function* home(h) {
  const place = shipPlace(h.state), door = { x: place.doorX, y: place.ground + (place.up ? -60 : 60) };
  const [dx, dy] = tileOf(door);
  const points = route(h, (x, y) => Math.abs(x - dx) <= 1 && Math.abs(y - dy) <= 1);
  if (points) yield* travel(h, points, () => Math.hypot(h.me.x - door.x, h.me.y - door.y) < 400);
}

export function* gambit(h) {
  const ws = h.ws, missed = new Set();
  for (let tries = 0; tries < 200; tries++) {
    const areas = AREAS.filter(b => !ws.seen[b]);
    const pawns = PAWN_T.map((t, k) => k).filter(k => !ws.pawns[k]);
    const hunting = ws.captures < 5;
    if (!areas.length && !pawns.length && !hunting) break;
    const pawnAt = (x, y) => pawns.find(k => PAWN_T[k][0] === x && PAWN_T[k][1] === y);
    const rogueAt = (x, y) => (hunting ? ws.rogues.findIndex((g, i) => g.dead === 0 && g.x === x && g.y === y && !missed.has(i)) : -1);
    const points = route(h, (x, y) => areas.includes(regionAt(x, y)) || pawnAt(x, y) !== undefined || rogueAt(x, y) >= 0);
    if (!points) { missed.clear(); yield* h.wait(100); continue; }
    if (!points.length) points.push({ x: h.me.x, y: h.me.y });
    const [tx, ty] = tileOf(points.at(-1));
    const pawn = pawnAt(tx, ty), rogue = rogueAt(tx, ty);
    if (rogue >= 0) {
      const g = ws.rogues[rogue], centre = () => ({ x: g.x * TILE + 120, y: g.y * TILE + 120 });
      const had = ws.captures;
      yield* travel(h, points.slice(0, -1), () => g.dead > 0);
      for (let i = 0; i < 12 && ws.captures === had && g.dead === 0; i++) {
        if (Math.hypot(centre().x - h.me.x, centre().y - h.me.y) > 900) break; // it has gone: find another
        const x = g.x, y = g.y;
        const there = yield* h.walk(centre, 40, () => g.x !== x || g.y !== y || g.dead > 0);
        if (there) yield* h.use();
      }
      if (ws.captures === had) missed.add(rogue);
      else missed.clear();
    } else if (pawn !== undefined) {
      yield* travel(h, points.slice(0, -1));
      const t = PAWN_T[pawn], at = { x: t[0] * TILE + 120, y: t[1] * TILE + 126 };
      for (let i = 0; i < 4 && !ws.pawns[pawn]; i++) {
        yield* h.walk(at, 70);
        yield* h.use();
      }
    } else {
      const want = regionAt(tx, ty);
      yield* travel(h, points, () => ws.seen[want]);
      yield* h.walk({ x: tx * TILE + 120, y: ty * TILE + 120 }, 60, () => ws.seen[want]);
    }
  }
  yield* questJob(h, DEF);
}
// Long walks here go square by square (the map is chasms and boards); the last stretch is the ordinary walk.
NAV.Gambit = {
  should: (h, to) => Math.hypot(h.me.x - to.x, h.me.y - to.y) > 1400,
  *go(h, goal, r, stop) {
    for (let tries = 0; tries < 8; tries++) {
      const g = goal();
      if (!g || stop?.() || h.me.area !== 'planet' || Math.hypot(h.me.x - g.x, h.me.y - g.y) <= 1400) break;
      const [gx, gy] = tileOf(g);
      const points = route(h, (x, y) => Math.abs(x - gx) <= 1 && Math.abs(y - gy) <= 1);
      if (!points) { yield* h.wait(20); continue; }
      yield* travel(h, points, () => stop?.() || Math.hypot(h.me.x - g.x, h.me.y - g.y) <= 1400);
    }
    const g = goal();
    return g && Math.hypot(h.me.x - g.x, h.me.y - g.y) <= 1400 ? yield* h.walk(goal, r, stop) : false;
  },
};

gambit.home = home;
