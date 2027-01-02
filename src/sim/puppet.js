// THE PUPPET MASTER (web only): the last fight in Empyrean, on the great stage. The god of the universe is an actor's
// mask split between happy and sad, purple, under a great top hat, whose body comes out from between the curtains. His two
// helpers are the theatre's beige masks, MIRTH (comedy) and WOE (tragedy): each has four tentacles that grab you and
// hold you. First you break them, by dropping sandbags on them. Then he steps out of the curtains to kill you himself,
// and drop by drop throws you back to the world
// where you met an old boss, to beat it again: the Pause, the Shokking, the Soulmaw, the Bug,
// Captain Inkbeard, with a duel against him between each few. After the last the curtains
// tear: cut his four strings, then strike him. On the boards he is a ghost on a tail. No drawing, no input; the state is plain data.
import * as King from './shokking.js';
import { DOOR } from './puppetcity.js';
import { nextRandom } from './rng.js';
import * as Pause from './pause.js';
import { mawFight, MIN_CYCLE, SHARDS } from './osseon.js';
import { RING } from './osseonmap.js';

export const ARENA = { x: 19200, y: 15000 }; // the middle of the screen while you fight
export const FLOOR = { x0: -440, x1: 440, y0: -90, y1: 270 }; // where you can stand, from the middle
const WIDE = { x0: -450, x1: 450, y0: -250, y1: 260 }; // the memories have the whole screen
export const MEMORIES = ['pause', 'shokking', 'maw', 'bug', 'inkbeard'];
export const CURTAIN = { x: DOOR[0], y: DOOR[1] }; // the door of the Grand Theatre, where you wake him
export const HEARTS = 3, STRING_BLOWS = 3, INTRO = 170; // (blows to break a string)
// The opening cutscene: first the worlds on their strings, then he comes down and takes your powers, then he looms.
export const PROLOGUE = 660, CINE = PROLOGUE + 540 + 420;
// The weakness: three sandbags hang over the stage. Pull the rope at a peg (E) and its bag comes down that line. It
// takes a moment to fall, so pull before whoever you want is under it. A bag is hauled up again after a while.
export const PEGS = [-280, 0, 280], PEG_Y = 200, HANG_Y = -250, FALL = 24, BAG_HIT = 55, RELOAD = 220;
export const HELPER_HP = 3;// The acts, in order. `kind` says what is on the stage; for a duel, `set` is which of his own attacks he uses.
const LEAD = 'WHEN HE COMES CLOSE, HIT HIM (E)';
export const PHASES = [
  { kind: 'troupe', name: 'MIRTH AND WOE', hp: HELPER_HP * 2, line: 'The curtain stirs. Meet my helpers. They love to hold things.', hint: 'GET CLOSE TO A MASK AND HIT IT (E)' },
  { kind: 'duel', set: 0, name: 'THE PUPPET MASTER STEPS OUT', hp: 3, line: 'You broke them. Very well. I will end you MYSELF.', hint: LEAD },
  { kind: 'pause', name: 'BACK ON TEMPUS: THE PAUSE', hp: 3, line: 'Remember the day time stopped?', hint: '' },
  { kind: 'shokking', name: 'BACK ON FLESHENG: THE SHOKKING', hp: 3, line: 'Remember what swam in the blood?', hint: '' },
  { kind: 'duel', set: 1, name: 'THE PUPPET MASTER', hp: 3, line: 'You beat it twice. Can you beat me?', hint: LEAD },
  { kind: 'maw', name: 'BACK ON OSSEON: THE SOULMAW', hp: 3, line: 'Remember what hunted under the bones?', hint: '' },
  { kind: 'duel', set: 2, name: 'THE PUPPET MASTER', hp: 3, line: 'No little doll walks off my stage.', hint: LEAD },
  { kind: 'bug', name: 'BACK ON CIRCUITRA: THE BUG', hp: 1, line: 'Remember what was eating the machine?', hint: '' },
  { kind: 'inkbeard', name: 'BACK ON THE ACID SEA: CAPTAIN INKBEARD', hp: 3, line: 'Remember the captain who would not drown?', hint: '' },
  { kind: 'finale', name: 'THE PUPPET MASTER', hp: 5, line: 'No more memories. Now YOU dance.', hint: 'HIT THE FOUR STRINGS (E)' },
];export const MASK = { x: 0, y: -150 }; // where his face comes out of the curtains, from the middle
export const MOUTH = 48; // its mouth, from there
export const kind = b => PHASES[b.phase].kind;
export const HELPERS = ['MIRTH', 'WOE'];
export const HOLD = 170; // how long a tentacle holds you if you do not struggle
const SQUEEZE = 80, STRUGGLE = 16; // held this long costs a heart; each press of E takes this much off the hold
const LASH = 8, OUT = 14, BACK = 18; // a tentacle shoots out, stays, and draws back
export const STRINGS = [[-380, -40], [380, -40], [-300, 220], [300, 220]];
const SPAWN = [0, 210];
const FINALE = PHASES.length - 1;

const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
export const at = ([x, y]) => ({ x: ARENA.x + x, y: ARENA.y + y });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export const fighting = ws => ws.puppet?.state === 'fight';
export const beaten = ws => ws.puppet?.state === 'beaten';
/** For someone in the fight, everything off the stage is wall. */
export function walled(x, y, ws) {
  const b = ws?.puppet, f = b && MEMORIES.includes(PHASES[b.phase]?.kind) ? WIDE : FLOOR;
  return x < ARENA.x + f.x0 || x > ARENA.x + f.x1 || y < ARENA.y + f.y0 || y > ARENA.y + f.y1;
}

function line(ws, text, ticks = 220) {
  Object.assign(ws.puppet, { line: text, lineT: ticks });
}

export function startPhase(ws, phase) {
  const b = ws.puppet;
  const act = PHASES[phase].kind;
  const intro = act === 'duel' ? 120 : INTRO;
  const roped = act === 'troupe' || act === 'duel';
  Object.assign(b, { bags: null, me: act === 'duel' ? { x: 0, y: MASK.y, s: 'enter', t: 0, tx: 0, ty: 0 } : null, phase, hp: PHASES[phase].hp, t: -intro, haz: [], open: 0, spot: [0, -20], burst: null, did: null, caught: null, cut: STRINGS.map(() => false), held: STRINGS.map(() => 0) });
  // the memories run the real fights: the Pause with a third of its clock already wound, the Soulmaw
  b.real = act === 'pause' ? Object.assign(Pause.spawn(ARENA.x, ARENA.y), { state: Pause.IDLE }) : null;
  b.wind = Pause.WIND_TOTAL / 3;
  b.maw = act === 'maw' ? { state: 'chase', t: 0, hits: 0, cycle: MIN_CYCLE - 900, mx: RING[0], my: RING[1] - 200, attack: null, last: null, step: 0, sx: 0, sy: 0 } : null;
  // the Shokking too is the real one, shut in on the stage: three cuts left in it
  b.shok = act === 'shokking' ? { box: [ARENA.x + FLOOR.x0 + 80, ARENA.x + FLOOR.x1 - 80, ARENA.y + FLOOR.y0 + 40, ARENA.y + FLOOR.y1 - 70], king: { state: 'rise', t: King.RISE - 40, x: ARENA.x, y: ARENA.y - 60, tx: ARENA.x, ty: ARENA.y, hits: King.HITS - 3, leaps: 0, todo: 0, turn: 0, cut: 0, mood: 0, young: [] } } : null;
  b.foe = HUNTS[act] ? { x: 0, y: -120, s: 'hunt', t: 0, n: 0, tx: 0, ty: -120, leap: null, alt: 0 } : null;
  b.helpers = act === 'troupe' ? HELPERS.map((name, h) => ({ ...hover(h, 0), walk: 0, hp: HELPER_HP, hurt: 0, tent: [0, 1, 2, 3].map(() => ({ s: 'rest', t: 0, x: 0, y: 0, who: null })) })) : null;
  Object.assign(b, { reach: 120, turn: 0, clock: 0, next: 40, n: 0 });
  line(ws, PHASES[phase].line, intro);
}

// ---- his helpers, MIRTH and WOE ----

/** Where a helper floats, from the middle: they sweep from one side of the stage to the other and back, crossing. */
export const hover = (h, walk) => ({
  x: Math.round((h ? 1 : -1) * 390 * Math.cos(walk * 0.0095)),
  y: Math.round((h ? -35 : -95) + Math.sin(walk * 0.019 + h * 3) * 22),
});/** Where a helper's tentacle i grows from. */
export const root = (helper, i) => ({ x: helper.x + [-25, -9, 9, 25][i], y: helper.y + [28, 40, 40, 28][i] });
/** Where its tip is now; at rest it only dangles (the drawing writhes it). */
export function tip(helper, i) {
  const a = helper.tent[i], from = root(helper, i);
  const f = a.s === 'lash' ? a.t / LASH : a.s === 'back' ? 1 - a.t / BACK : a.s === 'out' || a.s === 'hold' ? 1 : 0;
  return { x: from.x + (a.x - from.x) * f, y: from.y + (a.y - from.y) * f };
}
/** The tentacles about to strike or striking, as beams (for auto play). */
export function reaches(b) {
  return (b.helpers ?? []).flatMap(helper => helper.hp <= 0 ? [] : helper.tent.flatMap((a, i) => {
    if (!['aim', 'lash', 'out'].includes(a.s)) return [];
    const from = root(helper, i);
    return [{ k: 'beam', x1: from.x, y1: from.y, x2: a.x, y2: a.y, w: 28, warn: a.s === 'aim' ? a.t : 0 }];
  }));
}

const near = (from, to, x, y) => {
  const dx = to.x - from.x, dy = to.y - from.y;
  const u = Math.max(0, Math.min(1, ((x - from.x) * dx + (y - from.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - from.x - u * dx, y - from.y - u * dy);
};

function calm(b) {
  for (const helper of b.helpers ?? []) for (const a of helper.tent) Object.assign(a, { s: 'rest', t: 0, who: null });
}

/** Send one tentacle of helper h after a player, aiming past where they stand (lead throws it off to one side). */
function reach(b, h, player, warn, lead = 0) {
  const helper = b.helpers[h], free = [0, 1, 2, 3].filter(i => helper.tent[i].s === 'rest');
  if (!free.length) return;
  const i = free[b.turn % free.length];
  Object.assign(helper.tent[i], { s: 'aim', t: warn, lead, who: player.id });
  aimAt(helper, i, player);
}
function aimAt(helper, i, player) {
  const a = helper.tent[i], from = root(helper, i);
  const x = player.x - ARENA.x + a.lead, y = player.y - ARENA.y, d = Math.hypot(x - from.x, y - from.y) || 1;
  Object.assign(a, { x: x + (x - from.x) / d * 200, y: y + (y - from.y) / d * 200 });
}

/** One tick of MIRTH and WOE. True if their squeeze started the act again. */
function helpers(ws, cast) {
  const b = ws.puppet;
  if (!b.helpers) return false;
  b.clock++;
  const h = heat(b), warn = Math.max(22, Math.round(40 - h * 3));
  const living = [0, 1].filter(k => b.helpers[k].hp > 0);
  for (const helper of b.helpers) if (helper.hurt > 0) helper.hurt--;
  b.helpers.forEach((helper, k) => { // a helper stands still while it is grabbing, so that its aim means something
    if (helper.tent.every(a => a.s === 'rest' || a.s === 'hold')) helper.walk++;
    Object.assign(helper, hover(k, helper.walk));
  });
  if (--b.reach <= 0 && living.length) { // the next grab: the two by turns; one left alone keeps only its own turns
    b.reach = living.length > 1 ? 105 : 210;
    b.turn++;
    const after = cast[b.turn % cast.length], side = living[b.turn % living.length];
    reach(b, side, after, warn, 0);
  }
  for (const [k, helper] of b.helpers.entries()) {
    for (const [i, a] of helper.tent.entries()) {
      if (a.s === 'rest') continue;
      const player = cast.find(c => c.id === a.who);
      if (a.s === 'hold') {
        const grip = player?.puppet?.grip;
        if (!grip || grip.h !== k || grip.i !== i) { Object.assign(a, { s: 'back', t: 0 }); continue; }
        grip.t--;
        player.frozen = 2;
        const from = root(helper, i), d = Math.hypot(from.x - (player.x - ARENA.x), from.y - (player.y - ARENA.y)) || 1;
        player.x = Math.max(ARENA.x + FLOOR.x0, Math.min(ARENA.x + FLOOR.x1, player.x + (ARENA.x + from.x - player.x) / d * 0.7)); // dragged in
        player.y = Math.max(ARENA.y + FLOOR.y0, Math.min(ARENA.y + FLOOR.y1, player.y + (ARENA.y + from.y - player.y) / d * 0.7));
        Object.assign(a, { x: player.x - ARENA.x, y: player.y - ARENA.y });
        if (++grip.age === SQUEEZE) {
          player.zapped = (player.zapped ?? 0) + 1;
          say(player, `${HELPERS[k]} SQUEEZES`);
          if (--player.puppet.hp <= 0) {
            downed(ws, player, cast.length === 1);
            if (cast.length === 1) return true; // the act, or his turn, starts over
            Object.assign(a, { s: 'back', t: 0 });
            continue;
          }
        }
        if (grip.t <= 0) {
          delete player.puppet.grip;
          player.puppet.slip = 60;
          Object.assign(a, { s: 'back', t: 0 });
          say(player, 'YOU TEAR FREE');
        }
        continue;
      }
      if (a.s === 'aim') { // it follows you, then holds its aim for a moment before it strikes
        if (player && a.t > 14) aimAt(helper, i, player);
        if (--a.t <= 0) Object.assign(a, { s: 'lash', t: 0 });
        continue;
      }
      a.t++;
      if (a.s === 'lash' || a.s === 'out') {
        const from = root(helper, i), to = tip(helper, i);
        const caught = cast.find(c => !(c.hover?.on || c.untouched) && !c.puppet.grip && !(c.puppet.slip > 0) && near(from, to, c.x - ARENA.x, c.y - ARENA.y) < 16);
        if (caught) {
          caught.puppet.grip = { h: k, i, t: HOLD, age: 0 };
          caught.frozen = 2;
          Object.assign(a, { s: 'hold', who: caught.id, x: caught.x - ARENA.x, y: caught.y - ARENA.y });
          say(caught, `${HELPERS[k]} HAS YOU! MASH E`);
          continue;
        }
      }
      if (a.s === 'lash' && a.t >= LASH) Object.assign(a, { s: 'out', t: 0 });
      else if (a.s === 'out' && a.t >= OUT) Object.assign(a, { s: 'back', t: 0 });
      else if (a.s === 'back' && a.t >= BACK) Object.assign(a, { s: 'rest', t: 0, who: null });
    }
  }
  for (const c of cast) {
    if (c.puppet.slip > 0) c.puppet.slip--;
    const grip = c.puppet.grip;
    if (grip && b.helpers[grip.h].tent[grip.i].s !== 'hold') delete c.puppet.grip; // nothing has hold of them any more
  }
  return false;
}

export function begin(ws, out) {
  ws.encore = !!ws.won;
  ws.puppet = { state: 'fight' };
  startPhase(ws, 0);
  Object.assign(ws.puppet, { cine: 0, skip: 0 });
  for (const p of out) {
    Object.assign(p, at(SPAWN), { puppet: { hp: HEARTS, inv: 90 }, frozen: 30 });
  }
}

function leave(ws, players) {
  for (const p of players) {
    delete p.puppet;
    endGame(p);
    Object.assign(p, { x: CURTAIN.x, y: CURTAIN.y + 90, frozen: 20 });
  }
}

/** What E would do about the Puppet Master from here, or null. */
export function puppetTarget(ws, player) {
  const b = ws.puppet;
  if (!b || b.state !== 'fight') return dist(player, CURTAIN) <= 110 ? { curtain: true, ...CURTAIN } : null; // (beaten: an encore)
  if (!player.puppet || b.t < 0 || b.dying !== undefined) return null;
  if (b.maw?.state === 'stuck') { // the Soulmaw's core, as on Osseon
    const core = at([b.maw.sx - RING[0], b.maw.sy - RING[1]]);
    if (dist(player, core) <= 110) return { core: true, ...core };
  }
  if (MEMORIES.includes(kind(b)) && !b.foe) return null;
  if (player.puppet.grip) return { struggle: true, x: player.x, y: player.y };
  if (b.bags) {
    const i = PEGS.findIndex((x, k) => b.bags[k].s === 'up' && dist(player, at([x, PEG_Y])) <= 75);
    return i < 0 ? null : { rope: i, ...at([PEGS[i], PEG_Y]) };
  }
  if (kind(b) === 'finale' && b.cut.includes(false)) {
    const i = STRINGS.findIndex((s, k) => !b.cut[k] && dist(player, at(s)) <= 75);
    return i < 0 ? null : { string: i, ...at(STRINGS[i]) };
  }
  if (b.helpers) { // the two masks: hit them
    const k = b.helpers.findIndex(h => h.hp > 0 && dist(player, at([h.x, h.y])) <= 110);
    if (k >= 0) return { helper: k, ...at([b.helpers[k].x, b.helpers[k].y]) };
  }
  if (b.me) return b.me.s !== 'rest' && b.me.s !== 'enter' && dist(player, at([b.me.x, b.me.y])) <= 95 ? { strike: true, ...at([b.me.x, b.me.y]) } : null;
  return b.open > 0 && dist(player, at(b.spot)) <= 85 ? { strike: true, ...at(b.spot) } : null;
}

export function puppetUse(state, ws, player, out) {
  const t = puppetTarget(ws, player);
  if (!t) return false;
  if (t.curtain) begin(ws, out);
  else if (t.struggle) player.puppet.grip.t -= STRUGGLE;
  else if (t.rope !== undefined) Object.assign(ws.puppet.bags[t.rope], { s: 'fall', t: 0, y: ws.puppet.me ? Math.round(ws.puppet.me.y) : -60 });
  else if (t.strike) strike(state, ws, out);
  else if (t.helper !== undefined) hitHelper(ws, Object.values(state.players).filter(c => c.puppet), t.helper);
  else if (t.string !== undefined) hitString(ws, Object.values(state.players).filter(c => c.puppet), t.string);
  else if (t.core) {
    const f = ws.puppet.maw;
    f.hits++;
    Object.assign(f, { state: 'sink', t: 0 });
    say(player, `A SHARD OF ITS CORE (${f.hits}/${SHARDS})`);
    if (f.hits >= SHARDS) advance(ws, out);
  }
  return true;
}

/** The chess is put away. */
const endGame = p => { if (p.mini?.id === 'chess') p.mini = { n: p.mini.n, id: null }; };

/** A memory is beaten: on to the next act, back on the little stage. */
function advance(ws, out) {
  for (const p of out) {
    say(p, 'THE MEMORY BREAKS');
    endGame(p);
    if (p.puppet) Object.assign(p, at(SPAWN), { puppet: { hp: HEARTS, inv: 90 } });
  }
  startPhase(ws, ws.puppet.phase + 1);
}

/** A game of chess in the memory is over. */
export function duelDone(ws, player, result, out) {
  const b = ws.puppet;
  if (b?.state !== 'fight' || kind(b) !== 'king') return;
  if (result === 1) return advance(ws, out);
  b.next = 90;
  line(ws, 'That is not how you remember it. Again.', 90);
  say(player, 'PLAY IT AGAIN');
}

/** The Bug's desktop has ended: won breaks the memory; lost costs a heart, and it starts up again. */
export function bugDone(ws, player, won, out) {
  if (won) return advance(ws, out);
  player.puppet.wait = 90;
  if (--player.puppet.hp <= 0) downed(ws, player, out.filter(p => p.puppet).length === 1);
}

/** One tick inside a memory: the real fight, with a heart lost wherever it would have got you. */
function remember(state, ws, cast, out) {
  const b = ws.puppet, alone = cast.length === 1;
  const struckBy = c => { // true if that started the memory over
    if (c.puppet.inv > 0) return false;
    c.puppet.inv = 80;
    c.zapped = (c.zapped ?? 0) + 1;
    if (--c.puppet.hp > 0) return false;
    downed(ws, c, alone);
    return alone;
  };
  for (const c of cast) if (c.puppet.inv > 0) c.puppet.inv--;
  if (b.real) {
    const down = new Set(), wind = { v: b.wind }, f = b.real;
    const done = Pause.update(state, f, wind, cast, down);
    b.wind = wind.v;
    b.hp = Math.max(1, 3 - Math.floor(b.wind / (Pause.WIND_TOTAL / 3)));
    if (f.state === Pause.DESCEND || f.state === Pause.EXPOSED) { // its heart stays where you can walk
      f.coreX = Math.max(ARENA.x - 360, Math.min(ARENA.x + 360, f.coreX));
      f.coreY = Math.max(ARENA.y - 170, Math.min(ARENA.y + 190, f.coreY));
    }
    if (done) return advance(ws, out);
    for (const c of cast) if (down.has(c.id) && struckBy(c)) return;
  } else if (b.shok) {
    const k = b.shok.king;
    King.tickKing(state, b.shok, cast, c => struckBy(c), (c, dx, dy, far = 120) => {
      const d = Math.hypot(dx, dy) || 1, at = ARENA;
      c.x = Math.max(at.x + FLOOR.x0, Math.min(at.x + FLOOR.x1, c.x + dx / d * far));
      c.y = Math.max(at.y + FLOOR.y0, Math.min(at.y + FLOOR.y1, c.y + dy / d * far));
    });
    if (ws.puppet !== b || !b.shok) return; // (the memory started over)
    b.hp = Math.max(0, King.HITS - k.hits);
    if (k.state === 'death') { b.shok = null; return advance(ws, out); }
  } else if (kind(b) === 'bug') { // the real desktop, on your own screen
    for (const c of cast) if (c.mini?.id !== 'bug' && !(c.puppet.wait > 0)) c.mini = { n: (c.mini?.n ?? 0) + 1, id: 'bug' };
    for (const c of cast) if (c.puppet.wait > 0) c.puppet.wait--;
  } else if (b.maw) { // it fights people standing in its own ring: stand-ins for you there
    const there = cast.map(c => ({ id: c.id, x: c.x - ARENA.x + RING[0], y: c.y - ARENA.y + RING[1], hover: c.hover, frozen: c.puppet.inv > 0 ? 1 : 0, noticeId: 0, zapped: 0 }));
    const f = b.maw, was = f.state;
    mawFight(state, { fight: f }, there);
    if (f.state === 'stuck') {
      f.sx = Math.max(RING[0] - 380, Math.min(RING[0] + 380, f.sx));
      f.sy = Math.max(RING[1] - 190, Math.min(RING[1] + 200, f.sy));
      if (was !== 'stuck') line(ws, 'IT LIES STUCK, ITS CORE OPEN. RUN TO IT AND PRESS E', 200);
    }
    b.hp = SHARDS - f.hits;
    for (let i = 0; i < cast.length; i++) if (there[i].zapped && struckBy(cast[i])) return;
  }
}

export function strike(state, ws, out) {
  const b = ws.puppet;
  b.hp--;
  b.hurt = 30;
  if (kind(b) === 'duel' && b.hp > 0) { // knocked flat for a moment
    Object.assign(b.me, { s: 'rest', t: 0 });
    for (const p of out) say(p, `A HIT! (${b.hp} LEFT)`);
    return;
  }
  b.open = 0;
  b.t = 0;
  b.haz = [];
  b.hurt = 30;
  b.next = 40;
  if (b.foe) Object.assign(b.foe, { s: 'hunt', t: 0, n: 0 }); // it pulls itself free and comes on again
  if (b.hp > 0) {
    for (const p of out) say(p, `A HIT! (${b.hp} LEFT)`);
    return;
  }
  if (b.foe) return advance(ws, out); // (back to the little stage)
  if (b.phase < FINALE) {
    for (const p of out) {
      say(p, kind(b) === 'duel' ? 'THE MASK CRACKS... AND THROWS YOU BACK TO WHERE YOU FOUGHT' : 'THE MEMORY BREAKS');
      if (p.puppet) { p.puppet.hp = HEARTS; delete p.puppet.grip; }
    }
    startPhase(ws, b.phase + 1);
    return;
  }
  Object.assign(b, { dying: 0, haz: [], open: 0, lineT: 0 }); // the last blow
  for (const p of out) {
    if (p.puppet) delete p.puppet.grip;
    p.zapped = (p.zapped ?? 0) + 1;
    say(p, 'THE FINAL BLOW');
  }
}

// ---- the end of him ----

export const SHATTER = 300, DEATH = 540; // ticks from the last blow to his face bursting, and to the end of it
const LAST_WORDS = [[40, 'No... NO.'], [130, 'I held every string. EVERY ONE.'], [230, 'If I do not hold it... who will hold the world?'], [390, 'Nobody. It holds itself. So do you.']];

function over(ws, out) {
  ws.puppet.state = 'beaten';
  leave(ws, out.filter(p => p.puppet));
  for (const p of out) {
    say(p, 'THE STRINGS ARE CUT: YOUR POWERS ARE BACK');
    tell(p, 'The god of the universe is gone, and every world goes on turning.');
  }
}

function dies(ws, cast, out) {
  const b = ws.puppet;
  b.dying++;
  if (b.lineT > 0) b.lineT--;
  for (const c of cast) { c.frozen = 2; c.puppet.inv = 60; } // all you can do is watch
  const words = LAST_WORDS.find(w => w[0] === b.dying);
  if (words) line(ws, words[1], words[0] === 390 ? 130 : 90);
  if (b.dying === SHATTER) for (const c of cast) c.zapped = (c.zapped ?? 0) + 1;
  if (b.dying >= DEATH) over(ws, out);
}

/** Hovermode's N: straight to the end of the fight. His strings are cut and he lies there: one blow finishes him. */
export function toTheEnd(ws, out) {
  startPhase(ws, FINALE);
  delete ws.puppet.cine;
  Object.assign(ws.puppet, { t: 0, hp: 1, cut: STRINGS.map(() => true), spot: [0, 40], helpless: true });
  line(ws, 'HE HAS FALLEN. STRIKE HIM (E)', 240);
  for (const p of out) tell(p, 'HOVERMODE: the end of the fight. Walk up to him and press E.');
}

// ---- the attacks: spikes that erupt (diamonds), lances that fire (beams), and shards that fly ----

const shard = (b, x, y, vx, vy, r = 11) => b.haz.push({ k: 'shard', x, y, vx, vy, r, warn: 0, live: 600 });


/**
 * How hard he is trying: every act is harder than the one before, a wounded duel harder than a fresh one, and every
 * string cut makes him wilder.
 */
export function heat(b) {
  if (kind(b) === 'finale') return 4.9 + b.cut.filter(Boolean).length * 0.4 + (b.cut.includes(false) ? 0 : 2);
  if (kind(b) === 'troupe') return 0;
  if (b.foe) return 1.5 + (3 - b.hp); // an old boss: angrier with each hit
  return (1 + PHASES[b.phase].set * 2) * 0.8 + (b.hp < 2 ? 0.8 : 0); // (by which duel it is, not by what came before)
}/** Time to get out of the way, and how fast things fly, at this heat. */
const tempo = b => {
  const h = heat(b);
  return { h, warn: n => Math.max(20, Math.round(n * (0.74 - h * 0.035))), speed: v => v * (1.35 + h * 0.08) };
};
// ---- his own tricks, one at a time. Each lays its hazards and says how long it lasts ----

const from = b => (b.me ? [Math.round(b.me.x), Math.round(b.me.y) - 32] : [0, -110]); // where he throws from: his hands

const TRICKS = {
  /** Playing cards, thrown past you: they stop and come back. */
  cards(state, b, p, k) {
    const FROM = from(b), aim = Math.atan2(p.y - FROM[1], p.x - FROM[0]), far = Math.hypot(p.x - FROM[0], p.y - FROM[1]) + 90;
    for (const turn of k.h >= 4 ? [-0.7, -0.35, 0, 0.35, 0.7] : [-0.4, 0, 0.4]) {
      const v = k.speed(4.2), a = v * v / (2 * far), cos = Math.cos(aim + turn), sin = Math.sin(aim + turn);
      b.haz.push({ k: 'shard', look: 'card', x: FROM[0], y: FROM[1], vx: cos * v, vy: sin * v, ax: -cos * a, ay: -sin * a, r: 12, warn: 0, live: 300 });
    }
    return 170;
  },
  /** A blade crosses the stage from one side: get to the gap in it. */
  sweep(state, b, p, k) {
    const way = nextRandom(state) < 0.5 ? 1 : -1, v = k.speed(3.2), warn = k.warn(52), live = Math.ceil(900 / v);
    const gap = Math.max(FLOOR.y0 + 90, Math.min(FLOOR.y1 - 90, p.y + (nextRandom(state) < 0.5 ? -1 : 1) * (80 + nextRandom(state) * 50))), x = way > 0 ? FLOOR.x0 - 10 : FLOOR.x1 + 10;
    for (const [y1, y2] of [[FLOOR.y0 - 20, gap - 55], [gap + 55, FLOOR.y1 + 20]]) {
      b.haz.push({ k: 'beam', x1: x, y1, x2: x, y2, w: 26, vx: way * v, warn, warned: warn, live });
    }
    return warn + live;
  },
  /** Bells off his hat, ringing round the stage. */
  bells(state, b, p, k) {
    const n = k.h >= 4 ? 4 : 3, FROM = from(b);
    for (let i = 0; i < n; i++) {
      const a = Math.PI / 2 + (i - (n - 1) / 2) * 0.6 + (nextRandom(state) - 0.5) * 0.3, v = k.speed(2.5);
      b.haz.push({ k: 'shard', look: 'bell', x: FROM[0], y: FROM[1], vx: Math.cos(a) * v, vy: Math.sin(a) * v, bounce: 3, r: 12, warn: 0, live: 600 });
    }
    return 210;
  },
  /** A jack-in-the-box under your feet: it springs, and throws splinters four ways. */
  jack(state, b, p, k) {
    const warn = k.warn(48);
    // one under you, then more where you are likely to run
    const ways = [[0, 0], [150, 0], [-150, 0]].slice(0, k.h >= 2 ? 3 : 2);
    ways.forEach(([dx, dy], i) => {
      const at = warn + i * 22;
      b.haz.push({ k: 'spike', x: Math.max(FLOOR.x0, Math.min(FLOOR.x1, p.x + dx)), y: p.y + dy, r: 54, warn: at, warned: at, live: 12, pop: i ? 0 : k.speed(2.4) });
    });
    return warn + 90;
  },
  /** His own strings, thrown at where you stand: a gold line on the floor first. Who is still there is caught, but not hurt. */
  strings(state, b, p) {
    b.haz.push({ k: 'cord', x: p.x, y: p.y, r: 40, warn: CORD, warned: CORD, live: 14 });
    return CORD + 60;
  },
};

const CORD = 56, HELD = 100; // the warning, and how long his strings hold you if you do nothing
/** His strings: who stands where they land is held and drawn towards him; E a few times gets you free. True while he is busy with them. */
function cords(ws, cast) {
  const b = ws.puppet;
  let busy = b.haz.some(h => h.k === 'cord');
  for (const c of cast) {
    if (c.puppet.slip > 0) c.puppet.slip--;
    const grip = c.puppet.grip;
    if (!grip) {
      const h = b.haz.find(q => q.k === 'cord' && q.warn <= 0);
      if (!h || c.hover?.on || c.untouched || c.puppet.inv > 0 || c.puppet.slip > 0 || Math.hypot(c.x - ARENA.x - h.x, c.y - ARENA.y - h.y) >= h.r) continue;
      c.puppet.grip = { cord: true, t: HELD, age: 0 };
      c.frozen = 2;
      say(c, 'HIS STRINGS HAVE YOU! MASH E');
      continue;
    }
    const dx = ARENA.x + b.me.x - c.x, dy = ARENA.y + b.me.y + 40 - c.y, d = Math.hypot(dx, dy) || 1;
    grip.t--;
    c.frozen = 2;
    c.puppet.inv = Math.max(c.puppet.inv, 2); // nothing else can get you meanwhile
    if (d > 90) {
      c.x = clamp(c.x + dx / d * 0.9, ARENA.x + FLOOR.x0, ARENA.x + FLOOR.x1);
      c.y = clamp(c.y + dy / d * 0.9, ARENA.y + FLOOR.y0, ARENA.y + FLOOR.y1);
    }
    if (++grip.age === SQUEEZE) { // held too long: a heart
      c.zapped = (c.zapped ?? 0) + 1;
      say(c, 'HIS STRINGS BITE');
      if (--c.puppet.hp <= 0) {
        downed(ws, c, cast.length === 1);
        if (cast.length === 1) return true;
        continue;
      }
    }
    if (grip.t <= 0 || b.me.s !== 'stalk') { // (a sandbag on his head lets everybody go)
      delete c.puppet.grip;
      Object.assign(c.puppet, { slip: 60, inv: 40 });
      say(c, 'YOU TEAR FREE');
    }
  }
  const held = cast.filter(c => c.puppet.grip);
  b.caught = held.map(c => [Math.round(c.x - ARENA.x), Math.round(c.y - ARENA.y)]); // (for the drawing)
  busy = (busy || held.length > 0) && b.me.s === 'stalk';
  if (b.did) b.did.busy = busy;
  return busy;
}

/** A beam through (x, y) at an angle, long enough to cross the stage. */
const slash = (b, x, y, angle, warn) => {
  const dx = Math.cos(angle) * 620, dy = Math.sin(angle) * 620;
  b.haz.push({ k: 'beam', x1: x - dx, y1: y - dy, x2: x + dx, y2: y + dy, w: 36, warn, warned: warn, live: 12 });
};
Object.assign(TRICKS, {
  /** Needles all across the stage, every other one first: stand in a gap, then step to where one has just struck. */
  pins(state, b, p, k) {
    const warn = k.warn(50), shift = nextRandom(state) * 62;
    for (let i = 0; i < 15; i++) {
      const x = FLOOR.x0 - 10 + shift + i * 62, when = warn + (i % 2) * 36;
      b.haz.push({ k: 'beam', x1: x, y1: FLOOR.y0 - 20, x2: x, y2: FLOOR.y1 + 20, w: 48, warn: when, warned: when, live: 12 });
    }
    return warn + 80;
  },
  /** An X through where you stand, then a cross through the same place. */
  cuts(state, b, p, k) {
    const warn = k.warn(46);
    for (const a of [Math.PI / 4, -Math.PI / 4]) slash(b, p.x, p.y, a, warn);
    for (const a of [0, Math.PI / 2]) slash(b, p.x, p.y, a, warn + 30);
    return warn + 70;
  },
  /** Barbs close in on you from all four sides: one side has a way out. */
  cage(state, b, p) {
    const open = Math.floor(nextRandom(state) * 4), far = 210, v = 0.5, a = 0.07;
    for (let side = 0; side < 4; side++) {
      const cos = [1, 0, -1, 0][side], sin = [0, 1, 0, -1][side];
      for (let i = -3; i <= 3; i++) {
        if (side === open && Math.abs(i) <= 1) continue;
        b.haz.push({ k: 'shard', free: true, x: p.x + cos * far - sin * i * 56, y: p.y + sin * far + cos * i * 56, vx: -cos * v, vy: -sin * v, ax: -cos * a, ay: -sin * a, r: 12, warn: 36, live: 130 });
      }
    }
    return 160;
  },
});

const SETS = [
  ['cards', 'pins', 'strings', 'jack', 'cuts'],
  ['sweep', 'cage', 'strings', 'bells', 'cuts', 'pins'],
  ['cards', 'cage', 'sweep', 'strings', 'pins', 'bells', 'cuts', 'jack'],
];
const ALL = ['cards', 'pins', 'sweep', 'cage', 'jack', 'cuts', 'bells'];

/** When the last trick is over, and a breath after it, the next one in the list. */
function jest(state, b, p, list, rest = 0) {
  if (--b.next > 0) return;
  const k = tempo(b), trick = list[b.n++ % list.length];
  b.did = { trick, t: b.t, x: p.x }; // (for the drawing: what his hands are doing)
  // one trick at a time, so there is always a way out; the harder he tries, the shorter the breath between
  b.next = Math.round(TRICKS[trick](state, b, p, k) * 0.9) + Math.max(4, Math.round(24 - k.h * 4)) + rest;
}
/** Is this spot (from the middle) struck by a hazard that is live now? */
export function struck(h, x, y, pad = 10) {
  if (h.k === 'flip' || h.k === 'pull' || h.k === 'cord') return false; // (they move you; they do not hurt)
  if (h.k === 'box') return Math.abs(x - h.x) < h.bw / 2 + pad && Math.abs(y - h.y) < h.bh / 2 + pad;
  if (h.k === 'ring') { const a = Math.atan2(y - h.y, x - h.x) - h.gap; return Math.abs(Math.hypot(x - h.x, y - h.y) - h.rad) < h.w / 2 + pad && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > h.arc / 2; }
  if (h.k === 'shard') return Math.hypot(x - h.x, y - h.y) < h.r + pad;
  if (h.k === 'spike') return Math.abs(x - h.x) + Math.abs(y - h.y) < h.r * 1.2 + pad; // a diamond
  const dx = h.x2 - h.x1, dy = h.y2 - h.y1;
  const u = Math.max(0, Math.min(1, ((x - h.x1) * dx + (y - h.y1) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - h.x1 - u * dx, y - h.y1 - u * dy) < h.w / 2 + pad;
}

function downed(ws, player, alone) {
  Object.assign(player, at(SPAWN), { frozen: 40 });
  player.puppet = { hp: HEARTS, inv: 150 };
  player.zapped = (player.zapped ?? 0) + 1;
  if (!alone) return say(player, 'DOWN! BACK ON YOUR FEET');
  const b = ws.puppet;
  if (b.phase < FINALE) { // this act starts again
    startPhase(ws, b.phase);
    say(player, 'YOUR STRINGS GO SLACK... GET UP AND TRY THIS ACT AGAIN');
  } else { // against him, what you have cut stays cut
    Object.assign(b, { t: -90, haz: [], open: 0, next: 40 });
    calm(b);
    line(ws, 'Get up, little doll. (What you cut stays cut.)', 90);
    say(player, 'GET UP: WHAT YOU CUT STAYS CUT');
  }
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const stride = (me, x, y, speed) => {
  const d = Math.hypot(x - me.x, y - me.y), step = Math.min(speed, d);
  if (d > 0) { me.x += (x - me.x) / d * step; me.y += (y - me.y) / d * step; }
  return d - step;
};

/** Out of the curtains: he stalks you, weaving, then draws a line to where you stand and throws himself down it. */
function prowl(state, b, p) {
  const me = b.me, k = tempo(b), warn = k.warn(40);
  me.t++;
  const go = s => { me.s = s; me.t = 0; };
  if (me.s === 'enter') {
    stride(me, 0, 10, 3.2);
    if (me.t >= 60) go('stalk');
  } else if (me.s === 'stalk') {
    const was = me.x;
    stride(me, clamp(p.x + 170 * Math.sin(b.t * 0.028), -390, 390), clamp(p.y - 120, -60, 170), 2.4 + k.h * 0.3);
    me.v = me.x - was; // (which way he drifts: his tail trails behind)
    if (me.t < Math.max(80, 170 - k.h * 14)) return;
    const d = Math.hypot(p.x - me.x, p.y - me.y) || 1;
    me.tx = clamp(p.x + (p.x - me.x) / d * 90, -410, 410);
    me.ty = clamp(p.y + (p.y - me.y) / d * 90, -70, 240);
    b.haz.push({ k: 'beam', x1: me.x, y1: me.y + 30, x2: me.tx, y2: me.ty + 30, w: 60, warn, warned: warn, live: 14 });
    go('wind');
  } else if (me.s === 'wind') {
    if (me.t >= warn) go('lunge');
  } else if (me.s === 'lunge') {
    if (stride(me, me.tx, me.ty, 14) <= 0 || me.t > 40) go('rest');
  } else if (me.t >= Math.max(30, 62 - k.h * 5)) go('stalk');
}

// ---- the old bosses he brings back: each throws a few of its own attacks, then is stuck for a while: strike it ----

const keep = (x, y) => [clamp(x, -360, 360), clamp(y, -60, 190)];
const spike = (b, x, y, r, warn, live = 12, pop = 0) => b.haz.push({ k: 'spike', x, y, r, warn, warned: warn, live, pop });
const box = (b, x, y, warn) => b.haz.push({ k: 'box', x, y, bw: 180, bh: 100, warn, warned: warn, live: 22 });
/** n shards in a ring from (x, y), leaving out `gap` of them side by side. */
function burst(state, b, x, y, n, speed, gap = 0) {
  const from = Math.floor(nextRandom(state) * n);
  for (let i = 0; i < n; i++) {
    if ((i - from + n) % n < gap) continue;
    const a = i * Math.PI * 2 / n;
    b.haz.push({ k: 'shard', free: true, x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: 11, warn: 0, live: 220 });
  }
}
export const LEAP = 30; // ticks the Shokking is in the air before it comes down
/** `to`: where it goes while it hunts (null: where it is). Each attack lays its hazards and says how long it lasts. */
export const HUNTS = {
  inkbeard: {
    each: 3, open: 200, cry: 'THE CAPTAIN HEAVES UP, SPENT! STRIKE (E)', to: (p, t) => keep(Math.sin(t * 0.012) * 260, -60),
    attacks: [
      (state, b, p, k) => { // arms bursting up out of the acid, one of them under you
        const warn = k.warn(50);
        for (const [i, dx] of [0, -150, 150, -300, 300].entries()) {
          const x = clamp(p.x + dx, FLOOR.x0, FLOOR.x1);
          b.haz.push({ k: 'beam', x1: x, y1: FLOOR.y0 - 20, x2: x, y2: FLOOR.y1 + 20, w: 54, warn: warn + (i > 0) * 20 + (i > 2) * 20, warned: warn + (i > 0) * 20 + (i > 2) * 20, live: 12 });
        }
        return warn + 100;
      },
      (state, b, p, k, f) => { // a broadside
        const aim = Math.atan2(p.y - f.y, p.x - f.x);
        for (const [i, turn] of [-0.5, -0.25, 0, 0.25, 0.5].entries()) {
          const v = k.speed(3.1);
          b.haz.push({ k: 'shard', free: true, x: f.x, y: f.y, vx: Math.cos(aim + turn) * v, vy: Math.sin(aim + turn) * v, r: 12, warn: 24 + Math.abs(i - 2) * 10, live: 220 });
        }
        return 150;
      },
      (state, b, p, k, f) => { // the whirlpool: two rings of spray, one after the other
        burst(state, b, f.x, f.y, 16, k.speed(1.7), 3);
        burst(state, b, f.x, f.y, 16, k.speed(2.8), 3);
        return 180;
      },
    ],
  },
};

/** One tick of an old boss: move, attack in turn, and after a few of them lie open. */
function hunt(state, ws, b, p) {
  const f = b.foe, H = HUNTS[kind(b)], k = tempo(b);
  if (f.s === 'open') {
    f.alt = 0;
    if (--f.t > 0) { b.open = f.t; return; }
    Object.assign(f, { s: 'hunt', t: 0, n: 0 });
    b.open = 0;
    b.next = 40;
    return;
  }
  f.t++;
  if (f.leap) { // up, over, and down where the warning is
    const j = f.leap;
    if (--j.in > LEAP) { j.fx = f.x; j.fy = f.y; return; }
    const u = 1 - Math.max(0, j.in) / LEAP;
    Object.assign(f, { x: j.fx + (j.tx - j.fx) * u, y: j.fy + (j.ty - j.fy) * u, alt: Math.sin(u * Math.PI) * 130 });
    if (j.in > 0) return;
    f.leap = null;
    if (j.ring) burst(state, b, f.x, f.y, 14, k.speed(2.1), 2);
    return;
  }
  if (H.to) {
    const [x, y] = H.to(p, b.t + f.n * 90);
    stride(f, x, y, kind(b) === 'bug' ? 5 : 2.2);
  }
  if (--b.next > 0) return;
  if (f.n >= H.each) { // spent: stuck where it can be reached
    const [x, y] = keep(f.x, f.y);
    Object.assign(f, { x, y, s: 'open', t: H.open });
    b.haz = [];
    b.open = H.open;
    b.spot = [Math.round(x), Math.round(y)];
    line(ws, H.cry, H.open);
    return;
  }
  const attack = H.attacks[(f.n + (3 - b.hp)) % H.attacks.length];
  f.n++;
  b.next = attack(state, b, p, k, f) + 12;
}

/** A blow on one of the masks. True if that was the last of them, and he comes out. */
function hitHelper(ws, cast, k) {
  const b = ws.puppet, helper = b.helpers[k];
  helper.hp--;
  helper.hurt = 30;
  b.hp--;
  if (helper.hp <= 0) {
    for (const a of helper.tent) Object.assign(a, { s: 'rest', t: 0, who: null });
    line(ws, `${HELPERS[k]} IS BROKEN!`, 150);
  }
  for (const c of cast) say(c, helper.hp > 0 ? `${HELPERS[k]} IS HIT! (${helper.hp} LEFT)` : `${HELPERS[k]} FALLS APART`);
  if (b.hp > 0) return false;
  for (const c of cast) { c.puppet.hp = HEARTS; delete c.puppet.grip; }
  startPhase(ws, b.phase + 1);
  return true;
}
/** A blow on one of the four strings that hold him up. */
function hitString(ws, cast, i) {
  const b = ws.puppet;
  b.hurt = 14;
  if (++b.held[i] < STRING_BLOWS) return;
  b.cut[i] = true;
  b.haz = [];
  b.t = 0;
  b.hurt = 40;
  b.next = 60;
  const left = b.cut.filter(c => !c).length;
  for (const c of cast) say(c, left ? `A STRING SNAPS! (${left} LEFT)` : 'THE LAST STRING SNAPS: HE FALLS');
  if (!left) { b.spot = [0, 40]; line(ws, 'NO! Without them I... STRIKE HIM (E)', 200); }
  else line(ws, ['That one was HOPE. Keep it.', 'You cut what I gave you!', 'Stop. STOP. Dance for me!'][3 - left] ?? '', 160);
}

/** The bags: falling, striking, and hauled up again. True if one of them ended the act. */
function bags(state, ws, cast, out) {
  const b = ws.puppet;
  if (!b.bags) return false;
  for (const [i, bag] of b.bags.entries()) {
    if (bag.s === 'up') continue;
    bag.t++;
    if (bag.s === 'gone') {
      if (bag.t >= RELOAD) Object.assign(bag, { s: 'up', t: 0 });
      continue;
    }
    if (bag.t < FALL) continue;
    Object.assign(bag, { s: 'gone', t: 0 });
    const miss = () => {
      b.haz.push({ k: 'spike', x: PEGS[i], y: bag.y, r: 56, warn: 16, warned: 16, live: 12 }); // it smashes on the boards
      for (const c of cast) say(c, 'MISSED!');
    };
    if (b.me) {
      if (Math.abs(b.me.x - PEGS[i]) > BAG_HIT) { miss(); continue; }
      const was = b.phase;
      strike(state, ws, out);
      if (b.phase !== was) return true;
      continue;
    }
    const k = b.helpers.findIndex(h => h.hp > 0 && Math.abs(h.x - PEGS[i]) <= BAG_HIT);
    if (k < 0) { miss(); continue; }
    if (hitHelper(ws, cast, k)) return true;
  }
  return false;
}

/** Once a tick while anyone is outside. */
export function puppetTick(state, ws, out) {
  const b = ws.puppet;
  if (!b || b.state !== 'fight') return;
  if (b.phase >= PHASES.length) b.phase = PHASES.length - 1; // (an older save, from when the Warden's memory was an act)
  const cast = out.filter(p => p.puppet);
  if (b.dying !== undefined) return cast.length ? dies(ws, cast, out) : over(ws, out);
  if (!cast.length) { delete ws.puppet; return; } // everyone left: it waits behind the curtain
  if (b.cine !== undefined) { // the cutscene: nobody moves until it is over (hold E to skip)
    for (const c of cast) c.frozen = Math.max(c.frozen ?? 0, 2);
    b.skip = cast.some(c => c.keys?.e) ? b.skip + 1 : 0;
    if (++b.cine >= CINE || b.skip >= 40) delete b.cine;
    return;
  }
  b.t++;
  if (b.lineT > 0) b.lineT--;
  b.phase = Math.min(b.phase, FINALE); // (a saved fight from when there was one act more)
  if (b.hurt > 0) b.hurt--;
  if (b.t < 0) return; // the title card
  const aim = cast[Math.floor(b.t / 90) % cast.length], p = { x: aim.x - ARENA.x, y: aim.y - ARENA.y };
  const act = kind(b);
  if (MEMORIES.includes(act) && !b.foe) return remember(state, ws, cast, out);
  if (b.foe) hunt(state, ws, b, p);
  else if (act === 'troupe' || act === 'duel') {
    if (b.t === 1) line(ws, PHASES[b.phase].hint, 240);
    if (act === 'troupe') jest(state, b, p, ['cards', 'jack', 'bells'], 90); // from behind the curtain, now and then
    else {
      const busy = cords(ws, cast); // his strings take both his hands
      if (b.t < 0) return; // (the act started over)
      if (!busy) prowl(state, b, p);
      if (!busy && b.me.s === 'stalk') jest(state, b, p, SETS[PHASES[b.phase].set], 10);
    }
    if (bags(state, ws, cast, out)) return;
  } else if (b.cut.includes(false)) {
    jest(state, b, p, ALL);
  } else { // fallen: he lies open, then gathers himself and lashes out
    const turn = b.t % 460;
    if (turn < 200 || b.helpless) b.open = Math.max(1, 200 - turn); // (skipped to the end: he cannot get up)
    else { b.open = 0; jest(state, b, p, ALL); }
    if (turn === 200) line(ws, 'I AM NOT FINISHED!', 120);
  }
  if (helpers(ws, cast)) return;
  for (const h of b.haz) {
    if (h.warn > 0) {
      if (--h.warn === 0 && h.pop) for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) shard(b, h.x, h.y, sx * h.pop * 0.8, sy * h.pop * 0.8);
      continue;
    }
    h.live--;
    if (h.k === 'ring') h.rad += h.grow;
    if (h.k === 'pull') for (const c of cast) stride(c, ARENA.x + h.x, ARENA.y + h.y, h.speed);
    if (h.k === 'flip') for (const c of cast) { // whichever way you just went, go the other
      const was = h.prev[c.id];
      if (was) { c.x = clamp(2 * was[0] - c.x, ARENA.x + WIDE.x0, ARENA.x + WIDE.x1); c.y = clamp(2 * was[1] - c.y, ARENA.y + WIDE.y0, ARENA.y + WIDE.y1); }
      h.prev[c.id] = [c.x, c.y];
    }
    if (h.k === 'beam' && h.vx) { h.x1 += h.vx; h.x2 += h.vx; }
    if (h.k === 'shard') {
      if (h.ax !== undefined) { h.vx += h.ax; h.vy += h.ay; }
      if (h.bounce > 0) {
        if (h.y >= FLOOR.y0) h.in = true;
        const side = (h.x < FLOOR.x0 && h.vx < 0) || (h.x > FLOOR.x1 && h.vx > 0);
        const end = (h.y > FLOOR.y1 && h.vy > 0) || (h.in && h.y < FLOOR.y0 && h.vy < 0);
        if (side) h.vx = -h.vx;
        if (end) h.vy = -h.vy;
        if (side || end) h.bounce--;
      }
      h.x += h.vx;
      h.y += h.vy;
      if (b.foe && !h.free && (Math.abs(h.x) > 560 || Math.abs(h.y) > 420)) h.live = 0; // (a memory has the whole screen)
      if (!h.free && !b.foe && (h.x < FLOOR.x0 - 70 || h.x > FLOOR.x1 + 70 || h.y < FLOOR.y0 - 140 || h.y > FLOOR.y1 + 70)) h.live = 0;
    }
  }
  b.haz = b.haz.filter(h => h.live > 0);
  for (const c of cast) {
    if (c.puppet.inv > 0) { c.puppet.inv--; continue; }
    const run = b.me && (b.me.s === 'stalk' || b.me.s === 'lunge') && Math.hypot(c.x - ARENA.x - b.me.x, c.y - ARENA.y - b.me.y - 30) < 46; // he runs into you
    if ((c.hover?.on || c.untouched) || (!run && !b.haz.some(h => h.warn <= 0 && struck(h, c.x - ARENA.x, c.y - ARENA.y)))) continue;
    c.puppet.inv = 60;
    c.zapped = (c.zapped ?? 0) + 1;
    if (--c.puppet.hp <= 0) {
      downed(ws, c, cast.length === 1);
      break;
    }
  }
}
