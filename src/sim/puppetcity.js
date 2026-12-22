// THE PUPPET CITY of Empyrean: four walled districts, joined only by three great gates. A puppet guards each gate; cut
// its three strings and the gate swings open. The Grand Theatre, where the Puppet Master waits, is in the last
// district. No drawing, no input; the state is plain data.

/** One district is DW by DH; a dot of its picture is K of those. */
export const K = 5, DW = 400 * K, DH = 270 * K;
export const X0 = 15600, Y0 = 13650;
export const BOX = { x0: X0, y0: Y0, x1: X0 + DW * 2, y1: Y0 + DH * 2 };

// Each district's streets, [half width, points], in its picture's own dots (from -80,-54 to 320,216).
export const WAYS = [
  [[13, [[-14, 100], [44, 84], [104, 102], [168, 82], [254, 98]]], [9, [[78, -10], [72, 40], [88, 92]]], [9, [[166, 86], [150, 128], [156, 176]]]],
  [[9, [[-14, 76], [60, 72], [120, 84], [180, 78], [254, 88]]], [8, [[-14, 126], [50, 122], [110, 140], [180, 130], [254, 146]]], [7, [[100, -10], [92, 40], [104, 80]]]],
  [[26, [[-14, 96], [70, 92], [150, 102], [254, 90]]], [9, [[86, -10], [82, 40], [92, 80]]], [9, [[170, 100], [164, 140], [172, 176]]], [9, [[72, 100], [64, 140], [70, 176]]]],
  [[11, [[-14, 88], [60, 100], [120, 86], [190, 104], [254, 92]]], [7, [[118, -10], [126, 40], [118, 86]]], [7, [[60, 100], [74, 140], [62, 182]]], [7, [[184, 104], [168, 140], [178, 182]]], [12, [[120, 94], [120, 50]]]],
];
export const CANAL = [[-14, 100], [56, 96], [116, 112], [182, 104], [254, 118]];
export const BRIDGE = 152;

export const smooth = (l, n = 5) => { if (l.length < 2) return l; const o = []; for (let s = 0; s < l.length - 1; s++) { const a = l[Math.max(0, s - 1)], b = l[s], c = l[s + 1], e = l[Math.min(l.length - 1, s + 2)];
    for (let k = 0; k < n; k++) { const u = k / n; o.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * u * u * u))); } }
  o.push(l[l.length - 1]); return o; };
/** A street that leaves the picture runs well past its edge. */
const ext = l => { const go = (a, b) => { const q = 130 / (Math.hypot(a[0] - b[0], a[1] - b[1]) || 1); return [a[0] + (a[0] - b[0]) * q, a[1] + (a[1] - b[1]) * q]; }, n = l.length, edge = ([x, y]) => x < 0 || y < 0 || x > 240 || y > 170; return [...(edge(l[0]) ? [go(l[0], l[1])] : []), ...l, ...(edge(l[n - 1]) ? [go(l[n - 1], l[n - 2])] : [])]; };
// the last street of the fourth district is the theatre's own steps, and goes no further
export const streets = i => WAYS[i].map(([w, l], n) => [w, smooth(i === 3 && n === 4 ? l : ext(l), 6)]);
export const canal = () => smooth(ext(CANAL), 8);

/** Where each district's top left corner is: in by the bottom left, then round to the theatre at the top left. */
export const ORIGIN = [[X0, Y0 + DH], [X0 + DW, Y0 + DH], [X0 + DW, Y0], [X0, Y0]];
export const world = (i, x, y) => [ORIGIN[i][0] + (x + 80) * K, ORIGIN[i][1] + (y + 54) * K];
export const NAMES = ['LANTERN ROW', 'SAWDUST YARD', 'CINDER MARKET', 'THE THEATRE QUARTER'];
export const DOOR = world(3, 120, 62); // the Grand Theatre's

const segd = (x, y, [a, b], [c, d]) => { const dx = c - a, dy = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a - dx * t, y - b - dy * t); };
const near = (l, x, y) => Math.min(...l.slice(1).map((p, i) => segd(x, y, l[i], p)));
let cache = null;
const plan = () => (cache ??= { ways: [0, 1, 2, 3].map(streets), canal: canal() });

/** Where a street crosses a line of the wall: the y (or x) of the crossing. */
function cross(i, axis, at) {
  for (const [, l] of plan().ways[i]) for (let s = 1; s < l.length; s++) {
    const a = world(i, ...l[s - 1]), b = world(i, ...l[s]);
    if ((a[axis] - at) * (b[axis] - at) <= 0 && a[axis] !== b[axis]) return a[1 - axis] + (b[1 - axis] - a[1 - axis]) * (at - a[axis]) / (b[axis] - a[axis]);
  }
  return null;
}

let gates = null;
/** The three gates, and the way in (which is never shut). */
export function gateList() {
  if (gates) return gates;
  const make = (across, at, a, b, more) => {
    const axis = across ? 1 : 0, spots = [a, b].map(i => (i === null ? null : cross(i, axis, at))).filter(v => v !== null);
    const lo = Math.min(...spots), hi = Math.max(...spots), mid = (lo + hi) / 2;
    return { across, x: across ? mid : at, y: across ? at : mid, lo: lo - 90, hi: hi + 90, ...more };
  };
  gates = [
    make(false, X0 + DW, 0, 1, { name: 'THE HINGE', puppet: 'hinge', from: 0 }),
    make(true, Y0 + DH, 1, 2, { name: 'THE LONG MASK', puppet: 'longmask', from: 1 }),
    make(false, X0 + DW, 2, 3, { name: 'THE OLD MARIONETTE', puppet: 'marionette', from: 2 }),
    make(false, X0, 0, null, { name: 'THE WAY IN', from: null }),
  ];
  return gates;
}

export const inCity = (x, y) => x > BOX.x0 && x < BOX.x1 && y > BOX.y0 && y < BOX.y1;
const districtAt = (x, y) => (y >= Y0 + DH ? (x >= X0 + DW ? 1 : 0) : x >= X0 + DW ? 2 : 3);
const WALL = 45; // half the thickness of a wall

export function citySolid(ws, x, y) {
  const open = gateList().some((g, i) => {
    if (i < 3 && !ws.gates?.[i]) return false;
    const [along, over] = g.across ? [x, y - g.y] : [y, x - g.x];
    return along > g.lo && along < g.hi && Math.abs(over) < 130;
  });
  if (open) return false;
  const m = v => Math.min(Math.abs(x - v[0]), Math.abs(y - v[1]));
  if (!inCity(x, y)) return Math.abs(x - X0) < WALL && y > BOX.y0 - WALL && y < BOX.y1 + WALL;
  if (m([BOX.x0, BOX.y0]) < WALL || m([BOX.x1, BOX.y1]) < WALL || m([X0 + DW, Y0 + DH]) < WALL) return true;
  const i = districtAt(x, y), ax = (x - ORIGIN[i][0]) / K - 80, ay = (y - ORIGIN[i][1]) / K - 54, p = plan();
  if (i === 1 && near(p.canal, ax, ay) < 16 && Math.abs(ax - BRIDGE) > 9) return true;
  if (i === 1 && Math.abs(ax - BRIDGE) <= 9 && ay > 72 && ay < 148) return false;
  return !p.ways[i].some(([w, l]) => near(l, ax, ay) < w + 1);
}

/** A spot on a district's first street, where a teleport sets you down. */
export function districtStart(i) {
  const [, l] = plan().ways[i][0];
  const mid = l.map(q => world(i, ...q)).filter(([x, y]) => inCity(x, y) && districtAt(x, y) === i);
  return mid[Math.floor(mid.length / 3)].map(Math.round);
}

// ---- the gate puppets ----

export const CUT_TICKS = 70, SLAM_WARN = 55, SLAM_R = 75, WAKE = 620;
/** Points on the streets of the gate's own district, in order of how far you walk to them from the gate. */
function walk(g) {
  const i = g.from, step = 20, ws = { gates: [false, false, false] }, seen = new Set(), out = [];
  const open = (x, y) => districtAt(x, y) === i && inCity(x, y) && !citySolid(ws, x, y);
  const roomy = (x, y) => [[30, 0], [-30, 0], [0, 30], [0, -30]].every(([a, b]) => open(x + a, y + b));
  // the mouth: the open spot of this district nearest the gate
  let mouth = null;
  for (let a = -400; a <= 400; a += step) for (let b = -400; b <= 400; b += step) {
    const x = Math.round(g.x + a), y = Math.round(g.y + b), d = Math.hypot(a, b);
    if ((!mouth || d < mouth.d) && roomy(x, y)) mouth = { x, y, d };
  }
  const q = [[mouth.x, mouth.y, mouth.d]];
  seen.add(`${mouth.x},${mouth.y}`);
  for (let n = 0; n < q.length && q[n][2] < 1400; n++) {
    const [x, y, d] = q[n];
    if (roomy(x, y)) out.push({ x, y, d });
    for (const [a, b] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
      const k = `${x + a},${y + b}`;
      if (!seen.has(k) && open(x + a, y + b)) { seen.add(k); q.push([x + a, y + b, d + step]); }
    }
  }
  return out;
}
let guards = null;
export function guardList() {
  return (guards ??= gateList().slice(0, 3).map(g => {
    const spots = walk(g), taken = [];
    const at = d => {
      const free = spots.filter(p => taken.every(q => Math.hypot(p.x - q.x, p.y - q.y) > 130));
      const p = free.reduce((a, b) => (Math.abs(b.d - d) < Math.abs(a.d - d) ? b : a));
      taken.push(p);
      return { x: p.x, y: p.y };
    };
    return { ...at(160), name: g.name, puppet: g.puppet, pegs: [330, 500, 670].map(at), start: at(860) };
  }));
}
export const nextGuard = ws => [0, 1, 2].find(i => !ws.gates?.[i]) ?? null;
export const fill = ws => { ws.gates ??= ws.won ? [true, true, true] : [false, false, false]; ws.cut ??= [[false, false, false], [false, false, false], [false, false, false]]; };
export const gatesShut = ws => nextGuard(ws) !== null;

const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const say = (player, text) => { player.notice = text; player.noticeId++; };

/** One tick: the puppet that is awake slams where someone stands, and held E cuts its strings. */
export function cityTick(ws, out) {
  fill(ws);
  const i = nextGuard(ws);
  if (i === null) { ws.slam = null; return; }
  const g = guardList()[i], here = out.filter(p => !p.puppet && Math.hypot(p.x - g.x, p.y - g.y) < WAKE);
  if (!here.length) { ws.slam = null; ws.hold = null; return; }
  const slam = ws.slam;
  if (!slam) {
    const who = here[ws.clock % here.length];
    ws.slam = { x: Math.round(who.x), y: Math.round(who.y), t: -(SLAM_WARN + 45 - i * 8) };
  } else if (++slam.t >= 0) {
    for (const p of here) if (!p.hover?.on && Math.hypot(p.x - slam.x, p.y - slam.y) < SLAM_R) {
      Object.assign(p, { x: g.start.x, y: g.start.y, frozen: 25 });
      p.zapped = (p.zapped ?? 0) + 1;
      say(p, `${g.name} SWATS YOU BACK`);
    }
    if (slam.t >= 12) ws.slam = null;
  }
  let holding = null;
  for (const p of here) {
    if (!p.keys?.e) continue;
    const k = g.pegs.findIndex((q, n) => !ws.cut[i][n] && Math.hypot(p.x - q.x, p.y - q.y) < 70);
    if (k >= 0) { holding = [p, k]; break; }
  }
  if (!holding) { ws.hold = null; return; }
  const [p, k] = holding;
  ws.hold = ws.hold?.i === i && ws.hold.k === k ? { i, k, t: ws.hold.t + 1 } : { i, k, t: 1 };
  if (ws.hold.t < CUT_TICKS) return;
  ws.cut[i][k] = true;
  ws.hold = null;
  const left = ws.cut[i].filter(c => !c).length;
  if (left) return say(p, `SNAP. ${left} ${left === 1 ? 'STRING' : 'STRINGS'} LEFT`);
  ws.gates[i] = true;
  ws.slam = null;
  for (const q of out) tell(q, `${g.name} folds up like washing.`, i === 2 ? 'The last gate grinds open. The Grand Theatre is beyond it.' : `The gate to ${NAMES[i + 1]} grinds open.`);
}
