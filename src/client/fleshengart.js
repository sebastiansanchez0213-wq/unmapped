// How Flesheng looks: the ground (Flesheng.java's own painter), the living ground and trees (the game's pictures),
// the shok, the Wrangler and the map.

import { VIEW_W, VIEW_H } from '../sim/space.js';
import * as L from '../sim/fleshland.js';
import * as F from '../sim/flesheng.js';
import * as M from '../sim/mites.js';
import { paintKingGround, paintKing, hudKing } from './shokkingart.js';
import { shokFrame, swing, slither } from './shokart.js';
import { rgb } from './g.js';
import { drawRain, rainAt } from './bloodrain.js';
import { frame, standing, centred } from './gameart.js';
import { apart } from './apart.js';

// ---- the ground ----

const CELL = 4, TILE = 256, N = TILE / CELL;
const SEA = [[128, 0, 8], [166, 2, 12], [204, 8, 16], [234, 20, 22], [255, 62, 52], [255, 128, 112]];
const MEAT = [[18, 1, 5], [32, 3, 8], [48, 5, 12], [66, 8, 16], [88, 13, 22], [116, 22, 32]];
const EXTRA = { [L.POOLS]: [70, 4, 14], [L.THICKET]: [120, 18, 36], [L.HOLLOW]: [168, 140, 82], [L.GROVE]: null };

function cell(gx, gy, seed) {
  let h = (Math.imul(gx, 374761393) + Math.imul(gy, 668265263) + Math.imul(seed, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) & 0x7fffffff;
}
function noise(x, y, seed) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const at = (i, j) => (cell(i, j, seed) & 0xffff) / 65535;
  return (at(xi, yi) * (1 - fx) + at(xi + 1, yi) * fx) * (1 - fy) + (at(xi, yi + 1) * (1 - fx) + at(xi + 1, yi + 1) * fx) * fy;
}
const fbm = (x, y, seed) => (noise(x, y, seed) + 0.5 * noise(x * 2.03, y * 2.03, seed + 11) + 0.25 * noise(x * 4.1, y * 4.1, seed + 23)) / 1.75;
const pick = (ramp, level) => ramp[Math.max(0, Math.min(ramp.length - 1, level))];

const inBiome = (b, wx, wy) => {
  const dx = wx - b.x, dy = wy - b.y;
  if (Math.abs(dx) > b.r * 1.3 || Math.abs(dy) > b.r * 1.3) return false;
  const a = Math.atan2(dy, dx);
  return Math.hypot(dx, dy) < b.r * (1 + 0.16 * Math.sin(3 * a + b.x * 0.01) + 0.09 * Math.sin(5 * a + b.y * 0.013));
};

const tiles = new Map();
function tile(tx, ty) {
  const key = `${tx},${ty}`;
  let image = tiles.get(key);
  if (image) { tiles.delete(key); tiles.set(key, image); return image; }
  image = document.createElement('canvas');
  image.width = image.height = N;
  const ctx = image.getContext('2d'), data = ctx.createImageData(N, N);
  const wide = N + 4, red = new Float32Array(wide * wide);
  for (let j = -2; j < N + 2; j++) {
    for (let i = -2; i < N + 2; i++) red[(j + 2) * wide + i + 2] = 125 + (L.seaness(tx * TILE + (i + 0.5) * CELL, ty * TILE + (j + 0.5) * CELL) - 0.5) * 157;
  }
  const near = L.biomes.filter(b => Math.abs(b.x - (tx + 0.5) * TILE) < b.r * 1.3 + TILE && Math.abs(b.y - (ty + 0.5) * TILE) < b.r * 1.3 + TILE);
  const kinds = [near.filter(b => b.type === L.FOREST), near.filter(b => b.type === L.FIELD), near.filter(b => EXTRA[b.type])];
  const sea = k => red[k] >= 125;
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const wx = tx * TILE + (i + 0.5) * CELL, wy = ty * TILE + (j + 0.5) * CELL, k = (j + 2) * wide + i + 2;
      const h = cell(tx * N + i, ty * N + j, 5), here = sea(k);
      const shore = sea(k - 1) !== here || sea(k + 1) !== here || sea(k - wide) !== here || sea(k + wide) !== here;
      const by = shore || sea(k - 2) !== here || sea(k + 2) !== here || sea(k - 2 * wide) !== here || sea(k + 2 * wide) !== here;
      let c;
      if (here) {
        const wave = Math.sin(wy * 0.085 + noise(wx * 0.008, wy * 0.013, 3) * 8 + wx * 0.012);
        let level = 1 + Math.trunc((red[k] - 125) / 48);
        if (wave > 0.86) level++;
        else if (wave < -0.9) level--;
        if (shore) level = 5;
        else if (by && (h & 3) !== 0) level++;
        else if (h % 157 === 0) level += 2;
        c = pick(SEA, level);
      } else {
        const marble = fbm(wx * 0.013, wy * 0.013, 8), dir = noise(wx * 0.002, wy * 0.002, 2) * Math.PI * 2;
        const sinew = Math.sin((wx * Math.cos(dir) + wy * Math.sin(dir)) * 0.15 + marble * 8);
        let light = 0.16 + (red[k] - 18) / 60 * 0.5 + (marble - 0.5) * 0.36 + (sinew > 0.86 ? 0.13 : sinew < -0.9 ? -0.08 : 0);
        light += ((h & 15) / 15 - 0.5) * 0.02;
        let level = Math.floor(light * 5.4);
        if (shore) level = 0;
        else if (by) level++;
        else if (h % 199 === 0) level -= 2;
        else if (h % 241 === 1) level += 2;
        let b;
        if (kinds[0].some(o => inBiome(o, wx, wy))) c = pick(MEAT, level - (marble > 0.55 ? 1 : 2));
        else if (kinds[1].some(o => inBiome(o, wx, wy))) c = marble > 0.62 ? [150, 20, 34] : pick(MEAT, level + 1);
        else if ((b = kinds[2].find(o => inBiome(o, wx, wy)))) c = EXTRA[b.type];
        else c = pick(MEAT, level);
      }
      const p = (j * N + i) * 4;
      data.data[p] = c[0];
      data.data[p + 1] = c[1];
      data.data[p + 2] = c[2];
      data.data[p + 3] = 255;
    }
  }
  ctx.putImageData(data, 0, 0);
  tiles.set(key, image);
  if (tiles.size > 90) tiles.delete(tiles.keys().next().value);
  return image;
}

// ---- the pictures from the game's own files ----

const loaded = new Map();
function asset(name, folder = 'flesh') {
  let image = loaded.get(`${folder}/${name}`);
  if (!image) {
    image = new Image();
    image.src = `assets/${folder}/${name}.png`;
    loaded.set(`${folder}/${name}`, image);
  }
  return image.complete && image.naturalWidth ? image : null;
}

function treePicture(t) {
  if (t.kind === 'white') return frame(`flesh/white${Math.max(0, Math.min(3, Math.round((t.h - 150) / 20)))}`, 1);
  if (t.kind === 'grove') return frame(`flesh/grove${t.pic}`, 1);
  return asset('shokground');
}
function drawTree(g, t, x, y, cut) {
  const image = treePicture(t);
  if (!image) return;
  const h = t.h, w = image.width * h / image.height, ctx = g.ctx;
  if (cut) ctx.filter = 'brightness(0.5)';
  ctx.drawImage(image, Math.round(x - w / 2), Math.round(y - h + 4), Math.round(w), h);
  if (cut) ctx.filter = 'none';
}

// ---- the shok ----

const SW = 240, SH = 108;
const clamp01 = v => Math.max(0, Math.min(1, v));

/** The shok's body in each thing it does: its pose (shokart.js) and how it is squashed (`sx`, `sy`) and tipped. */
function shokMoves(s, clock) {
  const m = { pose: { phase: clock / 36, wave: 0.9, gape: 0.3 + Math.sin(clock * 0.09) * 0.12 }, sx: 1, sy: 1, tilt: 0, shake: 0 };
  const squash = n => { m.sy *= 1 - n; m.sx *= 1 + n * 0.7; };
  if (s.state === 'emerging') m.pose = { phase: clock / 30, wave: 0.75, gape: 0.3 + 0.7 * clamp01((s.t / F.EMERGE - 0.6) * 3) };
  else if (s.state === 'diving') m.pose = { phase: clock / 22, wave: 1, gape: 0.3 };
  else if (s.state === 'charging') { // crouches to spring
    const p = clamp01(s.t / 12);
    m.pose = { gape: 0.3 + 0.5 * p };
    squash(0.28 * p);
    m.shake = clock % 4 < 2 ? 2 : -2;
  } else if (s.state === 'leaping') { // the lunge: drawn out while it is fastest, jaws opening
    const p = clamp01(s.t / s.long), speed = Math.sin(p * Math.PI);
    m.pose = { gape: 0.45 + 0.55 * p, wave: 0.6, phase: clock / 18 };
    squash(-0.14 * speed);
  } else if (s.state === 'stranded') {
    if (s.t < 28) squash(0.34 * (1 - s.t / 28) * Math.cos(s.t / 28 * 9)); // it lands, and wobbles
    if (s.mood === 2) {
      m.pose = { gape: 1, phase: clock / 14, wave: 1 };
      m.tilt = Math.sin(clock * 0.45) * 0.22;
    } else if (s.mood === 1) {
      m.pose = { gape: 0.65, phase: clock / 24, wave: 0.75 };
      m.shake = clock % 4 < 2 ? 4 : -4;
    } else {
      m.pose = { gape: 0.25 + Math.sin(clock * 0.08) * 0.15, phase: clock / 80, wave: 0.25 };
      squash(0.06 + Math.sin(clock * 0.08) * 0.04);
    }
    if (s.cut > 0) m.shake += clock % 4 < 2 ? 3 : -3;
  } // else: along the ground, all in the slither
  return m;
}
function drawShok(g, s, camX, camY, clock) {
  const x = s.x - camX, y = s.y - camY, ctx = g.ctx, leaping = s.state === 'leaping';
  // the wriggle is made by the slices (slither), smooth every picture; the frame only works the jaws
  const m = shokMoves(s, clock), image = shokFrame({ gape: m.pose.gape });
  if (leaping) { // where its lunge will end
    g.color(255, 220, 120, 120 + 100 * Math.abs(Math.sin(clock * 0.2)));
    g.ring(s.tx - camX - 90, s.ty - camY - 40, 180, 80);
  }
  if (!image) return;
  const up = s.state === 'emerging' ? Math.min(1, s.t / F.EMERGE) : s.state === 'diving' ? Math.max(0, 1 - s.t / F.DIVE) : 1;
  if (up < 1) { // coming up out of the blood, or going back under
    for (let k = 0; k < 3; k++) {
      const r = 60 + ((clock * 2 + k * 40) % 120);
      g.color(255, 140, 120, 150 - r * 0.7);
      g.ring(x - r, y - r * 0.4, r * 2, r * 0.8);
    }
  }
  // it points the way it is going, whichever way that is; lying stranded, it stays as it landed
  const lie = swing('shok', s.heading);
  ctx.save();
  ctx.translate(x + m.shake, y - 36); // (its middle: it turns about this)
  ctx.rotate(lie.angle);
  if (lie.mirror) ctx.scale(-1, 1);
  ctx.rotate(m.tilt);
  const shown = Math.max(0.02, up);
  const grown = 0.35 + 0.65 * shown; // it swells up out of the blood, and shrinks back under (turned any way)
  ctx.scale(m.sx * grown, m.sy * grown);
  ctx.globalAlpha = Math.min(1, shown * 1.4);
  slither(ctx, image, SW, SH, { clock, wave: m.pose.wave ?? 0, rate: m.pose.wave > 0.8 ? 0.2 : 0.12, bend: s.state === 'stranded' ? 0 : lie.bend });
  ctx.restore();
  if (s.state === 'stranded') {
    const words = s.mood === 2 ? 'LOOK OUT!' : s.cut > 0 ? `CUTTING ${s.cuts}/3` : `HOLD E  ${s.cuts}/3`;
    g.label(words, x, y - SW / 2 - 40, 2, s.mood === 2 ? rgb(255, 120, 100) : '#fff');
    if (s.cut > 0) bar(g, x, y - SW / 2 - 26, s.cut / 65);
  }
}

function bar(g, x, y, part) {
  g.color(20, 6, 8, 220);
  g.fill(x - 26, y, 52, 7);
  g.color(255, 224, 130);
  g.fill(x - 25, y + 1, 50 * Math.max(0, Math.min(1, part)), 5);
}

// ---- the Wrangler ----

function drawWrangler(g, ws, camX, camY, clock) {
  const w = ws.wr;
  if (w.state !== 'hidden') {
    const mx = w.mx - camX, my = w.my - camY, open = w.state === 'opening' ? w.t / 25 : w.state === 'sinking' ? 1 - w.t / 42 : 1;
    g.color(150, 120, 124);
    g.oval(mx - 46 * open, my - 20 * open, 92 * open, 40 * open);
    g.color(30, 2, 8);
    g.oval(mx - 38 * open, my - 15 * open, 76 * open, 30 * open);
  }
  if (w.state !== 'hidden' && w.state !== 'opening') {
    const x = w.x - camX, y = w.y - camY;
    apart('wrangler', () => {
    const i = w.state === 'windup' || w.state === 'shooting' ? 2 : w.state === 'lunging' || w.state === 'sprawled' ? 3 : Math.floor(clock / 10) % 2;
    const image = frame('flesh/wrangler', 4, i, { flip: (w.dx ?? -1) > 0 });
    if (image) {
      const up = w.state === 'emerging' ? Math.min(1, w.t / 52) : w.state === 'sinking' ? Math.max(0, 1 - w.t / 42) : 1;
      const flat = w.state === 'sprawled' ? 0.55 : 1;
      const h = Math.max(1, image.height * up * flat);
      g.ctx.drawImage(image, 0, 0, image.width, image.height * Math.max(0.01, up), Math.round(x - image.width / 2), Math.round(y + 20 - h), image.width, Math.round(h));
    }
    if (w.state === 'windup') g.label('!', x, y - 120, 3, rgb(255, 90, 80));
    if (w.state === 'sprawled') {
      g.label(`HOLD E  ${w.wounds}/3`, x, y - 90, 1, '#fff');
      if (w.hold > 0) bar(g, x, y - 78, w.hold / 35);
    }
    });
  }
  if (ws.blob) {
    const x = ws.blob[0] - camX, y = ws.blob[1] - camY;
    g.color(150, 140, 146);
    g.oval(x - 10, y - 10, 20, 20);
    g.color(250, 246, 248);
    g.oval(x - 7, y - 8, 13, 13);
  }
}

// ---- the world ----

let last = { clock: 0, viewer: null, ws: null };

const miteArt = {};
/** A mite's four steps, turned to face its heading; tame and companion mites are paler. */
function miteImage(m) {
  const step = m.mode === 'graze' ? Math.floor(last.clock / 24) % 2 : Math.floor(m.step / 3) % 4;
  const image = asset(`mite${step + 1}`);
  if (!image) return null;
  const tint = m.trust >= M.FRIEND ? [255, 200, 100] : m.trust >= M.TAME ? [255, 240, 210] : null;
  if (!tint) return image;
  const key = `${step},${tint[1]}`;
  if (!miteArt[key]) {
    const c = document.createElement('canvas');
    c.width = image.width;
    c.height = image.height;
    const x = c.getContext('2d');
    x.drawImage(image, 0, 0);
    x.globalCompositeOperation = 'source-atop';
    x.fillStyle = `rgba(${tint.join(',')},0.25)`;
    x.fillRect(0, 0, c.width, c.height);
    miteArt[key] = c;
  }
  return miteArt[key];
}

function drawSmallLife(g, ws, camX, camY, clock) {
  const ctx = g.ctx;
  const box = (c, x, y, w, h) => { g.color(...c); g.fill(Math.round(x), Math.round(y), w, h); };
  for (const t of M.treatsNear(ws, camX + VIEW_W / 2, camY + VIEW_H / 2, 700)) {
    const x = t.x - camX, y = t.y - camY;
    const treat = asset('treat', 'art/flesh');
    if (treat) apart(`treat ${t.x},${t.y}`, () => ctx.drawImage(treat, Math.round(x - 6), Math.round(y - 6)));
  }
  for (const m of Object.values(ws.mites ?? {})) {
    const x = m.x - camX, y = m.y - camY;
    if (x < -40 || y < -40 || x > VIEW_W + 40 || y > VIEW_H + 40) continue;
    apart(`mite ${Object.values(ws.mites).indexOf(m)}`, () => {
    if (m.mode === 'curled') {
      const ball = asset('miteball', 'art/flesh');
      if (ball) ctx.drawImage(ball, Math.round(x - 18), Math.round(y - 18));
      return;
    }
    const image = miteImage(m);
    if (!image) { box([176, 22, 38], x - 12, y - 8, 24, 16); return; }
    const w = image.width, h = image.height; // (drawn at its own size: its pixels are the world's)
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((m.h + 90) * Math.PI / 180); // (the pictures face up)
    ctx.drawImage(image, -w / 2, -h / 2, w, h);
    ctx.restore();
    });
  }
  for (const q of ws.pests ?? []) {
    apart(`pest ${ws.pests.indexOf(q)}`, () => {
    const rise = Math.min(1, q.age / 22), x = q.x - camX - 14, y = q.y - camY - 24 * rise, s = Math.floor(clock / 6) % 2 ? 2 : 0;
    const legs = q.pale ? [130, 112, 122] : [80, 14, 25], body = q.pale ? [233, 218, 215] : [151, 39, 48], top = q.pale ? [255, 245, 236] : [198, 73, 70];
    ctx.save();
    if (q.flash > 0) ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.rect(x, y, 28, 24 * rise);
    ctx.clip();
    for (const [c, i, j, w, h] of [[legs, 1, 5 + s, 8, 3], [legs, 19, 5 - s, 8, 3], [legs, 0, 14 - s, 9, 3], [legs, 19, 14 + s, 9, 3], [legs, 5, 19, 3, 4], [legs, 20, 19, 3, 4],
      [body, 7, 6, 14, 14], [body, 10, 3, 8, 19], [top, 10, 7, 8, 6], [[255, 255, 255], 8, 8, 4, 4], [[255, 255, 255], 16, 8, 4, 4],
      [[0, 0, 0], 9, 9, 2, 2], [[0, 0, 0], 17, 9, 2, 2], [[0, 0, 0], 11, 16, 6, 2]]) box(c, x + i, y + j, w, h);
    ctx.restore();
    });
  }
}

export function paintFlesheng(g, ws, camX, camY, clock, viewer) {
  last = { clock, viewer, ws };
  const ctx = g.ctx, smooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  const ox = Math.round(camX), oy = Math.round(camY);
  for (let ty = Math.floor(oy / TILE); ty <= Math.floor((oy + VIEW_H) / TILE); ty++) {
    for (let tx = Math.floor(ox / TILE); tx <= Math.floor((ox + VIEW_W) / TILE); tx++) ctx.drawImage(tile(tx, ty), tx * TILE - ox, ty * TILE - oy, TILE, TILE);
  }
  // the living ground, breathing
  for (const p of L.patchesIn(ws.up, camX - 300, camY - 300, camX + VIEW_W + 300, camY + VIEW_H + 300)) {
    centred(g, frame(`flesh/ground${p.shape}`, 1), p.x - camX, p.y - camY);
  }
  const stand = L.treesIn(ws.up, camX - 80, camY - 20, camX + VIEW_W + 80, camY + VIEW_H + 240)
    .map(t => [t.y, () => apart(`flesh tree ${t.id}`, () => drawTree(g, t, t.x - camX, t.y - camY, ws.cut[t.id]))]);
  stand.sort((a, b) => a[0] - b[0]).forEach(s => s[1]());
  drawSmallLife(g, ws, camX, camY, clock);
  paintKingGround(g, ws, camX, camY, clock, viewer ? [viewer] : []);
  drawWrangler(g, ws, camX, camY, clock);
  if (ws.shok) apart('shok', () => drawShok(g, ws.shok, camX, camY, clock));
  paintKing(g, ws, camX, camY, clock, viewer);
  ctx.imageSmoothingEnabled = smooth;
}

/** After each of the crew: any tree they are behind, and the ground closing over them. */
export function overFlesheng(g, o, x, y, ws) {
  const camX = o.x - x, camY = o.y - y;
  for (const t of L.treesIn(ws.up, o.x - 70, o.y, o.x + 70, o.y + 230)) {
    if (o.y < t.y - 4 && Math.abs(o.x - t.x) < L.treeHalf(t) + 14 && o.y > t.y - t.h - 30) drawTree(g, t, t.x - camX, t.y - camY, ws.cut[t.id]);
  }
  if (o.eaten) {
    const k = Math.min(1, o.eaten.t / 60), r = 20 + 34 * k;
    g.color(116, 8, 24, 255);
    g.oval(x - r, y + 30 - r * (0.4 + k), r * 2, r * (0.8 + k * 1.2) * k + 8);
    g.color(40, 0, 8);
    g.oval(x - r * 0.6, y + 24 - r * 0.5 * k, r * 1.2, r * k);
    g.color(240, 230, 224);
    for (let i = -2; i <= 2; i++) g.poly([x + i * 13 - 5, x + i * 13 + 5, x + i * 13], [y + 28 - r * k, y + 28 - r * k, y + 28 - r * k + 14 * k]);
  }
}

export function shadeFlesheng(g, ws, x, y, clock, player) {
  drawRain(g, rainAt(ws, clock), player.x - x, player.y - y, clock);
  if (player.burn > 0) {
    g.color(220, 10, 20, Math.min(200, 40 + player.burn * 6));
    g.fill(0, 0, VIEW_W, VIEW_H);
  }
  if (player.sink >= F.WARN_FROM && !player.eaten) {
    const k = (player.sink - F.WARN_FROM) / (F.EAT_AFTER - F.WARN_FROM);
    g.color(150, 0, 30, 40 + 80 * k * Math.abs(Math.sin(clock * 0.25)));
    g.fill(0, 0, VIEW_W, VIEW_H);
    g.label('THE GROUND IS OPENING. MOVE!', VIEW_W / 2, 40, 2, rgb(255, 190, 180));
  }
}

// ---- the map ----

const MAP_W = 780, MAP_H = 520, MAP_X = (VIEW_W - MAP_W) / 2, MAP_Y = (VIEW_H - MAP_H) / 2;
let open = false, drawn = null;
function chart() {
  if (drawn) return drawn;
  drawn = document.createElement('canvas');
  drawn.width = MAP_W;
  drawn.height = MAP_H;
  const m = drawn.getContext('2d');
  const colour = [[60, 8, 18], [150, 34, 48], [232, 224, 224], [96, 4, 16], [120, 4, 30], [160, 30, 70], [168, 140, 82]];
  for (let y = 0; y < MAP_H; y += 4) {
    for (let x = 0; x < MAP_W; x += 4) {
      const wx = (x + 2) * L.MW / MAP_W, wy = (y + 2) * L.MH / MAP_H, b = L.biomeAt(wx, wy);
      m.fillStyle = rgb(...(L.isSea(wx, wy) ? [214, 12, 20] : b < 0 ? [40, 6, 12] : colour[b]));
      m.fillRect(x, y, 4, 4);
    }
  }
  return drawn;
}

export const fleshMapUp = () => open;

export function inputFlesheng({ input, busy, ws, camera, commands }) {
  if (!busy && !open) { // click a pest to hit it
    for (const c of input.clicks) {
      const q = ws.pests?.find(o => Math.abs(c.x + camera.x - o.x) < 20 && Math.abs(c.y + camera.y - (o.y - 12)) < 20);
      if (q) commands.push({ type: 'swat', n: q.n });
    }
  }
  if (!busy && input.pressed.has('m')) open = !open;
  else if (input.pressed.has('escape')) open = false;
}

export function hudFlesheng(g) {
  const v = last.viewer;
  if (!v) return;
  if (last.ws) hudKing(g, last.ws, v);
  if (v.hold > 0) {
    bar(g, VIEW_W / 2, VIEW_H / 2 - 62, v.hold);
    g.label('HARVESTING', VIEW_W / 2, VIEW_H / 2 - 74, 1, '#fff');
  }
  if (!open) return;
  g.color(20, 0, 6, 220);
  g.fill(MAP_X - 8, MAP_Y - 28, MAP_W + 16, MAP_H + 36);
  g.image(chart(), MAP_X, MAP_Y);
  g.label('FLESHENG   (M CLOSES)', VIEW_W / 2, MAP_Y - 20, 2, '#fff');
  const dot = (x, y, c, name) => {
    const px = MAP_X + x * MAP_W / L.MW, py = MAP_Y + y * MAP_H / L.MH;
    g.color(...c);
    g.fill(px - 4, py - 4, 9, 9);
    g.label(name, px, py - 16, 1, '#fff');
  };
  dot(L.PAD.x, L.PAD.y, [255, 214, 90], 'ROCKET');
  dot(L.grove.x, L.grove.y, [255, 255, 255], 'WHITE GROVE');
  dot(v.x, v.y, [90, 220, 255], 'YOU');
}
