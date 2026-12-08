// DERMA AND LETHE, DEEPER (web only): a third village with eight people (a crafter, a mender, a tea-maker, a trader, a lost child,
// an old beast and two talkers), six dormant things to wake, a mender's quest for three lost parts, a tune to repeat on five
// instruments and the sealed place under it (a choice), a boss that bursts the ground where you stand, hidden jets in the
// ground, six more sights, a hidden chest and nine named regions. A wrapper round the planet and its folk. All state is in
// ws.deeper (made when first needed, so old saves get it too). No drawing, no input.

import { spot, hash } from './smallplanet.js';
import { ask } from './choice.js';
import { inVillage } from './villages.js';

const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const pt = ([x, y]) => ({ x, y });

export const NODE_TICKS = 100, PART_TICKS = 90, SLOT = 45, MOTHER_HP = 12, SLAM_T = 80, ARENA_R = 480, NEED_A = 6;
export const ROUNDS = [[1, 3, 0], [2, 0, 4, 1], [3, 1, 4, 0, 2]];
const PEOPLE = [
  { id: 'crafter', dx: -130, dy: -40, roam: 14 }, { id: 'finder', dx: 130, dy: -50, roam: 14 }, { id: 'healer', dx: -110, dy: 110, roam: 12 },
  { id: 'trader', dx: 150, dy: 110, roam: 12 }, { id: 'kid', dx: 10, dy: 30, roam: 70 }, { id: 'beast', dx: 420, dy: 280, roam: 0 },
  { id: 'talk1', dx: -40, dy: -170, roam: 40 }, { id: 'talk2', dx: 50, dy: 190, roam: 40 },
];
const HOUSES = [[-290, -190], [10, -260], [300, -170], [-300, 170], [310, 190]];

export const CFG = {
  Derma: {
    pad: { x: 12000, y: 9000 }, village: pt([7800, 1800]), vname: 'THE WHORL', sign: pt([11500, 9500]),
    nodes: [[3000, 7000], [12000, 1200], [21800, 2200], [2400, 16400], [21600, 9600], [17400, 16600]].map(pt), nodeName: 'DORMANT PORE', nodeVerb: 'OPEN',
    parts: [{ ...pt([6000, 12800]), name: 'A WASHER' }, { ...pt([14400, 17000]), name: 'A COUPLING' }, { ...pt([9400, 5400]), name: 'A GAUGE' }],
    site: pt([15600, 12000]), lair: pt([21400, 13600]), groveAt: pt([18600, 5400]), chest: pt([9400, 14800]),
    spots: [[4600, 3800], [15400, 3400], [19000, 8400], [10400, 16800], [4800, 15800], [22400, 12000]].map(pt),
    regions: ['THE SCALP', 'THE BROW', 'THE TEMPLE', 'THE FOREARM', 'THE BELLY', 'THE FLANK', 'THE KNEE', 'THE ANKLE', 'THE HEEL PAD'],
    names: { crafter: 'MA CALLUS', finder: 'PLUMBER SUTURE', healer: 'NURSE ALOE', trader: 'HAWKER FLAKE', kid: 'LITTLE POCK', beast: 'THE OLD MITE', talk1: 'GRANNY GOOSEBUMP', talk2: 'UNCLE DANDRUFF' },
    coin: 'SALT', a: 'HAIR STRAND', b: 'SCAB', craft: 'THICK SOLES', wares: 'SPRING BOOTS', tea: 'SALT TEA', teaAbout: 'two minutes of quick legs', grove: 'MILK TOOTH', lost: 'BEADS', loot: 'A GOLD TOOTH',
    mouth: 'PORE JET', mouthMsg: 'A PORE JET! (WATCH THE STEAM)', instrument: 'DRUM SKIN', ringer: 'THE GREAT DRUM', site_name: 'THE DRUM HOLLOW', hatchName: 'A SEALED POCKET',
    bossName: 'THE OLD BOIL', bossLoot: 'THE OLD BOIL SETTLES', swallow: 'BURST! YOU ARE FLUNG TO THE EDGE (IT MENDS A LITTLE)',
    talk1: ['Goosebumps mean the skin is listening. Stand still and hear what it says.', 'We do not say itch here. We say the skin is thinking out loud.', 'Count the jets before you cross: they breathe on a beat, and a beat can be learned.'],
    talk2: ['I washed my hair once. The whole village flooded. Never again.', 'The Boil was here before the Porelings. It is not angry. It is just very full.', 'Six pores sleep out in the skin. Wake them all and the Boil comes to see who did it.'],
    finderAsk: ['The old pipe under the village is cracked and the water runs the wrong way.', 'Three parts: a washer, a coupling, a gauge. They fell into the skin and got buried. Dig them out: hold E on the dimples.', 'Then six hair strands to bind the join, and the water runs true. I will pay you for it.'],
    finderRoute: 'The washer is south west, the coupling far south, the gauge north of here. Hold E on the dimples.',
    bellText: 'THE GREAT DRUM: A deep round skin, taut as a promise. Five smaller drums stand about it.',
    tuneText: 'Listen to the beat, and play it back: E on the drums in the same order. Three beats, each a note longer.',
    vaultAsk: 'A SEALED POCKET, warm and a little swollen. From inside, a very small voice: "Is it over? Has the itch stopped?"', vaultA: 'LET IT OUT', vaultB: 'KEEP WHAT IS INSIDE',
    vaultFree: ['You slit the seam. A tiny thing, no bigger than a thumb, slides out: a little skin-sprite, bright pink.', 'THE SPRITE: Thank you. I was so stuffy. I will tell the others the air is fine.'],
    vaultTake: ['You reach in and take a GOLD TOOTH. It is warm.', 'The pocket sags, very slowly, like a sigh.'],
    wake: 'THE OLD BOIL swells out of the skin, a great shining dome with one slow eye in it.', wakeRule: 'It does not hate you. It bursts the ground where you stand. Step OUT of the red ring. When its crown lies open, hit it (E).',
    sleep: 'A great swelling rises from the skin, taut and shining, breathing very slowly.', sleepRule: 'Six pores keep the Boil asleep when open. Wake them all, then come back.',
    kidAsk: ['I lost my beads! They are only hopping, not lost.', 'One east of the village, one south west, one at the pier. Find them with E.'], kidDone: 'All three! I knew they were only hopping.', kidAfter: 'They sleep in my pocket now.',
    toadAsk: 'THE OLD MITE is as big as a table and as old as the skin. Beside it lies a small bright SALT-STONE.', toadA: 'BRING IT 2 HAIR STRANDS', toadB: 'TAKE THE STONE',
    toadHelp: 'You hold out two hair strands. The Old Mite eats them one at a time, and watches you as it does.', toadHurt: 'The Old Mite does not move. It is simply further away than it was.',
    craftAsk: 'Four hair strands and two scabs: I can bind you THICK SOLES, and the skin lets go of your feet faster.', craftNo: 'I bind thick soles. Four hair strands from the hairy stretches, two scabs from the crusty ones. Bring them and the soles are free.',
    healerAsk: ['Milk teeth. They only grow near the grove, north east, small and white and glowing.', 'Five of them make a SALT TEA that sets your legs ringing. The first cup is free.'],
    sights: [['THE GOLDEN STITCH', 'A line of gold thread across the skin, as long as a street. Someone mended this with love.'], ['THE ORIGINAL MOLE', 'A single mole, the size of a hill. The Porelings say every other mole is a child of it.'], ['THE ECHO PORE', 'You shout. Eleven seconds later, something much deeper shouts back, differently.'], ['THE WARM BATH', 'A pool of body-warm water, perfectly clear, ringed with soft pink steps.'], ['THE EYELASH FOREST', 'Ten thousand lashes, taller than trees, all leaning toward the sun.'], ['THE LAST FRECKLE', 'One freckle, alone, shaped like an island. A single flag stands in it.']],
    soleMsg: 'THICK SOLES BOUND', warn: 'THE SKIN HEARS YOU: WALK LIGHTLY',
  },
  Lethe: {
    pad: { x: 12000, y: 9600 }, village: pt([19000, 1800]), vname: 'HALFWAY HOUSE', sign: pt([11500, 10300]),
    nodes: [[2800, 6000], [8000, 1000], [16400, 1200], [22000, 6600], [3200, 16600], [20800, 16400]].map(pt), nodeName: 'DARK WINDOW', nodeVerb: 'LIGHT',
    parts: [{ ...pt([4600, 10200]), name: 'A PENDULUM' }, { ...pt([20200, 10400]), name: 'A MAINSPRING' }, { ...pt([16000, 5800]), name: 'A CLOCK HAND' }],
    site: pt([7000, 11600]), lair: pt([19800, 14600]), groveAt: pt([6600, 5200]), chest: pt([16800, 11800]),
    spots: [[2600, 9200], [14200, 3600], [21800, 12200], [7600, 16800], [11400, 15600], [20600, 6200]].map(pt),
    regions: ['THE ATTIC', 'THE LANDING', 'THE NURSERY', 'THE COLD PANTRY', 'THE HALL', 'THE CONSERVATORY', 'THE CELLAR STAIRS', 'THE WINE CELLAR', 'THE BOILER ROOM'],
    names: { crafter: 'MRS SPOOL', finder: 'THE CLOCKMAKER', healer: 'SISTER TEA', trader: 'BUTTONS JUNIOR', kid: 'HUSH', beast: 'THE PALE HOUND', talk1: 'MISS OVERLOOK', talk2: 'MR AGAIN' },
    coin: 'MARBLES', a: 'WICK', b: 'CANDLE END', craft: 'FELT SLIPPERS', wares: 'LONG STRIDES', tea: 'WARM MILK', teaAbout: 'two minutes of quick, quiet legs', grove: 'FIREFLY', lost: 'BUTTONS', loot: 'A SILVER KEY',
    mouth: 'COLD DRAUGHT', mouthMsg: 'A COLD DRAUGHT! (WATCH THE CURTAINS)', instrument: 'MUSIC BOX KEY', ringer: 'THE GREAT COMB', site_name: 'THE MUSIC ROOM', hatchName: 'A LOCKED DRAWER',
    bossName: 'THE LAST GUEST', bossLoot: 'THE LAST GUEST GOES HOME', swallow: 'FORGOTTEN! YOU WAKE AT THE DOOR (THE GUEST REMEMBERS A LITTLE)',
    talk1: ['If you cannot remember where you put it, it was not put anywhere. It is on its way.', 'The Guest stays because nobody told them the party was over.', 'Draughts come from rooms that are not there any more. Watch the curtains lift.'],
    talk2: ['We had this talk before. I think I liked it.', 'Six windows are dark in the far rooms. Light them and the Guest will come down to see why.', 'I have written my name on my hand so often it is mostly ink.'],
    finderAsk: ['The long clock stopped. It is the only thing in the house that was ever sure of the time.', 'Three parts: a pendulum, a mainspring, a clock hand. They fell out of the house and got forgotten. Hold E where the floor is a little too still.', 'And six wicks to oil it. Then it will tick, and the house will be somewhere, at least.'],
    finderRoute: 'The pendulum is west, the mainspring east, the hand north. Hold E on the still patches.',
    bellText: 'THE GREAT COMB: A huge comb of brass tines. Five small keys stand about it, waiting to be played.',
    tuneText: 'Listen to the little song, and play it back: E on the keys in the same order. Three songs, each a note longer.',
    vaultAsk: 'A LOCKED DRAWER, and from inside a child\'s voice: "Has anyone come? I have been so good. I have been so quiet."', vaultA: 'OPEN THE DRAWER', vaultB: 'TAKE THE SILVER KEY AND GO',
    vaultFree: ['You open the drawer. Inside, a small ghost with a candle for a heart.', 'THE CHILD: I knew somebody would remember. I knew. I am going to go and play now. Thank you.'],
    vaultTake: ['You take a SILVER KEY from the drawer and shut it.', 'It knocks, three times. You do not turn around.'],
    wake: 'THE LAST GUEST stands up at the table: tall, kind, and far too late.', wakeRule: 'They mean no harm: they only forget where you are, and then so do you. Step OUT of the red ring. When the Guest sits down again to think, hit them (E).',
    sleep: 'A long table is laid for a party, and at its head a tall guest sits very still, hands folded.', sleepRule: 'Six windows keep the Guest sleepy when lit. Light them all, then come back.',
    kidAsk: ['I lost my buttons! They are only hiding, not lost.', 'One east of the house, one south west, one by the gate. Find them with E.'], kidDone: 'All three! They were only hiding.', kidAfter: 'I sewed them on. All of them. Even the wrong ones.',
    toadAsk: 'THE PALE HOUND lies as big as a table and as old as the house. Beside it is a small bright MARBLE, the colour of an eye.', toadA: 'BRING IT 2 WICKS', toadB: 'TAKE THE MARBLE',
    toadHelp: 'You hold out two wicks. The Pale Hound takes them gently, one at a time, and watches you as it does.', toadHurt: 'The Pale Hound does not move. It is simply further away than it was.',
    craftAsk: 'Four wicks and two candle ends: I can sew you FELT SLIPPERS, and the floors will let go of your feet faster.', craftNo: 'I sew felt slippers. Four wicks from the lit rooms, two candle ends from the dark ones. Bring them and the slippers are free.',
    healerAsk: ['Fireflies. They only live near the grove in the north west, small and green and kind.', 'Five of them make a WARM MILK that sets your legs humming. The first cup is free.'],
    sights: [['THE TEA THAT NEVER COOLS', 'A cup on a saucer on a stool in a field. It is warm. It has been warm for as long as anyone remembers.'], ['THE STAIRCASE TO THE SKY', 'Forty stairs, going up, and nothing at the top but a landing light, left on.'], ['THE GREAT WARDROBE', 'It opens on more wardrobe. You close it. Somebody inside says thank you.'], ['THE COAT ON THE HOOK', 'It is your size. There is a note in the pocket. You do not read it.'], ['THE ROCKING CHAIR', 'It rocks. Nobody is in it. It slows when you look and speeds when you do not.'], ['THE GARDEN GATE', 'A white gate with no fence. Walk round it, or through. You are not stopped.']],
    soleMsg: 'FELT SLIPPERS SEWN', warn: '',
  },
};

// ---- places ----
export const stand = name => CFG[name];
export const houses = name => HOUSES.map(([dx, dy]) => ({ x: CFG[name].village.x + dx, y: CFG[name].village.y + dy }));
export function residents(name, tick) {
  const C = CFG[name], V = C.village;
  return PEOPLE.map((p, n) => {
    const a = tick * 0.006 + n * 1.9;
    return { ...p, name: C.names[p.id], x: V.x + p.dx + Math.sin(a) * p.roam, y: V.y + p.dy + Math.sin(a * 0.63) * p.roam * 0.5, face: Math.cos(a) >= 0 ? 1 : -1, walking: p.roam > 20 };
  });
}
export const inDeepVillage = (name, x, y, more = 0) => dist({ x, y }, CFG[name].village) < 560 + more;
export const bells = name => { const s = CFG[name].site; return [-340, -170, 0, 170, 340].map((dx, i) => ({ x: s.x + dx, y: s.y + 60 + Math.abs(dx) * 0.18 - 20, i })); };
export const ringer = name => { const s = CFG[name].site; return { x: s.x, y: s.y - 120 }; };
export const hatch = name => { const s = CFG[name].site; return { x: s.x - 20, y: s.y + 330 }; };
export const glow = name => [[-190, 90], [-80, -120], [60, 150], [130, -60], [-30, 10], [210, 120], [190, -190]].map(([dx, dy]) => ({ x: CFG[name].groveAt.x + dx, y: CFG[name].groveAt.y + dy }));
export const lost = name => [[440, -250], [-470, 250], [60, 480]].map(([dx, dy]) => ({ x: CFG[name].village.x + dx, y: CFG[name].village.y + dy }));
export const region = (name, x, y) => Math.max(0, Math.min(2, Math.floor(x / 8000))) + 3 * Math.max(0, Math.min(2, Math.floor(y / 6000)));

// ---- state ----
const fresh = () => ({
  coins: 0, a: 0, b: 0, gone: {}, owned: {}, regions: {}, seen: {}, said: {},
  lit: [false, false, false, false, false, false], held: [0, 0, 0, 0, 0, 0],
  repair: 0, parts: [false, false, false], partHeld: [0, 0, 0],
  tea: 0, teaUntil: 0, teaOn: false, glowN: 0, kid: 0, lostFound: [false, false, false], beast: 0,
  tune: { s: 0, round: 0, pos: 0, play: 0, flash: -1, until: 0 }, vault: 0, girl: 0,
  boss: { s: 0, hp: MOTHER_HP, slams: [], stun: null, next: 0 }, chest: 0,
});
export const deeperOf = ws => (ws.deeper ??= fresh());
export const litCount = d => d.lit.filter(Boolean).length;

// ---- the jets: hidden mouths in the ground that open on a beat ----
const GCELL = 800, GPERIOD = 260, SNAP = 215, GULP_R = 66;
const caches = { Derma: new Map(), Lethe: new Map() };
const fixed = name => { const C = CFG[name]; return [...C.nodes, ...C.parts, C.site, C.lair, C.groveAt, C.chest, C.village, C.pad, ...C.spots]; };
const FIXED = {};
function gulperAt(name, i, j) {
  const cache = caches[name], key = `${i},${j}`;
  let g = cache.get(key);
  if (g !== undefined) return g;
  g = null;
  const s = spot(GCELL, 8610, 0.4, i, j);
  if (s) {
    const [x, y, h] = s, list = (FIXED[name] ??= fixed(name));
    if (list.every(p => Math.hypot(x - p.x, y - p.y) > (p === CFG[name].pad ? 800 : 480)) && !inVillage(name, x, y, 500) && x > 300 && y > 300 && x < 23700 && y < 17700) g = { x: Math.round(x), y: Math.round(y), off: Math.floor(h * GPERIOD), id: key };
  }
  cache.set(key, g);
  return g;
}
const rings = {};
const ringOf = name => (rings[name] ??= Array.from({ length: 6 }, (_, k) => ({ x: Math.round(CFG[name].chest.x + Math.cos(k * 1.0472 + 0.3) * 500), y: Math.round(CFG[name].chest.y + Math.sin(k * 1.0472 + 0.3) * 500), off: k * 43, id: `ring${k}` })));
export function gulpersIn(name, x0, y0, x1, y1) {
  const out = [], c = CFG[name].chest;
  for (let j = Math.floor(y0 / GCELL); j <= Math.floor(y1 / GCELL); j++) for (let i = Math.floor(x0 / GCELL); i <= Math.floor(x1 / GCELL); i++) { const g = gulperAt(name, i, j); if (g) out.push(g); }
  if (x1 > c.x - 700 && x0 < c.x + 700 && y1 > c.y - 700 && y0 < c.y + 700) out.push(...ringOf(name));
  return out;
}
export function nearGulper(name, x, y, r) {
  for (let j = Math.floor((y - r) / GCELL); j <= Math.floor((y + r) / GCELL); j++) for (let i = Math.floor((x - r) / GCELL); i <= Math.floor((x + r) / GCELL); i++) { const g = gulperAt(name, i, j); if (g && Math.hypot(g.x - x, g.y - y) < r) return true; }
  return ringOf(name).some(g => Math.hypot(g.x - x, g.y - y) < r);
}
export function gulperPhase(g, tick) {
  const p = (tick + g.off) % GPERIOD;
  return p >= SNAP && p < SNAP + 26 ? 2 : p >= SNAP - 50 && p < SNAP ? 1 : 0;
}

// ---- things lying about: material A and material B ----
export function loose(name, spec, d, x0, y0, x1, y1) {
  const out = [], free = (x, y) => !spec.solid(ws0, x, y, NOBODY) && !spec.solid(ws0, x, y - 24, NOBODY);
  const scan = (what, cell, seed, chance) => {
    for (let j = Math.floor(y0 / cell); j <= Math.floor(y1 / cell); j++) {
      for (let i = Math.floor(x0 / cell); i <= Math.floor(x1 / cell); i++) {
        const s = spot(cell, seed, chance, i, j);
        if (!s) continue;
        const [x, y, h] = s, key = `${what}:${i},${j}`;
        if (x < x0 || x > x1 || y < y0 || y > y1 || x < 150 || y < 150 || x > 23850 || y > 17850 || d.gone[key]) continue;
        if (dist({ x, y }, CFG[name].pad) < 500 || inVillage(name, x, y) || inDeepVillage(name, x, y, 100) || !free(x, y)) continue;
        out.push({ key, what, x, y, h });
      }
    }
  };
  scan('a', 560, 8620, 0.55);
  scan('b', 1100, 8630, 0.5);
  return out;
}
const NOBODY = { x: -9999, y: -9999 }, ws0 = { ground: {}, aged: {}, taken: {}, memory: [], candle: [] };

// ---- what E can reach ----
function reach(name, spec, state, ws, player) {
  const C = CFG[name], d = deeperOf(ws);
  let best = null;
  const add = (thing, r, what) => { const k = dist(player, thing); if (k <= r && (!best || k < best.d)) best = { ...what, d: k, x: thing.x, y: thing.y }; };
  for (const p of residents(name, state.tick)) add(p, p.id === 'beast' ? 90 : 66, { person: p });
  if (best) return best;
  add(C.sign, 66, { sign: true });
  C.nodes.forEach((w, i) => { if (!d.lit[i]) add(w, 110, { node: i }); });
  C.parts.forEach((p, i) => { if (d.repair === 1 && !d.parts[i]) add(p, 110, { part: i }); });
  const t = d.tune;
  if (t.s < 2) { add(ringer(name), 110, { ringer: true }); if (t.s === 1) bells(name).forEach(l => add(l, 80, { bell: l.i })); }
  if (t.s === 2 && d.vault === 0) add(hatch(name), 100, { hatch: true });
  const m = d.boss;
  if (m.s === 0) add(C.lair, 130, { wake: true });
  if (m.s === 1 && m.stun && m.stun.until > state.tick) add(m.stun, 150, { head: true });
  glow(name).forEach((g, i) => { if (!d.gone[`glow:${i}`]) add(g, 70, { glow: i }); });
  lost(name).forEach((f, i) => { if (d.kid === 1 && !d.lostFound[i]) add(f, 70, { lost: i }); });
  C.spots.forEach((s, i) => add(s, 150, { sight: i }));
  if (!d.chest) add(C.chest, 90, { chest: true });
  for (const l of loose(name, spec, d, player.x - 90, player.y - 90, player.x + 90, player.y + 90)) add(l, 70, { loose: l });
  return best;
}

const compass = (from, to) => {
  const dx = to.x - from.x, dy = to.y - from.y;
  return [Math.abs(dy) > Math.abs(dx) * 0.4 ? (dy < 0 ? 'NORTH' : 'SOUTH') : '', Math.abs(dx) > Math.abs(dy) * 0.4 ? (dx < 0 ? 'WEST' : 'EAST') : ''].filter(Boolean).join(' ');
};
export const ready = (name, ws) => { const d = deeperOf(ws); return litCount(d) === 6 && d.repair === 3 && d.tune.s === 2 && d.vault === 2 && d.boss.s === 2; };

function pay(d, player, n, why, C) { d.coins += n; say(player, `${why ? `${why}: ` : ''}+${n} ${C.coin} (${d.coins})`); }

function talk(name, state, ws, player, p) {
  const C = CFG[name], d = deeperOf(ws), who = line => `${p.name}: ${line}`, id = p.id;
  d.said[id] = (d.said[id] ?? 0) + 1;
  if (id === 'talk1' || id === 'talk2') { const lines = C[id]; return tell(player, who(lines[(d.said[id] - 1) % lines.length])); }
  if (id === 'crafter') {
    if (d.owned.craft) return tell(player, who('Good ones, those. I make them from the plain stuff everyone steps over.'));
    if (d.a >= 4 && d.b >= 2) return ask(player, 'deeper_craft', who(`${C.craftAsk} (you hold ${d.a} ${C.a}S, ${d.b} ${C.b}S)`), 'BIND THEM', 'NOT NOW');
    return tell(player, who(C.craftNo), who(`(you hold ${d.a} ${C.a}S, ${d.b} ${C.b}S)`));
  }
  if (id === 'finder') {
    if (d.repair === 0) { d.repair = 1; return tell(player, ...C.finderAsk.map(who)); }
    if (d.repair === 1) {
      const got = d.parts.filter(Boolean).length;
      if (got < 3) return tell(player, who(`${got} of 3 so far. ${C.finderRoute}`));
      if (d.a < NEED_A) return tell(player, who(`All three! Now ${NEED_A} ${C.a}S to bind the join. (you hold ${d.a})`));
      d.a -= NEED_A; d.repair = 3;
      pay(d, player, 30, 'PAID', C);
      return tell(player, who('It holds. It HOLDS. Thirty for the trouble, and my thanks.'), who('And a tip: the instruments at the hollow. Play them back in order and something under them opens.'));
    }
    return tell(player, who('It runs again. Whatever the hour, I am grateful.'));
  }
  if (id === 'healer') {
    if (d.tea === 0) { d.tea = 1; return tell(player, ...C.healerAsk.map(who)); }
    if (d.tea === 1) {
      if (d.glowN < 5) return tell(player, who(`${d.glowN} of 5. They glow, so you cannot miss them.`));
      d.glowN -= 5; d.tea = 2; pay(d, player, 10, 'PAID', C);
      return tell(player, who(`Wonderful. The first cup is yours, and after that ten ${C.coin}.`), who(`One cup is ${C.teaAbout}.`));
    }
    return ask(player, 'deeper_tea', who(`A cup of ${C.tea}? ${C.teaAbout}, ten ${C.coin}.`), 'DRINK IT', 'NOT NOW');
  }
  if (id === 'trader') {
    if (d.owned.strides) return tell(player, who('Sold out of everything you could want. I have a bucket. You want a bucket?'));
    return ask(player, 'deeper_buy', who(`${C.wares}, 30 ${C.coin}. You walk faster out here. (you have ${d.coins})`), 'BUY THEM', 'NOT NOW');
  }
  if (id === 'kid') {
    if (d.kid === 0) { d.kid = 1; return tell(player, ...C.kidAsk.map(who)); }
    if (d.kid === 1) {
      const n = d.lostFound.filter(Boolean).length;
      if (n < 3) return tell(player, who(`${n} of 3. They hide behind their own legs.`));
      d.kid = 2; pay(d, player, 15, 'PAID', C);
      return tell(player, who(C.kidDone));
    }
    return tell(player, who(C.kidAfter));
  }
  if (id === 'beast') {
    if (d.beast === 0) return ask(player, 'deeper_beast', C.toadAsk, C.toadA, C.toadB);
    return tell(player, `${p.name}: ... ... ...`, d.beast === 1 ? 'It blinks slowly. It is full, and it knows who did that.' : 'It looks away. You can feel it not looking.');
  }
}

function use(name, spec, state, ws, player, hit) {
  const C = CFG[name], d = deeperOf(ws);
  if (hit.person) return talk(name, state, ws, player, hit.person);
  if (hit.sign) return tell(player, `THE SIGNPOST: ${C.vname}, a third village, lies ${compass(C.sign, C.village)}.`, `The ${C.site_name.toLowerCase()} lies ${compass(C.sign, C.site)}. ${C.bossName} lies ${compass(C.sign, C.lair)}.`);
  if (hit.node !== undefined) return say(player, `HOLD E TO ${C.nodeVerb} THE ${C.nodeName}`);
  if (hit.part !== undefined) return say(player, 'HOLD E TO DIG IT OUT');
  if (hit.glow !== undefined) { d.gone[`glow:${hit.glow}`] = 1; d.glowN = (d.glowN ?? 0) + 1; return say(player, `A ${C.grove} (${d.glowN})`); }
  if (hit.lost !== undefined) { d.lostFound[hit.lost] = true; return say(player, `${C.lost} (${d.lostFound.filter(Boolean).length}/3)`); }
  if (hit.sight !== undefined) {
    const [nm, text] = C.sights[hit.sight], first = !d.seen[hit.sight];
    d.seen[hit.sight] = true;
    tell(player, `${nm}.`, text);
    if (first) pay(d, player, 8, 'A SIGHT', C);
    return;
  }
  if (hit.chest) { d.chest = 1; pay(d, player, 50, 'THE CHEST', C); return tell(player, `You open the chest. Inside: a handful of ${C.coin.toLowerCase()}, and a note.`, 'THE NOTE: "THEY ONLY SNAP WHEN THEY HAVE BEEN LEFT ALONE. SO THEY NEVER SNAP AT YOU."'); }
  if (hit.ringer) {
    const t = d.tune;
    if (t.s === 0) { t.s = 1; t.round = 0; t.pos = 0; t.play = state.tick; return tell(player, C.bellText, C.tuneText); }
    if (t.s === 1) { t.pos = 0; t.play = state.tick; return say(player, 'THE TUNE AGAIN'); }
  }
  if (hit.bell !== undefined) {
    const t = d.tune, len = ROUNDS[t.round].length;
    if (state.tick < t.play + len * SLOT + 30) return say(player, 'LISTEN FIRST');
    t.flash = hit.bell; t.until = state.tick + 22;
    if (ROUNDS[t.round][t.pos] === hit.bell) {
      t.pos++;
      if (t.pos >= len) {
        t.pos = 0; t.round++;
        if (t.round >= 3) { t.s = 2; return tell(player, 'The last note hangs in the air. Somewhere underneath, a heavy thing unlatches.', `${C.hatchName} stands open to the south.`); }
        t.play = state.tick + 40;
        return say(player, `THE ${['SECOND', 'THIRD'][t.round - 1]} TUNE`);
      }
      return say(player, 'RIGHT');
    }
    t.pos = 0; t.play = state.tick + 60;
    return say(player, 'WRONG NOTE: THE TUNE STARTS OVER');
  }
  if (hit.hatch) { d.vault = 1; return ask(player, 'deeper_vault', C.vaultAsk, C.vaultA, C.vaultB); }
  if (hit.wake) {
    const m = d.boss;
    if (litCount(d) < 6) return tell(player, C.sleep, `${C.sleepRule} ${litCount(d)} of 6 are done.`);
    Object.assign(m, { s: 1, hp: MOTHER_HP, slams: [], stun: null, next: state.tick + 120 });
    return tell(player, C.wake, C.wakeRule);
  }
  if (hit.head) {
    const m = d.boss;
    m.hp--; m.stun.until = state.tick + 4;
    if (m.hp <= 0) {
      Object.assign(m, { s: 2, slams: [], stun: null });
      pay(d, player, 60, C.bossLoot, C);
      return tell(player, `${C.bossName}: ... enough. I am old, and you are very quick.`, 'It settles, and the ground is only ground, and the whole planet breathes out.');
    }
    return say(player, `A HIT (${MOTHER_HP - m.hp}/${MOTHER_HP})`);
  }
  const l = hit.loose;
  d.gone[l.key] = 1;
  if (l.what === 'a') { d.a++; return say(player, `${C.a} (${d.a})`); }
  d.b++; say(player, `${C.b} (${d.b})`);
}

function choose(name, state, ws, player, k) {
  const id = player.choice?.id;
  if (!id?.startsWith('deeper_')) return false;
  const C = CFG[name], d = deeperOf(ws);
  player.choice = null;
  if (id === 'deeper_craft') { if (k === 0 && d.a >= 4 && d.b >= 2 && !d.owned.craft) { d.a -= 4; d.b -= 2; d.owned.craft = true; say(player, C.soleMsg); } return true; }
  if (id === 'deeper_tea') {
    if (k === 0) { if (d.coins < 10) say(player, `NOT ENOUGH: ${C.tea} IS 10 ${C.coin}`); else { d.coins -= 10; d.teaUntil = state.tick + 6000; say(player, `${C.tea}: QUICK LEGS (TWO MINUTES)`); } }
    return true;
  }
  if (id === 'deeper_buy') {
    if (k === 0 && !d.owned.strides) { if (d.coins < 30) say(player, `NOT ENOUGH: ${C.wares} IS 30 ${C.coin}`); else { d.coins -= 30; d.owned.strides = true; say(player, `${C.wares} BOUGHT`); } }
    return true;
  }
  if (id === 'deeper_vault') {
    d.vault = 2; d.girl = k === 0 ? 1 : 2;
    if (k === 0) { say(player, 'IT IS FREE'); tell(player, ...C.vaultFree); } else { pay(d, player, 40, C.loot, C); tell(player, ...C.vaultTake); }
    return true;
  }
  if (id === 'deeper_beast') {
    if (k === 0) {
      if (d.a < 2) { say(player, `IT WANTS 2 ${C.a}S`); return true; }
      d.a -= 2; d.beast = 1; pay(d, player, 12, 'ITS GIFT', C); tell(player, C.toadHelp, 'It pushes a small bright thing to your boots, and does not ask for it back.');
    } else { d.beast = 2; pay(d, player, 25, 'YOU TAKE IT', C); tell(player, C.toadHurt); }
    return true;
  }
  return true;
}

// ---- the boss: bursts the ground where you stand ----
export const slamPlan = m => {
  const phase = 1 + Math.floor((MOTHER_HP - m.hp) / 3);
  return { phase, gap: 190 - phase * 24, count: phase === 1 ? 1 : phase === 4 ? 3 : 2, tel: SLAM_T - (phase - 1) * 6 };
};
function boss(name, state, ws, d, out) {
  const m = d.boss, C = CFG[name], tick = state.tick;
  if (m.s !== 1) return;
  const here = out.filter(p => dist(p, C.lair) < ARENA_R + 200);
  if (!here.length) { Object.assign(m, { s: 0, hp: MOTHER_HP, slams: [], stun: null }); return; }
  const plan = slamPlan(m);
  for (const s of m.slams) {
    if (tick < s.at + s.tel) continue;
    s.done = true;
    for (const p of here) {
      if (dist(p, s) < 100) {
        Object.assign(p, { x: C.lair.x - ARENA_R + 60, y: C.lair.y, frozen: 15 });
        m.hp = Math.min(MOTHER_HP - 3 * (plan.phase - 1), m.hp + 1);
        say(p, C.swallow);
      }
    }
    if (s.first && !m.stun) m.stun = { x: s.x, y: s.y, until: tick + 110 };
  }
  m.slams = m.slams.filter(s => !s.done);
  if (m.stun && m.stun.until <= tick) m.stun = null;
  if (tick >= m.next && !m.stun && !m.slams.length) {
    m.next = tick + plan.gap;
    for (let n = 0; n < plan.count; n++) {
      const target = here[(tick + n) % here.length];
      const dx = n === 0 ? 0 : (hash(tick, n, 8800) - 0.5) * 360, dy = n === 0 ? 0 : (hash(tick, n, 8801) - 0.5) * 360;
      const x = Math.max(C.lair.x - ARENA_R + 80, Math.min(C.lair.x + ARENA_R - 80, target.x + dx)), y = Math.max(C.lair.y - ARENA_R + 80, Math.min(C.lair.y + ARENA_R - 80, target.y + dy));
      m.slams.push({ x: Math.round(x), y: Math.round(y), at: tick, tel: plan.tel, first: n === 0 });
    }
  }
}

export const DEEP = { Derma: true, Lethe: true };

export function withDeeper(name, spec) {
  const C = CFG[name];
  const knock = player => (player.untouched || player.hover?.on || player.fling || player.skin?.down);
  return {
    ...spec,
    create: state => ({ ...spec.create(state), deeper: fresh() }),
    arrive(state, ws, player) {
      spec.arrive(state, ws, player);
      deeperOf(ws);
      tell(player, ...(player.talk?.lines ?? []), `A signpost points to ${C.vname}, a third village. Six ${C.nodeName.toLowerCase()}s lie dormant across the land.`);
    },
    solid(ws, x, y, player) {
      if (spec.solid(ws, x, y, player)) return true;
      if (Math.abs(x - C.village.x) > 520 || Math.abs(y - C.village.y) > 520) return false;
      const inside = (a, b, h) => Math.abs(a - h.x) < 100 && b > h.y - 70 && b < h.y + 8;
      return houses(name).some(h => inside(x, y, h) && !(player && inside(player.x, player.y, h)));
    },
    walked(state, ws, player) {
      spec.walked?.(state, ws, player);
      const d = deeperOf(ws);
      const r = region(name, player.x, player.y);
      if (player.deeperRegion !== r) {
        player.deeperRegion = r;
        if (!d.regions[r]) { d.regions[r] = 1; say(player, C.regions[r]); }
      }
      if (knock(player) || d.teaUntil > state.tick) return;
      for (const g of gulpersIn(name, player.x - 90, player.y - 90, player.x + 90, player.y + 90)) {
        if (gulperPhase(g, state.tick) !== 2 || (state.tick + g.off) % GPERIOD > SNAP + 8) continue;
        const k = dist(player, g);
        if (k > GULP_R) continue;
        const o = k > 1 ? [(player.x - g.x) / k, (player.y - g.y) / k] : [0, 1];
        const x = player.x + o[0] * 130, y = player.y + o[1] * 130;
        if (!spec.solid(ws, x, y, player)) Object.assign(player, { x, y });
        say(player, C.mouthMsg);
        break;
      }
    },
    tick(state, ws, out) {
      spec.tick?.(state, ws, out);
      const d = deeperOf(ws);
      d.teaOn = d.teaUntil > state.tick;
      C.nodes.forEach((w, i) => {
        if (d.lit[i]) return;
        const puller = out.find(p => p.keys.e && dist(p, w) <= 110);
        if (!puller) { d.held[i] = 0; return; }
        if (++d.held[i] < NODE_TICKS) return;
        d.held[i] = 0; d.lit[i] = true;
        say(puller, `A ${C.nodeName} ${C.nodeVerb === 'OPEN' ? 'OPENS' : 'LIGHTS'} (${litCount(d)}/6)`);
        if (litCount(d) === 6) tell(puller, `The sixth ${C.nodeName.toLowerCase()} wakes, and something shifts, far away.`, `${C.bossName} has noticed.`);
      });
      C.parts.forEach((p, i) => {
        if (d.parts[i] || d.repair !== 1) { d.partHeld[i] = 0; return; }
        const puller = out.find(q => q.keys.e && dist(q, p) <= 110);
        if (!puller) { d.partHeld[i] = 0; return; }
        if (++d.partHeld[i] < PART_TICKS) return;
        d.partHeld[i] = 0; d.parts[i] = true;
        say(puller, `${p.name}, DUG OUT (${d.parts.filter(Boolean).length}/3)`);
      });
      const t = d.tune;
      if (t.s === 1) {
        const len = ROUNDS[t.round].length, at = state.tick - t.play, slot = at >= 0 ? Math.floor(at / SLOT) : -1;
        t.flash = state.tick < t.until ? t.flash : slot >= 0 && slot < len && at % SLOT < 30 ? ROUNDS[t.round][slot] : -1;
      } else t.flash = -1;
      boss(name, state, ws, d, out);
    },
    target(state, ws, player) {
      if (player.fling) return null;
      return spec.target(state, ws, player) ?? reach(name, spec, state, ws, player);
    },
    use(state, ws, player) {
      const t = spec.target(state, ws, player);
      if (t) return spec.use(state, ws, player);
      const hit = reach(name, spec, state, ws, player);
      return hit ? use(name, spec, state, ws, player, hit) : spec.use(state, ws, player);
    },
    command(state, ws, player, c) {
      if (c.type === 'choose' && choose(name, state, ws, player, c.k)) return true;
      return spec.command?.(state, ws, player, c) ?? false;
    },
    speed: (ws, player) => (spec.speed?.(ws, player) ?? 1) * (ws.deeper?.owned?.strides ? 1.1 : 1) * (ws.deeper?.owned?.craft ? 1.08 : 1) * (ws.deeper?.teaOn ? 1.25 : 1),
    objectives(ws, viewer, clock) {
      const d = deeperOf(ws), base = spec.objectives(ws, viewer, clock);
      const lit = litCount(d), p = d.parts.filter(Boolean).length, t = d.tune, seen = Object.keys(d.seen).length, regs = Object.keys(d.regions).length;
      const fix = d.repair === 3 ? 'THE MENDING: DONE' : d.repair === 0 ? `MEET ${C.names.finder} IN ${C.vname}` : p < 3 ? `DIG OUT THE 3 LOST PARTS (${p}/3)` : `BRING ${C.names.finder} ${NEED_A} ${C.a}S (${d.a}/${NEED_A})`;
      const tune = t.s === 2 ? `${C.ringer}: PLAYED` : t.s === 0 ? `PLAY ${C.ringer} (${C.site_name})` : `PLAY BACK THE TUNES (${t.round}/3)`;
      const vault = d.vault === 2 ? `${C.hatchName}: OPENED` : t.s < 2 ? `OPEN ${C.hatchName} UNDER THE ${C.instrument}S` : `OPEN ${C.hatchName}`;
      const m = d.boss, mom = m.s === 2 ? `${C.bossName}: SETTLED` : lit < 6 ? `WAKE ${C.bossName} (AFTER ALL SIX)` : m.s === 1 ? `${C.bossName} (${MOTHER_HP - m.hp}/${MOTHER_HP} HITS)` : `FACE ${C.bossName}`;
      const required = [[lit === 6 ? `THE SIX ${C.nodeName}S: DONE` : `${C.nodeVerb} THE 6 ${C.nodeName}S (HOLD E) (${lit}/6)`, lit === 6], [fix, d.repair === 3], [tune, t.s === 2], [vault, d.vault === 2], [mom, m.s === 2]];
      const optional = [
        [`${C.vname}: SIGHTS (${seen}/6)  ${d.coins} ${C.coin}`, seen === 6, true],
        [`REGIONS WALKED (${regs}/9)`, regs === 9, true],
        [d.beast ? `${C.names.beast}: ${d.beast === 1 ? 'FED' : 'ROBBED'}` : `MEET ${C.names.beast} (${C.vname})`, d.beast > 0, true],
        [`${C.tea} FOR ${C.names.healer} (${Math.min(5, d.glowN ?? 0)}/5 ${C.grove}S)`, d.tea >= 2, true],
        [d.kid === 2 ? `${C.names.kid}'S ${C.lost}: FOUND` : `HELP ${C.names.kid} FIND ${C.lost}`, d.kid === 2, true],
        [C.craft, !!d.owned.craft, true],
        ['THE HIDDEN CHEST', !!d.chest, true],
      ];
      const baseRequired = base.filter(r => !r[2]), baseOptional = base.filter(r => r[2]);
      return [...baseRequired, ...required, ...baseOptional, ...optional];
    },
  };
}
