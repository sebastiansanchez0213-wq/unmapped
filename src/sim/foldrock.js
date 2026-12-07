// FOLDROCK (web only): the world is one thin sheet. A lever folds a flap of it over onto the rest: the flap lands, back
// side up, on top of whatever is there (a chasm, a wall, the very ground it hid), and whoever stands on it is carried
// across. Unfold it and you ride back, to the far side of whatever it crossed. Four fold rooms hold the four corner
// pins of the Pressboard; the paper-folk of Creaseton want the world pressed flat. No drawing, no input.

import { gain } from './bag.js';
import { ITEMS } from './items.js';

export const TILE = 128, COLS = 48, ROWS = 36, MW = COLS * TILE, MH = ROWS * TILE;
export const PAD = { x: 24 * TILE, y: 29 * TILE, down: 29 * TILE + 500 };

ITEMS.fold_crease = ['Crease Bone', 'A smooth bone folder. Master Fold gives it to anyone who brings back a corner pin. Run it along a thing and the thing remembers being folded.'];
ITEMS.fold_scrap = ['Paper Scrap', 'A torn corner of printed paper, with half a word on it. The paper-folk trade in these, and nobody agrees what they say.'];
ITEMS.paper_crown = ['Paper Crown', 'Folded for you by the whole of Creaseton from the very last sheet of the world. It sits slightly crooked. It is perfect.'];

// ---- the sheet ----
const FRONT = Array.from({ length: ROWS }, () => Array(COLS).fill(' '));
const BACK = Array.from({ length: ROWS }, () => Array(COLS).fill(' '));
const put = (c, r, ch) => { if (c >= 0 && r >= 0 && c < COLS && r < ROWS) FRONT[r][c] = ch; };
const box = (c0, r0, c1, r1, ch) => { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) put(c, r, ch); };
const ENT = []; // markers found in the rooms: { kind, layer, c, r, fold? }

// the fold rooms. front rows, back rows (inside the flap's rectangle), the flap, and where it sits
export const FOLDS = [
  { name: 'THE GUTTER FLAP', axis: 'v', k: 6 + 4, rect: [7 + 4, 2 + 2, 10 + 4, 4 + 2] },
  { name: 'THE FIRST RIVER FLAP', axis: 'v', k: 6 + 28, rect: [7 + 28, 4, 10 + 28, 6] },
  { name: 'THE SECOND RIVER FLAP', axis: 'v', k: 12 + 28, rect: [13 + 28, 4, 16 + 28, 6] },
  { name: 'THE HALL FLAP', axis: 'h', k: 1 + 26, rect: [3 + 4, 0 + 26, 8 + 4, 1 + 26] },
  { name: 'THE BACK PAGE FLAP', axis: 'v', k: 5 + 34, rect: [6 + 34, 1 + 26, 10 + 34, 5 + 26] },
];
for (const f of FOLDS) { const [a, b, c, d] = f.rect; f.c0 = a; f.r0 = b; f.c1 = c; f.r1 = d; }
const ROOMS = [
  { at: [4, 2], name: 'THE GUTTER', front: ['############', '#S...  ....#', '#....  .P..#', '.0...  ..0.#', '#....  ....#', '#....  ....#', '############'], back: { at: [7, 2], rows: ['...S', '.a..', '....'] } },
  { at: [28, 2], name: 'THE TWO RIVERS', front: ['##################', '#....  ....  ....#', '#....  ....  .P..#', '.1...  12..  ..2.#', '#.S..  ....  ....#', '#....  ....  ....#', '##################'], back: { at: [7, 2], rows: ['....', '.b..', '....'] }, back2: { at: [13, 2], rows: ['....', '.c..', '..S.'] } },
  { at: [4, 26], name: 'THE OVERLAP HALL', front: ['############', '#...P.3....#', '#          #', '#          #', '#..........#', '.3.......S.#', '############'], back: { at: [3, 0], rows: ['......', '..d...'] } },
  { at: [34, 26], name: 'THE BACK PAGE', front: ['############', '#..........#', '#..........#', '...P.......#', '#.......S..#', '#..........#', '############'], back: { at: [6, 1], rows: ['.....', '.....', '..e..', '.....', '.....'] } },
];

function build() {
  for (const room of ROOMS) {
    const [oc, or] = room.at;
    room.front.forEach((row, j) => [...row].forEach((ch, i) => {
      const c = oc + i, r = or + j;
      if (ch === ' ' || ch === '#' || ch === '.') { put(c, r, ch); return; }
      put(c, r, '.');
      if (ch === 'P') ENT.push({ kind: 'pin', layer: 'front', c, r, room: ROOMS.indexOf(room) });
      else if (ch === 'S') ENT.push({ kind: 'scrap', layer: 'front', c, r });
      else if (ch >= '0' && ch <= '9') ENT.push({ kind: 'lever', layer: 'front', c, r, fold: +ch });
    }));
    for (const bk of [room.back, room.back2]) {
      if (!bk) continue;
      bk.rows.forEach((row, j) => [...row].forEach((ch, i) => {
        const c = oc + bk.at[0] + i, r = or + bk.at[1] + j;
        BACK[r][c] = '.';
        if (ch === 'S') ENT.push({ kind: 'scrap', layer: 'back', c, r });
        else if (ch >= 'a' && ch <= 'e') ENT.push({ kind: 'lever', layer: 'back', c, r, fold: ch.charCodeAt(0) - 97 });
      }));
    }
  }
  // Creaseton: a walled plaza with four gates, the landing field south of it, and the ways between
  box(18, 11, 29, 22, '#'); box(19, 12, 28, 21, '.');
  box(23, 11, 24, 11, '.'); box(23, 22, 24, 22, '.'); box(18, 16, 18, 17, '.'); box(29, 16, 29, 17, '.');
  box(16, 24, 31, 33, '.'); box(23, 23, 24, 23, '.');
  box(32, 28, 33, 29, '.'); // out to the Back Page
  box(3, 6, 4, 17, '.'); box(3, 16, 18, 17, '.'); // the Gutter: west door, down and along to the west gate
  box(23, 6, 28, 7, '.'); box(23, 6, 24, 11, '.'); // the Two Rivers
  box(15, 30, 15, 31, '.'); // the Overlap Hall's south end opens onto the field
  box(30, 16, 40, 17, '.'); box(40, 8, 41, 17, '.'); // (a long way round, so the east gate leads somewhere)
  box(38, 8, 41, 8, '.'); box(26, 28, 31, 29, '.');
  for (const [c, r] of [[22, 14], [26, 19], [20, 19], [20, 28], [28, 31], [3, 12], [10, 16], [35, 16], [40, 12]]) ENT.push({ kind: 'scrap', layer: 'front', c, r });
}
build();
export const ENTS = ENT.map((e, i) => ({ id: i, ...e }));
export const SCRAPS = ENTS.filter(e => e.kind === 'scrap');
export const PINS = ENTS.filter(e => e.kind === 'pin');
export const LEVERS = ENTS.filter(e => e.kind === 'lever');
export const INITIAL_MASK = 1 << 4;

const mirror = (f, c, r) => (f.axis === 'v' ? [2 * f.k + 1 - c, r] : [c, 2 * f.k + 1 - r]);
const inRect = (f, c, r) => c >= f.c0 && c <= f.c1 && r >= f.r0 && r <= f.r1;

// ---- what a mask of folds looks like ----
const cache = new Map();
export function eff(mask) {
  let e = cache.get(mask);
  if (e) return e;
  const g = FRONT.map(row => row.slice()), from = Array.from({ length: ROWS }, () => Array(COLS).fill(-1));
  FOLDS.forEach((f, i) => { if (mask & (1 << i)) for (let r = f.r0; r <= f.r1; r++) for (let c = f.c0; c <= f.c1; c++) g[r][c] = ' '; });
  FOLDS.forEach((f, i) => {
    if (!(mask & (1 << i))) return;
    for (let r = f.r0; r <= f.r1; r++) for (let c = f.c0; c <= f.c1; c++) {
      if (BACK[r][c] === ' ') continue;
      const [dc, dr] = mirror(f, c, r);
      if (dc < 0 || dr < 0 || dc >= COLS || dr >= ROWS) continue;
      g[dr][dc] = '.'; from[dr][dc] = i;
    }
  });
  e = { g, from };
  cache.set(mask, e);
  return e;
}
export const walkable = (mask, c, r) => c >= 0 && r >= 0 && c < COLS && r < ROWS && eff(mask).g[r][c] === '.';
// ground that is floor under every mask and reachable on foot from the ship under both: where survey stations may go
const STABLE = (() => {
  const ok = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
  const a = eff(0).g, b = eff(INITIAL_MASK).g, seen = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
  const loose = (c, r) => FOLDS.some(f => inRect(f, c, r) || (() => { const [mc, mr] = mirror(f, c, r); return inRect(f, mc, mr); })());
  const todo = [[Math.floor(PAD.x / TILE), Math.floor(PAD.y / TILE)]];
  while (todo.length) {
    const [c, r] = todo.pop();
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS || seen[r][c] || a[r][c] !== '.' || b[r][c] !== '.') continue;
    seen[r][c] = true;
    todo.push([c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]);
  }
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) ok[r][c] = seen[r][c] && !loose(c, r);
  return ok;
})();
export const solid = (ws, x, y, player) => {
  const c = Math.floor(x / TILE), r = Math.floor(y / TILE);
  if (player && player.x === -9999) return !(STABLE[r]?.[c]); // survey stations: only on ground that never moves
  return !walkable(ws.mask, c, r);
};
const centre = (c, r) => ({ x: c * TILE + TILE / 2, y: r * TILE + TILE / 2 });

/** Where an entity is under this mask, or null if it is face down or covered. */
export function placed(mask, e) {
  if (e.layer === 'back') {
    const f = FOLDS[e.kind === 'lever' ? e.fold : FOLDS.findIndex(fl => inRect(fl, e.c, e.r))];
    if (!f || !(mask & (1 << FOLDS.indexOf(f)))) return null;
    const [dc, dr] = mirror(f, e.c, e.r);
    return { c: dc, r: dr };
  }
  for (let i = 0; i < FOLDS.length; i++) if ((mask & (1 << i)) && inRect(FOLDS[i], e.c, e.r)) return null;
  if (eff(mask).from[e.r][e.c] >= 0) return null; // a flap lies over it
  return { c: e.c, r: e.r };
}

/** Fold i toggled: where does a body at (x, y) end up (carried with the paper), or null for "someone is in the way". */
export function carried(mask, i, x, y) {
  const f = FOLDS[i], on = !(mask & (1 << i)), c = Math.floor(x / TILE), r = Math.floor(y / TILE);
  const [mc, mr] = [f.axis === 'v' ? 2 * (f.k + 1) * TILE - x : x, f.axis === 'h' ? 2 * (f.k + 1) * TILE - y : y];
  if (on) {
    if (inRect(f, c, r)) return { x: mc, y: mr };
    for (let rr = f.r0; rr <= f.r1; rr++) for (let cc = f.c0; cc <= f.c1; cc++) {
      if (BACK[rr][cc] === ' ') continue;
      const [dc, dr] = mirror(f, cc, rr);
      if (dc === c && dr === r) return null; // you stand where it would land
    }
    return { x, y };
  }
  if (eff(mask).from[r]?.[c] === i) return { x: mc, y: mr };
  return { x, y };
}

// ---- the folk of Creaseton ----
const at = (c, r) => ({ c, r, ...centre(c, r) });
export const NPCS = [
  { id: 'master', name: 'MASTER FOLD', look: 0, ...at(23, 13) }, { id: 'gluey', name: 'GLUEY', look: 1, ...at(20, 17) }, { id: 'inkwell', name: 'INKWELL', look: 2, ...at(26, 17) },
  { id: 'snip', name: 'CUTTER SNIP', look: 3, ...at(20, 13) }, { id: 'lacewing', name: 'LACEWING', look: 4, ...at(27, 13) }, { id: 'pressman', name: 'THE PRESSMAN', look: 5, ...at(23, 20) },
  { id: 'scribe', name: 'SCRIBE QUILL', look: 6, ...at(27, 20) },
];
export const PRESS = at(23, 16);
export const NOTES = [['snip', 'lacewing'], ['inkwell', 'gluey'], ['scribe', 'master']];
export const BEASTS = [{ kind: 'crane', c0: 17, c1: 30, r: 26 }, { kind: 'fox', c0: 19, c1: 28, r: 30 }, { kind: 'mouse', c0: 20, c1: 27, r: 14 }];
export const beastAt = (k, t) => { const b = BEASTS[k], u = (Math.sin(t / 520 + k * 2.1) + 1) / 2; return { x: (b.c0 + u * (b.c1 - b.c0)) * TILE + 64, y: b.r * TILE + 64, face: Math.cos(t / 520 + k * 2.1) < 0 ? -1 : 1 }; };

const say = (p, t) => { p.notice = t; p.noticeId++; };
const tell = (p, ...lines) => { p.talk = { n: (p.talk?.n ?? 0) + 1, lines }; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const count = l => l.filter(Boolean).length;
const REACH = 76;
const byId = id => NPCS.find(n => n.id === id);

function visible(ws) {
  const out = [];
  for (const n of NPCS) out.push({ kind: 'npc', n, ...n });
  for (const e of ENTS) {
    if (e.kind === 'scrap' && ws.got['s' + e.id]) continue;
    if (e.kind === 'pin' && ws.pins[e.room]) continue;
    const p = placed(ws.mask, e);
    if (p) out.push({ ...e, ...centre(p.c, p.r), cell: p });
  }
  out.push({ kind: 'press', ...PRESS });
  BEASTS.forEach((_, k) => out.push({ kind: 'beast', k, ...beastAt(k, ws.t) }));
  return out;
}
export const visibleThings = visible;
const nearest = (ws, p, only) => {
  let best = null;
  for (const e of visible(ws)) {
    if (only && !only(e)) continue;
    const d = dist(p, e);
    if (d <= (e.kind === 'lever' || e.kind === 'pin' ? 60 : REACH) && (!best || d < best.d)) best = { ...e, d };
  }
  return best;
};

function toggle(state, ws, player, i) {
  const next = ws.mask ^ (1 << i), people = Object.values(state.players).filter(p => p.area === 'planet' && !p.hover?.on);
  const moves = people.map(p => carried(ws.mask, i, p.x, p.y));
  if (moves.some(m => m === null)) return say(player, 'SOMEONE IS STANDING WHERE THE FLAP WOULD LAND');
  people.forEach((p, k) => { p.x = moves[k].x; p.y = moves[k].y; });
  ws.mask = next; ws.foldT[i] = ws.t;
  say(player, `${FOLDS[i].name}: ${next & (1 << i) ? 'FOLDED OVER' : 'UNFOLDED'}`);
  // anyone left standing on paper that is gone: set on the nearest floor
  for (const p of people) if (solid(ws, p.x, p.y)) { const s = nearestFloor(ws, p); p.x = s.x; p.y = s.y; }
}
function nearestFloor(ws, p) {
  for (let R = 1; R < 12; R++) for (let dc = -R; dc <= R; dc++) for (let dr = -R; dr <= R; dr++) {
    const c = Math.floor(p.x / TILE) + dc, r = Math.floor(p.y / TILE) + dr;
    if (walkable(ws.mask, c, r)) return centre(c, r);
  }
  return { x: PAD.x, y: PAD.y };
}

function speak(state, ws, p, npc) {
  const d = (ws.said[npc.id] = (ws.said[npc.id] ?? 0) + 1), L = (...l) => tell(p, ...l);
  const to = NOTES.findIndex(([, b]) => b === npc.id), from = NOTES.findIndex(([a]) => a === npc.id);
  if (to >= 0 && ws.note === to) { ws.note = -1; ws.notes[to] = true; ws.scraps += 1; say(p, 'NOTE DELIVERED: +1 SCRAP'); return L(`${npc.name}: A note from ${byId(NOTES[to][0]).name}? They never say it to my face. Thank you.`); }
  if (from >= 0 && !ws.notes[from] && ws.note < 0 && ws.master && !ws.given[from]) { ws.given[from] = true; ws.note = from; say(p, `A NOTE FOR ${byId(NOTES[from][1]).name}`); return L(`${npc.name}: Would you carry this to ${byId(NOTES[from][1]).name}? Folded small, so it will not tear.`); }
  switch (npc.id) {
    case 'master':
      if (!ws.master) {
        ws.master = true;
        return L('MASTER FOLD: Careful where you stand. We are a very thin people on a very thin world.',
          'The world has been creasing itself in the night. The four corners have folded in on themselves, and the four pins that held the sheet flat are lost in them.',
          'Each corner is a fold room. A lever folds a flap over; the flap lands face down, back side up, and whoever stands on it rides along. Fold, step on, fold back, and you are across.',
          'Bring me the pins. Then press the world flat at the Pressboard, with every flap unfolded and a dab of Gluey\'s paste.');
      }
      if (ws.flat) return L('MASTER FOLD: Flat. Not a crease in it. I have not slept this well since I was a sheet.');
      if (count(ws.pins) === 4 && !ws.flat) return L('MASTER FOLD: All four pins! The Pressboard, then. Everything unfolded, mind, or it will press a crease in forever.');
      return L(['MASTER FOLD: The back of a thing is a different place. Remember that.', 'MASTER FOLD: If you are standing on a flap when it unfolds, you go where it goes. That is not a bug. It is the whole trade.'][d % 2]);
    case 'gluey':
      if (ws.scraps >= 3 && ws.paste < 1 && !ws.flat) { ws.scraps -= 3; ws.paste++; say(p, 'PASTE: 1'); return L('GLUEY: Three scraps for a dab of paste. Do not eat it. Everyone tries once.'); }
      return L(`GLUEY: Paste is three scraps. You have ${ws.scraps}. Scraps lie everywhere, face up or face down.`);
    case 'inkwell':
      if (ws.scraps >= 1 && !ws.inked) { ws.inked = true; gain(state, p, 'fold_scrap'); return L('INKWELL: A scrap! May I keep one corner? It says something about a river. Here, take the other half.'); }
      return L('INKWELL: I write on the backs of things. They are always the better half.');
    case 'snip': return L('CUTTER SNIP: I cut. That is my whole trade. I would cut the folds out of the world if they let me. They will not let me.');
    case 'lacewing': return L('LACEWING: When I fold I go somewhere else. Do you go somewhere else? I go to a place with ducks.');
    case 'pressman': return L(ws.flat ? 'THE PRESSMAN: It is done. I stand here out of habit.' : 'THE PRESSMAN: The Pressboard is the big plate in the middle. Four pins in the corners and the whole world lies down. If it is folded when it presses, it stays folded.');
    case 'scribe': return L('SCRIBE QUILL: Everything is written twice: on the front, and the back, and neither is complete.');
    default: return L(`${npc.name}: Mind the crease.`);
  }
}

function use(state, ws, player) {
  const t = nearest(ws, player);
  if (!t) return;
  if (t.kind === 'npc') return speak(state, ws, player, t.n);
  if (t.kind === 'lever') return toggle(state, ws, player, t.fold);
  if (t.kind === 'pin') {
    ws.pins[t.room] = true;
    say(player, `A CORNER PIN (${count(ws.pins)}/4)`);
    if (count(ws.pins) === 1) gain(state, player, 'fold_crease');
    return;
  }
  if (t.kind === 'beast') {
    if (ws.petted[t.k]) return say(player, 'IT RUSTLES CONTENTEDLY');
    ws.petted[t.k] = true; ws.scraps += 1;
    return say(player, `YOU PET A PAPER ${BEASTS[t.k].kind.toUpperCase()} (${count(ws.petted)}/3): +1 SCRAP`);
  }
  if (t.kind === 'press') {
    if (ws.flat) return tell(player, 'The Pressboard is warm. The whole world lies under it, flat and calm.');
    if (count(ws.pins) < 4) return tell(player, `THE PRESSBOARD: four pins in four corners. You have ${count(ws.pins)}.`);
    if (ws.paste < 1) return tell(player, 'THE PRESSBOARD wants a dab of paste to hold the pins. Gluey makes it: three scraps.');
    if (ws.mask !== 0) return tell(player, 'THE WORLD IS NOT FLAT. Every flap must be unfolded, or the press will crease it for ever.', `Still folded: ${FOLDS.filter((_, i) => ws.mask & (1 << i)).map(f => f.name).join(', ')}.`);
    ws.paste--; ws.flat = true;
    gain(state, player, 'paper_crown');
    say(player, 'THE WORLD IS PRESSED FLAT');
    return tell(player, 'The four pins sink in. The sheet breathes out and lies down, edge to edge, smooth as a held breath.', 'All of Creaseton folds you a crown out of the last scrap. It is slightly crooked. It is perfect.');
  }
}

export const foldrock = {
  name: 'Foldrock', mapW: MW, mapH: MH, pad: PAD,
  create: () => ({ t: 0, mask: INITIAL_MASK, foldT: FOLDS.map(() => -999), pins: [false, false, false, false], got: {}, scraps: 0, paste: 0, master: false, flat: false,
    said: {}, inked: false, petted: [false, false, false], note: -1, given: [false, false, false], notes: [false, false, false] }),
  solid,
  arrive(state, ws, player) {
    tell(player, 'FOLDROCK: the whole planet is one sheet of rock-paper, and it folds. Black is the nothing beyond the edge of the paper.',
      'North of the ship stands Creaseton, a walled town of paper-folk. Master Fold is by the north gate. Four fold rooms hide the corner pins.');
  },
  walked(state, ws, player) { if (!player.hover?.on && solid(ws, player.x, player.y)) { const s = nearestFloor(ws, player); player.x = s.x; player.y = s.y; } },
  tick(state, ws, out) {
    ws.t++;
    for (const p of out) {
      if (p.hover?.on) continue;
      for (const e of SCRAPS) {
        if (ws.got['s' + e.id]) continue;
        const pl = placed(ws.mask, e);
        if (pl && dist(p, centre(pl.c, pl.r)) < 56) { ws.got['s' + e.id] = true; ws.scraps++; say(p, `A SCRAP (${Object.keys(ws.got).length}/${SCRAPS.length})`); }
      }
    }
  },
  target(state, ws, player) { return nearest(ws, player); },
  use,
  objectives(ws) {
    const got = Object.keys(ws.got).length, pins = ws.pins;
    return [
      ['SPEAK TO MASTER FOLD IN CREASETON (NORTH OF THE SHIP)', ws.master],
      ['THE GUTTER: FOLD ACROSS THE CHASM (NORTH-WEST) FOR THE FIRST PIN', pins[0]],
      ['THE TWO RIVERS: FOLD ACROSS BOTH (NORTH-EAST) FOR THE SECOND PIN', pins[1]],
      ['THE OVERLAP HALL: FOLD INTO THE LOCKED ROOM (SOUTH-WEST) FOR THE THIRD PIN', pins[2]],
      ['THE BACK PAGE: UNFOLD THE HIDDEN GARDEN (SOUTH-EAST) FOR THE FOURTH PIN', pins[3]],
      ['BUY A DAB OF PASTE FROM GLUEY (3 SCRAPS)', ws.paste > 0 || ws.flat],
      ['UNFOLD EVERY FLAP, THEN PRESS THE WORLD FLAT AT THE PRESSBOARD', ws.flat],
      [`EXTRA: FIND ALL ${SCRAPS.length} PAPER SCRAPS (${got}/${SCRAPS.length})`, got >= SCRAPS.length, true],
      [`EXTRA: PET THE THREE PAPER CREATURES (${count(ws.petted)}/3)`, count(ws.petted) >= 3, true],
      [`EXTRA: DELIVER THE THREE NOTES (${count(ws.notes)}/3)`, count(ws.notes) >= 3, true],
    ];
  },
  music: (ws, p) => (p.x < 18 * TILE || p.x > 30 * TILE || p.y < 11 * TILE ? 'foldrock_rooms' : 'foldrock_paper'),
};
void centre;
