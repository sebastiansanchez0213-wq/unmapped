// DOODLUM, the second round (web only): four more pages lie east and south of the first eight (the Graph Paper Maze,
// the Smudge Flats, the Scrapbook and the Erased Edge), with seven chains of errands, fifty-eight things to find or
// do, three kinds of trouble (scribblers, inkjacks and the Smudge itself) and an eraser that now matters.
// The state is plain data in ws.dp (deepkit.js); the maze is built from a fixed seed, the same on every machine.

import { JavaRandom } from './rng.js';
import { fbm } from './smallplanet.js';
import * as D from './doodlum.js';
import { dp, withDeep, deepJob, hurt, say, tell, finish, isReady, placeOf } from './deepkit.js';

const Y = D.Y;
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

// ---- the Graph Paper Maze: 20 by 15 squares of 200 px, thin walls, a way in on the west and two out on the south ----

export const MZ = { x: 8000, cols: 20, rows: 15, cell: 200, half: 10 };
export const MAZE = (() => {
  const r = new JavaRandom(4242), { cols, rows } = MZ;
  const v = Array.from({ length: rows }, () => Array(cols + 1).fill(true)); // v[row][c]: the wall left of square c
  const h = Array.from({ length: rows + 1 }, () => Array(cols).fill(true)); // h[row][c]: the wall above square (c, row)
  const seen = Array.from({ length: rows }, () => Array(cols).fill(false));
  const stack = [[0, 7]];
  seen[7][0] = true;
  while (stack.length) {
    const [c, w] = stack[stack.length - 1];
    const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [c + a, w + b, a, b]).filter(([a, b]) => a >= 0 && b >= 0 && a < cols && b < rows && !seen[b][a]);
    if (!opts.length) { stack.pop(); continue; }
    const [a, b, dc, dr] = opts[r.nextInt(opts.length)];
    if (dc === 1) v[w][c + 1] = false; else if (dc === -1) v[w][c] = false; else if (dr === 1) h[w + 1][c] = false; else h[w][c] = false;
    seen[b][a] = true;
    stack.push([a, b]);
  }
  v[7][0] = false; // the way in
  h[rows][4] = false; // and the ways out, to the Flats
  h[rows][15] = false;
  return { v, h };
})();
export const mc = (c, r) => [MZ.x + c * MZ.cell + MZ.cell / 2, r * MZ.cell + MZ.cell / 2];

function mazeSolid(x, y) {
  const { cols, rows, cell, half } = MZ;
  if (x < MZ.x - half || x > MZ.x + cols * cell + half || y < -half || y > rows * cell + half) return false;
  const fx = (x - MZ.x) / cell, fy = y / cell, c = Math.round(fx), r = Math.round(fy);
  const nearV = Math.abs(x - (MZ.x + c * cell)) < half, nearH = Math.abs(y - r * cell) < half;
  if (!nearV && !nearH) return false;
  const { v, h } = MAZE;
  if (nearV && nearH) return !!(v[r - 1]?.[c] || v[r]?.[c] || h[r]?.[c - 1] || h[r]?.[c]);
  if (nearV) return !!v[Math.min(rows - 1, Math.max(0, Math.floor(fy)))]?.[c];
  return !!h[r]?.[Math.min(cols - 1, Math.max(0, Math.floor(fx)))];
}

// ---- the things ----

const ITEMS = { stub: 'GRAPHITE STUB', sharp: 'SHARP POINT', compass: 'COMPASS SHARD', needle: 'ROSE NEEDLE', scrap: 'SCRAP OF PAPER', album: 'ALBUM', shred: 'RUBBED-OUT SHRED', page: 'LAST PAGE', sketch: 'LOST SKETCH', frame: 'FRAMED SKETCH', ink: 'CLEAN INK', badge: 'SMUDGE-PROOF BADGE' };
const things = [];
const add = (chain, id, kind, [x, y], name, extra = {}) => things.push({ chain, id, kind, x, y, name, ...extra });

// the Sharpener
const SH = [2600, 2780];
add('pen', 'sharp0', 'npc', SH, 'THE SHARPENER', {
  text: ["THE SHARPENER (a pencil sharpener with arms): Psst! I'm the Sharpener. When the colours left, every pencil on this planet went blunt.",
    'Six graphite stubs lie out in the far pages: in the maze, on the Flats, in the Scrapbook and on the Erased Edge. Bring them to me and I will make you a proper point.'],
  again: ['Six stubs. I will wait. I am very patient. I am mostly shavings.'],
});
[[mc(2, 2)], [mc(17, 12)], [[10400, 4600]], [[2400, 7600]], [[9000, 7700]], [[5200, 6700]]].forEach(([p], k) => add('pen', `stub${k + 1}`, 'pick', p, 'A GRAPHITE STUB', { after: ['sharp0'], gives: { stub: 1 }, reach: 60 }));
add('pen', 'sharp1', 'npc', SH, 'THE SHARPENER', {
  after: ['sharp0'], need: { stub: 6 }, gives: { sharp: 1 },
  text: ['THE SHARPENER: Six! Hold still... (krrrk, krrrk, krrrk) There. A point you could draw the horizon with.', 'Keep it. It will not make your lines any better, but it will make you feel as if it did.'],
  again: ['THE SHARPENER: Mind the point. It is a sharp one. Sharp. Get it.'],
});

// the Compass Rose and the Smudge
const ROSE = [7860, 1500];
add('rose', 'rose0', 'npc', ROSE, 'THE COMPASS ROSE', {
  text: ['THE COMPASS ROSE (a stiff paper flower with a needle for a stem): Spun round and round and round. I have forgotten which way is anywhere.',
    'My four petals, the compass shards, fell into the Graph Paper Maze behind me. Walls everywhere. Bring them back and I will point you at something that needs pointing at.'],
  again: ['THE COMPASS ROSE: Four shards. The maze is east of here. Mind the scribblers: erase them with the eraser (key 5).'],
});
[mc(19, 0), mc(19, 14), mc(9, 14), mc(10, 3)].forEach((p, k) => add('rose', `compass${k + 1}`, 'pick', p, 'A COMPASS SHARD', { after: ['rose0'], gives: { compass: 1 }, reach: 60 }));
add('rose', 'rose1', 'npc', ROSE, 'THE COMPASS ROSE', {
  after: ['rose0'], need: { compass: 4 }, gives: { needle: 1 },
  text: ['The petals click into place. The needle snaps round and points hard south-east: out over the Smudge Flats.',
    "THE COMPASS ROSE: That blot ate the last of the colour. It charges at whatever it sees. Don't try to be quick. Draw a wall with the brush (key 2) between you and it, and stand still behind it.",
    'It will run into the wall and be dizzy. Rub it out with the eraser while it is. Five times.'],
  again: ['THE COMPASS ROSE: Wall first, eraser second. The Smudge is south-east, in the Flats.'],
});
add('rose', 'smudge', 'boss', [10000, 4500], 'THE SMUDGE', { after: ['rose1'], reach: 0, noBot: true });
add('rose', 'rose2', 'npc', ROSE, 'THE COMPASS ROSE', {
  after: ['smudge'],
  text: ['THE COMPASS ROSE: The Flats lie flat and clean. Look, my needle has stopped spinning.', 'It points at you now. I think it means you are the north I was missing.'],
});

// the Scrapbook
const PASTE = [1800, 7300];
add('paste', 'paste0', 'npc', PASTE, 'PASTE', {
  text: ['PASTE (a jar of glue with two eyes): Welcome to the Scrapbook! We keep every scrap the world ever dropped. Seven are missing from the album: four out in the wild, three in my own pages.',
    'Bring them all and I will bind it. I do like a finished thing.'],
  again: ['PASTE: Seven scraps. I count them in my sleep. I do not sleep. I count anyway.'],
});
[[900, 6700], [3300, 8200], [5500, 7600], [4000, 2900], [6300, 4500], mc(9, 9), [11300, 6200]].forEach((p, k) => add('paste', `scrap${k + 1}`, 'pick', p, 'A SCRAP OF PAPER', { after: ['paste0'], gives: { scrap: 1 }, reach: 60 }));
add('paste', 'album', 'npc', PASTE, 'PASTE', {
  after: ['paste0'], need: { scrap: 7 }, gives: { album: 1 },
  text: ['PASTE: Seven! (squelch, squelch, squelch) Open it.', 'The album falls open at a photograph of the whole planet in colour, taken long ago. Underneath, in a hand you almost know: "It was always going to come back."'],
  again: ['PASTE: The album is finished. I will keep it open to that page, if you do not mind. I like it.'],
});

// the Erased Edge
const LAST = [7800, 7700];
add('edge', 'edge0', 'npc', LAST, 'THE LAST ERASER', {
  text: ['THE LAST ERASER (a worn pink stub): This is the Erased Edge, where the Author rubbed out the parts she did not like.', 'Scribble thickets grow where she scrubbed too hard. Rub them out with the eraser (key 5). There is always something under one that she forgot.'],
  again: ['THE LAST ERASER: Five thickets. I would do it myself, but I am down to the last of me.'],
});
[[6700, 6900], [8200, 6600], [9600, 8100], [10900, 7000], [7300, 8400]].forEach((p, k) => add('edge', `thicket${k + 1}`, 'thicket', p, 'A SCRIBBLE THICKET', {
  after: ['edge0'], reach: 70, gives: { shred: 1 },
  * bot(h, t) { // walk up beside it and rub it out
    const [x, y] = placeOf(DEF, h.ws, t);
    yield* h.far({ x, y: y + 150 }, 60);
    for (let i = 0; i < 4 && !dp(h.ws).done[t.id]; i++) {
      h.send({ type: 'draw', tool: 4, colour: 0, x0: Math.round(x), y0: Math.round(y), x1: Math.round(x), y1: Math.round(y) });
      yield* h.wait(10);
    }
  },
  check: () => false, checkText: 'A TANGLE OF SCRIBBLE. RUB IT OUT WITH THE ERASER (KEY 5)',
}));
add('edge', 'edge1', 'npc', [11000, 8200], 'THE LAST PAGE', {
  after: ['thicket1', 'thicket2', 'thicket3', 'thicket4', 'thicket5'], gives: { page: 1 },
  text: ['A single sheet stands on its edge in the white, quite blank, and quite pleased with itself.', 'THE LAST PAGE: Everyone leaves me for last. Do you know why? Because I am where it ends.',
    'But the Author never wrote an ending. She left me empty on purpose, so that whoever came next would have somewhere to put theirs.', 'Go on, then. Draw something. (Anywhere. It all counts.)'],
  again: ['THE LAST PAGE: Still blank. Still here. Still yours.'],
});

// the lost sketches and the Framer
const FRAME = [950, 720];
add('sk', 'frame0', 'npc', FRAME, 'THE FRAMER', {
  text: ['THE FRAMER (a thin wooden frame, with nothing in it): Eight sketches slipped out of the Gallery when the colour went. They are still around, hiding from the grey.',
    'Fetch them to me and I shall hang them. I am very empty.'],
  again: ['THE FRAMER: Eight, if you please. Small ones. They hide in corners.'],
});
[[1200, 3600], [2900, 4400], [4700, 3700], [6100, 2500], mc(6, 5), mc(14, 10), [7000, 5500], [3400, 5600]].forEach((p, k) => add('sk', `sketch${k + 1}`, 'pick', p, 'A LOST SKETCH', { after: ['frame0'], gives: { sketch: 1 }, reach: 60 }));
add('sk', 'frame1', 'npc', FRAME, 'THE FRAMER', {
  after: ['frame0'], need: { sketch: 8 }, gives: { frame: 1 },
  text: ['THE FRAMER: Eight! (clunk, clunk, clunk) Oh, look. A tree. A dog. A very cross cloud. I am full.', 'I have never been so full. Thank you.'],
  again: ['THE FRAMER: They are all hanging nicely. The cloud still glares.'],
});

// the Painter and the clean ink
const PAINTER = [10600, 5200];
add('ink', 'painter0', 'npc', PAINTER, 'THE PAINTER', {
  text: ['THE PAINTER (a very tired brush): Four ink wells in the Flats still hold clean ink, under all that smudge. I cannot lift them: my hair is too wet.', 'Hold E on each one a while to draw some up. Mind the scribblers. Bring me the four and I will mix you something.'],
  again: ['THE PAINTER: Four wells. Hold E. It takes a moment: clean ink is shy.'],
});
[[9100, 3700], [11200, 3900], [9600, 5400], [11500, 5600]].forEach((p, k) => add('ink', `well${k + 1}`, 'hold', p, 'AN INK WELL', { after: ['painter0'], hold: 90, gives: { ink: 1 }, reach: 60 }));
add('ink', 'painter1', 'npc', PAINTER, 'THE PAINTER', {
  after: ['painter0'], need: { ink: 4 }, gives: { badge: 1 },
  text: ['THE PAINTER: Four clean inks, swirled together... (swish) and there. A colour I have no name for.', 'Wear it. The Smudge is gone, but there are always more blots. This badge says: I have been through one.'],
  again: ['THE PAINTER: It suits you. The colour, I mean. I still have no name for it.'],
});

// the signs
[[[2300, 2900], 'A SIGN: THE MUSE ASKS THAT YOU DO NOT FEED THE HOUNDS. THEY ARE NOT HUNGRY. THEY ARE JUST LINES.'],
  [[5400, 1800], 'SPLATTER PLAINS FIELD GUIDE: ALL OF THESE WERE ACCIDENTS. NOBODY IS SORRY.'],
  [mc(4, 1), 'SCRATCHED ON THE WALL: "RULE ONE: THE WALL IS ALWAYS ON THE SIDE YOU WANTED TO WALK ON."'],
  [mc(16, 4), 'A TALLY MARKED ON THE WALL. IT STOPS AT 112. THE TALLY, NOT THE MAZE.'],
  [[9400, 4300], 'A BLOTTED NOTE: THE SMUDGE WAS ONCE A FULL STOP. THEN IT GOT BIGGER.'],
  [[10700, 4700], 'A NOTE: INK DOES NOT FORGET. IT ONLY DRIES.'],
  [[4200, 6500], 'A SCRAP, PINNED: "DEAR NOBODY, WISH YOU WERE HERE."'],
  [[900, 8200], 'A LABEL: THE SCRAPBOOK IS 41 PERCENT GLUE. THE REST IS SCRAPS. THE REST OF THE REST IS PASTE.'],
  [[6900, 7200], 'HERE LIES A DRAWING OF A DOG. WELL: HERE LIES WHERE IT WAS.'],
  [[9800, 8500], 'THE AUTHOR SIGNS THE BOTTOM OF EVERY PAGE. THIS ONE IS NOT SIGNED. IT IS NOT FINISHED.']]
  .forEach(([p, text], k) => add('notes', `note${k + 1}`, 'lore', Array.isArray(p) && Array.isArray(p[0]) ? p[0] : p, 'A SIGN', { text: [text], reach: 70 }));

export const CHAINS = [
  { id: 'pen', name: "THE SHARPENER'S STUBS" }, { id: 'rose', name: 'THE COMPASS ROSE AND THE SMUDGE' }, { id: 'paste', name: 'THE SCRAPBOOK ALBUM' },
  { id: 'edge', name: 'THE ERASED EDGE' }, { id: 'sk', name: 'THE LOST SKETCHES' }, { id: 'ink', name: "THE PAINTER'S INK" }, { id: 'notes', name: 'FIELD NOTES: READ EVERY SIGN' },
];
export const REGIONS = [
  { name: 'THE GRAPH PAPER MAZE', box: [8000, 0, 12000, 3000], stops: [mc(10, 7), mc(2, 13), mc(18, 2)] },
  { name: 'THE SMUDGE FLATS', box: [8000, 3000, 12000, 6000], stops: [[10000, 4500]] },
  { name: 'THE SCRAPBOOK', box: [0, 6000, 6000, 9000], stops: [[3000, 7500]] },
  { name: 'THE ERASED EDGE', box: [6000, 6000, 12000, 9000], stops: [[9000, 7500]] },
];

// ---- creatures ----

const MOBS = [];
[mc(5, 3), mc(12, 5), mc(8, 9), mc(15, 12), mc(3, 13), mc(17, 4)].forEach((p, k) => MOBS.push({ id: `sc${k}`, kind: 'scrib', x: p[0], y: p[1] }));
[[9300, 3600], [10900, 3500], [9200, 4900], [10300, 5600], [11400, 4600], [9800, 5000]].forEach((p, k) => MOBS.push({ id: `sf${k}`, kind: 'scrib', x: p[0], y: p[1] }));
[[6800, 7300], [8900, 6800], [10200, 7600], [11300, 8200]].forEach((p, k) => MOBS.push({ id: `se${k}`, kind: 'scrib', x: p[0], y: p[1] }));
[[1200, 6500], [2800, 7000], [4300, 7800], [1900, 8400], [5200, 6400], [3300, 6600]].forEach((p, k) => MOBS.push({ id: `ij${k}`, kind: 'jack', x: p[0], y: p[1] }));
[[10700, 3600], [9400, 5500], [11000, 5000]].forEach((p, k) => MOBS.push({ id: `if${k}`, kind: 'jack', x: p[0], y: p[1] }));
[[7400, 6800], [8700, 7400], [10500, 8300]].forEach((p, k) => MOBS.push({ id: `ie${k}`, kind: 'jack', x: p[0], y: p[1] }));

const free = (ws, x, y) => !solidAt(ws, x, y) && !D.painted(ws, x, y);

const AI = {
  /** A scribble that dashes at you when you come close, then rests. Paint is a wall to it. */
  scrib(ws, m, spec, p, d) {
    if (m.s === 'idle') {
      if (m.t % 70 === 1) { m.vx = Math.round((((m.t * 7 + spec.x) % 11) - 5) / 5 * 10) / 10; m.vy = Math.round((((m.t * 3 + spec.y) % 9) - 4) / 4 * 10) / 10; }
      if (d < 340 && m.c <= 0) { m.s = 'dash'; m.t = 0; m.vx = Math.round((p.x - m.x) / d * 34) / 10; m.vy = Math.round((p.y - m.y) / d * 34) / 10; }
    } else if (m.s === 'dash') {
      if (m.t > 45) { m.s = 'idle'; m.t = 0; m.c = 80; m.vx = m.vy = 0; }
    }
    if (m.c > 0) m.c--;
    const x = m.x + m.vx, y = m.y + m.vy;
    if (free(ws, x, y)) { m.x = Math.round(x * 10) / 10; m.y = Math.round(y * 10) / 10; } else { m.vx *= -0.6; m.vy *= -0.6; if (m.s === 'dash') { m.s = 'idle'; m.c = 60; } }
    if (m.s === 'idle') { m.x += (m.hx - m.x) * 0.002; m.y += (m.hy - m.y) * 0.002; }
    if (d < 20 && m.s === 'dash') { hurt(DEF, ws, p, m.x, m.y, 30); m.s = 'idle'; m.c = 90; m.t = 0; m.vx = m.vy = 0; }
  },
  /** A blot that hops at you in a high arc, and lands where you were. */
  jack(ws, m, spec, p, d) {
    if (m.c > 0) m.c--;
    if (m.s === 'idle') {
      if (d < 480 && m.c <= 0 && d > 40) {
        const l = Math.min(d, 190);
        m.s = 'hop'; m.t = 0; m.vx = Math.round((p.x - m.x) / d * l / 24 * 100) / 100; m.vy = Math.round((p.y - m.y) / d * l / 24 * 100) / 100;
      }
    } else if (m.s === 'hop') {
      const x = m.x + m.vx, y = m.y + m.vy;
      if (free(ws, x, y)) { m.x = Math.round(x * 10) / 10; m.y = Math.round(y * 10) / 10; } else { m.s = 'idle'; m.c = 50; m.t = 0; }
      m.z = Math.round(Math.sin(m.t / 24 * Math.PI) * 60);
      if (m.t >= 24) {
        m.s = 'idle'; m.t = 0; m.c = 70; m.z = 0;
        if (d < 34) hurt(DEF, ws, p, m.x, m.y, 30);
      }
    }
  },
};

// ---- the Smudge ----

export const BOSS = { x: 10000, y: 4500, hits: 5 };
const wallNear = (ws, x, y, dx, dy) => D.wallAt(ws, x, y) || D.wallAt(ws, x + dx * 30, y + dy * 30);

function smudge(state, ws, out) {
  const d = dp(ws);
  if (d.done.smudge || !d.done.rose1) return;
  const hx = BOSS.x, hy = Y(ws, BOSS.y);
  let near = null, nd = Infinity;
  for (const p of out) { const r = dist(p.x, p.y, hx, hy); if (r < nd) { near = p; nd = r; } }
  let s = d.ev.sm;
  if (!s) {
    if (nd > 1000) return;
    s = d.ev.sm = { x: hx, y: hy, s: 'chase', t: 0, hp: BOSS.hits, dx: 0, dy: 0 };
    tell(near, 'The Flats ripple. A blot the size of a house sits up, and looks at you with two white holes where its eyes should be.', "It starts to move. Slowly. Then it stops, and you can feel it deciding.");
  }
  s.t++;
  let p = near, pd = dist(p.x, p.y, s.x, s.y);
  for (const o of out) { const r = dist(o.x, o.y, s.x, s.y); if (r < pd) { p = o; pd = r; } }
  if (dist(s.x, s.y, hx, hy) > 2300 || pd > 2000) { s.x += (hx - s.x) * 0.02; s.y += (hy - s.y) * 0.02; s.s = 'chase'; return; }
  const fast = 5 - s.hp; // each hit makes it quicker and its warning shorter
  if (s.s === 'chase') {
    if (pd > 260) { s.x = Math.round((s.x + (p.x - s.x) / pd * (1.3 + fast * 0.25)) * 10) / 10; s.y = Math.round((s.y + (p.y - s.y) / pd * (1.3 + fast * 0.25)) * 10) / 10; }
    if (s.t > 80 && pd < 640) { s.s = 'wind'; s.t = 0; s.dx = Math.round((p.x - s.x) / pd * 1000) / 1000; s.dy = Math.round((p.y - s.y) / pd * 1000) / 1000; }
  } else if (s.s === 'wind') {
    if (s.t >= 44 - fast * 4) { s.s = 'dash'; s.t = 0; }
  } else if (s.s === 'dash') {
    const x = s.x + s.dx * 7.5, y = s.y + s.dy * 7.5;
    s.x = Math.round(x * 10) / 10;
    s.y = Math.round(y * 10) / 10;
    if (wallNear(ws, s.x, s.y, s.dx, s.dy) || solidAt(ws, s.x + s.dx * 30, s.y + s.dy * 30)) { s.s = 'stun'; s.t = 0; say(p, 'IT HIT THE WALL! RUB IT OUT WITH THE ERASER!'); }
    else if (s.t > 56) { s.s = 'rest'; s.t = 0; }
    for (const o of out) if (dist(o.x, o.y, s.x, s.y) < 56 && hurt(DEF, ws, o, s.x, s.y, 40, 60)) { s.s = 'rest'; s.t = 0; }
  } else if (s.s === 'rest') {
    if (s.t > 70) { s.s = 'chase'; s.t = 0; }
  } else if (s.s === 'hurt') {
    if (s.t > 40) { s.s = 'chase'; s.t = 0; }
  } else if (s.s === 'stun') {
    if (s.t > 360) { s.s = 'chase'; s.t = 0; }
  }
}

function erase(state, ws, player, x, y) {
  const d = dp(ws);
  let any = false;
  for (const m of MOBS) {
    if (d.dead[m.id]) continue;
    const live = d.mob[m.id];
    if (live && dist(live.x, live.y - (live.z ?? 0) * 0, x, y) < 44) { d.dead[m.id] = true; delete d.mob[m.id]; any = true; }
  }
  if (any) say(player, 'ERASED!');
  for (const t of things) {
    if (t.kind !== 'thicket' || !isReady(ws, t)) continue;
    const [tx, ty] = placeOf(DEF, ws, t);
    if (dist(tx, ty, x, y) < 80 && dist(tx, ty, player.x, player.y) < 400) { finish(DEF, state, ws, player, t); say(player, 'RUBBED OUT! SOMETHING WAS UNDER IT'); }
  }
  const s = d.ev.sm;
  if (s && s.s === 'stun' && dist(s.x, s.y, x, y) < 90) {
    s.hp--;
    s.t = 0;
    if (s.hp <= 0) {
      d.done.smudge = true;
      delete d.ev.sm;
      for (const p of Object.values(state.players)) say(p, 'THE SMUDGE IS ERASED!');
      tell(player, 'The Smudge shrinks and shrinks, and goes out like a pencil mark under a thumb. Where it sat, the paper is perfectly clean.');
    } else {
      s.s = 'hurt';
      for (const p of Object.values(state.players)) say(p, `ERASED A PIECE OF IT! ${BOSS.hits - s.hp}/${BOSS.hits}`);
    }
  }
}

// ---- the def ----

function solidAt(ws, x, y) {
  if (mazeSolid(x, y)) return true;
  const d = dp(ws);
  for (const t of things) if (t.kind === 'thicket' && !d.done[t.id] && Math.abs(x - t.x) < 42 && Math.abs(y - Y(ws, t.y)) < 26) return true;
  return false;
}

export const DEF = {
  name: 'Doodlum', mapW: D.MW, mapH: D.MH, Y, items: ITEMS, things, chains: CHAINS, regions: REGIONS, mobs: MOBS, ai: AI, wake: 1100, solidAt,
  solid: (ws, x, y) => solidAt(ws, x, y),
  tick: smudge,
  speed(ws, player) { // the Flats are boggy where the smudge lies deep
    return D.pageOf(player.x, Y(ws, player.y)) === 9 && fbm(player.x, player.y, 420, 91) > 0.62 ? 0.66 : 1;
  },
  command(state, ws, player, c) {
    if (c.type !== 'draw' || c.tool !== 4 || !ws.tools?.[4]) return false;
    const x = Math.round(c.x1), y = Math.round(c.y1);
    if (Number.isFinite(x) && Number.isFinite(y) && dist(x, y, player.x, player.y) <= 800) erase(state, ws, player, x, y);
    return false; // the eraser also does its ordinary work
  },
  bot: [function* fightSmudge(h) {
    const ws = h.ws, d = dp(ws);
    if (d.done.smudge || !d.done.rose1) return false;
    const hx = BOSS.x, hy = Y(ws, BOSS.y);
    let walled = -1000;
    for (let t = 0; t < 40000 && !dp(ws).done.smudge; t++) {
      const s = dp(ws).ev.sm, me = h.me;
      if (!s) { if (dist(me.x, me.y, hx, hy) > 700) yield* h.far({ x: hx - 520, y: hy + 120 }, 80); else yield* h.wait(20); continue; }
      const dd = dist(me.x, me.y, s.x, s.y);
      if (s.s === 'stun') {
        if (dd > 700) { yield* h.walk({ x: s.x, y: s.y }, 520, () => dp(ws).ev.sm?.s !== 'stun'); continue; }
        h.send({ type: 'draw', tool: 4, colour: 0, x0: Math.round(s.x), y0: Math.round(s.y), x1: Math.round(s.x), y1: Math.round(s.y) });
        yield* h.wait(8);
        continue;
      }
      if ((s.s === 'chase' || s.s === 'wind') && dd < 700 && dd > 90 && t - walled > 120) {
        walled = t;
        const ux = (me.x - s.x) / dd, uy = (me.y - s.y) / dd, cx = me.x - ux * 80, cy = me.y - uy * 80, px = -uy, py = ux;
        h.send({ type: 'draw', tool: 1, colour: 0, x0: Math.round(cx - px * 150), y0: Math.round(cy - py * 150), x1: Math.round(cx + px * 150), y1: Math.round(cy + py * 150) });
        yield* h.wait(6);
        continue;
      }
      if (dd > 760 && s.s !== 'dash') { yield* h.walk({ x: s.x, y: s.y }, 560, () => dp(ws).ev.sm?.s === 'stun'); continue; }
      yield* h.wait(6);
    }
    return true;
  }],
};

export const deepDoodlum = withDeep(DEF);
export const doodlumJob = h => deepJob(h, DEF);
