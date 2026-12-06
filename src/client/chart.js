// The corner map and the full star chart (StarChart.java).

import { VIEW_W, VIEW_H } from '../sim/space.js';
import { PLANETS, FINAL, RING, level, label, isDone, maxLevel, unlocked, planetsOut as allOut, planetPos, reach, regionOf, regionAt, regionOrigin, regionName, REGIONS } from '../sim/starchart.js';
import { GALAXIES, specOf } from '../sim/frontier/specs.js';
const specSystem = name => specOf(name)?.system;

/** The planets out there in one part of space (the first system, or a galaxy). */
const planetsOut = (progress, region = 'HOME') => allOut(progress).filter(n => regionOf(n) === region);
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
  const region = regionAt(ship.x, ship.y), o = regionOrigin(region);
  const k = (S / 2 - 5) / reach(progress, region);
  if (region === 'HOME') for (let l = 1; l <= maxLevel(progress); l++) ring(ctx, progress, l, S / 2, S / 2, k, 1, 150);
  for (const name of planetsOut(progress, region)) {
    const p = planetPos(name);
    const x = S / 2 + Math.trunc((p.x - o.x) * k), y = S / 2 + Math.trunc((p.y - o.y) * k);
    dot(ctx, x, y, 3, css(mainColor(name)));
    if (!isDone(progress, name) && Math.trunc(state.tick / 25) % 2 === 0) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  const clamp = v => Math.max(5, Math.min(S - 5, v));
  shipArrow(ctx, clamp(S / 2 + Math.trunc((ship.x - o.x) * k)), clamp(S / 2 + Math.trunc((ship.y - o.y) * k)), ship.dirX, ship.dirY);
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
    this.region = null; // which part of space is shown: the first system, or a galaxy (Tab changes it)
  }

  /** The part of space on show: where the ship is, until Tab picks another. */
  where(state) { return this.region ?? regionAt(state.ship.x, state.ship.y); }

  /** Returns { close: true, course: name | null } when the chart should go away, otherwise null. */
  update(input, state) {
    this.age++;
    const { pressed, mouse } = input;
    if (pressed.has('m') || pressed.has('escape')) return { close: true, course: null };
    if (pressed.has('tab')) { // on to the next part of space that has a planet out
      const open = REGIONS.filter(r => planetsOut(state.progress, r).length), at = open.indexOf(this.where(state));
      this.region = open[(at + 1) % open.length]; this.selected = 0;
    }
    const planets = planetsOut(state.progress, this.where(state));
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

    const hover = !this.keyboardFocus && mouse.inside ? this.planetAt(state.progress, mouse, this.where(state)) : null;
    this.focus = hover || planets[Math.min(this.selected, planets.length - 1)];
    if (this.age <= 2) return null;
    if (pressed.has('enter') || pressed.has('e')) return { close: true, course: this.focus };
    if (input.clicks.length > 0) return { close: true, course: this.planetAt(state.progress, input.clicks[0], this.where(state)) };
    return null;
  }

  scale(progress, region) {
    return (CHART_H / 2 - 30) / reach(progress, region);
  }

  planetAt(progress, point, region) {
    const k = this.scale(progress, region), o = regionOrigin(region);
    return planetsOut(progress, region).find(name => {
      const p = planetPos(name);
      return Math.hypot(point.x - CHART_X - (CHART_W / 2 + (p.x - o.x) * k), point.y - CHART_Y - (CHART_H / 2 + (p.y - o.y) * k)) < 12;
    }) || null;
  }

  draw(ctx, state) {
    const progress = state.progress, region = this.where(state), planets = planetsOut(progress, region), k = this.scale(progress, region), o = regionOrigin(region);
    const focus = this.focus || planets[0];
    const mx = CHART_W / 2, my = CHART_H / 2;
    ctx.save();
    ctx.translate(CHART_X, CHART_Y);
    ctx.beginPath();
    ctx.rect(0, 0, CHART_W, CHART_H);
    ctx.clip();
    ctx.fillStyle = css([6, 8, 22], 240);
    ctx.fillRect(0, 0, CHART_W, CHART_H);

    for (let l = 1; region === 'HOME' && l <= maxLevel(progress); l++) {
      ring(ctx, progress, l, mx, my, k, 2, 170);
      const r = Math.trunc(l * RING * k);
      const tag = l === FINAL ? 'FINAL' : `LV ${l}`;
      const tx = mx + Math.trunc(r * 0.38) - textWidth(tag) / 2, ty = my - Math.trunc(r * 0.925) - 4;
      if (ty > 24) drawShadowed(ctx, tag, tx, ty, 1, '#fff');
    }

    for (const name of planets) {
      const p = planetPos(name);
      const active = name === focus;
      const x = mx + Math.trunc((p.x - o.x) * k), y = my + Math.trunc((p.y - o.y) * k), s = active ? 22 : 16;
      if (active) {
        ctx.strokeStyle = 'rgb(255,220,92)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(x, y, s / 2 + 7 + (Math.trunc(this.age / 8) % 2), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.drawImage(globe(name), x - s / 2, y - s / 2, s, s);
      drawShadowed(ctx, name, x - textWidth(name) / 2, y + s / 2 + 2, 1, css(brightColor(name)));
      if (isDone(progress, name)) dot(ctx, x + s / 2, y - s / 2, 3.5, 'rgb(110,255,140)');
    }

    this.drawLevels(ctx, progress, focus, region);
    const sx = mx + Math.trunc((state.ship.x - o.x) * k), sy = my + Math.trunc((state.ship.y - o.y) * k);
    if (sx > 6 && sy > 6 && sx < CHART_W - 6 && sy < CHART_H - 6) shipArrow(ctx, sx, sy, state.ship.dirX, state.ship.dirY);
    drawText(ctx, 'STAR CHART', 12, 10, 3, 'rgb(200,210,255)');
    drawShadowed(ctx, regionName(region) + (REGIONS.filter(r => planetsOut(progress, r).length).length > 1 ? '   TAB: NEXT PART OF SPACE' : ''), 12, 34, 1, 'rgb(255,224,130)');
    drawText(ctx, 'ARROWS SELECT   ENTER / E CONFIRM   CLICK TO SET COURSE   M CLOSES', 12, CHART_H - 16, 1, 'rgb(160,170,220)');
    if (focus) {
      const line = `${focus.toUpperCase()}  ${label(focus)}  ${blurb(focus)}`;
      drawShadowed(ctx, line, CHART_W - 12 - textWidth(line), 34, 1, 'rgb(255,224,130)');
    }
    ctx.restore();
  }

  /** The side list: every level, its planets in their own colours. */
  drawLevels(ctx, progress, focus, region = 'HOME') {
    let y = 54;
    if (region !== 'HOME') { // a galaxy: its systems, and the planets of each
      const g = GALAXIES.find(x => x.id === region);
      for (const system of g.systems) {
        drawShadowed(ctx, system, 14, y, 1, '#fff');
        y += 11;
        for (const name of planetsOut(progress, region).filter(n => PLANETS.includes(n) && specSystem(n) === system)) {
          const color = brightColor(name);
          if (name === focus) { ctx.fillStyle = css(color, 60); ctx.fillRect(12, y - 2, 150, 11); }
          ctx.fillStyle = css(color); ctx.fillRect(16, y, 7, 7);
          drawShadowed(ctx, name + (isDone(progress, name) ? '  DONE' : ''), 28, y, 1, css(color));
          y += 11;
        }
        y += 5;
      }
      return;
    }
    for (let l = 0; l <= FINAL; l++) {
      const mine = PLANETS.filter(n => level(n) === l && regionOf(n) === 'HOME');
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
