// The Auction Moon's pictures: the cloud city's stands, crowd, landmarks and signs (the ground itself is cityart.js).
// Everything is in 3-dot pixels. Drawing only; no circles anywhere.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { MW, MH, SHOPS, DOOR_SHOPS, FRONTS, RUNS, WALKERS, walkerAt, hash, START_MARKS, QUARTERS, quarterAt, LANDMARKS, EXCHANGE, underOf } from '../sim/auction.js';
import { HATCHES, SEWER_LADDER, SEWER_HATCH, ENGINE_LADDER, ENGINE_DESK } from '../sim/city.js';
import { LOOKS, drift, landmark } from './auctionquarters.js';
import { drawSky } from './skyart.js';
import { standingMall, mallSound } from './mallart.js';
import { SIZE, citySquare, paintEngine, cloudPerson, soften, soften3, cityChart } from './cityart.js';
import { rgb } from './g.js';
import { textWidth } from './pixeltext.js';
import { apart } from './apart.js';
import { flatIcon } from './auctionicons.js';
import { inShop, paintRoom, standingRoom, shadeRoom } from './auctionextra.js';
import { paintHall, standingHall, shadeHall, exchangeOutside } from './exchangeart.js';
import { inHall } from '../sim/exchange.js';
import { ROOMS, roomOf } from '../sim/auction.js';

const P = 3;
const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const pick = (list, a, b) => list[Math.floor(hash(a, b) * list.length)];
const NEON = ['#4ab8f0', '#50e0e0', '#f0c860', '#7888f8', '#c878e0', '#60d0a0', '#90a8ff'];
const CREAM = '#b8c8f0', DARK = '#080c22', WOOD = '#2c3870', TRIM = '#4c64b0', GOLD = '#e8c060', GLASS = '#80e0e8';
const CRIES = ['FRESH! STILL HUMMING!', 'TWO FOR ONE DAY!', 'YOU LOOK HUNGRY!', 'NEVER USED, MOSTLY!', 'CHEAP! TOO CHEAP!', 'HOT NOODLES!', 'BOLTS! BEST BOLTS!',
  'COME, COME, COME!', 'I HAVE YOUR SIZE!', 'LAST ONE! (TEN LEFT)', 'AIR BY THE ARMFUL!', 'FIVE OF US SAY YES!'];

const painter = (ctx, s) => (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x) * s, Math.round(y) * s, Math.round(w) * s, Math.round(h) * s); };
/** A striped awning, w wide, with a scalloped hem. */
function awning(R, x, y, w, deep, col) {
  R(x - 1, y - 1, w + 2, deep + 2, DARK);
  for (let k = 0; k < w; k += 6) {
    const c = k % 12 ? CREAM : col, n = Math.min(6, w - k);
    R(x + k, y, n, deep, c); R(x + k + 1, y + deep + 1, n - 2, 2, c);
  }
  R(x, y, w, 1, '#ffffff55'); R(x, y + deep - 2, w, 2, '#00000022');
}
/** Sign writing: little broken strokes, a script nobody here needs to read. */
function sign(R, seed, x, y, col) {
  const n = 3 + Math.floor(hash(seed, 8) * 4);
  for (let k = 0; k < n; k++) for (let b = 0; b < 15; b++) if (hash(seed + k * 7, b) < 0.55) R(x - n * 2 + k * 4 + (b % 3), y + Math.floor(b / 3), 1, 1, col);
}
/** What lies on the counter. */
function goods(R, s, x, y) {
  if (s.kind === 'jobs') { for (let k = 0; k < 3; k++) { R(x + k * 4, y + 2 + (k % 2), 4, 6, '#c89a60'); R(x + k * 4 + 1, y + 2 + (k % 2), 1, 6, '#e04050'); } return; }
  if (s.kind === 'buyer') { R(x + 1, y + 7, 11, 1, '#ffd650'); R(x + 6, y + 2, 1, 6, '#ffd650'); R(x, y + 4, 4, 2, '#70d8e8'); R(x + 9, y + 4, 4, 2, '#e88ab0'); return; }
  flatIcon(R, s.good, x, y);
}

const shopsAt = new Map(DOOR_SHOPS.map(s => [`${s.x},${s.y}`, { room: s.room, colour: ROOMS[s.room][1] }]));
const shopAt = f => shopsAt.get(`${f.x},${f.y}`);
export function paintAuction(g, ws, cx, cy) {
  if (inHall(cx + W / 2)) return paintHall(g, cx, cy);
  if (inShop(cx) && !underOf(cx + W / 2, cy + H / 2)) return paintRoom(g, cx, cy);
  const ctx = g.ctx, was = ctx.imageSmoothingEnabled, under = underOf(cx + W / 2, cy + H / 2);
  ctx.imageSmoothingEnabled = false;
  if (under === 2) paintEngine(ctx, cx, cy, ws.clock);
  else {
    if (under === 1) { ctx.fillStyle = '#1c2444'; ctx.fillRect(0, 0, W, H); }
    else drawSky(ctx, cx, cy, ws.clock, quarterAt(cx + W / 2, cy + H / 2));
    for (let ay = Math.floor(cy / SIZE); ay <= Math.floor((cy + H) / SIZE); ay++) for (let ax = Math.floor(cx / SIZE); ax <= Math.floor((cx + W) / SIZE); ax++) {
      if (!under && (ax < 0 || ay < 0 || ax * SIZE >= MW || ay * SIZE >= MH)) continue;
      ctx.drawImage(citySquare(ax, ay, shopAt), ax * SIZE - cx, ay * SIZE - cy, SIZE, SIZE);
    }
  }
  ctx.imageSmoothingEnabled = was;
}

/** A shop keeper, a passer-by or a player of games: one of the cloud people. (x, y) is under them. */
const whole = (ctx, x, y, k, clock) => cloudPerson(ctx, x, y, k, clock);
const marks = new Map();
function markPicture(art, frame) {
  const key = `${art} ${frame}`;
  return marks.get(key) ?? marks.set(key, soften(landmark(art, frame))).get(key);
}
// ---- the stands, and everyone ----
const stands = new Map();
/** Jars, a crate or a sack: the clutter round a stand. */
function clutter(R, seed, x, y) {
  const kind = Math.floor(hash(seed, 31) * 3), col = pick(NEON, seed, 32);
  if (kind === 0) { R(x - 1, y - 9, 9, 10, DARK); R(x, y - 8, 7, 8, WOOD); R(x, y - 8, 7, 1, TRIM); R(x, y - 4, 7, 1, DARK); R(x + 3, y - 8, 1, 8, '#2e2050'); R(x + 1, y - 11, 2, 2, col); R(x + 4, y - 11, 2, 2, col); }
  else if (kind === 1) { R(x, y - 11, 7, 12, DARK); R(x + 1, y - 10, 5, 10, '#3c78a8'); R(x + 1, y - 10, 1, 9, '#80c8e8'); R(x + 1, y - 13, 5, 3, DARK); R(x + 2, y - 12, 3, 2, GOLD); R(x + 2, y - 6, 3, 3, col); }
  else { R(x, y - 7, 9, 8, DARK); R(x + 1, y - 6, 7, 6, '#7868a8'); R(x + 2, y - 9, 5, 3, DARK); R(x + 3, y - 8, 3, 2, '#7868a8'); R(x + 2, y - 5, 1, 4, '#a898d8'); R(x + 3, y - 10, 1, 2, GOLD); }
}
/** A stand, its own width and height: on the far side a roofed stall, on the near side a low table (so nobody is hidden). */
function stand(s) {
  if (stands.has(s.i)) return stands.get(s.i);
  const far = s.side < 0, w = s.w, h = far ? s.h : 22 + (s.h - 46) / 2 | 0, c = canvasOf((w + 26) * P, (h + 8) * P);
  const build = LOOKS[quarterAt(s.x, s.y)].wall, WOOD = build[0], TRIM = build[1];
  const R = painter(c.getContext('2d'), P), cloths = LOOKS[quarterAt(s.x, s.y)].awning, col = pick(cloths, s.i, 9), col2 = pick(cloths, s.i, 10), x = 13, table = far ? h - 17 : 5, low = far ? 17 : h - 6;
  if (far) {
    for (const sy of [22, 32]) { // shelves of jars
      if (sy > table - 6) break;
      for (const [from, to] of [[x + 3, x + 12], [x + w - 12, x + w - 3]]) {
        R(from, sy, to - from, 1, TRIM);
        for (let k = from + 1; k + 2 < to; k += 4) { const tall = 3 + Math.floor(hash(k, sy + s.i) * 3); R(k, sy - tall, 3, tall, pick(NEON, k + s.i, sy)); R(k, sy - tall, 1, tall, '#ffffff66'); R(k + 1, sy - tall - 1, 1, 1, CREAM); }
      }
    }
    for (const px of [x + 1, x + w - 3]) { R(px - 1, 8, 4, h - 8, DARK); R(px, 8, 2, h - 8, WOOD); R(px, 8, 1, h - 8, TRIM); }
    const roof = Math.floor(hash(s.i, 12) * 3);
    if (roof === 0) awning(R, x, 3, w, 9, col);
    else if (roof === 1) for (let k = 0; k < 3; k++) awning(R, x + 8 - k * 4, 2 + k * 3, w - 16 + k * 8, 3, col); // a peaked tent
    else { R(x - 1, 2, w + 2, 13, DARK); R(x, 3, w, 11, col); R(x + 1, 4, w - 2, 1, GOLD); R(x + 1, 12, w - 2, 1, GOLD); sign(R, s.i, x + (w >> 1), 6, CREAM); }
    for (let k = 1; k < w - 2; k += 4) { R(x + k, 15, 2, 1, GOLD); R(x + k, 16, 1, 1, GOLD); } // the fringe
    for (const lx of [x - 4, x + w - 2]) { R(lx + 2, 12, 1, 4, DARK); R(lx - 1, 15, 8, 10, '#f0a04022'); R(lx, 16, 6, 8, DARK); R(lx + 1, 17, 4, 6, lx % 2 ? '#f07888' : '#f0b860'); R(lx + 2, 18, 2, 3, '#fff2c0'); R(lx + 2, 24, 2, 3, GOLD); } // lanterns
    if (s.i % 2) for (let k = 14; k < w - 12; k += 10) { R(x + k, 16, 1, 4, DARK); R(x + k - 2, 20, 5, 6, DARK); R(x + k - 1, 21, 3, 4, pick(NEON, k, s.i)); R(x + k - 1, 21, 1, 2, '#ffffff88'); } // things hung up
  }
  R(x - 2, table - 1, w + 4, low + 2, DARK); R(x - 1, table, w + 2, 3, TRIM); R(x - 1, table, w + 2, 1, '#ffffff77'); R(x, table + 3, w, low - 3, WOOD);
  for (let k = 6; k < w - 2; k += 7) R(x + k, table + 3, 1, low - 3, '#00000055');
  const cloth = low - 7;
  if (cloth > 2) { // a cloth over the front, hemmed and patterned
    const cw = Math.floor(w * 0.6), cx = x + ((w - cw) >> 1);
    R(cx - 1, table + 2, cw + 2, cloth + 2, DARK); R(cx, table + 3, cw, cloth, col2); R(cx, table + 3, cw, 1, GOLD); R(cx, table + 2 + cloth, cw, 1, GOLD);
    for (let k = 3; k < cw - 3; k += 7) { const my = table + 3 + (cloth >> 1); R(cx + k, my - 1, 1, 3, CREAM); R(cx + k - 1, my, 3, 1, CREAM); }
    for (let k = 1; k < cw; k += 4) R(cx + k, table + 3 + cloth, 2, 2, col2);
  }
  for (let k = 2, n = 0; k + 10 < w; k += 12 + Math.floor(hash(s.i, n + 20) * 3), n++) { // trays of goods, each with its price tag
    R(x + k, table - 3, 11, 4, DARK); R(x + k + 1, table - 2, 9, 2, build[3]); goods(R, s, x + k + 1, table - 9);
    R(x + k + 3, table, 5, 3, CREAM); R(x + k + 4, table + 1, 3, 1, DARK);
  }
  clutter(R, s.i, 2, h + 2);
  clutter(R, s.i + 5000, x + w + 3, h + 2);
  const soft = soften3(c);
  stands.set(s.i, soft);
  return soft;
}
const HOT = new Set(['au_noodle', 'au_pickle', 'au_balm']);
/** Steam off the pots. */
function steam(ctx, x, y, clock, k) {
  for (let n = 0; n < 3; n++) {
    const q = ((clock + n * 40 + k * 17) % 120) / 120;
    ctx.fillStyle = `rgba(200,190,240,${0.4 * (1 - q)})`;
    ctx.fillRect(Math.round((x + Math.sin(q * 6 + n + k) * 7) / P) * P, Math.round((y - q * 46) / P) * P, P * 2, P * 2);
  }
}
export function standingAuction(g, ws, cx, cy, _clock, _viewer, _keep, state) {
  const under = underOf(cx + W / 2, cy + H / 2);
  if (under) return [];
  if (inHall(cx + W / 2)) return standingHall(g, cx, cy, ws.clock, whole);
  if (inShop(cx)) return standingRoom(g, cx, cy, ws.clock, whole);
  const out = [], clock = ws.clock, ctx = g.ctx;
  if (state) out.push(...standingMall(g, state, ws, cx, cy, clock));
  const seen = (x, y) => x > cx - 130 && x < cx + W + 130 && y > cy - 60 && y < cy + H + 210;
  out.push(...exchangeOutside(g, cx, cy));
  for (const l of LANDMARKS) if (Math.abs(l.x - cx - W / 2) < W && l.y > cy - 100 && l.y < cy + H + 520) out.push({ id: `au mark ${l.q}`, y: l.y, draw: () => { const img = markPicture(l.art, Math.floor(clock / 10) % 3); ctx.imageSmoothingEnabled = false; ctx.drawImage(img, Math.round(l.x - cx - img.width * P / 2), Math.round(l.y - cy - img.height * P + 4 * P), img.width * P, img.height * P); } });
  for (const s of SHOPS) {
    if (!s.stall || !seen(s.x, s.y)) continue;
    out.push({ id: `au shop ${s.i}`, y: s.y, draw: () => apart(`au shop ${s.i}`, () => {
      const x = Math.round(s.x - cx), y = Math.round(s.y - cy), img = stand(s);
      whole(ctx, x, y - 16, s.i, clock);
      ctx.drawImage(img, x - img.width / 2, y + 5 * P - img.height);
      if (s.kind === 'shop' && HOT.has(s.good)) steam(ctx, x - s.w, y - 72, clock, s.i);
    }) });
  }
  for (let i = 0; i < WALKERS; i++) {
    const w = walkerAt(i, clock);
    if (seen(w.x, w.y)) out.push({ id: `au walker ${i}`, y: w.y, draw: () => apart(`au walker ${i}`, () => whole(ctx, w.x - cx, w.y - cy, i, clock)) });
  }
  return out;
}

/** The city in the corner: its streets, the hatches, where your parcel goes, and you. */
function cityMap(g, ws, player) {
  const k = 1 / 80, chart = cityChart(k), mx = W - chart.width - 12, my = 44, fill = (x, y, w, h, c) => { g.ctx.fillStyle = c; g.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  fill(mx - 5, my - 5, chart.width + 10, chart.height + 10, 'rgba(16,24,64,0.8)');
  g.ctx.drawImage(chart, mx, my);
  fill(mx + EXCHANGE.x * k - 2, my + EXCHANGE.y * k - 4, 5, 5, '#4030a0');
  for (const h of HATCHES) fill(mx + h.x * k - 2, my + h.y * k - 2, 4, 4, '#30d860');
  const job = ws.jobs[player.id];
  if (job) fill(mx + job.x * k - 3, my + job.y * k - 3, 6, 6, '#ffb020');
  fill(mx + player.x * k - 4, my + player.y * k - 4, 8, 8, '#101020');
  fill(mx + player.x * k - 2, my + player.y * k - 2, 5, 5, '#ff4868');
}
/** Lanterns strung over the street, the traders calling, your purse, and the way to the door your parcel is for. */
export function shadeAuction(g, ws, x, y, clock, player, state) {
  const marks = `${player.marks ?? START_MARKS} MARKS${player.glints ? `   ${player.glints} GLINTS` : ''}`, mw = textWidth(marks, 2);
  const purse = () => {
    g.color(8, 12, 34); g.fill(Math.round(W / 2 - mw / 2) - 15, 11, mw + 30, 32);
    g.color(36, 48, 104); g.fill(Math.round(W / 2 - mw / 2) - 12, 14, mw + 24, 26);
    g.text(marks, Math.round(W / 2 - mw / 2), 20, 2, rgb(255, 214, 80));
  };
  const under = underOf(player.x, player.y);
  if (!under && inHall(player.x)) return shadeHall(g, player);
  if (!under && roomOf(player.x) >= 0) { purse(); return shadeRoom(g, player); }
  const cx = player.x - x, cy = player.y - y, ctx = g.ctx;
  const R = (px, py, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(px / P) * P, Math.round(py / P) * P, w, h); };
  if (under) {
    const name = under === 1 ? 'THE SEWER' : 'THE ENGINE LAYER', nw = textWidth(name, 3) + 24;
    purse();
    g.color(8, 12, 34); g.fill(Math.round((W - nw) / 2), 48, nw, 34);
    g.text(name, Math.round((W - nw) / 2) + 12, 56, 3, rgb(140, 250, 255));
    const spots = under === 1 ? [[SEWER_LADDER, 'E: CLIMB UP'], [SEWER_HATCH, 'A LOOSE HATCH: E']] : [[ENGINE_LADDER, 'E: CLIMB UP'], [ENGINE_DESK, 'CITY POWER: E']];
    for (const [p, text] of spots) if (Math.hypot(p.x - player.x, p.y - player.y) < 420) g.label(text, p.x - cx, p.y - cy - 110, 2, rgb(255, 236, 140));
    return;
  }
  for (const [r, run] of RUNS.entries()) { // bunting and lanterns, across one alley in three
    if (r % 3) continue;
    const [lx, ly, ux, uy] = run[Math.floor(run.length * 0.4)], half = run.half;
    if (lx < cx - 200 || lx > cx + W + 200 || ly < cy - 200 || ly > cy + H + 200) continue;
    for (let k = -half; k <= half; k += 3) {
      const sag = (1 - (k / half) ** 2) * 22, px = lx - uy * k - cx, py = ly + ux * k - cy - 120 + sag;
      R(px, py, P, P, '#26306c');
      if ((k + half) % 36 === 18) {
        const hue = LOOKS[quarterAt(lx, ly)].awning, col = hue[(r + Math.floor((k + half) / 36)) % hue.length], sway = Math.round(Math.sin(clock * 0.04 + r + k) * 2);
        R(px - 6 + sway, py + 3, 15, 6, col); R(px - 3 + sway, py + 9, 9, 6, col); R(px + sway, py + 15, 3, 6, col);
      }
    }
  }  drift(ctx, quarterAt(player.x, player.y), cx, cy, W, H, clock);
  // which one is you, in all this
  const bob = Math.round(Math.sin(clock * 0.12) * 2) * P;
  for (const [w, up, col, grow] of [[7, 0, '#140c20', 3], [7, 0, '#ffe040', 0]]) for (let k = 0; k < 4; k++) R(x - (w - k * 2) * P / 2 - grow, y - 66 + bob + k * P - grow, (w - k * 2) * P + grow * 2, P + grow * 2, col);
  let calls = 0;
  for (const s of SHOPS) { // a few of them shouting at any one moment
    if (calls >= 4 || (s.i * 7 + Math.floor(clock / 150)) % 13 !== 0) continue;
    if (!s.stall) continue;
    const px = s.x - cx, py = s.y - cy - 190;
    if (px < 80 || px > W - 80 || py < 70 || py > H - 40 || Math.hypot(px - x, py - y) < 90) continue;
    const t = CRIES[(s.i + Math.floor(clock / 1800)) % CRIES.length], tw = textWidth(t, 1) + 12;
    calls++;
    R(px - tw / 2 - 3, py - 3, tw + 6, 21, '#140c20'); R(px - tw / 2, py, tw, 15, '#f4f0fa'); R(px - 3, py + 18, 9, 6, '#f4f0fa');
    g.text(t, Math.round(px - tw / 2 + 6), Math.round(py + 4), 1, rgb(30, 16, 44));
  }
  for (const s of DOOR_SHOPS) if (Math.abs(s.x - player.x) < 300 && Math.abs(s.y - player.y) < 260) g.label(ROOMS[s.room][0], s.x - cx, s.y - cy - 140, 2, rgb(255, 226, 140));
  for (const h of HATCHES) if (Math.hypot(h.x - player.x, h.y - player.y) < 200) g.label('A HATCH: E TO GO DOWN', h.x - cx, h.y - cy - 56, 1, rgb(160, 255, 130));
  purse();
  const here = quarterAt(player.x, player.y), nw = textWidth(QUARTERS[here], 3) + 24;
  g.color(8, 12, 34); g.fill(Math.round((W - nw) / 2), 48, nw, 34);
  g.text(QUARTERS[here], Math.round((W - nw) / 2) + 12, 56, 3, rgb(...LOOKS[here].name));
  mallSound(player);
  cityMap(g, ws, player);
  for (const s of SHOPS) if ((s.kind === 'jobs' || s.kind === 'buyer') && Math.abs(s.at.x - player.x) < 460 && Math.abs(s.at.y - player.y) < 320) g.label(s.kind === 'jobs' ? 'PARCELS: EARN MARKS' : 'WE BUY ANYTHING', s.at.x - cx, s.at.y - cy - 96, 1, rgb(130, 255, 190));
  const job = ws.jobs[player.id];
  if (!job) return;
  const dx = job.x - player.x, dy = job.y - player.y, d = Math.hypot(dx, dy);
  if (d < 90) return void g.label('THE DOOR: E', x, y - 70, 2, rgb(255, 236, 170));
  for (let i = 0; i < 4; i++) { // a dotted arrow out from you
    const r = 70 + i * 16 + (clock % 20), s = 12 - i * 2;
    R(x + dx / d * r - s / 2 - 3, y + dy / d * r - s / 2 - 3, s + 6, s + 6, '#140c20');
    R(x + dx / d * r - s / 2, y + dy / d * r - s / 2, s, s, '#ffd650');
  }
}
