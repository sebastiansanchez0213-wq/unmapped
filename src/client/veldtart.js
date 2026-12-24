// Veldt: how it looks. The town and everybody in it here; the ground in veldtground.js, buildings in veldthouses.js,
// things in veldtprops.js, people in veldtfolk.js, rooms in veldtroomart.js, roofs in veldtroofart.js, the loom in
// veldtbossart.js. Everything is painted once and kept; a frame only puts pictures down.

import { stamp, picture, tone, hash, fbm, rect, dot, line, quad, poly } from './dots.js';
import { building, painted, FOOT, band } from './veldthouses.js';
import * as P from './veldtprops.js';
import { person } from './veldtfolk.js';
import { ground, ahead, BRIDGE } from './veldtground.js';
import * as Roof from './veldtroofart.js';
import * as Loom from './veldtbossart.js';
import * as Rooms from './veldtroomart.js';
import * as V from '../sim/veldt.js';
import { corners } from '../sim/veldtplan.js';
import { STRING, FENCES, DYE, SITE, along, long } from '../sim/veldtmap.js';
import { HOUSES, WALKERS, walkerAt, seen, standing as people, hiding, blocked, byId } from '../sim/veldttown.js';
import { GRAZE } from '../sim/veldtwild.js';
import { roomAt } from '../sim/veldtrooms.js';
import { inArena } from '../sim/veldtboss.js';

const { floor, round, abs, min, max, sin, cos, PI, hypot } = Math;
const put = (ctx, c, x, y, cx, cy, d = 4, flip = false) => stamp(ctx, c, x, y + (d === 4 ? P.FOOTP * 4 : 3), cx, cy, d, flip);
const stepOf = clock => [0, 1, 0, 2][floor(clock / 7) % 4];

// ---- buildings: a slanted one is put down in upright slices, so that you pass before and behind its sloping walls
function slices(b) { if (b.cut) return b.cut; const c = corners(b), out = [], half = (c.L + c.D + 26) / 2; for (let x = -half; x < half; x += 8) { const m = x + 4 - c.nx, u = m * c.dir < 0 ? abs(m) * c.s : abs(m) * c.s2; out.push([x + half, max(-u, -c.L * c.s) * 4]); } return (b.cut = out); }
function house(ctx, b, bare, cx, cy, list, clock, dx = 0, dy = 0) {
  const c = building(b, bare), X = round((b.x - c.width * 2) / 4) * 4 - cx + dx, Y = b.y + FOOT * 4 - c.height * 4 - cy + dy;
  if (b.sl) for (const [x, u] of slices(b)) { if (X + x * 4 > 960 || X + x * 4 + 32 < 0) continue; list.push({ y: b.y + u - 26, draw: () => ctx.drawImage(c, x, 0, 8, c.height, X + x * 4, Y, 32, c.height * 4) }); }
  else list.push({ y: b.y - 26, draw: () => ctx.drawImage(c, X, Y, c.width * 4, c.height * 4) });
  if (c.smoke.length && !bare) list.push({ y: b.y - 25, draw: () => { for (const [x, y] of c.smoke) stamp(ctx, P.smoke(floor(clock / 9 + b.i) % 5), b.x + x * 4, b.y + y * 4, cx, cy); } });
}
const ladder = picture.bind(null, 'veldtladder', 14, 46, () => { for (const x of [2, 10]) quad(x, 0, 2, 45, '#d0a870', null, { rag: 0 }); for (let y = 4; y < 44; y += 5) { rect(3, y, 8, 2, '#e4c48c'); rect(3, y + 2, 8, 1, '#5a3828'); } });
const bellArt = f => picture(`veldtbell ${f}`, 24, 24, () => { const s = f - 2; quad(5, 0, 14, 3, '#4e3230', null, { rag: 0 }); poly([[9 + s, 3], [15 + s, 3], [17 + s * 2, 13], [20 + s * 2, 17], [4 + s * 2, 17], [7 + s * 2, 13]], '#d09a3c', (x, y, c) => (y === 12 || y === 15 ? tone(c, -0.3) : c), { rag: 0 }); rect(11 + s * 3, 18, 3, 3, '#5a3a2c'); });
const knotArt = hot => picture(`veldtknot ${hot}`, 9, 10, () => { quad(1, 1, 6, 6, hot ? '#ffc83c' : '#d8bc88', (x, y, c) => ((x + y) % 3 === 0 ? tone(c, -0.3) : c), { rag: 0 }); rect(3, 8, 3, 2, hot ? '#fff0a8' : '#a8905c'); });
const doorOpen = f => picture(`veldtdoor ${f}`, 44, 46, () => { rect(11, 14, 21, 31, '#140a18'); rect(14, 9, 15, 6, '#140a18'); for (let i = 0; i < 9; i++) { const x = 12 + i * 2.3, sag = round(sin((i + f) * 1.3) * 2); for (let y = 12 + (i % 3); y < 45; y++) if ((y + i + f * 2) % 7 < 5) dot(x + (y > 28 ? sag : 0), y, y % 6 === (f * 2) % 6 ? '#fff0a8' : '#e0a838'); } for (let y = 40; y < 46; y++) for (let x = 6; x < 38; x++) if ((x + y) % 2 === 0) dot(x, y, '#ffc83c'); });
const post = picture.bind(null, 'veldtpost', 9, 24, () => { for (let y = 6; y < 20; y++) for (let x = 2; x < 6; x++) dot(x, y, tone('#a07048', (x === 2 ? 0.16 : x === 5 ? -0.3 : 0) + ((y >> 1) % 2 ? -0.12 : 0))); rect(1, 3, 6, 3, '#d0a870'); rect(1, 6, 6, 1, '#4e3230'); rect(1, 20, 6, 1, '#24121a'); });

function fences(ctx, cx, cy, list) {
  for (const f of FENCES) for (let i = 1; i < f.length; i++) {
    const [ax, ay] = f[i - 1], [bx, by] = f[i], x0 = min(ax, bx), x1 = max(ax, bx), y0 = min(ay, by), y1 = max(ay, by); if (x1 < cx - 60 || x0 > cx + 1020 || y1 < cy - 20 || y0 > cy + 740) continue;
    if (x1 - x0 < (y1 - y0) * 0.7) for (let y = y0; y <= y1; y += 16) { const x = ax + (bx - ax) * (y - ay) / ((by - ay) || 1); list.push({ y: y - 26, draw: () => stamp(ctx, post(), x, y + 12, cx, cy) }); }
    else { const n = round((x1 - x0) / 4), left = ax < bx ? ay : by, right = ax < bx ? by : ay, s = round((right - left) / 4), c = P.fenceArt(n, s); list.push({ y: (y0 + y1) / 2 - 26, draw: () => stamp(ctx, c, (x0 + x1) / 2, y1 + 16, cx, cy) }); }
  }
}

// ---- the gold string on the ground, and the loose thread
function goldLine(ctx, pts, from, to, cx, cy, clock, step = 4, col = ['#d8942c', '#ffc83c', '#fff0a8']) {
  let u = 0; for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], n = hypot(bx - ax, by - ay); if (u + n < from || u > to || max(ax, bx) < cx - 20 || min(ax, bx) > cx + 980 || max(ay, by) < cy - 20 || min(ay, by) > cy + 660) { u += n; continue; }
    for (let s = 0; s < n; s += step) { const w = u + s; if (w < from || w > to) continue; const x = ax + (bx - ax) * s / n, y = ay + (by - ay) * s / n + round(sin(w * 0.021) * 5 + sin(w * 0.007 + 2) * 5), X = floor((x) / 4) * 4 - cx, Y = floor((y) / 4) * 4 - cy; if (X < -4 || Y < -4 || X > 960 || Y > 640) continue; const g = floor(w / 4 - clock * 0.7) % 46; ctx.fillStyle = '#5c3a28'; ctx.fillRect(X, Y + 4, 4, 4); ctx.fillStyle = g > -5 && g < 3 ? col[2] : floor(w / 8) % 2 ? col[0] : col[1]; ctx.fillRect(X, Y, 4, 4); } u += n; }
}
const endArt = f => picture(`veldtend ${f}`, 22, 16, () => { const n = [0, 2, 0, -2][f]; for (const [x, y] of [[0, 12], [2, 12], [4, 11], [6, 10], [8, 9 + (n > 0)], [10, 8], [12, 6 - (n > 0)], [13, 4], [12, 2], [10, 1], [8, 2], [7, 4], [8, 6], [10, 7], [13, 7 + (n < 0)], [16, 6], [18, 4 + n / 2]]) { rect(x, y, 3, 3, '#7a4a1c'); rect(x, y, 2, 2, '#ffc83c'); dot(x, y, '#fff0a8'); } });

// ---- night: a small dark picture with steps of lamplight in it, laid over the whole view
let dark = null;
const glow = (r, c, k) => picture(`veldtglow ${r} ${k}`, r * 3, r * 2, () => { for (let y = 0; y < r * 2; y++) for (let x = 0; x < r * 3; x++) { const d = max(abs(x - r * 1.5) / 1.5, abs(y - r) * 1.12) * 0.45 + hypot((x - r * 1.5) / 1.5, (y - r) * 1.12) * 0.55 + (hash(x >> 1, y >> 1, 4) - 0.5) * r * 0.09, s = d / r; if (s < 1) dot(x, y, c[s < 0.4 ? 0 : s < 0.72 ? 1 : 2]); } });
const WARM = ['#fff0c8', '#e8b878', '#9c7a78'], GOLDEN = ['#fff4c0', '#f0c860', '#a88458'];
function nightfall(ctx, ws, cx, cy, clock, list, base) {
  dark ??= Object.assign(document.createElement('canvas'), { width: 241, height: 161 }); const g = dark.getContext('2d'), ox = floor(cx / 4) * 4, oy = floor(cy / 4) * 4; g.globalCompositeOperation = 'source-over'; g.fillStyle = base; g.fillRect(0, 0, 241, 161); g.globalCompositeOperation = 'lighten';
  for (const [x, y, r, gold] of list) { const c = glow(r, gold ? GOLDEN : WARM, gold ? 'g' : 'w'), X = round((x - ox) / 4 - c.width / 2), Y = round((y - oy) / 4 - c.height / 2); if (X < 241 && Y < 161 && X + c.width > 0 && Y + c.height > 0) g.drawImage(c, X, Y); }
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(dark, ox - cx, oy - cy, 964, 644); ctx.restore();
}
const hushed = ws => V.night(ws) || ws.won;

// ---- the patterns flying home
const flying = (n, f) => picture(`veldtfly ${n} ${f}`, 34, 20, () => { const C = [['#d8b46c', '#a83440', '#2f6a6c'], ['#e8dcc0', '#c23c62', '#e0a030'], ['#2e2244', '#ffc04a', '#d8604a'], ['#8c3c34', '#f0e0bc', '#e0a030']][n % 4], p = band(0, n, C); for (let x = 1; x < 32; x++) { const o = 4 + round(sin(x * 0.28 + f * 1.57) * 3); for (let y = 0; y < 11; y++) { const c = p(x, y); dot(x, y + o, y === 0 || y === 10 ? tone(c, -0.2) : sin(x * 0.28 + f * 1.57) > 0.5 ? tone(c, 0.16) : c); } dot(x, o - 1, '#24121a'); dot(x, 11 + o, '#24121a'); } });
function homing(ctx, ws, cx, cy, clock) { const t = ws.t - ws.fly; if (t > 620) return; for (let i = 0; i < 70; i++) { const a = i * 2.4, s = (t - (i % 23) * 8) * 8; if (s < 0) continue; const x = SITE.hall[0] + cos(a) * s, y = SITE.hall[1] - 200 + sin(a) * s * 0.7 + sin(t * 0.07 + i) * 26; stamp(ctx, flying(i % 8, floor(clock / 6 + i) % 4), x, y, cx, cy); } }

const ghost = picture.bind(null, 'veldtghost', 8, 13, () => { for (let y = 0; y < 13; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2 === 0 && !(y < 1 && (x < 2 || x > 5)) && !(y > 10 && (x === 3 || x === 4)) && !(y > 5 && y < 10 && (x < 1 || x > 6))) dot(x, y, '#ffe8b8'); });
const arrowArt = k => picture(`veldtarrow ${k}`, 13, 13, () => { const a = k * PI / 4; for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const u = x * cos(a) + y * sin(a), v = abs(-x * sin(a) + y * cos(a)); if (u > -5 && u < 5.6 && v < (5.6 - u) * 0.62) dot(x + 6, y + 6, u > 3.4 || v > (4.4 - u) * 0.62 || u < -3.8 ? '#5a3418' : v < 1.2 ? '#fff0a8' : '#ffc83c'); } });
function guide(ctx, ws, p, x, y, clock) { const n = V.veldt.next(ws, p); if (!n) return; const dx = n.x - p.x, dy = n.y - p.y - 24, d = hypot(dx, dy); if (d < 190) return; const a = Math.atan2(dy, dx), r = 104 + (floor(clock / 12) % 2) * 4; stamp(ctx, arrowArt(((round(a / (PI / 4)) % 8) + 8) % 8), x + cos(a) * r, y + 26 + sin(a) * r * 0.86, 0, 0); }

const mover = byId('mover'), hall = byId('hall'), bell = byId('bell');
const place = (ws, p) => (!p || V.inTown(p.x) ? 'town' : roomAt(p.x, p.y) ? 'room' : V.roofAt(p.x, p.y) ? 'roof' : V.onPlank(p.x, p.y) ? 'plank' : inArena(p.x, p.y) ? 'loom' : 'town');
let lights = [];

export const artVeldt = {
  camera(ws, p) { if (p.watch) return { x: round(p.watch.x), y: round(p.watch.y) }; const k = place(ws, p); if (k === 'loom') return Loom.camera(ws, p); if (k === 'room') return Rooms.camera(ws, p); if (k === 'roof') { const S = V.roofAt(p.x, p.y); return { x: S.x, y: S.y + 20 }; } return null; },
  paint(g, ws, cx, cy, clock, p) {
    const ctx = g.ctx, k = place(ws, p); ctx.imageSmoothingEnabled = false; cx = round(cx); cy = round(cy);
    if (k === 'room') { Rooms.paint(ctx, ws, cx, cy, clock, p); const L = V.legOf(ws); if (ws.step === V.CHASE && !L.town && !L.plank && roomAt(p.x, p.y).n === L.n) thread(ctx, ws, cx, cy, clock); return; } if (k === 'roof') return Roof.paint(ctx, ws, cx, cy, clock, p); if (k === 'plank') { Roof.paintPlanks(ctx, ws, cx, cy, clock); if (ws.step === V.CHASE && V.legOf(ws).plank) thread(ctx, ws, cx, cy, clock); return; } if (k === 'loom') return Loom.paint(ctx, ws, cx, cy, clock, p);
    ground(ctx, cx, cy); ahead(cx, cy); if (!ws.won) goldLine(ctx, STRING, 0, 1e9, cx, cy, ws.boss ? clock * 3 : clock);
    for (const b of BRIDGE) if (b.left < cx + 960 && b.left + b.w * 4 > cx && b.top < cy + 640 && b.top + b.h * 4 > cy) ctx.drawImage(b.deck(), b.left - cx, b.top - cy, b.w * 4, b.h * 4);
    if (ws.step === V.CHASE && V.legOf(ws).town) thread(ctx, ws, cx, cy, clock);
  },
  standing(g, ws, cx, cy, clock, p) {
    const ctx = g.ctx, k = place(ws, p), list = []; ctx.imageSmoothingEnabled = false; cx = round(cx); cy = round(cy); lights = [];
    if (k === 'room') return Rooms.standing(ctx, ws, cx, cy, clock, p); if (k === 'roof') return Roof.standing(ctx, ws, cx, cy, clock, p); if (k === 'plank') return []; if (k === 'loom') return Loom.standing(ctx, ws, cx, cy, clock, p);
    const nightly = V.night(ws), f = stepOf(clock), one = (y, c, x, d = 4, flip = false, lift = 0) => list.push({ y: y - 26, draw: () => put(ctx, c, x, y - lift, cx, cy, d, flip) }), on = (x, y, w = 160, h = 260) => x > cx - w && x < cx + 960 + w && y > cy - 20 && y < cy + 640 + h;
    for (const b of seen(cx - 40, cy - 40, cx + 1000, cy + 700)) {
      if (b.thing) { one(b.y, P.prop(b.k, b.v), b.x); if (b.k === 'fire') lights.push([b.x, b.y - 10, 34]); if (b.k === 'lamp') lights.push([b.x + (b.v === 1 ? 0 : 12), b.y - 14, 30]); continue; }
      const bare = V.bareNow(ws, b); house(ctx, b, bare, cx, cy, list, clock); if (b.in && !bare) lights.push([b.dx, b.dy + 6, 20], [b.x, b.y - 100, 24]); else if (!bare) lights.push([b.x, b.y - 90, 18]);
    }
    // long grass in the fields, in drifts, with flowers where the drift is thin
    for (let j = floor((cy - 20) / 42); j * 42 < cy + 680; j++) for (let i = floor((cx - 60) / 58); i * 58 < cx + 1020; i++) {
      const h = hash(i, j, 77), n = fbm(i, j, 7, 78), petals = fbm(i + 90, j, 5, 81) > 0.6; if (h > (n > 0.56 ? 0.72 : n > 0.5 ? 0.3 : petals ? 0.3 : 0.03)) continue; const x = i * 58 + floor(hash(i, j, 79) * 46), y = j * 42 + floor(hash(i, j, 80) * 34); if (!grassy(i, j, x, y)) continue;
      one(y, petals && h < 0.4 ? P.bloom((floor(fbm(i, j, 30, 82) * 7.9) + (hash(i, j, 85) < 0.14 ? 1 : 0)) % 4 + (h < 0.14 ? 4 : 0)) : P.tuft(floor(hash(i, j, 83) * 9.6)), x, 4, h < 0.2, -8);
    }
    // goats at grass; they step out of your way
    for (const [x, y, n] of GRAZE) if (on(x, y, 300, 300)) for (let i = 0; i < n; i++) {
      const t = clock + i * 97 + (x % 50), w = floor(t / 340), k2 = min(1, (t % 340) / 90), go = v => (hash(i, w - 1, v) - 0.5) * 300 * (1 - k2) + (hash(i, w, v) - 0.5) * 300 * k2; let a = x + (i - n / 2) * 78 + go(31) * 0.4, b = y + (i % 2) * 74 + go(32) * 0.24; const d = p ? hypot(p.x - a, p.y + 24 - b) : 999;
      if (d < 96) { const s = (96 - d) / (d || 1); a -= (p.x - a) * s; b -= (p.y + 24 - b) * s; } if (!blocked(a, b, 20)) one(b, P.goatArt(3 + i % 2, k2 < 1 || d < 96 ? f : 0, k2 === 1 && i % 3 !== 0), a, 4, hash(i, w, 31) < hash(i, w - 1, 31));
    }
    fences(ctx, cx, cy, list); if (on(3645, 5930)) one(5930, P.gateArt(), 3645);
    for (const b of BRIDGE) if (b.rail && b.left < cx + 960 && b.left + b.w * 4 > cx && b.top < cy + 640 && b.top + 400 > cy) list.push({ y: b.foot - 26, draw: () => ctx.drawImage(b.rail(), b.left - cx, b.y0 + 36 - 88 - cy, b.w * 4, 160) });
    // the dye square
    if (on(...SITE.dye, 420, 300)) {
      DYE.vats.forEach(([x, y], i) => { const [s] = V.vat(ws, i); one(y, P.dyeVat(i, s, floor(clock / 8) % 3), x); if (s === 2) lights.push([x, y - 30, 26, 1]); }); DYE.poles.forEach(([x, y], i) => one(y, P.flagPole(['#e07c2c', '#3f9a5a', '#8c44a4'][i], !!ws.hung?.[i]), x)); one(DYE.basket[1], P.basketArt(), DYE.basket[0]); one(DYE.trough[1], P.prop('trough', 0), DYE.trough[0]);
    }
    for (const r of V.ROOFS) if (on(r.ladder[0], r.ladder[1])) list.push({ y: r.ladder[1] - 25, draw: () => stamp(ctx, ladder(), r.ladder[0], r.ladder[1] + 6, cx, cy) });
    if (on(bell.x, bell.y, 200, 620)) { const w = V.swing(ws), k2 = 0.5 - 0.5 * cos(w * PI * 2), hot = V.low(ws), kx = V.ROPE[0], ky = bell.y - 76 + k2 * 44; list.push({ y: bell.y - 25, draw: () => { stamp(ctx, bellArt(2 + round(sin(w * PI * 2) * (ws.bell?.n || ws.won ? 2 : 1))), bell.x, bell.y - 332, cx, cy); for (let y = bell.y - 330; y < ky - 16; y += 4) { ctx.fillStyle = floor(y / 4) % 3 ? '#d8bc88' : '#8a744c'; ctx.fillRect(floor(kx / 4) * 4 - cx, floor(y / 4) * 4 - cy, 4, 4); } stamp(ctx, knotArt(hot), kx, ky + 20, cx, cy); } }); if (hot) lights.push([kx, ky, 14, 1]); }
    if (ws.open && !ws.won && on(hall.x, hall.y, 200, 640)) { list.push({ y: hall.y - 25, draw: () => stamp(ctx, doorOpen(floor(clock / 7) % 4), hall.x, hall.y, cx, cy) }); lights.push([hall.x, hall.y + 10, 46, 1]); }
    if (ws.step >= V.LOOK && !ws.won) { const s = ws.walk ? (ws.t - ws.walk) / 330 : 0; if (!ws.walk) { if (on(mover.x, mover.y - 200, 260, 400)) list.push({ y: mover.y - 24, draw: () => Loom.lump(ctx, mover.x, mover.y - 236, cx, cy, ws.t) }); } else if (s < 1) { const [x, y] = along(V.STRIDE, long(V.STRIDE) * s); list.push({ y: 1e6, draw: () => Loom.strider(ctx, x, y, cx, cy, ws.t) }); } }
    // people
    for (const q of people(cx - 40, cy - 10, cx + 1000, cy + 760)) {
      if (q.blank !== undefined) { const lost = V.bareNow(ws, HOUSES[q.blank]), glad = ws.won && !lost && (clock + q.i * 13) % 80 < 14; one(q.y, person(q.kind, { v: q.i, blank: lost }), q.x, 3, q.flip, glad ? 6 : 0); }
      else if (!nightly || q.i % 3 === 0) { one(q.y, person(q.kind, { v: q.i, lamp: nightly }), q.x, 3, q.flip, (clock + q.i * 37) % 170 < 7 || (ws.won && (clock + q.i * 13) % 70 < 12) ? 3 : 0); if (nightly) lights.push([q.x + (q.flip ? -18 : 18), q.y - 20, 18]); }
    }
    if (!nightly) for (const w of WALKERS) { const a = walkerAt(w, ws.t); if (on(a.x, a.y, 60, 120)) one(a.y, person(w.kind, { v: w.i, f }), a.x, 3, a.flip); }
    if (ws.rung?.length && !ws.won) for (const c of V.CROWD) { const a = V.crowdAt(ws, c); if (a && on(a.x, a.y, 60, 120)) { one(a.y, person(c.kind, { v: c.i, lamp: true, f: a.still ? 0 : f }), a.x, 3, a.flip); lights.push([a.x + (a.flip ? -18 : 18), a.y - 20, 18]); } }
    const C = V.CAST; one(C.elder.y, person('elder', { blank: !ws.won && !ws.roofs?.[0] }), C.elder.x, 3); one(C.herder.y, person('brute', { v: 0 }), C.herder.x, 3); one(C.dyer.y, person('heron', { v: 2 }), C.dyer.x, 3, true); one(C.owner.y, person('snail', { v: 2, blank: !ws.won && !ws.roofs?.[1] }), C.owner.x, 3); one(C.weaver.y, person('weaver', { v: 1, blank: !ws.won && !ws.roofs?.[2] }), C.weaver.x, 3); one(C.ringer.y, person('lamp', { v: 0 }), C.ringer.x, 3); if (nightly) lights.push([C.ringer.x, C.ringer.y - 50, 26]);
    // animals and small finds
    for (const q of ws.goats ?? []) if (on(q.x, q.y, 80, 120)) one(q.y, P.goatArt(q.c, q.m ? f : 0, !q.m && floor((clock + q.c * 50) / 60) % 3 === 1), q.x, 4, q.hx < 0);
    V.NIBS.forEach(([x, y], i) => { if (!(ws.nibs?.[i] > 0) && on(x, y, 60, 60)) one(y, P.nibArt(floor((clock + i * 20) / 30) % 5 === 0 ? 1 : 0), x, 4, floor((clock + i * 50) / 140) % 2 === 1); }); for (const q of [p]) if (q?.vnib && V.inTown(q.x)) one(q.vnib.y, P.nibArt(q.vnib.m ? f : 0), q.vnib.x, 4, q.vnib.x < q.x);
    if (on(...V.WELL)) one(V.WELL[1], P.prop('well', 0), V.WELL[0]); if (on(...V.TEA, 220)) { const [x, y] = V.TEA; one(y, P.teaArt(), x); for (const [a, b, c, fl] of [[-150, 6, 3, 0], [150, 8, 4, 1], [-60, -44, 4, 0], [70, -44, 3, 1]]) one(y + b, P.goatArt(c, 0), x + a, 4, !!fl); }
    if (ws.crow && on(ws.crow.x, ws.crow.y)) one(ws.crow.y, P.crowArt(), ws.crow.x); if (ws.ball && on(ws.ball.x, ws.ball.y)) one(ws.ball.y, P.ballArt(floor(ws.ball.a / 14) % 4), ws.ball.x);
    V.FLOCKS.forEach(([x, y], k3) => { if (!on(x, y, 500, 700)) return; const t = ws.t - (ws.flocks?.[k3] ?? -9999); for (let i = 0; i < 9; i++) { const a = x + hash(i, k3, 21) * 190 - 95, b = y + hash(i, k3, 22) * 110 - 55; if (t > 900) one(b, P.birdArt(0, i % 3), a, 4, hash(i, k3, 23) < 0.5, (clock + i * 17) % 60 < 5 ? 4 : 0); else if (t < 190) { const s = max(0, t - i * 3) * (4.4 + hash(i, 1, 4) * 2), dir = hash(i, k3, 24) < 0.5 ? -1 : 1; list.push({ y: 1e5, draw: () => stamp(ctx, P.birdArt(1 + floor((clock + i * 3) / 4) % 2, i % 3), a + dir * s, b - s * 0.62 - 20, cx, cy, 4, dir > 0) }); } } });
    V.CARTS.forEach((c, i) => { if (on(c.x, c.y, 200, 200) && p?.hop?.kind !== 'cart') one(c.y + 20, P.cartRide(0), c.x, 4, i === 0); }); if (p?.hop?.kind === 'cart') list.push({ y: p.y - 1, draw: () => put(ctx, P.cartRide(floor(clock / 6) % 2), p.x + (p.face === 'right' ? 40 : -40), p.y + 58, cx, cy, 4, p.face === 'right') });
    if (p?.vcloth !== undefined && p.vcloth !== null && !p.watch) list.push({ y: p.y + 1, draw: () => stamp(ctx, carried(p.vcloth), p.x, p.y - 26, cx, cy) });
    next1(ws, cx, cy, p); return list;
  },
  riding: (ws, p) => !!p.hop || !!p.watch,
  shade(g, ws, x, y, clock, p) {
    const ctx = g.ctx, k = place(ws, p), cx = round(p.x - x), cy = round(p.y - y); ctx.imageSmoothingEnabled = false;
    if (k === 'town') {
      if (hushed(ws)) { const L = lights; if (ws.step === V.CHASE && V.legOf(ws).town) { const [a, b] = V.threadAt(ws); L.push([a, b, 24, 1]); } L.push([p.x, p.y + 10, 22]); nightfall(ctx, ws, cx, cy, clock, L, ws.won ? '#d8b0a4' : '#4c4a86'); } if (ws.won) homing(ctx, ws, cx, cy, clock);
      if (!p.watch) { if (hiding(p.x, p.y + 24)) stamp(ctx, ghost(), p.x, p.y + 28, cx, cy); if (!p.hop) guide(ctx, ws, p, x, y, clock); } else Roof.lookout(ctx, ws, p, clock, V.spotted(ws, p));
    } else if (k === 'plank' || k === 'roof') { if (k === 'plank') { if (V.night(ws)) { const [a, b] = V.threadAt(ws); nightfall(ctx, ws, cx, cy, clock, [[p.x, p.y + 10, 54], ...(V.legOf(ws).plank && ws.step === V.CHASE ? [[a, b, 34, 1]] : [])], '#7c76b4'); } guide(ctx, ws, p, x, y, clock); } }
    else if (k === 'room') { Rooms.shade(ctx, ws, cx, cy, clock, p); if (ws.step === V.CHASE) guide(ctx, ws, p, x, y, clock); } else if (k === 'loom') Loom.shade(ctx, ws, cx, cy, clock, p);
    if (p.vfade > 0) { ctx.globalAlpha = min(1, p.vfade / 12); ctx.fillStyle = '#120a14'; ctx.fillRect(0, 0, 960, 640); ctx.globalAlpha = 1; }
  },
  hud(g, ws) { if (ws.boss) Loom.hud(g, ws); },
};
const carried = m => picture(`veldtcloth ${m}`, 13, 11, () => { quad(1, 1, 10, 8, { 0: '#f0e8d8', 1: '#d03a40', 2: '#ecb830', 4: '#3468c0', 3: '#e07c2c', 6: '#3f9a5a', 5: '#8c44a4', 8: '#6a5038' }[m] ?? '#f0e8d8', (x, y, c) => (x % 4 === 0 ? tone(c, -0.2) : c), { rag: 0 }); });
function thread(ctx, ws, cx, cy, clock) { const L = V.legOf(ws), s = ws.thread?.s ?? 0, [x, y, dx] = V.threadAt(ws); goldLine(ctx, L.pts, max(0, s - 900), s, cx, cy, clock * 2); stamp(ctx, endArt(floor(clock / 6) % 4), x + (dx < 0 ? -30 : 30), y + 26, cx, cy, 4, dx < 0); }
const grass = new Map();
import { bank, quarterAt, laneDist } from '../sim/veldtmap.js';
const grassy = (i, j, x, y) => { const k = i * 1000 + j; let v = grass.get(k); if (v === undefined) grass.set(k, v = !quarterAt(x, y) && bank(x, y) > 40 && laneDist(x, y) > 26 && hypot(x - 2300, y - 5700) > 190); return v; };
/** One building's picture a frame, for houses you are about to see. */
function next1(ws, cx, cy, p) { const l = p?.watch ? 520 : 300; for (const b of seen(cx - l, cy - 200, cx + 960 + l, cy + 640 + 420)) if (!b.thing) { const bare = V.bareNow(ws, b); if (!painted(b, bare)) { building(b, bare); return; } } }
