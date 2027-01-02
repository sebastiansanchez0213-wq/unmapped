// How Corona looks (Corona.Ground's shading and CoronaLife's art). The ground is shaded in 12 pixel blocks, kept in tiles.

import { VIEW_W, VIEW_H } from '../sim/space.js';
import * as M from '../sim/coronamap.js';
import { snailIn, SNAIL_CELL } from '../sim/herd.js';
import * as C from '../sim/corona.js';
import { rgb } from './g.js';
import { frame, centred, standing } from './gameart.js';
import * as life from './coronalifeart.js';
import { apart } from './apart.js';

const CELL = 6, TILE = 40, SIZE = CELL * TILE;
const pick = (ramp, i) => ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor(i)))];

// ---- the ground ----

const DFLESH = [[6, 1, 3], [12, 2, 5], [20, 3, 8], [30, 6, 12], [44, 10, 18], [62, 16, 26]];
const RIM = [[40, 6, 12], [78, 14, 24], [120, 30, 40], [168, 60, 70], [214, 120, 124], [240, 180, 176]];
const ARTERY = [[30, 0, 6], [58, 2, 12], [92, 4, 18], [128, 8, 26], [164, 16, 34], [204, 40, 52], [236, 96, 100]];
const VESSEL = [[18, 6, 20], [36, 12, 40], [56, 20, 60], [78, 32, 82], [100, 46, 104], [124, 64, 126]];

function shadeDeep(x, y) {
  const q = M.sewers.at(x, y);
  if (!q || q[1] > 0) {
    const d = q ? q[1] : 1e9;
    if (d < 7) return pick(RIM, 4 + (d < 3 ? 1 : 0));
    if (d < 22) {
      let level = 3 - Math.trunc((d - 7) / 6);
      if (((Math.trunc(x * Math.cos(q[2]) + y * Math.sin(q[2])) % 54) + 54) % 54 < 5) level--;
      return pick(RIM, level);
    }
    let L = 0.3 + (M.fbm(x * 0.003, y * 0.003, 71) - 0.5) * 0.4;
    if (d < 60) L -= (60 - d) / 60 * 0.15;
    if (Math.abs(M.fbm(x * 0.006, y * 0.006, 33) - 0.5) < 0.02) L += 0.45;
    else if (Math.abs(M.fbm(x * 0.013 + 40, y * 0.013, 47) - 0.5) < 0.016) L += 0.25;
    return pick(DFLESH, L * 6);
  }
  const depth = Math.min(1, -q[1] / Math.max(1, q[3]));
  const a = q[2], u = x * Math.cos(a) + y * Math.sin(a), v = -x * Math.sin(a) + y * Math.cos(a);
  let L = 0.18 + depth * 0.55 + (M.fbm(u * 0.0035, v * 0.022, 81) - 0.5) * 0.36;
  if (depth < 0.08) L -= 0.2;
  return pick(ARTERY, L * 7);
}

const RAMPS = [
  [[52, 10, 16], [96, 20, 28], [136, 32, 40], [170, 52, 58], [200, 84, 86]],
  [[44, 10, 24], [78, 18, 40], [110, 30, 58], [140, 46, 76], [170, 72, 100]],
  [[110, 40, 46], [146, 62, 66], [178, 90, 90], [204, 122, 118], [226, 158, 150]],
  [[30, 6, 16], [52, 12, 28], [76, 20, 40], [100, 30, 54], [126, 46, 72]],
];
function ramp(r, L) {
  L = Math.max(0, Math.min(0.999, L)) * (r.length - 1);
  const i = Math.trunc(L), t = L - i;
  return [0, 1, 2].map(k => r[i][k] + (r[i + 1][k] - r[i][k]) * t);
}
function tone(b, x, y) {
  const grain = M.fbm(x * 0.004, y * 0.004, 3);
  if (b === M.MUSCLE) {
    const dir = M.noise(x * 0.0005, y * 0.0005, 41) * Math.PI;
    const band = Math.sin((x * Math.cos(dir) + y * Math.sin(dir)) * 0.02 + M.fbm(x * 0.0012, y * 0.0012, 43) * 4);
    const u = x * Math.cos(dir) + y * Math.sin(dir), v = -x * Math.sin(dir) + y * Math.cos(dir), thread = M.noise(u * 0.008, v * 0.075, 45), seam = M.noise(u * 0.004, v * 0.02, 46);
    const step = seam < 0.24 ? 0.4 : thread > 0.72 ? 0.6 : thread < 0.28 ? 0.47 : 0.53;
    return ramp(RAMPS[0], step + Math.round(band * 1.2 + (grain - 0.5) * 2) * 0.05);
  }
  if (b === M.VEINS) return ramp(RAMPS[1], 0.5 + (M.fbm(x * 0.002, y * 0.002, 31) - 0.5) * 0.5 + (grain - 0.5) * 0.2);
  if (b === M.BRUISE) {
    const c = ramp(RAMPS[3], 0.45 + (grain - 0.5) * 0.3);
    const m = Math.max(0, Math.min(1, (M.fbm(x * 0.0022, y * 0.0022, 29) - 0.6) / 0.15)) * 0.55;
    return [c[0] + (112 - c[0]) * m, c[1] + (30 - c[1]) * m, c[2] + (70 - c[2]) * m];
  }
  const dir = M.noise(x * 0.0004, y * 0.0004, 17) * Math.PI;
  const streak = Math.sin((x * Math.cos(dir) + y * Math.sin(dir)) * 0.012 + M.fbm(x * 0.001, y * 0.001, 19) * 5);
  return ramp(RAMPS[2], 0.55 + streak * 0.08 + (grain - 0.5) * 0.2);
}
const OFFS = [[-150, -90], [150, -70], [-90, 140], [120, 120], [0, 0]];
function flesh(x, y) {
  const warp = (M.fbm(x * 0.0015, y * 0.0015, 53) - 0.5) * 260;
  const tones = [], out = [0, 0, 0];
  for (const [ox, oy] of OFFS) {
    const b = M.biome(x + ox + warp, y + oy - warp), c = (tones[b] ??= tone(b, x, y));
    for (let k = 0; k < 3; k++) out[k] += c[k];
  }
  return out.map(v => Math.min(255, Math.trunc(v / OFFS.length)) & ~7);
}
function shadeSurface(x, y) {
  for (const m of M.mouths) {
    if (Math.abs(x - m[0]) > 100) continue;
    const d = Math.hypot(x - m[0], (y - m[1]) * 1.25);
    if (d < 96) return d < 40 ? [12, 2, 4] : d < 72 ? [26, 5, 8] : d < 86 ? (m[2] === 0 ? [170, 40, 48] : [122, 30, 70]) : (m[2] === 0 ? [90, 16, 24] : [58, 12, 34]);
  }
  const q = M.vessels.at(x, y);
  if (q && q[1] <= 0) {
    const t = 1 + q[1] / q[3], a = q[2];
    if (t > 0.86) return VESSEL[0];
    let level = 1 + Math.floor((1 - t * t) * 2.6 + (M.fbm(x * 0.01, y * 0.01, 61) - 0.5) * 0.8);
    const u = x * Math.cos(a) + y * Math.sin(a), v = -x * Math.sin(a) + y * Math.cos(a);
    if (Math.abs(Math.sin(u * 0.045 + Math.floor(v / 14) * 1.7)) > 0.985 && t < 0.7) level -= 2;
    return pick(VESSEL, level);
  }
  const c = flesh(x, y);
  return q && q[1] <= CELL ? c.map(v => Math.trunc(v * 0.6)) : c;
}

const tiles = new Map();
function tile(tx, ty) {
  const key = ty * 100000 + tx;
  let canvas = tiles.get(key);
  if (canvas) return canvas;
  if (tiles.size > 240) tiles.delete(tiles.keys().next().value);
  canvas = document.createElement('canvas');
  canvas.width = canvas.height = TILE;
  const ctx = canvas.getContext('2d'), image = ctx.createImageData(TILE, TILE), data = image.data;
  for (let j = 0; j < TILE; j++) {
    for (let i = 0; i < TILE; i++) {
      const x = tx * SIZE + i * CELL + CELL / 2, y = ty * SIZE + j * CELL + CELL / 2;
      const c = y > C.DY - 1000 ? shadeDeep(x, y - C.DY) : shadeSurface(((x % M.MW) + M.MW) % M.MW, ((y % M.MH) + M.MH) % M.MH);
      data.set([c[0], c[1], c[2], 255], (j * TILE + i) * 4);
    }
  }
  ctx.putImageData(image, 0, 0);
  tiles.set(key, canvas);
  return canvas;
}

// ---- the growths (the game's own pictures) ----

export const growthImage = (it, beat, spent) => frame(`corona/flora${it.kind}_${it.biome}`, 4, it.variant * 2 + beat, { dim: spent });
export const treeImage = (bulbs, glow, biome) => frame(`corona/tree${biome}`, 8, bulbs * 2 + (glow ? 1 : 0));
// ---- creatures and things ----

const COUNTRY_RGB = [[214, 70, 70], [178, 62, 150], [236, 150, 140], [126, 40, 96], [230, 170, 90]];
const SEGMENT = 28.05; // (the slices' width, 33, times 0.85)

/** Every veinstrider is the one picture: thirty slices of it, the head first (it faces left, so each is turned half round). */
export const veinSlice = k => frame('corona/veinstrider', 30, k);

/** A veinstrider from head to tail: at(d) gives [x, y, heading] that far behind the head. */export function worm(g, at, hue, camX, camY, head = true) {
  for (let k = 29; k >= (head ? 0 : 1); k--) {
    const [x, y, a] = at(k * SEGMENT);
    if (x - camX < -80 || x - camX > VIEW_W + 80 || y - camY < -80 || y - camY > VIEW_H + 80) continue;
    centred(g, veinSlice(k), x - camX, y - camY, a + Math.PI);
  }
}
/** A veinstrider with its head at route distance d: it takes the colour of the country it is heading for. */
function strider(g, r, d, camX, camY) {
  const [hx, hy] = C.onRoute(r, d);
  if (hx < camX - 1100 || hx > camX + VIEW_W + 1100 || hy < camY - 1100 || hy > camY + VIEW_H + 1100) return;
  const [nx, ny] = C.onRoute(r, d + 900);
  worm(g, back => C.onRoute(r, d - back), M.biome(nx, ny), camX, camY);
}

function snails(g, ws, camX, camY, viewer, clock) {
  const S = SNAIL_CELL, picture = frame('corona/snail', 1);
  if (!picture) return;
  for (let gy = Math.floor((camY - 60) / S); gy <= Math.floor((camY + VIEW_H + 60) / S); gy++) {
    for (let gx = Math.floor((camX - 60) / S); gx <= Math.floor((camX + VIEW_W + 60) / S); gx++) {
      const s = snailIn(gx, gy);
      if (!s) continue;
      apart(`snail ${s.key}`, () => {
      const h = s.h, cut = ws.snails?.[s.key];
      const wx = s.x + Math.sin(clock * 0.003 + h) * 30, wy = s.y;
      const heading = Math.cos(clock * 0.003 + h) > 0 ? 0 : Math.PI;
      // lub-dub, on its own heartbeat (faster when you are close)
      const near = !cut && viewer && Math.hypot(viewer.x - wx, viewer.y - wy) < 150;
      const period = near ? 60 : 120, beat = (clock + h % period) % period;
      const swell = 1 + 0.16 * (Math.exp(-beat / 8) + 0.5 * Math.exp(-Math.max(0, beat - 18) / 8));
      const c = g.ctx;
      c.save();
      c.translate(Math.round(wx - camX), Math.round(wy - camY));
      c.rotate(heading - Math.PI / 2); // (the picture faces down)
      c.drawImage(picture, -picture.width * swell / 2, -picture.height * swell / 2, picture.width * swell, picture.height * swell);
      c.restore();
      });
    }
  }
}

// the things in the blood: sim beast type -> the game's picture
const BLOOD = [8, 7, 10, 9];
export function beast(g, type, x, y, left, clock) {
  const kind = BLOOD[type], pace = kind === 7 ? 22 : kind === 9 ? 6 : kind === 10 ? 7 : 14;
  standing(g, frame(`corona/blood${kind}`, 2, Math.floor(clock / pace) % 2, { flip: left }), x, y);
}

const bud = document.createElement('canvas');
bud.width = bud.height = 20;
/** The heart's spark, throbbing. */
export function pacemaker(g, x, y, clock, taken) {
  if (taken) return;
  const beat = Math.max(0, Math.sin(clock * 0.09)), r = 16 + Math.trunc(beat * 6), c = bud.getContext('2d');
  c.clearRect(0, 0, 20, 20);
  const oval = (left, size, colour) => {
    c.fillStyle = colour;
    c.beginPath();
    c.arc((left + size / 2) / 4, (left + size / 2) / 4, size / 8, 0, Math.PI * 2);
    c.fill();
  };
  for (let k = 4; k >= 0; k--) oval(40 - r - k * 4, (r + k * 4) * 2, `rgba(255,${150 + k * 18},${Math.min(255, 120 + k * 20)},${(30 + (4 - k) * 18) / 255})`);
  oval(40 - r / 2, r, 'rgb(255,236,200)');
  const smooth = g.ctx.imageSmoothingEnabled;
  g.ctx.imageSmoothingEnabled = false;
  g.ctx.drawImage(bud, Math.round(x - 40), Math.round(y - 40), 80, 80);
  g.ctx.imageSmoothingEnabled = smooth;
}

// the glittering marker over a growth that holds a piece you still need (CoronaLife.Glint)
const STAR = [[5, 1], [5, 2], [5, 3], [5, 4], [5, 5], [5, 6], [5, 7], [2, 4], [3, 4], [4, 4], [6, 4], [7, 4], [8, 4], [4, 3], [6, 3], [4, 5], [6, 5]];
const HEADING = [[204, 68, 86], [89, 34, 62], [209, 148, 173], [89, 34, 47]];
export function glint(g, piece, x, y, clock) {
  const b = Math.floor(clock / 8) % 2, B = 3, left = Math.round(x - 16), top = Math.round(y - 22);
  const cc = HEADING[piece].map((v, k) => Math.trunc((v + [255, 235, 235][k] * 4) / 5));
  const box = (px, py, w, h) => g.fill(left + px, top + py, w, h);
  g.color(20, 4, 10);
  for (const [px, py] of STAR) box((px - 1) * B, (py - 1 - b) * B + B, B * 3, B * 3);
  g.color(...cc);
  for (const [px, py] of STAR) box(px * B, (py - b) * B + B, B, B);
  g.color(255, 250, 240);
  box(5 * B, (4 - b) * B + B, B, B);
  if (b === 0) { box(5 * B, 2 * B, B, B); box(8 * B, 5 * B, B, B); }
  g.color(20, 4, 10);
  for (let k = 0; k < 3; k++) box((4 - k) * B - 2 + k * B, (11 + k + b) * B - 2, (3 - k) * B + 4, B + 4);
  g.color(...cc);
  for (let k = 0; k < 3; k++) box((4 + k) * B, (11 + k + b) * B, (3 - 2 * k > 0 ? 3 - 2 * k : 1) * B, B);
}
// ---- the world ----

/** The bare ground of a screen. */
export function ground(ctx, camX, camY) {
  const smooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  const ox = Math.round(camX), oy = Math.round(camY);
  for (let ty = Math.floor(oy / SIZE); ty <= Math.floor((oy + VIEW_H) / SIZE); ty++) {
    for (let tx = Math.floor(ox / SIZE); tx <= Math.floor((ox + VIEW_W) / SIZE); tx++) ctx.drawImage(tile(tx, ty), tx * SIZE - ox, ty * SIZE - oy, SIZE, SIZE);
  }
  ctx.imageSmoothingEnabled = smooth;
}

let last = { ws: null, clock: 0, viewer: null, camX: 0, camY: 0 };
const trails = new Map();

export function paintCorona(g, ws, camX, camY, clock, viewer) {
  last = { ws, clock, viewer, camX, camY };
  ground(g.ctx, camX, camY);

  if (camY > C.DY - 2000) { // the deep
    for (const m of M.mouths) { // light from the way up
      const x = m[0] - camX, y = m[1] + C.DY - camY;
      if (x < -150 || y < -150 || x > VIEW_W + 150 || y > VIEW_H + 150) continue;
      g.color(255, 190, 170, 40);
      g.oval(x - 90, y - 66, 180, 132);
      g.color(255, 220, 200, 70);
      g.oval(x - 44, y - 32, 88, 64);
      g.label('E  SWIM UP', x, y - 70, 1, '#fff');
    }
    apart('pacemaker', () => pacemaker(g, C.PACEMAKER[0] - camX, C.PACEMAKER[1] + C.DY - camY, clock, ws.core));
    for (let k = 0; k < 40; k++) { // cells drifting by
      const h = M.cell(k, 3, 77), x = (((h % 2000) + clock * (0.6 + (h % 7) * 0.2) - camX) % 1100 + 1100) % 1100 - 60;
      const y = ((((h >>> 11) % 900) - camY) % 700 + 700) % 700 - 30;
      if (!M.blood(x + camX, y + camY - C.DY)) continue;
      apart(`drifting ${k}`, () => {
      g.color(230, 80, 90, 150);
      g.oval(x - 8, y - 6, 16, 12);
      g.color(120, 10, 24, 150);
      g.oval(x - 3, y - 2, 7, 5);
      });
    }
    life.deepPlants(g, camX, camY);
    life.cells(g, camX, camY, clock);
    ws.beasts.forEach(([type, bx, by], i) => apart(`blood ${i}`, () => beast(g, type, bx - camX, by + C.DY - camY, !!viewer && viewer.x < bx, clock)));
    return;
  }

  for (const m of M.mouths) {
    const x = m[0] - camX, y = m[1] - camY;
    if (x < -150 || y < -150 || x > VIEW_W + 150 || y > VIEW_H + 150) continue;
    g.label(m[2] === 0 ? 'E  DOWN THE ARTERY' : 'E  DOWN THE VEIN', x, y - 90, 1, '#fff');
  }
  life.plants(g, camX, camY);

  const stand = [];
  const low = [1, 2].flatMap(what => C.growthsIn(ws.up, what, camX - 120, camY - 40, camX + VIEW_W + 120, camY + VIEW_H + 260));
  const tall = C.growthsIn(ws.up, 0, camX - 120, camY - 60, camX + VIEW_W + 120, camY + VIEW_H + 300);
  for (const it of [...low, ...tall]) {
    const beat = (clock + (M.cell(it.x | 0, it.y | 0, 5) % 90)) % 90 < 14 ? 1 : 0;
    const image = growthImage(it, beat, ws.cut[it.key] > clock);
    stand.push([it.y, () => apart(`growth ${it.key}`, () => standing(g, image, it.x - camX, it.y - camY + 6))]);
  }
  stand.sort((a, b) => a[0] - b[0]).forEach(s => s[1]());
  for (const t of C.trees(ws.up)) {
    if (t[0] < camX - 60 || t[0] > camX + VIEW_W + 60 || t[1] < camY - 20 || t[1] > camY + VIEW_H + 160) continue;
    apart(`tree ${t[3]}`, () => standing(g, treeImage(3 - (ws.picked[t[3]]?.[0] ?? 0), (clock + t[3] * 7) % 60 < 12, t[2]), t[0] - camX, t[1] - camY));
  }
  // the animals, then the snails, then the veinstriders over them (the game's order)
  life.animals(g, camX, camY, ws.herd ?? []);
  snails(g, ws, camX, camY, viewer, clock);
  C.striderHeads(clock).forEach(([r, d], i) => apart(`strider ${i}`, () => strider(g, r, d, camX, camY)));
  if (viewer?.call?.here) strider(g, viewer.call.r, viewer.call.d, camX, camY);
  // glints over the pieces still needed
  if (!ws.armor) for (const it of tall) {
    if (it.kind >= 4 || ws.piece[it.kind] || ws.cut[it.key] > clock) continue;
    const image = growthImage(it, 0, false);
    if (image) glint(g, it.kind, it.x - camX, it.y - camY + 6 - image.height - 26, clock);
  }
}

/** Under each of the crew: the veinstrider they are riding, trailing the way it came. */
export function underCorona(g, o, x, y) {
  if (!o.vride) { trails.delete(o.id); return; }
  let trail = trails.get(o.id);
  if (!trail || Math.hypot(trail[0][0] - o.x, trail[0][1] - o.y) > 100) trails.set(o.id, trail = [[o.x, o.y]]);
  if (Math.hypot(trail[0][0] - o.x, trail[0][1] - o.y) >= 4) trail.unshift([o.x, o.y]);
  if (trail.length > 240) trail.length = 240;
  const camX = o.x - x, camY = o.y - y;
  worm(g, back => {
    let left = back;
    for (let i = 1; i < trail.length; i++) {
      const [ax, ay] = trail[i - 1], [bx, by] = trail[i], d = Math.hypot(ax - bx, ay - by);
      if (left <= d) return [ax + (bx - ax) * left / d, ay + (by - ay) * left / d, Math.atan2(ay - by, ax - bx)];
      left -= d;
    }
    const [ex, ey] = trail[trail.length - 1];
    return [ex - left, ey, 0];
  }, M.biome(o.x, o.y), camX, camY);
}

/** After each of the crew: their platelet swarm, and any tall growth they are standing behind. */
export function overCorona(g, o, x, y, ws) {
  if (!o.coronaDeep && !o.vride) {
    for (const it of C.growthsIn(ws.up, 0, o.x - 100, o.y, o.x + 100, o.y + 260)) {
      const image = growthImage(it, 0, ws.cut[it.key] > last.clock);
      if (image && o.y < it.y - 4 && Math.abs(o.x - it.x) < image.width / 2 + 14 && o.y > it.y - image.height - 30) apart(`growth ${it.key}`, () => standing(g, image, x + it.x - o.x, y + it.y - o.y + 6));
    }
  }
  if (ws.armor) life.swarm(g, o, x, y, last.clock);
}
// ---- the veinstrider's map ----

const MAP_W = 780, MAP_H = 520, MAP_X = (VIEW_W - MAP_W) / 2, MAP_Y = (VIEW_H - MAP_H) / 2;
let mapOpen = false, mapPicture = null;
function picture() {
  if (mapPicture) return mapPicture;
  mapPicture = document.createElement('canvas');
  mapPicture.width = MAP_W;
  mapPicture.height = MAP_H;
  const m = mapPicture.getContext('2d');
  for (let y = 0; y < MAP_H; y += 4) {
    for (let x = 0; x < MAP_W; x += 4) {
      m.fillStyle = rgb(...COUNTRY_RGB[M.biome((x + 2) * M.MW / MAP_W, (y + 2) * M.MH / MAP_H)].map(v => v * 0.55));
      m.fillRect(x, y, 4, 4);
    }
  }
  m.strokeStyle = 'rgb(200,150,220)';
  m.lineWidth = 2;
  for (const route of M.routes) {
    m.beginPath();
    route.forEach(([x, y], k) => (k === 0 ? m.moveTo(x * MAP_W / M.MW, y * MAP_H / M.MH) : m.lineTo(x * MAP_W / M.MW, y * MAP_H / M.MH)));
    m.stroke();
  }
  return mapPicture;
}

export const mapUp = () => mapOpen;

export function inputCorona({ input, player, commands, busy }) {
  if (!player.vride) { mapOpen = false; return; }
  if (!busy && input.pressed.has('m')) mapOpen = !mapOpen;
  else if (input.pressed.has('escape')) mapOpen = false;
  if (!mapOpen) return;
  for (const c of input.clicks) {
    if (c.x < MAP_X || c.y < MAP_Y || c.x > MAP_X + MAP_W || c.y > MAP_Y + MAP_H) continue;
    commands.push({ type: 'rideTo', x: Math.round((c.x - MAP_X) * M.MW / MAP_W), y: Math.round((c.y - MAP_Y) * M.MH / MAP_H) });
    mapOpen = false;
  }
}

export function hudCorona(g, ws) {
  const v = last.viewer;
  if (!mapOpen || !v) return;
  g.color(20, 0, 6, 220);
  g.fill(MAP_X - 8, MAP_Y - 28, MAP_W + 16, MAP_H + 36);
  g.image(picture(), MAP_X, MAP_Y);
  g.label('CLICK WHERE TO GO   (M CLOSES)', VIEW_W / 2, MAP_Y - 20, 2, '#fff');
  const dot = (x, y, colour, name) => {
    const px = MAP_X + x * MAP_W / M.MW, py = MAP_Y + y * MAP_H / M.MH;
    g.color(...colour);
    g.fill(px - 4, py - 4, 9, 9);
    if (name) g.label(name, px, py - 16, 1, '#fff');
  };
  for (const m of M.mouths) dot(m[0], m[1], [20, 0, 4]);
  dot(C.corona.pad.x, C.corona.pad.y, [255, 214, 90], 'ROCKET');
  if (!v.coronaDeep) dot(v.x, v.y, [255, 255, 255], 'YOU');
}
