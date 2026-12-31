// THE CROWN of Coldcourt (coldcourt.js): it slid off the King's head one day, and it has grown ever since. Now it is as big as
// a house and walks about on seven legs of ice, and the King, who is very small, sits on its cushion and cannot get down.
// Three ways it fights, one after the other:
//   0  it walks after you and stabs with one leg. The point freezes fast in the floor, and then that leg can be broken (two of them)
//   1  it jumps, and comes down round you like a cage. Break a bar from inside; or be somewhere else, and break one from outside (two)
//   2  on its last three legs it spins across the hall. When it tips over, its gold band can be hit (three times)
// Everything happens on the floor: (x, y) of a leg is where its point stands, z how high it is held. No drawing, no input.

export const STAGE = { x: 7800, y: 2200 }; // the middle of the screen while you fight
export const FLOOR = { x0: -432, x1: 432, y0: -40, y1: 286 };
export const HEARTS = 5, REST = 500, INTRO = 150, INV = 70, DYING = 330, HURT = 74;
/** Where the legs hang on the band, in dots of 6 px from its middle: four in front, three behind. */
export const HIP = [[-22, 5], [-8, 8], [7, 8], [21, 6], [-15, -5], [-1, -8], [14, -6]], NEAR = 4;
const BESIDE = [[1, 4], [0, 2], [1, 3], [2, 6], [0, 5], [4, 6], [5, 3]]; // who is next to whom, round the band
export const STEP = 13, WARN = 48, LOCK = 30, STUCK = 230, CROUCH = 26, AIR = 92, ALOCK = 54, HOLDS = 270, CAUGHT = 400, WIND = 66, SLOW = 86, DOWN = 300;
export const CAGE = [150, 64], SPIN = [66, 48], REACH = 40, BAND = 100, LIFE = 72, ROUNDS = 3;
export const PILES = [[-398, 238], [398, 238]]; // where two of the staff hand out snowballs

export const walled = (wx, wy) => { const x = wx - STAGE.x, y = wy - STAGE.y; return x < FLOOR.x0 || x > FLOOR.x1 || y < FLOOR.y0 || y > FLOOR.y1; };
const say = (p, text) => { p.notice = text; p.noticeId = (p.noticeId ?? 0) + 1; };
const all = (here, text) => { for (const p of here) say(p, text); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r1 = v => Math.round(v * 10) / 10;
const set = (f, st) => { f.st = st; f.s = 0; f.kept = 0; };
export const alive = f => f.legs.map((_, k) => k).filter(k => !f.legs[k].gone);
/** Where a leg likes to stand, when the crown stands at (x, y). */
const home = (k, x, y) => [x + HIP[k][0] * 8.4, y + HIP[k][1] * 8];
/** And as a bar of the cage: straight down. */
const bar = (k, x, y) => [x + HIP[k][0] * 6.8, y + HIP[k][1] * 8];

export function begin(ws, out) {
  const n = out.length;
  ws.fight = { t: -INTRO, x: 0, y: 120, st: 'walk', s: 0, n: 0, phase: 0, round: 0, k: -1, legs: HIP.map((_, k) => { const [x, y] = home(k, 0, 120); return { x, y, z: 0, up: 0, hp: Math.round(LIFE * (1 + (n - 1) * 0.4)) }; }), marks: [], snow: [], balls: [], pile: [0, 0], in: [], band: 0, crowd: n, dying: 0 };
  out.forEach((p, k) => { p.lift = 0; delete p.drift; Object.assign(p, { x: STAGE.x + (k - (n - 1) / 2) * 60, y: STAGE.y + 262, frozen: 60, king: { hp: HEARTS, inv: 60 } }); });
}
/** The fight one blow from done: three legs left, and it lies on its side. */
export function lastStep(ws, out) {
  begin(ws, out); const f = ws.fight;
  for (const k of [1, 3, 4, 6]) Object.assign(f.legs[k], { gone: true, broke: -999 });
  Object.assign(f, { t: 1, x: 0, y: 150, phase: 2, round: ROUNDS - 1, st: 'down', s: -500, band: 1 });
  for (const p of out) { p.frozen = 0; p.king.lock = p.king.held = true; say(p, 'ONE BLOW LEFT. E: HIT THE GOLD BAND'); } // (lock: only a new press of E counts)
}

// ---- walking: a leg goes when it has been left behind and its neighbours stand; the others hold still where they are
function walk(f, vx, vy) {
  f.x = clamp(f.x + vx, -300, 300); f.y = clamp(f.y + vy, 96, 212);
  const L = f.legs; let air = 0;
  for (const l of L) if (l.up > 0) {
    air++; const u = ++l.up / STEP, a = clamp((u - 0.12) / 0.66, 0, 1); l.x = r1(l.from[0] + (l.to[0] - l.from[0]) * a); l.y = r1(l.from[1] + (l.to[1] - l.from[1]) * a);
    l.z = Math.round(u < 0.34 ? 74 * u / 0.34 : u < 0.62 ? 74 : 74 * (1 - ((u - 0.62) / 0.38) ** 2)); // up, across, and a stab down
    if (u >= 1) { l.up = 0; l.z = 0; [l.x, l.y] = l.to; l.at = f.t; }
  }
  const most = alive(f).length > 4 ? 2 : 1; if (air >= most || f.t < (f.beat ?? 0)) return;
  let best = -1, far = 15; for (const k of alive(f)) { const l = L[k]; if (l.up || k === f.k || BESIDE[k].some(q => L[q].up)) continue; const [x, y] = home(k, f.x + vx * 7, f.y + vy * 7), d = Math.hypot(l.x - x, (l.y - y) * 1.4); if (d > far) { far = d; best = k; } }
  if (best < 0) return;
  const [x, y] = home(best, f.x + vx * 19, f.y + vy * 19), j = ((f.t * 7 + best * 13) % 9) - 4; Object.assign(L[best], { up: 1, from: [L[best].x, L[best].y], to: [Math.round(x + j), Math.round(y - j / 2)] }); f.beat = f.t + 5;
}
/** All the legs straight down, as bars. */
const plant = f => { for (const k of alive(f)) { const [x, y] = bar(k, f.x, f.y); Object.assign(f.legs[k], { x, y, z: 0, up: 0, at: f.t }); } };
/** How far out in the cage: 1 is its edge. */
export const caged = (f, x, y) => Math.hypot((x - f.x) / CAGE[0], (y - f.y) / CAGE[1]);

function attack(f, x, y) {
  f.n++;
  if (f.phase === 1) return set(f, 'crouch');
  if (f.phase === 2) { f.dir = Math.atan2(y - f.y, x - f.x); return set(f, 'wind'); }
  f.quick = f.n < 2 ? 0 : f.legs.some(q => q.gone) ? 2 : 1; raise(f, x, y); // (so many stabs that do not stick, and then one that does)
}
function raise(f, x, y) { // the leg that stands nearest; but never the last one on its side
  const l = alive(f), side = s => l.filter(k => Math.sign(HIP[k][0]) === s).length, ok = l.filter(k => side(Math.sign(HIP[k][0])) > 1), d = k => { const [a, b] = home(k, f.x, f.y); return Math.hypot(a - x, (b - y) * 1.2); };
  f.k = ok.reduce((a, b) => (d(b) < d(a) ? b : a)); const g = f.legs[f.k]; Object.assign(g, { up: 0, from: [g.x, g.y] }); f.to = [Math.round(x), Math.round(y)]; set(f, 'raise');
}

/** Is this spot being hit now? */
function strikes(f, p, x, y) {
  if (f.st === 'stab' && f.s > 4 && f.s < 10 && Math.hypot(x - f.to[0], (y - f.to[1]) * 1.25) < REACH) return 'stab';
  if (f.st === 'cage' && f.s < 5 && !f.in.includes(p.id) && caged(f, x, y) < 1.24) return 'land';
  if (f.st === 'spin' && Math.hypot((x - f.x) / SPIN[0], (y - f.y) / SPIN[1]) < 1) return 'spin';
  if (f.snow.some(q => Math.hypot(x - q.x, (y - q.y) * 1.2) < 23)) return 'snow';
  return null;
}
/** What can be hit now, and where: [x, y, reach, leg]. The legs that sit fast in the floor, or the gold band when it lies there. */
export const weak = f => (f.st === 'stuck' ? [[f.legs[f.k].x, f.legs[f.k].y, 84, f.k]] : f.st === 'cage' ? alive(f).map(k => [f.legs[k].x, f.legs[k].y, 88, k]) : f.st === 'down' ? [[f.x - 40, f.y + 14, 118, -1]] : []);

/** A blow on a leg that sits fast, or on the band. */
function blow(f, here, k, dmg, p) {
  if (f.dying || !weak(f).some(q => q[3] === k)) return; // (several blows in one tick)
  if (k < 0) { f.band -= dmg; f.rang = f.t; if (f.band <= 0) topple(f, here); return; }
  const l = f.legs[k]; if (l.gone) return; l.hp -= f.in.includes(p?.id) ? dmg * 1.5 : dmg; l.rang = f.t; if (l.hp <= 0) snap(f, here, k);
}
function snap(f, here, k) { // a leg breaks off
  Object.assign(f.legs[k], { gone: true, up: 0, z: 0, broke: f.t }); f.shake = (f.shake ?? 0) + 1; f.k = -1; f.in = []; f.snow = []; set(f, 'hurt');
  const lost = HIP.length - alive(f).length, next = lost === 2 ? 1 : lost === 4 ? 2 : -1;
  if (next < 0) return all(here, lost < 2 ? 'CRACK! ONE LEG IS OFF. ONE MORE' : 'CRACK! ANOTHER BAR IS OFF. ONE MORE');
  f.phase = next; for (const p of here) { p.king.hp = Math.min(HEARTS, p.king.hp + 1); if (p.king.down > 1) p.king.down = 1; }
  all(here, next === 1 ? 'TWO LEGS OFF! NOW IT JUMPS. KEEP OUT OF ITS SHADOW' : 'ONLY THREE LEGS LEFT! IT STARTS TO SPIN. KEEP AWAY FROM IT');
}
function topple(f, here) { // the band has had enough
  f.shake = (f.shake ?? 0) + 1; f.snow = [];
  if (++f.round >= ROUNDS) { f.dying = 1; f.balls = []; return all(here, 'BONNNG! THE KING FALLS OFF'); }
  for (const p of here) p.king.hp = Math.min(HEARTS, p.king.hp + 1); set(f, 'rise'); all(here, f.round < ROUNDS - 1 ? 'BONNNG! IT GETS UP AGAIN, AND SPINS FASTER' : 'BONNNG! ONCE MORE, AND THE KING FALLS OFF');
}

/** One tick. 'won' or 'lost' when it is over. */
export function tick(ws, out) {
  let f = ws.fight; const here = out.filter(p => p.king);
  if (!f) { for (const p of here) delete p.king; return null; }
  if (!here.length) { ws.fight = null; return null; }
  if (!f.legs) { begin(ws, here); f = ws.fight; } // (a game saved in the middle of the fight there was before)
  if (f.dying) { for (const p of here) { p.king.held = !!p.keys?.e; if (p.king.down > 0) p.king.down = 0; } if (++f.dying < DYING) return null; ws.fight = null; return 'won'; }
  if (++f.t < 0) { if (f.t === -110) all(here, 'THE CROWN STANDS UP. THE KING IS STILL ON IT'); if (f.t === -1) all(here, 'WATCH FOR A SHADOW. WHEN A LEG SITS FAST IN THE FLOOR, HIT IT'); return null; }
  f.s++;
  const up = here.filter(p => !(p.king.down > 0)), who = (up.length ? up : here)[f.n % (up.length || here.length)], wx = clamp(who.x - STAGE.x, FLOOR.x0, FLOOR.x1), wy = clamp(who.y - STAGE.y, FLOOR.y0, FLOOR.y1);
  let vx = 0, vy = 0;

  if (f.st === 'walk') { // straight after you, one leg after the other
    const dx = wx - f.x, dy = wy - 40 - f.y, d = Math.hypot(dx, dy) || 1, v = f.phase === 2 ? 1.1 : 1.65; if (d > 12) { vx = dx / d * v; vy = dy / d * v * 0.75; }
    if (f.s > [100, 92, 62][f.phase] && ((Math.abs(dx) < 170 && Math.abs(dy) < 100) || f.phase || f.s > 190)) attack(f, wx, wy);
  } else if (f.st === 'raise') { // one leg goes up; its shadow follows you, and then it stays where it is
    if (f.s < LOCK) f.to = [Math.round(f.to[0] + (wx - f.to[0]) * 0.3), Math.round(f.to[1] + (wy - f.to[1]) * 0.3)];
    const l = f.legs[f.k], u = Math.min(1, f.s / 16); l.x = r1(l.from[0] + (f.to[0] - l.from[0]) * u * 0.6); l.y = r1(l.from[1] + (f.to[1] - l.from[1]) * u * 0.6); l.z = Math.round(150 * u); l.up = 0;
    if (f.s >= WARN) { l.from = [l.x, l.y]; set(f, 'stab'); }
  } else if (f.st === 'stab') {
    const l = f.legs[f.k], u = Math.min(1, f.s / 6); l.x = r1(l.from[0] + (f.to[0] - l.from[0]) * u); l.y = r1(l.from[1] + (f.to[1] - l.from[1]) * u); l.z = Math.round(150 * (1 - u * u));
    if (f.s === 6) { l.at = f.t; f.shake = (f.shake ?? 0) + 1; f.marks = [...f.marks.slice(-3), [...f.to]]; }
    if (f.s >= 10) { if (f.quick > 0) { f.quick--; set(f, 'pull'); } else { set(f, 'stuck'); if (!f.told) { f.told = 1; all(here, 'IT IS FROZEN FAST! HIT THAT LEG (E)'); } } }
  } else if (f.st === 'pull') { if (f.s > 12) { f.k = -1; raise(f, wx, wy); f.s = 8; } }
  else if (f.st === 'stuck') { if (f.s > STUCK) { f.k = -1; set(f, 'walk'); all(here, 'IT PULLS ITS LEG OUT AGAIN'); } }
  else if (f.st === 'hurt') { if (f.s > HURT) set(f, 'walk'); }
  else if (f.st === 'crouch') { if (f.s >= CROUCH) { set(f, 'air'); f.to = [wx, wy]; for (const k of alive(f)) f.legs[k].up = 0; } }
  else if (f.st === 'air') { // right up out of the hall; its shadow comes after you, and then it stays
    if (f.s < ALOCK) f.to = [r1(f.to[0] + (wx - f.to[0]) * 0.09), r1(f.to[1] + (wy - f.to[1]) * 0.09)]; f.to = [clamp(f.to[0], -270, 270), clamp(f.to[1], 40, 214)];
    if (f.s > 16) { f.x = f.to[0]; f.y = f.to[1]; }
    if (f.s >= AIR) {
      set(f, 'cage'); plant(f); f.shake = (f.shake ?? 0) + 1; f.in = up.filter(p => !p.hover?.on && caged(f, p.x - STAGE.x, p.y - STAGE.y) < 0.92).map(p => p.id);
      for (const p of here) say(p, f.in.includes(p.id) ? 'CAUGHT! BREAK A BAR FROM INSIDE (E)' : f.in.length ? 'IT HAS ONE OF YOU! BREAK A BAR' : 'MISSED! ALL ITS LEGS SIT FAST. BREAK ONE (E)');
    }
  } else if (f.st === 'cage') { if (f.s > (f.in.length ? CAUGHT : HOLDS)) { f.in = []; set(f, 'walk'); } }
  else if (f.st === 'wind') { f.dir = Math.atan2(wy - f.y, wx - f.x); if (f.s >= WIND) { const v = 4 + f.round * 0.7; set(f, 'spin'); f.vx = Math.cos(f.dir) * v; f.vy = Math.sin(f.dir) * v; f.left = 340 + f.round * 60; if (!f.told2) { f.told2 = 1; all(here, 'IT GETS DIZZY BY ITSELF. SNOWBALLS HELP: E AT A SNOW PILE'); } } }
  else if (f.st === 'spin' || f.st === 'slow') spin(f, wx, wy, here);
  else if (f.st === 'down') { if (f.s > DOWN) { set(f, 'rise'); all(here, 'IT ROLLS BACK ONTO ITS LEGS'); } }
  else if (f.st === 'rise') { if (f.s > 46) { set(f, 'walk'); plant(f); } }
  else set(f, 'walk');
  if (['walk', 'raise', 'stab', 'pull', 'stuck', 'hurt', 'crouch'].includes(f.st)) walk(f, vx, vy);
  if (['spin', 'slow', 'wind', 'rise'].includes(f.st)) for (const k of alive(f)) { const [x, y] = home(k, f.x, f.y); Object.assign(f.legs[k], { x, y, z: 0, up: 0 }); }

  f.snow = f.snow.filter(q => { q.x = r1(q.x + q.vx); q.y = r1(q.y + q.vy); return ++q.t < 90 && Math.abs(q.x) < 450 && q.y > FLOOR.y0 - 20 && q.y < FLOOR.y1 + 20; });
  f.balls = f.balls.filter(b => { if (++b.t < 20) return true; f.hitAt = f.t; if (f.st === 'spin') f.left -= 80; return false; });
  for (const k of [0, 1]) if (f.pile[k] > 0) f.pile[k]--;

  for (const p of here) {
    const down = !!p.keys?.e, tap = down && !p.king.held; if (!down) delete p.king.lock; if (p.king.inv > 0) p.king.inv--; p.lift = 0;
    if (p.king.down > 0) { // out of hearts, but somebody else is still standing: a rest at the side, longer each time (or until the next leg has gone)
      p.frozen = 2; p.king.held = !!p.keys?.e;
      if (--p.king.down === 0) { p.king.hp = Math.max(2, p.king.hp); p.king.inv = 120; say(p, 'THEY PUT YOU BACK ON YOUR FEET'); }
      continue;
    }
    if (f.st === 'cage' && f.in.includes(p.id)) { // the bars hold you, and it squeezes
      const x = p.x - STAGE.x, y = p.y - STAGE.y, d = Math.hypot((x - f.x) / 118, (y - f.y) / 40); if (d > 1) { p.x = STAGE.x + f.x + (x - f.x) / d; p.y = STAGE.y + f.y + (y - f.y) / d; delete p.drift; }
      if (f.s % 130 === 0 && !p.untouched) { if (wound(ws, f, p, here, 'IT SQUEEZES! BREAK A BAR')) return 'lost'; if (p.king.down > 0) continue; }
    }
    const x = p.x - STAGE.x, y = p.y - STAGE.y;
    if (p.king.wait > 0) p.king.wait--;
    if (down && !p.king.lock && !(p.king.wait > 0)) { // (E can be held: it hits a little slower)
      const near = weak(f).filter(q => Math.hypot(x - q[0], y - q[1]) < q[2]).sort((a, b) => Math.hypot(x - a[0], y - a[1]) - Math.hypot(x - b[0], y - b[1]))[0], k = PILES.findIndex(q => Math.hypot(x - q[0], y - q[1]) < 84);
      if (near) { p.king.wait = tap ? 8 : 13; blow(f, here, near[3], 5, p); p.king.held = true; if (f.dying) return null; continue; }
      if (tap && k >= 0 && ['spin', 'wind'].includes(f.st) && !f.pile[k]) { f.pile[k] = 40; f.balls.push({ x: PILES[k][0], y: PILES[k][1], t: 0 }); }
    }
    p.king.held = !!p.keys?.e;
    if (p.king.inv > 0 || p.hover?.on || p.untouched) continue;
    const by = strikes(f, p, x, y); if (!by) continue;
    const d = Math.hypot(x - f.x, y - f.y) || 1; for (let k = 0; k < (by === 'land' ? 12 : 8); k++) { const a = p.x + (x - f.x) / d * 8, b = p.y + (y - f.y) / d * 8; if (!walled(a, b)) { p.x = a; p.y = b; } }
    if (wound(ws, f, p, here)) return 'lost';
  }
  return null;
}
/** A heart gone. True when nobody is left standing. */
function wound(ws, f, p, here, text) {
  p.king.hp--; p.king.inv = INV; p.zapped = (p.zapped ?? 0) + 1; if (text) say(p, text);
  if (p.king.hp > 0) return false;
  if (!here.some(q => q !== p && !(q.king.down > 0))) { ws.fight = null; return true; }
  f.in = f.in.filter(i => i !== p.id); p.king.rests = (p.king.rests ?? 0) + 1; p.king.down = REST * (p.king.rests * 2 - 1); delete p.drift; Object.assign(p, { x: STAGE.x + (f.x > 0 ? -330 : 330), y: STAGE.y + 280 }); say(p, 'THEY CARRY YOU TO THE SIDE. REST A MOMENT');
  return false;
}
function spin(f, wx, wy, here) { // like a top: straight on, off the walls, a little towards you every time
  const slow = f.st === 'slow', k = slow ? Math.max(0, 1 - f.s / SLOW) : 1; f.x += f.vx * k; f.y += f.vy * k;
  if (slow) f.x += (clamp(f.x, -250, 150) - f.x) * 0.05; // (room beside it, for when it lies down)
  const X = 352, a = f.x < -X || f.x > X, b = f.y < 74 || f.y > 262;
  if (a || b) {
    f.x = clamp(f.x, -X, X); f.y = clamp(f.y, 74, 262); if (a) f.vx = -f.vx; if (b) f.vy = -f.vy;
    if (!slow) { const v = Math.hypot(f.vx, f.vy), d = Math.hypot(wx - f.x, wy - f.y) || 1, x = f.vx / v + (wx - f.x) / d * 0.55, y = f.vy / v + (wy - f.y) / d * 0.55, m = Math.hypot(x, y) || 1; f.vx = x / m * v; f.vy = y / m * v; f.shake = (f.shake ?? 0) + 1; f.bump = f.t; }
  }
  if (!slow && f.s % 34 === 10) { const q = f.s * 0.13; for (const s of [0, Math.PI]) f.snow.push({ x: r1(f.x + Math.cos(q + s) * 50), y: r1(f.y + Math.sin(q + s) * 36), vx: r1(Math.cos(q + s) * 2.8), vy: r1(Math.sin(q + s) * 2.2), t: 0 }); }
  if (!slow && --f.left <= 0) { set(f, 'slow'); all(here, 'IT IS DIZZY! GET READY'); }
  if (slow && f.s >= SLOW) { set(f, 'down'); f.x = Math.round(clamp(f.x, -260, 170)); f.y = Math.round(clamp(f.y, 120, 236)); if (!(f.band > 0)) f.band = Math.round(BAND * (1 + (f.crowd - 1) * 0.4)); f.shake = (f.shake ?? 0) + 1; all(here, 'OVER IT GOES! HIT THE GOLD BAND (E)'); }
}

/** For the players' moves (movehits.js). Like every other boss it can be hurt at any moment, only not while it is up in the air. A blow
    on the crown goes to the leg that is nearest to breaking, and on its last three legs to the gold band. What sits fast in the
    floor, or lies there, is hurt half as much again. */
export function foes(ws) {
  const f = ws.fight; if (!f?.legs) return []; const crew = (p, out) => (out ?? [p]).filter(q => q.king), o = { own: true, boss: true, fight: true, push() {}, pull() {}, hold() {} };
  if (f.st === 'air') return [{ x: STAGE.x + f.x, y: STAGE.y - 2000, r: 1, key: 'ccking', hp: 1, max: 1, hit() {}, ...o }]; // (out of reach)
  const open = f.dying || f.t < 0 ? [] : weak(f).map(([x, y, , k]) => ({ x: STAGE.x + x, y: STAGE.y + y - 20, r: k < 0 ? 96 : 40, key: 'ccking' + k, hp: Math.max(1, k < 0 ? f.band : f.legs[k].hp), max: k < 0 ? BAND : LIFE, ...o, hit(p, out, dmg = 3) { blow(f, crew(p, out), k, Math.min(14, dmg * 1.5), p); } }));
  if (open.length) return open;
  const k = f.phase === 2 ? -1 : weakest(f), left = k < 0 ? (f.band > 0 ? f.band : BAND) : f.legs[k].hp;
  return [{ x: STAGE.x + f.x, y: STAGE.y + f.y - 30, r: 84, key: 'ccking', hp: Math.max(1, left), max: k < 0 ? BAND : LIFE, ...o, hit(p, out, dmg = 3) { struck(f, crew(p, out), Math.min(14, dmg), p); } }];
}
/** The leg nearest to breaking; but never the last one on its side. */
function weakest(f) {
  const l = alive(f), side = s => l.filter(k => Math.sign(HIP[k][0]) === s).length, ok = l.filter(k => side(Math.sign(HIP[k][0])) > 1);
  return (ok.length ? ok : l).reduce((a, b) => (f.legs[b].hp < f.legs[a].hp ? b : a));
}
/** A blow on the crown itself, whatever it is doing. */
function struck(f, here, dmg, p) {
  if (f.dying || f.t < 0 || f.st === 'hurt' || f.st === 'rise') return; // (a moment to get its balance back)
  f.rang = f.t; if (!f.told3) { f.told3 = 1; say(p, 'BONG! IT FEELS THAT. WHERE IT SITS FAST, IT HURTS MORE'); }
  if (f.phase === 2) {
    if (f.st === 'spin') { f.left -= dmg * 4; f.hitAt = f.t; }
    if (!(f.band > 0)) f.band = Math.round(BAND * (1 + (f.crowd - 1) * 0.4));
    f.band -= dmg; if (f.band <= 0) topple(f, here); return;
  }
  const k = weakest(f), l = f.legs[k]; l.hp -= dmg; l.rang = f.t; if (l.hp > 0) return;
  for (const i of alive(f)) Object.assign(f.legs[i], { up: 0, z: 0 }); snap(f, here, k);
}
