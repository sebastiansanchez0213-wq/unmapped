// Walk-in buildings: E at a door takes you inside, WAY OUT brings you back. Every building is one of a handful of
// kinds, made the same from its door every time; some have a second floor, reached through a dark opening (E fades
// you up or down). The rooms stand past the edge of the planet's map. No drawing.

import { housesIn as boneHouses } from './osseon.js';
import * as Town from './towns/map.js';
import { housesOf, kindOf, doorstep, RUIN, SILVER } from './ysmere.js';

/** A room is AW by AH art dots; one dot is P in the world, the size of the player's own. */
export const AW = 320, AH = 180, P = 3, RW = AW * P, RH = AH * P;
export const FLOOR_Y = 66; // where the back wall ends
/** The dark openings, in art dots: [left, top, wide, tall], and where you stand to use them. */
export const UP = { box: [272, 16, 34, 50], at: [289, 76], land: [289, 88] };
export const DOWN = { box: [272, 128, 34, 40], at: [289, 120], land: [252, 130] };
export const OUT = [160, 172];

/** What stands in each room: [thing, left, top, wide, tall] of the ground it covers, and whatever it is made of. */
const R = (kind, x, y, w, h, more) => [kind, x, y, w, h, more];
export const PLANS = {
  home: { name: 'A HOME', floors: [
    [R('hearth', 18, 62, 50, 16), R('shelf', 92, 62, 52, 10, 'jars'), R('table', 60, 112, 60, 18), R('stool', 44, 120, 12, 10), R('stool', 124, 120, 12, 10), R('chest', 214, 70, 30, 16), R('barrel', 14, 140, 18, 14), R('crate', 36, 150, 22, 16)],
  ] },
  loft: { name: 'A HOME', floors: [
    [R('stove', 22, 62, 34, 18), R('shelf', 80, 62, 52, 10, 'jars'), R('table', 186, 118, 60, 18), R('stool', 170, 124, 12, 10), R('stool', 250, 124, 12, 10), R('crate', 16, 132, 22, 16), R('plant', 232, 70, 14, 12)],
    [R('bed', 24, 68, 38, 50), R('bed', 90, 68, 38, 50), R('chest', 26, 148, 30, 16), R('shelf', 176, 62, 52, 10, 'books'), R('armchair', 190, 118, 34, 20), R('plant', 150, 70, 14, 12)],
  ] },
  inn: { name: 'THE INN', floors: [
    [R('hearth', 16, 62, 50, 16), R('shelf', 112, 62, 70, 8, 'jars'), R('counter', 106, 94, 84, 14), R('stool', 116, 112, 12, 9), R('stool', 142, 112, 12, 9), R('stool', 168, 112, 12, 9), R('table', 30, 140, 54, 16), R('table', 224, 134, 54, 16), R('barrel', 232, 70, 18, 14), R('barrel', 252, 72, 18, 14)],
    [R('bed', 18, 68, 38, 50), R('nightstand', 62, 70, 16, 12), R('bed', 88, 68, 38, 50), R('nightstand', 132, 70, 16, 12), R('bed', 158, 68, 38, 50), R('chest', 20, 148, 30, 16), R('chest', 96, 148, 30, 16)],
  ] },
  library: { name: 'THE LIBRARY', floors: [
    [R('shelf', 14, 62, 58, 10, 'books'), R('shelf', 82, 62, 58, 10, 'books'), R('shelf', 150, 62, 58, 10, 'books'), R('shelf', 14, 116, 40, 10, 'books'), R('shelf', 14, 156, 40, 10, 'books'), R('desk', 112, 120, 80, 18), R('stool', 128, 142, 12, 9), R('stool', 166, 142, 12, 9), R('globe', 232, 110, 22, 14)],
    [R('shelf', 14, 62, 58, 10, 'books'), R('shelf', 214, 62, 48, 10, 'books'), R('telescope', 34, 104, 34, 16), R('well', 100, 96, 118, 54), R('armchair', 232, 92, 34, 20)],
  ] },
  smithy: { name: 'THE SMITHY', floors: [
    [R('forge', 22, 62, 62, 22), R('anvil', 108, 110, 34, 14), R('barrel', 92, 70, 18, 14), R('rack', 140, 62, 70, 8), R('table', 196, 130, 60, 18), R('crate', 18, 138, 22, 16), R('crate', 42, 146, 22, 16)],
  ] },
  shop: { name: 'THE SHOP', floors: [
    [R('shelf', 14, 62, 62, 10, 'jars'), R('shelf', 86, 62, 62, 10, 'books'), R('shelf', 158, 62, 62, 10, 'jars'), R('counter', 96, 100, 100, 14), R('crate', 22, 128, 22, 16), R('crate', 46, 134, 22, 16), R('barrel', 240, 108, 18, 14), R('barrel', 262, 112, 18, 14), R('plant', 20, 158, 14, 12)],
  ] },
  chapel: { name: 'THE CHAPEL', floors: [
    [R('candles', 112, 66, 14, 10), R('candles', 196, 66, 14, 10), R('altar', 138, 68, 46, 14), R('pew', 36, 106, 92, 9), R('pew', 196, 106, 92, 9), R('pew', 36, 132, 92, 9), R('pew', 196, 132, 92, 9), R('pew', 36, 158, 92, 9), R('pew', 196, 158, 92, 9)],
  ] },
  school: { name: 'THE SCHOOL', floors: [
    [R('slate', 108, 62, 80, 6), R('shelf', 14, 62, 52, 10, 'books'), R('desk', 34, 108, 46, 12), R('desk', 98, 108, 46, 12), R('desk', 196, 108, 46, 12), R('desk', 34, 146, 46, 12), R('desk', 98, 146, 46, 12), R('desk', 196, 146, 46, 12), R('globe', 232, 70, 22, 14)],
  ] },
  hall: { name: 'THE MEETING HALL', floors: [
    [R('hearth', 132, 62, 56, 16), R('table', 34, 112, 92, 18), R('table', 196, 112, 92, 18), R('stool', 44, 136, 12, 9), R('stool', 74, 136, 12, 9), R('stool', 104, 136, 12, 9), R('stool', 206, 136, 12, 9), R('stool', 236, 136, 12, 9), R('stool', 266, 136, 12, 9), R('plant', 20, 70, 14, 12), R('plant', 232, 70, 14, 12)],
    [R('shelf', 14, 62, 58, 10, 'books'), R('shelf', 214, 62, 48, 10, 'books'), R('table', 100, 100, 118, 20), R('armchair', 56, 104, 34, 20), R('armchair', 228, 104, 34, 20), R('chest', 24, 148, 30, 16)],
  ] },
  bath: { name: 'THE BATH HOUSE', floors: [
    [R('pool', 24, 88, 110, 66), R('pool', 186, 88, 110, 66), R('plant', 20, 68, 14, 12), R('plant', 150, 68, 14, 12), R('barrel', 262, 68, 18, 14), R('barrel', 282, 70, 18, 14)],
  ] },
  trial: { name: 'THE HALL OF TRIALS', floors: [
    [R('candles', 40, 92, 14, 10), R('candles', 40, 132, 14, 10), R('candles', 266, 92, 14, 10), R('candles', 266, 132, 14, 10), R('altar', 137, 68, 46, 14), R('rack', 30, 62, 70, 8), R('rack', 220, 62, 70, 8)],
  ] },
};
// what each of the old towns' public buildings is like inside
const TOWN_KIND = { hall: 'hall', chapel: 'chapel', tavern: 'inn', school: 'school', library: 'library', bath: 'bath', shop: 'shop', rest: 'inn', trial: 'trial' };
/** What Ysmere's houses are inside, by the look of them outside. */
const CLOCKWORK = { hall: ['hall'], dome: ['library'], bell: ['chapel'], mill: ['smithy'], glass: ['shop', 'library'], case: ['loft', 'home'], turret: ['loft', 'home'], terrace: ['home', 'inn', 'loft', 'bath'], gable: ['inn', 'home', 'loft', 'school'], long: ['shop', 'home', 'school', 'loft'], spire: ['library', 'loft'], archive: ['library'], pod: ['home', 'loft'], leaf: ['loft', 'home'], twin: ['hall', 'bath'] };
const doorsOf = new Map(), ysmere = era => { let list = doorsOf.get(housesOf(era)); if (!list) doorsOf.set(housesOf(era), list = housesOf(era).map(h => { const rooms = CLOCKWORK[kindOf(h).name]; return [...doorstep(h), rooms[h[5] % rooms.length]]; })); return list; };
const KINDS = ['home', 'loft', 'home', 'inn', 'library', 'smithy', 'shop', 'loft'];
export const planOf = house => PLANS[house.kind];
export const thingsOf = house => planOf(house).floors[house.floor];

export const SAYINGS = {
  bone: ['Wipe your feet. The floor remembers.', 'My grandmother built that wall out of a very patient animal.', 'Stay for the broth. Do not ask what is in it.', 'The roof sings when it rains. You get used to it.', 'Nobody knocks here. You were polite anyway.'],
  honey: ['You are early. Or we are late. It is hard to say.', 'That clock has not moved since my wedding. Lovely day, that was.', 'Sit. Time passes slower in the back room.', 'The walls were sweeter when I was young.', 'If you meet yourself in the hall, be kind.'],
};
const FOLK = { inn: [[148, 83], [62, 116]], shop: [[146, 89], [62, 116]], chapel: [[160, 100], [160, 136]], school: [[150, 92], [150, 134]], bath: [[160, 100], [160, 140]] };
/** Who is at home, and where they stand. Nobody lives in the ruins. */
export function folkOf(house) {
  if (house.era === RUIN) return [];
  const spots = house.floor ? [[236, 140]] : FOLK[house.kind] ?? [[152, 100], [78, 156]];
  return spots.map(([x, y], i) => ({ x: house.o.x + x * P, y: house.o.y + y * P, line: (house.seed + i * 3 + house.floor) % 5 }));
}

/** Whose house it is, so the right people are drawn: Tealmere's houses belong to the rayfolk, Ysmere's to the Lusk of that age. */
const kinOf = (name, ws, door) => (name === 'Tempus' ? { era: ws.ys.era, silver: ws.ys.era === SILVER } : { ray: !!Town.townAt(door.x, door.y)?.water });
export const spot = (house, [x, y]) => ({ x: house.o.x + x * P, y: house.o.y + y * P });
export const exitOf = house => spot(house, OUT);
/** The openings on this floor: up from the bottom one, down from the top one. */
export const stairOf = house => (planOf(house).floors.length < 2 ? null : house.floor ? DOWN : UP);
export const inHouse = player => {
  const h = player?.house;
  return !!h && Math.abs(player.x - h.o.x - RW / 2) < RW && Math.abs(player.y - h.o.y - RH / 2) < RH;
};

export function roomSolid(house, x, y) {
  const lx = (x - house.o.x) / P, ly = (y - house.o.y) / P;
  if (lx < 10 || lx > AW - 10 || ly < FLOOR_Y + 4 || ly > AH - 4) return true;
  return thingsOf(house).some(([, bx, by, bw, bh]) => lx > bx - 4 && lx < bx + bw + 4 && ly > by - 1 && ly < by + bh + 3);
}

/** Every door near a spot: [x, y] of its doorstep. */
export const DOORS = {
  Osseon(ws, x, y) {
    const out = boneHouses(x - 300, y - 300, x + 300, y + 300).map(h => [h[0], h[1] + h[4] / 2 + 26]);
    const town = Town.townAt(x, y);
    if (town) out.push(...Town.housesIn(town, x - 300, y - 300, x + 300, y + 300).map(h => [...Town.doorstep(h), TOWN_KIND[h.look]]));
    return out;
  },
  Tempus: ws => (ws.ys ? ysmere(ws.ys.era) : []),
};

const say = (player, text) => { player.notice = text; player.noticeId = (player.noticeId ?? 0) + 1; };

/** The planet's own rules, with houses to walk into. Its own E always comes first. */
export function withIndoors(spec, name, look) {
  const near = (ws, player) => {
    const door = DOORS[name](ws, player.x, player.y).find(([x, y]) => Math.hypot(player.x - x, player.y - y) < 46);
    return door ? { x: door[0], y: door[1], kind: door[2] } : null;
  };
  const within = player => {
    const h = player.house, close = (p, r) => Math.hypot(player.x - p.x, player.y - p.y) < r, out = exitOf(h), stair = stairOf(h);
    if (!h.floor && close(out, 46)) return { ...out, exit: true };
    if (stair && close(spot(h, stair.at), 52)) return { ...spot(h, stair.at), stair: true };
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
        if (t?.exit) {
          Object.assign(player, player.house.back); delete player.house;
          if (spec.solid?.(ws, player.x, player.y, player)) { // the street has changed since you went in: out by the nearest door
            const [x, y] = DOORS[name](ws, player.x, player.y).slice().sort((a, b) => Math.hypot(a[0] - player.x, a[1] - player.y) - Math.hypot(b[0] - player.x, b[1] - player.y))[0] ?? [player.x, player.y];
            Object.assign(player, { x, y });
          }
        }
        else if (t?.stair) {
          const house = { ...player.house, floor: player.house.floor ? 0 : 1 };
          Object.assign(player, spot(house, house.floor ? DOWN.land : UP.land), { house });
        } else if (t) say(player, SAYINGS[look][t.line]);
        return;
      }
      const door = !spec.target?.(state, ws, player) && near(ws, player);
      if (!door) return spec.use?.(state, ws, player);
      const seed = Math.abs(Math.round(door.x) * 31 + Math.round(door.y)) % 100003, slot = seed % 48;
      player.house = { seed, look, kind: door.kind ?? KINDS[seed % KINDS.length], floor: 0, ...kinOf(name, ws, door), o: { x: spec.mapW + 600 + (slot % 6) * 2400, y: 900 + Math.floor(slot / 6) * 1600 }, back: { x: player.x, y: player.y } };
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
