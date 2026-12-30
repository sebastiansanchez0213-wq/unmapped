// How the Shokking looks (sim/shokking.js): the shok (shokart.js), much bigger, squashed and stretched by what it
// is doing, with its blood marks, its ring and the bait stake that calls it.

import { VIEW_W, VIEW_H } from '../sim/space.js';
import * as K from '../sim/shokking.js';
import { rgb } from './g.js';
import { shokFrame, swing, slither } from './shokart.js';
import { picture, part, poly, lump, bar, line, dot, rect, tone, hash } from './dots.js';

const SW = 560, SH = 252; // a shok's 240 by 108 made bigger: even stood on end it fits the 640 of the screen
const FOOT = 33; // how far below its spot its feet are drawn
const clamp = v => Math.max(0, Math.min(1, v));

const block = (g, x, y, w, h) => g.fill(Math.round(x / 4) * 4, Math.round(y / 4) * 4, w, h);
const snap = v => Math.round(v / 4) * 4;
const TAU = Math.PI * 2;

/** A picture laid with its middle at screen spot (x, y), on the dot grid. */
const lay = (g, c, x, y) => { g.ctx.imageSmoothingEnabled = false; g.ctx.drawImage(c, snap(x - c.width * 2), snap(y - c.height * 2), c.width * 4, c.height * 4); };

/** The flat shadow under something: rows of dots, uneven at both ends. */
const shadow = (g, x, y, half, rows, alpha) => {
  g.color(24, 0, 6, alpha);
  for (let j = 0; j < rows; j++) {
    const t = (j + 0.5) / rows, w = half * (0.55 + 0.45 * Math.sin(t * Math.PI));
    const l = snap(x - w - hash(j, 3, 61) * 16 + 4), r = snap(x + w + hash(j, 5, 62) * 16 - 4);
    g.fill(l, snap(y) + j * 4, r - l, 4);
    g.fill(l - 12, snap(y) + j * 4, 4, 4); if (j % 2) g.fill(r + 4, snap(y) + j * 4, 4, 4);
  }
};

/** A crack from one spot to another: a jagged run of dots with its dark under it. */
const crack = (g, x0, y0, x1, y1, seed, colour) => {
  const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(len / 14)), nx = -(y1 - y0) / len, ny = (x1 - x0) / len, pts = [];
  for (let i = 0; i <= n; i++) { const k = i === 0 || i === n ? 0 : (i % 2 ? 5 : -5) * (0.5 + hash(i, seed, 63)); pts.push([x0 + (x1 - x0) * i / n + nx * k, y0 + (y1 - y0) * i / n + ny * k]); }
  for (const [ox, oy, col] of [[0, 4, [40, 0, 8, 220]], [0, 0, colour]]) {
    g.color(...col);
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], m = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 4)), thick = i === 1 || i === pts.length - 1 ? 4 : 8;
      for (let s = 0; s <= m; s++) g.fill(snap(ax + (bx - ax) * s / m) + ox, snap(ay + (by - ay) * s / m) + oy, thick, thick > 4 && s % 2 ? 4 : thick);
    }
  }
};

/** Where it will strike: the ground split open in a broken rim round (rx, ry), with cracks running in and drops thrown up. */
const warnRim = (rx, ry, hot) => picture(`shokking rim ${rx} ${ry} ${hot}`, Math.ceil(rx / 2) + 10, Math.ceil(ry / 2) + 10, () => {
  const a = rx / 4, b = ry / 4, cx = Math.ceil(rx / 4) + 5, cy = Math.ceil(ry / 4) + 5, n = Math.max(7, Math.round((a + b) / 6)) | 1, lit = hot ? '#fff2b0' : '#ffc050', deep = hot ? '#ffb040' : '#d8702c';
  const at = (t, k) => [cx + Math.cos(t) * a * k, cy + Math.sin(t) * b * k];
  for (const [down, col] of [[1, '#300408'], [0, null]]) {
    for (let i = 0; i < n; i++) {
      const t0 = TAU * (i + hash(i, n, 64) * 0.25) / n, span = TAU / n * (0.55 + hash(i, n, 65) * 0.3);
      let was = at(t0, 1);
      for (let s = 1; s <= 4; s++) { const p = at(t0 + span * s / 4, s === 4 ? 1 : 1 + (s % 2 ? 0.05 : -0.06) * hash(i, s, 66) * 2); line(was[0], was[1] + down, p[0], p[1] + down, col ?? (s % 2 ? lit : deep), 2); was = p; }
      const m = t0 + span * (0.2 + hash(i, 1, 67) * 0.6), [px, py] = at(m, 1), [qx, qy] = at(m + 0.09, 0.82 - hash(i, 2, 67) * 0.14), [ex, ey] = at(m - 0.02, 0.66 - hash(i, 3, 67) * 0.12);
      line(px, py + down, qx, qy + down, col ?? deep); if (i % 2 === 0) line(qx, qy + down, ex, ey + down, col ?? deep);
      const [dx, dy] = at(t0 + span + TAU / n * 0.18, 1.02); rect(Math.round(dx), Math.round(dy) - 2 + down, 1, 2, col ?? lit);
    }
  }
});

/** A lump of torn, humped flesh, about rx by ry dots on top and `high` dots of side showing. */
const humped = (rx, ry, high, seed, top, side, cx, cy) => {
  const n = 17, edge = k => Array.from({ length: n }, (_, i) => { const t = TAU * i / n, j = k * (0.93 + hash(i, seed, 68) * 0.15); return [cx + Math.cos(t) * rx * j, cy + Math.sin(t) * ry * j]; });
  const rim = edge(1);
  poly([...rim.filter(p => p[1] >= cy - 1).map(([x, y]) => [x, y + high + hash(x, seed, 69) * 3 - 1]), [cx - rx, cy], [cx - rx * 0.6, cy - ry * 0.4], [cx + rx * 0.6, cy - ry * 0.4], [cx + rx, cy]], side, (x, y, c) => ((x + Math.floor(hash(x >> 2, seed, 70) * 5)) % 6 === 0 ? tone(c, -0.36) : c), { rag: 0.2 });
  poly(rim, top, (x, y, c) => { const v = Math.floor(y + Math.sin(x * 0.34 + seed) * 2.4 + 400) % 7; return v === 0 ? tone(c, -0.22) : v === 1 ? tone(c, 0.12) : hash(x >> 1, y >> 1, 71) > 0.94 ? tone(c, -0.16) : c; }, { rag: 0.16 });
};

/** The island in the blood tide: a shelf of torn flesh with a bright broken edge (stay on it). */
const island = (r, v, hot) => picture(`shokking isle ${r} ${v} ${hot}`, Math.ceil(r / 2) + 12, Math.ceil(r / 2.8) + 14, () => {
  const rx = r / 4, ry = rx / 1.4, cx = Math.ceil(r / 4) + 6, cy = Math.ceil(ry) + 4;
  humped(rx + 1, ry + 0.6, 5, v * 7 + 3, '#c4665c', '#661420', cx, cy);
  for (let i = 0; i < 3; i++) { const t = i * 2.3 + v, x = cx + Math.cos(t) * rx * 0.45, y = cy + Math.sin(t) * ry * 0.4; lump(x, y, rx * (0.24 - i * 0.04), ry * (0.2 - i * 0.03), '#e09484', null, { rag: 0, n: 2.2, k: 0.18, ph: i + v, edge: '#8c3438' }); }
  for (let i = 0; i < 9; i++) { const t0 = TAU * (i + v * 0.3) / 9, t1 = t0 + 0.4 + hash(i, v, 72) * 0.16; line(cx + Math.cos(t0) * rx * 0.9, cy + Math.sin(t0) * ry * 0.88, cx + Math.cos(t1) * rx * 0.9, cy + Math.sin(t1) * ry * 0.88, hot ? '#fff6c0' : '#ffd070'); }
});

/** The ground heaving over it: torn slabs shoved up round a split, `s` of 6 steps swollen. */
const mound = (r, s) => picture(`shokking mound ${r} ${s}`, Math.ceil(r / 2) + 10, Math.ceil(r * 0.3 + s * 3) + 14, () => {
  const rx = r / 4, ry = rx * 0.55, cx = Math.ceil(r / 4) + 5, h = Math.ceil(r * 0.3 + s * 3) + 14, cy = h - ry - 3, up = 3 + s * 1.3;
  humped(rx, ry, 1, 5, '#8c3438', '#480c14', cx, cy);
  const slabs = [[-1.85, 0.5, 0.9], [-0.55, 0.62, 0.75], [-2.9, 0.66, 0.65], [0.45, 0.56, 0.95], [2.45, 0.6, 0.8], [1.45, 0.5, 0.6]]; // the far ones first
  slabs.forEach(([t, far, tall], i) => {
    const px = cx + Math.cos(t) * rx * far, py = cy + Math.sin(t) * ry * far, w = rx * (0.3 + (i % 3) * 0.05), tipx = cx + Math.cos(t + 0.1) * rx * 0.16, tipy = cy + Math.sin(t) * ry * 0.16 - up * tall * 1.5;
    const a = [px - w, py + ry * 0.1], b = [px - w * 0.4, py + ry * 0.34], c = [px + w * 0.8, py + ry * 0.22], e = [px + w, py - ry * 0.08];
    poly([a, b, c, e, [tipx + w * 0.45, tipy + 2], [tipx, tipy - 1], [tipx - w * 0.3, tipy + 3]], ['#b4585a', '#a0444a', '#c06c64'][i % 3], (x, y, col) => ((x * 2 - y + 400) % 9 === 0 ? tone(col, -0.22) : y > py ? tone(col, -0.2) : col), { rag: 0.2, edge: '#340610' });
    line(tipx, tipy, tipx - w * 0.3, tipy + 3, '#e8a090');
  });
  const ty = cy - up * 0.7;
  const w = rx * (0.14 + s * 0.04), g = ry * (0.05 + s * 0.022); // the split, ragged, raw at its lips
  poly([[cx - w, ty + 1], [cx - w * 0.45, ty - g], [cx - w * 0.2, ty - g * 0.2], [cx + w * 0.15, ty - g * 1.4], [cx + w * 0.4, ty - g * 0.3], [cx + w, ty - 2], [cx + w * 0.45, ty + g * 0.5], [cx + w * 0.55, ty + g * 1.5], [cx + w * 0.05, ty + g * 0.5], [cx - w * 0.35, ty + g * 1.2], [cx - w * 0.4, ty + g * 0.3]], '#2a0410', null, { rag: 0.3, edge: '#e8786c', light: 0, shade: 0 });
});

const chunk = v => picture(`shokking chunk ${v}`, 7, 6, () => poly([[[1, 4], [2, 1], [4, 2], [6, 3], [3, 5]], [[1, 2], [5, 1], [4, 3], [5, 5], [2, 4]], [[2, 1], [6, 4], [3, 4], [1, 5]]][v], '#8c2830', null, { rag: 0, edge: '#300408' }));

/** The brood: an egg in its skin, a little shok, or one swelling to burst. `s` is its half width in dots. */
const egg = s => picture(`shokking egg ${s}`, s * 2 + 5, s * 2 + 5, () => {
  const cx = s + 2.5, b = s * 2 + 4;
  for (const [a, l] of [[-1, 2], [0.2, 1], [1, 2]]) line(cx, b - 2, cx + a * (s + l), b - 1, '#5c0c1c');
  lump(cx, b - s - 1, s * 0.86, s, '#a8283c', (x, y, c) => (Math.floor(x + Math.sin(y * 0.9) * 1.4 + 400) % 4 === 0 ? tone(c, -0.3) : c), { rag: 0, n: 2.1, k: 0.07, ph: 2, edge: '#2c0410' });
  lump(cx + 0.6, b - s - 0.4, s * 0.34, s * 0.4, '#e8987c', null, { rag: 0, n: 2.2, k: 0.1, ph: 1, edge: '#7c1c2c' });
  dot(Math.round(cx - s * 0.45), Math.round(b - s * 1.55), '#ffc0b0');
});
const grub = f => picture(`shokking grub ${f}`, 17, 13, () => {
  const k = f ? 1 : 0, seg = (x, y, r, c) => lump(x, y, r, r * 0.94, c, (u, v, q) => (v > y + r * 0.4 ? '#d88478' : q), { rag: 0, n: 2.3, k: 0.04, edge: '#2c0410' });
  for (const [x, y] of [[13, 6 - k], [10, 4 + k], [7, 4]]) poly([[x - 1, y], [x + 2, y - 4], [x + 2, y]], '#ecdcc0', null, { rag: 0, edge: '#4a2418' });
  seg(14, 8 - k * 2, 1.8, '#8c1428'); seg(11.5, 8 - k, 2.8, '#b01c34'); seg(8.5, 8 + k * 0.5, 3.4, '#c4243c'); seg(5.5, 7.5, 3.6, '#d03040');
  // its jaws: two hooks of bone gaping at the front
  bar([[4, 6, 1.3], [1.5, 4.5 - k, 0.8], [0.8, 7 - k, 0.4]], '#f4e4c8', null, { rag: 0, edge: '#4a2418' });
  bar([[4, 9.5, 1.3], [1.5, 11 + k * 0.5, 0.8], [0.8, 9 + k, 0.4]], '#f4e4c8', null, { rag: 0, edge: '#4a2418' });
  rect(3, 7, 2, 2, '#2a0410');
});
const swollen = (s, hot) => picture(`shokking swollen ${s} ${hot}`, s * 2 + 8, s * 2 + 6, () => {
  const cx = s + 4, b = s * 2 + 5, cy = b - s * 0.88 - 1;
  for (const [t, l] of [[-2.6, 3], [-1.9, 3], [-1.1, 2], [-0.4, 3]]) { const x = cx + Math.cos(t) * s * 0.9, y = cy + Math.sin(t) * s * 0.8; poly([[x - 1.2, y + 1], [x + Math.cos(t) * l, y + Math.sin(t) * l], [x + 1.2, y + 1]], '#ecdcc0', null, { rag: 0, edge: '#4a2418' }); }
  lump(cx, cy, s, s * 0.88, hot ? '#f87c5c' : '#c42c40', (x, y, c) => (Math.floor(x * 0.8 + Math.sin(y * 0.6) * 2 + 400) % 4 === 0 ? tone(c, -0.3) : y > cy + s * 0.35 ? tone('#d88478', hot ? 0.3 : 0) : c), { rag: 0, n: 2.2, k: 0.09, ph: 4, edge: '#2c0410' });
  const h = hot ? '#fff4b0' : '#ffb060';
  line(cx - s * 0.1, cy - s * 0.8, cx + s * 0.15, cy - s * 0.2, h); line(cx + s * 0.15, cy - s * 0.2, cx - s * 0.2, cy + s * 0.2, h); line(cx + s * 0.15, cy - s * 0.2, cx + s * 0.6, cy + s * 0.1, h); if (hot) line(cx - s * 0.2, cy + s * 0.2, cx, cy + s * 0.65, h);
});
/** One that has gone off: torn skin lying open, drops out as far as it reaches. */
const burst = () => picture('shokking burst', 46, 36, () => {
  const cx = 23, cy = 18, rx = 20, ry = 14, E = { rag: 0, edge: '#3c020c' };
  for (let i = 0; i < 11; i++) { const t = TAU * (i + hash(i, 2, 73) * 0.5) / 11, k = 0.62 + hash(i, 4, 73) * 0.4, x = cx + Math.cos(t) * rx * k, y = cy + Math.sin(t) * ry * k; bar([[cx + Math.cos(t) * rx * 0.3, cy + Math.sin(t) * ry * 0.3, 0.4], [x, y, 1 + (i % 3) * 0.6]], '#d01c2c', null, E); lump(cx + Math.cos(t + 0.25) * rx * 0.98, cy + Math.sin(t + 0.25) * ry * 0.98, 1.3, 1.1, '#e83038', null, { ...E, k: 0, n: 2 }); }
  lump(cx, cy, 10, 6.4, '#ff6c54', null, { ...E, n: 2, k: 0.24, ph: 2 }); lump(cx + 1, cy, 4.6, 3, '#ffd0a0', null, { ...E, n: 2, k: 0.2, ph: 5 });
  for (const [x, y, u] of [[13, 13, 1], [29, 12, -1], [27, 24, 1], [15, 23, -1]]) poly([[x - 3, y], [x + u, y - 3], [x + 3, y + 1], [x, y + 2]], '#8c1028', null, E);
});

/** The bait stake: a leaning fork of bone lashed with sinew, a lump of meat swinging from a hook. */
const bait = f => picture(`shokking stake ${f}`, 18, 23, () => {
  const E = { rag: 0, edge: '#3c2014' };
  for (const [x, y] of [[3, 21], [12, 21]]) lump(x + 1, y, 2.6, 1.6, '#6c2028', null, { rag: 0, n: 2, k: 0.2, edge: '#2c040c' });
  bar([[8, 21, 2], [7, 13, 1.5], [6, 8, 1.4]], '#d8c498', (x, y, c) => (y % 5 === 0 ? tone(c, -0.24) : c), E);
  bar([[6, 9, 1.3], [3, 5, 1], [3, 1, 0.5]], '#e4d4ac', null, E); bar([[6, 9, 1.3], [10, 6, 1.1], [13, 6, 0.8], [14, 3, 0.4]], '#e4d4ac', null, E);
  for (const y of [11, 13]) line(5, y, 9, y - 1, '#8c2c30');
  const s = f ? 1 : -1; line(12, 7, 12 + s, 11, '#b87878'); lump(12 + s, 14, 3, 3.4, '#c0283c', (x, y, c) => ((x + y * 2) % 6 === 0 ? '#f0b0a0' : c), { rag: 0, n: 2.2, k: 0.16, ph: 2 + f, edge: '#3c040c' });
  rect(12 + s, 17, 1, 2, '#d01c2c'); dot(12 + s, 20, '#d01c2c');
});

/** The shok curled up nose to tail: a rolled body, plate behind plate, spines out all round, turned to step `q` of 24. */
const rolled = q => picture(`shokking wheel ${q}`, 64, 64, () => {
  const c = 32, R = K.WHEEL_R / 4, spin = q / 24 * TAU, frac = v => v - Math.floor(v), N = 11;
  // the plates are not all one length: where each begins, round from the head
  const cuts = [0, 0.11, 0.21, 0.3, 0.38, 0.47, 0.55, 0.64, 0.72, 0.8, 0.9, 1];
  const local = (x, y) => frac((Math.atan2(y - c, x - c) - spin) / TAU), plate = a => { let i = 0; while (i < N - 1 && a >= cuts[i + 1]) i++; return [i, (a - cuts[i]) / (cuts[i + 1] - cuts[i])]; };
  const edge = a => { const [i, t] = plate(a); return R * (0.89 + 0.15 * t ** 0.7 * (i % 3 === 1 ? 0.75 : 1) - (t > 0.9 ? 0.04 : 0)); };
  for (let i = 0; i < N; i++) { // a spine at the high end of each plate
    const t = cuts[i] * TAU + spin + (cuts[i + 1] - cuts[i]) * TAU * 0.6, len = [8, 5, 9, 4, 7, 6, 9, 5, 8, 4, 6][i], at = (r, o) => [c + Math.cos(t + o) * r, c + Math.sin(t + o) * r];
    poly([at(R - 3, -0.11), at(R + len * 0.62, 0), at(R + len, 0.17), at(R - 2, 0.09)], '#ecdcc0', null, { rag: 0, edge: '#3c0810' });
  }
  part((x, y) => Math.hypot(x - c, y - c) <= edge(local(x, y)), [c - R - 4, c - R - 4, c + R + 4, c + R + 4], '#c41e34', (x, y, col) => {
    const px = x + 0.5, py = y + 0.5, a = local(px, py), d = Math.hypot(px - c, py - c) / R, lit = (c - px) + (c - py) > R * 0.6 ? 0.14 : (px - c) + (py - c) > R * 0.6 ? -0.24 : 0;
    const inner = 0.64 - a * 0.26; // the outer coil narrows from the head round to the tail, which lies inside
    if (d > inner) {
      const [, t] = plate(a), deep = (d - inner) / (1.02 - inner);
      if (d - inner < 0.07) return '#3c020c';
      if (deep < 0.3) return tone(Math.floor(a * 30) % 2 ? '#d88478' : '#b86064', lit);
      const u = t - (deep - 0.6) * (deep - 0.6) * 0.9; // the seams bow, as round a fat body
      return tone(u < 0.1 ? '#4a0410' : u < 0.24 ? '#ec5460' : u > 0.8 ? '#8c0e26' : col, lit);
    }
    if (d > inner - 0.07) return '#3c020c';
    const u = frac(a * 7 + d * 1.9); // the tail, coiling in to a point
    if (d < inner * 0.55 && d > inner * 0.55 - 0.08) return '#3c020c';
    return tone(u < 0.12 ? '#4a0410' : u < 0.3 ? '#c83848' : d < inner * 0.55 ? '#7c0e22' : '#a81a32', lit - (inner - d) * 0.25);
  }, { rag: 0 });
  const t = spin + 0.2, mx = c + Math.cos(t) * R * 0.6, my = c + Math.sin(t) * R * 0.6; // its head, going round, jaws shut on its tail
  lump(mx, my, 6.6, 6.6, '#d02c3c', null, { rag: 0, n: 2.1, k: 0.1, ph: spin, edge: '#2c0008' });
  for (const s of [-1, 1]) { const at = (r, o) => [mx + Math.cos(spin + o) * r, my + Math.sin(spin + o) * r]; bar([[...at(4, s * 0.9 - 1.2), 2], [...at(8, s * 0.45 - 1.2), 1.3], [...at(9, -1.2 + s * 0.05), 0.4]], '#f4e8d0', null, { rag: 0, edge: '#3c0810' }); }
});

/** The curled shok at (x, y), turning as fast as it goes. */
function wheel(g, k, x, y, clock) {
  const R = K.WHEEL_R, q = ((Math.floor(clock * 0.34 / TAU * 24) % 24) + 24) % 24;
  shadow(g, x, y + 36, R * 0.9, 9, 90);
  for (let t = 1; t <= 4; t++) for (let i = -2; i <= 2; i++) { // what it flings out behind
    const bx = x - k.vx * (t * 4 + 7 + (i & 1) * 2), by = y - 30 - k.vy * (t * 4 + 7) + i * 24 + ((t * 7 + i * 5) % 9);
    g.color(206, 22, 32, 230 - t * 40); block(g, bx, by, 16 - t * 2, 8); block(g, bx + 4, by - 4, 8 - t, 4);
  }
  const c = rolled(k.vx < 0 ? 23 - q : q);
  g.ctx.imageSmoothingEnabled = false; g.ctx.drawImage(c, snap(x - 128), snap(y - 30 - 128), 256, 256);
}

/** Its tongue, wet: thick at the root, tapering, a groove down it, and the tip curled. */
function tongueOut(g, x0, y0, a, len, clock) {
  const c = Math.cos(a), s = Math.sin(a), side = c < 0 ? -1 : 1, pts = [];
  for (let d = 60; d < len; d += 6) { const t = (d - 60) / Math.max(1, len - 60), wob = Math.sin(d * 0.028 - clock * 0.3) * 5 * Math.sin(t * Math.PI); pts.push([x0 + c * d - s * wob, y0 + s * d + c * wob, 20 - 10 * t ** 0.7, d]); }
  if (!pts.length) return;
  let [px, py] = [x0 + c * len, y0 + s * len], h = a;
  for (let i = 0; i < 13; i++) { h += side * (0.2 + i * 0.04); px += Math.cos(h) * 6; py += Math.sin(h) * 6; pts.push([px, py, 10 - i * 0.55, len + i * 6]); }
  const disc = (x, y, r) => { const w = snap(r * 2), X = snap(x - r), Y = snap(y - r); if (w < 12) g.fill(X, Y, Math.max(4, w), Math.max(4, w)); else { g.fill(X + 4, Y, w - 8, w); g.fill(X, Y + 4, w, w - 8); } };
  g.color(30, 0, 8, 90); for (const [x, y, r] of pts) disc(x + 4, y + 16, r);
  g.color(76, 0, 26); for (const [x, y, r] of pts) disc(x, y, r + 4);
  g.color(196, 44, 96); for (const [x, y, r] of pts) disc(x, y, r);
  g.color(232, 98, 134); for (const [x, y, r] of pts) disc(x - r * 0.24, y - r * 0.34, r * 0.6);
  g.color(128, 14, 60); for (const [x, y, r, d] of pts) if (r > 6 && d % 48 < 36) g.fill(snap(x), snap(y), 4, 4);
  g.color(255, 188, 200); for (const [x, y, r, d] of pts) if (d % 54 < 18 && r > 5) g.fill(snap(x - r * 0.4), snap(y - r * 0.6), 8, 4);
  g.color(246, 140, 164); for (const [x, y, r, d] of pts) if (d % 30 === 0 && r > 8) g.fill(snap(x + r * 0.45), snap(y + r * 0.3), 4, 4);
}

/** The ground marks and the stake: under everyone. */
export function paintKingGround(g, ws, camX, camY, clock, players = []) {
  if (ws.stake) {
    const x = ws.stake[0] - camX, y = ws.stake[1] - camY;
    if (x > -80 && x < VIEW_W + 80 && y > -80 && y < VIEW_H + 120) {
      shadow(g, x, y + 4, 26, 3, 120);
      lay(g, bait(Math.floor(clock / 20) % 2), x, y - 34);
      if (!ws.king) g.label(ws.meat >= 1 ? 'BAIT STAKE  (E)' : 'BAIT STAKE', x, y - 96, 1, rgb(255, 200, 190));
    }
  }
  const k = ws.king;
  if (!k) return;
  const sx = k.x - camX, sy = k.y - camY, blink = Math.floor(clock / 5) % 2;
  if (k.state === 'roll' && k.t - (k.from ?? 0) <= K.AIM) { // where the wheel is about to go: white once it is fixed
    const age = k.t - (k.from ?? 0), fixed = age > K.LOCK, c = Math.cos(k.a ?? 0), s = Math.sin(k.a ?? 0);
    for (let d = 110, i = 0; d < 900; d += 72, i++) {
      const on = fixed || Math.floor((d - clock * 4) / 72) % 2;
      for (const side of [-1, 1]) {
        const off = side * K.WHEEL_R * 0.8, at = l => [sx + c * l - s * off, sy + s * l + c * off];
        crack(g, ...at(d), ...at(d + 46), i * 2 + side + 3, fixed ? [255, 255, 255, 230] : [255, 190, 80, on ? 230 : 110]);
      }
      if (i % 2 === 1) for (const side of [-1, 1]) crack(g, sx + c * d, sy + s * d, sx + c * (d - 40) - s * side * 46, sy + s * (d - 40) + c * side * 46, i, [255, 80, 80, 220]);
    }
  }
  for (const [yx, yy, age] of k.young ?? []) { // the brood
    const x = yx - camX, y = yy - camY;
    if (age < 0) continue;
    if (age >= K.YOUNG_END) { lay(g, burst(), x, y); continue; }
    const swelling = age >= K.YOUNG_SWELL, hatched = age >= K.YOUNG_HATCH, hop = swelling || !hatched ? 0 : snap(Math.abs(Math.sin(clock * 0.3 + yx)) * 10);
    if (swelling) lay(g, warnRim(K.YOUNG_POP, K.YOUNG_POP * 0.7, blink), x, y);
    const s = swelling ? Math.min(11, 6 + Math.floor((age - K.YOUNG_SWELL) / 7)) : hatched ? 6 : Math.max(3, Math.min(6, Math.round((10 + age / 3) / 4)));
    shadow(g, x, y + 2, s * 4, 3, 130);
    const c = swelling ? swollen(s, blink) : hatched ? grub(Math.floor((clock + yx) / 8) % 2) : egg(s);
    lay(g, c, x, y + 10 - c.height * 2 - hop);
  }
  if (k.state === 'tongue' && k.lick) {
    const q = k.lick, c = Math.cos(q.a), s = Math.sin(q.a), live = q.t >= K.LICK_WARN, p = q.who === null ? null : players.find(o => o.id === q.who);
    const len = p ? Math.hypot(p.x - k.x, p.y - k.y) : K.LICK_LEN * (live ? clamp((q.t - K.LICK_WARN) / 6) : 1), a = p ? Math.atan2(p.y - k.y, p.x - k.x) : q.a;
    if (live) tongueOut(g, sx, sy, a, len, clock);
    else for (let d = 60, i = 0; d < len - 20; d += 62, i++) for (const side of [-1, 1]) { // the ground splits along both sides of where it will lash
      const off = side * K.LICK_HALF, at = l => [sx + c * l - s * off, sy + s * l + c * off];
      crack(g, ...at(d + (side > 0 ? 8 : 0)), ...at(d + 40 + (side > 0 ? 8 : 0)), i * 3 + side + 4, [255, 220, 120, 120 + blink * 120]);
    }
    if (p) g.label('RUN AWAY!', p.x - camX, p.y - camY - 90, 2, rgb(255, 150, 180));
  }
  if (k.state === 'islands' && k.isles) {
    const at = k.tide ?? 0, flood = at >= K.ISLE_WARN, rise = clamp(at / K.ISLE_WARN);
    g.color(160, 6, 24, flood ? 200 : Math.round(90 * rise)); g.fill(0, 0, VIEW_W, VIEW_H);
    for (let i = 0; i < 40; i++) { // the current
      const x = (i * 263 + clock * 3) % VIEW_W, y = (i * 149 + Math.sin(clock * 0.05 + i) * 30 + VIEW_H) % VIEW_H;
      g.color(255, 90, 90, flood ? 200 : 90); block(g, x, y, 20, 4); block(g, x + 16, y + 4, 16, 4); block(g, x - 12, y + 4, 8, 4);
    }
    const r = K.isleR(k.hits);
    k.isles.forEach(([ix, iy], i) => lay(g, island(r, i % 3, blink), ix - camX, iy - camY + 8));
  }
  if (k.state === 'burrow') {
    const run = K.tunnelTime(k.hits), swell = clamp((k.t - run) / K.SWELL), step = Math.round(swell * 6), r = 60 + step * 15;
    if (swell > 0) lay(g, warnRim(K.BURST_R, Math.round(K.BURST_R / 1.4), blink), sx, sy);
    const c = mound(r, step);
    lay(g, c, sx + (swell > 0 ? (blink ? 4 : 0) : 0), sy + 8 + r * 0.55 + 12 - c.height * 2);
    for (let i = 0; i < 9; i++) { const a = i * 0.7 + Math.floor(clock / 6), d = r * (0.7 + (i % 3) * 0.2); lay(g, chunk((i + Math.floor(clock / 8)) % 3), sx + Math.cos(a) * d, sy + Math.sin(a) * d * 0.55 - (clock + i * 7) % 16); }
  }
}

/**
 * What its body is doing: how wide and tall it is drawn (`sx`, `sy`), how far it leans (`tilt`) and how far it is jerked
 * from its spot (`dx`, `dy`). All taken from its state, so it is the same for everyone.
 */
function body(k, clock) {
  const b = { sx: 1, sy: 1, tilt: 0, dx: 0, dy: 0 };
  const squash = n => { b.sy *= 1 - n; b.sx *= 1 + n * 0.7; };
  const tremble = n => { b.dx += clock % 4 < 2 ? n : -n; };
  const breathe = (rate, n) => squash(Math.sin(clock * rate) * n);
  if (k.state === 'rise') {
    tremble(10 * (1 - k.t / K.RISE) + 2);
    squash(-0.1 * Math.sin(clamp((k.t / K.RISE - 0.6) / 0.4) * Math.PI)); // a roar as it clears the blood
  } else if (k.state === 'roll') { // drawing itself in, to spring
    squash(0.34 * clamp((k.t - (k.from ?? 0)) / K.AIM)); tremble(6);
  } else if (k.state === 'brood') {
    if (k.t < 90) { squash(Math.sin(k.t * 0.45) * 0.16); tremble(6); } else breathe(0.08, 0.04);
  } else if (k.state === 'tongue') {
    const q = k.lick;
    if (q && q.t < K.LICK_WARN) { squash(0.22 * q.t / K.LICK_WARN); tremble(5); } else { squash(-0.14); tremble(2); }
  } else if (k.state === 'islands') {
    if ((k.tide ?? 0) < K.ISLE_WARN) { squash(0.3 * (k.tide ?? 0) / K.ISLE_WARN); tremble(7); } else { squash(-0.2); b.dy -= 24; }
  } else if (k.state === 'aim') { // (only the Puppet Master's memory of it still springs)
    squash(0.25); tremble(6);
  } else if (k.state === 'leap') {
    squash(-0.14);
  } else if (k.state === 'stranded') {
    squash(0.13);
    if (k.mood === 0) breathe(0.07, 0.05);
    else if (k.mood === 1) { squash(-0.12 * clamp((k.t % 170 - 100) / 40)); tremble(12); } // swells before it lashes
    else { b.tilt = Math.sin(clock * 0.45) * 0.17; b.dy -= Math.abs(Math.sin(clock * 0.45)) * 50; squash(Math.sin(clock * 0.9) * 0.12); }
    if (k.cut > 0) { tremble(4); squash(0.03 * (clock % 6 < 3 ? 1 : 0)); }
  } else if (k.state === 'death') {
    const p = clamp(k.t / K.DEATH);
    squash(0.68 * p * p);
    b.tilt = Math.sin(k.t * 0.2) * 0.18 * (1 - p);
    tremble(10 * (1 - p));
  }
  if (k.thud > 0) { const p = k.thud / K.THUD; squash(0.34 * p * Math.cos((1 - p) * 9)); }
  if (k.pain > 0) { const p = k.pain / K.PAIN; b.tilt += Math.sin(k.pain * 0.9) * 0.14 * p; b.dy -= 60 * Math.sin(p * Math.PI); }
  return b;
}

/** How its own body moves under that: the arch of its back, its jaws, and the wriggle running down it. */
function limbs(k, clock) {
  if (k.state === 'rise') return { gape: 0.3 + 0.7 * clamp((k.t / K.RISE - 0.6) * 4), phase: clock / 34, wave: 1 };
  if (k.state === 'roll') return { gape: 0.7, phase: clock / 40, wave: 0.4 };
  if (k.state === 'brood') return { gape: k.t < 90 ? 0.6 + Math.sin(k.t * 0.45) * 0.4 : 0.35, phase: clock / 50, wave: 0.6 };
  if (k.state === 'tongue') return { gape: 1, phase: clock / 60, wave: 0.3 };
  if (k.state === 'islands') return { gape: 0.8, phase: clock / 30, wave: 0.9 };
  if (k.state === 'aim' || k.state === 'leap') return { gape: 0.8, wave: 0.7 };
  if (k.state === 'death') { const p = clamp(k.t / K.DEATH); return { gape: 1 - p, phase: clock / 24, wave: 1 - p }; }
  if (k.mood === 2) return { gape: 1, phase: clock / 16, wave: 1 };
  if (k.mood === 1) return { gape: 0.65, phase: clock / 26, wave: 0.75 };
  return { gape: 0.3 + Math.sin(clock * 0.07) * 0.15, phase: clock / 90, wave: 0.25 }; // lying there, panting
}

/** Gobbets thrown out round (x, y): `p` runs from 0 to 1. */
function spatter(g, x, y, p, n, reach, colour) {
  g.color(...colour, Math.round(255 * (1 - p * p)));
  for (let i = 0; i < n; i++) {
    const a = Math.PI * 2 * i / n + i % 3 * 0.2, far = reach * (0.35 + 0.65 * Math.sin(p * Math.PI / 2)) * (1 - i % 4 * 0.09);
    const size = 24 - i % 3 * 6;
    const X = snap(x + Math.cos(a) * far - size / 2), Y = snap(y + Math.sin(a) * far * 0.45 - Math.sin(p * Math.PI) * (40 + i % 5 * 18)), w = snap(size);
    g.fill(X + 4, Y, w - 8, w); g.fill(X, Y + 4, w - 4, w - 8); g.fill(X + w - 4, Y + 8, 4, w - 12); // a torn lump, not a tile
    if (i % 2) g.fill(snap(X - Math.cos(a) * 16), snap(Y + 8), 8, 4);
  }
}

/** Its crown: three great horns and a brow plate of old gold, grown out of its head and swept back. */
const crown = () => picture('shokking crown', 24, 18, () => {
  const E = { rag: 0, edge: '#3c1808' }, ringed = (x, y, c) => ((x + y * 2) % 6 === 0 ? tone(c, -0.3) : c);
  bar([[14, 13, 2.6], [18, 10, 1.8], [22.5, 9, 0.5]], '#a06c20', ringed, E);
  bar([[5, 13, 2.8], [2.5, 8, 2], [3, 4, 1.2], [5.5, 2, 0.4]], '#c08c2c', ringed, E);
  bar([[11, 13, 3.4], [11.5, 7, 2.5], [14, 3, 1.5], [18.5, 1.5, 0.4]], '#d8a438', ringed, E);
  poly([[1, 15], [3, 11], [7, 13], [10, 10], [13, 13], [17, 11], [21, 15], [19, 17], [14, 15], [10, 17], [6, 15], [3, 17]], '#b88028', (x, y, c) => (x % 5 === 0 ? tone(c, -0.3) : c), E);
  for (const [x, y] of [[5, 2], [18, 1], [22, 9]]) dot(x, y, '#fff0c0');
  for (const [x, y] of [[6, 14], [10, 13], [15, 14]]) { rect(x, y, 2, 1, '#f4d478'); dot(x, y + 1, '#8c1c2c'); }
});

let faced = Math.PI; // the way it last turned to
/** The creature itself, over the ground and the walkers behind it. */
export function paintKing(g, ws, camX, camY, clock, viewer) {
  const k = ws.king;
  if (!k) return;
  const x = k.x - camX, y = k.y - camY, ctx = g.ctx;
  const under = k.state === 'burrow'; // only the ground moves
  if (under) return;
  if (k.state === 'roll' && k.t - (k.from ?? 0) > K.AIM) return wheel(g, k, x, y, clock);
  const up = k.state === 'rise' ? clamp(k.t / K.RISE) : 1;
  const sunk = k.state === 'death' ? clamp((k.t / K.DEATH - 0.5) * 2) : 0; // it slides back under at the very end
  const move = limbs(k, clock), image = shokFrame({ gape: move.gape });
  const b = body(k, clock);
  if (up >= 1) { // its weight on the ground
    shadow(g, x, y + FOOT - 40, SW * 0.28 * b.sx, 13, Math.round(96 * (1 - sunk)));
  }
  if (k.state === 'rise') for (let i = 0; i < 3; i++) spatter(g, x, y + FOOT - 20, (k.t / 34 + i / 3) % 1, 18, SW * 0.5, [204, 16, 28]);
  { // the body
    const shown = Math.max(0.02, up * (1 - sunk));
    // it points the way it lunges, and stays lying that way until the next lunge: it does not swivel after you
    if (k.state === 'rise') faced = Math.PI;
    else if (k.state === 'tongue' && k.lick) faced = k.lick.a;
    else if (k.state === 'aim' || k.state === 'leap') faced = Math.atan2(k.ty - k.fy, k.tx - k.fx);
    const lie = swing('shokking', faced), middle = SH / 2 - FOOT;
    // see-through while you are behind it
    const hidden = viewer && Math.hypot(viewer.x - k.x, viewer.y - (k.y - middle)) < SW * 0.34;
    const flash = k.pain > 0 && k.pain % 8 < 4;
    ctx.save();
    ctx.globalAlpha = (hidden ? 0.62 : 1) * (flash ? 0.55 : 1) * (1 - sunk * 0.6);
    ctx.imageSmoothingEnabled = false;
    ctx.translate(x + b.dx, y - middle + b.dy); // (its middle: it turns about this)
    ctx.rotate(lie.angle + b.tilt);
    const grown = 0.35 + 0.65 * shown; // it swells up out of the blood, and shrinks back under (turned any way)
    ctx.scale((lie.mirror ? -b.sx : b.sx) * grown, b.sy * grown);
    ctx.globalAlpha *= Math.min(1, shown * 1.4);
    slither(ctx, image, SW, SH, { clock, wave: move.wave ?? 0, rate: move.wave > 0.8 ? 0.17 : 0.1, bend: k.state === 'stranded' || k.state === 'death' ? 0 : lie.bend });
    // its crown, on its head, so there is no mistaking which shok this is; it rides the body
    if (up > 0.9 && sunk === 0) {
      const cx = -138, cy = -SH * 0.22 + (k.state === 'death' ? clamp(k.t / 60) ** 2 * 200 : 0); // and falls off at the end
      ctx.drawImage(crown(), cx - 44, cy - 50, 88, 68);
    }
    ctx.restore();
    if (flash) spatter(g, x, y - SH * 0.3, 1 - k.pain / K.PAIN, 14, SW * 0.34, [240, 30, 44]);
  }
  if (k.thud > 0) spatter(g, x, y + FOOT - 16, 1 - k.thud / K.THUD, 26, SW * 0.56, [150, 100, 84]);
  if (k.state === 'death') for (let i = 0; i < 2; i++) spatter(g, x, y + FOOT - 20, (k.t / 46 + i / 2) % 1, 16, SW * 0.52, [190, 14, 26]);
  if (k.state === 'stranded') {
    const words = k.mood === 2 ? 'LOOK OUT!' : k.cut > 0 ? 'CUTTING...' : 'HOLD E';
    g.label(words, x, y + 62, 2, k.mood === 2 ? rgb(255, 120, 100) : '#fff');
    g.color(20, 6, 8, 220); block(g, x - 80, y + 78, 160, 12);
    g.color(255, 224, 130); block(g, x - 76, y + 80, Math.max(0, 152 * k.cut / K.CUT), 8);
  }
}

export function hudKing(g, ws, viewer) {
  const k = ws.king;
  if (!k) return;
  const left = VIEW_W / 2 - 200;
  g.color(24, 4, 8, 220); g.fill(left, 30, 400, 34);
  g.color(180, 30, 50); g.fill(left, 30, 400, 3);
  g.label('THE SHOKKING', left + 100, 40, 2, rgb(255, 210, 200));
  for (let i = 0; i < K.HITS; i++) {
    g.color(...(i >= k.hits ? [230, 40, 55] : [70, 40, 44]));
    g.fill(left + 216 + i * 44, 40, 38, 16);
  }
  if (!viewer || k.state === 'death') return;
  const dx = k.x - viewer.x, dy = k.y - viewer.y;
  if (Math.abs(dx) < VIEW_W / 2 && Math.abs(dy) < VIEW_H / 2) return;
  const a = Math.atan2(dy, dx);
  g.color(255, 120, 100);
  for (let i = 0; i < 4; i++) g.fill(Math.round(VIEW_W / 2 + Math.cos(a) * (200 + i * 14)) - 5, Math.round(VIEW_H / 2 + Math.sin(a) * (200 + i * 14)) - 5, 10, 10);
}
