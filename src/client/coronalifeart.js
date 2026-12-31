// Corona's small life (CoronaLife.java): the animals that live round you, the blood cells, the ground plants and the
// platelet swarm. Each player sees their own; none of it is part of the shared state.

import { VIEW_W, VIEW_H } from '../sim/space.js';
import * as M from '../sim/coronamap.js';
import * as C from '../sim/corona.js';
import { frame, centred, standing } from './gameart.js';
import { apart } from './apart.js';

// ---- the plants painted into the ground (the same in the same place every time) ----

const CELL = 170;
function hash(x, y, s) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) & 0x7fffffff;
}
const onRoad = (x, y) => { const q = M.vessels.at(x, y); return !!q && q[1] <= 0; };

const planted = new Map();
function plantIn(ci, cj) {
  const key = `${ci},${cj}`;
  let p = planted.get(key);
  if (p !== undefined) return p;
  p = null;
  const h = hash(ci, cj, 17), x = ci * CELL + 25 + (h % 120), y = cj * CELL + 30 + ((h >>> 8) % 115);
  const biome = M.biome(x, y);
  if (h % 100 < (biome === M.VEINS ? 44 : biome === M.SCAR ? 26 : biome === M.BRUISE ? 40 : 34)
    && !onRoad(x, y + 10) && !onRoad(x, y - 40) && !onRoad(x - 30, y) && !onRoad(x + 30, y)
    && Math.hypot(x - C.corona.pad.x, y - C.corona.pad.y) >= 220 && !M.mouths.some(m => Math.hypot(x - m[0], y - m[1]) < 190)) {
    const r = (h >>> 11) % 100;
    // each country grows its own mix: 0 flesh tree, 1 artery palm, 2 polyps, 3 valve flower, 4 flesh bush, 5 gristle rock
    const kind = biome === M.VEINS ? (r < 34 ? 0 : r < 62 ? 1 : r < 82 ? 2 : 3)
      : biome === M.SCAR ? (r < 55 ? 5 : r < 80 ? 3 : 0)
        : biome === M.BRUISE ? (r < 40 ? 1 : r < 70 ? 2 : 4)
          : biome === 4 ? (r < 40 ? 2 : r < 70 ? 4 : 0)
            : (r < 30 ? 4 : r < 58 ? 5 : r < 78 ? 2 : 3);
    p = [x, y, kind, (h >>> 4) & 1, biome];
  }
  if (planted.size > 30000) planted.clear();
  planted.set(key, p);
  return p;
}
const cellsIn = (camX, camY, each) => {
  for (let cj = Math.floor((camY - 40) / CELL) - 1; cj <= Math.floor((camY + VIEW_H + 160) / CELL); cj++) {
    for (let ci = Math.floor((camX - 120) / CELL); ci <= Math.floor((camX + VIEW_W + 120) / CELL); ci++) each(ci, cj);
  }
};

export function plants(g, camX, camY) {
  cellsIn(camX, camY, (ci, cj) => {
    const p = plantIn(ci, cj);
    if (p) apart(`plant ${ci},${cj}`, () => standing(g, frame(`corona/plant${p[2]}_${p[3]}_${p[4]}`, 1), p[0] - camX, p[1] - camY));
  });
}
/** Clots drifting in the blood. */
export function deepPlants(g, camX, camY) {
  cellsIn(camX, camY - C.DY, (ci, cj) => {
    const h = hash(ci, cj, 91), x = ci * CELL + 25 + (h % 120), y = cj * CELL + 30 + ((h >>> 8) % 115);
    if (h % 100 < 3 && M.blood(x, y)) apart(`deep ${ci},${cj}`, () => centred(g, frame(`corona/plant6_${(h >>> 3) & 1}_5`, 1), x - camX, y + C.DY - camY));
  });
}

// ---- the animals ----

export function animals(g, camX, camY, herd) {
  for (const c of [...herd].sort((a, b) => a.y - b.y)) {
    if (c.x < camX - 90 || c.x > camX + VIEW_W + 90 || c.y < camY - 40 || c.y > camY + VIEW_H + 190) continue;
    apart(`herd ${herd.indexOf(c)}`, () => {
    standing(g, frame(`corona/species${c.sp}`, 10, c.biome * 2 + c.anim, { flip: !!c.left }), c.x - camX, c.y - camY);
    });
  }
}

/** A few blood cells carried by the current, so you can see it. */
let drift = [], flowed = 0;
export function cells(g, camX, camY, clock) {
  const mid = camX + VIEW_W / 2, midY = camY - C.DY + VIEW_H / 2, ticks = Math.max(0, Math.min(5, clock - flowed));
  flowed = clock;
  drift = drift.filter(c => Math.hypot(c[0] - mid, c[1] - midY) < 800);
  for (let tries = 0; drift.length < 8 && tries < 12; tries++) {
    const x = mid + Math.random() * 1200 - 600, y = midY + Math.random() * 900 - 450;
    if (M.blood(x, y)) drift.push([x, y]);
  }
  for (let k = drift.length - 1; k >= 0; k--) {
    const c = drift[k];
    const [fx, fy] = M.current(c[0], c[1]);
    c[0] += fx * 1.1 * ticks;
    c[1] += fy * 1.1 * ticks;
    if (!M.blood(c[0], c[1])) { drift.splice(k, 1); continue; }
    const turned = Math.floor((clock + c[0] * 0.1) / 40) % 5 === 4 ? 1 : 0;
    apart(`cell ${k}`, () => standing(g, frame('corona/blood5', 2, turned, { flip: fx < 0 }), c[0] - camX, c[1] + C.DY - camY));
  }
}

// ---- the platelet swarm ----

const swarms = new Map();
export function swarm(g, o, x, y, clock) {
  const deep = !!o.coronaDeep, want = deep ? 24 : 14;
  let s = swarms.get(o.id);
  if (!s || clock < s.at || clock - s.at > 100) swarms.set(o.id, s = { at: clock, bits: [] });
  while (s.bits.length < want) {
    const k = s.bits.length, h = hash(k, 7919, 3);
    s.bits.push({ x: o.x, y: o.y, ang: (h % 628) / 100, rad: 26 + h % 30, spin: ((h >>> 9) & 1 ? 1 : -1) * (0.02 + ((h >>> 12) % 100) / 3300) });
  }
  s.bits.length = want;
  const ticks = Math.min(5, clock - s.at);
  s.at = clock;
  s.bits.forEach((q, k) => {
    for (let n = 0; n < ticks; n++) {
      q.ang += q.spin * (deep ? 1.6 : 1);
      const r = (deep ? 0.7 : 1) * q.rad + Math.sin(clock * 0.05 + k) * 6;
      q.x += (o.x + Math.cos(q.ang) * r - q.x) * 0.12;
      q.y += (o.y - 14 + Math.sin(q.ang) * r * 0.7 - q.y) * 0.12;
    }
    centred(g, frame('corona/platelet', 2, (Math.floor(clock / 9) + k) % 2), x + q.x - o.x, y + q.y - o.y);
  });
}
