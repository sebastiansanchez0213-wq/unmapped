// THE KING, drawn in pieces that move by themselves, because four hundred people are working him: two boots, a robe, a
// breastplate with a door in it, two arms, a helmet with far too many eyes in the slit. And what he does to the floor:
// cracks, rings of ice, the shadow of a boot, the sweep of the sceptre. All 4 px a dot. Rules in sim/coldcourtking.js.

import { D, tone, mix, hash, dot, get, rect, line, poly, quad, part, bar, lump, stack, snowOn, icicles, picture, stamp, rough, course, steel, grain, RED, GOLD, INK, SNOWLIT, FROST, AMBER } from './coldcourtkit.js';
import { MACHINES, flame } from './coldcourtrooms.js';
import { STAGE, FLOOR, LAMPS, WINCH, DROP, LIFTT, LOCK, SWING, REACH, WAVE, HEARTS, FREED, gap, ring, plate, hem } from '../sim/coldcourtking.js';
import { drawMini } from './coldcourtstaffart.js';
import { JOBS } from '../sim/coldcourtstaff.js';

const C = '#8296dc', ROBE = '#6a3a94', md = (a, n) => ((a % n) + n) % n;
const plates = b => (x, y, c) => (md(y - b, 9) === 0 ? tone(c, -0.24) : md(y - b, 9) === 1 ? tone(c, 0.18) : hash(x >> 2, md(y, 9) >> 1, 5) < 0.06 ? tone(c, 0.12) : c);
const goldT = (x, y, c) => (md(x * 2 + y, 9) === 0 ? tone(c, 0.3) : md(x - y, 13) === 0 ? tone(c, -0.2) : c);
const faces = (x, y, n, s) => { for (let i = 0; i < n; i++) { const u = x + i * 5 + (hash(i, s, 3) < 0.5 ? 1 : 0), v = y + (hash(i, s, 4) < 0.4 ? 1 : 0); rect(u, v, 2, 2, '#fff4c0'); rect(u + 3, v, 2, 2, '#fff4c0'); dot(u + 1, v + 1, INK); dot(u + 3, v + 1, INK); } };
const PIECE = {
  boot: [26, 24, (x, b) => { poly([[x - 8, b - 1], [x - 8, b - 19], [x + 5, b - 19], [x + 6, b - 9], [x + 11, b - 6], [x + 11, b - 1]], tone(C, -0.06), plates(b)); quad(x - 9, b - 22, 16, 5, tone(C, 0.2)); quad(x - 9, b - 2, 21, 2, '#3c3c80'); rect(x - 6, b - 11, 9, 2, GOLD); }],
  leg: [18, 24, (x, b) => { quad(x - 6, b - 22, 12, 22, C, plates(b)); quad(x - 7, b - 15, 14, 8, tone(C, 0.18)); }],
  robe0: [84, 56, (x, b) => robe(x, b, 0)], robe1: [104, 56, (x, b) => robe(x, b, 1)],
  chest: [60, 46, (x, b) => chest(x, b, 0)], chestL: [60, 46, (x, b) => chest(x, b, -1)], chestR: [60, 46, (x, b) => chest(x, b, 1)], chestM: [60, 46, (x, b) => chest(x, b, 2)],
  head: [48, 40, (x, b) => head(x, b, false)], bare: [48, 40, (x, b) => head(x, b, true)],
  arm: [30, 40, (x, b) => { quad(x - 12, b - 38, 22, 12, tone(C, 0.16), plates(b)); for (const k of [-8, 0]) rect(x + k, b - 33, 2, 2, GOLD); quad(x - 6, b - 27, 12, 17, C, plates(b)); glove(x, b); }],
  sceptre: [22, 76, (x, b) => { quad(x - 2, b - 56, 4, 56, GOLD, goldT); for (const k of [6, 28, 46]) quad(x - 4, b - k - 4, 8, 4, tone(GOLD, 0.24)); poly([[x - 8, b - 60], [x - 6, b - 69], [x, b - 75], [x + 6, b - 69], [x + 8, b - 60], [x + 4, b - 55], [x - 4, b - 55]], '#9cc8f0', (p, q, c) => (p < x - 1 ? tone(c, 0.3) : c)); rect(x - 7, b - 57, 14, 2, GOLD); }],
  glove: [28, 26, (x, b) => { glove(x, b - 2); quad(x - 8, b - 23, 16, 9, tone(C, 0.16), plates(b)); }],
  heap: [130, 52, (x, b) => { // what is left when everybody has gone: his clothes
    poly([[x - 58, b - 2], [x - 50, b - 12], [x - 28, b - 17], [x + 4, b - 13], [x + 34, b - 18], [x + 54, b - 9], [x + 60, b - 2]], ROBE, (p, q, c) => (md(p + q * 2, 11) < 2 ? tone(c, -0.3) : md(p + q * 2, 11) === 6 ? tone(c, 0.18) : c)); for (let i = -58; i < 60; i++) for (let j = 0; j < 4; j++) dot(x + i, b - 1 - j, j === 0 ? '#6c68a8' : hash((x + i) >> 1, j >> 1, 6) < 0.14 ? '#4c3c60' : '#f2eefc');
    for (const [u, f] of [[-44, -1], [38, 1]]) { quad(x + u - 6, b - 30, 12, 22, tone(C, -0.06), plates(b)); quad(x + u - 8, b - 32, 16, 5, tone(C, 0.2)); quad(x + u - 7 + (f > 0 ? 0 : -5), b - 12, 19, 8, tone(C, -0.1)); rect(x + u - 5, b - 20, 9, 2, GOLD); }
    poly([[x - 26, b - 8], [x - 30, b - 34], [x - 22, b - 44], [x + 12, b - 40], [x + 20, b - 32], [x + 14, b - 6]], C, plates(b)); poly([[x - 24, b - 9], [x - 24, b - 14], [x + 14, b - 11], [x + 14, b - 6]], GOLD, goldT); quad(x - 14, b - 35, 18, 20, '#241c4c'); rect(x - 12, b - 33, 1, 14, '#5c4c90'); for (const k of [-8, -2]) line(x + k, b - 35, x + k + 1, b - 24, '#e8c898'); quad(x + 4, b - 34, 7, 20, tone(C, 0.24));
    bar([[x - 30, b - 5, 1.6], [x + 48, b - 11, 1.6]], GOLD, goldT); }],
  string: [4, 160, (x, b) => { for (let j = 0; j < 160; j++) { dot(x, b - 1 - j, j % 5 ? '#ffd860' : '#fff6c0'); dot(x + 1, b - 1 - j, '#b07820'); } }],
};
function glove(x, b) { quad(x - 7, b - 11, 14, 10, tone(C, -0.1)); for (let i = 0; i < 4; i++) quad(x - 7 + i * 4, b - 4, 3, 4, C); rect(x - 6, b - 11, 12, 2, GOLD); }
function robe(x, b, out) { // heavy, ermine along the hem; out: flung to the left
  const p = out ? [[x - 14, b - 52], [x + 26, b - 52], [x + 34, b - 8], [x + 14, b - 4], [x - 16, b - 8], [x - 44, b - 2], [x - 50, b - 14], [x - 34, b - 28]] : [[x - 20, b - 52], [x + 20, b - 52], [x + 27, b - 30], [x + 36, b - 3], [x - 36, b - 3], [x - 27, b - 30]];
  poly(p, ROBE, (u, v, c) => { const f = md(u + Math.round((v - b) * (u - x) * 0.006) + (out ? v >> 1 : 0), 13); return f < 2 ? tone(c, -0.34) : f === 6 || f === 7 ? tone(c, 0.18) : md(u, 13) === 10 && md(v, 12) === 5 ? GOLD : c; });
  for (let i = -52; i < 50; i++) { let y = b; while (y > b - 40 && !get(x + i, y)) y--; if (y <= b - 40) continue; for (let j = 0; j < 7; j++) dot(x + i, y - j, j === 0 ? '#6c68a8' : hash((x + i) >> 1, (y - j) >> 1, 6) < 0.12 ? '#4c3c60' : j > 5 ? '#c8c0e0' : '#f2eefc'); }
}
function chest(x, b, open) {
  poly([[x - 17, b], [x - 24, b - 32], [x - 18, b - 39], [x + 18, b - 39], [x + 24, b - 32], [x + 17, b]], C, plates(b)); quad(x - 19, b - 5, 38, 5, GOLD, goldT); quad(x - 5, b - 6, 10, 7, tone(GOLD, 0.24)); poly([[x - 8, b - 26], [x, b - 34], [x + 10, b - 27], [x + 4, b - 26], [x - 1, b - 28], [x - 1, b - 18], [x + 6, b - 17], [x - 2, b - 12], [x - 9, b - 18]], '#ffe08a');
  quad(x - 21, b - 42, 42, 6, '#f2eefc', (p, q, c) => (hash(p >> 1, q >> 1, 6) < 0.12 ? '#4c3c60' : c)); rect(x - 16, b - 38, 1, 28, tone(C, 0.4));
  if (open) { const u = open === 2 ? x : x + open * 11; quad(u - 9, b - 34, 18, 26, '#3a1c3c', (p, q) => (q > b - 16 ? '#8c4438' : q > b - 24 ? '#64304a' : '#3a1c3c')); faces(u - 7, b - 30, 3, 1); faces(u - 6, b - 24, 2, 2); faces(u - 7, b - 18, 3, 3); quad(u + (open < 0 ? -15 : 9), b - 34, 7, 26, tone(C, 0.2)); for (const k of [-6, 5]) line(u + k, b - 40, u + k, b - 34, '#ffd860'); }
}
function head(x, b, bare) {
  quad(x - 13, b - 21, 26, 20, tone(C, 0.1), plates(b)); quad(x - 15, b - 23, 30, 5, tone(C, 0.24)); quad(x - 10, b - 16, 20, 6, '#1a1238'); if (!bare) faces(x - 9, b - 15, 4, 7); quad(x - 1, b - 17, 3, 16, tone(C, 0.3)); for (const s of [-8, -4, 5, 9]) rect(x + s, b - 7, 1, 3, '#2c2c70');
  for (let i = 0; i < 5; i++) poly([[x - 15 + i * 6, b - 22], [x - 15 + i * 6, b - 26], [x - 12 + i * 6, b - 34], [x - 9 + i * 6, b - 26], [x - 9 + i * 6, b - 22]], GOLD, goldT); for (let i = 0; i < 4; i++) rect(x - 12 + i * 7, b - 25, 3, 3, ['#e8485c', '#8ce0f0'][i % 2]); poly([[x + 10, b - 27], [x + 14, b - 39], [x + 21, b - 35], [x + 23, b - 18], [x + 18, b - 26], [x + 14, b - 22]], RED, grain); snowOn(x - 16, x + 10, b - 38, b - 20, 1, 5); icicles(x - 12, x + 13, b - 1, 5, 4);
}
const pc = k => { const [w, h, f] = PIECE[k]; return picture('ccking' + k, w, h, () => { rough(0); f(w >> 1, h); }); };
const mc = (k, v = 0) => { const d = MACHINES[k], [w, h] = d.size(v); return picture('ccmach' + k + v, w, h, () => d.p(v, w >> 1, h - d.m)); };
const SMALL = {
  spike: [10, 16, (x, b) => { for (const [i, h] of [[-3, 7], [2, 9], [0, 13]]) poly([[x + i - 2, b], [x + i, b - h], [x + i + 2, b]], '#a8d4f4', (p, q, c) => (p < x + i ? tone(c, 0.4) : tone(c, -0.12)), { edge: '#4c68b8' }); }],
  icicle: [14, 34, (x, b) => { poly([[x - 6, b - 32], [x + 6, b - 32], [x + 3, b - 14], [x, b - 1], [x - 3, b - 14]], '#a8d4f4', (p, q, c) => (p < x - 1 ? tone(c, 0.4) : c), { edge: '#4c68b8' }); }],
  smash: [30, 14, (x, b) => { for (const [i, h] of [[-12, 5], [-7, 9], [-2, 5], [4, 10], [10, 6]]) poly([[x + i - 3, b], [x + i, b - h], [x + i + 3, b]], '#a8d4f4', null, { edge: '#4c68b8' }); }],
  crack: [44, 26, (x, b) => { const m = b - 13; for (const [i, j, k, l] of [[0, 0, -20, -5], [0, 0, 18, -8], [0, 0, 20, 7], [0, 0, -14, 9], [0, 0, 3, 11], [0, 0, -4, -11], [-12, -3, -16, 4], [11, -5, 14, 1], [9, 3, 6, 9]]) { line(x + i, m + j, x + (i + k) / 2, m + (j + l) / 2 + 1, '#2c3c90', 2); line(x + (i + k) / 2, m + (j + l) / 2 + 1, x + k, m + l, '#2c3c90'); dot(x + (i + k) / 2, m + (j + l) / 2, '#e8f6ff'); } quad(x - 5, m - 3, 10, 6, '#5c7cc8', null, { edge: '#2c3c90' }); }],
  hole: [48, 28, (x, b) => { const m = b - 14; part((p, q) => Math.abs(p - x) / 21 + Math.abs(q - m) / 15 < 1.18 && Math.abs(p - x) < 20 && Math.abs(q - m) < 11, [x - 22, m - 13, x + 22, m + 13], '#1c2c74', (p, q, c) => (q < m - 6 ? '#0f1844' : (p + q * 3) % 11 < 2 ? '#3c5cb0' : c), { edge: '#d8f0ff', light: 0.1, shade: 0 }); }],
  drop: [28, 20, (x, b) => { quad(x - 10, b - 13, 20, 12, '#5c78b0'); lump(x, b - 13, 9, 3, '#e07848', null, { k: 0 }); }],
};
const sm = k => { const [w, h, f] = SMALL[k]; return picture('ccks' + k, w, h, () => { rough(0); f(w >> 1, h); }); };
/** Squares of floor, 16 px each, washed with a flat colour where inside(x, y) (from the middle of the hall). */
function wash(ctx, cx, cy, inside, colour, k = 1) { ctx.fillStyle = colour; for (let y = Math.floor(FLOOR.y0 / 16) * 16; y < FLOOR.y1 + 26; y += 16) for (let x = Math.floor(FLOOR.x0 / 16) * 16; x < FLOOR.x1; x += 16) if (inside(x + 8, y + 8) && (k === 1 || ((x + y) / 16 & 1))) ctx.fillRect(STAGE.x + x - cx, STAGE.y + y - cy, 16, 16); }

/** What lies flat on the floor during the fight. */
export function fightFloor(ctx, ws, cx, cy) {
  const f = ws.fight, put = (c, x, y, d = D) => stamp(ctx, c, STAGE.x + x, STAGE.y + y, cx, cy, d);
  // the edge of the fight: a rope the staff have put up
  for (const c of f.cracks) put(sm('crack'), c[0], c[1] + 50); if (f.hole) put(sm('hole'), f.hole[0], f.hole[1] + 54);
  if (f.phase === 2 && f.st !== 'reel' && f.st !== 'trip') for (const k of [0, 1]) if (f.lamp[k] < DROP) { const [x, y] = LAMPS[k], hot = Math.hypot(f.x - x, (f.y - y) * 1.1) < 105; wash(ctx, cx, cy, (a, b) => ((a - x) / 118) ** 2 + ((b - y) / 78) ** 2 < 1, hot ? 'rgba(255,190,70,0.4)' : 'rgba(26,18,70,0.42)'); }
  if (f.st === 'lift') { const [x, y] = f.to, lock = f.s >= LOCK, r = 74 - Math.min(1, f.s / LIFTT) * 14; wash(ctx, cx, cy, (a, b) => Math.abs(a - x) < r && Math.abs(b - y) < r * 0.72 && Math.abs(a - x) + Math.abs(b - y) < r * 1.35, lock && f.s & 2 ? 'rgba(255,90,90,0.6)' : 'rgba(26,18,70,0.55)'); }
  if (f.st === 'sweep' && f.s < SWING + 12) wash(ctx, cx, cy, (a, b) => (a - f.x) * f.dir > -20 && Math.hypot(a - f.x, (b - f.y) * 1.35) < REACH, f.s < SWING ? (f.s & 8 ? 'rgba(255,96,96,0.4)' : 'rgba(255,96,96,0.26)') : 'rgba(255,255,255,0.6)', f.s < SWING - 14 ? 2 : 1);
  if (f.st === 'slam') { const [x, y] = f.to; wash(ctx, cx, cy, (a, b) => Math.hypot(a - x, (b - y) * 1.3) < 74, f.s > 13 && f.s & 2 ? 'rgba(255,90,90,0.6)' : 'rgba(26,18,70,0.55)'); }
  if (f.st === 'clap') for (const g of f.gl) wash(ctx, cx, cy, (a, b) => Math.abs(b - g[1]) < 40, f.s < 38 ? 'rgba(255,96,96,0.3)' : 'rgba(255,255,255,0.12)', f.s < 26 ? 2 : 1);
  for (const i of f.ice) if (i.t < 0) wash(ctx, cx, cy, (a, b) => Math.abs(a - i.x) < 36 && Math.abs(b - i.y) < 26, i.t > -16 && i.t & 2 ? 'rgba(255,90,90,0.55)' : 'rgba(26,18,70,0.46)');
}
const bearer = i => ({ job: JOBS[(i * 5 + 3) % JOBS.length], k: i, carry: null });
/** Everything upright in the fight, sorted later by its feet. */
export function fightThings(ctx, ws, cx, cy, shake = 0) {
  const f = ws.fight, out = [], X = STAGE.x, Y = STAGE.y, st = f.st, up = (y, draw) => out.push({ y: Y + y, draw }), put = (c, x, y, flip = false, d = D) => stamp(ctx, c, X + x, Y + y, cx, cy, d, flip);
  const mini = (x, y, pose, i, o = {}) => up(y, () => drawMini(ctx, { ...bearer(i), x: X + x, y: Y + y, pose, dir: x > f.x ? 'left' : 'right', t: f.t + 400 + i * 7, ...o }, cx, cy));
  // rings of ice
  for (const w of f.waves) if (w.t > 0) { const R = 50 + w.t * WAVE, n = Math.min(110, Math.round(R * 6 / 26)), c = sm('spike'); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; if (gap(w, a)) continue; const u = Math.cos(a), v = Math.sin(a), r = R / ring(u, v), x = w.x + u * r, y = w.y + v * r; if (x < FLOOR.x0 - 10 || x > FLOOR.x1 + 10 || y < FLOOR.y0 - 20 || y > FLOOR.y1 + 10) continue; up(y, () => put(c, x, y + 8 + (hash(i, w.t >> 3, 5) < 0.4 ? 4 : 0))); } }
  for (const i of f.ice) up(i.y, () => (i.t < -14 ? 0 : i.t < 0 ? put(sm('icicle'), i.x, i.y + i.t * 22) : put(i.t < 5 ? sm('icicle') : sm('smash'), i.x, i.y + 6)));
  if (f.phase >= 2 && st !== 'empty' || f.phase === 2) for (const k of [0, 1]) { const [x, y] = LAMPS[k], q = f.lamp[k], fall = q ? Math.min(1, q / DROP) : 0, H = f.phase > 2 || (q > DROP && f.x === x && (st === 'trip' || st === 'reel')) ? 420 : 300 - fall * 270; if (H > 400) { up(WINCH[k][1], () => (f.phase > 2 ? 0 : put(mc('winch', 1), WINCH[k][0], WINCH[k][1] + 18))); continue; } up(q > DROP ? y : 400, () => { put(mc('chandelier', q > DROP ? 1 : 0), x, y + 44 - H); ctx.fillStyle = '#c8902c'; for (let j = y - H - 90; j > -420; j -= 12) ctx.fillRect(Math.round((X + x) / 4) * 4 - 4 - cx, Math.round((Y + j) / 4) * 4 - cy, 4, 8); }); const [a, b] = WINCH[k]; up(b, () => put(mc('winch', q ? 1 : 0), a, b + 18)); mini(a + (k ? -34 : 34), b + 4, q ? 'panic' : 'cheer', 60 + k); }

  if (f.phase < 3 || st === 'reel') king(f, up, put, mini, ws);
  else if (st === 'empty') { const [x, y] = f.fallAt ?? [f.x, f.y], u = Math.min(1, f.s / 20); up(y, () => { put(pc('heap'), x, y + 12); if (f.s < 150) put(pc('bare'), x + 50 + u * 30, y + 30 - Math.sin(u * 3.14) * 60); else put(pc('bare'), x + 80 - (f.s - 150) * 1.2, y + 30 - (f.s - 150) * 3.2); }); }
  else { // a helmet, two gloves and a string
    const z = st === 'slam' ? (f.s < 24 ? 130 : f.s < 34 ? 130 - (f.s - 24) * 13 : 0) : st === 'stuck' ? 0 : 74 + Math.round(Math.sin(f.t * 0.06) * 8), jig = st === 'stuck' && f.s > 120 ? ((f.s >> 2) & 1) * 4 : 0; const hx = f.dying ? f.x + Math.min(70, f.dying * 1.4) : f.x, hz = f.dying ? 0 : z;
    if (!f.dying) up(f.y - 1, () => put(pc('string'), f.x + jig, f.y - hz - 150)); else if (f.dying < 90) up(f.y - 1, () => put(pc('string'), f.x, f.y - 150 - f.dying * 7));
    up(f.y, () => { put(pc('bare'), hx + jig, f.y - hz + (f.dying ? Math.max(0, 12 - f.dying) : 0)); if (f.soup) { const px = Math.round((X + hx + jig - 6) / 4) * 4 - cx, py = Math.round((Y + f.y - hz - 58) / 4) * 4 - cy, look = (f.t >> 4) & 1; for (const [u, v, w, h, c] of [[-4, 4, 28, 20, '#8a78d0'], [-4, 0, 28, 4, GOLD], [-4, -8, 4, 8, GOLD], [8, -8, 4, 8, GOLD], [20, -8, 4, 8, GOLD], [0, 8, 8, 8, '#ffffff'], [12, 8, 8, 8, '#ffffff'], [4 * look, 12, 4, 4, INK], [12 + 4 * look, 12, 4, 4, INK]]) { ctx.fillStyle = c; ctx.fillRect(px + u, py + v, w, h); } } if (f.soup && !f.dying) for (let i = 0; i < 4; i++) { ctx.fillStyle = '#f08848'; ctx.fillRect(Math.round((X + f.x - 40 + i * 24) / 4) * 4 - cx, Math.round((Y + f.y - hz - 90 + ((f.t * 2 + i * 23) % 70)) / 4) * 4 - cy, 8, 8); } });
    if (!f.dying) f.gl.forEach((g, k) => up(g[1], () => { put(pc('glove'), g[0], g[1] - (st === 'clap' ? 0 : 26 + Math.sin(f.t * 0.08 + k) * 6), !!k); }));
  }
  // everybody who is out already: along the south side, helping
  const n = f.phase ? [0, 14, 26, 34][f.phase] : 0; for (let i = 0; i < n; i++) { const fresh = f.t - (f.out ?? -999), k = Math.min(1, Math.max(0, (fresh - i * 2) / 60)), tx = -410 + (i % 17) * 51 + (i > 16 ? 24 : 0), ty = 300 + (i > 16 ? 22 : 0); const isNew = i >= [0, 0, 14, 26][f.phase]; if (isNew && k < 1 && f.outAt) mini(f.outAt[0] + (tx - f.outAt[0]) * k, f.outAt[1] + (ty - f.outAt[1]) * k, k > 0 ? 'panic' : 'fall', i, { lift: Math.sin(k * 3.14) * 40 }); else if (!(f.phase === 3 && st !== 'empty' && i < 8)) mini(tx, ty, st === 'reel' ? 'cheer' : f.dying ? 'cheer' : ['cheer', 'idle', 'hop'][i % 3], i, { dir: 'up' }); }
  if (f.phase === 1 && st === 'swept') { const q = hem(f); for (let i = 0; i < 6; i++) mini(q[0] + (i - 2.5) * 20, q[1] + 16 + (i % 2) * 8, 'panic', 70 + i); }
  if (st === 'reel') { const q = plate(f); for (let i = 0; i < 4; i++) mini(q[0] + (i - 1.5) * 26, q[1] + 20 + (i % 2) * 8, 'hold', 80 + i); }
  return out;
}
function king(f, up, put, mini, ws) {
  const { x, y, st, s } = f, t = f.t, reel = st === 'reel' || st === 'trip', open = st === 'reel', tilt = reel ? Math.min(1, s / 14) : 0, dir = f.dir ?? 1, wob = reel ? Math.round(Math.sin(t * 0.25)) * 4 : 0, walk = st === 'chase', step = walk ? Math.sin(t * 0.16) : 0;
  const rise = f.t < 0 ? Math.min(1, (f.t + 170) / 80) : 1, bob = st === 'stand' || walk ? Math.round(Math.sin(t * 0.09)) * 4 : 0, low = (1 - rise) * 90 + (reel ? tilt * 26 : 0) + (st === 'land' && s < 10 ? 14 : 0), lx = reel ? dir * tilt * (f.phase === 2 ? 0 : 34) + wob : st === 'sweep' ? (s < SWING ? -dir * 14 : dir * 18) : 0;
  const lift = st === 'lift' ? Math.min(1, s / 12) * (s > LIFTT - 6 ? (LIFTT - s) / 6 : 1) * 74 : 0, fx = st === 'lift' ? f.to[0] - x : 0, fy = st === 'lift' ? f.to[1] - y : 0, side = f.face < 0;
  up(y, () => {
    // legs
    put(pc('leg'), x - 40 + lx * 0.3, y - 50 + low * 0.4); put(pc('leg'), x + 40 + lx * 0.3 + fx * 0.2, y - 50 - lift * 0.6 + low * 0.4); put(pc('boot'), x - 42 + step * 8, y + 10 - Math.max(0, step) * 22 + (reel && f.phase === 0 ? 30 * tilt : 0), true); if (!lift) put(pc('boot'), x + 44 - step * 8, y + 12 - Math.max(0, -step) * 22);
    const flung = st === 'swept' || (reel && f.phase === 1) || (st === 'sweep' && s > SWING); put(pc(flung ? 'robe1' : 'robe0'), x + lx * 0.6 + (flung ? -dir * 34 : 0), y - 18 + low, flung && dir < 0);
    if (lift) { const k = Math.min(0.85, lift / 74); put(pc('leg'), x + 40 + fx * k * 0.6, y - 20 + fy * k * 0.5 - lift * 0.7); put(pc('boot'), x + 44 + fx * k, y + 12 + fy * k - lift); }
    const by = y - 152 + low - bob, a2 = reel ? -26 : 0;
    // the arm with the sceptre
    if (st === 'sweep') { const k = s < SWING ? 0 : Math.min(1, (s - SWING) / 12); if (k === 0) { put(pc('sceptre'), x - dir * 96 + lx, by - 60 - (s > 20 ? 20 : 0)); put(pc('arm'), x - dir * 88 + lx, by + 10 - (s > 20 ? 30 : 0), dir > 0); } }
    else { const h = st === 'call' ? -70 : st === 'swept' ? 40 : 0; put(pc('sceptre'), x - 116 + lx, by + 138 + h + a2); put(pc('arm'), x - 92 + lx, by + 58 + h + a2); }
    put(pc('arm'), x + 92 + lx, by + 58 + a2 + (st === 'lift' ? -20 : 0), true);
    put(pc(open ? (f.phase === 2 ? 'chestM' : plate(f)[0] < x ? 'chestL' : 'chestR') : 'chest'), x + lx, by + 48); put(pc('head'), x + lx * 1.4 + (side ? -6 : 6), by - 92 + (reel && f.phase === 2 ? 10 : 0), side !== !!(f.phase === 2 && f.hits));
    if (reel && f.phase === 2) put(mc('chandelier', 1), x + lx * 1.4, by - 80);
    if (rise === 1) put(pc('string'), x + lx * 1.4, by - 206);
  });
  if (st === 'sweep' && s >= SWING && s < SWING + 12) { const k = (s - SWING) / 12, a = -1.3 + k * 2.6; for (let r = 60; r < REACH; r += 20) { const u = x + Math.cos(a) * r * dir, v = y - 30 + Math.sin(a) * r / 1.35; up(v + 30, () => put(r > REACH - 24 ? sm('spike') : pc('glowbar'), u, v)); } }
  // one of them is always falling out of it
  if (st === 'stand' && f.t > 0 && ((t >> 5) & 3) === 0) mini(x + 60, y + 14, 'panic', 90);
}
PIECE.glowbar = [8, 8, (x, b) => { quad(x - 3, b - 7, 6, 6, GOLD, goldT); }];
/** Hearts, and how many are out. Drawn over everything. */
export function fightHud(g, ws, p) {
  const f = ws.fight, hp = p.king?.hp ?? 0, c = g.ctx; c.fillStyle = 'rgba(26,18,58,0.78)'; c.fillRect(12, 564, 208, 64);
  for (let i = 0; i < HEARTS; i++) { const x = 28 + i * 36, y = 592, k = i < hp; c.fillStyle = '#1a1030'; c.fillRect(x, y + 4, 28, 12); c.fillRect(x + 4, y, 8, 24); c.fillRect(x + 16, y, 8, 24); c.fillRect(x + 8, y + 4, 12, 24); c.fillStyle = k ? '#e8485c' : '#4c4478'; c.fillRect(x + 4, y + 4, 8, 8); c.fillRect(x + 16, y + 4, 8, 8); c.fillRect(x + 4, y + 8, 20, 8); c.fillRect(x + 8, y + 16, 12, 4); c.fillRect(x + 12, y + 20, 4, 4); if (k) { c.fillStyle = '#ffb0b0'; c.fillRect(x + 4, y + 4, 4, 4); } }
  g.label(`${FREED[f.phase]} OF 400 ARE OUT`, 116, 576, 1, '#ffe08a');
}
export { pc, mc, sm };
