// DEEP KIT (web only): the shared engine under the second round of Doodlum, Hollowhall, Murmur and Tesseron.
// A planet hands it a plain table (`def`): its new REGIONS, the THINGS to find and do (people, pick-ups, readings,
// hold-E jobs, hand-ins), the CHAINS that group them into notepad rows, and its MOBS (creatures with their own
// behaviour). The kit keeps what has been done in `ws.dp` (plain data, made when first wanted so old saves load),
// puts the rows on the notepad, and wraps the planet so everything works through the same target/use/tick calls.
//
// A thing: { id, kind, x, y, name, text, again, after, need, gives, hold, torch, reach, chain }
//   after   ids that must be done first (until then E gives the `locked` hint and does nothing)
//   need    { item: n }  taken from the crew's pooled bag when the thing is done
//   gives   { item: n }  put in the bag
//   hold    ticks of holding E (a dig, a long reading)
//   kind    'npc' may be talked to again after it is done; the rest are used once
// Coordinates are the planet's own (unmirrored); def.Y(ws, y) turns a y into where it really lies on this ship.

const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
export { say, tell };

export const dp = ws => (ws.dp ??= { done: {}, have: {}, prog: {}, seen: {}, mob: {}, dead: {}, ev: {} });
export const fresh = () => ({ done: {}, have: {}, prog: {}, seen: {}, mob: {}, dead: {}, ev: {} });
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

export const isReady = (ws, t) => {
  const d = dp(ws);
  return !d.done[t.id] && (t.after ?? []).every(a => d.done[a]) && (t.when?.(ws) ?? true);
};
export const missing = (ws, t) => Object.entries(t.need ?? {}).find(([k, n]) => (dp(ws).have[k] ?? 0) < n);
export const placeOf = (def, ws, t) => [t.x, def.Y ? def.Y(ws, t.y) : t.y];

/** What E would use from here: { id, x, y, d, thing }, nearest first. */
export function reachOf(def, ws, player) {
  const d = dp(ws);
  let best = null;
  for (const t of def.things) {
    const over = d.done[t.id];
    if (over && t.kind !== 'npc') continue;
    if (t.hidden?.(ws)) continue;
    const [x, y] = placeOf(def, ws, t), r = dist(player.x, player.y, x, y);
    if (r < (t.reach ?? 70) && (!best || (best.over && !over) || (best.over === !!over && r < best.d))) best = { id: t.id, x, y, d: r, thing: t, over: !!over };
  }
  return best;
}

export function finish(def, state, ws, player, t) {
  const d = dp(ws);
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
  const d = dp(ws);
  if (d.done[t.id]) return tell(player, ...(t.again ?? t.text ?? ['...']));
  if ((t.after ?? []).some(a => !d.done[a]) || (t.when && !t.when(ws))) return tell(player, ...(t.locked ?? ['NOT YET. COME BACK WHEN YOU HAVE DONE MORE.']));
  if (t.torch && !player.torch) return say(player, t.torchText ?? 'YOU NEED A LIT TORCH FOR THIS.');
  const short = missing(ws, t);
  if (short) return tell(player, ...(t.short ?? [`${t.name ?? 'THIS'}: IT NEEDS ${short[1]} ${def.items[short[0]] ?? short[0].toUpperCase()}. YOU HAVE ${d.have[short[0]] ?? 0}.`]));
  if (t.check && !t.check(ws, player)) return say(player, t.checkText ?? 'NOT YET.');
  if (t.hold) return say(player, 'HOLD E');
  finish(def, state, ws, player, t);
}

// ---- mobs ----

export function mobsNear(def, ws, out) {
  const d = dp(ws);
  for (const m of def.mobs ?? []) {
    if (d.dead[m.id]) continue;
    const hx = m.x, hy = def.Y ? def.Y(ws, m.y) : m.y;
    let near = null, nd = Infinity;
    for (const p of out) { const r = dist(p.x, p.y, hx, hy); if (r < nd) { near = p; nd = r; } }
    const live = d.mob[m.id];
    if (!live) { if (nd < (def.wake ?? 1200)) d.mob[m.id] = { x: hx, y: hy, hx, hy, vx: 0, vy: 0, t: 0, s: 'idle', c: 0 }; continue; }
    if (nd >= 1700) { delete d.mob[m.id]; continue; }
    live.t++;
    def.ai?.[m.kind]?.(ws, live, m, near, dist(near.x, near.y, live.x, live.y), out);
  }
}

/** A creature's touch: sets the player back a little and holds them still for `ticks`. */
export function hurt(def, ws, player, fx, fy, ticks = 30, knock = 34) {
  if (player.dpHit > 0 || player.hover?.on || player.untouched) return false;
  player.dpHit = 55;
  player.zapped = (player.zapped ?? 0) + 1;
  player.frozen = Math.max(player.frozen ?? 0, ticks);
  const dx = player.x - fx, dy = player.y - fy, l = Math.max(1, Math.hypot(dx, dy));
  const x = player.x + dx / l * knock, y = player.y + dy / l * knock;
  if (!def.solidAt?.(ws, x, y, player)) Object.assign(player, { x, y });
  return true;
}

// ---- the wrapper ----

export const regionAt = (def, x, y) => def.regions.findIndex(r => x >= r.box[0] && x < r.box[2] && y >= r.box[1] && y < r.box[3]);

export function rowsOf(def, ws) {
  const d = dp(ws), rows = [];
  for (const c of def.chains) {
    const ids = c.ids ?? def.things.filter(t => t.chain === c.id).map(t => t.id), n = ids.filter(i => d.done[i]).length;
    rows.push([`${c.name} (${n}/${ids.length})`, n >= ids.length, true]);
  }
  const seen = def.regions.filter((r, i) => d.seen[i]).length;
  rows.push([`NEW LANDS: ${seen}/${def.regions.length} VISITED`, seen >= def.regions.length, true]);
  return rows;
}

export function withDeep(def) {
  return spec => {
    const deepOf = (ws, player) => reachOf(def, ws, player);
    return {
      ...spec,
      mapW: def.mapW,
      mapH: def.mapH,
      create: state => ({ ...spec.create(state), dp: fresh() }),
      solid: (ws, x, y, player) => spec.solid(ws, x, y, player) || def.solid?.(ws, x, y, player) === true,
      walked(state, ws, player) {
        spec.walked?.(state, ws, player);
        if (player.dpHit > 0) player.dpHit--;
        const i = regionAt(def, player.x, def.Y ? def.Y(ws, player.y) : player.y), d = dp(ws);
        if (i >= 0 && !d.seen[i]) { d.seen[i] = true; say(player, def.regions[i].name); }
        def.walked?.(state, ws, player);
      },
      tick(state, ws, out) {
        spec.tick?.(state, ws, out);
        if (out.length === 0) return;
        mobsNear(def, ws, out);
        def.tick?.(state, ws, out);
        for (const p of out) { // holding E on a long job
          if (!p.keys?.e) continue;
          const t = deepOf(ws, p)?.thing;
          if (!t?.hold || !isReady(ws, t) || missing(ws, t) || (t.torch && !p.torch) || (t.check && !t.check(ws, p))) continue;
          const d = dp(ws);
          d.prog[t.id] = (d.prog[t.id] ?? 0) + 1;
          if (d.prog[t.id] >= t.hold) { delete d.prog[t.id]; finish(def, state, ws, p, t); }
        }
      },
      target(state, ws, player) {
        const mine = deepOf(ws, player), own = spec.target?.(state, ws, player) ?? null;
        if (!mine) return own;
        if (own && own.d !== undefined && own.d < mine.d) return own;
        return mine;
      },
      use(state, ws, player) {
        const mine = deepOf(ws, player), own = spec.target?.(state, ws, player) ?? null;
        if (own && (!mine || (own.d !== undefined && own.d < mine.d))) return spec.use(state, ws, player);
        if (mine) return useThing(def, state, ws, player, mine.thing);
        return spec.use(state, ws, player);
      },
      command(state, ws, player, c) {
        return def.command?.(state, ws, player, c) || (spec.command?.(state, ws, player, c) ?? false);
      },
      objectives: (ws, viewer, clock) => [...spec.objectives(ws, viewer, clock), ...rowsOf(def, ws)],
      music: (ws, player) => def.music?.(ws, player) ?? spec.music?.(ws, player),
      speed: (ws, player) => (def.speed?.(ws, player) ?? 1) * (spec.speed?.(ws, player) ?? 1),
    };
  };
}

// ---- auto play ----

/** Does everything the kit holds, nearest first (things whose `after` is done), then the planet's own tasks, then every land. */
export function* deepJob(h, def) {
  const ws = h.ws, skip = new Set(), tries = {};
  for (let guard = 0; guard < 900; guard++) {
    const d = dp(ws);
    let did = false;
    for (const task of def.bot ?? []) if (yield* task(h, def)) did = true;
    if (did) continue;
    const pending = def.things.filter(t => !d.done[t.id] && !t.noBot && !skip.has(t.id));
    if (!pending.length) break;
    const list = pending.filter(t => isReady(ws, t) && !missing(ws, t) && !t.hidden?.(ws));
    if (!list.length) break;
    list.sort((a, b) => dist(h.me.x, h.me.y, ...placeOf(def, ws, a)) - dist(h.me.x, h.me.y, ...placeOf(def, ws, b)));
    const t = list[0], [x, y] = placeOf(def, ws, t);
    tries[t.id] = (tries[t.id] ?? 0) + 1;
    if (tries[t.id] > 4) { skip.add(t.id); continue; }
    if (t.bot) { yield* t.bot(h, t, def); continue; }
    const at = { x, y: y + (t.stand ?? 0) }, close = Math.min(40, (t.reach ?? 70) * 0.5);
    if (t.torch && !h.me.torch) yield* def.getTorch?.(h);
    yield* (def.far ? def.far(h, at, close) : h.far(at, close));
    if (t.hold) yield* h.work(at, close, () => dp(ws).done[t.id], t.hold + 160);
    else yield* h.use();
    yield* h.wait(6);
  }
  for (let i = 0; i < def.regions.length; i++) {
    const r = def.regions[i];
    for (const [ax, ay] of r.stops ?? [[(r.box[0] + r.box[2]) / 2, (r.box[1] + r.box[3]) / 2]]) {
      if (dp(ws).seen[i]) break;
      yield* (def.far ? def.far(h, { x: ax, y: def.Y ? def.Y(ws, ay) : ay }, 160) : h.far({ x: ax, y: def.Y ? def.Y(ws, ay) : ay }, 160, () => dp(ws).seen[i]));
    }
  }
}

// ---- mazes (shared): a perfect maze from a fixed seed, thin walls, openings cut where the planet wants them ----

import { JavaRandom } from './rng.js';

/** { v, h, cols, rows }: v[row][c] is the wall left of square c, h[row][c] the wall above square (c, row). `open` is a list of ['v'|'h', row, c]. */
export function makeMaze(seed, cols, rows, from, open = []) {
  const r = new JavaRandom(seed);
  const v = Array.from({ length: rows }, () => Array(cols + 1).fill(true));
  const h = Array.from({ length: rows + 1 }, () => Array(cols).fill(true));
  const seen = Array.from({ length: rows }, () => Array(cols).fill(false));
  const stack = [[from[0], from[1]]];
  seen[from[1]][from[0]] = true;
  while (stack.length) {
    const [c, w] = stack[stack.length - 1];
    const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [c + a, w + b, a, b]).filter(([a, b]) => a >= 0 && b >= 0 && a < cols && b < rows && !seen[b][a]);
    if (!opts.length) { stack.pop(); continue; }
    const [a, b, dc, dr] = opts[r.nextInt(opts.length)];
    if (dc === 1) v[w][c + 1] = false; else if (dc === -1) v[w][c] = false; else if (dr === 1) h[w + 1][c] = false; else h[w][c] = false;
    seen[b][a] = true;
    stack.push([a, b]);
  }
  for (const [k, row, c] of open) (k === 'v' ? v : h)[row][c] = false;
  return { v, h, cols, rows };
}

/** Is the point in a wall of this maze, whose top-left corner is (ox, oy)? */
export function mazeHit(m, ox, oy, cell, half, x, y) {
  const { cols, rows } = m;
  if (x < ox - half || x > ox + cols * cell + half || y < oy - half || y > oy + rows * cell + half) return false;
  const fx = (x - ox) / cell, fy = (y - oy) / cell, c = Math.round(fx), r = Math.round(fy);
  const nearV = Math.abs(x - (ox + c * cell)) < half, nearH = Math.abs(y - (oy + r * cell)) < half;
  if (!nearV && !nearH) return false;
  if (nearV && nearH) return !!(m.v[r - 1]?.[c] || m.v[r]?.[c] || m.h[r]?.[c - 1] || m.h[r]?.[c]);
  if (nearV) return !!m.v[Math.min(rows - 1, Math.max(0, Math.floor(fy)))]?.[c];
  return !!m.h[r]?.[Math.min(cols - 1, Math.max(0, Math.floor(fx)))];
}