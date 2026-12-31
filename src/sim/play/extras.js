import { hasRoom } from '../bag.js';
// Auto play, the second round: everything the notepads leave optional. Every alien, every side job and
// boss, and (once the game is beaten) a place in the Ark for everything. While it does these, hazards
// do not hurt the bot (player.untouched). All of it goes through the same commands your own keys send.

import { WORLDS } from '../worlds.js';
import * as Haul from '../haul.js';
import { swarmAll } from './swarm.js';
import { puppet as puppetFight } from './empyrean.js';
import * as Ark from '../ark.js';
import { WILD_ON } from '../tame.js';
import { shipPlace } from '../primer.js';
import { FOLK, folkOf, lamps, residents } from '../folk.js';
import { PLACES } from '../villages.js';
import { ODD } from '../derma.js';
import * as Beasts from '../dermabeasts.js';
import { scrapOn, middle, stretch } from '../lethe.js';
import * as King from '../shokking.js';
import * as Flesh from '../fleshland.js';
import { PLACE, at as circuitAt } from '../circuitra.js';
import { geo as nullGeo, ROOM_X, ROOM_Y, ROOM_W, ROOM_H } from '../null.js';
import * as City from '../nullcity.js';
import * as G from '../gambit.js';
import { RUINS, clocks } from '../tempus.js';
import * as Y from '../ysmere.js';
import * as Pause from '../pause.js';
import { trees, onRoute, BULBS_TO_TAME } from '../corona.js';
import * as Sky from '../heaven.js';
import { DEEDS } from '../empyrean.js';
import * as Story from '../story.js';
import * as Spark from '../sparkking.js';
import { cityAt, water, ASHWRIGHT } from '../osseon.js';
import { things } from '../vigil.js';
import { findPath } from './path.js';
import { inkbeard } from './osseon.js';
import { route, travel } from './gambit.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const xy = ([x, y], dy = 0) => ({ x, y: y + dy });
const around = (c, r, n = 16) => Array.from({ length: n }, (_, k) => ({ x: c.x + Math.cos(k * 2 * Math.PI / n) * r, y: c.y + Math.sin(k * 2 * Math.PI / n) * r }));

/** Run a job, but never for longer than this. */
export function* within(ticks, job) {
  for (let t = 0; t < ticks; t++) {
    if (job.next().done) return true;
    yield;
  }
  return false;
}

// ---- small things ----

/** A press of E. */
function* press(h) {
  h.keys();
  h.send({ type: 'use' });
  yield* h.wait(8);
}
/** Walk up and press E until it is done. */
function* tap(h, to, done, r = 40, tries = 4) {
  for (let i = 0; i < tries && !done(); i++) {
    yield* h.far(to, i < 2 ? r : Math.max(14, r / 2));
    yield* h.use();
    if (h.me.choice) yield* h.answer(0);
  }
}
/** Walk up and hold E until it is done. */
function* holdAt(h, to, done, r = 40, max = 900) {
  for (let i = 0; i < 3 && !done(); i++) {
    yield* h.far(to, i ? r / 2 : r);
    yield* h.hold(done, max);
  }
}
/** One tick of walking straight at a point, never running. */
function creep(h, p, r = 8) {
  const dx = p.x - h.me.x, dy = p.y - h.me.y;
  if (Math.abs(dx) > r && Math.abs(dx) >= Math.abs(dy)) h.keys(Math.sign(dx), 0);
  else if (Math.abs(dy) > r) h.keys(0, Math.sign(dy));
  else if (Math.abs(dx) > r) h.keys(Math.sign(dx), 0);
  else h.keys();
}

// ---- the bag ----

/** Make room: the bag holds only five. The rest goes up into the ship's cargo, not away. */
function emptyBag(h, keep) {
  const p = h.state.primer;
  p.cargo.push(...p.bag.filter(i => i !== keep));
  p.bag = p.bag.filter(i => i === keep);
}

/** Points along the walk from `from` to `to`. */
function routeTo(h, from, to) {
  const pts = findPath(h.blocked(), from, to, 100, 60000);
  return pts.length > 1 ? pts : [to];
}

// ---- the aliens ----

function* tame(h, name) {
  const id = WILD_ON[name], have = () => h.state.tamed?.includes(id);
  for (let t = 0; t < 60 && !have(); t++) {
    const w = h.ws.wild;
    if (!w) return;
    if (w.hop) { yield* h.wait(30); continue; }
    if (dist(h.me, w) > 420) yield* h.far({ x: w.x + 330, y: w.y }, 50, () => dist(h.me, h.ws.wild) < 400);
    // round whatever is in the way, a step at a time
    for (let go = 0; go < 4 && dist(h.me, h.ws.wild) > 66 && !h.ws.wild.hop; go++) {
      const path = routeTo(h, h.me, h.ws.wild);
      for (const p of path) {
        for (let k = 0; k < 120 && dist(h.me, p) > 12 && dist(h.me, h.ws.wild) > 66; k++) { creep(h, p, 6); yield; }
        if (dist(h.me, h.ws.wild) <= 66 || h.ws.wild.hop) break;
      }
    }
    const trust = h.ws.wild.trust;
    yield* h.hold(() => have() || h.ws.wild.trust > trust, 120);
    yield* h.wait(10);
  }
}

// ---- the people of Derma and Lethe ----

function* folk(h, name) {
  const ws = h.ws, f = folkOf(name, ws), F = FOLK[name], P = PLACES[name];
  const who = role => residents(name, h.state.tick).find(p => p.role === role);
  function* talk(role, done) {
    for (let i = 0; i < 5 && !done(); i++) {
      yield* h.far(who(role), 60);
      yield* h.walk(() => who(role), 50);
      yield* h.use();
      if (h.me.choice) yield* h.answer(role === 'riddle' ? F.riddle.right : 0);
    }
  }
  yield* talk('errand', () => f.errand >= 1);
  for (let i = 0; i < P.parts.length && f.errand === 1 && f.parts < 5; i++) if (!f.gone[`part:${i}`]) yield* tap(h, P.parts[i], () => f.gone[`part:${i}`], 40);
  yield* talk('errand', () => f.errand === 2 || f.parts < 5);
  yield* talk('lamps', () => f.lamp >= 1);
  // (each lamp from several sides too: an animal by it would be petted instead)
  for (let i = 0; i < 3 && f.lamp === 1; i++) {
    const l = lamps(name)[i];
    for (const [dx, dy] of [[0, 0], [0, 55], [55, 0], [-55, 0], [0, -55]]) if (!f.lamps[i]) yield* tap(h, { x: l.x + dx, y: l.y + dy }, () => f.lamps[i], 24, 1);
  }
  yield* talk('riddle', () => f.riddle === 1);
  if (f.kid.s === 0) yield* tap(h, P.child, () => f.kid.s !== 0, 50);
  for (let i = 0; i < 4 && f.kid.s === 1; i++) {
    yield* h.far(P.villages[0], 150);
    yield* h.wait(150);
  }
  // (from another side if some animal is standing right in front of it)
  for (let i = 0; i < P.sights.length; i++) {
    const s = P.sights[i];
    for (const [dx, dy] of [[0, 0], [0, 100], [100, 0], [-100, 0], [0, -100]]) if (!f.seen[i]) yield* tap(h, { x: s.x + dx, y: s.y + dy }, () => f.seen[i], 30, 1);
  }
}

// ---- Derma ----

function* oddities(h) {
  for (let tries = 0; h.ws.odd.includes(false) && tries < 20; tries++) {
    yield* h.far(h.closest(ODD.filter((o, k) => !h.ws.odd[k])), 90);
    yield* h.use();
    yield* h.wait(40);
  }
}
/** The four things in the skin, each in its own way. */
function* skin(h) {
  for (let i = 0; i < 4; i++) {
    for (let t = 0; t < 30000 && h.ws.beasts && !h.ws.beasts[i].dead; t++) {
      const b = h.ws.beasts[i], me = h.me, soft = Beasts.soft(b), d = Math.hypot(b.x - me.x, b.y - me.y);
      if (d > 700) { yield* h.far({ x: b.x, y: b.y }, 300, () => dist(h.me, h.ws.beasts[i]) < 400); continue; }
      if (Beasts.strikable(h.ws, me)) { // close enough to what is soft
        h.keys();
        if (t % 6 === 0) h.send({ type: 'use', past: true });
      } else if (b.kind === 'listener') h.keys(); // stand still: it comes up to listen
      else if (b.kind === 'starer') { // face it, and it stops
        if (d > 100 || t % 40 === 0) creep(h, b);
        else h.keys();
      } else if (soft) creep(h, { x: soft[0], y: soft[1] });
      else if (d > 220) creep(h, b);
      else h.keys();
      yield;
    }
  }
}

// ---- Lethe ----

function* memories(h) {
  const ws = h.ws, skip = new Set();
  for (let tries = 0; ws.memory.includes(false) && tries < 80; tries++) {
    const [si, sj] = stretch(h.me.x, h.me.y);
    let best = null;
    for (let r = 1; r < 40 && !best; r++) {
      for (let j = sj - r; j <= sj + r; j++) {
        for (let i = si - r; i <= si + r; i++) {
          if (Math.max(Math.abs(i - si), Math.abs(j - sj)) !== r || skip.has(`${i},${j}`) || !scrapOn(ws, i, j)) continue;
          const m = middle(i, j);
          if (m.x < 100 || m.y < 100 || m.x > WORLDS.Lethe.mapW - 100 || m.y > WORLDS.Lethe.mapH - 100 || h.blocked()(m.x, m.y)) continue;
          if (!best || dist(h.me, m) < dist(h.me, best)) best = { ...m, key: `${i},${j}` };
        }
      }
    }
    if (!best) { skip.clear(); yield* h.far({ x: 2000 + tries * 977 % 20000, y: 2000 + tries * 631 % 14000 }, 300); continue; }
    const had = ws.memory.filter(Boolean).length;
    yield* h.far(best, 30, () => ws.memory.filter(Boolean).length > had);
    if (ws.memory.filter(Boolean).length === had) skip.add(best.key);
  }
}

// ---- Flesheng: the Shokking ----

export function* shokking(h) {
  const ws = h.ws;
  if (ws.shokkingBeaten || !(ws.made || ws.hung)) return; // (no bait yet: play/flesheng.js makes it)
  h.never = (x, y) => Flesh.isSea(x, y);
  const [x, y] = King.stakeOf(ws);
  for (let go = 0; go < 6 && !ws.shokkingBeaten; go++) {
    yield* h.far({ x, y: y + 20 }, 36);
    if (!ws.king) yield* h.use();
    for (let t = 0; t < 20000 && ws.king; t++) {
      const k = ws.king;
      if (k.state !== 'stranded') h.keys();
      else {
        const d = dist(h.me, k);
        if (k.t % 170 >= 140) h.keys();
        else if (d > King.REACH - 20) creep(h, k);
        else h.keys(0, 0, true);
      }
      yield;
    }
    yield* h.wait(60);
  }
  h.never = null;
}

// ---- Circuitra: the bug in the vault, played on the screen ----

export function* vault(h) {
  const ws = h.ws, p = h.state.primer;
  // the lock wants ROOT's key in the bag: fetch it back down if it went up into cargo
  if (!ws.bugBeaten && !p.bag.includes('root_key') && p.cargo.includes('root_key')) {
    p.cargo.splice(p.cargo.indexOf('root_key'), 1);
    if (!hasRoom(p, 'root_key')) emptyBag(h);
    p.bag.push('root_key');
  }
  // or it may still lie where it fell, if the bag was full when ROOT gave it
  const lying = () => p.drops.find(d => d.type === 'root_key' && d.on === 'Circuitra');
  for (let i = 0; i < 20 && !ws.bugBeaten && lying(); i++) {
    emptyBag(h, 'root_key');
    yield* h.far(lying(), 30);
    h.send({ type: 'use' }); // E, not reaching over what lies there
    yield* h.wait(8);
  }
  for (let go = 0; go < 6 && !ws.bugBeaten && ws.rebooted; go++) {
    const [x, y] = circuitAt(ws, PLACE.vault);
    yield* h.far({ x, y: y + 60 }, 30);
    yield* h.use();
    while (h.me.mini?.id) { h.keys(); yield; }
    yield* h.wait(30);
  }
}

// ---- Null ----

function* lanterns(h) {
  const s = City.spots(h.ws.flip), c = City.city(h.ws);
  for (let i = 0; i < s.lamps.length; i++) if (!c.lamps[i]) yield* tap(h, xy(s.lamps[i]), () => c.lamps[i], 40);
}
function* nothing(h) {
  const ws = h.ws, geo = nullGeo(ws.flip);
  // the corner kept for indoors whisks you off: never plan a way through it
  h.never = (x, y) => x > ROOM_X - 320 && x < ROOM_X + ROOM_W + 320 && y > ROOM_Y - 320 && y < ROOM_Y + ROOM_H + 320;
  for (let i = 0; i < 5 && !ws.done; i++) if (!ws.coreGot[i]) yield* tap(h, xy(geo.cores[i]), () => ws.coreGot[i], 40);
  for (let i = 0; i < 4 && ws.carried > 0; i++) yield* tap(h, ws.home, () => ws.carried === 0, 80);
  for (let i = 0; i < 12; i++) if (!ws.echoes[i]) yield* tap(h, xy(geo.echoes[i]), () => ws.echoes[i], 40);
  // the elder's lantern, without which the anchors will not hold
  if (!ws.lantern) yield* tap(h, xy(geo.spire, 70), () => ws.lantern, 40);
  for (let k = 0; k < 4 && !ws.saved; k++) {
    if (!ws.anchored[k]) yield* holdAt(h, xy(geo.stones[k], 40), () => ws.anchored[k], 40, 1400);
  }
  if (!ws.saved) yield* holdAt(h, xy(geo.spire, 90), () => ws.saved, 50, 2200);
}


// ---- Gambit's story ----

function* chessWalk(h, to, r = 50) {
  const [tx, ty] = [Math.floor(to.x / G.TILE), Math.floor(to.y / G.TILE)];
  if (dist(h.me, to) > 600) {
    const points = route(h, (x, y) => Math.abs(x - tx) <= 1 && Math.abs(y - ty) <= 1);
    if (points) yield* travel(h, points, () => dist(h.me, to) < 400);
  }
  yield* h.walk(to, r);
}

function* chess(h) {
  const ws = h.ws;
  const inRoom = () => h.me.gambitRoom !== null && h.me.gambitRoom !== undefined;
  /** In at a door, up to whoever is there, and out again. */
  function* visit(door, done) {
    for (let i = 0; i < 4 && !done(); i++) {
      if (!inRoom()) {
        yield* chessWalk(h, door, 40);
        yield* h.use();
        yield* h.wait(20);
        if (!inRoom()) continue;
      }
      const kind = h.me.gambitRoom, people = G.roomPeople(ws, kind);
      if (people.length) {
        const mean = k => people.reduce((a, q) => a + q[k], 0) / people.length;
        yield* h.walk(xy(G.roomSpot(kind, mean(2), mean(3) + 20)), 30);
        yield* h.use();
        while (h.me.mini?.id) { h.keys(); yield; }
        yield* h.wait(20);
        if (h.me.choice) yield* h.answer(0);
      }
      const out = xy(G.roomSpot(kind, 300, 440));
      yield* h.walk(xy(G.roomSpot(kind, 300, 390)), 14); // round the furniture, to before the door
      for (let t = 0; t < 600 && inRoom(); t++) { creep(h, out, 6); yield; }
    }
  }

  if (!ws.talked) { yield* chessWalk(h, xy(G.KING), 50); yield* h.use(); }
  for (let go = 0; go < 6 && !ws.knightsFree; go++) {
    if (!ws.tour) { yield* chessWalk(h, xy(G.STABLE, 14), 50); yield* h.use(); }
    while (ws.tour) {
      const { x, y, step } = ws.tour;
      yield* h.walk({ x: x * G.TILE + 120, y: y * G.TILE + 120 }, 50, () => !ws.tour || ws.tour.step !== step);
      yield;
    }
  }
  yield* visit(xy(G.CATH, 24), () => ws.bishopsFree);
  for (let k = 0; k < 4 && !ws.rooksFree; k++) {
    if (ws.beacons & (1 << k)) continue;
    const t = G.BEACON_T[k], at = { x: t[0] * G.TILE + 120, y: t[1] * G.TILE + 126 };
    for (let i = 0; i < 4 && !(ws.beacons & (1 << k)); i++) { yield* chessWalk(h, at, 40); yield* h.use(); }
  }
  yield* visit(xy(G.CASTLE, 22), () => ws.rooksFree);
  if (!ws.queenHired) ws.shards = Math.max(ws.shards, 3);
  yield* visit(xy(G.IVORY, 22), () => ws.queenHired);
  for (let go = 0; go < 12 && !ws.kingBeaten; go++) yield* visit(xy(G.BLACK, 24), () => ws.kingBeaten);
}

// ---- Corona: a veinstrider ----

function* strider(h) {
  const ws = h.ws;
  if (ws.tamed) return;
  const grown = trees(ws.up).slice().sort((a, b) => Math.hypot(a[0] - h.me.x, a[1] - h.me.y) - Math.hypot(b[0] - h.me.x, b[1] - h.me.y));
  for (let i = 0; i < grown.length && i < 12 && ws.bulbs < BULBS_TO_TAME - ws.fed; i++) {
    const [x, y] = grown[i];
    yield* h.far({ x, y: y + 20 }, 40);
    for (let k = 0; k < 4 && ws.bulbs < BULBS_TO_TAME - ws.fed; k++) yield* h.use();
  }
  for (let go = 0; go < 10 && !ws.tamed && ws.bulbs > 0; go++) {
    let best = null;
    for (let r = 0; r < 4; r++) {
      for (let d = 0; d < 60000; d += 300) {
        const [x, y] = onRoute(r, d);
        const side = around({ x, y }, 110, 8).find(p => !h.blocked()(p.x, p.y));
        if (side && (!best || dist(h.me, side) < dist(h.me, best))) best = side;
      }
    }
    if (!best) return;
    yield* h.far(best, 30);
    for (let t = 0; t < 400 && !h.me.call?.here; t++) { h.keys(); yield; }
    if (!h.me.call?.here) continue;
    yield* h.walk({ x: h.me.call.x, y: h.me.call.y }, 130);
    for (let k = 0; k < BULBS_TO_TAME && !ws.tamed && h.me.call?.here; k++) yield* h.use();
  }
}

// ---- Tempus: Ysmere and the Pause ----

function* pauseFight(h) {
  const ws = h.ws;
  const auto = h.state.auto, was = auto?.extras;
  if (auto) auto.extras = true; // (nothing hurts the self-player in this fight, as in the second round)
  for (let go = 0; go < 6 && !Y.isBack(ws); go++) { // the last jump: he comes half way
    if (!ws.freeze && !(ws.ys.quake > 0)) yield* holdAt(h, Y.SWITCH, () => ws.ys.quake > 0, 40, 200);
    for (let t = 0; t < 800 && ws.ys.quake > 0 && !ws.freeze; t++) { h.keys(); yield; }
    for (let t = 0; t < 40000 && ws.freeze?.boss; t++) {
      const b = ws.freeze.boss, me = h.me;
      if (b.state === Pause.EXPOSED) {
        const core = { x: b.coreX, y: b.coreY };
        if (dist(me, core) < 60) h.keys(0, 0, true);
        else h.step(core);
      } else h.step({ x: b.cx + Math.cos(t * 0.016) * 150, y: b.cy + Math.sin(t * 0.016) * 110 });
      yield;
    }
    yield* h.wait(60);
    if (h.me.choice) yield* h.answer(0);
    for (let t = 0; t < 700 && ws.freeze && !ws.freeze.boss; t++) { h.keys(); yield; }
    for (let t = 0; t < 400 && ws.pauseBeaten && ws.ys.quake > 0; t++) { h.keys(); yield; }
  }
  if (auto) auto.extras = was;
}

export function* ysmere(h) {
  const ws = h.ws, s = ws.ys;
  h.never = (x, y) => Y.sinking(s, x, y);
  if (Y.isBack(ws)) return;
  const fountain = { x: Y.FX, y: Y.CITY_Y + Y.CITY_H / 2 };

  /** Hold E at a clock until `most` is wound, let go, and wait out the rewind. */
  function* rewind(clock) {
    const t0 = () => ws.time[h.me.id];
    for (const [i, j] of [[35, 92], [105, 35], [-35, 35]]) {
      yield* h.far({ x: clock.x + i, y: clock.y + j }, 14);
      let held = 0;
      for (let t = 0; t < 1600 && (t0()?.held ?? 0) < 1490; t++) {
        h.keys(0, 0, true);
        yield;
        const now = t0()?.held ?? 0;
        if (t > 60 && now <= held) break;
        held = now;
      }
      if ((t0()?.held ?? 0) < 10) continue;
      h.keys();
      yield* h.wait(10);
      for (let t = 0; t < 3000 && t0().rewind > 0; t++) { h.keys(); yield; }
      return;
    }
  }
  for (let i = 0; i < RUINS.length && s.stage < 2 && !ws.ruinOpen.some(Boolean); i++) {
    const [x, y] = RUINS[i], near = clocks.slice().sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
    yield* h.far(near, 100);
    yield* h.far({ x, y: y + 150 }, 60);
    yield* rewind(near);
    yield* h.wait(40);
  }
  yield* h.far({ x: Y.GATE_X, y: fountain.y }, 200);
  yield* h.wait(30);

  function* parts(got) {
    for (let tries = 0; !got() && tries < 12; tries++) {
      const left = Y.pieces(s);
      if (!left.length) return;
      const p = h.closest(left), n = left.length;
      if (p.kind === 0) yield* tap(h, p, () => Y.pieces(s).length < n, 40);
      else yield* holdAt(h, p, () => Y.pieces(s).length < n, 40, 400);
    }
  }
  function* turn(era) {
    for (let i = 0; i < 4 && s.era !== era; i++) {
      yield* holdAt(h, Y.SWITCH, () => s.quake > 0, 40, 200);
      for (let t = 0; t < 1600 && s.quake > 0; t++) { h.keys(); yield; }
      yield* h.wait(40);
    }
  }
  if (!s.gotHeart) {
    if (!s.gotKey) yield* parts(() => s.gotKey);
    if (!s.deepSeen) {
      yield* turn(Y.LUSK);
      yield* parts(() => s.gotShard);
    }
    yield* turn(Y.SILVER);
    yield* tap(h, xy(Y.ARCHIVE_AT), () => s.gotCell, 30);
    for (let k = 0; k < 4; k++) {
      const b = Y.BRAZIERS[k];
      if (!(s.rites & 1 << k)) yield* holdAt(h, { x: b.x, y: b.y + 30 }, () => s.rites & 1 << k, 40, 300);
    }
    yield* tap(h, fountain, () => s.gotHeart, 120);
  }
  yield* pauseFight(h);
}

// ---- heaven ----

function* paradise(h) {
  const ws = h.ws;
  for (let t = 0; t < 3000 && !Sky.open(ws); t++) { h.keys(); yield; }
  if (!Sky.open(ws)) return;
  const s = Sky.sky(ws);
  if (!ws.took) yield* tap(h, xy(Story.TAKES.wings), () => ws.took, 50); // the wings: the good god
  yield* tap(h, xy(Sky.PIP), () => s.pip, 60);
  for (const f of Sky.friends(ws, DEEDS)) yield* tap(h, xy(f.at), () => s.greeted.includes(f.id), 50);
  for (let i = 0; i < Sky.STARS.length; i++) yield* tap(h, xy(Sky.STARS[i]), () => s.stars.includes(Sky.WORLD_NAMES[i]), 40);
  for (let i = 0; i < Sky.FEATHERS.length; i++) if (!s.feathers.includes(i)) yield* h.far(xy(Sky.FEATHERS[i]), 40, () => s.feathers.includes(i));
  yield* tap(h, xy(Sky.MASKS[0]), () => s.sung || s.song, 80);
  for (let t = 0; t < 40 && !s.sung && s.song; t++) {
    while (s.song && s.song.show > 0) { h.keys(); yield; }
    const bell = s.song?.seq[s.song.at];
    if (bell === undefined) break;
    yield* h.walk(xy(Sky.BELLS[bell]), 40);
    yield* h.use();
  }
  if (!ws.encored) yield* within(400000, puppetFight(h, true)); // the encore: the Puppet Master once more
  if (ws.encored && !ws.took) yield* tap(h, xy(Story.TAKES.wings), () => ws.took, 50); // and the wings lie by the gates again
}

// ---- the Spark King ----

export function* spark(h) {
  const { state } = h;
  const king = () => state.primer.king;
  for (let t = 0; t < 40000 && king(); t++) {
    const k = king(), me = h.me;
    if (me.area !== 'planet') return;
    if (k.s === 'spent') {
      if (dist(me, k) > Spark.REACH - 30) creep(h, k);
      else { h.keys(); if (t % 8 === 0) h.send({ type: 'use', past: true }); }
    } else creep(h, { x: Spark.START.x + 200, y: Spark.START.y });
    yield;
  }
  h.keys();
  yield* h.wait(60);
}

// ---- each planet ----

const OWN = {
  Derma: [oddities, skin],
  Lethe: [memories, h => folk(h, 'Lethe')],
  Circuitra: [vault],
  Flesheng: [shokking],
  Null: [h => tame(h, 'Null'), lanterns, nothing],
  Gambit: [chess],
  Corona: [strider, h => tame(h, 'Corona')],
  Tempus: [ysmere],
  Swarm: [swarmAll],
  Osseon: [inkbeard, h => tame(h, 'Osseon')],
  Empyrean: [paradise],
};

/** Everything optional on the planet you stand on. */
export function* extras(h, name) {
  for (const job of OWN[name] ?? []) {
    yield* within(150000, job(h));
    h.keys();
    h.never = h.avoid = null;
    if (h.me.choice) yield* h.answer(0);
  }
}

// ---- the Ark ----

/** Stand at every empty place of this world and freeze what belongs there. */
export function* freeze(h) {
  const { state } = h, skip = new Set();
  for (let tries = 0; tries < 400 && Ark.open(state); tries++) {
    const left = Ark.places(state, h.me).filter(p => !skip.has(p.key));
    if (!left.length) break;
    const at = h.closest(left);
    yield* within(6000, h.far(at, 70));
    h.send({ type: 'arkFreeze' });
    yield* h.wait(3);
    if (Ark.has(state, at.key)) continue;
    const near = Ark.nearest(state, h.me);
    if (!near || near.d > Ark.REACH) skip.add(at.key);
  }
}

// ---- what is left ----

// ---- the Long Haul ----

/** Read every survey station of this planet, rank by rank (haul.js), for as long as that takes. */
export function* haulWork(h, name) {
  const spec = WORLDS[name];
  for (let n = 0; n < 100000; n++) {
    const ws = h.ws;
    if (!ws || !spec || Haul.complete(ws)) return;
    const s = Haul.open(name, spec, ws, h.me)[0];
    if (!s) { yield* h.wait(10); continue; }
    if (dist(h.me, s) > Haul.REACH - 60) yield* within(30000, h.far(s, 70));
    if (dist(h.me, s) > Haul.REACH - 40) { // it cannot be reached: it counts as read (the spare stations make up for it)
      h.send({ type: 'haulSkip', key: s.key });
      yield* h.wait(2);
      continue;
    }
    const rank = ws.haul.rank, until = Haul.holdTicks(rank) + 400;
    for (let t = 0; t < until && ws.haul.rank === rank && !ws.haul.done[s.key]; t += 20) yield* h.wait(20);
  }
}

/** Does this planet still hold something for the second round? */
export function owes(state, name) {
  if (state.school) return false;
  if (name === 'Primer') return false && !state.primer?.kingBeaten && !state.round?.Primer?.extras && !!state.progress.beaten;
  const did = state.round?.[name] ?? {};
  if (!did.extras) return true;
  if (!did.haulDone && WORLDS[name]?.mapW && !Haul.complete(state.worlds[name])) return true;
  return Ark.open(state) && !did.frozen && Ark.leftOn(state, name).length > 0;
}

/** Mark a part of this planet's second round as done (or given up on), so it is not tried for ever. */
export function did(state, name, part) {
  ((state.round ??= {})[name] ??= {})[part] = true;
}
export const wants = (state, name, part) => !state.round?.[name]?.[part];
