// The Works: the sewers and engine halls under the sky city, where all of its power is made. Four generators feed one
// reactor, and Vesper and their Stillers want it off. The story is a long list of steps in five chapters: cutscenes,
// switches to hold, fights with the grey crowd, valves and fuses, Vesper's team one by one and in pairs, and Vesper
// themself in four parts. Each step is its own checkpoint. No drawing, no input.

import * as Aero from './aero.js';

export const O = { x: 16000, y: -60000 };   // the middle of the Heart hall
export const LINE = -45000;                 // anything north of this is down in the Works
export const below = y => y < LINE;
const at = (x, y) => [O.x + x, O.y + y];
const box = (x0, y0, x1, y1) => [O.x + x0, O.y + y0, O.x + x1, O.y + y1];

// ---- the floor plan ----
export const HEART = box(-900, -650, 900, 650);
export const ROOMS = [HEART, box(-600, -2800, 600, -2000), box(2500, -500, 3500, 450), box(-600, 2000, 600, 2800), box(-3500, -500, -2500, 450)];
export const TUNNELS = [
  box(-160, -2030, 160, -620), box(-160, 620, 160, 2030), box(870, -160, 2530, 160), box(-2530, -160, -870, 160),
  box(570, -2560, 3160, -2240), box(-3160, -2560, -570, -2240), box(570, 2240, 3160, 2560), box(-3160, 2240, -570, 2560),
  box(2840, -2560, 3160, -470), box(2840, 420, 3160, 2560), box(-3160, -2560, -2840, -470), box(-3160, 420, -2840, 2560),
];
export const FLOORS = [...ROOMS, ...TUNNELS];
export const REACTOR = { x: O.x, y: O.y - 80, rx: 330, ry: 240 };

export const GENERATORS = [
  { name: 'NORTH', box: box(-220, -2770, 220, -2610), lever: at(0, -2490) },
  { name: 'EAST', box: box(3150, -400, 3440, -180), lever: at(3300, -90) },
  { name: 'SOUTH', box: box(-220, 2610, 220, 2770), lever: at(0, 2500) },
  { name: 'WEST', box: box(-3440, -400, -3150, -180), lever: at(-3300, -90) },
];
export const VALVES = [at(1800, -2400), at(3000, 1400), at(-1800, 2400), at(-3000, -1400)];
export const TURNS = 3;
export const LADDERS = [at(-450, -2200), at(2700, 300), at(-450, 2200), at(-2700, 300)];
export const LEVERS = [{ pick: 'share', at: at(-430, 470), name: 'SOFT AT NIGHT' }, { pick: 'all', at: at(430, 470), name: 'FLAT OUT, ALWAYS' }];
export const CONSOLE = at(0, 500);
export const NIMBUS = at(-620, 330);

const inBox = (x, y, [x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
const floorAt = (x, y) => FLOORS.some(r => inBox(x, y, r));
export function open(x, y) {
  if (!floorAt(x - 30, y) || !floorAt(x + 30, y) || !floorAt(x, y - 30) || !floorAt(x, y + 20)) return false;
  if (((x - REACTOR.x) / REACTOR.rx) ** 2 + ((y - REACTOR.y) / REACTOR.ry) ** 2 <= 1) return false;
  return !GENERATORS.some(g => inBox(x, y, g.box));
}

// ---- the hatches up in the city, each over one of the ladders ----
function clearNear(x, y) {
  for (let r = 0; r < 2400; r += 60) for (let k = 0; k < Math.max(1, r / 20); k++) {
    const a = k / Math.max(1, r / 20) * Math.PI * 2, px = Math.round(x + Math.cos(a) * r), py = Math.round(y + Math.sin(a) * r);
    if ([[0, 0], [110, 0], [-110, 0], [0, 40], [0, 90], [0, -90], [60, 40], [-60, 40]].every(([dx, dy]) => Aero.open(px + dx, py + dy))) return { x: px, y: py };
  }
  return { x, y };
}
export const HATCHES = [
  [Aero.PORT.x + 420, Aero.PORT.y - 260, 2], [Aero.CITY.x, Aero.CITY.y - 6000, 0], [Aero.CITY.x + 9000, Aero.CITY.y + 4500, 1],
  [Aero.CITY.x - 9000, Aero.CITY.y + 4500, 3], [Aero.CITY.x + 5000, Aero.CITY.y + 9200, 2], [Aero.CITY.x - 5000, Aero.CITY.y + 9200, 2],
].map(([x, y, ladder]) => ({ ...clearNear(x, y), ladder }));
const UP = [1, 2, 0, 3]; // the hatch each ladder (north, east, south, west) comes up by

// ---- where the fighting is: a middle, the walls the other side stays inside, and where you get up again ----
const plaza = (dx, dy) => {
  const c = clearNear(Aero.CITY.x + dx, Aero.CITY.y + dy), b = clearNear(c.x - 430, c.y + 90);
  return { x: c.x, y: c.y, box: [c.x - 600, c.y - 430, c.x + 600, c.y + 430], back: [b.x, b.y] };
};
// (Nobody may fight over or behind the reactor or a generator: there they cannot be reached, or seen.)
const floor = (x0, y0, x1, y1, back) => ({ x: O.x + (x0 + x1) / 2, y: O.y + (y0 + y1) / 2, box: box(x0, y0, x1, y1), back });
export const ARENAS = {
  heart: floor(-800, 200, 800, 590, at(-520, 430)), north: floor(-510, -2480, 510, -2060, at(-450, -2180)), east: floor(2590, -100, 3410, 390, at(2650, 200)),
  south: floor(-510, 2060, 510, 2450, at(-450, 2220)), west: floor(-3410, -100, -2590, 390, at(-2650, 200)),
  plaza: plaza(1000, 9000),
};
/** The four blown fuses up in the city. */
export const FUSES = [[-4500, 10500], [-6500, 5500], [500, 3500], [5500, 8500]].map(([x, y]) => { const s = clearNear(Aero.CITY.x + x, Aero.CITY.y + y); return [s.x, s.y]; });

const VALVE_BACK = [at(1100, -2400), at(3000, 700), at(-1100, 2400), at(-3000, -700)];
const FUSE_BACK = FUSES.map(([x, y]) => { const s = clearNear(x - 700, y + 200); return [s.x, s.y]; });

// ---- the ways the Stillers come ----
const corner = { ne: [3000, -2400], nw: [-3000, -2400], se: [3000, 2400], sw: [-3000, 2400] };
const ROUTES = [ // for each generator, the two ways to its switch
  [[corner.ne, [0, -2400], [0, -2490]], [corner.nw, [0, -2400], [0, -2490]]],
  [[corner.ne, [3000, -90], [3300, -90]], [corner.se, [3000, -90], [3300, -90]]],
  [[corner.se, [0, 2400], [0, 2500]], [corner.sw, [0, 2400], [0, 2500]]],
  [[corner.nw, [-3000, -90], [-3300, -90]], [corner.sw, [-3000, -90], [-3300, -90]]],
].map(ways => ways.map(way => way.map(([x, y]) => at(x, y))));
export const PULL = 300; // frames a Stiller needs at a switch

// ---- the grey crowd that fights back ----
export const GRUNTS = {
  puff: { hp: 9, speed: 1.7 },
  spitter: { hp: 12, speed: 1.4, every: 170 },
  zapper: { hp: 12, speed: 1.3, every: 160 },
  brute: { hp: 45, speed: 1.1, every: 190 },
};
const KINDS = ['puff', 'spitter', 'zapper', 'brute']; // a wave is how many of each

// ---- Vesper's team, and Vesper: fought with whatever powers you carry ----
export const HEARTS = 5;
const who = (name, title, look, hp, speed, every, moves, more = {}) => ({ name, title, look, hp, speed, every, moves, ...more });
export const BOSSES = {
  bulwark: who('BULWARK', 'THE THUNDERHEAD', 'bulwark', 220, 1.9, 110, ['slam', 'ring', 'slam'], { armor: true }),
  squall: who('SQUALL', 'THE WIND', 'squall', 380, 2.8, 85, ['fan', 'charge', 'gust', 'ring', 'charge']),
  haze: who('HAZE', 'THE FOG', 'haze', 340, 2.4, 95, ['split', 'fan', 'blink', 'ring']),
  cirra: who('CIRRA', 'THE FROST', 'cirra', 400, 2.6, 80, ['frost', 'fan', 'spray', 'ring']),
  volta: who('VOLTA', 'THE LIGHTNING', 'volta', 420, 3, 75, ['bolt', 'fan', 'blink', 'bolt', 'ring']),
  bulwark2: who('BULWARK', 'BACK AGAIN', 'bulwark', 170, 1.9, 130, ['slam', 'slam', 'ring'], { armor: true }),
  squall2: who('SQUALL', 'BACK AGAIN', 'squall', 250, 2.6, 110, ['fan', 'charge', 'gust']),
  haze2: who('HAZE', 'BACK AGAIN', 'haze', 230, 2.3, 120, ['split', 'fan', 'blink']),
  cirra2: who('CIRRA', 'BACK AGAIN', 'cirra', 250, 2.4, 110, ['frost', 'spray', 'ring']),
  vesper: who('VESPER', 'THE DUSK', 'vesper', 380, 2.9, 80, ['fan', 'blink', 'ring', 'spray']),
  vesper2: who('VESPER', 'THE BORROWED WINDS', 'vesper', 420, 3, 80, ['charge', 'gust', 'fan', 'call', 'frost', 'spray']),
  vesper3: who('VESPER', 'THE LONG NIGHT', 'vesper', 420, 3, 85, ['split', 'bolt', 'slam', 'blink', 'bolt'], { dark: true }),
  vesper4: who('VESPER', 'THE STORM CROWN', 'crown', 560, 3.1, 70, ['ring', 'bolt', 'slam', 'charge', 'frost', 'fan', 'call', 'gust'], { switches: true }),
};

// ---- the story, in order. Every step is a checkpoint. ----
const scene = id => ({ scene: id });
const mob = (ch, arena, goal, ...waves) => ({ ch, mob: arena, goal, waves });
const boss = (ch, arena, goal, ...ids) => ({ ch, boss: ids, arena, goal });
export const STEPS = [
  scene('flicker'),
  { ch: 1, hatch: true, goal: 'FIND A HATCH DOWN TO THE WORKS' },
  scene('below'),
  { ch: 1, stillers: { n: 7, every: 420, speed: 2.2 }, goal: 'STOP THE STILLERS' },
  scene('puffs'),
  mob(1, 'east', 'CLEAR THE EAST HALL', [5, 0, 0, 0], [5, 1, 0, 0], [4, 2, 0, 0], [3, 2, 0, 1]),
  scene('thud'),
  boss(1, 'east', 'BEAT BULWARK', 'bulwark'),
  scene('valves'),
  { ch: 2, points: VALVES, name: 'VALVE', goal: 'OPEN THE COOLANT VALVES', stillers: { n: 99, every: 900, speed: 2.4 }, guard: [3, 1, 0, 0] },
  scene('hiss'),
  boss(2, 'west', 'BEAT SQUALL', 'squall'),
  scene('upstairs'),
  { ch: 3, points: FUSES, name: 'FUSE', goal: 'REPAIR THE CITY FUSES', guard: [3, 1, 1, 0] },
  scene('haze'),
  boss(3, 'plaza', 'BEAT HAZE', 'haze'),
  scene('taken'),
  mob(4, 'west', 'BREAK THROUGH THE WEST HALL', [3, 0, 3, 0], [2, 3, 1, 0], [3, 0, 2, 2]),
  mob(4, 'south', 'BREAK THROUGH THE SOUTH HALL', [6, 2, 0, 0], [0, 3, 3, 0], [4, 2, 2, 1]),
  scene('cirra'),
  boss(4, 'north', 'BEAT CIRRA AND FREE NIMBUS', 'cirra'),
  scene('freed'),
  { ch: 5, stillers: { n: 14, every: 300, speed: 2.6 }, goal: 'HOLD THE GENERATORS', guard: [2, 1, 0, 0] },
  scene('volta'),
  boss(5, 'south', 'BEAT VOLTA', 'volta'),
  scene('truth'),
  mob(5, 'heart', 'DEFEND THE HEART', [6, 2, 2, 0], [4, 3, 3, 1], [5, 3, 2, 2]),
  scene('team'),
  boss(5, 'heart', 'BEAT BULWARK AND SQUALL', 'bulwark2', 'squall2'),
  scene('team2'),
  boss(5, 'heart', 'BEAT HAZE AND CIRRA', 'haze2', 'cirra2'),
  scene('duel'),
  boss(5, 'heart', 'FIGHT VESPER  (1 OF 4)', 'vesper'),
  scene('duel2'),
  boss(5, 'heart', 'FIGHT VESPER  (2 OF 4)', 'vesper2'),
  scene('duel3'),
  boss(5, 'heart', 'FIGHT VESPER  (3 OF 4)', 'vesper3'),
  scene('duel4'),
  boss(5, 'heart', 'FIGHT VESPER  (4 OF 4)', 'vesper4'),
  scene('beaten'),
  { ch: 5, pick: true, goal: 'CHOOSE A LEVER AT THE HEART' },
  { ch: 5, done: true, goal: 'THE POWER STAYS ON', stillers: { n: 10, every: 340, speed: 2.8 }, guard: [2, 1, 0, 0] },
];
const LAST = STEPS.length - 1;
export const step = w => STEPS[w.step];
export const stepOf = id => STEPS.findIndex(s => s.boss?.includes(id));

// ---- cutscenes ----
const FIRST = Aero.MARKS.find(m => m.key === 'first');
const line = (cam, speaker, text, more = {}) => ({ cam, who: speaker, text, ...more });
const skyward = [FIRST.cx, FIRST.cy - 300];
const a = (name, x, y, x1 = x, y1 = y) => [name, ...at(x, y), ...at(x1, y1)];
const inCity = (name, dx, dy, dx1 = dx, dy1 = dy) => { const p = ARENAS.plaza; return [name, p.x + dx, p.y + dy, p.x + dx1, p.y + dy1]; };
const nim = ['nimbus', ...NIMBUS];
const heart = at(0, 300);
const team = (...names) => names.map((n, k) => a(n, -480 + k * 240, 1000, -380 + k * 190, 470));

export const SCENES = {
  flicker: [
    line('player', '', 'THE LIGHTS OF THE CITY STUTTER.', { fx: 'flicker' }),
    line(skyward, '', 'ONE BY ONE, THE TOWERS GO DARK.', { fx: 'dark' }),
    line(skyward, '', 'SOMEWHERE FAR BELOW YOUR FEET, SOMETHING VERY LARGE GIVES A TIRED SIGH.', { fx: 'dark' }),
    line('player', 'NIMBUS', 'IS ANYBODY UP THERE? HELLO? THIS IS NIMBUS, KEEPER OF THE WORKS.'),
    line('player', 'NIMBUS', 'THE ENGINES UNDER YOUR FEET HOLD THIS CITY IN THE SKY. SOMEBODY IS SWITCHING THEM OFF.', { fx: 'flicker' }),
    line('player', 'NIMBUS', 'I AM ONE OLD CLOUD WITH A SORE BACK. I CANNOT BE EVERYWHERE AT ONCE.'),
    line('hatch', 'NIMBUS', 'GET DOWN HERE. TAKE A HATCH: THERE IS ONE RIGHT BY THE BUBBLE CAR.'),
  ],
  below: [
    line(at(0, 0), 'NIMBUS', 'THERE YOU ARE. THIS IS THE HEART. EVERY LIGHT, TREE, POOL AND TOWER DRINKS FROM IT.', { actors: [nim] }),
    line(at(0, 0), 'NIMBUS', 'I HAVE KEPT HER TURNING FOR FORTY YEARS. SHE HAS NEVER ONCE GONE OUT.', { actors: [nim] }),
    line(at(0, -2560), 'NIMBUS', 'FOUR GENERATORS FEED HER. THIS IS NORTH.', { actors: [nim] }),
    line(at(3200, -150), 'NIMBUS', 'EAST, SOUTH AND WEST LIKEWISE. A SWITCH DOWN DRAINS US. IF THE POWER RUNS OUT, WE FALL.', { actors: [nim] }),
    line(at(3000, -2300), 'VESPER', 'FALL? NO, NIMBUS. SETTLE. GENTLY, DOWN WHERE CLOUDS BELONG.', { actors: [a('vesper', 3000, -1700, 3000, -2350), a('stiller1', 3150, -1600, 2900, -2450), a('stiller2', 3000, -1500, 2650, -2350)] }),
    line(NIMBUS, 'NIMBUS', 'VESPER. AND THE STILLERS. OF COURSE IT IS.', { actors: [nim] }),
    line(at(3000, -2300), 'VESPER', 'STRANGER, THIS IS NOT YOUR CITY. GO BACK UPSTAIRS. BUY SOMETHING SHINY. STAY OUT OF OUR WAY.', { actors: [a('vesper', 3000, -2350), a('stiller1', 2900, -2450, 1600, -2400), a('stiller2', 2850, -2350, 3000, -1100)] }),
    line(NIMBUS, 'NIMBUS', 'DO NOT LET THEM HOLD A SWITCH. CATCH THEM WITH E, OR HIT THEM WITH A POWER.', { actors: [nim] }),
    line(NIMBUS, 'NIMBUS', 'IF ONE GOES DOWN, PUT IT BACK UP WITH E. M SHOWS YOU THE WHOLE OF THE WORKS.', { actors: [nim] }),
  ],
  puffs: [
    line(NIMBUS, 'NIMBUS', 'THAT IS THE FIRST LOT SEEN OFF. NICELY DONE.', { actors: [nim] }),
    line(at(3000, 0), 'VESPER', 'PUSHING SWITCHES WAS THE POLITE WAY. WE HAVE AN IMPOLITE ONE.', { actors: [a('vesper', 3300, 200), a('grunt1', 3000, -500, 2850, 40), a('grunt2', 3100, -500, 3050, 100), a('grunt3', 3200, -500, 3250, 30)] }),
    line(NIMBUS, 'NIMBUS', 'PUFFS IN THE EAST HALL, A WHOLE SQUALL OF THEM. THESE ONES BITE.', { actors: [nim] }),
    line(NIMBUS, 'NIMBUS', 'YOU HAVE POWERS OF YOUR OWN. CLICK, SPACE, WHATEVER YOU CARRY. USE THEM.', { actors: [nim] }),
    line(NIMBUS, 'NIMBUS', 'FIVE KNOCKS AND YOU ARE DOWN, AND WE START THAT PART AGAIN. SO DO NOT STAND STILL.', { actors: [nim] }),
  ],
  thud: [
    line(at(3000, 0), '', 'THE FLOOR OF THE EAST HALL SHAKES. SOMETHING IS COMING THROUGH THE CEILING.', { fx: 'alarm' }),
    line(at(3000, 0), 'VESPER', 'SEEN OFF MY LITTLE ONES, HAVE YOU? THEN MEET MY FRIENDS. THERE ARE FIVE.', { actors: [a('vesper', 3350, 150)] }),
    line(at(3000, 0), 'VESPER', 'THIS IS BULWARK, THE THUNDERHEAD.', { actors: [a('vesper', 3350, 150), a('bulwark', 3000, -700, 3000, 40)] }),
    line(at(3000, 0), 'BULWARK', 'SWITCH. OFF. NOW.', { fx: 'alarm', actors: [a('bulwark', 3000, 40)] }),
    line(NIMBUS, 'NIMBUS', 'HIS CLOUD IS SO THICK THAT MOST OF WHAT YOU THROW JUST SINKS IN.', { actors: [nim] }),
    line(NIMBUS, 'NIMBUS', 'WAIT FOR HIM TO SLAM. IT WINDS HIM. THEN GIVE HIM EVERYTHING, AND KEEP OUT OF THE RED RINGS.', { actors: [nim] }),
  ],
  valves: [
    line(at(3000, 0), 'BULWARK', 'OOF. SORRY, VESPER.', { actors: [a('bulwark', 3000, 40), a('vesper', 3300, 150)] }),
    line(at(3000, 0), 'VESPER', 'NEVER BE SORRY. GO AND SIT DOWN. SQUALL HAS A BETTER IDEA.', { actors: [a('bulwark', 3000, 40, 3000, -700), a('vesper', 3300, 150)] }),
    line(NIMBUS, 'NIMBUS', 'HEAR THAT HISSING?', { actors: [nim] }),
    line(at(1800, -2400), 'NIMBUS', 'THEY HAVE SHUT THE FOUR COOLANT VALVES IN THE RING TUNNELS. THE HEART IS OVERHEATING.', { fx: 'alarm' }),
    line(at(1800, -2400), 'SQUALL', 'SHUT TIGHT, AND MY PUFFS ARE SITTING ON EVERY ONE. COME AND TRY!', { actors: [a('squall', 1800, -2900, 1800, -2400)] }),
    line(at(0, 0), 'VESPER', 'LET HER SLEEP. WHY WILL NOBODY LET HER SLEEP?', { fx: 'flicker' }),
    line(NIMBUS, 'NIMBUS', 'OPEN EVERY VALVE, THREE TURNS EACH. BEAT THE GUARDS FIRST. AND WATCH THOSE SWITCHES.', { actors: [nim] }),
  ],
  hiss: [
    line(at(-3000, 0), '', 'THE COOLANT RUSHES BACK. FROM THE WEST HALL COMES A HOWL OF WIND.', { fx: 'alarm' }),
    line(at(-3000, 0), 'SQUALL', 'THE VALVES! ALL THAT WORK! DO YOU KNOW HOW TIGHT I TURNED THOSE?', { actors: [a('squall', -3000, 700, -3000, 40)] }),
    line(at(-3000, 0), 'SQUALL', 'RIGHT. NO MORE SNEAKING. I LIKE IT LOUD. LOUD, AND THEN QUIET FOR EVER.', { actors: [a('squall', -3000, 40)] }),
    line(NIMBUS, 'NIMBUS', 'SQUALL IS THE WIND. THEY CHARGE, AND THEY BLOW YOU ABOUT.', { actors: [nim] }),
    line(NIMBUS, 'NIMBUS', 'GET OUT OF THE LINE WHEN THEY WIND UP.', { actors: [nim] }),
  ],
  upstairs: [
    line(at(-3000, 0), 'SQUALL', 'ALL BLOWN OUT... VESPER, THIS ONE IS GOOD.', { actors: [a('squall', -3000, 40), a('vesper', -3300, 160)] }),
    line(at(-3000, 0), 'VESPER', 'THEN WE STOP FIGHTING DOWN HERE. HAZE. THE FUSES.', { actors: [a('squall', -3000, 40), a('vesper', -3300, 160), a('haze', -2700, 160)] }),
    line(skyward, '', 'UP IN THE CITY, FOUR BOOMS. WHOLE DISTRICTS BLINK OUT.', { fx: 'dark' }),
    line(skyward, 'NIMBUS', 'THE CITY FUSES! THE TRAMS HAVE STOPPED. THE FOUNTAINS HAVE STOPPED. PEOPLE ARE FRIGHTENED.', { fx: 'flicker' }),
    line(NIMBUS, 'NIMBUS', 'GO UP ANY LADDER. FOUR FUSE BOXES, AND THE ARROW WILL TAKE YOU TO EACH.', { actors: [nim] }),
    line(NIMBUS, 'NIMBUS', 'THEY WILL BE GUARDED. THEY ARE LEARNING.', { actors: [nim] }),
  ],
  haze: [
    line(skyward, '', 'WINDOW BY WINDOW, THE CITY LIGHTS UP AGAIN.', { fx: 'born' }),
    line([ARENAS.plaza.x, ARENAS.plaza.y], '', 'A FOG ROLLS ACROSS THE PLAZA, AGAINST THE WIND.', { fx: 'flicker' }),
    line([ARENAS.plaza.x, ARENAS.plaza.y], 'HAZE', 'YOU HAVE MENDED SOMETHING THAT WAS QUIET. THAT WAS UNKIND.', { actors: [inCity('haze', 0, -300, 0, 0)] }),
    line([ARENAS.plaza.x, ARENAS.plaza.y], 'HAZE', 'DO YOU SEE ME? DO YOU SEE ME AGAIN? WHICH OF US WILL YOU HIT?', { actors: [inCity('haze', 0, 0), inCity('haze1', 0, 0, -280, 90), inCity('haze2', 0, 0, 280, 90)] }),
    line([ARENAS.plaza.x, ARENAS.plaza.y], 'NIMBUS', 'HAZE MAKES COPIES. ONLY THE REAL ONE CASTS A SHADOW. WATCH THE GROUND.', { actors: [inCity('haze', 0, 0)] }),
  ],
  taken: [
    line([ARENAS.plaza.x, ARENAS.plaza.y], 'HAZE', 'I ONLY HAD TO KEEP YOU BUSY, DEAR.', { actors: [inCity('haze', 0, 0, 0, -600)] }),
    line(NIMBUS, 'NIMBUS', 'LOVELY WORK UP THERE, I WAS JUST SAYING TO... WHO LET THE COLD IN?', { actors: [nim] }),
    line(NIMBUS, 'CIRRA', 'HELLO, OLD CLOUD. YOU ARE COMING WITH ME.', { fx: 'alarm', actors: [nim, a('cirra', -900, 330, -700, 330), a('vesper', -440, 330)] }),
    line(NIMBUS, 'VESPER', 'YOU TAUGHT ME EVERY PIPE DOWN HERE, NIMBUS. NOW YOU CAN WATCH ME CLOSE THEM.', { actors: [a('nimbus', -620, 330, -620, -900), a('cirra', -700, 330, -700, -900), a('vesper', -440, 330, -440, -900)] }),
    line(at(0, -2400), 'NIMBUS', 'THE NORTH HALL! THEY HAVE PUT PUFFS IN THE WEST AND SOUTH HALLS TO SLOW YOU. DO NOT WORRY ABOUT ME!', { fx: 'flicker' }),
    line(at(0, -2400), 'NIMBUS', '...WORRY ABOUT ME A BIT. IT IS VERY COLD.', { actors: [a('nimbus', 0, -2450), a('cirra', 260, -2400)] }),
  ],
  cirra: [
    line(at(0, -2400), 'CIRRA', 'YOU CAME. ALL THAT WAY, FOR AN OLD ENGINEER.', { actors: [a('nimbus', 320, -2500), a('cirra', 0, -2350)] }),
    line(at(0, -2400), 'NIMBUS', 'I AM FROZEN TO A PIPE. TAKE YOUR TIME. NO, DO NOT TAKE YOUR TIME.', { actors: [a('nimbus', 320, -2500), a('cirra', 0, -2350)] }),
    line(at(0, -2400), 'CIRRA', 'VESPER SAYS NOBODY MAY BE HURT. VESPER DID NOT SAY ANYTHING ABOUT CHILLED.', { fx: 'alarm', actors: [a('nimbus', 320, -2500), a('cirra', 0, -2350)] }),
    line(at(0, -2400), 'NIMBUS', 'HER FROST SLOWS YOUR FEET. STEP OFF THE BLUE PATCHES!', { actors: [a('nimbus', 320, -2500), a('cirra', 0, -2350)] }),
  ],
  freed: [
    line(at(0, -2400), 'CIRRA', 'MELTING. HOW EMBARRASSING.', { actors: [a('nimbus', 320, -2500), a('cirra', 0, -2350, 0, -3000)] }),
    line(at(0, -2400), 'NIMBUS', 'THANK YOU. TRULY. FORTY YEARS, AND NOBODY EVER CAME DOWN HERE FOR ME.', { actors: [a('nimbus', 320, -2500, 120, -2350)] }),
    line(at(0, -2400), 'NIMBUS', 'YOU HEARD THEM. I TAUGHT VESPER. THEY WERE MY APPRENTICE, ONCE. THE BEST I HAD.', { actors: [a('nimbus', 120, -2350)] }),
    line(at(0, -2400), 'NIMBUS', 'ONE DAY THEY PUT DOWN THE SPANNER, SAID THE ENGINES WERE WRONG, AND WALKED OUT.', { actors: [a('nimbus', 120, -2350)] }),
    line(at(0, -2400), 'NIMBUS', 'I DID NOT ASK WHY. I WAS TOO CROSS TO ASK.', { actors: [a('nimbus', 120, -2350)] }),
    line(at(3300, -90), 'NIMBUS', 'THEY ARE GOING FOR THE SWITCHES WITH EVERYTHING THEY HAVE LEFT. HOLD ALL FOUR.', { fx: 'alarm' }),
  ],
  volta: [
    line(at(0, 2400), '', 'EVERY PIPE IN THE WORKS CRACKLES.', { fx: 'flicker' }),
    line(at(0, 2400), 'VOLTA', 'SWITCHES! SWITCHES ARE SO SLOW. WHY PULL ONE WHEN YOU CAN BURN IT OUT?', { fx: 'alarm', actors: [a('volta', 0, 2900, 0, 2350)] }),
    line(at(0, 2400), 'VOLTA', 'FIVE OF US, SAID VESPER. I AM THE FIFTH. I AM ALSO THE FASTEST. AND THE BEST.', { actors: [a('volta', 0, 2350)] }),
    line(NIMBUS, 'NIMBUS', 'LIGHTNING. YOU WILL SEE THE LINES BEFORE IT STRIKES. STAND BETWEEN THEM.', { actors: [nim] }),
  ],
  truth: [
    line(heart, 'VESPER', 'NO MORE FRIENDS IN THE WAY. I WANT YOU TO SEE SOMETHING.', { actors: [a('vesper', 0, 1500, 130, 420), nim] }),
    line(heart, 'VESPER', 'DO YOU KNOW WHAT THE ENGINES DRINK, STRANGER? WEATHER.', { actors: [a('vesper', 130, 420), nim] }),
    line(heart, 'VESPER', 'EVERY CLOUD THAT MIGHT HAVE FORMED FOR A HUNDRED LEAGUES GOES INTO THOSE INTAKES AND COMES OUT AS LIGHT.', { actors: [a('vesper', 130, 420), nim] }),
    line(at(0, 420), 'VESPER', 'THIS IS WISP. THE LAST CLOUD EVER BORN UP HERE. TWELVE YEARS AGO. NOTHING SINCE.', { actors: [a('vesper', 130, 420), a('wisp', 260, 470), nim] }),
    line(at(0, 420), 'WISP', 'I HAVE NEVER MET ANYBODY SMALLER THAN ME. I WOULD LIKE TO.', { actors: [a('vesper', 130, 420), a('wisp', 260, 470), nim] }),
    line(NIMBUS, 'NIMBUS', 'I TUNED THOSE INTAKES MYSELF. I NEVER ASKED WHERE THE AIR CAME FROM.', { actors: [a('vesper', 130, 420), a('wisp', 260, 470), nim] }),
    line(NIMBUS, 'NIMBUS', 'YOU ARE RIGHT, VESPER. BUT DROP A CITY AND YOU HURT EVERYONE IN IT. THERE HAS TO BE ANOTHER WAY.', { actors: [a('vesper', 130, 420), a('wisp', 260, 470), nim] }),
    line(heart, 'VESPER', 'TWELVE YEARS I WAITED FOR ANOTHER WAY. STILLERS! ALL OF YOU! TAKE THE HEART!', { fx: 'alarm', actors: [a('vesper', 130, 420), a('grunt1', -900, 150, -500, 250), a('grunt2', 900, 150, 500, 250), nim] }),
  ],
  team: [
    line(heart, 'VESPER', 'YOU HAVE BEATEN MY WHOLE CROWD. FINE. TEAM. UP YOU GET.', { actors: [a('vesper', 0, 200), nim] }),
    line(heart, 'BULWARK', 'SAT DOWN. FEEL BETTER.', { actors: [a('vesper', 0, 200), ...team('bulwark', 'squall', 'haze', 'cirra', 'volta')] }),
    line(heart, 'SQUALL', 'WE DO NOT LEAVE VESPER ON THEIR OWN. NOT EVER.', { actors: [a('vesper', 0, 200), ...team('bulwark', 'squall', 'haze', 'cirra', 'volta')] }),
    line(heart, 'VOLTA', 'I AM TOO BURNT OUT TO FIGHT BUT I CAN CHEER VERY LOUDLY.', { actors: [a('vesper', 0, 200), ...team('bulwark', 'squall', 'haze', 'cirra', 'volta')] }),
    line(heart, 'NIMBUS', 'TWO AT ONCE: BULWARK AND SQUALL. PICK ONE AND FINISH THEM, AND WATCH THE OTHER.', { fx: 'alarm', actors: [a('bulwark', -350, 420), a('squall', 350, 420), nim] }),
  ],
  team2: [
    line(heart, 'HAZE', 'OUR TURN, DEAR.', { actors: [a('haze', -350, 420), a('cirra', 350, 420), nim] }),
    line(heart, 'CIRRA', 'THE COLD AND THE FOG. YOU WILL NOT SEE IT COMING, AND YOU WILL NOT RUN FROM IT.', { fx: 'flicker', actors: [a('haze', -350, 420), a('cirra', 350, 420), nim] }),
    line(NIMBUS, 'NIMBUS', 'SHADOWS FOR HAZE, FEET OFF THE BLUE FOR CIRRA. ALMOST THERE.', { actors: [nim] }),
  ],
  duel: [
    line(heart, 'VESPER', 'ENOUGH. GET BACK, ALL OF YOU. I WILL NOT WATCH YOU GET HURT FOR ME AGAIN.', { actors: [a('vesper', 130, 420), ...team('bulwark', 'squall', 'haze', 'cirra', 'volta')] }),
    line(heart, 'VESPER', 'NIMBUS TAUGHT ME THIS MACHINE. I TAUGHT MYSELF WHAT IT COSTS.', { actors: [a('vesper', 130, 420), nim] }),
    line(heart, 'NIMBUS', 'VESPER, PLEASE. I AM LISTENING NOW.', { actors: [a('vesper', 130, 420), nim] }),
    line(heart, 'VESPER', 'NOW IS TWELVE YEARS LATE. I WILL PULL THE HEART MYSELF. THROUGH YOU, STRANGER.', { fx: 'alarm', actors: [a('vesper', 130, 420, 0, 200), nim] }),
    line(heart, 'NIMBUS', 'THIS IS IT. IF YOU GO DOWN, GET UP AND GO AGAIN. THE CITY IS RIGHT BEHIND YOU.', { actors: [a('vesper', 0, 200), nim] }),
  ],
  duel2: [
    line(heart, 'VESPER', 'YOU HIT LIKE YOU MEAN IT. SO DO THEY.', { actors: [a('vesper', 0, 250), nim] }),
    line(heart, 'BULWARK', 'TAKE MINE, VESPER.', { actors: [a('vesper', 0, 250), a('bulwark', -500, 500), a('squall', 500, 500), a('cirra', 0, 600)] }),
    line(heart, 'VESPER', 'THE WIND. THE FROST. THE WHOLE CROWD. THEY LEND IT ALL TO ME.', { fx: 'alarm', actors: [a('vesper', 0, 250)] }),
  ],
  duel3: [
    line(heart, 'VESPER', 'DO YOU KNOW WHAT THIS CITY HAS NEVER HAD? A NIGHT.', { actors: [a('vesper', 0, 250), nim] }),
    line(heart, 'VESPER', 'LET ME SHOW YOU ONE.', { fx: 'dark', actors: [a('vesper', 0, 250)] }),
    line(heart, 'NIMBUS', 'STAY SHARP! WATCH FOR THE LINES AND THE RINGS. ONLY THE REAL ONE HAS A SHADOW.', { fx: 'dark', actors: [a('vesper', 0, 250), nim] }),
  ],
  duel4: [
    line(heart, 'VESPER', 'I CANNOT STOP. IF I STOP, THEN IT WAS ALL FOR NOTHING.', { actors: [a('vesper', 0, 250), nim] }),
    line(heart, 'WISP', 'VESPER? YOU ARE GOING ALL BIG AND SCARY.', { actors: [a('vesper', 0, 250), a('wisp', 420, 480), nim] }),
    line(heart, 'VESPER', 'CLOSE YOUR EARS, LITTLE ONE.', { actors: [a('vesper', 0, 250), a('wisp', 420, 480, 700, 500), nim] }),
    line(heart, '', 'VESPER DRAWS IN EVERY DROP FROM THE INTAKES AND RISES, CROWNED IN STORM.', { fx: 'alarm', actors: [a('crown', 0, 250), nim] }),
    line(heart, 'NIMBUS', 'THE SWITCHES WILL GO TOO. ONE LAST TIME, FRIEND. HOLD ON.', { fx: 'flicker', actors: [a('crown', 0, 250), nim] }),
  ],
  beaten: [
    line(heart, '', 'THE STORM BREAKS. WHAT IS LEFT IS SMALL, AND PURPLE, AND VERY TIRED.', { actors: [a('vesper', 130, 420), nim] }),
    line(heart, 'VESPER', 'ENOUGH. ENOUGH. YOU WIN. KEEP YOUR LIGHTS.', { actors: [a('vesper', 130, 420), nim] }),
    line(at(0, 420), 'WISP', 'VESPER? IS IT ALWAYS GOING TO BE THIS LOUD?', { actors: [a('vesper', 130, 420), a('wisp', 700, 500, 260, 470), nim] }),
    line(at(0, 420), 'VESPER', 'I DO NOT KNOW, LITTLE ONE. I DO NOT KNOW.', { actors: [a('vesper', 130, 420), a('wisp', 260, 470), nim] }),
    line(NIMBUS, 'NIMBUS', 'IT NEED NOT BE. THE HEART CAN RUN SOFT AT NIGHT AND DRINK HALF AS MUCH. I COULD BUILD THAT.', { actors: [a('vesper', 130, 420), a('wisp', 260, 470), nim] }),
    line(NIMBUS, 'NIMBUS', '...WE COULD BUILD THAT, VESPER. IF YOU STILL REMEMBER WHICH END OF A SPANNER IS WHICH.', { actors: [a('vesper', 130, 420), a('wisp', 260, 470), nim] }),
    line(heart, 'VESPER', 'THE HEAVY END GOES IN YOUR HAND, OLD MAN.', { actors: [a('vesper', 130, 420), a('wisp', 260, 470), nim] }),
    line(at(0, 420), 'NIMBUS', 'OR SHE RUNS FLAT OUT, AS SHE ALWAYS HAS. YOU KEPT HER ALIVE. YOU CHOOSE: ONE OF THE TWO LEVERS BY THE HEART.', { actors: [a('vesper', 130, 420), a('wisp', 260, 470), nim] }),
  ],
  share: [
    line(at(0, 0), '', 'THE ENGINES SOFTEN TO A PURR. THE CITY DIMS TO A WARM GLOW.', { actors: [a('vesper', 130, 420), a('wisp', 260, 470), nim] }),
    line(skyward, '', 'FOR THE FIRST TIME, THE SKY CITY HAS AN EVENING.'),
    line(skyward, '', 'AND FOR THE FIRST TIME IN TWELVE YEARS, A NEW CLOUD FORMS OVER THE DECK.', { fx: 'born' }),
    line(at(0, 420), 'WISP', 'IT IS SMALLER THAN ME. IT IS SO MUCH SMALLER THAN ME!', { actors: [a('vesper', 130, 420), a('wisp', 260, 470), nim] }),
    line(heart, 'VESPER', 'THANK YOU. THE STILLERS WILL TAKE THE NIGHT SHIFT. SOMEBODY HAS TO.', { actors: [a('vesper', 130, 420), a('wisp', 260, 470), ...team('bulwark', 'squall', 'haze', 'cirra', 'volta')] }),
    line(NIMBUS, 'NIMBUS', 'AND SOMEBODY HAS TO CHECK THAT THEY DO. COME BACK ANY TIME, FRIEND.', { actors: [nim] }),
  ],
  all: [
    line(at(0, 0), '', 'THE ENGINES ROAR. EVERY WINDOW IN THE CITY BLAZES.', { actors: [a('vesper', 130, 420), nim] }),
    line(skyward, '', 'THE SKY CITY SHINES FROM ONE END OF THE WORLD TO THE OTHER.'),
    line(heart, 'VESPER', 'THEN WE WILL ASK AGAIN. AND AGAIN. CLOUDS ARE VERY PATIENT.', { actors: [a('vesper', 130, 420, 0, 1600), nim] }),
    line(NIMBUS, 'NIMBUS', 'SHE STAYS UP, BRIGHT AS EVER. BUT I SHALL BE THINKING ABOUT WHAT THEY SAID.', { actors: [nim] }),
  ],
  blackout: [
    line('player', '', 'EVERY LIGHT DIES. THE DECK LURCHES.', { fx: 'dark' }),
    line('player', 'NIMBUS', 'THE BATTERIES HAVE CAUGHT HER! ONE MORE TRY: SWITCHES UP, AND STAY SHARP.', { fx: 'flicker' }),
  ],
};
export const stepTime = s => 150 + s.text.length * 5; // frames before a line moves on by itself

// ---- the state ----
export const fresh = () => ({ v: 3, step: 0, sub: 0, live: false, power: 100, off: [false, false, false, false], foes: [], sent: 0, seen: 0, next: 180,
  valves: [0, 0, 0, 0], guarded: [false, false, false, false], mobs: [], bosses: [], shots: [], marks: [], patches: [], poofs: [], gust: null, n: 0,
  scene: null, wait: 0, ending: null, night: false });
export function grow(ws) {
  const old = ws.works;
  if (old?.v === 3) return old;
  const w = fresh();
  if (old?.act === 6) Object.assign(w, { step: LAST, ending: old.ending }); // (finished the short story)
  return (ws.works = w);
}

const say = (p, text) => { p.notice = text; p.noticeId = (p.noticeId ?? 0) + 1; };
const everyone = (crew, text) => crew.forEach(p => say(p, text));
function play(w, id) { w.scene = { id, i: 0, t: 0 }; }
function clear(w) {
  Object.assign(w, { live: false, power: 100, off: [false, false, false, false], foes: [], sent: 0, seen: 0, next: 180, mobs: [], bosses: [], shots: [], marks: [], patches: [], poofs: [], gust: null, night: false });
}
function goTo(w, i) {
  clear(w);
  Object.assign(w, { step: Math.min(i, LAST), sub: 0, valves: [0, 0, 0, 0], guarded: [false, false, false, false] });
}
function advance(w) {
  const s = w.scene;
  if (++s.i < SCENES[s.id].length) { s.t = 0; return; }
  w.scene = null;
  if (s.id === 'blackout') return restart(w);
  if (s.id === 'share' || s.id === 'all') w.ending = s.id;
  goTo(w, w.step + 1);
}

/** Where this step gets you up again: beside the fight, or short of the nearest thing to mend. */
function back(w, p) {
  const s = step(w);
  if (s.mob) return ARENAS[s.mob].back;
  if (s.arena) return ARENAS[s.arena].back;
  if (s.points) {
    const k = s.points.indexOf(s.points.reduce((a, b) => (Math.hypot(a[0] - p.x, a[1] - p.y) <= Math.hypot(b[0] - p.x, b[1] - p.y) ? a : b)));
    return (s.points === FUSES ? FUSE_BACK : VALVE_BACK)[k];
  }
  return ARENAS.heart.back;
}
function toStart(w, p) {
  const [x, y] = back(w, p);
  Object.assign(p, { x, y, climb: 40, chill: 0 });
  p.works = { hp: HEARTS, inv: 150 };
  delete p.game;
}
const hearts = p => (p.works ??= { hp: HEARTS, inv: 0 });
const heal = crew => crew.forEach(p => { hearts(p).hp = HEARTS; });
/** This step again, from the top: whoever was in the middle of the story keeps everything before it. */
function restart(w) {
  clear(w);
  w.guarded = w.valves.map(v => v >= TURNS);
}
/** A blow lands on you: a heart gone, and at none that part starts over. */
function hurt(w, p, crew) {
  const h = hearts(p);
  if (h.inv > 0 || p.power?.kind === 'veil' || p.hover?.on) return;
  h.hp--; h.inv = 70;
  if (h.hp > 0) return say(p, `HIT!  ${h.hp} ${h.hp === 1 ? 'HEART' : 'HEARTS'} LEFT`);
  const foe = w.bosses.length ? BOSSES[w.bosses[0].id].name : 'THE STILLERS';
  if (crew.length <= 1) restart(w);
  toStart(w, p);
  say(p, `${foe} KNOCKED YOU OUT. THIS PART AGAIN.`);
}

const shot = (w, x, y, angle, speed, c) => w.shots.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, t: 0, c });
const poof = (w, x, y) => w.poofs.push({ x, y, t: 0 });
const clamp = (e, [x0, y0, x1, y1]) => { e.x = Math.max(x0, Math.min(x1, e.x)); e.y = Math.max(y0, Math.min(y1, e.y)); };
const shove = (p, dx, dy) => { const ok = below(p.y) ? open : Aero.open; if (ok(p.x + dx, p.y)) p.x += dx; if (ok(p.x, p.y + dy)) p.y += dy; };
const nearestTo = (list, e) => list.reduce((b, p) => (Math.hypot(p.x - e.x, p.y - e.y) < Math.hypot(b.x - e.x, b.y - e.y) ? p : b));

/** Some of the grey crowd, stepping out of the mist round (x, y). */
function spawn(w, counts, x, y, rx, ry, walls) {
  const kinds = counts.flatMap((n, k) => Array(n).fill(KINDS[k]));
  kinds.forEach((k, i) => {
    const angle = (i / kinds.length) * Math.PI * 2 + (w.n % 7);
    const m = { id: ++w.n, k, x: x + Math.cos(angle) * rx, y: y + Math.sin(angle) * ry, hp: GRUNTS[k].hp, max: GRUNTS[k].hp, t: -45, hold: 0, hurt: 0, dash: null, box: walls };
    clamp(m, walls);
    w.mobs.push(m);
  });
}
function summon(w, ids, arena) {
  w.bosses = ids.map((id, i) => {
    const b = BOSSES[id];
    return { id, n: ++w.n, hp: b.hp, max: b.hp, x: arena.x + (ids.length > 1 ? (i ? 320 : -320) : 160), y: arena.y, t: -40 - i * 40, k: 0, hurt: 0, hold: 0, open: 0, slam: 0, dash: null, box: arena.box };
  });
}

function gruntTick(w, m, here, crew) {
  const g = GRUNTS[m.k];
  if (m.hurt > 0) m.hurt--;
  if (++m.t < 0 || !here.length || m.hold > 0) { if (m.hold > 0) m.hold--; return; }
  const p = nearestTo(here, m), dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy) || 1;
  if (m.dash) {
    if (m.dash.wait > 0) m.dash.wait--;
    else { m.x += m.dash.vx; m.y += m.dash.vy; if (--m.dash.go <= 0) m.dash = null; }
  } else {
    const want = m.k === 'spitter' ? (d > 380 ? 1 : d < 260 ? -0.8 : 0) : d > 40 ? 1 : 0;
    m.x += dx / d * g.speed * want; m.y += dy / d * g.speed * want;
    if (g.every && m.t % g.every === g.every - 1) {
      if (m.k === 'spitter') shot(w, m.x, m.y, Math.atan2(dy, dx), 4.2, 'mob');
      else if (m.k === 'zapper' && d < 480) m.dash = { wait: 45, go: 24, vx: dx / d * 11, vy: dy / d * 11 };
      else if (m.k === 'brute' && d < 280) { w.marks.push({ x: m.x, y: m.y, r: 190, t: 0 }); m.hold = 70; }
    }
  }
  for (const o of w.mobs) if (o !== m) { const ox = m.x - o.x, oy = m.y - o.y, od = Math.hypot(ox, oy); if (od > 0 && od < 70) { m.x += ox / od * 0.8; m.y += oy / od * 0.8; } }
  clamp(m, m.box);
  for (const q of here) if (Math.hypot(q.x - m.x, q.y - m.y) < (m.k === 'brute' ? 80 : 48)) hurt(w, q, crew);
}

function bossTick(state, w, b, here, crew) {
  const s = BOSSES[b.id], [x0, y0, x1, y1] = b.box;
  if (b.hurt > 0) b.hurt--;
  if (b.fake && --b.life <= 0) { b.hp = 0; return; }
  if (!here.length) return;
  const p = nearestTo(here, b), dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1, aim = Math.atan2(dy, dx), angry = b.hp < b.max / 2;
  if (b.slam > 0 && --b.slam === 0 && s.armor) b.open = 190;
  if (b.open > 0) { b.open--; return; }
  if (b.hold > 0) { b.hold--; return; }
  if (b.dash) {
    if (b.dash.wait > 0) b.dash.wait--;
    else { b.x += b.dash.vx; b.y += b.dash.vy; if (--b.dash.go <= 0) b.dash = null; }
  } else {
    const want = d > 320 ? 1 : d < 210 ? -0.5 : 0;
    b.x += dx / d * s.speed * want; b.y += dy / d * s.speed * want;
    if (++b.t >= (angry ? s.every * 0.75 : s.every)) {
      b.t = 0;
      const move = b.fake ? 'none' : s.moves[b.k++ % s.moves.length];
      const hop = () => { b.x = x0 + (w.n + b.k * 373 + state.tick) % Math.max(1, x1 - x0); b.y = p.y > (y0 + y1) / 2 ? y0 + 90 : y1 - 90; };
      if (move === 'ring') { const n = angry ? 15 : 11; for (let k = 0; k < n; k++) shot(w, b.x, b.y, k * Math.PI * 2 / n + b.k * 0.3, 4.4, b.id); }
      else if (move === 'fan') for (let k = -2; k <= 2; k++) shot(w, b.x, b.y, aim + k * 0.24, angry ? 6 : 5.2, b.id);
      else if (move === 'spray') for (let k = 0; k < (angry ? 11 : 8); k++) shot(w, b.x, b.y, aim + Math.sin(k * 2.4) * 0.6, 3.4 + (k % 4) * 0.8, b.id);
      else if (move === 'slam') {
        w.marks.push({ x: p.x, y: p.y, r: 170, t: 0 });
        if (angry) for (const k of [-1, 1]) w.marks.push({ x: p.x + k * 300, y: p.y + k * 90, r: 140, t: -18 });
        b.slam = 58;
      } else if (move === 'charge') b.dash = { wait: 45, go: 34, vx: dx / d * 12.5, vy: dy / d * 12.5 };
      else if (move === 'blink') { poof(w, b.x, b.y); hop(); }
      else if (move === 'gust') { w.gust = { x: b.x, y: b.y, t: 80 }; for (let k = 0; k < 6; k++) shot(w, b.x, b.y, k * 1.047 + 0.5, 3.6, b.id); }
      else if (move === 'frost') for (let k = 0; k < (angry ? 4 : 3); k++) w.patches.push({ x: p.x + (k ? Math.cos(k * 2.2) * 250 : 0), y: p.y + (k ? Math.sin(k * 2.2) * 170 : 0), r: 130, t: -40 });
      else if (move === 'bolt') {
        const tilt = (b.k % 3) * 0.55;
        for (const k of angry ? [-1, 0, 1] : [-1, 1]) w.marks.push({ x: p.x + Math.cos(tilt + 1.571) * k * 230 + (angry ? 0 : 115), y: p.y + Math.sin(tilt + 1.571) * k * 230, dx: Math.cos(tilt), dy: Math.sin(tilt), line: true, w: 70, len: 1100, t: k * 6 });
        w.marks.push({ x: p.x, y: p.y, dx: Math.cos(tilt + 1.571), dy: Math.sin(tilt + 1.571), line: true, w: 60, len: 900, t: -34 });
      } else if (move === 'split') {
        w.bosses = w.bosses.filter(o => !(o.fake && o.of === b.n));
        const spots = [-360, 0, 360], mine = (state.tick >> 2) % 3, cx = Math.max(x0 + 380, Math.min(x1 - 380, p.x)), cy = p.y > (y0 + y1) / 2 ? p.y - 260 : p.y + 260;
        spots.forEach((o, i) => { if (i !== mine) w.bosses.push({ ...b, n: ++w.n, fake: true, of: b.n, life: 420, hp: 1, x: cx + o, y: cy, t: 0, dash: null }); });
        poof(w, b.x, b.y);
        Object.assign(b, { x: cx + spots[mine], y: cy });
      } else if (move === 'call' && w.mobs.length < 4) spawn(w, [2, angry ? 1 : 0, 1, 0], b.x, b.y, 260, 180, b.box);
    }
  }
  clamp(b, b.box);
  if (s.switches && angry && !b.called) {
    b.called = true;
    for (const [g, way] of [[0, 0], [1, 1], [3, 0]]) w.foes.push({ id: ++w.n, g, way, leg: 1, x: ROUTES[g][way][0][0], y: ROUTES[g][way][0][1], t: 0, state: 'walk' });
    everyone(crew, 'THE STORM CALLS THE STILLERS TO THE SWITCHES!');
  }
  if (!b.fake) for (const q of here) if (Math.hypot(q.x - b.x, q.y - b.y) < 80) hurt(w, q, crew);
}

/** Everything that fights: the crowd, the team, what they throw and what is about to land. */
function skirmish(state, w, crew) {
  const fighters = [...w.mobs, ...w.bosses];
  const here = crew.filter(p => fighters.some(e => Math.hypot(p.x - e.x, p.y - e.y) < 1500));
  for (const m of [...w.mobs]) gruntTick(w, m, here, crew);
  for (const b of [...w.bosses]) bossTick(state, w, b, here, crew);
  for (const s of w.shots) {
    s.x += s.vx; s.y += s.vy; s.t++;
    for (const p of here) if (s.t < 190 && Math.hypot(p.x - s.x, p.y - 30 - s.y) < 38) { hurt(w, p, crew); s.t = 999; }
  }
  w.shots = w.shots.filter(s => s.t < 190);
  for (const m of w.marks) if (++m.t === 55) for (const p of crew) {
    const px = p.x - m.x, py = p.y - m.y;
    if (m.line ? Math.abs(px * m.dy - py * m.dx) < m.w && Math.abs(px * m.dx + py * m.dy) < m.len : Math.hypot(px, py * 1.5) < m.r) hurt(w, p, crew);
  }
  w.marks = w.marks.filter(m => m.t < 70);
  for (const f of w.patches) if (++f.t > 0) for (const p of crew) if (Math.hypot(p.x - f.x, (p.y - f.y) * 1.5) < f.r) p.chill = 6;
  w.patches = w.patches.filter(f => f.t < 540);
  if (w.gust) {
    for (const p of here) { const dx = p.x - w.gust.x, dy = p.y - w.gust.y, d = Math.hypot(dx, dy) || 1; shove(p, dx / d * 2.2, dy / d * 2.2); }
    if (--w.gust.t <= 0) w.gust = null;
  }
  for (const e of [...w.mobs, ...w.bosses]) if (e.hp <= 0) poof(w, e.x, e.y);
  w.mobs = w.mobs.filter(m => m.hp > 0);
  w.bosses = w.bosses.filter(b => b.hp > 0);
  if (!w.bosses.some(b => !b.fake)) w.bosses = [];
}

/** One Stiller, one frame: along its way, then at the switch. */
function walk(state, w, f, wave, crew) {
  if (f.state === 'flee') { f.t++; f.y -= 2; return; }
  if (state.tick < (f.hold ?? 0)) return; // stopped dead by a power
  if (f.state === 'walk') {
    const [tx, ty] = ROUTES[f.g][f.way][f.leg], d = Math.hypot(tx - f.x, ty - f.y);
    if (d <= wave.speed) { f.x = tx; f.y = ty; if (++f.leg >= ROUTES[f.g][f.way].length) { f.state = 'pull'; f.t = 0; everyone(crew, `A STILLER HAS THE ${GENERATORS[f.g].name} SWITCH!`); } }
    else { f.x += (tx - f.x) / d * wave.speed; f.y += (ty - f.y) / d * wave.speed; }
  } else if (++f.t >= PULL) {
    w.off[f.g] = true;
    f.state = 'flee'; f.t = 0;
    w.seen++;
    everyone(crew, `THE ${GENERATORS[f.g].name} GENERATOR IS OFF!`);
  }
}
/** Stillers slipping in one at a time, each to a generator that is still running. */
function sneak(state, w, wave, crew) {
  if (w.sent < wave.n && --w.next <= 0) {
    const on = [0, 1, 2, 3].filter(g => !w.off[g] && !w.foes.some(f => f.g === g && f.state !== 'flee'));
    if (on.length) {
      const g = on[(w.sent * 7 + state.tick) % on.length], way = (w.sent + (state.tick >> 3)) % 2, [x, y] = ROUTES[g][way][0];
      w.foes.push({ id: ++w.n, g, way, leg: 1, x, y, t: 0, state: 'walk' });
      w.sent++;
      w.next = wave.every;
    }
  }
}
function win(ws, crew, stars, text) {
  ws.stars = (ws.stars ?? 0) + stars;
  everyone(crew, `${text}  +${stars} STARS`);
}

/** Is the power at stake just now (and on the gauge)? */
export const fighting = w => !w.scene && (!!(step(w).stillers && !step(w).done) || !!(step(w).done && w.night) || !!(step(w).boss && w.live));
export const slowed = p => (p.chill > 0 ? 0.5 : 1);

/** One frame of the story, with `crew` the players up in the city or down in the Works. */
export function tick(state, ws, crew) {
  const w = grow(ws);
  for (const p of crew) {
    if (p.climb > 0) { p.climb--; p.frozen = 2; }
    if (p.chill > 0) p.chill--;
    if (p.works?.inv > 0) p.works.inv--;
  }
  for (const f of w.poofs) f.t++;
  w.poofs = w.poofs.filter(f => f.t < 40);
  if (!crew.length) return;
  if (w.scene) {
    for (const p of crew) { p.frozen = 2; delete p.game; }
    if (++w.scene.t >= stepTime(SCENES[w.scene.id][w.scene.i])) advance(w);
    return;
  }
  const s = step(w), down = crew.some(p => below(p.y));
  if (s.scene) {
    if (s.scene === 'flicker' && (down || ++w.wait <= 150)) return;
    return play(w, s.scene);
  }
  if (s.hatch) { if (down) goTo(w, w.step + 1); return; }

  if (s.mob) {
    const arena = ARENAS[s.mob];
    if (!w.live) {
      if (!crew.some(p => Math.hypot(p.x - arena.x, p.y - arena.y) < 800)) return;
      w.live = true;
      heal(crew);
      spawn(w, s.waves[w.sub], arena.x, arena.y, (arena.box[2] - arena.box[0]) * 0.45, (arena.box[3] - arena.box[1]) * 0.45, arena.box);
      return everyone(crew, `WAVE ${w.sub + 1} OF ${s.waves.length}`);
    }
    skirmish(state, w, crew);
    if (w.live && !w.mobs.length) {
      heal(crew);
      if (++w.sub >= s.waves.length) { win(ws, crew, 10, 'THE HALL IS CLEAR'); return goTo(w, w.step + 1); }
      w.live = false;
    }
    return;
  }

  if (s.boss) {
    if (!w.live) {
      w.live = true;
      for (const p of crew) toStart(w, p);
      summon(w, s.boss, ARENAS[s.arena]);
      return everyone(crew, `BOSS FIGHT: ${s.boss.map(id => BOSSES[id].name).join(' AND ')}. USE YOUR POWERS!`);
    }
    for (const e of [...w.bosses, ...w.mobs]) e.box = ARENAS[s.arena].box; // (kept to the open floor, in a saved fight too)
    skirmish(state, w, crew);
    for (const f of w.foes) walk(state, w, f, { speed: 2.4 }, crew); // (the ones Vesper calls)
    w.foes = w.foes.filter(f => f.state !== 'flee' || f.t < 50);
    if (!w.live) return; // (knocked out: the whole fight again)
    if (!w.bosses.length) {
      win(ws, crew, 20, `${s.boss.map(id => BOSSES[id].name).join(' AND ')} BEATEN`);
      heal(crew);
      return goTo(w, w.step + 1);
    }
    // the power goes while they stand, faster with switches down
    w.power = Math.max(0, w.power - 0.0016 - w.off.filter(Boolean).length * 0.018);
    if (w.power <= 0) { for (const p of crew) toStart(w, p); return play(w, 'blackout'); }
    return;
  }

  if (s.pick) return;
  if (s.done && !w.night) return;

  // switches to hold, valves and fuses to mend, and guards in the way
  if (s.points) for (let k = 0; k < 4; k++) {
    const [x, y] = s.points[k];
    if (w.guarded[k] || w.valves[k] >= TURNS || !crew.some(p => Math.hypot(p.x - x, p.y - y) < 620)) continue;
    w.guarded[k] = true;
    const done = w.valves.filter(v => v >= TURNS).length;
    spawn(w, s.guard.map((n, i) => n + (i === 0 || i === 2 ? done >> 1 : 0)), x, y, 260, 150, [x - 380, y - 200, x + 380, y + 200]);
    everyone(crew, `GUARDS AT THE ${s.name}!`);
  }
  else if (s.guard && w.mobs.length === 0 && state.tick % 700 === 0) {
    const p = crew[(state.tick / 700) % crew.length | 0];
    if (below(p.y)) spawn(w, s.guard, p.x, p.y, 420, 120, [p.x - 450, p.y - 130, p.x + 450, p.y + 130]);
  }
  for (const m of w.mobs) if (!s.points) m.box = [m.x - 200, m.y - 200, m.x + 200, m.y + 200]; // (those go where you go)
  if (w.mobs.length || w.shots.length || w.marks.length) skirmish(state, w, crew);
  if (s.stillers) {
    sneak(state, w, s.stillers, crew);
    for (const f of w.foes) walk(state, w, f, s.stillers, crew);
    w.foes = w.foes.filter(f => f.state !== 'flee' || f.t < 50);
  }
  const out = w.off.filter(Boolean).length;
  w.power = out ? Math.max(0, w.power - out * 0.02) : Math.min(100, w.power + 0.05);
  if (w.power <= 0) { for (const p of crew) toStart(w, p); return play(w, 'blackout'); }

  if (s.points) {
    if (!out && w.valves.every(v => v >= TURNS)) { win(ws, crew, 10, s.name === 'FUSE' ? 'THE CITY IS LIT' : 'THE COOLANT IS FLOWING'); heal(crew); goTo(w, w.step + 1); }
  } else if (w.sent >= s.stillers.n && !w.foes.length && !out) {
    win(ws, crew, 10, s.done ? 'NIGHT SHIFT DONE' : 'SHIFT OVER');
    heal(crew);
    if (s.done) clear(w); else goTo(w, w.step + 1);
  }
}

/** What your powers can hit down here (and up in the city, where the fighting spills over). */
export function targetsIn(state, ws) {
  const w = ws.works, list = [];
  if (!w || w.scene || w.v !== 3) return list;
  for (const b of w.bosses) {
    const s = BOSSES[b.id];
    list.push({ x: b.x, y: b.y - 20, r: 80, key: 'wb' + b.n, hp: b.hp, max: b.max, fight: true,
      hit: (p, out, dmg) => {
        if (b.fake) { b.hp = 0; say(p, 'ONLY FOG!'); return; }
        if (s.armor && !b.open) { b.hp -= dmg * 0.2; say(p, 'HIS CLOUD IS TOO THICK. WAIT FOR THE SLAM!'); }
        else b.hp -= dmg;
        b.hurt = 10;
      },
      hold: n => { b.hold = Math.max(b.hold, Math.min(45, n)); } });
  }
  for (const m of w.mobs) if (m.t >= 0) list.push({ x: m.x, y: m.y - 20, r: m.k === 'brute' ? 70 : 40, key: 'wm' + m.id, hp: m.hp, max: m.max, fight: true,
    hit: (p, out, dmg) => { m.hp -= dmg; m.hurt = 10; },
    push: (dx, dy) => { if (m.k !== 'brute') { m.x += dx * 3; m.y += dy * 3; clamp(m, m.box); } },
    pull: (x, y) => { if (m.k !== 'brute') { m.x = x; m.y = y + 20; } },
    hold: n => { m.hold = Math.max(m.hold, Math.min(150, n)); } });
  for (const f of w.foes) if (f.state !== 'flee') list.push({ x: f.x, y: f.y - 20, r: 40, key: 'wf' + f.id, hp: 1, max: 1, fight: true,
    hit: p => { if (f.state === 'flee') return; f.state = 'flee'; f.t = 0; w.seen++; say(p, 'THE STILLER BURSTS INTO MIST'); },
    hold: n => { f.hold = state.tick + Math.min(300, n); } });
  return list;
}

const near = (p, [x, y], r) => Math.hypot(p.x - x, p.y - y) < r;
const taken = w => w.step > STEPS.findIndex(s => s.scene === 'taken') && w.step < STEPS.findIndex(s => s.scene === 'freed');
export const nimbusHome = w => !w.scene && !taken(w);

/** What E would do just now, in the story, at a hatch or down in the Works. */
export function reach(state, ws, player) {
  const w = grow(ws), s = step(w);
  if (player.ride || player.hop || player.peek || player.sky || player.y > Aero.SKYLINE) return null;
  if (w.scene) return { kind: 'w_next', x: player.x, y: -999999 };
  if (s.points) {
    const k = s.points.findIndex((q, i) => w.valves[i] < TURNS && near(player, q, 170));
    if (k >= 0 && !w.mobs.some(m => near(m, s.points[k], 500))) return { kind: 'w_mend', k, x: s.points[k][0], y: s.points[k][1] - 80 };
  }
  if (!below(player.y)) {
    const k = HATCHES.findIndex(h => near(player, [h.x, h.y], 150));
    return k < 0 ? null : { kind: 'w_down', k, x: HATCHES[k].x, y: HATCHES[k].y - 50 };
  }
  const foe = w.foes.find(f => f.state !== 'flee' && near(player, [f.x, f.y], 170));
  if (foe) return { kind: 'w_stop', id: foe.id, x: foe.x, y: foe.y - 70 };
  const g = GENERATORS.findIndex((q, i) => w.off[i] && near(player, q.lever, 180));
  if (g >= 0) return { kind: 'w_on', g, x: GENERATORS[g].lever[0], y: GENERATORS[g].lever[1] - 60 };
  if (s.pick) { const l = LEVERS.find(q => near(player, q.at, 170)); if (l) return { kind: 'w_pick', pick: l.pick, x: l.at[0], y: l.at[1] - 60 }; }
  if (s.done && !w.night && near(player, CONSOLE, 170)) return { kind: 'w_night', x: CONSOLE[0], y: CONSOLE[1] - 60 };
  const u = LADDERS.findIndex(q => near(player, q, 150));
  if (u >= 0) return { kind: 'w_up', u, x: LADDERS[u][0], y: LADDERS[u][1] - 90 };
  return !taken(w) && near(player, NIMBUS, 170) ? { kind: 'w_nimbus', x: NIMBUS[0], y: NIMBUS[1] - 90 } : null;
}

export function act(state, ws, player, t, tell) {
  const w = grow(ws), s = step(w);
  if (t.kind === 'w_next') { if (w.scene && w.scene.t > 25) advance(w); }
  else if (t.kind === 'w_down') {
    const [x, y] = LADDERS[HATCHES[t.k].ladder];
    Object.assign(player, { x, y: y + 60, climb: 40 });
    delete player.game;
    say(player, 'DOWN THE LADDER, INTO THE WORKS');
  } else if (t.kind === 'w_up') {
    const h = HATCHES[UP[t.u]];
    Object.assign(player, { x: h.x, y: h.y + 40, climb: 40 });
    say(player, 'UP INTO THE CITY');
  } else if (t.kind === 'w_stop') {
    const f = w.foes.find(q => q.id === t.id);
    if (!f) return;
    f.state = 'flee'; f.t = 0;
    w.seen++;
    say(player, 'THE STILLER COMES APART INTO MIST AND DRIFTS OFF');
  } else if (t.kind === 'w_on') { w.off[t.g] = false; say(player, `${GENERATORS[t.g].name} GENERATOR BACK ON`); }
  else if (t.kind === 'w_mend') {
    if (!s.points) return;
    w.valves[t.k]++;
    const done = w.valves.filter(v => v >= TURNS).length;
    say(player, w.valves[t.k] >= TURNS ? `${s.name} DONE  (${done} OF 4)` : `${s.name === 'FUSE' ? 'REPAIRING' : 'TURNING'}...  (${w.valves[t.k]} OF ${TURNS})`);
  } else if (t.kind === 'w_pick') play(w, t.pick);
  else if (t.kind === 'w_night') { clear(w); w.night = true; say(player, 'NIGHT SHIFT: TEN STILLERS WHO HAVE NOT HEARD THE NEWS'); }
  else if (t.kind === 'w_nimbus') {
    const hint = s.boss ? 'Watch what they do before you go in. Red on the floor means move.' :
      s.mob ? 'Keep moving, and pick off the spitters first.' :
      s.points ? 'Beat the guards, then press E three times. The arrow knows the way.' :
      s.pick ? 'The left lever runs her soft at night. The right one keeps her flat out. It is yours to choose.' :
      s.done ? 'Fancy a night shift? The console in front of the Heart will call one.' :
      'A switch that is down will not come up by itself. Press E at it.';
    tell(player, hint);
  }
}

/** The line at the top of the notepad. */
export function goal(ws) {
  const w = grow(ws);
  let i = w.step;
  if (STEPS[i].scene === 'flicker') return null;
  while (STEPS[i].scene) i++;
  const s = STEPS[i], here = i === w.step;
  if (s.done) return ['STORY: THE POWER STAYS ON', true];
  let count = '';
  if (here && s.stillers && !s.points) count = ` (${Math.min(w.seen, s.stillers.n)}/${s.stillers.n})`;
  else if (here && s.points) count = ` (${w.valves.filter(v => v >= TURNS).length}/4)`;
  else if (here && s.mob) count = ` (WAVE ${Math.min(w.sub + 1, s.waves.length)}/${s.waves.length})`;
  return [`CH ${s.ch}: ${s.goal}${count}`, false];
}

/** Where to go next from where somebody stands, for the arrow at the edge of the screen. */
export function guide(ws, player) {
  const w = grow(ws), s = step(w);
  if (w.scene || s.scene || (s.done && !w.night)) return null;
  const nearest = list => list.sort((p, q) => Math.hypot(p.x - player.x, p.y - player.y) - Math.hypot(q.x - player.x, q.y - player.y))[0] ?? null;
  const arena = s.mob ? ARENAS[s.mob] : s.arena ? ARENAS[s.arena] : null;
  const up = s.points === FUSES || (arena && !below(arena.y));
  if (!below(player.y) && !up) return nearest(HATCHES.map(h => ({ x: h.x, y: h.y, name: 'HATCH' })));
  if (below(player.y) && up) return nearest(LADDERS.map(([x, y]) => ({ x, y, name: 'LADDER UP' })));
  if (s.pick) return { x: LEVERS[0].at[0] + 430, y: LEVERS[0].at[1], name: 'THE LEVERS' };
  const foes = w.foes.filter(f => f.state !== 'flee').map(f => ({ x: f.x, y: f.y, name: f.state === 'pull' ? 'AT A SWITCH!' : 'STILLER' }));
  const off = GENERATORS.flatMap((g, i) => (w.off[i] ? [{ x: g.lever[0], y: g.lever[1], name: `${g.name} IS OFF` }] : []));
  if (arena) return nearest([...w.bosses.filter(b => !b.fake).map(b => ({ x: b.x, y: b.y, name: BOSSES[b.id].name })), ...w.mobs.map(m => ({ x: m.x, y: m.y, name: 'PUFF' }))]) ?? { x: arena.x, y: arena.y, name: 'THE FIGHT' };
  const pulling = foes.filter(f => f.name !== 'STILLER');
  if (pulling.length) return nearest(pulling);
  if (off.length) return nearest(off);
  if (s.points) return nearest(s.points.flatMap(([x, y], i) => (w.valves[i] < TURNS ? [{ x, y, name: s.name }] : [])));
  return nearest(foes);
}

// ---- hover mode's and the admin's shortcuts ----
export function finish(ws) { const w = grow(ws); w.scene = null; goTo(w, LAST); }
/** Straight to a fight with Vesper: the first part, or the last. */
export function toFight(ws, crew, id) {
  const w = grow(ws);
  w.scene = null;
  goTo(w, stepOf(id));
  for (const p of crew) toStart(w, p);
}
