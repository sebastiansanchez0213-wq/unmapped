// THINGS TO DO IN THE SKY CITY (web only): stalls of fun along every street (wishing fountains, claw machines,
// spyglasses, photo booths, spring pads, chime posts) and a balloon in every district's square that carries you to the
// next. State: player.hop = { x0, y0, x1, y1, t, n, high, balloon } while in the air. No drawing, no input.

import { RUNS, SQUARES, SHOPS, QUARTERS, STREET, ITEMS_NAME, quarterAt, open, hash } from './auction.js';
import { nextRandom } from './rng.js';
import { gain, BAG_LIMIT } from './bag.js';

/** [name, what it costs in marks] */
export const KINDS = { fountain: ['WISHING FOUNTAIN', 5], claw: ['CLAW MACHINE', 10], spyglass: ['SPYGLASS', 0], photo: ['PHOTO BOOTH', 0],
  spring: ['SPRING PAD', 0], chime: ['CHIME POST', 0], balloon: ['BALLOON RIDE', 0] };
const ORDER = ['fountain', 'claw', 'spring', 'photo', 'spyglass', 'chime'];

let laid = null;
export function attractions() {
  if (laid) return laid;
  const out = [], count = QUARTERS.map(() => 0);
  const clear = (x, y) => open(x, y) && open(x - 48, y) && open(x + 48, y) && !SHOPS.some(s => Math.hypot(s.at.x - x, s.at.y - y) < 130) && !out.some(a => Math.hypot(a.x - x, a.y - y) < 700);
  RUNS.forEach((run, r) => { // here and there along the alleys, over to one side
    if (r % 4 !== 1) return;
    const [x, y, ux, uy] = run[Math.floor(run.length / 2)], off = run.half - 46;
    const spot = [1, -1].map(s => ({ x: Math.round(x - uy * off * s), y: Math.round(y + ux * off * s) })).find(p => clear(p.x, p.y)), q = quarterAt(x, y);
    if (spot) out.push({ i: out.length, q, kind: ORDER[count[q]++ % ORDER.length], ...spot });
  });
  for (const s of SQUARES) { // the balloon, to one side of each square
    const x = s.x + 140, y = Math.round(s.y + s.h / 2 + 60);
    out.push({ i: out.length, q: s.q, kind: 'balloon', x, y, to: (s.q + 1) % SQUARES.length });
  }
  return (laid = out);
}
export const mallReach = player => {
  if (player.hop) return null;
  const a = attractions().find(a => Math.hypot(player.x - a.x, player.y - a.y) < (a.kind === 'balloon' ? 110 : 62));
  return a ? { x: a.x, y: a.y, mall: a } : null;
};

const say = (p, text) => { p.notice = text; p.noticeId = (p.noticeId ?? 0) + 1; };
const pick = (state, list) => list[Math.floor(nextRandom(state) * list.length)];
const FORTUNES = ['A STRANGER WILL SELL YOU SOUP. BUY IT.', 'SOMETHING HUMS UNDER YOUR FEET.', 'TRY THE HATCHES.', 'YOU WILL FLY VERY SOON.',
  'THE FIFTH PART OF YOU IS THE WISEST.', 'THE CLOUDS REMEMBER YOUR NAME.', 'NOTHING UNDER THE DECK BUT SKY. AND ONE SOCK.'];
const SNAPS = ['FLASH! YOU BLINKED.', 'FLASH! SOMEONE WITH FIVE HEADS PHOTOBOMBED YOU.', 'FLASH! YOU LOOK VERY HEROIC.', 'FLASH! MOSTLY YOUR THUMB.', 'FLASH! ONE FOR THE SHIP\'S WALL.'];

export function mallUse(state, ws, player, { mall: a }) {
  const [name, cost] = KINDS[a.kind];
  if ((player.marks ?? 0) < cost) return say(player, `${name}: ${cost} MARKS A GO. YOU HAVE ${player.marks ?? 0}.`);
  player.marks = (player.marks ?? 0) - cost;
  const win = n => { player.glints = (player.glints ?? 0) + n; };
  let text;
  if (a.kind === 'fountain') {
    if (nextRandom(state) < 0.12) { win(6); text = 'THE COIN COMES BACK WITH FRIENDS: +6 GLINTS'; }
    else text = `YOU WISH. ${pick(state, FORTUNES)}`;
  } else if (a.kind === 'claw') {
    const roll = nextRandom(state);
    if (roll < 0.2 && (state.primer?.bag.length ?? BAG_LIMIT) < BAG_LIMIT) { const id = pick(state, STREET); gain(state, player, id); text = `THE CLAW HOLDS! ${ITEMS_NAME(id)}`; }
    else if (roll < 0.35) { const n = 3 + Math.floor(nextRandom(state) * 6); win(n); text = `THE CLAW HOLDS! A BAG OF ${n} GLINTS`; }
    else text = pick(state, ['SO CLOSE. THE CLAW SHRUGS.', 'IT SLIPPED. OF COURSE IT SLIPPED.', 'NOTHING BUT AIR.']);
  } else if (a.kind === 'spyglass') {
    text = pick(state, ['CLOUDS, ALL THE WAY DOWN.', 'ENGINES GLOWING UNDER THE HULL. SOMEBODY LOOKS AFTER THEM.', 'A CITY THIS BIG, AND IT DOES NOT EVEN SWAY.']);
  } else if (a.kind === 'photo') text = pick(state, SNAPS);
  else if (a.kind === 'chime') text = pick(state, ['DING... DONG... DING.', 'BONG. EVERYBODY LOOKS.', 'TING TING TING. SOMEWHERE, APPLAUSE.']);
  else if (a.kind === 'spring') {
    const east = player.face === 'left' ? -1 : player.face === 'right' ? 1 : hash(a.i, 5) < 0.5 ? -1 : 1;
    let x = a.x;
    let y = a.y;
    for (const d of [900, 700, 500, 350, -900, -700, -500, -350]) if (open(a.x + d * east, a.y)) { x = a.x + d * east; break; }
    player.hop = { x0: player.x, y0: player.y, x1: x, y1: y, t: 0, n: 40, high: 150 };
    text = 'BOING!';
  } else {
    const s = SQUARES[a.to], x = s.x + 140, y = Math.round(s.y + s.h / 2 + 130);
    player.hop = { x0: player.x, y0: player.y, x1: x, y1: y, t: 0, n: 240, high: 260, balloon: true, to: a.to };
    text = `UP, UP... NEXT STOP: ${QUARTERS[a.to]}`;
  }
  say(player, text);
}

/** Everyone in the air moves along their arc. */
export function mallTick(out) {
  for (const p of out) {
    const h = p.hop;
    if (!h) continue;
    const u = Math.min(1, ++h.t / h.n), e = u * u * (3 - 2 * u);
    Object.assign(p, { x: h.x0 + (h.x1 - h.x0) * e, y: h.y0 + (h.y1 - h.y0) * e, lift: Math.round(Math.sin(u * Math.PI) * h.high), frozen: 2 });
    delete p.trail;
    if (u >= 1) { delete p.hop; p.lift = 0; }
  }
}
