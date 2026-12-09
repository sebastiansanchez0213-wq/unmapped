import { cityAt, nodesIn, PAD, ASHWRIGHT, DESK, RING } from './osseon.js';

// OSSEON'S CIVILIZATION: twelve districts laid over the whole bone world, walked in this order, one gate and one trial each.
// (The old cities, the nodes to gather and the places of the first story stay as they were; the new streets go round them.)

const COLS = [6000, 27000, 48000, 69000, 90000], ROWS = [6000, 23333, 40667, 58000];
const cell = (c, r) => [COLS[c], ROWS[r], COLS[c + 1], ROWS[r + 1]];
const ROUTE = [[2, 1], [3, 1], [3, 0], [2, 0], [1, 0], [0, 0], [0, 1], [1, 1], [1, 2], [0, 2], [2, 2], [3, 2]];

//  name, boss, keeper, landmark, hidden corner, three doors, seal, tint
const TABLE = [
  ['THE MARROW MARKET', 'THE MARROW BROKER', 'GATEWARDEN OLM', 'THE GREAT SCALES', 'A BROKER\'S BONE-BOX', ['THE RIB STALL', 'THE TALLY HALL', 'THE COUNTER-HOUSE'], 'MARROW SEAL', [150, 110, 90]],
  ['THE KNUCKLE TERRACES', 'THE KNUCKLE MATRIARCH', 'GATEWARDEN SEV', 'THE HUNDRED STAIRS', 'A TERRACE NICHE', ['THE STAIR-CAFE', 'THE CLIMBERS\' HALL', 'THE LOW HOUSE'], 'KNUCKLE SEAL', [170, 150, 110]],
  ['THE SPINE QUARTER', 'THE LONG ARCHIVIST', 'GATEWARDEN BRAL', 'THE BACKBONE BRIDGE', 'A BINDER\'S DRAWER', ['THE SCROLL SHOP', 'THE SPINE LIBRARY', 'THE QUIET HOUSE'], 'SPINE SEAL', [200, 190, 160]],
  ['THE GLASS SHAMBLES', 'THE CUTTER OF GLASS', 'GATEWARDEN IMMA', 'THE SHARD FOUNTAIN', 'A GLAZIER\'S CRATE', ['THE SOUL-GLASS SHOP', 'THE KILN HALL', 'THE BRIGHT HOUSE'], 'GLASS SEAL', [110, 180, 200]],
  ['THE CHOIR LOFTS', 'THE FIRST CANTOR', 'GATEWARDEN TOLU', 'THE SINGING WALL', 'A CANTOR\'S LOCKET', ['THE HYMN SHOP', 'THE CHOIR HALL', 'THE ECHO HOUSE'], 'CHOIR SEAL', [180, 140, 190]],
  ['THE ASH STAIRS', 'THE ASH BELL', 'GATEWARDEN KOV', 'THE BURNT TOWER', 'AN ASH-COVERED URN', ['THE CINDER SHOP', 'THE STOKERS\' HALL', 'THE SOOT HOUSE'], 'ASH SEAL', [100, 100, 110]],
  ['THE TALLOW WARDS', 'THE WAX KING', 'GATEWARDEN PEL', 'THE CANDLE WELL', 'A TALLOW CASK', ['THE WICK SHOP', 'THE VIGIL HALL', 'THE WAXEN HOUSE'], 'TALLOW SEAL', [220, 190, 120]],
  ['THE HOLLOW EXCHANGE', 'THE EMPTY BANKER', 'GATEWARDEN YSA', 'THE DEBT WHEEL', 'A HOLLOW VAULT', ['THE COIN SHOP', 'THE LEDGER HALL', 'THE SAFE HOUSE'], 'HOLLOW SEAL', [130, 150, 130]],
  ['THE FEMUR DOCKS', 'THE TIDE-PORTER', 'GATEWARDEN UNO', 'THE LONG CRANE', 'A SEALED BARREL', ['THE ROPE SHOP', 'THE DOCKERS\' HALL', 'THE NET HOUSE'], 'FEMUR SEAL', [90, 130, 170]],
  ['THE VERTEBRA GATES', 'THE TURNKEY', 'GATEWARDEN RAI', 'THE TURNING ARCH', 'A KEY-MAKER\'S TIN', ['THE LOCK SHOP', 'THE GATE HALL', 'THE LATCH HOUSE'], 'VERTEBRA SEAL', [160, 130, 100]],
  ['THE LAST ARCADE', 'THE LAMP-EATER', 'GATEWARDEN MOZ', 'THE LAST LAMP', 'A LAMPLIGHTER\'S TRUNK', ['THE OIL SHOP', 'THE DARK HALL', 'THE SLEEPER\'S HOUSE'], 'ARCADE SEAL', [60, 70, 100]],
  ['THE CROWN OF RIBS', 'THE RIB QUEEN', 'GATEWARDEN ZEN', 'THE CROWN STEPS', 'THE QUEEN\'S SMALL BOX', ['THE CROWN SHOP', 'THE THRONE HALL', 'THE HOUSE OF RIBS'], 'CROWN SEAL', [200, 170, 90]],
];

const sand = (x, y) => cityAt(x, y);

export const CITY = {
  B: 400, lane: 150, seed: 11, density: 0.8, style: 'bone', generic: ['sift', 'cast', 'fish', 'dig'], finalTrial: 'trialE',
  districts: TABLE.map(([name, boss, keeper, landmark, hidden, doors, seal, tint], i) => ({ name, boss, keeper, landmark, hidden, doors, seal, tint, box: cell(...ROUTE[i]) })),
  keep(ws, x0, y0, x1, y1) {
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    if (Math.hypot(mx - PAD.x, my - PAD.y) < 1700) return true; // the ship
    for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1], [mx, my]]) if (sand(x, y)) return true;
    if (nodesIn(x0 - 40, y0 - 40, x1 + 40, y1 + 40).length) return true;
    return [ASHWRIGHT, DESK, RING].some(p => p && Math.hypot(mx - p[0], my - p[1]) < 900);
  },
  voice: {
    keeper: [
      'A Lacunari in a coat of knuckle-bones stands before a wall of ribs, holding a lantern that gives no light. The wall around the heart of @ has one gate, and it is shut.',
      'A thin gatewarden sits on a stool made of a skull, the compound of @ at their back. They look at you the way you look at a closed book.',
      'The gatewarden of @ is a tall figure of lashed femurs, hung with little bells. The bells do not ring until you speak.',
    ],
    ask: ['Bring me the @ from the last district, and I will let you through.', 'I will not open for a stranger. Show me the @ that waits in the district behind you.', 'A seal first: the @. They keep one hidden, back where you came from.'],
    first: ['You are the first through. I open for the first, always. Go in.', 'Nobody has asked me to open for a long while. Go on. Be quick about it.'],
    open: ['The gate grinds up out of the sand. Within, @ waits, and does not like visitors.', 'There. It is open. Mind @; they have been waiting a long time to be disappointed.', 'Go. Face @. And if you hear a bell, do not look for it.'],
    again: ['The gate is open. I am only here for the company.', 'Go in. Come out. I will still be here.'],
    trial: ['The floor of the compound lifts and settles. @ rises from it, a ring of old bone and old patience, and the dance begins.', '@ is not a creature but a kind of weather: rain of bone, rings of ash, a beam that sweeps like a lantern. You hold the core through all of it.'],
    won: ['IT IS QUIET. THE ROAD BEYOND IS OPEN.', 'THE GATE STANDS OPEN BEHIND YOU.', 'THE BONES SETTLE. SOMETHING IN THEM SIGHS.'],
    landmark: ['@: a high thing of old bone and older arguments, standing alone in the street as if it had always been there. Someone has left flowers made of knucklebones at its foot.', '@: carved all over with names, and every name is slightly misspelt. It is a very kind monument.', '@: you could walk round it in an hour. It would not mind. It has seen a great many people do exactly that.'],
    hidden: ['@, tucked behind a wall where nobody would think to put a thing. Inside, folded very small, a little hand-written note: FOR THE NEXT ONE.', '@, wedged into a gap so narrow you have to turn your head sideways. Somebody hid it well, and then, clearly, forgot where.'],
    shop: ['@: a stall hung with strings of teeth, pearls and dried lamps. The stallholder, a Lacunari with six hands, wraps nothing and sells you the loan of a small, accurate smile.', '@: a counter of polished rib, a bell, and shelves of jars that murmur. The keeper tells you the price of everything in the same soft, regretful voice.'],
    hall: ['@: a long room of benches where the residents of the district sit in total, contented silence. A speaker at the front is reading aloud, and has been reading aloud since before the walls were raised.', '@: a hall full of drums. You are given a very small one to hold. Nobody explains why. You feel, oddly, that you have been welcomed.'],
    home: ['@: a small house of arched bone. A family of tall pale figures sits round a lamp that burns without oil. One of them offers you a cup of something warm, and does not ask who you are.', '@: a home with the lamps turned low. Somebody sleeps in a hammock slung between two ribs. The whole house hums, very softly, in one long note.'],
  },
};
