// Each planet's own animals, as that planet draws them, for whatever brings them out somewhere they were not
// (Bloom: goodart.js; Empyrean's lands: empyreanwild.js). nativesOf(planet) gives a list of
// { name, fly, draw(g, x, y, clock, flip) }, where (x, y) is the ground under its feet on the screen. Square pixels.

import { frame } from './gameart.js';
import { sprite } from './planetdraw.js';
import { drawHelper } from './helperart.js';
import { creature } from './arkart.js';
import { pixelled } from './pixelled.js';
import { WILD } from './wildlife.js';
import { KINDS as SKIN, PAL as SKIN_PAL } from './dermaswarm.js';
import { ALIENS, HEAVENLY } from './alienart.js';
import { speciesOf } from '../sim/good.js';
import { tubes } from '../sim/ark.js';
import { rgb } from './g.js';
import { drawSpool } from './spoolart.js';
import { drawCreature } from './palpics.js';
import { pest } from './fleshbeasts.js';

const two = (clock, pace) => Math.floor(clock / pace) % 2;

/** Letter art: two frames. */
const letters = (name, art, pal, px, fly) => ({ name, fly, draw: (g, x, y, clock, flip) => sprite(g, art[two(clock, 10)], pal, x, y, px, flip) });

/** One of the game's pictures, no bigger than `most` across. */
function put(g, image, x, y, flip, most) {
  if (!image) return;
  const w = image.naturalWidth || image.width, h = image.naturalHeight || image.height, s = Math.min(1, most / Math.max(w, h));
  const c = g.ctx;
  c.save();
  c.translate(Math.round(x), Math.round(y));
  if (flip) c.scale(-1, 1);
  c.drawImage(image, Math.round(-w * s / 2), Math.round(-h * s), Math.round(w * s), Math.round(h * s));
  c.restore();
}
const picture = (name, fly, pick, most = 76) => ({ name, fly, draw: (g, x, y, clock, flip) => put(g, pick(clock), x, y, flip, most) });
/** One of the dot pictures (dots.js), d pixels a dot; they look to the left. */
const dotted = (name, pick, d) => ({ name, fly: false, draw: (g, x, y, clock, flip) => {
  const image = pick(clock), c = g.ctx;
  c.save(); c.imageSmoothingEnabled = false; c.translate(Math.round(x), Math.round(y)); if (!flip) c.scale(-1, 1);
  c.drawImage(image, -Math.round(image.width * d / 2), -image.height * d, image.width * d, image.height * d); c.restore();
} });
const loose = new Map();
const file = path => {
  if (!loose.has(path)) {
    const image = new Image();
    image.src = `assets/${path}.png`;
    loose.set(path, image);
  }
  const image = loose.get(path);
  return image.complete && image.naturalWidth ? image : null;
};
const helper = (name, kind) => ({ name, fly: false, draw: (g, x, y, clock, flip) => drawHelper(g.ctx, kind, x, y - 27, flip ? 'left' : 'right', true, clock) });

// Hollowhall's and Tesseron's are drawn inside their own worlds' pictures, so these are the same animals in letters
const HOLLOW = [[0, 0, 0], [225, 216, 214], [245, 240, 236], [170, 160, 170], [120, 150, 255], [230, 236, 255], [40, 30, 60]].map(c => rgb(...c));
const STAG = [['....e.e.e', '....e.eee', '.....efe.', '.....bbb.', '.....bbgb', 'ccccccbb.', 'bbbbbbbb.', 'dbdbdddd.', 'd..d.d..d', 'd..d.d..d'],
  ['....e.e.e', '....e.eee', '.....efe.', '.....bbb.', '.....bbgb', 'ccccccbb.', 'bbbbbbbb.', 'dbdbdddd.', '.d.d..dd.', '.d.d..d..']];
const MOUSE = [['....e..', '....f..', '.bbbb..', 'dbbbbbb', '.d..d..'], ['...e...', '....f..', '.bbbb..', 'dbbbbbb', '..dd...']];
const MOTH = [[0, 0, 0], [255, 140, 240], [255, 220, 255], [150, 60, 180], [120, 240, 255]].map(c => rgb(...c));
const HYPER = [['bb.....bb', 'bcb.e.bcb', 'bccbebccb', '.bbbebbb.', '..dded d.', '...beb...', '....a....'], ['.........', '..b.e.b..', '.bcbebcb.', 'bccbebccb', 'bbddeddbb', '...beb...', '....a....']];

const wilds = (n, names, fly) => names.map((name, k) => name && ({ // (null: a picture that is no longer used)
  name, fly: fly.includes(k),
  draw: (g, x, y, clock, flip) => put(g, frame(`wilds${n}/b${k}_${two(clock, 6)}_${flip ? 1 : 0}`, 1), x, y, false, 90),
})).filter(Boolean);

/** An animal drawn from the big creature pictures (palpics.js). */
const mine = (name, kind, fly = false) => ({ name, fly, draw: (g, x, y, clock, flip) => drawCreature(g, kind, x, y, clock, { goingLeft: flip, trailing: kind !== 'stride' }) });

// Corona's species, in the order of their pictures below (herd.js)
const CORONA = ['RIBROLLER', 'CRESTWHEEL', 'NEEDLEFIN', 'TWIN ORRERY', 'IRISPOD', 'SKITTERLEG', 'STALKCOIL', 'LANTERN ORRERY', 'SPIRAL SENTINEL'];

const BUILD = {
  Lethe: () => [...WILD.Lethe.map(k => letters(k.name, k.art, k.pal, k.px, k.move === 'fly'))],
  Derma: () => [...SKIN.map(k => letters(k.name, k.art, SKIN_PAL, 3, k.move === 'fly'))],
  Gambit: () => wilds(0, ['PAWNLING', 'CHECKER BEETLE', 'KNIGHT MOTH', 'ROOK CRAB', 'BOARD PIGEON'], [2]),
  Circuitra: () => wilds(1, ['CURSOR MOUSE', null, 'GLOWFLY', 'SOLDER SNAIL', 'HOVER DRONE'], [2, 4]),
  Doodlum: () => wilds(2, ['PAPER CRANE', 'SKETCH RABBIT', 'DOODLE SNAIL', 'SCRIBBLE BIRD', 'PAINT BUG'], [0, 3]),
  Corona: () => [
    ...[0, 3, 4, 6, 7, 8, 9, 10, 11].map((sp, n) => ({
      name: CORONA[n], fly: false,
      draw: (g, x, y, clock, flip) => put(g, frame(`corona/species${sp}`, 10, (n % 5) * 2 + two(clock, 14), { flip }), x, y, false, 90),
    })),
    picture('HEARTSNAIL', false, () => frame('corona/snail', 1), 60),
    helper('CLOTLING', 'corona'),
  ],
  Flesheng: () => [
    dotted('PEST', clock => pest(two(clock, 12), 0, 0), 3),
    dotted('PALE PEST', clock => pest(two(clock, 12), 1, 0), 3),
  ],
  Vigil: () => [0, 1, 2, 3].flatMap(b => [
    picture('VEYL', true, clock => frame(`vigil/floater_${b}`, 6, 4 + two(clock, 14))),
    picture('VESPER', true, clock => frame(`vigil/vesper_calm_${b}`, 40, Math.floor(clock / 8) % 40)),
  ]),
  Osseon: () => [
    helper('LACUNARI', 'lacunari'),
    picture('ACID RAY', true, () => frame('osseon/ray', 24, 0), 84),
    mine('STILTON', 'stride'),
  ],
  Tempus: () => [helper('LUSK', 'lusk'), ...speciesOf('Tempus').filter(([name]) => name !== 'LUSK').map(shaped)],
  Primer: () => [helper('LUSK', 'lusk')],
  Null: () => [helper('HUSHED', 'hushed')],
  Hollowhall: () => [letters('GHOST STAG', STAG, HOLLOW, 4, false), letters('SPIRIT MOUSE', MOUSE, HOLLOW, 3, false), ...speciesOf('Hollowhall').map(shaped)],
  Empyrean: () => HEAVENLY.map(alien),
};

/** One of Empyrean's, by name. */
export function alien(name) {
  const a = ALIENS[name];
  return letters(name, a.art, a.pal, a.px, a.flies);
}

/** For a living thing with no picture of its own: the Ark's shape of it. */
function shaped([name, shape, colour]) {
  if (name === 'STITCHER') return { name, fly: false, draw: (g, x, y, clock, flip) => drawSpool(g, x, y, clock, flip) }; // (Empyrean's: spoolart.js)
  const fly = ['fly', 'ghost', 'fish', 'star'].includes(shape);
  return { name, fly, draw: (g, x, y) => creature(pixelled(g, Math.round(x), Math.round(y), 2), x, y - 20, 1.8, shape, colour) };
}

const whole = new Map();
/** Everything that lives on a planet, for the hovermode menu: its own animals first (so their places stay the same),
 *  then any other the Ark knows of there. */
export function allOf(planet) {
  if (!whole.has(planet)) {
    const own = nativesOf(planet), named = new Set(own.map(a => a.name));
    whole.set(planet, [...own, ...tubes().filter(t => t.kind === 'life' && t.world === planet && !named.has(t.name)).map(t => shaped([t.name, t.shape, t.colour]))]);
  }
  return whole.get(planet);
}

const made = new Map();
export function nativesOf(planet) {
  if (!made.has(planet)) made.set(planet, BUILD[planet]?.() ?? speciesOf(planet).map(shaped));
  return made.get(planet);
}
