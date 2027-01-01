// Makes a flat picture look like a solid thing, as the Pause does: lit from above and to the left, rounding away at its
// edges, darker underneath. It works on the art's own dots, so the pixels stay the size they were.

const LIGHT = (() => { const v = [-0.5, -0.72, 0.62], n = Math.hypot(...v); return v.map(x => x / n); })();

/** Shades the dots of `data` (w by h). Anything see-through (a glow, a shadow) is left as it was. */
function relief(data, w, h) {
  const a = data.data, n = w * h, d = new Float32Array(n);
  let top = h, bottom = 0;
  for (let i = 0; i < n; i++) if (a[i * 4 + 3] >= 200) { d[i] = 1e4; const y = (i / w) | 0; if (y < top) top = y; if (y > bottom) bottom = y; }
  if (bottom <= top) return;
  // how far each dot is from the edge of the thing
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]);
  const near = (x, y, i, sx, sy) => { d[i] = Math.min(d[i], at(x - sx, y) + 1, at(x, y - sy) + 1, at(x - sx, y - sy) + 1.4, at(x + sx, y - sy) + 1.4); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[y * w + x]) near(x, y, y * w + x, 1, 1);
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) if (d[y * w + x]) near(x, y, y * w + x, -1, -1);
  let deep = 0;
  for (let i = 0; i < n; i++) if (d[i] > deep) deep = d[i];
  const R = Math.max(2.5, Math.min(11, deep * 0.85)); // a big body rounds over further than a thin leg
  const z = new Float32Array(n);
  for (let i = 0; i < n; i++) if (d[i]) { const k = R - Math.min(R, d[i] - 0.4); z[i] = Math.sqrt(Math.max(0, R * R - k * k)); }
  const zz = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : z[y * w + x]);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!d[i]) continue;
      const nx = -(zz(x + 1, y) - zz(x - 1, y)) / 2, ny = -(zz(x, y + 1) - zz(x, y - 1)) / 2, len = Math.hypot(nx, ny, 1.1);
      let lit = (nx * LIGHT[0] + ny * LIGHT[1] + 1.1 * LIGHT[2]) / len - LIGHT[2];
      lit += (0.45 - (y - top) / (bottom - top)) * 0.22 + ((x + y) & 1) * 0.06 - 0.03; // the underside, and a soft step between tones
      const k = lit > 0.28 ? 1.42 : lit > 0.1 ? 1.18 : lit > -0.16 ? 1 : lit > -0.4 ? 0.72 : 0.5;
      if (k === 1) continue;
      const o = i * 4, up = k > 1 ? (k - 1) * 40 : 0;
      a[o] = Math.min(255, a[o] * k * (k < 1 ? 0.94 : 1) + up);
      a[o + 1] = Math.min(255, a[o + 1] * k * (k < 1 ? 0.9 : 1) + up * 0.75);
      a[o + 2] = Math.min(255, a[o + 2] * k * (k < 1 ? 1.12 : 1) + up * 0.4);
    }
  }
}

const board = (w, h) => {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingEnabled = false;
  return [c, g];
};

/**
 * The same sprite, solid: same size, same extras hung on it. `cell` is how many of its pixels make one dot.
 * Do it once, where the sprite is made.
 */
export function rounded(sprite, cell = 1) {
  if (!sprite?.width || !sprite.height) return sprite;
  let out = kept.get(sprite);
  if (!out) kept.set(sprite, out = shaded(sprite, cell));
  return out;
}

const kept = new WeakMap();
function shaded(sprite, cell) {
  const w = Math.ceil(sprite.width / cell), h = Math.ceil(sprite.height / cell), [small, g] = board(w, h);
  g.drawImage(sprite, 0, 0, sprite.width / cell, sprite.height / cell);
  const data = g.getImageData(0, 0, w, h);
  relief(data, w, h);
  g.putImageData(data, 0, 0);
  const out = Object.assign(document.createElement('canvas'), { width: sprite.width, height: sprite.height }), o = out.getContext('2d'); // (a plain canvas: it is only drawn from)
  o.imageSmoothingEnabled = false;
  o.drawImage(small, 0, 0, w * cell, h * cell);
  return Object.assign(out, sprite);
}

let live = null;
/** For a thing drawn afresh every frame with `g`: draws it aside, shades it, and lays it down. (cx, cy) is its middle. */
export function solid(g, cx, cy, w, h, draw) {
  const left = Math.floor((cx - w / 2) / 4) * 4, top = Math.floor((cy - h / 2) / 4) * 4;
  if (left > 960 || top > 640 || left + w < 0 || top + h < 0) return;
  live ??= [board(1, 1), board(1, 1)];
  const [[big, b], [small, s]] = live;
  if (big.width !== w || big.height !== h) { big.width = w; big.height = h; small.width = w / 4; small.height = h / 4; }
  b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, w, h); b.translate(-left, -top); b.imageSmoothingEnabled = false;
  const was = g.ctx;
  g.ctx = b;
  try { draw(); } finally { g.ctx = was; }
  s.clearRect(0, 0, w / 4, h / 4); s.imageSmoothingEnabled = false; s.drawImage(big, 0, 0, w / 4, h / 4);
  const data = s.getImageData(0, 0, w / 4, h / 4);
  relief(data, w / 4, h / 4);
  s.putImageData(data, 0, 0);
  const smooth = was.imageSmoothingEnabled;
  was.imageSmoothingEnabled = false;
  was.drawImage(small, left, top, w, h);
  was.imageSmoothingEnabled = smooth;
}
