// OSSEON, the planet itself. The whole map is open: you walk, aliens come up out of the sand and go for you
// (roam.js), and the old hunt for the Tide Orb and the Soul Crescent runs through the new cities (quest.js).
// A player is walking (player.os.mode OVERWORLD) or fighting the Soulmaw (BOSS). No drawing, no input here.

import { CITIES, ITEMS, CURRENCY } from './data.js';
import { BUILDERS, SITE } from './wildroad.js';
import * as M from './map.js';
import * as B from './battle.js';
import * as Boss from './boss.js';
import * as R from './roam.js';
import * as Q from './quest.js';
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
  if (door) return door;
  if (near(M.ARENA_AT[0], M.ARENA_AT[1], 170) && !ws.slain) return { what: 'ring', x: M.ARENA_AT[0], y: M.ARENA_AT[1] };
  const town = M.townAt(p.x, p.y);
  if (town) for (const [i, w] of town.walkers.entries()) { const at = M.walkerAt(w, ws.clock); if (near(at.x, at.y, 60)) return { what: 'walker', town: town.id, i, x: at.x, y: at.y }; }
  const hand = BUILDERS.find(b => near(b.x, b.y, 70));
  return hand ? { what: 'builder', name: hand.name, say: hand.say, x: hand.x, y: hand.y } : null;
}

/** What the admin page asks for. */
function admin(state, ws, p, c) {
  const o = B.roster(state), h = R.hero(o);
  if (c.do === 'rich') { o.glint += 9999; o.salve += 99; o.acid += 999; }
  else if (c.do === 'heal') R.healFull(o, p);
  else if (c.do === 'level') { h.lvl++; R.healFull(o, p); }
  else if (c.do === 'forget') { o.hero = null; R.healFull(o, p); }
  else if (c.do === 'step') { // the next thing on the tide half, then the soul half
    const tide = ['pass', 'checkedIn', 'rod', 'conch', 'orb'].find(k => !ws[k]);
    if (tide) ws[tide] = true;
    else if (!ws.sieve) ws.sieve = true;
    else if (!ws.horn) { ws.dug = [0, 1, 2]; ws.horn = true; }
    else { ws.slain = true; ws.crescent = true; }
  } else if (c.do === 'swarm') R.body(o, p).wait = 1;
  else if (c.do === 'go' && Number.isFinite(c.x) && Number.isFinite(c.y)) { mine(p).shop = false; move(p, c.x, c.y); }
  else if (c.do === 'maw' && !ws.fight) { ws.slain = false; ws.crescent = false; ws.horn = true; move(p, M.ARENA_AT[0], M.ARENA_AT[1] + 120); Boss.start(state, ws, p); }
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
    if (!ws.mount && !p?.hover?.on && M.coast(x, y) < -20) return true; // only the ray can take you out there
    return M.blocked(x, y, () => true, true);
  },

  arrive(state, ws, p) {
    mine(p);
    ensure(ws);
    tell(p, 'OSSEON. The whole planet is open to you, from the city of GLOAMHOLD to the boardwalks of SALTMERE. Two things are lost here: the TIDE ORB and the SOUL CRESCENT. Your rocket wants both.',
      'Things live under the sand, and they will come for you. CLICK to cut, SPACE to dash. Each level you get stronger, you choose a new move.',
      'FOLLOW THE GOLD ARROW. M IS YOUR MAP.');
  },

  free: (ws, p) => !!p, // walk any of eight ways
  speed(ws, p) {
    if (mine(p).shop || ws.buck?.who === p.id) return 0;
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
    if (ws.slain) ws.crescent = true;
    for (const p of out) {
      const os = mine(p);
      if (ws.mount || p.hover?.on || M.inRooms(p.y)) continue;
      const d = M.coast(p.x, p.y);
      if (d < -60) { const oda = Q.places().people.find(x => x.id === 'ferry'); move(p, oda.x, oda.y + 50); say(p, 'THE SEA SPITS YOU BACK OUT. YOU NEED THE RAY'); }
      else if (d < 20 && !(ws.clock - (os.warned ?? -400) < 400)) { os.warned = ws.clock; say(p, 'THE SEA HISSES AT YOUR FEET. FERRY KEEPER ODA KNOWS ABOUT THE RAY'); }
    }
    Q.buck(ws, out);
    for (const p of R.tick(state, ws, o, out) ?? []) { // knocked flat: somebody finds you and carries you in
      const town = M.TOWNS.find(t => t.id === o.last) ?? M.TOWNS[0];
      R.healFull(o, p);
      move(p, town.x, town.y + 60);
      ws.mobs = [];
      ws.shots = [];
      R.body(o, p).wait = 500;
      tell(p, `EVERYTHING GOES DARK. SOMEBODY CARRIES YOU BACK TO ${town.name} AND PATCHES YOU UP.`);
    }
    Boss.tick(state, ws, out);
  },

  target: (state, ws, p) => { mine(p); return inReach(ws, p); },

  command(state, ws, p, c) {
    if (c.type !== 'os') return false;
    const os = mine(p), o = B.roster(state);
    ensure(ws);
    let no = null;
    if (c.act === 'admin') { if (p.hover?.on) admin(state, ws, p, c); }
    else if (c.act === 'attack') { if (os.mode !== 'SPACE' && !M.inRooms(p.y) && !os.shop) R.attack(state, ws, o, p, c.k); }
    else if (c.act === 'dash') { if (!M.inRooms(p.y)) R.dash(o, p); }
    else if (c.act === 'pick') {
      const h = R.hero(o), pair = R.offer(h);
      if (pair && (c.n === 0 || c.n === 1)) {
        h.picks.push(c.n);
        R.healFull(o, p);
        say(p, `YOU LEARNED ${R.MOVES[pair[1 + c.n]].name}`);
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
    if (['wildray', 'person', 'node', 'fish', 'cave', 'grave', 'forge'].includes(t.what)) return Q.use(state, ws, o, p, t);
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