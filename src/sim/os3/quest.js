// THE FIVE BELLS. Osseon is the body of a sleeping giant, and five cities each keep a bell that sings it to sleep.
// The bells have stopped, and the giant is waking. The quests themselves are in chapters.js; this makes them work.

import * as M from './map.js';
import * as Boss from './boss.js';
import * as Rays from './rays.js';
import * as R from './roam.js';
import { CURRENCY } from './data.js';
import { STORY as CHAPTERS, ACTS } from './chapters.js';

export { ACTS };

export const HORN = 150, PRICE = 15;
export const GOODS = {
  glass: { name: 'SOUL GLASS', col: [190, 160, 255] }, ember: { name: 'SOUL EMBER', col: [255, 140, 60] }, cap: { name: 'SOUL CAP', col: [200, 100, 170] },
};
const KINDS = Object.keys(GOODS);
/** The nearest place to (x, y) you can stand. */
function free(x, y) {
  for (let r = 0; r < 900; r += 30) for (let a = 0; a < 6.28; a += r ? 30 / r : 7) {
    const px = Math.round(x + Math.cos(a) * r), py = Math.round(y + Math.sin(a) * r);
    if ([[0, 0], [24, 0], [-24, 0], [0, 24], [0, -24]].every(([dx, dy]) => !M.blocked(px + dx, py + dy, () => true, M.lagoon(px + dx, py + dy)))) return { x: px, y: py };
  }
  return { x: Math.round(x), y: Math.round(y) };
}

let built = null;
/** Where everybody and everything is (worked out the first time it is asked for). */
export function places() {
  if (built) return built;
  const [glo, salt, brine, cinder, marrow] = M.TOWNS, hut = M.OUTPOSTS.find(h => h.name === 'THE DRY HUT');
  const who = (id, name, tone, x, y) => ({ id, name, tone, ...free(x, y) });
  const people = [
    who('ashwright', 'THE ASHWRIGHT', 4, glo.x + 190, glo.y + 130),
    who('ferry', 'FERRY KEEPER ODA', 9, hut.x + 150, hut.y + 40),
    who('sula', 'TIDEMOTHER SULA', 7, salt.x + 160, salt.y + 110),
    who('murk', 'CAPTAIN MURK', 2, brine.x + 160, brine.y + 110),
    who('kettle', 'OLD KETTLE', 11, cinder.x + 190, cinder.y + 130),
    who('regent', 'THE BONE REGENT', 3, marrow.x + 190, marrow.y + 130),
  ];
  const nodes = [];
  for (let i = 0; i < 24; i++) {
    const a = i * 0.83, r = 420 + (i * 397) % 1900;
    nodes.push({ id: `s${i}`, ...free(glo.x + Math.cos(a) * r, glo.y + Math.sin(a) * r * 0.8) });
  }
  const bells = Object.fromEntries(M.TOWNS.map(t => [t.id, free(t.x - 190, t.y + 60)]));
  return (built = { people, nodes, bells });
}

export function ensure(ws) {
  ws.n ??= {}; ws.bag ??= {}; ws.picked ??= {}; ws.sifted ??= 0; ws.mount ??= false; ws.flags ??= {};
  if (ws.slain || ws.reached || ws.checkedIn) ws.sea = true;
}
const REGROW = 4500;
export const grown = (ws, n) => !(ws.clock - (ws.picked?.[n.id] ?? -REGROW) < REGROW);
/** Is the sea calm enough to ride? */
export const seaOpen = ws => !!(ws.sea || ws.slain);

const say = (p, text) => { p.notice = text; p.noticeId++; };
/** Somebody speaks: in a box for you to read, or as subtitles when the bot is playing. */
const tell = (ws, p, ...lines) => { if (ws.bot) ws.bot.lines = lines; else p.talk = { n: (p.talk?.n ?? 0) + 1, lines }; };
const held = ws => KINDS.reduce((n, k) => n + (ws.bag?.[k] ?? 0), 0);
const coins = (ws, o) => o?.glint ?? ws.glint ?? 0;
const person = id => places().people.find(q => q.id === id);
const spot = q => [q.x, q.y];
const closest = (list, p) => list.slice().sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];

// ---- where each quest happens ----
const LABEL = { lantern: 'LIGHT IT (E)', net: 'MEND (E)', cargo: 'HAUL IT UP (E)', lamp: 'LIGHT IT (E)', shard: 'BELL PIECE (E)', ore: 'DIG (E)', page: 'PICK UP (E)', key: 'DIG (E)' };
export const STONES = ['RED', 'GOLD', 'GREEN', 'BLUE'];
/** The song, as the stones to strike in order. */
export const tune = q => Array.from({ length: q.n }, (_, i) => (i * i * 3 + i * 5 + q.n) % 4);
const frac = v => v - Math.floor(v);
const spotCache = new Map();
/** Every spot a quest uses. */
export function spotsOf(q) {
  let list = spotCache.get(q.id);
  if (list) return list;
  const c = M.TOWNS[q.act], seed = [...q.id].reduce((n, ch) => n + ch.charCodeAt(0), 0);
  const around = (n, spread) => Array.from({ length: n }, (_, i) => {
    const a = seed + i * 2.4, r = spread * (0.3 + 0.7 * frac(i * 0.618 + seed * 0.13));
    return free(c.x + Math.cos(a) * r * 1.3, c.y + Math.sin(a) * r);
  });
  const atSea = n => Array.from({ length: n }, (_, i) => { // out on open water, all the way round the town
    const a = i / n * 6.283 + (seed % 7);
    return { x: Math.round(c.x + Math.cos(a) * (4150 + (i % 3) * 180)), y: Math.round(c.y + Math.sin(a) * (3250 + (i % 3) * 140)) };
  });
  if (q.id === 'shards') list = [[c.x, c.y - 3300], [c.x - 4100, c.y + 500], [c.x + 700, c.y + 3350]].map(([x, y]) => ({ x, y }));
  else if (q.id === 'lamps') list = [17, 21, 25, 29].map(n => { const r = M.PIERS[n]; return { x: Math.round((r.x0 + r.x1) / 2), y: Math.round((r.y0 + r.y1) / 2) }; });
  else if (q.id === 'keys') list = [[-3950, 200], [3950, -300], [300, 3150]].map(([dx, dy]) => free(c.x + dx, c.y + dy));
  else if (q.id === 'cargo' || q.kind === 'race') list = atSea(q.n);
  else if (q.kind === 'chimes') { const b = places().bells[c.id]; list = [[-170, -90], [170, -90], [-170, 130], [170, 130]].map(([dx, dy]) => free(b.x + dx, b.y + dy)); }
  else list = around(q.n, c.water ? Math.min(q.spread, 2400) : q.spread);
  spotCache.set(q.id, list);
  return list;
}
const zones = new Map();
/** Where a fight takes place. */
export function zoneOf(q) {
  let z = zones.get(q.id);
  if (z) return z;
  const town = M.TOWNS[q.act];
  if (q.where === 'bell') z = places().bells[town.id];
  else if (q.where.startsWith('pier')) { const r = M.PIERS[(q.act === 2 ? 16 : 0) + Number(q.where.slice(4)) * 2 + 1]; z = { x: Math.round((r.x0 + r.x1) / 2), y: Math.round((r.y0 + r.y1) / 2) }; }
  else { const [dx, dy] = q.id === 'gullet' ? [4100, 900] : [[-4300, -600], [1200, 3600], [4400, 700], [-900, -3500]][Number(q.where.slice(3))]; z = free(town.x + dx, town.y + dy); }
  zones.set(q.id, z);
  return z;
}

const count = (ws, q) => (q.kind === 'gather' ? spotsOf(q).filter((_, i) => ws.flags?.[`${q.id}.${i}`]).length : ws.n?.[q.id] ?? 0);

/** One quest, with what it needs to be asked: is it done, what does it say, where to go. */
function ready(q) {
  const done = q.id === 'sift' ? (ws, o) => !!(ws.horn || seaOpen(ws) || coins(ws, o) + held(ws) * PRICE >= HORN)
    : q.id === 'horn' ? ws => !!(ws.horn || seaOpen(ws))
      : q.id === 'maw' ? ws => seaOpen(ws)
        : q.id === 'tame' ? ws => !!ws.mount
          : ws => !!ws.flags[q.id];
  const text = ws => {
    if (q.id === 'sift') return `${q.text} (${held(ws)} HELD)`;
    if (q.kind === 'chimes') { const k = count(ws, q); return k ? `${q.text} (${k}/${q.n})` : `STRIKE IN ORDER: ${tune(q).map(s => STONES[s]).join(' ')}`; }
    return q.n > 1 ? `${q.text} (${count(ws, q)}/${q.n})` : q.text;
  };
  const at = (ws, p) => {
    if (q.id === 'sift') return spot(closest(places().nodes.filter(n => grown(ws, n)), p) ?? places().nodes[0]);
    if (q.kind === 'talk') return spot(person(q.who));
    if (q.kind === 'bell') return spot(places().bells[q.town]);
    if (q.kind === 'ring') return M.ARENA_AT;
    if (q.kind === 'tame') { const r = Rays.nearest(ws, M.TOWNS[1].x, M.OCEAN.y - M.OCEAN.ry - 200); return r ? [r.x, r.y] : spot(person('ferry')); }
    if (q.kind === 'hunt') return spot(ws.mobs?.find(m => m.quest === q.id && m.s !== 'die') ?? zoneOf(q));
    if (q.kind === 'gather') return spot(closest(spotsOf(q).filter((_, i) => !ws.flags[`${q.id}.${i}`]), p) ?? spotsOf(q)[0]);
    if (q.kind === 'chimes') return spot(spotsOf(q)[tune(q)[count(ws, q)] ?? 0]);
    return spot(spotsOf(q)[count(ws, q)] ?? spotsOf(q)[0]);
  };
  return { ...q, done, text, at };
}
export const STORY = CHAPTERS.map(ready);
/** What you are on now, or null once it is all done. */
export const current = (ws, o) => { ensure(ws); return exploring(ws) ? null : STORY.find(s => !s.done(ws, o)) ?? null; };
/** For now Osseon is just for looking round: the story only runs for the bot you can watch. */
export const exploring = ws => !ws.bot;
export const finalReady = ws => current(ws)?.id === 'waker';
export const badges = ws => STORY.filter(s => s.kind === 'bell' && ws.flags?.[s.id]).length;

/** What E would do here, if anything. */
export function reach(ws, p) {
  if (exploring(ws)) return null;
  const { people, nodes, bells } = places(), near = (q, r) => Math.hypot(p.x - q.x, p.y - q.y) < r, s = current(ws);
  if (s?.kind === 'bell' && near(bells[s.town], 90)) return { what: 'bell', id: s.id, ...bells[s.town] };
  if (s && ['gather', 'deliver', 'chimes'].includes(s.kind)) {
    const list = spotsOf(s), i = list.findIndex((q, i) => near(q, s.kind === 'chimes' ? 80 : 130) && (s.kind === 'gather' ? !ws.flags[`${s.id}.${i}`] : s.kind === 'deliver' ? i === count(ws, s) : true));
    if (i >= 0) return { what: 'part', id: i, x: list[i].x, y: list[i].y };
  }
  const who = people.find(q => near(q, 75));
  if (who) return { what: 'person', id: who.id, x: who.x, y: who.y };
  const n = nodes.find(q => near(q, 60) && grown(ws, q));
  return n ? { what: 'node', id: n.id, x: n.x, y: n.y } : null;
}

/** What the story wants shown on the ground just now. */
export function markers(ws) {
  const s = ws.flags ? current(ws) : null;
  if (!s || !['gather', 'deliver', 'chimes', 'race'].includes(s.kind)) return [];
  const k = count(ws, s);
  return spotsOf(s).map((q, i) => ({ ...q, i, id: `${s.id}.${i}`, look: s.kind === 'chimes' ? 'stone' : s.kind === 'race' ? 'gate' : s.look,
    label: s.kind === 'chimes' ? `${STONES[i]} (E)` : s.kind === 'deliver' ? `${s.names[i]} (E)` : s.kind === 'race' ? `GATE ${i + 1}` : LABEL[s.look] }))
    .filter(m => (s.kind === 'gather' ? !ws.flags[m.id] : s.kind === 'chimes' || (m.i >= k && m.i < k + 2)));
}

/** A quest is over: the reward, and whatever there is to be said. */
function finish(ws, o, p, q) {
  ws.flags[q.id] = true;
  o.glint += 40 + q.act * 15;
  R.reward(o, p, 40 + q.act * 20);
  if (q.lines?.length) tell(ws, p, ...q.lines);
  else say(p, 'QUEST COMPLETE');
}
const CHAT = {
  ferry: ws => (seaOpen(ws) ? 'ODA: Flat calm. Rays lie about this beach, brown as the dirt. E to tame one, E again to ride.' : 'ODA: Look at that sea boil. It will not calm while the SOULMAW lives.'),
  sula: () => 'SULA: Hush. In Saltmere we speak no louder than the water.',
  murk: () => 'MURK: Mind the planks. Some of them are only pretending.',
  kettle: () => 'KETTLE: Sit a while. Nothing in Cinderwell has been in a hurry since before you were born.',
  regent: () => 'REGENT: Every wall here was somebody. Be polite to them.',
};

function speak(ws, o, p, id) {
  const s = current(ws, o);
  if (s?.kind === 'talk' && s.who === id && s.lines) return finish(ws, o, p, s);
  if (id !== 'ashwright') return tell(ws, p, CHAT[id](ws));
  const sold = held(ws);
  for (const k of KINDS) ws.bag[k] = 0;
  o.glint += sold * PRICE;
  const got = sold ? [`ASHWRIGHT: I will take all that. +${sold * PRICE} ${CURRENCY}.`] : [];
  if (seaOpen(ws)) return tell(ws, p, ...got, 'ASHWRIGHT: Five bells, five cities. My mother used to say if they ever stopped, run.');
  if (ws.horn) return tell(ws, p, ...got, 'ASHWRIGHT: Sound that horn in the ring of bones. And stand back.');
  if (o.glint < HORN) return tell(ws, p, ...got, `ASHWRIGHT: The GRAVE HORN costs ${HORN} ${CURRENCY}. You have ${o.glint}.`, 'Sift the mounds round town and bring me what you find.');
  o.glint -= HORN;
  ws.horn = true;
  return tell(ws, p, ...got, 'ASHWRIGHT: Our bell went quiet when the SOULMAW swallowed its clapper. Here: the GRAVE HORN.', 'ASHWRIGHT: Sound it in the ring of bones and the thing comes up. Kill it.');
}

export function use(state, ws, o, p, t) {
  ensure(ws);
  if (t.what === 'person') return speak(ws, o, p, t.id);
  if (t.what === 'node') {
    ws.picked[t.id] = ws.clock;
    const kind = KINDS[(ws.sifted++ * 2 + 1) % KINDS.length];
    ws.bag[kind] = (ws.bag[kind] ?? 0) + 1;
    return say(p, `YOU SIFT THE SAND... ${GOODS[kind].name}! (YOU ARE CARRYING ${held(ws)})`);
  }
  const s = current(ws, o);
  if (!s) return;
  if (t.what === 'part') {
    ws.n ??= {};
    if (s.kind === 'gather') {
      ws.flags[`${s.id}.${t.id}`] = true;
      return count(ws, s) >= s.n ? finish(ws, o, p, s) : say(p, s.text(ws));
    }
    if (s.kind === 'chimes') {
      const k = count(ws, s), right = tune(s)[k] === t.id;
      ws.n[s.id] = right ? k + 1 : 0;
      if (ws.n[s.id] >= s.n) return finish(ws, o, p, s);
      return say(p, right ? `${STONES[t.id]}... (${k + 1}/${s.n})` : 'A SOUR NOTE. FROM THE TOP AGAIN');
    }
    ws.n[s.id] = count(ws, s) + 1;
    return ws.n[s.id] >= s.n ? finish(ws, o, p, s) : say(p, `${s.names[t.id]}: THANK YOU. (${ws.n[s.id]}/${s.n})`);
  }
  if (t.what === 'bell') {
    ws.flags[s.id] = true;
    o.glint += 60;
    o.salve += 1;
    R.healFull(o, p);
    ws.rung = ws.clock;
    return tell(ws, p, ...s.lines, `YOU HAVE ${badges(ws)} OF 5 BADGES.`);
  }
}

/** Fights start when you get there; race gates count as you pass through them. */
export function tick(ws, p, o) {
  const s = current(ws, o);
  if (!s) return;
  if (s.kind === 'race') {
    const k = count(ws, s), q = spotsOf(s)[k];
    if (k && ws.clock - ws.raceFrom > s.secs * 50) { ws.n[s.id] = 0; say(p, 'TOO SLOW! BACK TO THE FIRST GATE'); }
    else if (q && Math.hypot(p.x - q.x, p.y - q.y) < 150) {
      if (!k) ws.raceFrom = ws.clock;
      ws.n[s.id] = k + 1;
      if (k + 1 >= s.n) finish(ws, o, p, s);
      else say(p, `GATE ${k + 1}/${s.n}   ${Math.max(0, Math.round(s.secs - (ws.clock - ws.raceFrom) / 50))} SECONDS LEFT`);
    }
  }
  if (s.kind !== 'hunt') return;
  if (count(ws, s) >= s.n) return finish(ws, o, p, s);
  const z = zoneOf(s);
  if (Math.hypot(p.x - z.x, p.y - z.y) > 650 || ws.mobs.some(m => m.quest === s.id)) return;
  for (let i = 0; i < Math.min(s.pack, s.n - count(ws, s)); i++) {
    const a = i * 2.1 + count(ws, s), kind = s.foe === 'hush' && i % 3 === 2 ? 'caster' : s.foe;
    R.add(ws, kind, z.x + Math.cos(a) * 190, z.y + Math.sin(a) * 130);
    Object.assign(ws.mobs.at(-1), { quest: s.id, tier: Math.min(3, s.act), s: 'stalk' }, s.name ? { name: s.name, hp: s.hp * 40, max: s.hp * 40 } : null);
  }
}
export function ring(state, ws, p) {
  if (finalReady(ws)) { ws.final = true; ws.slain = false; return Boss.start(state, ws, p); }
  if (!ws.horn) return tell(ws, p, 'A ring of old bones, half sunk in the sand. Something huge sleeps under it. It would take a very particular noise to wake it.');
  return Boss.start(state, ws, p);
}

/** The Waking One is dead: the giant sleeps, and Osseon is done. */
export function finale(state, ws, out) {
  if (!ws.final || !ws.slain || ws.flags?.waker) return;
  ensure(ws);
  ws.flags.waker = true;
  ws.finale = ws.clock;
  if (!state.progress.done.includes('Osseon')) state.progress.done.push('Osseon');
  for (const p of out) tell(ws, p, 'THE WAKING ONE FOLDS BACK INTO THE SAND. FIVE BELLS RING. The giant that is Osseon rolls over, and sleeps.', 'OSSEON IS COMPLETE.');
}

/** Finish the step you are on (the admin page). */
export function skip(ws, o) {
  const s = current(ws, o);
  if (!s) return;
  if (s.id === 'sift' || s.id === 'horn') ws.horn = true;
  else if (s.id === 'maw') ws.slain = ws.sea = true;
  else if (s.id === 'tame') ws.mount = true;
  else ws.flags[s.id] = true;
  ws.mobs = (ws.mobs ?? []).filter(m => !m.quest);
}

/** For the notepad: the town, your badges, the quest you are on and what comes after. */
export function steps(ws, o, p) {
  if (exploring(ws)) return [['LOOK ROUND THE CITIES. PRESS M AND CLICK ONE TO GO THERE', false, null]];
  const s = current(ws, o);
  if (!s) return [['THE GIANT SLEEPS. OSSEON IS COMPLETE', true, null]];
  const me = p ?? { x: M.TOWNS[0].x, y: M.TOWNS[0].y };
  const here = STORY.filter(q => q.act === s.act), i = here.indexOf(s);
  return [[ACTS[s.act].split(',')[0], false, null], [`BADGES ${badges(ws)}/5    QUEST ${i + 1}/${here.length}`, false, null],
    ...here.slice(Math.max(0, i - 1), i + 3).map(q => [q.text(ws), q.done(ws, o), q === s ? q.at(ws, me) : null])];
}