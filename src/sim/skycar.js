// The bubble car of Stormloom does not run at first: it has lost its lamp, its round window and its cable wheel. Each is
// somewhere else on the planet, with something that lives there. The lamp is in the belly of a boglet in the marsh, the window is on
// the back of a pane crawler on the glass isle, and the wheel floats over the head of the haloworm in the clouds.
// Once all three are fitted the car goes up to the sky city, and Vesper. No drawing, no input.

import * as S from './stormloom.js';
import { LAMPS } from './stormlamps.js';

export const PODS = LAMPS.slice(1);                                         // the dark lantern pods, round the pond
export const LIT = LAMPS[0];                                               // and the one that still has its moth
export const TREES = [[26330, 16890, 1], [27780, 17820, 0], [25330, 18240, 2]]; // the three great trees of lightning glass, and the note each one has
export const NOTES = ['LOW', 'HIGH', 'MIDDLE'];                              // (the wisps' tune is these three, in this order)
export const ARCH = [24560, 16905];                                          // where the crawler sits, under the first glass arch
export const HYMN = 300;                                                     // how long the Hymnstack sings, in frames
const PART = { lamp: 'THE LAMP', glass: 'THE WINDOW', wheel: 'THE WHEEL' };
export const PARTS = Object.keys(PART);

const say = (p, text) => { p.notice = text; p.noticeId = (p.noticeId ?? 0) + 1; };
const all = (state, text) => { for (const p of Object.values(state.players)) if (p.area === 'planet') say(p, text); };
const dist = (a, x, y) => Math.hypot(a.x - x, a.y - y);

/** What has been done for the car. A part is 0 (still lost), 1 (in your hands) or 2 (fitted). */
export function grow(ws) {
  const c = ws.car ??= {};
  if (c.bog && c.bog[0] < 17000) c.bog = [PODS[0][0] + 90, PODS[0][1] + 60]; // (saved when there was a marsh)
  c.lit ??= [false, false, false]; c.lamp ??= 0; c.glass ??= 0; c.wheel ??= 0; c.rung ??= 0;
  if (ws.city || ws.works?.step > 0) { c.seen = true; for (const k of PARTS) c[k] = 2; } // (a save that has been up there, or a jump: the car runs)
  return c;
}
export const fitted = ws => { const c = grow(ws); return PARTS.filter(k => c[k] === 2).length; };
export const runs = ws => fitted(ws) === PARTS.length;
const berries = ws => Math.min(3, ws.berry.filter(Boolean).length);

/** Dry open ground beside a thing, with room to stand. */
function beside(x, y) {
  for (let r = 130; r < 420; r += 30) for (let k = 0; k < 12; k++) {
    const a = 1.2 + k * 0.52, u = Math.round(x + Math.cos(a) * r), v = Math.round(y + Math.sin(a) * r);
    if (S.groundAt(u, v, 72) && S.walkable(u, v) && !S.wetAt(u, v)) return [u, v];
  }
  return [x, y + 90];
}

/** What E would do just now for the car, or null. */
export function reach(state, ws, player) {
  const c = grow(ws);
  if (runs(ws) || player.sky || player.launch || player.layer === 'float') return null;
  const flier = (kind, r) => {
    for (let k = 0; k < S.FLIERS.length; k++) if (S.FLIERS[k][0] === kind) { const f = S.flierAt(k, state.tick, ws); if (dist(player, f.x, f.y) < r) return { k, x: f.x, y: f.y }; }
    return null;
  };
  if (player.layer === 'cloud') {
    const edge = S.atCloudEdge(player.x, player.y), up = (t, kind, told) => (t && !(told && edge) ? { ...t, kind, y: t.y - S.CLOUD_H } : null); // (what only repeats itself never keeps you from jumping off)
    if (c.wheel) return null;
    return up(flier(16, 200), 'car_worm', c.worm && !c.song) ?? (c.half ? null : up(flier(17, 190), 'car_hymn', c.hear !== undefined)) ?? (c.song ? null : up(flier(19, 200), 'car_knot', c.knot && !c.half));
  }
  if (!c.lamp) {
    if (c.bog) { if (dist(player, ...c.bog) < 150) return { kind: 'car_bog', x: c.bog[0], y: c.bog[1] - 40 }; }
    else {
      const n = PODS.findIndex(([x, y], i) => !c.lit[i] && dist(player, x, y + 30) < 200);
      if (n >= 0 && player.moth) return { kind: 'car_pod', n, x: PODS[n][0], y: PODS[n][1] - 60 };
      const m = player.moth ? null : flier(21, 190);
      if (m) return { ...m, kind: 'car_moth' };
      if (n >= 0) return { kind: 'car_pod', n, x: PODS[n][0], y: PODS[n][1] - 60 };
    }
  }
  if (!c.glass) {
    if (dist(player, ...ARCH) < 170) return { kind: 'car_crawl', x: ARCH[0], y: ARCH[1] - 60 };
    if (!c.pane) {
      const n = TREES.findIndex(([x, y]) => dist(player, x, y) < 160);
      if (n >= 0) return { kind: 'car_tree', n, x: TREES[n][0], y: TREES[n][1] - 60 };
      const w = c.tune ? null : flier(24, 190);
      if (w) return { ...w, kind: 'car_tune' };
    }
  }
  return null;
}

/** E at the car itself while it does not run: look at it, and fit what you have brought. */
function atCar(state, ws, player, tell) {
  const c = grow(ws), have = PARTS.filter(k => c[k] === 1), first = !c.seen;
  c.seen = true;
  for (const k of have) c[k] = 2;
  if (runs(ws)) {
    all(state, 'THE BUBBLE CAR RUNS');
    return tell(player, 'The wheel bites the cable, the window goes pop into its frame, and the lamp comes on.', 'The car hums, ready to go. Press E again to ride up to the city in the sky.');
  }
  const left = PARTS.filter(k => !c[k]).map(k => PART[k].toLowerCase());
  if (have.length) { all(state, `${have.map(k => PART[k]).join(' AND ')} FITTED  (${fitted(ws)} OF 3)`); return left.length ? tell(player, `It fits. Still lost: ${left.join(' and ')}.`) : undefined; }
  if (!first) return say(player, `THE CAR STANDS STILL. STILL LOST: ${left.join(', ').toUpperCase()}`);
  tell(player, 'The bubble car. It is the only way up to the city, and it does not run. Three things are gone: its lamp, its round window and the gold wheel that grips the cable.',
    'Wet round footprints lead off to the west, and something in them still shines a little.',
    'Six small feet have dragged the window away to the east. And the wheel? A few gold scratches go straight up the cable, into the clouds.');
}

function got(state, player, c, part, tell, ...lines) {
  c[part] = 1;
  all(state, `YOU HAVE ${PART[part]} OF THE BUBBLE CAR`);
  tell(player, ...lines, c.seen ? 'Take it to the car.' : 'It has the same white rim and blue ring as the bubble car by your rocket.');
}

export function act(state, ws, player, t, tell) {
  const c = grow(ws), kind = t.kind;
  if (kind === 'car') return atCar(state, ws, player, tell);
  if (kind === 'car_moth') {
    ws.seen[21] = true; player.moth = true;
    (ws.cl[t.k] ??= { ox: 0, oy: 0, mood: 0 }).held = { until: state.tick + 1800, x: -99999, y: -99999 }; // (it is with you now; another comes to these reeds by and by)
    say(player, 'A LANTERN MOTH SITS DOWN ON YOUR SHOULDER');
    if (!c.moth) { c.moth = true; tell(player, 'It carries a small lamp where its middle should be. It turns to look at the great pods round the pond. One of them is lit. Three are dark.'); }
  } else if (kind === 'car_pod') {
    if (!player.moth) return say(player, 'A GREAT POD, DARK INSIDE. THE LIT ONE HAS A LANTERN MOTH IN IT');
    delete player.moth;
    c.lit[t.n] = true;
    const n = c.lit.filter(Boolean).length;
    if (n < PODS.length) return say(player, `THE MOTH MOVES IN AND THE POD LIGHTS UP  (${n} OF 3)`);
    c.bog = beside(...PODS[t.n]);
    all(state, 'THE LAST POD LIGHTS UP, AND A BOGLET COMES TO THE LIGHT');
    tell(player, 'Out of the dark water comes a fat boglet to look at the light. There is a light in its belly too.');
  } else if (kind === 'car_bog') {
    ws.seen[20] = true;
    if (berries(ws) < 3) {
      if (!c.bogmet) { c.bogmet = true; return tell(player, 'It has swallowed the lamp of the bubble car, white rim and all, and it is very proud of it. It keeps its mouth shut tight.', 'Its feet are stained blue with skyberries. Those grow on the isle where you landed, by the paths. Three might change its mind.'); }
      return say(player, `IT SNIFFS YOUR HANDS. IT WANTS SKYBERRIES (${berries(ws)} OF 3)`);
    }
    c.bogmet = true;
    got(state, player, c, 'lamp', tell, 'It smells the skyberries, forgets everything, and opens its mouth as wide as it goes. Out rolls the car lamp, still lit.');
  } else if (kind === 'car_crawl') {
    ws.seen[23] = true;
    if (c.pane) return got(state, player, c, 'glass', tell, 'The crawler walks round the new pane twice, and climbs into it. It leaves the round window behind without another look.');
    if (c.crawl) return say(player, 'IT HOLDS THE WINDOW TIGHT. IT WANTS ANOTHER PANE TO WEAR');
    c.crawl = true;
    tell(player, 'A pane crawler, wearing the round window of the bubble car on its back. Its own pane is broken. It will not give this one up for nothing.', 'High in the three great glass trees of this isle hang loose panes. They ring when the wind takes them, and the chime wisps ring back.');
  } else if (kind === 'car_tune') {
    ws.seen[24] = true; c.tune = true;
    say(player, 'THE WISPS RING: LOW, HIGH, MIDDLE');
    tell(player, 'Three small glass bells on threads of light. They ring three notes, over and over: low, high, middle.', 'Far off, the three great glass trees hum along, each on a note of its own.');
  } else if (kind === 'car_tree') {
    const note = TREES[t.n][2];
    c.bell = { n: t.n, at: state.tick };
    if (note !== c.rung) { const lost = c.rung > 0; c.rung = note === 0 ? 1 : 0; return say(player, `THE GLASS TREE RINGS ${NOTES[note]}.` + (lost ? ' THE TUNE BREAKS OFF' : c.tune ? ' THE TUNE BEGINS LOW' : '')); }
    c.rung++;
    if (c.rung < 3) return say(player, `THE GLASS TREE RINGS ${NOTES[note]}` + (c.tune ? `.  (${c.rung} OF 3 NOTES)` : ''));
    c.pane = true;
    all(state, 'THE TUNE IS WHOLE. A LOOSE PANE FALLS INTO YOUR HANDS');
    tell(player, 'Low, high, middle. The whole isle rings, and a clean new pane of glass slides down out of the tree.', c.crawl ? 'Just the size for a pane crawler.' : 'Something with six small feet would like to wear this.');
  } else if (kind === 'car_worm') {
    ws.seen[16] = true;
    if (c.song) return got(state, player, c, 'wheel', tell, 'You sing it from the first rune to the last knot. The haloworm lays down its head, and the gold ring sinks into your hands. It is a wheel, worn smooth by a cable.');
    if (c.worm) return say(player, c.half ? 'IT KNOWS THIS HALF. THE SONG IS NOT WHOLE' : 'IT LIFTS THE RING OUT OF REACH. IT WAITS FOR A SONG');
    c.worm = true;
    tell(player, 'That gold halo is not part of it. It has a groove for a cable, and it hangs there because the haloworm hums to it.', 'It would let go for a better song. Far out at the end of the eastern clouds, seven stones are singing one.');
  } else if (kind === 'car_hymn') {
    ws.seen[17] = true;
    if (c.hear !== undefined) return say(player, 'IT IS SINGING. STAY CLOSE AND LISTEN');
    c.hear = 0;
    say(player, 'THE HYMNSTACK BEGINS TO SING. STAY CLOSE AND LISTEN');
  } else if (kind === 'car_knot') {
    ws.seen[19] = true;
    if (!c.half) { c.knot = true; return tell(player, 'A ribbon of light tied in a knot, with one eye. Half a song is tied up in it. It will only undo itself for the other half, and that is sung at the far end of the eastern clouds.'); }
    c.song = true;
    say(player, 'YOU KNOW THE WHOLE SONG');
    tell(player, 'You hum the first half. The knot slowly opens, loop by loop, and hums you the rest.', 'Now sing all of it to the one with the gold ring, on the clouds to the north.');
  }
}

/** One frame: the Hymnstack sings only while somebody stands by it. */
export function tick(state, ws, out) {
  const c = grow(ws);
  for (const p of Object.values(state.players)) if (p.moth && (p.area !== 'planet' || c.lamp || c.bog)) delete p.moth;
  if (c.hear === undefined) return;
  const k = S.FLIERS.findIndex(f => f[0] === 17), by = out.filter(p => p.layer === 'cloud' && dist(p, S.FLIERS[k][1], S.FLIERS[k][2]) < 300);
  if (!by.length) { delete c.hear; all(state, 'THE SONG STOPS'); return; }
  if (++c.hear < HYMN) return;
  delete c.hear;
  c.half = true;
  tell1(by, 'Seven stones, seven runes. You have it by heart, but it stops in the middle. The rest of it was tied into a knot, long ago, on the clouds in the west.');
  for (const p of by) say(p, 'YOU KNOW HALF OF THE SONG');
}
const tell1 = (list, ...lines) => { for (const p of list) p.talk = { n: (p.talk?.n ?? 0) + 1, lines }; };

/** The notepad's lines about the car. Short: the notepad holds fifteen narrow lines. */
export function rows(ws) {
  const c = grow(ws);
  if (runs(ws)) return [['MEND THE BUBBLE CAR: DONE', true]];
  if (!c.seen && !PARTS.some(k => c[k]) && !c.moth && !c.crawl && !c.worm) return [['LOOK AT THE BUBBLE CAR, NORTH-EAST OF THE ROCKET', false], ['MEND THE BUBBLE CAR', false]];
  const n = c.lit.filter(Boolean).length, row = (part, name, text) => [c[part] === 2 ? `${name}: FITTED` : c[part] ? `${name}: TAKE IT TO THE CAR` : `${name}: ${text}`, c[part] === 2];
  return [
    row('lamp', 'LAMP', c.bog ? (berries(ws) >= 3 ? 'GIVE THE BOGLET YOUR SKYBERRIES' : c.bogmet ? `BRING THE BOGLET SKYBERRIES (${berries(ws)}/3)` : 'A BOGLET CAME TO THE LAST POD') : c.moth || ws.reached[1] ? `LIGHT THE DARK POND PODS (${n}/3)` : 'WET PRINTS LEAD TO THE POND'),
    row('glass', 'WINDOW', c.pane ? (c.crawl ? 'GIVE THE CRAWLER THE NEW PANE' : 'WHO WOULD WEAR A NEW PANE?') : c.tune ? 'RING THE GREAT TREES: LOW, HIGH, MIDDLE' : c.crawl ? 'A NEW PANE FOR THE CRAWLER' : 'DRAGGED EAST TO THE GLASS ISLE'),
    row('wheel', 'WHEEL', c.song ? 'SING TO THE HALOWORM IN THE NORTH' : c.half ? 'THE KNOT ON THE WEST CLOUDS' : c.worm ? 'LEARN A SONG ON THE EAST CLOUDS' : 'SOMETHING IN THE CLOUDS HAS IT'),
  ];
}
