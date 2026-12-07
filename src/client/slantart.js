// Slant on screen: a cliff seen side-on with the "down" turned to the east. Dusk sky, strata of rock, cave-houses
// carved into each face with lit windows, ropes, wind vents, spring moss, the people (Hangfolk, long arms and big
// hands), cling crabs, and the things to fetch. Square pixels only. (Rules and numbers: sim/slant.js.)

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as M from '../sim/slant.js';
import { hash, noise } from '../sim/smallplanet.js';
import { rgb } from './g.js';
import { pixels, sprite } from './planetdraw.js';

const T = M.TILE;
const SKY = [[18, 22, 44], [30, 30, 62], [58, 40, 74], [96, 58, 84]].map(c => rgb(...c));
const ROCKS = [[84, 66, 58], [96, 76, 64], [70, 54, 52], [110, 88, 70], [60, 48, 50]].map(c => rgb(...c));
const EDGE = rgb(176, 138, 98), EDGE2 = rgb(128, 96, 76);
const PLATE_C = [rgb(120, 126, 138), rgb(104, 110, 124), rgb(146, 152, 166)];
const LIT = rgb(255, 196, 96), DARK = rgb(34, 22, 24), DOOR = rgb(52, 34, 30), AWN = [rgb(196, 70, 60), rgb(80, 150, 170), rgb(220, 170, 70)];
// where the cave-houses are: [first row, last row, face column]
const CITIES = [[16, 31, 30], [2, 13, 22], [33, 47, 40], [52, 63, 50], [65, 73, 58]];

const kind = (ws, c, r) => M.codeAt(ws, c, r);

export function paintSlant(g, ws, cx, cy, clock) {
  const lean = Math.sin(clock / 90) * 0; void lean;
  pixels(g, 16, cx, cy, (i, j) => {
    const x = i * 16 + 8, y = j * 16 + 8, c = Math.floor(x / T), r = Math.floor(y / T);
    if (M.inPlate(x, y)) {
      const bolt = (i % 6 === 0 && j % 6 === 0);
      return bolt ? PLATE_C[2] : ((i + j) & 1 ? PLATE_C[0] : PLATE_C[1]);
    }
    const code = kind(ws, c, r);
    if (code === M.ROCK || code === M.SPRING_HI || code === M.SPRING_LO || code === M.COVER) {
      const west = !(kind(ws, Math.floor((x - 16) / T), r) === M.ROCK) && !M.inPlate(x - 16, y) && kind(ws, Math.floor((x - 16) / T), r) !== M.COVER;
      if (code === M.COVER && !ws.hooks[2]) return rgb(120, 80, 44);
      if (code === M.SPRING_HI || code === M.SPRING_LO) return west ? rgb(96, 190, 96) : rgb(60, 130, 70);
      if (west) return j % 3 ? EDGE : EDGE2;
      const city = CITIES.find(([r0, r1, f]) => r >= r0 && r <= r1 && c >= f && c <= f + 2);
      if (city) {
        const lx = i % 6, ly = j % 6, k = c - city[2], block = hash(c, Math.floor(j / 6), 91);
        if (k === 0 && ly === 1) return AWN[Math.floor(block * 3)];
        if (k === 0 && lx >= 1 && lx <= 3 && ly >= 3 && block > 0.35) return DOOR;
        if (k === 1 && lx >= 2 && lx <= 3 && ly >= 2 && ly <= 3 && block > 0.2) return (Math.floor(clock / 30 + block * 9) % 17 === 0) ? DARK : LIT;
      }
      const strata = noise(y / 40, x / 140, 905);
      return ROCKS[strata > 0.62 ? 3 : strata > 0.42 ? 1 : strata > 0.3 ? 0 : hash(i, j, 906) > 0.8 ? 4 : 2];
    }
    // sky: darker the further west you are, with dust that keeps moving the way gravity pulls
    const tone = x / M.MW, base = SKY[tone < 0.25 ? 0 : tone < 0.5 ? 1 : tone < 0.8 ? 2 : 3];
    return hash(i + Math.floor(clock / 5), j, 907) > 0.996 ? rgb(190, 200, 255) : (hash(i - Math.floor(clock / 9), j, 908) > 0.985 ? SKY[1] : base);
  });
  const box = (x, y, w, h, col) => { g.color(...col); g.fill(Math.round(x - cx), Math.round(y - cy), w, h); };
  const c0 = Math.floor(cx / T) - 1, c1 = Math.floor((cx + W) / T) + 1, r0 = Math.floor(cy / T) - 1, r1 = Math.floor((cy + H) / T) + 1;
  for (let r = Math.max(0, r0); r <= Math.min(M.ROWS - 1, r1); r++) {
    for (let c = Math.max(0, c0); c <= Math.min(M.COLS - 1, c1); c++) {
      const code = kind(ws, c, r), px = c * T, py = r * T;
      if (code === M.ROPE) { // a rope run: two strands and knots
        box(px, py + 44, T, 4, [176, 140, 84]); box(px, py + 50, T, 3, [120, 90, 54]);
        for (let k = 8; k < T; k += 24) box(px + k, py + 41, 6, 12, [214, 176, 110]);
      } else if (code === M.GUST) { // wind: streaks racing west
        for (let k = 0; k < 4; k++) {
          const t = ((clock * 3 + k * 25 + hash(c, r, 33) * 90) % T);
          box(px + T - t, py + 14 + k * 20, 18, 4, [190, 230, 255, 170]); box(px + T - t + 20, py + 14 + k * 20, 6, 4, [190, 230, 255, 90]);
        }
      } else if (code === M.SPRING_HI || code === M.SPRING_LO) {
        const hi = code === M.SPRING_HI;
        box(px - 22, py + 28, 22, 40, hi ? [90, 220, 110] : [130, 200, 110]); box(px - 30, py + 38, 10, 20, hi ? [170, 255, 160] : [190, 240, 150]);
      }
    }
  }
  // the hooks, as iron on the rock
  M.HOOK_AT.forEach((h, i) => { box(h.x + 4, h.y - 14, 12, 28, [60, 60, 70]); box(h.x - 10, h.y - 14, 18, 6, ws.hooks[i] ? [176, 140, 84] : [60, 60, 70]); });
}

// ---- the people ----
const HANGER = [
  '...aaa...', '..abbba..', '..bebeb..', '..abbba..', '...ccc...', '.dccccc.d', 'dd.ccc.dd', 'dd.ccc.dd', '...ccc...', '...c.c...', '...c.c...', '..dd.dd..'];
const HATS = [['..fffff..', '...fff...'], ['.fffffff.', '..fffff..'], ['...f.f...', '..fffff..']];
const LOOKS = [[[104, 150, 120], [200, 230, 180], [90, 60, 40], [40, 30, 30], [20, 20, 20], [200, 70, 60]], [[190, 130, 90], [240, 200, 160], [60, 90, 150], [50, 30, 30], [20, 20, 20], [230, 190, 70]],
  [[150, 110, 170], [220, 190, 230], [70, 70, 90], [40, 30, 50], [20, 20, 20], [120, 220, 200]], [[220, 150, 110], [250, 220, 180], [240, 240, 230], [60, 40, 30], [20, 20, 20], [250, 250, 250]],
  [[130, 130, 150], [210, 210, 224], [120, 70, 110], [50, 50, 60], [20, 20, 20], [180, 120, 220]], [[96, 170, 190], [190, 236, 240], [220, 190, 80], [40, 60, 70], [20, 20, 20], [250, 230, 120]],
  [[200, 110, 140], [250, 200, 220], [200, 220, 240], [60, 30, 50], [20, 20, 20], [255, 120, 160]], [[160, 190, 90], [220, 240, 170], [190, 100, 70], [50, 60, 30], [20, 20, 20], [250, 200, 80]],
  [[120, 120, 90], [210, 210, 170], [70, 110, 80], [40, 40, 30], [20, 20, 20], [200, 160, 60]], [[170, 90, 80], [240, 180, 160], [90, 90, 100], [60, 30, 30], [20, 20, 20], [240, 240, 240]],
  [[90, 100, 130], [180, 190, 220], [60, 60, 70], [30, 30, 40], [20, 20, 20], [240, 160, 60]], [[110, 150, 160], [190, 230, 230], [150, 120, 70], [40, 50, 50], [20, 20, 20], [90, 200, 220]],
  [[150, 150, 110], [230, 230, 190], [100, 70, 40], [50, 50, 30], [20, 20, 20], [200, 90, 60]]].map(p => p.map(c => rgb(...c)));
const personRows = look => { const h = HATS[look % 3]; return [h[0], h[1], ...HANGER.slice(1)]; };
const CRAB = ['.a.....a.', 'aabaaabaa', '.aaaaaaa.', '.a.a.a.a.'];
const GOAT = ['.a..a....', '.aaaa..a.', 'aabbaaaaa', '.aaaaaaa.', '.a.a.a.a.'];

export function standingSlant(g, ws, cx, cy, clock, viewer) {
  const out = [], on = (x, y, m = 80) => x > cx - m && x < cx + W + m && y > cy - m && y < cy + H + m;
  for (const n of M.NPCS) {
    if (!on(n.x, n.y)) continue;
    const bob = Math.round(Math.sin(clock / 20 + n.look) * 1.2);
    out.push({ id: `n${n.id}`, y: n.y, draw: () => { sprite(g, personRows(n.look), LOOKS[n.look], n.x - cx, n.y - cy + 24 + bob, 4, false); g.label(n.name.split(' ')[0], n.x - cx, n.y - cy - 40, 1, '#ffe9b8'); } });
  }
  M.CRABS.forEach((_, k) => {
    const cr = M.crabAt(k, ws.t ?? clock);
    if (!on(cr.x, cr.y)) return;
    out.push({ id: `crab${k}`, y: cr.y, draw: () => sprite(g, CRAB, [rgb(222, 120, 90), rgb(255, 200, 150)], cr.x - cx, cr.y - cy + 14, 4, cr.face < 0) });
  });
  M.PEGS.forEach(p => { if (ws.got['p' + p.i] || !on(p.x, p.y)) return; out.push({ id: `peg${p.i}`, y: p.y, draw: () => { g.color(226, 190, 100); g.fill(p.x - cx - 4, p.y - cy - 14, 8, 24); g.color(255, 240, 180); g.fill(p.x - cx - 4, p.y - cy - 14, 8, 4); } }); });
  M.GLINTS.forEach(p => {
    if (ws.got['g' + p.i] || !on(p.x, p.y)) return;
    out.push({ id: `gl${p.i}`, y: p.y, draw: () => { const s = Math.floor(clock / 8) % 4; g.color(190, 240, 255); g.fill(p.x - cx - 6, p.y - cy - 6, 12, 12); g.color(255, 255, 255); g.fill(p.x - cx - 2 + s - 1, p.y - cy - 16, 4, 4); } });
  });
  M.BELLS.forEach(b => {
    if (!on(b.x, b.y)) return;
    out.push({ id: `bell${b.i}`, y: b.y, draw: () => { const rung = ws.bells[b.i], sw = rung ? Math.round(Math.sin(clock / 6) * 4) : 0; g.color(...(rung ? [255, 214, 90] : [190, 140, 60])); g.fill(b.x - cx - 14 + sw, b.y - cy - 24, 28, 26); g.fill(b.x - cx - 20 + sw, b.y - cy, 40, 8); g.color(70, 50, 30); g.fill(b.x - cx - 2, b.y - cy - 40, 4, 16); } });
  });
  M.STONES.forEach(b => {
    if (!on(b.x, b.y)) return;
    out.push({ id: `st${b.i}`, y: b.y, draw: () => { g.color(90, 90, 120); g.fill(b.x - cx - 16, b.y - cy - 20, 32, 40); g.color(160, 200, 255); const o = Math.floor(clock / 10) % 3; g.fill(b.x - cx - 12, b.y - cy - 4 - o * 4, 24, 4); g.fill(b.x - cx - 12, b.y - cy - 4 - o * 4 - 4, 8, 4); } });
  });
  if (on(M.CROWN.x, M.CROWN.y)) out.push({ id: 'crown', y: M.CROWN.y, draw: () => { g.color(60, 60, 70); g.fill(M.CROWN.x - cx - 4, M.CROWN.y - cy - 20, 12, 40); g.color(...(ws.bob === 2 ? [255, 220, 120] : [100, 100, 120])); g.fill(M.CROWN.x - cx - 30, M.CROWN.y - cy - 20, 30, 8); if (ws.bob === 2) { g.color(30, 30, 40); g.fill(M.CROWN.x - cx - 44, M.CROWN.y - cy - 12, 24, 44); g.color(255, 220, 120); g.fill(M.CROWN.x - cx - 38, M.CROWN.y - cy - 4, 6, 6); } } });
  if (ws.bob === 0 && ws.hooks[2] && on(M.BOB.x, M.BOB.y)) out.push({ id: 'bob', y: M.BOB.y, draw: () => { const p = Math.floor(clock / 14) % 2; g.color(30, 30, 40); g.fill(M.BOB.x - cx - 30, M.BOB.y - cy - 30, 60, 60); g.color(255, 220, 120, p ? 200 : 120); g.fill(M.BOB.x - cx - 8, M.BOB.y - cy - 8, 16, 16); } });
  if (viewer?.sl?.tilt && viewer.sl.tilt.until > ws.t) out.push({ id: 'tilt', y: 1e9, draw: () => { g.label(`TILT: GRAVITY WEST (${Math.ceil((viewer.sl.tilt.until - ws.t) / 50)}S)`, W / 2, 30, 2, '#a8d8ff'); } });
  return out;
}

export const bannerSlant = ws => `GRAVITY EAST   PEGS ${ws.pegs}  COILS ${ws.coils}`;

/** A faint arrow row at the top of the screen so you can always see which way is down. */
export function shadeSlant(g) { g.color(255, 255, 255, 24); for (let k = 0; k < 6; k++) g.fill(W - 60 + k * 2, 20 + (k % 2) * 2, 2, 2); }
