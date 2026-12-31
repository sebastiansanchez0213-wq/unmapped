// The way on, without an arrow: every door has the name of the room behind it on a board; the one to take is lit, its board
// swings, and warm light falls out of it. Wet footprints go there from where you came in, and one of the staff stands beside
// it with a lantern: first he points the wrong way, then he slips, then he waves. A new task opens with a short look at its
// place (sim: p.cold.show). The names are the ones on the notepad.

import { D, picture, stamp, quad, rect, dot, tone, hash } from './coldcourtkit.js';
import { GLYPH } from './coldcourtdots.js';
import { ROOMS, WAYS, roomAt, solid, inside } from '../sim/coldcourtmap.js';
import { coldcourt, SHOW, SHOWN } from '../sim/coldcourt.js';

export const NAMES = { out: 'VILLAGE', gate: 'GATE HALL', yard: 'YARD', kitchen: 'KITCHEN', wash1: 'LAUNDRY', wash2: 'LAUNDRY', gallery: 'PORTRAITS', bells: 'BELL STAIRS', arms: 'ARMOURY', bed: 'BEDROOM', staff: 'STAFF ROOM', throne: 'THRONE' };
const LET = { ...GLYPH, C: ['.11', '1..', '1..', '1..', '.11'] }, wide = s => [...s].reduce((n, c) => n + (c === ' ' ? 3 : (LET[c]?.[0].length ?? 3) + 1), -1);
const board = (s, lit, post) => { const w = wide(s) + 10, h = post ? 26 : 16; return picture(`cclead${s}${lit ? 1 : 0}${post ? 1 : 0}`, w, h, () => {
  if (post) { rect((w >> 1) - 1, 12, 3, 13, '#5c3844'); rect((w >> 1) - 1, 12, 1, 13, '#8c5c50'); } else for (const x of [5, w - 6]) rect(x, 0, 1, 4, lit ? '#ffe08a' : '#6c5878');
  const y = post ? 1 : 4; quad(1, y, w - 2, 11, lit ? '#ffc84c' : '#a07c68', (x, v, c) => (hash(x >> 2, v, 5) < 0.12 ? tone(c, -0.12) : c)); quad(1, y - 1, w - 2, 2, '#eef4ff');
  let u = 5; for (const c of s) { if (c === ' ') { u += 3; continue; } const g = LET[c]; if (g) { g.forEach((r, j) => [...r].forEach((q, k) => { if (q === '1') dot(u + k, y + 3 + j, lit ? '#5a2410' : '#40284c'); })); u += g[0].length + 1; } }
}); };

const mid = w => [(w[1][0] + w[1][2]) / 2, (w[1][1] + w[1][3]) / 2], md = (a, n) => ((a % n) + n) % n;
/** The door you should take now, or null when what you want is in this room. */
export function wayOn(ws, p) { const n = coldcourt.next(ws, p); if (!n) return { n: null, door: null }; return { n, door: WAYS.find(w => { const [x, y] = mid(w); return Math.abs(x - n.x) < 3 && Math.abs(y - n.y) < 3; }) ?? null }; }
/** Where a door's board is for somebody in room r: [x, foot, on a post?]. */
function place(w, r) {
  const [a, b, c, d] = w[1], R = ROOMS[r]; if (r === 'out') return [(a + c) / 2, d - 196, false]; if (!R) return null; const x = (a + c) / 2, y = (b + d) / 2;
  if (y < R[1] + 4) return [x, d - 156, false]; if (y > R[3] - 4) return [c + 70, b - 24, true]; return x < R[0] + 4 ? [c + 64, b - 6, true] : [a - 64, b - 6, true];
}
/** Where the one with the lantern stands: inside the room, beside the door. */
function beside(ws, w, r) {
  const [a, b, c, d] = w[1], R = ROOMS[r]; if (!R) return null; const x = (a + c) / 2, y = (b + d) / 2, list = y < R[1] + 4 ? [[a - 44, d + 46], [c + 44, d + 46], [a - 44, d + 90]] : y > R[3] - 4 ? [[a - 60, b - 40], [a - 60, b - 90], [c + 130, b - 40]] : x < R[0] + 4 ? [[c + 70, d + 40], [c + 70, d + 80]] : [[a - 70, d + 40], [a - 70, d + 80]];
  return list.find(([u, v]) => inside(R, u, v) && !solid(ws, u, v)) ?? null;
}

const trail = { key: '', at: 0, from: null, prints: [] };
/** Footprints from (x, y) to (tx, ty) through room r, round whatever stands there. */
function walkTo(ws, r, x, y, tx, ty) {
  const S = 36, R = ROOMS[r]; if (!R) return []; const x0 = R[0] - S, y0 = R[1] - S, W = Math.ceil((R[2] - R[0]) / S) + 2, H = Math.ceil((R[3] - R[1]) / S) + 2; if (W * H > 4200) return [];
  const cell = (a, b) => [Math.max(0, Math.min(W - 1, Math.floor((a - x0) / S))), Math.max(0, Math.min(H - 1, Math.floor((b - y0) / S)))], [gx, gy] = cell(tx, ty), [sx, sy] = cell(x, y), from = new Int32Array(W * H).fill(-1), q = [gy * W + gx]; from[q[0]] = q[0];
  for (let i = 0; i < q.length && from[sy * W + sx] < 0; i++) { const k = q[i], u = k % W, v = (k - u) / W; for (const [e, f] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const a = u + e, b = v + f, n = b * W + a; if (a < 0 || b < 0 || a >= W || b >= H || from[n] >= 0) continue; if (n !== sy * W + sx && solid(ws, x0 + (a + 0.5) * S, y0 + (b + 0.5) * S)) continue; from[n] = k; q.push(n); } }
  if (from[sy * W + sx] < 0) return []; const out = []; let k = sy * W + sx, px = x, py = y; for (let i = 0; i < 400 && k !== from[k]; i++) { k = from[k]; const a = x0 + (k % W + 0.5) * S, b = y0 + (Math.floor(k / W) + 0.5) * S, s = i % 2 ? 1 : -1, l = Math.hypot(a - px, b - py) || 1; out.push([a - (b - py) / l * 9 * s, b + (a - px) / l * 9 * s, Math.abs(b - py) > Math.abs(a - px)]); px = a; py = b; } return out;
}

/** On the floor: the prints, and the light out of the door. */
export function leadFloor(ctx, ws, p, cx, cy, glow) {
  if (ws.won || ws.fight || p.king || p.cold?.go || p.cold?.tub) return; const r = roomAt(p.x, p.y), t = ws.t ?? 0, { n, door } = wayOn(ws, p); if (!n) return;
  const key = `${r}:${n.x}:${n.y}`; if (key !== trail.key && (ROOMS[r] || r === null)) { trail.key = key; trail.at = t; trail.prints = ROOMS[r] ? walkTo(ws, r, p.x, p.y, n.x, n.y) : []; }
  if (r && !ROOMS[r]) return;
  const F4 = v => Math.round(v / 4) * 4; trail.prints.forEach(([x, y, up], i) => { if (x < cx - 20 || x > cx + 980 || y < cy - 20 || y > cy + 720) return; const hot = md(i - (t >> 2), 16) < 3, X = F4(x) - cx, Y = F4(y) - cy, q = trail.prints[i + 1] ?? trail.prints[i - 1] ?? [x, y], s = (i < trail.prints.length - 1 ? 1 : -1) * (up ? Math.sign(q[1] - y) || 1 : Math.sign(q[0] - x) || 1); for (const [o, c] of [[4, '#34408c'], [0, hot ? '#ffffff' : '#a4e4fa']]) { ctx.fillStyle = c; if (up) { ctx.fillRect(X - 4 + o, Y - 4 + o + s * 2, 8, 12); ctx.fillRect(X - 4 + o, Y + o - s * 12, 8, 4); } else { ctx.fillRect(X - 4 + o + s * 2, Y - 4 + o, 12, 8); ctx.fillRect(X + o - s * 12, Y - 4 + o, 4, 8); } } });
  if (door) { const R = ROOMS[r], [x, y] = mid(door), up = !R || y < R[1] + 4; glow(ctx, x, up ? door[1][3] + 26 : y > R[3] - 4 ? door[1][1] - 20 : y + 40, 34 + ((t >> 4) & 1) * 2, cx, cy, '255,180,70', 0.34); }
}
/** Standing: the boards, and the one with the lantern. */
export function leadThings(ctx, ws, p, cx, cy, add, mini) {
  if (ws.fight || p.king) return; const r = roomAt(p.x, p.y) ?? 'out', t = ws.t ?? 0, { door } = ws.won ? {} : wayOn(ws, p); if (r !== 'out' && !ROOMS[r]) return;
  for (const w of WAYS) {
    if (![w[2], w[3]].includes(r) || (ws.step < w[4] && w !== door && w[0] !== 'front')) continue; const to = w[2] === r ? w[3] : w[2], name = r === 'out' ? 'CASTLE GATE' : NAMES[to], at = place(w, r); if (!name || !at) continue; const [x, y, post] = at; if (x < cx - 160 || x > cx + 1120 || y < cy - 40 || y > cy + 900) continue;
    const lit = w === door || (r === 'out' && ws.step === 0), swing = lit && !post ? Math.round(Math.sin(t * 0.09)) * 4 : 0; add(post ? y : w[1][3] + 1, () => stamp(ctx, board(name, lit, post), x + swing, y, cx, cy, D));
  }
  if (!door || p.cold?.go) return; const at = beside(ws, door, r); if (!at || at[0] < cx - 60 || at[0] > cx + 1020 || at[1] < cy - 20 || at[1] > cy + 760) return;
  const u = t - trail.at, right = mid(door)[0] >= at[0], [pose, dir] = u < 30 ? ['idle', 'down'] : u < 95 ? ['reach', right ? 'left' : 'right'] : u < 160 ? ['fall', right ? 'left' : 'right'] : u < 185 ? ['panic', 'down'] : md(u, 240) < 170 ? ['cheer', right ? 'right' : 'left'] : ['hop', right ? 'right' : 'left']; mini({ x: at[0], y: at[1], job: 'lamp', pose, dir, t, k: 6, lift: 0, carry: pose === 'fall' ? null : 'lantern' });
}
/** What the one with the lantern says. One or two words. */
export function leadWords(g, ws, p, cx, cy) {
  if (ws.won || ws.fight || p.king || p.cold?.go) return; const r = roomAt(p.x, p.y), { door } = wayOn(ws, p); if (!door || !ROOMS[r]) return; const at = beside(ws, door, r), u = (ws.t ?? 0) - trail.at; if (!at) return; const say = u >= 40 && u < 95 ? 'THERE.' : u >= 100 && u < 150 ? 'OOF.' : u >= 190 && md(u, 240) < 110 ? 'NO. HERE!' : null; if (say) g.label(say, at[0] - cx, at[1] - cy - 58, 1, '#fff4d0');
}

/** The short look at a new task's place: where the view is, or null. */
export const showing = p => { const s = p.cold?.show; return s > 12 && s < SHOWN - 12 ? p.cold.at : null; };
export const eye = p => { const at = showing(p); return at ? { ...p, x: at[0], y: at[1], moving: false, cold: { ...p.cold, trail: [], go: null, tub: null, soup: null } } : p; };
export function showHud(g, ws, p) {
  const s = p.cold?.show, ctx = g.ctx; if (!(s > 0)) return false; const k = s < 13 ? s / 11 : s < 26 ? (26 - s) / 13 : s > SHOWN ? 0 : s > SHOWN - 13 ? (SHOWN - s) / 13 : s > SHOWN - 26 ? (s - SHOWN + 26) / 12 : 0;
  if (k > 0) { ctx.fillStyle = '#0a0618'; if (k >= 1) ctx.fillRect(0, 0, 960, 640); else for (let j = 0; j < 640; j += 32) for (let i = 0; i < 960; i += 32) if (hash(i, j, 78) < k) ctx.fillRect(i, j, 32, 32); }
  if (showing(p)) { const [name, words] = SHOW[ws.step].slice(1); ctx.fillStyle = '#0a0618'; ctx.fillRect(0, 0, 960, 56); ctx.fillRect(0, 560, 960, 80); g.label(name, 480, 590, 2, '#ffe08a'); g.label(words, 480, 618, 1, '#ffffff'); }
  return true;
}
