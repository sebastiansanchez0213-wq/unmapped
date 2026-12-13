// THINGS TO DO IN THE SKY CITY (web only): stalls of fun along every street (wishing fountains, claw machines,
// spyglasses, photo booths, spring pads, chime posts) and a balloon in every district's square that carries you to the
// next. The first go at each kind in each district earns a stamp. State: state.mall = { stamps: ['claw0', ...] }, and
// player.hop = { x0, y0, x1, y1, t, n, high, balloon } while in the air. No drawing, no input.

import { ROWS, SQUARES, SHOPS, QUARTERS, STREET, ITEMS_NAME, quarterAt, open, hash } from './auction.js';
import { layout } from './finds.js';
import { nextRandom } from './rng.js';
import { gain, BAG_LIMIT } from './bag.js';

/** [name, what it costs in marks] */
export const KINDS = { fountain: ['WISHING FOUNTAIN', 5], claw: ['CLAW MACHINE', 10], spyglass: ['SPYGLASS', 0], photo: ['PHOTO BOOTH', 0],
  spring: ['SPRING PAD', 0], chime: ['CHIME POST', 0], balloon: ['BALLOON RIDE', 0] };
const ORDER = ['fountain', 'claw', 'spring', 'photo', 'spyglass', 'chime'];
export const STAMPS = 5 * Object.keys(KINDS).length, STAMP_PRIZE = 2, ALL_STAMPS = 200; // (five districts)
export const stampOf = state => (state.mall ??= { stamps: [] }).stamps;

let laid = null;
export function attractions() {
  if (laid) return laid;
  const out = [], count = QUARTERS.map(() => 0);
  const { treasures, crates } = layout();
  const clear = (x, y) => open(x, y) && open(x - 40, y) && open(x + 40, y) && !SHOPS.some(s => Math.hypot(s.at.x - x, s.at.y - y) < 90 || (Math.abs(s.x - x) < s.w * 1.5 + 40 && Math.abs(s.y - y) < 60))
    && !treasures.some(t => Math.hypot(t.x - x, t.y - y) < 90) && !crates.some(c => Math.hypot(c.x - x, c.y - y) < 90);
  ROWS.forEach(([[from, y], [to]], r) => {
    for (let x = from + 420 + Math.floor(hash(r, 301) * 300); x < to - 200; x += 780) {
      const q = quarterAt(x, y), spot = [0, -50, 50, -100, 100].flatMap(dy => [0, 110, -110, 220].map(dx => ({ x: x + dx, y: y + dy }))).find(p => clear(p.x, p.y));
      if (spot) out.push({ i: out.length, q, kind: ORDER[count[q]++ % ORDER.length], ...spot });
    }
  });
  for (const s of SQUARES) { // the balloon, to one side of each square
    const x = s.x + 130, y = Math.round(s.y + s.h / 2 + 60);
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
const FORTUNES = ['A STRANGER WILL SELL YOU SOUP. BUY IT.', 'THE GOLD ONE IS CLOSER THAN IT LOOKS.', 'LOOK IN THE CORNERS.', 'YOU WILL FLY VERY SOON.',
  'THE FIFTH PART OF YOU IS THE WISEST.', 'SOMETHING SPARKLES WHERE FEW SHOP.', 'NOTHING UNDER THE DECK BUT SKY. AND ONE SOCK.'];
const SNAPS = ['FLASH! YOU BLINKED.', 'FLASH! SOMEONE WITH FIVE HEADS PHOTOBOMBED YOU.', 'FLASH! YOU LOOK VERY HEROIC.', 'FLASH! MOSTLY YOUR THUMB.', 'FLASH! ONE FOR THE SHIP\'S WALL.'];
const way = (dx, dy) => [Math.abs(dy) > Math.abs(dx) * 0.4 ? (dy < 0 ? 'NORTH' : 'SOUTH') : '', Math.abs(dx) > Math.abs(dy) * 0.4 ? (dx < 0 ? 'WEST' : 'EAST') : ''].filter(Boolean).join('-');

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
    const got = state.finds?.got ?? [], t = layout().treasures.filter(t => !got.includes(t.id)).sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[0];
    text = t ? `THROUGH THE GLASS: SOMETHING GLINTS ${Math.max(1, Math.round(Math.hypot(t.x - a.x, t.y - a.y) / 960))} SCREENS ${way(t.x - a.x, t.y - a.y)}` : 'THROUGH THE GLASS: CLOUDS. YOU HAVE FOUND IT ALL.';
  } else if (a.kind === 'photo') text = pick(state, SNAPS);
  else if (a.kind === 'chime') text = pick(state, ['DING... DONG... DING.', 'BONG. EVERYBODY LOOKS.', 'TING TING TING. SOMEWHERE, APPLAUSE.']);
  else if (a.kind === 'spring') {
    const east = player.face === 'left' ? -1 : player.face === 'right' ? 1 : hash(a.i, 5) < 0.5 ? -1 : 1;
    let x = a.x;
    for (const d of [900, 700, 500, -900, -700, -500]) if (open(a.x + d * east, a.y)) { x = a.x + d * east; break; }
    player.hop = { x0: player.x, y0: player.y, x1: x, y1: a.y, t: 0, n: 40, high: 150 };
    text = 'BOING!';
  } else {
    const s = SQUARES[a.to], x = s.x + 130, y = Math.round(s.y + s.h / 2 + 130);
    player.hop = { x0: player.x, y0: player.y, x1: x, y1: y, t: 0, n: 240, high: 260, balloon: true, to: a.to };
    text = `UP, UP... NEXT STOP: ${QUARTERS[a.to]}`;
  }
  const stamps = stampOf(state), stamp = a.kind + a.q;
  if (!stamps.includes(stamp)) {
    stamps.push(stamp);
    win(STAMP_PRIZE);
    text += `   NEW STAMP ${stamps.length}/${STAMPS} (+${STAMP_PRIZE})`;
    if (stamps.length === STAMPS) { win(ALL_STAMPS); text += `  EVERY STAMP: +${ALL_STAMPS}!`; }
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
