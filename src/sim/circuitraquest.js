import { withQuest, make as T, npc, cache, read, rite, relicSet } from './questkit.js';
import { isSea } from './circuitra.js';

// CIRCUITRA, the second round: THE LONG CIRCUIT. Eight new lands out across the boards and the shore, six chains of
// errands for the machines that still think, sixteen data scraps and five trials. Written for the north-up map; the
// kit mirrors every spot when the planet is turned over (ws.flip).

export const REGIONS = [
  { name: 'THE CAPACITOR FIELDS', box: [5600, 300, 8000, 2000], stops: [[6800, 1100]] },
  { name: 'THE SOLDER FLATS', box: [8000, 300, 9900, 2400], stops: [[8900, 1300]] },
  { name: 'THE HEATSINK RIDGE', box: [300, 2300, 3000, 4000], stops: [[1600, 3100]] },
  { name: 'THE BUS ROAD', box: [3000, 2300, 5600, 3600], stops: [[4300, 2900]] },
  { name: 'THE LATCH YARD', box: [5600, 2000, 8000, 3600], stops: [[6800, 2800]] },
  { name: 'THE RELAY ISLES', box: [8000, 2400, 9900, 4200], stops: [[8900, 3300]] },
  { name: 'THE DEAD PIXEL', box: [300, 300, 1300, 2300], stops: [[800, 1300]] },
  { name: 'THE COOLANT SHORE', box: [2000, 3600, 6000, 4500], stops: [[4000, 4100]] },
];

export const ITEMS = {
  fuse: 'GLASS FUSE', chip: 'SPARE CHIP', keychip: 'KEY CHIP', seg: 'MAST SEGMENT', signal: 'CLEAR SIGNAL', log: 'LOG LINE', patch: 'THE PATCH',
  packet: 'LOST PACKET', ack: 'ACK STAMP', fin: 'COOLING FIN', rad: 'THE RADIATOR', scrap: 'DATA SCRAP',
};

export const CHAINS = [
  { id: 'fuse', name: 'THE FUSE RUN' },
  { id: 'logic', name: 'THE LOGIC GATES' },
  { id: 'mast', name: "THE HERMIT'S MAST" },
  { id: 'debug', name: "THE OLD DEBUGGER'S LOG" },
  { id: 'post', name: 'THE LOST PACKETS' },
  { id: 'fins', name: "THE ENGINEER'S RADIATOR" },
  { id: 'scrap', name: 'DATA SCRAPS', relics: true },
  { id: 'trial', name: 'THE FIVE TRIALS' },
];

const LINES = [
  'A data scrap, a corner of a screen: TOO MANY CONNECTIONS. It has been printed out and framed.',
  'A scrap of old terminal, still warm: > WHERE IS EVERYONE? > WHERE IS EVERYONE? > WHERE IS EVERYONE?',
  'A scrap from a game that ended: PLAYER 2 HAS LEFT. The scrap does not say why.',
  'A scrap, a single clean line: HELLO, WORLD. Underneath, in a very small font: WE WERE YOUNG THEN.',
  'A scrap of a test: ALL PASSED. Somebody has crossed out ALL and written MOST.',
  'A scrap from a forgotten backup: THIS FILE HAS BEEN BACKED UP 4,881 TIMES. NOBODY HAS EVER OPENED IT.',
  'A scrap, partially corrupted: THE QUICK BROWN F0X J_MPS OV3R TH_ L4ZY D0G.',
  'A scrap of a message: I LOVE YOU. SEND? The cursor blinks. It has been blinking for a very long time.',
];

export const THINGS = [
  // ---- the fuse run: three glass fuses, three fuse cabinets ----
  npc('mara', 'fuse', 3700, 2600, 'TECHNICIAN MARA', [
    'A figure in a visor and a long grey coat is holding a multimeter up to the sky as if to measure it.',
    '"The grid out here has been blowing fuses since before I was switched on. Three glass fuses, in the Capacitor Fields, on the Heatsink Ridge, out on the Relay Isles; three cabinets that want them, on the Bus Road, the Latch Yard, the Solder Flats. Seat each fuse and hold the lever."',
  ], { look: 'tech', hint: 'TALK TO TECHNICIAN MARA NEAR THE ROCKET', again: ['"Three fuses. Three cabinets. I will be here, measuring things."'] }),
  cache('fz1', 'fuse', 7000, 1000, 'A GLASS FUSE', ['A glass fuse in a bed of tiny capacitors, whole and bright. It hums at the pitch of mains.'], { after: ['mara'], gives: { fuse: 1 }, look: 'fuse', hint: 'FIND THE FIRST FUSE IN THE CAPACITOR FIELDS' }),
  cache('fz2', 'fuse', 1500, 3300, 'A GLASS FUSE', ['A fuse jammed into the vane of a heatsink, as if somebody had been trying to cool it.'], { after: ['mara'], gives: { fuse: 1 }, look: 'fuse', hint: 'FIND THE SECOND FUSE ON THE HEATSINK RIDGE' }),
  cache('fz3', 'fuse', 8800, 3300, 'A GLASS FUSE', ['A fuse in a puddle of coolant that does not wet it.'], { after: ['mara'], gives: { fuse: 1 }, look: 'fuse', hint: 'FIND THE THIRD FUSE ON THE RELAY ISLES' }),
  rite('fb1', 'fuse', 4200, 2900, 'THE FIRST CABINET', ['The fuse seats with a click. Down the length of the road, a row of dead lamps flickers and then holds.'], { after: ['fz1'], need: { fuse: 1 }, hold: 160, look: 'cabinet', hint: 'SEAT THE FIRST FUSE ON THE BUS ROAD (HOLD E)', msg: 'THE FIRST CABINET IS LIVE' }),
  rite('fb2', 'fuse', 6800, 2700, 'THE SECOND CABINET', ['A second row of lamps, and between the two rows a hum like a held note.'], { after: ['fz2', 'fb1'], need: { fuse: 1 }, hold: 160, look: 'cabinet', hint: 'SEAT THE SECOND FUSE IN THE LATCH YARD (HOLD E)', msg: 'THE SECOND CABINET IS LIVE' }),
  rite('fb3', 'fuse', 8900, 1200, 'THE THIRD CABINET', ['The third cabinet lights, and a pale line runs east to west across the whole board, from the shore to the sky.'], { after: ['fz3', 'fb2'], need: { fuse: 1 }, hold: 160, look: 'cabinet', hint: 'SEAT THE THIRD FUSE ON THE SOLDER FLATS (HOLD E)', msg: 'THE THIRD CABINET IS LIVE' }),
  npc('mara2', 'fuse', 3700, 2800, 'TECHNICIAN MARA', [
    'Mara has put her multimeter down. For the first time she is just looking at the line of light, with her mouth a little open.',
    '"Four hundred years. I had given up on that." She hands you a flat black square. "A spare chip. It does nothing. It fits everything. Keep it."',
  ], { after: ['fb3'], gives: { chip: 1 }, look: 'tech', hint: 'GO BACK TO TECHNICIAN MARA', again: ['"It is lit. It is still lit. I keep checking."'] }),

  // ---- the logic gates: three tablets, four pillars ----
  read('lg1', 'logic', 800, 1200, 'A SLAB OF SILICON', ['Etched in clean lines: AND COMES BEFORE OR.', 'Underneath, a tiny truth table, with every cell filled in except one.'], { look: 'tablet', hint: 'READ THE SLAB IN THE DEAD PIXEL' }),
  read('lg2', 'logic', 4000, 4100, 'A SLAB OF SILICON', ['Etched: OR COMES BEFORE NOT.', 'A smudge in the corner has been circled in red and labelled: BUG?'], { look: 'tablet', hint: 'READ THE SLAB ON THE COOLANT SHORE' }),
  read('lg3', 'logic', 9100, 3400, 'A SLAB OF SILICON', ['Etched: NOT COMES BEFORE XOR, AND XOR COMES LAST.', 'So the four are: AND, OR, NOT, XOR, in that order.'], { look: 'tablet', hint: 'READ THE SLAB ON THE RELAY ISLES' }),
  T('ga', 'pillar', 'logic', 6500, 900, 'THE AND PILLAR', ['The AND pillar lights, a hard white.'], { group: 'gates', seq: 0, rune: 0, after: ['lg1', 'lg2', 'lg3'], hint: 'LIGHT THE FOUR GATES IN THE CAPACITOR FIELDS, IN THE ORDER THE SLABS GIVE', solved: 'ALL FOUR BURN. A KEY CHIP SLIDES FROM THE LATCH.' }),
  T('go', 'pillar', 'logic', 7000, 900, 'THE OR PILLAR', ['The OR pillar lights, a warm amber.'], { group: 'gates', seq: 1, rune: 1, after: ['lg1', 'lg2', 'lg3'], solved: 'ALL FOUR BURN. A KEY CHIP SLIDES FROM THE LATCH.' }),
  T('gn', 'pillar', 'logic', 6500, 1400, 'THE NOT PILLAR', ['The NOT pillar lights, a soft violet.'], { group: 'gates', seq: 2, rune: 2, after: ['lg1', 'lg2', 'lg3'], solved: 'ALL FOUR BURN. A KEY CHIP SLIDES FROM THE LATCH.' }),
  T('gx', 'pillar', 'logic', 7000, 1400, 'THE XOR PILLAR', ['The XOR pillar lights, a deep blue.'], { group: 'gates', seq: 3, rune: 3, after: ['lg1', 'lg2', 'lg3'], solved: 'ALL FOUR BURN. A KEY CHIP SLIDES FROM THE LATCH.' }),
  cache('key', 'logic', 6750, 1150, 'THE GATE LATCH', ['In the latch, on a bed of gold contacts: THE KEY CHIP, etched with a lock that opens only when it is closed.'], { after: ['ga', 'go', 'gn', 'gx'], gives: { keychip: 1 }, look: 'chip', hint: 'OPEN THE GATE LATCH' }),

  // ---- the hermit's mast ----
  npc('herm', 'mast', 8800, 900, 'THE ANTENNA HERMIT', [
    'A figure wrapped in cables sits at the foot of a stump of steel, holding a coat hanger up to the wind.',
    '"I used to hear the whole world on this mast. Now I hear the shore. Three sections of mast lie scattered: the Ridge, the Yard, the Isles. Raise the mast and I will hear something other than the sea."',
  ], { look: 'hermit', hint: 'TALK TO THE ANTENNA HERMIT ON THE SOLDER FLATS', again: ['"Three segments. A little static is a comfort."'] }),
  cache('ms1', 'mast', 1800, 4000, 'A MAST SEGMENT', ['A hollow section of steel tube, rattling with small birds of bolts.'], { after: ['herm'], gives: { seg: 1 }, look: 'seg', hint: 'FIND THE FIRST MAST SEGMENT ON THE HEATSINK RIDGE' }),
  cache('ms2', 'mast', 5200, 3500, 'A MAST SEGMENT', ['A mast segment sticks out of the ground like a very tall pipe. It rings when you tap it.'], { after: ['herm'], gives: { seg: 1 }, look: 'seg', hint: 'FIND THE SECOND MAST SEGMENT NEAR THE BUS ROAD' }),
  cache('ms3', 'mast', 9300, 2300, 'A MAST SEGMENT', ['A mast segment on its side, one end open, humming gently from within.'], { after: ['herm'], gives: { seg: 1 }, look: 'seg', hint: 'FIND THE THIRD MAST SEGMENT ON THE SOLDER FLATS' }),
  rite('mast', 'mast', 8700, 1500, 'THE STUMP OF STEEL', ['The three sections bolt together and the mast rises, slowly, hand over hand, against the flat grey sky. At the top a small dish turns, and finds something.'], { after: ['ms1', 'ms2', 'ms3'], need: { seg: 3 }, hold: 240, look: 'mast', hint: 'RAISE THE MAST (HOLD E)', msg: 'THE MAST STANDS' }),
  cache('sig', 'mast', 8750, 1700, 'THE HERMIT\'S RECEIVER', ['The Hermit has the receiver pressed to their ear. Their eyes are closed. They hand you a printout: a single line of clean, bright text, from a place far past the shore.'], { after: ['mast'], gives: { signal: 1 }, look: 'chest', hint: 'TAKE THE HERMIT\'S PRINTOUT' }),

  // ---- the old debugger's log ----
  npc('dbg', 'debug', 2000, 3500, 'THE OLD DEBUGGER', [
    'A figure in a cracked helmet sits before a screen that shows nothing, a pencil behind the ear and another in the mouth.',
    '"There is a bug in this whole planet and I have been hunting it all my life. Four lines of the log would tell me where. One in the Dead Pixel, one in the Capacitor Fields, one on the Solder Flats, one in the Latch Yard."',
  ], { look: 'debugger', hint: 'TALK TO THE OLD DEBUGGER ON THE HEATSINK RIDGE', again: ['"Four lines. Do not read them. Bring them."'] }),
  read('ll1', 'debug', 500, 500, 'A LOG LINE', ['A printout nailed to a post: 00:00:01 BOOT OK. 00:00:02 ALL SYSTEMS NOMINAL. 00:00:03 WHO ARE YOU?'], { after: ['dbg'], gives: { log: 1 }, look: 'card', hint: 'FIND THE FIRST LOG LINE IN THE DEAD PIXEL' }),
  read('ll2', 'debug', 5800, 600, 'A LOG LINE', ['A printout in the dust: 14:22:09 FIVE TIMES THE SAME PACKET. 14:22:10 SIX. 14:22:11 SEVEN. 14:22:12 PLEASE STOP.'], { after: ['dbg'], gives: { log: 1 }, look: 'card', hint: 'FIND THE SECOND LOG LINE IN THE CAPACITOR FIELDS' }),
  read('ll3', 'debug', 9500, 500, 'A LOG LINE', ['A printout fluttering from a rail: 23:59:58 SHUTDOWN SCHEDULED. 23:59:59 SHUTDOWN CANCELLED. 00:00:00 SHUTDOWN SCHEDULED.'], { after: ['dbg'], gives: { log: 1 }, look: 'card', hint: 'FIND THE THIRD LOG LINE ON THE SOLDER FLATS' }),
  read('ll4', 'debug', 7400, 3900, 'A LOG LINE', ['A printout in a rack: 03:14:15 FOUND IT. 03:14:16 IT IS NOT IN THE CODE. 03:14:17 IT IS IN US.'], { after: ['dbg'], gives: { log: 1 }, look: 'card', hint: 'FIND THE FOURTH LOG LINE IN THE LATCH YARD' }),
  npc('dbg2', 'debug', 2000, 3700, 'THE OLD DEBUGGER', [
    'The Debugger lays the four lines side by side and reads them in a row. Their eyes go round, and round, and stop.',
    '"It is not a bug." A long breath. "It never was. It is a person." They hand you a folded sheet. "The patch. Do with it as you see fit. I am going to sit down."',
  ], { after: ['ll1', 'll2', 'll3', 'll4'], need: { log: 4 }, gives: { patch: 1 }, look: 'debugger', hint: 'BRING THE FOUR LOG LINES TO THE OLD DEBUGGER', again: ['"A person. All this time."'] }),

  // ---- the lost packets ----
  npc('post', 'post', 4300, 3300, 'THE POST-NODE', [
    'A squat little box on stilts blinks its single light at you, over and over, in the shape of a question.',
    '"Three packets are lost: no address, no route, no hope. One on the Ridge, one in the Latch Yard, one on the Isles. Find them. Then take each to someone who might want it: the Dead Pixel, the Capacitor Fields, the Relay Isles."',
  ], { look: 'node', hint: 'TALK TO THE POST-NODE ON THE BUS ROAD', again: ['"Packet. Packet. Packet."'] }),
  cache('pk1', 'post', 1000, 2800, 'A LOST PACKET', ['A small grey cube with no label. When you shake it, it makes the sound of a very long hold music.'], { after: ['post'], gives: { packet: 1 }, look: 'packet', hint: 'FIND THE FIRST PACKET ON THE HEATSINK RIDGE' }),
  cache('pk2', 'post', 6000, 2200, 'A LOST PACKET', ['A small grey cube in the lee of a rack. It is faintly sticky.'], { after: ['post'], gives: { packet: 1 }, look: 'packet', hint: 'FIND THE SECOND PACKET IN THE LATCH YARD' }),
  cache('pk3', 'post', 9000, 2800, 'A LOST PACKET', ['A small grey cube on a rock, wrapped in a ribbon of tape that reads FRAGILE, HANDLE WITH CARE, DO NOT DELAY.'], { after: ['post'], gives: { packet: 1 }, look: 'packet', hint: 'FIND THE THIRD PACKET ON THE RELAY ISLES' }),
  npc('rpA', 'post', 900, 1700, 'A WAITING TERMINAL', ['A terminal in the Dead Pixel glows green, a cursor on an empty line.', '"A packet? For ME?" It is read, and then read again. "It says: SORRY IT TOOK SO LONG. That is enough. That is all it needed to say."'], { after: ['pk1', 'pk2', 'pk3'], need: { packet: 1 }, look: 'screen', hint: 'DELIVER A PACKET TO THE TERMINAL IN THE DEAD PIXEL' }),
  npc('rpB', 'post', 7600, 600, 'A SLEEPING SERVER', ['A server in the fields hums on a single note, as if dreaming.', '"Packet. Oh. It is a recipe. Soup." A pause. "I have never had soup. I will think about soup for some time."'], { after: ['pk1', 'pk2', 'pk3'], need: { packet: 1 }, look: 'screen', hint: 'DELIVER A PACKET TO THE SERVER IN THE CAPACITOR FIELDS' }),
  npc('rpC', 'post', 8700, 3600, 'A TIDE-WORN SENSOR', ['A sensor on the isles tilts to catch the light.', '"For me? It is a weather report. For three hundred years ago." It laughs, in a small clicking way. "It was sunny. It was always going to be sunny."'], { after: ['pk1', 'pk2', 'pk3'], need: { packet: 1 }, look: 'screen', hint: 'DELIVER A PACKET TO THE SENSOR ON THE RELAY ISLES' }),
  npc('post2', 'post', 4300, 3500, 'THE POST-NODE', [
    'The Post-Node has stopped blinking its question. Its light is steady, and green.',
    '"ACK. ACK. ACK." It prints you a very small stamp. "Delivered. Delivered. Delivered. I think I would like to be a different sort of box now."',
  ], { after: ['rpA', 'rpB', 'rpC'], gives: { ack: 1 }, look: 'node', hint: 'GO BACK TO THE POST-NODE', again: ['"Delivered. Delivered."'] }),

  // ---- the engineer's radiator ----
  npc('eng', 'fins', 5000, 3900, 'THE SHORE ENGINEER', [
    'A figure in a heavy apron with a welding mask pushed up on the forehead is looking at the coolant sea with great suspicion.',
    '"That water is going to boil one of these days and take the whole shore with it. I can build a radiator, a proper one, but I need five fins: Ridge, Dead Pixel, Isles, Bus Road, Capacitor Fields. And two hands, which I have."',
  ], { look: 'engineer', hint: 'TALK TO THE SHORE ENGINEER ON THE COOLANT SHORE', again: ['"Five fins. All different. All necessary."'] }),
  cache('fn1', 'fins', 3200, 3900, 'A COOLING FIN', ['A long copper fin, bent slightly, warm on one side and cold on the other.'], { after: ['eng'], gives: { fin: 1 }, look: 'fin', hint: 'FIND A FIN ON THE COOLANT SHORE' }),
  cache('fn2', 'fins', 1300, 1900, 'A COOLING FIN', ['A cooling fin standing upright like a tombstone, covered in the soft grey of old dust.'], { after: ['eng'], gives: { fin: 1 }, look: 'fin', hint: 'FIND A FIN IN THE DEAD PIXEL' }),
  cache('fn3', 'fins', 9400, 3700, 'A COOLING FIN', ['A fin in the shallows of the isles, bright as a coin.'], { after: ['eng'], gives: { fin: 1 }, look: 'fin', hint: 'FIND A FIN ON THE RELAY ISLES' }),
  cache('fn4', 'fins', 3500, 2400, 'A COOLING FIN', ['A fin pushed into the ground by a very precise hand and then, it seems, left.'], { after: ['eng'], gives: { fin: 1 }, look: 'fin', hint: 'FIND A FIN ON THE BUS ROAD' }),
  cache('fn5', 'fins', 5600, 1700, 'A COOLING FIN', ['A fin that has grown a little moss of tiny solder. Someone has named it GEORGE.'], { after: ['eng'], gives: { fin: 1 }, look: 'fin', hint: 'FIND A FIN IN THE CAPACITOR FIELDS' }),
  rite('rad', 'fins', 5200, 4100, 'THE RADIATOR FRAME', ['Five fins slide into five slots, and the Engineer closes the frame with a sound like a door shutting in a very quiet house. The sea, very slightly, steadies.'], { after: ['fn1', 'fn2', 'fn3', 'fn4', 'fn5'], need: { fin: 5 }, hold: 260, look: 'cabinet', hint: 'FIT THE FIVE FINS TO THE FRAME (HOLD E)', msg: 'THE RADIATOR IS BUILT' }),
  cache('rbox', 'fins', 5300, 4250, 'THE ENGINEER\'S BENCH', ['On the bench, wrapped in a clean rag: THE RADIATOR\'S GOVERNOR, a brass wheel that sets how fast the sea may boil. It is cool to the touch.'], { after: ['rad'], gives: { rad: 1 }, look: 'chest', hint: 'SEARCH THE ENGINEER\'S BENCH' }),

  // ---- the data scraps ----
  ...relicSet('scrap', 's', 'DATA SCRAP', [
    [700, 700], [2400, 300], [4200, 500], [5800, 1500], [6500, 400], [8300, 800], [9500, 1500], [9500, 2900],
    [8200, 3800], [6200, 3200], [4600, 2600], [3000, 3200], [1000, 3600], [2600, 4300], [7000, 2000], [1200, 2500],
  ], LINES, 'scrap'),

  // ---- the five trials ----
  T('trialA', 'trial', 'trial', 6200, 2400, 'THE BIT TRIAL', ['A bit flips: the whole floor is, for a moment, a field of zeroes and ones, and the ones hurt. You hold the stillness and the floor settles on a single, perfectly even zero.', 'Stamped on the lintel: THE FIRST BIT IS YOURS.'], { level: 2, r: 440, after: ['mara2'], hint: 'FACE THE BIT TRIAL IN THE LATCH YARD', look: 'trial' }),
  T('trialB', 'trial', 'trial', 2400, 3300, 'THE LOOP TRIAL', ['The floor repeats. Rings fall in a loop, rain in a loop, a beam in a loop. You find the one place in the loop where nothing falls and stand in it, and the loop, embarrassed, breaks.'], { level: 3, r: 460, after: ['dbg2'], hint: 'FACE THE LOOP TRIAL ON THE HEATSINK RIDGE', look: 'trial' }),
  T('trialC', 'trial', 'trial', 8900, 2000, 'THE STACK TRIAL', ['Hazards stack on top of hazards, each one waiting for the last. You hold the core until the stack is empty, and it clears with a sound like an exhaled breath.'], { level: 3, r: 460, after: ['sig'], hint: 'FACE THE STACK TRIAL ON THE SOLDER FLATS', look: 'trial' }),
  T('trialD', 'trial', 'trial', 4400, 3900, 'THE KERNEL TRIAL', ['The kernel panics, beautifully. Beams, lanes, rings, and a single homing orb that wants to be your friend. In the quiet after, the kernel offers a very small apology.'], { level: 4, r: 480, after: ['rbox'], hint: 'FACE THE KERNEL TRIAL ON THE COOLANT SHORE', look: 'trial' }),
  T('trialE', 'trial', 'trial', 5500, 2800, 'THE ROOT TRIAL', ['ROOT stands up out of the board, a ring of every light on the planet, and asks you a very polite question. You answer it by holding the core, through every pattern it has ever kept.', 'It goes quiet. It says: THANK YOU. It says nothing else for a very long time.'], { level: 5, r: 520, after: ['key', 'trialA', 'trialB', 'trialC', 'trialD', 'post2'], hint: 'FACE THE ROOT TRIAL ON THE BUS ROAD', look: 'trial', hold: 200 }),
];

export const MOBS = [
  { id: 'm1', kind: 'lurker', at: 'fz1', off: [260, 160] },
  { id: 'm2', kind: 'lurker', at: 'fz2', off: [-240, 120] },
  { id: 'm3', kind: 'orbiter', at: 'fb2', off: [0, 0], r: 230, ph: 0 },
  { id: 'm4', kind: 'charger', at: 'll2', off: [340, -80] },
  { id: 'm5', kind: 'charger', at: 'ms2', off: [-300, 160] },
  { id: 'm6', kind: 'spitter', at: 'fz3', off: [260, 0] },
  { id: 'm7', kind: 'lurker', at: 'pk2', off: [-300, 100] },
  { id: 'm8', kind: 'orbiter', at: 'key', off: [0, 0], r: 420, ph: 2 },
  { id: 'm9', kind: 'charger', at: 'fn3', off: [300, 120] },
  { id: 'm10', kind: 'spitter', at: 'll4', off: [-240, 100] },
  { id: 'm11', kind: 'lurker', at: 's11', off: [220, 0] },
  { id: 'm12', kind: 'orbiter', at: 'rad', off: [0, 0], r: 260, ph: 1 },
  { id: 'm13', kind: 'drifter', at: 'mara', off: [300, 200] },
  { id: 'm14', kind: 'drifter', at: 'dbg', off: [-260, 140] },
  { id: 'm15', kind: 'charger', at: 's7', off: [300, 0] },
  { id: 'm16', kind: 'lurker', at: 's13', off: [-260, 120] },
  { id: 'm17', kind: 'spitter', at: 's9', off: [240, 0] },
  { id: 'm18', kind: 'lurker', at: 'll1', off: [220, 100] },
];

export const DEF = {
  key: 'Circuitra', mapW: 10000, mapH: 7000, regions: REGIONS, things: THINGS, chains: CHAINS, mobs: MOBS, items: ITEMS,
  probe: ws => ws, reachFrom: ws => [3000, ws.flip ? 4500 : 2500], flipOf: ws => !!ws.flip, reject: (x, y, ws) => !!ws && (isSea(ws, x, y) || Math.hypot(x - 3000, y - (ws.flip ? 4500 : 2500)) < 620), trialMusic: 'circuitra_boss',
  pal: { ink: [10, 14, 20], dark: [40, 62, 72], mid: [92, 134, 144], light: [210, 232, 226], glow: [90, 255, 170], warm: [255, 190, 80], skin: [200, 220, 210] },
  people: {
    tech: { robe: [60, 70, 84], trim: [255, 190, 80], head: 'visor', prop: 'rod' }, hermit: { robe: [50, 80, 70], trim: [90, 255, 170], head: 'hood', sit: true, prop: 'rod' },
    debugger: { robe: [90, 70, 60], trim: [210, 232, 226], head: 'visor', sit: true, prop: 'book' }, node: { robe: [40, 62, 72], trim: [90, 255, 170], head: 'dial' },
    screen: { robe: [20, 40, 36], trim: [90, 255, 170], head: 'dial' }, engineer: { robe: [120, 90, 50], trim: [255, 190, 80], head: 'visor', prop: 'staff' },
    npc: { robe: [60, 80, 90], head: 'hood' },
  },
};
export const withLongCircuit = withQuest(DEF);
