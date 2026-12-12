// Finding a way on foot: A* over a grid, four directions, as you walk. No drawing, no input.

const CELL = 32; // the grid step

function push(heap, node) {
  heap.push(node);
  for (let i = heap.length - 1; i > 0;) {
    const up = (i - 1) >> 1;
    if (heap[up][0] <= heap[i][0]) break;
    [heap[up], heap[i]] = [heap[i], heap[up]];
    i = up;
  }
}

function pop(heap) {
  const top = heap[0], last = heap.pop();
  if (heap.length) {
    heap[0] = last;
    for (let i = 0; ;) {
      let low = i;
      for (const k of [2 * i + 1, 2 * i + 2]) if (k < heap.length && heap[k][0] < heap[low][0]) low = k;
      if (low === i) break;
      [heap[low], heap[i]] = [heap[i], heap[low]];
      i = low;
    }
  }
  return top;
}

/** Two straight legs with nothing in the way, or null: open ground needs no searching. */
function openWay(blocked, from, to, avoid, fine) {
  const clear = (a, b) => {
    const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / (fine ? 4 : 16));
    for (let i = 1; i <= steps; i++) {
      const x = a.x + (b.x - a.x) * i / steps, y = a.y + (b.y - a.y) * i / steps;
      if (blocked(x, y) || avoid?.(x, y)) return false;
    }
    return true;
  };
  for (const corner of [{ x: to.x, y: from.y }, { x: from.x, y: to.y }]) {
    if (clear(from, corner) && clear(corner, to)) return [{ x: from.x, y: from.y }, corner, { x: to.x, y: to.y }];
  }
  return null;
}

/**
 * Points to walk through from `from` to within `r` of `to`, or to the closest place that can be reached.
 * `blocked(x, y)` is the ground's own test; `avoid(x, y)` marks ground to go round if there is any way round.
 * `fine` looks more closely, so that a thin wall is not stepped over: for when a first way ran into one.
 */
export function findPath(blocked, from, to, r, limit = 250000, avoid = null, C = CELL, fine = false) {
  if (fine) { // (if looking closely finds no way all the way there, the ordinary look will do)
    const close = search(blocked, from, to, r, limit, avoid, C, true), end = close.at(-1);
    if (end && Math.hypot(end.x - to.x, end.y - to.y) <= r + C) return close;
  }
  return search(blocked, from, to, r, limit, avoid, C, false);
}

/** Is there anything, however thin, between this square of the grid and the next? */
function thin(blocked, x, y, dx, dy, C) {
  for (let d = 4; d < C; d += 4) if (blocked(x * C + dx * d, y * C + dy * d)) return true;
  return false;
}

function search(blocked, from, to, r, limit, avoid, C, fine) {
  const open = openWay(blocked, from, to, avoid, fine);
  if (open) return open;
  const sx = Math.round(from.x / C), sy = Math.round(from.y / C);
  const key = (x, y) => y * 100000 + x;
  const came = new Map([[key(sx, sy), null]]), cost = new Map([[key(sx, sy), 0]]);
  const far = (x, y) => Math.abs(x * C - to.x) + Math.abs(y * C - to.y);
  const heap = [[far(sx, sy), sx, sy]];
  let best = [sx, sy], bestFar = Infinity, looked = 0;
  while (heap.length && looked++ < limit) {
    const [, x, y] = pop(heap);
    const d = Math.hypot(x * C - to.x, y * C - to.y);
    if (d < bestFar) { bestFar = d; best = [x, y]; }
    if (d <= r) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = key(nx, ny), g = cost.get(key(x, y)) + (avoid?.(nx * C, ny * C) ? 40 : 1);
      if (cost.has(k) && cost.get(k) <= g) continue;
      if (blocked(nx * C, ny * C) || blocked((x + dx / 2) * C, (y + dy / 2) * C)) continue;
      if (fine && thin(blocked, x, y, dx, dy, C)) continue;
      cost.set(k, g);
      came.set(k, [x, y]);
      push(heap, [g + far(nx, ny) / C * 1.2, nx, ny]);
    }
  }
  const path = [];
  for (let at = best; at; at = came.get(key(at[0], at[1]))) path.push({ x: at[0] * C, y: at[1] * C });
  return path.reverse();
}
