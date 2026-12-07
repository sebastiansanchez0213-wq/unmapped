// Slant on screen: THE HOURGLASS WALL, a desert that lies on its side. Everything here is drawn the ordinary way, in the world's own
// directions; the screen then turns the whole picture a quarter (primerscreen.js drawTurned), so houses lie on their sides, sandfalls
// run across the screen, and ladders hang sideways. The names, the notices and the dialogue are turned with it (primerscreen
// sidewaysUi, and shadeSlant here, which draws inside the turned picture). The people are POURLINGS: no legs and no arms, a drift of
// living sand round a glass heart; they pour from place to place, pool to rest, and rise into an hourglass to talk. Square pixels only.
// (Rules and numbers: sim/slant.js.)

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as M from '../sim/slant.js';
import { hash, noise } from '../sim/smallplanet.js';
import { rgb } from './g.js';
import { cachedPixels } from './planetdraw.js';

let ANG = -Math.PI / 2; // how far the camera is turned now (0 once the Turnglass has turned)
export const setSlantAngle = a => { ANG = a; };
export const turnSlant = ws => !ws.turned;

const C = (r, g, b) => rgb(r, g, b);
const SKY = [C(12, 14, 34), C(20, 20, 46), C(32, 26, 58), C(46, 32, 66)];
const DUNE = [[C(214, 176, 112), C(206, 166, 102), C(222, 186, 122)], [C(196, 150, 92), C(188, 142, 86), C(206, 160, 100)]];
const STREET = [C(236, 212, 164), C(226, 200, 152)];
const OASIS = [C(96, 150, 120), C(84, 138, 112)];
const STRATA = [C(184, 98, 64), C(160, 82, 56), C(204, 120, 78), C(132, 66, 52), C(222, 150, 96), C(150, 84, 70)];
const LIP = [C(244, 224, 176), C(228, 196, 146)];
const LIT = [255, 214, 120], DARKWIN = [60, 36, 40];

const box = (g, x, y, w, h, c) => { g.color(c[0], c[1], c[2], c[3]); g.fill(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const dark = (c, k) => c.map(v => Math.round(v * k));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---- the ground ----

function colourAt(ws, i, j) {
  const x = i * 24 + 12, y = j * 24 + 12, b = Math.floor((y - 400) / M.BAND), off = y - 400 - b * M.BAND;
  if (x < 200 || x > M.MW - 200 || y < M.Y0(0) + 40 || y > M.Y0(4) + M.LEDGE) { // the night sky beyond the rim
    const h = hash(i, j, 951);
    return h > 0.985 ? C(255, 236, 190) : h > 0.96 ? C(120, 110, 170) : SKY[Math.min(3, Math.floor(noise(x / 500, y / 500, 953) * 4))];
  }
  if (off >= M.LEDGE) { // the cliff face: sandstone strata that run along the wall
    if (M.ladderAt(b, x)) return Math.abs(x - M.LADDERS[b].find(l => Math.abs(x - l) < 70)) > 56 ? C(90, 50, 44) : C(40, 24, 30);
    const k = Math.floor(off / 30), n = hash(Math.floor(x / 260), k, 955), grain = hash(i, j, 956);
    return STRATA[grain > 0.9 ? 4 : n > 0.7 ? 2 : n > 0.4 ? 0 : n > 0.2 ? 1 : 3];
  }
  if (off > M.LEDGE - 26) return off > M.LEDGE - 14 ? LIP[1] : LIP[0]; // the lip of the terrace
  const town = M.townOf(x, y), street = Math.abs(off - 560) < 100 && town;
  if (street) return STREET[(i + j) & 1];
  if (noise(x / 380, y / 380, 957) > 0.7 && !town) return OASIS[hash(i, j, 958) > 0.5 ? 0 : 1]; // a patch of glassbloom scrub
  const ripple = Math.floor(noise(x / 700, y / 150, 959) * 5 + y / 48) & 1; // wind ripples along the dune
  return DUNE[ripple][hash(i, j, 960) > 0.9 ? 2 : hash(i, j, 961) > 0.5 ? 0 : 1];
}

/** A sheet of falling sand: a column `len` long and `w` wide at (x, y), the grains moving down it (+y, toward the wall). */
function sandfall(g, x, y, w, len, clock, seed, tint = [236, 190, 120]) {
  const n = Math.round(w * len / 260);
  for (let k = 0; k < n; k++) {
    const sp = 1.2 + hash(k, seed, 981) * 2.6, gy = (hash(k, seed, 982) * len + clock * sp) % len, gx = x + hash(k, seed, 983) * w + Math.sin(gy / 40 + k) * 2;
    const a = 90 + Math.floor(hash(k, seed, 984) * 140);
    g.color(tint[0], tint[1] - Math.floor(hash(k, seed, 985) * 40), tint[2] - Math.floor(hash(k, seed, 986) * 50), a);
    g.fill(Math.round(gx), Math.round(y + gy), 3, 3 + (sp > 2.4 ? 3 : 0));
  }
  g.color(tint[0], tint[1], tint[2], 26); g.fill(Math.round(x), Math.round(y), Math.round(w), Math.round(len));
}

function wall(g, ws, cx, cy, clock) {
  const x0 = cx - 60, x1 = cx + W + 60, y0 = cy - 60, y1 = cy + H + 60;
  for (let b = Math.max(0, Math.floor((y0 - 400) / M.BAND)); b <= Math.min(4, Math.floor((y1 - 400) / M.BAND)); b++) {
    const top = M.Y0(b) + M.LEDGE;
    // ladders: two rails and the rungs between them, running across the wall
    for (const lx of M.LADDERS[b] ?? []) {
      if (lx < x0 - 60 || lx > x1 + 60 || b > 3) continue;
      box(g, lx - 52 - cx, top - cy, 8, M.WALL, [170, 120, 76]); box(g, lx + 44 - cx, top - cy, 8, M.WALL, [170, 120, 76]);
      for (let r = 6; r < M.WALL; r += 30) box(g, lx - 44 - cx, top + r - cy, 88, 6, [232, 190, 120]);
    }
    if (b > 3) continue;
    // lit dwellings cut into the cliff face, hung sand-pots, and ropes across and down it
    for (let i = Math.floor(x0 / 210); i <= Math.floor(x1 / 210); i++) {
      const x = i * 210 + 40 + hash(i, b, 961) * 90, h = hash(i, b, 962);
      if (M.ladderAt(b, x) || M.LADDERS[b].some(l => Math.abs(x - l) < 110) || x < 240 || x > M.MW - 240) continue;
      const sx = x - cx, sy = top - cy;
      if (h < 0.3) { // a doorway cut into the rock, a lit window and a flapping awning
        box(g, sx - 28, sy + 70, 56, 90, [44, 22, 28]); box(g, sx - 22, sy + 66, 44, 8, [44, 22, 28]);
        const lit = Math.floor(clock / 40 + h * 40) % 19 !== 0;
        box(g, sx - 16, sy + 90, 32, 24, lit ? LIT : DARKWIN); box(g, sx - 2, sy + 90, 4, 24, [90, 52, 44]);
        box(g, sx - 34, sy + 160, 68, 8, [200, 140, 96]);
        const fl = Math.round(Math.sin(clock / 14 + h * 9) * 4);
        for (let s = 0; s < 4; s++) box(g, sx - 36 + s * 18 + fl * (s % 2), sy + 52, 18, 10, s % 2 ? [240, 220, 190] : [210, 80, 70]);
      } else if (h < 0.5) { // a sand-pot that hangs on a rope from the terrace, trickling
        const w = 52 + Math.floor(h * 60), d = 120 + Math.floor(h * 120), pc = [[190, 110, 76], [86, 150, 150], [214, 170, 90]][Math.floor(hash(i, b, 963) * 3)];
        box(g, sx - 2, sy, 4, d - 40, [170, 130, 90]);
        box(g, sx - w / 2, sy + d - 54, w, 54, pc); box(g, sx - w / 2 + 8, sy + d - 44, w - 16, 20, dark(pc, 0.8));
        box(g, sx - 10, sy + d - 40, 20, 14, LIT); box(g, sx - w / 2 - 6, sy + d - 10, w + 12, 8, dark(pc, 0.6));
        for (let k = 0; k < 5; k++) box(g, sx - 2, sy + d + ((clock * 2 + k * 19) % 80), 3, 4, [236, 196, 130, 200 - k * 30]);
      } else if (h < 0.62) { // a rope and its knots, straight down the wall
        box(g, sx - 3, sy, 6, M.WALL, [200, 160, 104]);
        for (let r = 20; r < M.WALL; r += 44) box(g, sx - 6, sy + r, 12, 8, [240, 206, 136]);
      }
    }
    // the sandfalls: over the terrace and the cliff, until the pour-stone sends them down the wall
    for (let k = Math.floor(x0 / 520); k <= Math.floor(x1 / 520); k++) {
      const sx = k * 520 + 100 + hash(k, b, 991) * 280, w = 46 + Math.floor(hash(k, b, 992) * 4) * 12;
      if (sx < 240 || sx > M.MW - 240 || M.LADDERS[b].some(l => Math.abs(sx - l) < 160)) continue;
      const stone = ws.stones?.[b] || b > 2 ? true : false;
      if (!stone) sandfall(g, sx - cx, M.Y0(b) + 60 - cy, w, M.LEDGE - 60, clock, k * 7 + b);
      sandfall(g, sx - cx, top - cy, w, M.WALL, clock, k * 7 + b + 40, [244, 206, 140]);
    }
    // a long rope strung along the wall
    const ry = top + 40 + (b % 3) * 70;
    box(g, x0 - cx, ry - cy, x1 - x0, 6, [224, 184, 120]); box(g, x0 - cx, ry + 8 - cy, x1 - x0, 3, [140, 100, 64]);
    for (let k = Math.floor(x0 / 90); k <= Math.floor(x1 / 90); k++) box(g, k * 90 - cx, ry - 6 - cy, 6, 18, [250, 216, 146]);
  }
}

function blown(g, cx, cy, clock) { // sand on the wind: long grains that streak toward the wall, the way everything falls
  for (let k = 0; k < 60; k++) {
    const bx = hash(k, 1, 971) * (W + 200), by = hash(k, 2, 971) * (H + 200);
    const x = ((bx + clock * (0.2 + hash(k, 3, 971) * 0.3)) % (W + 200)) - 100, y = ((by + clock * (1.4 + hash(k, 4, 971) * 2.2)) % (H + 200)) - 100;
    g.color(246, 220, 170, 50 + Math.floor(hash(k, 5, 971) * 80)); g.fill(Math.round(x), Math.round(y), 2, 6 + Math.floor(hash(k, 6, 971) * 10));
  }
}

export function paintSlant(g, ws, cx, cy, clock) {
  cachedPixels(g, `slantd${ws.turned ? 1 : 0}`, 24, cx, cy, (i, j) => colourAt(ws, i, j));
  wall(g, ws, cx, cy, clock);
  blown(g, cx, cy, clock);
}

// ---- houses ----

const HUES = [[214, 150, 96], [96, 160, 156], [200, 112, 84], [226, 190, 120], [150, 110, 160], [120, 170, 110]];
const GLASS = [150, 220, 224];
function house(g, h, x, y, clock, viewer) {
  const w = h.hw * 2, T = h.tall + 30, hue = HUES[(h.town * 2 + h.kind + Math.floor(h.x / 330)) % 6], d1 = dark(hue, 0.8), d2 = dark(hue, 0.56);
  const glow = [[255, 214, 120], [150, 255, 210], [255, 160, 210]][(h.kind + h.town) % 3], blink = Math.floor(clock / 24 + h.x) % 5 === 0;
  box(g, x - w / 2 - 10, y - 4, w + 20, 12, [0, 0, 0, 70]);
  if (h.kind === 0) { // an hourglass house: two glass bulbs and a neck, sand running down inside it, a door at the foot
    const bw = w * 1.05, bh = T * 0.46, neck = 16;
    const bulb = (top, flip) => { for (let r = 0; r < 8; r++) { const f = flip ? r / 7 : 1 - r / 7, ww = neck + (bw - neck) * Math.pow(f, 0.8); box(g, x - ww / 2, top + r * bh / 8, ww, bh / 8 + 1, r % 2 ? GLASS : dark(GLASS, 0.86)); } };
    bulb(y - bh * 2 - neck, true); bulb(y - bh, false); box(g, x - 8, y - bh - neck, 16, neck + 2, dark(GLASS, 0.7));
    const level = 0.55 + 0.25 * Math.sin(clock / 400 + h.x), ww = bw * 0.72;
    for (let r = 0; r < 4; r++) box(g, x - ww * (1 - r * 0.2) / 2, y - 6 - r * 10, ww * (1 - r * 0.2), 10, [226, 180, 110]); // the heap in the lower bulb
    sandfall(g, x - 5, y - bh - neck, 10, neck + bh * (1 - level) * 0.8, clock, h.x);
    box(g, x - 40, y - bh * 2 - neck - 8, 80, 10, d2); box(g, x - 40, y - 8, 80, 10, d2); // the caps
    for (const k of [-1, 1]) box(g, x + k * w * 0.18 - 8, y - bh * 1.55, 16, blink ? 8 : 20, glow);
    box(g, x - 14, y - 40, 28, 40, [40, 20, 30]);
  } else if (h.kind === 1) { // a dune-dome of sand-brick bands, a door arch and a sail on a pole
    [0.62, 0.84, 0.96, 1, 0.96, 0.84, 0.6, 0.3].forEach((f, i) => box(g, x - w * f / 2, y - T * 0.7 * (i + 1) / 8, w * f, T * 0.7 / 8 + 1, i % 2 ? hue : d1));
    for (const k of [-1, 0, 1]) box(g, x + k * w * 0.26 - 7, y - T * 0.46, 14, 18, k === 0 && blink ? DARKWIN : glow);
    box(g, x - 16, y - 44, 32, 44, [40, 20, 30]); box(g, x - 10, y - 54, 20, 12, [40, 20, 30]);
    box(g, x + w * 0.2, y - T * 0.7 - 70, 5, 72, d2);
    const fl = Math.round(Math.sin(clock / 9 + h.x) * 6);
    for (let s = 0; s < 6; s++) box(g, x + w * 0.2 + 5, y - T * 0.7 - 70 + s * 6, 38 - s * 5 + fl * (s / 5), 6, s % 2 ? [236, 226, 200] : [210, 80, 70]);
  } else if (h.kind === 2) { // a ziggurat: three terraces with striped awnings, lamps and a ladder up the side
    for (let i = 0; i < 3; i++) {
      const fw = w * (1 - i * 0.26), fy = y - (i + 1) * T / 3.4;
      box(g, x - fw / 2, fy, fw, T / 3.4 - 2, i % 2 ? hue : d1); box(g, x - fw / 2 - 4, fy - 2, fw + 8, 6, d2);
      for (let s = 0; s < 5; s++) box(g, x - fw / 2 + s * fw / 5, fy + 14, fw / 5, 10, s % 2 ? [240, 224, 190] : [200, 84, 70]);
      box(g, x - fw * 0.28, fy + 30, 14, 14, i === 1 && blink ? DARKWIN : glow); box(g, x + fw * 0.16, fy + 30, 14, 14, glow);
    }
    for (let r = 0; r < T; r += 16) box(g, x + w / 2 + 4, y - r - 8, 18, 4, [214, 170, 110]);
    box(g, x - 15, y - 42, 30, 42, [40, 20, 30]);
  } else if (h.kind === 3) { // a chime tower: tall, a little crooked, glass chimes that swing and a ramp winding up it
    const tw = w * 0.56, lean = Math.round(Math.sin(clock / 90 + h.x) * 3);
    for (let r = 0; r < 10; r++) box(g, x - tw / 2 + lean * r / 10, y - T * 1.15 * (r + 1) / 10, tw - r * 2, T * 1.15 / 10 + 1, r % 2 ? hue : d1);
    for (let r = 0; r < 5; r++) box(g, x - tw / 2 - 12 + (r % 2) * (tw + 12), y - 40 - r * T * 0.2, 14, 6, [236, 200, 140]);
    for (let k = 0; k < 5; k++) { const sw = Math.round(Math.sin(clock / 11 + k * 1.3 + h.x) * 5); box(g, x - tw / 2 - 18 + k * (tw + 36) / 4 + lean, y - T * 1.15 - 10, 2, 22, d2); box(g, x - tw / 2 - 22 + k * (tw + 36) / 4 + sw + lean, y - T * 1.15 + 10, 10, 18, GLASS); }
    box(g, x - 10, y - T * 0.76, 20, 22, blink ? DARKWIN : glow); box(g, x - 12, y - 38, 24, 38, [40, 20, 30]);
  } else { // a sundial home: a low house under one huge needle, its shadow sweeping round
    box(g, x - w / 2, y - T * 0.42, w, T * 0.42, hue); box(g, x - w / 2, y - T * 0.42, w, 10, d2); box(g, x - w / 2 + 8, y - T * 0.42 + 14, w - 16, T * 0.42 - 20, d1);
    for (const k of [-1, 1]) box(g, x + k * w * 0.26 - 8, y - T * 0.3, 16, 18, glow);
    box(g, x - 14, y - 38, 28, 38, [40, 20, 30]);
    box(g, x - 5, y - T * 1.1, 10, T * 0.7, [236, 226, 204]); box(g, x - 8, y - T * 1.1 - 8, 16, 10, [236, 226, 204]);
    const a = clock / 260 + h.x, sh = Math.round(Math.cos(a) * w * 0.7);
    for (let s = 0; s < 8; s++) box(g, x + sh * s / 8 - 4, y - T * 0.42 + 2 + s * 2, 10, 4, [60, 40, 60, 90]);
    void viewer;
  }
}

// ---- the Pourlings ----

const LOOKS = [[[226, 180, 116], [196, 146, 84], [255, 120, 150]], [[210, 170, 130], [170, 124, 92], [120, 220, 200]], [[240, 206, 140], [210, 170, 100], [255, 200, 90]],
  [[200, 150, 110], [160, 110, 80], [190, 130, 255]], [[230, 196, 160], [190, 150, 120], [130, 200, 255]], [[218, 160, 110], [182, 120, 80], [255, 160, 110]],
  [[240, 224, 176], [200, 180, 130], [160, 255, 160]], [[190, 150, 120], [150, 116, 96], [255, 110, 110]]];
const labels = new Map();

/** A Pourling: a mound of living sand, grains flickering over it, round a glass heart; near you it rises into an hourglass. */
function pourling(g, wx, wy, cx, cy, look, face, scale, clock, viewer, id, name, moving = true) {
  const x = wx - cx, y = wy - cy, L = LOOKS[look % 8], P = 4 * scale;
  const dx = (viewer?.x ?? wx) - wx, dy = (viewer?.y ?? wy) - wy, near = Math.hypot(dx, dy);
  const rise = clamp((300 - near) / 180, 0, 1), flow = moving ? Math.sin(clock / 22 + look) : 0;
  const rows = Math.round(5 + rise * 7), hh = rows * P;
  box(g, x - 30 * scale, y - 3, 60 * scale, 8, [0, 0, 0, 60]);
  for (let r = 0; r < rows; r++) {
    const t = r / (rows - 1), pinch = rise > 0.5 ? 1 - 0.55 * Math.exp(-Math.pow((t - 0.55) * 5, 2)) : 1; // the neck of the hourglass
    const half = Math.round((7 * Math.pow(1 - t, 0.7) + 2.2 + (rise > 0.5 ? 2.5 * t : 0)) * pinch * scale), sway = Math.round(flow * t * 3 * scale) * P / 4;
    for (let c = -half; c <= half; c++) {
      const hv = hash(c + 40, r, look * 13 + Math.floor(clock / 7 + c * 3 + r));
      if (hv < 0.14 && Math.abs(c) < half) continue; // a gap: grains in motion
      box(g, x + c * P / 2 + sway, y - (r + 1) * P, P / 2 + 1, P, hv > 0.85 ? [255, 240, 200] : (c + r) & 1 ? L[0] : L[1]);
    }
  }
  const hy = y - hh - 12 * scale + Math.round(Math.sin(clock / 14 + look * 2) * 3), look2 = clamp(dx / 120, -1, 1); // the heart: a glass bead that floats
  box(g, x - 7 * scale, hy - 7 * scale, 14 * scale, 14 * scale, dark(L[2], 0.7)); box(g, x - 5 * scale, hy - 5 * scale, 10 * scale, 10 * scale, L[2]);
  box(g, x - 3 * scale, hy - 5 * scale, 4 * scale, 3 * scale, [255, 255, 255, 190]);
  for (const e of [-2, 1]) box(g, x + (e * 2 + look2 * 2) * scale, hy - 1 * scale, 2 * scale, 3 * scale, [24, 14, 30]); // two small eyes in it, that follow you
  for (let k = 0; k < 3; k++) { const a = clock / 18 + k * 2.1 + look; box(g, x + Math.cos(a) * 13 * scale, hy + Math.sin(a) * 5 * scale, 3 * scale, 3 * scale, L[0]); } // grains that orbit it
  for (let k = 0; k < 4; k++) box(g, x - face * (8 + k * 5) * scale, y - 4 - ((clock * 1.6 + k * 11) % 26) * 0.4, 2 * scale, 2 * scale, [L[0][0], L[0][1], L[0][2], 160 - k * 30]); // a trickle falling off it
  if (name) labels.set(id, { x: wx, y: wy - hh - 36 * scale, text: name, col: '#ffe9b8' });
}

/** A dune-skipper: a flat glass-winged ray that skims over the sand, flapping. */
function skipper(g, x, y, face, clock, k) {
  const flap = Math.sin(clock / 7 + k * 2), hov = Math.round(Math.sin(clock / 19 + k) * 6) + 20;
  box(g, x - 24, y - 3, 48, 8, [0, 0, 0, 55]);
  for (let r = -5; r <= 5; r++) {
    const wing = 5 - Math.abs(r), len = Math.round(wing * 6 + flap * 5 * (wing / 5));
    box(g, x - len / 2 + face * (5 - Math.abs(r)) * 2, y - hov + r * 4, len, 4, (r + k) & 1 ? [170, 226, 226] : [136, 200, 208]);
  }
  box(g, x - 4 + face * 6, y - hov - 2, 8, 8, [250, 214, 120]); box(g, x + face * 8 - 2, y - hov, 2, 3, [30, 20, 30]);
  for (let s = 0; s < 3; s++) box(g, x - face * (14 + s * 6), y - hov + 2 + s, 3, 3, [236, 200, 130, 180 - s * 50]);
}

// ---- the things ----

const SIGHT = [
  (g, x, y, clock) => { box(g, x - 40, y - 30, 80, 30, [196, 150, 112]); box(g, x - 30, y - 90, 60, 60, [226, 186, 140]); box(g, x - 8, y - 70, 16, 40, [44, 22, 30]); // chapel
    const sw = Math.round(Math.sin(clock / 12) * 8); box(g, x + 30, y - 66, 6, 24, [90, 66, 50]); box(g, x + 28 + sw, y - 44, 30, 30, [240, 200, 100]); },
  (g, x, y, clock) => { box(g, x - 90, y - 70, 10, 70, [170, 120, 80]); box(g, x + 80, y - 70, 10, 70, [170, 120, 80]); // rope harp
    for (let k = 0; k < 4; k++) box(g, x - 80, y - 66 + k * 6 + Math.round(Math.sin(clock / 5 + k) * 2), 160, 3, [240, 214, 150]); },
  (g, x, y) => { box(g, x - 80, y - 30, 160, 30, [190, 96, 90]); box(g, x - 56, y - 100, 112, 70, [214, 120, 108]); box(g, x - 56, y - 100, 112, 12, [130, 60, 66]); box(g, x - 30, y - 12, 60, 8, [255, 224, 110]); }, // hat
  (g, x, y) => { for (let k = 0; k < 5; k++) box(g, x - 80 + k * 32, y - 60 + Math.abs(k - 2) * 8, 10, 60 - Math.abs(k - 2) * 8, [244, 234, 214]); box(g, x - 90, y - 20, 180, 10, [230, 220, 196]); box(g, x + 84, y - 70, 24, 18, [244, 234, 214]); box(g, x + 92, y - 64, 8, 8, [60, 160, 200]); }, // whale ribs
  (g, x, y) => { box(g, x - 22, y - 8, 44, 8, [246, 246, 250]); box(g, x - 16, y - 34, 32, 28, [250, 250, 252]); box(g, x - 16, y - 34, 32, 8, [190, 120, 70]); box(g, x + 14, y - 28, 12, 14, [246, 246, 250]); }, // the cup
  (g, x, y) => { box(g, x - 14, y - 110, 6, 110, [190, 140, 96]); box(g, x + 8, y - 110, 6, 110, [190, 140, 96]); for (let k = 0; k < 9; k++) box(g, x - 8, y - 100 + k * 11, 16, 4, [230, 190, 130]); }, // the first ladder
];

/** A pour-stone: a standing stone with a ring of runes; turned, it glows and its sand runs off down the wall. */
function stone(g, x, y, on, clock) {
  box(g, x - 36, y - 4, 72, 10, [0, 0, 0, 70]);
  box(g, x - 26, y - 100, 52, 100, [150, 100, 84]); box(g, x - 20, y - 112, 40, 14, [170, 116, 96]); box(g, x - 26, y - 100, 8, 100, [120, 76, 66]);
  const c = on ? [150, 255, 190] : [255, 120, 90], pulse = 0.55 + 0.45 * Math.sin(clock / 9);
  for (let r = 0; r < 4; r++) box(g, x - 14 + (r % 2) * 6, y - 86 + r * 18, 18, 6, [c[0], c[1], c[2], Math.round((on ? 220 : 120 + 120 * pulse))]);
  if (on) { sandfall(g, x + 30, y - 90, 14, 90, clock, 77, [160, 240, 190]); g.color(150, 255, 190, 30); g.fill(x - 60, y - 130, 120, 130); }
}

function glass(g, ws, x, y, clock) { // the Turnglass: a great hourglass; four beads in a ring round its neck
  const spin = ws.turned ? Math.floor((clock - (ws.turnT ?? 0)) / 5) : 999, squash = spin < 60 ? Math.abs(Math.cos(spin * Math.PI / 60)) : 1;
  const R = 130, bh = R * 1.15 * Math.max(0.05, squash);
  box(g, x - 150, y + R + 30, 300, 14, [0, 0, 0, 80]);
  for (let r = 0; r < 12; r++) { // two bulbs: the upper one shrinks into the neck, the lower one flares out again
    const f = Math.pow(1 - r / 11, 0.85), ww = 22 + (R * 1.7 - 22) * f;
    box(g, x - ww / 2, y - 22 - (r + 1) * bh / 12, ww, bh / 12 + 1, r % 2 ? GLASS : dark(GLASS, 0.85));
    box(g, x - ww / 2, y + 22 + r * bh / 12, ww, bh / 12 + 1, r % 2 ? GLASS : dark(GLASS, 0.85));
  }
  box(g, x - R, y - 22 - bh - 12, 2 * R, 12, [120, 90, 70]); box(g, x - R, y + 22 + bh, 2 * R, 12, [120, 90, 70]); // the caps
  const lvl = ws.turned ? 0.2 + Math.min(0.6, spin / 160) : 0.12;
  for (let r = 0; r < 7; r++) box(g, x - (R * 1.5 - r * 18) / 2, y + 22 + bh - 10 - r * 10 * lvl * 6, R * 1.5 - r * 18, 10, [232, 184, 112]); // the heap
  sandfall(g, x - 5, y - 22, 10, 44 + bh * 0.4, clock, 5);
  g.color(110, 86, 74); g.fill(x - 26, y - 26, 52, 52);
  [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dx, dy], k) => { // the four bead sockets
    const have = ws.teeth > k || ws.turned;
    g.color(...(have ? [255, 214, 100] : [40, 24, 30])); g.fill(x + dx * 40 - 8, y + dy * 40 - 8, 16, 16);
  });
  if (ws.turned) { g.color(255, 230, 150, 90 + Math.floor(40 * Math.sin(clock / 10))); g.fill(x - 14, y - 14, 28, 28); }
}

export function standingSlant(g, ws, cx, cy, clock, viewer) {
  const out = [], on = (x, y, m = 160) => x > cx - m && x < cx + W + m && y > cy - m - 100 && y < cy + H + m + 300;
  for (const h of M.HOUSES) if (on(h.x, h.by, 240)) out.push({ id: `h${h.x},${h.by}`, y: h.by, draw: () => house(g, h, h.x - cx, h.by - cy, clock, viewer) });
  for (const n of M.NPCS) {
    const at = M.npcAt(n, ws.t ?? clock);
    if (!on(at.x, at.y)) continue;
    out.push({ id: `n${n.id}`, y: at.y, draw: () => pourling(g, at.x, at.y, cx, cy, n.look, at.face, 1.3, clock, viewer, `n${n.id}`, n.name, n.role === 'talk') });
  }
  const kid = ws.kid;
  if (on(kid.x, kid.y)) out.push({ id: 'kid', y: kid.y, draw: () => pourling(g, kid.x, kid.y, cx, cy, 3, 1, 0.8, clock, viewer, 'kid', 'ROLLO', kid.s === 1) });
  M.STRIDERS.forEach((_, k) => {
    const s = M.striderAt(k, ws.t ?? clock);
    if (on(s.x, s.y)) out.push({ id: `str${k}`, y: s.y, draw: () => skipper(g, s.x - cx, s.y - cy, s.face, clock, k) });
  });
  M.LAMPS.forEach((l, i) => {
    if (!on(l.x, l.y)) return;
    out.push({ id: `lamp${i}`, y: l.y, draw: () => {
      const x = l.x - cx, y = l.y - cy, lit = ws.lamps[i];
      box(g, x - 4, y - 120, 8, 120, [120, 80, 70]); box(g, x - 16, y - 8, 32, 8, [100, 66, 60]);
      box(g, x - 16, y - 146, 32, 30, lit ? [255, 224, 120] : [90, 66, 70]); box(g, x - 22, y - 154, 44, 8, [120, 80, 70]);
      if (lit) { g.color(255, 224, 120, 40); g.fill(x - 80, y - 190, 160, 140); for (let s = 0; s < 4; s++) box(g, x - 22 + ((clock * 0.6 + s * 14) % 44), y - 130 - ((clock + s * 20) % 30), 3, 3, [255, 240, 170, 200]); }
    } });
  });
  for (const m of M.MOSS) {
    if (ws.gone['m' + m.i] || !on(m.x, m.y)) continue;
    out.push({ id: `moss${m.i}`, y: m.y, draw: () => { // a glassbloom: a glass flower that rings
      const x = m.x - cx, y = m.y - cy, tw = Math.floor(clock / 14 + m.i) % 3;
      box(g, x - 3, y - 26, 6, 26, [90, 150, 120]); box(g, x - 16, y - 10, 14, 6, [90, 150, 120]); box(g, x + 4, y - 16, 14, 6, [90, 150, 120]);
      box(g, x - 14, y - 44 - tw, 28, 20, [170, 236, 236]); box(g, x - 8, y - 50 - tw, 16, 8, [210, 250, 250]); box(g, x - 4, y - 38 - tw, 8, 8, [255, 230, 150]);
      if (tw === 0) box(g, x + 14, y - 52, 4, 4, [255, 255, 255, 200]);
    } });
  }
  M.STONES.forEach((s, i) => { if (on(s.x, s.y, 200)) out.push({ id: `stone${i}`, y: s.y, draw: () => { stone(g, s.x - cx, s.y - cy, !!ws.stones?.[i], clock); labels.set(`stone${i}`, { x: s.x, y: s.y - 130, text: ws.stones?.[i] ? 'POUR-STONE: TURNED' : 'POUR-STONE (E)', col: ws.stones?.[i] ? '#b8ffd8' : '#ffb08a' }); } }); });
  M.SIGHTS.forEach((s, i) => { if (on(s.x, s.y, 200)) out.push({ id: `sight${i}`, y: s.y, draw: () => { SIGHT[i](g, s.x - cx, s.y - cy, clock); labels.set(`sight${i}`, { x: s.x, y: s.y - 120, text: ws.seen[i] ? s.name : '?', col: ws.seen[i] ? '#b8e0ff' : '#c8c0a8' }); } }); });
  if (on(M.WHEEL.x, M.WHEEL.y, 300)) out.push({ id: 'wheel', y: M.WHEEL.y + 60, draw: () => { glass(g, ws, M.WHEEL.x - cx, M.WHEEL.y - cy, clock); labels.set('wheel', { x: M.WHEEL.x, y: M.WHEEL.y - 230, text: 'THE TURNGLASS', col: '#ffd890' }); } });
  for (const t of M.TOWNS) {
    const mx = (t.x0 + t.x1) / 2, my = M.Y0(t.b) + 60;
    if (on(mx, my, 700)) out.push({ id: `town${t.b}`, y: 1e9, draw: () => labels.set(`town${t.b}`, { x: mx, y: my, text: t.name, col: '#ffffff', big: true }) });
  }
  return out;
}

export const bannerSlant = ws => `NOTCHES ${ws.notches}   BEADS ${ws.teeth}/4   STONES ${(ws.stones ?? []).filter(Boolean).length}/3${ws.turned ? '   THE WORLD IS UPRIGHT' : ''}`;

/** The names, drawn inside the turned picture (so they lie on their side with the things they belong to). */
export function shadeSlant(g, ws, px, py, clock, viewer) {
  for (const [id, l] of labels) {
    if (!viewer || Math.hypot(l.x - viewer.x, l.y - viewer.y) > 900) { if (viewer && Math.hypot(l.x - viewer.x, l.y - viewer.y) > 1400) labels.delete(id); continue; }
    const sx = W / 2 + (l.x - viewer.x), sy = H / 2 + (l.y - viewer.y);
    if (sx < -60 || sx > W + 60 || sy < -60 || sy > H + 60) continue;
    g.label(l.text, sx, sy, l.big ? 2 : 1, l.col);
  }
}
