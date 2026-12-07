// FOLDROCK, auto play: a search over (which flaps are folded, which tile you stand on). Walking is a step to a
// neighbouring tile; a lever under your feet is a step that flips one flap (and carries you with it, exactly as the
// world does). It finds the shortest chain of walks and folds to the thing wanted, does the first stretch for real,
// and looks again from wherever it ended up.

import * as F from '../foldrock.js';

const T = F.TILE;
const centre = (c, r) => ({ x: c * T + T / 2, y: r * T + T / 2 });
const cellOf = p => [Math.floor(p.x / T), Math.floor(p.y / T)];
const idx = (m, c, r) => (m * F.ROWS + r) * F.COLS + c;

/** Shortest list of steps from (mask, c, r) to any state `goal(mask, c, r)` accepts, or null. */
export function plan(from, goal) {
  const seen = new Map([[idx(from.mask, from.c, from.r), null]]), queue = [{ ...from, from: null, step: null }];
  for (let qi = 0; qi < queue.length; qi++) {
    const s = queue[qi];
    if (goal(s.mask, s.c, s.r)) { const out = []; for (let n = s; n.step; n = n.from) out.unshift(n.step); return out; }
    const next = (mask, c, r, step) => {
      const k = idx(mask, c, r);
      if (seen.has(k)) return;
      seen.set(k, true);
      queue.push({ mask, c, r, from: s, step });
    };
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (F.walkable(s.mask, s.c + dc, s.r + dr)) next(s.mask, s.c + dc, s.r + dr, { t: 'move', c: s.c + dc, r: s.r + dr });
    for (const lv of F.LEVERS) {
      const p = F.placed(s.mask, lv);
      if (!p || p.c !== s.c || p.r !== s.r) continue;
      const at = centre(s.c, s.r), to = F.carried(s.mask, lv.fold, at.x, at.y);
      if (!to) continue;
      const mask = s.mask ^ (1 << lv.fold), c = Math.floor(to.x / T), r = Math.floor(to.y / T);
      if (F.walkable(mask, c, r)) next(mask, c, r, { t: 'toggle', i: lv.fold });
    }
  }
  return null;
}

/** Get to a state `goal` accepts, then stand at the middle of that tile. */
export function* reach(h, goal, rounds = 24) {
  for (let round = 0; round < rounds; round++) {
    const ws = h.ws, [c, r] = cellOf(h.me);
    if (goal(ws.mask, c, r)) { yield* h.walk(centre(c, r), 14); return true; }
    const path = plan({ mask: ws.mask, c, r }, goal);
    if (!path) return false;
    let i = 0;
    while (i < path.length && path[i].t === 'move') i++;
    if (i > 0) { const last = path[i - 1]; yield* h.walk(centre(last.c, last.r), 14); }
    if (i < path.length) {
      const before = ws.mask;
      yield* h.use();
      if (h.ws.mask === before) { yield* h.wait(10); }
    }
  }
  return false;
}

// the ground you can walk back to the ship from with nothing folded
const FREE = (() => {
  const seen = new Set(), todo = [[24, 29]];
  while (todo.length) {
    const [c, r] = todo.pop(), k = r * F.COLS + c;
    if (seen.has(k) || !F.walkable(0, c, r)) continue;
    seen.add(k);
    todo.push([c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]);
  }
  return seen;
})();
const flatAndFree = (m, c, r) => m === 0 && FREE.has(r * F.COLS + c);
const at = pin =>(m, c, r) => { const p = F.placed(m, pin); return !!p && p.c === c && p.r === r; };
const npc = id => F.NPCS.find(n => n.id === id);
function* touch(h, e, r = 50) { const ok = yield* h.walk(e, r); if (ok) yield* h.use(); return ok; }

function* getScrap(h, e) {
  if (h.ws.got['s' + e.id]) return;
  yield* reach(h, at(e));
}

export function* foldrock(h) {
  const ws = () => h.ws;
  for (let i = 0; i < 3 && !ws().master; i++) yield* touch(h, npc('master'));
  for (let room = 0; room < 4; room++) {
    const pin = F.PINS.find(p => p.room === room);
    for (let tries = 0; tries < 4 && !ws().pins[room]; tries++) {
      if (yield* reach(h, at(pin))) yield* h.use();
    }
  }
  // three scraps from the plaza and the field for the paste
  const near = F.SCRAPS.filter(e => e.layer === 'front' && e.c >= 16 && e.c <= 31 && e.r >= 11);
  for (const e of near) { if (ws().scraps >= 3 || ws().paste > 0) break; yield* getScrap(h, e); }
  for (let i = 0; i < 4 && ws().paste < 1 && !ws().flat; i++) yield* touch(h, npc('gluey'));
  yield* reach(h, flatAndFree);
  for (let i = 0; i < 3 && !ws().flat; i++) yield* touch(h, F.PRESS, 56);
}

/** The optional rows: every scrap, the three creatures, the three notes. */
export function* foldrockAll(h) {
  const ws = () => h.ws;
  for (const e of F.SCRAPS) yield* getScrap(h, e);
  for (let k = 0; k < 3; k++) for (let i = 0; i < 4 && !ws().petted[k]; i++) { if (yield* h.walk(() => F.beastAt(k, ws().t), 46)) yield* h.use(); }
  for (let n = 0; n < 3; n++) {
    for (let i = 0; i < 3 && !ws().notes[n]; i++) {
      const [a, b] = F.NOTES[n];
      if (ws().note !== n) yield* touch(h, npc(a));
      if (ws().note === n) yield* touch(h, npc(b));
    }
  }
  yield* reach(h, flatAndFree); // and home again, with the world flat
}
