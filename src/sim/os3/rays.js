// Wild rays. They lie about the land, brown as the dirt, and crawl like turtles; in the water they swim. Walk up to one
// and press E to tame it, E again to ride it. Only on its back can you cross the sea.

import * as M from './map.js';

const CW = 760, CH = 660;
const lot = (x, y, n) => { const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453; return v - Math.floor(v); };
const say = (p, text) => { p.notice = text; p.noticeId++; };

const homes = new Map();
/** The ray that lives in this patch of the world, if one does. Always the same one, so none ever pops into view. */
function home(gx, gy) {
  const id = `${gx},${gy}`;
  let h = homes.get(id);
  if (h !== undefined) return h;
  const x = (gx + 0.2 + lot(gx, gy, 12) * 0.6) * CW, y = (gy + 0.2 + lot(gx, gy, 13) * 0.6) * CH, d = M.coast(x, y);
  const odds = d > 0 && d < 900 ? 0.6 : d < 0 ? 0.1 : d < 3500 ? 0.2 : 0.06; // they like the beach best
  h = x > 300 && y > 300 && lot(gx, gy, 11) < odds && !M.townAt(x, y) && !M.inRooms(y) ? { id, x, y, seed: lot(gx, gy, 14) * 100 } : null;
  homes.set(id, h);
  return h;
}

/** Which of the 24 pictures faces this way. */
const heading = (dx, dy) => (Math.round(Math.atan2(dy, dx) / (Math.PI / 12)) + 24) % 24;

/** Where a wild ray has crawled to by now: a slow amble round its patch. */
function wandered(h, clock) {
  const at = t => { const a = t / 900 + h.seed; return [h.x + Math.sin(a) * 110 + Math.sin(a * 2.3) * 30, h.y + Math.cos(a * 0.8) * 70]; };
  const [x, y] = at(clock), [nx, ny] = at(clock + 20);
  return { id: h.id, x: Math.round(x), y: Math.round(y), k: heading(nx - x, ny - y) };
}

/** Every wild ray within `r` of a spot. */
export function wild(ws, x, y, r) {
  const found = [];
  for (let gy = Math.floor((y - r) / CH) - 1; gy <= (y + r) / CH + 1; gy++) for (let gx = Math.floor((x - r) / CW) - 1; gx <= (x + r) / CW + 1; gx++) {
    const h = home(gx, gy);
    if (h) found.push(h);
  }
  return [...found, ...(ws.extraRays ?? [])].filter(h => !ws.tamedRays?.includes(h.id)).map(h => wandered(h, ws.clock ?? 0))
    .filter(q => Math.hypot(q.x - x, q.y - y) < r);
}

/** The closest one on dry ground, for the notepad's arrow. */
export function nearest(ws, x, y) {
  for (const r of [900, 2500, 6000]) {
    const dry = wild(ws, x, y, r).filter(q => M.terrain(q.x, q.y) !== M.ACID).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
    if (dry.length) return dry[0];
  }
  return null;
}

/** What E would do with a ray here. */
export function reach(ws, p) {
  if (ws.riding === p.id) return { what: 'dismount', x: p.x, y: p.y };
  if (ws.ray && Math.hypot(ws.ray.x - p.x, ws.ray.y - p.y) < 100) return { what: 'ride', x: ws.ray.x, y: ws.ray.y };
  if (ws.mount) return null;
  const q = wild(ws, p.x, p.y, 95)[0];
  return q ? { what: 'tame', id: q.id, x: q.x, y: q.y, k: q.k } : null;
}

export function use(ws, p, t) {
  if (t.what === 'tame') {
    (ws.tamedRays ??= []).push(t.id);
    ws.mount = true;
    ws.ray = { x: t.x, y: t.y, k: t.k };
    return say(p, 'IT BLINKS AT YOU, SLOWLY... IT IS YOURS. PRESS E AGAIN TO RIDE');
  }
  if (t.what === 'ride') {
    ws.riding = p.id;
    ws.rode = true;
    Object.assign(p, { x: ws.ray.x, y: ws.ray.y });
    delete p.drift;
    return say(p, 'RIDING! IT FLIES THROUGH WATER AND PLODS ON LAND. E TO GET OFF');
  }
  // off: onto the nearest dry footing, if there is any within a hop
  if (M.townAt(p.x, p.y)?.water) return say(p, 'TIE UP AT A POST TO GO ASHORE');
  for (let r = 0; r <= 100; r += 20) for (let a = 0; a < 6.28; a += 0.5) {
    const x = Math.round(p.x + Math.cos(a) * r), y = Math.round(p.y + Math.sin(a) * r);
    if (M.terrain(x, y) === M.ACID || M.blocked(x, y, () => true, false)) continue;
    ws.riding = null;
    ws.ray.x = p.x; ws.ray.y = p.y;
    Object.assign(p, { x, y });
    delete p.drift;
    return;
  }
  say(p, 'NOWHERE TO STAND HERE. GET TO A BEACH OR A PIER');
}

/**
 * Steering a ray. It is an animal, not a boat: it swims in wing strokes, surging on each downstroke and gliding between
 * them, leans round into its turns, and drifts on when you let it be. On land your tamed one can barely drag itself
 * along, a heave at a time. In a water town you are on a smaller, nimbler one whenever you are out on the water.
 */
export function drive(ws, p, kx, ky, solid) {
  const tamed = ws.riding === p.id, water = M.terrain(p.x, p.y) === M.ACID;
  if (!tamed && !(water && M.lagoon(p.x, p.y) && !p.hover?.on && !ws.fight)) { delete p.swim; return false; }
  const want = p.aim ?? (kx || ky ? Math.atan2(ky, kx) : null); // the mouse can point it any way at all; keys give you eight
  const ray = tamed ? (ws.ray ??= { x: p.x, y: p.y, k: 6 }) : (p.swim ??= { h: want ?? Math.PI / 2, v: want === null ? 0 : 1.6 });
  ray.h ??= Math.PI / 2;
  ray.v ??= 0;
  ray.f = ((ray.f ?? 0) + (want !== null ? 0.085 + Math.abs(ray.v) * 0.006 : 0.035)) % (Math.PI * 4); // beating hard, or just idling
  let turn = 0;
  if (want !== null) turn = Math.atan2(Math.sin(want - ray.h), Math.cos(want - ray.h));
  ray.bank = (ray.bank ?? 0) + (Math.max(-1, Math.min(1, turn * 1.4)) - (ray.bank ?? 0)) * 0.07;
  if (water) {
    const quick = tamed ? 0.038 : 0.058, stroke = Math.max(0, Math.sin(ray.f));
    ray.h += Math.max(-quick, Math.min(quick, turn * 0.09)) * (ray.v > 5 ? 0.75 : 1); // eases into the turn, wider when fast
    if (want !== null) ray.v += (tamed ? 0.085 : 0.075) * (0.25 + stroke * 2.35) * Math.max(0.15, Math.cos(turn)); // the push is in the stroke
    ray.v = Math.min(tamed ? 9 : 5.2, ray.v * (want !== null ? 0.986 : 0.978));
  } else {
    if (want !== null) ray.h += Math.max(-0.03, Math.min(0.03, turn));
    ray.v = want !== null && Math.sin(ws.clock / 11) > 0.35 ? 0.9 : 0; // heave... and rest
  }
  const x = p.x + Math.cos(ray.h) * ray.v, y = p.y + Math.sin(ray.h) * ray.v;
  if (!solid(x, y)) { p.x = x; p.y = y; }
  else if (!solid(x, p.y)) { p.x = x; ray.v *= 0.9; }
  else if (!solid(p.x, y)) { p.y = y; ray.v *= 0.9; }
  else ray.v *= -0.45; // bounced off
  delete p.drift;
  p.moving = Math.abs(ray.v) > 0.2;
  const c = Math.cos(ray.h), s = Math.sin(ray.h);
  p.face = Math.abs(c) > Math.abs(s) ? (c < 0 ? 'left' : 'right') : s < 0 ? 'up' : 'down';
  return true;
}
export function tick(ws, out) {
  if (!ws.mount) return;
  for (const p of out) {
    if (M.inRooms(p.y)) { if (ws.riding === p.id) ws.riding = null; continue; }
    const ray = ws.ray ??= { x: p.x + 90, y: p.y + 20, k: 12 };
    if (ws.riding === p.id) {
      if (ws.fight) { ws.riding = null; continue; }
      if (Math.hypot(p.x - ray.x, p.y - ray.y) > 0.3) ray.k = heading(p.x - ray.x, p.y - ray.y);
      ray.x = p.x; ray.y = p.y;
      continue;
    }
    if (ws.riding || ws.fight) continue;
    const dx = p.x - ray.x, dy = p.y - ray.y, d = Math.hypot(dx, dy);
    if (d > 900) { ray.x = Math.round(p.x - dx / d * 640); ray.y = Math.round(p.y - dy / d * 640); } // it catches up out of sight
    else if (d > 120) {
      const v = M.terrain(ray.x, ray.y) === M.ACID ? 2.6 : 0.55;
      ray.x += dx / d * v; ray.y += dy / d * v; ray.k = heading(dx, dy);
    }
  }
}

/** Admin: one of your own, right beside you; or a wild one to go and tame. */
export function give(ws, p) {
  ws.mount = true;
  ws.riding = null;
  ws.ray = { x: p.x + 80, y: p.y + 10, k: 12 };
}
export function spawn(ws, p) {
  const n = (ws.extraRays ??= []).length;
  ws.extraRays.push({ id: `x${n}`, x: p.x + 130, y: p.y - 70 * Math.cos(0.8 * (ws.clock / 900 + n)), seed: n });
}
export function lose(ws) {
  ws.mount = false;
  ws.ray = null;
  ws.riding = null;
}
