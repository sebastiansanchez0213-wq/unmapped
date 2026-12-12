// GAMBIT (Gambit.java), the chess planet. One wide land of squares with chasms; the White King's army is scattered.
// Free the knights (a knight's tour), the bishops (cross the sentries' diagonals) and the rooks (light four beacons),
// hire the White Queen, then beat the Black King at chess (the game itself runs on the challenger's own screen).
// No drawing, no input. The land is built the same on every screen; only what changes is state.
//
// Rooms inside the buildings are the Java 600 by 400 room, 1.6 times the size, parked in the empty corner of the map.
// The pad is moved south of the Opening so the grounded ship leaves the White King's camp clear.

import { gain, spend } from './bag.js';
import { JavaRandom, nextRandom } from './rng.js';
import { ask } from './choice.js';

export const TILE = 240, TX = 260, TY = 190, MAP_W = TX * TILE, MAP_H = TY * TILE;
export const PAD = { x: 62 * TILE, y: 84 * TILE, down: 68 * TILE };

export const [VOID, OPENING, JADE, CATHEDRAL_B, RUBY, ONYX, GREAT, BRIDGE, HOLE, FILES, GARDENS, ENDGAME, MAZE, PONDS, DUNES, SHATTER] = Array.from({ length: 16 }, (_, i) => i);
export const BOARD_NAME = ['', 'THE OPENING', 'THE STABLE BOARD', 'THE CATHEDRAL', 'THE CASTLE COURT', 'THE MANSION FIELDS', 'THE GREAT BOARD', '', '', 'THE OPEN FILES', 'THE TOPIARY GARDENS', 'THE ENDGAME FIELDS', 'THE HEDGE MAZE', 'THE MIRROR PONDS', 'THE CROWN DUNES', 'THE SHATTERED RANK'];
export const AREAS = [OPENING, JADE, CATHEDRAL_B, RUBY, ONYX, GREAT, FILES, GARDENS, ENDGAME, MAZE, PONDS, DUNES, SHATTER];
const BOARDS = { [CATHEDRAL_B]: [8, 10, 28, 24], [GREAT]: [48, 12, 24, 32] };

// ---- the places (map pixels) ----
export const KING = [64 * TILE, 75.6 * TILE];
export const TENT = [KING[0] + 170, KING[1] - 6];
export const TABLE = [KING[0] - 300, KING[1] + 10];
export const STABLE = [22 * TILE, 59 * TILE];
export const CATH = [22 * TILE, 11.4 * TILE];
export const CASTLE = [98 * TILE, 63 * TILE];
export const IVORY = [98 * TILE, 22 * TILE];
export const BLACK = [60 * TILE + 120, 19.4 * TILE];
export const BEACON_T = [[87, 53], [108, 53], [87, 73], [108, 73]];
export const PAWN_T = [[54, 72], [34, 68], [45, 74], [32, 33], [60, 57], [86, 63], [51, 41], [88, 31]];
export const TOPIARY_T = [[12, 62], [33, 57], [14, 72], [30, 74], [36, 64],
  [20, 96], [26, 96], [32, 96], [38, 96], [20, 112], [26, 112], [32, 112], [38, 112], [17, 102], [17, 106], [44, 100], [44, 108], [29, 104], [35, 104]];
export const RUINS = [[6, 124, 94], [5, 140, 104], [4, 128, 112], [2, 146, 96], [3, 118, 106], [4, 136, 30], [4, 150, 44], [1, 128, 40], [5, 112, 84]];
export const CROWNS = [[200, 136], [222, 150], [210, 160], [230, 132], [196, 152]];
export const SENTRY = [[12, 15], [30, 14], [21, 19], [28, 23], [11, 25], [23, 27], [33, 30]];
export const SENTRY_PERIOD = 720, SENTRY_WARN = 120, SENTRY_FIRE = 16;
export const MAZE_X0 = 70, MAZE_Y0 = 136, MAZE_CELLS = 9, MAZE_C = 4;
export const MAZE_CHEST = [(MAZE_X0 + 4 * MAZE_C + 2) * TILE + 120, (MAZE_Y0 + 4 * MAZE_C + 2) * TILE + 130];
export const TOUR_LEN = 8, TOUR_TIME = 480;

// ---- buildings ----
export const [STABLES, CATHEDRAL, CASTLE_B, BEACON, IVORY_B, BLACK_B, PAVILION, LAMP] = [0, 1, 2, 3, 4, 5, 6, 7];
export const SIZE = [[56, 42], [70, 84], [84, 62], [16, 40], [84, 58], [100, 76], [40, 30], [8, 20]];

// ---- rooms ----
export const ROOM_SCALE = 1.6;
export const roomOrigin = kind => [600, 600 + [CATHEDRAL, CASTLE_B, IVORY_B, BLACK_B].indexOf(kind) * 1600];

const NAME = ['', 'PAWN', 'KNIGHT', 'BISHOP', 'ROOK', 'QUEEN', 'KING'];
const L_MOVES = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];

// ---- the land ----

export function hash(x, y) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) & 0x7fffffff;
}

function smooth(x, y, seed) {
  const x0 = Math.floor(x), y0 = Math.floor(y);
  let fx = x - x0, fy = y - y0;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const at = (i, j) => (hash(x0 + i + seed * 1013, y0 + j) % 1000) / 1000;
  const a = at(0, 0), b = at(1, 0), c = at(0, 1), d = at(1, 1);
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}

function farFromPlaces(x, y, r) {
  const keep = [[60, 76], [22, 59], [22, 36], [98, 63], [98, 22], [60, 30], [144, 36], [31, 104], [132, 102], [88, 154], [214, 60], [214, 146], [160, 172]];
  return keep.every(k => Math.hypot(x - k[0], y - k[1]) >= r) && [...PAWN_T, ...BEACON_T].every(k => Math.hypot(x - k[0], y - k[1]) >= 4);
}

function build() {
  const region = new Uint8Array(TX * TY), terrain = new Uint8Array(TX * TY), lamps = [];
  const mid = [[OPENING, 60, 76], [JADE, 22, 63], [RUBY, 98, 63], [ONYX, 98, 21], [FILES, 144, 36], [GARDENS, 31, 104], [ENDGAME, 132, 102], [MAZE, 88, 154], [PONDS, 214, 60], [DUNES, 214, 146], [SHATTER, 160, 172], [FILES, 196, 16], [GARDENS, 30, 160]];
  const nearest = (x, y) => {
    let best = OPENING, bd = 1e9;
    for (const [r, mx, my] of mid) {
      const d = Math.hypot(x - mx, y - my);
      if (d < bd) { bd = d; best = r; }
    }
    return best;
  };
  for (let y = 0; y < TY; y++) {
    for (let x = 0; x < TX; x++) {
      const edge = Math.min(x, y, TX - 1 - x, TY - 1 - y);
      const n = smooth(x / 11, y / 11, 3) * 0.7 + smooth(x / 4, y / 4, 9) * 0.3;
      let land = edge > 2 + n * 8;
      if (land && smooth(x / 8, y / 8, 17) > 0.72 && farFromPlaces(x, y, 9)) land = false; // a chasm
      if (land) region[y * TX + x] = nearest(x, y);
    }
  }
  for (let y = 7; y < 34; y++) for (let x = 5; x <= 38; x++) region[y * TX + x] = VOID;
  for (const b of [CATHEDRAL_B, GREAT]) {
    const [x0, y0, w, h] = BOARDS[b];
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) region[y * TX + x] = b;
  }
  const ways = [[60, 76, 88, 136], [132, 102, 214, 146], [144, 36, 214, 60], [214, 60, 214, 146], [132, 102, 160, 172], [31, 104, 30, 160], [30, 160, 70, 154], [108, 154, 160, 172], [60, 76, 22, 63], [60, 76, 60, 44], [60, 76, 98, 63], [98, 63, 98, 21], [98, 21, 144, 36], [60, 76, 132, 102], [60, 76, 31, 104], [22, 63, 22, 37], [70, 30, 98, 21], [98, 63, 144, 36], [132, 102, 98, 63]];
  for (const [ax, ay, bx, by] of ways) {
    const steps = Math.trunc(Math.hypot(bx - ax, by - ay));
    for (let k = 0; k <= steps; k++) {
      const cx = ax + (bx - ax) * k / steps, cy = ay + (by - ay) * k / steps;
      for (let j = -3; j <= 3; j++) {
        for (let i = -3; i <= 3; i++) {
          const x = Math.round(cx) + i, y = Math.round(cy) + j;
          if (x < 1 || y < 1 || x >= TX - 1 || y >= TY - 1 || region[y * TX + x] !== VOID) continue;
          if (x >= 5 && x <= 38 && y >= 7 && y <= 33) continue;
          region[y * TX + x] = nearest(x, y);
        }
      }
      if (k % 9 === 4) lamps.push([(cx + 4) * TILE, cy * TILE + 130]);
    }
  }
  // drop any land that cannot be walked to from the Opening
  const seen = new Uint8Array(TX * TY), queue = [76 * TX + 60];
  seen[queue[0]] = 1;
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q], x = i % TX;
    for (const j of [i - 1, i + 1, i - TX, i + TX]) {
      if (j < 0 || j >= TX * TY || seen[j] || region[j] === VOID || Math.abs((j % TX) - x) > 1) continue;
      seen[j] = 1;
      queue.push(j);
    }
  }
  for (let i = 0; i < TX * TY; i++) if (!seen[i]) region[i] = VOID;
  buildMaze(region, terrain);
  for (let y = 30; y < 100; y++) { // still pools in the Mirror Ponds
    for (let x = 180; x < TX - 6; x++) {
      if (region[y * TX + x] === PONDS && smooth(x / 6, y / 6, 41) > 0.62 && farFromPlaces(x, y, 5)) terrain[y * TX + x] = 2;
    }
  }
  const dry = lamps.filter(l => {
    const i = Math.trunc(l[1] / TILE) * TX + Math.trunc(l[0] / TILE);
    return region[i] !== VOID && terrain[i] === 0;
  });
  // the sleeping black statues on the Great Board, with a way up the middle to the mansion door
  const statues = [], back = [4, 2, 3, 5, 6, 3, 2, 4];
  for (let i = 0; i < 8; i++) {
    if (i === 3 || i === 4) continue;
    statues.push([(48 + i * 3 + 1.5) * TILE, 22.6 * TILE, back[i]]);
    statues.push([(48 + i * 3 + 1.5) * TILE, 25.6 * TILE, 1]);
  }
  return { region, terrain, lamps: dry, statues };
}

function buildMaze(region, terrain) {
  const w = MAZE_CELLS * MAZE_C + 1;
  const set = (x, y, v) => { terrain[y * TX + x] = v; };
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) if (x % MAZE_C === 0 || y % MAZE_C === 0) set(MAZE_X0 + x, MAZE_Y0 + y, 1);
  const r = new JavaRandom(1212), seen = new Array(MAZE_CELLS * MAZE_CELLS).fill(false), stack = [[4, 4]];
  seen[4 * MAZE_CELLS + 4] = true;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (stack.length) {
    const c = stack[stack.length - 1];
    const open = dirs.filter(d => {
      const x = c[0] + d[0], y = c[1] + d[1];
      return x >= 0 && y >= 0 && x < MAZE_CELLS && y < MAZE_CELLS && !seen[y * MAZE_CELLS + x];
    });
    if (!open.length) { stack.pop(); continue; }
    const d = open[r.nextInt(open.length)], nx = c[0] + d[0], ny = c[1] + d[1];
    const wx = MAZE_X0 + (d[0] === 0 ? c[0] * MAZE_C + 1 : Math.max(c[0], nx) * MAZE_C);
    const wy = MAZE_Y0 + (d[1] === 0 ? c[1] * MAZE_C + 1 : Math.max(c[1], ny) * MAZE_C);
    for (let k = 0; k < 3; k++) set(wx + (d[0] === 0 ? k : 0), wy + (d[1] === 0 ? k : 0), 0);
    seen[ny * MAZE_CELLS + nx] = true;
    stack.push([nx, ny]);
  }
  for (let k = 1; k <= 3; k++) { // a door in the middle of each side
    set(MAZE_X0 + 4 * MAZE_C + k, MAZE_Y0, 0);
    set(MAZE_X0 + 4 * MAZE_C + k, MAZE_Y0 + w - 1, 0);
    set(MAZE_X0, MAZE_Y0 + 4 * MAZE_C + k, 0);
    set(MAZE_X0 + w - 1, MAZE_Y0 + 4 * MAZE_C + k, 0);
  }
  for (let y = MAZE_Y0; y < MAZE_Y0 + w; y++) for (let x = MAZE_X0; x < MAZE_X0 + w; x++) if (region[y * TX + x] === VOID) region[y * TX + x] = MAZE;
}

let built = null;
export const geo = () => (built ??= build());
export const regionAt = (x, y) => (x < 0 || y < 0 || x >= TX || y >= TY ? VOID : geo().region[y * TX + x]);
export const terrainAt = (x, y) => (x < 0 || y < 0 || x >= TX || y >= TY ? 0 : geo().terrain[y * TX + x]);
export const walkTile = (x, y) => regionAt(x, y) !== VOID && regionAt(x, y) !== HOLE;

// ---- what is solid ----

function bldSolid(kind, x, y, [cx, base], pad) {
  const hw = SIZE[kind][0] * 1.5 - 6, top = base + pad - SIZE[kind][1] * 3 + 20;
  return x > cx - hw && x < cx + hw && y > top && y < base + 4;
}

function solidThing(ws, x, y) {
  if (bldSolid(STABLES, x, y, STABLE, 8) && !(Math.abs(x - STABLE[0]) < 24 && y > STABLE[1] - 10)) return true;
  if (bldSolid(CATHEDRAL, x, y, CATH, 6) || bldSolid(CASTLE_B, x, y, CASTLE, 6) || bldSolid(IVORY_B, x, y, IVORY, 6)) return true;
  if (bldSolid(BLACK_B, x, y, BLACK, 4) || bldSolid(PAVILION, x, y, [TENT[0], TENT[1] - 6], 4)) return true;
  if (Math.abs(x - TABLE[0]) < 34 && y > TABLE[1] - 16 && y < TABLE[1] + 6) return true;
  const round = (list, i, j, oy, r) => list.some(b => Math.hypot(x - (b[i] * TILE + 120), y - (b[j] * TILE + oy)) < r);
  if (round(BEACON_T, 0, 1, 126, 22) || round(TOPIARY_T, 0, 1, 130, 18) || round(RUINS, 1, 2, 130, 34) || round(SENTRY, 0, 1, 128, 16)) return true;
  if (geo().statues.some(s => Math.hypot(x - s[0], y - s[1]) < 30)) return true;
  if (CROWNS.some(r => Math.abs(x - (r[0] * TILE + 120)) < 46 && y > r[1] * TILE + TILE - 34 && y < r[1] * TILE + TILE)) return true;
  return !ws?.mazeChest && Math.abs(x - MAZE_CHEST[0]) < 22 && Math.abs(y - MAZE_CHEST[1] - 4) < 10;
}

/** The room's own walls and furniture, in the Java room's 600 by 400. */
function roomBlocks(kind, x, y) {
  if (x < 24 || x > 576 || y < 112) return true;
  if (y > 392) return Math.abs(x - 300) > 40 || y > 420;
  if (kind === CATHEDRAL) {
    for (let row = 0; row < 4; row++) {
      const py = 200 + row * 46;
      if (y > py - 4 && y < py + 26 && ((x > 54 && x < 246) || (x > 354 && x < 546))) return true;
    }
    return y < 156 && Math.abs(x - 300) < 76;
  }
  if (kind === CASTLE_B) return x > 134 && x < 466 && y > 214 && y < 266;
  if (kind === IVORY_B) return (x > 74 && x < 206 && y > 154 && y < 226) || (Math.abs(x - 300) < 96 && y > 144 && y < 206) || (x > 434 && x < 476 && y > 164 && y < 226);
  return y < 168;
}

function solid(ws, x, y, player) {
  const inside = player?.gambitRoom;
  if (inside !== undefined && inside !== null) {
    const [ox, oy] = roomOrigin(inside);
    return roomBlocks(inside, (x - ox) / ROOM_SCALE, (y - oy) / ROOM_SCALE);
  }
  const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
  return !walkTile(tx, ty) || terrainAt(tx, ty) !== 0 || solidThing(ws, x, y);
}

// ---- the story ----

export const stage = ws => (!ws.talked ? 0 : !ws.knightsFree ? 1 : !ws.bishopsFree ? 2 : !ws.rooksFree ? 3 : !ws.queenHired ? 4 : !ws.kingBeaten ? 5 : 6);
export const STAGE_TEXT = ['TALK TO THE WHITE KING BY YOUR ROCKET', "FREE THE KNIGHTS: THE KNIGHT'S TOUR AT THE STABLES (WEST)",
  "FREE THE BISHOPS: CROSS THE CATHEDRAL BOARD, DODGING THE SENTRIES' DIAGONALS (NORTH-WEST)", 'FREE THE ROOKS: LIGHT THE 4 BEACONS, THEN ENTER THE CASTLE (EAST)',
  'HIRE THE WHITE QUEEN AT THE IVORY MANSION: 3 EBONY SHARDS (NORTH-EAST)', 'CHALLENGE THE BLACK KING IN THE BLACK MANSION (NORTH)', 'THE BLACK CROWN IS YOURS'];

const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const count = list => list.filter(Boolean).length;
const pawns = ws => count(ws.pawns);

/** Sparks for every screen: the last few bursts. */
function burst(ws, x, y, n, rgb) {
  ws.bursts.push({ id: ++ws.burstId, x: Math.round(x), y: Math.round(y), n, rgb });
  if (ws.bursts.length > 5) ws.bursts.shift();
}

// ---- the rogue pieces ----

const ROGUE_LIST = [
  [2, 15, 60, JADE], [2, 28, 56, JADE], [2, 30, 67, JADE], [1, 11, 69, JADE], [1, 25, 71, JADE],
  [4, 92, 56, RUBY], [4, 104, 57, RUBY], [4, 91, 69, RUBY], [4, 104, 69, RUBY], [4, 88, 62, RUBY], [4, 109, 63, RUBY], [1, 106, 71, RUBY], [1, 95, 53, RUBY],
  [3, 90, 14, ONYX], [3, 106, 15, ONYX], [3, 96, 28, ONYX], [4, 88, 26, ONYX], [4, 108, 24, ONYX],
  [2, 92, 31, ONYX], [2, 102, 10, ONYX], [2, 104, 27, ONYX], [1, 86, 31, ONYX], [1, 110, 12, ONYX], [1, 90, 24, ONYX],
  [4, 136, 24, FILES], [4, 152, 30, FILES], [4, 140, 46, FILES], [4, 156, 50, FILES], [1, 130, 34, FILES], [1, 148, 20, FILES],
  [2, 24, 100, GARDENS], [2, 40, 104, GARDENS], [2, 30, 116, GARDENS], [1, 14, 98, GARDENS], [1, 46, 114, GARDENS],
  [3, 120, 96, ENDGAME], [3, 142, 108, ENDGAME], [3, 130, 116, ENDGAME], [4, 116, 108, ENDGAME], [4, 150, 100, ENDGAME], [2, 126, 90, ENDGAME], [2, 144, 92, ENDGAME], [1, 136, 104, ENDGAME], [1, 124, 102, ENDGAME]];

let kinds = null;
/** [type, home x, home y, board, period] of every rogue that stands on its own board. */
export const rogueKinds = () => (kinds ??= ROGUE_LIST.filter(q => walkTile(q[1], q[2]) && regionAt(q[1], q[2]) === q[3])
  .map(q => [q[0], q[1], q[2], q[3], 90 + (q[1] * 31 + q[2] * 17) % 40]));

const occupied = (ws, x, y, self) => ws.rogues.some((g, i) => i !== self && g.dead === 0 && g.x === x && g.y === y);

/** The squares rogue i could take on, by its own chess moves, cut short by its board's edge, holes and other pieces. */
export function threats(ws, i) {
  const [type, , , board] = rogueKinds()[i], g = ws.rogues[i], out = [];
  const add = (x, y) => {
    if (regionAt(x, y) !== board || solidThing(ws, x * TILE + 120, y * TILE + 120)) return false;
    out.push([x, y]);
    return true;
  };
  if (type === 1) for (const dx of [-1, 1]) for (const dy of [-1, 1]) add(g.x + dx, g.y + dy);
  else if (type === 2) for (const [dx, dy] of L_MOVES) add(g.x + dx, g.y + dy);
  else {
    const dirs = type === 3 ? [[1, 1], [1, -1], [-1, 1], [-1, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [dx, dy] of dirs) {
      for (let k = 1; k <= (type === 3 ? 4 : 5); k++) {
        const x = g.x + dx * k, y = g.y + dy * k;
        if (!add(x, y) || occupied(ws, x, y, i)) break;
      }
    }
  }
  return out;
}

function capture(state, ws, i, player) {
  const g = ws.rogues[i], x = g.x * TILE + 120, y = g.y * TILE + 120;
  g.dead = 2400;
  ws.captures++;
  ws.shards++;
  gain(state, player, 'ebony_shard');
  burst(ws, x, y - 10, 40, [80, 60, 110]);
  if (player) {
    say(player, `CAPTURED ${NAME[rogueKinds()[i][0]]}: +1 EBONY SHARD`);
    player.zapped++;
  }
}

const tileOf = p => [Math.floor(p.x / TILE), Math.floor(p.y / TILE)];
const outside = p => p.gambitRoom === undefined || p.gambitRoom === null;

function rogues(state, ws, out) {
  ws.rogues.forEach((g, i) => {
    const [, hx, hy, , period] = rogueKinds()[i];
    if (g.dead > 0) {
      if (--g.dead === 0) Object.assign(g, { x: hx, y: hy, t: period });
      return;
    }
    if (g.anim > 0) g.anim--;
    if (--g.t > 0) return;
    g.t = period;
    // a piece far from everyone dozes
    let near = null, best = 1e9;
    for (const p of out) {
      if (!outside(p)) continue;
      const [px, py] = tileOf(p), d = Math.hypot(g.x - px, g.y - py);
      if (Math.abs(g.x - px) <= 9 && Math.abs(g.y - py) <= 7 && d < best) { best = d; near = p; }
    }
    if (!near) return;
    const reach = threats(ws, i), gx = g.x * TILE + 120, gy = g.y * TILE + 120;
    for (const p of out) {
      const [px, py] = tileOf(p);
      if (!outside(p) || p.frozen > 0 || p.mini?.id || !reach.some(t => t[0] === px && t[1] === py)) continue;
      Object.assign(g, { fx: gx, fy: gy, x: px, y: py, anim: 14, strike: true });
      strike(ws, p, gx, gy);
      return;
    }
    const [px, py] = tileOf(near);
    const moves = reach.filter(m => !occupied(ws, m[0], m[1], i) && !(m[0] === px && m[1] === py));
    if (!moves.length) return;
    let pick = moves[Math.floor(nextRandom(state) * moves.length)];
    if (nextRandom(state) < 0.7) {
      let bd = 1e9;
      for (const m of moves) {
        const d = Math.hypot(m[0] - px, m[1] - py) + nextRandom(state) * 1.5;
        if (d < bd && d > 1.2) { bd = d; pick = m; }
      }
    }
    Object.assign(g, { fx: gx, fy: gy, x: pick[0], y: pick[1], anim: 14, strike: false });
  });
}

function strike(ws, p, fx, fy) {
  if ((p.hover?.on || p.untouched)) return;
  const dx = p.x - fx, dy = p.y - fy, l = Math.max(1, Math.hypot(dx, dy));
  for (let k = 3; k >= 1; k--) {
    const x = p.x + dx / l * k * 30, y = p.y + dy / l * k * 30;
    if (!solid(ws, x, y)) { p.x = x; p.y = y; break; }
  }
  p.frozen = 45;
  p.zapped++;
  burst(ws, p.x, p.y - 10, 20, [255, 80, 80]);
  say(p, 'TAKEN!');
}

// ---- the bishop sentries ----

/** Where sentry k is in its cycle: it rests, warns, then fires. */
export const sentryT = (t, k) => (t + k * Math.trunc(SENTRY_PERIOD / SENTRY.length)) % SENTRY_PERIOD;
export const sentryWarning = (t, k) => sentryT(t, k) >= SENTRY_PERIOD - SENTRY_WARN - SENTRY_FIRE && sentryT(t, k) < SENTRY_PERIOD - SENTRY_FIRE;
export const sentryFiring = (t, k) => sentryT(t, k) >= SENTRY_PERIOD - SENTRY_FIRE;
export function sentryRays(k) {
  const out = [];
  for (const dx of [-1, 1]) {
    for (const dy of [-1, 1]) {
      for (let s = 1; s < 30; s++) {
        const x = SENTRY[k][0] + dx * s, y = SENTRY[k][1] + dy * s;
        if (regionAt(x, y) !== CATHEDRAL_B || y < 13 || y > 31 || SENTRY.some(o => o[0] === x && o[1] === y)) break;
        out.push([x, y]);
      }
    }
  }
  return out;
}

// ---- the knight's tour ----

function nextTourSquare(state, ws) {
  const t = ws.tour;
  const ok = L_MOVES.map(([dx, dy]) => [t.lx + dx, t.ly + dy]).filter(([x, y]) =>
    regionAt(x, y) === JADE && !solidThing(ws, x * TILE + 120, y * TILE + 120) && Math.hypot(x * TILE + 120 - STABLE[0], y * TILE + 120 - STABLE[1]) >= 90
    && !TOPIARY_T.some(o => Math.abs(o[0] - x) <= 1 && Math.abs(o[1] - y) <= 1));
  const c = ok.length ? ok[Math.floor(nextRandom(state) * ok.length)] : [t.lx, t.ly + 2];
  Object.assign(t, { x: c[0], y: c[1], left: TOUR_TIME });
}

function tour(state, ws, out) {
  const t = ws.tour;
  if (!t) return;
  const rider = out.find(p => p.id === t.player);
  if (!rider || --t.left <= 0) {
    ws.tour = null;
    if (rider) { say(rider, 'TOO SLOW: THE KNIGHTS TURN AWAY'); rider.zapped++; }
    return;
  }
  // any of the crew may finish a square
  if (!out.some(p => outside(p) && tileOf(p)[0] === t.x && tileOf(p)[1] === t.y)) return;
  t.step++;
  burst(ws, t.x * TILE + 120, t.y * TILE + 120, 16, [120, 255, 160]);
  rider.zapped++;
  if (t.step >= TOUR_LEN) {
    ws.tour = null;
    ws.knightsFree = true;
    burst(ws, STABLE[0], STABLE[1], 60, [120, 255, 160]);
    for (const p of out) say(p, 'THE KNIGHTS ARE FREE!');
    return;
  }
  t.lx = t.x;
  t.ly = t.y;
  nextTourSquare(state, ws);
}

// ---- the queen who walks with you ----

function queen(state, ws, out) {
  const q = ws.queen;
  if (!ws.queenHired || !out.length) return;
  const lead = out.find(p => p.id === q.follow) ?? out[0];
  q.follow = lead.id;
  if (q.room !== (lead.gambitRoom ?? null)) Object.assign(q, { room: lead.gambitRoom ?? null, x: lead.x - 40, y: lead.y + 8 });
  const tx = lead.x - 40, ty = lead.y + 8;
  if (Math.hypot(tx - q.x, ty - q.y) > 8) {
    q.x = Math.round((q.x + (tx - q.x) * 0.06) * 10) / 10;
    q.y = Math.round((q.y + (ty - q.y) * 0.06) * 10) / 10;
  }
  if (q.zap > 0) q.zap--;
  if (q.cool > 0) { q.cool--; return; }
  if (!outside(lead)) return;
  const [px, py] = tileOf(lead);
  const i = ws.rogues.findIndex((g, k) => g.dead === 0 && g.t <= 24 && Math.abs(g.x - px) < 8 && Math.abs(g.y - py) < 8 && threats(ws, k).some(s => s[0] === px && s[1] === py));
  if (i < 0) return;
  const g = ws.rogues[i];
  Object.assign(q, { zx: g.x * TILE + 120, zy: g.y * TILE + 120, zap: 18, cool: 900 });
  capture(state, ws, i, lead);
  say(lead, 'THE QUEEN STRIKES: +1 EBONY SHARD');
}

// ---- inside the buildings ----

export const roomSpot = (kind, x, y) => {
  const [ox, oy] = roomOrigin(kind);
  return [ox + x * ROOM_SCALE, oy + y * ROOM_SCALE];
};

/** The people of each room: [type, white, x, feet y, size] in the 600 by 400 room. */
export function roomPeople(ws, kind) {
  if (kind === CATHEDRAL) return ws.bishopsFree ? [] : [[3, true, 260, 186, 72], [3, true, 340, 186, 72]];
  if (kind === CASTLE_B) return ws.rooksFree ? [] : [[4, true, 200, 200, 80], [4, true, 400, 200, 80]];
  if (kind === IVORY_B) return ws.queenHired ? [] : [[5, true, 300, 190, 84]];
  return [[6, false, 370, 150, 120], [5, false, 230, 150, 110]];
}

/** Where to stand to speak to the people of a room. */
function roomTalkSpot(ws, kind) {
  const people = roomPeople(ws, kind);
  if (!people.length) return null;
  return roomSpot(kind, people.reduce((a, q) => a + q[2], 0) / people.length, people.reduce((a, q) => a + q[3], 0) / people.length + 20);
}

function enter(player, kind) {
  player.gambitOut = [player.x, player.y + 16];
  player.gambitRoom = kind;
  [player.x, player.y] = roomSpot(kind, 300, 360);
}

function leave(player) {
  player.gambitRoom = null;
  [player.x, player.y] = player.gambitOut ?? [PAD.x, PAD.y];
}

function useRoom(state, ws, player) {
  const kind = player.gambitRoom, spot = roomTalkSpot(ws, kind);
  if (!spot || Math.hypot(player.x - spot[0], player.y - spot[1]) > 120 * ROOM_SCALE) return;
  const [bx, by] = [spot[0], spot[1] - 64];
  if (kind === CATHEDRAL) {
    ws.bishopsFree = true;
    burst(ws, bx, by, 60, [255, 240, 200]);
    tell(player, "'You crossed our sentries' diagonals and lived. That is how bishops are beaten. We are yours.'", 'The bishops leave for the Opening, to stand by their King.');
  } else if (kind === CASTLE_B) {
    ws.rooksFree = true;
    burst(ws, bx, by, 60, [255, 190, 120]);
    tell(player, "'The beacons are lit and the gate is up. Two rooks, at your service: straight lines only, as far as you like.'");
  } else if (kind === IVORY_B) {
    if (ws.shards >= 3) {
      ws.shards -= 3;
      spend(state, 'ebony_shard', 3);
      ws.queenHired = true;
      Object.assign(ws.queen, { follow: player.id, room: kind, x: player.x - 40, y: player.y + 8 });
      burst(ws, bx, by, 60, [220, 240, 255]);
      tell(player, "'Three shards. Done. I go where you go, and on the board, I go wherever I please.'", 'The White Queen walks with you now.');
    } else {
      tell(player, "'I am the finest piece on any board, and I do not work for nothing. Three Ebony Shards.'",
        `(You have ${ws.shards}. Capture rogue pieces outside: step next to one, from a square it cannot strike, and press E.)`);
    }
  } else {
    player.mini = {
      n: (player.mini?.n ?? 0) + 1, id: 'chess',
      army: { pawns: pawns(ws), knights: ws.knightsFree, bishops: ws.bishopsFree, rooks: ws.rooksFree, queen: ws.queenHired },
    };
  }
}

function duelOver(state, ws, player, result) {
  if (result === 1) {
    const first = !ws.kingBeaten;
    ws.kingBeaten = true;
    if (first) gain(state, player, 'black_crown');
    if (first && !ws.chosen) {
      ask(player, 'gambit_king', 'The Black King is beaten. His crown rolls to your feet and he kneels on his square. "Finish it, then. That is how the game goes."', 'SPARE HIM', 'TOPPLE HIM');
    } else tell(player, `The Black King comes apart in a shower of onyx.${first ? ' His crown rolls to your feet.' : ''}`, "The White King's army cheers from the Opening.");
  } else if (result === 2) tell(player, "'A draw. How dull.' The Black King waves you away. 'Again, when you are ready.'");
  else tell(player, "'Checkmate.' The Black King laughs. 'Come back with more of your army, little piece.'");
}

/** Hovermode: into the Black Mansion with the whole army, at the start of the game of chess, or with it just won. */
export function kingJump(state, ws, player, won) {
  Object.assign(ws, { talked: true, knightsFree: true, bishopsFree: true, rooksFree: true, queenHired: true, kingBeaten: false, chosen: false });
  Object.assign(player, { gambitRoom: null, x: BLACK[0], y: BLACK[1] + 24, frozen: 0 });
  enter(player, BLACK_B);
  player.mini = { n: state.tick + 1, id: won ? null : 'chess', army: { pawns: pawns(ws), knights: true, bishops: true, rooks: true, queen: true } };
  if (won) duelOver(state, ws, player, 1);
}

// ---- outside: what E does ----

function talkKing(ws, player) {
  if (!ws.talked) {
    ws.talked = true;
    tell(player, 'I am the White King. The Black King took my board, and my army with it: my pieces are scattered, or locked away.',
      'My knights are shut in their stables to the west. My bishops pray in the cathedral beyond them. My rooks are walled in their castle to the east.',
      'A queen of my own I have not. But in the Ivory Mansion there is one who fights for hire.',
      "Free them, find my lost pawns, and then go to his mansion in the north. Beat him at the board, and the crown is ours.");
    return;
  }
  const missing = 8 - pawns(ws);
  tell(player, ['', "The knights answer only to a knight's tour. Go to the stables, west, across the bridge.",
    'Stone bishops guard the cathedral board. Each fires light down its diagonals; its squares glow red first. Walk the straight lines between them.',
    'Light the four beacons of the castle court, and the castle will open for you.',
    'The White Queen of the Ivory Mansion wants three Ebony Shards. Take them from the rogue pieces: step beside one where it cannot strike, and press E.',
    `My army is ready${missing > 0 ? ` (though ${missing} of my pawns are still lost)` : ''}. The Black Mansion is north, past his sleeping statues.`,
    'You took his crown. I have never seen a finer game.'][stage(ws)]);
}

/** Everything outside that E can do from here: [distance, reach, action]. */
function offers(state, ws, player) {
  const list = [], px = player.x, py = player.y;
  const add = (x, y, r, run) => {
    const d = Math.hypot(px - x, py - y);
    if (d < r) list.push([d, run]);
  };
  add(KING[0], KING[1], 70, () => talkKing(ws, player));
  if (!ws.mapTaken) add(TABLE[0], TABLE[1] + 20, 64, () => { ws.mapTaken = true; gain(state, player, 'chess_map'); player.zapped++; say(player, 'MAP OF GAMBIT: PRESS M TO OPEN IT'); });
  PAWN_T.forEach((t, k) => {
    if (ws.pawns[k]) return;
    const x = t[0] * TILE + 120, y = t[1] * TILE + 126;
    add(x, y, 100, () => { ws.pawns[k] = true; burst(ws, x, y - 20, 24, [255, 250, 220]); player.zapped++; say(player, `A PAWN GOES HOME  ${pawns(ws)}/8`); });
  });
  if (!ws.knightsFree && !ws.tour) {
    add(STABLE[0], STABLE[1] + 14, 80, () => {
      ws.tour = { player: player.id, step: 0, x: 0, y: 0, lx: Math.trunc(STABLE[0] / TILE), ly: Math.trunc(STABLE[1] / TILE) + 1, left: 0 };
      nextTourSquare(state, ws);
      say(player, "THE KNIGHT'S TOUR: STEP ON THE GREEN SQUARE");
    });
  }
  add(CATH[0], CATH[1] + 24, 80, () => enter(player, CATHEDRAL));
  if (!ws.rooksFree) {
    BEACON_T.forEach((t, k) => {
      if (ws.beacons & (1 << k)) return;
      const x = t[0] * TILE + 120, y = t[1] * TILE + 126;
      add(x, y, 54, () => {
        ws.beacons |= 1 << k;
        burst(ws, x, y - 100, 30, [255, 180, 70]);
        player.zapped++;
        let n = 0;
        for (let b = 0; b < 4; b++) n += (ws.beacons >> b) & 1;
        say(player, n === 4 ? 'THE CASTLE GATE OPENS' : `BEACON LIT  ${n}/4`);
      });
    });
  }
  add(CASTLE[0], CASTLE[1] + 22, 80, () => {
    if (ws.beacons === 15 || ws.rooksFree) enter(player, CASTLE_B);
    else say(player, 'THE GATE IS SHUT: LIGHT THE 4 BEACONS');
  });
  add(IVORY[0], IVORY[1] + 22, 80, () => enter(player, IVORY_B));
  add(BLACK[0], BLACK[1] + 24, 80, () => enter(player, BLACK_B));
  ws.rogues.forEach((g, i) => {
    if (g.dead === 0) add(g.x * TILE + 120, g.y * TILE + 120, 58, () => capture(state, ws, i, player));
  });
  if (!ws.mazeChest) {
    add(MAZE_CHEST[0], MAZE_CHEST[1] + 16, 56, () => {
      ws.mazeChest = true;
      ws.shards += 3;
      for (const id of ['lost_crown', 'lost_crown', 'marble_chip', 'ebony_shard', 'ebony_shard', 'ebony_shard']) gain(state, player, id);
      burst(ws, MAZE_CHEST[0], MAZE_CHEST[1] - 20, 50, [255, 220, 120]);
      player.zapped++;
      tell(player, 'THE HEART OF THE MAZE!', 'Inside: two lost crowns, a chip of marble and 3 Ebony Shards.');
    });
  }
  return list;
}

export const gambit = {
  name: 'Gambit',
  mapW: MAP_W,
  mapH: MAP_H,
  pad: PAD,

  create() {
    geo();
    return {
      t: 0, talked: false, knightsFree: false, bishopsFree: false, rooksFree: false, queenHired: false, kingBeaten: false, chosen: false,
      beacons: 0, captures: 0, shards: 0, mazeChest: false, mapTaken: false, tour: null, burstId: 0, bursts: [],
      pawns: new Array(8).fill(false), seen: new Array(16).fill(false),
      rogues: rogueKinds().map(([, x, y, , period]) => ({ x, y, t: Math.trunc(period / 2) + Math.trunc((x * 7 + y * 13) % period / 2), dead: 0, anim: 0, fx: 0, fy: 0, strike: false })),
      queen: { x: PAD.x, y: PAD.y, follow: null, room: null, cool: 0, zap: 0, zx: 0, zy: 0 },
    };
  },

  solid,

  arrive(state, ws, player) {
    Object.assign(player, { gambitRoom: null, mini: null });
    if (!ws.talked) tell(player, 'Gambit: a world of chess boards adrift in the dark. Every piece here is alive.', 'The White King waits by his tent, close by your rocket.');
  },

  walked(state, ws, player) {
    if (!outside(player)) {
      const [ox, oy] = roomOrigin(player.gambitRoom);
      if ((player.y - oy) / ROOM_SCALE > 396 && Math.abs((player.x - ox) / ROOM_SCALE - 300) < 40) leave(player);
      return;
    }
    const [tx, ty] = tileOf(player), reg = regionAt(tx, ty);
    if (reg >= 1 && BOARD_NAME[reg] && !ws.seen[reg]) {
      ws.seen[reg] = true;
      say(player, BOARD_NAME[reg]);
    }
    // caught on a sentry's diagonal when it fires: back to the bottom of the board
    if (reg !== CATHEDRAL_B || (player.sentryCool ?? 0) > ws.t || (player.hover?.on || player.untouched)) return;
    for (let k = 0; k < SENTRY.length; k++) {
      if (!sentryFiring(ws.t, k) || !sentryRays(k).some(q => q[0] === tx && q[1] === ty)) continue;
      burst(ws, player.x, player.y, 30, [255, 250, 220]);
      player.sentryCool = ws.t + 40;
      player.zapped++;
      player.frozen = 30;
      player.x = 21 * TILE + 120;
      player.y = 32.6 * TILE;
      say(player, 'CAUGHT ON A DIAGONAL!');
      break;
    }
  },

  tick(state, ws, out) {
    ws.t++;
    tour(state, ws, out);
    rogues(state, ws, out);
    queen(state, ws, out);
  },

  command(state, ws, player, c) {
    if (c.type === 'miniDone') { // the duel is played on the challenger's own screen
      if (player.mini?.id !== 'chess') return true;
      player.mini = { n: player.mini.n, id: null };
      duelOver(state, ws, player, c.won === 1 ? 1 : c.won === 2 ? 2 : -1);
      return true;
    }
    if (c.type === 'choose') {
      if (player.choice?.id !== 'gambit_king') return true;
      player.choice = null;
      ws.chosen = true;
      const spare = c.k === 0;
      (state.deeds ??= {}).gambit_king = spare ? 'helped' : 'hurt';
      if (spare) tell(player, 'You set him back on his feet. He stares at you, then bows, very low.', '"A new game, then. One where nobody is taken." The White King\'s army cheers from the Opening.');
      else tell(player, 'One push. He comes apart in a shower of onyx.', "The White King's army cheers from the Opening. Some of the pawns do not.");
      return true;
    }
    return false;
  },

  use(state, ws, player) {
    if (!outside(player)) return useRoom(state, ws, player);
    const list = offers(state, ws, player).sort((a, b) => a[0] - b[0]);
    if (list.length) list[0][1]();
  },

  target(state, ws, player) {
    const point = ([x, y], dy = 0) => ({ x, y: y + dy });
    if (!outside(player)) {
      const spot = roomTalkSpot(ws, player.gambitRoom);
      return point(spot && player.gambitRoom !== BLACK_B ? spot : stage(ws) === 5 && spot ? spot : roomSpot(player.gambitRoom, 300, 400));
    }
    if (ws.tour) return { x: ws.tour.x * TILE + 120, y: ws.tour.y * TILE + 120 };
    const st = stage(ws);
    if (st === 3 && ws.beacons !== 15) {
      const k = BEACON_T.findIndex((_, i) => !(ws.beacons & (1 << i)));
      return { x: BEACON_T[k][0] * TILE + 120, y: BEACON_T[k][1] * TILE + 126 };
    }
    if (st === 4 && ws.shards < 3) {
      let best = null, bd = 1e12;
      for (const g of ws.rogues) {
        const x = g.x * TILE + 120, y = g.y * TILE + 120, d = Math.hypot(player.x - x, player.y - y);
        if (g.dead === 0 && d < bd) { bd = d; best = { x, y }; }
      }
      return best;
    }
    if (st >= 6) {
      const k = ws.pawns.indexOf(false);
      return k < 0 ? null : { x: PAWN_T[k][0] * TILE + 120, y: PAWN_T[k][1] * TILE + 126 };
    }
    return point([KING, STABLE, CATH, CASTLE, IVORY, BLACK][st], 20);
  },

  objectives(ws) {
    const st = stage(ws), rows = [[st >= 6 ? 'STORY: DONE' : `STORY ${st + 1}/6: ${STAGE_TEXT[st]}`, st >= 6, true]];
    if (st === 3) {
      let n = 0;
      for (let b = 0; b < 4; b++) n += (ws.beacons >> b) & 1;
      rows.push([`BEACONS LIT ${n}/4`, n === 4, true]);
    }
    if (st === 4) rows.push([`EBONY SHARDS ${Math.min(3, ws.shards)}/3`, ws.shards >= 3, true]);
    if (st === 5) rows.push([`YOUR ARMY: KING, ${ws.knightsFree ? '2 KNIGHTS, ' : ''}${ws.bishopsFree ? '2 BISHOPS, ' : ''}${ws.rooksFree ? '2 ROOKS, ' : ''}${ws.queenHired ? 'QUEEN, ' : ''}${pawns(ws)} PAWNS`, false, true]);
    const n = pawns(ws), seen = AREAS.filter(b => ws.seen[b]).length;
    rows.push([n >= 8 ? 'LOST PAWNS: ALL 8 HOME' : `FIND 8 LOST PAWNS (${n}/8)`, n >= 8]);
    rows.push([ws.captures >= 5 ? 'ROGUES: 5 CAPTURED' : `CAPTURE 5 ROGUE PIECES (${ws.captures}/5)`, ws.captures >= 5]);
    rows.push([seen >= AREAS.length ? `AREAS: ALL ${AREAS.length} EXPLORED` : `EXPLORE ALL ${AREAS.length} AREAS (${seen}/${AREAS.length})`, seen >= AREAS.length]);
    return rows;
  },

  music(ws, player) {
    if (player?.mini?.id || (player && player.gambitRoom === BLACK_B)) return 'gambit_duel';
    if (!player || !outside(player)) return 'gambit';
    const reg = regionAt(...tileOf(player));
    if (reg === MAZE || reg === GARDENS || reg === PONDS) return 'gambit_gardens';
    if (reg === DUNES || reg === SHATTER || reg === ENDGAME) return 'gambit_wastes';
    if (reg === CATHEDRAL_B) return 'gambit_cathedral';
    if (reg === RUBY || reg === ONYX) return 'gambit_court';
    return reg === GREAT ? 'gambit_great' : 'gambit';
  },
};
