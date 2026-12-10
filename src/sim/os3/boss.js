// The Soulmaw: a plain boss fight. It attacks the way it always has (osseon.js runs its patterns), and you hit it
// with your own moves while keeping out of the way. It has a health bar, so do you.

import { mawBegin, mawFight, MIN_CYCLE } from '../osseon.js';
import { ARENA_AT } from './map.js';
import { roster } from './battle.js';
import * as R from './roam.js';

const [CX, CY] = ARENA_AT;
export const BOSS_HP = 1100;
const HURT = { burst: 24, spines: 18, fire: 18, charge: 26, wave: 20 };
const say = (p, text) => { p.notice = text; p.noticeId++; };

export function start(state, ws, p) {
  const o = roster(state);
  R.ensure(ws);
  mawBegin(ws, [p]);
  p.os.mode = 'BOSS';
  Object.assign(p, { x: CX, y: CY + 300 });
  R.healFull(o, p);
  const hp = ws.final ? 1800 : BOSS_HP; // the last one is a good deal tougher
  ws.mobs = [{ id: 'boss', boss: true, k: 'boss', r: 60, x: CX, y: CY, hp, max: hp, tier: 0, s: 'rise', t: 0, hit: 0, how: 'boss' }];
  ws.shots = [];
  ws.traps = [];
  ws.falls = [];
  ws.maw = { was: 'intro' };
  say(p, `. HIT IT WITH EVERYTHING YOU HAVE, AND KEEP MOVING`);
}

const over = (ws, out) => {
  ws.maw = null;
  ws.mobs = (ws.mobs ?? []).filter(m => !m.boss);
  for (const p of out) if (p.os?.mode === 'BOSS') p.os.mode = 'OVERWORLD';
};

export function tick(state, ws, out) {
  if (!ws.maw && !ws.fight) return;
  const o = roster(state), boss = ws.mobs?.find(m => m.boss), f = ws.fight;
  if (!f || !boss) { ws.fight = null; return over(ws, out); } // beaten, or you were carried off
  mawFight(state, ws, out, p => R.wound(ws, o, p, f.state === 'attack' ? HURT[f.attack] ?? 20 : 20));
  if (!ws.fight) { // it died, or there is nobody left in the ring
    if (ws.slain) {
      ws.sea = true;
      ws.ended = (ws.ended ?? 0) + 1;
      o.glint += 100;
    }
    return over(ws, out);
  }
  const inside = out.filter(p => p.os?.mode === 'BOSS');
  // hurt enough, and it dives and comes back angrier
  const phase = boss.hp > boss.max * 2 / 3 ? 0 : boss.hp > boss.max / 3 ? 1 : 2;
  if (boss.hp <= 0 && f.state !== 'death') { f.hits = 3; f.state = 'death'; f.t = 0; f.marks = null; }
  else if (phase > f.hits && f.state !== 'death') {
    f.hits = phase;
    [f.sx, f.sy] = [boss.x, boss.y];
    f.state = 'sink'; f.t = 0; f.marks = null;
    for (const p of inside) say(p, phase === 1 ? 'IT SCREAMS AND DIVES. IT IS FASTER NOW' : 'ONE LAST FRENZY');
  }
  if (f.state === 'stuck' && ws.maw.was !== 'stuck') for (const p of inside) say(p, 'IT IS DOWN! HIT IT NOW, IT TAKES DOUBLE');
  if (f.state === 'stuck' && boss.hp < boss.last) boss.hp -= boss.last - boss.hp;
  if (boss.hp < boss.last && (f.state === 'chase' || f.state === 'attack')) boss.wear = (boss.wear ?? 0) + boss.last - boss.hp;
  if (boss.wear >= 190 && f.state === 'chase' && boss.hp > 0) { // hurt it enough and it crashes down, wide open
    boss.wear = 0;
    [f.sx, f.sy] = [Math.round(boss.x), Math.round(boss.y)];
    f.state = 'shadow'; f.t = 0;
  }
  if (f.state === 'stuck' && f.t >= 250) f.t = 480; // five seconds, then it is back up
  boss.last = boss.hp;
  ws.maw.was = f.state;
  // where your blows have to land
  const down = f.state === 'stuck';
  boss.x = down ? f.sx : f.mx;
  boss.y = down ? f.sy : f.my;
  boss.s = f.state === 'chase' || f.state === 'attack' || down ? 'stalk' : 'rise';
}
