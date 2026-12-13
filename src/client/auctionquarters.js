// The five districts of the sky city (the Auction Moon): what each is paved with, the colours of its walls and awnings, what grows or
// lies about in it, and the great thing standing in its square. Drawing only; square dots, no circles.

import { hash, open, quarterAt as quarterOf } from '../sim/auction.js';

const smooth = (x, y, s, seed) => {
  const i = Math.floor(x / s), j = Math.floor(y / s), fx = x / s - i, fy = y / s - j, v = (a, b) => hash(a + seed, b - seed);
  return (v(i, j) * (1 - fx) + v(i + 1, j) * fx) * (1 - fy) + (v(i, j + 1) * (1 - fx) + v(i + 1, j + 1) * fx) * fy;
};

// street, its second colour, the ground of its blocks, walls, awnings, the colour of its name, what is scattered
const look = (street, other, block, wall, awning, name, things) => ({ street, other, block, wall, awning, name, things });
export const LOOKS = [
  look([238, 230, 210], [214, 200, 170], [184, 176, 196], ['#f4ece0', '#e8d0c0', '#d8e4f0', '#f0dca8'], ['#e04858', '#2890d8', '#e8a020', '#30a878'], [255, 226, 120], 'paper'), // shopping
  look([214, 204, 168], [186, 174, 140], [62, 146, 66], ['#b08858', '#8c6c48', '#c09c68', '#7c8c58'], ['#70c850', '#f8d050', '#f07890', '#48a8d8'], [170, 255, 150], 'flower'), // park
  look([112, 120, 142], [96, 104, 126], [150, 154, 168], ['#b8c0d4', '#98a4c0', '#d0d4e0', '#8894b4'], ['#e85838', '#f8b020', '#3878d8', '#d8d8e8'], [255, 160, 130], 'pebble'), // battle and airport
  look([196, 118, 92], [176, 100, 80], [110, 170, 84], ['#f0d8b8', '#d8a898', '#b8c8e0', '#e8c888'], ['#c84848', '#4878b8', '#508858', '#a05890'], [255, 190, 210], 'flower'), // housing
  look([74, 82, 102], [58, 64, 84], [38, 44, 62], ['#4c5470', '#5c4c48', '#3c5860', '#54486c'], ['#f08020', '#30c8c8', '#e8c030', '#c04880'], [110, 240, 240], 'scrap'), // underworks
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
  [BLOOD, PLUM, SKY], // on cream marble
  [ROSE, PLUM, WARM], // on pale stone and grass
  [WARM, ROSE, JADE], // on the runway
  [SKY, JADE, PEARL], // on red brick
  [WARM, PEARL, ROSE], // on the dark
  Array(3).fill(['#2c1c04', '#8c5c08', '#c89018', '#f8c830', '#ffe878', '#fffce0', '#ffffff']), // the golden trader's
];

/** The colour of one dot of ground at (X, Y): the street (`rim` by its edge), or the ground of a block between streets. */
export function groundColour(q, X, Y, street, under, rim) {
  const L = LOOKS[q], r = hash(X, Y);
  // (every line and joint here is a whole block wide, BLOCK = 12 in auctionart.js, so that none is lost between blocks)
  let c = street ? L.street : L.block, k = 0.96 + smooth(X, Y, 210, 7) * 0.08;
  if (!street) {
    if (q === 1 || q === 3) { k += Math.floor(Y / 48) % 2 ? 0.08 : -0.04; if (r > 0.97) c = [[255, 240, 120], [255, 160, 190], [250, 250, 250]][Math.floor(r * 997) % 3]; else if (smooth(X, Y, 90, 41) > 0.68) k -= 0.16; } // lawns
    else if (q === 4) { if (X % 144 < 36 || Y % 192 < 36) { c = [110, 122, 150]; k = (X % 144 === 12 || Y % 192 === 12) ? 1.25 : 0.95; } else if (r > 0.99) { c = [110, 240, 240]; k = 1; } } // pipes
    else if (X % 120 < 12 || Y % 96 < 12) k *= 0.86; // flags
    return c.map(v => Math.min(255, v * k));
  }
  if (q === 0) { // a shopping mall: great marble tiles, a gold line, a red border
    c = (Math.floor(X / 96) + Math.floor(Y / 96)) % 2 ? L.other : L.street;
    if (X % 96 < 12 || Y % 96 < 12) k *= 0.9;
    if (Math.abs(X % 192 - 96) + Math.abs(Y % 192 - 96) <= 24) c = [224, 180, 70];
    if (rim) c = Math.floor(X / 48) % 2 ? [186, 60, 70] : [166, 48, 62];
  } else if (q === 1) { // a park: flagstones with grass in the joints, hedges at the edges
    const row = Math.floor(Y / 60), x = X + (row % 2) * 36;
    if (Y % 60 < 12 || x % 72 < 12) { c = [96, 170, 80]; }
    if (rim) { c = [38, 110, 52]; k = hash(X / 2, Y / 2) > 0.7 ? 1.35 : 1; if (r > 0.93) { c = [255, 150, 180]; k = 1; } }
  } else if (q === 2) { // the airfield: runway grey, yellow dashes, hazard stripes at the edges
    if (Y % 380 >= 180 && Y % 380 < 204 && X % 144 < 84) { c = [250, 208, 60]; k = 1; }
    else if (X % 288 < 12 || Y % 192 < 12) k *= 0.86;
    if (rim) c = Math.floor((X + Y) / 36) % 2 ? [250, 200, 40] : [52, 54, 66];
  } else if (q === 3) { // where people live: herringbone brick, white kerbs
    const a = Math.floor(X / 48), b = Math.floor(Y / 48);
    if ((a + b) % 2 ? Y % 24 < 12 : X % 24 < 12) c = L.other;
    if ((X % 48 < 12 && (a + b) % 2 === 0) || (Y % 48 < 12 && (a + b) % 2)) k *= 0.88;
    if (rim) c = [228, 220, 210];
  } else { // the underworks: steel grating, cables that glow
    const px = X % 96, py = Y % 96;
    if (px < 12 || py < 12) k *= 0.7; else if ((px === 24 || px === 72) && (py === 24 || py === 72)) k *= 1.5; else if (px % 24 === 0) k *= 0.82;
    if (Math.abs(Y % 384 - 192) < 12) { c = [80, 220, 225]; k = (X % 96 < 48) ? 1 : 0.6; }
    if (rim) c = Math.floor((X + Y) / 36) % 2 ? [240, 130, 40] : [40, 40, 56];
  }
  if (under) k *= 0.72; // the shadow under a wall
  return c.map(v => Math.min(255, v * k));
}
// what drifts in the air of each quarter: colours, how fast it falls (below 0 it rises), how it sways, and its size
const DRIFT = [['#fff0a0', 0.5, 20, 3], ['#ffc0d8', 0.7, 40, 6], ['#ffffff', 0.2, 60, 3], ['#f8b0c8', 0.6, 30, 6], ['#70f0f0', -0.6, 16, 3]];
/** Snow, petals, spores, bubbles, embers: sixty bits over the screen, moving with the ground under them. */
export function drift(g, q, cx, cy, W, H, clock) {
  const [col, fall, sway, size] = DRIFT[q], wrap = (v, m) => ((v % m) + m) % m;
  g.fillStyle = col;
  for (let k = 0; k < 60; k++) {
    const x = wrap(hash(k, 71) * (W + 80) - cx + Math.sin(clock * 0.02 + k) * sway, W + 80) - 40;
    const y = wrap(hash(k, 72) * (H + 80) - cy + clock * fall * (0.6 + hash(k, 73)), H + 80) - 40;
    const s = k % 5 ? size : size + 3; // (whole dots of three)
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
  } else if (q === 9) { // an airship at its mast
    B(8, 140, 114, 14, '#98a4c0'); for (let x = 14; x < 118; x += 16) R(x, 144, 8, 3, '#fac828');
    B(108, 40, 6, 100, '#687090');
    const bob = [0, 2, 0][frame];
    [40, 66, 84, 96, 102, 104, 102, 96, 84, 66, 40].forEach((w, k) => { B(56 - w / 2, 26 + k * 6 + bob, w, 6, k < 4 ? '#f8f0e0' : k < 7 ? '#e85838' : '#c8c0d0'); });
    B(2, 34 + bob, 10, 20, '#e85838'); B(2, 68 + bob, 10, 20, '#e85838');
    B(36, 96 + bob, 42, 16, '#8c5c30'); for (let x = 40; x < 74; x += 10) R(x, 100 + bob, 6, 6, '#80e0f0');
    for (const x of [42, 72]) R(x, 90 + bob, 2, 8, '#402818');
    R(78, 56 + bob, 32, 1, '#402818'); spark(6);
  } else if (q === 10) { // a clock tower among the houses
    B(30, 142, 70, 12, '#a86858'); B(44, 56, 42, 88, '#f0d8b8');
    for (let y = 70; y < 136; y += 22) for (const x of [50, 70]) { B(x, y, 10, 12, '#4878b8'); R(x, y + 5, 10, 1, '#f8f0e0'); }
    B(36, 30, 58, 30, '#d8a898'); B(52, 33, 26, 24, '#fffaf0');
    R(64, 37, 2, 10, INK); R(64, 45, [8, 0, -8][frame] || 2, 2, INK); if (frame === 1) R(64, 45, 2, 9, INK);
    for (let j = 0; j < 24; j++) R(65 - (j * 1.6), 6 + j, j * 3.2, 1, '#c84848');
    R(64, 0, 2, 7, '#f0c040'); spark(5);
  } else if (q === 11) { // the power core that holds the city up
    B(14, 138, 102, 16, '#4c5470'); for (let x = 20; x < 112; x += 14) R(x, 142, 8, 4, '#f08020');
    for (const x of [18, 98]) { B(x, 56, 14, 82, '#5c6488'); for (let y = 62; y < 134; y += 12) R(x + 3, y, 8, 5, (y / 12 + frame) % 3 ? '#2890a0' : '#90ffff'); }
    const glow = [0, 3, 6][frame];
    for (const [s, col] of [[34, '#186878'], [27, '#28a8b8'], [20, '#60e0e8'], [11, '#e0ffff']]) for (let j = -s - glow / 2; j <= s + glow / 2; j += 3) { const half = s + glow / 2 - Math.abs(j); R(65 - half, 86 + j, half * 2, 3, col); }
    B(26, 40, 78, 10, '#5c6488'); B(40, 122, 50, 16, '#5c6488');
    for (let k = 0; k < 10; k++) R(34 + hash(k, frame) * 62, 56 + hash(frame, k) * 62, 2, 5, '#c0ffff'); spark(8);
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
