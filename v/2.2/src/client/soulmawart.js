// THE SOULMAW's body (web only): not the Java game's worm but a SWARM of little skulls, bone and black and nothing
// else. Loose, they churn over the sand; they burst up out of it as a jagged shard of themselves, string out in a line to
// ram you or turn in a ring; spent, they drop in a heap round the one big skull. The attacks are the same
// (sim/osseon.js); this is only how it looks. Square pixels.

// k black, then four bone shades from light to dark
const PALETTE = { k: '#0e0a09', l: '#f4ecd6', b: '#d9cfb2', d: '#a89c80', e: '#6c6252' };
const SKULL = [
  '...kkkkkkk...',
  '..klllllbbk..',
  '.kllllbbbbbk.',
  'kllbbbbbbbbdk',
  'klbbbbbebbbdk',
  'klbkkkbkkkbdk',
  'kbkkkkbkkkkdk',
  'kbkkekbkkekdk',
  'kdbkkbdbkkbek',
  '.keebbkbbeek.',
  '..kdbkkkbdk..',
  '..klkbkbkdk..',
  '..kbkbkdkek..',
  '...kdddeek...',
  '....kkkkk....',
];
const CRACK = [[8, 1], [8, 2], [7, 3], [8, 4], [9, 4]];const made = new Map();

/** One small skull, `px` screen pixels to a dot. `look`: 0 whole, 1 cracked, 2 old and dull. */
function little(px, look) {
  const key = `${px},${look}`;
  let c = made.get(key);
  if (c) return c;
  c = Object.assign(document.createElement('canvas'), { width: 13 * px, height: SKULL.length * px });
  const g = c.getContext('2d');
  const dull = { l: 'd', b: 'd', d: 'e', e: 'e', k: 'k' };
  SKULL.forEach((row, j) => [...row].forEach((ch, i) => {
    if (!PALETTE[ch]) return;
    let own = look === 2 ? dull[ch] : ch;
    if (look === 1 && CRACK.some(([x, y]) => x === i && y === j)) own = 'k';
    g.fillStyle = PALETTE[own];
    g.fillRect(i * px, j * px, px, px);
  }));
  made.set(key, c);
  return c;
}
const rnd = (a, b) => {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const clamp = v => Math.max(0, Math.min(1, v));

/** Put a skull with its middle at (x, y), on the screen's block grid, with bone chips trailing it if asked. */
function put(g, x, y, px, look, trail = 0) {
  const image = little(px, look), X = Math.round(x / 2) * 2, Y = Math.round(y / 2) * 2;
  if (trail) {
    g.color(14, 10, 9, 150); g.fill(X - 6, Y - image.height / 2 - 6, 6, 4);
    g.color(168, 156, 128, 150); g.fill(X + 2, Y - image.height / 2 - 12, 4, 4);
  }
  g.ctx.drawImage(image, X - Math.round(image.width / 2), Y - Math.round(image.height / 2));
}

const shade = (g, x, y, w) => {
  g.color(0, 0, 0, 80);
  g.fill(x - w / 2, y - 8, w, 16);
  g.fill(x - w / 2 + 14, y - 14, w - 28, 28);
};

/** A splinter of bone: a short stepped line, black under, pale over. */
function splinter(g, x, y, dx, dy, long) {
  for (let i = 0; i < long; i++) { g.color(14, 10, 9); g.fill(Math.round(x + dx * i * 6) - 4, Math.round(y + dy * i * 6) - 4, 10, 10); }
  for (let i = 0; i < long; i++) { g.color(...(i > long - 3 ? [244, 236, 214] : [168, 156, 128])); g.fill(Math.round(x + dx * i * 6) - 2, Math.round(y + dy * i * 6) - 2, i > long - 3 ? 4 : 6, i > long - 3 ? 4 : 6); }
}

/**
 * Up out of the sand at (x, y): a jagged shard of the swarm, a different shape every time (`seed`). `rise` (0 to 1) is
 * how far it has come up.
 */
export function drawShard(g, x, y, seed, rise, clock) {
  const foot = y + 28;
  shade(g, x, foot, 210);
  if (rise <= 0) return;
  const parts = [];
  const prongs = 3 + Math.floor(rnd(seed, 1) * 3);
  for (let p = 0; p < prongs; p++) {
    // each prong leans its own way; the first is the tallest
    const a = -Math.PI / 2 + (rnd(seed, 10 + p) - 0.5) * (p ? 2.3 : 0.7);
    const long = (p ? 70 : 170) + rnd(seed, 20 + p) * (p ? 100 : 90);
    const dx = Math.cos(a), dy = Math.sin(a), base = (rnd(seed, 30 + p) - 0.5) * 90;
    const n = Math.max(3, Math.round(long / 21));
    for (let i = 0; i < n; i++) {
      const k = i / n, wide = Math.max(1, Math.round((1 - k) * 3.2));
      for (let j = 0; j < wide; j++) {
        const jag = (rnd(seed + p * 97, i * 7 + j) - 0.5) * 14;
        const side = (j - (wide - 1) / 2) * 19 + jag;
        parts.push({ x: x + base + dx * long * k - dy * side, y: foot - 8 + dy * long * k + dx * side, n: p * 100 + i * 5 + j, tip: i === n - 1 });
      }
    }
    // the point of it
    splinter(g, x + base + dx * long * rise * 0.9, foot - 8 + dy * long * rise * 0.9, dx, dy, Math.round(6 * rise));
  }
  parts.sort((a, b) => a.y - b.y);
  for (const s of parts) {
    const sy = foot - (foot - s.y) * rise + Math.sin(clock * 0.3 + s.n) * 1.5;
    if (sy > foot + 8) continue;
    put(g, x + (s.x - x) * (0.5 + rise * 0.5), sy, s.tip ? 1 : 2, rnd(seed, s.n) < 0.2 ? 1 : rnd(seed, s.n + 1) < 0.25 ? 2 : 0);
  }
  // the sand it broke through
  for (let k = 0; k < 14; k++) {
    const side = (rnd(seed, 50 + k) - 0.5) * 190;
    splinter(g, x + side, foot + 4 + rnd(seed, 70 + k) * 10, Math.sign(side) * 0.6, -0.8, 1 + (k % 2));
  }
}
/** Loose and churning round (x, y). `big` when it is up to something. */
export function drawCloud(g, x, y, big, clock) {
  const n = big ? 48 : 36;
  shade(g, x, y + 20, big ? 170 : 130);
  const list = [];
  for (let k = 0; k < n; k++) {
    const way = k % 3 === 0 ? -1 : 1, a = clock * (0.025 + rnd(k, 5) * 0.05) * way + rnd(k, 6) * Math.PI * 2;
    const r = 12 + rnd(k, 7) * (big ? 80 : 58), up = 20 + rnd(k, 8) * 44 + Math.sin(clock * 0.08 + k) * 8;
    list.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * 0.55 - up, depth: Math.sin(a), k });
  }
  list.sort((a, b) => a.depth - b.depth); // the far ones behind, and smaller
  for (const s of list) put(g, s.x, s.y, s.depth > -0.2 ? 2 : 1, s.k % 6 === 0 ? 1 : s.depth > -0.2 ? 0 : 2, s.depth > 0.6);
}
/** Wound up into a turning ring, about to throw the soul wave. */
export function drawRing(g, x, y, clock) {
  shade(g, x, y + 20, 190);
  const list = [];
  for (let k = 0; k < 30; k++) {
    const a = clock * 0.07 + k / 30 * Math.PI * 2, r = 86 + (k % 2) * 16;
    list.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * 0.55 - 28, depth: Math.sin(a), k });
  }
  list.sort((a, b) => a.depth - b.depth);
  for (const s of list) put(g, s.x, s.y, 2, s.k % 5 === 0 ? 1 : 0);
}
/** Strung out in one line behind the leader, going the way (dx, dy), for the charge. */
export function drawLine(g, x, y, dx, dy, clock) {
  const list = [];
  for (let k = 0; k < 14; k++) {
    const back = k * 24, sx = x - dx * back, sy = y - dy * back;
    shade(g, sx, sy + 8, 34);
    list.push({ x: sx + Math.sin(clock * 0.4 + k) * 1.5, y: sy - 22 + Math.cos(clock * 0.4 + k * 2) * 1.5, k });
  }
  list.sort((a, b) => a.y - b.y || b.k - a.k);
  for (const s of list) put(g, s.x, s.y, s.k === 0 ? 3 : 2, s.k % 4 === 1 ? 1 : 0, s.k > 11);
}
/** Spent: they lie in a heap, dull, round one big skull at (x, y). That one is the core. */
export function drawSpent(g, x, y, t, clock) {
  const fall = clamp(t / 18);
  for (let k = 0; k < 48; k++) {
    const a = rnd(k, 9) * Math.PI * 2, r = 46 + rnd(k, 10) * 96;
    const sx = x + Math.cos(a) * r, sy = y + Math.sin(a) * r * 0.6;
    const twitch = (clock + k * 31) % 90 < 6 ? -2 : 0;
    put(g, sx, sy - (1 - fall) * (60 + rnd(k, 11) * 90) + twitch, k % 4 === 0 ? 1 : 2, 2);
  }
  const lift = Math.round(Math.sin(clock * 0.08) * 4) - 6, out = 44 + Math.floor(clock / 10) % 2 * 6;
  g.color(14, 10, 9, 150); g.fill(x - out + 6, y + lift - out + 6, out * 2 - 12, out * 2 - 12);
  g.color(244, 236, 214); // corners closing in on it
  for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    g.fill(x + i * out - (i > 0 ? 16 : 0), y + lift + j * out - (j > 0 ? 4 : 0), 16, 4);
    g.fill(x + i * out - (i > 0 ? 4 : 0), y + lift + j * out - (j > 0 ? 16 : 0), 4, 16);
  }
  put(g, x, y + lift, 5, 1);
}

/** The end of it: every skull flung wide, dropping and going dull. `t` runs from 0 to 130. */
export function drawBurstApart(g, x, y, t, clock) {
  const p = clamp(t / 130), was = g.ctx.globalAlpha;
  g.ctx.globalAlpha = was * clamp((1 - p) * 1.8);
  for (let k = 0; k < 64; k++) {
    const a = rnd(k, 12) * Math.PI * 2, v = 1 + rnd(k, 13) * 3, from = rnd(k, 16) * 50;
    const sx = x + Math.cos(a) * (from + v * t), ground = y + 24 + rnd(k, 14) * 60;
    const sy = Math.min(ground, y - 50 + Math.sin(a) * (from + v * t) + 0.045 * t * t);
    put(g, sx, sy, 2, t > 40 + rnd(k, 15) * 50 ? 2 : (clock + k) % 8 < 4 ? 1 : 0);
  }
  g.ctx.globalAlpha = was;
}