// YsmereArt.Canvas: little pictures drawn pixel by pixel, then blown up crisp. Colours are [r, g, b]; null is clear.

export const css = c => `rgb(${c[0]},${c[1]},${c[2]})`;
export const lighten = (c, d) => c.map(v => Math.min(255, v + d));
export const darken = (c, f) => c.map(v => Math.trunc(v * f));

export class Canvas {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.px = new Array(w * h).fill(null);
  }
  set(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = c; }
  rect(x, y, w, h, c) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, c); }
  hline(a, b, y, c) { for (let i = a; i <= b; i++) this.set(i, y, c); }
  vline(x, a, b, c) { for (let j = a; j <= b; j++) this.set(x, j, c); }
  line(x0, y0, x1, y1, c) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let k = 0; k <= n; k++) this.set(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n, c);
  }
  /** A ring of `edge` with a filled middle. */
  blob(cx, cy, rx, ry, fill, edge) {
    for (let y = Math.trunc(cy - ry - 1); y <= cy + ry + 1; y++) {
      for (let x = Math.trunc(cx - rx - 1); x <= cx + rx + 1; x++) {
        const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
        if (d <= 1) this.set(x, y, d > 0.72 ? edge : fill);
      }
    }
  }
  outline() {
    const was = this.px.slice(), at = (x, y) => (x >= 0 && y >= 0 && x < this.w && y < this.h ? was[y * this.w + x] : null);
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (was[y * this.w + x]) continue;
        const near = at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1);
        if (near) this.px[y * this.w + x] = darken(near, 0.45);
      }
    }
  }
  done(outline, scale = 3) {
    if (outline) this.outline();
    const image = document.createElement('canvas');
    image.width = Math.round(this.w * scale);
    image.height = Math.round(this.h * scale);
    const g = image.getContext('2d');
    this.px.forEach((c, i) => {
      if (!c) return;
      g.fillStyle = css(c);
      const x = i % this.w, y = Math.floor(i / this.w);
      g.fillRect(Math.floor(x * scale), Math.floor(y * scale), Math.ceil(scale), Math.ceil(scale));
    });
    return image;
  }
}

const made = new Map();
/** A picture made once and kept under `key`. */
export function kept(key, make) {
  let image = made.get(key);
  if (!image) {
    if (made.size > 900) made.clear();
    made.set(key, image = make());
  }
  return image;
}
