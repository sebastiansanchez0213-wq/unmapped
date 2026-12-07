// SLANT (web only): THE HOURGLASS WALL, a desert city-world that lies on its side. The Pourlings (no legs, no arms: a drift of
// living sand around a glass heart, that pours from place to place and pools to rest) live on five dune-terraces stacked along a great wall; each ledge ends in a cliff face, and the houses cling
// to it. The Great Tilt turned their whole world a quarter, and the Turnglass at the bottom stopped. Four gifts (moss, lamplight,
// a child brought home, a riddle answered) make four teeth for it, and when it turns, the world comes upright again.
// The world itself is an ordinary top-down one; the client draws it with the camera turned a quarter (up on the screen is EAST
// here) and turns the keys the same way. No drawing, no input; the state is plain data.

import { hash } from './smallplanet.js';
import { gain } from './bag.js';
import { ITEMS } from './items.js';
import { ask } from './choice.js';

export const MW = 9600, MH = 6500;
export const BAND = 1180, LEDGE = 880, WALL = BAND - LEDGE;
export const Y0 = b => 400 + b * BAND;
export const PAD = { x: 1300, y: 760, down: 830 };
// the ladders through each wall (x centres), and which of the five ledges each town stands on
export const LADDERS = [[2000, 8300], [3800, 9000], [1400, 6200], [4400, 8800]];
export const ladderAt = (b, x) => !!LADDERS[b] && LADDERS[b].some(l => Math.abs(x - l) < 70);
const nearLadder = (b, x) => [...(LADDERS[b] ?? []), ...(LADDERS[b - 1] ?? [])].some(l => Math.abs(x - l) < 230);

ITEMS.slant_moss = ['Glassbloom', 'A glass-clear flower that blooms in the cracks between terraces, and rings faintly when the wind goes by. It smells of rain, which nobody here has seen.'];
ITEMS.slant_tooth = ['Turnglass Bead', 'A bead of black glass, one of four the Pourlings could not blow. It is warm, and it trembles toward the Turnglass.'];
ITEMS.slant_hook = ['Sun-Lantern Charm', 'A little charm of sun-baked glass on a cord. Pourlings say it keeps your shadow upright when the world is not.'];
ITEMS.plumb_charm = ['Plumb Charm', 'A little weight on a thread, from the day the Turnglass moved. Hang it up and the room hangs true.'];

// ---- the town ----

export const TOWNS = [
  { name: 'DRIFTHOLD', b: 0, x0: 2600, x1: 7000, nA: 10, nB: 6 },
  { name: 'GLASSROW', b: 1, x0: 3000, x1: 7800, nA: 11, nB: 7 },
  { name: 'SIFTMERE', b: 2, x0: 700, x1: 5400, nA: 9, nB: 6 },
  { name: 'TRICKLE', b: 3, x0: 5200, x1: 9000, nA: 6, nB: 4 },
  { name: 'HOURHOME', b: 4, x0: 6200, x1: 8800, nA: 4, nB: 2 },
];
export const townOf = (x, y) => TOWNS.find(t => Math.floor((y - 400) / BAND) === t.b && x > t.x0 - 140 && x < t.x1 + 140) ?? null;

/** Every house: `x` its middle, `by` where its feet meet the ground, `hw` half its width, `tall`, `kind` (the five styles). */
export const HOUSES = [];
for (const t of TOWNS) {
  for (const [row, n, by] of [['A', t.nA, Y0(t.b) + 850], ['B', t.nB, Y0(t.b) + 440]]) {
    for (let i = 0; i < n; i++) {
      const x = Math.round(t.x0 + (i + 0.5) * (t.x1 - t.x0) / n + (hash(i, t.b, row === 'A' ? 31 : 32) - 0.5) * 70);
      if (nearLadder(t.b, x)) continue;
      const k = hash(i, t.b * 2 + (row === 'A' ? 0 : 1), 33);
      HOUSES.push({ x, by, hw: 86 + Math.floor(hash(i, t.b, 34) * 3) * 14, tall: 190 + Math.floor(hash(i, t.b, 35) * 4) * 36, kind: Math.floor(k * 5), town: t.b, row });
    }
  }
}

// the three pour-stones: turn each (E) and its sandfall is sent down the wall instead of over the street
export const STONES = [{ x: 2300, y: Y0(0) + 300 }, { x: 6200, y: Y0(1) + 330 }, { x: 4100, y: Y0(2) + 320 }];
export const WHEEL = { x: 5000, y: Y0(4) + 420 };
export const LAMPS = [{ x: 3700, y: Y0(1) + 560 }, { x: 5400, y: Y0(1) + 560 }, { x: 7100, y: Y0(1) + 560 }];
export const MOSS = [[800, 0], [7600, 0], [9000, 0], [1200, 1], [2500, 1], [8600, 1], [7600, 2], [8800, 2]].map(([x, b], i) => ({ i, x, y: Y0(b) + 830 }));
export const HOME = { x: 4200, y: Y0(0) + 560 }; // where Rollo is taken: Hanghold's street
export const ROLLO = { x: 700, y: Y0(4) + 460 };
export const SIGHTS = [
  { x: 8700, y: Y0(0) + 420, name: 'THE UPSIDE CHAPEL', text: 'A chapel that was built before the Tilt, so its bell hangs out sideways from the wall. You lean on the rope. It rings once, a long way down.', does: 'tune' },
  { x: 1500, y: Y0(1) + 380, name: 'THE LONG ROPE', text: 'A single rope runs wall to wall, three hundred spans, taut as a held breath. The Pourlings play it like a harp, with a bow of their own arm.', does: 'tune' },
  { x: 7500, y: Y0(2) + 350, name: 'THE DROPPED HAT', text: 'A hat the size of a house, lying on its brim. Something rattles in the band. Notches fall out of it, a few at a time.', does: 'coins' },
  { x: 3000, y: Y0(3) + 420, name: 'THE WALL WHALE', text: 'Something that swam in the stone before the stone was a wall: ribs, and a long patient jaw. A Pourling child has painted its eye.' },
  { x: 9200, y: Y0(3) + 440, name: 'THE CUP THAT NEVER SPILLS', text: 'A cup on a ledge of the wall, brim-full of tea, perfectly level, since before the Tilt. Nobody dares drink it. You do not either.' },
  { x: 1800, y: Y0(4) + 380, name: 'THE FIRST LADDER', text: 'Carved by hands that did not yet need it: nine rungs cut straight into the rock, and nothing at the top but a very good view.' },
];
// the dune-skippers: long-legged, gentle, and they walk the foot of the wall
export const STRIDERS = [{ x: 1800, y: Y0(1) + 430 }, { x: 6500, y: Y0(2) + 300 }, { x: 3600, y: Y0(3) + 450 }];
export const striderAt = (k, t) => {
  const s = STRIDERS[k], a = t / 170 + k * 2.3;
  return { x: s.x + Math.sin(a) * 120, y: s.y + Math.sin(a * 0.7) * 46, face: Math.cos(a) >= 0 ? 1 : -1 };
};

// the people: [id, name, town, x, role, look]
const FOLK = [
  ['askew', 'ELDER ASKEW', 0, 3300, 'elder', 0], ['fern', 'BLOOM-MAMA FERN', 0, 3950, 'errand', 1], ['tilly', 'TILLY TILT', 0, 4850, 'trade', 2],
  ['slack', 'KNOT-WIFE SLACK', 0, 5650, 'parent', 3], ['glim', 'OLD GLIM', 0, 6350, 'talk', 4], ['yaw', 'YAW THE SWEEPER', 0, 2900, 'talk', 5],
  ['wick', 'LAMPLIGHTER WICK', 1, 3500, 'lamps', 6], ['oblique', 'WARDEN OBLIQUE', 1, 4600, 'talk', 7], ['sway', 'BARD SWAY', 1, 5700, 'talk', 0],
  ['crumb', 'BAKER CRUMB', 1, 6700, 'talk', 1], ['tack', 'TACK THE ROPEWRIGHT', 1, 7400, 'talk', 2],
  ['level', 'THE ASKER LEVEL', 2, 2600, 'riddle', 3], ['weft', 'SPINNER WEFT', 2, 3500, 'talk', 4], ['bracket', 'BRACKET THE MASON', 2, 4300, 'talk', 5],
  ['stay', 'HERDER STAY', 3, 6000, 'talk', 6], ['peg', 'PEG THE LONE', 3, 7700, 'talk', 7],
  ['axle', 'GLASSBLOWER AXLE', 4, 4550, 'wheel', 1], ['plumb', 'SISTER PLUMB', 4, 6800, 'talk', 2],
];
const STREET = t => Y0(t) + 560;
export const NPCS = FOLK.map(([id, name, town, x, role, look]) => ({ id, name, town, x0: x, y0: STREET(town), role, look }));
/** Where somebody is at tick t: they potter about their own patch of street, the same on every screen. */
export const npcAt = (n, t) => {
  const roam = n.role === 'talk' ? 60 : 14, a = t * 0.006 + n.look * 1.7 + n.town;
  return { x: n.x0 + Math.sin(a) * roam, y: n.y0 + Math.sin(a * 0.63) * roam * 0.4, face: Math.cos(a) >= 0 ? 1 : -1 };
};

// ---- the ground ----

const inHouse = (x, y, h) => Math.abs(x - h.x) < h.hw && y > h.by - 44 && y < h.by + 8;
export function solid(ws, x, y, player) {
  if (x < 200 || x > MW - 200 || y < Y0(0) + 40 || y > Y0(4) + LEDGE - 4) return true;
  const b = Math.floor((y - 400) / BAND), off = y - 400 - b * BAND;
  if (off >= LEDGE) return b >= 4 || !ladderAt(b, x); // the cliff face, but for the ladders
  if (Math.hypot(x - WHEEL.x, (y - WHEEL.y) * 1.2) < 130) return true;
  if (!townOf(x, y)) return false;
  return HOUSES.some(h => h.town === b && inHouse(x, y, h) && !(player && inHouse(player.x, player.y, h)));
}

// ---- state ----

const say = (p, t) => { p.notice = t; p.noticeId++; };
const tell = (p, ...lines) => { p.talk = { n: (p.talk?.n ?? 0) + 1, lines }; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const count = l => l.filter(Boolean).length;
const NEED = 5;
const turnedOver = ws => !!ws.turned;

const fresh = () => ({
  ver: 2, t: 0, notches: 0, elder: false, errand: 0, moss: 0, gone: {}, lamp: 0, lamps: [false, false, false], kid: { s: 0, x: ROLLO.x, y: ROLLO.y, who: 0 }, riddle: 0,
  teeth: 0, stones: [false, false, false], turned: false, seen: {}, pets: {}, gifted: {}, said: {}, owned: {},
});

function everything(ws, player) {
  const out = [];
  for (const n of NPCS) out.push({ kind: 'npc', n, r: 66, ...npcAt(n, ws.t) });
  if (ws.lamp === 1) LAMPS.forEach((l, i) => { if (!ws.lamps[i]) out.push({ kind: 'lamp', i, r: 70, ...l }); });
  if (ws.kid.s === 0) out.push({ kind: 'kid', r: 80, ...ROLLO });
  if (ws.errand === 1) MOSS.forEach(m => { if (!ws.gone['m' + m.i]) out.push({ kind: 'moss', i: m.i, r: 70, ...m }); });
  SIGHTS.forEach((s, i) => out.push({ kind: 'sight', i, r: 150, ...s }));
  STRIDERS.forEach((_, k) => out.push({ kind: 'strider', k, r: 56, ...striderAt(k, ws.t) }));
  ws.stones ??= [false, false, false];
  STONES.forEach((s, i) => out.push({ kind: 'stone', i, r: 90, ...s }));
  out.push({ kind: 'wheel', r: 230, ...WHEEL });
  return out;
}
const nearest = (ws, p) => {
  let best = null;
  const list = everything(ws, p).filter(e => dist(p, e) <= e.r);
  for (const e of list) { // somebody to talk to comes before whatever is round their feet
    const d = dist(p, e) - (e.kind === 'npc' ? 40 : 0);
    if (!best || d < best.d) best = { ...e, d };
  }
  return best;
};

// ---- talk ----

const WARES = [{ id: 'hook', name: 'LANTERN HOOK', price: 15, about: 'It holds your shadow upright. You walk a little faster for the confidence.' }];
const CHAT = {
  0: ['The wall is warm in the morning. We lean on it, and it lets us.', 'A body is only a promise the sand keeps. Stand still long enough and I will be a dune.', 'My grandmother says that before the Tilt, you could put a cup on the ground. On the GROUND. Imagine.'],
  1: ['I sweep the street toward the wall every night. It does not fall. I have never understood why.', 'The Bard knows nine songs and they are all about ropes.', 'Visitors always stand so straight. Does it hurt?'],
  2: ['We bake in the wall. The bread learns which way is down and rises that way.', 'Do not look over the edge of a ledge for longer than a song. The wall looks back.', 'The ladders are older than the houses. Nobody remembers who put them there, and nobody asks.'],
  3: ['Keep one hand on the rope and one on a friend. If you have no friend, keep two hands on the rope.', 'The lamps burn sideways here. The flame is a little ashamed of it.', 'I keep my heart at the top of me so I can see where I am about to pour.'],
  4: ['The ledges below Skewmere are quiet. It is only the wall, and the wall is only a listener.', 'When the Glass moves, we all feel it in the teeth. Even the ones we do not have.', 'You came down the ladders one by one, did you? That is how it is done.'],
};

function speak(state, ws, p, n) {
  const said = (ws.said[n.id] = (ws.said[n.id] ?? 0) + 1), who = line => `${n.name}: ${line}`;
  switch (n.role) {
    case 'elder':
      if (!ws.elder) {
        ws.elder = true;
        return tell(p, who('A visitor with a level sky behind you! Come in, come in, hold on to something.'),
          who('Long ago the Great Tilt turned our whole world on its side, and we have been leaning ever since. The Turnglass, at the very bottom of the wall, was built to turn it back. It has stood still for nine hundred years.'),
          who('It needs four teeth, and they are not made, they are GIVEN: a tooth of growth, a tooth of light, a tooth of home, and a tooth of wit. Help my people, and they will give you each one.'),
          who('Begin with Moss-Mama Fern, just along the street. The ladders go down through every wall. Mind your feet: everything that is not nailed to the wall is falling toward it.'));
      }
      if (ws.turned) return tell(p, who('Look! Look at the sky! It is the right way up, and I had nearly made my peace with it.'), who('Stay for supper. The soup will stay in the bowl, I think.'));
      return tell(p, who(`${ws.teeth} of four teeth. ${ws.teeth < 4 ? 'The gifts are in Hanghold, Plumbrow and Skewmere, and one in a lost child, far down.' : 'Take them to Axle at the bottom of the wall.'}`));
    case 'errand':
      if (ws.errand === 0) { ws.errand = 1; return tell(p, who('My bloom bed is bare, dear. Five tufts of glassbloom, from the foot of the walls out where the ledges are quiet.'), who('There are eight out there, so you need not find them all. Give me five and you will have the tooth of growth.')); }
      if (ws.errand === 1 && ws.moss >= NEED) {
        ws.errand = 2; ws.teeth++;
        gain(state, p, 'slant_tooth');
        pay(ws, p, 15, 'ERRAND DONE');
        return tell(p, who('Five tufts! Lovely. It will take root by morning, if I tell it which way is down.'), who('And here is the tooth of growth. It grew in a crack in the wall, out of nothing but light. Take care of it.'));
      }
      if (ws.errand === 1) return tell(p, who(`${ws.moss} of ${NEED} so far. The blooms grow low, where wall meets terrace.`));
      return tell(p, who('The bed is thick and green. A little dizzy, but green.'));
    case 'trade': {
      const left = WARES.filter(w => !ws.owned[w.id]);
      if (!left.length) return tell(p, who('You have bought me out! There is only the stall left, and I am fond of the stall.'));
      return ask(p, `slant_buy_${left[0].id}`, `${n.name}: ${left[0].name}, ${left[0].price} NOTCHES. ${left[0].about} (you have ${ws.notches})`, 'BUY IT', 'NOT NOW');
    }
    case 'parent':
      if (ws.kid.s === 0) return tell(p, who('Little Rollo went down to the very bottom of the wall to see the Glass, and has not come back. I can hear him calling in my sleep. Please, bring Rollo home.'));
      if (ws.kid.s === 1) return tell(p, who('Rollo is with you? Bring them right up to the houses!'));
      return tell(p, who('Rollo has not stopped talking about the Glass since. I have not stopped talking about Rollo.'));
    case 'lamps':
      if (ws.lamp === 0) { ws.lamp = 1; return tell(p, who('Our three street lamps have gone out, and the dark is leaning on us. Light them, and I will give you the tooth of light.')); }
      if (ws.lamp === 1) return tell(p, who('Three lamps on this street. They burn sideways, but they burn.'));
      return tell(p, who('Warm again. You can see all the way to the wall.'));
    case 'riddle':
      if (ws.riddle === 1) return tell(p, who('You answered it. I am still cross and still impressed.'));
      return ask(p, 'slant_riddle', 'THE ASKER LEVEL: What stands on a wall all day and never falls off it?', 'A SHADOW', 'A LADDER');
    case 'wheel':
      if (ws.turned) return tell(p, who('I have waited nine hundred years to be bored. Thank you.'));
      return tell(p, who(`The Turnglass. Four teeth, and it takes the lot. You have ${ws.teeth}.`), who('Put them in at the hub, one after another, and then lean on the glass. We Pourlings do the pouring. Today, you will.'));
    default: {
      const lines = CHAT[n.town], t = lines[(said - 1 + FOLK.findIndex(f => f[0] === n.id)) % lines.length];
      return tell(p, who(t));
    }
  }
}

function pay(ws, p, n, why) {
  ws.notches += n;
  say(p, `${why ? `${why}: ` : ''}+${n} NOTCHES (${ws.notches})`);
}

function useIt(state, ws, p, hit) {
  if (hit.kind === 'npc') return speak(state, ws, p, hit.n);
  if (hit.kind === 'lamp') {
    ws.lamps[hit.i] = true;
    say(p, `WALL-LAMP LIT (${count(ws.lamps)}/3)`);
    if (ws.lamps.every(Boolean)) { ws.lamp = 2; ws.teeth++; gain(state, p, 'slant_tooth'); pay(ws, p, 12, 'ALL LIT'); tell(p, 'LAMPLIGHTER WICK: Oh, look at it all. Take the tooth of light. It is still warm from the flame.'); }
    return;
  }
  if (hit.kind === 'moss') {
    ws.gone['m' + hit.i] = 1; ws.moss++;
    gain(state, p, 'slant_moss');
    return say(p, `GLASSBLOOM (${Math.min(ws.moss, NEED)}/${NEED})`);
  }
  if (hit.kind === 'kid') {
    Object.assign(ws.kid, { s: 1, who: p.id });
    return tell(p, 'ROLLO: I was only looking at the Glass! It has a face, you know! ...Are we going home?', 'Rollo will follow you. Lead the way up the ladders to Hanghold.');
  }
  if (hit.kind === 'sight') {
    const s = SIGHTS[hit.i], first = !ws.seen[hit.i];
    ws.seen[hit.i] = true;
    tell(p, `${s.name}.`, s.text);
    if (first) pay(ws, p, 5, 'A SIGHT');
    if (s.does === 'coins' && !ws.gone['s' + hit.i]) { ws.gone['s' + hit.i] = 1; pay(ws, p, 8, 'SOMETHING FALLS OUT'); }
    if (s.does === 'tune') ws.spin = { until: ws.t + 200, i: hit.i };
    return;
  }
  if (hit.kind === 'stone') {
    ws.stones ??= [false, false, false];
    if (ws.stones[hit.i]) return say(p, 'THE POUR-STONE IS TURNED. THE SANDFALL RUNS DOWN THE WALL.');
    ws.stones[hit.i] = true;
    pay(ws, p, 6, `POUR-STONE TURNED (${count(ws.stones)}/3)`);
    if (ws.stones.every(Boolean)) tell(p, 'THE SANDFALLS: With the third stone turned, every fall of sand slides off the streets and runs down the face of the wall in long glittering sheets. Somewhere below, a Pourling laughs and pours itself a bath.');
    return;
  }
  if (hit.kind === 'strider') {
    const was = ws.pets[hit.k];
    if (was && ws.t - was < 80) return;
    ws.pets[hit.k] = ws.t;
    if (!ws.gifted?.[hit.k]) { (ws.gifted ??= {})[hit.k] = 1; pay(ws, p, 2, 'THE DUNE-SKIPPER LEAVES YOU SOMETHING'); } else say(p, 'THE DUNE-SKIPPER LIKES YOU');
    return;
  }
  if (hit.kind === 'wheel') {
    if (ws.turned) return tell(p, 'THE TURNGLASS: It hangs true. A long way up the wall, a sky is the right way round.');
    if (ws.teeth < 4) return tell(p, `THE TURNGLASS: a great iron wheel, taller than a house, and its hub is a ring of four empty sockets. ${ws.teeth} of the four teeth are yours.`, 'The Pourlings will give you the rest: growth, light, home and wit.');
    ws.turned = true; ws.turnT = ws.t;
    gain(state, p, 'plumb_charm');
    say(p, 'THE TURNGLASS TURNS');
    return tell(p, 'You set the four teeth in the hub, one after another, and lean on the glass with both hands. It does not move. Then it does.',
      'A sound like nine hundred years letting go. The whole world groans, and the sky swings slowly round, and every Pourling in every house falls over, laughing.',
      'The wall is a floor. The ledges are streets. Far up, a bell rings by itself.');
  }
}

function choose(ws, state, p, k) {
  const id = p.choice?.id;
  if (!id?.startsWith('slant_')) return false;
  p.choice = null;
  if (id === 'slant_riddle') {
    if (k !== 0) tell(p, 'THE ASKER LEVEL: No, no. Go and look at the wall, and think again.');
    else { ws.riddle = 1; ws.teeth++; gain(state, p, 'slant_tooth'); pay(ws, p, 10, 'RIGHT'); tell(p, 'THE ASKER LEVEL: A shadow! Yes. Always a shadow. It stands on the wall as if it owned it. Here: the tooth of wit.'); }
    return true;
  }
  const ware = WARES.find(w => id === `slant_buy_${w.id}`);
  if (!ware || k !== 0 || ws.owned[ware.id]) return true;
  if (ws.notches < ware.price) { say(p, `NOT ENOUGH: ${ware.name} IS ${ware.price} NOTCHES`); return true; }
  ws.notches -= ware.price; ws.owned[ware.id] = true;
  gain(state, p, 'slant_hook');
  say(p, `${ware.name} BOUGHT`);
  tell(p, `${ware.name}: ${ware.about}`);
  return true;
}

export const slant = {
  name: 'Slant', mapW: MW, mapH: MH, pad: PAD,
  create: fresh,
  solid,
  speed: ws => (ws.owned?.hook ? 1.3 : 1),
  arrive(state, ws, player) {
    tell(player, 'SLANT, THE HOURGLASS WALL: a desert that lies on its side. The whole world is turned, and so are you, and so are the words. Sand pours down every sandfall toward the wall; the Pourlings, who are made of it, do not mind.',
      'Five terraces, one great wall, a town on every terrace, ladders through the cliff faces. The first town, DRIFTHOLD, is along the terrace to the east.');
  },
  walked() {},
  tick(state, ws, out) {
    ws.t++;
    const k = ws.kid;
    if (k.s !== 1) return;
    const who = out.find(p => p.id === k.who) ?? out[0];
    if (!who) return;
    k.who = who.id;
    const d = dist(who, k);
    if (d > 900) Object.assign(k, { x: who.x - 50, y: who.y }); // they catch up
    else if (d > 60) {
      k.x = Math.round((k.x + (who.x - k.x) / d * Math.min(6, d - 60)) * 10) / 10;
      k.y = Math.round((k.y + (who.y - k.y) / d * Math.min(6, d - 60)) * 10) / 10;
    }
    if (dist(who, HOME) < 320 && dist(k, HOME) < 380) {
      Object.assign(k, { s: 2, x: HOME.x + 150, y: HOME.y + 40 });
      ws.teeth++;
      gain(state, who, 'slant_tooth');
      pay(ws, who, 20, 'ROLLO IS HOME');
      tell(who, 'KNOT-WIFE SLACK: Rollo! You wandering, three-legged thing.', 'KNOT-WIFE SLACK: Thank you. Truly. Take the tooth of home. It was in the family, in a manner of speaking.');
    }
  },
  target: (state, ws, player) => nearest(ws, player),
  use(state, ws, player) {
    const hit = nearest(ws, player);
    if (hit) useIt(state, ws, player, hit);
  },
  command(state, ws, player, c) {
    return c.type === 'choose' ? choose(ws, state, player, c.k) : false;
  },
  objectives(ws) {
    const seen = Object.keys(ws.seen).length, pets = count(STRIDERS.map((_, k) => ws.gifted?.[k]));
    return [
      ['SPEAK TO ELDER ASKEW IN DRIFTHOLD (ALONG THE LEDGE, EAST OF THE SHIP)', ws.elder],
      [`GATHER 5 GLASSBLOOM FOR BLOOM-MAMA FERN (${Math.min(NEED, ws.moss)}/${NEED})`, ws.errand === 2],
      [`LIGHT THE THREE WALL-LAMPS OF GLASSROW, ONE LEDGE DOWN (${count(ws.lamps)}/3)`, ws.lamp === 2],
      ['BRING LITTLE ROLLO HOME FROM THE BOTTOM LEDGE TO DRIFTHOLD', ws.kid.s === 2],
      ['ANSWER THE ASKER\'S RIDDLE IN SIFTMERE', ws.riddle === 1],
      [`TURN THE THREE POUR-STONES TO SEND THE SANDFALLS DOWN THE WALL (${count(ws.stones ?? [])}/3)`, count(ws.stones ?? []) === 3],
      [`TURN THE GREAT TURNGLASS AT THE BOTTOM OF THE WALL (TEETH ${ws.teeth}/4)`, turnedOver(ws)],
      [`EXTRA: SEE THE SIX SIGHTS OF THE LEDGES (${seen}/6)`, seen >= 6, true],
      [`EXTRA: PET THE THREE DUNE-SKIPPERS (${pets}/3)`, pets >= 3, true],
      [`EXTRA: BUY THE LANTERN HOOK FROM TILLY TILT (${ws.notches} NOTCHES)`, !!ws.owned.hook, true],
    ];
  },
  music: (ws, p) => (p.y > Y0(3) ? 'slant_sump' : 'slant_face'),
};
