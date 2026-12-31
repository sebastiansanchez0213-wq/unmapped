// Auto play in Veldt, the puppets' town in Empyrean: the gate, the three winches, the big door, and up to the great hall.
// Everything here is in the town's own numbers (sim/veldtplace.js turns them into Empyrean's).

import * as Town from '../veldtlink.js';
import { Story, KNOTS, PLATE, RUN, shutter } from '../veldt.js';
import { MARKS, SITE } from '../veldtmap.js';
import { byId } from '../veldttown.js';
import { STAGE, ARENAS } from '../gatefight.js';

const { GATE, WELL, PLATES, DOORS, HINGE, HALL, MASTER } = Story;
const world = (x, y) => { const [a, b] = Town.toWorld(x, y - 24); return { x: a, y: b }; }; // (where to stand to have your feet at x, y)
const mine = h => { const [x, y] = Town.toTown(h.me.x, h.me.y); return { x, y: y + 24 }; };
const until = function* (h, done, max = 900) { for (let t = 0; t < max && !done(); t++) { h.keys(); yield; } };

function* to(h, x, y, r) {
  const p = world(x, y);
  if (Math.hypot(h.me.x - p.x, h.me.y - p.y) > 900) yield* h.far(p, r);
  else yield* h.walk(p, r);
}

/** Beat one shield doll: keep near it, step aside when it winds up, and strike while it rests after its run. */
function* guard(h, f) {
  for (let t = 0; t < 4000 && !f.free; t++) {
    if (h.me.vscene) { yield* h.wait(16); yield* h.use(); continue; }
    const p = mine(h), d = Math.hypot(f.x - p.x, f.y - p.y), kit = h.me.kit ?? h.me.moves;
    if (f.s === 'rest' || f.s === 'idle') {
      if (d > 70) h.step(world(f.x, f.y));
      else {
        h.keys();
        if (!(kit?.cool?.[0] > 0)) { const [ax, ay] = Town.toWorld(f.x, f.y - 24); h.send({ type: 'move', slot: 0, ax, ay }); }
      }
    } else if (f.s === 'wind' || f.s === 'hit') { // out of its way, across the line it runs along
      const off = (p.x - f.x) * -f.dy + (p.y - f.y) * f.dx, side = off < 0 ? -1 : 1;
      if (Math.abs(off) < 90) h.step(world(p.x - f.dy * side * 60, p.y + f.dx * side * 60));
      else h.keys();
    } else if (d > 170) h.step(world(f.x, f.y));
    else h.keys();
    yield;
  }
  h.keys();
}

/** Through the clapping doors of the market hall, one after the other. */
function* run(h, t) {
  for (let n = 0; n < 9000 && t.step === DOORS && Town.toTown(h.me.x, h.me.y)[0] > RUN.x - 400; n++) {
    const a = mine(h).x - RUN.x, i = RUN.doors.findIndex(([d]) => d + 20 > a);
    if (a > RUN.winch[0] - 60) { h.keys(0, 0, true); yield; continue; }
    if (i >= 0) {
      const [d, off, per] = RUN.doors[i], gone = (t.t + off) % per, need = (d + 24 - a) / 3;
      const ok = shutter(t, i) === 0 && gone + need < per * 0.52 + 16;
      if (!ok && d - a < 52) { h.keys(); yield; continue; }
    }
    h.keys(1, 0);
    yield;
  }
  h.keys();
}

export function* town(h) {
  const t = Town.town(h.ws);
  for (let n = 0; n < 400 && t.step < MASTER && h.me.area === 'planet'; n++) {
    if (h.me.vscene) { yield* h.wait(16); yield* h.use(); continue; }
    if (h.me.hop || h.me.vfade > 0) { yield* h.wait(10); continue; }
    if (t.step === GATE) {
      const k = t.gate[0] ? 1 : 0, [x, y] = KNOTS[k];
      yield* to(h, x, y + 30, 26);
      yield* h.hold(() => t.gate[k] || h.me.vscene, 90);
    } else if (t.step === WELL) {
      const f = t.foes.find(q => !q.free && q.q === 'gate' && Math.hypot(q.hx - 4680, q.hy - 5790) < 200);
      if (f) { yield* to(h, f.x, f.y + 200, 40); yield* guard(h, f); continue; }
      yield* to(h, MARKS.well.x, MARKS.well.y + 70, 24);
      yield* h.hold(() => t.step !== WELL || h.me.vscene, 130);
    } else if (t.step === PLATES) { // the doll mirrors you, and its box stops it: two corners put it just so
      const cx = PLATE[0][0] + PLATE[1][0], cy = PLATE[1][1] - PLATE[0][1]; // where it must be from you: x adds up to cx, y is cy lower
      yield* to(h, cx - 5640, 7190 - cy, 10);
      yield* to(h, cx - 5424, 7360 - cy, 10);
      yield* to(h, PLATE[0][0], PLATE[0][1], 8);
      yield* until(h, () => t.step !== PLATES, 90);
    } else if (t.step === DOORS) {
      if (Town.toTown(h.me.x, h.me.y)[0] > 20000) { yield* run(h, t); continue; }
      const m = byId('market');
      yield* to(h, m.dx, m.dy + 20, 16);
      yield* h.use();
      yield* h.wait(20);
    } else if (t.step === HINGE) {
      if (!t.gf) { yield* to(h, MARKS.door.x, MARKS.door.y + 50, 30); yield* h.use(); yield* h.wait(80); continue; }
      const k = t.gf.cut.indexOf(false);
      if (k < 0) { yield* h.wait(20); continue; }
      const [x, y] = ARENAS[t.gf.i].posts[k];
      yield* h.walk(world(STAGE.x + x, STAGE.y + Math.min(230, y + 40) + 24), 24);
      yield* h.hold(() => !t.gf || t.gf.cut[k], 90);
    } else if (t.step === HALL) {
      yield* to(h, SITE.hall[0], SITE.hall[1] + 90, 40);
      yield* h.wait(30);
    } else return;
  }
}
