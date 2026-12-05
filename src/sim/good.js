// THE GOOD GOD'S POWERS (web only): what the wings give once taken, beyond flying.
// Bloom: wherever you fly, flowers come up for a while (state.good.blooms[planet]: [x, y, kind, born]), and with them that
// planet's own wildlife (state.good.life[planet]: [x, y, species, born]).
// Answer calls: three people on three worlds are always calling (state.good.calls). R shows who (client/overlook.js);
// choosing one takes the crew down beside them, and reaching them answers it. Then somebody else calls.
// No drawing, no input.

import { took, winging, busy } from './worn.js';
import { PLANETS } from './starchart.js';
import { WORLDS } from './worlds.js';
import { shipPlace, solid, MAP_W, MAP_H } from './primer.js';
import { visit } from './hover.js';
import { tubes } from './ark.js';

/** What a caller says, and what they say when you come. */
export const PLEAS = [
  ['I HAVE BEEN LOST SINCE THE STRINGS WENT SLACK.', 'YOU CAME. NOW I KNOW THE WAY HOME.'],
  ['NOTHING WILL GROW WHERE I LIVE.', 'LOOK AT IT. IT IS ALL COMING UP.'],
  ['IT IS SO DARK, AND I AM ON MY OWN.', 'IT IS NOT DARK NOW. THANK YOU.'],
  ['HE USED TO MOVE ME. I FORGOT HOW TO WALK.', 'ONE STEP. ANOTHER. I AM DOING IT MYSELF.'],
  ['IS ANYBODY UP THERE?', 'SOMEBODY WAS. SOMEBODY IS.'],
  ['MY FRIEND IS GONE AND I CANNOT STOP WAITING.', 'YOU SAT WITH ME. I CAN GET UP NOW.'],
  ['I AM FRIGHTENED OF WHAT COMES NEXT.', 'I AM STILL FRIGHTENED. BUT NOT ALONE.'],
  ['PLEASE. I ONLY WANT TO BE SEEN.', 'YOU SEE ME.'],
];
export const LASTS = 1000; // ticks (20 seconds) before what came up behind you is gone again
const CALLS = 3, MOST_FLOWERS = 250, MOST_LIFE = 30, STRIDE = 34;
// the life of the worlds the Ark takes nothing living from: [name, how it is built, its colour]
const MORE = {
  Primer: [['MEADOW BUNNY', 'hop', [236, 232, 220]], ['PUFF MOTH', 'fly', [180, 220, 255]], ['GRASS SNAIL', 'snail', [160, 210, 120]]],
  Corridor: [['PAPER BIRD', 'fly', [240, 236, 220]], ['CHALK MOUSE', 'hop', [220, 220, 230]], ['ERASER BEETLE', 'scuttle', [230, 130, 150]]],
  Null: [['GREY GHOST', 'ghost', [190, 190, 200]], ['GREY HOPPER', 'hop', [140, 140, 150]], ['STATIC MOTH', 'fly', [230, 120, 200]]],
  Empyrean: [['DOVE', 'fly', [250, 250, 255]], ['WHITE STAG', 'beast', [240, 232, 214]], ['HALO MOTH', 'fly', [255, 224, 120]], ['LAMB', 'hop', [250, 246, 236]], ['SKY KOI', 'fish', [255, 196, 90]], ['PEARL SNAIL', 'snail', [236, 214, 240]]],
};
const NOT_WILD = ['THE PAUSE', 'SOULMAW', 'LEVIATHAN']; // (nobody wants these coming up out of the ground)
const kinds = new Map();
/** The living things of one planet, as [name, shape, colour]. */
export function speciesOf(planet) {
  if (!kinds.has(planet)) {
    const own = tubes().filter(t => t.kind === 'life' && t.world === planet && !NOT_WILD.includes(t.name)).map(t => [t.name, t.shape, t.colour]);
    kinds.set(planet, own.length ? own : MORE[planet] ?? MORE.Primer);
  }
  return kinds.get(planet);
}
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
// every world but the school and heaven itself (worked out when wanted: modules load in a circle)
const worlds = () => PLANETS.filter(name => name !== 'Primer' && name !== 'Empyrean');

/** The good god's record, made the first time it is wanted. */
export function good(state) {
  const g = (state.good ??= { calls: [], answered: 0, made: 0, blooms: {}, last: null });
  while (g.calls.length < CALLS) {
    // five steps round the sixteen worlds at a time, so that every one of them calls in its turn
    const all = worlds(), planet = all[(g.made++ * 5 + 3) % all.length];
    if (planet === g.last?.planet || g.calls.some(c => c.planet === planet)) continue;
    g.calls.push({ planet, plea: (g.made - 1) % PLEAS.length, at: null });
  }
  return g;
}

const wall = (state, x, y, player) => {
  const world = WORLDS[state.landed];
  return world ? world.solid(state.worlds[state.landed], x, y, player) : solid(state.primer, x, y, shipPlace(state).console);
};

/** Open ground about `far` from (x, y). */
function open(state, x, y, far, player) {
  const w = WORLDS[state.landed]?.mapW ?? MAP_W, h = WORLDS[state.landed]?.mapH ?? MAP_H;
  for (let r = far; r < far + 1600; r += 80) {
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * Math.PI * 2 + 0.4, px = Math.round(x + Math.cos(a) * r), py = Math.round(y + Math.sin(a) * r);
      if (px > 120 && py > 120 && px < w - 120 && py < h - 120 && !wall(state, px, py, player)) return [px, py];
    }
  }
  return [Math.round(x), Math.round(y)];
}

/** A caller on the planet you are on is put somewhere you can reach. */
function placed(state, call, player) {
  if (!call.at) {
    const place = shipPlace(state);
    call.at = open(state, place.console.x, place.console.y, 700, player);
  }
  return call.at;
}

function flower(g, planet, x, y, tick) {
  const list = (g.blooms[planet] ??= []);
  list.push([Math.round(x), Math.round(y), (list.length * 5 + tick) % 4, tick]);
  if (list.length > MOST_FLOWERS) list.splice(0, list.length - MOST_FLOWERS);
}

function creature(g, planet, x, y, tick) {
  const list = ((g.life ??= {})[planet] ??= []);
  g.born = (g.born ?? 0) + 1; // each in its turn, so that every kind comes up
  list.push([Math.round(x), Math.round(y), g.born, tick]); // (which kind: the picture side chooses, natives.js)
  if (list.length > MOST_LIFE) list.splice(0, list.length - MOST_LIFE);
}

/** R's choice: down to the one who is calling from `planet`. */
export function answer(state, player, name) {
  if (took(state) !== 'wings' || !player.worn || player.area !== 'planet' || busy(state.worlds?.[state.landed], player)) return;
  const call = good(state).calls.find(c => c.planet === name);
  if (!call) return;
  if (state.landed !== name) visit(state, name, `${name.toUpperCase()}: SOMEBODY IS CALLING.`);
  const out = Object.values(state.players).filter(p => p.area === 'planet');
  if (!out.includes(player)) return;
  const [x, y] = placed(state, call, player), near = open(state, x, y, 220, player);
  out.forEach((p, k) => Object.assign(p, { x: near[0] + k * 30, y: near[1], safe: [near[0] + k * 30, near[1]], frozen: 0 }));
  tell(player, `"${PLEAS[call.plea][0]}"`);
}

/** Every tick on the ground: flowers behind whoever is flying, and anybody who has reached a caller. */
export function goodTick(state, out) {
  if (took(state) !== 'wings' || !state.landed) return;
  const g = good(state), name = state.landed, grown = g.blooms[name];
  if (grown?.some(f => state.tick - f[3] >= LASTS)) g.blooms[name] = grown.filter(f => state.tick - f[3] < LASTS);
  for (const p of out) {
    if (!winging(state, p)) { delete p.bloomAt; continue; }
    if (!p.bloomAt) { // wings just opened: a few come up round you at once
      for (let k = g.life?.[name]?.length ?? 0; k < 5; k++) creature(g, name, p.x + Math.cos(k * 1.3) * 120, p.y + 30 + Math.sin(k * 1.3) * 80, state.tick + k * 5);
    }
    const [lx, ly] = p.bloomAt ?? [p.x - STRIDE, p.y];
    if (Math.hypot(p.x - lx, p.y - ly) < STRIDE) continue;
    p.bloomAt = [Math.round(p.x), Math.round(p.y)];
    for (let k = 0; k < 3; k++) {
      const a = (state.tick * 13 + k * 131) % 628 / 100, r = 8 + (state.tick * 7 + k * 53) % 34;
      flower(g, name, p.x + Math.cos(a) * r, p.y + 28 + Math.sin(a) * r * 0.6, state.tick + k * 4);
    }
    g.bursts = (g.bursts ?? 0) + 1;
    if (g.bursts % 3 === 1) creature(g, name, p.x + Math.cos(g.bursts * 2.1) * 120, p.y + 30 + Math.sin(g.bursts * 2.1) * 80, state.tick); // beside you
  }
  const call = g.calls.find(c => c.planet === name);
  if (!call || !out.length) return;
  const [x, y] = placed(state, call, out[0]);
  const who = out.find(p => Math.hypot(p.x - x, p.y - y) < 60);
  if (!who) return;
  for (let k = 0; k < 40; k++) { // the ground answers too
    const a = k * 2.4, r = 18 + k * 3.5;
    flower(g, name, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.6, state.tick + k * 2);
  }
  for (let k = 0; k < 6; k++) creature(g, name, x + Math.cos(k) * 90, y + Math.sin(k) * 60, state.tick + k * 8);
  g.answered++;
  g.last = { planet: name, at: [x, y], tick: state.tick };
  g.calls.splice(g.calls.indexOf(call), 1);
  good(state); // somebody else calls
  for (const p of out) tell(p, `"${PLEAS[call.plea][1]}"`, `CALLS ANSWERED: ${g.answered}.`);
}
