// Time running back in Tempus (a clock rewind, and the Backspring). While you wind, the way you will go back is laid
// out behind you; as it runs, the picture drains of colour and tears like a tape wound backwards, your after-images
// hang where you just were and a square clock spins the wrong way. Square dots, no arrows.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { REWIND_SAMPLE as SAMPLE } from '../sim/tempus.js';
import { drawText, textWidth } from './pixeltext.js';

const snap = v => Math.round(v / 4) * 4;
const rnd = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const box = (ctx, c, x, y, w = 4, h = 4) => { ctx.fillStyle = c; ctx.fillRect(snap(x), snap(y), w, h); };
/** A square ring of dots round (x, y), half its side r. */
const ring = (ctx, c, x, y, r) => { for (let d = -r; d <= r; d += 8) for (const [i, j] of [[d, -r], [d, r], [-r, d], [r, d]]) box(ctx, c, x + i, y + j); };

/** The picture itself: drained, blue, torn into slipping bands and scanned. */
export function tapeFilm(ctx, clock, strength = 1) {
  ctx.save();
  ctx.globalAlpha = 0.4 * strength; ctx.fillStyle = '#4a5c94'; ctx.fillRect(0, 0, W, H); // washed to a cold blue-grey
  ctx.globalAlpha = 1;
  for (let k = 0; k < 6; k++) {
    const y = snap((k * 137 + clock * (9 + k * 4)) % H), h = 4 + (k % 3) * 8, dx = snap((rnd(k, clock >> 2) - 0.5) * 56 * strength);
    if (dx) ctx.drawImage(ctx.canvas, 0, y, W, h, dx, y, W, h);
    ctx.fillStyle = 'rgba(190,225,255,0.22)'; ctx.fillRect(0, y, W, 4);
  }
  ctx.fillStyle = 'rgba(220,240,255,0.09)'; ctx.fillRect(0, H - (clock * 11 % (H + 60)), W, 44);
  ctx.fillStyle = 'rgba(8,12,40,0.16)'; for (let y = 0; y < H; y += 8) ctx.fillRect(0, y, W, 4);
  for (let k = 0; k < 4; k++) { // dark edges, in steps
    const m = k * 20; ctx.fillStyle = `rgba(6,10,36,${(0.34 - k * 0.08) * strength})`;
    ctx.fillRect(m, m, W - m * 2, 20); ctx.fillRect(m, H - m - 20, W - m * 2, 20); ctx.fillRect(m, m + 20, 20, H - m * 2 - 40); ctx.fillRect(W - m - 20, m + 20, 20, H - m * 2 - 40);
  }
  ctx.restore();
}

/** A square clock going backwards, and what is happening, at the top of the screen. */
export function backClock(ctx, clock, words, left = null) {
  const x = W / 2, y = 60, r = 28;
  ctx.fillStyle = '#0a1030'; ctx.fillRect(x - r - 4, y - r + 4, r * 2 + 8, r * 2 - 8); ctx.fillRect(x - r + 4, y - r - 4, r * 2 - 8, r * 2 + 8);
  ctx.fillStyle = '#c8a04a'; ctx.fillRect(x - r, y - r + 4, r * 2, r * 2 - 8); ctx.fillRect(x - r + 4, y - r, r * 2 - 8, r * 2);
  ctx.fillStyle = '#dcecff'; ctx.fillRect(x - r + 4, y - r + 4, r * 2 - 8, r * 2 - 8);
  for (const [i, j] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) box(ctx, '#40507c', x + i * 18 - 2, y + j * 18 - 2);
  for (const [speed, long, c] of [[0.38, 18, '#16204a'], [0.07, 12, '#b0402c']]) { const a = -clock * speed; for (let d = 0; d <= long; d += 4) box(ctx, c, x + Math.sin(a) * d - 2, y - Math.cos(a) * d - 2); }
  const tx = Math.round(x - textWidth(words, 2) / 2);
  drawText(ctx, words, tx + 2, y + r + 14, 2, '#0a1030'); drawText(ctx, words, tx, y + r + 12, 2, '#e4f2ff');
  if (left === null) return;
  ctx.fillStyle = '#0a1030'; ctx.fillRect(x - 84, y + r + 34, 168, 12);
  ctx.fillStyle = '#7cc8ff'; ctx.fillRect(x - 80, y + r + 38, snap(160 * Math.max(0, Math.min(1, left))), 4);
}

/** The points of your way from sample `a` back to sample `b`, as a thread of dots, and where it ends. */
function thread(ctx, hist, a, b, cx, cy, clock) {
  let n = 0;
  for (let i = Math.min(hist.length - 1, Math.floor(a)); i > Math.max(0, b); i--) {
    const p = hist[i], q = hist[i - 1];
    for (let k = 0; k < 3; k++, n++) {
      const x = p[0] + (q[0] - p[0]) * k / 3 - cx, y = p[1] + (q[1] - p[1]) * k / 3 - cy + 20;
      if (x < -8 || y < -8 || x > W || y > H) continue;
      const lit = (n + Math.floor(clock / 3)) % 7 === 0;
      box(ctx, '#0a1030', x, y + 4, 8, 4);
      box(ctx, lit ? '#ffffff' : '#8cd0ff', x, y, lit ? 8 : 4, lit ? 8 : 4);
    }
  }
  const end = hist[Math.max(0, Math.round(b))];
  if (end) { const r = 20 + snap(Math.sin(clock * 0.15) * 5); ring(ctx, '#0a1030', end[0] - cx, end[1] - cy + 4, r + 4); ring(ctx, '#e4f2ff', end[0] - cx, end[1] - cy, r); }
}

/** A pale after-image of yourself. */
function ghost(ctx, x, y, alpha) {
  ctx.globalAlpha = alpha; ctx.fillStyle = '#a8dcff';
  for (const [i, j, w, h] of [[-8, -24, 16, 12], [-12, -12, 24, 16], [-8, 4, 4, 12], [4, 4, 4, 12]]) ctx.fillRect(snap(x + i), snap(y + j), w, h);
  ctx.globalAlpha = 1;
}

let was = 0, landed = -1e9;
/** Everything for your own clock rewind: `t` is your record of the way you came. (cx, cy): where the view is. */
export function rewindFx(ctx, t, player, clock, cx, cy) {
  if (!t) return;
  if (was > 0 && t.rewind <= 0) landed = clock;
  was = t.rewind;
  const since = clock - landed; // the snap as time catches you again
  if (since >= 0 && since < 18) {
    const x = player.x - cx, y = player.y - cy;
    ring(ctx, '#e4f2ff', x, y, 24 + since * 14);
    ring(ctx, '#7cc8ff', x, y, 12 + since * 9);
    ctx.fillStyle = `rgba(228,242,255,${0.45 * (1 - since / 18)})`; ctx.fillRect(0, 0, W, H);
  }
  if (t.rewind <= 0) { // still winding: show how far back it will take you
    if (t.held >= 10 && t.hist.length > 1) thread(ctx, t.hist, t.hist.length - 1, t.hist.length - 1 - t.held / SAMPLE, cx, cy, clock);
    return;
  }
  const now = t.hist.length - 1 - (t.from - t.rewind) / SAMPLE, gone = t.from - t.rewind;
  tapeFilm(ctx, clock);
  thread(ctx, t.hist, now, t.hist.length - 1 - t.from / SAMPLE, cx, cy, clock);
  for (let k = 4; k >= 1; k--) {
    const p = t.hist[Math.min(t.hist.length - 1, Math.round(now + k * 2.5))];
    if (p && Math.hypot(p[0] - player.x, p[1] - player.y) > 14) ghost(ctx, p[0] - cx, p[1] - cy, 0.55 - k * 0.11);
  }
  const me = { x: player.x - cx, y: player.y - cy };
  for (let k = 0; k < 28; k++) { // motes drawn back into you
    const u = 1 - ((clock * (0.012 + rnd(k, 1) * 0.012) + rnd(k, 2)) % 1), a = rnd(k, 3) * 6.283, far = 30 + u * 260;
    box(ctx, u < 0.4 ? '#ffffff' : '#8cd0ff', me.x + Math.cos(a) * far, me.y + Math.sin(a) * far * 0.7, u < 0.4 ? 4 : 8, 4);
  }
  ring(ctx, 'rgba(228,242,255,0.6)', me.x, me.y, 30 + snap(Math.sin(clock * 0.4) * 4));
  if (gone < 30) { ctx.fillStyle = `rgba(255,255,255,${0.5 * (1 - gone / 30)})`; ctx.fillRect(0, 0, W, H); }
  backClock(ctx, clock, 'TIME RUNS BACK', t.rewind / t.from);
}
