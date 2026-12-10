// The red city's buildings, seen from above: mostly roof, with a strip of front wall below. Painted small, one dot to
// four paces, and blown up when drawn.
const D = 4, UP = 6, SIDE = 9;
const INK = '#0b0305';
const rnd = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
let c;
const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const glow = (x, y, w, h, k = 1) => { for (const [p, a] of [[5, 0.08], [3, 0.11], [1, 0.18]]) R(x - p, y - p, w + p * 2, h + p * 2, `rgba(255,30,20,${a * k})`); };
const canvas = (w, h) => { const k = Object.assign(document.createElement('canvas'), { width: w, height: h }); c = k.getContext('2d'); return k; };

function wall(x, y, w, h) {
  R(x - 1, y - 1, w + 2, h + 2, INK); R(x, y, w, h, '#35101a');
  for (let j = 0; j < h; j += 5) for (let i = (j / 5 % 2) * -5; i < w; i += 10) {
    const a = Math.max(0, i), b = Math.min(w, i + 9);
    if (b <= a) continue;
    const r = rnd(x + i, y + j);
    R(x + a, y + j, b - a, Math.min(4, h - j), r < 0.2 ? '#4a1620' : r < 0.82 ? '#3e131c' : '#2c0c14'); R(x + a, y + j, b - a, 1, '#571b24');
  }
  R(x, y, w, 3, 'rgba(0,0,0,0.5)'); R(x + w * 0.78, y, w * 0.22, h, 'rgba(0,0,0,0.28)');
}
// north, west, east, south slopes, then their tile lines
const ROOFS = [
  [['#962730', '#a8343a', '#7c1c25', '#541019'], ['#5e131b', '#6a1822', '#4a0d14', '#35080e']],
  [['#7a2230', '#8a2c3a', '#641825', '#420c18'], ['#4c121f', '#581826', '#3b0b15', '#2a060e']],
  [['#8c3426', '#a0432e', '#72261d', '#4c150f'], ['#591c13', '#66221a', '#46120d', '#310b07']],
];
function top(x, y, w, d, hue) {
  const [face, line] = ROOFS[hue % 3];
  R(x - 1, y - 1, w + 2, d + 2, INK);
  for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
    const near = [j, i, w - 1 - i, d - 1 - j], m = Math.min(...near), side = near.indexOf(m);
    const along = side === 0 || side === 3 ? i : j;
    c.fillStyle = m % 4 === 3 || (along + (m >> 2) * 3) % 7 === 0 ? line[side] : face[side];
    c.fillRect(x + i, y + j, 1, 1);
    const two = near.sort((a, b) => a - b);
    if (two[1] - two[0] < 1 && m > 1) { c.fillStyle = '#b8413c'; c.fillRect(x + i, y + j, 1, 1); }
  }
  R(x, y + d - 2, w, 2, '#b8332c'); R(x, y + d, w, 1, INK);
  for (const [a, b] of [[x, y], [x + w, y], [x, y + d], [x + w, y + d]]) { R(a - 2, b - 2, 4, 4, INK); R(a - 1, b - 1, 2, 2, '#d06050'); }
}
function pane(x, y) { glow(x, y, 5, 5, 0.7); R(x - 1, y - 1, 7, 7, INK); R(x, y, 5, 5, '#ff2a1e'); R(x + 1, y + 1, 3, 2, '#ff8a50'); R(x + 2, y, 1, 5, INK); }
function entry(x, y) { glow(x, y, 7, 10, 0.6); R(x - 1, y - 1, 9, 12, '#6e2024'); R(x, y, 7, 11, INK); R(x + 3, y + 3, 1, 8, '#ff3b28'); }
function bone(x, y, dx, tall, thick) {
  const at = j => { const k = j / tall; return [x + dx * Math.sin(k * 1.7), Math.max(1, thick * (1 - k * 0.8))]; };
  for (let j = 0; j < tall; j++) { const [px, w] = at(j); R(px - w / 2 - 1, y - j - 1, w + 2, 3, INK); }
  for (let j = 0; j < tall; j++) { const [px, w] = at(j); R(px - w / 2, y - j, w, 1, j % 6 === 5 ? '#8a6e62' : '#cbb3a0'); R(px, y - j, w / 2, 1, 'rgba(60,20,20,0.4)'); }
}
function eye(x, y) { glow(x - 3, y - 3, 6, 6); R(x - 4, y - 4, 8, 8, INK); R(x - 3, y - 3, 6, 6, '#ff3020'); R(x - 1, y - 3, 2, 6, INK); }
function awning(x, y, w) { for (let i = 0; i * 5 + 5 <= w; i++) { const col = i % 2 ? '#a8222a' : '#c9a890'; R(x + i * 5, y, 5, 5, col); R(x + i * 5 + 1, y + 5, 3, 2, col); } R(x, y - 1, w, 1, INK); }

const made = new Map();
/** The picture for one building: kind is a letter from the neighbourhood list ('p', 's', 't', 'l', 'H', 'B', 'K', 'T'). */
function paint(kind, w, h, hue) {
  const key = `${kind} ${w} ${h} ${hue}`;
  let image = made.get(key);
  if (image) return image;
  made.set(key, image = canvas(w + SIDE * 2, h + UP + 9));
  const x = SIDE, y = UP, shop = 'BKT'.includes(kind), tall = kind === 't' ? 24 : shop ? 22 : 13, d = h - tall;
  wall(x + 3, y + d, w - 6, tall);
  const mid = x + Math.round(w / 2) - 3;
  if (shop) {
    entry(x + w - 15, y + d + tall - 12);
    glow(x + 7, y + d + 7, w - 28, 9, 0.7); R(x + 6, y + d + 7, w - 26, 10, '#7a140f');
    for (let i = x + 9; i + 6 < x + w - 21; i += 9) {
      R(i - 1, y + d + 10, 8, 8, INK);
      if (kind === 'B') { R(i, y + d + 11, 6, 6, '#d8584c'); R(i + 1, y + d + 13, 4, 1, '#f0d0c0'); }
      if (kind === 'K') { R(i, y + d + 12, 6, 4, '#e08a4a'); R(i + 1, y + d + 12, 4, 1, '#ffc080'); }
      if (kind === 'T') { R(i, y + d + 11, 6, 6, '#6a2a1e'); R(i + 2, y + d + 13, 2, 2, '#ff8a50'); }
    }
  } else {
    entry(mid, y + h - 11);
    for (const row of kind === 't' ? [y + d + 4, y + d + 15] : [y + d + 4]) {
      for (let i = x + 7; i + 6 < mid - 3; i += 11) pane(i, row);
      for (let i = x + w - 12; i > mid + 10; i -= 11) pane(i, row);
    }
    if (kind === 't') pane(mid + 1, y + d + 4);
  }
  top(x, y, w, d, hue);
  if (shop) awning(x + 3, y + d + 1, w - 6);
  if (kind === 'H') { const m = y + d / 2; for (const s of [-1, 1]) bone(x + w / 2 + s * Math.max(6, (w - d) / 2 + 4), m + 4, s * 9, Math.min(22, Math.round(m - 1)), 5); eye(x + Math.round(w / 2), Math.round(m)); }
  if (kind === 't') { R(x + w / 2 - 1, y - 5, 2, d / 2, '#cbb3a0'); eye(x + Math.round(w / 2), y + Math.round(d / 2)); }
  if (kind === 'p' && hue !== 1) { R(x + 6, y + 5, 8, 8, INK); R(x + 7, y + 6, 6, 6, '#7a3a34'); R(x + 8, y + 7, 4, 4, '#1a0406'); }
  bed(x + 3, x + w - 3, y + h, shop ? x + w - 11 : mid + 3, w * 31 + h * 7 + hue);
  return image;
}
/** Bed a wall into the ground along its foot, from x0 to x1: red dust blown up against it, and loose stones piled
 *  at the corners and here and there along it, but never across the door (at `door`). */
function bed(x0, x1, foot, door, seed) {
  for (let x = x0 - 1; x < x1 + 1; x++) {
    if (Math.abs(x - door) < 5) continue;
    const high = Math.round(1 + rnd(seed, x >> 2) * 4);
    for (let j = 0; j < high; j++) if (rnd(x * 3 + seed, j) > j / high * 0.8) dab(x, foot - j, ROCK[(x >> 1) % 3], 0.62);
  }
  scree(x0 - 7, x0 + 6, foot + 2, seed + 1, 0.85);
  scree(x1 - 6, x1 + 7, foot + 2, seed + 2, 0.85);
  for (let x = x0 + 8, n = 0; x < x1 - 10; x += 7 + Math.floor(rnd(seed, n) * 9), n++) if (Math.abs(x - door) > 9) pebble(x, foot + 2, 2 + Math.floor(rnd(n, seed) * 4), seed + n, 0.8);
  pebble(x0 - 4, foot - 5, 4, seed + 31, 0.7); pebble(x1 + 4, foot - 8, 5, seed + 47, 0.7);
}

/** Draw one of the red city's buildings, its middle at (x, y). Named places get a sign. */
export function redHouse(g, h, x, y, clock) {
  if (h.kind === 'gatepost') return; // the gate is drawn all in one
  const kind = h.red ?? (h.kind === 'shop' ? 'T' : h.kind === 'trial' ? 'H' : 'p');
  const image = paint(kind, Math.round(h.w / D), Math.round(h.h / D), h.hue ?? 0);
  const left = Math.round(x - h.w / 2) - SIDE * D, top_ = Math.round(y - h.h / 2) - UP * D;
  shade(g.ctx, x + 20, y + h.h / 2 - 12, h.w / 2 + 34);
  g.ctx.fillStyle = 'rgba(15,0,0,0.3)';
  g.ctx.fillRect(Math.round(x - h.w / 2) + 28, top_ + UP * D + 28, h.w - 12, h.h - 40);
  g.ctx.imageSmoothingEnabled = false;
  g.ctx.drawImage(image, left, top_, image.width * D, image.height * D);
  if (h.kind === 'deco') return;
  const sy = Math.round(y + h.h / 2) + 12, sw = h.name.length * 12 + 24;
  g.ctx.fillStyle = '#12040a'; g.ctx.fillRect(x - sw / 2 - 4, sy - 4, sw + 8, 28);
  g.ctx.fillStyle = '#6a141c'; g.ctx.fillRect(x - sw / 2, sy, sw, 20);
  g.label(h.name, x, sy + 3, 2, '#ffc0a8');
}

let gate = null;
/** The Maw Gate: two towers, a roofed span between them, and teeth over the road. Its foot is at (x, y). */
export function mawGate(g, x, y) {
  if (!gate) {
    gate = canvas(168, 84);
    const GY = 14;
    wall(10, GY + 44, 40, 22); wall(118, GY + 44, 40, 22);
    R(46, GY + 31, 76, 16, '#120306');
    top(38, GY + 6, 92, 28, 1);
    top(6, GY - 6, 48, 50, 0); top(114, GY - 6, 48, 50, 0);
    eye(30, GY + 19); eye(138, GY + 19);
    for (let i = 0; i < 10; i++) { const tx = 50 + i * 7.6, n = i === 0 || i === 9 ? 17 : i % 2 ? 8 : 12; for (let j = 0; j < n; j++) { const w = Math.max(1, 6 * (1 - j / n)); R(tx - w / 2 - 1, GY + 35 + j, w + 2, 1, INK); R(tx - w / 2, GY + 35 + j, w, 1, '#d8c0a8'); } }
    for (const tx of [18, 32, 126, 140]) pane(tx, GY + 51);
    bed(11, 49, GY + 66, -99, 5); bed(119, 157, GY + 66, -99, 8);
  }
  g.ctx.imageSmoothingEnabled = false;
  g.ctx.drawImage(gate, Math.round(x - 84 * D), Math.round(y - 80 * D), 168 * D, 84 * D);
}

// ---- the rocks of the island ----
const stones = new Map();
// the same reds as the ground they stand on
const ROCK = [[112, 24, 18], [98, 18, 15], [86, 15, 14], [122, 30, 20], [76, 13, 12], [104, 22, 16]];
const dab = (x, y, col, k) => R(x, y, 1, 1, `rgb(${Math.min(255, col[0] * k) | 0},${Math.min(255, col[1] * k) | 0},${Math.min(255, col[2] * k) | 0})`);
/** One mass of rock, row by row: `edge(j)` gives [left, right] of row j (0 at the top). It is broken into facets and
 *  pitted like the ground, lit from the top left, and its bottom rows crumble away into the earth. */
function mass(foot, tall, seed, edge) {
  for (let j = 0; j < tall; j++) {
    const [a, b] = edge(j), y = foot - tall + j, low = j - (tall - 5);
    if (low <= 0) { R(a - 1, y, 1, 1, 'rgba(18,0,0,0.75)'); R(b + 1, y, 2, 1, 'rgba(18,0,0,0.85)'); if (j === 0) R(a, y - 1, b - a + 1, 1, 'rgba(18,0,0,0.75)'); }
    for (let x = a; x <= b; x++) {
      if (low > 0 && rnd(seed + x * 3, y) < low * 0.19) continue; // no hard bottom edge
      let near = 99, next = 99, own = 0, ox = 0, oy = 0;
      const p = Math.floor(x / 8), q = Math.floor(y / 7);
      for (let u = p - 1; u <= p + 1; u++) for (let v = q - 1; v <= q + 1; v++) {
        const sx = u * 8 + rnd(u + seed, v) * 7, sy = v * 7 + rnd(v + seed, u) * 6, far = Math.hypot(x - sx, y - sy);
        if (far < near) { next = near; near = far; own = rnd(u * 3 + seed, v * 5); ox = x - sx; oy = y - sy; } else if (far < next) next = far;
      }
      const across = (x - a) / Math.max(1, b - a), down = j / tall;
      let k = 1.95 - across * 0.85 - down * 0.95 - (ox + oy) * 0.03;
      if (next - near < 0.9 && own > 0.35) k *= 0.55; // the seams between its faces
      if (x <= a + 1 || j <= 1) k *= 1.3;
      if (x >= b - 1) k *= 0.6;
      const hole = rnd(x * 5 + seed, y * 3);
      if (hole > 0.91) k *= 0.7; else if (hole < 0.04) k *= 1.25;
      dab(x, y, ROCK[Math.floor(own * ROCK.length)], k);
    }
  }
}
/** A small loose stone, its foot at (x, y). */
function pebble(x, y, w, seed, dim = 1) {
  const h = Math.max(2, Math.round(w * 0.65));
  R(x - w / 2 + 1, y, w + 1, 1, 'rgba(15,0,0,0.55)');
  for (let j = 0; j < h; j++) {
    const half = Math.max(1, Math.round(w / 2 * Math.sin((j + 0.8) / (h + 0.4) * 2.4)));
    for (let i = -half; i < half; i++) dab(Math.round(x) + i, Math.round(y) - h + j, ROCK[Math.floor(rnd(seed, 7) * ROCK.length)], (j === 0 ? 1.4 : j === h - 1 ? 0.65 : 1 - i / w * 0.35) * dim);
  }
}
/** Loose stones strewn between x0 and x1 about height y, bigger ones toward the ends. */
function scree(x0, x1, y, seed, dim = 1) {
  for (let x = x0, n = 0; x < x1; n++) {
    const w = 2 + Math.floor(rnd(seed, n) * rnd(seed, n) * 7);
    pebble(x + w / 2, y + Math.round((rnd(n, seed) - 0.35) * 4), w, seed + n, dim);
    x += w + Math.floor(rnd(seed + n, 3) * 4) - 1;
  }
}
function lump(cx, foot, wide, tall, seed) {
  mass(foot, tall, seed, j => {
    const k = j / Math.max(1, tall - 1), half = Math.max(2, Math.round(wide * Math.min(1.08, 0.3 + Math.sin(k * 1.9) * 0.78)));
    const l = Math.round((rnd(seed, j >> 2) - 0.5) * 5), r = Math.round((rnd(seed + 9, j >> 2) - 0.5) * 5);
    return [Math.round(cx) - half + l, Math.round(cx) + half + r];
  });
}
function spire(cx, foot, wide, tall, lean, seed) {
  mass(foot, tall, seed, j => {
    const k = 1 - j / tall, half = Math.max(1, Math.round(wide * (1 - k) ** 0.75 + (k < 0.1 ? 3 * (1 - k * 10) : 0)));
    const mid = Math.round(cx + lean * k), l = Math.round((rnd(seed, j >> 3) - 0.5) * 4), r = Math.round((rnd(seed + 9, j >> 3) - 0.5) * 4);
    return [mid - half + l, mid + half + r];
  });
}
function stone(kind, look) {
  const key = `${kind} ${look}`;
  let image = stones.get(key);
  if (image) return image;
  stones.set(key, image = canvas(56, 72));
  const foot = 66, s = look * 13 + 1;
  if (kind === 'spire') { spire(24, foot, 9, 44 + look * 6, (look - 1.5) * 4, s); spire(38, foot + 2, 5, 20 + look * 3, 3, s + 5); lump(15, foot + 4, 6, 9, s + 9); }
  if (kind === 'boulder') { lump(28, foot, 17 + look, 24 + look * 3, s); lump(43, foot + 3, 6, 9, s + 4); }
  if (kind === 'stack') { lump(27, foot, 15, 16, s); lump(25 + look, foot - 13, 11, 14, s + 3); lump(29 - look, foot - 24, 7, 11, s + 7); }
  if (kind === 'rubble') for (let i = 0; i < 5; i++) lump(10 + rnd(s, i) * 36, foot - rnd(i, s) * 12, 2 + rnd(s + i, 2) * 4, 4 + rnd(s + i, 3) * 5, s + i);
  if (kind === 'spire') scree(10, 46, foot + 2, s + 21);
  if (kind === 'boulder') scree(7, 50, foot + 1, s + 21);
  if (kind === 'stack') scree(9, 46, foot + 1, s + 21);
  if (kind === 'vent') { // a split in the ground with the heat showing
    glow(12, foot - 9, 32, 6, 1.4);
    for (let i = 0; i < 34; i++) { const y = foot - 8 + Math.round(Math.sin(i / 4 + look) * 3 + (rnd(s, i) - 0.5) * 2); R(11 + i, y - 2, 1, 5, '#2a0806'); R(11 + i, y - 1, 1, i % 7 < 4 ? 3 : 2, i % 5 < 2 ? '#ffb040' : '#ff5a20'); }
  }
  return image;
}
/** A soft shadow on the ground in flat steps, `half` wide each side of (x, y). */
function shade(ctx, x, y, half) {
  ctx.fillStyle = 'rgba(12,0,0,0.26)';
  for (const [k, rows] of [[1, 4], [0.82, 7], [0.58, 9]]) for (let j = -rows; j < rows; j++) {
    const w = Math.round(half * k * Math.sqrt(1 - ((j + 0.5) / rows) ** 2) / D) * D;
    ctx.fillRect(Math.round(x) - w, Math.round(y) + j * D, w * 2, D);
  }
}
/** Draw one of the island's rocks, its foot at (x, y). */
export function rockArt(g, rock, x, y) {
  const image = stone(rock.kind, rock.look);
  if (rock.wide) shade(g.ctx, x + 12, y - 4, rock.wide + 20);
  g.ctx.imageSmoothingEnabled = false;
  g.ctx.drawImage(image, Math.round(x - 28 * D), Math.round(y - 66 * D), 56 * D, 72 * D);
}