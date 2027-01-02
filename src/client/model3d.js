// Bosses as solids made of balls and drums, drawn in square dots from whichever side you are on, as the Pause is.
// A model's x is to the boss's right on screen when it faces you, y is up, z comes out of its front.

const norm = v => { const n = Math.hypot(...v); return v.map(x => x / n); };
const [L0, L1, L2] = norm([-0.55, 0.62, 0.56]);
const rgbs = new Map();
const hex = h => { let c = rgbs.get(h); if (!c) rgbs.set(h, c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))); return c; };
const shade = (h, k) => `#${hex(h).map(v => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0')).join('')}`;
/** Four tones, light to dark, from one colour. */
export const tones = c => [shade(c, 1.28), c, shade(c, 0.72), shade(c, 0.48)];

export const ball = (x, y, z, rx, ry, rz, t, id) => ({ x, y, z, rx, ry: ry ?? rx, rz: rz ?? rx, t, id });
export const drum = (x, y0, y1, z, rx, rz, t, id) => ({ drum: 1, x, y: (y0 + y1) / 2, z, rx, ry: (y1 - y0) / 2, rz, t, id });
/** A block with flat sides; rx, ry, rz are half its width, height and depth. */
export const box = (x, y, z, rx, ry, rz, t, id) => ({ box: 1, x, y, z, rx, ry, rz, t, id });
/** A tapering limb from a to b, as a string of balls. */
export function rod(a, b, r0, r1, t, id) {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / Math.max(0.7, Math.min(r0, r1) * 0.65)));
  return Array.from({ length: n + 1 }, (_, i) => { const u = i / n, r = r0 + (r1 - r0) * u; return ball(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, r, r, r, t, id); });
}
/** A limb through several joints, each [x, y, z, radius]. */
export const limb = (pts, t, id) => pts.slice(1).flatMap((p, i) => rod(pts[i], p, pts[i][3], p[3], t, id));

/**
 * The picture of `parts` turned by yaw: one pixel per dot, W by H, with the model's origin at (W/2, foot).
 * `pitch` is how far down it is looked at; `roll` leans it over on the screen.
 */
export function view(parts, yaw, { W, H, foot = H - 4, edge = '#101430', thick = 1, pitch = 0.36, roll = 0 }) {
  const c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
  const a0 = [c, 0, s], a1 = [sp * s, cp, -sp * c], n = [-cp * s, sp, cp * c];
  const m = a0.map((v, k) => cr * v - sr * a1[k]), o = a0.map((v, k) => sr * v + cr * a1[k]); // screen right, screen up (n: towards you)
  const [m0, m1, m2] = m, [o0, o1, o2] = o, [n0, n1, n2] = n;
  const depth = new Float32Array(W * H).fill(1e9), who = new Array(W * H), col = new Array(W * H), tone = new Uint8Array(W * H);
  const mark = (k, i, j, t, p, nx, ny, nz, px, py, pz) => {
    let set = p.t;
    if (p.skin) { const s = p.skin(px, py, pz); set = s[0]; if (s.length > 1) { nx = s[1]; ny = s[2]; nz = s[3]; } }
    col[k] = set;
    const vx = m0 * nx + m1 * ny + m2 * nz, vy = o0 * nx + o1 * ny + o2 * nz, vz = n0 * nx + n1 * ny + n2 * nz;
    const lit = (vx * L0 + vy * L1 + vz * L2) / Math.sqrt(vx * vx + vy * vy + vz * vz) + (p.box ? 0 : ((i + j) & 1) * 0.07 - 0.035); // flat sides are one flat tone
    depth[k] = t;
    who[k] = p;
    tone[k] = lit > 0.84 ? 0 : lit > 0.44 ? 1 : lit > 0.08 ? 2 : 3;
    if (p.soft) { // a puff: lit at the top of its middle, darkest along its underside, whichever side you see
      const len = Math.sqrt(vx * vx + vy * vy + vz * vz), ax = vx / len + 0.15, ay = vy / len, d = ax * ax + (ay - 0.3) * (ay - 0.3);
      tone[k] = ay < -0.5 && d > 0.85 ? 3 : d < 0.3 ? 0 : d < 0.85 ? 1 : 2;
    }
  };
  for (const p of parts) {
    const sx = W / 2 + m0 * p.x + m1 * p.y + m2 * p.z, sy = foot - (o0 * p.x + o1 * p.y + o2 * p.z);
    const ex = (p.box ? Math.abs(m0 * p.rx) + Math.abs(m1 * p.ry) + Math.abs(m2 * p.rz) : p.drum ? Math.hypot(m0 * p.rx, m2 * p.rz) + Math.abs(m1) * p.ry : Math.hypot(m0 * p.rx, m1 * p.ry, m2 * p.rz)) + 1;
    const ey = (p.box ? Math.abs(o0 * p.rx) + Math.abs(o1 * p.ry) + Math.abs(o2 * p.rz) : p.drum ? Math.hypot(o0 * p.rx, o2 * p.rz) + Math.abs(o1) * p.ry : Math.hypot(o0 * p.rx, o1 * p.ry, o2 * p.rz)) + 1;
    const i0 = Math.max(0, Math.floor(sx - ex)), i1 = Math.min(W, Math.ceil(sx + ex)), j0 = Math.max(0, Math.floor(sy - ey)), j1 = Math.min(H, Math.ceil(sy + ey));
    // a ray into the picture, in the model's own measure, shrunk so that this part is a ball (or drum) of size one
    const ax = m0 / p.rx, ay = o0 / p.rx, ac = (n0 * 500 - p.x) / p.rx, bx = m1 / p.ry, by = o1 / p.ry, bc = (n1 * 500 - p.y) / p.ry, cx = m2 / p.rz, cy = o2 / p.rz, cc = (n2 * 500 - p.z) / p.rz;
    const vx = -n0 / p.rx, vy = -n1 / p.ry, vz = -n2 / p.rz, A = p.drum ? vx * vx + vz * vz : vx * vx + vy * vy + vz * vz;
    for (let j = j0; j < j1; j++) {
      const Y = foot - j - 0.5;
      for (let i = i0; i < i1; i++) {
        const X = i + 0.5 - W / 2, k = j * W + i, ux = ax * X + ay * Y + ac, uy = bx * X + by * Y + bc, uz = cx * X + cy * Y + cc;
        if (p.box) {
          let near = -1e9, far = 1e9, side = 0, away = 0;
          for (let q = 0; q < 3; q++) {
            const from = q === 0 ? ux : q === 1 ? uy : uz, by = q === 0 ? vx : q === 1 ? vy : vz;
            if (Math.abs(by) < 1e-9) { if (Math.abs(from) > 1) far = -1e9; continue; }
            const a = (-Math.sign(by) - from) / by, b = (Math.sign(by) - from) / by;
            if (a > near) { near = a; side = q; away = -Math.sign(by); }
            if (b < far) far = b;
          }
          if (near <= far && near < depth[k]) mark(k, i, j, near, p, side === 0 ? away : 0, side === 1 ? away : 0, side === 2 ? away : 0, p.x + (ux + vx * near) * p.rx, p.y + (uy + vy * near) * p.ry, p.z + (uz + vz * near) * p.rz);
        } else if (p.drum) {
          let t = 1e9, lid = false;
          const B = ux * vx + uz * vz, D = B * B - A * (ux * ux + uz * uz - 1);
          if (D >= 0 && A > 1e-9) { const q = (-B - Math.sqrt(D)) / A; if (Math.abs(uy + vy * q) <= 1) t = q; }
          if (vy < 0) { const q = (1 - uy) / vy, lx = ux + vx * q, lz = uz + vz * q; if (q < t && lx * lx + lz * lz <= 1) { t = q; lid = true; } }
          if (t < depth[k]) { const qx = p.x + (ux + vx * t) * p.rx, qy = p.y + (uy + vy * t) * p.ry, qz = p.z + (uz + vz * t) * p.rz; if (lid) mark(k, i, j, t, p, 0, 1, 0, qx, qy, qz); else mark(k, i, j, t, p, (ux + vx * t) / p.rx, 0, (uz + vz * t) / p.rz, qx, qy, qz); }
        } else {
          const B = ux * vx + uy * vy + uz * vz, D = B * B - A * (ux * ux + uy * uy + uz * uz - 1);
          if (D < 0) continue;
          const t = (-B - Math.sqrt(D)) / A;
          if (t < depth[k]) mark(k, i, j, t, p, (ux + vx * t) / p.rx, (uy + vy * t) / p.ry, (uz + vz * t) / p.rz, p.x + (ux + vx * t) * p.rx, p.y + (uy + vy * t) * p.ry, p.z + (uz + vz * t) * p.rz);
        }
      }
    }
  }
  const out = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = out.getContext('2d'), data = g.createImageData(W, H), d = data.data;
  const put = (k, h) => { const [r, gr, b] = hex(h), q = k * 4; d[q] = r; d[q + 1] = gr; d[q + 2] = b; d[q + 3] = 255; };
  const sum = [0, 0, 0]; let drawn = 0;
  for (let k = 0; k < W * H; k++) {
    const p = who[k];
    if (!p) continue;
    const far = depth[k] - 3.5, over = q => who[q] && who[q].id !== p.id && depth[q] < far; // a thing in front casts a line on it
    let t = tone[k];
    for (let step = 2, x = k % W, y = (k - x) / W; step <= 11; step++) { const i = Math.round(x - step * 0.66), j = Math.round(y - step * 0.75); if (i < 0 || j < 0) break; const q = j * W + i; if (who[q] && who[q].id !== p.id && depth[q] < depth[k] - step * 0.6 - 1.5) { t = Math.min(3, t + 1); break; } }
    if (t === 3 && (!who[k + 2] || !who[k + 2 * W])) t = 2; // light come back off the ground
    const c = col[k][over(k - 1) || over(k + 1) || over(k - W) || over(k + W) ? 3 : t];
    put(k, c); hex(c).forEach((v, q) => { sum[q] += v; }); drawn++;
  }
  if (edge && drawn) { // the line round it is its own average colour, darker
    const line = sum.map(v => Math.round(v / drawn * 0.42));
    const rim = new Uint8Array(W * H);
    for (let k = 0; k < W * H; k++) if (who[k]) rim[k] = 1;
    for (let ring = 0; ring < thick; ring++) {
      const next = [];
      for (let k = 0; k < W * H; k++) if (!rim[k] && (rim[k - 1] || rim[k + 1] || rim[k - W] || rim[k + W])) next.push(k);
      for (const k of next) { rim[k] = 1; d.set([...line, 255], k * 4); }
    }
  }
  g.putImageData(data, 0, 0);
  return out;
}

const STEPS = 24, kept = new Map(), heading = new Map();
/** The picture made by make(angle) for the nearest of 24 sides, painted once and kept. */
export function turned(key, yaw, make) {
  const step = ((Math.round(yaw / (Math.PI * 2 / STEPS)) % STEPS) + STEPS) % STEPS, id = `${key} ${step}`;
  let c = kept.get(id);
  if (c) { kept.delete(id); kept.set(id, c); return c; }
  c = make(step * Math.PI * 2 / STEPS);
  kept.set(id, c);
  if (kept.size > 360) kept.delete(kept.keys().next().value);
  return c;
}
/** Which way `who` is facing: it comes round towards `want` (0 = at you, quarter turn = to the right) rather than jumping. */
export function facing(who, want, rate = 0.07) {
  const now = heading.get(who), at = performance.now();
  if (!now || at - now.at > 600) { heading.set(who, { a: want, at }); return want; }
  const d = Math.atan2(Math.sin(want - now.a), Math.cos(want - now.a)), most = rate * Math.min(6, (at - now.at) / 16.7);
  now.a += Math.max(-most, Math.min(most, d));
  now.at = at;
  return now.a;
}
/** The facing for a boss at screen spot (x, y): towards whoever the screen follows, who is in the middle of it. */
export const toYou = (who, x, y, rate) => facing(who, Math.atan2(480 - x, 320 - y), rate);

const read = new WeakMap();
/** The dots of a drawing, and how far each is from its edge. */
function solidOf(canvas) {
  let s = read.get(canvas);
  if (s) return s;
  const W = canvas.width, H = canvas.height, d = canvas.getContext('2d').getImageData(0, 0, W, H).data, far = new Float32Array(W * H);
  for (let k = 0; k < W * H; k++) far[k] = d[k * 4 + 3] > 60 ? 1e3 : 0;
  const near = (k, o, by) => { if (far[o] + by < far[k]) far[k] = far[o] + by; };
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const k = y * W + x; if (far[k]) { near(k, k - 1, 1); near(k, k - W, 1); near(k, k - W - 1, 1.4); near(k, k - W + 1, 1.4); } }
  for (let y = H - 2; y > 0; y--) for (let x = W - 2; x > 0; x--) { const k = y * W + x; if (far[k]) { near(k, k + 1, 1); near(k, k + W, 1); near(k, k + W + 1, 1.4); near(k, k + W - 1, 1.4); } }
  const inner = new Int32Array(W * H);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    let k = y * W + x;
    for (let step = 0; step < 3; step++) { let best = k; for (const o of [-1, 1, -W, W]) if (far[k + o] > far[best] && k + o >= W && k + o < W * H - W) best = k + o; if (best === k) break; k = best; }
    inner[y * W + x] = k;
  }
  const row = new Float32Array(H); // the middle of each line of it
  for (let y = 0; y < H; y++) { let a = -1, b = -1; for (let x = 0; x < W; x++) if (far[y * W + x]) { if (a < 0) a = x; b = x; } row[y] = (a + b) / 2; }
  read.set(canvas, s = { W, H, d, far, inner, row });
  return s;
}
/**
 * Flat drawings stacked in depth and puffed out, seen from yaw. Each layer is { picture, z, thick, back, flat }: how far
 * forward it stands, how thick its middle is, the colour of its far side, and `flat` for what only shows from in front.
 */
export function inflate(layers, yaw, { edge = '#101430' } = {}) {
  const c = Math.cos(yaw), s = Math.sin(yaw), W = layers[0].picture.width, H = layers[0].picture.height, mid = W / 2;
  const depth = new Float32Array(W * H).fill(-1e9), rgb = new Uint8Array(W * H * 3), thin = new Uint8Array(W * H), who = new Int8Array(W * H).fill(-1);
  layers.forEach((layer, n) => {
    const { far, d, inner, row } = solidOf(layer.picture), T = layer.thick, back = layer.back, side = Math.abs(c) < 0.7;
    if (layer.flat && c < 0.25) return;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const k = y * W + x;
      if (!far[k]) continue;
      const deep = v => { const q = Math.min(far[v], T); return q <= 1 ? 0 : Math.sqrt(q * (2 * T - q)); }, t = layer.flat ? 0 : deep(k); // (a line one dot wide stays a line)
      const sx = (deep(k - 1) - deep(k + 1)) / 2, sy = (deep(k + W) - deep(k - W)) / 2, long = Math.hypot(sx, sy, 1); // which way its skin faces
      for (let z = -t; ; z += 1) {
        const at = Math.min(z, t), front = at > t - 1, behind = at < -t + 1, Z = layer.z + at, X = x + 0.5 - mid;
        const i = Math.floor(mid + X * c + Z * s), toward = Z * c - X * s, q = y * W + i;
        if (i >= 1 && i < W - 1) {
          // lit as it was drawn when it faces you; darker as it turns from the light
          const nz = behind && !front ? -1 : 1, nx = front || behind ? sx / long : (s > 0 ? -1 : 1), flatness = front || behind ? nz / long : 0;
          const vx = nx * c + flatness * s, vz = flatness * c - nx * s, lit = (vx * L0 + vz * L2) - (nx * L0 + flatness * L2);
          const shade_ = (front ? 1 : behind ? 0.82 : 0.9) * (lit > 0.12 ? 1.12 : lit < -0.45 ? 0.66 : lit < -0.18 ? 0.82 : 1) * (front || behind ? 1 : 1 - 0.34 * Math.max(0, -at) / (T + 1)); // the far side falls into shade
          for (const w of Math.abs(c) < 0.98 ? [q, q + 1] : [q]) { // (two dots wide once turned, so that no holes open)
            const better = w === q ? toward > depth[w] : toward - 0.6 > depth[w];
            if (!better) continue;
            depth[w] = toward - (w === q ? 0 : 0.6);
            who[w] = n;
            const other = behind && !front && back, from = other ? hex(typeof back === 'function' ? back(x, y) : back) : null;
            let of = far[k] < 3 && !front ? inner[k] * 4 : k * 4;
            if (side) { const round = y * W + Math.round(row[y] + (s > 0 ? at : -at)); of = (far[round] ? (far[round] < 3 ? inner[round] : round) : inner[k]) * 4; } // side on: the drawing carried round onto the flank
            for (let j = 0; j < 3; j++) rgb[w * 3 + j] = Math.min(255, (from ? from[j] : d[of + j]) * shade_);
            thin[w] = d[k * 4 + 3];
          }
        }
        if (at >= t) break;
      }
    }
  });
  const out = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = out.getContext('2d'), data = g.createImageData(W, H), px = data.data, line = hex(edge);
  for (let k = W; k < W * H - W; k++) {
    if (who[k] < 0) { const full = q => who[q] >= 0 && thin[q] === 255; if (Math.abs(c) < 0.98 && (full(k - 1) || full(k + 1) || full(k - W) || full(k + W))) { px[k * 4] = line[0]; px[k * 4 + 1] = line[1]; px[k * 4 + 2] = line[2]; px[k * 4 + 3] = 255; } continue; }
    const over = q => who[q] >= 0 && who[q] !== who[k] && depth[q] > depth[k] + 4, dim = Math.abs(c) < 0.98 && (over(k - 1) || over(k + 1) || over(k - W) || over(k + W)) ? 0.7 : 1;
    for (let j = 0; j < 3; j++) px[k * 4 + j] = rgb[k * 3 + j] * dim;
    px[k * 4 + 3] = thin[k];
  }
  g.putImageData(data, 0, 0);
  return out;
}
/** For a figure drawn flat (inflate), which has no true side: it turns as far as a three-quarter view, front or back. */
export function quarter(yaw, most = 0.8) {
  const a = Math.atan2(Math.sin(yaw), Math.cos(yaw)), far = Math.abs(a);
  return far <= 2.1 ? Math.max(-most, Math.min(most, a * 0.5)) : Math.sign(a) * (Math.PI - Math.min(most, Math.PI - far));
}