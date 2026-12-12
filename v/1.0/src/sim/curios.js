// CURIOS (web only): odd things standing about on Mire, Midden, Derma and Lethe that do something when you press E.
// Five sorts, each planet dressing them its own way:
//   launch  flings you far off the way you are facing
//   door    puts you out of another one of them, a long way away
//   gift    gives you something, and again after a while
//   guide   tells you which way the nearest unfinished thing lies
//   show    performs
// Where they stand follows from fixed numbers; ws.curio keeps only when each was last used. No drawing, no input.

import { spot, hash } from './smallplanet.js';
import { inVillage, PLACES } from './villages.js';
import { shipKeep } from './shipzone.js';
import { bearing } from './folk.js';
import { LANTERN, ENGINE } from './mire.js';
import { ODD } from './derma.js';

export const SORTS = ['launch', 'door', 'gift', 'guide', 'show'];
export const CURIOS = {
  Mire: { launch: 'A GAS VENT', door: 'A HOLLOW STUMP', gift: 'A SUNKEN CHEST', guide: 'A WISP POST', show: 'A DROWNED BELL' },
  Midden: { launch: 'A SPRING MATTRESS', door: 'A FRIDGE DOOR', gift: 'A VENDING MACHINE', guide: 'A BENT PERISCOPE', show: 'A JUKEBOX' },
  Derma: { launch: 'A SNEEZING PORE', door: 'A SWALLOWING MOUTH', gift: 'A FAT BLISTER', guide: 'A POINTING FINGER', show: 'A YAWNING LUMP' },
  Lethe: { launch: 'A LONG SWING', door: 'A STANDING DOOR', gift: 'A WISHING WELL', guide: 'A WEATHERVANE', show: 'A MUSIC BOX' },
};
const SEED = { Mire: 8100, Midden: 8200, Derma: 8300, Lethe: 8400 };
const CELL = 2100, MW = 24000, MH = 18000;
export const FLIGHT = 42, REACH = 90, SHOW = 400;
const AGAIN = 50 * 180; // a gift comes back after three minutes

const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const curio = ws => (ws.curio ??= { used: {}, on: {} });

const ring = new Map(); // planet -> the ones near where ships come down
function nearPad(name, pad) {
  let list = ring.get(name);
  if (!list) {
    list = [];
    const places = [[-1300, -700], [-420, -760], [480, -720], [1350, -690], [0, -1500], [-1300, 700], [-420, 760], [480, 720], [1350, 690], [0, 1500]];
    places.forEach(([dx, dy], k) => {
      const y = dy < 0 ? pad.y + dy : (pad.down ?? pad.y) + dy;
      list.push({ key: `near${k}`, sort: SORTS[k % 5], x: pad.x + dx, y });
    });
    ring.set(name, list);
  }
  return list;
}

/** Those standing in a box: [{ key, sort, x, y }]. The caller still has to leave out any with no room to stand. */
export function curiosIn(name, pad, x0, y0, x1, y1) {
  const out = nearPad(name, pad).filter(c => c.x >= x0 && c.x <= x1 && c.y >= y0 && c.y <= y1);
  for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) {
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) {
      const s = spot(CELL, SEED[name], 0.65, i, j);
      if (!s) continue;
      const [x, y] = s;
      if (x < x0 || x > x1 || y < y0 || y > y1 || x < 200 || y < 200 || x > MW - 200 || y > MH - 200) continue;
      if (dist(x, y, pad.x, pad.y) < 2300 || PLACES[name] && inVillage(name, x, y, 120)) continue;
      out.push({ key: `${i},${j}`, sort: SORTS[Math.floor(hash(i, j, SEED[name] + 7) * 5)], x, y });
    }
  }
  return out;
}

const NOBODY = { x: -9999, y: -9999 };
const open = (spec, ws, keep, x, y) => !keep.touches(x, y, 40, 50) && !spec.solid(ws, x, y, NOBODY) && !spec.solid(ws, x, y - 30, NOBODY);

/** Every door of a planet, in a fixed order. */
const allDoors = (name, pad) => curiosIn(name, pad, 0, 0, MW, MH).filter(c => c.sort === 'door');

function reach(name, spec, state, ws, player) {
  if (player.skin?.down || player.fling || state.auto) return null;
  const keep = shipKeep(state);
  let best = null;
  for (const c of curiosIn(name, spec.pad, player.x - 150, player.y - 150, player.x + 150, player.y + 150)) {
    const d = dist(player.x, player.y, c.x, c.y);
    if (d <= REACH && (!best || d < best.d) && open(spec, ws, keep, c.x, c.y)) best = { curio: c.key, sort: c.sort, d, x: c.x, y: c.y };
  }
  return best;
}

/** The unfinished things of this planet, for the guides. */
function wanted(name, ws) {
  if (name === 'Mire') {
    return [...LANTERN.filter((l, i) => !ws.lantern[i]).map(l => [l, 'A SUNKEN LANTERN']),
      ...(ws.stones < 5 && !ws.fed ? ws.shards.map(s => [s, 'A GLOWSTONE']) : []), ...(ws.fed ? [] : [[ENGINE, 'THE LANTERN ENGINE']])];
  }
  if (name === 'Derma' && ws.odd.some(o => !o)) return ODD.filter((o, i) => !ws.odd[i]).map(o => [o, 'AN ODDITY']);
  const sights = PLACES[name].sights.filter((s, i) => !ws.folk?.seen[i]).map(s => [s, 'A WONDER YOU HAVE NOT SEEN']);
  return sights.length ? sights : PLACES[name].villages.map(v => [v, 'A VILLAGE']);
}

const FACING = { up: -Math.PI / 2, down: Math.PI / 2, left: Math.PI, right: 0 };

/** Where a launch would put you down: as far as it can the way you face, or near it. */
function landing(spec, state, ws, player) {
  const keep = shipKeep(state), way = FACING[player.face] ?? 0;
  for (const turn of [0, 0.4, -0.4, 0.9, -0.9, 1.6, -1.6, 3.14]) {
    for (const far of [1200, 900, 650]) {
      const x = player.x + Math.cos(way + turn) * far, y = player.y + Math.sin(way + turn) * far;
      if (x > 100 && y > 100 && x < MW - 100 && y < MH - 100 && open(spec, ws, keep, x, y)) return { x, y };
    }
  }
  return null;
}

function use(name, spec, state, ws, player, hit) {
  const c = curio(ws), title = CURIOS[name][hit.sort];
  if (hit.sort === 'launch') {
    const to = landing(spec, state, ws, player);
    if (!to) return say(player, `${title} ONLY COUGHS`);
    player.fling = { x0: player.x, y0: player.y, x1: Math.round(to.x), y1: Math.round(to.y), t: 0 };
    c.on[hit.curio] = state.tick + FLIGHT;
    return say(player, `${title}: AWAY YOU GO!`);
  }
  if (hit.sort === 'door') {
    const doors = allDoors(name, spec.pad), at = doors.findIndex(d => d.key === hit.curio), keep = shipKeep(state);
    for (let n = 1; n < doors.length; n++) {
      const d = doors[(at + n * 7) % doors.length];
      if (d.key === hit.curio || !open(spec, ws, keep, d.x, d.y) || !open(spec, ws, keep, d.x, d.y + 60)) continue;
      Object.assign(player, { x: d.x, y: d.y + 60, frozen: 15 });
      player.zapped = (player.zapped ?? 0) + 1;
      return say(player, `INTO ${title}, AND OUT OF ANOTHER FAR AWAY`);
    }
    return say(player, `${title} DOES NOT OPEN`);
  }
  if (hit.sort === 'gift') {
    if (c.used[hit.curio] && state.tick - c.used[hit.curio] < AGAIN) return say(player, `${title} IS EMPTY FOR NOW`);
    c.used[hit.curio] = state.tick || 1;
    c.on[hit.curio] = state.tick + 150;
    if (ws.folk) {
      const n = 3 + Math.floor(hash(state.tick, hit.x | 0, SEED[name]) * 10);
      ws.folk.coins += n;
      return say(player, `${title} GIVES YOU ${n} (${ws.folk.coins})`);
    }
    if (ws.stones < 5 && !ws.fed) { ws.stones++; return say(player, `A GLOWSTONE IN ${title}! (${ws.stones} OF 5)`); }
    return say(player, `${title}: A BOOT, FULL OF TINY FROGS. THEY LEAVE.`);
  }
  if (hit.sort === 'guide') {
    let best = null, near = Infinity;
    for (const [thing, what] of wanted(name, ws)) {
      const d = dist(player.x, player.y, thing.x, thing.y);
      if (d < near) { best = { thing, what }; near = d; }
    }
    c.on[hit.curio] = state.tick + 150;
    if (!best) return say(player, `${title} HAS NOTHING LEFT TO SHOW YOU`);
    const way = bearing(player, best.thing) || 'RIGHT HERE';
    return tell(player, `${title} turns, creaking.`, `${best.what}: ${way}, about ${Math.max(1, Math.round(near / 600))} screens' walk.`);
  }
  c.on[hit.curio] = state.tick + SHOW;
  say(player, `${title} PERFORMS`);
}

export function withCurios(name, spec) {
  return {
    ...spec,
    create: state => ({ ...spec.create(state), curio: { used: {}, on: {} } }),
    target(state, ws, player) {
      if (player.fling) return null;
      return spec.target(state, ws, player) ?? reach(name, spec, state, ws, player);
    },
    use(state, ws, player) {
      if (player.fling) return;
      if (spec.target(state, ws, player)) return spec.use(state, ws, player);
      const hit = reach(name, spec, state, ws, player);
      return hit ? use(name, spec, state, ws, player, hit) : spec.use(state, ws, player);
    },
    tick(state, ws, out) {
      spec.tick?.(state, ws, out);
      for (const p of out) {
        const f = p.fling;
        if (!f) continue;
        const u = Math.min(1, ++f.t / FLIGHT);
        Object.assign(p, { x: f.x0 + (f.x1 - f.x0) * u, y: f.y0 + (f.y1 - f.y0) * u, lift: Math.round(Math.sin(u * Math.PI) * 170), frozen: 2 });
        if (u >= 1) { delete p.fling; p.lift = 0; }
      }
    },
  };
}