// The Works: the sewers and engine halls under the sky city, where all of its power is made. Four generators feed one
// reactor, and Vesper and their Stillers want it off. The story is a long list of steps in five chapters: cutscenes,
// fights with the grey crowd, Vesper's team one by one and in pairs, and Vesper
// themself in four parts. Each step is its own checkpoint. No drawing, no input.

import * as Aero from './aero.js';
import { ask } from './choice.js';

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
export const LADDERS = [at(-450, -2200), at(2700, 300), at(-450, 2200), at(-2700, 300)];
export const CONSOLE = at(0, 500);
export const NIMBUS = at(-620, 330);
export const DUMMY = at(-340, 330); // Nimbus's straw dummy, for trying the cloud shots on
/** What Nimbus asks for the cloud shot he lends you, once the city is safe. */
export const ROD_PRICE = 30;

const inBox = (x, y, [x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
const floorAt = (x, y) => FLOORS.some(r => inBox(x, y, r));
/** The storm ring: a floor of hard cloud far from everything, where every fight is fought. */
export const RING = { x: O.x, y: O.y - 9000 };
export const inRing = (x, y) => Math.abs(x - RING.x) <= 440 && y >= RING.y - 180 && y <= RING.y + 260;
RING.box = [RING.x - 400, RING.y - 130, RING.x + 400, RING.y + 230];
RING.back = [RING.x - 300, RING.y + 130];
const DRAG = 110, DRAG_MID = 55; // frames the fog takes to carry you in; you change places half way
export const DRAG_FRAMES = [DRAG, DRAG_MID];
const NIGHT = [[4, 1, 0, 0], [4, 2, 1, 0], [3, 2, 2, 1]]; // the night shift's waves
export function open(x, y) {
  if (inRing(x, y)) return true;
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
  ...Aero.LADDERS,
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
  plaza: plaza(...Aero.ARENA),
};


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
/** How many hearts you have in the fight going on: more in the great battle. */
export const heartsOf = w => (w.bosses.some(b => BOSSES[b.id].big) ? 3 : HEARTS);
const who = (name, title, look, hp, speed, every, moves, more = {}) => ({ name, title, look, hp, speed, every, moves, ...more });
export const BOSSES = {
  squall: who('SQUALL', 'THE WIND', 'squall', 340, 2.1, 125, ['inhale', 'twins', 'inhale', 'twins']),
  haze: who('HAZE', 'THE FOG', 'haze', 360, 2, 100, ['mirage', 'drizzle', 'whiteout', 'ambush', 'drizzle', 'mirage']),
  cirra: who('CIRRA', 'THE FROST', 'cirra', 400, 2.6, 80, ['icicles', 'frost', 'blizzard', 'spray', 'icicles', 'ring']),
  volta: who('VOLTA', 'THE LIGHTNING', 'volta', 420, 3, 75, ['bolt', 'chain', 'zigzag', 'storm', 'zigzag', 'chain']),
  vesper: who('VESPER', 'THE STORM CROWN', 'crown', 780, 1.2, 84, ['halo', 'petals', 'lanes', 'mirror', 'nightfall', 'tide', 'rend', 'bloom', 'chorus', 'veilfall', 'rift', 'petals', 'mirror', 'lanes', 'tide', 'nightfall', 'rend', 'chorus', 'halo', 'veilfall', 'bloom', 'rift'], { big: true }), // one great battle: huge, and no longer slow or kind
};

/** What each boss leaves for Cloud Shot, if you take it: [what it is, what it does]. Taken ones are in ws.cloudPowers. */
export const CLOUD_POWERS = {}; // (none: Cloud Shot's powers now come from Nimbus's kinds, below; the boss-power offer is never made)
/** The kinds of Cloud Shot Nimbus can give you, each: [the power it uses, its name, what it does]. Press E on Nimbus to go through them. */
export const CLOUD_KINDS = [
  [null, 'PLAIN CLOUD', 'A bit of cloud, thrown straight.'],
  ['squall', 'GALE CLOUD', 'Faster, flies further and knocks things back twice as hard.'],
  ['haze', 'FOG CLOUD', 'Three small puffs thrown in a spread.'],
  ['cirra', 'FROST CLOUD', 'Passes through everything it hits.'],
  ['volta', 'SPARK CLOUD', 'Arcs on to the nearest foe.'],
  ['vesper', 'BURST CLOUD', 'Bursts in a ring where it lands.'],
];
 // (none for now: Cloud Shot stays a plain cloud until its powers are remade)

/** The sewer under the sky city, and the ring it drags you into. */
export const inSewer = (state, p) => state.landed === 'Stormloom' && (below(p.y) || inRing(p.x, p.y));

// ---- the story, in order. Every step is a checkpoint. ----
const scene = id => ({ scene: id });
const mob = (ch, arena, goal, ...waves) => ({ ch, mob: arena, goal, waves });
const boss = (ch, arena, goal, ...ids) => ({ ch, boss: ids, arena, goal });
export const STEPS = [
  scene('flicker'),
  { ch: 1, hatch: true, goal: 'BEAT THE STILLERS' }, // (nothing to find: it passes straight on)
  scene('below'),
  mob(1, 'heart', 'BEAT THE STILLERS', [4, 0, 0, 0], [5, 0, 0, 0], [6, 1, 0, 0]),
  scene('truth'),
  mob(5, 'heart', "BEAT VESPER'S STILLERS", [5, 0, 0, 0], [6, 1, 0, 0]),
  scene('duel'),
  boss(5, 'heart', 'FIGHT VESPER', 'vesper'),
  scene('beaten'),
  scene('share'),
  { ch: 5, done: true, goal: 'THE CITY IS SAFE' },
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
    line('player', 'NIMBUS', 'THE ENGINES UNDER YOUR FEET HOLD THIS CITY IN THE SKY. SOMEBODY HAS COME TO TAKE THEM.', { fx: 'flicker' }),
    line('player', 'NIMBUS', 'I AM ONE OLD CLOUD WITH A SORE BACK. I CANNOT BE EVERYWHERE AT ONCE.'),
    line('hatch', 'NIMBUS', 'YOU FOUND THE WAY DOWN. GOOD. NOW HURRY: THE FOG WILL COME AND FETCH YOU.'),
  ],
  below: [
    line(at(0, 0), 'NIMBUS', 'THERE YOU ARE. THIS IS THE HEART. EVERY LIGHT, TREE, POOL AND TOWER DRINKS FROM IT.', { actors: [nim] }),
    line(at(0, 0), 'NIMBUS', 'I HAVE KEPT HER TURNING FOR FORTY YEARS. SHE HAS NEVER ONCE GONE OUT.', { actors: [nim] }),
    line(at(0, -2560), 'NIMBUS', 'THE HALLS RUN OFF FOUR WAYS. THIS IS NORTH.', { actors: [nim] }),
    line(at(3200, -150), 'NIMBUS', 'EAST, SOUTH AND WEST LIKEWISE. THEY ARE IN ALL OF THEM. SOMEBODY HAS TO FIGHT THEM.', { actors: [nim] }),
    line(at(3000, -2300), 'VESPER', 'FALL? NO, NIMBUS. SETTLE. GENTLY, DOWN WHERE CLOUDS BELONG.', { actors: [a('vesper', 3000, -1700, 3000, -2350), a('stiller1', 3150, -1600, 2900, -2450), a('stiller2', 3000, -1500, 2650, -2350)] }),
    line(NIMBUS, 'NIMBUS', 'VESPER. AND THE STILLERS. OF COURSE IT IS.', { actors: [nim] }),
    line(at(3000, -2300), 'VESPER', 'STRANGER, THIS IS NOT YOUR CITY. GO BACK UPSTAIRS. BUY SOMETHING SHINY. STAY OUT OF OUR WAY.', { actors: [a('vesper', 3000, -2350), a('stiller1', 2900, -2450, 1600, -2400), a('stiller2', 2850, -2350, 3000, -1100)] }),
    line(NIMBUS, 'NIMBUS', 'THEY WILL NOT FIGHT YOU HERE. THEY DRAG YOU INTO A RING OF STORM AND FIGHT YOU THERE.', { actors: [nim] }),
    line(NIMBUS, 'NIMBUS', 'BEAT EVERY ONE IN THE RING AND IT LETS YOU GO. M SHOWS YOU THE WHOLE OF THE WORKS.', { actors: [nim] }),
    line(NIMBUS, 'NIMBUS', 'AND TAKE THIS. A BAG OF MY OWN CLOUD. THROW A PIECE AT THEM AND IT HURTS. IT IS ONLY A LOAN, MIND.', { actors: [nim], give: 'rod' }),
    line(NIMBUS, 'NIMBUS', 'AIM WITH THE MOUSE AND THROW. IT BURSTS ON THE FIRST THING IT HITS. I WANT IT BACK WHEN THIS IS OVER.', { actors: [nim] }),
  ],
  puffs: [
    line(NIMBUS, 'NIMBUS', 'THAT IS THE FIRST LOT SEEN OFF. NICELY DONE.', { actors: [nim] }),
    line(at(3000, 0), 'VESPER', 'WE ASKED POLITELY. NOW WE TRY THE IMPOLITE WAY.', { actors: [a('vesper', 3300, 200), a('grunt1', 3000, -500, 2850, 40), a('grunt2', 3100, -500, 3050, 100), a('grunt3', 3200, -500, 3250, 30)] }),
    line(NIMBUS, 'NIMBUS', 'THERE WILL BE MORE OF THEM, AND SOMETHING MUCH BIGGER BEHIND THEM.', { actors: [nim] }),
    line(NIMBUS, 'NIMBUS', 'YOU HAVE POWERS OF YOUR OWN. CLICK, SPACE, WHATEVER YOU CARRY. USE THEM.', { actors: [nim] }),
    line(NIMBUS, 'NIMBUS', 'FIVE KNOCKS AND YOU ARE DOWN, AND WE START THAT PART AGAIN. SO DO NOT STAND STILL.', { actors: [nim] }),
  ],
  valves: [
    line(NIMBUS, 'NIMBUS', 'HEAR THAT HISSING?', { actors: [nim] }),
    line(at(1800, -2400), 'NIMBUS', 'THE RING TUNNELS ARE SHUT TIGHT. SOMETHING IS WAITING IN THEM.', { fx: 'alarm' }),
    line(at(1800, -2400), 'SQUALL', 'SHUT TIGHT, AND MY PUFFS ARE SITTING ON EVERY ONE. COME AND TRY!', { actors: [a('squall', 1800, -2900, 1800, -2400)] }),
    line(at(0, 0), 'VESPER', 'LET HER SLEEP. WHY WILL NOBODY LET HER SLEEP?', { fx: 'flicker' }),
    line(NIMBUS, 'NIMBUS', 'THEY WILL PULL YOU INTO THEIR RING. BEAT EVERY LAST ONE.', { actors: [nim] }),
  ],
  hiss: [
    line(at(-3000, 0), '', 'THE COOLANT RUSHES BACK. FROM THE WEST HALL COMES A HOWL OF WIND.', { fx: 'alarm' }),
    line(at(-3000, 0), 'SQUALL', 'ALL THOSE FRIENDS OF MINE! DO YOU KNOW HOW LONG IT TOOK TO GATHER THEM?', { actors: [a('squall', -3000, 700, -3000, 40)] }),
    line(at(-3000, 0), 'SQUALL', 'RIGHT. NO MORE SNEAKING. I LIKE IT LOUD. LOUD, AND THEN QUIET FOR EVER.', { actors: [a('squall', -3000, 40)] }),
    line(NIMBUS, 'NIMBUS', 'SQUALL IS THE WIND. THEY CHARGE, AND THEY BLOW YOU ABOUT.', { actors: [nim] }),
    line(NIMBUS, 'NIMBUS', 'GET OUT OF THE LINE WHEN THEY WIND UP.', { actors: [nim] }),
  ],
  upstairs: [
    line(at(-3000, 0), 'SQUALL', 'ALL BLOWN OUT... VESPER, THIS ONE IS GOOD.', { actors: [a('squall', -3000, 40), a('vesper', -3300, 160)] }),
    line(at(-3000, 0), 'VESPER', 'THEN WE STOP FIGHTING DOWN HERE. HAZE. THE CITY.', { actors: [a('squall', -3000, 40), a('vesper', -3300, 160), a('haze', -2700, 160)] }),
    line(skyward, '', 'UP IN THE CITY, FOUR BOOMS. WHOLE DISTRICTS BLINK OUT.', { fx: 'dark' }),
    line(skyward, 'NIMBUS', 'THE CITY! THEY ARE IN THE PLAZA. PEOPLE ARE FRIGHTENED.', { fx: 'flicker' }),
    line(NIMBUS, 'NIMBUS', 'STAY WHERE YOU ARE. THEY WILL COME FOR YOU.', { actors: [nim] }),
    line(NIMBUS, 'NIMBUS', 'THEY WILL BE GUARDED. THEY ARE LEARNING.', { actors: [nim] }),
  ],
  haze: [
    line(skyward, '', 'WINDOW BY WINDOW, THE CITY COMES OUT OF HIDING.', { fx: 'born' }),
    line([ARENAS.plaza.x, ARENAS.plaza.y], '', 'A FOG ROLLS ACROSS THE PLAZA, AGAINST THE WIND.', { fx: 'flicker' }),
    line([ARENAS.plaza.x, ARENAS.plaza.y], 'HAZE', 'YOU HAVE BROKEN SOMETHING THAT WAS MINE. THAT WAS UNKIND.', { actors: [inCity('haze', 0, -300, 0, 0)] }),
    line([ARENAS.plaza.x, ARENAS.plaza.y], 'HAZE', 'DO YOU SEE ME? DO YOU SEE ME AGAIN? WHICH OF US WILL YOU HIT?', { actors: [inCity('haze', 0, 0), inCity('haze1', 0, 0, -280, 90), inCity('haze2', 0, 0, 280, 90)] }),
    line([ARENAS.plaza.x, ARENAS.plaza.y], 'NIMBUS', 'HAZE MAKES COPIES, AND THE COPIES FLICKER. HIT ONE AND IT BURSTS. WHEN THE WHITE COMES DOWN, JUST KEEP MOVING.', { actors: [inCity('haze', 0, 0)] }),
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
    line(at(3300, -90), 'NIMBUS', 'THEY ARE COMING WITH EVERYTHING THEY HAVE LEFT. BE READY FOR THE RING.', { fx: 'alarm' }),
  ],
  volta: [
    line(at(0, 2400), '', 'EVERY PIPE IN THE WORKS CRACKLES.', { fx: 'flicker' }),
    line(at(0, 2400), 'VOLTA', 'EVERYONE ELSE IS SO SLOW. KEEP UP, IF YOU CAN!', { fx: 'alarm', actors: [a('volta', 0, 2900, 0, 2350)] }),
    line(at(0, 2400), 'VOLTA', 'FOUR OF US, SAID VESPER. I AM THE FOURTH. I AM ALSO THE FASTEST. AND THE BEST.', { actors: [a('volta', 0, 2350)] }),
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
    line(heart, 'HAZE', 'STILL A LITTLE FOGGY, DEAR. BUT HERE.', { actors: [a('vesper', 0, 200), ...team('squall', 'haze', 'cirra', 'volta')] }),
    line(heart, 'SQUALL', 'WE DO NOT LEAVE VESPER ON THEIR OWN. NOT EVER.', { actors: [a('vesper', 0, 200), ...team('squall', 'haze', 'cirra', 'volta')] }),
    line(heart, 'VOLTA', 'I AM TOO BURNT OUT TO FIGHT BUT I CAN CHEER VERY LOUDLY.', { actors: [a('vesper', 0, 200), ...team('squall', 'haze', 'cirra', 'volta')] }),
    line(heart, 'NIMBUS', 'YOU HAVE BEATEN THEIR WHOLE CROWD. THAT LEAVES VESPER.', { actors: [a('vesper', 0, 200), nim] }),
  ],
  duel: [
    line(heart, 'VESPER', 'ENOUGH. GET BACK, ALL OF YOU. I WILL NOT WATCH YOU GET HURT FOR ME AGAIN.', { actors: [a('vesper', 130, 420), ...team('squall', 'haze')] }),
    line(heart, 'VESPER', 'NIMBUS TAUGHT ME THIS MACHINE. I TAUGHT MYSELF WHAT IT COSTS.', { actors: [a('vesper', 130, 420), nim] }),
    line(heart, 'NIMBUS', 'VESPER, PLEASE. I AM LISTENING NOW.', { actors: [a('vesper', 130, 420), nim] }),
    line(heart, 'VESPER', 'NOW IS TWELVE YEARS LATE. I WILL PULL THE HEART MYSELF. THROUGH YOU, STRANGER.', { fx: 'alarm', actors: [a('vesper', 130, 420, 0, 200), nim] }),
    line(heart, 'NIMBUS', 'THIS IS IT. IF YOU GO DOWN, GET UP AND GO AGAIN. THE CITY IS RIGHT BEHIND YOU.', { actors: [a('vesper', 0, 200), nim] }),
  ],
  beaten: [
    line(heart, '', 'THE STORM BREAKS. WHAT IS LEFT IS SMALL, AND PURPLE, AND VERY TIRED.', { actors: [a('vesper', 130, 420), nim] }),
    line(heart, 'VESPER', 'ENOUGH. ENOUGH. YOU WIN. KEEP YOUR LIGHTS.', { actors: [a('vesper', 130, 420), nim] }),
    line(at(0, 420), 'WISP', 'VESPER? IS IT ALWAYS GOING TO BE THIS LOUD?', { actors: [a('vesper', 130, 420), a('wisp', 700, 500, 260, 470), nim] }),
    line(at(0, 420), 'VESPER', 'I DO NOT KNOW, LITTLE ONE. I DO NOT KNOW.', { actors: [a('vesper', 130, 420), a('wisp', 260, 470), nim] }),
    line(NIMBUS, 'NIMBUS', 'IT NEED NOT BE. THE HEART CAN RUN SOFT AT NIGHT AND DRINK HALF AS MUCH. I COULD BUILD THAT.', { actors: [a('vesper', 130, 420), a('wisp', 260, 470), nim] }),
    line(NIMBUS, 'NIMBUS', '...WE COULD BUILD THAT, VESPER. IF YOU STILL REMEMBER WHICH END OF A SPANNER IS WHICH.', { actors: [a('vesper', 130, 420), a('wisp', 260, 470), nim] }),
    line(heart, 'VESPER', 'THE HEAVY END GOES IN YOUR HAND, OLD MAN.', { actors: [a('vesper', 130, 420), a('wisp', 260, 470), nim] }),
    line(at(0, 420), 'NIMBUS', 'AND YOU, FRIEND, HAVE DONE ENOUGH FIGHTING FOR ONE LIFETIME. STAY, AND WATCH.', { actors: [a('vesper', 130, 420), a('wisp', 260, 470), nim] }),
  ],
  share: [
    line(NIMBUS, 'NIMBUS', 'THE STORM IS OVER, AND THE CITY KEEPS ITS LIGHTS. WELL FOUGHT, FRIEND.', { actors: [nim] }),
    line(NIMBUS, 'NIMBUS', 'NOW, MY CLOUD, IF YOU PLEASE. IF YOU WANT ONE OF YOUR OWN, ASK ME. THIRTY SKY STARS.', { actors: [nim], give: 'back' }),
  ],
  blackout: [
    line('player', '', 'EVERY LIGHT DIES. THE DECK LURCHES.', { fx: 'dark' }),
    line('player', 'NIMBUS', 'ONE MORE TRY, AND STAY SHARP.', { fx: 'flicker' }),
  ],
};
export const stepTime = s => 150 + s.text.length * 5; // frames before a line moves on by itself

// ---- the state ----
export const fresh = () => ({ v: 4, cut: 8, rod: 'none', pending: [], asking: null, step: 0, sub: 0, live: false, power: 100, off: [false, false, false, false], foes: [], sent: 0, seen: 0, next: 180,
  mobs: [], bosses: [], shots: [], marks: [], patches: [], poofs: [], gust: null, n: 0,
  scene: null, wait: 0, ending: null, night: false, drag: null, home: null });
export function grow(ws) {
  const old = ws.works;
  if (old?.v === 4) {
    if (old.cut === 6) { // Vesper is back: after Squall come the truth, one more crowd, the duel and Vesper
      old.cut = 7;
      if (old.step === 5) Object.assign(old, { step: 5, live: false, bosses: [], mobs: [], shots: [], marks: [], patches: [], winds: [], scene: null, drag: null, sub: 0 }); // (the old ending: now the truth scene)
      else if (old.step >= 6) old.step = STEPS.length - 1; // (already finished: still finished)
    }
    if (old.cut === 7) { // Squall left the story: Vesper takes his place, and the steps after him move up one
      old.cut = 8;
      if (old.step > 4) old.step--;
      else if (old.step === 4) Object.assign(old, { step: 4, live: false, mobs: [], shots: [], marks: [], patches: [], winds: [], scene: null, drag: null, sub: 0 });
      old.bosses = (old.bosses ?? []).filter(b => !/^squall/.test(b.id));
    }
    if (old.cut === 5) { // one cloud for now: the story is the Stillers, Squall and the end
      old.cut = 6;
      const was = old.step, to = was <= 3 ? was : was <= 7 ? (was === 7 ? 4 : 4) : was <= 21 ? 5 : 6;
      if (to !== was) Object.assign(old, { step: to, live: false, bosses: [], mobs: [], shots: [], marks: [], patches: [], winds: [], scene: null, drag: null, sub: 0 });
    }
    if (old.cut === 4) { // Vesper is a character for now, not a fight: that step went
      old.cut = 5;
      const at = STEPS.findIndex(s => s.scene === 'duel') + 1;
      if (old.step > at) old.step--;
      else if (old.step === at) Object.assign(old, { live: false, bosses: [], mobs: [], shots: [], marks: [], patches: [], scene: null, drag: null, sub: 0 });
    }
    if (old.cut === 3) { // only one round of Stillers, before Squall: the east hall and the ring tunnels went
      old.cut = 4;
      const GONE = [5, 7], was = old.step;
      old.step -= GONE.filter(i => i < was).length;
      if (GONE.includes(was)) Object.assign(old, { live: false, mobs: [], shots: [], marks: [], patches: [], scene: null, drag: null, sub: 0 });
    }
    if (old.cut === 2) { // after Squall the story is bosses only: the five waves of Stillers between them went
      old.cut = 3;
      const GONE = [11, 15, 16, 20, 24], was = old.step;
      old.step -= GONE.filter(i => i < was).length;
      if (GONE.includes(was)) Object.assign(old, { live: false, mobs: [], shots: [], marks: [], patches: [], scene: null, drag: null, sub: 0 });
    }
    if (old.cut === 1) { // the second helping of Squall, Haze and Cirra went too: every boss is fought once
      old.cut = 2;
      const team = STEPS.findIndex(s => s.scene === 'team');
      if (old.step > team + 3) old.step -= 3;
      else if (old.step > team) Object.assign(old, { step: team + 1, live: false, mobs: [], shots: [], marks: [], patches: [], scene: null, drag: null });
      old.bosses = (old.bosses ?? []).filter(b => !/2$/.test(b.id));
    }
    if (!old.cut) { // the Thunderhead was taken out of the story: two steps fewer, and none of its fight left over
      old.cut = 1;
      const gone = STEPS.findIndex(s => s.scene === 'valves');
      if (old.step > gone + 1) old.step -= 2;
      else if (old.step >= gone) Object.assign(old, { step: gone, live: false, mobs: [], shots: [], marks: [], patches: [], scene: null, drag: null });
      old.bosses = (old.bosses ?? []).filter(b => !/^bulwark/.test(b.id));
    }
    if (!old.rod) { // saves from before the rod: lent to whoever is part way through the story
      const below = STEPS.findIndex(s => s.scene === 'below'), end = STEPS.findIndex(s => s.scene === 'share');
      old.rod = old.step > below && old.step < end ? 'loan' : 'none';
    }
    return old;
  }
  if (old?.v === 3) { // Vesper was fought in four parts then: that is one now
    const at = stepOf('vesper');
    if (old.step > at) {
      if (old.step <= at + 6) Object.assign(old, { step: at, live: false, bosses: [], mobs: [], shots: [], marks: [], patches: [], scene: null, drag: null });
      else old.step -= 6;
    }
    return Object.assign(old, { v: 4, rod: old.step > STEPS.findIndex(s => s.scene === 'below') && old.step < STEPS.findIndex(s => s.scene === 'share') ? 'loan' : 'none' });
  }
  const w = fresh();
  if (old?.act === 6) Object.assign(w, { step: LAST, ending: old.ending }); // (finished the short story)
  return (ws.works = w);
}

const say = (p, text) => { p.notice = text; p.noticeId = (p.noticeId ?? 0) + 1; };
const everyone = (crew, text) => crew.forEach(p => say(p, text));
function play(w, id) { w.scene = { id, i: 0, t: 0 }; }
function clear(w) {
  Object.assign(w, { live: false, power: 100, off: [false, false, false, false], foes: [], sent: 0, seen: 0, next: 180, mobs: [], bosses: [], shots: [], marks: [], patches: [], winds: [], twisters: [], chimes: [], whirl: null, whiteout: null, poofs: [], gust: null, night: false, drag: null });
}
function goTo(w, i) {
  clear(w);
  Object.assign(w, { step: Math.min(i, LAST), sub: 0 });
}
/** Some lines hand the storm rod over, or take it back. */
function gift(w, ln) {
  if (ln.give === 'rod' && w.rod === 'none') w.rod = 'loan';
  else if (ln.give === 'back' && w.rod === 'loan') w.rod = 'none';
}
function advance(w) {
  const s = w.scene;
  if (++s.i < SCENES[s.id].length) { s.t = 0; gift(w, SCENES[s.id][s.i]); return; }
  w.scene = null;
  if (s.id === 'below' && w.rod === 'none') w.rod = 'loan'; // (even if the lines were skipped)
  if (s.id === 'share' && w.rod === 'loan') w.rod = 'none';
  if (s.id === 'blackout') return restart(w);
  if (s.id === 'share') w.ending = s.id;
  goTo(w, w.step + 1);
}

/** Q: the whole cutscene at once. */
export function skip(ws) {
  const w = grow(ws);
  if (!w.scene) return;
  w.scene.i = SCENES[w.scene.id].length - 1;
  advance(w);
}

/** Where this step gets you up again: beside the fight, or short of the nearest thing to mend. */
function back(w, p) {
  if (inRing(p.x, p.y)) return RING.back;
  const s = step(w);
  if (s.mob) return ARENAS[s.mob].back;
  if (s.arena) return ARENAS[s.arena].back;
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
  const { night } = w;
  clear(w);
  w.night = night; // (the same fight again)
}
function toRing(p) {
  if (!inRing(p.x, p.y)) p.from = [p.x, p.y]; // (where you go back to)
  const [x, y] = RING.back;
  Object.assign(p, { x, y, chill: 0 });
  p.works = { hp: HEARTS, inv: 150 };
  delete p.game;
  if (p.kit) p.kit.ghosts = true; // (soul lights, if you carry them, come out for the fight)
}
/** The fog takes everybody and sets them down in the ring. True once they are all there and it can start. */
function drag(w, crew, home, who) {
  if (!w.drag) {
    if (crew.every(p => inRing(p.x, p.y))) return true;
    w.drag = { t: 0, who };
    w.home = home;
    everyone(crew, `${who} DRAGS YOU INTO THE STORM RING!`);
  }
  w.drag.t++;
  for (const p of crew) { p.frozen = 2; delete p.game; }
  if (w.drag.t === DRAG_MID) crew.forEach(toRing);
  if (w.drag.t < DRAG) return false;
  w.drag = null;
  return true;
}
/** The ring lets you go, each back to where it took them from. */
function release(w, crew) {
  for (const p of crew) if (inRing(p.x, p.y)) {
    const [x, y] = p.from ?? w.home ?? ARENAS.heart.back;
    Object.assign(p, { x, y, climb: 40, chill: 0 });
    delete p.from;
  }
}
/** A blow lands on you: a heart gone, and at none that part starts over. */
function hurt(w, p, crew) {
  const h = hearts(p);
  if (h.inv > 0 || p.power?.kind === 'veil' || p.hover?.on || p.untouched) return;
  h.hp--; h.inv = w.bosses.some(b => BOSSES[b.id].big) ? 140 : 70; // (with only 3 lives, longer to get clear)
  if (h.hp > 0) return say(p, `HIT!  ${h.hp} ${h.hp === 1 ? 'HEART' : 'HEARTS'} LEFT`);
  const foe = w.bosses.length ? BOSSES[w.bosses[0].id].name : 'THE STILLERS';
  if (crew.length <= 1) restart(w);
  toStart(w, p);
  say(p, `${foe} KNOCKED YOU OUT. THIS PART AGAIN.`);
}

const shot = (w, x, y, angle, speed, c, t = 0) => w.shots.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, t, c }); // (they last until t is 190)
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
  if (b.reel > 0) b.reel--;
  if (b.fake && --b.life <= 0) { for (let k = 0; k < 8; k++) shot(w, b.x, b.y, k * 0.785, 2.4, b.id); poof(w, b.x, b.y); b.hp = 0; return; } // (a copy bursts when its time is up)
  if (!here.length) return;
  const p = nearestTo(here, b), dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1, aim = Math.atan2(dy, dx), angry = !s.big && b.hp < b.max / 2;
  const hard = angry || (s.big && b.hp < b.max * 0.55); // (the overlord is not fair after half)
  if (b.zig > 0) { // Volta, hopping about the ring with a blow left at every stop
    if (--b.zigT <= 0) {
      w.marks.push({ x: b.x, y: b.y, r: 130, t: -30 }, { x: p.x, y: p.y, r: 110, t: -34 });
      poof(w, b.x, b.y);
      const a2 = b.zig * 2.1 + state.tick;
      b.x = p.x + Math.cos(a2) * 330; b.y = p.y + Math.sin(a2) * 210; clamp(b, b.box);
      poof(w, b.x, b.y);
      b.zig--; b.zigT = 16;
    }
    return;
  }
  if (b.exh > 0) { // Squall, breathing in: he holds still, and then it all comes out at once
    b.exh--;
    if (b.exh === 0) { for (let k = -4; k <= 4; k++) shot(w, b.x, b.y, aim + k * 0.26, 3.4, b.id); b.exh2 = 26; }
    return;
  }
  if (b.exh2 > 0) { // the second breath, in the gaps of the first
    if (--b.exh2 === 0) for (let k = -4; k <= 3; k++) shot(w, b.x, b.y, aim + (k + 0.5) * 0.26, 3.4, b.id);
    return;
  }
  if (b.veil > 0) { // Haze, with the white down: she drifts and fires from where you cannot see her
    b.veil--; b.x += Math.cos(state.tick * 0.04 + b.k) * 1.5; b.y += Math.sin(state.tick * 0.05) * 1.2; clamp(b, b.box);
    if (b.veil % 48 === 0) for (const k of [-1, 0, 1]) shot(w, b.x, b.y, aim + k * 0.3, 2.8, b.id);
    return;
  }
  if (b.fade > 0) { // Haze, gone into the fog: she comes out on the far side of you
    if (--b.fade === 0) {
      b.x = p.x + dx / d * -230; b.y = p.y + dy / d * -150; clamp(b, b.box);
      poof(w, b.x, b.y);
      w.marks.push({ x: p.x, y: p.y, r: 150, t: -22 });
    }
    return;
  }
  if (s.big) {
    if (b.max !== s.hp) Object.assign(b, { max: s.hp, hp: s.hp }); // (a fight saved before this one)
    // two thirds gone, and one third: a crowd comes to her side
    const calls = b.hp < s.hp / 3 ? 2 : b.hp < s.hp * 2 / 3 ? 1 : 0;
    if ((b.called ?? 0) < calls) {
      b.called = (b.called ?? 0) + 1;
      spawn(w, b.called > 1 ? [2, 1, 1, 0] : [3, 0, 0, 0], RING.x, RING.y + 40, 340, 150, b.box);
      everyone(crew, 'VESPER CALLS A CROWD INTO THE RING!');
    }
  }
  if (b.slam > 0 && --b.slam === 0 && s.armor) b.open = 190;
  if (b.open > 0) { b.open--; return; }
  if (b.hold > 0) { b.hold--; return; }
  if (b.dash) {
    if (b.dash.wait > 0) b.dash.wait--;
    else { b.x += b.dash.vx; b.y += b.dash.vy; if (--b.dash.go <= 0) b.dash = null; }
  } else {
    const want = d > 320 ? 1 : d < 210 && !s.big ? -0.5 : 0; // (the great one does not back away from you)
    b.x += dx / d * s.speed * want; b.y += dy / d * s.speed * want;
    if (++b.t >= (angry ? s.every * 0.75 : s.every)) {
      b.t = s.big && hard ? Math.floor(s.every * 0.45) : 0; // (the overlord's next blow is already on its way)
      const move = b.fake ? 'none' : s.moves[b.k++ % s.moves.length];
      const hop = () => { b.x = x0 + (w.n + b.k * 373 + state.tick) % Math.max(1, x1 - x0); b.y = p.y > (y0 + y1) / 2 ? y0 + 90 : y1 - 90; };
      if (s.big && ['ring', 'fan', 'slam', 'bolt'].includes(move)) { // huge, slow to come, and there is room to get out of the way of it
        if (move === 'ring') for (let k = 0; k < (hard ? 18 : 14); k++) shot(w, b.x, b.y, k * Math.PI * 2 / (hard ? 18 : 14) + b.k * 0.26, 2.5, b.id, -150);
        else if (move === 'fan') for (let k = -3; k <= 3; k++) shot(w, b.x, b.y, aim + k * 0.22, 3, b.id, -100);
        else if (move === 'slam') { for (const k of [0, 1]) w.marks.push({ x: p.x + k * 380, y: p.y + k * 70, r: 160, t: -55 - k * 30 }); b.hold = 140; }
        else { w.marks.push({ x: p.x, y: p.y, dx: Math.cos((b.k % 4) * 0.785), dy: Math.sin((b.k % 4) * 0.785), line: true, w: 65, len: 1100, t: -55 }); b.hold = 115; }
      }
      else if (move === 'drizzle') { // Haze: cold rain, falling in a scatter round you
        for (let k = 0; k < 11; k++) { const a2 = k * 2.4 + b.k, rr = 110 + (k % 4) * 120; w.marks.push({ x: p.x + Math.cos(a2) * rr, y: p.y + Math.sin(a2) * rr * 0.65, r: 85, t: -52 + k * 7 }); }
        everyone(crew, 'COLD RAIN: STEP OUT OF THE RED');
      } else if (move === 'whiteout') { // Haze: the fog comes down, and you can only see what is close
        b.veil = 240; w.whiteout = { t: 240 }; poof(w, b.x, b.y);
        everyone(crew, 'THE WHITEOUT. YOU CAN ONLY SEE CLOSE. KEEP MOVING');
      } else if (move === 'twins') { // Squall: two small twisters come after you, and join into one big one if they meet
        if (w.twisters?.length) { b.exh = 60; w.gust = { x: b.x, y: b.y, t: 60, pull: true }; everyone(crew, 'SQUALL BREATHES IN. SHOOT THE WIND BACK, OR SLIP BETWEEN IT'); }
        else { const far = p.x < (x0 + x1) / 2 ? 1 : -1; /* they start in the half of the arena you are not in */ for (const k of [0.3, 0.72]) (w.twisters ??= []).push({ x: (x0 + x1) / 2 + far * (x1 - x0) * 0.3, y: y0 + (y1 - y0) * k, t: 0, life: 700, r: 70, big: false }); everyone(crew, 'TWO TWISTERS! SHOOT THEM, AND KEEP THEM APART OR THEY JOIN INTO ONE'); }
      } else if (move === 'chimes') { // Squall: wind chimes hang in the ring. Strike one and it rings, and he reels
        if (w.chimes?.length) { b.exh = 60; w.gust = { x: b.x, y: b.y, t: 60, pull: true }; everyone(crew, 'SQUALL BREATHES IN. SHOOT THE WIND BACK, OR SLIP BETWEEN IT'); }
        else {
          for (const k of [0, 1]) (w.chimes ??= []).push({ id: ++w.n, x: RING.x + (k ? 260 : -260), y: RING.y - 170, t: 0, /* the view holds still on the ring: hung from its top edge */ life: 1100, bub: 3, cool: 0, flash: 0 }); // two, up at the top of the ring
          w.whirl = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
          everyone(crew, 'TWO WIND CHIMES, UP TOP, IN BUBBLES! CRACK A BUBBLE THREE TIMES, THEN RING THE CHIME FOR A SIXTH OF HIS HEALTH');
        }
      } else if (move === 'inhale') { // Squall: he breathes in and drags you toward him, then blows a wall of wind that your own shots can stop
        b.exh = 60; w.gust = { x: b.x, y: b.y, t: 60, pull: true };
        everyone(crew, 'SQUALL BREATHES IN. SHOOT THE WIND BACK, OR SLIP BETWEEN IT');
      } else if (move === 'slipstream') { // Squall: he rushes, and the wind he drags behind him throws you sideways
        b.dash = { wait: 55, go: 34, vx: dx / d * 13, vy: dy / d * 13 };
        for (let k = 1; k <= 3; k++) (w.winds ??= []).push({ x: b.x + dx / d * k * 230, y: b.y + dy / d * k * 230, dx: -dy / d * (b.k % 2 ? 1 : -1), dy: dx / d * (b.k % 2 ? 1 : -1), w: 150, len: 150, t: -35 });
        everyone(crew, 'HE RUSHES, AND THE WIND IN HIS WAKE THROWS YOU SIDEWAYS');
      } else if (move === 'tempest') { // Squall: four lanes of wind, turning like the arms of a windmill, with the calm in the middle
        for (let k = 0; k < 4; k++) { const an = b.k * 0.6 + k * 1.571; (w.winds ??= []).push({ x: p.x + Math.cos(an) * 330, y: p.y + Math.sin(an) * 330, dx: -Math.sin(an), dy: Math.cos(an), w: 120, len: 330, t: -45 }); }
        for (let k = 0; k < 8; k++) shot(w, b.x, b.y, aim + (k - 3.5) * 0.18, 3.4, b.id);
        everyone(crew, 'THE TEMPEST: THE CALM IS IN THE MIDDLE');
      } else if (move === 'ambush') { // Haze: gone into the fog, and out again behind you
        poof(w, b.x, b.y); b.fade = 110;
        everyone(crew, 'HAZE HAS GONE INTO THE FOG. SHE WILL COME OUT BEHIND YOU');
      } else if (move === 'zigzag') { // Volta: three hops, a blow at every stop
        b.zig = 3; b.zigT = 1;
        everyone(crew, 'VOLTA FLASHES FROM PLACE TO PLACE');
      } else if (move === 'halo') { // Vesper: a ring of blasts closes in round you, then one in the middle
        const n = hard ? 14 : 11;
        for (let k = 0; k < n; k++) { const a2 = k * Math.PI * 2 / n + b.k; w.marks.push({ c: 'v', x: p.x + Math.cos(a2) * 330, y: p.y + Math.sin(a2) * 230, r: 120, t: -72 + k * 4 }); }
        w.marks.push({ c: 'v', x: p.x, y: p.y, r: 170, t: -24 });
        everyone(crew, 'A HALO OF BLASTS: STEP THROUGH A GAP, THEN OUT OF THE MIDDLE');
        b.hold = 70;
      } else if (move === 'petals') { // Vesper: a flower of slow shots that opens round them and turns
        const arms = hard ? 6 : 5;
        for (let k = 0; k < arms; k++) for (let j = -1; j <= 1; j++) shot(w, b.x, b.y, k * Math.PI * 2 / arms + b.k * 0.3 + j * 0.13, 2.8 + Math.abs(j) * 0.6, b.id, -50);
        b.hold = 40;
      } else if (move === 'lanes') { // Vesper: parallel beams, one after another, with one lane left clear
        const nx = -Math.sin(aim), ny = Math.cos(aim), gap = b.k % 5;
        for (let k = 0; k < 5; k++) if (k !== gap) w.marks.push({ c: 'v', x: p.x + nx * (k - 2) * 170, y: p.y + ny * (k - 2) * 170, dx: Math.cos(aim), dy: Math.sin(aim), line: true, w: 74, len: 1300, t: -56 - k * 11 });
        everyone(crew, 'BEAMS IN LANES: ONE LANE IS CLEAR');
        b.hold = 90;
      } else if (move === 'veilfall') { // Vesper: a curtain of falling light, left to right, with one gap
        const gap = b.k % 5;
        for (let k = 0; k < 5; k++) if (k !== gap) w.marks.push({ c: 'v', x: p.x + (k - 2) * 230, y: p.y, dx: 0, dy: 1, line: true, w: 74, len: 1100, t: -52 + k * 10 });
        b.hold = 60;
      } else if (move === 'mirror') { // Vesper: gone in a puff, and out somewhere else with a fan, three times over
        poof(w, b.x, b.y); hop(); poof(w, b.x, b.y);
        const a3 = Math.atan2(p.y - b.y, p.x - b.x);
        for (let j = 0; j < 3; j++) for (let k = -2; k <= 2; k++) shot(w, b.x, b.y, a3 + k * 0.2, 2.6 + j * 0.7, b.id, -45 - j * 30);
        b.hold = 50;
      } else if (move === 'tide') { // Vesper: a wall of shots sweeps across the whole ring, with a gap
        const gap = (b.k * 2 + 1) % 8, side = b.k % 2 ? 1 : -1;
        for (let k = 0; k < 8; k++) if (Math.abs(k - gap) > 1) shot(w, p.x - side * 760, p.y + (k - 3.5) * 118, side > 0 ? 0 : Math.PI, 3.4, b.id, -50);
        everyone(crew, 'A WALL SWEEPS ACROSS: FIND THE GAP');
      } else if (move === 'rend') { // Vesper: a path of blasts to where you stand, then they rush down it
        for (let k = 0; k < 6; k++) w.marks.push({ c: 'v', x: b.x + dx * k / 5, y: b.y + dy * k / 5, r: 95, t: -60 + k * 4 });
        b.dash = { wait: 62, go: 28, vx: dx / d * 14, vy: dy / d * 14 };
        for (let k = 0; k < 8; k++) shot(w, p.x, p.y, k * 0.785 + b.k, 3, b.id, -92);
      } else if (move === 'nightfall') { // Vesper: night comes down in squares, and three of them stay dark-free
        const safe = [(b.k * 2) % 12, (b.k * 5 + 3) % 12, (b.k * 7 + 6) % 12];
        for (let i = 0; i < 12; i++) { if (safe.includes(i)) continue; w.marks.push({ c: 'v', x: p.x + (i % 4 - 1.5) * 230, y: p.y + (Math.floor(i / 4) - 1) * 190, r: 105, t: -70 + ((i * 5) % 9) * 5 }); }
        everyone(crew, 'NIGHTFALL: FIND THE SQUARES THAT STAY LIGHT');
        b.hold = 70;
      } else if (move === 'bloom') { // Vesper: poison blooms in a ring round you
        for (let k = 0; k < 5; k++) { const a2 = k * 1.2566 + b.k, bx = p.x + Math.cos(a2) * 230, by = p.y + Math.sin(a2) * 170; w.patches.push({ x: bx, y: by, r: 130, t: -40, poison: true }); w.marks.push({ c: 'v', x: bx, y: by, r: 100, t: -56 }); }
        for (let k = 0; k < 8; k++) shot(w, b.x, b.y, k * 0.785 + b.k, 2.4, b.id);
        everyone(crew, 'POISON BLOOMS ROUND YOU');
      } else if (move === 'chorus') { // Vesper: three rings in a row, each with the gap somewhere else
        for (let r = 0; r < 3; r++) for (let k = 0; k < 24; k++) { const a2 = k * Math.PI / 12 + r * 0.13, off = Math.atan2(Math.sin(a2 - aim - r * 0.9), Math.cos(a2 - aim - r * 0.9)); if (Math.abs(off) > 0.42) shot(w, b.x, b.y, a2, 3.1 + r * 0.4, b.id, -40 - r * 38); }
        everyone(crew, 'THREE RINGS: EACH GAP IS SOMEWHERE ELSE');
        b.hold = 60;
      } else if (move === 'rift') { // Vesper: two beams cross where you stand, and poison waits at the ends
        const a4 = b.k * 0.4;
        for (const [o, t0] of [[0, -58], [Math.PI / 2, -72]]) {
          w.marks.push({ c: 'v', x: p.x, y: p.y, dx: Math.cos(a4 + o), dy: Math.sin(a4 + o), line: true, w: 66, len: 1100, t: t0 });
          for (const sgn of [-1, 1]) w.patches.push({ x: p.x + Math.cos(a4 + o) * 380 * sgn, y: p.y + Math.sin(a4 + o) * 380 * sgn, r: 120, t: -40, poison: true });
        }
        b.hold = 85;
      } else if (move === 'crosswind') { // Squall: lanes of wind that carry you sideways, and then he charges
        for (let k = -1; k <= 1; k++) (w.winds ??= []).push({ x: p.x, y: p.y + k * 230, dx: k % 2 ? -1 : 1, dy: 0, w: 110, len: 1100, t: -45 });
        b.dash = { wait: 75, go: 34, vx: dx / d * 12.5, vy: dy / d * 12.5 };
        everyone(crew, 'LANES OF WIND: YOU WILL BE CARRIED. GET OUT OF THE WAY OF THE CHARGE');
      } else if (move === 'cyclone') { // Squall: a ring of wind with one way through, and the wind drags you in
        w.gust = { x: b.x, y: b.y, t: 100, pull: true };
        for (let k = 0; k < 26; k++) { const a = k * Math.PI * 2 / 26; if (Math.abs(Math.atan2(Math.sin(a - aim - b.k), Math.cos(a - aim - b.k))) > (s.big ? 0.42 : 0.7)) shot(w, b.x, b.y, a, s.big ? (hard ? 4.2 : 3.4) : 2.6, b.id); }
      } else if (move === 'mist') { // Haze: fog on the floor, and slow shapes in it
        for (let k = 0; k < (hard ? 4 : 3); k++) w.patches.push({ x: p.x + Math.cos(k * 2.1 + b.k) * 240, y: p.y + Math.sin(k * 2.1 + b.k) * 160, r: 150, t: -40 });
        for (let k = 0; k < 10; k++) shot(w, b.x, b.y, k * 0.628 + b.k, 1.9, b.id);
      } else if (move === 'veil') { // Haze: a wall of slow fog, with a gap
        const gap = b.k % 9, nx = -Math.sin(aim), ny = Math.cos(aim);
        for (let k = 0; k < 9; k++) if (Math.abs(k - gap) > 1) shot(w, b.x + nx * (k - 4) * 110, b.y + ny * (k - 4) * 110, aim, 3, b.id);
      } else if (move === 'icicles') { // Cirra: a row of icicles falls
        for (let k = 0; k < 7; k++) w.marks.push({ x: p.x + (k - 3) * 160, y: p.y + Math.sin(k + b.k) * 70, r: 90, t: -50 + k * 6, freeze: true });
      } else if (move === 'blizzard') { // Cirra: a ring of cold, fast, and ice underfoot
        for (let k = 0; k < 16; k++) shot(w, b.x, b.y, k * Math.PI / 8 + b.k * 0.2, 5.4, b.id);
        for (let k = 0; k < 2; k++) w.patches.push({ x: p.x + (k ? 200 : -200), y: p.y, r: 140, t: -40 });
      } else if (move === 'chain') { // Volta: lightning hops from place to place, each marked as it comes
        let x = p.x, y = p.y;
        for (let k = 0; k < (hard ? 6 : 5); k++) { w.marks.push({ x, y, r: 105, t: -58 + k * 13 }); const a = k * 2.3 + b.k * 1.7; x += Math.cos(a) * 260; y += Math.sin(a) * 180; }
      } else if (move === 'storm') { // Volta: three columns of lightning
        for (let k = -1; k <= 1; k++) w.marks.push({ x: p.x + k * 320, y: p.y, dx: 0, dy: 1, line: true, w: 60, len: 1100, t: -52 + (k + 1) * 12 });
      }
      else if (move === 'ring') { const n = angry ? 15 : 11; for (let k = 0; k < n; k++) shot(w, b.x, b.y, k * Math.PI * 2 / n + b.k * 0.3, 4.4, b.id); }
      else if (move === 'fan') for (let k = -2; k <= 2; k++) shot(w, b.x, b.y, aim + k * 0.24, angry ? 6 : 5.2, b.id);
      else if (move === 'spray') for (let k = 0; k < (angry ? 11 : 8); k++) shot(w, b.x, b.y, aim + Math.sin(k * 2.4) * 0.6, 3.4 + (k % 4) * 0.8, b.id);
      else if (move === 'slam') {
        w.marks.push({ x: p.x, y: p.y, r: 170, t: 0 });
        if (angry) for (const k of [-1, 1]) w.marks.push({ x: p.x + k * 300, y: p.y + k * 90, r: 140, t: -18 });
        b.slam = 58;
      } else if (move === 'twister') { // two arms of wind spinning out
        const n = s.big ? (angry ? 10 : 8) : 6, slow = s.big ? 1 : 0.7;
        for (let k = 0; k < n; k++) { shot(w, b.x, b.y, k * Math.PI * 2 / n + b.k * 0.5, 3.2 * slow, b.id); shot(w, b.x, b.y, (k + 0.5) * Math.PI * 2 / n + b.k * 0.5, 4.8 * slow, b.id); }
        w.gust = { x: b.x, y: b.y, t: 60 };
      } else if (move === 'charge') b.dash = { wait: 45, go: 34, vx: dx / d * 12.5, vy: dy / d * 12.5 };
      else if (move === 'blink') { poof(w, b.x, b.y); hop(); }
      else if (move === 'gust') { w.gust = { x: b.x, y: b.y, t: 80 }; for (let k = 0; k < 6; k++) shot(w, b.x, b.y, k * 1.047 + 0.5, 3.6, b.id); }
      else if (move === 'frost') for (let k = 0; k < (angry ? 4 : 3); k++) w.patches.push({ x: p.x + (k ? Math.cos(k * 2.2) * 250 : 0), y: p.y + (k ? Math.sin(k * 2.2) * 170 : 0), r: 130, t: -40 });
      else if (move === 'bolt') {
        const tilt = (b.k % 3) * 0.55;
        for (const k of angry ? [-1, 0, 1] : [-1, 1]) w.marks.push({ x: p.x + Math.cos(tilt + 1.571) * k * 230 + (angry ? 0 : 115), y: p.y + Math.sin(tilt + 1.571) * k * 230, dx: Math.cos(tilt), dy: Math.sin(tilt), line: true, w: 70, len: 1100, t: k * 6 });
        w.marks.push({ x: p.x, y: p.y, dx: Math.cos(tilt + 1.571), dy: Math.sin(tilt + 1.571), line: true, w: 60, len: 900, t: -34 });
      } else if (move === 'mirage') {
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
    spawn(w, [3, 1, 1, 0], RING.x, RING.y + 40, 340, 150, b.box);
    everyone(crew, 'THE STORM CALLS MORE OF THEM INTO THE RING!');
  }
  if (!b.fake && !s.big) for (const q of here) if (Math.hypot(q.x - b.x, q.y - b.y) < 80) hurt(w, q, crew); // (you can walk right up to the great one)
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
    if (m.line ? Math.abs(px * m.dy - py * m.dx) < m.w && Math.abs(px * m.dx + py * m.dy) < m.len : Math.hypot(px, py * 1.5) < m.r) { hurt(w, p, crew); if (m.freeze) p.rooted = 55; }
  }
  w.marks = w.marks.filter(m => m.t < 70);
  for (const f of w.patches) if (++f.t > 0) for (const p of crew) if (Math.hypot(p.x - f.x, (p.y - f.y) * 1.5) < f.r) { if (f.poison) p.venom = 150; else p.chill = 6; }
  for (const q of w.winds ??= []) { // lanes of wind that carry whoever stands in them
    if (++q.t > 0) for (const p of here) { const px = p.x - q.x, py = p.y - q.y; if (Math.abs(px * q.dy - py * q.dx) < q.w && Math.abs(px * q.dx + py * q.dy) < q.len) shove(p, q.dx * 5, q.dy * 5); }
  }
  w.winds = w.winds.filter(q => q.t < 130);
  for (const c of w.chimes ??= []) { c.t++; if (c.cool > 0) c.cool--; if (c.flash > 0) c.flash--; }
  if (w.dummy?.flash > 0) w.dummy.flash--;
  w.chimes = w.chimes.filter(c => c.t < c.life);
  if (!w.chimes.length) w.whirl = null;
  if (w.whirl) for (const p of here) { // a whirlpool of wind: round and round you go, a little inward all the time
    const dx = p.x - w.whirl.x, dy = p.y - w.whirl.y, d = Math.hypot(dx, dy) || 1;
    if (d < 560) shove(p, -dy / d * 1.1 - dx / d * 0.15, dx / d * 1.1 - dy / d * 0.15); // (a steady drift you can walk out of, not a trap)
  }
  for (const q of w.twisters ??= []) { // the twisters walk at whoever is nearest, hurt on touch, and drag at you when near
    const p = nearestTo(here, q);
    q.t++;
    if (!p) continue;
    const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy) || 1, sp = q.big ? 2.5 : 1.8;
    q.x += dx / d * sp; q.y += dy / d * sp;
    if (q.t < 40) continue; if (d < q.r + 30) hurt(w, p, crew); else if (d < q.r * 2.4) shove(p, -dx / d * 1.6, -dy / d * 1.6);
  }
  const small = w.twisters.filter(q => !q.big);
  if (small.length === 2 && small.every(q => q.t > 150) && Math.hypot(small[0].x - small[1].x, small[0].y - small[1].y) < 170) w.twisters = [{ x: (small[0].x + small[1].x) / 2, y: (small[0].y + small[1].y) / 2, t: 0, life: 520, r: 130, big: true }];
  w.twisters = w.twisters.filter(q => q.t < q.life);
  w.patches = w.patches.filter(f => f.t < 540);
  if (w.whiteout && --w.whiteout.t <= 0) w.whiteout = null;
  if (w.gust) {
    for (const p of here) { const dx = p.x - w.gust.x, dy = p.y - w.gust.y, d = Math.hypot(dx, dy) || 1; const k = w.gust.pull ? -3 : 2.2; shove(p, dx / d * k, dy / d * k); }
    if (--w.gust.t <= 0) w.gust = null;
  }
  for (const e of [...w.mobs, ...w.bosses]) if (e.hp <= 0) poof(w, e.x, e.y);
  w.mobs = w.mobs.filter(m => m.hp > 0);
  w.bosses = w.bosses.filter(b => b.hp > 0);
  if (!w.bosses.some(b => !b.fake)) w.bosses = [];
}

function win(ws, crew, stars, text) {
  ws.stars = (ws.stars ?? 0) + stars;
  everyone(crew, `${text}  +${stars} STARS`);
}

/** Is the power at stake just now (and on the gauge)? */
export const fighting = w => !w.scene && !!w.live;
export const slowed = p => (p.rooted > 0 ? 0 : p.chill > 0 ? 0.5 : 1); // (frozen to the spot, or slowed by frost)

/** One frame of the story, with `crew` the players up in the city or down in the Works. */
/** The loaned storm rod goes into everybody's second attack, once, and out again when it is given back. */
export function rodSync(ws, players) {
  const w = grow(ws);
  for (const p of players) {
    const k = (p.kit ??= { slots: ['slash', 'dash'], cool: [0, 0, 0], n: 0 }), at = k.slots.indexOf('rod');
    if (w.rod === 'loan' && !k.lent) {
      k.lent = true;
      if (at < 0) { k.was = k.slots[1]; k.slots[1] = 'rod'; k.cool[1] = 0; say(p, 'NIMBUS LENDS YOU CLOUD SHOT: YOUR SECOND ATTACK. IT IS ONLY A LOAN'); }
    } else if (w.rod === 'none') {
      k.lent = false;
      if (at >= 0) { k.slots[at] = k.was && k.was !== 'rod' ? k.was : at ? 'dash' : 'slash'; delete k.was; say(p, 'THE CLOUD SHOT GOES BACK TO NIMBUS'); }
    }
  }
}
export function tick(state, ws, crew) {
  const w = grow(ws);
  for (const p of crew) {
    if (p.climb > 0) { p.climb--; p.frozen = 2; }
    if (p.chill > 0) p.chill--;
    if (p.rooted > 0) p.rooted--;
    if (p.venom > 0) { if (!w.live) p.venom = 0; else if (--p.venom % 45 === 0) hurt(w, p, crew); } // (Vesper's poison keeps hurting after you leave it)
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
  if (!w.live && w.pending?.length) { // a boss beaten, and a power on offer
    const who = crew.find(p => !p.bot) ?? crew[0];
    if (who && !who.choice) {
      const id = w.pending[0], [what, does] = CLOUD_POWERS[id];
      ask(who, 'absorb', `YOU BEAT ${BOSSES[id].name}. TAKE ${what} INTO YOUR CLOUD SHOT? ${does}. IT TAKES THE PLACE OF THE LAST POWER.`, 'TAKE IT', 'LEAVE IT');
    }
  }
  const s = step(w);
  const waves = s.mob ? s.waves : s.done && w.night ? NIGHT : null;
  const battle = !!(s.boss || waves);
  if (!battle) release(w, crew);
  if (battle && w.live && !crew.some(p => inRing(p.x, p.y))) restart(w); // (a fight saved somewhere else: it starts over)
  if (w.live) for (const p of crew) if (inRing(p.x, p.y) && !p.hover?.on) clamp(p, [RING.x - 440, RING.y - 180, RING.x + 440, RING.y + 260]); // (no legs or wings out of it)
  if (s.scene) {
    if (s.scene === 'flicker' && !w.found && !crew.some(p => below(p.y))) return; // (it waits until somebody finds the way down)
    return play(w, s.scene);
  }
  if (s.hatch) return goTo(w, w.step + 1);

  if (battle && !w.live && askCloud(w, crew)) return;
  if (waves) {
    const hall = ARENAS[s.mob ?? 'heart'];
    if (!w.live) { // (wherever you are, the fog comes and gets you)
      if (!drag(w, crew, hall.back, 'THE STILLERS')) return;
      w.live = true;
      heal(crew);
      spawn(w, waves[w.sub], RING.x, RING.y + 40, 340, 170, RING.box);
      return everyone(crew, `WAVE ${w.sub + 1} OF ${waves.length}`);
    }
    skirmish(state, w, crew);
    if (w.live && !w.mobs.length) {
      heal(crew);
      w.live = false;
      if (++w.sub >= waves.length) {
        win(ws, crew, 10, s.done ? 'NIGHT SHIFT DONE' : 'THE RING LETS YOU GO');
        if (s.done) Object.assign(w, { night: false, sub: 0, shots: [], marks: [] }); else goTo(w, w.step + 1);
      }
    }
    return;
  }

  if (s.boss) {
    const who = s.boss.map(id => BOSSES[id].name).join(' AND ');
    if (!w.live) {
      if (!drag(w, crew, ARENAS[s.arena].back, who)) return;
      w.live = true;
      heal(crew);
      summon(w, s.boss, RING);
      for (const p of crew) p.works.hp = heartsOf(w);
      if (w.end) { delete w.end; for (const b of w.bosses) b.hp = 1; }
      return everyone(crew, `BOSS FIGHT: ${who}. USE YOUR POWERS!`);
    }
    skirmish(state, w, crew);
    if (!w.live) return; // (knocked out: the whole fight again)
    if (!w.bosses.length) {
      win(ws, crew, 20, `${who} BEATEN`);
      if (CLOUD_POWERS[s.boss[0]]) (w.pending ??= []).push(s.boss[0]); // (a power to take, once the cutscene is over)
      heal(crew);
      return goTo(w, w.step + 1);
    }
    return;
  }
}

/** What your powers can hit down here (and up in the city, where the fighting spills over). */
export function targetsIn(state, ws) {
  const w = ws.works, list = [];
  if (!w || w.scene || w.v !== 4) return list;
  for (const b of w.bosses) {
    const s = BOSSES[b.id];
    if (b.fade > 0) continue; // (Haze, gone into the fog)
    list.push({ x: b.x, y: b.y - (s.big ? 60 : 20), r: s.big ? 130 : 80, key: 'wb' + b.n, hp: b.hp, max: b.max, fight: true, own: true,
      hit: (p, out, dmg) => {
        if (b.fake) { for (let k = 0; k < 8; k++) shot(w, b.x, b.y, k * 0.785, 2.4, b.id); b.hp = 0; say(p, 'ONLY FOG! IT BURSTS'); return; }
        if (s.armor && !b.open) { b.hp -= dmg * 0.2; say(p, 'HIS CLOUD IS TOO THICK. WAIT FOR THE SLAM!'); }
        else b.hp -= dmg; // (reeling from a chime: every blow counts more)
        b.hurt = 10;
      },
      hold: n => { b.hold = Math.max(b.hold, Math.min(45, n)); } });
  }
  if (nimbusHome(w) && !w.bosses.length) list.push({ x: DUMMY[0], y: DUMMY[1] - 40, r: 56, key: 'wdummy', hp: 999, max: 999, fight: true, own: true, // Nimbus's practice dummy: try every kind of cloud on it
    hit: (p, out, dmg) => { const d = (w.dummy ??= { flash: 0, hits: 0 }); d.flash = 12; d.hits++; d.last = dmg; if (d.hits % 4 === 1) say(p, 'A GOOD HIT! ' + cloudKindText(p).replace('CLOUD SHOT BEFORE THE FIGHT: ', '')); },
    hold: () => {} });
  for (const c of w.chimes ?? []) list.push({ x: c.x, y: c.y - 40, r: c.bub > 0 ? 110 : 60, key: 'wc' + c.id, hp: c.bub > 0 ? c.bub : 1, max: c.bub > 0 ? 3 : 1, fight: true, own: true,
    hit: p => {
      if (c.cool > 0) return;
      c.cool = 14; c.flash = 12;
      if (c.bub > 0) { c.bub--; say(p, c.bub ? 'THE BUBBLE CRACKS' : 'THE BUBBLE BURSTS! NOW RING THE CHIME'); return; }
      c.t = 99999; // it rings: whoever fights here is stunned, and the small twisters go out
      for (const b of w.bosses) { Object.assign(b, { hold: Math.max(b.hold ?? 0, 80), reel: 80, dash: null, exh: 0, exh2: 0, hurt: 10 }); b.hp -= Math.ceil(b.max / 6); } // (each chime is a sixth of his health)
      w.twisters = (w.twisters ?? []).filter(q => q.big);
      poof(w, c.x, c.y);
      say(p, 'THE CHIME RINGS! A SIXTH OF HIS HEALTH GONE');
    } });
  for (const m of w.mobs) if (m.t >= 0) list.push({ x: m.x, y: m.y - 20, r: m.k === 'brute' ? 70 : 40, key: 'wm' + m.id, hp: m.hp, max: m.max, fight: true, own: true,
    hit: (p, out, dmg) => { m.hp -= dmg; m.hurt = 10; },
    push: (dx, dy) => { if (m.k !== 'brute') { m.x += dx * 3; m.y += dy * 3; clamp(m, m.box); } },
    pull: (x, y) => { if (m.k !== 'brute') { m.x = x; m.y = y + 20; } },
    hold: n => { m.hold = Math.max(m.hold, Math.min(150, n)); } });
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
  if (!below(player.y)) {
    const k = HATCHES.findIndex(h => near(player, [h.x, h.y], 150));
    return k < 0 ? null : { kind: 'w_down', k, x: HATCHES[k].x, y: HATCHES[k].y - 50 };
  }
  if (s.done && !w.night && near(player, CONSOLE, 170)) return { kind: 'w_night', x: CONSOLE[0], y: CONSOLE[1] - 60 };
  const u = LADDERS.findIndex(q => near(player, q, 150));
  if (u >= 0) return { kind: 'w_up', u, x: LADDERS[u][0], y: LADDERS[u][1] - 90 };
  return !taken(w) && near(player, NIMBUS, 170) ? { kind: 'w_nimbus', x: NIMBUS[0], y: NIMBUS[1] - 90 } : null;
}

export function act(state, ws, player, t, tell) {
  const w = grow(ws), s = step(w);
  if (t.kind === 'w_next') { if (w.scene && w.scene.t > 25) advance(w); }
  else if (t.kind === 'w_down' && s.scene === 'flicker' && !w.found) { w.found = true; say(player, 'THE HATCH RATTLES UNDER YOUR HAND'); }
  else if (t.kind === 'w_down') {
    const [x, y] = LADDERS[HATCHES[t.k].ladder];
    Object.assign(player, { x, y: y + 60, climb: 40 });
    delete player.game;
    say(player, 'DOWN THE LADDER, INTO THE WORKS');
  } else if (t.kind === 'w_up') {
    const h = HATCHES[UP[t.u]];
    Object.assign(player, { x: h.x, y: h.y + 40, climb: 40 });
    say(player, 'UP INTO THE CITY');
  }
  else if (t.kind === 'w_night') { clear(w); w.night = true; w.sub = 0; say(player, 'NIGHT SHIFT: SOME STILLERS HAVE NOT HEARD THE NEWS'); }
  else if (t.kind === 'w_nimbus') {
    const hint = s.boss ? 'Watch what they do before you go in. Red on the floor means move.' :
      s.mob ? 'Keep moving, and pick off the spitters first.' :
      s.done ? 'Fancy a night shift? The console in front of the Heart will call one.' :
      'When the fog comes for you, let it. Then win.';
    const k = (player.kit ??= { slots: ['slash', 'dash'], cool: [0, 0, 0], n: 0 }), stars = ws.stars ?? 0;
    const cycle = () => { const i = Math.max(0, CLOUD_KINDS.findIndex(q => q[0] === (k.cloud ?? null))), q = CLOUD_KINDS[(i + 1) % CLOUD_KINDS.length]; k.cloud = q[0]; return `CLOUD SHOT: ${q[1]}. ${q[2]} PRESS E AGAIN FOR THE NEXT KIND (${CLOUD_KINDS.indexOf(q) + 1} OF ${CLOUD_KINDS.length}).`; };
    if (w.rod === 'loan') { if (k.slots.includes('rod')) tell(player, cycle(), 'KEEP THE CLOUD UNTIL THIS IS OVER. THEN I WANT IT BACK, MIND. ' + hint); else tell(player, 'KEEP THE CLOUD UNTIL THIS IS OVER. THEN I WANT IT BACK, MIND. ' + hint); }
    else if (w.rod === 'owned') {
      if (!k.slots.includes('rod')) { k.slots[1] = 'rod'; k.cool[1] = 0; tell(player, 'THERE, YOUR CLOUD SHOT AGAIN. LOOK AFTER IT.'); }
      else tell(player, cycle(), hint);
    } else if (s.done) { // the city is safe: he will sell it
      if ((player.nimAsk ?? 0) > state.tick && stars >= ROD_PRICE) {
        ws.stars = stars - ROD_PRICE; w.rod = 'owned'; delete player.nimAsk;
        k.slots[1] = 'rod'; k.cool[1] = 0;
        tell(player, 'IT IS YOURS. CLOUD SHOT, ON YOUR SECOND ATTACK. DO NOT LOSE IT.');
      } else {
        player.nimAsk = state.tick + 600;
        tell(player, stars >= ROD_PRICE ? `CLOUD SHOT: ${ROD_PRICE} SKY STARS. YOU HAVE ${stars}. PRESS E AGAIN TO BUY IT.` : `I SELL CLOUD SHOT FOR ${ROD_PRICE} SKY STARS. YOU HAVE ${stars}. THERE IS PLENTY TO DO UP IN THE CITY.`);
      }
    } else tell(player, hint);
  }
}

/** The line at the top of the notepad. */
export function goal(ws) {
  const w = grow(ws);
  let i = w.step;
  if (STEPS[i].scene === 'flicker') return null;
  while (STEPS[i].scene) i++;
  const s = STEPS[i], here = i === w.step;
  if (s.done) return ['STORY: THE CITY IS SAFE', true];
  let count = '';
  if (here && s.mob) count = ` (WAVE ${Math.min(w.sub + 1, s.waves.length)}/${s.waves.length})`;
  return [`CH ${s.ch}: ${s.goal}${count}`, false];
}

/** Nowhere to walk to: every fight comes and gets you. */
export const guide = () => null;

/** The song a story step is fought to (null for a step that is not a fight): a boss has its own, every other fight shares one. */
export function fightSong(step) {
  if (!step) return null;
  if (step.boss) return `${step.boss[0].replace(/2$/, '')}_boss`;
  return step.mob ? 'primer_boss' : null;
}
// ---- hover mode's and the admin's shortcuts ----
export function finish(ws) { const w = grow(ws); w.scene = null; goTo(w, LAST); }
/** Straight to a fight with Vesper: the first part, or the last. */
/** Before a battle: each player with the cloud shot is asked which kind they want (NEXT KIND goes round the list). */
export function cloudKindText(p) { const q = CLOUD_KINDS.find(c => c[0] === (p.kit?.cloud ?? null)) ?? CLOUD_KINDS[0]; return `CLOUD SHOT BEFORE THE FIGHT: ${q[1]}. ${q[2]}`; }
/** True while anybody has still to answer. */
function askCloud(w, crew) {
  let wait = false;
  for (const p of crew) {
    if (p.bot || !p.kit?.slots?.includes('rod')) { p.cloudStep = w.step; continue; }
    if (p.cloudStep === w.step) continue;
    wait = true;
    if (!p.choice) ask(p, 'cloudkind', cloudKindText(p), 'USE THIS ONE', 'NEXT KIND');
  }
  return wait;
}
export function toFight(ws, crew, id) {
  const w = grow(ws);
  w.scene = null;
  goTo(w, stepOf(id));
  for (const p of crew) toStart(w, p);
}
