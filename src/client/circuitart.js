// How CIRCUITRA looks: you walk about inside a dead computer. The ground is circuitground.js, the big things
// circuitthings.js and circuitruins.js, the story's machines and what crawls circuitmachines.js, the small life
// circuitwilds.js; the workshop they share is circuitkit.js. 4 px a dot, animals 3.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as C from '../sim/circuitra.js';
import { textWidth } from './pixeltext.js';
import { rgb } from './g.js';
import { apart } from './apart.js';
import { stamp, hash } from './dots.js';
import { ground, lively, haze, ahead } from './circuitground.js';
import { giant } from './circuitthings.js';
import { pipe, PIPE } from './circuitruins.js';
import { wildList, shade, smallOnes } from './circuitwilds.js';
import * as M from './circuitmachines.js';
import { MINT, PALE } from './circuitkit.js';

const FEET = 26, snap = v => Math.round(v / 4) * 4;
let wired = false; // does worldart.js ask for `standing`? If not, everything upright is drawn here, under the crew
let wilds = { flat: [], up: [] };

/** Pictures still to be painted, so that none has to be painted in a hurry: one a frame, the nearest big things first. */
let queue = null;
function ready(ws, cx, cy) {
  const t0 = performance.now();
  if (!ahead(ws.flip, cx, cy, 2.5) || performance.now() - t0 > 2) return;
  if (!queue) {
    const far = o => Math.hypot(o.x - cx - W / 2, C.Y(ws, o.y) - cy - H / 2), near = [...C.giants()].sort((a, b) => far(a) - far(b));
    queue = [...smallOnes(), ...near.filter((o, i) => near.findIndex(q => q.k === o.k && q.v === o.v) === i).map(o => () => giant(o.k, o.v)), ...[0, 1, 2].flatMap(f => [() => pipe(0, f), () => pipe(1, f)]),
      ...[0, 1, 2, 3, 4, 5, 6, 7].flatMap(f => [() => M.terminal(f), () => M.antenna(ws.antOn, f), () => M.core(ws.coreOn, f % 6), () => M.memory(ws.memOn, Math.min(3, ws.shards), f % 6), () => M.root(ws.rebooted, f)]), ...[0, 1, 2, 3].map(v => () => M.server(v, ws.rebooted, v))];
  }
  while (queue.length && performance.now() - t0 < 2) queue.shift()();
}

function put(ctx, p, x, y) { ctx.drawImage(p, Math.round(x), Math.round(y), p.width * 4, p.height * 4); }

/** The circuit you turn, a tile at a time, beside the core. */
function tiles(g, ws, cx, cy, viewer) {
  const [wx, wy] = C.grid(ws), s = C.GT, x0 = snap(wx) - cx, y0 = snap(wy) - cy, ctx = g.ctx;
  if (x0 > W + 60 || y0 > H + 40 || x0 + C.GW * s < -60 || y0 + C.GH * s < -40) return;
  const on = C.powered(ws), last = C.GW * 2 - 1, done = ws.coreOn || (on[last] && !!(ws.tiles[last] & 2)), my = y0 + s + 20;
  ctx.imageSmoothingEnabled = false;
  put(ctx, M.stub(ws.coreOn || !!ws.rod), x0 - 16 - 28, my); put(ctx, M.stub(done), x0 + C.GW * s + 12, my); put(ctx, M.bed(), x0 - 16, y0 - 16);
  const px = Math.floor((viewer.x - wx) / s), py = Math.floor((viewer.y - wy) / s);
  for (let i = 0; i < C.GW * C.GH; i++) { const tx = i % C.GW, ty = Math.trunc(i / C.GW); put(ctx, M.tile(ws.tiles[i], ws.coreOn || !!on[i], tx === px && ty === py && !ws.coreOn, (tx + ty) % 2 === 0), x0 + tx * s, y0 + ty * s); }
  put(ctx, M.stub(ws.coreOn || !!ws.rod), x0 - 16 - 20, my); put(ctx, M.stub(done), x0 + C.GW * s + 4, my);
  g.shadowed('IN', x0 - 44, my - 14, 1, rgb(255, 230, 140)); g.shadowed('OUT', x0 + C.GW * s + 22, my - 14, 1, rgb(255, 230, 140));
}

function floorThings(g, ws, cx, cy, clock) {
  const ctx = g.ctx;
  for (let k = 0; k < 5; k++) {
    const [x, y] = C.tpad(ws, k), on = C.padOn(ws, k); if (x < cx - 80 || x > cx + W + 80 || y < cy - 90 || y > cy + H + 90) continue;
    apart(`jump pad ${k}`, () => {
      stamp(ctx, M.jump(on), x, y + 40, cx, cy);
      if (on) for (let q = 0; q < 5; q++) { const h = (clock * 2 + q * 23) % 84; ctx.fillStyle = h < 50 ? PALE : MINT; ctx.fillRect(snap(x - 24 + q * 12) - cx, snap(y + 6 - h) - cy, 4, h < 50 ? 8 : 4); }
    });
  }
  for (let k = 0; k < 4; k++) {
    const [x, y] = C.simonPad(ws, k), s = ws.simon; if (x < cx - 60 || x > cx + W + 60 || y < cy - 60 || y > cy + H + 60) continue;
    const lit = (s && s.litT > 0 && s.lit === k) || (ws.antOn && (Math.trunc(clock / 20) + k) % 4 === 0);
    apart(`memory pad ${k}`, () => { ctx.imageSmoothingEnabled = false; put(ctx, M.chime(k, s?.err > 0 ? 2 : lit ? 1 : 0), snap(x - 40) - cx, snap(y - 30 + 20) - cy); });
  }
}

/** A crooked line of light, in dots, from (ax, ay) to (bx, by) on the screen. */
function arc(ctx, ax, ay, bx, by, t) {
  let x = ax, y = ay;
  for (let k = 1; k <= 9; k++) {
    const to = [ax + (bx - ax) * k / 9 + (k < 9 ? hash(k, t, 71) * 28 - 14 : 0), ay + (by - ay) * k / 9 + (k < 9 ? hash(k, t, 72) * 28 - 14 : 0)], n = Math.ceil(Math.max(Math.abs(to[0] - x), Math.abs(to[1] - y)) / 4) || 1;
    for (let i = 0; i < n; i++) ctx.fillRect(snap(x + (to[0] - x) * i / n), snap(y + (to[1] - y) * i / n), 4, 4);
    [x, y] = to;
  }
}

export function paintCircuit(g, ws, cx, cy, clock, viewer) {
  const ctx = g.ctx;
  ground(ctx, ws.flip, cx, cy);
  ready(ws, cx, cy);
  lively(ctx, ws, cx, cy, clock);
  tiles(g, ws, cx, cy, viewer);
  floorThings(g, ws, cx, cy, clock);
  if (wired) { wilds = wildList(ctx, ws, cx, cy, clock, y => C.Y(ws, y)); wilds.flat.forEach(s => apart(s.id, s.draw)); }
  if (!wired) upright(g, ws, cx, cy, clock, viewer).sort((p, q) => p.y - q.y).forEach(s => apart(s.id, s.draw));
  haze(ctx, ws, cx, cy, clock);
  if (viewer.zapCharge > 0 && viewer.zapFrom) { // the sea reaching for whoever is looking
    ctx.fillStyle = Math.trunc(clock / 3) % 2 ? MINT : PALE;
    arc(ctx, viewer.zapFrom[0] - cx, viewer.zapFrom[1] - cy, viewer.x - cx, viewer.y - cy, Math.trunc(clock / 3));
    if (viewer.zapCharge < 14) arc(ctx, viewer.zapFrom[0] - cx + 12, viewer.zapFrom[1] - cy, viewer.x - cx, viewer.y - cy, Math.trunc(clock / 3) + 50);
  }
  for (let k = 0; k < C.MOTHS.length; k++) { // static moths
    const [x, y, ph] = C.moth(ws, k, clock); if (x < cx - 40 || x > cx + W + 40 || y < cy - 40 || y > cy + H + 60) continue;
    apart(`moth ${k}`, () => { shade(ctx, x, y + 24, 24, cx, cy); stamp(ctx, M.moth(Math.floor(ph * 3 + k) & 3), x, y + 12, cx, cy, 3); });
  }
}

/** Everything that stands up, for sorting with the crew: { id, y, draw }, y being its foot less the crew's own feet. */
function upright(g, ws, cx, cy, clock, viewer) {
  const ctx = g.ctx, out = [], vx = viewer?.x ?? -9999, vf = (viewer?.y ?? -9999) + FEET;
  /** A picture with its foot at (x, y); `half` and `deep` are the ground it covers: someone behind it still shows through. */
  const add = (id, p, x, y, half, deep, down = 8, d = 4) => {
    const w = p.width * d / 2, h = p.height * d; if (x + w < cx || x - w > cx + W || y + down < cy || y + down - h > cy + H) return;
    const hid = half && vf < y - deep + 14 && vf > y - h + 60 && Math.abs(vx - x) < half + 8;
    out.push({ id, y: y - FEET, draw: () => { if (hid) ctx.globalAlpha = 0.5; stamp(ctx, p, x, y + down, cx, cy, d); ctx.globalAlpha = 1; } });
  };
  const machine = (id, p, at, half, deep) => { const [x, y] = C.at(ws, at); add(`circuit ${id}`, p, x, y + FEET + 4, half, deep); };
  const a = C.Y(ws, cy - 40), b = C.Y(ws, cy + H + 420);
  for (const o of C.giantsIn(cx - 260, Math.min(a, b), cx + W + 260, Math.max(a, b))) add(`circuit big ${o.x},${o.y}`, giant(o.k, o.v), o.x, C.Y(ws, o.y), C.BIG[o.k][o.v][0] * 2, C.BIG[o.k][o.v][1] * 4);
  for (const [i, [x, y]] of C.pipes(ws).entries()) add(`circuit pipe ${i}`, pipe(i % 2, Math.trunc(clock / 5) % 3), x - 32, y + 72, 0, 0);
  const P = C.PLACE, t = Math.trunc(clock / 8), near = (at, m = 420) => { const [x, y] = C.at(ws, at); return x > cx - m && x < cx + W + m && y > cy - m && y < cy + H + m; };
  if (near(P.term)) machine('terminal', M.terminal(t % 8), P.term, 52, 40);
  if (near(P.core)) machine('core', M.core(ws.coreOn, t % 6), P.core, 60, 50);
  if (near(P.mem)) machine('memory', M.memory(ws.memOn, Math.min(3, ws.shards), t % 6), P.mem, 128, 50);
  if (near(P.ant)) machine('antenna', M.antenna(ws.antOn, t % 8), P.ant, 64, 46);
  if (near(P.cpu)) machine('root', M.root(ws.rebooted, t % 8), P.cpu, 210, 110);
  if (near(P.vault)) machine('vault', M.vault(ws.bugBeaten ? 2 : C.vaultOpen(ws) ? 1 : 0, (t >> 1) % 2), P.vault, 70, 60);
  C.SERVERS.forEach(([x, y], i) => { if (x > cx - 60 && x < cx + W + 60) add(`circuit ${x},${C.Y(ws, y)}`, M.server((i * 7 + (i >> 2)) % 4, ws.rebooted, t % 4), x, C.Y(ws, y) + FEET + 2, 34, 34); });
  ws.pickups.forEach((p, i) => {
    if (p.taken || p.x < cx - 60 || p.x > cx + W + 60 || p.y < cy - 60 || p.y > cy + H + 80) return;
    const up = [0, 4, 8, 4][Math.trunc(clock / 14) % 4], f = clock % 60 < 12 ? 1 : 0;
    out.push({ id: `pickup ${i}`, y: p.y - FEET, draw: () => { shade(ctx, p.x, p.y + 4, 36, cx, cy); stamp(ctx, p.what === 'rod' ? M.rod(f) : M.shard(f), p.x, p.y + 8 - up, cx, cy); } });
  });
  ws.bugs.forEach((q, i) => { if (!q.dead && q.x > cx - 60 && q.x < cx + W + 60 && q.y > cy - 60 && q.y < cy + H + 60) out.push({ id: `bug ${i}`, y: q.y - FEET, draw: () => { shade(ctx, q.x, q.y + 8, 40, cx, cy); stamp(ctx, M.bug(Math.trunc(q.t / 6) % 2), q.x, q.y + 14, cx, cy, 3, q.vx < 0); } }); });
  ws.snakes.forEach((k, i) => { if (k.x > cx - 200 && k.x < cx + W + 200 && k.y > cy - 200 && k.y < cy + H + 200) out.push({ id: `snake ${i}`, y: k.y - FEET, draw: () => M.snake(ctx, k, i, cx, cy, clock) }); });
  return out;
}
export function standingCircuit(g, ws, cx, cy, clock, viewer) {
  wired = true;
  return upright(g, ws, cx, cy, clock, viewer).concat(wilds.up);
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
