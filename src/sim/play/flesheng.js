// Auto play on Flesheng: blood from the shore, a shok's meat (let it leap ashore, get out from under it, cut it
// between lashes), then three white trees in the grove, dodging the Wrangler and cutting it when it sprawls.

import * as L from '../fleshland.js';
import { questPlay } from './questplay.js';

const FEET = 14;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const around = (c, r, n = 32) => Array.from({ length: n }, (_, k) => ({ x: c.x + Math.cos(k * 2 * Math.PI / n) * r, y: c.y + Math.sin(k * 2 * Math.PI / n) * r }));

export function* flesheng(h) {
  const ws = h.ws;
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

  while (ws.blood < 5) {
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
  // the white grove
  const trees = () => L.treesIn(ws.up, L.grove.x - 300, L.grove.y - 300, L.grove.x + 300, L.grove.y + 300).filter(t => t.kind === 'white' && !ws.cut[t.id]);
  const angry = () => {
    const w = ws.wr;
    return w.angry && !['hidden', 'sinking'].includes(w.state) && dist(h.me, w) < 600;
  };
  /** One tick of the fight. */
  function fight() {
    const w = ws.wr, me = h.me;
    const aside = (dx, dy) => { // across its line, to whichever side is firmer
      const d = Math.hypot(dx, dy) || 1, off = (me.x - w.x) * -dy + (me.y - w.y) * dx;
      let side = off >= 0 ? 1 : -1;
      if (!good({ x: me.x - dy / d * 60 * side, y: me.y + dx / d * 60 * side })) side = -side;
      h.step({ x: me.x - dy / d * 80 * side, y: me.y + dx / d * 80 * side });
    };
    if (ws.blob) aside(ws.blob[2], ws.blob[3]);
    else if (w.state === 'windup' || w.state === 'lunging') aside(w.dx, w.dy);
    else if (w.state === 'shooting') aside(me.x - w.x, me.y - w.y);
    else if (w.state === 'sprawled') {
      if (dist(me, w) < 72) h.keys(0, 0, true);
      else h.step(w);
    } else h.keys();
  }
  for (let t = 0; ws.tissue < 3 && t < 60000; t++) {
    swat();
    if (angry()) { fight(); yield; continue; }
    const left = trees();
    if (!left.length) break;
    const tree = h.closest(left);
    if (dist(h.me, tree) > 84) {
      const there = yield* h.walk(tree, 80, angry);
      if (!there && !angry()) yield* h.wait(30);
    } else { h.keys(0, 0, true); yield; }
  }
  h.keys();
  yield* questPlay(h, 'Flesheng');
  h.keys();
}
