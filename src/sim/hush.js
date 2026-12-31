// Hush: the rules. A wild world where everything listens. Walking is quiet, running is loud, standing still is silent.
// A cub, some fruit, a river to hop across, a cross burl, reeds of glass, a flat where nothing can be heard, a wood where
// everything can, a dark hollow, a hill that breathes. No drawing, no input.

import * as M from './hushmap.js';
import { FOOT, S, RUN_R, WALK_R, DARK_WALK_R, POD_R, gust, say, tell, me, people, nearest, sound, leap, leaping, freeNear, onTrail, blocked, dist } from './hushcore.js';
import { newGlass, newGreat, glassTick, feltTick, strikeTall, singing, SING_T, brush, newThuds, thudsTick, knock, beats, AT, newMimics, newFlocks, folkTick, eastShut } from './husheast.js';
import { wildTick, foes } from './hushwild.js';
import { newCub, cubTick, newNecks, necksTick, NEED, newBurl, burlTick, wallAt } from './hushherd.js';
import { newPans, pansTick, fromShore, board, onPan, landed, feed } from './hushriver.js';
import { taleTick, newIt, fromBefore, rows, RADIO, PART, CHECK, loosePart, takePart, canPlay, itShut } from './hushtale.js';
import { hollowTick, carried, inHollow, lit, breath, inValley, valleyTick, meetTick, cordsTick, loosed, tidy, ring, wakeTick, momTick, headSpot, RIDE, TALL, LIGHT_T } from './hushquietsim.js';

export const { MW, MH, PAD } = M;
export const THROW = 285, POD_T = 30, REGROW = 400, MAX_PODS = 3;
const ASIDE = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/** The ground under feet at (x, y) as the story has left it. */
function shut(ws, x, y) {
  if (blocked(x, y)) return true;
  if (wallAt(ws, x, y, 8) >= 0 || eastShut(ws, x, y)) return true;
  const g = M.GATE; if (x > g.x0 - 10 && x < g.x1 + 10 && y > g.y0 && y < g.y1 && (!ws.gate || ws.meet)) return true;
  if (itShut(ws, x, y)) return true;
  if (ws.wake || ws.mom) { if (M.bedPool(x, y) < 0.04 && !(ws.wake && ws.wake.t < 200)) return true; } else if (M.onMomBlocked(x, y)) return true;
  const post = (list, w, d) => list.some(([a, b]) => Math.abs(a - x) < w && y > b - d && y < b + 6);
  return post(M.LAMPS, 16, 14) || post(M.FRUIT_TREES, 18, 16) || post(BELL_POSTS, 13, 12) || post(CHIME_AT, 12, 10) || post(M.STANDS, 26, 20) || (!(ws.egg > 3) && Math.abs(M.EGG[0] - x) < 66 && Math.abs(M.EGG[1] - 14 - y) < 26) || (Math.abs(M.OVERLOOK[0] + 90 - x) < 24 && Math.abs(M.OVERLOOK[1] - 8 - y) < 14);
}
/** The bells' stems stand a little to the left of where they ring. */
export const BELL_POSTS = M.BELLS.concat([M.FAR_BELL]).map(([x, y]) => [x - 38, y]);
/** Five small bells in a ring, on the terrace in the woods. */
export const CHIME_AT = [0, 1, 2, 3, 4].map(i => { const a = -Math.PI / 2 + i * Math.PI * 0.4; return [Math.round(M.CHIMES[0] + Math.cos(a) * M.CHIME_R * 1.2), Math.round(M.CHIMES[1] + Math.sin(a) * M.CHIME_R * 0.8)]; });
const west = p => p.x < 5350;
/** Everything in the east as it is once its story is over. */
function eastDone(ws) {
  Object.assign(ws, { root: 1, glass: { ...newGlass(), s: 'home' }, great: { ...newGreat(), s: 'rest', x: 21880, y: 4760 }, thuds: { ...newThuds(), x: 16960, y: 8480, i: 7, to: 7, at: 2 } });
}

/** What E would do here: { x, y, kind, i }. */
function reachFor(ws, p) {
  const h = me(p), fx = p.x, fy = p.y + FOOT, at = (kind, x, y, r, more = {}) => (Math.hypot(x - fx, (y - fy) * 1.2) < r ? { kind, x, y, ...more } : null);
  if (p.hop || h.out > 0 || h.down > 0 || ws.meet || ws.wake) return null;
  if (canPlay(ws, p)) return { kind: 'song', x: RADIO[0], y: RADIO[1] - 30 };
  if (h.ride) return { kind: 'off', x: p.x, y: p.y - (p.lift ?? 0) + 20 };
  if (h.pan != null) { const o = ws.pans[h.pan]; return ws.fruit > 0 && !o.fed ? { kind: 'feed', x: p.x, y: p.y, i: h.pan } : null; }
  const back = fromShore(ws, p); if (back) return back;
  if (!ws.radio) { const t = at('radio', ...RADIO, 96); if (t) return { ...t, y: t.y - 30 }; }
  const part = loosePart(ws); if (part >= 0) { const t = at('part', ...PART[part], 84, { i: part }); if (t) return { ...t, y: t.y - 30 }; }
  for (let i = 0; i < M.BELLS.length; i++) if (ws.deep >= S.VALLEY && !ws.mom) { const t = at('bell', M.BELLS[i][0], M.BELLS[i][1], 74, { i }); if (t) return { ...t, y: t.y - 90 }; }
  for (let i = 0; i < M.PODS.length; i++) if ((ws.bush[i] ?? -9999) + REGROW < ws.beat && h.pods < MAX_PODS) { const t = at('pod', M.PODS[i][0], M.PODS[i][1], 86, { i }); if (t) return t; }
  for (let i = 0; i < 5; i++) { const t = at('chime', CHIME_AT[i][0], CHIME_AT[i][1], 62, { i }); if (t) return { ...t, y: t.y - 60 }; }
  for (let i = 0; i < 3; i++) { const [a, b] = M.TALLS[i], t = at('tall', a, b, 92, { i }); if (t) return { ...t, y: b - 70 }; const [c, d] = M.TRUNKS[i], k = at('log', c, d, 108, { i }); if (k) return { ...k, y: d - 60 }; }
  const tuft = !ws.felt && at('felt', M.TUFT[0], M.TUFT[1], 84); if (tuft) return { ...tuft, y: tuft.y - 60 };
  const egg = !(ws.egg > 3) && at('egg', M.EGG[0], M.EGG[1], 110); if (egg) return { ...egg, y: egg.y - 130 };
  const peg = at('peg', M.OVERLOOK[0] + 90, M.OVERLOOK[1], 76); if (peg) return { ...peg, y: peg.y - 70 };
  if (ws.mom?.s === 'bow' && ws.step !== S.RUN) { const [x, y] = headSpot(ws.mom), t = at('climb', x, y, 230); if (t) return { ...t, y: t.y - 60 }; }
  if (h.pods > 0) return null; // E throws
  if (ws.step > S.BURL && ['graze', 'sleep'].includes(ws.burl.s)) { const t = at('burl', ws.burl.x, ws.burl.y, 86); if (t) return { ...t, y: t.y - 60 }; }
  if (ws.cub.s === 'follow' && !ws.cub.go) { const t = at('cub', ws.cub.x, ws.cub.y, 60); if (t && h.still > 20) return { ...t, y: t.y - 10 }; }
  return null;
}
/** Where a thrown pod would come down. */
export function aim(ws, p) {
  const [dx, dy] = ASIDE[p.face] ?? [0, 1], x = p.x + dx * THROW, y = p.y + FOOT + dy * THROW * 0.86; let best = [x, y, -1], d = 96;
  M.BELLS.concat([M.FAR_BELL]).forEach(([a, b], i) => { if (ws.mom && i < M.BELLS.length) return; const e = Math.hypot(a - x, b - y); if (e < d) { d = e; best = [a, b, i]; } });
  return best;
}
/** What each country does to sound: said once, the first time you walk into it. */
const PLACES = { shore: 'THE WATER IS LOUD. BESIDE IT, YOUR NOISE CARRIES HALF AS FAR.', marsh: 'THE WET LAND. HUMMING THINGS NEST HERE.', high: 'THE HIGHLAND. THE WIND HIDES YOUR NOISE. THE CALM DOES NOT.', glass: 'THE GLASS FIELD. EVERYTHING HERE RINGS IF YOU TOUCH IT.', mute: 'THE SILENT FLAT. NO RINGS AT ALL. NOTHING HEARS ANYTHING.', violet: 'THE VIOLET WOOD. EVERY SOUND CARRIES TWICE AS FAR.', strand: 'THE LONG STRAND. A TUFT OF FELT LIES AMONG THE STANDING STONES.' };
const LINES = {
  chime: ['PLINK.', 'TING.', 'A BIT FLAT.', 'TING, BUT ROUNDER.', 'THIS ONE RATTLES.'],
  burl: ['IT STOPS CHEWING. IT STARTS CHEWING.', 'IT HAS FORGOTTEN YOU ALREADY.'],
  cub: ['IT LEANS ON YOU. YOU ARE WARM.', 'IT BIT YOU. YOU ARE NOT FRUIT.', 'IT SNEEZED AND FRIGHTENED ITSELF.', 'IT SMELLS YOUR POCKETS. FRUIT.'],
};

export const hush = {
  name: 'Hush', mapW: MW, mapH: MH, pad: PAD,
  create: () => ({
    v: 3, step: S.FRUIT, deep: 0, radio: 0, notes: [0, 0, 0, 0], parts: [0, 0, 0, 0], it: newIt(), song: 0, finale: null, later: [], won: false, beat: 0, sounds: [], taught: 0, cub: newCub(), necks: newNecks(), trees: [4, 4, 4, 4, 4, 4], drops: [], fruit: 0, had: 0, bird: null,
    pans: newPans(), burl: newBurl(), walls: [0, 0, 0], broke: null, pods: [], bush: {}, bells: {}, lamps: [0, 0, 0, 0, 0], lastLamp: -1, gate: 0, gateAt: -999,
    meet: null, cords: [2, 2, 2], chew: null, twang: null, snap: null, wake: null, mom: null, egg: 0, eggAt: -999, chimes: [], sprung: null, wonAt: 0,
    glass: newGlass(), great: newGreat(), knocks: null, thuds: newThuds(), root: 0, rootAt: -999, mimics: newMimics(), flocks: newFlocks(), prick: { s: 'in', t: 0 },
    foes: {}, foesOff: {}, screams: [], fell: [], berries: [], met: {}, seen: {}, felt: 0, feltAt: -9999, goal: null,
  }),
  arrive(state, ws, p) {
    if (ws.v === undefined && ws.step !== undefined) { // saved before the east was there: what came after the burl has moved up
      const was = ws.step; ws.step = was < 4 ? was : was === 4 ? (ws.lamps?.some(l => l > 0) ? 7 : 4) : was + 3; if (ws.step >= 7) eastDone(ws); ws.v = 2;
    }
    tidy(ws); const old = !(ws.v >= 3) && ws.step !== undefined, fresh = this.create(); for (const k of Object.keys(fresh)) if (!old || !['v', 'deep', 'radio', 'notes', 'parts', 'it'].includes(k)) ws[k] ??= fresh[k];
    if (old) { const began = ws.step > 0 || ws.won; fromBefore(ws); if (began && !ws.won) say(p, 'THE RADIO FROM YOUR SHIP CRACKLES. LOOK AT YOUR NOTEPAD.'); }
    if (ws.deep >= S.AWAKE && !ws.mom && !ws.wake) ws.mom = { x: M.MOM.x, y: M.MOM.y, i: 0, s: 'bow', t: 0, face: -1, go: 0 };
    p.hu = null; p.hop = null; p.lift = 0; me(p);
    if (shut(ws, p.x, p.y + FOOT) && !p.hover?.on) { let [x, y] = freeNear(p.x, p.y + FOOT, 300, (a, b) => shut(ws, a, b)); if (shut(ws, x, y)) [x, y] = onTrail(p.x, p.y + FOOT); p.x = x; p.y = y - FOOT; me(p).px = p.x; me(p).py = p.y; } // the land has changed since: nobody wakes up inside a rock
    if (!p.hover?.on && p.x > 15000 && p.y > 5700 && p.y < 9000 && M.level(p.x, p.y + FOOT) > 0) { const [x, y] = onTrail(p.x, p.y + FOOT); p.x = x; p.y = y - FOOT; me(p).px = p.x; me(p).py = p.y; } // no way leads up there: it was the floor of the hollow once
    const early = ws.great.s === 'sleep' && p.x > 15000 && ['mute', 'violet'].includes(M.country(p.x, p.y + FOOT)) && M.level(p.x, p.y + FOOT) === 0 && p.y > 3700;
    if (!ws.deep && !ws.root && !p.hover?.on && (early || inHollow(p) || inValley(p) || (M.country(p.x, p.y + FOOT) === 'hollow' && M.level(p.x, p.y + FOOT) < 0))) { p.x = 12300; p.y = 1130 - FOOT; me(p).px = p.x; me(p).py = p.y; } // a save from when the hollow came first: it is shut now, so you wake where the new part begins
    if (!p.bot && !ws.radio && !ws.won && !(ws.taught & 128)) { ws.taught |= 128; say(p, 'EVERY SOUND MAKES A RING. A RED RING: SOMETHING HEARD IT.'); }
  },
  solid(ws, x, y, p) { const h = p?.hu; if (h && (h.pan != null || h.ride)) return true; return shut(ws, x, y + FOOT); },
  speed: () => 1,

  walked(state, ws, p) {
    const h = me(p);
    if (h.down > 0) { p.frozen = 3; p.moving = false; h.down++; return; }
    if (h.ride) { const m = ws.mom; if (!m) { h.ride = 0; return; } p.x = m.x + m.face * (-RIDE.x - (((+p.id || 1) + 3) % 4) * 52); p.y = m.y + RIDE.y; p.lift = TALL + 436; p.moving = false; h.px = p.x; h.py = p.y; return; }
    if (p.hop) {
      const j = p.hop; if (j.pan != null && ws.pans[j.pan]) { j.x1 = M.LANES[ws.pans[j.pan].l]; j.y1 = ws.pans[j.pan].y - 14 - FOOT; }
      if (j.n === undefined) { p.hop = null; return; }
      if (leaping(p)) { h.px = p.x; h.py = p.y; if (j.pan != null || j.ashore || j.wet) landed(ws, p, j); else if (!j.knocked) sound(ws, p.x, p.y + FOOT, WALK_R, 'step'); }
      return;
    }
    if (h.pan != null) return onPan(ws, p);
    const d = Math.hypot(p.x - h.px, p.y - h.py); h.px = p.x; h.py = p.y; if (h.quiet < 9999) h.quiet++;
    const her = !ws.mom && !ws.wake && M.inMom(p.x, p.y + FOOT, 0.94); p.lift = her ? breath(ws).up : 0;
    if (p.bot || p.hover?.on || d > 40) { h.still = 0; return; }
    if (d < 0.5) { h.still++; h.run = false; return; }
    h.still = 0; h.step++; h.run = !!p.keys?.shift && !p.winded;
    if (h.step % 6 === 0 && !p.jar) brush(ws, p);
    if (h.step % 40 === 5) { const c = M.country(p.x, p.y + FOOT); if (PLACES[c] && !ws.seen[c] && !(c === 'violet' && p.x < 3000 && ws.cub.s === 'hide' && ws.cub.n === 0)) { ws.seen[c] = 1; say(p, PLACES[c]); } }
    if (p.jar) { h.ran = 0; h.run = false; } // (out of the bottle: not a sound)
    else if (h.run) {
      h.quiet = 0; if (h.step % 12 === 1 || !h.ran) sound(ws, p.x, p.y + FOOT, ws.felt ? RUN_R * 0.6 : RUN_R, 'run'); h.ran = 1;
      if (!(ws.taught & 256)) { ws.taught |= 256; say(p, 'RUNNING IS LOUD. SEE HOW FAR THE RING GOES?'); }
    } else { h.ran = 0; if (h.step % 24 === 1) sound(ws, p.x, p.y + FOOT, (inHollow(p) && ws.deep === S.HOLLOW ? DARK_WALK_R : WALK_R) * (ws.felt ? 0.6 : 1), 'step'); }
    // caps that throw you up in the air
    M.SPRINGS.forEach(([x, y], i) => {
      if (Math.abs(p.x - x) > 34 || Math.abs(p.y + FOOT - y + 8) > 20 || p.hop) return; const [dx, dy] = ASIDE[p.face]; ws.sprung = { i, b: ws.beat };
      for (const [r, s] of [[250, 1], [210, 1], [170, 1], [130, 1], [90, 1], [70, 1], [90, -1]]) { const a = x + dx * r * s, b = y + dy * r * s; if (!shut(ws, a, b) && !shut(ws, a - 14, b) && !shut(ws, a + 14, b) && !shut(ws, a, b + 14)) { leap(p, a, b, 38, 150, { spring: 1 }); sound(ws, x, y, 260, 'spring'); return; } }
    });
    // sprinting into a bell rings it
    if (h.run && ws.deep >= S.VALLEY && !ws.mom) M.BELLS.forEach(([x, y], i) => { if (Math.abs(p.x - x) < 34 && Math.abs(p.y + FOOT - y) < 24 && ws.beat - (ws.bells[i] ?? -99) > 60) ring(ws, i); });
  },

  tick(state, ws, players) {
    if (!ws.cords || ws.minis || ws.q) tidy(ws); // (a save from before)
    ws.beat++; ws.sounds = ws.sounds.filter(s => ws.beat - s.b < 44);
    const fresh = ws.sounds.filter(s => !s.o); for (const s of fresh) s.o = 1;
    for (const f of state?.moveFx ?? []) if (f.kind === 'slash' && !f.hu) { f.hu = 1; const p = players.find(q => q.id === f.who); if (p && !p.jar) sound(ws, p.x, p.y + FOOT, 150, 'slash'); }
    for (const p of players) carried(ws, p);
    if (ws.beat % 30 === 1) { const p = players.find(q => q.id === ws.cub.who) ?? people(players)[0], n = p && this.next(ws, p); ws.goal = n ? [Math.round(n.x), Math.round(n.y)] : null; }
    if (!ws.meet && !ws.wake) { glassTick(ws, players); feltTick(ws, players); thudsTick(ws, players); folkTick(ws, players, fresh); if (ws.step !== S.RUN) wildTick(state ?? {}, ws, players, fresh); }
    if (!ws.meet && !ws.wake) taleTick(ws, players, fresh);
    for (const o of [...ws.pods]) if (++o.t >= POD_T) { ws.pods.splice(ws.pods.indexOf(o), 1); if (o.i >= 0 && o.i < M.BELLS.length) ring(ws, o.i); else if (o.i >= 0) { ws.bells[o.i] = ws.beat; sound(ws, o.x1, o.y1, 1900, 'bell'); } else sound(ws, o.x1, o.y1, POD_R, 'pod'); ws.popped = { x: o.x1, y: o.y1, b: ws.beat }; }
    cubTick(ws, players, fresh); necksTick(ws, players, fresh); pansTick(ws, players); burlTick(ws, players, fresh);
    if (ws.deep === S.HOLLOW) hollowTick(ws, players, fresh);
    else if (ws.deep === S.VALLEY) valleyTick(ws, players);
    else if (ws.wake) wakeTick(ws, players);
    else if (ws.meet) meetTick(ws, players);
    else if (ws.deep === S.CORDS) cordsTick(ws, players, fresh);
    if (ws.mom && (ws.step !== S.RUN || people(players).some(p => p.hu?.ride))) momTick(ws, players);
    if (ws.egg === 3 && ws.beat - ws.eggAt > 90) { ws.egg = 4; ws.eggAt = ws.beat; tell(players, M.EGG[0], M.EGG[1], 700, 'IT KNOCKED BACK, AND THEN IT CAME OUT.'); }
  },

  foes, // what the moves can hit
  target: (state, ws, p) => reachFor(ws, p),
  use(state, ws, p) {
    const h = me(p), t = reachFor(ws, p);
    if (!t) {
      if (h.pods > 0 && !p.hop && h.pan == null && !(h.out > 0) && !(h.down > 0) && !ws.meet && !ws.wake) { const [x, y, i] = aim(ws, p); h.pods--; h.threw = ws.beat; ws.pods.push({ x0: Math.round(p.x), y0: Math.round(p.y + FOOT), x1: Math.round(x), y1: Math.round(y), t: 0, i }); }
      return;
    }
    if (t.kind === 'back') board(ws, p, t.i);
    else if (t.kind === 'song') { if (!(ws.song > 0)) say(p, 'HOLD E. LET IT PLAY TO THE END.'); }
    else if (t.kind === 'radio') { ws.radio = 1; ws.radioAt = ws.beat; say(p, 'FOUR NOTES ARE MISSING. IT IS CLEARER WHEN YOU FACE NORTH.'); }
    else if (t.kind === 'part') takePart(ws, p, t.i, Object.values(state?.players ?? { 1: p }).filter(q => q.area === 'planet'));
    else if (t.kind === 'feed') feed(ws, p);
    else if (t.kind === 'pod') { ws.bush[t.i] = ws.beat; h.pods = MAX_PODS; if (!(ws.taught & 512)) { ws.taught |= 512; say(p, 'SEED PODS. E THROWS ONE. THEY GO BANG.'); } }
    else if (t.kind === 'bell') ring(ws, t.i);
    else if (t.kind === 'tall') strikeTall(ws, p, t.i);
    else if (t.kind === 'log') knock(ws, p, t.i);
    else if (t.kind === 'chime') { ws.chimes = [...ws.chimes, [t.i, ws.beat]].slice(-5); sound(ws, CHIME_AT[t.i][0], CHIME_AT[t.i][1], 240, 'chime'); const n = new Set(ws.chimes.filter(c => ws.beat - c[1] < 900).map(c => c[0])).size; if (n === 5 && !ws.tune) { ws.tune = ws.beat; say(p, 'ALL FIVE. A TUNE, BY ACCIDENT.'); } else say(p, LINES.chime[t.i]); }
    else if (t.kind === 'felt') { ws.felt = 1; say(p, 'FELT, UNDER YOUR BOOTS. NOW YOUR STEPS ARE SOFTER.'); }
    else if (t.kind === 'egg') { if (ws.beat - ws.eggAt < 40) return; ws.egg = Math.min(3, ws.egg + 1); ws.eggAt = ws.beat; sound(ws, M.EGG[0], M.EGG[1], 200, 'knock'); say(p, ['', 'KNOCK. KNOCK.', 'SOMETHING INSIDE KNOCKED BACK.', 'KNOCK KNOCK. A CRACK.'][ws.egg]); }
    else if (t.kind === 'peg') { sound(ws, t.x, t.y, 300, 'cord'); say(p, ws.mom ? 'OLD GOLD STRING. IT HOLDS NOBODY NOW.' : 'GOLD STRING, SPUN LIKE A WEB. BELOW, A HILL BREATHES.'); }
    else if (t.kind === 'climb') { h.ride = 1; h.px = p.x; ws.mom.t = 0; say(p, 'UP YOU GO. SHE HAS NOT NOTICED. E: GET OFF.'); }
    else if (t.kind === 'off') { const [x, y] = onTrail(p.x, p.y - 300); h.ride = 0; leap(p, x, y, 44, 40); p.hop.h = 90; }
    else { if (t.kind === 'cub') ws.cub.hug = ws.beat; say(p, LINES[t.kind][Math.floor(ws.beat / 60) % LINES[t.kind].length]); }
  },

  /** Where the story goes on: the pin on the map, the way the radio pulls and the ears of the cub all go by it. */
  next(ws, p) {
    const h = me(p), to = (x, y) => ({ x, y }), fx = p.x, fy = p.y + FOOT, s = ws.step; if (ws.won || ws.finale || ws.meet || ws.wake || h.ride) return null;
    if (s === S.RUN) { const i = CHECK.findIndex(([x, y]) => Math.hypot(x - fx, y - fy) < 420), n = Math.max(i, ws.it.check ?? 0) + 1; return to(...(CHECK[n] ?? RADIO)); }
    if (!ws.radio && fx < 4600 && fy > 5300) return to(...RADIO);
    const k = loosePart(ws), part = k >= 0 ? to(...PART[k]) : null;
    if (s <= S.FRUIT) { if (fy > 5100 && fx < 4300) return to(2390, 5120); if (part) return part; const f = ws.necks.reduce((a, b) => (Math.hypot(b.x - fx, b.y - fy) < Math.hypot(a.x - fx, a.y - fy) ? b : a)); return to(f.x, f.y); }
    if (west(p)) return h.pan != null ? to(6000, 2960) : fy > 5100 && fx < 4300 ? to(2390, 5120) : to(4790, 2960);
    if (s === S.RIVER) return to(6000, 2960);
    if (fx < 6980 && fy < 9000) return to(6980, 3000);
    if (s === S.BURL) { if (part) return part; const w = ws.walls.filter(Boolean).length; if (w === 0) return to(8940, 2720); if (w === 1) return to(10450, 2120); return h.pods > 0 ? to(11740, 1090) : to(...M.PODS[0]); }
    const east = fx > 16300, low = inHollow(p); if (low || (fx > 12640 && fy > 5000 && fx < 15900)) return to(16010, 7700); if (inValley(p)) return to(12740, 8680);
    if (!east && fy < 7000) return fx < 12000 && fy < 4700 ? to(12050, 1080) : to(16160, 2560);
    const south = fy > 7500, flat = fy > 4100 && !south;
    if (s === S.MUTE) return flat ? to(M.FELT.x, M.FELT.y0 - 30) : to(20700, 4400);
    if (s === S.VIOLET) { if (part) return part; if (!south) return flat ? to(18700, 7700) : to(20700, 4400); const n = Math.min(1, ws.thuds.at + 1); return to(M.TRUNKS[n][0], M.TRUNKS[n][1] + 40); }
    if (south) return to(18700, 7350); if (flat) return to(20700, 3700); if (part) return part;
    let best = null, d = 1e9; M.TALLS.forEach(([x, y], i) => { const e = Math.hypot(x - fx, y - fy); if (ws.beat - ws.glass.sing[i] > SING_T && e < d) { d = e; best = [x, y + 40]; } }); return best ? to(...best) : null;
  },
  /** One thing at a time, in plain words, and where. The last row is the song. */
  objectives: ws => rows(ws, { walls: ws.walls.filter(Boolean).length, beats: beats(ws), sing: singing(ws) }),  music(ws, p) {
    if (ws.step === S.RUN) return ws.finale || ws.song > 0 ? 'hush_dark' : 'hush_wild';
    if (ws.wake || ws.won) return 'hush';
    if (['pass', 'hunt', 'sniff', 'guard'].includes(ws.it?.s) && dist(ws.it, p.x, p.y) < 1000) return 'hush_dark'; // it is near
    if (Object.values(ws.foes ?? {}).some(f => f.k === 'yowl' && f.s !== 'idle' && dist(f, p.x, p.y) < 900)) return 'hush_wild'; // a pack is after you
    if ((ws.deep === S.HOLLOW && inHollow(p)) || (ws.deep >= S.VALLEY && (inValley(p) || inHollow(p)))) return 'hush_dark';
    const c = M.country(p.x, p.y + FOOT); return c === 'violet' || c === 'mute' ? 'hush_violet' : c === 'glass' || c === 'high' ? 'hush_glass' : 'hush';
  },
};
export { S, breath, gust, inHollow, inValley, NEED, AT, shut, freeNear, nearest, dist, FOOT };
