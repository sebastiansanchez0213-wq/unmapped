// Hush: the Quiet One. It is blind and it hunts by ear: in the dark hollow, over the valley, and in the fight round the
// sleeper, where the only thing that can cut her cords is its own blades. Then she wakes. No drawing, no input.

import { LAMPS, MOM, FACE_AT, CORDS, cordX, BELLS, PODS, STONES, inMom, level } from './hushmap.js';
import { FOOT, S, POD_R, BELL_R, say, tell, me, people, nearest, sound, heard, leap, freeNear, blocked, rocky, dist, stroll } from './hushcore.js';
import { shove } from './hushherd.js';

// ---- the hollow: lamps that open for whoever stands still, and something walking between them
export const LIGHT_T = 110, LAMP_NEAR = 125, SAFE_R = 230;
export const inHollow = p => p.x > 12950 && p.y + FOOT > 4300 && p.y + FOOT < 11000 && level(p.x, p.y + FOOT) < 0;
export const newQuiet = () => ({ x: 14900, y: 7500, s: 'roam', t: 0, tx: 14900, ty: 7500, face: -1, turn: 0 });
export const lit = ws => ws.lamps.filter(v => v >= LIGHT_T).length;
const lampNear = (ws, x, y, r) => LAMPS.some(([a, b], i) => ws.lamps[i] >= LIGHT_T && Math.hypot(a - x, b - y) < r);

export function hollowTick(ws, players, fresh) {
  const here = people(players).filter(inHollow), q = ws.q; q.t++;
  LAMPS.forEach(([x, y], i) => {
    if (ws.lamps[i] >= LIGHT_T) return;
    if (heard(fresh, x, y)) { if (ws.lamps[i] > 20) tell(here, x, y, 420, 'THE WHIRLS SCATTERED. QUIET, AND STAND STILL.'); ws.lamps[i] = 0; return; }
    const p = here.find(o => Math.hypot(o.x - x, o.y + FOOT - y) < LAMP_NEAR && me(o).still > 8);
    ws.lamps[i] = p ? ws.lamps[i] + 1 : Math.max(0, ws.lamps[i] - 1);
    if (ws.lamps[i] < LIGHT_T) return;
    ws.lastLamp = i; const n = lit(ws);
    if (n === LAMPS.length) { ws.step = S.VALLEY; ws.gate = 1; ws.gateAt = ws.beat; q.s = 'leave'; q.t = 0; say(p, 'LIGHT EVERYWHERE. THE VINES LET GO, IN THE WEST.'); }
    else say(p, n === 1 ? 'IT OPENED. THE THING IN THE DARK KEEPS AWAY.' : `${LAMPS.length - n} MORE. IT IS STILL OUT THERE.`);
  });
  if (q.s === 'leave') return;
  if (!here.length) { if (q.s !== 'roam') { q.s = 'roam'; q.t = 0; } return; }
  const s = heard(fresh.filter(o => o.k !== 'tick' && o.k !== 'ouch'), q.x, q.y, 120); // even a footstep, down here
  if (s && !['raise', 'cut', 'carry'].includes(q.s)) { q.s = 'seek'; q.t = 0; q.tx = s.x; q.ty = s.y; }
  const go = (x, y, sp) => { const ox = q.x, oy = q.y, there = stroll(q, x, y, sp, (a, b) => rocky(a, b)); if (lampNear(ws, q.x, q.y, SAFE_R)) { q.x = ox; q.y = oy; q.edge = (q.edge ?? 0) + 1; return q.edge > 40; } q.edge = 0; return there; };
  if (q.s === 'roam') {
    if (go(q.tx, q.ty, 1.5) || q.t > 420) { q.t = 0; q.s = 'listen'; }
  } else if (q.s === 'listen') { if (q.t > 90) { q.s = 'roam'; q.t = 0; const p = here[ws.beat % here.length], a = ws.beat * 0.61, [x, y] = freeNear(p.x + Math.cos(a) * 520, p.y + Math.sin(a) * 400); q.tx = Math.max(13300, Math.min(15500, x)); q.ty = Math.max(5100, Math.min(9900, y)); } }
  else if (q.s === 'seek') { const near = dist(q, q.tx, q.ty); if (near < 66 || go(q.tx, q.ty, near > 500 ? 3 : 2.3) || q.t > 520) { q.s = 'sniff'; q.t = 0; } }
  else if (q.s === 'sniff') { if (q.t > 110) { q.s = 'listen'; q.t = 0; } }
  // too near, and moving
  if (['roam', 'listen', 'seek', 'sniff'].includes(q.s)) { const p = here.find(o => !o.hop && !o.jar && !(o.hover?.on) && !(me(o).out > 0) && me(o).still < 2 && dist(q, o.x, o.y + FOOT) < 92); if (p && !lampNear(ws, p.x, p.y + FOOT, SAFE_R)) { q.s = 'raise'; q.t = 0; q.tx = p.x; q.ty = p.y + FOOT; q.face = p.x < q.x ? -1 : 1; } }
  if (q.s === 'raise' && q.t > 27) {
    q.s = 'cut'; q.t = 0; sound(ws, q.x, q.y, 260, 'blade');
    for (const p of here) if (dist(q, p.x, p.y + FOOT) < 118 && !p.hop && !p.jar && !p.hover?.on) { me(p).out = 46; p.frozen = 46; say(p, 'IT DROPPED YOU OUTSIDE. YOU ARE ONLY A NOISE TO IT.'); }
  } else if (q.s === 'cut' && q.t > 40) { q.s = 'listen'; q.t = 0; }
}
/** Being carried off: half way through the dark you are somewhere else. */
export function carried(ws, p) {
  const h = me(p); if (!(h.out > 0)) return; p.frozen = 2;
  if (--h.out === 22) { const [x, y] = h.outTo ?? (ws.step === S.VALLEY ? h.safe ?? STONES[0] : ws.lastLamp >= 0 ? [LAMPS[ws.lastLamp][0], LAMPS[ws.lastLamp][1] + 60] : [15600, 7570]), [a, b] = freeNear(x, y); h.outTo = null; p.x = a; p.y = b - FOOT; h.px = p.x; h.py = p.y; h.still = 0; ws.cub.x = a + 40; ws.cub.y = b; ws.cub.path = []; }
}

// ---- the valley: her breath covers your steps, until it stops
export const IN_T = 176, HUSH_T = 112, WARN_T = 30;
/** Where she is in a breath. */
export function breath(ws) {
  if (ws.won || ws.wake) return { loud: true, warn: false, up: 0, k: 0 };
  const k = ws.beat % (IN_T + HUSH_T), loud = k < IN_T; // she swells while it is loud, and is quite still in the hush
  return { loud, warn: loud && k > IN_T - WARN_T, k: loud ? k : k - IN_T, up: loud ? (k < 34 ? 4 : k < 128 ? 8 : k < 160 ? 4 : 0) : 0 };
}
export const inValley = p => p.x > 7150 && p.x < 12640 && p.y + FOOT > 4700 && p.y + FOOT < 10250 && level(p.x, p.y + FOOT) === 0;

export function valleyTick(ws, players) {
  const b = breath(ws), here = people(players).filter(inValley), q = ws.q; q.t++;
  if (b.loud && b.k === 1 && here.length) sound(ws, MOM.x - 1140, MOM.y + 560, 900, 'breath');
  ws.cub.flat = here.length && (b.warn || !b.loud) ? 1 : 0;
  if (q.s === 'leave' || q.s === 'roam' || q.s === 'sniff' || q.s === 'listen' || q.s === 'seek') { if (here.length) { q.s = 'watch'; q.t = 0; [q.x, q.y] = [9880, 6560]; } return; }
  if (q.s === 'pounce') { if (q.t > 50) { q.s = 'watch'; q.t = 0; [q.x, q.y] = [9880, 6560]; } }
  if (b.warn && !(ws.taught & 64) && here.length) { ws.taught |= 64; for (const p of here) say(p, 'HER BREATH HIDES YOUR STEPS. IT IS STOPPING. FREEZE.'); }
  for (const p of here) {
    const h = me(p); if (h.out > 0 || p.hover?.on) continue;
    if (b.loud) { h.alert = 0; if (b.k === 2 && h.still > 40) h.safe = [Math.round(p.x), Math.round(p.y + FOOT)]; continue; }
    if (h.still === 0 && b.k > 16) h.alert = (h.alert ?? 0) + (h.run ? 5 : 1);
    if (h.alert > 15) { h.alert = 0; h.out = 50; q.s = 'pounce'; q.t = 0; q.x = p.x + 70; q.y = p.y + FOOT - 6; q.face = -1; sound(ws, p.x, p.y + FOOT, 240, 'blade'); say(p, 'IT HEARD THAT. BACK YOU GO.'); }
    else if (h.alert === 6) say(p, 'SHH.');
  }
  // whichever way you come: to her face, or up onto her, or round her for long enough
  const p = here.find(o => { const h = me(o); if (h.out > 0 || o.hop) return false; const on = inMom(o.x, o.y + FOOT, 1.1); h.near = on ? (h.near ?? 0) + 1 : 0; return Math.hypot(o.x - FACE_AT[0], o.y + FOOT - FACE_AT[1]) < 260 || h.near > (o.x < MOM.x ? 30 : 240); });
  if (p) { ws.step = S.QUIET; ws.meet = { t: 0, id: p.id }; ws.cub.flat = 0; }
}

// ---- nose to nose, and then the noise
export const MEET_T = 400;
export const NOSE = [MOM.x - 1140, MOM.y + 660];
export function meetTick(ws, players) {
  const m = ws.meet, c = ws.cub, q = ws.q; m.t++; c.s = 'scene'; c.go = 0; c.flat = 0;
  for (const p of people(players)) if (inValley(p)) { p.frozen = 2; me(p).still = 9; }
  const to = (x, y, sp) => { c.go = 1; return stroll(c, x, y, sp, () => false); }, bx = CORDS[0][1][0], by = CORDS[0][1][1];
  if (m.t === 46 && dist(c, NOSE[0], NOSE[1]) > 330) { c.x = NOSE[0] + 520; c.y = NOSE[1] + 130; } // from wherever it was, it runs to her
  if (m.t < 100) { if (to(NOSE[0] + 60, NOSE[1] + 12, c.x > NOSE[0] + 300 ? 9 : 4)) { c.go = 0; c.face = -1; } }
  else if (m.t < 170) { c.face = -1; c.nuz = m.t % 24 < 12 ? 1 : 0; if (m.t === 120) for (const p of people(players)) say(p, 'IT IS HER CUB. SHE DOES NOT WAKE.'); }
  else if (m.t < 240) { c.nuz = 0; if (to(bx + 30, by + 14, 4.4)) { c.go = 0; c.face = -1; } }
  else if (m.t < 262) { c.face = -1; c.nuz = m.t % 8 < 4 ? 1 : 0; }
  else if (m.t === 262) { sound(ws, bx, by, 1300, 'cord'); ws.twang = { k: 0, b: ws.beat }; for (const p of people(players)) say(p, 'GOLD STRING. IT HUMS WHEN BITTEN.'); }
  if (m.t === 300) { q.s = 'fall'; q.t = 0; q.x = bx + 330; q.y = by - 40; q.face = -1; }
  if (m.t > 300) { q.t++; if (m.t > 326) { c.face = -1; to(bx - 220, by + 60, 5); } if (m.t === 322) sound(ws, q.x, q.y, 500, 'blade'); }
  if (m.t >= MEET_T) { ws.meet = null; c.s = 'follow'; c.who = m.id; c.path = []; startFight(ws, players, [bx + 330, by - 40]); }
}

// ---- the fight. You cannot hurt it. It cuts wherever it hears you, so be heard in the right place, and be gone.
export const CLICK = 7.5; // how fast its click travels
export const CORD_N = 2, HIT_R = 66, BLADE = 112, SWEEP_R = 158, HP = 4;
const T = { turn: [18, 15, 13], crouch: [40, 34, 30], fly: 18, stuck: 74, recover: 38, raise: 32, rear: 44 };
export function startFight(ws, players, [x, y] = [MOM.x + 60, MOM.y - 260]) {
  ws.fight = { state: 'intro', t: 0, s: 'listen', st: 0, x, y, face: -1, tx: x, ty: y, lift: 0, cuts: [CORD_N, CORD_N, CORD_N], known: [], ping: 0, stalk: 0, ignore: 0, wx: x, wy: y };
  for (const p of people(players)) { const h = me(p); h.hp = HP + Math.min(2, ws.tries); h.inv = 60; h.down = 0; }
  tell(players, x, y, 3000, ws.tries ? 'IT HAS SPUN THE STRINGS AGAIN.' : 'IT IS BLIND. IT LEAPS AT NOISE. USE THAT.');
}
export const snapped = f => f.cuts.filter(n => n <= 0).length;
export const fightHp = ws => HP + Math.min(2, ws.tries);

/** A bell is struck: it swings, and the whole valley hears it. */
export function ring(ws, i, far = BELL_R) { const [x, y] = BELLS[i]; ws.bells[i] = ws.beat; sound(ws, x, y, far, 'bell'); ws.sounds[ws.sounds.length - 1].i = i; }

/** Blows land on it, but they only daze it: the strings are what has to go, and only its own leaps can cut them. Enough of them while it is
 *  down and it reels for a while, deaf, and the next string it hits frays twice as far. Then it is on its guard for a good while. */
export const NERVE = 24, REEL = 95, GUARD = 600;
export function quietFoe(ws, players) {
  const f = ws.fight; if (!f || f.t < 40 || f.s === 'stalk') return []; // unseen, it cannot be aimed at
  return [{ x: f.x, y: f.y - FOOT - 24 - (f.lift ?? 0) * 0.8, r: 48, key: 'huq', hp: f.nerve ?? NERVE, max: NERVE, boss: true, hit: (p, out, dmg) => daze(ws, p, players, dmg) }];
}
function daze(ws, p, players, dmg) {
  const f = ws.fight; if (!f) return; const d = Math.min(8, Number.isFinite(dmg) ? dmg : 3), down = ['stuck', 'recover', 'hark', 'raise'].includes(f.s); f.hurt = 10;
  if (f.reel > 0 || f.t < (f.guard ?? 0) || f.s === 'fly') { f.clang = ws.beat; return; } // nothing more to be had for now
  if (!f.told3) { f.told3 = 1; say(p, 'BLOWS ONLY DAZE IT. IT HAS TO CUT THE STRINGS ITSELF.'); }
  f.nerve = Math.round(((f.nerve ?? NERVE) - d * (down ? 1 : 0.34)) * 10) / 10; if (!down) f.clang = ws.beat; if (f.nerve > 0) return;
  f.nerve = NERVE; f.reel = REEL; f.guard = f.t + REEL + GUARD; f.deep = 1; f.s = 'recover'; f.st = 0; f.near = 0; f.quick = 0; ws.wave = null; sound(ws, f.x, f.y, 200, 'clang'); tell(players, f.x, f.y, 3000, 'IT REELS. THE NEXT STRING IT HITS FRAYS TWICE AS FAR.');
}

export function fightTick(ws, players, fresh) {
  const f = ws.fight, all = people(players).filter(p => inValley(p) && dist({ x: MOM.x, y: MOM.y }, p.x, p.y) < 2500), here = all.filter(p => !(me(p).down > 0)), ph = Math.min(2, snapped(f));
  if (!all.length) { ws.fight = null; ws.rest = 0; return; } // everyone has gone home
  f.t++; f.st++; f.ph = ph; f.lift = 0; if (f.hurt > 0) f.hurt--; if (f.reel > 0) { f.reel--; f.st = Math.min(f.st, 2); } ws.cub.flat = 0; ws.cub.ear = [Math.round(f.x), Math.round(f.y), ws.beat];
  for (const p of all) { const h = me(p); if (!Number.isFinite(h.hp) || !(f.ids ??= []).includes(p.id)) { (f.ids ??= []).push(p.id); if (!(h.hp > 0)) { h.hp = fightHp(ws); h.down = 0; h.inv = 60; } } } // somebody who came later gets hearts too
  for (const p of here) if (me(p).inv > 0) me(p).inv--;
  const set = s => { f.s = s; f.st = 0; }, crouch = (x, y, quick = 0) => { f.tx = Math.round(x); f.ty = Math.round(y); f.quick = quick; f.face = x < f.x ? -1 : 1; set('turn'); };
  // what does it hear?
  if (f.s === 'listen' || f.s === 'stalk') {
    const s = fresh.filter(q => !['blade', 'breath', 'ping', 'cord', 'burl', 'clang'].includes(q.k) && Math.hypot(q.x - f.x, q.y - f.y) < (q.k === 'bell' ? 9999 : q.k === 'pod' ? 1200 : q.r)).sort((a, b) => b.r - a.r)[0];
    if (s && f.st > [26, 18, 12][ph]) {
      const stale = s.k === 'bell' && (ph === 2 || (ph === 1 && f.known.includes(s.i)));
      if (stale) { f.nod = 30; if (f.ignore++ % 2 === 0) tell(players, f.x, f.y, 3000, ph === 2 ? 'IT IS USED TO BELLS NOW. THROW A POD, OR RUN.' : 'IT IS USED TO THAT BELL NOW.'); }
      else if (s.r > 200 || Math.hypot(s.x - f.x, s.y - f.y) < 330) { if (s.k === 'bell') f.known.push(s.i); crouch(s.x, s.y); }
    }
  }
  if (f.nod > 0) f.nod--;
  if (f.s === 'listen') {
    const [p, d] = nearest(here, f.x, f.y); // it drifts towards wherever it last heard something
    if (dist(f, f.wx, f.wy) > 30) stroll(f, f.wx, f.wy, 1.2, () => false); else if (f.st % 120 === 60) { const a = f.t * 0.9; f.wx = MOM.x + Math.cos(a) * 760; f.wy = MOM.y + 330 + Math.sin(a) * 420; }
    f.ping++;
    if (p && d < 146 && me(p).still < 2 && !p.hop) { set('raise'); f.face = p.x < f.x ? -1 : 1; }
    else if (ph >= 1 && f.ping > 380) { f.ping = 0; set('rear'); if (!f.told) { f.told = 1; tell(players, f.x, f.y, 3000, 'IT IS GOING TO CLICK. STAND STILL WHEN IT PASSES.'); } }
    else if (ph === 2 && f.st > 190) { set('stalk'); if (!f.told2) { f.told2 = 1; tell(players, f.x, f.y, 3000, 'WHERE DID IT GO? WATCH THE EARS OF THE CUB.'); } }
  } else if (f.s === 'stalk') { // no sound, and hardly any shape
    const [p, d] = nearest(here, f.x, f.y); if (p && d > 190) stroll(f, p.x, p.y + FOOT, 2.3, () => false);
    if (p && ((d < 230 && f.st > 100) || f.st > 330)) { crouch(p.x, p.y + FOOT, 1); f.near = 1; }
  } else if (f.s === 'turn') { if (f.st >= T.turn[ph]) set('crouch'); }
  else if (f.s === 'crouch') { if (f.st >= T.crouch[ph] - (f.quick ? 2 : 0)) { f.x0 = f.x; f.y0 = f.y; set('fly'); } }
  else if (f.s === 'fly') {
    const u = Math.min(1, f.st / T.fly); f.x = f.x0 + (f.tx - f.x0) * u; f.y = f.y0 + (f.ty - f.y0) * u; f.lift = Math.round(4 * 150 * u * (1 - u));
    if (u >= 1) land(ws, players, here);
  } else if (f.s === 'stuck') { if (f.st >= T.stuck) { set('listen'); f.wx = f.x; f.wy = f.y; } }
  else if (f.s === 'recover') { if (f.st >= T.recover) { set('listen'); f.wx = f.x; f.wy = f.y; } }
  else if (f.s === 'raise') { if (f.st === T.raise) { sound(ws, f.x, f.y, 240, 'blade'); for (const p of here) if (dist(f, p.x, f.y + (p.y + FOOT - f.y) * 1.25) < SWEEP_R) hurt(ws, p, f); } if (f.st > T.raise + 34) { set('listen'); f.wx = f.x; f.wy = f.y; } }
  else if (f.s === 'rear') { if (f.st === T.rear) { ws.wave = { x: Math.round(f.x), y: Math.round(f.y), b: ws.beat, ids: [] }; set('hark'); } }
  else if (f.s === 'hark') { if (f.st > 104) { set('listen'); f.wx = f.x; f.wy = f.y; } }
  // the click that goes out and comes back
  const w = ws.wave; if (w) {
    const r = (ws.beat - w.b) * CLICK; if (r > 1000) ws.wave = null;
    else for (const p of here) { const d = Math.hypot(p.x - w.x, p.y + FOOT - w.y); if (Math.abs(d - r) < 9 && !w.ids.includes(p.id)) { w.ids.push(p.id); if (me(p).still < 3 && (f.s === 'hark' || f.s === 'listen')) { say(p, 'IT HEARD THE CLICK BOUNCE OFF YOU.'); crouch(p.x, p.y + FOOT, 1); ws.wave = null; break; } } }
  }
  if (here.length === 0) lose(ws, all);
}
function land(ws, players, here) {
  const f = ws.fight; f.s = 'recover'; f.st = 0; sound(ws, f.x, f.y, 300, 'blade'); f.struck = ws.beat;
  for (const p of here) { const dx = Math.abs(p.x - f.x), dy = Math.abs(p.y + FOOT - f.y); if (dx ** 2 + (dy * 1.2) ** 2 < HIT_R ** 2 || (dx < BLADE && dy < 24)) hurt(ws, p, f); }
  BELLS.forEach(([x, y], i) => { if (Math.abs(x - f.x) < BLADE && Math.abs(y - f.y) < 50) ws.bells[i] = ws.beat; });
  for (let k = 0; k < 3; k++) {
    const [[, ay], [, by]] = CORDS[k]; if (f.cuts[k] <= 0 || f.y < ay + 10 || f.y > by - 10 || Math.abs(cordX(k, f.y) - f.x) > BLADE - 4 + (snapped(f) === 2 ? 52 : 0)) continue; // by the last one it swings wider
    const deep = snapped(f) > 0 && f.deep && f.cuts[k] > 1; if (deep) f.deep = 0; f.cuts[k] -= snapped(f) === 0 || deep ? 2 : 1; ws.twang = { k, b: ws.beat }; f.s = 'stuck'; sound(ws, f.x, f.y, 1200, 'cord');
    const n = snapped(f);
    if (f.cuts[k] > 0) tell(players, f.x, f.y, 3000, 'THE CORD IS FRAYED. THAT ONE AGAIN.');
    else if (n < 3) { ws.snap = { k, b: ws.beat, y: Math.round(f.y) }; tell(players, f.x, f.y, 3000, n === 1 ? 'ONE CORD CUT. IT DOES NOT KNOW IT DID THAT.' : 'TWO. IT IS LISTENING FOR YOUR FEET NOW.'); f.known = [...f.known]; f.ping = n === 1 ? 200 : 120; }
    else { ws.snap = { k, b: ws.beat, y: Math.round(f.y) }; ws.wake = { t: 0, fx: Math.round(f.x), fy: Math.round(f.y), face: f.face }; ws.fight = null; ws.wave = null; ws.step = S.AWAKE; }
    return;
  }
}
function hurt(ws, p, from) {
  const h = me(p); if (h.inv > 0 || h.down > 0 || p.hover?.on || p.untouched) return;
  h.hp--; h.inv = 70; h.hitAt = ws.beat; sound(ws, p.x, p.y + FOOT, 90, 'ouch');
  if (h.hp <= 0) { h.down = 1; p.frozen = 3; return; }
  const a = Math.atan2(p.y + FOOT - from.y, p.x - from.x) || 0; shove(p, Math.cos(a), Math.sin(a), from, 130);
}
/** Everyone is down: it goes back to its place, and so do you. The story stays where it was. */
function lose(ws, all) {
  ws.fight = null; ws.wave = null; ws.tries++; ws.rest = 170; ws.q = { ...newQuiet(), x: 9880, y: 6560, s: 'watch' };
  all.forEach((p, i) => { const h = me(p), [x, y] = freeNear(STONES[1][0] + i * 60, STONES[1][1] + 60); h.down = 0; h.hp = 0; h.inv = 0; p.hop = null; p.lift = 0; p.x = x; p.y = y - FOOT; h.px = p.x; h.py = p.y; p.frozen = 40; say(p, 'YOU STOPPED MAKING NOISE, SO IT FORGOT YOU.'); });
}
/** Close enough for it to come: anywhere on her or beside her. The stones where you are put back are well outside. */
export const nearHer = p => inMom(p.x, p.y + FOOT, 1.42) || Math.hypot(p.x - FACE_AT[0], p.y + FOOT - FACE_AT[1]) < 520;

// ---- she wakes
export const WAKE_T = 640, UP_AT = 150, RISE_T = 170, TALL = 264;
export function wakeTick(ws, players) {
  for (const p of people(players)) me(p).down = 0; // whoever was knocked down gets up to see it
  const w = ws.wake, c = ws.cub; w.t++; c.s = 'scene'; c.go = 0; c.flat = 0;
  for (const p of people(players)) if (inValley(p) || p.hop) {
    p.frozen = 2; const h = me(p); h.inv = 9;
    if (w.t === 12 && inMom(p.x, p.y + FOOT, 1.12)) { const [x, y] = freeNear(FACE_AT[0] + 60 + ((+p.id || 1) % 4) * 50, FACE_AT[1] + 36); leap(p, x, y, 46, 60); } // off her back, gently
  }
  if (w.t === 40 && Math.hypot(c.x - FACE_AT[0], c.y - FACE_AT[1]) > 420) { c.x = FACE_AT[0] - 420; c.y = FACE_AT[1] + 60; } // it comes running
  if (w.t < 110) { stroll(c, FACE_AT[0] + 150, FACE_AT[1] + 40, 6, () => false); c.go = 1; } else if (w.t > 470 && w.t < 540) { c.go = 1; stroll(c, NOSE[0] + 70, NOSE[1] + 30, 4, () => false); }
  if (w.t === 100) sound(ws, NOSE[0], NOSE[1], 700, 'mom');
  if (w.t === 360) { sound(ws, NOSE[0], NOSE[1], 1900, 'mom'); for (const p of people(players)) say(p, 'SHE MAKES ONE SOUND. IT IS VERY LOW.'); }
  w.lift = w.t < UP_AT ? 0 : Math.round(TALL * Math.min(1, (w.t - UP_AT) / RISE_T) ** 1.6 / 4) * 4;
  if (w.t < WAKE_T) return;
  ws.wake = null; ws.won = true; ws.wonAt = ws.beat; c.s = 'follow'; c.path = [];
  ws.mom = { x: MOM.x, y: MOM.y, i: 0, s: 'bow', t: 0, face: -1, go: 0 };
  for (const p of people(players)) say(p, 'IT IS GONE. EVERYTHING HERE FORGETS TO BE AFRAID.');
}
// ---- afterwards she walks her world, and lets you ride
export const LOOP = [[MOM.x, MOM.y], [7300, 7300], [4150, 7300], [4400, 4300], [8900, 3400], [12900, 3300], [13400, 7000]];
export const headSpot = m => [m.x + m.face * 1144, m.y + 660];
export const RIDE = { x: -800, y: 540 }; // where you sit, from her middle
export function momTick(ws, players) {
  const m = ws.mom; if (!m) return; m.t++;
  const riders = people(players).filter(p => p.hu?.ride);
  if (m.s === 'bow') { if (m.t > (riders.length ? 40 : 620)) { m.s = 'walk'; m.t = 0; m.i = (m.i + 1) % LOOP.length; } return; }
  const [x, y] = LOOP[m.i], d = dist(m, x, y), sp = Math.min(riders.length ? 5 : 1.5, 0.4 + m.t / 40, 0.5 + d / 60);
  if (d < 8) { m.s = 'bow'; m.t = 0; m.go = 0; return; }
  m.x += (x - m.x) / d * sp; m.y += (y - m.y) / d * sp; m.go += sp; if (Math.abs(x - m.x) > 60) m.face = x < m.x ? -1 : 1;
}
export { POD_R, PODS, blocked };
