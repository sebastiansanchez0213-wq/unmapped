// Hush: the ones that bite. Each is a different fight about sound: a blind hunter with a plated face, a pack that answers its
// own howl, a scream that comes in rings, a thing that makes no sound at all, a nest that hums, one that moves when you
// move, one that clicks in the dark, and two big ones. They are few, they give warning, and they come back late.

import { SOFT, CLAPPER, STANDS, RESTS, RASPS, country } from './hushmap.js';
import { FOOT, S, WILD_HP, say, tell, me, people, nearest, sound, heard, stroll, dist, freeNear, blocked, rocky, onTrail } from './hushcore.js';
import { shove } from './hushherd.js';
import { quietFoe } from './hushquietsim.js';

export const KIND = {
  hark: { hp: 24, r: 34, name: 'THE HARK' }, yowl: { hp: 12, r: 26 }, shrill: { hp: 21, r: 28 }, mum: { hp: 21, r: 30 }, nest: { hp: 27, r: 32 }, midge: { hp: 3, r: 16 }, mock: { hp: 27, r: 28 }, tick: { hp: 18, r: 26 },
  muffle: { hp: 96, r: 74, boss: true }, clapper: { hp: 90, r: 66, boss: true },
};
/** Where they live: kind and place. A pack is three. */
export const SPOTS = [
  ['hark', 1240, 3560], ['hark', 3180, 1080], ['hark', 19120, 9700], ['hark', 17560, 9340], ['yowl', 14700, 2900], ['yowl', 7560, 1960], ['shrill', 17720, 2700], ['shrill', 19500, 860], ['shrill', 21900, 1620],
  ['mum', 20280, 5420], ['mum', 17380, 5620], ['mum', 22200, 6240], ['nest', 2120, 10180], ['nest', 6280, 5480], ['nest', 8860, 11220], ['mock', 760, 7000], ['mock', 20720, 9940], ['mock', 22500, 9560], ['tick', 15040, 5400], ['tick', 13420, 8180],
];
export const AWAKE = 5, BACK = 9000, SCREAM_V = 7, SCREAM_R = 440;
const HELLO = { hark: 'BLIND, AND PLATED IN FRONT. IT RUNS AT NOISE. STRIKE FROM BEHIND.', yowl: 'ONE HOWLS, THE OTHERS ANSWER. HIT THE ONE THAT HOWLS.', shrill: 'IT FILLS ITS THROAT. DASH THROUGH THE RINGS.', mum: 'NOT A MUSHROOM. IT MAKES NO SOUND. WATCH IT.', nest: 'IT HUMS. BREAK THE NEST AND THEY ALL DROP.', mock: 'IT MOVES WHEN YOU MOVE.', tick: 'IT CLICKS TO FIND YOU. STAND STILL WHEN THE RING PASSES.' };
export const newMinis = () => ({ muffle: { k: 'muffle', key: 'm0', x: SOFT[0], y: SOFT[1] + 60, hp: KIND.muffle.hp, s: 'sit', t: 0, face: -1, z: 0, n: 0 }, clapper: { k: 'clapper', key: 'm1', x: CLAPPER[0], y: CLAPPER[1], hp: KIND.clapper.hp, s: 'graze', t: 0, face: -1, z: 0, n: 0 } });
const make = (k, key, x, y, home) => ({ k, key, x, y, hx: x, hy: y, home, hp: KIND[k].hp, s: 'idle', t: 0, face: key.length % 2 ? 1 : -1, z: 0 });
/** Somebody in the middle of a dash goes through things unhurt. */
const dashing = (state, p) => !!state.moveFx?.some(f => f.kind === 'dash' && f.who === p.id && f.t < 15);
const safe = p => RESTS.some(([x, y]) => Math.hypot(p.x - x, p.y + FOOT - y) < 130);

/** One heart less, a push, and a while of peace. */
function bite(C, p, from, words) {
  const h = me(p), ws = C.ws; if (h.winv > 0 || h.out > 0 || p.hop || h.pan != null || h.ride || p.hover?.on || p.untouched || dashing(C.state, p)) return false;
  h.wp = (Number.isFinite(h.wp) && h.wp > 0 ? h.wp : WILD_HP) - 1; h.winv = 74; h.wAt = ws.beat; sound(ws, p.x, p.y + FOOT, 60, 'ouch'); if (words) say(p, words);
  if (h.wp <= 0) { const [x, y] = h.calm ?? onTrail(p.x, p.y + FOOT); h.out = 46; h.outTo = [x, y]; h.wp = WILD_HP; h.winv = 200; p.frozen = 46; for (const f of Object.values(ws.foes)) if (dist(f, p.x, p.y) < 1100) { delete ws.foes[f.key]; ws.foesOff[f.home] = ws.beat + 500; } for (const m of Object.values(ws.minis)) if (!m.done && m.hp > 0 && !people(C.players).some(q => q !== p && dist(m, q.x, q.y) < 900)) rest(m); say(p, 'YOU FELL OVER. THE CUB DRAGGED YOU SOMEWHERE QUIET.'); return true; }
  const a = Math.atan2(p.y + FOOT - from.y, p.x - from.x) || 0; shove(p, Math.cos(a), Math.sin(a), from, 100); return true;
}
const rest = m => Object.assign(m, { hp: KIND[m.k].hp, s: m.k === 'muffle' ? 'sit' : 'graze', t: 0, z: 0, x: m.k === 'muffle' ? SOFT[0] : CLAPPER[0], y: m.k === 'muffle' ? SOFT[1] + 60 : CLAPPER[1] });
const set = (f, s) => { f.s = s; f.t = 0; };
const look = (f, x) => { if (Math.abs(x - f.x) > 4) f.face = x < f.x ? -1 : 1; };
const step = (f, x, y, sp) => { f.go = 1; return stroll(f, x, y, sp, (a, b) => blocked(a, b) || RESTS.some(([q, r]) => Math.hypot(a - q, b - r) < 150)); };
/** A straight run: false when something solid stopped it. */
const run = (f, sp) => { const x = f.x + f.dx * sp, y = f.y + f.dy * sp; if (rocky(x + f.dx * 26, y + f.dy * 20)) return false; f.x = x; f.y = y; f.go = 2; return true; };
const gap = (f, p) => Math.hypot(p.x - f.x, (p.y + FOOT - f.y) * 1.3);

const AI = {
  // it hears, turns, runs there, rears up, and snaps at whatever it thinks is in front of it
  hark(f, C) {
    const s = ['idle', 'nose', 'run', 'turn'].includes(f.s) && heard(C.fresh.filter(q => !['thud', 'tap', 'burl', 'clang'].includes(q.k)), f.x, f.y, 60), { p, d } = C;
    if (s && !(f.s === 'turn' && f.t < 8)) { f.tx = s.x; f.ty = s.y; look(f, s.x); if (f.s !== 'run') set(f, 'turn'); f.smell = 0; }
    if (f.s === 'idle') { f.smell = d < 260 ? (f.smell ?? 0) + 1 : 0; if (f.smell > 150) { set(f, 'nose'); return; } if (f.t % 260 > 150) { const a = f.t * 0.013 + f.hx; if (step(f, f.hx + Math.cos(a) * 190, f.hy + Math.sin(a) * 120, 1.1)) f.go = 0; } }
    else if (f.s === 'nose') { if (!p || d > 420) return set(f, 'idle'); step(f, p.x, p.y + FOOT, 1); if (d < 62) set(f, 'rear'); } // by smell, slowly
    else if (f.s === 'turn') { if (f.t > 14) set(f, 'run'); }
    else if (f.s === 'run') { const near = dist(f, f.tx, f.ty); if (near < 58 || step(f, f.tx, f.ty, 3.4) || f.t > 260) set(f, 'rear'); }
    else if (f.s === 'rear') { if (f.t > 25) { set(f, 'snap'); f.bit = 0; } }
    else if (f.s === 'snap') { if (f.t < 9) { const x = f.x + f.face * 9; if (!rocky(x + f.face * 24, f.y)) f.x = x; } for (const q of C.here) if (Math.abs(q.x - f.x - f.face * 38) < 56 && Math.abs(q.y + FOOT - f.y) < 44) bite(C, q, f, 'SNAP. IT HEARD YOU.'); if (f.t > 12) set(f, 'pant'); }
    else if (f.t > 48) { set(f, 'idle'); f.smell = 60; }
  },
  yowl(f, C) {
    const { ws, p, d } = C, pack = Object.values(ws.foes).filter(q => q.home === f.home && q.k === 'yowl');
    if (f.s === 'idle') { if ((p && d < 360) || heard(C.fresh, f.x, f.y, 260)) for (const q of pack) set(q, 'wait'); return; }
    if (!p || d > 900) { if (f.s !== 'idle' && step(f, f.hx, f.hy, 2.4)) set(f, 'idle'); return; }
    if (f.s === 'wait') { // round you, at a distance, until somebody starts
      look(f, p.x); const a = Math.atan2(f.y - p.y - FOOT, f.x - p.x) + 0.5, b = pack.indexOf(f); step(f, p.x + Math.cos(a) * 250, p.y + FOOT + Math.sin(a) * 180, 2.1);
      if (b === 0 && f.t > 46 && pack.every(q => q.s === 'wait')) { const lead = pack[(ws.beat >> 5) % pack.length]; set(lead, 'howl'); lead.first = 1; pack.filter(q => q !== lead).forEach((q, n) => { set(q, 'heed'); q.after = 40 + n * 22; q.first = 0; }); }
    } else if (f.s === 'heed') { look(f, p.x); if (f.t > f.after) set(f, 'howl'); }
    else if (f.s === 'howl') { if (f.t === (f.first ? 32 : 12)) sound(ws, f.x, f.y, 460, 'howl'); if (f.t > (f.first ? 40 : 20)) set(f, 'set'); }
    else if (f.s === 'set') { look(f, p.x); if (pack.every(q => q.s === 'set')) for (const q of pack) { const e = Math.hypot(p.x - q.x, p.y + FOOT - q.y) || 1; q.dx = (p.x - q.x) / e; q.dy = (p.y + FOOT - q.y) / e; set(q, 'aim'); } else if (f.t > 150) set(f, 'wait'); }
    else if (f.s === 'aim') { if (f.t > 20) set(f, 'charge'); }
    else if (f.s === 'charge') { if (f.dx) f.face = f.dx < 0 ? -1 : 1; if (!run(f, 7) || f.t > 62) return set(f, 'pant'); for (const q of C.here) if (gap(f, q) < 40) bite(C, q, f, 'RUN OVER. DASH THROUGH THEM.'); }
    else if (f.t > (f.s === 'daze' ? 100 : 62)) set(f, 'wait');
  },
  shrill(f, C) {
    const { ws, p, d } = C; if (p) look(f, p.x);
    if (f.s === 'idle') { if (p && d < 700 && d > 250) step(f, p.x, p.y + FOOT, 1.6); if (p && d < 430 && f.t > 34) set(f, 'swell'); }
    else if (f.s === 'swell') { if (f.t > 42) { set(f, 'scream'); ws.screams = [...ws.screams, { x: Math.round(f.x), y: Math.round(f.y), b: ws.beat, ids: [] }].slice(-4); sound(ws, f.x, f.y, 300, 'scream'); } }
    else if (f.s === 'scream') { if (f.t > 66) set(f, 'gasp'); } else if (f.t > 118) set(f, 'idle');
  },
  mum(f, C) { // not one sound from it, ever
    const { p, d } = C; if (f.s === 'idle') { if (p && d < 380) set(f, 'creep'); return; }
    if (f.s === 'creep') { if (!p || d > 640) return step(f, f.hx, f.hy, 1.4) && set(f, 'idle'); look(f, p.x); if (d > 74) step(f, p.x, p.y + FOOT, 1.9); else set(f, 'lift'); }
    else if (f.s === 'lift') { if (f.t > 32) { set(f, 'clap'); for (const q of C.here) if (gap(f, q) < 96) bite(C, q, f, 'NOT A SOUND. WATCH FOR WHEN IT LIFTS.'); } }
    else if (f.t > 70) set(f, 'creep');
  },
  nest(f, C) {
    const { ws, p, d } = C, mine = Object.values(ws.foes).filter(q => q.k === 'midge' && q.home === f.home).length;
    if (p && d < 560 && f.t > 96 && mine < 3 && Object.keys(ws.foes).length < AWAKE) { f.t = 0; const key = f.key + 'abcdefgh'[(f.n = ((f.n ?? 0) + 1) % 8)], m = make('midge', key, f.x, f.y + 4, f.home); m.z = 40; ws.foes[key] = m; }
    f.s = p && d < 560 && f.t > 66 && mine < 3 ? 'open' : 'idle';
  },
  midge(f, C) {
    const { ws, p, d } = C, nest = Object.values(ws.foes).find(q => q.k === 'nest' && q.home === f.home); f.z = 34 + Math.sin(f.t * 0.2 + f.key.charCodeAt(1)) * 8;
    if (f.s === 'off') { f.x += f.dx * 3; f.y += f.dy * 3; if (f.t > 44) f.s = 'idle'; return; }
    if (f.s === 'jab') { if (f.t > 17) { if (p && gap(f, p) < 58) bite(C, p, f, 'STUNG. BREAK THE NEST.'); const a = C.ws.beat; f.dx = Math.cos(a); f.dy = Math.sin(a) * 0.7; set(f, 'off'); f.mad = 600; } return; }
    if (!nest) { delete ws.foes[f.key]; fell(ws, f); return; }
    if (p && d < 640 && (me(p).still < 70 || d < 230 || f.mad > f.t)) { const w = Math.sin(f.t * 0.13 + f.key.charCodeAt(f.key.length - 1)) * 1.6; look(f, p.x); const e = d || 1; f.x += (p.x - f.x) / e * 2.5 - (p.y + FOOT - f.y) / e * w; f.y += (p.y + FOOT - f.y) / e * 2.5 + (p.x - f.x) / e * w; if (d < 36) set(f, 'jab'); }
    else { const a = f.t * 0.05 + f.key.charCodeAt(1); f.x += (nest.x + Math.cos(a) * 70 - f.x) * 0.05; f.y += (nest.y + Math.sin(a) * 40 - f.y) * 0.05; }
  },
  mock(f, C) {
    const { p, d } = C; if (!p || d > 760) { f.s = 'idle'; return; } const h = me(p); if (f.s === 'idle') { if (d < 440 && h.still === 0) set(f, 'play'); return; }
    if (f.back > 0) { f.back--; if (!blocked(f.x + f.dx * 9, f.y + f.dy * 9)) { f.x += f.dx * 9; f.y += f.dy * 9; } return; }
    if (f.s === 'play') { look(f, p.x); if (d < 82) return set(f, 'raise'); const sp = h.still === 0 ? 2.9 : h.still > 50 ? 0.8 : 0; if (sp) { step(f, p.x, p.y + FOOT, sp); f.like = p.face; } }
    else if (f.s === 'raise') { if (f.t > 28) { set(f, 'claw'); for (const q of C.here) if (gap(f, q) < 100 && (q.x - f.x) * f.face > -40) bite(C, q, f, 'IT COPIES WHAT YOU DO. ALMOST.'); } }
    else if (f.t > 52) set(f, 'play');
  },
  tick(f, C) {
    const { ws, p, d } = C; if (f.s === 'idle') { if (!p || d > 620) return; if (f.t > 74) { set(f, 'click'); f.ring = 1; sound(ws, f.x, f.y, 160, 'tick'); } if (d < 60 && f.t > 20) set(f, 'raise'); }
    else if (f.s === 'click') { const r = f.t * 7; for (const q of C.here) { const e = dist(f, q.x, q.y + FOOT); if (Math.abs(e - r) < 9 && me(q).still < 3 && !dashing(C.state, q)) { look(f, q.x); f.tx = q.x; f.ty = q.y + FOOT; return set(f, 'crouch'); } } if (r > 460) { set(f, 'walk'); } }
    else if (f.s === 'walk') { if (!p || d < 66) return set(f, d < 66 ? 'raise' : 'idle'); step(f, p.x, p.y + FOOT, 1.7); if (f.t > 70) set(f, 'idle'); } // no echo: it goes and looks
    else if (f.s === 'crouch') { if (f.t > 26) { f.x0 = f.x; f.y0 = f.y; set(f, 'leap'); } }
    else if (f.s === 'leap') { const u = Math.min(1, f.t / 16), e = Math.hypot(f.tx - f.x0, f.ty - f.y0) || 1, k = Math.min(1, 330 / e); f.x = f.x0 + (f.tx - f.x0) * u * k; f.y = f.y0 + (f.ty - f.y0) * u * k; f.z = 4 * 60 * u * (1 - u); if (u >= 1) { f.z = 0; if (rocky(f.x, f.y)) [f.x, f.y] = freeNear(f.x, f.y); for (const q of C.here) if (gap(f, q) < 54) bite(C, q, f, 'IT HEARD THE CLICK BOUNCE OFF YOU.'); set(f, 'pant'); } }
    else if (f.s === 'raise') { if (f.t > 26) { for (const q of C.here) if (gap(f, q) < 70) bite(C, q, f, 'IT FOUND YOU BY WALKING INTO YOU.'); set(f, 'pant'); } }
    else if (f.t > 66) set(f, 'idle');
  },
  // ---- a sack of felt as big as a hut. All sound goes into it
  muffle(f, C) {
    const { ws, p, d } = C, hot = f.hp < KIND.muffle.hp / 2; f.z = 0; if (f.done) { if (f.t < 400 && f.x < 19460) { f.x += 1; f.y -= 0.3; f.go = 1; } return; }
    if (!p || (d > 950 && f.s !== 'sit')) return rest(f); if (f.s === 'sit') { if (d < 340) { set(f, 'look'); tell(C.players, f.x, f.y, 900, 'THE MUFFLE. IT EATS ALL SOUND. HIT IT WHEN IT LIES FLAT.'); } return; }
    if (f.s === 'look') { look(f, p.x); if (d > 330) step(f, p.x, p.y + FOOT, 1.5); if (f.t > (hot ? 26 : 40)) { f.n++; set(f, f.n % 3 === 0 ? 'draw' : 'swell'); } }
    else if (f.s === 'swell') { look(f, p.x); if (f.t < (hot ? 28 : 34)) { const e = d || 1, k = Math.min(1, 430 / e); f.tx = Math.round(f.x + (p.x - f.x) * k); f.ty = Math.round(f.y + (p.y + FOOT - f.y) * k); } if (f.t > (hot ? 46 : 56)) { f.x0 = f.x; f.y0 = f.y; if (rocky(f.tx, f.ty)) { f.tx = SOFT[0]; f.ty = SOFT[1]; } set(f, 'leap'); } }
    else if (f.s === 'leap') { const u = Math.min(1, f.t / 24); f.x = f.x0 + (f.tx - f.x0) * u; f.y = f.y0 + (f.ty - f.y0) * u; f.z = 4 * 130 * u * (1 - u); if (u >= 1) { set(f, 'flat'); f.z = 0; f.struck = ws.beat; for (const q of C.here) if (gap(f, q) < 122) bite(C, q, f, 'WATCH ITS SHADOW, AND BE GONE.'); } }
    else if (f.s === 'draw') { look(f, p.x); if (f.t > 46) { const a = Math.atan2(p.y + FOOT - f.y, p.x - f.x), n = hot ? 7 : 5; for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * 0.42; ws.puffs.push({ x: Math.round(f.x + Math.cos(b) * 60), y: Math.round(f.y + Math.sin(b) * 40), dx: Math.cos(b) * 3, dy: Math.sin(b) * 2.4, b: ws.beat }); } set(f, 'flat'); f.t = 30; } }
    else if (f.t > (hot ? 76 : 92)) set(f, 'look');
  },
  // ---- a beast in a bell. It runs at noise; what rings it is stone
  clapper(f, C) {
    const { ws, p, d } = C; f.z = 0; if (f.done) { if (f.t % 400 > 330 && f.x > 9700) { f.x -= 0.6; f.go = 1; f.face = -1; } return; } if (!p || d > 1100) { if (f.s !== 'graze' || f.hp < KIND.clapper.hp) rest(f); return; }
    const s = ['graze', 'turn'].includes(f.s) && heard(C.fresh.filter(q => !['bell', 'clang', 'ouch', 'burl'].includes(q.k)), f.x, f.y, 80);
    const go = (x, y) => { const e = Math.hypot(x - f.x, y - f.y) || 1; f.dx = (x - f.x) / e; f.dy = (y - f.y) / e; f.left = Math.min(900, e + 240); look(f, x); set(f, 'toll'); };
    if (f.s === 'graze') { if (s || d < 230) { if (!f.met) { f.met = 1; tell(C.players, f.x, f.y, 900, 'THE CLAPPER. ALL BELL. LET IT RUN INTO THE STANDING STONES.'); } go(s ? s.x : p.x, s ? s.y : p.y + FOOT); } }
    else if (f.s === 'turn') { look(f, p.x); if (d < 150 && f.t > 24) set(f, 'swing'); else if (s && f.t > 12) go(s.x, s.y); else if (f.t > 70) go(p.x, p.y + FOOT); }
    else if (f.s === 'swing') { if (f.t > 36) { sound(ws, f.x, f.y, 520, 'bell'); f.rang = ws.beat; for (const q of C.here) if (gap(f, q) < 178) bite(C, q, f, 'IT RINGS ITSELF. KEEP AWAY WHEN IT SWAYS.'); set(f, 'turn'); } }
    else if (f.s === 'toll') { if (f.t > 46) set(f, 'rush'); }
    else if (f.s === 'rush') {
      const i = STANDS.findIndex(([x, y]) => Math.hypot(f.x + f.dx * 40 - x, (f.y + f.dy * 30 - y) * 1.3) < 74);
      if (i >= 0) { f.stone = i; set(f, 'rung'); f.rang = ws.beat; sound(ws, f.x, f.y, 1100, 'bell'); tell(C.players, f.x, f.y, 900, 'BONG. NOW, WHILE ITS SOFT SIDE SHOWS.'); return; }
      f.left -= 6.4; if (f.left <= 0 || !run(f, 6.4)) return set(f, 'turn'); if (f.t % 14 === 0) sound(ws, f.x, f.y, 200, 'burl'); for (const q of C.here) if (gap(f, q) < 72) bite(C, q, f, 'BOWLED OVER. STAND BEHIND A STONE.');
    } else if (f.t > 150) set(f, 'turn');
  },
};
const fell = (ws, f) => { ws.fell = [...ws.fell.filter(o => ws.beat - o.b < 60), { k: f.k, x: Math.round(f.x), y: Math.round(f.y), z: Math.round(f.z ?? 0), face: f.face, b: ws.beat }].slice(-6); };

/** A blow has landed. */
function struck(ws, f, p, out, dmg) {
  const d = Number.isFinite(dmg) ? dmg : 3; let k = 1; if (f.done || f.hp <= 0) return; f.hurt = 10;
  if (f.k === 'hark') { const front = (p.x - f.x) * f.face > 0 && Math.abs(p.y + FOOT - f.y) < Math.abs(p.x - f.x) * 1.5 && !['pant', 'snap'].includes(f.s); k = front ? 0.34 : 1.7; if (front) { f.clang = ws.beat; sound(ws, f.x, f.y, 120, 'clang'); if (!(f.told > 0)) { f.told = 1; say(p, 'CLANG. ITS FACE IS PLATED. GO ROUND BEHIND.'); } } if (['idle', 'nose'].includes(f.s)) { f.tx = p.x; f.ty = p.y + FOOT; look(f, p.x); set(f, 'turn'); } }
  else if (f.k === 'yowl') { if (f.s === 'howl' || f.s === 'heed') { for (const q of Object.values(ws.foes)) if (q.home === f.home) set(q, 'daze'); tell(out, f.x, f.y, 700, 'THE HOWL BREAKS OFF. THEY HAVE LOST THE TUNE.'); } else if (f.s === 'idle') set(f, 'wait'); }
  else if (f.k === 'mock') { if (!(ws.beat - (f.hopped ?? -999) < 110) && !['raise', 'claw'].includes(f.s)) { const e = Math.hypot(f.x - p.x, f.y - p.y - FOOT) || 1; f.dx = (f.x - p.x) / e; f.dy = (f.y - p.y - FOOT) / e; f.back = 13; f.hopped = ws.beat; } if (f.s === 'idle') set(f, 'play'); }
  else if (f.k === 'mum' && f.s === 'idle') set(f, 'creep');
  else if (f.k === 'muffle') { k = f.s === 'flat' ? 1 : 0.4; if (f.s === 'sit') set(f, 'look'); }
  else if (f.k === 'clapper') { const open = f.s === 'rung'; k = open ? 1.7 : 0.25; if (!open) { f.clang = ws.beat; sound(ws, f.x, f.y, 150, 'clang'); } if (f.s === 'graze') set(f, 'turn'); }
  f.hp = Math.round((f.hp - Math.max(0.5, d * k)) * 10) / 10; if (f.hp > 0) return; f.hp = 0; fell(ws, f);
  if (KIND[f.k].boss) {
    f.done = 1; f.hp = 0; set(f, 'done');
    if (f.k === 'muffle') { if (ws.step === S.MUTE) ws.step = S.VIOLET; ws.feltAt = ws.beat; tell(out, f.x, f.y, 1600, 'IT LETS ALL THE NOISE OUT AT ONCE. THE FELT IN THE GAP FALLS IN.'); sound(ws, f.x, f.y, 900, 'mom'); }
    else { ws.felt = 1; tell(out, f.x, f.y, 1600, 'ITS TONGUE CAME LOOSE, ALL FELT. UNDER YOUR BOOTS: SOFTER STEPS.'); }
    return;
  }
  delete ws.foes[f.key]; ws.berries = [...ws.berries, { x: Math.round(f.x), y: Math.round(f.y), b: ws.beat }].slice(-8);
  if (f.k === 'nest') { for (const q of Object.values(ws.foes)) if (q.home === f.home) { fell(ws, q); delete ws.foes[q.key]; } say(p, 'THE HUM STOPS.'); }
  if (!Object.values(ws.foes).some(q => q.home === f.home && q.k !== 'midge')) ws.foesOff[f.home] = ws.beat + BACK;
}
/** For the moves: everything here that can be hit, shoved, dragged and held. */
export function foes(state, ws) {
  if (ws.fight) return quietFoe(ws, Object.values(state.players ?? {})); if (!ws.foes || !ws.minis || ws.meet || ws.wake) return []; const near = Object.values(state.players ?? {}).filter(p => p.area === 'planet'), all = [...Object.values(ws.foes), ...Object.values(ws.minis).filter(m => !m.done && near.some(p => dist(m, p.x, p.y) < 900))];
  return all.map(f => { const K = KIND[f.k], heavy = K.boss ? 0.12 : f.k === 'nest' ? 0 : 0.6, move = (x, y) => { if (Number.isFinite(x) && Number.isFinite(y) && !rocky(x, y)) { f.x = x; f.y = y; } }; return { x: f.x, y: f.y - FOOT - (f.z ?? 0) * 0.6, r: K.r, key: 'hu' + f.key, hp: f.hp, max: K.hp, ...(K.boss && f.s !== 'sit' && f.s !== 'graze' ? { boss: true } : {}), hit: (p, out, dmg) => struck(ws, f, p, Object.values(state.players ?? {}), dmg), push: (dx, dy) => move(f.x + dx * heavy, f.y + dy * heavy), pull: (x, y) => { if (!K.boss) move(x, y + FOOT); else move(f.x + (x - f.x) * 0.06, f.y + (y + FOOT - f.y) * 0.06); }, hold: n => { f.held = Math.max(f.held ?? 0, K.boss ? Math.min(n, 12) : n); } }; });
}

export function wildTick(state, ws, players, fresh) {
  const all = people(players).filter(p => !p.hover?.on), out = all.filter(p => !p.jar && !(me(p).out > 0) && me(p).pan == null && !me(p).ride);
  // who wakes up, and who has been left alone long enough
  const list = Object.values(ws.foes); for (const f of list) if (!all.some(p => dist(f, p.x, p.y) < 1500)) delete ws.foes[f.key];
  if (ws.beat % 20 === 7) SPOTS.forEach(([k, x, y], i) => {
    if ((ws.foesOff[i] ?? 0) > ws.beat || Object.values(ws.foes).some(f => f.home === i)) return; if (k === 'tick' && ws.step !== S.HOLLOW) return;
    const d = Math.min(...all.map(p => Math.hypot(p.x - x, p.y + FOOT - y)), 1e9), n = k === 'yowl' ? 3 : 1; if (d > 1050 || (d < 600 && ws.foesOff[i]) || Object.keys(ws.foes).length + n > AWAKE) return;
    for (let q = 0; q < n; q++) { const [a, b] = freeNear(x + (q % 2) * 90 - 40, y + q * 46); ws.foes[`${i}${'xyz'[q]}`] = make(k, `${i}${'xyz'[q]}`, a, b, i); }
  });
  for (const f of [...Object.values(ws.foes), ws.minis.muffle, ws.minis.clapper]) {
    if (KIND[f.k].boss && !all.some(p => dist(f, p.x, p.y) < 1500)) { if (!f.done && f.hp < KIND[f.k].hp) rest(f); continue; } if (!ws.foes[f.key] && !KIND[f.k].boss) continue;
    f.go = 0; if (f.hurt > 0) f.hurt--; if (f.held > 0) { f.held--; continue; } f.t++;
    const here = out.filter(p => !safe(p)); let p = null, d = 1e9; for (const q of here) { const e = dist(f, q.x, q.y + FOOT); if (e < d) { d = e; p = q; } }
    if (p && d < 420 && !(ws.met ??= {})[f.k] && HELLO[f.k] && f.s !== 'idle') { ws.met[f.k] = 1; say(p, HELLO[f.k]); }
    AI[f.k](f, { state, ws, players, fresh, here, p, d });
  }
  // rings of a scream: jump or dash through them
  ws.screams = ws.screams.filter(s => ws.beat - s.b < 40 + SCREAM_R / SCREAM_V); const C = { state, ws, players };
  for (const s of ws.screams) for (let n = 0; n < 3; n++) { const r = (ws.beat - s.b - n * 20) * SCREAM_V; if (r < 0 || r > SCREAM_R) continue; for (const p of out) { const d = Math.hypot(p.x - s.x, p.y + FOOT - s.y), id = p.id + '/' + n; if (Math.abs(d - r) < 10 && !s.ids.includes(id)) { s.ids.push(id); if (p.hop || dashing(state, p)) continue; if (!bite(C, p, s, 'DASH THROUGH THE RINGS.')) shove(p, (p.x - s.x) / (d || 1), (p.y + FOOT - s.y) / (d || 1), s, 90); } } }
  ws.puffs = ws.puffs.filter(o => ws.beat - o.b < 104); for (const o of ws.puffs) { o.x += o.dx; o.y += o.dy; for (const p of out) if (Math.hypot(p.x - o.x, p.y + FOOT - o.y) < 36) bite(C, p, o, 'A FACEFUL OF FELT.'); }
  ws.berries = ws.berries.filter(o => ws.beat - o.b < 2400);
  // hearts come back in peace; and where was it last quiet?
  for (const p of all) {
    const h = me(p); if (h.winv > 0) h.winv--; if (!Number.isFinite(h.wp)) h.wp = WILD_HP;
    for (const o of [...ws.berries]) if (Math.hypot(o.x - p.x, o.y - p.y - FOOT) < 38 && ws.beat - o.b > 16) { ws.berries.splice(ws.berries.indexOf(o), 1); h.wp = Math.min(WILD_HP, h.wp + 1); h.ate = ws.beat; say(p, 'IT DROPPED A HEART-BERRY.'); }
    if (h.wp < WILD_HP && ws.beat % (safe(p) ? 50 : 360) === 0 && ws.beat - (h.wAt ?? -9999) > (safe(p) ? 40 : 700)) h.wp++;
    if (safe(p) && !(ws.taught & 16384)) { ws.taught |= 16384; say(p, 'A SPRING THAT CHATTERS. NOTHING HEARS YOU HERE. REST.'); }
    if (ws.beat % 30 === 0 && !p.hop && h.pan == null && !h.ride && !(h.out > 0) && !Object.values(ws.foes).some(f => dist(f, p.x, p.y) < 700) && !(country(p.x, p.y + FOOT) === 'hollow') && !blocked(p.x, p.y + FOOT) && !Object.values(ws.minis).some(m => !m.done && dist(m, p.x, p.y) < 620)) h.calm = [Math.round(p.x), Math.round(p.y + FOOT)];
  }
}
/** Is there anything near this player worth showing hearts for? */
export const inDanger = (ws, p) => ws.beat - (p.hu?.wAt ?? -9999) < 500 || (p.hu?.wp ?? WILD_HP) < WILD_HP || Object.values(ws.foes ?? {}).some(f => f.s !== 'idle' && dist(f, p.x, p.y) < 620) || Object.values(ws.minis ?? {}).some(m => !m.done && !['sit', 'graze'].includes(m.s) && dist(m, p.x, p.y) < 900);
export { RASPS, fell };
