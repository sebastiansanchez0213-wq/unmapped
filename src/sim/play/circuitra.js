// CIRCUITRA: the terminal, the grounding rod and the circuit tiles, the data shards, the antenna's pads, ROOT;
// then six bugs, two in each part of the land, a look at every node, and last the bug in the vault.

import { PLACE, at, grid, simonPad, isSea, rot, GW, GH, GT, areaOf, tally } from '../circuitra.js';
import { vault } from './extras.js';

const SIDES = [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]]; // dx, dy, bit, the neighbour's bit

/** The turn each tile on some wire from IN to OUT needs, or null. */
function solve(tiles) {
  const seen = new Set(), turns = new Map();
  const visit = (i, from) => {
    const x = i % GW, y = Math.trunc(i / GW);
    seen.add(i);
    for (let k = 0, mask = tiles[i]; k < 4; k++, mask = rot(mask)) {
      if (!(mask & from)) continue;
      turns.set(i, k);
      if (i === GW + GW - 1 && (mask & 2)) return true;
      for (const [dx, dy, bit, back] of SIDES) {
        const nx = x + dx, ny = y + dy, j = ny * GW + nx;
        if (bit === from || !(mask & bit) || nx < 0 || ny < 0 || nx >= GW || ny >= GH || seen.has(j)) continue;
        if (visit(j, back)) return true;
      }
    }
    seen.delete(i);
    turns.delete(i);
    return false;
  };
  return visit(GW, 8) ? turns : null;
}

const spot = (ws, p, dy = 30) => { const [x, y] = at(ws, p); return { x, y: y + dy }; };

/** A long walk, and E. */
function* reach(h, to, r) { yield* h.far(to, r); yield* h.use(); }

export function* circuitra(h) {
  const ws = h.ws;
  h.never = (x, y) => isSea(ws, x, y);
  const pickup = what => ws.pickups.find(p => p.what === what && !p.taken);
  for (let tries = 0; !ws.talked && tries < 6; tries++) yield* h.go(spot(ws, PLACE.term, 30), 40);
  for (let tries = 0; !ws.coreOn && !ws.rod && tries < 6; tries++) yield* h.go(pickup('rod'), 40);
  for (let tries = 0; !ws.coreOn && tries < 6; tries++) {
    const turns = solve(ws.tiles);
    if (!turns) break;
    const [gx, gy] = grid(ws);
    for (const [i, k] of turns) {
      if (!k || ws.coreOn) continue;
      yield* h.walk({ x: gx + (i % GW) * GT + GT / 2, y: gy + Math.trunc(i / GW) * GT + GT / 2 }, 12);
      for (let n = 0; n < k && !ws.coreOn; n++) yield* h.use();
    }
    // already right? one full turn of the last tile makes the machine look again
    if (!ws.coreOn) {
      yield* h.walk({ x: gx + (GW - 1) * GT + GT / 2, y: gy + GT + GT / 2 }, 12);
      for (let n = 0; n < 4 && !ws.coreOn; n++) yield* h.use();
    }
  }
  for (let tries = 0; !ws.memOn && ws.shards < 3 && tries < 12; tries++) yield* reach(h, pickup('shard'), 40);
  for (let tries = 0; !ws.memOn && tries < 6; tries++) yield* reach(h, spot(ws, PLACE.mem), 80);
  for (let tries = 0; !ws.antOn && tries < 6; tries++) {
    const [x0, y0] = simonPad(ws, 0), [x3, y3] = simonPad(ws, 3);
    const middle = { x: (x0 + x3) / 2, y: (y0 + y3) / 2 };
    if (!ws.simon) yield* reach(h, spot(ws, PLACE.ant), 80);
    yield* h.walk(middle, 8);
    for (let t = 0; t < 6000 && ws.simon && !ws.antOn; t++) {
      const s = ws.simon;
      if (s.in < 0) { yield* h.wait(1); continue; } // watching
      const [px, py] = simonPad(ws, s.seq[s.in]), before = `${s.round} ${s.in}`;
      // along the gap between the pads first, then onto the one wanted, and back off it
      yield* h.walk({ x: px, y: middle.y }, 6);
      yield* h.walk({ x: px, y: py }, 22, () => !ws.simon || `${ws.simon.round} ${ws.simon.in}` !== before);
      yield* h.walk({ x: px, y: middle.y }, 6);
      yield* h.walk(middle, 8);
    }
  }
  for (let tries = 0; !ws.rebooted && tries < 6; tries++) {
    yield* reach(h, spot(ws, PLACE.cpu, 50), 40);
    for (let t = 0; t < 400 && ws.boot; t++) yield* h.wait(1);
    yield* h.answer(0); // set ROOT free
  }
  yield* h.answer(0);
  for (let tries = 0; ws.debugged < 6 && tries < 40; tries++) {
    const alive = ws.bugs.filter(b => !b.dead && tally(ws)[areaOf(b.hx)] < 2);
    if (!alive.length) { yield* h.wait(300); continue; }
    const bug = h.closest(alive), before = ws.debugged;
    yield* h.far({ x: bug.hx, y: bug.hy }, 260, () => bug.dead > 0);
    yield* h.walk(() => bug, 200, () => bug.dead > 0);
    yield* h.chase(() => bug, 30, () => bug.dead > 0 || ws.debugged > before, 400);
    yield* h.use();
  }
  for (let k = 0; k < 5; k++) if (!ws.seen[k]) yield* h.far(spot(ws, Object.values(PLACE)[k], 120), 120, () => ws.seen[k]);
  if (h.state.auto) yield* vault(h); // (a game on the screen: your alien at work leaves that one to you)
  h.never = null;
}