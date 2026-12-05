// THINGS TO DO IN LANTERNHOLD (web only), the city of the Hushed on Null:
//   lanterns   twelve have gone out; light them all
//   courier    take parcels from the post stall to doors across the city
//   hide       a Hushed child hides; find them
//   fishing    drop a line at the canal, and pull when something bites
//   soup       a bowl for three beads of glass: you walk faster a while
//   bell       ring it
// Glass beads are what the city pays in. No drawing, no input; the state is plain data, in ws.city.

import { geo, TOWN_X, TC, CN, RN, doorOf } from './null.js';
import { JavaRandom, nextRandom } from './rng.js';

export const SOUP_PRICE = 3, SOUP_TICKS = 3000, BELL_TICKS = 220, LAMPS = 12;
const CATCH = ['A GLASS MINNOW', 'A LOST SPOON', 'A PAPER FISH THAT STILL SWIMS', 'ONE RED SHOE', 'A LANTERN EEL', 'SOMEBODY’S FIRST NAME', 'A COIN FROM HALDEN', 'A VERY SMALL MOON'];

const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

export const city = ws => (ws.city ??= { glass: 0, lamps: new Array(LAMPS).fill(false), sung: false, parcel: null, runs: 0, seek: null, found: 0, line: {}, caught: {}, rung: 0 });

const made = new Map();
/** Where everything is, for one way up of the city. */
export function spots(flip) {
  let s = made.get(flip);
  if (s) return s;
  const G = geo(flip), r = new JavaRandom(4242);
  const at = (lx, ly) => [TOWN_X + lx * TC + TC / 2, G.townY + ly * TC + TC / 2];
  const street = (lx, ly) => lx >= 0 && ly >= 0 && lx < CN && ly < RN && G.plan[ly * CN + lx] === 1;
  const canal = (lx, ly) => lx >= 0 && ly >= 0 && lx < CN && ly < RN && G.plan[ly * CN + lx] === 2;
  /** The street nearest a place. */
  const near = (x, y) => {
    const cx = Math.round((x - TOWN_X) / TC - 0.5), cy = Math.round((y - G.townY) / TC - 0.5);
    for (let k = 0; k < 20; k++) {
      for (let dy = -k; dy <= k; dy++) for (let dx = -k; dx <= k; dx++) if (street(cx + dx, cy + dy)) return at(cx + dx, cy + dy);
    }
    return [x, y];
  };
  /** One street in each part of the city, a grid of `across` by `down`. */
  const spread = (across, down) => {
    const out = [];
    for (let j = 0; j < down; j++) {
      for (let i = 0; i < across; i++) {
        const lx = Math.floor((i + 0.2 + r.nextDouble() * 0.6) * CN / across), ly = Math.floor((j + 0.2 + r.nextDouble() * 0.6) * RN / down);
        out.push(near(...at(lx, ly)));
      }
    }
    return out;
  };
  const banks = [];
  for (let ly = 0; ly < RN; ly++) {
    for (let lx = 0; lx < CN; lx++) {
      if (street(lx, ly) && (canal(lx, ly + 1) || canal(lx, ly - 1)) && !banks.some(([x, y]) => dist(x, y, ...at(lx, ly)) < 1100)) banks.push(at(lx, ly));
    }
  }
  const [sx, sy] = G.spire;
  s = {
    lamps: spread(4, 3), hides: spread(5, 3), banks,
    doors: G.buildings.map((b, i) => i).filter(i => dist(...doorOf(G, G.buildings[i]), sx, sy) > 1400),
    soup: near(sx - 430, sy + 40), post: near(sx + 430, sy + 40), child: near(sx + 250, sy + 190), bell: near(sx + 190, sy - 190),
  };
  made.set(flip, s);
  return s;
}

/** The thing of the city in reach, or null. */
export function reach(ws, player) {
  if (player.inside >= 0) return null;
  const s = spots(ws.flip), c = city(ws), G = geo(ws.flip);
  let best = null;
  const add = ([x, y], r, what, up = 40) => {
    const d = dist(player.x, player.y, x, y);
    if (d < r && (!best || d < best.d)) best = { ...what, d, x, y: y - up };
  };
  if (c.parcel !== null) add(doorOf(G, G.buildings[c.parcel]), 50, { city: 'deliver' }, 30);
  if (best) return best; // a parcel in your arms: that door comes first
  if (c.line[player.id]) return { city: 'pull', d: 0, x: player.x, y: player.y - 50 };
  s.lamps.forEach((l, i) => { if (!c.lamps[i]) add(l, 60, { city: 'lamp', i }, 70); });
  s.banks.forEach((b, i) => add(b, 46, { city: 'fish', i }));
  add(s.soup, 60, { city: 'soup' });
  add(s.post, 60, { city: 'post' });
  add(c.seek === null ? s.child : s.hides[c.seek], 60, { city: 'child' });
  add(s.bell, 70, { city: 'bell' }, 90);
  return best;
}

export function use(state, ws, player, hit) {
  const s = spots(ws.flip), c = city(ws);
  if (hit.city === 'lamp') {
    c.lamps[hit.i] = true;
    const lit = c.lamps.filter(Boolean).length;
    say(player, `LANTERN LIT (${lit}/${LAMPS})`);
    if (lit === LAMPS && !c.sung) {
      c.sung = true;
      c.glass += 20;
      tell(player, 'The last lantern catches, and all over Lanternhold the Hushed come out and sing, very softly, to the light.', 'ELDER MARROW will hear of this. (+20 GLASS)');
    }
  } else if (hit.city === 'fish') {
    c.line[player.id] = { x: player.x, y: player.y, t: 0, bite: 90 + Math.floor(nextRandom(state) * 200) };
    say(player, 'LINE IN THE WATER. PRESS E WHEN IT BITES');
  } else if (hit.city === 'pull') {
    const line = c.line[player.id];
    delete c.line[player.id];
    if (line.t < line.bite) return say(player, 'TOO SOON. NOTHING ON IT');
    const k = Math.floor(nextRandom(state) * CATCH.length), fresh = !c.caught[k];
    c.caught[k] = (c.caught[k] ?? 0) + 1;
    c.glass += fresh ? 4 : 1;
    say(player, `YOU CATCH ${CATCH[k]}${fresh ? ' (NEW! +4 GLASS)' : ' (+1 GLASS)'}   ${Object.keys(c.caught).length}/${CATCH.length}`);
  } else if (hit.city === 'soup') {
    if (c.glass < SOUP_PRICE) return tell(player, `SOUP-SELLER: Lantern broth, ${SOUP_PRICE} beads of glass. You have ${c.glass}.`, 'Run a parcel, light a lantern, fish the canal. The city pays.');
    c.glass -= SOUP_PRICE;
    player.souped = SOUP_TICKS;
    say(player, `HOT BROTH! YOU WALK FASTER FOR A MINUTE (${c.glass} GLASS LEFT)`);
  } else if (hit.city === 'post') {
    if (c.parcel !== null) return tell(player, 'POSTKEEPER: You still have one. Follow the arrow to the door and press E.');
    c.parcel = s.doors[Math.floor(nextRandom(state) * s.doors.length)];
    tell(player, 'POSTKEEPER: A parcel for a family across the city. They have not dared to walk this far in a month.', 'Follow the arrow. (+5 GLASS when it is there)');
  } else if (hit.city === 'deliver') {
    c.parcel = null;
    c.runs++;
    c.glass += 5;
    say(player, `PARCEL DELIVERED! +5 GLASS (${c.glass})   ${c.runs} RUN${c.runs === 1 ? '' : 'S'}`);
  } else if (hit.city === 'child') {
    if (c.seek === null) {
      c.seek = Math.floor(nextRandom(state) * s.hides.length);
      tell(player, 'PIPKIN: Count to ten! No peeking! I am very good at this.', 'Pipkin scampers off into the city. Find the little glow.');
    } else {
      c.seek = null;
      c.found++;
      c.glass += 8;
      tell(player, 'PIPKIN: You FOUND me! How? Nobody finds me. Here, I was saving these.', `(+8 GLASS)   Found ${c.found} time${c.found === 1 ? '' : 's'}. Pipkin runs back to the square.`);
    }
  } else if (hit.city === 'bell') {
    c.rung = state.tick + BELL_TICKS;
    say(player, 'THE BELL OF LANTERNHOLD RINGS, AND EVERY WINDOW LOOKS UP');
  }
}

/** Once a tick: the lines in the water. */
export function tick(ws, out) {
  const c = city(ws);
  for (const [id, line] of Object.entries(c.line)) {
    const p = out.find(o => String(o.id) === id);
    if (!p || dist(p.x, p.y, line.x, line.y) > 40) { delete c.line[id]; continue; }
    if (++line.t === line.bite) say(p, 'SOMETHING BITES! PRESS E');
    else if (line.t > line.bite + 45) { delete c.line[id]; say(p, 'IT GOT AWAY'); }
  }
}