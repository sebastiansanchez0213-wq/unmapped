// EMPYREAN: read the records of help, face (and amend) the harm, then wake the Puppet Master on the great stage and
// beat him.

import { NONE, HELPED, HURT, heaven, spot } from '../empyrean.js';
import { nearest } from '../smallplanet.js';
import * as Boss from '../puppet.js';
import * as Pause from '../pause.js';
import { RING } from '../osseonmap.js';
import { dodgeMaw } from './osseon.js';
import { town } from './veldt.js';

const at = (ws, i) => { const [x, y] = spot(ws, i); return { x, y }; };

export function* empyrean(h) {
  const ws = h.ws;
  // keep clear of the fire vents
  h.avoid = (x, y) => {
    if (ws.won || heaven(ws, x, y)) return false;
    const v = nearest(700, 611, 0.4, x, y);
    return !!v && v[3] < 76;
  };
  for (let i = 0; i < ws.deed.length; i++) {
    if (ws.deed[i] === NONE) continue;
    for (let tries = 0; tries < 4 && ws.deed[i] === HELPED && !ws.met[i]; tries++) yield* h.go(at(ws, i), 90);
    for (let tries = 0; tries < 4 && ws.deed[i] === HURT && !ws.faced[i]; tries++) yield* h.go(at(ws, i), 90);
    if (ws.deed[i] === HURT && !ws.atoned[i]) yield* h.work(at(ws, i), 90, () => ws.atoned[i], 400);
  }
  yield* town(h);
  h.avoid = null;
  yield* puppet(h);
}

// ---- the Puppet Master: stand where nothing is about to strike, as near as may be to what you want ----

const WAYS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];

/** How bad it would be to head for this spot (from the stage's middle). */
function danger(hazards, from, to) {
  let bad = 0;
  const away = Math.hypot(to.x - from.x, to.y - from.y), arrive = away / 3;
  for (const h of hazards) {
    if (h.k === 'shard') {
      for (let t = 0; t <= 36; t += 4) {
        const f = away ? Math.min(1, t * 3 / away) : 1, x = from.x + (to.x - from.x) * f, y = from.y + (to.y - from.y) * f;
        if (Math.hypot(h.x + h.vx * t - x, h.y + h.vy * t - y) < h.r + 20) { bad += 60 - t; break; }
      }
    } else if (h.vx) { // a blade on the move: where it will be shortly
      if ([0, 12, 24, 36].some(t => Boss.struck({ ...h, x1: h.x1 + h.vx * Math.max(0, t - h.warn), x2: h.x2 + h.vx * Math.max(0, t - h.warn) }, to.x, to.y, 16))) bad += 80;
    } else if (Boss.struck(h, to.x, to.y, 16)) bad += h.warn < arrive + 52 ? 100 - h.warn : 4; // leave in good time
  }
  return bad;
}

const FOUR = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]], LOOK = 84;
let held = null, since = 0; // the way it means to go: one way for so many ticks, then another
/** The Pause: every way of walking is played a second and a half ahead with the fight's own rules, and the safest is taken. */
function foresee(b, me, wind, rng) {
  const now = () => { const d = FOUR[held[1] > 0 ? held[0] : held[2]]; held[1]--; since++; return d; };
  if (held && since % 3) return now();
  const core = b.state === Pause.DESCEND || b.state === Pause.EXPOSED, floor = { x0: Boss.ARENA.x - 440, x1: Boss.ARENA.x + 440, y0: Boss.ARENA.y - 240, y1: Boss.ARENA.y + 250 };
  const ways = [[0, 0, 0]];
  for (let a = 1; a < 5; a++) for (const n of [12, 28, 56]) { ways.push([a, n, 0]); if (n < 50) for (let c = 1; c < 5; c++) if (c !== a) ways.push([a, n, c]); }
  let best = null, least = Infinity;
  for (const [a, n, c] of held ? [held, ...ways] : ways) {
    const f = { ...b, hz: b.hz.map(q => [...q]), trail: b.trail.slice() }, p = { id: me.id, x: me.x, y: me.y, keys: {}, roll: { t: 0, cool: 9, inv: 0 } }, w = { v: wind }, fake = structuredClone(rng), down = new Set();
    const late = { id: 'late', x: me.x, y: me.y, keys: {}, roll: { t: 0, cool: 9, inv: 0 } }, trod = []; // the same walk, five steps behind: a way that is safe for both is safe with room to spare
    let cost = 0, slow = false;
    for (let t = 0; t < LOOK && !down.has(p.id); t++) {
      const [dx, dy] = FOUR[t < n ? a : c];
      p.x = Math.max(floor.x0, Math.min(floor.x1, p.x + dx * 3));
      p.y = Math.max(floor.y0, Math.min(floor.y1, p.y + dy * 3));
      trod.push([p.x, p.y]);
      [late.x, late.y] = trod[Math.max(0, t - 5)];
      Pause.update(fake, f, w, slow ? [p] : [p, late], down);
      if (down.has(late.id) && !slow) { slow = true; cost += 1500 - t * 10; }
      if (down.has(p.id)) cost += 5000 - t * 40;
    }
    cost += core ? Math.max(0, Math.hypot(p.x - b.coreX, p.y - b.coreY) - 80) : Math.hypot(p.x - Boss.ARENA.x, p.y - Boss.ARENA.y) * 0.15;
    if (cost < least) { least = cost; best = [a, n, c]; }
  }
  held = [...best];
  return now();
}

/** Will a bag pulled now, at this x, come down on a mask or on him? */
function willMeet(b, x) {
  if (b.me) return Math.abs(b.me.x - x) < Boss.BAG_HIT - 20 && b.me.s !== 'lunge' && b.me.s !== 'enter';
  return b.helpers.some((helper, i) => {
    if (helper.hp <= 0) return false;
    const still = helper.tent.some(a => a.s !== 'rest' && a.s !== 'hold');
    return Math.abs(Boss.hover(i, helper.walk + (still ? 0 : Boss.FALL)).x - x) < Boss.BAG_HIT - 20;
  });
}

export function* puppet(h, again = false) {
  const ws = h.ws;
  for (let tries = 0; (again ? !ws.encored : !Boss.beaten(ws)) && tries < 6; tries++) {
    if (!Boss.fighting(ws)) {
      yield* h.walk(Boss.CURTAIN, 80);
      yield* h.use();
    }
    let heading = null; // where it is dodging to: kept while it stays as good, so that it does not dither
    let act = -1, lost = 0, hp = 0; // knock-outs in this act: after two it is let through, so that nobody watches it stuck for ever
    let asked = null; // the chess game it has already spoken of
    for (let t = 0; t < 60000 && Boss.fighting(ws) && h.me.puppet; t++) {
      const b = ws.puppet, me = h.me, from = { x: me.x - Boss.ARENA.x, y: me.y - Boss.ARENA.y };
      if (act !== b.phase) { act = b.phase; lost = 0; } else if (me.puppet.hp > hp) lost++;
      hp = me.puppet.hp;
      if (lost > 1) { me.puppet.inv = Math.max(me.puppet.inv ?? 0, 20); me.untouched = true; } else if (!h.state.auto?.extras) delete me.untouched;
      if (me.puppet.grip) { // held by a tentacle: struggle
        h.keys();
        if (t % 6 === 0) h.send({ type: 'use', past: true });
        yield;
        continue;
      }
      if (me.mini?.id) { // the chess is played on the screen, by the bot's own hand (client/chessgame.js)
        if (asked !== me.mini.n) { asked = me.mini.n; h.say(h.state.auto ? 'NOW THE GAME ON THE SCREEN.' : 'THIS GAME IS YOURS: PLAY IT ON THE SCREEN. (I CANNOT.)'); }
        h.keys();
        t--;
        yield;
        continue;
      }
      if (b.maw && b.maw.state !== 'stuck') { // the Soulmaw's memory: dodge it as you did on Osseon
        const ring = { x: RING[0], y: RING[1] }, { x0, x1, y0, y1 } = Boss.FLOOR;
        const mine = { x: me.x - Boss.ARENA.x + ring.x, y: me.y - Boss.ARENA.y + ring.y };
        const onStage = p => p.x - ring.x >= x0 && p.x - ring.x <= x1 && p.y - ring.y >= y0 && p.y - ring.y <= y1;
        const to = dodgeMaw(b.maw, mine, ring, onStage), dx = to.x - mine.x, dy = to.y - mine.y;
        const run = !me.winded && Math.hypot(dx, dy) > 30;
        if (Math.abs(dx) > 5 && Math.abs(dx) >= Math.abs(dy)) h.keys(Math.sign(dx), 0, false, run);
        else if (Math.abs(dy) > 5) h.keys(0, Math.sign(dy), false, run);
        else h.keys();
        yield;
        continue;
      }
      if (b.shok) { // the Shokking's memory: cut it when it lies stranded
        const k = b.shok.king, lying = k.state === 'stranded', far = Math.hypot(k.x - me.x, k.y - me.y);
        if (lying && k.t % 170 < 140 && far <= 210) h.keys(0, 0, true);
        else if (lying && far > 210) h.keys(Math.sign(Math.round((k.x - me.x) / 20)), Math.abs(k.x - me.x) < 20 ? Math.sign(k.y - me.y) : 0);
        else { // keep on the move, on the far side of the stage from it
          const a = Math.atan2(me.y - k.y, me.x - k.x) + 0.7, x = Boss.ARENA.x + Math.cos(a) * 330 - me.x, y = Boss.ARENA.y + 80 + Math.sin(a) * 130 - me.y;
          if (Math.hypot(x, y) < 24) h.keys(); else if (Math.abs(x) > Math.abs(y)) h.keys(Math.sign(x), 0, false, !me.winded); else h.keys(0, Math.sign(y), false, !me.winded);
        }
        yield;
        continue;
      }
      if (b.real) { // the Pause: wind its clock back while it lies open, and otherwise be where nothing lands
        const f = b.real;
        if (f.state === Pause.EXPOSED && Math.hypot(f.coreX - me.x, f.coreY - me.y) < 100) h.keys(0, 0, true);
        else h.keys(...foresee(f, me, b.wind, { rngSeed: h.state.rngSeed }));
        yield;
        continue;
      }
      if (b.maw) { // a memory: keep on the move, and go for the heart when it is down
        const core = b.real?.state === Pause.EXPOSED ? { x: b.real.coreX, y: b.real.coreY }
          : b.maw?.state === 'stuck' ? { x: b.maw.sx - RING[0] + Boss.ARENA.x, y: b.maw.sy - RING[1] + Boss.ARENA.y } : null;
        const to = core ?? { x: Boss.ARENA.x + Math.cos(t * 0.016) * 300, y: Boss.ARENA.y + Math.sin(t * 0.016) * 170 };
        const dx = to.x - me.x, dy = to.y - me.y;
        if (core && Math.hypot(dx, dy) < 80) {
          h.keys(0, 0, !!b.real);
          if (b.maw && t % 10 === 0) h.send({ type: 'use', past: true });
        } else if (Math.abs(dx) > Math.abs(dy)) h.keys(Math.sign(dx), 0, false, !me.winded);
        else h.keys(0, Math.sign(dy), false, !me.winded);
        yield;
        continue;
      }
      const hazards = [...b.haz, ...Boss.reaches(b)];
      const string = Boss.kind(b) === 'finale' ? Boss.STRINGS.filter((s, i) => !b.cut[i])
        .sort((p, q) => Math.hypot(p[0] - from.x, p[1] - from.y) - Math.hypot(q[0] - from.x, q[1] - from.y))[0] : null;
      // the sandbags: wait at the nearest peg whose bag is up
      const peg = b.bags
        ? b.bags.map((bag, i) => (bag.s === 'up' ? i : -1)).filter(i => i >= 0).sort((p, q) => Math.abs(Boss.PEGS[p] - from.x) - Math.abs(Boss.PEGS[q] - from.x))[0] : undefined;
      const goal = string ? { x: string[0], y: Math.max(Boss.FLOOR.y0 + 10, string[1]) }
        : peg !== undefined ? { x: Boss.PEGS[peg], y: Boss.PEG_Y } : b.open > 0 ? { x: b.spot[0], y: b.spot[1] } : { x: 0, y: 160 };
      let best = null, score = Infinity;
      for (const far of [30, 80, 160]) {
        for (const [dx, dy] of WAYS) {
          const to = {
            x: Math.max(Boss.FLOOR.x0 + 8, Math.min(Boss.FLOOR.x1 - 8, from.x + dx * far)),
            y: Math.max(Boss.FLOOR.y0 + 8, Math.min(Boss.FLOOR.y1 - 8, from.y + dy * far)),
          };
          const s = danger(hazards, from, to) + Math.hypot(to.x - goal.x, to.y - goal.y) * 0.02;
          if (s < score) { score = s; best = to; }
        }
      }
      if (heading && Math.hypot(heading.x - from.x, heading.y - from.y) > 6
        && danger(hazards, from, heading) + Math.hypot(heading.x - goal.x, heading.y - goal.y) * 0.02 <= score + 3) best = heading;
      heading = best;
      const near = Math.hypot(goal.x - from.x, goal.y - from.y), safe = danger(hazards, from, from) < 60;
      if (Math.hypot(goal.x - from.x, goal.y - from.y) < 60) { // close: go straight to it, if that is no worse
        if (danger(hazards, from, goal) <= danger(hazards, from, best) + 2) best = goal;
      }
      if (string && near < 60 && safe) h.keys(0, 0, true);
      else if (!string && b.t >= 0 && near < 60 && (peg !== undefined ? safe : b.open > 0)) {
        h.keys();
        if (peg === undefined || willMeet(b, Boss.PEGS[peg])) h.send({ type: 'use', past: true });
      } else {
        const dx = best.x - from.x, dy = best.y - from.y;
        const run = !me.winded && danger(hazards, from, from) >= 20;
        if (Math.abs(dx) > 3 && Math.abs(dx) >= Math.abs(dy)) h.keys(Math.sign(dx), 0, false, run);
        else if (Math.abs(dy) > 3) h.keys(0, Math.sign(dy), false, run);
        else if (Math.abs(dx) > 3) h.keys(Math.sign(dx), 0, false, run);
        else h.keys();
      }
      yield;
    }
    if (!h.state.auto?.extras) delete h.me.untouched;
    yield* h.wait(20);
  }
}