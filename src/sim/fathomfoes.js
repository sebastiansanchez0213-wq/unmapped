// What hunts in Fathom, outside the town: one kind to a country, few and big. In the long bones the THREADER, which strikes
// out of its hole and can be cut while it is stretched; under the pale plain the LID, which opens beneath whoever passes its
// little light; by the trench the DEAF ONE, blind, which goes where the last bubbles rose; by the chimneys the GLASS, needles
// round one bright heart. In the west of the kelp lies a great pearl, which gives one more heart for good. Every blow is shown
// first, takes one heart, and leaves its owner open. No drawing here.

import * as L from './fathomlay.js';
import { onLine } from './fathomwater.js';

const { FEET } = L;
export const HEARTS = 4, BACK = 15000, AWAKE = 3, SEEN = 1300;
export const KIND = {
  eel: { hp: 24, r: 36 }, lid: { hp: 27, r: 58 }, deaf: { hp: 36, r: 54 }, glass: { hp: 21, r: 26 },
};
/** Where they live. */
export const SPOTS = [
  ['eel', 1640, 7560], ['eel', 3020, 7760], ['eel', 1560, 8840], ['lid', 13560, 3420], ['lid', 12500, 2960], ['lid', 13620, 7760], ['lid', 12700, 8260],
  ['deaf', 8960, 2760], ['deaf', 8960, 7700], ['glass', 6350, 8230], ['glass', 8860, 8420],
];
export const PEARL = [2320, 1620]; // where the great pearl lies, in its open shell
const HELLO = { eel: 'IT STRIKES OUT OF ITS HOLE. CUT IT WHILE IT IS LONG.', lid: 'NOBODY LEFT THAT LIGHT THERE. LURE IT OPEN, THEN CUT.', deaf: 'BLIND. IT GOES WHERE YOUR BUBBLES ROSE.', glass: 'NEEDLES ROUND A HEART. WAIT UNTIL THEY SPREAD.' };
const STILL = new Set(['eel', 'lid']);
/** The moments in which each of them is open to a blow, and how much a blow counts then and otherwise. */
const OPEN = { eel: ['out', 'stuck', 'back'], lid: ['snap', 'gape'], deaf: ['stuck'], glass: ['loose'] }, SHUT = { deaf: 0.35, glass: 0.3 };
export const soft = f => OPEN[f.k].includes(f.s) || f.swept > 0;

const say = (p, text) => { p.notice = text; p.noticeId = (p.noticeId ?? 0) + 1; }, me = p => (p.fa ??= {});
const set = (f, s) => { f.s = s; f.t = 0; }, gap = (f, x, y) => Math.hypot(f.x - x, (f.y - y) * 1.1), look = (f, x) => { if (Math.abs(x - f.x) > 6) f.face = x < f.x ? -1 : 1; };
/** Water in which one of them may be: never the town, never where the ground stops. */
const wet = (x, y) => L.rim(x, y + FEET) > 90 && !L.inCity(x, y + FEET, 1.06) && !L.inTrench(x, y + FEET, 20) && !L.inBoil(x, y + FEET) && !L.inGully(x, y + FEET);
const swim = (f, vx, vy) => { if (wet(f.x + vx, f.y)) f.x += vx; if (wet(f.x, f.y + vy)) f.y += vy; };
const toward = (f, x, y, v) => { const d = Math.hypot(x - f.x, y - f.y) || 1; if (d > v) swim(f, (x - f.x) / d * v, (y - f.y) / d * v); look(f, x); return d; };
const dashing = (ws, p) => ws.t - (p.fa?.burst?.[0] ?? -99) < 16; // (a dash goes through things unhurt)
export const most = ws => HEARTS + (ws.heart ? 1 : 0);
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
};

function struck(state, ws, f, p, out, dmg) {
  if (!(f.hp > 0)) return; const open = soft(f), k = open ? 1.2 : SHUT[f.k] ?? 1;
  f.hurt = open ? 9 : 0; f.clang = open ? 0 : 9; if (!open && !(f.told > ws.t - 400)) { f.told = ws.t; say(p, 'TOO HARD. WAIT UNTIL IT IS OPEN'); } f.hp = Math.round((f.hp - Math.max(0.5, (dmg ?? 3) * k)) * 10) / 10; if (f.hp > 0) return; f.hp = 0;
  delete ws.foes[f.key]; ws.foesOff[f.home] = ws.t + BACK; ws.pearls = [...(ws.pearls ?? []), { x: Math.round(f.x + (f.k === 'eel' ? Math.cos(f.a) * 60 : 0)), y: Math.round(f.y), b: ws.t }].slice(-6); ws.gone = [...(ws.gone ?? []), { k: f.k, x: Math.round(f.x), y: Math.round(f.y), t: ws.t }].slice(-4);
}

const there = ws => Object.values(ws.foes ?? {});
export const alive = there;
/** For the moves: what can be hit, shoved, dragged and held. */
export function foes(state, ws) {
  if (ws.show) return []; const near = Object.values(state.players ?? {}).filter(p => p.area === 'planet' && p.x < 16000);
  return there(ws).filter(f => !(f.k === 'lid' && !soft(f)) && !(f.k === 'eel' && f.s === 'idle') && near.some(p => gap(f, p.x, p.y) < 950)).map(f => {
    const K = KIND[f.k], w = STILL.has(f.k) ? 0 : 0.7; let x = f.x, y = f.y; if (f.k === 'eel') { const p = near.reduce((a, b) => (gap(f, a.x, a.y) < gap(f, b.x, b.y) ? a : b)); [x, y] = onEel(f, p.x, p.y); }
    return { x, y, r: K.r, key: 'fa' + f.key, hp: f.hp, max: K.hp, hit: (p, out, dmg) => struck(state, ws, f, p, out, dmg), push: (dx, dy) => { if (w && Number.isFinite(dx + dy)) swim(f, dx * w, dy * w); }, pull: (a, b) => { if (w && Number.isFinite(a + b) && wet(a, b)) { f.x = a; f.y = b; } }, hold: n => { f.held = Math.max(f.held ?? 0, n); } };
  });
}

/** Hidden from the way it works: C = { solid(x, y, p), warp(p, x, y) }. (Older saves may still hold a creature that is gone.) */
export function foesTick(state, ws, out, C) {
  ws.foes ??= {}; ws.foesOff ??= {}; if (ws.minis) { if (ws.minis.keeper?.done || ws.minis.keeper?.hp === 0) ws.heart = 1; delete ws.minis; } delete ws.ink; const move = (p, vx, vy) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(vx), Math.abs(vy)) / 8)); for (let i = 0; i < n; i++) { if (!C.solid(p.x + vx / n, p.y, p)) p.x += vx / n; if (!C.solid(p.x, p.y + vy / n, p)) p.y += vy / n; } };
  const swimmers = out.filter(p => p.x < 16000 && !p.hover?.on);
  // a cut pushes you back a little, here
  for (const p of swimmers) { const h = me(p); for (const f of state.moveFx ?? []) if (f.kind === 'slash' && f.who === p.id && f.n > (h.fx ?? 0)) { h.fx = f.n; if (f.t < 16) { h.wake = [ws.t, Math.round(p.x), Math.round(p.y), Math.round(f.angle * 100) / 100]; kick(p, -Math.cos(f.angle) * 2.6, -Math.sin(f.angle) * 2.6); } } if (h.kv && !p.hop) { move(p, ...h.kv); h.kv = Math.hypot(...h.kv) < 0.4 ? null : [h.kv[0] * 0.88, h.kv[1] * 0.88]; } if (h.winv > 0) h.winv--; }
  if (!ws.heart && !ws.show) { const p = swimmers.find(q => !q.hop && Math.hypot(q.x - PEARL[0], q.y - PEARL[1]) < 70); if (p) { ws.heart = 1; for (const q of swimmers) { me(q).wp = most(ws); me(q).wAt = ws.t; } say(p, 'THE GREAT PEARL. ONE MORE HEART FOR YOU'); } }
  if (ws.show) return; const here = swimmers.filter(p => !p.hop && !L.inCity(p.x, p.y + FEET, 1)), all = there(ws);
  for (const f of Object.values(ws.foes)) if (!swimmers.some(p => gap(f, p.x, p.y) < SEEN + 300)) delete ws.foes[f.key];
  if (ws.t % 20 === 7) SPOTS.forEach(([k, x, y], i) => { const d = Math.min(1e9, ...swimmers.map(p => Math.hypot(p.x - x, p.y - y))); if (ws.foes['s' + i] || (ws.foesOff[i] ?? 0) > ws.t || d > SEEN || d < 420 && ws.foesOff[i] || Object.keys(ws.foes).length >= AWAKE) return; ws.foes['s' + i] = { k, key: 's' + i, home: i, x, y, hx: x, hy: y, hp: KIND[k].hp, s: 'idle', t: 0, face: -1, a: Math.PI / 2, len: 0 }; });
  const D = { state, ws, here, all, warp: C.warp, move };
  for (const f of all) {
    if (f.hurt > 0) f.hurt--; if (f.clang > 0) f.clang--;
    if (f.held > 0) { f.held--; continue; } f.t++;
    if (!STILL.has(f.k)) { f.swept = Math.max(0, (f.swept ?? 0) - 1); for (const s of L.STREAMS) { if (s.on && !s.on(ws)) continue; const q = onLine(s.p, f.x, f.y + FEET); if (q.d < 60 && q.left > 40) { swim(f, q.dx * 4.2, q.dy * 4.2); f.swept = 16; break; } } if (f.swept > 0) { if (gap(f, f.hx, f.hy) > 1100) home(f); continue; } } // (a current rolls them over: that is a good moment)
    let p = null, d = 1e9; for (const q of here) { const e = gap(f, q.x, q.y); if (e < d) { d = e; p = q; } } if (p && d > 900) p = null;
    if (p && d < 460 && !(ws.met ??= {})[f.k] && !(f.k === 'lid' && f.s === 'idle')) { ws.met[f.k] = 1; say(p, HELLO[f.k]); }
    if (!p && f.s !== 'idle' && f.t > 240) { home(f); continue; } if (gap(f, f.hx, f.hy) > 700 && f.s !== 'dart') { f.t--; toward(f, f.hx, f.hy, 3); }
    AI[f.k](f, { ...D, p, d }); f.x = Math.round(f.x * 10) / 10; f.y = Math.round(f.y * 10) / 10; if (Number.isFinite(f.a)) f.a = Math.round(f.a * 1000) / 1000;
  }
  // pearls give a heart back; so does peace; and where was it last quiet?
  if (ws.pearls?.length) ws.pearls = ws.pearls.filter(o => ws.t - o.b < 3000 && !(ws.t - o.b > 14 && swimmers.some(p => { if (Math.hypot(p.x - o.x, p.y - o.y) > 46) return false; me(p).wp = Math.min(most(ws), (me(p).wp ?? most(ws)) + 1); say(p, 'A GLOWING PEARL. ONE HEART BACK'); return true; })));
  if (ws.gone?.length) ws.gone = ws.gone.filter(o => ws.t - o.t < 40);
  if (ws.t % 40 === 0) for (const p of swimmers) { const h = me(p), near = all.some(f => gap(f, p.x, p.y) < 720); if (h.wp < most(ws) && ws.t - (h.wAt ?? -9999) > (near ? 900 : 260) && ws.t % 200 === 0) h.wp++; if (!near && !p.hop && !(h.high > 0) && !L.inBoil(p.x, p.y + FEET) && L.onLedge(p.x, p.y + FEET) < 0 && !L.inTrench(p.x, p.y + FEET, 40) && !C.solid(p.x, p.y, null)) h.calm = [Math.round(p.x), Math.round(p.y)]; }
}
/** Whether hearts should be shown to this player. */
export const danger = (ws, p) => ws.t - (p.fa?.wAt ?? -9999) < 400 || (p.fa?.wp ?? 9) < most(ws) || there(ws).some(f => f.s !== 'idle' && gap(f, p.x, p.y) < 640);
