// Auto play for the long quest chain (sim/deep.js): walk to whatever the current step wants and do it, dodging
// the lunges and shots of the creatures and cutting them when they sprawl.

import { CFG, deepOf, stepOf, goal, foeInfo } from '../deep.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function* fightFoe(h, ws, name, f, until) {
  const D = deepOf(ws);
  for (let t = 0; t < 6000 && !f.dead && !until(); t++) {
    const me = h.me, d = dist(me, f);
    if (me.frozen > 0 || me.area !== 'planet') { h.keys(); yield; continue; }
    const aside = (dx, dy, far = 90) => {
      const l = Math.hypot(dx, dy) || 1, px = -dy / l, py = dx / l;
      const off = (me.x - f.x) * px + (me.y - f.y) * py;
      let side = off >= 0 ? 1 : -1;
      const blocked = h.blocked(), bad = (x, y) => blocked(x, y) || h.never?.(x, y) === true || h.avoid?.(x, y) === true;
      if (bad(me.x + px * 60 * side, me.y + py * 60 * side)) side = -side;
      h.step({ x: me.x + px * far * side, y: me.y + py * far * side });
    };
    const shot = D.shots.find(s => Math.hypot(s.x - me.x, s.y - me.y) < 230 && (me.x - s.x) * s.vx + (me.y - s.y) * s.vy > 0);
    if (shot) { aside(shot.vx, shot.vy, 70); yield; continue; }
    const W = foeInfo(name, f).wake;
    if (f.st === 'sprawl') {
      if (d < 70) h.keys(0, 0, true);
      else h.step(f);
    } else if (f.st === 'wind' || f.st === 'lunge') aside(f.dx, f.dy, 110);
    else if (f.st === 'aim') aside(me.x - f.x, me.y - f.y, 90);
    else if (f.st === 'idle' || f.st === 'home') {
      if (d > W * 0.55) yield* h.far(f, W * 0.5);
      else h.keys();
    } else if (d > 170 && f.st === 'stalk') h.step(f); // close enough to make it wind up
    else if (d < 110 && f.st === 'stalk') aside(f.x - me.x, f.y - me.y, 40);
    else h.keys();
    yield;
  }
  h.keys();
}

export function* questPlay(h, name) {
  const cfg = CFG[name], ws = h.ws, stop = cfg.stop ? () => cfg.stop(h) : null;
  for (let guard = 0; guard < 600000; guard++) {
    const D = deepOf(ws);
    if (!D.sites) { h.keys(); yield; continue; }
    const st = stepOf(cfg, D);
    if (!st) break;
    const i0 = D.i, S = D.sites;
    if (stop && stop()) { yield* cfg.shelter(h); continue; }
    if (h.me.area !== 'planet' || cfg.away?.(h.me)) { if (cfg.back) yield* cfg.back(h); else { h.keys(); yield; } continue; }
    if (st.t === 'talk') {
      yield* h.far(S[st.who], 50, stop);
      yield* h.use();
      if (D.i === i0) yield* h.wait(20);
    } else if (st.t === 'gather') {
      const key = Object.keys(S).find(k => S[k].grp === st.grp && !D.taken[k]);
      if (!key) { yield* h.wait(10); continue; }
      yield* h.far(S[key], 40, stop);
      yield* h.hold(() => D.taken[key] || D.i !== i0, 260);
    } else if (st.t === 'read') {
      const key = Object.keys(S).find(k => S[k].grp === st.grp && !D.taken[k]);
      if (!key) { yield* h.wait(10); continue; }
      yield* h.far(S[key], 50, stop);
      yield* h.use();
    } else if (st.t === 'visit') {
      yield* h.far(S[st.at], Math.max(60, S[st.at].r * 0.4), stop);
      yield* h.wait(20);
    } else if (st.t === 'pylons') {
      const key = st.keys[D.n];
      yield* h.far(S[key], 45, stop);
      yield* h.use();
    } else if (st.t === 'fight') {
      const f = D.foes[st.foe];
      if (dist(h.me, f) > 1100) yield* h.far(f, 900, stop);
      yield* fightFoe(h, ws, name, f, () => D.i !== i0 || stop?.());
    } else if (st.t === 'hunt') {
      const f = Object.values(D.foes).filter(q => q.def === st.den && !q.dead).sort((a, b) => dist(h.me, a) - dist(h.me, b))[0];
      if (!f) { yield* h.wait(30); continue; }
      if (dist(h.me, f) > 900) yield* h.far(f, 700, stop);
      yield* fightFoe(h, ws, name, f, () => D.i !== i0 || D.n >= st.total || stop?.());
    } else yield* h.wait(30);
    if (D.i === i0) yield;
  }
  h.keys();
}
