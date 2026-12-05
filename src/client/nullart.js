// How NULL looks (Null.draw and its helpers). Everything is drawn in squares at half size, then doubled.

import { VIEW_W, VIEW_H } from '../sim/space.js';
import * as N from '../sim/null.js';
import { JavaRandom } from '../sim/rng.js';
import { textWidth } from './pixeltext.js';
import { rgb, mod, G as G2 } from './g.js';
import * as City from '../sim/nullcity.js';
import { apart } from './apart.js';

const LW = VIEW_W / 2, LH = VIEW_H / 2;
const { TC, B, C0, R0, CN, RN } = N;

// the view being drawn, in half-size squares
let g = null, camX = 0, camY = 0, clock = 0;
const sx = x => Math.round((x - camX) / 2);
const sy = y => Math.round((y - camY) / 2);
const col = (r, gg, b, a = 255) => g.color(Math.max(0, Math.min(255, r)), Math.max(0, Math.min(255, gg)), Math.max(0, Math.min(255, b)), a);
const f = (x, y, w, h) => g.fill(x, y, w, h);
const idiv = (a, b) => Math.trunc(a / b);
const onScreen = (x, y, m) => x > camX - m && x < camX + VIEW_W + m && y > camY - m && y < camY + VIEW_H + m + 200;

function half(into, cx, cy, tick, draw) {
  g = into;
  camX = cx;
  camY = cy;
  clock = tick;
  g.ctx.save();
  g.ctx.scale(2, 2);
  draw();
  g.ctx.restore();
}

// ---- the Hushed ----

const ELDER = [
  '.k............k.', '.k.k........k.k.', '..kk..lhh...kk..', '....klhhhHHk....', '....lhhhhHHH....', '...lhhhhhhHHH...', '...lhhEHHEhHHH..',
  '..lhhHHHeHHhHH..', '..lhHHEHHHEHHH..', '..lhhHHHeHHHHH..', '...lhhHHHHHHH...', '..bBBBhhhHHBBb..', '.bbBBBBBBBBBBBb.', 'RbBBbBBBBBBbBBBR',
  'RrBBBBBooBBBBBrR', 'R.rBBBosSoBBBr.R', 'R..RBoSSSSoBR..R', '.R.R.oSSSSo.R.R.', '...R..osso..R...', '......LooL......', '.....kL..Lk.....',
  '....L.L..L.L....', '...L..L..L..L...', '...L..k..k..L...', '..L...L..L...L..', '..L...L..L...L..', '.LL..LL..LL..LL.'];
const KIN = ['....lhhH....', '...lhhhHH...', '..lhhEHHHH..', '..lhHHeHHH..', '...lhHHHH...', '..bBBhhBBb..', '.RbBBooBBR..', '.R.BosSoB.R.', '...oSSSSo...', '....osso....', '....L..L....', '...k....k...', '..L......L..', '.LL......LL.'];

function sprite(art, X, Y, body, glow, flip) {
  const h = art.length, w = art[0].length, [r, gg, b] = body;
  const tone = {
    H: [r - 14, gg - 14, b - 8], h: [r + 24, gg + 20, b + 32], B: [r, gg, b], b: [r + 30, gg + 26, b + 40], R: [r + 6, gg + 2, b - 2, 200],
    E: [200 + 55 * glow, 150 + 60 * glow, 80], S: [255, 170 + 50 * glow, 80 + 40 * glow], s: [130 + 60 * glow, 80 + 40 * glow, 46],
    T: [r + 30, gg + 26, b + 30], l: [r + 46, gg + 40, b + 60], e: [100 + 80 * glow, 70 + 40 * glow, 40], r: [r + 20, gg + 14, b + 10, 210],
    o: [90 + 40 * glow, 60 + 30 * glow, 50], k: [60, 54, 70], D: [8, 6, 12], P: [r + 50, gg + 22, b + 80], F: [r - 12, gg - 12, b - 8],
    W: [255, 244, 210], m: [r + 40, gg + 36, b + 50],
  };
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const ch = art[j][flip ? w - 1 - i : i];
      if (ch === '.') continue;
      col(...(tone[ch] ?? [22, 20, 28]));
      f(X + i - (w >> 1), Y + j - h, 1, 1);
    }
  }
}

const tones = new Map(), people = new Map();
function personTone(k) {
  let t = tones.get(k);
  if (!t) {
    const r = new JavaRandom(k * 7919 + 3), v = r.nextInt(14);
    const a = 34 + v + r.nextInt(6);
    tones.set(k, t = [a, 28 + v, 46 + v + r.nextInt(10)]);
  }
  return t;
}
/** Every one of the Hushed is different: hood, eyes, mantle, legs, light. Two walking frames. */
function person(k) {
  let got = people.get(k);
  if (got) return got;
  const r = new JavaRandom(k * 104729 + 11), flip = () => r.next(1) !== 0;
  const W = 18, cx = 9;
  const hoodType = r.nextInt(5), hw = 3 + r.nextInt(3), hoodH = 6 + r.nextInt(4), extra = hoodType === 3 || hoodType === 4 ? 3 : hoodType === 1 ? 2 : 0;
  const bodyH = 2 + r.nextInt(3), mantle = 2 + r.nextInt(4), legLen = 4 + r.nextInt(9), sacR = 1 + r.nextInt(3);
  const staff = new JavaRandom(k * 3 + 77).nextInt(4) === 0;
  const twoSacs = r.nextInt(6) === 0, tendrils = r.nextInt(3) === 0, stoop = flip();
  const eyes = 1 + r.nextInt(5);
  const hs = [0.6, 0.75, 0.9, 1.0, 1.15, 1.35, 1.6, 1.85][new JavaRandom(k * 7 + 99).nextInt(8)];
  const H = extra + hoodH + bodyH + mantle + legLen + 1;
  const frames = [];
  for (let fr = 0; fr < 2; fr++) {
    const gr = Array.from({ length: H }, () => new Array(W).fill('.'));
    const put = (y, x, c) => { if (y >= 0 && y < H && x >= 0 && x < W) gr[y][x] = c; };
    const top = extra;
    for (let rr = 0; rr < hoodH; rr++) {
      const t = (rr + 1) / hoodH;
      let hlf = hoodType === 1 ? Math.round(hw * t) : Math.round(hw * Math.sqrt(Math.max(0, 1 - (1 - t) * (1 - t))));
      if (hoodType === 2 && rr === hoodH - 1) hlf = hw + 2;
      const off = stoop && rr < idiv(hoodH, 2) ? 1 : 0;
      for (let x = cx - hlf + off; x <= cx + hlf + off; x++) put(top + rr, x, x === cx - hlf + off ? 'l' : x <= cx - hlf + 1 + off ? 'h' : 'H');
    }
    if (hoodType === 3) {
      for (let q = 0; q < 3; q++) {
        put(Math.max(0, top - q), Math.max(0, cx - hw + (q >> 1)), 'k');
        put(Math.max(0, top - q), Math.min(W - 1, cx + hw - (q >> 1)), 'k');
      }
    }
    if (hoodType === 4) for (let q = -2; q <= 2; q += 2) for (let u = 0; u < 3 - idiv(Math.abs(q), 2); u++) put(Math.max(0, top - 1 - u), cx + q, 'T');
    if (hoodType === 1) { put(Math.max(0, top - 1), cx, 'h'); put(Math.max(0, top - 2), cx, 'l'); }
    const voidTop = top + idiv(hoodH, 2) - 1;
    for (let rr = voidTop; rr < top + hoodH; rr++) {
      for (let x = cx - hw + 2; x <= cx + hw - 2; x++) if (gr[rr][x] === 'H' && !(rr === voidTop && (x === cx - hw + 2 || x === cx + hw - 2))) gr[rr][x] = 'D';
    }
    for (let rr = top; rr < voidTop; rr++) if (gr[rr][cx] === 'H' && rr % 2 === 0) gr[rr][cx] = 'h';
    for (let rr = top; rr < top + hoodH; rr++) for (let x = W - 1; x > cx; x--) if (gr[rr][x] === 'H') { gr[rr][x] = 'F'; break; }
    const er = new JavaRandom(k * 31 + 5);
    for (let q = 0; q < eyes; q++) {
      const ey = voidTop + 1 + er.nextInt(Math.max(1, top + hoodH - voidTop - 1)), ex = cx - hw + 3 + er.nextInt(Math.max(1, hw * 2 - 5));
      if (ey < top + hoodH && (gr[ey][ex] === 'D' || gr[ey][ex] === 'H')) gr[ey][ex] = q === 0 ? 'E' : er.next(1) !== 0 ? 'E' : 'e';
    }
    const by = top + hoodH;
    for (let rr = 0; rr < bodyH; rr++) for (let x = cx - hw - 1; x <= cx + hw + 1; x++) put(by + rr, x, x <= cx - hw ? 'b' : 'B');
    const gl = new JavaRandom(k * 13 + 1);
    for (let rr = 0; rr < bodyH; rr++) for (let x = cx - hw + 1; x <= cx + hw; x++) if (gl.nextInt(5) === 0) put(by + rr, x, 'P');
    if (gl.next(1) !== 0) for (let x = cx - hw + 1; x <= cx + hw - 1; x += 2) put(by, x, 'm');
    const my = by + bodyH;
    if (my < H) for (let x = cx - hw - 1; x <= cx + hw + 1; x++) if (x >= 0 && x < W && (x + fr) % 2 === 0 && gr[my][x] === '.') gr[my][x] = 'F';
    for (let rr = 0; rr < mantle; rr++) {
      const sp = hw + 1 + idiv(rr, 2);
      if (cx - sp >= 0 && r.nextInt(5) !== 0) put(by + rr, cx - sp, rr % 2 === 0 ? 'R' : 'r');
      if (cx + sp < W && r.nextInt(5) !== 0) put(by + rr, cx + sp, 'R');
    }
    for (let sc = 0; sc < (twoSacs ? 2 : 1); sc++) {
      const sx0 = twoSacs ? cx - 2 + sc * 4 : cx, sy0 = my + sacR;
      for (let dy = -sacR; dy <= sacR; dy++) {
        for (let dx = -sacR; dx <= sacR; dx++) {
          const d = Math.abs(dx) + Math.abs(dy);
          if (d <= sacR) put(sy0 + dy, sx0 + dx, d === sacR ? 'o' : d === sacR - 1 && sacR > 1 ? 's' : 'S');
        }
      }
      put(my - 1, sx0, 'o');
      if (sacR >= 2) put(sy0 - 1, Math.max(0, sx0 - 1), 'W');
    }
    if (tendrils) {
      for (let q = -1; q <= 1; q += 2) {
        for (let rr = 0; rr < 3 + r.nextInt(2); rr++) {
          const yy = my + rr, xx = cx + q * (hw - 1);
          if (yy < H && xx >= 0 && xx < W && gr[yy][xx] === '.') gr[yy][xx] = 'r';
        }
      }
    }
    const ly = my + Math.max(1, sacR), lx = [cx - 2, cx + 2, cx - hw + 1, cx + hw - 1];
    for (let L = 0; L < 4; L++) {
      const dir = lx[L] < cx ? -1 : 1, lift = L % 2 === fr ? 1 : 0;
      for (let rr = 0; rr < legLen - lift; rr++) put(ly + rr, lx[L] + dir * idiv(rr * (L < 2 ? 1 : 2), Math.max(1, idiv(legLen, 2))), rr === idiv(legLen, 2) ? 'k' : 'L');
    }
    for (let x = 0; x < W; x++) {
      const yy = ly + legLen - 1;
      if (yy >= 0 && yy < H && gr[yy][x] === 'L') {
        if (x + 1 < W && gr[yy][x + 1] === '.') gr[yy][x + 1] = 'k';
        gr[yy][x] = 'k';
      }
    }
    if (staff) {
      const s = Math.min(W - 1, cx + hw + 3);
      for (let yy = top + 1; yy < H; yy++) if (gr[yy][s] === '.') gr[yy][s] = 'k';
      put(top, s, 'S');
      put(top - 1, s, 'm');
    }
    const H2 = Math.max(10, Math.round(H * hs));
    frames.push(Array.from({ length: H2 }, (_, i) => gr[i === H2 - 1 ? H - 1 : Math.min(H - 1, Math.trunc(i / hs))].join('')));
  }
  people.set(k, got = frames);
  return got;
}

function hushed(x, y, k, west) {
  const X = sx(x) & ~1, Y = sy(y) & ~1;
  if (X < -30 || X > LW + 30 || Y < -80 || Y > LH + 10) return;
  const glow = 0.5 + 0.5 * Math.sin(clock * 0.045 + k * 1.7);
  const art = k === 0 ? ELDER : person(k)[(idiv(clock, 12) + k) % 2];
  col(255, 170, 80, 10 + 14 * glow); f(X - 6, Y - 9, 12, 9);
  col(0, 0, 0, 90); f(X - 8, Y - 1, 16, 2);
  sprite(art, X, Y, k === 0 ? [60, 56, 76] : personTone(k), glow, west);
}

// ---- Lanternhold ----

function lamp(x, y, k) {
  const X = sx(x) & ~1, Y = sy(y) & ~1;
  if (X < -14 || X > LW + 14 || Y < -40 || Y > LH + 14) return;
  const dead = ((k * 7) & 7) === 0, flick = (idiv(clock, 5) + k * 13) % 37 < 2;
  if (!dead && !flick) { col(255, 170, 80, 18); f(X - 14, Y - 6, 30, 12); col(255, 170, 80, 26); f(X - 8, Y - 36, 18, 14); }
  col(18, 18, 24); f(X, Y - 26, 2, 26); f(X - 2, Y - 2, 6, 2); f(X - 3, Y - 30, 8, 2);
  col(...(dead ? [30, 28, 30] : flick ? [120, 80, 40] : [230, 160, 70])); f(X - 1, Y - 28, 4, 4);
}

function stall(x, y, k) {
  const X = sx(x) & ~1, Y = sy(y) & ~1;
  if (X < -20 || X > LW + 20 || Y < -30 || Y > LH + 10) return;
  const c = [[80, 40, 44], [44, 64, 70], [84, 70, 40], [60, 44, 76]][k % 4];
  col(0, 0, 0, 80); f(X - 12, Y - 1, 24, 3);
  col(40, 30, 26); f(X - 11, Y - 8, 22, 8); col(56, 42, 34); f(X - 11, Y - 8, 22, 1);
  for (let q = 0; q < 5; q++) { col(...[[150, 140, 120], [90, 120, 100], [170, 110, 60], [120, 100, 140]][(q + k) % 4]); f(X - 9 + q * 4, Y - 11, 3, 3); }
  col(20, 18, 20); f(X - 11, Y - 22, 2, 14); f(X + 9, Y - 22, 2, 14);
  for (let q = 0; q < 26; q += 4) { col(...((q / 4) % 2 < 1 ? c : c.map(v => v - 20))); f(X - 13 + q, Y - 25, Math.min(4, 26 - q), 4); }
  col(220, 150, 70); f(X - 1, Y - 21, 3, 3);
}

function block(X0, X1, Yb, ht, depth, tone, sd, roofThings) {
  const w = X1 - X0, roofY = Yb - ht - depth, [r, gg, b] = tone;
  const t = d => col(r + d, gg + d, b + d);
  col(r + 14, gg + 14, b + 16); f(X0, roofY, w, depth);
  for (let y = roofY + 3; y < roofY + depth - 2; y += 6) {
    for (let x = X0 + 3 + (idiv(y - roofY, 6) % 2) * 4; x < X1 - 3; x += 8) {
      const v = mod((x * 3 + y * 7 + sd) >> 2, 4);
      col(r + 8 + v, gg + 8 + v, b + 10 + v); f(x, y, 7, 5);
    }
  }
  col(r + 26, gg + 26, b + 30); f(X0, roofY, w, 2);
  col(r + 4, gg + 4, b + 6); f(X0, roofY + depth - 2, w, 2); f(X0, roofY, 2, depth); f(X1 - 2, roofY, 2, depth);
  if (depth > 8 && w > 10) {
    const rr = new JavaRandom(sd * 31 + w);
    for (let k = 0, n = 1 + idiv(w, 30); k < n; k++) {
      const tx = X0 + 4 + rr.nextInt(Math.max(1, w - 14)), ty = roofY + 3 + rr.nextInt(Math.max(1, depth - 9)), kind = rr.nextInt(4);
      if (kind === 0) {
        col(18, 18, 22); f(tx, ty, 8, 6); col(60, 60, 68); f(tx, ty, 8, 1);
        col(...((idiv(clock, 25) + k + sd) % 9 !== 0 ? [220, 160, 80] : [70, 50, 30])); f(tx + 2, ty + 2, 4, 2);
      } else if (kind === 1) {
        col(50, 50, 58); f(tx, ty, 6, 5); col(30, 30, 36);
        for (let q = 0; q < 6; q += 2) f(tx + q, ty + 1, 1, 3);
        col(120, 200, 190); f(tx + 5, ty, 1, 1);
      } else if (kind === 2) {
        col(70, 70, 80); f(tx + 2, ty - 10, 1, 12); f(tx, ty - 6, 5, 1);
        if ((idiv(clock, 30) + sd + k) % 2 === 0) { col(230, 60, 50); f(tx + 1, ty - 12, 3, 2); col(230, 60, 50, 40); f(tx - 2, ty - 15, 9, 8); }
      } else {
        col(36, 36, 42); f(tx, ty, 4, 4); col(200, 170, 110); f(tx + 1, ty - 2, 2, 2); col(255, 200, 120, 30); f(tx - 3, ty - 5, 10, 10);
      }
    }
  }
  if (roofThings && ((sd >> 3) & 3) === 0) { col(20, 20, 26); f(X0 + idiv(w, 3), roofY + idiv(depth, 3), 6, 6); col(46, 46, 54); f(X0 + idiv(w, 3), roofY + idiv(depth, 3), 6, 1); }
  if (roofThings && ((sd >> 5) & 3) === 1) {
    col(60, 54, 50); f(X0 + w - 12, roofY + 2, 8, 6); col(90, 70, 50);
    for (let q = 0; q < 8; q += 2) f(X0 + w - 12 + q, roofY + 8, 1, 3);
  }
  t(0); f(X0, Yb - ht, w, ht);
  col(r + 12, gg + 12, b + 14); f(X0, Yb - ht, 2, ht);
  col(10, 10, 14); f(X1 - 2, Yb - ht, 2, ht);
  const floorH = 10 + (sd >> 10) % 6;
  let winW = 3 + (sd >> 7) % 3;
  const gap = winW + 3 + (sd >> 12) % 4;
  if (w < winW + 8) winW = Math.max(2, w - 6);
  for (let y = Yb - ht + 2; y < Yb; y += 3) {
    for (let x = X0 + 2 + mod(idiv(y, 3), 2) * 3; x < X1 - 2; x += 6) {
      const v = mod((x * 7 + y * 5 + sd) >> 1, 7);
      if (v < 2) { t(5); f(x, y, 5, 1); } else if (v === 6) { t(-5); f(x, y, 5, 1); }
    }
  }
  t(-10);
  for (let y = Yb - ht + floorH; y < Yb - 16; y += floorH) f(X0 + 2, y - 1, w - 4, 1);
  for (let y = Yb - ht + 3, row = 0; y < Yb - 14; y += floorH, row++) {
    const first = w < winW + gap + 6 ? X0 + idiv(w - winW, 2) : X0 + 4;
    for (let x = first, c = 0; x <= Math.max(X0 + idiv(w - winW, 2), X1 - winW - 2); x += gap, c++) {
      const cell = row * 97 + c * 13 + sd;
      const hh = Math.floor((cell * 2654435761) / 4096) % 32;
      const period = 400 + (hh * 53) % 900, phase = Math.floor((cell * 40503) / 16) % (period * 4);
      const lit = hh < 15 && idiv(clock + phase, period) % 4 !== 0;
      const tv = !lit && hh === 15 && idiv(clock + phase, 9) % 4 !== 0;
      col(r + 16, gg + 16, b + 20); f(x - 1, y + floorH - 5, winW + 2, 1);
      col(...(lit ? (hh % 3 === 0 ? [210, 150, 70] : hh % 3 === 1 ? [170, 110, 90] : [190, 170, 120]) : tv ? [46, 58, 92] : [10 + hh % 4 * 2, 10 + hh % 4 * 2, 16 + hh % 3 * 3]));
      f(x, y, winW, floorH - 5);
      if (lit && winW >= 4) { col(120, 70, 50); f(x, y, 1, floorH - 5); f(x + winW - 1, y, 1, floorH - 5); }
      if (!lit && !tv && winW >= 3) { col(28, 28, 34); f(x + (winW >> 1), y, 1, floorH - 5); }
      if (lit) { col(255, 200, 110, 22); f(x - 3, y - 2, winW + 6, floorH); }
      if (hh === 9) { col(40, 40, 46); f(x - 1, y + floorH - 5, winW + 2, 2); }
    }
  }
  if (((sd >> 11) & 1) === 0) { col(44, 44, 50); f(X1 - 5, Yb - ht + 4, 2, ht - 4); }
}

/** How big a building stands (in half pixels). Every eleventh is one of the great towers. */
function sizeOf(b) {
  const F = Math.trunc((b[3] - b[1] + 1) * TC / 2);
  const ht = Math.min(250, Math.trunc((F * (0.8 + 0.7 * (b[4] - 100) / 130) + 18) * (b[5] % 11 === 0 ? 1.6 : 1)));
  return { ht, depth: Math.max(12, Math.trunc(F * 0.4)) };
}

// each building is drawn once into its own picture, and again now and then for its windows
const baked = new Map();
let baking = false;
function drawHouse(G, b, i, thin) {
  const X0 = sx(N.TOWN_X + b[0] * TC), X1 = sx(N.TOWN_X + (b[2] + 1) * TC), Yb = sy(G.townY + (b[3] + 1) * TC);
  const { ht, depth } = sizeOf(b);
  const wide = X1 - X0 + 40, high = ht + depth + Math.min((X1 - X0) >> 1, 60) * 2 + 40;
  if (X1 < -20 || X0 > LW + 20 || Yb < -20 || Yb - high > LH) return;
  const key = `${G.townY} ${i}`, now = Math.floor((clock + i * 13) / 45);
  let kept = baked.get(key);
  if (!kept || kept.now !== now) {
    if (!kept) {
      kept = { canvas: Object.assign(document.createElement('canvas'), { width: wide, height: high + 6 }) };
      baked.set(key, kept);
      if (baked.size > 120) baked.delete(baked.keys().next().value);
    }
    kept.now = now;
    const real = g, was = [camX, camY];
    g = new G2(kept.canvas.getContext('2d'));
    g.ctx.clearRect(0, 0, wide, high + 6);
    camX = N.TOWN_X + b[0] * TC - 40;
    camY = G.townY + (b[3] + 1) * TC - high * 2;
    baking = true;
    house(G, b);
    baking = false;
    g = real;
    [camX, camY] = was;
  }
  g.ctx.imageSmoothingEnabled = false;
  g.ctx.globalAlpha = thin ? 0.34 : 1;
  g.ctx.drawImage(kept.canvas, X0 - 20, Yb - high);
  g.ctx.globalAlpha = 1;
}

/** Is the one looking behind this building (so that it must be seen through)? */
function hides(G, b, viewer) {
  const x0 = N.TOWN_X + b[0] * TC, x1 = N.TOWN_X + (b[2] + 1) * TC, foot = G.townY + (b[3] + 1) * TC;
  const { ht, depth } = sizeOf(b);
  return viewer.y < foot - TC && viewer.y + 20 > foot - (ht + depth) * 2 - 40 && viewer.x > x0 - 40 && viewer.x < x1 + 40;
}

function house(G, b) {
  const X0 = sx(N.TOWN_X + b[0] * TC), X1 = sx(N.TOWN_X + (b[2] + 1) * TC), Yb = sy(G.townY + (b[3] + 1) * TC);
  const F = Math.trunc((b[3] - b[1] + 1) * TC / 2), sd = b[5];
  const { ht, depth } = sizeOf(b);
  if (!baking && (X1 < -4 || X0 > LW + 4 || Yb < -10 || Yb - ht - depth * 2 - 60 > LH)) return;
  const w = X1 - X0, style = b[2] - b[0] < 3 && (sd >> 13) % 7 === 4 ? 1 : (sd >> 13) % 7;
  const tone = [[30, 28, 36], [26, 30, 36], [34, 28, 32], [28, 28, 40], [32, 32, 34], [36, 30, 28], [24, 28, 30]][sd % 7];
  const [r, gg, bb] = tone;
  if (style === 1) {
    const hl = idiv(ht * 2, 5), tw = idiv(w * 3, 5), tx = X0 + idiv(w - tw, 2);
    block(X0, X1, Yb, hl, depth, tone, sd, true);
    block(tx, tx + tw, Yb - hl - idiv(depth, 3), ht - hl, depth >> 1, tone, sd + 7, false);
  } else if (style === 2) {
    block(X0, X1, Yb, ht, depth, tone, sd, false);
    const top = Yb - ht - depth, most = Math.min(w >> 1, Math.max(4, idiv(F, 5)));
    for (let st = 0; st < most; st += 2) { col(r + 10, gg + 10, bb + 14); f(X0 + st, top - st * 2, w - st * 2, 4); }
    const tip = top - most * 2;
    col(60, 56, 70); f(X0 + (w >> 1) - 1, tip - 10, 2, 10);
    for (let st = 6; st < most; st += 8) { col(...((idiv(clock, 35) + st + sd) % 4 !== 0 ? [220, 150, 80] : [60, 40, 30])); f(X0 + (w >> 1) - 1, top - st * 2 + 1, 2, 2); }
    if ((idiv(clock, 30) + sd) % 2 === 0) { col(230, 60, 50); f(X0 + (w >> 1) - 1, tip - 12, 2, 2); }
  } else if (style === 3) {
    block(X0, X1, Yb, ht, depth, tone, sd, false);
    const top = Yb - ht - (depth >> 1);
    for (let st = 0; st < 6; st++) {
      const dw = Math.trunc(w * Math.cos(st * 0.25)), bh = Math.max(2, Math.min(idiv(w, 10), idiv(F, 14))), by = top - (st + 1) * bh;
      col(r + 16 + st * 3, gg + 14 + st * 3, bb + 22 + st * 3); f(X0 + idiv(w - dw, 2), by, dw, bh);
      col(r + 6, gg + 6, bb + 10); f(X0 + idiv(w - dw, 2), by + bh - 1, dw, 1);
      if (st % 2 === 0) {
        for (let q = X0 + idiv(w - dw, 2) + 3; q < X0 + idiv(w + dw, 2) - 3; q += 7) {
          col(...((idiv(clock, 45) + q + st + sd) % 5 !== 0 ? [200, 140, 80] : [40, 30, 30])); f(q, by + 1, 2, Math.max(1, bh - 2));
        }
      }
    }
  } else if (style === 4) {
    const hl = idiv(ht, 3), tw = idiv(w * 2, 5);
    block(X0, X1, Yb, hl, depth, tone, sd, true);
    block(X0, X0 + tw, Yb - hl - (depth >> 2), ht - hl, depth >> 1, tone, sd + 3, false);
    block(X1 - tw, X1, Yb - hl - (depth >> 2), ht - hl - idiv(ht, 6), depth >> 1, tone, sd + 5, false);
    col(r - 6, gg - 6, bb - 6); f(X0 + tw, Yb - hl - (depth >> 2) - idiv(ht - hl, 2), w - tw * 2, 6);
  } else if (style === 5) {
    block(X0, X1, Yb, ht, depth, tone, sd, false);
    const top = Yb - ht - depth, n = Math.max(2, idiv(w, 14));
    for (let t = 0; t < n; t++) {
      for (let st = 0; st < 10; st += 2) { col(r + 14 + st, gg + 14 + st, bb + 18 + st); f(X0 + idiv(t * w, n), top - st, Math.max(1, idiv(idiv(w, n) * (10 - st), 10)), 2); }
      col(...((idiv(clock, 50) + t + sd) % 4 !== 0 ? [200, 170, 110] : [40, 36, 30])); f(X0 + idiv(t * w, n) + 1, top - 2, Math.max(1, idiv(idiv(w, n), 3)), 2);
    }
  } else if (style === 6) {
    const nw = Math.max(10, w >> 1), nx = X0 + idiv(w - nw, 2);
    block(X0, X1, Yb, idiv(ht, 5), depth, tone, sd, true);
    block(nx, nx + nw, Yb - idiv(ht, 5) - idiv(depth, 3), idiv(ht * 4, 5), depth >> 1, tone, sd + 9, false);
    const top = Yb - idiv(ht, 5) - idiv(depth, 3) - idiv(ht * 4, 5) - (depth >> 1);
    for (let q = 0; q < nw; q += 4) { col(...((idiv(clock, 40) + q) % 5 !== 0 ? [190, 80, 70] : [60, 30, 30])); f(nx + q, top - 3, 2, 2); }
  } else block(X0, X1, Yb, ht, depth, tone, sd, true);
  if ((sd & 7) < 3) { // a shop sign
    const at = (sd & 1) === 0 ? X0 - 3 : X1 - 2, sh = 30 + (sd >> 4) % 30, top = Yb - 20 - sh;
    const c = [[140, 40, 46], [150, 100, 40], [50, 110, 110]][sd % 3];
    const flick = (idiv(clock, 7) + sd) % 41 < 2;
    col(16, 14, 18); f(at - 1, top - 1, 7, sh + 2);
    col(...(flick ? c.map(v => idiv(v, 3)) : c)); f(at, top, 5, sh);
    col(230, 210, 170);
    for (let q = 3; q < sh - 3; q += 6) { f(at + 1 + ((sd >> (q % 16)) & 1), top + q, 2, 1); f(at + 2, top + q + 1, 1, 2); }
    if (!flick) { col(...c, 30); f(at - 5, top - 2, 15, sh + 4); }
  }
  col(8, 8, 10); f(X0 + (w >> 1) - 3, Yb - 12, 6, 12);
  if (((sd >> 8) & 1) === 0) {
    const aw = [[90, 40, 40], [40, 70, 70], [90, 70, 40]][(sd >> 9) % 3];
    for (let q = 0; q < w; q += 4) { col(...((q / 4) % 2 === 0 ? aw : aw.map(v => v >> 1))); f(X0 + q, Yb - 20, Math.min(4, w - q), 4); }
    col(200, 140, 70); f(X0 + 3, Yb - 14, 5, 5); col(255, 190, 110, 30); f(X0, Yb - 18, w, 18);
  }
}

function lot(G, lt) {
  const X0 = sx(N.TOWN_X + lt[0] * TC), Y0 = sy(G.townY + lt[1] * TC), X1 = sx(N.TOWN_X + (lt[2] + 1) * TC), Y1 = sy(G.townY + (lt[3] + 1) * TC);
  const w = X1 - X0, h = Y1 - Y0, cx = idiv(X0 + X1, 2), cy = idiv(Y0 + Y1, 2), lx = lt[0] + C0, ly = lt[1] + R0;
  const r = new JavaRandom(lx * 31 + ly);
  if (lt[4] === 0) {
    for (let k = 0, n = 3 + idiv(w * h, 1200); k < n; k++) {
      const tx = X0 + 6 + r.nextInt(Math.max(1, w - 12)), ty = Y0 + 10 + r.nextInt(Math.max(1, h - 12)), th = 14 + r.nextInt(14);
      col(0, 0, 0, 70); f(tx - 5, ty - 1, 12, 3);
      col(20, 18, 24); f(tx, ty - th, 3, th);
      for (let b = 0; b < 4; b++) {
        const by = ty - th + b * 4, dir = b % 2 === 0 ? -1 : 1, bl = 4 + r.nextInt(6);
        for (let q = 0; q < bl; q += 2) f(tx + 1 + dir * q, by - (q >> 1), 2, 2);
      }
    }
    col(40, 36, 34); f(cx - 10, cy + 6, 20, 3); col(28, 24, 22); f(cx - 9, cy + 9, 2, 3); f(cx + 7, cy + 9, 2, 3);
    lamp(N.TOWN_X + (lt[0] + 1) * TC, G.townY + (lt[1] + lt[3] + 1) * TC / 2, lx);
  } else if (lt[4] === 1) {
    for (let k = 0, n = Math.max(2, idiv(w, 22)); k < n; k++) {
      const at = X0 + 4 + idiv(k * (w - 8), Math.max(1, n - 1)) - 8, y = cy + (k % 2) * 14 - 6;
      const aw = [[90, 40, 40], [40, 70, 70], [90, 70, 40], [70, 50, 90]][(k + lx) % 4];
      col(30, 26, 24); f(at, y, 16, 8);
      for (let q = 0; q < 16; q += 4) { col(...((q / 4) % 2 === 0 ? aw : aw.map(v => v >> 1))); f(at + q, y - 5, 4, 4); }
      col(200, 150, 80); f(at + 3, y + 2, 2, 2); f(at + 9, y + 2, 3, 2); col(255, 190, 110, 28); f(at - 4, y - 8, 24, 20);
    }
    for (let q = X0 + 2; q < X1 - 2; q += 6) {
      const yy = Y0 + 8 + Math.trunc(Math.abs(Math.sin((q - X0) * 0.05)) * 6);
      col(...((idiv(clock, 30) + q) % 6 !== 0 ? [230, 170, 90] : [70, 50, 30])); f(q, yy, 2, 2);
    }
  } else if (lt[4] === 2) {
    const ww = 17, wh = 12;
    col(60, 58, 66); f(cx - ww, cy - wh, ww * 2, wh * 2); col(84, 80, 92); f(cx - ww, cy - wh, ww * 2, 2);
    col(10, 10, 20); f(cx - ww + 4, cy - wh + 4, ww * 2 - 8, wh * 2 - 8);
    col(90, 70, 160, 60 + 40 * Math.sin(clock * 0.05)); f(cx - ww + 6, cy - 2 + idiv(clock, 20) % 3, ww * 2 - 12, 2);
    col(40, 38, 46); f(cx - ww + 2, cy - wh - 18, 2, 18); f(cx + ww - 4, cy - wh - 18, 2, 18); f(cx - ww + 2, cy - wh - 20, ww * 2 - 4, 3);
    col(230, 170, 90); f(cx - 1, cy - wh - 16, 3, 4); col(255, 190, 110, 30); f(cx - 10, cy - wh - 22, 20, 16);
  } else {
    for (let yy = Y0 + 8; yy < Y1 - 4; yy += 10) {
      for (let xx = X0 + 6; xx < X1 - 4; xx += 10) {
        col(54, 52, 60); f(xx, yy - 6, 4, 7); col(70, 68, 78); f(xx - 1, yy - 7, 6, 2);
        if (mod((xx * 7 + yy * 3) >> 2, 3) !== 0) { col(230, 170, 90); f(xx + 1, yy - 4, 2, 2); col(255, 190, 110, 24); f(xx - 3, yy - 8, 10, 10); }
      }
    }
  }
}

function strings(G, b) {
  const X0 = sx(N.TOWN_X + (b[2] + 1) * TC), X1 = sx(N.TOWN_X + (b[2] + 2) * TC), Yb = sy(G.townY + (b[3] + 1) * TC), h = Math.trunc((40 + (b[5] >> 4) % 60) / 2);
  if (X1 < 0 || X0 > LW || Yb < 0 || Yb - h > LH + 20) return;
  const lanterns = (b[5] & 1) === 0;
  for (let x = X0; x <= X1; x += 2) {
    const sag = Math.trunc(Math.sin((x - X0) / Math.max(1, X1 - X0) * Math.PI) * 4);
    col(20, 20, 24); f(x, Yb - h + sag, 2, 1);
    if (lanterns && (x - X0) % 6 === 4) {
      const on = mod(idiv(clock, 30) + x, 9) !== 0;
      col(...(on ? [170, 60, 50] : [60, 30, 30])); f(x - 1, Yb - h + sag + 1, 3, 4);
      if (on) { col(255, 120, 80, 30); f(x - 3, Yb - h + sag - 1, 7, 8); }
    }
    if (!lanterns && (x - X0) % 8 === 2) { col(...[[70, 60, 80], [80, 70, 60], [50, 60, 70]][mod(idiv(x, 8), 3)]); f(x, Yb - h + sag + 1, 4, 5 + mod(x, 3)); }
  }
}

function spire(G) {
  const X = sx(G.spire[0]) & ~1, Y = sy(G.spire[1]) & ~1, hgt = 500, wd = 60;
  if (X < -80 || X > LW + 80 || Y < -40 || Y > LH + hgt) return;
  col(0, 0, 0, 100); f(X - wd, Y - 2, wd * 2, 5);
  for (let st = 0; st < 6; st++) {
    const sw = wd - st * idiv(wd, 7), sh = idiv(hgt, 6), y0 = Y - (st + 1) * sh;
    col(20 + st * 3, 20 + st * 3, 28 + st * 4); f(X - (sw >> 1), y0, sw, sh);
    col(42 + st * 3, 42 + st * 3, 56 + st * 4); f(X - (sw >> 1), y0, 2, sh); f(X - (sw >> 1), y0, sw, 1);
    col(12, 12, 16); f(X + (sw >> 1) - 2, y0, 2, sh);
    if (st > 0) { col(...((idiv(clock, 50) + st) % 5 !== 0 ? [190, 130, 60] : [14, 14, 18])); f(X - 1, y0 + idiv(sh, 3), 3, idiv(sh, 3)); }
  }
  const ry = Y - idiv(hgt, 6) + 4;
  for (let q = 0; q < 9; q++) { col(...(q === 4 ? [220, 150, 70] : q % 2 === 0 ? [110, 60, 60] : [70, 60, 100])); f(X + (q % 3 - 1) * 3 - 1, ry + (idiv(q, 3) - 1) * 3, 3, 3); }
  col(8, 8, 10); f(X - 4, Y - 14, 8, 14);
  const bob = idiv(clock, 30) % 2;
  col(255, 180, 90, 30); f(X - 12, Y - hgt - 22, 24, 22);
  col(220, 150, 70); f(X - 3, Y - hgt - 12 + bob, 6, 6); col(255, 220, 160); f(X - 1, Y - hgt - 10 + bob, 2, 2);
  col(30, 30, 38); f(X - 1, Y - hgt - 20, 2, 8);
  hushed(G.spire[0], G.spire[1] + 64, 0, false);
}

function kin(G, ws) {
  ws.kin.forEach((c, k) => apart(`kin ${k}`, () => {
    const home = ws.kinHome[k];
    const x = home ? G.spire[0] - 140 + k * 90 : c.x, y = home ? G.spire[1] + 140 : c.y;
    const X = sx(x) & ~1, Y = sy(y) & ~1;
    if (X < -40 || X > LW + 40 || Y < -40 || Y > LH + 40) return;
    const glow = 0.5 + 0.5 * Math.sin(clock * (home ? 0.05 : 0.06) + k);
    if (!home) { col(255, 180, 90, 14 + 16 * glow); f(X - 9, Y - 14, 18, 15); }
    sprite(KIN, X, Y, [66, 62, 80], glow, home ? k % 2 === 0 : (idiv(clock, 60) + k) % 2 === 0);
  }));
}

function streets(G) {
  const w = TC >> 1;
  const x0 = Math.max(0, Math.floor((camX - N.TOWN_X) / TC) - 1), x1 = Math.min(CN - 1, Math.floor((camX + VIEW_W - N.TOWN_X) / TC) + 1);
  const y0 = Math.max(0, Math.floor((camY - G.townY) / TC) - 1), y1 = Math.min(RN - 1, Math.floor((camY + VIEW_H - G.townY) / TC) + 1);
  const canal = (lx, ly) => lx >= 0 && ly >= 0 && lx < CN && ly < RN && G.plan[ly * CN + lx] === 2;
  const bridge = (lx, ly) => lx >= 0 && ly >= 0 && lx < CN && ly < RN && G.wet[ly * CN + lx] && G.plan[ly * CN + lx] === 1;
  for (let ly = y0; ly <= y1; ly++) {
    for (let lx = x0; lx <= x1; lx++) {
      const X = sx(N.TOWN_X + lx * TC), Y = sy(G.townY + ly * TC), i = ly * CN + lx;
      const cx = lx + C0, cy = ly + R0, hash = (Math.imul(cx, 92821) ^ Math.imul(cy, 68917)) >>> 3, st = N.isStreet(G, lx, ly);
      const fr = G.fr[i];
      if (fr < 1 && !canal(lx, ly)) { // the edge of the city: scattered flagstones, rubble, stubs of wall
        for (let q = 0; q < 4; q++) {
          if (((hash >>> (q * 5)) & 1023) >= (st ? 300 + 700 * fr : 500 * fr * fr)) continue;
          const qx = X + (q % 2) * (w >> 1), qy = Y + idiv(q, 2) * (w >> 1), v = ((hash >>> (q * 3)) & 7) - 3, base = st ? 48 : 40;
          col(base + v, base + v, base + v + 8); f(qx, qy, (w >> 1) - 1, (w >> 1) - 1);
          col(base + v + 10, base + v + 10, base + v + 18); f(qx, qy, (w >> 1) - 1, 1);
        }
        if (!st && hash % 7 === 0) { col(44, 42, 50); f(X + (hash >>> 4) % Math.max(1, w - 6), Y + (w >> 1), 4, 3); f(X + (hash >>> 6) % Math.max(1, w - 4), Y + w - 5, 3, 2); }
        if (!st && fr > 0.4 && hash % 23 === 0) { const wl = 6 + hash % 10; col(46, 44, 54); f(X + 2, Y + w - 8 - wl, 5, wl + 4); col(62, 60, 70); f(X + 2, Y + w - 8 - wl, 5, 1); }
        continue;
      }
      if (!st) {
        if (canal(lx, ly)) {
          col(8, 8, 16); f(X, Y, w, w);
          for (let q = 0; q < 3; q++) { col(40, 34, 70); f(X + (hash >>> (q * 4)) % Math.max(1, w - 6), Y + 3 + idiv(q * w, 3) + Math.trunc(Math.sin(clock * 0.04 + cx + q) * 2), 6, 1); }
          if (hash % 7 === 0) { col(140, 100, 60, 90); f(X + (w >> 1), Y + 2 + (idiv(clock, 10) + hash) % 4, 2, w - 6); }
          col(70, 66, 80);
          if (!canal(lx, ly - 1) && !bridge(lx, ly - 1)) f(X, Y, w, 2);
          if (!canal(lx, ly + 1) && !bridge(lx, ly + 1)) f(X, Y + w - 2, w, 2);
          continue;
        }
        const at = G.lotAt[i];
        if (at === 1) {
          col(22, 26, 24); f(X, Y, w, w);
          for (let q = 0; q < 6; q++) { col(30 + q, 36 + q, 32); f(X + (hash >>> q) % (w - 2), Y + (hash >>> (q + 5)) % (w - 2), 2, 2); }
        } else if (at >= 2) {
          const base = at === 4 ? 34 : 44;
          for (let q = 0; q < 4; q++) {
            const qx = X + (q % 2) * (w >> 1), qy = Y + idiv(q, 2) * (w >> 1), v = ((hash >>> (q * 3)) & 7) - 3;
            col(base + v, base + v - 2, base + v + 4); f(qx, qy, w >> 1, w >> 1);
            col(16, 14, 20); f(qx + (w >> 1) - 1, qy, 1, w >> 1); f(qx, qy + (w >> 1) - 1, w >> 1, 1);
          }
        } else {
          col(26, 26, 30); f(X, Y, w, w); col(34, 34, 40);
          for (let q = 0; q < w; q += 6) f(X + (idiv(q, 6) % 2) * 3, Y + q, w, 1);
          if (hash % 5 === 0) { col(50, 40, 32); f(X + 4, Y + 4, 6, 5); }
        }
        continue;
      }
      const wide = Math.abs(lx - N.MIDC) <= 1 || Math.abs(ly - N.MIDR) <= 1 || (Math.abs(lx - N.MIDC) <= 4 && Math.abs(ly - N.MIDR) <= 3);
      const base = wide ? 58 : 50;
      for (let q = 0; q < 4; q++) {
        const qx = X + (q % 2) * (w >> 1), qy = Y + idiv(q, 2) * (w >> 1), v = ((hash >>> (q * 3)) & 7) - 3;
        col(base + v, base + v, base + v + 9); f(qx, qy, w >> 1, w >> 1);
        col(base + v + 10, base + v + 10, base + v + 20); f(qx, qy, w >> 1, 1);
        col(14, 14, 20); f(qx + (w >> 1) - 1, qy, 1, w >> 1); f(qx, qy + (w >> 1) - 1, w >> 1, 1);
      }
      if (bridge(lx, ly)) {
        col(56, 44, 36); f(X, Y, w, w); col(40, 30, 26);
        for (let q = 0; q < w; q += 4) f(X, Y + q, w, 1);
        col(90, 80, 90);
        if (!N.isStreet(G, lx - 1, ly) || canal(lx - 1, ly)) f(X, Y, 2, w);
        if (!N.isStreet(G, lx + 1, ly) || canal(lx + 1, ly)) f(X + w - 2, Y, 2, w);
        continue;
      }
      col(110, 104, 120);
      if (!N.isStreet(G, lx, ly - 1)) f(X, Y, w, 2);
      if (!N.isStreet(G, lx, ly + 1)) f(X, Y + w - 2, w, 2);
      if (!N.isStreet(G, lx - 1, ly)) f(X, Y, 2, w);
      if (!N.isStreet(G, lx + 1, ly)) f(X + w - 2, Y, 2, w);
      if (hash % 9 === 0) { col(36, 42, 62); f(X + (w >> 2), Y + (w >> 1), w >> 1, w >> 2); col(110, 80, 60); f(X + (w >> 2) + 2, Y + (w >> 1) + 1, 2, 1); }
      if (hash % 11 === 0) { col(52, 50, 60); f(X + 2 + hash % 9, Y + w - 6, 3, 2); f(X + 7 + hash % 7, Y + w - 4, 2, 2); }
      if (hash % 19 === 0) { col(60, 40, 30); f(X + 3, Y + 3, 5, 4); col(80, 56, 40); f(X + 3, Y + 3, 5, 1); }
    }
  }
}

function town(G, ws, viewer) {
  if (N.TOWN_X > camX + VIEW_W + 300 || N.TOWN_X + N.TOWN_W < camX - 300 || G.townY > camY + VIEW_H + 1100 || G.townY + N.TOWN_H < camY - 300) { kin(G, ws); return; }
  streets(G);
  const order = [];
  for (const [i, b] of G.buildings.entries()) {
    const x0 = N.TOWN_X + b[0] * TC, y1 = G.townY + (b[3] + 1) * TC;
    if (x0 > camX + VIEW_W + 100 || N.TOWN_X + (b[2] + 2) * TC < camX - 100 || y1 < camY - 100 || G.townY + b[1] * TC > camY + VIEW_H + 1100) continue;
    order.push([y1, () => apart(`house ${i}`, () => drawHouse(G, b, i, viewer && hides(G, b, viewer)))]);
    if ((b[5] & 3) !== 0 && N.isStreet(G, b[2] + 1, b[3])) order.push([y1 - 2, () => apart(`washing ${i}`, () => strings(G, b))]);
  }
  for (let k = 1; k < N.FOLK; k++) {
    const p = N.folkAt(G, k, clock);
    if (onScreen(p.x, p.y, 40)) order.push([p.y, () => apart(`hushed ${k}`, () => hushed(p.x, p.y, k + 1, p.west))]);
  }
  const midY = G.townY + (N.MIDR) * TC, midX = N.TOWN_X + N.MIDC * TC;
  for (let k = -9; k <= 9; k++) {
    if (k === 0) continue;
    const along = [G.spire[0] + k * 130, midY + TC * 1.4], down = [midX - 2 * TC + 30, midY + k * 2 * TC + TC / 2];
    for (const [[x, y], id] of [[along, k], [down, 100 + k]]) {
      if (N.inTown(G, x, y, -40) && N.isStreet(G, ...N.cellOf(G, x, y))) order.push([y, () => apart(`street lamp ${id}`, () => lamp(x, y, id))]);
    }
  }
  for (let k = 0; k < 24; k++) {
    const x = G.spire[0] + (idiv(k, 2) - 6) * 190 + (k % 2) * 60, y = k % 2 === 0 ? midY - TC + 6 : midY + 2 * TC - 4;
    if (Math.abs(x - G.spire[0]) > 240) order.push([y, () => apart(`stall ${k}`, () => stall(x, y, k))]);
  }
  order.push([G.spire[1], () => apart('the spire', () => spire(G))]);
  order.push(...cityThings(ws, G));
  for (const lt of G.lots) {
    const x = N.TOWN_X + (lt[0] + lt[2] + 1) * TC / 2, y = G.townY + (lt[1] + lt[3] + 1) * TC / 2;
    if (onScreen(x, y, 500)) order.push([y, () => apart(`lot ${x},${y}`, () => lot(G, lt))]);
  }
  order.sort((a, b) => a[0] - b[0]).forEach(o => o[1]());
  kin(G, ws);
  for (let k = 0; k < 40; k++) { // fog in the streets
    const x = N.TOWN_X + ((k * 337 + clock * 0.22 * (1 + k % 3)) % (N.TOWN_W + 400)) - 200, y = G.townY + (k * 211) % N.TOWN_H;
    const X = sx(x), Y = sy(y), fw = (140 + (k % 4) * 50) >> 1, fh = (26 + (k % 3) * 12) >> 1;
    if (X > LW || X + fw < 0 || Y > LH || Y + fh < 0) continue;
    col(110, 110, 130, 12); f(X, Y, fw, fh);
    col(110, 110, 130, 9); f(X + idiv(fw, 6), Y - idiv(fh, 3), idiv(fw * 2, 3), idiv(fh, 3));
  }
}

// ---- the dunes ----

function sand(x, y) {
  const d = Math.sin(x * 0.0021 + Math.sin(y * 0.0013) * 2) * 0.6 + Math.sin(y * 0.0034 + x * 0.0009) * 0.4;
  const ripple = Math.sin(x * 0.05 + y * 0.02 + d * 3) * 0.5 + 0.5;
  return Math.trunc(44 + d * 10 + (ripple > 0.86 ? 6 : 0));
}

function dunes(ws) {
  const cell = 8, ctx = g.ctx, hell = ws.rot / N.ROT_FULL;
  for (let j = Math.floor(camY / cell); j * cell < camY + VIEW_H; j++) {
    for (let i = Math.floor(camX / cell); i * cell < camX + VIEW_W; i++) {
      const x = i * cell, y = j * cell, h = (Math.imul(Math.trunc(x / 6), 73856093) ^ Math.imul(Math.trunc(y / 6), 19349663)) >>> 5;
      let v = sand(x, y);
      if (h % 13 === 0) v -= 8; else if (h % 17 === 0) v += 6;
      ctx.fillStyle = ws.saved ? `rgb(${Math.min(255, v * 3 + 96)},${Math.min(255, v * 3 + 84)},${Math.min(255, v * 2 + 78)})`
        : `rgb(${v + hell * (60 + (h % 7) * 3) | 0},${v * (1 - hell * 0.7) | 0},${(v + 3) * (1 - hell * 0.78) | 0})`;
      ctx.fillRect(Math.floor((x - camX) / 2), Math.floor((y - camY) / 2), 4, 4);
    }
  }
}

function holes(ws) {
  const w = B >> 1;
  for (const h of ws.holes) {
    const r = N.holeR(h, clock), reach = (h.m + B) / 2, X = sx(h.x), Y = sy(h.y);
    if (X < -reach - 10 || X > LW + reach + 10 || Y < -reach - 10 || Y > LH + reach + 10) continue;
    const c0 = Math.floor((h.x - h.m - B) / B), c1 = Math.floor((h.x + h.m + B) / B), r0 = Math.floor((h.y - h.m - B) / B), r1 = Math.floor((h.y + h.m + B) / B);
    const flicker = N.warning(h, clock);
    for (let cy = r0; cy <= r1; cy++) {
      for (let cx = c0; cx <= c1; cx++) {
        if (!N.inHole(h, flicker ? h.m : r, cx, cy)) continue;
        const X0 = sx(cx * B), Y0 = sy(cy * B);
        if (flicker) { // about to go
          const on = (cx * 31 + cy * 17 + idiv(clock, 4)) & 3;
          if (on === 0) { col(20, 20, 24, 150); f(X0, Y0, w, w); }
          else if (on === 1 && idiv(clock, 3) % 2 === 0) { col(200, 200, 210, 60); g.rect(X0, Y0, w - 1, w - 1); }
          continue;
        }
        col(0, 0, 2); f(X0, Y0, w, w);
        if (!N.inHole(h, r, cx, cy - 1)) { col(140, 140, 150); f(X0, Y0, w, 1); col(30, 30, 34); f(X0, Y0 + 1, w, 2); }
        if (!N.inHole(h, r, cx - 1, cy)) { col(100, 100, 108); f(X0, Y0, 1, w); }
        if (!N.inHole(h, r, cx + 1, cy)) { col(100, 100, 108); f(X0 + w - 1, Y0, 1, w); }
        const n = (Math.imul(cx, 92821) ^ Math.imul(cy, 68917) ^ idiv(clock, 5)) & 31;
        if (n < 3) { const v = 40 + n * 20; col(v, v, v); f(X0 + (n * 5) % w, Y0 + (w >> 1) + n, 1, 1); }
      }
    }
  }
}

function outdoors(ws, G, viewer) {
  dunes(ws);
  town(G, ws, viewer);
  for (const ru of G.ruins) {
    if (ru[0] > camX + VIEW_W + 40 || ru[0] + ru[2] < camX - 40 || ru[1] > camY + VIEW_H + 80 || ru[1] + ru[3] < camY - 80) continue;
    for (let y = ru[1]; y < ru[1] + ru[3]; y += 24) {
      for (let x = ru[0]; x < ru[0] + ru[2]; x += 24) {
        const mx = x + 12, my = y + 12;
        const edge = mx < ru[0] + 16 || mx > ru[0] + ru[2] - 16 || my < ru[1] + 16 || my > ru[1] + ru[3] - 16;
        if (!edge || !N.inRuin(G, mx, my)) continue;
        const X = sx(x), Y = sy(y);
        apart(`ruin ${x},${y}`, () => {
        col(92, 92, 98); f(X, Y - 7, 12, 19);
        col(118, 118, 124); f(X, Y - 7, 12, 2);
        col(70, 70, 76); f(X, Y + 11, 12, 1);
        });
      }
    }
  }
  holes(ws);
  ws.coreGot.forEach((got, k) => apart(`core ${k}`, () => {
    const X = sx(G.cores[k][0]), Y = sy(G.cores[k][1]);
    if (got || X < -60 || X > LW + 60 || Y < -120 || Y > LH + 40) return;
    const bob = Math.trunc(Math.sin(clock * 0.08 + k) * 2);
    col(255, 240, 180, 30); f(X - 3, Y - 120, 6, 120);
    col(255, 240, 180, 60); g.oval(X - 12, Y - 18, 24, 24);
    col(60, 60, 70); f(X - 5, Y - 3, 10, 5);
    col(255, 236, 160); f(X - 3, Y - 12 + bob, 6, 8);
    col(255, 255, 255); f(X - 1, Y - 10 + bob, 2, 2);
  }));
  ws.echoes.forEach((got, k) => apart(`echo ${k}`, () => {
    const X = sx(G.echoes[k][0]), Y = sy(G.echoes[k][1]);
    if (got || X < -20 || X > LW + 20 || Y < -20 || Y > LH + 20 || (clock + k * 13) % 50 >= 40) return;
    col(200, 220, 255, 160); f(X - 3, Y - 8, 6, 1); f(X - 1, Y - 10, 2, 6);
    col(255, 255, 255); f(X + (clock % 7) - 3, Y - 6, 1, 1);
  }));
  for (const n of ws.nulls) {
    const X = sx(n.x), Y = sy(n.y);
    if (X < -30 || X > LW + 30 || Y < -30 || Y > LH + 30) continue;
    apart(`null ${ws.nulls.indexOf(n)}`, () => {
    const r = 7 + idiv(clock, 6) % 2;
    col(255, 255, 255, 120); f(X - r - 1, Y - r - 1, 2 * r + 2, 2 * r + 2);
    col(0, 0, 0); f(X - r, Y - r, 2 * r, 2 * r);
    col(255, 255, 255); f(X - 2, Y - 1, 1, 1); f(X + 2, Y - 1, 1, 1);
    });
  }
  G.stones.forEach(([x, y], k) => apart(`stone ${k}`, () => {
    const X = sx(x), Y = sy(y);
    if (X < -60 || X > LW + 60 || Y < -60 || Y > LH + 160) return;
    const w = 22, ht = 65, lit = ws.anchored[k] || ws.saved;
    col(0, 0, 0, 90); g.oval(X - w, Y - (w >> 2), w * 2, w >> 1);
    col(...(lit ? [190, 160, 255] : [96, 94, 108])); f(X - (w >> 1), Y - ht, w, ht);
    col(...(lit ? [236, 224, 255] : [130, 128, 142])); f(X - (w >> 1), Y - ht, idiv(w, 3), ht);
    for (let j = 0; j < 4; j++) {
      col(...(lit || (k === ws.anchorK && ws.anchorT > j * N.ANCHOR_HOLD / 4) ? [255, 244, 190] : [50, 46, 62]));
      f(X - idiv(w, 6), Y - ht + 4 + idiv(j * ht, 5), idiv(w, 3), 3);
    }
    if (lit) { col(210, 190, 255, 60); f(X - idiv(w, 5), 0, idiv(w * 2, 5), Math.max(0, Y - ht)); }
  }));
  const X = sx(ws.home.x), Y = sy(ws.home.y);
  col(255, 236, 160, 60); g.ring(X - N.SAFE / 2, Y - N.SAFE * 0.4, N.SAFE, N.SAFE * 0.8);
}

// ---- the things to do in the city ----

/** One of the Hushed, small, at half pixels (X, Y) by their feet. */
function small(X, Y, robe, glow) {
  col(0, 0, 0, 80); f(X - 6, Y - 1, 12, 3);
  col(...robe); f(X - 5, Y - 14, 10, 14); f(X - 7, Y - 8, 14, 8);
  col(210, 205, 225); f(X - 4, Y - 22, 8, 8);
  col(...glow); f(X - 3, Y - 19, 2, 2); f(X + 1, Y - 19, 2, 2); f(X - 2, Y - 11, 4, 4);
  col(...glow, 40); f(X - 11, Y - 24, 22, 24);
}
function sign(X, Y, text) {
  const w = text.length * 3 + 4;
  col(10, 8, 16, 210); f(X - (w >> 1), Y - 5, w, 8);
  g.text(text, X - textWidth(text) / 4, Y - 4, 0.5, rgb(255, 232, 170));
}
function stand(X, Y, awning) {
  col(0, 0, 0, 90); f(X - 22, Y - 2, 44, 5);
  col(56, 40, 34); f(X - 18, Y - 14, 36, 14); col(90, 66, 50); f(X - 18, Y - 14, 36, 3);
  col(40, 30, 28); f(X - 20, Y - 40, 3, 30); f(X + 17, Y - 40, 3, 30);
  for (let q = -22; q < 22; q += 6) { col(...(((q + 24) / 6) % 2 ? awning : awning.map(v => v >> 1))); f(X + q, Y - 44, 6, 9); }
}

/** The stalls, lamps and people of the city's own business, as [y, draw] to be sorted in among the buildings. */
function cityThings(ws, G) {
  const s = City.spots(ws.flip), c = ws.city, out = [];
  if (!c) return out;
  const at = ([x, y], draw, margin = 80) => {
    const X = sx(x), Y = sy(y);
    if (X > -margin && Y > -margin && X < LW + margin && Y < LH + margin * 2) out.push([y + 1, () => apart(`city ${Math.round(x)},${Math.round(y)}`, () => draw(X, Y))]);
  };
  s.lamps.forEach((p, i) => at(p, (X, Y) => {
    col(40, 38, 50); f(X - 2, Y - 46, 4, 46); f(X - 7, Y - 2, 14, 4);
    col(64, 60, 76); f(X - 7, Y - 60, 14, 3); f(X - 6, Y - 46, 12, 2);
    col(...(c.lamps[i] ? [255, 216, 120] : [34, 32, 44])); f(X - 5, Y - 57, 10, 11);
    if (c.lamps[i]) { col(255, 210, 120, 40); f(X - 16, Y - 68, 32, 32); col(255, 210, 120, 22); f(X - 30, Y - 4, 60, 16); }
    else if ((idiv(clock, 20) + i) % 4 === 0) { col(150, 140, 190); f(X - 1, Y - 53, 2, 2); }
  }));
  s.banks.forEach(p => at(p, (X, Y) => {
    col(86, 66, 52); f(X - 10, Y - 3, 20, 6); col(60, 46, 38); f(X - 8, Y - 18, 2, 16);
    col(230, 220, 190); f(X - 8, Y - 18, 14, 1);
  }));
  for (const line of Object.values(c.line)) at([line.x, line.y], (X, Y) => {
    const bite = line.t >= line.bite;
    col(230, 230, 240, 200); g.line(X + 6, Y - 14, X + 18, Y + (bite ? 18 : 12));
    col(...(bite ? [255, 90, 80] : [240, 240, 250])); f(X + 16, Y + (bite ? 17 + idiv(clock, 3) % 2 * 3 : 12), 4, 4);
    if (bite) { col(255, 220, 90); f(X - 1, Y - 40, 3, 9); f(X - 1, Y - 29, 3, 3); }
  });
  at(s.soup, (X, Y) => {
    stand(X, Y, [150, 70, 50]); small(X, Y - 12, [90, 60, 80], [255, 200, 120]);
    col(40, 40, 48); f(X + 6, Y - 22, 10, 8);
    for (let k = 0; k < 3; k++) { const u = (idiv(clock, 2) + k * 9) % 26; col(235, 230, 220, 160 - u * 5); f(X + 8 + k * 3 + (u % 6 < 3 ? 1 : 0), Y - 24 - u, 3, 3); }
    sign(X, Y - 50, 'LANTERN BROTH');
  });
  at(s.post, (X, Y) => {
    stand(X, Y, [60, 90, 130]); small(X, Y - 12, [60, 70, 110], [150, 220, 255]);
    for (let k = 0; k < 3; k++) { col(160, 120, 80); f(X - 15 + k * 11, Y - 20 - (k % 2) * 4, 9, 7); col(220, 200, 150); f(X - 11 + k * 11, Y - 20 - (k % 2) * 4, 1, 7); }
    sign(X, Y - 50, 'PARCELS');
  });
  at(c.seek === null ? s.child : s.hides[c.seek], (X, Y) => {
    small(X, Y - Math.abs(Math.trunc(Math.sin(clock * 0.12) * (c.seek === null ? 4 : 1))), [120, 90, 150], [255, 244, 170]);
    sign(X, Y - 32, c.seek === null ? 'PIPKIN' : 'HEE HEE');
  });
  at(s.bell, (X, Y) => {
    const t = c.rung - clock, ringing = t > 0 && t <= City.BELL_TICKS, swing = ringing ? Math.round(Math.sin(clock * 0.35) * 7) : 0;
    col(50, 46, 62); f(X - 26, Y - 70, 6, 70); f(X + 20, Y - 70, 6, 70); f(X - 30, Y - 76, 60, 8);
    col(190, 150, 70); f(X - 8 + swing, Y - 64, 16, 8); f(X - 12 + swing, Y - 56, 24, 14); f(X - 15 + swing, Y - 42, 30, 5);
    col(110, 80, 40); f(X - 3 - swing, Y - 37, 6, 7);
    if (ringing) for (let k = 0; k < 3; k++) {
      const r = ((City.BELL_TICKS - t) * 2 + k * 40) % 120;
      col(255, 226, 150, 170 - r); g.rect(X - r, Y - 50 - (r >> 1), r * 2, r);
    }
  });
  if (c.parcel !== null) at(N.doorOf(G, G.buildings[c.parcel]), (X, Y) => {
    const up = idiv(clock, 12) % 2 * 3;
    col(255, 220, 90); f(X - 5, Y - 36 - up, 10, 8); f(X - 3, Y - 28 - up, 6, 3); f(X - 1, Y - 25 - up, 2, 3);
  });
  return out;
}
function indoors(ws, G, bi) {
  col(4, 4, 8); f(0, 0, LW, LH);
  const X0 = sx(N.ROOM_X), Y0 = sy(N.ROOM_Y), W = N.ROOM_W >> 1, H = N.ROOM_H >> 1, back = 40;
  const sd = G.buildings[bi][5];
  const wall = [[46, 47, 52], [42, 43, 48], [50, 50, 54], [38, 39, 44]][sd % 4];
  col(...wall); f(X0, Y0, W, back);
  for (let y = Y0; y < Y0 + back; y += 6) {
    for (let x = X0 + (idiv(y - Y0, 6) % 2) * 6; x < X0 + W; x += 12) { const v = mod((x * 5 + y * 11) >> 3, 5); col(wall[0] - 4 + v, wall[1] - 4 + v, wall[2] - 4 + v); f(x, y, 11, 5); }
  }
  for (let k = 0; k < 3; k++) {
    const wx = X0 + idiv(W, 6) + idiv(k * W, 3) - 12, wy = Y0 + 8;
    col(10, 10, 16); f(wx, wy, 24, 18);
    for (let q = 0; q < 18; q += 3) { col(...((idiv(clock, 50) + q + k) % 7 === 0 ? [200, 140, 70] : [30, 30, 40])); f(wx + 1, wy + q, 22, 1); }
    col(64, 64, 70); f(wx - 2, wy - 2, 28, 2);
  }
  col(24, 24, 28); f(X0, Y0 + back - 3, W, 3);
  col(22, 22, 26); f(X0, Y0 + back, W, H - back);
  for (let y = Y0 + back; y < Y0 + H; y += 12) {
    for (let x = X0; x < X0 + W; x += 12) { const v = mod((x * 7 + y * 13) >> 3, 5); col(36 + v, 37 + v, 41 + v); f(x, y, 11, 11); }
  }
  col(30, 30, 36); f(X0 + (W >> 1) - 40, Y0 + (H >> 1), 80, 30); col(50, 50, 58); g.rect(X0 + (W >> 1) - 38, Y0 + (H >> 1) + 2, 76, 26);
  col(16, 16, 20); f(X0 - 6, Y0, 6, H); f(X0 + W, Y0, 6, H); f(X0 - 6, Y0 + H, (W >> 1) - 14, 6); f(X0 + (W >> 1) + 20, Y0 + H, (W >> 1) - 14, 6);
  col(200, 160, 100, 40); f(X0 + (W >> 1) - 20, Y0 + H - 10, 40, 16);
  const { furn, residents } = N.room(G, bi);
  for (const [kind, x, y, wide, high] of furn.slice().sort((a, b) => a[2] + a[4] - b[2] - b[4])) {
    const fx = sx(x), fy = sy(y), fw = wide >> 1, fh = high >> 1;
    if (kind === 0) {
      col(30, 30, 34); f(fx, fy - 6, fw, fh + 6); col(62, 62, 70); f(fx + 2, fy, fw - 4, fh - 4); col(96, 96, 104); f(fx + 3, fy + 1, fw >> 2, idiv(fh, 3));
      col(46, 44, 56); f(fx + idiv(fw, 3), fy + 2, idiv(fw * 2, 3) - 3, fh - 8);
    } else if (kind === 1) {
      col(40, 40, 46); f(fx, fy, fw, fh >> 1); f(fx + 2, fy + (fh >> 1), 2, fh >> 1); f(fx + fw - 4, fy + (fh >> 1), 2, fh >> 1); col(60, 60, 68); f(fx, fy, fw, 2);
      col(150, 148, 156); f(fx + (fw >> 1) - 1, fy - 6, 3, 6); col(255, 190, 90); f(fx + (fw >> 1) - 1, fy - 9 - idiv(clock, 6) % 2, 3, 3);
      col(255, 180, 90, 30); f(fx + (fw >> 1) - 20, fy - 22, 40, 30); col(80, 80, 90); f(fx + 6, fy - 3, 6, 3);
    } else if (kind === 2) {
      col(38, 38, 44); f(fx, fy - 40, fw, fh + 40);
      for (let q = 0; q < 3; q++) {
        col(26, 26, 30); f(fx, fy - 36 + q * 14, fw, 2);
        for (let j = 4; j < fw - 4; j += 7) { col(...[[60, 62, 70], [72, 66, 80], [90, 74, 56], [54, 56, 66]][(j * 7 + q * 3 + sd) % 4]); f(fx + j, fy - 44 + q * 14, 4, 6); }
      }
    } else if (kind === 3) {
      col(30, 30, 34); f(fx, fy - 10, fw, fh + 10); col(50, 50, 56); f(fx, fy - 10, fw, 2);
      col(230, 120, 50, 160 + (idiv(clock, 3) % 2) * 40); f(fx + (fw >> 2), fy + idiv(fh, 3), fw >> 1, idiv(fh, 3));
      col(40, 40, 44); f(fx + (fw >> 1) - 2, fy - 40, 4, 30);
    } else {
      col(42, 42, 48); f(fx, fy, fw, fh); col(62, 62, 70); f(fx, fy, fw, 2); g.line(fx, fy, fx + fw - 1, fy + fh - 1);
    }
  }
  for (const [x, y, , k] of residents) {
    const who = 1000 + bi * 3 + k;
    sprite(person(who)[(idiv(clock, 30) + k) % 2], sx(x) & ~1, sy(y) & ~1, personTone(who), 0.5 + 0.5 * Math.sin(clock * 0.05 + k), k % 2 === 1);
  }
  col(0, 0, 6, 60); f(0, 0, LW, LH);
}

export function paintNull(into, ws, cx, cy, tick, viewer) {
  const G = N.geo(ws.flip);
  half(into, cx, cy, tick, () => (viewer.inside >= 0 ? indoors(ws, G, viewer.inside) : outdoors(ws, G, viewer)));
}

/** (Buildings in front of you are thinned as the city is painted, so there is nothing to draw over you.) */
export function overNull() {}

export function shadeNull(into, ws, x, y, tick, player) {
  if (player.inside >= 0) {
    into.shadowed('INSIDE A HOUSE OF THE HUSHED   (WALK OUT THROUGH THE DOOR, BOTTOM MIDDLE)', 10, VIEW_H - 14, 1, rgb(230, 220, 200));
    return;
  }
  half(into, player.x - x, player.y - y, tick, () => {
    if (ws.saved) {
      col(255, 226, 150, 46); f(0, 0, LW, LH);
      for (let k = 0; k < 40; k++) {
        col(255, 255, 230, 200);
        f(mod(k * 97 + Math.trunc(clock * 0.2) - Math.trunc(camX * 0.3), LW), mod(k * 53 - idiv(clock, 3) - Math.trunc(camY * 0.3), LH), 1 + k % 2, 1 + k % 2);
      }
    } else {
      const hell = ws.rot / N.ROT_FULL;
      col(90 * hell, 0, 6 * (1 - hell), 70); f(0, 0, LW, LH);
      for (let k = 0; k < Math.trunc(70 * hell); k++) {
        col(255, 110 + k % 90, 20, 220);
        f(mod(k * 131 + Math.trunc(Math.sin(clock * 0.03 + k) * 6) - Math.trunc(camX * 0.35), LW), mod(k * 71 - clock - Math.trunc(camY * 0.35), LH), 1 + k % 2, 2);
      }
      for (let k = 0; k < 6; k++) {
        const m = (10 - k) * 2;
        col(0, 0, 4, 16 + k * 6);
        f(0, 0, LW, m); f(0, LH - m, LW, m); f(0, 0, m, LH); f(LW - m, 0, m, LH);
      }
    }
    if (player.deletedT > 0) {
      col(0, 0, 0, Math.min(255, player.deletedT * 4)); f(0, 0, LW, LH);
      for (let k = 0; k < 300; k++) { const v = Math.random() * 255; col(v, v, v); f(Math.floor(Math.random() * LW), Math.floor(Math.random() * LH), 1, 1); }
    }
  });
  const g2 = into, G = N.geo(ws.flip);
  const centred = (text, top, colour) => g2.shadowed(text, VIEW_W / 2 - textWidth(text) / 2, top, 1, colour);
  const parcel = ws.city?.parcel ?? null; // the way to the door a parcel is for
  if (parcel !== null) {
    const [px, py] = N.doorOf(G, G.buildings[parcel]);
    if (Math.hypot(px - player.x, py - player.y) > 260) {
      const a = Math.atan2(py - player.y, px - player.x);
      g2.shadowed('PARCEL', VIEW_W / 2 + Math.cos(a) * 200 - textWidth('PARCEL') / 2, VIEW_H / 2 + Math.sin(a) * 120, 1, rgb(255, 220, 90));
    }
  }
  const to = N.nullWorld.next(ws, player);
  if (to) {
    const dx = to[0] - player.x, dy = to[1] - player.y;
    if (Math.hypot(dx, dy) > 260) {
      const a = Math.atan2(dy, dx), ax = VIEW_W / 2 + Math.cos(a) * 250, ay = VIEW_H / 2 + Math.sin(a) * 150;
      g2.shadowed(to[2], ax - textWidth(to[2]) / 2, ay, 1, rgb(170, 150, 255));
    }
  }
  if (!ws.saved && ws.lantern) {
    const n = list => list.filter(Boolean).length;
    centred(`SAVING NULL   ECHOES ${n(ws.echoes)}/12   ANCHORS ${n(ws.anchored)}/4${n(ws.anchored) >= 4 ? `   SPIRE ${Math.trunc(ws.spireT * 100 / N.SPIRE_HOLD)}%` : ''}`, 8, rgb(200, 180, 255));
    if (n(ws.echoes) >= 12) {
      let stone = null;
      G.stones.forEach(([px, py], k) => { if (!ws.anchored[k] && (!stone || Math.hypot(px - player.x, py - player.y) < Math.hypot(stone[0] - player.x, stone[1] - player.y))) stone = [px, py]; });
      const aim = stone ?? [G.spire[0], G.spire[1] + 70];
      if (Math.hypot(aim[0] - player.x, aim[1] - player.y) > 260) {
        const a = Math.atan2(aim[1] - player.y, aim[0] - player.x), name = stone ? 'ANCHOR STONE' : 'HOLD THE SPIRE';
        g2.shadowed(name, VIEW_W / 2 + Math.cos(a) * 230 - textWidth(name) / 2, VIEW_H / 2 + Math.sin(a) * 140, 1, rgb(210, 180, 255));
      }
    }
    const held = ws.finale ? ws.spireT : ws.anchorT, need = ws.finale ? N.SPIRE_HOLD : N.ANCHOR_HOLD;
    if (held > 0) { g2.color(0, 0, 0, 200); g2.fill(VIEW_W / 2 - 101, 22, 202, 12); g2.color(200, 170, 255); g2.fill(VIEW_W / 2 - 100, 23, 200 * held / need, 10); }
  }
  centred(`CORES: CARRYING ${ws.carried}   IN THE DRIVE ${ws.installed}/5`, VIEW_H - 14, rgb(230, 230, 236));
}
