// THE PAUSE (PauseBoss.java): a spider as big as a house with a clock on its back. It comes whenever time is
// frozen. Every attack shows where it will land. When it tires it lowers itself: hit its heart (E) where its shadow
// fell: every blow turns its clock back, and over as many visits as it takes that brings it to midnight. One hit and
// you are down, unless you roll (tap SHIFT) through it. No drawing, no input; the state is plain data.

import { pressed } from './blows.js';
import { nextRandom } from './rng.js';

export const ARENA = 470, WIND_TOTAL = 1200, DEATH_LEN = 200, BLOW = 80; // (fifteen blows to midnight)
export const INTRO = 0, IDLE = 1, ATTACK = 2, DESCEND = 3, EXPOSED = 4, RISE = 5, DYING = 6;
export const A_PENDULUM = 0, A_HANDS = 1, A_GEARS = 2, A_HOUR = 3, A_GAZE = 4, A_PAST = 5;
export const H_GEAR = 0, H_GAZE = 1, H_PEND = 2, H_ECHO = 3;
const MIN_CYCLE = 620, TRAIL = 100, ECHO_BACK = 90;

export const woundPart = wound => Math.min(1, wound / WIND_TOTAL);
export const phase = wound => Math.max(0, Math.min(2, Math.floor(woundPart(wound) * 3)));
const pick = (wound, a, b, c) => [a, b, c][phase(wound)];
const tenth = v => Math.round(v * 10) / 10;

/** The arena opens round (x, y). */
export const spawn = (x, y) => ({
  state: INTRO, t: 0, attack: -1, last: -1, step: 0, cycle: 0, age: 0, cx: x, cy: y, eyeX: x, eyeY: y - 260, eyeA: -Math.PI / 2,
  drop: 0, coreX: x, coreY: y, lookX: x, lookY: y, handA: 0, handB: 0, hourAt: 0, slow: 0, hz: [], trail: [], winding: false,
  card: '', cardT: 0, shake: 0, hit: 0, prey: null,
});

/** The ring of spires. */
export function blocks(b, x, y) {
  if (!b || b.state === DYING) return false;
  const d = Math.hypot(x - b.cx, y - b.cy);
  return d > ARENA - 18 && d < ARENA + 60;
}

const go = (b, s) => { b.state = s; b.t = 0; b.step = 0; };

const segDist = (px, py, ax, ay, bx, by) => {
  const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy;
  const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / l2));
  return Math.hypot(px - (ax + vx * t), py - (ay + vy * t));
};

/** The roll of one fighter: kept on the player. */
export const roller = player => (player.roll ??= { t: 0, cool: 0, inv: 0, dx: 0, dy: 0, flash: 0 });

export function startRoll(b, player) {
  const r = roller(player);
  if (!b || b.state === DYING || b.state === INTRO || r.cool > 0 || r.t > 0) return;
  let mx = player.keys?.x ?? 0, my = player.keys?.y ?? 0;
  if (!mx && !my) { mx = player.x - b.lookX; my = player.y - b.lookY; }
  const l = Math.max(0.001, Math.hypot(mx, my));
  Object.assign(r, { dx: mx / l, dy: my / l, t: 16, cool: 40, inv: Math.max(r.inv, 22) });
}

function hurt(b, player, down) {
  if (b.state === DYING || b.state === INTRO || down.has(player.id) || (player.hover?.on || player.untouched)) return;
  const r = roller(player);
  if (r.t >= 8 && b.slow === 0) { b.slow = 70; r.flash = 24; return; } // rolled through it at the last moment
  if (r.inv > 0 || r.t > 0) return;
  down.add(player.id);
}

function startAttack(state, b, wound, p) {
  const rnd = () => nextRandom(state);
  if (b.cycle >= MIN_CYCLE + wound / 2) { // tired: it comes down
    const a = rnd() * Math.PI * 2, d = 170 + rnd() * 60;
    b.coreX = p.x + Math.cos(a) * d;
    b.coreY = p.y + Math.sin(a) * d * 0.7;
    const far = Math.hypot(b.coreX - b.cx, b.coreY - b.cy), most = ARENA - 110;
    if (far > most) {
      b.coreX = b.cx + (b.coreX - b.cx) / far * most;
      b.coreY = b.cy + (b.coreY - b.cy) / far * most;
    }
    go(b, DESCEND);
    return;
  }
  const n = phase(wound) === 0 ? 5 : 6;
  let a;
  do a = Math.floor(rnd() * n); while (a === b.last);
  b.attack = b.last = a;
  go(b, ATTACK);
}

function attackTick(state, b, wound, prey, fighters, down) {
  const rnd = () => nextRandom(state), px = prey.x, py = prey.y, t = b.t;
  if (b.attack === A_PENDULUM) {
    const n = pick(wound, 2, 3, 3), warn = pick(wound, 100, 84, 84), every = pick(wound, 90, 70, 70);
    if (b.step < n && t >= 1 + b.step * every) {
      const ang = rnd() * Math.PI, off = (rnd() - 0.5) * 120;
      b.hz.push([H_PEND, tenth(px - Math.sin(ang) * off), tenth(py + Math.cos(ang) * off), 0, warn, ang, pick(wound, 170, 150, 150), 0, 0]);
      b.step++;
    }
    if (b.step >= n && t > n * every + warn + 160) go(b, IDLE);
  } else if (b.attack === A_HANDS) {
    const wind = 80, len = pick(wound, 220, 260, 260);
    if (t === 1) { b.handA = Math.atan2(py - b.cy, px - b.cx) + Math.PI * 0.8; b.handB = b.handA + Math.PI; }
    if (t < wind) { b.handA += 0.006; b.handB -= 0.006; }
    else {
      b.handA += 0.013 + 0.003 * phase(wound);
      b.handB -= 0.019 + 0.004 * phase(wound);
      const L = ARENA - 20;
      for (const p of fighters) {
        if (segDist(p.x, p.y, b.cx, b.cy, b.cx + Math.cos(b.handA) * L, b.cy + Math.sin(b.handA) * L) < 18
          || segDist(p.x, p.y, b.cx, b.cy, b.cx + Math.cos(b.handB) * L * 0.72, b.cy + Math.sin(b.handB) * L * 0.72) < 16) hurt(b, p, down);
      }
    }
    if (t >= wind + len) go(b, IDLE);
  } else if (b.attack === A_GEARS) {
    const waves = 3, every = pick(wound, 70, 60, 60), warn = pick(wound, 90, 76, 76);
    if (b.step < waves && t >= 1 + b.step * every) {
      const k = pick(wound, 2, 3, 3);
      for (let q = 0; q < k; q++) {
        const gx = q === 0 ? px : b.cx + (rnd() - 0.5) * ARENA * 1.6, gy = q === 0 ? py : b.cy + (rnd() - 0.5) * ARENA * 1.6;
        if (Math.hypot(gx - b.cx, gy - b.cy) > ARENA - 60) continue;
        b.hz.push([H_GEAR, tenth(gx), tenth(gy), 0, warn, tenth(rnd() * 6), 52 + Math.floor(rnd() * 20), 0, 0]);
      }
      b.step++;
    }
    if (b.step >= waves && t > waves * every + warn + 60) go(b, IDLE);
  } else if (b.attack === A_HOUR) {
    const per = pick(wound, 20, 17, 17), ahead = 3;
    if (t === 1) b.hourAt = Math.floor((Math.atan2(py - b.cy, px - b.cx) + Math.PI * 2) % (Math.PI * 2) / (Math.PI / 6)) + 6;
    const k = Math.floor(b.hourAt + Math.floor(t / per));
    for (const p of fighters) {
      const yours = Math.floor((Math.atan2(p.y - b.cy, p.x - b.cx) + Math.PI * 2) % (Math.PI * 2) / (Math.PI / 6));
      if (Math.floor(t / per) >= ahead && (((k - ahead) % 12) + 12) % 12 === yours && Math.hypot(p.x - b.cx, p.y - b.cy) > 60) hurt(b, p, down);
    }
    if (t > per * (12 + ahead)) go(b, IDLE);
  } else if (b.attack === A_GAZE) {
    const shots = pick(wound, 3, 5, 5), every = pick(wound, 75, 60, 60);
    if (b.step < shots && t >= 1 + b.step * every) {
      b.hz.push([H_GAZE, tenth(px), tenth(py), 0, pick(wound, 64, 54, 54), 0, 0, 0, 0]);
      b.step++;
    }
    if (b.step >= shots && t > shots * every + 80) go(b, IDLE);
  } else if (b.attack === A_PAST) {
    if (t === 1) b.hz.push([H_ECHO, tenth(px), tenth(py), 0, 40, ECHO_BACK, 0, 0, 0]);
    if (t > 400) { b.hz = b.hz.filter(h => h[0] !== H_ECHO); go(b, IDLE); }
  }
}

/** One frame of a hazard. True when it is finished. */
function stepHazard(b, h, prey, fighters, down) {
  const [type] = h, ht = h[3], warn = h[4];
  if (type === H_GEAR) {
    if (ht === warn) {
      b.shake = Math.max(b.shake, 14);
      for (const p of fighters) if (Math.hypot(p.x - h[1], p.y - h[2]) < h[6]) hurt(b, p, down);
    }
    return ht > warn + 45;
  }
  if (type === H_GAZE) {
    if (ht < warn - 14) { h[1] = tenth(h[1] + (prey.x - h[1]) * 0.12); h[2] = tenth(h[2] + (prey.y - h[2]) * 0.12); }
    if (ht === warn) {
      b.shake = Math.max(b.shake, 8);
      for (const p of fighters) if (Math.hypot(p.x - h[1], p.y - h[2]) < 46) hurt(b, p, down);
    }
    return ht > warn + 18;
  }
  if (type === H_PEND) {
    const swing = h[6];
    if (ht > warn && ht <= warn + swing) {
      const s = Math.sin((ht - warn) / swing * Math.PI * 2 - Math.PI / 2), reach = ARENA * 1.1;
      h[7] = tenth(h[1] + Math.cos(h[5]) * s * reach);
      h[8] = tenth(h[2] + Math.sin(h[5]) * s * reach);
      for (const p of fighters) if (Math.hypot(p.x - h[7], p.y - h[8]) < 46) hurt(b, p, down);
    }
    return ht > warn + swing + 10;
  }
  if (ht < warn) return false; // YOUR PAST
  if (b.trail.length > h[5]) {
    const q = b.trail[b.trail.length - 1 - h[5]];
    h[1] = q[0];
    h[2] = q[1];
  }
  for (const p of fighters) if (Math.hypot(p.x - h[1], p.y - h[2]) < 18) hurt(b, p, down);
  return false;
}

/**
 * One frame of the fight. `fighters` are the players still standing in the ring; those struck this frame are put in
 * `down`. `wind.v` is how far its clock has been wound back. Returns true when it has finished dying.
 */
export function update(state, b, wind, fighters, down) {
  if (!fighters.length && b.state !== DYING) return false;
  const prey = fighters.find(p => p.id === b.prey) ?? fighters[0] ?? { x: b.lookX, y: b.lookY, id: null };
  b.prey = prey.id;
  b.age++;
  b.t++;
  b.cycle++;
  if (b.cardT > 0) b.cardT--;
  if (b.shake > 0) b.shake--;
  if (b.hit > 0) b.hit--;
  b.winding = false;
  b.trail.push([Math.round(prey.x), Math.round(prey.y)]);
  if (b.trail.length > TRAIL) b.trail.shift();
  const lk = b.state === ATTACK && b.attack === A_GAZE ? 0.03 : 0.06;
  b.lookX = tenth(b.lookX + (prey.x - b.lookX) * lk);
  b.lookY = tenth(b.lookY + (prey.y - b.lookY) * lk);
  if (b.slow > 0) { b.slow--; return false; } // its time is stopped

  // where it hangs: circling the arena, keeping its distance; down over its heart when it tires
  let tx = b.eyeX, ty = b.eyeY;
  if (b.state === DESCEND || b.state === EXPOSED) { tx = b.coreX; ty = b.coreY; }
  else if (b.state !== DYING) {
    b.eyeA += b.state === ATTACK ? 0.004 : 0.0025;
    const rr = ARENA * 0.55;
    tx = b.cx + Math.cos(b.eyeA) * rr;
    ty = b.cy + Math.sin(b.eyeA) * rr * 0.7;
    const dx = tx - prey.x, dy = ty - prey.y, d = Math.hypot(dx, dy);
    if (d < 200) { tx = prey.x + dx / Math.max(1, d) * 200; ty = prey.y + dy / Math.max(1, d) * 200; b.eyeA += 0.01; }
  }
  const k = b.state === DESCEND ? 0.08 : 0.02;
  b.eyeX = tenth(b.eyeX + (tx - b.eyeX) * k);
  b.eyeY = tenth(b.eyeY + (ty - b.eyeY) * k);

  for (let i = b.hz.length - 1; i >= 0; i--) {
    const h = b.hz[i];
    h[3]++;
    if (stepHazard(b, h, prey, fighters, down)) b.hz.splice(i, 1);
  }

  const wound = wind.v;
  if (b.state === INTRO) {
    if (b.t === 1) { b.shake = 30; b.card = 'THE PAUSE'; b.cardT = 200; }
    if (b.t >= 240) { b.cycle = 0; go(b, IDLE); }
  } else if (b.state === IDLE) {
    if (b.t >= pick(wound, 110, 78, 50)) startAttack(state, b, wound, prey);
  } else if (b.state === ATTACK) attackTick(state, b, wound, prey, fighters, down);
  else if (b.state === DESCEND) {
    b.drop = Math.min(1, b.t / 70);
    if (b.t === 70) {
      b.shake = 26;
      for (const p of fighters) if (Math.hypot(p.x - b.coreX, p.y - b.coreY) < 70) hurt(b, p, down);
      go(b, EXPOSED);
    }
  } else if (b.state === EXPOSED) {
    b.drop = 1;
    for (const p of fighters) if (pressed(b, p) && !down.has(p.id) && Math.hypot(p.x - b.coreX, p.y - b.coreY) < 110) { wind.v = Math.min(WIND_TOTAL, wind.v + BLOW); b.shake = Math.max(b.shake, 10); b.hit = 8; } // each blow turns its clock back
    {
      if (wind.v >= WIND_TOTAL) {
        Object.assign(b, { card: 'MIDNIGHT', cardT: 180, shake: 40, eyeX: b.coreX, eyeY: b.coreY, hz: [] });
        go(b, DYING);
        return false;
      }
    }
    if (b.t >= pick(wind.v, 270, 240, 210)) go(b, RISE);
  } else if (b.state === RISE) {
    b.drop = Math.max(0, 1 - b.t / 50);
    if (b.t >= 60) { b.cycle = 0; go(b, IDLE); }
  } else if (b.state === DYING) {
    b.drop = Math.min(1, b.drop + 0.01);
    b.shake = Math.max(b.shake, b.t < 150 ? 10 : 2);
    if (b.t >= DEATH_LEN) return true;
  }
  return false;
}
