// How the Earth-like planets look (sim/earths.js): ground in square pixels, four paces to a dot, then trees, houses,
// sights and, on the advanced worlds, towers and flying traffic.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { terrain, things, street, WATER, SAND, GRASS, WOODS, ROCK, PATH, MW, MH } from '../sim/earths.js';
import { fbm, hash } from '../sim/smallplanet.js';

const D = 4, N = 64, SPAN = N * D;
const css = ([r, g, b], k = 1) => `rgb(${Math.min(255, r * k) | 0},${Math.min(255, g * k) | 0},${Math.min(255, b * k) | 0})`;
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

const tiles = new Map();
function tile(d, tx, ty) {
  const key = `${d.name} ${tx} ${ty}`;
  let image = tiles.get(key);
  if (image) return image;
  image = canvas(N, N);
  const ctx = image.getContext('2d'), out = ctx.createImageData(N, N), kinds = [];
  for (let j = 0; j <= N; j += 2) for (let i = 0; i <= N; i += 2) kinds[j * (N + 2) + i] = terrain(d, tx * SPAN + i * D, ty * SPAN + j * D);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const wx = tx * N + i, wy = ty * N + j, r = hash(wx, wy, 7);
    const si = i + (r > 0.5 ? 2 : 0) & ~1, sj = j + (hash(wx, wy, 8) > 0.5 ? 2 : 0) & ~1; // frayed edges between grounds
    const k = kinds[sj * (N + 2) + si];
    let col = [d.water, d.sand, d.grass, d.forest, d.rock, d.sand][k], lift = 0.94 + Math.floor(fbm(wx, wy, 26, d.seed + 20) * 4) * 0.045;
    if (k === WATER) { if (fbm(wx * 0.5, wy * 2, 11, 5) > 0.72) lift += 0.18; }
    else if (k === PATH) {
      if (d.advanced) { col = [52, 58, 78]; lift = r > 0.97 ? 1.25 : 1; const x = wx * D, y = wy * D; if ((street(x) && Math.abs(((x % 720) + 720) % 720 - 55) < 4 && wy % 8 < 4) || (street(y) && Math.abs(((y % 720) + 720) % 720 - 55) < 4 && wx % 8 < 4)) { col = d.glow; lift = 1; } }
      else lift = r > 0.93 ? 0.82 : r < 0.05 ? 1.14 : 0.98;
    } else if (k === ROCK) lift *= r > 0.9 ? 0.8 : r < 0.1 ? 1.16 : 1;
    else if (k !== SAND && r > 0.93) lift *= 1.2;
    else if (r < 0.05) lift *= 0.86;
    const at = (j * N + i) * 4;
    out.data[at] = col[0] * lift; out.data[at + 1] = col[1] * lift; out.data[at + 2] = col[2] * lift; out.data[at + 3] = 255;
  }
  ctx.putImageData(out, 0, 0);
  if (tiles.size > 220) tiles.delete(tiles.keys().next().value);
  tiles.set(key, image);
  return image;
}

export function paintEarth(d, g, cx, cy) {
  g.ctx.imageSmoothingEnabled = false;
  g.ctx.fillStyle = '#0a1020';
  g.ctx.fillRect(0, 0, W, H);
  for (let ty = Math.floor(cy / SPAN); ty <= (cy + H) / SPAN; ty++) for (let tx = Math.floor(cx / SPAN); tx <= (cx + W) / SPAN; tx++) {
    if (tx < 0 || ty < 0 || tx * SPAN >= MW || ty * SPAN >= MH) continue;
    g.ctx.drawImage(tile(d, tx, ty), Math.round(tx * SPAN - cx), Math.round(ty * SPAN - cy), SPAN, SPAN);
  }
}

// ---- the things that stand up, each painted once on a small canvas whose bottom middle is its foot ----
const made = new Map();
function picture(key, w, h, draw) {
  let image = made.get(key);
  if (image) return image;
  image = canvas(w, h);
  const c = image.getContext('2d');
  const R = (x, y, bw, bh, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(bw), Math.round(bh)); };
  const blob = (x, y, rx, ry, col, k = 1) => {
    for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) {
      const e = (i / rx) ** 2 + (j / ry) ** 2;
      if (e > 1) continue;
      const light = (-i / rx - j / ry) * 0.22, r = hash(x + i, y + j, 33);
      R(x + i, y + j, 1, 1, e > 0.8 && j > 0 ? css(col, k * 0.62) : css(col, k * (1 + (light > 0.12 ? 0.2 : light < -0.12 ? -0.2 : 0) + (r > 0.9 ? 0.14 : r < 0.1 ? -0.14 : 0))));
    }
  };
  draw(R, blob, c);
  made.set(key, image);
  return image;
}

function tree(d, v) {
  return picture(`${d.name} tree ${v}`, 34, 46, (R, blob) => {
    if (d.tree === 'pine') {
      R(15, 34, 4, 12, '#4a3224');
      for (let t = 0; t < 4; t++) for (let j = 0; j < 12; j++) { const half = 2 + j * (0.6 + t * 0.14); R(17 - half, 2 + t * 8 + j, half * 2, 1, css(d.leaf, j > 9 ? 0.7 : 1 + t % 2 * 0.1)); R(17 - half, 2 + t * 8 + j, half, 1, css(d.leaf, 1.22)); }
    } else if (d.tree === 'palm') {
      for (let j = 0; j < 28; j++) R(15 + Math.sin(j / 12 + v) * 3, 45 - j, 3, 1, j % 4 ? '#8a6038' : '#6a4426');
      for (const [dx, dy] of [[-1, -0.2], [1, -0.2], [-0.7, 0.5], [0.7, 0.5], [0, -0.8]]) for (let k = 0; k < 13; k++) { const x = 17 + Math.sin(2.3 + v) * 3 + dx * k, y = 18 + dy * k + k * k * 0.05; R(x - 1, y, 3, 3, css(d.leaf, k % 3 ? 1 : 1.3)); }
    } else if (d.tree === 'cactus') {
      R(14, 14, 7, 32, css(d.leaf)); R(14, 14, 2, 32, css(d.leaf, 1.3));
      R(6, 24, 8, 5, css(d.leaf)); R(6, 17, 5, 8, css(d.leaf));
      if (v) { R(21, 30, 8, 5, css(d.leaf)); R(25, 21, 5, 10, css(d.leaf, 0.85)); }
      R(16, 11, 3, 3, v === 2 ? '#ff8ab0' : css(d.leaf, 1.2));
    } else {
      R(15, 28, 5, 18, d.tree === 'blossom' ? '#5a3430' : '#5a3c26');
      blob(17, 18, 13 + v, 12, d.leaf); blob(9, 25, 7, 6, d.leaf, 0.9); blob(25, 24, 8, 7, d.leaf, 0.95); blob(17, 9, 8, 7, d.leaf, 1.1);
    }
  });
}

const rock = (d, v) => picture(`${d.name} rock ${v}`, 28, 22, (R, blob) => { blob(13, 13, 11 - v, 8, d.rock); if (v !== 1) blob(21, 17, 5, 4, d.rock, 0.88); });

// a house like an upturned shell: round walls, a domed roof, round windows
const house = (d, v) => picture(`${d.name} house ${v}`, 44, 40, (R, blob) => {
  R(7, 21, 30, 17, '#d8ceb8'); R(7, 21, 5, 17, '#ece4d0'); R(31, 21, 6, 17, '#aea48e'); R(7, 37, 30, 2, '#6a6254');
  blob(22, 18, 19, 13, d.roof); R(3, 22, 39, 3, css(d.roof, 0.6));
  R(20, 2, 4, 5, css(d.roof, 1.3));
  R(18, 28, 9, 11, '#3a2a22'); R(19, 27, 7, 1, '#3a2a22'); R(24, 33, 1, 2, '#f0c860');
  for (const x of [10, 31]) { R(x, 28, 5, 5, '#3a2a22'); R(x + 1, 29, 3, 3, v % 2 ? '#ffd878' : '#8ac8e8'); }
});

const spire = (d, v) => picture(`${d.name} spire ${v}`, 48, 108, (R, blob) => {
  const wide = 22 + (v % 3) * 5, tall = 56 + (v % 4) * 13, x = 24 - wide / 2, y = 106 - tall;
  R(x - 3, 100, wide + 6, 7, '#1a1e30');
  R(x, y, wide, tall - 4, '#39415e'); R(x, y, wide * 0.3, tall - 4, '#56608a'); R(x + wide * 0.75, y, wide * 0.25, tall - 4, '#262c44');
  for (let j = y + 6; j < 96; j += 7) for (let i = x + 3; i < x + wide - 3; i += 5) if (hash(i, j, v) > 0.35) R(i, j, 3, 3, hash(j, i, v) > 0.8 ? '#ffe9a8' : css(d.glow, 0.85));
  if (v % 3 === 0) { blob(24, y, wide / 2 | 0, 7, [96, 108, 150]); R(23, y - 20, 2, 14, '#c8d4f0'); R(21, y - 22, 6, 4, css(d.glow)); }
  else if (v % 3 === 1) { for (let j = 0; j < 12; j++) R(24 - (12 - j) * wide / 24, y - 12 + j, (12 - j) * wide / 12, 1, '#6a76a4'); R(23, y - 18, 2, 7, css(d.glow)); }
  else { R(x - 6, y + 10, wide + 12, 4, '#8894c4'); R(x - 6, y + 13, wide + 12, 1, css(d.glow)); R(x + 4, y - 5, wide - 8, 5, '#56608a'); }
});

const sight = (d, kind) => picture(`${d.name} ${kind}`, 64, 76, (R, blob) => {
  if (kind === 'arch') { for (const x of [8, 42]) { R(x, 30, 14, 44, css(d.rock)); R(x, 30, 4, 44, css(d.rock, 1.3)); for (let j = 38; j < 72; j += 9) R(x, j, 14, 1, css(d.rock, 0.6)); } blob(32, 30, 26, 11, d.rock, 1.05); }
  if (kind === 'tower') { for (let j = 0; j < 56; j++) { const half = 7 + j * 0.15; R(32 - half, 18 + j, half * 2, 1, Math.floor(j / 8) % 2 ? '#d8d0c0' : '#b84a3a'); } R(23, 12, 18, 8, '#3a3440'); R(26, 13, 12, 6, '#ffe488'); blob(32, 10, 10, 4, [90, 80, 100]); R(29, 62, 6, 12, '#2a2024'); }
  if (kind === 'tree') { R(25, 40, 14, 34, '#5a3c26'); R(18, 70, 28, 4, '#5a3c26'); blob(32, 28, 28, 20, d.leaf, 1.05); blob(14, 40, 12, 10, d.leaf, 0.9); blob(50, 38, 13, 11, d.leaf, 0.95); blob(32, 12, 16, 11, d.leaf, 1.15); }
  if (kind === 'probe') { blob(32, 62, 24, 8, [110, 90, 70], 0.8); for (let j = 0; j < 34; j++) R(18 + j * 0.7, 28 + j, 16, 1, j % 11 < 2 ? '#c85040' : '#c8ccd4'); R(6, 24, 20, 9, '#2c4a8a'); R(8, 26, 16, 1, '#7aa0e0'); R(24, 20, 2, 10, '#8a8e98'); R(21, 17, 8, 4, '#e8e8f0'); }
  if (kind === 'stones') for (const [x, y, h] of [[6, 52, 18], [18, 40, 24], [36, 36, 28], [52, 48, 22], [46, 66, 12], [14, 68, 14], [30, 62, 20]]) { R(x, y - h + 12, 8, h, css(d.rock, 0.92)); R(x, y - h + 12, 3, h, css(d.rock, 1.25)); R(x + 1, y - h + 10, 6, 2, css(d.rock, 1.1)); }
});

function shadow(g, x, y, w) {
  g.ctx.fillStyle = 'rgba(0,0,0,0.24)';
  g.ctx.fillRect(Math.round(x - w / 2), Math.round(y - 6), Math.round(w), 14);
  g.ctx.fillRect(Math.round(x - w / 2 + 10), Math.round(y - 10), Math.round(w - 20), 22);
}
const put = (g, image, x, y, k = D) => g.ctx.drawImage(image, Math.round(x - image.width * k / 2), Math.round(y - image.height * k + 8), image.width * k, image.height * k);

/** Everything standing in view, each with the y it stands on, so people can walk behind it. */
export function standingEarth(d, g, cx, cy, clock) {
  const out = [];
  for (const t of things(d, cx - 140, cy - 60, cx + W + 140, cy + H + 440)) {
    const x = t.x - cx, y = t.y - cy;
    if (t.kind === 'flowers') {
      out.push({ id: `f${t.x},${t.y}`, y: t.y - 40, draw: () => { for (let i = 0; i < 5; i++) { g.ctx.fillStyle = ['#ffe060', '#ff8ac0', '#ffffff', '#b090ff'][(t.n + i) % 4]; g.ctx.fillRect(Math.round(x + hash(t.n, i, 1) * 64 - 32), Math.round(y + hash(i, t.n, 2) * 32 - 16), D, D); } } });
      continue;
    }
    out.push({
      id: `${t.kind}${t.x},${t.y}`, y: t.y,
      draw: () => {
        g.ctx.imageSmoothingEnabled = false;
        shadow(g, x + 8, y, t.kind === 'spire' ? 150 : t.kind === 'house' ? 160 : t.r * 3);
        if (t.kind === 'tree') put(g, tree(d, t.n % 3), x, y);
        else if (t.kind === 'rock') put(g, rock(d, t.n % 3), x, y);
        else if (t.kind === 'house') put(g, d.advanced ? spire(d, t.n % 12) : house(d, t.n % 4), x, y);
        else if (t.kind === 'spire') put(g, spire(d, t.n % 12), x, y);
        else {
          put(g, sight(d, t.kind), x, y);
          if (t.name) g.label(t.name, x, y - 76 * D - 6, 1, '#fff0b0');
        }
      },
    });
  }
  if (d.advanced) for (let k = 0; k < 14; k++) { // flying traffic over the streets
    const across = k % 2 === 0, lane = (Math.floor((across ? cy : cx) / 720) + (k >> 1) % 3) * 720 + 28 + (k % 4) * 18;
    const run = (clock * (4 + k % 5) + k * 613) % 1800 - 400, way = k % 4 < 2 ? 1 : -1;
    const wx = across ? cx + (way > 0 ? run : W - run) : lane, wy = across ? lane : cy + (way > 0 ? run : H - run);
    out.push({ id: `car${k}`, y: wy + 400, draw: () => {
      const x = Math.round((wx - cx) / D) * D, y = Math.round((wy - cy) / D) * D;
      g.ctx.fillStyle = 'rgba(0,0,0,0.25)'; g.ctx.fillRect(x - 16, y + 44, 32, 12);
      g.ctx.fillStyle = '#d8e0f8'; g.ctx.fillRect(x - 20, y - 8, 40, 16);
      g.ctx.fillStyle = css(d.glow); g.ctx.fillRect(x - 12, y - 12, 24, 8); g.ctx.fillRect(across ? x - way * 28 : x - 4, across ? y - 4 : y - way * 20, 8, 8);
    } });
  }
  return out;
}
