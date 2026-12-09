// DERMA'S CIVILIZATION: twelve districts of one living skin, walked in this order from the rocket outward, each with a
// walled compound (a gate that opens for a seal found in the district before, and a trial inside), three doors to go in at,
// a landmark and a hidden corner. The streets and buildings come from the city kit (citykit.js, client/cityart.js).
import { withQuest } from './questkit.js';
import { PAD } from './derma.js';

const X = [600, 6000, 12000, 18000, 23400], Y = [600, 6000, 12000, 17400];
const cell = (c, r) => [X[c], Y[r], X[c + 1], Y[r + 1]];
const ROUTE = [[1, 1], [2, 1], [2, 0], [1, 0], [0, 0], [0, 1], [0, 2], [1, 2], [2, 2], [3, 2], [3, 1], [3, 0]];

//  name, boss, keeper, landmark, hidden corner, three doors, seal, tint
const TABLE = [
  ['PORE END', 'THE FIRST PORE', 'GATEWARDEN OSLE', 'THE GREAT PORE', 'A PORE-KEEPER\'S POUCH', ['THE DRAUGHT STALL', 'THE BREATHING HALL', 'THE NARROW HOUSE'], 'PORE SEAL', [214, 150, 140]],
  ['THE TENDON QUARTER', 'THE SNAPPED CORD', 'GATEWARDEN WREN', 'THE TAUT HALL', 'A SINEW SPOOL', ['THE STRING SHOP', 'THE PLUCKERS\' HALL', 'THE LOW HOUSE'], 'TENDON SEAL', [200, 134, 122]],
  ['FOLLICLE HEIGHTS', 'THE ROOT-BEAST', 'GATEWARDEN COMB', 'THE BLACK HAIR', 'A FINE-HAIR TIN', ['THE COMB SHOP', 'THE GROWERS\' HALL', 'THE ROOT HOUSE'], 'FOLLICLE SEAL', [170, 120, 126]],
  ['THE WRINKLE MARKETS', 'THE LEDGER FOLD', 'GATEWARDEN CREASE', 'THE DEEPEST FOLD', 'A FOLDED LEDGER', ['THE FOLD STALL', 'THE TALLY HALL', 'THE CREASE HOUSE'], 'WRINKLE SEAL', [222, 170, 150]],
  ['SEBUM GARDENS', 'THE LAMP-SLICK', 'GATEWARDEN GLOSS', 'THE OIL POND', 'A SEED OF LIGHT', ['THE LAMP SHOP', 'THE TENDERS\' HALL', 'THE SHINY HOUSE'], 'SEBUM SEAL', [226, 196, 120]],
  ['THE FRECKLE TOWNS', 'THE GREAT FRECKLE', 'GATEWARDEN DOT', 'THE CONSTELLATION', 'A MAP OF DOTS', ['THE DOT SHOP', 'THE JOINERS\' HALL', 'THE SMALL HOUSE'], 'FRECKLE SEAL', [196, 118, 90]],
  ['CALLUS BASTION', 'THE HORN WARDEN', 'GATEWARDEN HORN', 'THE THICK WALL', 'A LODGED THORN', ['THE HIDE SHOP', 'THE BASTION HALL', 'THE NUMB HOUSE'], 'CALLUS SEAL', [226, 202, 150]],
  ['THE BLISTER BAZAAR', 'THE LAST BLISTER', 'GATEWARDEN BULLA', 'THE CLEAR PEARL', 'A DRY PEARL BAG', ['THE PEARL STALL', 'THE BUBBLE HALL', 'THE FRAGILE HOUSE'], 'BLISTER SEAL', [214, 190, 200]],
  ['SCAR CATHEDRAL', 'THE FIRST SCAR', 'GATEWARDEN LINE', 'THE WHITE ALTAR', 'A THREAD OF HEALING', ['THE THREAD SHOP', 'THE NAVE', 'THE QUIET HOUSE'], 'SCAR SEAL', [236, 222, 214]],
  ['GOOSEBUMP STEPS', 'THE RISING', 'GATEWARDEN PIMPLE', 'THE HUNDRED RISES', 'A WARM STONE', ['THE FLEECE SHOP', 'THE STAIR HALL', 'THE COLD HOUSE'], 'GOOSEBUMP SEAL', [184, 156, 170]],
  ['THE WARTLANDS', 'THE BARON OF WARTS', 'GATEWARDEN VERRUCA', 'THE ROUGH THRONE', 'A TROPHY OF WARTS', ['THE KNOB SHOP', 'THE BARON\'S TABLE', 'THE PROUD HOUSE'], 'WART SEAL', [190, 170, 120]],
  ['THE LAST LAYER', 'THE DEEP DREAMER', 'GATEWARDEN FLESH', 'THE SLOW HEART', 'A BEAT IN A JAR', ['THE ECHO SHOP', 'THE DREAM HALL', 'THE SLEEPER\'S HOUSE'], 'LAYER SEAL', [142, 70, 82]],
];

export const CITY = {
  B: 400, lane: 150, seed: 29, density: 0.78, style: 'skin', generic: [],
  districts: TABLE.map(([name, boss, keeper, landmark, hidden, doors, seal, tint], i) => ({ name, boss, keeper, landmark, hidden, doors, seal, tint, box: cell(...ROUTE[i]) })),
  keep: (ws, x0, y0, x1, y1) => Math.hypot((x0 + x1) / 2 - PAD.x, (y0 + y1) / 2 - PAD.y) < 1800, // the ship
  voice: {
    keeper: [
      'A tall ringed stalk stands before a wall of tight pink hide, three eyes turning on their stems. The wall round the heart of @ has one gate, and it is shut.',
      'A gatewarden like a stack of soft mounds sits at the gate of @, all its eyes on you at once, none of them in a hurry.',
      'The gatewarden of @ is a bulb with one great eye, trailing threads that sway as it breathes. It will not open until it is asked properly.',
    ],
    ask: ['Bring me the @ from the district behind you, and I will let you through.', 'I do not open for strangers. Show me the @ that lies hidden back where you came from.', 'A seal first: the @. The last district keeps one in a corner.'],
    first: ['You are the first through. I open for the first, always. Go in.', 'Nobody has asked me to open for a long while. Go on, and be quick.'],
    open: ['The gate peels open like an eyelid. Within, @ waits, and does not like visitors.', 'There. It is open. Mind @: it has been waiting a long time to be disappointed.', 'Go. Face @. And if the ground breathes in, hold on.'],
    again: ['The gate is open. I am only here for the company.', 'Go in. Come out. I will still be here, breathing.'],
    trial: ['The floor of the compound swells and settles. @ rises from it, a knot of old skin and old patience, and the dance begins.', '@ is not a creature but a kind of weather: a rain of flakes, rings of warmth, a pulse that sweeps like a lantern. You hold the core between beats.'],
    won: ['IT IS QUIET. THE ROAD BEYOND IS OPEN.', 'THE GATE STANDS OPEN BEHIND YOU.', 'THE SKIN SETTLES. SOMETHING UNDER IT SIGHS.'],
    landmark: ['@: a high soft thing standing alone in the street as if it had always grown there. Someone has left a bunch of pale hairs at its foot, tied with thread.', '@: marked all over with small prints of small hands. Every print is a different size. It is warm to touch, and it hums.'],
    hidden: ['@, tucked behind a fold where nobody would think to put a thing. Inside, folded very small, a note: FOR THE NEXT ONE.', '@, wedged into a pore so narrow you have to turn your head. Somebody hid it well, and then, clearly, forgot.'],
    shop: ['@: a stall hung with pearls, tufts and dried lamps. The stallholder, a blob of many eyes, wraps nothing and sells you the loan of a small, accurate smile.', '@: a counter of polished hide, a bell, and shelves of jars that murmur. The keeper floats near the ceiling and asks, kindly, what you are missing.'],
    hall: ['@: a long room of soft benches where the residents sit in total contented silence. A speaker at the front is reading aloud, and has been since before the walls rose.', '@: a hall full of drums that are also hearts. You are handed a mallet and told to wait for the beat.'],
    home: ['@: a small round house. A family of floating bulbs hangs round a lamp that burns without oil. One offers you a cup of something warm, and does not ask who you are.', '@: a home with the lamps turned low. Somebody sleeps in a hammock of thread, and the walls rise and fall with their breath.'],
  },
};

export const DEF = {
  key: 'Derma', city: CITY, mapW: 24000, mapH: 18000, regions: CITY.districts.map(d => ({ name: d.name, box: d.box, stops: [[(d.box[0] + d.box[2]) / 2, (d.box[1] + d.box[3]) / 2]] })), things: [], chains: [], mobs: [], items: {},
  probe: ws => ws, trialMusic: 'boss',
  pal: { ink: [50, 24, 34], dark: [120, 60, 76], mid: [200, 130, 130], light: [250, 226, 214], glow: [255, 214, 150], warm: [255, 190, 130], skin: [244, 196, 176] },
  people: {
    keeper: { form: 'stalk', robe: [196, 110, 120], trim: [250, 226, 214], eye: [255, 214, 150] },
    npc: { form: 'blob', robe: [226, 160, 150], eye: [255, 214, 150] },
  },
};
export const withDermaCity = withQuest(DEF);
