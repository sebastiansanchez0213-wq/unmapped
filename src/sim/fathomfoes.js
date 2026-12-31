// What hunts in Fathom, outside the town: one kind to a country, few and big. In the long bones the THREADER, which strikes
// out of its hole and can be cut while it is stretched; under the pale plain the LID, which opens beneath whoever passes its
// little light; by the trench the DEAF ONE, blind, which goes where the last bubbles rose; by the chimneys the GLASS, needles
// round one bright heart. And two great ones: the LAMP-EATER, which comes for the town once it shines again, and the OLD
// KEEPER, which nobody has to meet. Every blow is shown first, takes one heart, and leaves its owner open. No drawing here.

import * as L from './fathomlay.js';
import { onLine } from './fathomwater.js';

const { FEET } = L;
export const HEARTS = 4, BACK = 15000, AWAKE = 3, SEEN = 1300;
export const KIND = {
  eel: { hp: 24, r: 36 }, lid: { hp: 27, r: 58 }, deaf: { hp: 36, r: 54 }, glass: { hp: 21, r: 26 },
  eater: { hp: 90, r: 92, boss: true, name: 'THE LAMP-EATER' }, keeper: { hp: 84, r: 72, boss: true, name: 'THE OLD KEEPER' },
};
/** Where they live. */
export const SPOTS = [
  ['eel', 1640, 7560], ['eel', 3020, 7760], ['eel', 1560, 8840], ['lid', 13560, 3420], ['lid', 12500, 2960], ['lid', 13620, 7760], ['lid', 12700, 8260],
  ['deaf', 8960, 2760], ['deaf', 8960, 7700], ['glass', 6350, 8230], ['glass', 8860, 8420],
];
export const EATER = [7560, 7480], KEEPER = [2320, 1560], RAYS = 430, HALF = 0.15;
const HELLO = { eel: 'IT STRIKES OUT OF ITS HOLE. CUT IT WHILE IT IS LONG.', lid: 'NOBODY LEFT THAT LIGHT THERE. LURE IT OPEN, THEN CUT.', deaf: 'BLIND. IT GOES WHERE YOUR BUBBLES ROSE.', glass: 'NEEDLES ROUND A HEART. WAIT UNTIL THEY SPREAD.', eater: 'WHEN IT BREATHES IN, SWIM AWAY. THEN CUT.', keeper: 'STAY OUT OF ITS BEAM. IT RESTS WHEN THE LAMP GOES OUT.' };
const STILL = new Set(['eel', 'lid', 'keeper']);
/** The moments in which each of them is open to a blow, and how much a blow counts then and otherwise. */
const OPEN = { eel: ['out', 'stuck', 'back'], lid: ['snap', 'gape'], deaf: ['stuck'], glass: ['loose'], eater: ['dizzy', 'full', 'rest'], keeper: ['dark'] }, SHUT = { deaf: 0.35, glass: 0.3, eater: 0.4, keeper: 0.2 };
export const soft = f => OPEN[f.k].includes(f.s) || f.swept > 0;

const say = (p, text) => { p.notice = text; p.noticeId = (p.noticeId ?? 0) + 1; }, me = p => (p.fa ??= {});
const set = (f, s) => { f.s = s; f.t = 0; }, gap = (f, x, y) => Math.hypot(f.x - x, (f.y - y) * 1.1), look = (f, x) => { if (Math.abs(x - f.x) > 6) f.face = x < f.x ? -1 : 1; };
const mini = k => { const [x, y] = k === 'eater' ? EATER : KEEPER; return { k, key: k, x, y, hx: x, hy: y, hp: KIND[k].hp, s: 'idle', t: 0, face: -1, a: Math.PI, n: 0 }; };
export const newMinis = () => ({ eater: mini('eater'), keeper: mini('keeper') });
/** The town has shut its doors: the lamp-eater is out there. */
export const shut = ws => ws.step === 5 && !ws.won && !ws.minis?.eater?.done;
/** Water in which one of them may be: never the town, never where the ground stops. */
const wet = (x, y) => L.rim(x, y + FEET) > 90 && !L.inCity(x, y + FEET, 1.06) && !L.inTrench(x, y + FEET, 20) && !L.inBoil(x, y + FEET) && !L.inGully(x, y + FEET);
const swim = (f, vx, vy) => { if (wet(f.x + vx, f.y)) f.x += vx; if (wet(f.x, f.y + vy)) f.y += vy; };
const toward = (f, x, y, v) => { const d = Math.hypot(x - f.x, y - f.y) || 1; if (d > v) swim(f, (x - f.x) / d * v, (y - f.y) / d * v); look(f, x); return d; };
const dashing = (ws, p) => ws.t - (p.fa?.burst?.[0] ?? -99) < 16; // (a dash goes through things unhurt)
export const most = ws => HEARTS + (ws.minis?.keeper?.done ? 1 : 0);
/** The nearest point of a stretched threader to (x, y). */
export const onEel = (f, x, y) => { const u = Math.max(0, Math.min(f.len ?? 0, (x - f.x) * Math.cos(f.a) + (y - f.y) * Math.sin(f.a))); return [f.x + Math.cos(f.a) * u, f.y + Math.sin(f.a) * u]; };
const kick = (p, x, y) => { const v = me(p).kv; me(p).kv = [(v?.[0] ?? 0) + x, (v?.[1] ?? 0) + y]; };

/** One heart less, a push, and a while of peace. */
function bite(C, p, x, y, words) {
  const h = me(p), { ws } = C; if (h.winv > 0 || p.hop || h.warp || h.lure || h.high > 0 || p.hover?.on || p.untouched || dashing(ws, p)) return false;
  h.wp = (h.wp ?? most(ws)) - 1; h.winv = 80; h.wAt = ws.t; const d = Math.hypot(p.x - x, p.y - y) || 1; h.kv = [(p.x - x) / d * 9, (p.y - y) / d * 9]; if (words) say(p, words);
  if (h.wp <= 0) { const [a, b] = h.calm ?? [L.PAD.x + 130, L.PAD.y + 60]; h.wp = most(ws); h.winv = 220; h.kv = null; C.warp(p, a, b); for (const f of C.all) if (gap(f, p.x, p.y) < 1200 && !C.here.some(q => q !== p && gap(f, q.x, q.y) < 900)) home(f); say(p, 'A MURRIN PULLS YOU OUT OF THERE'); }
  return true;
}
const home = f => Object.assign(f, { x: f.hx, y: f.hy, hp: KIND[f.k].hp, s: 'idle', t: 0, len: 0, n: 0, ear: null });

const AI = {
  eel(f, C) {
    const { p, d } = C; f.len ??= 0;
    if (f.s === 'idle') { f.len = Math.max(0, f.len - 4); if (p && d < 320 && f.t > 34) set(f, 'peek'); }
    else if (f.s === 'peek') { f.len = Math.min(36, f.len + 3); if (p && f.t < 26) { f.a = Math.atan2(p.y - f.y, p.x - f.x); look(f, p.x); } if (f.t >= 46) set(f, 'out'); }
    else if (f.s === 'out') { f.len = Math.min(310, f.len + 38); for (const q of C.here) { const [x, y] = onEel(f, q.x, q.y); if (Math.hypot(q.x - x, q.y - y) < 40) bite(C, q, x, y, 'BITTEN'); } if (f.t > 9) set(f, 'stuck'); }
    else if (f.s === 'stuck') { if (f.t > 78) set(f, 'back'); }
    else { f.len -= 11; if (f.len <= 0) { f.len = 0; set(f, 'idle'); } }
  },
  lid(f, C) {
    const { p, d } = C; if (f.s === 'idle') { if (p && d < 78 && f.t > 30) set(f, 'shake'); }
    else if (f.s === 'shake') { if (f.t >= 34) set(f, 'snap'); }
    else if (f.s === 'snap') { if (f.t === 3) for (const q of C.here) if (gap(f, q.x, q.y) < 104) bite(C, q, f.x, f.y, 'IT WAS A MOUTH'); if (f.t > 9) set(f, 'gape'); }
    else if (f.s === 'gape') { if (f.t > 104) set(f, 'sink'); }
    else if (f.t > 34) set(f, 'idle');
  },
  deaf(f, C) {
    const { ws, p } = C; if (ws.t % 10 === 0) for (const q of C.here) if (q.moving && gap(f, q.x, q.y) < 600) f.ear = [Math.round(q.x), Math.round(q.y), ws.t];
    if (f.s === 'idle') { const e = f.ear; if (e && ws.t - e[2] < 260) { if (toward(f, e[0], e[1], 2.1) < 104 && f.t > 24) set(f, 'raise'); } else if (gap(f, f.hx, f.hy) > 40) toward(f, f.hx, f.hy, 1.2); else f.ear = null; }
    else if (f.s === 'raise') { if (f.t >= 38) set(f, 'slam'); }
    else if (f.s === 'slam') { if (f.t === 4) for (const q of C.here) if (gap({ x: f.x + f.face * 46, y: f.y + 10 }, q.x, q.y) < 122) bite(C, q, f.x, f.y, 'FLATTENED. IT HEARS YOUR BUBBLES'); if (f.t > 8) set(f, 'stuck'); }
    else if (f.t > 84) { f.ear = null; set(f, 'idle'); }
    if (p && f.s === 'idle' && !f.ear) look(f, f.x + f.face * 20);
  },
  glass(f, C) {
    const { ws, p, d } = C; f.wide ??= 52; const want = { idle: 60, flock: 50, point: 70, dart: 34, loose: 128 }[f.s] ?? 50; f.wide += (want - f.wide) * 0.12;
    if (f.s === 'idle') { if (p && d < 470) set(f, 'flock'); else if (gap(f, f.hx, f.hy) > 30) toward(f, f.hx, f.hy, 1.4); }
    else if (f.s === 'flock') { if (!p || d > 760) return set(f, 'idle'); if (d > 200) toward(f, p.x, p.y, 2.3); else if (d < 150) toward(f, 2 * f.x - p.x, 2 * f.y - p.y, 1.6); if (f.t > 70 && d < 320) set(f, 'point'); }
    else if (f.s === 'point') { if (p && f.t < 26) f.a = Math.atan2(p.y - f.y, p.x - f.x); if (f.t >= 42) set(f, 'dart'); }
    else if (f.s === 'dart') { swim(f, Math.cos(f.a) * 13, Math.sin(f.a) * 13); for (const q of C.here) if (gap(f, q.x, q.y) < 48) bite(C, q, f.x - Math.cos(f.a) * 20, f.y - Math.sin(f.a) * 20, 'FULL OF NEEDLES'); if (f.t > 28) set(f, 'loose'); }
    else if (f.t > 86) set(f, 'flock');
    if (p) look(f, p.x); if (ws.t % 2 === 0) f.x = Math.round(f.x * 10) / 10;
  },
  eater(f, C) {
    const { ws, p, d } = C; f.mad = f.hp < KIND.eater.hp / 2; if (f.s === 'idle') { if (p && d < 640) { f.n = 0; set(f, 'turn'); } return; }
    const mx = f.x + f.face * 70, my = f.y + 10;
    if (f.s === 'turn') { if (!p) { if (gap(f, f.hx, f.hy) > 30) toward(f, f.hx, f.hy, 2); return; } if (d > 210) toward(f, p.x, p.y, f.mad ? 2.4 : 1.7); else look(f, p.x); if (f.t > (f.mad ? 34 : 52)) set(f, ['aim', 'breathe', 'aim', 'puff'][f.n++ % 4]); }
    else if (f.s === 'aim') { if (p && f.t < 28) { f.a = Math.atan2(p.y - f.y, p.x - f.x); look(f, p.x); } if (f.t >= 46) set(f, 'ram'); }
    else if (f.s === 'ram') { swim(f, Math.cos(f.a) * 12, Math.sin(f.a) * 12); for (const q of C.here) if (gap(f, q.x, q.y) < 98) bite(C, q, f.x, f.y, 'RAMMED'); if (f.t > 30) set(f, 'dizzy'); }
    else if (f.s === 'breathe') { if (p) look(f, p.x); if (f.t >= 40) set(f, 'suck'); }
    else if (f.s === 'suck') { for (const q of C.here) { const e = Math.hypot(q.x - mx, q.y - my) || 1; if (e < 640 && (q.x - f.x) * f.face > -40) { const v = 3.9 * (1 - e / 900); C.move(q, (mx - q.x) / e * v, (my - q.y) / e * v); if (e < 66 && bite(C, q, f.x - f.face * 40, f.y, 'IT THOUGHT YOU WERE A LAMP')) { set(f, 'full'); return; } } } if (f.t > 110) set(f, 'full'); }
    else if (f.s === 'puff') { if (p) { look(f, p.x); if (f.t < 24) f.a = Math.atan2(p.y - f.y, p.x - f.x); } if (f.t >= 36) { const n = f.mad ? 7 : 5; ws.ink = [...(ws.ink ?? []), ...Array.from({ length: n }, (_, i) => { const a = f.a + (i - (n - 1) / 2) * 0.42; return { x: Math.round(mx), y: Math.round(my), dx: Math.round(Math.cos(a) * 52) / 10, dy: Math.round(Math.sin(a) * 52) / 10, b: ws.t }; })].slice(-14); set(f, 'rest'); } }
    else if (f.t > (f.s === 'rest' ? 60 : 92)) set(f, 'turn');
  },
  keeper(f, C) {
    const { p, d } = C; f.ink = undefined; if (f.s === 'idle') { if (p && d < 330 && f.hp < KIND.keeper.hp || p && d < 200) { f.a = Math.atan2(p.y - f.y, p.x - f.x) + Math.PI; f.dir = 1; set(f, 'wake'); } return; }
    if (f.s === 'wake') { if (f.t > 60) set(f, 'beam'); return; }
    if (!p) { if (f.t > 500) home(f); return; }
    if (f.s === 'beam') {
      f.a += f.dir * (f.hp < KIND.keeper.hp / 2 ? 0.034 : 0.026); if (f.a > Math.PI * 2) f.a -= Math.PI * 2; if (f.a < 0) f.a += Math.PI * 2;
      for (const q of C.here) { const h = me(q), e = Math.hypot(q.x - f.x, q.y - f.y); h.lit = e < RAYS && e > 50 && Math.abs(Math.atan2(Math.sin(Math.atan2(q.y - f.y, q.x - f.x) - f.a), Math.cos(Math.atan2(q.y - f.y, q.x - f.x) - f.a))) < HALF ? (h.lit ?? 0) + 1 : 0; if (h.lit > 5) { bite(C, q, f.x, f.y, 'BURNED BY ITS LAMP'); h.lit = 0; } }
      f.cl = Math.max(0, (f.cl ?? 0) - 1); if (f.pinch) { if (++f.pinch > 30) { for (const q of C.here) if (gap(f, q.x, q.y) < 124) bite(C, q, f.x, f.y, 'PINCHED'); f.pinch = 0; f.cl = 90; } } else if (d < 112 && !f.cl) f.pinch = 1;
      if (f.t > (f.hp < KIND.keeper.hp / 2 ? 230 : 290)) { f.pinch = 0; f.dir = -f.dir; set(f, 'dark'); }
    } else if (f.s === 'dark') { if (f.t > 120) set(f, 'wake'); }
  },
};

function struck(state, ws, f, p, out, dmg) {
  if (f.done || !(f.hp > 0) || f.s === 'burst') return; const open = soft(f), k = open ? 1.2 : SHUT[f.k] ?? 1; if (f.k === 'eater' && f.s === 'idle') set(f, 'turn');
  f.hurt = open ? 9 : 0; f.clang = open ? 0 : 9; if (!open && !(f.told > ws.t - 400)) { f.told = ws.t; say(p, 'TOO HARD. WAIT UNTIL IT IS OPEN'); } f.hp = Math.round((f.hp - Math.max(0.5, (dmg ?? 3) * k)) * 10) / 10; if (f.hp > 0) return; f.hp = 0;
  if (KIND[f.k].boss) { set(f, 'burst'); ws.ink = []; return; }
  delete ws.foes[f.key]; ws.foesOff[f.home] = ws.t + BACK; ws.pearls = [...(ws.pearls ?? []), { x: Math.round(f.x + (f.k === 'eel' ? Math.cos(f.a) * 60 : 0)), y: Math.round(f.y), b: ws.t }].slice(-6); ws.gone = [...(ws.gone ?? []), { k: f.k, x: Math.round(f.x), y: Math.round(f.y), t: ws.t }].slice(-4);
}

const there = ws => [...Object.values(ws.foes ?? {}), ...(ws.minis ? [ws.minis.eater, ws.minis.keeper].filter(f => !f.done && (f.k === 'keeper' || shut(ws))) : [])];
export const alive = there;
/** For the moves: what can be hit, shoved, dragged and held. */
export function foes(state, ws) {
  if (ws.fight || ws.show) return []; const near = Object.values(state.players ?? {}).filter(p => p.area === 'planet' && !p.fa?.mouth && p.x < 16000);
  return there(ws).filter(f => f.s !== 'burst' && !(f.k === 'lid' && !soft(f)) && !(f.k === 'eel' && f.s === 'idle') && near.some(p => gap(f, p.x, p.y) < 950)).map(f => {
    const K = KIND[f.k], w = STILL.has(f.k) ? 0 : K.boss ? 0.1 : 0.7; let x = f.x, y = f.y; if (f.k === 'eel') { const p = near.reduce((a, b) => (gap(f, a.x, a.y) < gap(f, b.x, b.y) ? a : b)); [x, y] = onEel(f, p.x, p.y); }
    return { x, y, r: K.r, key: 'fa' + f.key, hp: f.hp, max: K.hp, ...(K.boss && f.s !== 'idle' ? { boss: true, name: K.name } : {}), hit: (p, out, dmg) => struck(state, ws, f, p, out, dmg), push: (dx, dy) => { if (w && Number.isFinite(dx + dy)) swim(f, dx * w, dy * w); }, pull: (a, b) => { if (w && !K.boss && Number.isFinite(a + b) && wet(a, b)) { f.x = a; f.y = b; } }, hold: n => { f.held = Math.max(f.held ?? 0, K.boss ? Math.min(n, 10) : n); } };
  });
}

/** Hidden from the way it works: C = { solid(x, y, p), warp(p, x, y), look(at, words, then) }. */
export function foesTick(state, ws, out, C) {
  ws.foes ??= {}; ws.foesOff ??= {}; ws.minis ??= newMinis(); const move = (p, vx, vy) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(vx), Math.abs(vy)) / 8)); for (let i = 0; i < n; i++) { if (!C.solid(p.x + vx / n, p.y, p)) p.x += vx / n; if (!C.solid(p.x, p.y + vy / n, p)) p.y += vy / n; } };
  const swimmers = out.filter(p => p.x < 16000 && !p.fa?.mouth && !p.hover?.on);
  // a cut pushes you back a little, here
  for (const p of swimmers) { const h = me(p); for (const f of state.moveFx ?? []) if (f.kind === 'slash' && f.who === p.id && f.n > (h.fx ?? 0)) { h.fx = f.n; if (f.t < 16) { h.wake = [ws.t, Math.round(p.x), Math.round(p.y), Math.round(f.angle * 100) / 100]; kick(p, -Math.cos(f.angle) * 2.6, -Math.sin(f.angle) * 2.6); } } if (h.kv && !p.hop) { move(p, ...h.kv); h.kv = Math.hypot(...h.kv) < 0.4 ? null : [h.kv[0] * 0.88, h.kv[1] * 0.88]; } if (h.winv > 0) h.winv--; }
  if (ws.show || ws.fight) return; const here = swimmers.filter(p => !p.hop && !L.inCity(p.x, p.y + FEET, 1)), all = there(ws);
  for (const f of Object.values(ws.foes)) if (!swimmers.some(p => gap(f, p.x, p.y) < SEEN + 300)) delete ws.foes[f.key];
  if (ws.t % 20 === 7) SPOTS.forEach(([k, x, y], i) => { const d = Math.min(1e9, ...swimmers.map(p => Math.hypot(p.x - x, p.y - y))); if (ws.foes['s' + i] || (ws.foesOff[i] ?? 0) > ws.t || d > SEEN || d < 420 && ws.foesOff[i] || Object.keys(ws.foes).length >= AWAKE) return; ws.foes['s' + i] = { k, key: 's' + i, home: i, x, y, hx: x, hy: y, hp: KIND[k].hp, s: 'idle', t: 0, face: -1, a: Math.PI / 2, len: 0 }; });
  const D = { state, ws, here, all, warp: C.warp, move };
  for (const f of all) {
    if (f.hurt > 0) f.hurt--; if (f.clang > 0) f.clang--; if (f.s === 'burst') { if (++f.t > 130) { f.done = 1; f.s = 'done'; if (f.k === 'eater') C.look([L.TOWER.x, L.TOWER.y - 200], ['THE LAMPS SWIM HOME.', 'LULL OPENS ITS DOORS.'], ['WARDEN: Is it gone? You cut it OPEN? Everybody out! Thank them!', 'WARDEN: Eleven lamps, all back on their posts. Now the HALL OF NAMES, and the great one.']); else for (const p of swimmers) { me(p).wp = most(ws); say(p, 'IT SHUTS ITS LAMP HOUSE AND SLEEPS. ONE MORE HEART FOR YOU'); } } continue; }
    if (f.held > 0) { f.held--; continue; } f.t++;
    if (!STILL.has(f.k)) { f.swept = Math.max(0, (f.swept ?? 0) - 1); for (const s of L.STREAMS) { if (s.on && !s.on(ws)) continue; const q = onLine(s.p, f.x, f.y + FEET); if (q.d < 60 && q.left > 40) { const v = KIND[f.k].boss ? 0.8 : 4.2; swim(f, q.dx * v, q.dy * v); if (!KIND[f.k].boss) f.swept = 16; break; } } if (f.swept > 0) { if (gap(f, f.hx, f.hy) > 1100) home(f); continue; } } // (a current rolls them over: that is a good moment)
    let p = null, d = 1e9; for (const q of here) { const e = gap(f, q.x, q.y); if (e < d) { d = e; p = q; } } if (p && d > 900) p = null;
    if (p && d < 460 && !(ws.met ??= {})[f.k] && !(f.k === 'keeper' && f.s === 'idle') && !(f.k === 'lid' && f.s === 'idle')) { ws.met[f.k] = 1; if (f.k === 'eater') C.look([f.x, f.y], ['THE LAMP-EATER. IT CAME UP FOR THE LIGHT.', 'LULL HAS SHUT ITS DOORS.']); say(p, HELLO[f.k]); if (ws.show) return; }
    if (!p && f.s !== 'idle' && f.t > 240) { home(f); continue; } if (gap(f, f.hx, f.hy) > (KIND[f.k].boss ? 760 : 700) && !['ram', 'dart'].includes(f.s)) { f.t--; toward(f, f.hx, f.hy, 3); }
    AI[f.k](f, { ...D, p, d }); f.x = Math.round(f.x * 10) / 10; f.y = Math.round(f.y * 10) / 10; if (Number.isFinite(f.a)) f.a = Math.round(f.a * 1000) / 1000;
  }
  if (ws.ink?.length) { ws.ink = ws.ink.filter(o => ws.t - o.b < 110); for (const o of ws.ink) { o.x += o.dx; o.y += o.dy; for (const p of here) if (Math.hypot(p.x - o.x, p.y - o.y) < 32) bite(D, p, o.x, o.y, 'A FACEFUL OF INK'); } }
  // pearls give a heart back; so does peace; and where was it last quiet?
  if (ws.pearls?.length) ws.pearls = ws.pearls.filter(o => ws.t - o.b < 3000 && !(ws.t - o.b > 14 && swimmers.some(p => { if (Math.hypot(p.x - o.x, p.y - o.y) > 46) return false; me(p).wp = Math.min(most(ws), (me(p).wp ?? most(ws)) + 1); say(p, 'A GLOWING PEARL. ONE HEART BACK'); return true; })));
  if (ws.gone?.length) ws.gone = ws.gone.filter(o => ws.t - o.t < 40);
  if (ws.t % 40 === 0) for (const p of swimmers) { const h = me(p), near = all.some(f => gap(f, p.x, p.y) < 720); if (h.wp < most(ws) && ws.t - (h.wAt ?? -9999) > (near ? 900 : 260) && ws.t % 200 === 0) h.wp++; if (!near && !p.hop && !(h.high > 0) && !L.inBoil(p.x, p.y + FEET) && L.onLedge(p.x, p.y + FEET) < 0 && !L.inTrench(p.x, p.y + FEET, 40) && !C.solid(p.x, p.y, null)) h.calm = [Math.round(p.x), Math.round(p.y)]; }
}
/** Whether hearts should be shown to this player. */
export const danger = (ws, p) => ws.t - (p.fa?.wAt ?? -9999) < 400 || (p.fa?.wp ?? 9) < most(ws) || there(ws).some(f => f.s !== 'idle' && gap(f, p.x, p.y) < 640);
