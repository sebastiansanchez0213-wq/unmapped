// LODESTONE, a planet of gray metal where everything that grows shines, and MOSSVALE, a world gone to moss.
// Rules for both. No drawing, no input. What grows where is worked out from the place, so it is the same every visit.

import { hash, noise } from './smallplanet.js';

export const W = 24000, H = 17000, PAD = { x: 8000, y: 10500 };

const say = (p, text) => { p.notice = text; p.noticeId = (p.noticeId ?? 0) + 1; };
const tell = (p, ...lines) => { p.talk = { n: (p.talk?.n ?? 0) + 1, lines }; };
const sayAll = (list, text) => { for (const p of list) say(p, text); };
const tellAll = (list, ...lines) => { for (const p of list) tell(p, ...lines); };
const near = (p, [x, y], r = 90) => Math.hypot(p.x - x, p.y - y) < r;
const row = (text, done) => Object.assign([text, done], { text, done });

// ---- what grows ----
export const CW = 108, CH = 72;
// ---- the areas: each planet has four, with its own things growing in it
// at: where its patches are; fill: how much of the ground is grown; wood: how many trees; small/tall: what grows
export const AREAS = {
  411: [
    { name: 'THE METAL WOODS', at: [[4830, 4500], [11170, 9670], [8000, 8670], [19000, 4000], [13000, 15000]], fill: 0.9, wood: 0.9, tall: [0, 1, 2, 3, 14, 15], small: [4, 5, 10, 4] },
    { name: 'THE REED FLATS', at: [[2830, 8670], [12670, 3330], [20500, 11000], [4000, 14500]], fill: 0.88, wood: 0.22, tall: [1, 14, 16], small: [6, 6, 7, 6, 11] },
    { name: 'THE FLOWER BEDS', at: [[13000, 9170], [3000, 2500], [8000, 10830], [22000, 2000], [19000, 15500]], fill: 0.8, wood: 0.3, tall: [0, 15, 16], small: [9, 9, 8, 11, 5] },
    { name: 'THE SHARD BARRENS', at: [[8000, 3170], [11330, 6000], [1500, 5500], [18500, 8000], [9000, 14500]], fill: 0.3, wood: 0.75, tall: [0, 3, 14, 16, 17], small: [12, 12, 13, 13, 11] },
  ],
  733: [
    { name: 'THE MOSSWOOD', at: [[8000, 7830], [4170, 3000], [12000, 2500], [20000, 5000], [6000, 14500]], fill: 0.9, wood: 0.92, tall: [0, 1, 2, 3, 16, 17], small: [4, 5, 6, 11] },
    { name: 'THE SOAK', at: [[3330, 7670], [13670, 9330], [21000, 12500], [12000, 15000]], fill: 0.72, wood: 0.6, tall: [-1, -1, -2, 2], small: [-3, -3, 13, 15, 5] },
    { name: 'THE GLOWCAP HOLLOWS', at: [[12670, 5670], [2500, 4330], [8000, 2830], [22000, 8500], [17000, 14000]], fill: 0.72, wood: 0.5, tall: [12, 18, 16], small: [9, 9, 10, 12, 4] },
    { name: 'THE SUN MEADOW', at: [[10500, 8330], [8000, 10830], [5000, 5330], [18000, 2000], [1500, 13000]], fill: 0.75, wood: 0.22, tall: [3, 17, 1], small: [14, 14, 6, 7, 8] },
  ],
};
/** The boardwalks over the Soak (they came from Lantern Marsh with the rest of it). */
export const BOARDS = [[[5330, 6830], [4500, 7370], [3500, 7530], [2500, 8130], [1330, 8170]], [[3500, 7530], [3580, 8670], [2920, 9420]], [[14830, 8670], [13920, 9200], [12830, 9500], [12420, 10330]]];
export function offWalk(x, y) {
  let d = 9999;
  for (const w of BOARDS) for (let i = 1; i < w.length; i++) { const [ax, ay] = w[i - 1], vx = w[i][0] - ax, vy = w[i][1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy))); d = Math.min(d, Math.hypot(x - ax - vx * t, y - ay - vy * t)); }
  return d;
}
/** Which area a spot is in (0..3): the nearest patch, with ragged edges. */
export function areaAt(seed, x, y) {
  const wx = x + (noise(x / 700, y / 700, seed + 7) - 0.5) * 1300, wy = y + (noise(x / 700, y / 700, seed + 8) - 0.5) * 1300;
  let best = 0, d = Infinity;
  AREAS[seed].forEach((a, i) => { for (const [px, py] of a.at) { const q = (wx - px) ** 2 + (wy - py) ** 2; if (q < d) { d = q; best = i; } } });
  return best;
}

/** The one thing growing in a cell, or null: { x, y, k (which plant), big (a tree: its trunk is solid) }. */
export function plantAt(seed, keep, i, j) {
  const x = Math.round((i + 0.15 + hash(i, j, seed + 1) * 0.7) * CW), y = Math.round((j + 0.15 + hash(i, j, seed + 2) * 0.7) * CH);
  if (x < 0 || y < 0 || x > W || y > H) return null;
  const a = AREAS[seed][areaAt(seed, x, y)];
  const big = i % 2 === 0 && j % 2 === 0 && hash(i, j, seed + 3) < a.wood, list = big ? a.tall : a.small; // (trees stand even where little else grows)
  if ((!big && hash(i, j, seed) > a.fill) || (seed === 733 && offWalk(x, y) < 70) || keep.some(([kx, ky, r]) => Math.hypot(x - kx, (y - ky) * 1.3) < r)) return null;
  return { x, y, k: list[hash(i, j, seed + 4) * list.length | 0], big };
}function trunkAt(seed, keep, x, y) {
  const ci = Math.floor(x / CW), cj = Math.floor(y / CH);
  for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) {
    const q = plantAt(seed, keep, i, j);
    if (q?.big && Math.hypot(q.x - x, (q.y - y) * 1.5) < 22) return true;
  }
  return false;
}
const offMap = (x, y) => x < 40 || y < 40 || x > W - 40 || y > H - 40;

// ================================================================= LODESTONE
// A beacon broke up and sank into the metal ground. A magnet finds its five pieces and drags them out, slowly:
// three long pulls to a piece, and you stand by it while it comes. Three of them are on islands in quicksilver.
export const NEEDLE = [8000, 5500]; // the beacon stands here
export const POOLS = [[3170, 7170], [13000, 7500], [8000, 1920]];
export const INNER = 170, OUTER = 420;
/** The two leaping posts of each pool: the one on the bank and the one on the islet. */
export const POSTS = POOLS.map(([x, y]) => ({ bank: [x, y + OUTER + 80], isle: [x, y + 90] }));
export const PIECES = [...POOLS.map(([x, y]) => [x, y - 70]), [3330, 2670], [12500, 3170]];
export const PIECE_NAMES = ['THE DISH', 'THE COIL', 'THE LAMP', 'THE STRUT', 'THE HEART'];
export const PULL = 480, PULLS = 3; // ticks to one pull, and pulls to a piece
export const MAGNET = [5500, 4500];
export const LODE_KEEP = [[PAD.x, PAD.y, 200], [NEEDLE[0], NEEDLE[1], 300], ...POOLS.map(([x, y]) => [x, y, OUTER + 110]), ...POSTS.map(p => [p.bank[0], p.bank[1], 190]), [MAGNET[0], MAGNET[1], 190], ...PIECES.slice(3).map(([x, y]) => [x, y, 200])];
export const LODE_SEED = 411;
export const poolAt = (x, y) => POOLS.findIndex(([px, py]) => { const d = Math.hypot(x - px, y - py); return d > INNER && d < OUTER; });

/** A save from the first Lodestone has other things in it: start its job again. */
function whole(ws) { if (!ws.dug) Object.assign(ws, { step: 0, won: false, has: false, dug: PIECES.map(() => 0), pull: null }); return ws; }
const got = ws => ws.dug.filter(n => n >= PULLS).length;
/** Where to stand to pull a piece: just below it. */
export const standAt = i => [PIECES[i][0], PIECES[i][1] + 30];

function lodeTarget(ws, p) {
  whole(ws);
  if (p.fling) return null;
  if (ws.step === 1 && near(p, MAGNET, 90)) return { magnet: true };
  for (const [i, post] of POSTS.entries()) for (const end of ['bank', 'isle']) if (near(p, post[end], 70)) return { post: i, end };
  for (const i of PIECES.keys()) if (ws.step === 2 && ws.dug[i] < PULLS && near(p, standAt(i), 90)) return { piece: i };
  if (near(p, NEEDLE, 140)) return { beacon: true };
  return null;
}

export const PLATES = 5;
function sharp(state, p) {
  if (p.iron < PLATES && (p.ironT = (p.ironT ?? 0) + 1) >= 420) { p.iron++; p.ironT = 0; } // (the suit mends)
  p.iron ??= PLATES;
  if (p.ironInv > 0) { p.ironInv--; return; }
  if (p.fling || p.untouched || p.power || state.auto) return;
  const ci = Math.floor(p.x / CW), cj = Math.floor(p.y / CH);
  for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) {
    const q = plantAt(LODE_SEED, LODE_KEEP, i, j);
    if (!q?.big || Math.hypot(p.x - q.x, (p.y - q.y) * 1.5) >= 34) continue;
    p.iron--; p.ironT = 0; p.ironInv = 60; p.zapped = (p.zapped ?? 0) + 1;
    const d = Math.hypot(p.x - q.x, p.y - q.y) || 1;
    p.coast = { x: (p.x - q.x) / d * 7, y: (p.y - q.y) / d * 7 };
    if (p.iron > 0) return say(p, 'THE METAL TREE CUTS YOU');
    p.iron = PLATES; delete p.coast; p.x = PAD.x; p.y = PAD.y + 40; p.ironInv = 120;
    return say(p, 'YOUR SUIT GAVE OUT. YOU WAKE BY YOUR SHIP');
  }
}

export const lodestone = {
  name: 'Lodestone', mapW: W, mapH: H, pad: PAD,
  create: () => whole({ t: 0 }),
  solid: (ws, x, y, p) => !p?.fling && (offMap(x, y) || poolAt(x, y) >= 0 || Math.hypot(x - NEEDLE[0], (y - NEEDLE[1]) * 1.6) < 70 || trunkAt(LODE_SEED, LODE_KEEP, x, y)),
  free: (ws, p) => !!p.fling,
  heavy: () => 0,
  speed: (ws, p) => (p.fling ? 0 : 1),
  arrive(state, ws, p) {
    whole(ws); delete p.fling; p.lift = 0; ws.pull = null;
    tell(p, 'LODESTONE. Every bit of it is gray metal, and it all shines.', ws.won ? 'The beacon is calling out again.' : 'Far NORTH a signal stutters, from somewhere under the ground.');
  },
  tick(state, ws, out) {
    whole(ws); ws.t++;
    for (const p of out) sharp(state, p);
    for (const p of out) {
      const f = p.fling; if (!f) continue;
      f.t++;
      const k = Math.min(1, f.t / f.n);
      p.x = f.a[0] + (f.b[0] - f.a[0]) * k; p.y = f.a[1] + (f.b[1] - f.a[1]) * k; p.lift = Math.round(Math.sin(k * Math.PI) * 150);
      if (k >= 1) { delete p.fling; p.lift = 0; }
    }
    // a pull goes on while someone stands by the piece
    const pull = ws.pull; if (!pull) return;
    const p = out.find(q => !q.fling && near(q, standAt(pull.i), 120));
    if (!p) { ws.pull = null; return; }
    if (++pull.t < PULL) return;
    ws.pull = null;
    const n = ++ws.dug[pull.i];
    if (n < PULLS) return say(p, n === 1 ? 'IT SNAGS. PRESS E TO PULL AGAIN' : 'NEARLY OUT. ONE MORE PULL (E)');
    if (got(ws) === PIECES.length) { ws.step = 3; return tell(p, `${PIECE_NAMES[pull.i]} tears free. That is all five.`, 'Carry them back to the beacon and set them in place.'); }
    say(p, `${PIECE_NAMES[pull.i]} COMES FREE (${got(ws)}/5)`);
  },
  walked() {},
  foes: () => [],
  target: (state, ws, p) => lodeTarget(ws, p),
  use(state, ws, p) {
    const t = lodeTarget(ws, p); if (!t) return;
    if (t.magnet) { ws.has = true; ws.step = 2; return tell(p, 'THE MAGNET. It jumps into your hand, and metal crumbs start circling you.', 'It hums toward the buried pieces. Stand by one and press E to pull.', 'Three lie on islands in lakes of quicksilver. The leaping posts wake for whoever holds it.'); }
    if (t.post !== undefined) {
      if (!ws.has) return say(p, 'THE POST IS DEAD. SOMETHING MAGNETIC WOULD WAKE IT');
      const post = POSTS[t.post], to = post[t.end === 'bank' ? 'isle' : 'bank'];
      ws.pull = null;
      p.fling = { a: [p.x, p.y], b: [to[0], to[1] + 30], t: 0, n: 45 };
      return say(p, 'THE POST PUSHES. UP YOU GO');
    }
    if (t.piece !== undefined) {
      if (ws.pull?.i === t.piece) return say(p, 'HOLD ON, IT IS COMING');
      ws.pull = { i: t.piece, t: 0 };
      return say(p, 'THE MAGNET BITES. STAY CLOSE');
    }
    if (ws.step === 0) { ws.step = 1; return tell(p, 'A broken beacon. Its five pieces have sunk into the ground.', 'Only a strong MAGNET will drag them out. One lies north-west of here, in the metal woods.'); }
    if (ws.step === 3) { ws.step = 4; ws.won = true; ws.has = false; return tellAll(Object.values(state.players), 'Piece by piece the beacon goes back together. It LIGHTS.', 'Every leaf on Lodestone turns to face it, ringing like small bells.'); }
    say(p, ws.won ? 'IT HUMS UNDER YOUR HAND' : ws.step === 1 ? 'FIND THE MAGNET, NORTH-WEST' : `IT STILL WANTS ${5 - got(ws)} PIECES`);
  },
  next(ws, p) {
    whole(ws);
    if (ws.won || p.fling) return null;
    const at = ([x, y]) => ({ x, y });
    if (ws.step === 1) return at(MAGNET);
    if (ws.step === 2) {
      const i = ws.pull ? ws.pull.i : ws.dug.findIndex(n => n < PULLS);
      if (i >= 3) return at(standAt(i));
      return at(Math.hypot(p.x - POOLS[i][0], p.y - POOLS[i][1]) <= INNER ? standAt(i) : POSTS[i].bank);
    }
    return at([NEEDLE[0], NEEDLE[1] + 110]);
  },
  objectives(ws) {
    whole(ws);
    return ['FIND THE BROKEN BEACON', 'PICK UP THE MAGNET', `DIG UP ITS PIECES (${got(ws)}/5)`, 'REBUILD THE BEACON'].map((t, i) => row(t, ws.step > i));
  },
  music: () => 'lodestone',
};

// ================================================================= MOSSVALE
// The moss is an infection. It creeps in on your ship. The curing powder holds it off: ring the ship with it,
// heal the great tree with it, and the tree gives its glowing berries.
export const TREE = [8000, 4830];
export const POWDER = [12670, 5670]; // the powder beds, in the glowcap hollows
export const HOLDS = 6; // pours in a full pouch
export const RING = [0, 1, 2, 3, 4, 5].map(i => [Math.round(PAD.x + Math.cos(i * 1.047 + 0.52) * 330), Math.round(PAD.y + Math.sin(i * 1.047 + 0.52) * 250)]);
export const ROOTS = [[TREE[0] - 250, TREE[1] + 245], [TREE[0] - 95, TREE[1] + 285], [TREE[0] + 95, TREE[1] + 285], [TREE[0] + 250, TREE[1] + 245]];
export const BERRY = [[TREE[0] - 175, TREE[1] + 260], [TREE[0], TREE[1] + 290], [TREE[0] + 175, TREE[1] + 260]];
export const CREEP_FROM = 1000, CREEP_TO = 190, HELD = 620; // how far off the moss is from the ship
export const MOSS_KEEP = [[PAD.x, PAD.y, 380], [TREE[0], TREE[1] + 180, 440], [POWDER[0], POWDER[1], 230]];
export const MOSS_SEED = 733;
/** Wet ground in the Soak: it drags at your boots. */
export const deep = (x, y) => areaAt(MOSS_SEED, x, y) === 1 && offWalk(x, y) > 54 && noise(x / 260, y / 260, 91) + (noise(x / 46, y / 46, 92) - 0.5) * 0.2 > 0.5 && Math.hypot(x - TREE[0], (y - TREE[1] - 220) * 1.3) > 430 + noise(x / 90, y / 90, 93) * 220;
const fromShip = p => Math.hypot(p.x - PAD.x, (p.y - PAD.y) * 1.25);

/** A save from the first Mossvale has other things in it: start its job again. */
function sound(ws) { if (!ws.ring) Object.assign(ws, { step: 0, won: false, pouch: 0, ring: RING.map(() => false), roots: ROOTS.map(() => false), berries: BERRY.map(() => false), creep: CREEP_FROM }); return ws; }

function mossTarget(ws, p) {
  sound(ws);
  if (near(p, POWDER, 130)) return { powder: true };
  for (const [i, at] of RING.entries()) if (ws.step === 1 && !ws.ring[i] && near(p, at, 80)) return { ring: i };
  for (const [i, at] of ROOTS.entries()) if (ws.step === 2 && !ws.roots[i] && near(p, at, 80)) return { root: i };
  for (const [i, at] of BERRY.entries()) if (ws.step === 3 && !ws.berries[i] && near(p, at, 80)) return { berry: i };
  return null;
}

export const mossvale = {
  name: 'Mossvale', mapW: W, mapH: H, pad: PAD,
  create: () => sound({ t: 0 }),
  solid: (ws, x, y) => offMap(x, y) || Math.hypot(x - TREE[0], (y - TREE[1] - 175) * 1.7) < 110 || trunkAt(MOSS_SEED, MOSS_KEEP, x, y),
  free: () => false,
  heavy: () => 0,
  speed: (ws, p) => (deep(p.x, p.y) || (ws.step < 2 && fromShip(p) > (ws.creep ?? CREEP_FROM) && fromShip(p) < CREEP_FROM + 200) ? 0.7 : 1),
  arrive(state, ws, p) {
    sound(ws);
    if (ws.won) return tell(p, 'MOSSVALE. The great tree shines, and the moss keeps its distance.');
    if (ws.step >= 2) return tell(p, 'MOSSVALE. Your ring of powder is still holding.');
    tell(p, 'MOSSVALE. The moss here is a sickness, and it grows while you watch.', 'It is creeping toward your ship.', 'A curing powder gathers in the GLOWCAP HOLLOWS, far north-east. Get some, fast.');
  },
  tick(state, ws) {
    sound(ws); ws.t++;
    // it closes in until the ring holds, then it is pushed back
    if (ws.step >= 2) ws.creep = Math.min(HELD, ws.creep + 2);
    else ws.creep = Math.max(CREEP_TO, ws.creep - 0.07);
  },
  walked() {},
  foes: () => [],
  target: (state, ws, p) => mossTarget(ws, p),
  use(state, ws, p) {
    const t = mossTarget(ws, p); if (!t) return;
    if (t.powder) {
      ws.pouch = HOLDS;
      if (ws.step === 0) { ws.step = 1; return tell(p, 'THE CURING POWDER, fine and pale. You fill a pouch with it: six pours.', 'Go back and ring your ship with it, so the moss cannot get in.'); }
      return say(p, 'THE POUCH IS FULL AGAIN');
    }
    if (t.berry !== undefined) {
      ws.berries[t.berry] = true;
      const n = ws.berries.filter(Boolean).length;
      if (n < BERRY.length) return say(p, `GLOW BERRIES (${n}/3)`);
      ws.step = 4; ws.won = true;
      return tellAll(Object.values(state.players), 'Your arms are full of light.', 'The great tree is well again, and the moss will not come near it, or your ship.');
    }
    if (!ws.pouch) return say(p, 'THE POUCH IS EMPTY. THE POWDER BEDS ARE NORTH-EAST');
    ws.pouch--;
    if (t.ring !== undefined) {
      ws.ring[t.ring] = true;
      const n = ws.ring.filter(Boolean).length;
      if (n < RING.length) return say(p, `THE MOSS SHRINKS FROM THE POWDER (${n}/6)`);
      ws.step = 2;
      return tell(p, 'The ring is closed. The moss stops, and draws back.', 'North of here a great tree is choking under it.', 'Fill your pouch again, and pour the powder on its four roots.');
    }
    ws.roots[t.root] = true;
    const n = ws.roots.filter(Boolean).length;
    if (n < ROOTS.length) return say(p, `THE BARK SHOWS THROUGH (${n}/4)`);
    ws.step = 3; ws.pouch = 0;
    return tell(p, 'The moss falls from the tree in great sheets.', 'All along its branches, berries light up. Pick them.');
  },
  next(ws, p) {
    sound(ws);
    if (ws.won) return null;
    const at = ([x, y]) => ({ x, y });
    if (ws.step === 0 || (ws.step < 3 && !ws.pouch)) return at(POWDER);
    if (ws.step === 1) return at(RING[ws.ring.indexOf(false)]);
    if (ws.step === 2) return at(ROOTS[ws.roots.indexOf(false)]);
    return at(BERRY[ws.berries.indexOf(false)]);
  },
  objectives(ws) {
    sound(ws);
    const count = a => a.filter(Boolean).length;
    return ['GET THE CURING POWDER', `RING YOUR SHIP WITH IT (${count(ws.ring)}/6)`, `HEAL THE GREAT TREE (${count(ws.roots)}/4)`, `PICK THE GLOW BERRIES (${count(ws.berries)}/3)`].map((t, i) => row(t, ws.step > i));
  },
  music: () => 'mossvale',
};
