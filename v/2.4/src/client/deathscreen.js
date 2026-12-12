// The end of the crew: how it happens (fire, a breach, the wiring, or nothing left to breathe), drawn in square
// pixels from state.dead, and then the choice of a new game or a save.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { DEATH_TICKS } from '../sim/space.js';
import { ROOM } from '../sim/deck.js';
import { G, rgb } from './g.js';
import { textWidth } from './pixeltext.js';
import { pixelled } from './pixelled.js';
import { drawCrewMember } from './outfitart.js';
import { inRect } from './widgets.js';
import { sfx } from './audio.js';

const CELL = 4, MX = W / 2, FLOOR = 440, TALL = 120;
const BUTTONS = [{ x: MX - 250, y: 500, w: 230, h: 46 }, { x: MX + 20, y: 500, w: 230, h: 46 }];
const WORDS = {
  fire: ['THE FIRE TOOK THE SHIP.', 'NOBODY REACHED THE EXTINGUISHER IN TIME.'],
  breach: ['THE HULL GAVE WAY.', 'THE HOLE WAS LEFT OPEN TOO LONG.'],
  short: ['THE WIRING TOOK EVERYONE.', 'THE SPARKS WERE LEFT TOO LONG.'],
  air: ['THERE WAS NOTHING LEFT TO LIVE ON.', 'AIR, WATER AND HEALTH RAN OUT.'],
};
const noise = i => { const v = Math.sin(i * 78.2 + 4.7) * 43758.5453; return v - Math.floor(v); };
const clamp = v => Math.max(0, Math.min(1, v));

const box = (g, colour, x, y, w, h) => { g.color(...colour); g.fill(x, y, w, h); };
const poly = (g, colour, points) => { g.color(...colour); g.poly(points.map(p => p[0]), points.map(p => p[1])); };

/** The inside of the ship, seen from the side: ribs, a window, two consoles. */
function room(g, t, light = 1) {
  box(g, [34, 36, 50], 0, 0, W, H);
  for (let x = 40; x < W; x += 180) { box(g, [52, 56, 74], x, 0, 20, FLOOR); box(g, [22, 24, 34], x + 20, 0, 8, FLOOR); }
  box(g, [20, 22, 32], MX - 170, 90, 340, 150);
  box(g, [6, 8, 18], MX - 160, 100, 320, 130);
  for (let i = 0; i < 50; i++) box(g, [220, 232, 255, 90 + 120 * Math.abs(Math.sin(t * 0.03 + i))], MX - 156 + noise(i) * 308, 104 + noise(i + 60) * 118, CELL, CELL);
  for (const x of [70, W - 190]) {
    box(g, [70, 76, 96], x, FLOOR - 90, 120, 90);
    box(g, [30, 60, 66], x + 14, FLOOR - 76, 92, 36);
    for (let i = 0; i < 5; i++) box(g, (t >> 3) % 5 === i && light > 0.3 ? [255, 90, 80] : [120, 50, 50], x + 16 + i * 19, FLOOR - 28, 12, 10);
  }
  box(g, [60, 62, 78], 0, FLOOR, W, H - FLOOR);
  for (let x = 0; x < W; x += 96) box(g, [44, 46, 60], x, FLOOR, 4, H - FLOOR);
  box(g, [96, 100, 120], 0, FLOOR, W, 6);
  if (light < 1) box(g, [0, 0, 0, 235 * (1 - light)], 0, 0, W, H);
}

/** One of the crew, standing, or tipped over by quarter turns, `size` tall with their middle at (x, y). */
function body(ctx, outfit, x, y, size, turns, face = 'down', frame = 0) {
  ctx.save();
  ctx.translate(Math.round(x / CELL) * CELL, Math.round(y / CELL) * CELL);
  ctx.rotate(turns * Math.PI / 2);
  drawCrewMember(ctx, outfit, 0, 0, size, face, false, frame);
  ctx.restore();
}
const standing = (ctx, outfit, x, face, frame) => body(ctx, outfit, x, FLOOR - TALL / 2 + 6, TALL, 0, face, frame);
const lying = (ctx, outfit, x, side) => body(ctx, outfit, x, FLOOR - 24, TALL, side < 0 ? -1 : 1, 'down', 0);
const where = (k, n) => MX + (k - (n - 1) / 2) * Math.min(130, 700 / n);

function flames(g, x, y, wide, high, t, seed) {
  for (const [colour, part] of [[[214, 52, 24], 1], [[255, 140, 36], 0.66], [[255, 232, 150], 0.34]]) {
    for (let i = 0; i < 4; i++) {
      const u = (i - 1.5) / 4 * wide, tall = high * part * (0.65 + 0.35 * Math.abs(Math.sin(t * 0.19 + i * 2 + seed)));
      poly(g, colour, [[x + u - wide / 6, y], [x + u + Math.sin(t * 0.23 + i + seed) * 9, y - tall], [x + u + wide / 6, y]]);
    }
  }
}

const SCENES = {
  fire(g, ctx, t, crew) {
    room(g, t);
    const grown = clamp(t / 190), dying = clamp((t - 270) / 70);
    for (let i = 0; i < 9; i++) flames(g, 60 + i * 105, FLOOR - 4, 90, (30 + 150 * grown * (0.5 + noise(i))) * (1 - dying * 0.85), t, i);
    crew.forEach((c, k) => {
      const fall = 120 + k * 26, x = where(k, crew.length);
      if (t < fall) {
        const shake = Math.round(Math.sin(t * 0.7 + k) * (t > 60 ? 8 : 3));
        standing(ctx, c.outfit, x + shake, t > 60 ? ((t >> 4) + k) % 2 ? 'left' : 'right' : 'down', (t >> 3) % 2);
        if (t > fall - 40) flames(g, x + shake, FLOOR - 4, 66, 130 * clamp((t - fall + 40) / 40), t, k + 20);
      } else if (t < fall + 90) {
        lying(ctx, c.outfit, x, k % 2 ? 1 : -1);
        flames(g, x, FLOOR - 6, 110, 90 * (1 - (t - fall) / 120), t, k + 20);
      } else { // ash, and the helmet that is left
        for (let i = 0; i < 4; i++) box(g, i % 2 ? [56, 50, 50] : [88, 80, 76], x - 48 + i * 6, FLOOR - 8 - i * 6, 96 - i * 20, 6);
        box(g, [196, 200, 214], x + 8, FLOOR - 34, 30, 26);
        box(g, [40, 48, 70], x + 14, FLOOR - 28, 20, 12);
        for (let i = 0; i < 4; i++) { const u = (t * 1.4 + i * 30 + k * 11) % 120; box(g, [150, 150, 160, 150 - u], x - 20 + Math.sin(u * 0.07 + k) * 14 + i * 8, FLOOR - 40 - u, 8, 8); }
      }
    });
    box(g, [255, 90, 20, 40 + 40 * Math.abs(Math.sin(t * 0.2))], 0, 0, W, H);
  },

  breach(g, ctx, t, crew) {
    const torn = clamp((t - 56) / 8);
    if (t < 215) {
      room(g, t);
      if (!torn) { // the cracks
        let x = W - 130, y = 220;
        for (let i = 0; i < Math.floor(t / 4); i++) {
          box(g, [8, 8, 14], x, y, 8, 8);
          x += (noise(i) - 0.5) * 22; y += (noise(i + 9) - 0.5) * 22;
          if (i % 7 === 6) { x = W - 130; y = 220; }
        }
      } else {
        poly(g, [6, 8, 18], [[W - 220, 150], [W - 130, 175], [W - 40, 120], [W - 70, 230], [W - 20, 300], [W - 110, 285], [W - 180, 340], [W - 160, 250]]);
        for (let i = 0; i < 20; i++) box(g, [220, 232, 255], W - 160 + noise(i + 3) * 100, 170 + noise(i + 33) * 130, CELL, CELL);
        for (let i = 0; i < 40; i++) { // everything loose goes out
          const u = (t * (6 + noise(i) * 8) + noise(i + 1) * 900) % 900, x = u, y = noise(i + 2) * FLOOR + (230 - noise(i + 2) * FLOOR) * clamp(u / 820);
          if (x < W - 80) box(g, [200, 214, 240, 150], x, y, 10 + noise(i + 4) * 26, CELL);
        }
      }
      crew.forEach((c, k) => {
        const goes = 80 + k * 22, x = where(k, crew.length), u = clamp((t - goes) / 55);
        if (u <= 0) standing(ctx, c.outfit, x + (torn ? Math.min(50, (t - 60) * 1.2) : Math.sin(t * 0.5 + k) * 3), torn ? 'left' : 'right', (t >> 3) % 2);
        else if (u < 1) body(ctx, c.outfit, x + 50 + (W - 120 - x - 50) * u * u, FLOOR - 60 - (FLOOR - 290) * u, TALL * (1 - u * 0.6), Math.floor(t / 6) % 4);
      });
    } else { // outside
      box(g, [4, 6, 16], 0, 0, W, H);
      for (let i = 0; i < 140; i++) box(g, [220, 232, 255, 70 + 140 * Math.abs(Math.sin(t * 0.02 + i))], noise(i) * W, noise(i + 77) * H, CELL, CELL);
      box(g, [90, 96, 118], -20, 150, 250, 210);
      box(g, [130, 138, 164], -20, 150, 250, 16);
      poly(g, [10, 8, 14], [[230, 200], [180, 220], [210, 250], [170, 280], [230, 310]]);
      const away = t - 215;
      crew.forEach((c, k) => {
        const x = 270 + k * 52 + away * (1.1 + noise(k) * 1.2), y = 250 + (k - crew.length / 2) * 46 + away * (noise(k + 5) - 0.5) * 1.1;
        body(ctx, c.outfit, x, y, Math.max(40, 96 - away * 0.35), Math.floor((away + k * 17) / 26) % 4);
        box(g, [200, 230, 255, 40 + Math.min(90, away)], x - 18, y - 30, 36, 26); // frost
      });
    }
  },

  short(g, ctx, t, crew) {
    const dark = clamp((t - 250) / 70);
    room(g, t, 1 - dark * 0.9);
    const arcing = t > 40 && t < 265;
    crew.forEach((c, k) => {
      const hit = 70 + k * 24, falls = hit + 70, x = where(k, crew.length);
      if (t < hit) standing(ctx, c.outfit, x, k < crew.length / 2 ? 'left' : 'right', 0);
      else if (t < falls) {
        const jerk = (t % 4 < 2 ? 1 : -1) * 6;
        standing(ctx, c.outfit, x + jerk, (t >> 2) % 2 ? 'left' : 'right', (t >> 1) % 2);
        if (t % 8 < 3) { // you can see right through them
          const y = FLOOR - 84;
          box(g, [236, 250, 255], x + jerk - 16, y - 28, 32, 26);
          box(g, [20, 30, 60], x + jerk - 10, y - 20, 8, 8); box(g, [20, 30, 60], x + jerk + 4, y - 20, 8, 8);
          box(g, [236, 250, 255], x + jerk - 3, y, 6, 56);
          for (let i = 0; i < 4; i++) box(g, [236, 250, 255], x + jerk - 18, y + 6 + i * 12, 36, 5);
        }
      } else {
        lying(ctx, c.outfit, x, k % 2 ? 1 : -1);
        for (let i = 0; i < 3; i++) { const u = (t * 1.1 + i * 40 + k * 23) % 100; box(g, [150, 150, 170, 130 - u], x - 10 + i * 12, FLOOR - 50 - u, 8, 8); }
      }
      if (arcing && t >= hit - 12 && t < falls) { // from the nearer console to them
        const from = k < crew.length / 2 ? 150 : W - 150;
        let px = from, py = FLOOR - 70;
        for (let i = 1; i <= 9; i++) {
          const nx = from + (x - from) * i / 9, ny = FLOOR - 70 + (i < 9 ? (noise(i + k * 13 + (t >> 2) * 7) - 0.5) * 90 : 0);
          poly(g, [150, 220, 255], [[px, py - 5], [nx, ny - 5], [nx, ny + 5], [px, py + 5]]);
          poly(g, [255, 255, 255], [[px, py - 2], [nx, ny - 2], [nx, ny + 2], [px, py + 2]]);
          px = nx; py = ny;
        }
      }
    });
    if (arcing && t % 22 < 3) box(g, [200, 235, 255, 150], 0, 0, W, H);
  },

  air(g, ctx, t, crew) {
    const dim = clamp(t / 300);
    room(g, t, 1 - dim * 0.75);
    crew.forEach((c, k) => {
      const falls = 130 + k * 34, x = where(k, crew.length);
      if (t < falls) {
        const sway = Math.sin(t * 0.09 + k) * clamp(t / 100) * 18;
        standing(ctx, c.outfit, x + sway, sway < 0 ? 'left' : 'right', (t >> 5) % 2);
        box(g, [222, 238, 255, 190 * clamp((t - 50) / 80)], x + sway - 24, FLOOR - 104, 48, 30); // the visor fogs
      } else lying(ctx, c.outfit, x, k % 2 ? 1 : -1);
    });
    for (let i = 0; i < 60; i += 4) box(g, [0, 0, 20, 9 * dim], i, i, W - i * 2, H - i * 2);
    if (t < 260 && t % 40 < 24) g.label('NO AIR', MX, 40, 4, rgb(255, 90, 80));
  },
};

export class DeathScreen {
  constructor() {
    this.picked = 0;
    this.heard = -1;
  }

  /** `host`: whether the choice is yours. Returns 'new', 'load' or null. */
  update(input, dead, host, canLoad) {
    if (!dead) { this.picked = 0; this.heard = -1; return null; }
    if (this.heard < 0) sfx('warn', 90);
    for (const [at, name] of [[56, dead.cause === 'breach' ? 'crumble' : dead.cause === 'short' ? 'bosshit' : 'warn'], [130, 'death'], [DEATH_TICKS - 20, 'slam']]) {
      if (this.heard < at && dead.t >= at) sfx(name, 90);
    }
    this.heard = Math.max(0, dead.t);
    if (dead.t <= DEATH_TICKS || !host) return null;
    const { pressed, clicks, mouse } = input;
    const choices = canLoad ? 2 : 1;
    if (pressed.has('arrowleft') || pressed.has('a')) this.picked = 0;
    if ((pressed.has('arrowright') || pressed.has('d')) && canLoad) this.picked = 1;
    for (let k = 0; k < choices; k++) if (inRect(mouse, BUTTONS[k])) this.picked = k;
    let answer = null;
    if (pressed.has('1') || pressed.has('n')) answer = 0;
    if ((pressed.has('2') || pressed.has('l')) && canLoad) answer = 1;
    if (pressed.has('enter') || pressed.has('e')) answer = this.picked;
    for (const c of clicks) for (let k = 0; k < choices; k++) if (inRect(c, BUTTONS[k])) answer = k;
    if (answer === null) return null;
    sfx('select', 70);
    return answer === 0 ? 'new' : 'load';
  }

  draw(ctx, state, host, canLoad) {
    const dead = state.dead;
    if (!dead) return;
    const screen = new G(ctx), g = pixelled(screen, 0, 0, CELL), t = dead.t;
    const crew = Object.values(state.players).slice(0, 8);
    const cause = SCENES[dead.cause] ? dead.cause : 'air';
    ctx.save();
    SCENES[cause](g, ctx, Math.min(t, DEATH_TICKS), crew);
    ctx.restore();
    if (t < 56 && t % 20 < 10) box(screen, [255, 30, 30, 60], 0, 0, W, H);
    if (t <= DEATH_TICKS - 60) return;
    box(screen, [6, 2, 8, 215 * clamp((t - DEATH_TICKS + 60) / 60)], 0, 0, W, H);
    if (t <= DEATH_TICKS) return;
    screen.label('THE CREW IS LOST', MX, 150, 6, rgb(255, 80, 70));
    screen.label(WORDS[cause][0], MX, 250, 3, '#fff');
    screen.label(WORDS[cause][1], MX, 290, 2, rgb(200, 190, 210));
    if (dead.room >= 0) screen.label(`IT BEGAN IN ${ROOM[dead.room]}`, MX, 322, 2, rgb(255, 200, 150));
    screen.label(`WORLDS FINISHED: ${state.progress.done.length}`, MX, 384, 2, rgb(150, 220, 255));
    if (!host) return screen.label('WAITING FOR THE HOST TO CHOOSE', MX, 512, 2, rgb(255, 232, 140));
    ['1  NEW GAME', '2  LOAD A SAVE'].slice(0, canLoad ? 2 : 1).forEach((text, k) => {
      const b = BUTTONS[k], on = k === this.picked;
      box(screen, on ? [255, 232, 140] : [110, 90, 130], b.x - 3, b.y - 3, b.w + 6, b.h + 6);
      box(screen, on ? [96, 70, 40] : [40, 28, 54], b.x, b.y, b.w, b.h);
      screen.shadowed(text, b.x + (b.w - textWidth(text, 2)) / 2, b.y + 16, 2, '#fff');
    });
  }
}
