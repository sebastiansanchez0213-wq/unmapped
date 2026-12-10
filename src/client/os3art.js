import * as Rays from '../sim/os3/rays.js';
import * as Q from '../sim/os3/quest.js';
// Drawing and keys of Osseon 3.0: the land, the cities, the rooms, and who stands in them. Battle, menus and maps
// are in os3ui.js. Everything is square pixels in deep blue, cyan and bone.

import * as M from '../sim/os3/map.js';
import { rayfolk, RISEN_ROBES } from './os3rayfolk.js';
import { liveRay } from './os3liveray.js';
import { roamArt, roamOver } from './os3roamart.js';
import { bury } from './os3buried.js';
import { CITIES, SPECIES, ROUTES } from '../sim/os3/data.js';
import { keeperOf } from '../sim/os3/world.js';
import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { frame, centred } from './gameart.js';
import { shadow } from './planetdraw.js';
import { drawFight } from './osseonart.js';
import { alien, lacunari } from './os3sprites.js';
import { redHouse, mawGate, rockArt } from './os3red.js';
import { furnitureOf } from '../sim/os3/rooms.js';
import { follower } from './os3follow.js';
import { STEPS, OVER, GATE, spotOf } from '../sim/os3/story.js';
import { GREENS, CHIMES } from '../sim/os3/town.js';
import { SITE_THINGS, BUILDERS } from '../sim/os3/wildroad.js';

const CELL = 4, N = 64, TILE = N * CELL;
const hsh = (x, y) => { const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return n - Math.floor(n); };
export let seen = { ws: null, viewer: null, cx: 0, cy: 0, clock: 0 };

// three shades of each ground: [base, speck, dark]. Soul sand is all browns; the acid is all teals.
const GROUND = {
  [M.OUT]: [[40, 27, 24], [52, 36, 30], [30, 20, 19]],
  [M.WILD]: [[112, 80, 58], [134, 98, 70], [92, 64, 48]],
  [M.SHORE]: [[150, 120, 80], [172, 142, 100], [126, 98, 64]],
  [M.SAND]: [[142, 106, 76], [164, 126, 92], [122, 90, 66]],
  [M.EDGE]: [[104, 76, 58], [124, 92, 70], [86, 62, 48]],
  [M.ACID]: [[24, 140, 148], [60, 186, 186], [16, 108, 122]],
  [M.FLOOR]: [[88, 62, 48], [104, 76, 58], [72, 50, 40]],
  [M.ROAD]: [[188, 152, 112], [208, 172, 130], [160, 126, 92]],
  [M.TUFT]: [[100, 86, 46], [134, 116, 60], [76, 64, 36]],
  [M.DARK]: [[52, 36, 30], [68, 48, 40], [36, 24, 22]],
  [M.WALK]: [[150, 208, 200], [180, 230, 220], [100, 160, 156]],
};

const BROWN = { ground: [52, 36, 30], road: [104, 78, 58], walls: [[86, 60, 48], [74, 52, 46], [96, 68, 50]], roofs: [[58, 28, 24], [46, 26, 28], [70, 40, 24]], special: { trial: [112, 62, 22], shop: [88, 40, 22], rest: [70, 30, 34] }, trim: [38, 22, 18], rim: [168, 118, 76], glow: [255, 184, 82] };
const TEAL = { ground: [8, 44, 56], road: [48, 98, 100], walls: [[30, 72, 80], [24, 62, 74], [36, 82, 84]], roofs: [[12, 44, 56], [10, 52, 60], [18, 38, 52]], special: { trial: [18, 96, 92], shop: [14, 72, 86], rest: [24, 58, 88] }, trim: [8, 30, 40], rim: [92, 184, 170], glow: [130, 255, 224] };
const CRIMSON = { ...BROWN, glow: [255, 58, 32], rim: [134, 36, 40] };
const LOOK = [BROWN, TEAL, CRIMSON];
/** Tealmere's houses are the same shapes, weathered the colour of the sea. */
function seaworn(image, look = 'hue-rotate(178deg) saturate(1.05) brightness(1.55)') {
  const out = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height }), c = out.getContext('2d');
  c.filter = look;
  c.drawImage(image, 0, 0);
  return out;
}
/** The paint on the houses out at sea: all teal, a shade lighter or darker from one to the next. */
const SEASIDE = [[138, 2.5, 0.72], [134, 2.3, 0.84], [142, 2.7, 0.64], [130, 2.1, 0.92], [146, 2.3, 0.76], [136, 1.8, 0.86], [140, 2, 0.68]]
  .map(([turn, rich, light]) => `grayscale(1) sepia(1) hue-rotate(${turn}deg) saturate(${rich}) brightness(${light})`);
function boat(g, x, y, i) {
  const hull = [[196, 92, 60], [226, 176, 70], [240, 236, 224], [66, 110, 170]][i % 4];
  box(g, [235, 255, 252, 150], x - 40, y + 16, 80, 6);
  box(g, hull, x - 34, y, 68, 10); box(g, hull.map(v => v * 0.75), x - 28, y + 10, 56, 8); box(g, [255, 245, 215], x - 34, y, 68, 3);
}
/** Smooth noise, 0 to 1. */
function soft(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = hsh(i, j), b = hsh(i + 1, j), c = hsh(i, j + 1), d = hsh(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
/** One dot of ground at (wx, wy), `far` paces outside the edge of a path (less than nothing is on it). */
function paving(wx, wy, far, dirt, stone) {
  const d = far + (soft(wx / 9, wy / 9) - 0.5) * 30;
  const slab = (across, down, shift, keep) => {
    const row = Math.floor(wy / down), x = wx + (row % 2) * shift, col = Math.floor(x / across), h = hsh(col, row);
    if (h < keep) return null;
    const i = x % across, j = wy % down;
    if (i === 0 || j === 0) return stone.map(v => v * 0.48);
    const k = 0.86 + h * 0.26 + (j === 1 ? 0.14 : j === down - 1 ? -0.14 : 0);
    return stone.map(v => v * k);
  };
  if (d < -24) return slab(11, 8, 5, 0);                                    // big slabs
  if (d < 14) return slab(6, 5, 3, Math.max(0, (d + 24) / 40)) ?? dirt;     // small ones, more of them lost the further out
  if (d < 34 && hsh(Math.floor(wx / 3), Math.floor(wy / 2)) > 0.95) return stone.map(v => v * 0.72);
  return dirt;
}
/** Brown dust hanging over everything: a thin wash, and thicker banks of it that drift past. */
function haze(g, camX, camY, clock) {
  const c = g.ctx, wrap = (v, n) => ((v % n) + n) % n;
  c.fillStyle = 'rgba(132,88,52,0.025)';
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 14; i++) {
    const x = wrap(hsh(i, 11) * 1900 + clock * (0.35 + hsh(i, 12) * 0.5) - camX * 1.15, 1900) - 470;
    const y = wrap(hsh(i, 13) * 1300 + Math.sin(clock / 130 + i) * 40 - camY * 1.15, 1300) - 330;
    const rad = 190 + hsh(i, 14) * 220;
    const bank = c.createRadialGradient(x, y, 0, x, y, rad);
    bank.addColorStop(0, `rgba(158,110,68,${0.06 + 0.025 * Math.sin(clock / 90 + i * 2)})`);
    bank.addColorStop(1, 'rgba(158,110,68,0)');
    c.fillStyle = bank;
    c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
}
/** The beach and the sea: wet sand at the water's edge drying out into dark earth; foam, shallows, then deep water. */
function shoreline(wx, wy, k, r) {
  const d = M.coast(wx * CELL, wy * CELL), mix = (a, b, q) => a.map((v, n) => v + (b[n] - v) * Math.max(0, Math.min(1, q)));
  const ripple = soft(wx / 21, wy / 7), grit = r > 0.94 ? 1.14 : r < 0.06 ? 0.86 : 1;
  if (k === M.SHORE) {
    const dry = mix([128, 102, 68], [43, 30, 18], (d - 190) / (M.BEACH - 200) + (soft(wx / 13, wy / 13) - 0.5) * 0.5);
    let c = mix([74, 62, 46], dry, (d - 40) / 70);
    if (d > 60 && Math.abs(Math.sin(d / 17 + ripple * 5)) < 0.12) c = c.map(v => v * 0.84);
    if (r > 0.9975 && d < 300) c = [206, 190, 160]; // a shell
    return c.map(v => v * grit);
  }
  const tone = 0.92 + soft(wx / 29 + 4, wy / 23) * 0.16;
  if (d > 6 || d < -5000) return [52, 140, 200].map(v => v * grit * tone); // pools inland
  if (d > -30 + ripple * 24) return [244, 255, 252]; // foam
  let c = mix([132, 206, 232], [52, 142, 204], -d / 340); // clear sea water
  c = mix(c, [34, 110, 178], (-d - 340) / 1300);
  c = mix(c, [46, 128, 192], (soft(wx / 83, wy / 61) - 0.52) * 2.2).map(v => v * (0.97 + (tone - 0.92) * 0.4));
  if ((d > -170 && Math.abs(Math.sin(d / 21 + ripple * 4)) < 0.1) || Math.abs(soft(wx / 17, wy / 5) - 0.5) < 0.014) c = mix(c, [150, 214, 240], 0.6);
  return c.map(v => v * (1 + (grit - 1) * 0.35));
}
/** Pier and boardwalk timber: warm tan planks laid across the way you walk, dark at the edges. */
function planks(wx, wy, r, edge) {
  const x = wx * CELL, y = wy * CELL, pier = M.PIERS.find(p => x > p.x0 && x < p.x1 && y > p.y0 && y < p.y1);
  const run = pier?.flat ? wx : wy, over = pier?.flat ? wy : wx, board = Math.floor(run / 7), along = over + (board % 4) * 11;
  if (pier) {
    const side = pier.flat ? Math.min(y - pier.y0, pier.y1 - y) : Math.min(x - pier.x0, pier.x1 - x);
    if (side < 11) return run % 12 < 3 ? [244, 218, 166] : [92, 56, 30]; // a rail with its posts
  }
  if (edge) return [78, 46, 24];
  const shade = 0.86 + hsh(board, Math.floor(along / 40)) * 0.24;
  if (along % 40 === 3 && run % 7 === 3) return [70, 44, 26];
  return [204, 160, 104].map(v => v * shade * (run % 7 === 0 ? 0.52 : along % 40 === 0 ? 0.64 : r > 0.95 ? 0.9 : 1));
}
const tiles = new Map();
const LAVA = [[112, 24, 18], [98, 18, 15], [86, 15, 14], [122, 30, 20], [76, 13, 12], [104, 22, 16]];
/** The island's ground: big flat slabs of red lava rock split apart like dry earth. Each is pitted with little holes,
 *  catches the light along its top edge and falls into shadow along its bottom one. `dim` darkens the lot. */
function lava(wx, wy, dim) {
  wx = Math.floor(wx / 3) * 3 + 1; wy = Math.floor(wy / 3) * 3 + 1; // in fat square pixels
  const x = wx + (soft(wx / 13, wy / 13) - 0.5) * 11 + (soft(wx / 4, wy / 4 + 9) - 0.5) * 3; // so the cracks wander
  const y = wy + (soft(wx / 13 + 7, wy / 13) - 0.5) * 11 + (soft(wx / 4 + 5, wy / 4) - 0.5) * 3;
  let near = 1e9, next = 1e9, own = 0, ax = 0, ay = 0, bx = 0, by = 0;
  const i = Math.floor(x / 44), j = Math.floor(y / 36);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const p = i + a, q = j + b, sx = p * 44 + hsh(p, q) * 38, sy = q * 36 + hsh(q, p + 3) * 31, far = Math.hypot(x - sx, y - sy);
    if (far < near) { next = near; bx = ax; by = ay; near = far; own = hsh(p * 3 + 1, q * 7); ax = sx; ay = sy; }
    else if (far < next) { next = far; bx = sx; by = sy; }
  }
  const apart = Math.hypot(bx - ax, by - ay) || 1, edge = (next * next - near * near) / (2 * apart); // dots to the crack
  if (edge < 2) return [20 * dim, 2 * dim, 3 * dim];
  const up = -((bx - ax) * 0.5 + (by - ay)) / apart; // which side of the slab that crack is on
  const bevel = edge < 5.5 ? (up > 0.2 ? 1.36 : up < -0.2 ? 0.64 : 0.86) : 1;
  const hole = hsh(wx * 5 + 2, wy * 3), grain = 0.9 + Math.round(soft(wx / 11, wy / 9) * 3) * 0.07; // in steps, not a smooth wash
  const pit = hole > 0.87 ? 0.68 : hole < 0.05 ? 1.28 : 1;
  return LAVA[Math.floor(own * LAVA.length)].map(v => v * bevel * grain * pit * dim);
}
/** Cinderwell underfoot, `d` paces from the nearest path. The paths are only where feet have crushed the rocks to grit:
 *  they have no edge, they just thin out into the stones. */
function redGround(wx, wy, d, r) {
  const rock = lava(wx, wy, 0.58);
  const worn = Math.max(0, Math.min(1, (10 - d - (soft(wx / 11, wy / 11) - 0.5) * 46 - (r - 0.5) * 16) / 42));
  if (!worn) return rock;
  const fat = hsh(Math.floor(wx / 3) * 7, Math.floor(wy / 3) * 5);
  const grit = [74, 20, 15].map(v => v * (fat > 0.85 ? 1.3 : fat < 0.18 ? 0.76 : 1));
  const keep = worn * (hsh(Math.floor(wx / 3), Math.floor(wy / 3)) > 0.93 ? 0.35 : 0.9); // a few stones still poke through
  return rock.map((v, n) => v + (grit[n] - v) * keep);
}
function tile(tx, ty) {
  const key = `${tx},${ty}`;
  let image = tiles.get(key);
  if (image) return image;
  image = document.createElement('canvas');
  image.width = image.height = N;
  const ctx = image.getContext('2d'), out = ctx.createImageData(N, N), kinds = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i < N; i++) { // sampled a little astray, so that one ground frays into the next
    const x = (tx * N + i) * CELL + 2, y = (ty * N + j - 1) * CELL + 2;
    const jig = M.coast(x, y) < -80 ? 0 : 1; // timber out at sea has straight edges
    kinds[j * N + i] = M.terrain(x + jig * ((soft(x / 36, y / 36) - 0.5) * 34 + (hsh(x, y) - 0.5) * 10), y + jig * (soft(y / 36 + 9, x / 36) - 0.5) * 34);
  }
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const wx = tx * N + i, wy = ty * N + j, k = kinds[(j + 1) * N + i], above = kinds[j * N + i], r = hsh(wx, wy);
      let c = GROUND[k][r > 0.93 ? 1 : r < 0.07 ? 2 : 0];
      if (k === M.WILD) { // open country: slow dunes, cracks, a chip of old bone here and there
        c = c.map(v => v * (soft(wx / 31, wy / 31) * 0.34 + 0.82) * (Math.abs(soft(wx / 9, wy / 9) - 0.5) < 0.012 ? 0.72 : 1));
        if (r > 0.9975) c = [214, 190, 156];
      }
      const town = k === M.FLOOR || k === M.ROAD || k === M.WALK || k === M.ACID ? M.townAt(wx * CELL, wy * CELL) : null;
      if (town) {
        const L = LOOK[M.TOWNS.indexOf(town)], x = wx * CELL, y = wy * CELL;
        const lump = (soft(x / 90, y / 90) * 0.28 + 0.86) * (r > 0.95 ? 1.22 : r < 0.06 ? 0.8 : 1);
        c = paving(wx, wy, M.streetDist(town, x, y), L.ground.map(v => v * lump), [128, 102, 80]);
        if (town.water && k === M.WALK) { // a boardwalk: long grey planks side by side, a nail now and then
          const plank = Math.floor(wx / 9), along = wy + (plank % 4) * 13, shade = 0.82 + hsh(plank, Math.floor(along / 46)) * 0.3;
          const nail = along % 46 === 3 && (wx % 9 === 3 || wx % 9 === 6);
          c = nail ? [38, 94, 88] : [112, 178, 152].map(v => v * shade * (wx % 9 === 0 ? 0.42 : along % 46 === 0 ? 0.55 : r > 0.95 ? 0.86 : 1));
        }
      }
      if (above !== k) {
        if (town) { if (town.water && above === M.WALK) c = [120, 74, 44]; }
        else if (above === M.OUT) c = [22, 14, 13]; else if (k === M.ACID) c = [150, 240, 226]; else if (above === M.ACID) c = [60, 42, 34];
      }
      if (k !== M.ACID && k !== M.SHORE && !(town?.water && k === M.WALK)) { // Osseon's earth: between #1a1109 and #2b1e12
        let v = (c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1 - 50) / 100;
        if (k === M.WILD) { // broad patches, ridges, cracks, clumps of pebbles
          const big = soft(wx / 67, wy / 67), mid = soft(wx / 19 + 5, wy / 19);
          v = 0.45 + (big - 0.5) * 1.9 + (mid - 0.5) * 0.8;
          if (Math.abs(soft(wx / 31 + 9, wy / 13) - 0.5) < 0.022) v += 0.55;
          if (Math.abs(soft(wx / 9, wy / 9) - 0.5) < 0.012) v = -0.6;
          if (soft(wx / 4 + 3, wy / 4) > 0.76 && soft(wx / 43, wy / 43 + 7) > 0.56) v += 0.8;
          if (r > 0.93) v += 0.4; else if (r < 0.08) v -= 0.5;
          if (r > 0.9988) v = 2.6; // a chip of old bone
        }
        v = Math.max(-0.7, Math.min(v > 2 ? v : 1.5, v));
        c = [22 + 15 * v, 14 + 12 * v, 7 + 8 * v];
      }
      if (k === M.ACID && (!town || town.water)) c = shoreline(wx, wy, k, r);
      else if (!town && k === M.SHORE) c = shoreline(wx, wy, k, r);
      if (town?.water && k === M.ACID && above === M.WALK) c = c.map(v => v * 0.8); // the shadow under the planks
      if (k === M.WALK && (!town || town.water)) { const at = (j + 1) * N + i; c = planks(wx, wy, r, kinds[at - N] === M.ACID || kinds[at + N] === M.ACID || (i > 0 && kinds[at - 1] === M.ACID) || (i < N - 1 && kinds[at + 1] === M.ACID)); }
      if (town?.water) {
        const inland = M.bank(town, wx * CELL, wy * CELL), mix = (p, q, u) => p.map((v, n) => v + (q[n] - v) * Math.max(0, Math.min(1, u)));
        const wob = soft(wx / 5, wy / 5) - 0.5;
        if (k === M.FLOOR) { // dark teal sand: wet at the edge, a paler tide line, weedy patches further in
          const drift = 0.9 + soft(wx / 17, wy / 11) * 0.2;
          let sand = mix([66, 116, 108], [32, 82, 80], (inland - 14 + wob * 22) / 26);
          sand = mix([44, 96, 96], sand, (inland - 5 + wob * 8) / 8);
          if (inland > 34 && soft(wx / 11 + 40, wy / 9) > 0.62) sand = r > 0.6 ? [34, 100, 78] : [22, 68, 62]; // weed
          if (r > 0.992) sand = [140, 186, 168]; else if (r > 0.93) sand = sand.map(v => v * 1.22); else if (r < 0.07) sand = sand.map(v => v * 0.8);
          c = sand.map(v => v * drift);
        } else if (k === M.ACID) { // clear over the shallows, darkening as it drops away; a broken lick of foam
          const out = -inland + wob * 9;
          c = mix([62, 142, 150], [44, 128, 188], out / 26);
          c = mix(c, [36, 112, 176], (out - 26) / 28 + (soft(wx / 61, wy / 43) - 0.5) * 1.4);
          if (soft(wx / 11, wy / 3) > 0.75 && out > 20) c = mix(c, [108, 184, 224], 0.55); // little waves
          if (out < 5 && soft(wx / 7 + 3, wy / 7) > 0.42) c = [172, 218, 218];
          else if (Math.abs(out - 17) < 1.6 && soft(wx / 13, wy / 13 + 8) > 0.6) c = [104, 176, 200];
          c = c.map(v => v * (r > 0.95 ? 1.05 : r < 0.05 ? 0.95 : 1));
        }
      }
      if (!town && k !== M.ACID && M.onIsle(wx * CELL, wy * CELL)) c = lava(wx, wy, 1);
      if (town?.red) c = redGround(wx, wy, M.streetDist(town, wx * CELL, wy * CELL), r);
      if (town?.id === 'brinehollow' && k === M.WALK) c = [c[0] * 0.62, c[1] * 0.78, c[2] * 0.68]; // old green timber
      if (town?.bone) c = [c[0] * 0.6 + 112, c[1] * 0.6 + 104, c[2] * 0.6 + 84]; // the streets of Marrowgate are bleached
      const p = (j * N + i) * 4;
      out.data[p] = c[0]; out.data[p + 1] = c[1]; out.data[p + 2] = c[2]; out.data[p + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
  bury(ctx, tx, ty);
  tiles.set(key, image);
  if (tiles.size > 120) tiles.delete(tiles.keys().next().value);
  return image;
}

const box = (g, c, x, y, w, h) => { g.color(...c); g.fill(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

function room(g, ws, r, cx, cy, clock) {
  box(g, [12, 7, 6], 0, 0, W, H);
  const x = r.rx - cx, y = r.ry - cy, town = r.kind === 'outpost' ? null : CITIES[r.at.city], RW = M.ROOM_W, RH = M.ROOM_H;
  const FLOORS = { chapel: [96, 84, 78], tavern: [104, 62, 34], school: [128, 94, 56], library: [74, 46, 38], bath: [116, 100, 84], trial: [78, 52, 40], hall: [108, 56, 40], rest: [100, 66, 56], home1: [108, 76, 46], home2: [80, 62, 50], home3: [116, 88, 58], home4: [96, 58, 38], home5: [72, 50, 40] };
  const wood = FLOORS[r.kind === 'home' ? `home${r.variant}` : r.at?.look] ?? [92, 60, 40], dark = [46, 28, 20], brass = [212, 160, 88], light = [255, 196, 104];
  const shade = (c, k) => c.map(v => Math.min(255, v * k));
  box(g, [20, 11, 8], x - 24, y - 24, RW + 48, RH + 48); box(g, [88, 58, 40], x - 16, y - 16, RW + 32, RH + 32); box(g, dark, x - 6, y - 6, RW + 12, RH + 12);
  // floorboards
  for (let j = 84, row = 0; j < RH; j += 20, row++) {
    for (let i = -(row * 52 % 96); i < RW; i += 96) {
      const a = Math.max(0, i), w = Math.min(RW, i + 96) - a, k = 0.84 + hsh(i + r.id * 7, row) * 0.3;
      if (w <= 0) continue;
      box(g, shade(wood, k), x + a, y + j, w, Math.min(20, RH - j));
      box(g, shade(wood, k * 1.18), x + a, y + j, w, 4);
      box(g, dark, x + a, y + j, 4, Math.min(20, RH - j));
      if (w > 48 && hsh(row, i) > 0.6) box(g, shade(wood, k * 0.75), x + a + 20, y + j + 10, 24, 4);
    }
    box(g, dark, x, y + j, RW, 2);
  }
  // the back wall: stone below, beams across
  box(g, [58, 38, 30], x, y, RW, 88);
  for (let j = 4, row = 0; j < 80; j += 16, row++) for (let i = (row % 2) * 16; i < RW - 8; i += 32) { const k = 0.8 + hsh(i, j + r.id) * 0.4; box(g, shade([76, 52, 40], k), x + i, y + j, 28, 12); box(g, shade([104, 74, 56], k), x + i, y + j, 28, 4); }
  box(g, dark, x, y + 80, RW, 8); box(g, brass, x, y + 88, RW, 4); box(g, [0, 0, 0, 90], x, y + 92, RW, 16);
  for (let i = 0; i <= RW - 16; i += 151) { box(g, dark, x + i, y, 16, 92); box(g, wood, x + i + 4, y, 6, 88); }
  // a rug
  const rug = r.kind === 'trial' ? [132, 44, 36] : r.kind === 'rest' ? [112, 62, 76] : [128, 78, 36];
  box(g, dark, x + 214, y + 224, 192, 132); box(g, rug, x + 218, y + 228, 184, 124); box(g, brass, x + 230, y + 240, 160, 100); box(g, rug, x + 236, y + 246, 148, 88);
  for (let i = 0; i < 4; i++) box(g, brass, x + 298 - i * 12, y + 278 + i * 8, 24 + i * 24, 4), box(g, brass, x + 298 - i * 12, y + 302 - i * 8, 24 + i * 24, 4);
  // hanging lanterns and the pools of light under them
  const beat = Math.sin(clock / 14);
  for (const i of [76, 226, 378, 528]) {
    for (const [s, a] of [[130, 12], [90, 16], [56, 20]]) box(g, [...light, a + beat * 4], x + i + 8 - s / 2, y + 70 - s / 3, s, s);
    box(g, dark, x + i + 6, y, 4, 28); box(g, [20, 11, 8], x + i - 4, y + 28, 24, 28); box(g, light, x + i, y + 34, 16, 16 + beat * 2); box(g, [255, 244, 210], x + i + 6, y + 38, 4, 8); box(g, brass, x + i - 4, y + 26, 24, 6); box(g, brass, x + i - 2, y + 56, 20, 4);
  }
  const door = (dx, dy, w, h, label) => { box(g, brass, x + dx - 4, y + dy - 4, w + 8, h + 8); box(g, [16, 9, 6], x + dx, y + dy, w, h); box(g, [...light, 60], x + dx + 6, y + dy + 4, w - 12, h - 8); g.label(label, x + dx + w / 2, y + dy - 16, 1, '#ffdca0'); };
  if (r.kind === 'outpost') { door(4, 200, 34, 120, 'BACK'); door(RW - 38, 200, 34, 120, 'ONWARD'); }
  else door(RW / 2 - 46, RH - 22, 92, 18, 'OUT');
  g.label(r.kind === 'outpost' ? r.name : r.kind === 'home' ? 'A HOUSE' : r.at.name ?? town.name, x + RW / 2, y - 44, 2, '#ffdca0');
  // what this room is for decides what stands in it, and what hangs on the back wall
  const look = r.kind === 'home' ? `home${r.variant ?? 0}` : r.kind === 'outpost' ? 'outpost' : r.at.look;
  const hang = (px, w, col) => { box(g, dark, x + px - 3, y + 10, w + 6, 62); box(g, col, x + px, y + 13, w, 56); };
  if (look === 'chapel') for (const [px, col] of [[130, [210, 96, 60]], [166, [236, 186, 76]], [430, [150, 90, 130]], [466, [100, 140, 190]]]) { hang(px, 24, col); box(g, [255, 236, 190, 120], x + px + 4, y + 17, 6, 40); }
  if (look === 'school') { hang(110, 170, [40, 58, 46]); for (let i = 0; i < 5; i++) box(g, [220, 230, 210], x + 126, y + 24 + i * 9, 40 + (i * 53) % 90, 3); }
  if (look === 'hall') for (const px of [120, 180, 410, 470]) { hang(px, 28, [150, 50, 36]); box(g, brass, x + px + 9, y + 28, 10, 22); box(g, [150, 50, 36], x + px + 8, y + 69, 12, 8); }
  if (look === 'tavern') for (const px of [120, 160, 200, 400, 440, 480]) { box(g, [240, 190, 80], x + px, y + 40, 18, 22); box(g, [255, 244, 214], x + px, y + 36, 18, 7); box(g, [240, 190, 80], x + px + 18, y + 44, 6, 12); }
  if (look === 'library') for (let px = 100; px < 520; px += 14) if (px < 250 || px > 360) box(g, [[168, 70, 50], [212, 160, 80], [110, 120, 70], [120, 80, 110]][(px / 14 | 0) % 4], x + px, y + 30 + (px * 7 % 12), 10, 44 - (px * 7 % 12));
  if (look === 'trial') for (const px of [150, 440]) { hang(px, 36, [110, 40, 28]); box(g, [255, 196, 80], x + px + 10, y + 26, 16, 20); box(g, [110, 40, 28], x + px + 14, y + 32, 8, 8); }
  for (const [kind, fx, fy, fw, fh] of furnitureOf(r)) {
    const px = x + fx, py = y + fy, b = (col, dx, dy, w, h) => box(g, col, px + dx, py + dy, w, h);
    const f = Math.floor(clock / 7 + fx) % 3 * 4;
    b([0, 0, 0, 80], -4, fh - 6, fw + 8, 12);
    if (kind === 'bed') { b(dark, 0, 0, fw, fh); b(wood, 4, 4, fw - 8, fh - 8); b([196, 172, 136], 8, 8, fw - 16, fh - 18); b([236, 220, 188], 16, 14, fw - 32, 24); const quilt = [[132, 52, 40], [96, 80, 50], [110, 62, 90]][(fx + fy) % 3]; b(quilt, 8, 48, fw - 16, fh - 58); b(shade(quilt, 1.35), 8, 48, fw - 16, 8); for (let j = 72; j < fh - 18; j += 18) b(brass, 8, j, fw - 16, 3); }
    else if (kind === 'table' || kind === 'desk') { b(dark, 6, fh - 18, 10, 20); b(dark, fw - 16, fh - 18, 10, 20); b(dark, 0, 0, fw, fh - 14); b(shade(wood, 1.3), 4, 4, fw - 8, fh - 22); b(shade(wood, 1.6), 4, 4, fw - 8, 4); if (kind === 'desk') { b([236, 224, 196], 14, 6, 18, 8); b([60, 40, 30], 40, 4, 6, 8); } else { b([212, 160, 88], 16, 10, 14, 14); b([255, 232, 190], 19, 13, 8, 8); b([180, 90, 54], fw - 36, 14, 20, 12); } }
    else if (kind === 'stool') { b(dark, 4, 10, 6, fh - 10); b(dark, fw - 10, 10, 6, fh - 10); b(dark, 0, 0, fw, 14); b(shade(wood, 1.4), 3, 3, fw - 6, 8); }
    else if (kind === 'pew') { b(dark, 0, -10, fw, fh + 10); b(shade(wood, 1.15), 4, -6, fw - 8, 12); b(shade(wood, 1.45), 4, 10, fw - 8, fh - 14); for (const i of [4, fw - 14]) b(brass, i, -6, 10, 4); }
    else if (kind === 'shelf' || kind === 'books') { b(dark, 0, -24, fw, fh + 24); b(wood, 4, -20, fw - 8, fh + 16); for (let row = 0; row < 2; row++) { const ry = -18 + row * ((fh + 14) / 2); b(dark, 4, ry + 28, fw - 8, 5); for (let i = 10, n = row; i < fw - 16; i += kind === 'books' ? 11 : 24, n++) { const col = [[168, 70, 50], [212, 160, 80], [110, 130, 76], [130, 86, 116], [200, 180, 140]][(n * 3 + fx) % 5], h = kind === 'books' ? 20 + n * 7 % 8 : 14 + n * 5 % 10; b(col, i, ry + 28 - h, kind === 'books' ? 8 : 14, h); b([255, 240, 200, 110], i + 2, ry + 31 - h, 3, 5); } } }
    else if (kind === 'barrel') { b(dark, 0, 0, fw, fh); b(wood, 4, 4, fw - 8, fh - 8); for (const j of [10, fh - 16]) b(brass, 0, j, fw, 4); b(shade(wood, 1.4), 8, 4, 6, fh - 8); }
    else if (kind === 'crate') { b(dark, 0, 0, fw, fh); b(shade(wood, 1.15), 4, 4, fw - 8, fh - 8); b(dark, 4, fh / 2 - 2, fw - 8, 4); b(dark, fw / 2 - 2, 4, 4, fh - 8); }
    else if (kind === 'chest') { b(dark, 0, 0, fw, fh); b(shade(wood, 1.25), 4, 4, fw - 8, fh - 8); b(brass, 0, 14, fw, 5); b([255, 214, 120], fw / 2 - 5, 12, 10, 12); }
    else if (kind === 'plant') { b(dark, 6, fh - 22, fw - 12, 22); b([176, 96, 52], 9, fh - 19, fw - 18, 16); for (const [dx, dy, s] of [[4, 8, 18], [18, -4, 18], [20, 14, 16], [10, 20, 14]]) { b([60, 92, 44], dx, dy, s, s); b([118, 154, 66], dx + 3, dy + 3, s - 9, s - 9); } }
    else if (kind === 'basket') { b(dark, 0, 8, fw, fh - 8); b([180, 134, 76], 4, 12, fw - 8, fh - 16); for (let i = 8; i < fw - 6; i += 8) b([128, 88, 48], i, 12, 3, fh - 16); b([[168, 60, 50], [230, 190, 90], [110, 120, 160]][fx % 3], 8, 2, fw - 16, 12); }
    else if (kind === 'loom') { b(dark, 0, -20, 12, fh + 20); b(dark, fw - 12, -20, 12, fh + 20); b(dark, 0, -20, fw, 10); b(dark, 0, fh - 24, fw, 10); for (let i = 16; i < fw - 14; i += 8) b([226, 208, 170], i, -10, 3, fh - 14); for (const [j, col] of [[30, [160, 70, 48]], [42, [212, 156, 72]], [54, [110, 96, 130]]]) b(col, 12, j, fw - 24, 11); }
    else if (kind === 'hearth') { b([84, 62, 52], 0, -30, fw, fh + 30); b([120, 94, 78], 4, -26, fw - 8, 12); b([20, 10, 8], 20, 14, fw - 40, fh - 20); b([255, 170, 60, 50], -20, 0, fw + 40, fh + 30); b([255, 130, 40], 34, fh - 30 - f, fw - 68, 22 + f); b([255, 210, 100], 48, fh - 22 - f, fw - 96, 14 + f); b([70, 40, 24], 28, fh - 12, fw - 56, 7); }
    else if (kind === 'stove') { b(dark, 30, -60, 22, 62); b([50, 42, 42], 0, 0, fw, fh); b([88, 76, 74], 4, 4, fw - 8, 10); b([20, 10, 8], 18, 34, fw - 36, 34); b([255, 140, 50], 24, 50 - f, fw - 48, 14 + f); b([150, 140, 130], 14, -10, 30, 14); b([236, 226, 210, 90], 22, -34 - f, 10, 18); }
    else if (kind === 'candles') { b(dark, 4, fh - 16, fw - 8, 16); b(brass, 0, fh - 20, fw, 6); for (const [dx, h] of [[2, 26], [14, 38], [26, 20]]) { b([236, 222, 190], dx, fh - 20 - h, 8, h); b([255, 190, 70], dx, fh - 30 - h - f / 2, 8, 9); b([255, 190, 70, 40], dx - 12, fh - 42 - h, 32, 32); } }
    else if (kind === 'pool') { b([150, 122, 96], 0, 0, fw, fh); b([196, 168, 136], 0, 0, fw, 8); b([40, 104, 108], 12, 14, fw - 24, fh - 26); for (let i = 0; i < 6; i++) { const wy = 28 + i * 24, wx = 22 + ((clock / 3 + i * 41) % (fw - 76)); b([140, 220, 214], wx, wy, 28, 4); } for (let i = 0; i < 4; i++) { const t = (clock / 90 + i / 4) % 1; b([240, 230, 215, 90 * (1 - t)], 24 + i * 32, 60 - t * 80, 22, 18); } }
    else if (kind === 'brazier') { b([...light, 36], -14, -40, fw + 28, 56); b(dark, 4, 0, fw - 8, fh); b(brass, 0, -4, fw, 8); b([255, 150, 60], 6, -18 - f, fw - 12, 14 + f); b([255, 232, 170], 10, -12, 8, 8); }
  }
  const k = keeperOf(r), kx = k.x - cx, ky = k.y - cy;
  box(g, [0, 0, 0, 90], kx - 80, ky + 30, 160, 10);
  box(g, dark, kx - 76, ky + 2, 152, 32); box(g, wood, kx - 72, ky + 10, 144, 20);
  for (let i = -64; i < 70; i += 28) box(g, dark, kx + i, ky + 12, 4, 18);
  box(g, brass, kx - 76, ky + 2, 152, 8); box(g, [255, 232, 180], kx - 76, ky + 2, 152, 2);
}

/** Tealmere's Lacunari are blue, like the water they live on. */
export function blue(ctx, on, draw) {
  if (!on) return draw();
  ctx.save();
  ctx.filter = 'hue-rotate(185deg) saturate(1.7) brightness(1.55)';
  draw();
  ctx.restore();
}

/** One ray. On land it is the colour of the dirt it lies in, with grit on its back; only the eyes give it away. */
function ray(g, q, x, y, clock, mine) {
  const image = frame('osseon/ray', 24, q.k ?? 0);
  if (!image) return;
  const land = M.terrain(q.x, q.y) !== M.ACID, c = g.ctx;
  c.save();
  if (land) c.filter = 'sepia(1) saturate(1.5) brightness(0.5)';
  centred(g, image, x, y);
  c.restore();
  const a = (q.k ?? 0) * Math.PI / 12, fx = Math.cos(a), fy = Math.sin(a), snap = v => Math.round(v / 4) * 4;
  if (land) for (let i = 0; i < 22; i++) box(g, i % 3 ? [34, 23, 13] : [62, 44, 28], snap(x + (hsh(i, 61) - 0.5) * 56), snap(y + (hsh(i, 62) - 0.5) * 40), 4, 4);
  if (Math.floor(clock / 5 + q.x) % 40 > 1) for (const side of [-1, 1]) box(g, [255, 208, 90], snap(x + fx * 14 - fy * side * 8), snap(y + fy * 14 + fx * side * 8), 4, 4);
  if (mine) { box(g, [20, 12, 8], snap(x - fx * 6) - 6, snap(y - fy * 6) - 6, 16, 16); box(g, [90, 230, 205], snap(x - fx * 6) - 2, snap(y - fy * 6) - 2, 8, 8); }
}

/** The wild ones lying about, and yours. */
function rays(g, ws, cx, cy, clock, viewer) {
  if (!viewer) return;
  for (const q of Rays.wild(ws, viewer.x, viewer.y, 760)) ray(g, q, q.x - cx, q.y - cy, clock, false);
  const wet = M.terrain(viewer.x, viewer.y) === M.ACID;
  if (ws.riding === viewer.id && ws.ray) return liveRay(g.ctx, ws.ray, viewer.x, viewer.y, cx, cy, clock, { land: !wet });
  if (ws.ray) ray(g, ws.ray, ws.ray.x - cx, ws.ray.y - cy, clock, true);
  if (!wet && viewer.moored) liveRay(g.ctx, { h: -Math.PI / 2, v: 0, f: clock * 0.03 }, viewer.moored.x, viewer.moored.y + 66, cx, cy, clock); // yours, waiting where you tied it
  if (wet && M.lagoon(viewer.x, viewer.y) && !viewer.hover?.on) liveRay(g.ctx, viewer.swim ?? { v: 0 }, viewer.x, viewer.y, cx, cy, clock); // out on the water you are on a ray of your own
}
export function paintOs3(g, ws, camX, camY, clock, viewer) {
  const cx = Math.round(camX), cy = Math.round(camY), ctx = g.ctx;
  seen = { ws, viewer, cx, cy, clock };
  ctx.imageSmoothingEnabled = false;
  if (viewer && M.inRooms(viewer.y)) { const r = M.roomOf(viewer.x, viewer.y); if (r) room(g, ws, r, cx, cy, clock); return; }
  for (let ty = Math.floor(cy / TILE); ty <= Math.floor((cy + H) / TILE); ty++)
    for (let tx = Math.floor(cx / TILE); tx <= Math.floor((cx + W) / TILE); tx++) ctx.drawImage(tile(tx, ty), tx * TILE - cx, ty * TILE - cy, TILE, TILE);
  rays(g, ws, cx, cy, clock, viewer);
  // the acid boils
  for (let gy = Math.floor(cy / 44); gy <= (cy + H) / 44; gy++) for (let gx = Math.floor(cx / 44); gx <= (cx + W) / 44; gx++) {
    const r = hsh(gx, gy), phase = (clock / 60 + r * 7) % 1, x = gx * 44 + Math.floor(r * 40), y = gy * 44 + Math.floor(hsh(gy, gx) * 40), kind = M.terrain(x, y);
    if (kind === M.ACID && r > 0.5 && M.coast(x, y) > 0 && !M.townAt(x, y)?.water) bubble(g, x - cx, y - cy, (clock / (34 + r * 40) + r * 7) % 1, r);
    else if (kind === M.TUFT && r > 0.8) box(g, [255, 220, 130, 90 + 80 * Math.sin(clock / 25 + r * 40)], x - cx, y - cy - 6 - phase * 14, 4, 4);
  }
  const ring = frame('osseon/bonering', 1);
  if (ring && Math.abs(M.ARENA_AT[0] - cx - W / 2) < 1300) centred(g, ring, M.ARENA_AT[0] - cx, M.ARENA_AT[1] - cy);
  if (ws.fight) drawFight(g, ws.fight, cx, cy, ws.clock);
}

// ---- things that stand up ----
const D = 8, built = new Map();
const hue = (c, k) => `rgb(${c.map(v => Math.max(0, Math.min(255, Math.round(v * k))))})`;
/** Which way a house looks: 0 at you, 1 away, 2 left, 3 right. */
const facing = h => h.face ?? 0;
// Brown houses, one shape and one shade to a part of town, and the community buildings you find your way by.
// Edges are never black: each is a darker shade of the thing it goes round.
const ROOF = [[112, 52, 34], [150, 106, 58], [90, 66, 52], [128, 90, 48], [166, 98, 48], [104, 54, 42], [172, 134, 90], [84, 54, 38], [138, 76, 42]];
const WALL = [[104, 74, 56], [128, 96, 68], [116, 94, 78], [100, 72, 50], [142, 108, 74], [118, 78, 58], [148, 122, 92], [112, 82, 60], [96, 66, 50]];
function paintHouse(h, lit) {
  const civic = h.kind !== 'deco', look = h.look;
  const w = Math.round(h.w / D), tall = Math.round(h.h / D), up = civic ? 34 : 18, pad = 4;
  const image = Object.assign(document.createElement('canvas'), { width: (w + pad * 2) * 2, height: (tall + up + 3) * 2 });
  const c = image.getContext('2d');
  c.scale(2, 2);
  const n = h.hood ?? 1, k = [1, 0.92, 1.08][(h.art ?? 0) % 3], seed = (h.art ?? 0) * 7 + w;
  const base = up + tall, mid = Math.round(pad + w / 2), windows = [];
  const half = w / 2;
  const dot = (col, x, y, bw = 1, bh = 1) => { c.fillStyle = col; c.fillRect(Math.round(x * 2) / 2, Math.round(y * 2) / 2, bw, bh); };
  /** A wall: bricks, a lit top edge, a shaded side and footing stones. */
  const wall = (x, y, bw, bh, col) => {
    x = Math.round(x); y = Math.round(y); bw = Math.round(bw); bh = Math.round(bh);
    dot(hue(col, k * 0.55), x - 1, y - 1, bw + 2, bh + 2); dot(hue(col, k), x, y, bw, bh);
    for (let j = 3, row = 0; j < bh; j += 3, row++) {
      dot(hue(col, k * 0.84), x, y + j, bw, 0.5);
      for (let i = (row % 2) * 3 + 2; i < bw; i += 6) dot(hue(col, k * 0.84), x + i, y + j - 2.5, 0.5, 2.5);
      for (let i = 0; i < bw - 4; i += 6) if (hsh(i + seed, j) > 0.82) dot(hue(col, k * 1.14), x + i + (row % 2) * 3, y + j - 2.5, 4, 2);
    }
    dot(hue(col, k * 1.22), x, y, bw, 1); dot('rgba(0,0,0,0.22)', x + bw * 0.74, y, bw * 0.26, bh); dot('rgba(0,0,0,0.3)', x, y + 1, bw, 1.5);
    if (y + bh >= base - 1) for (let i = 0; i < bw; i += 5) dot(hue(col, k * (hsh(i, seed) > 0.5 ? 0.7 : 0.62)), x + i, base - 2.5, 4.5, 2.5);
  };
  /** A roof a row at a time, shingled: wide(f) is its half width, f going from 0 at the eaves to 1 at the top. */
  const roof = (cx, bottom, high, wide, col) => {
    high = Math.round(high);
    const at = j => Math.max(1, Math.round(wide(j / high)));
    for (let j = -1; j <= high; j++) { const hw = at(Math.max(0, Math.min(high - 1, j))); dot(hue(col, k * 0.55), cx - hw - 1, bottom - j - 1, hw * 2 + 2, 1); }
    for (let j = 0; j < high; j++) {
      const hw = at(j), y = bottom - j - 1;
      dot(hue(col, k * (j % 3 === 0 ? 0.76 : j % 3 === 2 ? 1.1 : 0.96)), cx - hw, y, hw * 2, 1);
      if (j % 3) for (let i = (Math.floor(j / 3) % 2) * 2 + 1; i < hw * 2 - 1; i += 4) dot(hue(col, k * 0.8), cx - hw + i, y, 0.5, 1);
      dot(hue(col, k * 1.34), cx - hw, y, 1, 1); dot('rgba(0,0,0,0.2)', cx + hw * 0.5, y, hw * 0.5, 1);
    }
    dot(hue(col, k * 1.3), cx - at(high - 1), bottom - high - 1, at(high - 1) * 2, 1); // the ridge cap
    dot(hue(col, k * 1.2), cx - at(0) - 1, bottom, at(0) * 2 + 2, 0.5); dot('rgba(0,0,0,0.28)', cx - at(0), bottom + 0.5, at(0) * 2, 2); // eaves and their shadow
  };
  /** A window: frame, sill, cross bar, and usually a light on inside. */
  const win = (x, y, bw = 5, bh = 6, dark) => {
    x = Math.round(x); y = Math.round(y);
    const off = !lit || (dark ?? hsh(x + seed, y) > 0.82);
    dot('rgb(62,38,24)', x - 1, y - 1, bw + 2, bh + 2); dot('rgb(160,116,76)', x - 1, y - 1.5, bw + 2, 0.5);
    dot(off ? 'rgb(52,36,34)' : 'rgb(255,190,86)', x, y, bw, bh);
    if (!off) { dot('rgb(255,232,160)', x, y, bw, bh * 0.45); dot('rgb(255,250,214)', x + 0.5, y + 0.5, 1.5, 1.5); }
    dot('rgb(96,60,34)', x + bw / 2 - 0.5, y, 0.5, bh); dot('rgb(96,60,34)', x, y + bh / 2, bw, 0.5);
    dot('rgb(170,128,88)', x - 1.5, y + bh + 0.5, bw + 3, 1);
    if (!off) windows.push([x + bw / 2, y + bh / 2]);
  };
  const door = (dw = 8, dh = 12) => {
    const x = mid - dw / 2;
    dot('rgb(50,30,20)', x - 1.5, base - dh - 1.5, dw + 3, dh + 1.5); dot('rgb(104,66,38)', x, base - dh, dw, dh);
    for (let i = 2; i < dw; i += 2.5) dot('rgb(76,48,28)', x + i, base - dh, 0.5, dh);
    dot('rgb(152,106,66)', x, base - dh, dw, 0.5); dot('rgb(255,200,104)', x + dw - 2.5, base - dh / 2, 1.5, 1.5);
    dot('rgb(150,122,96)', x - 2, base - 1, dw + 4, 2);
  };
  const lantern = x => { dot('rgb(60,38,24)', x, base - 16, 0.5, 3); dot('rgb(70,44,26)', x - 1.5, base - 13, 3.5, 5); dot('rgb(255,214,120)', x - 0.5, base - 12, 1.5, 3); windows.push([x, base - 11]); };
  const flag = (x, top, col) => { dot('rgb(70,46,30)', x, top, 1, 12); dot(col, x + 1, top, 8, 5); dot('rgba(0,0,0,0.2)', x + 6, top, 3, 5); };

  if (civic) {
    const stone = [150, 120, 92], tile = look === 'school' ? [172, 84, 40] : look === 'library' ? [92, 62, 56] : look === 'bath' ? [176, 136, 90] : look === 'tavern' ? [96, 56, 30] : look === 'trial' ? [160, 104, 36] : [124, 56, 38];
    const e = base - Math.round(tall * 0.52);
    if (look === 'hall') { // wings, and a clock tower up the middle
      wall(pad, e, w, base - e, stone); roof(mid, e, 11, f => half + 2 - f * 9, tile);
      wall(mid - 11, e - 36, 22, 36, stone); roof(mid, e - 36, 17, f => 14 * (1 - f), tile);
      dot('rgb(76,50,34)', mid - 7, e - 32, 14, 14); dot('rgb(244,230,196)', mid - 6, e - 31, 12, 12); dot('rgb(60,38,24)', mid - 0.5, e - 30, 1, 6); dot('rgb(60,38,24)', mid, e - 25, 5, 1);
      for (const x of [pad + 4, pad + 14, pad + w - 19, pad + w - 9]) { win(x, e + 5, 5, 8, false); win(x, e + 17, 5, 5); }
      win(mid - 3, e - 13, 6, 8, false); flag(pad + 6, e - 22, 'rgb(212,150,60)'); flag(pad + w - 8, e - 22, 'rgb(212,150,60)');
    } else if (look === 'chapel') { // a steep roof, a steeple with its bell, a round coloured window
      wall(pad + 14, e, w - 16, base - e, stone); roof(mid + 6, e, 24, f => (half - 6) * (1 - f), tile);
      wall(pad, e - 24, 16, base - e + 24, stone); roof(pad + 8, e - 24, 22, f => 10 * (1 - f), tile);
      dot('rgb(54,34,26)', pad + 4, e - 20, 8, 10); dot('rgb(224,164,60)', pad + 6, e - 17, 4, 5); dot('rgb(224,164,60)', pad + 5, e - 13, 6, 1.5);
      dot('rgb(236,214,170)', pad + 7.5, e - 52, 1, 7); dot('rgb(236,214,170)', pad + 5.5, e - 50, 5, 1);
      for (const [dx, dy, col] of [[-4, -4, '255,150,80'], [0, -4, '255,214,100'], [-4, 0, '210,110,150'], [0, 0, '150,180,230']]) dot(`rgb(${col})`, mid + 8 + dx, e - 6 + dy, 3.5, 3.5);
      windows.push([mid + 8, e - 6]);
      for (const x of [pad + 20, mid + 17, pad + w - 10]) win(x, e + 8, 5, 11, false);
      win(pad + 5, e + 4, 5, 9, false);
    } else if (look === 'school') { // long and low, rows of windows, a bell on top
      wall(pad, e - 6, w, base - e + 6, [160, 112, 72]); roof(mid, e - 6, 13, f => half + 3 - f * 12, tile);
      wall(mid - 7, e - 30, 14, 12, stone); roof(mid, e - 30, 9, f => 10 * (1 - f), tile); dot('rgb(224,164,60)', mid - 2, e - 27, 4, 6);
      for (let x = pad + 4; x < pad + w - 6; x += 10) { win(x, e - 1, 6, 6, false); if (Math.abs(x + 3 - mid) > 10) win(x, e + 12, 6, 6); }
      flag(pad + w - 6, e - 30, 'rgb(232,120,48)');
    } else if (look === 'library') { // pale pillars under a wide gable
      wall(pad + 2, e, w - 4, base - e, [112, 82, 66]); roof(mid, e - 4, 20, f => (half + 2) * (1 - f), tile);
      dot('rgb(150,122,96)', pad - 1, e - 4, w + 2, 5);
      for (let x = pad + 2; x < pad + w - 4; x += 12) { if (Math.abs(x + 2 - mid) < 7) continue; dot('rgb(140,116,92)', x - 0.5, e + 1, 6, base - e - 3); dot('rgb(224,204,170)', x, e + 1, 5, base - e - 3); dot('rgb(172,148,118)', x + 3, e + 1, 2, base - e - 3); win(x + 6.5, e + 7, 4, 10, false); }
      [['208,96,56', 0], ['236,180,80', 3], ['150,130,80', 6], ['180,80,80', 9]].forEach(([col, i]) => dot(`rgb(${col})`, mid - 6 + i, e - 15 - (i % 2), 2.5, 8 + (i % 2)));
    } else if (look === 'tavern') { // two floors, timber braces, a mug hung out front
      wall(pad + 2, e - 10, w - 4, base - e + 10, [170, 132, 92]); roof(mid, e - 10, 18, f => half + 3 - f * half * 0.7, tile);
      for (const y of [e - 10, e + 6]) dot('rgb(84,52,30)', pad + 2, y, w - 4, 2);
      for (let x = pad + 2; x <= pad + w - 4; x += (w - 6) / 4) dot('rgb(84,52,30)', x, e - 10, 2, base - e + 10);
      for (let i = 0; i < 4; i++) { win(pad + 8 + i * (w - 6) / 4, e - 5, 6, 7, false); if (i === 0 || i === 3) win(pad + 8 + i * (w - 6) / 4, e + 12, 6, 7, false); }
      dot('rgb(60,38,24)', mid + 9, e + 8, 12, 12); dot('rgb(240,190,80)', mid + 12, e + 11, 5, 7); dot('rgb(255,244,214)', mid + 12, e + 10, 5, 2); dot('rgb(240,190,80)', mid + 17, e + 13, 2, 3);
      for (const x of [pad - 2, pad + 5]) { dot('rgb(74,46,28)', x, base - 9, 6, 9); dot('rgb(188,136,76)', x, base - 7, 6, 1); dot('rgb(188,136,76)', x, base - 3, 6, 1); }
    } else if (look === 'bath') { // one great dome, and steam
      wall(pad + 2, e + 2, w - 4, base - e - 2, stone); roof(mid, e + 2, 28, f => (half - 1) * Math.sqrt(1 - f * f * 0.95), tile);
      wall(mid - 6, e - 31, 12, 6, stone);
      for (const [x, y, r] of [[-2, -38, 5], [4, -44, 4], [-1, -50, 3]]) dot('rgba(236,222,200,0.55)', mid + x - r / 2, e + y, r, r * 0.8);
      for (let x = pad + 7; x < pad + w - 8; x += 11) if (Math.abs(x + 3 - mid) > 8) win(x, e + 8, 6, 9, false);
      for (const x of [mid - 14, mid, mid + 14]) win(x - 2.5, e - 12, 5, 5, false);
    } else if (look === 'trial') { // a fort
      wall(pad, e - 4, w, base - e + 4, stone);
      for (const x of [pad, pad + w - 12]) { wall(x, e - 22, 12, 20, stone); roof(x + 6, e - 22, 12, f => 8 * (1 - f), tile); win(x + 3.5, e - 16, 5, 7, false); }
      for (let x = pad + 14; x < pad + w - 16; x += 8) wall(x, e - 9, 5, 5, stone);
      dot('rgb(236,180,70)', mid - 5, e - 1, 10, 10); dot('rgb(110,60,24)', mid - 2, e + 2, 4, 4);
      for (const x of [pad + 6, pad + 16, pad + w - 21, pad + w - 11]) win(x, e + 10, 5, 8, false);
    } else { // shops and inns: a wide house with a striped awning
      wall(pad + 2, e - 4, w - 4, base - e + 4, look === 'rest' ? [124, 84, 74] : [138, 96, 62]); roof(mid, e - 4, 22, f => (half + 3) * (1 - f * 0.85), tile);
      for (let i = 0, x = pad; x < pad + w - 1; i++, x += 6) { const col = i % 2 ? 'rgb(236,208,160)' : look === 'rest' ? 'rgb(150,64,60)' : 'rgb(208,108,44)'; dot(col, x, base - 19, Math.min(6, pad + w - x), 4); dot(col, x + 1, base - 15, 4, 1.5); }
      for (const x of [pad + 6, pad + 16, pad + w - 21, pad + w - 11]) { win(x, e + 1, 5, 6, false); win(x, base - 11, 5, 6, false); }
      win(mid - 3, e - 17, 6, 6, false);
    }
    door(CITIES[h.city]?.water ? 9 : Math.round(w * 0.19), CITIES[h.city]?.water ? 14 : Math.round(tall * 0.34)); lantern(mid - Math.round(w * 0.17)); lantern(mid + Math.round(w * 0.17));
  } else if (CITIES[h.city]?.water) {
    // a house on stilts, put together its own way: roof, windows, door and odds and ends are all drawn by lot
    const R = i => hsh(seed + i * 17, i * 31 + 5), pick = (i, m) => Math.floor(R(i) * m);
    const r = ROOF[pick(1, 7)], v = WALL[pick(2, 7)], bx = pad + 2, bw = w - 4;
    const wallH = Math.max(16, Math.round(tall * (0.42 + R(3) * 0.2))), e = base - wallH, top = pick(4, 6), shop = h.lone || R(5) > 0.86;
    const high = Math.round(tall * (0.28 + R(6) * 0.26));
    if (R(7) > 0.65 && top !== 2) wall(bx + bw - 9, e - high * 0.7 - 6, 4, high * 0.7 + 6, [118, 92, 76]); // a stovepipe
    wall(bx, e, bw, wallH, v);
    if (top === 0) roof(mid, e, high + 7, f => (half + 1) * (1 - f), r); // pointed
    else if (top === 1) roof(mid, e, high, f => half * Math.sqrt(1 - f * f * 0.95), r); // domed
    else if (top === 2) { // flat, railed, with a shack or a barrel up there
      wall(bx - 1, e - 3, bw + 2, 3, r);
      wall(bx + 3 + pick(8, Math.max(1, bw - 18)), e - 14, 9 + pick(9, 5), 11, WALL[pick(10, 7)]);
      for (let x = bx; x < bx + bw; x += 5) dot(hue(r, 1.25), x, e - 8, 1, 5);
      dot(hue(r, 1.25), bx, e - 8, bw, 1);
    } else if (top === 3) { // one long slope
      const lean = R(8) > 0.5;
      for (let i = 0; i < bw + 4; i++) {
        const t = lean ? i / (bw + 4) : 1 - i / (bw + 4), hh = Math.round(3 + t * high * 0.85);
        dot(hue(r, i % 4 ? 0.96 : 0.76), bx - 2 + i, e - hh, 1, hh); dot(hue(r, 1.35), bx - 2 + i, e - hh, 1, 1.5);
      }
    } else if (top === 4) roof(mid, e, Math.max(6, high * 0.5), f => half + 3 - f * half * 0.55, r); // low and wide
    else { // a little house on top of the house
      const up2 = Math.round(high * 0.55);
      roof(mid, e, 6, f => half + 2 - f * 6, r);
      wall(mid - bw * 0.26, e - 6 - up2, bw * 0.52, up2, v); roof(mid, e - 6 - up2, high * 0.55, f => bw * 0.36 * (1 - f), r);
    }
    if (top < 2 && R(11) > 0.82) win(mid - 2, e - 9, 4, 4); // only now and then a window up in the roof
    // the door: narrow, low, square to the wall, never more than the house can hold
    const doored = shop || R(20) > 0.4; // plenty have none: you come at them from underneath
    const dw = doored ? Math.max(4, Math.min(6, Math.round(w * 0.11))) : 0, dh = Math.max(7, Math.min(9, Math.round(wallH * 0.4)));
    const side = pick(12, 3), dx = Math.round(!doored ? mid : side === 0 ? bx + 4 : side === 2 ? bx + bw - dw - 4 : mid - dw / 2);
    if (doored) {
    dot('rgb(40,24,16)', dx - 1, base - dh - 1, dw + 2, dh + 1); dot('rgb(132,88,52)', dx, base - dh, dw, dh);
    dot('rgb(40,24,16)', dx, base - dh, 1, 1); dot('rgb(40,24,16)', dx + dw - 1, base - dh, 1, 1);
    dot('rgb(94,60,36)', dx + Math.floor(dw / 2), base - dh + 1, 0.5, dh - 1); dot('rgb(255,220,130)', dx + dw - 2, base - Math.round(dh / 2), 1, 1);
    dot('rgb(176,146,112)', dx - 2, base - 1, dw + 4, 1.5);
    }
    const style = pick(13, 5), wy = e + 3;
    (doored ? [[bx + 2, dx - 3], [dx + dw + 3, bx + bw - 2]] : [[bx + 2, mid - 2], [mid + 2, bx + bw - 2]]).forEach(([from, to], n2) => { // windows go in whatever wall is left either side
      const room = to - from, cx = Math.round((from + to) / 2);
      if (room < 5) return;
      if (shop && room >= 7) return win(from + 1, base - 9, Math.min(13, room - 2), 6, false);
      if (style === 0) win(cx - 2, wy, 5, 6);
      else if (style === 1) win(cx - Math.min(11, room - 2) / 2, wy + 1, Math.min(11, room - 2), 4);
      else if (style === 2) { win(cx - 2, wy + 1, 4, 4); for (const [px, py] of [[-3, 0], [2, 0], [-3, 5], [2, 5]]) dot(hue(v, k), cx + px, wy + py, 1.5, 1.5); } // a porthole
      else if (style === 3 && n2 === 0) win(cx - 1, wy, 3, Math.min(10, wallH - 8));
      else if (style === 4 && room >= 11) { win(cx - 5, wy + 1, 4, 5); win(cx + 2, wy + 1, 4, 5); }
    });
    if (shop) { // a striped awning and a sign
      for (let i = 0, x = bx - 2; x < bx + bw + 2; i++, x += 4) { const col = i % 2 ? 'rgb(236,244,230)' : hue(r, 1.3); const y = base - Math.max(dh + 5, 15); dot(col, x, y, Math.min(4, bx + bw + 2 - x), 3.5); dot(col, x + 1, y + 3.5, 2, 1); }
      dot('rgb(50,30,20)', mid - 8, e - 2, 16, 6); dot('rgb(214,184,128)', mid - 7, e - 1, 14, 4);
      for (let i = 0; i < 4; i++) dot('rgb(74,48,30)', mid - 5 + i * 3, e, 2, 2);
    } else if (R(14) > 0.72 && wallH > 22) { // a balcony
      dot(hue(r, 0.75), bx - 2, base - dh - 4, bw + 4, 1.5); dot(hue(r, 1.2), bx - 2, base - dh - 8, bw + 4, 0.75);
      for (let x = bx - 1; x < bx + bw + 2; x += 4) dot(hue(r, 1.1), x, base - dh - 8, 0.75, 4);
    }
    if (R(15) > 0.8) flag(bx + 2 + pick(16, bw - 12), e - high - 9, hue(ROOF[pick(17, 7)], 1.6));
    if (R(18) > 0.7) lantern(side === 2 ? dx - 4 : dx + dw + 3);
    if (R(19) > 0.82) for (let i = 0; i < 4; i++) { dot('rgb(60,44,30)', bx - 1 + i * 2.5, e + 2, 0.5, 11); dot('rgb(190,220,205)', bx - 1, e + 3 + i * 3, 9, 0.5); } // a net hung out to dry
  } else {
    const r = ROOF[n], v = WALL[n], odd = hsh(seed, 4) > 0.5;
    const chimney = (x, y) => { wall(x, y, 5, 10, [118, 92, 76]); dot('rgb(80,58,48)', x - 1, y - 2, 7, 2); };
    if (n === 0) { // tall and pointed
      const e = base - Math.round(tall * 0.48);
      chimney(pad + w - 11, e - 18); wall(pad + 2, e, w - 4, base - e, v); roof(mid, e, tall * 0.9, f => (half + 1) * (1 - f), r);
      win(mid - 2.5, e - 12); win(pad + 5, e + 5); win(pad + w - 10, e + 5);
    } else if (n === 1) { // round huts
      const e = base - 15;
      wall(pad + 2, e, w - 4, 15, v); roof(mid, e, tall * 0.7, f => half * Math.sqrt(1 - f * f * 0.97), r);
      win(mid - 2.5, e - 13); win(pad + 5, e + 4); win(pad + w - 10, e + 4);
    } else if (n === 2) { // square towers with teeth along the top
      const tw = Math.round(w * 0.76), x = mid - tw / 2, top = base - tall - 6;
      for (let i = 0; i < 3; i++) wall(x + i * (tw - 5) / 2, top - 5, 5, 6, r);
      wall(x, top, tw, base - top, v); wall(x - 1, top, tw + 2, 4, r);
      for (let y = top + 8; y < base - 18; y += 11) { win(x + 4, y); win(x + tw - 9, y); }
    } else if (n === 3) { // long and flat, a chimney
      const e = base - Math.round(tall * 0.52);
      chimney(pad + w - 11, e - 13); wall(pad, e, w, base - e, v); roof(mid, e, 7, f => half + 2 - f * 3, r);
      win(pad + 4, e + 4); win(pad + w - 9, e + 4); if (w > 26) { win(pad + 4, base - 11); win(pad + w - 9, base - 11); }
    } else if (n === 4) { // striped awnings
      const e = base - Math.round(tall * 0.52);
      wall(pad + 5, e - 13, w - 10, 13, v); roof(mid, e - 13, 8, f => half - 3 - f * 5, r);
      wall(pad + 2, e, w - 4, base - e, v); win(mid - 8, e - 9); win(mid + 3, e - 9); win(pad + 5, e + 9); win(pad + w - 10, e + 9);
      for (let i = 0, x = pad - 1; x < pad + w; i++, x += 5) { const col = i % 2 ? 'rgb(228,196,144)' : hue(r, k); dot(col, x, e, Math.min(5, pad + w + 1 - x), 5); dot(col, x + 1, e + 5, 3, 1.5); }
    } else if (n === 5) { // two roofs, one on the other
      const e = base - Math.round(tall * 0.44);
      wall(pad + 3, e, w - 6, base - e, v); roof(mid, e, 9, f => half + 3 - f * half * 0.5, r);
      wall(mid - w * 0.28, e - 20, w * 0.56, 11, v); roof(mid, e - 20, 12, f => w * 0.38 * (1 - f * 0.9), r);
      win(mid - 2.5, e - 17); win(pad + 6, e + 5); win(pad + w - 11, e + 5);
    } else if (n === 6) { // wide caps on thin stalks
      const e = base - 17, sw = w * 0.6;
      wall(mid - sw / 2, e, sw, 17, v); roof(mid, e, tall * 0.48, f => (half + 3) * Math.sqrt(1 - f * f * 0.9), r);
      win(mid - sw / 2 + 2, e + 5, 4, 5); win(mid + sw / 2 - 6, e + 5, 4, 5);
      for (const [x, y] of [[-0.25, 6], [0.2, 11], [0.05, 4]]) dot(hue(r, 1.4), mid + w * x, e - y, 3, 2);
    } else { // stacked blocks
      const a = Math.round(tall * 0.42);
      wall(pad + 10, base - a - 23, w - 20, 10, v); wall(pad + 5, base - a - 13, w - 10, 13, v); wall(pad, base - a, w, a, v);
      roof(mid, base - a - 23, 4, f => half - 8 - f * 2, r); dot(hue(r, k), pad - 1, base - a - 1, w + 2, 2); dot(hue(r, k), pad + 4, base - a - 14, w - 8, 2);
      win(mid - 2.5, base - a - 10); win(pad + 4, base - a + 5); win(pad + w - 9, base - a + 5);
    }
    const dw = Math.max(4, Math.round(w * 0.24)), dh = Math.max(6, Math.round(tall * 0.36));
    if (!h.face) { door(dw, dh); if (lit && odd) lantern(mid + dw); }
    else if (h.face === 1) { // you are looking at its back: a wood stack, no door
      const x = mid - dw;
      for (let j = 0; j < 3; j++) for (let i = j; i < 5 - j; i++) { dot('rgb(86,54,32)', x + i * 3.5, base - 3 - j * 3, 3.5, 3); dot('rgb(190,142,92)', x + i * 3.5 + 1, base - 2.5 - j * 3, 1.5, 1.5); }
    } else { // the door is round the side, under its own little porch
      const out = h.face === 2 ? -1 : 1, edge = h.face === 2 ? pad + 2 : pad + w - 2, deep = Math.max(3, Math.round(dw * 0.6));
      const x = out < 0 ? edge - deep : edge;
      dot('rgb(50,30,20)', x - 0.5, base - dh - 1, deep + 1, dh + 1); dot('rgb(104,66,38)', x, base - dh, deep, dh);
      dot('rgb(255,200,104)', x + (out < 0 ? 1 : deep - 2), base - dh / 2, 1, 1.5);
      for (let j = 0; j < 4; j++) dot(hue(ROOF[n], 1.15 - j * 0.12), out < 0 ? edge - deep - 2 + j : edge - j, base - dh - 5 + j, deep + 2, 1.5);
      dot('rgb(150,122,96)', x - 1 + (out < 0 ? -1 : 1), base - 1, deep + 2, 2);
      if (lit) lantern(edge - out * 4);
    }
  }
  return { image, up, pad, windows, base, door: lit && !h.face };
}

let stamp = null;
/** The square glow round one lit window. */
function halo() {
  if (stamp) return stamp;
  stamp = Object.assign(document.createElement('canvas'), { width: 68, height: 68 });
  const c = stamp.getContext('2d');
  for (const [r, k] of [[68, 0.35], [44, 0.45], [24, 0.7]]) { c.fillStyle = `rgba(255,150,50,${k})`; c.fillRect(34 - r / 2, 34 - r / 2, r, r); }
  return stamp;
}
export function house(g, h, x, y, clock) {
  if (CITIES[h.city]?.red) return redHouse(g, h, x, y, clock);
  const lit = h.kind !== 'deco' || hsh(Math.round(h.x), Math.round(h.y) + 5) < (CITIES[h.city]?.water ? 0.6 : 1 / 15);
  const L = LOOK[h.city % 2], face = facing(h), paint = Math.floor(hsh(Math.round(h.x) + 3, Math.round(h.y)) * SEASIDE.length), key = `${h.city} ${h.kind} ${h.w} ${h.h} ${h.art} ${face} ${h.look} ${h.hood} ${lit} ${CITIES[h.city]?.water ? paint : 0}`;
  let b = built.get(key);
  if (!b) { built.set(key, b = paintHouse(h, lit)); const c = CITIES[h.city]; if (c?.water) b.image = seaworn(b.image, SEASIDE[paint]); else if (c?.bone) b.image = seaworn(b.image, 'saturate(0.25) brightness(1.9)'); }
  const left = Math.round(x - h.w / 2) - b.pad * D, top = Math.round(y - h.h / 2) - b.up * D, base = top + b.base * D;
  if (CITIES[h.city]?.water) box(g, [6, 26, 32, 120], x - h.w * 0.5 + 12, y + h.h / 2 - 8, h.w, 20); // its shadow on the sand
  if (false) { // reflections, for houses that stand in water
    for (let j = 0; j < 7; j++) { const wide = h.w * (0.96 - j * 0.07), sway = Math.round(Math.sin(clock / 22 + j * 1.7 + h.x) * 2) * 4; box(g, [12, 72, 156, 150 - j * 19], x - wide / 2 + sway, y + h.h / 2 + j * 9, wide, 6); }
  }
  if (false) for (let k = 0; k <= 3; k++) { // stilts down into the water, and the ring each makes
    const sx = Math.round(x - h.w / 2 + 14 + (h.w - 40) * k / 3);
    box(g, [24, 44, 48], sx, base - 8, 12, 40); box(g, [74, 96, 90], sx + 3, base - 8, 5, 40); box(g, [150, 220, 215, 110], sx - 6, base + 30 + Math.round(Math.sin(clock / 18 + k) * 2), 24, 4);
  }
  g.ctx.imageSmoothingEnabled = false;
  g.ctx.drawImage(b.image, left, top, b.image.width * D / 2, b.image.height * D / 2);
  // light spilling out of the windows, breathing
  const a = 0.2 + 0.04 * Math.sin(clock / 23 + h.x), ctx = g.ctx;
  if (b.windows.length || b.door) {
    const was = ctx.globalAlpha, mode = ctx.globalCompositeOperation, light = halo();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = a;
    for (const [wx, wy] of b.windows) ctx.drawImage(light, Math.round(left + wx * D) - 34, Math.round(top + wy * D) - 34);
    if (b.door) { ctx.fillStyle = 'rgb(255,160,60)'; ctx.fillRect(x - 40, base, 80, 14); ctx.fillRect(x - 24, base + 14, 48, 10); }
    ctx.globalAlpha = was;
    ctx.globalCompositeOperation = mode;
  }
  if (h.kind === 'deco') return;
  const sign = h.name, sw = sign.length * 12 + 24, sy = base + 12;
  box(g, [40, 24, 16], x - sw / 2 - 4, sy - 4, sw + 8, 28); box(g, L.rim, x - sw / 2, sy, sw, 20); box(g, [48, 30, 22], x - sw / 2 + 4, sy + 4, sw - 8, 12);
  g.label(sign, x, sy + 3, 2, '#ffe8b0');
  if (h.kind === 'trial') for (const s of [-1, 1]) { // braziers
    const bx = x + s * (h.w / 2 + 12), f = Math.floor(clock / 7 + s) % 3 * 4;
    box(g, [8, 5, 8], bx - 8, base - 56, 16, 56); box(g, L.rim, bx - 4, base - 52, 8, 52);
    box(g, [...L.glow, 50], bx - 24, base - 96, 48, 48); box(g, L.glow, bx - 8, base - 72 - f, 16, 16 + f); box(g, [255, 246, 214], bx - 4, base - 64, 8, 8);
  }
}


/** The wide woven hat every one of the Tidefolk wears, with a bead of sea glass on top. */
function tidehat(g, x, y, i) {
  const straw = [[196, 184, 132], [150, 196, 176], [214, 160, 120]][i % 3];
  box(g, [30, 48, 50], x - 24, y + 4, 48, 9); box(g, straw, x - 21, y + 6, 42, 5); box(g, [30, 48, 50], x - 13, y - 5, 26, 11); box(g, straw, x - 10, y - 2, 20, 8); box(g, [150, 255, 224], x - 3, y - 10, 6, 6);
}

// ---- lamps along the streets ----
const lampsOf = t => t.lamps;

function lamp(g, L, x, y, clock) {
  const f = Math.sin(clock / 9 + x) * 6;
  box(g, [...L.glow, 18], x - 40, y - 16, 80, 32); box(g, [...L.glow, 22], x - 24, y - 12, 48, 24);
  box(g, [8, 5, 8], x - 6, y - 48, 12, 52); box(g, L.rim, x - 2, y - 44, 4, 44);
  box(g, [...L.glow, 60 + f], x - 16, y - 68, 32, 32); box(g, [8, 5, 8], x - 10, y - 62, 20, 20); box(g, L.glow, x - 6, y - 58, 12, 12); box(g, [255, 246, 214], x - 2, y - 56, 4, 8);
}

/** A stone pillar with a lamp on it, its foot at (x, y). */
function pillar(g, x, y, tall, flame, clock) {
  box(g, [0, 0, 0, 80], x - 22, y - 4, 48, 12);
  box(g, [20, 11, 8], x - 18, y - tall, 36, tall + 4);
  for (let j = 4, row = 0; j < tall; j += 14, row++) { box(g, row % 2 ? [112, 84, 64] : [96, 70, 54], x - 14, y - j - 10, 28, 12); box(g, [146, 114, 88], x - 14, y - j - 10, 28, 3); }
  box(g, [20, 11, 8], x - 22, y - tall - 10, 44, 12); box(g, [168, 128, 90], x - 18, y - tall - 8, 36, 6);
  if (!flame) return;
  const f = Math.floor(clock / 7 + x) % 3 * 4;
  box(g, [255, 184, 82, 40], x - 28, y - tall - 52, 56, 52); box(g, [255, 150, 60], x - 8, y - tall - 26 - f, 16, 16 + f); box(g, [255, 232, 170], x - 4, y - tall - 20, 8, 8);
}

function outpost(g, o, x, y, clock) {
  for (let s = -150; s <= 150; s += 24) if (Math.abs(s) > 70) { // a palisade out to both sides
    const px = Math.round(x - o.uy * s), py = Math.round(y + o.ux * s), h = 52 + (Math.abs(s) % 3) * 4;
    box(g, [20, 11, 8], px - 12, py - h, 24, h + 6); box(g, [104, 70, 46], px - 8, py - h + 4, 16, h - 2); box(g, [140, 100, 68], px - 8, py - h + 4, 5, h - 2); box(g, [20, 11, 8], px - 8, py - h - 6, 16, 8); box(g, [104, 70, 46], px - 4, py - h - 4, 8, 8); box(g, [60, 38, 26], px - 12, py - 24, 24, 6);
  }
  house(g, { x: o.x, y: o.y, kind: 'deco', city: 0, w: 210, h: 170, art: 4, shape: 'twin' }, x, y - 24, clock);
  for (const s of [-1, 1]) pillar(g, x + s * 118, y + 56, 76, true, clock);
  const w = o.name.length * 6 + 20;
  box(g, [20, 11, 8], x - w / 2 - 4, y - 190, w + 8, 24); box(g, [110, 76, 48], x - w / 2, y - 186, w, 16);
  g.label(o.name, x, y - 182, 1, '#ffe8b0');
}

function gate(g, gt, x, y, open, clock) {
  const tool = !gt.need.startsWith('seal:');
  const posts = [];
  for (let s = -135; s <= 135; s += 27) posts.push([s, Math.round(x - gt.uy * s), Math.round(y + gt.ux * s)]);
  posts.sort((a, b) => a[2] - b[2]);
  for (const [s, px, py] of posts) {
    if (Math.abs(s) > 110) pillar(g, px, py, 84, true, clock);
    else if (!open) { // iron-banded timbers
      box(g, [20, 11, 8], px - 15, py - 52, 30, 56); box(g, [100, 66, 44], px - 11, py - 48, 22, 50); box(g, [138, 98, 66], px - 11, py - 48, 6, 50);
      for (const j of [40, 14]) { box(g, [38, 30, 30], px - 15, py - j, 30, 8); box(g, [212, 160, 88], px - 3, py - j + 2, 6, 4); }
      box(g, [20, 11, 8], px - 7, py - 62, 14, 12); box(g, [150, 140, 130], px - 3, py - 60, 6, 10);
    }
  }
  if (open) return;
  const text = gt.need === 'story' ? 'SOUTH GATE: BARRED' : tool ? gt.need.toUpperCase() : CITIES[+gt.need.slice(5)].trial.seal, w = text.length * 6 + 20;
  box(g, [20, 11, 8], x - w / 2 - 4, y - 128, w + 8, 24); box(g, [110, 76, 48], x - w / 2, y - 124, w, 16);
  g.label(text, x, y - 120, 1, '#ffe8b0');
}

// ---- what lies beside the road: boulders, old ribs, dead thorn and clumps of glowcaps ----
let waysides = null;
function waysideList() {
  if (waysides) return waysides;
  waysides = [];
  return waysides;
}
const props = new Map();
function prop(kind, variant) { // each drawn once, on a small canvas, one dot to 4 paces
  const key = kind * 10 + variant;
  let image = props.get(key);
  if (image) return image;
  image = Object.assign(document.createElement('canvas'), { width: 36, height: 36 });
  const c = image.getContext('2d');
  const dot = (col, x, y, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const lump = (cx, cy, rx, ry, tones) => { for (let y = -ry - 1; y <= ry + 1; y++) for (let x = -rx - 1; x <= rx + 1; x++) { const d = (x / rx) ** 2 + (y / ry) ** 2; if (d <= 1) dot(tones[y + x * 0.5 < -ry * 0.45 ? 2 : y + x * 0.4 > ry * 0.4 ? 0 : 1], cx + x, cy + y); else if ((x / (rx + 1)) ** 2 + (y / (ry + 1)) ** 2 <= 1) dot('#160c08', cx + x, cy + y); } };
  dot('rgba(0,0,0,0.35)', 6, 31, 24, 3);
  if (kind === 0) { const t = ['#3a271d', '#5a3e2d', '#7d5a40']; lump(15 + variant, 23, 10, 8, t); lump(25 - variant, 27, 6, 5, t); lump(8, 28, 4, 3, t); }
  else if (kind === 1) for (let i = 0; i < 3; i++) { // ribs of something big
    const bx = 7 + i * 9, high = 24 - i * 4 - variant;
    for (let k = 0; k < high; k++) { const x = bx + Math.round(Math.sin(k / high * 2.4) * 6); dot('#160c08', x - 1, 31 - k, 5, 1); dot(k > high - 4 ? '#f0ddb6' : '#c4ab86', x, 31 - k, 3, 1); }
  } else if (kind === 2) { // dead thorn
    const branch = (x, y, dx, len, w) => { for (let k = 0; k < len; k++) { x += dx + (hsh(k, x + variant) - 0.5) * 0.6; y -= 1; dot('#160c08', x - 1, y, w + 2, 1); dot('#6a4a34', x, y, w, 1); if (w > 1 && k % 6 === 4) branch(x, y, (k % 12 < 6 ? -1 : 1) * 0.9, len * 0.5, 1); } };
    branch(17, 32, 0, 22, 3); branch(16, 28, -0.7, 13, 2); branch(19, 26, 0.7, 15, 2);
  } else for (const [x, y, r] of [[11, 27, 5], [22, 23, 7], [28, 29, 3]]) { // glowcaps
    dot('#160c08', x - 2, y, 5, 33 - y); dot('#c8b290', x - 1, y, 3, 32 - y);
    lump(x, y - 1, r, Math.max(2, r - 3), ['#8a4420', '#c86c2c', '#f0a448']); dot('#ffe6a8', x - 2, y - 3, 2, 1); dot('#ffe6a8', x + 2, y - 1, 1, 1);
  }
  props.set(key, image);
  return image;
}
function wayside(g, w, x, y, clock) {
  const s = Math.round(36 * 4 * w.size / 4) * 4;
  g.ctx.drawImage(prop(w.kind, w.n % 3), Math.round(x - s / 2), Math.round(y - s * 0.9), s, s);
}

/** One thing on the building site, standing on (x, y). */
function siteThing(g, o, x, y, clock) {
  const w = o.w, l = x - w / 2, wood = [150, 104, 62], dark = [78, 50, 32], pale = [188, 142, 92], brick = [150, 78, 52];
  const b = (c, dx, dy, bw, bh) => box(g, c, l + dx, y + dy, bw, bh);
  b([0, 0, 0, 60], -6, -8, w + 12, 16);
  if (o.kind === 'frame') { // a house that is all bones so far: posts, beams, a few courses of wall
    for (let i = 0; i <= 3; i++) { const px = i * (w - 14) / 3; b(dark, px, -190, 14, 190); b(wood, px + 3, -190, 6, 190); }
    for (const h of [-190, -104]) { b(dark, -8, h, w + 16, 14); b(pale, -8, h + 2, w + 16, 5); }
    for (let i = 0; i < 9; i++) { b(dark, 14 + i * (w - 30) / 18, -190 - (i + 1) * 8, 12, 8); b(dark, w - 26 - i * (w - 30) / 18, -190 - (i + 1) * 8, 12, 8); }
    for (let row = 0; row < 4; row++) for (let i = 0; i * 34 < w * (0.8 - row * 0.16); i++) { b(dark, i * 34 + (row % 2) * 12, -(row + 1) * 18, 32, 17); b(brick, i * 34 + (row % 2) * 12 + 2, -(row + 1) * 18 + 2, 28, 12); }
    b(wood, w * 0.55, -150, w * 0.4, 8); b([190, 168, 130], w * 0.6, -146, 30, 40); // a plank, and cloth hung off it
  } else if (o.kind === 'crane') {
    b(dark, 30, -360, 26, 360); for (let i = 0; i < 12; i++) b(wood, 33, -355 + i * 30, 20, 8);
    b(dark, -230, -372, 330, 18); b(pale, -230, -369, 330, 6); b(dark, 66, -354, 34, 40);
    const sway = Math.sin(clock / 40) * 10;
    b([40, 26, 18], -190 + sway, -354, 4, 150); b(dark, -218 + sway, -204, 60, 40); b(brick, -214 + sway, -200, 52, 30);
    b(dark, 0, -16, 90, 16);
  } else if (o.kind === 'bricks') {
    for (let row = 0; row < 4; row++) for (let i = row; i * 30 + 30 <= w - row * 12; i++) { b(dark, i * 30, -(row + 1) * 18, 28, 18); b(brick, i * 30 + 3, -(row + 1) * 18 + 3, 22, 11); }
  } else if (o.kind === 'logs') {
    for (let row = 0; row < 3; row++) { const in_ = row * 14; b(dark, in_, -(row + 1) * 20, w - in_ * 2, 19); b(wood, in_ + 4, -(row + 1) * 20 + 3, w - in_ * 2 - 8, 11); b(pale, in_, -(row + 1) * 20 + 2, 12, 15); }
  } else if (o.kind === 'pit') {
    b(pale, -14, -o.d - 10, w + 28, o.d + 20); b(dark, 0, -o.d, w, o.d); b([34, 20, 14], 14, -o.d + 18, w - 28, o.d - 26);
    b(wood, w - 70, -o.d - 20, 10, 100); b(wood, w - 40, -o.d - 20, 10, 100); for (let i = 0; i < 5; i++) b(pale, w - 70, -o.d - 8 + i * 18, 40, 5);
  } else if (o.kind === 'tent') {
    for (let i = 0; i < 12; i++) b(i % 2 ? [168, 110, 72] : [190, 146, 100], i * 7, -110 + i * 0, w - i * 14, 0);
    for (let i = 0; i < 11; i++) b(i % 2 ? [160, 100, 66] : [188, 142, 98], w / 2 - 10 - i * 9, -112 + i * 10, 20 + i * 18, 11);
    b([40, 24, 16], w / 2 - 20, -46, 40, 46);
  } else if (o.kind === 'barrow') {
    b(dark, 6, -34, 60, 22); b(wood, 10, -31, 52, 14); b([196, 164, 120], 14, -42, 40, 10); b(dark, 60, -26, 26, 6); b([40, 26, 18], 4, -16, 18, 16);
  } else if (o.kind === 'fence') {
    for (let i = 0; i * 40 <= w - 10; i++) { b(dark, i * 40, -46, 10, 46); b(wood, i * 40 + 2, -44, 5, 42); }
    for (const h of [-38, -20]) for (let i = 0; i * 24 < w; i++) b(i % 2 ? [240, 190, 60] : [60, 40, 26], i * 24, h, 24, 8);
  } else if (o.kind === 'sign') {
    b(dark, 24, -70, 14, 70); b(dark, w - 38, -70, 14, 70);
    b(dark, -20, -164, w + 40, 100); b([196, 150, 96], -14, -158, w + 28, 88);
    g.label('THE NEXT CITY', x, y - 136, 2, '#2c1a10'); g.label('WILL BE RIGHT HERE', x, y - 110, 1, '#4a2c18'); g.label('(COMING SOON)', x, y - 90, 1, '#8a3a22');
  }
}

const grass = new Map();
/** A clump of long grass: five blades that sway, and lean away from your feet. */
function tuft(g, c, x, y, clock, viewer) {
  const near = Math.abs(viewer.x - c.x) < 26 && Math.abs(viewer.y + 20 - c.y) < 22;
  const sway = near ? Math.sign(c.x - viewer.x || 1) * 5 : Math.round(Math.sin(clock / 22 + c.x / 70) * 2);
  const kind = Math.floor(c.r * 977) % 8, flower = c.r > 0.95 ? 2 : c.r > 0.9 ? 1 : 0, key = `${kind} ${flower} ${sway}`;
  let image = clumps.get(key);
  if (!image) {
    clumps.set(key, image = Object.assign(document.createElement('canvas'), { width: 56, height: 36 }));
    const p = image.getContext('2d'), dab = (colour, bx, by, w, h) => { p.fillStyle = colour; p.fillRect(Math.round(bx) + 28, Math.round(by) + 30, w, Math.round(h)); };
    for (let i = 0; i < 5; i++) {
      const bx = -16 + i * 7, tall = 11 + (kind * 3 + i * 5) % 11, lean = sway + (i - 2);
      dab('rgb(92,82,38)', bx, -tall * 0.5, 6, tall * 0.5);
      dab(i % 2 ? 'rgb(152,138,62)' : 'rgb(132,122,56)', bx + Math.round(lean / 2), -tall, 4, tall * 0.6);
      dab('rgb(212,188,98)', bx + lean, -tall - 4, 3, 5);
    }
    if (flower) dab(flower === 2 ? 'rgb(224,112,84)' : 'rgb(190,150,214)', -3 + sway, -22, 6, 6); // here and there a flower
  }
  g.ctx.drawImage(image, Math.round(x) - 28, Math.round(y) - 30);
}
const clumps = new Map();

/** The gold mark over wherever the story goes next. */
function mark(g, x, y, clock) {
  const b = Math.round(Math.abs(Math.sin(clock / 14)) * 8);
  box(g, [60, 34, 10], x - 9, y - 32 - b, 18, 30); box(g, [255, 208, 70], x - 5, y - 28 - b, 10, 15); box(g, [255, 208, 70], x - 5, y - 10 - b, 10, 6);
}

const trail = []; // where you have just been, newest first, with how far apart
const gait = []; // for each follower: which way it faces, and how far through its step it is
let lastStep = 0, lastBeat = 0;
/** Your team, walking in your footsteps one behind another. */
function team(g, ws, viewer, cx, cy, add) {
  const now = performance.now(), head = trail[0], moved = head ? Math.hypot(viewer.x - head.x, viewer.y - head.y) : 0;
  if (!head || moved > 160) trail.splice(0, trail.length, { x: viewer.x, y: viewer.y, d: 0 }); // through a door, or carried off
  else if (moved >= 3) { trail.unshift({ x: viewer.x, y: viewer.y, d: moved }); lastStep = now; }
  if (trail.length > 140) trail.length = 140;
  const walking = now - lastStep < 140, passed = Math.min(0.1, (now - lastBeat) / 1000);
  lastBeat = now;
  if (viewer.os?.mode === 'BATTLE' || ws.fight) return;
  (ws.team ?? []).forEach((sp, i) => {
    let left = (i + 1) * 80, n = 0;
    while (n < trail.length - 1 && left > 0) left -= trail[n++].d;
    const at = left > 0 ? null : trail[n], s = SPECIES[sp];
    if (!at || !s) return; // still tucked in behind you
    const me = (gait[i] ??= { way: 'down', beat: i * 1.3 });
    me.beat += passed * (walking ? 8 : 2.5);
    const ahead = trail[Math.max(0, n - 4)], dx = ahead.x - at.x, dy = ahead.y - at.y;
    if (Math.hypot(dx, dy) > 2) me.way = Math.abs(dx) > Math.abs(dy) * 0.7 ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
    add(`f${i}`, at.x, at.y + 14, () => {
      shadow(g, at.x - cx, at.y - cy + 14, 26);
      follower(g.ctx, s, at.x - cx, at.y - cy + 17, me.way, walking, me.beat);
    });
  });
}
/** A mooring post: one ray always waiting at it, and another whose rider keeps stepping off, going up the sand and coming back. */
function moored(g, add, t, p, n, cx, cy, clock) {
  const ctx = g.ctx, box = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  const tie = (fx, fy, tx, ty) => { for (let s = 0; s <= 1; s += 0.04) box(s % 0.12 < 0.08 ? '#d8c89a' : '#8a7a54', fx + (tx - fx) * s, fy + (ty - fy) * s + Math.sin(s * Math.PI) * 14, 4, 4); };
  const phase = (clock + n * 173) % 900, joined = phase < 220;
  const a = { x: p.x + 78, y: p.y + 26 }, b = { x: p.x - 80, y: p.y + 30 };
  add(`m${t.id}${n}`, p.x, p.y + 4, () => {
    const x = p.x - cx, y = p.y - cy;
    box('rgba(4,20,40,0.4)', x - 12, y - 2, 30, 8);
    box('#07101c', x - 9, y - 54, 18, 58); box('#6a4a30', x - 6, y - 51, 12, 52); box('#8c6640', x - 6, y - 51, 4, 52);
    box('#07101c', x - 12, y - 63, 24, 12); box('#e8dcb4', x - 9, y - 60, 18, 6);
    box('#d8c89a', x - 6, y - 40, 12, 4); box('#d8c89a', x - 6, y - 33, 12, 4);
    tie(x, y - 38, a.x - cx - 18, a.y - cy - 6); tie(x, y - 34, b.x - cx + 18, b.y - cy - 6);
  });
  add(`mb${t.id}${n}`, b.x, b.y + 12, () => rayfolk(ctx, b.x - cx, b.y - cy, { i: n + 1, way: 1, clock, bare: true }));
  add(`ma${t.id}${n}`, a.x, a.y + 12, () => rayfolk(ctx, a.x - cx, a.y - cy, { i: n, way: 1, clock, bare: !joined }));
  if (joined) return;
  const s = (phase - 220) / 680, far = Math.min(1, s * 4, (1 - s) * 4), walking = far < 1;
  const x = a.x + (p.x - 56 - a.x) * far, y = a.y + (p.y - 50 - a.y) * far;
  add(`mp${t.id}${n}`, x, y + 2, () => lacunari(ctx, x - cx, y - cy, { robe: RISEN_ROBES[n % 3], way: !walking ? 0 : s < 0.5 ? 2 : 3, step: walking ? Math.floor(clock / 12) % 2 : -1 }));
}
export function standingOs3(g, ws, cx, cy, clock, viewer) {
  if (!ws.os3 || !viewer) return [];
  const list = [], add = (id, x, y, draw) => { if (x > cx - 220 && x < cx + W + 220 && y > cy - 160 && y < cy + H + 220) list.push({ id, y, draw }); };
  if (M.inRooms(viewer.y)) {
    const r = M.roomOf(viewer.x, viewer.y);
    if (r) { const k = keeperOf(r); add(`k${r.id}`, k.x, k.y, () => { blue(g.ctx, r.kind !== 'outpost' && CITIES[r.at.city]?.water, () => lacunari(g.ctx, k.x - cx, k.y - cy + 8 + Math.round(Math.sin(clock / 20) * 2), { tone: r.id * 3 + 2, px: 4 })); g.label(k.name, k.x - cx, k.y - cy - 72, 1, '#ffe8a0'); }); }
    return list;
  }
  for (const t of M.TOWNS) {
    if (Math.abs(t.x - cx - W / 2) > 6200 || Math.abs(t.y - cy - H / 2) > 4600) continue;
    for (const h of M.housesIn(t, cx - 240, cy - 200, cx + W + 240, cy + H + 340)) add(`h${h.x},${h.y}`, h.x, h.y + h.h / 2, () => house(g, h, h.x - cx, h.y - cy, clock));
    for (const [lx, ly] of lampsOf(t)) add(`l${lx},${ly}`, lx, ly, () => lamp(g, LOOK[M.TOWNS.indexOf(t)], lx - cx, ly - cy, clock));
    M.postsOf(t).forEach((p, n) => {
      moored(g, add, t, p, n, cx, cy, clock);
      if (Math.hypot(viewer.x - p.x, viewer.y - p.y) < 145) add(`tie${t.id}${n}`, p.x, p.y + 900, () => g.label(M.terrain(viewer.x, viewer.y) === M.ACID ? 'E: TIE UP AND GO ASHORE' : 'E: GET BACK ON YOUR RAY', p.x - cx, p.y - cy - 92, 1, '#ffe8a0'));
    });
    t.walkers.forEach((w, i) => {
      const at = M.walkerAt(w, ws.clock), way = Math.abs(at.dx) > Math.abs(at.dy) ? (at.dx < 0 ? 2 : 3) : at.dy < 0 ? 1 : 0;
      if (t.water) return add(`w${t.id}${i}`, at.x, at.y + 18, () => rayfolk(g.ctx, at.x - cx, at.y - cy, { i, way, clock }));
      if (t.red) return add(`w${t.id}${i}`, at.x, at.y + 18, () => lacunari(g.ctx, at.x - cx, at.y - cy + 18, { robe: i % 3 ? [112, 24, 30] : [74, 12, 22], way, step: Math.floor(clock / 9 + i) % 2 }));
      add(`w${t.id}${i}`, at.x, at.y + 18, () => { if (!t.water) shadow(g, at.x - cx, at.y - cy + 15, 30); const step = t.water ? 0 : Math.floor(clock / 12 + i) % 2; blue(g.ctx, t.water || (t.id === 'cinderwell' && 'hue-rotate(-30deg) saturate(2) brightness(1.2)') || (t.bone && 'saturate(0.15) brightness(2.3)'), () => lacunari(g.ctx, at.x - cx, at.y - cy + 18 - step * 2, { tone: i * 5 + 1, way, step })); if (t.water) { tidehat(g, at.x - cx, at.y - cy - 34, i); boat(g, at.x - cx, at.y - cy + 10, i); } });
    });
    if (t.gate) add(`gate${t.id}`, t.gate.x, t.gate.y, () => mawGate(g, t.gate.x - cx, t.gate.y - cy));
    add(`n${t.id}`, t.x, t.y - 120, () => { // the city's name stone
      const x = t.x - cx, y = t.y - cy - 130;
      box(g, [20, 11, 8], x - 84, y - 34, 168, 42); box(g, [110, 76, 48], x - 80, y - 30, 160, 34); box(g, [212, 160, 88], x - 76, y - 26, 152, 3); g.label(t.name, x, y - 16, 2, '#ffe8b0');
    });
  }
  roamArt(g, ws, cx, cy, clock, add, viewer);
  if (M.onIsle(cx + W / 2, cy + H / 2) || M.onIsle(cx, cy) || M.onIsle(cx + W, cy + H)) for (const o of M.rocksIn(cx - 140, cy - 60, cx + W + 140, cy + H + 270)) add(`rk${o.x},${o.y}`, o.x, o.kind === 'vent' || o.kind === 'rubble' ? o.y - 60 : o.y, () => rockArt(g, o, o.x - cx, o.y - cy));
  // long grass, which stands in front of your legs as you wade through it
  for (let gy = Math.floor((cy - 20) / 30); gy <= (cy + H + 40) / 30; gy++) for (let gx = Math.floor((cx - 20) / 36); gx <= (cx + W + 20) / 36; gx++) {
    const key = gx * 100000 + gy;
    let clump = grass.get(key);
    if (clump === undefined) {
      const x = gx * 36 + (gy % 2) * 18 + Math.floor(hsh(gx, gy) * 12), y = gy * 30 + Math.floor(hsh(gy, gx) * 12);
      grass.set(key, (clump = M.terrain(x, y) === M.TUFT && M.terrain(x, y - 14) === M.TUFT ? { x, y, r: hsh(gx + 7, gy) } : null));
    }
    if (clump) add(`t${key}`, clump.x, clump.y, () => tuft(g, clump, clump.x - cx, clump.y - cy, clock, viewer));
  }
  for (const p of GREENS) add(`park${p.n}`, p.x0 + 150, p.y1 - 12, () => { // its sign
    const x = p.x0 + 150 - cx, y = p.y1 - 12 - cy, wide = p.name.length * 7 + 18;
    box(g, [48, 30, 20], x - 5, y - 26, 10, 28); box(g, [48, 30, 20], x - wide / 2, y - 48, wide, 24); box(g, [128, 90, 54], x - wide / 2 + 3, y - 45, wide - 6, 18); g.label(p.name, x, y - 36, 1, '#ffe8b0');
  });
  for (const o of SITE_THINGS) add(`b${o.x},${o.y}`, o.x, o.y, () => siteThing(g, o, o.x - cx, o.y - cy, clock));
  for (const [i, b] of BUILDERS.entries()) add(b.name, b.x, b.y + 16, () => {
    shadow(g, b.x - cx, b.y - cy + 14, 30);
    lacunari(g.ctx, b.x - cx, b.y - cy + 16 - (Math.floor(clock / 18 + i) % 2) * 2, { tone: i * 7 + 3 });
    box(g, [244, 190, 60], b.x - cx - 14, b.y - cy - 44, 28, 8); box(g, [244, 190, 60], b.x - cx - 8, b.y - cy - 52, 16, 8); // a hard hat
  });
  for (const w of waysideList()) add(`s${w.x},${w.y}`, w.x, w.y, () => wayside(g, w, w.x - cx, w.y - cy, clock));
  for (const p of M.OUTPOSTS) add(`o${p.route}`, p.x, p.y + 46, () => outpost(g, p, p.x - cx, p.y - cy, clock));
  for (const gt of M.GATES) add(`g${gt.route}${gt.t}`, gt.x, gt.y + 10, () => gate(g, gt, gt.x - cx, gt.y - cy, gt.need === 'story' ? (ws.story ?? 0) >= GATE : gt.need.startsWith('seal:') ? ws.seals.includes(+gt.need.slice(5)) : ws.tools.includes(gt.need), clock));
  return list;
}

/** One bubble of acid: it swells up out of the water, then bursts into drops. Square pixels. */
function bubble(g, x, y, phase, r) {
  const X = Math.round(x / 4) * 4, Y = Math.round(y / 4) * 4;
  if (phase < 0.72) {
    const n = 1 + Math.floor(phase / 0.72 * (r > 0.9 ? 4 : 2)), s = n * 4, up = Math.floor(phase * 3) * 4;
    box(g, [6, 70, 82, 90], X - s, Y + s - up, s * 2, 4); // its shadow
    box(g, [140, 236, 226, 130], X - s + 4, Y - s - up + 4, s * 2 - 8, s * 2 - 8);
    for (const [dx, dy, w, h] of [[-s + 4, -s, s * 2 - 8, 4], [-s + 4, s - 4, s * 2 - 8, 4], [-s, -s + 4, 4, s * 2 - 8], [s - 4, -s + 4, 4, s * 2 - 8]]) box(g, [200, 255, 248], X + dx, Y + dy - up, Math.max(4, w), Math.max(4, h));
    if (n > 1) box(g, [255, 255, 255], X - s + 4, Y - s - up + 4, 4, 4);
  } else if (phase < 0.9) {
    const k = (phase - 0.72) / 0.18, s = 8 + k * 14, a = 240 * (1 - k);
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1.4]]) box(g, [206, 255, 248, a], X + Math.round(dx * s / 4) * 4, Y + Math.round(dy * s / 4) * 4 - 8, 4, 4);
  }
}

/** Under your feet: nothing now; your ray is painted with the others. */
export function underOs3() {}
/** The light: a blue night over everything, and real dark in the pass. */
export function shadeOs3(g, ws, x, y, clock, p) {
  if (M.inRooms(p.y)) return;
  const inTown = !!M.townAt(p.x, p.y) || Math.hypot(p.x - 35700, p.y - 43500) < 1300;
  const sea = M.townAt(p.x, p.y)?.water || M.coast(p.x, p.y) < 0 || M.terrain(p.x, p.y) === M.ACID;
  box(g, sea ? [0, 24, 40, 6] : [40, 14, 20, inTown ? 6 : 30], 0, 0, W, H);
  for (let i = 0; i < 70; i++) {
    const r = hsh(i, 3), px = (((hsh(i, 1) * 1400 - (p.x - x) * (0.5 + r) + Math.sin(clock / 60 + i) * 30) % W) + W) % W, py = (((hsh(i, 2) * 900 - (p.y - y) * (0.5 + r) - clock * (0.2 + r * 0.5)) % H) + H) % H;
    const a = 70 + 90 * Math.sin(clock / 20 + i * 7);
    box(g, sea ? [150, 255, 230, a] : M.townAt(p.x, p.y)?.red ? [255, 90, 60, a] : [255, 188, 100, a], Math.round(px / 4) * 4, Math.round(py / 4) * 4, 4, 4);
  }
  if (!sea) haze(g, p.x - x, p.y - y, clock);
  const dim = g.ctx.createRadialGradient(x, y, 130, x, y, 560);
  dim.addColorStop(0, 'rgba(10,4,8,0)');
  dim.addColorStop(1, inTown ? 'rgba(10,4,8,0.34)' : 'rgba(10,4,8,0.62)');
  g.ctx.fillStyle = dim;
  g.ctx.fillRect(0, 0, W, H);
  roamOver(g, ws, p.x - x, p.y - y, clock, p);
  const on = M.onRoute(p.x, p.y);
  if (!on?.r.dark || on.d > 200) return;
  const depth = Math.max(0, Math.min(1, Math.min(on.t - on.r.dark[0] + 0.04, on.r.dark[1] + 0.04 - on.t) / 0.05));
  if (!depth) return;
  const reach = 230, ctx = g.ctx;
  const grad = ctx.createRadialGradient(x, y, reach * 0.4, x, y, reach);
  grad.addColorStop(0, 'rgba(255,220,140,0)');
  grad.addColorStop(1, `rgba(3,2,10,${0.96 * depth})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
}
