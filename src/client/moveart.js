// What the abilities look like (sim/moves.js). Everything is drawn in square pixels on a 3 px grid, the size of the pixels in the
// player's own figure: the slash, the dash's afterimages, the bolts, the hook and its chain, the fire, the lock-on corners, the two
// boxes at the bottom (Z and C), the question beside a hidden item, and the admin's list (I).

import { MOVES, MOVE_IDS, HIDDEN, RANGE, PASSIVE, kit, nearSpot } from '../sim/moves.js';
import { targets } from '../sim/movehits.js';
import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { drawCrewMember } from './outfitart.js';
import { drawText, textWidth } from './pixeltext.js';
import { sfx } from './audio.js';

const P = 3;
let admin = false, slot = 0, hover = null, heard = 0, sent = '';
const inside = (x, y, [bx, by, bw, bh]) => x >= bx && x < bx + bw && y >= by && y < by + bh;
const SLOT = i => [W - 210 + i * 102, H - 66, 94, 56];
const CELL = i => [66 + (i % 3) * 278, 96 + Math.floor(i / 3) * 68, 270, 64];
const SLOTPICK = i => [590 + i * 130, 52, 120, 30];
const lift = player => (player.area === 'deck' ? 86 : 0); // aboard, the boxes sit above the prompt bar and the deck's plan
const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

// ---- square pixels ----
const snap = v => Math.round(v / P) * P;
/** One block, `s` across, centred, on the grid. */
function px(ctx, x, y, s, col) { const d = Math.max(P, snap(s)); ctx.fillStyle = col; ctx.fillRect(snap(x - d / 2), snap(y - d / 2), d, d); }
/** A filled round blob built from rows of blocks. */
function disc(ctx, x, y, r, col, squash = 1) {
  ctx.fillStyle = col;
  for (let j = -r * squash; j <= r * squash; j += P) { const w = Math.sqrt(Math.max(0, r * r - (j / squash) ** 2)); if (w >= 1) ctx.fillRect(snap(x - w), snap(y + j), Math.max(P, snap(w * 2)), P); }
}
/** A ring of blocks. */
function ring(ctx, x, y, r, s, col, squash = 0.55) { const n = Math.max(12, Math.round(r * 6.3 / (s * 1.2))); for (let i = 0; i < n; i++) { const a = i / n * 6.283; px(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r * squash, s, col); } }
function line(ctx, ax, ay, bx, by, s, col) { const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / s)); for (let i = 0; i <= n; i++) px(ctx, ax + (bx - ax) * i / n, ay + (by - ay) * i / n, s, col); }
const rnd = (a, b) => ((Math.imul(a ^ 0x5bd1, 2654435761) + Math.imul(b + 7, 40503)) >>> 8) % 1000 / 1000; // the same every frame

// ---- aiming ----
/** Keys and clicks. `view` turns a place on screen into a place in the world. Returns the commands; `.used` are the clicks it took. */
export function moveInput(input, state, player, view) {
  const out = [], { pressed } = input;
  out.used = new Set();
  if ((player.area !== 'planet' && player.area !== 'deck') || player.mini?.id) { admin = false; return out; }
  if (pressed.has('i')) { admin = !admin; sfx(admin ? 'open' : 'close', 60); }
  if (admin) {
    if (pressed.has('escape')) admin = false;
    if (pressed.has('1')) slot = 0;
    if (pressed.has('2')) slot = 1;
    for (const c of input.clicks) {
      out.used.add(c);
      for (const i of [0, 1]) if (inside(c.x, c.y, SLOTPICK(i))) slot = i;
      const k = MOVE_IDS.findIndex((_, i) => inside(c.x, c.y, CELL(i)));
      if (k >= 0) { out.push({ type: 'moveAdmin', id: MOVE_IDS[k], slot }); sfx('select', 60); }
    }
    return out;
  }
  const at = input.mouse && Number.isFinite(input.mouse.x) ? view?.(input.mouse) : null;
  const all = player.area === 'planet' ? targets(state) : [];
  const under = w => all.map(t => [Math.hypot(t.x - w.x, t.y - 16 - w.y) - t.r, t]).filter(([d]) => d < 20).sort((a, b) => a[0] - b[0])[0]?.[1];
  hover = at ? under(at)?.key ?? null : null;
  for (const c of input.clicks) { // a click on a creature locks on to it; a click on empty ground lets go
    if ([0, 1].some(i => inside(c.x, c.y + lift(player), SLOT(i)))) continue;
    const w = view?.(c), t = w && under(w);
    if (t) { out.push({ type: 'moveLock', key: t.key }); out.used.add(c); sfx('select', 50); }
    else if (kit(player).lock) out.push({ type: 'moveLock', key: null });
  }
  if (at && state.moveFx?.some(f => f.kind === 'bolt' && f.who === player.id)) { // shots in the air chase the mouse
    const ax = Math.round(at.x), ay = Math.round(at.y);
    if (sent !== `,${ay}`) { sent = `,${ay}`; out.push({ type: 'moveAim', ax, ay }); }
  } else sent = '';
  if (nearSpot(state, player)) for (const i of [0, 1]) if (pressed.has(String(i + 1))) { out.push({ type: 'moveSwap', slot: i }); sfx('glint', 80); }
  for (const [i, key] of [[0, 'z'], [1, 'c']]) {
    const click = input.clicks.find(c => inside(c.x, c.y + lift(player), SLOT(i)));
    if (click) out.used.add(click);
    if (pressed.has(key) || click) out.push({ type: 'move', slot: i, ...(at && !click ? { ax: Math.round(at.x), ay: Math.round(at.y) } : {}) });
  }
  return out;
}
export const moveMenuUp = () => admin;

// ---- the pictures ----
const SOUND = { slash: ['tip', 70], dash: ['pop', 55], bolt: ['select', 45], hook: ['tip', 50], fireball: ['pop', 70], boom: ['splash', 100], impact: ['glass', 45], thunder: ['splash', 90], lash: ['tip', 90], pulse: ['pop', 100], spikes: ['tip', 90], halo: ['glint', 90], stop: ['glass', 90], rewind: ['glint', 70], beam: ['select', 90], echo: ['glass', 80], aura: ['glint', 80], wisp: ['open', 40], blister: ['pop', 50], blink: ['glint', 90], pop: ['splash', 90] };

/** 7 by 7 pictures, one to an ability. */
const ICONS = {
  slash: '....###/...###./..###../.###.../###..../.#...../#......', dash: '#..#.../.#..#../..#..#./...#..#/..#..#./.#..#../#..#...',
  homing: '.##..../####.../.##..##/....####/..##.##/.####../..##...', grapple: '#...#../#...#../.###.../..#..../...#.../....#../.....##',
  fire: '...#.../..##.../..###../.#####./##.####/##..###/.#####.',
  float: '...#.../..###../.#####./...#.../.#...#./###.###/.#...#.', thunder: '...###./..###../.###.../######./..###../.##..../##.....',
  pulse: '.##.##./#######/#######/#######/.#####./..###../...#...', blister: '...#.../..###../.#####./##.####/#######/.#####./#.#.#.#', blink: '#....../.#...#./....###/...##.#/....###/.#...#./#......',
  lash: '..####./.#....#/#....../#..##../#...#../.#...../..####.', spikes: '...#.../...#.../.#.#.../.#.#.#./.#.#.#./##.####/#######',
  wisps: '.#...../###..#./.#..###/.....#./..#..../.###.../..#....', stop: '#######/.#...#./..#.#../...#.../..#.#../.#.#.#./#######',
  rewind: '..#..../.##..../#######/.##..#./..#..#./.....#./..###..', beam: '#...#../.#..#../..###../#######/..###../.#.#.../#...#..',
  veil: '..###../.#...#./#..#..#/#.###.#/#..#..#/.#...#./..###..', echo: '....#../..#..#./#..#..#/#..#..#/#..#..#/..#..#./....#..',
  halo: '..###../.#...#./..###../...#.../..###../..###../.#####.',
};
export function icon(ctx, id, x, y, s = 3) {
  ctx.fillStyle = rgb(MOVES[id][3]);
  ICONS[id].split('/').forEach((row, j) => { for (let i = 0; i < 7; i++) if (row[i] === '#') ctx.fillRect(Math.round(x - 3.5 * s) + i * s, Math.round(y - 3.5 * s) + j * s, s, s); });
}

/** Four corners round a creature. */
function brackets(ctx, x, y, r, col, clock) {
  const g = r + Math.round(Math.sin(clock * 0.12) * 2) * P;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const cx = x + sx * g, cy = y + sy * g * 0.8;
    for (const [w, c] of [[P * 2, 'rgba(20,10,30,0.85)'], [P, col]]) { line(ctx, cx, cy, cx - sx * 12, cy, w, c); line(ctx, cx, cy, cx, cy - sy * 10, w, c); }
  }
}

function slash(ctx, f, x, y) {
  const u = f.t / f.life, sweep = 2.7, lead = Math.min(1, f.t / 6), tail = Math.max(0, (f.t - 4) / (f.life - 4));
  const from = f.angle - f.flip * sweep / 2;
  for (let i = 0; i <= 46; i++) { // first a dark edge, so it reads on pale cloud as well as at night
    const s = i / 46;
    if (s > lead || s < tail) continue;
    const a = from + f.flip * sweep * s, thick = Math.sin(s * Math.PI) * 26 * (1 - u * 0.5);
    for (const rr of [83, 78 - thick - 5]) px(ctx, x + Math.cos(a) * rr, y - 18 + Math.sin(a) * rr * 0.72, 6, `rgba(34,36,92,${0.75 * (1 - u)})`);
  }
  for (let i = 0; i <= 46; i++) { // a crescent: thick in the middle, thinning to both tips, the tail catching up with the edge
    const s = i / 46;
    if (s > lead || s < tail) continue;
    const a = from + f.flip * sweep * s, thick = Math.sin(s * Math.PI) * 26 * (1 - u * 0.5), age = lead - s;
    for (let r = 0; r <= thick; r += P) {
      const rr = 78 - r, col = r < 6 ? '#ffffff' : r < 12 ? 'rgba(214,240,255,0.95)' : r < 18 ? 'rgba(120,190,255,0.85)' : 'rgba(80,110,220,0.55)';
      px(ctx, x + Math.cos(a) * rr, y - 18 + Math.sin(a) * rr * 0.72, P + 1, age > 0.55 ? 'rgba(120,170,255,0.45)' : col);
    }
  }
  if (f.t < 9) { const a = from + f.flip * sweep * lead; for (let j = 0; j < 5; j++) { const d = 80 + j * 7 + rnd(f.n, j) * 10; px(ctx, x + Math.cos(a + (j - 2) * 0.09) * d, y - 18 + Math.sin(a + (j - 2) * 0.09) * d * 0.72, j % 2 ? 3 : 6, '#fff'); } }
}

function dashTrail(ctx, f, cx, cy, outfit) {
  const fade = f.t <= 12 ? 1 : 1 - (f.t - 12) / 14, n = f.trail.length;
  for (let i = 0; i < n - 1; i += 2) { // afterimages of you, fainter the older they are
    const [wx, wy] = f.trail[i];
    ctx.save();
    ctx.globalAlpha = Math.max(0, (i + 1) / n * 0.55 * fade);
    drawCrewMember(ctx, outfit, wx - cx, wy - cy - f.lift, 60, f.face, false, 1);
    ctx.restore();
  }
  for (let j = 0; j < 9; j++) { // speed lines
    const k = Math.floor(rnd(f.n, j) * Math.max(1, n - 1)), [wx, wy] = f.trail[k], side = (rnd(f.n, j + 20) - 0.5) * 52, len = 20 + rnd(f.n, j + 40) * 40;
    const x = wx - cx - f.dy * side, y = wy - cy - f.lift - 22 + f.dx * side * 0.6;
    line(ctx, x, y + P, x - f.dx * len * fade, y - f.dy * len * fade + P, P, `rgba(40,60,130,${0.6 * fade})`);
    line(ctx, x, y, x - f.dx * len * fade, y - f.dy * len * fade, P, `rgba(225,248,255,${0.95 * fade})`);
  }
  const [sx, sy] = f.trail[0]; // the kick of dust where you left from
  for (let j = 0; j < 8; j++) { const u = Math.min(1, f.t / 20), a = Math.PI + Math.atan2(f.dy, f.dx) + (rnd(f.n, j + 60) - 0.5) * 2; disc(ctx, sx - cx + Math.cos(a) * u * 46, sy - cy - f.lift + Math.sin(a) * u * 30 + 4, 8 * (1 - u) + 1, `rgba(236,230,214,${0.8 * (1 - u)})`); }
}

function bolt(ctx, f, x, y, cx, cy) {
  f.trail.forEach(([wx, wy], i) => { const k = (i + 1) / f.trail.length; disc(ctx, wx - cx, wy - cy - f.lift, 2 + k * 5, `rgba(${40 + k * 90 | 0},${170 + k * 85 | 0},${110 + k * 60 | 0},${k * 0.75})`); });
  disc(ctx, x, y, 14, 'rgba(90,255,150,0.4)');
  disc(ctx, x, y, 11, 'rgb(12,68,50)');
  disc(ctx, x, y, 8, 'rgb(90,235,140)');
  disc(ctx, x, y, 5, 'rgb(214,255,226)');
  px(ctx, x, y, 3, '#fff');
  const a = f.t * 0.6;
  for (let i = 0; i < 3; i++) px(ctx, x + Math.cos(a + i * 2.09) * 13, y + Math.sin(a + i * 2.09) * 13, 3, '#d8ffe4');
}

function hook(ctx, f, p, cx, cy) {
  const ax = p.x - cx, ay = p.y - cy - f.lift - 22, bx = f.hx - cx, by = f.hy - cy - f.lift;
  const d = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(d / 9)), nx = -(by - ay) / (d || 1), ny = (bx - ax) / (d || 1);
  const slack = f.s === 'out' ? 9 : f.s === 'back' ? 16 : 2;
  for (let i = 0; i < n; i++) { // the chain: alternating links, waving while it flies, humming while it hauls
    const s = i / n, w = Math.sin(s * Math.PI) * Math.sin(s * 14 - f.t * 0.9) * slack;
    const x = ax + (bx - ax) * s + nx * w, y = ay + (by - ay) * s + ny * w;
    px(ctx, x, y, i % 2 ? 9 : 6, '#3a2c24');
    px(ctx, x, y - (i % 2 ? 0 : 1), i % 2 ? 3 : 6, i % 2 ? '#8a6a48' : '#dcb678');
  }
  const a = Math.atan2(by - ay, bx - ax), claw = f.s === 'reel' ? 0.35 : 0.9; // the claw shuts on what it has
  for (const side of [-1, 1]) {
    const m = [bx + Math.cos(a + side * claw * 1.8) * 12, by + Math.sin(a + side * claw * 1.8) * 12], tip = [m[0] + Math.cos(a - side * claw * 0.4) * 11, m[1] + Math.sin(a - side * claw * 0.4) * 11];
    line(ctx, bx, by, m[0], m[1], 6, '#4a4e5c'); line(ctx, m[0], m[1], tip[0], tip[1], 6, '#4a4e5c');
    line(ctx, bx, by, m[0], m[1], 3, '#d6dbe8'); line(ctx, m[0], m[1], tip[0], tip[1], 3, '#fff');
  }
  disc(ctx, bx, by, 6, '#8d93a6');
}

/** One lick of flame, `h` tall, standing on (x, y). */
function flame(ctx, x, y, h, clock, seed) {
  for (let j = 0; j < h; j += P) {
    const k = j / h, w = (1 - k) * h * 0.42 + 2, sway = Math.sin(clock * 0.23 + seed + j * 0.14) * k * 9;
    ctx.fillStyle = k > 0.7 ? 'rgba(200,52,40,0.85)' : 'rgb(240,104,30)';
    ctx.fillRect(snap(x + sway - w), snap(y - j), snap(w * 2), P);
    if (k < 0.62) { ctx.fillStyle = 'rgb(255,176,44)'; ctx.fillRect(snap(x + sway - w * 0.62), snap(y - j), Math.max(P, snap(w * 1.24)), P); }
    if (k < 0.36) { ctx.fillStyle = 'rgb(255,238,150)'; ctx.fillRect(snap(x + sway - w * 0.3), snap(y - j), Math.max(P, snap(w * 0.6)), P); }
  }
}

function fireball(ctx, f, x, y, cx, cy, clock) {
  disc(ctx, x, y, 6 + 8 * (1 - f.z / 150), 'rgba(30,10,20,0.35)', 0.5); // its shadow on the ground
  const by = y - f.z;
  f.trail.forEach(([wx, wy], i) => { const k = (i + 1) / f.trail.length; disc(ctx, wx - cx + (rnd(f.n, i) - 0.5) * 8, wy - cy - f.lift + (rnd(f.n, i + 9) - 0.5) * 8, 3 + k * 9, k < 0.4 ? `rgba(90,70,80,${k})` : `rgba(240,${60 + k * 110 | 0},30,${k * 0.85})`); });
  disc(ctx, x, by, 17 + (clock % 4 < 2 ? 2 : 0), 'rgba(255,110,30,0.4)');
  disc(ctx, x, by, 13, 'rgb(236,86,28)'); disc(ctx, x, by, 9, 'rgb(255,170,40)'); disc(ctx, x - 2, by - 2, 5, 'rgb(255,244,190)');
}

function boom(ctx, f, x, y) {
  const t = f.t, u = t / f.life;
  if (t < 4) disc(ctx, x, y - 14, 46 + t * 12, `rgba(255,250,220,${0.85 - t * 0.18})`);
  if (t < 20) ring(ctx, x, y, 20 + t * 6.5, t < 10 ? 9 : 6, `rgba(255,${230 - t * 6},140,${1 - t / 20})`);
  for (let i = 0; i < 14; i++) { // the fire itself: blobs thrown outward, cooling as they go
    const a = i * 0.449 + rnd(f.n, i), d = Math.min(1, t / 13) * (22 + rnd(f.n, i + 30) * 52), r = (20 - t * 0.75) * (0.6 + rnd(f.n, i + 50) * 0.7);
    if (r <= 2) continue;
    const bx = x + Math.cos(a) * d, by = y - 14 + Math.sin(a) * d * 0.65 - t * 0.9;
    disc(ctx, bx, by, r, t < 7 ? 'rgb(255,168,40)' : t < 14 ? 'rgb(232,84,30)' : 'rgb(150,44,48)');
    if (t < 12) disc(ctx, bx, by - 2, r * 0.55, t < 6 ? 'rgb(255,244,180)' : 'rgb(255,178,50)');
  }
  for (let i = 0; i < 12; i++) { const a = rnd(f.n, i + 70) * 6.283, v = 3 + rnd(f.n, i + 90) * 4, s = t * v; px(ctx, x + Math.cos(a) * s, y - 14 + Math.sin(a) * s * 0.6 - t * 3 + t * t * 0.14, 6 - u * 4, t < 18 ? '#ffe68a' : '#ff8c30'); }
  if (t > 10) for (let i = 0; i < 6; i++) { const k = (t - 10) / 24; disc(ctx, x + (rnd(f.n, i + 110) - 0.5) * 80, y - 20 - k * 60 - rnd(f.n, i + 120) * 22, 8 + k * 12, `rgba(72,60,74,${0.6 * (1 - k)})`); }
}

function burn(ctx, f, x, y, clock) {
  const k = Math.min(1, (f.life - f.t) / 40);
  disc(ctx, x, y, 56, `rgba(52,24,24,${0.55 * k})`, 0.5);
  disc(ctx, x, y, 40, `rgba(200,70,30,${0.3 * k})`, 0.5);
  [[-38, 2, 30], [-14, -12, 44], [16, -8, 36], [38, 6, 28], [2, 12, 50], [-24, 16, 24], [26, 18, 26]].forEach(([dx, dy, h], i) => flame(ctx, x + dx, y + dy, h * k * (0.85 + 0.15 * Math.sin(clock * 0.3 + i * 2)), clock, i * 1.7 + f.n));
  for (let i = 0; i < 7; i++) { const t = (clock * 1.4 + i * 23) % 60; px(ctx, x + (rnd(f.n, i) - 0.5) * 80 + Math.sin(t * 0.2 + i) * 5, y - t * 1.3, 3, `rgba(255,${200 - t * 2},80,${(1 - t / 60) * k})`); }
}

const HITS = { slash: ['255,255,255', '150,200,255'], bolt: ['224,255,232', '80,230,130'], hook: ['255,236,190', '220,160,80'], fire: ['255,240,170', '255,120,40'] };
function impact(ctx, f, x, y) {
  const u = f.t / f.life, [a, b] = HITS[f.col] ?? HITS.slash;
  if (f.t < 5) disc(ctx, x, y, 17 - f.t * 2, `rgba(${a},0.95)`);
  for (let i = 0; i < 8; i++) { // a star of short strokes flying out
    const an = i * 0.785 + 0.39, r0 = 10 + u * 34, r1 = r0 + (i % 2 ? 14 : 24) * (1 - u);
    line(ctx, x + Math.cos(an) * r0, y + Math.sin(an) * r0, x + Math.cos(an) * r1, y + Math.sin(an) * r1, i % 2 ? 3 : 6, `rgba(${i % 2 ? b : a},${1 - u})`);
  }
  for (let i = 0; i < 6; i++) { const an = rnd(f.n, i) * 6.283, s = f.t * (2 + rnd(f.n, i + 6) * 3); px(ctx, x + Math.cos(an) * s, y + Math.sin(an) * s + f.t * f.t * 0.12, 6 - u * 4, `rgb(${b})`); }
}

/** The lock-on, the items lying about and everything in the air. `ground` is what lies under people's feet, `air` what goes over them. */
export function drawMoves(ctx, state, cx, cy, clock, where = state.landed, layer = 'air', me = null) {
  if ((state.moveN ?? 0) < heard) heard = 0; // (another game)
  for (const f of state.moveFx ?? []) { // each thing is heard once
    if (f.n > heard) { heard = f.n; const s = SOUND[f.kind]; if (s && f.on === where) sfx(...s); }
  }
  const all = (state.moveFx ?? []).filter(f => f.on === where);
  if (layer === 'ground') {
    for (const f of all) if (f.kind === 'bump') bumpAt(ctx, f, f.x - cx, f.y - cy - (f.lift ?? 0), me, cx, cy);
    for (const f of all) {
      const x = f.x - cx, y = f.y - cy - (f.lift ?? 0);
      if (f.kind === 'scorch') { const k = 1 - f.t / f.life; disc(ctx, x, y, 17, `rgba(16,60,44,${0.45 * k})`, 0.5); ring(ctx, x, y, 22, 3, `rgba(130,255,170,${0.7 * k})`, 0.5); }
      else if (f.kind === 'burn') burn(ctx, f, x, y, clock);
    }
    return;
  }
  for (const s of me?.puppet ? [] : state.moveSpots?.[where] ?? []) relic(ctx, state, s, s.x - cx, s.y - cy, clock, me);
  for (const f of all) {
    const x = f.x - cx, y = f.y - cy - (f.lift ?? 0), p = state.players[f.who];
    if (f.kind === 'slash') slash(ctx, f, x, y);
    else if (f.kind === 'dash') dashTrail(ctx, f, cx, cy, p?.outfit);
    else if (f.kind === 'bolt') bolt(ctx, f, x, y, cx, cy);
    else if (f.kind === 'hook' && p) hook(ctx, f, p, cx, cy);
    else if (f.kind === 'fireball') fireball(ctx, f, x, y, cx, cy, clock);
    else if (f.kind === 'boom') boom(ctx, f, x, y);
    else if (f.kind === 'impact') impact(ctx, f, x, y);
    else if (POWER[f.kind]) POWER[f.kind](ctx, f, x, y, clock, cx, cy, p);
    else if (f.kind === 'dust') for (let i = 0; i < 6; i++) { const u = f.t / f.life; disc(ctx, x + (rnd(f.n, i) - 0.5) * (20 + u * 50), y - u * 12 * rnd(f.n, i + 3), 7 * (1 - u) + 2, `rgba(226,216,196,${0.75 * (1 - u)})`); }
  }
  if (me && where === state.landed && me.area === 'planet') {
    const lock = kit(me).lock, all = targets(state);
    for (const t of all) { // health
      if (!t.max || (t.tame && t.hp >= t.max)) continue;
      const x = t.x - cx, y = t.y - cy - 16 - (t.boss ? Math.min(170, t.r + 20) : t.r >= 40 ? 126 : t.r + 22); // (above the big ones' backs)
      if (x < -80 || x > W + 80 || y < -40 || y > H + 40) continue;
      const w = t.boss ? 120 : 36, h = t.boss ? 9 : 6, left = Math.max(0, Math.min(1, t.hp / t.max));
      ctx.fillStyle = 'rgb(18,10,26)'; ctx.fillRect(snap(x - w / 2) - 3, snap(y) - 3, w + 6, h + 6);
      ctx.fillStyle = 'rgb(70,24,40)'; ctx.fillRect(snap(x - w / 2), snap(y), w, h);
      ctx.fillStyle = left > 0.5 ? 'rgb(120,230,110)' : left > 0.25 ? 'rgb(250,200,70)' : 'rgb(240,80,80)'; ctx.fillRect(snap(x - w / 2), snap(y), snap(w * left), h);
      ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(snap(x - w / 2), snap(y), snap(w * left), 2);
    }
    for (const t of all) {
      if (t.key !== lock && t.key !== hover) continue;
      const x = t.x - cx, y = t.y - cy - 16;
      brackets(ctx, x, y, t.r + 6, t.key === lock ? '#ff5a6e' : '#ffffff', clock);
      if (t.key === lock) for (let j = 0; j < 3; j++) px(ctx, x, y - t.r - 20 + j * 4, 9 - j * 3, '#ff5a6e');
    }
  }
}

// ---- the planets' powers ----
/** A jagged stroke from a to b, the same all tick. */
function jag(ctx, ax, ay, bx, by, seed, wide) {
  const n = Math.max(3, Math.round(Math.hypot(bx - ax, by - ay) / 26));
  let [x, y] = [ax, ay];
  for (let i = 1; i <= n; i++) {
    const s = i / n, o = i === n ? 0 : 20, nx = ax + (bx - ax) * s + (rnd(seed, i) - 0.5) * o * 2, ny = ay + (by - ay) * s + (rnd(seed, i + 40) - 0.5) * o;
    line(ctx, x, y, nx, ny, wide + 9, 'rgba(120,90,20,0.55)'); line(ctx, x, y, nx, ny, wide + 3, '#ffe04a'); line(ctx, x, y, nx, ny, Math.max(3, wide - 3), '#fff');
    [x, y] = [nx, ny];
  }
}
/** Four-point star. */
const star = (ctx, x, y, r, col) => { ctx.fillStyle = col; ctx.fillRect(snap(x - r), snap(y) - 1, snap(r * 2), P); ctx.fillRect(snap(x) - 1, snap(y - r), P, snap(r * 2)); px(ctx, x, y, 6, '#fff'); };

const POWER = {
  aura(ctx, f, x, y, clock, cx, cy, p) {
    if (!p) return;
    const px0 = p.x - cx, py0 = p.y - cy - (f.lift ?? 0), fade = Math.min(1, (f.life - f.t) / 20);
    if (f.power === 'float') { // wind turning under you, feathers coming off
      const h = p.floatY ?? 0;
      for (let i = 0; i < 3; i++) ring(ctx, px0, py0 + 24 - i * h / 3, 30 - i * 6 + Math.sin(clock * 0.2 + i * 2) * 4, 3, `rgba(${i ? '255,255,255' : '90,160,220'},${0.85 * fade})`, 0.3);
      for (let i = 0; i < 6; i++) { const u = (clock * 0.9 + i * 17) % 50 / 50, fx = px0 + Math.sin(i * 2.4 + clock * 0.05) * (24 + u * 20), fy = py0 - h + 10 + u * 44; line(ctx, fx - 6, fy - 3, fx + 6, fy + 3, 3, `rgba(70,120,190,${(1 - u) * fade})`); line(ctx, fx - 6, fy - 6, fx + 4, fy, 3, `rgba(255,255,255,${(1 - u) * fade})`); }
    } else if (f.power === 'veil') { // a pale shell about you, turning
      const cy0 = py0 - 14;
      disc(ctx, px0, cy0, 36, `rgba(214,196,255,${0.2 * fade})`, 1.15);
      ring(ctx, px0, cy0, 38, 3, `rgba(240,232,255,${0.9 * fade})`, 1.15);
      for (let i = 0; i < 14; i++) { const a = i * 0.449 + clock * 0.05, s = Math.sin(a * 2 + clock * 0.02); px(ctx, px0 + Math.cos(a) * 36 * Math.abs(s), cy0 + Math.sin(a) * 42, 6, `rgba(255,255,255,${(0.4 + 0.5 * Math.abs(Math.sin(clock * 0.1 + i))) * fade})`); }
      line(ctx, px0 - 26, cy0 - 14, px0 - 12, cy0 - 32, 6, `rgba(255,255,255,${0.7 * fade})`);
    }
  },
  thunder(ctx, f, x, y, clock) {
    if (f.t < 10) { ring(ctx, x, y, 46 - f.t * 3, 6, '#ffe04a'); disc(ctx, x, y, 20, `rgba(60,50,90,${f.t / 16})`, 0.45); for (let i = 0; i < 5; i++) disc(ctx, x - 60 + i * 30 + Math.sin(clock * 0.3 + i) * 4, y - 310 + (i % 2) * 14, 30, 'rgb(84,78,120)', 0.6); return; }
    const u = (f.t - 10) / (f.life - 10);
    for (let i = 0; i < 5; i++) disc(ctx, x - 60 + i * 30, y - 310 + (i % 2) * 14 - u * 30, 30 * (1 - u), `rgba(84,78,120,${1 - u})`, 0.6);
    if (f.t < 13) { ctx.fillStyle = 'rgba(255,255,230,0.35)'; ctx.fillRect(0, 0, W, H); }
    if (f.t < 24) { jag(ctx, x + 10, y - 300, x, y - 6, f.n + (f.t >> 1), 12); jag(ctx, x + 6, y - 190, x - 60, y - 90, f.n + 9 + (f.t >> 1), 3); jag(ctx, x + 2, y - 130, x + 70, y - 40, f.n + 21 + (f.t >> 1), 3); }
    disc(ctx, x, y - 6, 34 * (1 - u), `rgba(255,246,170,${0.9 - u})`, 0.6);
    ring(ctx, x, y, u * 100, 6, `rgba(255,230,80,${1 - u})`);
    if (f.t < 24) for (let i = 1; i < f.chain.length; i++) jag(ctx, x + f.chain[i - 1][0] - f.x, y + f.chain[i - 1][1] - f.y - 14, x + f.chain[i][0] - f.x, y + f.chain[i][1] - f.y - 14, f.n + i * 7 + (f.t >> 1), 6);
  },
  pulse(ctx, f, x, y) {
    for (const [at, r] of [[2, 110], [16, 170], [30, 240]]) {
      const u = (f.t - at) / 16;
      if (u < 0 || u > 1) continue;
      const rr = r * (1 - (1 - u) ** 3);
      ring(ctx, x, y + 8, rr, 12 * (1 - u) + 3, `rgba(120,10,40,${0.8 * (1 - u)})`, 0.6); ring(ctx, x, y + 8, rr - 9, 9 * (1 - u) + 3, `rgba(255,92,120,${1 - u})`, 0.6); ring(ctx, x, y + 8, rr - 18, 3, `rgba(255,220,225,${1 - u})`, 0.6);
    }
    const beat = [2, 16, 30].some(at => f.t >= at && f.t < at + 6) ? 1.5 : 1; // the heart itself, thumping over your head
    ICONS.pulse.split('/').forEach((row, j) => { for (let i = 0; i < 7; i++) if (row[i] === '#') { const s = 6 * beat; ctx.fillStyle = j < 2 ? '#ff8aa0' : '#e0284c'; ctx.fillRect(snap(x + (i - 3.5) * s), snap(y - 92 + (j - 3.5) * s), snap(s), snap(s)); } });
  },
  lash(ctx, f, x, y) { // a knotted cord whipped all the way round you
    const u = Math.min(1, f.t / 18), fade = Math.min(1, (f.life - f.t) / 8), head = f.angle + u * 6.6;
    for (let k = 0; k < 16; k++) { // the sweep it leaves
      const a = head - k * 0.16;
      if (a < f.angle) break;
      px(ctx, x + Math.cos(a) * 128, y - 14 + Math.sin(a) * 82, 9, `rgba(255,150,170,${(1 - k / 16) * fade})`);
    }
    let [ox, oy] = [x, y - 16];
    for (let i = 1; i <= 16; i++) { // the cord, trailing behind its tip
      const s = i / 16, a = head - (1 - s) * 1.6, r = 130 * s, nx = x + Math.cos(a) * r, ny = y - 16 + Math.sin(a) * r * 0.64;
      line(ctx, ox, oy, nx, ny, 12 - s * 7 + 3, `rgba(60,8,26,${fade})`); line(ctx, ox, oy, nx, ny, 12 - s * 7, `rgba(200,70,110,${fade})`);
      if (i % 3 === 0) disc(ctx, nx, ny, 8 - s * 3, `rgba(232,130,150,${fade})`);
      [ox, oy] = [nx, ny];
    }
    disc(ctx, ox, oy, 8, `rgba(255,236,224,${fade})`);
  },  spikes(ctx, f, x, y) {
    for (let k = 1; k <= 7; k++) {
      const age = f.t - k * 4, d = 30 + k * 58;
      if (age < 0) continue;
      const rise = Math.min(1, age / 4) * (age > 30 ? Math.max(0, 1 - (age - 30) / 12) : 1), bx = x + f.dx * d, by = y + f.dy * d + 12;
      if (rise <= 0) continue;
      disc(ctx, bx, by, 26, 'rgba(70,52,44,0.75)', 0.4);
      for (const [ox, h, lean] of [[-13, 44, -10], [12, 36, 9], [0, 68, f.dx * 12]]) for (let j = 0; j < h * rise; j += P) { const s = j / h, w = (1 - s) * 8 + 1; ctx.fillStyle = s > 0.82 ? '#fff' : '#e8dcc0'; ctx.fillRect(snap(bx + ox + lean * s - w), snap(by - j), snap(w * 2), P); ctx.fillStyle = '#9c8464'; ctx.fillRect(snap(bx + ox + lean * s + w - P), snap(by - j), P, P); }
      if (age < 9) for (let i = 0; i < 7; i++) px(ctx, bx + (rnd(f.n + k, i) - 0.5) * 70, by - age * 5 * rnd(f.n + k, i + 7) - 4, 6, i % 2 ? '#8a6e54' : '#d8c8a8');
    }
  },
  wisp(ctx, f, x, y, clock, cx, cy) {
    f.trail.forEach(([wx, wy], i) => { const k = (i + 1) / f.trail.length; disc(ctx, wx - cx, wy - cy - (f.lift ?? 0), 2 + k * 7, `rgba(60,220,180,${k * 0.55})`); });
    disc(ctx, x, y, 17 + Math.sin(clock * 0.2 + f.i) * 3, 'rgba(90,255,210,0.28)');
    for (let j = 0; j < 18; j += P) { const w = (1 - j / 18) * 8 + 1; ctx.fillStyle = '#4ce8bc'; ctx.fillRect(snap(x + Math.sin(clock * 0.3 + j * 0.3) * j * 0.15 - w), snap(y - j), snap(w * 2), P); }
    disc(ctx, x, y, 9, '#8cffdc'); disc(ctx, x, y - 1, 5, '#eafff8'); px(ctx, x - 3, y - 2, 3, '#14403a'); px(ctx, x + 4, y - 2, 3, '#14403a');
  },
  stop(ctx, f, x, y, clock) {
    const grow = Math.min(1, f.t / 16), fade = Math.min(1, (f.life - f.t) / 24), r = 520 * grow;
    ctx.fillStyle = `rgba(60,80,170,${0.2 * fade})`; ctx.fillRect(0, 0, W, H);
    ring(ctx, x, y, r, 6, `rgba(210,225,255,${0.9 * fade})`); ring(ctx, x, y, r - 14, 3, `rgba(130,160,255,${0.7 * fade})`);
    ring(ctx, x, y - 90, 34, 6, `rgba(30,30,80,${fade})`, 1); ring(ctx, x, y - 90, 28, 3, `rgba(220,232,255,${fade})`, 1); // the stopped clock
    for (let i = 0; i < 12; i++) px(ctx, x + Math.sin(i * 0.524) * 21, y - 90 - Math.cos(i * 0.524) * 21, 3, `rgba(255,255,255,${fade})`);
    const a = f.t < 16 ? f.t * 0.8 : 1.1;
    line(ctx, x, y - 90, x + Math.sin(a) * 20, y - 90 - Math.cos(a) * 20, 3, `rgba(255,255,255,${fade})`); line(ctx, x, y - 90, x - 10, y - 96, 6, `rgba(255,255,255,${fade})`);
    for (let i = 0; i < 40; i++) star(ctx, rnd(f.n, i) * W, rnd(f.n, i + 50) * H, 3 + (i % 3) * 3, `rgba(200,218,255,${fade * (0.35 + 0.4 * (((clock >> 5) + i) % 2))})`);
  },
  rewind(ctx, f, x, y, clock, cx, cy) {
    const u = Math.min(1, f.t / 14), fade = 1 - Math.max(0, f.t - 14) / 16;
    const ax = f.sx - cx, ay = f.sy - cy - (f.lift ?? 0) - 16, bx = f.tx - cx, by = f.ty - cy - (f.lift ?? 0) - 16;
    for (let i = 0; i <= 22; i++) { const s = i / 22, w = Math.sin(s * 18 - f.t * 0.8) * 16 * Math.sin(s * 3.14); px(ctx, ax + (bx - ax) * s + w, ay + (by - ay) * s - w, s < u ? 6 : 3, `rgba(200,160,255,${fade * (s < u ? 1 : 0.4)})`); }
    for (const [gx, gy] of [[ax, ay], [bx, by]]) { ring(ctx, gx, gy, 14 + f.t, 3, `rgba(225,205,255,${fade})`, 1); line(ctx, gx, gy, gx + Math.sin(-f.t * 0.6) * 14, gy - Math.cos(-f.t * 0.6) * 14, 3, `rgba(255,255,255,${fade})`); }
  },
  beam(ctx, f, x, y, clock) {
    const charge = Math.min(1, f.t / 7), hy = y - 22;
    if (f.t < 7) { for (let i = 0; i < 8; i++) { const a = i * 0.785 + f.t * 0.4, r = 46 * (1 - charge) + 8; px(ctx, x + Math.cos(a) * r, hy + Math.sin(a) * r, 6, '#9ef2ff'); } return; }
    const w = 30 * Math.min(1, (f.life - f.t) / 8);
    for (const [wide, col] of [[w + 9, 'rgba(10,60,110,0.6)'], [w, 'rgb(40,200,240)'], [w * 0.55, 'rgb(170,246,255)'], [w * 0.25, '#fff']]) line(ctx, x + f.dx * 26, hy + f.dy * 26, x + f.dx * RANGE, hy + f.dy * RANGE, wide, col);
    for (let i = 0; i < 14; i++) { const d = 30 + ((i * 37 + clock * 19) % (RANGE - 30)), o = (rnd(f.n + (clock >> 1), i) - 0.5) * 54; line(ctx, x + f.dx * d, hy + f.dy * d, x + f.dx * (d + 14) - f.dy * o, hy + f.dy * (d + 14) + f.dx * o, 3, '#d8fcff'); }
    disc(ctx, x + f.dx * RANGE, hy + f.dy * RANGE, w * 0.8, 'rgba(170,246,255,0.85)'); disc(ctx, x + f.dx * 26, hy + f.dy * 26, w * 0.7, '#fff');
  },
  echo(ctx, f, x, y) { // your shout, going out in rings
    const k = 1 - f.t / f.life;
    for (let i = 0; i < 4; i++) {
      const r = 30 + f.t * 8 - i * 34;
      if (r < 12) continue;
      const a = k * (1 - i * 0.2);
      ring(ctx, x, y - 6, r, 9 - i * 2, `rgba(40,80,150,${a * 0.6})`, 0.62);
      ring(ctx, x, y - 9, r, 6 - i, `rgba(210,240,255,${a})`, 0.62);
    }
    for (let i = 0; i < 18; i++) { const a = i * 0.349, r = 40 + f.t * 8; line(ctx, x + Math.cos(a) * r, y - 8 + Math.sin(a) * r * 0.62, x + Math.cos(a) * (r + 14), y - 8 + Math.sin(a) * (r + 14) * 0.62, 3, `rgba(255,255,255,${k * 0.8})`); }
  },  halo(ctx, f, x, y, clock) {
    const open = Math.min(1, f.t / 20), strike = f.t >= 20, fade = Math.min(1, (f.life - f.t) / 10), w = strike ? 64 * fade : 6;
    ring(ctx, x, y, 70 * open, 6, `rgba(255,236,160,${fade})`, 0.5); ring(ctx, x, y, 48 * open, 3, `rgba(255,255,255,${fade})`, 0.5);
    for (let i = 0; i < 8; i++) { const a = i * 0.785 + clock * 0.05; star(ctx, x + Math.cos(a) * 70 * open, y + Math.sin(a) * 35 * open, 9, `rgba(255,236,160,${fade})`); }
    for (const [m, col] of [[1, 'rgba(255,214,90,0.4)'], [0.66, 'rgba(255,240,170,0.75)'], [0.3, 'rgba(255,255,255,0.95)']]) { ctx.fillStyle = col; ctx.fillRect(snap(x - w * m), 0, Math.max(P, snap(w * m * 2)), snap(y)); if (strike) disc(ctx, x, y, w * m, col, 0.45); }
    if (strike) for (let i = 0; i < 16; i++) { const u = (clock * 2.2 + i * 13) % 80 / 80; px(ctx, x + (rnd(f.n, i) - 0.5) * 110, y - u * 190, 6 - u * 3, `rgba(255,246,200,${(1 - u) * fade})`); }
    const hy = y - 190 + Math.sin(clock * 0.1) * 5;
    ring(ctx, x, hy, 36 * open, 9, `rgba(160,110,20,${fade})`, 0.35); ring(ctx, x, hy - 3, 36 * open, 6, `rgba(255,230,130,${fade})`, 0.35);
  },
  blister(ctx, f, x, y, clock) { // a swollen pod, beating faster once it is ready
    const beat = Math.sin(clock * (f.t > 20 ? 0.3 : 0.1)), r = Math.min(1, f.t / 12) * (17 + beat * 2);
    disc(ctx, x, y + 9, r + 7, 'rgba(60,6,20,0.45)', 0.4);
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.5; line(ctx, x, y + 6, x + Math.cos(a) * (r + 14), y + 6 + Math.sin(a) * (r + 6) * 0.5, 3, '#7c1430'); }
    disc(ctx, x, y, r, '#5c0c26', 0.85); disc(ctx, x, y - 2, r - 4, '#d0284c', 0.85); disc(ctx, x - 5, y - 7, r * 0.3, '#ff9aae');
    if (f.t > 20 && beat > 0.6) ring(ctx, x, y + 6, r + 16, 3, 'rgba(255,90,120,0.7)', 0.45);
  },
  pop(ctx, f, x, y) {
    const u = f.t / f.life;
    disc(ctx, x, y - 6, 20 + u * 60, `rgba(200,30,70,${0.6 * (1 - u)})`, 0.7);
    ring(ctx, x, y, 20 + u * 90, 9 * (1 - u) + 3, `rgba(255,130,150,${1 - u})`, 0.6);
    for (let i = 0; i < 18; i++) { const a = rnd(f.n, i) * 6.283, v = 3 + rnd(f.n, i + 18) * 5; px(ctx, x + Math.cos(a) * f.t * v, y + Math.sin(a) * f.t * v * 0.6 - f.t * 3 + f.t * f.t * 0.22, 12 - u * 8, i % 3 ? '#d0284c' : '#ffb0c0'); }
  },
  blink(ctx, f, x, y, clock, cx, cy) { // you come apart where you were and draw together where you are
    const u = f.t / f.life, lift = f.lift ?? 0, ax = f.sx - cx, ay = f.sy - cy - lift - 16, bx = f.tx - cx, by = f.ty - cy - lift - 16;
    for (let i = 0; i < 24; i++) {
      const a = rnd(f.n, i) * 6.283, d = rnd(f.n, i + 24) * 26 + 8, out = d + u * 34, back = d * (1 - u) * 2.4;
      px(ctx, ax + Math.cos(a) * out, ay + Math.sin(a) * out * 1.3, 9 - u * 6, `rgba(190,150,255,${1 - u})`);
      px(ctx, bx + Math.cos(a) * back, by + Math.sin(a) * back * 1.3, 6, `rgba(235,220,255,${1 - u * 0.6})`);
    }
    for (let i = 0; i <= 10; i++) { const s = i / 10; if (s > u * 2 - 1 && s < u * 2) px(ctx, ax + (bx - ax) * s, ay + (by - ay) * s, 9, 'rgba(210,180,255,0.8)'); }
    if (f.t < 8) for (const [gx, gy] of [[ax, ay], [bx, by]]) { ctx.fillStyle = `rgba(230,215,255,${1 - f.t / 8})`; ctx.fillRect(snap(gx - 9 + f.t), snap(gy - 45), Math.max(3, 18 - f.t * 2), 78); }
  },
};

// ---- the world itself feels it: whatever is drawn where a blow lands sheds bits of its own colour and shudders ----
const bumps = new Map();
function bumped(ctx, f, x, y) {
  let b = bumps.get(f.n);
  if (!b) {
    const cols = [];
    for (let i = 0; i < 5; i++) {
      const sx = Math.round(x + (rnd(f.n, i) - 0.5) * 40), sy = Math.round(y - 4 - rnd(f.n, i + 5) * 34);
      if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue;
      const [r, g, bl] = ctx.getImageData(sx, sy, 1, 1).data;
      cols.push([r, g, bl]);
    }
    bumps.set(f.n, b = { cols });
    if (bumps.size > 200) bumps.delete(bumps.keys().next().value);
  }
  return b;
}
function bumpAt(ctx, f, x, y, p, cx, cy) {
  if (x < -40 || x > W + 40 || y < -20 || y > H + 60) return;
  const { cols } = bumped(ctx, f, x, y), u = f.t / f.life;
  if (f.t < 14 && (!p || Math.hypot(p.x - cx - x, p.y - cy - y) > 90)) { // the thing there shakes: its own picture, rocked from side to side
    const sx = Math.round(x - 30), sy = Math.round(y - 62), push = Math.round(Math.sin(f.t * 1.7) * (1 - f.t / 14) * 2) * P;
    if (push && sx >= 0 && sy >= 0 && sx + 60 <= W && sy + 62 <= H) for (let row = 0; row < 62; row += 12) { const o = Math.round(push * (1 - row / 62) / P) * P; if (o) ctx.drawImage(ctx.canvas, sx, sy + row, 60, 12, sx + o, sy + row, 60, 12); }
  }
  cols.forEach(([r, g, bl], i) => { // bits flying off it
    for (let j = 0; j < 2; j++) {
      const a = -1.57 + (rnd(f.n, i * 2 + j) - 0.5) * 3, v = 2 + rnd(f.n, i + j * 9 + 20) * 3.4, bx = x + Math.cos(a) * v * f.t, by = y - 24 + Math.sin(a) * v * f.t + 0.22 * f.t * f.t;
      px(ctx, bx, by, j ? 6 : 9, `rgba(${r},${g},${bl},${1 - u * u})`);
      px(ctx, bx - 1, by - 2, 3, `rgba(${Math.min(255, r + 70)},${Math.min(255, g + 70)},${Math.min(255, bl + 70)},${1 - u})`);
    }
  });
}

/** A magic item lying hidden: a stone, the thing turning over it in its own light. Far off, a glint at the screen's edge points the way. */
function relic(ctx, state, s, x, y, clock, me) {
  const move = MOVES[s.id];
  if (!move) return;
  const col = move[3];
  if (me && PASSIVE.has(s.id) && kit(me).with.includes(s.id)) return;
  if (x < -60 || x > W + 60 || y < -90 || y > H + 60) {
    if (!me || Math.hypot(x - W / 2, y - H / 2) > 1900 || kit(me).slots.includes(s.id) || kit(me).with.includes(s.id)) return;
    const a = Math.atan2(y - H / 2, x - W / 2), ex = W / 2 + Math.cos(a) * 250, ey = H / 2 + Math.sin(a) * 210;
    if (Math.sin(clock * 0.08) > -0.3) star(ctx, ex, ey, 12, rgb(col));
    px(ctx, ex + Math.cos(a) * 18, ey + Math.sin(a) * 18, 6, rgb(col, 0.8));
    return;
  }
  const bob = Math.sin(clock * 0.06 + s.x) * 5;
  disc(ctx, x, y + 14, 30, 'rgba(20,20,40,0.35)', 0.35);
  disc(ctx, x, y + 9, 22, 'rgb(88,86,110)', 0.45); disc(ctx, x, y + 5, 18, 'rgb(150,148,176)', 0.45);
  for (let j = 0; j < 78; j += 6) { ctx.fillStyle = rgb(col, 0.32 * (1 - j / 78)); ctx.fillRect(snap(x - 12 + j / 12), snap(y - j), snap(24 - j / 6), 6); }
  const iy = y - 34 + bob;
  disc(ctx, x, iy, 27, rgb(col, 0.25));
  for (let i = 0; i < 8; i++) { const a = i * 0.785 + clock * 0.025; line(ctx, x + Math.cos(a) * 24, iy + Math.sin(a) * 24, x + Math.cos(a) * (i % 2 ? 30 : 37), iy + Math.sin(a) * (i % 2 ? 30 : 37), 3, rgb(col, 0.9)); }
  disc(ctx, x, iy, 19, rgb(col)); disc(ctx, x, iy, 15, 'rgb(22,16,44)');
  icon(ctx, s.id, x, iy);
  for (let i = 0; i < 4; i++) { const u = (clock * 0.7 + i * 25) % 60 / 60; star(ctx, x + Math.sin(i * 2.4 + clock * 0.03) * 26, y - u * 64, 6 * (1 - u), rgb(col, 1 - u)); }
}

// ---- boxes and words ----
function box(ctx, r, edge, fill = 'rgba(14,12,34,0.92)') { ctx.fillStyle = edge; ctx.fillRect(r[0] - 3, r[1] - 3, r[2] + 6, r[3] + 6); ctx.fillStyle = fill; ctx.fillRect(...r); }
const small = (ctx, s, x, y, col = '#fff', k = 1) => drawText(ctx, s, Math.round(x - textWidth(s, k) / 2), y, k, col);

export function hudMoves(ctx, state, player) {
  if ((player.area !== 'planet' && player.area !== 'deck') || player.mini?.id || state.worlds?.Empyrean?.puppet?.cine !== undefined && player.puppet) return;
  const k = kit(player), up = lift(player);
  for (const i of [0, 1]) {
    const r = SLOT(i).map((v, j) => (j === 1 ? v - up : v)), id = k.slots[i], [name, , cool, col] = MOVES[id];
    box(ctx, r, rgb(col));
    icon(ctx, id, r[0] + r[2] / 2, r[1] + 21);
    small(ctx, name, r[0] + r[2] / 2, r[1] + 42);
    drawText(ctx, i ? 'C' : 'Z', r[0] + 5, r[1] + 5, 2, '#ffd65a');
    if (k.cool[i]) { ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(r[0], r[1], r[2], Math.round(r[3] * k.cool[i] / cool)); }
    if (player.puppet) { // his, now
      ctx.fillStyle = 'rgba(20,0,10,0.75)'; ctx.fillRect(r[0], r[1], r[2], r[3]);
      line(ctx, r[0] + 8, r[1] + 8, r[0] + r[2] - 8, r[1] + r[3] - 8, 6, '#c02848'); line(ctx, r[0] + r[2] - 8, r[1] + 8, r[0] + 8, r[1] + r[3] - 8, 6, '#c02848');
      small(ctx, 'TAKEN', r[0] + r[2] / 2, r[1] + 22, '#ff8aa0', 2);
    }
  }
  (k.with ?? []).forEach((id, i) => { // the ones that stay, above your two slots
    const r = [W - 58 - i * 50, H - 116 - up, 44, 42];
    box(ctx, r, rgb(MOVES[id][3]));
    icon(ctx, id, r[0] + 22, r[1] + 21, 4);
  });
  const s = nearSpot(state, player);
  if (s && !admin && MOVES[s.id]) {
    const [name, about, , col, item] = MOVES[s.id], r = [W / 2 - 270, H - 170, 540, 86];
    box(ctx, r, rgb(col));
    small(ctx, `${item ?? 'YOU FOUND'}: ${name}`, W / 2, r[1] + 12, rgb(col), 2);
    small(ctx, about.toUpperCase(), W / 2, r[1] + 40);
    small(ctx, PASSIVE.has(s.id) ? 'PRESS 1 TO TAKE IT. IT TAKES NO SLOT AND NEVER LEAVES YOU.' : k.slots.includes(s.id) ? 'YOU ALREADY HAVE IT' : `PRESS 1 TO TRADE ${MOVES[k.slots[0]][0]}     PRESS 2 TO TRADE ${MOVES[k.slots[1]][0]}`, W / 2, r[1] + 62, '#ffd65a');
  }
  if (!admin) return;
  box(ctx, [50, 30, W - 100, 540], '#ffd65a', 'rgba(8,6,20,0.96)');
  drawText(ctx, 'ADMIN: ABILITIES  (I CLOSES)', 70, 58, 2, '#fff');
  for (const i of [0, 1]) { const r = SLOTPICK(i); box(ctx, r, slot === i ? '#ffd65a' : '#4a4670'); small(ctx, `${i + 1}: ${i ? 'C' : 'Z'} SLOT`, r[0] + r[2] / 2, r[1] + 10); }
  const where = id => Object.keys(HIDDEN).find(p => HIDDEN[p].includes(id)) ?? 'START';
  MOVE_IDS.forEach((id, i) => {
    const r = CELL(i), [name, about, , col] = MOVES[id], on = k.slots.indexOf(id);
    box(ctx, r, on >= 0 ? '#ffd65a' : rgb(col, 0.7));
    icon(ctx, id, r[0] + 26, r[1] + 34, 5);
    drawText(ctx, name, r[0] + 52, r[1] + 8, 2, '#fff');
    drawText(ctx, about.toUpperCase().slice(0, 36), r[0] + 52, r[1] + 34, 1, 'rgb(205,210,240)');
    drawText(ctx, `${where(id).toUpperCase()}${on >= 0 ? `  -  IN SLOT ${on + 1}` : PASSIVE.has(id) ? (kit(player).with.includes(id) ? '  -  WITH YOU' : '  -  STAYS ON') : ''}`, r[0] + 52, r[1] + 52, 1, 'rgb(150,160,210)');
  });
}