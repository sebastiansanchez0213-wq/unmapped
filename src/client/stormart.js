// How Stormloom looks (sim/stormloom.js): a gas giant's sky, islands with grass on top and torn rock underneath,
// rope bridges, cloud trees, the creatures that fly, and the Cloudwing you ride. All square pixels, four to a dot.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { paradeDragon, wooldrake, cloudwing, cloudwingTurned, dragonRide, rollStep } from './mountart.js';
import { MARSH, GLASS, inMarsh, onGlass, GROUND_KINDS, marshWet, MW, MH, PAD, ISLES, onBridge, BRIDGES, BERRIES, CLOUD, CLOUD_H, GEYSERS, geyser, KINDS, POND, PATHS, SNODES, SAMPLE_NAMES, ROOST, DROOST, DRAGON_READY, MOUNTS_ON, FLIERS, SPECIES, WONDERS, WONDER_KINDS, CHAINS, LOOKS, coast, isleAt, flierAt } from '../sim/stormloom.js';
import { hash, fbm } from '../sim/smallplanet.js';
import { drawCrewMember } from './outfitart.js';
import { sfx } from './audio.js';
import { mytochorpsis } from './mytoart.js';
import * as Aero from '../sim/aero.js';
import * as Works from '../sim/works.js';
import { paintWorks, paintHatches, paintMarks, standingWorks, standingFight, shadeWorks, hudWorks, worksMap } from './worksart.js';
import { heaven, paintCity, cable, standingCity, capsule, cityHud, cityChart } from './aeroart.js';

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
// The islands float high above a gas giant: far below you is its banded atmosphere, with storms turning in it. It is drawn
// once as a big tile and scrolled slowly (the farther away, the slower), with cloud decks between it and you.
const GW = 500, GH = 390, PARALLAX = 0.06;
const BANDS = [[252, 230, 190], [240, 184, 128], [214, 124, 86], [156, 74, 82], [112, 62, 106], [230, 154, 112], [248, 208, 156]];
const STORMS = [[150, 120, 46, 26], [350, 270, 60, 34], [90, 300, 34, 20], [410, 80, 38, 22]]; // [x, y, half width, half height]
let giant = null;
function atmosphere() {
  giant = canvas(GW, GH);
  const c = giant.getContext('2d'), img = c.createImageData(GW, GH);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    let u = y + (fbm(x * 0.4, y * 0.4, 14, 5) - 0.5) * 30 + Math.sin(x * 0.04 + y * 0.09) * 4, tint = 0;
    for (const [sx, sy, sw, sh] of STORMS) { // a storm bends the bands round it
      const dx = (x - sx) / sw, dy = (y - sy) / sh, d = Math.hypot(dx, dy);
      if (d < 1.6) { const a = Math.atan2(dy, dx); u += Math.sin(a * 2 - d * 5) * (1.6 - d) * 10; if (d < 1) tint = Math.sin(a * 2 + d * 9) * 0.5 + 0.5 - d * 0.25; }
    }
    const b = Math.round(fbm(0, u * 0.8, 16, 7) * 9) / 9 * (BANDS.length - 1), i = Math.min(BANDS.length - 2, Math.floor(b)), f = b - i;
    let col = BANDS[i].map((v, n) => v + (BANDS[i + 1][n] - v) * f);
    if (tint) col = col.map((v, n) => v * (0.7 + tint * 0.5) + (n === 0 ? tint * 18 : 0));
    const r = hash(x, y, 9);
    const k = 0.78 + (r > 0.97 ? 0.12 : 0) + (fbm(x, y, 3, 10) - 0.5) * 0.12; // dimmer than the islands: it is far below
    const o = (y * GW + x) * 4;
    img.data[o] = col[0] * k; img.data[o + 1] = col[1] * k * 0.96; img.data[o + 2] = col[2] * k * 1.05; img.data[o + 3] = 255;
  }
  c.putImageData(img, 0, 0);
}

function sky(ctx, cx, cy, t) {
  if (!giant) atmosphere();
  ctx.imageSmoothingEnabled = false;
  const dw = Math.ceil(W / D) + 1, dh = Math.ceil(H / D) + 1;
  const sx = Math.max(0, Math.min(GW - dw, Math.round((cx * PARALLAX + Math.sin(t * 0.002) * 30) / D))), sy = Math.max(0, Math.min(GH - dh, Math.round(cy * PARALLAX / D)));
  ctx.drawImage(giant, sx, sy, dw, dh, 0, 0, dw * D, dh * D);
  // lightning far below, now and then
  const flash = t % 480;
  if (flash < 14) {
    const n = Math.floor(t / 480), fx = hash(n, 1, 77) * W, fy = hash(n, 2, 77) * H, a = (1 - flash / 14) * 0.5, p = pen(ctx, fx, fy);
    p.oval(0, 0, 80, 40, `rgba(255,236,255,${a * 0.5})`); p.oval(0, 0, 36, 18, `rgba(255,250,255,${a})`);
  }
  // three decks of cloud between it and you, the near ones passing faster
  for (const [par, step, size, col, drift] of [[0.14, 420, 9, 'rgba(120,56,100,0.40)', 0.1], [0.28, 520, 13, 'rgba(236,150,130,0.42)', 0.25], [0.5, 640, 18, 'rgba(255,214,176,0.38)', 0.5]]) {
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
// by look: meadow, orchard, storm, lagoon, frost, ember, gold, gloom: [ground, bare patches]
const GRASS = [[116, 188, 104], [116, 188, 104], [150, 190, 90], [92, 172, 130], [206, 224, 238], [178, 94, 78], [224, 180, 76], [112, 98, 150]];
const BARE = [[206, 176, 128], [206, 176, 128], [180, 160, 130], [206, 176, 128], [156, 178, 206], [104, 62, 70], [176, 130, 70], [76, 66, 108]];
function isle(i) {
  let out = painted.get(i);
  if (out) return out;
  const [, , rx, ry, chain] = ISLES[i], w = Math.ceil(rx * 2.3 / D), under = Math.ceil(ry * 0.75 / D), h = Math.ceil(ry * 2.3 / D) + under;
  const image = canvas(w, h), c = image.getContext('2d'), data = c.createImageData(w, h), px = data.data, mx = w >> 1, my = Math.ceil(ry * 1.15 / D);
  const set = (x, y, r, g, b) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const k = (y * w + x) * 4; px[k] = r; px[k + 1] = g; px[k + 2] = b; px[k + 3] = 255; };
  const inside = (x, y) => { const dx = (x - mx) * D / rx, dy = (y - my) * D / ry, d = Math.hypot(dx, dy); return d < 1.15 && d < coast(i, Math.atan2(dy, dx)); };
  const base = GRASS[LOOKS[chain]], bare = BARE[LOOKS[chain]], cloud = CLOUD.has(i);
  const isHigh = (x, y) => { // the stone highland on the landing island
    const wx = ISLES[0][0] + (x - mx) * D, wy = ISLES[0][1] + (y - my) * D, hy = (wy - ISLES[0][1]) / ISLES[0][3], hx = (wx - ISLES[0][0]) / ISLES[0][2];
    return hy < -0.45 && hx > -0.1 && fbm(x, y, 14, 84) > 0.5 && Math.hypot((wx - POND.x) / POND.rx, (wy - POND.y) / POND.ry) >= 1.1;
  };
  for (let x = 0; x < w; x++) {
    let low = -1;
    if (cloud) continue; // a cloud has nothing hanging under it
    for (let y = h - 1; y >= 0; y--) if (inside(x, y)) { low = y; break; }
    if (low < 0) continue;
    const across = Math.min(1, Math.abs(x - mx) * D / rx), deep = Math.round((1 - across ** 2) * under * (0.45 + fbm(x, i * 31, 7, 61) * 1.1));
    for (let j = 1; j <= deep; j++) { // the torn rock underneath
      const band = Math.floor((j + fbm(x, j, 8, 62) * 6) / 4) % 3, dim = 1 - Math.floor(j / (deep + 4) * 3) * 0.17, crack = hash(x >> 1, (low + j) >> 2, 63) > 0.9 ? 0.74 : 1;
      const col = (chain === 2 ? [[170, 218, 244], [138, 192, 232], [112, 168, 216]] : [[136, 88, 100], [112, 70, 92], [88, 56, 84]])[band];
      set(x, low + j, col[0] * dim * crack, col[1] * dim * crack, col[2] * dim * crack);
    }
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!inside(x, y)) continue;
    const edge = !inside(x - 2, y) || !inside(x + 2, y) || !inside(x, y + 2) || !inside(x, y - 2), rim = !inside(x, y + 1) || !inside(x, y - 1) || !inside(x - 1, y) || !inside(x + 1, y);
    const n = fbm(x, y, 16, 64 + i), r = hash(x, y, 65);
    let col = base, k = (n > 0.55 ? 1.06 : n < 0.42 ? 0.92 : 1) + (r > 0.985 ? 0.12 : r < 0.012 ? -0.12 : 0);
    if (fbm(x, y, 22, 66) > 0.68) { col = bare; k = r > 0.98 ? 1.1 : 1; } // bare earth
    if (cloud) { // soft white tops, shaded blue-lilac in the folds
      const puff = fbm(x, y, 10, 90), fold = fbm(x, y, 4, 91);
      col = puff > 0.6 ? [252, 250, 255] : puff < 0.42 ? [206, 208, 238] : [232, 232, 250]; k = fold > 0.62 ? 0.96 : 1 + (r > 0.97 ? 0.04 : 0);
      if (edge) { col = [255, 255, 255]; k = 1; }
      if (rim) { col = [184, 188, 226]; k = 1; }
      set(x, y, col[0] * k, col[1] * k, col[2] * k);
      continue;
    }
    if (i === 0) { // the landing island has worn paths, a pond with a sandy shore, and a rocky highland
      const wx = ISLES[0][0] + (x - mx) * D, wy = ISLES[0][1] + (y - my) * D, warp = (fbm(x, y, 9, 81) - 0.5) * 70;
      const away = Math.min(...PATHS.map(([a, b]) => { const vx = b[0] - a[0], vy = b[1] - a[1], u = Math.max(0, Math.min(1, ((wx - a[0]) * vx + (wy - a[1]) * vy) / (vx * vx + vy * vy))); return Math.hypot(wx - a[0] - vx * u, wy - a[1] - vy * u); }));
      if (away + warp < 60) { col = [196, 160, 112]; k = 0.92 + r * 0.14 + (fbm(x, y, 3, 82) > 0.6 ? -0.08 : 0); } // a trodden path
      const pd = Math.hypot((wx - POND.x) / POND.rx, (wy - POND.y) / POND.ry) + warp / 900;
      if (pd < 0.74) { const ripple = Math.sin((x + fbm(x, y, 6, 83) * 9) * 0.9) > 0.86; col = pd < 0.5 ? [52, 118, 190] : [84, 156, 214]; k = ripple ? 1.22 : r > 0.97 ? 1.14 : 1; }
      else if (pd < 1) { col = [232, 212, 156]; k = 0.94 + r * 0.12; } // wet sand and pebbles round it
      if (isHigh(x, y)) { col = [150, 142, 150]; k = fbm(x, y, 3, 85) > 0.55 ? 1.08 : 0.94; if (!isHigh(x, y - 2)) { col = [200, 194, 206]; k = 1; } } // grey stone, lit along its top lip
      else if (isHigh(x, y - 1) || isHigh(x, y - 2) || isHigh(x, y - 3) || isHigh(x, y - 4)) { col = [88, 82, 100]; k = 0.88 + ((x + y) & 1) * 0.1; } // the cliff face under it
      else if (isHigh(x, y - 5) || isHigh(x, y - 6)) k *= 0.78; // and its shadow on the grass
    }
    if (chain === 1) { // the marsh: mud and mossy banks, shallow and deep water with ripples
      const wx = ISLES[i][0] + (x - mx) * D, wy = ISLES[i][1] + (y - my) * D, wet = marshWet(wx, wy), m = fbm(x, y, 7, 96), m2 = fbm(x, y, 3, 97);
      if (wet === 2) { col = m2 > 0.6 ? [58, 128, 176] : [72, 148, 194]; k = Math.sin((x + fbm(x, y, 5, 98) * 8) * 0.8 + y * 0.35) > 0.9 ? 1.25 : 1; }
      else if (wet === 1) { col = [126, 202, 224]; k = r > 0.96 ? 1.18 : Math.sin((x + y * 0.5 + fbm(x, y, 5, 99) * 7) * 0.9) > 0.88 ? 1.12 : 1; }
      else {
        const near = marshWet(wx + 60, wy) + marshWet(wx - 60, wy) + marshWet(wx, wy + 60) + marshWet(wx, wy - 60);
        if (near > 0 && m2 > 0.6) { col = [128, 108, 78]; k = r > 0.9 ? 0.86 : 1; } // wet mud at the water's edge
        else if (m > 0.62) { col = [70, 128, 90]; k = 1; } // dark moss
        else if (m < 0.36) { col = [150, 196, 128]; k = 1; } // pale moss
        else { col = [104, 164, 108]; k = 1; }
        if (r > 0.985) { col = [236, 226, 150]; k = 1; } // little yellow flowers
        else if (r < 0.012) { col = [244, 170, 196]; k = 1; }
      }
    } else if (chain === 2) { // glass: a natural land of clear blue glass sand, dunes, veined ridges and frozen pools
      const h = fbm(x, y, 16, 31), h2 = fbm(x, y, 6, 32), vein = Math.abs(fbm(x, y, 22, 33) - 0.5), pool = fbm(x, y, 30, 34), dune = Math.sin((x + fbm(x, y, 12, 35) * 14) * 0.5 + y * 0.18);
      col = h > 0.58 ? [206, 236, 250] : h > 0.44 ? [190, 226, 246] : [172, 214, 240]; k = h2 > 0.6 ? 1.04 : h2 < 0.38 ? 0.95 : 1;
      if (dune > 0.88) { col = [226, 246, 255]; k = 1; } // the crest of a ripple in the sand
      if (vein < 0.014) { col = [236, 250, 255]; k = 1; } // a pale vein through the ridges, like frost in glass
      else if (vein < 0.03) { col = [150, 204, 236]; k = 1; }
      if (pool > 0.72) { col = pool > 0.78 ? [118, 180, 226] : [146, 200, 238]; k = Math.sin((x + y * 0.6 + fbm(x, y, 5, 36) * 8) * 0.8) > 0.9 ? 1.18 : 1; } // a frozen pool, darker and deeper
      if (r > 0.993) col = [255, 255, 255]; else if (r < 0.006) col = [130, 190, 232];
    }    if (edge) { col = chain === 2 ? [248, 254, 255] : base.map(v => Math.min(255, v * 0.5 + 125)); k = 1; }
    if (rim) { col = chain === 2 ? [124, 182, 224] : base; k = chain === 2 ? 1 : 0.6; }
    set(x, y, col[0] * k, col[1] * k, col[2] * k);
  }
  c.putImageData(data, 0, 0);
  for (let n = 0; n < (cloud ? 0 : rx * ry / 5200); n++) { // flowers
    const x = Math.floor(hash(n, i, 67) * w), y = Math.floor(hash(i, n, 68) * my * 2);
    if (!inside(x - 3, y) || !inside(x + 3, y) || !inside(x, y + 3) || !inside(x, y - 3)) continue;
    c.fillStyle = ['#fff2a8', '#ff9ec0', '#ffffff', '#b8a0ff'][n % 4];
    c.fillRect(x, y, 1, 1); c.fillRect(x + 2, y + 1, 1, 1); c.fillRect(x - 1, y + 2, 1, 1);
  }
  painted.set(i, out = { image, mx, my });
  if (painted.size > 24) painted.delete(painted.keys().next().value); // it is a big sky: only keep the ones lately seen
  return out;
}

let last = { viewer: null };
let clockTick = 0;
export function paintStorm(g, ws, cx, cy, clock, viewer) {
  last = { viewer };
  clockTick = clock;
  if (Works.below(cy)) return paintWorks(g.ctx, ws, cx, cy, clock); // down under the city
  last = { viewer };
  clockTick = clock;
  const ctx = g.ctx;
  const bright = Math.max(0, Math.min(1, (11500 - (cy + H / 2)) / 4500)); // the nearer the city, the bluer and brighter the sky
  if (bright < 1) sky(ctx, cx, cy, clock);
  if (bright > 0) heaven(ctx, cx, cy, clock, bright);
  paintCity(ctx, cx, cy, clock, ws, viewer);
  if (cy < Aero.SKYLINE) { paintHatches(ctx, g, ws, cx, cy, clock); paintMarks(ctx, ws, cx, cy, clock); }
  for (let i = 0; i < ISLES.length; i++) { // each one's shadow on the cloud deck far below: it slides against the island as you move
    const [x, y, rx, ry] = ISLES[i], ex = x - cx - W / 2, ey = y - cy - H / 2, sx = W / 2 + ex * 0.6, sy = H / 2 + ey * 0.6 + ry * 0.45, cloud = CLOUD.has(i);
    if (Math.abs(sx - W / 2) > W / 2 + rx * 0.9 || Math.abs(sy - H / 2) > H / 2 + ry * 0.9) continue;
    const s = pen(ctx, sx, sy);
    s.oval(0, 0, rx * 0.86 / 4, ry * 0.62 / 4, cloud ? 'rgba(60,24,70,0.16)' : 'rgba(50,16,60,0.26)');
    s.oval(0, 0, rx * 0.6 / 4, ry * 0.42 / 4, cloud ? 'rgba(60,24,70,0.10)' : 'rgba(40,10,50,0.22)');
  }
  const up = viewer?.layer === 'cloud' || viewer?.layer === 'float' || !!viewer?.launch; // up with the clouds, or seeing them from the ground
  for (let pass = 0; pass < 3; pass++) for (let i = 0; i < ISLES.length; i++) {
    const [x, y, rx, ry] = ISLES[i], cloud = CLOUD.has(i);
    if (pass === 0 ? cloud : !cloud) continue;
    if (x + rx * 1.2 < cx || x - rx * 1.2 > cx + W || y + ry * 2 < cy || y - ry * 1.2 > cy + H) continue;
    if (pass === 1) { // a cloud's shadow on the ground under it
      const s = pen(ctx, x - cx, y - cy + 14);
      s.oval(0, 0, rx * 0.95 / 4, ry * 0.8 / 4, 'rgba(40,20,70,0.20)'); s.oval(0, 0, rx * 0.65 / 4, ry * 0.55 / 4, 'rgba(40,20,70,0.14)');
      continue;
    }
    const p = isle(i), bob = cloud ? Math.round(Math.sin(clock * 0.03 + i * 1.7)) : 0, lift = cloud ? Math.round(CLOUD_H / D) : 0; // clouds hang high and breathe a little
    if (cloud && !up) ctx.globalAlpha = 0.68; // from the ground they are overhead
    ctx.drawImage(p.image, Math.round((x - cx) / D - p.mx) * D, (Math.round((y - cy) / D - p.my) + bob - lift) * D, p.image.width * D, p.image.height * D);
    ctx.globalAlpha = 1;
  }
  for (const [a, b] of BRIDGES) { // planks hung between two ropes, only over the open air
    const [ax, ay] = ISLES[a], [bx, by] = ISLES[b], len = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / len, uy = (by - ay) / len;
    if (Math.max(ax, bx) < cx - 80 || Math.min(ax, bx) > cx + W + 80 || Math.max(ay, by) < cy - 80 || Math.min(ay, by) > cy + H + 80) continue;
    for (let s = 0, n = 0; s < len; s += 24, n++) {
      const x = ax + ux * s, y = ay + uy * s;
      if (x < cx - 80 || x > cx + W + 80 || y < cy - 80 || y > cy + H + 80 || isleAt(x, y, 30) >= 0) continue;
      const p = pen(ctx, x - cx, y - cy);
      for (let k = -11; k <= 11; k++) p.R(-uy * k - 1, ux * k - 1, 3, 3, Math.abs(k) > 8 ? '#5a3444' : n % 2 ? '#c89468' : '#b07e58');
      for (const side of [-13, 13]) { p.R(-uy * side - 1, ux * side - 2, 2, 4, '#4a2a3c'); if (n % 4 === 0) { p.R(-uy * side - 1, ux * side - 7, 2, 5, '#4a2a3c'); p.R(-uy * side - 1, ux * side - 9, 2, 2, '#ffe89a'); } }
    }
  }
  cable(ctx, cx, cy);
}

// ---- what grows ----
const growth = new Map();
function plantsOf(i) {
  let list = growth.get(i);
  if (list) return list;
  const [x, y, rx, ry, chain] = ISLES[i];
  list = [];
  const cl = CLOUD.has(i); // the clouds are a jungle: far more trees, pods and grass than the island, kept clear of the creatures' homes and the vent landings
  if ((i === MARSH || i === GLASS) && !cl) { // the marsh and the glass island: densely planted, each kind in its own place
    const onIt = (px, py, m) => { const dx = (px - x) / rx, dy = (py - y) / ry; return Math.hypot(dx, dy) < coast(i, Math.atan2(dy, dx)) - m / Math.min(rx, ry); };
    for (let n = 0; n < rx * ry / (i === MARSH ? 2300 : 5200) && list.length < 300; n++) {
      const px = x + (hash(n, i, 70) * 2 - 1) * rx, py = y + (hash(i, n, 71) * 2 - 1) * ry, h = hash(n, i, 72);
      if (!onIt(px, py, 120) || list.some(p => Math.hypot(p.x - px, p.y - py) < (i === MARSH ? 78 : 130))) continue;
      let kind;
      if (i === GLASS) kind = h < 0.2 ? 17 : h < 0.42 ? 16 : h < 0.62 ? 8 : h < 0.82 ? 14 : 15;
      else { const wet = marshWet(px, py); kind = wet ? (h < 0.45 ? 9 : h < 0.72 ? 10 : 7) : h < 0.16 ? 12 : h < 0.34 ? 18 : h < 0.5 ? 10 : h < 0.64 ? 11 : h < 0.8 ? 7 : h < 0.92 ? 5 : 3; }
      list.push({ x: Math.round(px), y: Math.round(py), kind, chain: LOOKS[chain], n });
    }
    growth.set(i, list);
    return list;
  }  for (let n = 0; n < rx * ry / (cl ? 800 : chain === 2 ? 3600 : 11000) && list.length < (cl ? 520 : 110); n++) {
    const px = x + (hash(n, i, 70) * 2 - 1) * rx, py = y + (hash(i, n, 71) * 2 - 1) * ry;
    if (cl) { if (((px - x) / rx) ** 2 + ((py - y) / ry) ** 2 > 0.8 || FLIERS.some(f => f[0] >= 12 && Math.hypot(px - f[1], py - f[2]) < 230) || GEYSERS.some(v => Math.hypot(px - v.to[0], py - v.to[1]) < 260) || list.some(p => Math.hypot(p.x - px, p.y - py) < 22)) continue; const hh = hash(n, i, 72); list.push({ x: Math.round(px), y: Math.round(py), kind: hh < 0.4 ? Math.floor(hh * 5) % 2 : hh < 0.5 ? 2 : hh < 0.62 ? 4 : hh < 0.82 ? 5 : 6, chain: 0, n, cloud: true, sc: 0.5 + hash(n, i, 73) * 0.85 }); continue; } // messy: lots of them, close together, all different sizes
    if (isleAt(px, py, 90) !== i || (Math.abs(px - PAD.x) < 560 && py > PAD.y - 400 && py < PAD.down + 400)) continue; // not under the ship
    if (WONDERS.some(w => Math.hypot(px - w.x, py - w.y) < 230)) continue;
    if (i === 0 && Math.hypot((px - POND.x) / POND.rx, (py - POND.y) / POND.ry) < 1.2) continue;
    if (BERRIES.some(([bx, by]) => Math.hypot(px - bx, py - by) < 150) || Math.hypot(px - ROOST.x, py - ROOST.y) < 220) continue;
    if (list.some(p => Math.hypot(p.x - px, p.y - py) < 120)) continue;
    list.push({ x: Math.round(px), y: Math.round(py), kind: chain === 1 ? (hash(n, i, 72) < 0.6 ? 7 : Math.floor(hash(n, i, 72) * 12.5) % 2 + (hash(n, i, 72) > 0.85 ? 2 : 0)) : chain === 2 ? (hash(n, i, 72) < 0.85 ? 8 : 3) : Math.floor(hash(n, i, 72) * 5), chain: LOOKS[chain], n });
  }
  growth.set(i, list);
  return list;
}
const CLOUDLEAF = [['#8cb0dc', '#c8def6', '#ffffff'], ['#a4b4e4', '#dce2fa', '#ffffff'], ['#b0d4ec', '#e0f0fa', '#ffffff'], ['#e8b4cc', '#fbdfea', '#ffffff'], ['#b8ccf0', '#e8eefc', '#f8fbff']]; // cloud plants: baby blue, white and soft pastel
const LEAF = [[['#8a4a86', '#d878b0', '#ffc0dc'], ['#3c8a80', '#68c8ac', '#bcf4d8']], [['#b4623c', '#ee9c54', '#ffd890'], ['#a04458', '#e0707c', '#ffb8ac']], [['#4c4c8c', '#7c80c8', '#c0c8f8'], ['#2c6c80', '#4ca4ac', '#98e0d8']], [['#6c8a3c', '#a8c458', '#e4f09c'], ['#3c8a80', '#68c8ac', '#bcf4d8']], [['#7c9cc4', '#c4dcf0', '#ffffff'], ['#6c7cb4', '#a8b8e8', '#e0e8ff']], [['#7c2430', '#d04c40', '#ffa060'], ['#4c2840', '#8c4458', '#d87c70']], [['#a86c20', '#f0b834', '#fff09c'], ['#9c5028', '#e08040', '#ffc880']], [['#2c1c4c', '#54388c', '#a484e0'], ['#1c4c60', '#308c94', '#78e0cc']]];
function plant(ctx, x, y, p, t) {
  const s0 = pen(ctx, x, y), K = p.sc ?? 1, s = p.sc ? { R: (a, b, w, h, c) => s0.R(a * K, b * K, w * K, h * K, c), oval: (a, b, rx, ry, c) => s0.oval(a * K, b * K, rx * K, ry * K, c), puff: (a, b, r, d, m, l) => s0.puff(a * K, b * K, r * K, d, m, l) } : s0;
  const [dark, mid, light] = p.cloud ? CLOUDLEAF[p.n % 5] : LEAF[p.chain][p.n % 2], sway = Math.sin(t * 0.025 + p.n) * 1.2;
  s.oval(1, 0, 9, 3, 'rgba(30,20,50,0.28)');
  if (p.kind < 2) { // a cloud tree: a pale twisted stem and a head like weather
    for (let j = 0; j < 22; j++) s.R(-2 + Math.sin(j * 0.22 + p.n) * 2.2 + sway * j / 22, -j - 1, j < 4 ? 5 : 3, 1, j % 5 ? '#e8d4c0' : '#b89c90');
    for (const [dx, dy, r] of [[-8, -22, 8], [9, -23, 7], [0, -32, 11], [-4, -24, 8], [6, -29, 7]]) s.puff(dx + sway, dy, r, dark, mid, light);
  } else if (p.kind === 2) { // a balloon pod, tied down by its own root
    const up = Math.sin(t * 0.04 + p.n) * 2;
    for (let j = 0; j < 14 - up; j++) s.R(Math.sin(j * 0.6) * 1.2, -j - 1, 1, 1, p.cloud ? '#b8d8e8' : '#6a8a50');
    s.puff(0, -21 + up, 7, dark, mid, light); s.R(-3, -15 + up, 7, 2, '#ffe89a');
  } else if (p.kind === 3) { // a rock with something shining in it
    s.puff(0, -4, 7, '#6a5874', '#a090a8', '#d4c8dc'); s.R(2, -8, 2, 4, '#9affee'); s.R(-4, -5, 2, 2, '#9affee');
  } else if (p.kind === 9) { // lily pads on the water, one with a flower
    for (const [dx, dy, r] of [[-7, 1, 6], [5, -1, 5], [1, 5, 4.5]]) { s.oval(dx, dy, r, r * 0.45, '#3f8a5c'); s.oval(dx, dy - 0.6, r - 1, r * 0.4, '#6cc27a'); s.R(dx + 1, dy - 0.5, r - 2, 1, '#3f8a5c'); }
    if (p.n % 2) { s.R(-1, -3, 3, 2, '#ff9cc4'); s.R(0, -5, 1, 2, '#ffd0e4'); s.R(0, -3, 1, 1, '#ffe58a'); }
  } else if (p.kind === 10) { // cattails and reeds
    for (let b = -2; b <= 2; b++) { const hgt = 14 + (p.n + b * 5) % 9; for (let j = 0; j < hgt; j++) s.R(b * 2.5 + Math.sin(j * 0.25 + b) * 0.9 + sway * j / hgt * 1.6, -j - 1, 1, 1, j % 5 ? '#6aa26a' : '#8cc08a'); if (b % 2 === 0) s.R(b * 2.5 + sway * 1.6 - 0.5, -hgt - 4, 2, 5, '#7a4a30'); }
  } else if (p.kind === 11) { // mushrooms
    for (const [dx, hgt, cap] of [[-6, 6, 5], [3, 9, 6.5], [9, 5, 4]]) { s.R(dx, -hgt, 2, hgt, '#f2e8d6'); s.oval(dx + 1, -hgt - 1, cap, cap * 0.55, '#c85a7e'); s.oval(dx + 1, -hgt - 2, cap - 1.5, cap * 0.4, '#e888a6'); s.R(dx - 1, -hgt - 2, 1, 1, '#fff2f6'); s.R(dx + 3, -hgt - 1, 1, 1, '#fff2f6'); }
  } else if (p.kind === 12) { // a willow: a leaning trunk and long curtains of leaves
    const lean = (p.n % 3 - 1) * 2;
    for (let j = 0; j < 20; j++) s.R(lean * j / 20 - 2, -j - 1, j < 5 ? 5 : 3, 1, j % 4 ? '#7a6a52' : '#5a4a3c');
    for (const [dx, dy, r] of [[-9 + lean, -22, 7], [9 + lean, -22, 7], [lean, -27, 9], [lean - 4, -20, 6]]) s.puff(dx + sway * 0.6, dy, r, '#4c8a62', '#7cc08a', '#c4ecb4');
    for (let c = -12; c <= 12; c += 3) { const len = 10 + (p.n + c * 7 + 40) % 9; for (let j = 0; j < len; j++) s.R(c + lean + Math.sin(t * 0.03 + c + j * 0.25) * 1.4 * j / len, -19 + j, 1, 1, j % 3 ? '#6cb07a' : '#a4dc9c'); }
  } else if (p.kind === 16) { // a frost fern: a fan of long glassy fronds
    for (let b = -4; b <= 4; b++) { const len = 12 - Math.abs(b) * 1.2, lean = b * 1.4 + sway * 0.4; for (let j = 0; j < len; j++) { const u = j / len; s.R(lean * u * 1.6 + Math.sin(j * 0.5) * 0.6, -j - 1, 1, 1, j % 4 === 3 ? '#ffffff' : u > 0.6 ? '#bfe6fc' : '#78bce8'); if (j % 2 && j > 3) { s.R(lean * u * 1.6 - 2, -j - 1, 2, 1, '#9ad0f0'); s.R(lean * u * 1.6 + 1, -j - 1, 2, 1, '#9ad0f0'); } } }
  } else if (p.kind === 17) { // a glass tree: a clear trunk, branches and a crown of leaf-shaped shards
    const th = 22 + p.n % 9;
    for (let j = 0; j < th; j++) { const w = j < 6 ? 5 : 3; s.R(-w / 2 + Math.sin(j * 0.2 + p.n) * 1.2, -j - 1, w, 1, '#8cc8ee'); s.R(-w / 2 + Math.sin(j * 0.2 + p.n) * 1.2, -j - 1, 1, 1, '#e8f8ff'); }
    for (const [dx, dy, r] of [[-9, -th + 2, 6], [9, -th + 1, 6], [0, -th - 5, 8], [-4, -th - 1, 5], [5, -th - 2, 5]]) { s.puff(dx + sway * 0.5, dy, r, '#78bce8', '#bfe6fc', '#ffffff'); for (let q = 0; q < 4; q++) s.R(dx + (q - 1.5) * 3 + sway * 0.5, dy - r + (q % 2) * 2, 1, 3, '#ffffff'); }
  } else if (p.kind === 18) { // a broadleaf: big leaves out from one root, like a jungle plant
    for (const ang of [-1.25, -0.75, -0.28, 0.28, 0.75, 1.25]) for (let j = 0; j < 17; j++) { const u = j / 17, px = Math.sin(ang) * j * 0.95 + sway * u * 0.7, py = -j * 0.8 * Math.cos(ang) - 3 + u * u * 8; s.R(px - 1, py, 3, 2, u > 0.8 ? '#8adc9a' : '#3f9a68'); s.R(px, py, 1, 1, '#c8f4c8'); }
  } else if (p.kind === 14) { // a little cluster of small glass prisms
    for (const [dx, hgt] of [[-6, 7], [0, 12], [6, 6]]) for (let j = 0; j < hgt; j++) { const w = j > hgt - 3 ? 2 : 4; s.R(dx - w / 2, -j - 1, w, 1, j > hgt - 3 ? '#ffffff' : '#78bce8'); s.R(dx - w / 2, -j - 1, 1, 1, '#b8e4ff'); s.R(dx + w / 2 - 1, -j - 1, 1, 1, '#4c8cc8'); }
  } else if (p.kind === 15) { // a glass flower: a stem and five clear petals that catch the light
    for (let j = 0; j < 11; j++) s.R(Math.sin(j * 0.5) * 1.2, -j - 1, 1, 1, '#8cc4e8');
    for (const [dx, dy] of [[-4, -13], [4, -13], [0, -17], [-3, -10], [3, -10]]) { s.oval(dx, dy, 3, 3, '#5aa0d8'); s.oval(dx, dy, 2, 2, '#bfe6fc'); }
    s.R(-1, -13, 2, 2, '#ffffff');
  } else if (p.kind === 7) { // a marsh lantern: a reed with a glowing bulb that breathes
    const glow = 0.6 + Math.sin(t * 0.05 + p.n) * 0.4, hgt = 16 + p.n % 7;
    for (let j = 0; j < hgt; j++) s.R(Math.sin(j * 0.4 + p.n) * 1.4 + sway * j / hgt, -j - 1, 1, 1, '#5a9a82');
    s.oval(sway, -hgt - 3, 7, 6, 'rgba(255,230,140,' + (0.16 * glow) + ')');
    s.puff(sway, -hgt - 2, 3.4, '#e0a838', '#ffe27a', '#fffbe0');
  } else if (p.kind === 8) { // a glass crystal, a pale spire with a bright edge
    const hgt = 12 + p.n % 14, lean = (p.n % 5 - 2) * 0.35;
    for (let j = 0; j < hgt; j++) { const w = Math.max(1, Math.round(5 - j * 4.5 / hgt)); s.R(-Math.floor(w / 2) + lean * j * 0.3, -j - 1, w, 1, j % 6 === 5 ? '#ffffff' : '#78bce8'); s.R(-Math.floor(w / 2) + lean * j * 0.3 + w - 1, -j - 1, 1, 1, '#4c8cc8'); s.R(-Math.floor(w / 2) + lean * j * 0.3, -j - 1, 1, 1, '#a8e0ff'); }
    s.oval(0, 0, 5, 2, 'rgba(70,90,170,0.35)');
    s.R(lean * hgt * 0.3, -hgt - 1, 1, 1, '#ffffff');
  } else if (p.kind === 5) { // a puffy cloud bush
    for (const [dx, dy, r] of [[-5, -4, 4.4], [4, -4, 4.8], [0, -8, 5.4], [-1, -3, 4]]) s.puff(dx + sway * 0.4, dy, r, dark, mid, light);
  } else if (p.kind === 6) { // little pastel flowers on thin stalks
    for (let b = -2; b <= 2; b++) { const hgt = 7 + (p.n + b * 5) % 7; for (let j = 0; j < hgt; j++) s.R(b * 3 + sway * j / hgt, -j - 1, 1, 1, '#b8d8e8'); s.puff(b * 3 + sway, -hgt - 2, 2.6, b % 2 ? '#e8a4c4' : dark, b % 2 ? '#fbd0e2' : mid, '#ffffff'); }
  } else for (let b = -3; b <= 3; b++) { const hgt = 8 + (p.n + b * 3) % 6; for (let j = 0; j < hgt; j++) s.R(b * 2 + sway * j / hgt * 1.5, -j - 1, 1, 1, j > hgt - 3 ? light : mid); } // feather grass
}

// ---- the creatures ----
function flier(ctx, x, y, k, t, flip, mood = 0) {
  if (k >= 20) return groundLife(ctx, x, y, k, t, flip, mood);
  if (k >= 12) return cloudLife(ctx, x, y, k, t, flip, mood);
  if (k >= 5) return farFlier(ctx, x, y, k, t, flip);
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
/** The life of the clouds: three kinds that live nowhere else and are like nothing on the ground. */
/** The life of the marsh and the glass island: all of it on the ground, each with a dark outline and its own way of moving. */
function groundLife(ctx, x, y, k, t, flip, mood = 0) {
  const s = pen(ctx, x, y), f = flip ? -1 : 1, R = (dx, dy, w, h, c) => s.R(f > 0 ? dx : -dx - w + 1, dy, w, h, c), O = (dx, dy, rx, ry, c) => s.oval(f * dx, dy, rx, ry, c);
  const P = (dx, dy, r, a, b, c) => s.puff(f * dx, dy, r, a, b, c);
  if (k === 20) { // BOGLET: a round green hopper with big gold eyes and a throat that puffs
    const hop = Math.max(0, Math.sin(t * 0.09 + x * 0.01)) * (mood > 0.4 ? 1 : 6);
    O(0, 1, 11, 3, 'rgba(20,40,40,0.3)');
    const y0 = -hop;
    O(0, -7 + y0, 11, 8.5, '#1f4a48'); O(0, -7 + y0, 9.6, 7.2, '#58c4a0'); O(-1, -9 + y0, 7, 4.5, '#7ae0b4'); O(1, -3 + y0, 7, 3.8, '#c8f4d8');
    O(5, -6 + y0, 5 + mood * 2.5, 3.6 + mood * 2.5, mood > 0.3 ? '#f4a4b8' : '#9ae4c4'); // the throat
    for (const ex of [-3, 3]) { O(ex, -15 + y0, 3.4, 3.4, '#1f4a48'); O(ex, -15 + y0, 2.6, 2.6, '#ffe27a'); R(ex, -16 + y0, 1.5, 2, '#14201c'); }
    R(1, -5 + y0, 7, 1, '#1f4a48');
    R(-9, -1 + y0, 5, 2, '#58c4a0'); R(5, -1 + y0, 5, 2, '#58c4a0'); // the feet
  } else if (k === 21) { // LANTERN MOTH: pale wings round a lamp
    const up = -24 + Math.sin(t * 0.05 + x * 0.02) * 4, beat = Math.sin(t * 0.35);
    O(0, 4, 8, 2.5, 'rgba(20,30,50,0.22)');
    O(0, up, 12, 9, 'rgba(255,226,130,' + (0.16 + mood * 0.16) + ')'); // its glow
    for (const side of [-1, 1]) { O(side * 9, up - 4 - beat * 3, 8, 5.5 + beat * 1.5, '#4a6a98'); O(side * 9, up - 4 - beat * 3, 7, 4.6 + beat * 1.5, '#dce8fa'); O(side * 8, up - 3 - beat * 2, 4, 2.5, '#fff4d8'); }
    O(0, up, 3.6, 6, '#6a4a20'); O(0, up, 2.8, 5, '#ffd24a'); O(0, up + 1, 1.6, 3, '#fffbe0');
    R(-2, up - 8, 1, 4, '#4a3a2a'); R(2, up - 8, 1, 4, '#4a3a2a'); R(-3, up - 9, 2, 1, '#ffe27a'); R(2, up - 9, 2, 1, '#ffe27a');
  } else if (k === 22) { // MIRE STRIDER: a pale dome on long thin legs, one blue lamp
    const sway = Math.sin(t * 0.04 + x * 0.01) * 2, high = 26;
    O(0, 1, 16, 4, 'rgba(20,50,70,0.22)');
    for (let l = -3; l <= 2; l++) { const lx = l * 5 + 2, bend = (l % 2 ? 1 : -1) * 4; for (let j = 0; j < high; j++) { const u = j / high; R(lx * (1 + (1 - u) * 0.9) + bend * Math.sin(u * 3.1) + sway * u * 0.5, -j, 1, 1, j < 3 ? '#8cc8d8' : '#3a6a7c'); } }
    O(sway * 0.5, -high - 6, 15, 9, '#2c5a6c'); O(sway * 0.5, -high - 6, 13.6, 7.8, '#cfe8ee'); O(sway * 0.5 - 2, -high - 8, 8, 3.6, '#f4fcff');
    O(sway * 0.5 + 6, -high - 5, 3.4, 3.4, '#1c3a6c'); O(sway * 0.5 + 6, -high - 5, 2.6, 2.6, '#7acaff'); R(sway * 0.5 + 6, -high - 6, 1, 1, '#ffffff');
  } else if (k === 23) { // PANE CRAWLER: a flat hexagon of glass with a glow in the middle
    const scuttle = Math.sin(t * 0.2) * 1.2;
    O(0, 1, 15, 4.5, 'rgba(40,80,140,0.25)');
    for (const lx of [-9, -3, 4, 10]) for (const side of [-1, 1]) R(lx + scuttle * side, side < 0 ? -3 : 0, 2, 3, '#4c8cc8');
    O(0, -6, 15, 7.5, '#3c78bc'); O(0, -6, 13.6, 6.4, '#cfeeff'); O(-3, -8, 9, 3, '#f4fcff');
    for (const [a, b] of [[-8, -6], [0, -9], [8, -6]]) R(a, b, 1, 4, '#9ad0f0'); // the panes of its back
    O(1, -6, 3.2 + mood * 1.5, 2.2 + mood, 'rgba(255,214,120,' + (0.55 + mood * 0.4) + ')'); O(1, -6, 1.5, 1, '#fff6c8');
  } else if (k === 24) { // CHIME WISP: three glass bells on threads of light
    const bob = Math.sin(t * 0.05 + x * 0.02) * 3, ring = Math.sin(t * (0.2 + mood * 0.5)) * (1.4 + mood * 2);
    O(0, 4, 9, 2.5, 'rgba(40,80,140,0.2)');
    for (const [dx, dy, sc] of [[-8, -26, 0.85], [8, -28, 0.85], [0, -36, 1.1]]) {
      const by = dy + bob;
      R(dx + ring * 0.2, by - 7 * sc, 1, 7 * sc, 'rgba(255,255,255,0.7)');
      O(dx + ring * 0.5, by, 6 * sc, 5.2 * sc, '#3c78bc'); O(dx + ring * 0.5, by, 5 * sc, 4.3 * sc, '#bfe6fc'); O(dx + ring * 0.5 - 1, by - 1, 3 * sc, 2 * sc, '#ffffff');
      R(dx + ring - 1, by + 5 * sc, 3, 1, '#4c8cc8'); R(dx + ring, by + 6 * sc, 1, 1, '#ffffff');
    }
    if (mood > 0.3) for (let n = 0; n < 3; n++) R(-12 + n * 12 + Math.sin(t * 0.1 + n) * 3, -44 - ((t * 0.3 + n * 9) % 14), 2, 2, 'rgba(255,255,255,' + (0.8 - ((t * 0.3 + n * 9) % 14) / 18) + ')'); // notes
  } else if (k === 25) { // PRISMKIN: a faceted crystal with two dark eyes, hopping
    const hop = Math.max(0, Math.sin(t * 0.08 + x * 0.01)) * (mood > 0.4 ? 1 : 5);
    O(0, 1, 9, 3, 'rgba(40,80,140,0.25)');
    const y0 = -hop;
    for (let j = 0; j < 22; j++) { const u = j / 22, w = Math.round(14 * Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.2)) + 2); R(-w / 2, -j - 1 + y0 - 2, w, 1, j > 17 ? '#ffffff' : u < 0.4 ? '#78bce8' : '#a8dcff'); R(-w / 2, -j - 1 + y0 - 2, 2, 1, '#e8f8ff'); R(w / 2 - 2, -j - 1 + y0 - 2, 2, 1, '#4c8cc8'); }
    R(-1, -22 + y0, 1, 20, '#dff2ff');
    R(-5, -13 + y0, 3, 3, '#14305c'); R(3, -13 + y0, 3, 3, '#14305c'); R(-5, -13 + y0, 1, 1, '#ffffff'); R(3, -13 + y0, 1, 1, '#ffffff');
    R(-4, -3 + y0, 3, 3, '#4c8cc8'); R(3, -3 + y0, 3, 3, '#4c8cc8');
    if (mood > 0.3 && Math.sin(t * 0.3) > 0.4) { R(7, -20 + y0, 1, 5, '#ffffff'); R(5, -18 + y0, 5, 1, '#ffffff'); }
  }
}
function cloudLife(ctx, x, y, k, t, flip, mood = 0) {
  const s = pen(ctx, x, y), f = flip ? -1 : 1;
  s.oval(0, 8, 10, 3, 'rgba(60,40,90,0.22)');
  if (k === 12) { // GLIMMERLING: a bubble of gas with a lamp in it and two threads that trail
    const bob = Math.round(Math.sin(t * 0.07) * 3), glow = 0.6 + Math.sin(t * 0.11) * 0.4;
    for (const side of [-1, 1]) for (let j = 0; j < 14; j++) s.R(side * 3 - f * (4 + j * 0.9) + Math.sin(t * 0.12 + j * 0.5) * 2, -6 + bob + j * 1.1, 2, 2, j > 9 ? '#fff6c8' : '#8ad0e8');
    s.oval(0, -14 + bob, 11, 12, 'rgba(150,220,240,0.55)'); s.oval(-1, -15 + bob, 9, 10, 'rgba(200,244,252,0.7)');
    s.oval(0, -14 + bob, 5, 5, `rgba(255,${Math.round(210 + glow * 40)},${Math.round(90 + glow * 80)},1)`); s.R(-1, -16 + bob, 2, 2, '#ffffff');
    s.R(f * 4 - 1, -17 + bob, 2, 2, '#1c3040'); s.R(f * 8 - 1, -15 + bob, 2, 2, '#1c3040');
  } else if (k === 13) { // TUMBLEBLOOM: a ball of fronds that rolls, and opens into a flower where it stops
    const phase = (t * 0.012) % 1, open = Math.max(mood, phase > 0.7 ? Math.sin((phase - 0.7) / 0.3 * Math.PI) : 0), roll = phase < 0.7 && mood < 0.5 ? t * 0.2 : 0;
    s.puff(0, -10, 9 + open * 3, '#4c78b8', '#8cc4ee', '#e4f6ff');
    for (let a = 0; a < 10; a++) {
      const ang = a * Math.PI * 2 / 10 + roll, len = 8 + open * 9 + (a % 2) * 3;
      for (let j = 4; j < len; j += 2) s.R(Math.cos(ang) * j - 1, -10 + Math.sin(ang) * j * 0.85 - 1, 3, 3, a % 3 ? '#7cb8ec' : '#d8f2ff');
    }
    if (open > 0.3) s.oval(0, -10, 4, 3, '#fff0a0');
  } else if (k === 14) { // SHEETFOLD: flat as a page; it folds smaller to cross a gap and opens again
    const fold = (Math.sin(t * 0.045) + 1) / 2, w = 5 + Math.round(fold * 13), h = 8 + Math.round((1 - fold) * 7);
    s.R(-w, -h - 8, w * 2, h * 2, '#8cc8f0'); s.R(-w + 2, -h - 6, w * 2 - 4, h * 2 - 4, '#d8f0ff');
    for (let j = 1; j < 3; j++) s.R(-w + j * (w * 2 / 3), -h - 8, 1, h * 2, '#5c98d0');
    s.R(-w, -h - 8, w * 2, 1, '#ffffff'); s.R(-w, h - 9, w * 2, 1, '#5c98d0');
    s.R(f * (w - 4) - 1, -h - 3, 2, 2, '#102c44'); s.R(f * (w - 9) - 1, -h - 3, 2, 2, '#102c44');
  } else if (k === 15) { // LANTERNROOT: rooted in the cloud, a pale stalk with fog leaves and a glowing blue bulb that sways and turns bright when you come near
    const sway = Math.sin(t * 0.03) * 2, glow = 0.35 + mood * 0.5 + Math.sin(t * 0.06) * 0.1;
    for (let j = 0; j < 9; j++) s.R(-1 + Math.sin(j * 0.5) * 2 + sway * j / 9, -j * 3, 3, 4, j % 2 ? '#bcdcf6' : '#e4f2fd');
    for (const [dx, dy, fl] of [[-7, -8, -1], [6, -13, 1], [-6, -18, -1]]) { s.oval(dx + sway * 0.3, dy, 5, 2, '#d0e8fa'); s.R(dx + sway * 0.3 + fl * 3, dy - 2, 2, 2, '#ffffff'); }
    s.oval(2 + sway, -34, 9 + mood * 3, 9 + mood * 3, `rgba(180,225,255,${glow})`); s.oval(2 + sway, -34, 7, 7, '#7cb4e8'); s.oval(2 + sway, -35, 5, 5, mood > 0.5 ? '#ffffff' : '#d8f0ff'); s.R(0 + sway, -37, 3, 3, '#ffffff');
    const look = mood > 0.5 ? 1 : 0; s.R(-1 + sway + look, -34, 2, 2, '#18284c'); s.R(5 + sway + look, -34, 2, 2, '#18284c');
  } else if (k === 16) { // HALOWORM: now huge, nearly a dragon: a long chain of pastel rings with dark outlines, a horned head with one big eye, small paddle fins and a gold halo
    const N = 12, S = 1.6, bob = Math.sin(t * 0.04) * 3, wig = t * 0.05;
    const seg = j => { const r = (3.6 + Math.sin((j + 0.5) / N * Math.PI) * 2.8) * S * 0.62; return { x: f * (-(N - 1) * 3.4 * S + j * 6.8 * S) + Math.sin(wig - j * 0.7) * 3, y: -r * 0.55 + Math.abs(Math.sin(wig - j * 0.7)) * 1.2, r }; }; // it lies on the ground and slithers, no floating
    for (let j = 0; j < N; j++) {
      const p = seg(j), blue = j % 2 === 0;
      if (j > 1 && j < N - 1 && j % 2) { s.R(p.x - 2, p.y + p.r * 0.7, 2, 5, '#4a5a9c'); s.R(p.x + 1, p.y + p.r * 0.7, 2, 5, '#4a5a9c'); } // paddle fins under every other ring
      s.oval(p.x, p.y, p.r + 1, p.r * 0.85 + 1, blue ? '#4a5a9c' : '#6a50a0'); // the dark outline
      s.puff(p.x, p.y, p.r, blue ? '#a8d0f0' : '#d4c8f4', blue ? '#d8ecfc' : '#ece4fc', '#ffffff');
      if (j < N - 1 && j % 3 === 1) s.R(p.x - 1, p.y - p.r - 2, 2, 3, '#4a5a9c'); // a ridge of small spikes down the back
    }
    const h = seg(N - 1), hx = h.x + f * 3 * S * 0.6, hy = h.y;
    s.oval(hx + f * 4, hy + 2, 6 * S * 0.62 + 1, 3 * S * 0.62 + 1, '#4a5a9c'); s.oval(hx + f * 4, hy + 2, 6 * S * 0.62, 3 * S * 0.62, '#a8d0f0'); // the snout
    s.oval(hx + f * 2, hy - 2, 3.6, 3.6, '#4a5a9c'); s.oval(hx + f * 2, hy - 2, 2.8, 2.8, '#ffffff'); s.R(hx + f * 2 - 0.5, hy - 2.2, 1.8, 1.8, '#18284c'); // one big eye
    for (const [dx, tilt] of [[-2, -1], [3, 1]]) for (let n = 0; n < 6; n++) { s.R(hx + f * (dx + tilt * n * 1.1) - 1, hy - 8 - n * 3, 3, 3.4, '#4a5a9c'); s.R(hx + f * (dx + tilt * n * 1.1), hy - 8 - n * 3, 1.5, 3, n > 3 ? '#fff2c8' : '#d4c8f4'); } // two long antlers, gold at the tips
    s.oval(hx, hy - 30 + Math.sin(t * 0.07) * 1.5, 13, 3.2, '#a88a30'); s.oval(hx, hy - 30 + Math.sin(t * 0.07) * 1.5, 11.6, 2.4, '#fff2c8'); // the halo, with a dark rim
    for (let j = 0; j < 5; j++) s.R(seg(0).x - f * (4 + j * 3), seg(0).y + Math.sin(wig + j) * 3 - j, 2.4, 2, `rgba(255,248,214,${0.85 - j * 0.16})`); // sparkle trail
  } else if (k === 17) { // HYMNSTACK: seven glowing discs stacked in falling sizes, each with a rune; the top disc is a face with one upright eye
    const cols = ['#c8e0fa', '#dcd0f6', '#fcdce8', '#fff4cc', '#d0ecdc', '#c8e0fa', '#dcd0f6'], hum = Math.sin(t * 0.05);
    for (let j = 0; j < 7; j++) {
      const y = -3 - j * 5.6 + Math.sin(t * 0.04 + j * 0.8) * (0.4 + mood * 1.2), rx = 11 - j * 0.9 + (mood > 0.5 ? Math.sin(t * 0.2 + j) * 0.6 : 0);
      s.oval(0, y, rx + 1, 3.6, '#4a5a9c'); s.oval(0, y, rx, 3, cols[j]); s.oval(-rx * 0.35, y - 1, rx * 0.5, 0.9, '#ffffff');
      for (let r = -2; r <= 2; r += 2) if ((r + j) % 3) s.R(r * 2.6, y - 0.3, 1, 1.8, mood > 0.5 && (t >> 3) % 7 === j ? '#d89a2c' : '#8090c8');
      if (j < 6) s.R(-1.6, y - 5.8, 3.2, 2.6, '#a8b8e8');
    }
    s.oval(0, -44, 7.4, 6.6, '#4a5a9c'); s.oval(0, -44, 6.4, 5.6, '#f4f8ff'); s.oval(0, -44.6, 2.8, 4.4, '#ffffff'); s.oval(0, -44.2, 1.6, 3, '#3a3a78'); s.oval(-0.4, -46, 0.7, 1, '#ffffff');
    for (const sd of [-1, 1]) for (let n = 0; n < 4; n++) s.R(sd * (9 + n * 2.6), -41 + Math.sin(t * 0.06 + n) * 1.5, 2, 1.4, '#fff2c8');
    s.oval(0, -53, 6.4, 1.8, '#b8943c'); s.oval(0, -53, 5.2, 1.2, '#fff4cc'); // the halo  } else if (k === 18) { // PALEMOTES: sixty tiny ones in a ring round a leader
    for (let n = 0; n < 36; n++) {
      const a = t * 0.03 + n * 0.1745, wob = Math.sin(t * 0.07 + n) * 3, rr = 16 + (n % 3) * 3 + wob;
      s.R(Math.cos(a) * rr * 1.3 - 1, -18 + Math.sin(a) * rr * 0.55, 2, 2, n % 4 ? '#bfe4fa' : '#ffffff');
    }
    s.oval(0, -18, 4, 3, '#7cb4e8'); s.R(-1, -19, 2, 2, '#ffffff');
  } else if (k === 19) { // KNOTSPIRIT: a trefoil knot of pastel ribbon with one eye in the middle, a star at each loop tip, slowly turning
    const turn = t * 0.012, K = 54, pts = [];
    for (let j = 0; j < K; j++) { const u = j / K * Math.PI * 2, x = Math.sin(u) + 2 * Math.sin(2 * u), y = Math.cos(u) - 2 * Math.cos(2 * u), c = Math.cos(turn), sn = Math.sin(turn); pts.push([(x * c - y * sn * 0.3) * 4.6, -11 + (y * c + x * sn * 0.3) * 3.3, j]); }
    for (const [x, y] of pts) s.oval(x, y, 2.5, 2.5, '#5a68a8'); // every outline first, so the ribbon reads as one band
    for (const [x, y, j] of pts) s.oval(x, y, 1.7, 1.7, (j >> 1) % 3 === 0 ? '#fcdce8' : (j >> 1) % 3 === 1 ? '#c8e0fa' : '#e4daf8');
    for (const [x, y, j] of pts) if (j % 6 === 0) s.R(x - 0.6, y - 0.8, 1.2, 1.2, '#ffffff');
    s.oval(0, -11, 4.8, 4.6, '#5a68a8'); s.oval(0, -11, 3.8, 3.6, '#f4f8ff'); s.oval(mood * 0.8, -10.6, 2.2, 2.6, '#3a3a78'); s.oval(-0.4 + mood * 0.8, -11.8, 0.7, 0.9, '#ffffff');
    for (let k2 = 0; k2 < 3; k2++) { const ang = k2 * 2.094 - 1.57 + turn, sx = Math.cos(ang) * 22, sy = -11 + Math.sin(ang) * 14; s.oval(sx, sy, 1.2, 3, '#b8943c'); s.oval(sx, sy, 3, 1.2, '#b8943c'); s.oval(sx, sy, 0.9, 0.9, '#fff4cc'); }
    s.oval(0, -29, 6, 1.7, '#b8943c'); s.oval(0, -29, 4.8, 1.1, '#fff4cc'); // a small halo
  }
}

export const drawCloudLife = (ctx, x, y, k, t, flip) => cloudLife(ctx, x, y, k, t, flip); // (for the sprite sheet in tests)

/** A gas vent in the ground: a ring of cracked rock, bubbling before it goes and a tall pale column when it does. */
function vent(ctx, x, y, st, t, i) {
  const s = pen(ctx, x, y);
  s.oval(0, 2, 40, 14, 'rgba(40,20,60,0.3)'); s.oval(0, 0, 36, 12, '#6c5470'); s.oval(0, -1, 28, 9, '#4a3450'); s.oval(0, -1, 20, 6, st.rest ? '#2c1c34' : '#8a60a8');
  for (let a = 0; a < 7; a++) { const ang = a * 0.9 + i; s.R(Math.cos(ang) * 34 - 2, Math.sin(ang) * 11 - 2, 5, 3, '#8a7890'); }
  if (st.warn) { // it rumbles and bubbles
    const shake = Math.round(Math.sin(t * 0.9) * (1 + st.u * 2));
    for (let n = 0; n < 4; n++) { const up = ((t * 0.6 + n * 11) % 30) * (0.6 + st.u), r = 3 + st.u * 3; s.puff(shake + (n - 1.5) * 7, -4 - up, r, '#a090c0', '#d8c8ec', '#ffffff'); }
  } else if (st.erupting) { // a tall column of pale gas
    const rise = Math.min(1, st.u * 5), fade = st.u > 0.7 ? 1 - (st.u - 0.7) / 0.3 : 1, top = 340 * rise;
    for (let h = 0; h < top; h += 14) {
      const w = 12 + h * 0.07 + Math.sin(t * 0.4 + h * 0.1) * 2, a = (0.85 - h / 500) * fade;
      s.oval(Math.sin(t * 0.2 + h * 0.05) * 3, -h - 6, w, 10, `rgba(236,226,255,${Math.max(0.05, a)})`);
      s.oval(0, -h - 6, w * 0.55, 6, `rgba(255,255,255,${Math.max(0.05, a)})`);
    }
    s.oval(0, -2, 44 + st.u * 30, 12 + st.u * 6, `rgba(255,255,255,${0.35 * fade})`); // a ring of gas along the ground
  }
}
function cloudwingOld(ctx, x, y, t, flip, flying, part = 'all') {
  const s0 = pen(ctx, x, y), f = flip ? -1 : 1, SC = 0.72; // the Cloudwing is drawn a bit smaller than it was
  const s = { R: (a, b, w, h, c) => s0.R(a * SC, b * SC, w * SC, h * SC, c), oval: (a, b, rx, ry, c) => s0.oval(a * SC, b * SC, rx * SC, ry * SC, c), puff: (a, b, r, d, m, l) => s0.puff(a * SC, b * SC, r * SC, d, m, l) };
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
    for (const [dx, dy, r] of [[6, -1, 4.4], [10, -4, 3.6], [3, 2, 4], [-2, 3, 3.4]]) P(dx, dy + lift + Math.sin(t * 0.06 + dx) * 0.5, r); // a scalloped cloud chest
    O(-7, -3 + lift, 3.4, 5.2, '#2c5ca0'); for (const yy of [-6, -3, 0]) R(-10, yy + lift, 5, 1, '#a8dcff'); // banded flank
  }
  if (part !== 'back') {
    for (let j = 0; j < 14; j++) { const nx = 8 + Math.sin(j / 14 * 2.1) * 6, ny = -7 + lift - j; R(nx - 2, ny, 5, 1, '#3c78c0'); R(nx - 1, ny, 3, 1, j % 6 === 0 ? '#a8dcff' : '#6cb0ec'); }
    const hy = -23 + lift, hx = 15;
    O(hx, hy, 5.5, 4.5, '#3c78c0'); O(hx - 0.5, hy - 0.5, 4.5, 3.5, '#7cbcf4');
    R(hx + 5, hy, 4, 2, '#f0f4ff'); R(hx + 8, hy + 1, 2, 1, '#c8d0e8');
    R(hx + 1, hy - 2, 2, 3, '#14203c'); R(hx + 1, hy - 2, 1, 1, '#ffffff'); R(hx - 1, hy + 1, 2, 1, '#ff9cb4');
    for (const [off, len] of [[0, 17], [3, 12]]) for (let j = 0; j < len; j++) R(hx - 3 - j, hy - 3 - off + Math.sin(j * 0.35 + t * 0.08 + off) * 2.2 - Math.min(j, 6) * 0.5, 3, j < len - 4 ? 2 : 1, j > len - 5 ? '#ffffff' : '#a8dcff');
    for (const [dx, dy] of [[-1, -5], [1, -6], [3, -5.5]]) R(hx + dx - 1, hy + dy - 3 + Math.sin(t * 0.1 + dx) * 0.8, 1.6, 3.4, dx === 1 ? '#ffffff' : '#a8dcff'); // a feathered crest
    wing(true);
  }
}

/** The seven that only live out in the far chains. */
function farFlier(ctx, x, y, k, t, flip) {
  const s = pen(ctx, x, y), f = flip ? -1 : 1, beat = Math.sin(t * 0.13 + k * 2), up = -30 - Math.round(Math.sin(t * 0.035 + k) * 4);
  const R = (dx, dy, w, h, c) => s.R(f > 0 ? dx : -dx - w + 1, dy + up, w, h, c), O = (dx, dy, rx, ry, c) => s.oval(f * dx, dy + up, rx, ry, c), P = (dx, dy, r, a, b, c) => s.puff(f * dx, dy + up, r, a, b, c);
  s.oval(0, 8, 14, 4, 'rgba(30,20,50,0.22)');
  if (k === 5) { // SEEDWHALE: huge, with trees on its back
    O(0, 0, 36, 16, '#3c5c84'); O(-3, -2, 32, 12, '#5c88b0'); O(6, 7, 26, 7, '#d8e0e8');
    for (let j = 0; j < 5; j++) R(10 + j * 5, 8, 2, 7 - j, '#a8bccc');
    for (let j = 0; j < 14; j++) R(-34 - j, -2 - j * 0.3 + beat * j * 0.4, 3, 3, '#3c5c84');
    for (let j = 0; j < 12; j++) { R(-47, -8 + beat * 5 + j - 4, 4 + (j % 3), 1, '#5c88b0'); }
    R(22, -3, 4, 4, '#101828'); R(23, -3, 2, 2, '#ffffff');
    for (let j = 0; j < 16; j++) R(-2 + j * 1.2, 11 + beat * 4 + j * 0.7, 6, 2, '#3c5c84');
    for (const [dx, h] of [[-18, 9], [-6, 15], [7, 10]]) { R(dx, -13 - h, 3, h, '#c8a888'); P(dx + 1, -15 - h, 6, '#2c7c50', '#50b870', '#a8f0a0'); }
  } else if (k === 6) { // THUNDERBEAK
    for (const side of [-1, 1]) for (let j = 0; j < 26; j++) R(side * j - (side < 0 ? 3 : 0) - 4, -4 - beat * j * 0.55 + (j % 5 === 4 ? 4 : 0), 4, 8 - j * 0.22, j % 5 === 4 ? '#f8e060' : side < 0 ? '#2c2450' : '#4c3c80');
    O(0, 0, 10, 8, '#4c3c80'); O(2, 3, 7, 4, '#a890d0');
    P(11, -8, 7, '#2c2450', '#5c4898', '#9c80d0');
    for (let j = 0; j < 17; j++) R(16 + j, -9 + j * 0.25, 1, 6 - j * 0.3, j > 12 ? '#e08820' : '#ffc040');
    R(13, -11, 3, 3, '#ffffa0'); R(14, -10, 1, 1, '#000000');
    for (const [dx, dy] of [[6, -16], [2, -20], [5, -23], [0, -27], [-3, -30]]) R(dx, dy, 5, 4, '#f8e060');
    for (let j = 0; j < 14; j++) R(-9 - j, 3 + j * 0.5, 4, 2, j > 9 ? '#f8e060' : '#2c2450');
  } else if (k === 7) { // PINWHEEL
    for (let a = 0; a < 5; a++) for (let j = 5; j < 24; j++) { const g = a * 1.2566 + t * 0.05 + j * 0.055; O(Math.cos(g) * j, Math.sin(g) * j, Math.max(1, 5 - j * 0.17), Math.max(1, 5 - j * 0.17), j > 18 ? '#ffe0a0' : a % 2 ? '#f07c4c' : '#e0507c'); }
    P(0, 0, 9, '#a83c6c', '#f08c70', '#ffd0a8'); O(1, 0, 5, 5, '#ffffff'); O(2 + Math.sin(t * 0.03) * 1.5, 0, 2.5, 3, '#201030');
  } else if (k === 8) { // DUSTWINGS: a hundred little ones
    for (let n = 0; n < 46; n++) {
      const a = n * 2.4 + t * (0.02 + (n % 5) * 0.004), r = 6 + (n * 7) % 28, dx = Math.cos(a) * r * 1.4, dy = Math.sin(a * 1.3) * r * 0.8, w = Math.sin(t * 0.4 + n) > 0 ? 3 : 1;
      R(dx - w, dy - 1, w, 2, '#fff0b0'); R(dx + 2, dy - 1, w, 2, '#fff0b0'); R(dx, dy, 2, 2, n % 4 ? '#c88c30' : '#ff7050');
    }
  } else if (k === 9) { // SNAILOON
    for (let j = 0; j < 28; j++) R(-18 + j, 12 + Math.sin(j * 0.2 + t * 0.05) * 2, 3, 6 - Math.abs(j - 18) * 0.2, '#a8d878');
    P(-6, -8, 19, '#a84868', '#e8788c', '#ffc0c0');
    for (let a = 0; a < 17; a += 0.22) { const r = a; O(-6 + Math.cos(a) * r, -8 + Math.sin(a) * r * 0.85, 1.6, 1.6, '#7c3050'); }
    P(15, 8, 7, '#5c9850', '#8cc868', '#d0f0a0');
    for (const side of [0, 7]) { for (let j = 0; j < 11; j++) R(15 + side + j * 0.3, 2 - j + Math.sin(t * 0.08 + side), 2, 2, '#8cc868'); P(19 + side, -10, 3, '#183018', '#ffffff', '#ffffff'); R(20 + side, -11, 2, 2, '#101820'); }
  } else if (k === 10) { // GLASSFLY
    for (const [dx, side] of [[-6, -1], [4, -1], [-6, 1], [4, 1]]) for (let j = 0; j < 20; j++) R(dx - j * 0.5, side * (3 + j * (0.7 + beat * 0.35)), 8 - Math.abs(j - 10) * 0.6, 2, j % 6 ? 'rgba(200,255,250,0.5)' : 'rgba(255,255,255,0.9)');
    for (let i = 0; i < 9; i++) O(8 - i * 4.4, 0, 4.5 - i * 0.35, 4.5 - i * 0.35, 'rgba(150,230,255,0.65)');
    R(-3, -1, 3, 3, '#ff5070'); R(-13, 0, 3, 2, '#80c040'); R(-23, 0, 2, 2, '#80c040');
    P(14, -1, 6, 'rgba(80,160,200,0.9)', 'rgba(180,240,255,0.85)', '#ffffff'); R(15, -5, 4, 4, '#d03090'); R(16, -4, 2, 2, '#ffffff');
  } else { // TWIN KITE
    const ends = [[-26, Math.sin(t * 0.05) * 10], [26, -Math.sin(t * 0.05) * 10]];
    for (let j = 0; j <= 30; j++) R(ends[0][0] + j * 52 / 30, ends[0][1] + (ends[1][1] - ends[0][1]) * j / 30 + Math.sin(j / 30 * Math.PI) * 9, 2, 1, '#f8e8c8');
    ends.forEach(([ex, ey], n) => {
      const [a, b] = n ? ['#2c8c9c', '#70e0d8'] : ['#9c3c8c', '#f078c8'];
      for (let j = -11; j <= 11; j++) { const half = (11 - Math.abs(j)) * (0.85 + beat * 0.2 * (n ? 1 : -1)); R(ex - half, ey + j, half * 2 + 1, 1, j % 5 === 0 ? a : b); R(ex, ey + j, 1, 1, a); }
      R(ex + (n ? 2 : -5), ey - 3, 3, 3, '#ffffff'); R(ex + (n ? 3 : -4), ey - 2, 1, 2, '#000000');
    });
  }
}

// ---- the landmarks ----
function wonder(ctx, x, y, kind, t) {
  const s = pen(ctx, x, y), { R, oval: O, puff: P } = s, glow = 0.5 + 0.5 * Math.sin(t * 0.05);
  O(0, 2, 34, 8, 'rgba(30,20,50,0.28)');
  if (kind === 0) { // a ribcage and a skull
    for (let n = 0; n < 6; n++) { const dx = -34 + n * 12, h = 30 - Math.abs(n - 2.5) * 5; for (let a = 0; a <= 3.15; a += 0.07) R(dx + Math.cos(a) * 8, -Math.sin(a) * h, 3, 4, n % 2 ? '#e8dcc0' : '#d0c0a0'); }
    P(42, -10, 11, '#a89878', '#e8dcc0', '#fff8e0'); R(40, -13, 5, 6, '#302028'); R(50, -7, 10, 4, '#e8dcc0');
  } else if (kind === 1) { // crystals
    for (const [dx, h, w] of [[-18, 30, 9], [0, 62, 14], [17, 38, 10], [29, 18, 7]]) for (let j = 0; j < h; j++) { const half = j > h - w ? (h - j) / 2 : w / 2; R(dx - half, -j, half, 1, '#6ce0e8'); R(dx, -j, half, 1, '#3c8cc8'); R(dx - half, -j, 2, 1, '#e0ffff'); }
    O(0, -34, 30, 30, `rgba(140,255,255,${0.08 + glow * 0.1})`);
  } else if (kind === 2) { // a pool
    O(0, -4, 44, 18, '#b8a890'); O(0, -5, 38, 14, '#3c8cd0'); O(-6, -8, 24, 7, '#70c0f0');
    for (let n = 0; n < 3; n++) { const k = (t * 0.012 + n / 3) % 1; O(14 - n * 12, -4 + n * 2, 3 + k * 9, 1 + k * 3, `rgba(230,250,255,${0.7 - k * 0.7})`); }
    for (const dx of [-42, 40]) for (let j = 0; j < 16; j++) R(dx + Math.sin(j * 0.3), -4 - j, 2, 1, '#50a860');
  } else if (kind === 3) { // eggs in a nest
    O(0, -4, 36, 13, '#6c4830'); O(0, -7, 30, 8, '#9c7048');
    for (const [dx, dy, c] of [[-14, -15, '#a8d8f0'], [12, -14, '#f0e0b0'], [-1, -20, '#e0b8e8']]) { O(dx, dy, 9, 12, '#706080'); O(dx - 1, dy - 1, 8, 11, c); O(dx - 4, dy - 5, 3, 4, '#ffffff'); R(dx + 2, dy + 2, 3, 3, '#907890'); }
    for (let n = 0; n < 16; n++) R(-34 + n * 4.5, -4 + (n * 7) % 9, 8, 2, n % 2 ? '#c09860' : '#503420');
  } else if (kind === 4) { // the old tree
    for (let j = 0; j < 46; j++) { const w = 18 - Math.min(j, 20) * 0.45; R(-w / 2 + Math.sin(j * 0.12) * 4, -j, w, 1, j % 7 < 2 ? '#7c5c50' : '#a88470'); }
    for (const dx of [-16, -10, 8, 15]) R(dx, -4, 7, 4, '#a88470');
    for (const [dx, dy, r] of [[-28, -48, 17], [28, -50, 16], [-10, -68, 21], [17, -70, 17], [2, -50, 19]]) P(dx, dy, r, '#2c6454', '#459c70', '#9ce0a0');
    R(-3, -22, 7, 10, '#2c1c20'); R(-1, -19, 2, 2, '#ffe070'); R(2, -19, 2, 2, '#ffe070');
  } else if (kind === 5) { // an arch of rock
    for (let a = 0; a <= 3.15; a += 0.05) { P(Math.cos(a) * 30, -Math.sin(a) * 46, 8, '#7c5c6c', '#b08c94', '#d8bcb8'); }
    for (const dx of [-30, 30]) P(dx, -3, 11, '#7c5c6c', '#b08c94', '#d8bcb8');
  } else if (kind === 6) { // a spout of gas
    O(0, -4, 26, 11, '#8c7468'); O(0, -8, 16, 6, '#b09880'); O(0, -9, 9, 3, '#2c1c28');
    for (let n = 0; n < 7; n++) { const k = (t * 0.009 + n / 7) % 1; O(Math.sin(k * 7 + n) * 8, -12 - k * 70, 4 + k * 12, 4 + k * 9, `rgba(240,255,220,${0.65 - k * 0.65})`); }
  } else if (kind === 7) { // one enormous feather, stuck in the ground
    for (let j = 0; j < 70; j++) { const bend = j * j / 260, half = j < 10 ? 0 : Math.sin((j - 10) / 60 * Math.PI) * 15; R(bend - half, -j - (j % 6 < 3 ? 0 : 2), half, 2, j % 12 < 6 ? '#6cb0ec' : '#a8dcff'); R(bend, -j, half * 0.8, 2, j % 12 < 6 ? '#4c8cd0' : '#8cc4f0'); R(bend - 1, -j, 2, 1, '#ffffff'); }
  } else if (kind === 8) { // glowing fungus
    for (const [dx, h, r] of [[-22, 20, 13], [3, 40, 19], [26, 14, 10]]) { R(dx - 3, -h, 7, h, '#e8d8c8'); O(dx, -h, r * 1.8, r * 1.4, `rgba(120,255,220,${0.07 + glow * 0.12})`); O(dx, -h, r, r * 0.6, '#2c8c94'); O(dx, -h - 3, r * 0.85, r * 0.45, '#5ce0c8'); for (const q of [-0.5, 0.1, 0.55]) R(dx + q * r, -h - 5, 3, 3, '#e0fff0'); }
  } else if (kind === 9) { // a fallen stone
    O(0, -2, 38, 12, '#5c4444'); O(0, -4, 28, 8, '#3c2c34');
    P(0, -17, 20, '#1c1830', '#3c3860', '#7c74a8');
    for (const [dx, dy] of [[-8, -22], [6, -12], [10, -25], [-3, -9]]) R(dx, dy, 4, 3, `rgba(150,240,255,${0.5 + glow * 0.5})`);
  } else if (kind === 10) { // a very large flower
    for (let j = 0; j < 30; j++) R(Math.sin(j * 0.15) * 3 - 2, -j, 4, 1, '#5ca860');
    for (const side of [-1, 1]) O(side * 13, -8, 12, 4, '#6cc070');
    for (let a = 0; a < 8; a++) { const g = a * 0.785 + Math.sin(t * 0.02) * 0.15; P(Math.cos(g) * 19, -42 + Math.sin(g) * 14, 10, '#c06ca8', '#ffa8d4', '#ffe0f0'); }
    P(0, -42, 11, '#c89030', '#ffd860', '#fff8b8');
  } else { // glass left by lightning
    const fork = (dx, dy, len, lean, w) => { for (let j = 0; j < len; j++) { R(dx + j * lean + Math.sin(j * 0.7) * 2, dy - j, w, 2, '#b8f0ff'); R(dx + j * lean + Math.sin(j * 0.7) * 2, dy - j, 1, 2, '#ffffff'); } };
    fork(-2, 0, 34, 0, 7); fork(-2, -30, 30, -0.75, 4); fork(1, -34, 36, 0.55, 4); fork(10, -52, 16, -0.4, 3);
    if (t % 90 < 8) O(0, -38, 38, 42, 'rgba(255,255,200,0.3)');
  }
}

let watcher = null; // whoever the screen is following, for the little map
export function standingStorm(g, ws, cx, cy, clock, viewer) {
  if (Works.below(cy)) return standingWorks(g, ws, cx, cy, clock);
  watcher = viewer;
  const ctx = g.ctx, out = [], seen = (x, y) => x > cx - 200 && x < cx + W + 200 && y > cy - 100 && y < cy + H + 260;
  if (cy < Aero.SKYLINE) out.push(...standingFight(g, ws, cx, cy, clock)); // the story's people, up in the city
  for (let i = 0; i < ISLES.length; i++) {
    const [x, y, rx, ry] = ISLES[i];
    if (x + rx < cx - 200 || x - rx > cx + W + 200 || y + ry < cy - 100 || y - ry > cy + H + 260) continue;
    for (const p of plantsOf(i)) if (seen(p.x, p.y) && Math.hypot(p.x - Aero.DOCK.x, p.y - Aero.DOCK.y) > 240) out.push({ id: `plant${p.x},${p.y}`, y: p.y, draw: () => plant(ctx, p.x - cx, p.y - cy - (CLOUD.has(i) ? CLOUD_H : 0), p, clock) });
  }
  WONDERS.forEach((w, i) => {
    if (!seen(w.x, w.y)) return;
    const hi = w.cloud ? CLOUD_H : 0;
    out.push({ id: `wonder${i}`, y: w.y, draw: () => { wonder(ctx, w.x - cx, w.y - cy - hi, w.kind, clock); if (!ws.found?.includes(i)) g.label(WONDER_KINDS[w.kind][0], w.x - cx, w.y - cy - hi + 18, 1, '#fff0b0'); } });
  });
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
  const GLOW = [[255, 160, 210], [255, 190, 70], [150, 220, 255], [200, 255, 200]];
  SNODES.forEach((n, i) => {
    if (ws.got?.[i] || !seen(n.x, n.y)) return;
    out.push({ id: `sample${i}`, y: n.y, draw: () => {
      const hi = n.cloud ? CLOUD_H : 0, s = pen(ctx, n.x - cx, n.y - cy - hi), [r, gr, b] = GLOW[n.kind], pulse = 0.5 + Math.sin(clock * 0.06 + i) * 0.5;
      s.oval(0, 1, 9, 3, 'rgba(30,20,50,0.3)');
      s.R(-3, -9, 6, 9, `rgb(${r * 0.6 | 0},${gr * 0.6 | 0},${b * 0.6 | 0})`);
      s.R(-2, -12, 4, 4, `rgb(${r},${gr},${b})`);
      s.R(-1, -14 - Math.round(pulse * 2), 2, 2, '#ffffff');
      g.label(SAMPLE_NAMES[n.kind], n.x - cx, n.y - cy - hi + 12, 1, `rgb(${r},${gr},${b})`);
    } });
  });
  GEYSERS.forEach((v, i) => {
    if (!seen(v.x, v.y - 360)) return;
    out.push({ id: `vent${i}`, y: v.y, draw: () => vent(ctx, v.x - cx, v.y - cy, geyser(i, clock), clock, i) });
  });
  FLIERS.forEach(([kind], k) => {
    const f = flierAt(k, clock, ws), mood = ws.cl?.[k]?.mood ?? 0;
    const hi = kind >= 12 && kind < 20 ? CLOUD_H : 0;
    if (seen(f.x, f.y)) out.push({ id: `flier${k}`, y: f.y + 60, draw: () => { flier(ctx, f.x - cx, f.y - cy - hi, kind, clock, !f.flip, mood); if (!ws.seen[kind]) g.label(SPECIES[kind][0], f.x - cx, f.y - cy - hi + 14, 1, '#fff0b0'); } });
  });
  if (!MOUNTS_ON) { /* riding is switched off */ } else if (!ws.tamed) {
    if (seen(ROOST.x, ROOST.y)) out.push({ id: 'roost', y: ROOST.y, draw: () => {
      const s = pen(ctx, ROOST.x - cx, ROOST.y - cy);
      s.oval(0, 1, 26, 9, '#7a5844'); s.oval(0, -1, 22, 6, '#a88060'); s.oval(0, -1, 16, 4, '#e8d8c0');
      cloudwing(ctx, ROOST.x - cx, ROOST.y - cy - 4, clock, true, false);
      g.label('CLOUDWING', ROOST.x - cx, ROOST.y - cy + 40, 1, '#d0e8ff');
    } });
    if (DRAGON_READY && seen(DROOST.x, DROOST.y)) out.push({ id: 'droost', y: DROOST.y, draw: () => {
      const s = pen(ctx, DROOST.x - cx, DROOST.y - cy);
      s.oval(0, 1, 30, 10, '#7a5844'); s.oval(0, -1, 25, 7, '#a88060'); s.oval(0, -1, 18, 4, '#e8d8c0');
      paradeDragon(ctx, DROOST.x - cx - 40, DROOST.y - cy - 36, clock, false, false);
      g.label('PARADE DRAGON', DROOST.x - cx, DROOST.y - cy + 40, 1, '#ffd0e8');
    } });
  } else {
    if (!viewer?.sky && seen(ws.bird.x, ws.bird.y)) out.push({ id: 'mybird', y: ws.bird.y, draw: () => ws.mount === 'dragon' ? paradeDragon(ctx, ws.bird.x - cx - 30, ws.bird.y - cy - 24 - (ws.bird.up ?? 0), clock, ws.bird.flip, !!ws.bird.up) : cloudwing(ctx, ws.bird.x - cx, ws.bird.y - cy - (ws.bird.up ?? 0), clock, ws.bird.flip, !!ws.bird.up) });
    if (ws.lost && !ws.regained && Works.grow(ws).step >= Works.STEPS.length - 1) { // it has calmed down and is waiting by its perch
      const at = ws.lost === 'bird' ? ROOST : DROOST;
      if (seen(at.x, at.y)) out.push({ id: 'lostmount', y: at.y, draw: () => { if (ws.lost === 'bird') cloudwing(ctx, at.x - cx, at.y - cy - 4, clock, true, false); else paradeDragon(ctx, at.x - cx - 40, at.y - cy - 36, clock, false, false); g.label(ws.lost === 'bird' ? 'CLOUDWING' : 'PARADE DRAGON', at.x - cx, at.y - cy + 40, 1, '#ffe8b0'); } });
    }
  }
  out.push(...mytochorpsis(g, cx, cy, W, H, clock, viewer));
  out.push(...standingCity(g, ws, cx, cy, clock, viewer));
  return out;
}

// ---- the map (M): the whole sky on one sheet, in chunky 3-dot pixels ----
const CELL = 3, MY = 20;
// only the part of the sky that has islands in it, with some cloud round the edge
const VX0 = Math.max(0, Math.min(...ISLES.map(i => i[0] - i[2])) - 1500), VX1 = Math.min(MW, Math.max(...ISLES.map(i => i[0] + i[2])) + 1500);
const VY0 = Math.max(0, Math.min(...ISLES.map(i => i[1] - i[3])) - 1700), VY1 = Math.min(MH, Math.max(...ISLES.map(i => i[1] + i[3])) + 2200);
const SC = Math.min(744 / (VX1 - VX0), 560 / (VY1 - VY0));
const MAPW = Math.floor((VX1 - VX0) * SC / CELL) * CELL, MAPH = Math.floor((VY1 - VY0) * SC / CELL) * CELL, MX = Math.round((W - MAPW) / 2);
let open = false, chart = null;
const GOLD = [[255, 160, 210], [255, 190, 70], [150, 220, 255], [200, 255, 200]];
function picture() {
  if (chart) return chart;
  const w = Math.round(MAPW / CELL), h = Math.round(MAPH / CELL);
  chart = canvas(w, h);
  const m = chart.getContext('2d'), img = m.createImageData(w, h), sx = (VX1 - VX0) / w, sy = (VY1 - VY0) / h;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = VX0 + (i + 0.5) * sx, y = VY0 + (j + 0.5) * sy;
    let c;
    const here = isleAt(x, y);
    if (here >= 0) {
      const look = LOOKS[ISLES[here][4]], inner = isleAt(x, y, 320) >= 0, n = fbm(i, j, 5, 11) - 0.5, grain = hash(i, j, 3);
      if (CLOUD.has(here)) c = (isleAt(x, y, 100) < 0 ? [196, 198, 234] : [238, 238, 252]).map(v => v * (1 + n * 0.12));
      else if (inner && ISLES[here][4] === 2) c = (i + j) % 7 ? [190, 228, 246] : [226, 246, 255]; // clear glass
      else if (inner && ISLES[here][4] === 1) c = marshWet(x, y) ? [110, 184, 220] : [104, 164, 108]; // the marsh: water and banks
      else if (inner) { const gcol = GRASS[look]; c = gcol.map(v => v * (1 + n * 0.45) + (grain > 0.93 ? 22 : grain < 0.05 ? -16 : 0)); }
      else { const b = BARE[look]; c = b.map(v => v * (0.82 + n * 0.3)); }
      if (!CLOUD.has(here) && isleAt(x, y, 120) < 0) c = c.map(v => v * 0.62); // the very edge of the cliff
    } else if ((isleAt(x, y - 560) >= 0 && !CLOUD.has(isleAt(x, y - 560))) || (isleAt(x + 120, y - 980) >= 0 && !CLOUD.has(isleAt(x + 120, y - 980)))) {
      c = [74, 54, 76].map(v => v * (0.8 + hash(i, j, 7) * 0.4)); // the torn rock that hangs underneath
    } else {
      const k = j / h, cloud = fbm(i * 0.9, j * 0.9, 11, 29), puff = cloud > 0.62 ? (cloud - 0.62) * 260 : 0;
      c = [34 + k * 34 + puff * 0.8, 22 + k * 16 + puff * 0.6, 62 + k * 22 + puff * 0.9];
    }
    const o = (j * w + i) * 4;
    img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
  }
  m.putImageData(img, 0, 0);
  m.strokeStyle = '#a07040'; m.lineWidth = 1.2; // bridges
  for (const [p, q] of BRIDGES) { m.beginPath(); m.moveTo((ISLES[p][0] - VX0) / sx, (ISLES[p][1] - VY0) / sy); m.lineTo((ISLES[q][0] - VX0) / sx, (ISLES[q][1] - VY0) / sy); m.stroke(); }
  return chart;
}

export const stormMapUp = () => open;
export function inputStorm({ input, busy }) {
  if (!busy && input.pressed.has('m')) open = !open;
  else if (input.pressed.has('escape')) open = false;
}

export function hudStorm(g, ws) {
  const v = last.viewer;
  if (v && !open) {
    if (hudWorks(g, ws, v, clockTick)) return; // a cutscene has the screen
    if (!Works.below(v.y)) cityHud(g, ws, v, clockTick);
  }
  if (!open || !v) return;
  if (Works.below(v.y)) return worksMap(g, ws, v);
  if (v.y < Aero.SKYLINE) return cityMap(g, Aero.roomAt(v.x, v.y) ? { ...v, x: Aero.ROOMS[Aero.roomAt(v.x, v.y).k].door?.x ?? Aero.FALL.x, y: Aero.ROOMS[Aero.roomAt(v.x, v.y).k].door?.y ?? Aero.FALL.y } : v, ws);
  g.color(12, 8, 24, 244);
  g.fill(MX - 8, 4, MAPW + 16, MAPH + 50);
  const ctx = g.ctx, was = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(picture(), MX, MY + 14, MAPW, MAPH);
  ctx.imageSmoothingEnabled = was;
  const at = (x, y) => [Math.round(MX + (x - VX0) * SC), Math.round(MY + 14 + (y - VY0) * SC)];
  const dot = (x, y, col, r = 1) => { const [px, py] = at(x, y); g.color(18, 10, 26); g.fill(px - r - 1, py - r - 1, r * 2 + 3, r * 2 + 3); g.color(...col); g.fill(px - r, py - r, r * 2 + 1, r * 2 + 1); };
  g.label('STORMLOOM   (M CLOSES)', W / 2, MY - 12, 2, '#fff');
  CHAINS.forEach((name, c) => { // each chain is named over its islands
    const mine = ISLES.filter(i => i[4] === c), mx = mine.reduce((s, i) => s + i[0], 0) / mine.length, top = Math.min(...mine.map(i => i[1] - i[3]));
    const [px, py] = at(mx, top - 380);
    g.label(name, px, py, 1, ws.reached?.[c] ? '#ffe8a0' : '#b8a8d0');
  });
  BERRIES.forEach(([x, y], i) => { if (!ws.berry?.[i]) dot(x, y, [76, 140, 240]); });
  WONDERS.forEach((w, i) => { dot(w.x, w.y, ws.found?.includes(i) ? [150, 120, 60] : [255, 224, 110]); });
  SNODES.forEach((n, i) => { if (!ws.got?.[i]) dot(n.x, n.y, GOLD[n.kind], 0); });
  if (MOUNTS_ON) dot(ROOST.x, ROOST.y, [150, 210, 255], 2);
  dot(PAD.x, PAD.y, [255, 214, 90], 2);
  dot(Aero.DOCK.x, Aero.DOCK.y, [128, 255, 208], 2);
  g.label('SKY CITY CAR', at(Aero.DOCK.x, Aero.DOCK.y)[0], at(Aero.DOCK.x, Aero.DOCK.y)[1] - 14, 1, '#80ffd0');
  const [rx, ry] = at(PAD.x, PAD.y); g.label('ROCKET', rx, ry + 8, 1, '#ffd65a');
  if (MOUNTS_ON) { const [bx, by] = at(ROOST.x, ROOST.y); g.label('CLOUDWING', bx, by + 8, 1, '#bfe4ff'); }
  if (Math.floor(Date.now() / 350) % 2) { const [px, py] = at(v.x, v.y); g.color(255, 255, 255); g.fill(px - 3, py - 3, 7, 7); g.color(230, 60, 60); g.fill(px - 2, py - 2, 5, 5); }
  const key = [[[255, 224, 110], 'WONDER'], [[76, 140, 240], 'SKYBERRIES'], [[255, 190, 70], 'SAMPLES'], [[230, 60, 60], 'YOU']];
  key.forEach(([col, name], i) => { const x = MX + 12 + i * 130, y = MY + 14 + MAPH + 10; g.color(...col); g.fill(x, y, 6, 6); g.label(name, x + 12 + textWidthOf(name) / 2, y, 1, '#e8e0f4'); });
}
const textWidthOf = s => s.length * 6;
/** Up in the city, M shows the city: tube stops in yellow, things to do in pink, the great sights in white. */
function cityMap(g, v, ws) {
  const { picture, at } = cityChart(), k = 1, w = picture.width * k, h = picture.height * k, x = (W - w) / 2, y = 40;
  g.color(8, 48, 110, 246);
  g.fill(x - 14, 4, w + 28, h + 86);
  g.label('THE SKY CITY   (M CLOSES)', W / 2, 24, 2, '#ffffff');
  const ctx = g.ctx, was = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(picture, x, y, w, h);
  ctx.imageSmoothingEnabled = was;
  const spot = (wx, wy, col, r = 3) => { const [i, j] = at(wx, wy); g.color(10, 30, 70); g.fill(x + i * k - r - 2, y + j * k - r - 2, r * 2 + 4, r * 2 + 4); g.color(...col); g.fill(x + i * k - r, y + j * k - r, r * 2, r * 2); };
  for (const s of Aero.SPOTS) if (s.kind !== 'tube') spot(s.x, s.y, ws.done?.[s.id] ? [150, 150, 170] : [255, 96, 176], 2);
  for (const h of Works.HATCHES) spot(h.x, h.y, [40, 40, 60], 4);
  for (const s of Aero.STOPS) spot(s.x, s.y, [255, 214, 64], 4);
  for (const m of Aero.MARKS) spot(m.cx, m.cy, [255, 255, 255], 5);
  if (v.post) { const to = Aero.SPOTS[v.post.to]; spot(to.x, to.y, [255, 140, 40], 6); }
  spot(Aero.PORT.x, Aero.PORT.y, [96, 255, 200], 5);
  if (Math.floor(Date.now() / 350) % 2) spot(v.x, v.y, [230, 50, 50], 5);
  g.label(`STARS ${ws.stars ?? 0}    YELLOW: TUBE STOPS   PINK: THINGS TO DO   GREEN: BUBBLE CAR   BLACK: HATCHES`, W / 2, y + h + 18, 1, '#ffffff');
  g.label(Object.values(Aero.NAMES).slice(0, -1).join('  '), W / 2, y + h + 32, 1, '#a8e8ff');
}
export const ridingStorm = (ws, o) => !!o.sky || !!o.ride || !!o.hop;
/** The view is held by the far glass, or by the middle of the big wheel. */
export function cameraStorm(ws, o) {
  if (Works.inRing(o.x, o.y)) return { x: Works.RING.x, y: Works.RING.y + 10 }; // a fight in the ring holds still
  const room = !ws.works?.scene && o.y < Aero.SKYLINE && !o.ride && Aero.roomAt(o.x, o.y);
  if (room) return { x: room.x, y: room.y - 30 }; // indoors the view holds still too
  const scene = o.y < Aero.SKYLINE && !o.ride && ws.works?.scene;
  if (scene) { // a cutscene takes the view, gliding from shot to shot
    const steps = Works.SCENES[scene.id], spot = step => {
      if (!step || step.cam === 'player') return [o.x, o.y - 40];
      if (step.cam === 'hatch') { const h = Works.HATCHES[0]; return [h.x, h.y]; }
      return step.cam;
    };
    const [ax, ay] = spot(steps[scene.i - 1]), [bx, by] = spot(steps[scene.i]), k = Math.min(1, scene.t / 45), e = k * k * (3 - 2 * k);
    if (Works.below(ay) !== Works.below(by) || Math.hypot(bx - ax, by - ay) > 5000) return { x: bx, y: by }; // too far to glide: cut
    return { x: ax + (bx - ax) * e, y: ay + (by - ay) * e };
  }
  if (o.hop?.kind === 'wheel') return { x: o.hop.hx, y: o.hop.hy + (o.lift ?? 0) * 0.5 };
  if (!o.peek) return null;
  const u = Math.min(1, Math.min(o.peek.t, o.peek.n - o.peek.t) / 90), e = u * u * (3 - 2 * u);
  return { x: o.x + (o.peek.x - o.x) * e, y: o.y + (o.peek.y - 200 - o.y) * e };
}
const clockNow = () => performance.now() / 20;
const rides = new Map(); // per rider on a mount: the way it is facing (smoothed, any angle) and where it has been
/** Updates, once a frame, which way the mount faces: toward where the rider is moving, turning smoothly through every angle. */
function heading(o) {
  const id = o.id ?? 'me', r = rides.get(id) ?? { x: o.x, y: o.y, ang: o.face === 'left' ? Math.PI : 0, trail: [] };
  rides.set(id, r);
  const dx = o.x - r.x, dy = o.y - r.y, d = Math.hypot(dx, dy);
  if (d > 300) { r.trail = []; r.ang = o.face === 'left' ? Math.PI : 0; } // (it was somewhere else a moment ago)
  else if (d > 0.5) { let da = Math.atan2(dy, dx) - r.ang; da = Math.atan2(Math.sin(da), Math.cos(da)); r.ang += Math.max(-0.07, Math.min(0.07, da * 0.1)); } // (a limited turning rate, so it swings round like an animal)
  const last = r.trail[0];
  if (!last || Math.hypot(o.x - last[0], o.y - last[1]) >= 5) { r.trail.unshift([o.x, o.y]); if (r.trail.length > 80) r.trail.pop(); }
  r.x = o.x; r.y = o.y; r.moving = d > 0.5; r.roll = rollStep(r, r.ang);
  return r;
}
export function underStorm(g, o, x, y) {
  if (!o.sky) { rides.delete(o.id ?? 'me'); return; }
  g.ctx.fillStyle = 'rgba(30,20,50,0.2)';
  g.ctx.fillRect(Math.round(x - 40), Math.round(y + 52), 80, 12);
  const r = heading(o), lift = o.lift ?? 0;
  if (o.mnt === 'dragon') { const sx = x, sy = y + 8 - lift; dragonRide(g.ctx, sx, sy, r.trail.slice(0, 60).map(([tx, ty]) => [tx - o.x + sx, ty - o.y + sy]), r.ang, clockNow(), r.moving, r.hist); }
  else cloudwingTurned(g.ctx, x, y + 22 - lift, clockNow(), r.ang, true, 'back', r.roll);
}
const wade = new Map(); // per person: where they were, whether they stood in water, the splashes in the air, when they last made a sound
export function overStorm(g, o, x, y) {
  const ctx = g.ctx, id = o.id ?? 0, st = wade.get(id) ?? { wx: o.x, wy: o.y, wet: false, drops: [], beep: 0 }, now = performance.now();
  wade.set(id, st);
  const onGround = !o.layer && !o.sky && !o.launch, inM = onGround && inMarsh(o.x, o.y), moved = Math.hypot(o.x - st.wx, o.y - st.wy) > 0.5;
  const wet = inM ? marshWet(o.x, o.y) : 0, glass = onGround && onGlass(o.x, o.y);
  if (wet && (moved || !st.wet)) { // splash: drops thrown up round the feet
    for (let k = 0; k < (st.wet ? 1 : 9); k++) st.drops.push({ x: o.x + (Math.random() - 0.5) * 22, y: o.y + 24, vx: (Math.random() - 0.5) * 1.6, vy: -1.2 - Math.random() * 2.2, up: 0, life: 22 + Math.random() * 12 });
    if (now - st.beep > (st.wet ? 420 : 0)) { st.beep = now; sfx('splash', st.wet ? 28 : 42); }
  }
  if (glass && moved && now - st.beep > 300) { st.beep = now; sfx('glass', 34); }
  st.wet = !!wet; st.wx = o.x; st.wy = o.y;
  if (glass) { // your reflection in the glass, upside down under your feet
    ctx.save();
    ctx.globalAlpha = 0.3;
    ctx.beginPath(); ctx.rect(x - 40, y + 27, 80, 64); ctx.clip();
    ctx.translate(0, 2 * (y + 27)); ctx.scale(1, -1);
    drawCrewMember(ctx, o.outfit, x, y, 60, o.face ?? 'down', false, o.moving ? Math.trunc(clockNow() / 15) % 2 : 0);
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x - 12, y + 28, 24, 1); // the light on the glass where you stand
  }
  if (wet) { // the water comes up round your legs: it is the water itself, taken from the ground picture and rippled, so there is no box
    const t = clockNow(), line = y + (wet === 2 ? 5 : 12), pic = isle(MARSH), [ix, iy] = ISLES[MARSH], was = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    for (let r = 0; line + r < y + 36; r += 2) {
      const sway = Math.round(Math.sin(t * 0.1 + r * 0.55) * (1 + r / 14)), sx = pic.mx + (o.x - 19 - ix) / D, sy = pic.my + (o.y + (line - y) + r - iy) / D;
      ctx.drawImage(pic.image, sx, sy, 38 / D, 2 / D, x - 19 + sway, line + r, 38, 2);
    }
    ctx.imageSmoothingEnabled = was;
    ctx.fillStyle = wet === 2 ? 'rgba(52,120,176,0.34)' : 'rgba(96,176,214,0.28)'; // a little of its colour over the legs, fading in with depth
    for (let k = -15; k <= 15; k++) { const w = Math.round(Math.sin(t * 0.12 + k * 0.5) * 1.2); ctx.fillRect(x + k, line + w, 1, 22 - w); }
    for (let k = -15; k <= 15; k++) { const w = Math.round(Math.sin(t * 0.12 + k * 0.5) * 1.2); if ((k + Math.floor(t * 0.12)) % 5 === 0) { ctx.fillStyle = 'rgba(240,252,255,0.8)'; ctx.fillRect(x + k, line + w, 2, 1); } } // foam where it meets you
    ctx.strokeStyle = 'rgba(236,250,255,0.6)'; ctx.lineWidth = 1; // rings spreading from where you stand
    for (let r = 0; r < 2; r++) { const q = ((t * 0.03 + r * 0.5) % 1); ctx.beginPath(); ctx.ellipse(x, y + 29, 9 + q * 22, 3 + q * 7, 0, 0, 7); ctx.globalAlpha = (1 - q) * 0.9; ctx.stroke(); ctx.globalAlpha = 1; }
  }  const camX = o.x - x, camY = o.y - y;
  st.drops = st.drops.filter(p => p.life > 0);
  for (const p of st.drops) { // the splashes
    p.life--; p.x += p.vx; p.up += p.vy; p.vy += 0.16;
    const px = Math.round(p.x - camX), py = Math.round(p.y - camY + p.up);
    ctx.fillStyle = 'rgba(214,240,252,0.9)'; ctx.fillRect(px, py, 2, 2);
    ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(px, py, 1, 1);
  }  if (o.layer === 'float') { // the puff of gas that holds you up
    const s = pen(g.ctx, x, y - (o.lift ?? 0) - 46), sway = Math.round(Math.sin(clockNow() * 0.08) * 2);
    for (const side of [-1, 1]) for (let j = 0; j < 8; j++) s.R(side * (10 - j) + sway * j / 8, 2 + j * 3, 1, 3, 'rgba(255,255,255,0.55)');
    s.oval(sway, 0, 22, 11, 'rgba(180,200,240,0.55)'); s.oval(sway - 1, -2, 18, 8, 'rgba(236,244,255,0.75)'); s.oval(sway - 3, -4, 8, 3, 'rgba(255,255,255,0.9)');
  }
  if (o.sky && o.mnt !== 'dragon') cloudwingTurned(g.ctx, x, y + 22 - (o.lift ?? 0), clockNow(), rides.get(o.id ?? 'me')?.ang ?? (o.face === 'left' ? Math.PI : 0), true, 'front', rides.get(o.id ?? 'me')?.roll);
  capsule(g.ctx, o, x, y);
}

export function bannerStorm(ws) {
  if (watcher && watcher.y < Aero.SKYLINE) return `SKY STARS ${ws.stars ?? 0}`;
  return `CREATURES ${KINDS.filter(k => ws.seen[k]).length} / ${KINDS.length}`;
}

/** Darkness and light over everything, for the failing power and the cutscenes. */
export const shadeStorm = (g, ws, x, y, tick, me) => shadeWorks(g, ws, me, tick);
