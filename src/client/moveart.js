// What the abilities look like (sim/moves.js): the hidden items glinting on the ground, everything in the air, the two boxes at the bottom
// (Z and C), the swap question, and the admin's list (I). Square pixels only.

import { MOVES, MOVE_IDS, HIDDEN, kit, nearSpot } from '../sim/moves.js';
import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { drawText, textWidth } from './pixeltext.js';
import { sfx } from './audio.js';

let admin = false, slot = 0;
const inside = (x, y, [bx, by, bw, bh]) => x >= bx && x < bx + bw && y >= by && y < by + bh;
const SLOT = i => [W - 210 + i * 102, H - 66, 94, 56];
const lift = player => (player.area === 'deck' ? 86 : 0); // aboard, the boxes sit above the prompt bar and the deck's plan
const CELL = i => [58 + (i % 4) * 213, 96 + Math.floor(i / 4) * 58, 204, 50];
const SLOTPICK = i => [590 + i * 130, 52, 120, 30];
const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

/** Keys and clicks. Returns the commands, and takes the keys it used. */
export function moveInput(input, state, player) {
  const out = [], { pressed } = input;
  if ((player.area !== 'planet' && player.area !== 'deck') || player.mini?.id) { admin = false; return out; }
  const up = lift(player);
  if (pressed.has('i')) { admin = !admin; sfx(admin ? 'open' : 'close', 60); }
  if (admin) {
    if (pressed.has('escape')) admin = false;
    if (pressed.has('1')) slot = 0;
    if (pressed.has('2')) slot = 1;
    for (const { x, y } of input.clicks) {
      for (const i of [0, 1]) if (inside(x, y, SLOTPICK(i))) slot = i;
      const k = MOVE_IDS.findIndex((_, i) => inside(x, y, CELL(i)));
      if (k >= 0) { out.push({ type: 'moveAdmin', id: MOVE_IDS[k], slot }); sfx('select', 60); }
    }
    return out;
  }
  if (nearSpot(state, player)) for (const i of [0, 1]) if (pressed.has(String(i + 1))) { out.push({ type: 'moveSwap', slot: i }); sfx('glint', 80); }
  for (const [i, key] of [[0, 'z'], [1, 'c']]) {
    const clicked = input.clicks.some(c => inside(c.x, c.y + up, SLOT(i)));
    if (pressed.has(key) || clicked) { out.push({ type: 'move', slot: i }); if (!kit(player).cool[i]) sfx(kit(player).slots[i] === 'dash' ? 'pop' : 'tip', 45); }
  }
  return out;
}
export const moveMenuUp = () => admin;

/** A block of square pixels, centred. */
const px = (ctx, x, y, s, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s); };
/** A ring made of square pixels. */
const ring = (ctx, x, y, r, s, col, squash = 0.6, n = 36) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283; px(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r * squash, s, col); } };

// 7 by 7 pictures, one to an ability
const ICONS = {
  slash: '....##./...##../..##.../.##..../##...../#....../......', dash: '..#..#./...#..#/....#../###.##./....#../...#..#/..#..#.',
  homing: '.##..../#..#.../.##..##/....#..#/..##.##/.#..#../..##...', fire: '...#.../..##.../..###../.#####./##.####/##..###/.#####.',
  water: '...#.../...#.../..###../.#####./##.####/##..###/.#####.', earth: '......./...#.../..###../..####./.#####./#######/#######',
  air: '.####../#...#../....#../######./....#../#...#../.###...', blink: '#..#..#/.#.#.#./..###../###.###/..###../.#.#.#./#..#..#',
  spin: '..####./.#....#/#..#..#/#.###.#/#..#..#/.#...../..###..', pound: '..###../..###../#######/.#####./..###../...#.../#######',
  boomerang: '###..../####.../.###.../..##.../..##.../..###../...##..', spark: '...###./..###../.###.../######./..###../.##..../##.....',
  shards: '#..#..#/#..#..#/.#.#.#./.#.#.#./..###../..###../...#...', lantern: '..###../...#.../.#####./#.###.#/#.###.#/.#####./..###..',
  snag: '#######/.#...#./..#.#../...#.../..#.#../.#.#.#./#######', well: '..###../.#...#./#.###.#/#.#.#.#/#.#...#/.#.###./..#....',
  frost: '...#.../.#.#.#./..###../###.###/..###../.#.#.#./...#...', meteor: '#....../.#.#.../..#.#../...###./..#####/...####/....##.',
  vines: '..#..../..##.#./...##../.#.#.../.##..../...#.#./...##..', echo: '.##.##./#..#..#/#..#..#/#..#..#/#..#..#/#..#..#/.##.##.',
  orbit: '...#.../..###../...#.../......./.#...#./###.###/.#...#.', grapple: '#...#../#...#../.###.../..#..../...#.../....#../.....##',
  bubble: '..###../.#...#./#.#...#/#.....#/#.....#/.#...#./..###..', tornado: '#######/.#####./..####./..###../...##../...#.../..#....',
  starfall: '#....../.#...#./..#.###/.....#./..#..../.###.#./..#...#', mine: '...#.../.#.#.#./..###../######./..###../.#.#.#./...#...',
  swarm: '.#...../.....#./...#.../#....../....#../.#....#/...#...', quake: '##...../.##..../..##.../.##..../..###../....##./.....##',
  rainbow: '..###../.#...#./#.###.#/#.#.#.#/#.#.#.#/......./.......', thunder: '.#####./#######/.#####./...##../..##.../...#.../..#....',
  mirror: '##...##/##.#.##/##.#.##/...#.../##.#.##/##.#.##/##...##', beam: '#...#.../.#..#../..###../#######/..###../.#.#.#./#..#..#',
};
function icon(ctx, id, x, y) {
  ctx.fillStyle = rgb(MOVES[id][3]);
  ICONS[id].split('/').forEach((row, j) => { for (let i = 0; i < 7; i++) if (row[i] === '#') ctx.fillRect(Math.round(x) - 10 + i * 3, Math.round(y) - 10 + j * 3, 3, 3); });
}
/** Items lying about, and everything in the air. */
export function drawMoves(ctx, state, cx, cy, clock, where = state.landed) {
  for (const s of state.moveSpots?.[where] ?? []) {
    const x = s.x - cx, y = s.y - cy, bob = Math.sin(clock * 0.06 + s.x) * 4;
    if (x < -40 || x > W + 40 || y < -60 || y > H + 40) continue;
    ctx.fillStyle = 'rgba(20,20,40,0.3)'; ctx.fillRect(x - 10, y + 6, 20, 5);
    for (let i = 0; i < 4; i++) { const a = clock * 0.04 + i * 1.57; px(ctx, x + Math.cos(a) * 18, y - 10 + bob + Math.sin(a) * 10, 3, 'rgba(255,255,255,0.8)'); }
    ctx.fillStyle = 'rgb(20,18,44)'; ctx.fillRect(x - 13, y - 23 + bob, 26, 26);
    icon(ctx, s.id, x, y - 10 + bob);
  }
  for (const f of state.moveFx ?? []) {
    if (f.on !== where) continue;
    const x = f.x - cx, y = f.y - cy, u = f.t / f.life, kind = f.kind;
    if (kind === 'slash') { const a0 = Math.atan2(f.dy, f.dx); for (let i = -8; i <= 8; i++) { const a = a0 + i * 0.14; for (let r = 46; r <= 70; r += 8) if (Math.abs(i) < 9 - u * 6) px(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r, r > 60 ? 6 : 4, r > 60 ? '#fff' : 'rgba(180,210,255,0.8)'); } }
    else if (kind === 'streak') for (let i = 0; i < 10; i++) px(ctx, x + f.dx * i * 19, y + f.dy * i * 19 + (i % 3 - 1) * 6, 8 - u * 6, `rgba(190,225,255,${(1 - u) * (i / 10 + 0.2)})`);
    else if (kind === 'spin') for (let i = 0; i < 3; i++) ring(ctx, x, y, 50 + i * 26 + u * 40, 6 - i, `rgba(255,250,190,${1 - u})`, 0.65, 40);
    else if (kind === 'homing') { px(ctx, x - f.vx * 2, y - f.vy * 2, 5, 'rgba(160,90,220,0.6)'); px(ctx, x - f.vx, y - f.vy, 7, 'rgb(190,120,255)'); px(ctx, x, y, 9, 'rgb(220,180,255)'); px(ctx, x, y, 4, '#fff'); }
    else if (kind === 'shard') { px(ctx, x - f.vx, y - f.vy, 4, 'rgb(120,190,230)'); px(ctx, x, y, 7, 'rgb(200,240,255)'); px(ctx, x + 1, y - 1, 3, '#fff'); }
    else if (kind === 'boomerang') { const a = f.t * 0.7; for (let i = 0; i < 4; i++) { px(ctx, x + Math.cos(a) * i * 5, y + Math.sin(a) * i * 5, 7, 'rgb(230,170,60)'); px(ctx, x + Math.cos(a + 2) * i * 5, y + Math.sin(a + 2) * i * 5, 7, 'rgb(255,220,110)'); } }
    else if (kind === 'fire') for (const [tx, ty] of f.trail ?? []) for (let i = 0; i < 4; i++) { const h = (clock * 1.6 + tx + i * 9) % 26; px(ctx, tx - cx + (i - 1.5) * 9, ty - cy + 20 - h, 9 - h / 4, h < 9 ? 'rgba(255,230,120,0.95)' : h < 18 ? 'rgba(255,130,40,0.9)' : 'rgba(180,50,40,0.6)'); }
    else if (kind === 'wave') for (let i = -7; i <= 7; i++) { const wx = x - f.dy * i * 13, wy = y + f.dx * i * 13, back = Math.abs(i) * 2.5; px(ctx, wx - f.dx * back, wy - f.dy * back, 14, `rgba(70,170,240,${0.85 - u * 0.5})`); px(ctx, wx - f.dx * (back - 7), wy - f.dy * (back - 7), 6, 'rgba(230,250,255,0.9)'); }
    else if (kind === 'rocks') for (let i = 0; i < 10; i++) { const a = i * 0.628, h = Math.min(1, f.t / 8) * (1 - Math.max(0, u - 0.7) * 3) * 30, rx = x + Math.cos(a) * 90, ry = y + Math.sin(a) * 56 + 20; for (let j = 0; j < h; j += 6) px(ctx, rx, ry - j, 18 - j * 0.4, j > h - 8 ? 'rgb(206,170,120)' : 'rgb(130,96,66)'); }
    else if (kind === 'gust') for (let i = 0; i < 14; i++) { const d = 30 + u * 200 + (i % 4) * 14, a = Math.atan2(f.dy, f.dx) + (i - 7) * 0.09; ctx.fillStyle = `rgba(235,255,250,${1 - u})`; ctx.fillRect(Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d), 12, 3); }
    else if (kind === 'puff') for (let i = 0; i < 10; i++) px(ctx, x + Math.cos(i) * u * 50, y + Math.sin(i * 2.3) * u * 34, 9 - u * 7, `rgba(170,130,255,${1 - u})`);
    else if (kind === 'pound') { if (f.t < 24) { ctx.fillStyle = 'rgba(20,20,40,0.35)'; ctx.fillRect(x - 20 - f.t, y + 20, 40 + f.t * 2, 8); for (let i = 0; i < 4; i++) px(ctx, x + (i - 1.5) * 8, y - 70 + f.t * 3, 6, '#e8d0a8'); } else { const v = (f.t - 24) / 10; ring(ctx, x, y + 20, 40 + v * 160, 9, `rgba(214,180,130,${1 - v})`, 0.45); } }
    else if (kind === 'spark') for (let i = 1; i < f.chain.length; i++) { const [ax, ay] = f.chain[i - 1], [bx, by] = f.chain[i]; for (let j = 0; j <= 14; j++) { const t = j / 14, jag = j % 14 ? ((j * 37 + f.t * 13 + i) % 7 - 3) * 6 : 0; px(ctx, ax + (bx - ax) * t - cx + jag, ay + (by - ay) * t - cy - jag, 6, j % 2 ? '#fff' : 'rgb(255,236,80)'); } }
    else if (kind === 'lantern') { if (f.t < 48) { const lift = f.t < 30 ? Math.sin(f.t / 30 * Math.PI) * 90 : 0; px(ctx, x, y - lift, 16, 'rgb(120,80,30)'); px(ctx, x, y - lift, 12, f.t % 8 < 4 ? '#ffe27a' : '#fff6c8'); } else { const v = (f.t - 48) / 12; for (let i = 0; i < 3; i++) ring(ctx, x, y, 30 + v * 130 - i * 16, 10 - i * 2, `rgba(255,${230 - i * 50},110,${1 - v})`, 0.7); } }
    else if (kind === 'snag') { ring(ctx, x, y - 14, 34, 4, 'rgba(120,235,200,0.9)', 1, 24); const a = f.t * 0.05; for (let i = 0; i < 5; i++) px(ctx, x + Math.cos(a) * i * 6, y - 14 + Math.sin(a) * i * 6, 4, '#d8fff0'); }
    else if (kind === 'well') for (let i = 0; i < 26; i++) { const r = (130 - (f.t * 3 + i * 17) % 130), a = i + f.t * 0.14; px(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.6, 4 + r / 30, i % 3 ? 'rgb(130,90,210)' : 'rgb(220,190,255)'); }
    else if (kind === 'frost') for (let i = 0; i < 40; i++) { const a = i * 0.157 * 4, r = u * 210 * (0.6 + (i % 5) / 10); px(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.65, 8 - u * 4, i % 3 ? `rgba(190,240,255,${1 - u})` : `rgba(255,255,255,${1 - u})`); }
    else if (kind === 'meteor') { if (f.t < 40) { const v = 1 - f.t / 40; ring(ctx, x, y, 60, 4, 'rgba(255,90,60,0.8)', 0.5, 24); for (let i = 0; i < 6; i++) px(ctx, x + v * 220 + i * 9, y - v * 420 - i * 16, 26 - i * 4, i ? 'rgba(255,140,50,0.75)' : 'rgb(120,60,50)'); } else { const v = (f.t - 40) / 16; for (let i = 0; i < 3; i++) ring(ctx, x, y, v * 170 - i * 18, 12 - i * 3, `rgba(255,${160 - i * 40},50,${1 - v})`, 0.55); } }
    else if (kind === 'vines') for (let i = 0; i < 9; i++) { const a = i * 0.7, rx = Math.cos(a) * 60, h = Math.min(1, f.t / 14) * (30 + (i % 3) * 10); for (let j = 0; j < h; j += 5) px(ctx, x + rx + Math.sin(j * 0.2 + i + clock * 0.04) * 6, y + Math.sin(a) * 30 - j, 6, j > h - 8 ? 'rgb(170,240,140)' : 'rgb(50,140,80)'); }
    else if (kind === 'echo') { if (f.t < 34) { for (let j = 0; j < 48; j += 6) for (let i = -12; i <= 12; i += 6) if ((i + j + f.t) % 12) px(ctx, x + i, y - 22 + j, 5, 'rgba(160,200,255,0.55)'); } else ring(ctx, x, y, (f.t - 34) * 14, 8, `rgba(190,220,255,${1 - (f.t - 34) / 11})`); }
    else if (kind === 'line') { for (let j = 0; j <= 30; j++) px(ctx, x + (f.tx - f.x) * j / 30, y + (f.ty - f.y) * j / 30, 4, j % 2 ? 'rgb(220,200,170)' : 'rgb(150,120,90)'); px(ctx, f.tx - cx, f.ty - cy, 10, '#e8e0d0'); }
    else if (kind === 'bubble') { ring(ctx, x, y, 62 + Math.sin(f.t * 0.2) * 3, 6, 'rgba(150,225,255,0.85)', 1, 48); ring(ctx, x, y, 54, 3, 'rgba(255,255,255,0.4)', 1, 32); px(ctx, x - 30, y - 38, 10, 'rgba(255,255,255,0.9)'); }
    else if (kind === 'tornado') for (let i = 0; i < 9; i++) { const w = 12 + i * 8; ring(ctx, x + Math.sin(f.t * 0.3 + i) * 6, y - i * 14, w, 6, i % 2 ? 'rgba(200,220,215,0.85)' : 'rgba(150,175,175,0.75)', 0.3, 14); px(ctx, x + Math.cos(f.t * 0.5 + i * 2) * w, y - i * 14, 6, '#fff'); }
    else if (kind === 'stars') for (let i = 0; i < 8; i++) { const v = ((f.t + i * 10) % 30) / 30, sx = x + Math.cos(i * 2.4) * (40 + i * 11), sy = y + Math.sin(i * 1.9) * 60; const hy = sy - (1 - v) * 260; px(ctx, sx + (1 - v) * 40, hy - 14, 5, 'rgba(255,230,150,0.5)'); ctx.fillStyle = '#fff0a0'; ctx.fillRect(Math.round(sx) - 9, Math.round(hy) - 2, 18, 4); ctx.fillRect(Math.round(sx) - 2, Math.round(hy) - 9, 4, 18); px(ctx, sx, hy, 6, '#fff'); }
    else if (kind === 'mine') { px(ctx, x, y + 18, 20, 'rgb(90,30,60)'); px(ctx, x, y + 15, 12, f.t % 20 < 10 ? 'rgb(255,110,160)' : 'rgb(255,200,220)'); }
    else if (kind === 'flies') for (let i = 0; i < 18; i++) { const a = i * 1.7 + clock * 0.09 * (i % 2 ? 1 : -1), r = 14 + (i * 7) % 40; const fx2 = x + Math.cos(a) * r, fy = y + Math.sin(a * 1.3) * r * 0.6; px(ctx, fx2, fy, 9, 'rgba(190,255,110,0.3)'); px(ctx, fx2, fy, 4, '#eaffb0'); }
    else if (kind === 'quake') for (let d = 30; d < Math.min(480, f.t * 40); d += 14) { const jag = ((d * 13) % 5 - 2) * 7, qx = x + f.dx * d - f.dy * jag, qy = y + 20 + f.dy * d + f.dx * jag; px(ctx, qx, qy, 14, 'rgb(60,36,24)'); px(ctx, qx, qy - 8 - (f.t < 20 ? 8 : 0), 7, 'rgb(214,170,120)'); }
    else if (kind === 'rainbow') for (let j = 0; j <= 34; j++) for (let b = 0; b < 4; b++) px(ctx, x + (f.tx - f.x) * j / 34 - f.dy * 0, y + (f.ty - f.y) * j / 34 - 12 + b * 8, 8 - u * 5, ['rgb(255,90,120)', 'rgb(255,200,80)', 'rgb(110,230,130)', 'rgb(110,170,255)'][(b + Math.floor(clock * 0.2)) % 4]);
    else if (kind === 'thunder') { if (f.t < 6) { ctx.fillStyle = `rgba(255,255,220,${0.5 - f.t * 0.08})`; ctx.fillRect(0, 0, W, H); } for (let i = 0; i < 8; i++) { const an = i * 0.785; for (let r = 30; r < 60 + u * 340; r += 12) px(ctx, x + Math.cos(an) * r + ((r / 12) % 2 ? 8 : -8), y + Math.sin(an) * r * 0.65, 7 - u * 4, i % 2 ? `rgba(255,240,90,${1 - u})` : `rgba(255,255,255,${1 - u})`); } }
    else if (kind === 'mirror') for (const d of [-1, 1]) { const mx = x - f.dy * d * u * 210, my = y + f.dx * d * u * 210; for (let j = 0; j < 48; j += 6) for (let i = -12; i <= 12; i += 6) px(ctx, mx + i, my - 22 + j, 5, `rgba(200,230,255,${0.8 - u * 0.6})`); px(ctx, mx, my - 22, 14, 'rgba(255,255,255,0.9)'); }
    else if (kind === 'orbit') for (let i = 0; i < 3; i++) { const a = f.t * 0.12 + i * 2.09, ox = x + Math.cos(a) * 80, oy = y + Math.sin(a) * 55; px(ctx, ox, oy, 15, 'rgb(190,70,140)'); px(ctx, ox, oy, 10, 'rgb(255,160,214)'); px(ctx, ox - 2, oy - 2, 4, '#fff'); }
    else if (kind === 'beam') for (let d = 30; d < 540; d += 8) { const w = (26 - u * 22) * (1 + 0.2 * Math.sin(d * 0.2 + clock)); px(ctx, x + f.dx * d, y + f.dy * d, w, `rgba(255,236,140,${0.8 - u * 0.5})`); px(ctx, x + f.dx * d, y + f.dy * d, w * 0.45, 'rgba(255,255,255,0.95)'); }
  }
}

function box(ctx, r, edge, fill = 'rgba(14,12,34,0.92)') { ctx.fillStyle = edge; ctx.fillRect(r[0] - 3, r[1] - 3, r[2] + 6, r[3] + 6); ctx.fillStyle = fill; ctx.fillRect(...r); }
const small = (ctx, s, x, y, col = '#fff', k = 1) => drawText(ctx, s, Math.round(x - textWidth(s, k) / 2), y, k, col);

/** The two ability boxes, the question by a hidden item, and the admin's list. */
export function hudMoves(ctx, state, player) {
  if ((player.area !== 'planet' && player.area !== 'deck') || player.mini?.id) return;
  const k = kit(player), up = lift(player);
  for (const i of [0, 1]) {
    const r = SLOT(i).map((v, j) => (j === 1 ? v - up : v)), id = k.slots[i], [name, , cool, col] = MOVES[id];
    box(ctx, r, rgb(col));
    icon(ctx, id, r[0] + r[2] / 2, r[1] + 20);
    small(ctx, name.length > 14 ? name.slice(0, 14) : name, r[0] + r[2] / 2, r[1] + 42);
    drawText(ctx, i ? 'C' : 'Z', r[0] + 5, r[1] + 5, 2, '#ffd65a');
    if (k.cool[i]) { ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(r[0], r[1], r[2], Math.round(r[3] * k.cool[i] / cool)); }
  }
  const s = nearSpot(state, player);
  if (s && !admin) {
    const [name, about, , col] = MOVES[s.id], r = [W / 2 - 270, H - 170, 540, 86];
    box(ctx, r, rgb(col));
    small(ctx, `YOU FOUND: ${name}`, W / 2, r[1] + 12, rgb(col), 2);
    small(ctx, about.toUpperCase(), W / 2, r[1] + 40);
    small(ctx, k.slots.includes(s.id) ? 'YOU ALREADY HAVE IT' : `PRESS 1 TO TRADE ${MOVES[k.slots[0]][0]}     PRESS 2 TO TRADE ${MOVES[k.slots[1]][0]}`, W / 2, r[1] + 62, '#ffd65a');
  }
  if (!admin) return;
  box(ctx, [50, 30, W - 100, 560], '#ffd65a', 'rgba(8,6,20,0.96)');
  drawText(ctx, 'ADMIN: ABILITIES  (I CLOSES)', 70, 54, 2, '#fff');
  for (const i of [0, 1]) { const r = SLOTPICK(i); box(ctx, r, slot === i ? '#ffd65a' : '#4a4670'); small(ctx, `${i + 1}: ${i ? 'C' : 'Z'} SLOT`, r[0] + r[2] / 2, r[1] + 10); }
  const where = id => Object.keys(HIDDEN).find(p => HIDDEN[p].includes(id)) ?? 'START';
  MOVE_IDS.forEach((id, i) => {
    const r = CELL(i), [name, , , col] = MOVES[id], on = k.slots.indexOf(id);
    box(ctx, r, on >= 0 ? '#ffd65a' : rgb(col, 0.7));
    icon(ctx, id, r[0] + 24, r[1] + 25);
    drawText(ctx, name, r[0] + 46, r[1] + 11, 2, '#fff');
    drawText(ctx, `${where(id).toUpperCase()}${on >= 0 ? `  -  IN SLOT ${on + 1}` : ''}`, r[0] + 46, r[1] + 34, 1, 'rgb(170,180,220)');
  });
}