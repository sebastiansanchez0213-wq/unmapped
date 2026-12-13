// The Punching Yard, drawn: a mat floor, and the bags, dummies and pots that take your blows. Drawing only.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { MW, MH, SIZE } from '../sim/proving.js';
import { rgb } from './g.js';

const P = 3;
const box = (ctx, x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x / P) * P, Math.round(y / P) * P, Math.round(w / P) * P, Math.round(h / P) * P); };
const edged = (ctx, x, y, w, h, col) => { box(ctx, x - 3, y - 3, w + 6, h + 6, '#120c1c'); box(ctx, x, y, w, h, col); };

export function paintProving(g, ws, cx, cy) {
  const ctx = g.ctx;
  g.color(14, 12, 24); g.fill(0, 0, W, H);
  for (let y = Math.floor(cy / 96) * 96; y < cy + H; y += 96) {
    for (let x = Math.floor(cx / 96) * 96; x < cx + W; x += 96) {
      if (x < 0 || y < 192 || x >= MW || y >= MH) continue;
      box(ctx, x - cx, y - cy, 93, 93, ((x + y) / 96) % 2 ? '#3a4672' : '#323c64');
      for (let k = 0; k < 6; k++) box(ctx, x - cx + 9 + (k * 37 + x) % 78, y - cy + 9 + (k * 53 + y) % 78, 3, 3, '#4a5888');
    }
  }
  box(ctx, -cx, 192 - cy, MW, 60, '#241c3c'); // the back wall
  for (let x = 60; x < MW; x += 240) { edged(ctx, x - cx, 204 - cy, 90, 36, '#8a3c50'); box(ctx, x - cx + 9, 219 - cy, 72, 6, '#f0c860'); }
  box(ctx, -cx, 249 - cy, MW, 3, '#f0c860');
}

/** One of the things that takes a blow, its foot at (x, y). */
function thing(ctx, g, b, x, y, clock) {
  const r = SIZE[b.kind], flash = b.hurt > 8, lean = Math.max(-18, Math.min(18, Math.round((b.x - b.hx) * (b.kind === 'dummy' ? 0 : 0.25))));
  box(ctx, x - r, y - 3, r * 2, 9, '#00000055');
  if (b.down) { // in pieces on the floor, until it is put back
    for (let k = 0; k < 9; k++) box(ctx, x - r + (k * 23) % (r * 2), y - 9 + (k * 7) % 12, 9, 6, b.kind === 'pot' ? '#c87850' : '#8a3c50');
    return;
  }
  if (b.kind === 'pot') {
    edged(ctx, x - 15, y - 30, 30, 30, flash ? '#ffffff' : '#c87850'); edged(ctx, x - 9, y - 39, 18, 9, '#a85c3c'); box(ctx, x - 12, y - 24, 24, 3, '#f0c860'); box(ctx, x - 12, y - 27, 6, 18, '#ffffff44');
  } else if (b.kind === 'dummy') {
    box(ctx, x - 3, y - 36, 9, 36, '#6a4428');
    edged(ctx, x - 18, y - 66, 39, 33, flash ? '#ffffff' : '#d8b060'); edged(ctx, x - 12, y - 90, 27, 24, flash ? '#ffffff' : '#e8c878');
    box(ctx, x - 33, y - 60, 15, 6, '#6a4428'); box(ctx, x + 21, y - 60, 15, 6, '#6a4428');
    for (const [ry, rw] of [[-63, 24], [-57, 12]]) box(ctx, x - rw / 2 + 2, y + ry + 3, rw, 3, '#a83c48');
    box(ctx, x - 1, y - 54, 6, 6, '#a83c48'); box(ctx, x - 6, y - 81, 3, 3, '#120c1c'); box(ctx, x + 6, y - 81, 3, 3, '#120c1c');
  } else {
    const wide = b.kind === 'heavy' ? 78 : 45, tall = b.kind === 'heavy' ? 111 : 78, top = y - tall - 18, bx = x - wide / 2 + lean;
    box(ctx, x - 3, top - 45, 6, 9, '#9aa4c8'); // the chain up to the beam
    for (let k = 0; k < 4; k++) box(ctx, x - 3 + lean * k / 4, top - 36 + k * 9, 6, 6, '#9aa4c8');
    edged(ctx, x - 45, top - 54, 90, 9, '#4a3a60');
    const col = flash ? '#ffffff' : b.kind === 'heavy' ? '#6a3ca0' : '#b04454';
    edged(ctx, bx + 3, top, wide - 6, tall, col); edged(ctx, bx, top + 9, wide, tall - 18, col);
    box(ctx, bx + 6, top + 9, 9, tall - 18, '#ffffff33'); box(ctx, bx + wide - 12, top + 9, 9, tall - 18, '#00000044');
    for (const band of [18, tall - 24]) { box(ctx, bx, top + band, wide, 9, '#2a2030'); box(ctx, bx + 6, top + band + 3, wide - 12, 3, '#f0c860'); }
  }
  const up = b.kind === 'heavy' ? 195 : b.kind === 'pot' ? 54 : b.kind === 'dummy' ? 105 : 162;
  box(ctx, x - 24, y - up, 48, 9, '#120c1c'); box(ctx, x - 21, y - up + 3, 42 * Math.max(0, b.hp) / b.max, 3, '#70e890');
  if (b.hurt) g.label(`-${b.last}`, x, y - up - 8 - (16 - b.hurt), 2, rgb(255, 226, 120));
  if (b.taken) g.label(`${b.taken} TAKEN`, x, y + 16, 1, rgb(220, 224, 255));
  if (b.held) g.label('HELD', x, y - up - 8, 1, rgb(150, 210, 255));
}

export function standingProving(g, ws, cx, cy) {
  return ws.bags.map((b, i) => ({ id: `bag ${i}`, y: b.y, draw: () => thing(g.ctx, g, b, b.x - cx, b.y - cy, ws.clock) }));
}

export function shadeProving(g, ws) {
  g.label(`TEST YARD    DAMAGE DONE: ${ws.total}    I: ANY POWER`, W / 2, 24, 2, rgb(255, 226, 140));
}
