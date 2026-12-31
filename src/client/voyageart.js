// What flies past on the way (sim/voyage.js), drawn: rocks, wrecks, pods, clingers, lanes, waves. Four pixels a dot, square to
// the screen. Drawing and small sounds only.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as V from '../sim/voyage.js';
import { picture, quad, poly, lump, bar, rect, dot, line, tone, hash, noise, D } from './dots.js';
import { drawText, textWidth } from './pixeltext.js';
import { sfx } from './audio.js';

const { round, floor, abs, max, min } = Math;
const MX = W / 2, MY = H / 2, snap = v => round(v / D) * D;
const STONE = ['#7a6c82', '#8a7468', '#5f7480'], DARK = '#1c1626', WHITE = '#d6d2e0', ORANGE = '#d8662e';

const pits = (x, y, c) => (noise(x + 40, y + 9, 5, 3) > 0.72 ? tone(c, -0.3) : hash(floor(x / 4), floor(y / 3), 8) < 0.16 ? tone(c, 0.12) : c);
const rock = (r, s) => { const n = Math.ceil(r / D), w = n * 2 + 6; return picture(`voyage rock ${n} ${s}`, w, w, () => { lump(w / 2, w / 2, n, n * [0.82, 0.95, 0.72][s], STONE[s], pits, { n: 2.8, k: n < 8 ? 0.05 : 0.12, ph: s * 2 + n, rag: n < 8 ? 0.1 : 0.25 }); }); };
const loot = s => picture(`voyage loot ${s}`, 12, 12, () => {
  if (s === 0) { quad(2, 3, 8, 7, '#a9785a'); rect(2, 6, 9, 1, '#e0b070'); }
  if (s === 1) { quad(3, 1, 5, 9, ORANGE); rect(4, 3, 4, 2, '#ffd890'); }
  if (s === 2) { poly([[2, 4], [6, 1], [10, 4], [9, 9], [4, 10]], '#8cd0e8'); dot(5, 4, '#f0fcff'); }
  if (s === 3) { poly([[1, 7], [4, 2], [7, 4], [10, 2], [10, 8], [6, 10]], '#a8a4b8'); rect(5, 5, 2, 2, DARK); }
});
/** Half of somebody's ship: ribs, a torn edge, one window still lit. */
const wreck = () => picture('voyage wreck', 48, 44, () => {
  poly([[4, 12], [20, 5], [36, 7], [44, 15], [38, 19], [42, 25], [35, 28], [39, 34], [22, 39], [7, 33], [2, 22]], '#8c889e', (x, y, c) => (x % 9 === 0 || (y + 3) % 11 === 0 ? tone(c, -0.24) : hash(floor(x / 9), floor(y / 11), 4) < 0.25 ? tone(c, -0.12) : c), { rag: 0.3 });
  poly([[27, 13], [36, 12], [33, 19], [36, 25], [28, 30], [24, 22]], DARK); for (const y of [15, 20, 25]) rect(27, y, 7, 1, '#5a5670');
  quad(9, 15, 8, 5, DARK); rect(10, 16, 7, 4, '#f0c878'); rect(13, 16, 1, 4, DARK); rect(5, 27, 17, 2, ORANGE); line(34, 7, 41, 1, '#6c6884'); line(41, 25, 46, 29, '#6c6884');
});
const pod = lit => picture(`voyage pod ${lit}`, 20, 20, () => {
  poly([[6, 2], [13, 2], [17, 7], [17, 13], [13, 17], [6, 17], [2, 13], [2, 7]], WHITE, (x, y, c) => (y === 12 ? tone(c, -0.3) : c)); rect(3, 13, 15, 2, ORANGE);
  quad(6, 5, 7, 5, DARK); rect(7, 6, 6, 4, lit ? '#ffe098' : '#4a8ea0'); rect(9, 0, 2, 2, lit ? '#ff6a50' : '#7a3a3a');
});
/** A husk with seven hooks and nothing you could call a face. */
const cling = (s, f) => picture(`voyage cling ${s} ${f}`, 20, 20, () => {
  const c = ['#5c9c8c', '#7c78b0', '#a87c6c'][s];
  for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283 + s, r = 8.2 + (k + f) % 2, b = a + 0.5; bar([[10 + Math.cos(a) * 3, 10 + Math.sin(a) * 3, 1.3], [10 + Math.cos(a) * r * 0.75, 10 + Math.sin(a) * r * 0.75, 0.9], [10 + Math.cos(b) * r, 10 + Math.sin(b) * r, 0.5]], tone(c, -0.12)); }
  lump(10, 10, 4.6, 4.2, c, (x, y, q) => ((x + y) % 4 === 0 ? tone(q, -0.25) : q), { ph: s, k: 0.12 }); rect(9, 8, 3, 1, DARK); rect(8, 10, 4, 1, DARK); rect(9, 12, 3, 1, DARK);
});
const cloud = s => picture(`voyage cloud ${s}`, 62, 62, () => {
  for (let y = 0; y < 62; y++) for (let x = 0; x < 62; x++) { const d = Math.hypot(x - 31, y - 31) / 30 + (noise(x, y, 7, s + 3) - 0.5) * 0.7; if (d < 0.9 && (d < 0.55 || (x + y) % 2 === 0)) dot(x, y, d < 0.35 ? '#5a4a86' : d < 0.6 ? '#443a6c' : '#342e56'); }
});
const put = (ctx, c, x, y) => { ctx.imageSmoothingEnabled = false; ctx.drawImage(c, snap(MX + x) - floor(c.width / 2) * D, snap(MY + y) - floor(c.height / 2) * D, c.width * D, c.height * D); };

/** The lines and squares that say where not to be. */
function warn(ctx, t, sky, ship, clock) {
  const fill = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(round(x), round(y), round(w), round(h)); };
  if (t.k === 'lane') {
    const on = floor(t.t / 7) % 2, wide = V.LANE, at = snap((t.h ? MY : MX) + t.at), long = t.h ? W : H;
    if (t.t < V.WARN) {
      const c = on ? 'rgba(232,80,64,0.30)' : 'rgba(232,80,64,0.16)';
      if (t.h) fill(c, 0, at - wide, W, wide * 2); else fill(c, at - wide, 0, wide * 2, H);
      for (let q = 0; q < long; q += 32) for (const e of [-wide, wide - 4]) if (t.h) fill('#e85040', q, at + e, 16, 4); else fill('#e85040', at + e, q, 4, 16);
      return;
    }
    const k = (t.t - V.WARN) / V.SHOOT, head = (t.s > 0 ? k * 1.5 - 0.2 : 1.2 - k * 1.5) * long;
    for (let n = 0; n < 34; n++) { // the head, then its tail thinning out
      const p = snap(head - t.s * n * 12), w = max(1, 7 - floor(n / 4)); if (p < -20 || p > long + 20) continue;
      for (let u = -w; u <= w; u++) { if (n > 6 && hash(n, u, t.t) < n / 40) continue; const c = n < 3 ? '#fff8e0' : n < 9 ? '#bfe8f4' : n < 18 ? '#6cb0d0' : '#3c6490'; if (t.h) fill(c, p, at + u * 4, 12, 4); else fill(c, at + u * 4, p, 4, 12); }
    }
    return;
  }
  if (t.k === 'wave') { // a wall of light across the way, with a gap
    const [dx, dy] = [ship.dirX, ship.dirY], j = floor(clock / 5);
    for (let u = -620; u < 620; u += 8) {
      const off = abs(u - t.gap); if (off < V.GAP / 2) { if (off > V.GAP / 2 - 9) { const x = MX + dx * t.a - dy * u, y = MY + dy * t.a + dx * u; fill('#8ce0a0', snap(x) - 8, snap(y) - 8, 16, 16); } continue; }
      const sway = snap(8 * Math.sin(u / 50 + clock / 14)), a = t.a + sway;
      for (let n = 0; n < 5; n++) { const b = a + n * 12, x = snap(MX + dx * b - dy * u), y = snap(MY + dy * b + dx * u); if (x < -12 || y < -12 || x > W || y > H || (n > 1 && hash(u, n, j) < n * 0.16)) continue; fill(['#fff0c0', '#f8c858', '#ec8c40', '#b04c38', '#6c3040'][n], x, y, 12, 12); }
    }
    return;
  }
  if (t.k === 'bolt') {
    const x = snap(MX + t.x), y = snap(MY + t.y), r = t.r;
    if (t.t < V.BOLT_AT) { const k = t.t / V.BOLT_AT, q = snap(r * k); fill(`rgba(232,80,64,${0.1 + k * 0.2})`, x - r, y - r, r * 2, r * 2); for (const [a, b, w, h] of [[-r, -r, r * 2, 4], [-r, r - 4, r * 2, 4], [-r, -r, 4, r * 2], [r - 4, -r, 4, r * 2]]) fill('#e85040', x + a, y + b, w, h); fill('rgba(255,190,150,0.35)', x - q, y - q, q * 2, q * 2); return; }
    let u = x + round((hash(t.x, 1) - 0.5) * 160), v = -8; const n = max(1, floor((y - v) / 16)); // down out of the dark
    for (let k = 0; k <= n; k++) { const to = u + (x - u) * k / n + (k < n ? (hash(k, floor(t.t / 3), 7) - 0.5) * 56 : 0); fill('#8cc8f0', snap(to) - 8, v + k * 16, 20, 18); fill('#fff', snap(to) - 4, v + k * 16, 12, 18); }
    fill('rgba(200,230,255,0.55)', x - r, y - r, r * 2, r * 2);
  }
}

/** Under the ship. */
export function drawBehind(ctx, state) {
  const sky = state.sky; if (!sky) return;
  const ship = state.ship, clock = state.tick;
  for (const t of sky.things) if (t.k === 'cloud') { ctx.globalAlpha = 0.8; put(ctx, cloud(t.s), t.x, t.y); ctx.globalAlpha = 1; if (hash(floor(clock / 6), t.s, 5) < 0.2) { ctx.fillStyle = '#b8a8f0'; const x = snap(MX + t.x + (hash(clock, 2) - 0.5) * 140), y = snap(MY + t.y + (hash(clock, 3) - 0.5) * 140); for (let k = 0; k < 7; k++) ctx.fillRect(x + (k % 2) * 8 + k * 4, y + k * 8, 4, 8); } }
  for (const t of sky.things) if (t.k === 'lane' || t.k === 'wave' || t.k === 'bolt') warn(ctx, t, sky, ship, clock);
  for (const t of sky.things) {
    if (t.k === 'wreck') put(ctx, wreck(), t.x, t.y);
    if (t.k === 'rock') put(ctx, rock(t.r, t.s), t.x, t.y);
    if (t.k === 'loot') { if (floor(clock / 10) % 3 === 0) { ctx.fillStyle = '#fff4c8'; ctx.fillRect(snap(MX + t.x) + 16, snap(MY + t.y) - 24, 4, 12); ctx.fillRect(snap(MX + t.x) + 12, snap(MY + t.y) - 20, 12, 4); } put(ctx, loot(t.s), t.x, t.y); }
    if (t.k === 'cling') put(ctx, cling(t.s, floor(t.t / 9) % 2), t.x, t.y);
    if (t.k === 'pod') { // the line between you, once you are near enough
      const near = Math.hypot(t.x - sky.x, t.y - sky.y) < V.REACH;
      if (near) for (let k = 0; k <= 14; k++) { if ((k + floor(clock / 4)) % 3 === 0) continue; ctx.fillStyle = '#8ce0a0'; ctx.fillRect(snap(MX + sky.x + (t.x - sky.x) * k / 14), snap(MY + sky.y + (t.y - sky.y) * k / 14), 8, 8); }
    }
  }
}

/** Over the ship: the cutter, what clings to it, a hit. */
export function drawOver(ctx, state) {
  const sky = state.sky; if (!sky) return;
  const { dirX: dx, dirY: dy } = state.ship, X = MX + sky.x, Y = MY + sky.y;
  if (sky.beam > 0) for (let n = 0; n < sky.cut; n += 8) { const w = sky.beam > 5 ? 8 : 4; ctx.fillStyle = n % 24 < 16 ? '#d8fff0' : '#6cdcc0'; ctx.fillRect(snap(X + dx * (92 + n)) - w / 2, snap(Y + dy * (92 + n)) - w / 2, w, w); }
  for (const t of sky.things) if (t.k === 'pod') {
    put(ctx, pod(floor(state.tick / 16) % 2), t.x, t.y);
    const x = snap(MX + t.x) - 40, y = snap(MY + t.y) + 48; ctx.fillStyle = DARK; ctx.fillRect(x - 4, y - 4, 88, 16); ctx.fillStyle = '#8ce0a0'; ctx.fillRect(x, y, snap(80 * t.hold / V.HOLD), 8);
  }
  if (sky.boom) for (let k = 0; k < 12; k++) { const a = k * 0.55 + sky.boom.r, r = sky.boom.t * (2 + k % 3); ctx.fillStyle = sky.boom.t < 6 ? '#ffe8a8' : '#8a7484'; ctx.fillRect(snap(MX + sky.boom.x + Math.cos(a) * r), snap(MY + sky.boom.y + Math.sin(a) * r), 8, 8); }
  for (let k = 0; k < min(4, sky.stuck); k++) { const a = [-34, 12, -8, 40][k], u = [-34, 34, 38, -30][k], j = floor(state.tick / 5 + k) % 2 * 4; put(ctx, cling(k % 3, floor(state.tick / 9 + k) % 2), sky.x + dx * a - dy * u + j, sky.y + dy * a + dx * u); }
}

const big = (ctx, text, y, scale, c) => { const w = textWidth(text, scale), x = round(W / 2 - w / 2); ctx.fillStyle = 'rgba(16,12,28,0.88)'; ctx.fillRect(x - 12, y - 8, w + 24, scale * 7 + 16); drawText(ctx, text, x, y, scale, c); };
/** What is going on, in words, and the engine's gauge. */
export function drawWords(ctx, state) {
  const sky = state.sky; if (!sky) return;
  const e = sky.ev;
  if (e) {
    const [name, how, long, danger] = V.EVENTS[e.k];
    if (e.t < 260) { big(ctx, name, 66, 3, danger ? '#f08068' : '#f3cf62'); big(ctx, how, 106, 1, '#fff'); }
    ctx.fillStyle = 'rgba(16,12,28,0.88)'; ctx.fillRect(W / 2 - 84, 44, 168, 12); ctx.fillStyle = danger ? '#d85848' : '#f3cf62'; ctx.fillRect(W / 2 - 80, 48, snap(160 * (1 - e.t / long)), 4); // how much longer
    if (e.k === 'sputter') {
      const x = W / 2 - 160, y = 470, m = snap(320 * V.mark(e));
      ctx.fillStyle = DARK; ctx.fillRect(x - 12, y - 12, 344, 56); ctx.fillStyle = '#4c3444'; ctx.fillRect(x, y, 320, 32); ctx.fillStyle = '#58b070'; ctx.fillRect(x + snap(320 * (e.zone - 0.1)), y, 64, 32);
      ctx.fillStyle = '#fff4d8'; ctx.fillRect(x + m - 4, y - 8, 8, 48); for (let k = 0; k < V.TAPS; k++) { ctx.fillStyle = k < e.n ? '#8ce0a0' : '#4c3444'; ctx.fillRect(W / 2 - 46 + k * 24, y + 52, 16, 16); }
    }
  }
  if (sky.stuck) big(ctx, `${sky.stuck} HOLDING ON: SHAKE LEFT AND RIGHT`, 150, 2, '#f08068');
  if (sky.word && !(e && e.t < 60)) big(ctx, sky.word.text, e ? 150 : 72, 2, sky.word.good ? '#8ce0a0' : '#f08068');
  if (sky.last) { const text = `+ ${V.LOOT[sky.last.kind]}`; drawText(ctx, text, round(MX + sky.x - textWidth(text, 2) / 2), round(MY + sky.y - 96 - sky.last.t / 3), 2, '#ffe8a8'); }
}

/** Little noises when something changes. */
export class VoyageSounds {
  update(sky) {
    const was = this.was, now = sky && { hurt: sky.hurt, beam: sky.beam, got: sky.got ?? 0, ev: sky.ev?.k, n: sky.ev?.n ?? 0, miss: sky.ev?.miss ?? 0, stuck: sky.stuck, word: sky.word?.text, boom: !!sky.boom };
    this.was = now; if (!was || !now) return 0;
    if (now.beam > was.beam) sfx('swing', 60);
    if (now.boom && !was.boom) sfx('crumble', 60);
    if (now.got > was.got) sfx('pickup', 70);
    if (now.ev && now.ev !== was.ev) sfx(V.EVENTS[now.ev][3] ? 'warn' : 'glint', 70);
    if (now.n > was.n && now.ev === was.ev) sfx('craft', 70);
    if (now.miss > was.miss) sfx('deny', 60);
    if (now.stuck > was.stuck) sfx('bite', 70); else if (now.stuck < was.stuck) sfx('tip', 70);
    if (now.word && now.word !== was.word && sky.word.good) sfx('glint', 70);
    if (now.hurt > was.hurt && now.hurt > 40) { sfx('slam', 80); return 14; }
    return 0;
  }
}
