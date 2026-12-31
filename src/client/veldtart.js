// The town that never stops its show: how it looks. The ground is in veldtground.js, buildings in veldthouses.js, things
// in veldtprops.js, the dolls in veldtdolls.js, the story's big things and the guards in veldtmarks.js, rooms in
// veldtroomart.js, roofs in veldtroofart.js, the hall of doors and the cellar in veldtunder.js, the Unpicker in
// veldtbossart.js. Everything is painted once and kept; a frame only puts pictures down.

import { stamp, picture, tone, hash, fbm, rect, dot, line, quad, poly, lump, rough } from './dots.js';
import { building, painted, FOOT, band } from './veldthouses.js';
import * as P from './veldtprops.js';
import * as M from './veldtmarks.js';
import { doll, strings, goods, vary, varied } from './veldtdolls.js';
import { ground, ahead, BRIDGE, laid, laidAhead } from './veldtground.js';
import * as Roof from './veldtroofart.js';
import * as Loom from './veldtbossart.js';
import * as Rooms from './veldtroomart.js';
import * as Under from './veldtunder.js';
import { paintFight, overFight, standingFight } from './gatefightart.js';
import { STAGE } from '../sim/gatefight.js';
import { drawCrewMember } from './outfitart.js';
import { holdBar } from './planetdraw.js';
import { textWidth } from './pixeltext.js';
import * as V from '../sim/veldt.js';
import { hearts, awake, HP } from '../sim/veldtfoes.js';
import { corners } from '../sim/veldtplan.js';
import { STRING, FENCES, DYE, SITE, MARKS, BRAZIERS, REST, BARS, HARP, MAIN, SQUARES, along, long, quarterAt, bank, laneDist } from '../sim/veldtmap.js';
import { HOUSES, PIN, seen, standing as dolls, hiding, blocked, byId, KINDS } from '../sim/veldttown.js';
import { hem } from '../sim/veldtplace.js';

const { floor, round, abs, min, max, sin, cos, PI, hypot } = Math, S = V.Story, D = 2; // dolls are drawn 2 pixels a dot, like you
const stepOf = clock => floor(clock / 8) % 4;
const foot = (ctx, c, x, y, cx, cy, d = 4, flip = false) => stamp(ctx, c, x, y + 4 * d, cx, cy, d, flip);
/** What lies over a spot just now: snow, or nothing but grey. */
const over = (ws, q, x, y) => (q === 'wool' && !V.thawed(ws, x, y) ? 'snow' : q === 'dye' && !V.dyed(ws, x, y) ? 'grey' : null);
const as = (c, how) => (how ? vary(c, how) : c);

// ---- buildings: a slanted one is put down in upright slices, so that you pass before and behind its sloping walls
function slices(b) { if (b.cut) return b.cut; const c = corners(b), out = [], half = (c.L + c.D + 26) / 2; for (let x = -half; x < half; x += 8) { const m = x + 4 - c.nx, u = m * c.dir < 0 ? abs(m) * c.s : abs(m) * c.s2; out.push([x + half, max(-u, -c.L * c.s) * 4]); } return (b.cut = out); }
function house(ctx, b, bare, how, cx, cy, list, clock) {
  const plain = building(b, bare), c = as(plain, how), X = round((b.x - c.width * 2) / 4) * 4 - cx, Y = b.y + FOOT * 4 - c.height * 4 - cy;
  if (b.sl) for (const [x, u] of slices(b)) { if (X + x * 4 > 960 || X + x * 4 + 32 < 0) continue; list.push({ y: b.y + u - 26, draw: () => ctx.drawImage(c, x, 0, 8, c.height, X + x * 4, Y, 32, c.height * 4) }); }
  else list.push({ y: b.y - 26, draw: () => ctx.drawImage(c, X, Y, c.width * 4, c.height * 4) });
}
const ladder = picture.bind(null, 'veldtladder', 14, 46, () => { for (const x of [2, 10]) quad(x, 0, 2, 45, '#d0a870', null, { rag: 0 }); for (let y = 4; y < 44; y += 5) { rect(3, y, 8, 2, '#e4c48c'); rect(3, y + 2, 8, 1, '#5a3828'); } });
const bellArt = f => picture(`veldtbell ${f}`, 24, 24, () => { const s = f - 2; quad(5, 0, 14, 3, '#4e3230', null, { rag: 0 }); poly([[9 + s, 3], [15 + s, 3], [17 + s * 2, 13], [20 + s * 2, 17], [4 + s * 2, 17], [7 + s * 2, 13]], '#d09a3c', (x, y, c) => (y === 12 || y === 15 ? tone(c, -0.3) : c), { rag: 0 }); rect(11 + s * 3, 18, 3, 3, '#5a3a2c'); });
const knotArt = hot => picture(`veldtknot ${hot}`, 9, 10, () => { quad(1, 1, 6, 6, hot ? '#ffc83c' : '#d8bc88', (x, y, c) => ((x + y) % 3 === 0 ? tone(c, -0.3) : c), { rag: 0 }); rect(3, 8, 3, 2, hot ? '#fff0a8' : '#a8905c'); });
const doorOpen = f => picture(`veldtdoor ${f}`, 44, 46, () => { rect(11, 14, 21, 31, '#140a18'); rect(14, 9, 15, 6, '#140a18'); for (let i = 0; i < 9; i++) { const x = 12 + i * 2.3, sag = round(sin((i + f) * 1.3) * 2); for (let y = 12 + (i % 3); y < 45; y++) if ((y + i + f * 2) % 7 < 5) dot(x + (y > 28 ? sag : 0), y, y % 6 === (f * 2) % 6 ? '#fff0a8' : '#e0a838'); } for (let y = 40; y < 46; y++) for (let x = 6; x < 38; x++) if ((x + y) % 2 === 0) dot(x, y, '#ffc83c'); });
const post = picture.bind(null, 'veldtpost', 9, 24, () => { for (let y = 6; y < 20; y++) for (let x = 2; x < 6; x++) dot(x, y, tone('#a07048', (x === 2 ? 0.16 : x === 5 ? -0.3 : 0) + ((y >> 1) % 2 ? -0.12 : 0))); rect(1, 3, 6, 3, '#d0a870'); rect(1, 6, 6, 1, '#4e3230'); rect(1, 20, 6, 1, '#24121a'); });
function fences(ctx, cx, cy, list) {
  for (const f of FENCES.slice(0, 1)) for (let i = 1; i < f.length; i++) {
    const [ax, ay] = f[i - 1], [bx, by] = f[i], x0 = min(ax, bx), x1 = max(ax, bx), y0 = min(ay, by), y1 = max(ay, by); if (x1 < cx - 60 || x0 > cx + 1020 || y1 < cy - 20 || y0 > cy + 740) continue;
    if (x1 - x0 < (y1 - y0) * 0.7) for (let y = y0; y <= y1; y += 16) { const x = ax + (bx - ax) * (y - ay) / ((by - ay) || 1); list.push({ y: y - 26, draw: () => stamp(ctx, post(), x, y + 12, cx, cy) }); }
    else { const n = round((x1 - x0) / 4), left = ax < bx ? ay : by, right = ax < bx ? by : ay, s = round((right - left) / 4), c = P.fenceArt(n, s); list.push({ y: (y0 + y1) / 2 - 26, draw: () => stamp(ctx, c, (x0 + x1) / 2, y1 + 16, cx, cy) }); }
  }
}

// ---- threads: on the ground, between two spots in the air, and up over the thing to do
const TH = ['#d8942c', '#ffc83c', '#fff0a8'];
export function goldLine(ctx, pts, cx, cy, clock, dim = false) {
  let u = 0; for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], n = hypot(bx - ax, by - ay); if (max(ax, bx) < cx - 20 || min(ax, bx) > cx + 980 || max(ay, by) < cy - 20 || min(ay, by) > cy + 660) { u += n; continue; }
    for (let s = 0; s < n; s += 4) { const w = u + s, x = ax + (bx - ax) * s / n, y = ay + (by - ay) * s / n + round(sin(w * 0.021) * 5 + sin(w * 0.007 + 2) * 5), X = floor(x / 4) * 4 - cx, Y = floor(y / 4) * 4 - cy; if (X < -4 || Y < -4 || X > 960 || Y > 640) continue; const g = ((floor(w / 4 - clock * 0.7) % 46) + 46) % 46, hot = !dim && g < 9; ctx.fillStyle = '#5c3a28'; ctx.fillRect(X, Y + 4, 4, 4); ctx.fillStyle = hot ? TH[2] : dim ? '#a8763c' : floor(w / 8) % 2 ? TH[0] : TH[1]; ctx.fillRect(X, hot ? Y - 4 : Y, 4, hot ? 8 : 4); } u += n; }
}
function span(ctx, ax, ay, bx, by, cx, cy, sag, cols, thick = 4) { const n = max(1, ceil4(hypot(bx - ax, by - ay))); for (let i = 0; i <= n; i++) { const t = i / n, X = floor((ax + (bx - ax) * t) / 4) * 4 - cx, Y = floor((ay + (by - ay) * t + sin(t * PI) * sag) / 4) * 4 - cy; ctx.fillStyle = '#3a2030'; ctx.fillRect(X, Y + thick, 4, 4); ctx.fillStyle = cols[i % cols.length]; ctx.fillRect(X, Y, 4, thick); } }
const ceil4 = d => Math.ceil(d / 4), ROPES = ['#d8bc88', '#d8bc88', '#a8905c'], SILK = ['#ffc83c', '#ffc83c', '#fff0a8', '#d8942c'];
/** A knot on a tall string, bobbing over what the notepad talks about. */
const knotOver = f => picture(`vover ${f}`, 11, 60, () => { for (let y = 0; y < 48; y++) if (y > 26 || (y > 10 ? y % 3 : y % 2)) dot(5, y, (y + f * 3) % 12 < 2 ? '#fff0a8' : '#ffc83c'); const was = rough(0); lump(5, 52, 4, 4, '#ffc83c', (x, y, c) => ((x + y) % 3 === 0 ? tone(c, -0.26) : c), { rag: 0 }); rough(was); });
const lean = x => max(-1, min(1, (SITE.hall[0] - x) / 1500));

// ---- night: a small dark picture with steps of lamplight in it, laid over the whole view
let dark = null;
const glow = (r, c, k) => picture(`veldtglow ${r} ${k}`, r * 3, r * 2, () => { for (let y = 0; y < r * 2; y++) for (let x = 0; x < r * 3; x++) { const d = max(abs(x - r * 1.5) / 1.5, abs(y - r) * 1.12) * 0.45 + hypot((x - r * 1.5) / 1.5, (y - r) * 1.12) * 0.55 + (hash(x >> 1, y >> 1, 4) - 0.5) * r * 0.09, s = d / r; if (s < 1) dot(x, y, c[s < 0.4 ? 0 : s < 0.72 ? 1 : 2]); } });
const WARM = ['#fff0c8', '#e8b878', '#9c7a78'], GOLDEN = ['#fff4c0', '#f0c860', '#a88458'];
function nightfall(ctx, cx, cy, list, base) {
  dark ??= Object.assign(document.createElement('canvas'), { width: 241, height: 161 }); const g = dark.getContext('2d'), ox = floor(cx / 4) * 4, oy = floor(cy / 4) * 4; g.globalCompositeOperation = 'source-over'; g.fillStyle = base; g.fillRect(0, 0, 241, 161); g.globalCompositeOperation = 'lighten';
  for (const [x, y, r, gold] of list) { const c = glow(r, gold ? GOLDEN : WARM, gold ? 'g' : 'w'), X = round((x - ox) / 4 - c.width / 2), Y = round((y - oy) / 4 - c.height / 2); if (X < 241 && Y < 161 && X + c.width > 0 && Y + c.height > 0) g.drawImage(c, X, Y); }
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(dark, ox - cx, oy - cy, 964, 644); ctx.restore();
}
const wash = (ctx, c) => { ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = c; ctx.fillRect(0, 0, 960, 640); ctx.restore(); };
const blend = (c, k) => { const n = parseInt(c.slice(1), 16); return '#' + [16, 8, 0].map(s => round(255 - (255 - (n >> s & 255)) * k).toString(16).padStart(2, '0')).join(''); };
// ---- the patterns flying home
const flying = (n, f) => picture(`veldtfly ${n} ${f}`, 34, 20, () => { const C = [['#d8b46c', '#a83440', '#2f6a6c'], ['#e8dcc0', '#c23c62', '#e0a030'], ['#2e2244', '#ffc04a', '#d8604a'], ['#8c3c34', '#f0e0bc', '#e0a030']][n % 4], p = band(0, n, C); for (let x = 1; x < 32; x++) { const o = 4 + round(sin(x * 0.28 + f * 1.57) * 3); for (let y = 0; y < 11; y++) { const c = p(x, y); dot(x, y + o, y === 0 || y === 10 ? tone(c, -0.2) : sin(x * 0.28 + f * 1.57) > 0.5 ? tone(c, 0.16) : c); } dot(x, o - 1, '#24121a'); dot(x, 11 + o, '#24121a'); } });
function homing(ctx, ws, cx, cy, clock) { const t = ws.t - (ws.fly ?? -9999); if (t > 620) return; for (let i = 0; i < 70; i++) { const a = i * 2.4, s = (t - (i % 23) * 8) * 8; if (s < 0) continue; const x = SITE.hall[0] + cos(a) * s, y = SITE.hall[1] - 200 + sin(a) * s * 0.7 + sin(t * 0.07 + i) * 26; stamp(ctx, flying(i % 8, floor(clock / 6 + i) % 4), x, y, cx, cy); } }
const ghost = picture.bind(null, 'veldtghost', 8, 13, () => { for (let y = 0; y < 13; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2 === 0 && !(y < 1 && (x < 2 || x > 5)) && !(y > 10 && (x === 3 || x === 4)) && !(y > 5 && y < 10 && (x < 1 || x > 6))) dot(x, y, '#ffe8b8'); });

// ---- the doll of you: your own coat, woven, with a seam down it
const twins = new Map();
function twinPic(o, face, f) {
  const key = `${o} ${face} ${f}`; let c = twins.get(key); if (c) return c; c = Object.assign(document.createElement('canvas'), { width: 60, height: 60 }); const k = c.getContext('2d', { willReadFrequently: true }); drawCrewMember(k, o, 30, 30, 60, face, false, f); const im = k.getImageData(0, 0, 60, 60), d = im.data; let n = 0, x0 = 60, x1 = 0, y0 = 60, y1 = 0;
  for (let y = 0; y < 60; y++) for (let x = 0; x < 60; x++) if (d[(y * 60 + x) * 4 + 3] > 90) { n++; x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y); } if (!n) return c;
  const mid = round((x0 + x1) / 4) * 2, put = (x, y, r, g, b) => { for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const a = ((y + j) * 60 + x + i) * 4; if (d[a + 3] > 90) { d[a] = r; d[a + 1] = g; d[a + 2] = b; } } };
  for (let y = 0; y < 60; y += 2) for (let x = 0; x < 60; x += 2) { const a = (y * 60 + x) * 4, w = ((x >> 1) + (y >> 1)) % 3 === 0 ? 0.72 : ((x >> 1) - (y >> 1) + 60) % 3 === 0 ? 1.1 : 0.94; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const b = a + (j * 60 + i) * 4; d[b] = min(255, d[b] * w + 8); d[b + 1] = min(255, d[b + 1] * w * 0.97); d[b + 2] = min(255, d[b + 2] * w * 0.9); } }
  for (let y = y0 + 2; y < y1 - 2; y += 2) { if ((y >> 1) % 3 !== 2) put(mid, y, 58, 24, 34); if ((y >> 1) % 3 === 0) { put(mid - 2, y, 244, 224, 180); put(mid + 2, y, 244, 224, 180); } } for (let x = x0 + 4; x < x1 - 4; x += 4) put(x & ~1, (y0 + round((y1 - y0) * 0.62)) & ~1, 244, 224, 180);
  k.putImageData(im, 0, 0); twins.set(key, c); return c;
}
/** (x, y): its feet. */
function twin(ctx, o, x, y, face, m, cx, cy, clock, bare = false, up = 0) {
  const c = twinPic(o ?? 0, face ?? 'down', m ? floor(clock / 15) % 2 : 0), X = round((x - 30) / 2) * 2 - cx, Y = round((y - 54 - up) / 2) * 2 - cy; ctx.fillStyle = '#3a2430'; ctx.fillRect(round(x - 16) - cx, round(y - 2) - cy, 32, 4); if (!bare) strings(ctx, x, y - 50 - up, cx, cy, clock, lean(x)); ctx.drawImage(c, X, Y);
}

// ---- the guards
const barOver = (ctx, x, y, k, w, cx, cy) => { const X = round(x - w / 2) - cx, Y = round(y) - cy; ctx.fillStyle = '#24121a'; ctx.fillRect(X - 2, Y - 2, w + 4, 8); ctx.fillStyle = '#5a3040'; ctx.fillRect(X, Y, w, 4); ctx.fillStyle = '#ff6a4a'; ctx.fillRect(X, Y, round(w * max(0, k)), 4); };
function guards(ctx, ws, cx, cy, clock, list, on) {
  const live = V.active(ws); for (const f of ws.foes ?? []) {
    if (!on(f.x, f.y, 300, 420) && !on(f.tx ?? f.x, f.ty ?? f.y, 200, 200)) continue; const how = over(ws, f.q, f.x, f.y), big = f.k === 'porter';
    if (f.free) { if (f.k === 'spitter' && !f.low) continue; const two = f.k === 'pair' ? [[f.x - 24, f.y], [f.x + 24, f.y]] : [[f.x, f.y]]; two.forEach(([x, y], i) => list.push({ y: y - 26, draw: () => foot(ctx, big ? M.porterArt('front', 'rest', 0) : doll(KINDS[f.q][(f.i + i) % 4], f.q, f.i + i, 'sit', 0), x, y, cx, cy, D) })); if (f.fl > 0) f.fl; continue; }
    if (!awake(f, live)) { if (f.k === 'spitter') continue; } const s = f.s === 'idle' ? 'go' : f.s, white = f.fl > 0 && f.fl % 4 > 1, put = (c, x, y, up = 0, flip = false) => foot(ctx, white ? vary(c, 'flash') : as(c, how), x, y - up, cx, cy, D, flip), walk = f.m ? 1 + floor(clock / 8) % 2 : 0, dir = f.dy > 0.55 ? 'front' : f.dy < -0.55 ? 'back' : 'side', flip = dir === 'side' && f.dx < 0, hurt = f.hp < HP[f.k];
    const top = (x, y, h) => { strings(ctx, x, y - h, cx, cy, clock, lean(x)); if (hurt) barOver(ctx, x, y - h - 12, f.hp / HP[f.k], big ? 90 : 44, cx, cy); };
    if (f.k === 'shield') list.push({ y: f.y - 26, draw: () => { put(M.shieldArt(dir, s === 'hit' ? 'go' : s, walk), f.x, f.y, 0, flip); top(f.x, f.y, 96); if (ws.t - (f.clang ?? -99) < 8) stamp(ctx, sparks(), f.x + f.dx * 26, f.y - 20 + f.dy * 10, cx, cy); } });
    else if (f.k === 'jack') { if (s === 'wind' || s === 'hit') list.push({ y: -1e6, draw: () => M.mark(ctx, f.tx, f.ty, 46, s === 'hit' ? 1 : f.t / 46, cx, cy) }); if (s === 'hit') { const k = min(1, f.t / 26); list.push({ y: f.y, draw: () => put(M.jackArt('up', 0), f.x, f.y, sin(k * PI) * 170 + 10) }); } else if (s === 'rest') list.push({ y: f.y - 26, draw: () => { put(M.jackArt('rest', floor(clock / 12) % 2), f.x, f.y); top(f.x, f.y, 70); } }); else list.push({ y: f.y - 26, draw: () => { put(M.boxArt(s === 'wind' ? floor(clock / 3) % 2 : floor(clock / 30) % 2, s !== 'go' || f.s === 'go'), f.x + (s === 'wind' && clock % 4 < 2 ? 2 : 0), f.y); if (hurt) barOver(ctx, f.x, f.y - 84, f.hp / HP.jack, 44, cx, cy); } }); }
    else if (f.k === 'pair') { const st = s === 'wind' ? 'wind' : s === 'rest' ? 'rest' : 'go'; for (const [n, x, y] of [[0, f.x, f.y], [1, f.bx, f.by]]) list.push({ y: y - 26, draw: () => { const c = M.twinArt(n, st, walk); foot(ctx, (n ? 'b' : 'a') === f.fl2 && f.fl > 0 ? vary(c, 'flash') : as(c, how), x, y, cx, cy, D, x > (f.x + f.bx) / 2); } }); list.push({ y: (f.y + f.by) / 2 - 25, draw: () => { span(ctx, f.x, f.y - 40, f.bx, f.by - 40, cx, cy, st === 'wind' ? 0 : 14, white ? ['#ffffff'] : SILK); const x = (f.x + f.bx) / 2, y = (f.y + f.by) / 2; if (hurt) barOver(ctx, x, y - 70, f.hp / HP.pair, 44, cx, cy); } }); }
    else if (f.k === 'spitter') { const up = f.low || s === 'fall' ? 0 : f.up; if (s === 'wind') list.push({ y: -1e6, draw: () => M.mark(ctx, f.tx, f.ty, 36, f.t / 52, cx, cy) }); list.push({ y: (up ? 1 : 0) + f.y - 24, draw: () => { put(M.spitArt(s === 'wind' ? 'wind' : s === 'rest' ? 'rest' : 'go', 0), f.x, f.y, up + (s === 'fall' ? sin(f.t / 24 * PI) * 80 : 0)); if (hurt) barOver(ctx, f.x, f.y - up - 90, f.hp / HP.spitter, 44, cx, cy); } }); if (s === 'taut') list.push({ y: f.ty - 20, draw: () => { span(ctx, f.x, f.y - up - 40, f.tx, f.ty - 4, cx, cy, clock % 6 < 3 && f.fl ? 10 : 3, SILK); foot(ctx, knotArt(true), f.tx, f.ty - 8, cx, cy); } }); }
    else { if (f.act === 'jump' && (s === 'wind' || s === 'hit')) list.push({ y: -1e6, draw: () => M.mark(ctx, f.tx, f.ty, 74, s === 'hit' ? 1 : f.t / 50, cx, cy) }); const up = s === 'hit' && f.act === 'jump' ? sin(min(1, f.t / 32) * PI) * 200 : 0; list.push({ y: f.y - 26, draw: () => { put(M.porterArt(dir, s === 'hit' ? 'go' : s, walk), f.x, f.y, up, flip); top(f.x, f.y - up, 172); } }); }
  }
}
const sparks = picture.bind(null, 'vsparks', 15, 15, () => { for (const [x, y] of [[7, 0], [7, 2], [0, 7], [2, 7], [14, 7], [12, 7], [2, 2], [3, 3], [12, 2], [11, 3], [7, 14], [7, 12]]) rect(x, y, 2, 2, '#fff0a8'); });
const flag = f => picture(`vflag ${f}`, 13, 22, () => { rect(2, 0, 2, 22, '#6a4428'); for (let y = 0; y < 9; y++) for (let x = 0; x < 9 - abs(y - 4) * 0.4; x++) dot(4 + x, 1 + y + (x > 4 && f ? 1 : 0), (x + y) % 5 === 0 ? '#fff0a8' : '#ffc83c'); });
const carried = m => picture(`veldtcloth ${m}`, 13, 11, () => { quad(1, 1, 10, 8, { 0: '#f0e8d8', 1: '#d03a40', 2: '#ecb830', 4: '#3468c0', 3: '#e07c2c', 6: '#3f9a5a', 5: '#8c44a4', 8: '#6a5038' }[m] ?? '#f0e8d8', (x, y, c) => (x % 4 === 0 ? tone(c, -0.2) : c), { rag: 0 }); });
const torch = f => picture(`vtorch ${f}`, 9, 16, () => { rect(4, 8, 2, 8, '#6a4428'); for (let i = 0; i < 6; i++) { const h = 3 + floor(hash(i, f, 3) * 6); for (let j = 0; j < h; j++) dot(2 + i, 8 - j, j < 2 ? '#fff0a8' : j < 4 ? '#ffb43c' : '#e8602c'); } });
/** What each leader leaves you. */
export const toolArt = k => picture(`vtool ${k}`, 20, 20, () => { const was = rough(0), Q = { rag: 0 }; if (k === 0) { line(5, 2, 11, 12, '#d8d8e4', 2); line(14, 2, 8, 12, '#a8a4b4', 2); for (const x of [5, 13]) { quad(x - 3, 13, 6, 5, '#d8504a', null, Q); rect(x - 1, 15, 2, 2, '#24121a'); } } else if (k === 1) { rect(9, 1, 2, 3, '#e0a838'); quad(5, 4, 10, 2, '#e0a838', null, Q); quad(5, 7, 10, 9, '#ffd27a', null, Q); rect(8, 9, 4, 6, '#fff6cc'); quad(4, 17, 12, 2, '#e0a838', null, Q); } else if (k === 2) { poly([[4, 2], [15, 2], [16, 9], [12, 17], [7, 17], [3, 9]], '#f0e4d4', null, Q); rect(5, 7, 4, 2, '#24121a'); rect(11, 7, 4, 2, '#24121a'); rect(7, 13, 6, 1, '#c23c4a'); } else { line(3, 17, 15, 3, '#d8d8e4', 2); dot(15, 3, '#24121a'); for (const [x, y] of [[16, 3], [17, 5], [16, 8], [13, 10], [12, 13], [14, 16], [17, 17]]) rect(x, y, 2, 2, '#ffc83c'); } rough(was); });

const mover = byId('mover'), hall = byId('hall'), bell = byId('bell');
let lights = [], snow = 0, dusk = 0;
const ease = k => k * k * (3 - 2 * k);

export const artVeldt = {
  camera(ws, p) {
    if (p.watch) return { x: round(p.watch.x), y: round(p.watch.y) }; if (p.vg && ws.gf) return STAGE; const k = V.place(p); if (k === 'loom') return Loom.camera(ws, p); if (k === 'room') return Rooms.camera(ws, p); if (k === 'roof') { const R = V.roofAt(p.x, p.y); return { x: R.x, y: R.y + 20 }; }
    if (p.vscene) { const { s, t } = p.vscene, [x, y] = S.look(s), a = ease(max(0, min(1, t / 46, (V.SCENE - t) / 34))); return { x: round(p.x + (x - p.x) * a), y: round(p.y + (y - p.y) * a) }; } return null;
  },
  paint(g, ws, cx, cy, clock, p) {
    const ctx = g.ctx, k = V.place(p); ctx.imageSmoothingEnabled = false; cx = round(cx); cy = round(cy);
    if (p?.vg && ws.gf) return paintFight(g, ws, clock); if (k === 'room') return Rooms.paint(ctx, ws, cx, cy, clock, p); if (k === 'roof') return Roof.paint(ctx, ws, cx, cy, clock, p); if (k === 'plank') return Roof.paintPlanks(ctx, ws, cx, cy, clock); if (k === 'loom') return Loom.paint(ctx, ws, cx, cy, clock, p);
    if (k === 'run') return Under.runFloor(ctx, cx, cy); if (k === 'cellar') return Under.cellarPaint(ctx, ws, cx, cy, clock, pts => goldLine(ctx, pts, cx, cy, clock));
    ground(ctx, cx, cy); laid(ctx, cx, cy, 'snow', (x, y) => !V.thawed(ws, x, y)); laid(ctx, cx, cy, 'grey', (x, y) => !V.dyed(ws, x, y)); ahead(cx, cy); laidAhead(cx, cy, ws.step <= S.MARIONETTE + 2, ws.step <= S.MASK + 2);
    for (const b of BRIDGE) if (b.left < cx + 960 && b.left + b.w * 4 > cx && b.top < cy + 640 && b.top + b.h * 4 > cy) ctx.drawImage(b.deck(), b.left - cx, b.top - cy, b.w * 4, b.h * 4);
    if (!ws.won && ws.step < S.HALL) goldLine(ctx, STRING, cx, cy, clock, !V.night(ws)); const r = ws.step <= S.HALL && !ws.won ? S.route(ws.step) : null; if (r) goldLine(ctx, r, cx, cy, clock);
    if (ws.step <= S.PLATES) V.PLATE.forEach(([x, y], i) => stamp(ctx, M.plateArt(ws.on?.[i] ? 1 : 0), x, y + 14, cx, cy));
  },
  standing(g, ws, cx, cy, clock, p) {
    const ctx = g.ctx, k = V.place(p), list = []; ctx.imageSmoothingEnabled = false; cx = round(cx); cy = round(cy); lights = [];
    if (p?.vg && ws.gf) return standingFight(ws).map(o => ({ ...o, draw: () => o.draw(ctx) })); if (k === 'room') return Rooms.standing(ctx, ws, cx, cy, clock, p); if (k === 'roof') return Roof.standing(ctx, ws, cx, cy, clock, p); if (k === 'loom') return Loom.standing(ctx, ws, cx, cy, clock, p);
    const s = ws.step, one = (y, c, x, d = 4, flip = false, up = 0) => list.push({ y: y - 26, draw: () => foot(ctx, c, x, y - up, cx, cy, d, flip) }), on = (x, y, w = 160, h = 260) => x > cx - w && x < cx + 960 + w && y > cy - 20 && y < cy + 640 + h, f = stepOf(clock), r = ws.riv;
    if (k === 'plank') { if (r && !p?.watch) list.push({ y: r.fall ? 1e6 : r.y - 25, draw: () => twin(ctx, r.o, r.x, r.y, r.face, r.m, cx, cy, clock) }); return list; }
    if (k === 'run') { list.push(...Under.runStanding(ctx, ws, cx, cy, clock)); one(V.RUN.y + V.RUN.winch[1], M.winchArt(p?.vhold ? floor(clock / 5) % 8 : 0), V.RUN.x + V.RUN.winch[0]); return list; }
    if (k === 'cellar') { list.push(...Under.cellarStanding(ctx, cx, cy)); if (!ws.patch?.[1]) one(V.PATCHES[1].at[1], M.patchArt(floor(clock / 10) % 4), V.PATCHES[1].at[0]); return list; }
    const nightly = V.night(ws), dull = ws.step <= S.UNPICKER;
    for (const b of seen(cx - 40, cy - 40, cx + 1000, cy + 700)) {
      if (b.thing) { const up = b.q === 'gate' && b.k !== 'plume' && b.k !== 'bush' ? V.lift(ws, b.x, b.y, b.n) : 0, how = over(ws, b.q, b.x, b.y) ?? (b.q === 'loom' && dull && (b.k === 'plume' || b.k === 'bush') ? 'fall' : null); one(b.y, as(P.prop(b.k, b.v), how), b.x, 4, false, up); if (up > 6) list.push({ y: b.y - 25, draw: () => strings(ctx, b.x, b.y - up - 56, cx, cy, clock + b.n * 9, lean(b.x)) }); if (b.k === 'lamp') lights.push([b.x + (b.v === 1 ? 0 : 12), b.y - 14, 30]); continue; }
      const bare = V.bareNow(ws, b); house(ctx, b, bare, over(ws, b.q, b.x, b.y), cx, cy, list, clock); if (b.in && !bare) lights.push([b.dx, b.dy + 6, 20], [b.x, b.y - 100, 24]);
    }
    // grass and flowers, only in the fields and by the walls
    for (let j = floor((cy - 20) / 42); j * 42 < cy + 680; j++) for (let i = floor((cx - 60) / 58); i * 58 < cx + 1020; i++) { const h = hash(i, j, 77), n = fbm(i, j, 7, 78), petals = fbm(i + 90, j, 5, 81) > 0.6; if (h > (n > 0.56 ? 0.72 : n > 0.5 ? 0.3 : petals ? 0.3 : 0.03)) continue; const x = i * 58 + floor(hash(i, j, 79) * 46), y = j * 42 + floor(hash(i, j, 80) * 34); if (grassy(i, j, x, y)) one(y, petals && h < 0.4 ? P.bloom((floor(fbm(i, j, 30, 82) * 7.9) + (hash(i, j, 85) < 0.14 ? 1 : 0)) % 4 + (h < 0.14 ? 4 : 0)) : P.tuft(floor(hash(i, j, 83) * 9.6)), x, 4, h < 0.2, -8); }
    // the wall of pins, with two threads from pin to pin
    PIN.forEach((q, i) => { if (!on(q.x, q.y, 60, 170)) return; const n = PIN[i + 1], sn = !!over(ws, q.y < 4000 && q.x < 7600 ? 'wool' : '', q.x, q.y); list.push({ y: q.y - 26, draw: () => { foot(ctx, M.pin(q.v, q.small, sn), q.x, q.y, cx, cy); if (!q.last && n) M.wallThread(ctx, q, n, cx, cy, q.small ? 80 : 120); } }); });
    // boards along the main street's edges: footlights, as on a stage
    for (const [x, y, i] of FOOTLIGHTS) if (on(x, y, 40, 60)) { one(y, M.footlight(over(ws, quarterAt(x, y), x, y) ? 0 : floor(clock / 9 + i) % 2), x); lights.push([x, y - 14, 12, 1]); }
    fences(ctx, cx, cy, list); if (on(3645, 5930)) one(5930, P.gateArt(), 3645);
    for (const b of BRIDGE) if (b.rail && b.left < cx + 960 && b.left + b.w * 4 > cx && b.top < cy + 640 && b.top + 400 > cy) list.push({ y: b.foot - 26, draw: () => ctx.drawImage(b.rail(), b.left - cx, b.y0 + 36 - 88 - cy, b.w * 4, 160) });
    marks(ctx, ws, cx, cy, clock, p, list, one, on); bars(ctx, ws, cx, cy, clock, p, list, one, on);
    for (const [t, x, y] of S.SIGNS) if (on(x, y, 220, 120)) list.push({ y: y - 26, draw: () => M.sign(g, t, x, y, cx, cy) });
    // the dolls
    for (const q of dolls(cx - 120, cy - 60, cx + 1080, cy + 860)) {
      const a = V.dollAt(ws, q); if (!on(q.x, q.y, 80, 240)) continue; const own = a.free && (q.i % 5), up = a.lift, pose = a.free ? (a.sit ? (a.t < 110 ? 'sit' : 'look') : ['look', 'sit', 'play', 'walk', 'look'][own]) : up > 8 ? 'hang' : 'work', fr = a.ice ? 1 : floor((clock + q.i * 13) / (a.free ? 22 : 11)) % 4, how = a.free ? null : a.ice ? 'snow' : over(ws, q.q, q.x, q.y), dance = a.free && own === 3 && !a.sit ? round(sin((clock + q.i * 40) / 50) * 14) : 0;
      list.push({ y: q.y - 26, draw: () => { foot(ctx, as(doll(q.kind, q.q, q.i, pose, fr), how), q.x + dance, q.y - up, cx, cy, D, q.flip !== dance < 0 && q.flip); if (!a.free) strings(ctx, q.x, q.y - up - 72, cx, cy, clock + q.i * 17, lean(q.x)); else if (a.t < 26) strings(ctx, q.x, q.y - 72 - a.t * 11, cx, cy, clock, lean(q.x)); } }); if (nightly) lights.push([q.x, q.y - 30, 18]);
    }
    for (const c of V.CARRIERS) { if (!V.carrying(ws, c)) continue; const a = V.carrierAt(ws, c); if (!on(a.x, a.y, 90, 200)) continue; const how = over(ws, quarterAt(a.x, a.y), a.x, a.y); list.push({ y: a.y - 26, draw: () => { foot(ctx, doll(KINDS[S.QNAME[c.q]][c.i % 4], S.QNAME[c.q], c.i, 'carry', 0), a.x, a.y - (f % 2) * 2, cx, cy, D, a.flip); stamp(ctx, goods(c.q), a.x, a.y - 26 - (f % 2) * 2, cx, cy, D, a.flip); strings(ctx, a.x, a.y - 72, cx, cy, clock + c.i * 31, lean(a.x)); } }); }
    if (ws.rung?.length && !ws.won) for (const c of V.CROWD) { const a = V.crowdAt(ws, c); if (a && on(a.x, a.y, 60, 200)) { one(a.y, doll(KINDS[S.QNAME[c.g]][c.i % 4], S.QNAME[c.g], c.i, a.still ? 'look' : 'walk', a.still ? 0 : f), a.x, D, a.flip); lights.push([a.x, a.y - 30, 18]); } }
    guards(ctx, ws, cx, cy, clock, list, on);
    REST.forEach(([x, y], i) => { if (!on(x, y)) return; const q = quarterAt(x, y) ?? 'gate'; one(y, M.kettle(floor(clock / 14) % 3), x); one(y + 6, doll(KINDS[q][i % 4], q, i, 'sit', 0), x - 74, D); one(y + 2, doll(KINDS[q][(i + 2) % 4], q, i + 1, 'sit', 0), x + 74, D, true); lights.push([x, y - 20, 34]); });
    // the doll of you, its four copies, and the little one that knows the way
    if (r && on(r.x, r.y, 80, 200) && !(s === S.PLANKS)) list.push({ y: r.y - 26, draw: () => (r.sit ? foot(ctx, sitting(r.o), r.x, r.y, cx, cy, D) : twin(ctx, r.o, r.x, r.y, r.face, r.m, cx, cy, clock, !!r.cut)) });
    if (s === S.FIVE && ws.five && on(MARKS.mask.x, MARKS.mask.y, 400, 300)) V.FIVE_AT.forEach((_, i) => { const a = V.fiveAt(ws, i); list.push({ y: a.y - 26, draw: () => twin(ctx, ws.five.o, a.x, a.y, a.face, a.m, cx, cy, clock + i) }); });
    const l = ws.lead; if (l && l.x !== undefined && on(l.x, l.y, 60, 120) && !p?.vscene && (!p || hypot(l.x - p.x, l.y - p.y - 24) > 40)) list.push({ y: l.y - 26, draw: () => { foot(ctx, doll('peg', 'dye', 4, l.m ? 'walk' : 'look', f), l.x, l.y, cx, cy, D, l.f); foot(ctx, flag(floor(clock / 10) % 2), l.x + (l.f ? -16 : 16), l.y - 50 - (l.m ? 0 : floor(clock / 10) % 2 * 6), cx, cy, D, l.f); } });
    if (s < S.MASTER && !ws.won) { const [x, y] = S.STEPS[s][1]; if (on(x, y, 60, 300)) list.push({ y: 1e6, draw: () => stamp(ctx, knotOver(floor(clock / 6) % 4), x, y - 96 + round(sin(clock / 18) * 2) * 4, cx, cy) }); }
    for (const q of ws.goats ?? []) if (on(q.x, q.y, 80, 120)) one(q.y, as(P.goatArt(q.c, q.m ? [0, 1, 0, 2][f] : 0, !q.m && floor((clock + q.c * 50) / 60) % 3 === 1), s < S.GOATS ? 'snow' : null), q.x, 4, q.hx < 0);
    V.FLOCKS.forEach(([x, y], k3) => { if (!on(x, y, 500, 700)) return; const t = ws.t - (ws.flocks?.[k3] ?? -9999); for (let i = 0; i < 9; i++) { const a = x + hash(i, k3, 21) * 190 - 95, b = y + hash(i, k3, 22) * 110 - 55; if (t > 900) one(b, P.birdArt(0, i % 3), a, 4, hash(i, k3, 23) < 0.5, (clock + i * 17) % 60 < 5 ? 4 : 0); else if (t < 190) { const u = max(0, t - i * 3) * (4.4 + hash(i, 1, 4) * 2), dir = hash(i, k3, 24) < 0.5 ? -1 : 1; list.push({ y: 1e5, draw: () => stamp(ctx, P.birdArt(1 + floor((clock + i * 3) / 4) % 2, i % 3), a + dir * u, b - u * 0.62 - 20, cx, cy, 4, dir > 0) }); } } });
    const px = p && !p.watch ? p : null; if (px?.vcloth !== undefined && px?.vcloth !== null && px) list.push({ y: p.y + 1, draw: () => stamp(ctx, carried(p.vcloth), p.x, p.y - 26, cx, cy) }); if (px?.vfire) { list.push({ y: p.y + 1, draw: () => stamp(ctx, torch(floor(clock / 5) % 4), p.x + (p.face === 'left' ? -20 : 20), p.y + 6, cx, cy) }); lights.push([p.x, p.y, 40, 1]); }
    next1(ws, cx, cy, p); return list;
  },
  riding: (ws, p) => !!p.watch,
  shade(g, ws, x, y, clock, p) {
    const ctx = g.ctx, k = V.place(p), cx = round(p.x - x), cy = round(p.y - y); ctx.imageSmoothingEnabled = false; if (p.vg && ws.gf) return overFight(g, ws, p);
    if (k === 'town') {
      const at = p.watch ?? p, q = quarterAt(at.x, at.y + 24), cold = q === 'wool' && !V.thawed(ws, at.x, at.y), eve = !V.night(ws) && !ws.won && ws.step <= S.UNPICKER ? max(0, min(1, (at.x - 8650) / 420)) : 0; snow += ((cold ? 1 : 0) - snow) * 0.06; dusk += (eve - dusk) * 0.1;
      if (V.night(ws)) { const L = lights; L.push([p.x, p.y + 10, 24]); if (ws.lead?.x) L.push([ws.lead.x, ws.lead.y - 20, 22, 1]); nightfall(ctx, cx, cy, L, '#4c4a86'); } else { if (snow > 0.04) wash(ctx, blend('#b4c4ec', snow)); if (dusk > 0.04) wash(ctx, blend('#f0b48c', dusk)); }
      if (snow > 0.1) { ctx.fillStyle = '#f4f8fc'; for (let i = 0; i < 46 * snow; i++) { const a = hash(i, 3, 1), X = (a * 1100 + clock * (0.5 + a) + sin(clock / 30 + i) * 12 - cx * 1) % 980, Y = (hash(i, 5, 1) * 700 + clock * (1.4 + hash(i, 6, 1)) - cy) % 660; ctx.fillRect(floor(((X + 980) % 980) / 4) * 4, floor(((Y + 660) % 660) / 4) * 4, 4, 4); } }
      if (dusk > 0.3) for (let i = 0; i < 14; i++) { const X = (hash(i, 7, 1) * 1100 + clock * 0.9 + sin(clock / 22 + i) * 26 - cx) % 980, Y = (hash(i, 8, 1) * 700 + clock * 0.8 - cy) % 660; ctx.fillStyle = ['#d8602c', '#e8a03c', '#a83c34'][i % 3]; ctx.fillRect(floor(((X + 980) % 980) / 4) * 4, floor(((Y + 660) % 660) / 4) * 4, i % 2 ? 8 : 4, 4); }
      if (ws.fly) homing(ctx, ws, cx, cy, clock); if (p.watch) Roof.lookout(ctx, ws, p, clock, V.spotted(ws, p)); else if (hiding(p.x, p.y + 24)) stamp(ctx, ghost(), p.x, p.y + 28, cx, cy);
    } else if (k === 'cellar') nightfall(ctx, cx, cy, [[p.x, p.y + 6, 62], ...Under.cellarLights()], '#2c2a4c'); else if (k === 'room') Rooms.shade(ctx, ws, cx, cy, clock, p); else if (k === 'loom') Loom.shade(ctx, ws, cx, cy, clock, p);
    if (p.hop?.kind === 'caught') for (const d of [-14, 14]) span(ctx, p.x + d, p.y - (p.lift ?? 0) - 10, p.x + d * 3, cy - 20, cx, cy, 0, SILK);
    if (p.vhold) holdBar(g, p.vhold.x - cx, p.vhold.y - cy - 96, p.vhold.n ? p.vhold.t / p.vhold.n : 0);
    const most = hearts(ws), hp = p.vhp ?? most; if (k === 'town' && !p.vscene && !p.watch && !ws.won && (p.vfoe || p.vinv > 0 || hp < most)) for (let i = 0; i < most; i++) stamp(ctx, M.heart(i < hp ? 1 : 0, i > 3 ? 1 : 0), x + (i - (most - 1) / 2) * 24, y - 44, 0, 0, 2);
    if (p.vgot) { const t = p.vgot.t, u = min(1, (170 - t) / 14); stamp(ctx, toolArt(p.vgot.k), x, y - 40 - u * 30, 0, 0); }
    if (p.vfade > 0) { ctx.globalAlpha = min(1, p.vfade / 12); ctx.fillStyle = '#120a14'; ctx.fillRect(0, 0, 960, 640); ctx.globalAlpha = 1; }
    if (p.vscene) scene(g, p.vscene, clock);
  },
  hud(g, ws) { if (ws.boss) Loom.hud(g, ws); },
};
/** Two dark bars and the words: what is wrong, and what to do. */
function scene(g, { s, t }, clock) {
  const ctx = g.ctx, lines = S.STEPS[s][2].filter(Boolean), k = ease(max(0, min(1, t / 22, (V.SCENE - t) / 18))), h = floor((lines.length > 2 ? 150 : 122) * k / 4) * 4; ctx.fillStyle = '#180c16'; ctx.fillRect(0, 0, 960, h); const low = floor(h * 0.4 / 4) * 4; ctx.fillRect(0, 640 - low, 960, low); ctx.fillStyle = '#e0a838'; ctx.fillRect(0, h, 960, 4); ctx.fillRect(0, 636 - low, 960, 4); if (k < 1) return;
  lines.forEach((l, i) => { if (t < 26 + i * 26) return; g.text(l, round(480 - textWidth(l, 2) / 2), 36 + i * 32, 2, i === lines.length - 1 ? '#ffd86a' : '#f4e8d0'); }); if (t > 60 && floor(clock / 24) % 2) g.text('E', 930, h - 24, 2, '#a88458');
}
const sitting = o => { const k = `sit ${o}`; let c = twins.get(k); if (c) return c; const a = twinPic(o ?? 0, 'down', 0); c = Object.assign(document.createElement('canvas'), { width: 30, height: 32 }); const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(a, 0, 0, 60, 46, 0, 5, 30, 23); if (twins.has(`${o ?? 0} down 0`)) twins.set(k, c); return c; };

/** The story's big things. */
function marks(ctx, ws, cx, cy, clock, p, list, one, on) {
  const s = ws.step, m = MARKS, turn = id => (p?.vhold?.id === id ? floor(clock / 5) % 8 : 0), dye = over(ws, 'dye', m.mask.x, m.mask.y), wet = over(ws, 'dye', m.mill.x, m.mill.y);
  if (on(m.well.x, m.well.y)) one(m.well.y, M.wellArt(turn('well')), m.well.x); if (on(m.winch2.x, m.winch2.y)) one(m.winch2.y, M.winchArt(ws.both ? floor(clock / 5) % 8 : 0), m.winch2.x);
  if (on(m.door.x, m.door.y, 200, 400)) one(m.door.y, M.doorArt(s >= S.HINGE && clock % 90 < 50 ? 1 : 0, s > S.HINGE ? 1 : 0), m.door.x);
  if (on(m.forge.x, m.forge.y, 220, 460)) { one(m.forge.y, M.forgeArt(floor(clock / 6) % 3, s >= S.MARIONETTE), m.forge.x); lights.push([m.forge.x + 96, m.forge.y, 40]); }
  if (on(m.mask.x, m.mask.y, 220, 440)) one(m.mask.y, as(M.maskArt(s >= S.FIVE && s <= S.MASK ? (p && p.x > m.mask.x ? 2 : 1) : 0, s > S.MASK ? 1 : 0), dye), m.mask.x);
  if (on(m.mill.x, m.mill.y, 160, 320)) { const tied = s > S.MILL ? 0 : [0, 1, 2].reduce((a, i) => a + (ws.mill?.[i] ? 0 : 1 << i), 0); one(m.mill.y, as(M.millArt(s > S.MILL ? floor(clock / 5) % 6 : 0, tied), wet), m.mill.x); }
  for (const k of ['hatchW', 'hatchD', 'hatchG']) if (on(m[k].x, m[k].y)) { one(m[k].y, M.hatchArt(s >= S.CELLAR ? 1 : 0), m[k].x); if (s >= S.CELLAR) lights.push([m[k].x, m[k].y, 14]); }
  BRAZIERS.forEach(([x, y], i) => { if (!on(x, y)) return; const lit = ws.fire?.[i] || s > S.FIRE ? 1 : 0; one(y, M.brazier(lit, lit ? floor((clock + i * 7) / 6) % 4 : 0), x); if (lit) lights.push([x, y - 20, 40]); });
  if (on(...SITE.dye, 420, 300)) { DYE.vats.forEach(([x, y], i) => { const [v] = V.vat(ws, i); one(y, as(P.dyeVat(i, v, floor(clock / 8) % 3), s < S.DYES ? 'grey' : null), x); if (v === 2) lights.push([x, y - 30, 26, 1]); }); DYE.poles.forEach(([x, y], i) => one(y, P.flagPole(['#e07c2c', '#3f9a5a', '#8c44a4'][i], !!ws.hung?.[i]), x)); one(DYE.basket[1], P.basketArt(), DYE.basket[0]); one(DYE.trough[1], P.prop('trough', 0), DYE.trough[0]); }
  if (s >= S.ROOFS_) for (const r of V.ROOFS) if (on(r.ladder[0], r.ladder[1])) list.push({ y: r.ladder[1] - 25, draw: () => stamp(ctx, ladder(), r.ladder[0], r.ladder[1] + 6, cx, cy) });
  if (on(bell.x, bell.y, 200, 620)) { const w = V.swing(ws), k2 = 0.5 - 0.5 * cos(w * PI * 2), hot = V.low(ws), kx = V.ROPE[0], ky = bell.y - 76 + k2 * 44; list.push({ y: bell.y - 25, draw: () => { stamp(ctx, bellArt(2 + round(sin(w * PI * 2) * (ws.bell?.n || ws.won ? 2 : 1))), bell.x, bell.y - 332, cx, cy); for (let y = bell.y - 330; y < ky - 16; y += 4) { ctx.fillStyle = floor(y / 4) % 3 ? '#d8bc88' : '#8a744c'; ctx.fillRect(floor(kx / 4) * 4 - cx, floor(y / 4) * 4 - cy, 4, 4); } stamp(ctx, knotArt(hot), kx, ky + 20, cx, cy); } }); if (hot) lights.push([kx, ky, 14, 1]); }
  if (s >= S.HALL && !ws.won && on(hall.x, hall.y, 200, 640)) { list.push({ y: hall.y - 25, draw: () => stamp(ctx, doorOpen(floor(clock / 7) % 4), hall.x, hall.y, cx, cy) }); lights.push([hall.x, hall.y + 10, 46, 1]); }
  if (s >= S.TOWER && s <= S.UNPICKER && on(mover.x, mover.y - 200, 260, 400)) list.push({ y: mover.y - 24, draw: () => Loom.lump(ctx, mover.x, mover.y - 236, cx, cy, ws.t) });
  if (on(...V.PATCHES[0].at)) one(V.PATCHES[0].at[1], M.crateArt(ws.tied?.crate ? 1 : 0), V.PATCHES[0].at[0]); V.PATCHES.forEach((q, i) => { if (i > 1 && !ws.patch?.[i] && (i < 4 || ws.porter) && on(...q.at)) one(q.at[1], M.patchArt(floor(clock / 10) % 4), q.at[0]); });
  V.RINGS.forEach(r => r.forEach(([x, y]) => { if (on(x, y)) one(y, M.ringPost(V.has(ws, 3) ? 1 : 0), x); }));
}
/** What bars the ways: strings, ropes, guards, and the harp round the great hall. */
function bars(ctx, ws, cx, cy, clock, p, list, one, on) {
  for (const k in BARS) {
    const { a, b, by } = BARS[k], shut = V.shut(ws, k); if (!on((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 260, 300)) continue; const at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    if (by === 'guards') { for (const t of shut ? [0.24, 0.76] : [-0.12, 1.12]) { const [x, y] = at(t); one(y, M.guardArt(0), x, D, t > 0.5); } if (shut) list.push({ y: max(a[1], b[1]) - 25, draw: () => { const [x0, y0] = at(0.2), [x1, y1] = at(0.8); span(ctx, x0, y0 - 66, x1, y1 - 30, cx, cy, 0, ['#d8d8e4', '#a8a4b4']); span(ctx, x0, y0 - 30, x1, y1 - 66, cx, cy, 0, ['#d8d8e4', '#a8a4b4']); } }); continue; }
    if (!shut) continue; const rows = by === 'strings' ? [0, 1].filter(i => !ws.gate?.[i]).map(i => [i, SILK]) : [[0, ROPES], [1, ROPES], [2, ROPES]];
    list.push({ y: max(a[1], b[1]) - 25, draw: () => { for (const [i, c] of rows) { const h = 26 + i * 30; span(ctx, a[0] + 8, a[1] - h - (i % 2 ? 26 : 0), b[0] - (a[0] === b[0] ? 0 : 8), b[1] - h - (i % 2 ? 0 : 26), cx, cy, 6, c, by === 'ropes' ? 8 : 4); if (by === 'strings') foot(ctx, knotArt(true), V.KNOTS[i][0], a[1] - h - 14, cx, cy); } if (by === 'ropes') { const [x, y] = at(0.5); foot(ctx, knotArt(false), x, y - 50, cx, cy); } } });
  }
  if (ws.step < S.HALL) for (const [x, y, i] of HARPS) if (on(x, y, 20, 300)) list.push({ y: y - 26, draw: () => { ctx.fillStyle = '#3a2030'; ctx.fillRect(x - 8 - cx, y - 4 - cy, 16, 8); for (let j = 0; j < 58; j++) { if (j > 34 && j % 2) continue; if (j > 46 && j % 4) continue; ctx.fillStyle = (j + i * 3 - (clock >> 2)) % 19 === 0 ? '#fff0a8' : j % 6 === 0 ? '#c8902c' : '#ffc83c'; ctx.fillRect(x - cx + (sin((clock + i * 9) / 7) > 0.92 && j % 2 ? 4 : 0), y - 8 - j * 4 - cy, 4, 4); } } });
}
const HARPS = (() => { const n = long(HARP), out = []; for (let s = 0, i = 0; s < n; s += 30, i++) { const [x, y] = along(HARP, s); out.push([floor(x / 4) * 4, floor(y / 4) * 4, i]); } return out; })();
/** Footlights: on both edges of the main street, where nothing else stands. */
const FOOTLIGHTS = (() => { const n = long(MAIN), out = []; for (let s = 90, i = 0; s < n - 40; s += 190, i++) for (const k of [-1, 1]) { const [x, y, dx, dy] = along(MAIN, s), X = floor((x - dy * 66 * k) / 4) * 4, Y = floor((y + dx * 66 * k) / 4) * 4; if (blocked(X, Y, 14) || SQUARES.some(q => hypot(X - q[1], (Y - q[2]) * 1.3) < q[3] + 20) || bank(X, Y) < 30 || (laneDist(X, Y) < -14 && laneDist(X, Y) > -500 && offMain(X, Y) < 54)) continue; out.push([X, Y, i]); } return out; })();
function offMain(x, y) { let d = 1e9; for (let i = 1; i < MAIN.length; i++) { const [a, b] = MAIN[i - 1], [c, e] = MAIN[i], n = hypot(c - a, e - b), t = max(0, min(1, ((x - a) * (c - a) + (y - b) * (e - b)) / (n * n))); d = min(d, hypot(x - a - (c - a) * t, y - b - (e - b) * t)); } return d; }
const grass = new Map();
const grassy = (i, j, x, y) => { const k = i * 1000 + j; let v = grass.get(k); if (v === undefined) grass.set(k, v = !quarterAt(x, y) && bank(x, y) > 40 && laneDist(x, y) > 26 && hem(x, y) > 50 && hypot(x - 2300, y - 5700) > 190 && !PIN.some(q => abs(q.x - x) < 50 && abs(q.y - y) < 40)); return v; };
/** One building's picture a frame, for houses you are about to see. */
function next1(ws, cx, cy, p) { const l = p?.watch ? 520 : 300; for (const b of seen(cx - l, cy - 200, cx + 960 + l, cy + 640 + 420)) if (!b.thing) { const bare = V.bareNow(ws, b), how = over(ws, b.q, b.x, b.y); if (!painted(b, bare)) { building(b, bare); return; } if (how) { const c = building(b, bare); if (!varied(c, how)) { vary(c, how); return; } } } }
