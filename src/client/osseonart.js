// How Osseon looks: the ground of the game's own painter, its cities and every building, the Ray Hall, the
// Lacunari, the ring of bones and the Soulmaw (all the game's own pictures), and a map.

import { textWidth } from './pixeltext.js';
import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as O from '../sim/osseon.js';
import * as M from '../sim/osseonmap.js';
import { rgb } from './g.js';
import { frame, centred, standing } from './gameart.js';
import { holdBar, shadow } from './planetdraw.js';
import { drawShard, drawCloud, drawRing, drawLine, drawSpent, drawBurstApart } from './soulmawart.js';
import { drawTide, drawDrop, hudTide, glowTide, blindTide } from './tidemotherart.js';
import { inked } from '../sim/tidemother.js';
import { paintCave, darken } from './seacaveart.js';
import { apart } from './apart.js';
import { paintTowns } from './towns/townart.js';
import { liveRay } from './towns/os3liveray.js';
import * as Towns from '../sim/towns.js';
import * as TownMap from '../sim/towns/map.js';
import { decorate, landColour } from './osseonchart.js';

// ---- the ground: 4 px blocks sampled from squares the game painted ----

const TILE = 256, N = 64;
const textures = new Map();
function texture(kind) {
  let data = textures.get(kind);
  if (data) return data;
  const image = frame(`osseon/ground${kind}`, 1);
  if (!image) return null;
  data = image.getContext('2d').getImageData(0, 0, 256, 256).data;
  textures.set(kind, data);
  return data;
}

// the squares do not wrap, so every other one is laid mirrored
const mirrored = a => ((a & 511) < 256 ? a & 511 : 511 - (a & 511));

const tiles = new Map();
function tile(tx, ty) {
  const key = `${tx},${ty}`;
  let image = tiles.get(key);
  if (image) { tiles.delete(key); tiles.set(key, image); return image; }
  if (![O.SOUL, O.SEA, O.BLUE].every(texture)) return null;
  image = document.createElement('canvas');
  image.width = image.height = N;
  const ctx = image.getContext('2d'), out = ctx.createImageData(N, N);
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const wx = tx * N + i, wy = ty * N + j, x = wx * 4 + 2, y = wy * 4 + 2;
      const bay = Towns.bay(x, y), sea = Math.max(O.amount(O.SEA, x, y), bay);
      const kind = sea >= 0.5 ? O.SEA : O.amount(O.BLUE, x, y) > 0.5 ? O.BLUE : O.SOUL;
      const data = texture(kind), at = (mirrored(wy) * 256 + mirrored(wx)) * 4, p = (j * N + i) * 4;
      const dice = Math.abs(Math.sin(Math.floor(wx / 2) * 12.9898 + Math.floor(wy / 2) * 78.233) * 43758.5453) % 1;
      const foam = sea > 0.36 && sea < 0.5 ? (sea > 0.45 ? 44 : 22) : 0; // the pale line where the acid meets the land
      for (let k = 0; k < 3; k++) out.data[p + k] = data[at + k] + foam;
      if (kind === O.BLUE) { // the shore sand is dark teal
        let speck = dice > 0.97 ? 7 : dice < 0.025 ? -6 : 0; // one even colour, with the odd speck
        const ripple = Math.sin(wx * 0.33 + wy * 0.86 + Math.sin(wx * 0.06 + wy * 0.02) * 4) > 0.9; // lines of wind-ripple
        const wet = sea > 0.12 ? (sea - 0.12) / 0.3 : 0; // darker where the acid has just been
        const big = Math.abs(Math.sin(wx * 91.7 + wy * 17.3) * 9631.3) % 1; // per dot: small pebbles and shells, not blocks
        if (ripple) speck += 9;
        let col = [28 + speck, 112 + speck, 106 + speck];
        if (wet > 0) col = col.map((v, k) => v - wet * [12, 34, 30][k]);
        if (big > 0.9985) col = [170, 214, 198]; // a shell
        else if (big > 0.992) col = [20, 82, 80]; // a pebble
        else if (big < 0.002) col = [56, 140, 124]; // a sprig of weed
        out.data[p] = col[0] + foam; out.data[p + 1] = col[1] + foam; out.data[p + 2] = col[2] + foam;
      }
      // Tealmere's bay is its own clear blue, breaking up into the sea (or the foam) round its rim
      if (bay >= 0.5 && (bay - 0.5) * 2.4 > dice * 0.9) {
        const wave = Math.sin(wx / 9 + Math.sin(wy / 7) * 2) * Math.sin(wy / 4) > 0.72 ? 26 : bay < 0.72 ? 20 : 0;
        out.data[p] = 38 + wave; out.data[p + 1] = 114 + wave; out.data[p + 2] = 176 + wave;
      }
      out.data[p + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
  tiles.set(key, image);
  if (tiles.size > 90) tiles.delete(tiles.keys().next().value);
  return image;
}

// ---- the townsfolk: Lacunari going up and down the streets, the game's own walking pictures ----

const WALK = ['lacuraniwalkdown', 'lacuraniwalkup', 'lacuraniwalkleft', 'lacuraniwalkright', 'lacuranicarverwalkdown', 'lacuraniguardwalkdown'];
let folk = null;
function townsfolk() {
  if (folk) return folk;
  folk = [];
  const clear = (x, y) => !O.housesIn(x - 16, y - 16, x + 16, y + 16).length;
  for (const c of M.CITIES) {
    if (c.old) continue; // those two have their own people now
    const [x0, y0, w, h] = c.inner;
    for (let x = x0 + 150; x < x0 + w - 150; x += 520) {
      for (let y = y0 + 150; y < y0 + h - 150; y += 520) {
        const r = rnd(x, y), across = rnd(y, x) < 0.5, long = 80 + rnd(x + 1, y) * 180;
        const ex = x + (across ? long : 0), ey = y + (across ? 0 : long);
        if (r > 0.45 || !clear(x, y) || !clear(ex, ey) || !clear((x + ex) / 2, (y + ey) / 2)) continue;
        folk.push({ x, y, across, long, t: Math.floor(r * 10000) });
      }
    }
  }
  return folk;
}
function drawFolk(g, ox, oy, tick) {
  for (const f of townsfolk()) {
    if (f.x < ox - 300 || f.x > ox + W + 40 || f.y < oy - 300 || f.y > oy + H + 40) continue;
    const phase = ((tick + f.t) * 0.7) % (f.long * 2), going = phase < f.long, along = going ? phase : f.long * 2 - phase;
    const x = f.x + (f.across ? along : 0), y = f.y + (f.across ? 0 : along);
    const way = f.across ? (going ? 3 : 2) : going ? 0 : 1;
    apart(`walker ${f.x},${f.y}`, () => {
    shadow(g, x - ox, y - oy + 13, 24);
    const image = frame(`osseon/${WALK[way]}`, 1);
    if (image) g.ctx.drawImage(image, Math.round(x - ox - 15), Math.round(y - oy - 15), 30, 30);
    });
  }
}

// ---- the world ----

let last = { ws: null, viewer: null };

/** Only the ground and the bone ring, with nothing on it (a memory of the place). False until its pictures are in. */
export function groundOsseon(g, camX, camY) {
  const ox = Math.round(camX), oy = Math.round(camY);
  let whole = true;
  g.color(150, 140, 130);
  g.fill(0, 0, W, H);
  for (let ty = Math.floor(oy / TILE); ty <= Math.floor((oy + H) / TILE); ty++) {
    for (let tx = Math.floor(ox / TILE); tx <= Math.floor((ox + W) / TILE); tx++) {
      const image = tile(tx, ty);
      if (image) g.ctx.drawImage(image, tx * TILE - ox, ty * TILE - oy, TILE, TILE);
      else whole = false;
    }
  }
  const ring = frame('osseon/bonering', 1);
  if (ring) centred(g, ring, O.RING[0] - ox, O.RING[1] - oy);
  return whole && !!ring;
}

const wob = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
/** The piers: planks laid by hand, so none quite straight; leaning posts at uneven gaps, sagging rope, odd broken boards. */
function paintPier(g, ox, oy, clock) {
  const ctx = g.ctx, R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x - ox), Math.round(y - oy), w, h); };
  for (const p of O.PIERS) {
    const top = Math.max(p.top, oy - 24), bottom = Math.min(p.bottom, oy + H + 24);
    if (bottom <= top) continue;
    for (let y = Math.floor(top / 12) * 12; y < bottom; y += 12) {
      const row = y / 12, c = O.pierCentre(p, y), hw = O.pierHalf(p, y);
      const x0 = c - hw + Math.round(wob(row, p.i) * 12 - 6) + (wob(row, p.i + 9) < 0.1 ? 22 : 0), x1 = c + hw + Math.round(wob(row, p.i + 3) * 12 - 6);
      const tone = Math.floor(wob(row, p.i + 5) * 4), old = wob(row, p.i + 11) < 0.15;
      R(x0, y, x1 - x0, 10, old ? '#6a5a44' : ['#8a6238', '#7c5830', '#946a40', '#6e4c2c'][tone]);
      R(x0, y, x1 - x0, 2, old ? '#8a7a60' : '#c0925c');
      R(x0, y + 10, x1 - x0, 2, '#2c1c0c');
      if (wob(row, p.i + 13) < 0.5) { R(x0 + 8 + Math.round(wob(row, 2) * 6), y + 3, 4, 4, '#2c1c0c'); R(x1 - 14 - Math.round(wob(row, 4) * 6), y + 3, 4, 4, '#2c1c0c'); }
      if (wob(row, p.i + 17) < 0.07) R(x0 + 30 + wob(row, 6) * 80, y + 2, 8, 6, '#1c3c44'); // a gap, with the acid showing through
      if (wob(row, p.i + 21) < 0.06) R(x1 - 4, y + 2, 16 + Math.round(wob(row, 8) * 14), 8, '#7c5830'); // a loose board sticking out
    }
    let y = p.top + Math.round(wob(p.i, 1) * 50);
    const posts = [];
    for (; y < p.bottom; y += 70 + Math.round(wob(y, p.i) * 110)) posts.push(y);
    for (const side of [-1, 1]) {
      let last = null;
      for (const py of posts) {
        const px = O.pierCentre(p, py) + side * (O.pierHalf(p, py) + 10) + Math.round(wob(py, side) * 8 - 4), lean = Math.round((wob(py, 3) - 0.5) * 8), tall = 22 + Math.round(wob(py, 5) * 22);
        if (py > oy - 80 && py < oy + H + 60 && px > ox - 40 && px < ox + W + 40) {
          R(px - 6 + lean, py - tall, 12, tall + 20, '#2c1c0c'); R(px - 4 + lean, py - tall, 6, tall + 16, '#6c4a28');
          R(px - 7 + lean, py - tall - 4, 14, 6, '#3c2814'); R(px - 7 + lean, py - tall - 4, 14, 2, '#a07040');
          if (wob(py, 7) < 0.4) R(px - 6 + lean, py + 14, 12, 6, '#3c6a5a'); // weed at the waterline
          if (wob(py, 9) < 0.18) { R(px - 3 + lean, py - tall - 18, 6, 12, '#2c1c0c'); R(px - 2 + lean, py - tall - 16, 4, 8, Math.floor(clock / 14 + py) % 6 ? '#ffd870' : '#ffb840'); } // a lamp
        }
        if (last) for (let k = 1; k < 8; k++) { // the rope sags between the posts
          const u = k / 8, rx = last[0] + (px - last[0]) * u, ry = last[1] + (py - tall + 10 - last[1]) * u + Math.sin(u * Math.PI) * 14;
          if (ry > oy - 20 && ry < oy + H + 20 && rx > ox - 20 && rx < ox + W + 20) R(rx, ry, 8, 3, '#8a7448');
        }
        last = [px + lean, py - tall + 10];
      }
    }
  }
  const [kx, ky] = O.KEEPER; // the keeper's lamp and crates
  if (ky > oy - 90 && ky < oy + H + 90) {
    const sx = kx - 76 - ox, sy = ky - 62 - oy;
    ctx.fillStyle = '#2c1c0c'; ctx.fillRect(sx, sy, 8, 50); ctx.fillRect(sx - 8, sy - 8, 24, 12);
    ctx.fillStyle = Math.floor(clock / 14) % 5 ? '#ffd870' : '#ffb840'; ctx.fillRect(sx - 4, sy - 4, 16, 8);
    for (const [dx, dy, w, h] of [[40, -24, 36, 30], [58, -44, 28, 24]]) { ctx.fillStyle = '#5c4020'; ctx.fillRect(kx + dx - ox, ky + dy - oy, w, h); ctx.fillStyle = '#8a6238'; ctx.fillRect(kx + dx - ox, ky + dy - oy, w, 8); ctx.fillStyle = '#2c1c0c'; ctx.fillRect(kx + dx - ox, ky + dy + h - 4 - oy, w, 4); }
  }
}
export function paintOsseon(g, ws, camX, camY, clock, viewer) {
  last = { ws, viewer };
  const ctx = g.ctx, smooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  const ox = Math.round(camX), oy = Math.round(camY);
  const on = (x, y, pad) => x > camX - pad && x < camX + W + pad && y > camY - pad && y < camY + H + pad;
  g.color(150, 140, 130);
  g.fill(0, 0, W, H);
  for (let ty = Math.floor(oy / TILE); ty <= Math.floor((oy + H) / TILE); ty++) {
    for (let tx = Math.floor(ox / TILE); tx <= Math.floor((ox + W) / TILE); tx++) {
      const image = tile(tx, ty);
      if (image) ctx.drawImage(image, tx * TILE - ox, ty * TILE - oy, TILE, TILE);
    }
  }
  paintTowns(g, ox, oy);
  for (const c of M.CITIES) {
    if (c.old || c.x > ox + W || c.y > oy + H || c.x + c.w < ox || c.y + c.h < oy) continue;
    const image = frame(`osseon/city${c.id}`, 1);
    if (image) ctx.drawImage(image, c.x - ox, c.y - oy, c.w, c.h);
  }
  if (on(O.RING[0], O.RING[1], 900)) centred(g, frame('osseon/bonering', 1), O.RING[0] - ox, O.RING[1] - oy);
  for (const n of O.nodesIn(camX - 40, camY - 40, camX + W + 40, camY + H + 40)) {
    if (ws.taken[n.key]) continue;
    apart(`node ${n.key}`, () => {
    shadow(g, n.x - ox, n.y - oy + 10, 26);
    centred(g, frame(`osseon/${n.item}`, 1), n.x - ox, n.y - oy);
    });
  }
  paintPier(g, ox, oy, clock);
  const [hx, hy, hw, hh] = M.RAYHALL;
  if (hx < ox + W && hy < oy + H && hx + hw > ox && hy + hh > oy) {
    const image = frame('osseon/rayhall', 1);
    if (image) apart('ray hall', () => g.image(image, hx - ox, hy - 80 - oy));
  }
  const houses = O.housesIn(camX - 40, camY - 40, camX + W + 40, camY + H + 40).sort((a, b) => a[1] - b[1]);
  for (const [x, y, k] of houses) apart(`house ${x},${y}`, () => centred(g, frame(`osseon/house${k}`, 1), x - ox, y - oy));
  const person = (what, x, y, name) => {
    if (!on(x, y, 120)) return;
    apart(`person ${name}`, () => {
    shadow(g, x - ox, y - oy + 13, 24);
    const image = frame(`osseon/${what}`, 1);
    if (image) ctx.drawImage(image, Math.round(x - ox - 15), Math.round(y - oy - 15), 30, 30);
    g.shadowed(name, x - ox - name.length * 3, y - oy - 30, 1, rgb(240, 230, 208));
    });
  };
  drawFolk(g, ox, oy, clock);
  person('lacuraniwalkdown', O.KEEPER[0], O.KEEPER[1], 'PIER KEEPER');
  person('lacuranicarverwalkdown', O.DESK[0], O.DESK[1], 'RAY CENTER');
  person('lacuraniwalkdown', O.ASHWRIGHT[0] + 34, O.ASHWRIGHT[1] + 10, 'ASHWRIGHT');
  person('lacuraniwalkdown', O.EXCHANGE[0] + 34, O.EXCHANGE[1] + 10, 'EXCHANGE');
  if (on(O.EXCHANGE[0], O.EXCHANGE[1], 300)) apart('exchange sign', () => standing(g, frame('osseon/sign', 12, Math.floor(clock / 8) % 12), O.EXCHANGE[0] - ox - 110, O.EXCHANGE[1] - oy + 30));
  if (ws.fight) drawFight(g, ws.fight, ox, oy, clock);
  paintCave(g, O.seaCave(), ox, oy, clock, ws.hoards);
  if (ws.tide) drawTide(g, ws.tide, ox, oy, clock);
  if (ws.drop) drawDrop(g, ws.drop, ox, oy, clock);
  ctx.imageSmoothingEnabled = smooth;
}

// ---- the Soulmaw: SoulBoss.java's own blocks, 4 px to a block ----

const SHELL_DD = [28, 18, 14], SHELL_L = [104, 74, 56], BONE = [226, 216, 190], BONE_D = [170, 156, 128], BONE_DD = [118, 104, 84];
const SOUL = [150, 226, 255], SOUL_D = [70, 150, 200], SOUL_W = [236, 250, 255], SAND = [118, 88, 66], SAND_L = [150, 116, 88], SAND_D = [84, 62, 46];
const MAW = [18, 8, 10], RED = [230, 70, 40], RED_D = [150, 40, 26];
const S = 4;
const rnd = (a, b) => {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** A painter of blocks inside a small picture whose top left is at screen (left, top). */
const blocks = (g, left, top, fade = 255) => (x, y, w, h, c) => {
  g.color(c[0], c[1], c[2], fade);
  g.fill(Math.round(left) + x * S, Math.round(top) + y * S, w * S, h * S);
};

function zone(g, x, y, rad, dark, f, t) {
  f = Math.max(0.08, Math.min(1, f));
  const B = 8, n = Math.trunc(rad * 2 / B) + 1, c = Math.trunc(n / 2), left = Math.round(x - n * B / 2), top = Math.round(y - n * B / 2);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const di = Math.abs(i - c), dj = Math.abs(j - c), d = Math.max(di, dj) * 0.62 + Math.min(di, dj) * 0.62 + Math.abs(di - dj) * 0.38;
      if (d > c + 0.2) continue;
      if (Math.abs(d - c) < 0.7) g.color(...(dark ? [...SHELL_DD, 220] : Math.floor(t / 8) % 2 === 0 ? RED : RED_D));
      else if (d <= c * f) g.color(...(dark ? [...MAW, 70 + Math.trunc(120 * f) - ((i + j) % 2) * 30] : [...RED, (i + j + Math.floor(t / 6)) % 2 === 0 ? 120 : 55]));
      else if ((i + j) % 4 === 0) g.color(...(dark ? [...MAW, 40] : [...RED, 35]));
      else continue;
      g.fill(left + i * B, top + j * B, B, B);
    }
  }
}

function spine(g, x, y, k, left, v) { // (x, y) is the spot on the sand
  const px = blocks(g, x - 5 * S, y - 7 * S - 10 * S);
  if (k < 0) {
    if ((left < 70 && Math.floor(left / 5) % 2 === 0) || left < 18) {
      px(2, 16, 2, 2, RED); px(6, 16, 2, 2, RED); px(4, 17, 2, 1, RED_D); px(2, 18, 2, 1, RED_D); px(6, 18, 2, 1, RED_D);
      if (left < 18) { px(3, 15, 4, 1, SAND_L); px(2, 19, 6, 1, SAND); }
    }
    return;
  }
  let h = Math.min(15, k * 4);
  if (k > 30) h = Math.max(0, 15 - (k - 30) * 2);
  const top = 18 - h;
  if (h > 0) { px(3, top + 1, 4, h, BONE_D); px(3, top + 1, 3, h - 1, BONE); }
  px(4, top, 2, 2, BONE); px(4, top - 1, 1, 1, BONE);
  if (h > 6) { px(2 + v % 2 * 5, top + 4, 1, 2, BONE_D); px(6, top + 3, 1, 1, BONE_DD); }
  px(1, 18, 8, 2, SAND); px(2, 17, 6, 1, SAND_L);
}

function geyser(g, x, y, t, warn) { // the square centred on (x, y), with 48 px of fire above it
  const B = 8, n = O.CELL / B, left = Math.round(x - O.CELL / 2), top = Math.round(y - O.CELL / 2);
  const cell = (i, j, c, a = 255) => { g.color(c[0], c[1], c[2], a); g.fill(left + i * B, top + j * B, B, B); };
  if (t < warn) {
    const f = t / warn;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const edge = i === 0 || j === 0 || i === n - 1 || j === n - 1, corner = (i < 3 || i > n - 4) && (j < 3 || j > n - 4);
        if (edge && corner) cell(i, j, Math.floor(t / 6) % 2 === 0 ? SOUL : SOUL_D);
        else if (!edge && (i + j + Math.floor(t / 5)) % 2 === 0 && (i * 7 + j * 3) % 11 < 11 * f) cell(i, j, SOUL, 60 + Math.trunc(60 * f));
      }
    }
    return;
  }
  const k = t - warn, fade = Math.max(0, 255 - Math.max(0, k - 16) * 16);
  if (k >= 34) return;
  for (let i = 0; i < n; i++) {
    const h = 3 + Math.floor(rnd(t * 31 + x, i) * 6) + Math.min(8, k);
    for (let j = 0; j < h; j++) cell(i, n - 1 - j, j > h - 3 ? SOUL_W : (i + j) % 3 === 0 ? SOUL_D : SOUL, fade);
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if ((i + j) % 2 === 0) cell(i, j, SOUL_D, fade / 2);
}

function chevron(g, x, y, ux, uy, t, life, gapMark) {
  if (Math.floor(t / 6) % 2 !== 0 && t <= life - (gapMark ? 25 : 20)) return;
  const px = blocks(g, x - 5.5 * S, y - 5.5 * S);
  for (let k = -4; k <= 4; k++) {
    const along = gapMark ? 2 - Math.abs(k) * 0.9 : -Math.abs(k) * 0.9;
    px(Math.round(5 + ux * along - uy * k * 0.9), Math.round(5 + uy * along + ux * k * 0.9), 2, 2, k === 0 ? (gapMark ? SOUL_W : RED) : (gapMark ? SOUL : RED_D));
  }
}

function flame(g, x, y, t, k) {
  const px = blocks(g, x - 4 * S, y - 16 - 5 * S);
  for (let i = 0; i < 8; i++) {
    const h = 3 + Math.floor(rnd(Math.floor(t / 3) * 97 + k, i) * 5);
    for (let j = 0; j < h; j++) px(i, 9 - j, 1, 1, j >= h - 1 ? SOUL_W : (i + j) % 3 === 0 ? SOUL_D : SOUL);
  }
}

function dust(g, x, y, t) {
  if (t > 26) return;
  const px = blocks(g, x - 6 * S, y - 5 * S, Math.max(0, 255 - t * 9)), spread = Math.min(5, Math.floor(t / 3));
  for (let k = 0; k < 9; k++) {
    px(6 + Math.floor(rnd(x * 3 + y, k) * (spread * 2 + 1)) - spread, 8 - Math.floor(rnd(x + y * 3, k) * (2 + Math.floor(t / 3) % 8)), 1, 1, k % 3 === 0 ? SAND_L : SAND);
  }
}

function spray(g, x, y, n, power, t) {
  if (t < 0 || t > 34) return;
  const px = blocks(g, x - 35 * S, y - 30 - 25 * S);
  for (let k = 0; k < n; k++) {
    const vx = (rnd(k, 1) - 0.5) * 5 * power, vy = -(2 + rnd(k, 2) * 6) * power, s = 1 + Math.floor(rnd(k, 3) * 3);
    const bx = 35 * S + vx * t * 2.2, by = 33 * S + vy * t * 2 + 0.22 * t * t;
    if (by > 42 * S || by < 0 || bx < 0) continue;
    px(Math.trunc(bx / S), Math.trunc(by / S), s, s, k % 3 === 0 ? SAND_L : k % 3 === 1 ? SAND : SAND_D);
  }
}

/** One spike of the bone wall, its foot on the wall line. */
function spike(g, x, y, k, t) {
  const px = blocks(g, x - 6 * S, y - 12 * S - 14 * S), h = 4 + Math.trunc(Math.min(18 + (k * 5) % 7, Math.min(24, t) * 1.2)), top = 27 - h;
  px(3, top + 2, 6, h - 2, BONE_D); px(3, top + 2, 5, h - 3, BONE); px(4, top, 3, 3, BONE); px(5, top - 1, 1, 2, BONE);
  px(7, top + 3, 1, h - 5, BONE_DD);
  if (h > 8) px(4, top + 8, 2, 1, BONE_D);
  if (h > 14) px(4, top + 14, 3, 1, BONE_D);
  px(2, top + 6, 2, 2, BONE_D); px(8, top + 9, 2, 2, BONE_D);
  px(1, 25, 10, 3, SAND); px(2, 24, 8, 1, SAND_L); px(1, 27, 10, 1, SAND_D);
  if (k % 4 === 0) px(5, top + 4, 1, 1, SOUL);
}

export function drawFight(g, f, ox, oy, clock) {
  const rx = O.RING[0], ry = O.RING[1], phase = Math.min(2, f.hits), pick = list => list[phase];
  const risen = f.state === 'intro' ? f.t : 25;
  for (let k = 0; k < 72; k++) {
    const a = Math.PI * 2 * k / 72;
    spike(g, rx + Math.cos(a) * O.ARENA - ox, ry + Math.sin(a) * O.ARENA - oy, k, risen);
  }
  const swarm = big => drawCloud(g, f.mx - ox, f.my - oy, big, clock);
  const shard = (x, y, rise) => drawShard(g, x - ox, y - oy, Math.round(x * 7 + y * 13), rise, clock); // its shape goes by the spot
  const m = f.marks;
  if (f.state === 'attack') {
    if (f.attack === 'burst' && m) {
      const warn = pick([110, 82, 60]), x = m[0] - ox, y = m[1] - oy;
      if (f.t < warn) zone(g, x, y, 80, false, f.t / warn, f.t);
      else {
        shard(m[0], m[1], f.t > warn + 40 ? Math.max(0, 1 - (f.t - warn - 40) / 16) : Math.min(1, (f.t - warn) / 12));
        spray(g, x, y, 46, 1.7, f.t - warn);
        spray(g, x, y, 24, 1.1, f.t - warn - 5);
      }
    } else if (f.attack === 'spines') {
      swarm(true);
      for (const s of O.spines(f)) spine(g, s.x - ox, s.y - oy, s.k, s.left, Math.trunc(Math.abs(s.x * 7 + s.y * 13)) % 3);
    } else if (f.attack === 'fire') {
      const waves = pick([2, 3, 4]), warn = pick([90, 72, 58]), every = warn + 24;
      for (let wave = 0; wave < waves; wave++) {
        const t = f.t - 1 - wave * every;
        if (t >= 0 && t < warn + 34) for (const [x, y] of O.squares(wave % 2)) geyser(g, x - ox, y - oy, t, warn);
      }
    } else if (f.attack === 'charge' && m) {
      const warn = pick([80, 62, 48]), [x, y, dx, dy] = m;
      if (f.t <= warn + 30) {
        for (let k = 1; k < 30; k++) {
          const px = x + dx * k * 44, py = y + dy * k * 44;
          if (Math.hypot(px - rx, py - ry) > O.ARENA - 40) break;
          chevron(g, px - ox, py - oy, dx, dy, f.t, warn, false);
        }
      }
      if (m && f.t > 1) drawLine(g, f.mx - ox, f.my - oy, m[2], m[3], clock);
      else swarm(true);
      if (f.t > warn) for (let k = 0; k < 9; k++) dust(g, f.mx - dx * (30 + k * 36) - ox, f.my - dy * (30 + k * 36) - oy, k * 3);
    } else if (f.attack === 'wave') {
      drawRing(g, f.mx - ox, f.my - oy, clock);
      const pre = pick([110, 120, 140]), gaps = pick([3, 2, 1]), speed = phase === 2 ? 2.3 : 1.9;
      for (const [x, y, g0, start] of m ?? []) {
        const k = f.t - start;
        if (k < pre) {
          for (let n = 0; n < gaps; n++) {
            const c = g0 + Math.PI * 2 * n / gaps;
            for (let s = 1; s <= 4; s++) chevron(g, x + Math.cos(c) * (40 + s * 46) - ox, y + Math.sin(c) * (40 + s * 46) - oy, Math.cos(c), Math.sin(c), k, pre, true);
          }
          continue;
        }
        const r = (k - pre) * speed + 20;
        if (r > O.ARENA * 2.1) continue;
        for (let n = 0; n < 96; n++) {
          const ang = Math.PI * 2 * n / 96;
          if (!O.inGap(ang, g0, gaps)) flame(g, x + Math.cos(ang) * r - ox, y + Math.sin(ang) * r - oy, k, n);
        }
      }
    }
    g.label(O.ATTACK_NAME[f.attack], rx - ox, ry - oy - O.ARENA - 70, 1, rgb(255, 200, 120));
  } else if (f.state === 'shadow') zone(g, f.sx - ox, f.sy - oy, 92, true, f.t / 60, f.t);
  else if (f.state === 'stuck') drawSpent(g, f.sx - ox, f.sy - oy, f.t, clock);
  else if (f.state === 'sink') { // struck: the heap lifts off again
    drawCloud(g, f.sx - ox, f.sy - oy, true, clock);
    spray(g, f.sx - ox, f.sy - oy, 18, 1, f.t % 8);
  } else if (f.state === 'death') {
    drawBurstApart(g, f.sx - ox, f.sy - oy, f.t, clock);
    for (let k = 0; k < 8; k++) dust(g, f.sx + (rnd(k, 4) - 0.5) * 220 - ox, f.sy - rnd(k, 5) * 80 - oy, (f.t + k * 3) % 27);
  } else {
    swarm(false);
    for (let k = 0; k < 4; k++) dust(g, f.mx - ox + (rnd(k, 6) - 0.5) * 60, f.my - oy + 20 + (rnd(k, 7) - 0.5) * 30, (clock + k * 7) % 27);
  }
}
/** The bar across the top: its name and its three shards (lit ones still in it). */
function bar(g, f) {
  const left = (W - 360) / 2, top = 34;
  g.color(16, 10, 8, 220); g.fill(left, top, 360, 30);
  g.color(...SHELL_L); g.fill(left, top, 360, 2); g.fill(left, top + 28, 360, 2);
  g.text('THE SOULMAW', left + 10, top + 9, 2, rgb(...BONE));
  for (let k = 0; k < O.SHARDS; k++) {
    const x = left + 196 + k * 26, y = top + 6, lit = k >= f.hits;
    g.color(...(lit ? BONE_DD : [30, 24, 22])); g.fill(x + 4, y, 8, 20); g.fill(x, y + 4, 16, 12);
    g.color(...(lit ? BONE : [14, 10, 9])); g.fill(x + 4, y + 2, 8, 16); g.fill(x + 2, y + 6, 12, 8);
    if (lit) { g.color(14, 10, 9); g.fill(x + 4, y + 7, 3, 4); g.fill(x + 9, y + 7, 3, 4); }
  }
}
// ---- people ----

const rides = (ws, player) => ws.checkedIn && !player.fly && O.water(player.x, player.y); // (not while on the wing)
export const ridingOsseon = (ws, player) => !!rides(ws, player); // a rider stands still on the ray

const turned = new Map(); // which way each rider's ray points just now (only for drawing)
const TURN = 2.2; // radians a second at the most: about a second and a half to come right round

/** The acid ray under a rider. Its picture has 24 headings, and it swings round through them to where you steer. */
export function underOsseon(g, player, x, y, ws) {
  if (!rides(ws, player)) return;
  const now = performance.now(), faced = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[player.face] ?? Math.PI / 2;
  const was = turned.get(player.id) ?? { a: faced, at: now };
  // it comes round slowly to where you want to go, and keeps its heading while it glides
  const keys = player.keys;
  const want = keys && (keys.x || keys.y) ? Math.atan2(keys.y, keys.x) : player.moving ? faced : was.a;
  const off = Math.atan2(Math.sin(want - was.a), Math.cos(want - was.a)), dt = Math.min(0.1, (now - was.at) / 1000);
  const most = TURN * dt, a = was.a + Math.max(-most, Math.min(most, off * (1 - Math.exp(-dt / 0.2))));
  turned.set(player.id, { a, at: now });
  if (player.moving || player.drift) { // its wake
    for (let i = 1; i <= 4; i++) {
      const far = 18 + i * 13 + (now / 22) % 13, spread = 6 + i * 5;
      g.color(206, 255, 170, 170 - i * 36);
      for (const side of [-1, 1]) g.fill(Math.round((x - Math.cos(a) * far - Math.sin(a) * spread * side) / 4) * 4, Math.round((y + 12 - Math.sin(a) * far + Math.cos(a) * spread * side) / 4) * 4, 8, 4);
    }
  }
  liveRay(g.ctx, { h: a, v: player.moving ? 1 : 0, f: now * (player.moving ? 0.008 : 0.004) }, x, y + 12, 0, 0, Math.floor(now / 20));
}

export function overOsseon(g, player, x, y) {
  const w = player.work;
  if (!w) return;
  const fx = x + w.x - player.x + 60, fy = y + w.y - player.y + 20;
  if (w.kind === 'cast') {
    g.color(60, 50, 40); g.line(x + 8, y - 6, fx, fy);
    const bob = w.glint > 0 ? (w.glint % 12 < 6 ? 5 : -3) : Math.sin(w.wait * 0.08) * 2;
    g.color(220, 70, 60); g.oval(fx - 5, fy - 5 + bob, 10, 10);
    g.color(240, 230, 208); g.oval(fx - 3, fy - 5 + bob, 6, 4);
  } else {
    g.color(150, 120, 90); g.ring(fx - 16, fy - 8, 32, 16);
    if (w.glint > 0) { g.color(255, 250, 200); g.line(fx - 8, fy, fx + 8, fy); g.line(fx, fy - 8, fx, fy + 8); }
  }
  if (w.glint > 0) holdBar(g, x, y, w.glint / 45);
}

export function shadeOsseon(g, ws, x, y, clock, player) {
  g.color(30, 20, 60, 28); // the dim sky
  g.fill(0, 0, W, H);
  // in the sea cave it is dark; the captain's eyes and its warnings still show through
  const dark = darken(g, O.seaCave(), player, x, y, ws.tide ? 1 : 0);
  if (inked(ws.tide, player)) blindTide(g, ws.tide, x, y, clock);
  if (dark && ws.tide) glowTide(g, ws.tide, player.x - x, player.y - y, clock);
}

export const bannerOsseon = ws => {
  const bag = Object.entries(ws.bag).reduce((n, [, v]) => n + v, 0);
  return `COINS ${ws.halves / 2}   CARRIED ${bag}${ws.fight ? `   SHARDS ${ws.fight.hits}/${O.SHARDS}` : ''}`;
};

// ---- the map ----
// Everything on it is where it is and the size it is: one picture, 900 by 600 for the world's 96000 by 64000, so each
// city's walls, every house, the ray hall and the ring of bones are to the same scale as the land.

const MW = 900, MH = 600, MX = (W - MW) / 2, MY = 32, FINE = 2; // (drawn twice as fine as the screen's dots)
const PER = MW / O.MW; // screen dots to one pace
const ROOFS = [[220, 208, 178], [130, 160, 232], [198, 178, 144], [96, 190, 214], [232, 220, 190], [140, 128, 104]]; // bone and blue
const TOWN = { 0: 'GLOAMHOLD', 3: 'SOULREACH', 4: 'TEALMERE' };
let open = false, chart = null;
function picture() {
  if (chart) return chart;
  const w = MW * FINE, h = MH * FINE, k = PER * FINE;
  chart = document.createElement('canvas');
  chart.width = w;
  chart.height = h;
  const m = chart.getContext('2d');
  const box = (colour, x, y, bw, bh) => { m.fillStyle = colour; m.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(bw)), Math.max(1, Math.round(bh))); };
  const rect = (colour, [x, y, rw, rh], grow = 0) => box(colour, x * k - grow, y * k - grow, rw * k + grow * 2, rh * k + grow * 2);
  // the land, two dots at a time, with a darker edge where one kind of ground ends
  const cols = w / 2, rows = h / 2, kinds = new Uint8Array(cols * rows);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const wx = (i * 2 + 1) / k, wy = (j * 2 + 1) / k;
      kinds[j * cols + i] = O.amount(O.SEA, wx, wy) >= 0.5 ? 0 : O.amount(O.BLUE, wx, wy) > 0.5 ? 1 : 2;
    }
  }
  const ground = [[[0, 126, 172], [0, 140, 186], [0, 112, 160]], [[28, 112, 106], [34, 122, 114], [24, 100, 96]], [[58, 42, 33], [74, 54, 42], [44, 31, 25]]]; // as it looks from space
  const shore = [[52, 224, 240], [110, 226, 208], [24, 16, 14]];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const at = j * cols + i, a = kinds[at];
      const edge = (i > 0 && kinds[at - 1] !== a) || (i < cols - 1 && kinds[at + 1] !== a) || (j > 0 && kinds[at - cols] !== a) || (j < rows - 1 && kinds[at + cols] !== a);
      const speck = (i * 7 + j * 13 + (i * j) % 11) % 17;
      box(rgb(...(edge ? shore[a] : landColour(kinds, cols, rows, i, j, ground[a][speck === 0 ? 1 : speck === 5 ? 2 : 0]))), i * 2, j * 2, 2, 2);
    }
  }
  decorate(m, kinds, cols, rows, k);
  // the two old towns: their ground, their streets, and the bay
  for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2) {
    const x = (i + 1) / k, y = (j + 1) / k, bay = Towns.bay(x, y), t = Towns.townAt(x, y);
    if (t) box(t.water ? (TownMap.bank(t, x, y) > 0 ? '#2c6c68' : '#2a7cc0') : TownMap.streetDist(t, x, y) < 40 ? '#c09870' : (i + j) % 6 ? '#4c342a' : '#5c4234', i, j, 2, 2);
    else if (bay >= 0.5) box(bay < 0.7 ? '#8cd8e8' : (i * 3 + j) % 22 < 2 ? '#4c9cd0' : '#2672b0', i, j, 2, 2);
  }
  // each city: its walls at their true line, its floor, and Tealmere's water
  for (const c of M.CITIES) {
    const wet = c.id === 4;
    if (c.old) continue; // the old towns are drawn by their own houses, no walls round them
    rect(rgb(40, 32, 36), [c.x, c.y, c.w, c.h], 2);
    rect(rgb(232, 220, 190), [c.x, c.y, c.w, c.h]);
    rect(wet ? rgb(36, 168, 204) : rgb(104, 80, 62), c.inner);
    for (let x = c.x; x <= c.x + c.w; x += 1600) for (const y of [c.y, c.y + c.h]) box(rgb(250, 242, 222), x * k - 3, y * k - 3, 6, 6); // towers
    for (let y = c.y; y <= c.y + c.h; y += 1600) for (const x of [c.x, c.x + c.w]) box(rgb(250, 242, 222), x * k - 3, y * k - 3, 6, 6);
  }
  // every house, on its own ground
  for (const [x, y, kind, hw, hh] of [...O.HOUSES, ...Towns.TOWNS.flatMap(t => t.houses.map(h => [h.x, h.y, t.water ? 1 : 0, h.w, h.h]))]) {
    const left = (x - hw / 2) * k, top = (y - hh / 2) * k, bw = Math.max(2, hw * k), bh = Math.max(2, hh * k);
    const roof = ROOFS[kind % ROOFS.length];
    box(rgb(46, 36, 38), left, top, bw + 1, bh + 1);
    box(rgb(...roof), left, top, bw, bh);
    box(rgb(...roof.map(v => Math.min(255, v + 56))), left, top, bw, 1);
  }
  const hall = M.RAYHALL;
  rect(rgb(30, 24, 40), hall, 2);
  rect(rgb(52, 224, 240), hall);
  rect(rgb(0, 112, 160), [hall[0] + hall[2] * 0.15, hall[1] + hall[3] * 0.2, hall[2] * 0.7, hall[3] * 0.6]);
  // the ring of bones, as wide as the arena is
  for (let n = 0; n < 20; n++) {
    const a = n * Math.PI / 10, x = (O.RING[0] + Math.cos(a) * O.ARENA) * k, y = (O.RING[1] + Math.sin(a) * O.ARENA) * k;
    box(rgb(40, 32, 36), x - 2, y - 2, 4, 4);
    box(rgb(250, 242, 222), x - 1, y - 1, 2, 2);
  }
  return chart;
}

export const osseonMapUp = () => open;

// the travel buttons along the bottom of the map: [x, y, wide, high]
const button = i => [W / 2 - 382 + i * 192, H - 44, 180, 30];
export function inputOsseon({ input, busy, commands }) {
  if (open) for (const c of input.clicks) O.PLACES.forEach(([to], i) => {
    const [x, y, w, h] = button(i);
    if (c.x >= x && c.x <= x + w && c.y >= y && c.y <= y + h) { commands.push({ type: 'cityTp', to }); open = false; }
  });
  if (!busy && input.pressed.has('m')) open = !open;
  else if (input.pressed.has('escape')) open = false;
}

export function hudOsseon(g, ws) {
  if (ws.fight) bar(g, ws.fight);
  if (ws.tide) hudTide(g, ws.tide);
  const v = last.viewer;
  if (!open || !v) return;
  g.color(12, 10, 24, 240);
  g.fill(MX - 8, 4, MW + 16, MY + MH + 4);
  g.ctx.drawImage(picture(), MX, MY, MW, MH);
  g.label('OSSEON   (M CLOSES)', W / 2, 11, 2, '#fff');
  const at = (x, y) => [Math.round(MX + x * PER), Math.round(MY + y * PER)];
  for (const c of M.CITIES) {
    const [px, py] = at(c.x + c.w / 2, c.y);
    g.label(TOWN[c.id], px, py - 14, 2, '#ffe8a0');
  }
  // a place: a small pin on the very spot, its name beside it
  const pin = ([x, y], c, name, dx, dy) => {
    const [px, py] = at(x, y);
    g.color(20, 14, 26); g.fill(px - 3, py - 3, 7, 7);
    g.color(...c); g.fill(px - 2, py - 2, 5, 5);
    g.color(20, 14, 26, 215); g.fill(px + dx - textWidth(name) / 2 - 3, py + dy - 2, textWidth(name) + 6, 11); // so it reads over the houses
    g.label(name, px + dx, py + dy, 1, rgb(...c));
  };
  pin([O.PAD.x, O.PAD.y], [255, 214, 90], 'ROCKET', 0, -14);
  pin(O.DESK, [150, 255, 214], 'RAY CENTER', 0, 7);
  pin(O.EXCHANGE, [150, 230, 255], 'EXCHANGE', 0, 7);
  pin(O.ASHWRIGHT, [232, 180, 255], 'ASHWRIGHT', 0, 7);
  pin(O.RING, [250, 242, 222], 'RING OF BONES', 0, 11);
  const siege = O.soulPlaces(), sr = ws.sr;
  const mark = ([x, y], c, size) => { const [px, py] = at(x, y); g.color(20, 14, 26); g.fill(px - size - 1, py - size - 1, size * 2 + 3, size * 2 + 3); g.color(...c); g.fill(px - size, py - size, size * 2 + 1, size * 2 + 1); };
  pin(siege.warden, !sr?.met || (!sr.paid && sr.lit.every(Boolean)) ? [255, 216, 64] : [220, 190, 130], sr?.met ? 'WARDEN' : 'WARDEN !', 34, -10);
  if (sr?.met) {
    siege.braziers.forEach((b, i) => mark(b, sr.lit[i] ? [90, 220, 255] : [120, 110, 110], 2));
    g.color(20, 14, 26, 225); g.fill(MX + 6, MY + 6, 168, 36);
    [[[90, 220, 255], 'BRAZIER (GREY: UNLIT)'], [[255, 216, 64], 'WARDEN']].forEach(([c, name], i) => {
      g.color(...c); g.fill(MX + 12, MY + 13 + i * 13, 6, 6);
      g.label(name, MX + 24 + textWidth(name) / 2, MY + 12 + i * 13, 1, '#fff');
    });
  }
  pin([v.x, v.y], [255, 90, 90], 'YOU', 18, -3); // (beside the pin, clear of the names above and below)
  // how far is far
  const long = Math.round(10000 * PER), sx = MX + 14, sy = MY + MH - 50;
  g.color(20, 14, 26); g.fill(sx - 3, sy - 14, long + 6, 24);
  g.color(255, 255, 255); g.fill(sx, sy, long, 2); g.fill(sx, sy - 3, 2, 8); g.fill(sx + long - 2, sy - 3, 2, 8);
  g.label('10000 PACES', sx + long / 2, sy - 11, 1, '#fff');
  O.PLACES.forEach(([, name], i) => { // click to travel
    const [x, y, w, h] = button(i);
    g.color(20, 14, 26); g.fill(x - 3, y - 3, w + 6, h + 6);
    g.color(128, 90, 54); g.fill(x, y, w, h);
    g.color(212, 160, 88); g.fill(x, y, w, 3);
    g.label(`GO: ${name}`, x + w / 2, y + 9, 2, '#ffe8b0');
  });
}
