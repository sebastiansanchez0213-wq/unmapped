import { ensure, qk, make } from './questkit.js';

// THE CITY KIT: a whole civilization laid over a planet that already runs on the quest kit. A planet gives `def.city`:
//   B, lane   the block size and the street width (a grid of streets, one block every B pixels)
//   districts [{ name, box, boss, keeper, landmark, hidden, doors:[3 names], seal, tint }], in the order you walk them
//   keep(ws, x0, y0, x1, y1)   true where the planet's own things lie (they stay clear of buildings)
//   voice     { keeper, landmark, hidden, shop, hall, home, trial }: lines to build the texts from
// Buildings are never stored: a block's building is worked out from a hash the first time somebody asks, and kept clear
// of the planet's own solids, its things, the quest things and the arenas. Each district has a walled compound, with a
// trial inside and a gatekeeper outside who opens it when you bring a seal found elsewhere. Streets stay open, so
// nothing can be sealed away.

const hsh = (a, b, c = 0) => {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 144665)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const dist = (a, b, c, d) => Math.hypot(a - c, b - d);
export const COMP = 750, WALL = 48, GATE = 160;
const NOBODY = { id: 0, area: 'planet', keys: {}, x: 0, y: 0 };
const pick = (list, r) => list[Math.floor(r * list.length) % list.length];

/** Lane-centre x or y near a wish. */
const laneX = (c, x) => Math.round(x / c.B) * c.B + c.lane / 2;

export function districtIndex(c, x, y) {
  for (let i = 0; i < c.districts.length; i++) { const b = c.districts[i].box; if (x >= b[0] && x < b[2] && y >= b[1] && y < b[3]) return i; }
  return -1;
}

/** Build the city's things and chains into the planet's table. */
export function addCity(def) {
  const c = def.city, D = c.districts, V = c.voice, out = [];
  D.forEach((d, i) => {
    const [x0, y0, x1, y1] = d.box, r = k => hsh(i, k, c.seed ?? 5);
    const at = (a, b) => [laneX(c, x0 + (x1 - x0) * (0.12 + 0.76 * a)), Math.round(y0 + (y1 - y0) * (0.12 + 0.76 * b))];
    const [mx, my] = at(0.5, 0.5), lv = 2 + Math.floor(i / 3), L = Math.min(5, lv);
    const lm = at(r(1), r(2)), hid = [Math.round(x0 + (x1 - x0) * (0.15 + 0.7 * r(3))), Math.round(y0 + (y1 - y0) * (0.15 + 0.7 * r(4)))];
    const nm = d.name;
    // the gatekeeper stands outside the compound, and wants the seal that lies hidden in the district before this one
    const prev = D[(i + D.length - 1) % D.length];
    out.push(make(`Gk${i}`, 'npc', 'gate', 0, 0, d.keeper, [
      `${pick(V.keeper, r(5))}`.replace('@', nm),
      i ? `"${pick(V.ask, r(6)).replace('@', prev.seal)}"` : `"${pick(V.first, r(6))}"`,
      `"${pick(V.open, r(7)).replace('@', d.boss)}"`,
    ], { follow: `Tr${i}`, off: [0, COMP + 170], out: COMP + 90, look: d.look ?? 'keeper', after: i ? [`Hd${i - 1}`, `Tr${i - 1}`] : [], need: i ? { [`seal${i - 1}`]: 1 } : undefined, gives: undefined,
      hint: `TALK TO ${d.keeper} AT THE GATE OF ${nm}`, again: [`"${pick(V.again, r(8))}"`] }));
    out.push(make(`Tr${i}`, 'trial', 'dtrial', mx, my, d.boss, [pick(V.trial, r(9)).replace('@', d.boss), `${nm}: ${pick(V.won, r(10))}`], { level: lv, r: 420 + 20 * L, after: [`Gk${i}`], gap: 1300, hint: `FACE ${d.boss} IN ${nm}`, look: 'trial' }));
    out.push(make(`Lm${i}`, 'read', 'lmk', lm[0], lm[1], d.landmark, [`${pick(V.landmark, r(11)).replace('@', d.landmark)}`], { look: 'tablet', hint: `SEE ${d.landmark} IN ${nm}` }));
    out.push(make(`Hd${i}`, 'cache', 'hid', hid[0], hid[1], d.hidden, [`${pick(V.hidden, r(12)).replace('@', d.hidden)}`, `Wrapped in it: THE ${d.seal}.`], { gives: { [`seal${i}`]: 1 }, look: 'chest', hint: `FIND ${d.hidden} IN ${nm}` }));
    d.doors.forEach((n, k) => {
      const [dx, dy] = at(r(20 + k), r(30 + k)), kind = ['shop', 'hall', 'home'][k];
      out.push(make(`En${i}${'abc'[k]}`, 'cache', 'enter', dx, dy, n, [`${pick(V[kind], r(40 + k)).replace('@', n)}`], {
        look: 'door', span: [[-100, -250], [100, -250], [0, -140], [-100, -60], [100, -60]], door: true, hint: `GO IN AT ${n} IN ${nm}`, msg: `${n}` }));
    });
    def.items[`seal${i}`] = d.seal;
  });
  def.things = [...def.things, ...out];
  def.chains = [...def.chains,
    { id: 'gate', name: 'THE GATEKEEPERS' }, { id: 'dtrial', name: 'THE DISTRICT TRIALS' }, { id: 'lmk', name: 'LANDMARKS', relics: true },
    { id: 'hid', name: 'HIDDEN CORNERS', relics: true }, { id: 'enter', name: 'DOORS TO ENTER', relics: true }];
  if (c.finalTrial) { const f = def.things.find(t => t.id === c.finalTrial); if (f) f.after = [...(f.after ?? []), ...D.map((d, i) => `Tr${i}`)]; }
}

// ---- what stands where ----

function setup(def, ws) {
  const c = def.city, pos = ensure(def, ws);
  if (c.ready === def.pos && c.flip === def.posFlip) return c;
  c.ready = def.pos; c.flip = def.posFlip;
  c.cache = new Map();
  c.comps = c.districts.map((d, i) => { const p = pos[`Tr${i}`]; return { i, x: p[0], y: p[1] }; });
  c.doors = def.things.filter(t => t.door).map(t => { const [x, y] = pos[t.id]; return { id: t.id, x, y, x0: x - 105, y0: y - 250, x1: x + 105, y1: y - 24, ht: 110 + Math.floor(hsh(x, y) * 60), d: districtIndex(c, x, y) }; });
  c.keepers = def.things.filter(t => t.kind !== 'trial' && !t.door).map(t => pos[t.id]);
  return c;
}

const inRect = (x, y, r) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;

function compSolid(def, ws, c, x, y) {
  for (const k of c.comps) {
    const dx = x - k.x, dy = y - k.y;
    if (Math.abs(dx) > COMP + 2 || Math.abs(dy) > COMP + 2) continue;
    if (Math.abs(dx) < COMP - WALL && Math.abs(dy) < COMP - WALL) return false;
    if (dy > COMP - WALL && Math.abs(dx) < GATE && qk(ws).done[`Gk${k.i}`]) return false; // the gate is open
    return true;
  }
  return false;
}

/** The building on a block, or null. */
function block(def, ws, c, bi, bj) {
  const key = bi * 8192 + bj;
  if (c.cache.has(key)) return c.cache.get(key);
  const B = c.B, L = c.lane, x0 = bi * B + L, y0 = bj * B + L, pw = B - L - 60;
  let rec = null;
  const di = districtIndex(c, x0 + pw / 2, y0 + pw / 2), r = k => hsh(bi, bj, k + (c.seed ?? 5));
  if (di >= 0 && r(0) < (c.density ?? 0.72)) {
    const w = Math.round(pw * (0.55 + 0.45 * r(1))), h = Math.round(pw * (0.55 + 0.45 * r(2)));
    const rx = x0 + 30 + Math.round((pw - w) * r(3)), ry = y0 + 30 + Math.round((pw - h) * r(4));
    rec = { x0: rx, y0: ry, x1: rx + w, y1: ry + h, d: di, seed: Math.floor(r(5) * 1e6), ht: 70 + Math.floor(r(6) * 100) };
    if (!blockOk(def, ws, c, rec)) rec = null;
  }
  c.cache.set(key, rec);
  return rec;
}

function blockOk(def, ws, c, b) {
  const probe = def.probe ? def.probe(ws) : ws, spec = def.spec, mx = (b.x0 + b.x1) / 2, my = (b.y0 + b.y1) / 2;
  const pts = [[b.x0, b.y0], [b.x1, b.y0], [b.x0, b.y1], [b.x1, b.y1], [mx, my], [mx, b.y0], [mx, b.y1], [b.x0, my], [b.x1, my]];
  for (const [x, y] of pts) if (spec.solid(probe, x, y, NOBODY) || def.reject?.(x, y, probe)) return false;
  if (c.comps.some(k => Math.abs(mx - k.x) < COMP + 240 && Math.abs(my - k.y) < COMP + 240)) return false;
  if (c.keepers.some(([x, y]) => x > b.x0 - 150 && x < b.x1 + 150 && y > b.y0 - 150 && y < b.y1 + 190)) return false;
  if (c.doors.some(o => b.x1 > o.x0 - 40 && b.x0 < o.x1 + 40 && b.y1 > o.y0 - 40 && b.y0 < o.y1 + 90)) return false;
  if ((def.arenas ?? []).some(([ax, ay, ar]) => dist(mx, my, ax, ay) < ar + 260)) return false;
  if (c.keep?.(ws, b.x0 - 90, b.y0 - 90, b.x1 + 90, b.y1 + 90)) return false;
  // anything of the planet's own that answers E near here has to stay reachable
  const st = def.st;
  if (st && spec.target) {
    try {
      const bad = (x, y) => { const t = spec.target(st, ws, { ...NOBODY, x, y }); return !!t && !(c.generic ?? []).includes(t.what); }; // (digging and fishing work anywhere: they do not count)
      for (const [x, y] of pts) if (bad(x, y + 4)) return false;
      for (const [x, y] of [[b.x0 - 50, my], [b.x1 + 50, my], [mx, b.y0 - 50], [mx, b.y1 + 50]]) if (bad(x, y)) return false;
    } catch (e) { /* a planet whose target wants more of the player: skip the probe */ }
  }
  return true;
}

export function citySolid(def, ws, x, y) {
  const c = def.city;
  if (!c || !ws.qk) return false;
  setup(def, ws);
  if (compSolid(def, ws, c, x, y)) return true;
  for (const o of c.doors) if (inRect(x, y, o)) return true;
  const bi = Math.floor(x / c.B), bj = Math.floor(y / c.B);
  if (x - bi * c.B < c.lane || y - bj * c.B < c.lane) return false;
  const b = block(def, ws, c, bi, bj);
  return !!b && x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1;
}

/** Everything to draw in a view: blocks, enter-buildings and compounds. */
export function cityView(def, ws, x0, y0, x1, y1) {
  const c = def.city;
  if (!c || !ws.qk) return null;
  setup(def, ws);
  const out = { blocks: [], doors: c.doors.filter(o => o.x1 > x0 - 40 && o.x0 < x1 + 40 && o.y1 > y0 - 40 && o.y0 < y1 + 260), comps: c.comps.filter(k => Math.abs(k.x - (x0 + x1) / 2) < COMP + (x1 - x0) / 2 + 60 && Math.abs(k.y - (y0 + y1) / 2) < COMP + (y1 - y0) / 2 + 60) };
  for (let bj = Math.floor((y0 - 260) / c.B); bj <= Math.floor(y1 / c.B); bj++) {
    for (let bi = Math.floor(x0 / c.B); bi <= Math.floor(x1 / c.B); bi++) {
      const b = block(def, ws, c, bi, bj);
      if (b && b.x1 > x0 - 40 && b.x0 < x1 + 40 && b.y1 > y0 - 20 && b.y0 < y1 + 260) out.blocks.push(b);
    }
  }
  return out;
}

// ---- the residents: walkers on the lanes with a daily round ----

export const FOLK = 7;
export function folkAt(def, i, k, tick) {
  const c = def.city, d = c.districts[i], B = c.B, L = c.lane, [x0, y0, x1, y1] = d.box;
  const ni = Math.max(1, Math.floor((x1 - x0) / B) - 2), nj = Math.max(1, Math.floor((y1 - y0) / B) - 2), s = i * 131 + k * 17 + (c.seed ?? 5);
  const w = [0, 1, 2, 3].map(n => [(Math.ceil(x0 / B) + 1 + Math.floor(hsh(s, n, 1) * ni)) * B + L / 2, (Math.ceil(y0 / B) + 1 + Math.floor(hsh(s, n, 2) * nj)) * B + L / 2]);
  const sp = 0.45 + hsh(s, 9) * 0.3, legs = [];
  let total = 0;
  for (let n = 0; n < 4; n++) {
    const a = w[n], b = w[(n + 1) % 4], len = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]), wait = n === 0 ? 1500 : 260 + hsh(s, n, 3) * 400;
    legs.push({ a, b, len, t: len / sp, wait }); total += len / sp + wait;
  }
  let t = (tick + hsh(s, 7) * total) % total;
  for (const g of legs) {
    if (t < g.wait) return { x: g.a[0], y: g.a[1], move: false, kind: Math.floor(hsh(s, 11) * 4), seed: s };
    t -= g.wait;
    if (t < g.t) {
      const run = t * sp, dx = Math.abs(g.b[0] - g.a[0]);
      const x = run < dx ? g.a[0] + Math.sign(g.b[0] - g.a[0]) * run : g.b[0], y = run < dx ? g.a[1] : g.a[1] + Math.sign(g.b[1] - g.a[1]) * (run - dx);
      return { x, y, move: true, dir: run < dx ? Math.sign(g.b[0] - g.a[0]) : 1, kind: Math.floor(hsh(s, 11) * 4), seed: s };
    }
    t -= g.t;
  }
  return { x: legs[0].a[0], y: legs[0].a[1], move: false, kind: 0, seed: s };
}
