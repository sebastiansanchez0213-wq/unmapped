// Swarm.paint: a carpet of black microbots that never lies still, the loose moat, the bridges that pour across it,
// the towers, walls, arches and walking things that gather and let go, the nodes, and the core. Everything is square
// bots, drawn a few pixels at a time. (This file only draws: the shapes are worked out in sim/swarm.js.)

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as M from '../sim/swarm.js';
import { hash, noise } from '../sim/smallplanet.js';
import { rgb } from './g.js';
import { pixels, holdBar } from './planetdraw.js';

const FLOOR = [rgb(8, 9, 13), rgb(12, 13, 19), rgb(17, 19, 27), rgb(24, 27, 38), rgb(34, 38, 52)];
const VOID = [rgb(2, 3, 6), rgb(5, 7, 12), rgb(10, 14, 24)];
const PLATE = [rgb(26, 30, 42), rgb(34, 40, 56), rgb(44, 52, 72)];
const BODY = rgb(14, 15, 22), SIDE = rgb(22, 24, 34), TOP = rgb(56, 62, 84);
// its mood shows in the colour of its glints and lights: cold blue calm, green helpful, red hostile, yellow playful
const MOOD_RGB = { calm: [90, 200, 255], helpful: [110, 255, 150], hostile: [255, 80, 70], playful: [255, 210, 80] };
let GLINT = rgb(90, 200, 255), LIT = rgb(110, 230, 255), MOOD = MOOD_RGB.calm;
const tint = ws => { MOOD = MOOD_RGB[ws.mood?.kind ?? 'calm']; GLINT = rgb(...MOOD); LIT = rgb(...MOOD.map(v => Math.min(255, v + 40))); };
const S = 6, HS = 4; // a bot's width, and what one step of height is

// ---- the shapes: lists of [gx, gy, z0, z1] bots, in the order they are drawn (back to front) ----

const make = f => { const out = []; f((gx, gy, z0, z1) => out.push([gx, gy, z0, z1])); return out.sort((a, b) => a[1] - b[1] || a[0] - b[0]); };
const SHAPE = {
  tower: make(put => { for (let gx = -3; gx <= 3; gx++) for (let gy = -3; gy <= 3; gy++) { const r = gx * gx + gy * gy; if (r <= 10) put(gx, gy, 0, 13 - Math.floor(r / 2)); } }),
  spire: make(put => { for (let gx = -1; gx <= 1; gx++) for (let gy = -1; gy <= 1; gy++) { const r = gx * gx + gy * gy; if (r <= 1) put(gx, gy, 0, 20 - r * 6); } }),
  wallH: make(put => { for (let gx = -13; gx <= 13; gx++) for (let gy = -2; gy <= 1; gy++) put(gx, gy, 0, 8 + (Math.abs(gx) % 5 === 0 ? 1 : 0)); }),
  wallV: make(put => { for (let gy = -13; gy <= 13; gy++) for (let gx = -2; gx <= 1; gx++) put(gx, gy, 0, 8 + (Math.abs(gy) % 5 === 0 ? 1 : 0)); }),
  archH: make(put => {
    for (const px of [-11, 11]) for (let gx = -1; gx <= 1; gx++) for (let gy = -1; gy <= 1; gy++) put(px + gx, gy, 0, 12);
    for (let gx = -10; gx <= 10; gx++) for (let gy = -1; gy <= 1; gy++) put(gx, gy, 12 - Math.floor(Math.max(0, 6 - Math.abs(gx) * 0.6)), 14);
  }),
  archV: make(put => {
    for (const py of [-11, 11]) for (let gx = -1; gx <= 1; gx++) for (let gy = -1; gy <= 1; gy++) put(gx, py + gy, 0, 12);
    for (let gy = -10; gy <= 10; gy++) for (let gx = -1; gx <= 1; gx++) put(gx, gy, 12 - Math.floor(Math.max(0, 6 - Math.abs(gy) * 0.6)), 14);
  }),
  ramp: make(put => { for (let gx = -8; gx <= 8; gx++) for (let gy = -3; gy <= 3; gy++) put(gx, gy, 0, 1 + Math.floor((gx + 8) / 4)); }),
};
const legs = [0, 1].map(frame => make(put => { for (const gx of [-3, -1, 2, 4]) for (const gy of [-1, 1]) if ((gx + gy + frame) % 2 === 0) put(gx, gy, 0, 4); }));
const BEAST = make(put => { for (let gx = -4; gx <= 4; gx++) for (let gy = -1; gy <= 1; gy++) put(gx, gy, 4, 8); });
const HEAD = make(put => { for (let gx = 5; gx <= 6; gx++) for (let gy = -1; gy <= 0; gy++) put(gx, gy, 5, 10); });

/** One shape standing at (x, y) on the screen, `grow` of the way formed. Bots that are not in yet hang loose above it. */
function draw(g, cells, x, y, grow, t, key, flip = false) {
  const lift = (1 - grow) * 26;
  for (const [gx0, gy, z0, z1] of cells) {
    const gx = flip ? -gx0 : gx0, n = hash(gx0, gy, key);
    if (n > grow * 1.1) continue; // not gathered yet
    const loose = (1 - grow) * (6 + n * 14), wob = grow < 1 ? Math.round(Math.sin(t / 5 + n * 40) * loose / 4) : 0;
    const px = Math.round(x + gx * S) + wob, base = Math.round(y + gy * S * 0.8 - lift * n);
    const top = base - Math.round(z1 * HS * Math.max(0.2, grow)), bottom = base - Math.round(z0 * HS * Math.max(0.2, grow));
    g.color(BODY); g.fill(px, top, S, Math.max(1, bottom - top));
    g.color(SIDE); g.fill(px + S - 2, top + 2, 2, Math.max(0, bottom - top - 2));
    g.color(TOP); g.fill(px, top, S, 2);
    if (hash(gx0, gy, key + Math.floor(t / 9)) > 0.97) { g.color(LIT); g.fill(px + 2, top, 2, 2); }
  }
  if (grow < 0.98) { // the rest of them, on their way in
    for (let k = 0; k < 7; k++) {
      const a = t / 12 + k * 0.9 + hash(k, 3, key) * 6, r = (1 - grow) * 60 + 10;
      g.color(k % 3 ? TOP : LIT); g.fill(Math.round(x + Math.cos(a) * r), Math.round(y - 14 + Math.sin(a) * r * 0.5), 3, 3);
    }
  }
}

/** The cells for a shape in a given spot: walls and arches lie one way or the other. */
const cellsFor = (kind, ang) => {
  const along = Math.abs(Math.cos(ang)) >= Math.abs(Math.sin(ang));
  return kind === 'wall' ? (along ? SHAPE.wallH : SHAPE.wallV) : kind === 'arch' ? (along ? SHAPE.archH : SHAPE.archV) : SHAPE[kind];
};

/** A walking shape: where it is, which way it faces, and its stride. */
function drawBeast(g, x, y, grow, t, key, facingLeft) {
  const frame = Math.floor(t / 10) % 2;
  draw(g, legs[frame], x, y, grow, t, key + 1, facingLeft);
  draw(g, BEAST, x, y, grow, t, key + 2, facingLeft);
  draw(g, HEAD, x, y, grow, t, key + 3, facingLeft);
}

// ---- the ground ----

export function paintSwarm(g, ws, cx, cy, clock) {
  const t = ws.t ?? clock;
  tint(ws);
  pixels(g, 8, cx, cy, (i, j) => {
    const x = i * 8 + 4, y = j * 8 + 4;
    const r = Math.hypot(x - M.CORE.x, y - M.CORE.y);
    if (r > M.R_IN && r < M.R_OUT) { // the loose swarm: a dark pool of bots that will not hold
      if (M.onBridge(ws, x, y)) {
        const edge = Math.abs(((x - M.CORE.x) * (Math.abs(x - M.CORE.x) > Math.abs(y - M.CORE.y) ? 0 : 1)) + ((y - M.CORE.y) * (Math.abs(x - M.CORE.x) > Math.abs(y - M.CORE.y) ? 1 : 0)));
        return hash(i, j, 640 + Math.floor(t / 12)) > 0.985 ? GLINT : (i + j) % 2 ? PLATE[1] : edge > M.BRIDGE_HALF - 10 ? PLATE[2] : PLATE[0];
      }
      const eddy = noise(x / 70 + Math.cos(t / 90) * 2, y / 70 + t / 70, 631);
      return hash(i, j, 632 + Math.floor(t / 7)) > 0.965 ? GLINT : eddy > 0.62 ? VOID[2] : eddy > 0.4 ? VOID[1] : VOID[0];
    }
    const flow = noise(x / 120 + t * 0.006, y / 120, 601);
    const band = Math.sin((x * 0.7 + y * 0.5) / 210 - t * 0.025);
    let k = flow > 0.66 ? 3 : flow > 0.5 ? 2 : flow > 0.32 ? 1 : 0;
    if (band > 0.94) k = Math.min(4, k + 2);
    if (hash(i, j, 603 + Math.floor(t / 16)) > 0.992) return GLINT;
    return FLOOR[k];
  });

  // the carpet is made of bots: a grid of 12 px machines on the dry ground, each with a lit top, a dark seam and (now and
  // then) a blinking eye, creeping about by a pixel as the swarm settles. (Not over the moat: that is loose.)
  {
    const B = 12, ctx = g.ctx;
    for (let j = Math.floor(cy / B); j <= (cy + H) / B; j++) {
      for (let i = Math.floor(cx / B); i <= (cx + W) / B; i++) {
        const wx = i * B + 6, wy = j * B + 6, r = Math.hypot(wx - M.CORE.x, wy - M.CORE.y);
        if (r > M.R_IN - 30 && r < M.R_OUT + 30) continue;
        const n = hash(i, j, 611), shuffle = Math.floor(t / 20 + n * 9) % 5 === 0 ? 3 : 0;
        const px = i * B - cx + (n > 0.5 ? shuffle : 0), py = j * B - cy + (n <= 0.5 ? shuffle : 0);
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(px + B - 3, py, 3, B); ctx.fillRect(px, py + B - 3, B, 3); // the seams
        ctx.fillStyle = n > 0.7 ? 'rgba(60,70,96,0.55)' : 'rgba(40,46,66,0.5)'; ctx.fillRect(px, py, B - 3, 3); // the lit top
        if (n > 0.93) { ctx.fillStyle = Math.floor(t / 14 + n * 50) % 6 < 2 ? LIT : GLINT; ctx.fillRect(px + 3, py + 6, 3, 3); } // an eye
        else if (n < 0.05) { ctx.fillStyle = 'rgba(70,80,110,0.6)'; ctx.fillRect(px + 3, py + 3, 3, 3); } // a plate
      }
    }
  }

  // streams of bots, flowing the way they carry you
  for (const s of ws.streams ?? []) {
    if (t >= s.until) continue;
    const fade = Math.min(1, (t - s.at) / 30, (s.until - t) / 30), col = MOOD_RGB[s.mood];
    for (let k = 0; k < 46; k++) {
      const along = (k * 53 + (t - s.at) * 4.5) % M.STREAM_LEN, side = (hash(k, 5, 650) - 0.5) * 2 * M.STREAM_HALF;
      const x = s.x + s.dx * along - s.dy * side - cx, y = s.y + s.dy * along + s.dx * side - cy;
      if (x < -10 || y < -10 || x > W + 10 || y > H + 10) continue;
      g.color(...col, Math.round(230 * fade)); g.fill(Math.round(x / 4) * 4, Math.round(y / 4) * 4, 4, 4);
      g.color(...col, Math.round(90 * fade)); g.fill(Math.round((x - s.dx * 12) / 4) * 4, Math.round((y - s.dy * 12) / 4) * 4, 4, 4);
    }
  }

  // the current: chevrons of bots that flow toward the next thing the story needs, on a fixed grid of the ground
  const goal = M.flowGoal(ws), col = MOOD_RGB[ws.mood?.kind ?? 'calm'];
  const GRID = 110;
  for (let j = goal ? Math.floor(cy / GRID) - 1 : 0; goal && j <= Math.floor((cy + H) / GRID) + 1; j++) {
    for (let i = Math.floor(cx / GRID) - 1; i <= Math.floor((cx + W) / GRID) + 1; i++) {
      const wx = i * GRID + hash(i, j, 610) * 60, wy = j * GRID + hash(j, i, 611) * 60;
      const dx = goal.x - wx, dy = goal.y - wy, d = Math.hypot(dx, dy);
      if (d < M.CURRENT_STOP + 90 || d < 1) continue;
      const ux = dx / d, uy = dy / d, along = ((t * 2.4 + hash(i, j, 612) * GRID) % GRID);
      const hx = wx + ux * along - cx, hy = wy + uy * along - cy;
      if (hx < -12 || hy < -12 || hx > W + 12 || hy > H + 12) continue;
      const fade = Math.min(1, along / 30, (GRID - along) / 30);
      g.color(...col, Math.round(200 * fade)); g.fill(Math.round(hx / 4) * 4, Math.round(hy / 4) * 4, 4, 4);
      g.color(...col, Math.round(70 * fade)); g.fill(Math.round((hx - ux * 10) / 4) * 4, Math.round((hy - uy * 10) / 4) * 4, 4, 4);
    }
  }

  // a drop on the ground: the bots pile up round it, and grow into a mound
  for (const b of ws.bait ?? []) {
    const grow = Math.min(1, (t - b.at) / 60), bx = b.x - cx, by = b.y - cy;
    if (bx < -90 || by < -90 || bx > W + 90 || by > H + 90) continue;
    for (let k = 0; k < 40; k++) {
      const a = hash(k, 1, 660) * Math.PI * 2, r = Math.sqrt(hash(k, 2, 661)) * 46 * grow + 4;
      const x = bx + Math.cos(a + t / 40) * r, y = by + Math.sin(a + t / 40) * r * 0.5;
      g.color(k % 4 ? BODY : GLINT); g.fill(Math.round(x / 4) * 4, Math.round(y / 4) * 4 - Math.round((1 - r / 50) * 5), 6, 4);
    }
  }

  // a shove: the swarm parts in a ring of bright bots that widens out from you
  for (const s of ws.shoves ?? []) {
    if (t >= s.until) continue;
    const age = (t - s.at) / (s.until - s.at), r = age * M.SHOVE_RANGE, fade = 1 - age, sx = s.x - cx, sy = s.y - cy;
    for (let k = 0; k < 36; k++) {
      const a = k / 36 * Math.PI * 2;
      g.color(150, 240, 255, Math.round(230 * fade)); g.fill(Math.round((sx + Math.cos(a) * r) / 4) * 4, Math.round((sy + Math.sin(a) * r * 0.5) / 4) * 4, 8, 8);
    }
  }

  // the nodes
  for (const n of M.NODES) {
    const x = n.x - cx, y = n.y - cy;
    if (x < -60 || y < -80 || x > W + 60 || y > H + 60) continue;
    const lit = ws.called[n.i], pulse = Math.floor(t / 14 + n.i) % 3;
    g.color(...(lit ? [60, 190, 240] : [24, 80, 110])); g.fill(x - 14, y - 4, 28, 6);
    g.color(BODY); g.fill(x - 8, y - 30, 16, 28);
    g.color(TOP); g.fill(x - 8, y - 30, 16, 3);
    g.color(...(lit ? [150, 240, 255] : [60, 150, 190])); g.fill(x - 3, y - 26 + pulse * 6, 6, 4);
    if (ws.held[n.i] > 0) holdBar(g, x, y + 12, ws.held[n.i] / M.HOLD_TICKS);
  }
}

/** The things that stand and move: formations, the called shapes and the core, sorted in with everyone else. */
export function standingBots(g, ws, cx, cy, clock, viewer) {
  const t = ws.t ?? clock, out = [];
  tint(ws);
  // the walls it throws up when it is in a mood to stop you (red lights run along them)
  for (const w of ws.walls ?? []) {
    const grow = Math.max(0, Math.min(1, (t - w.at) / 40, (w.until - t) / 40)), flat = Math.abs(Math.cos(w.ang)) >= Math.abs(Math.sin(w.ang));
    out.push({ id: `wall${Math.round(w.at)}`, y: w.y, draw: () => { draw(g, flat ? SHAPE.wallH : SHAPE.wallV, w.x - cx, w.y - cy, grow, t, 950); g.color(...MOOD_RGB.hostile); g.fill(Math.round(w.x - cx + Math.sin(t / 8) * 40), Math.round(w.y - cy - 30), 4, 4); } });
  }
  // when it is helpful, a guard walks beside you
  if (viewer && ws.mood?.kind === 'helpful') {
    const gx = viewer.x + 70 + Math.sin(t / 30) * 10, gy = viewer.y + 20;
    out.push({ id: 'guard', y: gy, draw: () => drawBeast(g, gx - cx, gy - cy, 1, t, 970, false) });
  }
  for (let j = Math.floor((cy - 60) / 640); j <= Math.floor((cy + H + 200) / 640); j++) {
    for (let i = Math.floor((cx - 160) / 640); i <= Math.floor((cx + W + 160) / 640); i++) {
      const f = M.formation(ws, i, j);
      if (!f || f.grow <= 0.02) continue;
      const kind = M.SHAPES[f.kind], key = 700 + f.n % 50;
      if (kind === 'ramp') { out.push({ id: `sw${i},${j}`, y: f.y - 30, draw: () => draw(g, SHAPE.ramp, f.x - cx, f.y - cy, f.grow, t, key) }); continue; }
      if (kind === 'beast') {
        const x = f.x + Math.sin(t / 95 + f.h * 9) * 130, y = f.y + Math.cos(t / 120 + f.h * 7) * 100, left = Math.cos(t / 95 + f.h * 9) < 0;
        out.push({ id: `sw${i},${j}`, y, draw: () => drawBeast(g, x - cx, y - cy, f.grow, t, key, left) });
        continue;
      }
      out.push({ id: `sw${i},${j}`, y: f.y, draw: () => draw(g, cellsFor(kind, f.ang), f.x - cx, f.y - cy, f.grow, t, key) });
    }
  }
  // what the nodes called up, standing a little above each
  for (const n of M.NODES) {
    if (n.shape === undefined) continue;
    const age = t - ws.calls[n.i];
    if (age < 0 || age > M.CALL_TICKS) continue;
    const grow = Math.min(1, age / 70, (M.CALL_TICKS - age) / 70), x = n.x - cx, y = n.y - 120 - cy;
    if (x < -200 || x > W + 200 || y < -200 || y > H + 200) continue;
    out.push({ id: `call${n.i}`, y: n.y - 120, draw: () => (n.shape === 'beast' ? drawBeast(g, x + Math.sin(t / 40) * 30, y, grow, t, 800 + n.i, Math.cos(t / 40) < 0) : draw(g, cellsFor(n.shape, 0), x, y, grow, t, 800 + n.i)) });
  }
  // the core: a heap of bots that breathes
  const c = { x: M.CORE.x - cx, y: M.CORE.y - cy };
  if (c.x > -160 && c.x < W + 160 && c.y > -200 && c.y < H + 120) {
    out.push({ id: 'core', y: M.CORE.y, draw: () => {
      const beat = Math.sin(t / 22);
      for (let k = 0; k < 3; k++) draw(g, SHAPE.tower, c.x + (k - 1) * 14, c.y + (k % 2) * 4, 1, t + k * 7, 900 + k);
      g.color(LIT); g.fill(c.x - 3, c.y - 62 - Math.round(beat * 3), 6, 6);
      if (!ws.clumped) { g.color(GLINT); for (let k = 0; k < 4; k++) g.fill(c.x - 30 + k * 18, c.y - 76 + (k % 2) * 6 + Math.round(Math.sin(t / 10 + k) * 3), 3, 3); }
    } });
  }
  return out;
}

export const bannerSwarm = ws => `${M.MOOD_WORD[ws.mood?.kind ?? "calm"]}   NODES ${ws.called.filter(Boolean).length} / ${ws.called.length}`;

/** The dark of it: a faint cold light round the player on the ground, and nothing else. */
export function shadeSwarm(g, ws, x, y) {
  // the same falloff as a smooth gradient, but in 6 px cells with a few steps of darkness (no smooth shading anywhere)
  const tone = { calm: [0, 2, 6], helpful: [0, 8, 4], hostile: [10, 0, 0], playful: [8, 6, 0] }[ws.mood?.kind ?? 'calm'];
  const T = 6, cx0 = x, cy0 = y - 20, ctx = g.ctx;
  for (let j = 0; j < H; j += T) {
    for (let i = 0; i < W; i += T) {
      const d = Math.hypot(i + 3 - cx0, j + 3 - cy0) / 520;
      let a = d < 0.55 ? 0 : d < 1 ? 60 + (d - 0.55) / 0.45 * 130 : 190;
      a = Math.round(a / 24) * 24;
      if (a <= 0) continue;
      const k = d < 1 ? 1 : 0.5;
      ctx.fillStyle = rgb(tone[0] * k, tone[1] * k, tone[2] * k, a);
      ctx.fillRect(i, j, T, T);
    }
  }
}

/** The Planet Clump, spread under someone's feet (any planet): a dark carpet of bots. Drawn under them at (x, y). */
export function underClump(g, player, x, y, clock) {
  if (!(player.swarm > 0)) return;
  const left = player.swarm, fade = Math.min(1, left / 40, (480 - left) / 30 + 0.2);
  for (let gy = -2; gy <= 2; gy++) {
    for (let gx = -4; gx <= 4; gx++) {
      if (Math.abs(gx) * 0.6 + Math.abs(gy) > 3.1) continue;
      const n = hash(gx, gy, 77), bob = Math.round(Math.sin(clock / 6 + n * 30) * 1.5 * fade);
      g.color(...(n > 0.85 ? [60, 150, 190] : n > 0.5 ? [30, 34, 46] : [14, 15, 22]), Math.round(230 * fade));
      g.fill(x + gx * 7 - 3, y + 22 + gy * 5 + bob, 7, 5);
    }
  }
}
