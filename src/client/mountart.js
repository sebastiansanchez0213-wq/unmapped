// THE MOUNTS of Stormloom, drawn like the cloud people (aeroart.js folkArt) but simpler and cuter: a few big blunt,
// rounded-square lumps (not circles) in clean tones lit from the top left, a one-pixel outline in a darker shade of
// each colour, 3 px dots like the Mytochorpsis. Big eyes, little detail.

import { picture, DYE_COUNT } from './mytoart.js';

const S = 3;
const made = new Map();
const lot = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

/** A tiny grid-painter: `draw` gets put/line/heap and the result is cached as a canvas of w*S by h*S. */
function sprite(key, w, h, draw) {
  if (made.has(key)) return made.get(key);
  const grid = Array.from({ length: h }, () => Array(w).fill(null));
  const put = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < w && y >= 0 && y < h) grid[y][x] = c; };
  const line = (x0, y0, x1, y1, c) => { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) * 2 + 1; for (let i = 0; i <= n; i++) put(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c); };
  const rect = (x, y, rw, rh, c) => { for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) put(x + i, y + j, c); };
  /** A heap of blunt rounded-square lumps [x, y, across, down] (later ones lie on top), in tones T (light to dark) and an outline `ol`. */
  const heap = (puffs, T, ol, seed = 1, ex = 3.2) => {
    const L = puffs.map(([x, y, a, b], n) => [x + (lot(seed, n) - 0.5) * 0.8, y + (lot(n, seed) - 0.5) * 0.8, a, b]);
    const sq = (x, y, a, b) => (Math.abs(x / a) ** ex) + (Math.abs(y / b) ** ex);
    const at = (x, y) => { for (let n = L.length - 1; n >= 0; n--) { const [px, py, a, b] = L[n]; if (sq(x - px, y - py, a, b) <= 1) return n; } return -1; };
    for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) {
      const n = at(i, j);
      if (n < 0) { if (ol && (at(i + 1, j) >= 0 || at(i - 1, j) >= 0 || at(i, j + 1) >= 0 || at(i, j - 1) >= 0)) put(i, j, ol); continue; }
      const [px, py, a, b] = L[n], nx = (i - px) / a, ny = (j - py) / b, d = nx * nx + (ny + 0.3) ** 2;
      put(i, j, T[ny > 0.5 && d > 0.85 ? 3 : d < 0.3 ? 0 : d < 0.85 ? 1 : 2]);
    }
  };
  draw({ put, line, rect, heap, w, h });
  const c = Object.assign(document.createElement('canvas'), { width: w * S, height: h * S }), ctx = c.getContext('2d');
  grid.forEach((row, y) => row.forEach((col, x) => { if (col) { ctx.fillStyle = col; ctx.fillRect(x * S, y * S, S, S); } }));
  made.set(key, c);
  return c;
}
/** Draws a sprite with its anchor (ox, oy), in grid cells, at (x, y), mirrored to face left. */
const stamp = (ctx, c, x, y, ox, oy, flip) => {
  ctx.save(); ctx.translate(Math.round(x / S) * S, Math.round(y / S) * S); if (flip) ctx.scale(-1, 1); ctx.drawImage(c, -ox * S, -oy * S); ctx.restore();
};
const pixDisc = (ctx, cx, cy, r, c) => { ctx.fillStyle = c; for (let y = -r; y <= r; y += S) { const w = Math.floor(Math.sqrt(Math.max(0, r * r - y * y)) / S) * S; ctx.fillRect(Math.round((cx - w) / S) * S, Math.round((cy + y) / S) * S, w * 2 + S, S); } };
const DARK = '#2c1c40';
/** A big cute eye: a 2 by 3 block with a white glint at the top left. */
const eye = (put, x, y) => { for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) put(x + i, y + j, DARK); put(x, y, '#ffffff'); put(x + 1, y + 2, '#7c5c9c'); };

// ---------------------------------------------------------------- the Wooldrake
const WOOL = [['#ffffff', '#faf4ff', '#e8def6', '#cdbde8'], '#8a76bc'];
const SKIN = [['#fff4e4', '#f8e0c4', '#e4c0a0', '#bc9070'], '#8a5c4c'];
const PINK = [['#ffe4f0', '#ffbcd8', '#f490b8', '#c85c8c'], '#8c3c64'];
const GOLD = [['#fff4cc', '#f6dc90', '#dcb460', '#a88040'], '#6c4c24'];
const GW = 54, GH = 44, AX = 27, AY = 40; // grid size and the anchor (between its feet)
function drakeBack(flap) { // two small cotton wings on the back
  return sprite('wd-back' + flap, GW, GH, ({ heap }) => {
    const up = flap ? -2 : 0;
    heap([[34, 7 + up, 4, 3.4]], PINK[0], PINK[1], 2); heap([[19, 7 + up, 4, 3.4]], PINK[0], PINK[1], 3);
  });
}
function drakeFront(step, blink) {
  return sprite('wd-front' + step + blink, GW, GH, ({ put, line, rect, heap }) => {
    for (const [x, off, sd] of [[19, step === 1 ? -1 : 0, 6], [34, step === 3 ? -1 : 0, 7]]) { // stubby legs
      heap([[x, 36 + off, 3.8, 4]], SKIN[0], SKIN[1], sd); rect(x - 3, 39 + off, 7, 1, '#4c3458');
    }
    heap([[4, 27, 3.6, 3.6]], PINK[0], PINK[1], 8); put(2, 25, '#ffffff'); put(3, 25, '#ffe4f0'); // a round pink tail
    // the fleece: one big blunt heap with a few bumps along the top
    heap([[26, 22, 18, 13], [11, 20, 6, 7], [41, 20, 6, 7], [26, 9, 9, 4.4], [17, 10, 5, 4], [35, 10, 5, 4], [26, 32, 13, 4]], WOOL[0], WOOL[1], 11);
    // the face: a small blunt cream head low on the front, big dark eyes, pink cheeks and a tiny nose
    heap([[42, 26, 8, 7]], SKIN[0], SKIN[1], 9);
    if (blink) { line(38, 25, 40, 25, DARK); line(44, 25, 46, 25, DARK); } else { eye(put, 38, 23); eye(put, 45, 23); }
    rect(36, 28, 3, 2, PINK[0][1]); rect(46, 28, 3, 2, PINK[0][1]); put(41, 28, '#7c4c4c'); put(42, 28, '#7c4c4c'); line(41, 30, 43, 30, '#7c4c4c');
  });
}
/** A Wooldrake standing at (x, y) (between its feet), optionally with one of the people riding it (dye 0..). */
export function wooldrake(ctx, x, y, clock, flip = false, rider = -1, moving = false) {
  const step = moving ? Math.floor(clock / 8) % 4 : 0, bob = moving && step % 2 ? S : 0, flap = Math.floor(clock / 16) % 2, blink = clock % 220 > 212 ? 1 : 0;
  ctx.fillStyle = 'rgba(40,26,60,0.22)'; ctx.fillRect(Math.round(x - 48), Math.round(y - 6), 96, 9); ctx.fillRect(Math.round(x - 39), Math.round(y - 9), 78, 15);
  stamp(ctx, drakeBack(flap), x, y - bob, AX, AY, flip);
  if (rider >= 0) { // seated on top of the fleece, its legs hidden in the wool
    const img = picture(rider % DYE_COUNT, flap ? 2 : 1, 0, false, 1);
    ctx.save(); ctx.translate(Math.round(x / S) * S, Math.round((y - bob) / S) * S); if (flip) ctx.scale(-1, 1);
    ctx.drawImage(img, (24 - AX) * S - 16 * S, (11 - AY) * S - 31 * S); ctx.restore();
  }
  stamp(ctx, drakeFront(step, blink), x, y - bob, AX, AY, flip);
}

// ---------------------------------------------------------------- the Cloudwing
const BLUE = [['#c4e6ff', '#78b8f0', '#4486d0', '#2c58a0'], '#1c3c80'];
const CLOUD = [['#ffffff', '#f0f5ff', '#d0dcf4', '#a4b4e0'], '#6c80b8'];
const FAR = [['#f0f4ff', '#dce4f8', '#bccaec', '#94a6d4'], '#6c80b0'];
const BW = 44, BH = 40, BX = 18, BY = 37;
function wingLobes(frame, x0, y0) { // four blunt lobes swept back from the shoulder: up, middle, down, or folded
  const rise = [4.4, 2.2, -0.6, 0.2][frame], out = [3.4, 4.4, 4.6, 4.2][frame], l = [];
  for (let i = 0; i < 4; i++) l.push([x0 - i * out - 1, y0 - i * rise, 5.6 - i * 0.8, 3.6 + (frame === 0 ? 1.6 : 0)]);
  return l;
}
function birdPart(part, frame, flying) {
  return sprite(`cw${part}${frame}${flying}`, BW, BH, ({ put, line, rect, heap }) => {
    if (part === 'back') {
      heap(wingLobes(frame, 20, 22).map(([x, y, a, b]) => [x + 3, y - 1.5, a * 0.9, b * 0.9]), FAR[0], FAR[1], 2);
      heap([[7, 26, 5.4, 3.6], [3, 29, 3.4, 2.8]], CLOUD[0], CLOUD[1], 6); // the cloud of a tail
      return;
    }
    if (!flying) for (const x of [15, 22]) { rect(x, 30, 2, 6, '#f0b058'); rect(x - 1, 36, 5, 1, '#c88030'); } // two short orange legs
    heap([[18, 25, 10, 6.4], [27, 21, 5.8, 5.4]], BLUE[0], BLUE[1], 3); // the body: a blunt blue lump
    heap([[27, 26, 5, 4.6], [18, 30, 6, 2.2]], CLOUD[0], CLOUD[1], 9); // a cloud chest and belly
    heap([[28, 14, 3.4, 4.6]], BLUE[0], BLUE[1], 5); // the neck, short and thick
    heap([[28, 8, 6, 5.2]], BLUE[0], BLUE[1], 8); // a blunt head
    heap([[35, 9, 2.6, 1.8]], [['#fff4d8', '#ffe8b8', '#f0d090', '#c8a058'][0], '#ffe8b8', '#f0d090', '#c8a058'], '#8c6c34', 2); // a small beak
    heap([[25, 2, 2.2, 2.4], [29, 1.4, 2.4, 2.6]], CLOUD[0], CLOUD[1], 4); // two tufts on top
    if (frame === 3 && (Math.floor(frame) === 3)) { /* eyes are always open */ }
    for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) put(30 + i, 7 + j, DARK); put(30, 7, '#ffffff'); put(31, 9, '#6c8cc4'); rect(27, 10, 2, 1, '#ff9cb8');
    heap(wingLobes(frame, 22, 21), CLOUD[0], CLOUD[1], 4); // the near wing, on top
  });
}
/** The Cloudwing, anchored where its feet touch the ground (or would). `part`: 'back', 'front' or 'all'. */
export function cloudwing(ctx, x, y, t, flip, flying, part = 'all') {
  const frame = flying ? [0, 1, 2, 1][Math.floor(t / 5) % 4] : (Math.floor(t / 140) % 5 === 4 ? 1 : 3);
  const bob = flying ? Math.round(Math.sin(t * 0.12) * 1.4) * S + 6 : 0;
  if (!flying && part !== 'front') { ctx.fillStyle = 'rgba(30,20,50,0.28)'; ctx.fillRect(Math.round(x - 36), Math.round(y - 5), 72, 8); }
  if (part !== 'front') stamp(ctx, birdPart('back', frame, flying), x, y - bob, BX, BY, flip);
  if (part !== 'back') stamp(ctx, birdPart('front', frame, flying), x, y - bob, BX, BY, flip);
}

// ---------------------------------------------------------------- the Parade Dragon
// body ring: four tones light to dark, an outline, and a bright spine tuft
const RING = [
  [[['#fff0f6', '#ffc8dc', '#f6a0c4', '#cc6c9c'], '#843c68'], '#fff0a8'], [[['#f8f2ff', '#dcceff', '#b8a4f0', '#8468c4'], '#483488'], '#ffd0e4'],
];
const BELLY = ['#ffffff', '#fff6ec', '#f8e6d8', '#dcc4b0'];
function ring(k, sz) { // one blunt long lump of body: a pale belly, a row of spine nubs, little scale marks, and sometimes a stubby leg
  const [[T, ol], tuft] = RING[k % RING.length], leg = sz > 0.7 && k % 4 === 2;
  return sprite(`pd-seg${k % RING.length}${Math.round(sz * 50)}${leg}`, 40, 36, ({ put, rect, heap }) => {
    const cx = 20, cy = 22;
    if (leg) { heap([[cx - 3, cy + 8 * sz, 2.6 * sz, 3 * sz]], T, ol, k); rect(cx - 5, cy + 10 * sz, 6, 1, '#4c3458'); }
    for (const dx of [-4, 0, 4]) { rect(cx + dx - 1, cy - 8 * sz - 3, 3, 3, tuft); rect(cx + dx - 1, cy - 8 * sz, 3, 1, ol); }
    heap([[cx, cy, 11 * sz, 7.4 * sz], [cx - 5 * sz, cy - 1 * sz, 5 * sz, 6 * sz], [cx + 5 * sz, cy + 1 * sz, 5 * sz, 6.4 * sz]], T, ol, k + 2, 4);
    heap([[cx + 1, cy + 5 * sz, 8 * sz, 1.8 * sz]], BELLY, null, 1, 4);
    for (const dx of [-5, 0, 5]) { put(cx + dx * sz, cy - 2 * sz, T[3]); put(cx + dx * sz - 1, cy - 3 * sz, T[2]); put(cx + dx * sz + 1, cy - 3 * sz, T[2]); }
  });
}
const HW = 40, HH = 40;
const PK = RING[0][0];
function headSprite(blink) { // a round head with two long antennae that end in beads, like the people of Stormloom
  return sprite('pd-head' + blink, HW, HH, ({ put, line, rect, heap }) => {
    for (const sx of [-1, 1]) {
      const pts = [[0, 0], [1, -2], [2, -4], [3, -6], [5, -8], [7, -9], [9, -9]];
      pts.forEach(([a, b]) => { put(20 + sx * (3 + a), 12 + b, PK[1]); put(20 + sx * (3 + a), 13 + b, PK[0][3]); });
      heap([[20 + sx * 12, 3, 2.2, 2.2]], RING[1][0][0], RING[1][0][1], 3 + sx, 2);
    }
    heap([[20, 24, 14, 13]], PK[0], PK[1], 4, 2.3); // the head: a round one
    heap([[30, 29, 4.4, 3.6]], PK[0], PK[1], 5, 2.6); // a little rounded snout
    if (blink) { line(13, 23, 17, 23, DARK); line(23, 23, 27, 23, DARK); } else { eye(put, 13, 21); eye(put, 25, 21); }
    rect(8, 28, 4, 2, '#ff9cc0'); rect(28, 28, 4, 2, '#ff9cc0'); // pink cheeks
    put(30, 28, '#843c68'); put(31, 28, '#843c68'); line(18, 31, 22, 31, '#843c68'); // a nostril and a smile
  });
}
/** The Parade Dragon: `x, y` is the middle of its head, `flip` faces left. `flying` makes it ripple; `rider` is a dye or -1. */
export function paradeDragon(ctx, x, y, clock, flip = false, flying = true, rider = -1) {
  const f = flip ? -1 : 1, N = flying ? 14 : 12, seg = [];
  const sizeOf = i => Math.max(0.45, 1.5 - i * 0.075);
  if (flying) { // it swims through the air: a travelling wave that grows toward the tail, every ring the same distance from the one before
    let px = x - f * 34, py = y + 6;
    for (let i = 0; i < N; i++) {
      const sz = sizeOf(i), gap = 20 * sz + 10, d = Math.abs(px - x), amp = 3 + Math.min(1, d / 260) * 24;
      const ty = y + 6 + Math.sin(clock * 0.085 - d * 0.02) * amp + Math.sin(clock * 0.04 - d * 0.007) * 8;
      const ny = i ? ty : py, dx = i ? Math.sqrt(Math.max(36, gap * gap - (ny - py) ** 2)) : 0;
      if (i) px -= f * dx;
      seg.push({ x: px, y: ny, sz }); py = ny;
    }
  } else { // at rest: it lies coiled up on the ground behind its head, breathing slowly
    const cx = x - f * 120, cy = y + 36, br = Math.sin(clock * 0.04) * 2;
    for (let i = 0; i < N; i++) {
      const sz = sizeOf(i);
      if (i < 2) { seg.push({ x: x - f * (34 + i * 26), y: y + 10 + i * 6 + br, sz }); continue; }
      const th = (i - 2) * 0.62 + 0.4, r = 74 - (i - 2) * 5.4;
      seg.push({ x: cx - f * Math.cos(th) * r * 0.9, y: cy + Math.sin(th) * r * 0.42 + br, sz });
    }
  }
  if (!flying) { ctx.fillStyle = 'rgba(30,20,50,0.25)'; ctx.fillRect(Math.round(x - f * 120 - 90), Math.round(y + 56), 180, 12); }
  for (let i = N - 1; i >= 0; i--) stamp(ctx, ring(i, seg[i].sz), seg[i].x, seg[i].y, 20, 22, flip); // tail first, head last
  const tail = seg[N - 1]; // a puff of tuft at the very end
  for (let k = 0; k < 3; k++) pixDisc(ctx, tail.x - f * (6 + k * 6), tail.y + (flying ? Math.sin(clock * 0.2 + k) * 4 : 0), 6 - k, RING[(k + 1) % 2][0][0][1]);
  if (rider >= 0) { const s = seg[2], img = picture(rider % DYE_COUNT, 1, 0, false, 1); ctx.save(); ctx.translate(Math.round(s.x / S) * S, Math.round((s.y - 10) / S) * S); if (flip) ctx.scale(-1, 1); ctx.drawImage(img, -16 * S, -31 * S - 6); ctx.restore(); }
  stamp(ctx, headSprite(clock % 200 > 192 ? 1 : 0), x, y, 20, 24, flip);
  for (const k of [0, 1]) { // two long whiskers that trail and wave
    ctx.fillStyle = '#ffffff';
    for (let j = 0; j < 9; j++) ctx.fillRect(Math.round((x + f * (36 - j * 5)) / S) * S, Math.round((y + 9 + k * 7 + Math.sin(clock * 0.15 + j * 0.7 + k * 2) * 5 + j * 1.5) / S) * S, S, S);
  }
}

// ---------------------------------------------------------------- turning to face where you are going
/** Draws sprite `c` (anchor ox, oy in cells) at (x, y) turned to face `ang` (radians, any direction), and mirrored instead of upside down when it faces left. `pivot` lifts the turning point above the anchor, in px. */
function turned(ctx, c, x, y, ox, oy, ang, pivot = 0, roll = Math.cos(ang) < 0 ? -1 : 1) {
  // `roll` is 1 with its back up (facing right) and -1 turned over (facing left): between the two it rolls about its own long axis, so it never pops
  const r = Math.abs(roll) < 0.1 ? (roll < 0 ? -0.1 : 0.1) : roll;
  ctx.save(); ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(x), Math.round(y)); ctx.translate(0, -pivot); ctx.rotate(ang); ctx.translate(0, pivot);
  ctx.scale(1, r);
  ctx.drawImage(c, -ox * S, -oy * S); ctx.restore();
}
/** Steps a roll value toward the side the animal is now facing (hysteresis so it doesn't flutter when it points straight up or down). `st` holds `roll` and `want`. */
export function rollStep(st, ang, dt = 1) {
  const c = Math.cos(ang);
  if (st.want === undefined) { st.want = c < 0 ? -1 : 1; st.roll = st.want; st.hist = []; }
  if (c < -0.2) st.want = -1; else if (c > 0.2) st.want = 1;
  st.roll += Math.max(-0.09 * dt, Math.min(0.09 * dt, st.want - st.roll));
  st.hist.unshift(st.roll); if (st.hist.length > 60) st.hist.pop();
  return st.roll;
}
/** The Cloudwing turned to face `ang`, whichever way that is; the rider stays put and the bird swings round under them. */
export function cloudwingTurned(ctx, x, y, t, ang, flying, part = 'all', roll) {
  const frame = flying ? [0, 1, 2, 1][Math.floor(t / 5) % 4] : 3, bob = flying ? Math.round(Math.sin(t * 0.12) * 1.4) * S + 6 : 0;
  if (part !== 'front') turned(ctx, birdPart('back', frame, flying), x, y - bob, BX, BY, ang, 42, roll);
  if (part !== 'back') turned(ctx, birdPart('front', frame, flying), x, y - bob, BX, BY, ang, 42, roll);
}
/** The Parade Dragon with someone on its neck at (rx, ry): it faces `ang`, and its long body follows the path the rider has flown (`trail`: screen points, nearest first), curving as it goes. */
export function dragonRide(ctx, rx, ry, trail, ang, clock, moving = true, rolls = null) {
  const rollOf = i => rolls?.length ? rolls[Math.min(rolls.length - 1, i * 3)] : undefined; // each ring rolls a moment after the one before it, so the turn travels down the body
  const dir = [Math.cos(ang), Math.sin(ang)], N = 14, sizes = Array.from({ length: N }, (_, i) => Math.max(0.45, 1.5 - i * 0.075));
  const gaps = sizes.map(sz => 20 * sz + 10), pts = [[rx, ry], ...trail];
  const along = d => { // the point `d` px back along the trail, going straight back if the trail has run out
    let left = d;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1], l = Math.hypot(bx - ax, by - ay);
      if (left <= l) { const u = l ? left / l : 0; return [ax + (bx - ax) * u, ay + (by - ay) * u]; }
      left -= l;
    }
    const [ex, ey] = pts[pts.length - 1], pe = pts[Math.max(0, pts.length - 2)], l = Math.hypot(ex - pe[0], ey - pe[1]);
    const ux = l > 1 ? (ex - pe[0]) / l : -dir[0], uy = l > 1 ? (ey - pe[1]) / l : -dir[1]; // (keep going the way the trail was going, away from the rider)
    return [ex + ux * left, ey + uy * left];
  };
  const seg = []; // segment 2 is under the rider; 0 and 1 are in front of it, along the heading
  let d = 0;
  for (let i = 2; i < N; i++) { if (i > 2) d += gaps[i - 1]; const [bx, by] = along(d); seg[i] = [bx, by]; }
  seg[1] = [rx + dir[0] * gaps[1], ry + dir[1] * gaps[1]]; seg[0] = [rx + dir[0] * (gaps[1] + gaps[0]), ry + dir[1] * (gaps[1] + gaps[0])];
  for (let i = 3; i < N; i++) { // a gentle wave that grows toward the tail, sideways to the body
    const dx = seg[i - 1][0] - seg[i][0], dy = seg[i - 1][1] - seg[i][1], l = Math.hypot(dx, dy) || 1, amp = Math.min(30, (i - 2) * 3.4) * (moving ? 1 : 0.4), w = Math.sin(clock * 0.12 - i * 0.55) * amp;
    seg[i] = [seg[i][0] - dy / l * w, seg[i][1] + dx / l * w];
  }
  const tilt = i => { const a = seg[Math.max(0, i - 1)], b = seg[Math.min(N - 1, i + 1)]; return Math.atan2(a[1] - b[1], a[0] - b[0]); };
  const tail = seg[N - 1];
  for (let k = 0; k < 3; k++) pixDisc(ctx, tail[0] - Math.cos(tilt(N - 1)) * (6 + k * 6), tail[1] - Math.sin(tilt(N - 1)) * (6 + k * 6), 6 - k, RING[(k + 1) % 2][0][0][1]);
  for (let i = N - 1; i >= 1; i--) turned(ctx, ring(i, sizes[i]), seg[i][0], seg[i][1], 20, 22, tilt(i), 3, ((c) => (c < 0 ? -1 : 1) * Math.max(0.62, Math.min(1, Math.abs(c) * 2.5)))(Math.cos(tilt(i))));
  // the head, turned to face the way it is going, with two whiskers streaming back from it
  const hr = rollOf(0) === undefined ? undefined : (rollOf(0) < 0 ? -1 : 1) * Math.max(0.4, Math.abs(rollOf(0)));
  turned(ctx, headSprite(clock % 200 > 192 ? 1 : 0), seg[0][0], seg[0][1], 20, 24, ang, 3, hr);
  ctx.save(); ctx.translate(Math.round(seg[0][0]), Math.round(seg[0][1])); ctx.rotate(ang); ctx.scale(1, hr === undefined ? (Math.cos(ang) < 0 ? -1 : 1) : (Math.abs(hr) < 0.1 ? 0.1 : hr));
  ctx.fillStyle = '#ffffff';
  for (const k of [0, 1]) for (let j = 0; j < 9; j++) ctx.fillRect(Math.round((36 - j * 5) / S) * S, Math.round((9 + k * 7 + Math.sin(clock * 0.15 + j * 0.7 + k * 2) * 5 + j * 1.5) / S) * S, S, S);
  ctx.restore();
}

// ---------------------------------------------------------------- the Cloud Whale
const WH = [['#ffffff', '#e8f0fc', '#c4d4f0', '#94a8d8'], '#5a6ea8'];
const THROAT = ['#f8f4fc', '#ece4f6', '#d4c8ec', '#b0a0d4'];
const RIDGE = ['#ffffff', '#f6faff', '#dce8fa', '#b0c4e8'];
function whaleBody(flipper) {
  return sprite('whale' + flipper, 100, 52, ({ put, line, rect, heap }) => {
    heap([[8, 15, 6.4, 5.4], [5, 8, 4.4, 4.6]], WH[0], WH[1], 3); // the flukes
    heap([[24, 29, 11, 9], [46, 26, 22, 13], [72, 28, 16, 11], [86, 31, 9, 8]], WH[0], WH[1], 5);
    heap([[58, 37, 26, 4.4]], THROAT, null, 2); // the pale throat
    heap([[64, 39 + (flipper ? 2 : 0), 9, 3.2]], WH[0], WH[1], 7); // a flipper
    if (true) { for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) put(82 + i, 25 + j, DARK); put(82, 25, '#ffffff'); rect(78, 29, 3, 2, '#ffa8c8'); }
    heap([[38, 14, 6, 3.8], [52, 12, 7, 3.6], [66, 14, 6, 3.8]], RIDGE, WH[1], 9); // a ridge of cloud along the back
  });
}
/** The Cloud Whale drifting: an easy ride for a few people. `riders` is a list of dyes. */
export function cloudWhale(ctx, x, y, clock, flip = false, riders = []) {
  const f = flip ? -1 : 1, bob = Math.sin(clock * 0.03) * 5, fl = Math.floor(clock / 24) % 2;
  stamp(ctx, whaleBody(fl), x, y + bob, 50, 26, flip);
  riders.forEach((r, i) => { const img = picture(r % DYE_COUNT, 1, 0, false, i % 3); ctx.save(); ctx.translate(Math.round(x + (-70 + i * 64)), Math.round(y + bob - 36)); ctx.drawImage(img, -48, -96 - 4); ctx.restore(); });
  for (let k = 0; k < 3; k++) { const u = ((clock * 0.5 + k * 40) % 120) / 120; pixDisc(ctx, x + f * (10 + k * 14), y + bob - 50 - u * 40, 6 * (1 - u) + 2, `rgba(244,249,255,${0.8 * (1 - u)})`); }
}
