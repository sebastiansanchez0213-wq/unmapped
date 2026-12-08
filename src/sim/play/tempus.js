// Auto play on Tempus: two rewinds at a clock for the fragments they drop, then round the map for the third,
// the three alien plants and the four biomes. Ysmere and its sand are left alone.

import { MW, MH, VISITABLE, PLANTS, biomeAt, clocks, pickups } from '../tempus.js';
import * as Y from '../ysmere.js';
import { shipPlace } from '../primer.js';
import { DEF } from '../tempusquest.js';
import { questJob } from './kitplay.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const sand = (x, y) => Y.cityDist(x, y) < Y.MOAT_IN + Y.MOAT_W + 60;

function* home(h) {
  const place = shipPlace(h.state);
  yield* h.far({ x: place.doorX, y: place.ground + (place.up ? -60 : 60) }, 200);
}

export function* tempus(h) {
  const ws = h.ws;
  h.never = sand;
  const mine = () => ws.time[h.me.id];

  /** Tap E on something lying at `at`. */
  function* pick(at, got) {
    for (let i = 0; i < 4 && !got(); i++) {
      yield* h.walk(at, i < 2 ? 24 : 12);
      yield* h.use();
    }
  }

  // wind a clock back: where you let go, a fragment of time arrives a little later
  const near = clocks.slice().sort((a, b) => dist(h.me, a) - dist(h.me, b));
  for (let k = 0; ws.fragments < 2 && k < 12; k++) {
    const c = near[k % 6], side = [[35, 92], [105, 35], [-35, 35]][Math.floor(k / 6) % 3];
    const at = { x: c.x + side[0], y: c.y + side[1] };
    yield* h.far(at, 14);
    yield* h.wait(60);
    for (let t = 0; t < 400 && (mine()?.held ?? 0) < 80; t++) {
      h.keys(0, 0, true);
      yield;
      if (t > 60 && !mine()?.held) break; // something else is under your hand here
    }
    const wound = (mine()?.held ?? 0) >= 10;
    h.keys();
    yield* h.wait(10);
    if (!wound) continue;
    for (let t = 0; t < 900 && (mine().rewind > 0 || mine().wait > 0); t++) { h.keys(); yield; }
    const drop = ws.dropped.at(-1);
    if (!drop) continue;
    const had = ws.fragments;
    yield* pick({ x: drop[0], y: drop[1] }, () => ws.fragments > had);
  }

  /** A good place in a biome, well inside it. */
  const inside = b => {
    let best = null;
    for (let x = 500; x < MW - 400; x += 400) {
      for (let y = 500; y < MH - 400; y += 400) {
        if ([[0, 0], [150, 0], [-150, 0], [0, 150], [0, -150]].some(([i, j]) => biomeAt(x + i, y + j) !== b) || Y.cityDist(x, y) < Y.MOAT_IN + Y.MOAT_W + 500) continue;
        if (!best || dist(h.me, { x, y }) < dist(h.me, best)) best = { x, y };
      }
    }
    return best;
  };
  const skip = new Set();
  for (let tries = 0; tries < 60; tries++) {
    const jobs = [];
    PLANTS.forEach(([what], k) => {
      if (ws.plants[k]) return;
      const there = pickups.filter(p => p.what === what && !ws.taken[p.i] && !skip.has(p.i) && !sand(p.x, p.y));
      if (there.length) jobs.push({ at: h.closest(there), got: () => ws.plants[k] });
    });
    if (ws.fragments < 3) {
      for (const p of pickups) if (p.what === 'time_fragment' && !ws.taken[p.i] && !skip.has(p.i)) jobs.push({ at: p, got: () => ws.taken[p.i] === 1 });
    }
    VISITABLE.forEach((b, i) => {
      const at = ws.seen[i] ? null : inside(b);
      if (at) jobs.push({ at, walk: true, got: () => ws.seen[i] });
    });
    if (!jobs.length) break;
    const job = jobs.sort((a, b) => dist(h.me, a.at) - dist(h.me, b.at))[0];
    yield* h.far(job.at, 40, job.walk ? job.got : null);
    if (!job.walk) {
      yield* pick(job.at, job.got);
      if (!job.got()) skip.add(job.at.i);
    }
  }
  yield* questJob(h, DEF);
}
tempus.home = home;
