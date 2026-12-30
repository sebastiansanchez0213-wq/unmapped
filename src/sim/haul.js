// THE LONG HAUL (web only). Every planet is mapped, rank by rank. A rank is NEED survey stations scattered across the
// whole planet (a few spare ones too): stand near a station and its instruments charge; when they are full it is
// surveyed. Rank by rank the stations stand farther apart in new places and take longer to read. The ranks never
// block the ship (the rows are marked 'haul'), but the ENDING that finishes the whole game needs every planet fully
// mapped (see story.js), so the game is as long as you care to make it.
// Plain data: ws.haul = { rank, done: {station: true}, prog: {station: ticks}, total }. No drawing, no input.

import { hash } from './smallplanet.js';

export const RANKS = 40; // ranks on every planet
export const NEED = 6; // stations read for a rank to be done
export const SPARE = 3; // stations standing beyond that, so a bad spot never blocks a rank
export const REACH = 200;
/** Ticks (50 a second) a station needs to charge while you stand near it: it grows with the rank. */
export const holdTicks = rank => 2400 + rank * 1200;
export const TITLES = ['WALKER', 'PACER', 'SURVEYOR', 'MAPPER', 'CARTOGRAPHER', 'PATHFINDER', 'TRAILBLAZER', 'EXPLORER', 'WARDEN OF THE WORLD', 'LORD OF THE MAP'];
export const title = rank => TITLES[Math.min(TITLES.length - 1, Math.floor(rank / 4))];

const NOBODY = { x: -9999, y: -9999 };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const say = (player, text) => { player.notice = text; player.noticeId++; };
const seedOf = name => [...name].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 90001, 7);

/** A planet's haul record (made when first wanted, so older saves load). */
export const record = ws => (ws.haul ??= { rank: 0, done: {}, prog: {}, total: 0 });

const cache = new Map();
/** The stations of one rank of one planet: [{ key, x, y }]. The same every time. */
export function stations(name, spec, ws, rank) {
  const id = `${name}:${rank}`;
  let list = cache.get(id);
  if (list) return list;
  const seed = seedOf(name), W = spec.mapW, H = spec.mapH, pad = spec.pad ?? NOBODY;
  const clear = (x, y) => [[0, 0], [70, 0], [-70, 0], [0, 70], [0, -70]].every(([dx, dy]) => !spec.solid(ws, x + dx, y + dy, NOBODY)) && y > (spec.skyline ?? 0) && !spec.quiet?.(x, y); // (not up in a city you must ride to, nor where the planet wants none)
  for (const apart of [1800, 1100, 600, 300]) { // a small planet gets its stations closer together, so that a rank always has enough
    list = [];
    for (let k = 0; k < NEED + SPARE; k++) {
      for (let a = 0; a < 160; a++) {
        const x = Math.round(400 + hash(rank * 19 + k, a, seed) * (W - 800)), y = Math.round(400 + hash(rank * 19 + k, a, seed + 5) * (H - 800));
        if (dist({ x, y }, pad) < 900 || list.some(s => dist(s, { x, y }) < apart) || !clear(x, y)) continue;
        list.push({ key: `${rank}.${k}`, x, y });
        break;
      }
    }
    if (list.length >= NEED + 1) break;
  }
  cache.set(id, list);
  return list;
}

/** The stations of the current rank still unread, nearest first (to `from`). */
export function open(name, spec, ws, from) {
  const h = record(ws);
  if (h.rank >= RANKS) return [];
  const list = stations(name, spec, ws, h.rank).filter(s => !h.done[s.key]);
  return from ? list.sort((a, b) => dist(a, from) - dist(b, from)) : list;
}

/** Is the whole planet mapped? */
export const complete = ws => (ws?.haul?.rank ?? 0) >= RANKS;
/** How many stations of this rank are read, and how many are needed. */
export const progress = ws => Math.min(NEED, Object.keys(record(ws).done).length);

function finish(state, ws, name, spec, who) {
  const h = record(ws);
  h.total++;
  if (progress(ws) < NEED) return say(who, `STATION READ (${progress(ws)}/${NEED}, RANK ${h.rank + 1})`);
  h.rank++;
  h.done = {};
  h.prog = {};
  say(who, h.rank >= RANKS ? `${name.toUpperCase()} IS MAPPED, EVERY RANK. YOU ARE ${title(RANKS - 1)}.` : `SURVEY RANK ${h.rank} DONE: ${title(h.rank)}`);
}

const compass = (from, to) => {
  const dx = to.x - from.x, dy = to.y - from.y;
  const ns = Math.abs(dy) > Math.abs(dx) * 0.4 ? (dy < 0 ? 'NORTH' : 'SOUTH') : '';
  const ew = Math.abs(dx) > Math.abs(dy) * 0.4 ? (dx < 0 ? 'WEST' : 'EAST') : '';
  return [ns, ew].filter(Boolean).join('-');
};

/** Wrap every planet with its survey stations. */
export function withHaul(name, spec) {
  if (!spec.mapW) return spec;
  const near = (ws, player) => {
    if (!player || player.hover?.on) return null;
    const list = open(name, spec, ws, player);
    const s = list[0];
    return s && dist(s, player) <= REACH ? s : null;
  };
  return {
    ...spec,
    create: state => ({ ...spec.create(state), haul: { rank: 0, done: {}, prog: {}, total: 0 } }),
    tick(state, ws, out) {
      spec.tick?.(state, ws, out);
      const h = record(ws);
      if (h.rank >= RANKS) return;
      const need = holdTicks(h.rank), list = open(name, spec, ws);
      if (!list.length) return;
      for (const s of list) {
        const who = out.find(p => !p.hover?.on && dist(p, s) <= REACH);
        if (!who) continue;
        if ((h.prog[s.key] = (h.prog[s.key] ?? 0) + 1) >= need) {
          h.done[s.key] = true;
          delete h.prog[s.key];
          finish(state, ws, name, spec, who);
          if (h.rank !== Number(s.key.split('.')[0])) break; // the rank changed: its stations are gone
        }
      }
    },
    target(state, ws, player) {
      return spec.target(state, ws, player) ?? near(ws, player);
    },
    use(state, ws, player) {
      if (spec.target(state, ws, player)) return spec.use(state, ws, player);
      const s = near(ws, player);
      if (!s) return spec.use(state, ws, player);
      const h = record(ws);
      say(player, `SURVEY STATION: ${Math.floor(100 * (h.prog[s.key] ?? 0) / holdTicks(h.rank))}%. STAY CLOSE.`);
    },
    command(state, ws, player, c) {
      if (c.type === 'haulSkip' && state.auto) { // auto play could not reach a station: it counts, but only the bot may do this
        const s = open(name, spec, ws).find(t => t.key === c.key);
        if (s) { record(ws).done[s.key] = true; finish(state, ws, name, spec, player); }
        return true;
      }
      return spec.command?.(state, ws, player, c) ?? false;
    },
    objectives(ws, viewer, clock) {
      const rows = spec.objectives(ws, viewer, clock), h = record(ws);
      let where = '';
      if (viewer && typeof viewer.x === 'number' && h.rank < RANKS) {
        const s = open(name, spec, ws, viewer)[0];
        if (s) where = `  NEAREST: ${compass(viewer, s)} ${Math.max(1, Math.round(dist(viewer, s) / 600))} SCREENS`;
      }
      const text = h.rank >= RANKS ? `LONG HAUL: ${name.toUpperCase()} FULLY MAPPED` : `LONG HAUL: RANK ${h.rank + 1}/${RANKS} (${progress(ws)}/${NEED} STATIONS)${where}`;
      return [...rows, [text, h.rank >= RANKS, true, 'haul']];
    },
  };
}
