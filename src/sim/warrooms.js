// Going indoors in AURELIA and CINDERHOLD. Every building with a door has a room of its own, and each city has stairs
// down to caverns under its streets. A room stands far off the east edge of the map, at a place worked out from the
// building's number, so nothing has to be saved: where you are says which room you are in. No drawing, no input.

import { town, standingIn, SIDES, SIZE as BIG } from './warcity.js';

export const ROOMX = 40000;
const STEP_X = 2000, STEP_Y = 1300, ACROSS = 40, FIRE = 400000;

/** Which buildings you can go into, and how big it is inside. */
const SIZE = {
  house: [600, 400], skyisle: [560, 380], barge: [560, 360], spire: [480, 420],
  barracks: [880, 520], library: [880, 560], temple: [960, 600], forge: [920, 560], arena: [1100, 700],
  hive: [1000, 640], conch: [1000, 660], mawhall: [1040, 660], ringtower: [720, 620], landmark: [960, 640], hole: [1500, 900],
};
const rnd = (a, b) => { let n = Math.imul((a | 0) + 7919, 374761393) ^ Math.imul((b | 0) + 104729, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

export const indoors = x => x >= ROOMX - 1000;

/** The room you are standing in: { side, b, x, y, w, h, furniture }, or null. */
export function roomAt(x, y) {
  if (!indoors(x)) return null;
  const side = y >= FIRE - 1000 ? 'down' : 'up', col = Math.floor((x - ROOMX) / STEP_X), row = Math.floor((y - (side === 'down' ? FIRE : 0)) / STEP_Y);
  const b = town(side).list[row * ACROSS + col];
  return b && SIZE[b.kind] ? room(b) : null;
}

const made = new Map();
function room(b) {
  const key = `${b.side}${b.id}`;
  let r = made.get(key);
  if (r) return r;
  const [w, h] = SIZE[b.kind];
  r = { side: b.side, b, w, h, x: ROOMX + (b.id % ACROSS) * STEP_X, y: (b.side === 'down' ? FIRE : 0) + Math.floor(b.id / ACROSS) * STEP_Y, furniture: furnish(b, w, h) };
  made.set(key, r);
  return r;
}

/** What stands in a room, [kind, x, y, w, h] from its top left. The same list is drawn and bumped into. */
function furnish(b, w, h) {
  const out = [], seed = b.id * 7 + (b.side === 'down' ? 3 : 1);
  let n = 0;
  const roll = (a, z) => a + rnd(seed, ++n) * (z - a);
  const clear = (x, y, fw, fh) => !(x < w / 2 + 70 && x + fw > w / 2 - 70 && y + fh > h - 150) && !out.some(([, p, q, a, c]) => x < p + a + 34 && x + fw + 34 > p && y < q + c + 34 && y + fh + 34 > q);
  const scatter = (kinds, count) => {
    for (let i = 0, got = 0; i < 400 && got < count; i++) {
      const [kind, fw, fh] = kinds[Math.floor(roll(0, kinds.length))], x = Math.round(roll(24, w - 24 - fw)), y = Math.round(roll(100, h - 24 - fh));
      if (clear(x, y, fw, fh) && !((kind === 'hearth' || kind === 'bed' && r1) && out.some(o => o[0] === kind))) { out.push([kind, x, y, fw, fh]); got++; }
    }
  };
  if (b.kind === 'hole') { // a street under the street: huts wall to wall along the back, and whatever grows down there
    for (let x = 40, i = 0; x < w - 190; x += 168, i++) out.push(['hut', x, 150 + (i % 2) * 24, 150, 56]);
    for (let x = 90, i = 0; x < w - 190; x += 190, i++) if (x + 130 < w / 2 - 90 || x > w / 2 + 90) out.push(['hut', x, 500 + (i % 3) * 18, 130, 50]);
    out.push(['pool', 80, 660, 360, 120], ['pool', w - 420, 330, 300, 110]);
    scatter([['crystal', 50, 40], ['rock', 70, 46], ['glowcap', 44, 34]], 22);
    return out;
  }
  const r1 = b.kind !== 'barracks'; // one bed to a home, a row of them for soldiers
  const HOMELY = [['bed', 80, 110], ['table', 110, 56], ['stool', 34, 28], ['shelf', 110, 44], ['chest', 64, 40], ['pot', 40, 40], ['hearth', 100, 60], ['plant', 40, 44]];
  const BY = {
    library: [['shelf', 150, 50], ['shelf', 150, 50], ['table', 130, 60], ['stool', 34, 28]], temple: [['pew', 150, 28], ['candles', 40, 50], ['pew', 150, 28]],
    forge: [['hearth', 130, 76], ['anvil', 76, 40], ['pot', 44, 44], ['chest', 70, 42]], barracks: [['bed', 80, 110], ['chest', 64, 40], ['rack', 120, 36]],
    arena: [['rock', 70, 46], ['rack', 120, 36]], hive: [['cell', 90, 70], ['pot', 44, 44], ['bed', 80, 110]], conch: [['pool', 170, 90], ['table', 110, 56], ['glowcap', 44, 34]],
    mawhall: [['table', 160, 62], ['stool', 34, 28], ['stool', 34, 28], ['pot', 50, 50]], ringtower: [['orrery', 90, 70], ['shelf', 110, 44], ['crystal', 50, 40]],
  };
  scatter(BY[b.kind === 'landmark' ? 'temple' : b.kind] ?? HOMELY, Math.round(w * h / 36000) + 1);
  return out;
}

/** Walls and furniture. */
export function solidIn(x, y) {
  const r = roomAt(x, y);
  if (!r) return true;
  const a = x - r.x, c = y - r.y;
  if (a < 14 || a > r.w - 14 || c < 92 || c > r.h - 6) return true;
  return r.furniture.some(([, p, q, fw, fh]) => a > p - 12 && a < p + fw + 12 && c > q - 4 && c < q + fh + 10);
}

const door = b => (b.kind === 'barge' ? [b.x, b.y, 380 * BIG] : b.kind === 'skyisle' ? [b.x, b.y, 90 * BIG] : [b.x, b.y + 10, (b.kind === 'house' || b.kind === 'spire' || b.kind === 'hole' ? 52 : 80) * BIG]);

/** What E would do about a door here: go in, or come back out. */
export function doorAt(p) {
  if (indoors(p.x)) {
    const r = roomAt(p.x, p.y);
    if (!r) return null;
    const x = r.x + r.w / 2, y = r.y + r.h - 6, d = Math.hypot(p.x - x, p.y - y);
    return d < 70 ? { leave: true, r, d, x, y } : null;
  }
  let best = null;
  for (const side of SIDES) for (const b of standingIn(side, p.x - 330, p.y - 330, p.x + 330, p.y + 330)) {
    if (!SIZE[b.kind]) continue;
    let [x, y, reach] = door(b), d = Math.hypot(p.x - x, (p.y - y) * 1.3);
    if (d >= reach && b.kind === 'house' && Math.hypot(Math.max(b.x0 - p.x, 0, p.x - b.x1), Math.max(b.y0 - p.y, 0, p.y - b.y1)) < 34) d = reach - 1; // wedged in: any side of it will do
    if (d < reach && (!best || d / reach < best.d / best.reach)) best = { enter: true, b, x, y, d, reach };
  }
  return best;
}

/** True if E took you through a door. */
export function useDoor(p) {
  const t = doorAt(p);
  if (!t) return false;
  delete p.drift;
  delete p.fly;
  if (t.enter) {
    const r = room(t.b);
    p.back = [Math.round(p.x), Math.round(p.y)];
    Object.assign(p, { x: r.x + r.w / 2, y: r.y + r.h - 40 });
  } else {
    const [x, y] = door(t.r.b);
    const [bx, by] = p.back && Math.hypot(p.back[0] - x, p.back[1] - y) < 600 ? p.back : [x, y + 20];
    Object.assign(p, { x: bx, y: by });
    delete p.back;
  }
  p.safe = [Math.round(p.x), Math.round(p.y)];
  return true;
}
