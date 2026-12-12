// CoronaMap.java: the lie of Corona's two worlds, the same on every screen. The surface's countries, its web of vessels
// (the veinstriders' tracks) and cave mouths; below, one great loop of blood through every cave. No drawing, no state.

import { JavaRandom } from './rng.js';

export const MW = 69120, MH = 46080, IW = 1200, IH = 800;
export const MUSCLE = 0, VEINS = 1, SCAR = 2, BRUISE = 3, FAT = 4;
export const BIOME_NAMES = ['MUSCLE FLATS', 'VEIN FIELDS', 'SCAR PLAINS', 'BRUISE MARSH', 'FAT LOBES'];
const SEED = 7741, SC = MW / 14400, LOOPS = 10;

export function cell(gx, gy, seed) {
  let h = (Math.imul(gx, 374761393) + Math.imul(gy, 668265263) + Math.imul(seed, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) & 0x7fffffff;
}
export function noise(x, y, seed) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const a = (cell(xi, yi, seed) & 0xffff) / 65535, b = (cell(xi + 1, yi, seed) & 0xffff) / 65535;
  const c = (cell(xi, yi + 1, seed) & 0xffff) / 65535, d = (cell(xi + 1, yi + 1, seed) & 0xffff) / 65535;
  return (a + (b - a) * fx) + ((c + (d - c) * fx) - (a + (b - a) * fx)) * fy;
}
export const fbm = (x, y, seed) => (noise(x, y, seed) + 0.5 * noise(x * 2.03, y * 2.03, seed + 11) + 0.25 * noise(x * 4.1, y * 4.1, seed + 23)) / 1.75;

/** Smooth curves cut into short straight pieces, found quickly by where they are. A piece: [x0, y0, x1, y1, half, kind]. */
class Tubes {
  constructor() {
    this.pieces = [];
    this.buckets = new Map();
  }
  curve(ax, ay, bx, by, half, kind) {
    const len = Math.hypot(bx - ax, by - ay);
    if (len < 1) return;
    const n = Math.max(1, Math.trunc(len / 240)); // (straight pieces: the courses are bent already)
    for (let i = 0; i < n; i++) {
      this.pieces.push([ax + (bx - ax) * i / n, ay + (by - ay) * i / n, ax + (bx - ax) * (i + 1) / n, ay + (by - ay) * (i + 1) / n, half, kind]);
    }
  }
  index() {
    for (const s of this.pieces) {
      const pad = s[4] + 120;
      const x0 = Math.floor((Math.min(s[0], s[2]) - pad) / 600), x1 = Math.floor((Math.max(s[0], s[2]) + pad) / 600);
      const y0 = Math.floor((Math.min(s[1], s[3]) - pad) / 600), y1 = Math.floor((Math.max(s[1], s[3]) + pad) / 600);
      for (let i = x0; i <= x1; i++) {
        for (let j = y0; j <= y1; j++) {
          const key = j * 1000 + i;
          if (!this.buckets.has(key)) this.buckets.set(key, []);
          this.buckets.get(key).push(s);
        }
      }
    }
  }
  /** [kind, how far in (negative inside, 0 the edge), which way it runs, half width] for the tube here or the nearest, or null. */
  at(x, y) {
    const list = this.buckets.get(Math.floor(y / 600) * 1000 + Math.floor(x / 600));
    if (!list) return null;
    let inD = Infinity, inS = null, nearD = Infinity, nearS = null;
    for (const s of list) {
      const dx = s[2] - s[0], dy = s[3] - s[1], L2 = dx * dx + dy * dy;
      const t = L2 === 0 ? 0 : Math.max(0, Math.min(1, ((x - s[0]) * dx + (y - s[1]) * dy) / L2));
      const d = Math.hypot(x - (s[0] + dx * t), y - (s[1] + dy * t)) - s[4];
      if (d <= 0) { if (d < inD) { inD = d; inS = s; } } else if (d < nearD) { nearD = d; nearS = s; }
    }
    const s = inS ?? nearS;
    if (!s) return null;
    return [s[5], inS ? inD : nearD, Math.atan2(s[3] - s[1], s[2] - s[0]), s[4]];
  }
}

// ---- the countries ----

let lobes = null;
function nearestLobe(x, y) {
  const sx = x / SC, sy = y / SC;
  let wx = x + (fbm(sx * 0.00025, sy * 0.00025, 401) - 0.5) * MW * 0.22, wy = y + (fbm(sx * 0.00025, sy * 0.00025, 409) - 0.5) * MH * 0.22;
  wx += (fbm(sx * 0.0011, sy * 0.0011, 433) - 0.5) * 900 * SC;
  wy += (fbm(sx * 0.0011, sy * 0.0011, 439) - 0.5) * 900 * SC;
  wx += Math.sin(wy / SC * 0.0012) * 260 * SC;
  wy += Math.sin(wx / SC * 0.0011) * 260 * SC;
  let best = 0, bd = Infinity;
  for (let i = 0; i < lobes.length; i++) {
    let dx = Math.abs(wx - lobes[i][0]), dy = Math.abs(wy - lobes[i][1]);
    dx = Math.min(dx, MW - dx);
    dy = Math.min(dy, MH - dy);
    const d = dx * dx + dy * dy;
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}
{
  const r = new JavaRandom(SEED + 11);
  lobes = Array.from({ length: 20 }, () => [r.nextDouble() * MW, r.nextDouble() * MH, -1]);
  const area = new Array(20).fill(0);
  for (let j = 0; j < 120; j++) for (let i = 0; i < 180; i++) area[nearestLobe((i + 0.5) * MW / 180, (j + 0.5) * MH / 120)]++;
  const order = area.map((_, i) => i).sort((a, b) => area[b] - area[a]);
  const total = [0, 0, 0, 0];
  for (const i of order) {
    let best = 0;
    for (let k = 1; k < 4; k++) if (total[k] < total[best]) best = k;
    lobes[i][2] = best;
    total[best] += area[i];
  }
}

const countries = new Int8Array(IW * IH).fill(-1);
/** Which country of the surface this spot is in. */
export function biome(x, y) {
  const i = Math.max(0, Math.min(IW - 1, Math.floor(x * IW / MW))), j = Math.max(0, Math.min(IH - 1, Math.floor(y * IH / MH)));
  let b = countries[j * IW + i];
  if (b < 0) b = countries[j * IW + i] = lobes[nearestLobe((i + 0.5) * MW / IW, (j + 0.5) * MH / IH)][2];
  return b;
}

// ---- cave mouths, vessels, the loop of blood ----

const layout = new JavaRandom(SEED);
/** The cave mouths: [x, y, kind] (0 an artery's mouth, 1 a vein's). */
export const mouths = [];
for (let t = 0; t < 20000 && mouths.length < 16; t++) {
  const x = 700 + layout.nextDouble() * (MW - 1400), y = 700 + layout.nextDouble() * (MH - 1400);
  if (!mouths.some(m => Math.hypot(m[0] - x, m[1] - y) < Math.min(MW, MH) * 0.17)) mouths.push([x, y, mouths.length % 2]);
}

export const vessels = new Tubes();
export const sewers = new Tubes();
/** The veinstriders' loops, each a list of points through all four countries. */
export const routes = [];
const junctions = [], adjacent = [], edges = new Map();
const edgeKey = (a, b) => (a < b ? a * 1000 + b : b * 1000 + a);

function shortest(from, to) {
  const n = junctions.length, dist = new Array(n).fill(Infinity), prev = new Array(n).fill(-1), done = new Array(n).fill(false);
  dist[from] = 0;
  for (let it = 0; it < n; it++) {
    let u = -1;
    for (let i = 0; i < n; i++) if (!done[i] && (u < 0 || dist[i] < dist[u])) u = i;
    if (u < 0 || dist[u] === Infinity) break;
    done[u] = true;
    if (u === to) break;
    for (const v of adjacent[u]) {
      const d = dist[u] + Math.hypot(junctions[u][0] - junctions[v][0], junctions[u][1] - junctions[v][1]);
      if (d < dist[v]) { dist[v] = d; prev[v] = u; }
    }
  }
  const way = [];
  for (let v = to; v !== -1; v = prev[v]) { way.unshift(v); if (v === from) break; }
  return way;
}
function along(path, way) {
  for (let k = 1; k < way.length; k++) {
    const p = way[k - 1], e = edges.get(edgeKey(p, way[k]));
    const reversed = Math.hypot(e[0][0] - junctions[p][0], e[0][1] - junctions[p][1]) > 1;
    for (let i = 0; i < e.length; i++) path.push(e[reversed ? e.length - 1 - i : i]);
  }
}
{
  const r = new JavaRandom(SEED + 3);
  for (let t = 0; t < 20000 && junctions.length < 60; t++) {
    const x = MW * (0.04 + r.nextDouble() * 0.92), y = MH * (0.05 + r.nextDouble() * 0.9);
    if (!junctions.some(p => Math.hypot(p[0] - x, p[1] - y) < MW * 0.095)) junctions.push([x, y]);
  }
  const n = junctions.length, group = junctions.map((_, i) => i);
  const find = i => { while (group[i] !== i) i = group[i] = group[group[i]]; return i; };
  for (let i = 0; i < n; i++) adjacent.push([]);
  const addEdge = (a, b) => {
    const key = edgeKey(a, b);
    if (edges.has(key)) return;
    const [A, B] = [junctions[Math.min(a, b)], junctions[Math.max(a, b)]];
    const dx = B[0] - A[0], dy = B[1] - A[1], len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len;
    const o1 = (r.nextDouble() - 0.5) * len * 0.5, o2 = (r.nextDouble() - 0.5) * len * 0.3;
    const steps = Math.max(6, Math.trunc(len / 400));
    edges.set(key, Array.from({ length: steps + 1 }, (_, k) => {
      const t = k / steps, s1 = Math.sin(t * Math.PI), s2 = Math.sin(t * Math.PI * 2);
      return [A[0] + dx * t + nx * (o1 * s1 + o2 * s2), A[1] + dy * t + ny * (o1 * s1 + o2 * s2)];
    }));
    adjacent[a].push(b);
    adjacent[b].push(a);
    group[find(a)] = find(b);
  };
  const near = (i, j) => Math.hypot(junctions[i][0] - junctions[j][0], junctions[i][1] - junctions[j][1]);
  for (let i = 0; i < n; i++) {
    const order = junctions.map((_, k) => k).sort((p, q) => near(i, p) - near(i, q));
    const want = 2 + r.nextInt(2);
    for (let k = 1; k <= want && k < n; k++) addEdge(i, order[k]);
  }
  for (let guard = 0; guard < n; guard++) { // join any island to the rest
    const g0 = find(0);
    if (!junctions.some((_, i) => find(i) !== g0)) break;
    let bd = Infinity, ba = 0, bb = 0;
    for (let i = 0; i < n; i++) if (find(i) === g0) for (let j = 0; j < n; j++) if (find(j) !== g0 && near(i, j) < bd) { bd = near(i, j); ba = i; bb = j; }
    addEdge(ba, bb);
  }
  for (const e of edges.values()) for (let k = 1; k < e.length; k++) vessels.curve(e[k - 1][0], e[k - 1][1], e[k][0], e[k][1], 120, k % 2);
  for (let L = 0; L < LOOPS; L++) {
    const ox = MW * (0.08 + 0.84 * ((L * 0.618034) % 1)), oy = MH * (0.1 + 0.8 * ((L * 0.381966 + 0.2) % 1));
    const stops = [];
    for (let k = 0; k < 4; k++) {
      let best = -1, bd = Infinity;
      for (let i = 0; i < n; i++) {
        const d = Math.hypot(junctions[i][0] - ox, junctions[i][1] - oy);
        if (d < bd && !stops.includes(i) && lobes[nearestLobe(...junctions[i])][2] === k) { bd = d; best = i; }
      }
      if (best >= 0) stops.push(best);
    }
    stops.sort((p, q) => Math.atan2(junctions[p][1] - oy, junctions[p][0] - ox) - Math.atan2(junctions[q][1] - oy, junctions[q][0] - ox));
    const path = [];
    stops.forEach((s, k) => along(path, shortest(s, stops[(k + 1) % stops.length])));
    if (path.length >= 2) routes.push(path);
  }
  vessels.index();
}
const nearestJunction = (x, y) => junctions.reduce((best, p, i) => (Math.hypot(p[0] - x, p[1] - y) < Math.hypot(junctions[best][0] - x, junctions[best][1] - y) ? i : best), 0);
/** The way along the vessels from (x0, y0) to the junction nearest (x1, y1). */
export function travel(x0, y0, x1, y1) {
  const a = nearestJunction(x0, y0), path = [junctions[a]];
  along(path, shortest(a, nearestJunction(x1, y1)));
  return path;
}

// the deep: a closed Catmull-Rom loop through the mouths, in order of angle
{
  const order = mouths.slice().sort((p, q) => Math.atan2(p[1] - MH / 2, p[0] - MW / 2) - Math.atan2(q[1] - MH / 2, q[0] - MW / 2));
  const n = order.length;
  let first = null, last = null;
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [-1, 0, 1, 2].map(k => order[(i + k + n) % n]);
    const steps = Math.max(6, Math.trunc(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 240));
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      const at = k => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
      const point = [Math.max(200, Math.min(MW - 200, at(0))), Math.max(200, Math.min(MH - 200, at(1)))];
      if (last) sewers.curve(last[0], last[1], point[0], point[1], 130, 0);
      else first = point;
      last = point;
    }
  }
  sewers.curve(last[0], last[1], first[0], first[1], 130, 0);
  sewers.index();
}
/** Is there blood here (in the deep)? */
export function blood(x, y) {
  const q = sewers.at(x, y);
  return q !== null && q[1] <= 0;
}
/** Which way the blood carries you here, in world pixels a tick. */
export function current(x, y) {
  const q = sewers.at(x, y);
  return q === null || q[1] > 0 ? [0, 0] : [Math.cos(q[2]) * 1.6, Math.sin(q[2]) * 1.6];
}
