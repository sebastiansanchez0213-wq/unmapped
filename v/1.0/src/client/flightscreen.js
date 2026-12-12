// The space flight screen: turns this player's keys and clicks into commands for the simulation,
// and draws the simulation's state. Anything only this player sees (open chart, hidden readouts,
// message boxes) is kept here, not in the shared state.

import { VIEW_W, VIEW_H, MAX_SPEED, throttleLocked, tripLeft, planetsInSight } from '../sim/space.js';
import { label, isDone, canFold } from '../sim/starchart.js';
import { JavaRandom } from '../sim/rng.js';
import { Camera } from './camera.js';
import { drawShadowed, textWidth } from './pixeltext.js';
import { globe } from './planetart.js';
import { CORNER, StarChartScreen, drawCorner } from './chart.js';
import { DIAL, dialValue, drawDial, makeFlame, drawFlame, drawButton, drawDialogue, inRect } from './widgets.js';

const ROCKET_W = 76, ROCKET_L = 166;
const SKY_W = 1200, SKY_H = 800;
const YES = { x: 475, y: 575, w: 50, h: 26 };
const NO = { x: 545, y: 575, w: 50, h: 26 };
const RADIO = { x: 20, y: VIEW_H - 120, w: 100, h: 100 };
const RADIO_TOGGLE = { x: VIEW_W / 2 + 136, y: 40, w: 118, h: 24 };
const radioPictures = Object.fromEntries(['connect', 'radio'].map(n => [n, Object.assign(new Image(), { src: `assets/${n}.png` })]));
const SPEED_TOGGLE = { x: VIEW_W / 2 - 124, y: 40, w: 118, h: 24 };
const MAP_TOGGLE = { x: VIEW_W / 2 + 6, y: 40, w: 118, h: 24 };

const mod = (a, n) => ((a % n) + n) % n;

function makeStars() {
  const r = new JavaRandom(31);
  return Array.from({ length: 70 }, () => {
    const depth = 0.4 + r.nextDouble() * 0.6;
    const x = r.nextInt(VIEW_W), y = r.nextInt(VIEW_H);
    return { x, y, depth, color: `rgba(220,232,255,${Math.trunc(80 + 150 * depth) / 255})` };
  });
}

export class FlightScreen {
  constructor(images) {
    this.images = images; // { sky, rocket }
    this.stars = makeStars();
    this.camera = new Camera();
    this.chart = null;
    this.menuOpen = false;
    this.speedShown = true;
    this.mapShown = true;
    this.dragging = false;
    this.flame = [];
    this.askedTyped = 0;
    this.eReady = false;
  }

  /** Called when this player comes to this screen. */
  enter() {
    this.chart = null;
    this.dragging = false;
    this.eReady = false; // the E that took the seat must be let go before it means "faster"
  }

  /** One tick of input. Returns the commands to give the simulation. */
  update(input, state) {
    const commands = [];
    const { pressed, held, mouse } = input;

    if (!held.has('e')) this.eReady = true;
    this.askedTyped = state.asking ? this.askedTyped + 1 : 0;

    const accelerating = !state.asking && state.ship.speed < state.ship.throttle - 0.05;
    this.flame = makeFlame(accelerating ? 0.4 + 0.6 * state.ship.speed / MAX_SPEED : 0);

    if (this.chart) {
      const result = this.chart.update(input, state);
      if (result) {
        this.chart = null;
        if (result.course) commands.push({ type: this.folding ? 'fold' : 'setCourse', planet: result.course });
        this.folding = false;
      }
      return commands;
    }

    if (state.asking) {
      this.menuOpen = false;
      this.dragging = false;
      const yes = pressed.has('y') || input.clicks.some(p => inRect(p, YES));
      const no = pressed.has('n') || pressed.has('escape') || input.clicks.some(p => inRect(p, NO));
      if (yes || no) commands.push({ type: 'answerLand', yes });
      return commands;
    }

    if (pressed.has('g') && canFold(state.progress)) { // the Fold Drive: pick any planet and be there
      this.folding = true;
      this.chart = new StarChartScreen();
      return commands;
    }
    if (pressed.has('m')) {
      this.folding = false;
      this.chart = new StarChartScreen();
      return commands;
    }
    if (pressed.has('h')) this.menuOpen = !this.menuOpen;
    if (held.has('e') && this.eReady) commands.push({ type: 'nudgeThrottle', delta: 1 });
    if (held.has('q')) commands.push({ type: 'nudgeThrottle', delta: -1 });

    // press or drag on the dial to choose a speed
    if (this.speedShown && !throttleLocked(state) && input.downs.some(p => inRect(p, DIAL))) this.dragging = true;
    if (this.dragging) {
      const value = dialValue(mouse);
      if (value !== null) commands.push({ type: 'setThrottle', value });
      if (!mouse.down) this.dragging = false;
    }

    for (const point of input.clicks) this.click(point, state, commands);
    return commands;
  }

  click(point, state, commands) {
    if (this.speedShown && inRect(point, DIAL)) return;
    if (this.menuOpen && inRect(point, SPEED_TOGGLE)) {
      this.speedShown = !this.speedShown;
      return;
    }
    if (this.menuOpen && inRect(point, MAP_TOGGLE)) {
      this.mapShown = !this.mapShown;
      return;
    }
    if (this.menuOpen && inRect(point, RADIO_TOGGLE)) {
      this.radioShown = !this.radioShown;
      return;
    }
    if (this.radioShown && inRect(point, RADIO)) {
      commands.push({ type: 'radio' });
      return;
    }
    if (this.mapShown && inRect(point, CORNER)) {
      this.chart = new StarChartScreen();
      return;
    }

    const dx = point.x - VIEW_W / 2, dy = point.y - VIEW_H / 2;
    // along and across the rocket, which points where the ship is heading
    const along = dx * state.ship.dirX + dy * state.ship.dirY, across = dy * state.ship.dirX - dx * state.ship.dirY;
    if (Math.abs(along) <= ROCKET_L / 2 && Math.abs(across) <= ROCKET_W / 2) {
      commands.push({ type: 'board' });
      return;
    }

    this.camera.follow(state.ship);
    for (const planet of planetsInSight(state)) {
      const at = this.camera.toScreen(planet.x, planet.y), half = planet.size / 2;
      if (Math.abs(point.x - at.x) <= half && Math.abs(point.y - at.y) <= half) {
        if (tripLeft(state) === 0) commands.push({ type: 'askLand', planet: planet.name });
        return;
      }
    }

    if (Math.hypot(dx, dy) > 10) commands.push({ type: 'steer', x: dx, y: dy });
  }

  draw(ctx, state) {
    const ship = state.ship;
    this.camera.follow(ship);
    ctx.imageSmoothingEnabled = false;

    this.drawSky(ctx);
    this.drawReadouts(ctx, state);

    for (const planet of planetsInSight(state)) {
      const at = this.camera.toScreen(planet.x, planet.y);
      ctx.drawImage(globe(planet.name), Math.round(at.x - planet.size / 2), Math.round(at.y - planet.size / 2), planet.size, planet.size);
    }

    drawFlame(ctx, this.flame, ship, ROCKET_L);
    ctx.save();
    ctx.translate(VIEW_W / 2, VIEW_H / 2);
    ctx.rotate((Math.round(Math.atan2(ship.dirY, ship.dirX) * 180 / Math.PI) + 91) * Math.PI / 180);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.images.rocket, -ROCKET_W / 2, -ROCKET_L / 2, ROCKET_W, ROCKET_L);
    ctx.restore();
    ctx.imageSmoothingEnabled = false;

    if (this.radioShown) {
      const picture = radioPictures[state.radio?.link ? 'radio' : 'connect'];
      if (picture.complete && picture.naturalWidth) ctx.drawImage(picture, RADIO.x, RADIO.y, RADIO.w, RADIO.h);
    }
    if (this.mapShown) drawCorner(ctx, state);
    if (this.speedShown) drawDial(ctx, ship, throttleLocked(state));
    if (this.menuOpen) {
      drawButton(ctx, SPEED_TOGGLE, 'SPEEDOMETER', this.speedShown);
      drawButton(ctx, MAP_TOGGLE, 'MAP', this.mapShown);
      drawButton(ctx, RADIO_TOGGLE, 'RADIO', this.radioShown);
    }
    if (this.chart) {
      this.chart.draw(ctx, state);
      if (this.folding) drawShadowed(ctx, 'THE FOLD DRIVE: CLICK A PLANET AND YOU ARE THERE', VIEW_W / 2 - textWidth('THE FOLD DRIVE: CLICK A PLANET AND YOU ARE THERE') / 2, 24, 1, 'rgb(190,180,230)');
    }

    if (state.asking) {
      const done = isDone(state.progress, state.asking) ? ' (finished)' : '';
      drawDialogue(ctx, `Land on ${state.asking}?  ${label(state.asking).toLowerCase()}${done}`, this.askedTyped);
      drawButton(ctx, YES, 'YES (Y)');
      drawButton(ctx, NO, 'NO (N)');
    }
  }

  drawSky(ctx) {
    const { x, y } = this.camera;
    const ox = mod(Math.round(x * 0.2), SKY_W), oy = mod(Math.round(y * 0.2), SKY_H);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    for (const dx of [0, SKY_W]) {
      for (const dy of [0, SKY_H]) ctx.drawImage(this.images.sky, dx - ox, dy - oy, SKY_W, SKY_H);
    }
    for (const star of this.stars) { // near stars go by faster than the far sky
      const sx = mod(Math.round(star.x - x * star.depth), VIEW_W), sy = mod(Math.round(star.y - y * star.depth), VIEW_H);
      const size = star.depth > 0.8 ? 2 : 1;
      ctx.fillStyle = star.color;
      ctx.fillRect(sx, sy, size, size);
    }
  }

  drawReadouts(ctx, state) {
    const centred = (text, y, color) => drawShadowed(ctx, text, VIEW_W / 2 - textWidth(text) / 2, y, 1, color);

    for (const planet of planetsInSight(state)) {
      const at = this.camera.toScreen(planet.x, planet.y);
      const name = planet.name + (isDone(state.progress, planet.name) ? ' - DONE' : '');
      drawShadowed(ctx, name, Math.round(at.x) - textWidth(name) / 2, Math.round(at.y + planet.size / 2) + 4, 1, '#fff');
    }

    const left = tripLeft(state);
    const two = n => String(n).padStart(2, '0');
    const arrival = left > 0 ? `   ARRIVAL IN ${two(Math.floor(left / 60000))}:${two(Math.floor(left / 1000) % 60)}` : '';
    const autopilot = state.target ? `   AUTOPILOT: ${state.target}` : '';
    centred(`FROM THE START: ${Math.trunc(Math.hypot(state.ship.x, state.ship.y) / 10)} KM${arrival}${autopilot}`, 8, 'rgb(190,205,255)');

    const s = state.systems;
    const low = s.oxygen < 25 || s.power < 20 || s.hull < 15 || s.fuel < 20 || s.shield < 20;
    drawShadowed(ctx, `FUEL ${s.fuel}%   O2 ${s.oxygen}%   POWER ${s.power}%   HULL ${s.hull}%   SHIELD ${s.shield}%   CRATES ${s.supplyCrates}`,
      142, VIEW_H - 20, 1, low ? 'rgb(255,130,110)' : 'rgb(190,220,205)');
    drawShadowed(ctx, 'CLICK TO STEER   E / Q: SPEED   M: STAR CHART   H: READOUTS   CLICK YOUR ROCKET TO WALK THE SHIP' + (canFold(state.progress) ? '   G: FOLD DRIVE' : ''), 142, VIEW_H - 36, 1, 'rgb(150,170,215)');

    if (state.notice.ticks > 0) centred(state.notice.text, 28, 'rgb(255,216,130)');
  }
}
