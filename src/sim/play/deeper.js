// Derma and Lethe, deeper: the six dormant things, the mender's three parts, the tune, the sealed place, the boss, and (second
// round) every optional row. The same script for both, taught by their CFG.

import { CFG, NEED_A, ROUNDS, SLOT, ARENA_R, residents, loose, deeperOf, bells, ringer, hatch, glow, lost, nearGulper } from '../deeper.js';
import { WORLDS } from '../worlds.js';

const person = (h, name, id) => () => residents(name, h.state.tick).find(p => p.id === id);

function* talk(h, name, id, k = 0) {
  yield* h.walk(person(h, name, id), 50);
  yield* h.use();
  if (h.me.choice) yield* h.answer(k);
}

function* gather(h, name, what, n) {
  const d = deeperOf(h.ws), spec = WORLDS[name];
  for (let tries = 0; d[what] < n && tries < 80; tries++) {
    const me = h.me, near = loose(name, spec, d, me.x - 3000, me.y - 3000, me.x + 3000, me.y + 3000).filter(t => t.what === what);
    if (!near.length) { yield* h.wait(5); continue; }
    yield* h.go(h.closest(near), 60);
  }
}

/** Everything required that this deepening adds. */
export function* deeperMain(h, name) {
  const C = CFG[name], d = () => deeperOf(h.ws);
  h.avoid = (x, y) => nearGulper(name, x, y, 120);
  for (let tries = 0; d().lit.includes(false) && tries < 24; tries++) {
    const i = C.nodes.indexOf(h.closest(C.nodes.filter((n, k) => !d().lit[k])));
    yield* h.walk(C.nodes[i], 80, () => d().lit[i]);
    yield* h.hold(() => d().lit[i], 400);
  }
  if (d().repair < 3) {
    yield* talk(h, name, 'finder');
    for (let tries = 0; d().parts.includes(false) && tries < 12; tries++) {
      const i = C.parts.indexOf(h.closest(C.parts.filter((n, k) => !d().parts[k])));
      yield* h.walk(C.parts[i], 80, () => d().parts[i]);
      yield* h.hold(() => d().parts[i], 400);
    }
    yield* gather(h, name, 'a', NEED_A);
    for (let tries = 0; d().repair < 3 && tries < 6; tries++) yield* talk(h, name, 'finder');
  }
  if (d().tune.s < 2) {
    for (let tries = 0; d().tune.s === 0 && tries < 6; tries++) yield* h.go(ringer(name), 70);
    for (let tries = 0; d().tune.s === 1 && tries < 40; tries++) {
      const t = d().tune, len = ROUNDS[t.round].length, round = t.round;
      yield* h.wait(Math.max(0, t.play + len * SLOT + 40 - h.state.tick));
      for (let k = d().tune.pos; k < len && d().tune.s === 1 && d().tune.round === round; k++) yield* h.go(bells(name)[ROUNDS[round][k]], 50);
    }
  }
  for (let tries = 0; d().vault < 2 && tries < 6; tries++) {
    yield* h.go(hatch(name), 70);
    yield* h.answer(0);
  }
  if (d().boss.s < 2) {
    for (let tries = 0; d().boss.s === 0 && tries < 6; tries++) yield* h.go(C.lair, 80);
    for (let t = 0; d().boss.s === 1 && t < 12000; t++) {
      const m = d().boss, me = h.me, tick = h.state.tick, L = C.lair;
      const slam = m.slams.find(s => Math.hypot(me.x - s.x, me.y - s.y) < 190);
      if (slam) { // step out of the ring, away from its middle
        const dx = me.x - slam.x || 1, dy = me.y - slam.y || 1, k = Math.hypot(dx, dy);
        const tx = Math.max(L.x - ARENA_R + 40, Math.min(L.x + ARENA_R - 40, me.x + dx / k * 300)), ty = Math.max(L.y - ARENA_R + 40, Math.min(L.y + ARENA_R - 40, me.y + dy / k * 300));
        h.keys(Math.abs(tx - me.x) > 6 ? Math.sign(tx - me.x) : 0, Math.abs(ty - me.y) > 6 ? Math.sign(ty - me.y) : 0, false, true);
      } else if (m.stun && m.stun.until > tick + 3) {
        if (Math.hypot(me.x - m.stun.x, me.y - m.stun.y) > 100) h.step(m.stun);
        else { h.keys(); h.send({ type: 'use', past: true }); }
      } else h.keys();
      yield;
    }
    h.keys();
  }
  h.avoid = null;
}

/** The optional rows: the sights, the beast, the tea, the lost things, the crafted thing, the chest, every region. */
export function* deeperAll(h, name) {
  const C = CFG[name], d = () => deeperOf(h.ws);
  h.avoid = (x, y) => nearGulper(name, x, y, 120);
  yield* talk(h, name, 'crafter');
  yield* gather(h, name, 'a', 6);
  yield* gather(h, name, 'b', 2);
  for (let tries = 0; !d().owned.craft && tries < 4; tries++) yield* talk(h, name, 'crafter', 0);
  for (let tries = 0; d().beast === 0 && tries < 4; tries++) yield* talk(h, name, 'beast', 0);
  for (let tries = 0; d().tea < 2 && tries < 6; tries++) {
    yield* talk(h, name, 'healer');
    const G = glow(name);
    for (let i = 0; i < G.length && d().glowN < 5 && d().tea === 1; i++) if (!d().gone[`glow:${i}`]) yield* h.go(G[i], 50);
  }
  for (let tries = 0; d().kid < 2 && tries < 6; tries++) {
    yield* talk(h, name, 'kid');
    const L = lost(name);
    for (let i = 0; i < 3 && d().kid === 1; i++) if (!d().lostFound[i]) yield* h.go(L[i], 50);
  }
  for (let n = 0; n < 12 && Object.keys(d().seen).length < 6; n++) { // the nearest unseen sight, from wherever it stands
    const i = C.spots.indexOf(h.closest(C.spots.filter((s, k) => !d().seen[k])));
    for (const [dx, dy] of [[0, 0], [0, 100], [100, 0], [-100, 0], [0, -100]]) if (!d().seen[i]) yield* h.go({ x: C.spots[i].x + dx, y: C.spots[i].y + dy }, 40);
  }
  for (let tries = 0; !d().chest && tries < 5; tries++) yield* h.go(C.chest, 60);
  for (let n = 0; n < 9 && Object.keys(d().regions).length < 9; n++) {
    const left = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(r => !d().regions[r]).map(r => ({ x: (r % 3) * 8000 + 4000, y: Math.floor(r / 3) * 6000 + 3000 }));
    yield* h.far(h.closest(left), 250);
  }
  h.avoid = null;
}
