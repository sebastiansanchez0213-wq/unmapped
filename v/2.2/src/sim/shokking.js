// THE SHOKKING (web only): a shok over twice the size (so that the whole of it fits on the screen), Flesheng's captain. Drive your hand down on the bait stake on
// the shore (E, once you have tasted shok meat) and it comes up. It spits blood, rolls a ring of it across the ground
// and lunges; after its last lunge of a round it lies stranded and can be cut. Three cuts end it. Plain JSON in ws.king.

import * as L from './fleshland.js';
import { nextRandom } from './rng.js';
import { gain } from './bag.js';

export const RISE = 150, LEAP = 110, LAND_R = 170, BLOB_R = 62, GAP = 0.9, CUT = 90, STRANDED = 520, DEATH = 170, REACH = 230;
export const THUD = 28, PAIN = 36; // how long a landing and a cut show on it
// its own two tricks, once it has been cut: SHOK ARCS (marked lines of current crack out of it) and THE UNDERTOW (whirlpools of blood)
export const ARC_LEN = 14, ARC_WIDTH = 24, ARC_REACH = 1300, ARC_GAP = 26;
export const POOL_DRAG = 330, POOL_SWALLOW = 46, POOL_WARN = 44, POOL_T = 230;
export const arcWarn = hits => (hits >= 2 ? 46 : 60);
const onRay = (p, k, a) => {
  const dx = p.x - k.x, dy = p.y - k.y, along = dx * Math.cos(a) + dy * Math.sin(a);
  return along > 0 && along < ARC_REACH && Math.abs(-dx * Math.sin(a) + dy * Math.cos(a)) < ARC_WIDTH;
};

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

export function summon(ws, player, out) {
  if (!(ws.meat >= 1) && !player.hover?.on) return say(player, 'THE STAKE WANTS A TASTE OF SHOK ON IT. HARVEST SHOK MEAT FIRST');
  const [x, y] = ws.stake;
  ws.king = { state: 'rise', t: 0, x, y: y - 120, fx: x, fy: y - 120, tx: x, ty: y, alt: 0, hits: 0, leaps: 0, cut: 0, mood: 0, blobs: [], ring: null };
  ws.shok = null;
  for (const p of out) say(p, 'YOU RAP THE BAIT STAKE. THE WHOLE SEA HEAVES...');
}

const go = (k, state) => { k.state = state; k.t = 0; };

/** Once a tick while it is up. `kill(player, how)` and `shove(player, dx, dy)` are the planet's own. */
export function tickKing(state, ws, out, kill, shove) {
  const k = ws.king;
  if (!k) return;
  ws.shok = null;
  ws.wait = 900;
  const here = out.filter(p => near(p, k) < 1800);
  if (!here.length && k.state !== 'death') { ws.king = null; return; }
  const target = here.reduce((a, b) => (near(a, k) <= near(b, k) ? a : b), here[0]);
  const fatal = (test, how) => {
    const victim = here.find(p => !(p.frozen > 0) && !(p.hover?.on || p.untouched) && test(p));
    if (victim) kill(victim, how);
    return !!victim;
  };
  k.t++;
  if (k.thud > 0) k.thud--;
  if (k.pain > 0) k.pain--;

  // blood already in the air comes down whatever else it is doing
  for (const b of k.blobs) b[2]--;
  for (const b of k.blobs) if (b[2] <= 0 && b[2] > -14 && fatal(p => Math.hypot(p.x - b[0], p.y - b[1]) < BLOB_R - 8, 'THE SHOKKING\'S BLOOD BURNED YOU')) return;
  k.blobs = k.blobs.filter(b => b[2] > -14);
  if (k.ring) { // [x, y, gap angle, age]
    const [x, y, gap] = k.ring, r = 60 + (++k.ring[3]) * 3.2;
    if (fatal(p => {
      const off = Math.atan2(p.y - y, p.x - x) - gap;
      return Math.abs(Math.hypot(p.x - x, p.y - y) - r) < 18 && Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) > GAP / 2;
    }, 'THE SHOKKING\'S WAVE TOOK YOU')) return;
    if (r > 900) k.ring = null;
  }

  if (k.state === 'rise') {
    if (k.t >= RISE) { k.leaps = 2; go(k, 'spit'); }
  } else if (k.state === 'spit') { // volleys of blood: one on you, the rest about you
    const every = [46, 38, 32][k.hits];
    if (k.t % every === 1 && k.t < every * 4 && target) {
      const n = 3 + k.hits * 2;
      for (let i = 0; i < n; i++) {
        const a = nextRandom(state) * Math.PI * 2, d = i ? 90 + nextRandom(state) * 190 : 0;
        k.blobs.push([Math.round(target.x + Math.cos(a) * d), Math.round(target.y + Math.sin(a) * d), 62 - k.hits * 6]);
      }
    }
    if (k.t >= every * 4 + 60) go(k, k.hits ? ['wave', 'arcs', 'pull'][k.alt++ % 3] : 'aim');
  } else if (k.state === 'arcs') { // SHOK ARCS: it swells, then lines of current crack out of it; two volleys, stand in the gaps
    const warn = arcWarn(k.hits), per = warn + ARC_LEN + ARC_GAP, at = k.t % per;
    if (k.t > per * 2) { k.arcs = null; return go(k, 'aim'); }
    if (at === 1 && target) {
      const base = Math.atan2(target.y - k.y, target.x - k.x) + (k.t > per ? 0.35 : 0), n = 3 + k.hits;
      k.arcs = Array.from({ length: n }, (_, i) => Math.round((base + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.82) * 100) / 100);
    }
    k.arcT = at;
    if (at >= warn && at < warn + ARC_LEN && k.arcs && fatal(p => k.arcs.some(a => onRay(p, k, a)), 'THE SHOKKING\'S CURRENT STRUCK YOU')) return;
    if (at >= warn + ARC_LEN) k.arcs = null;
  } else if (k.state === 'pull') { // THE UNDERTOW: whirlpools of blood open round you, drag you in and swallow you
    if (k.t === 1) {
      for (const q of here) say(q, 'THE UNDERTOW! GET OUT OF THE WHIRLPOOLS (HOLD SHIFT TO RUN)');
      k.pools = Array.from({ length: 2 + (k.hits >= 2 ? 1 : 0) }, (_, i) => {
        const a = (i + nextRandom(state) * 0.6) / 2.4 * Math.PI * 2, d = 130 + nextRandom(state) * 200;
        return [Math.round(target.x + Math.cos(a) * d), Math.round(target.y + Math.sin(a) * d)];
      });
    }
    if (k.t >= POOL_WARN) for (const q of k.pools) { // they crawl towards you
      const dx = target.x - q[0], dy = target.y - q[1], d = Math.hypot(dx, dy) || 1;
      q[0] = Math.round((q[0] + dx / d * 0.9) * 100) / 100;
      q[1] = Math.round((q[1] + dy / d * 0.9) * 100) / 100;
    }
    if (k.t >= POOL_WARN && k.t % 3 === 0) {
      for (const p of here) {
        if (p.frozen > 0 || p.hover?.on || p.untouched) continue;
        for (const [x, y] of k.pools) if (Math.hypot(p.x - x, p.y - y) < POOL_DRAG) shove(p, x - p.x, y - p.y, 5, 0);
      }
    }
    if (k.t >= POOL_WARN && fatal(p => k.pools.some(([x, y]) => Math.hypot(p.x - x, p.y - y) < POOL_SWALLOW), 'THE UNDERTOW TOOK YOU UNDER')) return;
    if (k.t >= POOL_T) { k.pools = null; go(k, 'aim'); }
  } else if (k.state === 'wave') {
    if (k.t === 40) k.ring = [k.x, k.y, Math.round((Math.atan2(target.y - k.y, target.x - k.x) + (nextRandom(state) < 0.5 ? 1.1 : -1.1)) * 100) / 100, 0];
    if (k.t >= 40 && !k.ring) go(k, 'aim');
  } else if (k.state === 'aim') { // where it will land is marked, then it goes
    if (k.t === 1) {
      let x = target.x, y = target.y;
      for (let i = 0; i < 20 && L.isSea(x, y); i++) { x += (ws.stake[0] - x) * 0.2; y += (ws.stake[1] - y) * 0.2; }
      Object.assign(k, { fx: k.x, fy: k.y, tx: Math.round(x), ty: Math.round(y) });
    }
    if (k.t >= [34, 26, 20][k.hits]) go(k, 'leap');
  } else if (k.state === 'leap') {
    const part = Math.min(1, k.t / LEAP);
    const e = part * part * (3 - 2 * part); // it surges along the ground: no hop (the state keeps its old name)
    k.x = Math.round(k.fx + (k.tx - k.fx) * e);
    k.y = Math.round(k.fy + (k.ty - k.fy) * e);
    if (part < 1) return;
    k.thud = THUD;
    if (fatal(p => Math.hypot(p.x - k.x, (p.y - k.y) * 1.6) < LAND_R, 'THE SHOKKING RAN YOU DOWN')) return;
    if (--k.leaps > 0) return go(k, 'spit');
    k.cut = 0;
    go(k, 'stranded');
    for (const p of here) say(p, 'THE SHOKKING IS STRANDED! CUT IT (HOLD E). BACK OFF WHEN IT SHAKES');
  } else if (k.state === 'stranded') {
    const phase = k.t % 170, lashing = phase >= 140;
    k.mood = lashing ? 2 : phase >= 100 ? 1 : 0;
    let cutter = null;
    for (const p of here) {
      const d = near(p, k);
      if (lashing && d < REACH + 30 && !(p.frozen > 0)) { shove(p, p.x - k.x || 1, p.y - k.y || 1); k.cut = 0; }
      else if (!lashing && d <= REACH && p.keys?.e) cutter = p;
    }
    k.cut = cutter ? k.cut + 1 : Math.max(0, k.cut - 2);
    if (k.cut >= CUT) {
      k.cut = 0;
      k.mood = 0;
      k.pain = PAIN;
      if (++k.hits >= 3) {
        go(k, 'death');
        ws.shokkingBeaten = true;
        for (let i = 0; i < 5; i++) gain(state, cutter, 'shok_meat');
        for (const p of here) tell(p, 'The Shokking shudders from end to end and is still. The shore is yours: +5 shok meat.');
        return;
      }
      for (const p of here) say(p, `A DEEP CUT! ${k.hits}/3. IT THRASHES UP AGAIN`);
      k.leaps = 2 + k.hits;
      return go(k, 'spit');
    }
    if (k.t >= STRANDED) { k.leaps = 1 + k.hits; go(k, 'spit'); }
  } else if (k.state === 'death' && k.t >= DEATH) ws.king = null;
}
