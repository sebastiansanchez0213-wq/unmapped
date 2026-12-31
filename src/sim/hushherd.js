// Hush: the animals the story needs. The cub, the longnecks and the bird that robs them, and the burl. No drawing.

import { CUB_SPOTS, GROVE, FRUIT_TREES, WALLS, FIELDS, FAR_BELL, MW, MH } from './hushmap.js';
import { FOOT, S, gust, say, tell, me, people, nearest, sound, heard, leap, stroll, rocky, dist } from './hushcore.js';
import { giveNote, PART_TREE } from './hushtale.js';

// ---- the cub
export const NEAR_BY = [190, 105, 42]; // how close it dares to come, the first, second and third time
export const newCub = () => ({ x: CUB_SPOTS[0][0], y: CUB_SPOTS[0][1], n: 0, s: 'hide', t: 0, face: -1, near: 0, who: null, path: [], ear: null, go: 0 });

export function cubTick(ws, players, fresh) {
  const c = ws.cub; c.t++;
  const s = heard(fresh, c.x, c.y, 160, c.s === 'follow' ? 0 : 1); if (s) c.ear = [s.x, s.y, ws.beat]; else if (c.ear && ws.beat - c.ear[2] > 150) c.ear = null;
  if (c.s === 'follow') { if (s && s.r >= 380 && !['sing', 'copy', 'bell', 'knock'].includes(s.k) && ws.deep < S.VALLEY && dist(c, s.x, s.y) < 420) c.fright = 30; if (ws.deep < S.VALLEY) c.flat = c.fright > 0 ? 1 : 0; if (c.fright > 0) { c.fright--; c.go = 0; return; } return follow(ws, players); }
  if (c.s === 'scene') return;
  const [hx, hy] = CUB_SPOTS[c.n], [p, d] = nearest(players, c.s === 'creep' ? c.x : hx, c.s === 'creep' ? c.y : hy), still = p ? me(p).still : 0;
  c.go = 0;
  if (c.s === 'skip') { c.go = 1; if (stroll(c, hx, hy, 4.6, () => false)) { c.s = 'hide'; c.t = 0; } return; }
  if (c.s === 'bolt') { c.go = 1; if (stroll(c, hx, hy, 5.4, () => false)) { c.s = 'hide'; c.t = -30; } return; }
  if (c.s === 'hide') {
    c.x = hx; c.y = hy; c.near = 0; if (p) c.face = p.x < hx ? -1 : 1;
    if (p && d < 460 && !(ws.taught & 1)) { ws.taught |= 1; say(p, 'SOMETHING IS IN THE SPADE PLANTS. STAND STILL.'); }
    if (c.t > 24 && p && d < 400 && still > 34) { c.s = 'creep'; c.t = 0; }
    return;
  }
  // creeping up on you, a few steps at a time
  if (!p || d > 560 || still < 2) { c.s = 'bolt'; c.t = 0; if (p) say(p, 'BACK IT GOES. STAND QUITE STILL.'); return; }
  const want = NEAR_BY[c.n];
  if (d > want) { if (c.t % 44 < 28) { c.go = 1; stroll(c, p.x, p.y + FOOT, 1.7, () => false); } return; }
  c.face = p.x < c.x ? -1 : 1;
  if (++c.near < 54) return;
  if (c.n < 2) { c.n++; c.s = 'skip'; c.t = 0; say(p, c.n === 1 ? 'IT SMELLED YOU, THEN FORGOT YOU. IT IS FURTHER ON.' : 'CLOSER. IT SNIFFED YOUR BOOTS.'); return; }
  c.s = 'follow'; c.who = p.id; c.path = []; ws.step = Math.max(ws.step, S.FRUIT); c.hug = ws.beat;
  say(p, 'IT COMES ALONG. IF YOU ARE LOST, STAND STILL AND WATCH ITS EARS.');
}
function follow(ws, players) {
  const c = ws.cub, p = players.find(q => q.id === c.who && !q.bot) ?? people(players)[0]; c.go = 0; if (!p) return;
  c.who = p.id;
  const up = p.hu?.ride && ws.mom, fx = up ? up.x + up.face * 1290 : p.x, fy = up ? up.y + 262 : p.y + FOOT, last = c.path[c.path.length - 1], d = dist(c, fx, fy);
  if (!last || Math.hypot(last[0] - fx, last[1] - fy) > 28) { c.path.push([Math.round(fx), Math.round(fy)]); if (c.path.length > 30) c.path.shift(); }
  // you do not know where to go: it does. It walks a little way ahead, sits down, and points its ears
  const h = up || !p ? null : me(p), g = ws.goal; c.lead = 0;
  if (h && g && h.still > 110 && d < 420 && !ws.meet && !p.hop && h.pan == null) { const e = Math.hypot(g[0] - fx, g[1] - fy) || 1, k = Math.min(140, e * 0.6); c.lead = 1; c.ear = [g[0], g[1], ws.beat]; c.path = c.path.slice(-1); if (h.still < 420 && !(c.x === c.lx && c.y === c.ly)) { c.go = 1; c.idle = 0; const ox = c.x, oy = c.y; if (stroll(c, fx + (g[0] - fx) / e * k, fy + (g[1] - fy) / e * k, 2.2) || Math.hypot(c.x - ox, c.y - oy) < 0.3) { c.lx = c.x; c.ly = c.y; } } else { c.idle = (c.idle ?? 0) + 1; c.face = g[0] < c.x ? -1 : 1; } return; }
  c.lx = c.ly = null;
  if (d > 820) { const q = c.path[Math.max(0, c.path.length - 14)]; c.x = q[0]; c.y = q[1]; c.path = c.path.slice(-13); return; } // left behind, it finds you by smell
  if (d < 76) { c.path = c.path.slice(-1); c.idle = (c.idle ?? 0) + 1; if (c.idle % 170 === 169) c.face = -c.face; return; } // it turns to smell something, and forgets what
  const goal = c.path[0] ?? [fx, fy], sp = Math.min(6.2, 1.6 + (d - 60) / 34);
  c.idle = 0; c.go = 1; if (Math.abs(goal[0] - c.x) > 4) c.face = goal[0] < c.x ? -1 : 1;
  const e = dist(c, goal[0], goal[1]); if (e <= sp + 6) c.path.shift(); if (e > 0.5) { c.x += (goal[0] - c.x) / e * Math.min(sp, e); c.y += (goal[1] - c.y) / e * Math.min(sp, e); }
}

// ---- the longnecks and their fruit
export const NEED = 3;
export const newNecks = () => [[2480, 3660, 0], [2790, 3900, 1], [3040, 3620, 2], [2360, 3900, 3]].map(([x, y, k]) => ({ x, y, k, s: 'graze', t: k * 60, face: k % 2 ? 1 : -1, tx: x, ty: y, trust: 0, tree: 0, wait: 0 }));
const inGrove = (x, y) => [Math.max(GROVE.x0, Math.min(GROVE.x1, x)), Math.max(GROVE.y0, Math.min(GROVE.y1, y))];

export function necksTick(ws, players, fresh) {
  for (const n of ws.necks) {
    n.t++; n.go = 0;
    const s = ws.won ? null : heard(fresh, n.x, n.y), [p, d] = nearest(players, n.x, n.y), calm = p && d < 260 && me(p).quiet > 40;
    if (s && n.s !== 'flee') { if (!(ws.taught & 2)) { ws.taught |= 2; tell(players, n.x, n.y, 700, 'UP GO THE NECKS. THEY HEARD YOU RUN.'); } Object.assign(n, { s: 'up', t: 0, trust: 0, from: [s.x, s.y] }); }
    if (n.s === 'up') { n.face = n.from[0] < n.x ? -1 : 1; if (n.t > 26) { n.s = 'flee'; n.t = 0; const a = Math.atan2(n.y - n.from[1], n.x - n.from[0]) + (n.k - 1.5) * 0.3; [n.tx, n.ty] = inGrove(n.x + Math.cos(a) * 480, n.y + Math.sin(a) * 420); } }
    else if (n.s === 'flee') { n.go = 2; if (stroll(n, n.tx, n.ty, 3.4) || n.t > 190) { n.s = 'graze'; n.t = 0; } }
    else if (n.s === 'lead') {
      const [x, y] = FRUIT_TREES[n.tree], side = n.side2 ?? 1; if (calm || ws.won) { n.wait = 0; n.go = 1; if (stroll(n, x - side * 116, y + 22, 1.75)) { n.s = 'pull'; n.t = 0; n.face = side; } } else if (++n.wait > 260) { n.s = 'graze'; n.t = 0; n.trust = 0; }
      if (p && !calm) n.face = p.x < n.x ? -1 : 1;
    } else if (n.s === 'pull') {
      if (n.t === 54 && n.tree === PART_TREE) giveNote(ws, 0, players);
      if (n.t === 54 && ws.trees[n.tree] > 0) { ws.trees[n.tree]--; const [x, y] = FRUIT_TREES[n.tree]; ws.drops.push({ x: Math.round(x - (n.side2 ?? 1) * 34 + (n.k - 1.5) * 12), y: y + 30, b: ws.beat }); if (!(ws.taught & 4)) { ws.taught |= 4; tell(players, n.x, n.y, 500, 'IT EATS ONE AND DROPS ONE. PICK IT UP.'); } }
      if (n.t > 100) { n.s = 'graze'; n.t = 0; n.trust = 10; }
    } else { // grazing, a few steps now and then
      if (calm) n.trust++; else if (n.trust > 0) n.trust--;
      if (n.trust > 64 && !(ws.bird && ws.bird.s === 'dive')) {
        const taken = ws.necks.filter(q => q !== n && (q.s === 'lead' || q.s === 'pull')).map(q => q.tree); let best = -1, e = 1e9;
        FRUIT_TREES.forEach(([x, y], i) => { const r = dist(n, x, y); if (ws.trees[i] > 0 && !taken.includes(i) && r < e) { best = i; e = r; } });
        if (!ws.notes[0]) best = taken.includes(PART_TREE) ? -1 : PART_TREE; // (the part hangs in that one)
        if (best >= 0) { n.s = 'lead'; n.t = 0; n.tree = best; n.wait = 0; n.side2 = n.x > FRUIT_TREES[best][0] ? -1 : 1; if (!(ws.taught & 8)) { ws.taught |= 8; tell(players, n.x, n.y, 400, 'IT HAS FORGOTTEN YOU. WALK BESIDE IT.'); } continue; }
      }
      if (n.t % 260 === 200) [n.tx, n.ty] = inGrove(GROVE.x + Math.sin(ws.beat * 0.7 + n.k * 9) * 520, GROVE.y + Math.cos(ws.beat * 0.9 + n.k * 5) * 380);
      if (n.t % 260 > 200 || dist(n, n.tx, n.ty) > 60) { if (!calm) { n.go = 1; stroll(n, n.tx, n.ty, 1.1); } }
    }
  }
  if (ws.beat % 1500 === 0) ws.trees = ws.trees.map(q => Math.min(4, q + 1));
  // fruit on the ground, and who gets to it first
  for (const f of [...ws.drops]) {
    const [p, d] = nearest(players, f.x, f.y), old = ws.beat - f.b;
    if (p && d < 40 && old > 14 && !p.hop) {
      ws.drops.splice(ws.drops.indexOf(f), 1); ws.fruit = Math.min(6, ws.fruit + 1); ws.had++;
      say(p, ws.had === 1 ? 'A FRUIT. THE RIVER SWIMMERS EAT THESE.' : `FRUIT: ${ws.fruit}.`);
    } else if (!ws.bird && old > 230 && d > 130) ws.bird = { x: f.x + 560, y: f.y - 20, z: 380, s: 'dive', t: 0, fx: f.x, fy: f.y, face: -1, has: false };
  }
  const b = ws.bird; if (!b) return; b.t++;
  if (b.s === 'dive') {
    const f = ws.drops.find(q => q.x === b.fx && q.y === b.fy), [, d] = nearest(players, b.fx, b.fy), e = dist(b, b.fx, b.fy);
    if (!f || d < 90 || (!ws.won && heard(fresh, b.x, b.y))) { b.s = 'off'; b.t = 0; b.face = -1; } else if (e > 8) { b.x += (b.fx - b.x) / e * 6; b.y += (b.fy - b.y) / e * 6; b.z = Math.max(0, (e - 40) * 0.72); b.face = b.fx < b.x ? -1 : 1; } else { ws.drops.splice(ws.drops.indexOf(f), 1); b.has = true; b.s = 'off'; b.t = 0; tell(players, b.x, b.y, 700, 'A SNATCHER HAD THAT ONE. BE QUICKER.'); }
  } else { b.x -= 7; b.z += 5; if (b.t > 130) ws.bird = null; }
}

// ---- the burl
export const HEAR_T = 16, PAW_T = 46, DAZE_T = 110;
export const newBurl = () => ({ x: FIELDS[0][0], y: FIELDS[0][1], s: 'graze', t: 0, face: 1, dx: 1, dy: 0, tx: 0, ty: 0, home: 0 });
export const wallAt = (ws, x, y, m = 0) => WALLS.findIndex((w, i) => !ws.walls[i] && x > w.x0 - m && x < w.x1 + m && y > w.y0 - m && y < w.y1 + m);

export function burlTick(ws, players, fresh) {
  const b = ws.burl, w = ws.walls.filter(Boolean).length; b.t++; b.go = 0;
  const loud = heard(fresh, b.x, b.y, b.s === 'sleep' ? 600 : 300), near = people(players).some(p => dist(b, p.x, p.y + FOOT) < 1500);
  // the first time somebody comes, a pod drops off by itself, and shows what this one does about noise
  if (ws.step === S.BURL && w === 0 && b.s === 'graze' && !(ws.taught & 1024) && !gust(ws).on && gust(ws).k > 20 && gust(ws).k < 120 && people(players).some(p => dist(b, p.x, p.y + FOOT) < 640)) { ws.taught |= 1024; ws.pods.push({ x0: Math.round(b.x + 330), y0: Math.round(b.y - 210), x1: Math.round(b.x + 300), y1: Math.round(b.y - 200), t: 0, i: -1 }); tell(players, b.x, b.y, 900, 'A POD FELL. WATCH WHAT IT DOES ABOUT NOISE.'); }
  if (!loud && ws.step === S.BURL && gust(ws).on && fresh.some(q => q.k === 'pod' && dist(b, q.x, q.y) < 600)) tell(players, b.x, b.y, 900, 'THE WIND TOOK THAT NOISE. WAIT UNTIL IT DROPS.');
  if (loud && ws.step >= S.BURL && !ws.won && w < 3 && ['graze', 'sleep', 'home', 'dazed'].includes(b.s) && !(b.s === 'dazed' && b.t < 60)) {
    Object.assign(b, { s: 'hear', t: 0, tx: loud.x, ty: loud.y, from: loud.k });
  }
  if (b.s === 'hear') { b.face = b.tx < b.x ? -1 : 1; if (b.t > HEAR_T) { b.s = 'paw'; b.t = 0; const d = dist(b, b.tx, b.ty) || 1; b.dx = (b.tx - b.x) / d; b.dy = (b.ty - b.y) / d; b.left = Math.min(2100, d + 170); if (!(ws.taught & 16)) { ws.taught |= 16; tell(players, b.x, b.y, 900, 'IT CHARGES AT THE NOISE. GET OUT OF THE WAY.'); } } }
  else if (b.s === 'paw') { if (b.t > PAW_T) { b.s = 'charge'; b.t = 0; b.hit = []; sound(ws, b.x, b.y, 260, 'burl'); } }
  else if (b.s === 'charge') {
    b.go = 3; if (Math.abs(b.dx) > 0.15) b.face = b.dx < 0 ? -1 : 1;
    for (let k = 0; k < 2 && b.s === 'charge'; k++) {
      const x = b.x + b.dx * 4.5, y = b.y + b.dy * 4.5, i = wallAt(ws, x + b.dx * 40, y + b.dy * 24);
      if (i >= 0) { crash(ws, players, i); break; }
      b.left -= 4.5;
      if (rocky(x + b.dx * 46, y + b.dy * 30)) { b.s = 'dazed'; b.t = 0; sound(ws, b.x, b.y, 300, 'burl'); tell(players, b.x, b.y, 500, 'BONK. IT DID NOT SEE THE ROCK EITHER.'); break; }
      b.x = x; b.y = y; if (b.left <= 0) { b.s = 'graze'; b.t = 0; b.home = 0; }
    }
    if (b.t % 14 === 0) sound(ws, b.x, b.y, 200, 'burl');
    for (const p of people(players)) if (!p.hop && !p.hover?.on && !b.hit?.includes(p.id) && dist(b, p.x, (p.y + FOOT - b.y) * 1.3 + b.y) < 58) { (b.hit ??= []).push(p.id); shove(p, -b.dy, b.dx, b); say(p, 'OOF. IT DID NOT EVEN SEE YOU.'); }
  } else if (b.s === 'dazed') { if (b.t > DAZE_T) { b.s = 'graze'; b.t = 0; } }
  else if (b.s === 'through') { b.go = 2; const [x, y] = FIELDS[w]; if (stroll(b, x, y, 3.6, () => false)) { b.s = w === 2 ? 'sleep' : 'graze'; b.t = 0; b.home = 0; if (w === 2) tell(players, b.x, b.y, 1400, 'WORN OUT. ONLY A BIG NOISE WILL WAKE IT NOW.'); } }
  else if (b.s === 'graze') { // wanders home again if nothing happens
    const [x, y] = FIELDS[w]; if (dist(b, x, y) > 90) { if (++b.home > (w === 2 ? 240 : 420)) { b.go = 1; stroll(b, x, y, 1.5); } } else if (w === 2) { b.s = 'sleep'; b.t = 0; } else { b.home = 0; if (b.t % 300 > 230) { b.go = 1; b.x += b.face * 0.6; if (Math.abs(b.x - x) > 70) b.face = b.x > x ? -1 : 1; } }
  }
  if (!near && (b.s === 'graze' || b.s === 'home') && b.home > 100) { [b.x, b.y] = FIELDS[w]; b.home = 0; }
}
function crash(ws, players, i) {
  const b = ws.burl; ws.walls[i] = 1; ws.broke = { i, b: ws.beat }; b.s = 'through'; b.t = 0; sound(ws, b.x, b.y, 700, 'burl');
  const n = ws.walls.filter(Boolean).length;
  tell(players, b.x, b.y, 1900, n === 1 ? 'STRAIGHT THROUGH. TWO MORE THORN WALLS.' : n === 2 ? 'AND AGAIN. ONE MORE, TO THE EAST.' : 'THE WAY IS OPEN. IT HAS FORGOTTEN WHY IT RAN.');
}
/** Knock somebody aside, onto free ground. */
export function shove(p, nx, ny, from, far = 110) {
  const s = (p.x - from.x) * nx + (p.y + FOOT - from.y) * ny < 0 ? -1 : 1, solid = (x, y) => rocky(x, y) || x < 60 || y < 60 || x > MW - 60 || y > MH - 60;
  for (const [a, r] of [[s, far], [-s, far], [s, 60], [-s, 60], [s, 24]]) { const x = p.x + nx * a * r, y = p.y + FOOT + ny * a * r; if (!solid(x, y) && !solid(x - 14, y) && !solid(x + 14, y)) { leap(p, x, y, 18, 34, { knocked: 1 }); break; } }
  p.frozen = 16;
}
export { FAR_BELL };
