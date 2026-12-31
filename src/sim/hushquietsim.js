// Hush: the sleeper. The lamps in the dark hollow, the valley that breathes, the three gold cords that hold her, which her cub
// bites through while you stand still beside it, and how she wakes and walks. No drawing, no input.

import { LAMPS, MOM, FACE_AT, CORDS, cordX, BELLS, PODS, STONES, inMom, level } from './hushmap.js';
import { FOOT, S, POD_R, BELL_R, say, tell, me, people, sound, heard, leap, freeNear, blocked, dist, stroll } from './hushcore.js';

// ---- the hollow: lamps that open for whoever stands still
export const LIGHT_T = 110, LAMP_NEAR = 125;
export const inHollow = p => p.x > 12950 && p.y + FOOT > 4300 && p.y + FOOT < 11000 && level(p.x, p.y + FOOT) < 0;
export const lit = ws => ws.lamps.filter(v => v >= LIGHT_T).length;

export function hollowTick(ws, players, fresh) {
  const here = people(players).filter(inHollow);
  LAMPS.forEach(([x, y], i) => {
    if (ws.lamps[i] >= LIGHT_T) return;
    if (heard(fresh, x, y)) { if (ws.lamps[i] > 20) tell(here, x, y, 420, 'THE WHIRLS SCATTERED. QUIET, AND STAND STILL.'); ws.lamps[i] = 0; return; }
    const p = here.find(o => Math.hypot(o.x - x, o.y + FOOT - y) < LAMP_NEAR && me(o).still > 8);
    ws.lamps[i] = p ? ws.lamps[i] + 1 : Math.max(0, ws.lamps[i] - 1);
    if (ws.lamps[i] < LIGHT_T) return;
    ws.lastLamp = i; const n = lit(ws);
    if (n === LAMPS.length) { ws.deep = S.VALLEY; ws.gate = 1; ws.gateAt = ws.beat; say(p, 'LIGHT EVERYWHERE. THE VINES LET GO, IN THE WEST.'); }
    else say(p, n === 1 ? 'IT OPENED. IT LIKES IT QUIET.' : `${LAMPS.length - n} MORE.`);
  });
}
/** Being carried off: half way through the dark you are somewhere else. */
export function carried(ws, p) {
  const h = me(p); if (!(h.out > 0)) return; p.frozen = 2;
  if (--h.out === 22) { const [x, y] = h.outTo ?? h.safe ?? STONES[0], [a, b] = freeNear(x, y); h.outTo = null; p.x = a; p.y = b - FOOT; h.px = p.x; h.py = p.y; h.still = 0; ws.cub.x = a + 40; ws.cub.y = b; ws.cub.path = []; }
}

// ---- the valley: her breath covers your steps, until it stops
export const IN_T = 176, HUSH_T = 112, WARN_T = 30;
/** Where she is in a breath. */
export function breath(ws) {
  if (ws.mom || ws.wake) return { loud: true, warn: false, up: 0, k: 0 };
  const k = ws.beat % (IN_T + HUSH_T), loud = k < IN_T; // she swells while it is loud, and is quite still in the hush
  return { loud, warn: loud && k > IN_T - WARN_T, k: loud ? k : k - IN_T, up: loud ? (k < 34 ? 4 : k < 128 ? 8 : k < 160 ? 4 : 0) : 0 };
}
export const inValley = p => p.x > 7150 && p.x < 12640 && p.y + FOOT > 4700 && p.y + FOOT < 10250 && level(p.x, p.y + FOOT) === 0;
const breathes = (ws, here) => { const b = breath(ws); if (b.loud && b.k === 1 && here.length) sound(ws, MOM.x - 1140, MOM.y + 560, 900, 'breath'); return b; };

export function valleyTick(ws, players) {
  const here = people(players).filter(inValley), b = breathes(ws, here);
  ws.cub.flat = here.length && (b.warn || !b.loud) ? 1 : 0;
  if (b.warn && !(ws.taught & 64) && here.length) { ws.taught |= 64; for (const p of here) say(p, 'HER BREATH HIDES YOUR STEPS. IT IS STOPPING. FREEZE.'); }
  for (const p of here) {
    const h = me(p); if (h.out > 0 || p.hover?.on) continue;
    if (b.loud) { h.alert = 0; if (b.k === 2 && h.still > 40) h.safe = [Math.round(p.x), Math.round(p.y + FOOT)]; continue; }
    if (h.still === 0 && b.k > 16) h.alert = (h.alert ?? 0) + (h.run ? 5 : 1);
    if (h.alert > 15) { h.alert = 0; h.out = 50; sound(ws, p.x, p.y + FOOT, 500, 'burl'); say(p, 'THE HILL HEARD THAT, AND ROLLED YOU BACK.'); }
    else if (h.alert === 6) say(p, 'SHH.');
  }
  // whichever way you come: to her face, or up onto her, or round her for long enough
  const p = here.find(o => { const h = me(o); if (h.out > 0 || o.hop) return false; const on = inMom(o.x, o.y + FOOT, 1.1); h.near = on ? (h.near ?? 0) + 1 : 0; return Math.hypot(o.x - FACE_AT[0], o.y + FOOT - FACE_AT[1]) < 260 || h.near > (o.x < MOM.x ? 30 : 240); });
  if (p) { ws.deep = S.CORDS; ws.meet = { t: 0, id: p.id }; ws.cub.flat = 0; }
}

// ---- nose to nose, and then the first bite
export const MEET_T = 340;
export const NOSE = [MOM.x - 1140, MOM.y + 660];
export function meetTick(ws, players) {
  const m = ws.meet, c = ws.cub; m.t++; c.s = 'scene'; c.go = 0; c.flat = 0;
  for (const p of people(players)) if (inValley(p)) { p.frozen = 2; me(p).still = 9; }
  const to = (x, y, sp) => { c.go = 1; return stroll(c, x, y, sp, () => false); }, bx = CORDS[0][1][0], by = CORDS[0][1][1];
  if (m.t === 46 && dist(c, NOSE[0], NOSE[1]) > 330) { c.x = NOSE[0] + 520; c.y = NOSE[1] + 130; } // from wherever it was, it runs to her
  if (m.t < 100) { if (to(NOSE[0] + 60, NOSE[1] + 12, c.x > NOSE[0] + 300 ? 9 : 4)) { c.go = 0; c.face = -1; } }
  else if (m.t < 170) { c.face = -1; c.nuz = m.t % 24 < 12 ? 1 : 0; if (m.t === 120) for (const p of people(players)) say(p, 'IT IS HER CUB. SHE DOES NOT WAKE.'); }
  else if (m.t < 240) { c.nuz = 0; if (to(bx + 30, by + 14, 4.4)) { c.go = 0; c.face = -1; } }
  else { c.face = -1; c.nuz = m.t % 8 < 4 ? 1 : 0; }
  if (m.t === 262) { sound(ws, bx, by, 1300, 'cord'); ws.twang = { k: 0, b: ws.beat }; for (const p of people(players)) say(p, 'GOLD CORDS HOLD HER ASLEEP. THE CUB CAN BITE THEM.'); }
  if (m.t >= MEET_T) { ws.meet = null; letGo(ws); c.who = m.id; for (const p of people(players)) if (inValley(p)) say(p, 'STAND STILL BESIDE A CORD, AND KEEP IT QUIET.'); }
}

// ---- the three cords. The cub bites through the one you stand beside, for as long as you are still and nothing is loud
export const CHEW_T = 150, CORD_N = 2, BESIDE = 150;
export const loosed = ws => (ws.deep >= S.AWAKE ? 3 : (ws.cords ?? []).filter(n => n <= 0).length);
const letGo = ws => { const c = ws.cub; ws.chew = null; c.s = 'follow'; c.path = []; c.nuz = 0; c.go = 0; };
/** The nearest whole cord to these feet: [which, the height it is bitten at, how far]. */
function beside(ws, p) {
  const fx = p.x, fy = p.y + FOOT; let best = [-1, 0, 1e9];
  CORDS.forEach(([[, ay], [, by]], k) => { if (!(ws.cords[k] > 0)) return; const y = Math.max(ay + 70, Math.min(by - 60, fy)), d = Math.hypot(cordX(k, y) - fx, y - fy); if (d < best[2]) best = [k, Math.round(y), d]; });
  return best;
}
export function cordsTick(ws, players, fresh) {
  const c = ws.cub, all = people(players).filter(p => !p.hop && !p.hover?.on && inValley(p) && me(p).still > 12); breathes(ws, people(players).filter(inValley));
  c.flat = 0; const bang = heard(fresh.filter(q => !['breath', 'cord', 'burl'].includes(q.k)), c.x, c.y);
  if (bang) { if (ws.chew) { letGo(ws); tell(players, c.x, c.y, 900, 'TOO LOUD. IT LET GO.'); } ws.shy = ws.beat + 60; }
  if (!ws.chew) {
    if (ws.beat < (ws.shy ?? 0) || c.s !== 'follow') { if (c.s === 'scene') letGo(ws); return; }
    for (const p of all) { const [k, y, d] = beside(ws, p); if (k >= 0 && d < BESIDE && dist(c, p.x, p.y + FOOT) < 900) { ws.chew = { k, y, t: ws.cords[k] < CORD_N ? CHEW_T / 2 : 0, id: p.id, side: p.x > cordX(k, y) ? -1 : 1 }; c.s = 'scene'; c.who = p.id; c.path = []; c.lead = 0; return; } }
    return;
  }
  const w = ws.chew, p = all.find(q => q.id === w.id), x = Math.round(cordX(w.k, w.y)); if (!p || Math.hypot(p.x - x, p.y + FOOT - w.y) > BESIDE + 60) return letGo(ws);
  const at = x + (w.side ?? 1) * 40; c.go = 0; if (dist(c, at, w.y + 6) > 5) { c.nuz = 0; c.go = 1; stroll(c, at, w.y + 6, 4.4, () => false); return; } // on the other side of it from you
  c.face = -(w.side ?? 1); c.nuz = w.t % 8 < 4 ? 1 : 0; w.t++; if (w.t % 40 === 20) ws.twang = { k: w.k, b: ws.beat - 34 };
  if (w.t === CHEW_T / 2) { ws.cords[w.k] = 1; ws.twang = { k: w.k, b: ws.beat }; sound(ws, x, w.y, 500, 'cord'); say(p, 'IT FRAYS. STAY WITH IT.'); }
  if (w.t < CHEW_T) return;
  ws.cords[w.k] = 0; ws.twang = { k: w.k, b: ws.beat }; ws.snap = { k: w.k, b: ws.beat, y: w.y }; sound(ws, x, w.y, 1200, 'cord'); const n = loosed(ws); letGo(ws);
  if (n < 3) return tell(players, x, w.y, 3000, n === 1 ? 'ONE CORD IS THROUGH. SHE TAKES A DEEPER BREATH.' : 'TWO. ONLY ONE HOLDS HER NOW.');
  ws.wake = { t: 0, fx: Math.round(c.x), fy: Math.round(c.y) }; ws.deep = S.AWAKE;
}

/** A bell is struck: it swings, and the whole valley hears it. */
export function ring(ws, i, far = BELL_R) { const [x, y] = BELLS[i]; ws.bells[i] = ws.beat; sound(ws, x, y, far, 'bell'); ws.sounds[ws.sounds.length - 1].i = i; }

/** An older save may hold the fights that used to be here: what was cut stays cut, and the rest is let go of. */
export function tidy(ws) {
  ws.cords = (Array.isArray(ws.cords) ? ws.cords : ws.fight?.cuts ?? []).concat([CORD_N, CORD_N, CORD_N]).slice(0, 3).map(n => (Number.isFinite(n) ? Math.max(0, Math.min(CORD_N, n)) : CORD_N)); if (!ws.cords.some(n => n > 0)) ws.cords[0] = 1;
  if (ws.minis?.clapper?.done) ws.felt = 1; if (ws.fight && ws.cub?.s === 'scene') letGo(ws);
  for (const k of ['fight', 'minis', 'q', 'wave', 'tries', 'rest', 'puffs']) delete ws[k]; ws.chew ??= null;
}

// ---- she wakes
export const WAKE_T = 640, UP_AT = 150, RISE_T = 170, TALL = 264;
export function wakeTick(ws, players) {
  const w = ws.wake, c = ws.cub; w.t++; c.s = 'scene'; c.go = 0; c.flat = 0; c.nuz = 0;
  for (const p of people(players)) if (inValley(p) || p.hop) {
    p.frozen = 2;
    if (w.t === 12 && inMom(p.x, p.y + FOOT, 1.12)) { const [x, y] = freeNear(FACE_AT[0] + 60 + ((+p.id || 1) % 4) * 50, FACE_AT[1] + 36); leap(p, x, y, 46, 60); } // off her back, gently
  }
  if (w.t === 40 && Math.hypot(c.x - FACE_AT[0], c.y - FACE_AT[1]) > 420) { c.x = FACE_AT[0] - 420; c.y = FACE_AT[1] + 60; } // it comes running
  if (w.t < 110) { stroll(c, FACE_AT[0] + 150, FACE_AT[1] + 40, 6, () => false); c.go = 1; } else if (w.t > 470 && w.t < 540) { c.go = 1; stroll(c, NOSE[0] + 70, NOSE[1] + 30, 4, () => false); }
  if (w.t === 100) sound(ws, NOSE[0], NOSE[1], 700, 'mom');
  if (w.t === 360) { sound(ws, NOSE[0], NOSE[1], 1900, 'mom'); for (const p of people(players)) say(p, 'SHE MAKES ONE SOUND. IT IS VERY LOW.'); }
  if (w.t === 520) for (const p of people(players)) say(p, 'SHE KNOWS THAT SMELL. IT IS HER CUB.');
  w.lift = w.t < UP_AT ? 0 : Math.round(TALL * Math.min(1, (w.t - UP_AT) / RISE_T) ** 1.6 / 4) * 4;
  if (w.t < WAKE_T) return;
  ws.wake = null; c.s = 'follow'; c.path = [];
  ws.mom = { x: MOM.x, y: MOM.y, i: 0, s: 'bow', t: 0, face: -1, go: 0 };
  for (const p of people(players)) say(p, 'SHE IS AWAKE, AND THEY ARE TOGETHER.');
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
