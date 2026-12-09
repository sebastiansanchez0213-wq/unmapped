// OSSEON 3.0: everything about the slice as data. Another planet is another file like this one.

export const CURRENCY = 'GLINT';
export const ITEMS = {
  orb: { name: 'JELLY ORB', cost: 15, gives: 5, desc: 'THROW AT A WEAKENED ALIEN TO BEFRIEND IT (Q)' },
  acid: { name: 'ACID FLASKS', cost: 10, gives: 8, desc: 'AMMO FOR YOUR ACID THROW' },
  salve: { name: 'SOUL SALVE', cost: 20, gives: 1, desc: 'HEALS YOUR WHOLE TEAM (H)' },
};

// kind: melee (arc in front), shot (projectile), burst (ring round you, or under the target), dash, heal, stun
export const MOVES = {
  knife: { name: 'BONE KNIFE', kind: 'melee', dmg: 8, cd: 22, range: 62 },
  flask: { name: 'ACID THROW', kind: 'shot', dmg: 16, cd: 45, speed: 8, acid: 1, col: [120, 240, 255] },
  bite: { name: 'BITE', kind: 'melee', dmg: 11, cd: 26, range: 60 },
  spit: { name: 'ACID SPIT', kind: 'shot', dmg: 9, cd: 38, speed: 7, col: [110, 230, 255] },
  glow: { name: 'FLARE', kind: 'burst', dmg: 12, cd: 90, range: 105, stun: 30, col: [255, 236, 150] },
  rush: { name: 'RUSH', kind: 'dash', dmg: 15, cd: 80, range: 190 },
  slam: { name: 'SLAM', kind: 'burst', dmg: 17, cd: 95, range: 95, col: [214, 200, 170] },
  bolt: { name: 'SOUL BOLT', kind: 'shot', dmg: 13, cd: 40, speed: 10, col: [180, 150, 255] },
  mend: { name: 'MEND', kind: 'heal', dmg: 22, cd: 240, col: [150, 255, 190] },
  snare: { name: 'SNARE JET', kind: 'shot', dmg: 5, cd: 110, speed: 6, stun: 80, col: [220, 240, 255] },
  tide: { name: 'TIDE RING', kind: 'burst', dmg: 20, cd: 120, range: 140, col: [70, 200, 255] },
  quake: { name: 'BONEQUAKE', kind: 'burst', dmg: 26, cd: 150, range: 150, col: [230, 215, 180] },
  lance: { name: 'LANCE LIGHT', kind: 'shot', dmg: 24, cd: 90, speed: 13, col: [255, 250, 200] },
};

// tool: what it does for you out in the world, on every planet. learn: [level, move]. evo: [level, species].
const a = (name, hp, speed, moves, o) => ({ name, hp, speed, moves, ...o });
export const SPECIES = {
  ashhound: a('ASH HOUND', 60, 4.2, ['bite', 'rush'], { art: 'hound', col: [168, 160, 176], evo: [8, 'gravehound'], catch: 1 }),
  gravehound: a('GRAVE HOUND', 100, 4.6, ['bite', 'rush', 'quake'], { art: 'hound', col: [120, 108, 150], big: true }),
  lampgrub: a('LAMPGRUB', 48, 2.6, ['spit', 'glow'], { art: 'grub', col: [255, 224, 130], tool: 'light', evo: [7, 'lanternwyrm'], catch: 1.1 }),
  lanternwyrm: a('LANTERN WYRM', 88, 3.3, ['spit', 'glow', 'lance'], { art: 'grub', col: [255, 200, 90], tool: 'light', big: true }),
  raylet: a('DRIFT RAYLET', 52, 4.4, ['spit', 'snare'], { art: 'ray', col: [110, 220, 235], tool: 'glide', evo: [9, 'driftray'], catch: 1 }),
  driftray: a('DRIFT RAY', 94, 5, ['spit', 'snare', 'tide'], { art: 'ray', col: [80, 170, 240], tool: 'glide', big: true }),
  knuckle: a('KNUCKLE MOLE', 75, 2.8, ['bite', 'slam'], { art: 'mole', col: [214, 196, 168], tool: 'burrow', evo: [11, 'marrowmole'], catch: 0.9 }),
  marrowmole: a('MARROW DIGGER', 130, 3.1, ['bite', 'slam', 'quake'], { art: 'mole', col: [236, 214, 190], tool: 'burrow', big: true }),
  vitrick: a('VITRIOL TICK', 45, 3.8, ['bite', 'spit'], { art: 'tick', col: [90, 235, 190], evo: [10, 'vitriarch'], catch: 1.2 }),
  vitriarch: a('VITRIARCH', 85, 4, ['bite', 'spit', 'snare'], { art: 'tick', col: [60, 210, 170], big: true }),
  wisp: a('SOUL WISP', 40, 3.6, ['bolt', 'mend'], { art: 'wisp', col: [180, 160, 255], evo: [10, 'seraphlux'], catch: 0.9 }),
  seraphlux: a('SOUL CHOIR', 72, 4, ['bolt', 'mend', 'lance'], { art: 'wisp', col: [220, 200, 255], big: true }),
  clattercrab: a('CLATTER CRAB', 90, 2.4, ['bite', 'slam'], { art: 'crab', col: [226, 150, 130], catch: 0.9 }),
  tidesquib: a('TIDE SQUIB', 55, 3.5, ['snare', 'tide'], { art: 'squid', col: [90, 160, 255], catch: 0.9 }),
  stilt: a('STILT MOURNER', 70, 3.4, ['bolt', 'rush'], { art: 'stilt', col: [190, 190, 214], catch: 0.8 }),
  orbmaw: a('ORB GULPER', 100, 2.5, ['bite', 'tide'], { art: 'gulper', col: [70, 120, 190], catch: 0.6 }),
};
export const TOOLS = {
  light: { name: 'GLOW', does: 'LIGHTS THE DARK PLACES', from: 'LAMPGRUB' },
  glide: { name: 'GLIDE', does: 'CARRIES YOU OVER OPEN ACID', from: 'DRIFT RAYLET' },
  burrow: { name: 'BURROW', does: 'DIGS OPEN BURIED SHORTCUTS', from: 'KNUCKLE MOLE' },
};

// Five cities on the old ground of Osseon. trial.team: [species, level]. out: the route that its seal opens.
export const CITIES = [
  { id: 'gloamhold', name: 'GLOAMHOLD', x: 34600, y: 28200, r: 900, music: 'osseon_gloamhold', tint: [92, 80, 120], seed: 3,
    greet: 'WARDEN OHM: The roads are shut to the unproven. Ring the bell in my hall and show me your aliens can stand.',
    trial: { name: 'THE BELL TRIAL', keeper: 'WARDEN OHM', seal: 'BELL SEAL', team: [['vitrick', 3], ['ashhound', 4]], pay: 40 },
    folk: ['The Lampgrubs hide in the tufts past the east gate. Nobody gets through the Gravebell dark without one.', 'Weaken a wild one, then throw a Jelly Orb. A healthy one just spits it out.', 'We Lacunari measure wealth in GLINT. Trainers carry it.'] },
  { id: 'marrowgate', name: 'MARROWGATE', x: 42600, y: 21600, r: 900, music: 'osseon_marrowgate', tint: [120, 92, 108], seed: 11,
    greet: 'FORGEMOTHER SEKK: Acid eats what is weak, sand rebuilds what is willing. Which are you?',
    trial: { name: 'THE MARROW FORGE', keeper: 'FORGEMOTHER SEKK', seal: 'FORGE SEAL', team: [['clattercrab', 6], ['lampgrub', 6], ['vitrick', 7]], pay: 60 },
    folk: ['East of here the old bridge is gone. Only a Drift Raylet carries you over open acid. They skim the Gravebell pools.', 'Aliens grow. Fight with one enough and it changes shape.', 'Press C to see everyone who walks with you.'] },
  { id: 'eastbone', name: 'EASTBONE', x: 53600, y: 24600, r: 900, music: 'osseon_eastbone', tint: [84, 104, 124], seed: 23,
    greet: 'TALLYKEEPER VUN: Three aliens of mine. Count them. Then count again when they are done with you.',
    trial: { name: 'THE TALLY ROOM', keeper: 'TALLYKEEPER VUN', seal: 'TALLY SEAL', team: [['stilt', 9], ['raylet', 9], ['wisp', 10]], pay: 80 },
    folk: ['Tealmere floats. You will not walk there without gliding.', 'Knuckle Moles dig under the strait road. One will open old tunnels for you.', 'A Soul Wisp mends itself. Hit it hard, and fast.'] },
  { id: 'tealmere', name: 'TEALMERE', x: 66800, y: 31600, r: 1050, music: 'SunlightsCanvas', tint: [30, 130, 160], seed: 41, water: true,
    greet: 'TIDECALLER AMMA: In Tealmere the floor moves. Keep your feet, little off-worlder.',
    trial: { name: 'THE FLOATING STAGE', keeper: 'TIDECALLER AMMA', seal: 'TIDE SEAL', team: [['tidesquib', 12], ['raylet', 12], ['orbmaw', 13]], pay: 110 },
    folk: ['The road to Soulreach runs under the sea mounds. Dig, or go the long way round.', 'The Gulpers in the shallows will swallow an orb for fun. Wear them down first.', 'Every roof here is a boat if you wait long enough.'] },
  { id: 'soulreach', name: 'SOULREACH', x: 47200, y: 43200, r: 1000, music: 'osseon_soulreach', tint: [100, 74, 130], seed: 57,
    greet: 'ASHWRIGHT ELDER: Beyond us sleeps the Soulmaw. It dissolves the ground. You must give it back. Prove you can.',
    trial: { name: 'THE ASH RITE', keeper: 'ASHWRIGHT ELDER', seal: 'ASH SEAL', team: [['marrowmole', 15], ['seraphlux', 15], ['gravehound', 16]], pay: 160 },
    folk: ['When the maw eats the ground, pour SOUL SAND back (K). Gather the motes it sheds.', 'Your aliens fight the maw beside you. They will wear its shell thin.', 'The ring of bones lies west. Heal first.'] },
];

// A route: path points between two places, wild zones [t along it, table], trainers [t, name, team, line],
// gates [t, need] (need: 'seal:i', or a tool), one outpost on the way, and optionally sea [from, to] or dark [from, to].
export const ROUTES = [
  { id: 'r1', name: 'ROUTE 1: THE VERTEBRAL ROAD', from: 'gloamhold', to: 'marrowgate', pts: [[36300, 27400], [37400, 25200], [39400, 24900], [40600, 23000]], music: 'osseon_plains',
    wild: [[0.14, [['vitrick', 2], ['lampgrub', 3]]], [0.38, [['lampgrub', 3], ['ashhound', 3]]], [0.78, [['vitrick', 4], ['lampgrub', 4]]]],
    trainers: [[0.27, 'DUNE PICKER IPP', [['vitrick', 3]], 'My tick has been so bored.'], [0.66, 'BONE MASON ULL', [['ashhound', 4], ['vitrick', 4]], 'You walk like you know the way. You do not.']],
    gates: [[0.07, 'seal:0']], outpost: { t: 0.52, name: 'THE KNUCKLE GATEHOUSE', keeper: 'TOLL SPEAKER NIM', line: 'Rest your aliens. The toll is a story. You owe me one.', heals: true } },
  { id: 'r2', name: 'ROUTE 2: THE GRAVEBELL PASS', from: 'marrowgate', to: 'eastbone', pts: [[44200, 21200], [46300, 19400], [49000, 20100], [50600, 22800], [52400, 23700]], music: 'osseon_dunes',
    wild: [[0.12, [['clattercrab', 5], ['vitrick', 6]]], [0.34, [['raylet', 6], ['wisp', 6]]], [0.8, [['raylet', 7], ['stilt', 7], ['ashhound', 7]]]],
    trainers: [[0.24, 'BELL RINGER OOA', [['lampgrub', 6], ['clattercrab', 6]], 'Hear that? It rings when someone loses.'], [0.9, 'PASS WARDEN KESH', [['wisp', 8], ['ashhound', 8]], 'Nobody leaves the pass for free.']],
    gates: [[0.05, 'seal:1'], [0.46, 'light']], dark: [0.46, 0.68], outpost: { t: 0.72, name: 'THE LAMPLIGHTERS\' HUT', keeper: 'LAMPLIGHTER QUO', line: 'Out of the dark at last. Sit. Your aliens look it too.', heals: true } },
  { id: 'r3', name: 'ROUTE 3: THE ACID STRAIT', from: 'eastbone', to: 'tealmere', pts: [[55300, 25200], [57800, 26300], [59800, 29200], [62500, 30000], [65200, 31200]], music: 'osseon_acidsea',
    wild: [[0.14, [['knuckle', 9], ['vitrick', 9]]], [0.32, [['knuckle', 10], ['stilt', 9]]], [0.62, [['tidesquib', 10], ['raylet', 10]]], [0.85, [['tidesquib', 11], ['orbmaw', 11]]]],
    trainers: [[0.23, 'SHORE SIFTER PELL', [['knuckle', 9], ['clattercrab', 10]], 'I sift for treasure. You will do.'], [0.75, 'RAY RIDER SOMM', [['driftray', 11]], 'Race you. Fine. Fight you.']],
    gates: [[0.05, 'seal:2'], [0.46, 'glide']], sea: [0.46, 1], outpost: { t: 0.4, name: 'THE RAY CENTER', keeper: 'PIER KEEPER LUME', line: 'The acid starts here. A good ray will carry you.', heals: true, shop: true } },
  { id: 'r4', name: 'ROUTE 4: THE SUNKEN ROAD', from: 'tealmere', to: 'soulreach', pts: [[66200, 33200], [64000, 36800], [59600, 38400], [55600, 42600], [51600, 42200], [48800, 43100]], music: 'osseon_shore',
    wild: [[0.1, [['tidesquib', 12], ['orbmaw', 12]]], [0.45, [['stilt', 13], ['knuckle', 13], ['wisp', 13]]], [0.75, [['orbmaw', 13], ['vitriarch', 13], ['gravehound', 13]]]],
    trainers: [[0.3, 'DIVER MARROK', [['orbmaw', 13], ['driftray', 13]], 'I found something down there. It was you, coming.'], [0.6, 'SAND PRIEST AUL', [['seraphlux', 14], ['stilt', 14]], 'Kneel to the sand. Or beat me. Either.'], [0.87, 'TWIN SHELLS', [['clattercrab', 14], ['clattercrab', 14]], 'Click. Clack. Fight.']],
    gates: [[0.04, 'seal:3'], [0.2, 'burrow']], sea: [0, 0.22], outpost: { t: 0.52, name: 'THE DEEP CHECKPOINT', keeper: 'CHECKPOINT CLERK ZIB', line: 'Name? Species? Never mind. Beds are in the back.', heals: true, shop: true } },
  { id: 'r5', name: 'ROUTE 5: THE LAST STEPS', from: 'soulreach', to: 'ring', pts: [[45500, 42400], [42800, 40300], [40200, 40900], [37400, 37600], [34000, 35600]], music: 'osseon_soulsand',
    wild: [[0.2, [['seraphlux', 15], ['gravehound', 15]]], [0.55, [['marrowmole', 16], ['vitriarch', 15], ['stilt', 16]]]],
    trainers: [[0.38, 'LAST WATCHER OHN', [['lanternwyrm', 16], ['driftray', 16], ['gravehound', 17]], 'Turn back. No? Then be strong enough.']],
    gates: [[0.05, 'seal:4']], outpost: { t: 0.78, name: 'THE QUIET SHRINE', keeper: 'SHRINE HUSH', line: 'Sleep a while. It is only just past here.', heals: true, shop: true } },
];
export const ROUTE_W = 240;
