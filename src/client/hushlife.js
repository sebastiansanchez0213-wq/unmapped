// Hush: everything else that is alive. Herds that graze and move off, a line of beetles, listeners at their holes, snails,
// reeds that are not reeds, rocks that are not rocks. They only live near whoever is looking, and nothing depends on them.

import * as M from '../sim/hushmap.js';
import * as B from './hushbeasts.js';

const { hash, blocked, country, wet, tile } = M, CELL = 520, F = M.FOOT;
/** Who lives in which country: [kind, how likely]. */
const HOME = {
  meadow: [['tufts', 4], ['hoppers', 4], ['line', 2.4], ['listeners', 3], ['moths', 2], ['cobble', 1]], woods: [['hoppers', 3], ['snails', 3], ['tufts', 1.6], ['line', 3], ['moths', 3], ['listeners', 1]],
  shore: [['stilts', 4], ['hoppers', 3], ['tufts', 2], ['cobble', 2]], marsh: [['stilts', 4], ['snails', 4], ['moths', 3], ['hoppers', 2]], high: [['tufts', 3], ['cobble', 4], ['listeners', 4], ['line', 2], ['hoppers', 1]],
  violet: [['snails', 4], ['moths', 3], ['listeners', 2], ['line', 2]], glass: [['hoppers', 5], ['line', 2], ['cobble', 2]], mute: [['tufts', 4], ['snails', 4], ['cobble', 1]],
  hollow: [['moths', 6], ['snails', 6], ['cobble', 1]], valley: [['moths', 4], ['tufts', 3], ['hoppers', 3], ['line', 2], ['listeners', 2]], strand: [['cobble', 3], ['stilts', 4], ['snails', 2], ['listeners', 2], ['hoppers', 2]], bank: [['tufts', 3], ['listeners', 3], ['hoppers', 3], ['line', 2]],
};
const cells = new Map(); let last = 0, heardAt = -1;
const open = (x, y) => !blocked(x, y) && !blocked(x - 10, y) && !blocked(x + 10, y);

function settle(i, j) {
  const cx = (i + 0.5) * CELL, cy = (j + 0.5) * CELL, out = []; if (hash(i, j, 201) < 0.16) return out; let x = 0, y = 0, ok = false;
  for (let k = 0; k < 14 && !ok; k++) { x = Math.round(cx + (hash(i, j, 202 + k) - 0.5) * CELL * 0.8); y = Math.round(cy + (hash(i, j, 230 + k) - 0.5) * CELL * 0.8); ok = open(x, y) && !M.inMom(x, y, 1.1) && Math.hypot(x - M.PAD.x, y - M.PAD.y) > 260; }
  if (!ok) return out;
  const c = country(x, y), list = HOME[c]; let r = hash(i, j, 250) * list.reduce((s, q) => s + q[1], 0), kind = list[0][0]; for (const [k, w] of list) { r -= w; if (r < 0) { kind = k; break; } }
  const R = n => hash(i * 31 + n, j * 17 + n, 260), one = (k, a, b, more = {}) => { if (open(x + a, y + b)) out.push({ k, x: x + a, y: y + b, hx: x + a, hy: y + b, face: R(a + b) < 0.5 ? -1 : 1, t: Math.floor(R(a * 3 + b) * 200), s: 'rest', n: out.length, v: Math.floor(R(a - b) * 97), ...more }); };
  if (kind === 'tufts') { const v = Math.floor(R(1) * 4), n = 4 + Math.floor(R(2) * 3); for (let k = 0; k < n; k++) one('tuft', Math.round((R(k + 5) - 0.5) * 250), Math.round((R(k + 15) - 0.5) * 150), { v: k === 2 ? (v + 1) % 4 : v }); }
  else if (kind === 'hoppers') for (let k = 0; k < 4; k++) one('hopper', Math.round((R(k + 5) - 0.5) * 230), Math.round((R(k + 15) - 0.5) * 170));
  else if (kind === 'line') { const a = R(3) * 6.28; let dx = Math.cos(a) * 230, dy = Math.sin(a) * 150; out.path = [x - dx, y - dy, x + dx, y + dy]; for (let k = 0; k < 13; k++) out.push({ k: 'beetle', x, y, hx: x, hy: y, n: k, t: 0, s: 'rest', face: 1, off: 0, v: [1, 2, 3, 0, 1][k % 5], u: 0, path: out.path }); }
  else if (kind === 'listeners') for (let k = 0; k < 5; k++) one('listener', Math.round((R(k + 5) - 0.5) * 260), Math.round((R(k + 15) - 0.5) * 170), { v: k % 3 });
  else if (kind === 'snails') for (let k = 0; k < 3; k++) one('snail', Math.round((R(k + 5) - 0.5) * 260), Math.round((R(k + 15) - 0.5) * 190));
  else if (kind === 'cobble') for (let k = 0; k < 2; k++) one('cobble', Math.round((R(k + 5) - 0.5) * 300), Math.round((R(k + 15) - 0.5) * 200));
  else if (kind === 'stilts') { for (let a = -CELL / 2; a < CELL / 2 && out.length < 3; a += 40) for (let b = -CELL / 2; b < CELL / 2 && out.length < 3; b += 40) { const q = cx + a, s = cy + b, w = wet(q, s, tile(q, s)); if (w > 6 && w < 40 && hash(q, s, 270) < 0.34 && open(q, s) && Math.abs(s - 2960) > 90) out.push({ k: 'stilt', x: q, y: s, hx: q, hy: s, face: M.riverX(s) < q ? 1 : -1, t: 0, s: 'rest', n: out.length, v: 0 }); } if (!out.length) for (let k = 0; k < 3; k++) one('hopper', Math.round((R(k + 5) - 0.5) * 230), Math.round((R(k + 15) - 0.5) * 170)); }
  else for (let k = 0; k < 5; k++) one('moth', Math.round((R(k + 5) - 0.5) * 300), Math.round((R(k + 15) - 0.5) * 220));
  return out;
}
/** One animal, one tick. px, py: the feet of whoever is near; d: how far. loud: a sound that just reached it. */
function live(o, ws, px, py, d, loud, quick) {
  o.t++; const calm = ws.won, go = (x, y, sp, any) => { const dx = x - o.x, dy = y - o.y, e = Math.hypot(dx, dy); if (e < sp + 1) return true; const a = o.x + dx / e * sp, b = o.y + dy / e * sp; if (!any && !open(a, b)) return true; o.x = a; o.y = b; if (Math.abs(dx) > 5) o.face = dx < 0 ? -1 : 1; return false; };
  if (o.k === 'tuft') {
    if (loud && !calm) { o.s = 'up'; o.t = -o.n * 3; const a = Math.atan2(o.hy - loud.y, o.hx - loud.x); o.fx = o.hx + Math.cos(a) * 330 + (hash(o.n, 1, 280) - 0.5) * 160; o.fy = o.hy + Math.sin(a) * 260 + (hash(o.n, 2, 280) - 0.5) * 110; } else if (loud && calm) { o.s = 'come'; o.t = 0; o.fx = px + (hash(o.n, 1, 280) - 0.5) * 190; o.fy = py + (hash(o.n, 2, 280) - 0.5) * 150; }
    if (o.s === 'up') { if (o.t > 18) { o.s = 'run'; o.t = 0; } } else if (o.s === 'run' || o.s === 'come') { if (go(o.fx, o.fy, o.s === 'run' ? 3.8 : 2.4) || o.t > 130) { o.s = 'rest'; o.t = 0; o.hx = o.x; o.hy = o.y; } }
    else if (!calm && d < 84) { const e = d || 1; go(o.x + (o.x - px) / e * 60, o.y + (o.y - py) / e * 60, 1.3); o.s = 'step'; } else if (o.s === 'step') { o.s = 'rest'; o.t = 0; }
    else if ((o.t + o.n * 53) % 420 < 60) { o.w ??= [o.hx + (hash(o.n, o.t, 281) - 0.5) * 150, o.hy + (hash(o.t, o.n, 281) - 0.5) * 90]; if (go(o.w[0], o.w[1], 0.7)) o.w = null; o.m = 1; } else { o.m = 0; o.w = null; }
  } else if (o.k === 'hopper') {
    if (o.j) { const u = ++o.j.t / 18; o.x = o.j.x0 + (o.j.x1 - o.j.x0) * u; o.y = o.j.y0 + (o.j.y1 - o.j.y0) * u; o.z = 4 * 34 * u * (1 - u); if (u >= 1) { o.j = null; o.z = 0; } return; }
    const flee = (loud || (d < 70 && quick)) && !calm; if (flee || (o.t + o.n * 37) % 130 === 0) { let a = hash(o.t, o.n, 282) * 6.28; if (flee) a = Math.atan2(o.y - (loud?.y ?? py), o.x - (loud?.x ?? px)); else if (Math.hypot(o.x - o.hx, o.y - o.hy) > 150) a = Math.atan2(o.hy - o.y, o.hx - o.x); const r = flee ? 90 : 54, x1 = o.x + Math.cos(a) * r, y1 = o.y + Math.sin(a) * r; if (open(x1, y1)) { o.j = { t: 0, x0: o.x, y0: o.y, x1, y1 }; o.face = Math.cos(a) < 0 ? -1 : 1; } }
  } else if (o.k === 'beetle') { // one behind the other, round your feet, along the same line for ever
    if (loud && !calm) { o.s = 'curl'; o.t = -o.n; } if (o.s === 'curl') { if (o.t > 110) o.s = 'rest'; return; }
    const [ax, ay, bx, by] = o.path, L = Math.hypot(bx - ax, by - ay); o.u += 0.62; const u = (o.u + (13 - o.n) * 24) % (L * 2), f = u < L ? u / L : 2 - u / L, side = u < L ? 9 : -9, nx = -(by - ay) / L, ny = (bx - ax) / L; const wx = ax + (bx - ax) * f + nx * (side + Math.sin(f * 9) * 16), wy = ay + (by - ay) * f + ny * (side + Math.sin(f * 9) * 16);
    const e = Math.hypot(wx - px, wy - py), want = e < 34 ? 34 - e : 0; o.off += (want - o.off) * 0.14; const s = (wx - px) * nx + (wy - py) * ny < 0 ? -1 : 1; o.x = wx + nx * o.off * s; o.y = wy + ny * o.off * s; o.face = (bx - ax) * (u < L ? 1 : -1) < 0 ? -1 : 1; o.gone = !open(o.x, o.y);
  } else if (o.k === 'listener') {
    if (loud) { o.look = loud.x < o.x ? -1 : 1; if (!calm && loud.r >= 300) { o.s = 'gone'; o.t = -o.n * 4; } } if (d < 62 && !calm) { o.s = 'gone'; o.t = 0; } if (o.s === 'gone' && o.t > 120) { o.s = 'half'; o.t = 0; } else if (o.s === 'half' && o.t > 60) { o.s = 'rest'; o.t = 0; } o.face = o.look ?? (px < o.x ? -1 : 1); if (o.t % 260 === 259) o.look = null;
  } else if (o.k === 'snail') { if ((loud || d < 54) && !calm) { o.s = 'in'; o.t = 0; } if (o.s === 'in') { if (o.t > 130) o.s = 'rest'; } else if (go(o.hx + Math.sin(o.t * 0.002 + o.n) * 120, o.hy + Math.cos(o.t * 0.0017 + o.n) * 70, 0.22)) o.hx += 0.01; }
  else if (o.k === 'cobble') { if (o.s === 'rest') { if (d < 76 || (loud && d < 240)) { o.s = 'walk'; o.t = 0; const a = Math.atan2(o.y - py, o.x - px) + (hash(o.t, o.v, 283) - 0.5); o.fx = o.x + Math.cos(a) * 210; o.fy = o.y + Math.sin(a) * 170; } } else if (go(o.fx, o.fy, 2.1) || o.t > 120) { if (o.t > 24) { o.s = 'rest'; o.t = 0; } } }
  else if (o.k === 'stilt') { if ((loud && !calm) || d < 96) { o.s = 'open'; o.t = 0; } else if (o.t > 90) o.s = 'rest'; }
  else if (o.k === 'moth') { const lamp = ws.step >= 7 && M.LAMPS.find(([a, b], i) => ws.lamps[i] > 0 && Math.hypot(a - o.hx, b - o.hy) < 620), near = d < 130 && !loud; const tx = lamp ? lamp[0] : near ? px : o.hx, ty = lamp ? lamp[1] : near ? py : o.hy, r = lamp ? 54 : near ? 40 : 34; if (loud) o.shy = 90; if (o.shy > 0) o.shy--; const a = o.t * 0.05 + o.n * 1.3, q = r + (o.shy > 0 ? 110 : 0); o.x += (tx + Math.cos(a) * q - o.x) * 0.05; o.y += (ty + Math.sin(a * 1.3) * q * 0.6 - o.y) * 0.05; o.z = 34 + Math.sin(o.t * 0.11 + o.n) * 12; o.face = 1; }
}
const LOOKS = {
  tuft: (o, b) => [B.tuftling(o.v & 3, o.s === 'up' ? 'up' : ['run', 'come', 'step'].includes(o.s) || o.m ? ((b >> 3) + o.n & 1 ? 'a' : 'b') : (o.t + o.n * 77) % 330 > 270 ? 'up' : 'graze'), 22], hopper: o => [B.hopper(o.j ? 1 : 0), 10], beetle: (o, b) => [B.beetle((b >> 2) + o.n & 1, o.v, o.s === 'curl' ? 1 : 0), 10],
  listener: o => [B.listener(o.s === 'gone' ? 'gone' : o.s === 'half' ? 'half' : 'up', o.v % 3), 0], snail: o => [B.snail(o.s === 'in' ? 1 : 0), 14], cobble: (o, b) => [B.cobble(o.s === 'rest' ? 'sit' : (b >> 2) & 1 ? 'a' : 'b'), 26], stilt: o => [B.stilt(o.s === 'open' ? 1 : 0), 12], moth: (o, b) => [B.moth((b >> 2) + o.n & 1), 0],
};
let glider = null, fishes = [];
/** All of it near the view, as things to draw: { x, y (feet), z, pic, face, shade }. */
export function lifeNear(ws, cx, cy, viewer, soft) {
  const beat = ws.beat, steps = Math.max(0, Math.min(4, beat - last)); last = beat;
  const px = viewer?.x ?? cx + 480, py = (viewer?.y ?? cy + 320) + F, fresh = ws.sounds.filter(s => s.b > heardAt && s.r >= 200); if (steps) heardAt = beat;
  const quick = !!viewer?.moving, out = [];
  for (let j = Math.floor((cy - 200) / CELL); j <= Math.floor((cy + 840) / CELL); j++) for (let i = Math.floor((cx - 200) / CELL); i <= Math.floor((cx + 1160) / CELL); i++) {
    const key = i * 1009 + j; let c = cells.get(key); if (!c) { if (soft && soft.n-- <= 0) continue; c = settle(i, j); if (cells.size > 160) cells.delete(cells.keys().next().value); cells.set(key, c); }
    for (const o of c) {
      for (let k = 0; k < steps; k++) { const loud = k ? null : fresh.find(s => Math.hypot(s.x - o.x, s.y - o.y) < s.r); live(o, ws, px, py, Math.hypot(o.x - px, o.y - py), loud, quick); }
      if (o.gone || o.x < cx - 90 || o.x > cx + 1050 || o.y < cy - 20 || o.y > cy + 760) continue; const [pic, shade] = LOOKS[o.k](o, beat); out.push({ x: o.x, y: o.y, z: o.z ?? 0, pic, face: o.face, shade, kind: o.k });
    }
  }
  // a glider overhead now and then, and fish in the river
  if (steps && !glider && hash(beat >> 5, 7, 290) < 0.02 && ws.step !== 7 && !ws.fight && !ws.wake) { const d = hash(beat, 1, 291) < 0.5 ? 1 : -1; glider = { x: px - d * 760, y: py + (hash(beat, 2, 291) - 0.5) * 500, d, t: 0 }; }
  if (glider) { glider.t += steps; glider.x += glider.d * 3.4 * steps; glider.y += Math.sin(glider.t * 0.02) * 0.8 * steps; if (glider.t > 520) glider = null; else out.push({ x: glider.x, y: glider.y + 40, z: 210, pic: B.ray((glider.t >> 4) & 1), face: -glider.d, shade: -1, kind: 'ray', d: 4 }); }
  if (steps && fishes.length < 3 && hash(beat >> 3, 3, 292) < 0.05) { const x = M.riverX(py) + (hash(beat, 4, 292) - 0.5) * 90, y = py + (hash(beat, 5, 292) - 0.5) * 560; if (Math.abs(x - px) < 700 && wet(x, y) < -40) fishes.push({ x, y, t: 0, d: hash(beat, 6, 292) < 0.5 ? 1 : -1 }); }
  for (const f of fishes) { f.t += steps; const u = f.t / 34; out.push({ x: f.x + f.d * 66 * u, y: f.y, z: 4 * 44 * u * (1 - u), pic: B.fish(u < 0.5 ? 0 : 1), face: -f.d, shade: 0, kind: 'fish', splash: u < 0.12 || u > 0.88 }); } fishes = fishes.filter(f => f.t < 34);
  return out;
}
export const forgetLife = () => { cells.clear(); glider = null; fishes = []; heardAt = -1; };
