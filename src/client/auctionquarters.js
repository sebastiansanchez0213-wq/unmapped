// The nine quarters of the Auction Moon: what each is paved with, the colours of its walls and awnings, what grows or
// lies about in it, and the great thing standing in its square. Drawing only; square dots, no circles.

import { hash, open, quarterAt as quarterOf } from '../sim/auction.js';

const smooth = (x, y, s, seed) => {
  const i = Math.floor(x / s), j = Math.floor(y / s), fx = x / s - i, fy = y / s - j, v = (a, b) => hash(a + seed, b - seed);
  return (v(i, j) * (1 - fx) + v(i + 1, j) * fx) * (1 - fy) + (v(i, j + 1) * (1 - fx) + v(i + 1, j + 1) * fx) * fy;
};

// street, its second colour, roofs, walls, awnings, the colour of its name, what is scattered, how it is paved
const look = (street, other, roofs, wall, awning, name, things, paving) => ({ street, other, roofs, wall, awning, name, things, paving });
export const LOOKS = [
  look([92, 48, 140], [160, 90, 220], [[44, 16, 70], [60, 20, 80], [34, 20, 76]], ['#5a2c90', '#7a30a0', '#43308c', '#8c3890'], ['#e060e0', '#9060f0', '#f080c0', '#60c0f0'], [240, 160, 255], 'crystal', 'diamond'),
  look([150, 196, 224], [224, 244, 252], [[70, 110, 160], [90, 130, 180], [190, 220, 236]], ['#4880b8', '#5c9cc8', '#3c6ca8', '#70b0d0'], ['#f8fcff', '#60c8e8', '#a8a0f0', '#3890d0'], [210, 245, 255], 'ice', 'ice'),
  look([190, 140, 48], [240, 200, 90], [[110, 40, 50], [90, 30, 60], [130, 60, 40]], ['#a03848', '#8c2c58', '#b05830', '#782c68'], ['#ffd650', '#f0f0d8', '#e04858', '#30a890'], [255, 222, 110], 'coin', 'tile'),
  look([58, 122, 66], [92, 164, 80], [[20, 60, 44], [30, 76, 40], [16, 50, 54]], ['#2c7850', '#3c8844', '#1c6860', '#587c30'], ['#f07890', '#f8d050', '#70d890', '#f09840'], [150, 255, 150], 'flower', 'moss'),
  look([30, 34, 58], [52, 44, 82], [[14, 10, 30], [24, 10, 36], [10, 18, 34]], ['#2c2450', '#3a1c48', '#1c2c48', '#40244c'], ['#40e8c0', '#e050c0', '#90f050', '#5080ff'], [110, 255, 210], 'mushroom', 'moss'),
  look([28, 126, 132], [70, 190, 184], [[10, 54, 74], [14, 66, 88], [24, 44, 80]], ['#185c80', '#1c7480', '#245090', '#2c8870'], ['#f07860', '#f8f0c0', '#40d0d8', '#f8b048'], [120, 250, 240], 'shell', 'glass'),
  look([46, 56, 104], [66, 80, 140], [[18, 22, 56], [14, 30, 58], [24, 22, 56]], ['#1e2c66', '#1a3470', '#2a2868', '#2c3470'], ['#2c5cb8', '#1c8098', '#4a48b0', '#3878c8'], [150, 190, 255], 'pebble', 'ripple'),
  look([150, 52, 56], [206, 96, 62], [[64, 16, 36], [80, 24, 30], [52, 12, 46]], ['#8c2438', '#a83c30', '#701c50', '#b05028'], ['#ffb040', '#f8e8b8', '#e03850', '#f07030'], [255, 170, 100], 'paper', 'cobble'),
  look([134, 86, 52], [178, 116, 58], [[54, 40, 36], [70, 46, 30], [40, 42, 46]], ['#7c4424', '#5c5450', '#8c5c20', '#3c5c58'], ['#e89830', '#70a8a0', '#d05c30', '#c8c0a8'], [255, 186, 96], 'scrap', 'plate'),
];

// the traders' coats in each quarter, always across the colour wheel from its ground: outline, deep, shade, body,
// light, shine, and the glow of their markings
const WARM = ['#2a0c04', '#8c3808', '#c05c10', '#f08820', '#ffc450', '#fff0b0', '#60fff0'];
const ROSE = ['#24041c', '#701050', '#a81c6c', '#e03888', '#ff80b8', '#ffd8ec', '#fff080'];
const JADE = ['#02180c', '#08603c', '#0c8c54', '#20bc6c', '#70ec98', '#d8ffe0', '#ffe060'];
const SKY = ['#041028', '#0c3c80', '#105cb0', '#1c88e0', '#58c0ff', '#d0f4ff', '#ffd050'];
const PLUM = ['#160428', '#44107c', '#641ca8', '#8c30d8', '#c070ff', '#ecd0ff', '#70fff0'];
const BLOOD = ['#240404', '#7c0c14', '#b4141c', '#e82c28', '#ff7460', '#ffd8c8', '#80f0ff'];
const PEARL = ['#181428', '#8880a8', '#b8b0d0', '#e8e4f4', '#ffffff', '#ffffff', '#ff60b0'];
export const COATS = [
  [WARM, JADE, PEARL], // on violet
  [BLOOD, PLUM, ROSE], // on ice white
  [SKY, PLUM, JADE], // on gold
  [ROSE, PLUM, WARM], // on green
  [WARM, PEARL, ROSE], // on the dark
  [BLOOD, WARM, ROSE], // on teal
  [WARM, ROSE, JADE], // on navy
  [SKY, JADE, PEARL], // on red
  [SKY, JADE, PLUM], // on rust
  Array(3).fill(['#2c1c04', '#8c5c08', '#c89018', '#f8c830', '#ffe878', '#fffce0', '#ffffff']), // the golden trader's
];

/** The colour of one dot of ground at (X, Y). */
export function groundColour(q, X, Y, street, under) {
  const L = LOOKS[q], r = hash(X, Y);
  // (every line and joint here is a whole block wide, BLOCK = 12 in auctionart.js, so that none is lost between blocks)
  if (!street) { // roofs, in courses
    const bx = Math.floor((X + smooth(0, Y, 200, 3) * 120) / 192), by = Math.floor(Y / 156), base = L.roofs[Math.floor(hash(bx, by) * 3)];
    const k = Y % 156 < 12 || X % 192 < 12 ? 0.55 : Y % 36 < 12 ? 0.8 : r > 0.985 ? 1.5 : 1;
    return base.map(v => v * k);
  }
  let k = 0.9 + smooth(X, Y, 210, 7) * 0.2, c = L.street;
  if (smooth(X, Y, 150, 19) > 0.62) c = L.other; // patches of the second colour
  if (L.paving === 'ripple') { const s = Math.sin(Y / 18 + Math.sin(X / 90) * 2 + smooth(X, Y, 120, 31) * 8); k += s > 0.75 ? 0.11 : s < -0.85 ? -0.08 : 0; }
  else if (L.paving === 'cobble') { const row = Math.floor(Y / 48), x = X + (row % 2) * 24 + Math.floor(hash(row, 5) * 2) * 12; if (Y % 48 < 12 || x % 60 < 12) k *= 0.66; else { if (Y % 48 < 24) k *= 1.18; if (hash(Math.floor(x / 60), row) > 0.72) c = L.other; } }
  else if (L.paving === 'plate') { const px = X % 96, py = Y % 96; if (px < 12 || py < 12) k *= 0.66; else if ((px === 24 || px === 72) && (py === 24 || py === 72)) k *= 1.4; else if (smooth(X, Y, 90, 41) > 0.66) c = [150, 62, 34]; else if ((X + Y) / 12 % 2 && hash(Math.floor(X / 96), Math.floor(Y / 96)) < 0.3) k *= 1.2; }
  else if (L.paving === 'tile') { const t = (Math.floor(X / 72) + Math.floor(Y / 72)) % 2; c = t ? L.other : L.street; if (X % 72 < 12 || Y % 72 < 12) k *= 0.6; else if (Math.abs(X % 72 - 36) + Math.abs(Y % 72 - 36) <= 12) c = t ? [180, 60, 60] : [250, 232, 160]; }
  else if (L.paving === 'diamond') { const a = Math.floor((X + Y) / 96), b = Math.floor((X - Y) / 96 + 4096); c = (a + b) % 2 ? L.street : [118, 62, 172]; if ((X + Y) % 96 === 0 || (X - Y + 96000) % 96 === 0) { c = L.other; k = 1; } }
  else if (L.paving === 'ice') { const crack = Math.abs(smooth(X, Y, 108, 53) - 0.5); if (crack < 0.035) { c = [255, 255, 255]; k = 1; } else if ((X - Y + 60000) % 216 < 24 && r < 0.7) c = L.other; if (r > 0.985) { c = [255, 255, 255]; k = 1.1; } }
  else if (L.paving === 'moss') { const m = smooth(X, Y, 48, 67); k += m > 0.66 ? 0.16 : m < 0.3 ? -0.14 : 0; if (r > 0.95) { c = L.other; k = 1.25; } }
  else if (L.paving === 'glass') { // glass floor over moving water, framed in planks
    if (X % 240 < 36 || Y % 192 < 24) { c = [150, 108, 66]; k = Y % 48 === 0 || X % 240 === 0 ? 0.65 : 1; }
    else { const w = Math.sin(X / 36 + Math.sin(Y / 60) * 2) + Math.sin(Y / 24); if (w > 1.45) { c = [190, 250, 240]; k = 1; } else if (w < -1.2) k *= 0.72; }
  }
  if (r < 0.02) k -= 0.1;
  if (under) k *= 0.66; // the shadow under a wall
  // kept calm: the paving is half faded into the quarter's one colour and a shade down, so whoever stands on it stands out
  const flat = under ? 0.66 : 1;
  return c.map((v, i) => Math.min(255, (v * k * 0.55 + L.street[i] * flat * 0.45) * 0.82));
}

// what drifts in the air of each quarter: colours, how fast it falls (below 0 it rises), how it sways, and its size
const DRIFT = [['#f8d0ff', 0.25, 10, 4], ['#ffffff', 1.1, 26, 5], ['#fff0a0', 0.6, 8, 4], ['#ffa8c8', 0.7, 40, 6], ['#70ffd8', -0.45, 30, 5],
  ['#d0ffff', -0.9, 12, 5], ['#c0d8ff', 0.3, 18, 4], ['#ffc040', -0.7, 24, 5], ['#e8a860', 0.35, 46, 4]];
/** Snow, petals, spores, bubbles, embers: sixty bits over the screen, moving with the ground under them. */
export function drift(g, q, cx, cy, W, H, clock) {
  const [col, fall, sway, size] = DRIFT[q], wrap = (v, m) => ((v % m) + m) % m;
  g.fillStyle = col;
  for (let k = 0; k < 60; k++) {
    const x = wrap(hash(k, 71) * (W + 80) - cx + Math.sin(clock * 0.02 + k) * sway, W + 80) - 40;
    const y = wrap(hash(k, 72) * (H + 80) - cy + clock * fall * (0.6 + hash(k, 73)), H + 80) - 40;
    const s = k % 5 ? size : size + 3;
    g.globalAlpha = 0.45 + 0.5 * Math.abs(Math.sin(clock * 0.03 + k * 2));
    g.fillRect(Math.round(x / 3) * 3, Math.round(y / 3) * 3, s, s);
  }
  g.globalAlpha = 1;
}

/** What grows or lies about in one square of ground: sparse, bright, and never in the way. */
export function scatter(R, ax, ay, SIZE, N, P) {
  const x0 = ax * SIZE, y0 = ay * SIZE;
  for (let n = 0; n < 34; n++) {
    const h = k => hash(ax * 131 + n, ay * 57 + k), x = Math.floor(h(1) * (N - 12)) + 6, y = Math.floor(h(2) * (N - 16)) + 12;
    const X = x0 + x * P, Y = y0 + y * P, q = quarterOf(X, Y);
    if (!open(X, Y) || !open(X, Y - 30)) continue;
    const s = Math.floor(h(4) * 3), L = LOOKS[q], col = L.awning[Math.floor(h(5) * L.awning.length)];
    if (L.things === 'crystal') { R(x - 4, y + 1, 11, 2, col + '55'); for (const [dx, tall] of [[0, 7 + s * 2], [-3, 4 + s], [4, 3 + s]]) { R(x + dx - 1, y - tall, 4, tall + 1, '#14081c'); R(x + dx, y - tall + 1, 2, tall, col); R(x + dx, y - tall + 1, 1, tall - 2, '#ffffffaa'); } }
    else if (L.things === 'ice') { if (h(3) < 0.5) { R(x - 5, y, 12, 3, '#ffffff'); R(x - 3, y - 2, 7, 2, '#ffffff'); R(x - 5, y + 2, 12, 1, '#90b8d8'); } else { R(x, y - 6 - s, 3, 7 + s, '#ffffff'); R(x + 1, y - 5 - s, 1, 5, '#70c8f0'); R(x - 3, y - 1, 2, 3, '#d0f0ff'); R(x + 4, y - 2, 2, 4, '#d0f0ff'); } }
    else if (L.things === 'coin') { for (let k = 0; k < 2 + s; k++) { R(x + k * 3, y - (k % 2), 3, 2, '#7c4c10'); R(x + k * 3, y - (k % 2) - 1, 3, 1, '#fff0a0'); R(x + k * 3, y - (k % 2), 2, 1, '#ffd650'); } if (h(3) < 0.15) { R(x, y - 6, 4, 4, '#e04858'); R(x + 1, y - 5, 1, 1, '#ffffff'); } }
    else if (L.things === 'flower') { for (let k = 0; k < 3 + s; k++) { const fx = x + Math.floor(h(10 + k) * 12) - 6, fy = y + Math.floor(h(20 + k) * 8) - 4; R(fx, fy, 1, 4, '#1c5c30'); R(fx - 1, fy - 1, 3, 1, col); R(fx, fy - 2, 1, 3, col); R(fx, fy - 1, 1, 1, '#fff8c0'); } R(x - 5, y + 3, 11, 2, '#2c7c3c'); }
    else if (L.things === 'mushroom') { for (const [dx, big] of [[0, 1], [6, 0], [-5, 0]]) { const w = big ? 9 + s : 5, tall = big ? 7 + s : 4; R(x + dx - w, y + 1, w * 2, 2, col + '33'); R(x + dx - 1, y - tall + 2, 3, tall - 1, '#d8d0e8'); R(x + dx - (w >> 1) - 1, y - tall - 1, w + 2, 4, '#0a0818'); R(x + dx - (w >> 1), y - tall, w, 2, col); R(x + dx - (w >> 1) + 1, y - tall - 2, w - 2, 2, col); R(x + dx - 1, y - tall - 1, 1, 1, '#ffffff'); } }
    else if (L.things === 'shell') { if (h(3) < 0.5) { R(x - 2, y - 2, 6, 5, '#08303c'); R(x - 1, y - 1, 4, 3, col); R(x, y - 1, 1, 3, '#ffffff99'); R(x + 2, y - 1, 1, 3, '#00000040'); } else { R(x - 3, y, 7, 2, '#f8a070'); R(x - 1, y - 2, 3, 6, '#f8a070'); R(x, y, 1, 1, '#fff0d0'); } }
    else if (L.things === 'paper') { if (h(3) < 0.35) { R(x - 4, y - 8, 9, 10, '#300c18'); R(x - 3, y - 7, 7, 8, col); R(x - 1, y - 7, 3, 8, '#ffe890'); R(x - 3, y - 8, 7, 1, '#ffd650'); R(x, y + 2, 1, 3, '#ffd650'); R(x - 8, y + 1, 17, 3, '#ffb04033'); } else for (let k = 0; k < 5; k++) R(x + Math.floor(h(10 + k) * 14) - 7, y + Math.floor(h(20 + k) * 10) - 5, 2, 1, k % 2 ? '#ffd650' : col); }
    else if (L.things === 'scrap') { if (h(3) < 0.5) { R(x - 3, y - 3, 8, 8, '#2c1c14'); for (const [dx, dy] of [[-1, -2], [2, -2], [-2, 0], [3, 0], [-1, 2], [2, 2]]) R(x + dx, y + dy, 2, 2, '#c87c3c'); R(x, y, 2, 2, '#241810'); } else { R(x - 5, y, 13, 3, '#24201c'); R(x - 4, y, 11, 1, '#b0b8b8'); R(x - 1, y - 4, 4, 4, '#d05c30'); R(x - 1, y - 4, 4, 1, '#f8a060'); } }
    else { R(x, y + 1, s + 3, s + 1, '#00000040'); R(x, y, s + 2, s + 1, '#575092'); R(x, y, s + 1, 1, '#8078c0'); if (h(3) < 0.15) { R(x + 6, y - 2, 2, 4, '#80e0e8'); R(x + 8, y, 2, 2, '#50a8d0'); R(x + 3, y + 3, 9, 2, '#50c8e044'); } }
  }
}

// ---- the landmarks ----

const INK = '#100818';
const made = new Map();
/** The great thing in quarter q's square, 130 by 160 dots, its foot on the bottom row; three frames. */
export function landmark(q, frame) {
  const key = q * 3 + frame;
  if (made.has(key)) return made.get(key);
  const c = Object.assign(document.createElement('canvas'), { width: 130, height: 160 }), ctx = c.getContext('2d');
  const R = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const B = (x, y, w, h, col) => { R(x - 1, y - 1, w + 2, h + 2, INK); R(x, y, w, h, col); R(x, y, w, 2, '#ffffff66'); R(x, y, 2, h, '#ffffff33'); R(x + w - 3, y + 2, 3, h - 2, '#00000040'); R(x, y + h - 3, w, 3, '#00000040'); };
  const spark = n => { for (let k = 0; k < n; k++) { const x = 8 + hash(k, q * 7 + frame) * 112, y = 8 + hash(q + frame, k) * 120; R(x, y - 2, 1, 5, '#ffffffcc'); R(x - 2, y, 5, 1, '#ffffffcc'); } };
  R(8, 152, 114, 6, '#00000055');
  if (q === 0) { // a cluster of crystals taller than a house
    B(18, 138, 94, 16, '#4c2870');
    [[65, 130, 22, '#d060f0'], [40, 96, 18, '#8860f8'], [90, 104, 18, '#f070c8'], [25, 62, 14, '#60c0f8'], [108, 52, 13, '#c878ff'], [53, 58, 11, '#f8a0e8']].forEach(([x, tall, w, col]) => {
      for (let j = 0; j < tall; j++) { const half = j > tall - w ? (tall - j) / 2 : w / 2, y = 140 - j; R(x - half - 1, y, half * 2 + 2, 1, INK); R(x - half, y, half * 2, 1, col); R(x - half, y, half * 0.7, 1, '#ffffff55'); R(x + half * 0.4, y, half * 0.6, 1, '#00000040'); }
      R(x - 2, 140 - tall * 0.7, 2, tall * 0.4, '#ffffffaa');
    });
    spark(9);
  } else if (q === 1) { // a spire of ice
    B(24, 140, 82, 14, '#8cc0e0');
    for (let j = 0; j < 132; j++) { const half = 30 * (1 - j / 140) + Math.sin(j / 5) * 3, y = 142 - j; R(65 - half - 1, y, half * 2 + 2, 1, '#1c4870'); R(65 - half, y, half * 2, 1, j % 22 < 3 ? '#ffffff' : '#a8dcf4'); R(65 - half, y, half * 0.6, 1, '#e8fcff'); R(65 + half * 0.35, y, half * 0.65, 1, '#5898c8'); }
    for (const [x, tall] of [[24, 46], [40, 30], [96, 52], [110, 28]]) for (let j = 0; j < tall; j++) { const half = 8 * (1 - j / tall) + 1; R(x - half, 144 - j, half * 2, 1, j % 9 < 2 ? '#ffffff' : '#88c8ec'); R(x + half - 2, 144 - j, 2, 1, '#4880b0'); }
    spark(14);
  } else if (q === 2) { // a golden scale heaped with coins
    B(30, 136, 70, 18, '#8c2c48'); B(40, 128, 50, 10, '#b08020'); B(60, 36, 10, 94, '#f0c040');
    const tip = [-4, 0, 4][frame];
    for (let x = 14; x < 116; x += 2) R(x, 36 + (x - 65) / 51 * tip, 2, 6, '#ffd650');
    for (const [x, side] of [[20, -1], [110, 1]]) {
      const y = 36 + side * tip;
      for (let j = 0; j < 46; j++) { R(x - j * 0.32, y + 6 + j, 1, 1, '#c89830'); R(x + j * 0.32, y + 6 + j, 1, 1, '#c89830'); }
      B(x - 18, y + 52, 36, 7, '#f0c040');
      for (let k = 0; k < 40; k++) { const cx = x - 15 + hash(k, side + 3) * 28, cy = y + 50 - hash(side + 5, k) * 12 * (1 - Math.abs(cx - x) / 18); R(cx - 1, cy - 1, 5, 4, '#7c4c10'); R(cx, cy, 3, 2, k % 3 ? '#ffd650' : '#fff0a0'); }
    }
    B(56, 18, 18, 18, '#f0c040'); R(61, 23, 8, 8, '#e04858'); R(63, 25, 2, 2, '#ffffff'); spark(8);
  } else if (q === 3) { // an old tree heavy with blossom
    B(20, 142, 90, 12, '#685040');
    for (let j = 0; j < 74; j++) { const half = 9 + Math.max(0, 16 - j) * 0.9 + Math.sin(j / 7) * 2; R(65 - half - 1, 142 - j, half * 2 + 2, 1, INK); R(65 - half, 142 - j, half * 2, 1, '#7c5030'); R(65 - half, 142 - j, 4, 1, '#a87448'); if (j % 9 < 2) R(65 - half + 6, 142 - j, half, 1, '#4c2c1c'); }
    const leaves = [[65, 46, 44, 32], [32, 70, 28, 20], [100, 66, 28, 22], [52, 24, 30, 20], [86, 32, 26, 18]];
    for (const [x, y, rx, ry] of leaves) for (let j = -ry; j <= ry; j += 4) { const half = Math.round(rx * Math.sqrt(1 - (j / ry) ** 2) / 4) * 4; R(x - half - 1, y + j - 1, half * 2 + 2, 6, '#0c3820'); }
    for (const [x, y, rx, ry] of leaves) for (let j = -ry; j <= ry; j += 4) { const half = Math.round(rx * Math.sqrt(1 - (j / ry) ** 2) / 4) * 4; R(x - half, y + j, half * 2, 4, j < -ry / 3 ? '#70d060' : j < ry / 3 ? '#48a848' : '#2c7c3c'); }
    for (let k = 0; k < 90; k++) { const x = 16 + hash(k, 3) * 98, y = 10 + hash(k, 4) * 76; if (ctx.getImageData(x, y, 1, 1).data[3] > 200) { const col = ['#ff90b0', '#ffe070', '#ffffff'][k % 3]; R(x - 1, y, 3, 1, col); R(x, y - 1, 1, 3, col); } }
    for (let k = 0; k < 7; k++) R(24 + hash(k, frame) * 84, 96 + hash(frame, k) * 44, 2, 2, '#ff90b0');
  } else if (q === 4) { // the great mushroom
    for (let j = 0; j < 80; j++) { const half = 13 + Math.max(0, 14 - j) * 0.8 - Math.sin(j / 26) * 4; R(65 - half - 1, 154 - j, half * 2 + 2, 1, INK); R(65 - half, 154 - j, half * 2, 1, '#c8c0e0'); R(65 - half, 154 - j, 4, 1, '#f0ecff'); R(65 + half - 6, 154 - j, 6, 1, '#8880a8'); }
    for (let j = 0; j < 52; j++) { const half = 62 * Math.sqrt(Math.min(1, (j + 4) / 46)); R(65 - half - 1, 24 + j, half * 2 + 2, 1, INK); R(65 - half, 24 + j, half * 2, 1, j < 12 ? '#50f8d0' : j < 36 ? '#20c0b0' : '#107888'); }
    B(8, 76, 114, 6, '#e050c0');
    for (let x = 12; x < 120; x += 6) R(x, 83, 2, 8 + hash(x, 2) * 6, '#90f0e0');
    for (let k = 0; k < 14; k++) { const x = 20 + hash(k, 8) * 84, y = 32 + hash(k, 9) * 34, s = 4 + (k + frame) % 3 * 2; R(x, y, s + 2, s, '#e8fff8'); R(x + 1, y - 1, s, s + 2, '#e8fff8'); }
    for (const [x, col] of [[20, '#e050c0'], [108, '#90f050']]) { R(x - 2, 134, 4, 20, '#c8c0e0'); B(x - 11, 124, 22, 10, col); R(x - 6, 127, 3, 3, '#ffffff'); }
    spark(10);
  } else if (q === 5) { // a boat that sails under glass, and its mast
    B(10, 124, 110, 16, '#8c5c30'); B(22, 140, 86, 12, '#6c4020');
    for (let x = 14; x < 116; x += 10) R(x, 126, 2, 12, '#00000040'); R(10, 130, 110, 3, '#ffd650');
    B(62, 14, 6, 110, '#a87448');
    const sway = [-2, 0, 2][frame];
    for (let j = 0; j < 82; j++) { const wide = 8 + j * 0.62; R(70, 24 + j, wide + Math.sin(j / 18) * 4 + sway, 1, j % 20 < 10 ? '#f07860' : '#f8f0c0'); R(70 + wide + Math.sin(j / 18) * 4 + sway, 24 + j, 2, 1, INK); R(60 - wide * 0.6, 36 + j * 0.85, wide * 0.6, 1, j % 20 < 10 ? '#40d0d8' : '#f8f0c0'); }
    B(66, 4, 24, 12, '#f8b048');
    for (const x of [24, 42, 94]) { B(x, 112, 10, 12, '#185c80'); R(x + 3, 115, 4, 5, '#ffe890'); }
    for (let k = 0; k < 16; k++) R(6 + hash(k, frame) * 116, 150 + hash(frame, k) * 8, 8, 2, '#bffaf0');
  } else if (q === 6) { // the auction house's own fountain of light
    B(12, 134, 106, 20, '#4c64b0'); B(20, 128, 90, 8, '#2c3870');
    R(24, 130, 82, 4, '#70d8f0');
    B(56, 82, 18, 48, '#6a80d0'); B(34, 76, 62, 8, '#4c64b0'); R(38, 76, 54, 3, '#a8e8ff'); B(59, 42, 12, 34, '#6a80d0'); B(46, 36, 38, 7, '#4c64b0');
    for (const side of [-1, 1]) for (let j = 0; j < 90; j += 3) { const x = 65 + side * (8 + j * 0.42), y = 30 - Math.sin(Math.min(1, j / 40) * Math.PI) * 14 + Math.max(0, j - 30) * 1.55; if (y < 130) R(x, y, 3, 5 + (j + frame * 3) % 6, (j / 3 + frame) % 3 ? '#70d8f0' : '#e8fcff'); }
    B(58, 16, 14, 18, '#e8c060'); R(62, 21, 6, 8, '#80e0e8'); spark(10);
  } else if (q === 7) { // the great lantern
    B(38, 144, 54, 10, '#5c1c28'); B(60, 122, 10, 22, '#8c4020'); B(34, 114, 62, 9, '#ffd650');
    for (let j = 0; j < 86; j++) { const half = 26 + Math.sin(j / 86 * Math.PI) * 30, y = 28 + j; R(65 - half - 1, y, half * 2 + 2, 1, INK); R(65 - half, y, half * 2, 1, '#e03850'); R(65 - half * 0.62, y, half * 1.24, 1, '#ff7030'); R(65 - half * 0.28, y, half * 0.56, 1, frame === 1 ? '#fff0b0' : '#ffd670'); if (j % 14 === 0) R(65 - half, y, half * 2, 2, '#8c1c38'); }
    for (const x of [44, 65, 86]) R(x, 30, 2, 82, '#8c1c3888');
    B(36, 20, 58, 9, '#ffd650'); B(52, 8, 26, 12, '#b05028');
    for (const x of [30, 98]) for (let j = 0; j < 34; j++) R(x + Math.sin(j / 6 + frame * 2) * 2, 118 + j, 2, 1, '#ffb040');
    spark(6);
  } else { // a scrap crane with a magnet
    B(14, 132, 56, 22, '#5c5450'); for (let x = 18; x < 66; x += 12) B(x, 148, 8, 8, '#241810');
    B(20, 110, 30, 22, '#e89830'); R(25, 115, 14, 10, '#80d8e8'); B(34, 28, 12, 104, '#d08028');
    for (let y = 36; y < 126; y += 14) { for (let k = 0; k < 12; k++) R(35 + k, y + k, 2, 2, '#5c3410'); }
    B(34, 22, 88, 11, '#e89830'); for (let x = 46; x < 118; x += 12) R(x, 24, 6, 7, '#5c3410');
    const drop = 66 + [0, 4, 0][frame];
    R(108, 33, 2, drop - 33, '#24201c'); B(96, drop, 26, 12, '#d05c30'); R(96, drop + 9, 26, 3, '#b0b8b8');
    for (let k = 0; k < 40; k++) { const x = 72 + hash(k, 1) * 50, y = 154 - hash(k, 2) * 26 * (1 - Math.abs(x - 97) / 30); B(x, y - 5, 5 + k % 4, 4 + k % 3, ['#7c4424', '#70a8a0', '#c8c0a8', '#d05c30'][k % 4]); }
  }
  made.set(key, c);
  return c;
}
