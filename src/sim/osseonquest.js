import { withQuest } from './questkit.js';
import { CITY } from './osseoncity.js';

// OSSEON, the second round: THE BONE ROADS. Eight new lands out across the soul sand and the shores, the old roads of
// the dead Lacunari, seven chains of errands and five trials. Everything runs on the quest kit (questkit.js).

export const REGIONS = [
  { name: 'THE VERTEBRAL FIELDS', box: [54000, 4000, 78000, 18000], stops: [[65000, 11000]] },
  { name: 'THE GRAVEBELL SHELF', box: [22000, 10000, 49000, 21000], stops: [[35000, 16000]] },
  { name: 'THE QUIET SHELF', box: [36000, 22000, 54000, 35000], stops: [[44000, 29000]] },
  { name: 'THE MARROW DEEP', box: [24000, 28000, 42000, 42000], stops: [[31000, 36000]] },
  { name: 'THE BLUESAND REACH', box: [49000, 36000, 78000, 53000], stops: [[60000, 45000]] },
  { name: 'THE KNUCKLE ISLES', box: [74000, 40000, 96000, 62000], stops: [[84000, 50000]] },
  { name: "THE WIDOW'S COAST", box: [4000, 34000, 32000, 52000], stops: [[19000, 46000]] },
  { name: 'THE LAST STEPS', box: [2000, 52000, 30000, 64000], stops: [[12000, 57000]] },
];

const T = (id, kind, chain, x, y, name, text, o = {}) => ({ id, kind, chain, x, y, name, text, ...o });
const npc = (id, chain, x, y, name, text, o) => T(id, 'npc', chain, x, y, name, text, o);
const cache = (id, chain, x, y, name, text, o) => T(id, 'cache', chain, x, y, name, text, o);
const read = (id, chain, x, y, name, text, o) => T(id, 'read', chain, x, y, name, text, o);
const rite = (id, chain, x, y, name, text, o) => T(id, 'rite', chain, x, y, name, text, o);
const relic = (id, x, y, n) => cache(id, 'relic', x, y, `ECHO RELIC ${n}`, [RELIC_LINES[(n - 1) % RELIC_LINES.length]], { look: 'relic', msg: `ECHO RELIC ${n} OF 16`, gives: { echo: 1 } });

const RELIC_LINES = [
  'An echo-bone, still faintly warm. Held to your ear it says one word, over and over: HERE.',
  'A rib-flute with no mouth-hole. It plays itself when the wind is right.',
  'A knuckle carved into a dice. Every face is a skull.',
  'A little jar of soul-glass dust. Someone labelled it SEASONING.',
  'A comb made of finger bones. The teeth are worn on one side, as if by a very patient hand.',
  'A bell the size of a thimble. It does not ring. It remembers ringing.',
  'A bone ring, inside it scratched: FOR WHEN YOU COME BACK. Nobody did.',
  'A tiny skull, polished smooth by thumbs. It was carried for luck, and for a long while it worked.',
];

export const ITEMS = {
  wick: 'BONE WICK', oil: 'SOUL OIL', seal: 'MARROW SEAL', log: 'DROWNED LOG', coil: 'ROPE OF HAIR', shell: 'SONâ€™S SHELL', hymn: 'HYMN-BONE',
  lens: 'GLASS LENS', scrap: 'MAP SCRAP', echo: 'ECHO RELIC', shard: 'LAMPLIGHT SHARD', clapper: 'GRAVEBELL CLAPPER', pearl: 'TIDEWRIGHT PEARL', atlas: 'THE BONE ATLAS',
  songbone: 'SONG-BONE',
};

export const CHAINS = [
  { id: 'lamp', name: 'THE LAMPLIGHTERS' },
  { id: 'echo', name: 'THE ECHO STAIRS' },
  { id: 'tide', name: "THE TIDEWRIGHT'S DEBT" },
  { id: 'widow', name: "THE WIDOW'S SONS" },
  { id: 'cast', name: 'THE CASTAWAY OF THE ISLES' },
  { id: 'map', name: "THE CARTOGRAPHER'S SCRAPS" },
  { id: 'relic', name: 'ECHO RELICS', relics: true },
  { id: 'trial', name: 'THE FIVE TRIALS' },
];

export const THINGS = [
  // ---- the Lamplighters: three bone lamps out on the roads ----
  npc('ixa', 'lamp', 38200, 24200, 'WARDEN IXA', [
    'A tall Lacunari in a robe of knotted sinew leans on a lantern that has no flame.',
    '"The roads were lit once, from Gloamhold to the sea. Seven lamps, one for each rest of a long walk. Six are cold for good. The last three can still be woken."',
    '"Bring me no wicks yet. Find them: one on the Gravebell Shelf, one on the Quiet Shelf, one in the Vertebral Fields. Then tend each lamp with them. Hold your hand to the lamp until the bone remembers fire."',
  ], { look: 'warden', hint: 'TALK TO WARDEN IXA AT THE EDGE OF GLOAMHOLD', again: ['"Three wicks, three lamps. Hold E at each until it remembers. I will be here, being cold."'] }),
  cache('wick1', 'lamp', 30000, 15000, 'A BONE WICK', ['A wick of braided hair, stiff with old tallow, set on a shelf of rock as if someone meant to come back.'], { after: ['ixa'], gives: { wick: 1 }, hint: 'FIND THE FIRST BONE WICK ON THE GRAVEBELL SHELF', look: 'wick' }),
  cache('wick2', 'lamp', 42000, 28000, 'A BONE WICK', ['A wick, half-buried in the soul sand. The sand around it is warm.'], { after: ['ixa'], gives: { wick: 1 }, hint: 'FIND THE SECOND BONE WICK ON THE QUIET SHELF', look: 'wick' }),
  cache('wick3', 'lamp', 62000, 9000, 'A BONE WICK', ['A wick wrapped round a rib. Whatever lives in these fields has dragged it a long way and then forgotten it.'], { after: ['ixa'], gives: { wick: 1 }, hint: 'FIND THE THIRD BONE WICK IN THE VERTEBRAL FIELDS', look: 'wick' }),
  rite('lamp1', 'lamp', 36000, 17200, 'THE FIRST BONE LAMP', ['The wick takes. A pale flame stands up out of the old bone and does not flicker: it burns the way a held breath does.'], { after: ['wick1'], need: { wick: 1 }, hold: 160, look: 'lamp', hint: 'TEND THE FIRST LAMP ON THE GRAVEBELL SHELF (HOLD E)', msg: 'THE FIRST LAMP BURNS' }),
  rite('lamp2', 'lamp', 47000, 30000, 'THE SECOND BONE LAMP', ['A second flame answers the first. You cannot see it from here, but you feel it, the way you feel someone looking.'], { after: ['wick2', 'lamp1'], need: { wick: 1 }, hold: 160, look: 'lamp', hint: 'TEND THE SECOND LAMP ON THE QUIET SHELF (HOLD E)', msg: 'THE SECOND LAMP BURNS' }),
  rite('lamp3', 'lamp', 66000, 13000, 'THE THIRD BONE LAMP', ['The third lamp lights, and for a moment the whole length of the old road shows itself in pale dots, all the way back to Gloamhold.'], { after: ['wick3', 'lamp2'], need: { wick: 1 }, hold: 160, look: 'lamp', hint: 'TEND THE THIRD LAMP IN THE VERTEBRAL FIELDS (HOLD E)', msg: 'THE THIRD LAMP BURNS' }),
  npc('ixa2', 'lamp', 38200, 24600, 'WARDEN IXA', [
    'Ixa is standing very still, looking east. A thin line of light runs along the horizon where there was only dark.',
    '"I have not seen the road in four hundred years. Take this, a shard of the first lamp. It will not light anything, but it will remember where it was lit. The Last Choir sings to those who carry one."',
  ], { after: ['lamp3'], gives: { shard: 1 }, look: 'warden', hint: 'GO BACK TO WARDEN IXA', again: ['"The road is lit. I will walk it. Tomorrow. Perhaps."'] }),

  // ---- the Echo Stairs: three tablets, four pillars, one order ----
  read('tab1', 'echo', 36500, 38500, 'A TABLET OF GLASS', ['Cut into the stone, in the Lacunari hand: THE GLASS WAKES BEFORE THE EMBER.', 'Under it, smaller: "(THE REST IS ELSEWHERE. WE WERE NEVER GOOD AT KEEPING THINGS TOGETHER.)"'], { look: 'tablet', hint: 'READ THE TABLET IN THE MARROW DEEP' }),
  read('tab2', 'echo', 55000, 45500, 'A TABLET OF EMBER', ['Cut into the stone: THE EMBER WAKES BEFORE THE CAP.', 'Someone has scratched a tally of days under it, and then given up halfway.'], { look: 'tablet', hint: 'READ THE TABLET ON THE BLUESAND REACH' }),
  read('tab3', 'echo', 85000, 56000, 'A TABLET OF PEARL', ['Cut into the stone: THE CAP WAKES BEFORE THE PEARL, AND THE PEARL WAKES LAST.', 'So the four are: GLASS, EMBER, CAP, PEARL, in that order.'], { look: 'tablet', hint: 'READ THE TABLET ON THE KNUCKLE ISLES' }),
  T('pg', 'pillar', 'echo', 67500, 9800, 'THE GLASS PILLAR', ['The glass pillar lights, a clean white.'], { group: 'echo', seq: 0, rune: 0, after: ['tab1', 'tab2', 'tab3'], hint: 'LIGHT THE FOUR PILLARS IN THE VERTEBRAL FIELDS, IN THE ORDER THE TABLETS GIVE', solved: 'ALL FOUR BURN. A HATCH IN THE ALTAR CLICKS OPEN.' }),
  T('pe', 'pillar', 'echo', 68500, 9800, 'THE EMBER PILLAR', ['The ember pillar lights, a low orange.'], { group: 'echo', seq: 1, rune: 1, after: ['tab1', 'tab2', 'tab3'], solved: 'ALL FOUR BURN. A HATCH IN THE ALTAR CLICKS OPEN.' }),
  T('pc', 'pillar', 'echo', 67500, 10800, 'THE CAP PILLAR', ['The cap pillar lights, a soft violet.'], { group: 'echo', seq: 2, rune: 2, after: ['tab1', 'tab2', 'tab3'], solved: 'ALL FOUR BURN. A HATCH IN THE ALTAR CLICKS OPEN.' }),
  T('pp', 'pillar', 'echo', 68500, 10800, 'THE PEARL PILLAR', ['The pearl pillar lights, a deep sea blue.'], { group: 'echo', seq: 3, rune: 3, after: ['tab1', 'tab2', 'tab3'], solved: 'ALL FOUR BURN. A HATCH IN THE ALTAR CLICKS OPEN.' }),
  cache('seal', 'echo', 68000, 10300, 'THE ALTAR HATCH', ['Inside the hatch, wrapped in a scrap of black cloth: THE MARROW SEAL, a disc of bone as heavy as a stone, carved with a choir of tiny mouths.'], { after: ['pg', 'pe', 'pc', 'pp'], gives: { seal: 1 }, look: 'altar', hint: 'OPEN THE ALTAR HATCH' }),

  // ---- the Tidewright's debt ----
  npc('pell', 'tide', 58000, 44200, 'OLD PELL', [
    'A Lacunari sits on an upturned boat with a fishing line that goes nowhere, into a shore that is not wet.',
    '"My boat went down with every pearl I ever hauled. I have the logs but not the boat: three buoys, three notes in bottles. Find the logs, and bring me a rope, and I will fish her up. I would do it myself, but my hands remember the sea better than they work."',
  ], { look: 'sitter', hint: 'TALK TO OLD PELL ON THE BLUESAND REACH', again: ['"Logs first. Then the boat. Then, if the sea is kind, a pearl or two."'] }),
  read('log1', 'tide', 62500, 47500, 'A DROWNED LOG', ['A bottle in the sand, a scrap of hide inside: DAY 9. THE PEARLS ARE LOUDER AT NIGHT. I HAVE STOPPED SLEEPING NEAR THEM.'], { after: ['pell'], gives: { log: 1 }, look: 'bottle', hint: 'FIND THE FIRST LOG ON THE BLUESAND REACH' }),
  read('log2', 'tide', 80500, 44500, 'A DROWNED LOG', ['A bottle wedged in a rib: DAY 31. THE SEA IS NOT RISING. IT IS COMING CLOSER ON PURPOSE.'], { after: ['pell'], gives: { log: 1 }, look: 'bottle', hint: 'FIND THE SECOND LOG ON THE KNUCKLE ISLES' }),
  read('log3', 'tide', 91500, 58500, 'A DROWNED LOG', ['A bottle at the waterâ€™s edge: DAY 60. IF YOU ARE READING THIS I HAVE FINALLY GONE DOWN WITH THE BOAT. TELL PELL HE WAS RIGHT ABOUT THE KNOTS.'], { after: ['pell'], gives: { log: 1 }, look: 'bottle', hint: 'FIND THE THIRD LOG ON THE KNUCKLE ISLES' }),
  npc('pell2', 'tide', 58000, 44800, 'OLD PELL', [
    'Pell reads all three scraps twice, lips moving. He is quiet a long time.',
    '"He was right about the knots." He unwinds a coil of braided hair from his own waist. "Here: my own rope. Go to the shore and haul her up."',
  ], { after: ['log1', 'log2', 'log3'], need: { log: 3 }, gives: { coil: 1 }, look: 'sitter', hint: 'BRING THE THREE LOGS BACK TO OLD PELL' }),
  rite('haul', 'tide', 63500, 43000, 'THE SUNKEN BOAT', ['The rope goes taut, then slack, then taut. Something big comes up out of the acid, bone-white and dripping, hull first, and sits in the sand like it never left.'], { after: ['pell2'], need: { coil: 1 }, hold: 240, look: 'boat', hint: 'HAUL UP THE SUNKEN BOAT (HOLD E)', msg: 'THE BOAT IS UP' }),
  cache('hold', 'tide', 63800, 43400, 'THE BOATâ€™S HOLD', ['Under the thwart: a sack of acid pearls, hardly tarnished, and a note in Pellâ€™s hand: IF FOUND, KEEP THEM. THEY ARE LOUD.'], { after: ['haul'], gives: { pearl: 4 }, look: 'chest', hint: 'SEARCH THE SUNKEN BOAT' }),

  // ---- the widow's sons ----
  npc('vael', 'widow', 15500, 45500, 'WIDOW VAEL', [
    'A small Lacunari kneels at a grave with nothing in it, patting the sand flat over and over.',
    '"Three sons went down the Last Steps to find the sea, and none came back. I have no bodies to bury. But their shells are out there. Bring them and I can finally put something in the ground."',
  ], { look: 'mourner', hint: "TALK TO WIDOW VAEL ON THE WIDOW'S COAST", again: ['"Three shells. Please."'] }),
  cache('shell1', 'widow', 10000, 40500, "THE ELDEST'S SHELL", ['A shell, big as a helmet, worn smooth. Inside it, someone scratched a tally and a small face.'], { after: ['vael'], gives: { shell: 1 }, look: 'shell', hint: "FIND THE ELDEST SON'S SHELL ON THE COAST" }),
  cache('shell2', 'widow', 10500, 58500, "THE MIDDLE SON'S SHELL", ['A shell bleached white, with a hole worn through it by a long cord. Carried a long way, then set down carefully.'], { after: ['vael'], gives: { shell: 1 }, look: 'shell', hint: "FIND THE MIDDLE SON'S SHELL ON THE LAST STEPS" }),
  cache('shell3', 'widow', 28500, 38500, "THE YOUNGEST'S SHELL", ['A tiny shell on a ribbon. Left in the Marrow Deep, where the sand sings, as if its owner stopped to listen and never left.'], { after: ['vael'], gives: { shell: 1 }, look: 'shell', hint: "FIND THE YOUNGEST SON'S SHELL IN THE MARROW DEEP" }),
  rite('grave', 'widow', 18000, 50500, 'THE EMPTY GRAVE', ['You lay the three shells in the sand and the sand closes over them gently, like a hand.'], { after: ['shell1', 'shell2', 'shell3'], need: { shell: 3 }, hold: 200, look: 'grave', hint: 'BURY THE SHELLS AT THE GRAVE (HOLD E)', msg: 'THE GRAVE IS FILLED' }),
  npc('vael2', 'widow', 15500, 46100, 'WIDOW VAEL', [
    'Vael stands up for the first time. She presses a long, hollow bone into your hand.',
    '"It was my eldestâ€™s. He sang. The Last Choir will answer to it, or so the old songs say. Go. Sing something for them."',
  ], { after: ['grave'], gives: { songbone: 1 }, look: 'mourner', hint: 'GO BACK TO WIDOW VAEL', again: ['"Sing something good."'] }),

  // ---- the castaway of the isles ----
  npc('obo', 'cast', 82000, 48000, 'CASTAWAY OBO', [
    'A scrap of a Lacunari in a coat made of sails sits inside a ring of stones, counting them over.',
    '"Eleven. Always eleven. There were twelve." He looks up. "My lens is gone: the glass one, for the star-stone. Find me two flasks of soul oil, out on the isles, and I will grind you another."',
  ], { look: 'castaway', hint: 'TALK TO CASTAWAY OBO ON THE KNUCKLE ISLES', again: ['"Eleven. Still eleven."'] }),
  cache('oil1', 'cast', 86000, 52500, 'A FLASK OF SOUL OIL', ['A stoppered flask of thick, pale oil, set carefully in a bone cradle. It glows when you hold it.'], { after: ['obo'], gives: { oil: 1 }, look: 'flask', hint: 'FIND THE FIRST FLASK OF SOUL OIL ON THE ISLES' }),
  cache('oil2', 'cast', 88500, 47000, 'A FLASK OF SOUL OIL', ['A flask, somewhat chewed. Whatever chewed it has gone off to be sick somewhere.'], { after: ['obo'], gives: { oil: 1 }, look: 'flask', hint: 'FIND THE SECOND FLASK OF SOUL OIL ON THE ISLES' }),
  npc('obo2', 'cast', 82000, 48600, 'CASTAWAY OBO', [
    'Obo grinds and polishes with a bone and the oil, muttering numbers. Then he holds up a round of clear glass, perfectly made.',
    '"Twelve," he says, to nobody. "It was twelve all along. I miscounted." He gives you the lens.',
  ], { after: ['oil1', 'oil2'], need: { oil: 2 }, gives: { lens: 1 }, look: 'castaway', hint: 'BRING THE OIL BACK TO OBO' }),
  read('star', 'cast', 90500, 55000, 'THE STAR-STONE', ['You hold the lens up to the old stone and it shows, in a ring of tiny lit dots, a map of the whole planet with seven roads and the lamps along them. One road is still dark: the one that leads to the Choir.'], { after: ['obo2'], need: { lens: 1 }, look: 'starstone', hint: 'LOOK THROUGH THE LENS AT THE STAR-STONE' }),

  // ---- the cartographer's scraps ----
  npc('cart', 'map', 38200, 26200, 'THE LAST CARTOGRAPHER', [
    'A Lacunari sits in a tent of mapskins, inking a map of a coast that does not look like any coast you have seen.',
    '"I have mapped everything from memory and everything is wrong. Bring me my five true scraps, drawn on the spot by other hands. Gravebell Shelf, Quiet Shelf, the Reach, the Widowâ€™s Coast, the Isles. Then I will put it right."',
  ], { look: 'scribe', hint: 'TALK TO THE LAST CARTOGRAPHER', again: ['"Five scraps. I will sort out the sea afterwards."'] }),
  cache('scrap1', 'map', 33500, 19000, 'A MAP SCRAP', ['A scrap of hide with the Gravebell Shelf drawn on it, and a cheerful little skull marking something.'], { after: ['cart'], gives: { scrap: 1 }, look: 'scrap', hint: 'FIND THE SCRAP ON THE GRAVEBELL SHELF' }),
  cache('scrap2', 'map', 50500, 27500, 'A MAP SCRAP', ['A scrap of hide with the Quiet Shelf. In the corner someone drew a tiny lamp and wrote: HERE, SOMEDAY.'], { after: ['cart'], gives: { scrap: 1 }, look: 'scrap', hint: 'FIND THE SCRAP ON THE QUIET SHELF' }),
  cache('scrap3', 'map', 52000, 41500, 'A MAP SCRAP', ['A scrap of hide with the bluesand Reach, and the shoreline drawn twice, once where it was and once where it is.'], { after: ['cart'], gives: { scrap: 1 }, look: 'scrap', hint: 'FIND THE SCRAP ON THE BLUESAND REACH' }),
  cache('scrap4', 'map', 25500, 48500, 'A MAP SCRAP', ['A scrap of hide showing the Widowâ€™s Coast, with a path drawn very neatly and then crossed out.'], { after: ['cart'], gives: { scrap: 1 }, look: 'scrap', hint: "FIND THE SCRAP ON THE WIDOW'S COAST" }),
  cache('scrap5', 'map', 79000, 57500, 'A MAP SCRAP', ['A scrap of hide with the Isles: eleven dots in a ring and a twelfth drawn in later, in a different ink.'], { after: ['cart'], gives: { scrap: 1 }, look: 'scrap', hint: 'FIND THE SCRAP ON THE KNUCKLE ISLES' }),
  npc('cart2', 'map', 38200, 26800, 'THE LAST CARTOGRAPHER', [
    'The Cartographer lays the five scraps down, edge to edge, and for a long time says nothing.',
    '"The sea is where I put the land. The land is where I put the sea." He tears up his old map without ceremony. "Thank you. Here: THE BONE ATLAS, truly drawn. It knows every road, and the one that matters."',
  ], { after: ['scrap1', 'scrap2', 'scrap3', 'scrap4', 'scrap5'], need: { scrap: 5 }, gives: { atlas: 1 }, look: 'scribe', hint: 'BRING THE FIVE SCRAPS TO THE CARTOGRAPHER' }),

  // ---- the relics: two in every land ----
  relic('r1', 58000, 7000, 1), relic('r2', 73500, 14500, 2),
  relic('r3', 27500, 13500, 3), relic('r4', 45500, 18500, 4),
  relic('r5', 39500, 31500, 5), relic('r6', 52500, 32500, 6),
  relic('r7', 38500, 33000, 7), relic('r8', 29000, 34500, 8),
  relic('r9', 52500, 40500, 9), relic('r10', 66500, 48500, 10),
  relic('r11', 78500, 50500, 11), relic('r12', 91500, 45500, 12),
  relic('r13', 12000, 49500, 13), relic('r14', 28500, 41000, 14),
  relic('r15', 6500, 55500, 15), relic('r16', 18500, 60500, 16),

  // ---- the five trials ----
  T('trialA', 'trial', 'trial', 41000, 15000, "THE BELLWARD'S TRIAL", ['The bell on the shelf has no clapper, but it rings anyway, and what it rings is a floor of bone that tries to hit you. You stand, at the end, in the quiet after it.', 'On the bellâ€™s rim, in a Lacunari hand: THE GRAVEBELL CLAPPER IS YOURS.'], { level: 2, r: 440, after: ['lamp3'], gives: { clapper: 1 }, hint: "FACE THE BELLWARD'S TRIAL ON THE GRAVEBELL SHELF", look: 'trial' }),
  T('trialB', 'trial', 'trial', 56500, 50000, "THE TIDE-SINGER'S TRIAL", ['The sea sings the arena up out of the shore. Rings of acid, rain from nowhere, a beam that sweeps like a lighthouse with a grudge. At the end the song stops, and the shore is dry.'], { level: 3, r: 460, after: ['hold'], hint: "FACE THE TIDE-SINGER'S TRIAL ON THE BLUESAND REACH", look: 'trial' }),
  T('trialC', 'trial', 'trial', 22000, 43500, "THE EMPTY CRADLE", ['The cradle rocks itself, and the floor with it. When you hold the core it is warm and light as a child. You put it down very gently.'], { level: 3, r: 460, after: ['vael2'], hint: 'FACE THE EMPTY CRADLE ON THE WIDOWâ€™S COAST', look: 'trial' }),
  T('trialD', 'trial', 'trial', 84000, 58500, "THE KNUCKLE KING'S TRIAL", ['The King is only a hand: a great pale fist of bone coming up through the sand, again and again. Between its blows you hold the core, and it opens its fingers.'], { level: 4, r: 480, after: ['star'], hint: "FACE THE KNUCKLE KING'S TRIAL ON THE ISLES", look: 'trial' }),
  T('trialE', 'trial', 'trial', 29500, 31000, 'THE LAST CHOIR', ['The Last Choir stands up out of the Marrow Deep, a ring of a thousand mouths, and sings the floor to pieces. You hold the core through the last verse.', 'It goes quiet. Then, very softly, as if it had been waiting a long time for a listener, it begins to sing the lamps.'], { level: 5, r: 520, after: ['seal', 'trialA', 'trialB', 'trialC', 'trialD', 'cart2', 'ixa2'], hint: 'FACE THE LAST CHOIR IN THE MARROW DEEP', look: 'trial', hold: 200 }),
];

// ---- creatures ----
export const MOBS = [
  { id: 'm1', kind: 'lurker', at: 'wick3', off: [260, 160] },
  { id: 'm2', kind: 'lurker', at: 'wick1', off: [-240, 120] },
  { id: 'm3', kind: 'orbiter', at: 'lamp2', off: [0, 0], r: 230, ph: 0 },
  { id: 'm4', kind: 'charger', at: 'log1', off: [340, -80] },
  { id: 'm5', kind: 'charger', at: 'tab2', off: [-300, 160] },
  { id: 'm6', kind: 'spitter', at: 'oil2', off: [260, 0] },
  { id: 'm7', kind: 'lurker', at: 'oil1', off: [-300, 100] },
  { id: 'm8', kind: 'orbiter', at: 'shell2', off: [0, 0], r: 200, ph: 2 },
  { id: 'm9', kind: 'charger', at: 'shell1', off: [300, 120] },
  { id: 'm10', kind: 'spitter', at: 'scrap5', off: [-240, 100] },
  { id: 'm11', kind: 'lurker', at: 'r11', off: [220, 0] },
  { id: 'm12', kind: 'orbiter', at: 'seal', off: [0, 0], r: 420, ph: 1 },
  { id: 'm13', kind: 'drifter', at: 'ixa', off: [300, 200] },
  { id: 'm14', kind: 'drifter', at: 'pell', off: [-260, 140] },
  { id: 'm15', kind: 'charger', at: 'r7', off: [300, 0] },
  { id: 'm16', kind: 'lurker', at: 'r13', off: [-260, 120] },
  { id: 'm17', kind: 'spitter', at: 'r9', off: [240, 0] },
  { id: 'm18', kind: 'lurker', at: 'r2', off: [220, 100] },
];

export const DEF = {
  key: 'Osseon', city: CITY, mapW: 96000, mapH: 64000, regions: REGIONS, things: THINGS, chains: CHAINS, mobs: MOBS, items: ITEMS,
  probe: ws => ({ ...ws, checkedIn: false }), trialMusic: 'osseon_boss',
  pal: { ink: [22, 16, 28], dark: [78, 68, 66], mid: [150, 138, 120], light: [222, 212, 188], glow: [130, 226, 255], warm: [255, 196, 110], skin: [226, 214, 190] },
  people: {
    warden: { robe: [96, 50, 64], trim: [222, 212, 188], head: 'mask', prop: 'lantern' }, sitter: { robe: [60, 90, 110], head: 'hood', sit: true, prop: 'rod' },
    mourner: { robe: [70, 70, 84], head: 'hood', sit: true }, castaway: { robe: [140, 120, 80], head: 'bob', hair: [200, 190, 170] }, scribe: { robe: [110, 86, 60], head: 'bob', prop: 'book' },
    keeper: { robe: [120, 90, 70], trim: [222, 212, 188], head: 'mask', prop: 'lantern' }, npc: { robe: [90, 80, 100], head: 'hood' },
  },
};
export const withBoneRoads = withQuest(DEF);
