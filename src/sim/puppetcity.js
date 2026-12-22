// THE PUPPET CITY of Empyrean: four walled districts, joined only by three great gates. A puppet guards each gate, with
// its three strings tied off far out in its district; cut all three and the gate swings open. The Grand Theatre, where
// the Puppet Master waits, is in the last district. No drawing, no input; the state is plain data.
// What stands where was worked out ahead of time (tools/city), and read from citydata.js.

import D from './citydata.js';

export { D };
export const K = D.K, U = D.S / D.K; // world to a dot of the pictures, and dots to a unit of the plan
export const X0 = 17000, Y0 = 15000 - Math.round(D.AH * D.K / 2);
export const BOX = { x0: X0, y0: Y0, x1: X0 + D.AW * K, y1: Y0 + D.AH * K };
export const NAMES = ['LANTERN ROW', 'SAWDUST YARD', 'CINDER MARKET', 'THE THEATRE QUARTER'];

/** A dot of the pictures, in the world. */
export const world = ([a, b]) => [Math.round(X0 + a * K), Math.round(Y0 + b * K)];
const plan = (x, y) => [(x - X0) / D.S + D.M0[0], (y - Y0) / D.S + D.M0[1]];
const fromPlan = ([x, y]) => [Math.round(X0 + (x - D.M0[0]) * D.S), Math.round(Y0 + (y - D.M0[1]) * D.S)];
const art = ([x, y]) => [(x - D.M0[0]) * U, (y - D.M0[1]) * U];

export const DOOR = world([art(D.theatre)[0], art(D.theatre)[1] + 16]); // the Grand Theatre's

const segd = (x, y, [a, b], [c, d]) => { const dx = c - a, dy = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a - dx * t, y - b - dy * t); };
const within = (p, x, y) => { let n = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [c, d] = p[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) n = !n; } return n; };
const onLine = (l, x, y, r) => { for (let i = 1; i < l.length; i++) if (segd(x, y, l[i - 1], l[i]) < r) return true; return false; };
const WALL = 9; // half the thickness of a wall, in the plan's units
const atWall = (x, y, r) => D.shapes.some(p => p.some((a, i) => segd(x, y, a, p[(i + 1) % p.length]) < r));
const districtAt = (x, y) => D.shapes.findIndex(p => within(p, x, y));

/** The three gates and the way in (which is never shut): where each is and which way its wall runs. */
export const GATES = D.gates.map(([x, y], i) => {
  let best = null;
  for (const p of D.shapes) p.forEach((a, j) => { const b = p[(j + 1) % p.length], d = segd(x, y, a, b); if (!best || d < best.d) best = { d, a, b }; });
  const len = Math.hypot(best.b[0] - best.a[0], best.b[1] - best.a[1]), [wx, wy] = fromPlan([x, y]);
  return { x: wx, y: wy, at: [x, y], along: [(best.b[0] - best.a[0]) / len, (best.b[1] - best.a[1]) / len], from: i < 3 ? i : null };
});
const OPEN = 27;

export const inCity = (x, y) => {
  if (x < BOX.x0 - 200 || x > BOX.x1 + 200 || y < BOX.y0 - 200 || y > BOX.y1 + 200) return false;
  const [px, py] = plan(x, y);
  return districtAt(px, py) >= 0 || atWall(px, py, 30);
};

// the ground each thing stands on, sorted into squares so that only the near ones are looked at
const CELL = 64;
let cells = null;
function footings() {
  if (cells) return cells;
  cells = new Map();
  for (const [id, a, b] of D.placed) {
    const [, , , , , , fx0, fx1, fd] = D.sprites[id];
    if (fx1 <= fx0) continue;
    const r = [a + fx0, b - fd, a + fx1, b];
    for (let j = Math.floor(r[1] / CELL); j <= Math.floor(r[3] / CELL); j++) for (let i = Math.floor(r[0] / CELL); i <= Math.floor(r[2] / CELL); i++) {
      const k = `${i},${j}`;
      (cells.get(k) ?? cells.set(k, []).get(k)).push(r);
    }
  }
  return cells;
}

/** Walls, shut gates, the ground under buildings and the canal. Everything else can be walked on. */
export function citySolid(ws, x, y) {
  if (x < BOX.x0 - 100 || x > BOX.x1 + 100 || y < BOX.y0 - 100 || y > BOX.y1 + 100) return false;
  const [px, py] = plan(x, y);
  if (GATES.some((g, i) => (i === 3 || ws.gates?.[i]) && Math.hypot(px - g.at[0], py - g.at[1]) < OPEN)) return false;
  if (atWall(px, py, WALL)) return true;
  const i = districtAt(px, py);
  if (i < 0) return false;
  const a = (x - X0) / K, b = (y - Y0) / K;
  if (footings().get(`${Math.floor(a / CELL)},${Math.floor(b / CELL)}`)?.some(r => a > r[0] - 2 && a < r[2] + 2 && b > r[1] && b < r[3] + 1)) return true;
  return i === 1 && onLine(D.river, px, py, 13) && !D.bridges.some(l => onLine(l, px, py, 5));
}

// ---- the gate puppets ----

export const CUT_TICKS = 70, SLAM_WARN = 55, SLAM_R = 75, WAKE = 560, THROWN = 280;
export const GUARDS = D.guards.map((g, i) => {
  const at = p => { const [x, y] = world(art(p)); return { x, y }; };
  return { ...at(g.post), start: at(g.start), pegs: g.pegs.map(at), name: ['THE HINGE', 'THE LONG MASK', 'THE OLD MARIONETTE'][i] };
});
/** Where a teleport to district i sets you down. */
export const districtStart = i => (i === 3 ? [DOOR[0], DOOR[1] + 100] : [GUARDS[i].start.x, GUARDS[i].start.y]);

export const nextGuard = ws => [0, 1, 2].find(i => !ws.gates?.[i]) ?? null;
export const fill = ws => { ws.gates ??= ws.won ? [true, true, true] : [false, false, false]; ws.cut ??= [[false, false, false], [false, false, false], [false, false, false]]; };
export const gatesShut = ws => nextGuard(ws) !== null;

const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const say = (player, text) => { player.notice = text; player.noticeId++; };

/** A spot clear to stand on, thrown away from where the blow landed. */
function thrown(ws, p, from) {
  const away = Math.atan2(p.y - from.y || 1, p.x - from.x);
  for (let k = 0; k < 16; k++) for (const far of [THROWN, THROWN / 2]) {
    const a = away + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.39, x = Math.round(from.x + Math.cos(a) * far), y = Math.round(from.y + Math.sin(a) * far);
    if (!citySolid(ws, x, y)) return { x, y };
  }
  return { x: p.x, y: p.y };
}

/** One tick: the puppet that is awake slams where someone stands, by itself or by its pegs, and held E cuts a string. */
export function cityTick(ws, out) {
  fill(ws);
  const i = nextGuard(ws);
  if (i === null) { ws.slam = null; return; }
  const g = GUARDS[i], spots = [g, ...g.pegs.filter((q, k) => !ws.cut[i][k])];
  const here = out.filter(p => !p.puppet && spots.some(q => Math.hypot(p.x - q.x, p.y - q.y) < WAKE));
  if (!here.length) { ws.slam = null; ws.hold = null; return; }
  const slam = ws.slam;
  if (!slam) {
    const who = here[ws.clock % here.length];
    ws.slam = { x: Math.round(who.x), y: Math.round(who.y), t: -(SLAM_WARN + 45 - i * 8) };
  } else if (++slam.t >= 0) {
    for (const p of here) if (!p.hover?.on && !p.frozen && Math.hypot(p.x - slam.x, p.y - slam.y) < SLAM_R) {
      Object.assign(p, thrown(ws, p, slam), { frozen: 30 });
      p.zapped = (p.zapped ?? 0) + 1;
      say(p, `${g.name} SWATS YOU AWAY`);
    }
    if (slam.t >= 12) ws.slam = null;
  }
  let holding = null;
  for (const p of here) {
    if (!p.keys?.e) continue;
    const k = g.pegs.findIndex((q, n) => !ws.cut[i][n] && Math.hypot(p.x - q.x, p.y - q.y) < 80);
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
