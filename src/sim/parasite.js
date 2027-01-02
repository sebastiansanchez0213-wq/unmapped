// THE PARASITE of Derma (dermastory.js): a long pale blind thing with four hooks round its mouth. It lived under the skin.
// The cure is in the navel, its four tunnels are shut, and it comes up. Three ways it fights:
//   0  it runs under the floor as a lump, bursts out where the ground swells, and throws itself down in a line. Then it lies there
//   1  holes open and it spits out of them. Hit them shut (E): out of the last one it comes up, and sticks fast (twice)
//   2  it goes for the skin on your suit and holds on. Tear free (E, E, E) and it falls over
// (x, y) of everything counts from the middle of the ARENA. No drawing, no input.

export const ARENA = { x: 12000, y: 15800 };
export const FLOOR = { x0: -430, x1: 430, y0: -150, y1: 246 };
export const HEARTS = 5, INTRO = 150, INV = 80, REST = 420, DYING = 260;
export const WARN = 54, AIM = 46, FALL = 80, LIE = 150, STUN = 230, STUCK = 330, HOLD = 44, POKE = 44, SPIT = 112, TEAR = 9;
export const LONG = 240, SNATCH = 330, WIDE = 42, BURST = 76, REACH = 104;
export const LIFE = [260, 120, 320];
export const HOLES = [[-310, -36], [310, -36], [-220, 172], [220, 172], [0, 50]];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r1 = v => Math.round(v * 10) / 10;
export const walled = (wx, wy) => { const x = wx - ARENA.x, y = wy - ARENA.y; return x < FLOOR.x0 || x > FLOOR.x1 || y < FLOOR.y0 || y > FLOOR.y1; };
const say = (p, text) => { p.notice = text; p.noticeId = (p.noticeId ?? 0) + 1; };
const all = (here, text) => { for (const p of here) say(p, text); };
const set = (f, st) => { f.st = st; f.s = 0; };
const far = (ax, ay, bx, by) => Math.hypot(ax - bx, (ay - by) * 1.25);
const more = f => 1 + (f.crowd - 1) * 0.4;
const inside = (x, y, m = 60) => [Math.round(clamp(x, FLOOR.x0 + m, FLOOR.x1 - m)), Math.round(clamp(y, FLOOR.y0 + 110, FLOOR.y1 - m / 2))]; // (it is tall: so far down that you see the whole of it)
export const openHoles = f => f.holes.filter(h => !h.gone);
const dig = (f, n) => { f.holes = HOLES.slice(0, n).map(([x, y]) => ({ x, y, k: 0 })); };

export function begin(ws, out) {
  const n = out.length;
  ws.worm = { t: -INTRO, st: 'run', s: 0, n: 0, x: 0, y: 0, a: 1.57, phase: 0, round: 0, hp: Math.round(LIFE[0] * (1 + (n - 1) * 0.4)), holes: [], gobs: [], cracks: [], grab: null, crowd: n, hits: 0, shake: 0, dying: 0 };
  out.forEach((p, k) => { p.lift = 0; delete p.drift; delete p.sink; delete p.fling; Object.assign(p, { x: ARENA.x + (k - (n - 1) / 2) * 70, y: ARENA.y + 200, face: 'up', frozen: 70, worm: { hp: HEARTS, inv: 60 } }); });
}
/** The fight one blow from done. */
export function lastStep(ws, out) {
  begin(ws, out); Object.assign(ws.worm, { t: 1, phase: 2, hp: 5, st: 'lie', s: -600, x: 0, y: 40, a: 0.3 });
  for (const p of out) { p.frozen = 0; p.worm.lock = true; say(p, 'ONE BLOW LEFT. E: HIT IT'); }
}

/** Where it can be hit now: [x, y, reach]. */
export function weak(f) {
  if (f.dying || f.t < 0) return [];
  if (f.st === 'lie' || f.st === 'stun') return [[f.x, f.y, REACH], [f.x + Math.cos(f.a) * 130, f.y + Math.sin(f.a) * 104, REACH]];
  return ['up', 'stuck', 'spit', 'hold'].includes(f.st) ? [[f.x, f.y, REACH]] : [];
}
/** The way a thrown body lies on the floor: how far along the line and how far beside it (x, y) is. */
const beside = (f, x, y) => { const dx = x - f.x, dy = (y - f.y) * 1.25, c = Math.cos(f.a), s = Math.sin(f.a); return [dx * c + dy * s, Math.abs(-dx * s + dy * c)]; };

function blow(f, here, dmg, under = false) { // (under: a power, through the floor)
  if (f.dying || (!under && !weak(f).length)) return;
  f.hp -= f.st === 'spit' && !under ? dmg * 0.5 : dmg; f.hurt = f.t;
  if (f.hp > 0) return;
  f.hits++; f.shake++; f.gobs = [];
  if (f.grab) f.grab = null;
  for (const p of here) { if (f.phase === 1 && f.round) p.worm.hp = Math.min(HEARTS, p.worm.hp + 1); if (p.worm.down > 1) p.worm.down = 1; }
  if (f.phase === 0) { f.phase = 1; f.hp = Math.round(LIFE[1] * more(f)); dig(f, 4); set(f, 'dive'); return all(here, 'IT TEARS HOLES IN THE SKIN! HIT A HOLE (E) TO SHUT IT'); }
  if (f.phase === 1 && !f.round) { f.round = 1; f.hp = Math.round(LIFE[1] * more(f)); dig(f, 5); set(f, 'dive'); return all(here, 'IT PULLS LOOSE. SHUT THE HOLES ONCE MORE'); }
  if (f.phase === 1) { f.phase = 2; f.hp = Math.round(LIFE[2] * more(f)); f.holes = []; set(f, 'dive'); return all(here, 'NOWHERE LEFT TO HIDE. NOW IT WANTS ITS SKIN BACK: YOURS'); }
  f.dying = 1; all(here, 'IT LETS GO');
}

/** A heart gone. True when nobody is left standing. */
function wound(ws, f, p, here, text) {
  if (p.worm.inv > 0 || p.hover?.on || p.untouched || p.sink) return false;
  p.worm.hp--; p.worm.inv = INV; p.zapped = (p.zapped ?? 0) + 1; if (text) say(p, text);
  if (p.worm.hp > 0) return false;
  if (!here.some(q => q !== p && !(q.worm.down > 0))) { ws.worm = null; return true; }
  if (f.grab?.id === p.id) { f.grab = null; set(f, 'dive'); }
  p.worm.rests = (p.worm.rests ?? 0) + 1; p.worm.down = REST * p.worm.rests; Object.assign(p, { x: ARENA.x + (f.x > 0 ? -400 : 400), y: ARENA.y + 236 }); say(p, 'YOU ARE DOWN. REST A MOMENT');
  return false;
}

/** One tick. 'won' or 'lost' when it is over. */
export function tick(ws, out) {
  const f = ws.worm, here = out.filter(p => p.worm);
  if (!f) { for (const p of here) delete p.worm; return null; }
  if (!here.length) { ws.worm = null; return null; }
  if (f.dying) { for (const p of here) if (p.worm.down > 0) p.worm.down = 0; if (++f.dying < DYING) return null; ws.worm = null; return 'won'; }
  if (++f.t < 0) { if (f.t === -120) all(here, 'THE CURE GOES DOWN. SOMETHING COMES UP'); if (f.t === -1) all(here, 'STEP OFF THE GROUND WHERE IT SWELLS'); return null; }
  f.s++;
  const up = here.filter(p => !(p.worm.down > 0)), who = (up.length ? up : here)[f.n % (up.length || here.length)], wx = clamp(who.x - ARENA.x, FLOOR.x0, FLOOR.x1), wy = clamp(who.y - ARENA.y, FLOOR.y0, FLOOR.y1);
  const hurt = (test, text) => { for (const p of here) if (!(p.worm.down > 0) && test(p.x - ARENA.x, p.y - ARENA.y, p) && wound(ws, f, p, here, text)) return true; return false; };
  const crawl = (x, y, v) => { const d = Math.hypot(x - f.x, y - f.y) || 1, g = Math.min(v, d); f.x = r1(f.x + (x - f.x) / d * g); f.y = r1(f.y + (y - f.y) / d * g); return d - g; };

  if (f.st === 'run') { // a lump under the floor, after you
    const d = crawl(...inside(wx, wy), 2.7 + f.phase * 0.3 + Math.min(1.2, f.s * 0.006));
    if ((f.s > 80 && d < 24) || f.s > 190) set(f, 'swell');
  } else if (f.st === 'swell') { // the ground swells, and stays where it is
    if (f.s >= WARN) {
      set(f, f.phase === 1 ? 'stuck' : 'up'); f.shake++; f.cracks = [...f.cracks.slice(-3), [f.x, f.y]]; f.a = Math.atan2((wy - f.y) * 1.25, wx - f.x);
      if (hurt((x, y) => far(x, y, f.x, f.y) < BURST, 'IT CAME UP UNDER YOU')) return 'lost';
      if (f.phase === 1) all(here, 'IT STICKS FAST! HIT IT (E)');
    }
  } else if (f.st === 'up') { // it stands, picks a line, and throws itself along it
    const v = f.phase === 2 && f.n % 3 !== 2; f.snatch = v;
    if (f.s < AIM) f.a = Math.round(Math.atan2((wy - f.y) * 1.25, wx - f.x) * 100) / 100;
    if (f.s >= FALL) {
      f.shake++; f.n++;
      if (v) { // the hooks shoot out, for the skin on your suit
        const got = up.find(p => { if (p.worm.inv > 0 || p.hover?.on || p.untouched || p.sink) return false; const [a, b] = beside(f, p.x - ARENA.x, p.y - ARENA.y); return a > 0 && a < SNATCH && b < WIDE; });
        if (got) { f.grab = { id: got.id, left: TEAR, t: 0 }; got.worm.held = true; set(f, 'hold'); say(got, 'IT HAS YOUR SKIN! PRESS E, E, E TO TEAR FREE'); } else set(f, 'lie');
      } else { set(f, 'lie'); if (hurt((x, y) => { const [a, b] = beside(f, x, y); return a > -30 && a < LONG && b < WIDE; }, 'IT FELL ON YOU')) return 'lost'; }
      if (f.st === 'lie' && !f.told) { f.told = 1; all(here, 'IT LIES FLAT. HIT IT (E)'); }
    }
  } else if (f.st === 'lie') { if (f.s > LIE - f.phase * 25) set(f, 'dive'); }
  else if (f.st === 'stun') { if (f.s > STUN) set(f, 'dive'); }
  else if (f.st === 'stuck') { if (f.s > STUCK) { set(f, 'dive'); for (const h of f.holes.slice(0, 2)) { h.gone = false; h.k = 0; } all(here, 'IT GETS LOOSE. TWO HOLES ARE OPEN AGAIN'); } }
  else if (f.st === 'dive') { if (f.s > 40) set(f, f.phase === 1 ? 'seek' : 'run'); }
  else if (f.st === 'seek') { // from hole to hole under the floor
    const list = openHoles(f); if (list.length === 1) { const h = list[0]; if (crawl(h.x, h.y, 6) < 2) { h.gone = true; set(f, 'swell'); f.s = 6; all(here, 'ONE HOLE LEFT. HERE IT COMES!'); } }
    else { if (f.s === 1 || !list.includes(f.holes[f.k])) { const ok = list.filter(h => f.holes.indexOf(h) !== f.k); f.k = f.holes.indexOf(ok[(f.t * 7 + f.n * 3) % ok.length]); f.n++; } const h = f.holes[f.k]; if (crawl(h.x, h.y, 5) < 2 && f.s > 46) set(f, 'peek'); }
  } else if (f.st === 'peek') { // the rim of the hole swells, then it is out
    if (f.s >= POKE) { set(f, 'spit'); if (hurt((x, y) => far(x, y, f.x, f.y) < 58, 'IT CAME OUT RIGHT THERE')) return 'lost'; }
  } else if (f.st === 'spit') {
    if ([26, 56, 86].includes(f.s)) { const d = Math.hypot(wx - f.x, wy - f.y) || 1, v = 3.4; f.gobs.push({ x: f.x, y: f.y, vx: r1((wx - f.x) / d * v), vy: r1((wy - f.y) / d * v), t: 0 }); }
    if (f.s > SPIT) set(f, 'seek');
  } else if (f.st === 'hold') { // it has somebody by the skin
    const g = f.grab, p = here.find(q => q.id === g?.id && !(q.worm.down > 0));
    if (!p) { f.grab = null; set(f, 'dive'); } else {
      g.t++; p.frozen = 2; g.at = [Math.round(p.x), Math.round(p.y)]; const x = p.x - ARENA.x, y = p.y - ARENA.y, d = Math.hypot(x - f.x, y - f.y) || 1; if (d > 96) { p.x -= (x - f.x) / d * 3; p.y -= (y - f.y) / d * 3; }
      const down = !!p.keys?.e; if (down && !p.worm.held) { g.left--; f.hurt = f.t; p.worm.off = f.t; } p.worm.held = down;
      if (g.left <= 0) { f.grab = null; f.shake++; p.worm.inv = 60; p.worm.lock = true; const [a, b] = inside(p.x - ARENA.x + (x - f.x) / d * 40, p.y - ARENA.y + (y - f.y) / d * 30, 10); p.x = ARENA.x + a; p.y = ARENA.y + b; f.a = Math.atan2((f.y - y) * 1.25, f.x - x); set(f, 'stun'); all(here, 'A PIECE OF SKIN COMES OFF. IT FALLS OVER! HIT IT'); } else if (g.t % 150 === 0) { p.worm.inv = 0; if (wound(ws, f, p, here, 'IT SQUEEZES! E, E, E')) return 'lost'; }
    }
  } else set(f, 'dive');

  f.gobs = f.gobs.filter(q => { q.x = r1(q.x + q.vx); q.y = r1(q.y + q.vy); return ++q.t < 200 && Math.abs(q.x) < 470 && q.y > FLOOR.y0 - 30 && q.y < FLOOR.y1 + 30; });
  if (f.gobs.length && hurt((x, y, p) => { const i = f.gobs.findIndex(q => far(x, y, q.x, q.y) < 26); if (i < 0) return false; if (!(p.worm.inv > 0)) f.gobs.splice(i, 1); return true; })) return 'lost';

  for (const p of here) {
    const w = p.worm, down = !!p.keys?.e; if (!down) delete w.lock; if (w.inv > 0) w.inv--; if (w.wait > 0) w.wait--; if (w.sunk > 0) w.sunk--;
    if (w.down > 0) { p.frozen = 2; if (--w.down === 0) { w.hp = Math.max(2, w.hp); w.inv = 120; say(p, 'UP YOU GET'); } continue; }
    if (f.grab?.id === p.id || p.sink) continue;
    const x = p.x - ARENA.x, y = p.y - ARENA.y; w.pull = -1;
    if (down && !w.lock) {
      if (weak(f).some(q => Math.hypot(x - q[0], y - q[1]) < q[2])) { if (!(w.wait > 0)) { w.wait = w.held ? 13 : 8; blow(f, here, 5); if (f.dying) return null; } w.held = down; continue; }
      const k = f.holes.findIndex(h => !h.gone && Math.hypot(x - h.x, y - h.y) < 84);
      if (k >= 0 && openHoles(f).length > 1 && !(f.k === k && ['peek', 'spit'].includes(f.st))) { const h = f.holes[k]; w.pull = k; h.k += w.held ? 0 : Math.ceil(HOLD / 3); if (h.k >= HOLD) { h.gone = true; f.shake++; const n = openHoles(f).length; all(here, n > 1 ? `SHUT! ${n - 1} MORE` : 'ONLY ONE HOLE LEFT'); } }
    }
    w.held = down;
  }
  return null;
}
/** E on the skin, stage four: under it for a moment. May they, now? (with it right below you, it has you by the foot) */
export function maySink(f, p) { return !!p.worm && !f.dying && f.t > 0 && !f.grab && !(p.worm.sunk > 0) && !(p.worm.down > 0) && !p.worm.lock && !weak(f).some(q => Math.hypot(p.x - ARENA.x - q[0], p.y - ARENA.y - q[1]) < q[2] + 20) && !f.holes.some(h => !h.gone && Math.hypot(p.x - ARENA.x - h.x, p.y - ARENA.y - h.y) < 100); }

/** For the players' moves (movehits.js). Like every other boss it can be hurt at any moment, also as a lump under the floor. Out in the
    open it is hurt half as much again. (Only while it dives, for a breath, nothing lands.) */
export function foes(ws) {
  const f = ws.worm; if (!f) return []; const o = { own: true, boss: true, fight: true, push() {}, pull() {}, hold() {} }, crew = (p, out) => (out ?? [p]).filter(q => q.worm), list = weak(f), max = Math.round(LIFE[f.phase] * more(f));
  if (f.dying || f.t < 0 || f.st === 'dive') return [{ x: ARENA.x, y: ARENA.y - 4000, r: 1, key: 'worm', hp: 1, max: 1, hit() {}, ...o }]; // (out of reach)
  const [x, y] = list[0] ?? [f.x, f.y], bare = list.length && f.st !== 'spit' ? 1.5 : 1;
  return [{ x: ARENA.x + x, y: ARENA.y + y - (list.length ? 30 : 10), r: 62, key: 'worm', hp: Math.max(1, f.hp), max, ...o, hit(p, out, dmg = 3) {
    if (f.st === 'dive') return;
    if (!list.length && !f.told3) { f.told3 = 1; say(p, 'IT FEELS THAT THROUGH THE FLOOR'); }
    blow(f, crew(p, out), Math.min(14, dmg * bare), true);
  } }];
}
