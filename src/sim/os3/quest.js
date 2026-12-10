// The whole of Osseon, in five steps: sift the sand for things, trade them in for glint, buy the Grave Horn, sound it
// at the ring and kill the Soulmaw. Then the sea calms and the next city, Saltmere, is open: tame a ray and ride there.

import * as M from './map.js';
import * as Boss from './boss.js';
import * as Rays from './rays.js';
import { CURRENCY } from './data.js';

export const HORN = 150, PRICE = 15;
export const GOODS = {
  glass: { name: 'SOUL GLASS', col: [190, 160, 255] }, ember: { name: 'SOUL EMBER', col: [255, 140, 60] }, cap: { name: 'SOUL CAP', col: [200, 100, 170] },
};
const KINDS = Object.keys(GOODS);

/** The nearest place to (x, y) you can stand. */
function free(x, y) {
  for (let r = 0; r < 900; r += 30) for (let a = 0; a < 6.28; a += r ? 30 / r : 7) {
    const px = Math.round(x + Math.cos(a) * r), py = Math.round(y + Math.sin(a) * r);
    if ([[0, 0], [24, 0], [-24, 0], [0, 24], [0, -24]].every(([dx, dy]) => !M.blocked(px + dx, py + dy, () => true, false))) return { x: px, y: py };
  }
  return { x: Math.round(x), y: Math.round(y) };
}

let built = null;
/** Where everybody is, and the mounds worth sifting (worked out the first time it is asked for). */
export function places() {
  if (built) return built;
  const glo = M.TOWNS[0], hut = M.OUTPOSTS.find(h => h.name === 'THE DRY HUT');
  const who = (id, name, tone, x, y) => ({ id, name, tone, ...free(x, y) });
  const people = [
    who('ashwright', 'THE ASHWRIGHT', 4, glo.x + 190, glo.y + 130),
    who('ferry', 'FERRY KEEPER ODA', 9, hut.x + 150, hut.y + 40),
  ];
  const nodes = [];
  for (let i = 0; i < 24; i++) {
    const a = i * 0.83, r = 420 + (i * 397) % 1900;
    nodes.push({ id: `s${i}`, ...free(glo.x + Math.cos(a) * r, glo.y + Math.sin(a) * r * 0.8) });
  }
  return (built = { people, nodes });
}

export function ensure(ws) {
  ws.bag ??= {}; ws.picked ??= {}; ws.sifted ??= 0; ws.mount ??= false;
  if (ws.checkedIn) ws.reached = true; // you were in Saltmere before things got simpler
}
const REGROW = 4500;
export const grown = (ws, n) => !(ws.clock - (ws.picked?.[n.id] ?? -REGROW) < REGROW);
/** Is the way to Saltmere open? */
export const seaOpen = ws => !!(ws.slain || ws.reached);

/** What E would do here, if anything. */
export function reach(ws, p) {
  ensure(ws);
  const { people, nodes } = places(), near = (q, r) => Math.hypot(p.x - q.x, p.y - q.y) < r;
  const who = people.find(q => near(q, 75));
  if (who) return { what: 'person', id: who.id, x: who.x, y: who.y };
  const n = nodes.find(q => near(q, 60) && grown(ws, q));
  return n ? { what: 'node', id: n.id, x: n.x, y: n.y } : null;
}

const say = (p, text) => { p.notice = text; p.noticeId++; };
const tell = (p, ...lines) => { p.talk = { n: (p.talk?.n ?? 0) + 1, lines }; };
const held = ws => KINDS.reduce((n, k) => n + (ws.bag?.[k] ?? 0), 0);

function talk(ws, o, p, id) {
  if (id === 'ferry') {
    if (!seaOpen(ws)) return tell(p, 'ODA: Saltmere is out there, but look at that sea boil. It will not calm while the SOULMAW lives.');
    return tell(p, 'ODA: Flat calm. Rays lie about this beach, brown as the dirt. Walk up to one, press E to tame it, E again to ride.');
  }
  const sold = held(ws);
  for (const k of KINDS) ws.bag[k] = 0;
  o.glint += sold * PRICE;
  const got = sold ? [`ASHWRIGHT: I will take all that. +${sold * PRICE} ${CURRENCY}.`] : [];
  if (ws.slain) return tell(p, ...got, 'ASHWRIGHT: You killed it. The sea has gone calm: SALTMERE is open to you, down south.');
  if (ws.horn) return tell(p, ...got, 'ASHWRIGHT: Sound that horn in the ring of bones. And stand back.');
  if (o.glint < HORN) return tell(p, ...got, `ASHWRIGHT: The GRAVE HORN costs ${HORN} ${CURRENCY}. You have ${o.glint}.`, 'Sift the mounds round town and bring me what you find.');
  o.glint -= HORN;
  ws.horn = true;
  return tell(p, ...got, 'ASHWRIGHT: Your GRAVE HORN. Sound it in the ring of bones and the Soulmaw comes up. Kill it.');
}

export function use(state, ws, o, p, t) {
  ensure(ws);
  if (t.what === 'person') return talk(ws, o, p, t.id);
  if (t.what === 'node') {
    ws.picked[t.id] = ws.clock;
    const kind = KINDS[(ws.sifted++ * 2 + 1) % KINDS.length];
    ws.bag[kind] = (ws.bag[kind] ?? 0) + 1;
    return say(p, `YOU SIFT THE SAND... ${GOODS[kind].name}! (YOU ARE CARRYING ${held(ws)})`);
  }
}

export function ring(state, ws, p) {
  if (!ws.horn) return tell(p, 'A ring of old bones, half sunk in the sand. Something huge sleeps under it. It would take a very particular noise to wake it.');
  return Boss.start(state, ws, p);
}

/** Saltmere reached: the planet is done. */
export function arrived(state, ws, p) {
  ws.reached = true;
  if (!state.progress.done.includes('Osseon')) state.progress.done.push('Osseon');
  tell(p, 'SALTMERE. Boardwalks, piers, and blue Lacunari who have never seen a dry-walker.', 'OSSEON IS COMPLETE.');
}

/** The five steps: [text, done, [x, y]]. */
export function steps(ws, o) {
  ensure(ws);
  const { people, nodes } = places(), at = id => { const q = people.find(x => x.id === id); return [q.x, q.y]; };
  const coins = o?.glint ?? ws.glint ?? 0, enough = ws.horn || ws.slain || coins >= HORN, items = held(ws);
  const rich = enough || coins + items * PRICE >= HORN;
  const mound = nodes.find(n => grown(ws, n)) ?? nodes[0];
  const ray = !ws.mount && seaOpen(ws) && Rays.nearest(ws, M.TOWNS[1].x, M.OCEAN.y - M.OCEAN.ry - 200);
  return [
    [`1. SIFT THE MOUNDS FOR ITEMS (${items} HELD)`, rich, [mound.x, mound.y]],
    [`2. TRADE THEM TO THE ASHWRIGHT (${coins}/${HORN} ${CURRENCY})`, !!enough, at('ashwright')],
    ['3. BUY THE GRAVE HORN', !!(ws.horn || ws.slain), at('ashwright')],
    ['4. SOUND IT AT THE BONE RING AND KILL THE SOULMAW', !!ws.slain, M.ARENA_AT],
    [!seaOpen(ws) ? '5. THEN: SALTMERE OPENS' : ws.mount ? '5. RIDE YOUR RAY TO SALTMERE' : '5. TAME A RAY ON THE BEACH (E), RIDE TO SALTMERE', !!ws.reached,
      !seaOpen(ws) ? null : ws.mount ? [M.TOWNS[1].x, M.TOWNS[1].y] : ray ? [ray.x, ray.y] : at('ferry')],
  ];
}
