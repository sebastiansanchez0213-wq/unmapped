// Ysmere: what stands in its streets and what moves there, what is hidden, and the quake. The houses are painted in
// ysmerehomes.js, the wall and the small things in ysmerethings.js, the floor, the moat and the square in ysmereground.js.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as Y from '../sim/ysmere.js';
import { THINGS } from '../sim/ysmereplan.js';
import { hash } from '../sim/tempusnoise.js';
import { rgb } from './g.js';
import { frame } from './gameart.js';
import { apart } from './apart.js';
import { picture, raw, rect, tone } from './dots.js';
import { paintFloor, standingFloor, silver, speck } from './ysmereground.js';
import { houseArt, ready, wheel, PAD, ROOFS, SILVER as SHEET, quarter, faded } from './ysmerehomes.js';
import { towerArt, thingArt, SPAN } from './ysmerethings.js';
import { wallIn } from './ysmerewall.js';
import { LEFT, TOP, RIGHT, BOTTOM, SEGS, wallAt } from '../sim/ysmereshape.js';
import { way, streets, closes } from './ysmerestreets.js';

const art = name => frame(`ysmere/${name}`, 1);
const onView = (x, y, w, h) => x < W && y < H && x + w > 0 && y + h > 0;

const MOAT = [[178, 124, 60], [201, 148, 76], [224, 178, 102]];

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
    box([74, 46, 32], -30, -6, 60, 6); box([108, 65, 41], -24, -12, 48, 6); box([152, 102, 61], -18, -18, 30, 6); box([182, 130, 77], -12, -24, 18, 6); box([74, 46, 32], -42, -6, 6, 6); box([108, 65, 41], 36, -12, 6, 6);
    if ((Math.trunc(clock / 40) + p.i * 3) % 7 === 0) box([255, 240, 170], 0, -24, 6, 6);
  } else if (p.kind === 0) {
    const bob = Math.round(Math.sin(clock * 0.07 + p.i) * 3);
    g.color(150, 220, 255, 60); g.oval(x - 20, y - 8, 40, 14);
    HIDDEN[0].forEach((row, r) => [...row].forEach((c, i) => { if (KEY_TONE[c]) box(KEY_TONE[c], -18 + i * 3, -58 + r * 3 + bob, 3, 3); }));
  } else { // inside this home
    g.color(255, 214, 110, 90 + 60 * Math.sin(clock * 0.1)); g.fill(x - 20, y - 60, 40, 40);
    g.label('SEARCH (HOLD E)', x, y - 72, 1, rgb(255, 226, 130));
  }
}

/** While time stands still (the Pause, or the moment it catches in a jump) the clocks and the people of the city do too. */
let held = 0;
const still = (ws, clock) => (ws.freeze || ws.ys.halt > 0 ? held || clock : (held = clock));
/** What stands in his ring is out of the way while you fight him: a box in px, by its nearest side. */
const inRing = (ws, x0, y0, x1, y1) => { const b = ws.freeze?.boss; return !!b && Math.hypot(Math.max(x0 - b.cx, 0, b.cx - x1), Math.max(y0 - b.cy, 0, b.cy - y1)) < 500; };

/** The ground of the city, before anything that stands up. */
export function paintYsmere(g, ws, camX, camY, clock) {
  const s = ws.ys, reach = Y.MOAT_IN + Y.MOAT_W + 300; clock = still(ws, clock);
  g.ctx.imageSmoothingEnabled = false; // the game's pixels stay square
  if (!onView(Y.BOX.x - 900 - camX, Y.BOX.y - reach - camY, Y.BOX.w + 900 + reach, Y.BOX.h + 2 * reach)) return;
  prepare(s, { x: camX + W / 2, y: camY + H / 2 });
  paintFloor(g, s, camX, camY, clock);
  g.label('YSMERE', Y.CITY_X - 130 - camX, Y.GATE_Y - 150 - camY, 2, rgb(240, 226, 190));
  Y.pieces(s).forEach((p, i) => apart(`ys piece ${i}`, () => lies(g, s, p, camX, camY, clock)));
  for (const h of s.holes) hole(g, s, h, camX, camY, clock);
  if (s.quake > 0 && !ws.freeze) cracks(g, s, camX, camY);
}

const HOLE_TONE = [[108, 65, 41], [74, 50, 38], [40, 30, 28], [18, 14, 16], [8, 6, 10], [160, 130, 255]];
function hole(g, s, h, camX, camY, clock) {
  const f = Y.holeOpen(s, h, clock), r = h[2] * f;
  if (f <= 0.03 || !onView(h[0] - camX - r * 1.3, h[1] - camY - r, r * 2.6, r * 2)) return;
  [1.14, 1, 0.8, 0.58, 0.34, 0.16].forEach((k, layer) => {
    const c = rgb(...HOLE_TONE[layer]);
    for (let v = -r * 0.66; v < r * 0.66; v += 6) for (let u = -r * 1.2; u < r * 1.2; u += 6) if (Y.holeIn(h[4], u / (r * k), v / (r * 0.55 * k))) speck(g, h[0] + u, h[1] + v, camX, camY, c);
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
      speck(g, x, y, camX, camY, t / 6 % 3 === 0 ? '#46362a' : '#1a1412');
    }
  }
}

// ---- what stands up ----

const D = 6, TAU = Math.PI * 2, U = Y.O[0] * D, V = Y.O[1] * D; // a dot, and the city's corner
let rest = 0;
/** Paints the houses of an age one by one, the nearest first, with a rest after each, so that no frame has a whole street to paint. */
function prepare(s, who) {
  if (rest-- > 0) return; let best = null, near = 1e9; const began = performance.now();
  for (const h of Y.housesOf(s.era)) if (!ready(h, s.era)) { const d = Math.hypot(U + (h[1] + h[3] / 2) * D - who.x, V + h[2] * D - who.y); if (d < near) { near = d; best = h; } }
  if (best) { houseArt(best, s.era); rest = Math.ceil((performance.now() - began) / 4); } else rest = 50;
}

const BELL = [2, 4, 6, 6, 6, 8, 10], cog = f => picture(`ysmere cog ${f}`, 26, 26, () => wheel(13, 13, 11, f / 6 * TAU / 12, '#9a6a3c'));
/** What moves on a picture whose corner is at (X, Y0): the hands of its clocks, its pendulum, its bell, its cog, its sand and its smoke. */
function moves(ctx, marks, X, Y0, clock, n) {
  const dot = (x, y, c, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(X + x * D, Y0 + y * D, w * D, h * D); };
  const hand = (x, y, a, l) => { for (let t = 0; t <= l; t += 0.5) dot(x + Math.round(Math.cos(a) * t), y + Math.round(Math.sin(a) * t), '#33202a'); };
  for (const [what, x, y, r] of marks) {
    if (what === 'clock' || what === 'stopped') { // they all agree; in the ruin they stopped in the same minute
      const min = what === 'clock' ? Math.floor(clock / 50) + 608 : 262; hand(x, y, min / 60 * TAU - TAU / 4, r * 0.72 - 0.4); hand(x, y, min / 720 * TAU - TAU / 4, r * 0.48);
    } else if (what === 'pendulum') { const a = Math.sin(clock * 0.055 + n) * 0.2, bx = x + Math.round(Math.sin(a) * r); for (let t = 1; t < r; t++) dot(x + Math.round(Math.sin(a) * t), y + t, '#c08c38'); dot(bx - 1, y + r - 1, '#d6a03c', 3, 3); dot(bx - 1, y + r - 1, '#f8dc8e', 2, 1); }
    else if (what === 'stream') { for (let v = y; v < r; v++) if (((v - Math.floor(clock / 4)) % 5 + 5) % 5) dot(x, v, v % 2 ? '#e8bc6c' : '#cf9a4c'); }
    else if (what === 'bell') { const f = Math.sin(clock * 0.045 + n) * 2.6; dot(x - 4, y, '#5e3c2c', 8, 1); BELL.forEach((w, i) => { const u = x - w / 2 + Math.round(f * i / 7); dot(u, y + 1 + i, '#d6a03c', w); dot(u, y + 1 + i, '#f8dc8e'); dot(u + w - 1, y + 1 + i, '#9a6a2c'); }); dot(x + Math.round(f * 1.5), y + 8, '#7a5226', 2, 2); }
    else if (what === 'wheel') ctx.drawImage(cog(Math.floor(clock / 7) % 6), X + (x - 13) * D, Y0 + (y - 13) * D, 26 * D, 26 * D);
    else if (what === 'smoke') for (let k = 0; k < 3; k++) { const t = (clock + k * 45 + n * 17) % 135, a = ctx.globalAlpha; ctx.globalAlpha = a * 0.42 * (1 - t / 135); dot(x - 1 + Math.round(Math.sin(t * 0.045 + n) * 1.4 + t / 34), y - Math.floor(t / 8), '#f2e8dc', t > 50 ? 3 : 2, 2); ctx.globalAlpha = a; }
  }
}

const folk = [], WELLS = THINGS.filter(t => t[0] === 'well'), COUNTERS = THINGS.filter((t, i) => t[0] === 'stall' && hash(i, 4, 3) % 5 < 3);
/** The Lusk of the living ages, going to and fro along the streets; now and then one of them stops to look at something. */
function townsfolk(s, clock) {
  if (s.era === Y.RUIN) return [];
  const plan = s.era === Y.SILVER ? 1 : 0, look = plan * 6, out = [];
  folk[plan] ??= (() => { const all = streets(plan), long = all.map(n => way(plan, n).length), sum = long.reduce((a, b) => a + b, 0); return Array.from({ length: 64 }, (_, n) => { let at = (n + 0.5) / 64 * sum, i = 0; while (at > long[i]) at -= long[i++]; return { n, w: way(plan, all[i]), round: closes(plan, all[i]), at, side: (hash(n, 5, 3) % 100 / 100 - 0.5) * (plan ? 11 : 7), speed: 0.07 + (hash(n, 2, 3) % 60) / 700, back: hash(n, 6, 3) % 2 }; }); })();
  for (const p of folk[plan]) {
    const t = clock + p.n * 211, resting = t % 900 >= 660, len = p.w.length, gone = p.at + (Math.floor(t / 900) * 660 + Math.min(t % 900, 660)) * p.speed;
    let k = p.round ? gone % len : gone % (len * 2), back = p.round ? p.back : 0; if (!p.round && k >= len) { k = len * 2 - k; back = 1; } else if (back) k = len - k;
    const i = Math.max(0, Math.min(len - 1, Math.floor(k))), on = j => p.w[p.round ? (j + len) % len : Math.max(0, Math.min(len - 1, j))], a = on(i), b = on(i + 1), q = k - Math.floor(k), c = on(i - 5), d = on(i + 5), dx = d[0] - c[0], dy = d[1] - c[1], l = Math.hypot(dx, dy) || 1;
    let x = a[0] + (b[0] - a[0]) * q - dy / l * p.side, y = a[1] + (b[1] - a[1]) * q + dx / l * p.side;
    if (!plan) for (const [, u, v] of WELLS) { const e = x - u, f = y - v + 2, m = Math.hypot(e, f); if (m < 13) { x += e / (m || 1) * (13 - m); y += (f || 1) / (m || 1) * (13 - m); } } // round the well
    out.push({ x: U + x * D, y: V + y * D, right: Math.abs(dx) < 2 ? !!(p.n & 1) : dx > 0 !== !!back, look: p.n % 6 + look, frame: resting ? 16 : Math.trunc(clock / 3 + p.n) % 16 });
  }
  if (!plan) COUNTERS.forEach(([, x, y, n], i) => out.push({ x: U + (x + (n % 2 ? 9 : -8)) * D, y: V + (y + 5) * D, right: !(n % 2), look: (i * 5 + 2) % 6, frame: 16 })); // somebody is always buying something
  return out;
}

/** Everything in the city that stands up, as { y, draw } to be sorted with the people. */
export function standingYsmere(g, ws, camX, camY, clock, viewer) {
  const s = ws.ys, out = [], ctx = g.ctx, X = Math.round(camX), Y0 = Math.round(camY), era = s.era; clock = still(ws, clock);
  ctx.imageSmoothingEnabled = false;
  if (!onView(Y.BOX.x - 200 - camX, Y.BOX.y - 200 - camY, Y.BOX.w + 400, Y.BOX.h + 1000)) return out;
  /** A picture with its left side at `left` and its foot at `foot`, in dots of the city. You can see yourself through what you are behind. */
  const stand = (id, make, left, foot, w, h, deep, n = 0, see = true) => {
    const x = U + left * D - X, top = V + (foot - h) * D - Y0; if (inRing(ws, x + X, top + Y0, x + X + w * D, V + foot * D) || !onView(x, top - 60, w * D, h * D + 120)) return;
    const c = make(), y = V + (foot - c.foot) * D - Y0;
    out.push({ id, y: V + foot * D - 40, draw() {
      const hides = see && viewer && viewer.x - X > x + 50 && viewer.x - X < x + c.width * D - 50 && viewer.y + 24 < V + (foot - deep) * D + 6 && viewer.y - Y0 > y + 20;
      if (hides) ctx.globalAlpha *= 0.5;
      ctx.drawImage(c, x, y, c.width * D, c.height * D); if (c.marks.length) moves(ctx, c.marks, x, y, clock, n);
      if (hides) ctx.globalAlpha *= 2;
    } });
  };
  for (const [i, h] of Y.housesOf(era).entries()) { const k = Y.kindOf(h); stand(`ys house ${era} ${i}`, () => houseArt(h, era), h[1] - PAD, h[2], h[3] + PAD * 2, k.high + 14, k.deep, h[5]); }
  Y.thingsOf(era).forEach(([what, x, foot, n], i) => { const w = SPAN[what]; stand(`ys ${what} ${era} ${i}`, () => thingArt(what, n, era), x - (w >> 1), foot, w, 42, 3, n); });
  if (era !== Y.SILVER) {
    for (const q of wallIn(era, (camX - U) / D, (camY - V) / D, W / D, H / D)) out.push({ id: `ys wall ${q.id}`, y: V + q.foot * D - 40, draw: () => ctx.drawImage(q.c, U + q.x * D - X, V + q.y * D - Y0, q.c.width * D, q.c.height * D) });
    [...Y.GATE.map((t, k) => [t, 8 + k]), ...Y.TOWERS.map((t, k) => [t, k < 8 ? k : k + 2])].forEach(([t, k]) => stand(`ys tower ${era} ${k}`, () => towerArt(era, k, t), t[0] - (k === 9 ? 5 : 7), t[1], t[2] + 14, 74, t[3], k));
  } else for (const [variant, list] of [[0, Y.PILLARS], [1, Y.BRAZIERS]]) list.forEach((p, i) => { if (!inRing(ws, p.x - 30, p.y - 150, p.x + 30, p.y) && onView(p.x - 90 - camX, p.y - 230 - camY, 180, 240)) out.push({ id: `ys silver ${variant} ${i}`, y: p.y - 40, draw: () => silver(g, variant, p.x, p.y, camX, camY) }); });
  if (!ws.freeze?.boss) out.push(...standingFloor(g, s, camX, camY, clock, viewer));
  const lusk = art('lusk');
  for (const [n, l] of townsfolk(s, clock).entries()) {
    const x = Math.round(l.x - camX), y = Math.round(l.y - camY);
    if (!lusk || inRing(ws, l.x, l.y - 60, l.x, l.y) || !onView(x - 64, y - 144, 128, 160)) continue;
    out.push({
      id: `ys lusk ${n}`,
      y: l.y - 16,
      draw: () => {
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

/** The Archive's beam, the flames you have lit, the Heart, and the white flash of the ages turning. */
export function skyYsmere(g, ws, camX, camY, clock) {
  const s = ws.ys;
  if (s.era === Y.SILVER && !ws.freeze?.boss) {
    if (!s.gotCell) {
      const [, , foot, , door] = Y.ARCHIVE, mid = U + door * D + 3 - camX, tip = V + (foot - 144) * D - camY;
      if (mid > -60 && mid < W + 60 && tip > 0) for (const [wide, alpha] of [[30, 50], [18, 90], [6, 170]]) { g.color(255, 214, 110, alpha); g.fill(mid - wide / 2, 0, wide, tip); }
      g.label('THE ARCHIVE', mid, V + foot * D - camY - 192, 2, rgb(255, 226, 120));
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

}

// ---- on the planet's map
const CHART = { [Y.RUIN]: [null, '#6f8048', '#7d6a4a', '#a39c88', '#8b8576'], [Y.LUSK]: ['#d0a052', '#80594a', '#6f8048', '#b89f84', '#d9cbb0'], [Y.SILVER]: ['#b1bbce', '#54639a', '#5a7c98', '#a5b0d6', null] }; // moat, ground, patches, streets, wall
/** The city as it is now, one dot for every `size` pixels of the planet, and where its corner lies on the planet. */
export function cityChart(era, size) {
  const k = size / 6, out = Math.ceil((Y.MOAT_IN + Y.MOAT_W) / size) + 1, L = Math.floor(LEFT / k) - out, T = Math.floor(TOP / k) - out, w = Math.ceil(RIGHT / k) + out - L, h = Math.ceil(BOTTOM / k) + out - T, [moat, ground, patch, street, wall] = CHART[era], plan = era === Y.SILVER ? 1 : 0, dot = (u, v, c) => raw(Math.floor(u / k) - L, Math.floor(v / k) - T, c);
  const c = picture(`ysmere chart ${era} ${Math.round(size)}`, w, h, () => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const px = U + (x + L + 0.5) * size, py = V + (y + T + 0.5) * size; if (moat && Y.inMoat(px, py)) raw(x, y, hash(x >> 2, y, 978) < 0.3 ? tone(moat, -0.14) : moat); else if (!Y.cityDist(px, py)) raw(x, y, hash(x >> 1, y >> 1, 977) < 0.24 ? patch : ground); }
    for (const n of streets(plan)) for (const [u, v] of way(plan, n)) dot(u, v, street);
    rect(Math.round(292 / k) - L - 2, Math.round(248 / k) - T - 1, 5, 3, tone(street, 0.2));
    if (wall) { for (const s of SEGS) if (wallAt(era, s.from + s.len / 2) < 2) for (let q = 0; q < s.len; q++) dot(s.x + (s.dx * q - s.dy * 4) / s.len, s.y + (s.dy * q + s.dx * 4) / s.len, wall); for (const [x, foot, wide] of Y.TOWERS) { dot(x + wide / 2, foot - 4, tone(wall, 0.3)); dot(x + wide / 2, foot - 4 - k, tone(wall, 0.12)); } }
    for (const [, left, foot, wide] of [...Y.housesOf(era)].sort((a, b) => a[2] - b[2])) { const x = Math.round(left / k) - L, y = Math.round(foot / k) - T, n = Math.max(2, Math.round(wide / k)), roof = plan ? SHEET : ROOFS[quarter(left + wide / 2, foot)][0], q = era === Y.RUIN ? faded(roof) : roof; rect(x, y - 2, n, 1, tone(q, 0.16)); rect(x, y - 1, n, 1, q); }
  });
  return [c, U + L * size, V + T * size];
}
