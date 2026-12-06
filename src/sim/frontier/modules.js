// The ten things a frontier planet can ask of you (see specs.js). A planet joins two to four of them, each in its own
// patch of ground. Every module is plain data plus the functions below: nothing here draws or reads input.
//   make(m, spec)            fill in a fresh module (m has kind, i, at, seed, name, n)
//   solid(m, ws, x, y)       ground you cannot walk on
//   tick(m, ws, out, api)    once a tick; `out` is the players outside
//   things(m, ws)            what E can reach: { id, x, y, hold? (ticks to hold E) }
//   use(m, ws, player, thing, api)
//   done(m)  obj(m)          finished? and its line on the notepad

import { hash } from '../smallplanet.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const at = (m, dx, dy) => ({ x: m.at.x + dx, y: m.at.y + dy });
const rnd = (m, n) => hash(n, m.i * 31 + 7, m.seed);
const PI2 = Math.PI * 2;
const THING = (m, k) => (m.name ?? 'THING');

// ---------------------------------------------------------------- nodes: hold E at each, to light it
export const nodes = {
  make(m) { m.n ??= 3; m.lit = Array(m.n).fill(false); m.pos = Array.from({ length: m.n }, (_, k) => { const a = k / m.n * PI2 + rnd(m, 1) * 2; return at(m, Math.round(Math.cos(a) * 520), Math.round(Math.sin(a) * 400)); }); },
  things: m => m.pos.map((p, k) => (m.lit[k] ? null : { ...p, id: `n${k}`, k, hold: 90 })).filter(Boolean),
  use(m, ws, player, t, api) { m.lit[t.k] = true; api.say(player, `THE ${THING(m)} IS LIT (${m.lit.filter(Boolean).length}/${m.n})`); },
  done: m => m.lit.every(Boolean),
  obj: m => `LIGHT THE ${m.name} (HOLD E) (${m.lit.filter(Boolean).length}/${m.n})`,
};

// ---------------------------------------------------------------- fetch: gather them, bring them to the crate
export const fetch = {
  make(m) {
    m.n ??= 3; m.got = Array(m.n).fill(false); m.put = 0; m.carry = 0;
    m.pos = Array.from({ length: m.n }, (_, k) => { const a = k / m.n * PI2 + rnd(m, 2) * 3, r = 420 + rnd(m, 10 + k) * 220; return at(m, Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r * 0.8)); });
  },
  things(m) { return [...m.pos.map((p, k) => (m.got[k] ? null : { ...p, id: `i${k}`, k })).filter(Boolean), ...(m.put < m.n ? [{ ...at(m, 0, 0), id: 'crate' }] : [])]; },
  use(m, ws, player, t, api) {
    if (t.k !== undefined) { m.got[t.k] = true; m.carry++; return api.say(player, `YOU TAKE A ${m.name} (CARRYING ${m.carry})`); }
    if (m.carry > 0) { m.put += m.carry; m.carry = 0; return api.say(player, `THE CRATE HOLDS ${m.put} OF ${m.n}`); }
    api.tell(player, `A crate, open at the top. It wants ${m.n} ${m.name}. They lie scattered round about.`);
  },
  done: m => m.put >= m.n,
  obj: m => `BRING ${m.n} ${m.name} TO THE CRATE (${m.put}/${m.n})`,
};

// ---------------------------------------------------------------- lights: press a tile and it and its neighbours flip
const flipTile = (g, k) => { const x = k % 3, y = Math.floor(k / 3); for (const [a, b] of [[x, y], [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) if (a >= 0 && a < 3 && b >= 0 && b < 3) g[b * 3 + a] = !g[b * 3 + a]; };
export const lights = {
  make(m) {
    m.g = Array(9).fill(true);
    for (let k = 0; k < 9; k++) if (rnd(m, 20 + k) > 0.55) flipTile(m.g, k);
    if (m.g.every(Boolean)) flipTile(m.g, 4);
    if (m.g.filter(Boolean).length > 6) flipTile(m.g, 0);
  },
  things: m => (m.g.every(Boolean) ? [] : m.g.map((_, k) => ({ ...at(m, ((k % 3) - 1) * 130, (Math.floor(k / 3) - 1) * 130), id: `t${k}`, k }))),
  use(m, ws, player, t, api) {
    flipTile(m.g, t.k);
    if (m.g.every(Boolean)) api.say(player, 'EVERY TILE SHINES');
  },
  done: m => m.g.every(Boolean),
  obj: m => `LIGHT EVERY TILE OF THE FLOOR (${m.g.filter(Boolean).length}/9)`,
};
/** The presses that light every tile from here (a list of tiles), or null. */
export function solveLights(g) {
  for (let mask = 0; mask < 512; mask++) {
    const h = [...g];
    for (let k = 0; k < 9; k++) if (mask >> k & 1) flipTile(h, k);
    if (h.every(Boolean)) return [...Array(9).keys()].filter(k => mask >> k & 1);
  }
  return null;
}

// ---------------------------------------------------------------- sequence: watch the pads flash, then step on them in order
export const PAD_AT = [[240, 0], [0, 240], [-240, 0], [0, -240]];
const STEP = 40;
export const sequence = {
  make(m) {
    m.round = 0; m.phase = 'idle'; m.t = 0; m.idx = 0; m.flash = -1; m.flashT = 0; m.on = {}; m.fin = false;
    m.pats = [2, 3, 4].map((len, r) => { const p = []; for (let k = 0; k < len; k++) { let v = Math.floor(rnd(m, 40 + r * 9 + k) * 4); if (p.length && v === p.at(-1)) v = (v + 1) % 4; p.push(v); } return p; });
  },
  tick(m, ws, out, api) {
    m.t++;
    const pat = m.pats[m.round];
    if (m.phase === 'show') {
      const k = Math.floor(m.t / STEP);
      m.flash = k < pat.length && m.t % STEP < 28 ? pat[k] : -1;
      if (m.t >= pat.length * STEP + 20) { m.phase = 'input'; m.idx = 0; m.flash = -1; m.on = {}; }
    } else if (m.phase === 'input') {
      if (ws.t > m.flashT) m.flash = -1;
      for (const p of out) {
        const pad = PAD_AT.findIndex(([dx, dy]) => dist(p, at(m, dx, dy)) < 46), id = p.id ?? 1, last = m.on[id] ?? -1;
        m.on[id] = pad;
        if (pad < 0 || pad === last) continue;
        m.flash = pad; m.flashT = ws.t + 14;
        if (pad === pat[m.idx]) {
          if (++m.idx >= pat.length) {
            if (++m.round >= 3) { m.fin = true; m.phase = 'done'; api.say(p, 'THE SONG IS COMPLETE'); } else { m.phase = 'idle'; api.say(p, `ROUND ${m.round} OF 3: WELL PLAYED`); }
            return;
          }
        } else { m.phase = 'idle'; api.say(p, 'A WRONG NOTE. STAND ON THE PLINTH TO TRY AGAIN'); return; }
      }
    }
  },
  things: m => (m.phase === 'idle' ? [{ ...at(m, 0, 0), id: 'plinth' }] : []),
  use(m, ws, player, t, api) { m.phase = 'show'; m.t = 0; m.flash = -1; api.say(player, `WATCH THE PADS (ROUND ${m.round + 1} OF 3)`); },
  done: m => m.fin,
  obj: m => `PLAY BACK THE PADS' SONG (ROUND ${Math.min(3, m.round + 1)} OF 3)`,
};

// ---------------------------------------------------------------- ferry: a raft crosses a chasm to an island
const FERRY = 720;
/** Where the raft is, as a distance from the module's centre, at tick t: it rests at each bank, then crosses. */
export function ferryDx(t) {
  const u = t % FERRY;
  if (u < 150) return -255;
  if (u < 360) return -255 + 510 * (u - 150) / 210;
  if (u < 510) return 255;
  return 255 - 510 * (u - 510) / 210;
}
export const ferry = {
  make(m) { m.got = false; m.dx = -255; },
  solid(m, ws, x, y) {
    const dx = x - m.at.x, dy = y - m.at.y;
    if (dx <= -200 || dx >= 700 || Math.abs(dy) >= 620) return false;
    if (dx >= 200 && Math.abs(dy) <= 300) return false; // the island
    return !(Math.abs(dx - ferryDx(ws.t)) < 56 && Math.abs(dy) < 56);
  },
  tick(m, ws, out) {
    const next = ferryDx(ws.t);
    for (const p of out) if (Math.abs(p.x - (m.at.x + m.dx)) < 56 && Math.abs(p.y - m.at.y) < 56) p.x += next - m.dx; // the raft carries you
    m.dx = next;
  },
  things: m => (m.got ? [] : [{ ...at(m, 470, 0), id: 'prize' }]),
  use(m, ws, player, t, api) { m.got = true; api.say(player, 'YOU TAKE WHAT THE ISLAND KEPT'); },
  done: m => m.got,
  obj: m => 'RIDE THE RAFT TO THE ISLAND, AND TAKE WHAT IS THERE',
};

// ---------------------------------------------------------------- tide: a causeway that is only there at low tide
const TIDE = 1000, LOW = 520;
export const lowTide = t => t % TIDE < LOW;
export const tide = {
  make(m) { m.got = false; },
  solid(m, ws, x, y) {
    const dx = x - m.at.x, dy = y - m.at.y;
    if (dx <= -300 || dx >= 700 || Math.abs(dy) >= 450) return false;
    if (dx >= 300 && Math.abs(dy) <= 250) return false; // the islet
    return !(dx <= 300 && Math.abs(dy) < 100 && lowTide(ws.t));
  },
  tick(m, ws, out, api) {
    if (lowTide(ws.t)) return;
    for (const p of out) {
      const dx = p.x - m.at.x, dy = p.y - m.at.y;
      if (dx > -300 && dx < 300 && Math.abs(dy) < 100) { Object.assign(p, at(m, -340, 0)); api.say(p, 'THE TIDE COMES IN AND TAKES YOU BACK'); }
    }
  },
  things: m => (m.got ? [] : [{ ...at(m, 480, 0), id: 'pearl' }]),
  use(m, ws, player, t, api) { m.got = true; api.say(player, 'YOU TAKE THE TREASURE OF THE ISLET'); },
  done: m => m.got,
  obj: m => 'CROSS THE CAUSEWAY AT LOW TIDE, AND TAKE THE TREASURE',
};

// ---------------------------------------------------------------- patrol: invaders walk loops; jam their jammer at the middle
const loops = [[330, 300, 0.2, 1.4], [480, 430, 0.55, -1.4], [480, 430, 0.05, 1.4]];
/** Where sentry k is at tick t. */
export function sentryAt(m, k, t) {
  const [hx, hy, off, speed] = loops[k], per = 4 * (hx + hy);
  let u = (((off * per + t * speed) % per) + per) % per;
  if (u < 2 * hx) return at(m, -hx + u, -hy);
  u -= 2 * hx; if (u < 2 * hy) return at(m, hx, -hy + u);
  u -= 2 * hy; if (u < 2 * hx) return at(m, hx - u, hy);
  return at(m, -hx, hy - (u - 2 * hx));
}
export const sightOf = m => Math.max(70, 112 - 12 * m.caught);
export const patrol = {
  make(m) { m.caught = 0; m.off = false; m.count = m.n ?? 3; },
  tick(m, ws, out, api) {
    if (m.off) return;
    for (const p of out) {
      if (p.hover?.on) continue;
      for (let k = 0; k < m.count; k++) {
        if (dist(p, sentryAt(m, k, ws.t)) >= sightOf(m)) continue;
        m.caught++;
        Object.assign(p, ws.home ?? { x: ws.pad.x, y: ws.pad.y + 60 });
        api.say(p, 'SPOTTED. THE INVADERS SEND YOU BACK');
        break;
      }
    }
  },
  things: m => (m.off ? [] : [{ ...at(m, 0, 0), id: 'jammer', hold: 120 }]),
  use(m, ws, player, t, api) { m.off = true; api.say(player, 'THE JAMMER IS JAMMED. THE LIGHTS GO OUT'); },
  done: m => m.off,
  obj: m => 'SLIP PAST THE PATROLS AND JAM THE JAMMER (HOLD E)',
};

// ---------------------------------------------------------------- folk: a city of aliens, each with a favour
const NAMES = ['ZIL', 'OMM', 'PRRU', 'KEKKA', 'NAA', 'THOOL', 'VEX', 'MIB', 'SHA', 'ORRO', 'UNK', 'PIP', 'ZOZ', 'ELLU', 'TAKK', 'WUMM'];
const FOLK_AT = [[-320, -120], [320, -120], [0, 260]], SOURCE_AT = [[-660, 250], [660, 250], [0, -520]];
export const folk = {
  make(m, spec) {
    m.items = (m.name ?? 'SPARK/LEAF/BELL').split('/');
    m.stage = [0, 0, 0];
    m.names = FOLK_AT.map((_, k) => NAMES[Math.floor(rnd(m, 60 + k) * NAMES.length)]);
    if (new Set(m.names).size < 3) m.names = [NAMES[0], NAMES[5], NAMES[9]];
    m.race = spec.race;
  },
  things(m) {
    const out = [];
    FOLK_AT.forEach(([dx, dy], k) => { if (m.stage[k] < 3) out.push({ ...at(m, dx, dy), id: `a${k}`, k }); });
    SOURCE_AT.forEach(([dx, dy], k) => { if (m.stage[k] === 1) out.push({ ...at(m, dx, dy), id: `s${k}`, k, source: true }); });
    return out;
  },
  use(m, ws, player, t, api) {
    const k = t.k, who = m.names[k], item = m.items[k];
    if (t.source) { m.stage[k] = 2; return api.say(player, `YOU TAKE A ${item} FOR ${who}`); }
    if (m.stage[k] === 0) { m.stage[k] = 1; return api.tell(player, `${who} of ${m.race}: I need a ${item}. There is a pile of them out ${['west', 'east', 'north'][k]} of the city. Would you?`); }
    if (m.stage[k] === 1) return api.tell(player, `${who}: a ${item}, please. ${['West', 'East', 'North'][k]} of the city.`);
    m.stage[k] = 3;
    api.say(player, `${who} IS DELIGHTED (${m.stage.filter(s => s === 3).length}/3)`);
    api.tell(player, `${who}: a ${item}! You are a friend of ${m.race} now. Everyone will hear of it by dinner.`);
  },
  done: m => m.stage.every(s => s === 3),
  obj: m => `WIN THE FRIENDSHIP OF THE CITY (${m.stage.filter(s => s === 3).length}/3)`,
};
export const folkAt = (m, k) => at(m, FOLK_AT[k][0], FOLK_AT[k][1]);

// ---------------------------------------------------------------- grow: draw water, plant, wait, harvest
export const GROW = 500;
export const grow = {
  make(m) { m.n = 4; m.pl = Array(4).fill(-1); m.water = 0; m.harv = 0; },
  things(m) { return [{ ...at(m, 0, -200), id: 'well' }, ...m.pl.map((s, k) => (s === -2 ? null : { ...at(m, (k - 1.5) * 180, 120), id: `p${k}`, k })).filter(Boolean)]; },
  use(m, ws, player, t, api) {
    if (t.id === 'well') { m.water = 1; return api.say(player, 'YOU DRAW WATER'); }
    const s = m.pl[t.k];
    if (s === -1) { if (!m.water) return api.say(player, 'THE SOIL IS DRY: DRAW WATER AT THE WELL'); m.water = 0; m.pl[t.k] = ws.t; return api.say(player, 'PLANTED AND WATERED'); }
    if (ws.t - s < GROW) return api.say(player, 'STILL GROWING');
    m.pl[t.k] = -2; m.harv++;
    api.say(player, `HARVESTED (${m.harv}/${m.n})`);
  },
  done: m => m.harv >= m.n,
  obj: m => `PLANT, WATER AND HARVEST THE FOUR PLOTS (${m.harv}/${m.n})`,
};
export const ripe = (m, ws, k) => m.pl[k] >= 0 && ws.t - m.pl[k] >= GROW;

// ---------------------------------------------------------------- maze: walk the walls to its heart
export const MZ = { cols: 9, rows: 6, cw: 130, ch: 130, wall: 9 };
const mazeBox = m => ({ x: m.at.x - MZ.cols * MZ.cw / 2, y: m.at.y - MZ.rows * MZ.ch / 2 });
export const maze = {
  make(m) {
    const { cols, rows } = MZ, seen = Array(cols * rows).fill(false);
    m.v = Array(cols + 1).fill(0).map(() => Array(rows).fill(true)); // wall left of column i, in row j
    m.h = Array(cols).fill(0).map(() => Array(rows + 1).fill(true)); // wall above row j, in column i
    const stack = [[0, 0]]; seen[0] = true; let n = 0;
    const depth = { '0,0': 0 }; let far = [0, 0], best = 0;
    while (stack.length) {
      const [x, y] = stack.at(-1), opts = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter(([a, b]) => a >= 0 && a < cols && b >= 0 && b < rows && !seen[b * cols + a]);
      if (!opts.length) { stack.pop(); continue; }
      const [a, b] = opts[Math.floor(rnd(m, 100 + n++) * opts.length)];
      seen[b * cols + a] = true;
      if (a !== x) m.v[Math.max(a, x)][y] = false; else m.h[x][Math.max(b, y)] = false;
      depth[`${a},${b}`] = depth[`${x},${y}`] + 1;
      if (depth[`${a},${b}`] > best) { best = depth[`${a},${b}`]; far = [a, b]; }
      stack.push([a, b]);
    }
    m.v[0][0] = false; // the way in
    m.goal = far; m.got = false;
  },
  solid(m, ws, x, y) {
    const o = mazeBox(m), lx = x - o.x, ly = y - o.y, { cols, rows, cw, ch, wall } = MZ;
    if (lx < -wall || ly < -wall || lx > cols * cw + wall || ly > rows * ch + wall) return false;
    const i = Math.round(lx / cw), j = Math.min(rows - 1, Math.max(0, Math.floor(ly / ch)));
    if (Math.abs(lx - i * cw) < wall && ly > -wall && ly < rows * ch + wall && i >= 0 && i <= cols && m.v[i][j]) return true;
    const jj = Math.round(ly / ch), ii = Math.min(cols - 1, Math.max(0, Math.floor(lx / cw)));
    return Math.abs(ly - jj * ch) < wall && lx > -wall && lx < cols * cw + wall && jj >= 0 && jj <= rows && m.h[ii][jj];
  },
  things(m) { const o = mazeBox(m); return m.got ? [] : [{ x: o.x + (m.goal[0] + 0.5) * MZ.cw, y: o.y + (m.goal[1] + 0.5) * MZ.ch, id: 'heart' }]; },
  use(m, ws, player, t, api) { m.got = true; api.say(player, 'YOU TAKE THE HEART OF THE MAZE'); },
  done: m => m.got,
  obj: m => 'FIND THE HEART OF THE MAZE',
};
export const mazeOrigin = mazeBox;

export const MODULES = { nodes, fetch, lights, sequence, ferry, tide, patrol, folk, grow, maze };
