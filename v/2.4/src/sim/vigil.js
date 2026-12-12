// VIGIL (Vigil.java), the world that is an eye. Gather three levledge, feed a floater with them and ride it, and rest at
// one of the shrines out in the storm that rings the world. The lashes shelter you; after a while the storm sweeps in
// from the edges. No drawing, no input.

import { gain, spend } from './bag.js';
import { JavaRandom, nextRandom } from './rng.js';
import { ask } from './choice.js';
import { airlockRoom, farSideUp } from './deck.js';

export const MW = 48000, MH = 32000, EDGE = 1000, IRIS = [24000, 16000];
export const IRIS_R = 2600, FOREST_R = 8000;
export const IRIS_B = 0, FOREST = 1, LAKE = 2, CRYSTAL = 3;
export const BIOME_NAME = ['IRIS GARDENS', 'FOLDFIELDS', 'WEEPING BEDS', 'SUTURE GROUNDS'];
export const SHELTER = 175, LETHAL = 480;
const FOOD_NEEDED = 3, FOOD_REGROW = 1200, HOLD_TICKS = 150, PERIOD = 10800, HOLD = 300, RETREAT = 720, DELAY = 30000;
export const BLINK_EVERY = 3600, BLINK_FOR = 120;
const PAD = { x: 29400, y: 11600, down: 11600 };

const ECHOES = [
  'The eye was not always here. It fell from somewhere.',
  'The vespers were here before the lid.',
  'Three levledges bind a floater. One is a kindness.',
  'When the storm swept in, the sky went violet.',
  'The lashes hold what the storm cannot.',
  'The pupil opened once and showed us the void.',
  'We do not speak of the dark at the center.',
  'The shrine stones hum when you stand close.',
  'Windchimes were a way to hear the boundary.',
  'The Weeping Beds lift every tear back into the air.',
];

const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const tenth = v => Math.round(v * 10) / 10;

export function biomeAt(x, y) {
  if (x < EDGE || x > MW - EDGE || y < EDGE || y > MH - EDGE) return -1;
  const d = Math.hypot(x - IRIS[0], y - IRIS[1]), edge = Math.sin(x * 0.0008) * 330 + Math.sin(y * 0.00063) * 250;
  if (d < IRIS_R + edge * 0.32) return IRIS_B;
  const wet = Math.sin(x * 0.00049) + Math.cos(y * 0.00061) + 0.55 * Math.sin((x + y) * 0.0008);
  if (d < FOREST_R + edge) return wet < -1.65 && d > IRIS_R + 900 ? LAKE : FOREST;
  return wet < 0.15 ? LAKE : CRYSTAL;
}

/** The ground the ship covers (south of the rocket when `up`), kept clear. */
export const underShip = (up, x, y) => x > PAD.x - 4900 && x < PAD.x + 3700 && y > PAD.y - (up ? 200 : 2000) && y < PAD.y + (up ? 2000 : 200);

// ---- the things, the same every time ----

const fixed = (() => {
  const r = new JavaRandom(5150);
  const edge = (lo, hi) => {
    const side = r.nextInt(4), depth = lo + r.nextInt(hi - lo);
    if (side === 0) return [EDGE - depth, 300 + r.nextInt(MH - 600)];
    if (side === 1) return [MW - EDGE + depth, 300 + r.nextInt(MH - 600)];
    if (side === 2) return [300 + r.nextInt(MW - 600), EDGE - depth];
    return [300 + r.nextInt(MW - 600), MH - EDGE + depth];
  };
  const food = [], lashes = [], floaters = [], vespers = [], wells = [];
  const being = (list, x, y) => list.push([clamp(x, 30, MW - 30), clamp(y, 30, MH - 30), r.nextInt(628) / 100, 65 + r.nextInt(80)]);
  const [rx, ry] = [PAD.x, PAD.y];
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    food.push([rx + Math.cos(a) * 190, ry + 45 + Math.sin(a) * 170]);
  }
  lashes.push([rx + 110, ry + 95], [rx - 100, ry + 95], [rx - 210, ry - 20]);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * 2 / 4;
    being(i % 2 === 0 ? vespers : floaters, rx + Math.cos(a) * (240 + i * 35), ry + Math.sin(a) * 210);
  }
  for (let i = 0; i < 24; i++) {
    const x = 250 + r.nextInt(MW - 500), y = 250 + r.nextInt(MH - 500);
    lashes.push([x, y], [x + 190, y + 100]);
    food.push([x - 55, y + 95]);
    being(vespers, x, y + 140);
    being(floaters, x + 150, y + 140);
  }
  for (let i = 0; i < 40; i++) food.push([200 + r.nextInt(MW - 400), 200 + r.nextInt(MH - 400)]);
  const steps = Math.max(1, Math.ceil(Math.hypot(IRIS[0] - rx, IRIS[1] - ry) / 580));
  for (let i = 1; i <= steps; i++) lashes.push([rx + (IRIS[0] - rx) * i / steps, ry + (IRIS[1] - ry) * i / steps]); // a trail of lashes to the pupil
  for (let i = 0; i < 16; i++) {
    const a = r.nextInt(628) / 100, d = 450 + r.nextInt(1700);
    lashes.push([IRIS[0] + Math.cos(a) * d, IRIS[1] + Math.sin(a) * d]);
  }
  for (let i = 0; i < 18; i++) {
    const a = i * Math.PI * 2 / 18;
    being(floaters, IRIS[0] + Math.cos(a) * 900, IRIS[1] + Math.sin(a) * 650);
  }
  const crystals = Array.from({ length: 45 }, () => edge(100, 800)), shells = Array.from({ length: 18 }, () => edge(150, 800));
  const shrines = Array.from({ length: 4 }, () => edge(300, 500)), echoes = Array.from({ length: 10 }, () => edge(200, 700));
  const chimes = Array.from({ length: 14 }, () => edge(150, 700));
  for (let i = 0; i < 30; i++) being(vespers, ...edge(200, 700));
  for (let i = 0; i < 18; i++) being(floaters, ...edge(300, 700));
  for (let tries = 0; wells.length < 10 && tries < 4000; tries++) {
    const x = 500 + r.nextInt(MW - 1000), y = 500 + r.nextInt(MH - 1000);
    if (biomeAt(x, y) === LAKE) wells.push([x, y]);
  }
  return { food, lashes, floaters, vespers, wells, crystals, shells, shrines, echoes, chimes, shut: [MW * 0.4, MH * 0.6] };
})();

const made = [];
export function things(up) {
  return made[up ? 1 : 0] ??= {
    ...fixed,
    food: fixed.food.filter(p => !underShip(up, p[0], p[1])),
    lashes: fixed.lashes.filter(p => !underShip(up, p[0], p[1]) || Math.hypot(p[0] - PAD.x, p[1] - PAD.y) < 400),
  };
}

// ---- where the living things are ----

export const FLOATERS = fixed.floaters.length, VESPERS = fixed.vespers.length;

export function floaterAt(ws, i) {
  const f = fixed.floaters[i], s = ws.floaters[i];
  if (s?.rider) return [s.x, s.y];
  let [hx, hy, a, radius] = f;
  if (s?.x !== undefined) [hx, hy] = [s.x, s.y];
  if (Math.hypot(hx - IRIS[0], hy - IRIS[1]) < 1400) { [hx, hy] = IRIS; radius = 850; }
  const t = a + (ws.clock - (s?.from ?? 0)) * 0.007 * Math.min(1, 140 / radius);
  const join = s?.x !== undefined ? Math.min(1, (ws.clock - s.from) / 200) : 1; // (drifting out from where it was left)
  return [clamp(hx + Math.cos(t) * radius * join, 25, MW - 25), clamp(hy + Math.sin(t) * radius * 0.7 * join, 25, MH - 25)];
}
export function vesperAt(ws, players, i) {
  const [x, y, a] = fixed.vespers[i];
  const p = players && Object.values(players).find(o => o.vesper?.i === i && o.vesper.until > ws.clock);
  if (p) return [p.x + Math.cos(ws.clock * 0.025 + a) * 110, p.y + Math.sin(ws.clock * 0.025 + a) * 77];
  return [x + Math.sin(ws.clock * 0.004 + a) * 130 + Math.sin(ws.clock * 0.011 + a * 3) * 40, y + Math.cos(ws.clock * 0.0031 + a * 2) * 100];
}

// ---- the storm ----

/** How far the sweeping storm has come in, 0..1 (1: it has reached the pupil). */
export function sweep(clock) {
  if (clock < DELAY) return 0;
  const t = (clock - DELAY) % (PERIOD + HOLD + RETREAT + DELAY); // a calm as long as the first one follows each storm
  if (t < PERIOD) return t / PERIOD;
  if (t < PERIOD + HOLD) return 1;
  return Math.max(0, 1 - (t - PERIOD - HOLD) / RETREAT);
}
export function inStorm(clock, x, y) {
  if (x < EDGE || x > MW - EDGE || y < EDGE || y > MH - EDGE) return true;
  const p = sweep(clock);
  if (p <= 0) return false;
  return x <= IRIS[0] * p || x >= MW + (IRIS[0] - MW) * p || y <= IRIS[1] * p || y >= MH + (IRIS[1] - MH) * p;
}
export const sheltered = (ws, x, y) => things(ws.up).lashes.some(l => Math.abs(l[0] - x) <= SHELTER && Math.hypot(l[0] - x, l[1] - y) <= SHELTER);

// ---- the curlbacks (harmless: they roll up) and the hollowmaws (they hunt) ----

export const beastHomes = (() => {
  const r = new JavaRandom(7777), out = [];
  const place = (kind, count, margin, clear) => {
    let placed = 0;
    for (let tries = 0; tries < count * 80 && placed < count; tries++) {
      const x = margin + r.nextInt(MW - margin * 2), y = margin + r.nextInt(MH - margin * 2);
      if (biomeAt(x, y) < 0 || Math.hypot(x - PAD.x, y - PAD.y) < clear) continue;
      out.push({ kind, x, y, h: r.nextInt(628) / 100 });
      placed++;
    }
  };
  place('curlback', 70, 1200, 300);
  place('hollowmaw', 16, 1600, 900);
  return out;
})();

function wildlife(state, ws, out) {
  const live = (ws.beasts ??= {}), random = n => Math.floor(nextRandom(state) * n);
  const near = (x, y) => out.reduce((a, p) => { const d = Math.hypot(p.x - x, p.y - y); return !a || d < a.d ? { p, d } : a; }, null);
  beastHomes.forEach((home, i) => {
    let b = live[i];
    const at = near(b?.x ?? home.x, b?.y ?? home.y);
    if (!at || at.d > 1100) return; // (asleep)
    b ??= live[i] = { x: home.x, y: home.y, h: home.h, wait: 0, curl: 0, curled: 0, bite: 0, growl: 0, left: 0, age: 0 };
    const { p, d } = at, toward = Math.round(Math.atan2(p.y - b.y, p.x - b.x) * 1000) / 1000;
    const back = () => { b.h = Math.round(Math.atan2(home.y - b.y, home.x - b.x) * 1000) / 1000; };
    const walk = (speed, turn) => {
      const nx = clamp(b.x + Math.cos(b.h) * speed, 400, MW - 400), ny = clamp(b.y + Math.sin(b.h) * speed, 400, MH - 400);
      if (biomeAt(nx, ny) >= 0) { b.x = tenth(nx); b.y = tenth(ny); } else b.h += turn;
      if (Math.abs(Math.cos(b.h)) > 0.15) b.left = Math.cos(b.h) < 0 ? 1 : 0;
    };
    b.age++;
    if (home.kind === 'curlback') {
      if (d < 120 && !b.curled) { b.curled = 1; b.curl = 160; }
      if (b.curled) {
        if (d > 170 && --b.curl <= 0) b.curled = 0;
        return;
      }
      if (--b.wait <= 0) {
        b.wait = 80 + random(200);
        if (Math.hypot(home.x - b.x, home.y - b.y) > 420) back();
        else b.h += (random(200) - 100) / 55;
        b.still = random(4) === 0 ? 1 : 0; // (sometimes it just stands and chews)
      }
      if (!b.still) walk(0.35, 2.2);
      return;
    }
    if (b.bite > 0) b.bite--;
    if (b.growl > 0) b.growl--;
    const shielded = !!(p.vesper && p.vesper.until > ws.clock);
    const stalking = d < 190 && !shielded && !riding(p) && biomeAt(p.x, p.y) >= 0;
    let speed = 0.5;
    if (stalking) { b.h = toward; speed = 1.55; }
    else if (shielded && d < 230) { // it backs away from the vesper's glow
      if (!b.warned) { b.warned = 1; say(p, 'THE HOLLOWMAW BACKS AWAY FROM THE VESPER\'S GLOW'); }
      b.h = toward;
      speed = -0.7;
    } else {
      if (d > 260) b.warned = 0;
      if (--b.wait <= 0) {
        b.wait = 90 + random(160);
        if (Math.hypot(home.x - b.x, home.y - b.y) > 520) back();
        else b.h += (random(200) - 100) / 60;
      }
    }
    walk(speed, 1.9);
    b.mad = stalking && d < 90 ? 1 : 0;
    if (stalking && d < 56 && b.bite === 0) { // it rakes you
      b.bite = 150;
      b.growl = 40;
      const k = d > 1 ? 80 / d : 0;
      p.x = clamp(p.x + (p.x - b.x) * k, 20, MW - 20);
      p.y = clamp(p.y + (p.y - b.y) * k, 20, MH - 20);
      p.exposure = Math.min(LETHAL - 1, (p.exposure ?? 0) + LETHAL / 5);
      say(p, 'THE HOLLOWMAW RAKES YOU. RUN.');
    }
  });
}

// ---- state ----

function create(state) {
  return {
    up: farSideUp(airlockRoom(state.aboard.layout)), clock: 0, storm: 0, bag: 0, gathered: 0, got: false, rode: false, rested: false,
    food: {}, floaters: {}, shrineWait: {}, wellWait: {}, shutStage: 0, lid: null,
  };
}

function die(state, ws, player) {
  if ((player.hover?.on || player.untouched)) { player.exposure = 0; return; }
  Object.assign(player, { x: ws.home.x, y: ws.home.y, exposure: 0, calm: 120, frozen: 90, grip: undefined, vesper: null, hold: 0, biome: -2 });
  dismount(ws, player);
  player.zapped = (player.zapped ?? 0) + 1;
  ws.storm = 0;
  say(player, 'THE STORM TOOK YOU. YOU WAKE BESIDE THE ROCKET');
}

function dismount(ws, player) {
  if (player.ride === undefined || player.ride === null) return;
  const s = ws.floaters[player.ride];
  Object.assign(s, { rider: 0, from: ws.clock });
  player.ride = null;
}

const riding = player => player.ride !== undefined && player.ride !== null;

function inReach(state, ws, player) {
  const T = things(ws.up), list = [], px = player.x, py = player.y;
  if (riding(player) || player.grip !== undefined) return [{ off: true, d: 0, x: px, y: py - 70 }];
  const add = (x, y, reach, what, up) => {
    if (Math.abs(x - px) > reach + 60) return;
    const d = Math.hypot(px - x, py - y);
    if (d < reach) list.push({ ...what, d, x, y: y - up });
  };
  T.food.forEach(([x, y], i) => { if (!(ws.food[i] > ws.clock)) add(x, y, 90, { food: i }, 50); });
  T.lashes.forEach(([x, y], i) => add(x, y, 60, { lash: i }, 60));
  fixed.floaters.forEach((_, i) => { if (!ws.floaters[i]?.rider) add(...floaterAt(ws, i), 80, { floater: i }, 60); });
  fixed.vespers.forEach((_, i) => add(...vesperAt(ws, state.players, i), 80, { vesper: i }, 60));
  T.shrines.forEach(([x, y], i) => add(x, y, 110, { shrine: i }, 90));
  T.echoes.forEach(([x, y], i) => add(x, y, 80, { echo: i }, 70));
  T.wells.forEach(([x, y], i) => add(x, y, 80, { well: i }, 50));
  if (ws.lid === null) add(T.shut[0], T.shut[1], 220, { shut: true }, 150);
  return list.sort((a, b) => a.d - b.d);
}

function use(state, ws, player) {
  const t = inReach(state, ws, player)[0];
  if (!t) return;
  if (t.off) {
    if (riding(player)) {
      if (underShip(ws.up, player.x, player.y)) return say(player, 'NOT HERE: THE SHIP IS IN THE WAY');
      dismount(ws, player);
      say(player, 'YOU SLIP DOWN FROM THE FLOATER');
    } else player.grip = undefined;
  } else if (t.lash !== undefined) {
    player.grip = t.lash;
    say(player, 'YOU HOLD ON TO THE LASH. E TO LET GO');
  } else if (t.floater !== undefined) {
    const s = (ws.floaters[t.floater] ??= { fed: 0 });
    if (s.fed >= FOOD_NEEDED) {
      const [x, y] = floaterAt(ws, t.floater);
      Object.assign(s, { rider: player.id, x: tenth(x), y: tenth(y), vx: 0, vy: 0, rogue: 0, wait: 120, angle: 0 });
      player.ride = t.floater;
      ws.rode = true;
      say(player, 'YOU CLIMB ONTO THE FLOATER. STEER IT WITH THE ARROWS. E TO GET OFF');
    } else if (ws.bag > 0) {
      ws.bag--;
      spend(state, 'vigil_levledge');
      if (++s.fed >= FOOD_NEEDED) say(player, `FED ${s.fed}/${FOOD_NEEDED}. THE FLOATER ACCEPTS YOU! PRESS E AGAIN TO RIDE`);
      else say(player, `FED ${s.fed}/${FOOD_NEEDED} LEVLEDGES`);
    } else say(player, `THE FLOATER WANTS ${FOOD_NEEDED} LEVLEDGES. YOU HAVE NONE`);
  } else if (t.vesper !== undefined) {
    player.vesper = { i: t.vesper, until: ws.clock + 600 };
    say(player, 'THE VESPER BRUSHES AGAINST YOU. STAY CLOSE WHILE ITS GLOW LASTS');
  } else if (t.shrine !== undefined) {
    if (ws.shrineWait[t.shrine] > ws.clock) return say(player, 'SHRINE RECOVERING');
    ws.shrineWait[t.shrine] = ws.clock + 900;
    Object.assign(player, { calm: 900, exposure: 0 });
    ws.rested = true;
    say(player, 'STORM CALM 15 SECONDS');
  } else if (t.well !== undefined) {
    if (ws.wellWait[t.well] > ws.clock) return say(player, 'WELL RECOVERING');
    ws.wellWait[t.well] = ws.clock + 1200;
    Object.assign(player, { calm: 240, exposure: 0 });
    say(player, 'EXPOSURE CLEARED / CALM 4 SECONDS');
  } else if (t.echo !== undefined) {
    tell(player, ECHOES[t.echo % ECHOES.length]);
  } else if (t.shut) {
    const lines = [
      'The eye is half-shut. We can speak now.',
      'You have been seen. Some of you may not return.',
      'Will you hold the lid open when it blinks? We will lose more of ourselves if you don\'t.',
    ];
    tell(player, lines[Math.min(2, ws.shutStage)]);
    if (++ws.shutStage >= 3) ask(player, 'vigil_lid', 'Hold the lid open when the eye blinks?', 'ACCEPT', 'REFUSE');
  }
}

export const vigil = {
  name: 'Vigil',
  mapW: MW,
  mapH: MH,
  pad: PAD,
  create,
  solid: (ws, x, y) => x < 20 || y < 20 || x > MW - 20 || y > MH - 20,

  arrive(state, ws, player) {
    ws.storm = 0;
    Object.assign(player, { exposure: 0, calm: 0, grip: undefined, ride: null, vesper: null, hold: 0, biome: -2 });
    tell(player, 'VIGIL: the ground under you is looking up. A storm rings the whole world, and sometimes it comes in. The great lashes shelter anyone close to them.',
      'Gather LEVLEDGE (hold E on a shell-pod). Floaters will carry anyone who feeds them three.');
  },

  walked(state, ws, player) {
    const T = things(ws.up);
    if (riding(player)) { // flying: it mostly goes where you steer, and now and then has its own idea
      const s = ws.floaters[player.ride], tame = 1;
      const ix = player.keys?.x ?? 0, iy = player.keys?.y ?? 0, len = Math.hypot(ix, iy), age = ws.clock;
      const wander = player.ride + Math.sin(age * 0.011) * 1.1 + Math.sin(age * 0.027) * 0.45;
      let tx = Math.cos(wander) * 0.55, ty = Math.sin(wander) * 0.4;
      if (s.rogue > 0) s.rogue--;
      else if (--s.wait <= 0) {
        s.angle = tenth((len > 0 ? Math.atan2(iy, ix) : wander) + Math.PI + (nextRandom(state) * 121 - 60) * Math.PI / 180);
        s.rogue = 25;
        s.wait = 480 + Math.floor(nextRandom(state) * 120);
      }
      if (len > 0) {
        const hx = ix / len, hy = iy / len, side = Math.sin(age * 0.035) * (0.65 - tame * 0.25), speed = 3.2 * (player.keys.shift ? 1.6 : 1);
        tx += hx * speed - hy * side;
        ty += hy * speed + hx * side;
      }
      if (s.rogue > 0) {
        tx = tx * 0.3 + Math.cos(s.angle) * 3.2 * 0.7;
        ty = ty * 0.3 + Math.sin(s.angle) * 3.2 * 0.7;
      }
      s.vx += (tx - s.vx) * 0.07;
      s.vy += (ty - s.vy) * 0.07;
      s.x = clamp(s.x + s.vx, 25, MW - 25);
      s.y = clamp(s.y + s.vy, 25, MH - 25);
      s.vx = Math.round(s.vx * 1000) / 1000;
      s.vy = Math.round(s.vy * 1000) / 1000;
      player.x = s.x;
      player.y = s.y - 16;
    } else if (player.grip !== undefined) {
      const l = T.lashes[player.grip];
      Object.assign(player, { x: l[0], y: l[1] + 10 });
    }
    // gathering: hold E on a shell-pod
    const pod = !riding(player) && player.keys?.e ? inReach(state, ws, player).find(t => t.food !== undefined) : null;
    if (pod) {
      player.hold = (player.hold ?? 0) + 1 / HOLD_TICKS;
      if (player.hold >= 1) {
        player.hold = 0;
        ws.food[pod.food] = ws.clock + FOOD_REGROW;
        ws.bag++;
        gain(state, player, 'vigil_levledge');
        if (++ws.gathered >= 3) ws.got = true;
        say(player, `+1 LEVLEDGE (CARRYING ${ws.bag})`);
      }
    } else player.hold = 0;
    // the storm
    if (player.calm > 0) player.calm--;
    const { x, y } = player;
    const guarded = player.vesper && player.vesper.until > ws.clock;
    if (player.calm > 0 || riding(player) || player.grip !== undefined || guarded || !inStorm(ws.storm ?? 0, x, y) || sheltered(ws, x, y)) {
      player.exposure = Math.max(0, (player.exposure ?? 0) - 2);
    } else {
      player.exposure = (player.exposure ?? 0) + 1;
      if (player.exposure >= LETHAL) return die(state, ws, player);
      if (player.exposure === 1) say(player, 'THE STORM! GET TO A LASH');
      const dx = IRIS[0] - x, dy = IRIS[1] - y, d = Math.hypot(dx, dy);
      if (d > 1) {
        const step = Math.max(0, 1.35 * (0.85 + 0.3 * Math.sin(ws.clock * 0.045)));
        player.x = clamp(x + dx / d * step, 20, MW - 20);
        player.y = clamp(y + dy / d * step, 20, MH - 20);
      }
    }
    const biome = biomeAt(player.x, player.y);
    if (biome !== player.biome) {
      if (player.biome !== -2 && biome >= 0) say(player, BIOME_NAME[biome]);
      player.biome = biome;
    }
  },

  command(state, ws, player, c) {
    if (c.type !== 'choose' || player.choice?.id !== 'vigil_lid') return false;
    player.choice = null;
    ws.lid = c.k === 0 ? 'accept' : 'refuse';
    say(player, ws.lid === 'accept' ? 'THE LID WILL REMEMBER THAT YOU HELD IT' : 'THE EYE CLOSES A LITTLE MORE');
    return true;
  },

  tick(state, ws, out) {
    if (out.length) {
      ws.clock++;
      ws.storm = (ws.storm ?? 0) + 1;
      wildlife(state, ws, out);
    }
    // someone who goes aboard gets off their floater
    for (const [i, s] of Object.entries(ws.floaters)) if (s.rider && !out.some(p => p.id === s.rider && p.ride === Number(i))) Object.assign(s, { rider: 0, from: ws.clock });
  },

  target(state, ws, player) {
    return inReach(state, ws, player)[0] ?? null;
  },

  use,

  objectives(ws) {
    return [
      [ws.got ? 'LEVLEDGE: GATHERED' : `GATHER 3 LEVLEDGE (${Math.min(3, ws.gathered)}/3)`, ws.got],
      [ws.rode ? 'FLOATER: RIDDEN' : 'TAME AND RIDE A FLOATER', ws.rode],
      [ws.rested ? 'STORM SHRINE: VISITED' : 'REST AT A STORM SHRINE (OUT IN THE STORM)', ws.rested],
    ];
  },

  music(ws, player) {
    if (!player) return 'vigil';
    if ([[0, 0], [420, 0], [-420, 0], [0, 420], [0, -420]].some(([i, j]) => inStorm(ws.storm ?? 0, player.x + i, player.y + j))) return 'vigil_storm';
    return ['vigil_iris', 'vigil', 'vigil_lake', 'vigil_crystal'][biomeAt(player.x, player.y)] ?? 'vigil';
  },
};
