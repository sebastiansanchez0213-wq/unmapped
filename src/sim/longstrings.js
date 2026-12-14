// The mask's LONG STRINGS (web only): catch anything you can see (yourself, a friend, an animal, a plant, a thing) and
// set it down anywhere on the screen. Animals and people really are where you put them. Plants and objects are kept as
// "moved" records (state.moved[planet][key] = { fx, fy, dx, dy }): they are drawn there (client/strings.js) and E
// beside them works as it did where they came from. No drawing, no input; plain data.

import { canReach, reached, REACH_X, REACH_Y } from './worn.js';
import { WORLDS } from './worlds.js';
import { targets } from './movehits.js';

const FAST = 8, FASTER = 13; // how far WASD swings you along in a tick while you hold yourself up (with shift)

/** Is this player holding themselves up on their own strings? */
export const selfHeld = player => player.hold_?.kind === 'player' && player.hold_.id === player.id;

/** Moves your own held spot by (dx, dy), staying on the map. */
function swing(state, h, dx, dy) {
  const world = WORLDS[state.landed];
  h.at = { x: Math.round(Math.max(200, Math.min((world?.mapW ?? 2800) - 200, h.at.x + dx))),
    y: Math.round(Math.max(world ? 200 : 420, Math.min(world ? world.mapH - 200 : 980, h.at.y + dy))) };
}

const near = (a, b, d) => Math.hypot(a.x - b.x, a.y - b.y) <= d;
const placed = o => !!o && typeof o === 'object' && !Array.isArray(o) && Number.isFinite(o.x) && Number.isFinite(o.y);

// where the worlds keep their animals, creatures and loose bits (everything else in a world's state is a place or a record)
const LIVING = ['herd', 'beasts', 'brutes', 'bugs', 'snakes', 'moths', 'ghosts', 'mites', 'pests', 'hounds', 'bats', 'shards', 'nulls',
  'wild', 'queen', 'fauna', 'critters', 'worms', 'souls', 'people', 'kids'];

/** Every one of those that has a place: [{ k, o }]. */
function* loose(ws) {
  for (const k of LIVING) {
    const v = ws?.[k];
    if (!v || typeof v !== 'object') continue;
    for (const o of placed(v) ? [v] : Object.values(v).flat()) if (placed(o)) yield { k, o };
  }
}
const tutor = state => (state.landed === 'Primer' && !state.primer.pipGone ? state.primer.tutor : null); // Pip
const closest = (list, at, reach) => {
  let best = null, least = reach;
  for (const item of list) {
    const o = item.o ?? item, d = Math.hypot(o.x - at.x, o.y - at.y);
    if (d <= least) { best = item; least = d; }
  }
  return best;
};

const inReach = (from, x, y) => Math.abs(x - from.x) <= REACH_X && Math.abs(y - from.y) <= REACH_Y;

/** Catch what is at (c.x, c.y): somebody, something dropped, an animal, or else the drawn thing the screen found. */
export function grab(state, player, c) {
  delete player.hold_;
  if (!canReach(state, player) || !Number.isFinite(c.x) || !Number.isFinite(c.y) || !inReach(player, c.x, c.y)) return;
  const at = { x: c.x, y: c.y }, from = { x: player.x, y: player.y };
  const start = (what, o) => { player.hold_ = { ...what, from, off: { x: o.x - c.x, y: o.y - c.y }, at: { x: o.x, y: o.y }, was: { x: o.x, y: o.y } }; };
  const who = closest(Object.values(state.players).filter(p => p.area === 'planet').map(o => ({ o: { x: o.x, y: o.y }, id: o.id })), at, 40);
  if (who) return start({ kind: 'player', id: who.id }, who.o);
  const pip = tutor(state);
  if (pip && near(at, { x: pip.x, y: pip.y - 30 }, 44)) return start({ kind: 'pip' }, pip);
  const drop = closest((state.primer.drops ?? []).filter(d => d.on === state.landed), at, 34);
  if (drop) return start({ kind: 'drop', last: { x: drop.x, y: drop.y } }, drop);
  const foe = targets(state).filter(q => q.max && !q.secret && !q.tame && Math.hypot(q.x - at.x, q.y - 16 - at.y) < q.r + 28) // something with a life to take
    .sort((a, b) => Math.hypot(a.x - at.x, a.y - 16 - at.y) - Math.hypot(b.x - at.x, b.y - 16 - at.y))[0];
  if (foe) return start({ kind: 'foe', key: foe.key, r: foe.r }, foe);
  const all = [...loose(state.worlds?.[state.landed])]; // (its feet are what it is measured from: tall ones by the middle)
  const animal = closest(all, { x: c.x, y: c.y + 10 }, 48) ?? closest(all, { x: c.x, y: c.y + 46 }, 40);
  if (animal) return start({ kind: 'loose', k: animal.k, last: { x: animal.o.x, y: animal.o.y } }, animal.o);
  const t = c.thing;
  if (t && typeof t.key === 'string' && t.key.length < 80 && Number.isFinite(t.fx) && Number.isFinite(t.fy)) {
    const rec = state.moved?.[state.landed]?.[t.key];
    const spot = rec ? { x: rec.fx + rec.dx, y: rec.fy + rec.dy } : { x: t.fx, y: t.fy };
    start({ kind: 'thing', key: t.key, fx: rec?.fx ?? t.fx, fy: rec?.fy ?? t.fy }, spot);
  }
}

/** Where the strings are now: what they hold follows. */
export function drag(state, player, c) {
  const h = player.hold_;
  if (!h) return;
  if (selfHeld(player)) { // by how far the pointer moved: the view goes with you
    if (Number.isFinite(c.dx) && Number.isFinite(c.dy)) swing(state, h, c.dx, c.dy);
    return;
  }
  if (!Number.isFinite(c.x) || !Number.isFinite(c.y)) return;
  const x = Math.max(h.from.x - REACH_X, Math.min(h.from.x + REACH_X, c.x + h.off.x));
  const y = Math.max(h.from.y - REACH_Y, Math.min(h.from.y + REACH_Y, c.y + h.off.y));
  h.at = { x: Math.round(x), y: Math.round(y) };
}

function put(state, h) {
  if (h.kind === 'foe') {
    const q = targets(state).find(o => o.key === h.key);
    if (q) { q.pull?.(h.at.x, h.at.y); q.hold?.(6); }
  } else if (h.kind === 'player') {
    const o = state.players[h.id];
    if (o?.area === 'planet') { Object.assign(o, h.at, { moving: false }); delete o.drift; delete o.fly; }
  } else if (h.kind === 'pip') {
    const pip = tutor(state);
    if (pip) Object.assign(pip, h.at);
  } else if (h.kind === 'drop' || h.kind === 'loose') {
    const list = h.kind === 'drop' ? (state.primer.drops ?? []).filter(d => d.on === state.landed)
      : [...loose(state.worlds?.[state.landed])].filter(i => i.k === h.k).map(i => i.o);
    const o = closest(list, h.last, 90);
    if (o) { Object.assign(o, h.at); h.last = { ...h.at }; }
  } else {
    ((state.moved ??= {})[state.landed] ??= {})[h.key] = { fx: h.fx, fy: h.fy, dx: Math.round(h.at.x - h.fx), dy: Math.round(h.at.y - h.fy) };
  }
}

/** Set it down. A person is set on the nearest ground they can stand on, or goes back where they were. */
export function drop(state, player, barred) {
  const h = player.hold_;
  if (!h) return;
  delete player.hold_;
  if (h.kind === 'player') {
    const o = state.players[h.id];
    if (o?.area !== 'planet') return;
    const blocked = barred(state, o);
    const free = (x, y) => ![[0, 0], [14, 0], [-14, 0], [0, 14], [0, -14]].some(([a, b]) => blocked(x + a, y + b));
    for (let r = 0; r <= 480; r += 24) {
      for (let k = 0; k < (r ? 16 : 1); k++) {
        const x = h.at.x + Math.cos(k * Math.PI / 8) * r, y = h.at.y + Math.sin(k * Math.PI / 8) * r;
        if (free(x, y)) return put(state, { ...h, at: { x: Math.round(x), y: Math.round(y) } });
      }
    }
    return put(state, { ...h, at: h.was });
  }
  put(state, h);
}

// ---- while you walk on the tentacles: two more to grab with, as the masks do, one each side ----

export const ARM = { x: 120, y: -90 }; // where each holds what it has, beside you
const same = (a, b) => !!a && !!b && a.kind === b.kind && (a.kind === 'pip' || (a.kind === 'player' ? a.id === b.id : a.kind === 'thing' || a.kind === 'foe' ? a.key === b.key
  : a.k === b.k && Math.hypot(a.last.x - b.last.x, a.last.y - b.last.y) < 4));

/** Grabber i (0 left, 1 right): catch what is at (c.x, c.y), or if it has something, set that down there. */
export function arm(state, player, c, barred) {
  const i = c.i === 1 ? 1 : 0;
  if (!canReach(state, player) || player.hold_) return;
  const arms = (player.arms ??= [null, null]), have = arms[i];
  if (have) {
    if (!Number.isFinite(c.x) || !Number.isFinite(c.y) || !inReach(player, c.x, c.y)) return;
    arms[i] = null;
    player.hold_ = { ...have, from: { x: player.x, y: player.y }, at: { x: Math.round(c.x + have.off.x), y: Math.round(c.y + have.off.y) } };
    return drop(state, player, barred);
  }
  grab(state, player, c);
  const h = player.hold_;
  delete player.hold_;
  if (h && !(h.kind === 'player' && h.id === player.id) && !same(h, arms[1 - i])) arms[i] = h;
}

// ---- what the evil god does with them: choke what they hold (hold Z), or break it (C) ----
export const CHOKE = 150; // frames to choke the life out of something
const say = (p, text) => { p.notice = text; p.noticeId = (p.noticeId ?? 0) + 1; };
const onPlanet = state => Object.values(state.players).filter(p => p.area === 'planet');

/** The end of whatever `h` holds. Nobody kills their own crew: a friend only blacks out. */
function finish(state, player, h, how) {
  if (h.kind === 'player') {
    const o = state.players[h.id];
    if (o && o !== player) { o.frozen = Math.max(o.frozen ?? 0, 150); say(o, 'YOU BLACK OUT IN THE STRINGS...'); say(player, 'THEY PASS OUT. EVEN YOU SPARE YOUR OWN CREW.'); }
    return;
  }
  if (h.kind === 'pip') state.primer.pipGone = true;
  else if (h.kind === 'drop') {
    const d = closest(state.primer.drops.filter(q => q.on === state.landed), h.last, 90);
    if (d) state.primer.drops.splice(state.primer.drops.indexOf(d), 1);
  } else if (h.kind === 'loose') {
    const o = closest([...loose(state.worlds?.[state.landed])].filter(i => i.k === h.k).map(i => i.o), h.last, 90);
    if (o) { o.slain = true; (state.slain ??= {})[state.landed] = true; }
  } else if (h.kind === 'thing') {
    if (h.key === 'rocket') return say(player, 'NOT THE ROCKET. YOU MAY WANT IT.');
    ((state.moved ??= {})[state.landed] ??= {})[h.key] = { fx: h.fx, fy: h.fy, dx: Math.round(h.at.x - h.fx), dy: Math.round(h.at.y - h.fy), broken: true };
  }
  remain(state, player, h, how);
}
function remain(state, player, h, how) {
  const left = (state.remains ??= []);
  left.push({ on: state.landed, x: Math.round(h.at.x), y: Math.round(h.at.y), how, t: state.tick });
  if (left.length > 40) left.shift();
  say(player, how === 'choke' ? 'CHOKED. IT GOES LIMP.' : 'SNAPPED TO PIECES.');
}
const alive = (state, key) => targets(state).some(q => q.key === key);

/** Z, down or up. */
export function choke(state, player, c) {
  if (c.on && canReach(state, player)) player.choking = true;
  else delete player.choking;
}

/** C: everything held is broken at once. A great beast takes a heavy blow instead, and not too often. */
export function snap(state, player) {
  if (!canReach(state, player)) return;
  const hit = h => {
    if (h.kind !== 'foe') { finish(state, player, h, 'break'); return true; }
    if (state.tick < (player.snapped ?? 0)) return false;
    player.snapped = state.tick + 100;
    targets(state).find(o => o.key === h.key)?.hit?.(player, onPlanet(state), 30);
    if (!alive(state, h.key)) { remain(state, player, h, 'break'); return true; }
    say(player, 'SNAP!');
    return false; // (still held, unless that was the end of it)
  };
  if (player.hold_ && !selfHeld(player) && hit(player.hold_)) delete player.hold_;
  player.arms?.forEach((h, i) => { if (h && hit(h)) player.arms[i] = null; });
}

/** One frame of squeezing what `h` holds; true once there is nothing left of it. */
function squeeze(state, player, h) {
  h.sq = (h.sq ?? 0) + 1;
  h.at = { x: h.at.x + (h.sq % 4 < 2 ? 5 : -5), y: h.at.y }; // it struggles
  if (h.kind === 'foe') {
    if (h.sq % 15 === 0) targets(state).find(o => o.key === h.key)?.hit?.(player, onPlanet(state), 6);
    if (alive(state, h.key)) return false;
    remain(state, player, h, 'choke');
    return true;
  }
  if (h.sq < CHOKE) return false;
  finish(state, player, h, 'choke');
  return true;
}

/** The legs, out or in (G). Put away over a wall or a sea, you are set down on the nearest ground. */
export function legs(state, player, c, barred) {
  if (c.on && canReach(state, player)) player.legs = true;
  else if (player.legs) stepDown(state, player, barred);
}
function stepDown(state, player, barred) {
  delete player.legs;
  delete player.choking;
  if (player.area !== 'planet') return;
  const blocked = barred(state, player);
  for (let r = 0; r <= 1500; r += 30) for (let k = 0; k < (r ? 24 : 1); k++) {
    const x = player.x + Math.cos(k * Math.PI / 12) * r, y = player.y + Math.sin(k * Math.PI / 12) * r;
    if (![[0, 0], [14, 0], [-14, 0], [0, 14], [0, -14]].some(([a, b]) => blocked(x + a, y + b))) { player.x = x; player.y = y; return; }
  }
}

/** Every tick, after the world has had its turn: what is held stays where the strings hold it. */
export function holdTick(state, barred) {
  // the dead stay dead (their worlds do not know: they are kept far off the map)
  if (state.slain?.[state.landed]) for (const { o } of loose(state.worlds?.[state.landed])) if (o.slain) o.x = o.y = -99999;
  const living = h => h.kind !== 'foe' || targets(state).some(q => q.key === h.key);
  for (const player of Object.values(state.players)) {
    if (player.legs && !canReach(state, player)) stepDown(state, player, barred);
    if (player.arms) {
      if (!canReach(state, player) || !player.arms.some(Boolean)) delete player.arms; // (what they had stays where it is)
      else player.arms.forEach((h, i) => {
        if (!h) return;
        if (!living(h)) { player.arms[i] = null; return; }
        h.at = { x: Math.round(player.x + (i ? ARM.x : -ARM.x)), y: Math.round(player.y + ARM.y) };
        if (player.choking && squeeze(state, player, h)) { player.arms[i] = null; return; }
        put(state, h); // carried along beside you
      });
    }
    if (!player.hold_) continue;
    if (!canReach(state, player)) { delete player.hold_; continue; } // the mask came off, or a fight began: it stays where it is
    if (selfHeld(player)) { // WASD swings you along, fast, over whatever is below
      const { x, y, shift } = player.keys, step = (shift ? FASTER : FAST) * (x && y ? Math.SQRT1_2 : 1);
      if (x || y) swing(state, player.hold_, x * step, y * step);
      if (x) player.face = x < 0 ? 'left' : 'right';
      else if (y) player.face = y < 0 ? 'up' : 'down';
    }
    else if (!living(player.hold_) || (player.choking && squeeze(state, player, player.hold_))) { delete player.hold_; continue; }
    put(state, player.hold_);
  }
}

/** Is somebody's strings holding this player up? */
export const heldUp = (state, player) => Object.values(state.players)
  .some(o => [o.hold_, ...(o.arms ?? [])].some(h => h?.kind === 'player' && h.id === player.id));

/** For a player beside a plant or object that has been moved: where it came from, as seen from them; else null. */
export function movedSpot(state, player) {
  const records = Object.entries(state.moved?.[state.landed] ?? {}).filter(([key, r]) => !/^p-?\d/.test(key) && !r.broken).map(([, r]) => r); // (not the old torn pieces of ground)
  const rec = closest(records.map(r => ({ o: { x: r.fx + r.dx, y: r.fy + r.dy }, r })), player, 66)?.r;
  return rec && Math.hypot(rec.dx, rec.dy) > 24 ? { x: player.x - rec.dx, y: player.y - rec.dy } : null;
}

/** Runs `act` for a player as if the moved thing beside them were still where it came from. */
export function asBefore(state, player, act) {
  const spot = movedSpot(state, player);
  if (!spot) return false;
  player.reach = spot;
  reached(player, act);
  delete player.reach;
  return true;
}
