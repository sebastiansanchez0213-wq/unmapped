// Each planet's own plants, as that planet draws them, for whatever grows them where you fly (Bloom: goodart.js).
// floraOf(planet) gives a list of { tree, draw(g, x, y, clock, flip) }, (x, y) being the ground at its foot on the
// screen, or null for a planet with no list. Square pixels.

import { frame } from './gameart.js';
import { sprite } from './planetdraw.js';
import { LANDS } from './empyreanwild.js';
import { PAL as MIRE_PAL, REED_ART, TUSSOCK_ART, TREE_A, TREE_B, PAD_ART } from './mireart.js';
import { PAL as LETHE_PAL, ART as LETHE_ART } from './letheart.js';
import { lashImage } from './vigilart.js';
import { rgb } from './g.js';

/** A picture standing at (x, y), no taller than `most`. */
function put(g, image, x, y, flip, most) {
  if (!image) return;
  const w = image.naturalWidth || image.width, h = image.naturalHeight || image.height, s = Math.min(1, most / h);
  const c = g.ctx;
  c.save();
  c.translate(Math.round(x), Math.round(y));
  if (flip) c.scale(-1, 1);
  c.drawImage(image, Math.round(-w * s / 2), Math.round(-h * s), Math.round(w * s), Math.round(h * s));
  c.restore();
}
const plant = (pick, most = 56) => ({ tree: false, draw: (g, x, y, clock, flip) => put(g, pick(clock), x, y, flip, most) });
const tree = (pick, most = 120) => ({ tree: true, draw: (g, x, y, clock, flip) => put(g, pick(clock), x, y, flip, most) });
const letters = (art, pal, px, big = false) => ({ tree: big, draw: (g, x, y, clock, flip) => sprite(g, art, pal, x, y, px, flip) });

const wild = (n, k, zone, big = false) => [0, 1, 2].map(v => (big ? tree : plant)(() => frame(`wilds${n}/t${k}_${n === 0 ? zone : 0}_${v}_0`, 1)));

// Hollowhall's and Tesseron's are drawn inside their own worlds' pictures, so these are the same plants in letters
const MOOR = [[0, 0, 0], [20, 14, 26], [48, 34, 56], [200, 190, 210], [120, 140, 255], [225, 232, 255]].map(c => rgb(...c));
const DEAD_TREE = ['a.....a..', '.a...a...', '.a..a..a.', '..a.a.a..', '...aaa...', 'a...ab...', '.aa.ab...', '...aab...', '....ab...', '....ab.a.', '....abaa.', '....ab...', '...aab...', '..aaabaa.'];
const CANDLES = ['.....e...', '.e..ede..', 'ede..c...', '.c...c.e.', '.c.e.c.de', '.cede.c.c', '.c.c..c.c', 'cccccccccc'];
const FOLD = [[0, 0, 0], [70, 52, 90], [96, 74, 120], [60, 170, 150], [140, 230, 200], [255, 220, 140], [54, 96, 110]].map(c => rgb(...c));
const SPIRAL = ['...ccdcc...', '.cdccccdcc.', 'ccccdccccdc', '.ccccccccc.', '...ccbcc...', '.....ab....', '....ba.....', '...ab......', '....ba.....', '.....ab....', '....ba.....', '...aabaa...'];
const TUBES = ['e...........', 'f.....e.....', 'f..e..f....e', 'f..f..f.e..f', 'f..f..f.f..f', '.f.f..f.f.f.', '.f.f..f.f.f.'];
const BULBS = ['..e.......', '.....e..e.', '.ffefffff.', 'fffffffefe', 'ffffffffff', 'ffffffffff'];

// the planets with no plants of their own on the ground get these, made of what they are made of
const shades = list => list.map(c => rgb(...c));

// Midden: it grows out of the rubbish. a outline, b rust, c tin, d weed, e light weed, f glow, g yellow
const JUNK = shades([[16, 20, 12], [140, 70, 40], [176, 172, 152], [66, 128, 58], [136, 196, 92], [110, 240, 190], [210, 180, 50]]);
const CAN_SPROUT = ['.ee...ee.', '.dee.eed.', '..dededd.', '....d....', '..aadaa..', '..acccca.', '..abbbba.', '..acccca.', '..aaaaaa.'];
const WIRE_WEED = ['f.......f', 'c..f....c', '.c.c...c.', '.c..c..c.', '..c.c.c..', '..c.c.c..', '...ccc...', '..abbba..'];
const TIP_CAPS = ['...aaa....', '..aggga...', '.aggfgga..', '..aacaa.aa', '....c..agg', '...cc...c.', '..accaaacc'];
const BAG_TREE = ['..cccc.......', '.cffffc..ggg.', '.cfffc..ggggg', '..cbc....gbg.', '...b..d...b..', '...bbdeed.b..', '....bbddbbb..', '.....bbbb....', '......bb.....', '......bb.....', '.....abba....', '...aabbbbaa..'];

// Derma: hairs, tags and moles. a hair, b freckle, c skin, d red, e light skin
const FLESH = shades([[70, 46, 36], [176, 108, 84], [226, 170, 144], [214, 110, 104], [248, 212, 190]]);
const HAIR_TUFT = ['a...a...a', '.a..a..a.', '.a..a..a.', '..a.a.a..', '..a.a.a..', '...aaa...', '..bbbbb..'];
const CURLS = ['.aaa......', 'a...a.aaa.', 'a.a.aa...a', '.a..a..a.a', '....a...a.', '...a...a..', '...a..a...', '..bbbbbb..'];
const TAG_BUD = ['..bbb..', '.beecb.', '.becdb.', '.bccdb.', '..bcb..', '...c...', '...c...', '.bbcbb.'];
const HAIR_TREE = ['a..a.a..a..a', '.a.a.a.a..a.', '..a.aa.a.a..', 'a..a.aa.a..a', '.aa..aa..aa.', '...a.aa.a...', '....aaaa....', '.....aa.....', '.....aa.....', '....baab....', '...bccccb...', '..bcccccbb..'];

// Corridor: the school's pot plants, doing badly. a outline, b pot, c leaf, d light leaf, e dead, f paper, g red
const SCHOOL = shades([[40, 40, 46], [164, 96, 62], [80, 128, 78], [136, 176, 112], [146, 122, 78], [230, 226, 208], [184, 60, 50]]);
const POT = ['..d...d..', '.dcd.dcd.', '..ccdcc..', 'dd.ccc.dd', '.ccccccc.', '....c....', '.aaaaaaa.', '.abbbbba.', '..abbba..', '..aaaaa..'];
const WILTED = ['...eee...', '..e..eee.', '.ee..e.ee', '.e...e..e', '.....e...', '.aaaaaaa.', '.abbbbba.', '..abbba..', '..aaaaa..'];
const PAPER_BLOOM = ['..fff..', '.ffgff.', '.fgggf.', '.ffgff.', '..fff..', '...c...', '.d.c...', '..dc.d.', '...cd..'];
const POT_TREE = ['....cccc....', '..ccddcccc..', '.cddccccccc.', '.ccccccddcc.', 'ccccccccccc.', '.ccacccacc..', '...cceecc...', '.....ee.....', '.....ee.....', '.aaaaaaaaaa.', '.abbbbbbbba.', '..abbbbbba..', '..aaaaaaaa..'];

// Null: pale and quiet. a dark, b grey, c pale, d faint blue
const HUSH = shades([[44, 42, 62], [128, 128, 152], [226, 226, 240], [150, 194, 236]]);
const STATIC = ['c..b...c', '.b.c..b.', 'c..b.c..', '.b.bc.b.', '..bb.bb.', '..abbba.'];
const QUIET_BUD = ['..ccc..', '.cdddc.', '.cdadc.', '.cdddc.', '..ccc..', '...b...', '...b...', '..aba..'];
const BLANK_TREE = ['...c.....c..', '...b..c..b..', '.c.b..b.b...', '.b..b.b.b.c.', '..b..bbb..b.', '...b..bb.b..', '....b.bbb...', '.....bbb....', '.....bb.....', '.....bb.....', '....abba....', '..aaabbaaa..'];

// Primer: the first, friendly place. a outline, b green, c light, d berry, e trunk, f white, g yellow
const FIRST = shades([[24, 48, 30], [76, 158, 72], [152, 222, 104], [226, 70, 84], [136, 94, 62], [255, 255, 240], [255, 222, 60]]);
const FERN = ['....c....', 'c...c...c', 'bc..c..cb', '.bc.c.cb.', 'c.bcccb.c', 'bc.bcb.cb', '.bbbbbbb.'];
const BERRIES = ['...aaaa...', '.aaccbbaa.', '.acbdbbdba', 'abbbbcbbba', 'abdbbbbdba', '.abbdbbba.', '..aaaaaa..'];
const DAISY = ['..f.f..', '.ffgff.', '..ggg..', '.ffgff.', '..fbf..', '.c.b...', '..cb.c.', '...bc..'];
const FIRST_TREE = ['...aaaaaa...', '..accccbba..', '.accbbbbbba.', 'accbbbdbbbba', 'abbbbbbbbbba', 'abdbbbbbbdba', '.abbbbdbbba.', '..aaaeeaaa..', '....aeea....', '....aeea....', '....aeea....', '...aeeeea...'];

/** Three small ones (each at two sizes) and a tree. */
const own = (pal, a, b, c, big) => () => [a, b, c].flatMap(art => [letters(art, pal, 4), letters(art, pal, 5)]).concat(letters(big, pal, 7, true));

const BUILD = {
  Midden: own(JUNK, CAN_SPROUT, WIRE_WEED, TIP_CAPS, BAG_TREE),
  Derma: own(FLESH, HAIR_TUFT, CURLS, TAG_BUD, HAIR_TREE),
  Corridor: own(SCHOOL, POT, WILTED, PAPER_BLOOM, POT_TREE),
  Null: own(HUSH, STATIC, QUIET_BUD, STATIC, BLANK_TREE),
  Primer: own(FIRST, FERN, BERRIES, DAISY, FIRST_TREE),
  Gambit: () => [...wild(0, 6, 0), ...wild(0, 7, 2), ...wild(0, 10, 2), ...wild(0, 2, 0)],
  Circuitra: () => [...wild(1, 8, 0), ...wild(1, 6, 0)],
  Doodlum: () => [...wild(2, 5, 0), ...wild(2, 5, 0), ...wild(2, 11, 0, true)],
  Corona: () => [0, 1, 2, 3, 4].flatMap(kind => [0, 1].map(biome => (kind < 2 ? tree : plant)(() => frame(`corona/plant${kind}_${biome}_${biome}`, 1)))),
  Flesheng: () => [
    ...[0, 1, 2, 3].map(n => tree(() => frame(`flesh/white${n}`, 1))),
    plant(() => frame('flesh/grove0', 1)), plant(() => frame('flesh/grove0', 1), 40),
  ],
  Tempus: () => [
    ...['tockcoil', 'echo_lantern', 'gnomon_spine'].flatMap(name => [1, 2, 3].map(() => plant(() => frame(`tempus/${name}`, 1), 32))),
    ...[0, 1, 2, 3, 4, 5].map(k => tree(clock => frame(`tempus/tree${k}`, 4, Math.floor(clock / 20) % 4))),
  ],
  Osseon: () => ['osseon/sample_fen_coral', 'osseon/sample_soul_cap', 'items/sample_stalkcoil'].map(path => plant(() => frame(path, 1), 40)),
  Vigil: () => [-10, 0, 10].map(sway => plant(() => lashImage(0, sway, false), 96)),
  Mire: () => [
    letters(REED_ART, MIRE_PAL, 5), letters(TUSSOCK_ART, MIRE_PAL, 6), letters(PAD_ART, MIRE_PAL, 5), letters(REED_ART, MIRE_PAL, 4),
    letters(TREE_A, MIRE_PAL, 8, true), letters(TREE_B, MIRE_PAL, 8, true),
  ],
  Loom: () => [letters(['.a.a.', '.aaa.', '..a..', '..a..', 'a.a.a', '.aaa.'], [rgb(196, 72, 66)], 5), letters(['a.a.a', 'a.a.a', '.aaa.', '..a..'], [rgb(255, 214, 90)], 5),
    letters(['...a...', '..aaa..', '.a.a.a.', 'a..a..a', '.a.a.a.', '...a...', '...a...', '..aaa..'], [rgb(76, 128, 190)], 8, true)],
  Murmur: () => [letters(['.aaa.', 'a...a', 'a.a.a', '..a..', '..a..'], [rgb(206, 214, 228)], 5), letters(['a...a', '.a.a.', '..a..', '..a..'], [rgb(150, 160, 178)], 5),
    letters(['.aaaaa.', 'a.....a', 'a.aaa.a', '..a.a..', '...a...', '...a...', '...a...', '..aaa..'], [rgb(180, 206, 226)], 8, true)],
  Lethe: () => [letters(LETHE_ART[23], LETHE_PAL, 5), letters(LETHE_ART[23], LETHE_PAL, 4), letters(LETHE_ART[9], LETHE_PAL, 8, true)],
  Hollowhall: () => [letters(CANDLES, MOOR, 4), letters(DEAD_TREE, MOOR, 8, true)],
  Tesseron: () => [letters(TUBES, FOLD, 4), letters(BULBS, FOLD, 4), letters(SPIRAL, FOLD, 7, true)],
  Empyrean: () => Object.values(LANDS).slice(0, 4).flatMap(land => land.grows.map(([art, colours, px]) => letters(art, colours, px - 2, art.length > 8))),
};

const made = new Map();
export function floraOf(planet) {
  if (!made.has(planet)) made.set(planet, BUILD[planet]?.() ?? null);
  return made.get(planet);
}
