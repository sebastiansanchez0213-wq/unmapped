// What the player in auto play can do: walk somewhere, press E, hold it, wait, answer. Everything goes
// through the same commands your own keys send. Each is a generator: one `yield` is one tick.

import { findPath } from './path.js';
import { NAV } from './nav.js';
import { WORLDS } from '../worlds.js';
import { shipPlace, inHull, solid as primerSolid } from '../primer.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function makeHands(state, send, id = 1) { // id: whose walking it is (1 you, 9 your alien)
  const me = () => state.players[id];
  const h = {
    state,
    get me() { return me(); },
    get ws() { return state.worlds[state.landed]; },
    send,
    keys(x = 0, y = 0, e = false, shift = false) { send({ type: 'keys', x, y, e, shift }); },
    near: (p, r) => dist(me(), p) <= r,

    *wait(ticks) {
      for (let i = 0; i < ticks; i++) { h.keys(); yield; }
    },
    /** Press E once. */
    *use() {
      h.keys();
      send({ type: 'use', past: true });
      yield* h.wait(8);
    },
    /** Hold E until `done()` (or for `max` ticks). */
    *hold(done, max = 600) {
      for (let i = 0; i < max && !done(); i++) { h.keys(0, 0, true); yield; }
      h.keys();
      yield;
    },
    /** How far one walking step goes here (a ray on the acid is quick). */
    pace: () => 3 * (WORLDS[state.landed]?.speed?.(h.ws, me()) ?? 1),
    /** How near counts as there: longer steps cannot land as exactly. */
    slack: () => Math.max(3, h.pace() * 0.55),
    /** Step toward a point, one axis at a time, for this tick. */
    step(p) {
      const wing = me().fly;
      if (wing) { // on wings: steer each way against how fast you are already going
        const press = (d, v) => (Math.abs(d - v * 10) > 10 ? Math.sign(d - v * 10) : 0);
        h.keys(press(p.x - me().x, wing.x), press(p.y - me().y, wing.y));
        return;
      }
      const way = me().drift, lead = 16; // riding with way on you: steer for where it is already carrying you
      const dx = p.x - me().x - (way ? way.x * lead : 0), dy = p.y - me().y - (way ? way.y * lead : 0), s = h.slack();
      const run = !me().winded && Math.hypot(dx, dy) > h.pace() * 6;
      if (Math.abs(dx) > s && (Math.abs(dx) >= Math.abs(dy) || Math.abs(dy) <= s)) h.keys(Math.sign(dx), 0, false, run);
      else if (Math.abs(dy) > s) h.keys(0, Math.sign(dy), false, run);
      else h.keys();
    },
    blocked() {
      const place = shipPlace(state), world = WORLDS[state.landed], ws = h.ws;
      const hull = (x, y) => inHull(state, place, x, y) || Math.hypot(x - place.console.x, (y - place.console.y) * 1.6) < 24;
      if (!world) return (x, y) => primerSolid(state.primer, x, y, place.console) || inHull(state, place, x, y);
      // the open hatch takes you aboard: not a way to walk through
      const hatch = (x, y) => state.hatch && Math.abs(x - place.doorX) <= 52 && (place.up ? y > place.ground : y < place.ground) && Math.abs(y - place.ground) < 40;
      return (x, y) => world.solid(ws, x, y, me()) || hull(x, y) || hatch(x, y) || h.never?.(x, y) === true; // never: deadly ground
    },
    /** Walk until within `r` of `to` (a point, or a function giving one). `stop()` ends it early. */
    *walk(to, r = 50, stop = null) {
      const goal = () => (typeof to === 'function' ? to() : to);
      const nav = NAV[state.landed];
      if (nav && goal() && nav.should(h, goal())) return yield* nav.go(h, goal, r, stop);
      let path = null, aimed = null, last = null, still = 0, tries = 0, planned = 0, bestGap = Infinity, lastGain = 0, watched = null, mark = 0;
      for (let t = 0; t < 60000; t++) {
        const g = goal();
        if (!g || !state.landed || me().area !== 'planet' || stop?.()) break;
        if (dist(me(), g) <= r) { h.keys(); return true; }
        if (!path || (t - planned > 90 && dist(g, aimed) > 120) || (last && dist(me(), last) > 60)) { // moved off, or whisked away
          planned = t;
          aimed = { x: g.x, y: g.y };
          path = findPath(h.blocked(), me(), aimed, Math.max(24, r - 8), 150000, h.avoid, undefined, tries > 0);
          if (path.length > 1) path.shift();
        }
        if (state.landed === 'Swarm' && t % 100 === 99) { // the swarm's current outpulls a walk: when it holds you, push it back (E on open ground) to go free for a while
          if (mark && dist(me(), g) > mark - 40) send({ type: 'use', past: true });
          mark = dist(me(), g);
        }
        const near = me().fly ? 44 : Math.max(6, h.slack() + 1);
        while (path.length && Math.abs(me().x - path[0].x) <= near && Math.abs(me().y - path[0].y) <= near) path.shift();
        h.step(path[0] ?? aimed);
        // a current can drag you off the way while you chase a waypoint behind you: if that waypoint is not getting nearer, look again
        const gap = path[0] ? dist(me(), path[0]) : 0;
        if (path[0] !== watched) { watched = path[0]; bestGap = Infinity; lastGain = t; }
        if (path[0] && gap < bestGap - 20) { bestGap = gap; lastGain = t; }
        else if (path[0] && t - lastGain > 150) { path = null; bestGap = Infinity; lastGain = t; }
        if (!path) bestGap = Infinity;
        if (last && dist(me(), last) < 0.5) still++;
        else still = 0;
        last = { x: me().x, y: me().y };
        if (still > 25) { // caught on a corner: step aside and look again
          const side = [[1, 0], [0, 1], [-1, 0], [0, -1]][tries++ % 4];
          for (let i = 0; i < 12; i++) { h.keys(side[0], side[1]); yield; }
          path = null;
          still = 0;
          if (tries > 12) break;
        }
        yield;
      }
      h.keys();
      return false;
    },
    /** A long walk: the whole way planned roughly (round the ship, and anything as big), then walked a stretch at a time. */
    *far(to, r = 60, stop = null) {
      for (let tries = 0; tries < 6 && dist(me(), to) > 700 && !stop?.(); tries++) {
        const path = findPath(h.blocked(), me(), to, 120, 60000, h.avoid, 128);
        // points no more than 600 apart along it
        const points = [];
        let since = path[0];
        for (let i = 1; i < path.length; i++) {
          const a = path[i - 1], b = path[i], d = dist(a, b);
          for (let s = 600 - dist(since, a); s > 0 && s < d && Math.hypot(a.x - since.x, a.y - since.y) < 600; s += 600) {
            points.push(since = { x: a.x + (b.x - a.x) * s / d, y: a.y + (b.y - a.y) * s / d });
          }
          if (dist(since, b) >= 400 || i === path.length - 1) points.push(since = b);
        }
        for (const p of points) {
          if (stop?.() || dist(me(), to) <= 700) break;
          yield* h.walk(p, 90, stop);
        }
      }
      if (!stop?.()) yield* h.walk(to, r, stop);
    },
    /** Walk up and press E. */
    *go(to, r = 60) {
      const there = yield* h.walk(to, r);
      yield* h.use();
      return there;
    },
    /** Run down something that flees: line up with it first, then go straight at it. */
    *chase(thing, r = 40, stop = null, max = 1500) {
      let last = null, still = 0;
      for (let t = 0; t < max && !stop?.(); t++) {
        const to = thing(), dx = to.x - me().x, dy = to.y - me().y;
        if (Math.hypot(dx, dy) <= r) break;
        const across = Math.abs(dx) < Math.abs(dy); // the smaller gap lies along x
        const small = Math.min(Math.abs(dx), Math.abs(dy)) > 14;
        const alongX = small ? across : !across;
        h.keys(alongX ? Math.sign(dx) : 0, alongX ? 0 : Math.sign(dy), false, !me().winded);
        still = last && dist(me(), last) < 0.5 ? still + 1 : 0;
        last = { x: me().x, y: me().y };
        if (still > 20) { yield* h.walk(thing, Math.max(r, 150), stop); still = 0; }
        yield;
      }
      h.keys();
    },
    /** The nearest to you of these points. */
    closest: list => list.reduce((a, b) => (dist(me(), a) <= dist(me(), b) ? a : b)),
    /** The one of these that is the shortest walk (round hills and the ship). */
    shortest(list, r = 80) {
      const blocked = h.blocked();
      const cost = to => {
        const path = findPath(blocked, me(), to, r), end = path.at(-1);
        const length = path.reduce((sum, p, i) => sum + (i ? dist(p, path[i - 1]) : 0), 0);
        return length + (dist(end, to) > r + 40 ? 1e6 : 0);
      };
      return list.map(to => [cost(to), to]).sort((a, b) => a[0] - b[0])[0][1];
    },
    /** Walk up and hold E until `done()`. */
    *work(to, r, done, max = 900) {
      yield* h.walk(to, r, done);
      yield* h.hold(done, max);
    },
    /** Answer the two-way box, if there is one. */
    *answer(k = 0) {
      if (!me().choice) return;
      yield* h.wait(30);
      send({ type: 'choose', k });
      yield;
    },
  };
  return h;
}
