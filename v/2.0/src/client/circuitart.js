// How CIRCUITRA looks (Circuitra.drawView / drawStory and CircuitArt).

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as C from '../sim/circuitra.js';
import { Canvas, kept } from './pixelcanvas.js';
import { textWidth } from './pixeltext.js';
import { rgb } from './g.js';
import { pixels } from './planetdraw.js';
import { apart } from './apart.js';

const METAL = [26, 34, 30], METAL_D = [12, 16, 14], METAL_L = [44, 60, 50], NEON = [60, 255, 140], NEON_D = [20, 110, 60];
const DEAD = [20, 44, 30], AMBER = [150, 255, 190], CYAN = [100, 230, 160], BLACK = [8, 10, 9];

// ---- the machines ----

function panel(c, x, y, w, h) {
  c.rect(x, y, w, h, METAL);
  c.hline(x, x + w - 1, y, METAL_L); c.vline(x, y, y + h - 1, METAL_L);
  c.hline(x, x + w - 1, y + h - 1, METAL_D); c.vline(x + w - 1, y, y + h - 1, METAL_D);
}

const SIZE = { terminal: [30, 34], core: [40, 52], memory: [60, 42], antenna: [40, 76], cpu: [92, 82], bug: [12, 10], server: [22, 40], vault: [30, 34] };
const DRAW = {
  terminal(c, on, f) {
    panel(c, 2, 4, 26, 22);
    c.rect(5, 7, 20, 14, BLACK);
    for (let r = 0; r < 4; r++) c.hline(6, Math.min(23, 10 + ((r * 7 + f) % 11)), 8 + r * 3, r === 3 && Math.trunc(f / 4) % 2 === 0 ? BLACK : NEON);
    c.set(6, 18, Math.trunc(f / 6) % 2 === 0 ? NEON : BLACK);
    panel(c, 0, 26, 30, 6);
    for (let i = 2; i < 28; i += 3) c.set(i, 28, METAL_L);
    for (let i = 3; i < 27; i += 3) c.set(i, 30, METAL_L);
    c.vline(24, 0, 4, METAL_L); c.set(24, 0, Math.trunc(f / 10) % 2 === 0 ? [66, 185, 99] : METAL_D);
  },
  core(c, on, f) {
    for (let y = 8; y < 48; y++) { c.hline(6, 33, y, y % 8 === 0 ? METAL_L : METAL); c.set(6, y, METAL_L); c.set(33, y, METAL_D); }
    c.rect(4, 46, 32, 6, METAL_D);
    for (let y = 4; y < 9; y++) c.hline(10, 29, y, METAL_L);
    const glow = on ? (Math.trunc(f / 3) % 2 === 0 ? AMBER : [118, 255, 177]) : DEAD;
    c.rect(14, 16, 12, 20, BLACK); c.rect(15, 17, 10, 18, glow);
    if (on) { c.vline(20, 17, 34, [126, 255, 189]); c.set(17, 20 + f % 12, [126, 255, 189]); }
    for (let k = 0; k < 2; k++) {
      const x = k === 0 ? 1 : 35;
      for (let y = 14; y < 40; y += 2) c.hline(x, x + 3, y, on ? [75, 205, 112] : [43, 134, 64]);
      if (on && (f + k * 3) % 6 < 2) { c.set(x + 1, 12, AMBER); c.set(x + 2, 11, [124, 255, 187]); }
    }
    c.rect(16, 0, 8, 4, METAL_D); c.set(19, 0, on ? NEON : DEAD); c.set(20, 0, on ? NEON : DEAD);
    c.rect(18, 40, 4, 5, on ? [81, 218, 121] : BLACK);
  },
  memory(c, on, f) {
    panel(c, 0, 4, 60, 38);
    c.rect(2, 6, 56, 30, BLACK);
    for (let k = 0; k < 8; k++) {
      const x = 4 + k * 7;
      c.rect(x, 8, 5, 26, on ? [34, 115, 51] : [27, 41, 32]);
      for (let j = 0; j < 4; j++) c.rect(x + 1, 10 + j * 6, 3, 4, on ? [15, 23, 18] : [19, 29, 22]);
      for (let j = 0; j < 3; j++) c.set(x + 2, 33 - j, AMBER);
      c.set(x + 2, 9, on && (f + k * 5) % 9 < 5 ? (k % 3 === 0 ? CYAN : NEON) : METAL_D);
    }
    c.rect(0, 0, 60, 4, METAL_D); c.hline(0, 59, 0, METAL_L);
    for (let i = 4; i < 56; i += 6) c.set(i, 38, on && (Math.trunc(f / 2) + i) % 7 < 4 ? NEON : METAL_D);
    if (!on) c.set(56, 38, Math.trunc(f / 8) % 2 === 0 ? DEAD : METAL_D);
  },
  antenna(c, on, f) {
    for (let y = 26; y < 72; y++) {
      const half = 2 + Math.trunc((y - 26) / 6);
      c.set(20 - half, y, METAL_L); c.set(20 + half, y, METAL_D);
      if ((y - 26) % 6 === 0) c.hline(20 - half, 20 + half, y, METAL);
      if ((y - 26) % 6 === 3) { c.set(20 - half / 2, y, METAL); c.set(20 + half / 2, y, METAL); }
    }
    c.rect(8, 72, 25, 4, METAL_D);
    for (let j = 0; j < 14; j++) {
      const half = Math.round(Math.sqrt(Math.max(0, 196 - (j - 13) * (j - 13))) * 1.2);
      c.hline(20 - half, 20 + half, 8 + j, j > 10 ? METAL_D : j % 3 === 0 ? METAL_L : METAL);
    }
    c.vline(20, 2, 14, METAL_L); c.rect(19, 1, 3, 2, on ? NEON : METAL_D);
    if (on) {
      for (let k = 0; k < 3; k++) {
        const r = 3 + ((Math.trunc(f / 2) + k * 5) % 15);
        for (let a = 0; a < 16; a++) {
          const angle = -Math.PI / 2 + (a - 8) * 0.09, y = 2 + Math.round(Math.sin(angle) * r * 0.6);
          if (y >= 0) c.set(20 + Math.round(Math.cos(angle) * r), y, r > 12 ? NEON_D : NEON);
        }
      }
    }
    c.set(20, 26, Math.trunc(f / 10) % 2 === 0 ? [59, 170, 88] : METAL_D);
  },
  cpu(c, on, f) {
    c.rect(6, 66, 80, 16, METAL_D); c.rect(10, 62, 72, 5, METAL); c.hline(10, 81, 62, METAL_L);
    c.rect(16, 8, 60, 54, on ? [17, 25, 20] : [21, 32, 25]);
    for (let k = 0; k < 10; k++) {
      c.rect(19 + k * 6, 4, 2, 4, AMBER); c.rect(19 + k * 6, 62, 2, 2, AMBER);
      const y = 11 + k * 5;
      if (y < 60) { c.rect(12, y, 4, 2, AMBER); c.rect(76, y, 4, 2, AMBER); }
    }
    c.rect(30, 20, 32, 30, on ? NEON_D : [30, 45, 35]);
    if (on) {
      c.rect(32, 22, 28, 26, [50, 151, 75]);
      for (let k = 0; k < 6; k++) c.hline(33, 58, 24 + k * 4, (Math.trunc(f / 3) + k) % 4 === 0 ? [117, 255, 176] : NEON);
      c.rect(42, 31, 8, 8, [123, 255, 184]);
    } else { c.rect(32, 22, 28, 26, [30, 106, 45]); c.line(34, 24, 56, 46, [24, 36, 28]); c.set(46, 35, Math.trunc(f / 12) % 2 === 0 ? DEAD : [30, 106, 45]); }
    const lc = on ? [107, 255, 160] : [40, 128, 60];
    c.rect(20, 54, 3, 4, lc); c.rect(26, 54, 3, 4, lc); c.rect(32, 54, 3, 4, lc); c.rect(38, 54, 4, 1, lc); c.rect(39, 54, 1, 4, lc);
    c.hline(16, 75, 8, on ? [34, 114, 51] : [33, 50, 39]);
  },
  bug(c, on, f) {
    c.rect(3, 2, 6, 6, [13, 20, 16]); c.rect(4, 1, 4, 1, NEON); c.hline(3, 8, 5, NEON); c.set(5, 6, NEON_D); c.set(6, 7, NEON_D);
    c.set(4, 3, [117, 255, 176]); c.set(7, 3, [117, 255, 176]);
    const leg = f % 2;
    for (let k = 0; k < 3; k++) { c.set(1 + leg, 3 + k * 2, NEON_D); c.set(10 - leg, 3 + k * 2, NEON_D); c.set(2, 3 + k * 2 + (k + leg) % 2, NEON_D); c.set(9, 3 + k * 2 + (k + leg + 1) % 2, NEON_D); }
    c.set(4, 0, NEON); c.set(7, 0, NEON);
    if (f % 3 === 0) { c.set(0, 1, NEON); c.set(11, 8, [121, 255, 181]); }
  },
  server(c, on, f) {
    panel(c, 1, 0, 20, 40);
    for (let k = 0; k < 6; k++) {
      const y = 3 + k * 6;
      c.rect(3, y, 16, 4, METAL_D);
      for (let i = 0; i < 4; i++) c.set(5 + i * 3, y + 1, on && (f + k * 3 + i * 5) % 11 < 6 ? (i === 0 ? AMBER : NEON) : METAL_D);
      c.hline(4, 17, y + 3, BLACK);
    }
  },
  vault(c, on, f, beaten) {
    const steel = [40, 46, 56], dark = [20, 24, 30];
    c.rect(0, 4, 30, 30, steel); c.rect(2, 0, 26, 6, steel); c.rect(5, 8, 20, 24, dark);
    for (let y = 10; y < 30; y += 4) c.hline(6, 23, y, steel);
    c.rect(13, 16, 4, 6, on && f % 2 === 0 ? [80, 255, 160] : [30, 60, 40]);
    if (!beaten) for (let k = 0; k < 5; k++) c.set(3 + k * 6, 2, [220, 60, 60]);
  },
};
const PERIOD = { terminal: 120, core: 12, memory: 63, antenna: 30, cpu: 24, bug: 6, server: 11, vault: 2 };

const picture = (kind, on, frame, extra = false) => {
  const f = frame % PERIOD[kind];
  return kept(`circ:${kind}:${on}:${f}:${extra}`, () => {
    const c = new Canvas(...SIZE[kind]);
    DRAW[kind](c, on, f, extra);
    return c.done(true);
  });
};

// ---- the ground ----

const SAND = [[[9, 10, 12], [12, 13, 16]], [[14, 18, 15], [17, 21, 18]], [[8, 14, 11], [11, 18, 14]], [[12, 16, 12], [15, 20, 15]], [[10, 24, 16], [13, 30, 20]]]
  .map(pair => pair.map(c => `rgb(${c.join()})`));
const zones = new Map(); // what a cell of plain land looks like, worked out once
function plain(x, y) {
  const key = y * C.CX + x;
  let v = zones.get(key);
  if (v !== undefined) return v;
  if (zones.size > 60000) zones.clear();
  if (C.beachCell(x, y)) v = { beach: C.hash(x, y, 7) % 7 === 0 ? 'rgb(40,120,70)' : 'rgb(12,20,15)' };
  else if (C.lakeCell(x, y)) v = { lake: true, edge: !C.lakeCell(x, y - 1) };
  else {
    const z = C.zoneCell(x, y);
    let colour = SAND[z][(x + y) & 1];
    if (z === 2 && C.hash(x, y, 3) % 23 === 0) colour = 'rgb(40,140,80)';
    if (z === 4 && (x % 12 === 0 || y % 9 === 0) && C.hash(Math.trunc(x / 12), Math.trunc(y / 9), 5) % 3 === 0) colour = 'rgb(30,70,44)';
    if (z === 1 && C.hash(x, y, 9) % 31 === 0) colour = 'rgb(30,90,56)';
    if (z === 3 && C.hash(x, y, 11) % 19 === 0) colour = C.hash(x, y, 12) % 2 === 0 ? 'rgb(36,110,64)' : 'rgb(6,10,8)';
    v = { colour };
  }
  zones.set(key, v);
  return v;
}

const traceLit = (ws, id) => (id === 1 ? ws.coreOn : id === 2 ? ws.memOn : id === 3 ? ws.antOn : ws.rebooted);

function ground(g, ws, cx, cy, clock) {
  const traces = C.traceMap(), haze = C.hazeAt(clock);
  pixels(g, C.CELL, cx, cy, (x, j) => {
    const y = ws.flip ? C.CY - 1 - j : j;
    if (x < 0 || y < 0 || x >= C.CX || y >= C.CY) return 'rgb(5,6,7)';
    if (C.seaCell(x, y)) {
      if (C.hash(x, y, Math.trunc(clock / 6)) % 61 === 0) return 'rgb(160,255,200)';
      const t = 0.5 * (0.5 + 0.5 * Math.sin(clock * 0.04 + x * 0.9 + y * 0.6)) + 0.5 * C.noise(x / 6 + clock / 150, y / 6 + clock / 230, 41);
      return `rgb(${10 + 30 * t | 0},${40 + 160 * t | 0},${24 + 86 * t | 0})`;
    }
    const i = y * C.CX + x, id = traces.id[i];
    if (id !== 0) {
      const lit = traceLit(ws, id) || (id === 9 && ws.rebooted);
      const via = C.hash(x, y, 5) % 37 === 0;
      const pulse = lit && ((traces.ord[i] - Math.trunc(clock / 2)) % 40 + 40) % 40 < 3;
      return via ? (lit ? 'rgb(200,255,220)' : 'rgb(60,70,60)') : pulse ? 'rgb(220,255,230)' : lit ? (id === 9 ? 'rgb(40,210,110)' : 'rgb(60,255,140)') : (id === 9 ? 'rgb(24,30,28)' : 'rgb(30,52,40)');
    }
    const v = plain(x, y);
    if (v.lake) return v.edge ? 'rgb(90,230,150)' : C.hash(x, y, Math.trunc(clock / 20)) % 17 === 0 ? 'rgb(120,255,180)' : (x + y) % 2 === 0 ? 'rgb(8,40,24)' : 'rgb(10,46,28)';
    if (haze > 0 && C.hazedCell(haze, x, y)) {
      const mist = 0.4 + 0.2 * C.noise(x / 3 + clock / 60, y / 3, 53);
      return `rgb(${10 + 110 * mist | 0},${14 + 241 * mist | 0},${14 + 156 * mist | 0})`;
    }
    if (v.beach) return v.beach;
    return ws.rebooted && (x % 20 === 0 || y % 20 === 0) ? 'rgb(16,40,28)' : v.colour;
  });
}

function sparks(g, ws, cx, cy, clock) {
  // reborn somewhere else every life, the same on every screen
  for (let i = 0; i < 2500; i++) {
    const life = 200 + C.hash(i, 1, 90) % 300, born = Math.floor((clock + C.hash(i, 2, 90) % 500) / life);
    const x = C.hash(i, born, 91) % C.MW, y = C.hash(i, born, 92) % C.MH;
    const sx = x - cx, sy = y - cy;
    if (sx < -4 || sy < -4 || sx > W + 4 || sy > H + 4 || C.isSea(ws, x, y)) continue;
    const age = (clock + C.hash(i, 2, 90) % 500) % life;
    const level = Math.sin(Math.PI * Math.min(1, age / life)) * (0.45 + 0.55 * (0.5 + 0.5 * Math.sin(age * 0.03 + i)));
    if (level < 0.04) continue;
    g.color(9 + 51 * level, 10 + 245 * level, 12 + 128 * level);
    g.fill(Math.round(sx), Math.round(sy), 3, 3);
  }
}

function tiles(g, ws, cx, cy, clock, viewer) {
  const [wx, wy] = C.grid(ws), s = C.GT, x0 = Math.round(wx - cx), y0 = Math.round(wy - cy), w = 11, edge = 3, pad = 8;
  const source = ws.coreOn || ws.rod, on = C.powered(ws);
  const live = Math.trunc(clock / 6) % 2 === 0 ? 'rgb(140,255,190)' : 'rgb(60,255,140)', dead = 'rgb(30,60,40)';
  g.color(10, 12, 16); g.fill(x0 - pad, y0 - pad, C.GW * s + pad * 2, C.GH * s + pad * 2);
  g.color(70, 80, 96); g.rect(x0 - pad, y0 - pad, C.GW * s + pad * 2 - 1, C.GH * s + pad * 2 - 1);
  const my = y0 + s + s / 2, done = ws.coreOn || (on[C.GW * 2 - 1] && (ws.tiles[C.GW * 2 - 1] & 2));
  g.color(8, 12, 10); g.fill(x0 - pad - 30, my - w / 2 - 1, 30 + pad, w + 2); g.fill(x0 + C.GW * s, my - w / 2 - 1, 30 + pad, w + 2);
  g.color(source ? live : dead); g.fill(x0 - pad - 30, my - w / 2, 30 + pad, w);
  g.color(done ? live : dead); g.fill(x0 + C.GW * s, my - w / 2, 30 + pad, w);
  g.shadowed('IN', x0 - pad - 30, my - w / 2 - 10, 1, rgb(255, 230, 140));
  g.shadowed('OUT', x0 + C.GW * s + pad, my - w / 2 - 10, 1, rgb(255, 230, 140));
  const px = Math.floor((viewer.x - wx) / C.GT), py = Math.floor((viewer.y - wy) / C.GT);
  const SIDES = [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]];
  for (let i = 0; i < C.GW * C.GH; i++) {
    const tx = i % C.GW, ty = Math.trunc(i / C.GW), sx = x0 + tx * s, sy = y0 + ty * s, m = ws.tiles[i];
    const here = tx === px && ty === py && !ws.coreOn, lit = ws.coreOn || on[i];
    g.color(...(here ? [40, 52, 70] : (tx + ty) % 2 === 0 ? [26, 30, 38] : [22, 26, 32])); g.fill(sx, sy, s, s);
    g.color(...(here ? [140, 200, 255] : [44, 50, 62])); g.rect(sx, sy, s - 1, s - 1);
    const mx = sx + s / 2, mid = sy + s / 2;
    const arm = (dx, dy) => (dx === 0 ? [mx - w / 2, dy < 0 ? sy : mid - w / 2, w, s / 2 + w / 2] : [dx < 0 ? sx : mx - w / 2, mid - w / 2, s / 2 + w / 2, w]);
    for (const [dx, dy, bit] of SIDES) {
      if (!(m & bit)) continue;
      const [ax, ay, aw, ah] = arm(dx, dy);
      g.color(8, 12, 10); g.fill(ax - 1, ay - 1, aw + 2, ah + 2);
    }
    for (const [dx, dy, bit, back] of SIDES) {
      if (!(m & bit)) continue;
      g.color(lit ? live : dead); g.fill(...arm(dx, dy));
      const nx = tx + dx, ny = ty + dy;
      const joined = nx >= 0 && ny >= 0 && nx < C.GW && ny < C.GH ? (ws.tiles[ny * C.GW + nx] & back) !== 0 : ny === 1 && (nx === -1 || nx === C.GW);
      g.color(...(joined ? (lit ? [200, 255, 220] : [40, 80, 56]) : [20, 40, 28]));
      const ex = dx > 0 ? sx + s - edge : dx < 0 ? sx : mx - w / 2, ey = dy > 0 ? sy + s - edge : dy < 0 ? sy : mid - w / 2;
      if (dx === 0) g.fill(ex, ey, w, edge); else g.fill(ex, ey, edge, w);
    }
    g.color(...(lit ? [180, 255, 210] : [36, 70, 48])); g.fill(mx - w / 2 + 2, mid - w / 2 + 2, w - 4, w - 4);
  }
}

const PAD_COL = [[60, 255, 140], [200, 255, 220], [20, 150, 70], [150, 230, 60]];

function floorThings(g, ws, cx, cy, clock) {
  for (let k = 0; k < 5; k++) {
    const [x, y] = C.tpad(ws, k), sx = Math.round(x - cx), sy = Math.round(y - cy), r = 30, on = C.padOn(ws, k);
    if (sx < -60 || sy < -90 || sx > W + 60 || sy > H + 90) continue;
    apart(`jump pad ${k}`, () => {
    g.color(10, 16, 12); g.oval(sx - r - 4, sy - r / 2 - 3, r * 2 + 8, r + 6);
    g.color(...(on ? [40, 220, 120] : [24, 40, 30])); g.oval(sx - r, sy - r / 2, r * 2, r);
    g.color(...(on ? [170, 255, 200] : [36, 56, 44])); g.oval(sx - r / 2, sy - r / 4, r, r / 2);
    if (on) {
      for (let q = 0; q < 4; q++) {
        const h = (clock * 2 + q * 18) % 70;
        g.color(140, 255, 190, 160 - h * 2); g.fill(sx - r / 2 + q * r / 3, sy - h, 3, 6);
      }
    }
    });
  }
  for (let k = 0; k < 4; k++) {
    apart(`memory pad ${k}`, () => {
    const [x, y] = C.simonPad(ws, k), sx = Math.round(x - 40 - cx), sy = Math.round(y - 30 - cy), pc = PAD_COL[k], s = ws.simon;
    const lit = (s && s.litT > 0 && s.lit === k) || (ws.antOn && (Math.trunc(clock / 20) + k) % 4 === 0);
    g.color(...(s?.err > 0 ? [120, 20, 30] : lit ? pc : pc.map(v => v / 5))); g.fill(sx, sy, 80, 60);
    g.color(...pc.map(v => v / 2)); g.fill(sx, sy, 80, 3); g.fill(sx, sy + 57, 80, 3); g.fill(sx, sy, 3, 60); g.fill(sx + 77, sy, 3, 60);
    });
  }
  for (const p of ws.pickups) {
    if (p.taken) continue;
    apart(`pickup ${ws.pickups.indexOf(p)}`, () => {
    const sx = Math.round(p.x - cx), sy = Math.round(p.y - cy - Math.abs(Math.sin(clock * 0.08)) * 4);
    g.color(0, 0, 0, 120); g.oval(sx - 10, Math.round(p.y - cy) + 4, 20, 7);
    if (p.what === 'rod') {
      g.color(190, 196, 200); g.fill(sx - 2, sy - 20, 4, 22);
      g.color(255, 220, 120); g.fill(sx - 5, sy - 24, 10, 5); g.fill(sx - 4, sy - 2, 8, 3);
    } else {
      g.color(20, 60, 40); g.poly([sx, sx + 9, sx, sx - 9], [sy - 22, sy - 10, sy + 2, sy - 10]);
      g.color(150, 255, 210); g.poly([sx, sx + 6, sx, sx - 6], [sy - 18, sy - 10, sy - 2, sy - 10]);
    }
    });
  }
}

function snake(g, k, cx, cy, clock) {
  for (let i = k.body.length - 1; i >= 0; i--) {
    const sx = Math.round(k.body[i][0] - cx), sy = Math.round(k.body[i][1] - cy), s = i === 0 ? 18 : 15 - Math.trunc(i / 3);
    if (sx < -20 || sy < -20 || sx > W + 20 || sy > H + 20) continue;
    const h = Math.trunc(s / 2);
    g.color(0, 0, 0, 70); g.fill(sx - h, sy + h, s, Math.max(2, s / 3));
    g.color(60, 255, 140); g.fill(sx - h - 1, sy - h - 1, s + 2, s + 2);
    g.color(10, 16, 12); g.fill(sx - h, sy - h, s, s);
    g.color(...((i + Math.trunc(clock / 3)) % 4 === 0 ? [200, 255, 220] : i % 2 === 0 ? [60, 255, 140] : [30, 150, 80]));
    g.fill(sx - Math.trunc(s / 6), sy - Math.trunc(s / 6), Math.max(2, s / 3), Math.max(2, s / 3));
    if (i === 0) {
      g.color(160, 255, 190); g.fill(sx - s / 4, sy - s / 4, 3, 3); g.fill(sx + s / 8, sy - s / 4, 3, 3);
      if (clock % 6 < 2) { g.color(160, 240, 255); g.fill(sx + Math.cos(clock) * s, sy - s, 3, 3); }
    }
  }
}

export function paintCircuit(g, ws, cx, cy, clock, viewer) {
  ground(g, ws, cx, cy, clock);
  // the landing pad
  const px = Math.round(C.PAD.x - 20 - cx), py = Math.round(ws.home.y - (ws.flip ? -20 : 20) - 20 - cy);
  g.color(12, 34, 30); g.fill(px, py, 40, 40);
  g.color(20, 110, 60); g.fill(px, py, 40, 2); g.fill(px, py + 38, 40, 2);
  // the sea reaching for whoever is looking
  if (viewer.zapCharge > 0 && viewer.zapFrom) {
    const fx = viewer.zapFrom[0] - cx, fy = viewer.zapFrom[1] - cy, tx = viewer.x - cx, ty = viewer.y - cy;
    g.color(...(Math.trunc(clock / 3) % 2 === 0 ? [40, 200, 110] : [120, 255, 170]));
    for (let k = 0; k < 10; k++) {
      const jitter = n => (C.hash(n, Math.trunc(clock / 3), 71) % 21) - 10;
      const ax = fx + (tx - fx) * k / 10 + jitter(k), ay = fy + (ty - fy) * k / 10 + jitter(k);
      const bx = fx + (tx - fx) * (k + 1) / 10 + jitter(k + 1), by = fy + (ty - fy) * (k + 1) / 10 + jitter(k + 1);
      g.line(ax, ay, bx, by); g.line(ax + 1, ay, bx + 1, by);
    }
  }
  sparks(g, ws, cx, cy, clock);
  tiles(g, ws, cx, cy, clock, viewer);
  floorThings(g, ws, cx, cy, clock);

  const standing = [];
  let named = null;
  const add = (image, x, y, drop = 4) => {
    const sx = x - cx - image.width / 2, sy = y + drop - cy - image.height;
    const id = named ?? `circuit ${x},${y}`;
    if (sx < W && sy < H && sx + image.width > 0 && sy + image.height > 0) standing.push([y, () => apart(id, () => g.ctx.drawImage(image, Math.round(sx), Math.round(sy)))]);
  };
  const f = Math.trunc(clock / 3);
  add(picture('terminal', true, f), ...C.at(ws, C.PLACE.term));
  add(picture('core', ws.coreOn, f), ...C.at(ws, C.PLACE.core), 6);
  add(picture('memory', ws.memOn, f), ...C.at(ws, C.PLACE.mem), 6);
  add(picture('antenna', ws.antOn, f), ...C.at(ws, C.PLACE.ant), 6);
  add(picture('cpu', ws.rebooted, f), ...C.at(ws, C.PLACE.cpu), 6);
  add(picture('vault', ws.rebooted, Math.trunc(clock / 20), ws.bugBeaten), ...C.at(ws, C.PLACE.vault), 6);
  for (const [x, y] of C.SERVERS) add(picture('server', ws.rebooted, Math.trunc(clock / 4)), x, C.Y(ws, y));
  ws.bugs.forEach((b, i) => { if (!b.dead) { named = `bug ${i}`; add(picture('bug', false, Math.trunc(b.t / 5) % 6), b.x, b.y, 8); named = null; } });
  ws.snakes.forEach((k, i) => standing.push([k.y, () => apart(`snake ${i}`, () => snake(g, k, cx, cy, clock))]));
  standing.sort((a, b) => a[0] - b[0]).forEach(s => s[1]());

  for (let k = 0; k < C.MOTHS.length; k++) { // static moths
    const [x, y, ph] = C.moth(ws, k, clock), sx = Math.round(x - cx), sy = Math.round(y - 14 - cy);
    if (sx < -10 || sy < -10 || sx > W + 10 || sy > H + 10) continue;
    apart(`moth ${k}`, () => {
    const up = Math.sin(ph * 9) > 0;
    g.color(12, 20, 14, 220); g.fill(sx - 10, sy + (up ? -6 : 0), 8, 6); g.fill(sx + 3, sy + (up ? -6 : 0), 8, 6);
    g.color(60, 255, 140, 200); g.fill(sx - 8, sy + (up ? -4 : 2), 2, 2); g.fill(sx + 7, sy + (up ? -4 : 2), 2, 2);
    g.color(...((clock + Math.trunc(ph * 10)) % 8 < 2 ? [200, 255, 220] : [40, 200, 110])); g.fill(sx - 3, sy - 3, 6, 8);
    });
  }
}

export function shadeCircuit(g, ws, x, y, clock, player) {
  if (player.hitCool > 38) { g.color(160, 255, 200, 90); g.fill(0, 0, W, H); }
  const big = (text, colour) => g.shadowed(text, W / 2 - textWidth(text, 2) / 2, 40, 2, colour);
  if (ws.boot > 0) {
    if (Math.trunc(ws.boot / 4) % 2 === 0) { g.color(80, 255, 160, Math.min(160, ws.boot) / 4); g.fill(0, 0, W, H); }
    big(`BOOTING ROOT  ${Math.min(100, Math.trunc(ws.boot / 2))}%`, rgb(140, 255, 190));
  } else if (ws.simon && ws.simon.who === player.id) {
    if (ws.simon.in < 0) big('WATCH', rgb(140, 240, 255));
    else big(`REPEAT  ${ws.simon.in}/${C.SIMON_LEN[ws.simon.round]}`, rgb(140, 255, 190));
  }
  const to = C.circuitra.next(ws);
  if (!to) return;
  const dx = to[0] - player.x, dy = to[1] - player.y;
  if (Math.hypot(dx, dy) < 300) return;
  const a = Math.atan2(dy, dx), ax = W / 2 + Math.cos(a) * 270, ay = H / 2 + Math.sin(a) * 170;
  g.color(140, 255, 190, 230);
  g.poly([ax + Math.cos(a) * 11, ax + Math.cos(a + 2.5) * 8, ax + Math.cos(a - 2.5) * 8], [ay + Math.sin(a) * 11, ay + Math.sin(a + 2.5) * 8, ay + Math.sin(a - 2.5) * 8]);
  g.shadowed(to[2], ax - textWidth(to[2]) / 2, ay + 12, 1, rgb(200, 255, 220));
}
