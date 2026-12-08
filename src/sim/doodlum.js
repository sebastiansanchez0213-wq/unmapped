// DOODLUM (Doodlum.java): a planet of paper that has lost its colours. The crew share the paint, the tools, the
// colours and the story; each player picks their own tool and colour (that choice lives in the client and rides
// along with every 'draw' command). No drawing to screen, no input; the state is plain data.
//
// The paint is not kept as a picture but as the list of strokes in `ws.log`, which only ever grows. paintOf() turns
// it into a grid of 4 px cells on whichever machine asks, and the network sends only the new strokes.
//
// When the ship's airlock faces the other way, the whole map is mirrored north to south (`ws.flip`), so the parked
// hull never lies on a puzzle.

import { JavaRandom, nextRandom } from './rng.js';
import { airlockRoom, farSideUp } from './deck.js';

export const MW = 12000, MH = 9000, PC = 4, PW = MW / PC, PH = MH / PC;
const OW = 8000, OH = 6000; // the first eight pages; the four new ones lie east and south of them (doodlumdeep.js)
const PAD_Y = 2440;
export const PAD = { x: 2000, y: PAD_Y, down: MH - PAD_Y };
export const COL_NAME = ['BLACK', 'RED', 'YELLOW', 'BLUE', 'ORANGE', 'GREEN', 'PURPLE'];
export const COL = ['rgb(38,34,48)', 'rgb(224,64,60)', 'rgb(244,200,48)', 'rgb(60,108,224)', 'rgb(240,138,44)', 'rgb(76,176,80)', 'rgb(144,80,192)'];
export const TOOL_NAME = ['PENCIL', 'BRUSH', 'SPRAY', 'BUCKET', 'ERASER', 'STAMP'];
export const BLANK_W = 360, BLANK_H = 220, RIVER_HALF = 46;
const LOG_MAX = 12000;
export const PAGE = ['THE NOTEBOOK', 'THE SKETCH HILLS', 'THE WATERCOLOUR MARSH', 'THE INK RIVER', 'THE GALLERY GROUNDS', 'THE SPLATTER PLAINS', 'THE ORIGAMI WOODS', 'THE CRAYON CANYON',
  'THE GRAPH PAPER MAZE', 'THE SMUDGE FLATS', 'THE SCRAPBOOK', 'THE ERASED EDGE'];

/** Mirrors a y for this ship's orientation (its own inverse). */
export const Y = (ws, y) => (ws.flip ? MH - y : y);

// ---- the lie of the land, in the game's own (unmirrored) places ----

export const OLD = { w: OW, h: OH };
export const SPOT = {
  muse: [2200, 2360], red: [800, 1800], yellow: [3250, 1850], blue: [2600, 600], gallery: [1500, 520],
  heart: [560, 1760], star: [3500, 1800], blank: [1500, 780],
};
export const TOOL_SPOT = [null, null, [3500, 2300], null, [500, 1300], null]; // the spray and the eraser lie out in the world

export const riverAt = x => {
  const at = Math.trunc(Math.max(0, Math.min(MW / 10, x / 10))) * 10;
  return 1120 + Math.sin(at / 520) * 90 + Math.sin(at / 170 + 1.3) * 26;
};
const inRiver0 = (x, y) => x < OW && Math.abs(y - riverAt(x)) < RIVER_HALF;
export const inRiver = (ws, x, y) => inRiver0(x, Y(ws, y));

export function pageOf(x, y) { // unmirrored
  if (y >= OH) return x < 6000 ? 10 : 11;
  if (x >= OW) return y < 3000 ? 8 : 9;
  const r = riverAt(x);
  if (Math.abs(y - r) < RIVER_HALF + 60) return 3;
  if (y < r) return 4;
  if (y > 3300) return x < 3600 ? 6 : 7;
  if (x > 4300) return 5;
  return x < 1300 ? 1 : x > 2700 ? 2 : 0;
}

export const HEART = Array.from({ length: 48 }, (_, k) => {
  const t = k * Math.PI * 2 / 48;
  return [16 * Math.sin(t) ** 3 * 6, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 6]; // from its middle
});
export const DOTS = Array.from({ length: 8 }, (_, k) => {
  const a = -Math.PI / 2 + k * Math.PI * 2 / 8, r = k % 2 === 0 ? 130 : 62;
  return [Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85]; // from its middle
});

const near = (x, y, r) => [[PAD.x, PAD_Y], SPOT.muse, SPOT.heart, SPOT.star, SPOT.blue, SPOT.gallery, SPOT.blank, SPOT.red, SPOT.yellow]
  .some(([a, b]) => Math.hypot(x - a, y - b) < r);

/** The standing things, placed as the game places them. */
export const SCENERY = (() => {
  const r = new JavaRandom(2468);
  const trees = [], blots = [], spires = [], crumples = [];
  for (let k = 0; k < 260; k++) {
    const x = 150 + r.nextDouble() * (OW - 300), y = 150 + r.nextDouble() * (OH - 300);
    if (inRiver0(x, y + 30) || inRiver0(x, y - 30) || near(x, y, 220) || pageOf(x, y) === 7) continue;
    trees.push([x, y, r.nextInt(1000)]);
  }
  const pencils = [[1200, 2300], [2900, 2600], [3700, 1500], [400, 800], [3400, 500], [5000, 2600], [6900, 1600], [7600, 600], [2200, 5200], [600, 4600]]
    .map(([x, y]) => [x, y, r.nextInt(5)]);
  for (let k = 0; k < 60; k++) {
    const x = 200 + r.nextDouble() * (OW - 400), y = 200 + r.nextDouble() * (OH - 400);
    if (!inRiver0(x, y) && !near(x, y, 200)) blots.push([x, y, 14 + r.nextInt(26), r.nextInt(1000)]);
  }
  for (let k = 0; k < 70; k++) {
    const x = 3700 + r.nextDouble() * 4100, y = 3400 + r.nextDouble() * 2400;
    if (!near(x, y, 260)) spires.push([x, y, r.nextInt(6)]);
  }
  for (let k = 0; k < 16; k++) {
    const x = 200 + r.nextDouble() * 3600, y = 200 + r.nextDouble() * 2600;
    if (!inRiver0(x, y + 20) && !near(x, y, 200)) crumples.push([x, y, r.nextInt(1000)]);
  }
  return { trees, pencils, blots, spires, crumples };
})();

// ---- the paint ----

let cache = { id: null, flip: false, done: 0, cells: null };

/** The paint grid: 0 is bare paper, otherwise colour + 1, with 128 added for a drawn line (a wall). */
export function paintOf(ws) {
  if (cache.id !== ws.logId || cache.done > ws.log.length) cache = { id: ws.logId, done: 0, cells: new Uint8Array(PW * PH) };
  while (cache.done < ws.log.length) {
    apply(ws, cache.cells, ws.log[cache.done], cache.done);
    cache.done++;
  }
  return cache.cells;
}

const cellAt = (cells, x, y) => (x >= 0 && y >= 0 && x < MW && y < MH ? cells[Math.trunc(y / PC) * PW + Math.trunc(x / PC)] : 0);
export const painted = (ws, x, y) => cellAt(paintOf(ws), x, y) !== 0;
export const wallAt = (ws, x, y) => (cellAt(paintOf(ws), x, y) & 128) !== 0;
/** The ink can only be crossed where the bucket has poured a colour that is not black. */
const bridgeAt = (ws, x, y) => { const v = cellAt(paintOf(ws), x, y); return v !== 0 && v !== 1 && !(v & 128); };

/** One stroke onto the grid. `visit(x, y)` hears of every point painted (for the puzzles). */
function apply(ws, cells, [tool, colour, x0, y0, x1, y1], n, visit) {
  const dab = (cx, cy, v) => { if (cx >= 0 && cy >= 0 && cx < PW && cy < PH) cells[cy * PW + cx] = v; };
  const disc = (x, y, r, v) => {
    const cx = Math.trunc(x / PC), cy = Math.trunc(y / PC), rr = Math.ceil(r);
    for (let j = -rr; j <= rr; j++) for (let i = -rr; i <= rr; i++) if (i * i + j * j <= r * r + 0.5) dab(cx + i, cy + j, v);
  };
  const line = (colour + 1) | 128;
  if (tool === 3) return bucket(ws, cells, x0, y0, colour + 1, visit);
  if (tool === 5) {
    for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) {
      const a = Math.atan2(j, i);
      if (Math.hypot(i, j) <= 3 + 4 * Math.abs(Math.cos(a * 2.5)) ** 3) dab(Math.trunc(x0 / PC) + i, Math.trunc(y0 / PC) + j, line);
    }
    visit?.(x0, y0);
    return;
  }
  if (tool === 6) return disc(x0, y0, 1.5, 1); // ink dripped by a bat: flat, not a wall
  const steps = Math.max(1, Math.trunc(Math.hypot(x1 - x0, y1 - y0) / 2));
  const random = new JavaRandomLite(n);
  for (let k = 0; k <= steps; k++) {
    const x = x0 + (x1 - x0) * k / steps, y = y0 + (y1 - y0) * k / steps;
    if (tool === 0) disc(x, y, 0.8, line);
    else if (tool === 1) disc(x, y, 3.2, line);
    else if (tool === 4) disc(x, y, 4, 0);
    else if (k % 3 === 0) {
      for (let q = 0; q < 5; q++) {
        const a = random.next() * Math.PI * 2, d = random.next() * 24;
        dab(Math.trunc((x + Math.cos(a) * d) / PC), Math.trunc((y + Math.sin(a) * d) / PC), line);
      }
    }
    visit?.(x, y);
  }
}

/** The spray's dots, the same on every machine. */
class JavaRandomLite {
  constructor(seed) { this.holder = { rngSeed: seed * 7919 }; }
  next() { return nextRandom(this.holder); }
}

/** Fills the patch of the same paint round the point, up to a limit. Poured into the river it fills only the river. */
function bucket(ws, cells, x, y, value, visit) {
  const sx = Math.trunc(x / PC), sy = Math.trunc(y / PC);
  if (sx < 0 || sy < 0 || sx >= PW || sy >= PH) return;
  const target = cells[sy * PW + sx], flat = target & 127;
  if (flat === value && !(target & 128)) return;
  const river = inRiver(ws, sx * PC + 2, sy * PC + 2);
  const queue = [sx, sy], seen = new Set();
  let head = 0, filled = 0;
  while (head < queue.length && filled < 9000) {
    const px = queue[head++], py = queue[head++];
    if (px < 0 || py < 0 || px >= PW || py >= PH) continue;
    const at = py * PW + px;
    if (seen.has(at)) continue;
    seen.add(at);
    if ((cells[at] & 127) !== flat || inRiver(ws, px * PC + 2, py * PC + 2) !== river) continue;
    cells[at] = value;
    filled++;
    visit?.(px * PC + 2, py * PC + 2);
    queue.push(px + 1, py, px - 1, py, px, py + 1, px, py - 1);
  }
}

function addStroke(ws, stroke, visit) {
  const cells = paintOf(ws);
  ws.log.push(stroke);
  apply(ws, cells, stroke, cache.done, visit);
  cache.done++;
}

// ---- what the crew are doing ----

export const hasColour = (ws, c) => [true, ws.red, ws.yellow, ws.blue, ws.red && ws.yellow, ws.yellow && ws.blue, ws.red && ws.blue][c] === true;
const count = list => list.filter(Boolean).length;
export const coloured = ws => ws.doodles.filter(d => d.col).length;

export function stage(ws) {
  return !ws.talked ? 0 : !ws.red ? 1 : !ws.yellow ? 2 : !ws.crossed && !ws.blue ? 3 : !ws.blue ? 4 : coloured(ws) < 5 ? 5 : !ws.bloomed ? 6 : 7;
}
const south = ws => (ws.flip ? 'SOUTH' : 'NORTH');
export const stageText = ws => ['TALK TO THE MUSE BY YOUR ROCKET', 'RED: TRACE THE DOTTED HEART (WEST HILLS)',
  'YELLOW: JOIN THE DOTS IN ORDER, THEN BACK TO 1 (EAST MARSH)', `CROSS THE INK RIVER: FILL IT WITH THE BUCKET, ANY COLOUR BUT BLACK (${south(ws)})`,
  'BLUE: FIND THE BLUE WELL ACROSS THE RIVER', 'COLOUR 5 GREY DOODLES: PAINT OVER THEM',
  `PAINT THE GREAT BLANK IN THE GALLERY WITH 3 COLOURS (${south(ws)})`, 'DOODLUM IS IN FULL COLOUR'][stage(ws)];

const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const everyone = (state, text) => { for (const p of Object.values(state.players)) say(p, text); };

function giveTool(state, ws, k, text) {
  ws.tools[k] = true;
  ws.given = { n: (ws.given?.n ?? 0) + 1, tool: k }; // so each player's toolbar can switch to it
  everyone(state, text ?? `NEW TOOL: ${TOOL_NAME[k]}  (KEY ${k + 1})`);
}

const wells = ws => [SPOT.red, SPOT.yellow, SPOT.blue].map(([x, y]) => [x, Y(ws, y)]);

function solid(ws, x, y, player) {
  if (x < 10 || y < 10 || x > MW - 10 || y > MH - 10) return true;
  const river = inRiver(ws, x, y);
  if (river && !bridgeAt(ws, x, y)) return true;
  // a drawn line on dry land is a wall, but whoever already stands in paint can walk out
  if (!river && wallAt(ws, x, y) && !(player && wallAt(ws, player.x, player.y))) return true;
  if (wells(ws).some(([a, b]) => Math.abs(x - a) < 38 && y > b - 26 && y < b + 4)) return true;
  const gy = Y(ws, SPOT.gallery[1]);
  if (Math.abs(x - SPOT.gallery[0]) < 190 && y > gy - 70 && y < gy + 4) return true;
  if (SCENERY.pencils.some(q => Math.abs(x - q[0]) < 18 && y > Y(ws, q[1]) - 14 && y < Y(ws, q[1]) + 4)) return true;
  if (SCENERY.spires.some(q => Math.abs(x - q[0]) < 22 && y > Y(ws, q[1]) - 16 && y < Y(ws, q[1]) + 4)) return true;
  return Math.abs(x - SPOT.muse[0]) < 16 && Math.abs(y - Y(ws, SPOT.muse[1])) < 10;
}

const DOODLE_AT = [[1500, 2000], [2500, 2000], [900, 2500], [3300, 2400], [600, 1400], [3600, 1900], [2000, 500], [5200, 2000], [6600, 2600], [1800, 4200], [5400, 4600], [6800, 700]];
const HOUND_AT = [[1000, 1500], [3000, 1500], [1700, 1700], [2400, 2700], [3500, 700], [900, 500], [5000, 1700], [6400, 2200], [7200, 2900], [1200, 3900], [2600, 4800], [4800, 4100], [6200, 5000], [7000, 4300], [5800, 600]];

function create(state) {
  const ws = {
    flip: !farSideUp(airlockRoom(state.aboard.layout)), logId: Math.floor(nextRandom(state) * 1e9), log: [],
    talked: false, red: false, yellow: false, blue: false, bloomed: false, crossed: false, bloomAt: -1000,
    tools: [false, false, false, false, false, false], pages: PAGE.map(() => false), heart: HEART.map(() => 0), dot: 0,
    given: null, home: { x: PAD.x, y: PAD.y },
  };
  ws.doodles = DOODLE_AT.map(([x, y]) => ({ x, y: Y(ws, y), hx: x, hy: Y(ws, y), vx: 0, vy: 0, t: 0, col: 0 }));
  ws.hounds = HOUND_AT.map(([x, y]) => ({ x, y: Y(ws, y), hx: x, hy: Y(ws, y), vx: 0, vy: 0, cool: 0, t: 0 }));
  ws.bats = Array.from({ length: 10 }, (_, k) => {
    const x = 600 + k * 750, y = Y(ws, riverAt(x) - 20);
    return { x, y, hx: x, hy: y, ph: k, cool: 0, dive: 0, dx: 0, dy: 0 };
  });
  return ws;
}

/** Called for every point painted: the heart's dots, the star's dots, the doodles. */
function checkPuzzles(state, ws, tool, colour, x, y) {
  const hx = SPOT.heart[0], hy = Y(ws, SPOT.heart[1]);
  if (!ws.red && Math.abs(x - hx) < 160 && Math.abs(y - hy) < 160) {
    HEART.forEach(([a, b], k) => { if (!ws.heart[k] && Math.hypot(x - hx - a, y - hy - b) < 10) ws.heart[k] = 1; });
    if (count(ws.heart) >= Math.trunc(HEART.length * 9 / 10)) {
      ws.red = true;
      giveTool(state, ws, 1, 'RED!  AND A BRUSH');
    }
  }
  const sx = SPOT.star[0], sy = Y(ws, SPOT.star[1]);
  if (!ws.yellow && Math.abs(x - sx) < 180 && Math.abs(y - sy) < 180) {
    const [a, b] = DOTS[ws.dot % 8];
    if (Math.hypot(x - sx - a, y - sy - b) < 14 && ++ws.dot >= 9) {
      ws.yellow = true;
      giveTool(state, ws, 3, 'YELLOW!  AND A BUCKET');
    }
  }
  if (colour !== 0 && tool !== 4) {
    for (const d of ws.doodles) {
      if (d.col || Math.hypot(x - d.x, y - (d.y - 16)) >= 20) continue;
      d.col = colour;
      everyone(state, `A DOODLE IN COLOUR!  ${Math.min(5, coloured(ws))}/5`);
    }
  }
}

/** A drawing tool used from (x0, y0) to (x1, y1), in map pixels. */
function draw(state, ws, player, c) {
  const { tool, colour } = c;
  if (!ws.tools[tool] || !hasColour(ws, colour)) return;
  const xy = [c.x0, c.y0, c.x1, c.y1].map(Math.round);
  if (!xy.every(Number.isFinite) || Math.hypot(xy[0] - player.x, xy[1] - player.y) > 800 || Math.hypot(xy[2] - player.x, xy[3] - player.y) > 800) return;
  if (ws.log.length >= LOG_MAX) return say(player, 'THE PAPER IS FULL.');
  if (tool === 4) { // the eraser rubs out monsters too
    const [x, y] = [xy[2], xy[3]];
    const left = ws.hounds.filter(h => Math.hypot(h.x - x, h.y - 10 - y) >= 30);
    const flying = ws.bats.filter(b => Math.hypot(b.x - x, b.y - 30 - y) >= 30);
    if (left.length + flying.length < ws.hounds.length + ws.bats.length) {
      ws.hounds = left;
      ws.bats = flying;
      say(player, 'ERASED!');
    }
  }
  addStroke(ws, [tool, colour, ...xy], (x, y) => checkPuzzles(state, ws, tool, colour, x, y));
}

function inReach(ws, player) {
  const list = [];
  const add = (x, y, reach, what, at = [x, y]) => {
    const d = Math.hypot(player.x - x, player.y - y);
    if (d < reach) list.push({ ...what, d, x: at[0], y: at[1] });
  };
  const my = Y(ws, SPOT.muse[1]);
  add(SPOT.muse[0], my, 70, { muse: true }, [SPOT.muse[0], my - 40]);
  TOOL_SPOT.forEach((s, k) => { if (s && !ws.tools[k]) add(s[0], Y(ws, s[1]), 50, { tool: k }); });
  if (!ws.blue) add(SPOT.blue[0], Y(ws, SPOT.blue[1]) + 20, 60, { well: true }, [SPOT.blue[0], Y(ws, SPOT.blue[1]) - 50]);
  return list.sort((a, b) => a.d - b.d);
}

function talkMuse(state, ws, player) {
  if (!ws.talked) {
    ws.talked = true;
    giveTool(state, ws, 0);
    tell(player, "Oh! A visitor! Mind the smudges. I'm the Muse. I drew this whole planet... and then the colours ran out of it, every drop.",
      'Here: a pencil. Hold the mouse button to draw, anywhere you like. What you draw here is real.',
      'Red is hiding in the hills to the west: trace the heart you will find there. Yellow is in the east marsh: join its dots.',
      `And blue... blue is across the ink river in the ${south(ws).toLowerCase()}. You will have to draw your own way over.`);
    return;
  }
  const n = south(ws).toLowerCase();
  tell(player, ['', 'West, in the hills: a dotted heart. Trace it all the way round with your pencil.',
    'East, in the marsh: eight numbered dots. Draw through them in order, one to eight, then back to one.',
    'The river is ink: you will sink. Pour the BUCKET into it in a colour (not black!) and that stretch sets solid. Then walk across.',
    `The blue well is somewhere over the river. Look ${n}.`,
    'Look at my poor grey doodles! Paint over them in any colour but black. Five of them will do.',
    `Now the Great Blank, in the gallery in the ${n}. Paint it! Three colours at least, a third of it covered. Make it yours.`,
    "Look at it! Every page has colour again. Thank you. Keep drawing: it's your planet too now."][stage(ws)]);
}

function bite(state, ws, player, fx, fy, ticks) {
  if (player.hitCool > 0 || (player.hover?.on || player.untouched)) return;
  player.hitCool = 50;
  player.zapped = (player.zapped ?? 0) + 1;
  player.frozen = ticks;
  const dx = player.x - fx, dy = player.y - fy, l = Math.max(1, Math.hypot(dx, dy));
  const x = player.x + dx / l * 30, y = player.y + dy / l * 30;
  if (!solid(ws, x, y, player)) Object.assign(player, { x, y });
}

const round = v => Math.round(v * 10) / 10;

function creatures(state, ws, out) {
  const closest = (x, y) => {
    let best = null, d = Infinity;
    for (const p of out) {
      const to = Math.hypot(p.x - x, p.y - y);
      if (to < d) { best = p; d = to; }
    }
    return [best, d];
  };
  const rnd = () => nextRandom(state);
  for (const d of ws.doodles) {
    d.t++;
    if (d.t % 60 === 0) { d.vx = round((rnd() - 0.5) * 1.2); d.vy = round((rnd() - 0.5) * 0.8); }
    const [p, dist] = closest(d.x, d.y);
    if (d.col && p && dist < 200 && dist > 50) { d.vx = (p.x - d.x) * 0.01; d.vy = (p.y - d.y) * 0.01; } // a coloured doodle comes to say hello
    const x = d.x + d.vx + (d.hx - d.x) * 0.002, y = d.y + d.vy + (d.hy - d.y) * 0.002;
    if (!solid(ws, x, y)) { d.x = round(x); d.y = round(y); }
  }
  for (const h of ws.hounds) {
    h.t++;
    if (h.cool > 0) h.cool--;
    const [p, dist] = closest(h.x, h.y);
    if (p && dist < 260) { h.vx += (p.x - h.x) / dist * 0.16; h.vy += (p.y - h.y) / dist * 0.16; }
    else { h.vx += (rnd() - 0.5) * 0.3 + (h.hx - h.x) * 0.0008; h.vy += (rnd() - 0.5) * 0.3 + (h.hy - h.y) * 0.0008; }
    const v = Math.hypot(h.vx, h.vy), top = dist < 260 ? 1.9 : 1;
    if (v > top) { h.vx *= top / v; h.vy *= top / v; }
    const x = h.x + h.vx, y = h.y + h.vy;
    // it will not cross ink or paint: your lines are its walls
    if (solid(ws, x, y) || painted(ws, x, y) || painted(ws, x, y - 8)) { h.vx *= -0.5; h.vy *= -0.5; }
    else { h.x = round(x); h.y = round(y); }
    h.vx = Math.round(h.vx * 100) / 100;
    h.vy = Math.round(h.vy * 100) / 100;
    if (p && Math.hypot(p.x - h.x, p.y - h.y) < 20 && h.cool === 0) { h.cool = 90; bite(state, ws, p, h.x, h.y, 35); }
  }
  for (const b of ws.bats) {
    b.ph = Math.round((b.ph + 0.03) * 1000) / 1000;
    if (b.cool > 0) b.cool--;
    const [p, dist] = closest(b.x, b.y);
    if (b.dive > 0) {
      b.dive--;
      b.x = round(b.x + b.dx);
      b.y = round(b.y + b.dy);
      if (b.dive % 6 === 0 && ws.log.length < LOG_MAX - 1000) addStroke(ws, [6, 0, Math.round(b.x), Math.round(b.y + 10), 0, 0]);
      if (p && dist < 18 && b.cool === 0) { b.cool = 120; bite(state, ws, p, b.x, b.y, 30); }
    } else {
      b.x = round(b.x + (b.hx + Math.sin(b.ph) * 160 - b.x) * 0.04);
      b.y = round(b.y + (b.hy - 60 + Math.sin(b.ph * 2.3) * 40 - b.y) * 0.04);
      if (p && dist < 230 && b.cool === 0 && rnd() < 1 / 60) {
        b.dive = 40;
        b.dx = round((p.x - b.x) / 40 * 1.2);
        b.dy = round((p.y - b.y) / 40 * 1.2);
      }
    }
  }
}

/** The Great Blank: a third of it painted, in three colours, with five doodles done. */
function checkBlank(state, ws, out) {
  if (ws.bloomed || !ws.blue) return;
  const cells = paintOf(ws), used = new Set();
  const [bx, by] = [SPOT.blank[0], Y(ws, SPOT.blank[1])];
  let all = 0, done = 0;
  for (let y = Math.trunc((by - BLANK_H / 2) / PC); y < Math.trunc((by + BLANK_H / 2) / PC); y += 2) {
    for (let x = Math.trunc((bx - BLANK_W / 2) / PC); x < Math.trunc((bx + BLANK_W / 2) / PC); x += 2) {
      all++;
      const v = cells[y * PW + x];
      if (v) { done++; used.add(v & 127); }
    }
  }
  if (Math.trunc(done * 100 / all) < 30 || used.size < 3 || coloured(ws) < 5) return;
  ws.bloomed = true;
  ws.bloomAt = state.tick;
  for (const p of out) {
    tell(p, 'Colour pours out of the Great Blank and runs over every page of the planet: the hills, the marsh, the notebook, all of it.',
      "The Muse bows. 'Every world needs somebody who draws.'");
  }
}

const MUSIC = ['doodlum', 'doodlum_hills', 'doodlum_marsh', 'doodlum_ink', 'doodlum_gallery', 'doodlum_splatter', 'doodlum_origami', 'doodlum_canyon',
  'doodlum_origami', 'doodlum_ink', 'doodlum_gallery', 'doodlum_canyon'];

export const doodlum = {
  name: 'Doodlum',
  mapW: MW,
  mapH: MH,
  pad: PAD,
  create,
  solid,

  arrive(state, ws, player) {
    tell(player, 'Doodlum: a planet of paper. Lines, sketches, scribbles to the horizon... and not one colour.', 'Something inky is waving at you from beside the rocket.');
  },

  walked(state, ws, player) {
    if (player.hitCool > 0) player.hitCool--;
    if (player.zapped === undefined) player.zapped = 0;
    const y = Y(ws, player.y), page = pageOf(player.x, y);
    if (!ws.pages[page]) {
      ws.pages[page] = true;
      say(player, PAGE[page]);
    }
    if (!ws.crossed && y < riverAt(player.x) - RIVER_HALF - 10) {
      ws.crossed = true;
      say(player, 'ACROSS THE INK!');
    }
  },

  tick(state, ws, out) {
    if (out.length === 0) return;
    creatures(state, ws, out);
    if (state.tick % 30 === 0) checkBlank(state, ws, out);
  },

  command(state, ws, player, c) {
    if (c.type !== 'draw') return false;
    draw(state, ws, player, c);
    return true;
  },

  target(state, ws, player) {
    return inReach(ws, player)[0] ?? null;
  },

  use(state, ws, player) {
    const t = inReach(ws, player)[0];
    if (!t) return;
    if (t.muse) talkMuse(state, ws, player);
    else if (t.tool !== undefined) giveTool(state, ws, t.tool);
    else {
      ws.blue = true;
      giveTool(state, ws, 5, 'BLUE!  AND A STAMP');
    }
  },

  objectives(ws) {
    const st = stage(ws), col = coloured(ws), tools = count(ws.tools), pages = count(ws.pages);
    return [ // the story line is an extra, as in the game
      [st >= 7 ? 'STORY: DONE' : `STORY ${st + 1}/7: ${stageText(ws)}`, st >= 7, true],
      [col >= 5 ? 'DOODLES: 5 IN COLOUR' : `COLOUR 5 DOODLES (${col}/5)`, col >= 5],
      [tools >= 6 ? 'TOOLS: ALL 6' : `FIND ALL 6 DRAWING TOOLS (${tools}/6)`, tools >= 6],
      [pages >= PAGE.length ? `PAGES: ALL ${PAGE.length} WALKED` : `WALK ALL ${PAGE.length} PAGES (${pages}/${PAGE.length})`, pages >= PAGE.length],
    ];
  },
  music: (ws, player) => MUSIC[pageOf(player.x, Y(ws, player.y))],
};
