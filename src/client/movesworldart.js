// The powers of Lodestone, Mossvale and Derma (the rules are in sim/movesnew.js), with the tools of movesnewart.js:
//   Lodestone  MAGNET BURST (a horseshoe magnet, and all the scrap in the ground) and SHARD STORM (the blades of a broken dish)
//   Mossvale   SPORE BLOOM (a puffball that breathes out) and ROOT SNARE (roots that close like a hand)
//   Derma      BURROW (the ground itself, moving: it has the colours of whatever planet you are on)

import { GROUND, AIR, X0, Y0, hash, ease, sn, bk, begin, dotAt, end, u32, cells } from './movesnewart.js';
import { spr, hoop } from './movesnewart2.js';
import { MAGNET_MOVE, SNARE } from '../sim/movesnew.js';

const P = 3, { sin, cos, min, max, abs, floor, round, ceil, hypot, atan2, PI, sqrt, sign } = Math;
const TURN = 2.39996; // (from one to the next of a handful of things, so they never line up)
const D = v => round(v / P), unit = v => max(0, min(1, v)), mix = (a, b, u) => a + (b - a) * u;
const ink = (list, a) => list.map(c => u32(c, a)), rnd = (f, i, k = 0) => hash(f.n, i, k);
const DARK = [0, 40, 70, 100].map(a => u32('#140a1c', a));

// ---- tools ----
const M = new Uint32Array(70 * 70);
/** A shape, a dot at a time: of(i, j) gives the colour there, or 0. Empty dots that touch it get the edge. */
function figure(x, y, r, of, edge) {
  const cx = D(x) - r - 1, cy = D(y) - r - 1, n = 2 * r + 3;
  M.fill(0, n * n, n * n + n); // (the row below the last: nothing of the shape before)
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) M[j * n + i] = i && j && i < n - 1 && j < n - 1 ? of(i - r - 1, j - r - 1) : 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, c = M[k] || (edge && (M[k - 1] || M[k + 1] || M[k - n] || M[k + n]) ? edge : 0);
    if (c) dotAt(cx + i, cy + j, c);
  }
}
/** A small picture set down by its middle, turned by whole quarters. */
function lay(ctx, c, x, y, turn = 0) {
  const X = sn(x) - X0, Y = sn(y) - Y0, w = floor(c.width / 6) * P, h = floor(c.height / 6) * P;
  if (!(turn & 3)) return ctx.drawImage(c, X - w, Y - h);
  ctx.save(); ctx.translate(X, Y); ctx.rotate((turn & 3) * PI / 2); ctx.drawImage(c, -w, -h); ctx.restore();
}
/** What it throws on the ground. */
function shade(x, y, w, h, dark = 2) {
  const cx = D(x), cy = D(y);
  for (let j = -h; j <= h; j++) for (let i = -w; i <= w; i++) if ((i / (w + 0.5)) ** 2 + (j / (h + 0.5)) ** 2 < 1) dotAt(cx + i, cy + j, DARK[dark]);
}
/** The ground splits: crooked lines out from (x, y), deep near the middle, with a lit lip on the near side. */
function cracks(x, y, seed, n, far, u, dark, lip) {
  const line = [];
  for (let k = 0; k < n; k++) {
    const a0 = (k + hash(seed, k, 1) * 0.8) / n * 2 * PI, long = far / P * (0.5 + hash(seed, k, 2) * 0.5), fork = 0.35 + hash(seed, k, 4) * 0.3;
    let px = x / P, py = y / P, fx = 0, fy = 0;
    for (let s = 0; s < long * u; s++) {
      const a = a0 + (hash(seed + k, s >> 2, 3) - 0.5) * 1.7;
      px += cos(a); py += sin(a) * 0.62;
      line.push([round(px), round(py), s < long * 0.45 ? 1 : 0]);
      if (s > long * fork && s < long * (fork + 0.3)) { // and a smaller one off it
        if (!fx) { fx = px; fy = py; }
        fx += cos(a0 + 0.9); fy += sin(a0 + 0.9) * 0.62;
        line.push([round(fx), round(fy), 0]);
      }
    }
  }
  for (const [i, j, w] of line) dotAt(i, j + 1 + w, lip);
  for (const [i, j, w] of line) { dotAt(i, j, dark); if (w) dotAt(i, j + 1, dark); }
}
const CHUNK = ['..OOOO.../.OLLLMOO./OLLLMMMSO/OLLMMMSSO/OMMMMSSSO/.OOMSSOO./...OOO...', '...OO../..OLMO./.OLLMSO/.OLMMSO/OLLMSSO/OMMSSSO/.OOOOO.', '.OOOOOOO../OLLLLLMMOO/OMMMMMMSSO/.OSSSSSSSO/..OOOOOOO.', '.OOO./OLMSO/OMSO./.OO..', 'OO./OMO/.OO'];
/** A broken piece of the ground: 0 is the biggest, 4 a crumb. */
const bit = (k, [L, N, S, O]) => spr(`bit${k}${N}`, CHUNK[k], { O, L, M: N, S });
/** Pieces of the ground thrown up: out, over and down, and there they lie a moment. */
function clods(ctx, f, t, n, cols, { x = f.x, y = f.y + 22, far = 90, high = 70, size = 3, k = 0, lie = 10, side = 0 } = {}) {
  for (let i = 0; i < n; i++) {
    const a = (i + rnd(f, i, k)) / n * 2 * PI, air = 13 + rnd(f, i, k + 1) * 15, u = min(1, t / air);
    if (t > air + lie && rnd(f, i, k + 5) < (t - air - lie) / 12 || side && (sin(a) >= 0 ? 1 : -1) !== side || side > 0 && abs(cos(a)) < 0.4) continue;
    const from = min(17, far * 0.22), d = from + (far * (0.3 + rnd(f, i, k + 2) * 0.7) - from) * (1 - (1 - u) ** 1.6), h = high * (0.35 + rnd(f, i, k + 3) * 0.65) * 4 * u * (1 - u);
    lay(ctx, bit(min(4, 3 - size + floor(rnd(f, i, k + 4) * 3)), cols), x + cos(a) * d, y + sin(a) * d * 0.6 - h, u < 1 ? floor(t / 3) + i : 0);
  }
}

// ================================================================= MAGNET BURST
const RED = ink(['#ffb8a0', '#f0604e', '#cc3640', '#92203c']), TIP = ink(['#ffffff', '#e2eaf6', '#b0bcd6', '#7a86a8']);
const REDSIDE = u32('#64163a'), TIPSIDE = u32('#4c5478'), NIGHT = u32('#22122e');
/** A horseshoe magnet with its poles down. (x, y) is the middle of its arch. */
function horseshoe(x, y, tilt, tall) {
  const c = cos(tilt), s = sin(tilt);
  const face = (i, j) => {
    const u = i * c + j * s, v = (j * c - i * s) / tall, r = v < 0 ? hypot(u, v) : abs(u), d = (r - 11.5) / 4.6;
    if (v > 17 || abs(d) > 1) return 0;
    if (v > 9 && v < 10.2) return REDSIDE; // (where the red stops)
    const lit = (v < 0 ? (-0.6 * u - 0.8 * v) / (r || 1) : -0.7 * sign(u)) * d;
    return (v > 9 ? TIP : RED)[lit > 0.5 ? 0 : lit > 0 ? 1 : lit > -0.5 ? 2 : 3];
  };
  figure(x, y, 21, (i, j) => face(i, j) || (face(i - 1, j - 1) || face(i - 2, j - 2) ? (j > 11 * tall ? TIPSIDE : REDSIDE) : 0), NIGHT);
}
const METALS = [{ O: '#23243c', L: '#f6faff', M: '#b6c2da', S: '#7684a8' }, { O: '#34182a', L: '#f4b080', M: '#c0704a', S: '#80423c' }, { O: '#3a2418', L: '#ffeeb0', M: '#dcac4a', S: '#986c2e' }];
const SCRAP = [ // a bolt, a square nut, a bent plate, a cog, a nail, a spring, a lump
  '.OOOOO./OLMMMSO/OMMMSSO/.OOOOO./..OMO../..OSO../..OMO../..OSO../...O...',
  '.OOOOO./OLLMMSO/OLOOOSO/OMO.OSO/OMOOOSO/OMSSSSO/.OOOOO.',
  '.OOOOOOO../OLLLMMMMO./OLOMMMMOSO/OMMMMMMMSO/OMOMMMSOSO/.OMSSSSSSO/..OOOOOOO.',
  '...OOO.../.OOLMMOO./.OLMMMMO./OLMOOOMSO/OMMO.OMSO/OMMOOOSSO/.OMMMSSO./.OOMSSOO./...OOO...',
  'OOOOO/OLMSO/OOMOO/.OMO./.OMO./.OSO./.OSO./..O..',
  '.OOOO./OLMMSO/.OOOSO/.OMMO./OLOOO./OMMMSO/.OOOSO/OMMSO./.OOO..',
  '...OO.../..OLMO../.OLLMSO./OLLMMSO./OLMMSSSO/.OMSSSO./..OOOO..',
];
const piece = i => { const k = i % 7, m = [0, 0, 1, 0, 2, 0, 1, 0, 1, 0][(i * 3) % 10]; return spr(`scrap${k}${m}`, SCRAP[k], METALS[m]); };
const PIECES = 19, HUNG = 60;
/** Where the magnet is: it drops in, hums, draws itself up and comes down. */
function hangs({ x, y, t }) {
  const top = MAGNET_MOVE.pull;
  if (t < 9) { const u = 1 - t / 9; return [x, y - HUNG - u * u * 200, u * 0.5, 1]; }
  if (t < top - 8) return [x + (t > 15 && t >> 1 & 1 ? P : 0), y - HUNG + (t < 13 ? -P : 0), 0, 1];
  if (t < top - 3) return [x, y - HUNG - ease((t - top + 8) / 5) * 30, 0, 1.06];
  if (t < top) { const u = (t - top + 4) / 4; return [x, y - HUNG - 30 + u * u * 64, 0, 1.06]; }
  return [x, y - 24 + (t < top + 3 ? 9 : 0), 0, t < top + 3 ? 0.84 : 1];
}
/** One bit of scrap: [x, y, how far on its way, where it lay]. */
function scrap(f, i) {
  const a = i * TURN + f.n, far = 105 + rnd(f, i, 1) * 165, u = unit((f.t - rnd(f, i, 2) * 10) / (16 + far / 15)), e = u * u * (1.6 - 0.6 * u);
  const gx = f.x + cos(a) * far, gy = f.y + 22 + sin(a) * far * 0.62, side = i % 3 ? (i % 2 ? 34 : -34) : 0;
  return [mix(gx, f.x + side + (rnd(f, i, 3) - 0.5) * 34, e), mix(gy, hangs(f)[1] + 52 + (rnd(f, i, 4) - 0.4) * 30, e), u, gx, gy];
}
GROUND.magnet = (ctx, f) => {
  const t = f.t, top = MAGNET_MOVE.pull;
  if (t < top) {
    begin();
    if (t > 5) for (let i = 0; i < 22; i++) { // everything is drawn in
      const a = (i + rnd(f, i, 12) * 0.7) / 22 * 2 * PI, u = ((t * 1.3 + rnd(f, i, 13) * 34) % 34) / 34, r = 262 * (1 - u) + 44;
      for (let k = 0; k < 7; k++) { const X = D(f.x + cos(a) * (r + k * 5)), Y = D(f.y + 22 + sin(a) * (r + k * 5) * 0.62); dotAt(X, Y, u32(k < 2 ? '#ffffff' : i & 1 ? '#ff8a78' : '#9cc4ff', 220 - k * 27)); }
    }
    const near = unit(1 - (f.y - HUNG - hangs(f)[1]) / 200);
    shade(f.x, f.y + 26, round(8 + near * 8), 4, 2);
    for (let i = 0; i < PIECES; i++) { // each leaves a scratch
      const [x, y, u, gx, gy] = scrap(f, i), n = hypot(x - gx, y - gy) / P;
      if (u <= 0) continue;
      for (let s = max(0, n * 0.35); s < n && u < 0.8; s++) if (hash(i, floor(s), 6) > 0.3) { const X = D(mix(gx, x, s / n)), Y = D(mix(gy, y, s / n)) + 2; dotAt(X, Y, DARK[3]); dotAt(X, Y + 1, u32('#ffffff', 50)); }
    }
    return end(ctx);
  }
  const u = (t - top) / (f.life - top);
  begin();
  cracks(f.x, f.y + 27, f.n, 9, 130, min(1, (t - top + 2) / 5), u32('#1c1028', u > 0.75 ? 90 : 190), u32('#ffffff', u > 0.75 ? 30 : 70));
  shade(f.x, f.y + 27, 18, 5, 3);
  end(ctx);
  hoop(ctx, f.x, f.y + 24, 26 + ease(min(1, u * 1.5)) * 125, ['#ffffff', '#d4e2f6', '#96aed4'], f.n, { w: 15, h: 9, gap: 0.04 + u * 1.1 });
};
AIR.magnet = (ctx, f) => {
  const t = f.t, top = MAGNET_MOVE.pull, [x, y, tilt, tall] = hangs(f), since = t - top, fading = f.life - t < 9 && t % 4 < 2;
  begin();
  if (since >= 0 && since < 4) figure(f.x, f.y + 18, 30, (i, j) => { const r = hypot(i, j / 0.62), ray = 12 + since * 2 + 15 * abs(cos(atan2(j / 0.62, i) * 3.5 + f.n)) ** 7; return r > ray ? 0 : r > ray * 0.62 ? u32('#ffd86a') : u32('#fffbe6'); }, u32('#e8804a'));
  if (!fading) horseshoe(x, y, tilt, tall);
  end(ctx);
  for (let i = 0; i < PIECES; i++) {
    if (since < 0) {
      const [px, py, u] = scrap(f, i);
      if (u > 0) lay(ctx, piece(i), px, py, u < 1 ? floor(t / 3) + i : i);
      continue;
    }
    if (f.life - t < 12 && (t + i) % 4 < 2) continue;
    const a = i * TURN * 1.7 + f.n, air = 11 + rnd(f, i, 5) * 10, u = min(1, since / air), d = (38 + rnd(f, i, 6) * 95) * (1 - (1 - u) ** 1.7), h = (24 + rnd(f, i, 7) * 70) * 4 * u * (1 - u);
    lay(ctx, piece(i), f.x + cos(a) * d, f.y + 24 + sin(a) * d * 0.62 - h, u < 1 ? floor(t / 2) + i : i);
  }
  if (since >= 0 && since < 11) for (let i = 0; i < 16; i++) { // sparks
    const a = i * TURN + f.n, d = 24 + since * (5 + rnd(f, i, 8) * 6), c = cos(a), s = sin(a) * 0.7;
    for (let k = 0; k < 3; k++) if (since + k < 11) bk(ctx, f.x + c * (d - k * 6), f.y + 10 + s * (d - k * 6) - since * 2, 3, 3, ['#ffffff', '#ffe27a', '#f08a3c'][k]);
  }
};

// ================================================================= SHARD STORM
const STEEL = ink(['#ffffff', '#d2e4f8', '#8fb0da', '#546c9e', '#36406e']), SEA = u32('#1a1c3a');
/** A long splinter with two faces to it. Each face lights up as it turns to the light. */
function blade(x, y, a, l, w) {
  const c = cos(a), s = sin(a), lit = 0.6 * s - 0.8 * c; // (how squarely the one face looks at the light; the other looks away as much)
  const tone = b => STEEL[b > 0.72 ? 0 : b > 0.25 ? 1 : b > -0.25 ? 2 : b > -0.72 ? 3 : 4];
  figure(x, y, ceil(l) + 1, (i, j) => {
    const p = i * c + j * s, q = j * c - i * s, half = p > -l * 0.25 ? w * (1 - (p + l * 0.25) / (l * 1.25)) : w * (1 + (p + l * 0.25) / (l * 0.55));
    return p > l || p < -l * 0.8 || abs(q) > max(0.5, half) ? 0 : abs(q) < 0.5 && p > -l * 0.5 ? STEEL[lit * lit > 0.5 ? 0 : 1] : tone(q > 0 ? lit : -lit);
  }, SEA);
  if (abs(lit) > 0.93 && l > 6) for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) dotAt(D(x - c * 4) + i, D(y - s * 4) + j, STEEL[0]); // a glint
}
const SPIN = 0.1, FLAT = 0.6;
/** One side of the ring: far (behind you) or near. */
function halfRing(f, near) {
  const t = f.t, on = ease(min(1, t / 18)), left = f.life - t, off = left < 20 ? (1 - left / 20) ** 2 : 0;
  for (let i = 0; i < 12; i++) {
    const big = !(i & 1), a = i / 12 * 2 * PI + t * SPIN, r = ((big ? 94 : 78) + sin(t * 0.07 + i * 2.1) * 5) * on + off * 110;
    if (sin(a) >= 0 !== near || (off && (t + i) % 4 < 2 && left < 12)) continue;
    const high = 12 * on + sin(t * 0.09 + i * 1.9) * 5, at = b => [f.x + cos(b) * r, f.y + 8 + sin(b) * r * FLAT - high];
    for (let k = big ? 20 : 11; k > 2; k--) { // the air it has cut
      if (hash(i, k + (t >> 1), 3) < k * 0.022) continue;
      const [x, y] = at(a - k * 0.032), c = u32(k < 8 ? '#ffffff' : '#a8d2fa', round((big ? 230 : 170) * (1 - k / 21)));
      dotAt(D(x), D(y), c); if (big && k < 12) dotAt(D(x), D(y) + 1, c);
    }
    const [x, y] = at(a);
    blade(x, y, atan2(cos(a) * FLAT, -sin(a)) - 0.2, (big ? 9 : 4.6) * (0.4 + on * 0.6), big ? 2.9 : 1.7);
  }
}
GROUND.ironstorm = (ctx, f) => {
  const on = ease(min(1, f.t / 18));
  begin();
  for (let i = 0; i < 12; i += 2) { const a = i / 12 * 2 * PI + f.t * SPIN; shade(f.x + cos(a) * 94 * on, f.y + 30 + sin(a) * 94 * FLAT * on, 5, 1, 2); }
  halfRing(f, false);
  end(ctx);
};
AIR.ironstorm = (ctx, f) => { begin(); halfRing(f, true); end(ctx); };

// ================================================================= SPORE BLOOM
const POD = ink(['#fbe8f8', '#dcb0e2', '#a87cc2', '#704e96']), PODEDGE = u32('#34204c'), SPOT = ink(['#fff8d8', '#ecd8a8']), MOUTH = u32('#2a1638');
const SPOTS = [[-0.5, -0.12, 0.17], [0.2, -0.3, 0.13], [0.56, 0.08, 0.16], [-0.08, 0.3, 0.17], [-0.62, 0.45, 0.11], [0.34, 0.6, 0.12]];
/** It lands, swells, and breathes out once every thirty ticks (that is when it bites); at the end it dries up. */
function puffball(f) {
  const t = f.t, ph = (t % 30) / 30, left = f.life - t, dry = left < 28 ? 0.3 + 0.7 * left / 28 : 1, born = t < 10 ? 0.3 + 0.7 * ease(t / 10) : 1;
  const s = ph < 0.16 ? 1.16 - ph / 0.16 * 0.34 : 0.82 + ease((ph - 0.16) / 0.84) * 0.34, sx = (1.94 - s) * born * (0.6 + dry * 0.4), sy = s * born * dry, open = ph < 0.4 || dry < 1;
  figure(f.x, f.y + 23 - 8 * sy * P, 15, (i, j) => {
    const u = i / (10.5 * sx), v = j / (9 * sy), q = u * u + v * v, m = (u / 0.4) ** 2 + ((v + 0.84) / 0.22) ** 2;
    if (open && m < 1) return MOUTH;
    if (q > 1 || v > 0.84) return 0;
    if (m < 2.3) return POD[0];
    const lit = -u * 0.55 - v * 0.6 + sqrt(1 - q) * 0.55;
    if (SPOTS.some(([a, b, r]) => hypot(u - a, v - b) < r)) return SPOT[lit > 0.2 ? 0 : 1];
    return POD[lit > 0.74 ? 0 : lit > 0.3 ? 1 : lit > -0.2 ? 2 : 3];
  }, PODEDGE);
}
const HAZE = [u32('#fbffd0', 205), u32('#e0f090', 185), u32('#b4d468', 170), u32('#7eaa54', 160)], MOTE = [u32('#ffffe8'), u32('#eaffa0', 130)];
function puff(x, y, R, seed, gone, tones = HAZE) {
  const cx = D(x), cy = D(y), n = ceil(R) + 2;
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
    const d = hypot(i, j * 1.25) / R, lump = 0.78 + 0.34 * hash(floor(atan2(j * 1.25, i) * 1.5 + 9), seed, 4);
    if (d > lump || hash(i, j, seed) < (d > lump - 0.2 ? 0.3 : 0) + gone * 1.1) continue;
    const lit = -(j * 1.25 + i * 0.5) / R;
    dotAt(cx + i, cy + j, tones[lit > 0.4 ? 0 : lit > -0.1 ? 1 : lit > -0.55 ? 2 : 3]);
  }
}
const MOSS = ink(['#c6de7c', '#88b65c', '#568a54']), MOSSEDGE = u32('#274a40');
const CAP = '..OOO../.OLMMO./OLWMMSO/OMMMWSO/.OOCOO./..OCO../..OOO..', CAPS = [{ O: '#34204c', L: '#f6d8f6', M: '#cf9cdc', S: '#9468b4', W: '#fff8d8', C: '#f0e6c8' }, { O: '#1e3a44', L: '#d8fff0', M: '#7cd2bc', S: '#4494a0', W: '#ffffff', C: '#eef0d0' }];
/** A cushion of moss, r dots across its half. */
function cushion(x, y, r, seed) {
  if (r >= 1) figure(x, y, ceil(r) + 1, (i, j) => {
    const u = i / (r + 0.3), dome = abs(u) < 1 ? sqrt(1 - u * u) : 0;
    if (!dome || j < -r * 0.78 * dome * (0.8 + hash(i >> 1, seed, 1) * 0.4) || j > r * 0.34 * dome) return 0;
    const lit = -u * 0.5 - j / r * 0.8 - 0.08 + (hash(i, j, seed) - 0.5) * 0.55;
    return MOSS[lit > 0.42 ? 0 : lit > -0.02 ? 1 : 2];
  }, MOSSEDGE);
}
/** The puffball, sitting in its moss. */
function pod(f) { const g = min(1, f.t / 12, (f.life - f.t) / 12); puffball(f); for (const [i, j, r] of [[-27, 27, 4.6], [25, 28, 5.2], [-4, 33, 4]]) cushion(f.x + i, f.y + j, r * g, i); }
GROUND.spores = (ctx, f, state) => {
  const list = [];
  for (let i = 0; i < 26; i++) { // more comes up all round, and small caps in between
    const a = i * TURN + f.n, r = 44 + sqrt((i + 0.5) / 26) * 84, up = min((f.t - 3 - r * 0.26) / 9, (f.life - f.t - 5) / 14);
    if (up > 0) list.push([f.x + cos(a) * r, f.y + 25 + sin(a) * r * 0.62, min(1, up), i]);
  }
  list.sort((p, q) => p[1] - q[1]);
  begin(); for (const [x, y, up, i] of list) if (i % 3 !== 2) cushion(x, y, (2.6 + rnd(f, i, 20) * 3.6) * ease(up), i); end(ctx);
  for (const [x, y, up, i] of list) if (i % 3 === 2) { const c = spr(`bloomcap${i & 1}`, CAP, CAPS[i & 1]), h = up === 1 ? 21 : up > 0.5 ? 15 : 9; ctx.drawImage(c, 0, 0, 21, h, sn(x) - X0 - 9, sn(y) - Y0 - h + P, 21, h); }
  if (f.y < (state.players[f.who]?.y ?? f.y + 1)) { begin(); pod(f); end(ctx); } // (it stands further off than you)
};
AIR.spores = (ctx, f, state) => {
  const t = f.t, left = f.life - t, list = [];
  begin();
  if (f.y >= (state.players[f.who]?.y ?? f.y + 1)) pod(f);
  for (let b = 0; b * 30 < f.life - 50; b++) for (let k = 0; k < 6; k++) {
    const id = b * 6 + k, age = t - 3 - b * 30 - k, a = id * TURN + f.n;
    if (age <= 0 || age > 84) continue;
    const u = ease(min(1, age / 54)), d = (26 + rnd(f, id, 1) * 92) * u;
    list.push([f.x + cos(a) * d, f.y + 12 + sin(a) * d * 0.6 - (1 - u) * 42 - sin(age * 0.05 + id) * 7, 2.5 + rnd(f, id, 2) * 2.5 + u * 5, id + 40, max(0, (age - 48) / 36, 1 - left / 20)]);
  }
  for (const q of list.sort((p, q) => p[1] - q[1])) puff(...q);
  if (t > 12) for (let i = 0; i < 30; i++) { // and the lights in it, going up
    const lap = 46 + rnd(f, i, 7) * 44, age = (t + rnd(f, i, 8) * lap) % lap, R = min(128, 40 + t * 2) * sqrt(rnd(f, i, 9)), a = rnd(f, i, 10) * 2 * PI;
    if (age > lap * 0.85 && t % 4 < 2 || rnd(f, i, 11) > left / 24) continue;
    const x = D(f.x + cos(a) * R + sin(age * 0.11 + i) * 8), y = D(f.y + 18 + sin(a) * R * 0.6 - age * 0.9);
    for (const [i2, j2] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) dotAt(x + i2, y + j2, MOTE[1]);
    dotAt(x, y, MOTE[0]);
  }
  end(ctx);
};

// ================================================================= ROOT SNARE
const BARK = ink(['#d6ae84', '#9c7050', '#6a493c', '#463030']), GREEN = ink(['#cce07c', '#8cb252']), SHOOT = ink(['#eef6a4', '#b4d264', '#76a048', '#4c7440']), BARKEDGE = u32('#241519'), SOIL = ['#b48e64', '#82614a', '#583e34', '#2a1a20'];
/** Dots along a line [[x, y, half its width, heading, how far along 0..1], ...] as a round stem, dark edge first. Moss sits on it here and there. */
function stem(pts, seed) {
  for (const [x, y, w] of pts) { const r = w + 1; for (let j = -ceil(r); j <= r; j++) for (let i = -ceil(r); i <= r; i++) if (i * i + j * j <= r * r + 0.3) dotAt(round(x) + i, round(y) + j, BARKEDGE); }
  pts.forEach(([x, y, w, a, u], n) => {
    const nx = -sin(a), ny = cos(a), face = -0.6 * nx - 0.8 * ny, mossy = u < 0.72 && hash(n >> 4, seed, 9) < 0.36;
    for (let o = -w; o <= w; o += 0.5) {
      const lit = face * o / max(0.6, w), k = (lit > 0.42 ? 0 : lit > -0.15 ? 1 : 2) + (n % 11 < 2 && lit < 0.42 ? 1 : 0);
      dotAt(round(x + nx * o), round(y + ny * o), u > 0.84 ? SHOOT[k] : mossy && lit > 0 ? GREEN[lit > 0.42 ? 0 : 1] : BARK[k]);
    }
  });
}
/** A root out of the ground at (x, y) that bends over like a finger, with smaller ones off it. lean: 1 to the right, -1 to the left; up: how much is out. */
function finger(x, y, lean, long, thick, bend, up, seed) {
  const pts = [], forks = [0.34, 0.6].map((u, k) => [round(long * u * 2) / 2, (seed + k) & 1 ? 1 : -1]), twigs = [];
  let a = -PI / 2 - lean * 0.6, px = x / P, py = y / P;
  for (let s = 0; s <= long * up; s += 0.5) {
    const u = s / long, fork = forks.find(q => q[0] === s);
    pts.push([px, py, thick * (1 - u) ** 0.8 + 0.25 + max(0, 1.3 - s * 0.4), a, u]);
    if (fork) twigs.push([px, py, a + fork[1] * 0.95, fork[1], u]);
    a += lean * bend * (0.2 + u * 1.7) / long / 2 + (hash(seed, s >> 1, 2) - 0.5) * 0.15;
    px += cos(a) / 2; py += sin(a) / 2;
  }
  for (let [qx, qy, b, way, u] of twigs) {
    const twig = [], n = long * 0.27 * unit((up - u) * 3);
    for (let s = 0; s <= n; s += 0.5) { twig.push([qx, qy, 0.9 * (1 - s / n * 0.8), b, 0.3 + s / n * 0.65]); b -= way * 0.05; qx += cos(b) / 2; qy += sin(b) / 2; }
    if (n > 1) stem(twig, seed + 3);
  }
  stem(pts, seed);
  return pts.at(-1);
}
/** A root wound round something: the near half of the loop, or the far half. */
function loop(x, y, R, h, slope, near, up, seed) {
  const n = ceil(R * PI / P * 2), pts = [], at = u => { const a = PI * (1 - u); return [(x + cos(a) * R) / P, (y + h + cos(a) * slope + sin(a) * (near ? 1 : -1) * R * 0.34 + sin(u * 11 + seed) * 2.4) / P]; };
  for (let s = 0; s <= n * up; s++) { const [a, b] = at(s / n), [c, d] = at((s + 1) / n); pts.push([a, b, 1.5 - s / n * 0.7, atan2(d - b, c - a), s / n > 0.9 ? 0.95 : 0.3]); }
  if (pts.length > 1) stem(pts, seed);
}
const WOUND = [[13, 5, 1], [-6, -6, 4], [4, 9, 7]]; // how high, how crooked, how late
/** How much of it is out: up with a jerk, a little too far, and back into the ground at the end. */
const risen = (f, wait) => { const t = f.t - SNARE.at - wait, left = f.life - f.t; return t <= 0 ? 0 : min(t < 7 ? ease(t / 7) * 1.1 : t < 11 ? 1.1 - (t - 7) * 0.025 : 1, unit((left - wait) / 15)); };
const spot = (f, i) => { const a = (i + rnd(f, i, 1) * 0.6) / 10 * 2 * PI + f.n, r = 74 + rnd(f, i, 2) * 80; return [f.x + cos(a) * r, f.y + 24 + sin(a) * r * 0.62]; };
function grove(f, near, line) {
  const list = [];
  for (let i = 0; i < 10; i++) { const [x, y] = spot(f, i); list.push([x, y, x < f.x ? 1 : -1, 21 + rnd(f, i, 3) * 15, 1.5 + rnd(f, i, 4) * 0.9, 2 + rnd(f, i, 5) * 0.8, rnd(f, i, 6) * 7, i]); }
  (f.caught ?? []).forEach(([, x, y, r], k) => { // and round each it has caught
    const R = min(r, 46) + 11, long = (R * 1.9 + 34) / P;
    const all = [[-1, 26, 0.64], [1, 8, 0.8], [1, 24, 0.7], [-1, 4, 0.9]], some = f.caught.length > 2 ? (k & 1 ? all.slice(2) : all.slice(0, 2)) : all;
    for (const [s, j, m] of some) list.push([x + s * R * (j > 9 ? 0.9 : 1.1), y + j, -s, long * m, 1.6, 2.5, j > 9 ? 0 : 3, 20 + k * 4 + j]);
  });
  for (const [x, y, lean, long, thick, bend, wait, i] of list.sort((p, q) => p[1] - q[1])) {
    if (y - 24 >= line !== near) continue;
    const up = risen(f, wait), tip = up > 0 ? finger(x, y, lean, long, thick, bend + sin(f.t * 0.06 + i) * 0.08, up, i + 7) : null;
    if (tip && up === 1 && i % 3 === 0 && f.t > 40) for (const [u, v, c] of [[1, -1, 0], [2, -2, 0], [2, -1, 1], [3, -2, 1], [3, -1, 2], [1, 0, 2]]) dotAt(round(tip[0]) - u * lean, round(tip[1]) + v, SHOOT[c]); // a leaf
  }
}
function heaps(ctx, f, near, line) { // the soil each one has pushed aside
  for (let i = 0; i < 10; i++) {
    const [x, y] = spot(f, i), t = f.t - SNARE.at, shake = t < 0 && f.t + i & 2 ? P : 0;
    if (y - 24 >= line !== near || f.life - f.t < 6 || t < -8) continue;
    for (const [u, v, k] of t < 0 ? [[-4, 0, 3], [5, 2, 4]] : [[-11, 2, 3], [9, 3, 2], [-1, 6, 3]]) lay(ctx, bit(k, SOIL), x + u + shake, y + v);
    if (t >= 0 && t < 26) clods(ctx, f, t, 5, SOIL, { x, y, far: 38, high: 52, size: 2, k: i * 6, lie: 4 });
  }
}
GROUND.roots = (ctx, f, state) => {
  const line = state.players[f.who]?.y ?? f.y, left = f.life - f.t;
  begin();
  cracks(f.x, f.y + 24, f.n, 10, 165, min(1, f.t / SNARE.at), u32('#24141c', left < 14 ? 90 : 200), u32('#e8d0a0', left < 14 ? 30 : 80));
  for (const [, x, y, r] of f.caught ?? []) for (const [h, slope, wait] of WOUND) loop(x, y, min(r, 46) + 5, h, -slope, false, risen(f, wait), h);
  grove(f, false, line);
  end(ctx);
  heaps(ctx, f, false, line);
};
AIR.roots = (ctx, f, state) => {
  const line = state.players[f.who]?.y ?? f.y;
  begin();
  for (const [, x, y, r] of f.caught ?? []) for (const [h, slope, wait] of WOUND) loop(x, y, min(r, 46) + 5, h, slope, true, risen(f, wait), h);
  grove(f, true, line);
  end(ctx);
  heaps(ctx, f, true, line);
};

// ================================================================= BURROW
// light, middle, shade, edge, and what it is like down there
const EARTH = {
  Derma: ['#f8d0b8', '#e2a48c', '#b86c62', '#5c2a3a', '#7e3242'], Lodestone: ['#d6deea', '#a0aabe', '#6e7890', '#272a40', '#1b1d30'], Mossvale: ['#bcd466', '#88a242', '#6e543a', '#2c2a20', '#2b1e18'],
  Corona: ['#dc6660', '#aa363a', '#76202e', '#33101c', '#24080f'], Flesheng: ['#d2906c', '#a66044', '#763a2e', '#34161c', '#240c12'], Osseon: ['#94827a', '#64544e', '#463a3e', '#1e1620', '#120c14'],
  Tempus: ['#f2d8a0', '#d2ac6c', '#9c764a', '#3e2a2c', '#2a1a1e'], Stormloom: ['#bcdc94', '#88b070', '#7e6c5a', '#2e2c40', '#201c2c'], Circuitra: ['#80c890', '#3e9060', '#265c42', '#0e2428', '#08161a'],
  Hush: ['#c4acd4', '#907aac', '#625084', '#2a2044', '#1a1430'], Fathom: ['#dcd4ac', '#aca080', '#707074', '#1e2c4c', '#141e38'], Coldcourt: ['#ffffff', '#d8e4f8', '#9cb0dc', '#3a3e70', '#262a54'],
  Empyrean: ['#aca09c', '#807472', '#584e54', '#261c26', '#180f18'], Primer: ['#a8d474', '#70a450', '#7e6044', '#2c2a20', '#2a1c18'],
};
const earth = state => EARTH[state.landed] ?? ['#cca478', '#9c7652', '#6e503e', '#2c1c24', '#1e1218'];
/** A hole with its edge pushed up all round. wide: in dots. */
function hole(x, y, wide, cols, seed) {
  const c = ink(cols), flat = 0.5;
  if (wide > 1) figure(x, y, ceil(wide * 1.5) + 1, (i, j) => {
    const a = atan2(j / flat, i), r = hypot(i, j / flat) / wide, lump = (hash(floor(a * 2.2 + 9), seed, 2) - 0.5) * 0.24;
    return r > 1.3 + lump ? 0 : r < 0.84 + lump * 0.4 ? (j < -wide * 0.16 ? c[3] : c[4]) : j < 0 ? c[i < wide * 0.3 ? 1 : 2] : c[r < 1.04 + lump ? 2 : i < 0 ? 0 : 1];
  }, c[3]);
}
/** The line you came along: split open, with the broken ground lying on both sides of it. It shuts again behind you. */
function furrow(ctx, f, pts, now, cols) {
  const n = pts.length - 1;
  if (n < 1) return;
  const c = ink(cols), line = cells({ kind: 'furrow', n: f.n, pts: pts.map(([x, y]) => [x, y + 24]) }, 15), age = k => unit((now - pts[k][2]) / 74);
  begin();
  for (let i = 0; i < line.x.length; i++) {
    const k = min(n, round(line.d[i] / line.len * n)), old = age(k), rough = hash(floor(line.d[i] / 7), line.v[i] < 0 ? 1 : 2, f.n), half = (3.5 + rough * 7) * (1 - old);
    if (abs(line.v[i]) < half) dotAt(line.x[i], line.y[i], abs(line.v[i]) < half - 3 ? c[4] : c[3]);
  }
  end(ctx);
  for (let k = 0; k <= n; k++) {
    const old = age(k), [x, y] = pts[k], [x0, y0] = pts[max(0, k - 1)], d = hypot(x - x0, y - y0) || 1, s = k & 1 ? 1 : -1, far = 10 + hash(k, f.n, 3) * 5;
    if (old < 0.94) lay(ctx, bit(old < 0.3 ? 1 + (k % 3 === 0 ? 1 : 0) : old < 0.62 ? 3 : 4, cols), x - (y - y0) / d * far * s, y + 23 + (x - x0) / d * far * s * 0.8);
  }
}
/** Slabs of the ground standing up round (x, y) and leaning out. wide and high in dots; near: the ones on your side of it. */
function crown(x, y, wide, high, cols, seed, near, n = 9, t = 0) {
  const c = ink(cols), list = [];
  for (let k = 0; k < n; k++) {
    const a = (k + 0.5 + (hash(k, seed, 1) - 0.5) * 0.5) / n * 2 * PI;
    if (sin(a) >= 0 !== near) continue;
    const h = max(1.5, high * (0.65 + hash(k, seed, 2) * 0.7) + (t ? sin(t * 0.5 + k * 2.3) * 1.3 : 0)), half = PI / n * (0.78 + hash(k, seed, 3) * 0.3), lean = (hash(k, seed, 4) - 0.5) * half;
    const foot = b => [cos(b) * wide, sin(b) * wide * 0.5], head = (b, m) => [cos(b) * (wide + h * 0.6), sin(b) * (wide + h * 0.6) * 0.5 - h * m];
    list.push([a, [foot(a - half), head(a - half * 0.5 + lean, 1), head(a + half * 0.55 + lean, 0.72 + hash(k, seed, 5) * 0.3), foot(a + half)]]);
  }
  for (const [a, q] of list.sort((p, r) => sin(p[0]) - sin(r[0]))) {
    const mx = round((q[0][0] + q[2][0]) / 2), my = round((q[0][1] + q[2][1]) / 2), reach = ceil(max(...q.map(([i, j]) => max(abs(i - mx), abs(j - my))))) + 1;
    const inside = (i, j) => { let s = 0; for (let k = 0; k < 4; k++) { const [ax, ay] = q[k], [bx, by] = q[(k + 1) & 3], z = (bx - ax) * (j - ay) - (by - ay) * (i - ax); if (z) { if (s && z > 0 !== s > 0) return false; s = z; } } return true; };
    figure(x + mx * P, y + my * P, min(30, reach), (i, j) => { const I = i + mx, J = j + my; return !inside(I, J) ? 0 : !inside(I, J - 1) ? c[0] : !inside(I, J - 2) ? c[1] : near && cos(a) < 0.25 ? c[1] : c[2]; }, c[3]);
  }
}
const dust = (f, t, n, cols, x, y, far, k = 50) => { const c = [cols[0], cols[0], cols[1], cols[2]].map((h, i) => u32(h, 190 - i * 14)); for (let i = 0; i < n; i++) { const a = (i + rnd(f, i, k)) / n * 2 * PI, u = ease(min(1, t / 26)); puff(x + cos(a) * far * u, y + sin(a) * far * 0.55 * u - 8 * u, 3 + rnd(f, i, k + 1) * 3 + u * 2, i + k, max(0, (t - 8) / 20), c); } };
GROUND.burrow = (ctx, f, state) => {
  const cols = earth(state), [x, y] = f.pts[0], open = min(1, f.t / 5, (66 - f.t) / 22);
  furrow(ctx, f, f.pts, f.t, cols);
  begin();
  if (open > 0) hole(x, y + 24, 8 * open, cols, f.n);
  end(ctx);
  if (f.t >= 8) heap(ctx, f, cols);
};
const HEAP = [[-15, -4, 1], [0, -9, 0], [14, -5, 1], [-24, 3, 3], [25, 2, 3], [-10, 1, 0], [10, 0, 2], [-19, 9, 2], [0, 7, 1], [18, 9, 0], [-4, 14, 2], [9, 15, 3], [-14, 16, 3]];
function heap(ctx, f, cols) {
  const t = f.t, up = ease(min(1, t / 9));
  begin(); shade(f.x, f.y + 31, round(12 * up), round(4 * up), 3); end(ctx);
  for (const [i, [u, v, k]] of HEAP.entries()) { // broken ground, riding up over whatever is under it
    const lift = max(0, sin(t * 0.42 + i * 2.3)) * 5 + (1 - (u / 28) ** 2) * (v < 5 ? 8 : 0);
    if (up > i * 0.05) lay(ctx, bit(k, cols), f.x + u * up, f.y + 21 + (v * 0.8 - lift) * up);
  }
}
AIR.burrow = (ctx, f, state) => {
  const cols = earth(state), [x, y] = f.pts[0], t = f.t;
  begin();
  if (t < 30) dust(f, t, 6, cols, x, y + 24, 46);
  end(ctx);
  if (t < 8) heap(ctx, f, cols);
  if (t < 34) clods(ctx, f, t, 15, cols, { x, y: y + 22, far: 58, high: 70, size: 2, lie: 2 });
  if (t > 6) for (let i = 0; i < 6; i++) { const u = ((t + i * 3) % 18) / 18, s = i & 1 ? 1 : -1; lay(ctx, bit(3 + (i >> 1 & 1), cols), f.x + s * (18 + u * 26 + i * 2), f.y + 24 - sin(u * PI) * (20 - i * 2) + u * 6, floor(t / 3) + i); } // bits of it roll off
};
/** How high the slabs stand when you come up: all at once, and then they sink back. */
const gape = t => (t < 5 ? 5 + t * 2.2 : max(2.5, 16 - (t - 5) * 1.1));
GROUND.erupt = (ctx, f, state) => {
  const cols = earth(state), t = f.t, left = f.life - t, was = f.pts.at(-1)[2], wide = 13 * min(1, 0.65 + t / 12, left / 14);
  furrow(ctx, f, f.pts, was + t, cols);
  begin();
  cracks(f.x, f.y + 24, f.n, 10, 135, min(1, (t + 2) / 6), u32(cols[3], left < 14 ? 100 : 220), u32(cols[0], left < 14 ? 50 : 130));
  hole(f.x, f.y + 24, wide, cols, f.n);
  if (left > 9) crown(f.x, f.y + 23, wide, gape(t), cols, f.n, false, 10);
  end(ctx);
  clods(ctx, f, t, 30, cols, { far: 130, high: 125, size: 3, lie: 8, side: -1 });
};
AIR.erupt = (ctx, f, state) => {
  const cols = earth(state), t = f.t, left = f.life - t, wide = 13 * min(1, 0.65 + t / 12, left / 14);
  begin();
  if (left > 9) crown(f.x, f.y + 23, wide, gape(t) * 0.62, cols, f.n, true, 10);
  if (t < 30) dust(f, t, 9, cols, f.x, f.y + 22, 96);
  end(ctx);
  clods(ctx, f, t, 30, cols, { far: 130, high: 125, size: 3, lie: 8, side: 1 });
};
