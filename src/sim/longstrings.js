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

// ---- two strings, one each side: they reach out, reel what they catch up beside you, and set it down again ----

export const ARM = { x: 120, y: -90 }; // where each holds what it has, beside you
export const OUT = 9, REEL = 22, SET = 22; // ticks: the string flies out, reels it up to you, sets it down
const same = (a, b) => !!a && !!b && a.kind === b.kind && (a.kind === 'pip' || (a.kind === 'player' ? a.id === b.id : a.kind === 'thing' || a.kind === 'foe' ? a.key === b.key
  : a.k === b.k && Math.hypot(a.last.x - b.last.x, a.last.y - b.last.y) < 4));
const ease = u => u * u * (3 - 2 * u);
/** Part of the way (u, 0 to 1) from a to b, in an arc `high` above the straight line. */
const along = (a, b, u, high) => ({ x: Math.round(a.x + (b.x - a.x) * ease(u)), y: Math.round(a.y + (b.y - a.y) * ease(u) - Math.sin(Math.PI * u) * high) });

/** Grabber i (0 left, 1 right): catch what is at (c.x, c.y), or if it has something, set that down there. */
export function arm(state, player, c) {
  const i = c.i === 1 ? 1 : 0;
  if (!canReach(state, player) || player.hold_) return;
  const arms = (player.arms ??= [null, null]), have = arms[i];
  if (have) {
    if (have.go || !Number.isFinite(c.x) || !Number.isFinite(c.y) || !inReach(player, c.x, c.y)) return;
    have.go = { t: 0, from: { ...have.at }, to: { x: Math.round(c.x + have.off.x), y: Math.round(c.y + have.off.y) } };
    return;
  }
  grab(state, player, c);
  const h = player.hold_;
  delete player.hold_;
  if (h && !(h.kind === 'player' && h.id === player.id) && !same(h, arms[1 - i])) arms[i] = { ...h, t: 0 };
}

/** The strings put away: whatever they carry is set down below where it hangs. */
export function stow(state, player) {
  for (const h of player.arms ?? []) if (h && !h.go) h.go = { t: 0, from: { ...h.at }, to: { x: h.at.x, y: Math.round(player.y) } };
}

/** It touches down (a person on ground they can stand on). */
function settle(state, player, h, barred) {
  const mine = player.hold_;
  player.hold_ = { ...h, at: h.go.to };
  drop(state, player, barred);
  if (mine) player.hold_ = mine;
}

/** One tick of a string that has hold of something; false once it has let go. */
function carry(state, player, h, i, barred) {
  if (h.go) {
    const u = Math.min(1, ++h.go.t / SET);
    h.at = along(h.go.from, h.go.to, u, 60);
    if (u < 1) { put(state, h); return true; }
    settle(state, player, h, barred);
    return false;
  }
  if (++h.t <= OUT) return true; // the string is still on its way: not touched yet
  const side = { x: player.x + (i ? ARM.x : -ARM.x), y: player.y + ARM.y };
  h.at = h.t < OUT + REEL ? along(h.was, side, (h.t - OUT) / REEL, 50)
    : { x: Math.round(h.at.x + (side.x - h.at.x) * 0.35), y: Math.round(h.at.y + (side.y - h.at.y) * 0.35) }; // it swings a little behind you
  put(state, h);
  return true;
}

/** Every tick, after the world has had its turn: what is held stays where the strings hold it. */
export function holdTick(state, barred) {
  const living = h => h.kind !== 'foe' || targets(state).some(q => q.key === h.key);
  for (const player of Object.values(state.players)) {
    delete player.legs; // (saved by an older version)
    if (player.arms) {
      if (!canReach(state, player)) { // what is in the air comes down where it was going
        player.arms.forEach(h => { if (h?.go) settle(state, player, h, barred); });
        delete player.arms;
      } else {
        player.arms.forEach((h, i) => { if (h && (!living(h) || !carry(state, player, h, i, barred))) player.arms[i] = null; });
        if (!player.arms.some(Boolean)) delete player.arms;
      }
    }
    if (!player.hold_) continue;
    if (!canReach(state, player)) { delete player.hold_; continue; } // the mask came off, or a fight began: it stays where it is
    if (selfHeld(player)) { // WASD swings you along, fast, over whatever is below
      const { x, y, shift } = player.keys, step = (shift ? FASTER : FAST) * (x && y ? Math.SQRT1_2 : 1);
      if (x || y) swing(state, player.hold_, x * step, y * step);
      if (x) player.face = x < 0 ? 'left' : 'right';
      else if (y) player.face = y < 0 ? 'up' : 'down';
    }
    else if (!living(player.hold_)) { delete player.hold_; continue; }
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
