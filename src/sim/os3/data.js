// OSSEON 3.0: everything about the slice as data. Another planet is another file like this one.

export const CURRENCY = 'GLINT';
export const ITEMS = {
  orb: { name: 'JELLY ORB', cost: 15, gives: 5, desc: 'THROW AT A WEAKENED ALIEN TO BEFRIEND IT (Q)' },
  acid: { name: 'ACID FLASKS', cost: 10, gives: 8, desc: 'AMMO FOR YOUR ACID THROW' },
  salve: { name: 'SOUL SALVE', cost: 20, gives: 1, desc: 'HEALS YOUR WHOLE TEAM (H)' },
};

// kind: melee (arc in front), shot (projectile), burst (ring round you, or under the target), dash, heal, stun
export const MOVES = {
  smooch: { name: 'BIG SMOOCH', kind: 'melee', dmg: 10, cd: 26, range: 76, drain: 0.7, col: [120, 190, 255] },                 // what it takes, you get
  bubblebath: { name: 'BUBBLE BATH', kind: 'shot', dmg: 7, cd: 130, speed: 4.5, home: 0.07, stun: 110, col: [180, 230, 255] },   // slow, sticky, holds them
  drizzle: { name: 'EMBER DRIZZLE', kind: 'rain', dmg: 8, cd: 60, drops: 4, spread: 80, col: [255, 160, 60] },                    // falls from above
  upaway: { name: 'UP AND AWAY', kind: 'float', dmg: 20, cd: 190, time: 80, range: 130, col: [255, 214, 120] },                   // out of reach, scorching below
  stitch: { name: 'HOT STITCH', kind: 'shot', dmg: 4, cd: 16, speed: 13, fan: [-0.05, 0.05], col: [255, 200, 90] },
  tripwire: { name: 'TRIPWIRE', kind: 'trap', dmg: 30, cd: 70, stun: 70, col: [255, 120, 40] },                                   // left on the ground
  kneecap: { name: 'KNEE KNOCK', kind: 'melee', dmg: 12, cd: 24, range: 84, push: 70, col: [200, 184, 160] },
  eightstomp: { name: 'EIGHT STOMPS', kind: 'march', dmg: 11, cd: 120, drops: 8, col: [176, 156, 130] },                          // cracks walking out to them
  twinblades: { name: 'SHOULDER TOSS', kind: 'shot', dmg: 6, cd: 34, speed: 12, back: 0.34, fan: [-0.2, 0.2], col: [250, 240, 214] },
  overhead: { name: 'FLIP OVER', kind: 'flip', dmg: 22, cd: 100, col: [250, 240, 214] },                                          // lands behind them
  sournote: { name: 'SOUR NOTE', kind: 'burst', dmg: 13, cd: 55, range: 160, push: 150, col: [236, 222, 190] },                   // blows them away
  solo: { name: 'FLUTE SOLO', kind: 'shot', dmg: 7, cd: 110, speed: 6, home: 0.12, fan: [-1.1, -0.4, 0.4, 1.1], col: [255, 236, 180] },
  itch: { name: 'TINY BITES', kind: 'shot', dmg: 3, cd: 20, speed: 8, home: 0.14, fan: [-0.6, 0, 0.6], col: [190, 150, 255] },
  lullaby: { name: 'LULLABY', kind: 'shot', dmg: 3, cd: 200, speed: 7, home: 0.1, stun: 180, col: [220, 200, 255] },              // fast asleep
  // every alien has a quick move and a big one, and no two aliens share either
  vertebra: { name: 'SPINE JAB', kind: 'melee', dmg: 11, cd: 17, range: 78, col: [240, 226, 192] },
  spinecoil: { name: 'COIL STRIKE', kind: 'dash', dmg: 28, cd: 95, range: 250, col: [255, 120, 70] },
  stomp: { name: 'PEG STOMP', kind: 'burst', dmg: 14, cd: 55, range: 115, col: [190, 142, 92] },
  longstride: { name: 'LONG STRIDE', kind: 'dash', dmg: 22, cd: 80, range: 310, col: [143, 162, 74] },
  pinch: { name: 'PINCH', kind: 'melee', dmg: 10, cd: 19, range: 72, col: [214, 134, 150] },
  shellspin: { name: 'SHELL SPIN', kind: 'burst', dmg: 22, cd: 125, range: 140, heal: 16, col: [201, 173, 130] },
  pelt: { name: 'PEBBLE PELT', kind: 'shot', dmg: 5, cd: 12, speed: 14, col: [190, 164, 136] },
  rockslide: { name: 'ROCKSLIDE', kind: 'shot', dmg: 8, cd: 95, speed: 10, fan: [-0.36, -0.18, 0, 0.18, 0.36], col: [166, 132, 104] },
  flick: { name: 'DUST FLICK', kind: 'shot', dmg: 6, cd: 14, speed: 12, col: [214, 160, 104] },
  comet: { name: 'SOUL COMET', kind: 'shot', dmg: 25, cd: 100, speed: 8, home: 0.09, col: [180, 150, 255] },            // chases
  ember: { name: 'EMBER SPIT', kind: 'shot', dmg: 5, cd: 22, speed: 9, fan: [-0.1, 0.1], col: [255, 150, 60] },          // two at once
  flare: { name: 'LANTERN FLARE', kind: 'burst', dmg: 24, cd: 110, range: 150, stun: 40, col: [255, 236, 150] },        // stuns all round
  spore: { name: 'SPORE PUFF', kind: 'shot', dmg: 4, cd: 24, speed: 7, fan: [-0.3, 0, 0.3], col: [240, 130, 120] },      // three, spreading
  feast: { name: 'CAP FEAST', kind: 'burst', dmg: 20, cd: 130, range: 150, heal: 18, col: [150, 255, 160] },             // hurts them, heals you
  rend: { name: 'FANG REND', kind: 'melee', dmg: 10, cd: 18, range: 76, col: [220, 110, 220] },
  gore: { name: 'HORN CHARGE', kind: 'dash', dmg: 30, cd: 105, range: 250, col: [255, 120, 160] },                      // runs them through
  shard: { name: 'BONE SHARD', kind: 'shot', dmg: 9, cd: 26, speed: 13, back: 0.36, col: [240, 226, 192] },              // flies out and comes back
  gaze: { name: 'DREAD GAZE', kind: 'shot', dmg: 22, cd: 115, speed: 20, stun: 70, col: [255, 60, 60] },                 // too fast to see, and it freezes
  knife: { name: 'ARC BLADE', kind: 'melee', dmg: 8, cd: 16, range: 74, col: [150, 240, 255] },
  flask: { name: 'ACID NOVA', kind: 'shot', dmg: 28, cd: 100, speed: 9, col: [120, 240, 255] },
  bite: { name: 'VOID REND', kind: 'melee', dmg: 9, cd: 18, range: 72, col: [196, 110, 255] },
  spit: { name: 'PLASMA ORB', kind: 'shot', dmg: 7, cd: 20, speed: 9, col: [110, 230, 255] },
  glow: { name: 'SUPERNOVA', kind: 'burst', dmg: 24, cd: 110, range: 150, stun: 30, col: [255, 236, 150] },
  rush: { name: 'PHASE WARP', kind: 'dash', dmg: 15, cd: 80, range: 190, col: [110, 255, 220] },
  slam: { name: 'GRAVITY CRUSH', kind: 'burst', dmg: 28, cd: 115, range: 125, col: [214, 200, 170] },
  bolt: { name: 'SOUL COMET', kind: 'shot', dmg: 25, cd: 100, speed: 11, col: [180, 150, 255] },
  mend: { name: 'ESSENCE BLOOM', kind: 'heal', dmg: 22, cd: 240, col: [150, 255, 190] },
  snare: { name: 'STASIS WEB', kind: 'shot', dmg: 5, cd: 110, speed: 6, stun: 80, col: [220, 240, 255] },
  tide: { name: 'ABYSS TIDE', kind: 'burst', dmg: 23, cd: 120, range: 160, col: [70, 200, 255] },
  quake: { name: 'TECTONIC FURY', kind: 'burst', dmg: 26, cd: 150, range: 150, col: [230, 215, 180] },
  lance: { name: 'STARFALL LANCE', kind: 'shot', dmg: 24, cd: 90, speed: 13, col: [255, 250, 200] },
};

// tool: what it does for you out in the world, on every planet. learn: [level, move]. evo: [level, species].
const a = (name, hp, speed, moves, o) => ({ name, hp, speed, moves, ...o });
export const SPECIES = {
  leechee: a('LEECHEE', 80, 3.2, ['smooch', 'bubblebath'], { art: 'leechee', col: [70, 140, 230], type: 'water', catch: 0.95 }),
  fumaro: a('FUMARO', 55, 3.6, ['drizzle', 'upaway'], { art: 'fumaro', col: [240, 110, 40], type: 'fire', catch: 0.9 }),
  tindrin: a('TINDRIN', 60, 4.4, ['stitch', 'tripwire'], { art: 'tindrin', col: [240, 110, 40], type: 'fire', catch: 0.9 }),
  craggler: a('CRAGGLER', 105, 2.8, ['kneecap', 'eightstomp'], { art: 'craggler', col: [150, 136, 120], type: 'rock', catch: 0.85 }),
  scapula: a('SCAPULA', 62, 4.6, ['twinblades', 'overhead'], { art: 'scapula', col: [226, 210, 180], type: 'bone', catch: 0.9 }),
  hollowex: a('HOLLOWEX', 72, 3.0, ['sournote', 'solo'], { art: 'hollowex', col: [226, 210, 180], type: 'bone', catch: 0.85 }),
  soulmite: a('SOULMITE', 48, 4.8, ['itch', 'lullaby'], { art: 'soulmite', col: [130, 84, 180], type: 'ghost', catch: 0.8 }),
  knuckleworm: a('KNUCKLEWORM', 58, 3.9, ['vertebra', 'spinecoil'], { art: 'knuckleworm', col: [226, 210, 180], type: 'bone', catch: 0.9 }),
  peglet: a('PEGLET', 85, 3.1, ['stomp', 'longstride'], { art: 'peglet', col: [100, 176, 76], type: 'grass', catch: 0.9 }),
  shellbit: a('SHELLBIT', 95, 2.7, ['pinch', 'shellspin'], { art: 'shellbit', col: [70, 140, 230], type: 'water', catch: 0.9 }),
  scree: a('SCREE', 52, 4.8, ['pelt', 'rockslide'], { art: 'scree', col: [150, 136, 120], type: 'rock', catch: 0.9 }),
  wispbone: a('WISPBONE', 55, 3.8, ['shard', 'gaze'], { art: 'wispbone', type: 'ghost', col: [130, 84, 180], catch: 0.95 }),
  drift: a('DRIFT', 60, 4, ['flick', 'comet'], { art: 'drift', type: 'ghost', col: [130, 84, 180], catch: 1 }),
  wick: a('WICK', 52, 3, ['ember', 'flare'], { art: 'wick', type: 'fire', col: [240, 110, 40], tool: 'light', catch: 1.1 }),
  parasol: a('PARASOL', 70, 3.2, ['spore', 'feast'], { art: 'parasol', type: 'grass', col: [100, 176, 76], tool: 'glide', catch: 0.95 }),
  duskhorn: a('DUSKHORN', 90, 3.4, ['rend', 'gore'], { art: 'duskhorn', type: 'rock', col: [150, 136, 120], tool: 'burrow', catch: 0.85 }),
  ashhound: a('VREXXIL', 60, 4.2, ['bite', 'rush'], { art: 'hound', col: [168, 160, 176], evo: [8, 'gravehound'], catch: 1 }),
  gravehound: a('VREXXARCH', 100, 4.6, ['bite', 'rush', 'quake'], { art: 'hound', col: [120, 108, 150], big: true }),
  lampgrub: a('OOMLUX', 48, 2.6, ['spit', 'glow'], { art: 'grub', col: [255, 224, 130], tool: 'light', evo: [7, 'lanternwyrm'], catch: 1.1 }),
  lanternwyrm: a('OOMLUXOR', 88, 3.3, ['spit', 'glow', 'lance'], { art: 'grub', col: [255, 200, 90], tool: 'light', big: true }),
  raylet: a('SKWELLIN', 52, 4.4, ['spit', 'snare'], { art: 'ray', col: [110, 220, 235], tool: 'glide', evo: [9, 'driftray'], catch: 1 }),
  driftray: a('SKWELLARCH', 94, 5, ['spit', 'snare', 'tide'], { art: 'ray', col: [80, 170, 240], tool: 'glide', big: true }),
  knuckle: a('GRUDDOK', 75, 2.8, ['bite', 'slam'], { art: 'mole', col: [214, 196, 168], tool: 'burrow', evo: [11, 'marrowmole'], catch: 0.9 }),
  marrowmole: a('GRUDDOKTH', 130, 3.1, ['bite', 'slam', 'quake'], { art: 'mole', col: [236, 214, 190], tool: 'burrow', big: true }),
  vitrick: a('PLIX', 45, 3.8, ['bite', 'spit'], { art: 'tick', col: [90, 235, 190], evo: [10, 'vitriarch'], catch: 1.2 }),
  vitriarch: a('PLIXARCH', 85, 4, ['bite', 'spit', 'snare'], { art: 'tick', col: [60, 210, 170], big: true }),
  wisp: a('NYLLE', 40, 3.6, ['bolt', 'mend'], { art: 'wisp', col: [180, 160, 255], evo: [10, 'seraphlux'], catch: 0.9 }),
  seraphlux: a('NYLLCHOIR', 72, 4, ['bolt', 'mend', 'lance'], { art: 'wisp', col: [220, 200, 255], big: true }),
  clattercrab: a('KRAZZIT', 90, 2.4, ['bite', 'slam'], { art: 'crab', col: [226, 150, 130], catch: 0.9 }),
  tidesquib: a('BLOOVE', 55, 3.5, ['snare', 'tide'], { art: 'squid', col: [90, 160, 255], catch: 0.9 }),
  stilt: a('THAAL', 70, 3.4, ['bolt', 'rush'], { art: 'stilt', col: [190, 190, 214], catch: 0.8 }),
  orbmaw: a('GULVOR', 100, 2.5, ['bite', 'tide'], { art: 'gulper', col: [70, 120, 190], catch: 0.6 }),
};
export const TOOLS = {
  light: { name: 'GLOW', does: 'LIGHTS THE DARK PLACES', from: 'OOMLUX' },
  glide: { name: 'GLIDE', does: 'CARRIES YOU OVER OPEN ACID', from: 'SKWELLIN' },
  burrow: { name: 'BURROW', does: 'DIGS OPEN BURIED SHORTCUTS', from: 'GRUDDOK' },
};

// The cities of Osseon. One is built so far; another is one more entry here (and a route to it below).
export const CITIES = [
  { id: 'gloamhold', name: 'GLOAMHOLD', x: 34600, y: 28200, r: 900, music: 'osseon_gloamhold', tint: [92, 80, 120], seed: 3,
    greet: 'WARDEN OHM: Catch yourself a friend out on Route 1 first. The road to the ring of bones is shut to the unproven.',
    trial: { name: 'THE BELL TRIAL', keeper: 'WARDEN OHM', seal: 'BELL SEAL', team: [['wick', 3], ['drift', 4]], pay: 40 },
    folk: ['South of town the tufts are full of aliens. Wear one down, then throw a Jelly Orb. A healthy one just spits it out.', 'The Bell Trial is on the far side of the city. Follow the ring streets.', 'We Lacunari measure wealth in GLINT. Trainers carry it.', 'Past the gatehouse, down Route 1, the Soulmaw sleeps.', 'Aliens grow. Fight with one enough and it changes shape.', 'Press C to see everyone who walks with you.'] },
  { id: 'saltmere', name: 'SALTMERE', x: 35700, y: 50200, r: 900, edge: 2650, water: true, music: 'osseon_soulsand', tint: [60, 130, 140], seed: 11,
    greet: 'TIDEMOTHER SULA: (She says it so softly you lean in.) Dry-walker. The tide does not wait, and neither do my fighters.',
    trial: { name: 'THE TIDE TRIAL', keeper: 'TIDEMOTHER SULA', seal: 'TIDE SEAL', team: [['parasol', 8], ['shellbit', 8], ['scree', 9]], pay: 90 },
    folk: ['Hush. In Saltmere we speak no louder than the water.', 'We count our years in tides. I am about nine thousand.', 'When a fight starts out here the tide joins in. Dodge through the wave.', 'It is rude to be dry. Splash a little. People will like you.', 'Nobody owns a house here. You sleep in whichever one has floated closest.', 'The eels keep our records. Do not ask to read them.'] },
];

import { MAIN } from './wildroad.js';

// A route: path points between two places, wild zones [t along it, table], trainers [t, name, team, line],
// gates [t, need] (need: 'seal:i', or a tool), one outpost on the way, and optionally sea [from, to] or dark [from, to].
export const ROUTES = [
  { id: 'r1', name: 'ROUTE 1: THE VERTEBRAL ROAD', from: 'gloamhold', to: 'site', pts: MAIN, music: 'osseon_plains',
    wild: [[0.04, [['drift', 2]]], [0.1, [['wick', 3], ['drift', 3], ['wispbone', 3]]], [0.28, [['parasol', 4], ['wick', 4], ['drift', 4]]], [0.46, [['parasol', 4], ['wispbone', 4]]], [0.66, [['duskhorn', 5], ['parasol', 5]]], [0.86, [['duskhorn', 6], ['wispbone', 6]]]],
    trainers: [[0.22, 'DUNE PICKER IPP', [['wick', 3]], 'My little one has been so bored.'], [0.34, 'LOST SURVEYOR PIM', [['drift', 4], ['wick', 4]], 'I took the left fork. Do not take the left fork.'], [0.44, 'LAST WATCHER OHN', [['drift', 5], ['duskhorn', 5]], 'Turn back. No? Then be strong enough.'], [0.63, 'MARROW MINER GUS', [['wispbone', 5], ['parasol', 5]], 'Found this one in a rib. You want to meet it?'], [0.78, 'HOD CARRIER LUM', [['duskhorn', 6]], 'Heavy load, short temper.'], [0.92, 'SITE GUARD VOLL', [['parasol', 6], ['duskhorn', 7]], 'No hard hat, no entry. Unless you are very strong.']],
    gates: [[0.16, 'seal:0']], outpost: { t: 0.55, name: 'THE KNUCKLE GATEHOUSE', keeper: 'TOLL SPEAKER NIM', line: 'Rest your aliens. The building site is a long way yet, and half these paths go nowhere.', heals: true, shop: true } },
  { id: 'r2', name: 'ROUTE 2: THE SALT CAUSEWAY', from: 'site', to: 'saltmere', pts: [[34200, 44900], [37100, 45900], [35700, 47100]], music: 'osseon_plains',
    wild: [[0.2, [['shellbit', 6], ['leechee', 6]]], [0.75, [['scree', 7], ['leechee', 7], ['hollowex', 7]]]],
    trainers: [[0.35, 'SALT RAKER BRIN', [['shellbit', 7]], 'Wet feet, short temper.'], [0.62, 'EEL WALKER IMO', [['wispbone', 7], ['parasol', 7]], 'My eel is shy. These are not.']],
    gates: [], outpost: { t: 0.5, name: 'THE DRY HUT', keeper: 'FERRY KEEPER ODA', line: 'Last dry floor you will stand on. Saltmere is just down the causeway.', heals: true, shop: true } },
];

export const ROUTE_W = 240;

// Each type beats the next one round: water puts out fire, fire burns grass, grass cracks rock, rock crushes bone,
// bone traps ghosts, and ghosts haunt the water.
export const BEATS = { water: 'fire', fire: 'grass', grass: 'rock', rock: 'bone', bone: 'ghost', ghost: 'water' };
/** How hard a hit of type a lands on type b. You yourself have none. */
export const matchup = (a, b) => (!a || !b ? 1 : BEATS[a] === b ? 1.5 : BEATS[b] === a ? 0.67 : 1);

// The cities are big, so the places stand far apart: everything is spread out from the ring of bones (33500, 35000).
const spread = (x, y) => [Math.round(33500 + (x - 33500) * 1.7), Math.round(35000 + (y - 35000) * 1.7)];
for (const c of CITIES) { [c.x, c.y] = spread(c.x, c.y); c.r = 4200; }
Object.assign(CITIES[1], { x: 35700, y: 50200, r: 900 }); // Saltmere: out on the water, south of the building site
Object.assign(CITIES[0], { x: 36220, y: 24810, r: 2300 }); // Gloamhold: a middle-sized town, its south end on the road
// three more, laid out like the first two: a second town on the acid sea, a second in the soul sand, and one of bone
CITIES.push(
  { ...CITIES[1], id: 'brinehollow', plan: 'saltmere', name: 'BRINEHOLLOW', x: 45000, y: 50200, tint: [70, 150, 120], seed: 23,
    folk: ['Dark out on the piers lately. Dark and splashy.', 'We came over from Saltmere. Too quiet there.', 'My grandmother rang that bell every morning for ninety years.'] },
  { ...CITIES[0], id: 'cinderwell', plan: 'cinderwell', red: true, name: 'CINDERWELL', x: 22500, y: 33500, tint: [140, 80, 60], seed: 31,
    folk: ['The ground ate our bell. The GROUND.', 'Watch east of town. The sand there breathes.', 'We keep the fires low so nothing notices.'] },
  { ...CITIES[0], id: 'marrowgate', plan: 'gloamhold', bone: true, name: 'MARROWGATE', x: 49000, y: 31500, tint: [170, 160, 130], seed: 47,
    folk: ['These walls were somebody. We say good morning to them.', 'Three keys, three graves. Nobody has dared.', 'You can hear the giant breathing, if you lie down.'] },
);
