// Flesheng's small life (Flesheng.Pest): pests that potter about their holes here and there, or burst from cut trees,
// and shove you towards the living ground. (The meat mites that gave this file its name were taken out.) Plain data.

import * as L from './fleshland.js';
import { JavaRandom, nextRandom } from './rng.js';

const REGION_W = 2400, REGION_H = 1600, TICK = 50;
const ACTIVE = 700, ROUSED = 230, LOST = 480;
const tenth = v => Math.round(v * 10) / 10;
const roll = (state, n) => Math.floor(nextRandom(state) * n);
const spotOk = (x, y) => x > 20 && y > 20 && x < L.MW - 20 && y < L.MH - 20
  && !L.isSea(x, y) && !L.isSea(x + 9, y) && !L.isSea(x - 9, y) && !L.isSea(x, y + 9) && !L.isSea(x, y - 9);

const regions = new Map();
/** The holes in one region, four of them, with a pest or two in each: { id, x, y }. The same every visit. */
function region(rx, ry) {
  const key = rx * 1000 + ry;
  let r = regions.get(key);
  if (r) return r;
  const g = new JavaRandom(0x7e57 + key * 7919);
  r = [];
  for (let hole = 0; hole < 4; hole++) {
    for (let a = 0; a < 40; a++) {
      const x = Math.round((rx + g.nextDouble()) * REGION_W), y = Math.round((ry + g.nextDouble()) * REGION_H), two = g.nextInt(2);
      if (!spotOk(x, y) || Math.hypot(x - L.PAD.x, y - L.PAD.y) < 600) continue;
      for (let i = 0; i <= two; i++) r.push({ id: `${rx},${ry},${hole}${i}`, x, y });
      break;
    }
  }
  regions.set(key, r);
  return r;
}

function* regionsNear(x, y, reach) {
  for (let ry = Math.floor((y - reach) / REGION_H); ry <= Math.floor((y + reach) / REGION_H); ry++) {
    for (let rx = Math.floor((x - reach) / REGION_W); rx <= Math.floor((x + reach) / REGION_W); rx++) {
      if (rx >= 0 && ry >= 0 && rx * REGION_W < L.MW && ry * REGION_H < L.MH) yield region(rx, ry);
    }
  }
}
// ---- pests ----

/** Now and then a cut tree lets pests out: one time in ten (one in a hundred for the rare white trees). */
export function pestFromTree(state, ws, x, y, pale) {
  if (roll(state, pale ? 100 : 10) !== 0) return;
  addPest(ws, x, y, pale);
}

function addPest(ws, x, y, pale) {
  const pests = (ws.pests ??= []);
  for (let r = 30; r <= 100; r += 10) {
    for (let n = 0; n < 24; n++) {
      const a = n * Math.PI / 12, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (!spotOk(px, py)) continue;
      pests.push({ n: (ws.pestN = (ws.pestN ?? 0) + 1), x: Math.round(px), y: Math.round(py), hp: 3, age: 0, bite: 0, flash: 0, side: n % 2 ? -1 : 1, pale: pale ? 1 : 0 });
      if (pests.length > 12) home(ws, pests.shift());
      return pests[pests.length - 1];
    }
  }
}

/** One that was lost sight of is back in its hole; one that was killed is not. */
const home = (ws, q) => { if (q.den) delete ws.dens?.[q.den]; };

/** Those whose hole somebody comes near are out and about. */
function wake(ws, out) {
  const up = (ws.dens ??= {});
  for (const p of out) {
    for (const r of regionsNear(p.x, p.y, ACTIVE)) {
      for (const d of r) {
        if (up[d.id] || Math.hypot(d.x - p.x, d.y - p.y) > ACTIVE) continue;
        const q = addPest(ws, d.x, d.y, L.biomeAt(d.x, d.y) === L.GROVE);
        if (!q) continue;
        up[d.id] = 1;
        Object.assign(q, { den: d.id, hx: d.x, hy: d.y });
      }
    }
  }
}

/** Nobody near: it goes from one spot by its hole to the next, and waits at each. */
function potter(q, solid) {
  const a = q.n * 2.4 + Math.floor(q.age / 170) * 2.1, dx = q.hx + Math.cos(a) * 60 - q.x, dy = q.hy + Math.sin(a) * 40 - q.y, d = Math.hypot(dx, dy);
  q.still = d < 2 ? 1 : 0;
  if (q.still) return;
  const x = q.x + dx / d * 0.7, y = q.y + dy / d * 0.7;
  if (spotOk(x, y) && !solid(x, y)) { q.x = tenth(x); q.y = tenth(y); } else q.still = 1;
}

/** The pale pests of the white ring wake the first time someone comes to the grove. */
function groveNests(ws, out) {
  if (ws.grovePests || !out.some(p => Math.hypot(p.x - L.grove.x, p.y - L.grove.y) < L.WHITE_R)) return;
  ws.grovePests = 1;
  for (let n = 0; n < 6; n++) {
    const a = n * 1.047 + 0.4, d = L.WHITE_R * 0.6;
    addPest(ws, L.grove.x + Math.cos(a) * d, L.grove.y + Math.sin(a) * d, true);
  }
}

function pests(ws, out, solid) {
  if (!ws.pests) return;
  ws.pests = ws.pests.filter(q => {
    q.age++;
    if (q.bite > 0) q.bite--;
    if (q.flash > 0) q.flash--;
    if (!out.length) return true;
    const p = out.reduce((a, b) => (Math.hypot(a.x - q.x, a.y - q.y) <= Math.hypot(b.x - q.x, b.y - q.y) ? a : b));
    const dist = Math.hypot(p.x - q.x, p.y - q.y);
    if (q.age > 10 * TICK && dist > 1000) { home(ws, q); return false; }
    if (q.age < 22) return true;
    if (q.den) {
      if (dist < ROUSED) q.up = 1; else if (dist >= LOST) q.up = 0;
      if (!q.up) { potter(q, solid); return true; }
    }
    if (dist >= LOST) return true;
    // the nearest living ground: it tries to shove you onto it
    if (q.age % TICK === 22 || q.pit === undefined) {
      const near = L.patchesIn(ws.up, p.x - 330, p.y - 330, p.x + 330, p.y + 330)
        .filter(g => Math.hypot(g.x - p.x, g.y - 14 - p.y) <= 330)
        .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
      q.pit = near ? [Math.round(near.x), Math.round(near.y - 14)] : null;
    }
    let dx = q.pit ? q.pit[0] - p.x : p.x - q.x, dy = q.pit ? q.pit[1] - p.y : p.y - q.y, d = Math.hypot(dx, dy);
    if (d < 1) { dx = p.x - q.x; dy = p.y - q.y; d = Math.hypot(dx, dy) || 1; }
    dx /= d;
    dy /= d;
    const rx = q.x - p.x, ry = q.y - p.y, behind = rx * dx + ry * dy, far = Math.hypot(rx, ry);
    let tx = p.x - dx * 27, ty = p.y - dy * 27;
    if (q.pit && behind > -5 && far < 65) { tx = p.x - dy * q.side * 52 - dx * 12; ty = p.y + dx * q.side * 52 - dy * 12; }
    if (far > 36 || (q.pit && behind > -4)) {
      const mx = tx - q.x, my = ty - q.y, md = Math.hypot(mx, my), step = Math.min(88 / TICK, md);
      if (md > 0.001) {
        const nx = q.x + mx / md * step, ny = q.y + my / md * step;
        if (spotOk(nx, ny)) { q.x = tenth(nx); q.y = tenth(ny); }
      }
    }
    if (far <= 36 && (!q.pit || behind <= -4) && q.bite === 0 && !(p.frozen > 0)) {
      for (let k = 1; k <= 3; k++) { // a shove of 18, stopping at anything solid
        const nx = p.x + dx * 6, ny = p.y + dy * 6;
        if (solid(nx, ny)) break;
        p.x = nx;
        p.y = ny;
      }
      q.bite = 47;
      q.x = tenth(q.x - dx * 7);
      q.y = tenth(q.y - dy * 7);
    }
    return true;
  });
}

/** A click on a pest: three of them kill it. */
export function swat(ws, n, player) {
  const q = ws.pests?.find(o => o.n === n);
  if (!q || Math.hypot(q.x - player.x, q.y - player.y) > 600) return;
  q.flash = 9;
  if (--q.hp <= 0) { ws.pests.splice(ws.pests.indexOf(q), 1); return; }
  const dx = q.x - player.x, dy = q.y - player.y, d = Math.hypot(dx, dy) || 1;
  q.x = tenth(q.x + dx / d * 10);
  q.y = tenth(q.y + dy / d * 10);
}

export function smallLife(state, ws, out, solid) {
  for (const k of ['mites', 'trust', 'gone', 'taken', 'wr', 'blob', 'wranglerBeaten']) delete ws[k]; // (out of an older save: the meat mites and the Wrangler have left the game)
  wake(ws, out);
  groveNests(ws, out);
  pests(ws, out, solid);
}
