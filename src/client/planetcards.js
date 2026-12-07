// How each planet looks on hovermode's list: its colours, a line about it, and a little picture of its ground drawn
// on a 16 by 16 grid of square pixels.

import { rgb } from './g.js';

const hash = (a, b) => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

// box(x, y, w, h, colour) in grid cells
const ground = (box, colour, from = 0) => box(0, from, 16, 16 - from, colour);
const speck = (box, colour, n, seed, from = 0) => {
  for (let i = 0; i < n; i++) box(Math.floor(hash(i, seed) * 16), from + Math.floor(hash(seed, i + 7) * (16 - from)), 1, 1, colour);
};

export const CARDS = {
  Primer: {
    back: [38, 74, 52], ink: [168, 240, 160], about: "PIP'S SCHOOL ON SOFT GREEN GROUND",
    art(box) { ground(box, [120, 180, 255]); ground(box, [74, 150, 70], 10); speck(box, [130, 200, 100], 14, 1, 10); box(7, 3, 3, 7, [236, 236, 244]); box(8, 1, 1, 2, [220, 80, 70]); box(8, 5, 1, 2, [90, 170, 255]); box(6, 8, 1, 3, [220, 80, 70]); box(10, 8, 1, 3, [220, 80, 70]); box(2, 7, 2, 3, [60, 110, 56]); },
  },
  Vigil: {
    back: [70, 76, 108], ink: [214, 224, 255], about: 'THE EYE UNDER A PALE, STORMY SKY',
    art(box) { ground(box, [128, 136, 176]); box(3, 6, 10, 5, [236, 238, 250]); box(5, 5, 6, 7, [236, 238, 250]); box(6, 6, 4, 4, [90, 130, 220]); box(7, 7, 2, 2, [16, 12, 30]); for (let i = 3; i < 13; i += 2) { box(i, 3, 1, 2, [40, 36, 60]); box(i, 12, 1, 2, [40, 36, 60]); } },
  },
  Doodlum: {
    back: [150, 140, 116], ink: [255, 250, 226], about: 'A PAPER WORLD YOU DRAW ON',
    art(box) { ground(box, [246, 240, 222]); for (let j = 3; j < 16; j += 4) box(0, j, 16, 1, [180, 200, 232]); for (const [x, y] of [[2, 9], [3, 8], [4, 7], [5, 8], [6, 9], [7, 10], [8, 9], [9, 8]]) box(x, y, 1, 2, [40, 36, 46]); box(11, 2, 3, 3, [240, 90, 90]); box(10, 11, 2, 4, [90, 190, 110]); box(13, 7, 2, 2, [250, 200, 70]); },
  },
  Hollowhall: {
    back: [54, 34, 74], ink: [224, 190, 255], about: 'A HAUNTED MOOR OF PURPLE SAND',
    art(box) { ground(box, [22, 12, 36]); ground(box, [96, 62, 120], 11); speck(box, [140, 100, 170], 10, 2, 11); box(2, 6, 4, 5, [52, 36, 70]); box(3, 4, 2, 2, [52, 36, 70]); box(3, 8, 1, 2, [255, 200, 90]); box(10, 8, 2, 4, [236, 226, 200]); box(10, 6, 2, 2, [255, 170, 60]); box(11, 5, 1, 1, [255, 230, 140]); box(13, 2, 2, 3, [214, 232, 255]); box(13, 3, 1, 1, [40, 30, 60]); },
  },
  Flesheng: {
    back: [110, 34, 42], ink: [255, 178, 170], about: 'LIVING GROUND AND A SEA OF BLOOD',
    art(box) { ground(box, [186, 86, 88]); speck(box, [214, 120, 112], 18, 3); ground(box, [128, 16, 30], 11); box(0, 12, 6, 1, [170, 34, 44]); box(9, 14, 5, 1, [170, 34, 44]); box(7, 4, 2, 7, [236, 216, 200]); for (const [x, y] of [[4, 3], [5, 4], [6, 5], [9, 4], [10, 3], [11, 2], [8, 2], [8, 3]]) box(x, y, 1, 2, [236, 216, 200]); box(2, 7, 2, 2, [250, 240, 236]); },
  },
  Corona: {
    back: [128, 40, 70], ink: [255, 190, 216], about: 'THE LIVING HEART AND ITS VESSELS',
    art(box) { ground(box, [150, 44, 66]); speck(box, [190, 70, 90], 20, 4); for (let i = 0; i < 16; i++) box(i, 9 + Math.round(Math.sin(i * 0.7) * 2), 1, 3, [90, 16, 40]); box(5, 2, 3, 2, [240, 100, 110]); box(9, 2, 3, 2, [240, 100, 110]); box(4, 3, 9, 3, [240, 100, 110]); box(6, 6, 5, 1, [240, 100, 110]); box(7, 7, 3, 1, [240, 100, 110]); box(6, 3, 2, 1, [255, 200, 200]); box(12, 12, 2, 2, [255, 220, 120]); },
  },
  Tesseron: {
    back: [38, 44, 96], ink: [170, 210, 255], about: 'FOUR DIMENSIONS. Z AND X SLIDE W',
    art(box) { ground(box, [14, 14, 40]); speck(box, [150, 160, 220], 10, 5); const frame = (x, y, s, c) => { box(x, y, s, 1, c); box(x, y + s - 1, s, 1, c); box(x, y, 1, s, c); box(x + s - 1, y, 1, s, c); }; frame(2, 2, 12, [110, 180, 255]); frame(5, 5, 6, [240, 140, 250]); for (const [x, y] of [[3, 3], [4, 4], [12, 3], [11, 4], [3, 12], [4, 11], [12, 12], [11, 11]]) box(x, y, 1, 1, [200, 220, 255]); },
  },
  Gambit: {
    back: [84, 76, 62], ink: [250, 240, 214], about: 'A KINGDOM OF CHESS, BLACK AND CREAM',
    art(box) { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) box(i * 4, j * 4, 4, 4, (i + j) % 2 ? [36, 32, 32] : [236, 226, 200]); box(6, 11, 6, 2, [120, 100, 70]); box(7, 5, 4, 6, [160, 134, 90]); box(8, 3, 2, 2, [160, 134, 90]); box(6, 4, 6, 1, [160, 134, 90]); box(8, 1, 2, 2, [214, 180, 110]); box(7, 2, 4, 1, [214, 180, 110]); },
  },
  Circuitra: {
    back: [18, 70, 56], ink: [150, 255, 200], about: 'A DEAD COMPUTER UNDER BLACK SAND',
    art(box) { ground(box, [14, 26, 22]); const c = [60, 190, 120]; box(0, 3, 9, 1, c); box(8, 3, 1, 6, c); box(8, 8, 8, 1, c); box(3, 10, 1, 6, c); box(3, 10, 7, 1, c); box(12, 0, 1, 5, c); box(12, 11, 4, 1, c); for (const [x, y] of [[8, 3], [3, 10], [12, 5], [9, 10]]) box(x - 1, y - 1, 3, 3, [170, 255, 200]); box(11, 12, 3, 3, [40, 46, 52]); box(12, 13, 1, 1, [255, 90, 80]); },
  },
  Osseon: {
    back: [112, 104, 84], ink: [252, 244, 220], about: 'THE BONE WORLD AND ITS CITIES',
    art(box) { ground(box, [58, 70, 76]); ground(box, [190, 176, 146], 10); speck(box, [226, 216, 188], 14, 6, 10); const bone = [238, 230, 206]; for (let i = 0; i < 4; i++) { box(2 + i * 3, 4 + (i % 2), 1, 7 - (i % 2), bone); box(3 + i * 3, 3 + (i % 2), 1, 2, bone); } box(1, 11, 13, 1, bone); box(12, 12, 3, 3, bone); box(12, 13, 1, 1, [30, 24, 20]); box(14, 13, 1, 1, [30, 24, 20]); },
  },
  Tempus: {
    back: [70, 52, 110], ink: [220, 196, 255], about: 'TIME BROKEN. YSMERE AND THE PAUSE',
    art(box) { ground(box, [44, 30, 70]); ground(box, [150, 120, 130], 13); const gold = [230, 190, 90], sand = [252, 226, 150]; box(4, 1, 8, 1, gold); box(4, 13, 8, 1, gold); for (let i = 0; i < 5; i++) { box(5 + i * 0.6 | 0, 2 + i, 8 - 2 * (i * 0.6 | 0) - 2, 1, i < 3 ? [150, 190, 230] : sand); box(5 + (4 - i) * 0.6 | 0, 8 + i, 8 - 2 * ((4 - i) * 0.6 | 0) - 2, 1, i > 1 ? sand : [150, 190, 230]); } box(7, 7, 2, 1, sand); box(1, 4, 2, 2, [190, 160, 255]); box(13, 9, 2, 2, [190, 160, 255]); },
  },
  Null: {
    back: [66, 66, 72], ink: [226, 226, 234], about: 'GREY SAND THAT IS BEING DELETED',
    art(box) { ground(box, [122, 122, 128]); speck(box, [156, 156, 162], 24, 7); box(2, 2, 5, 4, [4, 4, 6]); box(3, 6, 3, 1, [4, 4, 6]); box(9, 7, 6, 6, [4, 4, 6]); box(8, 9, 1, 3, [4, 4, 6]); box(11, 2, 3, 3, [255, 180, 90]); box(12, 3, 1, 1, [255, 240, 190]); box(3, 11, 2, 3, [240, 130, 190]); box(7, 1, 1, 1, [255, 255, 255]); },
  },
  Corridor: {
    back: [100, 82, 54], ink: [255, 230, 176], about: 'A SCHOOL THAT LOOPS, WORSE EACH TIME',
    art(box) { ground(box, [180, 160, 120]); for (let k = 0; k < 5; k++) { box(k, k, 16 - 2 * k, 1, [120, 100, 72]); box(k, 15 - k, 16 - 2 * k, 1, [90, 72, 52]); box(k, k, 1, 16 - 2 * k, [136, 114, 80]); box(15 - k, k, 1, 16 - 2 * k, [136, 114, 80]); } box(5, 5, 6, 6, [30, 22, 18]); box(7, 6, 2, 4, [120, 40, 36]); for (const y of [5, 7, 9]) { box(1, y, 2, 1, [80, 130, 150]); box(13, y, 2, 1, [80, 130, 150]); } box(7, 1, 2, 1, [255, 250, 200]); },
  },
  Mire: {
    back: [52, 48, 30], ink: [200, 220, 130], about: 'A DARK SWAMP OF MUD THAT PULLS',
    art(box) { ground(box, [30, 36, 30]); ground(box, [62, 52, 34], 8); speck(box, [92, 78, 48], 14, 8, 8); box(2, 11, 5, 2, [30, 24, 18]); box(10, 13, 4, 2, [30, 24, 18]); box(3, 3, 1, 8, [44, 34, 24]); box(1, 4, 3, 1, [44, 34, 24]); box(4, 2, 2, 1, [44, 34, 24]); box(10, 6, 3, 4, [90, 70, 40]); box(11, 7, 1, 2, [255, 220, 110]); box(11, 4, 1, 2, [90, 70, 40]); box(7, 12, 2, 1, [160, 255, 190]); },
  },
  Midden: {
    back: [52, 72, 34], ink: [188, 232, 110], about: 'TRASH MOUNTAINS IN A GREEN FOG',
    art(box) { ground(box, [34, 48, 26]); for (let j = 0; j < 9; j++) { box(5 - j * 0.6 | 0, 4 + j, 2 + (j * 1.2 | 0), 1, [66, 84, 46]); box(11 - j * 0.45 | 0, 7 + j, 2 + (j * 0.9 | 0), 1, [52, 68, 38]); } speck(box, [150, 80, 60], 7, 9, 8); speck(box, [90, 130, 150], 6, 10, 8); speck(box, [180, 176, 140], 5, 11, 7); box(1, 1, 5, 2, [100, 140, 70]); box(9, 3, 6, 1, [100, 140, 70]); },
  },
  Derma: {
    back: [150, 84, 76], ink: [255, 214, 200], about: 'ONE ENDLESS SKIN, FULL OF THINGS',
    art(box) { ground(box, [222, 158, 138]); speck(box, [200, 130, 112], 16, 12); for (const [x, y] of [[2, 3], [5, 2], [12, 4], [14, 9], [3, 13]]) { box(x, y - 2, 1, 3, [100, 62, 44]); box(x, y + 1, 1, 1, [176, 110, 96]); } for (let i = 0; i < 6; i++) box(4 + i * 2, 9 + (i % 2), 2, 2, [196, 96, 100]); box(14, 9, 1, 1, [20, 8, 10]); box(7, 4, 4, 3, [246, 230, 224]); box(8, 5, 2, 2, [60, 20, 24]); },
  },
  Lethe: {
    back: [104, 24, 48], ink: [255, 170, 196], about: 'RED VELVET THAT CHANGES UNSEEN',
    art(box) { ground(box, [128, 22, 46]); for (let i = 1; i < 16; i += 4) box(i, 0, 1, 16, [96, 12, 34]); ground(box, [80, 14, 32], 12); box(5, 3, 6, 10, [52, 24, 20]); box(6, 4, 4, 9, [126, 62, 46]); box(9, 8, 1, 1, [240, 204, 90]); box(2, 9, 1, 3, [236, 228, 214]); box(2, 7, 1, 2, [255, 200, 80]); box(13, 4, 2, 2, [240, 232, 226]); box(12, 5, 1, 1, [240, 232, 226]); },
  },
  Loom: {
    back: [124, 96, 66], ink: [255, 232, 190], about: 'PULL THE THREADS, MOVE THE LAND',
    art(box) { ground(box, [196, 168, 128]); for (let i = 1; i < 16; i += 3) { box(i, 0, 1, 16, [172, 142, 104]); box(0, i, 16, 1, [214, 190, 150]); } box(0, 5, 16, 6, [20, 14, 38]); box(2, 5, 3, 3, [196, 72, 66]); box(7, 8, 3, 3, [76, 128, 190]); box(11, 5, 3, 3, [222, 176, 70]); for (let i = 0; i < 12; i++) box(14, i, 1, 1, [255, 214, 90]); },
  },
  Murmur: {
    back: [32, 36, 58], ink: [190, 230, 250], about: 'YOU SEE ONLY WHAT YOU HEAR',
    art(box) { ground(box, [10, 12, 22]); for (const [x, y, w, h] of [[3, 3, 10, 1], [3, 12, 10, 1], [2, 4, 1, 8], [13, 4, 1, 8]]) box(x, y, w, h, [130, 190, 220]); box(5, 5, 6, 6, [44, 52, 74]); box(5, 6, 2, 2, [226, 196, 190]); box(9, 6, 2, 2, [226, 196, 190]); box(7, 7, 2, 4, [150, 160, 178]); },
  },
  Swarm: {
    back: [26, 28, 40], ink: [150, 236, 255], about: 'BLACK MICROBOTS, ALWAYS BUILDING',
    art(box) { ground(box, [12, 13, 19]); speck(box, [34, 38, 52], 24, 5); speck(box, [90, 200, 255], 4, 6); box(2, 6, 3, 5, [48, 54, 74]); box(2, 6, 3, 1, [100, 110, 140]); box(7, 4, 2, 7, [48, 54, 74]); box(7, 4, 2, 1, [100, 110, 140]); box(11, 8, 4, 3, [48, 54, 74]); box(11, 8, 4, 1, [100, 110, 140]); box(0, 12, 16, 2, [3, 4, 8]); },
  },
  Slant: {
    back: [58, 44, 40], ink: [255, 214, 140], about: 'GRAVITY POINTS SIDEWAYS',
    art(box) { ground(box, [40, 36, 78]); box(9, 0, 7, 16, [110, 84, 70]); box(9, 0, 1, 16, [176, 138, 98]); box(11, 3, 2, 2, [255, 196, 96]); box(11, 8, 2, 2, [255, 196, 96]); box(5, 5, 4, 1, [176, 140, 84]); box(5, 6, 4, 1, [120, 90, 54]); box(3, 11, 1, 3, [226, 190, 100]); speck(box, [190, 200, 255], 6, 3); },
  },
  Foldrock: {
    back: [96, 88, 72], ink: [255, 244, 214], about: 'A PAPER-THIN WORLD YOU FOLD',
    art(box) { ground(box, [240, 232, 210]); box(0, 5, 16, 1, [120, 150, 190]); box(0, 10, 16, 1, [120, 150, 190]); box(8, 0, 1, 16, [120, 150, 190]); box(9, 6, 7, 4, [222, 210, 180]); box(2, 2, 3, 3, [220, 90, 80]); box(3, 12, 3, 2, [90, 150, 200]); box(11, 12, 2, 2, [70, 140, 90]); },
  },
  Empyrean: {
    back: [128, 96, 36], ink: [255, 240, 170], about: 'HEAVEN, HELL AND THE LAST BOSS',
    art(box) { ground(box, [176, 214, 255]); ground(box, [110, 28, 18], 8); box(0, 7, 16, 2, [255, 244, 200]); box(1, 2, 5, 2, [255, 255, 255]); box(9, 4, 6, 2, [255, 255, 255]); box(7, 1, 2, 5, [255, 214, 90]); box(5, 2, 6, 1, [255, 214, 90]); speck(box, [255, 140, 40], 14, 13, 9); box(2, 12, 2, 4, [255, 120, 30]); box(11, 11, 2, 5, [255, 120, 30]); box(6, 10, 4, 4, [92, 46, 120]); box(7, 11, 1, 1, [255, 255, 255]); box(8, 12, 1, 1, [20, 8, 30]); },
  },
};

/** The planet's picture with its top left at (x, y), `size` pixels a side. */
export function planetPicture(g, name, x, y, size) {
  const cell = size / 16;
  g.color(8, 6, 10);
  g.fill(x - 2, y - 2, size + 4, size + 4);
  CARDS[name]?.art((bx, by, w, h, colour) => {
    const x0 = Math.max(0, bx), y0 = Math.max(0, by), x1 = Math.min(16, bx + w), y1 = Math.min(16, by + h);
    if (x1 <= x0 || y1 <= y0) return;
    g.color(rgb(...colour));
    g.fill(x + x0 * cell, y + y0 * cell, (x1 - x0) * cell, (y1 - y0) * cell);
  });
}
