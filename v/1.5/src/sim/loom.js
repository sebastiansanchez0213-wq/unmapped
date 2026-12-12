// LOOM (web only): the ground is woven. Three gaps have come unwoven, and what is left of the cloth there lies in
// strips: pull a winch and its strips slide one square along (and round). Line the cloth up into a way across, fetch
// the spool on the far side of each, and weave the Great Loom. No drawing, no input; the state is plain data.

export const MW = 6000, MH = 4800;
export const PAD = { x: 3000, y: 2300, down: 3500 }; // the ship lies between the two, whichever way its door faces
export const TILE = 128, COLS = 7, LEDGE = 160, MOAT = 48;
export const WIDE = TILE * COLS;
export const LOOM = { x: 3000, y: 4200 };

// Each gap: its left edge and near side, its strips as they lie when whole (top first), which strips each winch drags,
// and how many pulls out of true it starts.
export const GAPS = [
  { name: 'THE SHORT GAP', left: 252, bottom: 1700, strips: ['..#....', '..##...', '...#...'], links: [[0], [1], [2]], messed: [5, 0, 2] },
  { name: 'THE TANGLED GAP', left: 2552, bottom: 1700, strips: ['.....#.', '...###.', '...#...', '##.#...'], links: [[0, 1], [1, 2], [2, 3], [3]], messed: [5, 3, 2, 5] },
  { name: 'THE KNOTTED GAP', left: 4852, bottom: 1700, strips: ['.#.....', '.###...', '...#.#.', '#..###.', '.....##'], links: [[0, 2], [1], [2, 3], [3, 4], [4, 0]], messed: [5, 2, 1, 1, 0] },
];
for (const g of GAPS) {
  g.rows = g.strips.length;
  g.top = g.bottom - g.rows * TILE - LEDGE;
  g.winches = g.links.map((_, i) => ({ x: Math.round(g.left + (i + 0.5) * WIDE / g.links.length), y: g.bottom + 100 }));
  g.spool = { x: g.left + WIDE / 2, y: g.top + 70 };
}

/** The loose ends: threads that go up, and do not stop. */
export const ENDS = [[900, 4100], [5200, 4100], [1900, 4400], [4300, 4300], [1500, 1700]].map(([x, y]) => ({ x, y }));
const END_TEXT = [
  'You tug it. Very far above, something tugs back.',
  'The thread is warm. It is the same gold as a string on a stage you have not stood on yet.',
  'It goes up past where the sky ought to be. Somebody has hold of the other end.',
  'You pull hard. For a moment your own arm moves a little late.',
  'Tied round it, very small, a label in careful letters: DO NOT CUT. YET.'];
const SPOOLS = ['RED', 'BLUE', 'GOLD'];

const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const count = list => list.filter(Boolean).length;
const wrap = n => ((n % COLS) + COLS) % COLS;

/** How far each strip of gap k has slid after these pulls of each winch. */
export function slid(k, pulls) {
  const at = GAPS[k].strips.map(() => 0);
  GAPS[k].links.forEach((rows, i) => { for (const r of rows) at[r] = wrap(at[r] + pulls[i]); });
  return at;
}
export const cloth = (k, at, row, col) => col >= 0 && col < COLS && GAPS[k].strips[row][wrap(col - at[row])] === '#';

/** Is there cloth all the way across gap k, with its strips slid like this? */
export function across(k, at) {
  const { rows } = GAPS[k], seen = new Set(), look = [];
  for (let c = 0; c < COLS; c++) if (cloth(k, at, rows - 1, c)) look.push([rows - 1, c]);
  while (look.length) {
    const [r, c] = look.pop(), key = r * COLS + c;
    if (seen.has(key)) continue;
    seen.add(key);
    if (r === 0) return true;
    for (const [nr, nc] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) if (nr >= 0 && nr < rows && cloth(k, at, nr, nc)) look.push([nr, nc]);
  }
  return false;
}

/** Which gap (x, y) is in, moat and all, or -1. */
export const gapAt = (x, y) => GAPS.findIndex(g => x > g.left - MOAT && x < g.left + WIDE + MOAT && y > g.top - MOAT && y < g.bottom);

function solid(ws, x, y) {
  if (x < 40 || y < 40 || x > MW - 40 || y > MH - 40) return true;
  if (Math.abs(x - LOOM.x) < 130 && y > LOOM.y - 80 && y < LOOM.y) return true;
  const k = gapAt(x, y);
  if (k < 0) return false;
  const g = GAPS[k];
  if (x < g.left || x >= g.left + WIDE || y < g.top) return true;
  if (y < g.top + LEDGE) return false;
  return !cloth(k, ws.at[k], Math.floor((y - g.top - LEDGE) / TILE), Math.floor((x - g.left) / TILE));
}

/** From where p stands out on gap k, is there still cloth to walk back to the near bank? */
function home(ws, k, p) {
  const g = GAPS[k], mouth = g.top + LEDGE;
  const seen = new Set(), look = [[p.y < mouth ? -1 : Math.floor((p.y - mouth) / TILE), Math.floor((p.x - g.left) / TILE)]]; // row -1: the far ledge
  while (look.length) {
    const [r, c] = look.pop(), key = r < 0 ? -1 : r * COLS + c;
    if (seen.has(key)) continue;
    seen.add(key);
    if (r === g.rows - 1) return true;
    const next = r < 0 ? Array.from({ length: COLS }, (_, i) => [0, i]) : [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]];
    for (const [nr, nc] of next) if (nr < 0 || (nr < g.rows && cloth(k, ws.at[k], nr, nc))) look.push([nr, nc]);
  }
  return false;
}

/** Somebody else's pull can leave you with no way back, and the winches are all on this side: you are set down there. */
function catchStranded(ws, everyone) {
  for (const p of everyone) {
    if (p.area !== 'planet' || (p.hover?.on || p.untouched)) continue;
    const k = gapAt(p.x, p.y);
    if (k < 0 || p.x < GAPS[k].left || p.x >= GAPS[k].left + WIDE || p.y < GAPS[k].top || home(ws, k, p)) continue;
    p.y = GAPS[k].bottom + 60;
    say(p, 'THE CLOTH SLIDES AWAY. A THREAD CATCHES YOU AND SETS YOU BACK.');
  }
}

/** Pull winch i of gap k: its strips slide one along, and carry whoever stands on them. */
function pull(ws, k, i, everyone) {
  const g = GAPS[k];
  for (const row of g.links[i]) ws.at[k][row] = wrap(ws.at[k][row] + 1);
  ws.pulled = { k, rows: g.links[i], t: ws.ticks };
  for (const p of everyone) {
    if (p.area !== 'planet' || p.x < g.left || p.x >= g.left + WIDE) continue;
    const row = Math.floor((p.y - g.top - LEDGE) / TILE);
    if (p.y >= g.bottom || !g.links[i].includes(row)) continue;
    p.x += TILE;
    if (p.x >= g.left + WIDE) p.x -= WIDE;
  }
  catchStranded(ws, everyone);
}

function inReach(ws, player) {
  const list = [];
  const add = (thing, reach, what) => { const d = dist(player, thing); if (d <= reach) list.push({ ...what, d, x: thing.x, y: thing.y }); };
  GAPS.forEach((g, k) => {
    g.winches.forEach((w, i) => add(w, 70, { winch: [k, i] }));
    if (!ws.spool[k]) add(g.spool, 90, { spool: k });
  });
  ENDS.forEach((e, i) => { if (!ws.end[i]) add(e, 90, { end: i }); });
  if (!ws.woven) add({ x: LOOM.x, y: LOOM.y + 30 }, 170, { loom: true });
  return list.sort((a, b) => a.d - b.d);
}

export const loom = {
  name: 'Loom',
  mapW: MW,
  mapH: MH,
  pad: PAD,
  create: () => ({ at: GAPS.map((g, k) => slid(k, g.messed)), spool: [false, false, false], end: ENDS.map(() => false), woven: false, ticks: 0, pulled: null }),
  solid,

  arrive(state, ws, player) {
    tell(player, 'LOOM: the ground under you is woven, over and under, as far as you can see. Three long gaps have come unwoven to the north.',
      'What cloth is left in each gap lies in strips. Pull a winch (E) and the strips with its colours slide one square along, and round.',
      'Line them into a way across and take the spool on the far side. Seven pulls of a winch put its strips back as they were.',
      'Bring all three spools to the Great Loom, south of the ship.');
  },

  walked() {},
  tick(state, ws) { if (++ws.ticks % 50 === 0) catchStranded(ws, Object.values(state.players)); },

  target(state, ws, player) {
    return inReach(ws, player)[0] ?? null;
  },

  use(state, ws, player) {
    const t = inReach(ws, player)[0];
    if (!t) return;
    if (t.winch) {
      const [k, i] = t.winch;
      pull(ws, k, i, Object.values(state.players));
      if (across(k, ws.at[k])) say(player, 'THE CLOTH MEETS: THERE IS A WAY ACROSS');
    } else if (t.spool !== undefined) {
      ws.spool[t.spool] = true;
      say(player, `THE ${SPOOLS[t.spool]} SPOOL (${count(ws.spool)} OF 3)`);
    } else if (t.end !== undefined) {
      ws.end[t.end] = true;
      tell(player, END_TEXT[t.end]);
    } else if (count(ws.spool) < 3) {
      tell(player, 'THE GREAT LOOM: taller than the ship, strung with nothing.', `It wants three spools. You have ${count(ws.spool)}.`);
    } else {
      ws.woven = true;
      player.zapped = (player.zapped ?? 0) + 1;
      say(player, 'THE LOOM IS WOVEN');
      tell(player, 'The shuttle goes by itself. The gaps close, thread by thread, under your feet and everyone else’s.',
        'One thread will not lie down. It stands straight up out of the cloth, drawn tight from above.', 'Somebody is weaving too.');
    }
  },

  objectives(ws) {
    const n = count(ws.spool), e = count(ws.end);
    return [
      [n >= 3 ? 'THE THREE SPOOLS: FOUND' : `FETCH THE SPOOLS ACROSS THE GAPS (${n}/3)`, n >= 3],
      [ws.woven ? 'THE GREAT LOOM: WOVEN' : 'WEAVE THE GREAT LOOM', ws.woven],
      [e >= 5 ? 'EVERY LOOSE END TUGGED' : `TUG THE LOOSE ENDS (${e}/5)`, e >= 5, true],
    ];
  },
  music: () => 'horizon',
};
