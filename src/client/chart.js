// The corner map and the full star chart (StarChart.java).

import { VIEW_W, VIEW_H } from '../sim/space.js';
import { JavaRandom } from '../sim/rng.js';
import { PLANETS, FINAL, RING, level, label, isDone, maxLevel, unlocked, planetsOut, planetPos, reach } from '../sim/starchart.js';
import { drawText, drawShadowed, textWidth } from './pixeltext.js';
import { globe, brightColor, mainColor, blurb, css } from './planetart.js';

export const CORNER = { x: 6, y: 4, w: 104, h: 116 };
const CHART_W = 920, CHART_H = 600;
const CHART_X = (VIEW_W - CHART_W) / 2, CHART_Y = (VIEW_H - CHART_H) / 2;

/** A level's ring, in arcs: each planet of the level colours the stretch of ring it sits on. */
function ring(ctx, progress, lv, mx, my, k, width, alpha) {
  const mine = planetsOut(progress).filter(n => level(n) === lv);
  const r = Math.trunc(lv * RING * k);
  const share = 360 / Math.max(1, mine.length);
  for (const name of mine) {
    const p = planetPos(name);
    const middle = Math.atan2(-p.y, p.x) * 180 / Math.PI; // measured anticlockwise
    const from = Math.round(middle - share / 2);
    const span = Math.ceil(share) - (mine.length > 1 ? 2 : 0);
    const color = brightColor(name);
    for (const [w, a] of [[width * 4, alpha / 6], [width, alpha]]) {
      ctx.strokeStyle = css(color, a);
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.arc(mx, my, r, -from * Math.PI / 180, -(from + span) * Math.PI / 180, true);
      ctx.stroke();
    }
  }
}

function shipArrow(ctx, x, y, dx, dy) {
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(x + dx * 7, y + dy * 7);
  ctx.lineTo(x - (dx * 4 + dy * 4), y - (dy * 4 - dx * 4));
  ctx.lineTo(x - (dx * 4 - dy * 4), y - (dy * 4 + dx * 4));
  ctx.fill();
}

function dot(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function drawCorner(ctx, state) {
  const S = 104, progress = state.progress, ship = state.ship;
  ctx.save();
  ctx.translate(CORNER.x, CORNER.y);
  ctx.fillStyle = css([8, 10, 26], 220);
  ctx.fillRect(0, 0, CORNER.w, CORNER.h);
  ctx.strokeStyle = 'rgb(110,130,220)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, CORNER.w - 1, CORNER.h - 1);
  const k = (S / 2 - 5) / reach(progress);
  for (let l = 1; l <= maxLevel(progress); l++) ring(ctx, progress, l, S / 2, S / 2, k, 1, 150);
  for (const name of planetsOut(progress)) {
    const p = planetPos(name);
    const x = S / 2 + Math.trunc(p.x * k), y = S / 2 + Math.trunc(p.y * k);
    dot(ctx, x, y, 3, css(mainColor(name)));
    if (!isDone(progress, name) && Math.trunc(state.tick / 25) % 2 === 0) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  shipArrow(ctx, S / 2 + Math.trunc(ship.x * k), S / 2 + Math.trunc(ship.y * k), ship.dirX, ship.dirY);
  const hint = 'M: STAR CHART';
  drawText(ctx, hint, (S - textWidth(hint)) / 2, S + 2, 1, 'rgb(170,185,240)');
  ctx.restore();
}

/** The full chart. Which planet is picked out is this player's own business, so it lives here and not in the simulation. */
export class StarChartScreen {
  constructor() {
    this.selected = 0;
    this.keyboardFocus = false;
    this.lastMouse = null;
    this.focus = null;
    this.age = 0;
  }

  /** Returns { close: true, course: name | null } when the chart should go away, otherwise null. */
  update(input, state) {
    this.age++;
    const { pressed, mouse } = input;
    if (pressed.has('m') || pressed.has('escape')) return { close: true, course: null };
    const planets = planetsOut(state.progress);
    if (planets.length === 0) return null;

    const back = pressed.has('arrowup') || pressed.has('arrowleft');
    const on = pressed.has('arrowdown') || pressed.has('arrowright');
    if (back) this.selected = Math.max(0, this.selected - 1);
    if (on) this.selected = Math.min(planets.length - 1, this.selected + 1);
    if (back || on) this.keyboardFocus = true;
    if (mouse.inside && (!this.lastMouse || this.lastMouse.x !== mouse.x || this.lastMouse.y !== mouse.y)) {
      if (this.lastMouse) this.keyboardFocus = false;
      this.lastMouse = { x: mouse.x, y: mouse.y };
    }

    const hover = !this.keyboardFocus && mouse.inside ? this.planetAt(state.progress, mouse) : null;
    this.focus = hover || planets[Math.min(this.selected, planets.length - 1)];
    if (this.age <= 2) return null;
    if (pressed.has('enter') || pressed.has('e')) return { close: true, course: this.focus };
    if (input.clicks.length > 0) return { close: true, course: this.planetAt(state.progress, input.clicks[0]) };
    return null;
  }

  scale(progress) {
    return (CHART_H / 2 - 30) / reach(progress);
  }

  planetAt(progress, point) {
    const k = this.scale(progress);
    return planetsOut(progress).find(name => {
      const p = planetPos(name);
      return Math.hypot(point.x - CHART_X - (CHART_W / 2 + p.x * k), point.y - CHART_Y - (CHART_H / 2 + p.y * k)) < 12;
    }) || null;
  }

  draw(ctx, state) {
    const progress = state.progress, planets = planetsOut(progress), k = this.scale(progress);
    const focus = this.focus || planets[0];
    const mx = CHART_W / 2, my = CHART_H / 2;
    ctx.save();
    ctx.translate(CHART_X, CHART_Y);
    ctx.beginPath();
    ctx.rect(0, 0, CHART_W, CHART_H);
    ctx.clip();

    // deep-space background with a faint starfield
    const rnd = new JavaRandom(99);
    ctx.fillStyle = css([4, 5, 14], 245);
    ctx.fillRect(0, 0, CHART_W, CHART_H);
    for (let i = 0; i < 120; i++) {
      const sx = rnd.nextInt(CHART_W), sy = rnd.nextInt(CHART_H);
      const br = 140 + rnd.nextInt(115);
      ctx.fillStyle = `rgb(${br},${br + 10},${br + 30})`;
      ctx.fillRect(sx, sy, 1, 1);
    }

    // constellation lines: join planets on the same level ring
    for (let l = 1; l <= maxLevel(progress); l++) {
      const mine = planets.filter(n => level(n) === l);
      if (mine.length < 2) continue;
      const pts = mine.map(name => { const p = planetPos(name); return [mx + Math.trunc(p.x * k), my + Math.trunc(p.y * k)]; });
      ctx.strokeStyle = 'rgb(70,80,130)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(...pts[0]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(...pts[i]);
      ctx.lineTo(...pts[0]);
      ctx.stroke();
    }

    for (let l = 1; l <= maxLevel(progress); l++) {
      ring(ctx, progress, l, mx, my, k, 2, 170);
      const r = Math.trunc(l * RING * k);
      const tag = l === FINAL ? 'FINAL' : `LV ${l}`;
      const tx = mx + Math.trunc(r * 0.38) - textWidth(tag) / 2, ty = my - Math.trunc(r * 0.925) - 4;
      if (ty > 24) drawShadowed(ctx, tag, tx, ty, 1, '#fff');
    }

    // route line from the ship to the selected planet
    if (focus) {
      const sx = mx + Math.trunc(state.ship.x * k), sy = my + Math.trunc(state.ship.y * k);
      const fp = planetPos(focus);
      const fx = mx + Math.trunc(fp.x * k), fy = my + Math.trunc(fp.y * k);
      ctx.strokeStyle = 'rgb(255,220,92)';
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(fx, fy);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    for (const name of planets) {
      const p = planetPos(name);
      const active = name === focus;
      const x = mx + Math.trunc(p.x * k), y = my + Math.trunc(p.y * k), s = active ? 22 : 16;
      if (active) {
        ctx.strokeStyle = 'rgb(255,220,92)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(x, y, s / 2 + 8 + (Math.trunc(this.age / 8) % 3), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.drawImage(globe(name), x - s / 2, y - s / 2, s, s);
      drawShadowed(ctx, name, x - textWidth(name) / 2, y + s / 2 + 2, 1, css(brightColor(name)));
      if (isDone(progress, name)) dot(ctx, x + s / 2, y - s / 2, 3.5, 'rgb(110,255,140)');
    }

    this.drawLevels(ctx, progress, focus);
    shipArrow(ctx, mx + Math.trunc(state.ship.x * k), my + Math.trunc(state.ship.y * k), state.ship.dirX, state.ship.dirY);
    drawText(ctx, 'STAR CHART', 12, 10, 3, 'rgb(200,210,255)');
    drawText(ctx, 'ARROWS SELECT   ENTER / E CONFIRM   CLICK TO SET COURSE   M CLOSES', 12, CHART_H - 16, 1, 'rgb(160,170,220)');
    if (focus) {
      const line = `${focus.toUpperCase()}  ${label(focus)}  ${blurb(focus)}`;
      drawShadowed(ctx, line, CHART_W - 12 - textWidth(line), 34, 1, 'rgb(255,224,130)');
    }
    ctx.restore();
  }

  /** The side list: every level, its planets in their own colours. */
  drawLevels(ctx, progress, focus) {
    let y = 42;
    for (let l = 0; l <= FINAL; l++) {
      if (l === 0 && !progress.school) continue; // training is only in the tutorial
      const mine = PLANETS.filter(n => level(n) === l);
      const open = mine.filter(n => unlocked(progress, n) || isDone(progress, n));
      const head = (l === 0 ? 'TRAINING' : l === FINAL ? 'FINAL LEVEL' : `LEVEL ${l}`) + (open.length ? '' : '  (LOCKED)');
      drawShadowed(ctx, head, 14, y, 1, open.length ? '#fff' : 'rgb(110,116,150)');
      y += 11;
      for (const name of open) {
        const color = brightColor(name);
        if (name === focus) {
          ctx.fillStyle = css(color, 60);
          ctx.fillRect(12, y - 2, 124, 11);
        }
        ctx.fillStyle = css(color);
        ctx.fillRect(16, y, 7, 7);
        drawShadowed(ctx, name + (isDone(progress, name) ? '  DONE' : ''), 28, y, 1, css(color));
        y += 11;
      }
      y += 5;
    }
  }
}
