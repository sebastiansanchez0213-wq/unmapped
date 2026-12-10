// Stormloom: no ground at all. Island chains hang in the clouds of a gas giant; bridges join the islands of a chain,
// and only a Cloudwing can carry you from one chain to the next. Nothing here builds or speaks: it is all wildlife.

export const MW = 7300, MH = 6200;
export const PAD = { x: 3800, y: 2900, down: 3900 };

export const CHAINS = ['THE LANDING ISLES', 'THE ORCHARD ISLES', 'THE THUNDER ISLES', 'THE NEST ISLES'];
// [x, y, half width, half height, chain]
export const ISLES = [
  [3800, 3400, 1100, 1150, 0], [5500, 3700, 430, 330, 0], [6300, 3050, 380, 300, 0],
  [5500, 1100, 520, 360, 1], [6600, 800, 380, 280, 1], [4500, 650, 340, 260, 1],
  [1200, 2300, 460, 360, 2], [900, 3500, 400, 320, 2], [1500, 4600, 380, 300, 2], [1500, 1100, 330, 260, 2],
  [3600, 5600, 520, 360, 3], [5000, 5500, 430, 300, 3], [6300, 5300, 400, 300, 3],
];
export const BRIDGES = [[0, 1], [1, 2], [3, 4], [3, 5], [9, 6], [6, 7], [7, 8], [10, 11], [11, 12]];

/** How far island `i` reaches at angle `a`, as a share of its oval: the coast is not a smooth line. */
export const coast = (i, a) => 1 + 0.05 * Math.sin(a * 5 + i * 1.7) + 0.035 * Math.sin(a * 9 + i * 4.1);

export function isleAt(x, y, margin = 0) {
  for (let i = 0; i < ISLES.length; i++) {
    const [ix, iy, rx, ry] = ISLES[i], dx = (x - ix) / rx, dy = (y - iy) / ry, d = Math.hypot(dx, dy);
    if (d < 1.15 && d < coast(i, Math.atan2(dy, dx)) - margin / Math.min(rx, ry)) return i;
  }
  return -1;
}

export function onBridge(x, y) {
  return BRIDGES.some(([a, b]) => {
    const [ax, ay] = ISLES[a], [bx, by] = ISLES[b], vx = bx - ax, vy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy)));
    return Math.hypot(x - ax - vx * t, y - ay - vy * t) < 46;
  });
}

export const walkable = (x, y) => isleAt(x, y, 18) >= 0 || onBridge(x, y);

export const BERRIES = [[3050, 2700], [4400, 4120], [3100, 4150], [5600, 3620], [6150, 2950]];
export const ROOST = { x: 6420, y: 3120 };

/** The creatures that took to the air. [name, home x, home y, how far it ranges, speed, what you notice] */
export const FLIERS = [
  ['PUFFMOTH', 3050, 3100, 190, 0.006, 'It is mostly air and fur. When it is frightened it simply lets go of the ground and goes up.'],
  ['NEEDLEBILL', 5500, 3700, 210, 0.016, 'It never lands. It sleeps on the wing and drinks rain on the way past.'],
  ['SKYRAY', 5500, 1100, 300, 0.004, 'A living sail as wide as a house. It steers by tipping one edge into the wind.'],
  ['LANTERN JELLY', 1200, 2300, 230, 0.003, 'A bag of warm gas that glows when lightning is near. It hunts with the threads underneath.'],
  ['SAIL SERPENT', 3900, 5600, 420, 0.005, 'Long, thin and finned all down its sides. It swims through the cloud as if it were water.'],
];

export function flierAt(k, tick) {
  const [, x, y, r, speed] = FLIERS[k], t = tick * speed + k * 2.1;
  return { x: x + Math.cos(t) * r, y: y + Math.sin(t * 1.7) * r * 0.45, flip: Math.sin(t) > 0 };
}

const dist = (a, x, y) => Math.hypot(a.x - x, a.y - y);
const say = (p, text) => { p.notice = text; p.noticeId++; };
const tell = (p, ...lines) => { p.talk = { n: (p.talk?.n ?? 0) + 1, lines }; };
const picked = ws => ws.berry.filter(Boolean).length;
const watched = ws => ws.seen.filter(Boolean).length;

/** What E would do just now, nearest need first. */
function inReach(state, ws, player) {
  for (let k = 0; k < FLIERS.length; k++) {
    const f = flierAt(k, state.tick);
    if (!ws.seen[k] && dist(player, f.x, f.y) < 170) return { kind: 'watch', k, x: f.x, y: f.y };
  }
  if (player.sky) return { kind: 'land', x: player.x, y: player.y };
  for (let i = 0; i < BERRIES.length; i++) {
    if (!ws.berry[i] && dist(player, ...BERRIES[i]) < 90) return { kind: 'berry', i, x: BERRIES[i][0], y: BERRIES[i][1] };
  }
  if (!ws.tamed && dist(player, ROOST.x, ROOST.y) < 130) return { kind: 'tame', x: ROOST.x, y: ROOST.y };
  if (ws.tamed && dist(player, ws.bird.x, ws.bird.y) < 150) return { kind: 'mount', x: ws.bird.x, y: ws.bird.y };
  return null;
}

/** Auto play does not fly: it is simply given what the notepad asks for. */
export function stormAuto(ws) {
  ws.berry = ws.berry.map(() => true);
  ws.tamed = true;
  ws.reached = ws.reached.map(() => true);
  ws.seen = ws.seen.map(() => true);
}

export const stormloom = {
  name: 'Stormloom',
  mapW: MW,
  mapH: MH,
  pad: PAD,
  create: () => ({ berry: BERRIES.map(() => false), tamed: false, bird: { x: ROOST.x, y: ROOST.y, flip: false }, reached: [true, false, false, false], seen: FLIERS.map(() => false) }),

  solid(ws, x, y, player) {
    if (x < 40 || y < 40 || x > MW - 40 || y > MH - 40) return true;
    return player?.sky ? false : !walkable(x, y);
  },
  free: (ws, player) => !!player.sky,
  heavy: (ws, player) => (player.sky ? 0.02 : 0), // it carries on gliding when you let go

  // a bird is not a pair of legs: you only ask it which way. It banks round in a wide curve, takes a while to get
  // going and longer to stop, surges with each wing beat and gets pushed about by the wind.
  slide(ws, player, x, y) {
    if (!player.sky) return null;
    const w = player.wing ??= { a: player.face === 'left' ? Math.PI : 0, v: 0, t: 0 }, k = player.keys;
    w.t++;
    if (k && (k.x || k.y)) {
      const off = Math.atan2(k.y, k.x) - w.a, turn = Math.atan2(Math.sin(off), Math.cos(off));
      w.a += Math.max(-0.03, Math.min(0.03, turn));
      w.v += ((Math.abs(turn) > 1.6 ? 5 : 10) - w.v) * 0.02; // it loses speed hauling right round
    } else w.v *= 0.985;
    player.face = Math.cos(w.a) < 0 ? 'left' : 'right';
    const beat = 1 + Math.sin(w.t * 0.18) * 0.22;
    return [player.x + Math.cos(w.a) * w.v * beat + Math.sin(w.t * 0.021) * 1.1,
      player.y + Math.sin(w.a) * w.v * beat + Math.cos(w.t * 0.016) * 0.9];
  },

  arrive(state, ws, player) {
    delete player.sky;
    delete player.lift;
    delete player.wing;
    tell(player, 'STORMLOOM: there is no ground here. Islands hang in the clouds, and everything that lives on them learned to fly.',
      'Bridges join the islands of a chain. To cross to another chain you will need wings that are not yours.',
      'A big blue Cloudwing roosts on the far eastern island. It is very fond of skyberries. Pick three and take them to it.');
  },
  walked() {},

  tick(state, ws, out) {
    for (const p of Object.values(state.players)) if (p.sky && p.area !== 'planet') { delete p.sky; delete p.lift; delete p.wing; }
    for (const p of out) {
      if (p.sky) p.lift = 34 + Math.round(Math.sin(state.tick * 0.09) * 5);
      const i = isleAt(p.x, p.y);
      if (i < 0) continue;
      const c = ISLES[i][4];
      if (!ws.reached[c]) { ws.reached[c] = true; say(p, `YOU REACHED ${CHAINS[c]}`); }
    }
    // your Cloudwing comes after whoever is on foot, in big flapping hops
    const lead = out.find(p => !p.sky);
    if (!ws.tamed || !lead) return;
    const b = ws.bird, tx = lead.x - 90, ty = lead.y - 6, d = Math.hypot(tx - b.x, ty - b.y);
    const phase = state.tick % 55;
    if (phase === 0) b.going = d > 90; // it looks up, and only bothers if you have got away from it
    b.up = b.going && phase < 30 ? Math.round(Math.sin(phase / 30 * Math.PI) * 30) : 0;
    if (!b.going || phase >= 30 || d < 16) return;
    const step = Math.min(d, Math.max(6, d * 0.07));
    b.flip = tx < b.x;
    b.x += (tx - b.x) / d * step;
    b.y += (ty - b.y) / d * step;
  },

  target: (state, ws, player) => inReach(state, ws, player),

  use(state, ws, player) {
    const t = inReach(state, ws, player);
    if (!t) return;
    if (t.kind === 'watch') {
      ws.seen[t.k] = true;
      say(player, `${FLIERS[t.k][0]}  (${watched(ws)} OF ${FLIERS.length})`);
      tell(player, `${FLIERS[t.k][0]}.`, FLIERS[t.k][5]);
    } else if (t.kind === 'berry') {
      ws.berry[t.i] = true;
      say(player, `SKYBERRIES (${Math.min(3, picked(ws))} OF 3)`);
    } else if (t.kind === 'tame') {
      if (picked(ws) < 3) return say(player, `IT SNIFFS YOUR HANDS. BRING ${3 - picked(ws)} MORE SKYBERRIES.`);
      ws.tamed = true;
      say(player, 'THE CLOUDWING IS YOUR FRIEND');
      tell(player, 'It eats all three, hums, and tucks its head under your arm.', 'Stand by it and press E to climb on. It has its own ideas about turning, so steer early. Press E over an island to get down.');
    } else if (t.kind === 'mount') {
      player.sky = true;
      player.lift = 34;
      say(player, 'UP YOU GO. E OVER AN ISLAND TO GET DOWN.');
    } else if (!walkable(player.x, player.y)) {
      say(player, 'NOTHING BUT CLOUD BELOW. FLY OVER AN ISLAND FIRST.');
    } else {
      delete player.sky;
      delete player.lift;
      delete player.wing;
      delete player.drift;
      ws.bird.x = player.x - 90;
      ws.bird.y = player.y;
    }
  },

  objectives: ws => [
    [ws.tamed ? 'PICK SKYBERRIES: DONE' : `PICK SKYBERRIES (${Math.min(3, picked(ws))}/3)`, ws.tamed || picked(ws) >= 3],
    [ws.tamed ? 'BEFRIEND THE CLOUDWING: DONE' : 'TAKE THEM TO THE CLOUDWING ON THE EASTERN ISLAND', ws.tamed],
    ...[1, 2, 3].map(c => [`FLY TO ${CHAINS[c]} (${['', 'NORTH', 'WEST', 'SOUTH'][c]})`, ws.reached[c]]),
    [`WATCH THE FLYING LIFE (${watched(ws)}/${FLIERS.length})`, watched(ws) === FLIERS.length],
  ],
  music: () => 'mellow_atmosphere',
};
