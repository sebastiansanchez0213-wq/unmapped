// THE RISEN: Saltmere's people, who grew into their rays so long ago that the two are one animal now.
// Drawn dot by dot to match the rays themselves: slate blue, a pale disc down the back, a ribbed spine and flecks.

const W = 52, H = 44, MID = 25.5, WING = 29; // the sheet it is drawn on, and where its wings lie
const hsh = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
// per kind: darkest, dark, middle, light, pale
const INKS = [
  [[17, 30, 52], [34, 58, 90], [54, 88, 126], [98, 136, 172], [172, 208, 230]],
  [[14, 34, 50], [28, 66, 88], [44, 98, 122], [86, 148, 166], [166, 216, 222]],
  [[24, 28, 54], [46, 54, 94], [68, 82, 130], [112, 130, 176], [184, 200, 236]],
];
const NIGHT = [7, 12, 24], EYE = [255, 208, 90], SPARK = [255, 244, 190];

function paint([deep, dim, mid, light, pale]) {
  const dots = new Array(W * H).fill(null);
  const set = (x, y, c, flat = false) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H) dots[y * W + x] = { c, flat }; };
  const fill = shade => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = shade(x, y); if (c) set(x, y, c); } };
  const block = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, c, true); };

  // the tail, whipping out behind, with two barbs
  for (let t = 0; t <= 1; t += 0.02) {
    const x = MID + t * 17 + Math.sin(t * 5) * 2.5, y = WING + 5 + Math.sin(t * 3.1) * 7;
    set(x, y, dim); if (t < 0.55) set(x, y + 1, deep); if (t < 0.3) set(x + 1, y, mid);
  }
  for (const [x, y] of [[36, 41], [37, 42], [40, 38], [41, 37]]) set(x, y, pale, true);

  // the wings
  fill((x, y) => {
    const off = Math.abs(x - MID), d = off / 25;
    if (d > 1) return null;
    const lift = 13 * d ** 2.6, top = WING - 7.5 * (1 - d) ** 1.2 - lift - 1, low = WING + 6.5 * (1 - d * d) - lift;
    if (y < top || y > low) return null;
    const down = (y - top) / Math.max(1, low - top);
    if (low - y < 1.6) return (x + Math.floor(y)) % 3 ? pale : light; // the ragged pale hem
    if (low - y < 3) return light;
    if (down < 0.22) return deep;
    if ((off / 14) ** 2 + ((y - WING) / 6) ** 2 < 1) return (x + y) % 7 === 0 ? mid : light; // the pale disc
    if (hsh(x, y) > 0.945) return pale; // flecks
    if (Math.abs((off - (y - WING) * 1.6) % 6) < 1 && d > 0.3) return dim; // ribs fanning out
    return down < 0.45 ? dim : mid;
  });

  // the body rising out of it, spreading where the two are joined
  fill((x, y) => {
    if (y < 15 || y > WING + 2) return null;
    const t = (y - 15) / (WING - 13), half = t < 0.55 ? 5.5 - t * 1.5 : 4.7 + ((t - 0.55) / 0.45) ** 2 * 7, off = x - MID;
    if (Math.abs(off) > half) return null;
    if (t > 0.72 && hsh(x, y) < (t - 0.72) * 2.2) return light; // skin turning into the ray's
    if (off < -half * 0.45) return mid;
    if (off > half * 0.45) return deep;
    return dim;
  });
  for (let y = 19; y < WING + 4; y += 3) { block(24, y, 4, 1, pale); block(25, y + 1, 2, 1, mid); } // the spine they share

  // little arms folded down on to the wings
  for (const s of [-1, 1]) for (let t = 0; t <= 1; t += 0.05) {
    const x = MID + s * (4.5 + t * 9), y = 19 + t * t * 8;
    set(x, y, s < 0 ? mid : dim); set(x, y + 1, deep);
    if (t > 0.95) { set(x + s, y + 1, pale); set(x + s, y + 2, light); }
  }

  // the collar, scalloped
  fill((x, y) => {
    const off = Math.abs(x - MID);
    if (y < 14 || y > 17 || off > 8.5 - (17 - y) * 0.8) return null;
    return y === 17 ? ((x % 3) ? light : null) : y === 14 ? mid : x < MID ? mid : dim;
  });
  // the hood, and the dark inside it
  fill((x, y) => {
    const off = Math.abs(x - MID), half = y < 3 ? null : y === 3 ? 3.5 : y === 4 ? 5 : y < 7 ? 6 : y < 14 ? 7 : null;
    if (half === null || off > half) return null;
    if (y < 6 && x < MID) return light;
    return x < MID - 4 ? mid : x > MID + 4 ? deep : (x + y * 2) % 9 === 0 ? mid : dim;
  });
  for (let y = 7; y <= 13; y++) { const half = y === 7 || y === 13 ? 3 : 4; block(Math.ceil(MID - half), y, half * 2, 1, NIGHT); }
  for (const x of [23, 27]) { block(x, 9, 2, 2, EYE); set(x, 9, SPARK, true); }
  block(24, 1, 4, 2, mid); set(24, 1, pale, true); // the point of the hood

  // the ray's own eyes, which still look about for themselves
  for (const x of [17, 33]) { block(x, WING + 1, 3, 3, NIGHT); block(x + 1, WING + 1, 2, 2, EYE); set(x + 1, WING + 1, SPARK, true); }

  const image = Object.assign(document.createElement('canvas'), { width: W, height: H }), c = image.getContext('2d');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dot = dots[y * W + x];
    if (!dot) continue;
    const edge = !dot.flat && (x === 0 || x === W - 1 || y === 0 || y === H - 1 || !dots[y * W + x - 1] || !dots[y * W + x + 1] || !dots[(y - 1) * W + x] || !dots[(y + 1) * W + x]);
    c.fillStyle = `rgb(${edge ? dot.c.map(v => Math.round(v * 0.55)) : dot.c})`;
    c.fillRect(x, y, 1, 1);
  }
  return image;
}

const made = new Map();
function sprite(kind) {
  let image = made.get(kind);
  if (!image) made.set(kind, image = paint(INKS[kind]));
  return image;
}

/** One of the Risen, floating with the middle of its wings at (x, y). `px` is the size of one of its dots. */
export function rayfolk(ctx, x, y, { i = 0, flip = false, clock = 0, px = 3 } = {}) {
  const bob = Math.round(Math.sin(clock / 16 + i * 1.9)) * px;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = 'rgba(12,72,156,0.4)';
  ctx.fillRect(Math.round(x - W * px * 0.3), Math.round(y + px * 8), Math.round(W * px * 0.6), px * 3);
  ctx.translate(Math.round(x), Math.round(y - px * WING + bob));
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(sprite(i % INKS.length), -W * px / 2, 0, W * px, H * px);
  ctx.restore();
}
