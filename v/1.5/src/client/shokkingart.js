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

/** The ground marks and the stake: under everyone. */
export function paintKingGround(g, ws, camX, camY, clock) {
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
  for (const [bx, by, left] of k.blobs) {
    const x = bx - camX, y = by - camY;
    if (left > 0) {
      g.color(255, 220, 120, 130 + 100 * (Math.floor(clock / 4) % 2));
      ring(g, x, y, K.BLOB_R, K.BLOB_R * 0.7, 8);
      g.color(200, 20, 30); block(g, x - 10, y - left * 7 - 10, 20, 20); // the blob, falling
    } else {
      g.color(214, 18, 28, 220 + left * 12);
      for (let i = -3; i <= 3; i++) block(g, x - (4 - Math.abs(i)) * 14, y + i * 12, (4 - Math.abs(i)) * 28, 12);
    }
  }
  if (k.ring) {
    const [rx, ry, gap, age] = k.ring, r = 60 + age * 3.2;
    const open = a => Math.abs(Math.atan2(Math.sin(a - gap), Math.cos(a - gap))) <= K.GAP / 2;
    g.color(214, 18, 28); ring(g, rx - camX, ry - camY, r, r, 20, open);
    g.color(255, 130, 110); ring(g, rx - camX, ry - camY, r - 8, r - 8, 8, open);
  }
  if (k.pools) { // the undertow: dotted where it will drag from, then whirlpools turning in
    const warn = k.t < K.POOL_WARN, grow = clamp(k.t / 24);
    for (const [px, py] of k.pools) {
      const x = px - camX, y = py - camY;
      if (x < -420 || x > VIEW_W + 420 || y < -420 || y > VIEW_H + 420) continue;
      if (warn) { g.color(255, 220, 120, 120 + 100 * (Math.floor(clock / 6) % 2)); ring(g, x, y, K.POOL_DRAG, K.POOL_DRAG, 8, a => Math.floor(a / 0.12) % 2); }
      g.color(70, 4, 12, 200);
      for (let i = -5; i <= 5; i++) block(g, x - (6 - Math.abs(i)) * 14 * grow, y + i * 9 * grow, (6 - Math.abs(i)) * 28 * grow, 9);
      for (let r = 1; r <= 4; r++) {
        g.color(warn ? 150 : 214, 18, 28, warn ? 130 : 235);
        ring(g, x, y, r * 26 * grow, r * 26 * grow, 10, a => Math.floor((a + clock * 0.05 * (5 - r)) / 0.7) % 2 === 0);
      }
    }
  }
  if (k.arcs) { // shok arcs: a dotted line, then current
    const live = k.arcT >= K.arcWarn(k.hits);
    for (const a of k.arcs) {
      for (let i = 2; i * 22 < K.ARC_REACH; i++) {
        const d = i * 22, jit = live ? (((i * 7 + clock) % 5) - 2) * 5 : 0;
        const x = k.x - camX + Math.cos(a) * d - Math.sin(a) * jit, y = k.y - camY + Math.sin(a) * d + Math.cos(a) * jit;
        if (x < -40 || x > VIEW_W + 40 || y < -40 || y > VIEW_H + 40) continue;
        if (live) {
          g.color(120, 200, 255, 200); block(g, x - 16, y - 16, 32, 32);
          g.color(255, 255, 200); block(g, x - 8, y - 8, 16, 16);
        } else if (i % 2) {
          g.color(255, 220, 120, 110 + 120 * (Math.floor(clock / 5) % 2)); block(g, x - 4, y - 4, 8, 8);
        }
      }
    }
  }
  if (k.state === 'aim' || k.state === 'leap') {
    g.color(0, 0, 0, 80);
    for (let i = -4; i <= 4; i++) block(g, k.x - camX - (5 - Math.abs(i)) * 28, k.y - camY + i * 16, (5 - Math.abs(i)) * 56, 16);
    g.color(255, 220, 120, 140 + 100 * (Math.floor(clock / 6) % 2));
    ring(g, k.tx - camX, k.ty - camY, K.LAND_R, K.LAND_R / 1.6, 16);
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
  } else if (k.state === 'spit') {
    const every = [46, 38, 32][k.hits], at = k.t % every;
    breathe(0.09, 0.025);
    if (k.t < every * 4) {
      if (at > every - 12) squash(0.14 * (at - (every - 12)) / 12); // gathers it up
      else if (at >= 1 && at < 14) { squash(-0.2 * Math.sin(at / 14 * Math.PI)); b.tilt -= 0.07 * Math.sin(at / 14 * Math.PI); } // and heaves it out
    }
  } else if (k.state === 'wave') {
    if (k.t < 30) { squash(-0.16 * k.t / 30); b.dy -= 40 * k.t / 30; tremble(3); } // rears up
    else if (k.t < 40) { squash(-0.16 + 0.44 * (k.t - 30) / 10); b.dy -= 40 * (40 - k.t) / 10; } // and slams down
    else squash(0.28 * Math.max(0, 1 - (k.t - 40) / 24) * Math.cos((k.t - 40) * 0.35));
  } else if (k.state === 'arcs') {
    const warn = K.arcWarn(k.hits), at = k.arcT ?? 0;
    if (at < warn) { squash(0.26 * at / warn); tremble(9 * at / warn); } // swells with current
    else { squash(-0.2 * Math.max(0, 1 - (at - warn) / K.ARC_LEN)); b.dy -= 14; tremble(5); }
  } else if (k.state === 'pull') {
    if (k.t < K.POOL_WARN) { squash(0.2 * k.t / K.POOL_WARN); tremble(5 * k.t / K.POOL_WARN); } // draws a breath
    else { squash(-0.08 + Math.sin(clock * 0.2) * 0.06); tremble(2); }
  } else if (k.state === 'aim') {
    const p = clamp(k.t / [34, 26, 20][k.hits]);
    squash(0.3 * p); // crouches to spring
    tremble(7 * p);
  } else if (k.state === 'leap') {
    squash(-0.16 * Math.sin(clamp(k.t / K.LEAP) * Math.PI)); // drawn out while it is fastest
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
  if (k.state === 'spit') {
    const every = [46, 38, 32][k.hits], at = k.t % every, going = k.t < every * 4;
    const gape = !going ? 0.4 : at > every - 12 ? 0.4 - 0.3 * (at - (every - 12)) / 12 : at < 18 ? 1 - at / 30 : 0.4;
    return { gape, phase: clock / 70, wave: 0.5 };
  }
  if (k.state === 'wave') return { gape: k.t < 40 ? 0.4 + 0.6 * clamp(k.t / 30) : 1 - 0.6 * clamp((k.t - 40) / 30), arch: k.t < 40 ? 0.4 * clamp(k.t / 30) : 0.4 * clamp((46 - k.t) / 6), phase: clock / 50, wave: 0.5 };
  if (k.state === 'aim') return { gape: 0.3 + 0.5 * clamp(k.t / 26) };
  if (k.state === 'leap') return { gape: 0.45 + 0.55 * clamp(k.t / K.LEAP), wave: 0.7 };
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
  const up = k.state === 'rise' ? clamp(k.t / K.RISE) : 1;
  const sunk = k.state === 'death' ? clamp((k.t / K.DEATH - 0.5) * 2) : 0; // it slides back under at the very end
  const move = limbs(k, clock), image = shokFrame({ gape: move.gape });
  const b = body(k, clock);
  if (!k.alt && up >= 1) { // its weight on the ground
    g.color(30, 0, 6, Math.round(70 * (1 - sunk)));
    block(g, x - SW * 0.3 * b.sx, y + FOOT - 28, SW * 0.6 * b.sx, 32);
    block(g, x - SW * 0.22 * b.sx, y + FOOT - 44, SW * 0.44 * b.sx, 64);
  }
  if (k.state === 'rise') for (let i = 0; i < 3; i++) spatter(g, x, y + FOOT - 20, (k.t / 34 + i / 3) % 1, 18, SW * 0.5, [204, 16, 28]);
  { // the body
    const shown = Math.max(0.02, up * (1 - sunk));
    // it points the way it lunges, and stays lying that way until the next lunge: it does not swivel after you
    if (k.state === 'rise') faced = Math.PI;
    else if (k.state === 'aim' || k.state === 'leap') faced = Math.atan2(k.ty - k.fy, k.tx - k.fx);
    const lie = swing('shokking', faced), middle = SH / 2 - FOOT;
    // see-through while you are behind it
    const hidden = viewer && Math.hypot(viewer.x - k.x, viewer.y - (k.y - k.alt - middle)) < SW * 0.34;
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
  if (k.state === 'wave' && k.t >= 40 && k.t < 70) spatter(g, x, y + FOOT - 16, (k.t - 40) / 30, 22, SW * 0.5, [214, 18, 28]);
  if (k.state === 'spit') { // the blood going up out of it
    const every = [46, 38, 32][k.hits], at = k.t % every;
    if (k.t < every * 4 && at >= 1 && at < 22) {
      g.color(214, 18, 28);
      for (let i = 0; i < 7; i++) block(g, x + (i - 3) * (10 + at * 3), y - SH * 0.55 - at * (22 - i % 3 * 4) + at * at * 0.4, 20, 28);
    }
  }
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
  for (let i = 0; i < 3; i++) {
    g.color(...(i >= k.hits ? [230, 40, 55] : [70, 40, 44]));
    g.fill(left + 220 + i * 56, 40, 48, 16);
  }
  if (!viewer || k.state === 'death') return;
  const dx = k.x - viewer.x, dy = k.y - viewer.y;
  if (Math.abs(dx) < VIEW_W / 2 && Math.abs(dy) < VIEW_H / 2) return;
  const a = Math.atan2(dy, dx);
  g.color(255, 120, 100);
  for (let i = 0; i < 4; i++) g.fill(Math.round(VIEW_W / 2 + Math.cos(a) * (200 + i * 14)) - 5, Math.round(VIEW_H / 2 + Math.sin(a) * (200 + i * 14)) - 5, 10, 10);
}
