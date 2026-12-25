// The Puppet Master's doll guards, one kind to a quarter. Each hangs on a string; beat it and the string snaps, and the
// doll sits down, free. SHIELD: nothing gets through its front. JACK: safe in its box, soft once it has jumped. PAIR: two
// on one string, and only the string counts. SPITTER: up on a roof, until you cut its thread. PORTER: the big one, off
// the main way. Everything is plain numbers in ws.foes; the players' own moves do the hitting (movehits.js).

import { HOUSES, blocked, clear } from './veldttown.js';
import { segDist } from './veldtplan.js';

const { hypot, abs, min, max, cos, sin, round, atan2, PI } = Math;
const say = (p, s) => { p.notice = s; p.noticeId = (p.noticeId ?? 0) + 1; };
/** [quarter, kind, x, y] */
const POSTS = [
  ['gate', 'shield', 4570, 5820], ['gate', 'shield', 4800, 5820], ['gate', 'shield', 5020, 7060], ['gate', 'shield', 5230, 5560], ['gate', 'shield', 4360, 5190],
  ['wool', 'jack', 5120, 3540], ['wool', 'jack', 4900, 3180], ['wool', 'jack', 5650, 2640], ['wool', 'jack', 5980, 3430],
  ['dye', 'pair', 7580, 3920], ['dye', 'pair', 7560, 4720], ['dye', 'pair', 7480, 5880], ['dye', 'pair', 8130, 6600],
  ['loom', 'spitter', 9560, 4980], ['loom', 'spitter', 9330, 4300], ['loom', 'spitter', 10260, 5800], ['loom', 'spitter', 10700, 3480], ['loom', 'spitter', 9900, 6640],
  ['gate', 'porter', 4900, 7700],
];
export const HP = { shield: 15, jack: 15, pair: 9, spitter: 9, porter: 66 }, SEE = 400;
const roofFor = (x, y) => HOUSES.filter(b => b.q === 'loom' && !b.sl && !b.id && b.y < y + 60 && b.y > y - 420 && abs(b.x - x) < 420).sort((a, b) => hypot(a.x - x, a.y - y + 60) - hypot(b.x - x, b.y - y + 60))[0];
/** Everybody at their post, for the quarters still to come. */
export const muster = () => POSTS.map(([q, k, x, y], i) => { const [a, b] = clear(x, y), h = k === 'spitter' ? roofFor(x, y) : null; return { i, q, k, hx: h ? h.x : a, hy: h ? h.y + 6 : b, x: h ? h.x : a, y: h ? h.y + 6 : b, up: h ? round(h.h * 4 + h.rd * 2.2) : 0, hp: HP[k], s: 'idle', t: 0, dx: 0, dy: 1, fl: 0, held: 0, ...(k === 'pair' ? { bx: a + 70, by: b } : {}) }; });

/** Take a heart. `faint(p)` when it was the last one. */
export function hurt(ws, p, why, faint) {
  if (p.vinv > 0 || p.hop || p.vscene || p.hover?.on || p.untouched) return false; p.vhp = (p.vhp ?? hearts(ws)) - 1; p.vinv = 74; p.zapped = (p.zapped ?? 0) + 1; if (p.vhp <= 0) faint(p); else say(p, why); return true;
}
export const hearts = ws => 4 + (ws.patch ?? []).filter(Boolean).length;
const go = (f, x, y, v) => { if (!blocked(f.x + x * v, f.y, 14)) f.x += x * v; if (!blocked(f.x, f.y + y * v, 14)) f.y += y * v; };
const set = (f, s) => { f.s = s; f.t = 0; };
function shove(f, dx, dy) { if (f.up || f.k === 'porter') return; for (let i = 0; i < 6; i++) { if (!blocked(f.x + dx / 6, f.y, 14)) f.x += dx / 6; if (!blocked(f.x, f.y + dy / 6, 14)) f.y += dy / 6; } }

/** One tick of one guard. `people`: who is about on foot, `faint` when somebody's last heart goes. */
function step(ws, f, people, faint) {
  if (f.fl > 0) f.fl--; if (f.held > 0) { f.held--; return; } f.t++;
  let p = null, d = 1e9; for (const q of people) { const e = hypot(q.x - f.x, q.y + 24 - f.y); if (e < d) { d = e; p = q; } }
  const home = hypot(f.x - f.hx, f.y - f.hy), ux = p ? (p.x - f.x) / (d || 1) : 0, uy = p ? (p.y + 24 - f.y) / (d || 1) : 0, near = p && d < SEE && home < 620, hit = (r, why, x = f.x, y = f.y) => { for (const q of people) if (hypot(q.x - x, (q.y + 24 - y) * 1.15) < r && hurt(ws, q, why, faint)) { const e = hypot(q.x - x, q.y + 24 - y) || 1; f.got = q.id; q.x = q.x + (blocked(q.x + (q.x - x) / e * 26, q.y + 24, 10) ? 0 : round((q.x - x) / e * 26)); } };
  if (f.s === 'idle') { if (near && f.t > 20) return set(f, 'go'); if (home > 30 && !f.up) { go(f, (f.hx - f.x) / home, (f.hy - f.y) / home, 1.6); f.m = 1; } else { f.m = 0; if (f.hp < HP[f.k] && f.t % 90 === 0 && !p) f.hp++; } if (f.k === 'pair') { f.bx += (f.x + 76 - f.bx) * 0.1; f.by += (f.y - f.by) * 0.1; } return; }
  if (!p || d > 640 || home > 700) return set(f, 'idle');
  if (f.k === 'shield') {
    if (f.s === 'go') { f.m = 1; const a = atan2(f.dy, f.dx); let e = atan2(uy, ux) - a; e = ((e + PI * 3) % (PI * 2)) - PI; const b = a + max(-0.035, min(0.035, e)); f.dx = cos(b); f.dy = sin(b); if (d > 104) go(f, ux, uy, 1.35); if (d < 190 && f.t > 60 && abs(e) < 0.4) set(f, 'wind'); }
    else if (f.s === 'wind') { f.m = 0; if (f.t > 42) set(f, 'hit'); } else if (f.s === 'hit') { go(f, f.dx, f.dy, 6.4); hit(38, 'FLATTENED BY A SHIELD'); if (f.t > 28) set(f, 'rest'); } else if (f.t > 84) set(f, 'go');
  } else if (f.k === 'jack') {
    if (f.s === 'go') { f.m = 0; if (f.t > 34) { f.tx = round(p.x + (p.moving ? ux * 10 : 0)); f.ty = round(p.y + 24); [f.tx, f.ty] = clear(f.tx, f.ty); f.ax = f.x; f.ay = f.y; set(f, 'wind'); } }
    else if (f.s === 'wind') { if (f.t > 46) set(f, 'hit'); } else if (f.s === 'hit') { const k = min(1, f.t / 26); f.x = f.ax + (f.tx - f.ax) * k; f.y = f.ay + (f.ty - f.ay) * k; if (f.t === 26) hit(46, 'A JACK, STRAIGHT DOWN ON YOU'); if (f.t >= 26) { f.x = f.tx; f.y = f.ty; set(f, 'rest'); } }
    else if (f.t > 100) set(f, 'go');
  } else if (f.k === 'pair') {
    if (f.s === 'go') { f.m = 1; const a = f.t * 0.022 + f.i, X = p.x + cos(a) * 128, Y = p.y + 24 + sin(a) * 96, e = hypot(X - f.x, Y - f.y) || 1; go(f, (X - f.x) / e, (Y - f.y) / e, min(e, 3)); pull(f, p.x - cos(a) * 128, p.y + 24 - sin(a) * 96, 3); if (f.t > 110) set(f, 'wind'); }
    else if (f.s === 'wind') { f.m = 0; if (f.t === 1) { const a = atan2(f.by - f.y, f.bx - f.x) + PI / 2, s = cos(a) * (p.x - (f.x + f.bx) / 2) + sin(a) * (p.y + 24 - (f.y + f.by) / 2) < 0 ? -1 : 1; f.dx = cos(a) * s; f.dy = sin(a) * s; } if (f.t < 24) { go(f, -f.dx, -f.dy, 1.4); pull(f, f.bx - f.dx * 20, f.by - f.dy * 20, 1.4); } if (f.t > 46) set(f, 'hit'); }
    else if (f.s === 'hit') { go(f, f.dx, f.dy, 5); pull(f, f.bx + f.dx * 50, f.by + f.dy * 50, 5); for (const q of people) if (segDist(q.x, q.y + 24, f.x, f.y, f.bx, f.by) < 17) hurt(ws, q, 'CLOTHESLINED. CUT IT IN THE MIDDLE', faint); if (f.t > 34) set(f, 'rest'); } else if (f.t > 70) set(f, 'go');
    const l = hypot(f.bx - f.x, f.by - f.y); if (l > 270) { f.bx = f.x + (f.bx - f.x) / l * 270; f.by = f.y + (f.by - f.y) / l * 270; }
  } else if (f.k === 'spitter') {
    if (f.s === 'go') { if (f.t > 50 && d < 460) { f.tx = round(p.x); f.ty = round(p.y + 24); set(f, 'wind'); } }
    else if (f.s === 'wind') { if (f.t < 26) { f.tx = round(f.tx + (p.x - f.tx) * 0.25); f.ty = round(f.ty + (p.y + 24 - f.ty) * 0.25); } if (f.t > 52) { set(f, 'taut'); hit(36, 'STITCHED TO THE STREET', f.tx, f.ty); f.tug = 0; } }
    else if (f.s === 'taut') { if (f.t > 170) set(f, 'go'); } else if (f.s === 'fall') { const k = min(1, f.t / 24); f.x = f.hx + (f.tx - f.hx) * k; f.y = f.hy + (f.ty - f.hy) * k; f.low = 1; if (f.t >= 24) { [f.x, f.y] = clear(f.tx, f.ty); set(f, 'rest'); } }
    else if (f.t > 260) { f.x = f.hx; f.y = f.hy; f.low = 0; set(f, 'go'); }
  } else { // the porter: a door for a shield, legs on springs, and a sack of needles
    const angry = f.hp < HP.porter * 0.5; if (f.s === 'go') { f.m = 1; const a = atan2(f.dy, f.dx); let e = atan2(uy, ux) - a; e = ((e + PI * 3) % (PI * 2)) - PI; const b = a + max(-0.03, min(0.03, e)); f.dx = cos(b); f.dy = sin(b); if (d > 130) go(f, ux, uy, 1.5); if (f.t > (angry ? 44 : 70)) { f.n = (f.n ?? 0) + 1; f.act = f.n % 3 === 0 ? 'jump' : 'bash'; if (f.act === 'jump') { [f.tx, f.ty] = clear(round(p.x), round(p.y + 24)); f.ax = f.x; f.ay = f.y; } set(f, 'wind'); } }
    else if (f.s === 'wind') { f.m = 0; if (f.t > (angry ? 38 : 50)) set(f, 'hit'); } else if (f.s === 'hit') {
      if (f.act === 'bash') { go(f, f.dx, f.dy, 6.8); hit(52, 'THE DOOR IS SHUT. ON YOU'); if (f.t > 32) set(f, 'rest'); } else { const k = min(1, f.t / 32); f.x = f.ax + (f.tx - f.ax) * k; f.y = f.ay + (f.ty - f.ay) * k; if (f.t === 32) hit(74, 'IT CAME DOWN WHERE YOU WERE'); if (f.t >= 32) set(f, 'rest'); }
    } else if (f.t > (angry ? 66 : 96)) set(f, 'go');
  }
}
const pull = (f, x, y, v) => { const a = x - f.bx, b = y - f.by, d = hypot(a, b) || 1, s = min(d, v); if (!blocked(f.bx + a / d * s, f.by, 12)) f.bx += a / d * s; if (!blocked(f.bx, f.by + b / d * s, 12)) f.by += b / d * s; };

/** Which quarters' guards are awake at this step: its own, and never one whose leader is beaten. */
export const awake = (f, on) => !f.free && (f.k === 'porter' ? on.porter : f.q === on.q);
export function tick(ws, people, on, faint) {
  const up = people.filter(p => !p.hop && !p.vscene); let busy = 0; for (const p of people) { if (p.vinv > 0) p.vinv--; p.vfoe = 0; }
  for (const f of ws.foes) { if (!awake(f, on)) continue; if (f.s !== 'idle' && ++busy > 5) { set(f, 'idle'); continue; } step(ws, f, up, faint); if (f.s !== 'idle') for (const p of up) if (hypot(p.x - f.x, p.y - f.y) < 560) p.vfoe = 1; }
}
/** Its string snaps: it sits down where it is, free. */
function snap(ws, f, p) { f.hp = 0; f.free = ws.t || 1; f.fl = 14; f.s = 'free'; f.t = 0; if (f.up && !f.low) [f.x, f.y] = clear(f.tx ?? f.hx, f.ty ?? f.hy + 60); f.low = 1; if ((p.vhp ?? 9) < hearts(ws)) p.vhp++; say(p, f.k === 'porter' ? 'THE BIG STRING SNAPS. IT SITS DOWN AND SIGHS' : 'SNAP. IT SITS DOWN, FREE'); if (f.k === 'porter') ws.porter = 1; }
/** The guards as the players' moves see them. */
export function targets(ws, on) {
  const out = []; for (const f of ws.foes ?? []) {
    if (!awake(f, on)) continue; const max2 = HP[f.k], base = { key: 'v' + f.i, max: max2, hp: f.hp, fight: f.s !== 'idle' };
    const push = (dx, dy) => shove(f, dx, dy), pullTo = (x, y) => { if (!f.up && f.k !== 'porter' && !blocked(x, y, 10)) { f.x = x; f.y = y; } }, hold = n => { f.held = max(f.held, min(n, f.k === 'porter' ? 40 : 160)); };
    const take = (p, dmg) => { f.hp = max(0, f.hp - min(dmg, max2 - 1)); f.fl = 9; if (f.s === 'idle') set(f, 'go'); if (f.hp <= 0) snap(ws, f, p); };
    if (f.k === 'shield' || f.k === 'porter') out.push({ ...base, x: f.x, y: f.y - 24, r: f.k === 'porter' ? 46 : 28, push, pull: pullTo, hold, hit: (p, o, dmg) => { const a = p.x - f.x, b = p.y + 24 - f.y, d = hypot(a, b) || 1; if (f.s === 'idle') set(f, 'go'); if (f.s !== 'rest' && (a * f.dx + b * f.dy) / d > 0.25) { f.clang = ws.t; return say(p, 'CLANG. GET BEHIND IT'); } take(p, dmg); } });
    else if (f.k === 'jack') out.push({ ...base, x: f.x, y: f.y - 20, r: 28, push: f.s === 'rest' ? push : undefined, hold, hit: (p, o, dmg) => { if (f.s !== 'rest') { f.clang = ws.t; if (f.s === 'idle') set(f, 'go'); return say(p, 'ONLY THE BOX. WAIT TILL IT JUMPS'); } take(p, dmg); } });
    else if (f.k === 'pair') { const X = (f.x + f.bx) / 2, Y = (f.y + f.by) / 2; out.push({ ...base, x: X, y: Y - 20, r: 26, hold, hit: (p, o, dmg) => take(p, dmg) }); for (const [n, x, y] of [['a', f.x, f.y], ['b', f.bx, f.by]]) out.push({ key: `v${f.i}${n}`, x, y: y - 24, r: 24, hold, hit: p => { f.fl2 = n; f.fl = 6; f.held = max(f.held, 26); say(p, 'IT GETS UP AGAIN. CUT THE STRING BETWEEN THEM'); } }); }
    else if (f.s === 'taut') out.push({ ...base, x: f.tx, y: f.ty - 12, r: 30, hit: p => { f.tug = (f.tug ?? 0) + 1; f.fl = 6; if (f.tug >= 2) set(f, 'fall'); else say(p, 'IT WOBBLES. AGAIN'); } }); else if (f.low) out.push({ ...base, x: f.x, y: f.y - 20, r: 28, push, pull: pullTo, hold, hit: (p, o, dmg) => take(p, dmg) });
  }
  return out;
}
/** Is there a guard still up near here? */
export const guarded = (ws, x, y, r = 330) => ws.foes.some(f => !f.free && f.k !== 'porter' && f.q === 'gate' && hypot(f.hx - x, f.hy - y) < r);
