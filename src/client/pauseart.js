// The Pause (PauseBoss.drawGround, drawFx, drawSpider, drawHud), the ghosts (Allay.sprite), the freeze switches, the
// Fragsense and the time belt, drawn as the game draws them. The spider's walking legs are worked out here: they are
// only looks.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as B from '../sim/pause.js';
import * as T from '../sim/tempustime.js';
import { rgb } from './g.js';
import { textWidth } from './pixeltext.js';
import { picture } from './inventory.js';
import { apart } from './apart.js';

const U = 4; // everything in 4 px blocks
const mod = (a, n) => ((a % n) + n) % n;
const snap = v => v - mod(v, U);

// The creature and its arena are thousands of little blocks. Drawn one at a time they stall the game, so each shape
// gathers its blocks into one path and fills them together.
function blocks(g, c, add) {
  g.color(c);
  g.ctx.beginPath();
  add(g.ctx);
  g.ctx.fill();
}
function blockOval(g, cx, cy, rx, ry, c) {
  cx = Math.round(cx); cy = Math.round(cy); rx = Math.trunc(rx); ry = Math.trunc(ry);
  if (rx < 1 || ry < 1) return;
  blocks(g, c, ctx => {
    for (let yy = -ry; yy < ry; yy += U) { // a whole row of blocks at once
      const v = (yy + 2) / ry;
      let first = null, end = null;
      for (let xx = -rx; xx < rx; xx += U) {
        const u = (xx + 2) / rx;
        if (u * u + v * v > 1) continue;
        first ??= xx;
        end = xx;
      }
      if (first !== null) ctx.rect(snap(cx + first), snap(cy + yy), end - first + U, U);
    }
  });
}
function blockRing(g, cx, cy, rx, ry, th, c) {
  const n = Math.max(24, Math.trunc((rx + ry) / 3));
  blocks(g, c, ctx => {
    for (let q = 0; q < n; q++) {
      const a = q * Math.PI * 2 / n, x = Math.round(cx + Math.cos(a) * rx), y = Math.round(cy + Math.sin(a) * ry);
      ctx.rect(x - th / 2 - mod(x, U), y - th / 2 - mod(y, U), th, th);
    }
  });
}
function blockLine(g, x0, y0, x1, y1, th, c) {
  const step = Math.max(U, Math.trunc(th / 3)), n = Math.max(1, Math.trunc(Math.hypot(x1 - x0, y1 - y0) / step));
  blocks(g, c, ctx => {
    for (let i = 0; i <= n; i++) {
      const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n);
      ctx.rect(x - th / 2 - mod(x, U), y - th / 2 - mod(y, U), th, th);
    }
  });
}
function wedge(g, cx, cy, a0, a1, r0, r1, c) {
  blocks(g, c, ctx => {
    for (let rr = r0; rr < r1; rr += U) {
      const n = Math.max(3, Math.trunc((a1 - a0) * rr / U));
      for (let q = 0; q <= n; q++) {
        const a = a0 + (a1 - a0) * q / n, x = Math.round(cx + Math.cos(a) * rr), y = Math.round(cy + Math.sin(a) * rr);
        ctx.rect(snap(x), snap(y), U, U);
      }
    }
  });
}
const BRASS = rgb(214, 170, 80), BRASS_D = rgb(140, 104, 48), BRASS_DD = rgb(78, 56, 30), FACE = rgb(246, 240, 226), INK = rgb(30, 22, 36);
const CHITIN = rgb(44, 30, 58), CHITIN_L = rgb(92, 70, 124), CHITIN_D = rgb(20, 12, 30);
const GLOW = [[190, 130, 255], [255, 190, 90], [255, 80, 70]];
const red = a => rgb(230, 60, 40, a);

// ---- the legs: two sets of four take turns, each foot stepping when the body has moved too far from it ----

const LEG_ANG = [0.55, 1.05, 1.65, 2.25], LEG_REACH = [175, 150, 150, 170];
let legs = null;

function rest(b, k) {
  const a = legs.facing + (k < 4 ? -1 : 1) * LEG_ANG[k % 4];
  return [b.eyeX + Math.cos(a) * LEG_REACH[k % 4], b.eyeY + Math.sin(a) * LEG_REACH[k % 4] * 0.62];
}
function walkLegs(b, ws) {
  if (!legs || legs.cx !== b.cx || legs.cy !== b.cy || b.age < legs.age) legs = { cx: b.cx, cy: b.cy, age: -1, facing: Math.PI / 2, feet: null, group: 0 };
  let steps = Math.min(8, legs.age < 0 ? 1 : b.age - legs.age);
  legs.age = b.age;
  while (steps-- > 0) {
    if (b.state !== B.DESCEND && b.state !== B.EXPOSED) {
      const d = Math.atan2(b.lookY - b.eyeY, b.lookX - b.eyeX) - legs.facing;
      legs.facing += Math.atan2(Math.sin(d), Math.cos(d)) * 0.04;
    }
    if (!legs.feet || (b.state === B.INTRO && b.t < 160)) {
      legs.feet = Array.from({ length: 8 }, (_, k) => { const [x, y] = rest(b, k); return { x, y, p: 0, fx: x, fy: y, tx: x, ty: y }; });
      continue;
    }
    if (b.state === B.DYING) {
      for (const f of legs.feet) { f.x += (b.eyeX - f.x) * 0.02; f.y += (b.eyeY - f.y) * 0.02; }
      continue;
    }
    let any = false;
    for (const f of legs.feet) {
      if (f.p <= 0) continue;
      f.p = Math.min(1, f.p + 1 / 9);
      f.x = f.fx + (f.tx - f.fx) * f.p;
      f.y = f.fy + (f.ty - f.fy) * f.p;
      if (f.p >= 1) f.p = 0;
      else any = true;
    }
    if (any) continue;
    legs.feet.forEach((f, k) => {
      if ((((k % 4) + (k < 4 ? 0 : 1)) & 1) !== legs.group) return;
      const [rx, ry] = rest(b, k);
      if (Math.hypot(rx - f.x, ry - f.y) > 46) Object.assign(f, { fx: f.x, fy: f.y, tx: rx + (rx - f.x) * 0.35, ty: ry + (ry - f.y) * 0.35, p: 0.0001 });
    });
    legs.group ^= 1;
  }
}

// ---- under the players ----

const SWITCH_ART = ['..##..', '.#==#.', '.#~~#.', '#=~~=#', '##==##', '######'];

export function paintTime(g, ws, camX, camY, clock) {
  const sx = x => Math.round(x - camX), sy = y => Math.round(y - camY);
  const on = (x, y, pad) => x > camX - pad && x < camX + W + pad && y > camY - pad && y < camY + H + pad;
  return {
    switches(spots) {
      for (const [x, y] of spots) {
        if (!on(x, y, 60)) continue;
        apart(`time switch ${x},${y}`, () => {
        SWITCH_ART.forEach((row, j) => [...row].forEach((c, i) => {
          if (c === '.') return;
          g.color(c === '#' ? rgb(34, 30, 42) : c === '=' ? rgb(206, 198, 186) : ws.freeze ? rgb(90, 110, 140) : rgb(150, 210, 255));
          g.fill(sx(x - 15) + i * 5, sy(y - 30) + j * 5, 5, 5);
        }));
        });
      }
    },
    arena() {
      const f = ws.freeze, b = f?.boss;
      for (const s of f?.scraps ?? []) {
        blockOval(g, sx(s[0]), sy(s[1]) + 4, 12, 6, rgb(10, 0, 20, 90));
        blockOval(g, sx(s[0]), sy(s[1]) - 4 + Math.sin(s[2] * 0.08) * 2, 10, 8, rgb(150, 60, 120));
        g.color(255, 190, 230); g.fill(sx(s[0]) - 4, sy(s[1]) - 8, 4, 4);
      }
      if (!b) return;
      walkLegs(b, ws);
      const ax = sx(b.cx), ay = sy(b.cy), R = B.ARENA, rise = b.state === B.INTRO ? Math.min(1, b.t / 40) : 1, wound = ws.clockBack;
      const per3 = (a, c, d) => [a, c, d][B.phase(wound)];
      blockRing(g, ax, ay, R - 40, R - 40, 8, rgb(170, 150, 200, 120));
      blockRing(g, ax, ay, R - 70, R - 70, 4, rgb(170, 150, 200, 80));
      for (let k = 0; k < 12; k++) {
        const a = k * Math.PI / 6;
        blockLine(g, ax + Math.cos(a) * (R - 66), ay + Math.sin(a) * (R - 66), ax + Math.cos(a) * (R - 44), ay + Math.sin(a) * (R - 44), k % 3 === 0 ? 8 : 4, rgb(220, 200, 250, 150));
      }
      blockOval(g, sx(b.eyeX), sy(b.eyeY), 120 + 20 * b.drop, 52 + 10 * b.drop, rgb(10, 0, 20, 80));
      if (b.state === B.ATTACK && b.attack === B.A_HOUR) {
        const per = per3(20, 17, 17), k = Math.floor(b.hourAt + Math.floor(b.t / per));
        for (let q = 0; q <= 3; q++) {
          const hr = mod(k - q, 12), burning = q === 3 && Math.floor(b.t / per) >= 3;
          wedge(g, ax, ay, hr * Math.PI / 6, (hr + 1) * Math.PI / 6, 60, R - 20, burning ? rgb(255, 120, 60, 200) : red(70 + (3 - q) * 30));
        }
      }
      if (b.state === B.ATTACK && b.attack === B.A_HANDS && b.t < 80) {
        const L = R - 20, c = red(60 + (b.t % 10) * 10);
        blockLine(g, ax, ay, ax + Math.cos(b.handA) * L, ay + Math.sin(b.handA) * L, 12, c);
        blockLine(g, ax, ay, ax + Math.cos(b.handB) * L * 0.72, ay + Math.sin(b.handB) * L * 0.72, 12, c);
      }
      for (const [type, x, y, t, warn, p5, p6] of b.hz) {
        const hx = sx(x), hy = sy(y);
        if (type === B.H_GEAR) {
          if (t >= warn) continue;
          const q = t / warn;
          blockOval(g, hx, hy, p6 * (0.3 + 0.7 * q), p6 * 0.6 * (0.3 + 0.7 * q), rgb(10, 0, 20, 60 + 90 * q));
          blockRing(g, hx, hy, p6, p6 * 0.6, 4, red(160));
        } else if (type === B.H_GAZE) {
          if (t < warn) {
            const c = t >= warn - 14 ? rgb(255, 60, 40, 220) : rgb(255, 140, 120, 150);
            blockRing(g, hx, hy, 58, 40, 4, c);
            blockLine(g, hx - 70, hy, hx - 30, hy, 4, c); blockLine(g, hx + 30, hy, hx + 70, hy, 4, c);
            blockLine(g, hx, hy - 50, hx, hy - 22, 4, c); blockLine(g, hx, hy + 22, hx, hy + 50, 4, c);
          } else blockOval(g, hx, hy, 60, 42, rgb(255, 200, 160, Math.max(0, 200 - (t - warn) * 10)));
        } else if (type === B.H_PEND) {
          if (t >= warn + p6) continue;
          const reach = R * 1.1, ca = Math.cos(p5), sa = Math.sin(p5), al = t < warn ? 50 + 90 * t / warn : 50;
          blockLine(g, hx - ca * reach, hy - sa * reach, hx + ca * reach, hy + sa * reach, 100, red(al * 1.3));
          blockLine(g, hx - ca * reach, hy - sa * reach, hx + ca * reach, hy + sa * reach, 4, rgb(255, 120, 90, al + 80));
        } else if (t >= warn) blockOval(g, hx, hy + 10, 22, 8, rgb(40, 120, 200, 90));
      }
      if (b.state === B.DESCEND) {
        const q = b.t / 70;
        blockOval(g, sx(b.coreX), sy(b.coreY), 95 * (0.3 + 0.7 * q), 60 * (0.3 + 0.7 * q), rgb(10, 0, 20, 80 + 100 * q));
        blockRing(g, sx(b.coreX), sy(b.coreY), 95, 60, 4, rgb(230, 60, 40));
      }
      for (let k = 0; k < 48; k++) { // the spires of the arena wall
        const a = k * Math.PI * 2 / 48, x = sx(b.cx + Math.cos(a) * R), y = sy(b.cy + Math.sin(a) * R);
        if (x < -60 || y < -120 || x > W + 60 || y > H + 60) continue;
        const h = Math.trunc((70 + (k % 3) * 18) * (b.state === B.DYING ? Math.max(0, 1 - b.t / 120) : rise));
        if (h <= 0) continue;
        g.color(10, 0, 20, 90); g.fill(x - 6, y - 4, 24, 10);
        g.color(90, 80, 120); g.fill(x - 12, y - h, 24, h);
        g.color(150, 140, 190); g.fill(x - 12, y - h, 8, h);
        g.color(60, 50, 90); g.fill(x + 4, y - h, 8, h);
        g.color(FACE); g.fill(x - 8, y - h + 8, 16, 16);
        g.color(INK); g.fill(x - 2, y - h + 8, 3, 8);
        g.color(200, 190, 240); g.fill(x - 8, y - h - 8, 16, 8);
      }
    },
    ghosts(homes) {
      if (ws.freeze) return; // off the ground while time holds still
      for (const h of homes) {
        if (!ws.ghosts[h.k] && !on(h.x, h.y, 60)) continue;
        const at = T.ghostAt(ws, h);
        if (at.mood === T.HIDDEN || !on(at.x, at.y, 40)) continue;
        apart(`time ghost ${h.k}`, () => {
        const bob = Math.sin((ws.ghostClock + h.k * 17) * 0.08) * 3;
        const image = ghostSprite(h, at.mood, Math.floor(ws.ghostClock / 6) % 5);
        g.ctx.globalAlpha = at.mood === T.FADING ? Math.max(0, Math.min(1, at.left / 100)) : 1;
        g.ctx.drawImage(image, sx(at.x) - 21, sy(at.y - bob) - 21, 42, 42);
        g.ctx.globalAlpha = 1;
        });
      }
    },
    fragsense() {
      const f = ws.freeze;
      for (const q of f?.frags ?? []) {
        const warn = !!q.tamed && !!f.boss && Math.hypot(f.boss.eyeX - q.x, f.boss.eyeY - q.y) < T.PAUSE_WARN;
        apart(`fragsense ${(f.frags).indexOf(q)}`, () => g.ctx.drawImage(fragsense(warn), sx(q.x) - 16, sy(q.y) - 18));
      }
    },
  };
}

// ---- the ghosts and the Fragsense: little pictures, made once ----

function canvas(w, h, paint) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  paint((x, y, colour, bw = 1, bh = 1) => { ctx.fillStyle = colour; ctx.fillRect(x, y, bw, bh); });
  return c;
}

const ghosts = new Map();
function ghostSprite(h, mood, shift) {
  const key = `${h.k},${mood},${shift}`;
  let image = ghosts.get(key);
  if (image) return image;
  const inside = (x, y) => {
    const cx = 13.5, cy = 1 + h.half;
    if (y <= cy) return y >= 1 && (x - cx) ** 2 + (cy - y) ** 2 <= h.half * h.half;
    if (Math.abs(x - cx) > h.half) return false;
    const bottom = cy + h.body;
    if (y <= bottom) return true;
    const left = Math.round(cx - h.half);
    return y <= (mod(x - left + shift, 5) < 2 ? bottom + 4 : bottom + 1);
  };
  const solid = (x, y) => x >= 0 && y >= 0 && x < 28 && y < 28 && inside(x, y);
  image = canvas(28, 28, put => {
    const body = rgb(Math.round(222 - 72 * h.shade), Math.round(242 - 37 * h.shade), Math.round(255 - 10 * h.shade), 140);
    for (let y = 0; y < 28; y++) {
      for (let x = 0; x < 28; x++) {
        if (!solid(x, y)) continue;
        const rim = !solid(x - 1, y) || !solid(x + 1, y) || !solid(x, y - 1) || !solid(x, y + 1);
        put(x, y, rim ? rgb(60, 110, 200, 240) : body);
      }
    }
    const eye = rgb(250, 252, 255);
    if (mood === T.HAPPY) for (const [x, y] of [[10, 14], [11, 13], [12, 14], [16, 14], [17, 13], [18, 14]]) put(x, y, eye);
    else if (mood === T.SCARED) { put(9, 11, eye, 3, 3); put(17, 11, eye, 3, 3); put(8, 10, rgb(200, 240, 255, 110), 1, 5); put(20, 10, rgb(200, 240, 255, 110), 1, 5); }
    else if (mood === T.ANGRY) for (const [x, y] of [[10, 12], [11, 13], [12, 14], [16, 14], [17, 13], [18, 12]]) put(x, y, rgb(255, 215, 200));
    else {
      const top = 1 + h.half + 1;
      const [dy, w, tall] = [[0, 2, 2], [0, 2, 3], [-1, 1, 4], [1, 1, 1], [1, 3, 1]][h.eyes];
      put(9, top + dy, eye, w, tall);
      put(17, top + dy, eye, w, tall);
    }
  });
  ghosts.set(key, image);
  return image;
}

const frags = {};
function fragsense(warn) {
  return (frags[warn] ??= canvas(32, 36, put => {
    const wing = warn ? rgb(230, 70, 70) : rgb(196, 150, 255), vein = warn ? rgb(150, 30, 40) : rgb(120, 80, 200), rim = rgb(40, 20, 60), skin = rgb(236, 200, 170);
    const sq = v => v * v;
    for (let y = 0; y < 18; y++) {
      for (let x = 0; x < 16; x++) {
        let c = null;
        const u = Math.min(sq((x - 4) / 4.2) + sq((y - 6) / 4.6), sq((x - 11) / 4.2) + sq((y - 6) / 4.6));
        const l = Math.min(sq((x - 4) / 3.4) + sq((y - 11) / 2.6), sq((x - 11) / 3.4) + sq((y - 11) / 2.6));
        if (u <= 1 || l <= 1) { const best = Math.min(u, l); c = best < 0.5 ? vein : best > 0.85 ? rim : wing; }
        if (sq((x - 7.5) / 2) + sq((y - 3) / 2) <= 1) c = (x === 6 || x === 9) && y === 3 ? rim : skin;
        if ((x === 7 || x === 8) && y >= 5 && y <= 12) c = skin;
        if ((x === 6 || x === 9) && y >= 5 && y <= 12) c = rim;
        if ((x === 7 || x === 8) && y >= 13 && y <= 16) c = rim;
        if (c) put(x * 2, y * 2, c, 2, 2);
      }
    }
  }));
}

// ---- over everything: the spider ----

let sheet = null, last = { age: -1 }, debris = [];

function spider(g, b, wound, bx, by, camX, camY) {
  const dying = b.state === B.DYING, s = dying ? Math.max(0.3, 1 - b.t / 300) : 1;
  const fc = Math.cos(legs.facing), fs = Math.sin(legs.facing), glow = GLOW[B.phase(wound)], clock = b.age;
  const hdx = Math.trunc(fc * 62 * s), hdy = Math.trunc(fs * 36 * s);
  const abx = bx - Math.trunc(fc * 46 * s), aby = by - Math.trunc(fs * 28 * s);
  const headFront = fs > -0.15;
  const leg = k => {
    const f = legs.feet[k], a = legs.facing + (k < 4 ? -1 : 1) * LEG_ANG[k % 4];
    const hx = bx + Math.cos(a) * 30 * s, hy = by + Math.sin(a) * 18 * s, lift = f.p > 0 ? Math.sin(f.p * Math.PI) * 22 : 0;
    const fx = f.x - camX, fy = f.y - lift - camY;
    const kx = (hx + fx) / 2 + Math.cos(a) * 18 * s, ky = Math.min(hy, fy) - (dying ? 20 : 70) * s;
    const th = Math.trunc(Math.max(8, 14 * s)), th2 = Math.trunc(Math.max(4, 8 * s));
    blockLine(g, hx, hy, kx, ky, th + 4, CHITIN_D); blockLine(g, hx, hy, kx, ky, th2 + 4, CHITIN);
    blockLine(g, kx, ky, fx, fy, th, CHITIN_D); blockLine(g, kx, ky, fx, fy, th2, CHITIN);
    blockLine(g, hx, hy, (hx + kx) / 2, (hy + ky) / 2 - 4, 4, CHITIN_L);
    blockOval(g, kx, ky, Math.max(8, 10 * s), Math.max(8, 10 * s), BRASS_DD);
    blockOval(g, kx, ky, Math.max(4, 6 * s), Math.max(4, 6 * s), BRASS);
    blockOval(g, (kx * 2 + fx) / 3, (ky * 2 + fy) / 3, Math.max(4, 7 * s), Math.max(4, 5 * s), BRASS_D);
    blockLine(g, fx, fy, fx, fy + 8 * s, 4, BRASS);
  };
  const head = () => {
    const hx = bx + hdx, hy = by + hdy;
    blockOval(g, hx, hy + 4 * s, 44 * s, 34 * s, CHITIN_D);
    blockOval(g, hx, hy, 40 * s, 30 * s, CHITIN);
    blockOval(g, hx - 8 * s, hy - 10 * s, 22 * s, 12 * s, CHITIN_L);
    const open = b.state === B.ATTACK ? 0.5 + 0.2 * Math.sin(clock * 0.3) : 0.3;
    for (const q of [-1, 1]) {
      const a = legs.facing + q * open;
      const x0 = hx + fc * 26 * s - fs * q * 12 * s, y0 = hy + fs * 16 * s + fc * q * 8 * s + 6 * s;
      const x1 = x0 + Math.cos(a) * 26 * s, y1 = y0 + Math.sin(a) * 16 * s + 10 * s;
      blockLine(g, x0, y0, x1, y1, Math.trunc(Math.max(4, 9 * s)), BRASS_DD);
      blockLine(g, x0, y0, x1, y1, 4, BRASS);
    }
    const ex = hx + fc * 14 * s, ey = hy + fs * 8 * s - 6 * s;
    for (const [dx, dy, r] of [[-14, 0, 5], [-5, -3, 7], [5, -3, 7], [14, 0, 5], [-10, 9, 4], [-3, 7, 4], [3, 7, 4], [10, 9, 4]]) {
      const x = Math.round(ex + dx * s), y = Math.round(ey + dy * s), rr = Math.trunc(Math.max(4, r * s));
      blockOval(g, x, y, rr + 4, rr + 4, INK);
      blockOval(g, x, y, rr, rr, dying ? rgb(90, 60, 70) : rgb(255, 60, 50));
      g.color(255, 230, 220); g.fill(snap(x - Math.trunc(rr / 2)), snap(y - Math.trunc(rr / 2)), 4, 4);
    }
  };
  [0, 1, 2, 3, 4, 5, 6, 7].sort((a, c) => legs.feet[a].y - legs.feet[c].y).forEach(leg);
  if (!headFront) head();
  const arx = Math.trunc(84 * s), ary = Math.trunc(66 * s);
  blockOval(g, abx, aby + 6 * s, arx + 8, ary + 8, CHITIN_D);
  blockOval(g, abx, aby, arx, ary, CHITIN);
  blockOval(g, abx - 14 * s, aby - 16 * s, arx * 0.7, ary * 0.55, CHITIN_L);
  blockOval(g, abx, aby - 4 * s, arx * 0.86, ary * 0.8, CHITIN);
  for (let k = 0; k < 14; k++) {
    const a = k * Math.PI * 2 / 14 + 0.2, x = abx + Math.cos(a) * arx * 0.95, y = aby + Math.sin(a) * ary * 0.95;
    blockLine(g, x, y, x + Math.cos(a) * 12 * s, y + Math.sin(a) * 10 * s - 4 * s, 4, CHITIN_D);
  }
  const cr = Math.trunc(54 * s), cry = Math.trunc(cr * 0.72), ccx = abx, ccy = Math.round(aby - 8 * s);
  blockOval(g, ccx, ccy + 4, cr + 12, cry + 12, BRASS_DD);
  blockOval(g, ccx, ccy, cr + 8, cry + 8, BRASS);
  const open = b.state === B.EXPOSED || (b.state === B.DESCEND && b.t > 50) || (b.state === B.RISE && b.t < 30);
  blockOval(g, ccx, ccy, cr, cry, open ? rgb(40, 20, 40) : FACE);
  for (let k = 0; k < 12; k++) {
    const a = k * Math.PI / 6 - Math.PI / 2, inner = k % 3 === 0 ? 0.62 : 0.74;
    blockLine(g, ccx + Math.cos(a) * cr * 0.86, ccy + Math.sin(a) * cry * 0.86, ccx + Math.cos(a) * cr * inner, ccy + Math.sin(a) * cry * inner, k % 3 === 0 ? 8 : 4, open ? BRASS_D : INK);
  }
  if (open) {
    const beat = Math.trunc(5 * Math.abs(Math.sin(clock * 0.2)));
    blockOval(g, ccx, ccy, (34 + beat) * s, (26 + beat) * s, rgb(...glow, 110));
    blockOval(g, ccx, ccy, 24 * s, 19 * s, b.hit > 0 ? '#fff' : rgb(...glow));
    blockOval(g, ccx - 6 * s, ccy - 6 * s, 8 * s, 6 * s, rgb(255, 250, 230));
    const a = 10 * (1 - B.woundPart(wound)) / 12 * Math.PI * 2 - Math.PI / 2;
    blockLine(g, ccx, ccy, ccx + Math.cos(a) * cr * 0.8, ccy + Math.sin(a) * cry * 0.8, 8, BRASS);
  } else {
    const speed = b.state === B.ATTACK ? 4 : 1, hm = -clock * 0.02 * speed, hh = -clock * 0.0017 * speed;
    blockLine(g, ccx, ccy, ccx + Math.cos(hm) * cr * 0.78, ccy + Math.sin(hm) * cry * 0.78, 4, INK);
    blockLine(g, ccx, ccy, ccx + Math.cos(hh) * cr * 0.5, ccy + Math.sin(hh) * cry * 0.5, 8, INK);
    blockOval(g, ccx, ccy, 7 * s, 6 * s, dying ? rgb(120, 110, 120) : rgb(...glow));
    g.color(255, 255, 255, 120); g.fill(ccx - Math.trunc(cr * 0.6), ccy - Math.trunc(cry * 0.6), 12, 4);
  }
  for (let k = 0; k < Math.trunc(B.woundPart(wound) * 8) + (dying ? 6 : 0); k++) {
    const a = k * 2.3 + 0.7;
    blockLine(g, ccx + Math.cos(a) * cr * 0.15, ccy + Math.sin(a) * cry * 0.15, ccx + Math.cos(a + 0.3) * cr * 0.95, ccy + Math.sin(a + 0.3) * cry * 0.95, 4, INK);
  }
  blockOval(g, bx + Math.trunc(hdx / 3), by + Math.trunc(hdy / 3), 22 * s, 18 * s, CHITIN_D);
  if (headFront) head();
}

/** The Pause as the Puppet Master remembers it: the real creature, standing at (x, y) in the world; `open` as when exposed. */
export function memoryPause(g, camX, camY, x, y, open, clock) {
  const b = { cx: 0, cy: 0, eyeX: x, eyeY: y, lookX: x, lookY: y + 200, age: clock, t: 100, drop: open ? 1 : 0, state: open ? B.EXPOSED : B.ATTACK, hit: 0, winding: false };
  walkLegs(b, {});
  const ex = Math.round(x - camX), ey = Math.round(y - camY - (open ? 20 : 54) + Math.sin(clock * 0.03) * 8);
  blockOval(g, x - camX, y - camY, 120, 52, rgb(10, 0, 20, 90));
  spider(g, b, 0, ex, ey, camX, camY);
}

function gear(g, cx, cy, r, ang, alpha) {
  if (r < 4 || alpha <= 0) return;
  const d = rgb(78, 56, 30, alpha), m = rgb(140, 104, 48, alpha), l = rgb(214, 170, 80, alpha), teeth = Math.max(8, Math.trunc(r / 6));
  for (let k = 0; k < teeth; k++) {
    const a = ang + k * Math.PI * 2 / teeth;
    blockLine(g, cx + Math.cos(a) * r * 0.85, cy + Math.sin(a) * r * 0.85, cx + Math.cos(a) * (r + 8), cy + Math.sin(a) * (r + 8), 12, d);
  }
  blockOval(g, cx, cy, r, r, d);
  blockOval(g, cx, cy, r - 4, r - 4, m);
  blockOval(g, cx - 4, cy - 4, r - 12, r - 12, l);
  for (let k = 0; k < 4; k++) {
    const a = ang + k * Math.PI / 2;
    blockLine(g, cx, cy, cx + Math.cos(a) * r * 0.7, cy + Math.sin(a) * r * 0.7, 8, m);
  }
  blockOval(g, cx, cy, Math.max(4, r / 4), Math.max(4, r / 4), d);
}

/** The sky layer: the creature itself, its pendulums and hands of light, the echo of you, the gears, flashes. */
export function skyTime(g, ws, camX, camY, player) {
  const f = ws.freeze;
  if (!f) return timeFilm(g, ws);
  g.color(150, 140, 200, 40);
  g.fill(0, 0, W, H);
  const b = f.boss;
  if (b && legs?.feet) {
    const wound = ws.clockBack, glow = GLOW[B.phase(wound)], dying = b.state === B.DYING;
    const hang = b.state === B.INTRO ? Math.max(0, 1 - b.t / 160) * 700 : 0;
    const alt = 64 * (1 - 0.65 * b.drop) + hang - (dying ? Math.min(64, b.t * 1.2) : 0);
    const ex = Math.round(b.eyeX - camX), ey = Math.round(b.eyeY - alt + Math.sin(b.age * 0.03) * 8 - camY);
    for (const h of b.hz) {
      if (h[0] !== B.H_PEND || !(h[3] > h[4] && h[3] <= h[4] + h[6])) continue;
      const x = h[7] - camX, y = h[8] - camY, px = ex - Math.cos(legs.facing) * 60, py = ey - Math.sin(legs.facing) * 36;
      blockLine(g, px, py, x, y - 40, 6, rgb(120, 110, 140, 200));
      blockLine(g, px, py, x, y - 40, 4, rgb(240, 236, 255, 230));
      for (let q = -1; q <= 1; q++) blockOval(g, x - Math.sin(h[5]) * q * 20, y + Math.cos(h[5]) * q * 10 - 20, 46, 28, q === 0 ? BRASS : BRASS_D);
      blockOval(g, x, y - 26, 30, 16, rgb(255, 236, 170));
      blockRing(g, x, y - 20, 50, 30, 4, rgb(255, 250, 220, 200));
    }
    if (b.state === B.ATTACK && b.attack === B.A_HANDS && b.t >= 80) {
      const ax = b.cx - camX, ay = b.cy - camY, L = B.ARENA - 20;
      for (let k = 3; k >= 0; k--) {
        const a1 = b.handA - k * 0.035, a2 = b.handB + k * 0.04, c = k === 0 ? rgb(255, 246, 220, 240) : rgb(255, 220, 160, 110 - k * 25);
        blockLine(g, ax, ay, ax + Math.cos(a1) * L, ay + Math.sin(a1) * L, k === 0 ? 18 : 12, c);
        blockLine(g, ax, ay, ax + Math.cos(a2) * L * 0.72, ay + Math.sin(a2) * L * 0.72, k === 0 ? 14 : 10, c);
      }
      blockOval(g, ax, ay, 20, 20, BRASS);
      blockOval(g, ax, ay, 10, 10, FACE);
    }
    for (const h of b.hz) {
      if (h[0] === B.H_ECHO && h[3] >= h[4]) {
        const x = h[1] - camX, y = h[2] - 10 - camY;
        blockOval(g, x, y, 14, 20, rgb(60, 140, 255, 160));
        blockRing(g, x, y, 26, 30, 4, rgb(80, 170, 255, 170));
      } else if (h[0] === B.H_GEAR) {
        const [, x, y, t, warn, ang, r] = h;
        if (t < warn - 40) continue;
        const fall = t < warn ? (1 - t / warn) * 520 : 0;
        gear(g, x - camX, y - fall - camY - 20, Math.trunc(r * 0.8), ang + b.age * 0.05, t > warn + 25 ? Math.max(0, 255 - (t - warn - 25) * 12) : 255);
      }
    }
    // the creature, on its own sheet so it can turn see-through when it hangs over you
    sheet ??= Object.assign(document.createElement('canvas'), { width: W, height: H });
    const sctx = sheet.getContext('2d');
    sctx.clearRect(0, 0, W, H);
    spider(new g.constructor(sctx), b, wound, ex, ey, camX, camY);
    const over = Math.abs(player.x - camX - ex) < 110 && Math.abs(player.y - camY - 20 - ey) < 80;
    g.ctx.globalAlpha = over && b.state !== B.EXPOSED ? 150 / 255 : 1;
    g.ctx.drawImage(sheet, 0, 0);
    g.ctx.globalAlpha = 1;
    if (b.state === B.EXPOSED) {
      const s = b.winding ? 'WINDING...' : 'HOLD E';
      const sx = Math.round(ex - Math.cos(legs.facing) * 46), sy = Math.round(ey - Math.sin(legs.facing) * 28 - 86);
      g.shadowed(s, sx - textWidth(s), sy, 2, rgb(255, 230, 120));
    }
    if (ex < -40 || ex > W + 40 || ey < -40 || ey > H + 40) { // an arrow at the edge, pointing to it
      const a = Math.atan2(ey - H / 2, ex - W / 2);
      const x = Math.max(24, Math.min(W - 24, W / 2 + Math.cos(a) * (W / 2 - 30))), y = Math.max(50, Math.min(H - 24, H / 2 + Math.sin(a) * (H / 2 - 30)));
      for (const side of [-0.5, 0.5]) {
        for (let k = 0; k < 4; k++) blockLine(g, x - Math.cos(a) * k * 6, y - Math.sin(a) * k * 6, x - Math.cos(a + side) * 22, y - Math.sin(a + side) * 22, 4, rgb(...glow, 220));
      }
    }
    if (dying && b.t % 12 === 0 && b.age !== last.age) {
      for (let k = 0; k < 6; k++) {
        const a = Math.random() * Math.PI * 2, sp = 3 + Math.random() * 7;
        debris.push([b.coreX + (Math.random() - 0.5) * 300, b.coreY - 200 - Math.random() * 200, Math.cos(a) * sp, Math.sin(a) * sp, 0, Math.floor(Math.random() * 4)]);
      }
    }
    last.age = b.age;
  }
  debris = debris.filter(q => ++q[4] <= 80);
  const colours = [rgb(200, 236, 246), BRASS, rgb(255, 240, 200), rgb(140, 120, 170)];
  for (const q of debris) {
    q[0] += q[2]; q[1] += q[3]; q[2] *= 0.97; q[3] *= 0.97;
    g.color(colours[q[5]]); g.fill(q[0] - camX, q[1] - camY, q[5] === 1 ? 8 : 4, q[5] === 1 ? 8 : 4);
  }
  if (f.down?.includes(player.id)) { g.color(255, 30, 30, 60); g.fill(0, 0, W, H); }
  if (player.roll?.flash > 0) { g.color(255, 220, 120, Math.min(160, player.roll.flash * 8)); g.fill(0, 0, W, H); }
  if (b?.slow > 0) { g.color(60, 50, 30, 50); g.fill(0, 0, W, H); }
  if (b?.state === B.DYING && b.t > 150) { g.color(255, 255, 255, Math.min(255, (b.t - 150) * 6)); g.fill(0, 0, W, H); }
}

/** The film over the world while a tool runs. */
function timeFilm(g, ws) {
  const belt = ws.belt;
  const words = (s, c) => g.shadowed(s, W / 2 - textWidth(s) / 2, 84, 1, rgb(...c));
  const hash = (k, s) => mod(Math.imul(k * 374761393 + s * 668265263, 1274126177) >>> 8, 100000);
  if (belt.stop > 0) {
    const edge = Math.min(belt.stop, T.STOP_FRAMES - belt.stop), a = edge < 20 ? edge * 4 : 80;
    g.color(150, 180, 220, a); g.fill(0, 0, W, H);
    g.color(230, 245, 255, a + 60);
    for (let k = 0; k < 40; k++) {
      const cx = k % 4 < 2 ? 0 : W, cy = k % 2 === 0 ? 0 : H, r = 20 + hash(k, 77) % 70, an = (hash(k, 79) % 90) * Math.PI / 180;
      g.fill(cx + Math.cos(an) * r * (cx === 0 ? 1 : -1) - 2, cy + Math.sin(an) * r * (cy === 0 ? 1 : -1) - 2, 4, 4);
    }
    words(`TIME STOPPED  ${Math.floor(belt.stop / 50) + 1}`, [220, 240, 255]);
  } else if (belt.fast) {
    g.color(255, 220, 120, 34); g.fill(0, 0, W, H);
    g.color(255, 240, 190, 110);
    for (let k = 0; k < 18; k++) {
      const len = 30 + hash(k, 87) % 60;
      g.fill((ws.clock * 9 + hash(k, 89) % W) % (W + len) - len, hash(k, 85) % H, len, 2);
    }
    words('TIME SPED UP', [255, 236, 170]);
  } else if (belt.slow > 0) {
    g.color(230, 160, 60, 50); g.fill(0, 0, W, H);
    for (let k = 0; k < 14; k++) {
      const x = hash(k, 81) % W, y = Math.floor((ws.clock * 0.6 + hash(k, 83) % H) % (H + 40)) - 20;
      g.color(255, 190, 90, 120); g.fill(x, y, 4, 14);
      g.color(255, 230, 160, 160); g.fill(x, y + 12, 4, 4);
    }
    words(`TIME SLOWED  ${Math.floor(belt.slow / 50) + 1}`, [255, 230, 170]);
  } else if (belt.back) {
    g.color(40, 90, 220, 70); g.fill(0, 0, W, H);
    words('TIME RUNNING BACK', [200, 225, 255]);
  }
}

// ---- the heads-up parts ----

/** The four time tools, as little pictures. */
const icons = [];
export function toolIcon(k) {
  return (icons[k] ??= canvas(18, 18, put => {
    const brass = BRASS;
    if (k === 0) {
      put(8, 1, brass, 2, 2);
      for (let y = 3; y < 17; y++) for (let x = 2; x < 16; x++) { const d = Math.hypot(x + 0.5 - 9, y + 0.5 - 10); if (d <= 7) put(x, y, d > 5.2 ? brass : rgb(214, 240, 255)); }
      put(9, 6, INK, 1, 5); put(9, 10, INK, 4, 1); put(6, 6, '#fff', 1, 3); put(5, 7, '#fff', 3, 1);
    } else if (k === 1) {
      for (let i = 0; i < 6; i++) put(4, 4 + i * 2, i % 2 === 0 ? brass : BRASS_D, 10, 1);
      put(2, 3, rgb(120, 200, 255), 1, 12); put(2, 3, rgb(120, 200, 255), 4, 1); put(1, 13, rgb(120, 200, 255), 3, 1);
    } else if (k === 2) {
      put(3, 1, brass, 12, 2); put(3, 15, brass, 12, 2);
      for (let y = 0; y < 6; y++) { const hw = 5 - Math.floor(y * 4 / 5); put(9 - hw, 3 + y, rgb(200, 230, 240), hw * 2, 1); put(9 - hw, 14 - y, rgb(200, 230, 240), hw * 2, 1); }
      for (let y = 0; y < 3; y++) put(5 + y, 12 + y, rgb(220, 150, 50), 8 - y * 2, 1);
      put(6, 3, rgb(240, 180, 70), 6, 2); put(9, 8, rgb(255, 206, 110), 1, 3);
      put(2, 3, BRASS_D, 1, 12); put(15, 3, BRASS_D, 1, 12);
    } else {
      for (let i = 0; i < 5; i++) put(3 + i * 2, 5, i % 2 === 0 ? brass : BRASS_D, 3, 9);
      for (const [x, y] of [[14, 4], [15, 3], [16, 2], [15, 9], [16, 9], [17, 9], [14, 14], [15, 15], [16, 16]]) put(x, y, rgb(255, 240, 160));
    }
  }));
}

/** The bar at the bottom, in three: an hour of three for each part of its clock still to wind, draining as you do. */
export function threeBar(g, wound) {
  const left = (1 - B.woundPart(wound)) * 3, x = W / 2 - 162;
  g.color(0, 0, 0, 200); g.fill(x, H - 34, 324, 18);
  for (let i = 0; i < 3; i++) {
    const from = Math.round(x + 4 + i * 316 / 3 + 2), wide = Math.round(316 / 3 - 4);
    g.color(60, 40, 50); g.fill(from, H - 30, wide, 10);
    g.color(230, 50, 90); g.fill(from, H - 30, Math.round(wide * Math.max(0, Math.min(1, left - i))), 10);
  }
}

export function hudTime(g, ws) {
  const f = ws.freeze, b = f?.boss, belt = ws.belt;
  if (b) { // the bar across the top: its name, its clock, how far back you have wound it
    const wound = ws.clockBack, hour = 10 * (1 - B.woundPart(wound));
    g.color(16, 10, 22, 220); g.fill(0, 0, W, 40);
    g.color(120, 100, 160); g.fill(0, 40, W, 2);
    g.text('THE PAUSE', 10, 12, 2, FACE);
    const cx = W - 28, cy = 20, R = 17;
    g.color(BRASS); g.oval(cx - R - 2, cy - R - 2, R * 2 + 5, R * 2 + 5);
    g.color(b.winding ? rgb(255, 250, 210) : FACE); g.oval(cx - R, cy - R, R * 2 + 1, R * 2 + 1);
    g.color(INK);
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; g.fill(cx + Math.round(Math.sin(a) * (R - 3)), cy - Math.round(Math.cos(a) * (R - 3)), k % 3 === 0 ? 2 : 1, k % 3 === 0 ? 2 : 1); }
    const ha = hour / 12 * Math.PI * 2, ma = (hour - Math.floor(hour)) * Math.PI * 2;
    g.line(cx, cy, cx + Math.round(Math.sin(ma) * (R - 4)), cy - Math.round(Math.cos(ma) * (R - 4)));
    g.line(cx, cy, cx + Math.round(Math.sin(ha) * (R - 8)), cy - Math.round(Math.cos(ha) * (R - 8)));
    const time = `${Math.floor(hour) || 12}:${String(Math.floor((hour % 1) * 60)).padStart(2, '0')}`;
    threeBar(g, wound); // what is left to wind, at the bottom: it ticks away as you do
    g.text(time, W - 52 - textWidth(time) * 2, 13, 2, rgb(255, 230, 160));
    if (b.cardT > 0) {
      const a = Math.max(0, Math.min(240, b.cardT > 150 ? (b.cardT > 180 ? 0 : (180 - b.cardT) * 8) : b.cardT < 30 ? b.cardT * 8 : 240));
      const big = b.card === 'THE PAUSE', sc = big ? 4 : 2;
      g.color(10, 6, 16, Math.min(200, a)); g.fill(0, H / 2 - (big ? 44 : 28), W, big ? 80 : 50);
      g.shadowed(b.card, (W - textWidth(b.card) * sc) / 2, H / 2 - (big ? 26 : 14), sc, rgb(255, 230, 160, a));
    }
    return;
  }
  if (f) g.label(`TIME HOLDS STILL  ${Math.ceil(f.left / 50)}s`, W / 2, 60, 2, rgb(220, 230, 255));
  if (!belt.owned.some(Boolean)) return;
  const s = 36, gap = 6, x0 = W - 4 * (s + gap) - 8, y0 = H - s - 40;
  g.color(16, 10, 24, 190); g.fill(x0 - 6, y0 - 16, 4 * (s + gap) + 6, s + 30);
  g.text('TIME BELT', x0, y0 - 12, 1, rgb(200, 190, 240));
  for (let k = 0; k < 4; k++) {
    const x = x0 + k * (s + gap);
    const lit = (belt.flash > 0 && belt.lit === k) || (k === 0 && belt.stop > 0) || (k === 2 && belt.slow > 0);
    g.color(lit ? rgb(255, 220, 120) : rgb(70, 60, 90)); g.fill(x - 2, y0 - 2, s + 4, s + 4);
    g.color(24, 18, 34); g.fill(x, y0, s, s);
    if (!belt.owned[k]) { g.text('?', x + s / 2 - 3, y0 + s / 2 - 4, 1, rgb(90, 80, 110)); continue; }
    g.ctx.drawImage(toolIcon(k), x + 4, y0 + 4, s - 8, s - 8);
    const full = k === 0 && belt.stop > 0 ? belt.stop / T.STOP_FRAMES : k === 2 && belt.slow > 0 ? belt.slow / T.SLOW_FRAMES : belt.charge[k];
    g.color(40, 30, 50); g.fill(x, y0 + s + 2, s, 4);
    g.color(full >= 1 ? rgb(120, 230, 140) : rgb(255, 200, 90)); g.fill(x, y0 + s + 2, Math.round(s * Math.min(1, full)), 4);
    g.text(String(k + 1), x + 2, y0 + 2, 1, '#fff');
  }
}

/** Keys 1 to 4 (the belt), SHIFT (roll) and X (the Stillcharm). */
let held = { back: false, fast: false };
export function inputTime({ input, ws, player, commands, busy }) {
  const key = k => !busy && input.held.has(k);
  if (!busy) {
    if (input.pressed.has('1')) commands.push({ type: 'timeTool', k: 0 });
    if (input.pressed.has('3')) commands.push({ type: 'timeTool', k: 2 });
    if (input.pressed.has('shift') && ws.freeze?.boss) commands.push({ type: 'roll' });
    if (input.pressed.has('x') && ws.freeze) commands.push({ type: 'endFreeze' });
  }
  const now = { back: key('2'), fast: key('4') };
  const had = player.holding ?? { back: false, fast: false };
  if (now.back !== held.back || now.fast !== held.fast || ((now.back || now.fast) && (had.back !== now.back || had.fast !== now.fast))) {
    commands.push({ type: 'timeHold', ...now });
    held = now;
  }
}

export const itemPicture = id => picture(id, 'art/items');
