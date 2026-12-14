// The Works: the sewers and engine halls under the sky city, where all of its power is made. Four generators feed one
// reactor; the Stillers creep in by the ring tunnels and pull the switches. Keep the power on. The story runs in acts,
// with cutscenes between them. No drawing, no input.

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

// ---- the ways the Stillers come ----
const corner = { ne: [3000, -2400], nw: [-3000, -2400], se: [3000, 2400], sw: [-3000, 2400] };
const ROUTES = [ // for each generator, the two ways to its switch
  [[corner.ne, [0, -2400], [0, -2490]], [corner.nw, [0, -2400], [0, -2490]]],
  [[corner.ne, [3000, -90], [3300, -90]], [corner.se, [3000, -90], [3300, -90]]],
  [[corner.se, [0, 2400], [0, 2500]], [corner.sw, [0, 2400], [0, 2500]]],
  [[corner.nw, [-3000, -90], [-3300, -90]], [corner.sw, [-3000, -90], [-3300, -90]]],
].map(ways => ways.map(way => way.map(([x, y]) => at(x, y))));
export const PULL = 300; // frames a Stiller needs at a switch

/** The waves of each act: how many Stillers, how often, how fast. */
export const WAVES = { 2: { n: 6, every: 450, speed: 2.4 }, 3: { n: 99, every: 750, speed: 2.4 }, 4: { n: 10, every: 330, speed: 2.6 }, 6: { n: 8, every: 360, speed: 2.8 } };

// ---- the bosses: fought with whatever powers you carry. Lose all your hearts and the fight starts again. ----
export const HEARTS = 5;
export const BOSSES = {
  bulwark: { name: 'BULWARK', hp: 120, speed: 2.2, every: 95, hall: 2, at: at(3060, 120), start: at(2650, 200), moves: ['slam', 'slam', 'ring'], next: 'valves', stars: 15 },
  squall: { name: 'SQUALL', hp: 165, speed: 2.8, every: 80, hall: 4, at: at(-3060, 120), start: at(-2650, 200), moves: ['fan', 'charge', 'fan', 'ring'], next: 'truth', stars: 20 },
  vesper: { name: 'VESPER', hp: 270, speed: 3.1, every: 70, hall: 0, at: at(520, 400), start: at(-520, 430), moves: ['fan', 'slam', 'ring', 'charge', 'blink'], next: 'beaten', stars: 30 },
};
const hallOf = id => ROOMS[BOSSES[id].hall];
function summon(w, id) {
  const b = BOSSES[id];
  w.boss = { id, hp: b.hp, max: b.hp, x: b.at[0], y: b.at[1], t: 0, n: 0, hurt: 0, hold: 0, dash: null, called: false };
  w.shots = []; w.marks = [];
  w.power = 100; w.off = [false, false, false, false]; w.foes = [];
}
export const hearts = p => (p.works ??= { hp: HEARTS, inv: 0 });
function toStart(w, p) {
  const [x, y] = BOSSES[w.fight].start;
  Object.assign(p, { x, y, climb: 40 });
  p.works = { hp: HEARTS, inv: 120 };
  delete p.game;
}
/** A blow lands on you: a heart gone, and at none the fight starts over. */
function hurt(w, p, crew) {
  const h = hearts(p);
  if (h.inv > 0 || p.power?.kind === 'veil' || p.hover?.on) return;
  h.hp--; h.inv = 70;
  if (h.hp > 0) return say(p, `HIT!  ${h.hp} ${h.hp === 1 ? 'HEART' : 'HEARTS'} LEFT`);
  if (crew.filter(q => below(q.y)).length <= 1) summon(w, w.fight);
  toStart(w, p);
  say(p, `${BOSSES[w.fight].name} KNOCKED YOU OUT. AGAIN, FROM THE START.`);
}
const shot = (w, x, y, a, speed) => w.shots.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, t: 0 });

/** One frame of a boss fight. */
function battle(state, ws, w, crew) {
  const spec = BOSSES[w.fight];
  if (!w.boss || w.boss.id !== w.fight) {
    summon(w, w.fight);
    for (const p of crew) toStart(w, p);
    return everyone(crew, `BOSS FIGHT: ${spec.name}. USE YOUR POWERS!`);
  }
  const b = w.boss, [x0, y0, x1, y1] = hallOf(w.fight), here = crew.filter(p => below(p.y) && Math.hypot(p.x - b.x, p.y - b.y) < 1500);
  for (const p of crew) { const h = hearts(p); if (h.inv > 0) h.inv--; }
  if (b.hurt > 0) b.hurt--;
  if (b.hp <= 0) {
    const id = w.fight;
    w.fight = null; w.boss = null; w.shots = []; w.marks = []; w.off = [false, false, false, false]; w.power = 100;
    for (const p of crew) delete p.works;
    win(ws, crew, spec.stars, `${spec.name} IS BEATEN`);
    return play(w, BOSSES[id].next);
  }
  if (!here.length) return; // you have run off: it waits

  // the power goes while the boss stands, faster with switches down
  w.power = Math.max(0, w.power - 0.007 - w.off.filter(Boolean).length * 0.02);
  if (w.power <= 0) { summon(w, w.fight); for (const p of here) toStart(w, p); return everyone(crew, 'THE POWER FAILED. THE FIGHT STARTS OVER.'); }

  const prey = here.reduce((a, p) => (Math.hypot(p.x - b.x, p.y - b.y) < Math.hypot(a.x - b.x, a.y - b.y) ? p : a));
  const dx = prey.x - b.x, dy = prey.y - b.y, d = Math.hypot(dx, dy) || 1, aim = Math.atan2(dy, dx), angry = b.hp < b.max / 2;
  if (b.hold > 0) b.hold--;
  else if (b.dash) {
    const q = b.dash;
    if (q.wait > 0) q.wait--;
    else { b.x += q.vx; b.y += q.vy; if (--q.go <= 0) b.dash = null; }
  } else {
    const want = d > 300 ? 1 : d < 200 ? -0.6 : 0;
    b.x += dx / d * spec.speed * want; b.y += dy / d * spec.speed * want;
    if (++b.t >= (angry ? spec.every * 0.72 : spec.every)) {
      b.t = 0;
      const move = spec.moves[b.n++ % spec.moves.length];
      if (move === 'ring') { const n = angry ? 16 : 11; for (let k = 0; k < n; k++) shot(w, b.x, b.y, k * Math.PI * 2 / n + b.n * 0.3, 4.6); }
      else if (move === 'fan') for (let k = -2; k <= 2; k++) shot(w, b.x, b.y, aim + k * 0.24, angry ? 6.4 : 5.6);
      else if (move === 'slam') { w.marks.push({ x: prey.x, y: prey.y, r: 160, t: 0 }); if (angry) for (let k = 0; k < 2; k++) w.marks.push({ x: prey.x + (k ? 300 : -300), y: prey.y + (k ? -90 : 90), r: 140, t: -16 }); }
      else if (move === 'charge') b.dash = { wait: 40, go: 34, vx: dx / d * 13, vy: dy / d * 13 };
      else if (move === 'blink') { b.x = x0 + 150 + (state.tick * 37 % (x1 - x0 - 300)); b.y = prey.y > (y0 + y1) / 2 ? y0 + 260 : y1 - 160; }
    }
  }
  b.x = Math.max(x0 + 90, Math.min(x1 - 90, b.x)); b.y = Math.max(y0 + 110, Math.min(y1 - 60, b.y));
  // Vesper, at half, calls two Stillers to the switches
  if (b.id === 'vesper' && angry && !b.called) {
    b.called = true;
    for (const [g, way] of [[1, 0], [3, 1]]) w.foes.push({ id: state.tick + g, g, way, leg: 1, x: ROUTES[g][way][0][0], y: ROUTES[g][way][0][1], t: 0, state: 'walk' });
    everyone(crew, 'VESPER CALLS THE STILLERS TO THE SWITCHES!');
  }
  for (const s of w.shots) { s.x += s.vx; s.y += s.vy; s.t++; for (const p of here) if (s.t < 200 && Math.hypot(p.x - s.x, p.y - 30 - s.y) < 40) { hurt(w, p, crew); s.t = 999; } }
  w.shots = w.shots.filter(s => s.t < 200);
  for (const m of w.marks) if (++m.t === 55) for (const p of here) if (Math.hypot(p.x - m.x, (p.y - m.y) * 1.5) < m.r) hurt(w, p, crew);
  w.marks = w.marks.filter(m => m.t < 70);
  for (const p of here) if (b.hp > 0 && Math.hypot(p.x - b.x, p.y - b.y) < 80) hurt(w, p, crew);
}

/** What your powers can hit down here. */
export function targetsIn(state, ws) {
  const w = ws.works, list = [];
  if (!w || w.scene) return list;
  const b = w.boss;
  if (b && w.fight && b.hp > 0) list.push({ x: b.x, y: b.y - 20, r: 80, key: 'wboss', hp: b.hp, max: b.max, fight: true, hit: (p, out, dmg) => { b.hp -= dmg; b.hurt = 10; }, hold: n => { b.hold = Math.max(b.hold, Math.min(60, n)); } });
  for (const f of w.foes) if (f.state !== 'flee') list.push({ x: f.x, y: f.y - 20, r: 40, key: 'wf' + f.id, hp: 1, max: 1, fight: true, hit: p => { if (f.state === 'flee') return; f.state = 'flee'; f.t = 0; w.seen++; say(p, 'THE STILLER BURSTS INTO MIST'); }, hold: n => { f.hold = state.tick + Math.min(300, n); } });
  return list;
}

// ---- cutscenes ----
const FIRST = Aero.MARKS.find(m => m.key === 'first');
const line = (cam, who, text, more = {}) => ({ cam, who, text, ...more });
const nimbus = ['nimbus', ...NIMBUS];
const vesper = (from, to = from) => ['vesper', ...at(...from), ...at(...to)];
const heavy = (kind, from, to = from) => [kind, ...at(...from), ...at(...to)];
const stiller = (from, to = from, k = 0) => [`stiller${k}`, ...at(...from), ...at(...to)];
const wisp = (x, y) => ['wisp', ...at(x, y)];
const skyward = [FIRST.cx, FIRST.cy - 300];
export const SCENES = {
  thud: [
    line(at(3000, 100), 'VESPER', 'SEEN OFF MY LITTLE ONES, HAVE YOU? THEN MEET BULWARK.', { actors: [vesper([3350, 300]), heavy('bulwark', [3000, -450], [3060, 120])] }),
    line(at(3000, 100), 'BULWARK', 'SWITCH. OFF. NOW.', { fx: 'alarm', actors: [heavy('bulwark', [3060, 120])] }),
    line(NIMBUS, 'NIMBUS', 'HE IS IN THE EAST HALL! HIT HIM WITH EVERYTHING YOU HAVE: CLICK, SPACE, ANY POWER YOU CARRY. DODGE THE RED RINGS.', { actors: [nimbus] }),
  ],
  hiss: [
    line(at(-3000, 100), 'SQUALL', 'THE VALVES! ALL THAT WORK! I LIKE IT HOT. HOT, AND THEN QUIET.', { fx: 'alarm', actors: [heavy('squall', [-3000, 500], [-3060, 120])] }),
    line(NIMBUS, 'NIMBUS', 'SQUALL IS IN THE WEST HALL. WATCH FOR THE STEAM, AND GET OUT OF THE WAY WHEN THEY CHARGE.', { actors: [nimbus] }),
  ],
  duel: [
    line(at(0, 300), 'VESPER', 'ALL FOUR, AND STILL YOU STAND. THEN I WILL PULL THE HEART MYSELF. THROUGH YOU.', { fx: 'alarm', actors: [vesper([0, 1500], [520, 400]), nimbus] }),
    line(NIMBUS, 'NIMBUS', 'THIS IS IT. IF YOU GO DOWN, GET UP AND GO AGAIN. THE CITY IS RIGHT BEHIND YOU.', { actors: [nimbus, vesper([520, 400])] }),
  ],
  flicker: [
    line('player', '', 'THE LIGHTS OF THE CITY STUTTER.', { fx: 'flicker' }),
    line(skyward, '', 'ONE BY ONE, THE TOWERS GO DARK.', { fx: 'dark' }),
    line('player', 'NIMBUS', 'IS ANYBODY UP THERE? THIS IS NIMBUS, KEEPER OF THE WORKS.'),
    line('player', 'NIMBUS', 'THE ENGINES UNDER YOUR FEET HOLD THIS CITY IN THE SKY. SOMEBODY IS SWITCHING THEM OFF.', { fx: 'flicker' }),
    line('hatch', 'NIMBUS', 'GET DOWN HERE. TAKE A HATCH: THERE IS ONE RIGHT BY THE BUBBLE CAR.'),
  ],
  below: [
    line(at(0, 0), 'NIMBUS', 'THERE YOU ARE. THIS IS THE HEART. EVERY LIGHT, TREE, POOL AND TOWER DRINKS FROM IT.', { actors: [nimbus] }),
    line(at(0, -2560), 'NIMBUS', 'FOUR GENERATORS FEED IT. THIS IS NORTH.', { actors: [nimbus] }),
    line(at(3200, -150), 'NIMBUS', 'EAST, SOUTH AND WEST LIKEWISE. A SWITCH DOWN DRAINS US. IF THE POWER RUNS OUT, WE FALL.', { actors: [nimbus] }),
    line(at(3000, -2300), 'VESPER', 'FALL? NO, NIMBUS. SETTLE. GENTLY, DOWN WHERE CLOUDS BELONG.', { actors: [vesper([3000, -1700], [3000, -2350]), stiller([3150, -1600], [2900, -2450], 1), stiller([3000, -1500], [2650, -2350], 2)] }),
    line(NIMBUS, 'NIMBUS', 'VESPER. AND THE STILLERS. OF COURSE.', { actors: [nimbus] }),
    line(at(3000, -2300), 'VESPER', 'STRANGER, THIS IS NOT YOUR CITY. STAY OUT OF OUR WAY.', { actors: [vesper([3000, -2350]), stiller([2900, -2450], [1600, -2400], 1), stiller([2850, -2350], [3000, -1100], 2)] }),
    line(NIMBUS, 'NIMBUS', 'DO NOT LET THEM HOLD A SWITCH. CATCH THEM WITH E, AND PUT SWITCHES BACK UP WITH E. M SHOWS THE WORKS.', { actors: [nimbus] }),
  ],
  valves: [
    line(NIMBUS, 'NIMBUS', 'THAT IS THE FIRST LOT SEEN OFF. BUT LISTEN. HEAR THAT HISSING?', { actors: [nimbus] }),
    line(at(1800, -2400), 'NIMBUS', 'THEY HAVE SHUT THE FOUR COOLANT VALVES IN THE RING TUNNELS. THE HEART IS OVERHEATING.', { fx: 'alarm' }),
    line(at(0, 0), 'VESPER', 'LET IT SLEEP. WHY WILL NOBODY LET IT SLEEP?', { fx: 'flicker' }),
    line(NIMBUS, 'NIMBUS', 'OPEN EVERY VALVE. THREE TURNS EACH. AND WATCH THOSE SWITCHES.', { actors: [nimbus] }),
  ],
  truth: [
    line(at(0, 300), 'VESPER', 'DO YOU KNOW WHAT THE ENGINES DRINK, STRANGER? WEATHER. EVERY CLOUD THAT MIGHT HAVE FORMED FOR A HUNDRED LEAGUES.', { actors: [vesper([0, 1500], [130, 420]), nimbus] }),
    line(at(0, 420), 'VESPER', 'THIS IS WISP. THE LAST CLOUD EVER BORN UP HERE. TWELVE YEARS AGO. NOTHING SINCE.', { actors: [vesper([130, 420]), wisp(260, 470), nimbus] }),
    line(NIMBUS, 'NIMBUS', 'I TUNED THOSE INTAKES MYSELF. I NEVER ASKED WHERE THE AIR CAME FROM.', { actors: [vesper([130, 420]), wisp(260, 470), nimbus] }),
    line(at(0, 300), 'VESPER', 'THEN YOU WILL NOT MIND WHEN ALL FOUR GO AT ONCE. STILLERS! NOW!', { fx: 'alarm', actors: [vesper([130, 420]), stiller([-600, 150], [-850, 0], 1), stiller([600, 150], [850, 0], 2), nimbus] }),
    line(NIMBUS, 'NIMBUS', 'HOLD THEM! THE CITY CANNOT FALL TONIGHT, WHATEVER WE OWE.', { actors: [nimbus] }),
  ],
  beaten: [
    line(at(0, 300), 'VESPER', 'ENOUGH. ENOUGH. YOU WIN. KEEP YOUR LIGHTS.', { actors: [vesper([130, 420]), nimbus] }),
    line(at(0, 420), 'WISP', 'VESPER? IS IT ALWAYS GOING TO BE THIS LOUD?', { actors: [vesper([130, 420]), wisp(260, 470), nimbus] }),
    line(NIMBUS, 'NIMBUS', 'IT NEED NOT BE. THE HEART CAN RUN SOFT AT NIGHT AND DRINK HALF AS MUCH. OR FLAT OUT, AS IT ALWAYS HAS.', { actors: [vesper([130, 420]), wisp(260, 470), nimbus] }),
    line(at(0, 420), 'NIMBUS', 'YOU KEPT IT ALIVE. YOU CHOOSE: ONE OF THE TWO LEVERS BY THE HEART.', { actors: [vesper([130, 420]), wisp(260, 470), nimbus] }),
  ],
  share: [
    line(at(0, 0), '', 'THE ENGINES SOFTEN TO A PURR. THE CITY DIMS TO A WARM GLOW.', { actors: [vesper([130, 420]), wisp(260, 470), nimbus] }),
    line(skyward, '', 'AND FOR THE FIRST TIME IN TWELVE YEARS, A NEW CLOUD FORMS OVER THE DECK.', { fx: 'born' }),
    line(at(0, 300), 'VESPER', 'THANK YOU. THE STILLERS WILL TAKE THE NIGHT SHIFT. SOMEBODY HAS TO.', { actors: [vesper([130, 420]), wisp(260, 470), stiller([-200, 420], [-200, 420], 1), nimbus] }),
    line(NIMBUS, 'NIMBUS', 'AND SOMEBODY HAS TO CHECK THAT THEY DO. COME BACK ANY TIME.', { actors: [nimbus] }),
  ],
  all: [
    line(at(0, 0), '', 'THE ENGINES ROAR. EVERY WINDOW IN THE CITY BLAZES.', { actors: [vesper([130, 420]), nimbus] }),
    line(skyward, '', 'THE SKY CITY SHINES FROM ONE END OF THE WORLD TO THE OTHER.'),
    line(at(0, 300), 'VESPER', 'THEN WE WILL ASK AGAIN. AND AGAIN. CLOUDS ARE VERY PATIENT.', { actors: [vesper([130, 420], [0, 1600]), nimbus] }),
    line(NIMBUS, 'NIMBUS', 'SHE STAYS UP, BRIGHT AS EVER. BUT I SHALL BE THINKING ABOUT WHAT THEY SAID.', { actors: [nimbus] }),
  ],
  blackout: [
    line('player', '', 'EVERY LIGHT DIES. THE DECK LURCHES.', { fx: 'dark' }),
    line('player', 'NIMBUS', 'THE BATTERIES HAVE CAUGHT HER! ONE MORE TRY: SWITCHES UP, AND STAY SHARP.', { fx: 'flicker' }),
  ],
};
export const stepTime = step => 150 + step.text.length * 5; // frames before a line moves on by itself

export const fresh = () => ({ fight: null, boss: null, shots: [], marks: [], act: 0, power: 100, off: [false, false, false, false], foes: [], sent: 0, seen: 0, valves: [0, 0, 0, 0], scene: null, wait: 0, ending: null, night: false, next: 0 });
export function grow(ws) {
  const w = (ws.works ??= fresh());
  w.shots ??= []; w.marks ??= []; w.fight ??= null; w.boss ??= null; // (saved before there were bosses)
  return w;
}

const say = (p, text) => { p.notice = text; p.noticeId = (p.noticeId ?? 0) + 1; };
const everyone = (crew, text) => crew.forEach(p => say(p, text));
function play(w, id) { w.scene = { id, i: 0, t: 0 }; }
function readyWave(w) { w.foes = []; w.sent = 0; w.seen = 0; w.next = 180; w.off = [false, false, false, false]; w.power = 100; }

/** What follows each cutscene. */
function after(w, id) {
  if (id === 'thud') w.fight = 'bulwark';
  else if (id === 'hiss') w.fight = 'squall';
  else if (id === 'duel') w.fight = 'vesper';
  else if (id === 'flicker') w.act = 1;
  else if (id === 'below') { w.act = 2; readyWave(w); }
  else if (id === 'valves') { w.act = 3; readyWave(w); w.valves = [0, 0, 0, 0]; }
  else if (id === 'truth') { w.act = 4; readyWave(w); }
  else if (id === 'beaten') w.act = 5;
  else if (id === 'share' || id === 'all') { w.act = 6; w.ending = id; readyWave(w); }
  else if (id === 'blackout') { w.fight = null; w.boss = null; readyWave(w); w.valves = [0, 0, 0, 0]; if (w.act === 6) w.night = false; }
}
function advance(w) {
  const s = w.scene;
  if (++s.i >= SCENES[s.id].length) { w.scene = null; after(w, s.id); }
  else s.t = 0;
}

export const fighting = w => !w.scene && !w.fight && (w.act === 2 || w.act === 3 || w.act === 4 || (w.act === 6 && w.night));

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

/** One frame of the story, with `crew` the players up in the city or down in the Works. */
export function tick(state, ws, crew) {
  const w = grow(ws);
  for (const p of crew) if (p.climb > 0) { p.climb--; p.frozen = 2; }
  if (!crew.length) return;
  if (w.scene) {
    for (const p of crew) { p.frozen = 2; delete p.game; }
    if (++w.scene.t >= stepTime(SCENES[w.scene.id][w.scene.i])) advance(w);
    return;
  }
  const down = crew.some(p => below(p.y));
  if (w.act === 0) { if (!down && ++w.wait > 150) play(w, 'flicker'); return; }
  if (w.act === 1) { if (down) play(w, 'below'); return; }
  if (w.fight) {
    for (const f of w.foes) walk(state, w, f, WAVES[4], crew); // (the Stillers Vesper calls)
    w.foes = w.foes.filter(f => f.state !== 'flee' || f.t < 50);
    return battle(state, ws, w, crew);
  }
  if (!fighting(w)) return;
  const wave = WAVES[w.act];

  if (w.sent < wave.n && --w.next <= 0) { // another Stiller slips in: at a generator that is still running
    const on = [0, 1, 2, 3].filter(g => !w.off[g] && !w.foes.some(f => f.g === g && f.state !== 'flee'));
    if (on.length) {
      const g = on[(w.sent * 7 + state.tick) % on.length], way = (w.sent + (state.tick >> 3)) % 2, [x, y] = ROUTES[g][way][0];
      w.foes.push({ id: state.tick, g, way, leg: 1, x, y, t: 0, state: 'walk' });
      w.sent++;
      w.next = wave.every;
    }
  }
  for (const f of w.foes) walk(state, w, f, wave, crew);
  w.foes = w.foes.filter(f => f.state !== 'flee' || f.t < 50);

  const out = w.off.filter(Boolean).length;
  w.power = out ? Math.max(0, w.power - out * 0.02) : Math.min(100, w.power + 0.05);
  if (w.power <= 0) return play(w, 'blackout');

  if (w.act === 3) { if (!out && w.valves.every(v => v >= TURNS)) { win(ws, crew, 10, 'THE COOLANT IS FLOWING'); play(w, 'hiss'); } return; }
  if (w.sent >= wave.n && !w.foes.length && !out) {
    if (w.act === 2) { win(ws, crew, 10, 'SHIFT OVER'); play(w, 'thud'); }
    else if (w.act === 4) { win(ws, crew, 20, 'THE HEART HOLDS'); play(w, 'duel'); }
    else { w.night = false; win(ws, crew, 10, 'NIGHT SHIFT DONE'); }
  }
}
function win(ws, crew, stars, text) {
  ws.stars = (ws.stars ?? 0) + stars;
  everyone(crew, `${text}  +${stars} STARS`);
}

const near = (p, [x, y], r) => Math.hypot(p.x - x, p.y - y) < r;

/** What E would do just now, in the story, at a hatch or down in the Works. */
export function reach(state, ws, player) {
  const w = grow(ws);
  if (player.ride || player.hop || player.peek || player.sky || player.y > Aero.SKYLINE) return null;
  if (w.scene) return { kind: 'w_next', x: player.x, y: -999999 };
  if (!below(player.y)) {
    const k = HATCHES.findIndex(h => near(player, [h.x, h.y], 150));
    return k < 0 ? null : { kind: 'w_down', k, x: HATCHES[k].x, y: HATCHES[k].y - 50 };
  }
  const foe = w.foes.find(f => f.state !== 'flee' && near(player, [f.x, f.y], 170));
  if (foe) return { kind: 'w_stop', id: foe.id, x: foe.x, y: foe.y - 70 };
  const g = GENERATORS.findIndex((q, i) => w.off[i] && near(player, q.lever, 180));
  if (g >= 0) return { kind: 'w_on', g, x: GENERATORS[g].lever[0], y: GENERATORS[g].lever[1] - 60 };
  if (w.act === 3) { const v = VALVES.findIndex((q, i) => w.valves[i] < TURNS && near(player, q, 170)); if (v >= 0) return { kind: 'w_valve', v, x: VALVES[v][0], y: VALVES[v][1] - 80 }; }
  if (w.act === 5) { const l = LEVERS.find(q => near(player, q.at, 170)); if (l) return { kind: 'w_pick', pick: l.pick, x: l.at[0], y: l.at[1] - 60 }; }
  if (w.act === 6 && !w.night && near(player, CONSOLE, 170)) return { kind: 'w_night', x: CONSOLE[0], y: CONSOLE[1] - 60 };
  const u = LADDERS.findIndex(q => near(player, q, 150));
  if (u >= 0) return { kind: 'w_up', u, x: LADDERS[u][0], y: LADDERS[u][1] - 90 };
  return near(player, NIMBUS, 170) ? { kind: 'w_nimbus', x: NIMBUS[0], y: NIMBUS[1] - 90 } : null;
}

export function act(state, ws, player, t, tell) {
  const w = grow(ws);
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
  else if (t.kind === 'w_valve') {
    w.valves[t.v]++;
    const done = w.valves.filter(v => v >= TURNS).length;
    say(player, w.valves[t.v] >= TURNS ? `VALVE OPEN  (${done} OF 4)` : `TURNING...  (${w.valves[t.v]} OF ${TURNS})`);
  } else if (t.kind === 'w_pick') play(w, t.pick);
  else if (t.kind === 'w_night') { readyWave(w); w.night = true; say(player, 'NIGHT SHIFT: EIGHT STILLERS WHO HAVE NOT HEARD THE NEWS'); }
  else if (t.kind === 'w_nimbus') {
    const hints = {
      2: ['Catch them before they finish with a switch. They are slow walkers.', 'A switch that is down will not come up by itself. Press E at it.'],
      3: ['The valves are the red wheels out in the ring tunnels. Press M to see them.'],
      4: ['All of them at once. Go to whichever switch they are nearest.'],
      5: ['The left lever runs her soft at night. The right one keeps her flat out. It is yours to choose.'],
      6: ['Fancy a night shift? The console in front of the Heart will call one.'],
    };
    tell(player, ...(hints[w.act] ?? ['Mind the pipes.']));
  }
}

/** The line at the top of the notepad. */
export function goal(ws) {
  const w = grow(ws), n = WAVES[w.act]?.n;
  if (w.fight) return [`STORY: BEAT ${BOSSES[w.fight].name}`, false];
  return [null, ['STORY: FIND A HATCH DOWN TO THE WORKS', false], [`STORY: STOP THE STILLERS (${Math.min(w.seen, n)}/${n})`, false],
    [`STORY: OPEN THE COOLANT VALVES (${w.valves.filter(v => v >= TURNS).length}/4)`, false], [`STORY: HOLD THE HEART (${Math.min(w.seen, n)}/${n})`, false],
    ['STORY: CHOOSE A LEVER AT THE HEART', false], ['STORY: THE POWER STAYS ON', true]][w.act];
}

/** Where to go next from where somebody stands, for the arrow at the edge of the screen. */
export function guide(ws, player) {
  const w = grow(ws);
  if (w.scene || w.act === 0 || (w.act === 6 && !w.night)) return null;
  if (!below(player.y)) {
    const h = HATCHES.reduce((a, b) => (Math.hypot(a.x - player.x, a.y - player.y) <= Math.hypot(b.x - player.x, b.y - player.y) ? a : b));
    return { x: h.x, y: h.y, name: 'HATCH' };
  }
  if (w.act === 5) return { x: LEVERS[0].at[0] + 430, y: LEVERS[0].at[1], name: 'THE LEVERS' };
  const nearest = list => list.sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y))[0] ?? null;
  if (w.fight && w.boss) return { x: w.boss.x, y: w.boss.y, name: BOSSES[w.fight].name };
  const off = GENERATORS.flatMap((g, i) => (w.off[i] ? [{ x: g.lever[0], y: g.lever[1], name: `${g.name} IS OFF` }] : []));
  const foes = w.foes.filter(f => f.state !== 'flee').map(f => ({ x: f.x, y: f.y, name: f.state === 'pull' ? 'AT A SWITCH!' : 'STILLER' }));
  const pulling = foes.filter(f => f.name !== 'STILLER');
  if (pulling.length) return nearest(pulling);
  if (off.length) return nearest(off);
  if (w.act === 3) { const v = VALVES.flatMap(([x, y], i) => (w.valves[i] < TURNS ? [{ x, y, name: 'VALVE' }] : [])); if (v.length) return nearest(v); }
  return nearest(foes);
}
