// Ysmere drawn (YsmereCity.java and Tempus.java): the paving, the moat and its bridges, the homes from the game's
// own pixel grids, the square, the townsfolk, what is hidden, and the quake.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as Y from '../sim/ysmere.js';
import { CITY, SKEPS } from '../sim/ysmeredata.js';
import { noise, hash } from '../sim/tempusnoise.js';
import { rgb } from './g.js';
import { frame } from './gameart.js';
import { apart } from './apart.js';

const art = name => frame(`ysmere/${name}`, 1);
const onView = (x, y, w, h) => x < W && y < H && x + w > 0 && y + h > 0;

/** Draws cell `i` of an atlas 32 across. */
function cell(g, sheet, i, cw, ch, sw, sh, x, y, w, h) {
  if (sheet) g.ctx.drawImage(sheet, (i % 32) * cw, Math.trunc(i / 32) * ch, sw, sh, x, y, w, h);
}

const MOAT = [[160, 124, 76], [184, 148, 94], [206, 172, 116], [126, 96, 58]];
const SILVER_MOAT = [[150, 156, 172], [178, 184, 200], [208, 214, 228], [120, 128, 148]];

function moat(g, s, camX, camY, clock) {
  const reach = Y.MOAT_IN + Y.MOAT_W + 60;
  if (s.era === Y.RUIN || !onView(Y.CITY_X - reach - camX, Y.CITY_Y - reach - camY, Y.CITY_W + 2 * reach, Y.CITY_H + 2 * reach)) return;
  const tone = s.era === Y.SILVER ? SILVER_MOAT : MOAT;
  for (let y = Math.floor(camY / 8) * 8; y < camY + H; y += 8) {
    for (let x = Math.floor(camX / 8) * 8; x < camX + W; x += 8) {
      const cx = x + 4, cy = y + 4;
      if (!Y.inMoat(cx, cy)) continue;
      const d = Y.cityDist(cx, cy), w = Y.moatWob(cx, cy);
      const edge = Math.min(d - (Y.MOAT_IN + w * 0.35), Y.MOAT_IN + Y.MOAT_W + w - d);
      const v = noise((cx + clock * 0.22) / 70, cy / 70, 891) * 0.6 + noise(cx / 26, (cy - clock * 0.14) / 26, 893) * 0.4
        + Math.sin(Math.atan2(cy - Y.GATE_Y, cx - Y.FX) * 9 + d * 0.05 - clock * 0.03) * 0.06;
      g.color(...tone[edge < 12 ? 3 : v < 0.38 ? 0 : v < 0.62 ? 1 : 2]);
      g.fill(x - camX, y - camY, 8, 8);
    }
  }
}

function bridge(g, s, camX, camY, from, across, to, level) {
  const stone = s.era === Y.SILVER ? [228, 234, 246] : [214, 196, 160], rail = s.era === Y.SILVER ? [142, 154, 178] : [120, 98, 74];
  const a = Math.min(from, to), len = Math.abs(to - from), half = Y.BRIDGE_HALF;
  const box = (u, v, w, h, c) => {
    g.color(...c);
    if (level) g.fill(u - camX, v - camY, w, h);
    else g.fill(v - camX, u - camY, h, w);
  };
  box(a, across - half, len, half * 2, stone);
  for (let u = a + 6; u < a + len; u += 14) box(u, across - half + 10, 2, half * 2 - 20, [160, 140, 110]);
  box(a, across - half, len, 8, rail);
  box(a, across + half - 8, len, 8, rail);
}

function bridges(g, s, camX, camY) {
  const reach = Y.MOAT_IN + Y.MOAT_W + 90;
  if (s.era >= 1 && !s.bridgeGone) bridge(g, s, camX, camY, Y.CITY_X - reach, Y.GATE_Y, Y.CITY_X + 30, true);
  else { // the old pylons stick up where the first bridge stood
    for (let k = 0; k < 4; k++) {
      const x = Y.CITY_X - Y.MOAT_IN - 74 - k * 90;
      for (const dy of [-52, 36]) {
        g.color(96, 84, 66); g.fill(x - camX, Y.GATE_Y + dy - camY, 28, 16);
        g.color(150, 132, 104); g.fill(x + 3 - camX, Y.GATE_Y + dy + 3 - camY, 22, 10);
      }
    }
  }
  if (s.era !== Y.SILVER) return;
  bridge(g, s, camX, camY, Y.CITY_Y - reach, Y.FX, Y.CITY_Y + 30, false);
  bridge(g, s, camX, camY, Y.CITY_Y + Y.CITY_H + reach, Y.FX, Y.CITY_Y + Y.CITY_H - 30, false);
  bridge(g, s, camX, camY, Y.CITY_X + Y.CITY_W + reach, Y.GATE_Y, Y.CITY_X + Y.CITY_W - 30, true);
}

const HIDDEN = {
  0: ['...DDDDDD...', '..DgGGGGGD..', '.DgGcccGGGD.', '.DGcCCCCcGD.', '.DGcCCCCcGD.', '.DGGcccGGGD.', '..DGGGGGGD..', '...DDGGDD...',
    '....DGGD....', '....DGGD....', '....DGgDDDD.', '....DGGGGGD.', '....DGGDDDD.', '....DGGD....', '....DGgDDD..', '....DGGGGD..', '....DDDDDD..'],
};
const KEY_TONE = { D: [74, 52, 20], g: [255, 226, 130], G: [214, 160, 54], c: [90, 190, 220], C: [190, 245, 255] };

function lies(g, s, p, camX, camY, clock) {
  const x = Math.round(p.x - camX), y = Math.round(p.y - camY);
  if (!onView(x - 60, y - 80, 120, 100)) return;
  const box = (c, bx, by, w, h) => { g.color(...c); g.fill(x + bx, y + by, w, h); };
  if (p.kind === 1) { // loose earth: something is buried here
    box([96, 74, 54], -26, -6, 52, 6); box([134, 106, 76], -22, -12, 44, 6); box([168, 140, 100], -14, -17, 28, 5);
    box([96, 74, 54], -30, -3, 6, 3); box([134, 106, 76], 24, -4, 5, 3);
    if ((Math.trunc(clock / 40) + p.i * 3) % 7 === 0) box([255, 240, 170], 4, -22, 3, 3);
  } else if (p.kind === 0) {
    const bob = Math.round(Math.sin(clock * 0.07 + p.i) * 3);
    g.color(150, 220, 255, 60); g.oval(x - 20, y - 8, 40, 14);
    HIDDEN[0].forEach((row, r) => [...row].forEach((c, i) => { if (KEY_TONE[c]) box(KEY_TONE[c], -18 + i * 3, -58 + r * 3 + bob, 3, 3); }));
  } else { // inside this home
    g.color(255, 214, 110, 90 + 60 * Math.sin(clock * 0.1)); g.fill(x - 20, y - 60, 40, 40);
    g.label('SEARCH (HOLD E)', x, y - 72, 1, rgb(255, 226, 130));
  }
}

/** The ground of the city, before anything that stands up. */
export function paintYsmere(g, ws, camX, camY, clock) {
  const s = ws.ys, reach = Y.MOAT_IN + Y.MOAT_W + 300;
  g.ctx.imageSmoothingEnabled = false; // the game's pixels stay square
  if (!onView(Y.CITY_X - 900 - camX, Y.CITY_Y - reach - camY, Y.CITY_W + 900 + reach, Y.CITY_H + 2 * reach)) return;
  g.color(...(s.era === Y.SILVER ? [214, 220, 234] : s.era === Y.LUSK ? [196, 162, 110] : [180, 158, 118]));
  g.fill(Y.GATE_X - camX, Y.GATE_Y - 60 - camY, Y.CITY_X - Y.GATE_X, 120); // the road from the gate
  const ground = art(`ground${s.era === Y.SILVER ? 'Deep' : s.era}`);
  if (ground) g.ctx.drawImage(ground, Y.CITY_X - camX, Y.CITY_Y - camY, ground.width * 4, ground.height * 4);
  moat(g, s, camX, camY, clock);
  bridges(g, s, camX, camY);
  const square = art(`square${s.era === Y.SILVER ? 'Deep' : s.era}`);
  if (square) g.ctx.drawImage(square, Y.FX - 550 - camX, Y.FY - 450 - camY);
  if (s.era === Y.SILVER) { // roads of light: rings round the shrine, and spokes running out
    for (const k of [0.3, 0.52, 0.74, 0.96]) {
      const rx = (Y.CITY_W / 2 - 60) * k, ry = (Y.CITY_H / 2 - 50) * k, n = Math.trunc(rx);
      for (let q = 0; q < n; q++) {
        const a = q * 2 * Math.PI / n, x = Y.FX + Math.cos(a) * rx - camX, y = Y.FY + Math.sin(a) * ry - camY;
        if (!onView(x, y, 4, 4)) continue;
        g.color(...((q + Math.trunc(clock / 3)) % 16 < 3 ? [210, 246, 255] : [140, 190, 255]));
        g.fill(x, y, 4, 4);
      }
    }
  } else for (const [x, y] of s.era === Y.LUSK ? CITY.remnants : []) { // broken spires of the older city
    const px = Y.CITY_X + x - camX, py = Y.CITY_Y + y - camY;
    if (!onView(px - 30, py - 40, 60, 50)) continue;
    apart(`spire ${x},${y}`, () => {
    g.color(122, 132, 152); g.fill(px - 20, py - 18, 40, 18);
    g.color(178, 186, 202); g.fill(px - 17, py - 15, 34, 12);
    g.color(220, 226, 238); g.fill(px - 17, py - 26, 10, 12); g.fill(px + 4, py - 21, 7, 7);
    });
  }
  // the gate and the city's name
  for (const dy of [-110, 60]) {
    apart(`gate post ${dy}`, () => { g.color(90, 80, 70); g.fill(Y.CITY_X - 14 - camX, Y.GATE_Y + dy - camY, 14, 50); });
  }
  g.label('YSMERE', Y.CITY_X - 130 - camX, Y.GATE_Y - 150 - camY, 2, rgb(240, 226, 190));
  // the switch of the ages
  const sx = Y.SWITCH.x - camX, sy = Y.SWITCH.y - camY;
  if (onView(sx - 40, sy - 90, 80, 100)) {
    apart('ages switch', () => {
    g.color(104, 94, 84); g.fill(sx - 26, sy - 8, 52, 8);
    g.color(128, 116, 102); g.fill(sx - 20, sy - 18, 40, 10);
    g.color(156, 142, 124); g.fill(sx - 14, sy - 40, 28, 22);
    g.color(40, 34, 40); g.fill(sx - 11, sy - 37, 22, 12);
    for (let n = 0; n < 3; n++) { g.color(...(n === s.era ? [255, 236, 160] : [128, 96, 40])); g.fill(sx - 9 + n * 8, sy - 36, 2, 3); }
    g.color(200, 160, 70); g.fill(sx - 2 + (s.era - 1) * 8, sy - 52, 4, 14);
    g.color(...(s.gotKey ? [150, 226, 255] : [60, 54, 60])); g.fill(sx - 3, sy - 16, 6, 5);
    g.color(...[[120, 190, 110], [255, 200, 90], [220, 236, 255]][s.era]); g.fill(sx - 4, sy - 58, 8, 7);
    });
  }
  Y.pieces(s).forEach((p, i) => apart(`ys piece ${i}`, () => lies(g, s, p, camX, camY, clock)));
  for (const h of s.holes) hole(g, s, h, camX, camY, clock);
  if (s.quake > 0) cracks(g, s, camX, camY);
}

const HOLE_TONE = [[124, 98, 68], [74, 56, 40], [40, 30, 28], [18, 14, 16], [8, 6, 10], [160, 130, 255]];
function hole(g, s, h, camX, camY, clock) {
  const f = Y.holeOpen(s, h, clock), r = h[2] * f;
  if (f <= 0.03 || !onView(h[0] - camX - r * 1.3, h[1] - camY - r, r * 2.6, r * 2)) return;
  [1.14, 1, 0.8, 0.58, 0.34, 0.16].forEach((k, layer) => {
    g.color(...HOLE_TONE[layer]);
    for (let v = -r * 0.66; v < r * 0.66; v += 4) {
      for (let u = -r * 1.2; u < r * 1.2; u += 4) if (Y.holeIn(h[4], u / (r * k), v / (r * 0.55 * k))) g.fill(h[0] + u - camX, h[1] + v - camY, 4, 4);
    }
  });
}

function cracks(g, s, camX, camY) {
  const prog = 1 - s.quake / Math.max(1, s.quakeLen);
  for (let k = 0; k < 9; k++) {
    let a = k * Math.PI * 2 / 9 + 0.3, x = Y.SWITCH.x, y = Y.SWITCH.y;
    const len = 30 + 560 * Math.min(1, prog * 1.5);
    for (let t = 0; t < len; t += 6) {
      a += (hash(k, t, 77) % 100 - 50) / 700;
      x += Math.cos(a) * 6;
      y += Math.sin(a) * 6 * 0.65;
      g.color(...(t / 6 % 3 === 0 ? [70, 54, 40] : [26, 20, 18]));
      g.fill(x - 2 - camX, y - 2 - camY, 5, 4);
    }
  }
}

// ---- what stands up ----

function home(g, s, b, i, camX, camY, viewer) {
  const [x, base, w, h, , seed] = b;
  const px = Math.round(Y.CITY_X + x - camX), py = Math.round(Y.CITY_Y + base - h - camY);
  const ctx = g.ctx, vx = viewer.x - Y.CITY_X, vy = viewer.y - Y.CITY_Y;
  const hides = vx > x - 10 && vx < x + w + 10 && vy < base - 16 && vy > base - h - 10;
  if (hides) ctx.globalAlpha *= 0.5; // you can see yourself behind it
  if (s.era === Y.SILVER) cell(g, art('silver'), i, 112, 136, 112, 136, px, py, w, h);
  else {
    const k = Math.abs(seed % SKEPS.length), cols = SKEPS[k][0].length, rows = SKEPS[k].length;
    if (s.era === Y.RUIN) cell(g, art('ruins'), i, 48, 48, cols, rows, px, py, w, h);
    else {
      const image = art(`hive${k}`);
      if (image) ctx.drawImage(image, px, py, w, h);
    }
  }
  if (hides) ctx.globalAlpha *= 2;
}

const PROP_W = [136, 64, 80];
function prop(g, s, [kind, variant, x, y, w, h], camX, camY) {
  const alive = s.era !== Y.RUIN;
  if (kind !== 3 && !alive && kind !== 0) return; // the ruin keeps only its broken stalls
  const name = kind === 3 ? (variant === 0 ? 'pillar' : 'brazier') : kind === 0 ? `${alive ? 'stall' : 'stallruin'}${variant}` : kind === 1 ? 'stove' : `crates${variant}`;
  const image = art(name);
  if (image) g.image(image, Math.round(Y.CITY_X + x - camX), Math.round(Y.CITY_Y + y - (kind === 3 ? h : image.height) - camY));
}

/** The Lusk of the living ages, going to and fro along the streets. */
function townsfolk(s, clock) {
  if (s.era === Y.RUIN) return [];
  const city = Y.cityOf(s.era), pitch = city.D + (s.era === Y.SILVER ? 260 : 150), out = [];
  const first = city.buildings[0][1];
  for (let n = 0; n < 60; n++) {
    const row = n % 6, y = first + row * pitch + 40 + hash(n, 1, 3) % 70;
    if (y > Y.CITY_H - 20) continue;
    const span = Y.CITY_W - 160, speed = 0.4 + (hash(n, 2, 3) % 60) / 100;
    const at = (hash(n, 3, 3) % (span * 2) + clock * speed) % (span * 2);
    const x = 80 + (at < span ? at : span * 2 - at);
    const resting = (Math.trunc(clock / 200) + n) % 4 === 0;
    out.push({ x: Y.CITY_X + x, y: Y.CITY_Y + y, right: at < span, look: n % 6 + (s.era === Y.SILVER ? 6 : 0), frame: resting ? 16 : Math.trunc(clock / 3 + n) % 16 });
  }
  return out;
}

/** Everything in the city that stands up, as { y, draw } to be sorted with the people. */
export function standingYsmere(g, ws, camX, camY, clock, viewer) {
  const s = ws.ys, out = [];
  g.ctx.imageSmoothingEnabled = false;
  if (!onView(Y.CITY_X - camX, Y.CITY_Y - camY - 100, Y.CITY_W, Y.CITY_H + 1100)) return out;
  const city = Y.cityOf(s.era);
  city.buildings.forEach((b, i) => {
    const [x, base, w, h] = b;
    if (onView(Y.CITY_X + x - camX, Y.CITY_Y + base - h - camY, w, h)) out.push({ id: `ys home ${s.era} ${i}`, y: Y.CITY_Y + base - 16, draw: () => home(g, s, b, i, camX, camY, viewer) });
  });
  for (const p of city.props) {
    if (onView(Y.CITY_X + p[2] - camX, Y.CITY_Y + p[3] - 200 - camY, 160, 200)) out.push({ id: `ys prop ${s.era} ${p[2]},${p[3]}`, y: Y.CITY_Y + p[3] - 16, draw: () => prop(g, s, p, camX, camY) });
  }
  const lusk = art('lusk');
  for (const [n, l] of townsfolk(s, clock).entries()) {
    const x = Math.round(l.x - camX), y = Math.round(l.y - camY);
    if (!lusk || !onView(x - 64, y - 144, 128, 160)) continue;
    out.push({
      id: `ys lusk ${n}`,
      y: l.y - 16,
      draw: () => {
        const ctx = g.ctx;
        ctx.save();
        ctx.translate(x, y);
        if (l.right) ctx.scale(-1, 1);
        ctx.drawImage(lusk, l.frame * 128, l.look * 144, 128, 144, -64, -132, 128, 144);
        ctx.restore();
      },
    });
  }
  return out;
}

/** The Archive's beam and door, the flames you have lit, the Heart, and the white flash of the ages turning. */
export function skyYsmere(g, ws, camX, camY, clock) {
  const s = ws.ys;
  if (s.era === Y.SILVER) {
    if (!s.gotCell) {
      const [x, base, w, h, doorX] = Y.ARCHIVE;
      const mid = Y.CITY_X + x + w / 2 - camX, tip = Y.CITY_Y + base - h - camY;
      if (mid > -60 && mid < W + 60 && tip > 0) {
        for (const [wide, alpha] of [[34, 50], [20, 90], [8, 170]]) { g.color(255, 214, 110, alpha); g.fill(mid - wide / 2, 0, wide, tip); }
      }
      const dx = Y.CITY_X + doorX - camX, dy = Y.CITY_Y + base - camY;
      if (onView(dx - 60, dy - 90, 120, 90)) {
        g.color(255, 214, 110, 150); g.fill(dx - 20, dy - 57, 40, 57);
        g.color(255, 244, 200); g.fill(dx - 17, dy - 54, 34, 54);
        g.label('THE ARCHIVE', dx, dy - 84, 2, rgb(255, 226, 120));
      }
    }
    Y.BRAZIERS.forEach((b, k) => {
      if (!(s.rites & 1 << k)) return;
      for (let q = 0; q < 5; q++) {
        g.color(...(q < 2 ? [255, 255, 255] : q < 4 ? [180, 236, 255] : [130, 190, 255]));
        g.fill(b.x - 8 + Math.sin(clock * 0.2 + q) * 4 + q - camX, b.y - b.h - 8 - q * 12 - clock % 6 - camY, 12 - q * 2, 12);
      }
    });
    if (!s.gotHeart) {
      const shape = ['..###...###..', '.#WWW#.#WWW#.', '#WWWWW#WWWWW#', '#WWWWWWWWWWW#', '#WWWWWWWWWWW#', '.#WWWWWWWWW#.', '..#WWWWWWW#..', '...#WWWWW#...', '....#WWW#....', '.....#W#.....', '......#......'];
      const k = 5 * (1 + 0.1 * Math.max(0, Math.sin(clock * 0.2))), x = Y.FX - camX - 6.5 * k, y = Y.FY - 125 - Math.sin(clock * 0.05) * 4 - camY;
      shape.forEach((row, r) => [...row].forEach((c, i) => {
        if (c === '.') return;
        g.color(...(c === '#' ? [150, 160, 190] : [240, 248, 255]));
        g.fill(x + i * k, y + r * k, Math.ceil(k), Math.ceil(k));
      }));
    }
  }
  if (s.flash > 0) { g.color(255, 255, 255, s.flash * 2.6); g.fill(0, 0, W, H); }
}

/** Holding E, and the sand closing over you. */
export function hudYsmere(g, ws, viewer, camX, camY) {
  const s = ws.ys;
  if (!viewer) return;
  const me = s.people[viewer.id], x = viewer.x - camX, y = viewer.y - camY;
  if (me?.sink > 0) {
    const h = 44 * Math.min(1, me.sink / Y.SINK_MAX);
    for (let u = -18; u < 18; u += 2) {
      const top = y + 24 - h + Math.abs(u / 18) * 6;
      g.color(...MOAT[hash(u, 1, 905) % 3]);
      g.fill(x + u, top, 2, y + 28 - top);
    }
  }
  const need = { switch: 60, dig: 150, brazier: 100 }[String(s.holdOn).replace(/\d+$/, '')];
  if (s.hold > 0 && need) {
    g.color(20, 16, 30, 220); g.fill(x - 32, y - 62, 64, 9);
    g.color(255, 214, 110); g.fill(x - 30, y - 60, 60 * Math.min(1, s.hold / need), 5);
  }
  if (me?.fall > 0) { g.color(0, 0, 0, 255 - me.fall * 4); g.fill(0, 0, W, H); }
  const goal = Y.goal(ws, viewer);
  if (goal) {
    const dx = goal[0] - viewer.x, dy = goal[1] - viewer.y, d = Math.hypot(dx, dy);
    if (d > 260) {
      const ux = dx / d, uy = dy / d, ax = x + ux * 190, ay = y + uy * 170;
      g.color(255, 210, 70);
      g.poly([ax + ux * 22, ax - uy * 12, ax + uy * 12], [ay + uy * 22, ay + ux * 12, ay - ux * 12]);
      g.label('STORY', ax, ay + 16, 1, rgb(255, 226, 130));
    }
  }
}
