// Your old Osseon hunt, moved into the new cities:
//   THE TIDE ORB: coral, pearl and lure bulb for a Tide Pass; check in; buy a rod; fish up the conch; sound it in the sea cave.
//   THE SOUL CRESCENT: sell what you gather; buy a sifter; sift three grave bones; buy the horn; sound it at the ring.
//   Then forge the two into the Eclipse Stone at your rocket.

import * as M from './map.js';
import * as Boss from './boss.js';
import { PARTS } from './roam.js';
import { CURRENCY } from './data.js';

export const ROD = 40, SIEVE = 40, HORN = 50, PRICE = 8, EACH = 2, HOLD = 6;
export const GOODS = {
  coral: { name: 'FEN CORAL', col: [240, 130, 130] }, pearl: { name: 'ACID PEARL', col: [150, 255, 220] }, bulb: { name: 'LURE BULB', col: [255, 220, 110] },
  glass: { name: 'SOUL GLASS', col: [190, 160, 255] }, ember: { name: 'SOUL EMBER', col: [255, 140, 60] }, cap: { name: 'SOUL CAP', col: [200, 100, 170] },
};
const NEEDED = ['coral', 'pearl', 'bulb'];

/** The nearest place to (x, y) you can stand. */
function free(x, y) {
  for (let r = 0; r < 900; r += 30) for (let a = 0; a < 6.28; a += r ? 30 / r : 7) {
    const px = Math.round(x + Math.cos(a) * r), py = Math.round(y + Math.sin(a) * r);
    if ([[0, 0], [24, 0], [-24, 0], [0, 24], [0, -24]].every(([dx, dy]) => !M.blocked(px + dx, py + dy, () => true, false))) return { x: px, y: py };
  }
  return { x: Math.round(x), y: Math.round(y) };
}

let built = null;
/** Where everybody and everything is (worked out the first time it is asked for). */
export function places() {
  if (built) return built;
  const [glo, salt] = M.TOWNS;
  const hut = M.OUTPOSTS.find(h => h.name === 'THE DRY HUT');
  const who = (id, name, tone, x, y) => ({ id, name, tone, ...free(x, y) });
  const people = [
    who('ashwright', 'THE ASHWRIGHT', 4, glo.x + 190, glo.y + 130),
    who('exchange', 'THE EXCHANGE', 11, glo.x - 230, glo.y + 130),
    who('keeper', 'THE PIER KEEPER', 7, salt.x - 160, salt.y + 90),
    who('ray', 'RAY CENTER CLERK', 2, salt.x + 320, salt.y - 180),
    who('ferry', 'FERRY KEEPER ODA', 9, hut.x + 150, hut.y + 40),
  ];
  const fish = free(salt.x + 140, salt.y + 360), cave = free(salt.x + 3600, salt.y + 900);
  const graves = [free(glo.x - 3100, glo.y + 700), free(M.ARENA_AT[0] + 1500, M.ARENA_AT[1] - 700), free(M.ARENA_AT[0] - 1300, M.ARENA_AT[1] + 900)];
  const nodes = [];
  Object.keys(GOODS).forEach((kind, k) => {
    const c = k < 3 ? salt : glo;
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + k * 2.1, r = 750 + ((i * 397 + k * 211) % 1500);
      nodes.push({ id: `${kind}${i}`, kind, ...free(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r * 0.8) });
    }
  });
  return (built = { people, fish, cave, graves, nodes });
}

export function ensure(ws) {
  ws.bag ??= {}; ws.picked ??= {}; ws.dug ??= []; ws.casts ??= 0; ws.mount ??= false; ws.feeds ??= 0;
  if (ws.pass || ws.checkedIn) ws.mount = true; // you have been out there before
}
const REGROW = 9000;
export const grown = (ws, n) => !(ws.clock - (ws.picked?.[n.id] ?? -REGROW) < REGROW);

/** What E would do here, if anything. */
export function reach(ws, p) {
  ensure(ws);
  const { people, fish, cave, graves, nodes } = places(), near = (q, r) => Math.hypot(p.x - q.x, p.y - q.y) < r;
  if (ws.bait && !ws.mount && !ws.buck && near(rayAt(ws), 170)) return { what: 'wildray', ...rayAt(ws) };
  const who = people.find(q => near(q, 75));
  if (who) return { what: 'person', id: who.id, x: who.x, y: who.y };
  if (ws.rod && !ws.conch && near(fish, 110)) return { what: 'fish', x: fish.x, y: fish.y };
  if (!ws.orb && near(cave, 130)) return { what: 'cave', x: cave.x, y: cave.y };
  if (ws.sieve && !ws.horn) { const i = graves.findIndex((q, n) => !ws.dug.includes(n) && near(q, 90)); if (i >= 0) return { what: 'grave', i, x: graves[i].x, y: graves[i].y }; }
  const n = nodes.find(q => near(q, 55) && grown(ws, q));
  if (n) return { what: 'node', id: n.id, kind: n.kind, x: n.x, y: n.y };
  if (ws.orb && ws.crescent && !ws.stored && ws.home && near(ws.home, 100)) return { what: 'forge', x: ws.home.x, y: ws.home.y };
  return null;
}

const say = (p, text) => { p.notice = text; p.noticeId++; };
const tell = (p, ...lines) => { p.talk = { n: (p.talk?.n ?? 0) + 1, lines }; };

function talk(ws, o, p, id) {
  const bag = ws.bag;
  if (id === 'ferry') {
    if (ws.mount) return tell(p, 'ODA: Look at that, it likes you. Saltmere is straight out, past the surf.');
    if (ws.bait) return tell(p, 'ODA: Find the wild ray along the water. Feed it three times. Then get on, and HOLD ON.');
    ws.metOda = true;
    const short = Object.values(PARTS).filter(k => (bag[k.id] ?? 0) < EACH);
    if (short.length) return tell(p, 'ODA: Walk into that sea and it eats your legs. Only a RAY can carry you to Saltmere, and a wild one must be tamed.', `It will only come for bait. Bring me ${EACH} sack skins off watchsacks, ${EACH} lumps of tar off sand heaps and ${EACH} long sinews off danglers.`, `STILL NEEDED: ${short.map(k => `${EACH - (bag[k.id] ?? 0)} ${k.name}`).join(', ')}`);
    for (const k of Object.values(PARTS)) bag[k.id] -= EACH;
    ws.bait = true;
    return tell(p, 'ODA: Wrap, tar, tie. There: RAY BAIT. It stinks beautifully.', 'A wild ray feeds along this beach. Feed it three times, then get on its back and HOLD ON.');
  }
  if (id === 'keeper') {
    if (ws.pass) return tell(p, 'PIER KEEPER: You have your Tide Pass. Show it to the clerk at the Ray Center.');
    const missing = NEEDED.filter(k => !bag[k]);
    if (missing.length) return tell(p, 'PIER KEEPER: A Tide Pass costs one fen coral, one acid pearl and one lure bulb. They wash up all round Saltmere.', `STILL NEEDED: ${missing.map(k => GOODS[k].name).join(', ')}.`);
    for (const k of NEEDED) bag[k]--;
    ws.pass = true;
    return tell(p, 'PIER KEEPER: All three, and still wet. Here is your TIDE PASS. The Ray Center clerk will check you in.');
  }
  if (id === 'ray') {
    if (ws.checkedIn) return tell(p, 'CLERK: You are on the list. Get a rod from the Exchange in Gloamhold, then fish off the pier here.');
    if (!ws.pass) return tell(p, 'CLERK: No pass, no check in. The Pier Keeper hands them out.');
    ws.checkedIn = true;
    return tell(p, 'CLERK: Checked in. Something old swims under this city, and it swallowed a conch.', `Buy a rod at THE EXCHANGE in Gloamhold. ${ROD} ${CURRENCY}.`);
  }
  if (id === 'exchange') {
    if (ws.rod) return tell(p, 'EXCHANGE: That rod will hold. Try the pier in Saltmere.');
    if (!ws.checkedIn) return tell(p, 'EXCHANGE: Rods are for checked in anglers only. See the Ray Center in Saltmere.');
    if (o.glint < ROD) return tell(p, `EXCHANGE: A rod is ${ROD} ${CURRENCY}. You have ${o.glint}.`, 'Sell what you find to the Ashwright, or beat what jumps you out there.');
    o.glint -= ROD;
    ws.rod = true;
    return tell(p, 'EXCHANGE: One fishing rod. The pier in Saltmere has the deep water.');
  }
  // the Ashwright buys everything (but keeps back what the Pier Keeper will want), and sells the sifter and the horn
  let sold = 0;
  for (const k of Object.keys(GOODS)) {
    const keep = !ws.pass && NEEDED.includes(k) ? 1 : 0, n = Math.max(0, (bag[k] ?? 0) - keep);
    sold += n;
    if (n) bag[k] -= n;
  }
  o.glint += sold * PRICE;
  const got = sold ? [`ASHWRIGHT: I will take all that. +${sold * PRICE} ${CURRENCY}.`] : [];
  if (!ws.sieve) {
    if (o.glint < SIEVE) return tell(p, ...got, `ASHWRIGHT: Bring me soul glass, embers, caps. When you have ${SIEVE} ${CURRENCY} I will sell you a SIFTER.`);
    o.glint -= SIEVE;
    ws.sieve = true;
    return tell(p, ...got, 'ASHWRIGHT: A SIFTER. Three old graves out in the sand still hold bone. Sift all three and come back.');
  }
  if (ws.horn) return tell(p, ...got, 'ASHWRIGHT: Sound that horn in the ring of bones. And stand back.');
  if (ws.dug.length < 3) return tell(p, ...got, `ASHWRIGHT: Three grave bones, I said. You have sifted ${ws.dug.length}.`);
  if (o.glint < HORN) return tell(p, ...got, `ASHWRIGHT: The bones are good. The GRAVE HORN costs ${HORN} ${CURRENCY}. You have ${o.glint}.`);
  o.glint -= HORN;
  ws.horn = true;
  return tell(p, ...got, 'ASHWRIGHT: Your GRAVE HORN. Sound it in the ring of bones and the Soulmaw comes up. Kill it and take the crescent.');
}

export function use(state, ws, o, p, t) {
  ensure(ws);
  if (t.what === 'wildray') return feed(ws, p);
  if (t.what === 'person') return talk(ws, o, p, t.id);
  if (t.what === 'node') {
    ws.picked[t.id] = ws.clock;
    ws.bag[t.kind] = (ws.bag[t.kind] ?? 0) + 1;
    return say(p, `${GOODS[t.kind].name} (${ws.bag[t.kind]})`);
  }
  if (t.what === 'fish') {
    if (++ws.casts < 3) return say(p, ['A BOOT FULL OF ACID. CAST AGAIN', 'SOMETHING HUGE LOOKS AT THE HOOK, AND LEAVES. CAST AGAIN'][ws.casts - 1]);
    ws.conch = true;
    return tell(p, 'The line goes tight and nearly takes your arm off. On the end of it: THE CONCH.', 'It hums when you face east. There is a SEA CAVE out there.');
  }
  if (t.what === 'cave') {
    if (!ws.conch) return tell(p, 'A cave mouth, dripping. The water inside does not move at all. Something in there is waiting to be called.');
    ws.orb = true;
    return tell(p, 'You sound the conch. The cave breathes in, and out, and rolls something to your feet.', 'THE TIDE ORB IS YOURS.');
  }
  if (t.what === 'grave') {
    ws.dug.push(t.i);
    return say(p, `A GRAVE BONE (${ws.dug.length} OF 3)`);
  }
  if (t.what === 'forge') {
    ws.stored = true;
    if (!state.progress.done.includes('Osseon')) state.progress.done.push('Osseon');
    return tell(p, 'The orb and the crescent close round each other with a sound like a jaw. THE ECLIPSE STONE.', 'OSSEON IS COMPLETE.');
  }
}

let shore = null;
/** Where the wild ray is feeding now: it moves along the beach each time you feed it. */
export function rayAt(ws) {
  if (!shore) shore = [-300, 900, -1500].map(dx => {
    const x = M.TOWNS[1].x + dx;
    let y = M.OCEAN.y - M.OCEAN.ry - 900;
    while (M.coast(x, y) > -60) y += 8;
    return { x, y };
  });
  return shore[(ws.feeds ?? 0) % shore.length];
}

const WAYS = ['up', 'right', 'down', 'left'];
const another = b => { b.want = WAYS[(WAYS.indexOf(b.want) + 1 + ((b.turn = (b.turn ?? 0) * 7 + 3) % 3)) % 4]; b.t = 110; };

function feed(ws, p) {
  if (ws.feeds < 2) {
    ws.feeds++;
    return say(p, `IT SNATCHES THE BAIT AND DARTS OFF DOWN THE BEACH (${ws.feeds}/3)`);
  }
  ws.buck = { who: p.id, n: 0, want: WAYS[ws.clock % 4], t: 200, held: true, turn: ws.clock % 11 };
  return say(p, 'IT LETS YOU CLIMB ON... AND BUCKS! PRESS THE ARROW IT SHOWS');
}

/** Holding on: press the way it lurches, six times, before it throws you. */
export function buck(ws, out) {
  const b = ws.buck;
  if (!b) return;
  const p = out.find(q => q.id === b.who);
  if (!p) { ws.buck = null; return; }
  const k = p.keys ?? {}, way = k.x < 0 ? 'left' : k.x > 0 ? 'right' : k.y < 0 ? 'up' : k.y > 0 ? 'down' : null;
  if (way && !b.held) {
    if (way === b.want) {
      if (++b.n >= HOLD) {
        ws.buck = null;
        ws.mount = true;
        return tell(p, 'The ray shudders, sighs, and goes flat and calm under your feet.', 'THE RAY IS YOURS. Walk into the sea and ride it.');
      }
    } else b.n = Math.max(0, b.n - 1);
    another(b);
  }
  b.held = !!way;
  if (--b.t <= 0) { ws.buck = null; say(p, 'THROWN OFF! FEED IT AGAIN AND TRY ONCE MORE'); }
}

export function ring(state, ws, p) {
  if (!ws.horn) return tell(p, 'A ring of old bones, half sunk in the sand. Something huge sleeps under it. It would take a very particular noise to wake it.');
  return Boss.start(state, ws, p);
}

/** The next thing to do for each half, and where: [text, done, [x, y]]. */
export function steps(ws, o) {
  ensure(ws);
  const { people, fish, cave, graves, nodes } = places(), at = id => { const q = people.find(x => x.id === id); return [q.x, q.y]; };
  const nodeFor = kinds => { const n = nodes.find(n => kinds.includes(n.kind) && grown(ws, n)) ?? nodes[0]; return [n.x, n.y]; };
  const missing = NEEDED.filter(k => !ws.bag[k]);
  const coins = o?.glint ?? ws.glint ?? 0;
  const tide = ws.orb ? ['TIDE ORB: FOUND', true, null]
    : ws.conch ? ['TIDE ORB 5/5: SOUND THE CONCH IN THE SEA CAVE', false, [cave.x, cave.y]]
      : ws.rod ? ['TIDE ORB 4/5: FISH OFF THE PIER IN SALTMERE', false, [fish.x, fish.y]]
        : ws.checkedIn ? [`TIDE ORB 3/5: BUY A ROD AT THE EXCHANGE (${coins}/${ROD})`, false, at('exchange')]
          : ws.pass ? ['TIDE ORB 2/5: CHECK IN AT THE RAY CENTER', false, at('ray')]
            : missing.length ? [`TIDE ORB 1/5: FIND ${missing.map(k => GOODS[k].name).join(', ')}`, false, nodeFor(missing)]
              : ['TIDE ORB 1/5: TAKE THEM TO THE PIER KEEPER', false, at('keeper')];
  const next = graves.find((_, i) => !ws.dug.includes(i));
  const soul = ws.crescent ? ['SOUL CRESCENT: FOUND', true, null]
    : ws.horn ? ['SOUL CRESCENT 4/4: SOUND THE HORN AT THE RING AND SLAY THE SOULMAW', false, M.ARENA_AT]
      : ws.sieve && ws.dug.length >= 3 ? [`SOUL CRESCENT 3/4: BUY THE GRAVE HORN (${coins}/${HORN})`, false, at('ashwright')]
        : ws.sieve ? [`SOUL CRESCENT 2/4: SIFT THE GRAVES (${ws.dug.length}/3)`, false, [next.x, next.y]]
          : [`SOUL CRESCENT 1/4: SELL FINDS TO THE ASHWRIGHT, BUY A SIFTER (${coins}/${SIEVE})`, false, at('ashwright')];
  const end = ws.stored ? ['OSSEON COMPLETE!', true, null]
    : ws.orb && ws.crescent ? ['ECLIPSE STONE: FORGE IT AT YOUR ROCKET', false, ws.home ? [ws.home.x, ws.home.y] : null]
      : ['ECLIPSE STONE: NEEDS THE ORB AND THE CRESCENT', false, null];
  const have = Object.values(PARTS).map(k => `${k.name} ${Math.min(EACH, ws.bag[k.id] ?? 0)}/${EACH}`);
  const ready = Object.values(PARTS).every(k => (ws.bag[k.id] ?? 0) >= EACH);
  const ray = ws.bait ? (ws.buck ? [`RAY: HOLD ON! ${ws.buck.n}/${HOLD}`, false, null] : [`RAY: FEED THE WILD RAY BY THE WATER (${ws.feeds}/3), THEN RIDE IT`, false, [rayAt(ws).x, rayAt(ws).y]])
    : !ws.metOda ? ['RAY: ASK FERRY KEEPER ODA ON THE BEACH BY SALTMERE', false, at('ferry')]
      : !ready ? [`RAY: HUNT FOR BAIT: ${have.join(', ')}`, false, null]
        : ['RAY: TAKE THE PARTS TO ODA', false, at('ferry')];
  return [ws.mount || ws.orb ? tide : ray, soul, end];
}
