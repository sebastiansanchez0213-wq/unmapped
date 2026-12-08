// HOLLOWHALL (Hollowhall.java): a haunted moor of purple sand. Light a stick at a ghost-fire and carry the torch to 6
// braziers, ring the bells of 4 haunted houses, catch 3 gloomwisps, free 3 souls, then light the Great Candle.
// The crew share the story; each carries their own stick and torch.
// No drawing, no input; the state is plain data.
//
// The moor holds hundreds of fires, ghosts and animals. Only what somebody has changed is kept in the state: the
// ghosts near a player (`ws.near`), the fires they have dimmed (`ws.dim`), the graves being dug. Everything else
// drifts by a formula of the clock, the same on every machine.
//
// When the ship's airlock faces the other way, the whole moor is mirrored north to south (`ws.flip`).

import { JavaRandom, nextRandom } from './rng.js';
import { airlockRoom, farSideUp } from './deck.js';
import { ask } from './choice.js';
import { ALL as KEEP, CAT } from './hollowspots.js';

export const MW = 14000, MH = 11000;
const OW = 10000, OH = 8000; // the first moor; the new lands lie east and south of it (hollowdeep.js)
const PAD_Y = 5520;
export const PAD = { x: 5000, y: PAD_Y, down: MH - PAD_Y };
export const Y = (ws, y) => (ws.flip ? MH - y : y); // its own inverse
export const HUT = [4670, 5140], WAX = [4780, 5140], MAUS = [5000, 1300];
export const BRAZIER = [[4770, 4990], [5230, 4990], [5290, 5320], [4710, 5340], [4890, 5440], [5110, 5440]];
export const HOUSE = [[1500, 1300], [8500, 1400], [1000, 3900], [8900, 4000]];
const HOUSE_NAME = ['THE WEEPING MANOR', 'THE GRINNING HOUSE', 'THE CROOKED CHATEAU', 'THE VELVET HALL'];
const HOUSE_EVENT = [
  "You push the door. It's warm inside, and someone is crying upstairs. The crying stops. A purple face rushes down the stairs at you, laughs, and is gone. On the table: a small silver BELL. You ring it, and the house sighs.",
  "Every portrait in the hall is smiling. They weren't when you came in. You find the BELL on a music box that starts playing by itself. You ring it; the portraits stop smiling, one by one.",
  'The floor is tilted, the stairs go up into the floor, and a chandelier hangs sideways. The BELL rolls across the ceiling towards you. You catch it and ring it: the room swings straight again.',
  'Velvet curtains, a dinner laid for twelve, and twelve empty chairs that all turn to face you. The BELL is in the soup tureen. You ring it, and the chairs politely turn back.'];
export const WISPS_WANTED = 3, SOULS_WANTED = 3, DIG = 60;
const SOUL_SAY = ['OH! THE SKY!', 'HOW LONG WAS I DOWN THERE?', 'TELL MY WIFE I FOUND THE KEYS', 'FREE! FREE!', 'IT WAS SO QUIET', 'THANK YOU, LITTLE FLAME',
  'I WAS A BAKER, YOU KNOW', 'WHICH WAY IS UP?', 'AT LAST', 'I DREAMED OF CANDLES'];

// ---- the moor, built once (unmirrored) ----

const FB = 400, FBW = Math.floor(MW / FB) + 1, FBH = Math.floor(MH / FB) + 1;
let moor = null;

export function land() {
  if (moor) return moor;
  const r = new JavaRandom(1313);
  const scen = Array.from({ length: FBW * FBH }, () => []);
  const add = s => {
    const bx = Math.trunc(s[1] / FB), by = Math.trunc(s[2] / FB);
    if (bx >= 0 && by >= 0 && bx < FBW && by < FBH) scen[by * FBW + bx].push(s);
  };
  const nearScen = (x, y, m) => {
    for (let by = Math.trunc(y / FB) - 1; by <= Math.trunc(y / FB) + 1; by++) {
      for (let bx = Math.trunc(x / FB) - 1; bx <= Math.trunc(x / FB) + 1; bx++) {
        if (bx >= 0 && by >= 0 && bx < FBW && by < FBH && scen[by * FBW + bx].some(s => Math.abs(s[1] - x) < m && Math.abs(s[2] - y) < m)) return true;
      }
    }
    return false;
  };
  const blocked = (x, y, m) => [[PAD.x, 5200, 260], [PAD.x, PAD_Y, 260], [HUT[0], HUT[1], 200], [MAUS[0], MAUS[1], 420], ...BRAZIER.map(b => [b[0], b[1], 120])]
    .some(([a, b, d]) => Math.hypot(x - a, y - b) < d + m);
  const anywhere = (edge, clear, also) => {
    let x, y;
    do { x = edge + r.nextDouble() * (OW - 2 * edge); y = edge + r.nextDouble() * (OH - 2 * edge); } while (blocked(x, y, clear) || also?.(x, y));
    return [x, y];
  };
  // graveyards: clusters of stones and crosses inside little fences
  for (let n = 0; n < 60; n++) {
    const cx = 700 + r.nextDouble() * (OW - 1400), cy = 700 + r.nextDouble() * (OH - 1400);
    if (blocked(cx, cy, 380)) continue;
    const rows = 3 + r.nextInt(3), cols = 4 + r.nextInt(4);
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        if (r.nextInt(5) !== 0) add([r.nextInt(4) === 0 ? 2 : 1, cx + i * 64 - cols * 32 + r.nextInt(10), cy + j * 70 - rows * 35 + r.nextInt(8), 14 + r.nextInt(6), r.nextInt(1 << 20)]);
      }
    }
    for (let i = -1; i <= cols; i++) {
      add([4, cx + i * 64 - cols * 32, cy - rows * 35 - 50, 10, r.nextInt(1 << 20)]);
      if (r.nextInt(3) !== 0) add([4, cx + i * 64 - cols * 32, cy + rows * 35 + 20, 10, r.nextInt(1 << 20)]);
    }
  }
  for (let k = 0; k < 11000; k++) { // dead trees, candles, gourds, bones
    const x = 200 + r.nextDouble() * (OW - 400), y = 200 + r.nextDouble() * (OH - 400);
    const kind = k < 5200 ? 0 : k < 7800 ? 3 : k < 9000 ? 5 : k < 10000 ? 6 : 1;
    if (blocked(x, y, kind === 0 ? 100 : 60) || nearScen(x, y, kind === 0 ? 50 : 24)) continue;
    add([kind, x, y, kind === 0 ? 120 + r.nextInt(150) : 10 + r.nextInt(8), r.nextInt(1 << 20)]);
  }
  const fires = Array.from({ length: 520 }, () => { const [x, y] = anywhere(150, 60); return [x, y, 0.4 + r.nextDouble() * 0.6, r.nextInt(1000)]; });
  const ghosts = Array.from({ length: 220 }, () => {
    let x = r.nextDouble() * OW;
    const y = r.nextDouble() * OH;
    if (Math.hypot(x - PAD.x, y - PAD_Y) < 600) x += 1500;
    return [x, y, r.nextInt(10) < 5 ? 0 : r.nextInt(3) < 2 ? 1 : 2, r.nextInt(1000)]; // x, y, kind, seed
  });
  const stags = Array.from({ length: 44 }, () => { const f = fires[r.nextInt(fires.length)]; return [f[0] + 60, f[1] + 30, r.nextInt(1000)]; });
  const mice = Array.from({ length: 160 }, (_, k) => [k % 44, r.nextInt(1000)]);
  const sticks = Array.from({ length: 50 }, (_, k) => (k < 4 ? [PAD.x + 160 + k * 60, PAD_Y + 90 - 320 + (k % 2) * 30] : anywhere(300, 20)));
  const souls = Array.from({ length: 60 }, () => anywhere(300, 40, (x, y) => nearScen(x, y, 40)));
  const spread = n => Array.from({ length: n }, () => [300 + r.nextDouble() * (OW - 600), 300 + r.nextDouble() * (OH - 600), r.nextInt(1000)]);
  const crows = spread(70), moles = spread(40);
  // the new lands: the same sorts of scenery, drawn from the stream after everything above (so the first moor is unchanged)
  const fresh = (edge, clear, also) => {
    let x, y, t = 0;
    do { x = edge + r.nextDouble() * (MW - 2 * edge); y = edge + r.nextDouble() * (MH - 2 * edge); } while ((!(x >= OW || y >= OH)
      || (y > CAT.y - 80 && x < CAT.x + CAT.cols * CAT.cell + 80 && y < CAT.y + CAT.rows * CAT.cell + 80) || Math.hypot(x - 10500, y - 9500) < 800
      || blocked(x, y, clear) || KEEP.some(([a, b]) => Math.abs(a - x) < 130 && Math.abs(b - y) < 130) || also?.(x, y)) && ++t < 400);
    return [x, y];
  };
  for (let n = 0; n < 34; n++) {
    const [cx, cy] = fresh(700, 380);
    const rows = 3 + r.nextInt(3), cols = 4 + r.nextInt(4);
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        if (r.nextInt(5) !== 0) add([r.nextInt(4) === 0 ? 2 : 1, cx + i * 64 - cols * 32 + r.nextInt(10), cy + j * 70 - rows * 35 + r.nextInt(8), 14 + r.nextInt(6), r.nextInt(1 << 20)]);
      }
    }
  }
  for (let k = 0; k < 8000; k++) {
    const kind = k < 3800 ? 0 : k < 5800 ? 3 : k < 6800 ? 5 : k < 7500 ? 6 : 1;
    const [x, y] = fresh(200, kind === 0 ? 100 : 60, (a, b) => nearScen(a, b, kind === 0 ? 50 : 24));
    add([kind, x, y, kind === 0 ? 120 + r.nextInt(150) : 10 + r.nextInt(8), r.nextInt(1 << 20)]);
  }
  for (let k = 0; k < 420; k++) { const [x, y] = fresh(150, 60); fires.push([x, y, 0.4 + r.nextDouble() * 0.6, r.nextInt(1000)]); }
  for (let k = 0; k < 170; k++) { const [x, y] = fresh(100, 0); ghosts.push([x, y, r.nextInt(10) < 5 ? 0 : r.nextInt(3) < 2 ? 1 : 2, r.nextInt(1000)]); }
  for (let k = 0; k < 50; k++) { const [x, y] = fresh(300, 0); crows.push([x, y, r.nextInt(1000)]); }
  moor = { scen, FB, FBW, FBH, fires, ghosts, stags, mice, sticks, souls, crows, moles };
  return moor;
}

export const fireStrength = (ws, k) => ws.done ? 1 : ws.dim[k] ?? land().fires[k][2];

/** A ghost left to itself: slow loops round where it began. */
export function ghostHome(ws, k, tick) {
  const [x, y, , seed] = land().ghosts[k];
  return [x + Math.sin(tick * 0.004 + seed) * 190, Y(ws, y) + Math.cos(tick * 0.0053 + seed * 2) * 150];
}

const count = list => list.filter(Boolean).length;
const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };

export const calmAt = (ws, x, y) => ws.done || BRAZIER.some((b, k) => ws.lit[k] && Math.hypot(x - b[0], y - Y(ws, b[1])) < 700);

export const ready = ws => count(ws.lit) >= 6 && count(ws.bells) >= 4 && count(ws.caught) >= WISPS_WANTED && ws.freed >= SOULS_WANTED;

const north = ws => (ws.flip ? 'south' : 'north');
function advice(ws) {
  if (ws.done) return 'Look at it. Thank you, little flame.';
  if (count(ws.lit) < 6) return `Braziers lit: ${count(ws.lit)} of 6. Stick, ghost-fire, torch, bowl. Keep going, little flame.`;
  if (count(ws.bells) < 4) return `Now the four haunted houses, out at the far corners. Each keeps a bell. Bells rung: ${count(ws.bells)} of 4.`;
  if (count(ws.caught) < WISPS_WANTED) return `The shimmering gloomwisps flee from you. A lit torch will hold one. Caught: ${count(ws.caught)} of ${WISPS_WANTED}.`;
  if (ws.freed < SOULS_WANTED) return `I need wax, and only a grateful soul leaves any. Dig up restless graves (hold E). Freed: ${ws.freed} of ${SOULS_WANTED}.`;
  return `Take the wick ${north(ws)} to the mausoleum, and light the GREAT CANDLE.`;
}

function create(state) {
  return {
    flip: !farSideUp(airlockRoom(state.aboard.layout)), done: false, lantern: false, wick: false,
    lit: BRAZIER.map(() => false), bells: HOUSE.map(() => false), caught: [false, false, false, false, false],
    wisps: [[3200, 3200], [6800, 3600], [2600, 6400], [7600, 6600], [5000, 2600]].map(([x, y]) => ({ x, y: farSideUp(airlockRoom(state.aboard.layout)) ? y : MH - y })),
    taken: {}, dug: {}, freed: 0, dim: {}, near: {}, home: { x: PAD.x, y: PAD.y },
  };
}

function solid(ws, x, y) {
  if (x < 40 || y < 40 || x > MW - 40 || y > MH - 40) return true;
  if (BRAZIER.some(b => Math.abs(x - b[0]) < 30 && Math.abs(y - Y(ws, b[1]) + 8) < 12)) return true;
  const m = land(), real = Y(ws, y);
  for (let by = Math.trunc(real / FB) - 1; by <= Math.trunc(real / FB) + 1; by++) {
    for (let bx = Math.trunc(x / FB) - 1; bx <= Math.trunc(x / FB) + 1; bx++) {
      if (bx < 0 || by < 0 || bx >= FBW || by >= FBH) continue;
      for (const [k, sx, sy, size] of m.scen[by * FBW + bx]) {
        const off = y - Y(ws, sy) + 3;
        if (k === 0 && Math.abs(x - sx) < 10 && Math.abs(off) < 7) return true;
        if ((k === 1 || k === 2) && Math.abs(x - sx) < size * 0.9 && Math.abs(off) < 6) return true;
        if (k === 4 && Math.abs(x - sx) < 6 && Math.abs(off) < 5) return true;
      }
    }
  }
  return false;
}

/** Everything E could use from here, nearest first. */
function inReach(ws, player) {
  const m = land(), list = [];
  const add = (x, y, reach, what, up = 40) => {
    const d = Math.hypot(player.x - x, player.y - y);
    if (d < reach) list.push({ ...what, d, x, y: y - up });
  };
  add(WAX[0], Y(ws, WAX[1]), 70, { wax: true });
  if (!player.stick) m.sticks.forEach(([x, y], k) => { if (!ws.taken[k]) add(x, Y(ws, y), 40, { stick: k }, 10); });
  if (player.stick && !player.torch) m.fires.forEach(([x, y], k) => { if (fireStrength(ws, k) >= 0.25) add(x, Y(ws, y), 50, { fire: k }, 20); });
  BRAZIER.forEach(([x, y], k) => { if (!ws.lit[k]) add(x, Y(ws, y), 70, { brazier: k }, 70); });
  HOUSE.forEach(([x, y], k) => { if (!ws.bells[k]) add(x, Y(ws, y) + 24, 90, { house: k }, 60); });
  if (!ws.done) add(MAUS[0], Y(ws, MAUS[1]) + 30, 130, { maus: true }, 80);
  ws.wisps.forEach((w, k) => { if (!ws.caught[k]) add(w.x, w.y, 46, { wisp: k }); });
  m.souls.forEach(([x, y], k) => { if ((ws.dug[k] ?? 0) < DIG) add(x, Y(ws, y), 40, { grave: k }, 24); });
  return list.sort((a, b) => a.d - b.d);
}

function talkWaxwright(ws, player) {
  if (!ws.lantern) {
    ws.lantern = true;
    return tell(player, 'THE WAXWRIGHT (an old candle, melted halfway down, with a kind blue flame for a face): Ah, a visitor! Mind the ghosts, they are mostly mischief. Mostly.',
      `They blew out the GREAT CANDLE in the mausoleum up ${north(ws)}, and the moor's been going dark ever since. Pick up a STICK (there are a few close by), light it at any ghost-fire, and carry the TORCH to the 6 big fire-bowls, the braziers.`,
      'Start with those six. Mind the ghosts: they will blow your torch out. Come and see me when you are stuck.');
  }
  if (!ws.done && !ws.wick && ready(ws)) {
    ws.wick = true;
    return tell(player, 'THE WAXWRIGHT: Bells rung, wisps in your lantern, and those poor souls free. See how they left you their wax?',
      `(The old candle works it between warm fingers into one long white WICK.) Carry it ${north(ws)} to the mausoleum and light the GREAT CANDLE.`);
  }
  tell(player, `THE WAXWRIGHT: ${advice(ws)}`);
}

function use(state, ws, player) {
  const t = inReach(ws, player)[0];
  if (!t) return;
  if (t.wax) talkWaxwright(ws, player);
  else if (t.stick !== undefined) {
    ws.taken[t.stick] = true;
    player.stick = true;
    say(player, 'A STICK. LIGHT IT AT ANY GHOST-FIRE (E BY A FIRE)');
  } else if (t.fire !== undefined) {
    player.torch = true;
    say(player, 'YOUR TORCH IS LIT! NOW TO THE BIG FIRE BOWLS');
  } else if (t.brazier !== undefined) {
    if (!player.torch) return say(player, player.stick ? 'A COLD BRAZIER. LIGHT YOUR STICK AT A GHOST-FIRE FIRST' : 'A COLD BRAZIER. YOU NEED A LIT TORCH.');
    ws.lit[t.brazier] = true;
    say(player, `SPIRIT BRAZIER LIT (${count(ws.lit)}/6)  THE GHOSTS ROUND HERE CALM DOWN`);
    if (count(ws.lit) >= 6 && !ws.done) {
      tell(player, 'The sixth brazier roars up violet. Far off, in four crooked houses, something stirs: windows light up one by one.', 'Each house keeps a BELL. Ring all four and wake the moor.');
    }
  } else if (t.house !== undefined) {
    if (count(ws.lit) < 6) return tell(player, `${HOUSE_NAME[t.house]}: the door will not budge.`, 'The house is too cold to wake. Light all six braziers first.');
    ws.bells[t.house] = true;
    tell(player, `${HOUSE_NAME[t.house]}: ${HOUSE_EVENT[t.house]}`, `BELL ${count(ws.bells)} OF 4.`);
  } else if (t.maus) {
    if (!ws.wick) return tell(player, 'The GREAT CANDLE stands cold, burnt down to the stub, with no wick left to light.', 'The Waxwright would know how to make one.');
    ask(player, 'maus', 'The wick is ready. The Waxwright whispers: the Great Candle burns brightest with souls in its wax. The ghosts you gathered drift close, waiting to see what you do.',
      'LET THE SOULS GO FREE', 'BURN THEM INTO THE WAX');
  } else if (t.wisp !== undefined) {
    if (!player.torch) return say(player, 'IT SLIPS THROUGH YOUR FINGERS. A LIT TORCH MIGHT HOLD IT');
    ws.caught[t.wisp] = true;
    say(player, `GLOOMWISP CAUGHT IN THE LANTERN (${Math.min(WISPS_WANTED, count(ws.caught))}/${WISPS_WANTED})`);
  }
}

function lightCandle(state, ws, player, k) {
  if (ws.done || !ws.wick) return;
  ws.done = true;
  ws.dim = {};
  (state.deeds ??= {}).hollow_souls = k === 0 ? 'helped' : 'hurt';
  if (k === 0) tell(player, 'You wave them off. They rise like sparks, laughing, and are gone. The wick catches anyway.', 'Light runs out across the moor. Every fire flares, and the ghosts that are left start to dance. Hollowhall is lit again.');
  else tell(player, 'The souls go into the wax with a thin, high sound. The GREAT CANDLE roars up, tall as the mausoleum.', 'Hollowhall is lit again: brighter than it has ever been. The ghosts do not dance.');
}

const round = v => Math.round(v * 10) / 10;

/** The ghosts close to somebody come alive: grinners chase, others snuff fires, and any of them can spook you. */
function ghosts(state, ws, out) {
  const m = land();
  for (let k = 0; k < m.ghosts.length; k++) {
    let g = ws.near[k];
    const [hx, hy] = g ? [g.x, g.y] : ghostHome(ws, k, state.tick);
    let p = null, pd = Infinity;
    for (const o of out) {
      const d = Math.hypot(o.x - hx, o.y - hy);
      if (d < pd) { p = o; pd = d; }
    }
    if (!g) {
      if (pd < 520) ws.near[k] = { x: round(hx), y: round(hy), vx: 0, vy: 0, fire: -1 };
      continue;
    }
    if (pd > 900) { delete ws.near[k]; continue; }
    const kind = m.ghosts[k][2], calm = calmAt(ws, g.x, g.y);
    if (!calm && kind === 1 && pd < 320 && pd > 1) {
      g.vx += (p.x - g.x) / pd * 0.06;
      g.vy += (p.y - 20 - g.y) / pd * 0.06;
    } else if (g.fire >= 0) {
      const f = m.fires[g.fire], fy = Y(ws, f[1]), d = Math.hypot(f[0] - g.x, fy - 20 - g.y);
      if (d < 24) {
        ws.dim[g.fire] = Math.max(0.08, round((fireStrength(ws, g.fire) - 0.02) * 10) / 10);
        if (ws.dim[g.fire] <= 0.1) g.fire = -1;
      } else {
        g.vx += (f[0] - g.x) / d * 0.03;
        g.vy += (fy - 20 - g.y) / d * 0.03;
      }
    } else {
      g.vx += Math.cos(state.tick * 0.007 + m.ghosts[k][3]) * 0.02;
      g.vy += Math.sin(state.tick * 0.009 + m.ghosts[k][3] * 2) * 0.02;
      if (!calm && nextRandom(state) < 1 / 900) {
        g.fire = m.fires.findIndex(f => Math.hypot(f[0] - g.x, Y(ws, f[1]) - g.y) < 500);
      }
    }
    const v = Math.hypot(g.vx, g.vy), top = kind === 1 ? 1.8 : 1;
    if (v > top) { g.vx *= top / v; g.vy *= top / v; }
    g.x = round(Math.max(100, Math.min(MW - 100, g.x + g.vx)));
    g.y = round(Math.max(100, Math.min(MH - 100, g.y + g.vy)));
    g.vx = Math.round(g.vx * 100) / 100;
    g.vy = Math.round(g.vy * 100) / 100;
    if (!calm && pd < 26 && !(p.spooked > 0) && !(p.hover?.on || p.untouched)) {
      p.spooked = 90;
      p.zapped = (p.zapped ?? 0) + 1;
      const x = p.x + (p.x - g.x) / Math.max(1, pd) * 70, y = p.y + (p.y - g.y) / Math.max(1, pd) * 70;
      if (!solid(ws, x, y)) Object.assign(p, { x, y });
      say(p, p.torch ? 'BOO! THE GHOST BLEW YOUR TORCH OUT. RELIGHT IT AT A FIRE' : 'BOO! YOU GOT SPOOKED');
      p.torch = false;
      g.vx *= -2;
      g.vy *= -2;
    }
  }
}

export const hollowhall = {
  name: 'Hollowhall',
  mapW: MW,
  mapH: MH,
  pad: PAD,
  create,
  solid,

  arrive(state, ws, player) {
    player.stick = player.torch = false;
    tell(player, 'HOLLOWHALL: purple sand, dead trees, and fires burning blue and violet as far as you can see. Something giggles in the dark. Several somethings.',
      'Close by, inside a ring of candles, a tall candle with a blue flame for a face is waving at you.');
  },

  walked(state, ws, player) {
    if (player.spooked > 0) player.spooked--;
    if (player.zapped === undefined) player.zapped = 0;
  },

  tick(state, ws, out) {
    if (out.length === 0) return;
    ghosts(state, ws, out);
    // snuffed fires burn back up, as the waxstags see to them
    if (state.tick % 50 === 0) {
      for (const k of Object.keys(ws.dim)) {
        ws.dim[k] = round((ws.dim[k] + 0.02) * 100) / 100;
        if (ws.dim[k] >= land().fires[k][2]) delete ws.dim[k];
      }
    }
    // the gloomwisps flee
    ws.wisps.forEach((w, k) => {
      if (ws.caught[k]) return;
      const p = out.find(o => Math.hypot(o.x - w.x, o.y - w.y) < 260);
      const d = p ? Math.hypot(p.x - w.x, p.y - w.y) : 0;
      if (p && d > 1) { w.x += (w.x - p.x) / d * 2.3; w.y += (w.y - p.y) / d * 2.3; }
      else { w.x += Math.cos(state.tick * 0.01 + k * 97) * 0.6; w.y += Math.sin(state.tick * 0.013 + k * 97) * 0.6; }
      w.x = round(Math.max(200, Math.min(MW - 200, w.x)));
      w.y = round(Math.max(200, Math.min(MH - 200, w.y)));
    });
    // digging: hold E over a restless grave
    for (const p of out) {
      if (!p.keys.e) continue;
      const t = inReach(ws, p)[0];
      if (t?.grave === undefined) continue;
      ws.dug[t.grave] = (ws.dug[t.grave] ?? 0) + 1;
      if (ws.dug[t.grave] >= DIG) {
        ws.freed++;
        say(p, `A SOUL RISES: "${SOUL_SAY[t.grave % SOUL_SAY.length]}" (${ws.freed} FREED)`);
      }
    }
  },

  command(state, ws, player, c) {
    if (c.type !== 'choose') return false;
    if (player.choice?.id !== 'maus') return true;
    player.choice = null;
    if (c.k === 0 || c.k === 1) lightCandle(state, ws, player, c.k);
    return true;
  },

  target(state, ws, player) {
    return inReach(ws, player)[0] ?? null;
  },

  use,

  objectives(ws) {
    const names = ['MEET THE WAXWRIGHT, CLOSE BY', `LIGHT THE 6 SPIRIT BRAZIERS (${count(ws.lit)}/6)`, `RING THE BELLS IN THE 4 HAUNTED HOUSES (${count(ws.bells)}/4)`,
      `CATCH GLOOMWISPS WITH A LIT TORCH (${Math.min(WISPS_WANTED, count(ws.caught))}/${WISPS_WANTED})`, `FREE SOULS FROM RESTLESS GRAVES (${Math.min(SOULS_WANTED, ws.freed)}/${SOULS_WANTED})`,
      'TAKE THEIR WAX TO THE WAXWRIGHT', 'LIGHT THE GREAT CANDLE IN THE MAUSOLEUM'];
    const did = [ws.lantern || count(ws.lit) > 0, count(ws.lit) >= 6, count(ws.bells) >= 4, count(ws.caught) >= WISPS_WANTED, ws.freed >= SOULS_WANTED, ws.wick, false];
    const rows = [];
    for (let k = 0; k < names.length; k++) { // what is finished, and the one thing to do next
      const ok = ws.done || did[k];
      rows.push([names[k], ok]);
      if (!ok) break;
    }
    return rows;
  },

  /** Where the next thing to do is, for the arrow: [x, y, name], or null. */
  next(ws, player) {
    if (ws.done) return null;
    const m = land();
    const closest = list => list.sort((a, b) => Math.hypot(a[0] - player.x, a[1] - player.y) - Math.hypot(b[0] - player.x, b[1] - player.y))[0];
    const wax = [WAX[0], Y(ws, WAX[1]), 'THE WAXWRIGHT'];
    if (!ws.lantern && count(ws.lit) === 0) return wax;
    if (count(ws.lit) < 6) {
      if (!player.torch && !player.stick) {
        const s = closest(m.sticks.flatMap(([x, y], k) => (ws.taken[k] ? [] : [[x, Y(ws, y), 'A STICK']])));
        if (s) return s;
      }
      if (!player.torch) return closest(m.fires.map(([x, y]) => [x, Y(ws, y), 'A GHOST-FIRE']));
      return closest(BRAZIER.flatMap(([x, y], k) => (ws.lit[k] ? [] : [[x, Y(ws, y), 'FIRE BOWL']])));
    }
    if (count(ws.bells) < 4) return closest(HOUSE.flatMap(([x, y], k) => (ws.bells[k] ? [] : [[x, Y(ws, y) + 20, HOUSE_NAME[k]]])));
    if (count(ws.caught) < WISPS_WANTED) return closest(ws.wisps.flatMap((w, k) => (ws.caught[k] ? [] : [[w.x, w.y, 'A GLOOMWISP']])));
    if (ws.freed < SOULS_WANTED) return closest(m.souls.flatMap(([x, y], k) => ((ws.dug[k] ?? 0) >= DIG ? [] : [[x, Y(ws, y), 'A RESTLESS GRAVE']])));
    if (!ws.wick) return wax;
    return [MAUS[0], Y(ws, MAUS[1]) + 30, 'THE MAUSOLEUM'];
  },

  music(ws, player) {
    if (ws.done) return 'hollowhall_lit';
    if (HOUSE.some(([x, y]) => Math.hypot(player.x - x, player.y - Y(ws, y)) < 650)) return 'hollowhall_manor';
    return player.torch ? 'hollowhall_torch' : 'hollowhall';
  },
};
