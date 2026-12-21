// The two cities at war on Empyrean: AURELIA in the light and CINDERHOLD in the fire, face to face across the front.
// A place in a city is (u, v): u across from its main gate, v inward from it. No drawing, no input.
//
// They grew, the way Gloamhold did: the outline is a wandering line, roads and lanes wander wherever people happened to
// build, a river goes where it likes, and houses fill what is between them shoulder to shoulder and back to back.
// Each city has a plan of its own, worked out from a fixed seed the first time anybody comes near (so it is the same for everybody).

export const HALF = 4800, DEEP = 8000; // as planned; on the ground everything is SIZE times that, so the buildings tower over whoever walks among them
export const SIZE = 1.5;
export const BULK = 4 / 3; // and the buildings themselves are bigger again than their streets
const big = v => Math.round(v * BULK);
export const CITIES = {
  up: { name: 'AURELIA', what: 'THE CITY OF LIGHT', x: 9800, gate: 13000, dir: -1 },
  down: { name: 'CINDERHOLD', what: 'THE CITY OF FIRE', x: 9800, gate: 17000, dir: 1 },
};
export const SIDES = ['up', 'down'];
export const other = side => (side === 'up' ? 'down' : 'up');
export const at = (side, u, v) => { const c = CITIES[side]; return [c.x + u * SIZE, c.gate + c.dir * v * SIZE]; };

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
  pad /= SIZE;
  for (const side of SIDES) {
    const c = CITIES[side], u = (x - c.x) / SIZE, v = (y - c.gate) * c.dir / SIZE;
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
const HALLS = { hive: [504, 432], conch: [576, 444], mawhall: [516, 468], ringtower: [360, 528], library: [336, 228], temple: [384, 312], forge: [384, 276], arena: [420, 300], barracks: [270, 174], spire: [102, 372], landmark: [258, 440] };
for (const k in HALLS) HALLS[k] = HALLS[k].map(big);

// the small buildings: shape, how wide and how tall it may be (in squares of 6)
const SHAPES = [['hut', 13, 21, 22, 30], ['long', 23, 33, 20, 24], ['tower', 11, 15, 36, 50], ['aframe', 17, 25, 24, 34], ['stack', 17, 23, 34, 46], ['court', 21, 29, 30, 36], ['glass', 19, 27, 24, 30], ['works', 23, 29, 28, 34], ['shell', 19, 25, 26, 32], ['steps', 21, 29, 28, 36], ['mushroom', 19, 27, 26, 34], ['arch', 23, 31, 24, 32], ['pods', 19, 27, 34, 44], ['crystal', 19, 27, 30, 46], ['barrel', 27, 35, 24, 28], ['pyramid', 21, 31, 24, 32], ['igloo', 23, 33, 22, 26], ['stilts', 21, 29, 30, 40], ['disks', 17, 27, 36, 48], ['horn', 19, 27, 32, 46], ['garden', 23, 35, 30, 34], ['mound', 23, 33, 22, 26], ['ribs', 23, 29, 26, 34], ['tilt', 21, 27, 30, 40], ['bell', 17, 25, 28, 36]];

function build(side) {
  const c = CITIES[side], salt = side === 'up' ? 11 : 47, floor = new Uint8Array(GW * GH), home = new Uint8Array(GW * GH), took = new Uint8Array(GW * GH), list = [], inside = (r, u, v, pad) => within(r, side, u, v, pad);
  const cell = (u, v) => Math.floor(v / 10) * GW + Math.floor((u + HALF) / 10);
  const put = (kind, u0, u1, v0, v1, n = 0, more) => { const [x0, a] = at(side, u0, v0), [x1, b] = at(side, u1, v1); list.push({ id: list.length, side, kind, n, x0, x1, y0: Math.min(a, b), y1: Math.max(a, b), x: (x0 + x1) / 2, y: Math.max(a, b), ...more }); };
  const span = (foot, tall) => (c.dir < 0 ? [foot, foot + tall] : [foot - tall, foot]); // the stretch of v a thing with its foot here covers on the screen

  // the plan, grown the way Gloamhold was drawn: a few roads that wander, lanes wherever people happened to build,
  // dead ends, open squares of no particular shape, and a river that goes where it likes
  let die = 0;
  const roll = (a = 0, b = 1) => a + rnd(++die, 977, salt) * (b - a);
  const dRoad = new Float32Array(GW * GH).fill(999), dRiver = new Float32Array(GW * GH).fill(999);
  const stroke = (grid, pts, half) => { // how far every spot near this line is from its edge
    for (let k = 1; k < pts.length; k++) {
      const [ax, ay] = pts[k - 1], [bx, by] = pts[k], dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy || 1, pad = half + 110;
      for (let j = Math.max(0, Math.floor((Math.min(ay, by) - pad) / 10)); j < Math.min(GH, Math.ceil((Math.max(ay, by) + pad) / 10)); j++) for (let i = Math.max(0, Math.floor((Math.min(ax, bx) - pad + HALF) / 10)); i < Math.min(GW, Math.ceil((Math.max(ax, bx) + pad + HALF) / 10)); i++) {
        const x = i * 10 - HALF + 5, y = j * 10 + 5, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len)), d = Math.hypot(x - ax - dx * t, y - ay - dy * t) - half, c = j * GW + i;
        if (d < grid[c]) grid[c] = d;
      }
    }
  };
  /** A way from a to b that never goes straight. */
  const stray = (a, b, loose = 0.22) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(len / 620)), pts = [a];
    for (let k = 1; k < n; k++) { const t = k / n, off = roll(-1, 1) * Math.min(420, len * loose); pts.push([a[0] + (b[0] - a[0]) * t - (b[1] - a[1]) / len * off, a[1] + (b[1] - a[1]) * t + (b[0] - a[0]) / len * off]); }
    pts.push(b);
    return curve(pts);
  };

  // the rivers first: how many, where they come in, where they leave and how wide they run are all anybody's guess
  const water = [], rim = a => [Math.cos(a) * HALF * 1.05, DEEP / 2 + Math.sin(a) * DEEP / 2 * 1.05];
  for (let n = 2; n > 0; n--) {
    const from = roll(0, 6.3), wet = stray(rim(from), rim(from + roll(1.6, 4.7)), 0.4), wide = roll(130, 210);
    stroke(dRiver, wet, wide);
    water.push(...wet);
  }
  const nearRiver = (u, v) => { let d = 1e9; for (const p of water) d = Math.min(d, Math.hypot(p[0] - u, p[1] - v)); return d; };
  const dry = (u, v) => { for (let k = 0; k < 60 && nearRiver(u, v) < 560; k++) { u += roll(-260, 260); v += roll(-260, 260); if (!inside('city', u, v, -450) || inside('citadel', u, v, 250)) { u *= 0.9; v = Math.max(700, Math.min(4900, v)); } } return [u, v]; };

  const way = curve(AVENUE[side].map(([u, v], k, all) => (k > 1 && k < all.length - 2 ? [u + roll(-520, 520), v + roll(-260, 260)] : [u, v])));
  const fountains = [way[48], way[144]].map(p => p.map(Math.round));
  stroke(dRoad, way, 95);

  const seeds = [], place = (kind, u, v, r) => { const [a, b] = dry(u, v), s = { kind, u: a, v: b, r }; seeds.push(s); return s; };
  const standards = WANTED[side].map(([u, v, name, hall]) => Object.assign(place(hall ? 'hall' : 'market', u + roll(-350, 350), v + roll(-350, 350), 330), { hall, name }));
  for (const [kind, u, v] of OPEN[side]) place(kind, u + roll(-500, 500), v + roll(-400, 400), kind === 'garden' ? roll(380, 560) : roll(250, 340));

  // roads: from the avenue to every standard, from there on to the wall, and a ragged ring round the middle
  const nodes = way.filter((p, k) => k % 12 === 6 && p[1] > 300 && p[1] < 4700), roads = [way];
  const dCross = new Float32Array(GW * GH).fill(999); // the roads that matter enough to be carried over a river
  const road = (pts, half) => { stroke(dRoad, pts, half); if (half > 30) stroke(dCross, pts, half); roads.push(pts); for (let k = 8; k < pts.length; k += 10) if (inside('city', pts[k][0], pts[k][1], -200) && !inside('citadel', pts[k][0], pts[k][1], 100)) nodes.push(pts[k]); };
  const closest = p => nodes.reduce((best, q) => (Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(best[0] - p[0], best[1] - p[1]) ? q : best));
  stroke(dCross, way, 95);
  for (const s of seeds) road(stray(closest([s.u, s.v]), [s.u, s.v]), s.name ? 52 : 36);
  for (let k = 0; k < 7; k++) { const a = k * 0.9 + roll(-0.25, 0.25), end = [Math.cos(a) * HALF * 0.93, DEEP / 2 + Math.sin(a) * DEEP / 2 * 0.93]; if (!inside('citadel', end[0], end[1], 300) && !(end[1] < 500)) road(stray(closest(end), end), 42); }
  const ring = []; for (let k = 0; k < 11; k++) { const a = k / 11 * Math.PI * 2, q = roll(0.42, 0.74); ring.push([Math.cos(a) * HALF * q, 3000 + Math.sin(a) * 2300 * q]); }
  road(curve([...ring, ring[0]]), 44);
  // and then everybody else's lanes, off whatever was there already
  for (let k = 0, made = 0; k < 600 && made < 34; k++) { // each one sets off into whatever has no way through it yet
    const to = [roll(-HALF, HALF), roll(200, DEEP - 200)], at0 = v2 => dRoad[cell(v2[0], v2[1])];
    if (!inside('city', to[0], to[1], -200) || inside('citadel', to[0], to[1], 130) || at0(to) < 210) continue;
    let [u, v] = closest(to), a = Math.atan2(to[1] - v, to[0] - u);
    const pts = [[u, v]];
    for (let step = 0; step < 7; step++) {
      a += roll(-0.6, 0.6); u += Math.cos(a) * roll(190, 300); v += Math.sin(a) * roll(190, 300);
      if (!inside('city', u, v, -150) || inside('citadel', u, v, 130)) break;
      pts.push([u, v]);
      if (step > 1 && at0([u, v]) < 90) break; // it has come out on another road
    }
    if (pts.length > 2) { road(curve(pts), 24); made++; }
  }

  const OF = { hall: 'plaza', market: 'plaza', square: 'plaza', garden: 'garden' };
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const u = i * 10 - HALF + 5, v = j * 10 + 5, k = j * GW + i;
    if (!inside('city', u, v)) continue;
    const keep = inside('citadel', u, v), dr = dRoad[k] + Math.sin(u / 61 + v / 97) * 7, wat = dRiver[k] + Math.sin(u / 53) * 9 + Math.sin(v / 41) * 9;
    let kind = 'pave';
    for (const s of seeds) if (Math.abs(s.u - u) < 700 && Math.abs(s.v - v) < 700) {
      const a = Math.atan2(v - s.v, u - s.u), d = Math.hypot(u - s.u, v - s.v) - s.r * (1 + Math.sin(a * 3 + s.u) * 0.2 + Math.sin(a * 5 + s.v) * 0.13);
      if (d < 0) kind = s.kind === 'garden' && d < -200 ? (d < -240 ? 'pond' : 'bank') : OF[s.kind];
    }
    if (!inside('city', u, v, -120)) kind = 'lane';
    if (!keep && inside('citadel', u, v, 120)) kind = 'lane';
    if (keep) kind = (u / 860) ** 2 + ((v - 5900) / 700) ** 2 < 1 || !inside('citadel', u, v, -80) || dr < 18 ? 'court' : 'pave';
    if (!keep) {
      for (const f of fountains) { const d = Math.hypot(u - f[0], (v - f[1]) * 1.2) + Math.sin(Math.atan2(v - f[1], u - f[0]) * 5 + salt) * 24; if (d < 330) kind = d < 210 ? 'star' : 'plaza'; }
      if (kind !== 'star' && kind !== 'plaza') { if (dr < 0) kind = 'road'; else if (dr < 18 && kind !== 'plaza') kind = 'kerb'; }
    }
    if (keep) { /* no water inside the citadel */ } else if (wat < 0) kind = dCross[k] < 18 ? 'bridge' : 'pond'; else if (wat < 60 && kind !== 'road') kind = wat < 26 ? 'bank' : 'lane';
    if (keep && Math.abs(u) < 70 && v < 6620) kind = 'carpet';
    floor[k] = CODE[kind];
    if (kind === 'pave' || kind === 'kerb') home[k] = 1; // fronts may stand right on the pavement
  }
  // somewhere in each neighbourhood, a middle for a great hall to stand in
  for (let i = 0; i < 260; i++) { const u = roll(-HALF, HALF), v = roll(0, DEEP); if (inside('city', u, v, -250) && !inside('citadel', u, v, 250) && seeds.every(s => Math.hypot(s.u - u, s.v - v) > 520)) seeds.push({ u, v, kind: 'homes' }); }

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
  const shrink = ([a, b]) => [a + 6, b - 6];
  const raise = (kind, u, foot, w, h, n, more) => { const [v0, v1] = span(foot, h - 36); put(kind, u - w / 2, u + w / 2, v0, v1, n, more); mark(u - w / 2, u + w / 2, v0, v1); };

  raise('keep', 0, c.dir < 0 ? 6610 : 7170, big(600), big(600), 0);
  for (const s of [-1, 1]) for (const v of [5620, 5860, 6100, 6340]) put('statue', s * (500 + (v % 480 ? 90 : 0)) - 27, s * (500 + (v % 480 ? 90 : 0)) + 27, v, v + 36, v % 480 ? 1 : 0);
  for (const f of fountains) put('fountain', f[0] - 72, f[0] + 72, f[1] - 36, f[1] + 36);
  const flags = standards.map(s => { // the hall at the back of its square, and the standard before it
    if (!s.hall) return [Math.round(s.u), Math.round(s.v), s.name];
    const [w, h] = HALLS[s.hall], foot = s.v - c.dir * -30;
    raise(s.hall, s.u, foot, w, h, 0);
    return [Math.round(s.u), Math.round(foot + c.dir * 100), s.name];
  });
  // the great odd buildings, wherever a block is big enough to take one
  const front = []; // the great ones, so nothing is put where it would stand over their faces
  const tallest = [];
  const blocks = (u0, u1, foot, tall) => front.some(([a, b, y]) => u1 > a && u0 < b && c.dir * foot > y && c.dir * foot - tall < y - 40);
  for (let i = 0, made = 0; i < 60000 && made < 9; i++) { // the landmarks: clock towers, domes and belfries, well apart, to steer by
    const [w, h] = HALLS.landmark, u = roll(-HALF, HALF), foot = roll(0, DEEP), [a, b] = span(foot, 220);
    if (tallest.some(([p, q]) => Math.hypot(p - u, q - foot) < 1900) || !free(u - w / 2, u + w / 2, a, b) || taken(u - w / 2, u + w / 2, ...span(foot, h - 36))) continue;
    raise('landmark', u, foot, w, h, made % 3); front.push([u - w / 2 + 40, u + w / 2 - 40, c.dir * foot]); tallest.push([u, foot]); made++;
  }
  const GREAT = ['mawhall', 'conch', 'hive', 'ringtower'];
  for (let i = 0, made = 0; i < 60000 && made < 16; i++) {
    const kind = GREAT[made % 4], [w, h] = HALLS[kind], u = roll(-HALF, HALF), foot = roll(0, DEEP), [a, b] = span(foot, Math.min(h - 36, 200));
    if (free(u - w / 2, u + w / 2, a, b) && !taken(u - w / 2, u + w / 2, ...span(foot, h - 36))) { raise(kind, u, foot, w, h, Math.floor(made / 4)); front.push([u - w / 2 + 40, u + w / 2 - 40, c.dir * foot]); mark(u - w * 0.4, u + w * 0.4, ...[...span(foot, -170)].sort((p, q) => p - q)); made++; }
  }
  // stairs down: a few in every city, with nothing standing over them
  for (let i = 0, made = 0; i < 6000 && made < 9; i++) {
    const u = roll(-HALF, HALF), foot = roll(0, DEEP), [a, b] = span(foot, 130);
    if (!free(u - 80, u + 80, a, b) || taken(u - 80, u + 80, a, b) || list.some(q => q.kind === 'hole' && Math.hypot((q.x - c.x) / SIZE - u, (q.y - c.gate) * c.dir / SIZE - foot) < 1500)) continue;
    raise('hole', u, foot, big(120), big(96), 0, { air: true }); front.push([u - 70, u + 70, c.dir * foot]); made++;
  }
  const kinds = ['barracks', 'temple', 'library', 'barracks', 'forge', 'arena', 'library', 'temple'];
  seeds.filter(s => s.kind === 'homes' && inside('city', s.u, s.v, -200) && rnd(s.u, s.v, 3) < 0.42).forEach((s, i) => { // a hall in the middle of some blocks, with houses all round it
    for (const kind of [kinds[i % kinds.length], 'barracks']) { const [w, h] = HALLS[kind]; for (let t = 0; t < 40; t++) { const u = s.u + (rnd(i, t, 5) - 0.5) * 260, foot = s.v + (rnd(i, t, 6) - 0.5) * 360, [a, b] = span(foot, h - 36); if (!blocks(u - w / 2, u + w / 2, foot, h) && free(u - w / 2, u + w / 2, a, b) && !taken(u - w / 2, u + w / 2, a, b)) { raise(kind, u, foot, w, h, i % 2); return; } } }
  });
  for (let i = 0; i < 420; i++) { const u = (rnd(i, 1, salt) - 0.5) * HALF * 2, foot = rnd(i, 2, salt) * DEEP, [a, b] = span(foot, 336); if (!blocks(u - 51, u + 51, foot, 372) && free(u - 51, u + 51, a, b) && !taken(u - 51, u + 51, a, b)) raise('spire', u, foot, 102, 372, i % 4); }

  // market stalls, park trees and the plazas' furniture
  for (let v = 40; v < DEEP - 40; v += 130) for (let u = -HALF + 60; u < HALF - 60; u += 168) {
    let best = null, d = 1e9; for (const s of seeds) if (s.kind !== 'homes') { const q = Math.hypot(s.u - u, s.v - v); if (q < d) { d = q; best = s; } }
    if (!best || d > 420) continue;
    const a = u + (rnd(u, v, 7) - 0.5) * 24, b = v + (rnd(u, v, 8) - 0.5) * 20, k = KINDS[floor[cell(a, b)]], same = (w, h) => [[-w, -h], [w, -h], [-w, h], [w, h]].every(([p, q]) => KINDS[floor[cell(a + p, b + q)]] === k) && !taken(a - w, a + w, b - h, b + h);
    if (best.kind === 'market' && k === 'plaza' && Math.hypot(a - best.u, b - best.v) > 130 && same(50, 24)) put('stall', a - 45, a + 45, b - 18, b + 18, Math.floor(rnd(u, v, 9) * 8));
    else if (k === 'garden' && same(18, 14) && rnd(u, v, 10) < 0.8) put('tree', a - 15, a + 15, b - 12, b + 12, Math.floor(rnd(u, v, 11) * 3));
    else if (best.kind === 'square' && k === 'plaza' && d > 190 && same(30, 20) && rnd(u, v, 12) < 0.3) put('statue', a - 27, a + 27, b - 18, b + 18, Math.floor(rnd(u, v, 13) * 2));
  }
  for (const s of seeds) if (s.kind === 'square') put('fountain', s.u - 72, s.u + 72, s.v - 36, s.v + 36);

  // the houses: terraces that face the streets, row behind row, with an alley every few doors. Each quarter of the
  // city has its own stone, its own roofs and its own way of building, so it reads as a town and not a heap
  const QUARTERS = [['hut', 'long', 'shop', 'aframe'], ['stack', 'tower', 'long', 'steps'], ['court', 'gatehouse', 'shop', 'long'], ['works', 'barrel', 'long', 'mill'], ['glass', 'bell', 'stack', 'shop'], ['hut', 'mound', 'garden', 'aframe']];
  const ODDITIES = ['mushroom', 'shell', 'pods', 'crystal', 'pyramid', 'igloo', 'disks', 'horn', 'arch', 'stilts', 'ribs', 'tent', 'tilt'];
  const quarter = (u, v) => { const qu = Math.floor((u + HALF + Math.sin(v / 380) * 260) / 1150), qv = Math.floor((v + Math.sin(u / 330) * 240) / 1150), q = k => rnd(qu + 40, qv + 40, salt + k);
    return { kinds: QUARTERS[Math.floor(q(1) * QUARTERS.length)], tint: Math.floor(q(2) * 5), roof: Math.floor(q(3) * 5) }; };
  const size = Object.fromEntries(SHAPES.map(s => [s[0], s]));
  const house = (u, foot, tries = 4) => {
    if (u < -HALF + 40 || u > HALF - 130 || foot < 40 || foot > DEEP - 40 || !free(u + 16, u + 72, ...shrink(span(foot, 56))) || taken(u + 16, u + 72, ...span(foot, 56))) return 0;
    const n = Math.floor(rnd(u, foot, salt) * 1e6), q = quarter(u, foot);
    for (let k = 0; k < tries; k++) {
      const odd = rnd(n, k, 62) < 0.12, t = odd ? ODDITIES[(n + k) % ODDITIES.length] : q.kinds[(n + k) % q.kinds.length];
      const [, w0, w1, h0, h1] = size[t] ?? [t, 15, 21, 22, 30];
      const w = k > 1 ? 11 + (n % 5) : w0 + (n >> k) % (w1 - w0 + 1), h = Math.min(t === 'tower' ? 38 : 30, k > 1 ? 20 + (n % 8) : h0 + (n >> (k + 3)) % (h1 - h0 + 1));
      const wide = big(w * 6), tall = big(h * 6), [a, b] = span(foot, 56), [p, r] = span(foot, Math.max(60, Math.round(tall * 0.52)));
      if (blocks(u, u + wide, foot, tall)) continue;
      if (!free(u + 16, u + wide - 16, ...shrink(span(foot, Math.min(tall - 48, 96)))) || taken(u + 16, u + wide - 16, p, r)) continue;
      put('house', u, u + wide, a, b, n, { w, h, t, tint: q.tint, roof: q.roof });
      mark(u + 16, u + wide - 16, p, r);
      return wide;
    }
    return 0;
  };
  const street = new Set([CODE.road, CODE.kerb, CODE.plaza, CODE.star, CODE.yard]), below = (u, v) => floor[cell(u, v + c.dir * -24)];
  for (let row = 70, k = 0; row < DEEP - 40; row += 150, k++) { // long rows first, each on one line
    for (let u = -HALF + 40 + (k % 3) * 30, run = 0; u < HALF - 130;) {
      const foot = row + ((Math.floor(u / 900) + k) % 3 - 1) * 12, w = house(u, foot);
      if (!w) { u += 26; run = 0; continue; }
      u += w + 2;
      if (++run > 2 + (rnd(u, row, 63) * 4 | 0)) { u += 58; run = 0; }
    }
  }
  for (let v = 40; v < DEEP - 40; v += 20) for (let u = -HALF + 40; u < HALF - 130;) { // then the fronts still open along the pavements
    if (floor[cell(u + 40, v)] === CODE.pave && street.has(below(u + 40, v))) { const w = house(u, v); if (w) { u += w + 2; continue; } }
    u += 30;
  }
  for (let t0 = 0; t0 < 90000; t0++) house(Math.round(roll(-HALF + 40, HALF - 130)), Math.round(roll(40, DEEP - 40)), 3); // and whatever room is left
  for (let v = 30; v < DEEP; v += 40) for (let u = -HALF; u < HALF; u += 40) if (rnd(u, v, 14) < 0.07 && free(u - 20, u + 20, v - 20, v + 20) && !taken(u - 20, u + 20, v - 20, v + 20)) { put('tree', u - 15, u + 15, v - 12, v + 12, Math.floor(rnd(u, v, 15) * 3)); mark(u - 20, u + 20, v - 20, v + 20); }
  for (let i = 0, made = 0; side === 'up' && i < 3000 && made < 40; i++) { // only over the city of light: homes on rocks that hang over the empty land outside its walls
    const u = roll(-HALF - 1300, HALF + 1300), v = roll(700, DEEP + 300);
    if (within('city', side, u, v, 500) || list.some(b => b.kind === 'skyisle' && Math.hypot((b.x - c.x) / SIZE - u, (b.y - c.gate) * c.dir / SIZE - v) < 520)) continue;
    put('skyisle', u - 150, u + 150, v - 20, v + 20, Math.floor(roll(0, 4)), { air: true }); made++;
  }
  for (let k = 8; k < water.length - 6; k += 5) { // and homes that float on the river
    const [u, v] = water[k];
    if (inside('city', u, v, -200) && !inside('citadel', u, v, 320) && KINDS[floor[cell(u, v)]] === 'pond' && dRoad[cell(u, v)] > 90 && !list.some(b => b.kind === 'barge' && Math.hypot((b.x - c.x) / SIZE - u, (b.y - c.gate) * c.dir / SIZE - v) < 640)) put('barge', u - 120, u + 120, v - 20, v + 20, Math.floor(roll(0, 4)), { air: true });
  }

  const squares = new Map();
  const index = b => { for (let i = Math.floor((b.x0 - 10) / SQ); i <= Math.floor((b.x1 + 10) / SQ); i++) for (let j = Math.floor((b.y0 - 10) / SQ); j <= Math.floor((b.y1 + 10) / SQ); j++) (squares.get(key(i, j)) ?? squares.set(key(i, j), []).get(key(i, j))).push(b); };
  list.forEach(index);
  const shutOut = (u, v, pad = 0) => { const [x, y] = at(side, u, v); return hit(squares, x, y, pad * SIZE) || u < -HALF || u >= HALF || v < 0 || v >= DEEP || floor[cell(u, v)] === CODE.pond; };
  // lamps along the kerbs
  for (let v = 90; v < DEEP - 60; v += 290) for (let u = -HALF + 90; u < HALF - 90; u += 290) for (let t = 0; t < 6; t++) {
    const a = u + (rnd(u, v, 20 + t) - 0.5) * 110, b = v + (rnd(u, v, 30 + t) - 0.5) * 110, k = KINDS[floor[cell(a, b)]];
    if ((k !== 'kerb' && k !== 'court') || shutOut(a, b, 12) || shutOut(a + 60, b, 6) && shutOut(a - 60, b, 6)) continue;
    put('lamp', a - 9, a + 9, b - 7, b + 7); index(list.at(-1)); break;
  }
  // barrels, crates, benches and barrows along the pavements (nobody is stopped by them)
  for (let v = 60; v < DEEP - 60; v += 76) for (let u = -HALF + 60; u < HALF - 60; u += 76) {
    const a = u + (rnd(u, v, 51) - 0.5) * 50, b = v + (rnd(u, v, 52) - 0.5) * 50, k = KINDS[floor[cell(a, b)]];
    if ((k !== 'kerb' && k !== 'pave') || rnd(u, v, 53) > (k === 'kerb' ? 0.2 : 0.07) || shutOut(a, b, 10) || !inside('city', a, b, -100)) continue;
    put('clutter', a - 24, a + 24, b - 9, b + 9, Math.floor(rnd(u, v, 54) * 8), { air: true }); index(list.at(-1));
  }
  for (let k = 14; k < way.length - 8; k += 13) { // bunting over the avenue
    const [u, v] = way[k];
    if (v < 200 || inside('citadel', u, v, 200) || fountains.some(f => Math.hypot(u - f[0], v - f[1]) < 420)) continue;
    put('bunting', u - 134, u + 134, v - 6, v + 6, k % 4, { air: true }); index(list.at(-1));
  }
  for (let v = 5400; v <= 6420; v += 170) for (const u of [-690, -240, 240, 690]) { // the citadel's court is gardened: rows of trees and flower tubs
    if (!inside('citadel', u, v, -160) || shutOut(u, v, 24)) continue;
    put(Math.abs(u) > 500 ? 'tree' : 'clutter', u - 24, u + 24, v - 9, v + 9, Math.abs(u) > 500 ? (v / 170 | 0) % 3 : 3, { air: true }); index(list.at(-1));
  }
  for (let v = 120; v < DEEP - 120; v += 170) for (let u = -HALF + 160; u < HALF - 160; u += 90) { // washing strung in the gaps between houses
    const floorAt = KINDS[floor[cell(u, v)]];
    if (floorAt !== 'pave' || rnd(u, v, 71) > 0.5 || taken(u - 30, u + 30, v - 20, v + 20) || !taken(u - 130, u - 90, v - 20, v + 20) || !taken(u + 90, u + 130, v - 20, v + 20)) continue;
    put('washing', u - 70, u + 70, v - 4, v + 4, Math.floor(rnd(u, v, 72) * 4), { air: true }); index(list.at(-1));
  }
  // the ways people walk, to and fro, and the corners soldiers come round
  const walks = [], streets = [];
  for (let v = 100; v < DEEP - 60; v += 110) for (let u = -HALF + 60; u < HALF - 60; u += 110) {
    const a = u + (rnd(u, v, 41) - 0.5) * 80, b = v + (rnd(u, v, 42) - 0.5) * 80;
    if (!inside('city', a, b, -60) || shutOut(a, b, 14)) continue;
    if (rnd(u, v, 43) < 0.3 && !inside('citadel', a, b, 60) && !shutOut(a - 24, b, 6) && !shutOut(a + 24, b, 6)) streets.push([Math.round(a), Math.round(b)]);
    let long = 0, dir = 0;
    for (let k = 0; k < 8; k++) { let q = 0; while (q < 420 && !shutOut(a + Math.cos(k * 0.785) * (q + 20), b + Math.sin(k * 0.785) * (q + 20), 12)) q += 20; if (q > long) { long = q; dir = k * 0.785; } }
    if (long > 90) { const [x0, y0] = at(side, a, b), [x1, y1] = at(side, a + Math.cos(dir) * long, b + Math.sin(dir) * long); walks.push({ n: walks.length, x0, y0, x1, y1, long: long * SIZE }); }
  }
  return { list, floor, squares, standards: flags, fountains, streets, walks };
}
function hit(squares, x, y, pad = 0) {
  for (const b of squares.get(key(Math.floor(x / SQ), Math.floor(y / SQ))) ?? []) if (!b.air && x > b.x0 - 8 - pad && x < b.x1 + 8 + pad && y > b.y0 - 4 - pad && y < b.y1 + 6 + pad) return true;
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
