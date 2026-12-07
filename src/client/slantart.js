// Slant on screen. Everything here is drawn the ordinary way, upright in the world's own directions; the screen then turns the
// whole picture a quarter (primerscreen.js drawTurned), so houses lie on their sides, people hang sideways off the wall, and
// ladders and ropes run across it. Only the names and the notices are put back upright (shadeSlant). Square pixels only.
// (Rules and numbers: sim/slant.js.)

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as M from '../sim/slant.js';
import { hash, noise } from '../sim/smallplanet.js';
import { rgb } from './g.js';
import { cachedPixels, sprite } from './planetdraw.js';

let ANG = -Math.PI / 2; // how far the camera is turned now (0 once the Turnwheel has moved)
export const setSlantAngle = a => { ANG = a; };
export const turnSlant = ws => !ws.turned;

const C = (r, g, b) => rgb(r, g, b);
const VOID = [C(10, 12, 30), C(16, 18, 40), C(24, 22, 52), C(34, 28, 64)];
const PAVE = [C(96, 86, 116), C(88, 78, 108), C(104, 94, 124), C(80, 72, 100)];
const STREET = [C(132, 116, 130), C(124, 108, 124)];
const MOSSY = [C(76, 112, 94), C(66, 100, 86)];
const ROCK = [C(78, 58, 70), C(64, 48, 60), C(96, 72, 80), C(54, 42, 56), C(110, 82, 86)];
const RIM = [C(180, 140, 120), C(146, 112, 100)];
const LIT = [255, 204, 110], DARKWIN = [40, 24, 34];
const T = M.TILE ?? 0; void T;

const box = (g, x, y, w, h, c) => { g.color(c[0], c[1], c[2], c[3]); g.fill(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const dark = (c, k) => c.map(v => Math.round(v * k));

// ---- the ground ----

function colourAt(ws, i, j) {
  const x = i * 24 + 12, y = j * 24 + 12, b = Math.floor((y - 400) / M.BAND), off = y - 400 - b * M.BAND;
  if (x < 200 || x > M.MW - 200 || y < M.Y0(0) + 40 || y > M.Y0(4) + M.LEDGE) { // the sky beyond the rim
    const h = hash(i, j, 951);
    return h > 0.985 ? C(200, 210, 255) : h > 0.96 ? C(90, 96, 160) : VOID[Math.min(3, Math.floor(noise(x / 500, y / 500, 953) * 4))];
  }
  if (off >= M.LEDGE) { // the cliff face: strata that run along the wall
    if (M.ladderAt(b, x)) return Math.abs(x - M.LADDERS[b].find(l => Math.abs(x - l) < 70)) > 56 ? C(60, 44, 40) : C(30, 22, 30);
    const k = Math.floor(off / 30), n = hash(Math.floor(x / 260), k, 955), grain = hash(i, j, 956);
    return ROCK[grain > 0.88 ? 4 : n > 0.7 ? 2 : n > 0.4 ? 0 : n > 0.2 ? 1 : 3];
  }
  if (off > M.LEDGE - 26) return off > M.LEDGE - 14 ? RIM[1] : RIM[0]; // the lip of the ledge
  const town = M.townOf(x, y), street = Math.abs(off - 560) < 100 && town;
  if (street) return STREET[(i + j) & 1];
  if (noise(x / 380, y / 380, 957) > 0.66 && !town) return MOSSY[hash(i, j, 958) > 0.5 ? 0 : 1];
  return PAVE[(Math.floor(i / 2) + Math.floor(j / 2)) & 1 ? (hash(i, j, 959) > 0.9 ? 2 : 0) : (hash(i, j, 960) > 0.92 ? 3 : 1)];
}

function wall(g, cx, cy, clock) {
  const x0 = cx - 60, x1 = cx + W + 60, y0 = cy - 60, y1 = cy + H + 60;
  for (let b = Math.max(0, Math.floor((y0 - 400) / M.BAND)); b <= Math.min(4, Math.floor((y1 - 400) / M.BAND)); b++) {
    const top = M.Y0(b) + M.LEDGE;
    // ladders: two rails and the rungs between them, running across the wall
    for (const lx of M.LADDERS[b] ?? []) {
      if (lx < x0 - 60 || lx > x1 + 60 || b > 3) continue;
      box(g, lx - 52 - cx, top - cy, 8, M.WALL, [170, 130, 84]); box(g, lx + 44 - cx, top - cy, 8, M.WALL, [170, 130, 84]);
      for (let r = 6; r < M.WALL; r += 30) box(g, lx - 44 - cx, top + r - cy, 88, 6, [214, 170, 106]);
    }
    if (b > 3) continue;
    // lit cave doors cut into the cliff face, hung pods, and ropes across and down it
    for (let i = Math.floor(x0 / 210); i <= Math.floor(x1 / 210); i++) {
      const x = i * 210 + 40 + hash(i, b, 961) * 90, h = hash(i, b, 962);
      if (M.ladderAt(b, x) || M.LADDERS[b].some(l => Math.abs(x - l) < 110) || x < 240 || x > M.MW - 240) continue;
      const sx = x - cx, sy = top - cy;
      if (h < 0.3) { // a cave door with a lit window
        box(g, sx - 28, sy + 70, 56, 90, [30, 18, 28]); box(g, sx - 22, sy + 66, 44, 8, [30, 18, 28]);
        const lit = Math.floor(clock / 40 + h * 40) % 19 !== 0;
        box(g, sx - 16, sy + 90, 32, 24, lit ? LIT : DARKWIN); box(g, sx - 2, sy + 90, 4, 24, [60, 40, 40]);
        box(g, sx - 34, sy + 160, 68, 8, [150, 110, 80]);
      } else if (h < 0.5) { // a pod that hangs on a rope from the ledge, clinging to the face
        const w = 52 + Math.floor(h * 60), d = 120 + Math.floor(h * 120), pc = [[120, 70, 100], [70, 110, 120], [140, 100, 70]][Math.floor(hash(i, b, 963) * 3)];
        box(g, sx - 2, sy, 4, d - 40, [150, 120, 90]);
        box(g, sx - w / 2, sy + d - 54, w, 54, pc); box(g, sx - w / 2 + 8, sy + d - 44, w - 16, 20, dark(pc, 0.8));
        box(g, sx - 10, sy + d - 40, 20, 14, LIT);
        box(g, sx - w / 2 - 6, sy + d - 10, w + 12, 8, dark(pc, 0.6));
      } else if (h < 0.62) { // a rope and its knots, straight down the wall
        box(g, sx - 3, sy, 6, M.WALL, [180, 148, 96]);
        for (let r = 20; r < M.WALL; r += 44) box(g, sx - 6, sy + r, 12, 8, [220, 186, 120]);
      }
    }
    // a long rope strung along the wall
    const ry = top + 40 + (b % 3) * 70;
    box(g, x0 - cx, ry - cy, x1 - x0, 6, [200, 168, 110]); box(g, x0 - cx, ry + 8 - cy, x1 - x0, 3, [120, 92, 60]);
    for (let k = Math.floor(x0 / 90); k <= Math.floor(x1 / 90); k++) box(g, k * 90 - cx, ry - 6 - cy, 6, 18, [230, 196, 130]);
  }
}

function dust(g, cx, cy, clock) { // motes of dust that drift toward the wall, the way everything falls
  for (let k = 0; k < 50; k++) {
    const bx = hash(k, 1, 971) * (W + 200), by = hash(k, 2, 971) * (H + 200);
    const x = ((bx + clock * (0.1 + hash(k, 3, 971) * 0.2)) % (W + 200)) - 100, y = ((by + clock * (0.6 + hash(k, 4, 971) * 0.9)) % (H + 200)) - 100;
    g.color(230, 220, 255, 60 + Math.floor(hash(k, 5, 971) * 70)); g.fill(Math.round(x), Math.round(y), 3, 3);
  }
}

export function paintSlant(g, ws, cx, cy, clock) {
  cachedPixels(g, `slant${ws.turned ? 1 : 0}`, 24, cx, cy, (i, j) => colourAt(ws, i, j));
  wall(g, cx, cy, clock);
  dust(g, cx, cy, clock);
}

// ---- houses ----

const HUES = [[158, 92, 100], [86, 130, 140], [150, 120, 84], [112, 90, 150], [96, 146, 104], [170, 110, 70]];
function house(g, h, x, y, clock, viewer) {
  const w = h.hw * 2, T = h.tall, hue = HUES[(h.town * 2 + h.kind + Math.floor(h.x / 330)) % 6], d1 = dark(hue, 0.78), d2 = dark(hue, 0.55), glow = [[255, 214, 120], [150, 255, 200], [255, 150, 220]][(h.kind + h.town) % 3];
  box(g, x - w / 2 - 6, y - 4, w + 12, 12, [0, 0, 0, 70]);
  const blink = Math.floor(clock / 24 + h.x) % 5 === 0;
  if (h.kind === 0) { // a bulb: fat stripes, slit windows, a round door and a feeler with a light
    [0.66, 0.9, 1, 1, 0.94, 0.78, 0.5, 0.26].forEach((f, i) => box(g, x - w * f / 2, y - T * (i + 1) / 8 * 0.86, w * f, T * 0.86 / 8 + 1, i % 2 ? hue : d1));
    box(g, x - w / 2 + 8, y - T * 0.86 * 0.36, w - 16, 8, d2);
    for (const k of [-1, 0, 1]) box(g, x + k * w * 0.26 - 8, y - T * 0.6, 16, blink && k === 0 ? 8 : 22, glow);
    box(g, x - 18, y - 52, 36, 52, [26, 14, 30]); box(g, x - 10, y - 66, 20, 14, [26, 14, 30]); box(g, x - 6, y - 36, 12, 12, glow);
    box(g, x - 3, y - T * 0.86 - 34, 6, 34, d2); box(g, x - 8 + Math.sin(clock * 0.05 + h.x) * 6, y - T * 0.86 - 46, 16, 14, glow);
  } else if (h.kind === 1) { // a pod on three jointed legs, with its ladder
    for (const [dx, lean] of [[-0.38, -10], [0, 0], [0.38, 10]]) { box(g, x + dx * w - 5 + lean, y - T * 0.34, 10, T * 0.34, d2); box(g, x + dx * w - 14 + lean * 1.6, y - 8, 28, 8, d1); }
    box(g, x - w / 2, y - T * 0.84, w, T * 0.5, hue); box(g, x - w / 2 + 8, y - T * 0.84 + 8, w - 16, T * 0.5 - 16, d1);
    for (const k of [-1, 0, 1]) box(g, x + k * w * 0.27 - 9, y - T * 0.7, 18, 24, glow);
    box(g, x - w / 2 - 8, y - T * 0.88, w + 16, 12, d2); box(g, x - w * 0.3, y - T, w * 0.6, T * 0.16, hue); box(g, x - 4, y - T - 26, 8, 26, d2);
    for (let r = 0; r < T * 0.34; r += 18) box(g, x + w / 2 - 6, y - r - 6, 22, 5, [190, 150, 100]);
  } else if (h.kind === 2) { // a leaning stack, each floor shoved a little to one side
    for (let i = 0; i < 4; i++) {
      const fw = w * (1 - i * 0.14), fy = y - (i + 1) * T / 4, lean = i * 15 * (h.x % 2 ? 1 : -1);
      box(g, x - fw / 2 + lean, fy, fw, T / 4 - 2, i % 2 ? hue : d1);
      box(g, x - fw * 0.3 + lean, fy + 10, 20, 20, i === 2 && blink ? DARKWIN : glow); box(g, x + fw * 0.12 + lean, fy + 10, 20, 20, glow);
      box(g, x - fw / 2 + lean - 6, fy - 4, fw + 12, 6, d2);
    }
    box(g, x - 14, y - 44, 28, 44, [26, 14, 30]);
  } else if (h.kind === 3) { // a shell: stripes sliding round to one side, a lit slot for a door
    [1, 0.92, 0.82, 0.7, 0.56, 0.42, 0.28].forEach((f, i) => { box(g, x - w / 2 + i * 8, y - T * (i + 1) / 7, w * f, T / 7 + 1, i % 2 ? hue : d1); box(g, x - w / 2 + i * 8 + w * f - 14, y - T * (i + 1) / 7 + 6, 10, T / 7 - 10, d2); });
    box(g, x - w / 2 + 24, y - 60, 30, 60, [26, 14, 30]); box(g, x - w / 2 + 34, y - 48, 10, 20, glow);
    box(g, x - w * 0.1, y - T * 0.5, 20, 20, glow);
  } else { // an eye tower: tall and narrow, a big eye that watches you, ribbons
    const tw = w * 0.62;
    box(g, x - tw / 2, y - T * 1.1, tw, T * 1.1, hue); box(g, x - tw / 2, y - T * 1.1, 10, T * 1.1, d1); box(g, x - w / 2, y - 24, w, 24, d2);
    const ey = y - T * 0.86, look = Math.max(-1, Math.min(1, ((viewer?.x ?? x) - x) / 200)), dy = Math.max(-1, Math.min(1, ((viewer?.y ?? y) - y) / 200));
    box(g, x - 26, ey, 52, 40, [240, 240, 224]); box(g, x - 8 + look * 14, ey + 10 + dy * 6, 16, 18, [30, 14, 40]);
    box(g, x - 24, ey - 10, 48, 10, d2);
    for (let r = 0; r < 3; r++) box(g, x - 10, y - T * 0.5 + r * 34, 20, 18, r === 1 && blink ? DARKWIN : glow);
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) box(g, x + s * (tw / 2 + 6 + k * 8), y - T * 1.08 + k * 6 + Math.sin(clock * 0.07 + k + s) * 3, 8, 8, [220, 80, 90]);
    box(g, x - 14, y - 38, 28, 38, [26, 14, 30]);
  }
}

// ---- the Tiltlings ----

const BODY = [
  '.....g.....', '.....f.....', '....ccc....', '....cdc....', '....ccc....', '.....f.....', '.....a.....', '....aaa....', 'e..aaaaa..e', 'ee.abbba.ee',
  '.e.aaaaa.e.', '.e.aeeea.e.', '.f.abbba.f.', '.f..aaa..f.', '....aaa....', '...f.a.f...', '...f.a.f...', '..f..a..f..', '..f..f..f..', '.ff..ff.ff.'];
const LOOKS = [[[150, 110, 190], [110, 70, 150], [250, 250, 240], [30, 14, 40], [255, 130, 150], [60, 36, 70], [255, 240, 140]],
  [[110, 190, 170], [70, 140, 130], [250, 250, 240], [24, 20, 40], [250, 200, 90], [40, 70, 70], [140, 255, 220]],
  [[226, 150, 110], [180, 100, 80], [250, 250, 240], [30, 14, 24], [120, 200, 230], [90, 50, 44], [255, 214, 120]],
  [[170, 190, 110], [120, 150, 80], [250, 250, 240], [24, 24, 20], [230, 120, 170], [60, 76, 40], [255, 255, 160]],
  [[120, 150, 210], [80, 110, 170], [250, 250, 240], [20, 20, 44], [255, 180, 110], [44, 56, 90], [190, 240, 255]],
  [[210, 120, 140], [166, 80, 110], [250, 250, 240], [34, 14, 24], [140, 220, 170], [80, 36, 56], [255, 200, 200]],
  [[200, 190, 120], [160, 150, 84], [250, 250, 240], [30, 24, 14], [150, 120, 220], [76, 70, 40], [255, 250, 170]],
  [[110, 120, 140], [76, 84, 104], [250, 250, 240], [16, 20, 30], [240, 100, 90], [40, 44, 60], [200, 230, 255]]].map(p => p.map(c => rgb(...c)));
const eyeRows = look => (look < 0 ? BODY.map((r, i) => (i === 3 ? '....dcc....' : r)) : look > 0 ? BODY.map((r, i) => (i === 3 ? '....ccd....' : r)) : BODY);
const STRIDER = ['..a.........a..', '..a.........a..', '...a.......a...', '...a..bbb..a...', '....a.bbbbaa...', '....abbbbbb.a..', '...a.bbbbbb..a.', '...a.......a...', '..a.........a..', '.a...........a.'];

const labels = new Map();

function tiltling(g, wx, wy, cx, cy, look, face, px, clock, viewer, id, name) {
  const x = wx - cx, y = wy - cy;
  box(g, x - 22, y - 3, 44, 8, [0, 0, 0, 60]);
  const bob = Math.round(Math.sin(clock / 20 + look) * 1.4), dx = (viewer?.x ?? wx) - wx;
  sprite(g, eyeRows(Math.abs(dx) > 30 ? Math.sign(dx) : 0), LOOKS[look % 8], x, y + bob, px, face < 0);
  if (name) labels.set(id, { x: wx, y: wy - 98, text: name, col: '#ffe9b8' });
}

// ---- the things ----

const SIGHT = [
  (g, x, y, clock) => { box(g, x - 40, y - 30, 80, 30, [120, 100, 110]); box(g, x - 30, y - 90, 60, 60, [150, 128, 138]); box(g, x - 8, y - 70, 16, 40, [30, 18, 30]); // chapel
    const sw = Math.round(Math.sin(clock / 12) * 8); box(g, x + 30, y - 66, 6, 24, [60, 50, 40]); box(g, x + 28 + sw, y - 44, 30, 30, [220, 180, 80]); },
  (g, x, y, clock) => { box(g, x - 90, y - 70, 10, 70, [120, 90, 60]); box(g, x + 80, y - 70, 10, 70, [120, 90, 60]); // rope harp
    for (let k = 0; k < 4; k++) box(g, x - 80, y - 66 + k * 6 + Math.round(Math.sin(clock / 5 + k) * 2), 160, 3, [220, 190, 130]); },
  (g, x, y) => { box(g, x - 80, y - 30, 160, 30, [150, 70, 80]); box(g, x - 56, y - 100, 112, 70, [170, 84, 96]); box(g, x - 56, y - 100, 112, 12, [96, 40, 56]); box(g, x - 30, y - 12, 60, 8, [255, 214, 90]); }, // hat
  (g, x, y) => { for (let k = 0; k < 5; k++) { box(g, x - 80 + k * 32, y - 60 + Math.abs(k - 2) * 8, 10, 60 - Math.abs(k - 2) * 8, [220, 214, 196]); } box(g, x - 90, y - 20, 180, 10, [200, 194, 176]); box(g, x + 84, y - 70, 24, 18, [220, 214, 196]); box(g, x + 92, y - 64, 8, 8, [60, 140, 200]); }, // whale ribs
  (g, x, y) => { box(g, x - 22, y - 8, 44, 8, [236, 236, 244]); box(g, x - 16, y - 34, 32, 28, [240, 240, 248]); box(g, x - 16, y - 34, 32, 8, [150, 90, 50]); box(g, x + 14, y - 28, 12, 14, [236, 236, 244]); }, // the cup
  (g, x, y) => { box(g, x - 14, y - 110, 6, 110, [150, 110, 80]); box(g, x + 8, y - 110, 6, 110, [150, 110, 80]); for (let k = 0; k < 9; k++) box(g, x - 8, y - 100 + k * 11, 16, 4, [200, 160, 110]); }, // the first ladder
];

function wheel(g, ws, x, y, clock) {
  const spin = ws.turned ? Math.floor((clock - (ws.turnT ?? 0)) / 5) : 0, shown = spin < 60 ? spin : 0;
  box(g, x - 140, y + 90, 280, 14, [0, 0, 0, 80]);
  // an octagon of rim: stacked bars
  const R = 120;
  g.color(70, 60, 80); g.fill(x - R + 40, y - R, 2 * R - 80, 2 * R); g.fill(x - R, y - R + 40, 2 * R, 2 * R - 80);
  g.fill(x - R + 18, y - R + 18, 2 * R - 36, 2 * R - 36);
  g.color(36, 30, 44); g.fill(x - R + 30, y - R + 30, 2 * R - 60, 2 * R - 60);
  g.color(150, 130, 160); g.fill(x - R + 40, y - R, 2 * R - 80, 8); g.fill(x - R + 40, y + R - 8, 2 * R - 80, 8); g.fill(x - R, y - R + 40, 8, 2 * R - 80); g.fill(x + R - 8, y - R + 40, 8, 2 * R - 80);
  const diag = shown % 2 === 1;
  g.color(180, 158, 120);
  if (!diag) { g.fill(x - 6, y - R + 24, 12, 2 * R - 48); g.fill(x - R + 24, y - 6, 2 * R - 48, 12); } else for (let k = -R + 40; k < R - 40; k += 8) { g.fill(x + k, y + k, 12, 12); g.fill(x + k, y - k - 8, 12, 12); }
  g.color(110, 96, 74); g.fill(x - 26, y - 26, 52, 52); // the hub, four sockets round it
  [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dx, dy], k) => {
    const have = ws.teeth > k || ws.turned;
    g.color(...(have ? [255, 214, 100] : [30, 22, 30])); g.fill(x + dx * 40 - 8, y + dy * 40 - 8, 16, 16);
  });
  if (ws.turned) { g.color(255, 230, 150, 90 + Math.floor(40 * Math.sin(clock / 10))); g.fill(x - 14, y - 14, 28, 28); }
}

export function standingSlant(g, ws, cx, cy, clock, viewer) {
  const out = [], on = (x, y, m = 160) => x > cx - m && x < cx + W + m && y > cy - m - 100 && y < cy + H + m + 300;
  for (const h of M.HOUSES) if (on(h.x, h.by, 240)) out.push({ id: `h${h.x},${h.by}`, y: h.by, draw: () => house(g, h, h.x - cx, h.by - cy, clock, viewer) });
  for (const n of M.NPCS) {
    const at = M.npcAt(n, ws.t ?? clock);
    if (!on(at.x, at.y)) continue;
    out.push({ id: `n${n.id}`, y: at.y, draw: () => tiltling(g, at.x, at.y, cx, cy, n.look, at.face, 4, clock, viewer, `n${n.id}`, n.name) });
  }
  const kid = ws.kid;
  if (on(kid.x, kid.y)) out.push({ id: 'kid', y: kid.y, draw: () => tiltling(g, kid.x, kid.y, cx, cy, 3, 1, 3, clock, viewer, 'kid', 'ROLLO') });
  M.STRIDERS.forEach((_, k) => {
    const s = M.striderAt(k, ws.t ?? clock);
    if (on(s.x, s.y)) out.push({ id: `str${k}`, y: s.y, draw: () => { box(g, s.x - cx - 24, s.y - cy - 3, 48, 8, [0, 0, 0, 55]); sprite(g, STRIDER, [rgb(200, 150, 90), rgb(240, 200, 140)], s.x - cx, s.y - cy, 5, s.face < 0); } });
  });
  M.LAMPS.forEach((l, i) => {
    if (!on(l.x, l.y)) return;
    out.push({ id: `lamp${i}`, y: l.y, draw: () => {
      const x = l.x - cx, y = l.y - cy, lit = ws.lamps[i];
      box(g, x - 4, y - 120, 8, 120, [70, 60, 76]); box(g, x - 16, y - 8, 32, 8, [50, 44, 58]);
      box(g, x - 16, y - 146, 32, 30, lit ? [255, 214, 110] : [60, 54, 66]); box(g, x - 22, y - 154, 44, 8, [70, 60, 76]);
      if (lit) { g.color(255, 214, 110, 36); g.fill(x - 80, y - 190, 160, 140); }
    } });
  });
  for (const m of M.MOSS) {
    if (ws.gone['m' + m.i] || !on(m.x, m.y)) continue;
    out.push({ id: `moss${m.i}`, y: m.y, draw: () => { const x = m.x - cx, y = m.y - cy, tw = Math.floor(clock / 14 + m.i) % 3; box(g, x - 18, y - 8, 36, 12, [70, 130, 80]); box(g, x - 10, y - 20, 8, 14, [100, 176, 100]); box(g, x + 4, y - 24 - tw * 2, 8, 18, [130, 206, 120]); box(g, x - 4, y - 16, 6, 10, [160, 230, 150]); } });
  }
  M.SIGHTS.forEach((s, i) => { if (on(s.x, s.y, 200)) out.push({ id: `sight${i}`, y: s.y, draw: () => { SIGHT[i](g, s.x - cx, s.y - cy, clock); labels.set(`sight${i}`, { x: s.x, y: s.y - 120, text: ws.seen[i] ? s.name : '?', col: ws.seen[i] ? '#b8e0ff' : '#8890a8' }); } }); });
  if (on(M.WHEEL.x, M.WHEEL.y, 260)) out.push({ id: 'wheel', y: M.WHEEL.y + 60, draw: () => { wheel(g, ws, M.WHEEL.x - cx, M.WHEEL.y - cy, clock); labels.set('wheel', { x: M.WHEEL.x, y: M.WHEEL.y - 150, text: 'THE TURNWHEEL', col: '#ffd890' }); } });
  for (const t of M.TOWNS) {
    const mx = (t.x0 + t.x1) / 2, my = M.Y0(t.b) + 60;
    if (on(mx, my, 700)) out.push({ id: `town${t.b}`, y: 1e9, draw: () => labels.set(`town${t.b}`, { x: mx, y: my, text: t.name, col: '#ffffff', big: true }) });
  }
  return out;
}

export const bannerSlant = ws => `NOTCHES ${ws.notches}   TEETH ${ws.teeth}/4${ws.turned ? '   THE WORLD IS UPRIGHT' : ''}`;

/** The names, drawn upright where the turned picture shows the things they belong to; and an arrow for which way is down. */
export function shadeSlant(g, ws, px, py, clock, viewer) {
  const c = Math.cos(ANG), s = Math.sin(ANG);
  for (const [id, l] of labels) {
    if (!viewer || Math.hypot(l.x - viewer.x, l.y - viewer.y) > 900) { if (viewer && Math.hypot(l.x - viewer.x, l.y - viewer.y) > 1400) labels.delete(id); continue; }
    const u = l.x - viewer.x, v = l.y - viewer.y, sx = W / 2 + u * c - v * s, sy = H / 2 + u * s + v * c;
    if (sx < 10 || sx > W - 10 || sy < 30 || sy > H - 10) continue;
    g.label(l.text, sx, sy, l.big ? 2 : 1, l.col);
  }
  if (!ws.turned) { // which way is down: little arrows pointing at the wall, on the right edge
    for (let k = 0; k < 3; k++) {
      const a = 40 + ((clock * 2 + k * 14) % 42), y = H / 2 - 40 + k * 40;
      g.color(255, 255, 255, 70); g.fill(W - 70 + a / 3, y, 14, 4); g.fill(W - 60 + a / 3, y - 4, 4, 12); g.fill(W - 56 + a / 3, y - 2, 4, 8);
    }
    g.label('DOWN', W - 38, H / 2 - 62, 1, 'rgba(255,255,255,0.45)');
  }
}
