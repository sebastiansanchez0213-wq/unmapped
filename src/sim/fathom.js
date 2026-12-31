// FATHOM: a world with no air in it, and Lull, the town of the Murrin, who live in the dark and make light. Buds from the
// kelp, bottles, lamps, one road, one great lighthouse. Its light is failing, because everybody is leaving: a warm light far
// in the east says HOME, and they swim to it. Glim is too small to have another home than this one; she takes you round.
// The way through: hang in Ollo's light until he wakes; set three big shells so that the currents carry you to the net
// loft; learn the picking song; pick glow with Glim in the dark kelp; burst up on the hot chimneys to fetch fire for the
// glass; light the three dark lamps in the Hall, and with them the great one; cross the plain from shade to shade; and shut
// the mouth of the thing the other light belongs to. With every step the lamps of one more quarter burn again.
// The map: fathomlay.js. The water: fathomwater.js. Insides: fathomrooms.js. The fight: fathomboss.js. No drawing, no input.

import * as L from './fathomlay.js';
import * as R from './fathomrooms.js';
import * as Boss from './fathomboss.js';
import * as W from './fathomwater.js';
import * as Foes from './fathomfoes.js';
import { say as gossip } from './fathomtalk.js';

export { L as Lay, R as Rooms, W as Water, Boss, Foes };
const { FEET, LIGHT } = L;
export const MW = L.MW, MH = L.MH, PAD = L.PAD;
export const WAKE = 90, HARD = 45, SWEEP_T = 460, WIDE = 0.105, SWING = 0.6; // the light on the plain: ticks there and back, half its width, how far it turns
export const CHOIR = { x: 6900, y: 6270 }, BELLS = [0, 1, 2, 3, 4].map(i => ({ x: 6716 + i * 92, y: 6420 + Math.round(Math.abs(i - 2) * -9) })); // y: their ground line
export const TUNES = [[0, 2, 4], [3, 1, 2, 0], [4, 2, 3, 1, 0]], NOTE = 38;
export const WEFT = L.person('weft', 7760, 3580, { who: 'weft' }), MOSS = L.person('moss', 8010, 1330, { who: 'moss' }), WARDEN = L.person('warden', 9190, 5530, { who: 'warden' }), COPYIST = L.person('copyist', 930, 6590, { who: 'copyist' });
const TOTAL = L.lengths(L.TRAIL).at(-1), MARKS = L.lengths(L.TRAIL); export const TRAIL_END = TOTAL;
/** The line that never stops: everyone in it is on the way to the light. */
export const LINE = [[260, 5790], [900, 5760], ...L.STREETS[0].p, [10400, 5600], [11600, 5610], [13200, 5600], [LIGHT.x - 10, 5612]], LINE_L = L.lengths(LINE).at(-1);
// near the ship they pass behind Ollo, so that he stands out
export const walkers = ws => { const out = []; for (let i = 0; i * 920 < LINE_L; i++) { const d = (i * 920 + (i * 97) % 120 + ws.t * 0.8) % LINE_L, [x, y] = L.along(LINE, d); const far = Math.max(0, Math.min(1, (2400 - x) / 300)), row = y + ((i * 53) % 5 - 2) * 9; out.push({ i, d, x, y: row + (Math.min(row, 5634 + (i % 3) * 5) - row) * far }); } return out; };

const say = (p, text) => { p.notice = text; p.noticeId = (p.noticeId ?? 0) + 1; };
const tell = (p, ...lines) => { p.talk = { n: (p.talk?.n ?? 0) + 1, lines }; };
const outside = state => Object.values(state.players).filter(p => p.area === 'planet');
const dist = (p, x, y) => Math.hypot(p.x - x, p.y - y);
const me = p => (p.fa ??= {});
const reach = (ws, step) => { ws.step = Math.max(ws.step, step); };
/** Whether the lamps of a quarter burn (0 homes, 1 picking, 2 the square, 3 bottles, 4 lamps). */
export const glows = (ws, q) => !!ws.won || ws.step >= [1, 4, 3, 5, 6][q];
/** Who is out in the streets: some only once their lamps burn. */
export const about = (ws, q) => (!q.late || glows(ws, q.q)) && !Foes.shut(ws); // (and nobody at all while the lamp-eater is about)
/** A short look at a place before the words: [x, y], one or two lines, and what is said afterwards. */
const look = (ws, at, words, then) => { ws.show = { k: 'look', t: 0, at, words, then }; };
// the way to where you are wanted, which lights up before you and which Glim swims
const road = (i, ...more) => [...L.STREAMS[i].p, ...more], WAYS = {
  1: road(0, [6420, 4290]), 2: [[8080, 4220], [7900, 4700], [7480, 5150], [7330, 5700], [7050, 6150], [6910, 6330]], 3: road(1, [5560, 3120]), 4: road(2, [5400, 8560]), 5: road(3, [6420, 5330]), 6: [[6420, 5330], ...L.STREAMS[4].p, [9250, 5600]],
}, GUL = [L.GULLY[0], L.GULLY[1] - 100, L.GULLY[2], L.GULLY[3] + 60];
export function leads(ws, p) { if (Foes.shut(ws) && !L.inBoil(p.x, p.y + FEET) && L.onLedge(p.x, p.y + FEET) < 0) return p.y > Foes.EATER[1] + 330 ? [[7660, 8420], [7600, 7860]] : null; const s = ws.step, y = p.y + FEET; if (ws.won || !WAYS[s] || p.x > GUL[0] && p.x < GUL[2] && y > GUL[1] && y < GUL[3] || s >= 6 && p.x > 9330 || L.inBoil(p.x, y) || L.onLedge(p.x, y) >= 0) return null; return s === 4 && p.x < 7900 && y > 3400 && y < 7600 ? WAYS4 : WAYS[s]; }
const WAYS4 = [[4900, 5640], [5300, 6380], [5420, 7000], [5380, 7700], [5400, 8560]]; // (from the town: down Fire Lane)
const all = (state, ...lines) => { for (const p of outside(state)) tell(p, ...lines); };
const once = (ws, k) => { ws.seen ??= {}; if (ws.seen[k]) return false; ws.seen[k] = true; return true; };
const quiet = p => !p.hop && !me(p).warp && !me(p).lure;

// ---- the light over the plain
export const ray = ws => Math.PI + Math.sin(ws.t / SWEEP_T * Math.PI * 2) * SWING;
const reachOf = i => { const [k, x, y] = L.SHELTERS[i], a = Math.atan2(y - 14 - LIGHT.y, x - LIGHT.x); return { x, y: y - 14, a, far: { skull: 430, boulder: 370, tooth: 250 }[k], mark: { skull: 246, boulder: 184, tooth: 108 }[k], hw: k === 'tooth' ? 54 : 92 }; }; // (mark: where there is room to stand)
export const SHADES = L.SHELTERS.map((_, i) => reachOf(i));
/** Which shade a pair of feet stands in, or -1. */
export const shadeAt = (x, fy) => SHADES.findIndex(s => { const dx = x - s.x, dy = fy - s.y, u = dx * Math.cos(s.a) + dy * Math.sin(s.a), v = Math.abs(-dx * Math.sin(s.a) + dy * Math.cos(s.a)); return u > -6 && u < s.far && v < s.hw * (1 - u / s.far * 0.35); });
export const inRay = (ws, x, fy) => { const d = Math.atan2(fy - LIGHT.y, x - LIGHT.x); let k = Math.abs(d - ray(ws)); if (k > Math.PI) k = 2 * Math.PI - k; return k < WIDE; };
export const lightOn = ws => !ws.won && ws.step === 6;

// ---- being carried: through doors, and by the tubes of the Race
function warp(p, x, y, face = 'down') { me(p).warp = { t: 0, x, y, face }; p.hop = { kind: 'warp' }; }
function carry(state, ws, p) {
  const h = p.hop, f = me(p); if (h.kind !== 'warp') return; p.moving = false;
  if (h.kind === 'warp') { const w = f.warp; if (!w) { delete p.hop; return; } if (++w.t === 14) { delete p.drift; p.lift = 0; f.high = 0; f.back = null; p.x = w.x; p.y = w.y; p.face = w.face; f.dark = 0; f.lure = 0; f.tug = 0; } if (w.t >= 28) { delete f.warp; delete p.hop; } return; }
}
/** Out at the end of a tube. */
function landed(state, ws, p, i) {
  if (i === 2 && ws.step === 1) { reach(ws, 2); look(ws, [CHOIR.x, CHOIR.y - 40], ['THE SONG COURT, SOUTH OF LIGHT ROAD.', 'THEY KNOW THE SONG THAT OPENS THE BUDS.'], ['WEFT: Oh! Somebody came UP. Mostly they go east.', 'WEFT: I count them out. Four hundred and six. So nobody picks, nobody blows glass, and our lamps go out.', 'WEFT: Glow buds only open for the PICKING SONG. Learn it in the SONG COURT. Then we have light to work with.']); }
  else if (i === 3) say(p, 'THAT SHELL IS OPEN, AND LETS THE WATER OUT SIDEWAYS');
  else if (i === 1 && ws.step === 1 && ws.gates[1]) say(p, 'A BIG SHELL. IT IS WIDE OPEN');
}

// ---- the choir of the song court
const ring = ws => { const c = ws.choir; return c && TUNES[c.round]; };
function strike(state, ws, p, i) {
  ws.rung = [i, ws.t, (ws.rung?.[2] ?? 0) + 1]; const c = ws.choir; if (!c || c.st !== 'you') return; const tune = ring(ws);
  if (tune[c.i] !== i) { c.st = 'show'; c.i = 0; c.t = -50; c.wrong = (c.wrong ?? 0) + 1; say(p, 'FIVE SINGERS WINCE. THEY SING IT AGAIN'); return; }
  c.i++; c.t = 0; if (c.i < tune.length) return;
  if (c.round < 2) { c.round++; c.st = 'show'; c.i = 0; c.t = -40; say(p, ['AGAIN, SAYS THE CHOIR. LONGER', 'ONCE MORE. ALL OF IT'][c.round - 1]); return; }
  ws.choir = null; reach(ws, 3); ws.call = ws.t; look(ws, [5560, 3180], ['THE KELP FOREST, NORTH OF PICKERS\' WAY.', 'GLIM WAITS THERE WITH THE ONE OPEN BUD.'], ['THE CHOIR: That is it! That is the picking song.', 'THE CHOIR: The square has lamps again. People heard you, and came out to look.', 'THE CHOIR: Go picking with GLIM in the KELP FOREST. Slowly! Buds shut when they are startled.']);
}

// ---- picking in the kelp with Glim: she carries the light, and the buds shut when you rush
function glimTick(state, ws, out) {
  const s = ws.glim; if (ws.step !== 3 || !s) return; const list = out.filter(p => p.x < 16000); if (!list.length) return; const [x, y] = L.along(L.TRAIL, s.d); s.x = x; s.y = y;
  const p = list.reduce((a, b) => (dist(a, x, y) < dist(b, x, y) ? a : b)), r = dist(p, x, y), rush = p.moving && p.keys?.shift && !p.winded; if (s.shy > 0) s.shy--;
  if (!s.go) { if (r < 150) { s.go = true; s.kind = 80; say(p, 'GLIM SINGS. SWIM WITH HER, SLOWLY'); } return; }
  if (r < 210) {
    if (s.kind > 0) s.kind--; else if (rush && !s.shy && s.d < TOTAL - 200) { s.shy = 110; s.dart = 34; say(p, 'TOO FAST! THE BUDS SHUT'); }
    s.still = p.moving ? 0 : (s.still ?? 0) + 1; if (s.still === 100) say(p, 'GLIM: ARE YOU STUCK? COME ON');
    const want = s.shy ? 0.12 : s.still > 60 ? Math.max(0.2, 1 - (s.still - 60) / 130) : 1; s.glow += Math.sign(want - s.glow) * Math.min(0.04, Math.abs(want - s.glow));
  }
  if (s.dart > 0) { s.dart--; s.d += 6; } else if (r < 210 && !s.shy) s.d += r > 130 ? 1.3 : p.moving ? 3.1 : 1.2; // (it goes ahead a little by itself, to show you)
  s.d = Math.min(TOTAL, s.d); const m = MARKS.filter(q => q <= s.d).at(-1); s.mark = Math.max(s.mark ?? 0, m);
  if (s.d >= TOTAL && r < 230) { reach(ws, 4); s.glow = 1; look(ws, [L.FIRE.x - 60, L.FIRE.y - 60], ['THE CHIMNEYS, SOUTH OF THE TOWN.', 'THE ONLY FIRE THERE IS.'], ['MOSS: Glow! A whole basket! Look at the current: buds are going down to town again.', 'MOSS: I kept the first lighthouse, this one, till it fell. The one in the square is its child.', 'MOSS: That light in the east is no lighthouse. Lamps do not have stalks.', 'MOSS: Bottles need glass, and glass needs FIRE. Take the OLD CURRENT behind me to the CHIMNEYS.']); }
}
const lit = (ws, p) => { const s = ws.glim; return ws.step === 3 && s?.x && dist(p, s.x, s.y) < 60 + 170 * Math.max(0.25, s.glow); };
export const dimAt = (ws, p) => ws.step < 4 && L.inForest(p.x, p.y + 60) && !L.inGlade(p.x, p.y, 1.1);
function lost(ws, p, out) { // out of the light in the kelp
  const f = me(p); if (!dimAt(ws, p) || lit(ws, p) || !quiet(p)) { f.dark = Math.max(0, (f.dark ?? 0) - 4); return; } f.dark = (f.dark ?? 0) + 1; if (f.dark === 70) say(p, ws.step === 3 ? 'TOO DARK. FIND GLIM' : 'TOO DARK TO GO IN ALONE'); if (f.dark < 210) return;
  const s = ws.glim; if (ws.step === 3 && s?.go && out.some(q => q !== p && dist(q, s.x, s.y) < 230)) { warp(p, s.x, s.y + 44); return say(p, 'THE KELP TURNS YOU ROUND. THERE THEY ARE'); } // (a friend is with it: it does not leave them)
  const m = ws.step === 3 ? s.mark ?? 0 : 0, [x, y] = m ? L.along(L.TRAIL, m) : [5600, 3180]; if (ws.step === 3) { s.d = m; s.shy = 0; s.dart = 0; s.still = 0; if (!m) s.go = false; } warp(p, x, y); say(p, m ? 'THE KELP TURNS YOU ROUND. GLIM CAME BACK FOR YOU' : 'THE KELP TURNS YOU ROUND AND PUTS YOU OUT');
}

// ---- the plain
function plain(state, ws, p) {
  const f = me(p), fy = p.y + FEET; if (!L.inPlain(p.x, fy) && !f.lure) { f.shade = null; return; } const i = shadeAt(p.x, fy); if (i >= 0) f.shade = i;
  if (f.free > 0) f.free--; const deep = [11700, 12800, 13500].filter(x => p.x > x).length; if (deep > (ws.heaves ?? 0)) { ws.heaves = deep; ws.heave = [ws.t, Math.round(p.x), Math.round(p.y)]; say(p, ['SOMETHING UNDER THE SAND MOVES OVER', 'IT IS NOT ONE THING. IT IS A ROW OF THINGS', 'THE ROW IS CURVED'][deep - 1]); }
  if (!f.lure) { if (i < 0 && !f.free && inRay(ws, p.x, fy)) { f.lure = 1; f.tug = 0; say(p, 'YOUR SUIT SWIMS TO THE LIGHT. HOLD AWAY FROM IT!'); } else return; }
  f.lure++; p.frozen = 2; p.face = 'right'; p.moving = true; const d = Math.hypot(LIGHT.x - p.x, LIGHT.y - fy) || 1, dx = (LIGHT.x - p.x) / d * 1.9, dy = (LIGHT.y - fy) / d * 1.9; if (!fathom.solid(ws, p.x + dx, p.y, p)) p.x += dx; else if (!fathom.solid(ws, p.x, p.y + 1.9, p)) p.y += 1.9; if (!fathom.solid(ws, p.x, p.y + dy, p)) p.y += dy;
  f.tug = p.keys?.x < 0 ? (f.tug ?? 0) + 1 : Math.max(0, (f.tug ?? 0) - 0.5);
  if (i >= 0 && f.lure > 12) { f.lure = 0; f.free = 40; p.frozen = 0; say(p, 'THE SHADE BREAKS IT. YOUR LEGS ARE YOURS'); } else if (f.tug >= HARD) { f.lure = 0; f.free = 70; p.frozen = 0; say(p, 'YOU TEAR YOUR EYES OFF IT'); }
  else if (f.lure >= 210) { const s = SHADES[f.shade ?? -1]; f.lure = 0; warp(p, s ? s.x + Math.cos(s.a) * s.mark : 10470, (s ? s.y + Math.sin(s.a) * s.mark : 5600) - FEET, 'right'); say(p, 'THE SAND SWALLOWS YOU, AND SPITS YOU OUT WHERE YOU WERE'); }
}

// ---- the mouth
export const OPEN = 330, OPEN2 = 120;
function enter(ws, list) { ws.fight = Boss.begin(list, ws.tried > 0); ws.tried = (ws.tried ?? 0) + 1; list.forEach((p, i) => { Object.assign(me(p), { mouth: true, lure: 0 }); delete p.hop; delete me(p).warp; delete p.drift; Object.assign(p, { x: Boss.ARENA.x + 30 * i, y: Boss.ARENA.y + 90, face: 'up', frozen: 20, lift: 0 }); }); }
function leaveMouth(p, x, y) { const f = me(p); f.mouth = false; delete p.drift; Object.assign(p, { x, y, face: 'left', frozen: 20, lift: 0 }); }
function fightTick(state, ws, out) {
  const f = ws.fight, inside = out.filter(p => p.fa?.mouth); if (!inside.length) { ws.fight = null; return; }
  if (f.st === 'open' && f.t === 1 && !f.again) for (const p of inside) say(p, 'IT BITES THE BRIGHTEST LIGHT'); const end = Boss.tick(ws, f, inside);
  for (const p of inside) if (f.hp[p.id] <= 0 && inside.length > 1) { leaveMouth(p, LIGHT.x - 760, 5640); say(p, 'IT SPITS YOU OUT. THE OTHERS ARE STILL IN THERE'); }
  if (end === 'lost') { ws.fight = null; for (const p of inside) { leaveMouth(p, LIGHT.x - 760, 5640); say(p, 'IT SPITS YOU OUT. YOU ARE NOT A FISH'); } }
  if (end === 'won') { ws.fight = null; ws.won = true; reach(ws, 8); ws.after = 0; ws.show = { k: 'home', t: 0 }; inside.forEach((p, i) => leaveMouth(p, LIGHT.x - 420 - i * 40, 5984)); }
}

const SHOWS = { light: 330, open: OPEN, home: 420, look: 170 };
function showTick(state, ws, out) {
  const s = ws.show; if (!s) return; s.t++; const n = s.k === 'open' && s.quick ? OPEN2 : SHOWS[s.k]; for (const p of out) if (s.k !== 'open' || p.fa?.pulled) p.frozen = 2;
  if (s.t < n) return; ws.show = null;
  if (s.k === 'look' && s.then) all(state, ...s.then);
  if (s.k === 'light') all(state, 'OLLO: Oh. I was going to bed. How did I get HERE?', 'OLLO: I make lamps. We all made light here. Then that one began to say HOME, and everybody went.', 'OLLO: Ask WEFT in the NET LOFT. She keeps count. Ride the HOME CURRENT, over the roofs.', 'GLIM: I know the way! It does not say anything to me. I AM home.');
  if (s.k === 'open') { const list = out.filter(p => p.fa?.pulled); for (const p of list) delete p.fa.pulled; if (list.length) enter(ws, list); }
  if (s.k === 'home') all(state, 'The jaws close, very gently, like somebody shutting a book.', 'Four hundred and six people swim out, a little chewed, and ask each other what day it is.', 'OLLO: So it was a fish. It was a very GOOD light, though. Can we keep the light?');
}

export const fathom = {
  name: 'Fathom', mapW: MW, mapH: MH, pad: PAD,
  create: () => ({ step: 0, t: 0, won: false, gates: [false, true, false], ollo: { x: 1140, sh: 0 }, choir: null, glim: { d: 0, go: false, glow: 1, shy: 0, mark: 0 }, fire: false, fams: [null, null, null], seen: {}, show: null, fight: null, heaves: 0, tried: 0, after: 0 }),
  /** Straight into the mouth (TEST MODE and hovermode), the story up to there done; `end`: one string left. Winning goes on as in the story. */
  toBoss(state, ws, out, who, end) {
    const fresh = fathom.create(); for (const k of Object.keys(fresh)) ws[k] ??= fresh[k];
    Object.assign(ws, { step: 7, won: false, after: 0, show: null, fight: null, tried: 0, choir: null, call: null, gates: [true, false, true], fire: true, fams: R.FAMILY.map(q => R.SHELF.findIndex(([a, b]) => a === q.shape && b === q.mark)), heaves: 3 }); ws.ollo.awake = true;
    for (const p of out) Object.assign(p, { fa: {}, talk: null, moving: false, zapped: 0 }); if (!out.length) return; enter(ws, out);
    if (end) { Object.assign(ws.fight, { st: 'hurt', t: 40, cuts: [true, true, false] }); for (const p of out) say(p, 'ONE STRING LEFT. PUT A LAMP BY IT, THEN GET AWAY'); }
  },
  solid(ws, x, y, p) {
    if (p?.fa?.mouth) return Boss.wall(x, y); if (x > 16100) { const k = R.roomAt(x, y); return !k || R.inRoom(k, x, y); } const f = y + FEET;
    if (p && Math.abs(x - p.x) < 470 && Math.abs(y - p.y) < 470) { // you, and near you: nothing on the floor is in your way up here, only the very tall, and walls of water
      if (L.rim(x, f) < -16 || x < 40 || y < 50 || x > MW - 40 || y > MH - 60) return true; if (Math.abs(x - LIGHT.x) < 118 && f > LIGHT.y - 110 && f < LIGHT.y + 6) return true;
      if (ws.step < 6 && x > L.trenchW(f) + 300) return true; if (x < L.GULLY[0] || x > L.GULLY[2] || f < L.GULLY[1] || f > L.GULLY[3]) return false; const i = L.onIsle(x, f); return i >= 0 && p.fa?.in !== 'flow' && L.onIsle(p.x, p.y + FEET) !== i;
    }
    // what lies there: for things that are put down on the ground
    if (L.rim(x, f) < 14) return true; if (Math.abs(x - CHOIR.x) < 108 && f > CHOIR.y - 40 && f < CHOIR.y + 4) return true;
    if (ws.step < 1 && ws.ollo && Math.abs(x - ws.ollo.x) < 20 && Math.abs(f - 5712) < 9) return true;
    if (SHELL_HIT(x, f) || (ws.won && Math.abs(x - LIGHT.x + 340) < 306 && f > 5800 && f < 5964)) return true;
    return L.blocked(x, y);
  },
  free: () => true,
  heavy: (ws, p) => W.grip(ws, p),
  speed(ws, p) { const v = W.speed(ws, p); if (p.x > 16000 || !L.inForest(p.x, p.y + 90)) return v; const f = p.y + FEET, q = L.near(p.x - 20, p.y - 20, 40, 60, 40).things; return q.some(t => t.k === 'kelp' && Math.abs(t.x - p.x) < 46 && Math.abs(t.y - f) < 26) ? v * 0.72 : v; },

  arrive(state, ws, p) {
    p.fa = {}; delete p.hop; delete p.drift; p.lift = 0; ws.t ??= 0; ws.seen ??= {}; if (ws.fight && !outside(state).some(q => q !== p && q.fa?.mouth)) ws.fight = null; if (ws.show && ws.show.k !== 'home') ws.show = ws.show.k === 'light' ? ws.show : null;
    if (ws.won) return tell(p, 'FATHOM. The great light goes round, and nobody is leaving.', 'Somebody over your ship lights up in stripes: hello.');
    if (ws.step > 0) return tell(p, 'FATHOM. The line still goes by on LIGHT ROAD, all looking east.');
    const words = ['FATHOM. No air here, and there never was. This is LULL, where the Murrin make light.', 'They speak with their skin. Your suit makes words of it.', 'Nearly every lamp is out, and they swim away down LIGHT ROAD, to a small warm light in the east.', 'The last one drifts so slowly that your shadow could catch him.'];
    if (once(ws, 'look') && !ws.show) look(ws, [L.TOWER.x, L.TOWER.y - 220], ['LULL. THE TOWN THAT MAKES LIGHT.', 'ITS GREAT LAMP IS GOING OUT.'], words); else tell(p, ...words);
  },

  walked(state, ws, p) {
    if (p.hover?.on || !quiet(p)) return; const f = me(p), was = f.in, tube = f.tube; W.swim(state, ws, p, (x, y) => fathom.solid(ws, x, y, p)); if (f.mouth) return; const k = R.roomAt(p.x, p.y);
    if (k) { const r = R.ROOMS[k]; if (r.out && p.y + FEET > r.y + r.h + 14) { const d = R.DOORS.find(q => q.id === r.out); warp(p, d.x, d.y + 8); } return; }
    if (was === 'flow' && f.in !== 'flow') { const a = L.FLOWS[tube].p, [x0, y0] = a.at(-2), [x1, y1] = a.at(-1), d = Math.hypot(x1 - x0, y1 - y0); if (Math.hypot(p.x - x1, p.y + FEET - y1) < 90) { p.drift = { x: (x1 - x0) / d * 2.4, y: (y1 - y0) / d * 2.4 }; landed(state, ws, p, tube); } f.tube = null; }
  },

  tick(state, ws, out) {
    if (!out.length) return; ws.t++; if (ws.won) ws.after = Math.min(9999, (ws.after ?? 0) + 1); showTick(state, ws, out);
    for (const p of out) { if (p.hop) carry(state, ws, p); }
    // Ollo walks to the light, unless you are in it
    if (ws.step === 0 && !ws.show) { const o = ws.ollo, by = out.find(p => p.x > o.x + 20 && p.x < o.x + 110 && Math.abs(p.y + FEET - 5712) < 30); if (by) { o.sh++; if (o.sh === 1) say(by, 'YOUR SHADOW FALLS ON HIM. STAY THERE'); if (o.sh >= WAKE) { reach(ws, 1); o.awake = true; ws.show = { k: 'light', t: 0 }; } } else { o.sh = Math.max(0, o.sh - 2); if (o.x < 2030) o.x += 0.7; } }
    // the choir sings its tune, and then waits for yours
    const c = ws.choir; if (c) { c.t++; if (c.st === 'show' && c.t >= NOTE) { c.t = 0; c.i++; if (c.i >= ring(ws).length) { c.st = 'you'; c.i = 0; } } else if (c.st === 'you' && c.t > 900) ws.choir = null; }
    if (ws.step === 3) ws.glim ??= { d: 0, go: false, glow: 1, shy: 0, mark: 0 }; glimTick(state, ws, out);
    for (const p of out) {
      const f = me(p); if (f.mouth && !ws.fight) leaveMouth(p, LIGHT.x - 760, 5640); if (p.hover?.on || f.mouth) continue; if (ws.step < 4) lost(ws, p, out); if (lightOn(ws)) plain(state, ws, p); else f.lure = 0;
      if (ws.step === 4 && !ws.fire && p.keys?.e && Math.hypot(p.x - L.FIRE.x, p.y + FEET - L.FIRE.y) < 80) { f.work = (f.work ?? 0) + 1; if (f.work >= 60) { f.work = 0; ws.fire = true; reach(ws, 5); look(ws, [6040, 4300], ['BOTTLE LANE. THE GLASS HOUSE BURNS AGAIN.', 'BUDS GO IN, BOTTLES COME OUT.'], ['You hold your lamp in the chimney until it catches. Behind you the glass houses light up, one after another.', 'EMBER: Fire! Take it to the HALL OF NAMES. Three lamps are dark there.', 'EMBER: Wait. The WARM CURRENT has stopped. Something lies in it, and it eats lamps.']); } } else f.work = 0;
      if ((ws.step === 6 || ws.step === 7) && !ws.won && !ws.show && !ws.fight && quiet(p) && p.x < 16000 && Math.hypot(p.x - LIGHT.x, p.y + FEET - LIGHT.y) < L.MOUTHS) { ws.show = { k: 'open', t: 0, quick: ws.step === 7 && ws.tried > 0 }; reach(ws, 7); for (const q of out) if (Math.hypot(q.x - LIGHT.x, q.y - LIGHT.y) < 1100 && q.x < 16000) { me(q).pulled = true; me(q).lure = 0; delete me(q).warp; delete q.hop; } }
    }
    if (ws.fight) fightTick(state, ws, out);
    Foes.foesTick(state, ws, out, { solid: (x, y, p) => fathom.solid(ws, x, y, p), warp, look: (at, words, then) => look(ws, at, words, then) });
  },
  /** For slash, dash and the powers: what can be hit here. */
  foes: (state, ws) => (ws.fight ? (ws.show ? [] : Boss.foes(state, ws)) : Foes.foes(state, ws)),

  target(state, ws, p) {
    if (p.hop || ws.show) return null; const f = me(p), at = (x, y, o) => ({ x, y, ...o }), near = (x, y, d) => Math.hypot(p.x - x, p.y - y) < d;
    if (f.mouth) { const g = ws.fight; if (!g) return null; if (Boss.carried(g, p)) return at(p.x, p.y - 10, { boss: 1 }); const l = Boss.lampBy(g, p); return l ? at(Boss.ARENA.x + l.x, Boss.ARENA.y + l.y - 20, { boss: 1 }) : null; }
    const k = R.roomAt(p.x, p.y);
    if (k) { const r = R.ROOMS[k], X = p.x - r.cx, Y = p.y + FEET - r.y; for (const way of ['up', 'down']) { const s = R.stairs(k, way); if (s && Math.abs(p.x - s.x) < 50 && Y < 100) return at(s.x, r.y - 30, { stairs: s.to, way }); }
      if (k === 'hall' && Y < 100) { const i = R.FAMILY.findIndex(q => Math.abs(X - q.x) < 56); if (i >= 0 && ws.step === 5 && (f.shell != null || ws.fams[i] != null) && !right(ws, i)) return at(r.cx + R.FAMILY[i].x, r.y + 10, { fam: i }); if (i >= 0) return at(r.cx + R.FAMILY[i].x, r.y + 10, { read: i }); }
      if (k === 'hall2' && Y < 98) { const i = R.SHELF.findIndex((_, n) => Math.abs(X - R.shelfX(n)) < 38); if (i >= 0 && !(ws.fams.includes(i))) return at(r.cx + R.shelfX(i), r.y + 4, { shelf: i }); }
      const w = R.people(r, ws).find(([, x, y]) => Math.hypot(X - x, (Y - y) * 1.1) < 78); if (w) return at(r.cx + w[1], r.y + w[2] - 90, { who: w[3] });
      const t = r.things.find(([k2, x, y, hw, , does]) => Math.abs(X - x) < hw + 26 && Y > y - 70 && Y < y + (y < 20 ? 90 : 50) && (ACTS[does ?? k2] || NOTES[does ?? k2])), id = t && (t[5] ?? t[0]); return t ? at(r.cx + t[1], r.y + Math.max(t[2] - 90, 20), ACTS[id] ? { act: id } : { note: id }) : null; }
    for (const [i, s] of L.SHELLS.entries()) if (near(s.x, s.y + 4, 92)) return at(s.x, s.y - 90, { gate: i });
    if (ws.step >= 2) for (const [i, b] of BELLS.entries()) if (Math.abs(p.x - b.x) < 44 && Math.abs(p.y + FEET - b.y - 10) < 46) return at(b.x, b.y - 130 + i * 14, { bell: i });
    if (near(CHOIR.x, CHOIR.y + 10, 130)) return at(CHOIR.x, CHOIR.y - 150, { choir: 1 });
    for (const d of R.DOORS) if (near(d.x, d.y, 46)) return at(d.x, d.y - 60, { door: d.id });
    if (ws.step === 4 && Math.hypot(p.x - L.FIRE.x, p.y + FEET - L.FIRE.y) < 80) return at(L.FIRE.x, L.FIRE.y - 60, { fire: 1 });
    if (near(ws.ollo.x, 5686, 80) && ws.step > 0 && ws.step < 8) return at(ws.ollo.x, 5620, { who: 'ollo' });
    if (near(L.HOLE.x - 36, L.HOLE.y - FEET, 80)) return at(L.HOLE.x - 10, L.HOLE.y - 50, { hole: 1 });
    if (near(L.CLAM.x, L.CLAM.y - 10, 90)) return at(L.CLAM.x, L.CLAM.y - 80, { clam: 1 });

    if (ws.won && near(LIGHT.x - 340, 5974, 150)) return at(LIGHT.x - 340, 5950, { chin: 1 });
    let best = null, bd = 78; for (const q of L.near(p.x - 100, p.y - 100, 200, 200, 60).folk) { if (!about(ws, q) || ws.won && q.say != null && swims(q)) continue; const d = Math.hypot(p.x - q.x, p.y + FEET - q.y); if (d < bd) { bd = d; best = q; } } return best ? at(best.x, best.y - 110, { folk: best.n }) : null;
  },

  use(state, ws, p) {
    const t = fathom.target(state, ws, p), f = me(p); if (!t) return;
    if (t.boss) return Boss.use(ws.fight, p); if (t.act) return act(state, ws, p, t.act);
    if (t.stairs) { const s = R.stairs(t.stairs, t.way === 'up' ? 'down' : 'up'); warp(p, s.x, R.ROOMS[t.stairs].y + 40); return; }
    if (t.door && Foes.shut(ws)) return say(p, 'SHUT. "NOT WHILE THAT THING IS OUT THERE!"'); if (t.door) { const q = R.inside(t.door); warp(p, q.x, q.y, 'up'); return; }
    if (t.gate != null) { ws.gates[t.gate] = !ws.gates[t.gate]; ws.turned = [t.gate, ws.t]; say(p, ws.gates[t.gate] ? 'THE BIG SHELL OPENS' : 'THE BIG SHELL SHUTS'); return; }
    if (t.bell != null) return strike(state, ws, p, t.bell);
    if (t.choir) { if (ws.step < 2) return tell(p, 'THE CHOIR: We know the PICKING SONG. Nobody has gone picking in a year.'); if (ws.step > 2) return tell(p, ...(ws.won ? ['THE CHOIR: We wrote a new one. It is about soup.'] : ['THE CHOIR: Slowly, beside her. Like swimming with your grandmother.'])); if (!ws.choir) { ws.choir = { round: 0, st: 'show', i: 0, t: -30 }; say(p, 'WATCH WHO RISES AND LIGHTS UP. THEN RING THAT BELL'); } return; }
    if (t.shelf != null) { if (f.shell === t.shelf) { f.shell = null; return say(p, 'YOU PUT IT BACK'); } f.shell = t.shelf; const [a, b] = R.SHELF[t.shelf]; return say(p, `A ${R.SHAPES[a]} SHELL WITH ${R.MARKS[b]}`); }
    if (t.fam != null) return place(state, ws, p, t.fam);
    if (t.read != null) { const q = R.FAMILY[t.read]; return tell(p, `MOTHER: a ${R.SHAPES[q.shape].toLowerCase()} shell. FATHER: ${R.MARKS[q.mark].toLowerCase()}.`, right(ws, t.read) ? 'CHILD: burning, and leaning to the east.' : 'CHILD: no shell, no light.'); }
    if (t.who) return who(state, ws, p, t.who);
    if (t.note) return tell(p, ...NOTES[t.note]);
    if (t.hole) { ws.knock = (ws.knock ?? 0) + 1; return say(p, ['A VERY SMALL MURRIN: OCCUPIED', 'STILL OCCUPIED', 'IT IS A SMALL HOLE. THINK', 'FINE. COME IN. YOU SEE? YOU DO NOT FIT'][(ws.knock - 1) % 4]); }
    if (t.clam) { ws.spat = [ws.t, ((ws.spat?.[1] ?? -1) + 1) % 4]; return say(p, ['THE OLD SHELL SNAPS. A SMALLER SHELL FALLS OUT', 'THE OLD SHELL SNAPS. A SPOON FALLS OUT', 'THE OLD SHELL SNAPS. A PEARL. SNAP. NO PEARL', 'THE OLD SHELL SNAPS. JUST THAT'][ws.spat[1]]); }

    if (t.chin) { ws.purr = ws.t; return say(p, 'YOU SCRATCH ITS CHIN. THE WHOLE PLAIN HUMS'); }
    if (t.folk != null) { const q = L.FOLK[t.folk]; f.with = q.n; f.withT = ws.t; if (q.who) return who(state, ws, p, q.who); return tell(p, ...gossip(ws, q, glows(ws, q.q))); }
  },

  /** Where to go now. */
  next(ws, p) {
    if (ws.won) return null; const k = p.fa?.mouth ? null : R.roomAt(p.x, p.y), goal = { x: 0, y: 0 }, to = (x, y) => Object.assign(goal, { x, y }); if (p.fa?.mouth) return to(LIGHT.x, LIGHT.y);
    if (k) { const r = R.ROOMS[k], s = R.stairs(k, 'up'), d = R.stairs(k, 'down'); if (k === 'hall' && ws.step === 5) { if (p.fa?.shell == null) return s; const i = R.FAMILY.findIndex((_, n) => ws.fams[n] == null); return to(r.cx + R.FAMILY[Math.max(0, i)].x, r.y + 40); } if (k === 'hall2' && ws.step === 5 && p.fa?.shell == null) return to(r.cx, r.y + 30); return d ?? to(r.cx, r.y + r.h + 30); }
    if (ws.step === 0) return to(ws.ollo.x + 60, 5690);
    if (ws.step === 1) { const i = L.onIsle(p.x, p.y + FEET), g = ws.gates; if (i === 0) return g[2] ? to(...L.FLOWS[1].p[0]) : to(L.SHELLS[2].x, L.SHELLS[2].y + 20); if (i === 1) return g[1] ? to(L.SHELLS[1].x, L.SHELLS[1].y + 20) : to(...L.FLOWS[2].p[0]); if (i === 2) return to(WEFT.x, WEFT.y); return g[0] ? to(...L.FLOWS[0].p[0]) : to(L.SHELLS[0].x, L.SHELLS[0].y + 20); }
    if (L.onIsle(p.x, p.y + FEET) === 2) return to(...L.FLOWS[4].p[0]);
    if (ws.step === 2) return to(CHOIR.x, CHOIR.y + 40);
    if (ws.step === 3) return ws.glim?.go && ws.glim.x ? to(ws.glim.x, ws.glim.y) : to(5560, 3080);
    if (ws.step === 4) { const h = hop(p); if (h) return to(...h); const i = L.onLedge(p.x, p.y + FEET), v = L.VENTS[i + 1]; return i === 4 ? to(L.FIRE.x, L.FIRE.y) : to(v.x, v.y); }
    if (ws.step === 5) { const h = hop(p), i = L.onLedge(p.x, p.y + FEET); if (h) return to(...h); if (i >= 0) { const v = L.VENTS[i + 1]; return to(v.x, v.y); } if (Foes.shut(ws)) return to(Foes.EATER[0], Foes.EATER[1] + 200); const d = R.DOORS[0]; return to(d.x, d.y); }
    if (ws.step === 6 && p.x < 10350) return to(p.x < 9300 ? 9330 : 10420, 5600);
    return to(LIGHT.x, LIGHT.y);
  },

  objectives(ws) {
    const rows = [['LIGHT ROAD: SHADE OLLO FROM THE LIGHT', ws.step > 0], ['NET LOFT: RIDE THE CURRENTS UP TO WEFT', ws.step > 1], ['SONG COURT: LEARN THE PICKING SONG', ws.step > 2], ['KELP FOREST: PICK GLOW WITH GLIM, SLOWLY', ws.step > 3], ['CHIMNEYS: FETCH FIRE FOR THE GLASS HOUSE', ws.step > 4], [Foes.shut(ws) ? 'WARM CURRENT: DRIVE OFF THE LAMP-EATER' : 'HALL OF NAMES: LIGHT THE THREE DARK LAMPS', ws.step > 5], ['PALE PLAIN: CROSS FROM SHADE TO SHADE', ws.step > 6], ['CUT THE GOLD STRING, THREE TIMES', ws.won]];
    return rows.slice(0, Math.min(8, ws.step + 1)).map(([text, done]) => Object.assign([text, !!done], { text, done: !!done }));
  },
  music: (ws, p) => (p?.fa?.mouth ? 'fathom_boss' : !ws.won && p && (dimAt(ws, p) || p.x > 9900 && p.x < 16000) ? 'fathom_plain' : 'fathom'),
};
/** While a chimney holds you up over the heat: the place to come down on, or null. */
const hop = p => { const f = p.fa ?? {}; if (!(f.high > 0) || !L.inBoil(p.x, p.y + FEET)) return null; const i = f.cool ? L.onLedge(f.cool[0], f.cool[1] + FEET) : -1, q = i === 4 ? [7680, 8560] : i === 5 ? L.LEDGES[0] : i < 0 ? L.LEDGES[1] : L.LEDGES[i + 1]; return [q[0], q[1] - FEET]; };
/** After it is over the townspeople swim: every other one of them is up over the roofs. */
export const swims = q => q.n % 3 !== 0;
const SHELL_HIT = (x, f) => L.SHELLS.some(s => Math.abs(x - s.x) < 96 && f > s.y - 44 && f < s.y + 4);

// ---- the Hall of Names
export const right = (ws, i) => { const s = ws.fams?.[i]; if (s == null) return false; const [a, b] = R.SHELF[s], q = R.FAMILY[i]; return a === q.shape && b === q.mark; };
function place(state, ws, p, i) {
  const f = me(p), had = ws.fams[i]; if (f.shell == null) { f.shell = had; ws.fams[i] = null; return say(p, 'YOU TAKE IT OUT AGAIN'); }
  ws.fams[i] = f.shell; f.shell = had ?? null; ws.lit = [i, ws.t]; if (!right(ws, i)) return say(p, 'IT SMOKES AND STAYS DARK. NOT THIS CHILD\'S SHELL');
  const n = [0, 1, 2].filter(k => right(ws, k)).length; if (n < 3) return say(p, ['', 'IT CATCHES! THE FLAME LEANS TO THE EAST', 'TWO. THAT ONE LEANS EAST TOO'][n]);
  f.shell = null; reach(ws, 6); look(ws, [L.TOWER.x, L.TOWER.y - 220], ['EVERY NAME IS LIT.', 'AND THE GREAT LAMP CATCHES.'], ['BROTHER FLAT: All three burn. Then they are not dead! They are only... out there.', 'BROTHER FLAT: And our lighthouse is awake. It holds the cold back: the TRENCH will let you over now.', 'BROTHER FLAT: Go and fetch them home. Cross the PALE PLAIN from shade to shade. If that light finds you, you will go to it.']);
}
const NOTES = {
  desk: ['The book of names. Somebody has ruled a line under everyone who left, in very tidy ink.'], coats: ['Eleven hats on eleven hooks, and silt on all of them.'], table: ['The table is laid. The soup is a year old, and has a skin you could walk on.'],
  spyglass: ['You look at the other light through the glass. It is very big, and very close, and it looks back.', 'It BLINKS.', 'Lighthouses do not have eyelids.'], cage: ['A gold string is tied here, and goes out of the window, east. It is warm. It pulls a little.'], board: ['On the board: a bud, a bottle, a lamp, a tower. And far right, a light with teeth. Somebody tall has rubbed out the teeth, twice.'],
  bed: ['The patient is asleep. The head has turned to the east by itself.'], jars: ['CREAM FOR NECKS. CREAM FOR NECKS. CREAM FOR NECKS.'], tub: ['A stranger is in the bath, with a hat on. You look at each other. Neither of you will ever speak of this.'], wool: ['A scarf. It goes twice round the room and out through a hole in the wall.'], stone: ['A warm stone from the chimneys. Everybody has one. Nobody remembers who fetched them.'], chest: ['Spare shells, for people who have not happened yet.'],
  supper: ['Three plates, one of them very small. The third chair is pushed back.'], buns: ['Buns, tied down. Otherwise they go up.'], drawing: ['Glim has drawn the town. In her picture every lamp is lit.', 'At the edge there is a man with a basket. She has drawn him very big.'], glimbed: ['A very small hammock. There is a packed bag under it: one lamp, one bun, one map.'],
  count: ['BOTTLES IN: 0. BOTTLES OUT: 0. The page is ruled for thousands.'], dark: ['From this window you see only the trench. The curtain is on the outside.'], chair: ['It is still warm.'], kettle: ['It has boiled since the day it was made. Everything has, down here.'], keeper: ['The keeper\'s book. The last line says: IT NEEDS ALL OF US. THEN IT BURNS BY ITSELF.'],
};
/** Things to do in the houses: E at the thing. What it changes stays. */
const ACTS = {
  tuck: (ws, p) => say(p, ws.won ? 'OLLO IS IN IT. HE WAVES WITH ONE ARM' : ['YOU TUCK IT IN. NOBODY HAS SLEPT HERE FOR A YEAR', 'IT IS VERY WELL TUCKED IN NOW'][Math.min(1, (ws.tucks = (ws.tucks ?? 0) + 1) - 1)]),
  bake: (ws, p) => { if (!ws.fire && !ws.won) return say(p, 'THE OVEN IS COLD. IT NEEDS FIRE'); ws.buns = (ws.buns ?? 0) + 1; ws.puff = ws.t; say(p, ['A BUN. IT GOES UP AND STAYS THERE', 'ANOTHER ONE. CRUMB TIES IT DOWN', 'THREE BUNS. CRUMB CRIES A LITTLE'][(ws.buns - 1) % 3]); },
  window: (ws, p) => { ws.window = !ws.window; say(p, ws.window ? 'YOU LIGHT THE LAMP IN THE WINDOW. THEY WILL SEE IT' : 'YOU TURN IT DOWN'); },
  pinch: (ws, p) => { ws.puff = ws.t; say(p, ws.step >= 4 || ws.won ? 'YOU PINCH A BUD. IT LIGHTS. ONE EVENING OF LIGHT' : 'DRY BUDS. YOU PINCH ONE. NOTHING'); },
  blow: (ws, p) => { if (ws.step < 5 && !ws.won) return say(p, 'THE FURNACE IS COLD. IT NEEDS FIRE FROM THE CHIMNEYS'); ws.puff = ws.t; ws.blown = (ws.blown ?? 0) + 1; say(p, ['YOU BLOW A BOTTLE. IT HAS A NOSE', 'A LONG ONE. VITRA HOLDS IT UP AND SAYS NOTHING', 'A ROUND ONE. PERFECT! THAT ONE GOES TO THE WORKS', 'A BOTTLE INSIDE A BOTTLE. NOBODY KNOWS HOW'][(ws.blown - 1) % 4]); },
  tap: (ws, p) => { const i = Math.floor(Math.abs(p.x) / 34) % 5; ws.rung = [i, ws.t, (ws.rung?.[2] ?? 0) + 1]; say(p, 'YOU TAP A BOTTLE. IT SINGS'); },
  make: (ws, p) => { if (ws.step < 5 && !ws.won) return say(p, 'A LAMP NEEDS A BUD AND A BOTTLE. THERE ARE NONE'); ws.puff = ws.t; ws.made = (ws.made ?? 0) + 1; say(p, `BUD IN, BOTTLE ON, TWIST. LAMP NUMBER ${ws.made} GOES TO LIGHT ROAD`); },
  great: (ws, p) => say(p, ws.step >= 6 || ws.won ? 'THE GREAT LAMP. TOO BRIGHT TO LOOK AT, AS IT SHOULD BE' : ['THE GREAT LAMP IS ONLY AS WARM AS A HAND', 'IT KNOWS YOU ARE THERE. IT TRIES'][ws.t % 2]),
};
const act = (state, ws, p, k) => ACTS[k](ws, p);
function who(state, ws, p, id) {
  const w = ws.won, s = ws.step, T = {
    ollo: w ? ['OLLO: I face EVERY way now. It is exhausting.'] : s === 1 ? ['OLLO: The net loft. North-east, over the gully. Set the big shells right and the water does the rest.'] : ['OLLO: I am keeping my back to it. Look at me, keeping my back to it. Is it still there?'],
    weft: w ? ['WEFT: Four hundred and six out. Four hundred and six in. I have never been so happy with a sum.'] : s < 2 ? ['WEFT: Up here! How did you get up here?'] : s === 2 ? ['WEFT: The choir, in the SONG COURT, south of Light Road. Take the water down, on the right.'] : ['WEFT: Four hundred and seven. Somebody went while we were talking.'],
    moss: w ? ['MOSS: They asked me to keep the light again. I said I would have to look at my diary. It is empty.'] : s < 5 ? ['MOSS: The CHIMNEYS, south of town. Hang over one until it blows. Then swim, while you are up.'] : ['MOSS: You have fire! Then go and light the dark lamps in the HALL OF NAMES.'],
    warden: w ? ['WARDEN: Bridge is open. Both ways! I had to look up how.'] : s < 6 ? ['WARDEN: The cold comes out of the trench where our light does not reach. It reaches nothing now.', 'WARDEN: Them? They have a reason. They all say HOME.'] : ['WARDEN: Our light is back, and the cold stays down. From shade to shade! If your legs start without you, pull the other way.'],
    copyist: ['THE COPYIST: I saw yours land, so I made one. In shell. From memory.', 'THE COPYIST: Mine has a bath in it.'],
    flat: w ? ['BROTHER FLAT: Every flame stands straight. You have no idea how restful that is.'] : s < 5 ? ['BROTHER FLAT: One lamp for each of us. Three are dark, and I have no fire to try them with.'] : s === 5 ? ['BROTHER FLAT: Fire! Good. But a lamp only burns in its own shell, and somebody has mixed them up. They are upstairs.', 'BROTHER FLAT: A child\'s shell has its mother\'s SHAPE and its father\'s MARKS.'] : ['BROTHER FLAT: They all burn. Go and fetch them, please.'],
    teacher: w ? ['TEACHER: Today: DIRECTIONS. There turn out to be several.'] : ['TEACHER: How do we make light, class?', 'CLASS: Bud, bottle, lamp, tower!', 'TEACHER: And who does it now? ... Class?'],
    pupil: w ? ['PUPIL: I TOLD them it had teeth.'] : ['PUPIL: I drew the other light with teeth, and I had to hang in the corner. The corner is east.'],
    healer: w ? ['HEALER: All cured. I am out of work. It is wonderful.'] : ['HEALER: Nothing is wrong with them. They just keep pointing east.'],
    landlord: ['LANDLORD: Rooms to let. Forty of them. Since Tuesday.', 'LANDLORD: Do not go upstairs. It is having a bath.'],
    granny: w ? ['GRANNY PLEAT: He came back! And he was COLD. I told him.'] : ['GRANNY PLEAT: It is a scarf. For the light. It looks so cold out there, all by itself.'],
    baker: w ? ['CRUMB: Two hundred buns by supper! I have not been this happy since the oven fell over.'] : ws.fire ? ['CRUMB: It is hot! Put one in. Go on. Hold it down.'] : ['CRUMB: No fire, no buns. I sell yesterday\'s. It was a long yesterday.'],
    family: ['THE NEIGHBOURS: There was a lamp in our window. We could see it all the way back.'],
    brine: w ? ['BRINE: So many buds I sleep on them.'] : s >= 4 ? ['BRINE: Buds! I hang them, they dry, they glow. I had forgotten the smell.'] : ['BRINE: Glow grows in the KELP FOREST. It only opens for the song, and I never could sing.'],
    mother: w ? ['GLIM\'S MOTHER: She says she went and fetched him. I let her say it.'] : ['GLIM\'S MOTHER: Her father picked glow. In spring he went east.', 'GLIM\'S MOTHER: She has packed a bag, to fetch him. She thinks I do not know.'],
    father: ['GLIM\'S FATHER: It was DRY in there. She has not let go of my arm since.'],
    vitra: w ? ['VITRA: Everybody wants one with a nose.'] : s >= 5 ? ['VITRA: Hear it roar! Blow one, go on. Gently.'] : ['VITRA: Glass is sand that got a fright. For that I need FIRE. The CHIMNEYS have it. I only have sand.'],
    tally: w ? ['TALLY: Nine thousand and four. Do not touch that one.'] : ['TALLY: I count the bottles. There are these. I count them again.'],
    wick: w || s >= 6 ? ['WICK: They burn! Every one goes down LIGHT ROAD to the tower.'] : ['WICK: Bud in, bottle on, twist. A child could do it. Glim does.', 'WICK: Without buds and bottles I have a very tidy bench.'],
    wick2: ['HELPER: I carry. I have carried nothing since autumn. It is heavier.'],
    last: w ? ['THE LAST ONE: I turned my chair round. There is a TOWN there!'] : ['THE LAST ONE: Everybody who leaves goes past my window. I wave. I do not think they see it.'],
    ember: w ? ['EMBER: Fire for everyone. Mind your arms.'] : s < 4 ? ['EMBER: The CHIMNEYS throw you up when they blow. Hang over one, then swim while you are high.'] : ['EMBER: Up, across, up, across. The fire is on the last ledge.'],
    spill: w ? ['SPILL: Master Moss is back! He says I dusted it well.'] : s >= 6 ? ['SPILL: It LIT! I only dusted it, and it LIT!'] : ['SPILL: Master Moss went to live in the kelp. I only know how to dust it.', 'SPILL: It burns with all our lamps. We have so few left.'],
  }; tell(p, ...T[id]);
}
