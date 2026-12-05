// How Tempus looks: the ground, the great clocks, the trees and rocks (all the game's own pictures), what lies
// about, the ruins and landmarks, and a map.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as T from '../sim/tempus.js';
import { rgb } from './g.js';
import { frame, centred, standing } from './gameart.js';
import { paintTime, skyTime, hudTime, inputTime, itemPicture } from './pauseart.js';
import { paintYsmere, standingYsmere, skyYsmere, hudYsmere } from './ysmereart.js';
import { apart } from './apart.js';

// ---- the ground ----

const TILE = 256, N = 64, BLEND = 120;
const SAND = [[206, 190, 150], [190, 172, 132], [222, 208, 170]];
const textures = new Map();
function texture(b) {
  let data = textures.get(b);
  if (data) return data;
  const image = frame(`tempus/ground${b}`, 1);
  if (!image) return null;
  data = image.getContext('2d').getImageData(0, 0, 64, 64).data;
  textures.set(b, data);
  return data;
}

const tiles = new Map();
function tile(tx, ty) {
  const key = `${tx},${ty}`;
  let image = tiles.get(key);
  if (image) { tiles.delete(key); tiles.set(key, image); return image; }
  if (!T.VISITABLE.every(texture)) return null;
  image = document.createElement('canvas');
  image.width = image.height = N;
  const ctx = image.getContext('2d'), out = ctx.createImageData(N, N);
  const mod = a => ((a % 64) + 64) % 64;
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const wx = tx * TILE + i * 4, wy = ty * TILE + j * 4, mx = wx + 2, my = wy + 2, at = (mod(wy) * 64 + mod(wx)) * 4;
      let b = T.biomeAt(mx, my), mixed = null;
      const sides = [T.biomeAt(mx + BLEND, my), T.biomeAt(mx - BLEND, my), T.biomeAt(mx, my - BLEND), T.biomeAt(mx, my + BLEND)];
      if (sides.some(s => s !== b)) { // a seam: grains of both, and sand along it
        const h = T.hash(Math.floor(mx / 4), Math.floor(my / 4), 1601);
        const pick = T.biomeAt(mx + ((h & 255) / 255 - 0.5) * BLEND * 1.6, my + (((h >> 8) & 255) / 255 - 0.5) * BLEND * 1.6);
        const seam = 1 - Math.abs(sides.filter(s => s === b).length - 2) / 2;
        if (((h >> 16) & 255) / 255 < 0.18 + 0.5 * seam * T.noise(mx / 22, my / 22, 1605)) mixed = SAND[(h >> 4) % 3];
        b = pick;
      }
      const data = texture(b), p = (j * N + i) * 4;
      for (let k = 0; k < 3; k++) out.data[p + k] = mixed ? mixed[k] * 0.72 + data[at + k] * 0.28 : data[at + k];
      out.data[p + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
  tiles.set(key, image);
  if (tiles.size > 90) tiles.delete(tiles.keys().next().value);
  return image;
}

// ---- the clocks ----

const INK = rgb(40, 30, 50), WOUND = rgb(255, 90, 90);
function hand(g, fx, fy, angle, length, unit, colour) {
  const b = Math.max(1, Math.ceil(unit));
  g.color(colour);
  for (let t = 0; t <= length; t += 0.5) {
    const k = Math.round(7.5 + Math.cos(angle) * t), j = Math.round(7.5 + Math.sin(angle) * t);
    if (k >= 0 && j >= 0 && k < 16 && j < 16) g.fill(Math.round(fx + k * unit), Math.round(fy + j * unit), b, b);
  }
}
function drawClock(g, c, camX, camY, ws) {
  const image = frame(`tempus/clock${c.kind}_${c.height}_${c.scale}`, 1);
  const fx = c.x + 5 - camX, fy = c.y + 5 - camY;
  if (!image) return;
  g.image(image, fx - 150, fy - 200);
  const unit = 4 * T.SCALES[c.scale];
  const winding = Object.values(ws.time).find(t => t.clock === c.i && t.held > 0);
  const forward = Object.values(ws.time).some(t => t.fwd === c.i);
  // the hands run down; winding creeps them back, or sends them racing on
  const turn = (((c.i * 0.137 - (winding ? winding.held * 0.0008 : 0) + (forward ? ws.clock * 0.0006 : 0)) % 1) + 1) % 1;
  const hour = turn * Math.PI * 2 - Math.PI / 2;
  hand(g, fx, fy, hour, 4.5, unit, winding ? WOUND : INK);
  hand(g, fx, fy, hour * 12, 6.5, unit, winding ? WOUND : INK);
  if (winding) g.shadowed(`REWIND ${Math.floor(winding.held / 50)}s`, fx, fy - 14, 1, WOUND);
  if (forward) g.shadowed('WINDING FORWARD', fx, fy - 14, 1, WOUND);
}

// ---- the ruins and landmarks ----

const MARKS = [
  ['............', '...######...', '.##~~~~~~##.', '#~~~~~~~~~~#', '.##~~~~~~##.', '...######...'],
  ['##........##', '###......###', '####....####', '#=#......#=#', '#=#......#=#', '#=#......#=#', '#=#......#=#', '#=#......#=#', '#=#......#=#', '############'],
  ['..#.....#..', '..#.~...#..', '#.#.~.#.#..', '..#.~...#..', '.#~~~~~~~#.', '....#.....#', '..#.~...#..', '..#.~...#..', '..#.....#..', '###########'],
  ['....####....', '...#====#...', '..#=~~~~=#..', '..#=~~~~=#..', '.#=#....#=#.', '.#=#....#=#.', '.#=#....#=#.', '.#=#....#=#.', '##########..'],
  ['...#...', '..#=#..', '..#=#..', '.#~=~#.', '.#~=~#.', '#~~=~~#', '#~~=~~#', '#~~=~~#', '#=====#', '#=====#', '#######'],
  ['..#####..', '.#=====#.', '#=~~~~~=#', '#=~~~~~=#', '#=~~~~~=#', '#=~~~~~=#', '.#=====#.', '..#####..', '....#....'],
  ['..#####..', '.#==~~#..', '#==~~#...', '#=~~#....', '#=~~#....', '#==~~#...', '.#==~~#..', '..#####..'],
  ['#########', '#.#.#.#.#', '#.#.#.#.#', '#~#~#~#~#', '#.#.#.#.#', '#.#.#.#.#', '#=======#', '#########'],
];
const STONE = { '#': rgb(34, 30, 42), '=': rgb(206, 198, 186), '~': rgb(150, 210, 255) };
function letters(g, rows, x, y, px, pal) {
  const left = Math.round(x - rows[0].length * px / 2), top = Math.round(y - rows.length * px);
  rows.forEach((row, j) => [...row].forEach((c, i) => { if (pal[c]) { g.color(pal[c]); g.fill(left + i * px, top + j * px, px, px); } }));
}

// ---- the world ----

let last = { ws: null, viewer: null };

/** Only the ground, with nothing growing or lying on it (a memory of the place). False until its pictures are in. */
export function groundTempus(g, camX, camY) {
  const ox = Math.round(camX), oy = Math.round(camY);
  let whole = true;
  g.color(206, 202, 214);
  g.fill(0, 0, W, H);
  for (let ty = Math.floor(oy / TILE); ty <= Math.floor((oy + H) / TILE); ty++) {
    for (let tx = Math.floor(ox / TILE); tx <= Math.floor((ox + W) / TILE); tx++) {
      const image = tile(tx, ty);
      if (image) g.ctx.drawImage(image, tx * TILE - ox, ty * TILE - oy, TILE, TILE);
      else whole = false;
    }
  }
  return whole;
}

export function paintTempus(g, ws, camX, camY, clock, viewer) {
  last = { ws, viewer, camX, camY };
  const ctx = g.ctx, smooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  const ox = Math.round(camX), oy = Math.round(camY);
  g.color(206, 202, 214);
  g.fill(0, 0, W, H);
  for (let ty = Math.floor(oy / TILE); ty <= Math.floor((oy + H) / TILE); ty++) {
    for (let tx = Math.floor(ox / TILE); tx <= Math.floor((ox + W) / TILE); tx++) {
      const image = tile(tx, ty);
      if (image) ctx.drawImage(image, tx * TILE - ox, ty * TILE - oy, TILE, TILE);
    }
  }
  const on = (x, y, pad) => x > camX - pad && x < camX + W + pad && y > camY - pad && y < camY + H + pad;
  T.landmarks.forEach(([x, y], k) => apart(`landmark ${k}`, () => {
    if (!on(x, y, 100)) return;
    if (!ws.found[k]) { g.color(150, 210, 255, 50 + 30 * Math.sin(clock * 0.05)); g.oval(x - camX - 50, y - camY - 18, 100, 36); }
    letters(g, MARKS[k], x - camX, y - camY, 6, STONE);
  }));
  T.RUINS.forEach(([x, y], k) => apart(`ruin ${k}`, () => {
    if (!on(x, y, 100)) return;
    const whole = ws.ruinSeen[k] || ws.ruinOpen[k];
    letters(g, whole ? MARKS[1] : ['............', '...........#', '.#=#.....#=#', '.#==#...#==#', '############'], x - camX, y - camY, 6, STONE);
  }));
  paintRelics(g, ws, camX, camY, on);
  paintGarden(g, ws, camX, camY, clock);
  paintYsmere(g, ws, camX, camY, clock);
  const time = paintTime(g, ws, camX, camY, clock), boss = ws.freeze?.boss;
  time.switches(T.SWITCHES);
  // trees and rocks, back to front
  for (let y = Math.floor((camY - 40) / T.CELL); y <= (camY + H + 190) / T.CELL; y++) {
    for (let x = Math.floor((camX - 60) / T.CELL); x <= (camX + W + 60) / T.CELL; x++) {
      const kind = T.propAt(x, y);
      if (kind >= 0 && !ws.chopped[`${x},${y}`] && !(boss && Math.hypot(x * T.CELL - boss.cx, y * T.CELL - boss.cy) < 510)) {
        apart(`tree ${x},${y}`, () => {
        standing(g, frame(`tempus/tree${kind}`, 4, (T.hash(x, y, 419) >> 4) % 4), x * T.CELL + 5 - camX, y * T.CELL + 11 - camY);
        if (T.fruiting(kind, x, y) && T.ripe(ws, `${x},${y}`)) drawFruit(g, kind, x * T.CELL + 5 - camX, y * T.CELL + 5 - camY);
        });
      }
    }
  }
  for (const c of T.clocksIn(camX - 260, camY - 380, camX + W + 160, camY + H + 220)) apart(`clock ${c.x ?? c[0]},${c.y ?? c[1]}`, () => drawClock(g, c, camX, camY, ws));
  const lies = (what, x, y) => {
    if (!on(x, y, 40)) return;
    g.color(0, 0, 0, 50);
    g.oval(x - camX - 12, y - camY + 6, 24, 9);
    const bob = y - camY - 6 + Math.round(Math.sin(clock * 0.08 + x) * 3);
    if (['hourglass', 'clock_gear', 'marsh_moss'].includes(what)) {
      const image = itemPicture(what);
      if (image.complete && image.naturalWidth) g.ctx.drawImage(image, x - camX - 15, bob - 15, 30, 30);
    } else centred(g, frame(`tempus/${what}`, 1), x - camX, bob);
  };
  for (const p of T.pickups) if (!ws.taken[p.i]) apart(`pickup ${p.i}`, () => lies(p.what, p.x, p.y));
  ws.dropped.forEach(([x, y], i) => apart(`dropped ${i}`, () => lies('time_fragment', x, y)));
  time.arena();
  time.ghosts(T.ghostHomes());
  time.fragsense();
  ctx.imageSmoothingEnabled = smooth;
}

/** The hourglass bushes and what grows from a time seed (Tempus.drawBush, drawPlots). */
function paintGarden(g, ws, camX, camY, clock) {
  const box = (c, x, y, w = 3, h = 3) => { g.color(...c); g.fill(Math.round(x - camX), Math.round(y - camY), Math.ceil(w), Math.ceil(h)); };
  const glass = (cx, cy) => { // an hourglass pod
    for (let dy = 0; dy < 3; dy++) {
      const w = 2 - dy * 0.5;
      box([200, 230, 240], cx - w, cy - 3 + dy, 2 * w, 1);
      box([200, 230, 240], cx - w, cy + 3 - dy, 2 * w, 1);
    }
    box([196, 160, 72], cx - 2.5, cy - 4, 5, 1);
    box([196, 160, 72], cx - 2.5, cy + 4, 5, 1);
    box([226, 190, 110], cx - 1, cy + 2, 2, 1);
  };
  const ROWS = [[-5, 5], [-9, 9], [-12, 12], [-13, 13], [-12, 12], [-10, 10], [-7, 7]];
  for (let y = Math.floor((camY - 20) / T.CELL); y <= (camY + H + 30) / T.CELL; y++) {
    for (let x = Math.floor((camX - 20) / T.CELL); x <= (camX + W + 20) / T.CELL; x++) {
      if (!T.bushAt(x, y)) continue;
      apart(`bush ${x},${y}`, () => {
      const h = T.hash(x, y, 509), b = T.biomeAt(x * T.CELL + 5, y * T.CELL + 5);
      const cx = x * T.CELL + 5 + (h % 5) - 2, cy = y * T.CELL + 4;
      const leaf = b === T.DESERT ? [150, 156, 112] : b === T.MARSH ? [104, 130, 112] : b === T.BASALT ? [132, 128, 150] : [176, 170, 196];
      const dark = leaf.map(v => Math.round(v * 0.62)), lit = leaf.map(v => Math.round(v + (255 - v) * 0.3));
      const sway = Math.sin(clock * 0.04 + x * 0.7) * 0.8;
      g.color(0, 0, 0, 50);
      g.fill(cx - 13 - camX, cy + 3 - camY, 26, 4);
      ROWS.forEach(([a, z], r) => box(dark, cx + a - 1.5 + sway * (7 - r) / 7, cy - 19.5 + r * 3, z - a + 3, 4.5));
      ROWS.forEach(([a, z], r) => {
        const s = sway * (7 - r) / 7;
        box(r >= 5 ? leaf.map(v => Math.round(v * 0.85)) : leaf, cx + a + s, cy - 18 + r * 3, z - a, 3);
        box(lit, cx + a + s, cy - 18 + r * 3, 3, 1.5);
      });
      if (T.bushPicked(ws, `${x},${y}`)) return;
      glass(cx - 6 + sway, cy - 7);
      glass(cx + 6 + sway, cy - 6);
      if (h % 2 !== 0) glass(cx + sway, cy - 14);
      });
    }
  }
  const P = 3;
  for (const pl of ws.plots ?? []) {
    apart(`plot ${pl[0]},${pl[1]}`, () => {
    const [x, y] = pl, st = T.plotStage(pl), sway = Math.sin(clock * 0.05 + x) * 0.6;
    box([96, 74, 58], x - 4 * P, y - P, 8 * P, 2 * P);
    box([130, 104, 80], x - 3 * P, y - 2 * P, 6 * P, P);
    if (st === 0) { box([226, 190, 110], x - P / 2, y - 3 * P); return; }
    const tall = st === 1 ? 4 : st === 2 ? 9 : st === 3 ? 13 : 15;
    for (let k = 0; k < tall; k++) box([70, 92, 84], x - P / 2 + sway * k / tall, y - 2 * P - k * P);
    const tx = x + sway, ty = y - 2 * P - tall * P, leaves = st === 1 ? 1 : st === 2 ? 3 : 4;
    for (let k = 0; k < leaves; k++) {
      const ly = y - 2 * P - (k + 1) * tall * P / (leaves + 1), side = k % 2 === 0 ? -1 : 1;
      const lx = side < 0 ? x + sway * 0.5 - 4 * P : x + sway * 0.5 + P;
      box([110, 170, 150], lx, ly, 3 * P, P * 1.4);
      box([170, 226, 200], side < 0 ? lx : lx + 2 * P, ly - P);
    }
    if (st === 2) {
      for (const k of [-1, 1]) {
        box([246, 240, 226], tx + k * 2 * P - P, ty - P, 2 * P, 2 * P);
        box([40, 30, 50], tx + k * 2 * P - P / 2, ty - P / 2, P / 2, P);
      }
    }
    if (st >= 3) { // a crown of pale petals round a clock-face bloom
      for (let k = 0; k < 6; k++) {
        const a = k * Math.PI / 3 + clock * 0.004;
        box(k % 2 === 0 ? [232, 214, 246] : [204, 180, 236], tx + Math.cos(a) * 3 * P - P, ty + Math.sin(a) * 2.4 * P - P, 2 * P, 2 * P);
      }
      box([246, 240, 226], tx - 1.5 * P, ty - 1.5 * P, 3 * P, 3 * P);
      box([40, 30, 50], tx + Math.cos(clock * 0.02) * P - P / 2, ty + Math.sin(clock * 0.02) * P - P / 2);
    }
    if (st === 4) { // the Glowling
      const gx = tx + 3 * P + Math.sin(clock * 0.04) * 2, gy = ty + 4 * P, pulse = 0.5 + 0.5 * Math.sin(clock * 0.12);
      for (let r = 5; r >= 1; r--) {
        const rr = Math.round(6 + r * 4 + pulse * 3);
        g.color(255, 230, 140, Math.floor((18 + 10 * pulse) * (6 - r) / 2));
        g.oval(gx - rr - camX, gy - rr - camY, rr * 2, rr * 2);
      }
      box([70, 92, 84], gx - P / 2, ty + P, P, 2 * P);
      box([255, 214, 92], gx - 2 * P, gy - 2 * P, 4 * P, 4 * P);
      box([255, 240, 170], gx - 2 * P, gy - P, 4 * P, 2 * P);
      box([255, 255, 255], gx - P, gy - 2 * P);
      for (let k = 0; k < 4; k++) {
        const age = (clock + k * 23) % 90;
        box([255, 244, 190], gx + Math.sin(k * 2.1 + age * 0.05) * 8, gy - age * 0.5, 2, 2);
      }
    }
    if (st === 5) box([150, 140, 120], tx - P, ty - P); // picked: a dry bloom
    });
  }
}

/** The shattered sundials and the dormant bloomclocks, in 3 px blocks (Tempus.drawRelics). */
function paintRelics(g, ws, camX, camY, on) {
  const t = ws.clock;
  const box = (c, x, y, w = 3, h = 3) => { g.color(...c); g.fill(Math.round(x - camX), Math.round(y - camY), w, h); };
  T.relics.dials.forEach(([x, y], k) => apart(`dial ${k}`, () => {
    if (!on(x, y, 80)) return;
    const done = ws.dial?.[k];
    if (done === undefined) {
      box([150, 140, 124], x - 30, y - 6, 26, 14);
      box([136, 126, 110], x + 2, y - 2, 22, 12);
      box([160, 150, 132], x - 12, y + 8, 18, 10);
      box([110, 96, 80], x + 10, y - 22, 3, 18); // the snapped gnomon, leaning
      box([110, 100, 88], x - 26, y - 4, 10, 3);
      if ((Math.floor(t / 40) + k) % 6 === 0) box([150, 220, 255], x - 4, y - 30 - (t % 40) / 4);
      return;
    }
    const glow = t - done < 80;
    for (let yy = -16; yy <= 16; yy += 3) {
      for (let xx = -30; xx <= 30; xx += 3) {
        const d = xx * xx / 900 + yy * yy / 256;
        if (d > 1) continue;
        box(glow && d > 0.6 ? [255, 240, 190] : d > 0.8 ? [120, 110, 96] : d > 0.65 ? [214, 170, 80] : [226, 214, 188], x + xx, y + yy);
      }
    }
    for (let q = 0; q < 12; q++) box([70, 60, 50], x + Math.cos(q * Math.PI / 6) * 22, y + Math.sin(q * Math.PI / 6) * 11);
    const a = t * 0.002 + k; // its shadow still tells the time
    for (let s = 0; s < 7; s++) box([90, 80, 70], x + Math.cos(a) * s * 3, y + Math.sin(a) * s * 1.5);
    box([150, 120, 60], x - 1, y - 20, 3, 20);
    box([255, 214, 92], x - 1, y - 23, 6, 3);
  }));
  T.relics.blooms.forEach(([x, y], k) => apart(`clock bloom ${k}`, () => {
    if (!on(x, y, 90)) return;
    box([70, 92, 84], x - 2, y - 20, 3, 22); // the stem
    box([110, 170, 150], x - 10, y - 8, 9, 3);
    box([110, 170, 150], x + 1, y - 12, 9, 3);
    const done = ws.bloom?.[k];
    if (done === undefined) {
      const sw = 1 + (ws.grow?.[k] ?? 0) * 0.6;
      for (let yy = -14; yy <= 0; yy += 3) {
        for (let xx = -9; xx <= 9; xx += 3) {
          const u = xx / (9 * sw), v = (yy + 7) / (8 * sw);
          if (u * u + v * v <= 1) box((Math.trunc(xx / 3) + Math.trunc(yy / 3)) % 2 === 0 ? [196, 150, 70] : [150, 110, 50], x + xx * sw, y - 22 + yy * sw);
        }
      }
      box([255, 236, 160], x - 1, y - 40 * sw);
      if ((Math.floor(t / 30) + k) % 5 === 0) box([255, 220, 140], x + 8, y - 36 - (t % 30) / 3);
      return;
    }
    for (let q = 0; q < 12; q++) {
      const a = q * Math.PI / 6 + t * 0.003;
      for (let s = 2; s < 6; s++) box(q % 2 === 0 ? [232, 214, 246] : [255, 200, 120], x + Math.cos(a) * s * 3.2, y - 26 + Math.sin(a) * s * 2.6);
    }
    for (let yy = -6; yy <= 6; yy += 3) for (let xx = -6; xx <= 6; xx += 3) if (xx * xx + yy * yy <= 40) box(t - done < 80 ? [255, 255, 255] : [246, 240, 226], x + xx, y - 26 + yy);
    box([40, 30, 50], x + Math.cos(t * 0.01) * 4, y - 26 + Math.sin(t * 0.01) * 4);
  }));
}

/** Ripe fruit, hung where Tempus.java hangs it (in the plant's own pixels, 6 to each). */
function drawFruit(g, kind, cx, cy) {
  const rows = 22, base = rows - 2;
  const frond = (a, t) => [7 + Math.sin(a) * 10 * t + Math.sign(a) * 3 * t * t, base - Math.cos(a) * 10 * t + 3 * t * t];
  const spots = kind === 10 ? [frond(-0.8, 0.85), frond(0.8, 0.85), frond(-0.35, 0.9)] : [[2.5, base - 13], [12.5, base - 19]];
  const body = kind === 10 ? [206, 168, 110] : [176, 120, 214], light = kind === 10 ? [236, 206, 150] : [222, 190, 240];
  for (const [sx, sy] of spots) {
    const x = cx - 45 + sx * 6, y = cy - rows * 6 + 6 + sy * 6;
    g.color(...body);
    g.fill(x - 3, y - 3, 6, 6);
    g.color(...light);
    g.fill(x - 2, y - 3, 2, 2);
  }
}

/** The blue film over everything while you rewind, gold while you wind forward. */
export function shadeTempus(g, ws, x, y, clock, player) {
  skyYsmere(g, ws, last.camX, last.camY, clock);
  skyTime(g, ws, last.camX, last.camY, player);
  const t = ws.time[player.id];
  if (player.windingFwd) { // winding forward: old gold film
    g.color(200, 150, 60, 70);
    g.fill(0, 0, W, H);
    g.label('WINDING FORWARD', W / 2, 40, 2, '#fff');
    g.label(`+${Math.floor((t?.wound ?? 0) / 300)} YEARS`, W / 2, 62, 1, '#fff');
    if (ws.plots?.length) {
      const best = Math.min(1, Math.max(0, ...ws.plots.filter(p => p[3] === 0).map(p => p[2] / T.GROW_TOTAL)));
      g.color(0, 0, 0, 140);
      g.fill(W / 2 - 80, 74, 160, 8);
      g.color(255, 214, 92);
      g.fill(W / 2 - 80, 74, Math.round(160 * best), 8);
      g.label(best >= 1 ? 'YOUR PLANT HAS FRUITED' : 'YOUR PLANT GROWS', W / 2, 88, 1, rgb(255, 240, 200));
    }
  }
  if (!t || t.rewind <= 0) return;
  g.color(40, 90, 220, 90);
  g.fill(0, 0, W, H);
  g.color(200, 225, 255, 60);
  for (let k = 0; k < 40; k++) g.fill((k * 193 + clock * 7) % W, (k * 277 + clock * 13) % H, 2, 6);
  g.label(`REWINDING ${Math.ceil(t.rewind / 50)}s`, W / 2, 40, 2, '#fff');
}

// ---- the map ----

const MW = 780, MH = 546, MX = (W - MW) / 2, MY = (H - MH) / 2 + 10;
const MAP_RGB = { [T.MOON]: [206, 202, 214], [T.BASALT]: [96, 96, 104], [T.MARSH]: [96, 130, 104], [T.DESERT]: [206, 180, 130] };
let open = false, chart = null;
function picture() {
  if (chart) return chart;
  chart = document.createElement('canvas');
  chart.width = MW;
  chart.height = MH;
  const m = chart.getContext('2d');
  for (let y = 0; y < MH; y += 3) {
    for (let x = 0; x < MW; x += 3) {
      m.fillStyle = rgb(...MAP_RGB[T.biomeAt((x + 1.5) * T.MW / MW, (y + 1.5) * T.MH / MH)]);
      m.fillRect(x, y, 3, 3);
    }
  }
  return chart;
}

export const tempusMapUp = () => open;

let fwd = false;
export function inputTempus(args) {
  const { input, busy, player, commands } = args;
  inputTime(args);
  const t = !busy && input.held.has('t') && !!player.nearClock;
  if (t !== fwd || (t && !player.windKey)) {
    commands.push({ type: 'windFwd', on: t });
    fwd = t;
  }
  if (!busy && input.pressed.has('m')) open = !open;
  else if (input.pressed.has('escape')) open = false;
}

export function hudTempus(g, ws) {
  const v = last.viewer;
  hudTime(g, ws);
  hudYsmere(g, ws, v, last.camX, last.camY);
  if (!open || !v) return;
  g.color(12, 10, 24, 225);
  g.fill(MX - 8, MY - 26, MW + 16, MH + 34);
  g.image(picture(), MX, MY);
  g.label('TEMPUS   (M CLOSES)', W / 2, MY - 20, 2, '#fff');
  const dot = (x, y, c, name) => {
    const px = MX + x * MW / T.MW, py = MY + y * MH / T.MH;
    g.color(...c);
    g.fill(px - 3, py - 3, 7, 7);
    if (name) g.label(name, px, py - 14, 1, '#fff');
  };
  T.landmarks.forEach(([x, y], k) => dot(x, y, ws.found[k] ? [120, 220, 255] : [60, 60, 90], ws.found[k] ? T.LANDMARK[k][0] : null));
  dot(T.PAD.x, T.PAD.y, [255, 214, 90], 'ROCKET');
  if (ws.ys.stage >= 2) dot(14000 + 1750, 6800 + 1470, [255, 226, 150], 'YSMERE');
  dot(v.x, v.y, [255, 80, 80], 'YOU');
}

export const standingTempus = standingYsmere;
