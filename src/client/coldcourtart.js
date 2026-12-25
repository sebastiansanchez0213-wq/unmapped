// Coldcourt on the screen: ground, walls and what hangs on them (paint); everything that stands, sorted by its feet, the
// staff, and the castle's roofs, which go where you walk in (standing); snow and words (shade). The way on is shown by coldcourtleadart.js.
// The rules count in feet: whatever stands at y is drawn 26 px lower than y, which is where your own feet are drawn.
// Pictures come from coldcourtground.js, coldcourtdots.js, coldcourtrooms.js, coldcourtstaffart.js, coldcourtkingart.js.

import { D, P, BUDGET, pic, later, warm, picture, stamp, hash, dot, rect, line, poly, quad, lump, tone, canvasOf, GOLD, RED, INK, SNOWLIT } from './coldcourtkit.js';
import { ground, roof, ZONES, ROOFTOPS } from './coldcourtground.js';
import { NATURE, ROOFTOP } from './coldcourtdots.js';
import { FURNITURE, HANGING, MACHINES, arch, flame } from './coldcourtrooms.js';
import { COUNTRY } from './coldcourtwilds.js';
import { VILLAGE } from './coldcourthomesart.js';
import { drawRoom, roomThings, table } from './coldcourtroomsart.js';
import { lit as litHome, blaze, origin } from '../sim/coldcourthomes.js';
import { drawMini, drawLoad, WORDS } from './coldcourtstaffart.js';
import { makeWay } from './coldcourtway.js';
import { leadFloor, leadThings, leadWords, eye, showing, showHud } from './coldcourtleadart.js';
import { POSES, floor as foesFloor, foesThings, foesHud } from './coldcourtfoesart.js';
import { HEARTS } from '../sim/coldcourtfoes.js';
import { crewsIn, crewAt, load, JOBS, BELLS } from '../sim/coldcourtstaff.js';
import * as M from '../sim/coldcourtmap.js';
import { coldcourt, PARTS, eyes, following, onPan } from '../sim/coldcourt.js';
import { STAGE } from '../sim/coldcourtking.js';
import * as King from './coldcourtkingart.js';

const F = 26, { ROOMS, WAYS, WF, CASTLE, FOLK, SPOTS, TOYS, LIFTS, FLOORS, SUITS, KINGS, PIPES, FLAPS, RINGS, POOLS, SQ } = M;
const md = (a, n) => ((a % n) + n) % n;
const THINGS = { ...NATURE, ...FURNITURE, ...COUNTRY, ...VILLAGE };
/** A thing's picture, or null if there is no time for it this frame. */
const get = (k, v = 0, all = THINGS) => { const d = all[k]; v = Math.min(d.n - 1, v); const [w, h] = d.size(v); return pic(`cc${all === THINGS ? '' : all === HANGING ? 'h' : 'm'}${k}${v}`, w, h, () => d.p(v, w >> 1, h - d.m)); };
const put = (ctx, k, v, x, y, cx, cy, flip = false, all = THINGS) => { const c = get(k, v, all); if (c) stamp(ctx, c, x, y + all[k].m * D, cx, cy, D, flip); };
const mach = (ctx, k, v, x, y, cx, cy, flip) => put(ctx, k, v, x, y, cx, cy, flip, MACHINES);

// ---- light on the floor, in two flat steps
const glows = new Map();
function glow(ctx, x, y, r, cx, cy, c = '255,176,40', k = 0.36) {
  const key = r + c + k; let g = glows.get(key);
  if (!g) { g = document.createElement('canvas'); g.width = r * 3; g.height = r * 2; const q = g.getContext('2d'); for (let j = 0; j < r * 2; j++) for (const [s, a] of [[1, k], [0.58, k]]) { const v = (Math.floor(j / 2) * 2 + 1 - r) / r / s; if (Math.abs(v) >= 1) continue; const w = Math.round(Math.sqrt(1 - v * v) * r * 1.5 * s / 2) * 2; q.fillStyle = `rgba(${c},${a})`; q.fillRect(Math.round(r * 1.5 - w), j, w * 2, 1); } glows.set(key, g); }
  const X = Math.round((x - r * 1.5 * D) / D) * D - cx, Y = Math.round((y - r * D) / D) * D - cy; if (X > 960 || Y > 640 || X + r * 3 * D < 0 || Y + r * 2 * D < 0) return; ctx.imageSmoothingEnabled = false; ctx.globalCompositeOperation = 'overlay'; ctx.drawImage(g, X, Y, r * 3 * D, r * 2 * D); ctx.globalCompositeOperation = 'source-over';
}
const fire = i => picture('ccfire' + i, 100, 36, () => { for (let k = 0; k < 13; k++) { const x = 8 + k * 7, h = 10 + Math.floor(hash(k, i, 3) * 14) + (k > 3 && k < 9 ? 7 : 0); poly([[x - 5, 35], [x - 5, 35 - h * 0.4], [x - 1 + (i % 2) * 2, 35 - h], [x + 2, 35 - h * 0.6], [x + 5, 35 - h * 0.7], [x + 5, 35]], '#e8703c', null, { edge: '#a83c30' }); poly([[x - 3, 35], [x - 1 + (i % 2), 35 - h * 0.6], [x + 3, 35]], '#ffc058', null, { bare: true }); } });
const wick = i => picture('ccwick' + i, 10, 12, () => flame(5, 11, i));
const whale = i => picture('ccwhale' + i, 120, 56, () => { poly([[4, 30], [16, 14], [44, 6], [74, 10], [96, 24], [112, 14], [118, 20], [108, 30], [118, 42], [110, 46], [94, 34], [70, 46], [36, 50], [12, 42]], '#4668ac', (x, y, c) => (y > 36 && (x >> 2) % 2 ? tone(c, 0.12) : c), { edge: '#5078b8', light: 0.08, shade: 0.1 }); poly([[44, 44], [60, 46], [50, 55], [40, 54]], '#4060a4', null, { edge: '#5078b8' }); if (i) { quad(18, 24, 5, 4, '#ffe9a0', null, { edge: '#2c4488' }); rect(20, 25, 2, 3, INK); } else rect(18, 27, 5, 1, '#2c4488'); });
const bunting = picture.bind(null, 'ccbunting', 120, 14, () => { for (let x = 0; x < 120; x++) { const y = 2 + Math.round(Math.sin((x % 60) / 60 * Math.PI) * 5); dot(x, y, '#5c3c60'); } for (let i = 0; i < 12; i++) { const x = i * 10 + 5, y = 3 + Math.round(Math.sin((x % 60) / 60 * Math.PI) * 5); poly([[x - 3, y], [x + 3, y], [x, y + 6]], [RED, GOLD, '#4c8cb4', '#f0ecfc', '#7ab86c'][i % 5]); } });

/** Washing of the King's, as long as you are: sock, shirt, long johns, sheet, mitten, nightcap, scarf. */
const drying = (v, f) => picture(`ccdry${v}${f}`, 30, 32, () => {
  const x = 15, s = f ? 1 : -1, ribs = (a, b) => (p, q, c) => (md(q, 6) < 2 ? a : b ?? c), peg = k => { rect(x + k, 0, 1, 4, '#e8b878'); };
  if (v === 0) { quad(x - 5, 3, 10, 18, '#d8505c', ribs('#f4f0fa')); quad(x - 5 + (f ? 0 : 1), 19, 13, 9, '#d8505c'); peg(-3); peg(3); } else if (v === 1) { quad(x - 13, 4, 26, 7, '#5c80c4'); poly([[x - 7, 4], [x + 7, 4], [x + 8 + s, 27], [x - 8 + s, 27]], '#5c80c4', (p, q, c) => (p === x && q % 5 === 0 ? '#f4f0fa' : md(p, 7) === 0 ? tone(c, -0.14) : c)); peg(-9); peg(9); }
  else if (v === 2) { quad(x - 8, 3, 16, 10, '#e08ca4'); poly([[x - 8, 11], [x - 1, 11], [x - 2 + s, 29], [x - 9 + s, 29]], '#e08ca4'); poly([[x + 1, 11], [x + 8, 11], [x + 9 + s, 29], [x + 2 + s, 29]], '#e08ca4'); rect(x - 1, 5, 2, 2, '#fbf6f0'); peg(-6); peg(6); } else if (v === 3) { poly([[x - 13, 3], [x + 13, 3], [x + 13 + s, 28], [x - 13 + s, 28]], '#e4e2f4', (p, q, c) => (md(p + (q >> 3) * f, 9) < 2 ? tone(c, -0.12) : q > 23 ? '#a8b8e0' : c)); peg(-11); peg(0); peg(11); }
  else if (v === 4) { quad(x - 6, 3, 12, 5, '#f4f0fa'); lump(x, 16, 9, 10, '#c83c4c', (p, q, c) => (md(p + q, 6) === 0 ? tone(c, 0.18) : c), { k: 0, n: 4 }); quad(x + 7, 12, 5, 9, '#c83c4c'); peg(-4); peg(4); } else if (v === 5) { poly([[x - 9, 3], [x + 9, 3], [x + 6, 14], [x + 3 + s * 2, 26], [x - 1, 16]], '#6cac84', ribs('#fbf6f0')); lump(x + 3 + s * 2, 27, 3, 3, '#fbf6f0', null, { k: 0 }); peg(-7); peg(7); }
  else { quad(x - 5, 3, 9, 26, '#e0a03c', ribs('#8c4c9c')); for (let i = -4; i < 4; i += 2) rect(x + i, 29, 1, 3, '#e0a03c'); peg(-3); peg(2); }
});

// ---- what is on the walls: along each room's back wall, a different run for each
const RUN = {
  gate: ['banner0', 'sconce', 'window1', 'notice0', 'sconce', 'banner1', 'spears'], kitchen: ['shelf0', 'sconce', 'pans', 'window0', 'shelf1', 'notice1'], yard: ['window0', 'sconce', 'banner0', 'window2', 'sconce', 'banner1'], wash1: ['towels0', 'shelf1', 'window1'], wash2: ['towels1', 'window0', 'shelf0', 'towels0'],
  arms: ['banner0', 'spears', 'sconce', 'window2', 'banner2'], bed: ['window0', 'drawing1', 'sconce', 'clock', 'window1'], throne: ['window0', 'banner0', 'sconce', 'window1', 'banner2'], staff: ['drawing0', 'shelf0', 'sconce', 'drawing2', 'towels0', 'notice0', 'clock', 'drawing1'], crawl: ['drawing0', 'sconce', 'drawing2', 'notice1'], bells: ['window0', 'rope', 'sconce', 'rope', 'window1'],
};
export const PORTRAITS = [[4700, 2], [4860, 2], [5020, 2], [5180, 2], [5440, 1], [5600, 1], [5760, 1], [5890, 1], [6090, 0], [6240, 0], [6390, 0]];
const WALLS = {};
for (const k in RUN) {
  const [a, b, c] = ROOMS[k], out = WALLS[k] = []; let i = 0;
  for (let x = a + 96; x < c - 60; x += 128 + Math.floor(hash(i, b, 3) * 52), i++) {
    if (WAYS.some(([, w]) => w[3] === b && x > w[0] - 90 && x < w[2] + 90) || (k === 'kitchen' && Math.abs(x - 5200) < 390) || (k === 'yard' && Math.abs(x - 8560) < 110) || (k === 'throne' && Math.abs(x - 7800) < 190)) continue;
    const m = /^(\D+)(\d?)$/.exec(RUN[k][i % RUN[k].length]); out.push([x, b, m[1], +(m[2] || 0)]);
  }
}
for (let k = 0; k < 3; k++) for (const [i, x] of [4480, 4660, 4840, 4980, 5180].entries()) WALLS.bells.push([x, FLOORS[k][0], ['sconce', 'rope', 'rope', 'rope', 'sconce'][i], 0]);
WALLS.gallery = PORTRAITS.map(([x], i) => [x, ROOMS.gallery[1], 'portrait', (i * 5) % 6]);
const OUTER = []; for (let x = 4460, i = 0; x < 11080; x += 148, i++) if (Math.abs(x - 7800) > 470) OUTER.push([x, 6640, i % 4 === 1 ? 'banner' : 'window', i % 3], ...(i % 4 === 1 ? [] : [[x, 6496, 'window', (i + 1) % 3]]));
WALLS.gate.push(...OUTER.map(q => [...q, 1]));
const gatearch = () => picture('ccgatearch', 92, 74, () => arch2(46, 74));
function arch2(x, b) { const c = '#8a98d8', w = 25; for (const s of [-1, 1]) { quad(x + s * (w + 7) - 7, b - 58, 14, 58, c, (p, q, k) => (md(q - b, 9) === 0 ? tone(k, -0.28) : md(q - b, 9) === 1 ? tone(k, 0.2) : k)); quad(x + s * (w + 7) - 9, b - 9, 18, 9, tone(c, -0.1)); rect(x + s * (w + 7) - 8, b - 10, 16, 1, SNOWLIT); } quad(x - w - 16, b - 70, (w + 16) * 2, 18, tone(c, 0.06), (p, q, k) => (md(p - x, 9) === 0 ? tone(k, -0.26) : md(p - x, 9) === 1 ? tone(k, 0.18) : k)); quad(x - w - 18, b - 73, (w + 18) * 2, 4, tone(c, 0.24)); for (let i = -w; i < w; i++) { const n = Math.max(0, Math.round((Math.abs(i) - w + 9) * 0.9)); for (let j = 0; j < n; j++) dot(x + i, b - 52 + j, j === n - 1 ? '#3c3c80' : tone(c, -0.1)); } quad(x - 9, b - 68, 18, 16, GOLD); quad(x - 6, b - 65, 12, 9, '#8296dc'); rect(x - 4, b - 62, 8, 3, INK); for (const k of [-3, 1]) rect(x + k, b - 62, 2, 2, '#ffe08a'); }

// ---- which rooms can be seen into
const sight = { key: '', open: new Set(), was: new Set(), t: 0 };
const NEXT = {}; for (const [n, , a, b] of WAYS) { for (const r of [a, b]) (NEXT[r] ??= []).push(n); NEXT[n] = [a, b]; }
function look(ws, p, clock) {
  const r = ws.fight && p.king ? 'throne' : M.roomAt(p.x, p.y), key = r ?? 'out';
  if (key !== sight.key) { const o = new Set(['yard', 'out', ...(r ? [r, ...(NEXT[r] ?? [])] : [])]); if (r && ROOMS[r] === undefined) for (const q of NEXT[r]) o.add(q); sight.was = sight.key && !BUDGET.all ? sight.open : o; sight.open = o; sight.key = key; sight.t = clock; holes.clear(); }
}
const minus = (list, [a, b, c, d]) => list.flatMap(q => { const [l, t, r, m] = q; if (l >= c || r <= a || t >= d || m <= b) return [q]; const out = []; if (t < b) out.push([l, t, r, b]); if (m > d) out.push([l, d, r, m]); const u = Math.max(t, b), v = Math.min(m, d); if (l < a) out.push([l, u, a, v]); if (r > c) out.push([c, u, r, v]); return out; });
const holes = new Map();
const closedIn = (set, tag) => { let l = holes.get(tag); if (!l) { l = [[CASTLE[0], CASTLE[1] - 8, CASTLE[2], 6400]]; for (const k of set) if (ZONES[k] && k !== 'yard') l = minus(l, ZONES[k]); holes.set(tag, l); } return l; };
const covered = (x, y) => !(y > 6400) && closedIn(sight.open, 'now').some(q => M.inside(q, x, y));
function drawRoof(g, cx, cy, clock) {
  if (cx > CASTLE[2] || cx + 960 < CASTLE[0] || cy > 6400 || cy + 640 < CASTLE[1] - 60) return;
  const ctx = g.ctx, k = Math.min(1, (clock - sight.t) / 16), busy = k < 1 && k >= 0; const both = busy ? new Set([...sight.open, ...sight.was]) : sight.open;
  ctx.save(); ctx.beginPath(); for (const [a, b, c, d] of closedIn(both, busy ? 'both' : 'now')) if (a < cx + 960 && c > cx && b < cy + 640 && d > cy) ctx.rect(a - cx, b - cy, c - a, d - b);
  if (busy) for (const z of both) { const opening = sight.open.has(z) && !sight.was.has(z), closing = !sight.open.has(z) && sight.was.has(z); if ((!opening && !closing) || !ZONES[z]) continue; const [a, b, c, d] = ZONES[z]; for (let y = Math.max(Math.floor(b / 40), Math.floor(cy / 40)) * 40; y < Math.min(d, cy + 640); y += 40) for (let x = Math.max(Math.floor(a / 40), Math.floor(cx / 40)) * 40; x < Math.min(c, cx + 960); x += 40) if (opening ? hash(x, y, 3) > k : hash(x, y, 3) < k) ctx.rect(Math.max(a, x) - cx, Math.max(b, y) - cy, Math.min(40, c - x, x + 40 - a), Math.min(40, d - y, y + 40 - b)); }
  ctx.clip(); roof.draw(ctx, cx, cy, Math.max(cx, CASTLE[0]), Math.max(cy, CASTLE[1] - 8), Math.min(cx + 960, CASTLE[2]), Math.min(cy + 640, 6400)); ctx.restore();
  for (const [x, y, v] of ROOFTOPS) if (x > cx - 80 && x < cx + 1040 && y > cy - 10 && y < cy + 820 && covered(x, y - 40)) { const c = pic('ccroof' + v, 34, 48, () => ROOFTOP[v](17, 48)); if (c) stamp(ctx, c, x, y, cx, cy); }
}

/** The fire on the square: three embers when you land, and a blaze in the end. */
function bonfire(ctx, ws, q, t, cx, cy) {
  const n = blaze(ws), X = F4(q.x) - cx, Y = F4(q.y - 44) - cy; if (n < 1) { for (const [i, j, k] of [[-20, 4, 0], [4, 12, 2], [20, 0, 1]]) { ctx.fillStyle = ((t >> 4) + k) % 3 ? '#a8402c' : '#f08840'; ctx.fillRect(X + i, Y + j, 8, 4); } for (let i = 0; i < 3; i++) { const u = (t * 0.5 + i * 30) % 90; ctx.fillStyle = `rgba(150,150,196,${0.6 - u / 170})`; ctx.fillRect(F4(X + Math.sin(u * 0.08 + i) * 8 - 6), F4(Y - 10 - u), 12 + (u >> 5) * 4, 8); } return; }
  for (let i = -7; i <= 7; i++) { const h = (1 - Math.abs(i) / 8.5) * (18 + n * 17) * (0.72 + hash(i + 9, t >> 3, 5) * 0.5); if (Math.abs(i) > 2 + n) continue; for (const [k, c] of [[1, '#c8482c'], [0.76, '#f08838'], [0.46, '#ffc850'], [0.2, '#fff2b0']]) { const H4 = F4(h * k); ctx.fillStyle = c; ctx.fillRect(X + i * 8 - 4, Y + 16 - H4, 8, H4); } }
  for (let i = 0; i < n; i++) { const u = (t * 1.1 + i * 37) % 120; ctx.fillStyle = u < 50 ? '#ffd860' : '#e87838'; ctx.fillRect(F4(X + Math.sin(u * 0.07 + i * 2) * (14 + u * 0.3)), F4(Y - 20 - n * 9 - u), 4, 4); }
}
let me = null, lastX = 1e9, lastY = 1e9, tick = 0;
const F4 = v => Math.round(v / 4) * 4;
/** The place of somebody following a player who whistled. */
const behind = (p, i) => { const t = p.cold?.trail ?? [], q = t[Math.min(t.length - 1, 1 + Math.floor(i / 2))] ?? [p.x - 30, p.y]; return [q[0] + (i % 2 ? 15 : -15), q[1] + (i % 3) * 6 - 4]; };

function paint(g, ws, cx, cy, clock, viewer) {
  const ctx = g.ctx, X0 = cx; cy -= F; me = viewer; viewer = eye(viewer); tick = clock;
  BUDGET.all = Math.abs(cx - lastX) + Math.abs(cy - lastY) > 400; BUDGET.left = BUDGET.all ? 400 : 3; lastX = cx; lastY = cy;
  const hm = M.homeAt(viewer.x, viewer.y); if (hm >= 0) { drawRoom(ctx, ws, hm, cx, cy); if (!BUDGET.all) warm(); return; }
  look(ws, viewer, clock); ctx.imageSmoothingEnabled = false; ground.draw(ctx, cx, cy);
  const t = ws.t ?? 0, see = k => sight.open.has(k) || sight.was.has(k), hang = (k, v, x, y) => { if (x > cx - 160 && x < cx + 1120 && y > cy && y < cy + 860) put(ctx, k, v, x, y, cx, cy, false, HANGING); };
  for (const k in WALLS) for (const [x, y, n, v, out] of WALLS[k]) if (out || see(k)) { hang(n, v, x, y); if (n === 'sconce') glow(ctx, x, y - 30, 14, cx, cy, '255,176,40', k === 'staff' || k === 'crawl' ? 0.16 : 0.3); }
  hang('hatch', ws.step === 1 ? 1 : 0, SPOTS.hatch[0], ROOMS.yard[1]);
  if (ws.won) for (const [x, y] of [[7100, 1690], [7560, 1690], [8040, 1690], [8500, 1690], [7100, 3900], [8400, 3900], [6980, 5570], [8500, 5570], [9500, 1690], [10300, 1690]]) if (!covered(x, y + 60)) stamp(ctx, bunting(), x, y + 30, cx, cy);
  if (see('gallery')) gaze(ctx, ws, cx, cy, viewer);
  if (viewer === me) leadFloor(ctx, ws, viewer, cx, cy, glow);
  // the mat, the bridge, the canals' things that lie flat
  if (cy < 7200 && cy > 5900) { const m = picture('ccmat', 48, 20, () => { quad(1, 1, 46, 18, '#8a5a48', (x, y, c) => (y < 4 || y > 15 || x < 4 || x > 43 ? '#c8803c' : (x + y) % 3 === 0 ? tone(c, 0.16) : c)); 'WIPE'.split('').forEach((c, i) => { const G = { W: ['1...1', '1...1', '1.1.1', '1.1.1', '.1.1.'], I: ['1', '1', '1', '1', '1'], P: ['11.', '1.1', '11.', '1..', '1..'], E: ['111', '1..', '11.', '1..', '111'] }[c]; G.forEach((r, j) => [...r].forEach((b, k) => { if (b === '1') rect([8, 20, 24, 32][i] + k * 2, 5 + j * 2, 2, 2, '#f0dcb0'); })); }); }); stamp(ctx, m, 7800, 6806, cx, cy); const b = picture('ccbridge', 56, 78, () => { for (let j = 0; j < 13; j++) quad(3, 1 + j * 6, 50, 5, tone('#94644c', (hash(j, 1, 3) - 0.5) * 0.24), (x, y, c) => (md(x + j * 11, 25) === 0 ? tone(c, -0.3) : c)); for (const s of [1, 51]) quad(s, 0, 4, 77, '#6c4448'); }); stamp(ctx, b, 7800, 7140, cx, cy); }
  if (see('wash1') || see('wash2')) for (let k = 0; k < 3; k++) if (see(POOLS[k].room)) {
    if (ws.wash > k) { const r = M.poolRect(k); for (let y = r[1]; y < r[3]; y += SQ) mach(ctx, 'plank', 0, r[0] + (M.PLANK + 0.5) * SQ, y + SQ, cx, cy); }
    for (const [e, col] of [[true, '#ffd45a'], [false, '#f8f4ff']]) { const [i, j] = M.find(k, e ? 'E' : 'S'), [x, y] = M.cellMid(k, i, j); ctx.fillStyle = col; for (const [a, b, w, h] of [[-32, -32, 16, 4], [-32, -32, 4, 16], [16, -32, 16, 4], [28, -32, 4, 16], [-32, 28, 16, 4], [-32, 16, 4, 16], [16, 28, 16, 4], [28, 16, 4, 16]]) ctx.fillRect(F4(x + a) - cx, F4(y + b) - cy, w, h); if (e) { const u = ((t >> 3) % 4) * 4, top = j === 0; for (const s of [0, 1, 2]) ctx.fillRect(F4(x - 12 + s * 4) - cx, F4(y + (top ? 8 - s * 4 - u : -8 + s * 4 + u)) - cy, 24 - s * 8, 4); } }
  }
  if (see('staff')) pipes(ctx, ws, cx, cy, t);
  if (see('kitchen')) glow(ctx, 5200, 4960, 60, cx, cy, '255,150,30', 0.4 + ((t >> 3) & 1) * 0.06); if (see('staff')) { glow(ctx, SPOTS.boiler[0] - 60, 2730, 26, cx, cy); if (ws.lit?.some(Boolean)) glow(ctx, 10860, 2620, 24 + ws.lit.filter(Boolean).length * 16, cx, cy); }
  for (const q of M.thingsIn(cx - 120, cy - 60, cx + 1080, cy + 760)) { if (q.k === 'lampost') { if (q.y < 7100 || ws.won) glow(ctx, q.x, q.y + 4, q.v % 2 ? 24 : 16, cx, cy); } else if (q.k === 'home') { if (litHome(ws, q.v)) glow(ctx, q.x, q.y + 26, 40, cx, cy, '255,170,60', 0.3); } else if (q.k === 'firepit') { const n = blaze(ws); if (n) glow(ctx, q.x, q.y + 12, 22 + n * 9, cx, cy, '255,160,40', 0.24 + ((t >> 3) & 1) * 0.04); } else if (q.k === 'stove') glow(ctx, q.x, q.y + 20, 44, cx, cy); else if (q.k === 'candle' && !covered(q.x, q.y)) glow(ctx, q.x, q.y + 4, 20, cx, cy); else if (q.k === 'big' || (q.k === 'house' && q.v % 2)) glow(ctx, q.x, q.y + 16, q.k === 'big' ? 20 : 11, cx, cy, '255,150,30', 0.3); }
  // the whale under the bay goes where you go
  const wh = M.onBay(viewer.x, viewer.y) < 1.15 || Math.hypot(viewer.x - TOYS.whale[0], viewer.y - TOYS.whale[1]) < 900; if (wh) { const q = viewer.cold?.trail?.[14] ?? viewer.cold?.trail?.at(-1) ?? [viewer.x, viewer.y], [x, y] = M.onBay(viewer.x, viewer.y) < 0.9 ? [q[0] + Math.sin(t * 0.01) * 60, q[1] + 60] : TOYS.whale, seen = t - (ws.toys?.whale ?? -999) < 260; ctx.globalAlpha = seen ? 0.75 : 0.42; stamp(ctx, whale(seen ? 1 : 0), x, y + 110, cx, cy, D, viewer.face === 'right'); ctx.globalAlpha = 1; if (seen) for (let i = 0; i < 7; i++) { const k = ((t * 0.5 + i * 13) % 80) / 80; ctx.fillStyle = '#eaf6ff'; ctx.fillRect(F4(x - 40 + i * 13) - cx, F4(y - k * 90) - cy, 8, 8); } }
  if (ws.fight) King.fightFloor(ctx, ws, cx, cy); else foesFloor(ctx, ws, cx, cy);
  if (!BUDGET.all && !posed) { posed = true; for (const f of POSES) later(f); }
  if (!BUDGET.all) { ground.ahead(cx, cy); warm(); if (!sight.key.length) return; }
}
let posed = false;
/** The portraits' eyes, and the light they throw on the floor. Behind something big there is none. */
function gaze(ctx, ws, cx, cy, p) {
  PORTRAITS.forEach(([x, k], i) => {
    const e = eyes(ws, k), X = F4(x) - cx, Y = F4(ROOMS.gallery[1] - 92) - cy, h = e.lid <= 0 ? 0 : e.lid < 0.6 ? 4 : 8, l = Math.max(-1, Math.min(1, Math.round((p.x - x) / 160))); if (X < -60 || X > 1020) return;
    for (const s of [-16, 8]) { if (!h) { ctx.fillStyle = '#5c60a8'; ctx.fillRect(X + s, Y + 4, 12, 4); continue; } ctx.fillStyle = e.look ? '#fff27a' : '#f4f0ff'; ctx.fillRect(X + s, Y + 8 - h, 12, h); ctx.fillStyle = e.look ? '#c8243c' : INK; ctx.fillRect(X + s + 4 + l * 4, Y + 8 - h, 4, h); }
  });
  if (ws.step !== 3) return;
  PARTS.forEach(([a, b], k) => { const e = eyes(ws, k); if (!e.look) return; ctx.fillStyle = 'rgba(255,236,120,0.24)'; const y0 = ROOMS.gallery[1] + 16, y1 = ROOMS.gallery[3]; let spans = [[a, b]];
    const cov = COVERS(ws); for (let y = y0; y < y1; y += 16) { spans = [[a + (y < y0 + 48 ? 16 : 0), b - (y < y0 + 48 ? 16 : 0)]]; for (const [l, r, top] of cov) if (y > top) spans = spans.flatMap(([u, v]) => (r <= u || l >= v ? [[u, v]] : [[u, l], [r, v]].filter(q => q[1] > q[0]))); for (const [u, v] of spans) ctx.fillRect(F4(u) - cx, F4(y) - cy, F4(v) - F4(u), 16); } });
}
import { COVER, WIDTH } from '../sim/coldcourtstaff.js';
const COVERS = ws => COVER.map(c => load(ws, c)).filter(Boolean).map(h => [h.x - WIDTH[h.thing] / 2, h.x + WIDTH[h.thing] / 2, h.y]);

function pipes(ctx, ws, cx, cy, t) {
  if (cx > 11200 || cx + 960 < 9000 || cy > 3300 || cy + 640 < 1900) return;
  const A = PIPES.at, box = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(F4(x) - cx, F4(y) - cy, w, h); };
  for (const [a, tos] of Object.entries(PIPES.go)) for (const b of tos) { const [x0, y0] = A[a], [x1, y1] = A[b], flat = y0 === y1, x = Math.min(x0, x1), y = Math.min(y0, y1), L = flat ? Math.abs(x1 - x0) : Math.abs(y1 - y0); if (flat) { box(x, y - 12, L, 24, '#3c2440'); box(x, y - 8, L, 16, '#b0684c'); box(x, y - 8, L, 4, '#e0a078'); for (let i = 40; i < L - 20; i += 64) { box(x + i, y - 16, 12, 32, '#3c2440'); box(x + i + 4, y - 12, 4, 24, '#d08860'); } } else { box(x - 12, y, 24, L, '#3c2440'); box(x - 8, y, 16, L, '#b0684c'); box(x - 8, y, 4, L, '#e0a078'); for (let i = 40; i < L - 20; i += 64) { box(x - 16, y + i, 32, 12, '#3c2440'); box(x - 12, y + i + 4, 24, 4, '#d08860'); } } }
  for (const n of ['b', 'g', 'x1', 'x2', 'x3', 'x4']) { const [x, y] = A[n]; if (n[0] === 'x') { box(x - 24, y - 12, 48, 28, '#5c4478'); box(x - 20, y - 8, 40, 20, '#eaf4ff'); box(x - 12, y - 4, 24, 8, '#8ca4dc'); } else { box(x - 16, y - 16, 32, 32, '#3c2440'); box(x - 12, y - 12, 24, 24, '#c47c58'); } }
  RINGS.forEach((r, i) => mach(ctx, 'ring', ws.lit?.[i] ? 1 : 0, A[r][0], A[r][1] + 36, cx, cy));
  for (const f of FLAPS) { const [x, y] = A[f], go = PIPES.go[f], to = A[go[(ws.flap?.[f] ?? 0) % go.length]], d = Math.hypot(to[0] - x, to[1] - y), u = (to[0] - x) / d, v = (to[1] - y) / d; mach(ctx, 'flap', 0, x, y + 48, cx, cy); for (let i = 0; i < 9; i++) box(x + u * i * 4 - 4, y + v * i * 4 - 4, 8, 8, i > 6 ? '#fff0a0' : '#ffc83c'); box(x + u * 32 - 8, y + v * 32 - 8, 16, 16, '#ffd84c'); box(x - 6, y - 6, 12, 12, '#fff8d8'); if (ws.step === 6 && ws.spark?.to === f && (t >> 2) & 1) { box(x - 44, y - 44, 16, 4, '#ffffff'); box(x + 28, y - 44, 16, 4, '#ffffff'); box(x - 44, y + 40, 16, 4, '#ffffff'); box(x + 28, y + 40, 16, 4, '#ffffff'); } }
  const s = ws.spark; if (s) { const a = A[s.from], b = A[s.to], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let i = 4; i >= 0; i--) { const d = Math.max(0, s.d - i * 14) / L, x = a[0] + (b[0] - a[0]) * d, y = a[1] + (b[1] - a[1]) * d, r = [12, 8, 8, 4, 4][i]; box(x - r, y - r, r * 2, r * 2, ['#fff8c8', '#ffd84c', '#ffb03c', '#f08838', '#d85c30'][i]); } glow(ctx, a[0] + (b[0] - a[0]) * s.d / L, a[1] + (b[1] - a[1]) * s.d / L, 14, cx, cy, '255,190,60', 0.5); }
}

/** Everything that stands, with where its feet are. */
function standing(g, ws, cx, cy, clock, viewer, _o, state) {
  const people = [viewer, ...Object.values(state?.players ?? {}).filter(q => q.id !== viewer.id && q.landed === viewer.landed)], way = (c, m, half) => (c.room === 'yard' || c.lift || ['climb', 'relay', 'heap', 'bump'].includes(c.kind) ? m : makeWay(ws, m, people, clock, half));
  const ctx = g.ctx, out = [], t = ws.t ?? 0, add = (y, draw) => out.push({ y, draw }); cy -= F; me = viewer; viewer = eye(viewer);
  const vis = k => sight.open.has(k) || sight.was.has(k), mini = (m, up = 0) => add(m.y + up, () => drawMini(ctx, m, cx, cy));
  const hm = M.homeAt(viewer.x, viewer.y); if (hm >= 0) { roomThings(ctx, ws, hm, cx, cy, add, mini); for (const c of crewsIn(ws, cx, cy - 60, cx + 960, cy + 760, ['home' + hm])) for (const m of crewAt(ws, c)) mini(m, c.kind === 'climb' || c.lift > 90 ? 40 : c.lift ? 20 : 0); return out; }
  for (const q of M.thingsIn(cx - 660, cy - 20, cx + 1620, cy + 1500)) {
    const d = THINGS[q.k]; if (!d || (ws.won && q.k === 'sign' && q.v === 3)) continue; const v = q.k === 'home' ? q.v * 2 + (litHome(ws, q.v) ? 1 : 0) : q.k === 'lampost' && q.y > 7100 && q.y < M.MH && !ws.won ? 2 : q.v, [w, h] = d.size(Math.min(v, d.n - 1)); if (Math.abs(q.x - cx - 480) > 480 + w * 2 || q.y - h * D > cy + 660) continue;
    if (q.k !== 'tower' && q.y < 6400 && M.inside(CASTLE, q.x, q.y)) { const r = q.room ??= M.roomAt(q.x, q.y) ?? '?'; if (!vis(r)) continue; if (ws.fight && q.k === 'chair') continue; }
    if (q.y - h * D > cy + 560 || Math.abs(q.x - cx - 480) > 440 + w * 2) { if (!BUDGET.all) { get(q.k, v); if (q.y - h * D > cy + 640 || Math.abs(q.x - cx - 480) > 480 + w * 2) continue; } }
    const hides = h > 24 && viewer.y < q.y - 2 && viewer.y > q.y - h * D + 40 && Math.abs(viewer.x - q.x) < w * 2 - 14 && !['pillar', 'mast', 'lampost'].includes(q.k);
    add(q.k === 'tower' ? Math.max(6406, q.y) : q.y, () => {
      if (hides) ctx.globalAlpha = q.k === 'table' ? 0.34 : 0.5; put(ctx, q.k, q.k === 'tusker' && t - (ws.toys?.tusk ?? -999) < 240 ? 1 : v, q.x, q.y, cx, cy, q.f); ctx.globalAlpha = 1;
      if (q.k === 'firepit') bonfire(ctx, ws, q, t, cx, cy); else if (q.k === 'candle') stamp(ctx, wick((t >> 3) + (q.x >> 5) & 1), q.x, q.y - (q.v ? 168 : 64), cx, cy); else if (q.k === 'hearth') stamp(ctx, fire((t >> 3) & 3), q.x, q.y - 26, cx, cy);
      else if (q.k === 'ministove' && ws.lit?.some(Boolean)) { ws.lit.forEach((l, i) => { if (l) { const x = F4(q.x - 56 + i * 38) - cx, y = F4(q.y - 104) - cy, u = ((t >> 3) + i) & 1; ctx.fillStyle = '#e8703c'; ctx.fillRect(x, y + 8 * u, 32, 60 - 8 * u); ctx.fillStyle = '#ffc058'; ctx.fillRect(x + 8, y + 20 + 4 * u, 16, 48 - 4 * u); } }); } else if (q.k === 'suit') suit(ctx, ws, q, t, cx, cy);
    });
  }
  if (ws.won) for (const [x, y] of [[6990, 8056], [7310, 8056], [6990, 8216], [7310, 8216]]) if (Math.abs(x - cx - 480) < 660 && Math.abs(y - cy - 320) < 480) add(y, () => stamp(ctx, table(), x, y, cx, cy));
  // doors
  for (const [n, [a, b, c, d], from, to, step] of WAYS) {
    if (c < cx - 160 || a > cx + 1120 || d < cy - 260 || b > cy + 900) continue; const shut = ws.step < step;
    if (n === 'front') { add(6680, () => { stamp(ctx, gatearch(), 7800, 6688, cx, cy); }); const up = ws.step > 0 ? Math.floor((ws.gate || 1) * 50) : 0; add(6678, () => { const p = get('portcullis', 0, MACHINES); if (p && up < 50) ctx.drawImage(p, 0, up + 4, 54, 56 - up, 7800 - 108 - cx, F4(6684 - 224) - cy, 216, (56 - up) * 4); }); continue; }
    if (d - b > c - a || n === 'yardthrone') { const below = Object.keys(ROOMS).find(k => ROOMS[k][1] === d && ROOMS[k][0] < (a + c) / 2 && ROOMS[k][2] > (a + c) / 2) ?? (n === 'yardthrone' ? 'yard' : null); if (!below || !vis(below)) continue; const w = (c - a) / D, col = { gate: '#7c8acc', gallery: '#7c5494', bed: '#a8688c', staff: '#a87458', wash2: '#9098d4', yard: '#8a98d8' }[below] ?? '#8490cc', y = n === 'yardthrone' ? 3960 : d; add(y - 1, () => { const p = pic(`ccarch${n}${shut ? 1 : 0}`, w + 16, 38, () => arch(w, col, shut, (w + 16) >> 1, 38)); if (p) stamp(ctx, p, (a + c) / 2, y, cx, cy); }); }
    else if (shut) for (const [x, r] of [[a + 24, from], [c - 24, to]]) add(d, () => mach(ctx, 'sidegate', 0, x, d, cx, cy));
  }
  leadThings(ctx, ws, viewer, cx, cy, add, mini);
  // the staff
  for (const c of crewsIn(ws, cx - 60, cy - 60, cx + 1020, cy + 760, null)) {
    if (!vis(c.room) || (ws.fight && c.room === 'throne')) continue; const up = ['line', 'crowd', 'soup'].includes(c.kind) && c.lift ? 100 : 0;
    const h = c.kind === 'haul' ? load(ws, c) : null, shift = [0, 0]; if (h && c.room === 'out') { const q = way(c, { x: h.x, y: h.y, k: 9000000 + c.id, lift: 0, pose: 'walk', dir: 'right' }, WIDTH[c.thing] / 2); shift[0] = q.x - h.x; shift[1] = q.y - h.y; h.x = q.x; h.y = q.y; }
    for (const m of crewAt(ws, c)) { if (m.x < cx - 50 || m.x > cx + 1010 || m.y - m.lift < cy - 20 || m.y - m.lift > cy + 720) continue; if (c.kind !== 'haul') way(c, m); else if (c.room === 'out') { m.x += shift[0]; m.y += shift[1]; } notice(m, viewer); mini(m, up); }
    if (h) add(h.y + 7, () => drawLoad(ctx, h, cx, cy));
  }
  for (const [k, [x, y]] of Object.entries(FOLK)) { const r = M.roomAt(x, y) ?? 'out'; if ((!vis(r) && !(r === 'out')) || Math.abs(x - cx - 480) > 540 || y < cy - 20 || y > cy + 720 || ws.fight) continue; const near = Math.hypot(viewer.x - x, viewer.y - y) < 130; mini({ x, y, job: { guard: 'guard', cook: 'cook', peg: 'wash', page: 'page', ringer: 'bell', painter: 'dust', mother: 'knit' }[k], pose: ws.won ? 'dance' : k === 'mother' && ws.step === 7 ? 'warm' : near ? 'salute' : k === 'mother' ? 'knit' : 'idle', dir: near ? 'down' : viewer.x < x ? 'left' : 'right', t, k: { mother: 3 }[k] ?? 0 }); const w = wish(ws, k, viewer), away = Math.hypot(viewer.x - x, viewer.y - y); if (w && away < 330) add(y + 60, () => stamp(ctx, bubble(w), x + 4, y - (away < 90 ? 108 : 44) - ((t >> 5) & 1) * 4, cx, cy)); else if (wants(ws, k)) add(y + 1, () => { const X = F4(x) - cx, Y = F4(y - 72 - ((t >> 4) & 1) * 4) - cy; ctx.fillStyle = INK; ctx.fillRect(X - 8, Y - 4, 16, 28); ctx.fillStyle = '#ffd84c'; ctx.fillRect(X - 4, Y, 8, 12); ctx.fillRect(X - 4, Y + 16, 8, 4); }); }
  if (vis('bells')) bells(ctx, ws, cx, cy, t, add, mini, viewer);
  if (vis('wash1') || vis('wash2')) POOLS.forEach((q, k) => { if (!vis(q.room)) return; q.rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '#') return; const [x, y] = M.cellMid(k, i, j); if (Math.abs(x - cx - 480) < 540 && y > cy - 20 && y < cy + 800) add(y + 26, () => mach(ctx, 'washing', (i * 3 + j) % 5, x, y + 30, cx, cy)); })); if (ws.step >= 2 && k <= ws.wash && viewer.cold?.tub?.k !== k) { const [i, j] = M.find(k, 'S'), [x, y] = M.cellMid(k, i, j); add(y + 20, () => mach(ctx, 'tub', 0, x, y + 24, cx, cy)); } });
  if (vis('wash2')) for (const [n, y] of [4560, 4860, 5160].entries()) if (y > cy - 20 && y < cy + 820) add(y - 1, () => { // the washing lines, and the King's things on them
    ctx.fillStyle = '#4c3860'; for (let x = 10230; x < 11030; x += 4) if (x > cx - 8 && x < cx + 964) ctx.fillRect(F4(x) - cx, F4(y - 128 + Math.sin((x - 10230) / 800 * Math.PI) * 10) - cy, 4, 4);
    for (let i = 0; i < 6; i++) { const x = 10290 + i * 126 + ((i * 7 + n * 5) % 3) * 12, over = Math.abs(viewer.x - x) < 62 && viewer.y < y && viewer.y > y - 120; if (x < cx - 80 || x > cx + 1040) continue; if (over) ctx.globalAlpha = 0.45; stamp(ctx, drying((i * 2 + n * 3) % 7, (t + i * 23 >> 5) & 1), x, y - 4, cx, cy); ctx.globalAlpha = 1; }
  });
  if (vis('kitchen') && ws.step === 1 && !viewer.cold?.soup) add(SPOTS.bowl[1] + 1, () => mach(ctx, 'bowl', 0, SPOTS.bowl[0], SPOTS.bowl[1] - 70 - ((t >> 4) & 1) * 4, cx, cy));
  if (ws.imp && vis('staff')) mini({ x: ws.imp.x, y: ws.imp.y, job: 'kid', pose: ws.imp.back ? 'panic' : 'walk', dir: 'left', t: t * 1.5, k: 2 });
  // small ones who are behind you, and so do whatever you do
  if (M.quarter(viewer.x, viewer.y) >= 0 && !viewer.cold?.go) for (let i = 0; i < 4; i++) { const q = viewer.cold?.trail?.[3 + i * 2]; if (q) mini({ x: q[0] + (i % 2 ? 12 : -12), y: q[1] + (i % 2) * 8, job: 'kid', pose: viewer.moving ? 'walk' : i === 3 ? 'fall' : 'salute', dir: viewer.face, t: t + i * 5, k: i }); }
  if (cy < 6400 && cy + 640 > CASTLE[1] - 60) add(6405, () => drawRoof(g, cx, cy, clock));
  if (ws.fight) out.push(...King.fightThings(ctx, ws, cx, cy)); else foesThings(ctx, ws, cx, cy, add, f => { const r = M.roomAt(f.x, f.y) ?? M.roomAt(f.hx, f.hy); return !r || vis(r); });
  return out;
}
const wants = (ws, k) => !ws.won && k === ['guard', 'cook', 'peg', 'page', 'ringer', 'painter', 'mother'][ws.step] && !(ws.step === 0 && (ws.part === 1 || ws.part === 2 || ws.part === 3));
/** Anyone you come near salutes; a bit further off they do what you do, as they would with anybody in front of them. */
function notice(m, p) {
  if (m.lift > 4 || !['walk', 'idle', 'hop', 'sit'].includes(m.pose)) return; const d = Math.hypot(m.x - p.x, (m.y - p.y) * 1.3), go = p.moving && !p.cold?.go;
  if (d < 58) { m.pose = go ? (p.keys?.shift || m.k % 3 === 0 ? 'panic' : 'walk') : m.k % 5 === 4 ? 'cheer' : 'salute'; m.dir = go ? p.face : 'down'; } else if (d < 170 && m.pose !== 'walk') { m.pose = go ? 'walk' : 'idle'; m.dir = p.face ?? 'down'; }
}
/** What to do, for you and for them: a picture over somebody's head. */
const wish = (ws, k, p) => ({ guard: ws.step === 0 ? ['mat', 'mat', 'ticket', null, 'ticket'][ws.part] : null, cook: ws.step === 1 && !p.cold?.soup ? 'soup' : null, peg: ws.step === 2 ? 'tub' : null, page: ws.step === 3 ? 'eye' : null, ringer: ws.step === 4 ? 'feet' : null, painter: ws.step === 5 ? 'plume' : null, mother: ws.step === 6 ? 'fire' : null }[k]);
const bubble = k => picture('ccwish' + k, 26, 24, () => {
  quad(2, 1, 22, 16, '#f4f0fa', (x, y, c) => (y > 14 ? '#c8c4e4' : c)); rect(11, 17, 5, 2, INK); rect(12, 16, 3, 2, '#f4f0fa'); rect(12, 19, 3, 2, INK); rect(13, 18, 1, 1, '#f4f0fa');
  const boot = (x, y) => { rect(x, y, 3, 4, '#8c5060'); rect(x, y + 4, 5, 2, '#4c3048'); };
  if (k === 'mat') { quad(5, 12, 16, 3, '#c8803c', (x, y, c) => (x % 2 ? tone(c, -0.2) : c)); boot(7, 5); boot(14, 4); for (const x of [5, 20]) rect(x, 8, 1, 2, '#8c84c8'); } else if (k === 'ticket') { quad(7, 5, 12, 8, '#fff6dc'); rect(9, 7, 6, 1, RED); rect(9, 9, 4, 1, '#8c84c8'); rect(16, 6, 1, 6, '#c8b890'); }
  else if (k === 'soup') { poly([[6, 8], [20, 8], [17, 14], [9, 14]], '#5c74b8'); rect(7, 8, 12, 2, '#f08848'); for (const x of [9, 13, 17]) rect(x, 4 + (x & 2), 1, 2, '#a8a4d0'); } else if (k === 'tub') { quad(8, 8, 11, 6, '#b08058', (x, y, c) => (x % 3 === 0 ? tone(c, -0.3) : c)); rect(9, 5, 3, 3, '#8a78d0'); for (const y of [9, 12]) rect(4, y, 3, 1, '#8c84c8'); }
  else if (k === 'eye') { quad(7, 6, 13, 7, '#ffffff'); rect(11, 6, 5, 7, '#e8485c'); rect(13, 7, 2, 5, INK); } else if (k === 'feet') for (const [x, y] of [[6, 4], [12, 8], [18, 4]]) { rect(x, y, 1, 4, '#4c2c40'); rect(x + 2, y + 1, 1, 4, '#4c2c40'); } else if (k === 'plume') { quad(9, 8, 9, 6, '#8088b4'); rect(10, 10, 7, 1, INK); for (const x of [9, 11, 13, 15, 17]) rect(x, 6, 1, 2, GOLD); quad(13, 3, 7, 3, RED); }
  else { poly([[8, 14], [8, 9], [11, 11], [13, 3], [16, 9], [18, 7], [18, 14]], '#e8703c'); poly([[11, 14], [11, 11], [13, 8], [15, 11], [15, 14]], '#ffd060'); }
});
function suit(ctx, ws, q, t, cx, cy) {
  const i = SUITS.findIndex(s => s[0] === q.x && s[1] === q.y), at = ws.knock?.[i], u = at ? t - at : 999; if (i === KINGS && ws.step >= 6) { ctx.fillStyle = INK; ctx.fillRect(F4(q.x - 56) - cx, F4(q.y - 52) - cy, 28, 32); ctx.fillStyle = '#ffc058'; ctx.fillRect(F4(q.x - 52) - cx, F4(q.y - 48) - cy, 20, 28); ctx.fillStyle = '#fff0b0'; ctx.fillRect(F4(q.x - 44) - cx, F4(q.y - 44) - cy, 8, 20); return; }
  if (u > 200 || i < 0) return; const what = SUITS[i][6], c = { socks: ['#d84c5c', '#f0ecfc', '#4c8cb4', '#f0c050'], snow: ['#eef6ff', '#c8daf6'], spoons: ['#c0c8ec', '#98a4d4'], cards: ['#fbf4e4', '#d84c5c'], moth: ['#ffe08a'], nap: ['#fbf8ff'] }[what] ?? ['#ffc058'], n = { moth: 1, nap: 3 }[what] ?? 18;
  for (let k = 0; k < n; k++) { const s = k % 2 ? 1 : -1, a = Math.min(1, Math.max(0, (u - k * 2) / 26)); if (a <= 0) continue; const x = what === 'moth' ? q.x + Math.sin(u * 0.1) * 50 : q.x + s * a * (14 + hash(k, 1, 4) * 90), y = what === 'moth' ? q.y - 200 - u * 0.6 : what === 'nap' ? q.y - 200 - u * 0.4 - k * 20 : q.y - 190 + a * a * (200 + hash(k, 2, 4) * 40); ctx.fillStyle = INK; ctx.fillRect(F4(x) - 4 - cx, F4(y) - 4 - cy, 20, 16); ctx.fillStyle = c[k % c.length]; ctx.fillRect(F4(x) - cx, F4(y) - cy, 12, 8); }
}
function bells(ctx, ws, cx, cy, t, add, mini, viewer) {
  LIFTS.forEach((l, k) => {
    const y = M.liftY(k, ws.lift?.[k] ?? 0), low = M.liftY(k, 0), high = M.liftY(k, 1), sink = ws.weighed?.[k] ? 10 : ws.oops?.[k] ? 16 : 0, n = onPan(ws, k), rope = (x, y0, y1) => { ctx.fillStyle = '#e8c898'; for (let j = F4(y0); j < y1; j += 8) ctx.fillRect(F4(x) - cx, j - cy, 4, 4); ctx.fillStyle = '#9a7450'; for (let j = F4(y0) + 4; j < y1; j += 8) ctx.fillRect(F4(x) - cx, j - cy, 4, 4); };
    add(FLOORS[k][0] + 2, () => { for (const s of [-60, 60]) { rope(l.x + s, high - 150, low - 30); rope(l.pan[0] + s * 1.2, FLOORS[k][0] - 140, l.pan[1] - 26 + sink); } const sw = ws.oops?.[k] ? Math.round(Math.sin(t * 0.5)) * 8 : Math.round(Math.sin(t * 0.04 + k)) * 4; for (const [x, v] of [[l.pan[0] + (k === 1 ? -330 : 230), 0], [l.pan[0] + (k === 1 ? -200 : 340), 1]]) mach(ctx, 'bell', v, x + sw, FLOORS[k][0] - 30, cx, cy); });
    add(y - 44, () => mach(ctx, 'lift', 0, l.x, y + 40, cx, cy));
    add(l.pan[1] - 30, () => { mach(ctx, 'pan', n === l.need ? 1 : 0, l.pan[0], l.pan[1] + 40 + sink, cx, cy); for (let i = 0; i < l.need; i++) { const [a, b] = seat(l, i), on = i < n; ctx.fillStyle = on ? '#fff0a0' : '#4c2c40'; ctx.fillRect(F4(a - 8) - cx, F4(b + 2 + sink) - cy, 4, 8); ctx.fillRect(F4(a + 4) - cx, F4(b + 2 + sink) - cy, 4, 8); } });
    let on = 0; BELLS[k].forEach(q => { const s = ws.bell?.[k]?.[q.i], who = i => ({ job: i % 4 === 3 ? 'bell' : JOBS[(i * 3 + k * 5 + q.i) % 13], k: k * 40 + q.i * 13 + i, t: t + i * 9 }); for (let i = 0; i < q.n; i++) { if (s === -1) { const [a, b] = seat(l, on++), boom = ws.oops?.[k] ?? 0; mini({ ...who(i), x: a + (boom > 12 ? (i % 2 ? 60 : -60) * (boom - 12) / 14 : 0), y: b + 8 + sink, pose: boom ? (boom > 12 ? 'fall' : 'panic') : n === l.need ? 'cheer' : 'idle', dir: 'down' }); } else if (s) { const p = viewer.id === s ? viewer : viewer; const before = LIFTS.flatMap((z, a) => z.groups.map((h, b) => (ws.bell[a][b] === s && (a < k || (a === k && b < q.i)) ? h[2] : 0))).reduce((a, b) => a + b, 0), [a, b] = behind(p, before + i); mini({ ...who(i), x: a, y: b, pose: p.moving ? 'walk' : 'idle', dir: p.moving ? p.face : 'down' }); } else mini({ ...who(i), x: q.x + (i % 3 - 1) * 24, y: q.y - 12 + Math.floor(i / 3) * 18, pose: ['idle', 'sit', 'hop'][(i + q.i) % 3], dir: i % 2 ? 'left' : 'right' }); } });
  });
}
const seat = (l, i) => { const n = l.need, per = n > 7 ? 4 : n > 3 ? 4 : 3, r = Math.floor(i / per), m = Math.min(per, n - r * per); return [l.pan[0] + (i % per - (m - 1) / 2) * 26, l.pan[1] - (n > 7 ? 16 : n > 3 ? 8 : 0) + r * 16]; };

const borne = (ws, p) => !!p.king && ws.fight?.phase === 3 && ws.fight.st !== 'empty'; // up on the staff's hands
/** Under and over a player: the tub, the sled, the bowl, the line, the four who carry you. x, y: the middle of the player. */
function under(g, p, x, y, ws) {
  const c = p.cold, go = c?.go, ctx = g.ctx; if (!go && !borne(ws, p)) return; const t = ws.t ?? 0;
  if (go?.kind === 'sled') { const s = get('sledge', 3); if (s) stamp(ctx, s, x, y + F + 30, 0, 0); }
  if (go?.kind === 'carry' || borne(ws, p)) for (const i of [0, 1, 2, 3]) drawMini(ctx, { x: x + (i - 1.5) * 18, y: y + F + (i % 2) * 6, job: JOBS[(i * 5) % 13], pose: 'carry', dir: p.face, t: t + i * 4, k: i, lift: 0 }, 0, 0);
}
function over(g, p, x, y, ws) {
  const c = p.cold, ctx = g.ctx, t = ws.t ?? 0; if (!c) return; const lift = p.lift ?? 0;
  if (c.tub) { mach(ctx, 'tub', 0, x, y + F + 6, 0, 0); if (c.tub.bump > 6) { ctx.fillStyle = '#ffffff'; for (const [i, j] of [[-40, 0], [36, -4], [-28, 20], [28, 18]]) ctx.fillRect(F4(x + i), F4(y + F + j), 8, 4); } }
  if (c.soup) { const s = c.soup, X = x + Math.max(-10, Math.min(10, s.x * 3)); mach(ctx, 'bowl', 0, x, y - 14 - lift, 0, 0); ctx.fillStyle = 'rgba(255,255,255,0.75)'; if (s.heat > 0.3) for (let i = 0; i < 3; i++) { const k = (t * 0.6 + i * 14) % 42; ctx.fillRect(F4(X - 16 + i * 14), F4(y - 56 - k), 4, 8); } if (t - (s.drop ?? -99) < 14) { ctx.fillStyle = '#f08848'; for (let i = 0; i < 4; i++) ctx.fillRect(F4(x + s.x * 9 + (i - 1.5) * 14), F4(y - 40 + (t - s.drop) * 5), 8, 8); } }
  if (c.go?.kind === 'line') { ctx.fillStyle = '#f0e4c8'; for (let i = -900; i < 900; i += 8) ctx.fillRect(F4(x + i), F4(y - 74 - lift + Math.abs(i) * 0.03 * (i < 0 ? 1 : -1)), 8, 4); for (const s of [-14, 10]) { ctx.fillStyle = '#d8a868'; ctx.fillRect(F4(x + s), F4(y - 80 - lift), 4, 32); } }
  if (c.go?.kind === 'string') stamp(ctx, King.pc('string'), x, y - 30 - lift, 0, 0);
}

function shade(g, ws, x, y, clock, p) {
  const real = p; p = eye(p);
  const ctx = g.ctx, t = ws.t ?? 0, h = camera(ws, p), cx = Math.round((h?.x ?? p.x) - 480), cy = Math.round((h?.y ?? p.y) - 320), r = M.roomAt(p.x, p.y);
  if ((r === null || r === 'yard') && p.y < M.MH) { ctx.fillStyle = '#f4faff'; for (let i = 0; i < 54; i++) { const s = 1 + (i % 3) * 0.5, X = md(hash(i, 1, 6) * 1200 + Math.sin(t * 0.012 + i) * 40 - cx * 0.9 - t * 0.5, 1000) - 20, Y = md(hash(i, 2, 6) * 900 + t * s - cy * 0.9, 680) - 20; ctx.fillRect(F4(X), F4(Y), 4, i % 4 ? 4 : 8); } }
  if (ws.fight || p.cold?.tub) return;
  // now and then somebody says something
  let said = 0; const slot = Math.floor(t / 230); if (t % 230 < 130) for (const c of crewsIn(ws, cx + 60, cy + 40, cx + 900, cy + 560, null)) { if (said > 1 || hash(c.id, slot, 71) > 0.16 || !sight.open.has(c.room)) continue; const list = ws.won && c.room === 'throne' ? WORDS.won : WORDS[c.mode === 'warm' ? 'warm' : c.kind]; if (!list || c.mode === 'sleep') continue; const m = crewAt(ws, c)[c.n >> 1]; if (!m || m.pose === 'lost' || m.x < cx + 90 || m.x > cx + 870 || m.y - m.lift < cy + 90 || m.y > cy + 600) continue; said++; g.label(list[Math.floor(hash(c.id, slot, 72) * list.length)], m.x - cx, m.y - m.lift - cy - 24, 1, '#fff4d0'); }
  if (p === real) leadWords(g, ws, p, cx, cy);
}
const bar = (ctx, x, y, k, c, n = 12) => { ctx.fillStyle = INK; ctx.fillRect(x - 4, y - 4, n * 12 + 4, 20); for (let i = 0; i < n; i++) { ctx.fillStyle = i < Math.ceil(k * n) ? c : '#4c4478'; ctx.fillRect(x + i * 12, y, 8, 12); } };
function hud(g, ws) {
  const p = me, ctx = g.ctx; if (!p) return; if (ws.fight && p.king) return King.fightHud(g, ws, p);
  if (showHud(g, ws, p)) return;
  const w = p.cold?.go; if (w?.kind === 'warp') { const k = Math.min(1, w.t < 16 ? w.t / 12 : (33 - w.t) / 13); ctx.fillStyle = '#0a0618'; if (k >= 1) ctx.fillRect(0, 0, 960, 640); else for (let j = 0; j < 640; j += 32) for (let i = 0; i < 960; i += 32) if (hash(i, j, 77) < k) ctx.fillRect(i, j, 32, 32); return; }
  foesHud(g, ws, p, HEARTS, ws.t ?? 0);
  const s = p.cold?.soup; if (s) { ctx.fillStyle = 'rgba(26,18,58,0.78)'; ctx.fillRect(304, 588, 408, 36); g.label('SOUP', 330, 604, 1, '#ffe08a'); bar(ctx, 356, 600, s.left, '#f08848'); g.label('HOT', 530, 604, 1, '#ffe08a'); bar(ctx, 552, 600, s.heat, s.heat < 0.3 ? '#6cb4f0' : '#e8485c'); }
  if (ws.step === 0 && ws.part === 1 && ws.wipe > 0) { g.label('FEET', 400, 604, 1, '#ffe08a'); bar(ctx, 426, 600, ws.wipe, '#8ad0f0'); }
  if (p.cold?.tub) g.label('ARROWS: PUSH OFF     HOLD E: BACK TO THE START', 480, 616, 1, '#ffe08a');
  const n = following(ws, p); if (n) g.label(`${n} BEHIND YOU`, 480, 604, 1, '#ffe08a');
}
/** The view stands still in a canal and in the fight. */
function camera(ws, p) { if (ws.fight && p.king) { const s = ws.fight.shake ?? 0; if (s !== shaken.n) { shaken.n = s; shaken.t = ws.t; } const k = Math.max(0, 14 - ((ws.t ?? 0) - shaken.t)); return { x: STAGE.x + (k ? ((k & 1) * 2 - 1) * 4 : 0), y: STAGE.y + 16 + F + (k ? ((k & 2) - 1) * 4 : 0) }; } const at = showing(p); if (at) return { x: at[0], y: at[1] }; const b = p.cold?.tub; if (b) { const [l, t, r, d] = M.poolRect(b.k); return { x: (l + r) / 2, y: (t + d) / 2 + F }; }
  const hm = M.homeAt(p.x, p.y); if (hm >= 0) { const [a, b2] = origin(hm); return { x: a + 480, y: b2 + 320 + F }; }
  const [l, u, r, d] = ROOMS.gallery; if (p.x > l && p.x < r && p.y > u && p.y < d) return { x: p.x, y: p.y - Math.round(Math.min(1, (r - p.x) / 240, (p.y - u) / 130) * 30) * 4 }; // (the portraits hang high: look up a little)
  return null; }
const shaken = { n: 0, t: -99 };

export const artColdcourt = { paint, standing, under, over, shade, hud, camera, riding: (ws, p) => !!(p.cold?.tub || p.cold?.go || borne(ws, p)) };
