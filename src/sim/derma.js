// DERMA (Derma.java): one endless stretch of skin. Find 6 of the 9 oddities, open the pressure valve, listen at
// the navel. The crew share what has been found. Four things in the skin hunt whoever walks on it (dermabeasts.js).
// No drawing, no input; the state is plain data.

import { noise, fbm, hash, spot } from './smallplanet.js';
import * as Beasts from './dermabeasts.js';
import * as Brutes from './dermabrutes.js';
import { PLACES } from './villages.js';

export const MW = 24000, MH = 18000;
export const PAD = { x: 12000, y: 9000, down: 10200 }; // `down`: where the ship's edge goes when it lies to the north
export const ODD = [[6400, 4600], [17200, 3800], [9800, 13600], [19800, 12400], [4200, 11800], [14200, 6000], [21400, 7600], [8000, 8200], [15600, 15200]]
  .map(([x, y]) => ({ x, y }));
export const NAVEL = { x: 12000, y: 15800 }, VALVE = { x: 7200, y: 6200 };
const LISTEN = { x: NAVEL.x, y: NAVEL.y - 160 };
// the game's other three songs here are mp3s
const MUSIC = ['flesheng', 'mellow_atmosphere', 'corridor_veil', 'atmospheric_piano'];
const ODD_NAME = ['A FINGERPRINT WHORL', 'AN ANCHOR TATTOO', 'A LOST BUTTON', 'A ZIPPER SCAR', 'A STITCHED CUT',
  'A FRECKLE CONSTELLATION', 'A LOOSE TOOTH', 'A BAND-AID', 'A RING ON A HAIR'];
const ODD_TEXT = [
  'The ridges spiral down to a point. Somebody, somewhere, is pressing a very big thumb.',
  "Blue ink, faded and wobbly: an anchor, and a name you can't read under it.",
  'A shirt button the size of a pond. Four holes. Thread still in one of them.',
  'A scar with teeth. It is half undone, and warm air leaks from the gap.',
  'Black thread, neat knots. Whoever sewed this was careful, and in a hurry.',
  'The freckles make the shape of a ladle. Look up: the stars in the sky make the same shape.',
  'A single white tooth lies in a shallow depression.',
  'Peeling at one corner. Underneath, the skin is new and very pink.',
  'A gold ring has slipped down one giant hair. Engraved inside: ALWAYS.'];

// ---- THE PARASITE: Derma's boss story ----
// A lump moves under the skin between four tunnels. You track it, close each tunnel, take a cure ingredient.
// With all four ingredients you pour the cure into the navel and the Parasite bursts out.

const STAGE_NAME = [
  'THE LUMP HAS YOU',
  'THE SKIN SPREADS',
  'IT FEELS YOU TOO',
  'YOU CAN SINK INTO IT',
  'THE PARASITE IS AWAKE',
];

export const PARASITE_TUNNELS = [
  { x: 7000, y: 4200 },   // muscle flats near the rocket
  { x: 18500, y: 4600 },  // far east ridge
  { x: 5200, y: 14800 },  // south-west hollow
  { x: 19800, y: 14600 }, // south-east scar
];

const PARASITE_BOSS_HP = 12;
const GRAB_TICKS = 200;

function parasiteCreate() {
  const tunnels = PARASITE_TUNNELS.map(t => ({ x: t.x, y: t.y, closed: false, ingredient: false }));
  return {
    infected: false,
    stage: 0,
    tunnels,
    cure: 0,
    lump: null,
    boss: null,
  };
}

function parasiteSpawnLump(ws) {
  const open = ws.parasite.tunnels.filter(t => !t.closed);
  const t = open.length ? open[Math.floor(Math.random() * open.length)] : ws.parasite.tunnels[0];
  ws.parasite.lump = { x: t.x, y: t.y, target: t, hp: 6, dead: false, mode: 'dwelling', dwell: 120 };
}

function parasiteLumpSpeed(stage) { return 2.0 + (stage - 1) * 0.5; }

function parasiteLumpTick(state, ws) {
  const p = ws.parasite;
  const l = p.lump;
  if (!l || l.dead) return;
  const cast = Object.values(state.players).filter(pl => pl.area === 'planet' && !(pl.skin?.down));
  const prey = cast.reduce((best, pl) => {
    const d = Math.hypot(pl.x - l.x, pl.y - l.y);
    return !best || d < best.d ? { p: pl, d } : best;
  }, null);
  if (l.mode === 'dwelling') {
    l.dwell--;
    if (l.dwell <= 0) {
      const open = p.tunnels.filter(t => !t.closed);
      if (open.length) {
        const nt = open[Math.floor(Math.random() * open.length)];
        l.target = nt;
        l.mode = 'travel';
      } else {
        l.dwell = 120;
      }
    }
    return;
  }
  const pstage = p.stage;
  let tx = l.target.x, ty = l.target.y;
  if (pstage >= 1 && prey && prey.d < 2600) { tx = prey.p.x; ty = prey.p.y; }
  const sp = parasiteLumpSpeed(pstage);
  const d = Math.hypot(tx - l.x, ty - l.y);
  if (d < 0.5) {
    l.x = tx; l.y = ty;
    if (pstage >= 1 && prey && prey.d < 2600) {
      // keep hunting you
    } else {
      l.mode = 'dwelling';
      l.dwell = 200;
    }
    return;
  }
  const go = Math.min(sp, d);
  l.x += (tx - l.x) / d * go;
  l.y += (ty - l.y) / d * go;
}

function parasiteStage(ws) { return 1 + ws.parasite.tunnels.filter(t => t.closed).length; }

function parasiteCloseTunnel(state, ws, player, t) {
  if (t.closed) return false;
  const l = ws.parasite.lump;
  const near = l && Math.hypot(l.x - t.x, l.y - t.y) < 140;
  if (!near) {
    say(player, 'THE LUMP IS NOT HERE. IT MOVES UNDER THE SKIN.');
    return false;
  }
  t.closed = true;
  if (!t.ingredient) { t.ingredient = true; ws.parasite.cure++; say(player, `CURE INGREDIENT (${ws.parasite.cure}/4)`); }
  const st = parasiteStage(ws);
  ws.parasite.stage = st;
  if (st <= 4) say(player, `STAGE ${st}: ${STAGE_NAME[st]}`);
  if (ws.parasite.cure >= 4) {
    say(player, 'ALL FOUR INGREDIENTS. THE CURE IS COMPLETE. POUR IT INTO THE NAVEL.');
  } else {
    say(player, 'TUNNEL SEALED. THE LUMP WILL MOVE TO ANOTHER.');
    l.mode = 'travel';
    l.dwell = 0;
  }
  return true;
}

function parasiteAim(ws, viewer) {
  const p = ws.parasite;
  if (!p.infected || !viewer) return null;
  const l = p.lump;
  if (!l || l.dead) return null;
  const d = Math.hypot(l.x - viewer.x, l.y - viewer.y);
  const way = ['E','SE','S','SW','W','NW','N','NE'][((Math.round(Math.atan2(l.y - viewer.y, l.x - viewer.x) / (Math.PI / 4)) % 8) + 8) % 8];
  return { d, way };
}

// ---- Parasite boss fight ----

const BOSS_HOLES = [
  { x: 11500, y: 15300 }, { x: 12500, y: 15300 },
  { x: 11500, y: 16300 }, { x: 12500, y: 16300 },
];

function parasiteBossTick(state, ws) {
  const b = ws.parasite.boss;
  if (!b) return;
  const cast = Object.values(state.players).filter(pl => pl.area === 'planet' && !(pl.skin?.down));
  if (b.phase === 'burst') {
    b.phase = 'hole';
    b.hole = BOSS_HOLES[Math.floor(Math.random() * BOSS_HOLES.length)];
    for (const p of cast) say(p, 'THE PARASITE BURSTS FROM THE NAVEL — IT WILL COME UP THROUGH A HOLE.');
  } else if (b.phase === 'hole') {
    if (!b.timer) b.timer = 120;
    b.timer--;
    if (b.timer <= 0) {
      b.hole = BOSS_HOLES[Math.floor(Math.random() * BOSS_HOLES.length)];
      b.timer = 120;
      for (const p of cast) say(p, 'THE LUMP SHIFTS UNDER THE SKIN — ANOTHER HOLE.');
    }
    const d = cast.length ? Math.min(...cast.map(p => Math.hypot(p.x - b.hole.x, p.y - b.hole.y))) : 9999;
    if (d < 60) {
      for (const p of cast) if (Math.hypot(p.x - b.hole.x, p.y - b.hole.y) < 60) {
        const me = p.parasite;
        if (me && me.patch > 0 && b.hp > 1) {
          b.hp--;
          me.grabbed = GRAB_TICKS;
          say(p, 'IT GRABS THE SKIN ON YOUR SUIT — TEAR FREE (E).');
          if (b.hp <= 1) b.phase = 'final';
        } else if (me && me.patch === 0) {
          say(p, 'IT SNAPS AT YOU BUT THERE IS NO SKIN TO HOLD.');
        }
      }
    }
  } else if (b.phase === 'final') {
    const d = cast.length ? Math.min(...cast.map(p => Math.hypot(p.x - b.hole.x, p.y - b.hole.y))) : 9999;
    if (d < 80) {
      for (const p of cast) if (Math.hypot(p.x - b.hole.x, p.y - b.hole.y) < 80) {
        const me = p.parasite;
        if (me) { me.grabbed = GRAB_TICKS; say(p, 'IT HAS YOU — TEAR FREE!'); }
      }
    }
  }
}

function parasiteBossUse(state, ws, player) {
  const b = ws.parasite.boss;
  const me = player.parasite;
  if (!me || me.grabbed <= 0) return;
  const d = Math.hypot(player.x - b.hole.x, player.y - b.hole.y);
  if (d < 100) {
    me.grabbed = 0;
    b.hp--;
    say(player, 'YOU TEAR FREE.');
    if (b.hp <= 0) {
      b.phase = 'dead';
      for (const p of Object.values(state.players)) {
        const m = p.parasite;
        if (m) { m.patch = 0; m.stage = 0; say(p, 'THE SKIN FALLS OFF YOU. THE PLANET GOES QUIET.'); }
      }
      ws.parasite.boss = null;
      ws.listened = true;
      say(player, 'THE PARASITE IS DEAD. DERMA IS QUIET.');
    }
  }
}

// ---- the lie of the land: nine kinds of skin round fixed middles, their edges wandering
export const FAIR = 0, SCALP = 1, WHORL = 2, FRECKLED = 3, GOOSE = 4, SCAR = 5, DRY = 6, VEIN = 7, NAIL = 8;
const LAND = [[12000, 9700, FAIR], [9700, 10400, FAIR], [14200, 8700, FAIR], [12000, 15900, FAIR], [12300, 12700, FAIR], [17400, 3700, FAIR], [9600, 14600, FAIR],
  [16000, 15300, SCALP], [18400, 16800, SCALP], [8300, 7400, SCALP], [10200, 6000, SCALP], [14600, 11800, SCALP], [14300, 5900, FRECKLED], [16800, 7600, FRECKLED], [18600, 8600, FRECKLED],
  [11200, 2700, GOOSE], [8400, 2200, GOOSE], [14200, 2300, GOOSE], [3400, 2500, GOOSE], [20400, 1600, GOOSE], [19600, 12300, SCAR], [17600, 10900, SCAR], [4100, 11900, SCAR], [21800, 15200, SCAR],
  [2300, 7600, DRY], [4800, 8800, DRY], [1800, 5200, DRY], [1600, 10000, DRY], [3900, 15400, VEIN], [7000, 14600, VEIN], [7000, 12200, VEIN], [6600, 16800, VEIN],
  [21900, 8000, NAIL], [22600, 5000, NAIL], [22800, 11200, NAIL], [20200, 5600, NAIL]];
/** Which kind of skin lies at (x, y). */
export function region(x, y) {
  const a = (fbm(x, y, 2400, 61) - 0.5) * 2200 + (noise(x / 380, y / 380, 64) - 0.5) * 420, b = (fbm(x, y, 2400, 66) - 0.5) * 2200 + (noise(x / 380, y / 380, 69) - 0.5) * 420;
  if (Math.hypot(x - ODD[0].x + a * 0.25, y - ODD[0].y + b * 0.25) < 1250) return WHORL;
  let best = Infinity, kind = 0;
  for (const [px, py, k] of LAND) { const dx = x + a - px, dy = y + b - py, d = dx * dx + dy * dy; if (d < best) { best = d; kind = k; } }
  return kind;
}
/** Which way the hairs lean there, -1 (left) to 1: whole groves lean alike. */
export const lean = (x, y) => { const v = noise(x / 2600, y / 2600, 95) * 2 - 1; return Math.sign(v || 1) * (0.35 + Math.abs(v) * 0.65); };

// ---- what stands on it. Each kind: half the width and half the depth of its foot (solid), half its width and its height as drawn, in px
export const KIND = {
  hair: [34, 12, 60, 420], bristle: [18, 7, 30, 170],
  ear: [116, 36, 170, 440], rolls: [196, 66, 240, 290], elder: [70, 22, 130, 620], pore: [120, 42, 150, 190],
  bump: [120, 44, 140, 250], bumps: [186, 62, 220, 280], wax: [130, 48, 150, 270],
  staple: [150, 14, 170, 300], keloid: [180, 62, 210, 220], loop: [96, 26, 120, 330],
  curl: [150, 36, 180, 290], flakes: [120, 44, 140, 260], crag: [100, 34, 130, 420],
  mole: [180, 66, 206, 290], flat: [170, 62, 200, 170], tag: [44, 18, 120, 330],
  knot: [160, 50, 190, 270], blister: [150, 56, 170, 210], arch: [150, 20, 190, 330],
  nail: [130, 36, 150, 380], horn: [130, 44, 170, 330], spikes: [140, 40, 170, 300],
  braid: [70, 24, 100, 560], nits: [56, 20, 110, 430], stump: [90, 40, 110, 190],
};
const GIANTS = { [FAIR]: ['rolls', 'pore', 'elder', 'rolls'], [SCALP]: ['braid', 'nits', 'stump', 'elder'], [WHORL]: [], [FRECKLED]: ['mole', 'flat', 'tag', 'mole'], [GOOSE]: ['bump', 'bumps', 'wax', 'bump'],
  [SCAR]: ['staple', 'keloid', 'loop', 'keloid'], [DRY]: ['curl', 'flakes', 'crag', 'curl'], [VEIN]: ['knot', 'blister', 'arch', 'blister'], [NAIL]: ['nail', 'horn', 'spikes', 'nail'] };
const PER = [900, 800, 1e9, 800, 560, 760, 700, 800, 720]; // how far apart the giants of each region stand, about
const FIXED = [[11300, 8790, 'hair'], [11180, 8850, 'hair'], [11420, 8720, 'hair'], [11050, 8760, 'hair'], [11250, 8660, 'hair'], [11620, 9390, 'rolls'], [12960, 8760, 'elder'], [12830, 9330, 'hair'], [12930, 9420, 'hair'], [13050, 9340, 'hair'],
  [12390, 10400, 'ear'], [12380, 9215, 'ear'], [12330, 10050, 'hair'], [12480, 10110, 'hair'], [12620, 10250, 'hair'], [12700, 10170, 'hair'], [12600, 10430, 'bristle'], [12220, 10470, 'bristle'], [11700, 10120, 'hair'], [11600, 10170, 'hair'], [11640, 10060, 'hair'], [11500, 10760, 'rolls'], [12800, 10800, 'pore']].map(([x, y, kind]) => ({ x, y, kind }));
const LAIRS = [[13700, 7300], [9100, 8200], [10400, 12600], [16300, 11600]];
let spots = null;
/** Is there room for something w px to each side and h px tall with its foot at (x, y), clear of everything in the story? */
function clear(x, y, w, h) {
  if (x < 260 || x > MW - 260 || y < 300 || y > MH - 120) return false;
  spots ??= [[PAD.x, PAD.y, 480], [PAD.x + 60, PAD.down, 480], [NAVEL.x, NAVEL.y, 380], [VALVE.x, VALVE.y, 230], ...ODD.map((o, i) => [o.x, o.y, [170, 260, 260, 330, 330, 330, 200, 270, 200][i]]),
    ...PLACES.Derma.sights.map(o => [o.x, o.y, 230]), ...PLACES.Derma.parts.map(o => [o.x, o.y, 110]), [PLACES.Derma.child.x, PLACES.Derma.child.y, 120], ...LAIRS.map(l => [...l, 200]),
    ...[[-1300, -700], [-420, -760], [480, -720], [1350, -690], [0, -1500]].map(([a, b]) => [PAD.x + a, PAD.y + b, 90]), ...[[-1300, 700], [-420, 760], [480, 720], [1350, 690], [0, 1500]].map(([a, b]) => [PAD.x + a, PAD.down + b, 90])];
  const near = (sx, sy, r) => Math.abs(x - sx) < r + w && y > sy - r * 0.8 - 30 && y < sy + r * 0.7 + h * 0.8;
  if (spots.some(([sx, sy, r]) => near(sx, sy, r))) return false;
  for (const [cell, seed, chance, r] of [[2100, 8300, 0.65, 90], [2300, 7300, 0.75, 130]]) { // the curios and the brutes
    const i = Math.floor(x / cell), j = Math.floor(y / cell);
    for (let b = j - 1; b <= j; b++) for (let a = i - 1; a <= i + 1; a++) { const s = spot(cell, seed, chance, a, b); if (s && near(s[0], s[1], r)) return false; }
  }
  return true;
}
const keep = (map, key, make) => { let v = map.get(key); if (v === undefined) { if (map.size > 6000) map.clear(); map.set(key, v = make()); } return v; };

const POOL = 1500, pools = new Map();
/** The pool of sweat of one big square, or null: { x, y, rx, ry }. */
const poolOf = (i, j) => keep(pools, i * 1009 + j, () => {
  const s = spot(POOL, 120, 0.62, i, j); if (!s) return null;
  const [x, y, h] = s, r = region(x, y), rx = 90 + h * 150; if (r === WHORL || r === DRY || r === NAIL || !clear(x, y + rx * 0.4, rx + 90, 160) || FIXED.some(f => Math.hypot(f.x - x, f.y - y) < 620)) return null;
  return { x, y, rx, ry: rx * 0.6 };
});
export const poolsIn = (x0, y0, x1, y1) => { const out = []; for (let j = Math.floor((y0 - 300) / POOL); j <= Math.floor((y1 + 300) / POOL); j++) for (let i = Math.floor((x0 - 300) / POOL); i <= Math.floor((x1 + 300) / POOL); i++) { const p = poolOf(i, j); if (p) out.push(p); } return out; };
/** How far out in pool p a spot is: under 1 is water. Cut square, with a wandering rim. */
export const wet = (p, x, y) => { const u = Math.abs(x - p.x) / p.rx, v = Math.abs(y - p.y) / p.ry; return u > 1.6 || v > 1.6 ? 9 : (u ** 2.7 + v ** 2.7) ** 0.37 + (noise(x / 70, y / 70, 33) - 0.5) * 0.42; };

const BIG = 400, bigs = new Map();
/** The giant whose foot is in one square, or null. */
const giantOf = (i, j) => keep(bigs, i * 1009 + j, () => {
  const x = (i + 0.1 + 0.8 * hash(i, j, 131)) * BIG, y = (j + 0.1 + 0.8 * hash(i, j, 132)) * BIG, r = region(x, y), list = GIANTS[r];
  if (!list.length || hash(i, j, 133) > (BIG / PER[r]) ** 2 * 1.5) return null;
  const kind = list[Math.floor(hash(i, j, 134) * list.length)], [hw, hh, w, h] = KIND[kind];
  if (!clear(x, y, w, h) || FIXED.some(f => Math.abs(f.x - x) < w + 330 && Math.abs(f.y - y) < 420)) return null;
  for (const p of poolsIn(x - 200, y - 200, x + 200, y + 200)) if (Math.abs(p.x - x) < p.rx * 1.4 + hw + 30 && Math.abs(p.y - y + hh) < p.ry * 1.4 + hh + 60) return null;
  return { kind, x, y, r, v: Math.floor(hash(i, j, 135) * 4), h: hash(i, j, 136) };
});
const giant = (i, j) => { const g = giantOf(i, j); if (!g) return null; for (let b = j - 1; b <= j + 1; b++) for (let a = i - 1; a <= i + 1; a++) { if ((b - j || a - i) > 0 || (!a && !b)) continue; const o = (b < j || (b === j && a < i)) ? giantOf(a, b) : null; if (o && Math.abs(o.x - g.x) < KIND[o.kind][0] + KIND[g.kind][0] + 60 && Math.abs(o.y - g.y) < 170) return null; } return g; };
/** How likely a hair grows on a spot: groves with open skin between. */
function thick(r, x, y) {
  const g = noise(x / 640, y / 640, 91);
  return r === SCALP ? (g > 0.42 ? 0.62 : 0.04) : r === FAIR ? (g > 0.66 ? 0.72 : 0.025) : r === FRECKLED ? (g > 0.68 ? 0.6 : 0.04) : r === DRY ? (g > 0.64 ? 0.42 : 0.03) : r === VEIN ? (g > 0.72 ? 0.42 : 0.015) : r === GOOSE ? (g > 0.6 ? 0.4 : 0.06) : r === SCAR ? 0.03 : 0;
}
const BLOCK = 600, SLOT = 120, blocks = new Map();
/** Everything whose foot is in one square of BLOCK px, the same every visit: { kind, x, y, r (region), v, h, lean }. */
const blockOf = (i, j) => keep(blocks, i * 1009 + j, () => {
  const x0 = i * BLOCK, y0 = j * BLOCK, out = [], big = [], inside = t => t.x >= x0 && t.x < x0 + BLOCK && t.y >= y0 && t.y < y0 + BLOCK;
  for (let b = Math.floor((y0 - 300) / BIG); b <= Math.floor((y0 + BLOCK + 300) / BIG); b++) for (let a = Math.floor((x0 - 300) / BIG); a <= Math.floor((x0 + BLOCK + 300) / BIG); a++) { const g = giant(a, b); if (g) big.push(g); }
  FIXED.forEach((f, k) => big.push({ ...f, r: FAIR, v: k % 4, h: hash(k, 3, 137), fixed: true, turn: f.kind === 'ear' ? (f.y > 9500 ? -1 : 1) : 0 }));
  out.push(...big.filter(inside));
  for (let b = 0; b < BLOCK / SLOT; b++) for (let a = 0; a < BLOCK / SLOT; a++) {
    const p = i * 5 + a, q = j * 5 + b, x = (p + 0.14 + 0.72 * hash(p, q, 141)) * SLOT, y = (q + 0.14 + 0.72 * hash(p, q, 142)) * SLOT, r = region(x, y), odd = hash(p, q, 143);
    if (odd > thick(r, x, y)) continue;
    const kind = hash(p, q, 144) < 0.24 ? 'bristle' : 'hair', [hw, hh, w, h] = KIND[kind];
    if (!clear(x, y, w, h) || big.some(g => Math.abs(g.x - x) < KIND[g.kind][0] + hw + 40 && Math.abs(g.y - KIND[g.kind][1] - y + hh) < KIND[g.kind][1] + hh + 46)) continue;
    if (poolsIn(x - 60, y - 60, x + 60, y + 60).some(o => Math.abs(o.x - x) < o.rx * 1.3 + hw && Math.abs(o.y - y) < o.ry * 1.3 + 30)) continue;
    out.push({ kind, x, y, r, v: Math.floor(hash(p, q, 145) * 6), h: hash(p, q, 146) });
  }
  for (const t of out) t.lean = t.turn || lean(t.x, t.y);
  return out;
});
/** Everything standing whose foot is in the box. */
export function things(x0, y0, x1, y1) {
  const out = [];
  for (let j = Math.floor(y0 / BLOCK); j <= Math.floor(y1 / BLOCK); j++) for (let i = Math.floor(x0 / BLOCK); i <= Math.floor(x1 / BLOCK); i++) for (const t of blockOf(i, j)) if (t.x >= x0 && t.x <= x1 && t.y >= y0 && t.y <= y1) out.push(t);
  return out;
}
/** Two of them you can walk under: only their legs are in the way. */
const LEGS = { staple: [134, 20], arch: [140, 34] };
const inFoot = (t, x, y) => { const [hw, hh] = KIND[t.kind], leg = LEGS[t.kind], dy = Math.abs(y - t.y + hh) / hh; return leg ? dy < 1 && Math.abs(Math.abs(x - t.x) - leg[0]) < leg[1] : (Math.abs(x - t.x) / hw) ** 3 + dy ** 3 < 1; };

export const nearPad = (x, y) => Math.hypot(x - PAD.x, y - PAD.y) <= 300 || Math.hypot(x - PAD.x, y - PAD.down) <= 300;

function solid(ws, x, y) {
  if (x < 40 || y < 40 || x > MW - 40 || y > MH - 40) return true;
  if (Math.hypot(x - NAVEL.x, (y - NAVEL.y) * 1.4) < 150) return true; // the navel's pit
  if (Math.abs(x - ODD[6].x) < 74 && Math.abs(y - ODD[6].y + 14) < 24) return true; // the loose tooth
  if (Math.abs(x - ODD[8].x + 80) < 52 && Math.abs(y - ODD[8].y + 6) < 18) return true; // the hair with the ring
  if (Math.abs(x - VALVE.x) < 84 && Math.abs(y - VALVE.y + 14) < 26) return true;
  return things(x - 240, y, x + 240, y + 150).some(t => inFoot(t, x, y)) || poolsIn(x, y, x, y).some(p => wet(p, x, y) < 0.94);
}
/** A game saved before something stood here: step out of it. */
function unstick(ws, p) { for (let r = 16; r < 700; r += 16) for (let k = 0; k < 16; k++) { const x = p.x + Math.cos(k * 0.3927) * r, y = p.y + Math.sin(k * 0.3927) * r; if (!solid(ws, x, y)) { p.x = Math.round(x); p.y = Math.round(y); return; } } }
const count = list => list.filter(Boolean).length;
const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };

function inReach(ws, player) {
  const list = [];
  const add = (thing, reach, what) => {
    const d = Math.hypot(player.x - thing.x, player.y - thing.y);
    if (d <= reach) list.push({ ...what, d, x: thing.x, y: thing.y });
  };
  ODD.forEach((o, i) => { if (!ws.odd[i]) add(o, 140, { odd: i }); });
  if (!ws.valve) add(VALVE, 170, { valve: true });
  if (!ws.listened) add(LISTEN, 190, { navel: true });
  return list.sort((a, b) => a.d - b.d);
}

export const derma = {
  name: 'Derma',
  mapW: MW,
  mapH: MH,
  pad: PAD,
  create: () => ({ odd: ODD.map(() => false), valve: false, listened: false, beasts: Beasts.make(), brutes: [], slain: {}, parasite: parasiteCreate() }),
  solid,

  arrive(state, ws, player) {
    ws.parasite ??= parasiteCreate();
    if (!ws.parasite.infected) {
      ws.parasite.infected = true;
      player.parasite = { patch: 1, stage: 0, sink: 0, grabbed: 0 };
      parasiteSpawnLump(ws);
      tell(player, 'DERMA: warm, soft, faintly pink, as far as you can see. The ground is skin.',
        'Something stings you as you step out — a lump under the skin has taken you.', 'It is growing on you, and you on it.',
        'Odd things are lost in it. Find six, then open the old pressure valve.',
        'The lump moves between four tunnels. Track it, close each tunnel, take a cure ingredient.');
    } else {
      tell(player, 'DERMA: warm, soft, faintly pink, as far as you can see. The ground is skin.',
        'Odd things are lost in it. Find six, then open the old pressure valve.',
        'Something has been living in it, too. Four somethings. If one finds you, E strikes, but only where it is soft.',
        'Out past the rocket there are bigger brutes as well. Each warns you before it strikes. Move, then hit back.');
    }
    if (ws.parasite.cure >= 4 && ws.parasite.lump) {
      tell(player, 'The cure is complete. Pour it into the navel to draw the Parasite out.');
    }
  },

  walked() {},
  tick(state, ws, out) {
    ws.parasite ??= parasiteCreate();
    Beasts.tick(state, ws, out);
    Brutes.tick(state, ws, out);
    if (state.tick % 25 === 0) for (const p of out) if (!p.hover?.on && !p.fling && !p.lift && solid(ws, p.x, p.y)) unstick(ws, p);
    if (ws.parasite.infected) {
      parasiteLumpTick(state, ws);
      parasiteBossTick(state, ws);
      for (const p of out) {
        const me = p.parasite;
        if (!me) continue;
        if (me.grabbed > 0) {
          p.frozen = 2;
          if (--me.grabbed === 0) { say(p, 'YOU TEAR FREE OF THE SKIN.'); }
        }
        const l = ws.parasite.lump;
        if (l && !l.dead && Math.hypot(p.x - l.x, p.y - l.y) < 80 && ws.parasite.stage < 4) {
          me.stage = ws.parasite.stage;
          say(p, `THE LUMP IS NEAR. SKIN STAGE ${ws.parasite.stage}: ${STAGE_NAME[ws.parasite.stage]}.`);
        }
      }
    }
  },

  target(state, ws, player) {
    if (ws.parasite.infected && ws.parasite.lump && !ws.parasite.lump.dead && ws.parasite.stage < 4) {
      const l = ws.parasite.lump;
      const d = Math.hypot(player.x - l.x, player.y - l.y);
      if (d < 120) return { x: l.x, y: l.y, d, what: 'lump', reach: 100 };
    }
    return Beasts.strikable(ws, player) ?? Brutes.strikable(ws, player) ?? (player.skin?.down ? null : inReach(ws, player)[0] ?? null);
  },

  use(state, ws, player) {
    if (ws.parasite.boss) return parasiteBossUse(state, ws, player);
    if (Beasts.strike(state, ws, player)) return;
    const t = inReach(ws, player)[0];
    if ((Brutes.strikable(ws, player) || !t) && Brutes.strike(state, ws, player)) return;
    if (!t) return;
    if (t.what === 'lump') {
      const l = ws.parasite.lump;
      const tunnel = ws.parasite.tunnels.find(tu => Math.hypot(l.x - tu.x, l.y - tu.y) < 140);
      if (tunnel) { parasiteCloseTunnel(state, ws, player, tunnel); return; }
      say(player, 'THE LUMP IS BETWEEN TUNNELS. FOLLOW IT TO ONE.');
      return;
    }
    if (t.odd !== undefined) {
      ws.odd[t.odd] = true;
      say(player, `${ODD_NAME[t.odd]} (${count(ws.odd)} OF 9)`);
      tell(player, `${ODD_NAME[t.odd]}.`, ODD_TEXT[t.odd]);
    } else if (t.valve) {
      ws.valve = true;
      say(player, 'PRESSURE VALVE OPEN');
      tell(player, 'The corroded valve turns with a dry squeal. Pressure evens out through the old pipes.', 'The redness around the seam fades.');
    } else if (ws.parasite.cure >= 4 && !ws.parasite.boss) {
      ws.parasite.boss = { hp: PARASITE_BOSS_HP, hole: null, grabbed: 0, phase: 'burst' };
      ws.parasite.lump = null;
      say(player, 'YOU POUR THE CURE INTO THE NAVEL.');
      tell(player, 'The cure sinks into the dark pit. The skin shudders.', 'Something rises from below — the Parasite has nowhere left to hide.');
    } else if (count(ws.odd) < 6 || !ws.valve) {
      tell(player, 'THE NAVEL: a deep, dark, round pit, and a faint vibration beneath it.', 'Find 6 oddities and open the pressure valve, then come back and listen.');
    } else {
      ws.listened = true;
      say(player, 'THE NAVEL: PRESSURE STEADIED');
      tell(player, 'The vibration settles into a low, even hum. The old pipes are flowing again.', 'Nothing answers. The skin is quiet.');
    }
  },

  objectives(ws) {
    const n = count(ws.odd);
    const p = ws.parasite ?? parasiteCreate();
    const rows = [ // the EXTRA line of the game is not needed to leave, so it only shows once it is done
      [n >= 6 ? `ODDITIES: ${n} FOUND` : `FIND 6 ODDITIES LOST IN THE SKIN (${n}/6)`, n >= 6],
      [ws.valve ? 'PRESSURE VALVE: OPEN' : 'OPEN THE PRESSURE VALVE', ws.valve],
      [ws.listened ? 'THE NAVEL: HEARD' : 'LISTEN AT THE NAVEL (SOUTH)', ws.listened],
      [n >= 9 ? 'EVERY ODDITY FOUND' : `FIND ALL 9 ODDITIES (${n}/9)`, n >= 9, true],
      [Beasts.dead(ws) >= 4 ? 'THE SKIN IS STILL' : `KILL THE FOUR THINGS IN THE SKIN (${Beasts.dead(ws)}/4)`, Beasts.dead(ws) >= 4, true],
    ];
    if (p.infected) {
      const closed = p.tunnels.filter(t => t.closed).length;
      rows.push([
        p.cure >= 4 ? 'PARASITE: POUR THE CURE INTO THE NAVEL'
          : `PARASITE: CLOSE THE TUNNELS (${closed}/4, CURE ${p.cure}/4)`,
        p.cure >= 4 && p.boss ? true : closed >= 4,
        true,
      ]);
      if (p.boss) rows.push([p.boss.hp > 0 ? `PARASITE BOSS: ${p.boss.hp} CHUNKS LEFT` : 'PARASITE BOSS: DEAD', !!p.boss && p.boss.hp <= 0, true]);
    }
    return rows;
  },
  music(ws, player) {
    // one of the things in the skin is up and close
    if ((ws.beasts ?? []).some(b => !b.dead && b.awake && Math.hypot(player.x - b.x, player.y - b.y) < 900)
      || (ws.brutes ?? []).some(b => Brutes.hunting(b) && Math.hypot(player.x - b.x, player.y - b.y) < 600)) return 'flesheng_boss';
    return MUSIC[(player.x >= MW / 2 ? 1 : 0) + (player.y >= MH / 2 ? 2 : 0)];
  },
};
