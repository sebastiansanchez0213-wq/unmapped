// The space flight screen: turns this player's keys and clicks into commands for the simulation,
// and draws the simulation's state. Anything only this player sees (open chart, hidden readouts,
// message boxes) is kept here, not in the shared state.

import { VIEW_W, VIEW_H, MAX_SPEED, throttleLocked, tripLeft, planetsInSight } from '../sim/space.js';
import { label, isDone, canFold } from '../sim/starchart.js';
import { JavaRandom } from '../sim/rng.js';
import { Camera } from './camera.js';
import { drawShadowed, textWidth } from './pixeltext.js';
import { globe, mainColor, css } from './planetart.js';
import { CORNER, StarChartScreen, drawCorner } from './chart.js';
import { DIAL, dialValue, drawDial, drawButton, drawDialogue, inRect } from './widgets.js';
import { drawFar } from './shiprooms.js';
import { drawBehind, drawOver, drawWords, VoyageSounds } from './voyageart.js';

const ROCKET_W = 112, ROCKET_L = 188;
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

// ---- nebula clouds (parallax layers for deep-space travel) ----

function makeNebula(count) {
  const r = new JavaRandom(11);
  const out = [];
  for (let i = 0; i < count; i++) {
    out.push({
      x: r.nextInt(VIEW_W * 3) - VIEW_W,
      y: r.nextInt(VIEW_H * 3) - VIEW_H,
      w: 200 + r.nextInt(300),
      h: 120 + r.nextInt(200),
      depth: 0.15 + r.nextDouble() * 0.35,
      color: `hsla(${240 + r.nextInt(60)}, ${60 + r.nextInt(40)}%, ${35 + r.nextInt(25)}%, ${0.06 + r.nextDouble() * 0.1})`,
      vx: (r.nextDouble() - 0.5) * 0.08,
      vy: (r.nextDouble() - 0.5) * 0.08,
    });
  }
  return out;
}

// ---- engine exhaust trail particles ----

function makeTrailParticle(ship, sky) {
  const angle = Math.atan2(ship.dirY, ship.dirX) + Math.PI + (Math.random() - 0.5) * 0.35;
  const speed = 1.2 + Math.random() * 1.6;
  return {
    x: ship.x + (sky?.x ?? 0) - ship.dirX * 110 + (Math.random() - 0.5) * 50,
    y: ship.y + (sky?.y ?? 0) - ship.dirY * 110 + (Math.random() - 0.5) * 50,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    life: 1,
    decay: 0.018 + Math.random() * 0.025,
    size: 2 + Math.random() * 4,
    color: `hsla(45, 100%, ${55 + Math.random() * 25}%, 1)`,
  };
}

export class FlightScreen {
  constructor(images) {
    this.images = images; // { sky, rocket }
    this.stars = makeStars();
    this.nebula = makeNebula(14);
    this.camera = new Camera();
    this.chart = null;
    this.menuOpen = false;
    this.speedShown = true;
    this.mapShown = true;
    this.dragging = false;
    this.burn = 0; // how hard the engines push, 0 to 1
    this.trail = []; // engine exhaust particles
    this.shake = 0;  // screenshake ticks remaining
    this.slid = '0 0'; // the way the ship was last told to slide
    this.noises = new VoyageSounds();
    this.askedTyped = 0;
    this.eReady = false;
  }

  /** Called when this player comes to this screen. */
  enter() {
    this.slid = '0 0';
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
    this.burn += ((accelerating ? 1 : state.moving ? 0.2 + 0.5 * state.ship.speed / MAX_SPEED : 0) - this.burn) * 0.08;

    // engine exhaust trail: more particles the faster you fly
    if (state.ship.speed > 1 && state.moving && !state.asking) {
      const count = Math.trunc(1 + state.ship.speed / 3);
      for (let i = 0; i < count; i++) this.trail.push(makeTrailParticle(state.ship, state.sky));
    }
    // age and prune trail particles
    for (let i = this.trail.length - 1; i >= 0; i--) {
      const p = this.trail[i];
      p.x += p.vx; p.y += p.vy;
      p.life -= p.decay;
      if (p.life <= 0) this.trail.splice(i, 1);
    }

    // screenshake: decay, and trigger on hits / emergencies
    if (this.shake > 0) this.shake--;
    this.shake = Math.max(this.shake, this.noises.update(state.sky));
    const doom = state.aboard && state.aboard.fault && state.aboard.fault.some(f => f !== 0);
    if (doom) this.shake = Math.max(this.shake, 3);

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

    // sliding out of the way, and the cutter
    const way = (a, b) => (held.has(a) || held.has(b) ? 1 : 0), x = way('d', 'arrowright') - way('a', 'arrowleft'), y = way('s', 'arrowdown') - way('w', 'arrowup');
    if (this.slid !== `${x} ${y}`) { this.slid = `${x} ${y}`; commands.push({ type: 'slide', x, y }); }
    if (pressed.has(' ')) commands.push({ type: 'blast' });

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

    const dx = point.x - VIEW_W / 2 - (state.sky?.x ?? 0), dy = point.y - VIEW_H / 2 - (state.sky?.y ?? 0);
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

    // screenshake offset
    let sx = 0, sy = 0;
    if (this.shake > 0) {
      const r = this.shake * 1.6;
      sx = (Math.random() - 0.5) * r;
      sy = (Math.random() - 0.5) * r;
    }
    ctx.translate(sx, sy);

    this.drawSky(ctx, state);
    this.drawReadouts(ctx, state);
    drawBehind(ctx, state);
    const slideX = state.sky?.x ?? 0, slideY = state.sky?.y ?? 0, blink = (state.sky?.hurt ?? 0) > 0 && Math.floor(state.tick / 4) % 2 === 0;

    // engine exhaust trail behind the ship (drawn before the rocket so it sits underneath)
    this.drawTrail(ctx, ship);

    for (const planet of planetsInSight(state)) {
      const at = this.camera.toScreen(planet.x, planet.y);
      // planetary glow / aura
      const glow = planet.size * 1.75;
      const grad = ctx.createRadialGradient(at.x, at.y, 0, at.x, at.y, glow);
      const base = mainColor(planet.name);
      const c = css(base);
      grad.addColorStop(0, css(base, 45));
      grad.addColorStop(0.35, css(base, 14));
      grad.addColorStop(1, css(base, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(at.x, at.y, glow, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(globe(planet.name), Math.round(at.x - planet.size / 2), Math.round(at.y - planet.size / 2), planet.size, planet.size);
      // planet name label with a faint halo
      const name = planet.name + (isDone(state.progress, planet.name) ? '  ·  DONE' : '');
      drawShadowed(ctx, name, Math.round(at.x) - textWidth(name) / 2, Math.round(at.y + planet.size / 2) + 5, 1, '#fff');
    }

    if (blink) ctx.globalAlpha = 0.45;
    drawFar(ctx, VIEW_W / 2 + slideX, VIEW_H / 2 + slideY, Math.atan2(ship.dirY, ship.dirX), this.burn > 0.05 ? this.burn : 0, state.tick);
    ctx.globalAlpha = 1;
    drawOver(ctx, state);
    ctx.translate(-sx, -sy); // undo shake for UI overlays
    if (!this.chart && !state.asking) drawWords(ctx, state);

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

  drawSky(ctx, state) {
    const { x, y } = this.camera;
    const ox = mod(Math.round(x * 0.2), SKY_W), oy = mod(Math.round(y * 0.2), SKY_H);
    ctx.fillStyle = '#02020a';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // parallax nebula clouds: far layers drift slower, giving depth to space travel
    for (const n of this.nebula) {
      n.x -= n.vx * x * 0.05;
      n.y -= n.vy * y * 0.05;
      const nx = mod(Math.round(n.x - x * n.depth), VIEW_W + n.w) - n.w;
      const ny = mod(Math.round(n.y - y * n.depth), VIEW_H + n.h) - n.h;
      ctx.fillStyle = n.color;
      for (let v = 0; v < n.h; v += 16) { const half = Math.round(n.w / 2 * Math.sqrt(1 - (2 * (v + 8) / n.h - 1) ** 2) / 16 + ((v * 7) % 5 - 2)) * 16; if (half > 0) ctx.fillRect(Math.round((nx + n.w / 2) / 4) * 4 - half, Math.round((ny + v) / 4) * 4, half * 2, 16); } // stepped, in squares
    }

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

  /** Engine exhaust particles streaming behind the ship. */
  drawTrail(ctx, ship) {
    if (this.trail.length === 0) return;
    for (const p of this.trail) {
      const a = Math.max(0, Math.min(1, p.life));
      const at = this.camera.toScreen(p.x, p.y);
      ctx.fillStyle = a > 0.6 ? '#f8c050' : a > 0.3 ? '#a85038' : '#4c3444';
      ctx.fillRect(Math.round(at.x / 4) * 4, Math.round(at.y / 4) * 4, 4, 4);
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

    // ---- system gauge bars ----
    const s = state.systems;
    const gauges = [
      { key: 'fuel',   label: 'FUEL',   color: 'rgb(255,110,90)',   low: s.fuel < 20 },
      { key: 'oxygen', label: 'OXYGEN', color: 'rgb(110,210,255)',  low: s.oxygen < 25 },
      { key: 'power',  label: 'POWER',  color: 'rgb(180,230,255)',  low: s.power < 20 },
      { key: 'hull',   label: 'HULL',   color: 'rgb(200,200,210)',  low: s.hull < 15 },
      { key: 'shield', label: 'SHIELD', color: 'rgb(150,255,180)',  low: s.shield < 20 },
    ];
    const bw = 200, bh = 8, gap = 5, x0 = 12, y0 = VIEW_H - 74;
    for (let i = 0; i < gauges.length; i++) {
      const g = gauges[i];
      const v = s[g.key];
      const y = y0 + i * (bh + gap);
      const low = g.low;
      // background track
      ctx.fillStyle = 'rgba(20,24,40,0.85)';
      ctx.fillRect(x0, y, bw, bh);
      // fill
      ctx.fillStyle = low ? 'rgb(255,70,60)' : g.color;
      ctx.fillRect(x0 + 1, y + 1, Math.trunc((bw - 2) * v / 100), bh - 2);
      // border
      ctx.strokeStyle = low ? 'rgb(255,90,80)' : 'rgb(90,100,130)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x0, y, bw, bh);
      // label + value
      const txt = `${g.label} ${v}%`;
      ctx.fillStyle = low ? 'rgb(255,150,140)' : 'rgb(200,215,240)';
      drawShadowed(ctx, txt, x0 + bw + 8, y, 1, ctx.fillStyle);
    }

    const keys = ['WASD: SLIDE   SPACE: CUTTER   E / Q: SPEED', 'M: STAR CHART   CLICK SPACE: STEER BY HAND', `CLICK YOUR SHIP: WALK ABOARD   H: READOUTS${canFold(state.progress) ? '   G: FOLD' : ''}`];
    keys.forEach((line, i) => drawShadowed(ctx, line, 330, VIEW_H - 46 + i * 14, 1, 'rgb(150,170,215)'));

    if (state.notice.ticks > 0) centred(state.notice.text, 28, 'rgb(255,216,130)');
  }
}
