// Walk-in houses for Osseon and Tempus: E at a door takes you into three big rooms side by side, and WAY OUT brings you
// back. The rooms stand past the edge of the planet's map; a house is made the same from its door every time. No drawing.

import { housesIn as boneHouses } from './osseon.js';
import * as Town from './towns/map.js';
import { cityOf, CITY_X, CITY_Y, RUIN, SILVER } from './ysmere.js';

export const RW = 1800, RH = 1200;
/** Half walls between the three rooms: [left, top, wide, tall]. */
export const WALLS = [[588, 186, 24, 374], [588, 780, 24, 300], [1188, 186, 24, 374], [1188, 780, 24, 300]];
const KINDS = [['bed', 150, 80], ['table', 140, 60], ['shelf', 170, 50], ['hearth', 120, 70], ['crate', 60, 50], ['pot', 50, 44], ['chest', 90, 50]];

const chance = (seed, k) => { const v = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

/** What stands in a house: [kind, left, top, wide, tall], clear of the doorways and the way out. */
export function furnish(seed) {
  const out = [];
  for (let room = 0; room < 3; room++) [250, 420, 860, 1020].forEach((y, row) => [70, 330].forEach((x, col) => {
    const k = room * 8 + row * 2 + col;
    if (chance(seed, k) < 0.25 || (room === 1 && row === 3)) return;
    const [kind, w, h] = KINDS[Math.floor(chance(seed, k + 40) * KINDS.length)];
    out.push([kind, room * 600 + x + Math.floor(chance(seed, k + 80) * 40), y, w, h]);
  }));
  return out;
}
export const SAYINGS = {
  bone: ['Wipe your feet. The floor remembers.', 'My grandmother built that wall out of a very patient animal.', 'Stay for the broth. Do not ask what is in it.', 'The roof sings when it rains. You get used to it.', 'Nobody knocks here. You were polite anyway.'],
  honey: ['You are early. Or we are late. It is hard to say.', 'That clock has not moved since my wedding. Lovely day, that was.', 'Sit. Time passes slower in the back room.', 'The walls were sweeter when I was young.', 'If you meet yourself in the hall, be kind.'],
};
/** The two who live in each house, and where they stand. Nobody lives in the ruins. */
export const folkOf = house => (house.era === RUIN ? [] : [[250, 690], [1520, 710]]).map(([x, y], i) => ({ x: house.o.x + x, y: house.o.y + y, line: Math.floor(chance(house.seed, 200 + i) * 5) }));

/** Whose house it is, so the right people are drawn: Tealmere's houses belong to the rayfolk, Ysmere's to the Lusk of that age. */
const kinOf = (name, ws, door) => (name === 'Tempus' ? { era: ws.ys.era, silver: ws.ys.era === SILVER } : { ray: !!Town.townAt(door.x, door.y)?.water });
export const exitOf = house => ({ x: house.o.x + RW / 2, y: house.o.y + RH - 26 });
export const inHouse = player => {
  const h = player?.house;
  return !!h && Math.abs(player.x - h.o.x - RW / 2) < RW && Math.abs(player.y - h.o.y - RH / 2) < RH;
};

function roomSolid(house, x, y) {
  const lx = x - house.o.x, ly = y - house.o.y;
  if (lx < 24 || lx > RW - 24 || ly < 196 || ly > RH - 12) return true;
  return [...WALLS, ...furnish(house.seed).map(f => f.slice(1))].some(([bx, by, bw, bh]) => lx > bx - 12 && lx < bx + bw + 12 && ly > by && ly < by + bh + 6);
}

/** Every door near a spot: [x, y] of its doorstep. */
export const DOORS = {
  Osseon(ws, x, y) {
    const out = boneHouses(x - 300, y - 300, x + 300, y + 300).map(h => [h[0], h[1] + h[4] / 2 + 26]);
    const town = Town.townAt(x, y);
    if (town) out.push(...Town.housesIn(town, x - 300, y - 300, x + 300, y + 300).map(Town.doorstep));
    return out;
  },
  Tempus: (ws, x, y) => (ws.ys ? cityOf(ws.ys.era).buildings.map(b => [CITY_X + b[4], CITY_Y + b[1] + 24]) : []),
};

const say = (player, text) => { player.notice = text; player.noticeId = (player.noticeId ?? 0) + 1; };

/** The planet's own rules, with houses to walk into. Its own E always comes first. */
export function withIndoors(spec, name, look) {
  const near = (ws, player) => {
    const door = DOORS[name](ws, player.x, player.y).find(([x, y]) => Math.hypot(player.x - x, player.y - y) < 46);
    return door ? { x: door[0], y: door[1] } : null;
  };
  const within = player => {
    const h = player.house, close = (p, r) => Math.hypot(player.x - p.x, player.y - p.y) < r, out = exitOf(h);
    if (close(out, 46)) return { ...out, exit: true };
    const one = folkOf(h).find(f => close(f, 80));
    return one ? { x: one.x, y: one.y, line: one.line } : null;
  };
  return {
    ...spec,
    solid: (ws, x, y, player) => (inHouse(player) ? roomSolid(player.house, x, y) : spec.solid?.(ws, x, y, player) ?? false),
    target: (state, ws, player) => (inHouse(player) ? within(player) : spec.target?.(state, ws, player) ?? near(ws, player)),
    use(state, ws, player) {
      if (inHouse(player)) {
        const t = within(player);
        if (t?.exit) { Object.assign(player, player.house.back); delete player.house; }
        else if (t) say(player, SAYINGS[look][t.line]);
        return;
      }
      const door = !spec.target?.(state, ws, player) && near(ws, player);
      if (!door) return spec.use?.(state, ws, player);
      const seed = Math.abs(Math.round(door.x) * 31 + Math.round(door.y)) % 100003, slot = seed % 48;
      player.house = { seed, look, ...kinOf(name, ws, door), o: { x: spec.mapW + 600 + (slot % 6) * 2400, y: 900 + Math.floor(slot / 6) * 1600 }, back: { x: player.x, y: player.y } };
      const out = exitOf(player.house);
      Object.assign(player, { x: out.x, y: out.y - 40 });
      say(player, 'YOU LET YOURSELF IN.');
    },
    walked(state, ws, player) {
      if (inHouse(player)) return;
      delete player.house;
      spec.walked?.(state, ws, player);
    },
    tick: (state, ws, out) => spec.tick?.(state, ws, out?.filter(p => !inHouse(p))),
  };
}
