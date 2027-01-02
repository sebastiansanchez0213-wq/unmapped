// GRAFTS, SCRAP ARMOR, BLOOD RUSH and the MINI VEINSTRIDER (sim/movesnew.js), and what BLINK and the rush do to the
// screen. Square pixels, 3 to a side, each thing edged in a darker shade of itself.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { GROUND, AIR, X0, Y0, sn, bk, blob, hash } from './movesnewart.js';
import { spr } from './movesnewart2.js';
import { veinSlice } from './coronaart.js';

const P = 3, { sin, cos, min, max, abs, round, PI, pow } = Math;

const put = (ctx, c, x, y) => ctx.drawImage(c, sn(x) - X0 - round(c.width / (2 * P)) * P, sn(y) - Y0 - round(c.height / (2 * P)) * P);

// ---- GRAFTS: lumps of skin, stuck down by strings of themselves ----
const SKIN = { O: '#8a4a4c', L: '#ffdccb', M: '#eea78f', S: '#c97866', D: '#a85a54', W: '#fff2ea' };
const SIT = '.........OOOOO......../......OOOLLLLMOOO...../....OOLLLLMMMMMMMOO.../...OLLWWLMMMMDMMMMMO../..OLWWLMMMMMDMMMLLMMO./..OLLLMMMMMMDMMLWLMMSO/.OLLMMMDDMMMMMMLLMMMSO/.OLMMMMMMDDMMMMMMMMSSO/OMMMSMMMMMMMMMDDMMMSSO/OMMMMMMMMMMMMDMMMMMSSO/OSMMMMMMMDMMMMMMMSSSSO/OSSMMMDDDMMMMMMSSSSSO./.OSSSSMMMMMSSSSSSSSOO./..OOSSSSSSSSSSSSSOO.../.OSSOOOOOOOOOOOOOSSO../OSO...OSSO.....OSO.OSO';
const FLAT = '.........OOOOOOO......../.....OOOOLLLLMMMOOOO..../...OOLWWLMMMDMMMMMMMOO../..OLLWLMMMMDMMMMLLMMMSO./.OLLMMMDDMMMMMMLWLMMMSSO/OMMMMMMMMDDMMMMMLMMMMSSO/OMSMMMMMMMMMMDDMMMMSSSSO/OSSSMMMDDMMMMMMMMSSSSSSO/.OOSSSSSSSSSSSSSSSSSSOO./OSSOOOOOOOOOOOOOOOOOOSSO/OOO..................OOO';
const CLING = '......OOOOO...../...OOOLLLMMOO.../..OLWWLMMMMMMO../.OLWLMMMDMMLMSO./.OLLMMDDMMLLMSO./OMMMMMMMMMMMMSSO/OSMMDMMMMDDMSSSO/.OSSMMMMMMSSSSO./..OOSSSSSSSSOO../..OSOOOOOOOOSO../..OO........OO..';
const skin = (name, rows) => spr('graft:' + name, rows, SKIN);
function lump(ctx, f, clock) {
  const x = f.x, y = f.y + 14 - (f.z ?? 0), left = f.life - f.t;
  if (left < 60 && left % 10 < 4) return; // (about to go)
  if (f.s === 'on') return void put(ctx, skin('cling', CLING), x, y - 22 + sin((clock + f.n) * 0.3) * 2);
  if (f.s !== 'fly') for (let i = 0; i < 7; i++) { // the strings it holds the ground with
    const a = i * 0.9 + f.n, r = 34 + hash(i, 1, f.n) * 14;
    for (let s = 14; s < r; s += P) bk(ctx, x + cos(a) * s, y + 12 + sin(a) * s * 0.4, P, P, s > r - 5 ? SKIN.O : SKIN.D);
  }
  const squash = f.gulp > 0 || (f.s === 'sit' && sin((clock + f.n * 13) * 0.08) > 0.6);
  put(ctx, squash ? skin('flat', FLAT) : skin('sit', SIT), x, y - (squash ? 1 : 3));
}
GROUND.graft = (ctx, f, state, clock) => { if (f.s !== 'on') lump(ctx, f, clock); };
AIR.graft = (ctx, f, state, clock) => { if (f.s === 'on') lump(ctx, f, clock); };
/** It gives itself to you: skin going every way, and little crosses going up. */
AIR.splat = (ctx, f) => {
  const u = f.t / f.life;
  for (let i = 0; i < 12; i++) { const a = i * 0.52, d = 8 + u * 34; if (u < 0.7) blob(ctx, f.x + cos(a) * d, f.y + sin(a) * d * 0.7, u < 0.35 ? 2 : 1, [SKIN.L, SKIN.M, SKIN.S, SKIN.O]); }
  for (let i = 0; i < 4; i++) { const x = f.x - 24 + i * 16, y = f.y - 10 - u * 40 - (i % 2) * 10; bk(ctx, x, y, 15, 9, '#2c6a48'); bk(ctx, x, y, 9, 15, '#2c6a48'); bk(ctx, x, y, 9, 3, '#bfffd2'); bk(ctx, x, y, 3, 9, '#bfffd2'); }
};

// ---- SCRAP ARMOR: six plates, each riveted and a little rusty ----
const IRON = { O: '#2a3040', L: '#e8f2fc', M: '#8ba3bf', D: '#52647e', R: '#c0703c', W: '#ffffff' };
const PLATE = {
  chest: '.OOOOOOO./OLLLLLMMO/OLWMMMMDO/OMMRRMMDO/OMMRMMWDO/ODWMMMMDO/.ODDDDDO./..OOOOO..',
  left: '..OOO/.OLLO/OLWMO/OMRDO/ODDO./.OO..', right: 'OOO../OLLO./OMWLO/ODRMO/.ODDO/..OO.',
  helm: '..OOOOO../.OLLLLMO./OLWMRMMDO/ODDDDDDDO/OOOOOOOOO', shin: 'OOOO/OLMO/OWRO/ODDO/OOOO',
};
const WORN = [['chest', 0, 2], ['left', -18, -8], ['right', 18, -8], ['helm', 0, -32], ['shin', -9, 20], ['shin', 9, 20]];
const plate = k => spr('scrap:' + k, PLATE[k], IRON);
AIR.scrap = (ctx, f, state) => {
  const p = state.players[f.who];
  if (!p) return;
  const come = max(0, 14 - f.t) * 7;
  WORN.slice(0, max(0, f.plates)).forEach(([k, dx, dy], i) => {
    const a = atanOf(dx, dy, i), shake = f.clank > 6 ? (f.clank % 2 ? P : -P) : 0;
    put(ctx, plate(k), p.x + dx + cos(a) * come + shake, p.y + dy - (p.floatY ?? 0) + sin(a) * come);
  });
  if (f.clank > 0) { const x = p.x + cos(f.from) * 30, y = p.y - 6 + sin(f.from) * 30; for (const [dx, dy] of [[0, 0], [9, -6], [-6, 9], [9, 9]]) bk(ctx, x + dx, y + dy, 6, 6, '#fff6c0'); }
};
const atanOf = (dx, dy, i) => (dx || dy ? Math.atan2(dy, dx) : i);
/** All at once, off they go. */
AIR.shrapnel = (ctx, f) => {
  const names = ['chest', 'left', 'right', 'helm', 'shin', 'shin'];
  for (let i = 0; i < f.n0 * 2; i++) {
    const a = i * 2 * PI / (f.n0 * 2) + hash(i, 2, f.n) * 0.4, d = 20 + f.t * (6 + hash(i, 3, f.n) * 3), x = f.x + cos(a) * d, y = f.y + sin(a) * d * 0.8;
    if ((f.t >> 2) % 2) put(ctx, plate(names[i % 6]), x, y); else bk(ctx, x, y, 12, 9, IRON.M);
    bk(ctx, x - cos(a) * 16, y - sin(a) * 13, 6, 6, IRON.D);
  }
};

// ---- BLOOD RUSH: bubbles of blood round what you have hit ----
/** A nearly square bubble about (x, y): see-through, with a dark skin and one bright corner. */
function bubble(ctx, x, y, r, wob) {
  const rx = r + sin(wob) * 2, ry = r - sin(wob) * 2, X = sn(x) - X0, Y = sn(y) - Y0;
  for (let j = -sn(ry); j <= sn(ry); j += P) {
    const w = sn(rx * pow(max(0, 1 - pow(abs(j) / (ry + 1), 3)), 1 / 3)), edge = abs(j) > ry - P * 1.5;
    ctx.fillStyle = edge ? 'rgba(140,14,46,0.95)' : 'rgba(224,36,62,0.34)';
    ctx.fillRect(X - w, Y + j, w * 2, P);
    ctx.fillStyle = 'rgba(140,14,46,0.95)';
    ctx.fillRect(X - w - P, Y + j, P * 2, P); ctx.fillRect(X + w - P, Y + j, P * 2, P);
  }
  ctx.fillStyle = 'rgba(255,190,200,0.95)';
  ctx.fillRect(X - sn(rx * 0.6), Y - sn(ry * 0.68), P * 3, P); ctx.fillRect(X - sn(rx * 0.68), Y - sn(ry * 0.52), P, P * 3);
}
const HEART = '.OO.OO./OLLORRO/OLRRRRO/ORRRRDO/.ORRDO./..ODO../...O...';
AIR.rush = (ctx, f, state, clock) => {
  const p = state.players[f.who];
  for (const h of f.held) if (h.now) bubble(ctx, h.now[0], h.now[1] - 14, max(24, h.r + 14) * min(1, (f.t - h.at) / 10 + 0.4), (clock + h.at) * 0.16);
  if (p) { const beat = (f.t % 30) < 5 ? 3 : 0; put(ctx, spr('rush:heart', HEART, { O: '#6c0c26', L: '#ffb0ba', R: '#eb3a4a', D: '#a4162e' }), p.x, p.y - 58 - beat - (p.floatY ?? 0)); }
};
AIR.bloodpop = (ctx, f) => {
  const u = f.t / f.life, y = f.y + (f.fall ?? 0) * min(1, f.t / 6);
  for (let i = 0; i < 16; i++) { const a = i * 0.39 + hash(i, 4, f.n), d = (f.r + 10) + u * 44; if (u < 0.6) blob(ctx, f.x + cos(a) * d, f.y + sin(a) * d * 0.8 + u * u * 40, hash(i, 5, f.n) > 0.6 ? 2 : 1, ['#ff8c98', '#d8243e', '#9c1030', '#5c0a1e']); }
  if (f.t >= 6) for (let i = 0; i < 10; i++) { const s = i < 5 ? -1 : 1, d = 10 + (i % 5) * 9 + u * 30; bk(ctx, f.x + s * d, y + 30 - sin(min(1, (f.t - 6) / 20) * PI) * (6 + (i % 5) * 2), 9, 6, `rgba(150,16,44,${1 - u})`); }
};

// ---- MINI VEINSTRIDER: the big ones' own picture, just a short one, small enough to sit on ----
const turned = (ctx, c, x, y, a) => { if (!c) return; ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.imageSmoothingEnabled = false; ctx.drawImage(c, -c.width / 2, -c.height / 2); ctx.restore(); };
GROUND.strider = (ctx, f, state, clock) => {
  const p = state.players[f.who];
  if (!p) return;
  const ux = cos(f.a), uy = sin(f.a), down = 16, up = p.lift ?? 0, grow = min(1, f.t / 12), far = 30 + abs(uy) * 16;
  const line = [[f.x + ux * far, f.y + down + uy * far * 0.8], [f.x, f.y + down], ...f.trail.map(([x, y]) => [x, y + down])];
  const at = [];
  for (let i = 1, gone = 0, want = 28; i < line.length && at.length < 6; i++) {
    const [ax, ay] = line[i - 1], [bx, by] = line[i], d = Math.hypot(ax - bx, ay - by);
    while (d && want <= gone + d && at.length < 6) { const k = (want - gone) / d; at.push([ax + (bx - ax) * k, ay + (by - ay) * k, Math.atan2(ay - by, ax - bx)]); want += 28; }
    gone += d;
  }
  for (let i = at.length - 1; i >= 0; i--) { // tail first, so each lies on the one before
    const [x, y, a] = at[i], last = i === at.length - 1;
    turned(ctx, veinSlice(last ? 29 : i + 1), sn(x) - X0, sn(y - up) - Y0, a + PI);
  }
  const bite = f.t - (f.chomp ?? -99) < 10 ? 6 : 0, [hx, hy] = line[0];
  if (grow > 0.4) turned(ctx, veinSlice(0), sn(hx + ux * bite) - X0, sn(hy + uy * bite - up) - Y0, f.a + PI);
};

/** What your own powers do to the whole of your screen: BLINK shuts your eyes, BLOOD RUSH beats red round the edges. */
export function screen(ctx, all, me) {
  if (!me) return;
  for (const f of all) {
    if (f.who !== me.id) continue;
    if (f.kind === 'rush') {
      const s = f.t % 30, beat = s < 6 ? 1 - s / 6 : s >= 9 && s < 14 ? 0.6 * (1 - (s - 9) / 5) : 0, a = 0.17 + beat * 0.34;
      for (let k = 0; k < 7; k++) {
        const d = k * 21;
        ctx.fillStyle = `rgba(190,8,30,${a * (1 - k / 7)})`;
        ctx.fillRect(d, d, W - 2 * d, 21); ctx.fillRect(d, H - d - 21, W - 2 * d, 21); ctx.fillRect(d, d + 21, 21, H - 2 * d - 42); ctx.fillRect(W - d - 21, d + 21, 21, H - 2 * d - 42);
      }
    } else if (f.kind === 'blink') {
      // two lids snap shut, and open again a little slower
      const shut = f.t < 6 ? f.t / 6 : f.t < 10 ? 1 : max(0, 1 - (f.t - 10) / (f.life - 10)), lid = sn(shut * shut * (3 - 2 * shut) * (H / 2 + 48));
      ctx.fillStyle = `rgba(0,0,0,${shut * 0.6})`;
      ctx.fillRect(-W, -H, W * 3, H * 3);
      const core = lid - 48; // (solid that far in from top and bottom, then soft in two steps)
      for (const [from, to, a] of [[-H, core, 1], [core, core + 24, 0.66], [core + 24, core + 48, 0.33]]) {
        ctx.fillStyle = `rgba(0,0,0,${a})`;
        if (to > from) { ctx.fillRect(-W, from, W * 3, to - from); ctx.fillRect(-W, H - to, W * 3, to - from); }
      }
    }
  }
}
