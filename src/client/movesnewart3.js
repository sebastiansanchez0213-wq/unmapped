// GRAFTS, SCRAP ARMOR, BLOOD RUSH and the MINI VEINSTRIDER (sim/movesnew.js), and what BLINK and the rush do to the
// screen. Square pixels, 3 to a side, each thing edged in a darker shade of itself.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { GROUND, AIR, X0, Y0, sn, bk, blob, hash, path } from './movesnewart.js';
import { spr } from './movesnewart2.js';
import { veinSlice } from './coronaart.js';
import { drawCrewMember } from './outfitart.js';

const P = 3, { sin, cos, min, max, abs, round, PI, pow, hypot, atan2 } = Math;

const put = (ctx, c, x, y) => ctx.drawImage(c, sn(x) - X0 - round(c.width / (2 * P)) * P, sn(y) - Y0 - round(c.height / (2 * P)) * P);

// ---- SKY WALK: a storm cloud to stand on, and the lightning it throws ----
const STORM = { O: '#39425f', D: '#56659a', M: '#8797c2', L: '#b7c6e6', W: '#eaf2ff' };
const HOT = { O: '#33290f', D: '#4c4a72', M: '#77799e', L: '#b9b49c', W: '#fff1a8' }; // (just after it has thrown)
const CLOUD = '..........OOOO................../........OOWWWWOO......OOOOO...../.......OWWLLLLLLO...OOWWWWLOO.../....OOOOWLLLLLLLLOOOWWLLLLLLO.../..OOWWWOLLLLLLLLLLWLLLLLLLLMMOO./.OWWWLLLLLLLLLLLLLLLLLLLLLMMMMO./OWWLLLLLLLLLMMLLLLLLLLMMMMMMMMMO/OLLLLLMMLLMMMMMMLLLMMMMMMMMDDMMO/OMMMMMMMMMMMMMMMMMMMMMMDDDDDDDDO/.OMMDDMMMMMDDDMMMMDDMMDDDDDDDDO./..OODDDDDDDDDDDDDDDDDDDDDDDDOO../....OOODDOOOOODDDDOOOODDDOOO..../.......OO.....OOOO....OOO.......';
/** The cloud under your feet, on the screen at (x, y). since: how long ago it last threw lightning. */
export function stormCloud(ctx, x, y, clock, since) {
  const hot = since < 12, pic = spr(hot ? 'storm:hot' : 'storm', CLOUD, hot ? HOT : STORM);
  const X = sn(x - 48) + (since < 6 ? (since % 2 ? P : -P) : 0), Y = sn(y - 12 + sin(clock * 0.09) * 3);
  for (let i = 0; i < 7; i++) { const u = (clock * 2 + i * 23) % 60 / 60; ctx.fillStyle = `rgba(160,190,255,${(1 - u) * 0.85})`; ctx.fillRect(X + 12 + i * 12 + (i % 2) * P, sn(Y + 36 + u * 30), P, 6); } // rain
  ctx.drawImage(pic, X, Y);
  if (since < 14 || clock % 46 < 5) for (let k = 0; k < (since < 14 ? 3 : 1); k++) { // sparks in its belly
    const sx = X + sn(12 + hash(k, 3, clock >> 2) * 66), sy = Y + sn(18 + hash(k, 5, clock >> 2) * 12);
    ctx.fillStyle = '#fff6a0';
    for (const [dx, dy] of [[3, 0], [0, 3], [3, 6], [6, 6], [3, 9]]) ctx.fillRect(sx + dx, sy + dy, P, P);
  }
}
/** A fork of lightning from a to b in the world: dark round the outside, then yellow, then white down the middle. */
function forked(ctx, ax, ay, bx, by, seed, thick) {
  const len = hypot(bx - ax, by - ay) || 1, n = max(3, round(len / 24)), nx = -(by - ay) / len, ny = (bx - ax) / len;
  const pts = [[ax, ay]], twigs = [];
  for (let i = 1; i < n; i++) { const o = (hash(i, 7, seed) - 0.5) * 34; pts.push([ax + (bx - ax) * i / n + nx * o, ay + (by - ay) * i / n + ny * o]); }
  pts.push([bx, by]);
  for (let i = 1; i < pts.length - 1; i += 2) { const [x, y] = pts[i], a = atan2(by - ay, bx - ax) + (hash(i, 9, seed) > 0.5 ? 0.9 : -0.9), l = 16 + hash(i, 11, seed) * 24; twigs.push([x, y, x + cos(a) * l, y + sin(a) * l]); }
  for (const [w, col] of [[thick + 9, '#5c3c0c'], [thick + 3, '#ffd23c'], [max(3, thick - 3), '#fffbe0']]) {
    for (let i = 1; i < pts.length; i++) path(ctx, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], w, col);
    for (const [x0, y0, x1, y1] of twigs) path(ctx, x0, y0, x1, y1, max(3, w - 6), col);
  }
}
AIR.zap = (ctx, f, state) => {
  const p = state.players[f.who], t = f.t, hx = f.x, hy = f.y - 10;
  if (p && t < 12 && t % 4 !== 3) { // out of the side of the cloud that faces them, flickering
    const mx = p.x, my = p.y - (p.floatY ?? 0) + 42, d = hypot(hx - mx, hy - my) || 1;
    forked(ctx, mx + (hx - mx) / d * 36, my + (hy - my) / d * 14, hx, hy, f.n + (t >> 1), t < 6 ? 9 : 6);
    if (f.leap) forked(ctx, hx, hy, f.leap[0], f.leap[1] - 14, f.n + 7 + (t >> 1), 3);
  }
  if (t < 7) { const r = 36 - t * 4; bk(ctx, hx, hy, r * 2, 6, '#ffe04a'); bk(ctx, hx, hy, 6, r * 1.5, '#ffe04a'); bk(ctx, hx, hy, r, r * 0.7, '#fff3a0'); bk(ctx, hx, hy, r * 0.5, r * 0.4, '#ffffff'); }
  if (t < 22) for (let i = 0; i < 14; i++) { // sparks thrown out, and falling
    const a = i * 0.449 + hash(i, 13, f.n) * 0.4, v = 2.5 + hash(i, 15, f.n) * 4, x = hx + cos(a) * v * t, y = hy + sin(a) * v * t * 0.6 + t * t * 0.11, s = t < 11 ? 6 : 3;
    bk(ctx, x, y, s, s, i % 3 ? '#ffe04a' : '#ffffff');
  }
};
GROUND.zap = (ctx, f, state, clock) => { // the ground it has burnt, going cold
  const k = min(1, (1 - f.t / f.life) * 1.6);
  if (k <= 0) return;
  for (let j = -15; j <= 15; j += P) for (let i = -33; i <= 33; i += P) {
    if ((i / 33) ** 2 + (j / 15) ** 2 > 0.45 + hash(i, j, f.n) * 0.55) continue;
    const ember = hash(j, i, f.n) > 0.9 && (clock + i) % 14 < 9;
    bk(ctx, f.x + i, f.y + j, P, P, ember ? `rgba(255,170,60,${k})` : `rgba(28,18,36,${0.6 * k})`);
  }
};

// ---- GRAFTS: lumps of living skin, glossy and pored and stitched, holding the ground with strings of themselves ----
const SKIN = { O: '#662836', L: '#ffe4da', M: '#f6aea4', S: '#d67a7a', D: '#a8505a', W: '#fff8f4', T: '#4e1c2c', H: '#6e3c40' };
const SIT = '........H...H.........../.........H..H...H......./.......OOOOOOOOOH......./....OOOLLLLLLMMMOOOO..../...OLLWWLLMMMMMMTMMMOO../..OLWWLLMMMDMMTMDTLLMMO./.OLLLLMMMMMMMMMDMLWLMMSO/.OLLMMMDDMMMMTMDTMLMMSSO/OLMMMMDMMMMMMMDMMMMMMSSO/OMMMMMMMMMMTMDTMMMDMSSSO/OMMMDMMMMMMMDMMMDDMSSSSO/OSMMMMMMMTMDTMMMMMSSSSSO/OSSMMMMMMMDMMMMMSSSSSSO./.OSSSMMMMMMMMSSSSSSSSOO./..OOSSSSSSSSSSSSSSSOO.../....OOOOOOOOOOOOOOO.....';
const FLAT = '..........OOOOOOOO........../......OOOOLLLLMMMMOOOOO...../...OOLLWWLLMMMMDMMMMMMMOO.../..OLLWWLMMMMMTMMMMMLLLMMMO../.OLLMMMDDMMMTMTMMMMLWLMMSSO./OMMMMMMMMMMMMTMMMMDMMMMSSSSO/OSMMMMDDMMMMMMMMMMMMMSSSSSSO/.OSSSSSSSSSSSSSSSSSSSSSSSSO./..OOOSSSSSSSSSSSSSSSSSSOOO../.....OOOOOOOOOOOOOOOOOO.....';
const CLING = '......OOOOOO....../...OOOLLLLMMOOO.../..OLWWLMMMMMMMMO../.OLWLMMMDTMTLMSO../.OLLMMDDMMTMMLMSO./OMMMMMMMMTMTMMMSSO/OSMMDMMMMMMMDMSSSO/.OSSMMMMMMMMSSSSO./..OOSSOOSSSOOSOO../...OSO..OSO..OSO../...OO...OSO...O.../.........O........';
const skin = (name, rows) => spr('graft:' + name, rows, SKIN);
/** A string of skin from one place to another: thick where it leaves, thin as it goes, flat where it sticks. */
function goo(ctx, ax, ay, bx, by, sag, pad) {
  const n = max(4, round(hypot(bx - ax, by - ay) / 4)), dots = [];
  for (let i = 0; i <= n; i++) { const s = i / n; dots.push([ax + (bx - ax) * s, ay + (by - ay) * s + sin(s * PI) * sag, s < 0.25 ? 9 : s < 0.5 ? 6 : 3]); }
  for (const [x, y, w] of dots) bk(ctx, x, y, w + 6, w + 6, SKIN.O);
  if (pad) bk(ctx, bx, by, 18, 12, SKIN.O);
  for (const [x, y, w] of dots) { bk(ctx, x, y, w, w, SKIN.S); if (w > 3) bk(ctx, x, y - 3, w, 3, SKIN.M); }
  if (pad) { bk(ctx, bx, by, 12, 6, SKIN.S); bk(ctx, bx - 3, by - 3, 6, 3, SKIN.L); }
}
/** The goo it sits in: a splash of itself, lobed, stuck fast to the ground (four shapes). */
const puddles = [];
function puddle(k) {
  if (puddles[k]) return puddles[k];
  const rows = [];
  for (let j = -10; j <= 10; j++) {
    let row = '';
    for (let i = -24; i <= 24; i++) {
      const a = Math.atan2(j * 2.3, i), R = 16 * (1 + 0.32 * sin(3 * a + k * 1.7) + 0.2 * sin(7 * a + k * 3.1)), d = hypot(i, j * 2.3);
      row += d > R ? '.' : d > R - 1.5 ? 'O' : d > R - 4 ? 'D' : 'S';
    }
    rows.push(row);
  }
  return puddles[k] = skin('puddle' + k, rows.join('/'));
}
function lump(ctx, f, clock) {
  const t = clock + f.n * 13, left = f.life - f.t;
  if (left < 60 && left % 10 < 4) return; // (about to go)
  if (f.s === 'on') { // wrapped round what it is eating, strings right across it
    const ox = f.ox ?? 0, cx = f.x - ox * 2.4, cy = f.y - (f.oy ?? 0) - 14, gulp = f.gulp > 0 && f.gulp % 4 < 2;
    for (const [sx, sy] of [[-4, -13], [5, 12]]) goo(ctx, f.x, f.y - 14, cx + sx, cy + sy, sy * 0.7, true);
    put(ctx, skin('cling', CLING), f.x, f.y - 20 + sin(t * 0.3) * 2 + (gulp ? P : 0));
    if (gulp) for (let i = 0; i < 4; i++) bk(ctx, f.x - 15 + i * 10, f.y - 2 + (i % 2) * 9, 6, 6, '#c4243e');
    return;
  }
  const x = f.x, y = f.y + 14 - (f.z ?? 0);
  if (f.s === 'fly') { // flung, shedding drops of itself behind
    const d = hypot(f.x - f.sx, f.y - f.sy) || 1, ux = (f.x - f.sx) / d, uy = (f.y - f.sy) / d;
    for (let i = 3; i > 0; i--) if (d > i * 16) blob(ctx, x - ux * (24 + i * 14), y - 3 - uy * (24 + i * 14) + i * i * 2, i === 1 ? 3 : i === 2 ? 2 : 1, [SKIN.L, SKIN.M, SKIN.S, SKIN.O]);
    put(ctx, skin(t % 10 < 5 ? 'sit' : 'cling', t % 10 < 5 ? SIT : CLING), x, y - 3);
    return;
  }
  if (!f.hop) {
    put(ctx, puddle(f.n & 3), x, y + 17 + (sin(t * 0.05) > 0.6 ? P : 0));
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + f.n; blob(ctx, x + cos(a) * (70 + hash(i, 6, f.n) * 16), y + 18 + sin(a) * 22, 1, [SKIN.L, SKIN.M, SKIN.S, SKIN.O]); } // and drops that missed
  } else bk(ctx, f.x, f.y + 35, 48, 9, 'rgba(40,10,14,0.35)'); // (its shadow, as it hops to you)
  const flat = f.gulp > 0 || (f.hop ? f.z < 5 : sin(t * 0.08) > 0.65);
  if (flat) put(ctx, skin('flat', FLAT), x, y + 6);
  else put(ctx, skin('sit', SIT), x, y - 3);
}
GROUND.graft = (ctx, f, state, clock) => { if (f.s !== 'on') lump(ctx, f, clock); };
AIR.graft = (ctx, f, state, clock) => { if (f.s === 'on') lump(ctx, f, clock); };
/** It gives itself to you: its skin runs into you, and little crosses go up. */
AIR.splat = (ctx, f) => {
  const u = f.t / f.life;
  if (u < 0.5) for (let i = 0; i < 12; i++) { const a = i * 0.52 + u * 2, d = 6 + (1 - u * 2) * 40; blob(ctx, f.x + cos(a) * d, f.y + sin(a) * d * 0.7, i % 3 ? 1 : 2, [SKIN.L, SKIN.M, SKIN.S, SKIN.O]); }
  for (let i = 0; i < 5; i++) {
    const v = u - i * 0.08;
    if (v < 0.15) continue;
    const x = f.x - 30 + i * 15, y = f.y - 12 - v * 52 - (i % 2) * 10;
    bk(ctx, x, y, 15, 9, '#2c6a48'); bk(ctx, x, y, 9, 15, '#2c6a48'); bk(ctx, x, y, 9, 3, '#bfffd2'); bk(ctx, x, y, 3, 9, '#bfffd2');
  }
};

// ---- SCRAP ARMOR: six pieces of old iron, drawn up off the ground to you by a lodestone pull, riveted and rusty ----
const IRON = { O: '#1e2434', L: '#d2ddea', M: '#8292ac', D: '#4d5c79', R: '#d27a32', N: '#2a3248', W: '#f6faff' };
const PLATE = {
  chest: '.OOOOOOOOO./OLLLLLLLMMO/OLWWMMMMMDO/OLNMMOMMNDO/OMWMMOMMMDO/OMMMMOMMRDO/ODMRMOMMDDO/.ODNMOMNDO./..ODDODDO../...OOOOO...',
  left: '...OOOO./.OOLLMMO/OLWLMMMO/OLMMNMDO/OMRMMDDO/.OMDDOO./..OOO...', right: '.OOOO.../OMMLLOO./OMMMLWLO/ODMNMMLO/ODDMMRMO/.OODDMO./...OOO..',
  helm: '.....OO...../....OLDO..../..OOOLMOOO../.OLLLLMMMMO./OLWMNMMNMRDO/ODDDDDDDDDDO/OOOO....OOOO', knee: '.OOOO./OLLMMO/OLNMDO/OMRMDO/.ODDO./..OO..',
};
const WORN = [['chest', 0, 4], ['left', -17, -6], ['right', 17, -6], ['helm', 0, -27], ['knee', -9, 21], ['knee', 9, 21]];
const plate = k => spr('scrap:' + k, PLATE[k], IRON);
const spark = (ctx, x, y, r) => { bk(ctx, x, y, r * 2, 6, '#fff6c0'); bk(ctx, x, y, 6, r * 2, '#fff6c0'); bk(ctx, x, y, r, r, '#ffffff'); };
AIR.scrap = (ctx, f, state, clock) => {
  const p = state.players[f.who];
  if (!p) return;
  const px = p.x, py = p.y - (p.floatY ?? 0);
  WORN.slice(0, max(0, f.plates)).forEach(([k, dx, dy], i) => {
    const u = max(0, min(1, (f.t - i) / 10));
    if (u < 1) { // up off the ground where it lay, and in
      const a = i * 1.05 + 0.5, sx = px + cos(a) * 78, sy = py + 26 + sin(a) * 30, e = u * u * (3 - 2 * u);
      bk(ctx, sx, sy + 9, 27 * (1 - u), 6, 'rgba(20,16,30,0.4)');
      turned(ctx, plate(k), sn(sx + (px + dx - sx) * e) - X0, sn(sy + (py + dy - sy) * e - sin(u * PI) * 36) - Y0, (1 - e) * (i % 2 ? 4 : -4));
      return;
    }
    put(ctx, plate(k), px + dx + (f.clank > 6 ? (f.clank % 2 ? P : -P) : 0), py + dy);
    if (f.t - i < 13) spark(ctx, px + dx * 1.5, py + dy, 9); // clank: on
  });
  if (f.clank > 0 && f.plates >= 0 && f.plates < WORN.length) { // the one that took the blow, knocked off spinning
    const [k, dx, dy] = WORN[f.plates], t = 12 - f.clank;
    turned(ctx, plate(k), sn(px + dx + cos(f.from) * t * 9) - X0, sn(py + dy + sin(f.from) * t * 7 - t * 4 + t * t * 0.5) - Y0, t * 0.7);
    if (t < 6) spark(ctx, px + cos(f.from) * 28, py - 6 + sin(f.from) * 28, 21 - t * 3);
  }
  const hum = (clock + f.n * 7) % 48;
  if (f.t > 16 && hum < 12) for (let i = 0; i < 7; i++) { const a = hum * 0.5 + i * 0.2; bk(ctx, px + cos(a) * 31, py - 2 + sin(a) * 37, 3, 3, 'rgba(150,205,255,0.95)'); } // the pull that holds them
};
/** All at once, off they go. */
AIR.shrapnel = (ctx, f) => {
  const names = ['chest', 'left', 'right', 'helm', 'knee', 'knee'], n = f.n0 * 2;
  if (f.t < 10) for (let i = 0; i < 28; i++) { const a = i * PI / 14, d = 26 + f.t * 17; bk(ctx, f.x + cos(a) * d, f.y + sin(a) * d * 0.7, 9, 6, `rgba(220,236,255,${1 - f.t / 10})`); }
  for (let i = 0; i < n; i++) {
    const a = i * 2 * PI / n + hash(i, 2, f.n) * 0.4, d = 20 + f.t * (6 + hash(i, 3, f.n) * 3), x = f.x + cos(a) * d, y = f.y + sin(a) * d * 0.8;
    for (let j = 1; j < 4; j++) bk(ctx, x - cos(a) * j * 12, y - sin(a) * j * 10, 12 - j * 3, 12 - j * 3, `rgba(147,168,196,${0.75 - j * 0.18})`);
    turned(ctx, plate(names[i % 6]), sn(x) - X0, sn(y) - Y0, f.t * 0.55 + i);
  }
};

// ---- BLOOD RUSH: a bubble of blood about you, one about whatever you cut, red shapes of you left behind, veins at the edges ----
/** A nearly square bubble about (x, y): see-through, with a dark skin and one bright corner. */
function bubble(ctx, x, y, r, wob) {
  const rx = r + sin(wob) * 2, ry = r - sin(wob) * 2, X = sn(x) - X0, Y = sn(y) - Y0;
  for (let j = -sn(ry); j <= sn(ry); j += P) {
    const w = sn(rx * pow(max(0, 1 - pow(abs(j) / (ry + 1), 3)), 1 / 3)), edge = abs(j) > ry - P * 1.5;
    ctx.fillStyle = edge ? 'rgba(140,14,46,0.95)' : 'rgba(224,36,62,0.3)';
    ctx.fillRect(X - w, Y + j, w * 2, P);
    ctx.fillStyle = 'rgba(140,14,46,0.95)';
    ctx.fillRect(X - w - P, Y + j, P * 2, P); ctx.fillRect(X + w - P, Y + j, P * 2, P);
  }
  ctx.fillStyle = 'rgba(255,190,200,0.95)';
  ctx.fillRect(X - sn(rx * 0.6), Y - sn(ry * 0.68), P * 3, P); ctx.fillRect(X - sn(rx * 0.68), Y - sn(ry * 0.52), P, P * 3);
  ctx.fillRect(X + sn(rx * 0.5), Y + sn(ry * 0.55), P * 2, P);
}
const HEART = '.OO.OO./OLLORRO/OLRRRRO/ORRRRDO/.ORRDO./..ODO../...O...';
const shape = Object.assign(globalThis.document?.createElement('canvas') ?? {}, { width: 120, height: 140 });
/** You, filled in solid red (redrawn each time, since you turn). */
function redShape(outfit, face) {
  const x = shape.getContext('2d');
  x.clearRect(0, 0, 120, 140);
  x.globalCompositeOperation = 'source-over';
  drawCrewMember(x, outfit, 60, 70, 60, face, false, 1);
  x.globalCompositeOperation = 'source-atop';
  x.fillStyle = 'rgba(176,8,34,0.88)';
  x.fillRect(0, 0, 120, 140);
  return shape;
}
GROUND.rush = (ctx, f, state) => { // red shapes of you, where you were a moment ago
  const p = state.players[f.who], past = p?.past;
  if (!past?.length) return;
  const pic = redShape(p.outfit, p.face);
  for (let i = 3; i > 0; i--) {
    const at = past[past.length - i * 2];
    if (!at || hypot(at[0] - p.x, at[1] - p.y) < 14) continue;
    ctx.globalAlpha = 0.8 - i * 0.18;
    ctx.drawImage(pic, round(at[0] - X0) - 60, round(at[1] - Y0 - (p.floatY ?? 0)) - 70);
  }
  ctx.globalAlpha = 1;
};
AIR.rush = (ctx, f, state, clock) => {
  const p = state.players[f.who];
  for (const h of f.held) if (h.now) bubble(ctx, h.now[0], h.now[1] - 14, max(24, h.r + 14) * min(1, (f.t - h.at) / 10 + 0.4), (clock + h.at) * 0.16);
  if (!p) return;
  if (f.shield) bubble(ctx, p.x, p.y - (p.floatY ?? 0), 39 * min(1, f.t / 8), clock * 0.13);
  const beat = (f.t % 30) < 5 ? 3 : 0;
  put(ctx, spr('rush:heart', HEART, { O: '#6c0c26', L: '#ffb0ba', R: '#eb3a4a', D: '#a4162e' }), p.x, p.y - 60 - beat - (p.floatY ?? 0));
};
GROUND.bloodpop = (ctx, f) => { // the stain it leaves
  const k = min(1, (1 - f.t / f.life) * 2), grow = min(1, f.t / 8), y = f.y + 30 + (f.fall ?? 0);
  for (let j = -18; j <= 18; j += P) for (let i = -48; i <= 48; i += P) if ((i / 48) ** 2 + (j / 18) ** 2 < (0.25 + hash(i, j, f.n) * 0.75) * grow) bk(ctx, f.x + i, y + j, P, P, `rgba(110,6,28,${0.75 * k})`);
};
AIR.bloodpop = (ctx, f) => {
  const t = f.t, u = t / 34, y = f.y + (f.fall ?? 0) * min(1, t / 6);
  if (t < 5) { const r = f.r + t * 9; for (let i = 0; i < 24; i++) bk(ctx, f.x + cos(i * PI / 12) * r, y + sin(i * PI / 12) * r, 9, 9, t < 3 ? '#ff9aa6' : '#b4102e'); }
  if (u < 0.65) for (let i = 0; i < 22; i++) { const a = i * 0.286 + hash(i, 4, f.n), d = (f.r + 8) + u * (40 + hash(i, 6, f.n) * 40); blob(ctx, f.x + cos(a) * d, y + sin(a) * d * 0.8 + u * u * 52, hash(i, 5, f.n) > 0.55 ? 2 : 1, ['#ff8c98', '#d8243e', '#9c1030', '#5c0a1e']); }
  if (t >= 6 && u < 1) for (let i = 0; i < 10; i++) { const s = i < 5 ? -1 : 1, d = 10 + (i % 5) * 9 + u * 30; bk(ctx, f.x + s * d, y + 30 - sin(min(1, (t - 6) / 20) * PI) * (6 + (i % 5) * 2), 9, 6, `rgba(150,16,44,${1 - u})`); }
};
/** Veins creeping in from the edges of the screen (drawn once, then shown as your heart beats). */
let veins = null;
function veinwork() {
  if (veins) return veins;
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d');
  let n = 0;
  const grow = (px, py, a, len, w) => {
    for (let s = 0; s < len; s += P) {
      a += (hash(++n, 17, 3) - 0.5) * 0.7;
      px += cos(a) * P; py += sin(a) * P;
      const t = 1 - s / len, wide = max(P, sn(w * t));
      x.fillStyle = '#4c0210'; x.fillRect(sn(px - wide / 2), sn(py - wide / 2), wide + P, wide + P);
      x.fillStyle = '#c01830'; x.fillRect(sn(px - wide / 2), sn(py - wide / 2), wide, wide);
      if (w > 4 && s % 24 === 21 && hash(n, 23, 5) > 0.35) grow(px, py, a + (hash(n, 29, 7) > 0.5 ? 0.85 : -0.85), len * t * 0.75, w * 0.6);
    }
  };
  for (let i = 0; i < 24; i++) {
    const side = i % 4, u = (i * 0.618 + 0.07) % 1;
    const [sx, sy, a] = side === 0 ? [u * W, -3, PI / 2] : side === 1 ? [W + 3, u * H, PI] : side === 2 ? [u * W, H + 3, -PI / 2] : [-3, u * H, 0];
    grow(sx, sy, a, 45 + hash(i, 31, 9) * 85, 10);
  }
  return veins = c;
}

// ---- MINI VEINSTRIDER: the big ones' own picture, just a short one: up out of the ground, wriggling, its pincers snapping ----
const turned = (ctx, c, x, y, a) => { if (!c) return; ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.imageSmoothingEnabled = false; ctx.drawImage(c, -c.width / 2, -c.height / 2); ctx.restore(); };
/** Its head, the two pincers swung open by `gape` (only swung: the drawing is the big ones' own). */
function head(ctx, c, x, y, a, gape) {
  if (!c) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.imageSmoothingEnabled = false;
  for (const [sy, h, side] of [[0, 11, 1], [18, 12, -1]]) {
    ctx.save(); ctx.translate(4, -6 * side); ctx.rotate(gape * side); ctx.translate(-4, 6 * side);
    ctx.drawImage(c, 0, sy, 20, h, -16, sy - 15, 20, h);
    ctx.restore();
  }
  ctx.drawImage(c, 0, 11, 20, 7, -16, -4, 20, 7);
  ctx.drawImage(c, 20, 0, c.width - 20, c.height, 4, -15, c.width - 20, c.height);
  ctx.restore();
}
/** Where its head and body lie: the head ahead of you, then up to six slices back along the way you have come. */
function lie(f) {
  const ux = cos(f.a), uy = sin(f.a), far = 30 + abs(uy) * 16, hx = f.x + ux * far, hy = f.y + 16 + uy * far * 0.8;
  const line = [[hx, hy], [f.x, f.y + 16], ...f.trail.map(([x, y]) => [x, y + 16])], at = [];
  for (let i = 1, gone = 0, want = 28; i < line.length && at.length < 6; i++) {
    const [ax, ay] = line[i - 1], [bx, by] = line[i], d = Math.hypot(ax - bx, ay - by);
    while (d && want <= gone + d && at.length < 6) { const k = (want - gone) / d; at.push([ax + (bx - ax) * k, ay + (by - ay) * k, Math.atan2(ay - by, ax - bx)]); want += 28; }
    gone += d;
  }
  return { ux, uy, hx, hy, at };
}
/** Earth thrown up where it breaks through. */
function earth(ctx, x, y, t, seed) {
  if (t < 0 || t > 17) return;
  for (let k = 0; k < 10; k++) {
    const a = hash(k, 1, seed) * PI * 2, v = 1 + hash(k, 2, seed) * 2.6, lift = (3 + hash(k, 3, seed) * 4) * t - 0.42 * t * t;
    bk(ctx, x + cos(a) * v * t, y + sin(a) * v * t * 0.4 - max(0, lift), k % 3 ? 6 : 9, 6, ['#3a1c1e', '#6a3c34', '#9a6450'][k % 3]);
  }
}
/** Is its mouth to be drawn over whatever it has hold of? (Not when it is heading away, behind you.) */
const biting = f => f.t - (f.chomp ?? -99) < 12 && sin(f.a) > -0.3;
/** The head itself, with its pincers and your reins: they swing wide and snap shut on a bite. */
function jaws(ctx, f, state, clock) {
  const p = state.players[f.who], { ux, uy, hx, hy } = lie(f), up = p.lift ?? 0, since = f.t - (f.chomp ?? -99);
  const lunge = since < 10 ? 7 : 0, mx = hx + ux * lunge, my = hy + uy * lunge - up + (1 - min(1, max(0, f.t - 1) / 8)) * 15;
  const gape = since < 4 ? since * 0.24 : since < 6 ? 0.72 - (since - 3) * 0.4 : since < 12 ? -0.08 : 0.1 + sin(clock * 0.09) * 0.08;
  if (f.t > 12) for (const s of [-1, 1]) for (const [dy, col] of [[3, '#241008'], [0, '#a8714a']]) path(ctx, p.x + ux * 9 - uy * 8 * s, p.y - (p.floatY ?? 0) - up + 4 + uy * 9 + ux * 3 * s + dy, mx + ux * 3 - uy * 9 * s, my + uy * 3 + ux * 9 * s + dy, 3, col); // the reins (under the head)
  head(ctx, veinSlice(0), sn(mx) - X0, sn(my) - Y0, f.a + PI, gape);
  if (since >= 4 && since < 9) for (let k = -2; k <= 2; k++) { const a = f.a + k * 0.5, d = 22 + (since - 4) * 4; bk(ctx, mx + cos(a) * d, my + sin(a) * d, 6, 6, '#fff3e0'); } // snap!
}
AIR.strider = (ctx, f, state, clock) => { if (state.players[f.who] && biting(f)) jaws(ctx, f, state, clock); };
GROUND.strider = (ctx, f, state, clock) => {
  const p = state.players[f.who];
  if (!p) return;
  const { hx, hy, at } = lie(f), up = p.lift ?? 0, go = p.keys?.x || p.keys?.y;
  const wriggle = at.map(([x, y, a], i) => { const w = sin(clock * 0.34 - i * 1.15) * (go ? 5 : 1.5); return [x - sin(a) * w, y + cos(a) * w, a]; });
  const out = wriggle.filter((_, i) => f.t > 3 + i * 2), rise = i => (1 - min(1, max(0, f.t - 1 - i * 2) / 8)) * 15;
  for (const [x, y] of [[hx, hy], ...out]) bk(ctx, x, y - up + 12, 30, 9, 'rgba(24,6,30,0.4)');
  for (let i = out.length - 1; i >= 0; i--) { // tail first, so each lies on the one before
    const [x, y, a] = out[i];
    turned(ctx, veinSlice(i === at.length - 1 ? 29 : i + 1), sn(x) - X0, sn(y - up + rise(i + 1)) - Y0, a + PI);
  }
  if (!biting(f)) jaws(ctx, f, state, clock);
  earth(ctx, f.x, f.y + 26 - up, f.t, f.n);
  earth(ctx, hx, hy + 8 - up, f.t - 2, f.n + 5);
};
/** Down it goes again, head first, one slice after another. */
GROUND.strdive = (ctx, f) => {
  const { hx, hy, at } = lie(f), parts = [[hx, hy, f.a], ...at];
  for (let i = parts.length - 1; i >= 0; i--) {
    const [x, y, a] = parts[i], u = max(0, min(1, (f.t - i * 2) / 11));
    if (u >= 1) continue;
    const X = sn(x) - X0, Y = sn(y) - Y0;
    ctx.save(); ctx.beginPath(); ctx.rect(X - 40, Y - 60, 80, 72); ctx.clip();
    turned(ctx, veinSlice(i === 0 ? 0 : i === parts.length - 1 ? 29 : i), X, Y + round(u * 30), a + PI);
    ctx.restore();
    earth(ctx, x, y + 8, f.t - i * 2, f.n + i);
  }
};

/** What your own powers do to the whole of your screen: BLINK shuts your eyes, BLOOD RUSH beats red round the edges. */
export function screen(ctx, all, me) {
  if (!me) return;
  for (const f of all) {
    if (f.who !== me.id) continue;
    if (f.kind === 'rush') {
      const s = f.t % 30, beat = s < 6 ? 1 - s / 6 : s >= 9 && s < 14 ? 0.6 * (1 - (s - 9) / 5) : 0, a = 0.1 + beat * 0.28;
      ctx.globalAlpha = 0.45 + beat * 0.55;
      ctx.drawImage(veinwork(), 0, 0);
      ctx.globalAlpha = 1;
      for (let k = 0; k < 7; k++) {
        const d = k * 21;
        ctx.fillStyle = `rgba(190,8,30,${a * (1 - k / 7)})`;
        ctx.fillRect(d, d, W - 2 * d, 21); ctx.fillRect(d, H - d - 21, W - 2 * d, 21); ctx.fillRect(d, d + 21, 21, H - 2 * d - 42); ctx.fillRect(W - d - 21, d + 21, 21, H - 2 * d - 42);
      }
    } else if (f.kind === 'zap' && f.t < 5) { // your own lightning lights everything for a moment
      ctx.fillStyle = `rgba(255,246,190,${0.2 * (1 - f.t / 5)})`;
      ctx.fillRect(-W, -H, W * 3, H * 3);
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
