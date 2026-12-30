// The things in Derma's skin: all skin, legs and eyes, in square pixels. Everything is drawn on a 4 px grid fixed to
// the ground.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as B from '../sim/dermabeasts.js';
import * as R from '../sim/dermabrutes.js';
import { region } from '../sim/derma.js';
import { rgb } from './g.js';
import { textWidth } from './pixeltext.js';
import { pixelled } from './pixelled.js';
import { apart } from './apart.js';
import { standingFlora } from './dermaflora.js';
import * as P from './dermabeastdots.js';
import { standingOdd } from './dermaodd.js';

const CELL = 4;
const DARK = [62, 18, 30], SKIN = [200, 112, 108], PALE = [232, 160, 150], FOLD = [150, 66, 78], LEG = [172, 90, 92];
const MOUTH = [66, 6, 20], TOOTH = [244, 236, 208];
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

export function teeth(g, x, y, rx, ry, n, turn = 0) {
  lump(g, x, y, rx + 4, ry + 4, DARK, 5, 0, 10);
  lump(g, x, y, rx, ry, MOUTH, 5, 0, 10);
  for (let i = 0; i < n; i++) {
    const a = turn + i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    poly(g, TOOTH, [[x + c * rx - s * 5, y + s * ry + c * 5], [x + c * rx * 0.42, y + s * ry * 0.42], [x + c * rx + s * 5, y + s * ry - c * 5]]);
  }
}

// ---- the four ----
let CTX = null, CX = 0, CY = 0; // where put() stamps the kept bodies (dermabeastdots.js)
const at = (screen, cx, cy) => { CTX = screen.ctx; CX = cx; CY = cy; };
const put = (p, x, y) => P.put(CTX, p, x, y, CX, CY);
/** A leg in three tones: dark edge, hide, light along the upper side. */
function limb(g, root, knee, foot, thick) {
  leg(g, root, knee, foot, thick);
  bone(g, PALE, [root[0] - 1, root[1] - thick * 0.5], [knee[0] - 1, knee[1] - thick * 0.4], thick * 0.3, thick * 0.24);
}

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
        limb(g, [x + fx * along + nx * r * 0.6, y + fy * along + ny * r * 0.6],
          [x + fx * (along + step * 0.5) + nx * (r + 22), y + fy * (along + step * 0.5) + ny * (r + 22) - 14],
          [x + fx * (along + step) + nx * (r + 40), y + fy * (along + step) + ny * (r + 40) + 6], 5);
      }
    }
    if (tail && !head) put(P.softEnd(Math.round(2 * Math.abs(Math.sin(clock * 0.12)))), x, y); // the soft end, beating
    else if (!head) put(P.joint(i % 3), x, y);
  }
  const [x, y] = parts[0], [nx, ny] = parts[1] ?? [x - 1, y];
  const a = Math.atan2(y - ny, x - nx), fx = Math.cos(a), fy = Math.sin(a), rear = b.mode === 'rear';
  const gape = rear ? 24 : 9 + Math.sin(clock * 0.25) * 6;
  for (const side of [-1, 1]) { // pincers, and feelers
    const px = -fy * side, py = fx * side;
    bone(g, DARK, [x + fx * 22 + px * 12, y + fy * 22 + py * 12], [x + fx * 52 + px * (16 + gape), y + fy * 52 + py * (16 + gape)], 11, 7);
    bone(g, FOLD, [x + fx * 22 + px * 12, y + fy * 22 + py * 12], [x + fx * 50 + px * (16 + gape), y + fy * 50 + py * (16 + gape)], 7, 4);
    bone(g, DARK, [x + fx * 50 + px * (16 + gape), y + fy * 50 + py * (16 + gape)], [x + fx * 80 + px * 4, y + fy * 80 + py * 4], 9, 3);
    bone(g, TOOTH, [x + fx * 50 + px * (16 + gape), y + fy * 50 + py * (16 + gape)], [x + fx * 76 + px * 5, y + fy * 76 + py * 5], 5, 1);
    bone(g, DARK, [x + fx * 14 + px * 18, y + fy * 14 + py * 18], [x + fx * 50 + px * (54 + Math.sin(clock * 0.1 + side) * 12), y + fy * 50 + py * 54 - 24], 4, 2);
  }
  put(P.spineHead(rear && clock % 8 < 4 ? 1 : 0), x, y);
  teeth(g, x + fx * 17, y + fy * 17, 12, 10, 7, clock * 0.05);
}

const third = v => (v > 0.38 ? 1 : v < -0.38 ? -1 : 0);
function starer(g, b, sx, sy, look, clock) {
  const x = b.x - sx, y = b.y - sy, run = b.mode === 'hunt', blink = b.mode === 'blink';
  const slow = b.mode === 'rest' ? clock * 0.02 : clock * 0.5;
  for (let i = 0; i < 10; i++) {
    const side = i < 5 ? -1 : 1, k = i % 5;
    const step = run || b.mode === 'rest' ? Math.sin(slow + i * 1.9) * 10 : 0;
    limb(g, [x + side * 30, y - 56 + k * 8], [x + side * (72 + k * 12) + step, y - 150 + k * 40], [x + side * (86 + k * 14) + step * 1.6, y + 8 + (k - 2) * 12 - Math.max(0, step)], 6);
  }
  const sag = blink ? 8 : run ? Math.sin(clock * 0.6) * 4 : 0, lid = blink ? 0 : b.stare > B.STARE - 35 && b.mode === 'frozen' ? 1 : 2;
  const [tx, ty] = run ? [Math.sin(clock * 0.3), Math.cos(clock * 0.23)] : (d => [(look[0] - x) / d, (look[1] - y + 70) / d])(Math.hypot(look[0] - x, look[1] - y + 70) || 1);
  put(P.eyeball(third(tx), third(ty), lid, blink ? 1 : 0), x, y - 66 + sag);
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
  const down = b.mode === 'sink' ? Math.max(0.25, b.timer / 80) : 1, k = down > 0.8 ? 2 : down > 0.5 ? 1 : 0;
  for (let i = 3; i >= 1; i--) lump(g, x, y, (44 + i * 15 + (clock * 0.7 + i * 9) % 14) * down, (24 + i * 9) * down, [110, 40, 60, 24], i, clock);
  put(P.bulge(region(b.x, b.y), k), x, y);
  for (let i = 0; i < 8; i++) { // feet scrabbling at the underside of the skin
    const a = i / 8 * Math.PI * 2 + 0.3, s = Math.sin(clock * 0.35 + i * 2.3) * 8;
    bone(g, FOLD, [x + Math.cos(a) * 44 * down, y + Math.sin(a) * 25 * down], [x + Math.cos(a) * (66 + s) * down, y + Math.sin(a) * (40 + s) * down], 6, 2);
  }
}
function listenerUp(g, b, sx, sy, look, clock) {
  const x = b.x - sx, y = b.y - sy;
  const out = b.mode === 'burst';
  if (out && b.timer > B.ERUPT) return;
  const rise = out ? 1 : Math.min(1, (200 - b.timer) / 25);
  put(P.hole(0), x, y);
  for (let i = 0; i < (out ? 14 : 8); i++) {
    const a = i / (out ? 14 : 8) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = Math.sin(clock * 0.4 + i) * 6;
    limb(g, [x + c * 30, y + s * 16], [x + c * (62 + k), y + s * 30 - (out ? 76 : 28)], [x + c * (out ? 104 : 84), y + s * (out ? 62 : 48) + k], out ? 7 : 5);
  }
  if (out) { teeth(g, x, y - 20, 42, 32, 15, clock * 0.1); return; }
  [[-30, 96, 1], [-6, 132, 2], [22, 108, 1], [42, 66, 0], [-48, 58, 0]].forEach(([dx, high, v], k) => { // the stalks
    const top = [x + dx + Math.sin(clock * 0.06 + k * 2) * 10, y - high * rise];
    const mid = [x + dx * 0.4 - Math.sin(clock * 0.05 + k) * 12, y - high * rise * 0.5];
    for (const [colour, more] of [[DARK, 4], [SKIN, 0]]) { bone(g, colour, [x + dx * 0.3, y], mid, 7 + more, 5 + more); bone(g, colour, mid, top, 5 + more, 4 + more); }
    bone(g, PALE, [x + dx * 0.3 - 4, y], [mid[0] - 3, mid[1]], 2, 2); bone(g, PALE, [mid[0] - 3, mid[1]], [top[0] - 2, top[1]], 2, 1);
    put(P.bud(v, Math.round(Math.sin(clock * 0.04 + k * 3))), top[0], top[1]);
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
    const knee = flail ? [x + c * 62 + k, y - 70 + s * 20] : [x + c * (low ? 88 : 72) + shake, y - (low ? 20 : 54) + s * 30];
    const foot = flail ? [x + c * 100 - k, y - 42 + s * 44 + k] : b.mode === 'leap' ? [x + c * 120, y + s * 60 + 30] : [x + c * (low ? 122 : 104) + k * 0.5, ground + s * 50 - Math.max(0, k)];
    limb(g, [x + c * 30, y + s * 22], knee, foot, 6);
  }
  put(flail ? P.belly(clock % 16 < 8 ? 1 : 0) : P.shield(0), x + shake, y);
}

const remains = (g, b, sx, sy) => put(P.husk(B.KINDS.indexOf(b.kind)), b.x - sx, b.y - sy - 16);
const DRAW = { spine, starer, leaper, listener: listenerUp };
const near = (b, cx, cy) => [[b.x, b.y], ...(b.body ?? [])].some(([x, y]) => x > cx - 200 && x < cx + W + 200 && y > cy - 200 && y < cy + H + 220);
const grid = (screen, cx, cy) => pixelled(screen, -cx, -cy, CELL);

/** What lies flat: the remains, the swimming bulge, and the cracks before it breaks through. */
export function paintBeasts(screen, ws, cx, cy, clock) {
  const g = grid(screen, cx, cy); at(screen, cx, cy);
  for (const b of ws.beasts ?? []) {
    if (!near(b, cx, cy)) continue;
    if (b.dead) apart(`remains ${ws.beasts.indexOf(b)}`, () => remains(g, b, cx, cy));
    else if (b.kind === 'listener') apart(`listener ${ws.beasts.indexOf(b)}`, () => listenerGround(g, b, cx, cy, clock));
  }
}

/** The living ones, each to be drawn in its turn among whoever stands about. */
export function standingBeasts(screen, ws, cx, cy, clock, viewer) {
  const g = grid(screen, cx, cy), look = viewer ? [viewer.x - cx, viewer.y - cy - 20] : [W / 2, H / 2];
  return standingFlora(screen.ctx, cx, cy, clock, viewer).concat(standingOdd(screen.ctx, ws, cx, cy, clock), (ws.beasts ?? [])
    .filter(b => !b.dead && near(b, cx, cy) && (b.kind !== 'listener' || b.mode === 'peek' || b.mode === 'burst'))
    .map(b => ({
      id: `beast ${ws.beasts.indexOf(b)}`,
      y: b.y,
      draw: () => {
        at(screen, cx, cy); DRAW[b.kind](g, b, cx, cy, look, clock);
        if (b.hurt > 14 && b.hurt % 4 < 2) lump(g, b.x - cx, b.y - cy - 40, 54, 48, [255, 255, 255, 150], 3, clock);
      },
    })));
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
