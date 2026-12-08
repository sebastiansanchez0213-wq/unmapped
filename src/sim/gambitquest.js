import { withQuest, make, relicSet } from './questkit.js';

// GAMBIT, the second round: THE LONG GAME. Eight new lands across the black and cream board, six chains of errands,
// sixteen lost pieces and five trials named for the pieces. All spots below are in squares (240 px), then snapped to
// clear ground by the kit.

const S = 240;
const sq = (x, y) => [x * S + 120, y * S + 130];
const box = (x0, y0, x1, y1) => [x0 * S, y0 * S, x1 * S, y1 * S];
const T = (id, kind, chain, tx, ty, name, text, o) => { const [x, y] = sq(tx, ty); return make(id, kind, chain, x, y, name, text, o); };
const npc = (id, chain, tx, ty, name, text, o) => T(id, 'npc', chain, tx, ty, name, text, o);
const cache = (id, chain, tx, ty, name, text, o) => T(id, 'cache', chain, tx, ty, name, text, o);
const read = (id, chain, tx, ty, name, text, o) => T(id, 'read', chain, tx, ty, name, text, o);
const rite = (id, chain, tx, ty, name, text, o) => T(id, 'rite', chain, tx, ty, name, text, o);

export const REGIONS = [
  { name: 'THE PAWN FARMS', box: box(38, 78, 82, 96), stops: [sq(50, 84)] },
  { name: 'THE WAR ROAD', box: box(66, 56, 96, 78), stops: [sq(80, 69)] },
  { name: 'THE STABLE MEADOWS', box: box(8, 36, 36, 70), stops: [sq(22, 48)] },
  { name: 'THE ROOK TOWERS', box: box(100, 30, 142, 62), stops: [sq(121, 50)] },
  { name: 'THE HEDGE ORCHARD', box: box(20, 96, 50, 126), stops: [sq(33, 108)] },
  { name: 'THE MIRROR SHORE', box: box(200, 40, 236, 80), stops: [sq(214, 60)] },
  { name: 'THE LONG DUNES', box: box(200, 130, 240, 166), stops: [sq(214, 146)] },
  { name: 'THE SHATTERED FILE', box: box(140, 156, 180, 184), stops: [sq(160, 172)] },
];

export const ITEMS = {
  banner: 'BLACK BANNER', pin: 'RANK PIN', note: 'CHESS PROBLEM', study: 'THE LONG STUDY', seal: 'CASTLING SEAL', token: 'ARBITER TOKEN', timer: 'SILVER CLOCK',
  step: 'PAWN STEP', crown: 'SMALL CROWN', piece: 'LOST PIECE',
};

export const CHAINS = [
  { id: 'march', name: 'THE MARCHING ORDERS' },
  { id: 'order', name: 'THE ORDER OF PIECES' },
  { id: 'clock', name: "THE ARBITER'S CLOCK" },
  { id: 'study', name: "THE PROBLEM-SETTER'S STUDIES" },
  { id: 'promo', name: 'THE PAWN WHO WALKED' },
  { id: 'piece', name: 'LOST PIECES', relics: true },
  { id: 'trial', name: 'THE FIVE TRIALS' },
];

const LINES = [
  'A white bishop, chipped at the mitre, lying on its side as if it had fallen asleep mid-sermon.',
  'A black knight carved with a worried expression. It has been carried in a pocket for a very long time.',
  'A pawn with no base, only a point. It stands anyway, if you set it down gently.',
  'A rook made from a single stone, cold and heavy. It is the shape of every wall that was never breached.',
  'A queen, small, cream-coloured, with one earring broken off. Somebody has glued it back, badly, with love.',
  'A king in two halves, held together with a rubber band. It does not look any the worse for it.',
  'A tiny black pawn, stamped under its foot: FIRST MOVE. It is slightly warm.',
  'A white pawn, scratched all over with tallies. It was the last piece on a board for a very long game.',
];

export const THINGS = [
  // ---- the marching orders: three banners, three poles ----
  npc('serg', 'march', 53, 82, 'SERGEANT OF PAWNS', [
    'A broad figure in a cream tabard stands rigid beside an empty flagpole, one eye on the road and the other, somehow, on you.',
    '"The army has no colours. We lost them, one banner at a time, when the board went quiet. Three are out there, and three poles wait for them: the Farms, the War Road, the Towers. Plant them, and the pawns will have something to march behind."',
  ], { look: 'sergeant', hint: 'TALK TO THE SERGEANT OF PAWNS ON THE PAWN FARMS', again: ['"Three banners. Three poles. Say it again until it is done."'] }),
  cache('bn1', 'march', 44, 90, 'A BLACK BANNER', ['A black banner rolled tight round a spear, stiff with weather. The cream thread of a single pawn is stitched on it.'], { after: ['serg'], gives: { banner: 1 }, look: 'banner', hint: 'FIND THE FIRST BANNER ON THE PAWN FARMS' }),
  cache('bn2', 'march', 25, 50, 'A BLACK BANNER', ['A banner, folded very neat, and left on a milestone like something put down for a moment.'], { after: ['serg'], gives: { banner: 1 }, look: 'banner', hint: 'FIND THE SECOND BANNER IN THE STABLE MEADOWS' }),
  cache('bn3', 'march', 33, 108, 'A BLACK BANNER', ['A banner snagged in a hedge, flapping very slightly, with no wind to flap it.'], { after: ['serg'], gives: { banner: 1 }, look: 'banner', hint: 'FIND THE THIRD BANNER IN THE HEDGE ORCHARD' }),
  rite('pl1', 'march', 58, 88, 'THE FIRST POLE', ['The banner climbs, catches nothing, and hangs there looking ready. Somewhere nearby a drum is struck once.'], { after: ['bn1'], need: { banner: 1 }, hold: 160, look: 'pole', hint: 'RAISE THE FIRST BANNER ON THE PAWN FARMS (HOLD E)', msg: 'THE FIRST BANNER FLIES' }),
  rite('pl2', 'march', 82, 69, 'THE SECOND POLE', ['Two banners, a long way apart, and the drum answers itself.'], { after: ['bn2', 'pl1'], need: { banner: 1 }, hold: 160, look: 'pole', hint: 'RAISE THE SECOND BANNER ON THE WAR ROAD (HOLD E)', msg: 'THE SECOND BANNER FLIES' }),
  rite('pl3', 'march', 121, 52, 'THE THIRD POLE', ['The third banner takes the wind at last, and the whole length of the road is, for a moment, an army.'], { after: ['bn3', 'pl2'], need: { banner: 1 }, hold: 160, look: 'pole', hint: 'RAISE THE THIRD BANNER IN THE ROOK TOWERS (HOLD E)', msg: 'THE THIRD BANNER FLIES' }),
  npc('serg2', 'march', 53, 83, 'SERGEANT OF PAWNS', [
    'The Sergeant has not moved, but there is something different about the way they are standing. They are standing at ease.',
    '"I have not been at ease since the first move. Take this. A rank pin, for what it is worth. Wear it where the King can see."',
  ], { after: ['pl3'], gives: { pin: 1 }, look: 'sergeant', hint: 'GO BACK TO THE SERGEANT OF PAWNS', again: ['"At ease. Do not tell anyone I said so."'] }),

  // ---- the order of pieces: three tablets, four pillars ----
  read('tb1', 'order', 22, 52, 'A TABLET OF STONE', ['Cut into the stone, in square capitals: THE ROOK STANDS BEFORE THE KNIGHT.', 'Underneath, in a neater hand: "(IT GUARDS THE CORNER; THE KNIGHT GOES EVERYWHERE ELSE.)"'], { look: 'tablet', hint: 'READ THE TABLET IN THE STABLE MEADOWS' }),
  read('tb2', 'order', 34, 106, 'A TABLET OF STONE', ['Cut into the stone: THE KNIGHT STANDS BEFORE THE BISHOP.', 'Someone has drawn a small horse and a small hat, and an arrow between them.'], { look: 'tablet', hint: 'READ THE TABLET IN THE HEDGE ORCHARD' }),
  read('tb3', 'order', 214, 64, 'A TABLET OF STONE', ['Cut into the stone: THE BISHOP STANDS BEFORE THE QUEEN, AND THE QUEEN STANDS LAST.', 'So the four are: ROOK, KNIGHT, BISHOP, QUEEN, in that order.'], { look: 'tablet', hint: 'READ THE TABLET ON THE MIRROR SHORE' }),
  T('pr', 'pillar', 'order', 119, 47, 'THE ROOK PILLAR', ['The rook pillar lights, a hard cream.'], { chain: 'order', group: 'pieces', seq: 0, rune: 0, after: ['tb1', 'tb2', 'tb3'], hint: 'LIGHT THE FOUR PILLARS IN THE ROOK TOWERS, IN THE ORDER THE TABLETS GIVE', solved: 'ALL FOUR BURN. THE CASTLING SEAL SLIDES OUT OF THE PLINTH.' }),
  T('pn', 'pillar', 'order', 122, 47, 'THE KNIGHT PILLAR', ['The knight pillar lights, a low gold.'], { group: 'pieces', seq: 1, rune: 1, after: ['tb1', 'tb2', 'tb3'], solved: 'ALL FOUR BURN. THE CASTLING SEAL SLIDES OUT OF THE PLINTH.' }),
  T('pb', 'pillar', 'order', 119, 50, 'THE BISHOP PILLAR', ['The bishop pillar lights, a pale violet.'], { group: 'pieces', seq: 2, rune: 2, after: ['tb1', 'tb2', 'tb3'], solved: 'ALL FOUR BURN. THE CASTLING SEAL SLIDES OUT OF THE PLINTH.' }),
  T('pq', 'pillar', 'order', 122, 50, 'THE QUEEN PILLAR', ['The queen pillar lights, a deep blue.'], { group: 'pieces', seq: 3, rune: 3, after: ['tb1', 'tb2', 'tb3'], solved: 'ALL FOUR BURN. THE CASTLING SEAL SLIDES OUT OF THE PLINTH.' }),
  cache('seal', 'order', 121, 49, 'THE PLINTH', ['Between the pillars the plinth slides open on a shallow drawer: THE CASTLING SEAL, a disc of black stone with a king and a rook swapping places on its face.'], { after: ['pr', 'pn', 'pb', 'pq'], gives: { seal: 1 }, look: 'altar', hint: 'OPEN THE PLINTH' }),

  // ---- the arbiter's clock ----
  npc('arb', 'clock', 36, 110, 'THE LOST ARBITER', [
    'A figure in a striped shirt with a whistle round their neck keeps raising a hand and then forgetting what for.',
    '"Time! Somebody call time! It is the clock, my clock, it has gone missing and I cannot call a game without it. Three tokens I need: one near the King, one in the Files, one in the Shattered Rank. Then we can start the clock."',
  ], { look: 'arbiter', hint: 'TALK TO THE LOST ARBITER IN THE HEDGE ORCHARD', again: ['"Three tokens. Then TIME!"'] }),
  cache('tk1', 'clock', 60, 52, 'AN ARBITER TOKEN', ['A brass token stamped with a tiny hourglass, set squarely on a flagstone as if it had been placed by a very exact person.'], { after: ['arb'], gives: { token: 1 }, look: 'token', hint: 'FIND THE FIRST TOKEN NORTH OF THE KING' }),
  cache('tk2', 'clock', 140, 38, 'AN ARBITER TOKEN', ['A token on the edge of a file, balanced so exactly that you think twice about picking it up.'], { after: ['arb'], gives: { token: 1 }, look: 'token', hint: 'FIND THE SECOND TOKEN IN THE FILES' }),
  cache('tk3', 'clock', 160, 168, 'AN ARBITER TOKEN', ['A token in a crack in the broken board, singing very quietly of overtime.'], { after: ['arb'], gives: { token: 1 }, look: 'token', hint: 'FIND THE THIRD TOKEN IN THE SHATTERED RANK' }),
  rite('start', 'clock', 36, 114, 'THE ARBITER\'S TABLE', ['The three tokens click into the three slots. A silver clock rises out of the table, ticks once, and starts to count both sides at once.'], { after: ['tk1', 'tk2', 'tk3'], need: { token: 3 }, hold: 220, look: 'clock', hint: "START THE ARBITER'S CLOCK (HOLD E)", msg: 'THE CLOCK RUNS' }),
  cache('timer', 'clock', 37, 113, 'THE SILVER CLOCK', ['The clock lifts out easily, two faces back to back, one black, one cream. Both are exactly on time.'], { after: ['start'], gives: { timer: 1 }, look: 'chest', hint: 'TAKE THE SILVER CLOCK' }),

  // ---- the problem-setter's studies ----
  npc('setter', 'study', 79, 70, 'THE PROBLEM-SETTER', [
    'A thin figure sits cross-legged on the road with a board balanced on their knees, setting up a position and then, very carefully, scattering it.',
    '"I make problems. White to move, mate in four. The trouble is the problems stop when I do. Four were pinned to the winds, one on the Towers, one on the board that burns, one on the Files, one in the Gardens. Find them and I will make the study complete."',
  ], { look: 'setter', hint: 'TALK TO THE PROBLEM-SETTER ON THE WAR ROAD', again: ['"Mate in four. Always mate in four."'] }),
  read('pc1', 'study', 98, 25, 'A CHESS PROBLEM', ['A card pinned to a post: WHITE: KING ON E1, ROOK ON A7. BLACK: KING ON H8. MATE IN TWO. In a small hand: "SORRY, THIS ONE IS EASY."'], { after: ['setter'], gives: { note: 1 }, look: 'card', hint: 'FIND THE FIRST PROBLEM IN THE BLACK MANSION GROUNDS' }),
  read('pc2', 'study', 132, 98, 'A CHESS PROBLEM', ['A card in a crack: WHITE TO PLAY AND WIN. Below it, someone has written "PLAY THE QUIET MOVE" and underlined QUIET three times.'], { after: ['setter'], gives: { note: 1 }, look: 'card', hint: 'FIND THE SECOND PROBLEM IN THE ENDGAME FIELDS' }),
  read('pc3', 'study', 196, 18, 'A CHESS PROBLEM', ['A card on a file-stone: A POSITION IN WHICH EVERY MOVE MAKES THINGS WORSE. In the margin: "ZUGZWANG, MY OLD FRIEND."'], { after: ['setter'], gives: { note: 1 }, look: 'card', hint: 'FIND THE THIRD PROBLEM IN THE FAR FILES' }),
  read('pc4', 'study', 30, 158, 'A CHESS PROBLEM', ['A card in a topiary bird: A KNIGHT, A KING AND A LONG WALK. NO SOLUTION GIVEN. IT IS BETTER THAT WAY.'], { after: ['setter'], gives: { note: 1 }, look: 'card', hint: 'FIND THE FOURTH PROBLEM IN THE LOWER GARDENS' }),
  npc('setter2', 'study', 80, 70, 'THE PROBLEM-SETTER', [
    'The Problem-Setter lays the four cards in a row and moves a single piece four times, very fast, and sets it down. Mate.',
    '"Mate in four, as promised. Here: THE LONG STUDY, all four, bound. Whoever solves it is a better player than I am."',
  ], { after: ['pc1', 'pc2', 'pc3', 'pc4'], need: { note: 4 }, gives: { study: 1 }, look: 'setter', hint: 'BRING THE FOUR PROBLEMS TO THE PROBLEM-SETTER', again: ['"Mate. Mate. Mate. Mate."'] }),

  // ---- the pawn who walked ----
  npc('lone', 'promo', 214, 62, 'THE LONE PAWN', [
    'A small black pawn in a cream scarf stands at the very edge of a still pond, looking at the far shore as if it were a rank.',
    '"I was sent to the eighth square. I have been walking since. Three steps are missing from my road: one at the Shore, one on the Dunes road, one by the Dunes themselves. Find them, and I will go the rest of the way."',
  ], { look: 'pawn', hint: 'TALK TO THE LONE PAWN ON THE MIRROR SHORE', again: ['"Eight squares. I count them every night."'] }),
  cache('sp1', 'promo', 200, 70, 'A PAWN STEP', ['A square of black marble set in the shore, worn exactly the width of a small foot.'], { after: ['lone'], gives: { step: 1 }, look: 'step', hint: 'FIND THE FIRST STEP ON THE MIRROR SHORE' }),
  cache('sp2', 'promo', 214, 100, 'A PAWN STEP', ['A square of cream marble in the middle of the road, surrounded by the footprints of something that went round it.'], { after: ['lone'], gives: { step: 1 }, look: 'step', hint: 'FIND THE SECOND STEP ON THE DUNES ROAD' }),
  cache('sp3', 'promo', 212, 138, 'A PAWN STEP', ['A square of marble half sunk in sand. When you pick it up the sand beneath is perfectly clean.'], { after: ['lone'], gives: { step: 1 }, look: 'step', hint: 'FIND THE THIRD STEP IN THE LONG DUNES' }),
  rite('promo', 'promo', 214, 148, 'THE EIGHTH SQUARE', ['The three steps fit. A long diagonal of light runs up the dune, and at the end of it a small stone throne appears, no bigger than a chair.'], { after: ['sp1', 'sp2', 'sp3'], need: { step: 3 }, hold: 240, look: 'throne', hint: 'LAY THE THREE STEPS AT THE EIGHTH SQUARE (HOLD E)', msg: 'THE EIGHTH SQUARE IS LAID' }),
  npc('lone2', 'promo', 214, 150, 'THE QUEEN-TO-BE', [
    'The Lone Pawn has gone. In its place, standing on the throne with great dignity, is a very small queen in a cream scarf.',
    '"I walked," she says. "That is all it takes. Take this: a small crown. It is no use, but one day someone will ask you what a pawn can become."',
  ], { after: ['promo'], gives: { crown: 1 }, look: 'queen', hint: 'GO TO THE EIGHTH SQUARE', again: ['"Queen. How strange it is."'] }),

  // ---- the lost pieces ----
  ...relicSet('piece', 'p', 'LOST PIECE', [
    [46, 70], [70, 64], [14, 58], [26, 40], [64, 48], [88, 70], [104, 48], [98, 34],
    [128, 56], [150, 30], [40, 100], [24, 92], [130, 96], [160, 180], [210, 142], [214, 84],
  ].map(([x, y]) => sq(x, y)), LINES, 'piece'),

  // ---- the five trials, one for each piece ----
  T('trialA', 'trial', 'trial', 44, 92, "THE PAWN'S GAUNTLET", ['The field fills with a rain of small black squares and a row of pawns marching, one step at a time, straight at you. You hold the line, and the pawns, politely, go round.', 'On the board, in cream: THE FIRST MOVE IS YOURS.'], { level: 2, r: 440, after: ['serg2'], hint: "FACE THE PAWN'S GAUNTLET ON THE PAWN FARMS", look: 'trial' }),
  T('trialB', 'trial', 'trial', 22, 44, "THE KNIGHT'S LEAP", ['The knight does not walk, it arrives. Rings drop where you stood and the floor lights in L-shaped steps. When you hold the core, the knight bows its long head.'], { level: 3, r: 460, after: ['setter2'], hint: "FACE THE KNIGHT'S LEAP IN THE STABLE MEADOWS", look: 'trial' }),
  T('trialC', 'trial', 'trial', 36, 118, "THE BISHOP'S DIAGONAL", ['The bishop sees only diagonals, and so does the floor. A great beam sweeps across the board along one long line and then another; you stand between them.'], { level: 3, r: 460, after: ['timer'], hint: "FACE THE BISHOP'S DIAGONAL IN THE HEDGE ORCHARD", look: 'trial' }),
  T('trialD', 'trial', 'trial', 150, 44, "THE ROOK'S FILE", ['The Rook comes down the open file like a falling wall, again and again, and between each fall you cross to the other side and hold the core.'], { level: 4, r: 480, after: ['seal'], hint: "FACE THE ROOK'S FILE IN THE FILES", look: 'trial' }),
  T('trialE', 'trial', 'trial', 60, 62, "THE QUEEN'S GAMBIT", ['The Queen offers you everything: rain, rings, beams, orbs, all at once, and then, when you have held the core through it, she offers you a draw. You decline. She smiles for the first time.', 'It goes quiet. A very long game ends, and nobody has lost it.'], { level: 5, r: 520, after: ['seal', 'trialA', 'trialB', 'trialC', 'trialD', 'lone2', 'study', 'serg2', 'setter2'].filter(a => a !== 'study'), hint: "FACE THE QUEEN'S GAMBIT NORTH OF THE KING", look: 'trial', hold: 200 }),
];

export const MOBS = [
  { id: 'm1', kind: 'lurker', at: 'bn1', off: [260, 160] },
  { id: 'm2', kind: 'lurker', at: 'bn2', off: [-240, 120] },
  { id: 'm3', kind: 'orbiter', at: 'pl2', off: [0, 0], r: 230, ph: 0 },
  { id: 'm4', kind: 'charger', at: 'tk1', off: [340, -80] },
  { id: 'm5', kind: 'charger', at: 'tk2', off: [-300, 160] },
  { id: 'm6', kind: 'spitter', at: 'pc2', off: [260, 0] },
  { id: 'm7', kind: 'lurker', at: 'sp2', off: [-300, 100] },
  { id: 'm8', kind: 'orbiter', at: 'seal', off: [0, 0], r: 420, ph: 2 },
  { id: 'm9', kind: 'charger', at: 'sp3', off: [300, 120] },
  { id: 'm10', kind: 'spitter', at: 'tk3', off: [-240, 100] },
  { id: 'm11', kind: 'lurker', at: 'p11', off: [220, 0] },
  { id: 'm12', kind: 'orbiter', at: 'pc3', off: [0, 0], r: 260, ph: 1 },
  { id: 'm13', kind: 'drifter', at: 'serg', off: [300, 200] },
  { id: 'm14', kind: 'drifter', at: 'lone', off: [-260, 140] },
  { id: 'm15', kind: 'charger', at: 'p7', off: [300, 0] },
  { id: 'm16', kind: 'lurker', at: 'p13', off: [-260, 120] },
  { id: 'm17', kind: 'spitter', at: 'p9', off: [240, 0] },
  { id: 'm18', kind: 'lurker', at: 'pc4', off: [220, 100] },
];

export const DEF = {
  key: 'Gambit', mapW: 260 * S, mapH: 190 * S, regions: REGIONS, things: THINGS, chains: CHAINS, mobs: MOBS, items: ITEMS,
  probe: ws => ({ ...ws }), trialMusic: 'gambit_duel',
  pal: { ink: [14, 14, 18], dark: [58, 58, 66], mid: [150, 144, 130], light: [238, 228, 202], glow: [255, 238, 170], warm: [226, 196, 120], skin: [238, 228, 202] },
  people: {
    sergeant: { robe: [226, 214, 186], trim: [14, 14, 18], head: 'visor', prop: 'staff' }, arbiter: { robe: [40, 40, 48], trim: [238, 228, 202], head: 'dial', prop: 'book' },
    setter: { robe: [58, 58, 66], trim: [238, 228, 202], head: 'bob', hair: [20, 20, 24], sit: true, prop: 'book' }, pawn: { robe: [24, 24, 30], trim: [238, 228, 202], head: 'mask' },
    queen: { robe: [238, 228, 202], trim: [14, 14, 18], head: 'crown' }, npc: { robe: [80, 80, 88], head: 'hood' },
  },
};
export const withLongGame = withQuest(DEF);
