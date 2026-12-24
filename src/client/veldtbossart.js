// The great loom seen from above, and the Unpicker: a pair of shears for a head, four spindles for legs, and every
// pattern it has pulled out of a roof worn in rows like feathers, with the pins still in. Drawing only.

import { picture, stamp, tone, mix, hash, fbm, rect, dot, quad, poly, rough } from './dots.js';
import { band, planks } from './veldthouses.js';
import { A, ROWS, RH, TOP, LOW, HEARTS, BINDS, HOLD, PULL, DYING, rowY, crossing } from '../sim/veldtboss.js';

const { floor, round, abs, min, max, sin, cos, PI, hypot, ceil } = Math, INK = '#24121a', GOLDS = ['#d8942c', '#ffc83c', '#fff0a8'];
const CLOTHS = [['#d8b46c', '#a83440', '#2f6a6c'], ['#e8dcc0', '#c23c62', '#e0a030'], ['#2e2244', '#ffc04a', '#d8604a'], ['#8c3c34', '#f0e0bc', '#e0a030'], ['#2c5a7c', '#e8dcc0', '#dc9430'], ['#c89c5c', '#5a2c4a', '#f4ecd8'], ['#44305c', '#d8b46c', '#5ad0c0'], ['#3f6a4c', '#f0e0bc', '#d8604a']];

// ---- the beast. Everything is on the same grid of 4 as the floor.
const g4 = v => floor(v / 4) * 4;
/** A spindle of a leg, or a neck: from here to there, thicker in the middle where the thread is wound. */
function limb(ctx, x0, y0, x1, y1, w0, w1, col, wound) {
  const dx = x1 - x0, dy = y1 - y0, up = abs(dy) >= abs(dx), n = max(1, ceil(max(abs(dx), abs(dy)) / 4));
  for (const pass of [0, 1]) for (let i = 0; i <= n; i++) {
    const t = i / n, x = g4(x0 + dx * t), y = g4(y0 + dy * t), m = wound && t > 0.2 && t < 0.74, fat = m ? round((1 - abs(t - 0.47) / 0.27) * 2.4) + 1 : 0, w = max(1, round(w0 + (w1 - w0) * t)) + fat, a = -floor(w / 2) * 4, c = m ? wound[floor(i / 2) % wound.length] : col;
    if (!pass) { ctx.fillStyle = INK; if (up) ctx.fillRect(x + a - 4, y - (i ? 0 : 4), w * 4 + 8, i === n ? 8 : 4); else ctx.fillRect(x - (i ? 0 : 4), y + a - 4, i === n ? 8 : 4, w * 4 + 8); continue; }
    ctx.fillStyle = c; if (up) ctx.fillRect(x + a, y, w * 4, 4); else ctx.fillRect(x, y + a, 4, w * 4); ctx.fillStyle = tone(c, 0.3); if (up) ctx.fillRect(x + a, y, 4, 4); else ctx.fillRect(x, y + a, 4, 4); if (w > 2) { ctx.fillStyle = tone(c, -0.35); if (up) ctx.fillRect(x + a + w * 4 - 4, y, 4, 4); else ctx.fillRect(x, y + a + w * 4 - 4, 4, 4); }
  }
}
const joint = k => picture(`veldtjoint ${k}`, 11, 11, () => { quad(1, 2, 8, 6, k ? '#c8d0e0' : '#b8885a', null, { rag: 0 }); quad(2, 1, 6, 8, k ? '#8a94a8' : '#7a4a34', null, { rag: 0 }); rect(4, 3, 3, 3, k ? '#ffc83c' : '#e8c890'); });
/** Its coat: rows of stolen bands, the upper over the lower. less: how much has been pulled away already (0 to 3). */
const coat = (f, less) => picture(`veldtcoat ${f} ${less}`, 120, 64, () => {
  rough(9); const row = [[18, 9], [33, 14], [45, 21], [53, 28], [55, 36], [47, 43]];
  poly([[42, 14], [52, 10], [70, 10], [80, 15], [100, 26], [107, 42], [94, 54], [60, 57], [26, 54], [13, 42], [20, 26]], '#3a2438', (x, y, c) => (hash(x >> 1, y >> 1, 4) < 0.3 ? tone(c, 0.12) : c));
  for (let j = 5; j >= 0; j--) { // the lowest row first
    const [hw, y0] = row[j], y1 = y0 + (f === j % 3 ? 1 : 0), n = floor(hw * 2 / 13); for (let i = 0; i < n; i++) {
      const s = hash(i, j, 11), x0 = round(60 - hw + i * 13 + (j % 2 ? 4 : 0) - 1), hang = round(abs(i - (n - 1) / 2) * 0.9), y = y1 + hang + floor(s * 3); if (hash(i, j, 40) * 3.4 < less) continue;
      const C = CLOTHS[floor(hash(i, j, 12) * 8)], p = band(0, floor(hash(i, j, 13) * 8), C), off = floor(s * 9), long = 13 + floor(hash(i, j, 14) * 3);
      for (let v = 0; v < long; v++) for (let u = 0; u < 13; u++) { const c = p(u + off, min(9, v)); if (v > 10) { if ((u + off) % 3) dot(x0 + u, y + v, v === long - 1 ? tone(C[0], -0.3) : C[0]); continue; } if (c) dot(x0 + u, y + v, u === 0 ? INK : u === 12 ? tone(c, -0.35) : v < 2 && j ? tone(c, -0.3) : u < 3 ? tone(c, 0.12) : c); }
      for (let u = 1; u < 13; u++) if ((u + off) % 3) dot(x0 + u, y + long, INK);
    }
  }
  for (const [x, y, h, c] of [[44, 15, 9, '#e84a4a'], [52, 11, 6, '#5ad0c0'], [60, 10, 7, '#ffc83c'], [69, 11, 6, '#f4ecd8'], [77, 15, 9, '#c86adc'], [30, 21, 8, '#ffc83c'], [92, 21, 9, '#e84a4a']].slice(0, 7 - less)) { const d = x < 60 ? -1 : 1, k = (h + 2) / 12; for (let i = 0; i < h; i++) { dot(x + round(d * i * 0.35 * k), y - i + 1, '#dfe6f0'); dot(x + round(d * i * 0.35 * k) + 1, y - i + 1, '#4a4458'); } const hx = x + round(d * h * 0.35 * k); rect(hx - 1, y - h - 2, 4, 4, INK); rect(hx - 1, y - h - 2, 3, 3, c); dot(hx - 1, y - h - 2, tone(c, 0.5)); }
});
/** The shears it has for a head: two finger loops to look through, a pin for a nose, two blades. open 0, 1, 2. */
const head = (open, mad) => picture(`veldthead ${open} ${mad}`, 58, 64, () => {
  const s = [0, 5, 10][open], cx = 28; for (const d of [-1, 1]) {
    poly([[cx - 1 * d, 25], [cx + 6 * d, 25], [cx + (7 + s) * d, 42], [cx + (1 + s * 1.1) * d, 60], [cx + (0 + s * 0.9) * d, 52]], '#b4bccc', (x, y, c) => { const q = (x - cx) * d - s * (y - 25) / 34; return q < 1.6 ? '#f4f8ff' : q > 4.4 ? '#6e7890' : (x + y) % 11 === 0 ? tone(c, 0.2) : c; }, { rag: 0 });
    const ox = cx + (12 + floor(s / 4)) * d, L = '#b8343c'; poly([[ox - 5, 2], [ox + 4, 2], [ox + 9, 7], [ox + 9, 15], [ox + 4, 21], [ox - 5, 21], [ox - 10, 15], [ox - 10, 7]], L, (x, y, c) => (y < 6 ? tone(c, 0.24) : y > 17 ? tone(c, -0.28) : c), { rag: 0 });
    rect(ox - 5, 6, 10, 11, '#1a0e1c'); rect(ox - 6, 8, 12, 7, '#1a0e1c'); rect(ox - 3, 8, 6, 7, mad ? '#ff7a2c' : '#ffc83c'); rect(ox - 3, 8, 6, 2, '#fff6c8'); rect(ox - 1, 10, 2, 3, '#3a1420'); if (mad) for (let i = 0; i < 8; i++) rect(ox - 5 * d + i * d, 8 - (i >> 1), 1, 2, '#1a0e1c');
    poly([[cx + 1 * d, 28], [cx + 1 * d, 20], [ox - 5 * d, 16], [ox + 1 * d, 21]], L, null, { rag: 0 });
  }
  quad(cx - 4, 21, 8, 8, '#8a94a8', null, { rag: 0 }); rect(cx - 2, 23, 4, 4, '#ffc83c'); rect(cx - 2, 24, 4, 1, '#7a4a1c');
  for (const [x, h, c] of [[-6, 4, '#c23c62'], [-3, 7, '#ffc83c'], [0, 5, '#5ad0c0'], [3, 8, '#e8dcc0'], [6, 4, '#7a4a90']]) for (let i = 0; i < h; i++) dot(cx + x + (i > 3 ? (x < 0 ? -1 : 1) : 0), 14 - i + abs(x) / 2, i === h - 1 ? tone(c, 0.3) : c);
});
const tiny = f => picture(`veldttiny ${f}`, 18, 24, () => { quad(5, 9, 8, 7, '#d8cfc0', (x, y, c) => ((x + y) % 3 ? c : tone(c, -0.16)), { rag: 0 }); quad(9, 3, 5, 5, '#d8cfc0', null, { rag: 0 }); rect(11, 5, 2, 2, '#2a1420'); rect(14, 5, 3, 1, '#b4bccc'); rect(14, 7, 3, 1, '#8a94a8'); for (const [x, k] of [[6, f], [10, 1 - f]]) for (let i = 0; i < 6; i++) dot(x + (i > 3 ? k : 0), 17 + i, '#8a5a38'); });

/** The whole thing. X, Y: the ground under its middle (world). feet: four spots; look: where the head hangs. */
function beast(ctx, X, Y, cx, cy, clock, { feet, look, open = 0, mad = 0, less = 0, high = 116, part = 3 }) {
  const f = floor(clock / 11) % 3, by = Y - high, x = X - cx, y = by - cy, hips = [[-150, -40], [-64, -6], [64, -6], [150, -40]];
  const leg = i => { const [hx, hy] = [x + hips[i][0], y + hips[i][1]], fx = feet[i][0] - cx, fy = feet[i][1] - cy, d = i < 2 ? -1 : 1, kx = (hx + fx) / 2 + d * (i % 3 ? 26 : 54), ky = min(hy, fy) - 96 + (i % 3 ? 34 : 0); limb(ctx, hx, hy, kx, ky, 3, 2, '#8a5a38', null); limb(ctx, kx, ky, fx, fy, 2, 1, '#a8764a', CLOTHS[i * 2].slice(0, 2)); ctx.drawImage(joint(0), g4(kx) - 20, g4(ky) - 20, 44, 44); ctx.fillStyle = INK; ctx.fillRect(g4(fx) - 4, g4(fy) - 20, 12, 24); ctx.fillStyle = '#dfe6f0'; ctx.fillRect(g4(fx), g4(fy) - 20, 4, 20); };
  if (part & 1) { leg(0); leg(3); ctx.drawImage(coat(f, less), g4(x) - 240, g4(y) - 172, 480, 256); leg(1); leg(2); }
  if (part & 2) { const hx = look[0] - cx, hy = look[1] - cy, nx = x + (look[0] - X) * 0.24, ny = y + 24, tx = hx, ty = hy - 150, mx = (nx + tx) / 2 + (hx < x ? -30 : 30), my = min(ny, ty) - 34; limb(ctx, nx, ny, mx, my, 5, 4, '#d8c49a', null); limb(ctx, mx, my, tx, ty, 4, 4, '#d8c49a', null); for (const [a, b, c, d2] of [[nx, ny, mx, my], [mx, my, tx, ty]]) for (const t of [0.25, 0.6, 0.92]) { ctx.fillStyle = '#a83440'; ctx.fillRect(g4(a + (c - a) * t) - 12, g4(b + (d2 - b) * t), 24, 4); } ctx.drawImage(head(open, mad), g4(hx) - 112, g4(hy) - 236, 232, 256); }
}

// ---- in town: a roof that is not a roof, and the thing on its way over the others
export function lump(ctx, x, y, cx, cy, t) { const s = floor(t / 44) % 4, dx = [0, 8, 8, 0][s], peek = t % 260 > 170; ctx.drawImage(coat(floor(t / 13) % 3, 0), g4(x + dx - cx) - 240, g4(y - cy) - 176, 480, 256); if (peek) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 960, y - cy + 60); ctx.clip(); ctx.drawImage(head(floor(t / 9) % 2, 0), g4(x + dx + 130 - cx) - 112, g4(y - cy) - 150, 232, 256); ctx.restore(); } }
export function strider(ctx, x, y, cx, cy, t) { const feet = [[-190, 60], [-70, 110], [80, 104], [200, 52]].map(([a, b], i) => { const k = ((t * 0.02 + [0, 0.5, 0.25, 0.75][i]) % 1), s = k < 0.4 ? k / 0.4 : 1 - (k - 0.4) / 0.6; return [x + a + (s - 0.5) * 90, y + b - (k < 0.4 ? sin(k / 0.4 * PI) * 46 : 0)]; }); beast(ctx, x, y + 30, cx, cy, t, { feet, look: [x + 60 + sin(t * 0.05) * 30, y + 86], open: floor(t / 10) % 2, high: 130 }); }

// ---- the loom: beams at both ends, seven strips of cloth between them, and the hall a long way under
const ROWC = [0, 5, 4, 1, 7, 3, 6], strip = r => picture(`veldtstrip ${r}`, 166, 14, () => { const C = CLOTHS[ROWC[r]], p = band(1, [0, 4, 2, 7, 1, 6, 3][r], C); for (let y = 0; y < 14; y++) for (let x = 0; x < 166; x++) { let c = p(x + r * 5, y) ?? (y === 0 ? tone(C[1], -0.18) : y === 12 ? C[2] : tone(C[1], -0.4)); if (y === 12 && x % 6 < 3) c = C[0]; if ((x + y) % 2 === 0) c = tone(c, -0.05); if (hash(x >> 2, y >> 1, r + 60) < 0.06) c = tone(c, 0.1); dot(x, y, y === 13 ? tone(C[1], -0.55) : c); } });
const slack = (r, f) => picture(`veldtslack ${r} ${f}`, 166, 18, () => { const C = CLOTHS[ROWC[r]], p = band(1, [0, 4, 2, 7, 1, 6, 3][r], C); for (let x = 0; x < 166; x++) { const o = 2 + round(sin(x * 0.16 + f * 2.1) * 2), bare = hash(floor(x / 3), f >> 1, r) < 0.14; for (let y = 0; y < 14; y++) { if (bare && y > 1 && y < 12) { if (y % 4 === 1) dot(x, y + o, '#7a4a1c'); continue; } let c = p(x + r * 5, y) ?? C[1]; c = mix(c, '#ffc83c', y % 4 === (f + 1) % 4 ? 0.85 : 0.42); dot(x, y + o, y === 13 ? '#7a4a1c' : c); } if (x % 5 === f) { dot(x, o - 1, '#fff0a8'); dot(x, 14 + o, '#ffc83c'); } } });
const deep = () => picture('veldtdeep', 240, 160, () => { // the hall's floor, a long way down, with the lamps of the town on it
  for (let y = 0; y < 160; y++) for (let x = 0; x < 240; x++) { const k = floor(y / 7), h = hash(floor((x + k * 17) / 26), k, 8); let c = h < 0.3 ? '#2c2038' : h > 0.75 ? '#38283f' : '#322440'; if (y % 7 === 6 || (x + k * 17) % 26 === 0) c = '#21182c'; if (fbm(x, y, 22, 5) > 0.62) c = tone(c, -0.22); dot(x, y, c); }
  for (const [x, y, w, h] of [[8, 14, 34, 26], [196, 20, 38, 24], [4, 100, 28, 30], [206, 108, 30, 34], [100, 146, 44, 12]]) { rect(x + 2, y + h, w, 3, '#181022'); quad(x, y, w, h, '#4a3448', planks, { rag: 0 }); for (let i = 3; i < w - 3; i += 3) rect(x + i, y + 4, 1, h - 8, i % 2 ? '#8a7a84' : '#6a5a70'); }
  for (let i = 0; i < 34; i++) { const x = 6 + floor(hash(i, 1, 9) * 226), y = 6 + floor(hash(i, 2, 9) * 146); rect(x - 2, y - 1, 6, 4, '#5a3c40'); rect(x - 1, y - 2, 4, 6, '#5a3c40'); rect(x, y, 2, 2, i % 5 ? '#ffc04a' : '#fff0b0'); }
});
const holeArt = r => picture(`veldthole ${r}`, 166, 14, () => { for (let x = 0; x < 166; x++) { if (x % 4 === 1) for (let y = 0; y < 14; y++) if (hash(x, r, 5) > 0.24) dot(x, y, y < 3 ? '#4a3a50' : '#8a7c88'); const n = hash(x, r, 6); if (n < 0.5) { dot(x, 0, '#d8c8a8'); if (n < 0.24) dot(x, 1, '#a8987c'); } if (n > 0.6) { dot(x, 13, '#d8c8a8'); if (n > 0.85) dot(x, 12, '#a8987c'); } } for (let y = 0; y < 14; y++) { for (const x of [0, 165]) dot(x, y, '#d8b46c'); if (y % 3) { dot(1, y, '#a83440'); dot(164, y, '#a83440'); } } });
const beam = d => picture(`veldtbeam ${d}`, 30, 126, () => { quad(1, 1, 27, 122, '#8a5a38', (x, y, c) => { const k = floor(x / 7); return x % 7 === 0 ? tone(c, -0.3) : x % 7 === 1 ? tone(c, 0.12) : (y * 3 + k * 17) % 47 === 0 ? tone(c, -0.25) : hash(k, floor(y / 9), 7) < 0.3 ? tone(c, -0.08) : c; }, { rag: 0 }); const e = d < 0 ? 24 : 1; rect(e, 2, 4, 120, '#5c3426'); for (let y = 6; y < 122; y += 14) { quad(e - 1, y, 5, 5, '#e0b060', null, { rag: 0 }); quad(d < 0 ? 4 : 17, y + 2, 9, 8, CLOTHS[(y >> 1) % 8][1], (x, yy, c) => (yy % 2 ? tone(c, -0.2) : c), { rag: 0 }); rect(d < 0 ? 2 : 15, y + 3, 2, 6, '#d8a868'); rect(d < 0 ? 13 : 26, y + 3, 2, 6, '#d8a868'); } });
const roller = k => picture(`veldtroller ${k}`, 236, 16, () => { const C = CLOTHS[k ? 2 : 3], p = band(2, k ? 4 : 0, C); quad(1, 1, 233, 13, C[0], (x, y, c) => { const v = p(x, y) ?? C[1]; return y < 3 ? tone(v, 0.24) : y > 10 ? tone(v, -0.35) : v; }, { rag: 0 }); for (const x of [2, 214]) quad(x, 0, 18, 15, '#a87848', planks, { rag: 0 }); });
const mark = (w, h, f, c) => picture(`veldtmark ${w} ${h} ${f} ${c}`, w, h, () => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = abs(x - w / 2 + 0.5) / (w / 2), b = abs(y - h / 2 + 0.5) / (h / 2), d = max(a, b) * 0.4 + hypot(a, b) * 0.6; if (d > 1.02) continue; if (d > 0.82) dot(x, y, f ? '#fff0d0' : c); else if ((x + y + f) % 2 === 0) dot(x, y, d < 0.3 ? c : tone(c, -0.3)); } });
const warnRow = (w, h, f, d) => picture(`veldtwarn ${w} ${h} ${f} ${d}`, w, h, () => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (y < 1 || y === h - 1) { dot(x, y, f ? '#fff0d0' : '#e8485a'); continue; } const v = abs(y - (h - 1) / 2), s = ((d * x + v * 1.2 - f * 6 + 900) % 24); if (s < 6 && (x + y) % 2 === 0) dot(x, y, '#ff6a5a'); } });
const spoolArt = f => picture(`veldtspool ${f}`, 28, 26, () => { for (const x of [1, 21]) { poly([[x, 5], [x + 2, 1], [x + 4, 1], [x + 6, 5], [x + 6, 20], [x + 4, 24], [x + 2, 24], [x, 20]], '#c08a54', (a, b, c) => ((b + f * 3) % 9 < 2 ? tone(c, -0.3) : a === x + 1 ? tone(c, 0.24) : c), { rag: 0 }); } quad(7, 4, 13, 18, '#c23c4a', (x, y, c) => { const m = (y + f * 2) % 6; return m === 0 ? tone(c, -0.35) : m === 2 ? tone(c, 0.24) : y > 17 ? tone(c, -0.2) : c; }, { rag: 0 }); });
const shears = f => picture(`veldtshear ${f}`, 44, 30, () => { const s = f ? 7 : 2; for (const d of [-1, 1]) { poly([[14, 14], [14, 14 + 5 * d], [30, 14 + (4 + s) * d], [43, 14 + (1 + s) * d], [30, 14 + s * d]], '#b4bccc', (x, y, c) => ((y - 14) * d < s * (x - 14) / 20 + 1.4 ? '#f4f8ff' : (y - 14) * d > 4 + s * (x - 14) / 22 ? '#6e7890' : c), { rag: 0 }); quad(1, d < 0 ? 5 - (f ? 3 : 0) : 15 + (f ? 3 : 0), 11, 8, '#b8343c', null, { rag: 0 }); rect(4, d < 0 ? 7 - (f ? 3 : 0) : 17 + (f ? 3 : 0), 6, 4, '#1a0e1c'); } rect(13, 12, 4, 4, '#ffc83c'); });
const needle = () => picture('veldtneedle', 8, 60, () => { for (let y = 0; y < 58; y++) { const w = y < 44 ? 3 : y < 52 ? 2 : 1; rect(2, y, w + 2, 1, INK); rect(3 - (w < 2 ? 0 : 1), y, w, 1, '#b4bccc'); dot(3 - (w < 2 ? 0 : 1), y, '#f4f8ff'); } rect(2, 4, 2, 7, '#3a1420'); for (let i = 0; i < 9; i++) dot(4 + (i > 4 ? 1 : 0) + (i > 7 ? 1 : 0), 5 + i, '#ffc83c'); });
const shuttle = f => picture(`veldtshuttle ${f}`, 20, 12, () => { poly([[1, 5], [5, 2], [14, 2], [18, 5], [14, 9], [5, 9]], '#c88a50', (x, y, c) => (y < 4 ? tone(c, 0.3) : y > 7 ? tone(c, -0.3) : c), { rag: 0 }); rect(6, 4, 7, 4, '#5a3020'); rect(7, 4, 5, 4, f ? '#fff0a8' : '#ffc83c'); rect(7, 6, 5, 1, '#d8942c'); });
const lashed = c => picture(`veldtlash ${c}`, 14, 12, () => { quad(1, 2, 11, 8, c, (x, y, q) => ((x + y) % 3 === 0 ? tone(q, -0.3) : y < 5 ? tone(q, 0.2) : q), { rag: 0 }); rect(4, 0, 2, 12, '#fff0d0'); rect(8, 1, 2, 11, '#fff0d0'); });
const heart = on => picture(`veldtbutton ${on}`, 10, 10, () => { poly([[2, 0], [6, 0], [8, 2], [8, 6], [6, 8], [2, 8], [0, 6], [0, 2]], on ? '#d8404c' : '#4a3a44', (x, y, c) => (y < 2 ? tone(c, 0.3) : y > 6 ? tone(c, -0.3) : c), { rag: 0 }); for (const [x, y] of [[3, 3], [5, 3], [3, 5], [5, 5]]) dot(x, y, on ? '#4a1420' : '#2a2028'); });

export const camera = () => ({ x: A.x, y: A.y - 66 });
export const calm = { look: [A.x, A.y - 160], feet: HOLD.map(x => [A.x + x, A.y + TOP - 14]), t: -1, lift: 0 };
export function paint(ctx, ws, cx, cy, clock) {
  const b = ws.boss, X = A.x - cx, Y = A.y - cy, f = floor(clock / 6), quake = b?.shake > 0 ? (f % 2 ? 4 : -4) : 0; ctx.drawImage(deep(), 0, 0, 960, 640); if (!b) { return; }
  ctx.fillStyle = '#181022'; ctx.fillRect(X - 460, Y + TOP + 10, 920, LOW - TOP + 40);
  ctx.drawImage(deep(), 40, 30, 166, 100, X - 332, Y + TOP, 664, 400);
  for (let r = 0; r < ROWS; r++) {
    const y = Y + TOP + r * RH, x = X - 332 + (b.st[r] ? 0 : quake); if (b.st[r] === 0) ctx.drawImage(strip(r), x, y, 664, 56); else if (b.st[r] === 1) ctx.drawImage(slack(r, floor(clock / 4) % 4), x, y - 8, 664, 72);
    else { ctx.drawImage(holeArt(r), x, y, 664, 56); const w = g4(b.fill[r]); if (w > 0) { const left = b.side[r] < 0, n = w / 4; ctx.drawImage(strip(r), left ? 0 : 166 - n, 0, n, 14, left ? x : x + 664 - w, y, w, 56); ctx.fillStyle = f % 2 ? '#fff0a8' : '#ffc83c'; ctx.fillRect(left ? x + w - 4 : x + 664 - w, y, 8, 56); } }
  }
  for (const d of [-1, 1]) { ctx.fillStyle = '#120c1a'; ctx.fillRect(X + d * 386 - 56, Y + LOW + 18, 120, 12); ctx.drawImage(beam(d), X + d * 386 - 60 - (d < 0 ? 0 : 0), Y + TOP - 60, 120, 504); } ctx.drawImage(roller(0), X - 472, Y + TOP - 50, 944, 64); ctx.drawImage(roller(1), X - 472, Y + LOW - 4, 944, 64);
  // what it is about to do is drawn on the cloth first
  const a = b.atk, k = f % 2; if (a) {
    if (a.k === 'snip' && a.t < 53) stamp(ctx, mark(24, 18, k, '#e8485a'), A.x + a.x, A.y + a.y + 36, cx, cy);
    if (a.k === 'needles' && a.t < 60) for (const [x, y] of a.p) stamp(ctx, mark(18, 14, k, '#e8485a'), A.x + x, A.y + y + 28, cx, cy);
    if (a.k === 'spool' && a.t <= 60) ctx.drawImage(warnRow(166, 16, k, -a.d), X - 332, g4(Y + a.y) - 32, 664, 64); if (a.k === 'shear' && a.t <= 74) ctx.drawImage(warnRow(166, 28, k, -a.d), X - 332, Y + TOP + a.r * RH, 664, 112);
  }
  if (b.sh.by === null && !(b.phase === 'caught' || b.phase === 'dying')) stamp(ctx, mark(26, 14, k, '#e0a838'), A.x + b.sh.x, A.y + rowY(b.sh.r) + 28, cx, cy);
}
export function standing(ctx, ws, cx, cy, clock) {
  const b = ws.boss, list = []; if (!b) return list; const a = b.atk, down = b.phase === 'caught' || b.phase === 'dying', X = A.x, Y = A.y, snap = abs(clock - calm.t) > 20; calm.t = clock;
  let want = [X + sin(clock * 0.021) * 170, Y - 116 + sin(clock * 0.05) * 10], sp = 0.09, open = floor(clock / 40) % 5 === 0 ? 1 : 0, mad = b.bound > 1 ? 1 : 0;
  if (a?.k === 'snip') { sp = 0.3; mad = 1; if (a.t < 38) { want = [X + a.x, Y + a.y - 130]; open = 2; } else if (a.t < 53) { want = [X + a.x, Y + a.y + 14]; open = a.t < 46 ? 2 : 0; sp = 0.5; } } else if (a) { open = floor(clock / 5) % 2 ? 2 : 0; mad = 1; } if (b.phase === 'intro') { want = [X, Y - 40 + sin(clock * 0.06) * 20]; open = b.t > 90 && floor(clock / 7) % 2 ? 2 : 0; }
  if (b.phase === 'feed') { const l = b.legs.find(q => q.on === 1); if (l && !a) { want = [X + l.x + sin(clock * 0.03) * 60, Y + rowY(l.r) - 60 + sin(clock * 0.2) * 14]; open = floor(clock / 8) % 2; } }
  if (down) { want = [X + (b.pull > 0 && clock % 4 < 2 ? 4 : 0), Y + 6]; open = 1; mad = 0; }
  for (const i of [0, 1]) calm.look[i] = snap ? want[i] : calm.look[i] + (want[i] - calm.look[i]) * sp;
  calm.feet.forEach((ft, i) => { const l = b.legs[i], step = l.on === 0 && a?.k === 'needles' && a.t > 40 && a.t < 66 ? -70 : 0, w = l.on ? [X + l.x, Y + rowY(l.r) + 8] : [X + l.x * (down ? 1.1 : 1.24), Y + TOP - 12 + step]; for (const j of [0, 1]) ft[j] = snap ? w[j] : ft[j] + (w[j] - ft[j]) * 0.16; });
  calm.lift = snap ? (down ? 1 : 0) : calm.lift + ((down ? 1 : 0) - calm.lift) * 0.06; const gone = b.phase === 'dying' ? b.t / DYING : 0, less = gone > 0 ? min(3, 1 + floor(gone * 5)) : down ? floor(b.pull / PULL * 1.9) : 0;
  const o = { feet: calm.feet, look: calm.look, open, mad, less, high: 118 - calm.lift * 26 }, by = Y + TOP + 78 + calm.lift * 60 + sin(clock * 0.04) * 4;
  if (gone < 0.62) { list.push({ y: Y + TOP - 60 + (down ? 60 : 0), draw: () => beast(ctx, X, by, cx, cy, clock, { ...o, part: 1 }) }); list.push({ y: down ? Y - 34 : a?.k === 'snip' ? Y + a.y - 10 : max(Y + TOP, calm.look[1] - 30), draw: () => beast(ctx, X, by, cx, cy, clock, { ...o, part: 2 }) }); } else list.push({ y: Y - 20, draw: () => stamp(ctx, tiny(floor(clock / 8) % 2), X + (gone - 0.62) * 700, Y + 20 - abs(sin(clock * 0.16)) * 18, cx, cy, 4) });
  for (const l of b.legs) if (l.on === 2) list.push({ y: Y + rowY(l.r) - 25, draw: () => stamp(ctx, lashed(CLOTHS[ROWC[l.r]][1]), X + l.x, Y + rowY(l.r) + 20, cx, cy) });
  if (a?.k === 'spool' && a.t > 50) list.push({ y: Y + a.y - 24, draw: () => stamp(ctx, spoolArt(floor(clock / 3) % 3), X + crossing(a), Y + a.y + 40, cx, cy) });
  if (a?.k === 'shear' && a.t > 62) { const x = X + crossing(a), y = Y + TOP + (a.r + 1) * RH; list.push({ y: y + 10, draw: () => stamp(ctx, shears(floor(clock / 5) % 2), x, y + 62, cx, cy, 4, a.d < 0) }); }
  if (a?.k === 'needles' && a.t > 44) for (const [x, y] of a.p) { const h = a.t < 54 ? (54 - a.t) * 40 : a.t > 64 ? (a.t - 64) * 30 : 0; list.push({ y: Y + y - 25, draw: () => stamp(ctx, needle(), X + x, Y + y + 8 - h, cx, cy) }); }
  if (!down) list.push({ y: b.sh.by === null ? Y + rowY(b.sh.r) - 26 : 1e6, draw: () => stamp(ctx, shuttle(floor(clock / 10) % 2), X + b.sh.x + (b.sh.by === null ? 0 : 0), b.sh.by === null ? Y + rowY(b.sh.r) + 14 - (floor(clock / 14) % 2) * 4 : Y + rowY(b.sh.r) - 44, cx, cy) });
  if (down && b.phase === 'caught') { const n = round(b.pull / PULL * 90); list.push({ y: Y + 40, draw: () => { for (let i = 0; i < 14 + n * 4; i++) { const k = i - 14, x = X + (k > 0 ? sin(k * 0.11) * (18 + (k % 90) * 0.42) : sin(i * 0.5) * 5), y = k > 0 ? Y + 72 + cos(k * 0.11) * (7 + (k % 90) * 0.13) - k * 0.05 : Y + 10 + i * 4, g = (i + floor(clock / 3)) % 9 < 2; ctx.fillStyle = '#5c3a28'; ctx.fillRect(g4(x) - cx, g4(y) + 4 - cy, 4, 4); ctx.fillStyle = GOLDS[g ? 2 : i % 2]; ctx.fillRect(g4(x) - cx, g4(y) - cy, 4, 4); } } }); }
  if (gone > 0) for (let i = 0; i < 40; i++) { const t = b.t - i * 5; if (t < 0) continue; const an = i * 2.4, s = t * 5, x = X + cos(an) * s, y = Y - 60 + sin(an) * s * 0.7 - t; list.push({ y: 2e6, draw: () => stamp(ctx, scrap(i % 8, floor(clock / 6 + i) % 2), x, y, cx, cy) }); }
  return list;
}
const scrap = (n, f) => picture(`veldtscrap ${n} ${f}`, 26, 18, () => { const p = band(0, n, CLOTHS[n]); for (let x = 1; x < 25; x++) { const o = 3 + round(sin(x * 0.4 + f * PI) * 3); for (let y = 0; y < 11; y++) dot(x, y + o, p(x, y)); dot(x, o - 1, INK); dot(x, 11 + o, INK); } });
export function shade(ctx, ws, cx, cy, clock, p) { if (p.vb?.inv > 0 && p.vb.inv > 66) { ctx.fillStyle = '#e8485a'; for (let i = 0; i < 960; i += 8) { ctx.fillRect(i, 0, 4, 8); ctx.fillRect(i, 632, 4, 8); } for (let i = 0; i < 640; i += 8) { ctx.fillRect(0, i, 8, 4); ctx.fillRect(952, i, 8, 4); } } hp = p.vb?.hp ?? 0; }
let hp = HEARTS;
export function hud(g, ws) { const c = g.ctx, b = ws.boss; c.imageSmoothingEnabled = false; for (let i = 0; i < HEARTS; i++) c.drawImage(heart(i < hp ? 1 : 0), 380 + i * 42, 599, 40, 40); for (let i = 0; i < BINDS; i++) { const x = 720 + i * 26, on = i < b.bound; c.fillStyle = INK; c.fillRect(x - 4, 599, 20, 40); c.fillStyle = on ? '#ffc83c' : '#6a4a38'; c.fillRect(x, 603, 12, 32); c.fillStyle = on ? '#fff0a8' : '#8a6448'; c.fillRect(x, 603, 4, 32); if (on) { c.fillStyle = '#a83440'; c.fillRect(x - 4, 611, 20, 4); c.fillRect(x - 4, 623, 20, 4); } } }
