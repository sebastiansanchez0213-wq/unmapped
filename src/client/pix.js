// A small pixel workshop for the puppet city: lumpy shapes in four tones lit from the top left, with a 1-dot darker
// outline, painted once onto little canvases and stamped from then on. Drawing only.

/** A ramp: [outline, shade, body, light]. */
export const ramp = (o, s, b, l) => [o, s, b, l];
export const WOOD = ramp('#2a140e', '#7a4a2a', '#a86c3c', '#d29a60');
export const DARKWOOD = ramp('#1a0c0a', '#4a2a1c', '#6a3e28', '#90603c');
export const IRON = ramp('#14121a', '#46434f', '#6c6878', '#a8a4b4');
export const GOLD = ramp('#4a2c08', '#a8741c', '#e0ac34', '#ffe288');
export const BONE = ramp('#3a2c30', '#bcae9c', '#e8dcc6', '#fff8e8');
export const RED = ramp('#2c060e', '#7a1424', '#b42438', '#e05a5c');
export const PURPLE = ramp('#14082a', '#3c2064', '#5c3692', '#8a62c0');
export const TEAL = ramp('#06201e', '#1c5450', '#2c7e74', '#58b4a0');
export const SKIN = ramp('#3a1c14', '#b87c58', '#e4ac80', '#ffd6ac');
export const CLOTH = k => [WOOD, TEAL, RED, PURPLE, IRON, GOLD][k % 6];

const cache = new Map();
/** The painting `key`, w by h dots, made by paint(p) the first time. */
export function part(key, w, h, paint) {
  let c = cache.get(key);
  if (c) return c;
  const cells = new Array(w * h).fill(null);
  const put = (x, y, rmp, tone) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h) cells[y * w + x] = { rmp, tone }; };
  const lit = (u, v) => (u + v < -0.75 ? 3 : u + v > 0.55 ? 1 : 2);
  const p = {
    /** A lumpy round. */
    blob(cx, cy, rx, ry, rmp, lump = 0.08) {
      for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
        const u = (x - cx) / rx, v = (y - cy) / ry, a = Math.atan2(v, u), edge = 1 + lump * Math.sin(a * 5 + cx) * Math.cos(a * 3 + cy);
        if (u * u + v * v <= edge * edge) put(x, y, rmp, lit(u, v));
      }
    },
    /** A board: lit along the top and left, shaded along the bottom and right. */
    box(x, y, bw, bh, rmp) {
      for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) put(x + i, y + j, rmp, j === 0 || i === 0 ? 3 : j === bh - 1 || i === bw - 1 ? 1 : 2);
    },
    /** A four-sided shape from [x, y] corners. */
    poly(points, rmp) {
      const ys = points.map(q => q[1]), xs = points.map(q => q[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        let inside = false;
        for (let i = 0, j = points.length - 1; i < points.length; j = i++) { const [a, b] = points[i], [c2, d] = points[j]; if (b > y + 0.5 !== d > y + 0.5 && x + 0.5 < (c2 - a) * (y + 0.5 - b) / (d - b) + a) inside = !inside; }
        if (inside) put(x, y, rmp, lit((x - (x0 + x1) / 2) / ((x1 - x0) / 2 || 1), (y - (y0 + y1) / 2) / ((y1 - y0) / 2 || 1)));
      }
    },
    line(ax, ay, bx, by, rmp, tone = 1, thick = 1) {
      const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay)) || 1;
      for (let s = 0; s <= n; s++) for (let k = 0; k < thick; k++) put(ax + (bx - ax) * s / n + (Math.abs(by - ay) >= Math.abs(bx - ax) ? k : 0), ay + (by - ay) * s / n + (Math.abs(by - ay) >= Math.abs(bx - ax) ? 0 : k), rmp, tone);
    },
    dot(x, y, colour, bw = 1, bh = 1) { for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) put(x + i, y + j, [colour, colour, colour, colour], 2); },
  };
  paint(p);
  c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const g = c.getContext('2d');
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const q = cells[y * w + x];
    if (!q) continue;
    const edge = x === 0 || y === 0 || x === w - 1 || y === h - 1 || !cells[y * w + x - 1] || !cells[y * w + x + 1] || !cells[(y - 1) * w + x] || !cells[(y + 1) * w + x];
    g.fillStyle = q.rmp[edge ? 0 : q.tone];
    g.fillRect(x, y, 1, 1);
  }
  cache.set(key, c);
  return c;
}

/** Stamp it with its middle at (x, y), each dot `d` wide. */
export function stamp(ctx, c, x, y, d = 3, flip = false) {
  const w = c.width * d, h = c.height * d;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round((x - w / 2) / d) * d + (flip ? w : 0), Math.round((y - h / 2) / d) * d);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(c, 0, 0, w, h);
  ctx.restore();
}
