// Hush: what the story looks and sounds like. The crash, the radio and its tune, the four parts, and IT. Drawing and sound only.

import * as K from './dots.js';
import * as M from '../sim/hushmap.js';
import * as T from '../sim/hushtale.js';
import { S, hush } from '../sim/hush.js';
import { gap, drawGap, drain } from './gapart.js';
import { sfx, voiced } from './audio.js';

const { picture, stamp, hash, rect, poly, line } = K, F = M.FOOT, INK = '#1a0c28', R4 = v => Math.round(v / 4) * 4;
const kept = (n, w, h, f) => picture(`hush tale ${n}`, w, h, () => { K.rough(0); f(w >> 1, h - 3); });
const inView = (x, y, cx, cy, m = 200) => x > cx - m && x < cx + 960 + m && y > cy - m && y < cy + 640 + m;

// ---- pictures
export const radio = on => kept(`radio ${on}`, 16, 16, (x, b) => { line(x + 4, b - 7, x + 7, b - 13, '#c8b8d0'); rect(x - 6, b - 7, 12, 8, INK); rect(x - 5, b - 7, 10, 6, '#c8784c'); rect(x - 5, b - 7, 10, 1, '#f0a868'); rect(x - 4, b - 5, 4, 3, on ? '#ffe08a' : '#5a3444'); rect(x + 1, b - 5, 2, 1, '#5a3444'); rect(x + 1, b - 3, 3, 1, '#5a3444'); });
const STEEL = '#b8c4d4', DARK = '#5c6884', RED = '#d85848';
export const partPic = k => kept(`part ${k}`, 24, 22, (x, b) => {
  if (k === 0) { poly([[x - 8, b], [x - 3, b - 15], [x + 3, b - 16], [x + 8, b]], STEEL); rect(x - 7, b - 3, 14, 2, RED); rect(x - 2, b - 14, 4, 2, RED); } // a fin
  if (k === 1) { rect(x - 7, b - 11, 14, 11, DARK); rect(x - 6, b - 11, 12, 9, STEEL); rect(x - 4, b - 15, 4, 4, DARK); rect(x + 6, b - 7, 4, 4, RED); rect(x - 3, b - 8, 5, 4, INK); } // a pump
  if (k === 2) { for (let i = 0; i < 5; i++) { rect(x - 7, b - 3 - i * 3, 14, 2, i % 2 ? '#e8a04c' : '#b8683c'); rect(x - 7, b - 3 - i * 3, 14, 1, '#ffd08a'); } rect(x - 2, b - 18, 4, 18, STEEL); rect(x - 2, b - 18, 1, 18, DARK); } // a coil
  if (k === 3) { poly([[x - 10, b - 14], [x - 4, b - 10], [x + 7, b - 9], [x + 7, b - 5], [x - 4, b - 4], [x - 10, b]], '#e8b04c'); rect(x - 10, b - 14, 2, 14, '#fff0b0'); rect(x + 7, b - 10, 3, 6, RED); } // the horn
});
// ---- sounds: the radio is thin and near, an animal is soft, IT is very low
const PITCH = [523.3, 587.3, 659.3, 698.5, 784, 880];
function note(kind, i, volume) {
  const f0 = PITCH[i] * (kind === 'low' ? 0.125 : kind === 'horn' ? 0.42 : 1), long = kind === 'low' ? 1.5 : kind === 'soft' ? 0.9 : kind === 'horn' ? 0.55 : 0.42;
  voiced(`hush ${kind} ${i}`, rate => {
    const n = Math.floor(rate * long), a = new Float32Array(n);
    for (let k = 0; k < n; k++) {
      const s = k / rate, in_ = Math.min(1, s / (kind === 'low' ? 0.16 : 0.02)), out = Math.min(1, (long - s) / (long * 0.5)), p = 6.283 * f0 * s;
      const v = kind === 'radio' ? Math.tanh(1.6 * Math.sin(p)) * 0.55 + 0.16 * Math.sin(p * 3) + (hash(k >> 2, i, 9) - 0.5) * 0.05 : kind === 'low' ? Math.sin(p) * 0.6 + Math.sin(p * 2) * 0.42 + Math.sin(p * 3) * 0.2 : kind === 'horn' ? Math.tanh(2 * Math.sin(p)) * 0.5 + Math.sin(p * 1.5) * 0.2 : Math.sin(p + 0.12 * Math.sin(32 * s)) * 0.7 + Math.sin(p * 2) * 0.12;
      a[k] = v * in_ * out * 0.5;
    }
    return a;
  }, volume);
}
/** One of the story's own sounds, v how near (0 to 1). True when it was one. */
export function taleSound(s, v) {
  if (s.k === 'note') note('soft', T.TUNE[(s.n ?? 0) * 2 + 1], 34 * v); else if (s.k === 'low') note('low', T.TUNE[s.n ?? 0], 46 * Math.max(0.6, v)); else if (s.k === 'horn') note('horn', 3, 15 * v); else if (s.k === 'part') sfx(['slam', 'crumble', 'glass', 'horn'][T.PART.findIndex(([x, y]) => Math.abs(x - s.x) < 9 && Math.abs(y - s.y) < 9)] ?? 'slam', 0.8);
  else if (s.k === 'tread') sfx('rumble', 0.5 * v); else if (s.k === 'grab') sfx('launch', 0.5); else return false;
  return true;
}
const play = { b: -1, i: -1, at: -99, near: 0, face: 0, miss: false };
/** The tune, a note at a time: louder when the part is near and you face the right way. */
export function radioTick(ws, p) {
  if (!p || ws.beat === play.b) return; play.b = ws.beat; if (ws.beat < play.at) play.at = -99;
  let i = -1; if (ws.song > 0) { if (ws.song % T.STEP_T === 1) i = Math.floor(ws.song / T.STEP_T); } else if (!ws.won && !ws.finale && ws.step !== S.RUN) { const c = ws.beat % (T.STEP_T * 8 + T.REST_T); if (c % T.STEP_T === 0) i = c / T.STEP_T; }
  if (i < 0 || i > 7) return;
  const lies = !ws.radio, w = lies ? { near: Math.max(0, 1 - Math.hypot(p.x - T.RADIO[0], p.y - T.RADIO[1]) / 1000), face: 1 } : ws.song > 0 ? { near: 1, face: 1 } : T.signal(ws, p, hush.next(ws, p)), q = T.noteAt(i);
  Object.assign(play, { i, at: ws.beat, near: w.near, face: w.face, miss: q >= 0 && !ws.notes[q] }); if (!play.miss && w.near > 0) note('radio', T.TUNE[i], ws.song > 0 ? 30 : (5 + 19 * w.near) * (0.35 + 0.65 * w.face));
}

// ---- on the ground
/** Where the ship came down: a burnt furrow. */
export function under(ctx, ws, cx, cy) {
  if (!inView(1900, 7740, cx, cy, 700)) return; const n = 40;
  for (let i = 0; i < n; i++) { const x = 1500 + i * 15 + hash(i, 1, 71) * 8, y = 7690 + Math.sin(i * 0.3) * 8 + (hash(i, 2, 71) - 0.5) * 26, w = 12 + Math.floor(hash(i, 3, 71) * 6) * 4; ctx.fillStyle = i % 3 ? '#4c3664' : '#38264c'; ctx.fillRect(R4(x) - cx, R4(y) - cy, w, i % 2 ? 8 : 12); if (i % 4 === 0) { ctx.fillStyle = '#7c6494'; ctx.fillRect(R4(x) - cx, R4(y) - cy - 8, 16, 8); } }
}
const FROM = [[M.FRUIT_TREES[3][0], M.FRUIT_TREES[3][1], 150], [...T.PART[1], 0], [M.TRUNKS[1][0] + 10, M.TRUNKS[1][1], 104], [M.TALLS[1][0], M.TALLS[1][1], 250]];
export function taleIn(ctx, ws, cx, cy, t, viewer, players) {
  const beat = ws.beat, { add, shade, ring } = t, since = beat - play.at;
  radioTick(ws, viewer);
  const waves = (x, y) => { if (since > 20 || !(play.near > 0)) return; if (play.miss) return ring(ctx, cx, cy, x, y, 16, '#7c6c98', 2, 0.6, 4, 6); const n = 1 + Math.floor(play.near * 2.9); for (let k = 0; k < n; k++) ring(ctx, cx, cy, x, y, 18 + k * 13 + since * 1.4, play.face > 0.7 ? '#ffe08a' : '#a898c8', play.face > 0.7 ? 5 : 3, 0.3 + 0.65 * play.face, 4, 5); };
  const placed = !ws.radio || ws.song > 0 || ws.finale || ws.won;
  if (inView(...T.RADIO, cx, cy)) {
    const [x, y] = T.RADIO; if (placed) add(y, () => { shade(ctx, x, y, 48, cx, cy); stamp(ctx, radio(since < 14 && !play.miss ? 1 : 0), x, y + 8, cx, cy, 4); if (!ws.won && !ws.finale) waves(x, y - 18); });
    if (T.canPlay(ws, viewer ?? {}) || ws.song > 0) add(y + 30, () => { for (let i = 0; i < 8; i++) { ctx.fillStyle = INK; ctx.fillRect(R4(x) - cx - 66 + i * 16, R4(y) - cy - 92, 14, 14); ctx.fillStyle = i < Math.floor((ws.song ?? 0) / T.STEP_T) ? '#ffe08a' : '#6a5488'; ctx.fillRect(R4(x) - cx - 64 + i * 16, R4(y) - cy - 90, 10, 10); } });
    if (!ws.won) add(y - 90, () => { for (let i = 0; i < 5; i++) { const s = (beat + i * 30) % 150; ctx.globalAlpha = s < 90 ? 0.5 : 0.25; ctx.fillStyle = '#8c80a4'; const w = 12 + (s >> 4) * 4; ctx.fillRect(R4(2340 + Math.sin(s * 0.05 + i) * 10) - cx, R4(7620 - s * 1.1) - cy, w, w - 4); } ctx.globalAlpha = 1; });
  }
  if (!placed) for (const p of players) { if (p.hu?.out > 0 || p.hu?.ride || p.hover?.on || p.bot) continue; const [dx, dy, over] = { left: [-18, 0, 1], right: [18, 0, 1], up: [14, 0, -1], down: [-14, 2, 1] }[p.face] ?? [0, 0, 1], y = p.y + F - 18 - (p.lift ?? 0); add(p.y + F + over, () => { stamp(ctx, radio(since < 14 && !play.miss ? 1 : 0), p.x + dx, y + dy + 6, cx, cy, 2); if (p === viewer) waves(p.x + dx, y - 8); }); }
  T.PART.forEach(([x, y], k) => {
    if (ws.parts[k] || ws.won || !inView(x, y, cx, cy, 380)) return; const [a, b, z] = FROM[k], u = ws.notes[k] ? Math.min(1, ws.freed?.[0] === k ? (beat - ws.freed[1]) / 26 : 1) : 0, X = a + (x - a) * u, Y = b + (y - b) * u, Z = z * (1 - u * u);
    add(Y + 3, () => { if (u === 1 || !z) shade(ctx, X, Y, 72, cx, cy); stamp(ctx, partPic(k), X, Y + 8 - Z, cx, cy, 4); if (u === 1 && beat % 50 < 24) ring(ctx, cx, cy, X, Y - 20, 40 + (beat % 50), '#ffe08a', 4, 0.7, 4, 6); else if (beat % 90 < 8) { ctx.fillStyle = '#fff8dc'; ctx.fillRect(R4(X) - cx + 12, R4(Y - Z) - cy - 52, 4, 12); ctx.fillRect(R4(X) - cx + 8, R4(Y - Z) - cy - 48, 12, 4); } });
  });
  if (ws.great?.s === 'gone' && inView(M.SLEEPER.x, M.SLEEPER.y, cx, cy, 400)) add(M.SLEEPER.y - 400, () => { for (let i = 0; i < 9; i++) shade(ctx, M.SLEEPER.x + (i % 2) * 24 - 12, M.SLEEPER.y - 130 + i * 18, 560 - Math.abs(i - 4) * 60, cx, cy); }); // where it lay
  const it = ws.it; if (!it || it.s === 'far' || !inView(it.x, it.y, cx, cy, 480)) return;
  const f = ws.finale, n = f ? T.lowNote(f.t) : -1, low = it.s === 'rest' || (f && f.t > T.LIE) || (it.s === 'rise' && it.t < 36), shake = it.stuck > 0 || (it.s === 'rise' && it.t < 60) ? ((beat >> 1) & 1) * 8 - 4 : 0;
  const pose = low ? 'fold' : it.s === 'chase' || (it.s === 'rise' && it.t >= 60) ? 'chase' : it.go ? 'calm' : 'listen', step = !it.go ? 0 : pose === 'chase' ? (beat >> 3) & 1 : (beat >> 4) & 1, pic = gap(pose, step, n >= 0 ? (beat >> 2) & 1 : low ? 0 : (beat >> 3) & 1);
  const px = viewer?.x ?? 0, py = (viewer?.y ?? 0) + F, veil = Math.abs(px - it.x) < 230 && py < it.y && py > it.y - 500, back = it.s === 'rest' ? 1 : f && f.t > T.LIE ? Math.min(1, (f.t - T.LIE) / 260) : 0; // at the end the colour comes back
  add(it.y - 1, () => drain(ctx, it.x, it.y, cx, cy, 1 - back)); add(it.y, () => { if (veil) ctx.globalAlpha = 0.6; drawGap(ctx, pic, it.x + shake, it.y + 8, cx, cy, it.face > 0); ctx.globalAlpha = 1; });
  if (n >= 0) add(it.y + 1, () => { const s = (f.t - T.ANSWER) % T.LOW_T; ring(ctx, cx, cy, it.x, it.y - 70, 60 + s * 9, '#b48cf4', 4, 1 - s / 50, 8); ring(ctx, cx, cy, it.x, it.y - 70, 40 + s * 9, '#ffe08a', 3, 0.7 - s / 80, 4); });
}

// ---- over everything
export function taleOver(ctx, ws, cx, cy) {
  const q = ws.quake, t = q ? ws.beat - q.b : 999; if (!q || t < 0 || t > q.n + 50) return; // dust comes down
  for (let i = 0; i < 40 * Math.min(2, q.k); i++) { const s = t - hash(i, 1, 72) * q.n; if (s < 0 || s > 60) continue; ctx.fillStyle = ['#d0c0e0', '#a48cc0', '#7c64a0'][i % 3]; ctx.globalAlpha = s < 40 ? 0.9 : 0.5; const k = i % 4 ? 4 : 8; ctx.fillRect(R4(hash(i, 2, 72) * 960), R4(hash(i, 3, 72) * 420 + s * (3 + hash(i, 4, 72) * 4)), k, k); } ctx.globalAlpha = 1;
}
/** Where the view goes, on top of `base`. */
export function taleCamera(ws, p, base) {
  if (!p) return base; const f = ws.finale, q = ws.quake; let x = base?.x ?? p.x, y = base?.y ?? p.y, on = !!base;
  if (f && Math.hypot(p.x - T.RADIO[0], p.y - T.RADIO[1]) < 1000) { const u = Math.max(0, Math.min(1, f.t / 60, (T.END_T - f.t) / 50)), e = u * u * (3 - 2 * u); x = Math.round(x + (T.REST[0] - 170 - x) * e); y = Math.round(y + (T.REST[1] - 40 - y) * e); on = true; }
  if (q && ws.beat - q.b < q.n && ws.beat >= q.b) { const k = ws.beat >> 1; x += (k & 1 ? 4 : -4) * (q.k > 1.4 ? 2 : 1) * (k % 3 ? 1 : 0); y += k & 2 ? 4 : 0; on = true; }
  return on ? { x, y } : base;
}
/** The tune as it stands: a step for every note, and a hole for every missing one; and the parts you carry. */
export function taleHud(ctx, ws) {
  if (ws.won || !(ws.radio || ws.parts.some(Boolean))) return; const x0 = 600, y0 = 616, since = ws.beat - play.at;
  for (let i = 0; i < 8; i++) { const q = T.noteAt(i), has = q < 0 || ws.notes[q], x = x0 + i * 16, y = y0 - T.TUNE[i] * 6, now = since < 18 && play.i === i; ctx.fillStyle = INK; ctx.fillRect(x - 2, y - 2, 16, 12); ctx.fillStyle = has ? (now ? '#fff8dc' : q < 0 ? '#e8b040' : '#58dcc4') : now ? '#7c6c98' : '#3c2c50'; ctx.fillRect(x, y, 12, 8); }
  ctx.imageSmoothingEnabled = false; ws.parts.forEach((v, k) => { if (v) ctx.drawImage(partPic(k), x0 - 46 * (4 - k) + 40, y0 - 34, 44, 40); });
}
