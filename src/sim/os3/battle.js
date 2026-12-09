// Real-time fights: nothing takes turns. You steer whoever is on the field; the other side moves and attacks on its
// own cooldowns, and every attack of theirs is shown before it lands. Plain data in, plain data out.

import { SPECIES, MOVES, matchup } from './data.js';
import { nextRandom } from '../rng.js';

export const AW = 520, AH = 200, DODGE = 14, DODGE_CD = 46, HASTE = 0.72;
export const TIDE = 280, WARN = 70, SWEEP = 70;
/** Where the wave is, or null between waves. */
export const waveAt = b => { const k = b.t % TIDE - (TIDE - SWEEP); return k < 0 ? null : -AW - 60 + k / SWEEP * (AW * 2 + 120); };

// ---- the roster (shared by every planet) ----
export const maxHp = m => Math.round(SPECIES[m.sp].hp * (1 + (m.lvl - 1) * 0.09) * (m.tough ?? 1));
export const make = (sp, lvl) => { const m = { sp, lvl, xp: 0, hp: 0 }; m.hp = maxHp(m); return m; };
const NOW = { ashhound: 'drift', gravehound: 'drift', lampgrub: 'wick', lanternwyrm: 'wick', raylet: 'parasol', driftray: 'parasol', knuckle: 'duskhorn', marrowmole: 'duskhorn', vitrick: 'wick', vitriarch: 'wick', wisp: 'parasol', seraphlux: 'parasol', clattercrab: 'duskhorn', tidesquib: 'parasol', stilt: 'drift', orbmaw: 'duskhorn' };
function renewed(o) {
  for (const list of [o.party, o.box]) list.forEach((m, i) => { if (NOW[m.sp]) list[i] = make(NOW[m.sp], m.lvl); });
  return o;
}
export const roster = state => renewed(state.os ??= { glint: 60, orb: 8, acid: 20, salve: 2, party: [], box: [], seals: [], beaten: {}, hp: 100, last: 'gloamhold', seen: {} });
export const YOU_HP = o => 100 + o.seals.length * 20;
export const healAll = o => { o.hp = YOU_HP(o); for (const m of [...o.party, ...o.box]) m.hp = maxHp(m); };
export const toolsOf = o => new Set([...o.party, ...o.box].map(m => SPECIES[m.sp].tool).filter(Boolean));
const power = lvl => 1 + (lvl - 1) * 0.07;

/** Experience for one of your aliens; returns what to say about it. */
export function grow(m, xp) {
  const said = [];
  m.xp += xp;
  while (m.xp >= m.lvl * 14) {
    m.xp -= m.lvl * 14;
    m.lvl++;
    const s = SPECIES[m.sp];
    if (s.evo && m.lvl >= s.evo[0]) {
      const was = s.name, share = m.hp / maxHp(m);
      m.sp = s.evo[1];
      m.hp = Math.round(maxHp(m) * Math.max(share, 0.6));
      const now = SPECIES[m.sp];
      said.push(`${was} CHANGES SHAPE: IT IS A ${now.name} NOW, AND LEARNS ${MOVES[now.moves.at(-1)].name}!`);
    } else { m.hp = Math.min(maxHp(m), m.hp + 8); said.push(`${SPECIES[m.sp].name} REACHED LEVEL ${m.lvl}.`); }
  }
  return said;
}

// ---- starting one ----
const foe = ([sp, lvl]) => { // the other side is tougher than one of your own
  const m = { ...make(sp, lvl), tough: 2.5, x: 300, y: 0, cd: 30, tele: null, hurt: 0, stun: 0 };
  m.hp = maxHp(m);
  return m;
};

/** kind: 'wild' (can be caught), 'trainer', 'trial'. */
export function begin(o, kind, team, info = {}) {
  o.seen ??= {};
  for (const [sp] of team) o.seen[sp] = 1;
  const lead = o.party.findIndex(m => m.hp > 0);
  return { kind, ...info, foes: team.map(foe), f: 0, me: lead + 1, x: -300, y: 0, fx: 1, fy: 0, cd: {}, dodge: 0, dcd: 0, hurt: 0, shots: [], pops: [], orb: null, t: 0, over: null, wait: 30, msg: '' };
}

/** Who is on the field for you: 0 is you yourself, 1.. are your aliens. */
export const actor = (o, b) => (b.me === 0
  ? { name: 'YOU', moves: ['knife', 'flask'], speed: 5.6, lvl: 1 + o.seals.length * 2, hp: o.hp, max: YOU_HP(o) }
  : { ...o.party[b.me - 1], name: SPECIES[o.party[b.me - 1].sp].name, moves: SPECIES[o.party[b.me - 1].sp].moves, speed: SPECIES[o.party[b.me - 1].sp].speed * 1.4, max: maxHp(o.party[b.me - 1]) });
const wound = (o, b, n) => { if (b.float > 0) return; const t = b.me === 0 ? o : o.party[b.me - 1]; t.hp = Math.max(0, t.hp - n); };
const clamp = a => { a.x = Math.max(-AW, Math.min(AW, a.x)); a.y = Math.max(-AH, Math.min(AH, a.y)); };
const pop = (b, x, y, text, col) => b.pops.push({ x, y, text, col, t: 40 });
const LASTS = { slash: 18, nova: 36, hit: 20, warp: 24, bloom: 48, cast: 16 };
/** A piece of animation for the screen to draw: what, where, in what colour. */
const spark = (b, k, x, y, col = [255, 255, 255], more) => (b.vfx ??= []).push({ k, x, y, col, t: 0, of: LASTS[k], ...more });

function hitFoe(b, e, n, stun) {
  const match = matchup(b.mine, SPECIES[e.sp].type);
  n = Math.round(n * match);
  if (match !== 1) b.msg = match > 1 ? 'A GOOD MATCH! IT HITS HARD.' : 'A BAD MATCH. IT BARELY FEELS IT.';
  n = Math.round(n);
  e.hp = Math.max(0, e.hp - n);
  e.hurt = 10;
  if (stun) { e.stun = stun; e.tele = null; }
  pop(b, e.x, e.y - 40, String(n), [255, 240, 160]);
  spark(b, 'hit', e.x, e.y - 14, [255, 236, 150]);
  b.shake = Math.min(14, 4 + n / 3);
}

/** Sends off a move's shot, or shots, from (x, y) towards (ux, uy). */
function fire(b, x, y, ux, uy, m, speed, more) {
  for (const turn of m.fan ?? [0]) {
    const a = Math.atan2(uy, ux) + turn, vx = Math.cos(a) * speed, vy = Math.sin(a) * speed;
    b.shots.push({ x, y, vx, vy, col: m.col, home: m.home, ...(m.back ? { ax: Math.cos(a) * m.back, ay: Math.sin(a) * m.back } : {}), ...more });
  }
}

const shove = (b, e, n) => { const dx = e.x - b.x, dy = e.y - b.y, d = Math.hypot(dx, dy) || 1; e.x += dx / d * n; e.y += dy / d * n; clamp(e); e.tele = null; };
const drop = (b, x, y, t, dmg, col) => (b.falls ??= []).push({ x, y, t, of: t, dmg, col });
function heal(o, b, n) {
  const t = b.me === 0 ? o : o.party[b.me - 1];
  n = Math.min(actor(o, b).max - t.hp, n);
  if (n > 0) { t.hp += n; pop(b, b.x, b.y - 40, `+${n}`, [150, 255, 190]); }
}
/** Traps lying in wait, things on their way down, and anyone up in the air. */
function leftovers(b, e) {
  b.traps = (b.traps ?? []).filter(q => {
    if (--q.t <= 0) return false;
    if (e.held || Math.hypot(e.x - q.x, e.y - q.y) > 46) return true;
    hitFoe(b, e, q.dmg, q.stun); spark(b, 'nova', q.x, q.y, q.col, { r: 70 });
    return false;
  });
  b.falls = (b.falls ?? []).filter(q => {
    if (--q.t > 0) return true;
    spark(b, 'nova', q.x, q.y, q.col, { r: 44 });
    if (!e.held && Math.hypot(e.x - q.x, e.y - q.y) < 52) hitFoe(b, e, q.dmg);
    return false;
  });
  if (b.float > 0) {
    b.float--;
    if (b.scorch && b.float % 26 === 0 && Math.hypot(e.x - b.x, e.y - b.y) < b.scorch.range) { hitFoe(b, e, b.scorch.dmg); spark(b, 'nova', b.x, b.y, b.scorch.col, { r: b.scorch.range }); }
    if (!b.float) b.scorch = null;
  }
}

/** Your attack k (0 the quick one, 1 and 2 the others). Returns why not, or null. */
export function attack(o, b, k) {
  if (b.over || b.wait > 0) return null;
  const me = actor(o, b), id = me.moves[k];
  if (!id || (b.cd[`${b.me}${id}`] ?? 0) > 0) return null;
  const m = MOVES[id], e = b.foes[b.f], dmg = m.dmg * power(me.lvl);
  if (m.acid) { if (o.acid < 1) return 'NO ACID FLASKS LEFT'; o.acid--; }
  b.cd[`${b.me}${id}`] = Math.round(m.cd * HASTE);
  const dx = e.x - b.x, dy = e.y - b.y, d = Math.hypot(dx, dy) || 1;
  b.fx = dx / d; b.fy = dy / d; // you face what you fight
  if (m.kind === 'melee') {
    spark(b, 'slash', b.x + b.fx * 44, b.y + b.fy * 44 - 10, m.col, { a: Math.atan2(b.fy, b.fx) });
    if (d < m.range + 28) {
      const was = e.hp;
      hitFoe(b, e, dmg);
      if (m.drain) heal(o, b, Math.round((was - e.hp) * m.drain));
      if (m.push) shove(b, e, m.push);
    }
  }
  else if (m.kind === 'trap') { (b.traps ??= []).push({ x: b.x, y: b.y, t: 700, dmg, stun: m.stun, col: m.col }); if (b.traps.length > 3) b.traps.shift(); }
  else if (m.kind === 'rain') for (let i = 0; i < m.drops; i++) drop(b, e.x + (i ? Math.cos(i * 2.4) * m.spread : 0), e.y + (i ? Math.sin(i * 2.4) * m.spread * 0.6 : 0), 22 + i * 9, dmg, m.col);
  else if (m.kind === 'march') for (let i = 1; i <= m.drops; i++) drop(b, b.x + b.fx * i * 62, b.y + b.fy * i * 62, 6 + i * 6, dmg, m.col);
  else if (m.kind === 'float') { b.float = m.time; b.scorch = { range: m.range, dmg: dmg / 3, col: m.col }; spark(b, 'bloom', b.x, b.y, m.col); }
  else if (m.kind === 'flip') {
    spark(b, 'warp', b.x, b.y - 14, m.col, { dx: dx * 1.6, dy: dy * 1.6 });
    b.x = e.x + b.fx * 80; b.y = e.y + b.fy * 80; clamp(b); b.fx = -b.fx; b.fy = -b.fy;
    spark(b, 'slash', e.x, e.y - 14, m.col, { a: Math.atan2(b.fy, b.fx) }); hitFoe(b, e, dmg); b.float = 14;
  }
  else if (m.kind === 'shot') spark(b, 'cast', b.x + b.fx * 24, b.y - 14, m.col), fire(b, b.x, b.y - 14, b.fx, b.fy, m, m.speed, { dmg, stun: m.stun, mine: true, t: 110 });
  else if (m.kind === 'burst') {
    spark(b, 'nova', b.x, b.y, m.col, { r: m.range }); b.shake = 8;
    if (d < m.range + 24) { hitFoe(b, e, dmg, m.stun); if (m.push) shove(b, e, m.push); }
    if (m.heal) { const t = b.me === 0 ? o : o.party[b.me - 1], n = Math.round(Math.min(me.max - t.hp, m.heal * power(me.lvl))); t.hp += n; pop(b, b.x, b.y - 40, `+${n}`, [150, 255, 190]); spark(b, 'bloom', b.x, b.y, m.col); }
  }
  else if (m.kind === 'dash') { spark(b, 'warp', b.x, b.y - 14, m.col, { dx: b.fx * m.range, dy: b.fy * m.range }); b.dash = { t: 12, vx: b.fx * m.range / 12, vy: b.fy * m.range / 12, dmg }; }
  else if (m.kind === 'heal') {
    const t = b.me === 0 ? o : o.party[b.me - 1], n = Math.round(Math.min(me.max - t.hp, dmg));
    t.hp += n; pop(b, b.x, b.y - 40, `+${n}`, [150, 255, 190]); spark(b, 'bloom', b.x, b.y, m.col);
  }
  return null;
}

export function dodge(b, kx, ky) {
  if (b.over || b.dcd > 0) return;
  const d = Math.hypot(kx, ky);
  b.roll = d ? [kx / d, ky / d] : [-b.fx, -b.fy];
  b.dodge = DODGE; b.dcd = DODGE_CD;
  spark(b, 'warp', b.x, b.y - 14, [255, 226, 160], { dx: b.roll[0] * 270, dy: b.roll[1] * 270 });
}

export function swap(o, b, to) {
  if (b.over || to === b.me || to > o.party.length || (to > 0 && o.party[to - 1].hp <= 0)) return false;
  b.me = to; b.hurt = 20; b.float = 0; b.scorch = null;
  spark(b, 'bloom', b.x, b.y, [220, 250, 255]);
  return true;
}

/** The Jelly Orb: the weaker it is, the better the odds. */
export function throwOrb(o, b) {
  if (b.over || b.orb) return null;
  if (b.kind !== 'wild') return 'THAT ONE ALREADY HAS A FRIEND';
  if (o.orb < 1) return 'NO JELLY ORBS LEFT';
  o.orb--;
  b.orb = { x: b.x, y: b.y - 20, t: 0, phase: 'fly', shakes: 0 };
  return null;
}

function orbTick(state, o, b) {
  const orb = b.orb, e = b.foes[b.f];
  orb.t++;
  if (orb.phase === 'fly') {
    orb.x += (e.x - orb.x) * 0.16; orb.y += (e.y - orb.y) * 0.16;
    if (orb.t >= 24) {
      const share = e.hp / maxHp(e), odds = share > 0.6 ? 0 : Math.min(0.97, (1 - share) * (SPECIES[e.sp].catch ?? 0.8) * 1.15 + (e.stun > 0 ? 0.12 : 0));
      orb.sure = nextRandom(state) < odds;
      orb.phase = 'hold'; orb.t = 0; e.tele = null; e.held = true;
      orb.x = e.x; orb.y = e.y;
    }
  } else if (orb.t % 30 === 0) {
    orb.shakes++;
    if (orb.sure && orb.shakes >= 3) { b.over = 'caught'; b.wait = 90; e.hp = Math.max(1, e.hp); }
    else if (!orb.sure && orb.shakes >= 2) { b.orb = null; e.held = false; e.cd = 30; pop(b, e.x, e.y - 50, 'IT BROKE OUT!', [255, 190, 190]); }
  }
}

function foeTick(state, o, b, e) {
  if (e.held) return;
  if (e.stun > 0) { e.stun--; return; }
  const s = SPECIES[e.sp], dx = b.x - e.x, dy = b.y - e.y, d = Math.hypot(dx, dy) || 1;
  const t = e.tele;
  if (t) {
    if (--t.t > 0) return;
    const m = MOVES[t.id], dmg = Math.round(m.dmg * power(e.lvl) * 1.55 * matchup(SPECIES[e.sp].type, b.mine));
    const strike = () => { if (b.dodge <= 0) { wound(o, b, dmg); b.hurt = 16; b.shake = 10; spark(b, 'hit', b.x, b.y - 14, [255, 120, 120]); pop(b, b.x, b.y - 40, String(dmg), [255, 130, 130]); } else pop(b, b.x, b.y - 40, 'DODGED', [190, 240, 255]); };
    if (m.kind === 'melee' || m.kind === 'burst') { spark(b, m.kind === 'melee' ? 'slash' : 'nova', t.x, t.y - 10, m.col, { r: t.r, a: Math.atan2(t.uy, t.ux) }); if (Math.hypot(b.x - t.x, b.y - t.y) < t.r + 14) strike(); }
    else if (m.kind === 'shot') spark(b, 'cast', e.x, e.y - 14, m.col), fire(b, e.x, e.y - 14, t.ux, t.uy, m, m.speed * 1.1, { dmg, t: 130 });
    else if (m.kind === 'dash') { spark(b, 'warp', e.x, e.y - 14, m.col, { dx: t.ux * (m.range + 60), dy: t.uy * (m.range + 60) }); e.dash = { t: 14, vx: t.ux * (m.range + 60) / 14, vy: t.uy * (m.range + 60) / 14, dmg }; }
    else if (m.kind === 'heal') { const n = Math.round(Math.min(maxHp(e) - e.hp, m.dmg)); e.hp += n; pop(b, e.x, e.y - 40, `+${n}`, [150, 255, 190]); }
    e.tele = null;
    e.cd = Math.max(18, Math.round(m.cd * 0.25));
    return;
  }
  if (e.dash) {
    e.x += e.dash.vx; e.y += e.dash.vy; clamp(e);
    if (!e.dash.done && b.dodge <= 0 && Math.hypot(b.x - e.x, b.y - e.y) < 46) { e.dash.done = true; wound(o, b, e.dash.dmg); b.hurt = 16; pop(b, b.x, b.y - 40, String(e.dash.dmg), [255, 130, 130]); }
    if (--e.dash.t <= 0) e.dash = null;
    return;
  }
  // keep the distance its attacks like, circling as it goes
  const shooter = MOVES[s.moves[0]].kind === 'shot' || MOVES[s.moves.at(-1)].kind === 'shot';
  const want = shooter ? 210 : 70, push = d > want + 20 ? 1 : d < want - 40 ? -0.7 : 0, side = Math.sin(b.t / 50 + b.f * 2) * 0.6;
  e.x += (dx / d * push - dy / d * side) * s.speed * 1.25;
  e.y += (dy / d * push + dx / d * side) * s.speed * 1.25;
  clamp(e);
  if (--e.cd > 0) return;
  const choose = s.moves.filter(id => { const m = MOVES[id]; return m.kind === 'melee' ? d < 110 : m.kind === 'burst' ? d < m.range + 70 : m.kind === 'heal' ? e.hp < maxHp(e) * 0.55 : true; });
  if (!choose.length) { e.cd = 8; return; }
  const id = choose[Math.floor(nextRandom(state) * choose.length)], m = MOVES[id];
  const lead = m.kind === 'melee' ? { x: e.x + dx / d * 46, y: e.y + dy / d * 46, r: 46 } : m.kind === 'burst' ? { x: e.x, y: e.y, r: m.range } : {};
  e.tele = { id, t: m.kind === 'melee' ? 16 : 24, of: m.kind === 'melee' ? 16 : 24, ux: dx / d, uy: dy / d, ...lead };
}

/** One tick. Returns a list of things to say; sets b.over to 'won', 'lost', 'caught' or 'fled'. */
export function tick(state, o, b, keys) {
  b.mine = b.me ? SPECIES[o.party[b.me - 1].sp].type : null; // which type of yours is out
  b.t++;
  for (const p of b.pops) p.t--;
  for (const v of b.vfx ??= []) v.t++;
  b.vfx = b.vfx.filter(v => v.t < v.of);
  if (b.shake > 0) b.shake = Math.max(0, b.shake - 1);
  b.pops = b.pops.filter(p => p.t > 0);
  if (b.over) { b.wait--; return; }
  for (const k in b.cd) if (b.cd[k] > 0) b.cd[k]--;
  if (b.dcd > 0) b.dcd--;
  if (b.hurt > 0) b.hurt--;
  if (b.wait > 0) { b.wait--; return; } // a breath before it starts
  const me = actor(o, b), e = b.foes[b.f];
  leftovers(b, e);
  if (b.tide) { // out on the water a wave sweeps the field every few seconds: roll through it
    const wave = waveAt(b);
    if (wave !== null && b.washed !== Math.floor(b.t / TIDE) && b.dodge <= 0 && Math.abs(b.x - wave) < 34) {
      b.washed = Math.floor(b.t / TIDE);
      wound(o, b, 12); b.hurt = 16; b.shake = 10; b.x += 90; clamp(b);
      pop(b, b.x, b.y - 40, 'SWEPT!', [150, 230, 255]);
    }
  }  if (e.hurt > 0) e.hurt--;
  // your feet
  const kx = keys?.x ?? 0, ky = keys?.y ?? 0, n = kx && ky ? 0.707 : 1;
  if (b.dodge > 0) { b.dodge--; b.x += b.roll[0] * 20; b.y += b.roll[1] * 20; }
  else if (b.dash) {
    b.x += b.dash.vx; b.y += b.dash.vy;
    if (!b.dash.done && Math.hypot(b.x - e.x, b.y - e.y) < 54) { b.dash.done = true; hitFoe(b, e, b.dash.dmg); }
    if (--b.dash.t <= 0) b.dash = null;
  } else { b.x += kx * me.speed * n; b.y += ky * me.speed * n; if (kx || ky) { b.fx = kx * n; b.fy = ky * n; } }
  clamp(b);
  if (b.orb) orbTick(state, o, b);
  if (!b.over) foeTick(state, o, b, e);
  const gap = Math.hypot(e.x - b.x, e.y - b.y) || 1;
  if (gap < 56 && b.dodge <= 0 && !e.held) { const px = (e.x - b.x) / gap * (56 - gap) / 2, py = (e.y - b.y) / gap * (56 - gap) / 2; e.x += px; e.y += py; b.x -= px; b.y -= py; clamp(e); clamp(b); }
  for (const s of b.shots) {
    if (s.home) { // it bends towards whoever it is after
      const to = s.mine ? e : b, dx = to.x - s.x, dy = to.y - 14 - s.y, d = Math.hypot(dx, dy) || 1, v = Math.hypot(s.vx, s.vy);
      s.vx += (dx / d * v - s.vx) * s.home; s.vy += (dy / d * v - s.vy) * s.home;
    }
    if (s.ax !== undefined) { s.vx -= s.ax; s.vy -= s.ay; } // it slows, turns and comes back
    s.x += s.vx; s.y += s.vy; s.t--;
    if (s.mine && !e.held && Math.hypot(s.x - e.x, s.y - e.y + 14) < 34) { hitFoe(b, e, s.dmg, s.stun); s.t = 0; }
    else if (!s.mine && b.dodge <= 0 && Math.hypot(s.x - b.x, s.y - b.y + 14) < 24) { wound(o, b, s.dmg); b.hurt = 16; pop(b, b.x, b.y - 40, String(s.dmg), [255, 130, 130]); s.t = 0; }
  }
  b.shots = b.shots.filter(s => s.t > 0 && Math.abs(s.x) < AW + 60 && Math.abs(s.y) < AH + 60);
  if (b.over) return;
  if (e.hp <= 0) {
    if (b.f < b.foes.length - 1) { b.f++; b.wait = 45; b.shots = []; b.msg = `THEY SEND OUT ${SPECIES[b.foes[b.f].sp].name}`; }
    else { b.over = 'won'; b.wait = 80; }
  } else if (actor(o, b).hp <= 0) {
    const next = o.party.findIndex(m => m.hp > 0);
    if (next >= 0) swap(o, b, next + 1);
    else if (o.hp > 0) swap(o, b, 0);
    else { b.over = 'lost'; b.wait = 90; }
    b.shots = [];
  }
}
