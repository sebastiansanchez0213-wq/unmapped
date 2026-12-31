// HUSH: the radio; a longneck, the burl, the herd and the reeds each give a note, and the four parts come loose; then home
// with something huge behind, and the whole song.

import { FOOT, PODS, TRUNKS, TALLS, FELT } from '../hushmap.js';
import { RADIO, PART, CHECK } from '../hushtale.js';
import { S, gust } from '../hushcore.js';
import { SING_T, singing } from '../husheast.js';

const at = ([x, y], dx = 0, dy = 0) => ({ x: x + dx, y: y + dy - FOOT });

/** Over the river on the swimmers' backs: way 1 east, -1 west. */
function* cross(h, way) {
  const from = at(way > 0 ? [4880, 2960] : [5880, 2950]), over = () => h.me.hu?.pan == null && !h.me.hop && (way > 0 ? h.me.x > 5800 : h.me.x < 4960);
  yield* h.far(from, 40, over);
  for (let t = 0; t < 14000 && !over(); t++) {
    const hu = h.me.hu ?? {}, o = hu.pan != null ? h.ws.pans[hu.pan] : null;
    if (h.me.hop || hu.out > 0) { h.keys(); yield; continue; }
    if (!o) {
      if (t % 10 === 0) { h.send({ type: 'use', past: true }); h.keys(); yield; } else if (h.near(from, 60)) { h.keys(); yield; } else yield* h.walk(from, 40, over);
      continue;
    }
    if (h.ws.fruit > 0 && !o.fed && o.t > 60) yield* h.use();
    h.keys(way, 0);
    yield;
  }
}
/** Make noise at a spot until the burl has heard it, then get out of the way. */
function* lure(h, spot, aside, wall) {
  const b = () => h.ws.burl, calm = () => ['graze', 'sleep'].includes(b().s) && !gust(h.ws).on && gust(h.ws).k < 110;
  yield* h.walk(at(spot), 16);
  for (let t = 0; t < 900 && !calm(); t++) yield* h.wait(1);
  for (let t = 0; t < 170 && !['hear', 'paw', 'charge'].includes(b().s); t++) { h.keys(t % 40 < 20 ? 1 : -1, 0, false, true); yield; }
  yield* h.walk(at(aside), 24);
  for (let t = 0; t < 700 && !h.ws.walls[wall] && !['graze', 'dazed', 'sleep'].includes(b().s); t++) yield* h.wait(1);
}
function* take(h, k) { for (let n = 0; n < 6 && !h.ws.parts[k]; n++) { yield* h.far(at(PART[k]), 40); yield* h.use(); } }
/** Quietly, and standing still while it goes by. */
function* creep(h, to, r) {
  const it = h.ws.it, near = () => ['pass', 'hunt', 'sniff'].includes(it.s) && Math.hypot(it.x - h.me.x, it.y - h.me.y - FOOT) < 620;
  for (let n = 0; n < 60 && !h.near(to, r); n++) { if (near()) yield* h.wait(20); else yield* h.far(to, r, near); }
}

export function* hush(h) {
  const ws = h.ws, held = () => h.me.hu?.out > 0;
  h.soft = true; // running is heard
  for (let n = 0; !ws.radio && !ws.won && n < 5; n++) { yield* h.far(at(RADIO), 60); yield* h.use(); }
  if (ws.step <= S.FRUIT) {
    if (!ws.notes[0]) yield* h.far(at([2560, 3950]), 60);
    for (let n = 0; !ws.notes[0] && n < 900; n++) {
      const f = ws.necks.find(q => q.s === 'lead' || q.s === 'pull') ?? h.closest(ws.necks), off = () => Math.hypot(f.x - h.me.x, f.y - h.me.y - FOOT);
      if (off() > 190) yield* h.walk(at([f.x, f.y + 40]), 130, () => off() < 150);
      else yield* h.wait(20);
    }
    for (let n = 0; n < 3 && ws.drops[0]; n++) yield* h.walk(at([ws.drops[0].x, ws.drops[0].y]), 24, () => !ws.drops[0]);
    yield* take(h, 0);
    yield* h.wait(60);
  }
  if (ws.step === S.RIVER || (ws.step > S.RIVER && ws.step < S.RUN && h.me.x < 4960)) yield* cross(h, 1);
  if (ws.step === S.BURL) {
    yield* h.far(at([7700, 3000]), 60);
    for (let n = 0; n < 6 && !ws.walls[0]; n++) yield* lure(h, n % 2 ? [8900, 2740] : [8420, 2740], n % 2 ? [8760, 2990] : [8420, 2980], 0);
    yield* h.wait(300);
    for (let n = 0; n < 6 && !ws.walls[1]; n++) yield* lure(h, n % 2 ? [10450, 2140] : [10440, 2620], n % 2 ? [10780, 2230] : [10700, 2700], 1);
    for (let t = 0; t < 1200 && !ws.walls[2] && ws.burl.s !== 'sleep'; t++) yield* h.wait(1);
    for (let n = 0; n < 8 && !ws.walls[2]; n++) {
      if (!(h.me.hu.pods > 0)) {
        yield* h.walk(at(PODS[n % 2], 0, 30), 40);
        yield* h.use();
        if (!(h.me.hu.pods > 0)) { yield* h.wait(300); continue; }
      }
      yield* h.walk(at([11740, 1100]), 14);
      h.keys(1, 0);
      yield;
      for (let t = 0; t < 900 && (gust(ws).on || gust(ws).k > 110); t++) yield* h.wait(1);
      yield* h.use();
      yield* h.wait(30);
      yield* h.walk(at([11600, 1300]), 40);
      for (let t = 0; t < 900 && !ws.walls[2]; t++) yield* h.wait(1);
    }
    yield* h.wait(120);
    yield* take(h, 1);
  }
  if (ws.step === S.MUTE) {
    if (h.me.y < 4000) { yield* creep(h, at([16500, 2500]), 80); yield* creep(h, at([20700, 4500]), 90); }
    yield* creep(h, at([FELT.x, FELT.y0 - 70]), 60);
    yield* h.walk(at([FELT.x, FELT.y0 - 10]), 14, () => ws.step > S.MUTE);
  }
  if (ws.step === S.VIOLET) {
    for (let k = Math.max(0, ws.thuds.at + 1); k < 2; k++) for (let n = 0; n < 6 && ws.thuds.at < k; n++) {
      yield* creep(h, at(TRUNKS[k], 0, 40), 40);
      for (let q = 0; q < 4; q++) { h.send({ type: 'use', past: true }); yield* h.wait(20); }
      for (let t = 0; t < 2400 && ws.thuds.at < k && ws.thuds.s === 'come'; t++) yield* h.wait(1);
    }
    yield* h.wait(20);
    yield* take(h, 2);
  }
  if (ws.step === S.GLASS) {
    if (h.me.y > 2900) {
      if (h.me.y > 7200) { yield* creep(h, at([18700, 8050]), 80); yield* creep(h, at([18700, 7000]), 80); }
      yield* creep(h, at([20700, 4700]), 60);
      for (let n = 0; n < 12 && h.me.y > 2850; n++) { // past it, when it is at the west end
        const it = ws.it;
        for (let t = 0; t < 1600 && it.s === 'guard' && !(it.rest > 60 && it.x < 20300); t++) yield* h.wait(1);
        yield* h.walk(at([20700, 2700]), 60, held);
        while (held()) yield* h.wait(5);
        if (h.me.y > 4100) yield* h.walk(at([20700, 4700]), 60);
      }
    }
    for (let n = 0; n < 40 && !ws.notes[3] && singing(ws) < 3; n++) {
      const far = ([x, y]) => Math.hypot(x - h.me.x, y - h.me.y), list = TALLS.filter((_, i) => ws.beat - ws.glass.sing[i] > SING_T - 90).sort((a, b) => far(a) - far(b));
      if (!list.length) { yield* h.wait(30); continue; }
      h.soft = false;
      yield* h.walk(at(list[0], 0, 46), 26);
      yield* h.use();
    }
    h.soft = true;
    for (let t = 0; t < 200 && !ws.notes[3]; t++) yield* h.wait(1);
    yield* take(h, 3);
  }
  h.soft = false;
  for (let n = 0; ws.step === S.RUN && !ws.finale && n < 300; n++) {
    while (held()) yield* h.wait(4);
    if (h.me.x > 5850 && h.me.x < 6500 && h.me.y < 3300) { yield* cross(h, -1); continue; }
    if (Math.hypot(h.me.x - RADIO[0], h.me.y + FOOT - RADIO[1]) < 100) { yield* h.hold(() => ws.finale || ws.won || held(), 420); continue; }
    let i = 0, d = 1e9;
    CHECK.forEach(([x, y], k) => { const e = Math.hypot(x - h.me.x, y - h.me.y - FOOT); if (e < d) { d = e; i = k; } });
    const to = CHECK[Math.max(i, ws.it.check ?? 0) + 1] ?? RADIO;
    yield* h.walk(at(to), to === RADIO ? 60 : 110, held);
  }
  for (let t = 0; t < 1200 && !ws.won && ws.finale; t++) yield* h.wait(1);
}
