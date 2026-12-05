// The things in Derma's skin: all skin, legs and eyes, in square pixels. Everything is drawn on a 4 px grid fixed to
// the ground.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as B from '../sim/dermabeasts.js';
import * as R from '../sim/dermabrutes.js';
import { rgb } from './g.js';
import { textWidth } from './pixeltext.js';
import { pixelled } from './pixelled.js';
import { apart } from './apart.js';

const CELL = 4;
const DARK = [62, 18, 30], SKIN = [200, 112, 108], PALE = [232, 160, 150], FOLD = [150, 66, 78], LEG = [172, 90, 92];
const WHITE = [240, 232, 214], VEIN = [186, 42, 52], MOUTH = [66, 6, 20], TOOTH = [244, 236, 208], PUPIL = [10, 2, 6];
const noise = i => { const v = Math.sin(i * 91.7 + 13.1) * 43758.5453; return v - Math.floor(v); };

export const poly = (g, colour, points) => {
  g.color(...colour);
  g.poly(points.map(p => p[0]), points.map(p => p[1]));
};

/** A lumpy body that throbs. */
export function lump(g, x, y, rx, ry, colour, seed, clock, n = 14) {
  poly(g, colour, Array.from({ length: n }, (_, i) => {
    const a = i / n * Math.PI * 2, far = 0.9 + noise(i + seed) * 0.2 + Math.sin(clock * 0.09 + i * 2 + seed) * 0.05;
    return [x + Math.cos(a) * rx * far, y + Math.sin(a) * ry * far];
  }));
}
/** The same with a dark edge and a pale top. */
export function flesh(g, x, y, rx, ry, seed, clock, colour = SKIN) {
  lump(g, x, y, rx + 5, ry + 5, DARK, seed, clock);
  lump(g, x, y, rx, ry, colour, seed, clock);
  lump(g, x - rx * 0.25, y - ry * 0.35, rx * 0.4, ry * 0.3, PALE, seed + 3, clock, 8);
}

/** A tapering stick from one point to another. */
export function bone(g, colour, [ax, ay], [bx, by], from, to) {
  const d = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / d, ny = (bx - ax) / d;
  poly(g, colour, [[ax + nx * from, ay + ny * from], [bx + nx * to, by + ny * to], [bx - nx * to, by - ny * to], [ax - nx * from, ay - ny * from]]);
}
/** A jointed leg: up from the body to a knee, down to a foot with two hooked toes. */
function leg(g, root, knee, foot, thick) {
  for (const [colour, more] of [[DARK, 3], [LEG, 0]]) {
    bone(g, colour, root, knee, thick + more, thick * 0.7 + more);
    bone(g, colour, knee, foot, thick * 0.7 + more, 2 + more);
  }
  lump(g, knee[0], knee[1], thick, thick, FOLD, thick, 0, 6);
  const side = Math.sign(foot[0] - root[0]) || 1;
  for (const [dx, dy] of [[9, 3], [4, 9]]) bone(g, DARK, foot, [foot[0] + dx * side, foot[1] + dy], 3, 1);
}

/** An eye: white, veined, looking at (tx, ty). `open` from 0 (a fold of skin) to 1. */
export function eye(g, x, y, r, tx, ty, open = 1, iris = [190, 150, 30]) {
  const oct = (cx, cy, rx, ry, colour) => poly(g, colour, [[cx - rx, cy - ry * 0.45], [cx - rx * 0.45, cy - ry], [cx + rx * 0.45, cy - ry], [cx + rx, cy - ry * 0.45],
    [cx + rx, cy + ry * 0.45], [cx + rx * 0.45, cy + ry], [cx - rx * 0.45, cy + ry], [cx - rx, cy + ry * 0.45]]);
  oct(x, y, r + 3, r + 3, DARK);
  if (open <= 0.1) {
    oct(x, y, r, r, FOLD);
    g.color(...DARK); g.fill(x - r, y, r * 2, CELL);
    return;
  }
  const h = r * open;
  oct(x, y, r, h, WHITE);
  const d = Math.hypot(tx - x, ty - y) || 1, lx = x + (tx - x) / d * r * 0.35, ly = y + (ty - y) / d * h * 0.35;
  if (r >= 9) for (const [dx, dy] of [[-1, -0.3], [0.9, 0.5], [-0.4, 0.9]]) bone(g, VEIN, [x + dx * r, y + dy * h], [x + dx * r * 0.4, y + dy * h * 0.4], 2, 1);
  oct(lx, ly, r * 0.5, Math.min(h, r * 0.5), iris);
  oct(lx, ly, Math.max(2, r * 0.18), Math.min(h * 0.8, r * 0.42), PUPIL);
  if (open < 1) { g.color(...FOLD); g.fill(x - r, y - r - 1, r * 2, Math.max(CELL, r * (1 - open))); }
}

export function teeth(g, x, y, rx, ry, n, turn = 0) {
  lump(g, x, y, rx + 4, ry + 4, DARK, 5, 0, 10);
  lump(g, x, y, rx, ry, MOUTH, 5, 0, 10);
  for (let i = 0; i < n; i++) {
    const a = turn + i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    poly(g, TOOTH, [[x + c * rx - s * 5, y + s * ry + c * 5], [x + c * rx * 0.42, y + s * ry * 0.42], [x + c * rx + s * 5, y + s * ry - c * 5]]);
  }
}

// ---- the four ----

function spine(g, b, sx, sy, look, clock) {
  const parts = [[b.x, b.y], ...b.body].map(([x, y]) => [x - sx, y - sy]);
  const going = b.awake ? 0.45 : 0.08;
  for (let i = parts.length - 1; i >= 0; i--) {
    const [x, y] = parts[i], [ax, ay] = i ? parts[i - 1] : [x + (x - (parts[1]?.[0] ?? x - 1)), y + (y - (parts[1]?.[1] ?? y))];
    const d = Math.hypot(ax - x, ay - y) || 1, fx = (ax - x) / d, fy = (ay - y) / d;
    const head = i === 0, tail = i === parts.length - 1, r = head ? 30 : 23 - i * 0.6;
    for (const side of [-1, 1]) {
      for (const [along, k] of [[8, 0], [-10, 1]]) { // two legs a side to every piece
        const step = Math.sin(clock * going + i * 1.1 + k * 2 + side) * 11;
        const nx = -fy * side, ny = fx * side;
        leg(g, [x + fx * along + nx * r * 0.6, y + fy * along + ny * r * 0.6],
          [x + fx * (along + step * 0.5) + nx * (r + 20), y + fy * (along + step * 0.5) + ny * (r + 20) - 12],
          [x + fx * (along + step) + nx * (r + 36), y + fy * (along + step) + ny * (r + 36) + 6], 4);
      }
    }
    if (tail && !head) { // the soft end: swollen, pale, beating
      const beat = 4 * Math.abs(Math.sin(clock * 0.12));
      flesh(g, x, y, r + 5 + beat, r + 3 + beat, i, clock, [244, 168, 176]);
      for (const k of [0, 1, 2]) bone(g, VEIN, [x, y], [x + Math.cos(k * 2.1 + 1) * (r + 4), y + Math.sin(k * 2.1 + 1) * (r + 2)], 3, 1);
    } else flesh(g, x, y, r, r * 0.9, i, clock);
    if (!head && !tail) eye(g, x + (i % 2 ? 6 : -6), y - 6, 9, look[0], look[1], (clock + i * 37) % 160 < 8 ? 0 : 1);
  }
  const [x, y] = parts[0], [nx, ny] = parts[1] ?? [x - 1, y];
  const a = Math.atan2(y - ny, x - nx), fx = Math.cos(a), fy = Math.sin(a), rear = b.mode === 'rear';
  const gape = rear ? 22 : 9 + Math.sin(clock * 0.25) * 6;
  for (const side of [-1, 1]) { // pincers, and feelers
    const px = -fy * side, py = fx * side;
    bone(g, DARK, [x + fx * 22 + px * 12, y + fy * 22 + py * 12], [x + fx * 48 + px * (14 + gape), y + fy * 48 + py * (14 + gape)], 9, 5);
    bone(g, TOOTH, [x + fx * 48 + px * (14 + gape), y + fy * 48 + py * (14 + gape)], [x + fx * 64 + px * 4, y + fy * 64 + py * 4], 5, 1);
    bone(g, FOLD, [x + fx * 14 + px * 18, y + fy * 14 + py * 18], [x + fx * 44 + px * (46 + Math.sin(clock * 0.1 + side) * 12), y + fy * 44 + py * 46 - 20], 3, 1);
  }
  flesh(g, x, y, 31, 28, 99, clock, rear && clock % 8 < 4 ? [236, 90, 90] : SKIN);
  teeth(g, x + fx * 15, y + fy * 15, 11, 9, 7, clock * 0.05);
  [[-16, -14, 10], [4, -20, 8], [18, -8, 6], [-4, -6, 5], [-22, 3, 6], [12, 10, 4]].forEach(([ex, ey, r], k) => eye(g, x + ex, y + ey, r, look[0], look[1], rear ? 1 : (clock + k * 23) % 130 < 8 ? 0 : 1, [200, 40, 30]));
}

const STARER_EYES = [[0, -62, 17], [-26, -44, 10], [24, -48, 8], [-30, -76, 7], [14, -92, 9], [-8, -96, 5], [32, -70, 6], [-14, -28, 7], [20, -26, 10], [-38, -58, 5], [6, -38, 4], [38, -34, 4]];
function starer(g, b, sx, sy, look, clock) {
  const x = b.x - sx, y = b.y - sy, run = b.mode === 'hunt', blink = b.mode === 'blink';
  const slow = b.mode === 'rest' ? clock * 0.02 : clock * 0.5;
  for (let i = 0; i < 10; i++) {
    const side = i < 5 ? -1 : 1, k = i % 5;
    const step = run || b.mode === 'rest' ? Math.sin(slow + i * 1.9) * 10 : 0;
    leg(g, [x + side * 24, y - 46 + k * 7], [x + side * (52 + k * 11) + step, y - 128 + k * 36], [x + side * (68 + k * 13) + step * 1.6, y + 8 + (k - 2) * 12 - Math.max(0, step)], 5);
  }
  const sag = blink ? 8 : run ? Math.sin(clock * 0.6) * 4 : 0;
  flesh(g, x, y - 58 + sag, 44, 54, 31, run ? clock : blink ? clock * 0.4 : 0, blink ? [240, 164, 170] : SKIN);
  for (const k of [-1, 0, 1]) bone(g, FOLD, [x + k * 20, y - 100 + sag], [x + k * 30, y - 18 + sag], 3, 3);
  const lid = blink ? 0 : b.stare > B.STARE - 35 && b.mode === 'frozen' ? 0.45 : 1;
  STARER_EYES.forEach(([ex, ey, r], k) => {
    const dart = run ? [x + Math.sin(clock * 0.3 + k) * 300, y + Math.cos(clock * 0.23 + k * 2) * 300] : look;
    eye(g, x + ex, y + ey + sag, r, dart[0], dart[1], lid, k ? [160, 60, 20] : [210, 170, 30]);
  });
  if (!blink) teeth(g, x, y - 14 + sag, 12, run ? 9 : 4, 6, 0);
}

function listenerGround(g, b, sx, sy, clock) {
  const x = b.x - sx, y = b.y - sy;
  if (b.mode === 'burst') {
    const near = Math.max(0, Math.min(1, 1 - (b.timer - B.ERUPT) / 32));
    if (b.timer > B.ERUPT) {
      for (let i = 0; i < 9; i++) {
        const a = i * 0.7 + 0.3, far = 24 + near * 52 + noise(i) * 14;
        bone(g, DARK, [x, y], [x + Math.cos(a) * far, y + Math.sin(a) * far * 0.7], 2 + near * 4, 1);
      }
      lump(g, x, y, 20 + near * 40 + (clock % 6), 14 + near * 26, [190, 50, 60, 70 + near * 80], 2, clock);
    }
    return;
  }
  if (b.mode === 'peek' || b.dead) return;
  const down = b.mode === 'sink' ? Math.max(0.25, b.timer / 80) : 1;
  for (let i = 3; i >= 1; i--) lump(g, x, y, (38 + i * 15 + (clock * 0.7 + i * 9) % 14) * down, (22 + i * 9) * down, [150, 70, 80, 26], i, clock);
  flesh(g, x, y, 40 * down, 24 * down, 61, clock, [214, 138, 124]);
  for (let i = 0; i < 8; i++) { // feet scrabbling at the underside of the skin
    const a = i / 8 * Math.PI * 2 + 0.3, k = Math.sin(clock * 0.35 + i * 2.3) * 8;
    bone(g, FOLD, [x + Math.cos(a) * 30 * down, y + Math.sin(a) * 18 * down], [x + Math.cos(a) * (56 + k) * down, y + Math.sin(a) * (34 + k) * down], 7, 2);
  }
  eye(g, x - 8, y - 8, 7 * down, x + Math.sin(clock * 0.05) * 90, y - 20, (clock % 90) < 60 ? 0 : 1);
}
function listenerUp(g, b, sx, sy, look, clock) {
  const x = b.x - sx, y = b.y - sy;
  const out = b.mode === 'burst';
  if (out && b.timer > B.ERUPT) return;
  const rise = out ? 1 : Math.min(1, (200 - b.timer) / 25);
  lump(g, x, y, 58, 32, DARK, 61, 0);
  lump(g, x, y, 44, 23, MOUTH, 62, clock);
  for (let i = 0; i < (out ? 14 : 8); i++) {
    const a = i / (out ? 14 : 8) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = Math.sin(clock * 0.4 + i) * 6;
    leg(g, [x + c * 30, y + s * 16], [x + c * (58 + k), y + s * 30 - (out ? 70 : 26)], [x + c * (out ? 96 : 78), y + s * (out ? 58 : 46) + k], out ? 6 : 4);
  }
  if (out) {
    teeth(g, x, y - 20, 36, 28, 13, clock * 0.1);
    for (let i = 0; i < 6; i++) eye(g, x + Math.cos(i + 0.4) * 46, y - 20 + Math.sin(i + 0.4) * 34, 6, x, y, 1, [200, 40, 30]);
    return;
  }
  [[-30, 96, 9], [-6, 128, 13], [22, 104, 10], [40, 64, 7], [-46, 56, 7]].forEach(([dx, high, r], k) => { // the stalks
    const top = [x + dx + Math.sin(clock * 0.06 + k * 2) * 10, y - high * rise];
    const mid = [x + dx * 0.4 - Math.sin(clock * 0.05 + k) * 12, y - high * rise * 0.5];
    for (const [colour, more] of [[DARK, 3], [SKIN, 0]]) { bone(g, colour, [x + dx * 0.3, y], mid, 7 + more, 5 + more); bone(g, colour, mid, top, 5 + more, 4 + more); }
    eye(g, top[0], top[1], r, top[0] + Math.sin(clock * 0.04 + k * 3) * 200, top[1] + Math.cos(clock * 0.07 + k) * 80, 1, [60, 120, 60]);
  });
}

function leaper(g, b, sx, sy, look, clock) {
  const air = b.mode === 'leap' ? Math.sin(Math.PI * (1 - b.timer / B.LEAP)) : 0;
  const x = b.x - sx, ground = b.y - sy, flail = b.mode === 'tangled', low = b.mode === 'crouch';
  if (b.mode === 'leap') {
    const tx = b.to[0] - sx, ty = b.to[1] - sy;
    for (let i = 0; i < 4; i++) bone(g, [150, 20, 36], [tx + Math.cos(i * 1.57 + clock * 0.1) * 76, ty + Math.sin(i * 1.57 + clock * 0.1) * 52], [tx + Math.cos(i * 1.57 + clock * 0.1) * 40, ty + Math.sin(i * 1.57 + clock * 0.1) * 28], 5, 1);
    lump(g, x, ground, 50 - air * 20, 24 - air * 10, [60, 20, 30, 90], 4, 0);
  }
  const shake = low ? Math.sin(clock * 2.2) * 3 : 0;
  const y = ground - (flail ? 16 : low ? 22 : 54) - air * 170;
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2 + 0.26, c = Math.cos(a), s = Math.sin(a), k = Math.sin(clock * (flail ? 0.55 : b.mode === 'rest' ? 0.03 : 0.3) + i * 2.4) * (flail ? 26 : 9);
    const knee = flail ? [x + c * 58 + k, y - 66 + s * 20] : [x + c * (low ? 80 : 62) + shake, y - (low ? 18 : 46) + s * 30];
    const foot = flail ? [x + c * 94 - k, y - 42 + s * 44 + k] : b.mode === 'leap' ? [x + c * 112, y + s * 60 + 30] : [x + c * (low ? 112 : 92) + k * 0.5, ground + s * 46 - Math.max(0, k)];
    leg(g, [x + c * 24, y + s * 18], knee, foot, 5);
  }
  flesh(g, x + shake, y, 36, 30, 77, clock, flail ? [244, 170, 172] : SKIN);
  if (flail) { // belly up
    teeth(g, x - 10, y + 6, 12, 9, 7, clock * 0.2);
    eye(g, x + 12, y - 6, 14, x + Math.sin(clock * 0.5) * 90, y - 200, (clock % 30) < 24 ? 1 : 0.4);
    return;
  }
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2 - 1.57;
    eye(g, x + shake + Math.cos(a) * 26, y + Math.sin(a) * 20, i % 3 ? 5 : 8, look[0], look[1], (clock + i * 41) % 170 < 8 ? 0 : 1, [200, 40, 30]);
  }
  lump(g, x + shake, y + 1, 9, 20, DARK, 8, 0, 8);
  for (let i = -2; i <= 2; i++) for (const side of [-1, 1]) poly(g, TOOTH, [[x + shake + side * 8, y + i * 7 - 3], [x + shake - side * (low ? 2 : 0), y + i * 7], [x + shake + side * 8, y + i * 7 + 3]]);
}

function remains(g, b, sx, sy) {
  const pieces = b.kind === 'spine' ? [[b.x, b.y]] : [[b.x, b.y]];
  for (const [wx, wy] of pieces) {
    const x = wx - sx, y = wy - sy;
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7;
      bone(g, DARK, [x, y], [x + Math.cos(a) * (70 + noise(i) * 30), y + Math.sin(a) * (38 + noise(i + 5) * 18)], 5, 1);
    }
    flesh(g, x, y, 44, 22, 12, 0, [168, 110, 112]);
    eye(g, x - 12, y - 4, 8, x, y, 0);
    eye(g, x + 14, y + 2, 6, x, y, 0);
  }
}

const DRAW = { spine, starer, leaper, listener: listenerUp };
const near = (b, cx, cy) => [[b.x, b.y], ...(b.body ?? [])].some(([x, y]) => x > cx - 200 && x < cx + W + 200 && y > cy - 200 && y < cy + H + 220);
const grid = (screen, cx, cy) => pixelled(screen, -cx, -cy, CELL);

/** What lies flat: the remains, the swimming bulge, and the cracks before it breaks through. */
export function paintBeasts(screen, ws, cx, cy, clock) {
  const g = grid(screen, cx, cy);
  for (const b of ws.beasts ?? []) {
    if (!near(b, cx, cy)) continue;
    if (b.dead) apart(`remains ${ws.beasts.indexOf(b)}`, () => remains(g, b, cx, cy));
    else if (b.kind === 'listener') apart(`listener ${ws.beasts.indexOf(b)}`, () => listenerGround(g, b, cx, cy, clock));
  }
}

/** The living ones, each to be drawn in its turn among whoever stands about. */
export function standingBeasts(screen, ws, cx, cy, clock, viewer) {
  const g = grid(screen, cx, cy), look = viewer ? [viewer.x - cx, viewer.y - cy - 20] : [W / 2, H / 2];
  return (ws.beasts ?? [])
    .filter(b => !b.dead && near(b, cx, cy) && (b.kind !== 'listener' || b.mode === 'peek' || b.mode === 'burst'))
    .map(b => ({
      id: `beast ${ws.beasts.indexOf(b)}`,
      y: b.y,
      draw: () => {
        DRAW[b.kind](g, b, cx, cy, look, clock);
        if (b.hurt > 14 && b.hurt % 4 < 2) lump(g, b.x - cx, b.y - cy - 40, 54, 48, [255, 255, 255, 150], 3, clock);
      },
    }));
}

/** Your hearts, what is after you and how it can be hurt, and the end of you. */
export function hudBeasts(g, ws, player, clock) {
  if (!ws.beasts || !player) return;
  let hunter = null, best = 950;
  for (const b of ws.beasts) {
    if (b.dead || !b.awake) continue;
    const d = Math.min(...[[b.x, b.y], ...(b.body ?? [])].map(([x, y]) => Math.hypot(x - player.x, y - player.y)));
    if (d < best) { hunter = b; best = d; }
  }
  const me = player.skin;
  let big = null;
  if (!hunter) for (const b of ws.brutes ?? []) {
    const d = Math.hypot(b.x - player.x, b.y - player.y);
    if (R.hunting(b) && d < Math.min(best, 600)) { big = b; best = d; }
  }
  if (big) hunter = big;
  if (hunter) {
    g.label((big ? R.NAME : B.NAME)[hunter.kind], W / 2, 28, 2, rgb(150, 8, 30));
    const hint = (big ? R.HINT : B.HINT)[hunter.kind];
    g.color(30, 6, 12, 200); g.fill(W / 2 - textWidth(hint) / 2 - 6, 47, textWidth(hint) + 12, 14);
    g.text(hint, W / 2 - textWidth(hint) / 2, 50, 1, rgb(255, 205, 195));
  }
  if (me && (hunter || me.hp < B.most(ws))) {
    for (let i = 0; i < B.most(ws); i++) {
      const x = W / 2 - (B.most(ws) - 1) * 17 + i * 34, y = H - 62, h = pixelled(g, x, y, CELL);
      poly(h, DARK, [[x - 16, y - 8], [x - 8, y - 16], [x, y - 8], [x + 8, y - 16], [x + 16, y - 8], [x + 16, y], [x, y + 16], [x - 16, y]]);
      poly(h, i < me.hp ? [220, 36, 60] : [96, 60, 66], [[x - 12, y - 8], [x - 8, y - 12], [x, y - 4], [x + 8, y - 12], [x + 12, y - 8], [x + 12, y], [x, y + 12], [x - 12, y]]);
    }
    if (hunter) g.label('STRIKE: E', W / 2, H - 40, 1, rgb(110, 20, 36));
  }
  if (me?.inv > 60) { g.color(180, 0, 20, 60); g.fill(0, 0, W, H); }
  if (me?.down > 0) {
    g.color(40, 0, 8, Math.min(250, (170 - me.down) * 5)); g.fill(0, 0, W, H);
    const h = pixelled(g, 0, 0, CELL);
    if (me.down < 140) {
      teeth(h, W / 2, H / 2, 300, 190, 26, clock * 0.01);
      g.label('YOU WERE EATEN', W / 2, H / 2 - 16, 4, rgb(255, 200, 190));
    }
  }
}
