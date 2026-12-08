// How the second round of HOLLOWHALL looks (sim/hollowdeep.js). Drawn into the moor's own small canvas (every pixel here
// is two on screen), so it is dark with pools of light like the rest. `api` is what hollowart.js lends: its pen and lights.

import * as M from '../sim/hollowhall.js';
import * as H from '../sim/hollowdeep.js';
import { SP, CAT } from '../sim/hollowspots.js';
import { dp } from '../sim/deepkit.js';
import { hash } from '../sim/smallplanet.js';

const P = {
  k: [12, 8, 18], w: [214, 208, 234], p: [120, 90, 170], b: [110, 140, 255], f: [225, 232, 255], g: [92, 88, 112], o: [232, 226, 204], r: [196, 72, 84], y: [240, 204, 96],
  n: [84, 134, 104], e: [92, 62, 44], s: [204, 194, 172], t: [60, 160, 172], d: [28, 22, 40], v: [150, 110, 210], m: [70, 58, 90],
};
const ART = {
  keeper: ['..kkkkk..', '.kkkkkkk.', 'kkkkkkkkk', '..sssss..', '..skssk..', '..sssss..', '.eeebbee.', 'e.eebbee.e', '..eeeee..', '..e.e.e..', '..e...e..'],
  ferry: ['...ddd...', '..ddddd..', '..dwdwd..', '..ddddd..', '.ddddddd.', 'ddddddddd', 'dd.ddd.dd', '.e.ddd...', '.e.ddd...', '.e..d....', '.e.......'],
  kgrave: ['..sssss..', '.sskssks.', '.sssssss.', '..skkks..', '...sss...', '.wwwwwww.', 'ssw.w.wss', 's.wwwww.s', '..w...w..', '..s...s..'],
  gate: ['..mmmmmm..', '.mmddddmm.', 'mmddddddmm', 'mddddddddm', 'mddddddddm', 'mddddddddm', 'mddddddddm', 'mddddddddm', 'mmmmmmmmmm'],
  sign: ['mmmmmmm', 'mwwwwwm', 'mwmmwwm', 'mwwwwwm', 'mmmmmmm', '..mmm..', '..mmm..'],
  lantern: ['..e..', '..e..', '.mmm.', '.mbm.', '.mmm.', '..e..', '..e..', '..e..'],
  mound: ['..eee..', '.eeeee.', 'eeeeeee', 'eeeeeee'],
  fruit: ['..n..', '.ooo.', 'ooyoo', 'ooooo', '.ooo.'],
  waxseal: ['.rrr.', 'rrwrr', 'rwrwr', 'rrwrr', '.rrr.'],
  stone: ['.mmmm.', 'mggggm', 'mgmmgm', 'mggggm', 'mgmgmm', 'mggggm', 'mmmmmm'],
  ghost: ['..www..', '.wwwww.', 'wwkwkww', 'wwwwwww', 'wwwkwww', 'wwwwwww', 'w.ww.ww', '.w..w..'],
  conductor: ['..bf.', '..oo.', '.ooko', '.ooo.', 'kkkkk', 'kkokk', 'kkkkk', '.k.k.'],
  warden: ['.mmmm.', 'mggggm', 'mgkkgm', 'mggggm', '.mmmm.', 'mggggm', 'mgmmgm', 'mggggm', '.m..m.', '.m..m.'],
  sconce: ['.ee.', 'emme', '.mm.', '.mm.', '.mm.'],
  crypt: ['.mmmmmm.', 'mggddggm', 'mgdppdgm', 'mgdppdgm', 'mggddggm', '.mmmmmm.'],
  knight: ['..mmm..', '.mggkm.', '.mgggm.', '..mmm..', '.mgggm.', 'mggmggm', 'mgg.ggm', '.mm.mm.', '.gg.gg.'],
  worm: ['.eee.', 'eeeee', 'eweee', 'eeeee'],
  moth: ['w.w.w', '.www.', 'wwkww', '.www.'],
};

const spr = (api, key, X, Y, flip = false, tint = null) => {
  const rows = ART[key], w = rows[0].length, h = rows.length;
  rows.forEach((row, j) => [...row].forEach((ch, i) => {
    const c = P[ch];
    if (!c) return;
    api.col(...(tint ? tint(c) : c));
    api.rect(X - Math.trunc(w / 2) + (flip ? w - 1 - i : i), Y - h + j, 1, 1);
  }));
};
const shadow = (api, X, Y, w) => { api.col(0, 0, 0, 70); api.rect(X - Math.trunc(w / 2), Y - 1, w, 2); };

function kindOf(t) {
  const id = t.id;
  if (id.startsWith('orch')) return 'keeper';
  if (id.startsWith('ferry')) return 'ferry';
  if (id === 'cat0') return 'kgrave';
  if (id === 'gate') return 'gate';
  if (id === 'widow_hint') return 'sign';
  if (id.startsWith('fruit')) return 'fruit';
  if (id.startsWith('lantern')) return 'lantern';
  if (id.startsWith('coin')) return 'mound';
  if (id.startsWith('seal')) return 'crypt';
  if (id.startsWith('sconce')) return 'sconce';
  if (id === 'widow2') return 'ghost';
  if (id.startsWith('warden')) return 'warden';
  if (id.startsWith('kseal')) return 'waxseal';
  if (id.startsWith('choir')) return 'ghost';
  if (id === 'conductor') return 'conductor';
  if (id.startsWith('name')) return 'stone';
  return null;
}

// ---- the ground ----

export function deepGround(api, ws) {
  const { cx, cy, clock } = api, at = y => M.Y(ws, y), step = 80;
  for (let yr = Math.floor(cy / step) * step - step; yr < cy + api.H + step; yr += step) {
    const yu = at(yr + step / 2); // where this row lies on the unmirrored moor
    for (let x = Math.floor(cx / step) * step; x < cx + api.W + step; x += step) {
      if (x < 10000 && yu < 8000) continue;
      const sx = api.sx(x), sy = api.sy(yr), h = Math.floor(hash(x / step, yr / step, 61) * 1000), wide = Math.round(step * api.S);
      if (x >= 10000 && yu < 4000) { // the orchard: dark rust earth, bone-white roots
        api.col(46, 22, 34, 90); api.rect(sx, sy, wide, wide);
        if (h % 3 === 0) { api.col(150, 130, 130, 60); api.rect(sx + (h % 17), sy + (h % 11), 10, 1); }
      } else if (x >= 10000 && yu < 8000) { // the fens: black water, rings and reeds
        if (hash(Math.floor(x / 160), Math.floor(yr / 160), 77) < 0.55) {
          api.col(10, 30, 52, 150); api.rect(sx, sy, wide, wide);
          if ((Math.floor(clock / 24) + h) % 6 === 0) { api.col(90, 150, 190, 70); api.rect(sx + 6 + (h % 14), sy + 8 + (h % 9), 6, 1); }
        } else if (h % 4 === 0) { api.col(40, 70, 56, 120); api.rect(sx + (h % 20), sy + 4, 1, 7); api.rect(sx + 2 + (h % 20), sy + 6, 1, 5); }
      } else if (yu >= 8000 && x < 7000) { // the catacombs: slab floor
        api.col(34, 28, 48, 200); api.rect(sx, sy, wide, wide);
        api.col(18, 14, 26, 200); api.rect(sx, sy, wide, 1); api.rect(sx, sy, 1, wide);
        if (h % 7 === 0) { api.col(54, 46, 70, 160); api.rect(sx + 6, sy + 6, 14, 8); }
      } else { // the belfry: black marble, a cold sheen
        api.col(18, 16, 34, 170); api.rect(sx, sy, wide, wide);
        if (h % 5 === 0) { api.col(60, 70, 120, 50); api.rect(sx + (h % 11), sy + (h % 7), 16, 1); }
      }
    }
  }
  walls(api, ws);
  toll(api, ws);
}

function walls(api, ws) {
  const { cx, cy } = api, { cols, rows, cell, half } = CAT, at = y => M.Y(ws, y);
  const { v, h } = H.CATS, top = Math.min(at(cy), at(cy + api.H)), bottom = top + api.H;
  if (cx > CAT.x + cols * cell + 60 || cx + api.W < CAT.x || bottom < CAT.y - 60 || top > CAT.y + rows * cell + 60) return;
  const c0 = Math.max(0, Math.floor((cx - CAT.x) / cell) - 1), c1 = Math.min(cols, Math.ceil((cx + api.W - CAT.x) / cell) + 1);
  const r0 = Math.max(0, Math.floor((top - CAT.y) / cell) - 1), r1 = Math.min(rows, Math.ceil((bottom - CAT.y) / cell) + 1);
  const seg = (x0, y0, x1, y1, bone) => { // a wall in unmirrored world numbers
    const ya = at(y0), yb = at(y1), sx = api.sx(x0), sy = api.sy(Math.min(ya, yb)), w = Math.round((x1 - x0) * api.S), hh = Math.round(Math.abs(yb - ya) * api.S);
    api.col(44, 38, 60); api.rect(sx, sy, w, hh);
    api.col(86, 78, 108); api.rect(sx, sy, w, 1); api.rect(sx, sy, 1, hh);
    api.col(20, 16, 30); api.rect(sx + w - 1, sy, 1, hh);
    if (bone) { api.col(204, 194, 172, 190); for (let k = 0; k < Math.max(w, hh); k += 7) api.rect(sx + (w > hh ? k : 1), sy + (w > hh ? 1 : k), 2, 2); }
  };
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const x = CAT.x + c * cell, y = CAT.y + r * cell;
      if (r < rows && v[r][c]) seg(x - half, y - half, x + half, y + cell + half, (r + c) % 4 === 0);
      if (c < cols && h[r][c]) seg(x - half, y - half, x + cell + half, y + half, (r + c) % 4 === 1);
    }
  }
}

function toll(api, ws) {
  const d = dp(ws);
  if (d.done.widow || !d.ev.tollAt) return;
  const age = api.clock - d.ev.tollAt;
  if (age < 0 || age > H.TOLL.every) return;
  const r = age * H.TOLL.speed, wx = SP.widow[0], wy = M.Y(ws, SP.widow[1]);
  const n = Math.min(900, Math.max(24, Math.floor(r * api.S * 2.1)));
  api.col(150, 130, 255, Math.max(40, 220 - age));
  for (let k = 0; k < n; k++) {
    const a = k / n * Math.PI * 2;
    api.rect(api.sx(wx + Math.cos(a) * r), api.sy(wy - 30 + Math.sin(a) * r * 0.86), 2, 2);
  }
  api.light(wx, wy, Math.min(500, r * 0.6), 120, 100, 255, 0.35);
}

// ---- standing things (pushed into hollowart's sort-by-y list: [y, draw, id]) ----

export function deepOrder(api, ws, viewer, order) {
  const d = dp(ws), DEF = H.DEF, at = y => M.Y(ws, y), clock = api.clock;
  const near = (x, y, r) => Math.hypot(viewer.x - x, viewer.y - y) < r;
  for (const t of DEF.things) {
    if (t.kind === 'boss' || (d.done[t.id] && t.kind !== 'npc' && !t.id.startsWith('lantern') && !t.id.startsWith('sconce'))) continue;
    const x = t.x, y = at(t.y);
    if (!api.onScreen(x, y, 80)) continue;
    const key = kindOf(t);
    if (!key) continue;
    order.push([y, () => {
      const X = api.sx(x), Yy = api.sy(y), lit = d.done[t.id];
      shadow(api, X, Yy, key === 'gate' ? 12 : 8);
      if (key === 'fruit') { const bob = Math.round(Math.abs(Math.sin(clock * 0.06 + x)) * 2); spr(api, key, X, Yy - bob); api.light(x, y - 14, 70, 255, 220, 120, 0.6); return; }
      if (key === 'ghost') { const bob = Math.round(Math.sin(clock * 0.05 + x) * 2); spr(api, key, X, Yy - 6 + bob, false, c => c.map(v => Math.min(255, v + 10))); api.light(x, y - 24, 60, 170, 160, 255, 0.4); }
      else if (key === 'lantern' || key === 'sconce') {
        spr(api, key, X, Yy);
        if (lit) { const f = Math.floor(clock / 6) % 3; api.col(110, 140, 255); api.rect(X - 1, Yy - 14 - f, 3, 3 + f); api.col(225, 232, 255); api.rect(X, Yy - 13 - f, 1, 2); api.light(x, y - 24, 190, 120, 140, 255, 0.9); }
      } else if (key === 'crypt') { spr(api, key, X, Yy); if (lit) api.light(x, y - 8, 90, 255, 200, 120, 0.7); }
      else { spr(api, key, X, Yy); if (key === 'keeper') api.light(x, y - 22, 80, 120, 150, 255, 0.7); if (key === 'conductor') api.light(x, y - 24, 70, 140, 160, 255, 0.7); }
      if (t.hold && d.prog[t.id] > 0) { api.col(10, 8, 14, 220); api.rect(X - 12, Yy - 26, 24, 4); api.col(140, 255, 190); api.rect(X - 11, Yy - 25, Math.round(22 * d.prog[t.id] / t.hold), 2); }
    }, `dd ${t.id}`]);
  }
  for (const m of DEF.mobs) {
    if (d.dead[m.id]) continue;
    const live = d.mob[m.id], x = live ? live.x : m.x + (m.dx ?? 0) / 2, y = live ? live.y : at(m.y) + (m.dy ?? 0) * (ws.flip ? -1 : 1) / 2;
    if (!api.onScreen(x, y, 120)) continue;
    order.push([y, () => {
      const X = api.sx(x), Yy = api.sy(y);
      if (m.kind === 'knight') {
        const fx = live?.fx ?? 1, fy = live?.fy ?? 0, still = (live?.c ?? 0) > 0;
        shadow(api, X, Yy, 10); spr(api, 'knight', X, Yy, fx < 0);
        api.col(...(still ? [255, 100, 100] : [140, 150, 255])); api.rect(X + (fx < 0 ? -6 : 5), Yy - 5, 2, 2);
        api.light(x, y - 8, 90, 120, 130, 255, 0.5);
        for (let k = 1; k <= 7; k++) { // the cone it sees by: a faint fan of pixels
          const dist = k * 55, spread = dist * 0.55;
          for (const s of [-1, 0, 1]) { api.col(150, 150, 255, 28); api.rect(api.sx(x + fx * dist - fy * spread * s), api.sy(y - 12 + fy * dist + fx * spread * s), 3, 3); }
        }
      } else if (m.kind === 'worm') {
        if (live && live.s === 'up') { shadow(api, X, Yy, 10); spr(api, 'worm', X, Yy - 2 - Math.round(Math.abs(Math.sin(live.t * 0.4)) * 3)); }
        else { api.col(60, 40, 40, 160); api.rect(X - 3, Yy - 1, 6, 2); if ((Math.floor(clock / 40) + m.x) % 5 === 0) { api.col(120, 90, 80); api.rect(X - 1, Yy - 3, 2, 2); } }
      } else { // moth
        const f = Math.floor(clock / 4) % 2;
        spr(api, 'moth', X, Yy - 8 - f, false);
        api.light(x, y - 12, 50, 200, 190, 255, 0.4);
      }
    }, `dd ${m.id}`]);
  }
  const wx = SP.widow[0], wy = at(SP.widow[1]);
  if (!d.done.widow && api.onScreen(wx, wy, 160)) order.push([wy, () => widowFigure(api, ws, wx, wy, clock, d), 'dd widow']);
}

function widowFigure(api, ws, x, y, clock, d) {
  const X = api.sx(x), Yy = api.sy(y), sway = Math.round(Math.sin(clock * 0.03) * 2), toll = d.ev.tollAt ? clock - d.ev.tollAt : 999;
  shadow(api, X, Yy, 30);
  for (let j = 0; j < 36; j++) { // the dress: a long dark triangle
    const w = 6 + Math.round(j * 0.55);
    api.col(...(j % 6 === 0 ? [40, 30, 60] : [26, 20, 40])); api.rect(X - w + (j < 14 ? sway : 0), Yy - 36 + j, w * 2, 1);
  }
  api.col(214, 208, 234); api.rect(X - 4 + sway, Yy - 48, 8, 9); // the face behind the veil
  api.col(60, 50, 80, 220); api.rect(X - 6 + sway, Yy - 50, 12, 14);
  api.col(20, 14, 30); api.rect(X - 2 + sway, Yy - 45, 2, 2); api.rect(X + 1 + sway, Yy - 45, 2, 2);
  api.col(...(toll < 12 ? [255, 240, 160] : [150, 140, 90])); api.rect(X + 12, Yy - 30, 8, 9); api.rect(X + 14, Yy - 33, 4, 3); // the bell in her hand
  api.light(x, y - 40, toll < 12 ? 340 : 140, 140, 120, 255, toll < 12 ? 0.8 : 0.45);
}
