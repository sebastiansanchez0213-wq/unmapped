// THE RISEN: Tealmere's people, who grew into their rays so long ago that the two are one animal now.
// Seen from above, the way you see everybody: the ray spread flat on the water, and the hooded one growing out of its back.

import { FRONT, BACK, SIDE } from './os3sprites.js';

const W = 52, H = 52, MID = 25.5, WING = 28; // the sheet it is drawn on, and the middle of the ray
const RIM = 2; // how thick the outline is
const hsh = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
// per kind: darkest, dark, middle, light, pale
const INKS = [
  [[17, 30, 52], [34, 58, 90], [54, 88, 126], [98, 136, 172], [172, 208, 230]],
  [[14, 34, 50], [28, 66, 88], [44, 98, 122], [86, 148, 166], [166, 216, 222]],
  [[24, 28, 54], [46, 54, 94], [68, 82, 130], [112, 130, 176], [184, 200, 236]],
];
export const RISEN_ROBES = [[28, 112, 120], [40, 134, 138], [34, 94, 128]]; // the hooded cut of every Lacunari, in sea teal
const LINE = [4, 7, 16], NIGHT = [7, 12, 24], EYE = [255, 208, 90], SPARK = [255, 244, 190];
const AHEAD = [[0, 1], [0, -1], [-1, 0], [1, 0]]; // which way it swims: towards you, away, left, right

/** way: 0 towards you, 1 away, 2 left, 3 right. */
function paint([deep, dim, mid, light, pale], way, robe, bare) {
  const dots = new Array(W * H).fill(null);
  const set = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H) dots[y * W + x] = c; };
  const [fx, fy] = AHEAD[way];
  const spot = (u, v) => [MID + u * fx - v * fy, WING + (u * fy + v * fx) * 0.82]; // u ahead of it, v to its side

  for (let s = 0; s <= 1; s += 0.015) { // the tail
    const [x, y] = spot(-9 - s * 15, Math.sin(s * 5) * 3.5);
    set(x, y, dim); if (s < 0.5) { set(x + 1, y, mid); set(x, y + 1, deep); }
    if (s > 0.97) set(x, y, pale);
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { // the wings, flat on the water
    const dx = x - MID, dy = (y - WING) / 0.82, u = dx * fx + dy * fy, v = -dx * fy + dy * fx, t = Math.abs(v) / 23;
    if (t > 1) continue;
    const front = 16 * (1 - t) ** 1.15 - 4 * t, back = -11 * (1 - t) ** 0.75 - 7 * t;
    if (u > front || u < back) continue;
    let c = t > 0.6 ? dim : mid;
    if (front - u < 1.8) c = (x + y) % 3 ? pale : light; // the pale leading edge
    else if (front - u < 3.6) c = light;
    else if (u - back < 2) c = deep;
    else if ((u / 10) ** 2 + (v / 11) ** 2 < 1) c = (x + y) % 7 === 0 ? mid : light; // the pale disc
    else if (hsh(x, y) > 0.94) c = pale; // flecks
    else if ((Math.abs(v) + u * 1.5 + 60) % 6 < 1 && t > 0.35) c = dim; // ribs fanning out
    set(x, y, c);
  }
  for (const u of [-9, -6, -3]) for (let v = -2; v <= 2; v++) set(...spot(u, v), Math.abs(v) < 2 ? deep : dim); // the ridged spine
  for (const side of [-6, 6]) { // the ray's own eyes
    const [x, y] = spot(10.5, side);
    for (let j = -1; j <= 2; j++) for (let i = -1; i <= 2; i++) set(x + i - 0.5, y + j - 0.5, i < 0 || j < 0 || i > 1 || j > 1 ? NIGHT : EYE);
    set(x - 0.5, y - 0.5, SPARK);
  }

  // the hooded one, cut from the same cloth as any Lacunari, running into the ray where its feet should be
  const rows = way === 0 ? FRONT : way === 1 ? BACK : SIDE, ink = { o: LINE, a: robe, b: robe.map(v => v * 0.68), c: robe.map(v => v * 1.35), k: NIGHT, g: EYE };
  const top = WING - 17;
  for (let j = 0; j < (bare ? 0 : 18); j++) for (let i = 0; i < 16; i++) { // bare: its rider has stepped off
    const ch = way < 2 ? rows[j][Math.min(i, 15 - i)] : rows[j][way === 2 ? i : 15 - i];
    if (!ink[ch]) continue;
    const joined = j > 13 && hsh(i + 7, j) < (j - 13) * 0.22; // the hem runs into the ray's skin
    set(MID - 7.5 + i, top + j, joined ? light : ink[ch]);
  }

  const image = Object.assign(document.createElement('canvas'), { width: W + RIM * 2, height: H + RIM * 2 }), c = image.getContext('2d');
  c.fillStyle = `rgb(${LINE})`; // a heavy dark line all the way round, two dots thick
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (dots[y * W + x]) { c.fillRect(x, y + RIM, RIM * 2 + 1, 1); c.fillRect(x + RIM, y, 1, RIM * 2 + 1); c.fillRect(x + 1, y + 1, 3, 3); }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!dots[y * W + x]) continue;
    c.fillStyle = `rgb(${dots[y * W + x]})`;
    c.fillRect(x + RIM, y + RIM, 1, 1);
  }
  return image;
}

const made = new Map();
function sprite(kind, way, bare) {
  const key = (kind * 4 + way) * 2 + (bare ? 1 : 0);
  let image = made.get(key);
  if (!image) made.set(key, image = paint(INKS[kind], way, RISEN_ROBES[kind], bare));
  return image;
}

/** One of the Risen, floating with the middle of its wings at (x, y). `px` is the size of one of its dots. */
export function rayfolk(ctx, x, y, { i = 0, way = 0, clock = 0, px = 3, bare = false } = {}) {
  const bob = Math.round(Math.sin(clock / 16 + i * 1.9)) * px;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = 'rgba(6,30,70,0.35)';
  ctx.fillRect(Math.round(x - W * px * 0.28), Math.round(y + px * 8), Math.round(W * px * 0.56), px * 5);
  ctx.drawImage(sprite(i % INKS.length, way, bare), Math.round(x - (W / 2 + RIM) * px), Math.round(y - (WING + RIM) * px + bob), (W + RIM * 2) * px, (H + RIM * 2) * px);
  ctx.restore();
}
