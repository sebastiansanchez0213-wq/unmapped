// Derma and Lethe, deeper, on screen: the third village and its people, the six dormant things, the instruments and the sealed place,
// the grove, sights, hidden jets in the ground, materials and the boss. Hard square pixels. Everything here stands up (or lies on
// the ground), so it comes back as [{ id, y, draw }] to be sorted in with the crew.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as D from '../sim/deeper.js';
import { WORLDS } from '../sim/worlds.js';
import { rgb } from './g.js';
import { pixelled } from './pixelled.js';
import { textWidth } from './pixeltext.js';

const CELL = 3;
const box = (g, c, x, y, w, h) => { g.color(...c); g.fill(x, y, w, h); };
const darker = (c, k = 0.6) => c.map(v => Math.round(v * k));
const nameplate = (g, text, x, y, colour = '#fff') => { box(g, [16, 10, 20, 190], x - textWidth(text) / 2 - 4, y - 3, textWidth(text) + 8, 13); g.text(text, x - textWidth(text) / 2, y, 1, colour); };

const THEME = {
  Derma: { skin: [[232, 168, 150], [220, 150, 140], [240, 186, 160], [226, 160, 170]], coat: [[150, 90, 60], [70, 110, 130], [120, 100, 150], [90, 130, 80]], wood: [[200, 130, 120], [190, 120, 112], [210, 140, 124]], roof: [[236, 160, 140], [226, 148, 130]], stone: [236, 150, 160], glow: [255, 214, 170], jet: [255, 240, 230], ring: [255, 120, 100], boss: [236, 150, 150], plank: [200, 130, 110, 120], mark: [255, 214, 170] },
  Lethe: { skin: [[232, 224, 216], [220, 212, 204], [236, 226, 214], [226, 218, 224]], coat: [[78, 40, 52], [90, 50, 70], [70, 50, 90], [100, 60, 50]], wood: [[96, 52, 66], [84, 44, 58], [104, 60, 70]], roof: [[56, 24, 40], [66, 30, 46]], stone: [150, 120, 130], glow: [255, 220, 130], jet: [190, 210, 235], ring: [210, 190, 255], boss: [60, 50, 80], plank: [120, 70, 80, 120], mark: [255, 220, 130] },
};

function person(g, T, name, p, x, y, clock, n) {
  const bob = p.walking ? Math.floor(clock / 9 + n) % 2 * 3 : Math.floor(clock / 40 + n) % 2, f = p.face;
  y -= bob;
  box(g, [0, 0, 0, 70], x - 17, y - 4, 34, 9);
  const sk = T.skin[n % 4], coat = T.coat[n % 4];
  if (p.id === 'beast') { // an enormous, patient beast
    const br = Math.floor(clock / 50) % 2 * 3, body = name === 'Derma' ? [210, 130, 120] : [226, 220, 224];
    box(g, darker(body, 0.6), x - 66, y - 54 - br, 132, 57 + br); box(g, body, x - 60, y - 60 - br, 120, 54 + br);
    box(g, darker(body, 0.85), x - 45, y - 78 - br, 90, 24);
    for (const s of [-1, 1]) { box(g, [240, 220, 120], x + s * 27 - 9, y - 90 - br, 18, 18); box(g, [20, 10, 20], x + s * 27 - 3 + f * 3, y - 84 - br, 6, 9); }
    for (let i = 0; i < 5; i++) box(g, darker(body, 0.7), x - 42 + i * 18, y - 40 + (i % 2) * 9, 9, 9);
    return;
  }
  if (name === 'Derma') { // round and pink, with a tuft
    box(g, darker(sk, 0.7), x - 18, y - 33, 36, 33); box(g, sk, x - 15, y - 36, 30, 33); box(g, sk, x - 18, y - 27, 36, 18);
    for (const dx of [-9, 6]) { box(g, [255, 255, 255], x + dx + f * 3 - 1, y - 30, 8, 9); box(g, [40, 16, 20], x + dx + f * 3 + 2, y - 27, 3, 6); }
    box(g, coat, x - 15, y - 15, 30, 9);
    for (let i = -1; i <= 1; i++) box(g, [110, 70, 44], x + i * 6 - 1, y - 51 + Math.abs(i) * 4 + Math.sin(clock * 0.05 + i) * 2, 3, 15);
    for (const dx of [-12, 6]) box(g, darker(sk, 0.7), x + dx, y - 3, 6, 6);
  } else { // tall and pale, with a lamp
    box(g, darker(coat, 0.45), x - 12, y - 45, 24, 45); box(g, darker(coat, 0.7), x - 9, y - 42, 18, 39);
    box(g, sk, x - 9, y - 66, 18, 21);
    for (const dx of [-5, 3]) box(g, [40, 20, 30], x + dx + f * 2, y - 60, 3, 6);
    for (let i = 0; i < 3; i++) box(g, [150, 40, 70], x - 6 + (i % 2) * 3, y - 36 + i * 9, 9, 2);
    box(g, [70, 60, 66], x + f * 18 - 3, y - 33, 6, 6); box(g, [255, 220, 130], x + f * 18 - 6, y - 27, 12, 12); box(g, [255, 220, 130, 40], x + f * 18 - 18, y - 39, 36, 36);
  }
  if (p.id === 'kid') box(g, [90, 130, 190], x - 9, y - 18, 18, 9);
  if (p.id === 'finder') box(g, [120, 120, 130], x + f * 18 - 3, y - 40, 6, 30);
  if (p.id === 'healer') { box(g, [120, 255, 170], x - f * 18 - 6, y - 33, 12, 12); box(g, [120, 255, 170, 40], x - f * 18 - 18, y - 45, 36, 36); }
  if (p.id === 'trader') { box(g, [110, 70, 40], x - 18, y - 24, 36, 18); box(g, [255, 220, 90], x - 6, y - 21, 12, 6); }
}

function house(g, T, name, x, y, k, clock) {
  box(g, [0, 0, 0, 70], x - 105, y - 4, 210, 9);
  const wood = T.wood[k % 3];
  if (name === 'Derma') { // a dome over a pore
    [[168, 0], [156, 18], [132, 36], [96, 54], [60, 66]].forEach(([w, up], i) => box(g, i % 2 ? wood : darker(wood, 0.88), x - w / 2, y - up - 18, w, 21));
    box(g, [70, 28, 32], x - 18, y - 33, 36, 36); box(g, [255, 214, 120], x + 36, y - 42, 15, 15);
    for (let i = -1; i <= 1; i++) box(g, [90, 60, 40], x + i * 6 + Math.sin(clock * 0.03 + i + k) * 3, y - 105 + Math.abs(i) * 6, 3, 27);
  } else { // a narrow house with the lights on
    box(g, darker(wood, 0.6), x - 57, y - 99, 114, 102); box(g, wood, x - 54, y - 96, 108, 96);
    for (let i = 0; i < 4; i++) box(g, T.roof[i % 2], x - 72 + i * 12, y - 96 - i * 12, 144 - i * 24, 12);
    box(g, [30, 10, 16], x - 12, y - 39, 24, 42);
    const lit = Math.floor(clock / 55 + k) % 6 !== 0;
    for (const dx of [-39, 18]) { box(g, lit ? [255, 214, 120] : [120, 100, 60], x + dx, y - 75, 21, 24); box(g, wood, x + dx + 9, y - 75, 3, 24); }
  }
}

function node(g, T, name, x, y, lit, held, clock) {
  box(g, [0, 0, 0, 70], x - 42, y - 4, 84, 9);
  if (name === 'Derma') { // a dormant pore: a sealed mound that opens and steams
    box(g, darker(T.stone, 0.7), x - 45, y - 30, 90, 33); box(g, T.stone, x - 36, y - 45, 72, 33); box(g, darker(T.stone, 0.85), x - 24, y - 54, 48, 15);
    if (lit) {
      box(g, [60, 20, 30], x - 15, y - 48, 30, 15);
      for (let i = 0; i < 5; i++) box(g, [255, 250, 245, 150 - i * 20], x - 9 + Math.sin(clock * 0.08 + i) * 8, y - 60 - i * 18 - ((clock / 2) % 16), 18 + i * 3, 12);
    } else { box(g, [140, 80, 90], x - 15, y - 48, 30, 6); box(g, [140, 80, 90], x - 3, y - 54, 6, 18); }
  } else { // a dark window standing alone
    box(g, [70, 50, 52], x - 36, y - 108, 72, 108); box(g, lit ? [255, 214, 120] : [20, 14, 20], x - 27, y - 99, 54, 81);
    box(g, [70, 50, 52], x - 3, y - 99, 6, 81); box(g, [70, 50, 52], x - 27, y - 63, 54, 6);
    if (lit) { box(g, [255, 220, 130, 50 + Math.floor(Math.sin(clock * 0.05) * 20)], x - 60, y - 126, 120, 120); }
    else box(g, [180, 170, 190, 60], x - 30 + Math.sin(clock * 0.03) * 6, y - 92, 12, 60); // a curtain
  }
  if (held > 0) { box(g, [0, 0, 0, 180], x - 24, y - 140, 48, 7); box(g, [255, 220, 120], x - 23, y - 139, Math.floor(46 * held / D.NODE_TICKS), 5); }
}

function instrument(g, T, name, x, y, flash, big, clock) {
  const s = big ? 1.5 : 1, hot = [255, 232, 130];
  box(g, [0, 0, 0, 70], x - 30 * s, y - 4, 60 * s, 9);
  if (name === 'Derma') { // drums
    const sw = flash ? Math.sin(clock * 0.6) * 3 : 0;
    box(g, [110, 60, 50], x - 27 * s, y - 51 * s, 54 * s, 54 * s); box(g, flash ? hot : [236, 200, 170], x - 27 * s, y - 60 * s + sw, 54 * s, 15 * s); box(g, [60, 30, 30], x - 27 * s, y - 36 * s, 54 * s, 6 * s);
  } else { // music box keys / a great comb
    box(g, [90, 70, 60], x - 30 * s, y - 36 * s, 60 * s, 39 * s);
    for (let i = 0; i < 5; i++) box(g, flash ? hot : [226, 214, 190], x - 27 * s + i * 12 * s, y - (60 + (flash ? 6 : 0)) * s + i % 2 * 6 * s, 9 * s, 27 * s);
  }
  if (flash) box(g, [255, 232, 130, 70], x - 54 * s, y - 100 * s, 108 * s, 100 * s);
}

// six sights each, one drawing each, about their own feet
const SIGHTS = {
  Derma: [
    (g, x, y) => { for (let i = 0; i < 10; i++) box(g, [236, 200, 90], x - 120 + i * 24, y - 6 - (i % 2) * 3, 18, 6); },
    (g, x, y) => { box(g, [120, 70, 60], x - 100, y - 90, 200, 93); box(g, [150, 90, 74], x - 80, y - 126, 160, 40); box(g, [70, 40, 36], x - 12, y - 60, 24, 24); },
    (g, x, y, c) => { box(g, [90, 40, 50], x - 45, y - 18, 90, 21); box(g, [30, 12, 20], x - 30, y - 12, 60, 12); for (let i = 0; i < 3; i++) box(g, [255, 214, 170, 90 - i * 25], x - 36 + i * 12, y - 24 - i * 12 - (c / 2 % 10), 36 - i * 8, 6); },
    (g, x, y) => { box(g, [250, 200, 190], x - 120, y - 30, 240, 36); box(g, [170, 220, 230], x - 96, y - 39, 192, 30); for (let k = 0; k < 3; k++) box(g, [250, 230, 220], x - 132 - k * 12, y - 12 + k * 9, 30, 9); },
    (g, x, y) => { for (let i = 0; i < 9; i++) { const h = 90 + (i * 37) % 60; box(g, [60, 40, 40], x - 120 + i * 30, y - h, 6, h); box(g, [90, 60, 50], x - 120 + i * 30 - 6, y - h - 6, 12, 6); } },
    (g, x, y) => { box(g, [190, 130, 90], x - 60, y - 24, 120, 27); box(g, [230, 170, 120], x - 42, y - 36, 84, 18); box(g, [90, 60, 50], x - 3, y - 96, 6, 66); box(g, [240, 80, 80], x + 3, y - 96, 36, 21); },
  ],
  Lethe: [
    (g, x, y) => { box(g, [96, 60, 50], x - 18, y - 36, 36, 6); box(g, [96, 60, 50], x - 3, y - 36, 6, 36); box(g, [240, 236, 226], x - 18, y - 48, 36, 9); box(g, [240, 236, 226], x - 6, y - 60, 12, 12); box(g, [255, 255, 255, 80], x - 12, y - 90, 24, 18); },
    (g, x, y) => { for (let i = 0; i < 8; i++) { box(g, [120, 90, 90], x - 90 + i * 24, y - 12 - i * 21, 60, 12); box(g, [80, 56, 60], x - 90 + i * 24, y - i * 21, 60, 6); } box(g, [255, 230, 140], x + 90, y - 180, 18, 18); },
    (g, x, y) => { box(g, [90, 56, 60], x - 60, y - 140, 120, 143); box(g, [60, 36, 40], x - 3, y - 134, 6, 128); box(g, [200, 170, 80], x - 12, y - 70, 6, 12); box(g, [200, 170, 80], x + 6, y - 70, 6, 12); },
    (g, x, y) => { box(g, [90, 70, 60], x - 3, y - 120, 6, 120); box(g, [60, 80, 130], x - 24, y - 114, 48, 66); box(g, [60, 80, 130], x - 12, y - 54, 24, 24); box(g, [236, 226, 200], x + 12, y - 80, 6, 6); },
    (g, x, y, c) => { const r = Math.floor(Math.sin(c * 0.03) * 6); box(g, [120, 80, 56], x - 36, y - 6, 72, 6); box(g, [150, 100, 70], x - 24 + r, y - 72, 6, 66); box(g, [150, 100, 70], x + 18 + r, y - 72, 6, 66); box(g, [150, 100, 70], x - 24 + r, y - 48, 48, 9); box(g, [150, 100, 70], x - 24 + r, y - 80, 48, 6); },
    (g, x, y) => { box(g, [240, 240, 240], x - 60, y - 72, 6, 72); box(g, [240, 240, 240], x + 54, y - 72, 6, 72); box(g, [240, 240, 240], x - 60, y - 72, 120, 9); box(g, [240, 240, 240], x - 60, y - 42, 120, 6); },
  ],
};

function mouth(g, T, name, gx, gy, phase, clock) {
  box(g, [30, 18, 20, 120], gx - 33, gy - 9, 66, 18);
  if (phase === 1) {
    for (let i = 0; i < 4; i++) { const up = (clock * 2 + i * 13) % 30; box(g, [...T.jet, 150], gx - 24 + i * 15 + (i % 2) * 3, gy - 6 - up / 2, 6, 6); }
    box(g, [20, 10, 14, 180], gx - 21, gy - 5, 42, 10);
  } else if (phase === 2) {
    box(g, [20, 10, 14], gx - 36, gy - 12, 72, 24);
    for (let k = 0; k < 7; k++) box(g, [...T.jet, 220 - k * 24], gx - 18 + (k % 2) * 6, gy - 12 - k * 18, 36 - k * 3, 12);
  }
}

export function standingDeeper(name, screen, ws, cx, cy, clock, viewer) {
  const d = ws.deeper;
  if (!d) return [];
  const C = D.CFG[name], T = THEME[name], spec = WORLDS[name], out = [];
  const on = (x, y, pad) => x - cx > -pad && y - cy > -pad && x - cx < W + pad && y - cy < H + pad;
  const add = (id, x, y, pad, draw, sort = y) => {
    if (!on(x, y, pad)) return;
    out.push({ id, y: sort, draw: () => { const sx = Math.round(x - cx), sy = Math.round(y - cy); draw(pixelled(screen, sx, sy, CELL), sx, sy); } });
  };
  const near = (p, r) => viewer && Math.hypot(viewer.x - p.x, viewer.y - p.y) < r;
  const V = C.village;
  if (on(V.x, V.y, 800)) {
    add(undefined, V.x, V.y, 760, (g, x, y) => {
      for (let k = -4; k <= 4; k++) { const half = 380 - k * k * 10; box(g, T.plank, x - half, y + k * 48 - 24, half * 2, 48); }
      nameplate(screen, C.vname, x, y - 330, rgb(255, 224, 150));
    }, V.y - 600);
    D.houses(name).forEach((h, k) => add(`dhouse ${k}`, h.x, h.y, 220, (g, x, y) => house(g, T, name, x, y, k, clock)));
    add('dfire', V.x, V.y - 40, 120, (g, x, y) => { box(g, [60, 40, 30], x - 6, y - 24, 12, 27); for (let i = 0; i < 4; i++) box(g, [255, 130 + i * 36, 40], x - 12 + i * 6, y - 6 - ((clock / 3 + i * 7) % 18), 9, 12); });
    D.residents(name, clock).forEach((p, n) => add(`dfolk ${p.id}`, p.x, p.y, 120, (g, x, y) => { person(g, T, name, p, x, y, clock, n); if (near(p, 220)) nameplate(screen, p.name, x, y - (p.id === 'beast' ? 120 : 92), rgb(255, 232, 200)); }));
  }
  add('dsign', C.sign.x, C.sign.y, 100, (g, x, y) => { box(g, [90, 70, 50], x - 3, y - 70, 6, 72); box(g, [120, 96, 66], x - 33, y - 78, 72, 21); box(g, [200, 180, 120], x - 21, y - 72, 48, 6); });
  C.nodes.forEach((w, i) => add(`dnode ${i}`, w.x, w.y, 260, (g, x, y) => node(g, T, name, x, y, d.lit[i], d.held[i], clock)));
  C.parts.forEach((p, i) => { if (d.repair === 1 && !d.parts[i]) add(`dpart ${i}`, p.x, p.y, 120, (g, x, y) => {
    for (let k = 0; k < 4; k++) box(g, [200, 190, 170, 200], x - 18 + k * 10, y - 6 - ((clock / 4 + k * 9) % 14), 6, 6);
    box(g, [150, 150, 160], x - 12, y - 6, 24, 9);
    if (d.partHeld[i] > 0) { box(g, [0, 0, 0, 180], x - 24, y - 52, 48, 7); box(g, [150, 255, 160], x - 23, y - 51, Math.floor(46 * d.partHeld[i] / D.PART_TICKS), 5); }
  }); });
  if (on(C.site.x, C.site.y, 700)) {
    const R = D.ringer(name);
    add('dringer', R.x, R.y, 160, (g, x, y) => instrument(g, T, name, x, y, false, true, clock));
    D.bells(name).forEach(b => add(`dbell ${b.i}`, b.x, b.y, 120, (g, x, y) => instrument(g, T, name, x, y, d.tune.flash === b.i, false, clock)));
    if (d.tune.s === 2 && d.vault < 2) { const h = D.hatch(name); add('dhatch', h.x, h.y, 120, (g, x, y) => { box(g, [50, 40, 46], x - 45, y - 18, 90, 30); box(g, [10, 10, 14], x - 33, y - 12, 66, 18); box(g, [255, 232, 200, 90 + (clock % 40)], x - 12, y - 20, 24, 12); }); }
    if (d.tune.s === 1) add(undefined, C.site.x, C.site.y, 700, (g, x, y) => nameplate(screen, `TUNE ${d.tune.round + 1} OF 3  NOTE ${d.tune.pos}/${D.ROUNDS[d.tune.round].length}`, x, y - 220, rgb(255, 232, 130)), C.site.y - 400);
  }
  D.glow(name).forEach((p, i) => { if (!d.gone[`glow:${i}`]) add(`dglow ${i}`, p.x, p.y, 80, (g, x, y) => { box(g, [90, 255, 190, 30 + (clock + i * 9) % 30], x - 30, y - 24, 60, 36); box(g, [230, 255, 230], x - 6, y - 24, 12, 12); box(g, [150, 230, 190], x - 12, y - 18, 24, 12); }); });
  D.lost(name).forEach((f, i) => { if (d.kid === 1 && !d.lostFound[i]) add(`dlost ${i}`, f.x, f.y, 60, (g, x, y) => { const hop = Math.floor(clock / 40 + i) % 4 === 0 ? 9 : 0; box(g, [230, 190, 90], x - 9, y - 12 - hop, 18, 12); box(g, [255, 250, 210], x - 3, y - 18 - hop, 6, 6); }); });
  C.spots.forEach((s, i) => add(`dsight ${i}`, s.x, s.y, 320, (g, x, y) => { SIGHTS[name][i](g, x, y, clock); if (near(s, 400)) nameplate(screen, d.seen[i] ? C.sights[i][0] : 'SOMETHING STRANGE', x, y - 190, rgb(255, 232, 200)); }));
  if (!d.chest) add('dchest', C.chest.x, C.chest.y, 80, (g, x, y) => { box(g, [90, 60, 36], x - 24, y - 24, 48, 27); box(g, [170, 140, 50], x - 24, y - 24, 48, 6); box(g, [220, 200, 90], x - 4, y - 18, 8, 9); });
  const x0 = cx - 100, y0 = cy - 100, x1 = cx + W + 100, y1 = cy + H + 100;
  for (const g of D.gulpersIn(name, x0, y0, x1, y1)) add(`djet ${g.id}`, g.x, g.y, 80, (gg, x, y) => mouth(gg, T, name, x, y, D.gulperPhase(g, clock), clock), g.y - 1000);
  for (const t of D.loose(name, spec, d, x0, y0, x1, y1)) {
    if (t.what === 'a') add(`dmat ${t.key}`, t.x, t.y, 40, (g, x, y) => { for (let k = -2; k <= 2; k++) box(g, name === 'Derma' ? [120, 76, 50] : [250, 236, 200], x + k * 4 - 1, y - 24 + Math.abs(k) * 5 + Math.sin(clock * 0.03 + k + t.h * 9) * 2, 3, 24 - Math.abs(k) * 5); box(g, [255, 255, 200, 80], x - 3, y - 42, 6, 6); });
    else add(`dmat ${t.key}`, t.x, t.y, 40, (g, x, y) => { box(g, name === 'Derma' ? [150, 80, 70] : [236, 226, 206], x - 12, y - 12, 24, 12); box(g, name === 'Derma' ? [190, 110, 100] : [255, 246, 226], x - 9, y - 15, 18, 6); box(g, [255, 255, 200, 80], x - 3, y - 27, 6, 6); });
  }
  const m = d.boss;
  if (on(C.lair.x, C.lair.y, 900)) {
    if (m.s === 0) add('dboss asleep', C.lair.x, C.lair.y, 300, (g, x, y) => { const br = Math.floor(clock / 60) % 2 * 6; box(g, darker(T.boss, 0.7), x - 120, y - 54 - br, 240, 57 + br); box(g, T.boss, x - 96, y - 84 - br, 192, 36); box(g, darker(T.boss, 1.15), x - 54, y - 102 - br, 108, 24); box(g, [255, 230, 120, 60], x - 12, y - 66, 24, 12); }, C.lair.y);
    if (m.s === 1) {
      add(undefined, C.lair.x, C.lair.y, 900, (g, x, y) => {
        for (let a = 0; a < 40; a++) { const an = a / 40 * 6.283; box(g, [255, 214, 110, 90], x + Math.cos(an) * D.ARENA_R - 3, y + Math.sin(an) * D.ARENA_R - 3, 9, 9); }
        const w = 360; box(g, [0, 0, 0, 180], x - w / 2, y - D.ARENA_R - 90, w, 12); box(g, [200, 70, 70], x - w / 2 + 2, y - D.ARENA_R - 88, Math.floor((w - 4) * m.hp / D.MOTHER_HP), 8);
        nameplate(screen, C.bossName, x, y - D.ARENA_R - 112, rgb(255, 190, 150));
      }, C.lair.y - 900);
      for (const s of m.slams) {
        const t = Math.min(1, (clock - s.at) / s.tel);
        add(`dslam ${s.x},${s.y},${s.at}`, s.x, s.y, 180, (g, x, y) => {
          box(g, [200, 40, 40, 50 + Math.floor(t * 90)], x - 99, y - 33, 198, 66);
          for (let a = 0; a < 20; a++) { const an = a / 20 * 6.283; box(g, [255, 90, 70], x + Math.cos(an) * 100 - 4, y + Math.sin(an) * 66 - 4, 9, 9); }
          const r = 100 * t; for (let a = 0; a < 16; a++) { const an = a / 16 * 6.283; box(g, [255, 200, 120], x + Math.cos(an) * r - 3, y + Math.sin(an) * r * 0.66 - 3, 6, 6); }
        }, s.y - 900);
      }
      if (m.stun && m.stun.until > clock) add('dboss head', m.stun.x, m.stun.y, 200, (g, x, y) => {
        box(g, darker(T.boss, 0.7), x - 90, y - 54, 180, 57); box(g, T.boss, x - 72, y - 78, 144, 30);
        box(g, [255, 220, 90], x - 33, y - 66, 24, 24); box(g, [255, 220, 90], x + 12, y - 66, 24, 24); box(g, [20, 10, 4], x - 24, y - 60, 6, 12); box(g, [20, 10, 4], x + 21, y - 60, 6, 12);
        box(g, [255, 255, 255, 60 + (clock % 20) * 3], x - 100, y - 90, 200, 6);
      });
    }
  }
  return out;
}
