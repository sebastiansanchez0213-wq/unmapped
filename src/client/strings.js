// The mask's long strings on screen (web only; see sim/longstrings.js). G switches them on and off. With them on you
// are carried on four of the mask's tentacles, which step along the ground, and two yellow strings, one
// each side, catch what you click and set it down where you click next. Click yourself to swing up on them (then the mouse and WASD move you).
// Also draws the plants and objects that have been moved. Only things can be taken: never the ground itself.
// Square pixels.
import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { canReach } from '../sim/worn.js';
import { selfHeld } from '../sim/longstrings.js';
import { pixelled } from './pixelled.js';
import { NECK } from './puppetart.js';
import { hold, record, replay } from './apart.js';
import { sfx } from './audio.js';

// where each of the four tentacles likes to stand, from you
const FOOT = [[-112, 58], [-70, -10], [70, -10], [112, 58]];
const STEP = 9, STRIDE = 54, LIFT = 36; // ticks a step takes; how far behind a foot gets before it takes one; how high you ride
const EDGE = [8, 6, 12];
const YELLOW = [255, 240, 20], SHADE = [255, 214, 0], BRIGHT = [255, 255, 80], PALE = [255, 255, 230], GOLD = [255, 200, 40];
const RIM = [190, 128, 0], GLOW = [255, 244, 60, 70]; // the strings' own thin edge, and the light round them
const HIDE = [66, 54, 88], BELLY = [38, 30, 54], SHEEN = [126, 108, 160], SUCKER = [188, 124, 168];
const sizeable = seen => seen.ops.length > 0 && seen.x1 - seen.x0 <= 2000 && seen.y1 - seen.y0 <= 2000;

export class Strings {
  constructor() {
    this.out = false; // switched on (G)
    this.last = { x: 0, y: 0 }; // where the pointer was
    this.seen = []; // the standing things on screen last frame, for catching
    this.kept = new Map(); // moved thing -> how it last looked
    this.planet = null;
    this.walkers = new Map(); // player id -> their legs, and which way they are going
    this.lash = [null, null]; // where each golden string of yours last shot out to: { x, y, tick } in the world
    this.view = null; // the drawing now under way: { ctx, inverse, camX, camY, moved }
  }

  /** True while the strings are out: they take the mouse (your keys still work). Pushes grab, drag, letgo and arm. */
  update(input, state, player, camera, commands) {
    const { pressed, mouse } = input;
    const can = canReach(state, player);
    if (pressed.has('g') && can) {
      this.out = !this.out;
      sfx(this.out ? 'glint' : 'pop', 60);
      if (!this.out && selfHeld(player)) commands.push({ type: 'letgo' });
    }
    if (!can) this.out = false; // the mask came off, a fight began, or you went inside
    const click = this.out ? input.clicks[0] : null; // one click catches, the next sets down: nothing is dragged
    const x = click && Math.round(camera.x + click.x), y = click && Math.round(camera.y + click.y);
    if (selfHeld(player)) { // swung up on your own strings: you move as the pointer does (and WASD)
      const dx = mouse.x - this.last.x, dy = mouse.y - this.last.y;
      if (click) { commands.push({ type: 'letgo' }); sfx('pop', 60); }
      else if (this.out && mouse.inside && (dx || dy)) commands.push({ type: 'drag', dx, dy });
    } else if (click && Math.hypot(x - player.x, y - (player.y - 34)) < 34) {
      commands.push({ type: 'grab', x: Math.round(player.x), y: Math.round(player.y) });
      sfx('select', 70);
    } else if (click) { // the left string for your left, the right string for your right
      const i = x < player.x ? 0 : 1, full = !!player.arms?.[i];
      this.lash[i] = { x, y, tick: state.tick };
      commands.push({ type: 'arm', i, x, y, thing: full ? null : this.under(x, y) });
      sfx(full ? 'pop' : 'select', 70);
    }
    this.last = { x: mouse.x, y: mouse.y };
    return this.out;
  }

  /**
   * Drawn behind player o at screen (x, y): the four tentacles that carry it and its two golden strings. Returns how far up
   * to draw the body.
   */
  legs(g, state, o, me, x, y, camX, camY) {
    const strung = o.area === 'planet' && (selfHeld(o) || !!o.arms?.some(Boolean) || (o.id === me && this.out));
    let w = this.walkers.get(o.id);
    if (!strung) { this.walkers.delete(o.id); return 0; }
    const tick = state.tick;
    if (!w || w.planet !== state.landed || Math.hypot(o.x - w.x, o.y - w.y) > 200) {
      w = { planet: state.landed, x: o.x, y: o.y, vx: 0, vy: 0, tick, feet: FOOT.map(([a, b]) => ({ x: o.x + a, y: o.y + b, t: STEP, fx: 0, fy: 0, tx: 0, ty: 0 })) };
      this.walkers.set(o.id, w);
    }
    for (let n = Math.min(10, tick - w.tick); n > 0; n--) { // one tick at a time
      const vx = (o.x - w.x) / n, vy = (o.y - w.y) / n;
      Object.assign(w, { x: w.x + vx, y: w.y + vy, vx: w.vx * 0.7 + vx * 0.3, vy: w.vy * 0.7 + vy * 0.3 });
      w.feet.forEach((f, i) => {
        const hx = w.x + FOOT[i][0] + w.vx * 10, hy = w.y + FOOT[i][1] + w.vy * 10;
        if (f.t < STEP) {
          f.t++;
          const u = f.t / STEP;
          f.x = f.fx + (f.tx - f.fx) * u;
          f.y = f.fy + (f.ty - f.fy) * u;
        } else if (Math.hypot(hx - f.x, hy - f.y) > STRIDE && w.feet[i ^ 1].t >= STEP) { // never both of a pair at once
          Object.assign(f, { t: 0, fx: f.x, fy: f.y, tx: hx + w.vx * 4, ty: hy + w.vy * 4 });
        }
      });
    }
    w.tick = tick;
    const up = LIFT + Math.round(Math.sin(tick * 0.3) * 3), cells = pixelled(g, Math.round(x), Math.round(y), 3);
    const body = y - up - 4;
    for (const i of [1, 2, 0, 3]) { // the far pair first, behind the near pair
      const f = w.feet[i], air = f.t < STEP ? Math.sin(f.t / STEP * Math.PI) : 0;
      limbOfMask(cells, x + NECK[i][0] * 0.6, y - up - 12 + NECK[i][1] * 0.4, f.x - camX, f.y - camY + 18 - air * 34, i < 2 ? -1 : 1, air, tick + i * 31);
    }
    // the two golden strings: hanging ready, shooting out, or tied round what they hold
    const fine = pixelled(g, Math.round(x), Math.round(y), 2);
    for (const i of [0, 1]) {
      const side = i ? 1 : -1, h = o.arms?.[i], shot = o.id === me ? this.lash[i] : null, age = shot ? tick - shot.tick : 99;
      let bx = x + side * (96 + Math.sin(tick * 0.05 + i * 2) * 6), by = body - 18 + Math.sin(tick * 0.07 + i) * 8, slack = 9;
      if (h) [bx, by, slack] = [h.at.x - camX, h.at.y - camY - 24, 3];
      if (age >= 0 && age < 16) { // out to where you clicked, and back
        const u = Math.sin(Math.min(1, age / 16) * Math.PI);
        [bx, by, slack] = [bx + (shot.x - camX - bx) * u, by + (shot.y - camY - by) * u, 2];
      }
      goldString(fine, x + side * 8, body - 6, bx, by, slack, tick + i * 57);
      if (!h) tassel(fine, bx, by, side, tick + i * 57);
    }
    return up;
  }

  /** Each golden string's tie round what it holds: drawn over the world, so the loops pass in front of it. */
  draw(g, state, me, camX, camY) {
    for (const p of Object.values(state.players)) {
      p.arms?.forEach((held, i) => {
        if (!held) return;
        const x = Math.round(held.at.x - camX), y = Math.round(held.at.y - camY - 8);
        binding(pixelled(g, x, y, 2), x, y, i ? 1 : -1, state.tick + i * 40);
      });
    }
  }
  /** The thing drawn under a place in the world: { key, fx, fy }, the smallest there. */
  under(x, y) {
    let best = null, least = Infinity;
    for (const s of this.seen) {
      if (x < s.x0 - 6 || x > s.x1 + 6 || y < s.y0 - 6 || y > s.y1 + 6) continue;
      const area = (s.x1 - s.x0) * (s.y1 - s.y0);
      if (area < least) { best = s; least = area; }
    }
    return best && { key: best.key, fx: Math.round(best.fx), fy: Math.round(best.fy) };
  }

  /** Before a world is drawn: from here on, each thing drawn is noted (and moved ones are held back). */
  begin(ctx, state, camX, camY) {
    if (this.planet !== state.landed) { this.planet = state.landed; this.kept.clear(); }
    this.seen = [];
    const moved = state.moved?.[state.landed] ?? {};
    this.view = { ctx, inverse: ctx.getTransform?.().inverse(), camX, camY, moved };
    let busy = false; // (a thing drawn inside another is part of it)
    hold((id, draw, low) => {
      if (busy) return draw();
      busy = true;
      try { this.one(String(id), draw, low); } finally { busy = false; }
    });
  }

  /** Draws one thing, noting where it is; one that has been moved is only noted. `low`: { ctx, k } for a small picture. */
  one(id, draw, low) {
    const { ctx, inverse, camX, camY, moved } = this.view, away = Object.prototype.hasOwnProperty.call(moved, id);
    let rel = [low?.k ?? 1, 0, 0, low?.k ?? 1, 0, 0];
    if (!low && inverse) { // however the world's drawing is scaled or shifted just here
      const m = inverse.multiply(ctx.getTransform());
      rel = [m.a, m.b, m.c, m.d, m.e, m.f];
    }
    const s = record(low?.ctx ?? ctx, draw, away, rel, camX, camY);
    if (!sizeable(s)) return;
    if (away) this.kept.set(id, s);
    else this.seen.push({ ...s, key: id });
  }

  /** A thing drawn with no name of its own is known by where its foot is. */
  loose(ctx, draw, camX, camY) {
    if (!this.view) return draw();
    const s = record(ctx, draw, true, [1, 0, 0, 1, 0, 0], camX, camY);
    if (!sizeable(s)) return draw();
    const key = `~${Math.round(s.fx / 8)},${Math.round(s.fy / 8)}`, r = this.view.moved[key];
    if (r) { this.kept.set(key, s); return; }
    draw();
    this.seen.push({ ...s, key });
  }

  /**
   * After the ground: the standing things ([{ y, draw, id }], without the crew) and everything that has been moved,
   * to be sorted with the crew.
   */
  arrange(ctx, state, list, camX, camY) {
    if (!this.view) return list;
    const { moved } = this.view, out = [];
    for (const item of list) {
      if (item.id === undefined) { out.push({ y: item.y, draw: () => this.loose(ctx, item.draw, camX, camY) }); continue; }
      const id = String(item.id);
      if (Object.prototype.hasOwnProperty.call(moved, id)) this.one(id, item.draw); // noted; drawn below, where it was put
      else out.push({ y: item.y, draw: () => this.one(id, item.draw) });
    }
    for (const [key, r] of Object.entries(moved)) {
      const s = this.kept.get(key);
      if (!s) continue;
      const dx = Math.round(r.fx + r.dx - s.fx), dy = Math.round(r.fy + r.dy - s.fy);
      out.push({ y: s.fy + dy, draw: () => {
        replay(ctx, s, dx, dy, camX, camY);
        this.seen.push({ ...s, key, x0: s.x0 + dx, x1: s.x1 + dx, y0: s.y0 + dy, y1: s.y1 + dy, fx: s.fx + dx, fy: s.fy + dy });
      } });
    }
    return out;
  }

  /** After the world: nothing more is a thing to be taken. */
  end() { hold(null); }
}
function limb(g, x1, y1, x2, y2, wide, colour) {
  const d = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / d * wide / 2, ny = (x2 - x1) / d * wide / 2;
  g.color(...colour);
  g.poly([x1 + nx, x2 + nx, x2 - nx, x1 - nx], [y1 + ny, y2 + ny, y2 - ny, y1 - ny]);
}

const square = (g, colour, x, y, w) => { g.color(...colour); g.fill(Math.round(x - w / 2), Math.round(y - w / 2), w, w); };

// ---- the mask's tentacles ----

/**
 * One tentacle from (ax, ay) behind you to its tip at (bx, by): it arches up and out like a knee, comes down to the
 * ground, thick to thin, rippling, with a lit ridge, a shadowed belly with suckers, and a forked, curling end.
 */
function limbOfMask(g, ax, ay, bx, by, side, air, clock) {
  const n = 18, high = Math.min(ay, by) - 20 - air * 12;
  const c1x = ax + (bx - ax) * 0.3 + side * 10, c1y = high, c2x = bx - (bx - ax) * 0.12, c2y = by - 40;
  const points = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, v = 1 - u;
    const x = v * v * v * ax + 3 * v * v * u * c1x + 3 * v * u * u * c2x + u * u * u * bx;
    const y = v * v * v * ay + 3 * v * v * u * c1y + 3 * v * u * u * c2y + u * u * u * by;
    const wave = Math.sin(u * 10 - clock * 0.12) * 4 * Math.sin(u * Math.PI);
    points.push([x + wave, y + wave * 0.5]);
  }
  const width = i => 17 - 12 * (i / n);
  const normal = i => { // across the limb, on its under side
    const [x1, y1] = points[i], [x2, y2] = points[i + 1], d = Math.hypot(x2 - x1, y2 - y1) || 1;
    const nx = -(y2 - y1) / d, ny = (x2 - x1) / d, under = nx * -side + ny * 0.6 < 0 ? -1 : 1;
    return [nx * under, ny * under];
  };
  const run = (wide, off, colour) => {
    for (let i = 0; i < n; i++) {
      const [nx, ny] = normal(i), o = width(i) * off;
      const [x1, y1] = points[i], [x2, y2] = points[i + 1];
      limb(g, x1 + nx * o, y1 + ny * o, x2 + (x2 - x1) * 0.35 + nx * o, y2 + (y2 - y1) * 0.35 + ny * o, wide(width(i)), colour);
    }
  };
  // the end: two points that open and close, each curling a little
  const [tx, ty] = points[n], [px, py] = points[n - 1], aim = Math.atan2(ty - py, tx - px), open = 0.55 + Math.sin(clock * 0.09) * 0.2;
  const prong = (grow, colour) => {
    for (const s of [-1, 1]) {
      const mx = tx + Math.cos(aim + s * open) * 10, my = ty + Math.sin(aim + s * open) * 10;
      limb(g, tx, ty, mx, my, 5 + grow, colour);
      limb(g, mx, my, mx + Math.cos(aim + s * open * 1.9) * 8, my + Math.sin(aim + s * open * 1.9) * 8, 3 + grow * 0.7, colour);
    }
  };
  run(w => w + 6, 0, EDGE);
  prong(5, EDGE);
  run(w => w, 0, HIDE);
  prong(0, HIDE);
  run(w => Math.max(2, w * 0.38), 0.28, BELLY);
  run(w => Math.max(2, w * 0.2), -0.27, SHEEN);
  for (let i = 3; i < n - 1; i += 2) { // suckers, smaller towards the end
    const [nx, ny] = normal(i), o = width(i) * 0.3, x = points[i][0] + nx * o, y = points[i][1] + ny * o, w = Math.round(width(i) * 0.4);
    square(g, SUCKER, x, y, Math.max(3, w));
    if (w >= 4) square(g, BELLY, x, y, 2);
  }
  for (let i = 2; i < n - 3; i += 4) { // pale nicks along the ridge
    const [nx, ny] = normal(i);
    square(g, [188, 170, 220], points[i][0] - nx * width(i) * 0.3, points[i][1] - ny * width(i) * 0.3, 3);
  }
}

// ---- the golden strings ----

/**
 * Three fine strands plaited together from (ax, ay) to (bx, by), very bright yellow in a soft light, bound here and
 * there with a gold band, with light running down them.
 */
function goldString(g, ax, ay, bx, by, slack, clock) {
  const n = 30, d = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / d, ny = (bx - ax) / d, twist = d / 11;
  const middle = (u, off) => {
    const sway = Math.sin(u * 6 - clock * 0.09) * slack * Math.sin(u * Math.PI) + off;
    return [ax + (bx - ax) * u + nx * sway, ay + (by - ay) * u + ny * sway];
  };
  const turn = (i, k) => i / n * twist + k * Math.PI * 2 / 3;
  const at = (i, k) => middle(i / n, Math.sin(turn(i, k)) * 3);
  for (let i = 0; i < n; i++) limb(g, ...middle(i / n, 0), ...middle((i + 1) / n, 0), 12, GLOW);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) limb(g, ...at(i, k), ...at(i + 1, k), 4, RIM);
  for (let i = 0; i < n; i++) {
    for (const k of [0, 1, 2].sort((a, b) => Math.cos(turn(i, a)) - Math.cos(turn(i, b)))) { // the nearest strand last
      const front = Math.cos(turn(i, k)) > 0.3;
      limb(g, ...at(i, k), ...at(i + 1, k), 2, k === 0 ? (front ? PALE : BRIGHT) : k === 1 ? (front ? BRIGHT : YELLOW) : (front ? YELLOW : SHADE));
    }
  }
  for (const u of [0.27, 0.62]) { // the bands
    const [x, y] = middle(u, 0);
    limb(g, x - nx * 5, y - ny * 5, x + nx * 5, y + ny * 5, 5, RIM);
    limb(g, x - nx * 4, y - ny * 4, x + nx * 4, y + ny * 4, 3, GOLD);
    square(g, PALE, x - nx * 2, y - ny * 2, 2);
  }
  for (const late of [0, 19]) { // light running along it
    const i = Math.floor((clock + late) / 2) % (n + 8);
    if (i <= n) { const [x, y] = middle(i / n, 0); square(g, PALE, x, y, 4); square(g, PALE, x, y - 4, 2); square(g, PALE, x, y + 4, 2); }
  }
}
/** The loose end of a string: a gold bead, then threads curling and frayed, each with a bright tip. */
function tassel(g, x, y, side, clock) {
  for (const k of [-1, 0, 1]) {
    let px = x, py = y + 4, a = Math.PI / 2 - side * 0.5 - k * 0.55 + Math.sin(clock * 0.08 + k * 2) * 0.2;
    const points = [[px, py]];
    for (let i = 0; i < 5; i++) {
      a -= side * (0.12 + i * 0.1);
      px += Math.cos(a) * (7 - i * 0.6);
      py += Math.sin(a) * (7 - i * 0.6);
      points.push([px, py]);
    }
    for (const [wide, colour] of [[4, RIM], [2, k ? BRIGHT : PALE]]) {
      points.slice(1).forEach(([qx, qy], i) => limb(g, points[i][0], points[i][1], qx, qy, wide, colour));
    }
    square(g, PALE, px, py, 2);
  }
  square(g, RIM, x, y, 8); square(g, BRIGHT, x, y, 6); square(g, PALE, x - 1, y - 1, 3);
}

/** A string tied round something at (x, y): loops across the front of it, a knot on top and two loose ends. */
function binding(g, x, y, side, clock) {
  const squeeze = Math.sin(clock * 0.09) * 2;
  const loops = [[-12, 19], [1, 23], [14, 20]]; // height, half width
  loops.forEach(([dy, half], k) => {
    const points = [-1, -0.6, 0, 0.6, 1].map(u => [x + u * (half - squeeze), y + dy + (1 - u * u) * 6 + u * side * (k - 1) * 3]);
    for (const [wide, colour] of [[4, RIM], [2, k === 1 ? PALE : BRIGHT]]) {
      points.slice(1).forEach(([qx, qy], i) => limb(g, points[i][0], points[i][1], qx, qy, wide, colour));
    }
    for (const [qx, qy] of [points[0], points[4]]) square(g, SHADE, qx, qy, 3); // where it goes round the back
    const glint = points[(Math.floor(clock / 6) + k * 2) % 5];
    square(g, PALE, glint[0], glint[1], 3);
  });
  for (const [wide, colour] of [[4, RIM], [2, PALE]]) limb(g, x, y - 25, x, y + 20, wide, colour); // the cord tying them
  for (const dx of [-1, 1]) {
    const sway = Math.sin(clock * 0.07 + dx) * 3;
    for (const [wide, colour] of [[4, RIM], [2, BRIGHT]]) limb(g, x, y + 20, x + dx * 9 + sway, y + 34, wide, colour);
    square(g, PALE, x + dx * 9 + sway, y + 35, 3);
  }
  square(g, RIM, x, y - 25, 8); square(g, BRIGHT, x, y - 25, 6); square(g, PALE, x - 1, y - 26, 3);
}