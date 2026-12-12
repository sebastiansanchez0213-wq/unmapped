// Everything an ability can hurt, on whichever planet you are on. An enemy is a place and a blow. Small things lose a life for each blow;
// the big ones take several, then lose a life just as they would to your own hand. Every fight keeps its own rules otherwise.

import { gain } from './bag.js';
import { WORLDS } from './worlds.js';
import { FLIERS, flierAt } from './stormloom.js';
import { WILDS, wildsOf, beastAt } from './wilds.js';
import { CFG, TYPES } from './deep.js';
import * as Puppet from './puppet.js';
import * as Tide from './tidemother.js';
import { SHARDS } from './osseon.js';
import { CUTS } from './sparkking.js';
import { PAIN } from './shokking.js';
import { WIND_TOTAL, INTRO, DYING } from './pause.js';

const say = (player, text) => { player.notice = text; player.noticeId = (player.noticeId ?? 0) + 1; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const set = (o, state) => { o.state = state; o.t = 0; };

/** True when this blow counts: `need` of them take a life, and no faster than one every `gap` ticks. */
function wears(state, o, p, need, gap = 24) {
  if (state.tick < (o.abAt ?? 0) && o.abAt - state.tick <= gap) return false;
  o.abAt = state.tick + gap;
  o.ab = (o.ab ?? 0) + 1;
  if (o.ab < need) { if (need > 1) say(p, `HIT (${o.ab}/${need})`); return false; }
  o.ab = 0;
  return true;
}

/** The enemies that are about: { x, y, r: how big, key, hit(player, out), hold?(ticks), push?(dx, dy) }. */
export function enemies(state) {
  const ws = state.worlds?.[state.landed] ?? {}, list = []; // (Primer keeps its boss in state.primer, not here)
  const add = (x, y, r, key, hit, more) => list.push({ x, y, r, key, hit, ...more });

  // Derma: the four that hunt you, and the big brutes
  (ws.beasts ?? []).forEach((b, k) => {
    if (b.dead || (b.kind === 'listener' && b.mode !== 'peek')) return;
    add(b.x, b.y, 30, 'b' + k, p => { if (!wears(state, b, p, 1)) return; b.hp--; b.hurt = 24; if (b.kind === 'spine') b.body?.pop(); if (b.hp <= 0) { Object.assign(b, { dead: true, awake: false, mode: 'dead' }); say(p, 'IT IS DEAD'); } },
      { pull: (x, y) => { b.x = x; b.y = y; }, push: (dx, dy) => { b.x += dx * 0.4; b.y += dy * 0.4; }, hold: n => { b.timer = Math.max(b.timer ?? 0, n); } });
  });
  (ws.brutes ?? []).forEach((b, k) => {
    if (b.mode === 'dead') return;
    add(b.x, b.y, 45, 'r' + k, p => {
      if (!wears(state, b, p, 2)) return;
      b.hurt = 24;
      if (--b.hp > 0) return say(p, `IT BELLOWS (${b.hp} MORE)`);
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
    const T = { ...TYPES[def.type], ...def.stats };
    add(f.x, f.y, 34, 'd' + f.key, (p, out) => {
      if (!wears(state, f, p, 2)) return;
      if (--f.hp > 0) { say(p, `WOUNDED IT (${T.hp - f.hp}/${T.hp})`); set2(f, 'recover'); return; }
      f.dead = def.type === 'lurker' ? 4200 : -1;
      if (def.type === 'lurker') D.kills++;
      for (const q of out) say(q, def.type === 'lurker' ? `${def.name} DOWN (${D.kills})` : `${def.name} IS BEATEN`);
      (D.beaten ??= {})[f.def] = 1;
    }, { pull: (x, y) => { f.x = x; f.y = y; }, hold: () => { if (f.st !== 'idle') set2(f, 'recover'); } });
  }

  // Flesheng's mites, Doodlum's scribbles, Circuitra's bugs
  for (const q of ws.pests ?? []) add(q.x, q.y, 14, 'q' + q.n, p => { if (!wears(state, q, p, 1, 10)) return; q.flash = 9; if (--q.hp <= 0) ws.pests = ws.pests.filter(o => o !== q); }, { pull: (x, y) => { q.x = x; q.y = y; }, push: (dx, dy) => { q.x += dx * 0.3; q.y += dy * 0.3; } });
  (ws.hounds ?? []).forEach((h, k) => add(h.x, h.y - 10, 24, 'h' + k, p => { ws.hounds = ws.hounds.filter(o => o !== h); say(p, 'RUBBED OUT!'); }, { pull: (x, y) => { h.x = x; h.y = y; }, push: (dx, dy) => { h.x += dx * 0.4; h.y += dy * 0.4; } }));
  (ws.bats ?? []).forEach((b, k) => add(b.x, b.y - 30, 24, 'w' + k, p => { ws.bats = ws.bats.filter(o => o !== b); say(p, 'RUBBED OUT!'); }, { pull: (x, y) => { b.x = x; b.y = y + 30; } }));
  (ws.bugs ?? []).forEach((b, k) => { if (!b.dead) add(b.x, b.y, 24, 'g' + k, p => { b.dead = 3000; ws.debugged++; say(p, 'DEBUGGED'); }, { pull: (x, y) => { b.x = x; b.y = y; } }); });

  // ---- the big ones ----
  const w = ws.wr;
  if (w && !['hidden', 'opening', 'emerging', 'sinking'].includes(w.state)) add(w.x, w.y, 60, 'wr', p => {
    if (!wears(state, w, p, 4, 30)) return;
    if (++w.wounds < 3) { say(p, `WOUNDED IT ${w.wounds}/3`); return set(w, 'hunting'); }
    Object.assign(w, { angry: false, x: w.mx, y: w.my });
    ws.wranglerBeaten = true;
    set(w, 'sinking');
    say(p, 'THE WRANGLER IS BEATEN');
  });
  const s = ws.shok;
  if (s && !['emerging', 'diving'].includes(s.state)) add(s.x, s.y, 120, 'sh', p => {
    if (!wears(state, s, p, 3, 30)) return;
    s.cuts = (s.cuts ?? 0) + 1;
    if (s.cuts < 3) return say(p, `A CUT ${s.cuts}/3`);
    ws.meat++;
    gain(state, p, 'shok_meat');
    say(p, '+1 SHOK MEAT');
    ws.shok = null;
    ws.wait = 1500;
  });
  const k = ws.king;
  if (k && k.hits !== undefined && !['rise', 'death'].includes(k.state)) add(k.x, k.y, 130, 'sk', (p, out) => {
    if (!wears(state, k, p, 5, 30)) return;
    k.pain = PAIN;
    if (++k.hits >= 3) {
      set(k, 'death');
      ws.shokkingBeaten = true;
      for (let i = 0; i < 5; i++) gain(state, p, 'shok_meat');
      for (const q of out) tell(q, 'The Shokking shudders from end to end and is still. The shore is yours: +5 shok meat.');
      return;
    }
    for (const q of out) say(q, `A DEEP CUT! ${k.hits}/3`);
    Object.assign(k, { ring: null, pools: null, cut: 0, leaps: 2 + k.hits });
    set(k, 'spit');
  });
  const spark = state.landed === 'Primer' ? state.primer.king : null;
  if (spark && !['wake', 'dying'].includes(spark.s)) add(spark.x, spark.y, 80, 'sp', p => {
    if (!wears(state, spark, p, 4, 30)) return;
    spark.cuts++;
    Object.assign(spark, { t: 0, n: 0, marks: [], lane: null, s: spark.cuts >= CUTS ? 'dying' : 'reel' });
    say(p, spark.cuts >= CUTS ? 'THE LAST STRING!' : `SNIP! ${CUTS - spark.cuts} STRINGS LEFT`);
  });
  const tide = ws.tide;
  if (tide && !['rise', 'dive', 'death'].includes(tide.state)) add(tide.x, tide.y, 160, 'ti', p => { if (wears(state, tide, p, 5, 30)) Tide.strike(ws, p); });
  const maw = ws.fight;
  if (maw && !['intro', 'sink', 'death'].includes(maw.state)) add(maw.state === 'stuck' ? maw.sx : maw.mx, maw.state === 'stuck' ? maw.sy : maw.my, 180, 'mw', p => {
    if (!wears(state, maw, p, 6, 30)) return;
    maw.hits++;
    set(maw, maw.hits >= SHARDS ? 'death' : 'sink');
    say(p, `A SHARD OF ITS CORE (${maw.hits}/${SHARDS})`);
  });
  const pm = ws.puppet;
  if (pm?.state === 'fight' && !pm.real && !pm.maw && (pm.me || pm.foe || pm.open > 0)) {
    const spot = Puppet.at(pm.me ? [pm.me.x, pm.me.y] : pm.foe ? [pm.foe.x, pm.foe.y] : pm.spot);
    add(spot.x, spot.y, 90, 'pm', (p, out) => { if (wears(state, pm, p, 4, 30)) Puppet.strike(state, ws, out); });
  }
  const b = ws.freeze?.boss; // the Pause: blows wind its clock back, though the last turn is yours to give
  if (b && b.state !== INTRO && b.state !== DYING && b.eyeX !== undefined) add(b.eyeX, b.eyeY, 110, 'pa', p => {
    if (!wears(state, b, p, 1, 30)) return;
    ws.clockBack = Math.min(WIND_TOTAL - 1, (ws.clockBack ?? 0) + 40);
    b.hit = 8;
    b.shake = Math.max(b.shake ?? 0, 10);
    say(p, 'ITS CLOCK SLIPS BACK');
  });
  return list;
}
const set2 = (f, st) => { f.st = st; f.t = 0; };
/** Everything that can be aimed at or hooked: the enemies, and the harmless animals too (a blow only startles those). */
export function targets(state) {
  const list = enemies(state), ws = state.worlds?.[state.landed];
  if (!ws) return list;
  const add = (x, y, r, key, pull, push, hit = () => {}) => list.push({ x, y, r, key, pull, push, hit });
  if (state.landed === 'Stormloom') FLIERS.forEach((_, k) => {
    const f = flierAt(k, state.tick, ws), mood = () => ((ws.cl ??= {})[k] ??= { ox: 0, oy: 0, mood: 0 });
    const move = (x, y) => { const c = mood(); c.ox += x - f.x; c.oy += y - f.y; c.held = { until: state.tick + 2, x, y }; c.stay = state.tick + 300; };
    add(f.x, f.y, 34, 'f' + k, move, (dx, dy) => { const c = mood(); c.ox += dx; c.oy += dy; }, () => { mood().mood = 1; });
  });
  for (const c of ws.herd ?? []) add(c.x, c.y, 30, 'c' + c.n, (x, y) => { c.x = x; c.y = y; }, (dx, dy) => { c.x += dx; c.y += dy; });
  (ws.snakes ?? []).forEach((s, k) => add(s.x, s.y, 24, 'n' + k, (x, y) => { s.x = x; s.y = y; s.body?.unshift([x, y]); if (s.body) s.body.length = Math.min(14, s.body.length); }));
  const cfg = WILDS[state.landed], near = Object.values(state.players).filter(p => p.area === 'planet');
  if (cfg && ws.wild && near.length) {
    const flip = y => (cfg.flips ? cfg.flips(ws, y) : y);
    for (const c of wildsOf(state.landed, WORLDS[state.landed]).beasts) {
      const at = beastAt(cfg, ws, c, state.tick), y = flip(at.y);
      if (!near.some(p => Math.hypot(p.x - at.x, p.y - y) < 900)) continue;
      add(at.x, y, 22, 'l' + c.i, (x, yy) => { ws.wild.pets[c.i] = { x, y: flip(yy), vx: 0, until: state.tick + 500 }; });
    }
  }
  return list;
}