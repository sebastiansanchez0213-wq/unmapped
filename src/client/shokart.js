import { rounded } from './solid.js';
// THE SHOK, redrawn for the web (the Java game's pictures stay in assets/flesh, unused): a plated blood worm that
// faces left, with a ridge of bone hooks down its back, a forked tail and a mouth that opens in four toothed jaws.
// Drawn into 120 by 54 dots, two screen pixels a dot, for any pose it is asked for (and kept). Square pixels, no circles.

const W = 120, H = 54, PX = 2;
const EDGE = '#14030a';
const HIDE = ['#ff6a66', '#e22b3c', '#b3132f', '#830c27', '#55061b']; // light on its back to dark underneath
const BELLY = ['#d98a80', '#a44a50', '#6e2432'];
const BONE = ['#fbe9cf', '#cfa98a', '#8a6458'];
const GULLET = ['#12010a', '#43050f', '#7a0c1c'];

// the spine from neck to tail tip: [x, y, half thickness], at rest and at the top of a leap
const REST = [[33, 31, 16], [48, 28, 13.5], [63, 36, 12], [79, 40, 10], [95, 38, 7.5], [107, 30, 5], [110, 20, 3], [104, 15, 1.6]];
const LEAP = [[33, 30, 16], [48, 22, 13.5], [63, 21, 12], [79, 26, 10], [93, 36, 7.5], [105, 41, 5], [113, 36, 3], [114, 28, 1.6]];
const SWAY = [0.2, 0.55, 0.9, 1.1, 1.2, 1.2, 1.1, 1]; // how much of the wriggle each point takes

/** The spine as many close samples: where, how thick, which way it runs and how far along. */
function spine(arch, phase, wave) {
  const pts = REST.map(([x, y, r], i) => {
    const [lx, ly] = LEAP[i], turn = phase * Math.PI * 2 - i * 0.95; // a wave running from head to tail
    return [x + (lx - x) * arch + Math.cos(turn) * wave * SWAY[i] * 1.1, y + (ly - y) * arch + Math.sin(turn) * wave * SWAY[i] * 2.6, r];
  });
  const at = (i, t, k) => { // a smooth curve through the points
    const a = pts[Math.max(0, i - 1)][k], b = pts[i][k], c = pts[i + 1][k], d = pts[Math.min(pts.length - 1, i + 2)][k];
    return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  };
  const out = [];
  let along = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    for (let j = 0; j < 24; j++) {
      const t = j / 24, x = at(i, t, 0), y = at(i, t, 1), r = pts[i][2] + (pts[i + 1][2] - pts[i][2]) * t;
      const dx = at(i, t + 0.04, 0) - x, dy = at(i, t + 0.04, 1) - y, d = Math.hypot(dx, dy) || 1;
      const last = out[out.length - 1];
      if (last) along += Math.hypot(x - last.x, y - last.y);
      out.push({ x, y, r, ux: dx / d, uy: dy / d, along });
    }
  }
  return out;
}

/** An eight-sided reach, so that nothing comes out round. */
const reach = (dx, dy) => Math.max(Math.abs(dx), Math.abs(dy), (Math.abs(dx) + Math.abs(dy)) * 0.72);

const inside = (poly, x, y) => {
  let in_ = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[i], [bx, by] = poly[j];
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) in_ = !in_;
  }
  return in_;
};

function paint(arch, gape, phase, wave) {
  const dots = new Array(W * H).fill(null);
  const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) dots[y * W + x] = c; };
  /** Fill a shape, `shade(x, y)` giving each dot, with a dark rim round it. */
  const shape = (poly, shade) => {
    const mine = [];
    const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]);
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(H - 1, Math.max(...ys)); y++) {
      for (let x = Math.max(0, Math.floor(Math.min(...xs))); x <= Math.min(W - 1, Math.max(...xs)); x++) if (inside(poly, x + 0.5, y + 0.5)) mine.push([x, y]);
    }
    for (const [x, y] of mine) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) set(x + i, y + j, EDGE);
    for (const [x, y] of mine) set(x, y, shade(x, y));
  };
  const body = spine(arch, phase, wave);

  // the forked barb at the end of the tail
  const tip = body[body.length - 1];
  for (const side of [-1, 1]) {
    const ux = tip.ux, uy = tip.uy, nx = -uy * side, ny = ux * side;
    shape([[tip.x, tip.y], [tip.x + ux * 3 + nx * 6, tip.y + uy * 3 + ny * 6], [tip.x + ux * 9 + nx * 5, tip.y + uy * 9 + ny * 5], [tip.x + ux * 4 + nx * 1.5, tip.y + uy * 4 + ny * 1.5]],
      () => (side < 0 ? BONE[1] : BONE[2]));
  }

  // bone hooks along its back, behind the hide
  for (let next = 12, i = 0; i < body.length; i++) {
    const s = body[i];
    if (s.along < next || s.r < 3) continue;
    next += 8;
    const nx = s.uy, ny = -s.ux, tall = 2 + s.r * 0.42; // the way that is "up" off its back
    const bx = s.x + nx * (s.r - 2), by = s.y + ny * (s.r - 2);
    shape([[bx - s.ux * 3, by - s.uy * 3], [bx + nx * (tall + 2) + s.ux * 4, by + ny * (tall + 2) + s.uy * 4], [bx + s.ux * 3, by + s.uy * 3]],
      (x, y) => ((x - bx) * nx + (y - by) * ny > tall * 0.65 ? BONE[0] : BONE[1]));
  }

  // the hide: each dot takes the nearest part of the spine
  const hide = new Array(W * H).fill(null), nearest = new Array(W * H).fill(null), far = new Float32Array(W * H).fill(1);
  for (const q of body) {
    for (let y = Math.max(0, Math.floor(q.y - q.r)); y <= Math.min(H - 1, q.y + q.r); y++) {
      for (let x = Math.max(0, Math.floor(q.x - q.r)); x <= Math.min(W - 1, q.x + q.r); x++) {
        const d = reach(x + 0.5 - q.x, y + 0.5 - q.y) / q.r, i = y * W + x;
        if (d < far[i]) { far[i] = d; nearest[i] = q; }
      }
    }
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const s = nearest[y * W + x];
      if (!s) continue;
      const side = ((x + 0.5 - s.x) * s.uy - (y + 0.5 - s.y) * s.ux) / s.r; // 1 on its back, -1 under it
      const plate = (s.along + Math.abs(side) * 4.5) % 8; // chevron plates
      const speck = (x * 7 + y * 13) % 17 === 0;
      let c;
      if (side < -0.45) c = plate < 1.3 ? BELLY[2] : plate < 3.2 || side < -0.75 ? BELLY[1] : BELLY[0];
      else if (plate < 1.3) c = HIDE[4];
      else {
        let k = side > 0.62 ? 1 : side > 0.2 ? 2 : side > -0.2 ? 2 : 3;
        if (plate < 2.8 && side > -0.1) k--; // the lit lip of each plate
        else if (plate > 6.4) k++;
        if (speck) k += side > 0 ? -1 : 1;
        c = HIDE[Math.max(0, Math.min(4, k))];
      }
      hide[y * W + x] = c;
    }
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (hide[y * W + x]) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) set(x + i, y + j, EDGE);
  hide.forEach((c, i) => { if (c) dots[i] = c; });

  // the mouth: a dark throat, and four jaws that fold back off it
  const g = gape, hx = body[0].x - 10, hy = body[0].y, open = 7.5 + g * 3.5;
  // the jaws themselves: up and forward, up and back, and the two under; each ends in a hook that curls inward
  const jaw = (ax, ay, dx, dy, wide, long, front) => {
    const d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d, nx = -uy, ny = ux;
    const x0 = hx + ax * open, y0 = hy + ay * open, tx = x0 + ux * long, ty = y0 + uy * long;
    shape([[x0 + nx * wide, y0 + ny * wide], [x0 + ux * long * 0.55 + nx * wide * 0.7, y0 + uy * long * 0.55 + ny * wide * 0.7], [tx, ty],
      [x0 + ux * long * 0.55 - nx * wide * 0.7, y0 + uy * long * 0.55 - ny * wide * 0.7], [x0 - nx * wide, y0 - ny * wide]], (x, y) => {
      const out = (x - x0) * ux + (y - y0) * uy, across = (x - x0) * nx + (y - y0) * ny;
      if (Math.abs(across) < 0.9) return front ? HIDE[0] : HIDE[2]; // the ridge down the middle
      return HIDE[(front ? 1 : 2) + (across > 0 ? 1 : 0) + (out < 3 ? 1 : 0)];
    });
    const turn = (ax * uy - ay * ux > 0 ? -1 : 1); // (the mouth's middle is at 0, 0) // which way is "toward the throat"
    const cx = nx * turn, cy = ny * turn;
    shape([[tx - ux * 3 - nx * 2, ty - uy * 3 - ny * 2], [tx + ux * 2.5, ty + uy * 2.5], [tx + cx * 5 + ux * 0.5, ty + cy * 5 + uy * 0.5], [tx - ux * 3 + nx * 2, ty - uy * 3 + ny * 2]],
      () => (front ? BONE[0] : BONE[1]));
  };
  const spread = 0.25 + g * 0.75;
  jaw(0.35, -0.8, 0.45 - spread * 0.85, -1, 5.5, 7 + g * 5, false); // the two behind the throat
  jaw(0.35, 0.8, 0.45 - spread * 0.85, 1, 5.5, 4 + g * 3, false);
  shape([[hx - open * 0.7, hy - open * 0.5], [hx, hy - open - 2], [hx + open * 0.8, hy - open * 0.6], [hx + open, hy + open * 0.4], [hx + 1, hy + open + 2], [hx - open * 0.7, hy + open * 0.6]],
    (x, y) => { const d = reach(x - hx - 1.5, (y - hy) * 0.85) / open; return d < 0.26 ? GULLET[0] : d < 0.44 ? GULLET[1] : d < 0.56 ? GULLET[2] : d < 0.74 ? GULLET[1] : d < 0.9 ? HIDE[3] : HIDE[1]; });
  // teeth round the throat, pointing in
  const rim = [[-0.6, -0.55], [-0.05, -1.05], [0.62, -0.68], [0.9, 0.05], [0.55, 0.75], [0, 1.08], [-0.62, 0.6], [-0.82, 0.02]];
  for (const [rx, ry] of rim) {
    const bx = hx + rx * open, by = hy + ry * (open + 1), inx = -rx, iny = -ry, d = Math.hypot(inx, iny), long = 4.5 + g * 2.5;
    const ux = inx / d, uy = iny / d;
    shape([[bx - uy * 2.3, by + ux * 2.3], [bx + ux * long, by + uy * long], [bx + uy * 2.3, by - ux * 2.3]], (x, y) => ((x - bx) * ux + (y - by) * uy > long * 0.5 ? BONE[0] : BONE[1]));
  }
  for (const [rx, ry] of rim) set(Math.round(hx + 1 + rx * open * 0.42), Math.round(hy + ry * open * 0.46), BONE[1]); // a second ring, far down
  jaw(-0.45, -0.8, -1, -0.25 - spread * 0.65, 5.5, 10 + g * 6, true);
  jaw(-0.45, 0.8, -1, 0.2 + spread * 0.45, 5.5, 8 + g * 5, true);
  return dots;
}

const made = new Map();
const steps = (v, n) => Math.round(Math.max(0, Math.min(1, v)) * n);

/**
 * The shok as a 240 by 108 canvas. `arch`: 0 lying, 1 at the top of a leap. `gape`: how wide its jaws are, 0 to 1.
 * `phase`: where its wriggle has got to (any number; one turn per 1). `wave`: how hard it wriggles, 0 to 1.
 */
export function shokFrame({ arch = 0, gape = 0.3, phase = 0, wave = 0 } = {}) {
  const a = steps(arch, 10), g = steps(gape, 8), w = steps(wave, 4), p = w ? Math.floor((phase % 1 + 1) % 1 * 24) : 0;
  const key = a + ',' + g + ',' + p + ',' + w;
  let c = made.get(key);
  if (c) return c;
  c = Object.assign(document.createElement('canvas'), { width: W * PX, height: H * PX });
  const ctx = c.getContext('2d');
  paint(a / 10, g / 8, p / 24, w / 4).forEach((colour, i) => {
    if (!colour) return;
    ctx.fillStyle = colour;
    ctx.fillRect(i % W * PX, Math.floor(i / W) * PX, PX, PX);
  });
  if (made.size > 500) made.clear(); // never let the kept ones pile up
  c = rounded(c, PX);
  made.set(key, c);
  return c;
}

const swung = new Map(); // how each shok is lying just now (only for drawing)

/**
 * How to turn the picture (which faces left) so that `who` points the way `want` (radians, down positive), swinging
 * round to it freely. `mirror` flips it first, so that its belly stays underneath; it flips only once it is well over.
 */
export function swing(who, want, now = performance.now()) {
  const was = swung.get(who) ?? { a: want, mirror: Math.cos(want) > 0, at: now };
  const off = Math.atan2(Math.sin(want - was.a), Math.cos(want - was.a));
  const a = was.a + off * (1 - Math.exp(-Math.min(200, now - was.at) / 170));
  const mirror = Math.cos(a) > 0.2 ? true : Math.cos(a) < -0.2 ? false : was.mirror;
  const lag = was.bend ?? 0, bend = lag + (Math.max(-1, Math.min(1, off * 2.2)) - lag) * (1 - Math.exp(-Math.min(200, now - was.at) / 140));
  swung.set(who, { a, mirror, bend, at: now });
  const turned = mirror ? a : a - Math.PI;
  // end: how far, and which side of the picture, its tail trails round the turn
  return { angle: Math.atan2(Math.sin(turned), Math.cos(turned)), mirror, bend: bend * (mirror ? 1 : -1) };
}

const SLICES = 30;

/**
 * Draw the picture `w` by `h` about (0, 0) as a living body: in thin slices from the head (left) back, each pushed
 * aside by a wave running down to the tail, and by the `bend` of a turn. The head stays steady.
 */
export function slither(ctx, image, w, h, { clock = 0, wave = 0, rate = 0.13, bend = 0 } = {}) {
  const from = image.width / SLICES, wide = w / SLICES;
  for (let i = 0; i < SLICES; i++) {
    const back = i / (SLICES - 1);
    const off = Math.sin(clock * rate - back * 7) * wave * h * 0.13 * Math.min(1, back * 1.6) + bend * h * 0.3 * back * back;
    ctx.drawImage(image, i * from, 0, from, image.height, -w / 2 + i * wide, -h / 2 + off, wide, h);
  }
}
