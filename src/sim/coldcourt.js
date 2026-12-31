// COLDCOURT: a castle of ice far too big for its king, and several hundred very small staff who do everything for him,
// badly: they are about as clever as fish, and a job is a thing they saw somebody else do. The way through: wipe your
// feet and be hired by mistake; carry the soup over the ice; ride a washtub through the frozen canals; get past portraits
// that watch; be weighed up the bell stairs; find the King's own suit, with no king in it; light the stove that has gone
// out, so that everybody comes to where it is warm and nobody works; and face the King, who comes to see why. He is as
// small as the rest of them, and sits on top of his crown, which has grown legs. Map: coldcourtmap.js. Crowds: coldcourtstaff.js. The
// fight: coldcourtking.js. No drawing, no input.

import * as M from './coldcourtmap.js';
import { COVER, WIDTH, YARD, crewAt, load } from './coldcourtstaff.js';
import * as King from './coldcourtking.js';
import * as Homes from './coldcourthomes.js';
import * as Foes from './coldcourtfoes.js';
const { ROOMS, WAYS, FOLK, SPOTS, TOYS, LIFTS, FLOORS, SUITS, PIPES, FLAPS, RINGS, POOLS, SQ } = M;
export const MAT = [7706, 6728, 7894, 6806];
export const NUMBER = 4012;
export const STONE_PARTS = 8;

const say = (p, text) => { p.notice = text; p.noticeId = (p.noticeId ?? 0) + 1; };
const tell = (p, ...lines) => { p.talk = { n: (p.talk?.n ?? 0) + 1, lines }; };
const sayAll = (list, text) => { for (const p of list) say(p, text); };
const tellAll = (list, ...lines) => { for (const p of list) tell(p, ...lines); };
const near = (p, [x, y], d) => Math.hypot(p.x - x, p.y - y) <= d;
const outside = state => Object.values(state.players).filter(p => p.area === 'planet');
const cold = p => (p.cold ??= { x: p.x, y: p.y, vx: 0, vy: 0, mv: 0, trail: [] });
const go = (ws, step) => { if (step > ws.step) ws.show = step; ws.step = Math.max(ws.step, step); };

/** Each task opens with a short look at its place: [where, what it is called, what to do]. It starts at your first step after the news, and E ends it. */
export const SHOWN = 170;
export const SHOW = [
  [[7800, 6700], 'CASTLE GATE', 'ALL THE WARM THINGS GO IN HERE. TALK TO THE GUARD'], [[6330, 5130], 'KITCHEN', 'CARRY THE SOUP TO THE HATCH IN THE YARD'], [[9330, 4560], 'LAUNDRY', 'RIDE A TUB THROUGH ALL THREE CANALS'],
  [[5500, 4262], 'PORTRAITS', 'WALK WEST. STAND STILL WHILE THEY LOOK'], [[4860, 3330], 'BELL STAIRS', 'WHISTLE FOR HELPERS. ONE ON EVERY FOOTPRINT'], [[SUITS[M.KINGS][0], SUITS[M.KINGS][1] + 60], 'ARMOURY', 'KNOCK ON THE KING\'S OWN SUIT'],
  [[9300, 2800], 'STAFF ROOM', 'LEAD THREE SPARKS THROUGH THE PIPES TO THE STOVE'], [[7800, 2330], 'THRONE', 'FACE THE KING'],
];
/** A loud noise: everybody near it runs, and then comes back. */
const loud = (ws, x, y) => { ws.loud = [Math.round(x), Math.round(y), ws.t]; };

export const onIce = (x, y) => y < M.MH && (M.roomAt(x, y) === 'yard') || (M.inMoat(x, y) && !(x > M.BRIDGE[0] && x < M.BRIDGE[2] && y > 6800)) || y < M.MH && M.onBay(x, y) < 1;
/** Warm through and through: soup, a bed, a fire. */
const heal = p => { const c = cold(p); c.hp = 6; c.slow = 0; };
/** In at a door (house `i`), and out of it again: it goes dark, and then you are there. */
const enter = (p, i) => { ride(p, 'warp', [[p.x, p.y], Homes.inHome(i, 480, 556)], 1); p.face = 'up'; };
const leave = (p, i) => { const h = M.HOMES[i]; ride(p, 'warp', [[p.x, p.y], [h.x, h.y + 34]], 1); p.face = 'down'; };

// ---- being taken somewhere: carried off, up a lift, down a slope, pegged on a line
const long = pts => pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
function ride(p, kind, path, v, o = {}) { cold(p).go = { kind, path, t: 0, n: Math.max(1, Math.round(long(path) / v)), ...o }; delete p.drift; }
function carried(ws, p) {
  const g = p.cold.go, u = Math.min(1, ++g.t / g.n); p.frozen = 2;
  if (g.kind === 'warp') { if (g.t === 16) [p.x, p.y] = g.path[1]; if (g.t >= 32) delete p.cold.go; return; }
  let d = long(g.path) * u, i = 1; while (i < g.path.length - 1) { const q = Math.hypot(g.path[i][0] - g.path[i - 1][0], g.path[i][1] - g.path[i - 1][1]); if (d <= q) break; d -= q; i++; }
  const [a, b] = [g.path[i - 1], g.path[i]], q = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = Math.min(1, d / q);
  p.face = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? (b[0] < a[0] ? 'left' : 'right') : b[1] < a[1] ? 'up' : 'down'; if (g.kind === 'line' || g.kind === 'lift') p.face = 'down';
  p.x = a[0] + (b[0] - a[0]) * k; p.y = a[1] + (b[1] - a[1]) * k;
  p.lift = g.kind === 'carry' ? 18 + Math.round(Math.abs(Math.sin(g.t * 0.4)) * 4) : g.kind === 'line' ? Math.round(Math.min(1, g.t / 30, (g.n - g.t) / 30) * 74) : g.kind === 'sled' ? 8 : g.kind === 'string' ? 26 : 0;
  if (g.kind === 'lift') ws.lift[g.k] = g.up ? u : 1 - u;
  if (u < 1) return;
  p.lift = 0; delete p.cold.go;
  if (g.kind === 'sled') say(p, 'THEY ALL SLIDE DOWN AFTER YOU. NONE OF THEM HAS A SLED');
  if (g.kind === 'lift') { if (g.up && g.k === 2 && ws.step === 4) { go(ws, 5); loud(ws, 4640, 1800); say(p, 'THE TOP. EVERY BELL IN THE CASTLE RINGS'); } p.cold.still = -60; }
  if (g.kind === 'string') p.cold.pulled = true;
}

// ---- the soup
/** Slosh: the soup lags behind you. Start, turn or stop too sharply and it goes over the edge. */
function soup(ws, p, out) {
  const c = p.cold, s = c.soup, ax = p.x - c.x - c.vx, ay = p.y - c.y - c.vy;
  s.x = s.x * 0.9 - ax; s.y = s.y * 0.9 - ay;
  const over = Math.hypot(s.x, s.y) - 2.1; let lost = over > 0 ? over * 0.011 : 0;
  s.heat = Math.max(0, s.heat - 1 / 3200); if (s.bump > 0) s.bump--;
  if (M.roomAt(p.x, p.y) === 'yard' && !s.bump) for (const q of YARD) for (const m of crewAt(ws, q)) if (Math.hypot(m.x - p.x, (m.y - p.y) * 1.3) < 24 && m.pose !== 'fall' && m.pose !== 'lost') { s.bump = 45; lost += 0.17; p.zapped = (p.zapped ?? 0) + 1; s.x += 3; s.hit = [Math.round(m.x), Math.round(m.y), ws.t]; say(p, ['HE DID NOT SEE YOU. HE STILL DOES NOT', 'HE WALKS INTO YOU, AND TURNS ROUND', 'OOF. HALF OF IT WENT IN HIS HAT'][ws.t % 3]); break; }
  if (lost > 0) { s.left = Math.max(0, s.left - lost); if (lost > 0.004) s.drop = ws.t; }
  if (s.left <= 0 || s.heat <= 0) { delete c.soup; say(p, s.left <= 0 ? 'THE BOWL IS EMPTY. THERE IS ANOTHER ONE IN THE KITCHEN' : 'STONE COLD. THERE IS A HOT ONE IN THE KITCHEN'); return; }
  if (near(p, SPOTS.hatch, 74)) {
    delete c.soup; go(ws, 2);
    loud(ws, 8560, 4000); tellAll(out, 'The hatch goes up. Something takes the bowl.', 'Yesterday\'s bowl comes out. It is still full. So is the one before.', 'Then a bell rings, and everybody who is wet runs EAST, to the LAUNDRY.');
  }
}

// ---- the washtub: it goes until something stops it
export const TUB = 12;
function tub(ws, p, out) {
  const b = p.cold.tub, [cx, cy] = M.cellMid(b.k, b.i, b.j); p.frozen = 0; p.drift && delete p.drift;
  if (b.x !== cx || b.y !== cy) { // on the way
    const d = Math.hypot(cx - b.x, cy - b.y), k = Math.min(1, TUB / d); b.x += (cx - b.x) * k; b.y += (cy - b.y) * k; if (k >= 1) { b.x = cx; b.y = cy; b.bump = 10; p.landed = (p.landed ?? 0) + 1; }
  } else {
    if (b.bump > 0) b.bump--;
    if (M.cellAt(b.k, b.i, b.j) === 'E') {
      const k = b.k, first = ws.wash <= k; delete p.cold.tub; [p.x, p.y] = M.dock(k, true); ws.wash = Math.max(ws.wash, k + 1);
      if (first && k < 2) say(p, k ? 'TWO DOWN. THE LAST CANAL IS THROUGH THE DOOR' : 'OUT YOU GET! THE NEXT CANAL IS JUST SOUTH');
      if (first && k === 2) { go(ws, 3); tellAll(out, 'They fish you out, and wring you, and look at you for a while.', 'PEG: SOCK.', 'They hang you on the line, with the others. The line goes WEST.'); ride(p, 'line', [[p.x, p.y], [9900, 4560], [8200, 4420], [6640, 4262]], 13); }
      return;
    }
    const kx = p.keys?.x ?? 0, ky = p.keys?.y ?? 0, [dx, dy] = kx ? [kx, 0] : [0, ky];
    if (dx || dy) {
      let [i, j] = [b.i, b.j];
      for (;;) { const c = M.cellAt(b.k, i + dx, j + dy); if (c === null || c === '#') break; i += dx; j += dy; if (c === 'E') break; }
      if (i !== b.i || j !== b.j) { b.i = i; b.j = j; b.n++; p.face = dx < 0 ? 'left' : dx > 0 ? 'right' : dy < 0 ? 'up' : 'down'; } else if (!b.bump) b.bump = 6;
    }
    b.back = p.keys?.e ? (b.back ?? 0) + 1 : 0;
    if (b.back > 30) { [b.i, b.j] = M.find(b.k, 'S'); b.back = -40; say(p, 'THEY PULL ON THE ROPE. BACK AT THE START'); }
  }
  p.x = b.x; p.y = b.y + 12; p.lift = 46;
}

// ---- the portraits
export const PARTS = [[5985, 6440, 6474], [5325, 5955, 5970], [4640, 5295, 5310]]; // [left, right, where you are put back]: between them you are behind a curtain
/** What the portraits of part `k` do now: { look, lid } (lid: 0 shut to 1 wide open). */
export function eyes(ws, k) {
  if (ws.step > 3) return { look: false, lid: 0.35 }; // (they have given up)
  if (k === 2) return { look: true, lid: (ws.t % 210) < 6 ? 0.3 : 1 };
  const [T, a, b] = k ? [330, 56, 86] : [250, 122, 156], u = (ws.t + k * 90) % T;
  return { look: u >= b, lid: u < a ? 0 : u < b ? (u - a) / (b - a) * (u % 8 < 4 ? 0.7 : 1) : 1 };
}
/** Are you behind something that is being carried? */
export const hidden = (ws, p) => COVER.some(c => { const h = load(ws, c); return h && Math.abs(p.x - h.x) < WIDTH[h.thing] / 2 - 4 && p.y > h.y + 2; });
function gallery(ws, p, out) {
  const c = p.cold, k = PARTS.findIndex(q => p.x > q[0] && p.x < q[1]);
  if (p.x < PARTS[2][0]) { go(ws, 4); tellAll(out, 'Behind you, twelve painted kings let out a breath.', 'DUSTER: UP?', 'He is looking at the bell stairs. The stairs have fallen down.'); return; }
  const safe = k < 0 || !eyes(ws, k).look || c.mv < 0.4 || hidden(ws, p);
  c.seen = safe ? Math.max(0, (c.seen ?? 0) - 1) : (c.seen ?? 0) + 1;
  if (c.seen > 9) { c.seen = 0; p.zapped = (p.zapped ?? 0) + 1; say(p, 'SEEN! THEY CARRY YOU BACK, WITH THE REST OF THE DUST'); ride(p, 'carry', [[p.x, p.y], [p.x + 20, 4380], [PARTS[k][2], 4360]], 6.5); }
}

// ---- the bell stairs
export const onPan = (ws, k) => LIFTS[k].groups.reduce((a, g, i) => a + (ws.bell[k][i] === -1 ? g[2] : 0), 0);
export const following = (ws, p) => LIFTS.flatMap((l, k) => l.groups.map((g, i) => (ws.bell[k][i] === p.id ? g[2] : 0))).reduce((a, b) => a + b, 0);
function pan(ws, p, k) {
  const g = ws.bell[k], mine = g.some(v => v === p.id);
  if (!mine) { if (!g.some(v => v === -1)) return say(p, 'WHISTLE BESIDE A FEW OF THEM FIRST (E)'); ws.bell[k] = g.map(v => (v === -1 ? 0 : v)); return say(p, 'THEY FORGET WHY THEY ARE HERE, AND WANDER BACK'); }
  ws.bell[k] = g.map(v => (v === p.id ? -1 : v));
  const n = onPan(ws, k), want = LIFTS[k].need;
  if (n === want) { ws.weighed[k] = true; say(p, 'JUST RIGHT! NOW STAND ON THE PLATFORM'); } else if (n < want) say(p, `${n} STANDING, ${want} FOOTPRINTS. A FEW MORE`);
  else { ws.oops[k] = 1; loud(ws, ...LIFTS[k].pan); say(p, 'TOO MANY! BONNNNG'); }
}

// ---- the spark in the pipes
function spark(ws, out) {
  const s = ws.spark, A = PIPES.at;
  if (ws.imp) { // the smallest one, who likes a thing that turns
    const m = ws.imp, to = A[m.flap], home = [10100, 3260], u = m.t / 120; m.t += m.back ? -1 : 1;
    m.x = home[0] + (to[0] - home[0]) * Math.min(1, u); m.y = home[1] + (to[1] + 26 - home[1]) * Math.min(1, u);
    if (!m.back && out.some(p => near(p, [m.x, m.y], 74))) { m.back = true; sayAll(out, 'THE SMALLEST ONE RUNS AWAY, INTO A WALL'); }
    if (!m.back && m.t >= 120) { m.back = true; ws.flap[m.flap] = (ws.flap[m.flap] + 1) % PIPES.go[m.flap].length; sayAll(out, 'HE TURNED A FLAP. THEN HE LICKED IT'); }
    if (m.back && m.t <= 0) ws.imp = null;
  }
  if (!s) return;
  const a = A[s.from], b = A[s.to], L = Math.hypot(b[0] - a[0], b[1] - a[1]); s.d += 1.9 + ws.lit.filter(Boolean).length * 0.35; s.age++;
  if (s.age === 60 && ws.lit.some(Boolean) && !ws.imp) { ws.imp = { t: 0, back: false, flap: ws.lit.filter(Boolean).length > 1 ? 'f' : 'e', x: 10100, y: 3260 }; sayAll(out, 'THE SMALLEST ONE LIKES THE FLAPS. SHOO HIM OFF'); }
  if (s.d < L) return;
  s.d -= L; s.from = s.to;
  const ways = PIPES.go[s.from];
  if (ways) { s.to = ways[ways.length > 1 ? ws.flap[s.from] : 0]; return; }
  ws.spark = null; const r = RINGS.indexOf(s.from);
  if (r < 0) return sayAll(out, 'FSSSS. INTO THE SNOW. TURN THE FLAPS, THEN LET OUT ANOTHER');
  if (ws.lit[r]) return sayAll(out, 'THAT RING IS LIT ALREADY. TRY ANOTHER WAY');
  ws.lit[r] = true; loud(ws, A[s.from][0], A[s.from][1]); const n = ws.lit.filter(Boolean).length;
  if (n < 3) return sayAll(out, `WHOOMPH! ${n} OF 3 RINGS LIT`);
  go(ws, 7); ws.huddle = 1; ws.imp = null;
  tellAll(out, 'All three rings are lit. It is the only warm place in the castle.', 'One of them comes to look. So the next one comes, and the next.', 'Now all of them are round the stove. Nobody is working. Nobody has noticed.', 'Next door the King rings for his supper. He rings again. He gets up.', 'Something gold comes in at the WEST door, feeling its way along the floor.');
}

// ---- what is in reach of E
function inReach(ws, p) {
  const list = [], c = cold(p), add = ([x, y], reach, what, up = 0) => { const d = Math.hypot(p.x - x, p.y - y); if (d <= reach) list.push({ ...what, d, x, y: y - up }); };
  if (p.king || c.go || c.tub) return list;
  if (c.soup) return list;
  const hm = M.homeAt(p.x, p.y); if (hm >= 0) { for (const [at, reach, what, up] of Homes.spots(ws, hm)) add(at, reach, what, up); return list.sort((a, b) => a.d - b.d); }
  if (p.y > 7300) M.HOMES.forEach((h, i) => add([h.x, h.y + 14], 70, { door: i }, 30));
  for (const [who, at] of Object.entries(FOLK)) add(at, 84, { who });
  if (ws.step === 0 && ws.part >= 1 && ws.part < 3) add(SPOTS.ticket, 80, { ticket: true }, 20);
  if (ws.step === 1) add(SPOTS.bowl, 86, { bowl: true }, 40);
  if (ws.step >= 2) for (let k = 0; k < 3; k++) if (k <= ws.wash) add(M.dock(k, false), 74, { tub: k });
  if (ws.step >= 4) LIFTS.forEach((l, k) => { if (ws.weighed[k] || (k && !ws.weighed[k - 1])) return; add(l.pan, 82, { pan: k }); l.groups.forEach(([x, y], i) => { if (ws.bell[k][i] === 0) add([x, y], 62, { group: i, k }); }); });
  if (ws.step >= 5) SUITS.forEach((s, i) => { if (i === M.KINGS && ws.step >= 6) add([s[0], s[1] + 14], 84, { heel: true }); else if (!ws.knock[i] || i === M.KINGS) add([s[0], s[1] + 14], 80, { suit: i }, 60); });
  if (ws.step >= 6) add([6770, 1512], 40, { back: true });
  if (ws.step === 6) { if (!ws.spark) add(SPOTS.boiler, 80, { boil: true }, 20); for (const f of FLAPS) add([PIPES.at[f][0], PIPES.at[f][1] + 20], 72, { flap: f }); }
  if (ws.step === 7 && ws.huddle > 1) { /* the door does the rest */ }
  if (!ws.got?.stone) add([M.DENS[0][0], M.DENS[0][1] + 16], 96, { stone: true }, 40);
  for (const [toy, at] of Object.entries(TOYS)) add(at, toy === 'bed' ? 130 : toy === 'tusker' ? 130 : 84, { toy }, toy === 'tusker' ? 90 : 0);
  return list.sort((a, b) => a.d - b.d);
}

/** They are about as clever as fish: a word or a noise each. What to do is in the notepad, and in the picture over their heads. */
const TALKS = {
  guard(ws, p) {
    if (ws.won) return tell(p, 'GUARD: TICKET?', 'He has eaten all of them.');
    if (ws.step > 0) return tell(p, 'GUARD: FEET.');
    if (ws.part === 0) { ws.part = ws.wipe >= 1 ? 2 : 1; return tell(p, 'GUARD: FEET.', 'He looks at your boots. Then he looks at the mat.'); }
    if (ws.part === 1) return tell(p, 'GUARD: FEET.', 'He wipes his own, to and fro. He falls over.');
    if (ws.part === 2) return tell(p, 'GUARD: HM.', 'He holds out a hand for a ticket. You have no ticket.');
    if (ws.part === 3) return tell(p, 'GUARD: HM.', 'He is watching the others fall over.');
    go(ws, 1); ws.gate = 0.01; loud(ws, 7800, 6700);
    return tell(p, 'GUARD: SOUP?', 'He eats your ticket. He puts a cook\'s hat on you. It falls off.', 'The gate goes up. You seem to work here now.');
  },
  cook(ws, p) {
    if (ws.step === 1) return tell(p, 'COOK: SOUP.', 'He points at the big bowl. Then he points at every door there is.');
    return tell(p, ws.won ? 'COOK: SOUP!' : 'COOK: SOUP?', ws.won ? 'He has given some to the King, and some to a chair.' : 'He is stirring it with his hat.');
  },
  peg(ws, p) {
    if (ws.step === 2) return tell(p, 'PEG: SOCK.', 'He gets into a tub, slides until he hits something, and gets out.', 'He looks very surprised.');
    return tell(p, 'PEG: SOCK.', ws.won ? 'He is wearing it. So are six others.' : 'It takes nine of them to carry it. Eight are asleep in it.');
  },
  page(ws, p) {
    if (ws.step === 3) return tell(p, 'PAGE: SHH.', 'An eye opens on the wall. He stands as still as a chair.');
    return tell(p, 'PAGE: DUST.', ws.won ? 'Somebody has dusted a moustache onto every king.' : 'He dusts you.');
  },
  ringer(ws, p) {
    if (ws.step === 4) return tell(p, 'RINGER: UP?', 'They stand on any footprint they see. The pan is full of footprints.');
    return tell(p, 'RINGER: BONG.', ...(ws.won ? ['Nobody asked.'] : []));
  },
  painter(ws, p) {
    if (ws.step === 5) return tell(p, 'PAINTER: RED.', 'He eats the red. The picture is good, so it cannot be his.', 'A red plume, five points, a moon. One of the suits looks just like it.');
    return tell(p, ws.won ? 'PAINTER: GREEN.' : 'PAINTER: BLUE.', 'He eats it.');
  },
  mother(ws, p) {
    if (ws.won) return tell(p, 'MOTHER: KING.', 'She has tucked a sock round him. It covers all of him.');
    if (ws.step === 6) return tell(p, 'MOTHER: COLD.', 'The stove has gone out. They sit round it anyway.', 'The boiler still spits sparks, and the pipes go all the way.');
    return tell(p, ws.step >= 7 ? 'MOTHER: WARM.' : 'MOTHER: COLD.', ...(ws.step >= 7 ? ['She does not look round. Nobody does.'] : []));
  },
};
const INSIDE = { socks: 'AN AVALANCHE OF SOCKS. NOT THIS ONE', snow: 'ONLY SNOW. AND ONE CARROT', cards: 'FIVE OF THEM IN A ROW. THEY SALUTE. THE DOOR SHUTS', moth: 'A MOTH. IT LOOKS AT YOU. IT LEAVES', spoons: 'TWO HUNDRED SPOONS', nap: 'SOMEBODY IS ASLEEP IN THERE. YOU SHUT IT AGAIN, QUIETLY' };

const toy = {
  snowman(ws, p) { ws.toys.snowman++; say(p, ['ONE PUTS A BUCKET ON IT. THEY ALL SALUTE IT', 'YOU WAVE. THEY WAVE. THEN THEY WAVE AT THE SNOW', 'ONE OF THEM IS STUCK IN THE MIDDLE OF IT'][ws.toys.snowman % 3]); },
  sled(ws, p) { if (!ws.sled) return say(p, 'A GOOD HILL. THE SLED SHOP IN THE VILLAGE HAS SLEDS'); ride(p, 'sled', M.SLED_RUN, 10.5); say(p, 'HOLD ON'); },
  whale(ws, p) { ws.toys.whale = ws.t; say(p, 'SOMETHING ENORMOUS BREATHES OUT. YOUR VISOR FOGS UP'); },
  fisher(ws, p) { ws.toys.fish = (ws.toys.fish ?? 0) + 1; say(p, ['A BITE! IT IS A BOOT. IT IS HIS OTHER BOOT', 'A BITE! IT IS A SMALLER FISHERMAN', 'A BITE! THE FISH TAKES THE ROD, AND THE HAT', 'NOTHING. HE PUTS IT IN THE BUCKET'][(ws.toys.fish - 1) % 4]); },
  tusker(ws, p) { if (ws.t - (ws.toys.tusk ?? -9999) < 300) return; ws.toys.tusk = ws.t; say(p, 'THE HILL OPENS ONE EYE. IT WAS NOT A HILL'); },
  bed(ws, p) { cold(p).bounce = 100; say(p, ['BOING. NOBODY HAS EVER SLEPT IN IT', 'BOING. THE PRICE TAG IS STILL ON', 'BOING. SO NOW THEY ALL DO IT'][(ws.toys.bed = (ws.toys.bed ?? 0) + 1) % 3]); },
};

export const coldcourt = {
  name: 'Coldcourt', mapW: M.MW, mapH: M.MH + 1000, pad: M.PAD,
  create: () => ({
    step: 0, t: 0, won: false, part: 0, wipe: 0, trip: 0, gate: 0, wash: 0, lift: [0, 0, 0], bell: LIFTS.map(l => l.groups.map(() => 0)), weighed: [false, false, false], oops: [0, 0, 0],
    knock: SUITS.map(() => 0), flap: Object.fromEntries(FLAPS.map(f => [f, 0])), spark: null, imp: null, lit: [false, false, false], huddle: 0, fight: null, party: 0, toys: { snowman: 0 },
  }),
  solid: (ws, x, y, p) => (p?.king ? King.walled(x, y) : M.solid(ws, x, y)),
  free: (ws, p) => !!p.king || !!p.cold?.soup || onIce(p.x, p.y),
  heavy: (ws, p) => (p.king ? 0 : p.cold?.go || p.cold?.tub ? 0 : p.cold?.soup ? (M.roomAt(p.x, p.y) === 'yard' ? 0.055 : 0.11) : onIce(p.x, p.y) ? 0.075 : 0),
  speed: (ws, p) => (p.cold?.go || p.cold?.tub || p.cold?.show > 0 ? 0 : p.king ? 1.12 : p.cold?.soup ? 0.95 : (M.roomAt(p.x, p.y) === 'crawl' ? 1.6 : onIce(p.x, p.y) ? 1.25 : 1) * (p.cold?.slow > 0 ? (ws.warmhands ? 0.8 : 0.5) : 1)),

  arrive(state, ws, p) {
    delete p.king; delete p.cold; p.lift = 0; cold(p); if (!ws.step && !ws.part) ws.show = 0;
    if (ws.won) return tell(p, 'COLDCOURT. The King is asleep. Everybody is being quiet, as loudly as they can.');
    tell(p, 'COLDCOURT. It is so cold that your breath falls down.', 'The King in the castle is always cold. So everything warm goes up to him.', 'Wood, soup, blankets, coal: all of it, up the one street, all day.', 'The village has kept nothing for itself. Its windows are dark.');
  },

  tick(state, ws, out) {
    ws.t = (ws.t ?? 0) + 1;
    if (ws.trip > 0 && ++ws.trip > 520) ws.trip = 0;
    if (ws.gate > 0 && ws.gate < 1) ws.gate = Math.min(1, ws.gate + 0.02);
    if (ws.won && ws.party < 1) ws.party = Math.min(1, ws.party + 0.005);
    ws.oops = ws.oops.map((v, k) => { if (!v) return 0; if (v === 26) ws.bell[k] = ws.bell[k].map(() => 0); return v > 90 ? 0 : v + 1; });
    if (ws.step === 0 && ws.part === 3 && ws.trip > 230) { ws.part = 4; sayAll(out, 'DING. NOBODY ELSE COMES. TALK TO THE GUARD (E)'); }
    if (ws.step === 6) spark(ws, out);
    if (ws.step === 7 && ws.huddle > 0) ws.huddle++;

    for (const p of out) {
      const c = cold(p);
      if (p.king) continue;
      if (c.go) { carried(ws, p); c.x = p.x; c.y = p.y; c.vx = c.vy = c.mv = 0; continue; }
      if (c.show > 0) { if (++c.show > SHOWN + 1) c.show = 0; else if (p.keys?.e && c.show > 40 && c.show < SHOWN - 26) c.show = SHOWN - 26; c.x = p.x; c.y = p.y; c.vx = c.vy = c.mv = 0; delete p.drift; continue; }
      if (!c.tub && ws.show === ws.step && c.saw !== ws.step && SHOW[ws.step] && !ws.fight && !p.hover?.on && (p.keys?.x || p.keys?.y) && !(c.inv > 0) && M.homeAt(p.x, p.y) < 0) { c.saw = ws.step; c.show = 1; c.at = SHOW[ws.step][0]; delete p.drift; continue; }
      if (c.tub) { tub(ws, p, out); c.x = p.x; c.y = p.y; c.vx = c.vy = c.mv = 0; continue; }
      const r = M.roomAt(p.x, p.y), vx = p.x - c.x, vy = p.y - c.y; c.mv = Math.hypot(vx, vy);
      const hm = M.homeAt(p.x, p.y); if (hm >= 0) { const [, b] = Homes.inHome(hm, 0, Homes.FLOOR[3] - 5), [a] = Homes.inHome(hm, 480, 0); if (p.y > b && p.keys?.y > 0 && Math.abs(p.x - a) < 60) { leave(p, hm); continue; } } // (walking out of the door is enough)
      else if (ws.t % 25 === 0 && !p.hover?.on && M.solid(ws, p.x, p.y)) unstick(ws, p);
      if (c.mv > 60) { c.trail = []; c.vx = c.vy = 0; c.x = p.x; c.y = p.y; } // (put somewhere else)
      if (c.soup) soup(ws, p, out);
      if (c.bounce > 0) { c.bounce--; p.lift = c.bounce ? 100 + Math.round(Math.abs(Math.sin(c.bounce * 0.094)) * 90) : 0; } else if (p.lift && !p.power) p.lift = 0;
      if (c.mv > 0.2 && (ws.t % 7 === 0)) { c.trail.unshift([Math.round(p.x), Math.round(p.y)]); if (c.trail.length > 24) c.trail.pop(); }
      if (!p.hover?.on) {
        if (ws.step === 0 && ws.part < 2 && ws.wipe < 1 && M.inside(MAT, p.x, p.y) && c.mv > 0.5) { ws.wipe = Math.min(1, ws.wipe + c.mv / 420); if (ws.wipe >= 1) { if (ws.part === 1) ws.part = 2; say(p, ws.part === 2 ? 'SPOTLESS. NOW TAKE A NUMBER (E AT THE BOX)' : 'SPOTLESS. TALK TO THE GUARD (E)'); } }
        if (r === 'gallery' && ws.step === 3) gallery(ws, p, out);
        if (r === 'bells' && ws.step >= 4) {
          const k = LIFTS.findIndex((l, i) => ws.weighed[i] && M.onLift(i, ws.lift[i], p.x, p.y) && (ws.lift[i] === 0 || ws.lift[i] === 1)); c.still = k < 0 ? 0 : (c.still ?? 0) + 1;
          if (k >= 0 && c.still > 14) { const up = ws.lift[k] === 0; ride(p, 'lift', [[LIFTS[k].x, M.liftY(k, up ? 0 : 1)], [LIFTS[k].x, M.liftY(k, up ? 1 : 0)]], 2.6, { k, up }); if (up) for (const q of out) if (q !== p && M.onLift(k, 0, q.x, q.y)) ride(q, 'lift', [[LIFTS[k].x + 24, M.liftY(k, 0)], [LIFTS[k].x + 24, M.liftY(k, 1)]], 2.6, { k, up }); }
        }
      }
      if (p.dazed > 0) p.dazed--;
      c.vx = p.x - c.x; c.vy = p.y - c.y; if (Math.hypot(c.vx, c.vy) > 60) c.vx = c.vy = 0; c.x = p.x; c.y = p.y;
    }

    if (!ws.fight) Foes.tick(state, ws, out);
    if (ws.step === 7 && !ws.fight) {
      const by = out.find(p => !p.cold?.go && !(p.dazed > 0) && !p.hover?.on && (p.cold?.pulled || ['staffthrone', 'throne'].includes(M.roomAt(p.x, p.y))));
      if (by) { King.begin(ws, out.filter(p => p === by || ['staffthrone', 'throne', 'staff'].includes(M.roomAt(p.x, p.y)))); for (const p of out) if (p.cold) { delete p.cold.pulled; delete p.cold.go; p.lift = 0; } }
      else if (ws.huddle === 900) for (const p of out) if (M.roomAt(p.x, p.y) === 'staff' && !p.cold?.go) { say(p, 'THE GOLD STRING HAS YOU BY THE BOOT'); ride(p, 'string', [[p.x, p.y], [9040, 2380], [8300, 2400], [7800, 2440]], 11); }
    }
    const end = King.tick(ws, out);
    if (end) {
      for (const p of out) if (p.king) { delete p.king; delete p.drift; Object.assign(p, end === 'won' ? { x: 7800, y: 2440, frozen: 40 } : { x: 9140, y: 2380, frozen: 40, dazed: 200 }); const c = cold(p); c.x = p.x; c.y = p.y; c.trail = []; }
      if (end === 'won') {
        ws.won = true; go(ws, 8); ws.huddle = 0;
        tellAll(out, 'The crown lies on its side, and its legs have melted.', 'On the cushion sits the King. He is as small as the rest of them. He sneezes.', 'He lifts one hand, and then the other. Nothing pulls at them.', 'Somebody brings him soup. Most of it is still in the bowl.', 'He eats all of it.');
      } else tellAll(out, 'They carry you out. They carry out a chair and a bucket, too.', 'The crown is still in there, WEST of here, walking up and down.');
    }
  },

  /** Straight to the King (the boss jump), from anywhere in the story: as if the stove had just been lit. end: one step from done. */
  toBoss(state, ws, out, me, end) {
    Object.assign(ws, { step: 7, won: false, party: 0, part: 4, wipe: 1, trip: 0, gate: 1, wash: 3, lift: [1, 1, 1], bell: LIFTS.map(l => l.groups.map(() => 0)), weighed: [true, true, true], oops: [0, 0, 0], spark: null, imp: null, lit: [true, true, true], huddle: 1, loud: null, fight: null });
    ws.knock[M.KINGS] ||= ws.t || 1; if (ws.wild) for (const k in ws.wild.on) delete ws.wild.on[k];
    for (const p of out) { delete p.king; delete p.cold; delete p.drift; Object.assign(p, { lift: 0, dazed: 0, talk: null }); }
    (end ? King.lastStep : King.begin)(ws, out);
    for (const p of out) cold(p);
  },

  walked() {},
  /** What the players' moves can hit here (movehits.js). */
  foes: (state, ws) => (ws.fight ? King.foes(ws) : Foes.list(state, ws)),
  /** Where the M map should put the pin: inside a house you are at its door (the rooms lie in the bottom strip of the map). */
  mapSpot: p => { const h = M.HOMES[M.homeAt(p.x, p.y)]; return h ? [h.x, h.y + 34] : [p.x, p.y]; },
  target: (state, ws, p) => inReach(ws, p)[0] ?? null,

  use(state, ws, p) {
    const t = inReach(ws, p)[0], c = cold(p), out = outside(state);
    if (!t || c.show > 0) return;
    if (t.door !== undefined) return enter(p, t.door);
    if (t.out !== undefined) return leave(p, t.out);
    if (['owner', 'thing', 'bell', 'block'].some(k => t[k] !== undefined)) return Homes.use(ws, p, t, state, heal);
    if (t.who) return TALKS[t.who](ws, p, out);
    if (t.ticket) { if (ws.part === 1) return say(p, 'THE BOX SAYS: WIPE YOUR FEET'); ws.part = 3; ws.trip = 1; return tell(p, `The box coughs up a ticket. It says ${NUMBER}. The box says: NOW 11.`, 'The first one in the queue turns round to look at you, and slips.', 'So the next one does, too.'); }
    if (t.bowl) { c.soup = { left: 1, heat: 1, x: 0, y: 0, bump: 0 }; return say(p, 'HEAVY, HOT AND FULL. GO GENTLY TO THE HATCH, NORTH-EAST'); }
    if (t.tub !== undefined) { const [i, j] = M.find(t.tub, 'S'), [x, y] = M.cellMid(t.tub, i, j); c.tub = { k: t.tub, i, j, x, y, n: 0, bump: 0, back: -20 }; return say(p, 'ARROWS PUSH OFF. IT SLIDES UNTIL IT HITS SOMETHING'); }
    if (t.group !== undefined) { ws.bell[t.k][t.group] = p.id; const n = LIFTS[t.k].groups[t.group][2]; return say(p, `FWEEEE! ${n} OF THEM WALK AFTER YOU`); }
    if (t.pan !== undefined) return pan(ws, p, t.pan);
    if (t.suit !== undefined) {
      if (t.suit !== M.KINGS) { ws.knock[t.suit] = ws.t; return say(p, ws.step === 5 ? INSIDE[SUITS[t.suit][6]] : 'KNOCK KNOCK. NOTHING'); }
      ws.knock[t.suit] = ws.t; go(ws, 6);
      return tell(p, 'Knock, knock. The chest swings open.', 'No king. It is far too big for him. A few of them sit in it, in a row.', 'One points up, and makes himself as tall as he can. The crown got too big, too.', 'A draught comes from a door in the HEEL. It is just your size.');
    }
    if (t.heel) return ride(p, 'warp', [[p.x, p.y], [6830, 1514]], 1);
    if (t.back) return ride(p, 'warp', [[p.x, p.y], [SUITS[M.KINGS][0], SUITS[M.KINGS][1] + 40]], 1);
    if (t.boil) { ws.spark = { from: 'in', to: 'a', d: 0, age: 0 }; return say(p, 'A SPARK! RUN AHEAD OF IT AND TURN THE FLAPS (E)'); }
    if (t.flap) { ws.flap[t.flap] = (ws.flap[t.flap] + 1) % PIPES.go[t.flap].length; return; }
    if (t.stone) { (ws.got ??= {}).stone = true; if (state.aboard) state.aboard.parts = Math.min(99, (state.aboard.parts ?? 0) + STONE_PARTS); return tell(p, 'A HOT STONE, in a nest of moss. The snow has kept away from it for years.', `You put it in your pocket. There is a heap of old iron under it. +${STONE_PARTS} PARTS.`, 'Now nothing cold can cling to you, and you mend faster.'); }
    if (t.toy) return toy[t.toy](ws, p);
  },

  /** The next thing to go to, by way of the doors. */
  next(ws, p) {
    if (ws.won || p.king || p.cold?.go) return null;
    const c = p.cold ?? {}; let room, at;
    if (c.tub) { const [i, j] = M.find(c.tub.k, 'E'), [x, y] = M.cellMid(c.tub.k, i, j); return { x, y }; }
    if (ws.step === 0) { room = 'out'; at = ws.part === 0 || ws.part > 2 ? FOLK.guard : ws.part === 1 ? [7800, 6766] : SPOTS.ticket; } else if (ws.step === 1) [room, at] = c.soup ? ['yard', SPOTS.hatch] : ['kitchen', SPOTS.bowl];
    else if (ws.step === 2) [room, at] = [POOLS[ws.wash]?.room ?? 'wash2', M.dock(Math.min(2, ws.wash), false)]; else if (ws.step === 3) [room, at] = ['gallery', [4600, 4340]];
    else if (ws.step === 4) { const k = Math.min(2, ws.weighed.indexOf(false) < 0 ? 2 : ws.weighed.indexOf(false)); [room, at] = ['bells', ws.weighed[k] ? [LIFTS[k].x, M.liftY(k, ws.lift[k])] : LIFTS[k].pan]; if (M.roomAt(p.x, p.y) === 'bells') { const f = FLOORS.findIndex(q => p.y >= q[0] - 40); if (f < k) at = [LIFTS[f].x, M.liftY(f, ws.lift[f])]; } }
    else if (ws.step === 5) [room, at] = ['arms', FOLK.painter]; else if (ws.step === 6) [room, at] = ['staff', ws.spark ? PIPES.at[ws.spark.to] : SPOTS.boiler]; else [room, at] = ['throne', [8640, 2380]]; // (he comes to you as soon as you are through the door)
    return route(ws, p, room, at);
  },

  objectives(ws) {
    const s = ws.step, row = (text, done) => Object.assign([text, done], { text, done }), lit = ws.lit.filter(Boolean).length, up = ws.weighed.filter(Boolean).length;
    const gate = ['TALK TO THE GUARD', 'WIPE YOUR FEET', 'TAKE A TICKET', 'WAIT YOUR TURN', 'SHOW THE GUARD YOUR TICKET'][ws.part];
    // the one you are at says what to do; the others are only names, so that all eight fit on the page
    const now = [`CASTLE GATE: ${gate}`, 'KITCHEN: CARRY SOUP TO THE HATCH IN THE YARD', `LAUNDRY: RIDE A TUB ALL THE WAY (${ws.wash}/3)`, 'PORTRAITS: STAND STILL WHILE THEY LOOK', `BELL STAIRS: SOMEBODY ON EVERY FOOTPRINT (${up}/3)`, 'ARMOURY: KNOCK ON THE KING\'S OWN SUIT', `STAFF ROOM: LEAD SPARKS TO THE STOVE (${lit}/3)`, 'THRONE: FACE THE KING'];
    return ['CASTLE GATE', 'SOUP FOR THE KING', 'THE LAUNDRY TUB', 'THE PORTRAITS', 'THE BELL STAIRS', 'THE KING\'S OWN SUIT', 'THE COLD STOVE', 'FACE THE KING'].map((name, i) => row(s === i ? now[i] : name, s > i || !!ws.won));
  },
  music: (ws, p) => (ws.fight ? 'coldcourt_king' : p && (M.roomAt(p.x, p.y) || M.homeAt(p.x, p.y) >= 0) && !ws.won ? 'coldcourt_halls' : 'coldcourt'),
};

/** Somebody saved where a house stands now: out of the wall, to the nearest free spot. */
function unstick(ws, p) { for (let r = 16; r < 700; r += 16) for (let k = 0; k < 16; k++) { const x = p.x + Math.cos(k * 0.3927) * r, y = p.y + Math.sin(k * 0.3927) * r; if (!M.solid(ws, x, y)) { p.x = Math.round(x); p.y = Math.round(y); return; } } }

/** Through which door next? (The heel of the King's suit is a door, too.) */
export function route(ws, p, room, at) {
  const hm = M.homeAt(p.x, p.y); if (hm >= 0) { const [x, y] = Homes.inHome(hm, ...Homes.DOORWAY); return { x, y }; }
  let r = M.roomAt(p.x, p.y) ?? 'out'; const w = WAYS.find(q => q[0] === r), doors = WAYS.filter(q => ws.step >= q[4]).map(q => [q[2], q[3], [(q[1][0] + q[1][2]) / 2, (q[1][1] + q[1][3]) / 2]]);
  if (ws.step >= 6) doors.push(['arms', 'crawl', SPOTS.heel], ['crawl', 'arms', [6770, 1512]]);
  if (w) r = [w[2], w[3]].includes(room) ? room : w[2]; // standing in a doorway
  if (r === room) { if (room === 'out' && p.y > 7140) return { x: 7800, y: 7060 }; return { x: at[0], y: at[1] }; }
  const from = { [r]: null }, todo = [r];
  while (todo.length && !(room in from)) { const a = todo.shift(); for (const [x, y, d] of doors) for (const [s, e] of [[x, y], [y, x]]) if (s === a && !(e in from)) { from[e] = [a, d]; todo.push(e); } }
  if (!(room in from)) return { x: at[0], y: at[1] };
  let k = room; while (from[k][0] !== r) k = from[k][0];
  const d = from[k][1]; if (r === 'out' && p.y > 7140) return { x: 7800, y: 7060 };
  return { x: d[0], y: d[1] };
}
