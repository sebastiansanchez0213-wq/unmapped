// Flesheng's small life (Flesheng.MeatMite and Flesheng.Pest): shy meat mites that graze round their nests and can
// be won over with treats, and pests that burst from cut trees and shove you towards the living ground. Plain data.

import * as L from './fleshland.js';
import { JavaRandom, nextRandom } from './rng.js';

const REGION_W = 2400, REGION_H = 1600, TICK = 50;
const ACTIVE = 700, HOME = 110, PLAYER_SCARE = 170, SHOK_SCARE = 260, CALM = 1.35, SNIFF = 220;
export const TAME = 40, FRIEND = 80;

const tenth = v => Math.round(v * 10) / 10;
const roll = (state, n) => Math.floor(nextRandom(state) * n);
const spotOk = (x, y) => x > 20 && y > 20 && x < L.MW - 20 && y < L.MH - 20
  && !L.isSea(x, y) && !L.isSea(x + 9, y) && !L.isSea(x - 9, y) && !L.isSea(x, y + 9) && !L.isSea(x, y - 9);

const regions = new Map();
/** What lives in one region: five nests of three to six mites, and the treats lying about. The same every visit. */
function region(rx, ry) {
  const key = rx * 1000 + ry;
  let r = regions.get(key);
  if (r) return r;
  const g = new JavaRandom(0x7e57 + key * 7919);
  r = { mites: [], treats: [] };
  const free = (x, y) => spotOk(x, y) && Math.hypot(x - L.PAD.x, y - L.PAD.y) >= 250;
  const somewhere = () => [(rx + g.nextDouble()) * REGION_W, (ry + g.nextDouble()) * REGION_H];
  for (let nest = 0; nest < 5; nest++) {
    for (let a = 0; a < 40; a++) {
      const [fx, fy] = somewhere();
      if (!free(fx, fy)) continue;
      const wanted = 3 + g.nextInt(4);
      let placed = 0;
      for (let i = 0; i < wanted * 4 && placed < wanted; i++) {
        const angle = g.nextDouble() * Math.PI * 2, far = 10 + g.nextInt(60);
        const x = Math.round(fx + Math.cos(angle) * far), y = Math.round(fy + Math.sin(angle) * far);
        if (!spotOk(x, y)) continue;
        r.mites.push({ id: `${rx},${ry},${r.mites.length}`, x, y, hx: Math.round(fx), hy: Math.round(fy) });
        placed++;
      }
      if (placed > 0) break;
    }
  }
  for (let i = 0; i < 8; i++) {
    const [x, y] = somewhere();
    if (free(x, y)) r.treats.push({ id: `${rx},${ry},t${i}`, x: Math.round(x), y: Math.round(y) });
  }
  // the guide mite at the white grove's edge: it already follows you
  const gx = Math.round(L.grove.x + L.WHITE_R + 120), gy = Math.round(L.grove.y);
  if (Math.floor(gx / REGION_W) === rx && Math.floor(gy / REGION_H) === ry) r.mites.push({ id: 'guide', x: gx, y: gy, hx: gx, hy: gy, trust: FRIEND });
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

/** The treats still lying near a point. */
export function treatsNear(ws, x, y, reach) {
  const out = [];
  for (const r of regionsNear(x, y, reach)) {
    for (const t of r.treats) if (!ws.taken?.[t.id] && Math.hypot(t.x - x, t.y - y) <= reach) out.push(t);
  }
  return out;
}

export const takeTreat = (ws, id) => { (ws.taken ??= {})[id] = 1; };

// ---- mites ----

function wake(state, ws, out) {
  const mites = (ws.mites ??= {});
  for (const p of out) {
    for (const r of regionsNear(p.x, p.y, ACTIVE)) {
      for (const m of r.mites) {
        if (mites[m.id] || ws.gone?.[m.id] || Math.hypot(m.x - p.x, m.y - p.y) > ACTIVE) continue;
        mites[m.id] = { x: m.x, y: m.y, hx: m.hx, hy: m.hy, h: roll(state, 360), to: 0, mode: 'graze', t: 20 + roll(state, 120), trust: ws.trust?.[m.id] ?? m.trust ?? 0, step: 0 };
        mites[m.id].to = mites[m.id].h;
      }
    }
  }
  for (const [id, m] of Object.entries(mites)) {
    if (m.trust < FRIEND && !out.some(p => Math.hypot(m.x - p.x, m.y - p.y) < ACTIVE + 200)) delete mites[id];
  }
  return mites;
}

function turnTo(m, most) {
  const diff = ((m.to - m.h + 540) % 360 + 360) % 360 - 180;
  m.h = tenth(((m.h + Math.max(-most, Math.min(most, diff))) % 360 + 360) % 360);
}

function walk(m, speed, solid) {
  const a = m.h * Math.PI / 180, dx = Math.cos(a) * speed, dy = Math.sin(a) * speed;
  const ok = (x, y) => spotOk(x, y) && !solid(x, y);
  m.step = (m.step + speed) % 1000;
  if (ok(m.x + dx, m.y + dy)) { m.x = tenth(m.x + dx); m.y = tenth(m.y + dy); return true; }
  if (ok(m.x + dx, m.y)) { m.x = tenth(m.x + dx); return true; }
  if (ok(m.x, m.y + dy)) { m.y = tenth(m.y + dy); return true; }
  return false;
}

const bearing = (ax, ay, bx, by) => Math.round(Math.atan2(by - ay, bx - ax) * 180 / Math.PI);

function mite(state, ws, id, m, out, drops, solid) {
  const friend = m.trust >= FRIEND, shy = friend ? 0 : m.trust >= TAME ? PLAYER_SCARE * 0.5 : PLAYER_SCARE;
  let scare = Infinity, threat = null, near = null, nearD = Infinity;
  for (const p of out) {
    const d = Math.hypot(p.x - m.x, p.y - m.y);
    if (d < nearD) { nearD = d; near = p; }
    if (shy > 0 && d / shy < scare) { scare = d / shy; threat = p; }
  }
  const s = ws.shok;
  if (s && s.state !== 'diving') {
    const d = Math.hypot(s.x - m.x, s.y - m.y);
    if (d / SHOK_SCARE < scare) { scare = d / SHOK_SCARE; threat = s; }
  }
  const go = (mode, t) => { m.mode = mode; m.t = t; };
  const flee = () => { m.to = bearing(threat.x, threat.y, m.x, m.y) + roll(state, 141) - 70; m.steer = 12 + roll(state, 14); };
  if (m.mode === 'curled') {
    if (++m.t >= 120 && scare > CALM) go('graze', 40 + roll(state, 60));
    return;
  }
  if (scare < 1 && m.mode !== 'flee') { go('flee', 40); m.blocked = 0; flee(); }
  if (m.mode === 'flee') {
    m.t--;
    if (scare > CALM && m.t <= 0) return go('graze', 30 + roll(state, 60));
    if (--m.steer <= 0 && threat) flee();
    turnTo(m, 28);
    if (walk(m, 2.4, solid)) { m.blocked = 0; return; }
    m.to = m.h + 90 + roll(state, 180);
    if (++m.blocked >= 10 && threat && Math.hypot(threat.x - m.x, threat.y - m.y) < 140) go('curled', 0);
    return;
  }
  // a treat dropped nearby
  const at = drops.findIndex(d => d.type === 'meatmite_treat' && d.on === 'Flesheng' && Math.hypot(d.x - m.x, d.y - m.y) < SNIFF);
  if (at >= 0) {
    const t = drops[at];
    if (Math.hypot(t.x - m.x, t.y - m.y) <= 22) {
      drops.splice(at, 1);
      m.trust = Math.min(100, m.trust + 25);
      (ws.trust ??= {})[id] = m.trust;
      for (const p of out) {
        if (Math.hypot(p.x - m.x, p.y - m.y) < 400) {
          p.notice = m.trust >= FRIEND ? 'THE MITE IS YOUR COMPANION' : m.trust >= TAME ? 'THE MITE TRUSTS YOU MORE' : 'THE MITE ATE THE TREAT';
          p.noticeId++;
        }
      }
      return go('graze', 90);
    }
    m.to = bearing(m.x, m.y, t.x, t.y);
    turnTo(m, 10);
    if (!walk(m, 0.72, solid)) m.to = m.h + 90;
    return;
  }
  if (friend && near && nearD > 90 && nearD < 900) {
    m.to = bearing(m.x, m.y, near.x, near.y);
    turnTo(m, 10);
    if (!walk(m, 1.8, solid)) m.to = m.h + 45 + roll(state, 90);
    m.mode = 'wander';
    return;
  }
  if (m.mode === 'graze') {
    if (--m.t <= 0) { go('wander', 60 + roll(state, 100)); m.to = m.h + roll(state, 181) - 90; }
    return;
  }
  const ax = friend && near ? near.x : m.hx, ay = friend && near ? near.y : m.hy;
  if (Math.hypot(ax - m.x, ay - m.y) > HOME) m.to = bearing(m.x, m.y, ax, ay);
  else if (roll(state, 60) === 0) m.to = m.h + roll(state, 61) - 30;
  turnTo(m, 4);
  if (!walk(m, 0.45, solid)) m.to = m.h + 120 + roll(state, 120);
  if (--m.t <= 0) go('graze', 90 + roll(state, 150));
}

/** The mite within reach of a hold of E, nearest first. */
export function miteInReach(ws, x, y, reach) {
  let best = null, bd = reach;
  for (const [id, m] of Object.entries(ws.mites ?? {})) {
    const d = Math.hypot(m.x - x, m.y - y);
    if (d <= bd) { bd = d; best = { id, m }; }
  }
  return best;
}

/** Takes a mite for its meat. Mites that saw it are startled, and tame ones trust you less. */
export function harvestMite(ws, id) {
  const m = ws.mites?.[id];
  if (!m) return;
  for (const [oid, o] of Object.entries(ws.mites)) {
    if (oid === id) continue;
    const d = Math.hypot(o.x - m.x, o.y - m.y);
    if (m.trust >= TAME && o.trust >= TAME && d < 300) (ws.trust ??= {})[oid] = o.trust = Math.max(0, o.trust - 30);
    if (d < 200) Object.assign(o, { mode: 'flee', t: 40, blocked: 0, steer: 20, to: bearing(m.x, m.y, o.x, o.y) });
  }
  delete ws.mites[id];
  (ws.gone ??= {})[id] = 1;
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
      if (pests.length > 12) pests.shift();
      return;
    }
  }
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
    if (q.age > 10 * TICK && dist > 1000) return false;
    if (q.age < 22 || dist >= 480) return true;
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
  if (out.length) {
    const mites = wake(state, ws, out), drops = state.primer.drops;
    for (const [id, m] of Object.entries(mites)) mite(state, ws, id, m, out, drops, solid);
  }
  groveNests(ws, out);
  pests(ws, out, solid);
}
