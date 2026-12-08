import { withQuest, make as T, npc, cache, read, rite, relicSet } from './questkit.js';
import * as Y from './ysmere.js';

// TEMPUS, the second round: THE LONG AFTERNOON. Eight new lands round the time world, six chains of errands for the
// people who live between the clocks, sixteen kept moments and five trials. Ysmere and its sand are left alone.

export const REGIONS = [
  { name: 'THE HOURWELL FLATS', box: [6500, 3200, 9800, 6200], stops: [[8000, 4500]] },
  { name: 'THE PENDULUM GROVE', box: [8500, 400, 13500, 3200], stops: [[11000, 1800]] },
  { name: 'THE SPRING MARSH', box: [800, 8800, 5800, 13200], stops: [[3400, 10800]] },
  { name: 'THE CRATER OF MINUTES', box: [400, 600, 5800, 6200], stops: [[3000, 3000]] },
  { name: 'THE GNOMON DUNES', box: [13500, 400, 19500, 4800], stops: [[16000, 2500]] },
  { name: 'THE SANDGLASS REACH', box: [18600, 3500, 19800, 11000], stops: [[19200, 7500]] },
  { name: 'THE SLACK TIDES', box: [7000, 9800, 12800, 13500], stops: [[10000, 11500]] },
  { name: 'THE LONG AFTERNOON', box: [13500, 10800, 19500, 13500], stops: [[16500, 12200]] },
];

export const ITEMS = {
  spring: 'MAINSPRING', tick: 'TICK SHARD', half: 'GLASS HALF', grain: 'SANDWRIGHT GRAIN', letter: 'UNSENT LETTER', stamp: 'COURIER STAMP',
  gear: 'LOOSE GEAR', cog: 'ESCAPEMENT COG', hour: 'LOST HOUR', minute: 'FOUND MINUTE', midseal: 'MIDNIGHT SEAL', moment: 'KEPT MOMENT',
};

export const CHAINS = [
  { id: 'wind', name: 'THE WINDERS' },
  { id: 'hours', name: 'THE HOUR STAIRS' },
  { id: 'glass', name: "THE SANDWRIGHT'S GLASS" },
  { id: 'post', name: 'THE LATE COURIER' },
  { id: 'gear', name: "THE CLOCKMAKER'S ENGINE" },
  { id: 'lost', name: 'THE LOST HOURS' },
  { id: 'moment', name: 'KEPT MOMENTS', relics: true },
  { id: 'trial', name: 'THE FIVE TRIALS' },
];

const LINES = [
  'A moment, kept in a jar: someone laughing at a joke that nobody now remembers.',
  'A moment: a door opening onto a room that is no longer there. The light is still on.',
  'A moment, warm as bread. Whoever kept it was very afraid of losing it.',
  'A moment: footsteps, three of them, coming up a stair. They never arrive.',
  'A moment of rain, the first of a year. It is still falling inside the glass.',
  'A moment held back from a long goodbye. It is only the last second of it.',
  'A moment, labelled TUESDAY. Nothing happens in it, and that was the whole point.',
  'A moment of someone humming, and the clock they hummed it to is stopped at the same note.',
];

export const THINGS = [
  // ---- the Winders: three springs, three great clocks ----
  npc('nim', 'wind', 8900, 6300, 'CLOCKWRIGHT NIM', [
    'A tall figure with a clock for a face is oiling the hinge of a door that opens on nothing.',
    '"The great clocks out here ran down long before I did. Three of them can still be wound. They need mainsprings: one in the Crater, one in the Grove, one out in the Dunes. Find them, then give each clock its turn. Hold your hand to the key until it bites."',
  ], { look: 'clockwright', hint: 'TALK TO CLOCKWRIGHT NIM BY THE ROCKET', again: ['"Three springs, three keys. I will be here, oiling."'] }),
  cache('sp1', 'wind', 3500, 3200, 'A MAINSPRING', ['A coil of blue steel sits on a plinth of rock, still faintly tense. It hums when you hold it.'], { after: ['nim'], gives: { spring: 1 }, look: 'spring', hint: 'FIND THE FIRST MAINSPRING IN THE CRATER OF MINUTES' }),
  cache('sp2', 'wind', 11000, 1500, 'A MAINSPRING', ['A mainspring hung in the branches of a dead tree like a nest. It is warm. Something has been sleeping in it.'], { after: ['nim'], gives: { spring: 1 }, look: 'spring', hint: 'FIND THE SECOND MAINSPRING IN THE PENDULUM GROVE' }),
  cache('sp3', 'wind', 16200, 2300, 'A MAINSPRING', ['A mainspring half-buried in the dune. Every time the wind shifts the sand, it ticks once.'], { after: ['nim'], gives: { spring: 1 }, look: 'spring', hint: 'FIND THE THIRD MAINSPRING IN THE GNOMON DUNES' }),
  rite('wd1', 'wind', 7800, 4600, 'THE FIRST GREAT CLOCK', ['The key turns, and turns, and turns. Somewhere under the stone a long-stopped pendulum remembers its first swing.'], { after: ['sp1'], need: { spring: 1 }, hold: 160, look: 'clock', hint: 'WIND THE FIRST GREAT CLOCK ON THE HOURWELL FLATS (HOLD E)', msg: 'THE FIRST CLOCK TICKS' }),
  rite('wd2', 'wind', 12000, 2600, 'THE SECOND GREAT CLOCK', ['A second tick, out of step with the first. Then a third, and they settle against each other like two people finding a pace.'], { after: ['sp2', 'wd1'], need: { spring: 1 }, hold: 160, look: 'clock', hint: 'WIND THE SECOND GREAT CLOCK IN THE PENDULUM GROVE (HOLD E)', msg: 'THE SECOND CLOCK TICKS' }),
  rite('wd3', 'wind', 9500, 11800, 'THE THIRD GREAT CLOCK', ['The third clock strikes, one long note, and every clock you can see strikes back, once, as if to say: present.'], { after: ['sp3', 'wd2'], need: { spring: 1 }, hold: 160, look: 'clock', hint: 'WIND THE THIRD GREAT CLOCK ON THE SLACK TIDES (HOLD E)', msg: 'THE THIRD CLOCK TICKS' }),
  npc('nim2', 'wind', 8900, 6700, 'CLOCKWRIGHT NIM', [
    'Nim has stopped oiling. He is listening, his dial face turned slightly up. Far away, three clocks keep a very faint time.',
    '"I had forgotten that sound. Take this, a shard of the first tick. It will not run anything, but it remembers being the first. The Late Afternoon answers to it."',
  ], { after: ['wd3'], gives: { tick: 1 }, look: 'clockwright', hint: 'GO BACK TO CLOCKWRIGHT NIM', again: ['"Tick. Tick. Do you hear? I will never tire of it."'] }),

  // ---- the Hour Stairs: three tablets, four pillars, one order ----
  read('ht1', 'hours', 2400, 10200, 'A TABLET OF DAWN', ['Cut into the stone, in neat square letters: DAWN COMES BEFORE NOON.', 'Under it, in a hurried hand: "(IT ALWAYS DID, ONCE.)"'], { look: 'tablet', hint: 'READ THE TABLET IN THE SPRING MARSH' }),
  read('ht2', 'hours', 11500, 12000, 'A TABLET OF NOON', ['Cut into the stone: NOON COMES BEFORE DUSK.', 'Someone has drawn a sun directly above it and then, deliberately, scratched it out.'], { look: 'tablet', hint: 'READ THE TABLET ON THE SLACK TIDES' }),
  read('ht3', 'hours', 18800, 12600, 'A TABLET OF MIDNIGHT', ['Cut into the stone: DUSK COMES BEFORE MIDNIGHT, AND MIDNIGHT COMES LAST.', 'So the four are: DAWN, NOON, DUSK, MIDNIGHT, in that order.'], { look: 'tablet', hint: 'READ THE TABLET ON THE LONG AFTERNOON' }),
  T('pk1', 'pillar', 'hours', 11200, 2200, 'THE DAWN PILLAR', ['The dawn pillar lights, a clean white.'], { group: 'hour', seq: 0, rune: 0, after: ['ht1', 'ht2', 'ht3'], hint: 'LIGHT THE FOUR PILLARS IN THE PENDULUM GROVE, IN THE ORDER THE TABLETS GIVE', solved: 'ALL FOUR BURN. A DRAWER IN THE PLINTH SLIDES OPEN.' }),
  T('pk2', 'pillar', 'hours', 12000, 2200, 'THE NOON PILLAR', ['The noon pillar lights, a hard gold.'], { group: 'hour', seq: 1, rune: 1, after: ['ht1', 'ht2', 'ht3'], solved: 'ALL FOUR BURN. A DRAWER IN THE PLINTH SLIDES OPEN.' }),
  T('pk3', 'pillar', 'hours', 11200, 3000, 'THE DUSK PILLAR', ['The dusk pillar lights, a soft violet.'], { group: 'hour', seq: 2, rune: 2, after: ['ht1', 'ht2', 'ht3'], solved: 'ALL FOUR BURN. A DRAWER IN THE PLINTH SLIDES OPEN.' }),
  T('pk4', 'pillar', 'hours', 12000, 3000, 'THE MIDNIGHT PILLAR', ['The midnight pillar lights, a deep night blue.'], { group: 'hour', seq: 3, rune: 3, after: ['ht1', 'ht2', 'ht3'], solved: 'ALL FOUR BURN. A DRAWER IN THE PLINTH SLIDES OPEN.' }),
  cache('midseal', 'hours', 11600, 2600, 'THE PLINTH DRAWER', ['In the drawer, on a bed of black felt: THE MIDNIGHT SEAL, a disc of dark glass with a single hand, pointing at no hour.'], { after: ['pk1', 'pk2', 'pk3', 'pk4'], gives: { midseal: 1 }, look: 'altar', hint: 'OPEN THE PLINTH DRAWER' }),

  // ---- the Sandwright's glass ----
  npc('oda', 'glass', 16400, 2800, 'ODA OF THE DUNES', [
    'A wide-hatted figure sits among broken glass, sorting it by colour into little heaps with great tenderness.',
    '"A great sandglass stood on this dune, and the dune is what is left of it. I can blow it again, but it needs three halves, and a fire. Look in the Dunes, on the Reach, on the Afternoon. Bring them to the old stand."',
  ], { look: 'sitter', hint: 'TALK TO ODA OF THE DUNES', again: ['"Three halves. They are shaped like a cupped hand."'] }),
  cache('gh1', 'glass', 13900, 1500, 'A GLASS HALF', ['A half of an hourglass, whole and clear. Inside it a last thread of sand is falling upward.'], { after: ['oda'], gives: { half: 1 }, look: 'hourglass', hint: 'FIND THE FIRST GLASS HALF IN THE GNOMON DUNES' }),
  cache('gh2', 'glass', 19300, 5200, 'A GLASS HALF', ['A glass half, buried to its rim. The sand inside is a different colour from any sand outside.'], { after: ['oda'], gives: { half: 1 }, look: 'hourglass', hint: 'FIND THE SECOND GLASS HALF ON THE SANDGLASS REACH' }),
  cache('gh3', 'glass', 19100, 11000, 'A GLASS HALF', ['A glass half in the lee of a rock, full of sunset.'], { after: ['oda'], gives: { half: 1 }, look: 'hourglass', hint: 'FIND THE THIRD GLASS HALF ON THE REACH' }),
  rite('blow', 'glass', 17800, 3000, 'THE OLD STAND', ['The halves meet with a click like a latch. Sand begins, slowly, to fall through the neck, and the whole dune seems to take a breath.'], { after: ['gh1', 'gh2', 'gh3'], need: { half: 3 }, hold: 240, look: 'hourglass', hint: 'SET THE GLASS ON THE OLD STAND (HOLD E)', msg: 'THE GLASS IS TURNED' }),
  cache('dust', 'glass', 17900, 3400, 'THE GLASS HEARTH', ['At the foot of the stand, in the ash: four grains of a sand that falls slower than it should. ODA smiles when she sees them.'], { after: ['blow'], gives: { grain: 4 }, look: 'chest', hint: 'SEARCH THE GLASS HEARTH' }),

  // ---- the late courier ----
  npc('cour', 'post', 3700, 9800, 'THE LATE COURIER', [
    'A thin figure in a cap, a satchel strapped to their chest, is running on the spot at the edge of the marsh.',
    '"I am late. I have been late a very long time. Three letters never went out. Find them, and take each to someone who lives out here: the Flats, the Grove, the Afternoon. I would go myself, but I have not stopped running since."',
  ], { look: 'runner', hint: 'TALK TO THE LATE COURIER IN THE SPRING MARSH', again: ['"Late! Late! Three letters!"'] }),
  cache('lt1', 'post', 1500, 12300, 'AN UNSENT LETTER', ['A letter, sealed with blue wax, stamped PLEASE FORGIVE THE DELAY. It is addressed to nobody you can read.'], { after: ['cour'], gives: { letter: 1 }, look: 'letter', hint: 'FIND THE FIRST LETTER IN THE SPRING MARSH' }),
  cache('lt2', 'post', 5000, 4800, 'AN UNSENT LETTER', ['A letter blown into a crater by a wind long since stopped. The wax is still soft.'], { after: ['cour'], gives: { letter: 1 }, look: 'letter', hint: 'FIND THE SECOND LETTER IN THE CRATER OF MINUTES' }),
  cache('lt3', 'post', 9500, 12800, 'AN UNSENT LETTER', ['A letter in a bottle in a puddle that has no reason to be there. Dry inside.'], { after: ['cour'], gives: { letter: 1 }, look: 'letter', hint: 'FIND THE THIRD LETTER ON THE SLACK TIDES' }),
  npc('rcA', 'post', 8300, 3400, 'A WAITING WATCHER', ['A figure sits on the Flats beside an empty chair, facing the road.', '"A letter? For me?" It is read twice, folded small, and put away. "Thirty years. Tell them I forgive them. Tell them I never stopped watching the road."'], { after: ['lt1', 'lt2', 'lt3'], need: { letter: 1 }, look: 'sitter', hint: 'DELIVER A LETTER TO THE WATCHER ON THE HOURWELL FLATS' }),
  npc('rcB', 'post', 12500, 1200, 'A TALL GARDENER', ['A gardener tends a bed of nothing in the Grove, watering it carefully.', '"Oh! Oh, it is from her." A long breath. "She says she will be here before the frost. She has been saying so for ever. I will keep watering."'], { after: ['lt1', 'lt2', 'lt3'], need: { letter: 1 }, look: 'clockwright', hint: 'DELIVER A LETTER TO THE GARDENER IN THE PENDULUM GROVE' }),
  npc('rcC', 'post', 16800, 12300, 'A LAST WANDERER', ['A wanderer in a long coat sits on the dune with their back to the sun.', '"For me? Nobody writes to me." They hold it a long time without opening it. "Perhaps I will keep it closed. Perhaps that is what makes it a good one."'], { after: ['lt1', 'lt2', 'lt3'], need: { letter: 1 }, look: 'mourner', hint: 'DELIVER A LETTER TO THE WANDERER ON THE LONG AFTERNOON' }),
  npc('cour2', 'post', 3700, 10200, 'THE LATE COURIER', [
    'The Courier has stopped running. They stand quite still, breathing hard, looking pleased and slightly lost.',
    '"All three. All three! I think I am no longer late." They press a small square of paper into your hand. "My stamp. It says: DELIVERED. It is the only thing I have never used."',
  ], { after: ['rcA', 'rcB', 'rcC'], gives: { stamp: 1 }, look: 'runner', hint: 'GO BACK TO THE LATE COURIER', again: ['"On time. On time. How strange it is."'] }),

  // ---- the clockmaker's engine ----
  npc('maker', 'gear', 6900, 12000, 'THE STOPPED CLOCKMAKER', [
    'A figure stands rigid at a bench among wheels and levers, a screwdriver raised, as if somebody had paused them.',
    '"I was in the middle of the last piece. Five gears, scattered when the afternoon slipped. Bring them back and I will build the engine that keeps the whole place in step."',
  ], { look: 'clockwright', hint: 'TALK TO THE STOPPED CLOCKMAKER ON THE SLACK TIDES', again: ['"Five gears. They are all different sizes. That is the point."'] }),
  cache('g1', 'gear', 1200, 5200, 'A LOOSE GEAR', ['A big brass gear lying in the dust of the Crater, its teeth worn smooth on one side.'], { after: ['maker'], gives: { gear: 1 }, look: 'gear', hint: 'FIND A GEAR IN THE CRATER OF MINUTES' }),
  cache('g2', 'gear', 6000, 2200, 'A LOOSE GEAR', ['A small gear inside a hollow stump, polished by a bird that has long since gone.'], { after: ['maker'], gives: { gear: 1 }, look: 'gear', hint: 'FIND A GEAR NORTH OF THE HOURWELL' }),
  cache('g3', 'gear', 13800, 12800, 'A LOOSE GEAR', ['A gear the size of a plate, jammed in a crack in the ground and turning, very slowly, on its own.'], { after: ['maker'], gives: { gear: 1 }, look: 'gear', hint: 'FIND A GEAR ON THE LONG AFTERNOON' }),
  cache('g4', 'gear', 18900, 2500, 'A LOOSE GEAR', ['A gear sticking out of a dune like a sun going down.'], { after: ['maker'], gives: { gear: 1 }, look: 'gear', hint: 'FIND A GEAR IN THE GNOMON DUNES' }),
  cache('g5', 'gear', 4300, 12800, 'A LOOSE GEAR', ['A gear sunk in the marsh mud up to its hub. It comes out with a sound like a kiss.'], { after: ['maker'], gives: { gear: 1 }, look: 'gear', hint: 'FIND A GEAR IN THE SPRING MARSH' }),
  rite('engine', 'gear', 7300, 12400, 'THE UNFINISHED ENGINE', ['Five wheels slide onto five spindles. The Clockmaker finishes the sentence they began a long time ago, and the engine runs.'], { after: ['g1', 'g2', 'g3', 'g4', 'g5'], need: { gear: 5 }, hold: 260, look: 'gear', hint: 'FIT THE FIVE GEARS INTO THE ENGINE (HOLD E)', msg: 'THE ENGINE RUNS' }),
  cache('cog', 'gear', 7000, 12900, 'THE ENGINE-ROOM', ['In the bench drawer, wrapped in a rag: THE ESCAPEMENT COG, the last tooth of the great time-keeper. It is warm with use.'], { after: ['engine'], gives: { cog: 1 }, look: 'chest', hint: 'SEARCH THE ENGINE-ROOM' }),

  // ---- the lost hours ----
  npc('tempo', 'lost', 9600, 5400, 'THE SLEEPWALKER', [
    'A figure in a nightgown walks in slow circles on the Flats, eyes shut, a nightcap pulled over a face that is mostly a question mark.',
    '"I mislaid three hours. They were important. They had something in them. Please. One of them is cold, one is bright and one is somewhere I have never been."',
  ], { look: 'sleeper', hint: 'TALK TO THE SLEEPWALKER ON THE HOURWELL FLATS', again: ['"Three hours. Please. I am so tired."'] }),
  cache('hr1', 'lost', 2000, 1500, 'A LOST HOUR', ['An hour, cold and blue, lying folded in a crater like a dropped coat.'], { after: ['tempo'], gives: { hour: 1 }, look: 'hourglass', hint: 'FIND THE COLD HOUR IN THE CRATER OF MINUTES' }),
  cache('hr2', 'lost', 19300, 1000, 'A LOST HOUR', ['An hour, bright and hot, glinting in the sand at the edge of the world.'], { after: ['tempo'], gives: { hour: 1 }, look: 'hourglass', hint: 'FIND THE BRIGHT HOUR IN THE GNOMON DUNES' }),
  cache('hr3', 'lost', 14500, 12600, 'A LOST HOUR', ['An hour in a place you have never been, though you recognise the sky. It is faintly yours.'], { after: ['tempo'], gives: { hour: 1 }, look: 'hourglass', hint: 'FIND THE STRANGE HOUR ON THE LONG AFTERNOON' }),
  npc('tempo2', 'lost', 9600, 5800, 'THE SLEEPWALKER', [
    'The Sleepwalker takes the three hours one by one and tucks them into the pocket of the gown. Their eyes open. They are, rather unexpectedly, green.',
    '"Oh. That is much better." A yawn. "Here: a minute I found while I was looking. It is the nicest one I have. Do not spend it on anything."',
  ], { after: ['hr1', 'hr2', 'hr3'], need: { hour: 3 }, gives: { minute: 1 }, look: 'sleeper', hint: 'BRING THE THREE HOURS TO THE SLEEPWALKER', again: ['"Awake. How odd. How bright."'] }),

  // ---- the kept moments ----
  ...relicSet('moment', 'k', 'KEPT MOMENT', [
    [1200, 1200], [4800, 5500], [7200, 3500], [9100, 1500], [13200, 2800], [15000, 900], [18200, 1800], [19400, 6000],
    [19000, 11500], [15500, 13000], [12400, 12400], [8700, 13000], [5200, 11500], [1000, 9800], [2800, 7600], [11500, 4200],
  ], LINES, 'moment'),

  // ---- the five trials ----
  T('trialA', 'trial', 'trial', 9800, 2200, "THE PENDULUM'S TRIAL", ['A pendulum swings out of the dark and takes the floor with it. You hold the stillness at its centre, and it stops, precisely, between ticks.', 'On the bob, in neat letters: THE FIRST TICK IS YOURS.'], { level: 2, r: 440, after: ['nim2'], hint: "FACE THE PENDULUM'S TRIAL IN THE GROVE", look: 'trial' }),
  T('trialB', 'trial', 'trial', 2400, 12200, 'THE MARSH CLOCK', ['The marsh clock chimes, and the water answers with rain, rings and a sweeping hand. When it stops, the whole marsh is exactly on time.'], { level: 3, r: 460, after: ['cour2'], hint: 'FACE THE MARSH CLOCK IN THE SPRING MARSH', look: 'trial' }),
  T('trialC', 'trial', 'trial', 18200, 3300, "THE SANDGLASS TRIAL", ['The dune pours itself into an hourglass the size of the sky and you stand in the neck of it while the grains fall. At the last grain you hold the core, and the glass turns.'], { level: 3, r: 460, after: ['dust'], hint: 'FACE THE SANDGLASS TRIAL IN THE DUNES', look: 'trial' }),
  T('trialD', 'trial', 'trial', 8600, 12600, "THE ENGINE'S TRIAL", ['The engine does not like to be watched. Wheels roll, hands sweep, a hammer falls on every hour. Between blows you hold the core, and the engine, politely, lets go.'], { level: 4, r: 480, after: ['cog'], hint: "FACE THE ENGINE'S TRIAL ON THE SLACK TIDES", look: 'trial' }),
  T('trialE', 'trial', 'trial', 6200, 5200, 'THE LAST MINUTE', ['The Last Minute is a ring of every clock you have wound, ticking in a hundred rhythms, and it is angry at being late. You hold the core through sixty seconds that last a very long time.', 'It strikes once. Then, softly, as if relieved, it begins to count the way it used to.'], { level: 5, r: 520, after: ['midseal', 'trialA', 'trialB', 'trialC', 'trialD', 'tempo2', 'cour2'], hint: 'FACE THE LAST MINUTE ON THE HOURWELL FLATS', look: 'trial', hold: 200 }),
];

export const MOBS = [
  { id: 'm1', kind: 'lurker', at: 'sp1', off: [260, 160] },
  { id: 'm2', kind: 'lurker', at: 'sp2', off: [-240, 120] },
  { id: 'm3', kind: 'orbiter', at: 'wd1', off: [0, 0], r: 230, ph: 0 },
  { id: 'm4', kind: 'charger', at: 'gh1', off: [340, -80] },
  { id: 'm5', kind: 'charger', at: 'sp3', off: [-300, 160] },
  { id: 'm6', kind: 'spitter', at: 'gh2', off: [260, 0] },
  { id: 'm7', kind: 'lurker', at: 'lt1', off: [-300, 100] },
  { id: 'm8', kind: 'orbiter', at: 'wd3', off: [0, 0], r: 200, ph: 2 },
  { id: 'm9', kind: 'charger', at: 'g5', off: [300, 120] },
  { id: 'm10', kind: 'spitter', at: 'g3', off: [-240, 100] },
  { id: 'm11', kind: 'lurker', at: 'hr3', off: [220, 0] },
  { id: 'm12', kind: 'orbiter', at: 'midseal', off: [0, 0], r: 420, ph: 1 },
  { id: 'm13', kind: 'drifter', at: 'nim', off: [300, 200] },
  { id: 'm14', kind: 'drifter', at: 'oda', off: [-260, 140] },
  { id: 'm15', kind: 'charger', at: 'k7', off: [300, 0] },
  { id: 'm16', kind: 'lurker', at: 'k13', off: [-260, 120] },
  { id: 'm17', kind: 'spitter', at: 'k9', off: [240, 0] },
  { id: 'm18', kind: 'lurker', at: 'hr1', off: [220, 100] },
];

const near = Y.MOAT_IN + Y.MOAT_W + 700;
export const DEF = {
  key: 'Tempus', mapW: 20000, mapH: 14000, regions: REGIONS, things: THINGS, chains: CHAINS, mobs: MOBS, items: ITEMS,
  probe: ws => ({ ...ws, freeze: null }), off: ws => !!ws.freeze, trialMusic: 'pause_boss',
  reject: (x, y) => Y.cityDist(x, y) < near || Math.hypot(x - 10005, y - 7005) < 500,
  pal: { ink: [16, 18, 34], dark: [60, 66, 96], mid: [130, 140, 170], light: [226, 226, 214], glow: [120, 230, 255], warm: [255, 206, 110], skin: [232, 214, 190] },
  people: {
    clockwright: { robe: [60, 90, 130], trim: [226, 226, 214], head: 'dial', prop: 'staff' }, sitter: { robe: [110, 90, 60], head: 'hood', sit: true, prop: 'rod' },
    runner: { robe: [150, 90, 70], head: 'bob', hair: [60, 50, 40], prop: 'book' }, mourner: { robe: [70, 70, 100], head: 'hood' },
    sleeper: { robe: [200, 200, 230], head: 'bob', hair: [230, 220, 200] }, npc: { robe: [90, 90, 120], head: 'hood' },
  },
};
export const withTimeRoads = withQuest(DEF);
