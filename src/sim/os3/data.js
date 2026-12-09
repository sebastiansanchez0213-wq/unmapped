// OSSEON 3.0: everything about the slice as data. Another planet is another file like this one.

export const CURRENCY = 'GLINT';
export const ITEMS = {
  orb: { name: 'JELLY ORB', cost: 15, gives: 5, desc: 'THROW AT A WEAKENED ALIEN TO BEFRIEND IT (Q)' },
  acid: { name: 'ACID FLASKS', cost: 10, gives: 8, desc: 'AMMO FOR YOUR ACID THROW' },
  salve: { name: 'SOUL SALVE', cost: 20, gives: 1, desc: 'HEALS YOUR WHOLE TEAM (H)' },
};

// kind: melee (arc in front), shot (projectile), burst (ring round you, or under the target), dash, heal, stun
export const MOVES = {
  // every alien has a quick move and a big one, and no two aliens share either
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
  wispbone: a('WISPBONE', 55, 3.8, ['shard', 'gaze'], { art: 'wispbone', col: [150, 130, 255], catch: 0.95 }),
  drift: a('DRIFT', 60, 4, ['flick', 'comet'], { art: 'drift', col: [196, 132, 88], catch: 1 }),
  wick: a('WICK', 52, 3, ['ember', 'flare'], { art: 'wick', col: [255, 214, 110], tool: 'light', catch: 1.1 }),
  parasol: a('PARASOL', 70, 3.2, ['spore', 'feast'], { art: 'parasol', col: [214, 100, 90], tool: 'glide', catch: 0.95 }),
  duskhorn: a('DUSKHORN', 90, 3.4, ['rend', 'gore'], { art: 'duskhorn', col: [255, 150, 185], tool: 'burrow', catch: 0.85 }),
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
];

// A route: path points between two places, wild zones [t along it, table], trainers [t, name, team, line],
// gates [t, need] (need: 'seal:i', or a tool), one outpost on the way, and optionally sea [from, to] or dark [from, to].
export const ROUTES = [
  { id: 'r1', name: 'ROUTE 1: THE VERTEBRAL ROAD', from: 'gloamhold', to: 'ring', pts: [[35100, 30500], [34000, 31600], [34700, 33100], [33700, 34100]], music: 'osseon_plains',
    wild: [[0.08, [['drift', 2]]], [0.24, [['wick', 3], ['drift', 3], ['wispbone', 3]]], [0.5, [['parasol', 4], ['wick', 4], ['drift', 4], ['wispbone', 4]]], [0.84, [['duskhorn', 5], ['parasol', 5], ['wispbone', 5]]]],
    trainers: [[0.4, 'DUNE PICKER IPP', [['wick', 3]], 'My little one has been so bored.'], [0.75, 'LAST WATCHER OHN', [['drift', 5], ['duskhorn', 5]], 'Turn back. No? Then be strong enough.']],
    gates: [[0.16, 'seal:0']], outpost: { t: 0.62, name: 'THE KNUCKLE GATEHOUSE', keeper: 'TOLL SPEAKER NIM', line: 'Rest your aliens. The maw is just down the road.', heals: true, shop: true } },
];

export const ROUTE_W = 240;

// The cities are big, so the places stand far apart: everything is spread out from the ring of bones (33500, 35000).
const spread = (x, y) => [Math.round(33500 + (x - 33500) * 1.7), Math.round(35000 + (y - 35000) * 1.7)];
for (const c of CITIES) { [c.x, c.y] = spread(c.x, c.y); c.r = 4200; }
for (const r of ROUTES) r.pts = r.pts.map(([x, y]) => spread(x, y));
Object.assign(CITIES[0], { x: 36220, y: 24810, r: 2300 }); // Gloamhold: a middle-sized town, its south end on the road
