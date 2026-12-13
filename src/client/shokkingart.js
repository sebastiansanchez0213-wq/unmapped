// How the Shokking looks (sim/shokking.js): the shok (shokart.js), much bigger, squashed and stretched by what it
// is doing, with its blood marks, its ring and the bait stake that calls it.

import { VIEW_W, VIEW_H } from '../sim/space.js';
import * as K from '../sim/shokking.js';
import { rgb } from './g.js';
import { shokFrame, swing, slither } from './shokart.js';

const SW = 560, SH = 252; // a shok's 240 by 108 made bigger: even stood on end it fits the 640 of the screen
const FOOT = 33; // how far below its spot its feet are drawn
const clamp = v => Math.max(0, Math.min(1, v));

const block = (g, x, y, w, h) => g.fill(Math.round(x / 4) * 4, Math.round(y / 4) * 4, w, h);

/** A flat ring of square blocks. */
function ring(g, x, y, rx, ry, size, skip) {
  const n = Math.max(24, Math.round((rx + ry) / 12));
  for (let i = 0; i < n; i++) {
    const a = Math.PI * 2 * i / n;
    if (skip?.(a)) continue;
    block(g, x + Math.cos(a) * rx - size / 2, y + Math.sin(a) * ry - size / 2, size, size);
  }
}

/** The shok curled up, nose to tail: a great toothed wheel of rings, turning as fast as it goes. */
function wheel(g, k, x, y, clock) {
  const R = K.WHEEL_R, spin = clock * (k.vx < 0 ? -0.34 : 0.34), P = 6;
  g.color(30, 0, 6, 110); block(g, x - R, y + 24, R * 2, 24); block(g, x - R * 0.7, y + 16, R * 1.4, 40);
  for (let t = 4; t >= 1; t--) { g.color(214, 18, 28, 120 - t * 24); for (let i = -3; i <= 3; i++) block(g, x - k.vx * t * 5 - R * 0.6, y - 40 - k.vy * t * 5 + i * 22, R * 1.2, 10); }
  for (let j = -R; j <= R; j += P) for (let i = -R; i <= R; i += P) {
    const d = Math.hypot(i, j);
    if (d > R) continue;
    const a = Math.atan2(j, i) - spin + d / 34, band = ((Math.floor(a / (Math.PI / 6)) % 2) + 2) % 2;
    g.color(...(d > R - P * 2 ? [58, 4, 12] : d < R * 0.18 ? [30, 4, 8] : d < R * 0.34 ? (band ? [250, 232, 208] : [110, 10, 22]) : band ? [204, 30, 42] : [156, 14, 30]));
    g.fill(Math.round((x + i) / P) * P, Math.round((y - 30 + j) / P) * P, P, P);
  }
  g.color(255, 150, 140, 200); for (let i = 0; i < 6; i++) block(g, x + Math.cos(-2.4 + i * 0.16) * R * 0.76 - 4, y - 30 + Math.sin(-2.4 + i * 0.16) * R * 0.76 - 4, 8, 8); // its shine
  for (let n = 0; n < 12; n++) { // the spines all round
    const a = spin + n * Math.PI / 6;
    for (let s = 0; s < 4; s++) { g.color(...(s < 3 ? [236, 220, 190] : [255, 255, 255])); const r = R + s * 7, w = 12 - s * 3; block(g, x + Math.cos(a) * r - w / 2, y - 30 + Math.sin(a) * r - w / 2, w, w); }
  }
}

/** The ground marks and the stake: under everyone. */
export function paintKingGround(g, ws, camX, camY, clock, players = []) {
  if (ws.stake) {
    const x = ws.stake[0] - camX, y = ws.stake[1] - camY;
    if (x > -80 && x < VIEW_W + 80 && y > -80 && y < VIEW_H + 120) {
      g.color(40, 10, 14, 140); block(g, x - 20, y + 4, 40, 8);
      g.color(150, 128, 104); block(g, x - 6, y - 56, 12, 64);
      g.color(226, 216, 190); block(g, x - 6, y - 56, 6, 60);
      block(g, x - 18, y - 68, 36, 14);
      g.color(30, 8, 10); block(g, x - 12, y - 64, 8, 8); block(g, x + 4, y - 64, 8, 8);
      g.color(210, 40, 40); block(g, x + 8, y - 40, 12, 20 + (Math.floor(clock / 20) % 2) * 4);
      if (!ws.king) g.label(ws.meat >= 1 ? 'BAIT STAKE  (E)' : 'BAIT STAKE', x, y - 90, 1, rgb(255, 200, 190));
    }
  }
  const k = ws.king;
  if (!k) return;
  const sx = k.x - camX, sy = k.y - camY, blink = Math.floor(clock / 5) % 2;
  const pad = (x, y, rx, ry, col) => { g.color(...col); for (let i = -5; i <= 5; i++) { const w = rx * Math.sqrt(1 - (i / 5.6) ** 2); block(g, x - w, y + i * ry / 5.5 - ry / 11, w * 2, ry / 5.5 + 4); } };
  if (k.state === 'roll' && k.t - (k.from ?? 0) <= K.AIM) { // where the wheel is about to go: white once it is fixed
    const age = k.t - (k.from ?? 0), fixed = age > K.LOCK, c = Math.cos(k.a ?? 0), s = Math.sin(k.a ?? 0);
    for (let d = 110; d < 900; d += 36) {
      const on = fixed || Math.floor((d - clock * 4) / 72) % 2;
      for (const side of [-1, 1]) {
        g.color(...(fixed ? [255, 255, 255, 230] : [255, 190, 80, on ? 220 : 90]));
        block(g, sx + c * d - s * side * K.WHEEL_R * 0.8 - 8, sy + s * d + c * side * K.WHEEL_R * 0.8 - 8, 16, 16);
      }
      if (d % 108 === 2) { g.color(255, 80, 80, 210); for (let i = 0; i < 4; i++) for (const side of [-1, 1]) block(g, sx + c * (d - i * 12) - s * side * i * 14 - 6, sy + s * (d - i * 12) + c * side * i * 14 - 6, 12, 12); }
    }
  }
  for (const [yx, yy, age] of k.young ?? []) { // the brood
    const x = yx - camX, y = yy - camY;
    if (age < 0) continue;
    if (age >= K.YOUNG_END) { g.color(214, 18, 28, 230); for (let i = 0; i < 14; i++) { const a = i * 0.449, r = K.YOUNG_POP * (0.6 + (i % 3) * 0.2); block(g, x + Math.cos(a) * r - 8, y + Math.sin(a) * r * 0.7 - 8, 16, 16); } pad(x, y, 56, 34, [255, 120, 100, 210]); continue; }
    const swelling = age >= K.YOUNG_SWELL, w = age < K.YOUNG_HATCH ? 10 + age / 3 : swelling ? 24 + (age - K.YOUNG_SWELL) / 2 + blink * 6 : 24, hop = swelling || age < K.YOUNG_HATCH ? 0 : Math.abs(Math.sin(clock * 0.3 + yx)) * 10;
    if (swelling) { g.color(255, 220, 120, 140 + blink * 100); ring(g, x, y, K.YOUNG_POP, K.YOUNG_POP * 0.7, 8); }
    g.color(20, 4, 8, 150); block(g, x - w, y + 4, w * 2, 8);
    g.color(60, 6, 12); block(g, x - w - 4, y - w - hop - 4, w * 2 + 8, w + 12);
    g.color(...(swelling && blink ? [255, 170, 140] : [190, 40, 56])); block(g, x - w, y - w - hop, w * 2, w + 4);
    g.color(236, 110, 110); block(g, x - w + 4, y - w - hop, w, 4);
    g.color(250, 240, 220); for (let i = -2; i <= 2; i++) block(g, x + i * 8 - 2, y - hop - 4, 4, 8);
  }
  if (k.state === 'tongue' && k.lick) {
    const q = k.lick, c = Math.cos(q.a), s = Math.sin(q.a), live = q.t >= K.LICK_WARN, p = q.who === null ? null : players.find(o => o.id === q.who);
    const len = p ? Math.hypot(p.x - k.x, p.y - k.y) : K.LICK_LEN * (live ? clamp((q.t - K.LICK_WARN) / 6) : 1), a = p ? Math.atan2(p.y - k.y, p.x - k.x) : q.a;
    for (let d = 60; d < len; d += live ? 14 : 30) {
      const x = sx + Math.cos(a) * d, y = sy + Math.sin(a) * d;
      if (live) { g.color(90, 0, 20); block(g, x - 16, y - 14, 32, 28); g.color(232, 90, 130); block(g, x - 12, y - 10, 24, 20); g.color(255, 170, 190); block(g, x - 8, y - 10, 12, 4); }
      else { g.color(255, 220, 120, 110 + blink * 130); block(g, x - s * K.LICK_HALF - 4, y + c * K.LICK_HALF - 4, 8, 8); block(g, x + s * K.LICK_HALF - 4, y - c * K.LICK_HALF - 4, 8, 8); }
    }
    if (p) g.label('RUN AWAY!', p.x - camX, p.y - camY - 90, 2, rgb(255, 150, 180));
  }
  if (k.state === 'islands' && k.isles) {
    const at = k.tide ?? 0, flood = at >= K.ISLE_WARN, rise = clamp(at / K.ISLE_WARN);
    g.color(160, 6, 24, flood ? 200 : Math.round(90 * rise)); g.fill(0, 0, VIEW_W, VIEW_H);
    for (let i = 0; i < 40; i++) { g.color(255, 90, 90, flood ? 200 : 90); block(g, (i * 263 + clock * 3) % VIEW_W, (i * 149 + Math.sin(clock * 0.05 + i) * 30 + VIEW_H) % VIEW_H, 28, 6); }
    const r = K.isleR(k.hits);
    for (const [ix, iy] of k.isles) {
      const x = ix - camX, y = iy - camY;
      pad(x, y + 6, r + 10, (r + 10) / 1.4, [60, 6, 12, 255]); pad(x, y, r, r / 1.4, [206, 110, 100, 255]); pad(x - 6, y - 6, r * 0.6, r * 0.38, [236, 160, 140, 255]);
      g.color(255, 236, 170, 160 + blink * 90); ring(g, x, y, r + 14, (r + 14) / 1.4, 8);
    }
  }
  if (k.state === 'burrow') {
    const run = K.tunnelTime(k.hits), swell = clamp((k.t - run) / K.SWELL);
    if (swell > 0) { g.color(255, 220, 120, 140 + blink * 100); ring(g, sx, sy, K.BURST_R, K.BURST_R / 1.4, 16); }
    const r = 60 + swell * 90;
    pad(sx, sy + 8, r, r * 0.55, [40, 8, 12, 220]); pad(sx, sy - 6 - swell * 20, r * 0.75, r * 0.4, [150, 70, 74, 255]); pad(sx - 8, sy - 14 - swell * 26, r * 0.4, r * 0.2, [200, 108, 100, 255]);
    g.color(100, 20, 30); for (let i = 0; i < 9; i++) { const a = i * 0.7 + Math.floor(clock / 6), d = r * (0.7 + (i % 3) * 0.2); block(g, sx + Math.cos(a) * d, sy + Math.sin(a) * d * 0.55 - (clock + i * 7) % 16, 10, 10); }
  }
}
/**
 * What its body is doing: how wide and tall it is drawn (`sx`, `sy`), how far it leans (`tilt`) and how far it is jerked
 * from its spot (`dx`, `dy`). All taken from its state, so it is the same for everyone.
 */
function body(k, clock) {
  const b = { sx: 1, sy: 1, tilt: 0, dx: 0, dy: 0 };
  const squash = n => { b.sy *= 1 - n; b.sx *= 1 + n * 0.7; };
  const tremble = n => { b.dx += clock % 4 < 2 ? n : -n; };
  const breathe = (rate, n) => squash(Math.sin(clock * rate) * n);
  if (k.state === 'rise') {
    tremble(10 * (1 - k.t / K.RISE) + 2);
    squash(-0.1 * Math.sin(clamp((k.t / K.RISE - 0.6) / 0.4) * Math.PI)); // a roar as it clears the blood
  } else if (k.state === 'roll') { // drawing itself in, to spring
    squash(0.34 * clamp((k.t - (k.from ?? 0)) / K.AIM)); tremble(6);
  } else if (k.state === 'brood') {
    if (k.t < 90) { squash(Math.sin(k.t * 0.45) * 0.16); tremble(6); } else breathe(0.08, 0.04);
  } else if (k.state === 'tongue') {
    const q = k.lick;
    if (q && q.t < K.LICK_WARN) { squash(0.22 * q.t / K.LICK_WARN); tremble(5); } else { squash(-0.14); tremble(2); }
  } else if (k.state === 'islands') {
    if ((k.tide ?? 0) < K.ISLE_WARN) { squash(0.3 * (k.tide ?? 0) / K.ISLE_WARN); tremble(7); } else { squash(-0.2); b.dy -= 24; }
  } else if (k.state === 'aim') { // (only the Puppet Master's memory of it still springs)
    squash(0.25); tremble(6);
  } else if (k.state === 'leap') {
    squash(-0.14);
  } else if (k.state === 'stranded') {
    squash(0.13);
    if (k.mood === 0) breathe(0.07, 0.05);
    else if (k.mood === 1) { squash(-0.12 * clamp((k.t % 170 - 100) / 40)); tremble(12); } // swells before it lashes
    else { b.tilt = Math.sin(clock * 0.45) * 0.17; b.dy -= Math.abs(Math.sin(clock * 0.45)) * 50; squash(Math.sin(clock * 0.9) * 0.12); }
    if (k.cut > 0) { tremble(4); squash(0.03 * (clock % 6 < 3 ? 1 : 0)); }
  } else if (k.state === 'death') {
    const p = clamp(k.t / K.DEATH);
    squash(0.68 * p * p);
    b.tilt = Math.sin(k.t * 0.2) * 0.18 * (1 - p);
    tremble(10 * (1 - p));
  }
  if (k.thud > 0) { const p = k.thud / K.THUD; squash(0.34 * p * Math.cos((1 - p) * 9)); }
  if (k.pain > 0) { const p = k.pain / K.PAIN; b.tilt += Math.sin(k.pain * 0.9) * 0.14 * p; b.dy -= 60 * Math.sin(p * Math.PI); }
  return b;
}

/** How its own body moves under that: the arch of its back, its jaws, and the wriggle running down it. */
function limbs(k, clock) {
  if (k.state === 'rise') return { gape: 0.3 + 0.7 * clamp((k.t / K.RISE - 0.6) * 4), phase: clock / 34, wave: 1 };
  if (k.state === 'roll') return { gape: 0.7, phase: clock / 40, wave: 0.4 };
  if (k.state === 'brood') return { gape: k.t < 90 ? 0.6 + Math.sin(k.t * 0.45) * 0.4 : 0.35, phase: clock / 50, wave: 0.6 };
  if (k.state === 'tongue') return { gape: 1, phase: clock / 60, wave: 0.3 };
  if (k.state === 'islands') return { gape: 0.8, phase: clock / 30, wave: 0.9 };
  if (k.state === 'aim' || k.state === 'leap') return { gape: 0.8, wave: 0.7 };
  if (k.state === 'death') { const p = clamp(k.t / K.DEATH); return { gape: 1 - p, phase: clock / 24, wave: 1 - p }; }
  if (k.mood === 2) return { gape: 1, phase: clock / 16, wave: 1 };
  if (k.mood === 1) return { gape: 0.65, phase: clock / 26, wave: 0.75 };
  return { gape: 0.3 + Math.sin(clock * 0.07) * 0.15, phase: clock / 90, wave: 0.25 }; // lying there, panting
}

/** Square gobbets thrown out round (x, y): `p` runs from 0 to 1. */
function spatter(g, x, y, p, n, reach, colour) {
  g.color(...colour, Math.round(255 * (1 - p * p)));
  for (let i = 0; i < n; i++) {
    const a = Math.PI * 2 * i / n + i % 3 * 0.2, far = reach * (0.35 + 0.65 * Math.sin(p * Math.PI / 2)) * (1 - i % 4 * 0.09);
    const size = 24 - i % 3 * 6;
    block(g, x + Math.cos(a) * far - size / 2, y + Math.sin(a) * far * 0.45 - Math.sin(p * Math.PI) * (40 + i % 5 * 18), size, size);
  }
}

let faced = Math.PI; // the way it last turned to

/** The creature itself, over the ground and the walkers behind it. */
export function paintKing(g, ws, camX, camY, clock, viewer) {
  const k = ws.king;
  if (!k) return;
  const x = k.x - camX, y = k.y - camY, ctx = g.ctx;
  const under = k.state === 'burrow'; // only the ground moves
  if (under) return;
  if (k.state === 'roll' && k.t - (k.from ?? 0) > K.AIM) return wheel(g, k, x, y, clock);
  const up = k.state === 'rise' ? clamp(k.t / K.RISE) : 1;
  const sunk = k.state === 'death' ? clamp((k.t / K.DEATH - 0.5) * 2) : 0; // it slides back under at the very end
  const move = limbs(k, clock), image = shokFrame({ gape: move.gape });
  const b = body(k, clock);
  if (up >= 1) { // its weight on the ground
    g.color(30, 0, 6, Math.round(70 * (1 - sunk)));
    block(g, x - SW * 0.3 * b.sx, y + FOOT - 28, SW * 0.6 * b.sx, 32);
    block(g, x - SW * 0.22 * b.sx, y + FOOT - 44, SW * 0.44 * b.sx, 64);
  }
  if (k.state === 'rise') for (let i = 0; i < 3; i++) spatter(g, x, y + FOOT - 20, (k.t / 34 + i / 3) % 1, 18, SW * 0.5, [204, 16, 28]);
  { // the body
    const shown = Math.max(0.02, up * (1 - sunk));
    // it points the way it lunges, and stays lying that way until the next lunge: it does not swivel after you
    if (k.state === 'rise') faced = Math.PI;
    else if (k.state === 'tongue' && k.lick) faced = k.lick.a;
    else if (k.state === 'aim' || k.state === 'leap') faced = Math.atan2(k.ty - k.fy, k.tx - k.fx);
    const lie = swing('shokking', faced), middle = SH / 2 - FOOT;
    // see-through while you are behind it
    const hidden = viewer && Math.hypot(viewer.x - k.x, viewer.y - (k.y - middle)) < SW * 0.34;
    const flash = k.pain > 0 && k.pain % 8 < 4;
    ctx.save();
    ctx.globalAlpha = (hidden ? 0.62 : 1) * (flash ? 0.55 : 1) * (1 - sunk * 0.6);
    ctx.imageSmoothingEnabled = false;
    ctx.translate(x + b.dx, y - middle + b.dy); // (its middle: it turns about this)
    ctx.rotate(lie.angle + b.tilt);
    const grown = 0.35 + 0.65 * shown; // it swells up out of the blood, and shrinks back under (turned any way)
    ctx.scale((lie.mirror ? -b.sx : b.sx) * grown, b.sy * grown);
    ctx.globalAlpha *= Math.min(1, shown * 1.4);
    slither(ctx, image, SW, SH, { clock, wave: move.wave ?? 0, rate: move.wave > 0.8 ? 0.17 : 0.1, bend: k.state === 'stranded' || k.state === 'death' ? 0 : lie.bend });
    // its crown, on its head, so there is no mistaking which shok this is; it rides the body
    if (up > 0.9 && sunk === 0) {
      const cx = -138, cy = -SH * 0.22 + (k.state === 'death' ? clamp(k.t / 60) ** 2 * 200 : 0); // and falls off at the end
      g.color(255, 206, 80);
      block(g, cx - 28, cy, 56, 10);
      for (let i = -2; i <= 2; i++) block(g, cx + i * 13 - 4, cy - (i % 2 ? 9 : 17), 8, i % 2 ? 12 : 20);
      g.color(255, 240, 170); block(g, cx - 28, cy, 56, 4);
      g.color(210, 30, 50); block(g, cx - 4, cy + 4, 8, 6);
    }
    ctx.restore();
    if (flash) spatter(g, x, y - SH * 0.3, 1 - k.pain / K.PAIN, 14, SW * 0.34, [240, 30, 44]);
  }
  if (k.thud > 0) spatter(g, x, y + FOOT - 16, 1 - k.thud / K.THUD, 26, SW * 0.56, [150, 100, 84]);
  if (k.state === 'death') for (let i = 0; i < 2; i++) spatter(g, x, y + FOOT - 20, (k.t / 46 + i / 2) % 1, 16, SW * 0.52, [190, 14, 26]);
  if (k.state === 'stranded') {
    const words = k.mood === 2 ? 'LOOK OUT!' : k.cut > 0 ? 'CUTTING...' : 'HOLD E';
    g.label(words, x, y + 62, 2, k.mood === 2 ? rgb(255, 120, 100) : '#fff');
    g.color(20, 6, 8, 220); block(g, x - 80, y + 78, 160, 12);
    g.color(255, 224, 130); block(g, x - 76, y + 80, Math.max(0, 152 * k.cut / K.CUT), 8);
  }
}

export function hudKing(g, ws, viewer) {
  const k = ws.king;
  if (!k) return;
  const left = VIEW_W / 2 - 200;
  g.color(24, 4, 8, 220); g.fill(left, 30, 400, 34);
  g.color(180, 30, 50); g.fill(left, 30, 400, 3);
  g.label('THE SHOKKING', left + 100, 40, 2, rgb(255, 210, 200));
  for (let i = 0; i < K.HITS; i++) {
    g.color(...(i >= k.hits ? [230, 40, 55] : [70, 40, 44]));
    g.fill(left + 216 + i * 44, 40, 38, 16);
  }
  if (!viewer || k.state === 'death') return;
  const dx = k.x - viewer.x, dy = k.y - viewer.y;
  if (Math.abs(dx) < VIEW_W / 2 && Math.abs(dy) < VIEW_H / 2) return;
  const a = Math.atan2(dy, dx);
  g.color(255, 120, 100);
  for (let i = 0; i < 4; i++) g.fill(Math.round(VIEW_W / 2 + Math.cos(a) * (200 + i * 14)) - 5, Math.round(VIEW_H / 2 + Math.sin(a) * (200 + i * 14)) - 5, 10, 10);
}
