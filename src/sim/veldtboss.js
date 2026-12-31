// The Unpicker, on the great loom. You stand on the cloth: seven strips, wooden beams at both ends. It loosens strips
// (they go slack and gold first) and pulls them out, then plants a spindle leg in the hole to feed. Carry the shuttle
// from one beam to the other along the hole and the cloth closes behind you, round that leg. Four legs, and it is
// caught; then the gold string comes out of it. All in plain numbers, so a fight can be saved and shared.

export const A = { x: 80000, y: 8000 }, ROWS = 7, RH = 56, TOP = -176, LOW = TOP + ROWS * RH, HALF = 330, EDGE = 440;
export const HEARTS = 5, BINDS = 4, INTRO = 170, SLACK = 70, FEED = 450, INV = 80, PULL = 110, DYING = 270;
const { abs, floor, max, min, hypot, sign } = Math;
export const inArena = (x, y) => abs(x - A.x) < 900 && abs(y - A.y) < 900;
const say = (p, s) => { p.notice = s; p.noticeId = (p.noticeId ?? 0) + 1; };
export const rowOf = fy => max(0, min(ROWS - 1, floor((fy - TOP) / RH))), rowY = r => TOP + r * RH + RH / 2;
const roll = (b, n) => { b.seed = (b.seed * 16807 + 11) % 2147483647; return b.seed % n; };
export const HOLD = [-215, -80, 80, 215]; // where its legs wait, along the top beam

export const fresh = () => ({ phase: 'intro', t: 0, n: 0, seed: 77, st: Array(ROWS).fill(0), tm: Array(ROWS).fill(0), fill: Array(ROWS).fill(0), side: Array(ROWS).fill(-1), legs: HOLD.map(x => ({ x, r: -1, on: 0 })), bound: 0, sh: { x: -385, r: 3, by: null }, atk: null, todo: [], pull: 0, look: 0, wound: 0 });
/** Put someone on the loom. */
export function enter(ws, p, k = 0) { ws.boss ??= fresh(); Object.assign(p, { x: A.x - 60 + k * 50, y: A.y + 120, vb: { hp: HEARTS, inv: 60, off: 0 }, face: 'up', frozen: 30 }); delete p.hop; }

/** For the boss test: all four legs woven in, and only the string left to pull. */
export function toEnd(ws, out) { Object.assign(ws.boss, { phase: 'caught', t: 30, atk: null, bound: BINDS, pull: 0, sh: { x: 385, r: 3, by: null } }); ws.boss.legs.forEach((l, i) => { l.on = 2; l.r = [2, 4, 3, 5][i]; }); out.forEach((p, k) => { p.x = A.x - 40 + (k % 3) * 40; p.y = A.y + 36 + floor(k / 3) * 20; }); }

/** Is there cloth or beam under these feet? */
export function floorAt(b, fx, fy) { if (abs(fx) > HALF - 6) return true; const r = rowOf(fy); if (b.st[r] < 2) return true; return b.side[r] < 0 ? fx < -HALF + b.fill[r] : fx > HALF - b.fill[r]; }
export const solid = (ws, x, y) => { const fx = x - A.x, fy = y + 24 - A.y; return abs(fx) > EDGE - 8 || fy < TOP - 4 || fy > LOW + 4; };

function hurt(ws, p, why) {
  const v = p.vb; if (!v || v.inv > 0 || p.untouched || ws.boss.phase === 'caught' || ws.boss.phase === 'dying') return; v.hp--; v.inv = INV; p.zapped = (p.zapped ?? 0) + 1; if (v.hp > 0) say(p, why); const b = ws.boss; if (b.sh.by === p.id) drop(b, p.x - A.x, p.y + 24 - A.y);
}
const drop = (b, fx, fy) => { b.sh = { x: fx < 0 ? -385 : 385, r: rowOf(fy), by: null }; };
const gone = b => b.st.map((s, i) => (s === 2 ? i : -1)).filter(i => i >= 0), taken = (b, r) => b.legs.some(l => l.on === 2 && l.r === r);

const PLANS = [['snip', 'snip'], ['spool', 'snip'], ['needles', 'spool'], ['shear', 'needles', 'snip'], ['spool', 'shear', 'snip']];
function begin(b, kind, p) {
  const fx = p.x - A.x, fy = p.y + 24 - A.y; b.atk = { k: kind, t: 0, x: Math.round(fx), y: Math.round(fy), d: roll(b, 2) ? 1 : -1, r: min(ROWS - 2, max(0, rowOf(fy) - roll(b, 2))) }; b.n++;
  if (kind === 'needles') { const s = roll(b, 3); b.atk.p = [-2, -1, 0, 1, 2].map(i => [Math.round(max(-400, min(400, fx + i * (s === 1 ? 30 : 86)))), Math.round(max(TOP + 20, min(LOW - 14, fy + i * (s === 0 ? 0 : s === 1 ? 62 : 40) * b.atk.d)))]); }
}
export const TIMES = { snip: [46, 70], needles: [54, 78], spool: [52, 150], shear: [64, 128] };
/** Where the spool or the shears have got to. */
export const crossing = a => (a.k === 'spool' ? -470 + (a.t - 52) * 9.8 : -470 + (a.t - 64) * 15) * a.d;
function attack(ws, b, out) {
  const a = b.atk; a.t++; const who = out.reduce((m, p) => (!m || hypot(p.x - A.x - a.x, p.y + 24 - A.y - a.y) < hypot(m.x - A.x - a.x, m.y + 24 - A.y - a.y) ? p : m), null);
  if (a.k === 'snip' && a.t < 26 && who) { a.x = Math.round(a.x + (who.x - A.x - a.x) * 0.3); a.y = Math.round(a.y + (who.y + 24 - A.y - a.y) * 0.3); }
  for (const p of out) {
    const fx = p.x - A.x, fy = p.y + 24 - A.y;
    if (a.k === 'snip' && a.t >= 46 && a.t < 53 && hypot(fx - a.x, (fy - a.y) * 1.3) < 44) hurt(ws, p, 'SNIP! IT TOOK A LITTLE OF YOU');
    if (a.k === 'needles' && a.t >= 54 && a.t < 60 && a.p.some(([x, y]) => hypot(fx - x, (fy - y) * 1.3) < 34)) hurt(ws, p, 'A NEEDLE LEG, RIGHT THROUGH THE SLEEVE');
    if (a.k === 'spool' && a.t > 52 && abs(fx - crossing(a)) < 38 && abs(fy - a.y) < 32) hurt(ws, p, 'FLATTENED BY A SPOOL');
    if (a.k === 'shear' && a.t > 64 && abs(fx - crossing(a)) < 40 && fy > TOP + a.r * RH && fy < TOP + (a.r + 2) * RH) hurt(ws, p, 'THE LONG SHEARS GOT YOU');
  }
  if (a.k === 'shear' && a.t === 112) { const r = a.r + (a.d > 0 ? 0 : 1); if (!b.st[r] && !taken(b, r) && gone(b).length < 4) { b.st[r] = 1; b.tm[r] = 0; } }
  if (a.t >= TIMES[a.k][1]) b.atk = null;
}

/** What the players' moves can hit: a leg in a hole (each blow holds it there a little longer) and the body above (enough blows and it drops what it is doing). */
export const SORE = 36;
export function foe(ws) {
  const b = ws.boss; if (!b || b.phase === 'intro' || b.phase === 'dying' || b.phase === 'caught') return []; const list = [];
  b.legs.forEach((l, i) => { if (l.on === 1) list.push({ x: A.x, y: A.y + rowY(l.r) - 20, r: 46, key: 'vu' + i, boss: true, fight: true, hit(p, out, dmg) { b.shake = Math.max(b.shake ?? 0, 6); if (b.phase === 'feed' && (b.kept ?? 0) < 260) { const n = min(dmg || 0, 10) * 5; b.kept = (b.kept ?? 0) + n; b.t = max(1, b.t - n); say(p, 'IT FLINCHES, AND STAYS A LITTLE LONGER'); } } }); });
  list.push({ x: A.x, y: A.y + TOP - 34, r: 96, key: 'vub', boss: true, fight: true, max: SORE, hp: SORE - (b.sore ?? 0), hit(p, out, dmg) {
    b.shake = Math.max(b.shake ?? 0, 6); if (b.phase !== 'attack' || b.calm > 0) return; b.sore = (b.sore ?? 0) + max(0, min(dmg || 0, 10)); if (b.sore < SORE) return;
    b.sore = 0; b.calm = 500; b.atk = null; b.todo = []; for (const q of out ?? [p]) if (q.vb) say(q, 'IT DROPS ITS SCISSORS. GET THE SHUTTLE READY');
  } });
  return list;
}

/** One tick of the fight. won and lost are called when it ends. */
export function tick(ws, players, won, lost) {
  const b = ws.boss, out = players.filter(p => p.vb && inArena(p.x, p.y)); if (!b) return; if (!out.length) { ws.boss = null; return; }
  b.t++; if (b.calm > 0) b.calm--; if (b.phase !== 'feed') b.kept = 0; for (const p of out) { if (p.vb.inv > 0) p.vb.inv--; }
  for (let r = 0; r < ROWS; r++) { b.tm[r]++; if (b.st[r] === 1 && b.tm[r] > SLACK) { b.st[r] = 2; b.tm[r] = 0; b.fill[r] = 0; b.wound++; } if (b.st[r] === 2 && b.fill[r] > 0 && b.sh.by === null) b.fill[r] = max(0, b.fill[r] - 1.5); }
  // the shuttle: step on it to take it; along a hole, it lays the cloth before your feet
  if (b.sh.by !== null && !out.some(p => p.id === b.sh.by)) drop(b, b.sh.x, rowY(b.sh.r)); const fighting = b.phase !== 'caught' && b.phase !== 'dying';
  for (const p of out) {
    const fx = p.x - A.x, fy = p.y + 24 - A.y, r = rowOf(fy);
    if (p.vb.fall > 0) { p.frozen = 2; if (--p.vb.fall === 0) { Object.assign(p, { x: A.x + (fx < 0 ? -390 : 390), y: A.y + rowY(r) - 24, frozen: 12 }); p.vb.inv = 0; hurt(ws, p, 'YOU FELL THROUGH. THE ROPES SWING YOU BACK UP'); } continue; }
    if (fighting && b.sh.by === null && hypot(fx - b.sh.x, fy - rowY(b.sh.r)) < 44) { b.sh.by = p.id; say(p, gone(b).length ? 'THE SHUTTLE! CARRY IT ACROSS A HOLE' : 'THE SHUTTLE. WAIT FOR A HOLE, THEN CROSS IT'); }
    if (b.sh.by === p.id) {
      b.sh.x = fx; b.sh.r = r;
      if (b.st[r] === 2) {
        if (b.fill[r] < 30 && abs(fx) > HALF - 30) b.side[r] = fx < 0 ? -1 : 1;
        const run = b.side[r] < 0 ? fx + HALF : HALF - fx; if (run > -60 && run < b.fill[r] + 70) b.fill[r] = max(b.fill[r], min(HALF * 2, run + 46));
        if (b.fill[r] >= HALF * 2 - 8) { // across: the strip is whole, and whatever stood in it is caught
          b.st[r] = 0; b.fill[r] = 0; b.tm[r] = 0; const l = b.legs.find(q => q.on === 1 && q.r === r);
          if (l) { l.on = 2; b.bound++; b.shake = 40; for (const q of out) say(q, b.bound < BINDS ? `A LEG IS WOVEN IN! ${BINDS - b.bound} TO GO` : 'ALL FOUR LEGS! IT IS CAUGHT'); } else say(p, 'GOOD AS NEW');
        }
      }
    }
    if (!floorAt(b, fx, fy)) { if (++p.vb.off > 5) { p.vb.off = 0; p.vb.fall = 26; if (b.sh.by === p.id) drop(b, fx, fy); } } else p.vb.off = 0;
  }
  if (b.shake > 0) b.shake--;
  if (b.phase === 'intro') { if (b.t === 60) for (const p of out) say(p, 'THE UNPICKER WEARS EVERY ROOF IN TOWN'); if (b.t >= INTRO) next(b, 'attack'); }
  else if (b.phase === 'attack') {
    if (b.atk) attack(ws, b, out); else if (b.t > 24) { if (b.todo.length) { begin(b, b.todo.shift(), out[roll(b, out.length)]); } else next(b, 'slack'); }
  } else if (b.phase === 'slack') {
    if (b.t === 1) { const near = b.sh.r, open = b.st.map((s, i) => i).filter(i => !b.st[i] && !taken(b, i)).sort((i, j) => abs(i - near) - abs(j - near)), k = b.bound > 1 ? 2 : 1; const want = gone(b).filter(i => !taken(b, i)).length; for (const i of open.slice(0, max(0, min(k + (b.bound ? 1 : 0), 4 - want)))) { b.st[i] = 1; b.tm[i] = 0; } for (const p of out) say(p, 'THE GOLD STRIPS ARE COMING LOOSE! GET OFF'); }
    if (b.t > SLACK + 16) { // a leg goes down in the hole nearest the shuttle
      const holes = gone(b).filter(i => !taken(b, i)).sort((i, j) => abs(i - b.sh.r) - abs(j - b.sh.r)), free = b.legs.filter(l => l.on === 0); if (!holes.length) return next(b, 'attack'); const k = min(b.bound > 1 ? 2 : 1, holes.length, free.length);
      for (let i = 0; i < k; i++) { free[i].on = 1; free[i].r = holes[i]; } next(b, 'feed'); for (const p of out) say(p, b.bound ? 'IT FEEDS. WEAVE IT IN' : 'IT STANDS IN THE HOLE. WEAVE IT IN WITH THE SHUTTLE');
    }
  } else if (b.phase === 'feed') {
    if (b.atk) attack(ws, b, out); else if (b.t % 170 === 120 && b.bound) begin(b, 'snip', out[roll(b, out.length)]);
    if (b.bound >= BINDS) { b.atk = null; b.st = b.st.map(() => 0); next(b, 'caught'); b.sh.by = null; return; }
    if (!b.legs.some(l => l.on === 1) && b.t > 30) next(b, 'attack'); else if (b.t > FEED) { for (const l of b.legs) if (l.on === 1) { l.on = 0; l.r = -1; } next(b, 'attack'); for (const p of out) say(p, 'IT PULLED ITS LEG FREE'); }
  } else if (b.phase === 'caught') {
    const at = out.find(p => p.keys?.e && hypot(p.x - A.x, p.y + 24 - A.y - 30) < 105); if (b.t === 50) for (const p of out) say(p, 'HOLD E AND PULL THE GOLD STRING OUT OF IT'); b.pull = at ? b.pull + 1 : max(0, b.pull - 1); if (b.pull >= PULL) next(b, 'dying');
  } else if (b.phase === 'dying') { if (b.t === 40) for (const p of out) say(p, 'THE PATTERNS KNOW THE WAY HOME'); if (b.t >= DYING) { ws.boss = null; won(out); return; } }
  for (const p of out) if (p.vb.hp <= 0) lost(p); if (!out.some(p => p.vb)) ws.boss = null;
}
function next(b, phase) { b.phase = phase; b.t = 0; if (phase === 'attack') { b.todo = [...PLANS[min(PLANS.length - 1, b.bound + (b.cycle ? 1 : 0))]]; b.cycle = (b.cycle ?? 0) + 1; if (b.cycle === 1) b.todo = ['snip', 'spool']; } }
export const caught = b => b.phase === 'caught' || b.phase === 'dying';
/** Something for E on the loom: only the string at the end. */
export const target = (ws, p) => (ws.boss?.phase === 'caught' && hypot(p.x - A.x, p.y + 24 - A.y - 30) < 105 ? { x: A.x, y: A.y + 20 } : null);
export function next2(ws, p) { const b = ws.boss; if (!b) return null; if (caught(b)) return { x: A.x, y: A.y + 20 }; return b.sh.by === null ? { x: A.x + b.sh.x, y: A.y + rowY(b.sh.r) } : null; }
