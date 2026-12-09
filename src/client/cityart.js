import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { DEFS, ensure, qk } from '../sim/questkit.js';
import { cityView, folkAt, FOLK, COMP, WALL, GATE } from '../sim/citykit.js';
import { rgb } from './g.js';
import { textWidth } from './pixeltext.js';

// The civilization drawn: paved streets, the walls and gates of the compounds, every building in view, the doors you can go
// in by, and the residents on their rounds. One pixel size (3 px), hard squares only, nothing smooth.

const Q = 3;
const q = v => Math.round(v / Q) * Q;
const box = (g, c, x, y, w, h) => { g.color(...c); g.fill(q(x), q(y), Math.max(Q, q(w)), Math.max(Q, q(h))); };
const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
const dk = (c, k = 0.6) => c.map(v => Math.round(v * k));
const lt = (c, k = 0.35) => c.map(v => Math.round(v + (255 - v) * k));
const hsh = (a, b = 0) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// ---- buildings ----

function building(g, def, b, cx, cy, clock) {
  const c = def.city, d = c.districts[b.d], pal = def.pal, tint = d?.tint ?? pal.mid, style = c.style;
  const x = q(b.x0 - cx), y1 = q(b.y1 - cy), w = q(b.x1 - b.x0), ht = q(b.ht), fh = q(b.y1 - b.y0), x0 = x, ry = y1 - ht - fh;
  const wall = mix(pal.mid, tint, 0.55), roof = mix(pal.light, tint, 0.35), seed = b.seed;
  box(g, [0, 0, 0, 56], x - 6, y1 - 6, w + 12, 12);
  // roof, then the wall under it
  box(g, dk(roof, 0.7), x - 6, ry - 6, w + 12, fh + 6); box(g, roof, x, ry, w, fh);
  box(g, lt(roof, 0.25), x, ry, w, Q);
  box(g, dk(wall, 0.7), x, y1 - ht, w, ht); box(g, wall, x + Q, y1 - ht + Q, w - Q * 2, ht - Q * 2); box(g, dk(wall, 0.8), x, y1 - 12, w, 12);
  const cols = Math.max(2, Math.floor(w / 54)), step = w / cols;
  if (style === 'bone') {
    for (let i = 0; i < Math.floor(w / 24); i++) box(g, lt(roof, 0.4), x + 12 + i * 24, ry + 6, Q, fh - 12); // the ribs along the roof
    for (let i = 0; i < Math.floor(w / 15); i++) if (hsh(seed, i) < 0.8) box(g, roof, x + i * 15, ry - 9, Q * 2, 9 + Math.floor(hsh(seed, i + 40) * 3) * Q); // teeth along the edge
    for (let i = 0; i < cols; i++) {
      const wx = x + step * i + step / 2 - 9, lit = (Math.floor(clock / (40 + (seed + i) % 30)) + i + seed) % 5 !== 0;
      box(g, pal.ink, wx, y1 - ht + 18, 18, 36); box(g, pal.ink, wx + 3, y1 - ht + 12, 12, Q * 2); // an arched window
      if (lit) box(g, pal.glow, wx + 3, y1 - ht + 21, 12, 27);
      box(g, pal.light, wx + 6, y1 - ht + 18, Q, 30); // a rib across the glass
    }
    const sx = x + Math.round(w / 2) - 12; // a little skull above the door
    box(g, pal.light, sx, y1 - ht + 6, 24, 15); box(g, pal.ink, sx + 3, y1 - ht + 9, 6, 6); box(g, pal.ink, sx + 15, y1 - ht + 9, 6, 6); box(g, pal.ink, sx + 10, y1 - ht + 15, Q, Q * 2);
  } else if (style === 'skin') {
    for (let i = 0; i < Math.floor(w / 18); i++) box(g, lt(roof, 0.22 + 0.1 * (i % 2)), x + i * 18, ry - 6 - (i % 3 === 0 ? 3 : 0), 18, 9); // soft lobes along the edge
    for (let i = 0; i < Math.floor(w * fh / 700); i++) { const px = x + 9 + Math.floor(hsh(seed, i + 7) * (w - 24)), py = ry + 9 + Math.floor(hsh(seed, i + 70) * (fh - 24)); box(g, dk(roof, 0.55), px, py, 6, 6); box(g, dk(roof, 0.4), px + 1, py + 1, 4, 4); } // pores on the roof
    for (let i = 0; i < cols; i++) {
      const wx = x + step * i + step / 2 - 9, beat = 0.5 + 0.5 * Math.sin(clock / 30 + seed % 9 + i), lit = hsh(seed, i + 3) > 0.2;
      box(g, pal.ink, wx + 3, y1 - ht + 15, 12, 33); box(g, pal.ink, wx, y1 - ht + 21, 18, 21); // a round pore for a window
      if (lit) { box(g, beat > 0.5 ? pal.glow : mix(pal.glow, pal.warm, 0.5), wx + 6, y1 - ht + 21, 6, 21); box(g, pal.glow, wx + 3, y1 - ht + 27, 12, 9); }
    }
    for (let k = 0; k < 3; k++) box(g, lt(wall, 0.3), x + Math.round(w / 2) - 12 + k * 12 + Math.round(Math.sin(clock / 20 + k) * 3), y1 - 51, 3, 18); // cilia over the door
  } else {
    for (let i = 0; i < Math.floor(w / 30); i++) box(g, dk(roof, 0.8), x + 6 + i * 30, ry - 9, 18, 9); // the teeth of a gear along the roof
    const fx = x + Math.round(w / 2) - 21, fy = ry + Math.round(fh / 2) - 21, a = clock * 0.03 + seed % 7; // a clock face on the roof
    box(g, pal.ink, fx - 3, fy - 3, 48, 48); box(g, pal.light, fx, fy, 42, 42);
    box(g, pal.ink, fx + 18, fy + 18, 6, 6); for (let k = 0; k < 4; k++) box(g, pal.ink, fx + 18 + Math.round(Math.cos(a) * 6 * k), fy + 18 + Math.round(Math.sin(a) * 6 * k), Q, Q), box(g, pal.warm, fx + 18 + Math.round(Math.cos(a / 12) * 5 * (k % 3)), fy + 18 + Math.round(Math.sin(a / 12) * 5 * (k % 3)), Q, Q);
    for (let i = 0; i < cols; i++) {
      const wx = x + step * i + step / 2 - 9, lit = (Math.floor(clock / (60 + (seed + i) % 40)) + i + seed) % 4 !== 0;
      box(g, pal.ink, wx, y1 - ht + 18, 18, 24); if (lit) box(g, pal.glow, wx + 3, y1 - ht + 21, 12, 18);
      box(g, dk(wall, 0.6), wx - 3, y1 - ht + 42, 24, 6); // a ledge
    }
  }
  box(g, pal.ink, x + Math.round(w / 2) - 12, y1 - 33, 24, 33); box(g, dk(wall, 0.5), x + Math.round(w / 2) - 9, y1 - 30, 18, 30); // a door in the middle
}

function enterBuilding(g, def, o, cx, cy, clock, viewer, ws) {
  const c = def.city, tint = c.districts[o.d]?.tint ?? def.pal.mid, pal = def.pal;
  const b = { x0: o.x0, y0: o.y0, x1: o.x1, y1: o.y1, ht: o.ht, d: o.d, seed: Math.floor(hsh(o.x, o.y) * 1e6) };
  building(g, { ...def, pal: { ...pal, mid: lt(pal.mid, 0.2) } }, b, cx, cy, clock);
  const x = q(o.x - cx), y = q(o.y - cy);
  const open = !!qk(ws).done[o.id], glow = open ? pal.mid : pal.glow;
  box(g, pal.ink, x - 21, y - 51, 42, 51); box(g, open ? dk(tint, 0.5) : glow, x - 15, y - 45, 30, 45); box(g, pal.light, x - 24, y - 54, 48, Q); // an open doorway, lit if you have not been in
  if (!open && clock % 40 < 28) box(g, lt(glow, 0.6), x - 3, y - 69, 6, 6);
  const t = def.things.find(a => a.id === o.id)?.name ?? '';
  if (t) { const wd = textWidth(t); box(g, [16, 10, 20, 200], x - wd / 2 - 6, y - 99, wd + 12, 15); g.text(t, q(x - wd / 2), q(y - 96), 1, rgb(...(open ? [170, 170, 180] : [255, 235, 170]))); }
}

// ---- compounds and their gates ----

function compound(g, def, k, ws, cx, cy, clock) {
  const pal = def.pal, d = def.city.districts[k.i], tint = d.tint, open = !!qk(ws).done[`Gk${k.i}`];
  const wall = mix(pal.mid, tint, 0.5), x0 = q(k.x - COMP - cx), y0 = q(k.y - COMP - cy), s = COMP * 2, T = WALL;
  box(g, dk(wall, 0.6), x0, y0, s, T); box(g, wall, x0, y0, s, T - 12); box(g, dk(wall, 0.6), x0, y0, T, s); box(g, wall, x0 + 6, y0, T - 12, s);
  box(g, dk(wall, 0.6), x0 + s - T, y0, T, s); box(g, wall, x0 + s - T + 6, y0, T - 12, s);
  const gy = y0 + s - T, gx = q(k.x - cx) - GATE;
  box(g, dk(wall, 0.6), x0, gy, GATE * 0 + (gx - x0), T); box(g, dk(wall, 0.6), gx + GATE * 2, gy, x0 + s - (gx + GATE * 2), T);
  box(g, wall, x0, gy, gx - x0, T - 12); box(g, wall, gx + GATE * 2, gy, x0 + s - (gx + GATE * 2), T - 12);
  for (let i = 0; i < s; i += 60) { box(g, lt(wall, 0.3), x0 + i, y0 - 9, 18, 9); box(g, lt(wall, 0.3), x0 + i, gy + T, 18, 6); } // battlements and a lip
  if (!open) { // the gate shut: two leaves and a lock
    box(g, pal.dark, gx, gy - 24, GATE * 2, T + 24); box(g, mix(pal.mid, tint, 0.3), gx + 6, gy - 18, GATE - 9, T + 12); box(g, mix(pal.mid, tint, 0.3), gx + GATE + 3, gy - 18, GATE - 9, T + 12);
    box(g, pal.warm, gx + GATE - 9, gy + 6, 18, 18); box(g, pal.ink, gx + GATE - 3, gy + 12, 6, 9);
  } else {
    box(g, pal.glow, gx, gy - 6, Q, T + 6); box(g, pal.glow, gx + GATE * 2 - Q, gy - 6, Q, T + 6); // the lit posts of an open gate
  }
  const name = d.name, wd = textWidth(name);
  box(g, [16, 10, 20, 200], gx + GATE - wd / 2 - 6, gy - 54, wd + 12, 15); g.text(name, q(gx + GATE - wd / 2), q(gy - 51), 1, rgb(255, 235, 170));
}

// ---- streets ----

function streets(g, def, cx, cy, clock) {
  const c = def.city, pal = def.pal, B = c.B, L = c.lane;
  for (const d of c.districts) {
    const [bx0, by0, bx1, by1] = d.box, x0 = Math.max(bx0, cx), y0 = Math.max(by0, cy), x1 = Math.min(bx1, cx + W), y1 = Math.min(by1, cy + H);
    if (x1 <= x0 || y1 <= y0) continue;
    const road = mix(dk(pal.dark, 0.9), d.tint, 0.2), edge = mix(pal.mid, d.tint, 0.3);
    for (let bi = Math.floor(x0 / B); bi <= Math.floor(x1 / B); bi++) {
      const rx0 = Math.max(x0, bi * B), rx1 = Math.min(x1, bi * B + L);
      if (rx1 > rx0) { box(g, road, rx0 - cx, y0 - cy, rx1 - rx0, y1 - y0); box(g, edge, rx0 - cx, y0 - cy, Q, y1 - y0); box(g, edge, rx1 - cx - Q, y0 - cy, Q, y1 - y0); }
    }
    for (let bj = Math.floor(y0 / B); bj <= Math.floor(y1 / B); bj++) {
      const ry0 = Math.max(y0, bj * B), ry1 = Math.min(y1, bj * B + L);
      if (ry1 > ry0) { box(g, road, x0 - cx, ry0 - cy, x1 - x0, ry1 - ry0); box(g, edge, x0 - cx, ry0 - cy, x1 - x0, Q); box(g, edge, x0 - cx, ry1 - cy - Q, x1 - x0, Q); }
    }
    for (let bi = Math.floor(x0 / B); bi <= Math.floor(x1 / B); bi++) for (let y = Math.floor(y0 / 60) * 60; y < y1; y += 60) if (y > y0 && bi * B + L / 2 > x0 && bi * B + L / 2 < x1) box(g, pal.light, bi * B + L / 2 - cx - 1, y - cy, Q, 15); // dashes down the middle
  }
}

// ---- the residents ----

function alien(g, def, f, x, y, clock) {
  const pal = def.pal, tint = def.city.districts[f.i]?.tint ?? pal.mid, s = f.seed, t = clock + s, bob = Math.round(Math.sin(t / 9) * 2), step = f.move ? Math.floor(t / 7) % 2 : 0;
  const body = mix(tint, pal.light, 0.3 + hsh(s, 2) * 0.3), eye = hsh(s, 3) < 0.5 ? pal.glow : pal.warm, n = 1 + Math.floor(hsh(s, 4) * 4);
  box(g, [0, 0, 0, 64], x - 15, y - 3, 30, 6);
  if (def.city.style === 'bone') {
    if (f.kind === 0) { // a rib-strider: a ribcage on two long legs, a small head far above
      box(g, dk(body, 0.6), x - 6 + step * 3, y - 36, Q, 36); box(g, dk(body, 0.6), x + 3 - step * 3, y - 36, Q, 36);
      for (let k = 0; k < 4; k++) box(g, body, x - 12 + (k % 2) * 3, y - 60 - k * 6 + bob, 24 - (k % 2) * 6, Q * 2 - 3);
      box(g, pal.light, x - 6, y - 90 + bob, 12, 12); box(g, pal.ink, x - 3, y - 87 + bob, Q, Q); box(g, pal.ink, x + 3, y - 87 + bob, Q, Q);
    } else if (f.kind === 1) { // a skull-lantern: a skull adrift with a glowing jar under it
      const fl = Math.round(Math.sin(t / 14) * 6);
      box(g, pal.light, x - 12, y - 54 + fl, 24, 18); box(g, pal.ink, x - 9, y - 51 + fl, 6, 6); box(g, pal.ink, x + 3, y - 51 + fl, 6, 6); box(g, dk(pal.light, 0.7), x - 6, y - 36 + fl, 12, 6);
      box(g, pal.dark, x - 6, y - 30 + fl, 12, 18); box(g, eye, x - 3, y - 27 + fl, 6, 12); for (let k = 0; k < n; k++) box(g, [...eye, 120], x - 18 + k * 9, y - 12 + fl + (k % 2) * 6, Q, Q);
    } else if (f.kind === 2) { // a knuckle-crawler: a great hand walking on its fingers
      box(g, body, x - 15, y - 24 + bob, 30, 15); for (let k = 0; k < 5; k++) { box(g, body, x - 15 + k * 6, y - 12, Q, 12 + (step && k % 2 ? -3 : 0)); box(g, lt(body, 0.4), x - 15 + k * 6, y - 3 - (step && k % 2 ? 3 : 0), Q, Q); }
      box(g, eye, x - 3, y - 21 + bob, Q, Q); box(g, eye, x + 6, y - 21 + bob, Q, Q);
    } else { // a marrow-bell: a bell with eyes and a swinging tongue
      box(g, dk(body, 0.7), x - 15, y - 42 + bob, 30, 36); box(g, body, x - 12, y - 48 + bob, 24, 12); for (let k = 0; k < Math.min(3, n); k++) box(g, eye, x - 9 + k * 9, y - 36 + bob, Q, Q * 2);
      box(g, pal.ink, x - 15, y - 9, 30, 3); box(g, pal.light, x - 3 + Math.round(Math.sin(t / 8) * 6), y - 15, 6, 9);
    }
  } else if (def.city.style === 'skin') {
    if (f.kind === 0) { // a blob: a stepped mound with unequal eyes and a skirt of drips
      for (let r = 0; r < 6; r++) box(g, r % 2 ? dk(body, 0.85) : body, x - (27 - r * 3) , y - 12 - r * 6 + bob, 54 - r * 6, 6);
      [[-12, -26, 9], [3, -30, 6], [12, -22, 9]].forEach(([ex, ey, s2], k) => { box(g, pal.light, x + ex, y + ey + bob, s2, s2); box(g, pal.ink, x + ex + 3 + Math.round(Math.sin(t / 12 + k) * 1), y + ey + 3 + bob, 3, 3); });
      for (let k = 0; k < 5; k++) box(g, dk(body, 0.7), x - 24 + k * 12, y - 6 + (Math.floor(t / 9 + k) % 2) * 3, 6, 6 + k % 3 * 3);
    } else if (f.kind === 1) { // a floater: a bulb with one great eye and trailing threads
      for (let k = 0; k < 5; k++) for (let s2 = 0; s2 < 5; s2++) box(g, dk(body, 0.75), x - 12 + k * 6 + Math.round(Math.sin(t / 10 + k + s2 * 0.7) * (s2 + 1)), y - 30 + s2 * 6 + bob, 3, 6);
      box(g, dk(body, 0.8), x - 18, y - 62 + bob, 36, 33); box(g, body, x - 15, y - 65 + bob, 30, 33); box(g, pal.light, x - 9, y - 54 + bob, 18, 15); box(g, eye, x - 3 + Math.round(Math.sin(t / 22) * 3), y - 51 + bob, 9, 9);
    } else if (f.kind === 2) { // a stalk: ringed, crowned with three eyes on stems
      for (let r = 0; r < 9; r++) box(g, r % 2 ? dk(body, 0.8) : body, x - 6, y - 8 - r * 6 + bob, 12, 6);
      for (let k = -1; k <= 1; k++) { const sw = Math.round(Math.sin(t / 12 + k) * 3); box(g, dk(body, 0.7), x + k * 9 + sw, y - 74 + bob, 3, 14); box(g, pal.light, x + k * 9 - 3 + sw, y - 83 + bob, 9, 9); box(g, pal.ink, x + k * 9 + sw, y - 80 + bob, 3, 3); }
    } else { // a mosaic: cubes drifting round a bright core
      for (let k = 0; k < 8; k++) { const a = t / 14 + k * 0.785, rx = 21 + (k % 3) * 6; box(g, k % 2 ? body : dk(body, 0.75), x + Math.round(Math.cos(a) * rx) - 6, y - 36 + Math.round(Math.sin(a) * 18) - (k % 3) * 3 + bob, 12 - (k % 3) * 3, 12 - (k % 3) * 3); }
      box(g, eye, x - 6, y - 42 + bob, 12, 12); box(g, lt(eye, 0.6), x - 3, y - 39 + bob, 6, 6);
    }
  } else if (f.kind === 0) { // a clock-moth: a round dial with two hands for feelers
    const a = t / 20; box(g, pal.light, x - 12, y - 42 + bob, 24, 24); box(g, pal.ink, x - 9, y - 39 + bob, 18, 18); box(g, eye, x - 3 + Math.round(Math.cos(a) * 6), y - 33 + bob + Math.round(Math.sin(a) * 6), Q, Q);
    box(g, dk(body, 0.7), x - 24 + Math.round(Math.sin(t / 6) * 3), y - 36 + bob, 12, 6); box(g, dk(body, 0.7), x + 12 - Math.round(Math.sin(t / 6) * 3), y - 36 + bob, 12, 6);
    box(g, pal.light, x - 6, y - 51 + bob, Q, 9); box(g, pal.light, x + 3, y - 51 + bob, Q, 9);
  } else if (f.kind === 1) { // an hourglass-walker: two triangles on four legs, sand falling between
    for (let k = 0; k < 4; k++) { box(g, body, x - 12 + k * 3, y - 54 + bob + k * 3, 24 - k * 6, 3); box(g, body, x - 12 + k * 3, y - 24 + bob - k * 3, 24 - k * 6, 3); }
    box(g, pal.warm, x - 1, y - 42 + bob, Q, 12 + (Math.floor(t / 5) % 3) * 3); box(g, dk(body, 0.6), x - 12, y - 18 + step * 3, Q, 18); box(g, dk(body, 0.6), x + 9, y - 18 + (1 - step) * 3, Q, 18); box(g, eye, x - 3, y - 51 + bob, 6, 3);
  } else if (f.kind === 2) { // a pendulum: a thin stalk with a swinging bob and one great eye
    const sw = Math.round(Math.sin(t / 16) * 12); box(g, dk(body, 0.6), x - 1, y - 60 + bob, Q, 54); box(g, pal.light, x - 9, y - 66 + bob, 18, 12); box(g, eye, x - 3 + Math.round(sw / 4), y - 63 + bob, 6, 6);
    box(g, body, x - 6 + sw, y - 18, 12, 12); box(g, pal.warm, x - 3 + sw, y - 15, 6, 6);
  } else { // a tick-hound: a gear for a body with lesser gears for legs
    const a = Math.floor(t / 6) % 4; box(g, body, x - 15, y - 33 + bob, 30, 21); for (let k = 0; k < 6; k++) box(g, dk(body, 0.7), x - 18 + k * 6, y - 36 + bob - (a === k % 4 ? 3 : 0), Q, Q * 2);
    box(g, eye, x + 6, y - 30 + bob, Q, Q); box(g, pal.light, x + 15, y - 27 + bob, 9, 6); box(g, dk(body, 0.6), x - 12, y - 12, 6, 12 - step * 3); box(g, dk(body, 0.6), x + 6, y - 12, 6, 9 + step * 3);
  }
}

/** The sprites of the city in view, to be sorted in with the crew. */
export function standingCity(name, g, ws, cx, cy, clock, viewer) {
  const def = DEFS[name];
  if (!def?.city || !def.spec || !ws.qk) return [];
  ensure(def, ws);
  const v = cityView(def, ws, cx, cy, cx + W, cy + H);
  if (!v) return [];
  const out = [{ id: 'city streets', y: -1e9 + 900, draw: () => streets(g, def, cx, cy, clock) }];
  for (const k of v.comps) out.push({ id: `cc ${k.i}`, y: k.y + COMP, draw: () => compound(g, def, k, ws, cx, cy, clock) });
  for (const b of v.blocks) out.push({ id: `cb ${b.x0},${b.y0}`, y: b.y1, draw: () => building(g, def, b, cx, cy, clock) });
  for (const o of v.doors) out.push({ id: `cd ${o.id}`, y: o.y1, draw: () => enterBuilding(g, def, o, cx, cy, clock, viewer, ws) });
  const c = def.city;
  c.districts.forEach((d, i) => {
    const [x0, y0, x1, y1] = d.box;
    if (x1 < cx - 200 || x0 > cx + W + 200 || y1 < cy - 200 || y0 > cy + H + 200) return;
    for (let k = 0; k < FOLK; k++) {
      const f = folkAt(def, i, k, clock);
      if (f.x < cx - 60 || f.x > cx + W + 60 || f.y < cy - 30 || f.y > cy + H + 120) continue;
      out.push({ id: `cf ${i} ${k}`, y: f.y, draw: () => alien(g, def, { ...f, i }, Math.round(f.x - cx), Math.round(f.y - cy), clock) });
    }
  });
  return out;
}
