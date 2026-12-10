// OSSEON, the planet itself. The whole map is open: you walk, aliens come up out of the sand and go for you
// (roam.js), and the old hunt for the Tide Orb and the Soul Crescent runs through the new cities (quest.js).
// A player is walking (player.os.mode OVERWORLD) or fighting the Soulmaw (BOSS). No drawing, no input here.

import { CITIES, ITEMS, CURRENCY } from './data.js';
import { BUILDERS, SITE } from './wildroad.js';
import * as M from './map.js';
import * as B from './battle.js';
import * as Boss from './boss.js';
import * as Rays from './rays.js';
import * as R from './roam.js';
import * as Q from './quest.js';
import * as Watch from './watch.js';
import { MW, MH, ARENA } from '../osseon.js';

const say = (p, text) => { p.notice = text; p.noticeId++; };
const tell = (p, ...lines) => { p.talk = { n: (p.talk?.n ?? 0) + 1, lines }; };
export const mine = p => {
  const os = (p.os ??= { mode: 'OVERWORLD', walk: 0, hold: 0 });
  if (os.mode === 'BATTLE' || os.mode === 'ENCOUNTER') { os.mode = 'OVERWORLD'; os.b = null; delete os.next; } // an old save, mid fight
  return os;
};
function ensure(ws) { R.ensure(ws); Q.ensure(ws); }
function move(p, x, y) {
  Object.assign(p, { x, y });
  delete p.drift;
  mine(p).hold = 25; // so a door just come out of is not walked straight back into
}

// ---- going in and coming out: always by pressing E at a door ----
function doorAt(p) {
  if (M.inRooms(p.y)) {
    const r = M.roomOf(p.x, p.y);
    if (!r) return null;
    const lx = p.x - r.rx, ly = p.y - r.ry;
    if (r.kind === 'outpost') {
      if (ly < 180 || ly > 345 || (lx > 90 && lx < M.ROOM_W - 90)) return null;
      const s = lx < 90 ? -125 : 125; // the left door goes back the way the road came, the right one goes on
      return { what: 'door', x: r.rx + (lx < 90 ? 20 : M.ROOM_W - 20), y: r.ry + 260, to: [r.at.x + r.at.ux * s, r.at.y + r.at.uy * s] };
    }
    const out = r.at.shared ? p.os?.from ?? [M.PAD.x, M.PAD.y + 40] : [r.at.x, r.at.y + r.at.h / 2 + 34]; // back out of whichever door you used
    return ly > M.ROOM_H - 75 && Math.abs(lx - M.ROOM_W / 2) < 70 ? { what: 'door', x: r.rx + M.ROOM_W / 2, y: r.ry + M.ROOM_H, to: out } : null;
  }
  for (const r of M.ROOMS) {
    const b = r.at;
    if (r.kind === 'outpost') {
      if (Math.hypot(p.x - b.x, p.y - b.y) > 135) continue;
      const s = (p.x - b.x) * b.ux + (p.y - b.y) * b.uy;
      return { what: 'door', x: b.x, y: b.y, to: [r.rx + (s < 0 ? 70 : M.ROOM_W - 70), r.ry + 262], name: r.name };
    }
    if (Math.abs(p.x - b.x) > 46 || p.y < b.y + b.h / 2 || p.y > b.y + b.h / 2 + 52) continue;
    const c = CITIES[b.city];
    return { what: 'door', x: b.x, y: b.y + b.h / 2 - 20, to: [r.rx + M.ROOM_W / 2, r.ry + M.ROOM_H - 45], name: b.name ?? (b.kind === 'trial' ? c.trial.name : `${c.name} ${b.kind === 'rest' ? 'REST HOUSE' : b.kind === 'shop' ? 'TRADER' : 'HOME'}`) };
  }
  const town = M.townAt(p.x, p.y);
  if (town) for (const h of M.housesIn(town, p.x - 220, p.y - 200, p.x + 220, p.y + 200)) {
    if (h.kind !== 'deco') continue;
    const [sx, sy] = M.doorstep(h);
    if (Math.abs(p.x - sx) > 42 || Math.abs(p.y - sy) > 34) continue;
    const homes = M.ROOMS.filter(r => r.kind === 'home'), r = homes[Math.abs(Math.round(h.x * 7 + h.y * 3)) % homes.length]; // the same house, the same room
    return { what: 'door', x: sx, y: sy - 14, to: [r.rx + M.ROOM_W / 2, r.ry + M.ROOM_H - 45], name: 'A HOUSE', from: [p.x, p.y] };
  }
  return null;
}
/** Who stands in a room, and what they are called. */
/** Picked a city off the map: you are set down on the first open spot by its bell. */
function warp(ws, p, id) {
  const town = M.TOWNS.find(t => t.id === id), bell = town && Q.places().bells[town.id];
  if (!bell) return;
  let x = bell.x, y = bell.y + 110;
  for (let k = 0; (M.blocked(x, y, () => true, true) || (town.water && M.terrain(x, y) !== M.ACID)) && k < 160; k++) /* in a water town you arrive on the water */ { x = bell.x + Math.cos(k * 2.4) * (90 + k * 6); y = bell.y + Math.sin(k * 2.4) * (90 + k * 6); }
  move(p, x, y);
  if (ws.riding === p.id) ws.ray = { x, y, k: 6 };
  ws.mobs = [];
  ws.shots = [];
  delete p.moored;
  say(p, town.water ? `YOU ARRIVE IN ${town.name}. TIE UP AT A POST TO GO ASHORE` : `YOU ARRIVE IN ${town.name}`);
}
export function keeperOf(r) {
  if (r.kind === 'outpost') return { name: r.keeper, x: r.rx + M.ROOM_W / 2, y: r.ry + 170 };
  const c = CITIES[r.at.city];
  const name = r.kind === 'trial' ? c.trial.keeper : r.kind === 'shop' ? 'TRADER' : r.kind === 'rest' ? 'MENDER' : 'LACUNARI';
  return { name, x: r.rx + M.ROOM_W / 2, y: r.ry + 165 };
}

// ---- what E does ----
function inReach(ws, p) {
  const near = (x, y, r) => Math.hypot(p.x - x, p.y - y) < r;
  if (ws.fight) return null;
  const door = doorAt(p);
  if (M.inRooms(p.y)) {
    const r = M.roomOf(p.x, p.y), k = r && keeperOf(r);
    return door ?? (k && near(k.x, k.y + 50, 105) ? { what: 'keeper', room: r.id, x: k.x, y: k.y } : null);
  }
  const q = Q.reach(ws, p);
  if (q) return q;
  const post = postAt(p);
  if (post) return post;
  if (near(M.ARENA_AT[0], M.ARENA_AT[1], 170) && !Q.exploring(ws) && (!Q.seaOpen(ws) || Q.finalReady(ws))) return { what: 'ring', x: M.ARENA_AT[0], y: M.ARENA_AT[1] };
  const beast = Rays.reach(ws, p);
  if (beast?.what === 'tame' || (beast?.what === 'ride' && !ws.rode)) return beast; // a new ray at your feet comes before any door
  if (door) return door;
  const town = M.townAt(p.x, p.y);
  if (town) for (const [i, w] of town.walkers.entries()) { const at = M.walkerAt(w, ws.clock); if (near(at.x, at.y, 60)) return { what: 'walker', town: town.id, i, x: at.x, y: at.y }; }
  const hand = BUILDERS.find(b => near(b.x, b.y, 70));
  return hand ? { what: 'builder', name: hand.name, say: hand.say, x: hand.x, y: hand.y } : Rays.reach(ws, p);
}

/** A mooring post in arm's reach: tie your ray to it and step ashore, or untie and get back on. */
function postAt(p) {
  const t = M.townAt(p.x, p.y), post = t?.water && M.postsOf(t).find(q => Math.hypot(p.x - q.x, p.y - q.y) < 145);
  return post ? { what: M.terrain(p.x, p.y) === M.ACID ? 'moor' : 'cast', x: post.x, y: post.y - 30, post } : null;
}
function moor(ws, p, { what, post }) {
  delete p.swim; delete p.aim; delete p.drift;
  if (what === 'moor') {
    if (ws.riding === p.id) { ws.riding = null; ws.ray = { x: post.x, y: post.y + 60, k: 18 }; }
    move(p, post.x - 56, post.y - 50);
    p.moored = { x: post.x, y: post.y };
    return say(p, 'YOU TIE YOUR RAY TO THE POST AND STEP ASHORE');
  }
  for (let d = 40; d <= 150; d += 12) for (const turn of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) {
    const x = Math.round(post.x + Math.sin(turn) * d), y = Math.round(post.y + Math.cos(turn) * d);
    if (M.terrain(x, y) !== M.ACID || M.blocked(x, y, () => true, true)) continue;
    move(p, x, y);
    delete p.moored;
    return say(p, 'YOU UNTIE YOUR RAY AND CLIMB ON');
  }
}

/** What the admin page asks for. */
function admin(state, ws, p, c) {
  const o = B.roster(state), h = R.hero(o);
  if (c.do === 'rich') { o.glint += 9999; o.salve += 99; o.acid += 999; }
  else if (c.do === 'heal') R.healFull(o, p);
  else if (c.do === 'level') { h.lvl++; R.healFull(o, p); }
  else if (c.do === 'forget') { o.hero = null; R.healFull(o, p); }
  else if (c.do === 'step') { // the next thing in the story
    Q.skip(ws, o);
  } else if (c.do === 'swarm') R.body(o, p).wait = 1;
  else if (c.do === 'max') { h.lvl = 15; R.healFull(o, p); }
  else if (c.do === 'god') ws.god = !ws.god;
  else if (c.do === 'ray') Rays.give(ws, p);
  else if (c.do === 'wildray') Rays.spawn(ws, p);
  else if (c.do === 'noray') Rays.lose(ws);
  else if (c.do === 'spawn') R.add(ws, c.what, p.x + 220, p.y);
  else if (c.do === 'clear') { ws.mobs = (ws.mobs ?? []).filter(m => m.boss); ws.shots = []; }
  else if (c.do === 'killmaw') { const boss = ws.mobs?.find(m => m.boss); if (boss) boss.hp = 0; }
  else if (c.do === 'finds') { ws.bag ??= {}; for (const k of Object.keys(Q.GOODS)) ws.bag[k] = 9; }
  else if (c.do === 'finish') {
    for (let i = 0; i < Q.STORY.length; i++) Q.skip(ws, o);
    if (!state.progress.done.includes('Osseon')) state.progress.done.push('Osseon');
  } else if (c.do === 'reset') {
    for (const k of ['horn', 'slain', 'crescent', 'reached', 'checkedIn', 'rode', 'sea', 'final']) ws[k] = false;
    Object.assign(ws, { flags: {}, finale: null, sifted: 0, bag: {}, picked: {}, tamedRays: [], extraRays: [] });
    Rays.lose(ws);
  }
  else if (c.do === 'go' && Number.isFinite(c.x) && Number.isFinite(c.y)) { mine(p).shop = false; move(p, c.x, c.y); }
  else if (c.do === 'maw' && !ws.fight) { ws.slain = false; ws.crescent = false; ws.horn = true; ws.final = false; move(p, M.ARENA_AT[0], M.ARENA_AT[1] + 120); Boss.start(state, ws, p); }
  say(p, 'ADMIN: DONE');
}

export const osseon3 = {
  name: 'Osseon',
  mapW: MW,
  mapH: MH,
  pad: M.PAD,
  create: () => ({ os3: 9, clock: 0, fight: null, maw: null, slain: false, ended: 0 }),

  solid(ws, x, y, p) {
    if (x < 30 || y < 30 || x > MW - 30 || y > MH - 30) return true;
    if (ws.fight && p) { // the wall of bone round the arena
      const was = Math.hypot(p.x - M.ARENA_AT[0], p.y - M.ARENA_AT[1]), will = Math.hypot(x - M.ARENA_AT[0], y - M.ARENA_AT[1]);
      return will > ARENA - 40 && will > was && was <= ARENA;
    }
    const town = p && M.townAt(x, y);
    if (town && town.walkers.some(w => { const at = M.walkerAt(w, ws.clock), will = Math.hypot(x - at.x, y - at.y); return will < 24 && will < Math.hypot(p.x - at.x, p.y - at.y); })) return true;
    if (p && !p.hover?.on && !M.lagoon(x, y) && M.coast(x, y) < -20 && (!Q.seaOpen(ws) || (ws.riding !== p.id && M.terrain(x, y) === M.ACID))) return true; // shut till the Soulmaw dies, and then only by ray
    if (p && !p.hover?.on && !ws.bot && M.crosses(p, x, y)) return true;
    return M.blocked(x, y, () => true, true);
  },

  arrive(state, ws, p) {
    mine(p);
    ensure(ws);
    tell(p, 'OSSEON is the body of a sleeping giant, and five cities are built on it.',
      'Walk wherever you like. PRESS M AND CLICK A CITY TO TELEPORT THERE. SHIFT to sprint.');
  },

  free: (ws, p) => !!p, // walk any of eight ways
  drive: (ws, p, kx, ky) => Rays.drive(ws, p, kx, ky, (x, y) => osseon3.solid(ws, x, y, p)),
  speed(ws, p) {
    if (mine(p).shop) return 0;
    if (ws.riding === p.id) return M.terrain(p.x, p.y) === M.ACID ? 2.8 : 0.6; // quick in the water, a turtle on land
    if (M.inRooms(p.y)) return 1.2;
    if (ws.fight) return 1.7; // quick enough to get out of the way
    return M.terrain(p.x, p.y) === M.ACID ? 2.4 : 1.9;
  },

  walked(state, ws, p) {
    const os = mine(p), o = B.roster(state);
    if (os.mode !== 'OVERWORLD' || p.hover?.on || ws.fight || M.inRooms(p.y)) return;
    const town = M.townAt(p.x, p.y);
    if (town && o.last !== town.id) o.last = town.id;
    if (state.tick % 20 === 0) {
      const on = !town && M.onRoute(p.x, p.y);
      const name = town ? M.hoodAt(p.x, p.y).name : Math.hypot(p.x - SITE.x, p.y - SITE.y) < SITE.r ? 'THE BUILDING SITE' : on && on.d < 160 ? on.r.name : '';
      if (name && name !== os.place) { os.place = name; say(p, name); }
    }
  },

  tick(state, ws, out) {
    ensure(ws);
    ws.clock++;
    const o = B.roster(state);
    ws.glint = o.glint;
    for (const p of out) {
      const os = mine(p);
      if (p.hover?.on || M.inRooms(p.y) || M.lagoon(p.x, p.y)) continue;
      const d = M.coast(p.x, p.y), open = Q.seaOpen(ws), warn = text => { if (!(ws.clock - (os.warned ?? -400) < 400)) { os.warned = ws.clock; say(p, text); } };
      if (open && ws.riding === p.id) continue;
      if (d < -60 && (!open || M.terrain(p.x, p.y) === M.ACID)) { // out where you cannot be
        if (open && ws.mount) { ws.riding = p.id; ws.ray = { x: p.x, y: p.y, k: 6 }; }
        else { ws.riding = null; const oda = Q.places().people.find(x => x.id === 'ferry'); move(p, oda.x, oda.y + 50); say(p, 'THE SEA SPITS YOU BACK OUT'); }
      } else if (d < 30 && d > -60) {
        if (!open) warn('THE SEA IS BOILING. IT WILL CALM WHEN THE SOULMAW IS DEAD');
        else if (!ws.mount) warn('ONLY A RAY CAN CARRY YOU OVER THE SEA');
      }
    }
    if (state.botWatch && !ws.bot) ws.bot = { wait: 150, lines: ['OSSEON IS THE BODY OF A SLEEPING GIANT.', 'Five cities keep five bells that sing it to sleep. The bells have stopped. It is waking.'] };
    if (ws.bot) for (const p of out) Watch.tick(state, ws, p, osseon3);
    for (const p of out) if (p.area === 'planet') Q.tick(ws, p, o);
    Rays.tick(ws, out);
    for (const p of R.tick(state, ws, o, out) ?? []) { // knocked flat: somebody finds you and carries you in
      const town = M.TOWNS.find(t => t.id === o.last) ?? M.TOWNS[0];
      R.healFull(o, p);
      move(p, town.x, town.y + 60);
      ws.mobs = [];
      ws.shots = [];
      R.body(o, p).wait = 500;
      tell(p, `EVERYTHING GOES DARK. SOMEBODY CARRIES YOU BACK TO ${town.name} AND PATCHES YOU UP.`);
    }
    if (Q.exploring(ws) && !ws.fight) { ws.mobs = []; ws.shots = []; } // nothing out to get you
    Boss.tick(state, ws, out);
    Q.finale(state, ws, out);
  },

  target: (state, ws, p) => { mine(p); return inReach(ws, p); },

  command(state, ws, p, c) {
    if (c.type !== 'os') return false;
    const os = mine(p), o = B.roster(state);
    ensure(ws);
    let no = null;
    if (c.act === 'admin') { if (p.hover?.on) admin(state, ws, p, c); }
    else if (c.act === 'steer') { if (Number.isFinite(c.a)) p.aim = c.a; else delete p.aim; }
    else if (c.act === 'warp') { if (os.mode === 'OVERWORLD' && !ws.fight) warp(ws, p, c.town); }
    else if (c.act === 'attack') { if (os.mode !== 'SPACE' && !M.inRooms(p.y) && !os.shop) R.attack(state, ws, o, p, c.k); }
    else if (c.act === 'dash') { if (!M.inRooms(p.y)) R.dash(o, p); }
    else if (c.act === 'pick') {
      const h = R.hero(o), pair = R.offer(h);
      if (pair && [0, 1, 2].includes(c.n)) {
        h.picks.push(c.n);
        R.healFull(o, p);
        say(p, c.n === 2 ? 'YOU KEEP YOUR MOVES' : `YOU LEARNED ${R.MOVES[pair[1 + c.n]].name}`);
      }
    } else if (c.act === 'swap') { // changed your mind: any move you have been offered can be put back on
      const h = R.hero(o);
      const same = x => (x === 0 || x === 1 ? x : 2);
      if (!h.swapped && h.picks[c.i] !== undefined && R.PICKS[c.i] && [0, 1, 2].includes(c.n) && same(h.picks[c.i]) !== c.n) {
        h.picks[c.i] = c.n;
        h.swapped = true;
        const f = R.body(o, p);
        f.hp = Math.min(f.hp, R.maxHp(h));
      }
    } else if (c.act === 'salve') {
      if (o.salve < 1) no = 'NO SOUL SALVE LEFT';
      else { o.salve--; R.healFull(o, p); say(p, 'SOUL SALVE: YOU ARE WHOLE AGAIN'); }
    } else if (c.act === 'buy' && os.shop) {
      const it = ITEMS[c.item];
      if (!it || c.item === 'orb') return true;
      if (o.glint < it.cost) no = `NOT ENOUGH ${CURRENCY}`;
      else { o.glint -= it.cost; o[c.item] += it.gives; say(p, `+${it.gives} ${it.name}`); }
    } else if (c.act === 'close') os.shop = false;
    if (no) say(p, no);
    return true;
  },

  use(state, ws, p) {
    const os = mine(p), o = B.roster(state);
    ensure(ws);
    const t = inReach(ws, p);
    if (!t) return;
    if (t.what === 'door') {
      if (t.from) os.from = t.from;
      move(p, ...t.to);
      os.shop = false;
      if (t.name) say(p, t.name);
      return;
    }
    if (t.what === 'moor' || t.what === 'cast') return moor(ws, p, t);
    if (['tame', 'ride', 'dismount'].includes(t.what)) return Rays.use(ws, p, t);
    if (['person', 'node', 'bell', 'part'].includes(t.what)) return Q.use(state, ws, o, p, t);
    if (t.what === 'ring') return Q.ring(state, ws, p);
    if (t.what === 'walker') return tell(p, `LACUNARI: ${M.TOWNS.find(x => x.id === t.town).walkers[t.i].say}`);
    if (t.what === 'builder') return tell(p, `${t.name}: ${t.say}`);
    const r = M.ROOMS[t.room];
    if (r.kind === 'outpost') {
      R.healFull(o, p);
      if (r.shop) os.shop = true;
      return tell(p, `${r.keeper}: Sit. Drink. There. You look less chewed.`, 'YOU ARE HEALED.');
    }
    const c = CITIES[r.at.city];
    if (r.kind === 'shop') os.shop = true;
    else if (r.kind === 'rest') { R.healFull(o, p); tell(p, 'MENDER: Lie in the warm sand a moment... there. Whole again.'); }
    else if (r.kind === 'trial') tell(p, `${c.trial.keeper}: The hall is quiet these days. The things outside give all the practice anyone needs.`);
    else tell(p, `LACUNARI: ${c.folk[(r.id + os.walk | 0) % c.folk.length]}`);
  },

  objectives(ws) {
    return Q.steps(ws).map(([text, done]) => [text, done]);
  },

  music(ws, p) {
    if (ws.fight) return 'osseon_boss';
    if (!p || M.inRooms(p.y)) return 'osseon_gloamhold';
    const town = M.townAt(p.x, p.y);
    return town ? town.music : M.onRoute(p.x, p.y)?.r.music ?? 'osseon_soulsand';
  },
};