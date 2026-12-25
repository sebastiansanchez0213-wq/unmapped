// What the powers of Fathom, Coldcourt, Hush and the town look like (sim/movesnew.js). Each is made of its own planet: the
// colours, the edges and the way things move are taken from there. Square pixels, 3 to a side like the ones you are made of,
// laid on the ground's own grid, so that nothing shimmers when the view moves. GROUND is what lies under people's feet, AIR
// what goes over them.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';

const P = 3, { sin, cos, min, max, abs, floor, round, hypot, atan2, PI, sqrt } = Math;
export const hash = (a, b, c = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const mod = (a, n) => ((a % n) + n) % n, clamp = (v, a, b) => max(a, min(b, v)), ease = u => 1 - (1 - u) * (1 - u);
export let X0 = 0, Y0 = 0; // the view: world minus screen
export const sn = v => round(v / P) * P;
/** A block w by h about (x, y) in the world. */
export const bk = (ctx, x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(sn(x - w / 2) - X0, sn(y - h / 2) - Y0, w, h); };
/** A blob of blocks with its own dark edge, lit from the upper left: [light, middle, shade, edge]. s: 1 to 4 pixels across its middle. */
export function blob(ctx, x, y, s, [li, mi, sh, ed]) {
  const X = sn(x) - X0, Y = sn(y) - Y0, r = s * P;
  if (X < -40 || Y < -40 || X > W + 40 || Y > H + 40) return;
  if (s > 1) { // a lump, not a box: its corners are gone
    const a = r - P, b = r * 2 - P * 2;
    ctx.fillStyle = ed; ctx.fillRect(X - r - P, Y - a, r * 2 + P * 2, b); ctx.fillRect(X - a, Y - r - P, b, r * 2 + P * 2); ctx.fillRect(X - r, Y - r, r * 2, r * 2);
    ctx.fillStyle = mi; ctx.fillRect(X - r, Y - a, r * 2, b); ctx.fillRect(X - a, Y - r, b, r * 2);
    ctx.fillStyle = sh; ctx.fillRect(X - a, Y + a, b, P); ctx.fillRect(X + a, Y - a + P, P, b - P); if (s > 2) ctx.fillRect(X, Y + a - P, a, P);
    ctx.fillStyle = li; ctx.fillRect(X - a, Y - r, b, P); ctx.fillRect(X - r, Y - a, P, b - P); if (s > 2) ctx.fillRect(X - a, Y - a, b - P * 2, P);
    return;
  }
  ctx.fillStyle = ed; ctx.fillRect(X - r - P, Y - r, r * 2 + P * 2, r * 2); ctx.fillRect(X - r, Y - r - P, r * 2, r * 2 + P * 2);
  ctx.fillStyle = mi; ctx.fillRect(X - r, Y - r, r * 2, r * 2);
  ctx.fillStyle = sh; ctx.fillRect(X - r + P, Y + r - P, r * 2 - P, P); ctx.fillRect(X + r - P, Y - r + P, P, r * 2 - P);
  ctx.fillStyle = li; ctx.fillRect(X - r, Y - r, max(P, r * 2 - P * 2), P); ctx.fillRect(X - r, Y - r, P, max(P, r * 2 - P * 2));
}
export const path = (ctx, ax, ay, bx, by, w, c) => { const n = max(1, Math.ceil(max(abs(bx - ax), abs(by - ay)) / P)); ctx.fillStyle = c; for (let i = 0; i <= n; i++) ctx.fillRect(sn(ax + (bx - ax) * i / n - w / 2) - X0, sn(ay + (by - ay) * i / n - w / 2) - Y0, w, w); };

// ---- a picture as big as the view, one dot for every pixel of ours: for things that flow
const BW = floor(W / P) + 3, BH = floor(H / P) + 3;
let small = null, sctx = null, simg = null, sbuf = null;
export function begin() {
  if (!small) { small = Object.assign(document.createElement('canvas'), { width: BW, height: BH }); sctx = small.getContext('2d'); simg = sctx.createImageData(BW, BH); sbuf = new Uint32Array(simg.data.buffer); }
  sbuf.fill(0);
}
export const dotAt = (ix, iy, c) => { const x = ix - floor(X0 / P), y = iy - floor(Y0 / P); if (x >= 0 && y >= 0 && x < BW && y < BH) sbuf[y * BW + x] = c; };
export function end(ctx) { sctx.putImageData(simg, 0, 0); ctx.imageSmoothingEnabled = false; ctx.drawImage(small, floor(X0 / P) * P - X0, floor(Y0 / P) * P - Y0, BW * P, BH * P); }
export const u32 = (hex, a = 255) => ((a << 24) | (parseInt(hex.slice(5, 7), 16) << 16) | (parseInt(hex.slice(3, 5), 16) << 8) | parseInt(hex.slice(1, 3), 16)) >>> 0;

/** Every dot near a drawn line, with how far along it lies and how far to the side. Kept, and added to as the line grows. */
const lines = new Map();
export function cells(f, wide) {
  const key = `${f.kind} ${f.n} ${f.pts[0][0]} ${f.pts[0][1]}`;
  let c = lines.get(key);
  if (!c) { lines.set(key, c = { n: 1, at: new Map(), x: [], y: [], d: [], v: [] }); if (lines.size > 14) lines.delete(lines.keys().next().value); }
  let along = c.n > 1 ? c.len : 0;
  for (; c.n < f.pts.length; c.n++) {
    const [ax, ay] = f.pts[c.n - 1], [bx, by] = f.pts[c.n], dx = bx - ax, dy = by - ay, L = hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    for (let iy = floor((min(ay, by) - wide) / P); iy <= (max(ay, by) + wide) / P; iy++) for (let ix = floor((min(ax, bx) - wide) / P); ix <= (max(ax, bx) + wide) / P; ix++) {
      const px = ix * P + 1.5 - ax, py = iy * P + 1.5 - ay, s = clamp(px * ux + py * uy, 0, L), ox = px - ux * s, oy = py - uy * s, d = hypot(ox, oy);
      if (d > wide) continue;
      const side = px * -uy + py * ux < 0 ? -d : d, id = iy * 65536 + ix, was = c.at.get(id);
      if (was === undefined) { c.at.set(id, c.x.length); c.x.push(ix); c.y.push(iy); c.d.push(along + s); c.v.push(side); } else if (d < abs(c.v[was])) { c.d[was] = along + s; c.v[was] = side; }
    }
    along += L; c.len = along;
  }
  return c;
}

// ---- RIPTIDE: one of Fathom's wave paths, torn open wherever you are ----
const SEA = { edge: u32('#16337c'), foam: u32('#e8f6ff'), rim: u32('#8cc4ff'), crest: u32('#d0eaff'), near: u32('#3f9cf0'), after: u32('#3484dc'), head: u32('#a8d4ff'), tail: u32('#4a94e8'), a: u32('#2f6ad0'), b: u32('#2c62c6'), deep: u32('#2452ac') };
export const FOAM = ['#ffffff', '#d8eeff', '#8cc4ff', '#2458b4'], SPRAY = ['#ffffff', '#8cc4ff', '#3f8ce4', '#1c4494'];
function stream(ctx, f) {
  if (f.s === 'tear' || f.pts.length < 2) return;
  const c = cells(f, 42), len = c.len, ph = f.ph ?? f.t * 6, left = f.s === 'open' ? f.life - f.t : 99, shutK = min(1, left / 34), t = f.t;
  begin();
  for (let i = 0; i < c.x.length; i++) {
    const d = c.d[i], v = c.v[i], a = abs(v), side = v < 0 ? 1 : 2;
    const head = f.s === 'ride' ? 1 : min(1, (len - d + 8) / 60), k = min(1, (d + 8) / 60, head);
    let w = 38 * sqrt(max(0, k)) + (hash(floor(d / 9), side) - 0.5) * 8 + sin(d * 0.05 - t * 0.16 + side) * 2;
    if (shutK < 1) w = w * shutK - (hash(floor(d / 24), 7, f.n) < 0.5 - shutK * 0.5 ? 40 : 0); // it closes from its sides, and in pieces
    if (a > w) continue;
    let col;
    if (a > w - 3) col = SEA.edge;
    else if (a > w - 9) col = hash(floor((d - ph) / 9), side, 3) < 0.5 ? SEA.foam : SEA.rim;
    else {
      const s = d - ph + a * a * 0.024, u = mod(s, 96), row = floor(s / 96);
      if (u < 6 && hash(floor((v + 60) / 9), row, 4) < 0.78) col = SEA.crest;
      else if (u < 15) col = SEA.near;
      else if (u < 21) col = SEA.after;
      else {
        const lane = floor((v + 60) / 9), gap = 110 + hash(lane, 5) * 100, q = mod(d - ph * 1.5 + hash(lane, 6) * 300, gap);
        col = q < 9 ? SEA.head : q < 33 ? SEA.tail : a > w - 18 ? SEA.deep : lane & 1 ? SEA.a : SEA.b;
      }
    }
    dotAt(c.x[i], c.y[i], col);
  }
  end(ctx);
}
/** The water about somebody who is being carried: a bow wave, the foam over their boots, and drops thrown back. back: what is behind them. */
function wake(ctx, q, t, seed, back) {
  const face = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }, [ux, uy] = q.way ?? face[q.face] ?? [1, 0], x = q.x, y = q.y + (q.swim ? 2 : 20) - (q.lift ?? 0) - (q.floatY ?? 0) * 0.5;
  for (let i = 9; i >= 0; i--) for (const s of [-1, 1]) {
    const out = 7 + i * 4.6, bx = x + ux * (30 - i * 8) - uy * s * out, by = y + (uy * (30 - i * 8) + ux * s * out) * 0.72 - sin(min(1, i / 4) * PI) * 7 + (hash(i, t >> 1, seed) - 0.5) * 5;
    if ((by < y - 1) !== back) continue;
    blob(ctx, bx, by, i < 2 ? 3 : i < 6 ? 2 : 1, i < 7 ? FOAM : SPRAY);
  }
  if (!back && !q.swim) for (let i = -3; i <= 3; i++) blob(ctx, x + i * 7 + (hash(i, t >> 1, seed + 1) - 0.5) * 4, y + 5 + abs(i) * -1 + (hash(i, t >> 2, seed + 2) - 0.5) * 3, abs(i) < 2 ? 2 : 1, FOAM);
  for (let i = 0; i < 9; i++) { // thrown up at the bow, falling back past you
    const T = 15, u = mod(t + i * 5, T), k = floor((t + i * 5) / T), a = (hash(i, k, seed) - 0.5) * 2.2, v = 1.6 + hash(i, k, seed + 3) * 2.4, dx = x + ux * 24 - ux * u * v * 1.9 - uy * a * u * 2.6, dy = y + (uy * 24 - uy * u * v * 1.9 + ux * a * u * 2.6) * 0.72 - u * (3.4 + hash(i, k, 9) * 2.2) + u * u * 0.3;
    if ((dy + u * (3.4 + hash(i, k, 9) * 2.2) - u * u * 0.3 < y - 1) !== back) continue;
    bk(ctx, dx, dy + P, u < 10 ? 6 : 3, u < 10 ? 6 : 3, '#2f74d8'); bk(ctx, dx, dy, u < 10 ? 6 : 3, 3, '#e8f6ff');
  }
}
/** The way in, at either end: foam going round. */
function mouth(ctx, x, y, t, seed) {
  for (let i = 0; i < 12; i++) { const a = i * PI / 6 + t * 0.13, u = cos(a), v = sin(a), k = (abs(u) ** 3 + abs(v) ** 3) ** (-1 / 3), r = 25 + (i % 3) * 5; if (i % 4 === 3) continue; blob(ctx, x + u * k * r, y + v * k * r * 0.72, i % 3 === 0 ? 2 : 1, i % 2 ? SPRAY : FOAM); }
}
function tear(ctx, f) { // the slit it comes out of: white inside, ragged, wider every moment
  const u = f.t / 8, ux = cos(f.a), uy = sin(f.a), L = 16 + u * 74, y = f.y + 18;
  for (const [grow, col] of [[9, '#16337c'], [5, '#3f9cf0'], [0, '#ffffff']]) for (let d = -8; d <= L; d += P) {
    const s = clamp((d + 8) / (L + 8), 0, 1), w = (sin(s * PI) * (4 + u * 17) + grow) * (0.72 + hash(floor(d / 9), grow ? 1 : 2, f.n) * 0.5);
    if (w < 2) continue;
    for (let o = -w; o <= w; o += P) bk(ctx, f.x + ux * d - uy * o, y + uy * d * 0.86 + ux * o * 0.86, 6, 6, col);
  }
  for (let i = 0; i < 14; i++) { const a = f.a + (hash(i, 1, f.n) - 0.5) * 2.6, v = 3 + hash(i, 2, f.n) * 6, t = f.t; bk(ctx, f.x + ux * 30 + cos(a) * v * t, y + uy * 26 + sin(a) * v * t * 0.7 - t * 5 + t * t * 0.4, i % 3 ? 6 : 9, i % 3 ? 6 : 9, i % 2 ? '#8cc4ff' : '#ffffff'); }
}
/** A splash: a crown of water going up and out, and coming down in drops. */
function wash(ctx, f) {
  const t = f.t, u = t / f.life, big = f.big ? 1.6 : 1, y = f.y + 18;
  for (let i = 0; i < 18; i++) { const a = i * 0.349 + hash(i, 6, f.n) * 0.35, r = (10 + ease(min(1, u * 1.4)) * 44) * big * (0.75 + hash(i, 1, f.n) * 0.45); if (u < 0.75 && hash(i, 5, f.n) > u) blob(ctx, f.x + cos(a) * r, y + sin(a) * r * 0.55, 1 + round(hash(i, 7, f.n) * (u < 0.35 ? 2.2 : 0.8)), FOAM); }
  for (let i = 0; i < 18 * big; i++) { const a = hash(i, 2, f.n) * 6.283, v = (1 + hash(i, 3, f.n) * 2.4) * big, up = (4 + hash(i, 4, f.n) * 4) * sqrt(big), dy = -up * t + 0.42 * t * t; if (dy > 8) continue; const s = i % 4 ? 6 : 9; bk(ctx, f.x + cos(a) * v * t, y + sin(a) * v * t * 0.55 + dy + P, s, s, '#2f74d8'); bk(ctx, f.x + cos(a) * v * t, y + sin(a) * v * t * 0.55 + dy, s, s - P, i % 3 ? '#a8d4ff' : '#ffffff'); }
}
const riders = (f, state) => { const out = []; if (f.s === 'ride') { const p = state.players[f.who], q = f.pts.at(-1), o = f.pts.at(-2); if (p && o) out.push([p, [q[0] - o[0], q[1] - o[1]]]); } for (const [id, r] of Object.entries(f.riders ?? {})) { const p = state.players[id]; if (p) { let i = 1; while (i < f.pts.length - 1 && f.pts[i][2] < r.d) i++; out.push([p, [(f.pts[i][0] - f.pts[i - 1][0]) * r.dir, (f.pts[i][1] - f.pts[i - 1][1]) * r.dir]]); } } return out; };
const afloat = (ctx, f, state, back) => { for (const [p, [dx, dy]] of riders(f, state)) { const n = hypot(dx, dy) || 1; wake(ctx, { x: p.x, y: p.y, lift: p.lift, floatY: p.floatY, swim: f.on === 'Fathom', way: [dx / n, dy / n] }, f.t, f.n, back); } };

export const GROUND = {
  riptide(ctx, f, state) {
    if (f.s === 'tear') return tear(ctx, f);
    stream(ctx, f);
    if (f.s === 'open' && f.life - f.t > 20 && f.pts.length > 2) { const a = f.pts[0], b = f.pts.at(-1); mouth(ctx, a[0], a[1], f.t, 1); mouth(ctx, b[0], b[1], f.t, 2); }
    afloat(ctx, f, state, true);
  },
};
export const AIR = {
  riptide(ctx, f, state) { afloat(ctx, f, state, false); },
  wash(ctx, f) { wash(ctx, f); },
};
/** Draws one of them. False if it is none of ours. */
export function drawNew(ctx, f, layer, state, cx, cy, clock, me) {
  const how = (layer === 'ground' ? GROUND : AIR)[f.kind];
  if (!how) return !!(GROUND[f.kind] || AIR[f.kind]);
  X0 = cx; Y0 = cy + (f.lift ?? 0);
  how(ctx, f, state, clock, me);
  return true;
}
