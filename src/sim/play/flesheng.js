// Auto play on Flesheng: blood from the shore, a shok's meat (let it leap ashore, get out from under it, cut it
// between lashes), a white tree in the grove, a harp, a forest tree and a clot; then the bait, and the Shokking.

import * as L from '../fleshland.js';
import { SCORCH, consoleAt } from '../flesheng.js';
import { shokking } from './extras.js';

const FEET = 14;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const around = (c, r, n = 32) => Array.from({ length: n }, (_, k) => ({ x: c.x + Math.cos(k * 2 * Math.PI / n) * r, y: c.y + Math.sin(k * 2 * Math.PI / n) * r }));

export function* flesheng(h) {
  const ws = h.ws;
  if (ws.made || ws.hung) return yield* finish(h);
  h.never = (x, y) => L.isSea(x, y);
  h.avoid = (x, y) => L.patchAt(ws.up, x, y + FEET) !== null;
  const good = p => !h.blocked()(p.x, p.y) && !h.avoid(p.x, p.y);

  // somewhere on dry flesh with the blood just in reach, as near the rocket as there is
  let shore = null;
  for (let r = 600; !shore && r < 20000; r += 150) {
    for (const p of around(L.PAD, r, 96)) {
      if (L.isSea(p.x, p.y) || !good(p)) continue;
      const sea = around(p, 60, 16).find(q => L.isSea(q.x, q.y));
      if (!sea) continue;
      const inland = { x: p.x - (sea.x - p.x) * 2, y: p.y - (sea.y - p.y) * 2 };
      if (good(inland)) { shore = { edge: p, inland }; break; }
    }
  }
  if (!shore) return;

  let swung = 0;
  function swat() {
    const pest = (ws.pests ?? []).find(q => dist(h.me, q) < 160);
    if (pest && ++swung % 8 === 0) h.send({ type: 'swat', n: pest.n });
  }

  while (ws.blood < 1 && ws.tissue < 1 && !ws.fed) {
    yield* h.walk(shore.edge, 12);
    const had = ws.blood;
    yield* h.hold(() => ws.blood > had, 220);
    if (ws.blood === had) yield* h.wait(20);
  }

  // the shok
  let line = null;
  for (let tries = 0; ws.meat < 1 && tries < 80000; tries++) {
    swat();
    const s = ws.shok;
    if (!s || !['leaping', 'stranded'].includes(s.state)) {
      if (dist(h.me, shore.inland) > 30) yield* h.walk(shore.inland, 20, () => ['leaping', 'stranded'].includes(ws.shok?.state));
      else { h.keys(); yield; }
      continue;
    }
    if (s.state === 'leaping') { // get out from under where it will land
      const land = { x: s.tx, y: s.ty };
      if (dist(h.me, land) < 200) {
        const out = around(land, 230).filter(good);
        if (out.length) yield* h.walk(h.closest(out), 14, () => ws.shok?.state !== 'leaping');
      }
      h.keys();
      yield;
      continue;
    }
    // Stranded. Come at it along one straight line, so each step is straight in or straight out. It can be cut from
    // inside 170 and its lash reaches 200, and the last cut leaves only a few ticks to spare: wait right on the edge.
    if (!line || line.s !== s) {
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([x, y]) => [150, 175, 205].every(r => good({ x: s.x + x * r, y: s.y + y * r })));
      if (!dirs.length) { h.keys(); yield; continue; }
      const stand = dirs.map(([x, y]) => ({ dir: [x, y], x: s.x + x * 205, y: s.y + y * 205 })).reduce((m, p) => (dist(h.me, p) < dist(h.me, m) ? p : m));
      line = { s, dir: stand.dir };
      yield* h.walk(stand, 3, () => ws.shok !== s || s.state !== 'stranded');
      continue;
    }
    const [dx, dy] = line.dir, d = dist(h.me, s);
    const calm = Math.max(30, 70 - s.cuts * 15), phase = (s.lash + 1) % (calm + 54), open = calm + 30 - phase;
    const away = phase >= calm + 30 || (open <= 8 && 65 - s.cut > open); // the lash is on, or the cut cannot be finished
    const go = (out, run, e) => h.keys(dx * out, dy * out, e, run);
    if (!away) {
      if (d >= 169.8) go(-1, true, true);
      else h.keys(0, 0, true);
    } else if (d < 200) go(1, true, false);
    else if (d > 230) go(-1, true, false);
    else if (d > 201.4) {
      if (d - 3 >= 200) go(-1, false, false);
      else go(1, true, false);
    } else h.keys();
    yield;
  }
  // the white grove: give a white tree the blood, then cut it
  const missed = new Set();
  const trees = () => L.treesIn(ws.up, L.grove.x - 300, L.grove.y - 300, L.grove.x + 300, L.grove.y + 300).filter(t => t.kind === 'white' && !ws.cut[t.id]);
  if (ws.tissue < 1) yield* h.far(L.grove, 500);
  for (let t = 0; ws.tissue < 1 && t < 60000; t++) {
    swat();
    const left = ws.fed ? trees().filter(q => q.id === ws.fed.id) : trees().filter(q => !missed.has(q.id));
    if (!left.length) { ws.fed = null; missed.clear(); yield; continue; }
    const tree = h.closest(left);
    if (dist(h.me, tree) > 84) {
      if (!(yield* h.walk(tree, 80))) { missed.add(tree.id); yield* h.wait(30); }
    } else if (ws.fed?.id !== tree.id) {
      if (ws.blood < 1) return; // (what it had was lost: again from the start)
      yield* h.use();
    } else { h.keys(0, 0, true); yield; }
  }

  const dry = p => !L.isSea(p.x, p.y) && good(p);
  /** The giants of one sort that the landing did not cook, nearest first from here. */
  const giants = type => L.giantsNear(h.me.x, h.me.y, 26000, type).filter(s => Math.hypot(s.x - L.PAD.x, s.y - L.PAD.y) > SCORCH + 60);
  // the sinew thread: both ends of a harp
  for (const s of ws.sinew < 1 ? giants('harps').slice(0, 8) : []) {
    yield* h.far(s, 260);
    if (dist(h.me, s) > 700) continue;
    for (const harp of L.thingsIn(s.x - 400, s.y - 300, s.x + 400, s.y + 300).filter(t => t.k === 'harp')) {
      for (const side of [-1, 1]) {
        const stands = [[24, 6], [34, -20], [30, 30], [0, 40]].map(([i, j]) => ({ x: harp.x + side * (harp.hw + i), y: harp.y + j - L.FOOT })).filter(dry);
        for (const p of stands) {
          if (ws.sinew >= 1 || (ws.loose?.id === harp.id && ws.loose.side === side)) break;
          if (yield* h.walk(p, 12)) yield* h.use();
        }
      }
      if (ws.sinew >= 1) break;
    }
    if (ws.sinew >= 1) break;
  }

  // thick blood from a red tree of the forest, for the clot
  for (let tries = 0; ws.clot < 1 && !ws.soft && ws.thick < 1 && tries < 30; tries++) {
    let best = null;
    for (let r = 0; r < 24000 && !best; r += 400) {
      const spots = (r ? around(h.me, r, Math.ceil(r / 120)) : [h.me]).filter(p => p.x > 300 && p.y > 300 && p.x < L.MW - 300 && p.y < L.MH - 300 && !L.isSea(p.x, p.y) && L.landAt(p.x, p.y) === L.FOREST);
      for (const p of spots) {
        best = L.treesIn(ws.up, p.x - 200, p.y - 200, p.x + 200, p.y + 200).find(t => t.kind === 'red' && !ws.cut[t.id] && !missed.has(t.id) && L.landAt(t.x, t.y) === L.FOREST);
        if (best) break;
      }
    }
    if (!best) return;
    yield* h.far(best, 80);
    const had = ws.thick;
    if (dist(h.me, best) <= 90) yield* h.hold(() => ws.thick > had, 400);
    if (ws.thick === had) missed.add(best.id);
  }
  // a great clot: the blood on it, then its heart out
  for (const s of ws.clot < 1 ? giants('clots').slice(0, 10) : []) {
    yield* h.far(s, 330);
    if (dist(h.me, s) > 800) continue;
    for (const clot of L.thingsIn(s.x - 420, s.y - 300, s.x + 420, s.y + 300).filter(t => t.k === 'clot')) {
      if (ws.soft && ws.soft.id !== clot.id) continue;
      for (const [i, j] of [[0, 40], [clot.hw + 34, -20], [-clot.hw - 34, -20], [0, -clot.d - 30]]) {
        const p = { x: clot.x + i, y: clot.y + j - L.FOOT };
        if (ws.clot >= 1 || !dry(p) || !(yield* h.walk(p, 14))) continue;
        if (ws.soft?.id !== clot.id) yield* h.use();
        if (ws.soft?.id === clot.id) yield* h.hold(() => ws.clot >= 1, 400);
      }
      if (ws.clot >= 1) break;
    }
    if (ws.clot >= 1) break;
  }
  yield* finish(h);
}

/** The bait, at the rocket; then the stake, and what comes for it (nothing hurts the bot while it does). */
function* finish(h) {
  const ws = h.ws;
  if (!ws.made && !ws.hung) {
    const c = consoleAt(ws);
    yield* h.far({ x: c.x, y: c.y + (ws.up ? 50 : -50) }, 30);
    yield* h.use();
  }
  const auto = h.state.auto, was = auto?.extras;
  if (auto) auto.extras = true;
  yield* shokking(h);
  if (auto) auto.extras = was;
  h.keys();
}
