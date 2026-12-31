// CAPTAIN INKBEARD (web only): the pirate squid of Osseon's acid sea. Fishing can bring up the Tide Conch; find the black
// cave out on the sea, blow it inside and the captain rises. His attacks are what a squid captain would do:
//   ARMS      an arm rears out of the water and slams down along a line. Step off the line.
//   CANNON    the guns of his wreck lob shot at you. Get out from under the rings.
//   CHAIN     he flings a chain strung between two anchors: it drags across the water. Get round one of its ends.
//   INK       he spits pools of ink that stay. In one you are slowed and cannot see.
//   WHIRLPOOL the water drags you in toward his claw, past turning wreckage. Row out and thread it.
//   KEGS      he heaves powder kegs to where you are heading, and they go off in a cross. Stand off the arms.
// After each round he floats, spent, and can be struck (E). Four strikes end it and the Tide Orb he swallowed bobs up.
// Plain JSON in ws.tide and ws.drop. No drawing, no input.

import { nextRandom } from './rng.js';
import { gain, spend } from './bag.js';
import { mouthward, washed, INNER } from './seacave.js';

export const ARENA = 520, RISE = 150, SURFACE = 600, DEATH = 180, HITS = 3;
/** How worked up he is, 0 to 3: it quickens his attacks. */
export const anger = hits => [0, 1, 2][Math.min(2, hits)];
/** What takes each of his three lives, in order, when he floats spent. */
export const TASKS = ['rope', 'keg', 'gun'];
export const ROPE_NEAR = 80, ROPE_FAR = 340, KEG_GRAB = 80, KEG_HIT = 140, GUN_REACH = 120, FUSE = 165;
const TOLD = {
  rope: 'HE FLOATS, SPENT. RIDE ONE WHOLE CIRCLE ROUND HIM TO ROPE HIS ARMS',
  keg: 'HE FLOATS, SPENT. TAKE THE POWDER KEG (E) AND TOW IT INTO HIM',
  gun: 'HE FLOATS, SPENT. GET TO HIS OWN CANNON AND HOLD E TO FIRE IT',
};
export const ARM_LEN = 360, ARM_HALF = 34, ARM_LIE = 26, BALL_R = 66, BALL_BOOM = 22, SWEEP_WARN = 80, SWEEP_HALF = 28;
export const INK_FLY = 46, INK_R = 84, INK_LIFE = 720, JAWS = 130, JUNK_R = 32;
export const CHAIN_HALF = 210, CHAIN_WARN = 50, CHAIN_W = 22, KEG_FUSE = 66, KEG_ARM = 240, KEG_W = 30;
/** How long an arm or a shot takes to arrive, with `hits` strikes taken. */
export const armWarn = hits => 60 - anger(hits) * 5;
export const ballTime = hits => 72 - anger(hits) * 6;

const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const tenth = v => Math.round(v * 10) / 10;
const thousandth = v => Math.round(v * 1000) / 1000;

/** It answers inside the sea cave (sim/seacave.js), so the fight is round the middle of the cave. */
export function summon(ws, player, out, cave) {
  const { x: cx, y: cy } = cave;
  ws.tide = {
    state: 'rise', t: 0, cx, cy, x: cx, y: cy - 260, out: washed(cave), gun: mouthward(cave, -(INNER - 70)),
    hits: 0, queue: [], arms: [], balls: [], pools: [], junk: [], chains: [], kegs: [], aim: null,
  };
  for (const p of out) say(p, 'YOU SOUND THE TIDE CONCH. SOMETHING YELLS "AHOY" FROM VERY DEEP DOWN...');
}

/** Can the powder keg be taken in tow from where this player is? (E.) */
export const kegInReach = (ws, player) => {
  const k = ws.tide?.state === 'surface' && ws.tide.keg;
  return !!k && k.by === null && Math.hypot(player.x - k.x, player.y - k.y) < KEG_GRAB;
};
export function tow(ws, player) {
  ws.tide.keg.by = player.id;
  say(player, 'IN TOW. BRING IT TO HIM');
}
/** Standing in one of the ink pools. */
export const inked = (f, p) => !!f && (f.pools ?? []).some(([x, y, age]) => age >= INK_FLY && Math.hypot(p.x - x, p.y - y) < INK_R);

/** One of his lives goes. */
export function strike(ws, player) {
  const f = ws.tide;
  f.hits++;
  player.zapped = (player.zapped ?? 0) + 1;
  const done = TASKS[f.hits - 1];
  Object.assign(f, { t: 0, state: f.hits >= HITS ? 'death' : 'dive', arms: [], balls: [], pools: [], junk: [], chains: [], kegs: [], aim: null, task: null, keg: null, wound: null, fuse: 0, fired: done === 'gun' });
  const how = done === 'rope' ? 'THE ROPE BITES TIGHT' : done === 'keg' ? 'THE KEG GOES UP' : 'HIS OWN SHOT TAKES HIM';
  say(player, f.hits >= HITS ? `${how}. THAT WAS HIS LAST!` : `${how} (${f.hits}/${HITS}). HE DIVES`);
}

const go = (f, state) => Object.assign(f, { state, t: 0, arms: [], junk: [], chains: [], kegs: [], aim: null });

/** The attacks of one round, in order. Shot already in the air and ink on the water carry on into the next. */
const ROUNDS = [
  ['slam', 'cannon', 'chain', 'ink'],
  ['kegs', 'ink', 'whirl', 'slam', 'cannon'],
  ['whirl', 'chain', 'kegs', 'slam', 'cannon'],
];
const next = f => go(f, f.queue.shift() ?? 'surface');
/** Swim toward (x, y), easing off as he arrives. He never jumps from one spot to another. */
function swim(f, x, y, speed) {
  const dx = x - f.x, dy = y - f.y, d = Math.hypot(dx, dy);
  if (d < 0.5) return;
  const v = Math.min(speed, d * 0.09 + 0.4);
  f.x = tenth(f.x + dx / d * v);
  f.y = tenth(f.y + dy / d * v);
}
/** Where he likes to be while he throws things: to the north, drifting across to stay opposite you. */
function stalk(f, target) {
  const across = target ? Math.max(-250, Math.min(250, (target.x - f.cx) * 0.8)) : 0;
  swim(f, f.cx + across + Math.sin(f.t * 0.031) * 50, f.cy - 260 + Math.sin(f.t * 0.047) * 26, 4.5);
}
const begin = f => { f.queue = [...ROUNDS[Math.min(f.hits, ROUNDS.length - 1)]]; next(f); };

export function tickTide(state, ws, out) {
  const f = ws.tide;
  if (!f) return;
  if (f.state === 'parrot' || f.queue?.includes('parrot')) { // (a fight saved when something else dropped them for him)
    if (f.state === 'parrot') { f.state = 'kegs'; f.aim = f.bird; }
    f.queue = f.queue.map(a => (a === 'parrot' ? 'kegs' : a));
  }
  delete f.bird;
  const inside = out.filter(p => Math.hypot(p.x - f.cx, p.y - f.cy) <= ARENA + 60);
  if (!inside.length && f.state !== 'death') { ws.tide = null; return; }
  const random = () => nextRandom(state);
  const target = inside.length ? inside[Math.floor(random() * inside.length)] : null;
  const kill = (test, how) => {
    for (const p of inside) {
      if ((p.hover?.on || p.untouched) || p.frozen > 0 || !test(p)) continue;
      Object.assign(p, { x: f.out[0], y: f.out[1], frozen: 60 }); // washed out of the cave's mouth
      p.zapped = (p.zapped ?? 0) + 1;
      say(p, `${how}. SOUND THE CONCH TO TRY AGAIN`);
    }
  };
  const within = (x, y, r = ARENA - 40) => {
    const d = Math.hypot(x - f.cx, y - f.cy);
    return d <= r ? [Math.round(x), Math.round(y)] : [Math.round(f.cx + (x - f.cx) / d * r), Math.round(f.cy + (y - f.cy) / d * r)];
  };
  const shoot = (x, y) => f.balls.push([...within(x, y), 0, ballTime(f.hits)]);
  const hits = anger(f.hits);
  f.t++;
  const wasX = f.x;

  // shot in the air: [x, y, age, how long it flies]
  for (const b of f.balls) b[2]++;
  for (const [x, y, age, flight] of f.balls) {
    if (age >= flight && age < flight + 6) kill(p => Math.hypot(p.x - x, p.y - y) < BALL_R - 6, 'A CANNONBALL FOUND YOU');
  }
  f.balls = f.balls.filter(b => b[2] < b[3] + BALL_BOOM);
  // ink: [x, y, age]
  for (const p of f.pools) p[2]++;
  f.pools = f.pools.filter(p => p[2] < INK_LIFE);

  if (f.state === 'rise') {
    if (f.t === 1) { f.x = f.cx; f.y = f.cy - 260; }
    if (f.t >= RISE) begin(f);
  } else if (f.state === 'slam') { // arms: [x, y of the shoulder, which way it falls, age]
    stalk(f, target);
    const every = 32 - hits * 4, count = 5 + hits;
    if (f.t >= 20 && (f.t - 20) % every === 0 && (f.t - 20) / every < count && target) {
      const a = random() * Math.PI * 2, back = 150 + random() * 90;
      f.arms.push([Math.round(target.x - Math.cos(a) * back), Math.round(target.y - Math.sin(a) * back), thousandth(a), 0]);
    }
    for (const arm of f.arms) arm[3]++;
    const warn = armWarn(hits);
    for (const [x, y, a, age] of f.arms) {
      if (age < warn || age >= warn + 8) continue;
      const ux = Math.cos(a), uy = Math.sin(a);
      kill(p => {
        const along = (p.x - x) * ux + (p.y - y) * uy;
        return along > -20 && along < ARM_LEN && Math.abs((p.x - x) * -uy + (p.y - y) * ux) < ARM_HALF;
      }, 'ONE OF HIS ARMS CAME DOWN ON YOU');
    }
    f.arms = f.arms.filter(arm => arm[3] < warn + ARM_LIE);
    if (f.t > 20 + every * count && !f.arms.length) next(f);
  } else if (f.state === 'cannon') { // volleys from the wreck: one at you, the rest to box you in
    stalk(f, target);
    const every = 40 - hits * 4, volleys = 5 + (hits > 1 ? 1 : 0);
    if (f.t >= 20 && (f.t - 20) % every === 0 && (f.t - 20) / every < volleys && target) {
      shoot(target.x, target.y);
      const from = random() * Math.PI * 2, more = 2 + hits;
      for (let k = 0; k < more; k++) {
        const a = from + k * Math.PI * 2 / more, r = 140 + random() * 90;
        shoot(target.x + Math.cos(a) * r, target.y + Math.sin(a) * r);
      }
    }
    if (f.t > 20 + every * volleys + ballTime(hits)) next(f);
  } else if (f.state === 'chain') { // THE ANCHOR CHAIN: chains are [middle x, y, which way it drags, age]
    stalk(f, target);
    const count = 2 + (hits >= 2 ? 1 : 0), every = 120 - hits * 10;
    f.chains ??= [];
    if (f.t >= 20 && (f.t - 20) % every === 0 && (f.t - 20) / every < count && target) {
      const a = random() * Math.PI * 2;
      f.chains.push([Math.round(target.x - Math.cos(a) * 340), Math.round(target.y - Math.sin(a) * 340), thousandth(a), 0]);
    }
    const speed = 4 + hits * 0.5;
    for (const c of f.chains) {
      if (++c[3] > CHAIN_WARN) { c[0] = tenth(c[0] + Math.cos(c[2]) * speed); c[1] = tenth(c[1] + Math.sin(c[2]) * speed); }
    }
    for (const [x, y, a, age] of f.chains) {
      if (age <= CHAIN_WARN) continue;
      const ux = Math.cos(a), uy = Math.sin(a);
      kill(p => Math.abs((p.x - x) * ux + (p.y - y) * uy) < CHAIN_W && Math.abs((p.x - x) * -uy + (p.y - y) * ux) < CHAIN_HALF, 'THE ANCHOR CHAIN SWEPT YOU AWAY');
    }
    f.chains = f.chains.filter(c => c[3] < CHAIN_WARN + 190);
    if (f.t > 20 + every * count && !f.chains.length) next(f);
  } else if (f.state === 'kegs') { // THE KEGS: [x, y, age]. His aim swings to where you are heading, no faster than it can
    stalk(f, target);
    const count = 6 + hits * 2;
    f.kegs ??= [];
    f.aim ??= { x: f.x, y: f.y - 120, tx: f.x, ty: f.y, n: 0 };
    const b = f.aim;
    if (target && b.n < count) {
      const lead = 26, vx = (target.keys?.x ?? 0) * 3.4, vy = (target.keys?.y ?? 0) * 3.4;
      [b.tx, b.ty] = within(target.x + vx * lead, target.y + vy * lead);
    }
    const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d, 9 + hits);
    b.x = tenth(b.x + dx / d * v);
    b.y = tenth(b.y + dy / d * v);
    if (f.t > 30 && b.n < count && (f.t - 30) % (38 - hits * 4) === 0) { f.kegs.push([Math.round(b.x), Math.round(b.y), 0]); b.n++; }
    for (const k of f.kegs) k[2]++;
    for (const [x, y, age] of f.kegs) {
      if (age < KEG_FUSE || age >= KEG_FUSE + 8) continue;
      kill(p => (Math.abs(p.x - x) < KEG_W && Math.abs(p.y - y) < KEG_ARM) || (Math.abs(p.y - y) < KEG_W && Math.abs(p.x - x) < KEG_ARM), 'HIS POWDER KEG BLEW YOU UP');
    }
    f.kegs = f.kegs.filter(k => k[2] < KEG_FUSE + 22);
    if (b.n >= count && !f.kegs.length) next(f);
  } else if (f.state === 'ink') {
    stalk(f, target);
    const count = 5 + hits * 2;
    if (f.t >= 30 && (f.t - 30) % 18 === 0 && (f.t - 30) / 18 < count && target) {
      const a = random() * Math.PI * 2, r = (f.t - 30) % 54 === 0 ? 0 : 90 + random() * 150;
      f.pools.push([...within(target.x + Math.cos(a) * r, target.y + Math.sin(a) * r), 0]);
    }
    if (f.t > 30 + count * 18 + INK_FLY) next(f);
  } else if (f.state === 'whirl') { // junk: [how far out, angle, turning speed, kind]
    swim(f, f.cx, f.cy, 10);
    if (f.t === 1) {
      f.junk = Array.from({ length: 7 + hits * 2 }, (_, k) => {
        const r = 190 + (k % 4) * 78;
        return [r, thousandth(k * 2.399 + random()), thousandth((k % 2 ? -1 : 1) * (2.4 + hits * 0.3) / r), k % 3];
      });
    }
    for (const j of f.junk) j[1] = thousandth(j[1] + j[2]);
    if (f.t > 50) {
      const drag = 1.7 + hits * 0.3;
      for (const p of inside) {
        if ((p.hover?.on || p.untouched) || p.frozen > 0) continue;
        const dx = f.cx - p.x, dy = f.cy - p.y, d = Math.hypot(dx, dy) || 1;
        p.x = tenth(p.x + (dx / d - dy / d * 0.5) * drag);
        p.y = tenth(p.y + (dy / d + dx / d * 0.5) * drag);
      }
      kill(p => Math.hypot(p.x - f.cx, p.y - f.cy) < JAWS - 10, 'HIS CLAW SNAPPED YOU UP');
      for (const [r, a] of f.junk) kill(p => Math.hypot(p.x - f.cx - Math.cos(a) * r, p.y - f.cy - Math.sin(a) * r) < JUNK_R, 'THE WRECKAGE STRUCK YOU');
    }
    if (hits >= 3 && f.t > 100 && f.t % 80 === 0 && target) shoot(target.x, target.y);
    if (f.t >= 380) next(f);
  } else if (f.state === 'surface') { // spent: it floats near the middle, and one of his lives can be taken
    if (f.t === 1) {
      const a = random() * Math.PI * 2;
      f.spot = [Math.round(f.cx + Math.cos(a) * 130), Math.round(f.cy + Math.sin(a) * 130)];
      f.pools = [];
      f.task = TASKS[f.hits];
      f.wound = {};
      f.fuse = 0;
      f.keg = f.task === 'keg' ? { x: Math.round(f.cx - Math.cos(a) * 300), y: Math.round(f.cy - Math.sin(a) * 300), by: null } : null;
      for (const p of inside) say(p, TOLD[f.task]);
    }
    if (f.spot) swim(f, f.spot[0], f.spot[1], 8);
    if (f.t > 40) {
      const who = task(f, inside);
      if (who) { strike(ws, who); return; }
    }
    if (f.t >= SURFACE) { Object.assign(f, { task: null, keg: null, wound: null, fuse: 0 }); begin(f); }
  } else if (f.state === 'dive') {
    if (f.t > 40) swim(f, f.cx, f.cy - 260, 9); // away under the water
    if (f.t >= 90) begin(f);
  } else if (f.state === 'death') {
    if (f.t < DEATH) return;
    ws.drop = [f.x, f.y];
    ws.seaBeaten = true;
    ws.conch = false;
    spend(state, 'sample_tide_conch');
    ws.tide = null;
    for (const p of inside) tell(p, 'CAPTAIN INKBEARD tips its hat, rolls over and goes down for good.', 'Something it had swallowed bobs up where it sank, glowing: THE TIDE ORB.');
  } else begin(f); // (an attack saved from before there were these)
  if (ws.tide) f.vx = tenth((f.vx ?? 0) * 0.85 + (f.x - wasX) * 0.15); // which way he is leaning
}

/** One tick of whatever takes his life this time. Gives the player who has just done it. */
function task(f, inside) {
  if (f.task === 'rope') { // wound[id]: [angle last seen, how far round, where they were]
    for (const p of inside) {
      const d = Math.hypot(p.x - f.x, p.y - f.y), a = Math.atan2(p.y - f.y, p.x - f.x);
      if (p.frozen > 0 || d < ROPE_NEAR || d > ROPE_FAR) { delete f.wound[p.id]; continue; }
      const [was, round] = f.wound[p.id] ?? [a, 0];
      const now = thousandth(round + Math.atan2(Math.sin(a - was), Math.cos(a - was)));
      f.wound[p.id] = [thousandth(a), now, Math.round(p.x), Math.round(p.y)];
      if (Math.abs(now) >= Math.PI * 2) return p;
    }
  } else if (f.task === 'keg') {
    const k = f.keg, holder = k.by === null ? null : inside.find(p => p.id === k.by && !(p.frozen > 0));
    if (!holder) { k.by = null; return null; }
    const d = Math.hypot(holder.x - k.x, holder.y - k.y); // it trails behind on its line
    if (d > 60) { k.x = tenth(k.x + (holder.x - k.x) / d * (d - 60)); k.y = tenth(k.y + (holder.y - k.y) / d * (d - 60)); }
    if (Math.hypot(k.x - f.x, k.y - f.y) < KEG_HIT) return holder;
  } else if (f.task === 'gun') {
    const gunner = inside.find(p => !(p.frozen > 0) && p.keys?.e && Math.hypot(p.x - f.gun[0], p.y - f.gun[1]) < GUN_REACH);
    f.fuse = gunner ? f.fuse + 1 : Math.max(0, f.fuse - 2);
    if (f.fuse >= FUSE) return gunner;
  }
  return null;
}

export function takeOrb(state, ws, player) {
  ws.drop = null;
  ws.orb = true;
  gain(state, player, 'sample_tide_orb');
  say(player, 'THE TIDE ORB!');
}