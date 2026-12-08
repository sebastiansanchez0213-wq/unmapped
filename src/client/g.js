// Greenfoot's drawing calls on a canvas, so the ship's Java drawing code carries over line by line.

import { drawText, drawShadowed, textWidth } from './pixeltext.js';

export const rgb = (r, g, b, a = 255) => `rgba(${r | 0},${g | 0},${b | 0},${Math.max(0, Math.min(255, a)) / 255})`;
export const mod = (a, n) => ((a % n) + n) % n;

export class G {
  constructor(ctx) {
    this.ctx = ctx;
  }

  color(r, g, b, a) {
    this.ctx.fillStyle = this.ctx.strokeStyle = typeof r === 'string' ? r : rgb(r, g, b, a);
  }

  fill(x, y, w, h) {
    if (w > 0 && h > 0) this.ctx.fillRect(x, y, w, h);
  }

  /** The outline of a rectangle, covering w+1 by h+1 pixels as Greenfoot's does. */
  rect(x, y, w, h) {
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  }

  // Round shapes are drawn as steps of the game's pixel size (3 px; finer for tiny ones), so nothing in the game has a smooth edge.
  oval(x, y, w, h) {
    if (w <= 0 || h <= 0) return;
    const S = Math.min(w, h) >= 15 ? 3 : Math.min(w, h) >= 8 ? 2 : 1, rx = w / 2, ry = h / 2, ctx = this.ctx;
    const x0 = Math.round(x), y0 = Math.round(y);
    for (let dy = 0; dy < h; dy += S) {
      const t = (dy + S / 2 - ry) / ry, half = rx * Math.sqrt(Math.max(0, 1 - t * t)), l = Math.round((x0 + rx - half) / S) * S, r = Math.round((x0 + rx + half) / S) * S;
      if (r > l) ctx.fillRect(l, y0 + dy, r - l, Math.min(S, h - dy));
    }
  }

  ring(x, y, w, h) {
    if (w <= 0 || h <= 0) return;
    const S = Math.min(w, h) >= 15 ? 3 : Math.min(w, h) >= 8 ? 2 : 1, rx = w / 2, ry = h / 2, ctx = this.ctx;
    const x0 = Math.round(x), y0 = Math.round(y);
    let prevL = null, prevR = null;
    for (let dy = 0; dy < h; dy += S) {
      const t = (dy + S / 2 - ry) / ry, half = rx * Math.sqrt(Math.max(0, 1 - t * t)), l = Math.round((x0 + rx - half) / S) * S, r = Math.round((x0 + rx + half) / S) * S;
      if (r <= l) continue;
      const edge = prevL === null || dy + S >= h; // the top and bottom rows are whole spans
      if (edge) ctx.fillRect(l, y0 + dy, r - l, S);
      else {
        const a = Math.min(l, prevL), b = Math.max(l + S, prevL), c = Math.min(r - S, prevR), d = Math.max(r, prevR);
        ctx.fillRect(a, y0 + dy, Math.min(b, r) - a, S);
        ctx.fillRect(Math.max(c, l), y0 + dy, d - Math.max(c, l), S);
      }
      prevL = l; prevR = r;
    }
  }

  line(x1, y1, x2, y2) {
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();
    this.ctx.moveTo(x1 + 0.5, y1 + 0.5);
    this.ctx.lineTo(x2 + 0.5, y2 + 0.5);
    this.ctx.stroke();
  }

  /** A filled polygon, as rows of pixels of the game's size (no smoothed edge). */
  poly(xs, ys) {
    const n = xs.length, ctx = this.ctx;
    const top = Math.min(...ys), bottom = Math.max(...ys), left = Math.min(...xs), right = Math.max(...xs);
    const S = Math.min(bottom - top, right - left) >= 15 ? 3 : Math.min(bottom - top, right - left) >= 8 ? 2 : 1;
    for (let y = Math.floor(top / S) * S; y < bottom; y += S) {
      const yc = y + S / 2, hits = [];
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, y1 = ys[i], y2 = ys[j];
        if ((y1 <= yc && y2 > yc) || (y2 <= yc && y1 > yc)) hits.push(xs[i] + (yc - y1) / (y2 - y1) * (xs[j] - xs[i]));
      }
      hits.sort((a, b) => a - b);
      for (let k = 0; k + 1 < hits.length; k += 2) {
        const l = Math.round(hits[k] / S) * S, r = Math.round(hits[k + 1] / S) * S;
        if (r > l) ctx.fillRect(l, y, r - l, S);
      }
    }
  }

  image(image, x, y) {
    this.ctx.drawImage(image, Math.round(x), Math.round(y));
  }

  text(text, x, y, scale, color) {
    drawText(this.ctx, text, Math.round(x), Math.round(y), scale, color);
  }

  shadowed(text, x, y, scale, color) {
    drawShadowed(this.ctx, text, Math.round(x), Math.round(y), scale, color);
  }

  /** Centred on x. */
  label(text, x, y, scale, color) {
    this.shadowed(text, x - textWidth(text, scale) / 2, y, scale, color);
  }
}

/** Lines of `text` no wider than `wide` pixels. */
export function wrap(text, wide) {
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    if (!word) continue;
    if (line && textWidth(`${line} ${word}`, 1) > wide) {
      lines.push(line);
      line = '';
    }
    line = line ? `${line} ${word}` : word;
  }
  lines.push(line);
  return lines;
}
