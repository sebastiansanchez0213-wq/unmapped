// What lives wild on Coldcourt, and can be fought with whatever moves you have. Each kind is as clever as a fish and has
// one trick, always shown before it comes: something that tunnels under the snow and leaps, a pack that goes for whoever
// stands still, a jelly that clings, a tusker that gets stuck in ice, a nest that spits, a neck under the lake, a crab
// that looks like a stone; and in the castle icicle bats, balls of frozen fluff, empty suits, and a wardrobe. Three big
// ones have places of their own. Everything is plain numbers in ws.wild, so it can be saved. No drawing, no input.

import * as M from './coldcourtmap.js';
import { hash } from './smallplanet.js';

export const HEARTS = 6, CROWD = 5, AWAY = 15000; // (they come back after five minutes)
const BIG = 60, md = (a, n) => ((a % n) + n) % n;
const say = (p, text) => { p.notice = text; p.noticeId = (p.noticeId ?? 0) + 1; };
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** kind: health, how wide it is, how far off it notices you, how heavily it takes a shove, what it is called when it goes. */
export const KINDS = {
  burrow: { hp: 15, r: 26, see: 430, push: 1 }, hound: { hp: 6, r: 22, see: 430, push: 1.2 }, jelly: { hp: 12, r: 26, see: 390, push: 1.3 }, tusker: { hp: 27, r: 40, see: 420, push: 0.3 },
  nest: { hp: 42, r: 44, see: 430, push: 0 }, scald: { hp: 3, r: 16, see: 700, push: 1.6 }, eel: { hp: 21, r: 40, see: 400, push: 0 }, crab: { hp: 15, r: 32, see: 200, push: 0.5 },
  bat: { hp: 6, r: 20, see: 150, push: 1.2 }, armour: { hp: 18, r: 28, see: 320, push: 0.4 }, mimic: { hp: 30, r: 40, see: 130, push: 0.3 }, lint: { hp: 3, r: 20, see: 460, push: 1.6 },
  heap: { hp: 45, r: 70, see: 900, push: 0, big: 'THE LOST WASH' }, kettle: { hp: 60, r: 62, see: 400, push: 0, big: 'THE OLD KETTLE' }, pike: { hp: 60, r: 60, see: 430, push: 0, big: 'THE PALE PIKE' },
};
export const BOSSES = ['heap', 'kettle', 'pike'];

// ---- where they live
let homes = null;
const CASTLE = [ // [kind, x, y, how many]
  ['armour', 7060, 5800, 1], ['armour', 8560, 5800, 1], ['lint', 9240, 4180, 3], ['lint', 10960, 4180, 3], ['mimic', 5640, 3230, 1],
  ['bat', 4640, 2700, 1], ['bat', 4900, 2705, 1], ['bat', 4840, 2215, 1], ['bat', 5160, 2215, 1], ['bat', 4620, 1760, 1], ['bat', 4960, 1755, 1],
];
/** All the homes: { id, k, x, y, n }. The same every time. */
export function dens() {
  if (homes) return homes; homes = [];
  const clear = (x, y, l, r) => l.every(([a, b]) => Math.hypot(a - x, b - y) > r);
  for (let j = 0; j < 22; j++) for (let i = 0; i < 29; i++) {
    const x = Math.round((i + 0.2 + hash(i, j, 91) * 0.6) * 660), y = Math.round((j + 0.2 + hash(i, j, 92) * 0.6) * 590), r = hash(i, j, 93), k = M.biome(x, y);
    if (M.coast(x, y) < (k === 'springs' ? 290 : 170) || M.inside([M.MOAT[0] - 260, M.MOAT[1] - 200, M.MOAT[2] + 260, M.MOAT[3] + 330], x, y) || Math.hypot((x - 6700) / 1.75, y - 8200) < 1080 || Math.hypot(x - M.PAD.x, y - M.PAD.y) < 1150) continue;
    if (safe(x, y) || !clear(x, y, M.WARM, 560) || !clear(x, y, M.NOOKS, 420) || !clear(x, y, M.DENS, 760) || !clear(x, y, Object.values(M.TOYS), 330) || M.offRoad(x, y) < 70 || M.pool(x, y) || (k !== 'lake' && M.onBay(x, y) < 1.3)) continue;
    const kind = { fields: r < 0.5 && 'burrow', wood: r < 0.62 && 'hound', glacier: r < 0.36 ? 'tusker' : r < 0.72 && 'jelly', springs: r < 0.55 && 'nest', lake: r < 0.66 && 'eel', shore: r < 0.7 && 'crab' }[k];
    if (!kind || [[0, 0], [40, 0], [-40, 0], [0, 40], [0, -40]].some(([a, b]) => M.solid({ step: 8 }, x + a, y + b))) continue;
    homes.push({ id: `${i}.${j}`, k: kind, x, y, n: kind === 'hound' ? 3 : 1 });
  }
  CASTLE.forEach(([k, x, y, n], i) => homes.push({ id: 'c' + i, k, x, y, n }));
  homes.push({ id: 'heap', k: 'heap', x: 10800, y: 6000, n: 1 }, { id: 'kettle', k: 'kettle', x: M.DENS[0][0], y: M.DENS[0][1], n: 1 }, { id: 'pike', k: 'pike', x: M.DENS[1][0], y: M.DENS[1][1], n: 1 });
  return homes;
}
const wild = ws => (ws.wild ??= { on: {}, gone: {}, mini: { heap: (ws.wash ?? 0) >= 3 || ws.step > 2 }, paid: {}, drops: [], puffs: [], n: 0 });
/** Is this big one still to be beaten? */
export const waits = (ws, k) => !wild(ws).mini[k];
/** The heap of lost washing sits on the last tub. */
export const blocked = ws => ws.step === 2 && ws.wash === 2 && waits(ws, 'heap');

const make = (h, i) => { const K = KINDS[h.k], a = i * 2.1 + 0.4, d = h.n > 1 ? 46 : 0; return { id: `${h.id}:${i}`, home: h.id, k: h.k, x: h.x + Math.cos(a) * d, y: h.y + Math.sin(a) * d * 0.7, hx: h.x, hy: h.y, i, hp: K.hp, max: K.hp, st: 'idle', t: Math.floor(hash(i, h.x, 7) * 60), dx: 1, dy: 0, z: 0, hurt: 0, held: 0, kx: 0, ky: 0 }; };
const set = (f, st) => { f.st = st; f.t = 0; f.tries = 0; };

// ---- hurting a player
/** One blow. It never takes more than two of your six, and leaves you alone for a second afterwards. */
export function hurt(ws, p, n, from, words) {
  const c = p.cold; if (!c || c.go || c.tub || c.show > 0 || p.king || p.hover?.on || p.untouched || c.inv > 0 || c.mv > 11) return false; // (nothing hits you in the middle of a dash)
  c.hp = Math.max(0, (c.hp ?? HEARTS) - n); c.inv = 58; c.calm = 0; p.zapped = (p.zapped ?? 0) + 1; if (c.soup) c.soup.left = Math.max(0, c.soup.left - 0.12);
  if (from) { const d = Math.hypot(p.x - from.x, p.y - from.y) || 1; c.kick = [(p.x - from.x) / d * 9, (p.y - from.y) / d * 9]; }
  if (c.hp > 0) { if (words) say(p, words); return true; }
  // off to somewhere warm: nothing is lost
  const [x, y] = rest(p); c.go = { kind: 'warp', path: [[p.x, p.y], [x, y]], t: 0, n: 32 }; c.hp = HEARTS; c.inv = 160; c.slow = 0; delete c.kick; delete p.drift; delete c.soup;
  say(p, M.roomAt(p.x, p.y) ? 'THEY SWEEP YOU UP, AND PUT YOU DOWN WHERE IT IS QUIET' : 'YOU WAKE UP BESIDE A WARM STOVE'); return true;
}
const QUIET = { gate: [7800, 5980], yard: [7800, 5980], kitchen: [6400, 6080], wash1: [9170, 4380], wash2: [10230, 6180], gallery: [6560, 4262], bells: [4520, 3560], arms: [5560, 2600], bed: [6060, 3180], throne: [9140, 2380], crawl: [6830, 1514], staff: [9560, 3400] };
/** Where you are carried to from here: the way in to the room, or the nearest stove. */
function rest(p) { const r = M.roomAt(p.x, p.y); if (r) return QUIET[r] ?? QUIET.gate; let b = [M.PAD.x, M.PAD.down + 70], d = Math.hypot(b[0] - p.x, b[1] - p.y); for (const [x, y] of M.WARM) { const e = Math.hypot(x - p.x, y - p.y); if (e < d) { d = e; b = [x, y + 76]; } } return b; }
/** Nothing comes here. */
export const safe = (x, y) => y > M.MH || M.WARM.some(([a, b]) => Math.hypot(a - x, b - y) < 340) || M.quarter(x, y) >= 0 || Math.hypot(x - M.PAD.x, y - M.PAD.y) < 420;

// ---- moving
const open = (ws, f, x, y) => !M.solid(ws, x, y) && !M.pool(x, y) && (f.big || !safe(x, y));
/** A step, as far as the ground allows; false when something is in the way. */
function step(ws, f, dx, dy) { let ok = true; if (open(ws, f, f.x + dx + Math.sign(dx) * 14, f.y)) f.x += dx; else ok = false; if (open(ws, f, f.x, f.y + dy + Math.sign(dy) * 8)) f.y += dy; else ok = false; return ok; }
function toward(ws, f, x, y, v) { const d = Math.hypot(x - f.x, y - f.y); if (d < v) return true; const u = (x - f.x) / d, w = (y - f.y) / d; f.dx = u; f.dy = w; if (f.jam > 0) { f.jam--; const s = f.turn ?? 1; step(ws, f, -w * v * s, u * v * s); return false; } const ok = step(ws, f, u * v, w * v); if (!ok && f.z >= 0 && d >= 60) { f.tries = Math.min(5, (f.tries ?? 0) + 1); f.jam = 26 * f.tries; f.turn = -(f.turn ?? 1); } return !ok && d < 60; } // (something in the way: along it, a bit)
const aim = (f, q) => { const d = Math.hypot(q.x - f.x, q.y - f.y) || 1; f.dx = (q.x - f.x) / d; f.dy = (q.y - f.y) / d; };
const touch = (f, q, r) => Math.hypot(q.x - f.x, (q.y - f.y) * 1.25) < r;
const hitAll = (ws, list, f, x, y, r, n, words) => { for (const q of list) if (Math.hypot(q.x - x, (q.y - y) * 1.25) < r) hurt(ws, q, n, f, words); };
/** How far q is from the line that starts at f and is L long. */
const along = (f, q, L) => { const u = (q.x - f.x) * f.dx + (q.y - f.y) * f.dy; return u < -20 || u > L ? 1e9 : Math.abs((q.x - f.x) * -f.dy + (q.y - f.y) * f.dx); };

// ---- each one's trick. p: whom it is after, list: everybody it could hit
const DO = {
  burrow(ws, f, p, list) {
    if (f.st === 'idle') return set(f, 'under');
    if (f.st === 'under') { f.z = -1; toward(ws, f, p.x, p.y, far(f, p) > 300 ? 3 : 2.5); if (f.t % 9 === 0) { (f.tr ??= []).unshift([Math.round(f.x), Math.round(f.y)]); if (f.tr.length > 14) f.tr.pop(); } if (f.t > 46 && far(f, p) < 165) set(f, 'shake'); }
    else if (f.st === 'shake') { if (f.t === 24) { f.ax = p.x; f.ay = p.y; aim(f, p); } if (f.t >= 40) set(f, 'leap'); }
    else if (f.st === 'leap') { const k = f.t / 24; f.z = Math.sin(Math.min(1, k) * Math.PI) * 96; f.x += (f.ax - f.x) / Math.max(1, 25 - f.t); f.y += (f.ay - f.y) / Math.max(1, 25 - f.t); if (f.t >= 24) { f.z = 0; hitAll(ws, list, f, f.x, f.y, 54, 1); set(f, 'flop'); } }
    else if (f.st === 'flop') { if (f.t > 84) { f.tr = []; set(f, 'under'); } }
  },
  hound(ws, f, p, list) {
    const pack = Object.values(wild(ws).on).filter(q => q.home === f.home && q.k === 'hound');
    if (f.st === 'idle') return set(f, 'prowl');
    if (f.st === 'prowl') {
      const a = Math.atan2(f.y - p.y, f.x - p.x) + 0.3 + (f.i - 1) * 0.12, d = far(f, p); toward(ws, f, p.x + Math.cos(a) * 200, p.y + Math.sin(a) * 160, d > 330 ? 3.8 : 3); f.face = p.x < f.x ? -1 : 1;
      const still = (p.cold.still0 ?? 0) > 26; if (f.t > (still ? 30 : 90) + f.i * 34 && d < 290 && !pack.some(q => q !== f && ['crouch', 'dash'].includes(q.st))) set(f, 'crouch');
    } else if (f.st === 'crouch') { if (f.t < 24) aim(f, p); if (f.t >= 36) set(f, 'dash'); }
    else if (f.st === 'dash') { const ok = step(ws, f, f.dx * 9.5, f.dy * 9.5); for (const q of list) if (touch(f, q, 38)) hurt(ws, q, 1, f); if (f.t > 24 || !ok) set(f, 'skid'); }
    else if (f.st === 'skid') { if (f.t < 14) step(ws, f, f.dx * (4 - f.t * 0.28), f.dy * (4 - f.t * 0.28)); if (f.t > 62) set(f, 'prowl'); }
  },
  jelly(ws, f, p, list) {
    f.z = ['drop', 'cling', 'dizzy'].includes(f.st) ? f.z : 44 + Math.sin(ws.t * 0.05 + f.i) * 8;
    if (f.st === 'idle') return set(f, 'drift');
    if (f.st === 'drift') { toward(ws, f, p.x, p.y, 1.5); if (far(f, p) < 125 && f.t > 40) set(f, 'swell'); }
    else if (f.st === 'swell') { if (f.t === 30) { f.ax = p.x; f.ay = p.y; } if (f.t >= 44) set(f, 'drop'); }
    else if (f.st === 'drop') {
      f.x += (f.ax - f.x) * 0.24; f.y += (f.ay - f.y) * 0.24; f.z = Math.max(0, f.z - 5); if (f.t < 13) return; f.z = 0;
      const q = list.find(v => touch(f, v, 50) && !v.cold.go && !(v.cold.inv > 0)); if (q) { f.on = q.id; q.cold.turns = 0; say(q, 'IT CLINGS! DASH, OR TURN THIS WAY AND THAT'); set(f, 'cling'); } else set(f, 'dizzy');
    } else if (f.st === 'cling') {
      const q = list.find(v => v.id === f.on), c = q?.cold; if (!q || c.go) { set(f, 'dizzy'); return; }
      f.x = q.x; f.y = q.y + 1; f.z = 30; c.slow = ws.got?.stone ? 0 : 3; if (f.t % 95 === 94) { c.inv = 0; hurt(ws, q, 1, null); }
      const w = [Math.sign(q.keys?.x ?? 0), Math.sign(q.keys?.y ?? 0)], v = c.way ?? [0, 0]; if ((w[0] || w[1]) && (w[0] !== v[0] || w[1] !== v[1])) { c.way = w; c.turns = (c.turns ?? 0) + 1; }
      if (c.mv > 9 || c.turns >= 7 || ws.got?.stone && f.t > 20) { const a = hash(ws.t, f.i, 3) * 6.28; for (let k = 0; k < 8; k++) step(ws, f, Math.cos(a) * 15, Math.sin(a) * 11); f.z = 0; c.inv = 40; say(q, 'OFF IT COMES'); set(f, 'dizzy'); }
    } else if (f.st === 'dizzy') { f.z = 0; if (f.t > 105) set(f, 'drift'); }
  },
  tusker(ws, f, p, list) {
    if (f.st === 'idle') return set(f, 'walk');
    if (f.st === 'walk') { const d = far(f, p); if (d > 300) toward(ws, f, p.x, p.y, 1.8); else aim(f, p); if (d < 340 && f.t > 50) set(f, 'paw'); }
    else if (f.st === 'paw') { if (f.t < 34) aim(f, p); if (f.t >= 48) set(f, 'charge'); }
    else if (f.st === 'charge') { const x = f.x + f.dx * 8.5, y = f.y + f.dy * 8.5; for (const q of list) if (touch(f, q, 52)) hurt(ws, q, 2, f); if (M.solid(ws, x + f.dx * 26, y + f.dy * 18)) { f.bump = ws.t; return set(f, 'stuck'); } if (!open(ws, f, x, y) || f.t > 58) return set(f, 'brake'); f.x = x; f.y = y; }
    else if (f.st === 'stuck') { if (f.t > 150) set(f, 'walk'); } else if (f.st === 'brake') { if (f.t < 12) step(ws, f, f.dx * 3, f.dy * 3); if (f.t > 56) set(f, 'walk'); }
  },
  nest(ws, f, p) {
    if (f.st === 'idle' || f.st === 'sit') { if (f.st === 'idle') return set(f, 'sit'); const W = wild(ws), kids = Object.values(W.on).filter(q => q.home === f.home && q.k === 'scald').length; if (f.t > 90 && kids < 3 && crowd(ws, p) < CROWD) set(f, 'gape'); }
    else if (f.st === 'gape') { if (f.t >= 40) { const W = wild(ws), id = `${f.home}:s${W.n = (W.n ?? 0) + 1}`, K = KINDS.scald; aim(f, p); W.on[id] = { id, home: f.home, k: 'scald', x: f.x + f.dx * 40, y: f.y + 30, hx: f.hx, hy: f.hy, i: W.n % 5, hp: K.hp, max: K.hp, st: 'fly', t: 0, ax: f.x + f.dx * 110, ay: f.y + 40 + f.dy * 60, dx: 1, dy: 0, z: 30, hurt: 0, held: 0, kx: 0, ky: 0 }; set(f, 'sit'); } }
  },
  scald(ws, f, p, list) {
    if (f.st === 'idle') return set(f, 'hop');
    if (f.st === 'fly') { f.x += (f.ax - f.x) * 0.12; f.y += (f.ay - f.y) * 0.12; f.z = Math.max(0, Math.sin(f.t / 26 * Math.PI) * 60); if (f.t >= 26) { f.z = 0; set(f, 'hop'); } }
    else if (f.st === 'hop') { f.z = Math.abs(Math.sin(f.t * 0.24)) * 12; toward(ws, f, p.x + Math.cos(f.i * 2.2) * 40, p.y + Math.sin(f.i * 2.2) * 30, 2.2); if (f.t > 34 && far(f, p) < 104) set(f, 'puff'); }
    else if (f.st === 'puff') { f.z = 0; if (f.t < 20) aim(f, p); if (f.t >= 30) set(f, 'dart'); }
    else if (f.st === 'dart') { step(ws, f, f.dx * 7.5, f.dy * 7.5); for (const q of list) if (touch(f, q, 32)) hurt(ws, q, 1, f); if (f.t > 15) set(f, 'pant'); } else if (f.st === 'pant' && f.t > 58) set(f, 'hop');
  },
  eel(ws, f, p, list) {
    const wet = (x, y) => M.onBay(x, y) < 0.92 && !M.solid(ws, x, y);
    if (f.st === 'idle') return set(f, 'lurk');
    if (f.st === 'lurk') { f.z = -1; const d = far(f, p); if (d > 150) { aim(f, p); if (wet(f.x + f.dx * 26, f.y + f.dy * 26)) { f.x += f.dx * 2.7; f.y += f.dy * 2.7; } } if (f.t > 60 && d < 215) set(f, 'crack'); }
    else if (f.st === 'crack') { if (f.t >= 40) set(f, 'rise'); } else if (f.st === 'rise') { f.z = 0; if (f.t < 30) aim(f, p); if (f.t >= 52) set(f, 'slam'); }
    else if (f.st === 'slam') { if (f.t === 5) { for (const q of list) if (along(f, q, 262) < 40) hurt(ws, q, 1, f); f.bump = ws.t; } if (f.t > 9) set(f, 'lie'); } else if (f.st === 'lie') { if (f.t > 96) set(f, 'sink'); } else if (f.st === 'sink' && f.t > 24) set(f, 'lurk');
  },
  crab(ws, f, p, list) {
    if (f.st === 'idle') { f.up = 0; return far(f, p) < 185 ? set(f, 'wake') : 0; }
    if (f.st === 'wake') { if (f.t > 30) set(f, 'side'); }
    else if (f.st === 'side') { const s = Math.floor(f.t / 60 + f.i) % 2 ? 1 : -1, a = Math.atan2(f.y - p.y, f.x - p.x) + s * 0.5, d = far(f, p); toward(ws, f, p.x + Math.cos(a) * Math.max(66, d - 40), p.y + Math.sin(a) * Math.max(54, d - 40), 2.3); if (f.t > 44 && d < 116) set(f, 'raise'); }
    else if (f.st === 'raise') { if (f.t < 28) aim(f, p); if (f.t >= 42) set(f, 'snap'); }
    else if (f.st === 'snap') { if (f.t === 4) { hitAll(ws, list, f, f.x + f.dx * 58, f.y + f.dy * 48, 66, 1); f.bump = ws.t; } if (f.t > 8) set(f, 'jam'); } else if (f.st === 'jam' && f.t > 84) set(f, 'side');
  },
  bat(ws, f, p, list) {
    if (f.st === 'idle') { f.z = 176; const d = Math.hypot(p.x - f.x, p.y - f.y); return d < 118 && f.t > 20 && !p.cold.go ? set(f, 'shake') : 0; }
    if (f.st === 'shake') { if (f.t >= 38) set(f, 'drop'); } else if (f.st === 'drop') { f.z = Math.max(0, f.z - 19); if (f.z === 0) { hitAll(ws, list, f, f.x, f.y, 40, 1); f.bump = ws.t; set(f, 'jam'); } }
    else if (f.st === 'jam') { if (f.t > 66) set(f, 'flap'); }
    else if (f.st === 'flap') { f.z = 34 + Math.sin(f.t * 0.3) * 10; const a = f.t * 0.06 + f.i; toward(ws, f, f.hx + Math.cos(a) * 60, f.hy + 40 + Math.sin(a * 2) * 26, 3); if (f.t > 110) set(f, 'up'); } else if (f.st === 'up') { toward(ws, f, f.hx, f.hy, 4); f.z = Math.min(176, f.z + 5); if (f.z >= 176 && f.t > 40) { f.x = f.hx; f.y = f.hy; set(f, 'idle'); } }
  },
  armour(ws, f, p, list) {
    if (f.st === 'idle') return p.cold.soup ? 0 : set(f, 'rise');
    if (f.st === 'rise') { if (f.t > 56) set(f, 'walk'); }
    else if (f.st === 'walk') { toward(ws, f, p.x, p.y, 1.7); if (f.t > 30 && far(f, p) < 118) set(f, 'lift'); }
    else if (f.st === 'lift') { if (f.t < 34) aim(f, p); if (f.t >= 50) set(f, 'chop'); }
    else if (f.st === 'chop') { if (f.t === 4) { hitAll(ws, list, f, f.x + f.dx * 74, f.y + f.dy * 62, 64, 2); f.bump = ws.t; } if (f.t > 9) set(f, 'jam'); } else if (f.st === 'jam' && f.t > 92) set(f, 'walk');
  },
  mimic(ws, f, p, list) {
    if (f.st === 'idle') return far(f, p) < 108 ? set(f, 'creak') : 0;
    if (f.st === 'creak') { if (f.t < 34) aim(f, p); if (f.t >= 46) set(f, 'bite'); }
    else if (f.st === 'bite') { step(ws, f, f.dx * 9, f.dy * 7); f.z = Math.sin(f.t / 12 * Math.PI) * 18; for (const q of list) if (touch(f, q, 60)) hurt(ws, q, 2, f, 'THE WARDROBE BITES'); if (f.t >= 12) { f.z = 0; f.bump = ws.t; set(f, 'gape'); } }
    else if (f.st === 'gape') { if (f.t > 104) set(f, 'hop'); }
    else if (f.st === 'hop') { f.z = Math.abs(Math.sin(f.t * 0.16)) * 16; toward(ws, f, p.x, p.y, 2); if (f.t > 50 && far(f, p) < 150) { f.z = 0; set(f, 'creak'); } }
  },
  lint(ws, f, p, list) {
    if (f.st === 'idle') return f.t > 30 + f.i * 60 ? set(f, 'hop') : 0;
    if (f.st === 'hop') { f.z = Math.abs(Math.sin(f.t * 0.2 + f.i)) * 14; toward(ws, f, p.x + Math.cos(f.i * 2.1) * 90, p.y + Math.sin(f.i * 2.1) * 70, 1.9); if (f.t > 60 + f.i * 26 && far(f, p) < 230) { f.z = 0; set(f, 'puff'); } }
    else if (f.st === 'puff') { if (f.t < 26) aim(f, p); if (f.t >= 36) set(f, 'roll'); }
    else if (f.st === 'roll') { if (!open(ws, f, f.x + f.dx * 20, f.y)) f.dx = -f.dx; if (!open(ws, f, f.x, f.y + f.dy * 16)) f.dy = -f.dy; step(ws, f, f.dx * 6.4, f.dy * 6.4); for (const q of list) if (touch(f, q, 34)) hurt(ws, q, 1, f); if (f.t > 46) set(f, 'fray'); } else if (f.st === 'fray' && f.t > 66) set(f, 'hop');
  },

  // ---- the three big ones
  /** Everything the King ever lost in the wash, frozen together: two sweeps of its long arm, then it throws itself where you stood, and bursts open. */
  heap(ws, f, p, list) {
    if (f.st === 'idle') { f.no = 0; return p.x > 10180 && p.y > 5870 ? set(f, 'wake') : 0; }
    if (f.st === 'wake') { if (f.t > 70) set(f, 'lean'); }
    else if (f.st === 'lean') { if (f.t === 1) f.side = p.x < f.x ? -1 : 1; if (f.t >= (f.no ? 46 : 58)) set(f, 'sweep'); }
    else if (f.st === 'sweep') { if (f.t === 8) for (const q of list) if (Math.sign(q.x - f.x || 1) === f.side && Math.abs(q.x - f.x) < 330 && Math.abs(q.y - f.y) < 300) hurt(ws, q, 1, f, 'THWACK. A SOCK AS LONG AS A STREET'); if (f.t > 26) { f.no++; set(f, f.no % 3 === 2 ? 'squat' : 'lean'); } }
    else if (f.st === 'squat') { if (f.t < 34) { f.ax = Math.max(10290, Math.min(10990, p.x)); f.ay = Math.max(5960, Math.min(6270, p.y)); } if (f.t >= 54) set(f, 'jump'); }
    else if (f.st === 'jump') { const k = f.t / 26; f.x += (f.ax - f.x) / Math.max(1, 27 - f.t); f.y += (f.ay - f.y) / Math.max(1, 27 - f.t); f.z = Math.sin(Math.min(1, k) * Math.PI) * 170; if (f.t >= 26) { f.z = 0; f.bump = ws.t; hitAll(ws, list, f, f.x, f.y, 104, 2); set(f, 'open'); } }
    else if (f.st === 'open') { if (f.t > 170) { f.no = 0; set(f, 'lean'); } }
  },
  /** Something with a great many legs that moved into a kettle: the ground bubbles where it will spit, three times; then it runs at you; then it has boiled dry. */
  kettle(ws, f, p, list) {
    if (f.st === 'idle') { f.no = 0; return far(f, p) < 300 ? set(f, 'wake') : 0; }
    if (f.st === 'wake') { if (f.t > 60) set(f, 'boil'); }
    else if (f.st === 'boil') { if (f.t === 1) { const a = hash(ws.t, 1, 5) * 6.28; f.jets = [[Math.round(p.x), Math.round(p.y)], ...[0, 1, 2, 3, 4].map(i => [Math.round(p.x + Math.cos(a + i * 1.257) * 150), Math.round(p.y + Math.sin(a + i * 1.257) * 118)])]; } if (f.t >= (f.no ? 46 : 58)) set(f, 'spout'); }
    else if (f.st === 'spout') { if (f.t === 3) for (const [x, y] of f.jets) hitAll(ws, list, { x, y: y + 10 }, x, y, 50, 1); if (f.t > 26) { f.no++; f.jets = []; set(f, f.no % 3 ? 'boil' : 'whistle'); } }
    else if (f.st === 'whistle') { if (f.t < 34) aim(f, p); if (f.t >= 50) set(f, 'run'); }
    else if (f.st === 'run') { const x = f.x + f.dx * 7.6, y = f.y + f.dy * 7.6; for (const q of list) if (touch(f, q, 78)) hurt(ws, q, 2, f); if (M.solid(ws, x, y) || M.pool(x, y) || f.t > 52 || Math.hypot(x - f.hx, y - f.hy) > 470) return set(f, 'dry'); f.x = x; f.y = y; }
    else if (f.st === 'dry') { if (f.t > 180) set(f, 'back'); } else if (f.st === 'back') { if (toward(ws, f, f.hx, f.hy, 2.6) || f.t > 160) set(f, 'boil'); }
  },
  /** Under the lake: its shadow goes round you, a crack runs through where you stand, and it comes along it, over the ice. The third time it does not fit back in. */
  pike(ws, f, p, list) {
    if (f.st === 'idle') { f.z = -1; f.no = 0; return far(f, p) < 330 ? set(f, 'round') : 0; }
    if (f.st === 'round') { f.z = -1; const a = Math.atan2(f.y - p.y, (f.x - p.x)) + 0.024, x = p.x + Math.cos(a) * 300, y = p.y + Math.sin(a) * 210; f.dx = Math.sign(x - f.x) || 1; f.x += Math.max(-7, Math.min(7, x - f.x)); f.y += Math.max(-6, Math.min(6, y - f.y)); if (f.t > (f.no ? 60 : 96)) set(f, 'crack'); }
    else if (f.st === 'crack') { if (f.t < 30) aim(f, p); if (f.t >= 56) set(f, 'breach'); }
    else if (f.st === 'breach') { f.x += f.dx * 12.5; f.y += f.dy * 12.5; f.z = Math.sin(Math.min(1, f.t / 48) * Math.PI) * 60; for (const q of list) if (touch(f, q, 64)) hurt(ws, q, 2, f, 'TEETH, AND A GREAT DEAL OF WATER'); if (f.t >= 48 || M.onBay(f.x + f.dx * 40, f.y + f.dy * 40) > 0.95) { f.no++; f.bump = ws.t; f.z = -1; set(f, f.no % 3 ? 'round' : 'stuck'); if (f.no % 3 === 0) f.z = 0; } }
    else if (f.st === 'stuck') { if (f.t > 190) set(f, 'round'); }
  },
};
/** When a blow does nothing: under the ground, up in the air, behind armour, or in the middle of a trick. */
function shut(f, p) {
  if (f.z < 0 || (f.k === 'bat' && f.z > 60)) return true;
  if (f.k === 'tusker') return f.st !== 'stuck' && (p.x - f.x) * f.dx + (p.y - f.y) * f.dy > 0.25 * far(f, p); // the front is all plate
  if (f.k === 'crab') return ['wake', 'side'].includes(f.st) && (p.x - f.x) * f.dx + (p.y - f.y) * f.dy > 0;
  if (f.k === 'mimic') return ['idle', 'hop'].includes(f.st);
  if (f.k === 'heap') return f.st !== 'open'; if (f.k === 'kettle') return f.st !== 'dry'; if (f.k === 'pike') return f.st !== 'stuck'; return false;
}
const DULL = { tusker: 'CLANG. ALL PLATE IN FRONT. GO FOR ITS BACK', crab: 'CLACK. IT IS SHUT', mimic: 'KNOCK KNOCK. IT IS SHUT', heap: 'FLUMP. TOO MANY SOCKS. WAIT TILL IT BURSTS OPEN', kettle: 'BONG. IRON. WAIT TILL IT HAS BOILED DRY', pike: 'IT IS UNDER THE ICE. LET IT GET STUCK' };

function die(state, ws, f, p, out) {
  const W = wild(ws), K = KINDS[f.k]; delete W.on[f.id]; W.puffs.push({ x: Math.round(f.x), y: Math.round(f.y), k: f.k, t: ws.t }); if (W.puffs.length > 8) W.puffs.shift();
  if (K.big) {
    W.mini[f.k] = true; const a = state.aboard; if (a) a.parts = Math.min(99, (a.parts ?? 0) + (f.k === 'heap' ? 2 : 3)); ws.got ??= {};
    for (const q of out) if (q.cold) { q.cold.hp = HEARTS; q.cold.slow = 0; }
    const lines = { heap: ['THE LOST WASH falls apart into eleven hundred socks.', 'Not one of them has a partner. +2 PARTS.', 'The last tub is free. It was sitting on it.'], kettle: ['THE OLD KETTLE lies on its side. Something small runs off without it. +3 PARTS.', 'In the bottom is a HOT STONE. You put it in your pocket.', 'Now nothing cold can cling to you, and you mend faster.'], pike: ['THE PALE PIKE slides back, and does not come up again. +3 PARTS.', 'It has spat out a pair of ICE NAILS, for boots.', 'You no longer slip on ice.'] }[f.k];
    if (f.k === 'kettle') ws.got.stone = true; if (f.k === 'pike') ws.got.nails = true; ws.loud = [Math.round(f.x), Math.round(f.y), ws.t];
    for (const q of out) if (far(q, f) < 1400) q.talk = { n: (q.talk?.n ?? 0) + 1, lines }; return;
  }
  if (f.k === 'nest') for (const q of Object.values(W.on)) if (q.home === f.home) { delete W.on[q.id]; W.puffs.push({ x: Math.round(q.x), y: Math.round(q.y), k: q.k, t: ws.t }); }
  if (f.k !== 'scald' && !Object.values(W.on).some(q => q.home === f.home)) W.gone[f.home] = ws.t;
  const part = ['tusker', 'mimic', 'nest', 'armour'].includes(f.k) && !W.paid[f.home]; if (part) W.paid[f.home] = 1;
  if (part || (W.n = (W.n ?? 0) + 1) % 2 === 0) { W.drops.push({ x: Math.round(f.x), y: Math.round(f.y), k: part ? 'part' : 'heart', t: ws.t }); if (W.drops.length > 10) W.drops.shift(); }
}

/** For the moves (movehits.js): everything that can be hit now. */
export function list(state, ws) {
  const out = [];
  for (const f of Object.values(ws.wild?.on ?? {})) {
    const K = KINDS[f.k]; if (f.z < 0 || (f.k === 'bat' && f.z > 60) || (f.st === 'idle' && ['crab', 'mimic', 'bat', 'pike', 'heap'].includes(f.k)) || f.st === 'cling') continue;
    const at = f.k === 'eel' && ['slam', 'lie'].includes(f.st) ? [f.x + f.dx * 190, f.y + f.dy * 190] : [f.x, f.y];
    out.push({
      x: at[0], y: at[1] - (f.z > 0 ? Math.min(f.z, 40) * 0.5 : 0), r: K.r, key: 'cc' + f.id, hp: f.hp, max: f.max, own: !!K.big, fight: f.st !== 'idle',
      hit(p, all, dmg = 3) { if (!wild(ws).on[f.id]) return; if (shut(f, p)) { f.clank = ws.t; if (DULL[f.k] && ws.t - (p.cold?.dull ?? -999) > 240) { p.cold.dull = ws.t; say(p, DULL[f.k]); } if (K.big) f.hp = Math.max(1, f.hp - dmg * 0.12); return; } f.hp -= dmg; f.hurt = 9; f.by = p.id; if (f.hp <= 0) die(state, ws, f, p, all ?? [p]); else if (f.st === 'idle') set(f, { crab: 'wake', bat: 'jam' }[f.k] ?? 'idle'); },
      push(dx, dy) { f.kx += dx * 0.22 * K.push; f.ky += dy * 0.22 * K.push; if (!K.push) f.jolt = 5; },
      pull(x, y) { if (!K.push || K.big || M.solid(ws, x, y)) { f.jolt = 5; return; } f.x = x; f.y = y; },
      hold(n) { f.held = Math.max(f.held, K.big ? Math.min(n, 12) : n); },
    });
  }
  return out;
}
/** How many are up and about near him. */
function crowd(ws, p) { let n = 0; for (const f of Object.values(wild(ws).on)) if (f.st !== 'idle' && f.k !== 'nest' && far(f, p) < 1000) n++; return n; }

export function tick(state, ws, out) {
  const W = wild(ws), here = out.filter(p => p.cold && !p.king && !p.cold.tub && !p.cold.go && !(p.cold.show > 0) && !p.hover?.on);
  for (const p of out) {
    const c = p.cold; if (!c || p.king) continue; if (c.inv > 0) c.inv--; if (c.slow > 0) c.slow--; c.still0 = c.mv < 0.4 ? (c.still0 ?? 0) + 1 : 0;
    if (c.kick) { const [a, b] = c.kick; if (!M.solid(ws, p.x + a, p.y) && !c.go) p.x += a; if (!M.solid(ws, p.x, p.y + b) && !c.go) p.y += b; c.kick = Math.hypot(a, b) < 1 ? undefined : [a * 0.72, b * 0.72]; if (!c.kick) delete c.kick; }
    const warm = M.WARM.some(([a, b]) => Math.hypot(a - p.x, b - p.y) < 230); c.calm = (c.calm ?? 0) + 1; if ((c.hp ?? HEARTS) < HEARTS && (warm ? ws.t % 20 === 0 : c.calm > (ws.got?.stone ? 200 : 450) && ws.t % 60 === 0)) c.hp++;
    for (let i = W.drops.length - 1; i >= 0; i--) { const d = W.drops[i]; if (ws.t - d.t < 24 || Math.hypot(d.x - p.x, d.y - p.y) > 44) continue; if (d.k === 'heart' && (c.hp ?? HEARTS) >= HEARTS && ws.t - d.t < 1500) continue; W.drops.splice(i, 1); if (d.k === 'part') { if (state.aboard) state.aboard.parts = Math.min(99, (state.aboard.parts ?? 0) + 1); say(p, 'A SHIP PART, FROZEN STIFF. +1 PART'); } else { c.hp = Math.min(HEARTS, (c.hp ?? HEARTS) + 1); say(p, 'A WARM CRUMB. +1 HEART'); } }
  }
  while (W.puffs.length && ws.t - W.puffs[0].t > 60) W.puffs.shift();
  W.drops = W.drops.filter(d => ws.t - d.t < 6000);
  // who is near enough to be there at all
  if (ws.t % 15 === 0 && here.length) for (const h of dens()) {
    const near = here.some(p => Math.abs(p.x - h.x) < 1150 && Math.abs(p.y - h.y) < 950), K = KINDS[h.k], id = i => `${h.id}:${i}`;
    if (!near) { if (!here.some(p => Math.hypot(p.x - h.x, p.y - h.y) < 1700)) for (const q in W.on) if (W.on[q].home === h.id) delete W.on[q]; continue; }
    if (K.big ? W.mini[h.k] || (h.k === 'heap' && !blocked(ws)) : ws.t - (W.gone[h.id] ?? -1e9) < AWAY) continue; delete W.gone[h.id];
    if (Object.values(W.on).some(f => f.home === h.id)) continue; if (h.k !== 'heap' && here.some(p => Math.hypot(p.x - h.x, p.y - h.y) < 330 && ws.t > 60 && M.roomAt(p.x, p.y) === M.roomAt(h.x, h.y) && !M.roomAt(h.x, h.y))) continue;
    for (let i = 0; i < h.n; i++) { const f = make(h, i); if (K.big) f.big = true; W.on[id(i)] = f; }
  }
  for (const f of Object.values(W.on)) {
    const K = KINDS[f.k]; if (f.hurt > 0) f.hurt--; if (f.jolt > 0) f.jolt--;
    if (Math.abs(f.kx) + Math.abs(f.ky) > 0.3) { step(ws, f, f.kx, f.ky); f.kx *= 0.78; f.ky *= 0.78; } else f.kx = f.ky = 0;
    if (f.held > 0) { f.held--; continue; }
    f.t++;
    const room = M.roomAt(f.hx, f.hy), awake = f.st !== 'idle', leash = K.big ? 640 : f.k === 'scald' ? 620 : room ? 760 : 800;
    let p = null, best = 1e9; for (const q of here) { const d = far(f, q); if (d < best && d < (awake ? K.see * 1.7 : K.see) && Math.hypot(q.x - f.hx, q.y - f.hy) < leash + 160 && (K.big || !safe(q.x, q.y)) && (M.roomAt(q.x, q.y) ?? null) === (room ?? null)) { best = d; p = q; } }
    if (p && !awake && !K.big && f.k !== 'nest' && crowd(ws, p) >= CROWD) p = null;
    if (!p && f.st === 'cling') set(f, 'dizzy');
    if (p) { f.lost = 0; DO[f.k](ws, f, p, here); } else rove(ws, f, W);
  }
}
/** Nobody about: what a fish does all day. */
function rove(ws, f, W) {
  if (f.st !== 'idle') { f.lost = (f.lost ?? 0) + 1; if (f.lost < 50) return; f.z = Math.max(0, f.z ?? 0); if (KINDS[f.k].big) { Object.assign(f, { x: f.hx, y: f.hy, hp: f.max, no: 0, jets: [], z: 0 }); return set(f, 'idle'); } if (f.k === 'scald') { delete W.on[f.id]; return; } if (KINDS[f.k].push === 0 || f.k === 'bat' || toward(ws, f, f.hx, f.hy, 2.4) || f.lost > 700) { if (f.lost > 700 || f.k === 'bat') { f.x = f.hx; f.y = f.hy; } f.hp = Math.min(f.max, f.hp + 3); set(f, 'idle'); } return; }
  const a = ws.t * 0.012 + f.i * 2.1; if (f.k === 'hound') { f.x += (f.hx + Math.cos(a) * 64 - f.x) * 0.06; f.y += (f.hy + Math.sin(a) * 40 - f.y) * 0.06; f.dx = -Math.sin(a); f.dy = Math.cos(a); } // round and round, each after the next one's tail
  else if (f.k === 'burrow') { f.z = -1; f.x += Math.cos(a) * 1.1; f.y += Math.sin(a) * 0.8; if (f.t % 9 === 0) { (f.tr ??= []).unshift([Math.round(f.x), Math.round(f.y)]); if (f.tr.length > 14) f.tr.pop(); } } else if (f.k === 'jelly') { f.z = 44 + Math.sin(ws.t * 0.05 + f.i) * 8; f.x = f.hx + Math.cos(a * 0.6) * 70; f.y = f.hy + Math.sin(a) * 26; }
  else if (f.k === 'tusker') { f.dx = Math.cos(f.hx) < 0 ? -1 : 1; f.dy = 0; } else if (f.k === 'eel' || f.k === 'pike') f.z = -1; else if (f.k === 'bat') f.z = 176;
}
