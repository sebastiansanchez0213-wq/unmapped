// Auto play on Corona: a piece from each of the four countries, the Platelet Swarm at the rocket, then down a
// cave mouth for the Pacemaker.

import * as M from '../coronamap.js';
import { TG, DY, PACEMAKER, growth } from '../corona.js';
import { findPath } from './path.js';
import { shipPlace } from '../primer.js';
import { questPlay } from './questplay.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function* home(h) {
  if (h.me.coronaDeep) return;
  const place = shipPlace(h.state);
  yield* h.far({ x: place.doorX, y: place.ground + (place.up ? -60 : 60) }, 200);
}

export function* corona(h) {
  const ws = h.ws, skip = new Set();

  /** The nearest tall growth of this kind, looking outward from where you stand. */
  const nearest = kind => {
    const cx = Math.floor(h.me.x / TG), cy = Math.floor(h.me.y / TG);
    for (let r = 0; r < 40; r++) {
      let best = null;
      for (let gy = cy - r; gy <= cy + r; gy++) {
        for (let gx = cx - r; gx <= cx + r; gx += Math.abs(gy - cy) === r ? 1 : Math.max(1, 2 * r)) {
          const g = growth(ws.up, 0, gx, gy);
          if (g && g.kind === kind && !skip.has(g.key) && !(ws.cut[g.key] > h.state.tick) && (!best || dist(h.me, g) < dist(h.me, best))) best = g;
        }
      }
      if (best) return best;
    }
    return null;
  };
  const country = kind => {
    let best = null;
    for (let x = 900; x < M.MW; x += 900) {
      for (let y = 900; y < M.MH; y += 900) {
        if (M.biome(x, y) !== kind || M.biome(x + 600, y) !== kind || M.biome(x - 600, y) !== kind) continue;
        if (!best || dist(h.me, { x, y }) < dist(h.me, best)) best = { x, y };
      }
    }
    return best;
  };

  for (let tries = 0; !ws.armor && !ws.piece.every(Boolean) && tries < 60; tries++) {
    const wanted = [0, 1, 2, 3].filter(k => !ws.piece[k]);
    const near = wanted.map(k => [k, nearest(k)]);
    const found = near.filter(([, g]) => g).sort((a, b) => dist(h.me, a[1]) - dist(h.me, b[1]))[0];
    if (!found) {
      const lands = wanted.map(country).filter(Boolean);
      if (!lands.length) return;
      yield* h.far(h.closest(lands), 200);
      continue;
    }
    const [kind, g] = found;
    yield* h.far(g, 40);
    yield* h.use();
    if (!ws.piece[kind]) yield* h.use();
    if (!ws.piece[kind]) skip.add(g.key);
  }

  if (!ws.armor) {
    const place = shipPlace(h.state), bench = { x: place.doorX, y: place.ground + (place.up ? -60 : 60) };
    yield* h.far(bench, 300);
    for (let i = 0; i < 5 && !ws.armor; i++) {
      yield* h.walk(place.console, 60);
      yield* h.use();
      if (!ws.armor) yield* h.walk(bench, 100);
    }
    if (!ws.armor) return;
  }

  for (let tries = 0; !ws.core && tries < 12; tries++) {
    if (!h.me.coronaDeep) {
      const core = { x: PACEMAKER[0], y: PACEMAKER[1] + DY };
      const mouth = bestMouth(PACEMAKER);
      yield* h.far({ x: mouth[0], y: mouth[1] }, 100);
      yield* h.use();
      yield* h.wait(30);
      if (!h.me.coronaDeep) { // an animal on the mouth takes the E: come at it from another side, and let it wander off
        const [dx, dy] = [[0, -100], [100, 0], [-100, 0], [0, 100]][tries % 4];
        yield* h.walk({ x: mouth[0] + dx, y: mouth[1] + dy }, 30);
        yield* h.wait(150);
        continue;
      }
      yield* h.walk(core, 80);
      yield* h.use();
    } else {
      yield* h.walk({ x: PACEMAKER[0], y: PACEMAKER[1] + DY }, 80);
      yield* h.use();
    }
  }
  // up again, by whichever mouth is the shortest swim
  for (let tries = 0; h.me.coronaDeep && tries < 6; tries++) {
    const m = bestMouth([h.me.x, h.me.y - DY], true);
    yield* h.walk({ x: m[0], y: m[1] + DY }, 100);
    yield* h.use();
    yield* h.wait(30);
  }
  yield* questPlay(h, 'Corona');
}

/** The cave mouth with the easiest way through the blood to `spot` (or from it, when `out`): swimming with the
 *  current costs less than against it. */
function bestMouth(spot, out = false) {
  const blocked = (x, y) => !M.blood(x, y);
  const near = M.mouths.slice().sort((a, b) => Math.hypot(a[0] - spot[0], a[1] - spot[1]) - Math.hypot(b[0] - spot[0], b[1] - spot[1])).slice(0, 4);
  let best = near[0], cheapest = Infinity;
  for (const m of near) {
    const from = out ? { x: spot[0], y: spot[1] } : { x: m[0], y: m[1] }, to = out ? { x: m[0], y: m[1] } : { x: spot[0], y: spot[1] };
    const path = findPath(blocked, from, to, 80, 60000), end = path.at(-1);
    if (Math.hypot(end.x - to.x, end.y - to.y) > 200) continue;
    let cost = 0;
    for (let i = 1; i < path.length; i++) {
      const dx = path[i].x - path[i - 1].x, dy = path[i].y - path[i - 1].y, d = Math.hypot(dx, dy);
      const [cx, cy] = M.current(path[i].x, path[i].y);
      cost += d / Math.max(1, 4 + (cx * dx + cy * dy) / Math.max(1, d) * 1.5);
    }
    if (cost < cheapest) { cheapest = cost; best = m; }
  }
  return best;
}
corona.home = home;
