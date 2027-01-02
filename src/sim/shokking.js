// THE SHOKKING (web only): a shok over twice the size (so that the whole of it fits on the screen), Flesheng's captain. Drive your hand down on the bait stake on
// the shore (E, once the bait you made hangs on it) and it comes up. It fights like nothing else does:
//   THE WHEEL   it curls up, takes aim, and barrels across the shore, bouncing off the edges. Get out of its path.
//   THE BROOD   it coughs up young shoks that chase you and then burst.
//   TONGUE      it lashes its tongue down a line and reels you in. Run straight away until it snaps.
//   BLOOD TIDE  the shore floods. Be standing on one of the knots of meat when it does.
//   BURROW      it goes under and tunnels after you, then comes up where the ground swells.
// After burrowing it lies stranded and can be cut. Four cuts end it. Plain JSON in ws.king.
import { pressed } from './blows.js';
import * as L from './fleshland.js';
import { nextRandom } from './rng.js';
import { gain } from './bag.js';

export const RISE = 150, BURST_R = 170, BLOWS = 4, STRANDED = 380, DEATH = 170, REACH = 230, HITS = 4;
export const THUD = 28, PAIN = 36; // how long a landing and a cut show on it
// the wheel: how long it takes aim, when the aim is fixed, how far it may roll each way, and how big it is
export const AIM = 46, LOCK = 30, FIELD_W = 520, FIELD_H = 300, WHEEL_R = 92;
export const rollTime = hits => 78 + Math.min(3, hits) * 12;
export const YOUNG_HATCH = 36, YOUNG_SWELL = 270, YOUNG_END = 306, YOUNG_POP = 80;
export const LICK_WARN = 34, LICK_LEN = 620, LICK_HALF = 30, LICK_EAT = 150, LICK_SNAP = 150;
export const ISLE_WARN = 96, ISLE_LIVE = 50;
export const isleR = hits => 76 - Math.min(3, hits) * 7;
export const SWELL = 30;
export const tunnelTime = hits => 160 - Math.min(3, hits) * 18;
const SPECIALS = ['roll', 'brood', 'tongue', 'islands'];
const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** Well away from the landed ship (which is long, and lies above or below its pad): the fight never starts beside it. */
export const clearOfShip = ([x, y]) => Math.abs(x - L.PAD.x) > 7600 || Math.abs(y - L.PAD.y) > 4200;

/** Dry ground with the blood close by, as near as can be found while well clear of the rocket. */
export function stakeOf(ws) {
  // (a voyage saved with its stake beside the ship gets a new one, though never in the middle of the fight)
  if (ws.stake && (ws.king || clearOfShip(ws.stake)) || !ws.home) return ws.stake;
  const round = Array.from({ length: 24 }, (_, k) => [Math.cos(k * Math.PI / 12), Math.sin(k * Math.PI / 12)]);
  const shore = Array.from({ length: 48 }, (_, k) => [Math.cos(k * Math.PI / 24), Math.sin(k * Math.PI / 24)]);
  let dry = null; // far enough off, if no shore is
  for (let r = 2400; r <= 24000; r += 120) {
    for (const [cx, cy] of shore) {
      const x = Math.round(ws.home.x + cx * r), y = Math.round(ws.home.y + cy * r);
      if (x < 400 || y < 400 || x > L.MW - 400 || y > L.MH - 400 || !clearOfShip([x, y]) || L.isSea(x, y)) continue;
      if (round.some(([i, j]) => L.isSea(x + i * 60, y + j * 60) || L.isSea(x + i * 30, y + j * 30))) continue;
      dry ??= [x, y];
      if (round.some(([i, j]) => L.isSea(x + i * 200, y + j * 200))) return (ws.stake = [x, y]);
    }
  }
  return (ws.stake = dry ?? [Math.round(L.PAD.x), Math.round(L.PAD.y + 4400)]);
}
export const atStake = (ws, player) => !ws.king && ws.stake && Math.hypot(player.x - ws.stake[0], player.y - ws.stake[1]) <= 80;

/** Up it comes: hung when the bait has only just been put there. */
export function summon(ws, player, out, hung = false) {
  const [x, y] = ws.stake;
  ws.king = { state: 'rise', t: 0, x, y: y - 120, tx: x, ty: y, hits: 0, leaps: 0, todo: 0, turn: 0, cut: 0, mood: 0, young: [] };
  ws.shok = null;
  for (const p of out) say(p, hung ? 'YOU HANG THE BAIT ON THE STAKE. THE WHOLE SEA HEAVES...' : 'YOU RAP THE BAIT STAKE. THE WHOLE SEA HEAVES...');
}

const go = (k, state) => { k.state = state; k.t = 0; k.from = 0; delete k.field; };

/** The next thing it does: two of its tricks, then down into the ground after you. */
function next(k) {
  if (k.todo > 0) { k.todo--; return go(k, SPECIALS[k.turn++ % SPECIALS.length]); }
  k.leaps = k.hits >= 2 ? 2 : 1;
  go(k, 'burrow');
}
const round = k => { k.todo = 2; next(k); };

/** A dry spot near (x, y). (`ws.box` is the Puppet Master's stage, when he remembers it: nothing leaves that.) */
function dry(ws, x, y) {
  if (ws.box) return [Math.round(Math.max(ws.box[0], Math.min(ws.box[1], x))), Math.round(Math.max(ws.box[2], Math.min(ws.box[3], y)))];
  for (let i = 0; i < 20 && L.isSea(x, y); i++) { x += (ws.stake[0] - x) * 0.2; y += (ws.stake[1] - y) * 0.2; }
  return [Math.round(x), Math.round(y)];
}

/** Once a tick while it is up. `kill(player, how)` and `shove(player, dx, dy)` are the planet's own. */
export function tickKing(state, ws, out, kill, shove) {
  const k = ws.king;
  if (!k) return;
  ws.shok = null;
  ws.wait = 900;
  k.young ??= [];
  const here = out.filter(p => near(p, k) < 1800);
  if (!here.length && k.state !== 'death') { ws.king = null; return; }
  const target = here.reduce((a, b) => (near(a, k) <= near(b, k) ? a : b), here[0]);
  const open = p => !(p.frozen > 0) && !(p.hover?.on || p.untouched);
  const fatal = (test, how) => {
    const victim = here.find(p => open(p) && test(p));
    if (victim) kill(victim, how);
    return !!victim;
  };
  k.t++;
  if (k.thud > 0) k.thud--;
  if (k.pain > 0) k.pain--;
  const hits = Math.min(3, k.hits);

  if (k.state === 'rise') {
    if (k.t >= RISE) round(k);
  } else if (k.state === 'roll') { // THE WHEEL: it takes aim (the aim stops following you just before), then barrels
    const rolls = 2 + (hits >= 2 ? 1 : 0);
    if (k.t === 1) {
      k.n = 0;
      for (const q of here) say(q, 'IT CURLS INTO A WHEEL! STEP OUT OF ITS PATH WHEN THE LINE TURNS WHITE');
    }
    k.field ??= [Math.round(k.x), Math.round(k.y)]; // the middle of the ground it rolls about
    const age = k.t - (k.from ?? 0), box = ws.box ?? [k.field[0] - FIELD_W, k.field[0] + FIELD_W, k.field[1] - FIELD_H, k.field[1] + FIELD_H];
    if (age <= LOCK && target) k.a = Math.round(Math.atan2(target.y - k.y, target.x - k.x) * 1000) / 1000;
    if (age === AIM) { const v = 9 + hits * 0.8; k.vx = Math.cos(k.a) * v; k.vy = Math.sin(k.a) * v; k.thud = THUD >> 1; }
    if (age > AIM) {
      k.x += k.vx;
      k.y += k.vy;
      if (k.x < box[0] || k.x > box[1]) { k.vx = -k.vx; k.x = Math.max(box[0], Math.min(box[1], k.x)); k.thud = THUD >> 1; }
      if (k.y < box[2] || k.y > box[3]) { k.vy = -k.vy; k.y = Math.max(box[2], Math.min(box[3], k.y)); k.thud = THUD >> 1; }
      if (fatal(p => Math.hypot(p.x - k.x, (p.y - k.y) * 1.2) < WHEEL_R, 'IT ROLLED OVER YOU')) return;
      if (age >= AIM + rollTime(hits)) {
        [k.x, k.y] = dry(ws, k.x, k.y);
        k.from = k.t;
        if (++k.n >= rolls) { delete k.field; k.from = 0; return next(k); }
      }
    }
  } else if (k.state === 'brood') { // THE BROOD
    if (k.t === 1) {
      for (const q of here) say(q, 'THE BROOD! KEEP AHEAD OF THEM, THEN GET CLEAR BEFORE THEY BURST');
      k.young = Array.from({ length: 4 + hits }, (_, i) => {
        const a = i * 2.4 + nextRandom(state);
        return [Math.round(k.x + Math.cos(a) * 150), Math.round(k.y + Math.sin(a) * 90), -i * 14];
      });
    }
    for (const y of k.young) {
      const age = ++y[2];
      if (age < YOUNG_HATCH || age >= YOUNG_SWELL || !target) continue;
      const dx = target.x - y[0], dy = target.y - y[1], d = Math.hypot(dx, dy) || 1, v = 2.3 + hits * 0.25 + ((age % 60) < 18 ? 1.1 : 0);
      y[0] = Math.round((y[0] + dx / d * v) * 10) / 10;
      y[1] = Math.round((y[1] + dy / d * v) * 10) / 10;
    }
    if (fatal(p => k.young.some(([x, y, age]) => age >= YOUNG_HATCH && (age < YOUNG_SWELL ? Math.hypot(p.x - x, p.y - y) < 24 : age >= YOUNG_END && Math.hypot(p.x - x, p.y - y) < YOUNG_POP)), 'THE BROOD GOT YOU')) return;
    k.young = k.young.filter(y => y[2] < YOUNG_END + 8);
    if (!k.young.length) return next(k);
  } else if (k.state === 'tongue') { // TONGUE: lick = { a, t, who, far }
    const lashes = 2 + (hits >= 2 ? 1 : 0);
    if (k.t === 1) { k.n = 0; k.lick = null; }
    if (!k.lick && target) {
      k.lick = { a: Math.round(Math.atan2(target.y - k.y, target.x - k.x) * 1000) / 1000, t: 0, who: null, far: 0 };
    }
    const q = k.lick;
    if (!q) return next(k);
    q.t++;
    const held = q.who === null ? null : here.find(p => p.id === q.who && open(p));
    if (q.t === LICK_WARN) {
      const caught = here.find(p => {
        const dx = p.x - k.x, dy = p.y - k.y, along = dx * Math.cos(q.a) + dy * Math.sin(q.a);
        return open(p) && along > 0 && along < LICK_LEN && Math.abs(-dx * Math.sin(q.a) + dy * Math.cos(q.a)) < LICK_HALF;
      });
      if (caught) { q.who = caught.id; q.far = Math.round(near(caught, k)); say(caught, 'IT HAS YOU! RUN STRAIGHT AWAY UNTIL IT SNAPS (SHIFT)'); }
    } else if (held) {
      const d = near(held, k);
      shove(held, k.x - held.x, k.y - held.y, 2.2 + hits * 0.2, 0);
      if (d < LICK_EAT) return void kill(held, 'IT REELED YOU IN');
      if (d > q.far + LICK_SNAP) { say(held, 'SNAP! YOU ARE LOOSE'); q.who = null; q.t = 999; }
    }
    if (q.t >= (q.who === null ? LICK_WARN + 22 : 420)) {
      k.lick = null;
      if (++k.n >= lashes) return next(k);
    }
  } else if (k.state === 'islands') { // BLOOD TIDE: the only safe ground is on the knots of meat
    const per = ISLE_WARN + ISLE_LIVE + 20, at = (k.t - 1) % per, waves = 2 + (hits >= 2 ? 1 : 0);
    if (k.t > per * waves) { k.isles = null; return next(k); }
    if (at === 0 && target) {
      const from = nextRandom(state) * 6.28;
      k.isles = Array.from({ length: hits >= 3 ? 1 : 2 }, (_, i) => dry(ws, target.x + Math.cos(from + i * 2.6) * (170 + nextRandom(state) * 120), target.y + Math.sin(from + i * 2.6) * (130 + nextRandom(state) * 90)));
      for (const q of here) say(q, 'BLOOD TIDE! GET ON A KNOT OF MEAT');
    }
    k.tide = at;
    if (at >= ISLE_WARN && at < ISLE_WARN + ISLE_LIVE && k.isles && fatal(p => !k.isles.some(([x, y]) => Math.hypot(p.x - x, (p.y - y) * 1.4) < isleR(hits)), 'THE BLOOD TIDE TOOK YOU')) return;
  } else if (k.state === 'burrow') { // BURROW: under the ground, after you; then the ground swells, and up it comes
    const run = tunnelTime(hits);
    if (k.t === 1) for (const q of here) say(q, 'IT IS UNDER THE GROUND. KEEP MOVING, AND GET AWAY WHEN IT SWELLS');
    if (k.t <= run && target) {
      const dx = target.x - k.x, dy = target.y - k.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d, 2 + (k.t / run) * (4.6 + hits * 0.4));
      [k.x, k.y] = dry(ws, k.x + dx / d * v, k.y + dy / d * v);
    }
    if (k.t >= run + SWELL) {
      k.thud = THUD;
      if (fatal(p => Math.hypot(p.x - k.x, (p.y - k.y) * 1.4) < BURST_R, 'IT CAME UP UNDER YOU')) return;
      if (--k.leaps > 0) return go(k, 'burrow');
      k.cut = 0;
      go(k, 'stranded');
      for (const p of here) say(p, 'THE SHOKKING IS STRANDED! HIT IT (E). BACK OFF WHEN IT SHAKES');
    }
  } else if (k.state === 'stranded') {
    const phase = k.t % 170, lashing = phase >= 140;
    k.mood = lashing ? 2 : phase >= 100 ? 1 : 0;
    let cutter = null;
    for (const p of here) {
      const d = near(p, k);
      if (lashing && d < REACH + 30 && !(p.frozen > 0)) { shove(p, p.x - k.x || 1, p.y - k.y || 1); k.cut = 0; }
      if (pressed(k, p) && !lashing && d <= REACH) { cutter = p; k.cut += 1; k.pain = 12; }
    }
    if (cutter && k.cut >= BLOWS) {
      k.cut = 0;
      k.mood = 0;
      k.pain = PAIN;
      if (++k.hits >= HITS) {
        go(k, 'death');
        ws.shokkingBeaten = true;
        if (ws.box) return; // (only a memory of it)
        for (let i = 0; i < 5; i++) gain(state, cutter, 'shok_meat');
        for (const p of here) tell(p, 'The Shokking shudders from end to end and is still. The shore is yours: +5 shok meat.');
        return;
      }
      for (const p of here) say(p, `A DEEP CUT! ${k.hits}/${HITS}. IT THRASHES UP AGAIN`);
      return round(k);
    }
    if (k.t >= STRANDED) round(k);
  } else if (k.state === 'death') {
    if (k.t >= DEATH) ws.king = null;
  } else round(k); // (saved in the middle of something it no longer does)
}