// SLANT (web only): gravity points EAST. You stand on the west face of every cliff, walk along it (up and down the
// screen), and fall off its ends onto the next face down. Going back WEST (up) takes help: ropes you hang yourself,
// wind vents, spring moss (press LEFT on it) and tilt stones, which turn gravity west for a while. Leanhold and the
// other cliff cities hang on the faces. No drawing, no input; the state is plain data.

import { hash } from './smallplanet.js';
import { gain } from './bag.js';
import { ITEMS } from './items.js';

export const TILE = 96, COLS = 64, ROWS = 80, MW = COLS * TILE, MH = ROWS * TILE;
export const PAD = { x: 8 * TILE, y: 26 * TILE, down: 26 * TILE + 500 };
export const AIR = 0, ROCK = 1, ROPE = 2, GUST = 3, SPRING_HI = 4, SPRING_LO = 5, COVER = 6;
export const TILT_TICKS = 900, RX = 18, ACC = 0.35, MAXFALL = 9, GUSTV = 2.6;
const SPRING = { [SPRING_HI]: [14, 90], [SPRING_LO]: [8, 40] }; // speed, ticks

ITEMS.slant_knot = ['Knot Token', 'A palm-sized knot of plaited rope that the Ropewright gives to those who hang a line for the Hangfolk. It never comes undone.'];
ITEMS.slant_glint = ['Glint', 'A bright chip of mica from a ledge nobody walks to. The Hangfolk trade it for pegs, or just hold it up to the light.'];
ITEMS.plumb_charm = ['Plumb Charm', 'A little weight on a thread, from the Great Plumb Bob. Hang it up and everything in the room leans a little less.'];

// the rock: from which column on it is solid, by row (the west mass is cols 0 to 15, the ship's plumb room cut into it)
const FACE = r => (r < 14 ? 22 : r < 32 ? 30 : r < 48 ? 40 : r < 64 ? 50 : 58);
export const PLATE = { c: 15, r0: 16, r1: 36 };
export const inPlate = (x, y) => x < (PLATE.c + 1) * TILE && y >= PLATE.r0 * TILE && y < (PLATE.r1 + 1) * TILE;

const GRID = new Uint8Array(COLS * ROWS);
{
  const set = (c, r, v) => { GRID[r * COLS + c] = v; };
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (c <= PLATE.c && !(r >= PLATE.r0 && r <= PLATE.r1)) set(c, r, ROCK);
      else if (c >= FACE(r)) set(c, r, ROCK);
    }
  }
  const run = (r, c0, c1, v) => { for (let c = c0; c <= c1; c++) set(c, r, v); };
  const col = (c, r0, r1, v) => { for (let r = r0; r <= r1; r++) set(c, r, v); };
  run(24, 16, 29, ROPE); // the landing line from the plate to Leanhold
  col(24, 17, 22, ROCK); set(24, 19, ROPE); run(19, 23, 29, ROPE); // Upper Lean, and its ladder
  run(14, 21, 28, GUST); // the vent up to the Crown
  col(28, 38, 42, ROCK); // the bell ledge (stand on its east side in a tilt)
  set(50, 48, SPRING_HI); set(50, 52, SPRING_LO); col(47, 50, 52, ROCK); // the springs, and the gallery
  col(58, 74, 77, COVER); run(74, 59, 63, AIR); for (let r = 74; r <= 77; r++) run(r, 59, 63, AIR); // the well (opens when its rope is hung)
}
const HOOKS = [
  { name: 'LEANHOLD LINE', c: 29, r: 31, row: 32, c0: 29, c1: 39 },
  { name: 'SUMP LINE', c: 49, r: 63, row: 64, c0: 49, c1: 57 },
  { name: 'WELL LINE', c: 57, r: 73, row: 74, c0: 57, c1: 63 },
];
export { HOOKS };

export function codeAt(ws, c, r) {
  if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return ROCK;
  if (ws?.hooks) for (let k = 0; k < 3; k++) if (ws.hooks[k] && r === HOOKS[k].row && c >= HOOKS[k].c0 && c <= HOOKS[k].c1) return ROPE;
  const v = GRID[r * COLS + c];
  return v === COVER ? (ws?.hooks?.[2] ? AIR : ROCK) : v;
}
const rockCode = v => v === ROCK || v === SPRING_HI || v === SPRING_LO;
const rockCell = (ws, c, r) => rockCode(codeAt(ws, c, r));
const rockAt = (ws, x, y) => rockCell(ws, Math.floor(x / TILE), Math.floor(y / TILE));
export const cellOf = (x, y) => [Math.floor(x / TILE), Math.floor(y / TILE)];

/** Is this spot blocked? You keep a little off any rock, either side. */
export function solid(ws, x, y, player) {
  if (player && player.x === -9999) { // survey stations: only beside a street
    const c = Math.floor(x / TILE), r = Math.floor(y / TILE);
    return rockAt(ws, x, y) || ![c - 1, c, c + 1].some(k => standable(ws, k, r));
  }
  return rockAt(ws, x, y) || rockAt(ws, x - RX, y) || rockAt(ws, x + RX, y);
}
export const standable = (ws, c, r) => codeAt(ws, c, r) === AIR && rockCell(ws, c + 1, r) && !(c <= PLATE.c);
/** x for standing in column c on its east-side floor, or on a west-side floor (under a tilt). */
export const standX = (c, side = 'E') => (side === 'W' ? c * TILE + RX + 1 : c * TILE + TILE - RX - 1);

// ---- gravity ----

export function gdir(ws, p, now = ws.t) {
  if (inPlate(p.x, p.y)) return null;
  return p.sl?.tilt && p.sl.tilt.until > now ? [-1, 0] : [1, 0];
}

function slide(ws, p, dx, dy) { // a little at a time; false if it ran into something
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 2));
  for (let i = 0; i < n; i++) {
    const x = p.x + dx / n, y = p.y + dy / n;
    if (solid(ws, x, y, p)) return false;
    p.x = x; p.y = y;
  }
  return true;
}

/** What the world does to a body after it has walked this tick (same for the bot's look-ahead). */
export function settle(ws, p, now, keys) {
  const s = p.sl ??= { px: p.x, py: p.y, fall: 0, launch: 0, lv: 0, lx: 0, cool: 0 };
  const g = gdir(ws, p, now);
  if (!g || p.hover?.on) { s.fall = 0; s.launch = 0; s.px = p.x; s.py = p.y; return; }
  const dx = p.x - s.px, dy = p.y - s.py, [c0, r0] = cellOf(p.x, p.y);
  if (s.cool > 0) s.cool--;
  const rope = codeAt(ws, c0, r0) === ROPE;
  const gustNear = () => codeAt(ws, c0, r0) === GUST || codeAt(ws, Math.floor((p.x - 85) / TILE), r0) === GUST;
  const against = dx * g[0] + dy * g[1];
  if (against < -0.001 && Math.abs(dx) < 14 && Math.abs(dy) < 14 && s.launch <= 0) {
    const sup = codeAt(ws, Math.floor((s.px + g[0] * (RX + 3)) / TILE), r0);
    if (!rope && SPRING[sup] && s.cool <= 0 && solid(ws, s.px + g[0] * 3, s.py, p)) { // jump off spring moss
      s.launch = SPRING[sup][1]; s.lv = SPRING[sup][0]; s.cool = 40;
      p.x = s.px; p.y = s.py;
    } else if (!rope && !gustNear()) { p.x = g[0] ? s.px : p.x; p.y = g[1] ? s.py : p.y; }
    else if (!rope && codeAt(ws, c0, r0) !== GUST) s.wade = 2; // stepping into the wind: gravity lets go for a moment
  }
  const [c, r] = cellOf(p.x, p.y), code = codeAt(ws, c, r);
  if (code === ROPE) { s.fall = 0; s.launch = 0; }
  else if (s.launch > 0) { s.launch--; slide(ws, p, -g[0] * s.lv, -g[1] * s.lv); s.fall = 0; }
  else if (s.wade > 0) { s.wade--; s.fall = 0; }
  else if (code === GUST) { slide(ws, p, -GUSTV, 0); s.fall = 0; }
  else if (solid(ws, p.x + g[0] * 3, p.y + g[1] * 3, p)) s.fall = 0;
  else {
    s.fall = Math.min(MAXFALL, s.fall + ACC);
    if (!slide(ws, p, g[0] * s.fall, g[1] * s.fall)) s.fall = 0;
    if (keys && !g[1]) { /* air control is the ordinary walking, already done */ }
  }
  s.px = p.x; s.py = p.y;
}

/** The engine's own step for a pressed key, then the world: for the bot's look-ahead. */
export function body(ws, p, k, now) {
  const dx = k.y ? 0 : k.x, dy = k.y;
  const sp = ws.bob === 1 && p.id === ws.bobBy ? 2.4 : 3;
  if (dx && !solid(ws, p.x + dx * sp, p.y, p)) p.x += dx * sp;
  if (dy && !solid(ws, p.x, p.y + dy * sp, p)) p.y += dy * sp;
  settle(ws, p, now, k);
}

// ---- the people and things ----

const at = (c, r, side = 'E') => ({ c, r, x: side === 'M' ? c * TILE + 48 : standX(c, side), y: r * TILE + 48 });
const npc = (id, name, c, r, role, look) => ({ id, name, role, look, ...at(c, r) });
export const NPCS = [
  npc('warden', 'WARDEN TILT', 29, 26, 'warden', 0), npc('knot', 'KNOT THE ROPEWRIGHT', 29, 21, 'wright', 1), npc('pegger', 'PEGGY THE PEGGER', 29, 28, 'pegger', 2),
  npc('hearth', 'COOK HEARTH', 29, 17, 'cook', 3), npc('mama', 'MAMA PLUMB', 23, 18, 'mama', 4), npc('axis', 'ELDER AXIS', 21, 5, 'axis', 5),
  npc('spinner', 'SPINNER WEFT', 21, 9, 'spinner', 6), npc('dangle', 'YOUNG DANGLE', 21, 11, 'kid', 7), npc('herder', 'HERDER BILLY', 39, 36, 'herder', 8),
  npc('sump', 'MOTHER SUMP', 49, 56, 'sump', 9), npc('clank', 'SMITH CLANK', 49, 54, 'smith', 10), npc('ply', 'DIVER PLY', 49, 60, 'diver', 11),
  npc('rook', 'DIGGER ROOK', 57, 67, 'digger', 12),
];
export const PEGS = [[29, 15], [29, 18], [29, 27], [29, 30], [23, 20], [39, 34], [39, 38], [39, 43], [39, 46], [49, 53], [49, 58], [49, 61], [21, 4], [21, 12], [46, 51], [57, 66], [57, 68], [57, 72]].map(([c, r], i) => ({ i, ...at(c, r) }));
export const GLINTS = [[23, 17, 'E'], [46, 49, 'E'], [29, 41, 'W'], [63, 77, 'E'], [21, 8, 'E'], [39, 33, 'E']].map(([c, r, s], i) => ({ i, ...at(c, r, s) }));
export const BELLS = [at(23, 21), at(29, 40, 'W'), at(46, 50)].map((b, i) => ({ i, ...b }));
export const STONES = [at(39, 40), at(57, 70)].map((b, i) => ({ i, ...b }));
export const HOOK_AT = HOOKS.map(h => at(h.c, h.r));
export const CROWN = at(21, 3);
export const BOB = at(63, 75);
// cling crabs, which patrol a street and can be petted
export const CRABS = [{ c: 29, r0: 19, r1: 24 }, { c: 39, r0: 41, r1: 45 }, { c: 49, r0: 57, r1: 62 }];
export const crabAt = (k, t) => { const m = CRABS[k], u = (Math.sin(t / 160 + k * 2) + 1) / 2; return { x: standX(m.c), y: (m.r0 + u * (m.r1 - m.r0)) * TILE + 48, face: Math.cos(t / 160 + k * 2) < 0 ? -1 : 1 }; };
export const PARCELS = [['hearth', 'axis'], ['spinner', 'clank'], ['clank', 'warden']];

const say = (p, t) => { p.notice = t; p.noticeId++; };
const tell = (p, ...lines) => { p.talk = { n: (p.talk?.n ?? 0) + 1, lines }; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const count = l => l.filter(Boolean).length;
const byId = id => NPCS.find(n => n.id === id);
const REACH = 78;

function everything(ws) {
  const out = [];
  for (const n of NPCS) out.push({ kind: 'npc', n, ...n });
  for (const p of PEGS) if (!ws.got['p' + p.i]) out.push({ kind: 'peg', ...p });
  for (const g of GLINTS) if (!ws.got['g' + g.i]) out.push({ kind: 'glint', ...g });
  BELLS.forEach(b => out.push({ kind: 'bell', ...b }));
  STONES.forEach(b => out.push({ kind: 'stone', ...b }));
  HOOK_AT.forEach((b, i) => out.push({ kind: 'hook', i, ...b }));
  out.push({ kind: 'crown', ...CROWN });
  if (ws.bob === 0 && ws.hooks[2]) out.push({ kind: 'bob', ...BOB });
  CRABS.forEach((_, k) => out.push({ kind: 'crab', k, ...crabAt(k, ws.t) }));
  return out;
}
const nearest = (ws, p, only) => {
  let best = null;
  for (const e of everything(ws)) {
    if (only && !only(e)) continue;
    const d = dist(p, e);
    if (d <= REACH && (!best || d < best.d)) best = { ...e, d };
  }
  return best;
};

// ---- talk ----

function pay(ws, p, n, what) { ws.pegs += n; say(p, `${what}: +${n} PEG${n > 1 ? 'S' : ''} (${ws.pegs})`); }

function speak(state, ws, p, npc) {
  const d = (ws.said[npc.id] = (ws.said[npc.id] ?? 0) + 1);
  const L = (...l) => tell(p, ...l);
  const parcelFor = PARCELS.findIndex(([a]) => a === npc.id), parcelTo = PARCELS.findIndex(([, b]) => b === npc.id);
  if (parcelTo >= 0 && ws.parcel === parcelTo) {
    ws.parcel = -1; ws.parcels[parcelTo] = true;
    pay(ws, p, 2, 'PARCEL DELIVERED');
    return L(`${npc.name}: Is that from ${byId(PARCELS[parcelTo][0]).name}? Hanging by a thread, that one, always. Thank you.`);
  }
  if (parcelFor >= 0 && !ws.parcels[parcelFor] && ws.parcel < 0 && ws.warden && !ws.given[parcelFor]) {
    ws.given[parcelFor] = true; ws.parcel = parcelFor;
    say(p, `A PARCEL FOR ${byId(PARCELS[parcelFor][1]).name}`);
    return L(`${npc.name}: Take this to ${byId(PARCELS[parcelFor][1]).name}, would you? You are the only one who walks between the faces.`);
  }
  switch (npc.role) {
    case 'warden':
      if (!ws.warden) {
        ws.warden = true;
        return L('WARDEN TILT: Welcome to Leanhold. Down is that way. Always has been. Hold on to something.',
          'Our world leans, and it is leaning more. The Great Plumb Bob that held it true fell down the Long Drop to the Sump, and nobody could climb out with it.',
          'You can climb. I have seen your kind walk up a rope. Get pegs, get coils from Knot, hang lines as you go down, and bring the Bob up to the Crown, high in the north.',
          'Falling is free. It is the way up that costs.');
      }
      if (ws.bob === 2) return L('WARDEN TILT: The room leans back toward true. I have not felt that since I was a pup.');
      return L(['WARDEN TILT: The way up is rope, wind, moss and a tilt stone. Mix them.', 'WARDEN TILT: Ring the three bells. They tell the Bob you are coming.'][d % 2]);
    case 'wright': {
      if (ws.pegs >= 3) { ws.pegs -= 3; ws.coils++; ws.bought++; if (ws.bought === 1) gain(state, p, 'slant_knot'); say(p, `ROPE COIL: ${ws.coils} (BOUGHT ${ws.bought}/3)`); return L('KNOT: Three pegs, one coil. Hang it from a hook and it stays hung until the world ends.'); }
      return L(`KNOT: Three pegs buys a coil of line. You have ${ws.pegs}. Pegs lie on every ledge, if you will look.`);
    }
    case 'smith':
      if (ws.pegs >= 3 && ws.bought < 6) { ws.pegs -= 3; ws.coils++; ws.bought++; say(p, `ROPE COIL: ${ws.coils} (BOUGHT ${ws.bought})`); return L('SMITH CLANK: Same rates as upstairs. Three pegs. I forge the hooks, I may as well sell the line.'); }
      return L(`SMITH CLANK: Three pegs a coil. You have ${ws.pegs}.`, 'Down here the wall is hot on one side and cold on the other. We sleep sideways.');
    case 'pegger': case 'diver': {
      const g = Object.keys(ws.got).filter(k => k[0] === 'g').length - ws.traded;
      if (g > 0) { ws.traded++; pay(ws, p, 2, 'GLINT TRADED'); if (ws.traded === 1) gain(state, p, 'slant_glint'); return L(`${npc.name}: Mica! Look how it throws the light. Two pegs for it.`); }
      return L(`${npc.name}: Bring me a glint from a ledge nobody walks to, and I will give two pegs.`);
    }
    case 'cook':
      return L(['COOK HEARTH: Everything we cook goes in the pot sideways. The soup does not mind. The soup has opinions about nothing.', 'COOK HEARTH: A hanging stove is the best stove. The smoke goes where it likes.'][d % 2]);
    case 'mama':
      return L('MAMA PLUMB: I rang the first bell in my youth, up the ladder. It is on the ledge by my door. Ring it, and think of us.');
    case 'axis':
      if (ws.bob === 2) return L('ELDER AXIS: It hangs true. For the first time in nine hundred years I can pour tea without a plan.');
      return L('ELDER AXIS: The Crown hook is there, by my door. Bring the Bob when you have it and hang it.', 'Take the wind vent from the top of Leanhold. It will lift you to us. We cannot come down; we are far too well attached.');
    case 'spinner': return L('SPINNER WEFT: I spin the cloud-silk. It hangs in long threads and falls up when the moon is wrong.');
    case 'kid': return L('YOUNG DANGLE: Do you fall UP where you come from? Is it true? Does it hurt?');
    case 'herder': return L('HERDER BILLY: My goats lean into the wall all day. The lean goat is the wisest goat. Stand still and one may let you pet it.');
    case 'sump':
      ws.sumpTalk = true;
      if (ws.bob >= 1) return L('MOTHER SUMP: You have it! The Bob. It is warm, is it not? Take it up the lines. Do not let go. Tilt stones will not carry its weight.');
      return L('MOTHER SUMP: The Bob lies in the Well, far down on the Sump wall. Digger Rook keeps the cover. Hang the well line at the hook, and the cover will open.',
        'Go in, take the Bob, climb out by the lines you hung. A tilt stone cannot lift it. Nothing but your own hands.');
    case 'digger': return L('DIGGER ROOK: The cover opens when the well line hangs. I never had the rope for it. I had the opinion.');
    default: return L(`${npc.name}: Hold on.`);
  }
}

function use(state, ws, player) {
  const t = nearest(ws, player, e => e.kind !== 'peg' && e.kind !== 'glint');
  if (!t) return;
  if (t.kind === 'npc') return speak(state, ws, player, t.n);
  if (t.kind === 'bell') {
    if (!ws.bells[t.i]) { ws.bells[t.i] = true; say(player, `A BELL RINGS (${count(ws.bells)}/3)`); }
    else say(player, 'DONG');
    return;
  }
  if (t.kind === 'stone') {
    if (ws.bob === 1 && ws.bobBy === player.id) return say(player, 'THE STONE WILL NOT TURN UNDER THE BOB');
    player.sl ??= { px: player.x, py: player.y, fall: 0, launch: 0, lv: 0, cool: 0 };
    player.sl.tilt = { until: ws.t + TILT_TICKS };
    return say(player, 'THE STONE TURNS: GRAVITY FALLS WEST');
  }
  if (t.kind === 'hook') {
    if (ws.hooks[t.i]) return say(player, 'THE LINE HANGS');
    if (ws.coils < 1) return say(player, 'YOU NEED A ROPE COIL (KNOT OR SMITH CLANK, 3 PEGS)');
    ws.coils--; ws.hooks[t.i] = true;
    return say(player, `${HOOKS[t.i].name}: HUNG`);
  }
  if (t.kind === 'bob') {
    ws.bob = 1; ws.bobBy = player.id;
    say(player, 'YOU LIFT THE PLUMB BOB. IT IS HEAVY, AND WARM');
    return tell(player, 'The Bob hums, very low. You are slower with it, and tilt stones will not turn under it. Carry it up, by line, spring and wind, to the Crown.');
  }
  if (t.kind === 'crown') {
    if (ws.bob !== 1) return tell(player, 'The Crown hook, bare. It is waiting for the Plumb Bob.');
    ws.bob = 2;
    gain(state, player, 'plumb_charm');
    say(player, 'THE PLUMB BOB HANGS');
    return tell(player, 'The hook takes the Bob and the whole of Slant breathes out. Far below, every bell rings by itself. The lean eases a little.', 'Elder Axis laughs until they have to hold on.');
  }
  if (t.kind === 'crab') {
    if (ws.crabs[t.k]) return say(player, 'THE CLING CRAB CLICKS CONTENTEDLY');
    ws.crabs[t.k] = true;
    return say(player, `YOU PET A CLING CRAB (${count(ws.crabs)}/3)`), pay(ws, player, 1, 'IT GIVES YOU A PEG');
  }
}

export const slant = {
  name: 'Slant', mapW: MW, mapH: MH, pad: PAD,
  create: () => ({ t: 0, pegs: 0, coils: 0, bought: 0, got: {}, hooks: [false, false, false], bells: [false, false, false], warden: false, sumpTalk: false,
    bob: 0, bobBy: null, said: {}, traded: 0, crabs: [false, false, false], parcel: -1, given: [false, false, false], parcels: [false, false, false] }),
  solid,
  speed: (ws, p) => (ws.bob === 1 && p.id === ws.bobBy ? 0.8 : 1),
  arrive(state, ws, player) {
    tell(player, 'SLANT: gravity here points EAST. Step off this plate and you fall that way, onto the face of the cliff. You can walk up and down a face, and fall off its ends. LEFT will not climb: for that you need ropes, wind, moss and tilt stones.',
      'Leanhold hangs on the cliff face to the east. A rope runs back to this plate along the landing line: climb it to come home.');
  },
  walked(state, ws, player) { settle(ws, player, ws.t); },
  tick(state, ws, out) {
    ws.t++;
    for (const p of out) {
      if (p.hover?.on) continue;
      if (p.sl?.tilt && p.sl.tilt.until === ws.t) say(p, 'THE TILT ENDS: GRAVITY IS EAST AGAIN');
      for (const e of [...PEGS.filter(k => !ws.got['p' + k.i]).map(k => ['p', k]), ...GLINTS.filter(k => !ws.got['g' + k.i]).map(k => ['g', k])]) {
        if (dist(p, e[1]) < 44) { ws.got[e[0] + e[1].i] = true; if (e[0] === 'p') pay(ws, p, 1, 'A PEG'); else say(p, `A GLINT (${Object.keys(ws.got).filter(k => k[0] === 'g').length}/6)`); }
      }
    }
  },
  target(state, ws, player) { return nearest(ws, player, e => e.kind !== 'peg' && e.kind !== 'glint'); },
  use,
  objectives(ws) {
    const gl = Object.keys(ws.got).filter(k => k[0] === 'g').length;
    return [
      ['SPEAK TO WARDEN TILT IN LEANHOLD (EAST OF THE SHIP)', ws.warden],
      [`BUY 3 ROPE COILS, 3 PEGS EACH (${Math.min(3, ws.bought)}/3)`, ws.bought >= 3],
      ['HANG THE LEANHOLD LINE (HOOK AT THE SOUTH END OF THE STREET)', ws.hooks[0]],
      [`RING THE THREE BELLS: LADDER, TILT, SPRING (${count(ws.bells)}/3)`, count(ws.bells) >= 3],
      ['SPEAK TO MOTHER SUMP IN SUMPTOWN (FAR DOWN)', ws.sumpTalk],
      ['HANG THE SUMP LINE (SOUTH END OF SUMPTOWN)', ws.hooks[1]],
      ['HANG THE WELL LINE (HOOK ON THE SUMP WALL)', ws.hooks[2]],
      ['LIFT THE PLUMB BOB FROM THE WELL', ws.bob >= 1],
      ['HANG THE BOB AT THE CROWN HOOK (NORTH, UP THE VENT)', ws.bob === 2],
      [`EXTRA: PET THE THREE CLING CRABS (${count(ws.crabs)}/3)`, count(ws.crabs) >= 3, true],
      [`EXTRA: FIND ALL 6 GLINTS ON THE HIGH LEDGES (${gl}/6)`, gl >= 6, true],
      [`EXTRA: DELIVER THE THREE PARCELS (${count(ws.parcels)}/3)`, count(ws.parcels) >= 3, true],
    ];
  },
  music: (ws, p) => (p.y > 62 * TILE ? 'slant_sump' : 'slant_face'),
};
void hash;
