// The folk of Derma and Lethe on screen, with their houses, landmarks, finds and animals. All in hard square pixels. Everything here is something that stands up, so it comes back as
// [{ y, draw }] to be sorted in with the crew.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as F from '../sim/folk.js';
import { WORLDS } from '../sim/worlds.js';
import { PLACES } from '../sim/villages.js';
import { hash } from '../sim/smallplanet.js';
import { G, rgb } from './g.js';
import { pixelled } from './pixelled.js';
import { creature } from './arkart.js';
import { textWidth } from './pixeltext.js';

const CELL = 3;
const box = (g, colour, x, y, w, h) => { g.color(...colour); g.fill(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const poly = (g, colour, points) => { g.color(...colour); g.poly(points.map(p => p[0]), points.map(p => p[1])); };
const shade = (g, x, y, w) => box(g, [0, 0, 0, 70], x - w / 2, y - 4, w, 9);
const darker = (c, k = 0.6) => c.map(v => Math.round(v * k));

// ---- houses and the people ----

function house(g, name, x, y, h, clock) {
  shade(g, x, y, 170);
  const warm = [255, 214, 120];
  if (name === 'Derma') { // a dome over a pore
    const body = [216, 150, 132];
    [[132, 0], [120, 18], [96, 36], [66, 54], [36, 66]].forEach(([w, up], i) => box(g, i % 2 ? body : darker(body, 0.88), x - w / 2, y - up - 18, w, 21));
    box(g, [70, 28, 32], x - 18, y - 33, 36, 36);
    box(g, warm, x + 24, y - 42, 15, 15);
    for (let i = -1; i <= 1; i++) box(g, [90, 60, 40], x + i * 6 + Math.sin(clock * 0.03 + i + h.k) * 3, y - 105 + Math.abs(i) * 6, 3, 27);
  } else { // a narrow house with the lights on
    const body = [78, 40, 52];
    box(g, darker(body), x - 54, y - 93, 108, 96);
    box(g, body, x - 51, y - 90, 102, 90);
    poly(g, [46, 18, 30], [[x - 66, y - 90], [x, y - 138], [x + 66, y - 90]]);
    box(g, [30, 10, 16], x - 12, y - 39, 24, 42);
    for (const dx of [-39, 18]) { box(g, warm, x + dx, y - 75, 21, 24); box(g, body, x + dx + 9, y - 75, 3, 24); }
    box(g, [236, 226, 214], x + 3, y - 21, 3, 3);
  }
}

export function person(g, name, x, y, p, clock) {
  const bob = p.walking ? Math.floor(clock / 9 + p.k) % 2 * 3 : Math.floor(clock / 40 + p.k) % 2, f = p.face;
  shade(g, x, y, 34);
  y -= bob;
  const coat = [[150, 90, 60], [70, 110, 130], [120, 100, 150], [90, 130, 80]][(p.village * 2 + p.k) % 4];
  const wob = Math.sin(clock * 0.06 + p.k * 2.1), slow = Math.sin(clock * 0.025 + p.k);
  if (name === 'Derma') {
    // a POREFOLD: a stack of three skin lobes with no limbs at all; it ripples along, and every pore is an eye or a mouth
    // that opens on its own time. A blister on top glows like a lamp, and a stitched seam runs down its middle.
    const body = [232, 168, 150], lobes = [[34, 24, 0], [28, 22, 22], [20, 18, 41]]; // width, height, up
    lobes.forEach(([w0, h0, up], i) => {
      const w = w0 + Math.round(Math.sin(clock * (p.walking ? 0.2 : 0.05) + i * 1.7 + p.k) * 3 / 3) * 3, ox = Math.round(wob * (i + 1) * 0.8 / 3) * 3 * (p.walking ? f : 0);
      box(g, darker(body, 0.62), x - w / 2 - 3 + ox, y - up - h0 - 1, w + 6, h0 + 2);
      box(g, i % 2 ? darker(body, 0.9) : body, x - w / 2 + ox, y - up - h0, w, h0);
      box(g, [255, 214, 196], x - w / 2 + 3 + ox, y - up - h0 + 3, 6, 3); // the sheen
      for (let k = 0; k < 3 + i; k++) { // pores
        const px = x - w / 2 + 6 + ((k * 7 + p.k * 5) % Math.max(6, w - 12)) + ox, py = y - up - h0 + 6 + (k * 5 + i * 3) % Math.max(4, h0 - 10);
        const open = Math.sin(clock * 0.04 + k * 1.9 + i * 2.3 + p.k) > (k % 2 ? -0.2 : 0.3);
        if (open) { box(g, [70, 20, 30], px, py, 6, 6); if (k % 2 === 0) { box(g, [255, 252, 240], px + 1, py + 1, 3, 3); box(g, [30, 10, 14], px + 1 + f, py + 1, 2, 3); } }
        else box(g, darker(body, 0.7), px, py + 2, 6, 2);
      }
    });
    for (let s = 0; s < 6; s++) box(g, [96, 56, 48], x - 1 + (s % 2) * 3 - 1, y - 6 - s * 8, 3, 3); // the stitched seam
    box(g, coat, x - 17, y - 22, 34, 6); // the village's sash, tied round the middle lobe
    for (let c = -5; c <= 5; c++) box(g, [196, 130, 118], x + c * 3 - 1, y - 3 + (Math.floor(clock / 6 + c + p.k) % 2) * 2, 3, 6); // cilia it ripples along on
    const glow = 0.5 + 0.5 * Math.sin(clock * 0.05 + p.k);
    box(g, [255, 210, 110, Math.round(14 + glow * 22)], x - 15, y - 81, 30, 30);
    box(g, [255, 210, 110, Math.round(20 + glow * 30)], x - 9, y - 75, 18, 18);
    box(g, [255, 232, 150], x - 6, y - 66, 12, 9);
    box(g, [255, 214, 120], x - 3, y - 69, 6, 6); // the blister-lamp
    for (let i = -1; i <= 1; i++) box(g, [110, 70, 44], x + i * 6 - 1, y - 51 - 24 + Math.abs(i) * 4 + Math.round(Math.sin(clock * 0.05 + i) * 2), 3, 12);
  } else {
    // a DRAPE: a tall hanging curtain of velvet with nobody inside it, floating a hand above the ground. It is written on in
    // red thread that creeps down it. Where a face would be there is only a window, and in the window a little moth-flame
    // that turns to look at you. Two long folds hang like sleeves; they never touch anything.
    const lift = 6 + Math.round(slow * 2) * 3, wave = (v) => Math.round(Math.sin(clock * 0.05 + v + p.k) * 1.4) * 3;
    shade(g, x, y, 28 - Math.round(slow) * 3);
    for (let row = 0; row < 14; row++) { // the cloth, row by row, swaying more the lower it is
      const ry = y - lift - row * 5, sway = Math.round(wave(row * 0.35) * row / 14 / 3) * 3, w = 26 - Math.round(Math.sin(row * 0.9 + p.k) * 1.5) * 3 + (row < 2 ? 6 : 0);
      box(g, darker(coat, row % 4 < 2 ? 0.42 : 0.55), x - w / 2 + sway, ry - 5, w, 5);
      box(g, darker(coat, 0.3), x - w / 2 + sway, ry - 5, 3, 5);
      if (row % 3 === 1) box(g, [150, 40, 70], x - 9 + sway + ((row * 7 + Math.floor(clock / 24)) % 3) * 3, ry - 3, 9, 2); // the writing
    }
    box(g, [20, 8, 16], x - 9 + f * 3, y - lift - 62, 18, 21); // the window
    box(g, [58, 30, 44], x - 9 + f * 3, y - lift - 62, 18, 3);
    const turn = Math.round(Math.sin(clock * 0.03 + p.k) * 2);
    box(g, [255, 150, 60, 60], x - 12 + f * 3 + turn, y - lift - 62, 24, 21);
    box(g, [255, 220, 130], x - 3 + f * 3 + turn + f * 3, y - lift - 54, 6, 9); // the flame
    box(g, [255, 252, 220], x - 1 + f * 3 + turn + f * 3, y - lift - 51, 3, 4);
    for (let t = -4; t <= 4; t++) { // threads hanging off the hem, never reaching the ground
      const len = 6 + (t * t + p.k) % 4 * 3 + Math.round(Math.sin(clock * 0.07 + t) * 1.2) * 3;
      box(g, [150, 40, 70], x + t * 3 - 1, y - lift, 2, len);
    }
    for (let m = 0; m < 3; m++) { // little flame-motes that circle it, each on its own loop
      const a = clock * (0.045 + m * 0.012) + m * 2.1 + p.k, mx = Math.cos(a) * (22 + m * 4), my = Math.sin(a * 1.3) * 16 - 40 - m * 9;
      box(g, [255, 196, 90, 70], x + mx - 5, y - lift + my - 5, 10, 10);
      box(g, [255, 236, 170], x + mx - 2, y - lift + my - 2, 4, 4);
    }
  }
}

// ---- the landmarks: one drawing each, about their own feet ----

const SIGHT_ART = {
  Derma: [
    (g, x, y) => { for (let i = 0; i <= 20; i++) { const u = i / 20, a = u * Math.PI; box(g, [70, 44, 34], x - 150 + u * 300, y - Math.sin(a) * 120 - 9, 21, 9 + Math.sin(a) * 15); } },
    (g, x, y, t) => { const w = 96 + Math.sin(t * 0.1) * 6; box(g, [170, 80, 80], x - w, y - 30, w * 2, 33); box(g, [236, 150, 140], x - w * 0.85, y - 60, w * 1.7, 39); box(g, [248, 190, 180], x - w * 0.6, y - 78, w * 1.2, 24); box(g, [255, 235, 225], x - w * 0.45, y - 69, 24, 12); },
    (g, x, y, t) => { box(g, [150, 70, 74], x - 90, y - 24, 180, 39); box(g, [150, 220, 230], x - 69, y - 18, 138, 24); for (let i = 0; i < 6; i++) { const u = (t * 2 + i * 30) % 90; box(g, [220, 250, 255, 220 - u * 2], x - 45 + i * 18, y - 18 - u, 6, 9); } },
    (g, x, y) => { poly(g, [96, 62, 36], [[x - 30, y], [x + 18, y - 175], [x + 48, y - 150], [x + 30, y]]); poly(g, [140, 96, 56], [[x - 12, y], [x + 21, y - 165], [x + 33, y - 150], [x + 9, y]]); for (let i = -48; i <= 48; i += 18) box(g, [240, 240, 235], x + i, y - 12 - (i % 36 ? 6 : 0), 12, 15); },
    (g, x, y, t) => { for (let i = 0; i < 46; i++) { const dx = (hash(i, 3, 832) - 0.5) * 210, dy = (hash(i, 4, 832) - 0.5) * 80; box(g, [120, 74, 56], x + dx + (t ? Math.sin(t * 0.4 + i) * 6 : 0), y + dy - 33, 3, 30); } },
    (g, x, y, t) => { box(g, [140, 70, 76], x - 90, y - 54, 180, 66); box(g, [214, 150, 160], x - 75, y - 45, 150, 45); for (let i = 0; i < 3; i++) { const u = t ? (t + i * 20) % 60 : 30; box(g, [255, 220, 220, 120], x - u, y - 24 - u / 4, u * 2, 3); } },
  ],
  Lethe: [
    (g, x, y, t) => { box(g, [60, 32, 26], x - 45, y - 144, 90, 144); box(g, [122, 60, 44], x - 36, y - 135, 72, 135); for (const dy of [-120, -66]) box(g, [100, 48, 36], x - 24, y + dy, 48, 42); box(g, [236, 200, 90], x + 18, y - 66 + (t ? Math.sin(t * 0.5) * 3 : 0), 9, 9); },
    (g, x, y, t) => { box(g, [22, 18, 24], x - 90, y - 96, 180, 78); box(g, [236, 232, 222], x - 78, y - 51, 156, 18); for (let i = 0; i < 11; i++) box(g, [20, 16, 20], x - 69 + i * 14, y - 51, 6, 11); for (let i = 0; i < 11; i++) if (t && (Math.floor(t / 8) + i) % 5 === 0) box(g, [255, 210, 120], x - 75 + i * 14, y - 36, 9, 3); for (const dx of [-81, 69]) box(g, [22, 18, 24], x + dx, y - 18, 12, 18); },
    (g, x, y) => { box(g, [236, 226, 214], x - 105, y - 54, 210, 24); for (const dx of [-93, 81]) box(g, [90, 60, 40], x + dx, y - 30, 12, 30); box(g, [240, 150, 170], x - 27, y - 84, 54, 30); box(g, [255, 240, 230], x - 27, y - 84, 54, 8); for (let i = -2; i <= 2; i++) { box(g, [120, 180, 240], x + i * 9, y - 99, 3, 15); box(g, [255, 210, 90], x + i * 9 - 1, y - 106, 6, 7); } for (const dx of [-141, 117]) { box(g, [110, 70, 50], x + dx, y - 69, 9, 69); box(g, [110, 70, 50], x + dx, y - 33, 27, 9); } },
    (g, x, y, t) => { const sway = Math.sin(t * 0.07) * (t ? 52 : 9); for (const dx of [-84, 78]) box(g, [90, 60, 44], x + dx, y - 180, 9, 180); box(g, [90, 60, 44], x - 84, y - 186, 171, 9); for (let i = 0; i < 16; i++) { const u = i / 16; box(g, [200, 190, 170], x - 27 + sway * u, y - 177 + u * 141, 3, 9); box(g, [200, 190, 170], x + 24 + sway * u, y - 177 + u * 141, 3, 9); } box(g, [170, 60, 60], x - 33 + sway, y - 36, 66, 9); },
    (g, x, y, t) => { box(g, [74, 42, 30], x - 33, y - 175, 66, 175); box(g, [96, 56, 38], x - 24, y - 168, 48, 160); box(g, [236, 226, 200], x - 18, y - 159, 36, 36); box(g, [30, 20, 20], x - 2, y - 155, 3, 15); box(g, [30, 20, 20], x, y - 142, 12, 3); const swing = Math.sin((t || 0) * 0.1) * 9; box(g, [214, 170, 80], x - 1 + swing / 2, y - 105, 3, 60); box(g, [214, 170, 80], x - 9 + swing, y - 48, 18, 18); },
    (g, x, y) => { box(g, [90, 54, 40], x - 96, y - 27, 192, 27); box(g, [228, 220, 232], x - 90, y - 51, 180, 27); box(g, [150, 80, 120], x - 36, y - 54, 126, 33); box(g, [255, 250, 245], x - 84, y - 63, 42, 15); box(g, [90, 54, 40], x - 108, y - 84, 15, 84); },
  ],
};

const NAME_BG = [16, 10, 20, 190];
function nameplate(g, text, x, y, colour = '#fff') {
  box(g, NAME_BG, x - textWidth(text) / 2 - 4, y - 3, textWidth(text) + 8, 13);
  g.text(text, x - textWidth(text) / 2, y, 1, colour);
}

export function standingFolk(name, screen, ws, cx, cy, clock, viewer, keep) {
  const kit = F.FOLK[name], P = PLACES[name], f = ws.folk ?? { gone: {}, seen: {}, pets: {}, lamps: [], errand: 0, lamp: 0, kid: { s: 0, ...P.child } };
  const out = [];
  const on = (x, y, pad) => x - cx > -pad && y - cy > -pad && x - cx < W + pad && y - cy < H + pad;
  const add = (id, x, y, pad, draw, sort = y) => { // (id: none for what is only ground)
    if (!on(x, y, pad)) return;
    out.push({ id, y: sort, draw: () => { const sx = Math.round(x - cx), sy = Math.round(y - cy); draw(pixelled(screen, sx, sy, CELL), sx, sy); } });
  };
  const near = (x, y, r) => viewer && Math.hypot(viewer.x - x, viewer.y - y) < r;

  for (const [n, v] of P.villages.entries()) { // the village's own ground, and its name
    add(undefined, v.x, v.y, 760, (g, x, y) => {
      const ground = name === 'Derma' ? [150, 84, 80, 70] : [200, 160, 150, 50];
      for (let k = -6; k <= 6; k++) { const half = 330 - k * k * 14; if (Math.abs(k) > 4) continue; box(g, ground, x - half, y + k * 48 - 24, half * 2, 48); }
      nameplate(screen, kit.villages[n], x, y - 216, rgb(255, 224, 150));
    }, v.y - 400);
    add(`village fire ${n}`, v.x, v.y, 120, (g, x, y) => {
      box(g, [60, 40, 30], x - 6, y - 60, 12, 63);
      for (let i = 0; i < 4; i++) box(g, [255, 130 + i * 36, 40], x - 18 + i * 8, y - 6 - ((clock / 3 + i * 7) % 18), 9, 12);
    });
  }
  for (const h of F.houses(name)) add(`house ${h.x},${h.y}`, h.x, h.y, 200, (g, x, y) => house(g, name, x, y, h, clock));
  for (const p of F.residents(name, clock)) {
    add(`folk ${p.key}`, p.x, p.y, 90, (g, x, y) => {
      person(g, name, x, y, p, clock);
      if (near(p.x, p.y, 260)) nameplate(screen, p.name, x, y - 84);
      const wants = (p.role === 'errand' && (f.errand === 0 || f.errand === 1 && f.parts >= 5)) || (p.role === 'parent' && f.kid.s === 0)
        || (p.role === 'lamps' && f.lamp === 0) || (p.role === 'riddle' && f.riddle !== 1);
      if (wants) { const up = Math.floor(clock / 16) % 2 * 3; box(g, [255, 220, 80], x - 3, y - 108 - up, 6, 12); box(g, [255, 220, 80], x - 3, y - 93 - up, 6, 6); }
    });
  }
  F.lamps(name).forEach((l, i) => add(`lamp ${i}`, l.x, l.y, 80, (g, x, y) => {
    const lit = f.lamps[i] || f.lamp === 2;
    box(g, [80, 66, 56], x - 3, y - 54, 6, 54);
    box(g, lit ? [255, 220, 130] : [60, 56, 60], x - 9, y - 72, 18, 18);
    if (lit) box(g, [255, 220, 130, 40], x - 27, y - 90, 54, 54);
    else if (f.lamp === 1 && near(l.x, l.y, 200)) nameplate(screen, 'E: LIGHT IT', x, y + 8);
  }));
  const post = F.signpost(name);
  add('signpost', post.x, post.y, 120, (g, x, y) => {
    box(g, [96, 66, 40], x - 4, y - 66, 8, 66);
    box(g, [150, 108, 66], x - 51, y - 72, 102, 24);
    nameplate(screen, kit.villages[0], x, y - 90);
    g.label(F.bearing(post, P.villages[0]), x, y - 60, 1, rgb(40, 22, 10));
  });
  P.sights.forEach((s, i) => add(`sight ${i}`, s.x, s.y, 320, (g, x, y) => {
    shade(g, x, y, 200);
    const moving = f.spin && f.spin.i === i && f.spin.until > clock ? f.spin.until - clock : 0;
    SIGHT_ART[name][i](g, x, y, moving);
    if (moving) for (let k = 0; k < 5; k++) { // notes going up
      const u = (clock * 1.5 + k * 40) % 200, nx = x - 80 + k * 40 + Math.sin(u * 0.06 + k) * 12;
      box(g, [255, 230, 150, 255 - u], nx, y - 90 - u, 6, 6); box(g, [255, 230, 150, 255 - u], nx + 6, y - 105 - u, 3, 18);
    }
    if (near(s.x, s.y, 300)) nameplate(screen, f.seen[i] ? kit.sights[i].name : '? ? ?  (E)', x, y + 14, f.seen[i] ? '#fff' : rgb(255, 224, 140));
  }));
  if (f.errand === 1) P.parts.forEach((s, i) => {
    if (!f.gone[`part:${i}`]) add(`part ${i}`, s.x, s.y, 80, (g, x, y) => {
      const up = Math.sin(clock * 0.08 + i) * 6;
      box(g, [255, 230, 130, 45], x - 30, y - 48 + up, 60, 48);
      if (name === 'Derma') { box(g, [150, 100, 60], x - 9, y - 30 + up, 18, 18); box(g, [110, 70, 40], x - 3, y - 48 + up, 3, 21); }
      else { box(g, [220, 226, 236], x - 3, y - 39 + up, 6, 30); box(g, [220, 226, 236], x - 12, y - 39 + up, 24, 6); }
    });
  });
  const kid = f.kid.s === 0 ? P.child : f.kid;
  add('kid', kid.x, kid.y, 90, (g, x, y) => {
    const small = pixelled(screen, x, y, 2);
    shade(g, x, y, 24);
    const hop = f.kid.s === 1 ? Math.floor(clock / 8) % 2 * 4 : 0, body = name === 'Derma' ? [244, 188, 170] : [200, 190, 220];
    box(small, body, x - 10, y - 24 - hop, 20, 22);
    box(small, name === 'Lethe' ? [236, 228, 220] : body, x - 9, y - 40 - hop, 18, 18);
    for (const dx of [-6, 3]) box(small, [24, 14, 20], x + dx, y - 34 - hop, 4, 6);
    if (near(kid.x, kid.y, 240)) nameplate(screen, f.kid.s === 0 ? `${kit.child.name}  (E)` : kit.child.name, x, y - 58);
  });

  const x0 = cx - 80, y0 = cy - 80, x1 = cx + W + 80, y1 = cy + H + 120;
  const nobody = { x: -9999, y: -9999 }, free = (x, y) => !WORLDS[name].solid(ws, x, y, nobody);
  const open = (x, y) => free(x, y) && free(x, y - 24); // the same ground the world lets things lie on
  for (const t of F.loose(name, f, x0, y0, x1, y1, open).filter(t => !keep?.touches(t.x, t.y))) add(`loose ${t.key}`, t.x, t.y, 90, (g, x, y) => {
    if (t.what === 'coins') {
      for (let k = 0; k < 3; k++) {
        const bx = x - 12 + k * 9, by = y - 6 - (k % 2) * 6;
        box(g, name === 'Derma' ? [232, 244, 248] : [130, 190, 240], bx, by, 9, 6);
        if (Math.floor(clock / 12 + t.h * 20 + k) % 9 === 0) box(g, [255, 255, 255], bx + 3, by - 6, 3, 6);
      }
    } else if (t.what === 'cache') {
      shade(g, x, y, 44);
      const c = name === 'Derma' ? [170, 90, 100] : [150, 60, 90];
      box(g, darker(c), x - 21, y - 27, 42, 27); box(g, c, x - 24, y - 36, 48, 12); box(g, [236, 200, 90], x - 3, y - 27, 6, 9);
    } else {
      shade(g, x, y, 60);
      const c = name === 'Derma' ? [140, 70, 56] : [186, 178, 190];
      const shake = f.hits?.[t.key] ? Math.sin(clock * 0.8) * 2 : 0;
      box(g, darker(c), x - 30 + shake, y - 18, 60, 18); box(g, c, x - 21 + shake, y - 33, 42, 18); box(g, c, x - 9 + shake, y - 45, 21, 15);
    }
  });
  for (const c of F.critters(name, f, x0, y0, x1, y1, clock, viewer, keep)) {
    add(c.key, c.x, c.y, 90, (g, x, y) => {
      const fly = c.kind.move === 'fly', up = fly ? 30 + Math.sin(clock * 0.07 + x * 0.01) * 6 : c.kind.move === 'flee' ? Math.abs(Math.sin(clock * 0.13 + c.k)) * 9 : 0;
      shade(g, x, y + 3, 26);
      screen.ctx.save();
      if (c.face < 0) { screen.ctx.translate(x * 2, 0); screen.ctx.scale(-1, 1); }
      creature(pixelled(screen, x, y, 2), x, y - 14 - up, 2, c.kind.shape, c.kind.colour);
      screen.ctx.restore();
      if (c.pet && c.pet.petted > clock - 60) { box(g, [255, 90, 120], x - 12, y - 48 - up, 9, 9); box(g, [255, 90, 120], x + 3, y - 48 - up, 9, 9); box(g, [255, 90, 120], x - 9, y - 42 - up, 18, 9); }
    });
  }
  return out;
}
