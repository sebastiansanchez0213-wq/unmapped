// The Lighthouse, from the inside of its mouth. You cannot hurt it. It bites whatever is brightest: so put a lamp down by
// one of the three gold strings that hold its jaws open, get away from it, and let it bite the string through itself.
// It answers with a sweep of its light (it pulls you along), a breath (everything slides to its throat) and quicker bites.
// The arena lies off the map. All in plain numbers, so that it can be saved. No drawing, no input.

export const ARENA = { x: 19000, y: 7600, rx: 392, ry: 214 }, HP = 6, FEET = 26;
export const STRANDS = [[-326, -20], [330, -36], [4, 176]]; // where the string comes through the teeth, from the middle
export const HOMES = [[-96, -112], [104, -104], [0, 62]]; // where the lamps lie
export const STUMPS = [[-168, 66], [186, 78], [-14, -44]], STUMP = [34, 26]; // broken teeth: they stop the light and the breath
export const THROAT = [0, -236];
export const BITE = [92, 62], SWEEP = 170, AIM = 56, BREATH = 170;
const PLAN = [['bite', 'sweep', 'bite', 'breath'], ['breath', 'sweep', 'bite', 'breath', 'twice'], ['sweep', 'breath', 'twice', 'sweep', 'twice', 'breath']], CATCH = 90; // (a lamp needs CATCH ticks on the ground to burn up)

export const onTongue = (x, y) => (x / ARENA.rx) ** 4 + (y / ARENA.ry) ** 4 < 1;
export const atStump = (x, y, m = 0) => STUMPS.some(([a, b]) => Math.abs(x - a) < STUMP[0] + 8 + m && y > b - STUMP[1] - m && y < b + 4 + m);
/** Solid, by your middle. */
export const wall = (x, y) => { const a = x - ARENA.x, b = y + FEET - ARENA.y; return !onTongue(a, b) || atStump(a, b); };
/** Is (x, y) (feet) hidden from (lx, ly) behind a stump? */
export function hidden(lx, ly, x, y) { return STUMPS.some(([a, b]) => { const dx = x - lx, dy = y - ly, L = Math.hypot(dx, dy) || 1, t = ((a - lx) * dx + (b - 8 - ly) * dy) / L; return t > 10 && t < L - 6 && Math.abs((a - lx) * dy - (b - 8 - ly) * dx) / L < STUMP[0] + 6; }); }
export const cone = f => { const u = Math.min(1, f.t / SWEEP), k = f.side; return Math.PI / 2 + k * (1.25 - 2.5 * u); }; // which way the light points in a sweep
export const CONE = 0.2;

export const begin = (players, again) => ({ st: 'open', t: 0, n: 0, plan: 0, cuts: [false, false, false], side: 1, lure: [0, -150], aim: null, again: !!again, lamps: HOMES.map(([x, y], i) => ({ i, x, y, on: false, by: null, out: 0 })), max: again ? HP + 2 : HP, hp: Object.fromEntries(players.map(p => [p.id, again ? HP + 2 : HP])), safe: {}, shake: 0 });
export const count = f => f.cuts.filter(Boolean).length;
const say = (p, text) => { p.notice = text; p.noticeId = (p.noticeId ?? 0) + 1; };
const here = p => [p.x - ARENA.x, p.y + FEET - ARENA.y];
const nudge = (p, dx, dy) => { if (!wall(p.x + dx, p.y)) p.x += dx; if (!wall(p.x, p.y + dy)) p.y += dy; };

/** The lamp near enough to pick up, or null. */
export const lampBy = (f, p) => { const [x, y] = here(p); return f.lamps.find(l => l.by === null && !l.out && Math.hypot(l.x - x, l.y - y) < 46) ?? null; };
export const carried = (f, p) => f.lamps.find(l => l.by === p.id) ?? null;
export function use(f, p) {
  const c = carried(f, p), [x, y] = here(p); if (c) { c.by = null; c.on = true; c.age = 0; c.x = Math.round(x); c.y = Math.round(y + 4); say(p, STRANDS.some(([a, b], i) => !f.cuts[i] && Math.hypot(a - x, (b - y) * 1.2) < 84) ? 'BY THE STRING. NOW GET AWAY FROM IT' : 'THE LAMP IS DOWN, AND BURNS BRIGHTER THAN YOU'); return; }
  const l = lampBy(f, p); if (l) { l.by = p.id; l.on = false; say(p, 'YOU HAVE A LAMP. E PUTS IT DOWN'); }
}
function hurt(ws, f, p, why) {
  if (f.safe[p.id] > 0 || f.hp[p.id] <= 0 || p.untouched) return; f.hp[p.id]--; f.safe[p.id] = 80; p.zapped = 18; const c = carried(f, p); if (c) { const [x, y] = here(p); Object.assign(c, { by: null, on: false, x: Math.round(x), y: Math.round(y) }); } say(p, why);
}
const next = f => { const plan = PLAN[Math.min(2, count(f))], k = plan[f.plan++ % plan.length]; f.t = 0; f.st = k === 'bite' || k === 'twice' ? 'hunt' : k; f.left = k === 'twice' ? 2 : 1; if (k === 'sweep') { f.side = -f.side; } };

// Blows (slash, dash, powers) land on the light it dangles: enough of them and it swings, goes out, and for two seconds nothing
// comes; a lamp that lies ready burns up at once. The strings are for its own teeth alone: no blow skips one.
export const SWAY = 36, DAZE = 110;
const struck = (f, p, dmg) => {
  if (['open', 'hurt', 'daze', 'snap', 'close'].includes(f.st)) return; const quick = f.n - (f.hitAt ?? -99) < 6; f.hitAt = f.n; f.sway = Math.min(SWAY, (f.sway ?? 0) + Math.min(6, dmg ?? 3) * (quick ? 0.3 : 1) * (f.firm > f.n ? 0.25 : 1));
  if (f.sway < SWAY) { if (!f.told) { f.told = 1; say(p, 'YOU HIT ITS LIGHT. IT SWINGS'); } return; }
  Object.assign(f, { sway: 0, firm: f.n + 700, st: 'daze', t: 0, quick: false, aim: null, left: 1 }); f.shake = 20; for (const l of f.lamps) if (l.on && !l.out) l.age = CATCH; say(p, 'ITS LIGHT GOES OUT. QUICK, A LAMP BY A STRING!');
};
export const foes = (state, ws) => { const f = ws.fight; if (!f || f.st === 'close' || !Object.values(state.players ?? {}).some(p => p.fa?.mouth)) return []; return [{ x: ARENA.x + f.lure[0], y: ARENA.y + f.lure[1] - 50, r: 56, key: 'famouth', hp: SWAY - (f.sway ?? 0), max: SWAY, boss: true, name: 'THE LIGHTHOUSE', hit: (p, out, dmg) => struck(f, p, dmg) }]; };

/** One tick. Returns 'won', 'lost' or null. `inside` are the players in the mouth. */
export function tick(ws, f, inside) {
  f.t++; f.n++; if (f.shake > 0) f.shake--; if (f.sway > 0 && f.n - (f.hitAt ?? 0) > 300) f.sway = Math.max(0, f.sway - 0.1); for (const p of inside) if (f.safe[p.id] > 0) f.safe[p.id]--;
  for (const l of f.lamps) { if (l.on) l.age = Math.min(CATCH, (l.age ?? 0) + 1); if (l.by !== null) { const p = inside.find(q => String(q.id) === String(l.by)); if (p) [l.x, l.y] = here(p); else l.by = null; } if (l.out > 0 && --l.out === 0) { [l.x, l.y] = HOMES[l.i]; l.on = false; } }
  const [lx, ly] = f.lure, fly = (x, y, v) => { const d = Math.hypot(x - lx, y - ly); if (d > v) f.lure = [lx + (x - lx) / d * v, ly + (y - ly) / d * v]; else f.lure = [x, y]; return d; };
  const alive = inside.filter(p => f.hp[p.id] > 0), lit = f.lamps.filter(l => l.on && !l.out && (l.age ?? 0) >= CATCH);
  if (f.st === 'open') { fly(0, -110, 2); if (f.t > 90) next(f); }
  else if (f.st === 'hunt') { // to whatever is brightest: a lamp that is down, else you
    let to = null, best = 1e9; for (const [x, y] of lit.length ? lit.map(l => [l.x, l.y]) : alive.map(here)) { const d = Math.hypot(x - lx, y - ly); if (d < best) { best = d; to = [x, y]; } }
    if (to) { const d = fly(to[0], to[1], lit.length ? 4.6 : 3.1 + count(f) * 0.3); if (d < 26 && f.t > (f.quick ? 26 : 84)) { f.aim = [Math.round(to[0]), Math.round(to[1])]; f.st = 'aim'; f.t = 0; } }
  } else if (f.st === 'aim') { if (f.t >= (f.quick ? AIM - 14 : AIM)) { f.st = 'snap'; f.t = 0; } }
  else if (f.st === 'snap') {
    if (f.t === 4) {
      f.shake = 16; const [ax, ay] = f.aim, hit = (x, y, m = 1) => ((x - ax) / (BITE[0] * m)) ** 2 + ((y - ay) / (BITE[1] * m)) ** 2 < 1; let cut = -1;
      for (const l of f.lamps) if (l.on && !l.out && hit(l.x, l.y)) { const i = STRANDS.findIndex(([a, b], q) => !f.cuts[q] && Math.hypot(a - l.x, (b - l.y) * 1.2) < 96); if (i >= 0) cut = i; l.out = 150; l.on = false; }
      for (const p of alive) { const [x, y] = here(p); if (hit(x, y, 0.92)) { hurt(ws, f, p, 'CRUNCH. MOSTLY SUIT, LUCKILY'); const s = Math.sign(x - ax) || 1; for (let k = 0; k < 9; k++) nudge(p, s * 7, (y > ay ? 3 : -3)); } }
      if (cut >= 0) { f.cuts[cut] = true; f.cut = [cut, 0]; f.shake = 40; f.plan = 0; for (const p of inside) say(p, ['', 'IT BIT ITS OWN STRING. TWO LEFT', 'ANOTHER! ONE STRING LEFT', 'THE LAST STRING. SNAP.'][count(f)]); f.st = count(f) === 3 ? 'close' : 'hurt'; f.t = 0; return null; }
    }
    if (f.t >= 22) { if (f.left > 1) { f.left--; f.quick = true; f.st = 'hunt'; f.t = 0; } else { f.quick = false; f.st = 'rest'; f.t = 0; } }
  } else if (f.st === 'rest') { if (f.t > (lit.length ? 12 : 46 - count(f) * 8)) next(f); }
  else if (f.st === 'hurt') { fly(0, -120, 2); if (f.t > 110) next(f); }
  else if (f.st === 'daze') { fly(0, -120, 1.5); if (f.t > DAZE) { if (lit.length) { f.st = 'hunt'; f.t = 40; } else next(f); } }
  else if (f.st === 'sweep') { // the light turns across the floor, and whoever it finds walks to it
    fly(0, -140, 5); if (f.t === 1) for (const p of alive) say(p, 'THE LIGHT TURNS. GET BEHIND A TOOTH'); const a = cone(f);
    if (f.t > 36) for (const p of alive) { const [x, y] = here(p), b = Math.atan2(y - f.lure[1], x - f.lure[0]); if (Math.abs(b - a) < CONE && !hidden(...f.lure, x, y)) { const d = Math.hypot(x - f.lure[0], y - f.lure[1]) || 1; nudge(p, (f.lure[0] - x) / d * 2.7, (f.lure[1] - y) / d * 2.7); f.pull = p.id; if (d < 70) { hurt(ws, f, p, 'YOU SWAM RIGHT INTO IT'); for (let k = 0; k < 8; k++) nudge(p, 0, 7); } } }
    if (f.t >= SWEEP) { f.st = 'rest'; f.t = 0; }
  } else if (f.st === 'breath') { // in goes the water, and everything with it
    fly(0, -170, 4); if (f.t === 1) for (const p of alive) say(p, 'IT BREATHES IN. HIDE BEHIND A TOOTH, OR SWIM');
    if (f.t > 46 && f.t < BREATH) { const drag = (x, y, v) => { const d = Math.hypot(THROAT[0] - x, THROAT[1] - y) || 1; return [(THROAT[0] - x) / d * v, (THROAT[1] - y) / d * v, d]; };
      for (const p of alive) { const [x, y] = here(p); if (hidden(...THROAT, x, y)) continue; const [dx, dy] = drag(x, y, 3.1); nudge(p, dx, dy); if (Math.abs(x) < 84 && y < -150) { hurt(ws, f, p, 'DOWN THE WRONG WAY. IT COUGHS'); for (let k = 0; k < 18; k++) nudge(p, 0, 8); } }
      for (const l of f.lamps) if (l.by === null && !l.out && !hidden(...THROAT, l.x, l.y)) { const [dx, dy, d] = drag(l.x, l.y, 0.7); if (d > 96) { l.x += dx; l.y += dy; } } }
    if (f.t >= BREATH) { f.st = 'rest'; f.t = 0; }
  } else if (f.st === 'close') { fly(0, -60, 1); if (f.t > 210) return 'won'; }
  if (f.cut && f.cut[1] < 60) f.cut[1]++;
  return alive.length ? null : 'lost';
}
