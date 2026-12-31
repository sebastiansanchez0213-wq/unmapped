// THE THINGS IN THE SKIN (web only): four creatures that hunt you across Derma, each in its own way, and each with its
// own soft spot. They can eat you; you can kill them. No drawing, no input; the state is plain data, in ws.beasts.
//
//   spine     a centipede. It goes where you have been, and rears before it lunges. Only the end of its tail is soft:
//             cut it away a piece at a time, then the head.
//   starer    cannot move while anybody is looking at it. Strike it while it blinks.
//   listener  swims under the skin, after footsteps. Stand still and it puts its eyes up to look: strike them.
//   leaper    jumps to where you are going. Turn aside, and strike it while it flails on its back.

import { nextRandom } from './rng.js';
import { inVillage } from './villages.js';
import { PAD, MW, MH } from './derma.js';
import { shipPlace } from './primer.js';
import { shipKeep } from './shipzone.js';

export const HEARTS = 3, SEG = 38, REACH = 105, SAFE = 700;
export const BLINK = 45, STARE = 130, LEAP = 30, ERUPT = 12;
export const KINDS = ['spine', 'starer', 'listener', 'leaper'];
export const NAME = { spine: 'THE CRAWLING SPINE', starer: 'THE STARER', listener: 'THE LISTENER', leaper: 'THE LEAPER' };
export const HINT = {
  spine: 'IT GOES WHERE YOU HAVE BEEN. ONLY THE END OF ITS TAIL IS SOFT.',
  starer: 'IT CANNOT MOVE WHILE YOU LOOK AT IT. STRIKE WHEN IT BLINKS.',
  listener: 'IT HUNTS FOOTSTEPS. STAND STILL, AND STRIKE WHEN IT LOOKS UP.',
  leaper: 'IT JUMPS WHERE YOU ARE GOING. TURN, AND STRIKE WHILE IT FLAILS.',
};
const LAIR = { spine: [13700, 7300], starer: [9100, 8200], listener: [10400, 12600], leaper: [16300, 11600] };
export const FULL = { spine: 9, starer: 3, listener: 3, leaper: 3 };
const WAKE = 800, LOSE = 2200;
/** What each of the four is worth, in salt, and the words for it. */
const PAY = 15;
export const pay = ws => { if (!ws.folk) return ''; ws.folk.coins += PAY; return `: +${PAY} SALT`; };
const FACING = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

const say = (player, text) => { player.notice = text; player.noticeId++; };
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
const inside = (v, most) => Math.max(60, Math.min(most - 60, v));
export const safe = (x, y) => dist(x, y, PAD.x, PAD.y) < SAFE || dist(x, y, PAD.x, PAD.down) < SAFE || inVillage('Derma', x, y);
/** How many hearts there are to lose: two more in the Porelings' padded hide. */
export const most = ws => HEARTS + (ws.folk?.owned.hide ? 2 : 0);
export const skin = player => (player.skin ??= { hp: HEARTS, inv: 0, swing: 0, down: 0 });
export const dead = ws => (ws.beasts ?? []).filter(b => b.dead).length;

function fresh(kind) {
  const [x, y] = LAIR[kind];
  const b = { kind, x, y, hp: FULL[kind], awake: false, mode: 'rest', timer: 0, cool: 0, hurt: 0, stare: 0, still: 0, vx: 0, vy: 0 };
  if (kind === 'spine') Object.assign(b, { body: Array.from({ length: FULL.spine - 1 }, (_, i) => [x + (i + 1) * SEG, y]), trail: [] });
  return b;
}
export const make = () => KINDS.map(fresh);

/** Toward (tx, ty), never off the map or into the rocket's clearing. */
function step(b, tx, ty, speed) {
  const d = dist(b.x, b.y, tx, ty);
  if (d < 0.5) return 0;
  const go = Math.min(speed, d);
  const x = inside(b.x + (tx - b.x) / d * go, MW), y = inside(b.y + (ty - b.y) / d * go, MH);
  if (!safe(x, y)) Object.assign(b, { x, y });
  return d - go;
}
/** Whatever it did just now, none of it ends up inside the ship. */
function keepOut(b, keep) {
  const at = keep.out(b.x, b.y, 60, 60);
  if (at) Object.assign(b, { x: at.x, y: at.y });
  for (const s of b.body ?? []) {
    const to = keep.out(s[0], s[1], 40, 40);
    if (to) [s[0], s[1]] = [to.x, to.y];
  }
}

/** Each piece of the centipede is dragged along behind the one before. */
function drag(b) {
  let [ax, ay] = [b.x, b.y];
  for (const s of b.body) {
    const d = dist(s[0], s[1], ax, ay);
    if (d > SEG) { s[0] += (ax - s[0]) / d * (d - SEG); s[1] += (ay - s[1]) / d * (d - SEG); }
    [ax, ay] = s;
  }
}

/** Where it can be hurt just now, or null. */
export function soft(b) {
  if (b.dead) return null;
  if (b.kind === 'spine') return b.body.length ? b.body[b.body.length - 1] : [b.x, b.y];
  if (b.kind === 'starer') return b.mode === 'blink' ? [b.x, b.y] : null;
  if (b.kind === 'listener') return b.mode === 'peek' ? [b.x, b.y] : null;
  return b.mode === 'tangled' ? [b.x, b.y] : null;
}

/** The creature your blow would land on. */
export function strikable(ws, player) {
  if (player.skin?.down) return null;
  let best = null;
  (ws.beasts ?? []).forEach((b, i) => {
    const at = soft(b);
    if (!at) return;
    const d = dist(player.x, player.y, at[0], at[1]);
    if (d <= REACH && (!best || d < best.d)) best = { beast: i, d, x: at[0], y: at[1] };
  });
  return best;
}

/** Is any part of a living creature within `reach`? */
const touching = (ws, player, reach) => (ws.beasts ?? []).some(b => !b.dead && (b.kind !== 'listener' || b.mode === 'peek')
  && [[b.x, b.y], ...(b.body ?? [])].some(([x, y]) => dist(player.x, player.y, x, y) <= reach));

/** E, with a creature about. True if the blow was spent on one. */
export function strike(state, ws, player) {
  const me = skin(player);
  if (me.down) return true;
  const t = strikable(ws, player);
  if (!t && !touching(ws, player, 120)) return false;
  if (me.swing > 0) return true;
  me.swing = 24;
  if (!t) { say(player, 'ITS HIDE TURNS YOUR BLOW'); return true; }
  const b = ws.beasts[t.beast];
  player.zapped = (player.zapped ?? 0) + 1;
  b.hp--;
  b.hurt = 24;
  if (b.kind === 'spine') b.body.pop();
  if (b.hp <= 0) {
    Object.assign(b, { dead: true, awake: false, mode: 'dead' });
    say(player, `${NAME[b.kind]} IS DEAD (${dead(ws)}/4)${pay(ws)}`);
    return true;
  }
  say(player, b.kind === 'spine' ? `A PIECE COMES OFF (${b.hp} LEFT)` : `IT SHRIEKS (${b.hp} MORE)`);
  if (b.kind === 'starer') { // it is gone, somewhere behind you
    const a = nextRandom(state) * Math.PI * 2;
    Object.assign(b, { x: inside(player.x + Math.cos(a) * 520, MW), y: inside(player.y + Math.sin(a) * 520, MH), mode: 'hunt', stare: 0 });
  } else if (b.kind === 'listener') Object.assign(b, { mode: 'sink', timer: 80 });
  else if (b.kind === 'leaper') Object.assign(b, { mode: 'stalk', cool: 15 });
  return true;
}

export function bite(player) {
  const me = skin(player);
  if ((player.hover?.on || player.untouched) || me.inv > 0 || me.down) return false;
  me.inv = 90;
  player.zapped = (player.zapped ?? 0) + 1;
  if (--me.hp > 0) { say(player, `BITTEN (${me.hp} LEFT)`); return true; }
  me.down = 170;
  say(player, 'IT HAS YOU');
  return true;
}

const HUNT = {
  spine(state, ws, b, prey, d) {
    const last = b.trail[b.trail.length - 1];
    if (!last || dist(last[0], last[1], prey.x, prey.y) > 24) b.trail.push([Math.round(prey.x), Math.round(prey.y)]);
    if (b.trail.length > 150) b.trail.shift();
    if (b.mode === 'rear') {
      if (--b.timer <= 0) Object.assign(b, { mode: 'lunge', timer: 24 });
    } else if (b.mode === 'lunge') {
      step(b, b.x + b.vx * 40, b.y + b.vy * 40, 10);
      if (--b.timer <= 0) Object.assign(b, { mode: 'hunt', cool: 170 });
    } else {
      const speed = 2.5 + (FULL.spine - b.hp) * 0.18; // shorter, and quicker
      if (d < 170 || !b.trail.length) step(b, prey.x, prey.y, speed);
      else if (step(b, b.trail[0][0], b.trail[0][1], speed) < 30) b.trail.shift();
      if (b.cool === 0 && d < 260) Object.assign(b, { mode: 'rear', timer: 36, vx: (prey.x - b.x) / (d || 1), vy: (prey.y - b.y) / (d || 1) });
    }
    drag(b);
    if (b.mode !== 'rear' && dist(b.x, b.y, prey.x, prey.y) < 40) bite(prey);
  },

  starer(state, ws, b, prey, d, cast) {
    const watched = cast.some(p => {
      const dx = b.x - p.x, dy = b.y - p.y, far = Math.hypot(dx, dy), [fx, fy] = FACING[p.face] ?? FACING.down;
      return far < 700 && (dx * fx + dy * fy) / (far || 1) > 0.5;
    });
    if (!watched) {
      Object.assign(b, { mode: 'hunt', stare: 0 });
      step(b, prey.x, prey.y, 4.4);
      if (dist(b.x, b.y, prey.x, prey.y) < 48 && bite(prey)) {
        const a = Math.atan2(b.y - prey.y, b.x - prey.x);
        Object.assign(b, { x: inside(prey.x + Math.cos(a) * 380, MW), y: inside(prey.y + Math.sin(a) * 380, MH) });
      }
      return;
    }
    b.stare++;
    if (b.stare >= STARE + BLINK) b.stare = 0;
    b.mode = b.stare >= STARE ? 'blink' : 'frozen';
  },

  listener(state, ws, b, prey, d, cast) {
    if (prey.moving) { b.heard = [prey.x, prey.y]; b.still = 0; } else b.still++;
    const up = () => Object.assign(b, { mode: 'burst', timer: 44, x: prey.x, y: prey.y });
    if (b.mode === 'burst') {
      if (--b.timer === ERUPT) for (const p of cast) if (dist(p.x, p.y, b.x, b.y) < 64) bite(p);
      if (b.timer <= 0) Object.assign(b, { mode: 'prowl', cool: 80 });
    } else if (b.mode === 'peek') {
      if (prey.moving) { up(); b.timer = 34; }
      else if (--b.timer <= 0) Object.assign(b, { mode: 'prowl', cool: 120 });
    } else if (b.mode === 'sink') {
      if (--b.timer <= 0) Object.assign(b, { mode: 'prowl', cool: 60, still: 0 });
    } else {
      b.mode = 'prowl';
      const loud = prey.moving && prey.keys?.shift && !prey.winded;
      if (b.heard) step(b, b.heard[0], b.heard[1], prey.moving ? (loud ? 5 : 3.4) : 2);
      if (prey.moving && b.cool === 0 && dist(b.x, b.y, prey.x, prey.y) < 60) up();
      else if (b.still > 70 && b.cool === 0 && d < 420) {
        const a = nextRandom(state) * Math.PI * 2;
        Object.assign(b, { mode: 'peek', timer: 200, x: inside(prey.x + Math.cos(a) * 80, MW), y: inside(prey.y + Math.sin(a) * 80, MH) });
      }
    }
  },

  leaper(state, ws, b, prey, d, cast) {
    const was = b.seen ?? [prey.x, prey.y]; // how the prey has been going
    const dx = prey.x - was[0], dy = prey.y - was[1];
    if (Math.hypot(dx, dy) < 40) { b.vx = b.vx * 0.7 + dx * 0.3; b.vy = b.vy * 0.7 + dy * 0.3; }
    b.seen = [prey.x, prey.y];
    if (b.mode === 'crouch') {
      if (--b.timer > 0) return;
      const tx = prey.x + b.vx * LEAP, ty = prey.y + b.vy * LEAP, far = dist(b.x, b.y, tx, ty), part = Math.min(1, 560 / (far || 1));
      Object.assign(b, { mode: 'leap', timer: LEAP, from: [b.x, b.y], to: [inside(b.x + (tx - b.x) * part, MW), inside(b.y + (ty - b.y) * part, MH)] });
    } else if (b.mode === 'leap') {
      const u = 1 - --b.timer / LEAP;
      Object.assign(b, { x: b.from[0] + (b.to[0] - b.from[0]) * u, y: b.from[1] + (b.to[1] - b.from[1]) * u });
      if (b.timer > 0) return;
      let caught = false;
      for (const p of cast) if (dist(p.x, p.y, b.x, b.y) < 72) caught = bite(p) || caught;
      Object.assign(b, caught ? { mode: 'recover', timer: 60 } : { mode: 'tangled', timer: 110 });
      if (!caught) say(prey, 'IT IS ON ITS BACK!');
    } else if (b.mode === 'tangled' || b.mode === 'recover') {
      if (--b.timer <= 0) Object.assign(b, { mode: 'stalk', cool: 40 });
    } else {
      b.mode = 'stalk';
      if (d > 270) step(b, prey.x, prey.y, 3.3);
      if (b.cool === 0 && d < 430) Object.assign(b, { mode: 'crouch', timer: 36 - (FULL.leaper - b.hp) * 7 });
    }
  },
};

/** One tick. `auto`: the computer is playing, and is left alone. */
export function tick(state, ws, out) {
  ws.beasts ??= make();
  for (const p of out) {
    const me = skin(p);
    if (me.inv > 0) me.inv--;
    if (me.swing > 0) me.swing--;
    if (me.down > 0) {
      p.frozen = 2;
      if (--me.down === 0) { // you wake at the hatch, and what ate you is whole again, back in its lair
        const place = shipPlace(state);
        Object.assign(p, { x: place.doorX, y: place.ground + (place.up ? -60 : 60), frozen: 20 });
        Object.assign(me, { hp: most(ws), inv: 150 });
        ws.beasts.forEach((b, i) => { if (!b.dead && b.prey === p.id) ws.beasts[i] = fresh(b.kind); });
        say(p, 'YOU WAKE BESIDE THE ROCKET');
      }
    } else if (me.hp < most(ws) && state.tick % 360 === 0 && !ws.beasts.some(b => b.awake && dist(p.x, p.y, b.x, b.y) < 900)) me.hp++;
  }
  const keep = shipKeep(state);
  const cast = state.auto && !state.auto.extras ? [] : out.filter(p => !skin(p).down && !safe(p.x, p.y) && !keep.touches(p.x, p.y, 0, 0));
  for (const b of ws.beasts) {
    if (b.dead) continue;
    if (b.hurt > 0) b.hurt--;
    if (b.cool > 0) b.cool--;
    let prey = null, d = Infinity;
    for (const p of cast) {
      const far = dist(p.x, p.y, b.x, b.y);
      if (far < d) { prey = p; d = far; }
    }
    if (b.awake && (!prey || d > LOSE)) Object.assign(b, { awake: false, mode: 'rest', stare: 0 });
    if (!b.awake) {
      if (prey && d < WAKE * (ws.tale?.stage >= 3 && !ws.parasiteBeaten ? 1.5 : 1)) { // (the skin on you smells)
        Object.assign(b, { awake: true, mode: b.kind === 'listener' ? 'prowl' : 'hunt', prey: prey.id, cool: 60, heard: [prey.x, prey.y], still: 0, seen: null });
        if (b.trail) b.trail = [];
        say(prey, `${NAME[b.kind]} HAS FOUND YOU`);
      } else { // home again
        step(b, ...LAIR[b.kind], 2);
        if (b.body) drag(b);
        keepOut(b, keep);
        continue;
      }
    }
    b.prey = prey.id;
    HUNT[b.kind](state, ws, b, prey, d, cast);
    keepOut(b, keep);
  }
}
