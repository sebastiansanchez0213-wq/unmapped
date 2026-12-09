// OSSEON 3.0, the planet itself. A player is in one state at a time (player.os.mode):
//   OVERWORLD -> ENCOUNTER -> BATTLE -> OVERWORLD, and OVERWORLD -> BOSS -> OVERWORLD.
// MAP, MENU and SPACE are screens of the client. No drawing, no input here.

import { CITIES, ROUTES, SPECIES, ITEMS, TOOLS, CURRENCY } from './data.js';
import { CHIMES, STARTERS, errands, parkAt } from './town.js';
import { SITE, BUILDERS } from './wildroad.js';
import { STEPS, OVER, GATE, chapter, spotOf, SOUTH_GATE } from './story.js';
import * as M from './map.js';
import * as B from './battle.js';
import * as Boss from './boss.js';
import { nextRandom } from '../rng.js';
import { ask } from '../choice.js';
import { MW, MH, ARENA } from '../osseon.js';

const say = (p, text) => { p.notice = text; p.noticeId++; };
const tell = (p, ...lines) => { p.talk = { n: (p.talk?.n ?? 0) + 1, lines }; };
export const mine = p => (p.os ??= { mode: 'OVERWORLD', b: null, walk: 0, hold: 0 });
const canOpen = (ws, g) => (g.need === 'story' ? ws.story >= GATE : g.need.startsWith('seal:') ? ws.seals.includes(+g.need.slice(5)) : ws.tools.includes(g.need));
const sync = (state, ws) => { const o = B.roster(state); ws.seals = [...o.seals]; ws.tools = [...B.toolsOf(o)]; ws.beaten = { ...o.beaten }; ws.chimes = { ...o.chimes }; ws.team = o.party.map(m => m.sp); ws.story = chapter(o); ws.errands = errands(o).map(([, label, have, need]) => [`ERRAND: ${label} ${Math.min(have, need)}/${need}`, have >= need]); ws.caught = o.party.length + o.box.length > (o.starter ? 1 : 0); };
const gateName = need => (need === 'story' ? 'THE SOUTH GATE IS BARRED. NOBODY LEAVES UNTIL THE TOWN IS SAFE.' : need.startsWith('seal:') ? `SHUT. IT OPENS FOR THE ${CITIES[+need.slice(5)].trial.seal}.` : `YOU NEED ${TOOLS[need].name} HERE: A ${TOOLS[need].from} KNOWS HOW.`);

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

// ---- fights ----
function encounter(p, kind, team, info) {
  Object.assign(mine(p), { mode: 'ENCOUNTER', t: 0, next: { kind, team, info } });
}

function finish(state, ws, p) {
  const os = mine(p), b = os.b, o = B.roster(state);
  os.mode = 'OVERWORLD';
  os.b = null;
  os.hold = 25;
  const said = [];
  const park = b.kind === 'wild' && parkAt(p.x, p.y);
  if (park && (b.over === 'won' || b.over === 'caught')) (o.parks ??= {})[park.n] = 1;
  if (b.over === 'won') {
    const xp = b.foes.reduce((n, f) => n + f.lvl * 7, 0);
    for (const m of o.party) if (m.hp > 0) said.push(...B.grow(m, xp));
    if (b.kind === 'wild') { const n = 2 + Math.floor(b.foes[0].lvl / 2); o.glint += n; said.unshift(`IT SLINKS AWAY. +${n} ${CURRENCY}`); }
    else if (b.kind === 'trainer') {
      const n = b.foes.reduce((s, f) => s + f.lvl * 4, 0);
      o.glint += n; o.beaten[b.id] = 1;
      said.unshift(`${b.name} PAYS UP: +${n} ${CURRENCY}`);
      if (b.id === `story${chapter(o)}`) { said.unshift(...STEPS[chapter(o)].after); o.story = chapter(o) + 1; B.healAll(o); }
    } else {
      const c = CITIES[b.city], first = !o.seals.includes(b.city), n = first ? c.trial.pay : Math.round(c.trial.pay / 4);
      o.glint += n;
      if (first) {
        if (b.city === 0) o.story = Math.max(o.story ?? 0, GATE);
        o.seals.push(b.city); o.orb += 3; B.healAll(o);
        said.unshift(`${c.trial.keeper}: Well fought. Take the ${c.trial.seal}. The road onward is open to you.`, `+${n} ${CURRENCY}, +3 JELLY ORBS. YOUR TEAM IS HEALED.`);
      } else said.unshift(`${c.trial.keeper}: Again, and still standing. +${n} ${CURRENCY}`);
    }
  } else if (b.over === 'caught') {
    const f = b.foes[b.f], m = B.make(f.sp, f.lvl), s = SPECIES[f.sp], had = B.toolsOf(o);
    m.hp = Math.min(B.maxHp(m), Math.max(Math.round(B.maxHp(m) * 0.5), f.hp));
    (o.party.length < 3 ? o.party : o.box).push(m);
    said.push(`${s.name} WENT INTO THE JELLY ORB, AND IT LIKES YOU.${o.party.includes(m) ? '' : ' IT WAITS IN YOUR BAG (PRESS C).'}`);
    if (s.tool && !had.has(s.tool)) said.push(`NEW TOOL, ${TOOLS[s.tool].name}: IT ${TOOLS[s.tool].does}, HERE AND ON EVERY WORLD.`);
    for (const x of o.party) if (x !== m && x.hp > 0) said.push(...B.grow(x, f.lvl * 5));
  } else if (b.over === 'lost') {
    const town = M.TOWNS.find(t => t.id === o.last) ?? M.TOWNS[0];
    B.healAll(o);
    move(p, town.x, town.y + 60);
    said.push(`EVERYTHING GOES DARK. SOMEBODY CARRIES YOU BACK TO ${town.name} AND PATCHES EVERYONE UP.`);
  } else said.push('YOU SLIP AWAY.');
  sync(state, ws);
  if (b.over === 'won' && b.kind === 'trial' && b.city === 0) said.push('WARDEN OHM: The south gate is open. Whatever woke, find it.', 'THE SOUTH GATE SWINGS OPEN. CHAPTER 2: FOLLOW THE SAND TRAIL.');
  if (said.length) tell(p, ...said);
}

// ---- what E does ----
function inReach(ws, p) {
  const near = (x, y, r) => Math.hypot(p.x - x, p.y - y) < r;
  if (ws.fight) return ws.fight.state === 'stuck' && near(ws.fight.sx, ws.fight.sy, 110) ? { what: 'core', x: ws.fight.sx, y: ws.fight.sy } : null;
  const door = doorAt(p);
  if (M.inRooms(p.y)) {
    const r = M.roomOf(p.x, p.y), k = r && keeperOf(r);
    return door ?? (k && near(k.x, k.y + 50, 105) ? { what: 'keeper', room: r.id, x: k.x, y: k.y } : null);
  }
  if (door) return door;
  if (near(M.ARENA_AT[0], M.ARENA_AT[1], 170) && !ws.slain) return { what: 'ring', x: M.ARENA_AT[0], y: M.ARENA_AT[1] };
  const town = M.townAt(p.x, p.y);
  if (town) for (const [i, w] of town.walkers.entries()) { const at = M.walkerAt(w, ws.clock); if (near(at.x, at.y, 60)) return { what: 'walker', town: town.id, i, x: at.x, y: at.y }; }
  const hand = BUILDERS.find(b => near(b.x, b.y, 70));
  if (hand) return { what: 'builder', name: hand.name, say: hand.say, x: hand.x, y: hand.y };
  const g = M.GATES.find(g => !canOpen(ws, g) && near(g.x, g.y, 120));
  if (g) return { what: 'gate', need: g.need, x: g.x, y: g.y };
  const t = M.TRAINERS.find(t => near(t.x, t.y, 70));
  return t ? { what: 'trainer', id: t.id, x: t.x, y: t.y } : null;
}

/** What the admin page asks for. */
function admin(state, ws, p, c) {
  const os = mine(p), o = B.roster(state), seals = () => CITIES.forEach((_, i) => { if (!o.seals.includes(i)) o.seals.push(i); });
  if (c.do === 'rich') { o.glint += 9999; o.orb += 99; o.salve += 99; o.acid += 999; }
  else if (c.do === 'heal') B.healAll(o);
  else if (c.do === 'give' && SPECIES[c.arg]) (o.party.length < 3 ? o.party : o.box).push(B.make(c.arg, 10));
  else if (c.do === 'level') { for (const m of [...o.party, ...o.box]) m.lvl += 5; B.healAll(o); }
  else if (c.do === 'seal') seals();
  else if (c.do === 'story') o.story = Math.min(OVER, chapter(o) < GATE ? GATE : chapter(o) + 1);
  else if (c.do === 'trainers') for (const t of M.TRAINERS) o.beaten[t.id] = true;
  else if (c.do === 'win' && os.mode === 'BATTLE') { for (const f of os.b.foes) f.hp = 0; os.b.over = 'won'; os.b.wait = 1; }
  else if (c.do === 'free') { ws.slain = true; if (!state.progress.done.includes('Osseon')) state.progress.done.push('Osseon'); }
  else if (c.do === 'go' && Number.isFinite(c.x) && Number.isFinite(c.y) && os.mode === 'OVERWORLD') { os.shop = false; move(p, c.x, c.y); }
  else if (c.do === 'maw' && os.mode === 'OVERWORLD' && !ws.fight) { seals(); ws.slain = false; move(p, M.ARENA_AT[0], M.ARENA_AT[1] + 120); Boss.start(state, ws, p); }
  sync(state, ws);
  say(p, 'ADMIN: DONE');
}

export const osseon3 = {
  name: 'Osseon',
  mapW: MW,
  mapH: MH,
  pad: M.PAD,
  create: () => ({ os3: 8, story: 0, seals: [], tools: [], clock: 0, fight: null, maw: null, slain: false, ended: 0 }),

  solid(ws, x, y, p) {
    if (x < 30 || y < 30 || x > MW - 30 || y > MH - 30) return true;
    if (ws.fight && p) { // the wall of bone round the arena
      const was = Math.hypot(p.x - M.ARENA_AT[0], p.y - M.ARENA_AT[1]), will = Math.hypot(x - M.ARENA_AT[0], y - M.ARENA_AT[1]);
      return will > ARENA - 40 && will > was && was <= ARENA;
    }
    const town = p && M.townAt(x, y);
    if (town && town.walkers.some(w => { const at = M.walkerAt(w, ws.clock), will = Math.hypot(x - at.x, y - at.y); return will < 24 && will < Math.hypot(p.x - at.x, p.y - at.y); })) return true;
    return M.blocked(x, y, g => canOpen(ws, g), ws.tools.includes('glide'));
  },

  arrive(state, ws, p) {
    mine(p);
    sync(state, ws);
    tell(p, 'OSSEON: soul sand and the city of GLOAMHOLD. Far down its one road sleeps the Soulmaw, and your rocket will not lift until it is beaten.',
      'You have eight Jelly Orbs and one free friend to choose. Find more in the long grass of the parks: wear one down and throw an orb (Q). The south gate is barred, and something in town is wrong. Then win the seal at the GLOAMHOLD trial hall.');
  },

  free: (ws, p) => !!p, // walk any of eight ways
  speed(ws, p) {
    const os = mine(p);
    if (os.mode === 'ENCOUNTER' || os.mode === 'BATTLE' || os.shop) return 0;
    if (M.inRooms(p.y) || ws.fight) return 1.2;
    return M.terrain(p.x, p.y) === M.ACID ? 2.4 : 1.9;
  },

  walked(state, ws, p) {
    const os = mine(p), o = B.roster(state);
    const was = os.at ?? [p.x, p.y], step = Math.hypot(p.x - was[0], p.y - was[1]);
    os.at = [p.x, p.y];
    if (os.mode !== 'OVERWORLD' || p.hover?.on || ws.fight) return;
    if (M.inRooms(p.y)) return;
    const town = M.townAt(p.x, p.y);
    if (town && o.last !== town.id) o.last = town.id;
    const chime = CHIMES.find(c => !o.chimes?.[c.id] && Math.hypot(p.x - c.x, p.y - c.y) < 44);
    if (chime) {
      (o.chimes ??= {})[chime.id] = 1; o.glint += 5;
      say(p, `A LOST BELL CHIME! ${Object.keys(o.chimes).length} OF ${CHIMES.length}. +5 ${CURRENCY}`);
      sync(state, ws);
    }
    if (state.tick % 25 === 0) for (const m of [...o.party, ...o.box]) (o.kinds ??= {})[m.sp] = 1;
    if (state.tick % 25 === 0) for (const [id, label, have, need, glint, orbs] of errands(o)) {
      if (have < need || o.paid?.[id]) continue;
      (o.paid ??= {})[id] = 1; o.glint += glint; o.orb += orbs;
      tell(p, `ERRAND DONE: ${label}.`, `+${glint} ${CURRENCY}, +${orbs} JELLY ORBS.`);
    }
    if (state.tick % 20 === 0) {
      const on = !town && M.onRoute(p.x, p.y);
      const name = town ? M.hoodAt(p.x, p.y).name : Math.hypot(p.x - SITE.x, p.y - SITE.y) < SITE.r ? 'THE BUILDING SITE' : on && on.d < 160 ? on.r.name : '';
      if (name && name !== os.place) { os.place = name; say(p, name); }
    }
    if (step < 0.5 || step > 60) return;
    const at = chapter(o), now = STEPS[at];
    if (now?.boss && ws.slain) { // it is beaten: the voices come out, and you are carried home
      o.story = at + 1;
      const home = M.TOWNS[0];
      move(p, home.x, home.y + 60);
      sync(state, ws);
      return tell(p, ...now.after);
    }
    if (now?.at && !now.fight && !now.boss && Math.hypot(p.x - now.at[0], p.y - now.at[1]) < 130) { // somebody, or something, to hear out
      o.story = at + 1;
      if (now.heal) B.healAll(o);
      sync(state, ws);
      return tell(p, ...now.lines);
    }
    const foe = now?.fight && spotOf(at);
    if (foe && !p.choice && Math.hypot(p.x - foe.x, p.y - foe.y) < 110) { // they have their say, then it is up to you
      const said = STEPS[at].lines;
      if (said.length > 1) tell(p, ...said.slice(0, -1));
      return ask(p, 'story', said.at(-1), 'FIGHT', 'BACK AWAY');
    }
    if (at < GATE && p.y > SOUTH_GATE.y - 20 && p.y < 57000) move(p, SOUTH_GATE.x, SOUTH_GATE.y - 120); // nobody is out there yet
    const t = M.TRAINERS.find(t => !o.beaten[t.id] && Math.hypot(p.x - t.x, p.y - t.y) < 105);
    if (t) { say(p, `${t.name}: ${t.line.toUpperCase()}`); return encounter(p, 'trainer', t.team, { id: t.id, name: t.name, line: t.line }); }
    const park = M.terrain(p.x, p.y) === M.TUFT && parkAt(p.x, p.y);
    const z = park ? { table: park.wild } : M.ZONES.find(z => Math.hypot(p.x - z.x, p.y - z.y) < z.rad);
    if (!z || M.terrain(p.x, p.y) === M.OUT) return;
    os.walk += step;
    if (os.walk < 110) return;
    os.walk = 0;
    if (nextRandom(state) < 0.28) encounter(p, 'wild', [z.table[Math.floor(nextRandom(state) * z.table.length)]], {});
  },

  tick(state, ws, out) {
    ws.clock++;
    if (state.tick % 25 === 0) sync(state, ws);
    for (const p of out) {
      const os = mine(p), o = B.roster(state);
      os.pick = !STARTERS.includes(o.starter) && os.mode === 'OVERWORLD' && !ws.fight; // you have a first friend still to choose
      if (os.mode === 'ENCOUNTER' && ++os.t >= 55) {
        os.b = B.begin(o, os.next.kind, os.next.team, os.next.info);
        const road = !M.inRooms(p.y) && M.onRoute(p.x, p.y);
        if (os.b.city === 1 || M.townAt(p.x, p.y)?.water || (road && road.r.id === 'r2' && road.d < 500)) os.b.tide = 1; // the sea joins in
        os.mode = 'BATTLE';
        delete os.next;
      } else if (os.mode === 'BATTLE') {
        B.tick(state, o, os.b, p.keys);
        if (p.hover?.on) B.healAll(o); // an admin cannot be hurt
        if (os.b.over && os.b.wait <= 0) finish(state, ws, p);
      }
    }
    Boss.tick(state, ws, out);
  },

  target: (state, ws, p) => (mine(p).mode === 'OVERWORLD' || ws.fight ? inReach(ws, p) : null),

  command(state, ws, p, c) {
    const os = mine(p), o = B.roster(state);
    if (c.act === 'starter') {
      if (STARTERS.includes(o.starter) || !STARTERS.includes(c.sp)) return true;
      o.starter = c.sp;
      os.pick = false;
      const m = B.make(c.sp, 3);
      (o.party.length < 3 ? o.party : o.box).push(m);
      (o.kinds ??= {})[c.sp] = 1;
      sync(state, ws);
      tell(p, `${SPECIES[c.sp].name} IS YOURS. IT SEEMS PLEASED ABOUT IT.`, 'PRESS 2 IN A FIGHT TO SEND IT IN.');
      return true;
    }
    if (c.type === 'choose' && p.choice?.id === 'story') {
      const at = chapter(o), q = spotOf(at);
      p.choice = null;
      if (c.k === 0 && STEPS[at]?.fight) encounter(p, 'trainer', STEPS[at].fight, { id: `story${at}`, name: STEPS[at].who });
      else if (q) move(p, q.x + 160, q.y);
      return true;
    }
    if (c.type === 'choose' && p.choice?.id === 'trial') {
      const city = p.choice.city;
      p.choice = null;
      if (c.k === 0) encounter(p, 'trial', CITIES[city].trial.team, { city, name: CITIES[city].trial.keeper });
      return true;
    }
    if (c.type !== 'os') return false;
    if (c.act === 'admin') {
      if (p.hover?.on) admin(state, ws, p, c);
      return true;
    }
    const b = os.mode === 'BATTLE' ? os.b : null;
    let no = null;
    if (c.act === 'attack') { if (b) no = B.attack(o, b, c.k); else if (ws.fight) no = Boss.strike(state, ws, p, c.k); }
    else if (c.act === 'dodge' && b) B.dodge(b, p.keys?.x ?? 0, p.keys?.y ?? 0);
    else if (c.act === 'orb' && b) no = B.throwOrb(o, b);
    else if (c.act === 'swap' && b) B.swap(o, b, c.n);
    else if (c.act === 'flee' && b && !b.over) { if (b.kind === 'wild') { b.over = 'fled'; b.wait = 1; } else no = 'NO RUNNING FROM A CHALLENGE'; }
    else if (c.act === 'salve') {
      if (o.salve < 1) no = 'NO SOUL SALVE LEFT';
      else { o.salve--; B.healAll(o); say(p, 'SOUL SALVE: EVERYONE IS WHOLE AGAIN'); }
    } else if (c.act === 'buy' && os.shop) {
      const it = ITEMS[c.item];
      if (!it) return true;
      if (o.glint < it.cost) no = `NOT ENOUGH ${CURRENCY}`;
      else { o.glint -= it.cost; o[c.item] += it.gives; say(p, `+${it.gives} ${it.name}`); }
    } else if (c.act === 'close') os.shop = false;
    else if (c.act === 'regrow' && ws.fight) no = Boss.regrow(ws, p);
    else if (c.act === 'field' && os.mode === 'OVERWORLD') { // a creature in the bag comes into the team, or one in the team goes first
      if (c.box != null && o.box[c.box]) {
        const m = o.box.splice(c.box, 1)[0];
        if (o.party.length >= 3) o.box.push(o.party.pop());
        o.party.unshift(m);
      } else if (c.i > 0 && o.party[c.i]) o.party.unshift(o.party.splice(c.i, 1)[0]);
    }
    if (no) say(p, no);
    return true;
  },

  use(state, ws, p) {
    const os = mine(p), o = B.roster(state);
    if (os.mode !== 'OVERWORLD' && !ws.fight) return;
    const t = inReach(ws, p);
    if (!t) return;
    if (t.what === 'core') return Boss.takeCore(ws, p);
    if (t.what === 'door') {
      if (t.from) os.from = t.from;
      move(p, ...t.to);
      const into = M.inRooms(t.to[1]) && M.roomOf(...t.to)?.at.look;
      if (into) (o.visited ??= {})[into] = 1;
      os.shop = false;
      if (t.name) say(p, t.name);
      return;
    }
    if (t.what === 'ring') {
      if (!o.seals.includes(0)) return tell(p, 'A ring of old bones, half sunk in the sand. Something huge sleeps under it, and it will not wake for you yet.');
      if (chapter(o) < STEPS.findIndex(s => s.boss)) return tell(p, 'The bones are still. Whatever sleeps here, you do not yet know how to reach it.', 'FOLLOW THE GOLD MARK.');
      return Boss.start(state, ws, p);
    }
    if (t.what === 'walker') return tell(p, `LACUNARI: ${M.TOWNS.find(x => x.id === t.town).walkers[t.i].say}`);
    if (t.what === 'builder') return tell(p, `${t.name}: ${t.say}`);
    if (t.what === 'gate') return say(p, gateName(t.need));
    if (t.what === 'trainer') {
      const tr = M.TRAINERS.find(x => x.id === t.id);
      return o.beaten[tr.id] ? say(p, `${tr.name}: GO ON. YOU EARNED THE ROAD.`) : encounter(p, 'trainer', tr.team, { id: tr.id, name: tr.name });
    }
    const r = M.ROOMS[t.room];
    const at = chapter(o), step = STEPS[at];
    if (step?.door && !step.trial && r.at?.name === step.door) {
      o.story = at + 1;
      if (step.heal) B.healAll(o);
      if (r.kind === 'outpost' && r.shop) os.shop = false;
      sync(state, ws);
      return tell(p, ...step.lines);
    }
    if (r.kind === 'trial' && at < GATE && !step.trial) return tell(p, 'WARDEN OHM: No bouts while the town is in trouble. Go and help.');
    if (r.kind === 'outpost') {
      if (r.heals) B.healAll(o);
      if (r.shop) os.shop = true;
      return tell(p, `${r.keeper}: ${r.line}`, 'YOUR TEAM IS HEALED.');
    }
    const c = CITIES[r.at.city];
    if (r.kind === 'trial') {
      ask(p, 'trial', `${c.greet}${o.seals.includes(r.at.city) ? ' (You hold the seal. A rematch pays a little.)' : ''}`, 'CHALLENGE', 'NOT YET');
      p.choice.city = r.at.city;
    } else if (r.kind === 'shop') os.shop = true;
    else if (r.kind === 'rest') { B.healAll(o); tell(p, 'MENDER: Lie in the warm sand a moment... there. Every one of you is whole.'); }
    else tell(p, `LACUNARI: ${c.folk[(r.id + os.walk | 0) % c.folk.length]}`);
  },

  objectives(ws) {
    const rows = CITIES.map((c, i) => [`${c.name}: WIN THE ${c.trial.seal}`, ws.seals.includes(i)]);
    const next = rows.findIndex(r => !r[1]);
    const story = ws.story >= OVER ? [['OSSEON: EVERY STORY TOLD', true]] : [[STEPS[ws.story ?? 0].goal, false]];
    return [...story, ['CATCH A WILD ALIEN IN THE LONG GRASS', !!ws.caught], ...rows.slice(0, next < 0 ? rows.length : next + 1), ['BEAT THE SOULMAW AT THE RING OF BONES', ws.slain], ...(ws.errands ?? [])];
  },

  music(ws, p) {
    if (ws.fight || (p && (p.os?.mode === 'BATTLE' || p.os?.mode === 'ENCOUNTER'))) return 'osseon_boss';
    if (!p || M.inRooms(p.y)) return 'osseon_gloamhold';
    const town = M.townAt(p.x, p.y);
    return town ? town.music : M.onRoute(p.x, p.y)?.r.music ?? 'osseon_soulsand';
  },
};
