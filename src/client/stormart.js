// How Stormloom looks (sim/stormloom.js): a gas giant's sky, islands with grass on top and torn rock underneath,
// rope bridges, cloud trees, the creatures that fly, and the Cloudwing you ride. All square pixels, four to a dot.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { ISLES, BRIDGES, BERRIES, ROOST, FLIERS, CHAINS, coast, isleAt, flierAt } from '../sim/stormloom.js';
import { hash, fbm } from '../sim/smallplanet.js';

const D = 6;        // one pixel of this world, the same chunk as the rest of the game's ground
const U = 4 / 6;    // the sketches below are measured in 4s
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const rgb = (r, g, b, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;

/** Drawing in dots round a point of the screen. */
function pen(ctx, x, y) {
  const ox = Math.round(x / D), oy = Math.round(y / D);
  const block = (i, j, w, h, col) => { ctx.fillStyle = col; ctx.fillRect((ox + i) * D, (oy + j) * D, w * D, h * D); };
  const R = (dx, dy, w, h, col) => { const i = Math.round(dx * U), j = Math.round(dy * U); block(i, j, Math.max(1, Math.round((dx + w) * U) - i), Math.max(1, Math.round((dy + h) * U) - j), col); };
  const oval = (dx, dy, rx, ry, col) => { const a = rx * U, b = Math.max(0.8, ry * U), mx = dx * U, my = dy * U; for (let j = -Math.ceil(b); j <= b; j++) { const k = 1 - (j / b) ** 2; if (k > 0) { const half = a * Math.sqrt(k), i = Math.round(mx - half); block(i, Math.round(my + j), Math.max(1, Math.round(mx + half) - i + 1), 1, col); } } };
  /** A soft round thing: dark underneath, light on top. */
  const puff = (dx, dy, r, dark, mid, light) => { oval(dx, dy, r, r * 0.85, dark); oval(dx - r * 0.1, dy - r * 0.12, r * 0.85, r * 0.7, mid); oval(dx - r * 0.25, dy - r * 0.3, r * 0.48, r * 0.38, light); };
  return { R, oval, puff };
}

// ---- the sky ----
let backdrop = null;
function sky(ctx, cx, cy, t) {
  if (!backdrop) {
    backdrop = canvas(Math.ceil(W / D), Math.ceil(H / D));
    const c = backdrop.getContext('2d'), stops = [[44, 24, 76], [104, 50, 104], [212, 102, 96], [250, 178, 118]];
    for (let y = 0; y < backdrop.height; y++) for (let x = 0; x < backdrop.width; x++) {
      const k = Math.min(0.999, y / backdrop.height) * 3, i = Math.floor(k), f = Math.round((k - i) * 3) / 3;
      c.fillStyle = rgb(...stops[i].map((v, n) => v + (stops[i + 1][n] - v) * f));
      c.fillRect(x, y, 1, 1);
    }
    // the giant this all floats in, with its bands and its ring
    for (let j = -23; j <= 23; j++) for (let i = -23; i <= 23; i++) {
      const d = Math.hypot(i, j) / 23;
      if (d > 1) continue;
      const band = fbm((j + fbm(i, j, 6, 4) * 4) * 4.5, 0, 9, 8), light = Math.round(((-i - j) / 23 * 0.35 - d * d * 0.25 + (band - 0.5) * 0.8) * 5) / 5;
      c.fillStyle = rgb(232 + light * 90, 156 + light * 110, 120 + light * 100);
      c.fillRect(123 + i, 26 + j, 1, 1);
    }
    c.fillStyle = 'rgba(255,224,180,0.85)';
    for (let x = -37; x <= 37; x++) if (Math.abs(x) > 23) c.fillRect(123 + x, 26 + Math.round(x * 0.2), 1, 2);
  }
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(backdrop, 0, 0, backdrop.width * D, backdrop.height * D);
  // three layers of cloud, the near ones passing faster
  for (const [par, step, size, col, drift] of [[0.12, 420, 9, 'rgba(150,76,112,0.5)', 0.1], [0.28, 520, 13, 'rgba(236,140,120,0.45)', 0.25], [0.5, 640, 18, 'rgba(255,206,166,0.4)', 0.5]]) {
    const ox = cx * par - t * drift, oy = cy * par;
    for (let gy = Math.floor(oy / step) - 1; gy <= (oy + H) / step + 1; gy++) for (let gx = Math.floor(ox / step) - 1; gx <= (ox + W) / step + 1; gx++) {
      if (hash(gx, gy, size) > 0.7) continue;
      const p = pen(ctx, gx * step + hash(gy, gx, size + 1) * step * 0.6 - ox, gy * step + hash(gx, gy, size + 2) * step * 0.6 - oy);
      for (let n = 0; n < 5; n++) p.oval((n - 2) * size * 1.3, (n % 2) * size * 0.3 + (n === 2 ? -size * 0.4 : 0), size * (n === 2 ? 1.5 : 1.1), size * 0.65, col);
    }
  }
}

// ---- the islands, each painted once ----
const painted = new Map();
const GRASS = [[116, 188, 104], [116, 188, 104], [150, 190, 90], [92, 172, 130]]; // a different green to each chain
function isle(i) {
  let out = painted.get(i);
  if (out) return out;
  const [, , rx, ry, chain] = ISLES[i], w = Math.ceil(rx * 2.3 / D), under = Math.ceil(ry * 0.75 / D), h = Math.ceil(ry * 2.3 / D) + under;
  const image = canvas(w, h), c = image.getContext('2d'), data = c.createImageData(w, h), px = data.data, mx = w >> 1, my = Math.ceil(ry * 1.15 / D);
  const set = (x, y, r, g, b) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const k = (y * w + x) * 4; px[k] = r; px[k + 1] = g; px[k + 2] = b; px[k + 3] = 255; };
  const inside = (x, y) => { const dx = (x - mx) * D / rx, dy = (y - my) * D / ry, d = Math.hypot(dx, dy); return d < 1.15 && d < coast(i, Math.atan2(dy, dx)); };
  const base = GRASS[chain];
  for (let x = 0; x < w; x++) {
    let low = -1;
    for (let y = h - 1; y >= 0; y--) if (inside(x, y)) { low = y; break; }
    if (low < 0) continue;
    const across = Math.min(1, Math.abs(x - mx) * D / rx), deep = Math.round((1 - across ** 2) * under * (0.45 + fbm(x, i * 31, 7, 61) * 1.1));
    for (let j = 1; j <= deep; j++) { // the torn rock underneath
      const band = Math.floor((j + fbm(x, j, 8, 62) * 6) / 4) % 3, dim = 1 - Math.floor(j / (deep + 4) * 3) * 0.17, crack = hash(x >> 1, (low + j) >> 2, 63) > 0.9 ? 0.74 : 1;
      const col = [[136, 88, 100], [112, 70, 92], [88, 56, 84]][band];
      set(x, low + j, col[0] * dim * crack, col[1] * dim * crack, col[2] * dim * crack);
    }
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!inside(x, y)) continue;
    const edge = !inside(x - 2, y) || !inside(x + 2, y) || !inside(x, y + 2) || !inside(x, y - 2), rim = !inside(x, y + 1) || !inside(x, y - 1) || !inside(x - 1, y) || !inside(x + 1, y);
    const n = fbm(x, y, 16, 64 + i), r = hash(x, y, 65);
    let col = base, k = (n > 0.55 ? 1.06 : n < 0.42 ? 0.92 : 1) + (r > 0.985 ? 0.12 : r < 0.012 ? -0.12 : 0);
    if (fbm(x, y, 22, 66) > 0.68) { col = [206, 176, 128]; k = r > 0.98 ? 1.1 : 1; } // bare earth
    if (edge) { col = [224, 232, 150]; k = 0.95; }
    if (rim) { col = [74, 110, 70]; k = 1; }
    set(x, y, col[0] * k, col[1] * k, col[2] * k);
  }
  c.putImageData(data, 0, 0);
  for (let n = 0; n < rx * ry / 5200; n++) { // flowers
    const x = Math.floor(hash(n, i, 67) * w), y = Math.floor(hash(i, n, 68) * my * 2);
    if (!inside(x - 3, y) || !inside(x + 3, y) || !inside(x, y + 3) || !inside(x, y - 3)) continue;
    c.fillStyle = ['#fff2a8', '#ff9ec0', '#ffffff', '#b8a0ff'][n % 4];
    c.fillRect(x, y, 1, 1); c.fillRect(x + 2, y + 1, 1, 1); c.fillRect(x - 1, y + 2, 1, 1);
  }
  painted.set(i, out = { image, mx, my });
  return out;
}

export function paintStorm(g, ws, cx, cy, clock) {
  const ctx = g.ctx;
  sky(ctx, cx, cy, clock);
  for (let i = 0; i < ISLES.length; i++) {
    const [x, y, rx, ry] = ISLES[i];
    if (x + rx * 1.2 < cx || x - rx * 1.2 > cx + W || y + ry * 2 < cy || y - ry * 1.2 > cy + H) continue;
    const p = isle(i);
    ctx.drawImage(p.image, Math.round((x - cx) / D - p.mx) * D, Math.round((y - cy) / D - p.my) * D, p.image.width * D, p.image.height * D);
  }
  for (const [a, b] of BRIDGES) { // planks hung between two ropes, only over the open air
    const [ax, ay] = ISLES[a], [bx, by] = ISLES[b], len = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / len, uy = (by - ay) / len;
    for (let s = 0, n = 0; s < len; s += 24, n++) {
      const x = ax + ux * s, y = ay + uy * s;
      if (x < cx - 80 || x > cx + W + 80 || y < cy - 80 || y > cy + H + 80 || isleAt(x, y, 30) >= 0) continue;
      const p = pen(ctx, x - cx, y - cy);
      for (let k = -11; k <= 11; k++) p.R(-uy * k - 1, ux * k - 1, 3, 3, Math.abs(k) > 8 ? '#5a3444' : n % 2 ? '#c89468' : '#b07e58');
      for (const side of [-13, 13]) { p.R(-uy * side - 1, ux * side - 2, 2, 4, '#4a2a3c'); if (n % 4 === 0) { p.R(-uy * side - 1, ux * side - 7, 2, 5, '#4a2a3c'); p.R(-uy * side - 1, ux * side - 9, 2, 2, '#ffe89a'); } }
    }
  }
}

// ---- what grows ----
const growth = new Map();
function plantsOf(i) {
  let list = growth.get(i);
  if (list) return list;
  const [x, y, rx, ry, chain] = ISLES[i];
  list = [];
  for (let n = 0; n < rx * ry / 9000 && list.length < 60; n++) {
    const px = x + (hash(n, i, 70) * 2 - 1) * rx, py = y + (hash(i, n, 71) * 2 - 1) * ry;
    if (isleAt(px, py, 90) !== i || (Math.abs(px - 3800) < 560 && py > 2500 && py < 4300)) continue; // not under the ship
    if (BERRIES.some(([bx, by]) => Math.hypot(px - bx, py - by) < 150) || Math.hypot(px - ROOST.x, py - ROOST.y) < 220) continue;
    if (list.some(p => Math.hypot(p.x - px, p.y - py) < 120)) continue;
    list.push({ x: Math.round(px), y: Math.round(py), kind: Math.floor(hash(n, i, 72) * 5), chain, n });
  }
  growth.set(i, list);
  return list;
}
const LEAF = [[['#8a4a86', '#d878b0', '#ffc0dc'], ['#3c8a80', '#68c8ac', '#bcf4d8']], [['#b4623c', '#ee9c54', '#ffd890'], ['#a04458', '#e0707c', '#ffb8ac']], [['#4c4c8c', '#7c80c8', '#c0c8f8'], ['#2c6c80', '#4ca4ac', '#98e0d8']], [['#6c8a3c', '#a8c458', '#e4f09c'], ['#3c8a80', '#68c8ac', '#bcf4d8']]];
function plant(ctx, x, y, p, t) {
  const s = pen(ctx, x, y), [dark, mid, light] = LEAF[p.chain][p.n % 2], sway = Math.sin(t * 0.025 + p.n) * 1.2;
  s.oval(1, 0, 9, 3, 'rgba(30,20,50,0.28)');
  if (p.kind < 2) { // a cloud tree: a pale twisted stem and a head like weather
    for (let j = 0; j < 22; j++) s.R(-2 + Math.sin(j * 0.22 + p.n) * 2.2 + sway * j / 22, -j - 1, j < 4 ? 5 : 3, 1, j % 5 ? '#e8d4c0' : '#b89c90');
    for (const [dx, dy, r] of [[-8, -22, 8], [9, -23, 7], [0, -32, 11], [-4, -24, 8], [6, -29, 7]]) s.puff(dx + sway, dy, r, dark, mid, light);
  } else if (p.kind === 2) { // a balloon pod, tied down by its own root
    const up = Math.sin(t * 0.04 + p.n) * 2;
    for (let j = 0; j < 14 - up; j++) s.R(Math.sin(j * 0.6) * 1.2, -j - 1, 1, 1, '#6a8a50');
    s.puff(0, -21 + up, 7, dark, mid, light); s.R(-3, -15 + up, 7, 2, '#ffe89a');
  } else if (p.kind === 3) { // a rock with something shining in it
    s.puff(0, -4, 7, '#6a5874', '#a090a8', '#d4c8dc'); s.R(2, -8, 2, 4, '#9affee'); s.R(-4, -5, 2, 2, '#9affee');
  } else for (let b = -3; b <= 3; b++) { const hgt = 8 + (p.n + b * 3) % 6; for (let j = 0; j < hgt; j++) s.R(b * 2 + sway * j / hgt * 1.5, -j - 1, 1, 1, j > hgt - 3 ? light : mid); } // feather grass
}

// ---- the creatures ----
function flier(ctx, x, y, k, t, flip) {
  const s = pen(ctx, x, y), f = flip ? -1 : 1, beat = Math.sin(t * 0.16 + k * 2), up = -22 - Math.round(Math.sin(t * 0.04 + k) * 3);
  const R = (dx, dy, w, h, c) => s.R(f > 0 ? dx : -dx - w + 1, dy + up, w, h, c), O = (dx, dy, rx, ry, c) => s.oval(f * dx, dy + up, rx, ry, c);
  s.oval(0, 6, 10, 3, 'rgba(30,20,50,0.22)');
  if (k === 0) { // PUFFMOTH
    for (const side of [-1, 1]) for (let j = 0; j < 9; j++) { const reach = 15 - j; R(side * 6 + (side > 0 ? 0 : -reach), -4 + j - beat * 5 * (1 - j / 12), reach, 1, j % 3 ? '#f4c8e8' : '#c890c8'); }
    s.puff(0, up, 9, '#b88ab0', '#f0d8ec', '#ffffff');
    for (const e of [-3, 2]) { R(e, -2, 2, 3, '#2a1830'); R(e, -2, 1, 1, '#fff'); }
    for (const side of [-1, 1]) for (let j = 0; j < 7; j++) R(side * (2 + j * 0.7), -9 - j, 1, 1, j > 4 ? '#ffe89a' : '#c890c8');
  } else if (k === 1) { // NEEDLEBILL, three of them
    for (const [ox, oy, ph] of [[0, 0, 0], [-17, 8, 2], [-13, -11, 4]]) {
      const w = Math.sin(t * 0.35 + ph) * 5;
      O(ox, oy, 6, 2.5, '#2c7c8c'); R(ox + 4, oy - 2, 4, 3, '#5ce0d0'); R(ox + 8, oy - 1, 8, 1, '#ffe89a'); R(ox + 6, oy - 2, 1, 1, '#102030');
      for (let j = 0; j < 7; j++) R(ox - 2 - j, oy - 1 - j * w / 5, 4, 1, j > 4 ? '#c0fff0' : '#3cb0b4');
      for (let j = 0; j < 6; j++) R(ox - 6 - j, oy + j * 0.3, 2, 1, '#1c5c70');
    }
  } else if (k === 2) { // SKYRAY
    for (let i = -22; i <= 22; i++) {
      const a = Math.abs(i) / 22, thick = Math.max(1, Math.round(9 * (1 - a) + 1)), lift = Math.round(a * a * beat * 10);
      R(i, -thick / 2 - lift + a * 4, 1, thick, a > 0.8 ? '#ffd8a0' : '#5c68b8'); R(i, -thick / 2 - lift + a * 4, 1, 1, '#a8b8f8'); R(i, thick / 2 - lift + a * 4 - 1, 1, 1, '#e8d8f0');
    }
    for (let j = 0; j < 22; j++) R(-3 - j, 3 + j * 0.45 + Math.sin(j * 0.4 - t * 0.1) * 2, 2, 1, '#3c4488');
    R(5, -3, 2, 2, '#fff2a0'); R(10, -2, 2, 2, '#fff2a0');
  } else if (k === 3) { // LANTERN JELLY
    const glow = 0.5 + 0.5 * Math.sin(t * 0.07);
    O(0, -6, 17, 17, rgb(255, 220, 130, 0.12 + glow * 0.1));
    for (let i = -3; i <= 3; i++) for (let j = 0; j < 22 - Math.abs(i) * 2; j++) R(i * 3.5 + Math.sin(j * 0.45 + t * 0.07 + i) * 2, 2 + j, 1, 1, j % 6 === 5 ? '#fff2a0' : '#d87cb0');
    s.puff(0, up - 6, 11, '#c85c90', '#ffa0b4', '#ffe0c8'); R(-9, 1, 19, 2, '#a04478');
    for (const i of [-6, 0, 6]) R(i, -5, 2, 6, rgb(255, 246, 180, 0.55 + glow * 0.45));
  } else { // SAIL SERPENT
    for (let i = 34; i >= 0; i--) {
      const dx = 18 - i * 1.7, dy = Math.sin(i * 0.32 - t * 0.09) * 6, r = Math.max(1, 5 - i * 0.12);
      if (i % 5 === 2) for (let j = 0; j < 8 - i / 6; j++) { R(dx - j * 0.8, dy - r - j, 3, 1, j % 3 ? '#ffb060' : '#e06848'); R(dx - j * 0.8, dy + r + j * 0.5, 2, 1, '#e06848'); }
      O(dx, dy, r, r, i % 4 < 2 ? '#3ca868' : '#58c880'); R(dx - 1, dy - r, 3, 1, '#c8f8a8');
    }
    const hy = Math.sin(-t * 0.09) * 6;
    O(21, hy - 1, 6, 5, '#58c880'); R(23, hy - 4, 3, 3, '#fff'); R(24, hy - 3, 2, 2, '#182818'); R(25, hy + 2, 5, 1, '#1c5834');
    for (let j = 0; j < 7; j++) R(19 - j, hy - 6 - j, 1, 1, '#ffb060');
  }
}

/** The Cloudwing: sky blue, long necked, two plumes trailing from its head, and wings made of cloud. `part` splits it round a rider. */
function cloudwing(ctx, x, y, t, flip, flying, part = 'all') {
  const s = pen(ctx, x, y), f = flip ? -1 : 1;
  const beat = flying ? Math.sin(t * 0.18) : Math.sin(t * 0.04) * 0.25;
  const R = (dx, dy, w, h, c) => s.R(f > 0 ? dx : -dx - w + 1, dy, w, h, c), O = (dx, dy, rx, ry, c) => s.oval(f * dx, dy, rx, ry, c), P = (dx, dy, r) => s.puff(f * dx, dy, r, '#b8c4e8', '#eef2ff', '#ffffff');
  const lift = flying ? 0 : -9;
  const wing = near => {
    const side = near ? 1 : -1, bx = near ? -3 : 3, by = -6 + lift;
    for (let n = 4; n >= 0; n--) P(bx - n * 4.2, by - beat * side * 0 - beat * (n + 1) * 2.4 + (near ? 4 : -4) + n * (near ? 0.5 : -0.5), 6.5 - n * 0.6);
  };
  if (part !== 'front') {
    if (!flying) s.oval(0, 1, 16, 4, 'rgba(30,20,50,0.28)');
    wing(false);
    for (const [dx, dy, r] of [[-15, -3, 5], [-20, -5, 4], [-17, 1, 4], [-23, -1, 3]]) P(dx, dy + lift + Math.sin(t * 0.07 + dx) * 0.8, r); // the cloud of a tail
    if (!flying) for (const dx of [-4, 5]) { R(dx, -3, 2, 5, '#d8a860'); R(dx - 1, 1, 5, 1, '#d8a860'); }
    O(0, -4 + lift, 12, 8, '#3c78c0'); O(-1, -5 + lift, 10.5, 6.5, '#6cb0ec'); O(-3, -8 + lift, 6, 2.5, '#a8dcff'); O(4, 0 + lift, 7, 3, '#f4f6ff');
  }
  if (part !== 'back') {
    for (let j = 0; j < 14; j++) { const nx = 8 + Math.sin(j / 14 * 2.1) * 6, ny = -7 + lift - j; R(nx - 2, ny, 5, 1, '#3c78c0'); R(nx - 1, ny, 3, 1, j % 6 === 0 ? '#a8dcff' : '#6cb0ec'); }
    const hy = -23 + lift, hx = 15;
    O(hx, hy, 5.5, 4.5, '#3c78c0'); O(hx - 0.5, hy - 0.5, 4.5, 3.5, '#7cbcf4');
    R(hx + 5, hy, 4, 2, '#f0f4ff'); R(hx + 8, hy + 1, 2, 1, '#c8d0e8');
    R(hx + 1, hy - 2, 2, 3, '#14203c'); R(hx + 1, hy - 2, 1, 1, '#ffffff'); R(hx - 1, hy + 1, 2, 1, '#ff9cb4');
    for (const [off, len] of [[0, 17], [3, 12]]) for (let j = 0; j < len; j++) R(hx - 3 - j, hy - 3 - off + Math.sin(j * 0.35 + t * 0.08 + off) * 2.2 - Math.min(j, 6) * 0.5, 3, j < len - 4 ? 2 : 1, j > len - 5 ? '#ffffff' : '#a8dcff');
    wing(true);
  }
}

export function standingStorm(g, ws, cx, cy, clock, viewer) {
  const ctx = g.ctx, out = [], seen = (x, y) => x > cx - 200 && x < cx + W + 200 && y > cy - 100 && y < cy + H + 260;
  for (let i = 0; i < ISLES.length; i++) for (const p of plantsOf(i)) if (seen(p.x, p.y)) out.push({ id: `plant${p.x},${p.y}`, y: p.y, draw: () => plant(ctx, p.x - cx, p.y - cy, p, clock) });
  BERRIES.forEach(([x, y], i) => {
    if (!seen(x, y)) return;
    out.push({ id: `berry${i}`, y, draw: () => {
      const s = pen(ctx, x - cx, y - cy);
      s.oval(1, 0, 11, 3, 'rgba(30,20,50,0.28)');
      for (const [dx, dy, r] of [[-6, -5, 6], [6, -5, 6], [0, -10, 8]]) s.puff(dx, dy, r, '#2c6c50', '#4ca470', '#a0e0a0');
      if (!ws.berry[i]) for (const [dx, dy] of [[-7, -7], [-1, -13], [5, -8], [1, -4], [8, -3], [-4, -2]]) { s.R(dx, dy, 3, 3, '#4c8cf0'); s.R(dx, dy, 1, 1, '#e0f4ff'); }
      if (!ws.berry[i]) g.label('SKYBERRIES', x - cx, y - cy + 14, 1, '#d0e8ff');
    } });
  });
  FLIERS.forEach(([name], k) => {
    const f = flierAt(k, clock);
    if (seen(f.x, f.y)) out.push({ id: `flier${k}`, y: f.y + 60, draw: () => { flier(ctx, f.x - cx, f.y - cy, k, clock, !f.flip); if (!ws.seen[k]) g.label(name, f.x - cx, f.y - cy + 8, 1, '#fff0b0'); } });
  });
  if (!ws.tamed) {
    if (seen(ROOST.x, ROOST.y)) out.push({ id: 'roost', y: ROOST.y, draw: () => {
      const s = pen(ctx, ROOST.x - cx, ROOST.y - cy);
      s.oval(0, 1, 26, 9, '#7a5844'); s.oval(0, -1, 22, 6, '#a88060'); s.oval(0, -1, 16, 4, '#e8d8c0');
      cloudwing(ctx, ROOST.x - cx, ROOST.y - cy - 4, clock, true, false);
      g.label('CLOUDWING', ROOST.x - cx, ROOST.y - cy + 40, 1, '#d0e8ff');
    } });
  } else if (!viewer?.sky && seen(ws.bird.x, ws.bird.y)) out.push({ id: 'mybird', y: ws.bird.y, draw: () => cloudwing(ctx, ws.bird.x - cx, ws.bird.y - cy - (ws.bird.up ?? 0), clock, ws.bird.flip, !!ws.bird.up) });
  return out;
}

export const ridingStorm = (ws, o) => !!o.sky;
const clockNow = () => performance.now() / 20;
export function underStorm(g, o, x, y) {
  if (!o.sky) return;
  g.ctx.fillStyle = 'rgba(30,20,50,0.2)';
  g.ctx.fillRect(Math.round(x - 40), Math.round(y + 52), 80, 12);
  cloudwing(g.ctx, x, y + 22 - (o.lift ?? 0), clockNow(), o.face === 'left', true, 'back');
}
export function overStorm(g, o, x, y) {
  if (o.sky) cloudwing(g.ctx, x, y + 22 - (o.lift ?? 0), clockNow(), o.face === 'left', true, 'front');
}

export function bannerStorm(ws) {
  return `ISLE CHAINS ${ws.reached.filter(Boolean).length} / ${CHAINS.length}   CREATURES ${ws.seen.filter(Boolean).length} / ${FLIERS.length}`;
}
