// How the second round of DOODLUM looks (sim/doodlumdeep.js): the four new pages' paper, the maze, then everyone
// and everything standing in them. Square pixels only; people and creatures are pencil-grey until the planet blooms.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as D from '../sim/doodlum.js';
import * as DD from '../sim/doodlumdeep.js';
import { dp } from '../sim/deepkit.js';
import { hash, fbm } from '../sim/smallplanet.js';
import { sprite, stand, shadow, tag, disc } from './deepart.js';

const INK = [38, 34, 48];

const ART = {
  sharp: ['...kkkkk...', '..kyyyyyk..', '.kyyyyyyyk.', 'kkkkkkkkkkk', 'kgggggggggk', 'kgkkgggkkgk', 'kgkwgggkwgk', 'kgggggggggk', 'kgggkkkgggk', 'kgggggggggk', '.kkkkkkkkk.', '.kk.....kk.'],
  rose: ['..rrr.rrr..', '.rrrrrrrrr.', '.rrykkkyrr.', '..rrkkkrr..', '...rrrrr...', '.....k.....', '.....k.....', '...n.k.n...', '..nn.k.nn..', '....nnn....', '.....n.....'],
  paste: ['..kkkkk..', '..kyyyyk.', '.kkkkkkkk.', 'kwwwwwwwwk', 'kwkkwwkkwk', 'kwkwwwkwwk', 'kwwwwwwwwk', 'kwwkkkkwwk', 'kwwwwwwwwk', 'kwwwwwwwwk', '.kkkkkkkk.'],
  eraser: ['kkkkkkkkk', 'kppppppkk', 'kpkkppkkk', 'kpkwppkwk', 'kppppppkk', 'kppkkkppk', 'kppppppkk', 'kwwwwwwwk', 'kkkkkkkkk'],
  page: ['.kkkkkkkkkk.', 'kwwwwwwwwwwk', 'kwwwwwwwwwwk', 'kwwwwwwwwwwk', 'kwwwwwkkwwwk', 'kwwwwwkwwwwk', 'kwwwwwwwwwwk', 'kwwwwwwwwwwk', 'kwwwwwwwwwwk', 'kwwwwwwwwwwk', 'kwwwwwwwwwwk', 'kwwwwwwwwwwk', 'kwwwwwwwwwwk', 'kkkkkkkkkkkk'],
  frame: ['kkkkkkkkkk', 'keeeeeeeek', 'kewwwwwwek', 'kewwwwwwek', 'kewwwwwwek', 'kewwwwwwek', 'keeeeeeeek', 'kkkkkkkkkk', '.k........', '.k.k....k.', 'kk.kk..kk.'],
  brush: ['..kk..', '.kkkk.', '.kppk.', '.kppk.', '..kk..', '..kk..', '..ee..', '..ee..', '..ee..', '.kwwk.', '.kkkk.'],
  stub: ['..kk..', '.kyyk.', '.kyyk.', '.kyyk.', '.kppk.', '.kkkk.'],
  shard: ['...rr...', '..rrrr..', '.rrwwrr.', 'rrrwwrrr', '.bbbbbb.', '..bbbb..'],
  scrap: ['kkkkkkk.', 'kwwwwwkk', 'kwkkkwwk', 'kwwwwwwk', 'kwkkkkwk', 'kwwwwwwk', 'kkkkkkkk'],
  sketch: ['kkkkkkkk', 'kwwwwwwk', 'kwnnwyyk', 'kwnnwwyk', 'kwwkkwwk', 'kwkwwkwk', 'kkkkkkkk'],
  well: ['..kkkk..', '.kddddk.', 'kddddddk', 'kdddaddk', 'kddddddk', '.kddddk.', '..kkkk..'],
  sign: ['kkkkkkkkk', 'kwwwwwwwk', 'kwkkwkkwk', 'kwwwwwwwk', 'kwkkkwkwk', 'kkkkkkkkk', '...kkk...', '...kkk...', '...kkk...'],
  scrib: ['k..k..k', '.k.kk.k', '..kkkk.', 'kkkwwkk', '..kkkk.', '.k.kk.k', 'k..k..k'],
  jack: ['..kddk..', '.kddddk.', 'kdwdddwk', 'kddddddk', '.kddddk.', 'k.k..k.k', 'k.k..k.k'],
};
const scribbleRows = seed => Array.from({ length: 14 }, (_, j) => Array.from({ length: 16 }, (_, i) => {
  const d = Math.hypot(i - 7.5, (j - 6.5) * 1.15);
  return d < 7.3 && hash(i, j, seed) < 0.62 - d * 0.03 ? 'k' : '.';
}).join(''));

const img = (key, grey) => sprite(key, ART[key], key === 'page' ? 6 : key === 'scrib' || key === 'jack' ? 5 : 4, undefined, grey);
const thicketImg = k => sprite(`thick${k % 5}`, scribbleRows(k * 17 + 3), 5);

function spriteFor(t) {
  if (t.id.startsWith('note')) return 'sign';
  if (t.id.startsWith('well')) return 'well';
  if (t.id.startsWith('stub')) return 'stub';
  if (t.id.startsWith('compass')) return 'shard';
  if (t.id.startsWith('scrap')) return 'scrap';
  if (t.id.startsWith('sketch')) return 'sketch';
  if (t.id.startsWith('sharp')) return 'sharp';
  if (t.id.startsWith('rose')) return 'rose';
  if (t.id.startsWith('paste') || t.id === 'album') return 'paste';
  if (t.id === 'edge0') return 'eraser';
  if (t.id === 'edge1') return 'page';
  if (t.id.startsWith('frame')) return 'frame';
  if (t.id.startsWith('painter')) return 'brush';
  return null;
}

// ---- the ground ----

export function paintDoodleDeep(g, ws, cx, cy, clock) {
  const step = 40, bloom = ws.bloomed;
  for (let y = Math.floor(cy / step) * step; y < cy + H + step; y += step) {
    for (let x = Math.floor(cx / step) * step; x < cx + W + step; x += step) {
      const page = D.pageOf(x + 20, D.Y(ws, y + 20));
      if (page < 8) continue;
      const sx = Math.round(x - cx), sy = Math.round(y - cy), i = x / step, j = y / step, h = Math.floor(hash(i, j, 55) * 1000);
      if (page === 8) { // graph paper
        g.color(238, 244, 236); g.fill(sx, sy, step, step);
        g.color(176, 208, 190); g.fill(sx, sy, step, 1); g.fill(sx, sy, 1, step);
        g.color(208, 228, 214); g.fill(sx + 20, sy, 1, step); g.fill(sx, sy + 20, step, 1);
        if (x % 200 === 0 || y % 200 === 0) { g.color(150, 190, 170); if (x % 200 === 0) g.fill(sx, sy, 1, step); if (y % 200 === 0) g.fill(sx, sy, step, 1); }
      } else if (page === 9) { // smudged paper, dirtier in the bogs
        const deep = fbm(x, D.Y(ws, y), 420, 91) > 0.62;
        g.color(...(deep ? [164, 158, 172] : [214, 210, 220])); g.fill(sx, sy, step, step);
        if (h % 5 === 0) { g.color(...(deep ? [130, 124, 142] : [186, 180, 196])); g.fill(sx + (h % 23), sy + (h % 17), 12 + h % 14, 6); }
        if (deep && Math.floor(clock / 14 + h) % 9 === 0) { g.color(96, 90, 112); g.fill(sx + 8 + h % 20, sy + 10, 4, 4); }
      } else if (page === 10) { // brown craft paper, taped and torn
        g.color(...(h % 2 ? [208, 178, 134] : [200, 168, 124])); g.fill(sx, sy, step, step);
        g.color(180, 148, 106); g.fill(sx, sy + step - 2, step, 2);
        if (h % 11 === 0) { g.color(244, 238, 196, 200); g.fill(sx + 6, sy + 8, 26, 10); g.color(214, 206, 160); g.fill(sx + 6, sy + 8, 26, 2); }
        if (h % 17 === 0) { g.color(250, 244, 230); g.fill(sx + 4, sy + 4, 14, 14); g.color(INK); g.fill(sx + 8, sy + 9, 6, 2); }
      } else { // the Erased Edge: nearly white, rubbed
        g.color(252, 250, 248); g.fill(sx, sy, step, step);
        if (h % 4 === 0) { g.color(244, 234, 234); g.fill(sx + (h % 19), sy + (h % 13), 22, 10); }
        if (h % 29 === 0) { g.color(240, 190, 200); g.fill(sx + 10, sy + 10, 6, 4); g.fill(sx + 20, sy + 16, 4, 4); }
      }
    }
  }
  walls(g, cx, cy);
  if (!ws.bloomed) return;
  g.color(255, 250, 200, 30); // a little warmth once the planet has its colour
  g.fill(0, 0, W, H);
}

function walls(g, cx, cy) {
  const { cols, rows, cell } = DD.MZ;
  const c0 = Math.max(0, Math.floor((cx - DD.MZ.x) / cell) - 1), c1 = Math.min(cols, Math.ceil((cx + W - DD.MZ.x) / cell) + 1);
  const r0 = Math.max(0, Math.floor(cy / cell) - 1), r1 = Math.min(rows, Math.ceil((cy + H) / cell) + 1);
  const { v, h } = DD.MAZE;
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const x = Math.round(DD.MZ.x + c * cell - cx), y = Math.round(r * cell - cy);
      if (r < rows && v[r][c]) { g.color(...INK); g.fill(x - 6, y - 6, 12, cell + 12); g.color(120, 116, 132); g.fill(x - 6, y + 20, 3, cell - 40); }
      if (c < cols && h[r][c]) { g.color(...INK); g.fill(x - 6, y - 6, cell + 12, 12); g.color(120, 116, 132); g.fill(x + 20, y - 6, cell - 40, 3); }
    }
  }
}

// ---- the people, things and creatures ----

const near = (viewer, x, y, r) => viewer && Math.hypot(viewer.x - x, viewer.y - y) < r;

export function standingDoodleDeep(g, ws, cx, cy, clock, viewer) {
  const list = [], d = dp(ws), grey = !ws.bloomed, DEF = DD.DEF;
  const seen = (x, y, m = 90) => x > cx - m && x < cx + W + m && y > cy - 40 && y < cy + H + m * 1.6;
  for (const t of DEF.things) {
    if (t.kind === 'boss') continue;
    if (d.done[t.id] && t.kind !== 'npc') continue;
    const x = t.x, y = D.Y(ws, t.y);
    if (!seen(x, y)) continue;
    const sx = x - cx, sy = y - cy;
    if (t.kind === 'thicket') {
      list.push({ id: `dd ${t.id}`, y, draw: () => { const im = thicketImg(Math.round(t.x)); stand(g, im, sx, sy + 12); if (near(viewer, x, y, 120)) tag(g, 'SCRIBBLE: ERASE IT', sx, sy - 74); } });
      continue;
    }
    const key = spriteFor(t);
    if (!key) continue;
    const pick = t.kind === 'pick' || t.kind === 'hold';
    list.push({ id: `dd ${t.id}`, y, draw: () => {
      const bob = pick ? Math.round(Math.abs(Math.sin(clock * 0.07 + x)) * 4) : 0;
      shadow(g, sx, sy, pick ? 22 : 38);
      stand(g, img(key, grey && !pick), sx, sy - bob);
      if (d.prog[t.id] > 0) { g.color(20, 16, 26); g.fill(sx - 24, sy - 70, 48, 8); g.color(120, 255, 170); g.fill(sx - 22, sy - 68, Math.round(44 * d.prog[t.id] / t.hold), 4); }
      if (near(viewer, x, y, 110)) tag(g, t.name, sx, sy - (key === 'page' ? 120 : 76));
    } });
  }
  for (const m of DEF.mobs) {
    if (d.dead[m.id]) continue;
    const live = d.mob[m.id], x = live ? live.x : m.x, y = live ? live.y : D.Y(ws, m.y);
    if (!seen(x, y)) continue;
    const sx = x - cx, sy = y - cy;
    list.push({ id: `dd ${m.id}`, y, draw: () => {
      if (m.kind === 'scrib') {
        const dash = live?.s === 'dash', wob = Math.floor(clock / (dash ? 2 : 6)) % 2;
        shadow(g, sx, sy, 26);
        stand(g, img('scrib', grey), sx + (wob ? 2 : -2), sy - 4 - (dash ? 4 : 0));
        if (dash) { g.color(224, 64, 60); g.fill(Math.round(sx - 3), Math.round(sy - 46), 6, 6); }
      } else {
        const z = live?.z ?? 0;
        shadow(g, sx, sy, 30 - z / 4);
        stand(g, img('jack', grey), sx, sy - z);
        if (live?.s === 'idle' && live.c <= 0 && live.t % 30 < 10) { g.color(224, 64, 60); g.fill(Math.round(sx - 3), Math.round(sy - 52), 6, 6); }
      }
    } });
  }
  const s = d.ev.sm;
  if (s) list.push({ id: 'dd smudge', y: s.y, draw: () => smudge(g, s, s.x - cx, s.y - cy, clock, viewer) });
  return list;
}

function smudge(g, s, sx, sy, clock, viewer) {
  const wind = s.s === 'wind', stun = s.s === 'stun', hurt = s.s === 'hurt';
  const jitter = wind ? (Math.floor(clock / 2) % 2 ? 3 : -3) : 0;
  shadow(g, sx, sy + 4, 150);
  g.color(...(hurt ? [150, 70, 80] : stun ? [120, 116, 140] : wind ? [70, 40, 70] : INK));
  for (let j = -60; j <= 60; j += 6) {
    const w = Math.round(Math.sqrt(Math.max(0, 1 - (j / 62) ** 2)) * (78 + Math.sin(clock * 0.05 + j * 0.2) * 6));
    g.fill(Math.round(sx - w + jitter), Math.round(sy - 62 + j), w * 2, 6);
  }
  g.color(...INK);
  for (let k = 0; k < 6; k++) g.fill(Math.round(sx - 60 + k * 24 + Math.sin(clock * 0.08 + k) * 4), Math.round(sy + 2 + Math.abs(Math.sin(clock * 0.06 + k)) * 6), 10, 12); // drips
  const eyeY = Math.round(sy - 76), look = stun ? 0 : wind ? 6 : 3;
  g.color(250, 250, 244);
  g.fill(Math.round(sx - 34 + jitter), eyeY, 22, stun ? 8 : 22); g.fill(Math.round(sx + 12 + jitter), eyeY, 22, stun ? 8 : 22);
  g.color(...(wind ? [224, 64, 60] : INK));
  if (!stun) { g.fill(Math.round(sx - 26 + look + jitter), eyeY + 6, 8, 10); g.fill(Math.round(sx + 20 + look + jitter), eyeY + 6, 8, 10); }
  if (wind) { g.color(224, 64, 60); for (let k = 1; k < 9; k++) g.fill(Math.round(sx + s.dx * k * 56 - 3), Math.round(sy - 40 + s.dy * k * 56), 6, 6); } // the way it will run
  for (let k = 0; k < 5; k++) { g.color(...(k < s.hp ? [224, 64, 60] : [180, 176, 190])); g.fill(Math.round(sx - 40 + k * 18), Math.round(sy - 160), 14, 8); }
  if (stun) {
    for (let k = 0; k < 4; k++) { g.color(244, 200, 48); g.fill(Math.round(sx + Math.cos(clock * 0.1 + k * 1.57) * 50 - 3), Math.round(sy - 120 + Math.sin(clock * 0.1 + k * 1.57) * 12), 6, 6); }
    tag(g, 'DIZZY: RUB IT OUT! (KEY 5)', sx, sy - 190);
  } else if (viewer && Math.hypot(viewer.x - s.x, viewer.y - s.y) < 900 && !wind) tag(g, 'WALL FIRST (KEY 2)', sx, sy - 190);
}
