// What makes each city its own: the things its people leave standing about in the street.

import * as M from '../sim/os3/map.js';

const hash = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
const box = (g, c, x, y, w, h) => { g.color(...c); g.fill(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const WOOD = [74, 50, 32], LIT = [112, 80, 50];
const post = (g, x, y, h, c = WOOD) => { box(g, c, x - 4, y - h, 8, h); box(g, LIT, x - 4, y - h, 4, h); };
const shade = (g, x, y, w) => box(g, [0, 0, 0, 70], x - w / 2, y - 4, w, 10);
const flame = (g, x, y, clock, i) => { const k = Math.floor(clock / 6 + i) % 3; box(g, [230, 90, 30], x - 10, y - 12 - k * 4, 20, 12 + k * 4); box(g, [255, 170, 50], x - 6, y - 16 - (2 - k) * 4, 12, 14); box(g, [255, 240, 160], x - 4, y - 8, 8, 8); };

const PROPS = [
  [ // GLOAMHOLD: lantern makers
    (g, x, y, t) => { post(g, x - 52, y, 92); post(g, x + 52, y, 92); box(g, WOOD, x - 52, y - 92, 104, 4);
      [-32, 0, 32].forEach((d, i) => { const s = Math.round(Math.sin(t / 25 + i)) * 4, c = [[240, 130, 50], [250, 190, 70], [215, 80, 55]][i]; box(g, [255, 180, 80, 50], x + d - 18 + s, y - 90, 36, 40); box(g, c, x + d - 8 + s, y - 82, 16, 24); box(g, [255, 235, 170], x + d - 4 + s, y - 74, 8, 8); }); },
    (g, x, y) => { shade(g, x, y, 96); box(g, WOOD, x - 44, y - 28, 88, 28); for (let i = 0; i < 6; i++) box(g, i % 2 ? [222, 150, 60] : [244, 212, 140], x - 48 + i * 16, y - 76, 16, 20); post(g, x - 40, y - 28, 30); post(g, x + 40, y - 28, 30); for (let i = 0; i < 4; i++) box(g, [255, 200, 90], x - 34 + i * 20, y - 40, 10, 12); },
  ],
  [ // SALTMERE: singers and net menders
    (g, x, y) => { post(g, x - 44, y, 68); post(g, x + 44, y, 68); box(g, LIT, x - 44, y - 68, 88, 4); for (let i = 0; i < 9; i++) box(g, [190, 220, 215, 190], x - 40 + i * 10, y - 64, 2, 48); for (let j = 0; j < 5; j++) box(g, [190, 220, 215, 190], x - 40, y - 60 + j * 11, 82, 2); for (let i = 0; i < 3; i++) { box(g, [150, 190, 200], x - 28 + i * 24, y - 48 + (i % 2) * 14, 16, 8); box(g, [220, 240, 240], x - 28 + i * 24, y - 48 + (i % 2) * 14, 4, 4); } },
    (g, x, y, t) => { post(g, x, y, 96, [40, 80, 100]); for (let i = 0; i < 4; i++) { const s = Math.round(Math.sin(t / 18 + i * 1.3) * 2) * 4; box(g, [120, 220, 225], x + 4 + s, y - 94 + i * 18, 36 - i * 6, 8); } box(g, [255, 130, 110], x - 28, y - 24, 20, 20); box(g, [245, 245, 235], x - 28, y - 16, 20, 4); },
  ],
  [ // BRINEHOLLOW: salvagers
    (g, x, y) => { shade(g, x, y, 90); [[-28, 0], [8, 0], [-10, -40]].forEach(([d, e]) => { box(g, [96, 66, 40], x + d, y + e - 40, 32, 40); box(g, [130, 96, 60], x + d + 4, y + e - 40, 8, 40); box(g, [60, 66, 62], x + d, y + e - 32, 32, 4); box(g, [60, 66, 62], x + d, y + e - 12, 32, 4); }); },
    (g, x, y, t) => { post(g, x, y, 124); const s = Math.round(Math.sin(t / 22 + x) * 2) * 4; for (let i = 0; i < 7; i++) box(g, i % 2 ? [70, 130, 96] : [190, 200, 160], x + 4, y - 120 + i * 12, 48 - Math.abs(i - 3) * 6 + s, 12); box(g, [200, 70, 60], x + 4, y - 128, 24 + s, 8); box(g, [120, 110, 80], x - 20, y - 12, 40, 12); },
  ],
  [ // CINDERWELL: smiths
    (g, x, y, t) => { shade(g, x, y, 60); box(g, [54, 46, 44], x - 22, y - 24, 44, 12); box(g, [54, 46, 44], x - 16, y - 12, 8, 12); box(g, [54, 46, 44], x + 8, y - 12, 8, 12); box(g, [255, 120, 40, 40], x - 38, y - 66, 76, 52); flame(g, x - 8, y - 24, t, 0); flame(g, x + 8, y - 24, t, 2); },
    (g, x, y, t) => { shade(g, x, y, 80); box(g, [70, 70, 78], x - 36, y - 40, 52, 12); box(g, [120, 120, 130], x - 36, y - 40, 52, 4); box(g, [70, 70, 78], x - 22, y - 28, 24, 16); box(g, [70, 70, 78], x - 30, y - 12, 40, 12); post(g, x + 32, y, 88); box(g, [170, 54, 36], x + 8, y - 86, 24, 44); box(g, [255, 190, 80], x + 14, y - 70, 12, 12); if (t % 50 < 8) for (let i = 0; i < 4; i++) box(g, [255, 220, 120], x - 20 + i * 9, y - 50 - (i % 2) * 10, 4, 4); },
  ],
  [ // MARROWGATE: bone librarians
    (g, x, y) => { for (const s of [-1, 1]) { [[48, 0], [48, 28], [44, 56], [34, 76], [18, 90]].forEach(([d, h]) => { box(g, [214, 202, 170], x + s * d - 8, y - h - 28, 14, 28); box(g, [244, 236, 210], x + s * d - 8, y - h - 28, 4, 28); }); } box(g, [214, 202, 170], x - 20, y - 122, 40, 10); },
    (g, x, y, t) => { shade(g, x, y, 56); for (let i = 0; i < 3; i++) { const yy = y - 24 - i * 24; box(g, [222, 212, 182], x - 14, yy, 28, 22); box(g, [70, 56, 40], x - 10, yy + 8, 6, 6); box(g, [70, 56, 40], x + 4, yy + 8, 6, 6); } box(g, [240, 232, 205], x - 3, y - 84, 6, 12); flame(g, x, y - 84, t, 1); for (let i = 0; i < 3; i++) box(g, [150, 60, 50], x + 22, y - 14 - i * 8, 22 - i * 3, 6); },
  ],
];

export function cultureArt(g, cx, cy, clock, add) {
  const town = M.townAt(cx + 480, cy + 320);
  if (!town) return;
  const set = PROPS[M.TOWNS.indexOf(town)];
  if (!set) return;
  for (let j = Math.floor((cy - 80) / 150); j <= (cy + 780) / 150; j++) for (let i = Math.floor((cx - 80) / 190); i <= (cx + 1040) / 190; i++) {
    const h = hash(i, j);
    if (h > 0.55) continue;
    const x = i * 190 + Math.floor(hash(j, i) * 100), y = j * 150 + Math.floor(hash(i + 7, j) * 80), d = M.streetDist(town, x, y);
    if (d > -6 || (d < -44 && h > 0.2) || M.townAt(x, y) !== town || (town.water && M.terrain(x, y) !== M.WALK)) continue; // mostly along the edges of the streets, some in the squares
    if (Math.hypot(x - town.x + 40, y - town.y - 90) < 300) continue; // the bell and its keeper are given room
    if (town.gate && Math.abs(x - town.gate.x) < 380 && Math.abs(y - town.gate.y) < 420) continue; // nothing stands about in the gateway
    add(`cu${i},${j}`, x, y, () => set[hash(i + 3, j + 9) < 0.5 ? 0 : 1](g, x - cx, y - cy, clock));
  }
}
