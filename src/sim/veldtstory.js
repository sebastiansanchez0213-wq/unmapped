// The town's story, one plain step at a time: what the notepad says, where it is, and the short scene that shows what is
// wrong and what to do about it. No arrows: a thread on the ground runs from each place to the next.

import { MARKS, BRAZIERS, SITE, PEN, STRING, WOOD_ONLY, on } from './veldtmap.js';
import { byId } from './veldttown.js';
import { way } from './veldtway.js';

export const [GATE, WELL, PLATES, DOORS, HINGE, ROPES, FIRE, GOATS, RACE, MARIONETTE, CELLAR, MILL, DYES, FIVE, MASK, GUARDS, ROOFS_, PLANKS, TOWER, STORE, BELL, HALL, MASTER, DONE] = Array.from({ length: 24 }, (_, i) => i);
/** The quarter a step belongs to: 0 gate, 1 wool, 2 dye, 3 loom, 4 the night. */
export const partOf = s => (s <= HINGE ? 0 : s <= MARIONETTE ? 1 : s <= MASK ? 2 : s <= STORE ? 3 : 4);
export const QNAME = ['gate', 'wool', 'dye', 'loom'], PART = ['WOOD QUARTER', 'BAND QUARTER', 'PAINT QUARTER', 'COSTUME QUARTER'];
/** The first step of each part, and the step that sets each quarter free (four gates). */
export const FIRST = [GATE, ROPES, CELLAR, GUARDS, BELL], LEADER = [HINGE, MARIONETTE, MASK, STORE];
/** Steps of a quarter that is put away are passed over: the next step there is, from s on. (The bell house stands in the costume quarter.) */
export const passed = s => (QNAME[partOf(s)] ? !on(QNAME[partOf(s)]) : s === BELL && !on('loom'));
export const landed = s => { while (passed(s)) s++; return s; };
export const TOOL = ['THE SHEARS', 'THE LAMP', 'THE MASK', 'THE NEEDLE AND THREAD'];

const g = SITE.gate, M = MARKS, mk = byId('market'), c1 = byId('chase1'), tw = byId('tower'), mv = byId('mover'), wv = byId('weaver'), hall = byId('hall'), bell = byId('bell');
/** [what the notepad says, where it is, the scene's two lines] */
export const STEPS = [
  ['CUT TWO STRINGS ON THE TOWN GATE (HOLD E)', [g[0], g[1] + 40], ['THE SHOW THAT NEVER ENDS. ONE HAPPY DAY, OVER AND OVER, FOR NOBODY.', 'EVERY STRING RUNS TO HIM, IN THE GREAT HALL.', 'THE GATE IS TIED SHUT. HOLD E ON A STRING TO CUT IT.']],
  ['TURN THE WINCH AT THE WELL (HOLD E)', [M.well.x, M.well.y + 50], ['WOOD QUARTER. THEY BUILD THE STAGE. IT ALL HANGS IN THE AIR.', 'THREE WINCHES HOLD IT UP. ONE IS AT THE WELL, AND GUARDED.']],
  ['SOUTH SQUARE: STAND ON BOTH PLATES AT ONCE', [M.winch2.x, M.winch2.y + 110], ['HE MADE A DOLL OF YOU. IT COPIES YOUR STEPS.', 'YOU ON ONE PLATE, IT ON THE OTHER. ITS BOX WILL STOP IT.']],
  ['GO THROUGH THE MARKET HALL. IT IS ALL DOORS NOW', [mk.dx, mk.dy + 24], ['THE LAST WINCH IS IN THE MARKET HALL.', 'THE DOORS IN THERE CLAP. RUN BETWEEN CLAPS.']],
  ['GO IN AT THE BIG DOOR. CUT ITS LAST THREE STRINGS', [M.door.x, M.door.y + 44], ['EVERYTHING IS DOWN. ONLY THE BIG DOOR IS STILL TIED SHUT.', 'ITS STRINGS RUN TO THREE WINCHES INSIDE. PRESS E AT THE DOOR.']],
  ['CUT THE THICK ROPES ON THE NORTH BRIDGE', [5305, 4140], ['YOU HAVE THE SHEARS. THICK ROPES ARE NOTHING NOW.', 'OVER THE NORTH BRIDGE THE BAND HAS GONE QUIET.']],
  ['CARRY FIRE FROM THE FORGE TO FIVE BRAZIERS', [M.forge.x + 100, M.forge.y + 40], ['BAND QUARTER. THE WHOLE BAND FROZE IN THE MIDDLE OF A SONG.', 'TAKE FIRE AT THE FORGE. LIGHT FIVE BRAZIERS BEFORE IT GOES OUT.']],
  ['HERD THREE YARNBACKS OVER THE BRIDGE, INTO THE PEN', [PEN.x - 170, PEN.y + 20], ['THREE YARNBACKS THAWED. THEY ATE THE THREE FORGE KEYS.', 'GET BEHIND THEM. THE PEN IS JUST SOUTH OF THE BRIDGE.']],
  ['BEAT THE DOLL OF YOU IN A RACE, FROM THE FORGE', [M.forge.x, M.forge.y + 120], ['THE DOLL OF YOU GRABBED THE KEYS. IT WANTS TO RACE.', 'ONCE ROUND THE BRAZIERS, AND BACK TO THE FORGE. HOLD SHIFT.']],
  ['GO INTO THE FORGE. CUT ITS LAST THREE STRINGS', [M.forge.x, M.forge.y + 44], ['THE KEYS FIT. THE FORGE IS STILL TIED TO THE SHOW.', 'ITS STRINGS ARE TIED TO THREE ANVILS UP IN THE LOFT.']],
  ['TAKE THE LAMP DOWN THE CELLAR, EAST END OF BAND STREET', [M.hatchW.x, M.hatchW.y + 20], ['THE LAMP LIGHTS DARK PLACES.', 'A CELLAR GOES UNDER THE RIVER, TO THE PAINT QUARTER.']],
  ['CUT THREE ROPES ON THE MILL WHEEL', [M.mill.x + 20, M.mill.y + 50], ['PAINT QUARTER. FACES ARE PAINTED HERE. THE PAINT RAN OUT OF EVERYTHING.', 'THE MILL WHEEL PUMPS IT. SOMEBODY TIED THE WHEEL.']],
  ['PAINT SQUARE: DYE THREE CLOTHS', [SITE.dye[0], SITE.dye[1] + 60], ['THE VATS BOIL AGAIN. THREE FLAGS WANT THREE COLOURS.', 'DIP A CLOTH TWICE, ONLY WHILE A VAT IS BRIGHT.']],
  ['MASK SQUARE: FIND THE DOLL THAT MOVES LATE', [M.mask.x, M.mask.y + 150], ['FIVE DOLLS OF YOU. FOUR COPY YOU AT ONCE.', 'WALK ABOUT. PRESS E ON THE ONE THAT IS LATE.']],
  ['GO IN AT THE LONG WALL. CUT ITS LAST THREE STRINGS', [M.mask.x, M.mask.y + 44], ['THE LONG WALL HAS A PAINTED FACE, AND A DOOR IN ITS CHIN.', 'ITS STRINGS ARE TIED TO THREE MIRRORS INSIDE.']],
  ['WEAR THE MASK. WALK PAST THE EAST BRIDGE GUARDS', [8900, 5120], ['WITH THE MASK ON, GUARDS TAKE YOU FOR ONE OF THEM.', 'EVERY BRIDGE IS OPEN TO YOU NOW. GO EAST.']],
  ['COSTUME QUARTER: WEAVE TWO BARE ROOFS AGAIN', [wv.dx + 40, wv.dy + 24], ['COSTUME QUARTER. THE SHOW TOOK THE THREAD OUT OF EVERY ROOF AND EVERY SLEEVE.', 'CLIMB THE LADDER. CARRY THE BRIGHT PATTERN ON.']],
  ['THE HIGH HOUSE: MAKE THE DOLL OF YOU WALK OFF A ROOF', [c1.dx, c1.dy + 14], ['THE DOLL OF YOU STANDS ON THE ROOFS WITH THE TOWER KEY.', 'IT COPIES YOU. FIND STEPS THAT SUIT YOU AND NOT IT.']],
  ['CLIMB THE WATCH-TOWER. FIND THE HOUSE TIED TO THE SKY', [tw.x, tw.y + 24], ['THE LAST STRINGS OF THIS QUARTER HOLD ONE HOUSE.', 'YOU CAN SEE THEM ALL FROM THE WATCH-TOWER.']],
  ['GO INTO THE COSTUME STORE IN THE NORTH. CUT ITS LAST THREE STRINGS', [mv.dx, mv.dy + 14], ['THE COSTUME STORE. EVERY COAT OF THE SHOW HANGS IN THERE.', 'ITS STRINGS ARE PINNED TO THREE DUMMIES INSIDE.']],
  ['RING THE BELL HOUSE FOUR TIMES, KNOT LOW', [bell.x + 56, bell.y + 20], ['NIGHT. EVERY THREAD RUNS TO THE GREAT HALL.', 'A HARP OF STRINGS SHUTS IT IN. RING FOR HELP.']],
  ['WALK UP TO THE GREAT HALL', [hall.x, hall.y + 90], ['EVERYBODY YOU FREED CAME, AND PULLED.', 'THE HARP IS DOWN. HE KNOWS YOU ARE HERE.']],
  ['PRESS E AT THE GREAT HALL DOOR. WAKE THE PUPPET MASTER', [hall.x, hall.y + 34], ['', '']],
  ['THE TOWN IS FREE', [hall.x, hall.y + 90], ['', '']],
];
/** Where the scene looks: at the thing, not at its foot. */
const LOOK = { [GATE]: [g[0], g[1] - 60], [WELL]: [M.well.x, M.well.y - 20], [HINGE]: [M.door.x, M.door.y - 60], [FIRE]: [M.forge.x, M.forge.y - 70], [GOATS]: [5290, 3640], [RACE]: [M.forge.x, M.forge.y + 40], [MARIONETTE]: [M.forge.x, M.forge.y - 90], [MILL]: [M.mill.x + 40, M.mill.y - 30], [MASK]: [M.mask.x, M.mask.y - 80], [ROOFS_]: [wv.x, wv.y - 90], [PLANKS]: [c1.x, c1.y - 110], [TOWER]: [tw.x, tw.y - 130], [STORE]: [mv.x, mv.y - 130], [BELL]: [hall.x, hall.y + 60], [HALL]: [hall.x, hall.y + 20] };
export const look = s => LOOK[s] ?? STEPS[s][1];
/** The thread on the ground, from the last place to this one. */
export function route(s) {
  if (s === GATE) return STRING.slice(0, 7).filter(([x]) => x > 0); if (s <= GATE || s > HALL) return null; let k = s - 1; while (k > 0 && passed(k)) k--; let a = STEPS[k][1]; const b = STEPS[s][1];
  if (s === WELL) a = [g[0], g[1] - 20]; if (s === GOATS) return way([5290, 3700], b); if (s === MILL) return way([MARKS.hatchD.x, MARKS.hatchD.y + 30], b); return way(a, b);
}
/** The race: once round the braziers. */
export const LAP = [[5290, 3590], [5000, 3500], [4850, 3410], [4859, 3176], [4910, 2960], [5150, 2790], [5420, 2620], [5560, 2790], [5690, 3010], [5624, 3140], [5624, 3310], [5780, 3380], [5560, 3500], [5290, 3590]];
export const LEG = [[4860, 3400], [4915, 2960], [5420, 2620], [5700, 3010], [5780, 3380]];
/** Names on boards in the streets: the same words as in the notepad. */
export const SIGNS = [
  ['THE WELL', 4500, 5640], ['SOUTH SQUARE', 5230, 7170], ['MARKET HALL', 5230, 5450], ['THE BIG DOOR', 4730, 4970], ['NORTH BRIDGE', 5180, 4330], ['THE PEN', 5470, 4830], ['THE FORGE', 5110, 3560], ['BAND STREET', 6420, 3400], ['THE CELLAR', 6640, 3300], ['THE CELLAR', 7230, 3580], ['THE MILL', 7110, 5060], ['PAINT SQUARE', 7420, 5220], ['MASK SQUARE', 7520, 6260], ['EAST BRIDGE', 8380, 5080], ['COSTUME QUARTER', 9080, 5000], ['THE HIGH HOUSE', 10660, 5660], ['WATCH-TOWER', 9600, 6590], ['COSTUME STORE', 10660, 2950], ['BELL HOUSE', 9260, 5480], ['GREAT HALL', 10180, 5120], ['THE WEAVER', 11060, 5010], ['WOOD QUARTER', 3830, 5520], ['BAND QUARTER', 5180, 3930], ['PAINT QUARTER', 7420, 3560],
].filter(([n]) => !WOOD_ONLY || ['THE WELL', 'SOUTH SQUARE', 'MARKET HALL', 'THE BIG DOOR', 'THE PEN', 'WOOD QUARTER'].includes(n)).concat(WOOD_ONLY ? [['GREAT HALL', 6200, 5640]] : []);
