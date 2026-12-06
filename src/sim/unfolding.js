// THE UNFOLDING (web only): Tesseron's four-dimensional boss, a hypercube that will not hold still. It comes to the
// Shrine of Folding once the Warden is gone. Everything it does is somewhere in x, y AND W:
//   PLANES  a whole band of W fills with edges: be out of the band when it closes.
//   SPOKES  beams turn about the shrine, each in its own slice. Slide through them or walk round.
//   CUBES   cubes drop out of W where you stand: step off the square, or slide away.
// Then its core comes loose somewhere in the arena, at some W. Walk to it, match its W and press E. Four cores end it.
// Plain JSON in ws.unfold. No drawing, no input.

import { nextRandom } from './rng.js';

export const ARENA = 560, HITS = 4, RISE = 150, OPEN = 520, DEATH = 220;
export const PLANE_WARN = 100, PLANE_LIVE = 14, BAND = 13;
export const SPOKE_WARN = 80, SPOKE_TIME = 430, SPOKE_HALF = 22, SPOKE_W = 12;
export const CUBE_WARN = 70, CUBE_HALF = 52, CUBE_W = 11;
const HEARTS = 5;

const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const tenth = v => Math.round(v * 10) / 10;

export function summon(ws, shrine, out) {
  ws.unfold = { state: 'rise', t: 0, x: shrine[0], y: shrine[1], hits: 0, queue: [], planes: [], spokes: [], turn: 0, cubes: [], core: null };
  for (const p of out) {
    Object.assign(p, { cubeHp: HEARTS, hurtT: 0 });
    tell(p, 'The shrine opens in a direction you cannot point to. What comes out is a cube inside a cube inside a cube, turning through itself: THE UNFOLDING.',
      'Watch the W-scale. When its core comes loose, walk to it, match its W and press E.');
  }
}

export const coreInReach = (ws, player) => {
  const c = ws.unfold?.state === 'open' && ws.unfold.core;
  return !!c && Math.hypot(player.x - c[0], player.y - c[1]) < 90 && Math.abs((player.w ?? 50) - c[2]) < 7;
};

const go = (b, state) => { Object.assign(b, { state, t: 0, planes: [], spokes: [], cubes: [], core: null }); };

const ROUNDS = [['planes', 'cubes'], ['spokes', 'planes', 'cubes'], ['cubes', 'spokes', 'planes'], ['planes', 'spokes', 'cubes', 'planes']];
function next(b) {
  go(b, b.queue.shift() ?? 'open');
}

export function strike(ws, player) {
  const b = ws.unfold;
  b.hits++;
  player.zapped = (player.zapped ?? 0) + 1;
  say(player, b.hits >= HITS ? 'THE LAST CORE!' : `A CORE BREAKS (${b.hits}/${HITS}). IT FOLDS ITSELF A NEW ONE`);
  go(b, b.hits >= HITS ? 'death' : 'turn');
}

function hurt(ws, player, shrine) {
  if (player.hurtT > 0 || (player.hover?.on || player.untouched)) return;
  player.cubeHp = (player.cubeHp ?? HEARTS) - 1;
  player.hurtT = 70;
  player.zapped = (player.zapped ?? 0) + 1;
  if (player.cubeHp > 0) return;
  Object.assign(player, { x: shrine[0], y: shrine[1] + ARENA + 220, cubeHp: HEARTS });
  say(player, 'IT TURNS YOU OUT OF ITS SPACE. E AT THE SHRINE TO TRY AGAIN');
}

/** The angle of spoke k right now. */
export const spokeAngle = (b, k) => b.spokes[k][0] + b.turn;

export function tickUnfold(state, ws, out, shrine) {
  const b = ws.unfold;
  if (!b) return;
  const [sx, sy] = shrine;
  const inside = out.filter(p => Math.hypot(p.x - sx, p.y - sy) <= ARENA + 120);
  if (!inside.length && b.state !== 'death') {
    ws.unfold = null;
    for (const p of out) say(p, 'THE UNFOLDING FOLDS AWAY (E AT THE SHRINE TO TRY AGAIN)');
    return;
  }
  const random = () => nextRandom(state);
  const target = inside.length ? inside[Math.floor(random() * inside.length)] : null;
  b.t++;

  if (b.state === 'rise') {
    if (b.t >= RISE) { b.queue = [...ROUNDS[0]]; next(b); }
  } else if (b.state === 'planes') {
    const every = PLANE_WARN + 26 - b.hits * 6, count = 3 + Math.min(2, b.hits);
    if ((b.t - 1) % every === 0 && (b.t - 1) / every < count && target) {
      // one band on your W; later, a second beside it, so you must pick the open side
      const w = tenth(target.w ?? 50);
      b.planes.push([w, 0]);
      if (b.hits >= 2) b.planes.push([tenth(w > 50 ? w - 40 : w + 40), 0]);
    }
    for (const p of b.planes) p[1]++;
    for (const [w, age] of b.planes) {
      if (age >= PLANE_WARN && age < PLANE_WARN + PLANE_LIVE) {
        for (const p of inside) if (Math.abs((p.w ?? 50) - w) < BAND) hurt(ws, p, shrine);
      }
    }
    b.planes = b.planes.filter(p => p[1] < PLANE_WARN + PLANE_LIVE);
    if (b.t > every * count && !b.planes.length) next(b);
  } else if (b.state === 'spokes') {
    if (b.t === 1) {
      const n = 3 + Math.min(2, b.hits), from = random() * Math.PI * 2;
      b.spokes = Array.from({ length: n }, (_, k) => [tenth((from + k * Math.PI * 2 / n) * 100) / 100, tenth(12 + (k * 37 + Math.floor(random() * 20)) % 76)]);
      b.way = random() < 0.5 ? -1 : 1;
      b.turn = 0;
    }
    if (b.t > SPOKE_WARN) {
      b.turn = Math.round((b.turn + b.way * (0.006 + b.hits * 0.0012)) * 10000) / 10000;
      b.spokes.forEach(([, w], k) => {
        const a = spokeAngle(b, k), ux = Math.cos(a), uy = Math.sin(a);
        for (const p of inside) {
          const along = (p.x - sx) * ux + (p.y - sy) * uy, off = Math.abs((p.x - sx) * -uy + (p.y - sy) * ux);
          if (along > 70 && along < ARENA && off < SPOKE_HALF && Math.abs((p.w ?? 50) - w) < SPOKE_W) hurt(ws, p, shrine);
        }
      });
    }
    if (b.t >= SPOKE_TIME) next(b);
  } else if (b.state === 'cubes') {
    const every = 34 - b.hits * 4, count = 6 + b.hits * 2;
    if ((b.t - 1) % every === 0 && (b.t - 1) / every < count && target) {
      const stray = ((b.t - 1) / every) % 3 === 2;
      b.cubes.push([Math.round(target.x + (stray ? (random() - 0.5) * 260 : 0)), Math.round(target.y + (stray ? (random() - 0.5) * 260 : 0)),
        tenth(clamp((target.w ?? 50) + (stray ? (random() - 0.5) * 36 : 0), 0, 100)), 0]);
    }
    for (const c of b.cubes) c[3]++;
    for (const [x, y, w, age] of b.cubes) {
      if (age >= CUBE_WARN && age < CUBE_WARN + 8) {
        for (const p of inside) if (Math.abs(p.x - x) < CUBE_HALF && Math.abs(p.y - y) < CUBE_HALF && Math.abs((p.w ?? 50) - w) < CUBE_W) hurt(ws, p, shrine);
      }
    }
    b.cubes = b.cubes.filter(c => c[3] < CUBE_WARN + 30);
    if (b.t > every * count && !b.cubes.length) next(b);
  } else if (b.state === 'open') {
    if (b.t === 1) {
      const a = random() * Math.PI * 2, r = 170 + random() * 220;
      b.core = [Math.round(sx + Math.cos(a) * r), Math.round(sy + Math.sin(a) * r), Math.round(10 + random() * 80)];
      for (const p of inside) say(p, `ITS CORE IS LOOSE AT W ${b.core[2]}. GET THERE AND PRESS E`);
    }
    if (b.t >= OPEN) { b.queue = [...ROUNDS[b.hits]]; next(b); }
  } else if (b.state === 'turn') {
    if (b.t >= 110) { b.queue = [...ROUNDS[b.hits]]; next(b); }
  } else if (b.state === 'death' && b.t >= DEATH) {
    ws.unfold = null;
    ws.unfoldBeaten = true;
    for (const p of inside) tell(p, 'The Unfolding opens all the way out, eight cubes in a cross, hangs there, and is gone in a direction you will never see.', 'THE UNFOLDING IS BEATEN.');
  }
}
