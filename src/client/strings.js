// The mask's long strings on screen (web only; see sim/longstrings.js). G switches them on and off. With them on, two
// yellow strings, one each side, catch what you click and set it down where you click next. Click yourself to swing up
// on them (then the mouse and WASD move you). Also draws the plants and objects that have been moved. Only things can
// be taken: never the ground itself. Square pixels.
import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { canReach } from '../sim/worn.js';
import { selfHeld, OUT } from '../sim/longstrings.js';
import { pixelled } from './pixelled.js';
import { NECK } from './puppetart.js';
import { hold, record, replay } from './apart.js';
import { sfx } from './audio.js';

const holding = player => !!(player.arms?.some(Boolean) || (player.hold_ && !selfHeld(player)));
const ease = u => u * u * (3 - 2 * u);
const YELLOW = [255, 232, 40], BRIGHT = [255, 255, 80], PALE = [255, 255, 230];
const RIM = [150, 98, 0]; // the strings' own thin edge
const sizeable = seen => seen.ops.length > 0 && seen.x1 - seen.x0 <= 2000 && seen.y1 - seen.y0 <= 2000;

export class Strings {
  constructor() {
    this.out = false; // switched on (G)
    this.last = { x: 0, y: 0 }; // where the pointer was
    this.seen = []; // the standing things on screen last frame, for catching
    this.kept = new Map(); // moved thing -> how it last looked
    this.planet = null;
    this.hung = new Map(); // player id -> how far they are lifted, and where each string last had something
    this.lash = [null, null]; // where each golden string of yours last shot out to: { x, y, tick } in the world
    this.view = null; // the drawing now under way: { ctx, inverse, camX, camY, moved }
  }

  /** True while the strings are out: they take the mouse (your keys still work). Pushes grab, drag, letgo, arm and stow. */
  update(input, state, player, camera, commands) {
    const { pressed, mouse } = input;
    const can = canReach(state, player);
    if (pressed.has('g') && can) {
      this.out = !this.out;
      sfx(this.out ? 'glint' : 'pop', 60);
      if (!this.out) { commands.push({ type: 'stow' }); if (selfHeld(player)) commands.push({ type: 'letgo' }); }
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
      if (!full) this.lash[i] = { x, y, tick: state.tick }; // (it flies out, and back if there was nothing)
      commands.push({ type: 'arm', i, x, y, thing: full ? null : this.under(x, y) });
      sfx(full ? 'pop' : 'select', 70);
    }
    this.last = { x: mouse.x, y: mouse.y };
    return this.out || holding(player);
  }

  /** Drawn behind player o at screen (x, y): the two golden strings. Returns how far up to draw the body. */
  hang(g, state, o, me, x, y, camX, camY) {
    const strung = o.area === 'planet' && ((o.id === me && this.out) || selfHeld(o) || !!o.arms?.some(Boolean));
    let w = this.hung.get(o.id);
    if (!strung && !w) return 0;
    const tick = state.tick;
    if (!w || w.planet !== state.landed) this.hung.set(o.id, w = { planet: state.landed, up: 0, tick, was: [null, null] });
    for (let n = Math.min(20, tick - w.tick); n > 0; n--) w.up += ((selfHeld(o) ? 36 : 0) - w.up) * 0.14; // (you rise and settle, not jump)
    w.tick = tick;
    const up = Math.round(w.up + (selfHeld(o) ? Math.sin(tick * 0.14) * 4 : 0)), body = y - up - 4;
    const fine = pixelled(g, Math.round(x), Math.round(y), 2);
    for (const i of [0, 1]) {
      const side = i ? 1 : -1, h = o.arms?.[i], hx = x + side * 9, hy = body - 8;
      const rest = [x + side * (40 + Math.sin(tick * 0.05 + i * 2) * 4), body + 30 + Math.sin(tick * 0.07 + i) * 5, 14];
      let [bx, by, sag] = rest;
      if (h) {
        const tx = h.at.x - camX, ty = h.at.y - camY - 18 - size(h) * 0.7;
        const u = h.go ? 1 : ease(Math.min(1, (h.t ?? OUT) / OUT)); // flying out to it
        [bx, by, sag] = [rest[0] + (tx - rest[0]) * u, rest[1] + (ty - rest[1]) * u, 2 + 8 * u];
        w.was[i] = { x: h.at.x, y: h.at.y - 18, tick: 0 };
        if (u === 1) disc(fine, tx, y + 30, (h.r ?? 22) * 0.9, 7, [0, 0, 0, 70]); // its shadow, down on the ground: it is off it
      } else {
        if (w.was[i] && !w.was[i].tick) w.was[i].tick = tick; // it has let go: the string comes home
        const home = w.was[i] ? (tick - w.was[i].tick) / 14 : 1;
        const shot = o.id === me ? this.lash[i] : null, age = shot ? tick - shot.tick : 99;
        if (home < 1) { const u = 1 - ease(Math.max(0, home)); [bx, by, sag] = [bx + (w.was[i].x - camX - bx) * u, by + (w.was[i].y - camY - by) * u, 14 - 12 * u]; }
        else if (age >= 0 && age < 18) { // out to where you clicked, and back
          const u = Math.sin(age / 18 * Math.PI);
          [bx, by, sag] = [bx + (shot.x - camX - bx) * u, by + (shot.y - camY - by) * u, 14 - 12 * u];
        }
      }
      if (o.id === me && h) this.lash[i] = null; // (it caught: the throw is done)
      cord(fine, hx, hy, bx, by, sag, false, tick + i * 57);
      if (!h) { square(fine, RIM, bx, by, 8); square(fine, BRIGHT, bx, by, 6); square(fine, PALE, bx - 1, by - 1, 2); }
    }
    if (!strung && w.up < 1 && w.was.every(s => !s || tick - s.tick > 14)) this.hung.delete(o.id);
    return up;
  }
  /** Each golden string's loop round what it holds: drawn over the world, so it passes in front of it. */
  draw(g, state, me, camX, camY) {
    for (const p of Object.values(state.players)) {
      p.arms?.forEach(held => {
        if (!held || (!held.go && (held.t ?? OUT) < OUT)) return; // (the string has not reached it yet)
        const x = Math.round(held.at.x - camX), y = Math.round(held.at.y - camY - 18);
        const close = held.go ? 1 : ease(Math.min(1, ((held.t ?? OUT + 8) - OUT) / 8)); // the loop draws tight round it
        noose(pixelled(g, x, y, 2), x, y, size(held) * (1.7 - 0.7 * close), 0, false, state.tick);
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
