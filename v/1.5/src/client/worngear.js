// What you took from him, on you (sim/worn.js): the wings and how you look flying on them, seen from behind; his mask
// and hat. Square pixels.

import { pixelled } from './pixelled.js';
import { paintMaster, paintHat } from './puppetart.js';
import { took } from '../sim/worn.js';
import * as Sky from '../sim/heaven.js';

const poly = (g, colour, points) => { g.color(...colour); g.poly(points.map(p => p[0]), points.map(p => p[1])); };

/**
 * A pair of wings from the shoulders at (x, y), `s` times a walker's size. `flap` runs -1 (down) to 1 (up), and
 * `sweep` 0 (spread) to 1 (laid back, going fast).
 */
export function drawWings(screen, x, y, s, flap, sweep = 0) {
  const g = pixelled(screen, Math.round(x), Math.round(y), Math.max(3, Math.round(2 * s)));
  const at = (side, ax, ay) => [x + side * ax * s, y + ay * s];
  const wing = (side, grow, colour) => {
    const tip = [58 - sweep * 16 + grow, -12 - flap * 28 + sweep * 20 - grow], elbow = [26 + grow / 2, -20 - flap * 16 + sweep * 6 - grow];
    const root = [9, 14 + grow], edge = [at(side, 8 - grow, -4 - grow), at(side, ...elbow), at(side, ...tip)]; // from the shoulder blades: your back shows between them
    for (let k = 0; k < 5; k++) { // the long feathers, each ending in a point
      const u = (k + 0.35) / 5, v = (k + 1) / 5, long = 22 - k * 2 + sweep * 6;
      edge.push(at(side, tip[0] + (root[0] - tip[0]) * u + 2, tip[1] + (root[1] - tip[1]) * u + long + grow));
      edge.push(at(side, tip[0] + (root[0] - tip[0]) * v, tip[1] + (root[1] - tip[1]) * v + 5 + grow));
    }
    poly(g, colour, edge);
  };
  for (const side of [-1, 1]) {
    wing(side, 4, [120, 84, 22]);
    wing(side, 0, [255, 244, 204]);
    const mid = [24, -10 - flap * 12 + sweep * 8];
    poly(g, [232, 188, 84], [at(side, 10, -4), at(side, mid[0], mid[1] - 7), at(side, 52 - sweep * 16, -11 - flap * 27 + sweep * 20), at(side, mid[0], mid[1] + 4), at(side, 11, 6)]);
    for (let k = 1; k < 4; k++) {
      const bx = 11 + k * 10, by = -4 - flap * 6 * k + sweep * 4 * k;
      poly(g, [214, 176, 96], [at(side, bx, by), at(side, bx + 5, by - 1), at(side, bx + 4, by + 17)]);
    }
  }
}

/** His face (not from behind) and hat on a walker's head centred at (x, y), `k` times the usual size. */
function drawMask(g, x, y, face, k) {
  const turn = (face === 'left' ? -4 : face === 'right' ? 4 : 0) * k;
  if (face !== 'up') paintMaster(g, x + turn, y + k, 0.45 * k);
  paintHat(g, x + turn / 2, y - 8 * k, k);
}
/** What shows on this player: {wings, mask, flying}. */
export function gearOf(state, o) {
  const out = o.area === 'planet', have = took(state), worn = out && !!o.worn;
  const ws = state.worlds?.Empyrean;
  const feathered = out && !have && state.landed === 'Empyrean' && !!ws?.won && Sky.winged(ws);
  return { wings: (worn && have === 'wings') || feathered, mask: worn && have === 'mask', flying: out && !!o.fly };
}

/**
 * A crew member with whatever they have on, at screen (x, y). `draw(x, y, face, frame)` paints the figure itself.
 * In flight you are seen from behind, up off the ground, leaning into your turns, your wings beating across your back.
 */
export function drawGeared(ctx, g, state, o, x, y, size, clock, frame, draw) {
  const gear = gearOf(state, o), k = size / 60;
  if (gear.flying) {
    const v = o.fly, speed = Math.hypot(v.x, v.y), sweep = Math.min(1, Math.max(0, (speed - 6) / 18));
    const flap = Math.sin(clock * (0.2 - sweep * 0.08) + o.id), up = (26 - flap * 4) * k;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y - up));
    ctx.rotate(Math.max(-0.45, Math.min(0.45, v.x * 0.03)));
    draw(0, 0, 'up', 0);
    if (gear.wings) drawWings(g, 0, k, 0.9 * k, flap * (1 - sweep * 0.5), sweep);
    if (gear.mask) drawMask(g, 0, -12 * k, 'up', k);
    ctx.restore();
    for (let i = 0; i < 6; i++) { // gold dust shed behind you
      const far = 20 + ((clock * 2 + i * 17) % 60), back = Math.atan2(-v.y, -v.x);
      g.color(255, 226, 130, 220 - far * 3);
      g.fill(Math.round(x + Math.cos(back) * far + Math.sin(i * 7) * 16), Math.round(y - up + Math.sin(back) * far + Math.cos(i * 5) * 10), 4, 4);
    }
    return;
  }
  const flap = Math.sin(clock * 0.05 + o.id) * 0.35 - 0.2;
  if (gear.wings && o.face !== 'up') drawWings(g, x, y - 2 * k, k, flap, 0.45);
  draw(x, y, o.face, frame);
  if (gear.wings && o.face === 'up') drawWings(g, x, y - 2 * k, k, flap, 0.45);
  if (gear.mask) drawMask(g, x, y - 12 * k, o.face, k);
}
