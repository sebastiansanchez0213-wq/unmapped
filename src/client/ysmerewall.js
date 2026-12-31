// The wall of Ysmere. It goes whichever way it likes (sim/ysmereshape.js), so it is not put together from ready pieces: every
// dot of ground under it has a height, and the picture is what you see of those heights from the front and a little above.

import { THICK, SEGS, near, passing, wallAt } from '../sim/ysmereshape.js';
import { picture, raw, tone, hash, noise } from './dots.js';
import { ROOFS, quarter, faded, BRASS, INK } from './ysmerehomes.js';

const N = 48, BAND = 6, UP = 20, HIGH = 14, STONE = '#b99d7c', OLD = faded(STONE), RUBBLE = '#5e5543', MOSS = ['#5f683f', '#6e7746', '#7f844f'], mod = (a, n) => ((a % n) + n) % n;

/** How high the wall stands over one dot of ground: the walk along its top, the teeth on both sides of that, and what has fallen off it. */
function rise(era, h, x, y) {
  const o = h.off, a = h.along; if (o < -5 || o >= THICK + 5) return 0;
  const how = wallAt(era, a); if (how === 3) return 0;
  if (how) {
    const heap = noise(x, y * 1.5, 6, 871) + (how === 1 ? 0.04 : 0) - Math.max(0, -o, o - THICK) * 0.02, fallen = heap > 0.66 ? Math.min(3, 1 + Math.floor((heap - 0.66) * 16)) : 0; if (o < 0 || o >= THICK || how === 2) return fallen;
    return Math.max(1, Math.min(HIGH - 1, Math.round(1 + noise(a, 1, 16, 873) * 15 + (hash(a / 3, o / 3, 874) - 0.5) * 4)));
  }
  if (o < 0 || o >= THICK) return 0;
  return HIGH + (o < 2.4 ? (mod(a, 8) < 5 ? 4 : 1) : o >= THICK - 2.4 ? (mod(a + 3, 8) < 5 ? 3 : 1) : 0);
}

const chunks = new Map();
/** What there is of the wall in one square of ground: pictures { c, x, y, foot } in dots, cut into strips so that people can be sorted between them. */
function chunk(era, i, j) {
  const key = `${era} ${i} ${j}`; let out = chunks.get(key); if (out) return out; out = [];
  const x0 = i * N, y0 = j * N, w = N + 2, t0 = y0 - UP - 1, rows = N + UP * 2 + 2, list = passing(x0 - 1, t0, rows, 14), H = new Int8Array(w * rows), A = new Float32Array(w * rows), F = new Float32Array(w * rows), O = new Float32Array(w * rows), C = new Uint8Array(w * (rows + UP));
  for (let v = 0; v < rows; v++) for (let u = 0; u < w; u++) {
    const x = x0 - 1 + u, y = t0 + v, h = near(list, x + 0.5, y + 0.5), k = v * w + u, high = rise(era, h, x, y); H[k] = high; A[k] = h.along; O[k] = h.off; F[k] = h.ux > 0 ? -h.uy : h.uy; // (which way the side we see is turned)
    if (Math.abs(h.ux) < 0.86) A[k] += 1e5; for (let r = 0; r <= high && high; r++) if (v - r + UP >= 0) C[(v - r + UP) * w + u] = 1;
  }
  const covered = (u, r) => C[(r - t0 + UP) * w + u], S = era ? STONE : OLD;
  for (let b = 0; b * BAND < N; b++) {
    const dots = []; let from = 1e9, to = -1e9; const put = (x, r, c) => { dots.push(x, r, c); if (x < from) from = x; if (x > to) to = x; };
    for (let y = y0 + b * BAND; y < y0 + (b + 1) * BAND; y++) for (let x = x0; x < x0 + N; x++) {
      const u = x - x0 + 1, k = (y - t0) * w + u, h = H[k]; if (!h) continue; const flat = A[k] < 5e4, a = flat ? A[k] : A[k] - 1e5, o = O[k], how = wallAt(era, a), inkAt = r => !covered(u - 1, r) || !covered(u + 1, r) || !covered(u, r - 1), below = H[k + w], q = hash(x, y, 875), low = how && h < 5, ink = low ? RUBBLE : INK.edge;
      let c; const r0 = y - h;
      if (how) { c = tone(h < 5 && (o < 0 || o >= THICK || how === 2) ? (hash(x >> 1, y >> 1, 876) < 0.5 ? '#a89d85' : '#978d78') : S, 0.16); if (q < 0.1) c = tone(c, -0.2); }
      else c = h > HIGH + 1 ? tone(S, 0.3) : h > HIGH ? tone(S, 0.06) : mod(a, 11) < 1 ? tone(S, -0.14) : q < 0.05 ? tone(S, -0.06) : tone(S, 0.12);
      if (!era) { const m = noise(x, y, 8, 877); if (m > 0.6) c = MOSS[m > 0.74 ? 2 : q < 0.4 ? 0 : 1]; }
      put(x, r0, inkAt(r0) && (!low || h < 2) ? ink : low && inkAt(r0) ? tone(c, 0.16) : c);
      for (let z = h - 1; z >= Math.max(0, below); z--) { // the side of it that we see, from its top down
        const r = y - z, course = Math.floor(z / 3), joint = mod(a + (course & 1) * 4, 8); let s = S; if (how && h < 5) s = '#968c76';
        s = z % 3 === 0 || joint < 1 ? tone(s, -0.22) : hash(Math.floor((a + (course & 1) * 4) / 8), course, 878) < 0.28 ? tone(s, -0.1) : hash(x, r, 879) > 0.93 ? tone(s, 0.12) : s;
        if (!how && z === HIGH - 1) s = tone(S, 0.22); if (!how && z === HIGH) s = tone(S, -0.34); if (z < 2 && !below) s = tone(s, -0.2);
        if (!how && flat && z < HIGH - 1) { // the colours of the quarter, hung on the wall
          const d = mod(a, 84) - 42, end = era ? 2 + (Math.abs(d) < 2 ? 2 : 0) : 4 + Math.floor(hash(d, a / 84, 880) * 6); if (Math.abs(d) < 5 && z >= end && (era || hash(a / 84, 2, 881) < 0.6)) { const cloth = ROOFS[quarter(x, y)][0], f = era ? cloth : faded(cloth); s = Math.abs(d) < 1.6 && z > 6 && z < 10 ? (era ? BRASS : faded(BRASS)) : d < -3.6 || d > 3.6 ? tone(f, 0.22) : z === HIGH - 2 ? tone(f, -0.3) : mod(Math.floor(d), 4) === 0 ? tone(f, -0.12) : f; }
        }
        const turn = F[k]; if (turn > 0.2) s = tone(s, -0.16 * turn); else if (turn < -0.2) s = tone(s, -0.12 * turn);
        if (!era) { const ivy = (noise(a, 2, 10, 882) - 0.52) * 40, grass = noise(a, 5, 7, 883) > 0.45 && z < 1 + hash(x, 3, 884) * 3 && !below; if (h - z < ivy && hash(x, r, 885) > 0.16 || grass) s = MOSS[hash(x, r, 886) < 0.34 ? 0 : z > h - 3 ? 2 : 1]; }
        put(x, r, inkAt(r) || low && z < 1 ? ink : s);
      }
    }
    if (dots.length) { const top = y0 + b * BAND - UP; out.push({ c: picture(`ysmere wall ${key} ${b}`, to - from + 1, UP + BAND, () => { for (let n = 0; n < dots.length; n += 3) raw(dots[n] - from, dots[n + 1] - top, dots[n + 2]); }), x: from, y: top, foot: y0 + (b + 1) * BAND, id: `${key} ${b}` }); }
  }
  chunks.set(key, out); return out;
}
let cells = null;
/** The squares of ground that the wall goes through. */
function where() { if (cells) return cells; const all = new Map(); for (const s of SEGS) for (let y = Math.floor((Math.min(s.y, s.y + s.dy) - 14) / N); y * N < Math.max(s.y, s.y + s.dy) + 14; y++) for (let x = Math.floor((Math.min(s.x, s.x + s.dx) - 14) / N); x * N < Math.max(s.x, s.x + s.dx) + 14; x++) all.set(`${x},${y}`, [x, y]); return (cells = [...all.values()]); }
/** The pictures of the wall that show in a view: from (x, y), w by h dots. */
export function wallIn(era, x, y, w, h) { const out = []; for (const [i, j] of where()) if (i * N < x + w && (i + 1) * N > x && j * N - UP < y + h && (j + 1) * N > y) out.push(...chunk(era, i, j)); return out; }
/** Does the wall keep the light off this dot of ground? `list`: the pieces of the outline that are near. */
export function shaded(era, list, u, v) {
  for (const t of [2, 4, 6]) { const h = near(list, u + 0.5 - t, v + 0.5 - t * 0.8); if (h.off < 0 || h.off >= THICK) continue; const how = wallAt(era, h.along); if (how === 0 || how === 1 && t < 3) return true; }
  return false;
}
