// QUEST KIT (web only): the shared engine under the second round of Osseon, Tempus, Gambit and Circuitra.
import { addCity, citySolid } from './citykit.js';
// A planet hands it a plain table (`def`): its new REGIONS, the THINGS to find and do (people, pick-ups, readings,
// hold-E jobs, runic pillars, trials), the CHAINS that group them into notepad rows, and its MOBS (creatures with
// their own behaviour). The kit keeps what has been done in `ws.qk` (plain data, made when first wanted so old saves
// load), puts the rows on the notepad, and wraps the planet so everything goes through target/use/tick.
//
// A thing: { id, kind, x, y, name, text, again, after, need, gives, hold, reach, chain, hint, look }
//   kind    'npc' (may be talked to again), 'cache', 'relic', 'read', 'rite' (hold E), 'pillar' (touch in order),
//           'trial' (an arena of telegraphed hazards, then a core to hold); the rest are used once
//   after   ids that must be done first (until then E gives the `locked` hint and does nothing)
//   need    { item: n } taken from the pooled counters when the thing is done; gives { item: n } put there
//   x, y    a wish: the kit snaps it to the nearest clear ground the first time the planet is used
// Trials: { kind:'trial', level 1-5, r (arena radius), waves? } -- survive every wave (a hit only restarts the
// wave), then hold E on the core in the middle.

export const NOBODY = { x: -9999, y: -9999 };
/** Every planet that runs on the kit, by name (the drawing asks here). */
export const DEFS = {};
const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
export { say, tell };
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

export const fresh = () => ({ done: {}, have: {}, prog: {}, seen: {}, mob: {}, shots: [], tr: null, tries: {} });
export const qk = ws => (ws.qk ??= fresh());

function hash(a, b = 0, c = 0) {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 144665)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const strHash = s => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 100003, 7);

// ---- where things really are (the wish, snapped to clear ground) ----

export function ensure(def, ws) {
  const flip = def.flipOf?.(ws) ? 1 : 0;
  if (def.pos && def.posFlip === flip) return def.pos;
  def.posFlip = flip; // a planet that can be mirrored north to south (Circuitra) lays everything out again
  def.regions0 ??= def.regions;
  def.regions = flip ? def.regions0.map(r => ({ ...r, box: [r.box[0], def.mapH - r.box[3], r.box[2], def.mapH - r.box[1]], stops: (r.stops ?? []).map(([x, y]) => [x, def.mapH - y]) })) : def.regions0;
  const spec = def.spec, probe = def.probe ? def.probe(ws) : ws, pos = (def.pos = {});
  const clear = (x, y) => (!walked || walked(x, y)) && !def.reject?.(x, y, probe) && [[0, 0], [46, 0], [-46, 0], [0, 46], [0, -46]].every(([i, j]) => !spec.solid(probe, x + i, y + j, NOBODY));
  const placed = [];
  const walked = def.reachFrom ? reachGrid(def, spec, probe, def.reachFrom(ws)) : null; // only ground you can really walk to counts
  const near = (x, y, gap) => placed.some(([a, b]) => dist(a, b, x, y) < gap);
  const order = def.city ? [...def.things.filter(t => !t.follow && t.kind !== 'trial'), ...def.things.filter(t => !t.follow && t.kind === 'trial'), ...def.things.filter(t => t.follow)] : def.things; // a city's compounds are cleared of everything else
  for (const t of order) {
    let at = null;
    const gap = t.gap ?? (t.kind === 'trial' ? 900 : 140), edge = t.kind === 'trial' ? (t.r ?? 460) + 300 : 200;
    const inMap = (x, y) => x > edge && y > edge && x < def.mapW - edge && y < def.mapH - edge;
    // a trial likes natural flat ground all round; failing that, any clear spot (its arena is then laid over the water)
    for (const flat of t.kind === 'trial' ? [true, false] : [false]) {
      const free = (x, y) => inMap(x, y) && clear(x, y) && (!t.out || Math.max(Math.abs(x - pos[t.follow][0]), Math.abs(y - pos[t.follow][1])) > t.out) && (!t.span || t.span.every(([i, j]) => !spec.solid(probe, x + i, y + j, NOBODY) && !def.reject?.(x + i, y + j, probe))) && !near(x, y, gap) && (!flat || arenaClear(spec, probe, x, y, t.r ?? 460, def));
      const wx = t.follow ? pos[t.follow][0] + t.off[0] : t.x, wy = t.follow ? pos[t.follow][1] + t.off[1] : flip ? def.mapH - t.y : t.y;
      if (free(wx, wy)) { at = [wx, wy]; break; }
      search: for (let r = 70; r < (flat ? 2600 : 6000); r += 70) {
        const n = Math.ceil(r / 35);
        for (let k = 0; k < n; k++) {
          const a = (k + (r % 3) / 3) * Math.PI * 2 / n, x = Math.round(wx + Math.cos(a) * r), y = Math.round(wy + Math.sin(a) * r);
          if (free(x, y)) { at = [x, y]; break search; }
        }
      }
      if (at) break;
    }
    at ??= t.follow ? [pos[t.follow][0] + t.off[0], pos[t.follow][1] + t.off[1]] : [t.x, flip ? def.mapH - t.y : t.y];
    pos[t.id] = at;
    placed.push(at);
  }
  def.arenas = def.things.filter(t => t.kind === 'trial').map(t => [...pos[t.id], (t.r ?? 460) + 40]);
  return pos;
}
/** A flood fill from a start point over coarse cells: is a spot joined to it by open ground? */
function reachGrid(def, spec, ws, [sx, sy]) {
  const C = 50, W = Math.ceil(def.mapW / C), H = Math.ceil(def.mapH / C), seen = new Uint8Array(W * H);
  const open = (i, j) => i >= 0 && j >= 0 && i < W && j < H && !spec.solid(ws, i * C + C / 2, j * C + C / 2, NOBODY) && !def.reject?.(i * C + C / 2, j * C + C / 2, ws);
  let si = Math.floor(sx / C), sj = Math.floor(sy / C);
  for (let r = 0; r < 40 && !open(si, sj); r++) { const k = r % 4; si += k === 0 ? 1 : k === 2 ? -1 : 0; sj += k === 1 ? 1 : k === 3 ? -1 : 0; if (r > 8 && !open(si, sj)) { si = Math.floor(sx / C) + r; sj = Math.floor(sy / C) + r; } }
  const q = [sj * W + si]; seen[q[0]] = 1;
  for (let a = 0; a < q.length; a++) {
    const i = q[a] % W, j = Math.floor(q[a] / W);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di, nj = j + dj, n = nj * W + ni;
      if (ni < 0 || nj < 0 || ni >= W || nj >= H || seen[n] || !open(ni, nj)) continue;
      seen[n] = 1; q.push(n);
    }
  }
  return (x, y) => { const i = Math.floor(x / C), j = Math.floor(y / C); return i >= 0 && j >= 0 && i < W && j < H && seen[j * W + i] === 1; };
}
/** Is a whole arena of open ground (no wall, no water) round here? */
function arenaClear(spec, ws, cx, cy, r, def) {
  for (let a = 0; a < 24; a++) for (const f of [0.25, 0.5, 0.75, 1.05]) { const px = cx + Math.cos(a * Math.PI / 12) * r * f, py = cy + Math.sin(a * Math.PI / 12) * r * f; if (spec.solid(ws, px, py, NOBODY) || def?.reject?.(px, py, ws)) return false; }
  return true;
}
export const placeOf = (def, ws, t) => ensure(def, ws)[t.id] ?? [t.x, t.y];
const thing = (def, id) => def.things.find(t => t.id === id);

export const isReady = (ws, t) => {
  const d = qk(ws);
  return !d.done[t.id] && (t.after ?? []).every(a => d.done[a]);
};
export const missing = (ws, t) => Object.entries(t.need ?? {}).find(([k, n]) => (qk(ws).have[k] ?? 0) < n);

/** Which pillar of its group is next (null when it is not a pillar, or the set is done). */
export function nextPillar(def, ws, group) {
  const d = qk(ws), set = def.things.filter(t => t.group === group).sort((a, b) => a.seq - b.seq);
  return set.find(t => !d.done[t.id]) ?? null;
}

/** What E would use from here: { id, x, y, d, thing }, nearest first. */
export function reachOf(def, ws, player) {
  const d = qk(ws), pos = ensure(def, ws);
  let best = null;
  for (const t of def.things) {
    if (d.done[t.id] && t.kind !== 'npc' && t.kind !== 'read') continue;
    if (t.hidden?.(ws)) continue;
    const [x, y] = pos[t.id], r = dist(player.x, player.y, x, y);
    if (r < (t.reach ?? 70) && (!best || r < best.d)) best = { id: t.id, x, y, d: r, thing: t };
  }
  return best;
}

function finish(def, state, ws, player, t) {
  const d = qk(ws);
  d.done[t.id] = true;
  for (const [k, n] of Object.entries(t.need ?? {})) d.have[k] = (d.have[k] ?? 0) - n;
  const got = Object.entries(t.gives ?? {});
  for (const [k, n] of got) d.have[k] = (d.have[k] ?? 0) + n;
  if (t.text?.length) tell(player, ...t.text);
  if (got.length) say(player, `GOT: ${got.map(([k, n]) => `${n > 1 ? `${n} ` : ''}${def.items[k] ?? k.toUpperCase()}  (${d.have[k]})`).join(', ')}`);
  else if (t.msg || !t.text?.length) say(player, t.msg ?? `${t.name ?? 'DONE'}`);
  def.onDone?.(state, ws, player, t);
}

export function useThing(def, state, ws, player, t) {
  const d = qk(ws);
  if (t.kind === 'pillar') {
    if (d.done[t.id]) return say(player, 'THIS PILLAR ALREADY BURNS.');
    if ((t.after ?? []).some(a => !d.done[a])) return tell(player, ...(t.locked ?? ['The runes are dark and give nothing back. Something else must be learned first.']));
    const want = nextPillar(def, ws, t.group);
    if (want?.id === t.id) {
      finish(def, state, ws, player, t);
      if (!nextPillar(def, ws, t.group)) say(player, t.solved ?? 'THE LAST PILLAR LIGHTS. SOMETHING SETTLES INTO PLACE.');
      return;
    }
    for (const p of def.things) if (p.group === t.group) delete d.done[p.id];
    return say(player, 'THE RUNES GO DARK. THE ORDER IS WRONG: BEGIN AGAIN.');
  }
  if (d.done[t.id]) return tell(player, ...(t.again ?? t.text ?? ['...']));
  if ((t.after ?? []).some(a => !d.done[a])) return tell(player, ...(t.locked ?? ['NOT YET. COME BACK WHEN YOU HAVE DONE MORE.']));
  const short = missing(ws, t);
  if (short) return tell(player, ...(t.short ?? [`${t.name ?? 'THIS'}: IT NEEDS ${short[1]} ${def.items[short[0]] ?? short[0].toUpperCase()}. YOU HAVE ${d.have[short[0]] ?? 0}.`]));
  if (t.check && !t.check(ws, player)) return say(player, t.checkText ?? 'NOT YET.');
  if (t.kind === 'trial') return startTrial(def, ws, player, t);
  if (t.hold) return say(player, 'HOLD E');
  finish(def, state, ws, player, t);
}

// ---- creatures ----
// kinds: lurker (wakes, follows, strikes, then slinks home), charger (winds up, lunges, rests), orbiter (circles its
// post), spitter (aims a slow shot), drifter (shy, harmless). Touching one only knocks you back and holds you still.

export function hurt(def, ws, player, fx, fy, ticks = 30, knock = 34) {
  if (player.qkHit > 0 || player.hover?.on || player.untouched) return false;
  player.qkHit = 55;
  player.zapped = (player.zapped ?? 0) + 1;
  player.frozen = Math.max(player.frozen ?? 0, ticks);
  const dx = player.x - fx, dy = player.y - fy, l = Math.max(1, Math.hypot(dx, dy));
  const x = player.x + dx / l * knock, y = player.y + dy / l * knock;
  if (!def.spec.solid(ws, x, y, player)) Object.assign(player, { x, y });
  return true;
}

const SPEC = { // wake distance, body size
  lurker: { wake: 560, body: 34 }, charger: { wake: 640, body: 38 }, orbiter: { wake: 900, body: 30 }, spitter: { wake: 760, body: 30 }, drifter: { wake: 700, body: 24 },
};
export const mobInfo = kind => SPEC[kind] ?? SPEC.lurker;

function aiMob(def, ws, m, home, near, d, out) {
  const info = mobInfo(m.kind), go = (tx, ty, sp) => {
    const dx = tx - m.x, dy = ty - m.y, l = Math.hypot(dx, dy) || 1, x = m.x + dx / l * sp, y = m.y + dy / l * sp;
    if (!def.spec.solid(ws, x, y, NOBODY)) { m.x = Math.round(x * 10) / 10; m.y = Math.round(y * 10) / 10; }
    else if (!def.spec.solid(ws, x, m.y, NOBODY)) m.x = Math.round(x * 10) / 10;
    else if (!def.spec.solid(ws, m.x, y, NOBODY)) m.y = Math.round(y * 10) / 10;
  };
  const touch = (fx, fy, body, ticks, knock) => { for (const p of out) if (dist(p.x, p.y, fx, fy) < body) hurt(def, ws, p, fx, fy, ticks, knock); };
  if (m.kind === 'lurker') {
    if (m.s === 'idle') { if (d < info.wake) m.s = 'stalk'; return; }
    if (m.s === 'stalk') {
      go(near.x, near.y, 1.5);
      if (d < info.body + 12 && out.some(p => !(p.qkHit > 0) && dist(p.x, p.y, m.x, m.y) < info.body + 12)) { touch(m.x, m.y, info.body + 12, 34, 40); m.s = 'home'; m.c = 0; }
      else if (d > info.wake * 1.8) m.s = 'home';
    } else {
      go(home[0], home[1], 1.7);
      if (++m.c > 160 && dist(m.x, m.y, home[0], home[1]) < 30) m.s = 'idle';
    }
  } else if (m.kind === 'charger') {
    if (m.s === 'idle') { if (d < info.wake) { m.s = 'wind'; m.c = 0; m.dx = near.x - m.x; m.dy = near.y - m.y; const l = Math.hypot(m.dx, m.dy) || 1; m.dx /= l; m.dy /= l; } return; }
    m.c++;
    if (m.s === 'wind' && m.c > 46) { m.s = 'lunge'; m.c = 0; }
    else if (m.s === 'lunge') {
      go(m.x + m.dx * 100, m.y + m.dy * 100, 8.5);
      touch(m.x, m.y, info.body, 40, 56);
      if (m.c > 26) { m.s = 'rest'; m.c = 0; }
    } else if (m.s === 'rest' && m.c > 110) { m.s = 'home'; m.c = 0; }
    else if (m.s === 'home') { go(home[0], home[1], 2); if (dist(m.x, m.y, home[0], home[1]) < 24 || m.c > 400) { m.s = 'idle'; } m.c++; }
  } else if (m.kind === 'orbiter') {
    const a = m.t * 0.018 + (m.ph ?? 0), r = m.r ?? 150;
    m.x = Math.round(home[0] + Math.cos(a) * r);
    m.y = Math.round(home[1] + Math.sin(a) * r * 0.8);
    touch(m.x, m.y, info.body, 30, 44);
  } else if (m.kind === 'spitter') {
    if (d > info.wake) return;
    m.c = (m.c ?? 0) + 1;
    if (m.c === 70) { const dx = near.x - m.x, dy = near.y - m.y, l = Math.hypot(dx, dy) || 1; m.dx = dx / l; m.dy = dy / l; m.s = 'aim'; }
    if (m.c >= 110) {
      qk(ws).shots.push({ x: Math.round(m.x), y: Math.round(m.y), vx: Math.round(m.dx * 26) / 10, vy: Math.round(m.dy * 26) / 10, life: 330 });
      m.c = 0; m.s = 'idle';
    }
  } else { // drifter: shy
    if (d < 260) go(m.x + (m.x - near.x), m.y + (m.y - near.y), 2.2);
    else if (m.t % 50 === 0) m.wx = home[0] + (hash(m.t, 3, strHash(m.id)) - 0.5) * 240, m.wy = home[1] + (hash(m.t, 5, strHash(m.id)) - 0.5) * 240;
    else if (m.wx !== undefined && dist(m.x, m.y, m.wx, m.wy) > 8) go(m.wx, m.wy, 0.7);
  }
}

const mobHome = (def, pos, m) => {
  const cache = (def.mobPos ??= {});
  return cache[m.id] ??= m.at ? [pos[m.at][0] + (m.off?.[0] ?? 0), pos[m.at][1] + (m.off?.[1] ?? 0)] : [m.x, m.y];
};
export const mobStart = (def, ws, m) => mobHome(def, ensure(def, ws), m);

function mobsNear(def, ws, out) {
  const d = qk(ws), pos = ensure(def, ws);
  for (const m of def.mobs ?? []) {
    const hm = mobHome(def, pos, m);
    let near = null, nd = Infinity;
    for (const p of out) { const r = dist(p.x, p.y, hm[0], hm[1]); if (r < nd) { near = p; nd = r; } }
    const live = d.mob[m.id];
    if (!live) { if (nd < 1300) d.mob[m.id] = { x: hm[0], y: hm[1], t: 0, s: 'idle', c: 0, kind: m.kind, id: m.id, r: m.r, ph: m.ph }; continue; }
    if (nd >= 1800) { delete d.mob[m.id]; continue; }
    live.t++;
    aiMob(def, ws, live, hm, near, dist(near.x, near.y, live.x, live.y), out);
  }
  // spat shots
  for (let i = d.shots.length - 1; i >= 0; i--) {
    const s = d.shots[i];
    s.x += s.vx; s.y += s.vy;
    if (--s.life <= 0 || def.spec.solid(ws, s.x, s.y, NOBODY)) { d.shots.splice(i, 1); continue; }
    for (const p of out) if (dist(p.x, p.y, s.x, s.y) < 22 && hurt(def, ws, p, s.x, s.y, 28, 30)) { d.shots.splice(i, 1); break; }
  }
}

// ---- trials ----
// A trial is a few waves of telegraphed hazards over a round arena, then a core to hold E on. A hit sends you back to
// the arena's edge and the wave begins again.

export const TRIAL_WARN = 'THE FLOOR SHOWS WHERE IT WILL STRIKE FIRST.';
const COMBOS = [ // what a wave may hold, from gentle to cruel
  ['rain'], ['ring'], ['lanes'], ['sweep'], ['orb'], ['rain', 'ring'], ['lanes', 'sweep'], ['orb', 'rain'], ['ring', 'lanes'], ['sweep', 'rain', 'orb'], ['ring', 'lanes', 'rain'],
];
/** The waves of a level: lists of the pattern names, in order. */
const LEVELS = [[0, 1, 2, 3], [0, 2, 1, 3, 5], [0, 2, 3, 5, 6, 7], [1, 2, 5, 6, 4, 7, 8], [0, 5, 6, 7, 8, 9, 4, 8, 9]];
export function waveList(t) {
  return LEVELS[Math.max(0, Math.min(4, (t.level ?? 2) - 1))].map(i => COMBOS[i]);
}
function startTrial(def, ws, player, t) {
  const d = qk(ws), [cx, cy] = placeOf(def, ws, t);
  d.tr = { id: t.id, cx, cy, r: t.r ?? 460, wave: 0, k: -90, hz: [], core: 0, fails: 0, n: 0, phase: 'wave' };
  say(player, `${t.name}: THE TRIAL BEGINS. ${TRIAL_WARN}`);
}

const arc = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

/** How far (px) a spot is from being hit by a hazard `dt` ticks from now: negative means struck. `pad` widens it. */
export function margin(h, x, y, dt = 0, pad = 0) {
  const age = h.age + dt;
  if (h.k === 'c') {
    const live = age >= h.w - (pad ? 26 : 0) && age <= h.w + h.a + 4;
    return live ? dist(x, y, h.x, h.y) - h.r - pad : 999;
  }
  if (h.k === 'ring') {
    if (age < h.w) return 999;
    const r = (age - h.w) * h.v + 24, d = dist(x, y, h.x, h.y);
    if (r > h.max) return 999;
    if (arc(Math.atan2(y - h.y, x - h.x), h.g) < h.gap / 2 - (pad ? 0.05 : 0)) return 999;
    return Math.abs(d - r) - 15 - pad;
  }
  if (h.k === 'beam') {
    const live = age >= h.w - (pad ? 30 : 0) && age <= h.w + h.life;
    return live ? beamDist(h, age, x, y) - 24 - pad : 999;
  }
  if (h.k === 'lane') {
    const live = age >= h.w - (pad ? 24 : 0) && age <= h.w + h.a + 4;
    if (!live) return 999;
    return Math.abs((h.ax ? x : y) - h.p) - 36 - pad;
  }
  if (h.k === 'orb') return dt > h.life ? 999 : Math.max(0, dist(x, y, h.x, h.y) - h.v * dt) - 26 - pad; // it homes: allow for it closing in
  return 999;
}
function beamDist(h, age, x, y) {
  const a = h.a0 + h.om * Math.max(0, age - h.w), dx = x - h.x, dy = y - h.y, ux = Math.cos(a), uy = Math.sin(a), along = dx * ux + dy * uy;
  if (along < -20) return 999;
  return Math.abs(-dx * uy + dy * ux);
}

function spawnWave(def, ws, T, t, combo, k) {
  const L = t.level ?? 2, n = T.n++, mercy = Math.min(40, T.fails * 4), ease = 1 - Math.min(0.5, T.fails * 0.04), at = (tick, hz) => { if (tick === k) T.hz.push({ age: 0, ...hz, w: (hz.w ?? 0) + mercy }); };
  const cx = T.cx, cy = T.cy, me = T.who ?? { x: cx, y: cy };
  const r = (i, j = 0) => hash(strHash(t.id), T.wave * 31 + n, i * 7 + j);
  for (const name of combo) {
    if (name === 'rain') {
      const count = 2 + L;
      for (let i = 0; i < count; i++) {
        at(30 + i * Math.max(22, 54 - L * 5), { k: 'c', x: 0, y: 0, r: 56 + L * 6, w: 78 - L * 3, a: 20, aim: 1, jx: (r(i) - 0.5) * 120, jy: (r(i, 1) - 0.5) * 120 });
      }
    } else if (name === 'ring') {
      const rings = L >= 5 ? 2 : 1;
      for (let i = 0; i < rings; i++) at(40 + i * 150, { k: 'ring', x: cx, y: cy, v: (1.8 + L * 0.15) * (0.6 + 0.4 * ease), w: 64, g: 0, aim: 3, gj: (r(i, 3) - 0.5) * (0.5 + L * 0.2), gap: Math.max(0.8, 1.35 - L * 0.1), max: T.r + 60 });
    } else if (name === 'lanes') {
      const count = 2 + Math.floor(L / 2);
      for (let i = 0; i < count; i++) {
        const ax = r(i, 4) < 0.5 ? 1 : 0;
        at(30 + i * 85, { k: 'lane', ax, p: 0, w: 74, a: 22, aim: 2, off: (r(i, 5) - 0.5) * 140 });
      }
    } else if (name === 'sweep') {
      at(30, { k: 'beam', x: cx, y: cy, a0: Math.round(r(0, 6) * 628) / 100, om: (r(1, 6) < 0.5 ? 1 : -1) * (0.0035 + L * 0.0008) * ease, w: 80, life: 280 + L * 30 });
    } else if (name === 'orb') {
      const a = r(0, 7) * 6.28;
      at(50, { k: 'orb', x: Math.round(cx + Math.cos(a) * (T.r - 40)), y: Math.round(cy + Math.sin(a) * (T.r - 40)), v: (1.35 + L * 0.12) * ease, life: 380 });
    }
  }
}

function trialTick(def, state, ws, out) {
  const d = qk(ws), T = d.tr;
  if (!T) return;
  const t = thing(def, T.id);
  const inside = out.filter(p => dist(p.x, p.y, T.cx, T.cy) <= T.r + 24);
  if (!inside.length) { d.tr = null; return; }
  const who = inside[0];
  T.who = { x: who.x, y: who.y };
  const strike = p => {
    if (p.untouched || p.hover?.on || p.frozen > 0) return;
    d.tries[T.id] = (d.tries[T.id] ?? 0) + 1;
    const a = Math.atan2(p.y - T.cy, p.x - T.cx);
    Object.assign(p, { x: Math.round(T.cx - T.r * 0.82), y: T.cy, frozen: 18 });
    p.zapped = (p.zapped ?? 0) + 1;
    say(p, T.phase === 'core' ? 'THE CORE FLARES. BEGIN HOLDING AGAIN.' : 'STRUCK. THE WAVE BEGINS AGAIN.');
    T.hz = []; T.k = -70; T.n = 0; T.core = 0; T.fails++;
    void a;
  };
  const waves = t.waves ?? waveList(t);
  if (T.phase === 'wave') {
    T.k++;
    if (T.k >= 0) spawnWave(def, ws, T, t, waves[T.wave], T.k);
  }
  // age and test the hazards
  for (let i = T.hz.length - 1; i >= 0; i--) {
    const h = T.hz[i];
    h.age++;
    if (h.aim === 1 && h.age === 1) { h.x = Math.round(T.who.x + h.jx); h.y = Math.round(T.who.y + h.jy); } // a rain drop lands where you stand
    if (h.aim === 3 && h.age === 1) h.g = Math.round((Math.atan2(T.who.y - T.cy, T.who.x - T.cx) + h.gj) * 100) / 100; // the gap opens near where you stand
    if (h.aim === 2 && h.age === 1) { h.p = Math.round((h.ax ? T.who.x : T.who.y) + h.off); }
    if (h.k === 'orb') {
      const dx = T.who.x - h.x, dy = T.who.y - h.y, l = Math.hypot(dx, dy) || 1;
      h.x = Math.round((h.x + dx / l * h.v) * 10) / 10; h.y = Math.round((h.y + dy / l * h.v) * 10) / 10;
      if (--h.life <= 0) { T.hz.splice(i, 1); continue; }
    }
    const end = h.k === 'c' ? h.w + h.a + 6 : h.k === 'lane' ? h.w + h.a + 6 : h.k === 'beam' ? h.w + h.life + 4 : h.k === 'ring' ? h.w + (h.max / h.v) + 40 : 9999;
    if (h.age > end) { T.hz.splice(i, 1); continue; }
    for (const p of inside) if (!(p.frozen > 0) && margin(h, p.x, p.y, 0) < 8) return strike(p);
  }
  if (T.phase === 'wave') {
    const last = waves[T.wave], spent = T.k > 160 && !T.hz.length;
    if (spent) {
      T.hz = []; T.n = 0;
      if (++T.wave >= waves.length) { T.phase = 'core'; T.core = 0; T.k = 0; for (const p of inside) say(p, 'THE CORE RISES IN THE MIDDLE. HOLD E ON IT.'); }
      else { T.k = -80; for (const p of inside) say(p, `WAVE ${T.wave + 1} OF ${waves.length}`); }
    }
    void last;
  } else if (T.phase === 'core') {
    T.k++;
    if (T.k % 85 === 40) T.hz.push({ age: 0, k: 'c', x: Math.round(T.who.x + (hash(T.k, 1) - 0.5) * 140), y: Math.round(T.who.y + (hash(T.k, 2) - 0.5) * 140), r: 62, w: 62, a: 20 });
    const holder = inside.find(p => p.keys?.e && !(p.frozen > 0) && dist(p.x, p.y, T.cx, T.cy) < 110);
    if (holder) T.core += 1; else T.core = Math.max(0, T.core - 1);
    if (T.core >= (t.hold ?? 140)) {
      d.tr = null;
      for (const p of inside) { finish(def, state, ws, p, t); }
    }
  }
}

/** Wall of the arena, so that nobody walks out half way through. */
export function trialWall(ws, x, y, player) {
  const T = ws.qk?.tr;
  if (!T || !player) return false;
  const was = dist(player.x, player.y, T.cx, T.cy), will = dist(x, y, T.cx, T.cy);
  return will > T.r && will > was && was <= T.r + 10;
}

// ---- the wrapper ----

export const regionAt = (def, x, y) => def.regions.findIndex(r => x >= r.box[0] && x < r.box[2] && y >= r.box[1] && y < r.box[3]);

const WAY = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
export function where(from, x, y) {
  if (!from) return '';
  const dx = x - from.x, dy = y - from.y, d = Math.hypot(dx, dy);
  if (d < 300) return '  (HERE)';
  return `  ${WAY[((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) % 8) + 8) % 8]} ${d >= 1000 ? `${(d / 1000).toFixed(1)}K` : Math.round(d)}`;
}
const HINT = { npc: 'TALK TO', cache: 'FIND', relic: 'FIND', read: 'READ', rite: 'TEND', pillar: 'LIGHT', trial: 'FACE' };

export function rowsOf(def, ws, viewer) {
  const d = qk(ws), pos = ensure(def, ws), rows = [];
  const from = viewer ?? (ws.at ? { x: ws.at[0], y: ws.at[1] } : null);
  const nextOf = list => list.find(t => !d.done[t.id] && isReady(ws, t) && !t.hidden?.(ws) && (t.kind !== 'pillar' || nextPillar(def, ws, t.group)?.id === t.id) && !missing(ws, t))
    ?? list.find(t => !d.done[t.id] && isReady(ws, t)) ?? list.find(t => !d.done[t.id]);
  for (const c of def.chains) {
    const list = def.things.filter(t => t.chain === c.id), n = list.filter(t => d.done[t.id]).length;
    if (n >= list.length) { rows.push([`${c.name}: DONE`, true, false]); continue; }
    const nx = nextOf(list), [x, y] = nx ? pos[nx.id] : [0, 0];
    const nearest = c.relics ? list.filter(t => !d.done[t.id]).sort((a, b) => dist(from?.x ?? 0, from?.y ?? 0, ...pos[a.id]) - dist(from?.x ?? 0, from?.y ?? 0, ...pos[b.id]))[0] : null;
    const to = nearest ?? nx, [tx, ty] = to ? pos[to.id] : [x, y];
    const what = c.relics ? `${HINT[to.kind] ?? 'FIND'} THE NEAREST` : to ? (to.hint ?? `${HINT[to.kind] ?? 'GO TO'} ${to.name}`) : '';
    rows.push([`${c.name} (${n}/${list.length}): ${what}${where(from, tx, ty)}`, false, false]);
  }
  const seen = def.regions.filter((r, i) => d.seen[i]).length;
  if (def.regions.length) {
    const left = def.regions.findIndex((r, i) => !d.seen[i]);
    rows.push([`NEW LANDS ${seen}/${def.regions.length}${left >= 0 ? `: ${def.regions[left].name}${where(from, ...(def.regions[left].stops?.[0] ?? [(def.regions[left].box[0] + def.regions[left].box[2]) / 2, (def.regions[left].box[1] + def.regions[left].box[3]) / 2]))}` : ''}`, seen >= def.regions.length, false]);
  }
  return rows;
}

/** Wrap a planet. `def.spec` is filled so the kit can ask what is solid. */
export function withQuest(def) {
  if (def.city && !def.cityAdded) { def.cityAdded = true; addCity(def); }
  return spec => {
    def.spec = spec;
    DEFS[def.key] = def;
    const near = (ws, player) => reachOf(def, ws, player);
    return {
      ...spec,
      create: state => ({ ...spec.create(state), qk: fresh() }),
      solid: (ws, x, y, player) => {
        ensure(def, ws);
        if (def.arenas.some(([ax, ay, ar]) => Math.abs(x - ax) < ar && Math.abs(y - ay) < ar && dist(x, y, ax, ay) < ar)) return trialWall(ws, x, y, player) || x < 30 || y < 30; // an arena is flat ground, even over the water
        return spec.solid(ws, x, y, player) || def.solid?.(ws, x, y, player) === true || (def.city ? citySolid(def, ws, x, y) : false);
      },
      walked(state, ws, player) {
        def.st = state;
        spec.walked?.(state, ws, player);
        if (player.qkHit > 0) player.qkHit--;
        if (state.tick % 10 !== 0) return;
        const i = regionAt(def, player.x, player.y), d = qk(ws);
        if (i >= 0 && !d.seen[i]) { d.seen[i] = true; say(player, def.regions[i].name); }
      },
      tick(state, ws, out) {
        def.st = state;
        spec.tick?.(state, ws, out);
        if (!out.length || def.off?.(ws)) { ws.qk && (ws.qk.tr = null); return; }
        const d = qk(ws);
        ensure(def, ws);
        for (const p of out) if (p.qkHit > 0 && state.tick % 2 === 0) p.qkHit--;
        mobsNear(def, ws, out);
        trialTick(def, state, ws, out);
        def.tick?.(state, ws, out);
        for (const p of out) { // holding E on a long job
          if (!p.keys?.e) continue;
          const t = near(ws, p)?.thing;
          if (!t?.hold || t.kind === 'trial' || !isReady(ws, t) || d.done[t.id] || missing(ws, t) || (t.check && !t.check(ws, p))) continue;
          d.prog[t.id] = (d.prog[t.id] ?? 0) + 1;
          if (d.prog[t.id] >= t.hold) { delete d.prog[t.id]; finish(def, state, ws, p, t); }
        }
      },
      target(state, ws, player) {
        if (def.off?.(ws)) return spec.target?.(state, ws, player) ?? null;
        if (ws.qk?.tr) return (ws.qk.tr.phase === 'core' && dist(player.x, player.y, ws.qk.tr.cx, ws.qk.tr.cy) < 110 ? { what: 'core', x: ws.qk.tr.cx, y: ws.qk.tr.cy, d: 0 } : null);
        const mine = near(ws, player), own = spec.target?.(state, ws, player) ?? null;
        if (!mine) return own;
        if (own && own.d !== undefined && own.d + 60 < mine.d) return own; // (an errand takes the key when both are in reach)
        return mine;
      },
      use(state, ws, player) {
        if (def.off?.(ws)) return spec.use(state, ws, player);
        if (ws.qk?.tr) return;
        const mine = near(ws, player), own = spec.target?.(state, ws, player) ?? null;
        if (own && (!mine || (own.d !== undefined && own.d + 60 < mine.d))) return spec.use(state, ws, player);
        if (mine) return useThing(def, state, ws, player, mine.thing);
        return spec.use(state, ws, player);
      },
      objectives: (ws, viewer, clock) => [...spec.objectives(ws, viewer, clock), ...rowsOf(def, ws, viewer)],
      music: (ws, player) => (ws.qk?.tr && def.trialMusic) || spec.music?.(ws, player),
    };
  };
}



// ---- small makers, so that a planet's table stays short ----
export const make = (id, kind, chain, x, y, name, text, o = {}) => ({ id, kind, chain, x, y, name, text, ...o });
export const npc = (id, chain, x, y, name, text, o) => make(id, 'npc', chain, x, y, name, text, o);
export const cache = (id, chain, x, y, name, text, o) => make(id, 'cache', chain, x, y, name, text, o);
export const read = (id, chain, x, y, name, text, o) => make(id, 'read', chain, x, y, name, text, o);
export const rite = (id, chain, x, y, name, text, o) => make(id, 'rite', chain, x, y, name, text, o);
/** A set of collectibles counted together: `spots` are [x, y], `lines` the words said in turn. */
export const relicSet = (chain, prefix, label, spots, lines, item, look = 'relic') => spots.map(([x, y], i) => cache(`${prefix}${i + 1}`, chain, x, y, `${label} ${i + 1}`, [lines[i % lines.length]], { look, msg: `${label} ${i + 1} OF ${spots.length}`, gives: { [item]: 1 } }));