// THE SHAPE OF THE CLOUD CITY (web only): one man-made platform in the sky, cut through by crooked alleys that
// join five districts, with a sewer underneath and, under a loose hatch down there, the engine layer that holds the
// whole city up. No drawing, no input.

export const MW = 14400, MH = 12400;
export const CELL = 12;
export const PAD = { x: 7200, y: 11250 };
export const PLAZA = { x: 6600, y: 10850, w: 1200, h: 650 }; // where the airship puts you off
export const hash = (a, b) => { const h = Math.imul(a * 374761393 + b * 668265263, 1274126177); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };

export const HULL = [[2200, 700], [12200, 700], [13800, 2600], [13800, 9800], [12200, 11700], [2200, 11700], [600, 9800], [600, 2600]];
const inside = (P, x, y) => { let on = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) on = !on; } return on; };
export const onHull = (x, y) => inside(HULL, x, y);
const wellIn = (x, y, m) => onHull(x - m, y - m) && onHull(x + m, y - m) && onHull(x - m, y + m) && onHull(x + m, y + m);

export const QUARTERS = ['THE SHOPPING WARRENS', 'THE MIST GARDENS', 'THE BATTLE DISTRICT', 'THE HOUSING TERRACES', 'THE SPIRES'];
export function quarterAt(x, y) {
  if (y > 9000 && x > 3600 && x < 10800) return 3;
  if (x < 4400) return 1;
  if (x > 10000) return 2;
  return y < 3900 ? 4 : 0;
}

/** The open squares, one to a district, each with something tall in it. */
export const SQUARES = [{ x: 6300, y: 6000, w: 1800, h: 1200 }, { x: 1700, y: 5600, w: 1800, h: 1200 }, { x: 10900, y: 5600, w: 1800, h: 1200 },
  { x: 6300, y: 9000, w: 1800, h: 900 }, { x: 6400, y: 1600, w: 1600, h: 1100 }].map((s, q) => ({ ...s, q }));
export const LANDMARKS = SQUARES.map(s => ({ x: s.x + s.w / 2, y: Math.round(s.y + s.h / 2 + 40), q: s.q, art: [6, 3, 9, 10, 11][s.q] }));
export const FORECOURT = { x: 6400, y: 4100, w: 1600, h: 640 };
export const EXCHANGE = { x: 7200, y: 4500 };
const OPENINGS = [...SQUARES, FORECOURT, PLAZA];

/** The alleys: a loose web of crossings, joined so that everywhere can be reached, each way between them crooked. */
export const ALLEYS = (() => {
  const nodes = new Map(), key = (i, j) => i * 100 + j;
  for (let i = 0; i < 13; i++) for (let j = 0; j < 12; j++) {
    const x = Math.round(1100 + i * 1020 + (hash(i, j + 11) - 0.5) * 560), y = Math.round(1200 + j * 900 + (hash(j, i + 23) - 0.5) * 480);
    if (wellIn(x, y, 260)) nodes.set(key(i, j), { i, j, x, y });
  }
  const links = [], seen = new Set(), next = n => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => nodes.get(key(n.i + a, n.j + b))).filter(Boolean);
  const stack = [nodes.values().next().value];
  seen.add(stack[0]);
  for (let step = 0; stack.length; step++) {
    const n = stack[stack.length - 1], free = next(n).filter(m => !seen.has(m));
    if (!free.length) { stack.pop(); continue; }
    const m = free[Math.floor(hash(step, n.i * 31 + n.j) * free.length)];
    seen.add(m); links.push([n, m]); stack.push(m);
  }
  let k = 0;
  for (const n of nodes.values()) for (const m of next(n)) {
    if ((m.i > n.i || m.j > n.j) && !links.some(([a, b]) => (a === n && b === m) || (a === m && b === n)) && hash(k++, 91) < 0.24) links.push([n, m]);
  }
  // the squares, the Exchange's forecourt and the landing are each led into from the nearest crossings
  for (const s of OPENINGS) {
    const c = { x: s.x + s.w / 2, y: s.y + s.h / 2 };
    [...nodes.values()].sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y)).slice(0, 2).forEach(n => links.push([c, n]));
  }
  return links.map(([a, b], e) => {
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, ux = -dy / len, uy = dx / len;
    const bend = (f, o) => ({ x: Math.round(a.x + dx * f + ux * o), y: Math.round(a.y + dy * f + uy * o) });
    const pts = [a, bend(0.3, (hash(e, 5) - 0.5) * 520), bend(0.68, (hash(e, 6) - 0.5) * 520), b];
    return { pts, half: 92 + Math.floor(hash(e, 7) * 44) };
  });
})();

const GW = MW / CELL, GH = Math.ceil(MH / CELL);
/** Fills a grid with everything within `half` of the line from a to b. */
function stroke(g, gw, gh, a, b, half, keep) {
  const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1;
  for (let j = Math.max(0, Math.floor((Math.min(a.y, b.y) - half) / CELL)); j <= Math.min(gh - 1, Math.floor((Math.max(a.y, b.y) + half) / CELL)); j++) {
    for (let i = Math.max(0, Math.floor((Math.min(a.x, b.x) - half) / CELL)); i <= Math.min(gw - 1, Math.floor((Math.max(a.x, b.x) + half) / CELL)); i++) {
      const x = i * CELL + CELL / 2, y = j * CELL + CELL / 2, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / l2));
      if (Math.hypot(x - a.x - dx * t, y - a.y - dy * t) < half && (!keep || keep(x, y))) g[j * gw + i] = 1;
    }
  }
}
const OPEN = (() => {
  const g = new Uint8Array(GW * GH), kept = (x, y) => wellIn(x, y, 110);
  for (const { pts, half } of ALLEYS) for (let n = 1; n < pts.length; n++) stroke(g, GW, GH, pts[n - 1], pts[n], half, kept);
  for (const s of OPENINGS) {
    for (let y = s.y; y < s.y + s.h; y += CELL) for (let x = s.x; x < s.x + s.w; x += CELL) {
      const a = x - s.x, b = y - s.y;
      if (Math.min(a, s.w - a) + Math.min(b, s.h - b) >= 180) g[Math.floor(y / CELL) * GW + Math.floor(x / CELL)] = 1;
    }
  }
  return g;
})();
export const open = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && OPEN[Math.floor(y / CELL) * GW + Math.floor(x / CELL)] === 1;
/** The nearest bit of street to stand on. */
export function nearestOpen(x, y) {
  for (let r = 0; r < 3000; r += 24) for (let k = 0, n = Math.max(1, Math.round(r / 12)); k < n; k++) {
    const a = k / n * Math.PI * 2, px = Math.round(x + Math.cos(a) * r), py = Math.round(y + Math.sin(a) * r);
    if (open(px, py)) return { x: px, y: py };
  }
  return { x: PAD.x, y: PAD.y };
}

/** Flat stretches of wall that look down on a street: (x, y) is the foot of the wall. Doors and shops go on these. */
export const FRONTS = (() => {
  const out = [];
  const foot = (x, y) => { // the wall's foot above (x, y), or null if the street runs on too far
    for (let d = 0; d <= 96; d += CELL) if (!open(x, y - d)) return y - d + CELL;
    return null;
  };
  for (let y = 612; y < MH - 600; y += CELL * 3) for (let x = 700; x < MW - 700; x += 48) {
    if (!open(x, y) || open(x, y - CELL)) continue;
    const feet = [-60, -30, 0, 30, 60].map(d => foot(x + d, y));
    if (feet.some(f => f === null)) continue;
    const top = Math.min(...feet), base = Math.max(...feet);
    if (base - top > 36 || [-60, 0, 60].some(d => open(x + d, top - 60) || open(x + d, top - 120))) continue;
    if (!onHull(x, top - 160) || out.some(f => Math.abs(f.x - x) < 156 && Math.abs(f.y - base) < 180)) continue;
    out.push({ x, y: base });
  }
  return out;
})();

/** The alleys as points every 10 along the way, for the crowd and for things set out along them. */
export const RUNS = ALLEYS.map(({ pts, half }) => {
  const line = [];
  for (let n = 1; n < pts.length; n++) {
    const a = pts[n - 1], b = pts[n], len = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / len, uy = (b.y - a.y) / len;
    for (let s = 0; s < len; s += 10) line.push([Math.round(a.x + ux * s), Math.round(a.y + uy * s), ux, uy]);
  }
  return Object.assign(line, { half });
});

// ---- under the streets ----
export const SEWER = { x: 1000, y: 20000, w: 4608, h: 3060 };
export const ENGINE = { x: 9000, y: 20000, w: 2400, h: 1800 };
/** Which floor of the city a point is on: 0 the streets, 1 the sewer, 2 the engine layer. */
export const underOf = (x, y) => (y < SEWER.y - 1500 || y > SEWER.y + 6000 ? 0 : x >= ENGINE.x - 1500 && x < ENGINE.x + 4000 ? 2 : x < ENGINE.x - 1500 ? 1 : 0);
export const SEWER_RUNS = [[[24, 36], [24, 70], [74, 70], [74, 122], [130, 122], [130, 78], [178, 78], [178, 130], [236, 130], [236, 90]],
  [[130, 78], [130, 34], [204, 34]], [[74, 122], [40, 148], [14, 148]]].map(r => r.map(([x, y]) => ({ x: x * 18, y: y * 18 })));
export const SEWER_HALF = 150;
const SW = Math.ceil(SEWER.w / CELL), SH = Math.ceil(SEWER.h / CELL);
const PIPES = (() => {
  const g = new Uint8Array(SW * SH);
  for (const r of SEWER_RUNS) for (let n = 1; n < r.length; n++) stroke(g, SW, SH, r[n - 1], r[n], SEWER_HALF);
  return g;
})();
export const sewerOpen = (x, y) => { const i = Math.floor((x - SEWER.x) / CELL), j = Math.floor((y - SEWER.y) / CELL); return i >= 0 && j >= 0 && i < SW && j < SH && PIPES[j * SW + i] === 1; };
/** The four engines and the core of the engine layer, from its corner: [x, y, how wide from the middle]. */
export const ENGINES = [[360, 360, 260], [2040, 360, 260], [360, 1440, 260], [2040, 1440, 260]];
export const CORE = [1200, 800, 370];
export function engineOpen(x, y) {
  const a = x - ENGINE.x, b = y - ENGINE.y;
  return a > 40 && b > 90 && a < ENGINE.w - 40 && b < ENGINE.h - 30 && ![...ENGINES, CORE].some(([cx, cy, r]) => Math.abs(a - cx) < r && Math.abs(b - cy) < r && Math.abs(a - cx) + Math.abs(b - cy) < r * 1.42);
}

/** Hatches in the streets, one in each of three districts. */
export const HATCHES = [[5600, 6900], [2800, 7600], [11400, 4200]].map(([x, y]) => nearestOpen(x, y));
export const SEWER_LADDER = { x: SEWER.x + 24 * 18, y: SEWER.y + 40 * 18 };
export const SEWER_HATCH = { x: SEWER.x + 202 * 18, y: SEWER.y + 34 * 18 };
export const ENGINE_LADDER = { x: ENGINE.x + 1200, y: ENGINE.y + ENGINE.h - 70 };
export const ENGINE_DESK = { x: ENGINE.x + 1200, y: ENGINE.y + 1240 };
