// Veldt from above: the three roofs you weave, the planks between two others, and what the watch-tower sees.

import { land, picture, stamp, tone, mix, hash, fbm, rect, dot, quad, get } from './dots.js';
import { shingle, slate, brick, planks, tile, band } from './veldthouses.js';
import * as V from '../sim/veldt.js';
import { FAR } from '../sim/veldtrooms.js';

const { floor, round, abs, min, max } = Math;
const KIT = [{ roof: '#a8463a', warp: '#8a2c3c', weft: '#f0c060', edge: '#c0683c' }, { roof: '#c6a566', warp: '#4a6a8c', weft: '#f4e6c4', edge: '#8a4e38' }, { roof: '#4e3a74', warp: '#a8383c', weft: '#ffc85a', edge: '#b88a4c' }];
const RAW = '#b9aa94';

/** Roofing seen from an arm's length: cedar shakes, bundles of straw, or slates with nails in. */
function near(k, x, y, c) {
  const H = [11, 13, 10][k], r = floor((y + 4) / H), u = x + (r % 2) * 7 + floor(hash(r, k, 41) * 9) + 40, W = [13, 5, 15][k], i = floor(u / W), a = u % W, s = hash(i, r, k + 42), lip = floor(s * 3), v = y + 4 - r * H, b = tone(c, (hash(i, r, k + 43) - 0.5) * (k === 1 ? 0.2 : 0.3));
  if (v >= H - 1 - (k === 1 ? lip : lip >> 1)) return v === H - 1 || k !== 1 ? tone(c, -0.42) : tone(c, -0.26); if (a === 0) return tone(c, k === 1 ? -0.12 : -0.36); if (v === 0) return tone(b, -0.26);
  if (k === 1) return (x + floor(y / 3)) % 5 === 0 ? tone(b, 0.18) : hash(x, y >> 2, 44) < 0.16 ? tone(b, -0.2) : b; if (k === 2) return v === 3 && (a === 4 || a === 11) ? tone(c, 0.5) : v === 1 ? tone(b, 0.2) : a === 1 ? tone(b, 0.12) : hash(x >> 1, y, 45) < 0.05 ? tone(b, -0.16) : b;
  return a === 1 ? tone(b, 0.2) : (a * 7 + i * 3) % 6 === 0 && hash(a, i + r * 9, 46) < 0.7 ? tone(b, -0.13) : v > H - 4 ? tone(b, 0.08) : b;
}
/** The roof under your boots, 240 by 172 dots: courses, a border round the band, verge boards, and the lane far below. */
const sheet = (k, whole) => picture(`veldtroof ${k} ${whole}`, 240, 172, () => {
  const S = V.ROOFS[k], K = KIT[k], w = S.w / 4, h = S.h / 4, x0 = 120 - w / 2, y0 = 81 - h / 2, col = whole ? K.roof : RAW, big = (x, y, c) => near(k, x, y, c);
  for (let y = 0; y < 172; y++) for (let x = 0; x < 240; x++) {
    const gx = x - 120, side = 113 + floor(hash(floor(y / 8), k, 3) * 3), low = 152 + floor(hash(floor(x / 10), k, 4) * 2); let c;
    if (abs(gx) > side || y > low + 5) { c = brick(x, y, abs(gx) > side ? '#4a3a48' : '#5a4650'); if (fbm(x, y, 14, 8) > 0.6) c = tone(c, -0.2); } // the lane, a long way down
    else if (y > low) c = y === low + 5 ? '#24121a' : y > low + 3 ? tone(K.edge, -0.35) : whole ? K.edge : tone(RAW, -0.25); else if (abs(gx) > side - 4) c = abs(gx) === side ? '#24121a' : gx < 0 ? tone(whole ? K.edge : RAW, 0.12) : tone(whole ? K.edge : RAW, -0.25);
    else { c = big(x, y, col); if (y < 14) c = y > 11 ? tone(col, -0.4) : tone(col, 0.18 - (y % 4 === 3 ? 0.2 : 0)); if (hash(floor(x / 6), floor(y / 5), k + 30) < 0.05 && y > 15) c = mix(c, '#7a8a48', 0.55); }
    const bx = x - x0, by = y - y0; if (bx > -6 && bx < w + 5 && by > -6 && by < h + 5 && (bx < 0 || by < 0 || bx >= w || by >= h)) c = bx < -4 || by < -4 || bx > w + 2 || by > h + 2 ? '#3a2028' : (floor(bx / 3) + floor(by / 3)) % 2 ? tone(K.warp, 0.1) : K.weft;
    dot(x, y, c);
  }
  // the ladder's top, over the eave
  const lx = x0 + 7, ly = y0 + h + 18; for (const s of [0, 9]) quad(lx - 5 + s, ly - 3, 2, 172 - ly, '#d0a870', null, { rag: 0 }); for (let y = ly; y < 170; y += 6) { rect(lx - 3, y, 8, 2, '#e4c48c'); rect(lx - 3, y + 2, 8, 1, '#4e3230'); }
});
/** One crossing, 16 by 12 dots: the bright thread over the dark one, or under it. */
const cross = (k, over, full) => picture(`veldtcross ${k} ${over} ${full}`, 16, 12, () => {
  const K = KIT[k], warp = full ? K.warp : mix(K.warp, RAW, 0.5), weft = full ? K.weft : mix(K.weft, RAW, 0.42); rect(0, 0, 16, 12, full ? tone(K.warp, -0.55) : '#6a5a54');
  const down = (y0, y1) => { for (let y = y0; y < y1; y++) for (let x = 3; x < 13; x++) dot(x, y, x === 3 || x === 12 ? tone(warp, -0.5) : x === 4 || x === 5 ? tone(warp, 0.26) : x > 9 ? tone(warp, -0.22) : (x + y) % 4 === 0 ? tone(warp, -0.12) : warp); }, across = (x0, x1) => { for (let x = x0; x < x1; x++) for (let y = 2; y < 10; y++) dot(x, y, y === 2 || y === 9 ? tone(weft, -0.55) : y === 3 ? tone(weft, 0.3) : y > 6 ? tone(weft, -0.22) : (x + y) % 4 === 0 ? tone(weft, -0.12) : weft); };
  if (over) { down(0, 12); across(0, 16); } else { across(0, 16); down(0, 12); rect(2, 2, 1, 8, tone(weft, -0.6)); rect(13, 2, 1, 8, tone(weft, -0.6)); }
});
const frame = f => picture(`veldtframe ${f}`, 20, 16, () => { for (const [x, y, a, b] of [[0, 0, 1, 1], [19, 0, -1, 1], [0, 15, 1, -1], [19, 15, -1, -1]]) for (let i = 0; i < 5 - f; i++) { dot(x + a * i, y, '#fff6d8'); dot(x, y + b * i, '#fff6d8'); dot(x + a * i, y + b, '#5a2c30'); dot(x + a, y + b * i, '#5a2c30'); } });
export function paint(ctx, ws, cx, cy, clock, p) {
  const S = V.roofAt(p.x, p.y), whole = !!ws.roofs?.[S.k], w = ws.weave?.[S.k] ?? ''; ctx.fillStyle = '#4a3a48'; ctx.fillRect(0, 0, 960, 640); ctx.drawImage(sheet(S.k, whole), S.x - 480 - cx, S.y - 324 - cy, 960, 688);
  for (let r = 0; r < S.rows; r++) for (let c = 0; c < S.cols + S.seen; c++) { const o = c - S.seen, open = o >= 0, over = open ? w[r * S.cols + o] === '1' : S.over(c, r), full = !open || whole || V.columnRight(S, w, o); ctx.drawImage(cross(S.k, over, full), S.x0 + c * 64 - cx, S.y0 + r * 48 - cy, 64, 48); }
  if (!whole) { const at = V.crossing(S, p.x, p.y); if (at) ctx.drawImage(frame(floor(clock / 14) % 2), S.x0 + (at[0] + S.seen) * 64 - 8 - cx, S.y0 + at[1] * 48 - 8 - cy, 80, 64); const x = S.x0 + S.seen * 64 - cx; ctx.fillStyle = floor(clock / 16) % 2 ? '#fff0a8' : '#ffc83c'; for (let y = S.y0 - 28; y < S.y0 + S.h + 24; y += 12) ctx.fillRect(x - 4, y - cy, 4, 8); }
  else for (let i = 0; i < 9; i++) { const t = (clock + i * 23) % 60; if (t < 14) { const x = S.x0 + (i * 97) % S.w, y = S.y0 + (i * 53) % S.h; ctx.fillStyle = '#fff6d8'; ctx.fillRect(round(x / 4) * 4 - cx, round(y / 4) * 4 - 8 - cy, 4, 20); ctx.fillRect(round(x / 4) * 4 - 8 - cx, round(y / 4) * 4 - cy, 20, 4); } }
}
export const standing = () => [];

// ---- over the lane on planks
const PK = V.PLANK, X0 = PK.x / 4, Y0 = PK.y / 4, RT = [['#94403a', shingle], ['#5c4070', slate], ['#336a8c', tile]];
const RP = [band(0, 1, ['#d8b46c', '#8a2c3c', '#2f6a6c']), band(0, 4, ['#2e2244', '#ffc04a', '#d8604a']), band(0, 7, ['#e8dcc0', '#c23c62', '#e0a030'])];
const LAMPS = [[-46, -44], [30, 38], [84, 4], [-20, 52], [118, -52], [-128, 48], [172, 44], [88, 62], [-90, -52]];
const plankLand = land((x, y) => {
  const a = x - X0, b = y - Y0; if (abs(a) > 330 || abs(b) > 190) return '#2c2436';
  for (const [x0, x1, py] of PK.planks) { const u = a - x0 / 4, v = b - py / 4; if (u >= -5 && u < (x1 - x0) / 4 + 5 && abs(v) < 7) return abs(v) === 6 ? '#3a2028' : v === -5 ? '#d8b078' : v === 0 ? '#6a4430' : floor(u / 13) % 2 && u % 13 === 0 ? '#6a4430' : v > 3 ? '#8a5c3a' : '#b0804e'; if (u >= -2 && u < (x1 - x0) / 4 + 2 && v >= 7 && v < 10) return '#241a2c'; }
  for (let i = 0; i < 3; i++) { const [x0, x1, y0, y1] = PK.roofs[i].map(v => v / 4), n = floor(hash(floor(b / 6), i, 5) * 3); if (a >= x0 - n && a < x1 + n && b >= y0 - 2 && b < y1 + 5) { if (a < x0 - n + 1 || a >= x1 + n - 1 || b < y0 - 1 || b >= y1 + 4) return '#1e1222'; const [c, tex] = RT[i], m = (y0 + y1) / 2; if (b >= y1 + 1) return tone('#b88a4c', b > y1 + 2 ? -0.4 : 0); if (abs(b - m) < 3) return b < m - 2 ? tone(c, -0.4) : tone(c, b < m ? 0.34 : 0.1); const q = RP[i](floor(a + 400), floor(b - m - (i === 1 ? 7 : 12))); if (q) return a < x0 + 3 || a > x1 - 4 ? tone(c, -0.3) : q; return tex(floor(a + 400), floor(b < m ? m - b + 60 : b - m + 60), b < m ? tone(c, 0.05) : tone(c, -0.12)); } }
  if (b < -62) { const k = floor((a + 400) / 70); return tone(['#5a4a70', '#744048', '#3e5a70'][k % 3], shadeOf(a, b)); } const lane = brick(floor(a + 400), floor(b + 400), '#4c4058'); if (fbm(a + 90, b + 60, 20, 12) > 0.62) return tone(lane, -0.2);
  let glow = 0; for (const [lx, ly] of LAMPS) { const d = max(abs(a - lx) / 1.3, abs(b - ly)) * 0.5 + abs(a - lx) * 0.4 + abs(b - ly) * 0.5 + hash(x >> 1, y >> 1, 9); if (d < 2) return d < 1.6 ? '#fff0b0' : '#ffc04a'; if (d < 8) glow = max(glow, 0.5); else if (d < 15) glow = max(glow, 0.24); } return glow ? mix(lane, '#d89a58', glow) : lane;
}, { n: 32, keep: 160 });
const shadeOf = (a, b) => (((b % 5) + 5) % 5 === 4 ? -0.4 : ((floor(a) + floor(b / 5) * 3) % 8 + 8) % 8 === 0 ? -0.24 : -0.1);
export const paintPlanks = (ctx, ws, cx, cy) => { plankLand(ctx, cx, cy); for (const [x, s] of [[-540, 1], [740, -1]]) stamp(ctx, hatch(), PK.x + x, PK.y + 6, cx, cy, 4, s < 0); };
const hatch = () => picture('veldthatch', 20, 20, () => { quad(1, 2, 17, 16, '#6a4430', planks, { rag: 0 }); rect(3, 4, 13, 12, '#ffc46c'); rect(3, 4, 13, 3, '#f0a046'); rect(4, 13, 11, 3, '#fff0b0'); });

// ---- from the watch-tower: a rail at the bottom, and a ring of corners round what you look at
const rail = () => picture('veldtrailing', 240, 26, () => { quad(-2, 8, 244, 5, '#a8764a', planks, { rag: 0 }); quad(-2, 21, 244, 8, '#8a5a38', planks, { rag: 0 }); for (let x = 4; x < 240; x += 17) quad(x, 10, 4, 14, '#8a5a38', null, { rag: 0 }); quad(-2, 5, 244, 4, '#d0a870', null, { rag: 0 }); });
export function lookout(ctx, ws, p, clock, hot) {
  ctx.drawImage(rail(), 0, 540, 960, 104); if (ws.walk) return; const r = hot ? 84 + (floor(clock / 6) % 2) * 8 : 100, c = hot ? '#ffc83c' : '#fff6d8';
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (let i = 0; i < 7; i++) for (const [x, y] of [[480 + a * (r - i * 4), 320 + b * r * 0.8], [480 + a * r, 320 + b * (r * 0.8 - i * 4)]]) { const X = floor(x / 4) * 4, Y = floor(y / 4) * 4; ctx.fillStyle = '#2a1620'; ctx.fillRect(X + 4, Y + 4, 4, 4); ctx.fillStyle = c; ctx.fillRect(X, Y, 4, 4); }
}
