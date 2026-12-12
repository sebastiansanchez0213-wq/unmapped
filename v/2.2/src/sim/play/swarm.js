// SWARM: call three forms from the nodes on the way, call a bridge from the bank, walk the bridge to the island,
// and take a clump from the core. The bridge is walked straight, a step at a time, because it grows as you go.

import { NODES, CORE, R_IN, R_OUT, extent } from '../swarm.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** The optional row: every node called, the bridge nodes too (a bridge is called, then walked). */
export function* swarmAll(h) {
  const ws = () => h.ws;
  for (let round = 0; round < 3; round++) {
    for (const n of NODES.filter(k => !ws().called[k.i]).sort((a, b) => dist(h.me, a) - dist(h.me, b))) {
      if (ws().called[n.i]) continue;
      yield* h.work(n, 70, () => ws().called[n.i], 300);
    }
    if (ws().called.every(Boolean)) return;
  }
}

export function* swarm(h) {
  const ws = () => h.ws, called = () => ws().called.filter(Boolean).length;
  // three forms out in the wild, the nearest first
  for (let tries = 0; called() < 3 && tries < 12; tries++) {
    const wild = NODES.filter(n => n.bridge === undefined && !ws().called[n.i]);
    if (!wild.length) break;
    const n = h.closest(wild);
    yield* h.work(n, 70, () => ws().called[n.i], 300);
  }
  // the bridge: always the south one, from the bank
  const south = NODES.find(n => n.bridge === 1 && n.from === 0), island = NODES.find(n => n.bridge === 1 && n.from === 1);
  for (let tries = 0; !ws().crossed && tries < 8; tries++) {
    yield* h.walk(south, 50);
    if (extent(ws(), 1) <= 0) yield* h.hold(() => extent(ws(), 1) > 0, 300);
    // straight north along it while it stands (the first step is onto the bridge's foot)
    for (let t = 0; t < 400 && !ws().crossed; t++) {
      h.step({ x: CORE.x, y: CORE.y + R_IN - 150 });
      yield;
    }
    h.keys();
    yield* h.wait(2);
  }
  // the core
  for (let tries = 0; !ws().clumped && tries < 6; tries++) yield* h.go({ x: CORE.x, y: CORE.y + 90 }, 36);
  void island; void R_OUT; void dist;
}
