// On-screen controls: the speed dial, the engine flame, buttons and the speech box.
// They read the state and draw; they never change it.

import { VIEW_W, VIEW_H, MIN_SPEED, MAX_SPEED } from '../sim/space.js';
import { drawText, textWidth } from './pixeltext.js';

export const inRect = (p, r) => p.x >= r.x && p.y >= r.y && p.x < r.x + r.w && p.y < r.y + r.h;

// ---- speed dial (SpeedControl.java) ----

const SIZE = 130;
const C = SIZE / 2;
const START_ANGLE = 135;
const SWEEP = 270;

export const DIAL = { x: VIEW_W - 75 - C, y: VIEW_H - 75 - C, w: SIZE, h: SIZE };

/** The speed a press at p asks for, or null in the very centre. */
export function dialValue(p) {
  const dx = p.x - (DIAL.x + C), dy = p.y - (DIAL.y + C);
  if (dx * dx + dy * dy <= 64) return null;
  let rel = ((Math.atan2(dy, dx) * 180 / Math.PI - START_ANGLE) % 360 + 360) % 360;
  if (rel > SWEEP) rel = rel > SWEEP + (360 - SWEEP) / 2 ? 0 : SWEEP; // bottom gap: snap to nearest end
  return MIN_SPEED + (rel / SWEEP) * (MAX_SPEED - MIN_SPEED);
}

/** The stepped "pixel circle" of GameSprites.fillBlock. */
function bands(x, y, w, h) {
  const a = Math.floor(w / 5), b = Math.floor(h / 5), a2 = Math.floor(a / 2), b1 = Math.floor(b / 2);
  if (Math.min(w, h) < 6 || a2 === 0 || b1 === 0) return [[x, y, w, h]];
  return [[x + a, y, w - 2 * a, b1], [x + a2, y + b1, w - 2 * a2, b - b1], [x, y + b, w, h - 2 * b],
    [x + a2, y + h - b, w - 2 * a2, b - b1], [x + a, y + h - b1, w - 2 * a, b1]];
}

export function drawDial(ctx, ship, locked) {
  ctx.save();
  ctx.translate(DIAL.x, DIAL.y);
  const at = (deg, r) => [C + r * Math.cos(deg * Math.PI / 180), C + r * Math.sin(deg * Math.PI / 180)];
  const line = (deg, r0, r1, color) => {
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(...at(deg, r0));
    ctx.lineTo(...at(deg, r1));
    ctx.stroke();
  };

  ctx.fillStyle = locked ? 'rgba(90,90,100,1)' : 'rgb(120,190,255)';
  for (const r of bands(2, 2, SIZE - 4, SIZE - 4)) ctx.fillRect(...r);
  ctx.fillStyle = `rgb(10,14,26)`;
  for (const r of bands(5, 5, SIZE - 10, SIZE - 10)) ctx.fillRect(...r);

  ctx.lineWidth = 1;
  const t = (ship.speed - MIN_SPEED) / (MAX_SPEED - MIN_SPEED);
  for (let deg = 0; deg <= t * SWEEP; deg += 0.5) {
    const p = deg / SWEEP;
    line(START_ANGLE + deg, 50, 56, locked ? 'rgb(100,100,100)' : `rgb(${Math.min(255, 510 * p) | 0},${Math.min(255, 510 * (1 - p)) | 0},40)`);
  }

  ctx.font = '10px Arial, sans-serif';
  ctx.textAlign = 'center';
  for (let i = 0; i <= 10; i++) {
    const deg = START_ANGLE + i * SWEEP / 10, major = i % 2 === 0;
    line(deg, major ? 40 : 44, 48, 'rgb(200,210,230)');
    if (major) {
      const [x, y] = at(deg, 30);
      ctx.fillStyle = 'rgb(200,210,230)';
      ctx.fillText(String(Math.round(MIN_SPEED + i * (MAX_SPEED - MIN_SPEED) / 10)), x, y + 4);
    }
  }

  const [mx, my] = at(START_ANGLE + (ship.throttle - MIN_SPEED) / (MAX_SPEED - MIN_SPEED) * SWEEP, 59);
  ctx.fillStyle = locked ? 'rgb(120,120,130)' : 'rgb(0,230,255)';
  ctx.fillRect(Math.round(mx) - 3, Math.round(my) - 3, 6, 6);

  const needle = START_ANGLE + t * SWEEP;
  ctx.fillStyle = locked ? 'rgb(150,150,150)' : 'rgb(255,90,60)';
  ctx.beginPath();
  ctx.moveTo(...at(needle, 44));
  ctx.lineTo(...at(needle + 90, 4));
  ctx.lineTo(...at(needle - 90, 4));
  ctx.fill();

  ctx.fillStyle = 'rgb(220,225,235)';
  for (const r of bands(C - 5, C - 5, 10, 10)) ctx.fillRect(...r);

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.fillText(ship.speed.toFixed(1), C, C + 28);
  ctx.font = '9px Arial, sans-serif';
  ctx.fillText('SPEED', C, C + 42);
  ctx.restore();
}

// ---- engine flame (RocketFlame.java) ----

const P = 8, COLS = 14, ROWS = 7, OVERLAP = 12;

/** A new flickering shape: a list of squares. */
export function makeFlame(intensity) {
  if (intensity <= 0) return [];
  const random = n => Math.floor(Math.random() * n);
  const len = Math.max(3, Math.trunc(COLS * (0.5 + 0.5 * intensity)) - random(3));
  const maxHalf = intensity > 0.7 ? 3 : 2;
  const squares = [];
  for (let k = 0; k < len; k++) {
    const half = Math.round(maxHalf * (1 - k / len));
    for (let r = -half; r <= half; r++) {
      const dist = Math.abs(r);
      if (dist === half && half > 0 && random(100) < 30) continue;
      const color = dist === 0 && k < len * 0.5 ? 'rgb(255,250,200)'
        : dist <= 1 && k < len * 0.75 ? 'rgb(255,220,60)'
          : dist <= 2 ? 'rgb(255,140,20)' : 'rgb(220,50,20)';
      squares.push({ x: (COLS - 1 - k) * P, y: (Math.floor(ROWS / 2) + r) * P, color });
    }
  }
  return squares;
}

export function drawFlame(ctx, squares, ship, rocketLength) {
  if (squares.length === 0) return;
  const dist = rocketLength / 2 - OVERLAP + COLS * P / 2;
  ctx.save();
  ctx.translate(Math.round(VIEW_W / 2 - ship.dirX * dist), Math.round(VIEW_H / 2 - ship.dirY * dist));
  ctx.rotate(Math.atan2(ship.dirY, ship.dirX));
  for (const s of squares) {
    ctx.fillStyle = s.color;
    ctx.fillRect(s.x - COLS * P / 2, s.y - ROWS * P / 2, P, P);
  }
  ctx.restore();
}

// ---- buttons and speech box ----

export function drawButton(ctx, rect, text, lit = true) {
  ctx.fillStyle = 'rgb(16,12,26)';
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  ctx.fillStyle = lit ? 'rgb(255,214,90)' : 'rgb(100,104,130)';
  ctx.fillRect(rect.x, rect.y, rect.w, 2);
  ctx.fillRect(rect.x, rect.y + rect.h - 2, rect.w, 2);
  ctx.fillRect(rect.x, rect.y, 2, rect.h);
  ctx.fillRect(rect.x + rect.w - 2, rect.y, 2, rect.h);
  drawText(ctx, text, rect.x + (rect.w - textWidth(text)) / 2, rect.y + (rect.h - 7) / 2, 1, lit ? 'rgb(255,240,200)' : 'rgb(150,156,190)');
}

/** Has a speech box been up long enough? Once typed out it stays about four seconds, longer for long lines.
 *  `shown` counts characters, going up `rate` a tick. */
export const dialogueOver = (text, shown, rate) => shown > text.length + rate * (200 + 3 * text.length);

/** The box along the bottom of the screen. `shown` is how many characters have been typed out. */
export function drawDialogue(ctx, text, shown) {
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'left';
  const x = 10, w = VIEW_W - 20, textW = w - 38;
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > textW) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  lines.push(line);

  const h = lines.length * 20 + 28, y = VIEW_H - 10 - h;
  ctx.fillStyle = 'rgba(16,12,26,0.94)';
  ctx.fillRect(x + 4, y + 2, w - 8, h - 4);
  ctx.fillRect(x + 2, y + 4, w - 4, h - 8);
  ctx.fillStyle = 'rgb(176,184,220)';
  ctx.fillRect(x + 4, y, w - 8, 2);
  ctx.fillRect(x + 4, y + h - 2, w - 8, 2);
  ctx.fillRect(x, y + 4, 2, h - 8);
  ctx.fillRect(x + w - 2, y + 4, 2, h - 8);

  ctx.fillStyle = 'rgb(228,232,245)';
  let left = shown;
  lines.forEach((l, i) => {
    if (left > 0) ctx.fillText(l.slice(0, left), x + 18, y + 28 + i * 20);
    left -= l.length + 1;
  });
}
