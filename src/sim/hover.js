// HOVERMODE (Hover.java), the tester's mode: you fly through everything, nothing can send you back, and you can
// zoom, change your size and speed, give yourself things, visit any planet, mark planets complete, and jump to the
// start or the end of any boss fight (on its planet's card in the list; N is the final boss's end), or skip straight
// to the Everything ending (there too). O switches it.
// Only the first player (you, or a lobby's host) may use it. No drawing, no input.

import { WORLDS } from './worlds.js';
import { PORT } from './aero.js';
import { MAP_W, MAP_H, solid as primerSolid, shipPlace, land, putOutside, isTool, TOOL_LIMIT } from './primer.js';
import { gain, itemName, bagLimit, kinds } from './bag.js';
import { TOOL_NAME as TIME_TOOL } from './tempustime.js';
import { ITEMS } from './items.js';
import { PLANETS, planetPos } from './starchart.js';
import { tell, goAboard } from './crew.js';
import { FIGHTS, jump } from './bossjump.js';
import { tubes } from './ark.js';
import { HELPERS, tamedBy, whatItDoes } from './helpers.js';
import { everythingNow } from './story.js';
import { skipStep } from './autoplay.js';
import { HEAVEN } from './empyrean.js';
import { DOOR, DISTRICTS, districtStart } from './puppetcity.js';
import { TOWNS } from './towns.js';
import { GATE_X, GATE_Y } from './ysmere.js';

export const ZOOMS = [0.2, 0.25, 0.33, 0.5, 0.75, 1, 1.5, 2, 3, 4];
export const SIZES = [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4, 6];
export const SPEEDS = [0.25, 0.5, 1, 2, 4, 8, 16];
const NORMAL_ZOOM = 5, NORMAL_SIZE = 3, NORMAL_SPEED = 2;

const TOOLS = ['bag', 'rocketfinder', 'liquiddetector', 'stillcharm', 'plateletswarm'];
/** What can be given: the tools, the time tools, every item, and last, an empty bag. */
export const GIVE = [...TOOLS, ...TIME_TOOL.map((name, k) => `time${k}`),
  ...Object.keys(ITEMS).filter(id => !TOOLS.includes(id)), 'EMPTY'];
export const giveName = id => (id === 'EMPTY' ? 'EMPTY BAG' : id.startsWith('time') && id.length === 5 ? TIME_TOOL[Number(id[4])]
  : isTool(id) ? id.toUpperCase() : itemName(id).toUpperCase());

const say = (player, text) => { player.notice = text; player.noticeId = (player.noticeId ?? 0) + 1; };

function give(state, player, id) {
  const p = state.primer;
  if (!p) return say(player, 'LAND SOMEWHERE FIRST');
  if (!GIVE.includes(id)) return;
  if (id === 'EMPTY') { p.bag.length = 0; return say(player, 'BAG EMPTIED'); }
  if (id.startsWith('time') && id.length === 5) {
    p.timeTools = (p.timeTools ?? [false, false, false, false]).map((has, k) => has || k === Number(id[4]));
    return say(player, `${giveName(id)} (KEY ${Number(id[4]) + 1})`);
  }
  if (isTool(id)) {
    if (p.tools.includes(id)) return say(player, 'YOU HAVE IT');
    if (p.tools.length >= TOOL_LIMIT) return say(player, 'YOUR TOOL SLOTS ARE FULL');
    p.tools.push(id);
    return say(player, giveName(id));
  }
  if (!p.tools.includes('bag')) p.tools.push('bag');
  gain(state, player, id); // into the bag, or at your feet when it is full
  say(player, `${giveName(id)} (BAG ${kinds(p).length}/${bagLimit(p)})`);
}

/** Straight there: the ship is set down on the planet and the crew stand outside its open hatch. */
export function visit(state, name, words) {
  if (!PLANETS.includes(name) && name !== 'Proving' && name !== 'Test') return; // (the test yard is on no chart)
  const at = planetPos(name);
  Object.assign(state.ship, { x: at.x - 170, y: at.y });
  state.asking = null;
  state.auto = null;
  const crew = Object.values(state.players);
  for (const player of crew) {
    if (player.area === 'seat') goAboard(state, player);
    Object.assign(player, { mini: null, choice: null, talk: null, arrived: false });
  }
  land(state, name);
  state.hatch = true;
  for (const player of crew) {
    if (player.area !== 'deck' && player.area !== 'planet') continue;
    putOutside(state, player);
    tell(player, words ?? `HOVERMODE: ${name.toUpperCase()}.`);
  }
}

/** The title screen's secret admin menu: a new game that begins on this planet, or at the start or end of one of its fights. */
export function adminGo(state, player, go) {
  visit(state, go.planet);
  if (go.boss) boss(state, player, go.boss, go.at);
  if (go.town) toCity(state, player, go.town);
  if (go.city) { // the gate of the city in Empyrean
    const ws = state.worlds.Empyrean, out = Object.values(state.players).filter(p => p.area === 'planet');
    for (const p of out) p.talk = null;
    if (ws && out.length) jump(state, ws, out, player, 'city');
  }
}

/** To the start of a boss fight, or its end (bossjump.js): land there, then set it up. N is the Puppet Master's end. */
function boss(state, player, id, at) {
  const fight = FIGHTS.find(f => f.id === id);
  if (!fight) return;
  visit(state, fight.planet);
  const ws = fight.planet === 'Primer' ? state.primer : state.worlds[fight.planet];
  const out = Object.values(state.players).filter(p => p.area === 'planet');
  if (!ws || !out.includes(player)) return say(player, 'COULD NOT GET THERE');
  for (const p of out) p.talk = null;
  jump(state, ws, out, player, id, at !== 'start');
}
/** Straight to the Everything ending: every planet done, the game beaten, every tube of the Ark full, and the finale. */
function everything(state, player) {
  for (const name of PLANETS) if (!state.progress.done.includes(name)) state.progress.done.push(name);
  state.progress.beaten = true;
  state.ark = { got: Object.fromEntries(tubes().map(t => [t.key, true])), done: true };
  everythingNow(state);
  say(player, 'EVERYTHING, ALL AT ONCE');
}

/** Hovermode's AUTO TP button: straight up to heaven's gates, with the Puppet Master already beaten. */
function heaven(state, player) {
  visit(state, 'Empyrean');
  const ws = state.worlds.Empyrean;
  const out = Object.values(state.players).filter(p => p.area === 'planet');
  if (!ws || !out.includes(player)) return say(player, 'COULD NOT GET THERE');
  delete ws.puppet;
  Object.assign(ws, { won: true, after: 1, wonT: 999, beatenOnce: true });
  state.progress.beaten = true;
  if (!state.progress.done.includes('Empyrean')) state.progress.done.push('Empyrean');
  out.forEach((p, k) => {
    delete p.puppet;
    Object.assign(p, { x: HEAVEN.x + k * 36, y: HEAVEN.y + 170, safe: [HEAVEN.x, HEAVEN.y + 170], frozen: 0, talk: null });
  });
  say(player, 'HEAVEN');
}

/** Hovermode's button on Stormloom's bar: straight to the sky city, with no three minutes on the cable. */
function skyCity(state, player) {
  visit(state, 'Stormloom');
  const ws = state.worlds.Stormloom;
  const out = Object.values(state.players).filter(p => p.area === 'planet');
  if (!ws || !out.includes(player)) return say(player, 'COULD NOT GET THERE');
  ws.city = true;
  out.forEach((p, k) => {
    delete p.ride;
    delete p.hop;
    Object.assign(p, { x: PORT.x + k * 36, y: PORT.y + 40, lift: 0, frozen: 0, talk: null });
  });
  say(player, 'THE SKY CITY. PRESS M FOR THE MAP.');
}

/** Every city there is, for hovermode's list: where you are set down in it. */
const doorstep = t => { const d = t.doors[0]; return [d.x, d.y + d.h / 2 + 60]; };
export const CITY_LIST = [
  { id: 'sky', name: 'THE SKY CITY', planet: 'Stormloom' },
  { id: 'gloamhold', name: 'GLOAMHOLD', planet: 'Osseon', at: () => doorstep(TOWNS[0]) },
  { id: 'tealmere', name: 'TEALMERE', planet: 'Osseon', at: () => doorstep(TOWNS[1]) },
  { id: 'soulreach', name: 'SOULREACH', planet: 'Osseon', at: () => [43590, 46530] },
  { id: 'lull', name: 'LULL', planet: 'Fathom', at: () => [4950, 5560] },
  { id: 'village', name: 'THE VILLAGE', planet: 'Coldcourt', at: () => [7150, 8130] },
  { id: 'castle', name: 'THE CASTLE', planet: 'Coldcourt', at: () => [7800, 6700] },
  { id: 'ysmere', name: 'YSMERE', planet: 'Tempus', at: () => [GATE_X - 40, GATE_Y] },
  ...DISTRICTS.map(([name, i]) => ({ id: `puppet${i}`, name, planet: 'Empyrean', at: () => (i === 3 ? [DOOR[0], DOOR[1] + 120] : districtStart(i)) })),
];
function toCity(state, player, id) {
  const c = CITY_LIST.find(q => q.id === id);
  if (!c) return;
  if (c.id === 'sky') return skyCity(state, player);
  visit(state, c.planet);
  const out = Object.values(state.players).filter(p => p.area === 'planet');
  if (!out.includes(player)) return say(player, 'COULD NOT GET THERE');
  const [x, y] = c.at();
  out.forEach((p, k) => { Object.assign(p, { x: Math.round(x + k * 36), y: Math.round(y), frozen: 0, talk: null }); delete p.puppet; settle(state, p); if (p.safe) p.safe = [p.x, p.y]; });
  say(player, c.name);
}

/** Switched off inside a wall: put down at the nearest open ground. */
function settle(state, player) {
  if (player.area !== 'planet' || !state.landed) return;
  const world = WORLDS[state.landed], place = shipPlace(state);
  const blocked = (x, y) => (world ? world.solid(state.worlds[state.landed], x, y, player) : primerSolid(state.primer, x, y, place.console));
  for (let r = 0; r < 4000; r += 24) {
    for (let k = 0; k < Math.max(1, r / 12); k++) {
      const a = k / Math.max(1, r / 12) * Math.PI * 2, x = player.x + Math.cos(a) * r, y = player.y + Math.sin(a) * r;
      if (!blocked(x, y)) { Object.assign(player, { x, y }); return; }
    }
  }
  Object.assign(player, { x: place.doorX, y: place.ground + (place.up ? -24 : 24) });
}

/** The map's edges still hold, however you move. */
export const outside = (landed, x, y) => y >= (WORLDS[landed]?.skyline ?? -1e9) // a sky city lies off the north of its map
  && (x < 20 || y < 20 || x > (WORLDS[landed]?.mapW ?? MAP_W) - 20 || y > (WORLDS[landed]?.mapH ?? MAP_H) - 20);

/** Hovermode's commands. True if this was one. */
// animals in the menu that are one of the aliens who come with you

/** A number from 0 to 1 that is the same on every screen. */
const dice = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };


/** The animal menu: `n` of one planet's animal (its place in that planet's list, natives.js), where you clicked. */
function spawn(state, player, c) {
  if (!state.landed || player.area !== 'planet' || !PLANETS.includes(c.from) || ![c.i, c.n, c.dx, c.dy].every(Number.isFinite)) return;
  const n = Math.max(1, Math.min(20, Math.trunc(c.n)));
  const list = ((state.spawned ??= {})[state.landed] ??= []);
  for (let k = 0; k < n; k++) { // the first just there, the rest round it
    const a = k * 2.4, r = 26 * Math.sqrt(k);
    list.push([Math.round(player.x + c.dx + Math.cos(a) * r), Math.round(player.y + c.dy + Math.sin(a) * r), c.from, Math.trunc(c.i), state.tick + k * 3]);
  }
  if (list.length > MOST_SPAWNED) list.splice(0, list.length - MOST_SPAWNED);
  say(player, `SPAWNED ${n}`);
}

export function hoverCommand(state, player, c) {
  if (typeof c.type !== 'string' || !c.type.startsWith('hover')) return false;
  if (state.school) return true;
  const hover = (player.hover ??= { on: false, zoom: NORMAL_ZOOM, size: NORMAL_SIZE, speed: NORMAL_SPEED });
  hover.zoom ??= NORMAL_ZOOM; // (saved before there was zoom)
  if (c.type === 'hover') {
    hover.on = !hover.on;
    if (!hover.on) {
      Object.assign(hover, { zoom: NORMAL_ZOOM, size: NORMAL_SIZE, speed: NORMAL_SPEED });
      settle(state, player);
    }
    say(player, hover.on ? 'HOVERMODE ON' : 'HOVERMODE OFF');
    return true;
  }
  if (!hover.on) return true;
  if (c.type === 'hoverHeaven') { heaven(state, player); return true; }
  if (c.type === 'hoverStep') { // on your own two feet for it, and hovering again when it is done
    if (player.id !== 1 || state.auto) return true;
    hover.on = false;
    settle(state, player);
    if (skipStep(state)) state.auto.skip.hover = true;
    else hover.on = true;
    return true;
  }
  const step = (value, d, list) => Math.max(0, Math.min(list.length - 1, value + Math.sign(d)));
  if (c.type === 'hoverZoom') hover.zoom = step(hover.zoom, c.d, ZOOMS);
  else if (c.type === 'hoverSize') hover.size = step(hover.size, c.d, SIZES);
  else if (c.type === 'hoverSpeed') hover.speed = step(hover.speed, c.d, SPEEDS);
  else if (c.type === 'hoverReset') Object.assign(hover, { zoom: NORMAL_ZOOM, size: NORMAL_SIZE, speed: NORMAL_SPEED });
  else if (c.type === 'hoverGive') give(state, player, c.item);
  else if (c.type === 'hoverVisit') visit(state, c.planet);
  else if (c.type === 'hoverSkyCity') skyCity(state, player);
  else if (c.type === 'hoverCity') toCity(state, player, c.city);
  else if (c.type === 'hoverSpawn') spawn(state, player, c);
  else if (c.type === 'hoverSpawnClear') { delete state.spawned?.[state.landed]; delete state.good?.life?.[state.landed]; say(player, 'ALL ANIMALS REMOVED'); }
  else if (c.type === 'hoverBoss') boss(state, player, c.boss ?? 'puppet', c.at);
  else if (c.type === 'hoverEverything') everything(state, player);
  else if (c.type === 'hoverComplete' && PLANETS.includes(c.planet) && !state.progress.done.includes(c.planet)) {
    state.progress.done.push(c.planet);
    say(player, `${c.planet.toUpperCase()} MARKED COMPLETE`);
  }
  return true;
}
