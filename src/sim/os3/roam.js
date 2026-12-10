// Free roam fighting: aliens come up out of the ground while you walk and go for you, right there. No battle screen,
// nothing to catch. You fight with your own moves, and every level you choose one of two new ones.

import * as M from './map.js';
import { SPECIES } from './data.js';
import { nextRandom } from '../rng.js';

export const MOVES = {
  slash: { name: 'BONE SLASH', kind: 'arc', dmg: 14, cd: 18, range: 100, icon: 'knife', col: [255, 236, 200], desc: 'A QUICK CUT IN FRONT OF YOU' },
  twin: { name: 'TWIN SLASH', kind: 'arc', dmg: 24, cd: 18, range: 105, icon: 'rend', col: [255, 214, 150], desc: 'TWO CUTS AT ONCE. HITS MUCH HARDER' },
  cleave: { name: 'FULL CIRCLE', kind: 'ring', dmg: 19, cd: 22, range: 125, icon: 'flare', col: [255, 236, 200], desc: 'CUTS EVERYTHING ALL AROUND YOU' },
  spike: { name: 'BONE SPIKE', kind: 'shot', dmg: 30, cd: 45, fan: [0], speed: 13, icon: 'shard', col: [250, 240, 214], desc: 'THROW A SPIKE A LONG WAY' },
  quake: { name: 'GROUND POUND', kind: 'ring', dmg: 22, cd: 95, range: 170, stun: 60, icon: 'slam', col: [214, 176, 120], desc: 'STUNS EVERYTHING NEAR YOU' },
  wire: { name: 'TRIPWIRE', kind: 'trap', dmg: 55, cd: 110, stun: 90, icon: 'ember', col: [255, 140, 50], desc: 'LEAVE A TRAP THEY WALK INTO' },
  leech: { name: 'LEECH BITE', kind: 'arc', dmg: 26, cd: 100, range: 120, heal: 24, icon: 'bite', col: [150, 230, 190], desc: 'BITE THEM AND HEAL YOURSELF' },
  rain: { name: 'EMBER RAIN', kind: 'rain', dmg: 24, cd: 110, drops: 6, icon: 'ember', col: [255, 160, 60], desc: 'FIRE FALLS ON THE NEAREST ONE' },
  seekers: { name: 'SOUL SEEKERS', kind: 'shot', dmg: 16, cd: 100, fan: [-1.2, -0.4, 0.4, 1.2], speed: 8, home: 0.15, icon: 'comet', col: [190, 150, 255], desc: 'FOUR SHOTS THAT HUNT THEM DOWN' },
  scream: { name: 'BONE SCREAM', kind: 'ring', dmg: 18, cd: 120, range: 230, push: 190, icon: 'gaze', col: [236, 222, 190], desc: 'BLOWS THEM ALL FAR AWAY' },
  flip: { name: 'BACKSTAB', kind: 'flip', dmg: 52, cd: 95, range: 360, icon: 'gore', col: [250, 240, 214], desc: 'LEAP BEHIND ONE AND STRIKE' },
  dash: { name: 'DASH', kind: 'dash', cd: 46, far: 15, icon: 'dash', col: [255, 226, 130] },
  longdash: { name: 'LONG DASH', kind: 'dash', cd: 36, far: 25, icon: 'dash', col: [255, 226, 130], desc: 'DASH MUCH FARTHER AND MORE OFTEN' },
  cutdash: { name: 'BLADE DASH', kind: 'dash', cd: 46, far: 17, cut: 34, icon: 'dash', col: [255, 140, 120], desc: 'YOUR DASH CUTS WHATEVER IT PASSES' },
  tough: { name: 'THICK BONES', kind: 'perk', icon: 'tide', col: [214, 196, 164], desc: '+60 HEALTH, ALWAYS' },
  mend: { name: 'QUICK MENDING', kind: 'perk', icon: 'glow', col: [150, 255, 190], desc: 'WOUNDS CLOSE EVEN WHILE FIGHTING' },
};

// you have two moves, your main attack and your dash. What you are offered, one pair to a level: [which it changes, A, B]. You can always keep what you have (2)
export const PICKS = [
  ['dash', 'longdash', 'cutdash'],
  ['click', 'twin', 'cleave'],
  ['perk', 'tough', 'mend'],
];

// how each kind goes for you
const HOW = {
  fumaro: 'spit', hollowex: 'spit', wick: 'spit', parasol: 'spit',
  craggler: 'slam', duskhorn: 'slam', scree: 'slam',
};
// the creepy ones: how each fights, how much it can take, and the colour of what it throws
const CREEPY = { // the only thing out there: it swims about under the sand, and bursts up to strike
  heap: { how: 'heap', hp: 2.1, col: [156, 116, 78] },
  hush: { how: 'jerk', hp: 1.3, col: [150, 140, 160] }, // THE HUSH, in their grey hoods
  caster: { how: 'spit', hp: 1.1, col: [200, 130, 240] },
  champion: { how: 'slam', hp: 6, col: [255, 200, 90] }, // somebody with a name, who wants a duel
  gullet: { how: 'gullet', hp: 8, col: [140, 102, 65] }, // a giant: rare, and only hurt while it is up out of the sand
};
const NEAR = ['knuckleworm', 'soulmite', 'wick', 'scree'];
const MID = ['tindrin', 'fumaro', 'scapula', 'hollowex', 'wispbone', 'parasol', 'drift'];
const FAR = ['craggler', 'duskhorn', 'leechee', 'shellbit', 'scapula', 'tindrin'];

export const hero = o => (o.hero ??= { lvl: 1, xp: 0, picks: [] });
export const need = lvl => 30 + (lvl - 1) * 25;
export function kit(h) {
  const k = { click: 'slash', dash: 'dash', perks: [] };
  h.picks.slice(0, PICKS.length).forEach((n, i) => { const [slot, a, b] = PICKS[i]; if (n !== 0 && n !== 1) return; if (slot === 'perk') k.perks.push(n ? b : a); else k[slot] = n ? b : a; });
  return k;
}
/** The pair waiting to be chosen from, or null. */
export const offer = h => (h.picks.length < Math.min(PICKS.length, h.lvl - 1) ? PICKS[h.picks.length] : null);
export const maxHp = h => 100 + (h.lvl - 1) * 12 + (kit(h).perks.includes('tough') ? 60 : 0);

export function ensure(ws) {
  ws.mobs ??= []; ws.shots ??= []; ws.traps ??= []; ws.falls ??= []; ws.fx ??= []; ws.next ??= 0;
}
export function body(o, p) {
  const f = (p.os.f ??= { hp: maxHp(hero(o)), cd: {}, hurt: 0, safe: 0, dash: 0, vx: 0, vy: 0, wait: 600, face: [0, 1] });
  return f;
}
export const healFull = (o, p) => { body(o, p).hp = maxHp(hero(o)); };

const say = (p, text) => { p.notice = text; p.noticeId++; };
const solid = (x, y) => M.blocked(x, y, () => true, false);
const flash = (ws, kind, x, y, col, more) => ws.fx.push({ kind, x: Math.round(x), y: Math.round(y), t: 0, col, ...more });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const alive = m => m.s !== 'rise' && m.s !== 'die';
const nearest = (ws, p, r) => ws.mobs.filter(m => alive(m) && dist(m, p) - (m.r ?? 0) < r).sort((a, b) => dist(a, p) - dist(b, p))[0];

function step(m, dx, dy) {
  if (!solid(m.x + dx, m.y)) m.x += dx;
  if (!solid(m.x, m.y + dy)) m.y += dy;
}

function hit(state, ws, o, p, m, dmg, stun, push) {
  if (!alive(m) || (m.how === 'gullet' && m.s !== 'up')) return;
  const big = m.how === 'gullet';
  const n = Math.round(dmg * (1 + (hero(o).lvl - 1) * 0.06));
  m.hp -= n;
  m.hit = 8;
  if (m.s === 'idle') m.s = 'stalk'; // that got its attention
  flash(ws, 'num', m.x, m.y - 40, [255, 240, 190], { n });
  const d = dist(m, p) || 1, k = m.boss || big ? 0 : push ?? 14;
  step(m, (m.x - p.x) / d * k, (m.y - p.y) / d * k);
  if (m.boss) { m.hp = Math.max(0, m.hp); return; } // too big to push or stun; boss.js decides when it is dead
  if (stun && !big) { m.s = 'stun'; m.t = stun; }
  if (m.hp > 0) return;
  m.s = 'die'; m.t = 24;
  if (m.spot) (ws.gone ??= {})[m.spot] = ws.clock;
  if (m.quest) (ws.n ??= {})[m.quest] = (ws.n[m.quest] ?? 0) + 1; // one more towards the quest
  const h = hero(o), coins = (3 + m.tier * 2) * (big ? 10 : 1), xp = (14 + m.tier * 8) * (big ? 6 : 1);
  o.glint += coins;
  h.xp += xp;
  body(o, p).hp = Math.min(maxHp(h), body(o, p).hp + 12); // a kill patches you up, so you can take on the next
  flash(ws, 'num', m.x, m.y - 62, [150, 255, 190], { n: `+${xp} XP` });
  while (h.xp >= need(h.lvl)) {
    h.xp -= need(h.lvl);
    h.lvl++;
    healFull(o, p);
    say(p, `LEVEL ${h.lvl}!${offer(h) ? ' CHOOSE A NEW MOVE: PRESS 1 OR 2' : ''}`);
  }
}

/** One of your moves: 'click', 'q' or 'r'. */
export function attack(state, ws, o, p, slot) {
  const f = body(o, p), id = kit(hero(o))[slot], m = MOVES[id];
  if (!m || slot === 'dash' || (f.cd[slot] ?? 0) > 0) return;
  f.cd[slot] = m.cd;
  const e = nearest(ws, p, 420);
  let [ux, uy] = f.face;
  if (e) { const d = dist(e, p) || 1; ux = (e.x - p.x) / d; uy = (e.y - p.y) / d; }
  const around = r => ws.mobs.filter(q => dist(q, p) - (q.r ?? 0) < r);
  if (m.kind === 'arc') {
    flash(ws, 'slash', p.x + ux * 48, p.y + uy * 48 - 12, m.col, { a: Math.atan2(uy, ux), twin: id === 'twin' });
    let bit = false;
    for (const q of around(m.range)) if (((q.x - p.x) * ux + (q.y - p.y) * uy) / (dist(q, p) || 1) > 0.2 || dist(q, p) < 50 + (q.r ?? 0)) { hit(state, ws, o, p, q, m.dmg); bit = true; }
    if (bit && m.heal) f.hp = Math.min(maxHp(hero(o)), f.hp + m.heal);
  } else if (m.kind === 'ring') {
    flash(ws, 'ring', p.x, p.y, m.col, { r: m.range });
    for (const q of around(m.range)) hit(state, ws, o, p, q, m.dmg, m.stun, m.push);
  } else if (m.kind === 'shot') {
    for (const turn of m.fan) {
      const a = Math.atan2(uy, ux) + turn;
      ws.shots.push({ x: p.x, y: p.y - 14, vx: Math.cos(a) * m.speed, vy: Math.sin(a) * m.speed, t: 75, dmg: m.dmg, home: m.home, col: m.col, by: p.id });
    }
  } else if (m.kind === 'trap') {
    ws.traps.push({ x: p.x, y: p.y, t: 900, dmg: m.dmg, stun: m.stun, col: m.col, by: p.id });
    if (ws.traps.length > 4) ws.traps.shift();
  } else if (m.kind === 'rain') {
    const at = e ?? { x: p.x + ux * 160, y: p.y + uy * 160 };
    for (let i = 0; i < m.drops; i++) ws.falls.push({ x: at.x + (i ? Math.cos(i * 2.4) * 70 : 0), y: at.y + (i ? Math.sin(i * 2.4) * 50 : 0), t: 20 + i * 7, of: 20 + i * 7, dmg: m.dmg, col: m.col, by: p.id });
  } else if (m.kind === 'flip') {
    if (!e || dist(e, p) - (e.r ?? 0) > m.range) { f.cd[slot] = 10; return say(p, 'NOTHING CLOSE ENOUGH TO LEAP AT'); }
    flash(ws, 'ring', p.x, p.y, m.col, { r: 50 });
    const x = e.x + ux * 60, y = e.y + uy * 60;
    if (!solid(x, y)) { p.x = x; p.y = y; delete p.drift; }
    f.safe = 20;
    flash(ws, 'slash', e.x, e.y - 14, m.col, { a: Math.atan2(-uy, -ux), twin: true });
    hit(state, ws, o, p, e, m.dmg);
  }
}

export function dash(o, p) {
  const f = body(o, p), m = MOVES[kit(hero(o)).dash];
  if ((f.cd.dash ?? 0) > 0) return;
  f.cd.dash = m.cd;
  const kx = p.keys?.x ?? 0, ky = p.keys?.y ?? 0, d = Math.hypot(kx, ky);
  [f.vx, f.vy] = d ? [kx / d, ky / d] : f.face;
  f.dash = m.far;
  f.safe = Math.max(f.safe, m.far + 4);
  f.cut = m.cut ? [] : null;
}

/** Admin: this creature, here. */
export function add(ws, k, x, y) {
  const c = CREEPY[k];
  if (!c) return;
  ensure(ws);
  const hp = Math.round(34 * c.hp);
  ws.mobs.push({ id: ++ws.next, k, x: Math.round(x), y: Math.round(y), hp, max: hp, tier: 0, s: 'idle', t: 0, hit: 0, how: c.how, size: c.how === 'heap' ? 0.6 : 1, vx: 0, vy: 0, side: 1 });
}

function spawn(state, ws, p) {
  const a = nextRandom(state) * 6.283, d = 210 + nextRandom(state) * 150, x = Math.round(p.x + Math.cos(a) * d), y = Math.round(p.y + Math.sin(a) * d);
  if (solid(x, y) || M.inRooms(y) || M.terrain(x, y) === M.ACID || (M.townAt(x, y) && M.terrain(x, y) !== M.TUFT)) return;
  const away = Math.hypot(p.x - M.PAD.x, p.y - M.PAD.y), tier = away < 5000 ? 0 : away < 13000 ? 1 : away < 22000 ? 2 : 3;
  const pool = tier === 0 ? NEAR : tier === 1 ? MID : FAR;
  const odd = Object.keys(CREEPY), k = odd[Math.floor(nextRandom(state) * odd.length)];
  const hp = Math.round((34 + tier * 26) * (CREEPY[k]?.hp ?? 1));
  ws.mobs.push({ id: ++ws.next, k, x, y, hp, max: hp, tier, s: 'idle', t: 0, hit: 0, how: CREEPY[k]?.how ?? HOW[k] ?? 'lunge', size: 1, vx: 0, vy: 0, side: nextRandom(state) < 0.5 ? -1 : 1 });
}

// Where they live. The same patch of ground always has the same thing in it, put there while it is still far off
// screen, so you come upon it already going about its business.
const CW = 480, CH = 420, BACK = 12000; // one you kill stays dead four minutes
const lot = (x, y, n) => { const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453; return v - Math.floor(v); };
const GW = 1500, GH = 1300; // the giants have big patches of their own
function giants(ws, p, jumped) {
  for (let gy = Math.floor((p.y - 1200) / GH); gy <= (p.y + 1200) / GH; gy++) for (let gx = Math.floor((p.x - 1200) / GW); gx <= (p.x + 1200) / GW; gx++) {
    if (lot(gx, gy, 11) > 0.25) continue;
    const x = Math.round((gx + 0.2 + lot(gx, gy, 12) * 0.6) * GW), y = Math.round((gy + 0.2 + lot(gx, gy, 13) * 0.6) * GH), d = Math.hypot(x - p.x, y - p.y);
    if (d > 1200 || d < (jumped ? 500 : 700)) continue;
    const spot = `G${gx},${gy}`;
    if (ws.clock - (ws.gone?.[spot] ?? -BACK) < BACK || ws.mobs.some(m => m.spot === spot)) continue;
    if (solid(x, y) || M.inRooms(y) || M.terrain(x, y) === M.ACID || M.townAt(x, y) || Math.hypot(x - M.PAD.x, y - M.PAD.y) < 900) continue;
    const away = Math.hypot(x - M.PAD.x, y - M.PAD.y), tier = away < 5000 ? 0 : away < 13000 ? 1 : away < 22000 ? 2 : 3;
    const hp = Math.round((34 + tier * 26) * CREEPY.gullet.hp);
    ws.mobs.push({ id: ++ws.next, spot, k: 'gullet', x, y, hp, max: hp, tier, s: 'idle', t: 0, hit: 0, how: 'gullet', size: 1, r: 90, vx: 0, vy: 0, side: 1 });
  }
}

/** The Sand Gullet: swims up under your feet, bursts out, and sucks you toward its teeth. */
function gullet(ws, o, p, m, d, ux, uy) {
  const hurt = 6 + m.tier * 4;
  m.r = 90;
  if (m.s === 'idle') { if (d < 560 && !p.hover?.on) m.s = 'stalk'; }
  else if (m.s === 'stalk') {
    if (d > 1000) m.s = 'idle';
    else if (d < 130) { m.s = 'wind'; m.t = 55; } // a moment to get out of the way
    else step(m, ux * 3, uy * 3);
  } else if (m.s === 'wind') {
    if (--m.t <= 0) { m.s = 'up'; m.t = 280; flash(ws, 'ring', m.x, m.y, [200, 150, 96], { r: 150 }); if (d < 150) wound(ws, o, p, hurt * 2); }
  } else if (m.s === 'up') {
    if (d < 420 && d > 70 && p.os.f.dash <= 0 && !p.hover?.on) { const x = p.x - ux * 1.5, y = p.y - uy * 1.5; if (!M.blocked(x, y, () => true, true)) { p.x = x; p.y = y; delete p.drift; } }
    if (d < 120 && m.t % 45 === 0) wound(ws, o, p, Math.round(hurt * 1.8));
    if (--m.t <= 0) { m.s = 'rest'; m.t = 90; }
  } else if (--m.t <= 0) m.s = 'stalk'; // gone back under
}

function populate(ws, p, f) {
  const jumped = !f.at || Math.hypot(p.x - f.at[0], p.y - f.at[1]) > 300; // just landed, or just out of a door
  f.at = [p.x, p.y];
  const kinds = ['heap'];
  giants(ws, p, jumped);
  for (let gy = Math.floor((p.y - 1200) / CH); gy <= (p.y + 1200) / CH; gy++) for (let gx = Math.floor((p.x - 1200) / CW); gx <= (p.x + 1200) / CW; gx++) {
    if (lot(gx, gy, 1) > 0.22) continue; // most patches are empty
    const x = Math.round((gx + 0.15 + lot(gx, gy, 2) * 0.7) * CW), y = Math.round((gy + 0.15 + lot(gx, gy, 3) * 0.7) * CH), d = Math.hypot(x - p.x, y - p.y);
    if (d > 1200 || d < (jumped ? 330 : 640)) continue;
    const spot = `${gx},${gy}`;
    if (ws.clock - (ws.gone?.[spot] ?? -BACK) < BACK || ws.mobs.some(m => m.spot === spot)) continue;
    if (solid(x, y) || M.inRooms(y) || M.terrain(x, y) === M.ACID || (M.townAt(x, y) && M.terrain(x, y) !== M.TUFT) || Math.hypot(x - M.PAD.x, y - M.PAD.y) < 700) continue;
    const k = lot(gx, gy, 4) < 0.22 ? 'hush' : kinds[0]; // now and then, one of the Hush waiting on the road
    const away = Math.hypot(x - M.PAD.x, y - M.PAD.y), tier = away < 5000 ? 0 : away < 13000 ? 1 : away < 22000 ? 2 : 3;
    const hp = Math.round((34 + tier * 26) * CREEPY[k].hp);
    const pack = lot(gx, gy, 6) < 0.2 ? 2 : 1; // now and then two together
    for (let i = 0; i < pack; i++) {
      const ax = x + [0, 90, -80][i], ay = y + [0, 50, 70][i];
      if (i && (solid(ax, ay) || M.terrain(ax, ay) === M.ACID)) continue;
      ws.mobs.push({ id: ++ws.next, spot, k, x: ax, y: ay, hp, max: hp, tier, s: 'idle', t: 0, hit: 0, how: CREEPY[k].how, size: CREEPY[k].how === 'heap' ? 0.6 : 1, vx: 0, vy: 0, side: i % 2 ? -1 : 1 });
    }
  }
}

/** A quest well done: experience, and any levels that come with it. */
export function reward(o, p, xp) {
  const h = hero(o);
  h.xp += xp;
  while (h.xp >= need(h.lvl)) { h.xp -= need(h.lvl); h.lvl++; }
  healFull(o, p);
}

export function wound(ws, o, p, n) {
  const f = body(o, p);
  if (f.safe > 0 || p.hover?.on || ws.god) return;
  f.hp -= n;
  f.hurt = 150;
  f.safe = 25;
  flash(ws, 'num', p.x, p.y - 46, [255, 120, 120], { n });
}

/** Everything that moves. `out` are the players walking about on the planet. */
export function tick(state, ws, o, out) {
  ensure(ws);
  const walking = out.filter(p => !M.inRooms(p.y) && (ws.fight ? p.os?.mode === 'BOSS' : p.os?.mode === 'OVERWORLD'));
  for (const p of walking) {
    const f = body(o, p), h = hero(o);
    for (const k in f.cd) if (f.cd[k] > 0) f.cd[k]--;
    if (p.keys?.x || p.keys?.y) { const d = Math.hypot(p.keys.x ?? 0, p.keys.y ?? 0); f.face = [(p.keys.x ?? 0) / d, (p.keys.y ?? 0) / d]; }
    if (f.safe > 0) f.safe--;
    if (f.hurt > 0) f.hurt--;
    if (f.dash > 0) {
      f.dash--;
      const x = p.x + f.vx * 11, y = p.y + f.vy * 11;
      if (!M.blocked(x, y, () => true, true) && (p.hover?.on || !M.crosses(p, x, y)) && (ws.riding === p.id || p.hover?.on || M.lagoon(x, y) || M.coast(x, y) >= -20 || M.terrain(x, y) !== M.ACID) && (!ws.fight || Math.hypot(x - M.ARENA_AT[0], y - M.ARENA_AT[1]) < 500)) { p.x = x; p.y = y; delete p.drift; }
      flash(ws, 'trail', p.x, p.y, f.cut ? [255, 140, 120] : [255, 226, 160]);
      if (f.cut) for (const q of ws.mobs) if (dist(q, p) < 70 + (q.r ?? 0) && !f.cut.includes(q.id)) { f.cut.push(q.id); hit(state, ws, o, p, q, 34); }
    }
    if (state.tick % 12 === 0 && (!f.hurt || kit(h).perks.includes('mend'))) f.hp = Math.min(maxHp(h), f.hp + 1);
    if (state.tick % 10 === 0 && !ws.fight) populate(ws, p, f);
    if (f.wait === 1) for (let i = 0; i < 4; i++) spawn(state, ws, p); // the admin page calls some over
    f.wait = 0;
  }
  const down = [];
  ws.mobs = ws.mobs.filter(m => {
    if (m.hit > 0) m.hit--;
    const p = walking.slice().sort((a, b) => dist(a, m) - dist(b, m))[0];
    if (m.boss) return true; // it moves by its own rules
    if (m.s === 'die') return --m.t > 0;
    if (!p || dist(p, m) > 1500 || !CREEPY[m.k]) return false;
    if (m.how === 'heap') { // it swells and shrinks as it pleases: huge to strike, small to scurry
      const want = m.s === 'wind' || (m.s === 'rest' && m.t > 30) ? 1.9 : m.s === 'stun' ? 1.3 : 0.6; // up out of the sand only to strike
      m.size += (want - m.size) * 0.07;
    }
    const d = dist(p, m) || 1, ux = (p.x - m.x) / d, uy = (p.y - m.y) / d, speed = 2.1 + m.tier * 0.25 + (m.how === 'slam' ? -0.7 : 0);
    if (m.how === 'gullet') { gullet(ws, o, p, m, d, ux, uy); return true; }
    const hurt = 6 + m.tier * 4;
    if (m.s === 'idle') { // minding its own business until you come close
      if (d < 320 && !p.hover?.on) m.s = 'stalk';
      else if (m.how === 'heap') { const a = (state.tick + m.id * 61) / 130; step(m, Math.cos(a) * 0.9, Math.sin(a * 1.3) * 0.7); } // always burrowing about
      else if (m.how !== 'pit' && m.how !== 'neck') { const a = (state.tick + m.id * 61) / 90; if (Math.sin(a * 0.7) > 0.2) step(m, Math.cos(a) * 0.5, Math.sin(a * 1.3) * 0.4); }
    } else if (m.s === 'stalk' && d > 850) m.s = 'idle'; // you got away
    else if (m.s === 'rise') { if (--m.t <= 0) m.s = 'stalk'; }
    else if (m.s === 'stun') { if (--m.t <= 0) m.s = 'stalk'; }
    else if (m.s === 'rest') { if (m.how !== 'pit' && m.how !== 'heap' && m.how !== 'neck') step(m, -uy * m.side * 1.2, ux * m.side * 1.2); if (--m.t <= 0) m.s = 'stalk'; }
    else if (m.s === 'back') { // the neck winds back in to its hole
      const bx = m.hx - m.x, by = m.hy - m.y, far = Math.hypot(bx, by);
      if (far < 9 || --m.t <= 0) { m.x = m.hx; m.y = m.hy; m.s = 'rest'; m.t = 55; } else { m.x += bx / far * 8; m.y += by / far * 8; }
    } else if (m.s === 'stalk' && m.how === 'pit') { // it never walks: it drags you in, or sinks and comes up closer
      if (d > 340) m.s = 'idle';
      else if (d < 100) { m.s = 'wind'; m.t = 36; }
      else if (p.os.f.dash <= 0 && !p.hover?.on) { const x = p.x - ux * 0.9, y = p.y - uy * 0.9; if (!M.blocked(x, y, () => true, true)) { p.x = x; p.y = y; delete p.drift; } }
    }
    else if (m.s === 'stalk') {
      const reach = m.how === 'spit' ? 270 : m.how === 'slam' ? 95 : m.how === 'neck' ? 250 : m.how === 'heap' ? 110 : 150;
      const pace = m.how === 'neck' ? 0.9 : m.how === 'jerk' ? ((state.tick + m.id * 7) % 34 < 11 ? 7 : 0) : m.how === 'heap' ? speed * 1.2 : speed;
      if (d < reach) { m.s = 'wind'; m.t = m.how === 'slam' ? 42 : m.how === 'heap' ? 48 : m.how === 'jerk' ? 20 : 28; m.vx = ux; m.vy = uy; m.hx = m.x; m.hy = m.y; }
      else { const weave = Math.sin((state.tick + m.id * 40) / 14) * 0.7; step(m, (ux - uy * weave) * pace, (uy + ux * weave) * pace); }
    } else if (m.s === 'wind') {
      if (--m.t <= 0) {
        if (m.how === 'spit') {
          for (const turn of m.tier > 1 ? [-0.3, 0, 0.3] : [0]) { const a = Math.atan2(uy, ux) + turn; ws.shots.push({ x: m.x, y: m.y - 14, vx: Math.cos(a) * 6.5, vy: Math.sin(a) * 6.5, t: 70, dmg: hurt, col: CREEPY[m.k]?.col ?? SPECIES[m.k].col, bad: true }); }
          m.s = 'rest'; m.t = 60;
        } else if (m.how === 'slam' || m.how === 'pit' || m.how === 'heap') {
          const r = m.how === 'pit' ? 105 : m.how === 'heap' ? 150 : 130;
          flash(ws, 'ring', m.x, m.y, m.how === 'slam' ? [255, 120, 90] : [200, 150, 96], { r });
          if (d < r) wound(ws, o, p, Math.round(hurt * (m.how === 'pit' ? 1.8 : 1.5)));
          m.s = 'rest'; m.t = 70;
        } else { m.s = 'lunge'; m.t = 18; m.vx = ux; m.vy = uy; m.bit = false; }
      }
    } else if (m.s === 'lunge') {
      if (m.how === 'neck') { m.x += m.vx * 15; m.y += m.vy * 15; } else step(m, m.vx * 11, m.vy * 11);
      if (!m.bit && dist(p, m) < 42) { m.bit = true; wound(ws, o, p, hurt); }
      if (--m.t <= 0) { if (m.how === 'neck') { m.s = 'back'; m.t = 50; } else { m.s = 'rest'; m.t = 50; } }
    }
    return true;
  });
  const foes = ws.mobs, owner = id => walking.find(p => p.id === id) ?? walking[0];
  ws.shots = ws.shots.filter(s => {
    if (s.home) {
      const e = foes.filter(alive).sort((a, b) => dist(a, s) - dist(b, s))[0];
      if (e) { const dx = e.x - s.x, dy = e.y - 14 - s.y, d = Math.hypot(dx, dy) || 1, v = Math.hypot(s.vx, s.vy); s.vx += (dx / d * v - s.vx) * s.home; s.vy += (dy / d * v - s.vy) * s.home; }
    }
    s.x += s.vx; s.y += s.vy;
    if (--s.t <= 0 || !walking.length) return false;
    if (s.bad) {
      const p = walking.find(p => Math.hypot(s.x - p.x, s.y - p.y + 14) < 24);
      if (p) wound(ws, o, p, s.dmg);
      return !p;
    }
    const m = foes.find(m => alive(m) && Math.hypot(s.x - m.x, s.y - m.y + 14) < 34 + (m.r ?? 0));
    if (m) hit(state, ws, o, owner(s.by), m, s.dmg);
    return !m;
  });
  ws.traps = ws.traps.filter(q => {
    const m = walking.length && foes.find(m => alive(m) && dist(m, q) < 50 + (m.r ?? 0));
    if (m) { flash(ws, 'ring', q.x, q.y, q.col, { r: 80 }); hit(state, ws, o, owner(q.by), m, q.dmg, q.stun); return false; }
    return --q.t > 0;
  });
  ws.falls = ws.falls.filter(q => {
    if (--q.t > 0) return true;
    flash(ws, 'ring', q.x, q.y, q.col, { r: 55 });
    if (walking.length) for (const m of foes) if (dist(m, q) < 62 + (m.r ?? 0)) hit(state, ws, o, owner(q.by), m, q.dmg);
    return false;
  });
  ws.fx = ws.fx.filter(v => ++v.t < (v.kind === 'num' ? 40 : v.kind === 'trail' ? 10 : 18));
  for (const p of walking) if (body(o, p).hp <= 0) down.push(p);
  return down;
}
