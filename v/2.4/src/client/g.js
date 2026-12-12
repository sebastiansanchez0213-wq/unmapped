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

  oval(x, y, w, h) {
    this.ctx.beginPath();
    this.ctx.ellipse(x + w / 2, y + h / 2, Math.max(0, w / 2), Math.max(0, h / 2), 0, 0, Math.PI * 2);
    this.ctx.fill();
  }

  ring(x, y, w, h) {
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();
    this.ctx.ellipse(x + w / 2, y + h / 2, Math.max(0, w / 2), Math.max(0, h / 2), 0, 0, Math.PI * 2);
    this.ctx.stroke();
  }

  line(x1, y1, x2, y2) {
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();
    this.ctx.moveTo(x1 + 0.5, y1 + 0.5);
    this.ctx.lineTo(x2 + 0.5, y2 + 0.5);
    this.ctx.stroke();
  }

  poly(xs, ys) {
    this.ctx.beginPath();
    xs.forEach((x, i) => (i === 0 ? this.ctx.moveTo(x, ys[i]) : this.ctx.lineTo(x, ys[i])));
    this.ctx.closePath();
    this.ctx.fill();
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
