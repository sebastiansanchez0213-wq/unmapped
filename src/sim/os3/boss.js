// The Soulmaw, exactly as it was (osseon.js runs its attacks), with the planet's verb on top: it DISSOLVES the floor of
// the ring, you REGROW it with soul sand, and your aliens fight beside you on their own.

import { mawBegin, mawFight, ARENA, MIN_CYCLE } from '../osseon.js';
import { ARENA_AT } from './map.js';
import { roster } from './battle.js';
import { SPECIES } from './data.js';
import { nextRandom } from '../rng.js';

const [CX, CY] = ARENA_AT;
export const HOLE = 62, WARN = 90, MOTE_NEED = 1;
const say = (p, text) => { p.notice = text; p.noticeId++; };

export function start(state, ws, p) {
  const o = roster(state);
  mawBegin(ws, [p]);
  p.os.mode = 'BOSS';
  Object.assign(p, { x: CX, y: CY + 300 });
  ws.maw = {
    sand: 3, holes: [], motes: [], sprouts: [], bolts: [], moated: false,
    allies: o.party.slice(0, 3).map((m, i) => ({ sp: m.sp, x: CX - 160 + i * 160, y: CY + 340, cd: 80 + i * 35, down: 0 })),
  };
  say(p, 'THE SOULMAW WAKES. IT EATS THE FLOOR: WALK OVER SAND MOTES AND PRESS K TO REGROW IT');
}

const spot = (state, r) => { const a = nextRandom(state) * 6.283, d = Math.sqrt(nextRandom(state)) * r; return [Math.round(CX + Math.cos(a) * d), Math.round(CY + Math.sin(a) * d)]; };

export function tick(state, ws, out) {
  const w = ws.maw;
  if (ws.fight) mawFight(state, ws, out);
  if (!w) return;
  const f = ws.fight;
  if (!f) { // over, one way or the other
    ws.maw = null;
    for (const p of out) if (p.os?.mode === 'BOSS') {
      p.os.mode = 'OVERWORLD';
      if (ws.slain) {
        ws.ended++;
        p.talk = { n: (p.talk?.n ?? 0) + 1, lines: ['The Soulmaw sinks, and the sand closes over it for good. In the hollow it leaves: THE SOUL CRESCENT.', 'The rocket will fly now. DERMA waits... TO BE CONTINUED.'] };
      }
    }
    return;
  }
  const inside = out.filter(p => Math.hypot(p.x - CX, p.y - CY) <= ARENA);
  if (!inside.length) return;
  const target = inside[0], phase = Math.min(2, f.hits);
  // dissolve: a pool boils up near you, then the floor there is gone
  if ((f.state === 'chase' || f.state === 'attack') && f.t % [130, 105, 85][phase] === 40 && w.holes.length < 16) {
    const near = nextRandom(state) < 0.55;
    const [x, y] = near ? [Math.round(target.x + (nextRandom(state) - 0.5) * 150), Math.round(target.y + (nextRandom(state) - 0.5) * 150)] : spot(state, ARENA - 100);
    w.holes.push({ x, y, t: 0 });
    if (w.motes.length < 3) w.motes.push(spot(state, ARENA - 110));
  }
  if (f.t % 240 === 5 && w.motes.length < 2) w.motes.push(spot(state, ARENA - 110));
  // when it lies open, the acid closes round its core: the ground has to be given back first
  if (f.state === 'stuck' && !w.moated) {
    w.moated = true;
    w.holes.push({ x: Math.round(f.sx), y: Math.round(f.sy), t: WARN, moat: true });
    w.sand = Math.max(w.sand, 1);
    for (const p of inside) say(p, 'ITS CORE LIES IN ACID. PRESS K BESIDE IT TO REGROW THE GROUND, THEN E');
  } else if (f.state !== 'stuck' && w.moated) { w.moated = false; w.holes = w.holes.filter(h => !h.moat); }
  for (const h of w.holes) h.t++;
  w.holes = w.holes.filter(h => h.moat || h.t < 1500);
  w.motes = w.motes.filter(([x, y]) => {
    if (!inside.some(p => Math.hypot(p.x - x, p.y - y) < 36)) return true;
    w.sand++;
    return false;
  });
  for (const p of inside) {
    if (p.hover?.on || p.untouched || p.frozen > 0) continue;
    if (w.holes.some(h => !h.moat && h.t > WARN && Math.hypot(p.x - h.x, p.y - h.y) < HOLE - 16)) {
      Object.assign(p, { x: CX, y: CY + 760, frozen: 60, zapped: (p.zapped ?? 0) + 1 });
      say(p, 'THE ACID TOOK YOUR FEET. HEAL UP AND WAKE IT AGAIN');
    }
  }
  // your aliens: circle the maw (or its open core), keep out of the pools, strike when they can
  const [bx, by] = f.state === 'stuck' ? [f.sx, f.sy] : [f.mx, f.my];
  w.allies.forEach((al, i) => {
    if (al.down > 0) { al.down--; return; }
    const a = state.tick / 90 + i * 2.1;
    let tx = bx + Math.cos(a) * 140, ty = by + Math.sin(a) * 105;
    for (const h of w.holes) if (Math.hypot(tx - h.x, ty - h.y) < HOLE + 20) { tx += (tx - h.x) * 0.9; ty += (ty - h.y) * 0.9; }
    const d = Math.hypot(tx - CX, ty - CY);
    if (d > ARENA - 70) { tx = CX + (tx - CX) / d * (ARENA - 70); ty = CY + (ty - CY) / d * (ARENA - 70); }
    const dx = tx - al.x, dy = ty - al.y, far = Math.hypot(dx, dy) || 1, v = Math.min(far, SPECIES[al.sp].speed);
    al.x += dx / far * v; al.y += dy / far * v;
    if (f.attack === 'charge' && f.state === 'attack' && Math.hypot(al.x - f.mx, al.y - f.my) < 50) al.down = 150;
    if (--al.cd <= 0 && Math.hypot(al.x - bx, al.y - by) < 240 && f.state !== 'intro' && f.state !== 'death') {
      al.cd = 70;
      w.bolts.push({ x: al.x, y: al.y - 16, tx: bx, ty: by - 20, t: 14, col: SPECIES[al.sp].col });
      if (f.state === 'chase' || f.state === 'attack') f.cycle = Math.min(MIN_CYCLE, f.cycle + 55); // wearing its shell thin
    }
  });
  for (const b of w.bolts) b.t--;
  w.bolts = w.bolts.filter(b => b.t > 0);
  for (const s of w.sprouts) s.t--;
  w.sprouts = w.sprouts.filter(s => s.t > 0);
}

/** Your own attack: acid at range, or the knife close up. */
export function strike(state, ws, p, k) {
  const f = ws.fight, w = ws.maw, o = roster(state);
  if (!w || (w.cool ?? 0) > ws.clock || f.state === 'intro' || f.state === 'death') return null;
  const [bx, by] = f.state === 'stuck' ? [f.sx, f.sy] : [f.mx, f.my], d = Math.hypot(p.x - bx, p.y - by);
  if (k === 1) { if (o.acid < 1) return 'NO ACID FLASKS LEFT'; if (d > 420) return null; o.acid--; }
  else if (d > 110) return null;
  w.cool = ws.clock + (k === 1 ? 35 : 20);
  w.bolts.push({ x: p.x, y: p.y - 20, tx: bx, ty: by - 20, t: 14, col: k === 1 ? [120, 240, 255] : [255, 255, 255] });
  if (f.state === 'chase' || f.state === 'attack') f.cycle = Math.min(MIN_CYCLE, f.cycle + (k === 1 ? 90 : 60));
  return null;
}

/** Regrow: pour soul sand into the nearest pool. */
export function regrow(ws, p) {
  const w = ws.maw;
  if (!w) return null;
  if (w.sand < MOTE_NEED) return 'NO SOUL SAND. WALK OVER A MOTE';
  const h = w.holes.filter(h => Math.hypot(p.x - h.x, p.y - h.y) < HOLE + 100).sort((a, b) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(p.x - b.x, p.y - b.y))[0];
  if (!h) return 'NOTHING DISSOLVED CLOSE BY';
  w.sand--;
  w.holes.splice(w.holes.indexOf(h), 1);
  w.sprouts.push({ x: h.x, y: h.y, t: 45 });
  if (ws.fight && ws.fight.state !== 'stuck') ws.fight.cycle = Math.min(MIN_CYCLE, ws.fight.cycle + 260); // it hates that
  return null;
}

export function takeCore(ws, p) {
  const f = ws.fight, w = ws.maw;
  if (w?.holes.some(h => h.moat)) return say(p, 'THE CORE IS UNDER ACID. REGROW THE GROUND FIRST (K)');
  f.hits++;
  f.state = f.hits >= 3 ? 'death' : 'sink';
  f.t = 0;
  say(p, `A SHARD OF ITS CORE (${f.hits}/3)`);
}
