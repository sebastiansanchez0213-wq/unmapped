// Foldrock on screen: one sheet of cream paper floating in the dark, rooms printed on it, flaps that lie over the
// ground face down (the back is a pale blue print with ruled lines), brass lever tabs, red corner pins, and the
// paper-folk of Creaseton cut from a single fold. Square pixels only. (Rules and numbers: sim/foldrock.js.)

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as M from '../sim/foldrock.js';
import { hash, noise } from '../sim/smallplanet.js';
import { rgb } from './g.js';
import { pixels, sprite } from './planetdraw.js';

const T = M.TILE;
const VOID = [rgb(8, 8, 16), rgb(12, 12, 22), rgb(16, 16, 28)];
const PAPER = [rgb(238, 230, 208), rgb(232, 222, 198), rgb(244, 238, 220), rgb(226, 214, 188)];
const BACK = [rgb(170, 190, 214), rgb(160, 182, 208), rgb(180, 198, 220)];
const RULE = rgb(130, 156, 190), WALL = [rgb(92, 78, 64), rgb(110, 94, 76), rgb(70, 58, 50)];
const EDGE = rgb(196, 182, 150), SHADOW = rgb(88, 98, 120);

const base = (ws, c, r) => ({ ch: M.eff(ws.mask).g[r]?.[c] ?? ' ', from: M.eff(ws.mask).from[r]?.[c] ?? -1 });

export function paintFoldrock(g, ws, cx, cy, clock) {
  const e = M.eff(ws.mask);
  pixels(g, 16, cx, cy, (i, j) => {
    const x = i * 16 + 8, y = j * 16 + 8, c = Math.floor(x / T), r = Math.floor(y / T);
    const ch = e.g[r]?.[c] ?? ' ', from = e.from[r]?.[c] ?? -1;
    if (ch === ' ') return VOID[hash(i, j, 21) > 0.985 ? 2 : hash(i + 3, j, 22) > 0.6 ? 1 : 0];
    const lx = i % 8, ly = j % 8; // the pixel inside its tile
    if (ch === '#') return lx === 0 || ly === 0 ? WALL[1] : (hash(i, j, 31) > 0.9 ? WALL[2] : WALL[0]);
    if (from >= 0) { // a flap lying face down: the back of the paper, ruled, with a crease shadow
      const f = M.FOLDS[from], k = f.axis === 'v' ? 2 * f.k + 1 - c : r;
      void k;
      const nearCrease = f.axis === 'v' ? Math.abs(x - (f.k + 1) * T) < 14 : Math.abs(y - (f.k + 1) * T) < 14;
      if (nearCrease) return SHADOW;
      return ly === 3 ? RULE : BACK[hash(i, j, 41) > 0.93 ? 2 : (i + j) & 1];
    }
    // the front: fibres, and a darker crease where a fold's line is, drawn faintly even when it lies flat
    for (const f of M.FOLDS) {
      const inBand = f.axis === 'v' ? (r >= f.r0 && r <= f.r1 && Math.abs(x - (f.k + 1) * T) < 7) : (c >= f.c0 && c <= f.c1 && Math.abs(y - (f.k + 1) * T) < 7);
      if (inBand) return EDGE;
    }
    const fibre = noise(x / 30, y / 90, 51);
    return PAPER[fibre > 0.7 ? 3 : hash(i, j, 52) > 0.94 ? 2 : (i + j) & 1];
  });
  // the line of a fold you could still make, dotted across the gap
  const box = (x, y, w, h, col) => { g.color(...col); g.fill(Math.round(x - cx), Math.round(y - cy), w, h); };
  M.FOLDS.forEach((f, i) => {
    const on = ws.mask & (1 << i), pulse = ((clock - (ws.foldT?.[i] ?? 0)) < 30) ? 60 : 0;
    void on; void pulse;
    if (f.axis === 'v') for (let r = f.r0; r <= f.r1; r++) for (let k = 0; k < 8; k += 2) box((f.k + 1) * T - 2, r * T + k * 16, 4, 8, on ? [150, 120, 90] : [196, 170, 130]);
    else for (let c = f.c0; c <= f.c1; c++) for (let k = 0; k < 8; k += 2) box(c * T + k * 16, (f.k + 1) * T - 2, 8, 4, on ? [150, 120, 90] : [196, 170, 130]);
  });
}

// ---- the paper-folk ----
const FOLK = ['..aaa..', '.abbba.', '.abeba.', '.abbba.', '..ccc..', '.ccccc.', 'dcccccd', 'd.ccc.d', '..ccc..', '..c.c..', '..c.c..', '.dd.dd.'];
const HAT = ['..fff..', '.fffff.'];
const LOOK = [[[236, 228, 206], [250, 244, 228], [196, 70, 60], [120, 100, 80], [20, 20, 20], [196, 70, 60]], [[236, 228, 206], [250, 244, 228], [236, 200, 70], [150, 130, 70], [20, 20, 20], [236, 200, 70]],
  [[236, 228, 206], [250, 244, 228], [60, 70, 130], [120, 100, 80], [20, 20, 20], [60, 70, 130]], [[236, 228, 206], [250, 244, 228], [110, 160, 110], [120, 100, 80], [20, 20, 20], [110, 160, 110]],
  [[236, 228, 206], [250, 244, 228], [210, 130, 170], [120, 100, 80], [20, 20, 20], [210, 130, 170]], [[236, 228, 206], [250, 244, 228], [60, 60, 70], [120, 100, 80], [20, 20, 20], [60, 60, 70]],
  [[236, 228, 206], [250, 244, 228], [180, 130, 80], [120, 100, 80], [20, 20, 20], [180, 130, 80]]].map(p => p.map(c => rgb(...c)));
const rowsFor = () => [...HAT, ...FOLK.slice(1)];
const CRANE = ['.....a.', '....aaa', '...aab.', 'aaaaaa.', '.aaaa..', '..a.a..'];
const FOX = ['a....a..', 'aa..aa..', 'aaaaaaa.', 'aabaaaaa', '.aaaaaa.', '.a..a.a.'];
const MOUSE = ['.a..a..', 'aaaaaa.', 'aabaaaa', '.aaaaaa', '..a.a.a'];

export function standingFoldrock(g, ws, cx, cy, clock) {
  const out = [], on = (x, y, m = 90) => x > cx - m && x < cx + W + m && y > cy - m && y < cy + H + m;
  for (const t of M.visibleThings(ws)) {
    if (!on(t.x, t.y)) continue;
    if (t.kind === 'npc') {
      const n = t.n, bob = Math.round(Math.sin(clock / 24 + n.look) * 1.2);
      out.push({ id: `n${n.id}`, y: n.y, draw: () => { sprite(g, rowsFor(), LOOK[n.look % LOOK.length], n.x - cx, n.y - cy + 24 + bob, 4, false); g.label(n.name.split(' ').at(-1), n.x - cx, n.y - cy - 40, 1, '#3a2c20'); } });
    } else if (t.kind === 'lever') {
      out.push({ id: `lv${t.id}`, y: t.y, draw: () => { const back = t.layer === 'back'; g.color(...(back ? [60, 80, 130] : [120, 90, 40])); g.fill(t.x - cx - 14, t.y - cy - 4, 28, 12); g.color(...(back ? [120, 150, 210] : [236, 196, 70])); g.fill(t.x - cx - 6, t.y - cy - 22, 12, 22); g.fill(t.x - cx - 10, t.y - cy - 28, 20, 8); } });
    } else if (t.kind === 'pin') {
      out.push({ id: `pin${t.id}`, y: t.y, draw: () => { g.color(120, 20, 20); g.fill(t.x - cx - 4, t.y - cy - 2, 8, 20); g.color(216, 50, 50); g.fill(t.x - cx - 12, t.y - cy - 20, 24, 20); g.color(255, 150, 150); g.fill(t.x - cx - 8, t.y - cy - 16, 8, 8); } });
    } else if (t.kind === 'scrap') {
      out.push({ id: `sc${t.id}`, y: t.y, draw: () => { const b = Math.round(Math.sin(clock / 14 + t.id) * 2); g.color(250, 246, 230); g.fill(t.x - cx - 12, t.y - cy - 12 + b, 24, 20); g.color(90, 80, 70); g.fill(t.x - cx - 8, t.y - cy - 6 + b, 14, 3); g.fill(t.x - cx - 8, t.y - cy + 1 + b, 9, 3); } });
    } else if (t.kind === 'beast') {
      const rows = [CRANE, FOX, MOUSE][t.k], pal = [[rgb(250, 250, 250), rgb(60, 60, 70)], [rgb(220, 120, 60), rgb(250, 240, 230)], [rgb(170, 170, 176), rgb(240, 160, 170)]][t.k];
      out.push({ id: `b${t.k}`, y: t.y, draw: () => sprite(g, rows, pal, t.x - cx, t.y - cy + 14, 5, t.face < 0) });
    } else if (t.kind === 'press') {
      out.push({ id: 'press', y: t.y, draw: () => {
        const X = t.x - cx, Y = t.y - cy;
        g.color(60, 54, 50); g.fill(X - 54, Y - 36, 108, 78); g.color(110, 100, 90); g.fill(X - 46, Y - 28, 92, 62);
        g.color(180, 170, 150); g.fill(X - 40, Y - 22, 80, 50);
        ws.pins.forEach((got, k) => { g.color(...(got ? [216, 50, 50] : [70, 64, 60])); g.fill(X + (k % 2 ? 26 : -34), Y + (k > 1 ? 14 : -18), 8, 8); });
        g.label(ws.flat ? 'FLAT' : 'PRESS', X, Y - 50, 1, '#3a2c20');
      } });
    }
  }
  return out;
}

export const bannerFoldrock = ws => `FOLDED ${M.FOLDS.filter((_, i) => ws.mask & (1 << i)).length}/${M.FOLDS.length}   SCRAPS ${ws.scraps}  PINS ${ws.pins.filter(Boolean).length}/4`;
void base;
