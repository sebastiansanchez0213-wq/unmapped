// The sky city's games and rides (sim/malls.js) as they stand on the street, and the balloon carrying whoever rides
// it. All square pixels. Drawing only.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { attractions, KINDS } from '../sim/malls.js';
import { QUARTERS } from '../sim/auction.js';
import { sfx } from './audio.js';

const P = 3;
const box = (ctx, x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x / P) * P, Math.round(y / P) * P, Math.round(w / P) * P, Math.round(h / P) * P); };
const edged = (ctx, x, y, w, h, col) => { box(ctx, x - 3, y - 3, w + 6, h + 6, '#181028'); box(ctx, x, y, w, h, col); box(ctx, x, y, w, 3, '#ffffff66'); };
const ACCENT = ['#e8b838', '#48b860', '#e85848', '#f07890', '#40d8d8'];

/** A balloon, its basket's floor at (x, y). */
function balloon(ctx, x, y, q, clock) {
  const bob = Math.round(Math.sin(clock * 0.04 + q) * 2) * P, col = ACCENT[q];
  const rows = [48, 84, 108, 126, 132, 132, 126, 114, 96, 72, 48, 30];
  rows.forEach((w, k) => {
    edged(ctx, x - w / 2, y - 222 + k * 12 + bob, w, 12, col);
    for (const at of [-0.3, 0.1]) box(ctx, x + w * at, y - 222 + k * 12 + bob, w * 0.2, 12, '#fff4dc');
  });
  for (const dx of [-21, 18]) box(ctx, x + dx, y - 78 + bob, 3, 45, '#584030');
  edged(ctx, x - 24, y - 33 + bob, 48, 30, '#b07838');
  for (let k = -18; k <= 18; k += 12) box(ctx, x + k, y - 33 + bob, 3, 30, '#7c4c20');
}
const DRAW = {
  fountain(ctx, x, y, col, clock) {
    edged(ctx, x - 36, y - 18, 72, 18, '#c8ccd8'); box(ctx, x - 30, y - 18, 60, 6, '#60c8f0');
    edged(ctx, x - 9, y - 42, 18, 24, '#c8ccd8'); edged(ctx, x - 18, y - 48, 36, 6, col);
    for (let k = 0; k < 6; k++) { const u = (clock * 2 + k * 10) % 36; for (const s of [-1, 1]) box(ctx, x + s * (6 + u * 0.7), y - 60 + (u - 14) * (u - 14) / 12, 6, 6, '#a8e8ff'); }
    box(ctx, x - 3, y - 66, 6, 18, '#d8f4ff');
  },
  claw(ctx, x, y, col, clock) {
    edged(ctx, x - 27, y - 90, 54, 90, col); box(ctx, x - 21, y - 78, 42, 45, '#202850'); box(ctx, x - 21, y - 78, 42, 3, '#80e0f0');
    const cx = x + Math.round(Math.sin(clock * 0.04) * 4) * P, drop = Math.max(0, Math.sin(clock * 0.07)) * 18;
    box(ctx, cx, y - 78, 3, 9 + drop, '#c8ccd8'); box(ctx, cx - 6, y - 69 + drop, 15, 3, '#c8ccd8'); box(ctx, cx - 6, y - 66 + drop, 3, 6, '#c8ccd8'); box(ctx, cx + 6, y - 66 + drop, 3, 6, '#c8ccd8');
    for (const [dx, c] of [[-18, '#ff80b8'], [-6, '#ffd650'], [6, '#70ec98']]) box(ctx, x + dx, y - 42, 12, 9, c);
    box(ctx, x - 18, y - 24, 12, 6, '#181028'); box(ctx, x + 6, y - 24, 9, 9, '#ffd650');
  },
  spyglass(ctx, x, y, col, clock) {
    box(ctx, x - 3, y - 36, 6, 36, '#584860'); edged(ctx, x - 12, y - 6, 24, 6, '#584860');
    for (let k = 0; k < 6; k++) edged(ctx, x - 24 + k * 9, y - 42 - k * 6, 9 + k, 12 + k, k === 5 ? col : '#e8c060');
    if (clock % 90 < 12) { box(ctx, x + 30, y - 84, 3, 15, '#ffffff'); box(ctx, x + 24, y - 78, 15, 3, '#ffffff'); }
  },
  photo(ctx, x, y, col, clock) {
    edged(ctx, x - 33, y - 93, 66, 93, '#e8e4f4'); edged(ctx, x - 33, y - 93, 66, 18, col);
    for (let k = -27; k < 27; k += 9) box(ctx, x + k, y - 72, 6, 66 - (Math.abs(k) % 18), col); // the curtain
    box(ctx, x - 6, y - 87, 12, 9, '#181028'); box(ctx, x - 3, y - 84, 6, 3, clock % 100 < 8 ? '#ffffff' : '#80e0f0');
  },
  spring(ctx, x, y, col, clock) {
    const s = clock % 60 < 8 ? 9 : 0;
    edged(ctx, x - 27, y - 6, 54, 6, '#584860');
    for (let k = 0; k < 4; k++) box(ctx, x - 18 + (k % 2) * 6, y - 12 - k * (6 + s / 3), 30, 3, '#c8ccd8');
    edged(ctx, x - 27, y - 39 - s, 54, 9, col); box(ctx, x - 6, y - 39 - s, 12, 3, '#ffffff');
  },
  chime(ctx, x, y, col, clock) {
    for (const dx of [-30, 24]) edged(ctx, x + dx, y - 81, 6, 81, '#8c5c30');
    edged(ctx, x - 36, y - 90, 72, 9, col);
    [27, 39, 33, 45].forEach((tall, k) => edged(ctx, x - 21 + k * 12 + Math.round(Math.sin(clock * 0.08 + k)) * P, y - 78, 6, tall, '#e8c060'));
  },
  balloon(ctx, x, y, col, clock, a) { balloon(ctx, x, y, a.to, clock); },
};

export function standingMall(g, state, ws, cx, cy, clock) {
  const ctx = g.ctx, out = [], riding = Object.values(state.players).filter(p => p.area === 'planet' && p.hop?.balloon);
  for (const a of attractions()) {
    if (a.x < cx - 120 || a.x > cx + W + 120 || a.y < cy - 40 || a.y > cy + H + 250) continue;
    out.push({ id: `mall ${a.i}`, y: a.y + 40, draw: () => {
      const x = Math.round((a.x - cx) / P) * P, y = Math.round((a.y - cy) / P) * P, [name, cost] = KINDS[a.kind];
      box(ctx, x - 33, y - 3, 66, 9, '#00000040');
      DRAW[a.kind](ctx, x, y, ACCENT[a.q], clock + a.i * 17, a);
      const by = state.players && Object.values(state.players).some(p => Math.hypot(p.x - a.x, p.y - a.y) < 150);
      if (by) g.label(a.kind === 'balloon' ? `BALLOON TO ${QUARTERS[a.to]}` : cost ? `${name}  ${cost} MARKS` : name, x, y + 8, 1, '#fff4c0');
    } });
  }
  for (const p of riding) out.push({ id: `hop ${p.id}`, y: p.y + 60, draw: () => balloon(ctx, p.x - cx, p.y - cy - (p.lift ?? 0) + 24, p.hop.to ?? 0, clock) });
  return out;
}
let heard = 0;
/** A note for every go. */
export function mallSound(player) {
  if (player.noticeId !== heard && /STAMP|BOING|DING|BONG|TING|FLASH|CLAW|WISH|COIN|UP, UP/.test(player.notice ?? '')) sfx('glint', 80);
  heard = player.noticeId;
}
