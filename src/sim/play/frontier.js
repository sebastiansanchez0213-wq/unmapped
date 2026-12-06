// FRONTIER planets: auto play does each module of the planet in turn, then wakes the altar. One generator per module
// kind (reading the module's own state), so every planet in every galaxy is played by the same few scripts.

import { MODULES, solveLights, PAD_AT, ferryDx, lowTide, sentryAt, sightOf, ripe, mazeOrigin, MZ } from '../frontier/modules.js';
import { ALTAR, LORE_AT } from '../frontier/world.js';
import { FRONTIER } from '../frontier/specs.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const at = (m, dx, dy) => ({ x: m.at.x + dx, y: m.at.y + dy });
const things = (h, m) => MODULES[m.kind].things?.(m, h.ws) ?? [];
const done = m => MODULES[m.kind].done(m);

function* goUse(h, p, r = 50) { yield* h.far(p, r); yield* h.use(); }

/** Step straight toward a point for up to `max` ticks, until `stop()`. */
function* stepTo(h, p, stop, max = 400) {
  for (let t = 0; t < max && !stop(); t++) { h.step(p); yield; }
  h.keys();
  yield;
}

const BOTS = {
  * nodes(h, m) {
    for (let tries = 0; !done(m) && tries < 20; tries++) {
      const t = h.closest(things(h, m));
      yield* h.work(t, 50, () => m.lit[t.k], 400);
    }
  },

  * fetch(h, m) {
    for (let tries = 0; !done(m) && tries < 20; tries++) {
      const list = things(h, m).filter(t => t.k !== undefined);
      if (list.length) yield* goUse(h, h.closest(list), 50);
      else yield* goUse(h, at(m, 0, 0), 50);
    }
  },

  * lights(h, m) {
    for (let tries = 0; !done(m) && tries < 4; tries++) {
      const presses = solveLights(m.g) ?? [];
      for (const k of presses) yield* goUse(h, at(m, ((k % 3) - 1) * 130, (Math.floor(k / 3) - 1) * 130), 40);
    }
  },

  * sequence(h, m) {
    for (let tries = 0; !done(m) && tries < 40; tries++) {
      if (m.phase === 'idle') { yield* h.far(at(m, 0, 0), 30); yield* h.use(); }
      for (let t = 0; t < 600 && m.phase === 'show'; t++) { h.keys(); yield; }
      for (let guard = 0; m.phase === 'input' && guard < 12; guard++) {
        const idx = m.idx, [dx, dy] = PAD_AT[m.pats[m.round][idx]];
        yield* h.walk(at(m, dx, dy), 14, () => m.phase !== 'input');
        yield* h.wait(6);
      }
    }
  },

  * ferry(h, m) {
    const ws = () => h.ws, u = () => ws().t % 720;
    for (let tries = 0; !done(m) && tries < 3; tries++) {
      yield* h.far(at(m, -300, 0), 30);
      yield* h.walk(at(m, -255, 0), 10);
      for (let t = 0; t < 900 && !(u() >= 365 && u() < 480); t++) { h.keys(); yield; } // carried over while the raft crosses
      yield* stepTo(h, at(m, 420, 0), () => h.me.x > m.at.x + 330, 200);
      yield* h.walk(at(m, 470, 0), 40);
      yield* h.use();
      yield* h.walk(at(m, 255, 0), 10);
      for (let t = 0; t < 900 && !(u() >= 5 && u() < 120 && h.me.x < m.at.x - 150); t++) { h.keys(); yield; }
      yield* stepTo(h, at(m, -320, 0), () => h.me.x < m.at.x - 270, 200);
    }
  },

  * tide(h, m) {
    const ws = () => h.ws;
    for (let tries = 0; !done(m) && tries < 4; tries++) {
      yield* h.far(at(m, -340, 0), 30);
      for (let t = 0; t < 1500 && !(ws().t % 1000 < 40); t++) { h.keys(); yield; }
      yield* h.walk(at(m, 480, 0), 40);
      yield* h.use();
      if (!done(m)) continue;
      for (let t = 0; t < 1500 && !(ws().t % 1000 < 40); t++) { h.keys(); yield; }
      yield* h.walk(at(m, -340, 0), 30);
    }
  },

  * patrol(h, m) {
    const ws = () => h.ws, me = () => h.me, centre = at(m, 0, 0);
    const risky = (from, dir, speed, ticks) => { // would walking (or waiting) this way be seen?
      for (let k = 0; k < m.count; k++) {
        for (let tau = 0; tau <= ticks; tau += 4) {
          const s = sentryAt(m, k, ws().t + tau);
          if (Math.hypot(from.x + dir.x * speed * tau - s.x, from.y + dir.y * speed * tau - s.y) < sightOf(m) + 34) return true;
        }
      }
      return false;
    };
    for (let tries = 0; !m.off && tries < 40; tries++) {
      yield* h.far(at(m, -660, 0), 40);
      for (let t = 0; t < 4000 && !m.off && dist(me(), centre) > 30; t++) {
        const dx = centre.x - me().x, dy = centre.y - me().y, d = Math.hypot(dx, dy), dir = { x: dx / d, y: dy / d };
        if (dist(me(), at(m, -660, 0)) > 900 && d > 700) break; // sent back: start over
        if (!risky(me(), dir, 3, 44)) h.step(centre);
        else if (!risky(me(), { x: 0, y: 0 }, 0, 44)) h.keys();
        else { // back away from the nearest sentry
          let near = null;
          for (let k = 0; k < m.count; k++) { const s = sentryAt(m, k, ws().t); if (!near || dist(me(), s) < dist(me(), near)) near = s; }
          h.step({ x: me().x + (me().x - near.x), y: me().y + (me().y - near.y) });
        }
        yield;
      }
      h.keys();
      if (dist(me(), centre) <= 40) yield* h.hold(() => m.off, 400);
    }
  },

  * folk(h, m) {
    for (let k = 0; k < 3; k++) {
      for (let tries = 0; m.stage[k] < 3 && tries < 6; tries++) {
        const want = m.stage[k] === 0 ? 'a' : m.stage[k] === 1 ? 's' : 'a';
        const t = things(h, m).find(x => x.id === `${want}${k}`);
        if (!t) break;
        yield* goUse(h, t, 50);
      }
    }
  },

  * grow(h, m) {
    const ws = () => h.ws;
    for (let k = 0; k < m.n; k++) {
      for (let tries = 0; m.pl[k] === -1 && tries < 4; tries++) {
        yield* goUse(h, at(m, 0, -200), 50);
        yield* goUse(h, at(m, (k - 1.5) * 180, 120), 50);
      }
    }
    for (let k = 0; k < m.n; k++) {
      for (let t = 0; t < 3000 && !ripe(m, ws(), k); t++) { h.keys(); yield; }
      for (let tries = 0; m.pl[k] !== -2 && tries < 4; tries++) yield* goUse(h, at(m, (k - 1.5) * 180, 120), 50);
    }
  },

  * maze(h, m) {
    // through the cells, centre to centre, by the way the walls leave open (the walker's own map is too coarse here)
    const o = mazeOrigin(m), centre = ([x, y]) => ({ x: o.x + (x + 0.5) * MZ.cw, y: o.y + (y + 0.5) * MZ.ch });
    const open = ([x, y], [a, b]) => (a === x + 1 ? !m.v[a][y] : a === x - 1 ? !m.v[x][y] : b === y + 1 ? !m.h[x][b] : !m.h[x][y]);
    const route = []; // cells from the way in to the heart
    const from = new Map([['0,0', null]]), queue = [[0, 0]];
    while (queue.length) {
      const c = queue.shift();
      for (const n of [[c[0] + 1, c[1]], [c[0] - 1, c[1]], [c[0], c[1] + 1], [c[0], c[1] - 1]]) {
        if (n[0] < 0 || n[0] >= MZ.cols || n[1] < 0 || n[1] >= MZ.rows || from.has(`${n}`) || !open(c, n)) continue;
        from.set(`${n}`, c); queue.push(n);
      }
    }
    for (let c = m.goal; c; c = from.get(`${c}`)) route.unshift(c);
    const door = { x: o.x - 160, y: o.y + MZ.ch / 2 };
    const go = function* (p) { yield* stepTo(h, p, () => dist(h.me, p) < 10, 160); };
    for (let tries = 0; !m.got && tries < 3; tries++) {
      yield* h.far(door, 40);
      for (const c of route) yield* go(centre(c));
      yield* h.use();
    }
    for (const c of route.slice().reverse()) yield* go(centre(c));
    yield* go(door);
  },};
void ferryDx; void lowTide;

function play(spec) {
  return function* frontier(h) {
    for (let round = 0; round < 3; round++) {
      for (const m of h.ws.mods) {
        if (!done(m)) yield* BOTS[m.kind](h, m);
      }
      if (h.ws.mods.every(done)) break;
    }
    for (let tries = 0; !h.ws.won && tries < 5; tries++) yield* goUse(h, ALTAR, 50);
  };
}

export const FRONTIER_PLAYS = Object.fromEntries(FRONTIER.map(spec => [spec.name, play(spec)]));

/** The optional row: read all four stones (the long haul wants every notepad row done before lift-off). */
function* stones(h) {
  for (let tries = 0; tries < 3 && h.ws.lore.some(v => !v); tries++) {
    for (let k = 0; k < LORE_AT.length; k++) {
      if (h.ws.lore[k]) continue;
      yield* goUse(h, { x: LORE_AT[k][0], y: LORE_AT[k][1] }, 40);
    }
  }
}
export const FRONTIER_EXTRAS = Object.fromEntries(FRONTIER.map(spec => [spec.name, [stones]]));