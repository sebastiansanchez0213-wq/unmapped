// HOLLOWHALL, the second round (web only): the moor grows to 14000 by 11000 with four new lands (the Boneyard Orchard,
// the Lantern Fens, the Catacomb Stairs and the Belfry of Night), eight chains of errands, fifty-odd things to find or
// do, knights that watch, worms that wait in the graves, moths that eat your flame, and the Tolling Widow.
// State is plain data in ws.dp (deepkit.js); the catacombs are a maze from a fixed seed.

import * as M from './hollowhall.js';
import { SP, CAT, catCell } from './hollowspots.js';
import { dp, withDeep, deepJob, hurt, say, tell, makeMaze, mazeHit } from './deepkit.js';

const Y = M.Y;
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

export const CATS = makeMaze(9191, CAT.cols, CAT.rows, [12, 0], [['h', 0, 3], ['h', 0, 21]]); // two ways in from the north
const catSolid = (x, y) => mazeHit(CATS, CAT.x, CAT.y, CAT.cell, CAT.half, x, y);

const ITEMS = { fruit: 'CANDLE FRUIT', seed: 'SEED OF A GREAT CANDLE', coin: 'GRAVE COIN', sigil: 'CRYPT SIGIL', seal: 'WAX SEAL', ferry: 'FERRY TOKEN', kingwick: 'KING\'S WICK', vow: 'VAULT KEY' };
const things = [];
const add = (chain, id, kind, [x, y], name, extra = {}) => things.push({ chain, id, kind, x, y, name, ...extra });

// the Grave Gardener and the candle fruit
add('orch', 'orch0', 'npc', SP.keeper, 'THE GRAVE GARDENER', {
  text: ['THE GRAVE GARDENER (a stooped scarecrow in a wide hat, with a lantern for a heart): Welcome to the Boneyard Orchard. Nothing here has borne fruit since the Great Candle went out.',
    'Except the candle fruit: little wax pears that glow if you hold them close. Eight are still on the branches, if you are quick. Bring them to me and I will plant a seed worth the trouble.'],
  again: ['THE GRAVE GARDENER: Eight pears. Mind the graveworms: they wait in the earth and have no manners.'],
});
SP.fruit.forEach((p, k) => add('orch', `fruit${k + 1}`, 'pick', p, 'A CANDLE FRUIT', { after: ['orch0'], gives: { fruit: 1 }, reach: 60 }));
add('orch', 'orch1', 'npc', SP.keeper, 'THE GRAVE GARDENER', {
  after: ['orch0'], need: { fruit: 8 }, gives: { seed: 1 },
  text: ['THE GRAVE GARDENER: Eight! Hold them to your ear. Hear that? That is the sound of a candle deciding to be a tree.', '(He plants a seed in the dark soil. A single violet flame comes up and stays.) Keep the rest of them lit for me, will you?'],
  again: ['THE GRAVE GARDENER: It is only a little flame. It is growing, I think. It is hard to tell with flames.'],
});

// the Ferryman, the fen lanterns and the grave coins
add('fen', 'ferry0', 'npc', SP.ferry, 'THE FERRYMAN', {
  text: ['THE FERRYMAN (a tall dripping shape, leaning on a pole): The Lantern Fens go on forever and the drowned cannot find their way. Six lanterns stand in the water. Light each with your torch and hold it a moment.',
    'And I take a toll for the ferry home, six grave coins. The graves of the moor still keep a few under their mounds: dig them up (hold E).'],
  again: ['THE FERRYMAN: Six lanterns. Six coins. I am not in any hurry. I have been here a long time.'],
});
SP.lanterns.forEach((p, k) => add('fen', `lantern${k + 1}`, 'hold', p, 'A FEN LANTERN', { after: ['ferry0'], hold: 45, torch: true, reach: 60, msg: 'THE FEN LANTERN BURNS' }));
SP.coins.forEach((p, k) => add('fen', `coin${k + 1}`, 'hold', p, 'A GRAVE MOUND', { after: ['ferry0'], hold: 70, gives: { coin: 1 }, reach: 55 }));
add('fen', 'ferry1', 'npc', SP.ferry, 'THE FERRYMAN', {
  after: ['lantern1', 'lantern2', 'lantern3', 'lantern4', 'lantern5', 'lantern6'], need: { coin: 6 }, gives: { ferry: 1 },
  text: ['The six lanterns burn. Far across the water, small pale figures stand up one by one and begin to walk home along the light.', 'THE FERRYMAN: Six coins. Fair. (He puts them in his hat.) That is the first honest toll I have had in a hundred years.'],
  again: ['THE FERRYMAN: They are all home. I will stay a little. The lanterns are good company.'],
});

// the Gravekeeper and the catacombs
add('cat', 'cat0', 'npc', SP.catKeeper, 'THE GRAVEKEEPER', {
  text: ['THE GRAVEKEEPER (a grey skeleton in a clean apron): The catacombs are not for the faint, nor for the dark. Take a torch.', 'Four crypt seals lie at the far corners of the maze, and at its heart a gate that opens to four sigils. Read each seal by torchlight (hold E). Mind the knights at the door. They are very much on duty.'],
  again: ['THE GRAVEKEEPER: Four sigils. The gate is at the bottom of the maze, in the middle. I would come with you, but the lamps do not like me.'],
});
SP.seals.forEach((p, k) => add('cat', `seal${k + 1}`, 'hold', p, 'A CRYPT SEAL', { after: ['cat0'], hold: 80, torch: true, gives: { sigil: 1 }, reach: 60 }));
add('cat', 'gate', 'npc', SP.gate, 'THE SEALED GATE', {
  after: ['cat0'], need: { sigil: 4 }, gives: { kingwick: 1 },
  text: ['The four sigils press into four hollows in the gate. A long way down, something sighs. The gate swings open on a stair that goes down and down and ends in a single stub of candle on a black altar.', 'It is the old King\'s wick. You take it. Far to the east, in the Belfry of Night, a bell begins to toll all by itself.'],
  again: ['The gate stands open on the stair. The altar is empty now.'],
});

// the Tolling Widow and her four sconces
add('widow', 'widow_hint', 'npc', [10500, 8800], 'A FADED SIGN', { after: ['gate'], text: ['A FADED SIGN: THE WIDOW TOLLS EVERY LITTLE WHILE. THE SOUND IS A RING YOU CAN SEE. STAND BETWEEN TOLLS TO LIGHT A SCONCE; WHEN IT RINGS PAST, YOUR FLAME GOES OUT.', 'FOUR SCONCES. ONE TORCH. DO NOT TRY TO BE BRAVE.'] });
SP.sconces.forEach((p, k) => add('widow', `sconce${k + 1}`, 'hold', p, 'A COLD SCONCE', { after: ['gate'], hold: 50, torch: true, reach: 60, msg: 'THE SCONCE BURNS' }));
add('widow', 'widow', 'boss', SP.widow, 'THE TOLLING WIDOW', { after: ['sconce1', 'sconce2', 'sconce3', 'sconce4'], reach: 0, noBot: true });
add('widow', 'widow2', 'npc', SP.widow2, 'THE WIDOW', {
  after: ['widow'],
  text: ['The four sconces burn, and the Widow lifts her veil. Under it is a face made of candle wax and a very old tiredness.', 'THE TOLLING WIDOW: I only wanted somebody to come. Every year I rang it a little louder. Thank you. Now the bell can rest.'],
  again: ['THE TOLLING WIDOW: Sit a while. The silence is lovely, isn\'t it.'],
});

// the Hollow Knights' vault
add('knight', 'warden0', 'npc', SP.warden, 'THE VAULT WARDEN', {
  text: ['THE VAULT WARDEN (a headless suit of armour, speaking from somewhere about its chest): The knights keep three wax seals, one each in the Orchard, the Fens and the Belfry. They watch in straight lines, back and forth.',
    'A knight sees what stands in front of it, within about four hundred paces. Go round behind. Take the seals, bring them to me, and I will give you the Vault key. I would take them myself but I am short of a head.'],
  again: ['THE VAULT WARDEN: Behind them. Always behind them. Knights have no eyes in the back of the helmet.'],
});
SP.knightSeals.forEach((p, k) => add('knight', `kseal${k + 1}`, 'pick', p, 'A KNIGHT\'S WAX SEAL', { after: ['warden0'], gives: { seal: 1 }, reach: 60 }));
add('knight', 'warden1', 'npc', SP.warden, 'THE VAULT WARDEN', {
  after: ['warden0'], need: { seal: 3 }, gives: { vow: 1 },
  text: ['THE VAULT WARDEN: Three seals. Not a scratch on them. You would have made a fine knight, if you had a horse and no sense.', 'Here is the key. The vault is empty, you know. It always was. The knights were guarding the guarding.'],
  again: ['THE VAULT WARDEN: Empty. Quite empty. I check it every night.'],
});

// the Candle Choir
const CHOIR = [
  ['A candle-ghost with a small round mouth, humming one note: "I was the first to sing here. The note is still in me. It is a nice note."'],
  ['A thin ghost with a very tall hat: "Thirty verses I wrote and not one was about the weather. It rains every day here. I regret nothing."'],
  ['A ghost made of fog, a little bashful: "I can only sing quietly. The others are loud. Between us we make a sound like a candle going out gently."'],
  ['A ghost with a tiny ghost on its shoulder: "She is my daughter. She does not sing. She does the harmonies. We are very proud of her silence."'],
  ['The oldest ghost in the moor, sitting on a stone: "Tell the Conductor we are ready. We have been ready for a long time. Ready is most of singing."'],
];
SP.choir.forEach((p, k) => add('choir', `choir${k + 1}`, 'npc', p, 'A CHOIR GHOST', { text: CHOIR[k], again: CHOIR[k] }));
add('choir', 'conductor', 'npc', SP.conductor, 'THE CONDUCTOR', {
  after: ['choir1', 'choir2', 'choir3', 'choir4', 'choir5'],
  text: ['THE CONDUCTOR (a candle in a tailcoat, with a twig for a baton): You found all five! They scatter, you know. It is a terrible thing in a choir.', 'The five ghosts hum their five notes, far away across the moor, all at once. The Conductor raises the twig. For a moment every fire on the moor leans the same way. It is the best thing you have ever heard.'],
  again: ['THE CONDUCTOR: Encore? No. Let it hang in the air a little longer.'],
  locked: ['THE CONDUCTOR (a candle in a tailcoat, with a twig for a baton): I am missing five singers. They wander. You will find them out in the moor, east and south.'],
});

// epitaphs
[
  'HERE LIES A MAN WHO WAS ALWAYS GOING TO FIX THE ROOF.', 'HERE LIES A CANDLE. IT WAS A GOOD ONE. IT WENT OUT WHEN IT WAS READY.', 'HERE LIES THE BAKER. HE ROSE EARLY. HE IS STILL RISING.',
  'SLEEP WELL, LITTLE MOTH. YOU WERE RIGHT ABOUT THE LIGHT.', 'HERE LIES THE FERRYMAN\'S DOG. GOOD DOG. GOOD, GOOD DOG.', 'THE NAME HAS WORN OFF. WE ASSUME IT WAS A NICE ONE.',
  'CARVED INSIDE THE CRYPT: "IT IS NOT DARK DOWN HERE. IT IS JUST THAT NOBODY HAS ARRIVED WITH A LIGHT."', 'CARVED INSIDE THE CRYPT: "THE KING WAS KIND. THE KING WAS HUNGRY. THE KING WAS BOTH."',
  'AN OLD BELL STANDS HERE WITH NO ROPE. SOMEONE HAS WRITTEN ON IT: "NOT YET."', 'HERE LIES NOBODY. THE GRAVE WAS DUG IN CASE. IT IS TAKEN VERY GOOD CARE OF.',
].forEach((text, k) => add('names', `name${k + 1}`, 'lore', SP.names[k], 'AN EPITAPH', { text: [text], reach: 70 }));

export const CHAINS = [
  { id: 'orch', name: 'THE CANDLE ORCHARD' }, { id: 'fen', name: 'THE FERRYMAN: LANTERNS AND COINS' }, { id: 'cat', name: 'THE CATACOMBS' },
  { id: 'widow', name: 'THE TOLLING WIDOW' }, { id: 'knight', name: "THE HOLLOW KNIGHTS' VAULT" }, { id: 'choir', name: 'THE CANDLE CHOIR' }, { id: 'names', name: 'EPITAPHS: READ EVERY STONE' },
];
export const REGIONS = [
  { name: 'THE BONEYARD ORCHARD', box: [10000, 0, 14000, 4000], stops: [[12000, 2000]] },
  { name: 'THE LANTERN FENS', box: [10000, 4000, 14000, 8000], stops: [[12000, 6000]] },
  { name: 'THE CATACOMB STAIRS', box: [0, 8000, 7000, 11000], stops: [catCell(12, 5), catCell(3, 3)] },
  { name: 'THE BELFRY OF NIGHT', box: [7000, 8000, 14000, 11000], stops: [[9000, 9000]] },
];

// ---- creatures ----

const MOBS = [];
SP.knights.forEach((k, i) => MOBS.push({ id: `kn${i}`, kind: 'knight', x: k[0], y: k[1], dx: k[2], dy: k[3] }));
SP.worms.forEach((p, i) => MOBS.push({ id: `wm${i}`, kind: 'worm', x: p[0], y: p[1] }));
SP.moths.forEach((p, i) => MOBS.push({ id: `mt${i}`, kind: 'moth', x: p[0], y: p[1] }));

const snuff = p => { p.torch = false; };
const touchy = p => !(p.hover?.on || p.untouched);

const AI = {
  /** A knight walks its line, back and forth, and sees what is in front of it. */
  knight(ws, m, spec, p, d) {
    const flip = ws.flip ? -1 : 1, dx = spec.dx, dy = spec.dy * flip, len = Math.hypot(dx, dy) || 1;
    const ph = spec.id.charCodeAt(2) * 0.7, u = 0.5 + 0.5 * Math.sin(m.t * 0.012 + ph), still = m.c > 0;
    if (m.c > 0) m.c--;
    if (!still) {
      m.x = Math.round((m.hx + dx * u) * 10) / 10;
      m.y = Math.round((m.hy + dy * u) * 10) / 10;
      m.fx = Math.cos(m.t * 0.012 + ph) >= 0 ? dx / len : -dx / len;
      m.fy = Math.cos(m.t * 0.012 + ph) >= 0 ? dy / len : -dy / len;
    }
    if (d < 420 && d > 1 && !still && touchy(p) && ((p.x - m.x) * m.fx + (p.y - m.y) * m.fy) / d > 0.78) {
      if (hurt(DEF, ws, p, m.x, m.y, 25, 90)) { snuff(p); say(p, 'A KNIGHT SAW YOU! YOUR FLAME IS OUT'); m.c = 120; }
    }
  },
  /** A graveworm: buried, then up and lunging when you are close, then down again. */
  worm(ws, m, spec, p, d) {
    if (m.c > 0) m.c--;
    if (m.s === 'idle') { if (d < 170 && m.c <= 0) { m.s = 'up'; m.t = 0; } }
    else if (m.s === 'up') {
      if (d > 1 && m.t < 40) { m.x = Math.round((m.x + (p.x - m.x) / d * 2.4) * 10) / 10; m.y = Math.round((m.y + (p.y - m.y) / d * 2.4) * 10) / 10; }
      if (d < 24 && touchy(p) && hurt(DEF, ws, p, m.x, m.y, 30)) { m.s = 'idle'; m.c = 160; }
      if (m.t > 50) { m.s = 'idle'; m.c = 140; m.x = m.hx; m.y = m.hy; }
    }
  },
  /** A candle moth goes for your flame and puts it out. */
  moth(ws, m, spec, p, d) {
    if (m.c > 0) m.c--;
    const chase = p.torch && d < 450 && m.c <= 0;
    if (chase && d > 1) { m.x = Math.round((m.x + (p.x - m.x) / d * 2.2) * 10) / 10; m.y = Math.round((m.y + (p.y - 24 - m.y) / d * 2.2) * 10) / 10; }
    else { m.x = Math.round((m.x + (m.hx + Math.sin(m.t * 0.03) * 70 - m.x) * 0.02) * 10) / 10; m.y = Math.round((m.y + (m.hy + Math.cos(m.t * 0.04) * 40 - m.y) * 0.02) * 10) / 10; }
    if (chase && d < 26 && touchy(p)) { snuff(p); m.c = 120; say(p, 'A MOTH ATE YOUR FLAME'); }
  },
};

// ---- the Tolling Widow ----

export const TOLL = { every: 170, speed: 5, reach: 1000 };
function widow(state, ws, out) {
  const d = dp(ws);
  if (d.done.widow || !d.done.gate) return;
  const wx = SP.widow[0], wy = Y(ws, SP.widow[1]);
  if (!out.some(p => dist(p.x, p.y, wx, wy) < 1300)) return;
  if (!d.ev.tollAt || state.tick - d.ev.tollAt >= TOLL.every) d.ev.tollAt = state.tick;
  const r = (state.tick - d.ev.tollAt) * TOLL.speed;
  for (const p of out) {
    if (!p.torch || !touchy(p)) continue;
    if (Math.abs(dist(p.x, p.y, wx, wy) - r) < 22) { snuff(p); say(p, 'THE BELL TOLLED PAST. YOUR FLAME IS OUT'); hurt(DEF, ws, p, wx, wy, 20, 30); }
  }
}

function onDone(state, ws, player, t) {
  const d = dp(ws);
  if (t.id.startsWith('sconce') && SP.sconces.every((_, k) => d.done[`sconce${k + 1}`])) {
    d.done.widow = true;
    delete d.ev.tollAt;
    for (const p of Object.values(state.players)) say(p, 'THE TOLLING STOPS. ALL FOUR SCONCES BURN');
    tell(player, 'The fourth sconce catches, and the bell stops mid-toll. In the new silence the Widow turns slowly towards you.');
  }
}

// ---- auto play: round the catacombs and through them ----
// The walker's long-way planner looks at a coarse grid and steps over thin walls, so it must not plan inside the maze.
// Out in the moor the whole maze is ground to go round; inside, the way is read straight off the maze's own walls.

const inCat = (x, y) => x > CAT.x - 60 && x < CAT.x + CAT.cols * CAT.cell + 60 && y > CAT.y - 40 && y < CAT.y + CAT.rows * CAT.cell + 60;
const cellOf = (x, y) => [Math.min(CAT.cols - 1, Math.max(0, Math.floor((x - CAT.x) / CAT.cell))), Math.min(CAT.rows - 1, Math.max(0, Math.floor((y - CAT.y) / CAT.cell)))];
const ENTRIES = [3, 21]; // the squares on the top row whose roof is open

/** Cells from (c, r) to the nearest entrance square (or to `goal` cell), by flood fill over the maze's open sides. */
function mazeRoute(from, goal) {
  const key = (c, r) => r * 100 + c, came = new Map([[key(...from), null]]), q = [from];
  for (let i = 0; i < q.length; i++) {
    const [c, r] = q[i];
    if (goal ? (c === goal[0] && r === goal[1]) : (r === 0 && ENTRIES.includes(c))) {
      const out = [];
      for (let at = [c, r]; at; at = came.get(key(...at))) out.push(at);
      return out.reverse();
    }
    for (const [dc, dr, wall] of [[1, 0, !CATS.v[r][c + 1]], [-1, 0, !CATS.v[r][c]], [0, 1, !CATS.h[r + 1][c]], [0, -1, r > 0 && !CATS.h[r][c]]]) {
      const n = [c + dc, r + dr];
      if (wall && n[0] >= 0 && n[1] >= 0 && n[0] < CAT.cols && n[1] < CAT.rows && !came.has(key(...n))) { came.set(key(...n), [c, r]); q.push(n); }
    }
  }
  return [from];
}

function* trek(h, to, r) {
  const ws = h.ws, me = () => ({ x: h.me.x, y: Y(ws, h.me.y) }), goal = { x: to.x, y: Y(ws, to.y) };
  const old = h.avoid, back = (x, y) => ({ x, y: Y(ws, y) });
  const around = (x, y) => inCat(x, Y(ws, y));
  const cell = (c, rr) => back(CAT.x + c * CAT.cell + CAT.cell / 2, CAT.y + rr * CAT.cell + CAT.cell / 2);
  const mouth = c => back(CAT.x + c * CAT.cell + CAT.cell / 2, CAT.y - 90);
  try {
    if (inCat(me().x, me().y)) { // out of the maze first
      const route = mazeRoute(cellOf(me().x, me().y));
      for (const [c, rr] of route) yield* h.walk(cell(c, rr), 36);
      yield* h.walk(mouth(route.at(-1)[0]), 40);
    }
    if (inCat(goal.x, goal.y)) { // then to its mouth and in along the maze
      const g = cellOf(goal.x, goal.y);
      const a = mazeRoute(g).at(-1)[0];
      h.avoid = around;
      yield* h.far(mouth(a), 80);
      h.avoid = old;
      const route = mazeRoute(g, null).slice(0).reverse();
      // from the mouth down to the goal's square: the same route read backwards
      for (const [c, rr] of route) yield* h.walk(cell(c, rr), 36);
      yield* h.walk(to, r);
    } else {
      h.avoid = around;
      yield* h.far(to, r);
    }
  } finally { h.avoid = old; }
}

// ---- the def ----

export const DEF = {
  name: 'Hollowhall', mapW: M.MW, mapH: M.MH, Y, items: ITEMS, things, chains: CHAINS, regions: REGIONS, mobs: MOBS, ai: AI, wake: 1200,
  solidAt: (ws, x, y) => catSolid(x, Y(ws, y)),
  solid: (ws, x, y) => catSolid(x, Y(ws, y)),
  far: trek,
  tick: widow,
  onDone,
  music(ws, player) {
    const x = player.x, y = Y(ws, player.y);
    if (ws.done) return undefined;
    return y > 8000 ? 'hollowhall_manor' : undefined;
  },
  *getTorch(h) {
    const m = M.land(), ws = h.ws;
    for (let tries = 0; !h.me.torch && tries < 8; tries++) {
      if (!h.me.stick) {
        const sticks = m.sticks.map(([x, y], k) => ({ x, y: Y(ws, y), k })).filter(s => !ws.taken[s.k]);
        if (sticks.length) yield* h.go(h.closest(sticks), 25);
      }
      const fires = m.fires.map(([x, y], k) => ({ x, y: Y(ws, y), k })).filter(f => M.fireStrength(ws, f.k) >= 0.25);
      yield* h.go(h.closest(fires), 40);
    }
  },
};

export const deepHollow = withDeep(DEF);
export const hollowJob = h => deepJob(h, DEF);
export { CAT };
