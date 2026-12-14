// The mask's long strings on screen (web only; see sim/longstrings.js). G switches them on and off. With them on you
// stand on two long black tentacles for legs, which step along the ground, and two yellow strings, one
// each side, catch what you click and set it down where you click next. Click yourself to swing up on them (then the mouse and WASD move you).
// Z (held) chokes what they hold, C breaks it. The legs step over everything.
// Also draws the plants and objects that have been moved. Only things can be taken: never the ground itself.
// Square pixels.
import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { canReach } from '../sim/worn.js';
import { selfHeld, CHOKE } from '../sim/longstrings.js';
import { pixelled } from './pixelled.js';
import { NECK } from './puppetart.js';
import { hold, record, replay } from './apart.js';
import { sfx } from './audio.js';

// where each of the two great legs likes to stand, from you
const FOOT = [[-44, 34], [44, 34]];
const STEP = 13, STRIDE = 62, LIFT = 150; // ticks a step takes; how far behind a foot gets before it takes one; how high you ride
export const lifted = o => (o.legs ? LIFT : 0);
// the two buttons that show while you hold something
const CHOKE_BOX = [W / 2 - 176, H - 106, 170, 30], BREAK_BOX = [W / 2 + 6, H - 106, 170, 30];
const within = (p, [x, y, w, h]) => p.x >= x && p.x < x + w && p.y >= y && p.y < y + h;
const holding = player => !!(player.arms?.some(Boolean) || (player.hold_ && !selfHeld(player)));
const EDGE = [8, 6, 12];
const YELLOW = [255, 232, 40], BRIGHT = [255, 255, 80], PALE = [255, 255, 230];
const RIM = [150, 98, 0]; // the strings' own thin edge
const BLACK = [20, 16, 28], INK = [0, 0, 0], RIM_LIGHT = [104, 94, 126]; // the legs: black, as MIRTH's and WOE's tentacles are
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
      commands.push({ type: 'legs', on: this.out });
      if (!this.out && selfHeld(player)) commands.push({ type: 'letgo' });
    }
    if (!can) this.out = false; // the mask came off, a fight began, or you went inside
    if (this.out && !player.legs && state.tick % 25 === 0) commands.push({ type: 'legs', on: true }); // (asked again, if it was missed)
    // what you hold: Z or the button chokes it, C or the other breaks it
    const has = can && holding(player), squeeze = has && (input.held.has('z') || (mouse.down && within(mouse, CHOKE_BOX)));
    if (squeeze !== !!player.choking && state.tick !== this.asked) { this.asked = state.tick; commands.push({ type: 'choke', on: squeeze }); if (squeeze) sfx('tip', 80); }
    if (has && (pressed.has('c') || input.clicks.some(p => within(p, BREAK_BOX)))) { commands.push({ type: 'snap' }); sfx('glass', 90); }
    const onButton = has && input.clicks.some(p => within(p, CHOKE_BOX) || within(p, BREAK_BOX));
    const click = this.out && !onButton ? input.clicks[0] : null; // one click catches, the next sets down: nothing is dragged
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
    return this.out || has;
  }

  /**
   * Drawn behind player o at screen (x, y): the two great tentacle legs that carry it and its two golden strings. Returns
   * how far up to draw the body.
   */
  legs(g, state, o, me, x, y, camX, camY) {
    const stilts = o.area === 'planet' && (!!o.legs || (o.id === me && this.out));
    const strung = stilts || (o.area === 'planet' && (selfHeld(o) || !!o.arms?.some(Boolean)));
    let w = this.walkers.get(o.id);
    if (!strung) { this.walkers.delete(o.id); return 0; }
    const tick = state.tick;
    if (!w || w.planet !== state.landed || Math.hypot(o.x - w.x, o.y - w.y) > 300) {
      w = { planet: state.landed, x: o.x, y: o.y, vx: 0, vy: 0, tick, feet: FOOT.map(([a, b]) => ({ x: o.x + a, y: o.y + b, t: STEP, fx: 0, fy: 0, tx: 0, ty: 0, hit: -99 })) };
      this.walkers.set(o.id, w);
    }
    for (let n = Math.min(10, tick - w.tick); n > 0; n--) { // one tick at a time
      const vx = (o.x - w.x) / n, vy = (o.y - w.y) / n;
      Object.assign(w, { x: w.x + vx, y: w.y + vy, vx: w.vx * 0.7 + vx * 0.3, vy: w.vy * 0.7 + vy * 0.3 });
      w.feet.forEach((f, i) => {
        const hx = w.x + FOOT[i][0] + w.vx * 12, hy = w.y + FOOT[i][1] + w.vy * 12;
        if (f.t < STEP) {
          f.t++;
          const u = f.t / STEP;
          f.x = f.fx + (f.tx - f.fx) * u;
          f.y = f.fy + (f.ty - f.fy) * u;
          if (f.t === STEP) { f.hit = tick; if (o.id === me) sfx('pop', 45); } // down it comes
        } else if (Math.hypot(hx - f.x, hy - f.y) > STRIDE && w.feet[1 - i].t >= STEP) { // one leg at a time
          Object.assign(f, { t: 0, fx: f.x, fy: f.y, tx: hx + w.vx * 8, ty: hy + w.vy * 8 });
        }
      });
    }
    w.tick = tick;
    const up = (stilts ? LIFT : 36) + Math.round(Math.sin(tick * 0.14) * 5), cells = pixelled(g, Math.round(x), Math.round(y), 3);
    const body = y - up - 4;
    if (stilts) for (const i of [0, 1]) {
      const f = w.feet[i], air = f.t < STEP ? Math.sin(f.t / STEP * Math.PI) : 0, side = i ? 1 : -1, fx = f.x - camX, fy = f.y - camY + 22 - air * 56;
      const since = tick - f.hit;
      if (since < 16) for (let k = 0; k < 12; k++) square(cells, [150, 130, 170], fx + Math.cos(k * 0.52) * (14 + since * 3), fy + 6 + Math.sin(k * 0.52) * (6 + since), Math.max(3, 9 - since / 2)); // the dust of it
      blackLeg(cells, x + side * 8, y - up + 4, fx, fy, side, air, tick + i * 97);
    }
    // the two golden strings: hanging ready from your hands, shooting out, or running taut to what they hold
    const fine = pixelled(g, Math.round(x), Math.round(y), 2);
    for (const i of [0, 1]) {
      const side = i ? 1 : -1, h = o.arms?.[i], shot = o.id === me ? this.lash[i] : null, age = shot ? tick - shot.tick : 99;
      let bx = x + side * (40 + Math.sin(tick * 0.05 + i * 2) * 4), by = body + 30 + Math.sin(tick * 0.07 + i) * 5, sag = 14;
      if (h) {
        const hx = h.at.x - camX, hy = h.at.y - camY;
        disc(fine, hx, y + 30, (h.r ?? 22) * 0.9, 7, [0, 0, 0, 90]); // its shadow, down on the ground: it is off it
        [bx, by, sag] = [hx, hy - 18 - size(h) * 0.7, o.choking ? 0 : 10];
      }
      if (age >= 0 && age < 16) { // out to where you clicked, and back
        const u = Math.sin(Math.min(1, age / 16) * Math.PI);
        [bx, by, sag] = [bx + (shot.x - camX - bx) * u, by + (shot.y - camY - by) * u, 2];
      }
      cord(fine, x + side * 9, body - 8, bx, by, sag, !!(h && o.choking), tick + i * 57);
      if (!h) { square(fine, RIM, bx, by, 8); square(fine, BRIGHT, bx, by, 6); square(fine, PALE, bx - 1, by - 1, 2); }
    }    return up;
  }

  /** Each golden string's loop round what it holds: drawn over the world, so it passes in front of it. */
  draw(g, state, me, camX, camY) {
    this.leftovers(g, state, camX, camY);
    for (const p of Object.values(state.players)) {
      p.arms?.forEach(held => {
        if (!held) return;
        const x = Math.round(held.at.x - camX), y = Math.round(held.at.y - camY - 18), tight = p.choking ? Math.min(1, (held.sq ?? 0) / CHOKE) : 0;
        noose(pixelled(g, x, y, 2), x, y, size(held), tight, !!p.choking, state.tick);
        if (p.choking && held.kind !== 'foe') { g.color(16, 8, 20); g.fill(x - 32, y - size(held) - 22, 64, 9); g.color(255, 60, 80); g.fill(x - 30, y - size(held) - 20, Math.round(60 * tight), 5); }
      });
    }
  }
  /** What is left of what was choked or broken. */
  leftovers(g, state, camX, camY) {
    for (const r of state.remains ?? []) {
      if (r.on !== state.landed) continue;
      const x = Math.round(r.x - camX), y = Math.round(r.y - camY);
      if (x < -200 || x > W + 200 || y < -200 || y > H + 200) continue;
      const cells = pixelled(g, x, y, 3), age = state.tick - r.t, lot = k => ((Math.imul(k + r.t, 2654435761) >>> 9) % 1000) / 1000;
      if (r.how === 'choke') { // a limp, dark heap
        for (let k = 0; k < 16; k++) square(cells, k % 3 ? [52, 38, 66] : [82, 62, 100], x + (lot(k) - 0.5) * 54, y + (lot(k + 40) - 0.5) * 16, 9 + Math.round(lot(k + 80) * 9));
        for (const dx of [-9, 9]) for (let d = -4; d <= 4; d += 4) { square(cells, [16, 8, 20], x + dx + d, y - 6 + d, 3); square(cells, [16, 8, 20], x + dx + d, y - 6 - d, 3); }
      } else for (let k = 0; k < 14; k++) { // in pieces
        const u = Math.min(1, age / 18), a = lot(k) * 6.283, d = (16 + lot(k + 9) * 48) * u, hop = Math.sin(u * Math.PI) * 40, s = 6 + Math.round(lot(k + 21) * 9);
        square(cells, [16, 8, 20], x + Math.cos(a) * d, y + Math.sin(a) * d * 0.5 - hop, s + 3);
        square(cells, k % 2 ? [150, 128, 112] : [108, 92, 130], x + Math.cos(a) * d, y + Math.sin(a) * d * 0.5 - hop, s);
      }
      if (age < 24) for (let k = 0; k < 12; k++) square(cells, [255, 240, 20], x + Math.cos(k * 0.52) * (10 + age * 4), y - 20 + Math.sin(k * 0.52) * (8 + age * 2), Math.max(3, 9 - age / 3));
    }
  }

  /** The two buttons, while you have hold of something. */
  buttons(g, state, player) {
    if (!holding(player) || !canReach(state, player)) return;
    for (const [[x, y, bw, bh], text, lit] of [[CHOKE_BOX, 'Z: CHOKE (HOLD)', !!player.choking], [BREAK_BOX, 'C: BREAK', false]]) {
      g.color(16, 8, 26, 235); g.fill(x, y, bw, bh);
      g.color(...(lit ? [255, 60, 80] : [255, 240, 20])); g.fill(x, y, bw, 3); g.fill(x, y + bh - 3, bw, 3); g.fill(x, y, 3, bh); g.fill(x + bw - 3, y, 3, bh);
      g.label(text, x + bw / 2, y + bh / 2, 1, lit ? '#ff9090' : '#fff6a0');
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
      if (!s || r.broken) continue; // (broken: gone for good)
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

// ---- the mask's tentacles, for legs ----

/**
 * One long black leg, of the kind MIRTH and WOE reach with: a thin ribbon from the hip (ax, ay) out to a knee and down to
 * (bx, by), its end cut into two points.
 */
function blackLeg(g, ax, ay, bx, by, side, air, clock) {
  const n = 18, kx = (ax + bx) / 2 + side * (34 + air * 20), ky = ay + (by - ay) * 0.42 - air * 16;
  const points = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n * 0.9, v = 1 - u, wave = Math.sin(u * 7 - clock * 0.1) * 4 * Math.sin(u * Math.PI);
    points.push([v * v * ax + 2 * v * u * kx + u * u * bx + wave, v * v * ay + 2 * v * u * ky + u * u * by]);
  }
  const [tx, ty] = points[n], long = Math.hypot(bx - tx, by - ty) || 1, ux = (bx - tx) / long, uy = (by - ty) / long;
  const at = (along, across) => [tx + ux * along - uy * across, ty + uy * along + ux * across];
  const fork = (grow, colour) => {
    const p = [at(-4, 6 + grow), at(long + grow * 2, 14 + grow), at(10 + grow, 0), at(long + grow * 2, -14 - grow), at(-4, -6 - grow)];
    g.color(...colour);
    g.poly(p.map(q => q[0]), p.map(q => q[1]));
  };
  const run = (wide, off, colour) => {
    for (let i = 0; i < n; i++) {
      const [x1, y1] = points[i], [x2, y2] = points[i + 1], w = wide - 5 * i / n;
      limb(g, x1 + off, y1, x2 + (x2 - x1) * 0.4 + off, y2 + (y2 - y1) * 0.4, w, colour);
    }
  };
  run(23, 0, INK);
  fork(4, INK);
  run(15, 0, BLACK);
  fork(0, BLACK);
  run(6, -side * 3, RIM_LIGHT); // a thin light down the outside, so it shows against the dark
  run(3, -side * 1, BLACK);
}
// ---- the golden strings ----
const size = h => Math.max(16, Math.min(46, h.r ?? 24)); // how big the loop round it is
const disc = (g, x, y, rx, ry, colour) => { g.color(...colour); for (let v = -ry; v < ry; v += 2) { const half = rx * Math.sqrt(Math.max(0, 1 - (v / ry) ** 2)); g.fill(Math.round(x - half), Math.round(y + v), Math.round(half * 2), 2); } };

/** A run of cord through these points: a dark edge, gold, and a thin light along it. Red while it strangles. */
function strand(g, points, red, clock) {
  for (const [wide, colour] of [[6, red ? [96, 0, 24] : RIM], [3, red ? [255, 60, 80] : YELLOW]]) {
    points.slice(1).forEach(([x, y], i) => limb(g, points[i][0], points[i][1], x, y, wide, colour));
  }
  for (let i = clock % 7; i < points.length; i += 7) square(g, PALE, points[i][0], points[i][1], 3); // light running down it
}

/** One cord from a hand (ax, ay) to (bx, by), hanging by `sag`. */
function cord(g, ax, ay, bx, by, sag, red, clock) {
  const mx = (ax + bx) / 2, my = (ay + by) / 2 + sag * 2;
  const points = Array.from({ length: 25 }, (_, i) => { const u = i / 24, v = 1 - u; return [v * v * ax + 2 * v * u * mx + u * u * bx, v * v * ay + 2 * v * u * my + u * u * by]; });
  strand(g, points, red, Math.floor(clock / 2));
}

/** A loop drawn snug round something at (x, y): tied off above it, two turns across the front, tighter as you choke. */
function noose(g, x, y, r, tight, red, clock) {
  const w = r * (1 - 0.4 * tight), knot = y - r * 0.7;
  for (const side of [-1, 1]) strand(g, Array.from({ length: 9 }, (_, i) => { const u = i / 8; return [x + side * w * Math.sin(u * Math.PI / 2), knot + (y - knot) * (1 - Math.cos(u * Math.PI / 2))]; }), red, 3);
  for (const dy of [0, 7]) strand(g, Array.from({ length: 15 }, (_, i) => { const a = Math.PI * i / 14; return [x + Math.cos(a) * w, y + dy + Math.sin(a) * w * 0.34]; }), red, Math.floor(clock / 3) + dy);
  square(g, red ? [96, 0, 24] : RIM, x, knot, 10); square(g, red ? [255, 60, 80] : BRIGHT, x, knot, 6); square(g, PALE, x - 1, knot - 1, 3);
}