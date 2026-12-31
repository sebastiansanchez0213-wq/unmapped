// What lives wild on Coldcourt, and can be fought with whatever moves you have. Each kind is as clever as a fish and has
// one trick, always shown before it comes: a pack that goes for whoever stands still, a jelly that clings, a tusker that is
// all gate in front and gets stuck in ice, and in the castle things that hang from the ceiling and drop.
// Everything is plain numbers in ws.wild, so it can be saved. No drawing, no input.

import * as M from './coldcourtmap.js';
import { hash } from './smallplanet.js';

export const HEARTS = 6, CROWD = 5, AWAY = 15000; // (they come back after five minutes)
const say = (p, text) => { p.notice = text; p.noticeId = (p.noticeId ?? 0) + 1; };
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** kind: health, how wide it is, how far off it notices you, and how heavily it takes a shove. */
export const KINDS = {
  hound: { hp: 6, r: 22, see: 430, push: 1.2 }, jelly: { hp: 12, r: 26, see: 390, push: 1.3 }, tusker: { hp: 27, r: 40, see: 420, push: 0.3 },
  bat: { hp: 6, r: 20, see: 150, push: 1.2 },
};

// ---- where they live
let homes = null;
const CASTLE = [ // [kind, x, y, how many]
  ['bat', 8560, 5800, 1], ['bat', 9240, 4180, 1], ['bat', 10960, 4180, 1], ['bat', 5640, 3230, 1],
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
    const kind = { fields: r < 0.2 ? 'hound' : r < 0.28 && 'tusker', wood: r < 0.62 && 'hound', glacier: r < 0.36 ? 'tusker' : r < 0.72 && 'jelly', springs: r < 0.24 ? 'tusker' : r < 0.42 && 'jelly', lake: r < 0.3 ? 'jelly' : r < 0.46 && 'hound', shore: r < 0.24 ? 'hound' : r < 0.42 && 'tusker' }[k];
    if (!kind || [[0, 0], [40, 0], [-40, 0], [0, 40], [0, -40]].some(([a, b]) => M.solid({ step: 8 }, x + a, y + b))) continue;
    homes.push({ id: `${i}.${j}`, k: kind, x, y, n: kind === 'hound' ? 3 : 1 });
  }
  CASTLE.forEach(([k, x, y, n], i) => homes.push({ id: 'c' + i, k, x, y, n }));
  return homes;
}
const wild = ws => (ws.wild ??= { on: {}, gone: {}, paid: {}, drops: [], puffs: [], n: 0 });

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
const open = (ws, f, x, y) => !M.solid(ws, x, y) && !M.pool(x, y) && !safe(x, y);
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
  bat(ws, f, p, list) {
    if (f.st === 'idle') { f.z = 176; const d = Math.hypot(p.x - f.x, p.y - f.y); return d < 118 && f.t > 20 && !p.cold.go ? set(f, 'shake') : 0; }
    if (f.st === 'shake') { if (f.t >= 38) set(f, 'drop'); } else if (f.st === 'drop') { f.z = Math.max(0, f.z - 19); if (f.z === 0) { hitAll(ws, list, f, f.x, f.y, 40, 1); f.bump = ws.t; set(f, 'jam'); } }
    else if (f.st === 'jam') { if (f.t > 66) set(f, 'flap'); }
    else if (f.st === 'flap') { f.z = 34 + Math.sin(f.t * 0.3) * 10; const a = f.t * 0.06 + f.i; toward(ws, f, f.hx + Math.cos(a) * 60, f.hy + 40 + Math.sin(a * 2) * 26, 3); if (f.t > 110) set(f, 'up'); } else if (f.st === 'up') { toward(ws, f, f.hx, f.hy, 4); f.z = Math.min(176, f.z + 5); if (f.z >= 176 && f.t > 40) { f.x = f.hx; f.y = f.hy; set(f, 'idle'); } }
  },
};
/** When a blow does nothing: up in the air, behind its gate, or in the middle of a trick. */
function shut(f, p) {
  if (f.z < 0 || (f.k === 'bat' && f.z > 60)) return true;
  if (f.k === 'tusker') return f.st !== 'stuck' && (p.x - f.x) * f.dx + (p.y - f.y) * f.dy > 0.25 * far(f, p); // the front is all plate
  return false;
}
const DULL = { tusker: 'CLANG. ALL GATE IN FRONT. GO FOR THE BAG BEHIND' };

function die(ws, f) {
  const W = wild(ws); delete W.on[f.id]; W.puffs.push({ x: Math.round(f.x), y: Math.round(f.y), k: f.k, t: ws.t }); if (W.puffs.length > 8) W.puffs.shift();
  if (!Object.values(W.on).some(q => q.home === f.home)) W.gone[f.home] = ws.t;
  const part = f.k === 'tusker' && !W.paid[f.home]; if (part) W.paid[f.home] = 1;
  if (part || (W.n = (W.n ?? 0) + 1) % 2 === 0) { W.drops.push({ x: Math.round(f.x), y: Math.round(f.y), k: part ? 'part' : 'heart', t: ws.t }); if (W.drops.length > 10) W.drops.shift(); }
}

/** For the moves (movehits.js): everything that can be hit now. */
export function list(state, ws) {
  const out = [];
  for (const f of Object.values(ws.wild?.on ?? {})) {
    const K = KINDS[f.k]; if (!K || f.z < 0 || (f.k === 'bat' && f.z > 60) || (f.st === 'idle' && f.k === 'bat') || f.st === 'cling') continue;
    out.push({
      x: f.x, y: f.y - (f.z > 0 ? Math.min(f.z, 40) * 0.5 : 0), r: K.r, key: 'cc' + f.id, hp: f.hp, max: f.max, own: false, fight: f.st !== 'idle',
      hit(p, _, dmg = 3) { if (!wild(ws).on[f.id]) return; if (shut(f, p)) { f.clank = ws.t; if (DULL[f.k] && ws.t - (p.cold?.dull ?? -999) > 240) { p.cold.dull = ws.t; say(p, DULL[f.k]); } return; } f.hp -= dmg; f.hurt = 9; f.by = p.id; if (f.hp <= 0) die(ws, f); else if (f.st === 'idle') set(f, f.k === 'bat' ? 'jam' : 'idle'); },
      push(dx, dy) { f.kx += dx * 0.22 * K.push; f.ky += dy * 0.22 * K.push; },
      pull(x, y) { if (M.solid(ws, x, y)) { f.jolt = 5; return; } f.x = x; f.y = y; },
      hold(n) { f.held = Math.max(f.held, n); },
    });
  }
  return out;
}
/** How many are up and about near him. */
function crowd(ws, p) { let n = 0; for (const f of Object.values(wild(ws).on)) if (f.st !== 'idle' && far(f, p) < 1000) n++; return n; }

export function tick(state, ws, out) {
  const W = wild(ws); for (const q in W.on) if (!KINDS[W.on[q].k]) delete W.on[q]; // (an older save: kinds that no longer live here)
  const here = out.filter(p => p.cold && !p.king && !p.cold.tub && !p.cold.go && !(p.cold.show > 0) && !p.hover?.on);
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
    const near = here.some(p => Math.abs(p.x - h.x) < 1150 && Math.abs(p.y - h.y) < 950), id = i => `${h.id}:${i}`;
    if (!near) { if (!here.some(p => Math.hypot(p.x - h.x, p.y - h.y) < 1700)) for (const q in W.on) if (W.on[q].home === h.id) delete W.on[q]; continue; }
    if (ws.t - (W.gone[h.id] ?? -1e9) < AWAY) continue; delete W.gone[h.id];
    if (Object.values(W.on).some(f => f.home === h.id)) continue; if (here.some(p => Math.hypot(p.x - h.x, p.y - h.y) < 330 && ws.t > 60 && M.roomAt(p.x, p.y) === M.roomAt(h.x, h.y) && !M.roomAt(h.x, h.y))) continue;
    for (let i = 0; i < h.n; i++) { W.on[id(i)] = make(h, i); }
  }
  for (const f of Object.values(W.on)) {
    const K = KINDS[f.k]; if (f.hurt > 0) f.hurt--; if (f.jolt > 0) f.jolt--;
    if (Math.abs(f.kx) + Math.abs(f.ky) > 0.3) { step(ws, f, f.kx, f.ky); f.kx *= 0.78; f.ky *= 0.78; } else f.kx = f.ky = 0;
    if (f.held > 0) { f.held--; continue; }
    f.t++;
    const room = M.roomAt(f.hx, f.hy), awake = f.st !== 'idle', leash = room ? 760 : 800;
    let p = null, best = 1e9; for (const q of here) { const d = far(f, q); if (d < best && d < (awake ? K.see * 1.7 : K.see) && Math.hypot(q.x - f.hx, q.y - f.hy) < leash + 160 && !safe(q.x, q.y) && (M.roomAt(q.x, q.y) ?? null) === (room ?? null)) { best = d; p = q; } }
    if (p && !awake && crowd(ws, p) >= CROWD) p = null;
    if (!p && f.st === 'cling') set(f, 'dizzy');
    if (p) { f.lost = 0; DO[f.k](ws, f, p, here); } else rove(ws, f);
  }
}
/** Nobody about: what a fish does all day. */
function rove(ws, f) {
  if (f.st !== 'idle') { f.lost = (f.lost ?? 0) + 1; if (f.lost < 50) return; f.z = Math.max(0, f.z ?? 0); if (f.k === 'bat' || toward(ws, f, f.hx, f.hy, 2.4) || f.lost > 700) { if (f.lost > 700 || f.k === 'bat') { f.x = f.hx; f.y = f.hy; } f.hp = Math.min(f.max, f.hp + 3); set(f, 'idle'); } return; }
  const a = ws.t * 0.012 + f.i * 2.1; if (f.k === 'hound') { f.x += (f.hx + Math.cos(a) * 64 - f.x) * 0.06; f.y += (f.hy + Math.sin(a) * 40 - f.y) * 0.06; f.dx = -Math.sin(a); f.dy = Math.cos(a); } // round and round, each after the next one's tail
  else if (f.k === 'jelly') { f.z = 44 + Math.sin(ws.t * 0.05 + f.i) * 8; f.x = f.hx + Math.cos(a * 0.6) * 70; f.y = f.hy + Math.sin(a) * 26; }
  else if (f.k === 'tusker') { f.dx = Math.cos(f.hx) < 0 ? -1 : 1; f.dy = 0; } else if (f.k === 'bat') f.z = 176;
}
