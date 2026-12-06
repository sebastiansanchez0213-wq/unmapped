// The folk of Midden, Derma and Lethe on screen, with their houses, landmarks, finds and animals, and Midden's
// mountains. All in hard square pixels. Everything here is something that stands up, so it comes back as
// [{ y, draw }] to be sorted in with the crew.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as F from '../sim/folk.js';
import { WORLDS } from '../sim/worlds.js';
import { PLACES } from '../sim/villages.js';
import { peaksIn } from '../sim/peaks.js';
import { hash } from '../sim/smallplanet.js';
import { G, rgb } from './g.js';
import { pixelled } from './pixelled.js';
import { creature } from './arkart.js';
import { textWidth } from './pixeltext.js';

const CELL = 3;
const box = (g, colour, x, y, w, h) => { g.color(...colour); g.fill(x, y, w, h); };
const poly = (g, colour, points) => { g.color(...colour); g.poly(points.map(p => p[0]), points.map(p => p[1])); };
const shade = (g, x, y, w) => box(g, [0, 0, 0, 70], x - w / 2, y - 4, w, 9);
const darker = (c, k = 0.6) => c.map(v => Math.round(v * k));

// ---- mountains ----

const heaps = new Map(); // `${size} ${variant}` -> picture
const SCRAPS = [[120, 62, 50], [62, 92, 112], [150, 148, 124], [150, 124, 54], [96, 66, 92]];

/** One mountain of rubbish, drawn once: `r` is half its width. */
function heapPicture(r, v) {
  const key = `${r} ${v}`;
  let made = heaps.get(key);
  if (made) return made;
  const wide = Math.ceil(r * 2.3), high = Math.ceil(r * 1.7);
  made = Object.assign(document.createElement('canvas'), { width: wide, height: high });
  const g = pixelled(new G(made.getContext('2d')), 0, 0, 6), mid = wide / 2, foot = high - r * 0.3;
  const top = [mid + (hash(v, 1, 821) - 0.5) * r * 0.5, 10 + hash(v, 2, 821) * r * 0.2];
  const ridge = [[mid - r * 1.1, foot], [mid - r * 0.8, foot - r * (0.45 + 0.2 * hash(v, 3, 821))], [mid - r * 0.42, foot - r * (0.65 + 0.25 * hash(v, 4, 821))], top,
    [mid + r * 0.4, foot - r * (0.7 + 0.25 * hash(v, 5, 821))], [mid + r * 0.78, foot - r * (0.4 + 0.25 * hash(v, 6, 821))], [mid + r * 1.1, foot]];
  const base = [[mid + r * 0.8, foot + r * 0.24], [mid, high - 2], [mid - r * 0.8, foot + r * 0.24]];
  poly(g, [12, 18, 8], [...ridge, ...base].map(([x, y]) => [x + (x - mid) * 0.05, y - 5]));
  poly(g, [60, 78, 42], [...ridge, ...base]);
  poly(g, [36, 50, 28], [top, ...ridge.slice(4), base[0], base[1]]); // the side away from the light
  poly(g, [88, 108, 58], [top, ridge[2], [mid - r * 0.5, foot - r * 0.45], [mid - r * 0.06, foot - r * 0.8]]);
  for (let i = 0; i < r * 0.7; i++) { // what it is made of
    const u = hash(v, i, 822) * 2 - 1, d = hash(v, i, 823);
    const x = mid + u * r * (0.3 + d * 0.7), y = top[1] + (foot - top[1]) * Math.max(d, Math.abs(u) * 0.75) + 4;
    const c = SCRAPS[Math.floor(hash(v, i, 824) * SCRAPS.length)];
    box(g, u > 0.1 ? darker(c, 0.55) : darker(c, 0.85), x, y, 6 + Math.floor(hash(v, i, 825) * 3) * 6, 6);
  }
  heaps.set(key, made);
  return made;
}

export function standingPeaks(g, cx, cy) {
  return peaksIn(cx - 300, cy - 200, cx + W + 300, cy + H + 460).map(p => {
    const r = Math.round(p.r / 20) * 20, picture = heapPicture(r, p.v);
    return { id: `peak ${p.x},${p.y}`, y: p.y + r * 0.2, draw: () => g.ctx.drawImage(picture, Math.round(p.x - cx - picture.width / 2), Math.round(p.y - cy - picture.height + r * 0.62)) };
  });
}

// ---- houses and the people ----

function house(g, name, x, y, h, clock) {
  shade(g, x, y, 170);
  const warm = [255, 214, 120];
  if (name === 'Midden') { // an alien hive-pod: a fat bulb of fused tin on three jointed legs, glowing slits, a spire and a feeler
    const k = (h.village * 5 + h.k) % 4, tall = 70 + k * 22 + (h.k % 3) * 14;
    const hue = [[120, 70, 150], [60, 130, 120], [150, 90, 70], [80, 100, 160]][k], glow = [[190, 255, 120], [255, 120, 220], [120, 240, 255], [255, 230, 90]][k];
    const sway = Math.sin(clock * 0.03 + h.k * 1.3);
    shade(g, x, y, 230);
    for (const [dx, lean] of [[-72, -9], [0, 0], [72, 9]]) { box(g, [50, 44, 56], x + dx - 6 + lean, y - 36, 12, 39); box(g, [90, 80, 96], x + dx - 12 + lean * 2, y - 6, 24, 9); } // the legs
    [[184, 0], [168, 18], [138, 36], [100, 54], [60, 66]].forEach(([w, up], i) => box(g, i % 2 ? hue : darker(hue, 0.82), x - w / 2, y - 24 - tall + up * tall / 66 - (i ? 0 : 0), w, tall / 3 + 6)); // the bulb
    box(g, darker(hue, 0.55), x - 92, y - 24 - tall / 3, 184, 12); // a band round it
    for (let i = -2; i <= 2; i++) box(g, glow, x + i * 33 - 9, y - 30 - tall * 0.62, 18, 6 + (Math.floor(clock / 20 + i + h.k) % 3 === 0 ? 6 : 0)); // slits that blink
    box(g, [30, 16, 40], x - 18, y - 60, 36, 36); box(g, glow, x - 9, y - 51, 18, 9); // the round door, with an eye in it
    box(g, darker(hue, 0.7), x - 6, y - 24 - tall - 54, 12, 54); // the spire
    box(g, glow, x - 9 + sway * 12, y - 24 - tall - 66, 18, 12); // the feeler's light
    box(g, darker(hue, 0.7), x - 3 + sway * 6, y - 24 - tall - 60, 6, 9);
    for (const side of [-1, 1]) { box(g, [96, 86, 104], x + side * 96 - 6, y - 24 - tall * 0.5, 12, 6); box(g, glow, x + side * 111 - 6, y - 30 - tall * 0.5, 12, 12); } // side lamps
  } else if (name === 'Derma') { // a dome over a pore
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

function person(g, name, x, y, p, clock) {
  const bob = p.walking ? Math.floor(clock / 9 + p.k) % 2 * 3 : Math.floor(clock / 40 + p.k) % 2, f = p.face;
  shade(g, x, y, 34);
  y -= bob;
  const coat = [[150, 90, 60], [70, 110, 130], [120, 100, 150], [90, 130, 80]][(p.village * 2 + p.k) % 4];
  if (name === 'Midden') { // a Sifter: tall teardrop, three eyes, four arms, two feelers, no legs (it hovers on little tendrils)
    const sk = [[110, 190, 150], [190, 120, 200], [220, 170, 90], [120, 160, 220]][(p.village * 2 + p.k) % 4], float = Math.floor(clock / 14 + p.k) % 2 * 3;
    y -= 9 + float;
    for (const dx of [-9, 0, 9]) box(g, darker(sk, 0.5), x + dx - 1 + Math.sin(clock * 0.1 + dx) * 2, y, 3, 12); // tendrils
    box(g, darker(sk, 0.7), x - 21, y - 33, 42, 36); box(g, sk, x - 18, y - 36, 36, 36); // the belly
    box(g, sk, x - 12, y - 60, 24, 27); box(g, sk, x - 9, y - 78, 18, 21); // narrowing up to the head
    box(g, darker(sk, 0.8), x - 18, y - 24, 36, 6); // a sash of finds
    for (const dx of [-6, 0, 6]) box(g, [255, 255, 200], x + dx - 1 + f * 2, y - 72 + (dx === 0 ? -6 : 0), 6, 6), box(g, [30, 10, 40], x + dx + 1 + f * 2, y - 70 + (dx === 0 ? -6 : 0), 3, 3); // three eyes
    for (const s of [-1, 1]) { // two pairs of arms
      box(g, darker(sk, 0.75), x + s * 21, y - 51, 12, 6); box(g, darker(sk, 0.75), x + s * 30, y - 45, 6, 12);
      box(g, darker(sk, 0.75), x + s * 21, y - 30, 12, 6); box(g, [220, 220, 200], x + s * 30, y - 27, 6, 6);
    }
    for (const s of [-1, 1]) { box(g, darker(sk, 0.6), x + s * 6 - 1, y - 99, 3, 21); box(g, [255, 240, 120], x + s * 6 - 3 + Math.sin(clock * 0.06 + s) * 3, y - 105, 6, 6); } // feelers
    box(g, coat, x - 6, y - 15, 12, 6);
  } else if (name === 'Derma') { // round and pink, with a tuft
    const body = [232, 168, 150];
    box(g, darker(body, 0.7), x - 18, y - 33, 36, 33);
    box(g, body, x - 15, y - 36, 30, 33);
    box(g, body, x - 18, y - 27, 36, 18);
    for (const dx of [-9, 6]) { box(g, [255, 255, 255], x + dx + f * 3 - 1, y - 30, 8, 9); box(g, [40, 16, 20], x + dx + f * 3 + 2, y - 27, 3, 6); }
    box(g, coat, x - 15, y - 15, 30, 9);
    for (let i = -1; i <= 1; i++) box(g, [110, 70, 44], x + i * 6 - 1, y - 51 + Math.abs(i) * 4 + Math.sin(clock * 0.05 + i) * 2, 3, 15);
    for (const dx of [-12, 6]) box(g, darker(body, 0.7), x + dx, y - 3, 6, 6);
  } else { // tall and pale, written on, with a lamp
    const skin = [232, 224, 216];
    box(g, darker(coat, 0.45), x - 12, y - 45, 24, 45);
    box(g, darker(coat, 0.7), x - 9, y - 42, 18, 39);
    box(g, skin, x - 9, y - 66, 18, 21);
    for (const dx of [-5, 3]) box(g, [40, 20, 30], x + dx + f * 2, y - 60, 3, 6);
    for (let i = 0; i < 3; i++) box(g, [150, 40, 70], x - 6 + (i % 2) * 3, y - 36 + i * 9, 9, 2);
    box(g, [70, 60, 66], x + f * 18 - 3, y - 33, 6, 6);
    box(g, [255, 220, 130], x + f * 18 - 6, y - 27, 12, 12);
    box(g, [255, 220, 130, 40], x + f * 18 - 18, y - 39, 36, 36);
  }
}

// ---- the landmarks: one drawing each, about their own feet ----

const SIGHT_ART = {
  Midden: [
    (g, x, y) => { box(g, [110, 130, 116], x - 90, y - 105, 180, 105); box(g, [132, 152, 136], x - 72, y - 123, 144, 24); for (const dx of [-54, 18]) { box(g, [30, 44, 36], x + dx, y - 78, 36, 21); box(g, [150, 170, 150], x + dx, y - 84, 36, 6); } box(g, [96, 116, 102], x - 9, y - 69, 18, 39); box(g, [30, 44, 36], x - 33, y - 21, 66, 9); },
    (g, x, y) => { box(g, [196, 150, 44], x - 140, y - 84, 280, 78); box(g, [150, 110, 30], x - 140, y - 18, 280, 12); for (let i = -120; i < 120; i += 48) box(g, [60, 80, 90], x + i, y - 57, 33, 27); for (const dx of [-96, 72]) box(g, [24, 22, 20], x + dx, y - 108, 36, 27); },
    (g, x, y) => { poly(g, [60, 50, 40], [[x - 130, y], [x, y - 150], [x + 130, y]]); for (let i = 0; i < 110; i++) { const u = hash(i, 1, 831) * 2 - 1, d = hash(i, 2, 831); box(g, SCRAPS[i % 5], x + u * 120 * d, y - 150 + 144 * Math.max(d, Math.abs(u) * 0.8), 15, 9); } },
    (g, x, y) => { box(g, [34, 24, 22], x - 80, y - 84, 160, 72); box(g, [58, 40, 34], x - 80, y - 96, 160, 15); box(g, [226, 222, 204], x - 66, y - 48, 132, 18); for (let i = 0; i < 9; i++) box(g, [24, 18, 16], x - 57 + i * 14, y - 48, 6, 12); for (const dx of [-72, 60]) box(g, [24, 18, 16], x + dx, y - 12, 12, 12); },
    (g, x, y, t) => { const up = Math.sin(t * 0.12) * (t ? 12 : 0); box(g, [196, 168, 90], x - 3, y - 150, 6, 150); box(g, [220, 214, 196], x - 45, y - 78 + up, 90, 36); box(g, [220, 214, 196], x + 24, y - 111 + up, 24, 42); box(g, [180, 60, 60], x - 45, y - 78 + up, 90, 9); box(g, [180, 60, 60], x + 15, y - 111 + up, 12, 36); for (const dx of [-39, -18, 12, 30]) box(g, [190, 184, 170], x + dx, y - 42 + up, 9, 30); },
    (g, x, y, t) => { for (let j = 0; j < 4; j++) for (let i = 0; i <= 6 - j; i++) { const bx = x - 84 + j * 12 + i * 24, by = y - 36 - j * 33; box(g, [44, 46, 52], bx, by, 18, 33); box(g, t && (i + j + Math.floor(t / 6)) % 3 === 0 ? [255, 90, 80] : [150, 50, 50], bx + 6, by + 3, 6, 6); for (let k = 0; k < 3; k++) box(g, [150, 154, 164], bx + 3, by + 12 + k * 7, 12, 3); } },
  ],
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
      const ground = name === 'Midden' ? [70, 60, 90, 90] : name === 'Derma' ? [150, 84, 80, 70] : [200, 160, 150, 50];
      for (let k = -6; k <= 6; k++) { const half = name === 'Midden' ? 520 - k * k * 12 : 330 - k * k * 14; if (name !== 'Midden' && Math.abs(k) > 4) continue; box(g, ground, x - half, y + k * 48 - 24, half * 2, 48); }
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
      if (name === 'Midden') { box(g, [214, 180, 90], x - 15, y - 33 + up, 30, 18); box(g, [214, 180, 90], x - 9, y - 39 + up, 18, 30); box(g, [60, 44, 20], x - 6, y - 27 + up, 12, 6); }
      else if (name === 'Derma') { box(g, [150, 100, 60], x - 9, y - 30 + up, 18, 18); box(g, [110, 70, 40], x - 3, y - 48 + up, 3, 21); }
      else { box(g, [220, 226, 236], x - 3, y - 39 + up, 6, 30); box(g, [220, 226, 236], x - 12, y - 39 + up, 24, 6); }
    });
  });
  const kid = f.kid.s === 0 ? P.child : f.kid;
  add('kid', kid.x, kid.y, 90, (g, x, y) => {
    const small = pixelled(screen, x, y, 2);
    shade(g, x, y, 24);
    const hop = f.kid.s === 1 ? Math.floor(clock / 8) % 2 * 4 : 0, body = name === 'Midden' ? [200, 90, 70] : name === 'Derma' ? [244, 188, 170] : [200, 190, 220];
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
        box(g, name === 'Midden' ? [214, 170, 70] : name === 'Derma' ? [232, 244, 248] : [130, 190, 240], bx, by, 9, 6);
        if (Math.floor(clock / 12 + t.h * 20 + k) % 9 === 0) box(g, [255, 255, 255], bx + 3, by - 6, 3, 6);
      }
    } else if (t.what === 'cache') {
      shade(g, x, y, 44);
      const c = name === 'Midden' ? [90, 120, 140] : name === 'Derma' ? [170, 90, 100] : [150, 60, 90];
      box(g, darker(c), x - 21, y - 27, 42, 27); box(g, c, x - 24, y - 36, 48, 12); box(g, [236, 200, 90], x - 3, y - 27, 6, 9);
    } else {
      shade(g, x, y, 60);
      const c = name === 'Midden' ? [92, 80, 62] : name === 'Derma' ? [140, 70, 56] : [186, 178, 190];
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
