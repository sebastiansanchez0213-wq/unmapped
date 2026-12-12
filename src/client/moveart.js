// What the abilities look like (sim/moves.js). Everything is drawn in square pixels on a 3 px grid, the size of the pixels in the
// player's own figure: the slash, the dash's afterimages, the bolts, the hook and its chain, the fire, the lock-on corners, the two
// boxes at the bottom (Z and C), the question beside a hidden item, and the admin's list (I).

import { MOVES, MOVE_IDS, HIDDEN, kit, nearSpot } from '../sim/moves.js';
import { targets } from '../sim/movehits.js';
import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { drawCrewMember } from './outfitart.js';
import { drawText, textWidth } from './pixeltext.js';
import { sfx } from './audio.js';

const P = 3;
let admin = false, slot = 0, hover = null, heard = 0;
const inside = (x, y, [bx, by, bw, bh]) => x >= bx && x < bx + bw && y >= by && y < by + bh;
const SLOT = i => [W - 210 + i * 102, H - 66, 94, 56];
const CELL = i => [130 + (i % 2) * 360, 120 + Math.floor(i / 2) * 96, 340, 84];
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
const SOUND = { slash: ['tip', 70], dash: ['pop', 55], bolt: ['select', 45], hook: ['tip', 50], fireball: ['pop', 70], boom: ['splash', 100], impact: ['glass', 45] };

/** 7 by 7 pictures, one to an ability. */
const ICONS = {
  slash: '....###/...###./..###../.###.../###..../.#...../#......', dash: '#..#.../.#..#../..#..#./...#..#/..#..#./.#..#../#..#...',
  homing: '.##..../####.../.##..##/....####/..##.##/.####../..##...', grapple: '#...#../#...#../.###.../..#..../...#.../....#../.....##',
  fire: '...#.../..##.../..###../.#####./##.####/##..###/.#####.',
};
function icon(ctx, id, x, y, s = 3) {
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
  f.trail.forEach(([wx, wy], i) => { const k = (i + 1) / f.trail.length; disc(ctx, wx - cx, wy - cy - f.lift, 2 + k * 5, `rgba(${110 + k * 90 | 0},${60 + k * 90 | 0},255,${k * 0.7})`); });
  disc(ctx, x, y, 14, 'rgba(150,90,255,0.4)');
  disc(ctx, x, y, 11, 'rgb(52,24,104)');
  disc(ctx, x, y, 8, 'rgb(190,130,255)');
  disc(ctx, x, y, 5, 'rgb(236,214,255)');
  px(ctx, x, y, 3, '#fff');
  const a = f.t * 0.6;
  for (let i = 0; i < 3; i++) px(ctx, x + Math.cos(a + i * 2.09) * 13, y + Math.sin(a + i * 2.09) * 13, 3, '#e8d8ff');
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

const HITS = { slash: ['255,255,255', '150,200,255'], bolt: ['240,224,255', '170,100,255'], hook: ['255,236,190', '220,160,80'], fire: ['255,240,170', '255,120,40'] };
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
    for (const f of all) {
      const x = f.x - cx, y = f.y - cy - (f.lift ?? 0);
      if (f.kind === 'scorch') { const k = 1 - f.t / f.life; disc(ctx, x, y, 17, `rgba(60,30,90,${0.45 * k})`, 0.5); ring(ctx, x, y, 22, 3, `rgba(190,140,255,${0.7 * k})`, 0.5); }
      else if (f.kind === 'burn') burn(ctx, f, x, y, clock);
    }
    return;
  }
  for (const s of state.moveSpots?.[where] ?? []) { // a hidden one: its picture floating in a beam of light
    const x = s.x - cx, y = s.y - cy, bob = Math.sin(clock * 0.06 + s.x) * 5, col = MOVES[s.id]?.[3];
    if (!col || x < -60 || x > W + 60 || y < -90 || y > H + 60) continue;
    disc(ctx, x, y + 8, 18, 'rgba(20,20,40,0.35)', 0.4);
    for (let j = 0; j < 60; j += 6) { ctx.fillStyle = rgb(col, 0.35 * (1 - j / 60)); ctx.fillRect(snap(x - 9), snap(y - j), 18, 6); }
    ring(ctx, x, y + 6, 24 + Math.sin(clock * 0.1) * 3, 3, rgb(col, 0.9), 0.45);
    for (const [r, c] of [[19, rgb(col)], [16, 'rgb(20,16,42)']]) disc(ctx, x, y - 24 + bob, r, c);
    icon(ctx, s.id, x, y - 24 + bob);
  }
  for (const f of all) {
    const x = f.x - cx, y = f.y - cy - (f.lift ?? 0), p = state.players[f.who];
    if (f.kind === 'slash') slash(ctx, f, x, y);
    else if (f.kind === 'dash') dashTrail(ctx, f, cx, cy, p?.outfit);
    else if (f.kind === 'bolt') bolt(ctx, f, x, y, cx, cy);
    else if (f.kind === 'hook' && p) hook(ctx, f, p, cx, cy);
    else if (f.kind === 'fireball') fireball(ctx, f, x, y, cx, cy, clock);
    else if (f.kind === 'boom') boom(ctx, f, x, y);
    else if (f.kind === 'impact') impact(ctx, f, x, y);
    else if (f.kind === 'dust') for (let i = 0; i < 6; i++) { const u = f.t / f.life; disc(ctx, x + (rnd(f.n, i) - 0.5) * (20 + u * 50), y - u * 12 * rnd(f.n, i + 3), 7 * (1 - u) + 2, `rgba(226,216,196,${0.75 * (1 - u)})`); }
  }
  if (me && where === state.landed && me.area === 'planet') {
    const lock = kit(me).lock;
    for (const t of targets(state)) {
      if (t.key !== lock && t.key !== hover) continue;
      const x = t.x - cx, y = t.y - cy - 16;
      brackets(ctx, x, y, t.r + 6, t.key === lock ? '#ff5a6e' : '#ffffff', clock);
      if (t.key === lock) for (let j = 0; j < 3; j++) px(ctx, x, y - t.r - 20 + j * 4, 9 - j * 3, '#ff5a6e');
    }
  }
}

// ---- boxes and words ----
function box(ctx, r, edge, fill = 'rgba(14,12,34,0.92)') { ctx.fillStyle = edge; ctx.fillRect(r[0] - 3, r[1] - 3, r[2] + 6, r[3] + 6); ctx.fillStyle = fill; ctx.fillRect(...r); }
const small = (ctx, s, x, y, col = '#fff', k = 1) => drawText(ctx, s, Math.round(x - textWidth(s, k) / 2), y, k, col);

export function hudMoves(ctx, state, player) {
  if ((player.area !== 'planet' && player.area !== 'deck') || player.mini?.id) return;
  const k = kit(player), up = lift(player);
  for (const i of [0, 1]) {
    const r = SLOT(i).map((v, j) => (j === 1 ? v - up : v)), id = k.slots[i], [name, , cool, col] = MOVES[id];
    box(ctx, r, rgb(col));
    icon(ctx, id, r[0] + r[2] / 2, r[1] + 21);
    small(ctx, name, r[0] + r[2] / 2, r[1] + 42);
    drawText(ctx, i ? 'C' : 'Z', r[0] + 5, r[1] + 5, 2, '#ffd65a');
    if (k.cool[i]) { ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(r[0], r[1], r[2], Math.round(r[3] * k.cool[i] / cool)); }
  }
  const s = nearSpot(state, player);
  if (s && !admin && MOVES[s.id]) {
    const [name, about, , col] = MOVES[s.id], r = [W / 2 - 270, H - 170, 540, 86];
    box(ctx, r, rgb(col));
    small(ctx, `YOU FOUND: ${name}`, W / 2, r[1] + 12, rgb(col), 2);
    small(ctx, about.toUpperCase(), W / 2, r[1] + 40);
    small(ctx, k.slots.includes(s.id) ? 'YOU ALREADY HAVE IT' : `PRESS 1 TO TRADE ${MOVES[k.slots[0]][0]}     PRESS 2 TO TRADE ${MOVES[k.slots[1]][0]}`, W / 2, r[1] + 62, '#ffd65a');
  }
  if (!admin) return;
  box(ctx, [100, 30, W - 200, 400], '#ffd65a', 'rgba(8,6,20,0.96)');
  drawText(ctx, 'ADMIN: ABILITIES  (I CLOSES)', 130, 58, 2, '#fff');
  for (const i of [0, 1]) { const r = SLOTPICK(i); box(ctx, r, slot === i ? '#ffd65a' : '#4a4670'); small(ctx, `${i + 1}: ${i ? 'C' : 'Z'} SLOT`, r[0] + r[2] / 2, r[1] + 10); }
  const where = id => Object.keys(HIDDEN).find(p => HIDDEN[p].includes(id)) ?? 'START';
  MOVE_IDS.forEach((id, i) => {
    const r = CELL(i), [name, about, , col] = MOVES[id], on = k.slots.indexOf(id);
    box(ctx, r, on >= 0 ? '#ffd65a' : rgb(col, 0.7));
    icon(ctx, id, r[0] + 30, r[1] + 42, 6);
    drawText(ctx, name, r[0] + 62, r[1] + 14, 2, '#fff');
    drawText(ctx, about.toUpperCase().slice(0, 44), r[0] + 62, r[1] + 42, 1, 'rgb(205,210,240)');
    drawText(ctx, `${where(id).toUpperCase()}${on >= 0 ? `  -  IN SLOT ${on + 1}` : ''}`, r[0] + 62, r[1] + 62, 1, 'rgb(150,160,210)');
  });
}