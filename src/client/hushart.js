// Hush: drawing only. The land and its plants, the animals, the rings that sounds make, the dark of the hollow, the hill
// that breathes and the thing that keeps her asleep. 4 pixels a dot (small animals 3); everything is a kept picture.

import * as K from './dots.js';
import * as M from '../sim/hushmap.js';
import { S, CHIME_AT, aim, hush, breath, REGROW } from '../sim/hush.js';
import * as Q from '../sim/hushquietsim.js';
import { panX, hopTo } from '../sim/hushriver.js';
import { ground } from './hushground.js';
import * as P from './hushplants.js';
import * as B from './hushbeasts.js';
import * as Mo from './hushmother.js';
import { quiet, poseOf } from './hushquiet.js';
import { lifeNear } from './hushlife.js';
import { showIn, thread, marks, airOver, overDark, pale } from './hushshow.js';
import { inDanger } from '../sim/hushwild.js';
import { WILD_HP } from '../sim/hushcore.js';
import { sfx } from './audio.js';

const { stamp, picture, tone, hash, rect, poly, bar, line, dot } = K, F = M.FOOT, INK = '#1a0c28';
const inView = (x, y, cx, cy, m = 200) => x > cx - m && x < cx + 960 + m && y > cy - m && y < cy + 640 + m;
const lying = ws => !ws.won && !(ws.wake && ws.wake.t >= Q.UP_AT);
const upNow = ws => (ws.fight || ws.meet || ws.step >= S.AWAKE ? 0 : breath(ws).up);

// ---- small pictures of its own
const kept = (n, w, h, f, rag = 0) => picture(`hush art ${n}`, w, h, () => { K.rough(rag); f(w >> 1, h - 3); K.rough(0); });
const chime = (i, on) => kept(`chime ${i} ${on}`, 30, 36, (x, b) => { const c = ['#e8b04c', '#58dcc4', '#f08ab0', '#8ab0f0', '#c8f08c'][i]; bar([[x - 5, b, 2], [x - 7, b - 14, 1.6], [x - 2, b - 25, 1.3], [x + 4, b - 25, 1]], '#7a4a68'); const o = on * 2; line(x + 4, b - 25, x + 4 + o, b - 19, INK); poly([[x + 2 + o, b - 19], [x + 6 + o, b - 19], [x + 9 + o, b - 9 + i % 2], [x - 1 + o, b - 9 + i % 2]], c, (p, q, t) => (q === b - 11 ? tone(t, 0.5) : t)); rect(x + 3 + o, b - 8 + i % 2, 2, 2, '#fff0b0'); });
const mark = (r, c) => kept(`mark ${r} ${c}`, r * 2 + 5, Math.round(r * 1.5) + 5, () => { const x = r + 2, y = Math.round(r * 0.75) + 2; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const u = (Math.abs(i) / r) ** 2.8 + (Math.abs(j) / (r * 0.75)) ** 2.8; if (u <= 1 && Math.abs(j) <= r * 0.75) { const e = u > 0.74; if (e ? (i + j + 40) % 6 < 4 : (i + j + 40) % 8 < 2) dot(x + i, y + j, e ? c : tone(c, -0.2)); } } });
const loose = k => kept(`loose ${k}`, 18, 44, (x) => { for (let y = 1; y < 42; y++) { const q = x + Math.round(Math.sin(y * 0.2 + k * 1.6) * 5); for (let i = 0; i < 4; i++) dot(q + i, y, i === 0 || i === 3 ? '#7a4a14' : (y + i) % 6 < 2 ? '#fff0b0' : '#e8b040'); } });
const heart = on => kept(`heart ${on}`, 11, 12, (x) => poly([[x - 4, 3], [x - 2, 2], [x, 4], [x + 2, 2], [x + 4, 3], [x + 4, 6], [x, 10], [x - 4, 6]], on ? '#f0608c' : '#5a4468'));
const moss = v => kept(`crack ${v}`, 34, 20, (x, b) => { for (let i = 0; i < 6; i++) { const q = x - 12 + i * 5, h = 2 + Math.floor(hash(i, v, 5) * 5); rect(q, b - h, 4, h + 1, ['#5a4282', '#8478a4', '#6a4c98'][i % 3]); rect(q, b - h, 3, 1, '#b0a4c8'); } });

/** What pokes up out of the thorns, thin and pale-tipped, and bends toward whoever makes a noise. */
const probe = (k, to) => kept(`probe ${k} ${to}`, 40, 40, (x, b) => { const n = [30, 24, 34][k]; let q = x, y = b; for (let i = 0; i < n; i++) { const u = i / n; for (let j = -1; j < (u < 0.5 ? 3 : 2); j++) dot(q + j, y, j < 0 ? INK : u > 0.84 ? '#c8b8d0' : tone('#5a4470', (i % 4 === 0 ? -0.3 : 0) + (j ? 0 : 0.2))); q += to * u * 0.55 + Math.sin(i * 0.4 + k) * 0.2; y -= u > 0.6 && to ? 0.7 : 1; } });
const bird = f => kept(`bird ${f}`, 17, 13, (x, b) => { const c = '#33244e'; rect(x - 3, b - 5, 7, 2, c); rect(x - 5, b - 6, 3, 2, c); dot(x - 6, b - 5, '#8a78a0'); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) rect(x + (s < 0 ? -1 - i : 1 + i), b - 6 + (f ? i * 0.7 : -i * 0.8), 1, 2, i > 3 ? '#54407a' : c); });
/** The ground coming off her as she gets up: clods, dust, and every bird that slept in her trees. */
function rising(ctx, ws, cx, cy, out) {
  const t = ws.wake.t - Q.UP_AT, up = ws.wake.lift ?? 0, box = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x / 4) * 4 - cx, Math.round(y / 4) * 4 - cy, w, h); };
  if (t > 0 && t < 330) out.push({ y: M.MOM.y + 640, draw: () => {
    for (let i = 0; i < 130; i++) { const x = M.MOM.x + (hash(i, 1, 31) * 2 - 1) * 1330, s = t - hash(i, 2, 31) * 200; if (s < 0 || x < cx - 40 || x > cx + 1000) continue; const rim = M.MOM.y + Mo.rimAt((x - M.MOM.x) / 4) * 4, from = Math.max(0, up - 40), y = rim - from + s * s * 0.42, k = 8 + Math.floor(hash(i, 3, 31) * 4) * 4;
      if (y < rim + 40) { box(x, y, k, k - 4, ['#66509a', '#5a4888', '#2f9288', '#7a64ac'][i % 4]); box(x + 4, y + k - 4, k - 4, 4, '#3a2c62'); } else { const a = Math.sqrt((from + 40) / 0.42), q = s - a; if (q > 0 && q < 26) for (const d of [-1, 1]) box(x + d * (6 + q * 1.6), rim + 40 - q * 0.5, 16 - (q >> 3) * 4, 4, q < 12 ? '#a890c4' : '#8872ac'); } }
    if (t < 110) for (let i = 0; i < 46; i++) { const x = M.MOM.x + (i / 45 * 2 - 1) * 1360, s = t - (i % 5) * 6; if (s < 0 || x < cx - 120 || x > cx + 1080) continue; const y = M.MOM.y + Mo.rimAt((x - M.MOM.x) / 4) * 4 + 60, w = 24 + Math.floor(s / 5) * 4; ctx.globalAlpha = s < 40 ? 0.6 : s < 76 ? 0.4 : 0.2; box(x - w / 2, y - s * 0.3, w, 8, '#b8a4d0'); box(x - w / 4, y - s * 0.3 - 8, w >> 1, 8, '#b8a4d0'); ctx.globalAlpha = 1; }
  } });
  out.push({ y: 1e6, draw: () => { for (let i = 0; i < 90; i++) { const p = M.ON_MOM[i * 7 % M.ON_MOM.length], s = t + 30 - hash(i, 4, 31) * 90; if (s < 0 || s > 300) continue; const a = hash(i, 5, 31) * 2 - 1, x = M.MOM.x + p.x + (hash(i, 6, 31) - 0.5) * 160 + a * s * 4.6 + Math.sin(s * 0.05 + i) * 24, y = M.MOM.y + p.y - 130 - s * (2.4 + hash(i, 7, 31) * 2.4); stamp(ctx, bird((ws.beat + i * 3 >> 2) & 1), x, y, cx, cy, 3, a > 0); } } });
}

// ---- sounds, to see and to hear
const RING = { step: ['#cdb8e8', 6], run: ['#ffffff', 4], pod: ['#ff9c70', 4], bell: ['#ffd86a', 4], burl: ['#8ea4f0', 5], blade: ['#e0d8f0', 6], breath: ['#7ce0cc', 7], cord: ['#ffe08a', 4], mom: ['#ffb0dc', 4], splash: ['#8ceee0', 5], ouch: ['#ff6a8c', 6], chime: ['#c8f0ff', 5], knock: ['#a8dcd4', 5], spring: ['#ffb0d0', 5], sing: ['#c8f0ff', 4], glass: ['#e0f4ff', 4], copy: ['#8cb4e8', 4], howl: ['#a4acf0', 4], scream: ['#ff8cac', 4], clang: ['#ffe8b0', 5], slash: ['#e8e0f8', 6], tap: ['#ffd8a0', 5], thud: ['#c8a0b0', 6], call: ['#b0e8f0', 4], tick: ['#c0d8ff', 6] };
function ring(ctx, cx, cy, x, y, r, c, gap, fade, big = 8, dense = 11) {
  if (x + r < cx - 20 || x - r > cx + 980 || y + r < cy - 20 || y - r > cy + 660) return; ctx.fillStyle = c; ctx.globalAlpha = fade; const n = Math.max(12, Math.round(r / dense)); // squared off, in steps: never a circle
  for (let i = 0; i < n * 4; i++) { if (i % gap === gap - 1) continue; const a = i / n * Math.PI / 2, u = Math.cos(a), v = Math.sin(a), k = (Math.abs(u) ** 3.2 + Math.abs(v) ** 3.2) ** (-1 / 3.2), X = Math.round((x + u * k * r * 0.95) / 8) * 8 - cx, Y = Math.round((y + v * k * r * 0.95) / 8) * 8 - cy; if (X > -9 && Y > -9 && X < 960 && Y < 640) ctx.fillRect(X, Y, big, big === 8 && i % 3 ? 4 : big); }
  ctx.globalAlpha = 1;
}
function rings(ctx, ws, cx, cy) {
  for (const s of ws.sounds) { const [c, gap] = RING[s.k] ?? RING.step, t = ws.beat - s.b; if (s.lost) { if (t < 16) ring(ctx, cx, cy, s.x, s.y, 14 + t * 0.6, '#a89cb0', 2, 0.6 - t * 0.03, 4); continue; } const u = Math.min(1, t / (s.r > 700 ? 34 : 22)), r = s.r * (1 - (1 - u) ** 1.7); if (t > 40) continue; const f = (s.r < 200 ? 0.5 : 0.95) * (u < 0.6 ? 1 : u < 1 ? 0.7 : 0.35); ring(ctx, cx, cy, s.x, s.y, Math.max(14, r), c, gap, f); if (s.r > 380 && u < 1) ring(ctx, cx, cy, s.x, s.y, Math.max(10, r - 44), c, 2, f * 0.5, 4); if (s.h) ring(ctx, cx, cy, s.x, s.y, Math.max(18, r + 12), '#ff4c62', 9, Math.min(1, f + 0.3), 8); }
  const w = ws.wave; if (w) { const r = (ws.beat - w.b) * Q.CLICK; ring(ctx, cx, cy, w.x, w.y, r, '#ff7a9c', 9, 1); ring(ctx, cx, cy, w.x, w.y, Math.max(8, r - 16), '#ffffff', 3, 0.7, 4); }
}
const SOUNDS = { pod: ['slam', 0.6], bell: ['glint', 1], cord: ['horn', 0.7], blade: ['swing', 0.9], mom: ['roar', 0.8], chime: ['glass', 0.7], knock: ['door', 0.6], spring: ['launch', 0.5], splash: ['splash', 0.7], ouch: ['hit', 0.8], breath: ['rumble', 0.22], sing: ['glint', 0.9], glass: ['glass', 0.4], copy: ['horn', 0.3], howl: ['roar', 0.4], scream: ['horn', 0.5], clang: ['slam', 0.5], tap: ['door', 0.4], call: ['horn', 0.35], tick: ['door', 0.25] };
let heard = -1, was = {};
function listen(ws, p) {
  if (ws.beat < heard) { heard = -1; was = {}; } if (ws.beat === heard) return; const x = p?.x ?? 0, y = p?.y ?? 0;
  for (const s of ws.sounds) if (s.b >= heard && heard >= 0) { const v = Math.max(0, 1 - Math.hypot(s.x - x, s.y - y) / Math.max(700, s.r * 1.3)), [n, k] = s.k === 'burl' ? [s.r > 600 ? 'crumble' : 'rumble', 0.6] : SOUNDS[s.k] ?? []; if (n && v > 0.05) sfx(n, k * v); }
  const now = { had: ws.had, step: ws.step, lamps: Q.lit(ws), cub: ws.cub.s === 'follow', won: ws.won, wave: !!ws.wave, pods: p?.hu?.pods ?? 0, up: (ws.wake?.t ?? 0) >= Q.UP_AT }, on = (k, n, v = 0.7) => { if (was.had !== undefined && now[k] > was[k]) sfx(n, v); };
  on('had', 'pickup'); on('lamps', 'open'); on('cub', 'tame'); on('won', 'victory', 0.9); on('wave', 'analyze'); on('pods', 'pickup', 0.5); on('up', 'erupt', 0.8); was = now; heard = ws.beat;
}

// ---- painting ahead: a little every frame, so that nothing has to be painted in a hurry
const warm = new Set(), squares = new Map(); let blank = null, frame = 0, soon = false;
function ahead(cx, cy) {
  const t0 = performance.now(), S = 128; blank ??= Object.assign(document.createElement('canvas'), { width: 4, height: 4 }).getContext('2d'); frame++;
  const seen = (i, j) => { const k = i * 100003 + j; if (squares.has(k)) { squares.delete(k); squares.set(k, 1); return true; } squares.set(k, 1); if (squares.size > 440) squares.delete(squares.keys().next().value); return false; };
  const a = Math.floor(cx / S), b = Math.floor(cy / S), c = Math.floor((cx + 959) / S), d = Math.floor((cy + 639) / S); for (let j = b; j <= d; j++) for (let i = a; i <= c; i++) seen(i, j);
  if (frame < 3) return;
  let n = 0; search: for (let m = 1; m < 3; m++) for (let j = b - m; j <= d + m; j++) for (let i = a - m; i <= c + m; i++) if ((i === a - m || i === c + m || j === b - m || j === d + m) && !seen(i, j)) { ground(blank, i * S, j * S, 1, 1); if (++n >= 2 || performance.now() - t0 > 3) break search; }
  if (performance.now() - t0 > 3) return;
  for (const p of M.plantsIn(cx - 420, cy - 200, cx + 1380, cy + 1200)) { const k = p.k + p.v + p.c; if (!warm.has(k)) { warm.add(k); P.plant(p.k, p.v, p.c); if (performance.now() - t0 > 3) return; } }
  if (Math.abs(cx + 480 - M.MOM.x) < 3600 && Math.abs(cy + 320 - M.MOM.y) < 2600) Mo.work(soon);
}

const SH = 'rgba(30,20,50,0.32)';
/** A flat two-step shadow, on the dots. */
const shade = (ctx, x, y, w, cx, cy) => { const X = Math.round((x - w / 2) / 4) * 4 - cx, Y = Math.round(y / 4) * 4 - cy, W = Math.round(w / 4) * 4; ctx.fillStyle = SH; ctx.fillRect(X + 4, Y - 4, W - 8, 4); ctx.fillRect(X, Y, W, 4); ctx.fillRect(X + 8, Y + 4, W - 16, 4); };
let view = null, spare = null;

let lean = 0; // the feelers under her jaw lie toward the last thing she heard, west (-1) or east (1)
function turnTo(ws) { const m = ws.won ? ws.mom : null, x = m ? m.x + m.face * 1300 : M.MOM.x - 1320, y = m ? m.y + 500 : M.MOM.y + 500; let s = null; for (const o of ws.sounds) if (o.k !== 'breath' && o.k !== 'mom' && Math.hypot(o.x - x, o.y - y) < 1700 && (!s || o.b > s.b)) s = o; const to = s && ws.beat - s.b < 120 ? Math.max(-1, Math.min(1, (s.x - x) / 420)) : 0; lean += (to - lean) * 0.07; }

function paint(g, ws, cx, cy, clock, viewer) {
  view = viewer; soon = ws.step >= S.QUIET; const ctx = g.ctx; listen(ws, viewer); turnTo(ws); ground(ctx, cx, cy); ahead(cx, cy);
  if (lying(ws)) {
    const w = ws.wake, b = breath(ws); Mo.asleep(ctx, cx, cy, upNow(ws), { mood: w ? (w.t < 70 ? 'sleep' : w.t < 100 ? 'calm' : 'open') : 'sleep', toward: lean, beat: ws.beat, mist: w ? (w.t - 74) / 90 : b.loud ? (b.k - 96) / 80 : 0 });
  } else if (ws.wake) Mo.shadowOf(ctx, M.MOM.x, M.MOM.y, cx, cy); else if (ws.mom) Mo.shadowOf(ctx, ws.mom.x, ws.mom.y, cx, cy);
  for (let k = 0; k < 3; k++) { // the cords, whole, frayed or cut
    const n = ws.step >= S.AWAKE ? 0 : ws.fight ? Math.max(0, ws.fight.cuts[k]) : 2, o = Mo.cord(k, n), sh = ws.twang?.k === k && ws.beat - ws.twang.b < 46 ? ((ws.beat >> 1) & 1 ? 4 : -4) : 0, x = Math.round(o.x / 4) * 4 - cx + sh, y = Math.round(o.y / 4) * 4 - cy; if (x < 960 && x + o.c.width * 4 > 0 && y < 640 && y + o.c.height * 4 > 0) { ctx.imageSmoothingEnabled = false; ctx.drawImage(o.c, x, y, o.c.width * 4, o.c.height * 4); }
  }
  M.WALLS.forEach((w, i) => { if (!ws.walls[i] || !inView((w.x0 + w.x1) / 2, (w.y0 + w.y1) / 2, cx, cy, 500)) return; const across = w.x1 - w.x0 > 300; for (let k = 0; k < 7; k++) stamp(ctx, k % 3 === 1 ? moss(k) : P.stubs(k), across ? w.x0 + 60 + k * 90 : w.x0 + 40 + (k * 53) % 120, across ? w.y0 + 40 + (k * 47) % 120 : w.y0 + 50 + k * 90, cx, cy); });
  const b = ws.burl; if (b.s === 'paw' || b.s === 'charge') { ctx.fillStyle = b.s === 'paw' && (ws.beat >> 2) & 1 ? '#ffd0a0' : '#ff8a60'; for (let r = 70; r < Math.min(b.left ?? 0, 1100); r += 40) { const x = Math.round((b.x + b.dx * r) / 8) * 8 - cx, y = Math.round((b.y + b.dy * r) / 8) * 8 - cy; for (const [s, k] of [[-16, 0], [0, 12], [16, 0]]) { const X = x - Math.round(b.dy * s / 4) * 4 + Math.round(b.dx * k / 4) * 4, Y = y + Math.round(b.dx * s / 4) * 4 + Math.round(b.dy * k / 4) * 4; ctx.fillRect(X - 4, Y - 4, 8, 8); } } }
  const f = ws.fight; if (f) {
    if (['crouch', 'fly'].includes(f.s) || (f.s === 'turn' && (ws.beat >> 1) & 1)) { stamp(ctx, mark(17, '#ff6a8c'), f.tx, f.ty + 58, cx, cy); ctx.fillStyle = '#ff6a8c'; for (let q = -Q.BLADE; q <= Q.BLADE; q += 16) if (Math.abs(q) > 60) ctx.fillRect(Math.round((f.tx + q) / 4) * 4 - cx, Math.round(f.ty / 4) * 4 - cy - 2, 8, 4); }
    if (f.s === 'raise' && f.st < 34) stamp(ctx, mark(39, (ws.beat >> 2) & 1 ? '#ff9ab0' : '#ff6a8c'), f.x, f.y + 126, cx, cy);
  }
  rings(ctx, ws, cx, cy); marks(ctx, ws, cx, cy, { mark, ring }); thread(ctx, ws, cx, cy, viewer);
}

/** What everybody sees standing, sorted by their feet. */
function standing(g, ws, cx, cy, clock, viewer, keep, state) {
  const ctx = g.ctx, out = [], beat = ws.beat, players = Object.values(state?.players ?? {}).filter(p => p.area === 'planet'), X0 = cx - 130, X1 = cx + 1090;
  const add = (fy, draw) => out.push({ y: fy - F, draw }), vx = viewer?.x ?? 0, vf = (viewer?.y ?? 0) + F, put = (pic, x, fy, down = P.FOOT_AT, d = 4, flip = false, at = fy) => { if (x > X0 - 60 && x < X1 + 60 && at > cy - 60 && fy < cy + 1100) { const veil = at > vf && Math.abs(x - vx) < pic.width * d * 0.4 && fy - pic.height * d * 0.9 < vf - 20 && fy - vf > 24; out.push({ y: at - F, draw: () => { if (veil) ctx.globalAlpha = 0.5; stamp(ctx, pic, x, fy + down, cx, cy, d, flip); ctx.globalAlpha = 1; } }); } };
  // plants; the hand ferns close when you pass
  const loud = ws.sounds.some(s => s.r > 380 && beat - s.b < 26) ? ws.sounds.filter(s => s.r > 380) : null;
  for (const p of M.plantsIn(X0, cy - 10, X1, cy + 940)) { let shut = false; if (p.k === 'fold') { if (!ws.won && (players.some(q => Math.abs(q.x - p.x) < 74 && Math.abs(q.y + F - p.y) < 58) || loud?.some(s => Math.hypot(s.x - p.x, s.y - p.y) < s.r))) p.t = beat; shut = beat - (p.t ?? -999) < 170; } put(P.plant(p.k, p.v, p.c, shut), p.x, p.y); }
  if (lying(ws)) { const up = upNow(ws), shake = ws.wake && ws.wake.t > 90 ? ((beat >> 1) & 1) * 4 : 0; for (const p of M.ON_MOM) { const x = M.MOM.x + p.x + shake, y = M.MOM.y + p.y; if (x > X0 && x < X1 && y > cy - 10 && y < cy + 940) { let shut = false; if (p.k === 'fold') { if (players.some(q => Math.abs(q.x - x) < 74 && Math.abs(q.y + F - y) < 58)) p.t = beat; shut = beat - (p.t ?? -999) < 170; } put(P.plant(p.k, p.v, p.c, shut), x, y - up, P.FOOT_AT, 4, false, y); } } }
  if (lying(ws)) for (const [pic, x, y, at] of Mo.crown(upNow(ws))) if (x > cx - 340 && x < cx + 1300) out.push({ y: at - F, draw: () => { if (vf < at && vf > at - 620 && Math.abs(vx - x) < 260) ctx.globalAlpha = 0.5; stamp(ctx, pic, x, y, cx, cy); ctx.globalAlpha = 1; } });
  if (ws.wake && ws.wake.t > Q.UP_AT - 30) rising(ctx, ws, cx, cy, out);
  // where she lay, things start to grow
  if (ws.won) for (let i = 0; i < 90; i++) { const x = M.MOM.x + Math.round((hash(i, 1, 21) * 2 - 1) * 1250), y = M.MOM.y + Math.round((hash(i, 2, 21) * 2 - 1) * 540); if (x > X0 && x < X1 && y > cy && y < cy + 720 && M.inMom(x, y, 0.94) && M.bedPool(x, y) > 0.25) { const k = ['blade', 'tongue', 'fold', 'twig', 'blade', 'cap'][Math.floor(hash(x >> 9, y >> 8, 22) * 6)]; for (let q = 0; q < 1 + (i % 3); q++) put(P.plant(k, (i + q) % M.VARIANTS[k], 'meadow'), x + q * 62 - (i % 2) * 30, y + ((q * 37) % 50)); } }
  // things of the story
  M.FRUIT_TREES.forEach(([x, y], i) => { if (inView(x, y, cx, cy, 340)) put(P.fruitTree(i, ws.trees[i]), x, y); });
  for (const f of ws.drops) { const t = beat - f.b, z = t < 14 ? Math.round((14 - t) * 9) : t < 22 ? 8 : 0; add(f.y, () => { shade(ctx, f.x, f.y, 28, cx, cy); stamp(ctx, P.fruit(), f.x, f.y + 6 - z, cx, cy); }); }
  M.PODS.forEach(([x, y], i) => { if (inView(x, y, cx, cy)) put(P.podBush((ws.bush[i] ?? -9999) + REGROW < beat ? 3 : 0), x, y); });
  M.BELLS.concat([M.FAR_BELL]).forEach(([x, y], i) => { if (!inView(x, y, cx, cy) || (i < M.BELLS.length && (ws.won || (!lying(ws) && M.inMom(x, y))))) return; const t = beat - (ws.bells[i] ?? -999), up = i < M.BELLS.length ? upNow(ws) : 0, known = !!ws.fight && (ws.fight.ph === 2 || (ws.fight.ph === 1 && ws.fight.known.includes(i))); put(P.bells(t < 70 ? [0, 1, 0, -1][(t >> 2) & 3] : 0, known && i < M.BELLS.length), x, y - up, 12, 4, false, y); });
  M.LAMPS.forEach(([x, y], i) => { if (inView(x, y, cx, cy)) put(P.lamp(ws.lamps[i] >= Q.LIGHT_T ? 3 : Math.min(2, Math.floor(ws.lamps[i] / 37))), x, y); });
  M.SPRINGS.forEach(([x, y], i) => put(P.spring(ws.sprung?.i === i && beat - ws.sprung.b < 9 ? 1 : 0), x, y));
  CHIME_AT.forEach(([x, y], i) => { const c = ws.chimes.filter(q => q[0] === i).at(-1), t = c ? beat - c[1] : 999; put(chime(i, t < 50 ? [0, 1, 0, -1][(t >> 2) & 3] : 0), x + 14, y, 10); });
  if (inView(...M.EGG, cx, cy)) { const t = beat - ws.eggAt; put(P.nest(ws.egg > 3 ? 1 : 0), M.EGG[0] + (ws.egg > 0 && ws.egg < 4 && t > 24 && t < 60 ? ((beat >> 2) & 1) * 4 : 0), M.EGG[1]); }
  if (ws.egg > 3) { const t = beat - ws.eggAt, x = M.EGG[0] + Math.round(Math.sin(t * 0.012) * 90), y = M.EGG[1] + 60 + Math.round(Math.cos(t * 0.017) * 26); put(B.hatchling((beat >> 2) & 1), x, y, 6, 3, Math.cos(t * 0.012) > 0); }
  put(P.peg(), M.OVERLOOK[0] + 90, M.OVERLOOK[1]);
  M.WALLS.forEach((w, i) => { if (ws.walls[i] || !inView((w.x0 + w.x1) / 2, (w.y0 + w.y1) / 2, cx, cy, 560)) return; const across = w.x1 - w.x0 > 300; if (across) for (let y = w.y0 + 30, r = 0; y <= w.y1; y += 52, r++) for (let x = w.x0 + (r % 2 ? 40 : 110); x < w.x1 + 20; x += 210) put(P.wallThorn((r * 3 + Math.round(x / 190)) % 5), x, y); else for (let y = w.y0 + 20, r = 0; y <= w.y1; y += 50, r++) put(P.plant('thorn', r % 4, 'high'), (w.x0 + w.x1) / 2 + (hash(r, i, 7) - 0.5) * 90, y); });
  if (ws.step <= S.BURL) for (const [x, y, i] of [[9100, 2716, 0], [10440, 1990, 1], [11900, 1090, 2]]) if (!ws.walls[i] && inView(x, y, cx, cy)) add(y + 60, () => { const to = Math.max(-1, Math.min(1, (vx - x) / 260)), up = (beat + i * 70) % 240 < 30 ? 1 : 0; for (const [q, k] of [[-30, 0], [4, 2], [36, 1]]) stamp(ctx, probe(k, up ? 0 : Math.round(to * 2)), x + q, y - 30 + up * 24, cx, cy); }); // something in there is listening
  if (inView(12740, 8680, cx, cy, 420)) { const k = ws.gate && !ws.fight && !ws.meet ? (beat - ws.gateAt < 24 ? 1 : 0) : 2; for (let y = M.GATE.y0 + 40, r = 0; y < M.GATE.y1 + 10; y += 58, r++) for (const x of k ? [12690, 12790] : r === 0 || r > 8 ? [12690, 12790] : []) put(P.vines(k), x + (r % 2) * 18, y); }
  // the river-backs
  ws.pans.forEach((o, i) => { const x = panX(o); if (o.s === 'down' || !inView(x, o.y, cx, cy)) return; const s = o.s === 'rise' ? 'sink' : o.s === 'shiver' ? ((beat >> 2) & 1 ? 'low' : 'up') : o.fed ? 'eat' : 'up'; out.push({ y: o.y - 14 - F - 6, draw: () => stamp(ctx, B.pan(o.k, s), x, o.y + 16 + ((beat + i * 9) >> 4 & 1) * 4, cx, cy, 4, o.v > 0) }); });
  // animals of the story
  for (const n of ws.necks) if (inView(n.x, n.y, cx, cy, 360)) { const s = (beat >> (n.go === 2 ? 2 : 3)) & 1, pose = n.s === 'up' || (n.s === 'flee' && !n.go) ? 'up' : n.go ? (s ? 'a' : 'b') : n.s === 'pull' ? (n.t > 12 && n.t < 66 ? 'pull' : 'a') : n.s === 'lead' ? 'up' : (n.t + n.k * 70) % 380 > 290 ? 'b' : 'graze'; add(n.y, () => { shade(ctx, n.x, n.y, 150, cx, cy); stamp(ctx, B.longneck(n.k, pose), n.x, n.y + 8, cx, cy, 4, n.face > 0); }); }
  const b = ws.burl; if (inView(b.x, b.y, cx, cy, 300)) { const s = (beat >> 2) & 1, north = b.s === 'charge' && b.dy < -0.8, pose = b.s === 'charge' ? (north ? 'back' : s ? 'run a' : 'run b') : b.s === 'paw' ? 'paw' : b.s === 'dazed' ? 'daze' : b.s === 'sleep' ? 'sleep' : b.go ? ((beat >> 3) & 1 ? 'a' : 'b') : 'stand'; add(b.y, () => { shade(ctx, b.x, b.y, 148, cx, cy); stamp(ctx, B.burl(pose), b.x + (b.s === 'paw' ? ((beat >> 1) & 1) * 4 : 0), b.y + 8 - (north && s ? 8 : 0), cx, cy, 4, b.face > 0); if (b.s === 'sleep') { const t = (beat >> 4) % 3; ctx.fillStyle = '#e8dcf0'; for (let k = 0; k <= t; k++) { const X = Math.round(b.x / 4) * 4 - cx - 96 - k * 20, Y = Math.round(b.y / 4) * 4 - cy - 110 - k * 26; ctx.fillRect(X, Y, 16, 4); ctx.fillRect(X + 8, Y + 4, 4, 4); ctx.fillRect(X + 4, Y + 8, 4, 4); ctx.fillRect(X, Y + 12, 16, 4); } } }); }
  if (ws.bird) { const o = ws.bird; add(o.y + (o.z > 120 ? 400 : 20), () => { shade(ctx, o.x, o.y, 40, cx, cy); stamp(ctx, B.snatcher((beat >> 2) & 1, o.has ? 1 : 0), o.x, o.y - o.z, cx, cy, 3, o.face > 0); }); }
  cubIn(ctx, ws, cx, cy, add);
  for (const o of ws.pods) { const u = o.t / 30, x = o.x0 + (o.x1 - o.x0) * u, y = o.y0 + (o.y1 - o.y0) * u, z = 4 * 90 * u * (1 - u) + 30 * (1 - u); add(y, () => { shade(ctx, x, y, 24, cx, cy); stamp(ctx, P.pod(), x, y - z, cx, cy); }); }
  if (ws.popped && beat - ws.popped.b < 16) { const { x, y } = ws.popped, t = beat - ws.popped.b; add(y + 4, () => { ctx.fillStyle = t < 6 ? '#ffe8c0' : '#ff9c70'; for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.2, r = 8 + t * (3 + i % 3); ctx.fillRect(Math.round((x + Math.cos(a) * r) / 4) * 4 - cx, Math.round((y - 10 + Math.sin(a) * r * 0.7 - t) / 4) * 4 - cy, 8, 8); } }); }
  // everything else that is alive
  for (const o of lifeNear(ws, cx, cy, viewer)) add(o.y + (o.kind === 'ray' ? 500 : 0), () => { if (o.shade > 0) shade(ctx, o.x, o.y, o.shade * 2.6, cx, cy); else if (o.kind === 'ray') { ctx.globalAlpha = 0.3; stamp(ctx, B.rayShade(), o.x, o.y, cx, cy); ctx.globalAlpha = 1; } if (o.splash) { ctx.fillStyle = '#8ceee0'; const X = Math.round(o.x / 4) * 4 - cx, Y = Math.round(o.y / 4) * 4 - cy; ctx.fillRect(X - 20, Y, 12, 4); ctx.fillRect(X + 8, Y, 12, 4); ctx.fillRect(X - 8, Y - 8, 4, 8); ctx.fillRect(X + 8, Y - 12, 4, 8); } stamp(ctx, o.pic, o.x, o.y + 6 - o.z, cx, cy, o.d ?? 3, o.face > 0); });
  quietIn(ctx, ws, cx, cy, add); showIn(ctx, ws, cx, cy, { put, add, shade, ring, mark, spark() {} }, viewer);
  // cut ends of string, going up
  if (ws.snap && beat - ws.snap.b < 260) { const t = beat - ws.snap.b, y0 = ws.snap.y ?? M.MOM.y, x0 = M.cordX(ws.snap.k, M.MOM.y); out.push({ y: 1e6, draw: () => { for (let i = 0; i < 4; i++) stamp(ctx, loose(i), x0 + (i - 1.5) * 60 + Math.sin(t * 0.05 + i) * 30, y0 + 260 - i * 150 - t * (2 + i * 0.4), cx, cy); } }); }
  // her, up on her feet
  const m = ws.wake && !lying(ws) ? wakePose(ws) : ws.won ? ws.mom && momPose(ws) : null;
  if (m && Math.abs(m.x - cx - 480) < 2500 && Math.abs(m.y - cy - 320) < 1500) { const vx = viewer?.x ?? 0, vy = (viewer?.y ?? 0) + F, under = !!ws.won && !viewer?.hu?.ride && Math.abs(vx - m.x) < 880 && vy > m.y - m.lift - 640 && vy < m.y - m.lift + 640; out.push({ y: m.y + 500, draw: () => Mo.drawTall(ctx, m, cx, cy, under) }); }
  return out;
}
const smooth = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
function wakePose(ws) { const w = ws.wake, t = w.t - Q.UP_AT, down = t < 70 ? 1 : 1 - smooth((t - 70) / 130), nuz = w.t > 490 ? smooth((w.t - 490) / 60) : 0, roar = w.t > 352 && w.t < 420; return { x: M.MOM.x + (t < 170 ? ((ws.beat >> 1) & 1) * 4 : 0), y: M.MOM.y, lift: w.lift ?? 0, face: -1, down: Math.max(down, nuz), mood: roar ? 'roar' : w.t > 530 ? 'calm' : 'open', roar, toward: lean, beat: ws.beat, mist: roar ? (w.t - 352) / 74 : w.t > 540 ? (w.t - 540) / 90 : 0 }; }
function momPose(ws) { const o = ws.mom, down = o.s === 'bow' ? smooth(o.t / 50) : 1 - smooth(o.t / 50); return { x: o.x, y: o.y, lift: Q.TALL, step: o.s === 'walk' ? o.go * 0.5 : 0, face: o.face, down, mood: o.s === 'bow' ? 'calm' : 'open', toward: lean, beat: ws.beat, mist: (ws.beat % 260) / 90 }; }
function cubIn(ctx, ws, cx, cy, add) {
  const c = ws.cub, beat = ws.beat; if (!inView(c.x, c.y, cx, cy)) return;
  if (c.s === 'hide') { const up = c.t % 150 > 40; add(c.y + 2, () => { for (const [q, r, v] of [[-34, 0, 0], [30, 2, 2], [-4, 8, 1]]) stamp(ctx, P.plant('spade', v, 'meadow'), c.x + q, c.y + r + P.FOOT_AT, cx, cy); }); if (up) add(c.y - 1, () => stamp(ctx, B.peek(c.t % 61 < 22 ? 1 : 0), c.x + 4, c.y - 26, cx, cy, 3)); return; }
  const water = M.wet(c.x, c.y) < 0, ear = ws.fight ? c.ear : c.ear && beat - c.ear[2] < 90 ? c.ear : null, dx = ear ? ear[0] - c.x : 0, mirror = c.face > 0, side = dx < 0 ? 'west' : 'east', ears = c.flat ? 'down' : !ear ? (beat % 230 < 26 ? 'west' : (beat + 90) % 310 < 80 ? 'split' : 'up') : Math.abs(dx) < 60 ? 'up' : mirror ? (side === 'west' ? 'east' : 'west') : side;
  const pose = water ? 'swim' : c.flat ? 'flat' : c.go ? 'apbq'[(beat >> 2) & 3] : (c.idle ?? 0) > 60 ? 'sit' : 'stand', mood = c.nuz ? (ws.meet?.t > 200 ? 'bite' : 'shut') : (c.idle ?? 0) > 60 && beat % 130 < 6 ? 'shut' : '';
  add(c.y, () => { if (!water) shade(ctx, c.x, c.y, 44, cx, cy); stamp(ctx, B.cub(pose, ears, mood), c.x + (c.nuz ? -3 : 0), c.y + 6, cx, cy, 3, mirror); const h = beat - (c.hug ?? -99); if (h < 60) { ctx.fillStyle = '#cdb8e8'; const X = Math.round(c.x / 4) * 4 - cx + c.face * 48, Y = Math.round(c.y / 4) * 4 - cy - 64; for (let k = 0; k < 3; k++) if ((h >> 3) % 4 > k) ctx.fillRect(X + c.face * k * 12, Y - k * 4, 4, 12 + k * 8); } }); // it sniffs
}
function quietIn(ctx, ws, cx, cy, add) {
  const beat = ws.beat, f = ws.fight, q = ws.q, put = (o, pose, z, a = 1, shake = 0) => { if (!inView(o.x, o.y, cx, cy, 480)) return; add(o.y, () => { shade(ctx, o.x, o.y, z > 60 ? 60 : 110, cx, cy); ctx.globalAlpha = a; stamp(ctx, o.hurt > 6 ? pale(quiet(pose)) : quiet(pose), o.x + shake, o.y + 14 - z, cx, cy, 4, o.face > 0); ctx.globalAlpha = 1; if (beat - (o.clang ?? -99) < 8) { ctx.fillStyle = '#fff6c8'; for (const [u, v] of [[-22, 0], [10, -20], [26, 8]]) ctx.fillRect(Math.round((o.x + u) / 4) * 4 - cx, Math.round((o.y - 84 - z + v) / 4) * 4 - cy, 8, 8); } if (o.reel > 0) { for (let i = 0; i < 5; i++) { const w = beat * 0.13 + i * 1.257, X = Math.round((o.x + o.face * 20 + Math.cos(w) * 64) / 4) * 4 - cx, Y = Math.round((o.y - 176 + Math.sin(w) * 16) / 4) * 4 - cy; ctx.fillStyle = '#3c1c50'; ctx.fillRect(X - 8, Y - 4, 20, 12); ctx.fillStyle = '#ffe08a'; ctx.fillRect(X - 4, Y, 12, 4); ctx.fillRect(X, Y - 4, 4, 12); } } }); };
  if (f) { const hid = f.s === 'stalk' ? ((beat >> 3) % 5 ? 0.1 : 0.28) : f.quick && f.near && f.s === 'turn' ? 0.5 : 1; put(f, poseOf(f, beat), f.lift, hid, f.s === 'crouch' && (beat >> 1) & 1 ? 4 : (f.s === 'stuck' && beat % 20 < 6) || (f.reel > 0 && (beat >> 2) & 1) ? 4 : 0); return; }
  if (ws.wake) { const w = ws.wake, o = { x: w.fx, y: w.fy, face: w.face }; if (w.t < 60) put(o, 'stuck', 0); else if (w.t > 168 && w.t < 412) put({ x: M.MOM.x - 690, y: M.MOM.y + 540, face: -1 }, w.t < 204 ? 'fly' : w.t < 362 ? ((w.t >> 5) & 1 ? 'nod' : 'stand') : 'crouch', w.t < 204 ? (204 - w.t) * 22 : 0); else if (w.t >= 412 && w.t < 500) { const u = (w.t - 412) / 88; put({ x: M.MOM.x - 690 + u * 1900, y: M.MOM.y + 540, face: 1 }, 'fly', Math.abs(Math.sin(u * 9.4)) * 170); } return; }
  if (ws.meet) { if (q.s === 'fall') { const u = Math.min(1, q.t / 22); put(q, u < 1 ? 'fly' : ws.meet.t < 350 ? 'crouch' : 'stand', Math.round((1 - u) * 700)); } return; }
  if (ws.won) return;
  if (ws.step === S.HOLLOW) { if (view && Q.inHollow(view)) put(q, poseOf(q, beat), 0); } else if (ws.step === S.VALLEY && q.s === 'leave') { if (q.t < 90) put({ x: q.x - q.t * 14, y: q.y, face: -1 }, 'fly', Math.abs(Math.sin(q.t * 0.11)) * 150); }
  else if ((ws.step === S.VALLEY && ['watch', 'pounce'].includes(q.s)) || ws.step === S.QUIET) { const up = q.s === 'watch' ? upNow(ws) : 0; put({ ...q, face: q.s === 'watch' && view ? (view.x < q.x ? -1 : 1) : q.face }, poseOf(q, beat), up); }
}

// ---- the dark of the hollow, in flat steps, and what glows in it
function dark(ctx, ws, cx, cy, p) {
  spare ??= Object.assign(document.createElement('canvas'), { width: 244, height: 164 }); const m = spare.getContext('2d'), ox = ((cx % 16) + 16) % 16, oy = ((cy % 16) + 16) % 16, all = ws.step > S.HOLLOW;
  const lights = [[p.x, p.y + 10, 176]]; M.LAMPS.forEach(([x, y], i) => { const v = ws.lamps[i]; if (v >= Q.LIGHT_T) lights.push([x, y - 60, all ? 430 : 330]); else if (v > 0) lights.push([x, y - 60, 70 + v * 1.2]); else lights.push([x, y - 80, 60]); }); lights.push([ws.cub.x, ws.cub.y, 60]);
  m.globalCompositeOperation = 'copy'; m.fillStyle = all ? 'rgba(14,8,34,0.5)' : 'rgba(12,6,30,0.88)'; m.fillRect(0, 0, 244, 164); m.globalCompositeOperation = 'source-over';
  for (const [k, a] of all ? [[1, 0.34], [0.72, 0.16], [0.46, 0]] : [[1, 0.72], [0.8, 0.48], [0.6, 0.22], [0.4, 0]]) for (const [x, y, r] of lights) {
    const X = (x - cx + ox) / 4, Y = (y - cy + oy) / 4, R = r * k / 4; if (X + R < 0 || X - R > 244 || Y + R < 0 || Y - R > 164) continue; m.fillStyle = `rgba(16,8,40,${a})`;
    for (let j = Math.floor((Y - R * 0.8) / 4) * 4; j < Y + R * 0.8; j += 4) { const v = Math.abs(j + 2 - Y) / (R * 0.8); if (v >= 1) continue; const w = Math.round((1 - v ** 2.6) ** (1 / 2.6) * R / 4) * 4, l = Math.round(X / 4) * 4 - w; m.clearRect(l, j, w * 2, 4); if (a) m.fillRect(l, j, w * 2, 4); }
  }
  ctx.imageSmoothingEnabled = false; ctx.drawImage(spare, -ox, -oy, 976, 656);
  const glow = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x / 4) * 4 - cx, Math.round(y / 4) * 4 - cy, w, h); };
  for (const o of lifeNear(ws, cx, cy, p)) if (o.kind === 'moth') { glow(o.x - 8, o.y - o.z - 26, 16, 8, '#ffe08a'); glow(o.x - 4, o.y - o.z - 18, 8, 4, '#f0a860'); }
  M.LAMPS.forEach(([x, y], i) => { if (ws.lamps[i] < Q.LIGHT_T) { glow(x - 4, y - 122, 8, 8, '#8cf0dc'); glow(x - 12, y - 110, 4, 4, '#5cb0b8'); glow(x + 8, y - 106, 4, 4, '#5cb0b8'); } });
  const q = ws.q; if (!all && q.s !== 'leave') { const k = ws.beat % 150; for (let i = 0; i < 11; i++) glow(q.x + q.face * (30 + i * 2 + (i * i >> 3)), q.y - 96 + i * 8, 4, 8, i === k >> 1 ? '#ffffff' : i % 4 === 3 ? '#4c4468' : '#9088a8'); } // the edge of something, and light running down it
}
function shadeOver(g, ws, px, py, clock, p, state) {
  const ctx = g.ctx, cx = Math.round((art.camera(ws, p)?.x ?? p.x) - 480), cy = Math.round((art.camera(ws, p)?.y ?? p.y) - 320), h = p.hu ?? {};
  airOver(ctx, ws, cx, cy, p); if ((h.winv ?? 0) > 66) { ctx.fillStyle = 'rgba(255,90,130,0.3)'; ctx.fillRect(0, 0, 960, 640); }
  if (ws.step >= S.HOLLOW && !ws.won && Q.inHollow(p)) { dark(ctx, ws, cx, cy, p); overDark(ctx, ws, cx, cy, { mark, ring }); }
  if (h.out > 0) { const u = 1 - Math.abs(h.out - 23) / 23; ctx.fillStyle = `rgba(10,5,26,${Math.min(1, Math.round(u * 5) / 4)})`; ctx.fillRect(0, 0, 960, 640); }
  const w = ws.wake; if (w && w.t > 2 && w.t < 14) { ctx.fillStyle = w.t < 6 ? '#fff0c0' : 'rgba(255,240,192,0.5)'; ctx.fillRect(0, 0, 960, 640); }
  if ((h.inv ?? 0) > 58 && ws.fight) { ctx.fillStyle = 'rgba(255,90,130,0.35)'; ctx.fillRect(0, 0, 960, 640); }
  if (h.pods > 0 && !p.hop && !hush.target(state, ws, p)) { const [x, y, i] = aim(ws, p); stamp(ctx, mark(9, i >= 0 ? '#ffe08a' : '#ffb090'), x, y + 32, cx, cy); }
  if (h.pan != null && !p.hop) for (const kx of [-1, 1]) { const i = hopTo(ws, p, kx); if (i !== null) stamp(ctx, mark(12, (ws.beat >> 3) & 1 ? '#ffe08a' : '#fff6c8'), panX(ws.pans[i]), ws.pans[i].y + 12, cx, cy); } // a back that can be reached from here lights up
}
function hud(g, ws) {
  const ctx = g.ctx, h = view?.hu; if (!h) return; let x = 16; const y = 594, icon = (pic, d = 3) => { ctx.imageSmoothingEnabled = false; ctx.drawImage(pic, x, y, pic.width * d, pic.height * d); x += pic.width * d + 2; };
  if (ws.fight) { for (let i = 0; i < Q.fightHp(ws); i++) icon(heart(i < h.hp ? 1 : 0)); x += 14; }
  else if (!ws.won && view && inDanger(ws, view)) { for (let i = 0; i < WILD_HP; i++) icon(heart(i < (h.wp ?? WILD_HP) ? 1 : 0)); x += 14; }
  if (h.pods > 0) { for (let i = 0; i < h.pods; i++) icon(P.pod()); g.shadowed('E: THROW', x + 6, y + 14, 1, '#ffd8b0'); x += 96; }
  if (ws.fruit > 0 && ws.step <= S.BURL) for (let i = 0; i < ws.fruit; i++) icon(P.fruit());
}
let turn = -1; // which way the rider looks
const art = {
  paint, standing, hud, shade: shadeOver,
  banner(ws) {
    if (ws.fight) return `THE QUIET ONE    CORDS LEFT: ${3 - Q.snapped(ws.fight)}`;
    if (ws.step === S.VALLEY && view && Q.inValley(view) && !ws.meet) { const b = breath(ws); return b.loud ? (b.warn ? 'HER BREATH IS ENDING. STOP.' : 'SHE BREATHES. WALK.') : 'HUSH. STAND STILL.'; }
    if (view?.hu?.ride) return 'E: GET OFF';
    return null;
  },
  camera(ws, p) {
    const go = (a, b, u) => ({ x: Math.round(a[0] + (b[0] - a[0]) * smooth(u)), y: Math.round(a[1] + (b[1] - a[1]) * smooth(u)) });
    if (p?.hu?.ride && ws.mom) { const m = ws.mom; turn += Math.sign(m.face - turn) * Math.min(0.02, Math.abs(m.face - turn)); return { x: Math.round((m.x + turn * 1110) / 4) * 4, y: Math.round((m.y - 90) / 4) * 4 }; }
    if (!p || !Q.inValley(p) && !p.hop) return null;
    const face = [M.MOM.x - 1290, M.MOM.y + 480], bite = [M.CORDS[0][1][0] + 120, M.CORDS[0][1][1] - 120];
    if (ws.meet) { const t = ws.meet.t; return t < 170 ? go([p.x, p.y], face, t / 50) : t < 290 ? go(face, bite, (t - 170) / 50) : go(bite, [M.CORDS[0][1][0] + 220, M.CORDS[0][1][1] - 170], (t - 290) / 20); }
    const w = ws.wake; if (w) { const t = w.t, up = w.lift ?? 0, a = [w.fx, w.fy - 60], mid = [M.MOM.x - 620, M.MOM.y + 460], far = [M.MOM.x + 420, M.MOM.y + 330], head = [M.MOM.x - 1230, M.MOM.y + 50 - up]; return t < 40 ? go(a, a, 0) : t < 150 ? go(a, face, (t - 40) / 40) : t < 206 ? go(face, mid, (t - 150) / 50) : t < 300 ? go(mid, far, (t - 206) / 84) : t < 480 ? go(far, head, (t - 300) / 56) : go(head, face, (t - 484) / 56); } // along the whole length of her as she lifts, and back to a head that is far up by then
    return null;
  },
};
export const artHush = art;
