// The two cities at war on Empyrean: AURELIA in the light and CINDERHOLD in the fire, face to face across the front.
// A place in a city is (u, v): u across from its main gate, v inward from it. No drawing, no input.
//
// They grew, the way Gloamhold did: the outline is a wandering line, the streets are the crooked seams between blocks that no
// two are alike, one avenue winds up from the gate, and every block is packed with houses shoulder to shoulder and back to back.
// Each city has a plan of its own, worked out from a fixed seed the first time anybody comes near (so it is the same for everybody).

export const HALF = 4800, DEEP = 8000;
export const CITIES = {
  up: { name: 'AURELIA', what: 'THE CITY OF LIGHT', x: 9800, gate: 13000, dir: -1 },
  down: { name: 'CINDERHOLD', what: 'THE CITY OF FIRE', x: 9800, gate: 17000, dir: 1 },
};
export const SIDES = ['up', 'down'];
export const other = side => (side === 'up' ? 'down' : 'up');
export const at = (side, u, v) => { const c = CITIES[side]; return [c.x + u, c.gate + c.dir * v]; };

// ---- the outlines ----
const PHASE = { up: [0.6, 2.1, 4.4, 1.2], down: [3.9, 0.4, 1.7, 5.0] };
const wander = (p, a) => 0.9 + 0.045 * Math.sin(2 * a + p[0]) + 0.05 * Math.sin(3 * a + p[1]) + 0.035 * Math.sin(5 * a + p[2]) + 0.016 * Math.sin(11 * a + p[3]);
const FRONT = -Math.PI / 2;
/** How far out the wall is at this angle: 1 is the whole ellipse. It is pulled to where the gate stands. */
const reach = (p, a) => { let d = a - FRONT; if (d > Math.PI) d -= Math.PI * 2; return Math.min(0.985, wander(p, a) + (0.985 - wander(p, FRONT)) * Math.exp(-((d / 0.3) ** 2))); };
const RING = { // the city wall, and the citadel's
  city: { v: DEEP / 2, ru: HALF, rv: DEEP / 2, phase: PHASE }, citadel: { v: 6500, ru: 1760, rv: 1300, phase: { up: [1.1, 0.2, 3.1, 2.2], down: [2.7, 5.2, 0.9, 4.1] } },
};
const within = (ring, side, u, v, pad = 0) => { const R = RING[ring], a = u / R.ru, b = (v - R.v) / R.rv, d = Math.hypot(a, b); return d < 0.8 || (d < 1.2 && d <= reach(R.phase[side], Math.atan2(b, a)) + pad / R.rv); };

/** The city round (x, y), and where in it: { side, u, v }, or null. `pad`: how far outside the wall still counts. */
export function cityAt(x, y, pad = 0) {
  for (const side of SIDES) {
    const c = CITIES[side], u = x - c.x, v = (y - c.gate) * c.dir;
    if (Math.abs(u) <= HALF + pad && v >= -pad && v <= DEEP + pad && within('city', side, u, v, pad)) return { side, u, v };
  }
  return null;
}

export const COURT = { u: 780, v0: 5290, v1: 6480 }; // where the marshal waits
export const GATE = { main: [-120, 120, 40, 80], citadel: [-90, 90, 5200, 5236] };
export const ENGINES = [[-430, -190], [430, -190]]; // the ward engines, before the main gate

export const KINDS = ['none', 'pave', 'road', 'kerb', 'plaza', 'star', 'yard', 'garden', 'pond', 'bank', 'court', 'carpet', 'bridge', 'lane'];
const CODE = Object.fromEntries(KINDS.map((k, i) => [k, i])), GW = HALF / 5, GH = DEEP / 10, SQ = 200, key = (i, j) => i * 1000 + j;
const rnd = (a, b, s = 0) => { let n = Math.imul((a | 0) + 7919, 374761393) ^ Math.imul((b | 0) + 104729, 668265263) ^ Math.imul(s + 31, 2147483647); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const curve = pts => pts.slice(1).flatMap((to, k) => { const a = pts[Math.max(0, k - 1)], b = pts[k], d = pts[Math.min(pts.length - 1, k + 2)]; return Array.from({ length: 24 }, (_, n) => { const t = n / 24; return [0, 1].map(i => 0.5 * (2 * b[i] + (to[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * to[i] - d[i]) * t * t + (3 * b[i] - a[i] - 3 * to[i] + d[i]) * t * t * t)); }); });

const AVENUE = { up: [[0, -40], [0, 260], [-330, 900], [240, 1750], [-260, 2600], [150, 3420], [-280, 4350], [0, 4960], [0, 5330]], down: [[0, -40], [0, 260], [360, 1000], [-300, 1800], [120, 2700], [-240, 3400], [310, 4300], [0, 4960], [0, 5330]] };
const WANTED = { // the five standards, and the great hall each stands before
  up: [[-1700, 1250, 'THE GREAT MARKET', null], [2000, 1700, 'THE LIBRARY', 'library'], [-3300, 2700, 'THE TEMPLE', 'temple'], [3200, 4300, 'THE FOUNDRY', 'forge'], [-2900, 5000, 'THE ARENA', 'arena']],
  down: [[1800, 1300, 'THE GREAT MARKET', null], [-2100, 1500, 'THE LIBRARY', 'library'], [3300, 2600, 'THE TEMPLE', 'temple'], [-3300, 4400, 'THE FOUNDRY', 'forge'], [2900, 5100, 'THE ARENA', 'arena']],
};
const OPEN = { up: [['garden', 3500, 2700], ['garden', -3400, 6000], ['market', 900, 2700], ['garden', 2600, 6200], ['market', -1500, 4300], ['square', 3600, 5400], ['market', 2700, 900]], down: [['garden', -3500, 2700], ['market', 1100, 4500], ['garden', 3500, 6100], ['garden', -2700, 6000], ['market', -1000, 2600], ['square', -1900, 4600], ['market', 3300, 3900]] };
// the great halls: how wide and how tall their pictures are
const HALLS = { library: [336, 228], temple: [384, 312], forge: [384, 276], arena: [420, 300], barracks: [270, 174], spire: [102, 372] };

// the small buildings: shape, how wide and how tall it may be (in squares of 6)
const SHAPES = [['hut', 13, 21, 22, 30], ['long', 23, 33, 20, 24], ['tower', 11, 15, 36, 50], ['shop', 17, 23, 26, 30], ['tent', 19, 27, 22, 28], ['aframe', 17, 25, 24, 34], ['stack', 17, 23, 34, 46], ['court', 21, 29, 30, 36], ['glass', 19, 27, 24, 30], ['mill', 19, 23, 32, 40], ['works', 23, 29, 28, 34], ['shell', 19, 25, 26, 32], ['steps', 21, 29, 28, 36], ['gatehouse', 23, 29, 30, 34], ['mushroom', 19, 27, 26, 34]];

function build(side) {
  const c = CITIES[side], salt = side === 'up' ? 11 : 47, floor = new Uint8Array(GW * GH), home = new Uint8Array(GW * GH), took = new Uint8Array(GW * GH), list = [], inside = (r, u, v, pad) => within(r, side, u, v, pad);
  const cell = (u, v) => Math.floor(v / 10) * GW + Math.floor((u + HALF) / 10), river = u => 3420 + Math.sin(u / 760 + salt) * 90 + Math.sin(u / 310 + 2) * 34;
  const put = (kind, u0, u1, v0, v1, n = 0, more) => { const x0 = c.x + u0, x1 = c.x + u1, a = c.gate + c.dir * v0, b = c.gate + c.dir * v1; list.push({ id: list.length, side, kind, n, x0, x1, y0: Math.min(a, b), y1: Math.max(a, b), x: (x0 + x1) / 2, y: Math.max(a, b), ...more }); };
  const span = (foot, tall) => (c.dir < 0 ? [foot, foot + tall] : [foot - tall, foot]); // the stretch of v a thing with its foot here covers on the screen

  // the seams: every spot belongs to its nearest seed, and where two are as near as each other there is a street
  const G = 590, NI = 18, NJ = 15, seeds = [];
  for (let j = 0; j < NJ; j++) for (let i = 0; i < NI; i++) seeds.push({ u: (i - NI / 2 + 0.5 + (rnd(i, j, salt) - 0.5) * 0.95 + (j % 2 ? 0.25 : -0.25)) * G, v: (j - 0.4 + (rnd(i, j, salt + 1) - 0.5) * 0.95) * G, kind: 'homes' });
  const nearest = (u, v) => seeds.filter(s => s.kind === 'homes' && inside('city', s.u, s.v, -260) && !inside('citadel', s.u, s.v, 250) && Math.abs(s.v - river(s.u)) > 300).sort((a, b) => Math.hypot(a.u - u, a.v - v) - Math.hypot(b.u - u, b.v - v))[0];
  const standards = WANTED[side].map(([u, v, name, hall]) => { const s = nearest(u, v); s.kind = hall ? 'hall' : 'market'; s.hall = hall; s.name = name; return s; });
  for (const [kind, u, v] of OPEN[side]) nearest(u, v).kind = kind;
  const way = curve(AVENUE[side]), fountains = [way[Math.round(24 * 2)], way[Math.round(24 * 6)]].map(p => p.map(Math.round));
  const waySq = new Map(); for (const p of way) { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const k = key(Math.floor(p[0] / 200) + 50 + i, Math.floor(p[1] / 200) + 5 + j); (waySq.get(k) ?? waySq.set(k, []).get(k)).push(p); } }
  const toWay = (u, v) => { let d = 999; for (const p of waySq.get(key(Math.floor(u / 200) + 50, Math.floor(v / 200) + 5)) ?? []) d = Math.min(d, Math.hypot(p[0] - u, p[1] - v)); return d; };
  const CROSS = [-3900, -2900, -1900, -950, 900, 1850, 2800, 3800].map((u, i) => u + (rnd(i, 5, salt) - 0.5) * 300);
  const OF = { homes: 'pave', hall: 'plaza', market: 'plaza', square: 'plaza', garden: 'garden' };
  const TN = 8, few = []; // which seeds matter in each patch of eight squares by eight: the nearest two, and any that could be
  for (let j = 0; j < GH; j += TN) for (let i = 0; i < GW; i += TN) { const u = i * 10 - HALF + 40, v = j * 10 + 40, all = seeds.map((s, q) => [Math.hypot(s.u - u, s.v - v), q]).sort((a, b) => a[0] - b[0]); few.push(all.filter(q => q[0] < all[1][0] + 360).map(q => q[1])); }
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const u = i * 10 - HALF + 5, v = j * 10 + 5, k = j * GW + i;
    if (!inside('city', u, v)) continue;
    const x = u + Math.sin(v / 210 + salt) * 46 + Math.sin(v / 83) * 14, y = v + Math.sin(u / 190 + salt * 2) * 46 + Math.sin(u / 71) * 14;
    let d1 = 1e9, d2 = 1e9, s1 = 0, s2 = 0;
    for (const q of few[Math.floor(j / TN) * (GW / TN) + Math.floor(i / TN)]) { const s = seeds[q], d = (s.u - x) ** 2 + (s.v - y) ** 2; if (d < d1) { d2 = d1; s2 = s1; d1 = d; s1 = q; } else if (d < d2) { d2 = d; s2 = q; } }
    const seam = (Math.sqrt(d2) - Math.sqrt(d1)) / 2, wide = 36 + rnd(Math.min(s1, s2), Math.max(s1, s2), salt) * 16, w = toWay(u, v), s = seeds[s1], r = Math.abs(v - river(u)), keep = inside('citadel', u, v);
    let kind = seam < wide ? 'lane' : OF[s.kind];
    if (kind === 'garden' && seam > 90 + Math.sin(u / 37) * 14 + Math.sin(v / 29) * 12) kind = seam > 122 + Math.sin(u / 37) * 14 + Math.sin(v / 29) * 12 ? 'pond' : 'bank';
    if (!inside('city', u, v, -120)) kind = 'lane';
    if (!keep && inside('citadel', u, v, 120)) kind = 'lane';
    if (keep) { if ((u / 860) ** 2 + ((v - 5900) / 700) ** 2 < 1 || !inside('citadel', u, v, -80)) kind = 'court'; if (kind === 'lane' || OF[s.kind] !== 'pave' && kind !== 'court') kind = 'court'; }
    if (!keep) {
      for (const f of fountains) { const d = Math.hypot(u - f[0], (v - f[1]) * 1.2) + Math.sin(Math.atan2(v - f[1], u - f[0]) * 5 + salt) * 24; if (d < 330) kind = d < 210 ? 'star' : 'plaza'; }
      if (w < 88 && kind !== 'star') kind = 'road'; else if (w < 102 && kind !== 'star' && kind !== 'plaza') kind = 'kerb';
    }
    if (r < 72) kind = w < 100 || CROSS.some(q => Math.abs(q + Math.sin(v / 40) * 6 - u) < 62) ? 'bridge' : 'pond'; else if (r < 150 && kind !== 'road') kind = r < 90 ? 'bank' : 'lane';
    if (keep && Math.abs(u) < 70 && v < 6620) kind = 'carpet';
    floor[k] = CODE[kind];
    if (kind === 'pave') home[k] = 1;
  }

  // the walls: posts set close along the line, with a tower every so often
  const wall = (ring, post, tower, gap, big) => {
    const R = RING[ring], p = R.phase[side], where = a => { const q = reach(p, a) - 10 / R.rv; return [Math.cos(a) * R.ru * q, R.v + Math.sin(a) * R.rv * q]; };
    let last = null, n = 0;
    for (let a = FRONT; a < FRONT + Math.PI * 2; a += 0.0006) {
      const [u, v] = where(a);
      if (Math.abs(u) < gap && v < R.v) continue;
      if (last && Math.hypot(u - last[0], v - last[1]) < 42) continue;
      last = [u, v];
      if (n++ % 13 === 6) put('tower', u - 48, u + 48, v - 30, v + 30, tower); else put(post, u - 30, u + 30, v - 20, v + 20);
    }
    for (const s of [-1, 1]) put('tower', s * (gap + 46) - 48, s * (gap + 46) + 48, where(FRONT)[1] - 34, where(FRONT)[1] + 34, big);
  };
  wall('city', 'post', 0, 122, 1); wall('citadel', 'ipost', 1, 92, 1);

  // what is taken: `took` marks the part of each building that has to stay in sight
  const mark = (u0, u1, v0, v1) => { for (let j = Math.max(0, Math.floor(v0 / 10)); j < Math.min(GH, Math.ceil(v1 / 10)); j++) took.fill(1, j * GW + Math.max(0, Math.floor((u0 + HALF) / 10)), j * GW + Math.min(GW, Math.ceil((u1 + HALF) / 10))); };
  const taken = (u0, u1, v0, v1) => { for (let j = Math.floor(v0 / 10); j < Math.ceil(v1 / 10); j++) for (let i = Math.floor((u0 + HALF) / 10); i < Math.ceil((u1 + HALF) / 10); i++) if (took[j * GW + i]) return true; return false; };
  const sum = new Int32Array((GW + 1) * (GH + 1)); // how much of a box can be built on, at a glance
  for (let j = 0; j < GH; j++) for (let i = 0, row = 0; i < GW; i++) { row += home[j * GW + i]; sum[(j + 1) * (GW + 1) + i + 1] = sum[j * (GW + 1) + i + 1] + row; }
  const free = (u0, u1, v0, v1) => { const a = Math.floor((u0 + HALF) / 10), b = Math.ceil((u1 + HALF) / 10), p = Math.floor(v0 / 10), q = Math.ceil(v1 / 10); return a >= 0 && p >= 0 && b <= GW && q <= GH && sum[q * (GW + 1) + b] - sum[p * (GW + 1) + b] - sum[q * (GW + 1) + a] + sum[p * (GW + 1) + a] === (b - a) * (q - p); };
  const raise = (kind, u, foot, w, h, n, more) => { const [v0, v1] = span(foot, h - 36); put(kind, u - w / 2, u + w / 2, v0, v1, n, more); mark(u - w / 2, u + w / 2, v0, v1); };

  raise('keep', 0, c.dir < 0 ? 6610 : 7170, 600, 600, 0);
  for (const s of [-1, 1]) for (const v of [5620, 5860, 6100, 6340]) put('statue', s * (500 + (v % 480 ? 90 : 0)) - 27, s * (500 + (v % 480 ? 90 : 0)) + 27, v, v + 36, v % 480 ? 1 : 0);
  for (const f of fountains) put('fountain', f[0] - 72, f[0] + 72, f[1] - 36, f[1] + 36);
  const flags = standards.map(s => { // the hall at the back of its square, and the standard before it
    if (!s.hall) return [Math.round(s.u), Math.round(s.v), s.name];
    const [w, h] = HALLS[s.hall], foot = s.v - c.dir * -30;
    raise(s.hall, s.u, foot, w, h, 0);
    return [Math.round(s.u), Math.round(foot + c.dir * 100), s.name];
  });
  const kinds = ['barracks', 'temple', 'library', 'barracks', 'forge', 'arena', 'library', 'temple'];
  seeds.filter(s => s.kind === 'homes' && inside('city', s.u, s.v, -200) && rnd(s.u, s.v, 3) < 0.42).forEach((s, i) => { // a hall in the middle of some blocks, with houses all round it
    for (const kind of [kinds[i % kinds.length], 'barracks']) { const [w, h] = HALLS[kind]; for (let t = 0; t < 40; t++) { const u = s.u + (rnd(i, t, 5) - 0.5) * 260, foot = s.v + (rnd(i, t, 6) - 0.5) * 360, [a, b] = span(foot, h - 36); if (free(u - w / 2, u + w / 2, a, b) && !taken(u - w / 2, u + w / 2, a, b)) { raise(kind, u, foot, w, h, i % 2); return; } } }
  });
  for (let i = 0; i < 420; i++) { const u = (rnd(i, 1, salt) - 0.5) * HALF * 2, foot = rnd(i, 2, salt) * DEEP, [a, b] = span(foot, 336); if (free(u - 51, u + 51, a, b) && !taken(u - 51, u + 51, a, b)) raise('spire', u, foot, 102, 372, i % 4); }

  // market stalls, park trees and the plazas' furniture
  for (let v = 40; v < DEEP - 40; v += 84) for (let u = -HALF + 60; u < HALF - 60; u += 104) {
    let best = null, d = 1e9; for (const s of seeds) if (s.kind !== 'homes') { const q = Math.hypot(s.u - u, s.v - v); if (q < d) { d = q; best = s; } }
    if (!best || d > 420) continue;
    const a = u + (rnd(u, v, 7) - 0.5) * 24, b = v + (rnd(u, v, 8) - 0.5) * 20, k = KINDS[floor[cell(a, b)]], same = (w, h) => [[-w, -h], [w, -h], [-w, h], [w, h]].every(([p, q]) => KINDS[floor[cell(a + p, b + q)]] === k) && !taken(a - w, a + w, b - h, b + h);
    if (best.kind === 'market' && k === 'plaza' && Math.hypot(a - best.u, b - best.v) > 130 && same(50, 24)) put('stall', a - 45, a + 45, b - 18, b + 18, Math.floor(rnd(u, v, 9) * 8));
    else if (k === 'garden' && same(18, 14) && rnd(u, v, 10) < 0.8) put('tree', a - 15, a + 15, b - 12, b + 12, Math.floor(rnd(u, v, 11) * 3));
    else if (best.kind === 'square' && k === 'plaza' && d > 190 && same(30, 20) && rnd(u, v, 12) < 0.3) put('statue', a - 27, a + 27, b - 18, b + 18, Math.floor(rnd(u, v, 13) * 2));
  }
  for (const s of seeds) if (s.kind === 'square') put('fountain', s.u - 72, s.u + 72, s.v - 36, s.v + 36);

  // the houses: down the screen, along each row, every one set as close as it will go, and never the same shape as its neighbours
  const near = new Map(); // shapes already put up, by patches of 160
  for (const gaps of [false, true]) for (let r = 0; r < DEEP / 10; r++) { // everything with a shape of its own first, the little ones into what is left
    const foot = c.dir < 0 ? DEEP - r * 10 : r * 10;
    for (let u = -HALF + 40; u < HALF - 40;) {
      const n = Math.floor(rnd(u, foot, salt) * 1e6), pi = Math.floor(u / 160), pj = Math.floor(foot / 160), by = {};
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of near.get(key(pi + i + 50, pj + j + 5)) ?? []) if (Math.hypot(q[0] - u, q[1] - foot) < 260) by[q[2]] = (by[q[2]] ?? 0) + 1;
      // the shapes least seen round here come first
      const wants = SHAPES.map(([t, w0, w1, h0, h1], k) => ({ t, w: w0 + ((n >> k) % (w1 - w0 + 1)), h: h0 + ((n >> (k + 3)) % (h1 - h0 + 1)), rank: (by[t] ?? 0) * 10 + rnd(n, k, 61) })).sort((a, b) => a.rank - b.rank);
      if (gaps) wants.splice(0, wants.length, ...[['hut', 13, 22], ['aframe', 13, 22], ['tower', 11, 28], ['tent', 15, 20], ['stack', 13, 30], ['mushroom', 15, 24], ['shell', 15, 22], ['glass', 15, 22]].map(([t, w, h], k) => ({ t, w, h, rank: (by[t] ?? 0) + rnd(n, k, 62) * 3 })).sort((a, b) => a.rank - b.rank), ...[{ t: 'aframe', w: 11, h: 18 }, { t: 'hut', w: 11, h: 24 }, { t: 'stack', w: 11, h: 26 }].sort((a, b) => (by[a.t] ?? 0) - (by[b.t] ?? 0)));
      let step = 10;
      for (const { t, w, h } of wants) {
        if (t === 'tower' && by.tower) continue; // one spire to a neighbourhood
        const wide = w * 6, [a, b] = span(foot, 48), [p, q] = span(foot, 48 + (n >> 3) % 20); // every plot is as deep as every other: height goes up, not back
        if (!free(u + 12, u + wide - 12, a + 12, b - 12) || taken(u + 12, u + wide - 12, p, q)) continue;
        put('house', u, u + wide, a, b, n, { w, h, t });
        (near.get(key(pi + 50, pj + 5)) ?? near.set(key(pi + 50, pj + 5), []).get(key(pi + 50, pj + 5))).push([u, foot, t]);
        mark(u + 12, u + wide - 12, p, q);
        step = Math.max(30, wide - 18);
        break;
      }
      u += step;
    }
  }
  for (let v = 30; v < DEEP; v += 40) for (let u = -HALF; u < HALF; u += 40) if (rnd(u, v, 14) < 0.7 && free(u - 20, u + 20, v - 20, v + 20) && !taken(u - 20, u + 20, v - 20, v + 20)) { put('tree', u - 15, u + 15, v - 12, v + 12, Math.floor(rnd(u, v, 15) * 3)); mark(u - 20, u + 20, v - 20, v + 20); } // whatever is left over is somebody's garden

  const squares = new Map();
  const index = b => { for (let i = Math.floor((b.x0 - 10) / SQ); i <= Math.floor((b.x1 + 10) / SQ); i++) for (let j = Math.floor((b.y0 - 10) / SQ); j <= Math.floor((b.y1 + 10) / SQ); j++) (squares.get(key(i, j)) ?? squares.set(key(i, j), []).get(key(i, j))).push(b); };
  list.forEach(index);
  const shutOut = (u, v, pad = 0) => { const [x, y] = [c.x + u, c.gate + c.dir * v]; return hit(squares, x, y, pad) || u < -HALF || u >= HALF || v < 0 || v >= DEEP || floor[cell(u, v)] === CODE.pond; };
  // lamps along the kerbs
  for (let v = 90; v < DEEP - 60; v += 130) for (let u = -HALF + 90; u < HALF - 90; u += 130) for (let t = 0; t < 6; t++) {
    const a = u + (rnd(u, v, 20 + t) - 0.5) * 110, b = v + (rnd(u, v, 30 + t) - 0.5) * 110, k = KINDS[floor[cell(a, b)]];
    if ((k !== 'lane' && k !== 'court') || shutOut(a, b, 12) || shutOut(a + 60, b, 6) && shutOut(a - 60, b, 6) || !(shutOut(a + 30, b, 4) || shutOut(a - 30, b, 4))) continue;
    put('lamp', a - 9, a + 9, b - 7, b + 7); index(list.at(-1)); break;
  }
  // the ways people walk, to and fro, and the corners soldiers come round
  const walks = [], streets = [];
  for (let v = 100; v < DEEP - 60; v += 110) for (let u = -HALF + 60; u < HALF - 60; u += 110) {
    const a = u + (rnd(u, v, 41) - 0.5) * 80, b = v + (rnd(u, v, 42) - 0.5) * 80;
    if (!inside('city', a, b, -60) || shutOut(a, b, 14)) continue;
    if (rnd(u, v, 43) < 0.3 && !inside('citadel', a, b, 60) && !shutOut(a - 24, b, 6) && !shutOut(a + 24, b, 6)) streets.push([Math.round(a), Math.round(b)]);
    let long = 0, dir = 0;
    for (let k = 0; k < 8; k++) { let q = 0; while (q < 420 && !shutOut(a + Math.cos(k * 0.785) * (q + 20), b + Math.sin(k * 0.785) * (q + 20), 12)) q += 20; if (q > long) { long = q; dir = k * 0.785; } }
    if (long > 90) { const [x0, y0] = at(side, a, b), [x1, y1] = at(side, a + Math.cos(dir) * long, b + Math.sin(dir) * long); walks.push({ n: walks.length, x0, y0, x1, y1, long }); }
  }
  return { list, floor, squares, standards: flags, fountains, streets, walks };
}
function hit(squares, x, y, pad = 0) {
  for (const b of squares.get(key(Math.floor(x / SQ), Math.floor(y / SQ))) ?? []) if (x > b.x0 - 8 - pad && x < b.x1 + 8 + pad && y > b.y0 - 4 - pad && y < b.y1 + 6 + pad) return true;
  return false;
}

const built = {};
/** A city's whole plan: { list, standards: [u, v, name], fountains, streets, walks, ... }. */
export const town = side => (built[side] ??= build(side));
export const STANDARD_COUNT = 5;
/** What is underfoot at (u, v) in a city, or null outside it. */
export const ground = (side, u, v) => { if (u < -HALF || u >= HALF || v < 0 || v >= DEEP) return null; const k = town(side).floor[Math.floor(v / 10) * GW + Math.floor((u + HALF) / 10)]; return k ? KINDS[k] : null; };

/** Everything of a city whose foot may be in this stretch of the world. */
export function standingIn(side, x0, y0, x1, y1) {
  const out = new Set(), { squares } = town(side);
  for (let i = Math.floor(x0 / SQ); i <= Math.floor(x1 / SQ); i++) for (let j = Math.floor(y0 / SQ); j <= Math.floor(y1 / SQ); j++) for (const b of squares.get(key(i, j)) ?? []) out.add(b);
  return out;
}
/** Is a wall, a building, water or a shut gate at (x, y)? `shut(side, gate)` says which gates are barred. */
export function solid(x, y, shut) {
  const c = cityAt(x, y, 60);
  if (!c) return false;
  if (hit(town(c.side).squares, x, y) || ground(c.side, c.u, c.v) === 'pond') return true;
  if (shut) for (const [name, [u0, u1, v0, v1]] of Object.entries(GATE)) if (c.u > u0 - 6 && c.u < u1 + 6 && c.v > v0 - 6 && c.v < v1 + 6 && shut(c.side, name)) return true;
  return false;
}
