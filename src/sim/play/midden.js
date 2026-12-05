// MIDDEN: the four fans (each is clean air and a checkpoint), the four power cores, the compactor.

import { FAN, CORE, COMPACTOR } from '../midden.js';
import { findPath } from './path.js';

const REACH = 6500, LAST = 4900; // how far one breath carries: between clean airs, and out to a job

/** The walking helpers for this dump. */
function dump(h) {
  const lengths = new Map();
  /** How far it is on foot (the ship is a long way round). */
  const length = (a, b) => {
    const key = [a, b].map(p => `${Math.round(p.x / 100)},${Math.round(p.y / 100)}`).sort().join();
    if (!lengths.has(key)) {
      const path = findPath(h.blocked(), a, b, 100, 200000, null, 64), end = path.at(-1);
      const sum = path.reduce((s, p, i) => s + (i ? Math.hypot(p.x - path[i - 1].x, p.y - path[i - 1].y) : 0), 0);
      lengths.set(key, Math.hypot(end.x - b.x, end.y - b.y) > 300 ? 1e6 : sum);
    }
    return lengths.get(key);
  };
  const clean = () => [{ x: h.ws.home.x, y: h.ws.home.y }, ...FAN.filter((f, i) => h.ws.fan[i]).map(f => ({ x: f.x + 80, y: f.y + 60 }))];
  /** The one of these that is the shortest stretch from some clean air: the one to try next. */
  const easiest = list => list.map(p => [Math.min(...clean().map(a => length(a, p))), length(h.me, p), p])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])[0][2];
  /** Clean air on the way to `to`: from fan to fan, no stretch longer than one breath will carry you. */
  function* breathe(to) {
    const airs = clean();
    const cost = airs.map(a => { const d = length(h.me, a); return d <= REACH ? d : Infinity; });
    if (!cost.some(c => c < Infinity)) cost[airs.indexOf(h.closest(airs))] = 0;
    const via = airs.map(() => -1), done = airs.map(() => false);
    for (;;) {
      let u = -1;
      for (let i = 0; i < airs.length; i++) if (!done[i] && cost[i] < Infinity && (u < 0 || cost[i] < cost[u])) u = i;
      if (u < 0) break;
      done[u] = true;
      for (let v = 0; v < airs.length; v++) {
        const d = done[v] ? Infinity : length(airs[u], airs[v]);
        if (d <= REACH && cost[u] + d < cost[v]) { cost[v] = cost[u] + d; via[v] = u; }
      }
    }
    const reached = airs.map((a, i) => [i, length(a, to)]).filter(([i]) => done[i]);
    const enough = reached.filter(([, d]) => d <= LAST);
    const [last] = enough.length ? enough.reduce((a, b) => (cost[a[0]] + a[1] <= cost[b[0]] + b[1] ? a : b))
      : reached.reduce((a, b) => (a[1] <= b[1] ? a : b));
    const chain = [];
    for (let i = last; i >= 0; i = via[i]) chain.unshift(airs[i]);
    for (const air of chain) {
      yield* h.walk(air, 120);
      yield* h.wait(100);
    }
  }
  /** Can this be got to on one breath from some clean air? */
  const inReach = p => clean().some(a => length(a, p) <= LAST);
  /** Of the stopped fans, those that would bring an out-of-reach core within a breath. */
  const helpful = (fans, cores) => fans.filter(f => cores.some(c => !inReach(c) && length({ x: f.x + 80, y: f.y + 60 }, c) <= LAST));
  return { easiest, breathe, inReach, helpful };
}

/** Back to the ship, one clean breath at a time. */
function* home(h) {
  const { breathe } = dump(h);
  yield* breathe({ x: h.ws.home.x, y: h.ws.home.y });
}

export function* midden(h) {
  const { easiest, breathe, inReach, helpful } = dump(h);
  // the notepad asks for four fans; more only if a core is still out of breath's reach
  const more = () => h.ws.fan.includes(false) && (h.ws.fan.filter(Boolean).length < 4 || CORE.some((c, k) => !h.ws.core[k] && !inReach(c)));
  for (let tries = 0; more() && tries < 30; tries++) {
    const stopped = FAN.filter((f, k) => !h.ws.fan[k]);
    const wanted = h.ws.fan.filter(Boolean).length >= 4 ? helpful(stopped, CORE.filter((c, k) => !h.ws.core[k])) : [];
    const next = easiest(wanted.length ? wanted : stopped), i = FAN.indexOf(next);
    yield* breathe(next);
    yield* h.work(next, 90, () => h.ws.fan[i], 500);
  }
  for (let tries = 0; h.ws.core.includes(false) && tries < 30; tries++) {
    const next = easiest(CORE.filter((c, k) => !h.ws.core[k])), i = CORE.indexOf(next);
    yield* breathe(next);
    yield* h.work(next, 80, () => h.ws.core[i], 500);
  }
  const mouth = { x: COMPACTOR.x, y: COMPACTOR.y + 40 };
  for (let tries = 0; !h.ws.crushed && tries < 15; tries++) {
    yield* breathe(mouth);
    yield* h.go(mouth, 80);
  }
}
midden.home = home;
