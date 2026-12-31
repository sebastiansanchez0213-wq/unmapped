// Auto play on Stormloom: the three lost parts of the bubble car, the ride up, and the whole story under the city.

import * as S from '../stormloom.js';
import * as Car from '../skycar.js';
import * as Aero from '../aero.js';
import * as Works from '../works.js';

const spec = S.stormloom, gap = (a, x, y) => Math.hypot(a.x - x, a.y - y);
const until = function* (h, done, max = 900) { for (let t = 0; t < max && !done(); t++) { h.keys(); yield; } };
const kind = h => spec.target(h.state, h.ws, h.me)?.kind ?? '';

function* to(h, [x, y], r) { // a long walk in stretches, a short one straight
  if (gap(h.me, x, y) > 900 && !h.me.layer) yield* h.far({ x, y }, r);
  else yield* h.walk({ x, y }, r);
  return gap(h.me, x, y) <= r + 10;
}
/** Up to the nearest animal of this kind that can be reached, and E when it is in reach. */
function* meet(h, k) {
  for (let n = 0; n < 40; n++) {
    const at = i => S.flierAt(i, h.state.tick, h.ws), ids = S.FLIERS.map((f, i) => i).filter(i => S.FLIERS[i][0] === k && at(i).x > -9000);
    ids.sort((a, b) => gap(h.me, at(a).x, at(a).y) - gap(h.me, at(b).x, at(b).y));
    const cloud = h.me.layer === 'cloud', i = ids[cloud ? 0 : n % Math.min(3, ids.length || 1)]; // (up there only the one on your own cloud)
    if (i === undefined) { yield* h.wait(20); continue; }
    if (gap(h.me, at(i).x, at(i).y) > 900 && !h.me.layer) yield* h.far({ x: at(i).x, y: at(i).y }, 400);
    yield* h.walk(() => { const f = at(i); return f.x > -9000 ? f : null; }, 130, () => /^car_/.test(kind(h)));
    if (/^car_/.test(kind(h))) { yield* h.use(); return true; }
    yield* h.wait(10);
  }
  return false;
}
/** Onto a vent, and up to the clouds. */
function* up(h, i) {
  const g = S.GEYSERS[i];
  if (h.me.layer === 'cloud') return;
  yield* to(h, [g.x, g.y], 34);
  h.me.goUp = true;
  yield* until(h, () => h.me.layer === 'cloud', 1300);
  delete h.me.goUp;
}
/** To an edge of the cloud, and off it. */
function* down(h) {
  for (let r = 0; r < 1000 && h.me.layer; r += 40) for (let k = 0; k < 16 && h.me.layer; k++) {
    const { x, y } = h.me, u = x + Math.cos(k * 0.39) * r, v = y + Math.sin(k * 0.39) * r;
    if (!S.cloudAt(u, v, 30) || !S.atCloudEdge(u, v)) continue;
    yield* h.walk({ x: u, y: v }, 22);
    if (kind(h) !== 'jump') continue;
    yield* h.use();
    yield* until(h, () => !h.me.layer, 4000);
  }
}

/** One thing toward the car, whichever is still missing. */
function* part(h) {
  Car.grow(h.ws);
  const c = h.ws.car, { me } = h, berries = S.BERRIES.slice(0, 3);
  if (me.layer && (c.lamp && c.glass && c.wheel)) return yield* down(h);
  if (!c.seen) { yield* to(h, [Aero.DOCK.x, Aero.DOCK.y], 130); return yield* h.use(); }
  if (!c.lamp) { // the marsh: three pods lit by moths, and a boglet who wants berries
    if (!c.bog) {
      const i = Car.PODS.findIndex((_, n) => !c.lit?.[n]);
      if (!me.moth) return yield* meet(h, 21);
      const [x, y] = Car.PODS[Math.max(0, i)];
      yield* to(h, [x, y + 30], 60); return yield* h.use();
    }
    const n = berries.findIndex((_, i) => !h.ws.berry[i]);
    if (!c.bogmet || n < 0) { yield* to(h, c.bog, 80); return yield* h.use(); }
    yield* to(h, berries[n], 50); return yield* h.use();
  }
  if (!c.glass) { // the glass isle: a crawler, a tune, and three trees to ring in its order
    if (!c.crawl || c.pane) { yield* to(h, Car.ARCH, 90); return yield* h.use(); }
    if (!c.tune) return yield* meet(h, 24);
    for (const i of [1, 0, 2]) { yield* to(h, [Car.TREES[i][0], Car.TREES[i][1] + 40], 60); yield* h.use(); if (c.pane) break; }
    return;
  }
  if (!c.wheel) { // up in the clouds: a worm, half a song from each of two others
    if (c.worm && !c.half) { yield* up(h, 0); yield* meet(h, 17); yield* until(h, () => c.half, 500); return yield* down(h); }
    if (c.worm && !c.song) { yield* up(h, 2); yield* meet(h, 19); return yield* down(h); }
    yield* up(h, 1); yield* meet(h, 16); return yield* down(h);
  }
  yield* to(h, [Aero.DOCK.x, Aero.DOCK.y], 130); // fit them, and then ride
  yield* h.use();
  yield* until(h, () => !h.me.ride, 4000);
}

/** The fights: out of whatever is about to land, and at the nearest of them. */
function* fight(h) {
  const { state, ws } = h, w = ws.works, p = h.me, box = Works.RING.box;
  const list = Works.targetsIn(state, ws).filter(t => /^w[bmc]/.test(t.key)).sort((a, b) => gap(p, a.x, a.y) - a.r - gap(p, b.x, b.y) + b.r), t = list[0];
  const chime = list.find(q => /^wc/.test(q.key)), aim = chime ?? t;
  const danger = (x, y) => { // how bad it is to stand at (x, y) in a moment
    let bad = 0;
    for (const m of w.marks) if (m.t < 58) { const a = x - m.x, b = y - m.y; if (m.line ? Math.abs(a * m.dy - b * m.dx) < m.w + 26 && Math.abs(a * m.dx + b * m.dy) < m.len + 20 : Math.hypot(a, b * 1.5) < m.r + 26) bad += 300 + m.t * 8; }
    for (const s of w.shots) for (const k of [4, 10, 18, 28]) { const d = Math.hypot(x - s.x - s.vx * k, y - 30 - s.y - s.vy * k); if (d < 66) bad += (66 - d) * (30 - k) * 0.35; }
    for (const f of w.patches) if (Math.hypot(x - f.x, (y - f.y) * 1.5) < f.r + 14) bad += 160;
    for (const q of w.twisters ?? []) { const d = Math.hypot(x - q.x, y - q.y); if (d < q.r + 110) bad += (q.r + 110 - d) * 5; }
    for (const b of [...w.bosses, ...w.mobs]) { const d = Math.hypot(x - b.x, (y - b.y) * 1.2), r = Works.BOSSES[b.id]?.big ? 175 : 74; if (d < r) bad += (r - d) * 5; }
    if (x < box[0] || x > box[2] || y < box[1] || y > box[3]) bad += 60;
    return bad;
  };
  let best = null;
  for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const x = p.x + dx * 40, y = p.y + dy * 40, far = aim ? Math.abs(gap({ x, y }, aim.x, aim.y) - (aim.r + 72)) : 0;
    const v = danger(x, y) + danger(p.x + dx * 18, p.y + dy * 18) * 0.7 + far * 0.4 + (Works.inRing(x, y) ? 0 : 5000);
    if (!best || v < best[0]) best = [v, dx, dy];
  }
  h.keys(best[1], best[2], false, best[0] > 150 && !p.winded);
  const k = p.kit, d = aim ? gap(p, aim.x, aim.y) : 1e9;
  if (aim && !(k?.cool[0] > 0) && d < 96 + aim.r) h.send({ type: 'move', slot: 0, ax: aim.x, ay: aim.y });
  else if (aim && k?.slots[1] === 'rod' && !(k.cool[1] > 0) && d < 440) h.send({ type: 'move', slot: 1, ax: aim.x, ay: aim.y });
  yield;
}

/** The story under the city. The cutscenes play by themselves, so that they can be watched. */
function* story(h) {
  const { ws, state } = h; let lost = 0, was = false;
  for (let n = 0; n < 200000 && h.me.area === 'planet'; n++) {
    const w = ws.works, s = Works.step(w);
    if (s.done && !w.scene && !h.me.choice) break;
    if (w.live) { was = true; yield* fight(h); continue; }
    if (was) { was = false; if (/THIS PART AGAIN/.test(h.me.notice ?? '')) lost++; }
    if (lost >= 4 && state.auto && !state.auto.extras) state.auto.extras = 'storm'; // (four times out cold: from now on nothing hurts it, as in the second round)
    if (h.me.choice) { yield* h.answer(0); continue; }
    if (!w.scene && s.scene === 'flicker') { // the hatch: the first E finds it, the second goes down
      const q = h.closest(Works.HATCHES);
      if (!Works.below(h.me.y)) { yield* to(h, [q.x, q.y], 90); yield* h.use(); }
    }
    h.keys(); yield;
  }
  if (state.auto?.extras === 'storm') state.auto.extras = false;
}

export function* stormPlay(h) {
  for (let n = 0; n < 200 && !(Car.runs(h.ws) && h.me.y < Aero.SKYLINE) && h.me.area === 'planet'; n++) {
    if (h.me.ride) { yield* until(h, () => !h.me.ride, 4000); continue; }
    yield* part(h);
    yield;
  }
  if (h.me.y < Aero.SKYLINE) yield* story(h);
  yield* h.wait(60);
}
/** The way back to the ship: up a ladder, to the city's dock, and down the cable. */
stormPlay.home = function* home(h) {
  for (let n = 0; n < 12 && (h.me.y < Aero.SKYLINE || h.me.layer) && h.me.area === 'planet'; n++) {
    if (h.me.layer) { yield* down(h); continue; }
    if (Works.below(h.me.y)) {
      const [x, y] = Works.LADDERS.map(q => [gap(h.me, ...q), q]).sort((a, b) => a[0] - b[0])[0][1];
      yield* to(h, [x, y + 40], 90); yield* h.use(); yield* h.wait(60); continue;
    }
    yield* to(h, [Aero.PORT.x, Aero.PORT.y], 90);
    yield* h.use();
    yield* until(h, () => !h.me.ride, 4000);
  }
};
