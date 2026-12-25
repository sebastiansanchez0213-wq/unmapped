// Hush: how the land itself shows the way, and who is out there. The gold string and the light that runs along it, birds that
// know where to go, small scenes that show what to do, the animals of the east and the wild ones. Drawing only.

import * as K from './dots.js';
import * as M from '../sim/hushmap.js';
import { S, breath, gust, inHollow } from '../sim/hush.js';
import { SCREAM_V, SCREAM_R, KIND } from '../sim/hushwild.js';
import { SING_T, AT } from '../sim/husheast.js';
import { panX } from '../sim/hushriver.js';
import * as A from './hushfoes.js';
import * as B from './hushbeasts.js';
import * as P from './hushplants.js';

const { stamp, hash } = K, F = M.FOOT, R4 = v => Math.round(v / 4) * 4;
const inView = (x, y, cx, cy, m = 200) => x > cx - m && x < cx + 960 + m && y > cy - m && y < cy + 640 + m;
const white = new Map();
/** The same picture, all white: for the blink when something is hit. */
export const pale = pic => { let c = white.get(pic); if (!c) { c = Object.assign(document.createElement('canvas'), { width: pic.width, height: pic.height }); const k = c.getContext('2d'); k.drawImage(pic, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = '#fff4e8'; k.fillRect(0, 0, c.width, c.height); if (white.size > 90) white.clear(); white.set(pic, c); } return c; };

// ---- the gold string: it runs beside the trail all the way to the sleeper, and light runs along it to where you are needed
const has = (x, y) => M.TRAILS.find(l => l.some(p => p[0] === x && p[1] === y));
const LINE = [...has(2650, 7420).slice(0, 11), [6000, 2960], ...has(16160, 2560).slice(1), [13950, 7400], [14900, 8500], [13600, 9000], [13250, 8680], [12500, 8680], [11700, 8500], [10500, 8420], [9400, 8420], [8560, 8250]];
let way = null;
function route() {
  if (way) return way; const at = [0]; for (let i = 1; i < LINE.length; i++) at.push(at[i - 1] + Math.hypot(LINE[i][0] - LINE[i - 1][0], LINE[i][1] - LINE[i - 1][1]));
  const pos = s => { let i = 1; while (i < LINE.length - 1 && at[i] < s) i++; const u = Math.max(0, Math.min(1, (s - at[i - 1]) / (at[i] - at[i - 1] || 1))), a = LINE[i - 1], b = LINE[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, (b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
  const near = (x, y) => { let best = 0, d = 1e9; for (let i = 1; i < LINE.length; i++) { const a = LINE[i - 1], b = LINE[i], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))), e = Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y); if (e < d) { d = e; best = at[i - 1] + (at[i] - at[i - 1]) * t; } } return [best, d]; };
  const stakes = []; let side = 1; for (let s = 120; s < at[at.length - 1]; s += 196) { const [x, y, u, v] = pos(s); let ok = null; for (const k of [side, -side]) { const a = Math.round(x - v * 66 * k), b = Math.round(y + u * 66 * k); if (!M.blocked(a, b) && M.wet(a, b) > 20) { ok = [a, b, s, k]; break; } } if (ok) { side = ok[3]; stakes.push(ok); } }
  return (way = { pos, near, stakes, len: at[at.length - 1] });
}
export function thread(ctx, ws, cx, cy, p) {
  if (ws.won) return; const w = route(), beat = ws.beat, g = ws.goal, me = p ? w.near(p.x, p.y + F) : [0, 9999], to = g ? w.near(g[0], g[1])[0] : me[0], dir = Math.sign(to - me[0]) || 1, a = Math.min(me[0], to), b = Math.max(me[0], to), live = me[1] < 900 && !ws.fight && !ws.meet && !ws.wake;
  for (let i = 1; i < w.stakes.length; i++) {
    const p0 = w.stakes[i - 1], p1 = w.stakes[i], d = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]); if (d > 330 || (!inView(p0[0], p0[1], cx, cy, 60) && !inView(p1[0], p1[1], cx, cy, 60))) continue; const n = Math.ceil(d / 5), hum = live && p0[2] > a - 200 && p1[2] < b + 200;
    for (let k = 0; k <= n; k++) { const u = k / n, s = p0[2] + (p1[2] - p0[2]) * u, x = p0[0] + (p1[0] - p0[0]) * u, y = p0[1] + (p1[1] - p0[1]) * u - 44 + 4 * 15 * u * (1 - u), run = hum && ((((s * dir - beat * 6.4) % 330) + 330) % 330) < 70; ctx.fillStyle = run ? '#fff6c8' : hum ? '#e8b040' : '#a87c48'; const X = R4(x) - cx, Y = R4(y + (hum ? ((beat >> 1) + k) & 3 ? 0 : 1 : 0)) - cy; ctx.fillRect(X, Y, 4, 4); if (run) { ctx.fillStyle = '#ffd86a'; ctx.fillRect(X, Y - 4, 4, 4); ctx.fillRect(X, Y + 4, 4, 4); } }
  }
}
export const stakesIn = (cx, cy, put, ws) => { if (!ws.won) route().stakes.forEach(([x, y], i) => { if (inView(x, y, cx, cy, 60)) put(A.stake(i & 1), x, y, 8); }); };

// ---- foes
const POSE = {
  hark: (f, s) => ({ idle: f.go ? (s ? 'a' : 'b') : 'idle', nose: s ? 'a' : 'b', turn: 'turn', run: s ? 'a' : 'b', rear: 'rear', snap: 'snap', pant: 'pant' })[f.s] ?? 'idle',
  yowl: (f, s) => ({ idle: 'lie', wait: s ? 'a' : 'b', heed: 'a', howl: f.t > (f.first ? 26 : 8) ? 'howl1' : 'howl0', set: 'set', aim: 'set', charge: s ? 'run0' : 'run1', daze: 'pant', pant: 'pant' })[f.s],
  shrill: f => ({ idle: 'stand', swell: 'swell', scream: 'scream', gasp: 'gasp' })[f.s], mum: (f, s) => ({ idle: 'lie', creep: s ? 'a' : 'b', lift: 'lift', clap: 'clap' })[f.s],
  nest: f => (f.s === 'open' ? 1 : 0), midge: (f, s, b) => (b >> 1) & 1, mock: (f, s) => ({ idle: 'idle', play: f.go || f.back > 0 ? (s ? 'a' : 'b') : 'idle', raise: 'raise', claw: 'claw' })[f.s],
  tick: (f, s) => ({ idle: 'idle', click: f.t < 14 ? 'click' : 'idle', walk: s ? 'a' : 'b', crouch: 'crouch', leap: 'leap', raise: 'click', pant: 'pant' })[f.s],
  muffle: (f, s) => ({ sit: 'sit', look: f.go ? (s ? 'a' : 'b') : 'sit', swell: 'swell', leap: 'leap', draw: 'draw', flat: 'flat', done: 'done' })[f.s],
  clapper: (f, s, b) => ({ graze: 'stand', turn: 'stand', toll: 'toll', swing: (b >> 2) & 1 ? 'sway0' : 'sway1', rush: s ? 'run0' : 'run1', rung: 'rung', done: 'done' })[f.s],
};
const WIDE = { hark: 96, yowl: 72, shrill: 60, mum: 90, nest: 90, midge: 18, mock: 60, tick: 84, muffle: 190, clapper: 190 };
/** What lies on the ground under them: where they are about to land, run or ring. */
export function marks(ctx, ws, cx, cy, T) {
  const beat = ws.beat, red = (beat >> 2) & 1 ? '#ff9ab0' : '#ff6a8c', dash = (f, len, w) => { ctx.fillStyle = red; for (let r = 40; r < len; r += 32) for (const s of [-w, w]) ctx.fillRect(R4(f.x + f.dx * r - f.dy * s) - cx - 4, R4(f.y + f.dy * r + f.dx * s) - cy - 4, 8, 8); };
  for (const f of [...Object.values(ws.foes ?? {}), ...Object.values(ws.minis ?? {})]) { if (!inView(f.x, f.y, cx, cy, 500)) continue;
    if (f.k === 'hark' && f.s === 'rear') stamp(ctx, T.mark(13, red), f.x + f.face * 62, f.y + 40, cx, cy); if (f.k === 'yowl' && (f.s === 'aim' || f.s === 'charge')) dash(f, 420, 18); if (['mum', 'mock', 'tick'].includes(f.k) && ['lift', 'raise'].includes(f.s)) stamp(ctx, T.mark(f.k === 'mum' ? 22 : 20, red), f.x, f.y + 62, cx, cy); if (f.k === 'tick' && ['crouch', 'leap'].includes(f.s)) stamp(ctx, T.mark(13, red), f.tx, f.ty + 40, cx, cy);
    if (f.k === 'tick' && f.s === 'click') T.ring(ctx, cx, cy, f.x, f.y, Math.max(12, f.t * 7), '#c0d8ff', 5, 0.9); if (f.k === 'muffle' && ((f.s === 'swell' && f.tx !== undefined) || f.s === 'leap')) stamp(ctx, T.mark(29, red), f.tx, f.ty + 92, cx, cy); if (f.k === 'clapper' && f.s === 'toll') dash(f, 700, 40); if (f.k === 'clapper' && f.s === 'swing') T.ring(ctx, cx, cy, f.x, f.y, 178, red, 4, 0.9); }
  for (const s of ws.screams ?? []) for (let n = 0; n < 3; n++) { const r = (beat - s.b - n * 20) * SCREAM_V; if (r > 0 && r < SCREAM_R) { T.ring(ctx, cx, cy, s.x, s.y, Math.max(12, r), '#ff8cac', 9, 1, 8, 5); T.ring(ctx, cx, cy, s.x, s.y, Math.max(8, r - 14), '#ffe0e8', 3, 0.7, 4, 6); } }
}
function foesIn(ctx, ws, cx, cy, T) {
  const beat = ws.beat, s = (beat >> 2) & 1; for (const f of [...Object.values(ws.foes ?? {}), ...Object.values(ws.minis ?? {})]) {
    if (!inView(f.x, f.y, cx, cy, 240) || (f.k === 'muffle' && f.done && f.t > 5000)) continue; const big = !!KIND[f.k].boss, d = big ? 4 : 3, slow = (beat >> (big ? 3 : 2)) & 1, pic = f.k === 'clapper' ? A.clapper(POSE.clapper(f, slow, beat), beat - (f.rang ?? -99) < 9 ? 1 : 0) : A[f.k](POSE[f.k](f, f.s === 'run' || f.s === 'charge' || f.s === 'rush' ? s : slow, beat)), wob = f.held > 0 ? ((beat >> 1) & 1) * 4 : ['swell', 'toll'].includes(f.s) && s ? 4 : 0;
    T.add(f.y + (f.z > 60 ? 30 : 0), () => { T.shade(ctx, f.x, f.y, WIDE[f.k] * (f.z > 0 && big ? 0.7 : 1), cx, cy); stamp(ctx, f.hurt > 6 ? pale(pic) : pic, f.x + wob, f.y + d * 2 - (f.z ?? 0) - (f.k === 'midge' ? 0 : 0), cx, cy, d, f.face > 0); if (beat - (f.clang ?? -99) < 8) { ctx.fillStyle = '#fff6c8'; for (const [q, r] of [[-1, 0], [0, -14], [1, 4]]) ctx.fillRect(R4(f.x + f.face * 50 + q * 14) - cx, R4(f.y - 40 + r) - cy, 8, 8); } if (f.s === 'daze' || (f.s === 'pant' && f.k !== 'yowl')) { ctx.fillStyle = '#cdb8e8'; for (let i = 0; i < 3; i++) { const a = beat * 0.12 + i * 2.1; ctx.fillRect(R4(f.x + Math.cos(a) * 30) - cx, R4(f.y - 62 + Math.sin(a) * 8) - cy, 8, 4); } } });
  }
  for (const o of ws.fell ?? []) { const t = beat - o.b; if (t < 46 && inView(o.x, o.y, cx, cy)) T.add(o.y, () => { const n = KIND[o.k].boss ? 26 : 12; for (let i = 0; i < n; i++) { const a = hash(i, 3, 301) * 6.28, r = t * (1 + hash(i, 4, 301) * 2.4); stamp(ctx, A.fluff(i & 1), o.x + Math.cos(a) * r, o.y - 20 - o.z + Math.sin(a) * r * 0.6 - t * 0.4, cx, cy, t > 26 ? 2 : 3); } }); }
  for (const o of ws.puffs ?? []) T.add(o.y, () => { T.shade(ctx, o.x, o.y, 40, cx, cy); stamp(ctx, A.fluff((beat >> 3) & 1), o.x, o.y + 4 - ((beat >> 2) & 1) * 4, cx, cy, 5); });
  for (const o of ws.berries ?? []) T.add(o.y, () => { T.shade(ctx, o.x, o.y, 24, cx, cy); stamp(ctx, A.berry(), o.x, o.y + 4 - ((beat >> 4) & 1) * 4, cx, cy, 3); });
}

// ---- the east
function eastIn(ctx, ws, cx, cy, T) {
  const beat = ws.beat, { put, add, shade } = T, g = ws.glass, G = ws.great, lit = g.sing.reduce((s, b, i) => s | (beat - b < SING_T ? 1 << i : 0), 0);
  M.TALLS.forEach(([x, y], i) => { if (!inView(x, y, cx, cy, 460)) return; const on = beat - g.sing[i] < SING_T, fresh = beat - g.sing[i] < 60; put(A.tall(i, on ? 1 : 0, on ? ((beat >> 1) + i) % 3 - 1 : 0), x, y); if (on && beat % 26 < 2 && !fresh) T.spark(x, y - 380, i); if (on) add(y + 1, () => T.ring(ctx, cx, cy, x, y, 34 + (beat % 26) * 2.4, ['#a4e4e8', '#f4c0e0', '#c8f0b0'][i], 3, 0.8, 4)); if (i === 0 && beat - (ws.perch ?? -999) < 170) add(y + 1, () => stamp(ctx, A.mote(beat - ws.perch < 12 ? 1 : 0), x, y - 328 - Math.max(0, 12 - beat + ws.perch) * 8, cx, cy, 3)); });
  const sl = (o, big) => { if (!inView(o.x, o.y, cx, cy, 460)) return; const walk = o.go, s = (beat >> (big ? 4 : 3)) & 1, asleep = o.s === 'sleep' || o.s === 'rest' || o.s === 'home', pose = walk ? (s ? 'a' : 'b') : asleep ? 'sleep' : 'a', shake = o.s === 'up' && (beat >> 1) & 1 ? 4 : 0; add(o.y, () => { shade(ctx, o.x, o.y, big ? 560 : 170, cx, cy); stamp(ctx, A.sleeper(big, pose, o === g ? lit : g.s === 'after' || G.s !== 'sleep' ? 7 : 0), o.x + shake, o.y + 8, cx, cy, 4, o.face > 0); if (asleep && !lit) for (let k = 0; k <= (beat >> 4) % 3; k++) { ctx.fillStyle = '#e8dcf0'; const X = R4(o.x) - cx - (big ? 250 : 96) - k * 20, Y = R4(o.y) - cy - 60 - k * 26; ctx.fillRect(X, Y, 16, 4); ctx.fillRect(X + 8, Y + 4, 4, 4); ctx.fillRect(X + 4, Y + 8, 4, 4); ctx.fillRect(X, Y + 12, 16, 4); } }); };
  sl(g, 0); sl(G, 1);
  if (inView(M.MUFFLE.x, M.MUFFLE.y, cx, cy, 460)) { const t = beat - ws.feltAt, open = ws.step > S.MUTE; if (!open || t < 90) for (let r = 0; r < 6; r++) for (let q = 0; q < 5; q++) { const x = M.MUFFLE.x0 + 50 + q * 118 + (r % 2) * 50, y = M.MUFFLE.y0 + 44 + r * 50, sink = open ? Math.min(150, t * (1 + hash(q, r, 302) * 2)) : 0; if (sink < 120) put(A.wad((r * 3 + q) % 4), x + (open ? (q - 2) * t * 0.7 : 0), y + sink * 0.4, 8 + sink * 0.5); } }
  if (inView(M.ROOT.x1, M.ROOT.y1, cx, cy, 460)) { const t = beat - ws.rootAt; for (let r = 0; r < 7; r++) for (let q = 0; q < 3; q++) { const x = M.ROOT.x0 + 60 + q * 150 + (r % 2) * 60, y = M.ROOT.y0 + 50 + r * 56; if (!ws.root) put(P.plant(r % 3 === 2 ? 'thorn' : 'knot', (r + q) % 4, 'violet'), x, y); else if (t < 40) put(P.plant('knot', (r + q) % 4, 'violet'), x - t * (6 + q * 2), y, 8 - t * 6 + t * t * 0.2); else if ((r === 0 || r === 6) && q < 3) put(P.stubs((r + q) % 4), x, y); } }
  M.TRUNKS.forEach(([x, y], i) => { if (!inView(x, y, cx, cy, 260)) return; const t = beat - (ws.thump?.[0] === i ? ws.thump[1] : -99), tap = i === 0 ? beat - (ws.tap ?? -99) : 99, hit = t < 6 || tap < 5; put(A.log(i, hit ? 1 : 0), x, y); if (i === 0 && ws.step === S.VIOLET && ws.thuds.at < 0) add(y + 1, () => { stamp(ctx, A.knocker(tap < 5 ? 1 : 0), x + 14, y - 92 + (hit ? 4 : 0), cx, cy, 3); }); if (i === 0 && ws.step === S.VIOLET && ws.thuds.at < 0) { const k = beat % 230, hop = k < 86 && k % 20 < 9; add(y + 60, () => { shade(ctx, x - 150, y + 60, 110, cx, cy); stamp(ctx, A.thud(2, hop ? 'hop' : 'stand'), x - 150, y + 66 - (hop ? 9 : 0), cx, cy, 3, true); }); } // the smallest one has found a beat
    const k = ws.knocks; if (k && k.i === i && k.b.length && beat - k.b.at(-1) < 80) add(y + 2, () => { for (let n = 0; n < 4; n++) { ctx.fillStyle = n < k.b.length ? '#ffe08a' : '#4c3458'; ctx.fillRect(R4(x) - cx - 44 + n * 24, R4(y) - cy - 142, 16, 16); ctx.fillStyle = n < k.b.length ? '#fff8dc' : '#7c5c88'; ctx.fillRect(R4(x) - cx - 44 + n * 24, R4(y) - cy - 142, 16, 4); } }); });
  const h = ws.thuds; if (inView(h.x, h.y, cx, cy, 420)) [[0, 0], [-120, 56], [110, 62], [18, 122]].forEach(([a, b], k) => { const x = h.x - a * (h.go ? 1 : 1.3) * (h.face || 1), y = h.y + b, jump = h.s === 'dance' && (beat + k * 5) % 40 < 14, pose = jump ? 'hop' : h.go ? ((beat >> (h.go > 1 ? 2 : 3)) + k & 1 ? 'a' : 'b') : 'stand'; add(y, () => { shade(ctx, x, y, 160, cx, cy); stamp(ctx, A.thud(k, pose), x, y + 8 - (jump ? 12 : 0), cx, cy, 4, h.face > 0); }); });
  M.RASPS.forEach(([x, y], i) => { if (!inView(x, y, cx, cy, 260)) return; const f = (beat >> 2) & 1; put(A.rasp(f), x, y, 6, 3); if (beat % 3 === 0 || true) add(y - 1, () => { for (let n = 0; n < 3; n++) T.ring(ctx, cx, cy, x, y, 40 + ((beat * 3 + n * 60) % 180), '#ffe0a0', 2, 0.34, 4); }); });
  M.MIMICS.forEach(([x, y], i) => { if (!inView(x, y, cx, cy, 200)) return; const m = ws.mimics[i]; put(A.mimic(m ? (beat - (m.said ?? -99) < 24 ? 2 : m.t > 0 ? 1 : 0) : 0), x, y, 6, 3, (m?.face ?? -1) > 0); });
  M.RESTS.forEach(([x, y], i) => { if (!inView(x, y, cx, cy, 200)) return; put(A.spout((beat >> 3) % 3), x, y, 8); add(y - 2, () => T.ring(ctx, cx, cy, x, y, 60 + (beat % 60) * 1.4, '#8ceee0', 3, 0.5, 4)); const drink = (beat + i * 90) % 400 < 230; if (!ws.fight) { add(y + 14, () => { shade(ctx, x + 84, y + 14, 60, cx, cy); stamp(ctx, B.tuftling(i & 3, drink ? 'graze' : 'up'), x + 84, y + 20, cx, cy, 3); }); } });
  for (const f of ws.flocks) { if (!inView(f.x, f.y, cx, cy, 420)) continue; for (let i = 0; i < 9; i++) { const a = i * 0.698, r = 34 + (i % 3) * 24, up = f.z, x = f.x + Math.cos(a + up * beat * 0.03) * r * (1 + up * 1.6), y = f.y + Math.sin(a + up * beat * 0.03) * r * 0.6 * (1 + up); add(y + up * 200, () => { if (up < 1) shade(ctx, x, y, 22, cx, cy); stamp(ctx, A.mote(up > 0 ? 1 + ((beat >> 2) + i & 1) : 0), x, y + 4 - up * (150 + (i % 4) * 26) - (up ? 0 : (beat + i * 31) % 150 < 6 ? 6 : 0), cx, cy, 3, Math.cos(a) > 0); }); } }
  M.STANDS.forEach(([x, y], i) => { const c = ws.minis.clapper; put(A.stand(i, c.stone === i && beat - (c.rang ?? -99) < 40 && (beat >> 2) & 1 ? 1 : 0), x, y); });
  if (inView(M.PRICK.x, M.PRICK.y, cx, cy, 420)) { const k = ws.prick, off = k.s === 'off' ? k.t : 0; if (off < 120) for (let i = 0; i < 26; i++) { const x = M.PRICK.x0 + 30 + (i % 4) * 78 + ((i >> 2) % 2) * 34, y = M.PRICK.y0 + 40 + (i >> 2) * 86, r = off * 5; add(y, () => stamp(ctx, A.prickle(i % 3, off || (beat + i * 13) % 200 < 8 ? 1 : 0), x + (i % 4 < 2 ? -1 : 1) * r + (off ? ((beat >> 1) & 1) * 3 : 0), y + 6 + (i % 3 - 1) * r * 0.5, cx, cy, 3, i % 2 === 0)); } }
}

// ---- small scenes: somebody else does it, right in front of you
function scenes(ctx, ws, cx, cy, T, viewer) {
  const beat = ws.beat, { add, shade } = T, put = (pic, x, y, z = 0, flip = false, d = 3) => add(y, () => { shade(ctx, x, y, pic.width * 1.6, cx, cy); stamp(ctx, pic, x, y + 6 - z, cx, cy, d, flip); }), hop = (t, n, h = 30) => { const u = (t % n) / n; return 4 * h * u * (1 - u); };
  if (ws.step === S.CUB && ws.cub.n === 0 && inView(2560, 7560, cx, cy)) { // one that hops about scares the ears away; one that stops brings them out
    const t = beat % 380, still = t > 120, x = 2470, y = 7590; put(B.hopper(!still && t % 24 < 12 ? 1 : 0), x + (still ? 0 : Math.sin(t * 0.13) * 12), y, still ? 0 : hop(t, 24, 26), true); if (!still && t % 24 < 14) add(y - 1, () => { T.ring(ctx, cx, cy, x, y, 20 + (t % 24) * 7, '#ffffff', 4, 0.8, 4); T.ring(ctx, cx, cy, x, y, 26 + (t % 24) * 7, '#ff5a6c', 3, 0.9, 4); });
    for (const [q, r, v] of [[-26, 2, 0], [28, 0, 2]]) add(y - 14 + r, () => stamp(ctx, P.plant('spade', v, 'meadow'), 2620 + q, y - 14 + r + P.FOOT_AT, cx, cy)); if (t > 170) { const out = Math.min(1, (t - 170) / 60); add(y - 15, () => stamp(ctx, B.peek(t % 60 < 18 ? 1 : 0), 2620 - (t > 260 ? Math.min(70, (t - 260) * 1.2) : 0), y - 34 - out * 8 + (t > 260 ? 14 : 0), cx, cy, 3)); } if (still && t > 260) put(B.tuftling(2, t < 318 ? ((beat >> 3) & 1 ? 'a' : 'b') : 'up'), 2560, y + 4);
  }
  if (ws.step === S.FRUIT) { const n = ws.necks[1]; if (n && inView(n.x, n.y, cx, cy)) put(B.tuftling(0, n.go ? ((beat >> 3) & 1 ? 'a' : 'b') : (beat % 260 < 60 ? 'up' : 'graze')), n.x + n.face * 40, n.y + 62, 0, n.face > 0); } // it walks beside one, and nothing happens to it
  if (ws.step === S.RIVER && inView(5350, 2960, cx, cy, 400)) { const t = beat % 540, l = Math.floor(t / 80) - 1, k = t % 80, spot = q => { if (q < 0) return [4850, 2925]; if (q > 4) return [5870, 2925]; let best = null, d = 1e9; for (const o of ws.pans) if (o.l === q && o.s !== 'down') { const e = Math.abs(o.y - 2925); if (e < d) { d = e; best = o; } } return best ? [panX(best), best.y - 14] : null; }, a = spot(l), b = spot(l + 1); if (a && b) { const u = k < 58 ? 0 : (k - 58) / 22, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u; add(y + 20, () => stamp(ctx, B.hopper(u ? 1 : 0), x, y - 8 - 4 * 34 * u * (1 - u), cx, cy, 3, true)); } }
  if (ws.step === S.VALLEY && inView(11900, 8560, cx, cy, 500)) { const b = breath(ws), k = Math.floor(beat / 288), u = (k * 176 + Math.min(176, beat % 288)) * 1.4 % 1500; for (let i = 0; i < 4; i++) put(B.tuftling(i, b.loud ? ((beat >> 3) + i & 1 ? 'a' : 'b') : 'up'), 12450 - u + i * 56, 8560 + (i % 2) * 26 - Math.min(90, u * 0.1)); } // they walk while she breathes, and stop when she stops
  // what the little places are for
  M.SPRINGS.forEach(([x, y], i) => { if (!inView(x, y, cx, cy) || (viewer && Math.hypot(viewer.x - x, viewer.y + F - y) < 60)) return; const t = (beat + i * 77) % 300, up = t > 60 && t < 130, u = up ? (t - 60) / 70 : 0, back = t >= 130 ? Math.min(1, (t - 130) / 120) : 0, X = t <= 60 ? x - 90 + t * 1.5 : up ? x + u * 100 : x + 100 - back * 190, z = up ? 4 * 150 * u * (1 - u) : hop(t, 20, 14); put(B.hopper(z > 6 ? 1 : 0), X, y + 4 + (t >= 130 ? Math.sin(back * 3.14) * 40 : 0), z, t < 130); });
  if (inView(M.CHIMES[0], M.CHIMES[1], cx, cy) && !(viewer && Math.hypot(viewer.x - M.CHIMES[0], viewer.y - M.CHIMES[1]) < 230)) { const n = Math.floor(beat / 50) % 5, a = -Math.PI / 2 + n * Math.PI * 0.4, x = M.CHIMES[0] + Math.cos(a) * M.CHIME_R * 1.2, y = M.CHIMES[1] + Math.sin(a) * M.CHIME_R * 0.8, k = beat % 50; put(A.knocker(k > 34 && k < 42 ? 1 : 0), x + 46, y + 2, k < 10 ? 16 : 0); if (k > 34) add(y - 1, () => T.ring(ctx, cx, cy, x, y, 14 + (k - 34) * 5, '#c8f0ff', 3, 0.8, 4)); }
}

/** If you stand about, a flock goes over you, to where the story is. */
function guides(ctx, ws, cx, cy, T, p) {
  const g = ws.goal; if (!g || !p || ws.won || ws.fight || inHollow(p) || (p.hu?.still ?? 0) < 170) return; const dx = g[0] - p.x, dy = g[1] - p.y - F, d = Math.hypot(dx, dy); if (d < 420) return; const t = (p.hu.still - 170) % 420, a = t * 5.2 - 620; if (a > 760) return;
  for (let i = 0; i < 7; i++) { const s = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 34, b = a - Math.abs(s) * 0.8, x = p.x + dx / d * b - dy / d * s, y = p.y + dy / d * b + dx / d * s; T.add(1e5, () => { ctx.globalAlpha = 0.25; T.shade(ctx, x, y + 90, 26, cx, cy); ctx.globalAlpha = 1; stamp(ctx, A.mote(1 + ((ws.beat >> 2) + i & 1)), x, y - 60, cx, cy, 3, dx > 0); }); }
}
export function showIn(ctx, ws, cx, cy, T, viewer) { stakesIn(cx, cy, T.put, ws); eastIn(ctx, ws, cx, cy, T); foesIn(ctx, ws, cx, cy, T); scenes(ctx, ws, cx, cy, T, viewer); guides(ctx, ws, cx, cy, T, viewer); }

// ---- the air: wind on the highland, dusk under the plum trees, dust over the flat
const air = { violet: 0, mute: 0, high: 0 };
export function airOver(ctx, ws, cx, cy, p) {
  const c = M.country(p.x, p.y + F), beat = ws.beat; for (const k of Object.keys(air)) air[k] += ((c === k ? 1 : 0) - air[k]) * 0.05;
  if (air.violet > 0.03) { ctx.fillStyle = `rgba(26,6,48,${(Math.round(air.violet * 8) / 8 * 0.24).toFixed(2)})`; ctx.fillRect(0, 0, 960, 640); ctx.globalAlpha = air.violet * 0.8; for (let i = 0; i < 16; i++) { const x = ((hash(i, 1, 303) * 1200 + beat * 0.3 - cx * 1.05) % 1040 + 1040) % 1040 - 40, y = ((hash(i, 2, 303) * 900 + beat * 0.42 - cy * 1.05) % 720 + 720) % 720 - 40; ctx.fillStyle = i % 3 ? '#e8a8f0' : '#a4f0e0'; if ((beat + i * 17) % 90 < 66) ctx.fillRect(R4(x), R4(y), 4, 4); } ctx.globalAlpha = 1; }
  if (air.mute > 0.03) { ctx.fillStyle = `rgba(236,214,190,${(Math.round(air.mute * 6) / 6 * 0.1).toFixed(2)})`; ctx.fillRect(0, 0, 960, 640); ctx.fillStyle = '#fff4e0'; ctx.globalAlpha = air.mute * 0.7; for (let i = 0; i < 22; i++) ctx.fillRect(R4(((hash(i, 1, 304) * 1000 + beat * 0.2 - cx) % 960 + 960) % 960), R4(((hash(i, 2, 304) * 700 + beat * 0.5 - cy) % 640 + 640) % 640), 4, 4); ctx.globalAlpha = 1; }
  if (air.high > 0.05) { const w = gust(ws), k = w.on ? Math.min(1, w.k / 14, (120 - w.k) / 14) : w.soon ? 0.25 : 0; if (k > 0.02) { for (let i = 0; i < 46; i++) { const y = hash(i, 1, 305) * 640, v = 13 + hash(i, 2, 305) * 9, x = ((hash(i, 3, 305) * 1200 + beat * v) % 1200) - 160, l = 40 + Math.floor(hash(i, 4, 305) * 22) * 4; ctx.globalAlpha = k * air.high * (i % 3 ? 0.6 : 0.95); ctx.fillStyle = i % 4 ? '#f0e8ff' : '#c8b8e8'; ctx.fillRect(R4(x), R4(y + Math.sin((x + i * 90) * 0.01) * 14), l, 4); } for (let i = 0; i < 26; i++) { const v = 10 + hash(i, 5, 305) * 7, x = ((hash(i, 6, 305) * 1100 + beat * v) % 1100) - 60, y = hash(i, 7, 305) * 640 + Math.sin(beat * 0.13 + i * 2) * 22, up = (beat >> 2) + i & 1; ctx.globalAlpha = Math.min(1, k * 1.4) * air.high; ctx.fillStyle = ['#f0b84c', '#4cb8a4', '#c08ce0', '#e88c64'][i & 3]; ctx.fillRect(R4(x), R4(y), up ? 12 : 8, up ? 4 : 8); ctx.fillStyle = '#2c1440'; ctx.fillRect(R4(x) - 4, R4(y) + 4, 4, 4); } ctx.globalAlpha = 1; } }
}
/** The tick gives itself away each time it clicks, however dark it is; and where it will land is always shown. */
export function overDark(ctx, ws, cx, cy, T) {
  const beat = ws.beat; for (const f of Object.values(ws.foes ?? {})) { if (!inView(f.x, f.y, cx, cy)) continue; const seen = f.s === 'click' ? Math.max(0.25, 1 - f.t / 50) : ['crouch', 'leap', 'raise', 'pant'].includes(f.s) || f.hurt > 0 ? 1 : 0.25; ctx.globalAlpha = seen; const pic = A[f.k](POSE[f.k](f, (beat >> 3) & 1, beat)); stamp(ctx, f.hurt > 6 ? pale(pic) : pic, f.x, f.y + 6 - (f.z ?? 0), cx, cy, 3, f.face > 0); ctx.globalAlpha = 1; }
  for (const f of Object.values(ws.foes ?? {})) { if (f.k !== 'tick') continue; if (f.s === 'click') T.ring(ctx, cx, cy, f.x, f.y, Math.max(12, f.t * 7), '#e0ecff', 5, 0.9); if (['crouch', 'leap'].includes(f.s)) stamp(ctx, T.mark(13, (beat >> 2) & 1 ? '#ff9ab0' : '#ff6a8c'), f.tx, f.ty + 40, cx, cy); }
}
export { AT };
