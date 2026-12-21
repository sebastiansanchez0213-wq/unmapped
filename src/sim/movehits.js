// Every mob has health, on whichever planet you are on, and can be hurt at any moment, while it is attacking too. A mob is a place, a
// health bar and a blow. The ones with lives of their own keep them: enough damage takes a life just as your own hand would.

import { gain } from './bag.js';
import { SIZE, punch } from './proving.js';
import { WORLDS } from './worlds.js';
import { FLIERS, flierAt } from './stormloom.js';
import { targetsIn } from './works.js';
import { targets as warTargets } from './war.js';
import { WILDS, wildsOf, beastAt, BREAK } from './wilds.js';
import { CFG, TYPES } from './deep.js';
import * as Tide from './tidemother.js';
import { SHARDS } from './osseon.js';
import { CUTS } from './sparkking.js';
import { addProps } from './props.js';
import { PAIN, HITS as SHOK_HITS } from './shokking.js';
import { WIND_TOTAL, INTRO, DYING } from './pause.js';

const say = (player, text) => { player.notice = text; player.noticeId = (player.noticeId ?? 0) + 1; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const set = (o, state) => { o.state = state; o.t = 0; };
const set2 = (f, st) => { f.st = st; f.t = 0; };

/** Damage on something with lives of its own: true when this blow takes one. `rest`: ticks after that when nothing lands. */
function wound(state, o, dmg, per, rest = 0) {
  if (state.tick < (o.rest ?? 0) && o.rest - state.tick <= rest) return false;
  o.pts = (o.pts ?? 0) + dmg;
  if (o.pts < per) return false;
  o.pts = 0;
  o.rest = state.tick + rest;
  return true;
}
/** Its health bar: what is left and what it began with. */
const bar = (o, lives, per) => { o.most = Math.max(o.most ?? 0, lives); return { hp: Math.max(0, lives * per - (o.pts ?? 0)), max: o.most * per }; };

/** The hostile ones: { x, y, r: how big, key, hp, max, hit(player, out, damage), hold?(ticks), push?(dx, dy), pull?(x, y) }. */
export function enemies(state) {
  const ws = state.worlds?.[state.landed] ?? {}, list = []; // (Primer keeps its boss in state.primer, not here)
  const add = (x, y, r, key, health, hit, more) => list.push({ x, y, r, key, ...health, hit, ...more });

  if (state.landed === 'Stormloom') list.push(...targetsIn(state, ws)); // the Stillers and their bosses, under the sky city

  if (state.landed === 'Empyrean') list.push(...warTargets(ws)); // the soldiers of the side you are against

  // the test yard's punching bags
  if (state.landed === 'Proving') (ws.bags ?? []).forEach((b, k) => {
    if (b.down) return;
    add(b.x, b.y, SIZE[b.kind], 'g' + k, { hp: b.hp, max: b.max }, (p, out, dmg) => punch(ws, b, dmg),
      { push: (dx, dy) => { b.vx += dx * 0.25; b.vy += dy * 0.25; }, pull: (x, y) => { b.x = x; b.y = y; }, hold: n => { b.held = Math.max(b.held, n); } });
  });

  // Derma: the four that hunt you, and the big brutes
  (ws.beasts ?? []).forEach((b, k) => {
    if (b.dead || !b.kind) return;
    add(b.x, b.y, 30, 'b' + k, { ...bar(b, b.hp, 10), fight: !!b.awake }, (p, out, dmg) => { if (!wound(state, b, dmg, 10)) { b.hurt = 12; return; } b.hp--; b.hurt = 24; if (b.kind === 'spine') b.body?.pop(); if (b.hp <= 0) { Object.assign(b, { dead: true, awake: false, mode: 'dead' }); say(p, 'IT IS DEAD'); } },
      { pull: (x, y) => { b.x = x; b.y = y; }, push: (dx, dy) => { b.x += dx * 0.4; b.y += dy * 0.4; }, hold: n => { b.timer = Math.max(b.timer ?? 0, n); } });
  });
  (ws.brutes ?? []).forEach((b, k) => {
    if (b.mode === 'dead') return;
    add(b.x, b.y, 45, 'r' + k, bar(b, b.hp, 20), (p, out, dmg) => {
      b.hurt = 12;
      if (!wound(state, b, dmg, 20)) return;
      b.hurt = 24;
      if (--b.hp > 0) return say(p, 'IT BELLOWS');
      Object.assign(b, { mode: 'dead', timer: 900 });
      (ws.slain ??= {})[b.key] = true;
      if (ws.folk) ws.folk.coins += 6;
      say(p, 'IT IS DOWN');
    }, { pull: (x, y) => { b.x = x; b.y = y; }, hold: n => { b.cool = Math.max(b.cool ?? 0, n); } });
  });

  // the lurkers and guardians of the long stories
  const D = ws.deep, cfg = CFG[state.landed];
  if (D && cfg) for (const f of Object.values(D.foes ?? {})) {
    const def = cfg.foes.find(q => q.key === f.def);
    if (!def || f.dead) continue;
    const T = { ...TYPES[def.type], ...def.stats }, per = 20;
    add(f.x, f.y, 34, 'd' + f.key, bar(f, f.hp, per), (p, out, dmg) => {
      if (!wound(state, f, dmg, per)) return;
      if (--f.hp > 0) { say(p, `WOUNDED IT (${T.hp - f.hp}/${T.hp})`); return; }
      f.dead = def.type === 'lurker' ? 4200 : -1;
      if (def.type === 'lurker') D.kills++;
      for (const q of out) say(q, def.type === 'lurker' ? `${def.name} DOWN (${D.kills})` : `${def.name} IS BEATEN`);
      (D.beaten ??= {})[f.def] = 1;
    }, { pull: (x, y) => { f.x = x; f.y = y; }, hold: () => { if (f.st !== 'idle') set2(f, 'recover'); } });
  }

  // Flesheng's mites, Doodlum's scribbles, Circuitra's bugs
  for (const q of ws.pests ?? []) add(q.x, q.y, 14, 'q' + q.n, bar(q, q.hp, 8), (p, out, dmg) => { q.flash = 9; if (wound(state, q, dmg, 8) && --q.hp <= 0) ws.pests = ws.pests.filter(o => o !== q); }, { pull: (x, y) => { q.x = x; q.y = y; }, push: (dx, dy) => { q.x += dx * 0.3; q.y += dy * 0.3; } });
  (ws.hounds ?? []).forEach((h, k) => add(h.x, h.y - 10, 24, 'h' + k, bar(h, 1, 20), (p, out, dmg) => { if (!wound(state, h, dmg, 20)) return; ws.hounds = ws.hounds.filter(o => o !== h); say(p, 'RUBBED OUT!'); }, { pull: (x, y) => { h.x = x; h.y = y; }, push: (dx, dy) => { h.x += dx * 0.4; h.y += dy * 0.4; } }));
  (ws.bats ?? []).forEach((b, k) => add(b.x, b.y - 30, 24, 'w' + k, bar(b, 1, 12), (p, out, dmg) => { if (!wound(state, b, dmg, 12)) return; ws.bats = ws.bats.filter(o => o !== b); say(p, 'RUBBED OUT!'); }, { pull: (x, y) => { b.x = x; b.y = y + 30; } }));
  (ws.bugs ?? []).forEach((b, k) => { if (!b.dead) add(b.x, b.y, 24, 'g' + k, bar(b, 1, 16), (p, out, dmg) => { if (!wound(state, b, dmg, 16)) return; b.dead = 3000; ws.debugged++; say(p, 'DEBUGGED'); }, { pull: (x, y) => { b.x = x; b.y = y; } }); });

  // ---- the big ones: lives of 30 to 70 points each ----
  const boss = (x, y, r, key, o, lives, each, take) => { const per = each * 3; add(x, y, r, key, { ...bar(o, lives, per), boss: true }, (p, out, dmg) => { if (wound(state, o, dmg, per, 40)) take(p, out); }); }; // (bosses are meant to be very hard)
  const w = ws.wr;
  if (w && !['hidden', 'sinking'].includes(w.state)) boss(w.x, w.y, 60, 'wr', w, 3 - w.wounds, 40, p => {
    if (++w.wounds < 3) { say(p, `WOUNDED IT ${w.wounds}/3`); return set(w, 'hunting'); }
    Object.assign(w, { angry: false, x: w.mx, y: w.my });
    ws.wranglerBeaten = true;
    set(w, 'sinking');
    say(p, 'THE WRANGLER IS BEATEN');
  });
  const s = ws.shok;
  if (s && s.state !== 'diving') boss(s.x, s.y, 120, 'sh', s, 3 - (s.cuts ?? 0), 30, p => {
    s.cuts = (s.cuts ?? 0) + 1;
    if (s.cuts < 3) return say(p, `A CUT ${s.cuts}/3`);
    ws.meat++;
    gain(state, p, 'shok_meat');
    say(p, '+1 SHOK MEAT');
    ws.shok = null;
    ws.wait = 1500;
  });
  const k = ws.king;
  if (k && k.hits !== undefined && k.state !== 'death') boss(k.x, k.y, 130, 'sk', k, SHOK_HITS - k.hits, 60, (p, out) => {
    k.pain = PAIN;
    if (++k.hits >= SHOK_HITS) {
      set(k, 'death');
      ws.shokkingBeaten = true;
      for (let i = 0; i < 5; i++) gain(state, p, 'shok_meat');
      for (const q of out) tell(q, 'The Shokking shudders from end to end and is still. The shore is yours: +5 shok meat.');
      return;
    }
    for (const q of out) say(q, `A DEEP CUT! ${k.hits}/${SHOK_HITS}`);
    Object.assign(k, { young: [], lick: null, isles: null, cut: 0, todo: 1 });
    set(k, 'brood');
  });
  const spark = state.landed === 'Primer' ? state.primer.king : null;
  if (spark && spark.s !== 'dying') boss(spark.x, spark.y, 80, 'sp', spark, CUTS - spark.cuts, 40, p => {
    spark.cuts++;
    Object.assign(spark, { t: 0, n: 0, marks: [], lane: null, s: spark.cuts >= CUTS ? 'dying' : 'reel' });
    say(p, spark.cuts >= CUTS ? 'THE LAST STRING!' : `SNIP! ${CUTS - spark.cuts} STRINGS LEFT`);
  });
  const tide = ws.tide;
  if (tide && !['dive', 'death'].includes(tide.state)) boss(tide.x, tide.y, 160, 'ti', tide, Tide.HITS - tide.hits, 50, p => Tide.strike(ws, p));
  const maw = ws.fight;
  if (maw && !['intro', 'sink', 'death'].includes(maw.state)) boss(maw.state === 'stuck' ? maw.sx : maw.mx, maw.state === 'stuck' ? maw.sy : maw.my, 180, 'mw', maw, SHARDS - maw.hits, 70, p => {
    maw.hits++;
    set(maw, maw.hits >= SHARDS ? 'death' : 'sink');
    say(p, `A SHARD OF ITS CORE (${maw.hits}/${SHARDS})`);
  });
  const b = ws.freeze?.boss; // the Pause: its health is how far its clock still has to go back
  if (b && b.state !== INTRO && b.state !== DYING && b.eyeX !== undefined) add(b.eyeX, b.eyeY, 110, 'pa', { hp: WIND_TOTAL - (ws.clockBack ?? 0), max: WIND_TOTAL, boss: true }, (p, out, dmg) => {
    ws.clockBack = Math.min(WIND_TOTAL, (ws.clockBack ?? 0) + dmg);
    b.hit = 8;
    if (ws.clockBack >= WIND_TOTAL) Object.assign(b, { state: DYING, t: 0, step: 0, card: 'MIDNIGHT', cardT: 180, shake: 40, hz: [] });
  });
  return list;
}

/** Everything that can be aimed at, hurt or hooked: the enemies, the harmless animals, things lying about and things that break. */
export const targets = state => {
  const foes = enemies(state);
  if (foes.some(e => e.boss)) return foes; // in a boss fight, only the fight can be hit: no plants, animals, props or ships in the way
  return addProps(state, covers(state, alive(state)));
};
/** An item with nothing to hide behind lies in the ground: strike the place where it glints. */
function covers(state, list) {
  (state.hidden?.[state.landed] ?? []).forEach((s, i) => {
    if (s.open || s.on) return;
    list.push({ x: s.x, y: s.y, r: 30, key: 'z' + i, tame: true, secret: true, hit: () => { s.open = true; } });
  });
  return list;
}
function alive(state) {
  const list = enemies(state), ws = state.worlds?.[state.landed];
  if (!ws) return list;
  const add = (x, y, r, key, more) => list.push({ x, y, r, key, hit: () => {}, ...more });
  /** A harmless animal: hurt enough it is gone for half a minute (`leave`). */
  const animal = (x, y, r, key, o, pull, push, leave, startle) => add(x, y, r, key, {
    ...bar(o, 1, 24), tame: true, pull, push,
    hit: (p, out, dmg) => { startle?.(); if (!wound(state, o, dmg, 24)) return; leave(); },
  });
  if (state.landed === 'Stormloom') FLIERS.forEach((_, k) => {
    const f = flierAt(k, state.tick, ws), c = ((ws.cl ??= {})[k] ??= { ox: 0, oy: 0, mood: 0 });
    if (f.x < -9000) return;
    const move = (x, y) => { c.ox += x - f.x; c.oy += y - f.y; c.held = { until: state.tick + 2, x, y }; c.stay = state.tick + 300; };
    animal(f.x, f.y, 34, 'f' + k, c, move, (dx, dy) => { c.ox += dx; c.oy += dy; }, () => { c.held = { until: state.tick + 1800, x: -99999, y: -99999 }; }, () => { c.mood = 1; });
  });
  for (const c of ws.herd ?? []) if (!c.tamed) animal(c.x, c.y, 30, 'c' + c.n, c, (x, y) => { c.x = x; c.y = y; }, (dx, dy) => { c.x += dx; c.y += dy; }, () => { ws.herd = ws.herd.filter(q => q !== c); });
  (ws.snakes ?? []).forEach((s, k) => animal(s.x, s.y, 24, 'n' + k, s, (x, y) => { s.x = x; s.y = y; s.body?.unshift([x, y]); if (s.body) s.body.length = Math.min(14, s.body.length); }, undefined, () => { ws.snakes = ws.snakes.filter(q => q !== s); }));
  const cfg = WILDS[state.landed], near = Object.values(state.players).filter(p => p.area === 'planet');
  (state.primer.drops ?? []).forEach((d, k) => { if (d.on === state.landed) add(d.x, d.y, 14, 'i' + k, { pull: (x, y) => { d.x = Math.round(x); d.y = Math.round(y); } }); }); // things lying about
  if (cfg && ws.wild && near.length) {
    const flip = y => (cfg.flips ? cfg.flips(ws, y) : y), made = wildsOf(state.landed, WORLDS[state.landed]);
    for (const c of made.beasts) {
      const at = beastAt(cfg, ws, c, state.tick), y = flip(at.y);
      if (!near.some(p => Math.hypot(p.x - at.x, p.y - y) < 900)) continue;
      const gone = (ws.wild.hurt ??= {})[c.i] ??= {};
      animal(at.x, y, 22, 'l' + c.i, gone, (x, yy) => { ws.wild.pets[c.i] = { x, y: flip(yy), vx: 0, until: state.tick + 500 }; }, undefined, () => { ws.wild.pets[c.i] = { x: -99999, y: -99999, vx: 0, until: state.tick + 1800 }; });
    }
    for (const t of made.things) { // rocks and the like that break
      const kd = cfg.kinds[t.k], y = flip(t.y);
      if (kd.use !== BREAK || ws.wild.gone[t.i] || !near.some(p => Math.hypot(p.x - t.x, p.y - y) < 900)) continue;
      add(t.x, y, kd.solid, 't' + t.i, { hit: p => {
        if (state.tick < (ws.wild.shake[t.i] ?? 0)) return;
        ws.wild.shake[t.i] = state.tick + 10;
        if ((ws.wild.hits[t.i] = (ws.wild.hits[t.i] ?? 0) + 1) < 3) return;
        ws.wild.gone[t.i] = 1;
        const got = kd.gives[t.i % kd.gives.length], id = got.toLowerCase().replaceAll(' ', '_');
        gain(state, p, id);
        if (id === 'ebony_shard' || id === 'data_shard') ws.shards = (ws.shards ?? 0) + 1;
        say(p, `+1 ${got}`);
      } });
    }
  }
  return list;
}