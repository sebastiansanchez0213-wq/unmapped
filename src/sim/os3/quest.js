// THE FIVE BELLS. Osseon is the body of a sleeping giant, and five cities each keep a bell that sings it to sleep.
// The bells have stopped, and the giant is waking. Five acts, one to a city; each ends with its bell rung.

import * as M from './map.js';
import * as Boss from './boss.js';
import * as Rays from './rays.js';
import * as R from './roam.js';
import { CURRENCY } from './data.js';

export const HORN = 150, PRICE = 15;
export const GOODS = {
  glass: { name: 'SOUL GLASS', col: [190, 160, 255] }, ember: { name: 'SOUL EMBER', col: [255, 140, 60] }, cap: { name: 'SOUL CAP', col: [200, 100, 170] },
};
const KINDS = Object.keys(GOODS);
export const ACTS = ['ACT 1: THE SILENT BELL', 'ACT 2: UNDER THE TIDE', 'ACT 3: THE DARK PIERS', 'ACT 4: THE SWALLOWED BELL', 'ACT 5: THE WAKING ONE'];

/** The nearest place to (x, y) you can stand. */
function free(x, y) {
  for (let r = 0; r < 900; r += 30) for (let a = 0; a < 6.28; a += r ? 30 / r : 7) {
    const px = Math.round(x + Math.cos(a) * r), py = Math.round(y + Math.sin(a) * r);
    if ([[0, 0], [24, 0], [-24, 0], [0, 24], [0, -24]].every(([dx, dy]) => !M.blocked(px + dx, py + dy, () => true, false))) return { x: px, y: py };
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
  const parts = {
    shard: [[salt.x, salt.y - 3300], [salt.x - 4100, salt.y + 500], [salt.x + 700, salt.y + 3350]].map(([x, y], i) => ({ id: `shard${i}`, x, y })),
    lamp: [17, 21, 25, 29].map((n, i) => { const r = M.PIERS[n]; return { id: `lamp${i}`, x: Math.round((r.x0 + r.x1) / 2), y: Math.round((r.y0 + r.y1) / 2) }; }),
    key: [[-3950, 200], [3950, -300], [300, 3150]].map(([dx, dy], i) => ({ id: `key${i}`, ...free(marrow.x + dx, marrow.y + dy) })),
  };
  const lair = free(cinder.x + 4100, cinder.y + 900);
  return (built = { people, nodes, bells, parts, lair });
}

export function ensure(ws) {
  ws.bag ??= {}; ws.picked ??= {}; ws.sifted ??= 0; ws.mount ??= false; ws.flags ??= {};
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
const found = (ws, kind) => places().parts[kind].filter(q => ws.flags?.[q.id]).length;
const closest = (list, p) => list.slice().sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];

// ---- the story, in order ----
const talk = (id, act, who, text, lines) => ({ id, act, kind: 'talk', who, text, lines, done: ws => !!ws.flags[id], at: () => spot(person(who)) });
const bell = (id, act, town, text, lines) => ({ id, act, kind: 'bell', town, text, lines, done: ws => !!ws.flags[id], at: () => spot(places().bells[town]) });
const gather = (id, act, part, text, lines) => ({ id, act, kind: 'gather', part, lines, text: ws => `${text} (${found(ws, part)}/${places().parts[part].length})`,
  done: ws => found(ws, part) === places().parts[part].length,
  at: (ws, p) => spot(closest(places().parts[part].filter(q => !ws.flags[q.id]), p) ?? places().parts[part][0]) });

export const STORY = [
  { id: 'sift', act: 0, kind: 'sift', text: ws => `SIFT THE MOUNDS ROUND GLOAMHOLD (${held(ws)} HELD)`, done: (ws, o) => !!(ws.horn || seaOpen(ws) || coins(ws, o) + held(ws) * PRICE >= HORN),
    at: (ws, p) => spot(closest(places().nodes.filter(n => grown(ws, n)), p) ?? places().nodes[0]) },
  { id: 'horn', act: 0, kind: 'talk', who: 'ashwright', text: 'SELL TO THE ASHWRIGHT AND BUY THE GRAVE HORN', done: ws => !!(ws.horn || seaOpen(ws)), at: () => spot(person('ashwright')) },
  { id: 'maw', act: 0, kind: 'ring', text: 'SOUND THE HORN AT THE BONE RING AND KILL THE SOULMAW', done: ws => seaOpen(ws), at: () => M.ARENA_AT },
  bell('bell1', 0, 'gloamhold', 'RING THE BELL OF GLOAMHOLD', ['THE SOULMAW HAD SWALLOWED THE CLAPPER. YOU HANG IT BACK, AND THE BELL OF GLOAMHOLD SINGS.',
    'Far below you something enormous sighs. ONE BELL OF FIVE. The sea has gone calm: Saltmere is next.']),
  { id: 'tame', act: 1, kind: 'tame', text: 'TAME A RAY ON THE BEACH (E, THEN E TO RIDE)', done: ws => !!ws.mount,
    at: ws => { const r = Rays.nearest(ws, M.TOWNS[1].x, M.OCEAN.y - M.OCEAN.ry - 200); return r ? [r.x, r.y] : spot(person('ferry')); } },
  talk('sula', 1, 'sula', 'RIDE TO SALTMERE AND FIND TIDEMOTHER SULA', ['SULA: A dry-walker, on a ray. So the Soulmaw is dead.', 'SULA: Our bell broke in three the night the giant stirred. The pieces lie out in the sea. Bring them up.']),
  gather('shards', 1, 'shard', 'DIVE FOR THE THREE PIECES OF THE BELL', ['THE THIRD PIECE COMES UP DRIPPING. The three knit together in your hands like bone healing.']),
  bell('bell2', 1, 'saltmere', 'RING THE BELL OF SALTMERE', ['THE BELL OF SALTMERE SINGS ACROSS THE WATER. TWO OF FIVE.', 'SULA: Brinehollow lies east over the sea. Their lamps have gone dark. Go.']),
  talk('murk', 2, 'murk', 'RIDE EAST TO BRINEHOLLOW AND FIND CAPTAIN MURK', ['MURK: Four pier lamps, all out. Nobody here will touch the bell rope in the dark.', 'MURK: Light every one. End of each pier.']),
  gather('lamps', 2, 'lamp', 'LIGHT THE FOUR PIER LAMPS', ['THE LAST LAMP CATCHES. All of Brinehollow comes out onto the boards to look.']),
  bell('bell3', 2, 'brinehollow', 'RING THE BELL OF BRINEHOLLOW', ['THE BELL OF BRINEHOLLOW SINGS. THREE OF FIVE.', 'MURK: West, inland, is Cinderwell. Something ate their bell. Whole.']),
  talk('kettle', 3, 'kettle', 'GO TO CINDERWELL AND FIND OLD KETTLE', ['KETTLE: It came up through the square, opened its mouth, and the bell was gone.', 'KETTLE: The SAND GULLET. It nests east of town. Cut our bell out of it.']),
  { id: 'gullet', act: 3, kind: 'gullet', text: 'KILL THE SAND GULLET EAST OF CINDERWELL', done: ws => !!ws.flags.gullet, at: () => spot(places().lair) },
  bell('bell4', 3, 'cinderwell', 'HANG THE BELL IN CINDERWELL AND RING IT', ['THE BELL OF CINDERWELL SINGS. FOUR OF FIVE. The ground shudders: the giant is fighting sleep.', 'KETTLE: The last is in Marrowgate, the bone city, far to the east. Hurry.']),
  talk('regent', 4, 'regent', 'GO TO MARROWGATE AND FIND THE BONE REGENT', ['REGENT: Our bell is locked in its own tower. Three rib keys, buried with the three who held them.', 'REGENT: Dig them up. They will forgive you. Probably.']),
  gather('keys', 4, 'key', 'DIG UP THE THREE RIB KEYS OUTSIDE THE WALLS', ['THREE KEYS. They hum against each other.']),
  bell('bell5', 4, 'marrowgate', 'UNLOCK THE LAST BELL AND RING IT', ['ALL FIVE BELLS SING TOGETHER.', 'REGENT: It is not enough. The giant has woken a part of itself to stop you. Back to the RING OF BONES!']),
  { id: 'waker', act: 4, kind: 'ring', text: 'FACE THE WAKING ONE AT THE RING OF BONES', done: ws => !!ws.flags.waker, at: () => M.ARENA_AT },
];

/** What you are on now, or null once it is all done. */
export const current = (ws, o) => { ensure(ws); return STORY.find(s => !s.done(ws, o)) ?? null; };
export const finalReady = ws => current(ws)?.id === 'waker';
const words = (s, ws) => (typeof s.text === 'function' ? s.text(ws) : s.text);
export const goalText = (ws, o) => { const s = current(ws, o); return s ? words(s, ws) : 'THE GIANT SLEEPS'; };

/** What E would do here, if anything. */
export function reach(ws, p) {
  const { people, nodes, bells, parts } = places(), near = (q, r) => Math.hypot(p.x - q.x, p.y - q.y) < r, s = current(ws);
  if (s?.kind === 'bell' && near(bells[s.town], 90)) return { what: 'bell', id: s.id, ...bells[s.town] };
  if (s?.kind === 'gather') { const q = parts[s.part].find(q => !ws.flags[q.id] && near(q, 130)); if (q) return { what: 'part', id: q.id, x: q.x, y: q.y }; }
  const who = people.find(q => near(q, 75));
  if (who) return { what: 'person', id: who.id, x: who.x, y: who.y };
  const n = nodes.find(q => near(q, 60) && grown(ws, q));
  return n ? { what: 'node', id: n.id, x: n.x, y: n.y } : null;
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
  if (s?.kind === 'talk' && s.who === id && s.lines) { ws.flags[s.id] = true; return tell(ws, p, ...s.lines); }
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
    ws.flags[t.id] = true;
    if (s.done(ws)) { o.glint += 40; return tell(ws, p, ...s.lines); }
    return say(p, words(s, ws));
  }
  if (t.what === 'bell') {
    ws.flags[s.id] = true;
    o.glint += 60;
    o.salve += 1;
    R.healFull(o, p);
    ws.rung = ws.clock;
    return tell(ws, p, ...s.lines);
  }
}

/** The story's own giant waits in its lair until you come for it. */
export function tick(ws, p) {
  if (current(ws)?.id !== 'gullet') return;
  const { lair } = places();
  if (Math.hypot(p.x - lair.x, p.y - lair.y) < 800 && !ws.mobs.some(m => m.quest)) { R.add(ws, 'gullet', lair.x, lair.y); ws.mobs.at(-1).quest = true; }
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
  else if (s.kind === 'gather') for (const q of places().parts[s.part]) ws.flags[q.id] = true;
  else ws.flags[s.id] = true;
}

/** This act's steps, as [text, done, [x, y]], under its name. */
export function steps(ws, o, p) {
  const s = current(ws, o);
  if (!s) return [['THE GIANT SLEEPS. OSSEON IS COMPLETE', true, null]];
  const me = p ?? { x: M.TOWNS[0].x, y: M.TOWNS[0].y };
  return [[ACTS[s.act], false, null], ...STORY.filter(q => q.act === s.act).map(q => [words(q, ws), q.done(ws, o), q === s ? q.at(ws, me) : null])];
}
