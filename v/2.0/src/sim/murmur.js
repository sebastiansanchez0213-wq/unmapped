// MURMUR (web only): a world with no light at all. You see only what a noise has just shown you, and only for as long
// as it rings. Things without eyes live here, and they come to whatever they hear. Find the Great Bell's three
// tongues and ring it. No drawing, no input; the state is plain data.

import { nearest } from './smallplanet.js';
import { nextRandom } from './rng.js';
import { shipPlace } from './primer.js';

export const MW = 7200, MH = 5400;
export const PAD = { x: 3600, y: 2300, down: 3500 }; // the ship lies between the two, whichever way its door faces
/** Within the ship's hum, where they will not come. */
export const quiet = (x, y) => Math.hypot(x - PAD.x, y - Math.max(PAD.y, Math.min(PAD.down, y))) < SAFE;
export const TONGUES = [[900, 900], [6300, 1100], [1300, 4600]].map(([x, y]) => ({ x, y }));
export const BELL = { x: 5700, y: 4400 };
export const CHIMES = [[2300, 1900], [4700, 1700], [2100, 3600], [4900, 3500], [3500, 900], [3700, 4500]].map(([x, y]) => ({ x, y }));
export const ECHOES = [[600, 1700], [6700, 1700], [2600, 600], [4300, 5000], [5200, 700]].map(([x, y]) => ({ x, y }));
const DENS = [[1300, 1500], [2800, 1300], [4500, 900], [5900, 1700], [1100, 3300], [2500, 4400], [4600, 4200], [5900, 3300], [6200, 4800]];

/** Each noise: how far it shows, how long it rings (ticks), how far off it is heard. */
export const NOISE = {
  step: { r: 120, life: 60, heard: 170 },
  run: { r: 250, life: 75, heard: 460 },
  clap: { r: 450, life: 180, heard: 900 },
  chime: { r: 620, life: 210, heard: 1200 },
  click: { r: 120, life: 50, heard: 0 }, // theirs
  hum: { r: 170, life: 80, heard: 0 }, // a tongue, a bell
  bell: { r: 9000, life: 700, heard: 0 },
};
export const CLAP_WAIT = 80, CHIME_DELAY = 150, SAFE = 480, CATCH = 34;
const HUNT = 3.4, DRIFT = 0.8, SEARCH = 170;

const ECHO_TEXT = [
  'A voice caught in the stone: "We put out the lamps ourselves. They only ever came to the noise."',
  '"Hold your breath at the crossing. My brother did not."',
  '"The bell had three tongues. We cut them out so that nobody could ring it by mistake."',
  '"If you ring it, ring it once, and mean it. They sleep for the one who means it."',
  '"I can still hear the others. I think I am the quiet one now."'];

const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const count = list => list.filter(Boolean).length;
const marks = [...TONGUES, BELL, ...CHIMES, ...ECHOES];

/** A standing rock near (x, y), or null: [x, y, radius]. */
export function rockAt(x, y) {
  const r = nearest(330, 911, 0.3, x, y);
  if (!r || (Math.abs(r[0] - PAD.x) < 1000 && r[1] > PAD.y - 420 && r[1] < PAD.down + 420) || marks.some(m => Math.hypot(r[0] - m.x, r[1] - m.y) < 200)) return null;
  return [r[0], r[1], 34 + r[2] * 34];
}

function solid(ws, x, y) {
  if (x < 40 || y < 40 || x > MW - 40 || y > MH - 40) return true;
  if (Math.abs(x - BELL.x) < 90 && y > BELL.y - 70 && y < BELL.y + 10) return true;
  const r = rockAt(x, y);
  return !!r && Math.hypot(x - r[0], (y - r[1]) * 1.4) < r[2];
}

/** Make a noise: it shows what is round it, and whatever can hear it comes. */
export function emit(ws, x, y, kind) {
  const n = NOISE[kind];
  ws.noise.push({ x: Math.round(x), y: Math.round(y), k: kind, t: 0 });
  if (ws.noise.length > 60) ws.noise.shift();
  if (!n.heard || ws.rung) return;
  for (const l of ws.listeners) {
    if (Math.hypot(l.x - x, l.y - y) > n.heard) continue;
    Object.assign(l, { s: 'hunt', tx: x, ty: y, t: 0 });
  }
}

const make = () => DENS.map(([x, y], i) => ({ x, y, hx: x, hy: y, tx: x, ty: y, s: 'drift', t: i * 37, face: 1 }));

function caught(state, player) {
  const place = shipPlace(state);
  Object.assign(player, { x: place.doorX, y: place.ground + (place.up ? -60 : 60), frozen: 40 });
  player.zapped = (player.zapped ?? 0) + 1;
  say(player, 'IT HEARD YOU. YOU RUN ALL THE WAY BACK.');
}

function move(ws, l, speed) {
  const dx = l.tx - l.x, dy = l.ty - l.y, d = Math.hypot(dx, dy);
  if (d <= speed) return true;
  let x = l.x + dx / d * speed, y = l.y + dy / d * speed;
  if (solid(ws, x, y)) { // feel its way round
    x = l.x - dy / d * speed;
    y = l.y + dx / d * speed;
  }
  if (quiet(x, y)) return true; // the ship's hum keeps them off
  l.face = x >= l.x ? 1 : -1;
  l.x = x;
  l.y = y;
  return false;
}

function listen(state, ws, out) {
  for (const l of ws.listeners) {
    l.t++;
    if (ws.rung) { l.s = 'sleep'; continue; }
    if (l.s === 'hunt') {
      if (l.t % 30 === 1) emit(ws, l.x, l.y, 'click');
      if (move(ws, l, HUNT) || l.t > 900) Object.assign(l, { s: 'search', t: 0 });
    } else if (l.s === 'search') {
      if (l.t % 45 === 1) emit(ws, l.x, l.y, 'click');
      if (l.t > SEARCH) Object.assign(l, { s: 'drift', t: 0, tx: l.hx, ty: l.hy });
    } else {
      if (l.t % 130 === 1) emit(ws, l.x, l.y, 'click');
      if (move(ws, l, DRIFT)) { // somewhere new, near its den
        l.tx = l.hx + (nextRandom(state) - 0.5) * 760;
        l.ty = l.hy + (nextRandom(state) - 0.5) * 560;
      }
    }
    for (const p of out) {
      if ((p.hover?.on || p.untouched) || p.frozen > 0 || Math.hypot(p.x - l.x, p.y - l.y) > CATCH || quiet(p.x, p.y)) continue;
      caught(state, p);
      Object.assign(l, { s: 'drift', t: 0, x: l.hx, y: l.hy, tx: l.hx, ty: l.hy });
    }
  }
}

function inReach(ws, player) {
  const list = [];
  const add = (thing, reach, what) => { const d = dist(player, thing); if (d <= reach) list.push({ ...what, d, x: thing.x, y: thing.y }); };
  TONGUES.forEach((t, i) => { if (!ws.tongue[i]) add(t, 90, { tongue: i }); });
  CHIMES.forEach((c, i) => { if (!ws.chime[i] && !ws.rung) add(c, 90, { chime: i }); });
  ECHOES.forEach((e, i) => { if (!ws.echo[i]) add(e, 90, { echo: i }); });
  if (!ws.rung) add({ x: BELL.x, y: BELL.y + 40 }, 150, { bell: true });
  return list.sort((a, b) => a.d - b.d);
}

export const murmur = {
  name: 'Murmur',
  mapW: MW,
  mapH: MH,
  pad: PAD,
  create: () => ({ noise: [], listeners: make(), tongue: TONGUES.map(() => false), chime: CHIMES.map(() => 0), echo: ECHOES.map(() => false), rung: false, ticks: 0, feet: {}, clap: {} }),
  solid,

  arrive(state, ws, player) {
    emit(ws, player.x, player.y, 'hum');
    tell(player, 'MURMUR: there is no light here. None at all. You see what a noise shows you, for as long as it rings.',
      'SPACE claps: you see far, and you are heard far. Walking whispers, running shouts. Stand still and you are nothing.',
      'Something here has no eyes. It goes to the last thing it heard, so be somewhere else when it arrives.',
      'The Great Bell is south and east. It has lost its three tongues. Each hums now and then: follow the mark at the edge of the dark.',
      'A chime (E) rings a little while after you strike it. Strike it and walk away.');
  },

  /** SPACE: a clap. */
  command(state, ws, player, c) {
    if (c.type !== 'clap') return false;
    if (player.area !== 'planet' || (ws.clap[player.id] ?? 0) > ws.ticks) return true;
    ws.clap[player.id] = ws.ticks + CLAP_WAIT;
    emit(ws, player.x, player.y, 'clap');
    return true;
  },

  walked(state, ws, player) {
    if (!player.moving || (player.hover?.on || player.untouched)) return;
    const running = player.keys?.shift && !player.winded;
    const feet = (ws.feet[player.id] ?? 0) + 1;
    ws.feet[player.id] = feet;
    if (feet % (running ? 16 : 26) === 0) emit(ws, player.x, player.y, running ? 'run' : 'step');
  },

  tick(state, ws, out) {
    ws.ticks++;
    for (const n of ws.noise) n.t++;
    ws.noise = ws.noise.filter(n => n.t < NOISE[n.k].life);
    ws.chime.forEach((at, i) => { // struck chimes going off
      if (!at || ws.ticks < at) return;
      ws.chime[i] = 0;
      emit(ws, CHIMES[i].x, CHIMES[i].y, 'chime');
    });
    TONGUES.forEach((t, i) => { if (!ws.tongue[i] && ws.ticks % 210 === i * 70) emit(ws, t.x, t.y, 'hum'); });
    listen(state, ws, out);
  },

  target(state, ws, player) {
    return inReach(ws, player)[0] ?? null;
  },

  use(state, ws, player) {
    const t = inReach(ws, player)[0];
    if (!t) return;
    if (t.tongue !== undefined) {
      ws.tongue[t.tongue] = true;
      emit(ws, t.x, t.y, 'step');
      say(player, `A BELL TONGUE (${count(ws.tongue)} OF 3)`);
    } else if (t.chime !== undefined) {
      ws.chime[t.chime] = ws.ticks + CHIME_DELAY;
      say(player, 'THE CHIME WILL RING. GO.');
    } else if (t.echo !== undefined) {
      ws.echo[t.echo] = true;
      emit(ws, t.x, t.y, 'hum');
      tell(player, ECHO_TEXT[t.echo]);
    } else if (count(ws.tongue) < 3) {
      emit(ws, BELL.x, BELL.y, 'clap');
      say(player, `A DEAD CLANK. IT NEEDS ITS TONGUES (${count(ws.tongue)}/3)`);
    } else {
      ws.rung = true;
      emit(ws, BELL.x, BELL.y, 'bell');
      player.zapped = (player.zapped ?? 0) + 1;
      say(player, 'THE GREAT BELL RINGS');
      tell(player, 'For the first time in a very long while, the whole world can be seen.', 'The listeners lie down where they are, and sleep.');
    }
  },

  objectives(ws) {
    const n = count(ws.tongue), e = count(ws.echo);
    return [
      [n >= 3 ? 'THE THREE TONGUES: FOUND' : `FIND THE BELL'S THREE TONGUES (${n}/3)`, n >= 3],
      [ws.rung ? 'THE GREAT BELL: RUNG' : 'RING THE GREAT BELL (SOUTH EAST)', ws.rung],
      [e >= 5 ? 'EVERY VOICE HEARD' : `HEAR THE VOICES IN THE STONES (${e}/5)`, e >= 5, true],
    ];
  },
  music: () => null, // silence: only what is made
};
