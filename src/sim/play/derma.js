// DERMA: follow the story (dermastory.js): the sting, the four tunnels, the cure, and the Parasite.

import { poolsIn, wet, NAVEL } from '../derma.js';
import * as T from '../dermastory.js';
import * as W from '../parasite.js';

const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/** One step toward a point. */
function toward(h, x, y, e = false, r = 6) {
  let dx = x - h.me.x, dy = y - h.me.y; if (!h.me.worm) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; } // (off the arena you go one way at a time)
  h.keys(Math.abs(dx) > r ? Math.sign(dx) : 0, Math.abs(dy) > r ? Math.sign(dy) : 0, e, false);
}

const DO = [
  function* pores(h) {
    for (let i = 0; i < 90 && !h.ws.tale.shut[0]; i++) { const at = () => { const [a, b] = T.PORES[h.ws.tale.pore.k]; return { x: T.TUNNELS[0].x + a, y: T.TUNNELS[0].y + b }; }; yield* h.walk(at, 70); yield* h.use(); }
  },
  function* valve(h) {
    yield* h.walk({ x: T.VALVE_AT.x, y: T.VALVE_AT.y + 60 }, 60);
    for (let i = 0; i < 12 && !h.ws.tale.shut[1]; i++) { yield* h.hold(() => h.ws.tale.shut[1] || h.ws.tale.turn.p > 0.68, 300); yield* h.wait(20); }
  },
  function* flakes(h) { // round to the outer side of each, then straight in with it
    const c = T.TUNNELS[2], left = () => h.ws.tale.flakes.findIndex(q => !q[2]);
    for (let go = 0; go < 40 && !h.ws.tale.shut[2]; go++) {
      const q = h.ws.tale.flakes[left()], d = gap({ x: q[0], y: q[1] }, c) || 1, ux = (q[0] - c.x) / d, uy = (q[1] - c.y) / d, was = left(), me = h.me;
      if ((me.x - q[0]) * ux + (me.y - q[1]) * uy < 30) { const s = Math.sign(-(me.x - q[0]) * uy + (me.y - q[1]) * ux) || 1; yield* h.walk({ x: q[0] - uy * 130 * s, y: q[1] + ux * 130 * s }, 16); }
      yield* h.walk({ x: q[0] + ux * 92, y: q[1] + uy * 92 - 14 }, 9);
      for (let n = 0; n < 260 && left() === was && !h.ws.tale.shut[2]; n++) {
        const a = q[0] - h.me.x, b = q[1] - 14 - h.me.y, e = Math.hypot(c.x - q[0], c.y - q[1]) || 1, turn = Math.abs(a * (c.y - q[1]) - b * (c.x - q[0])) / e; if (turn > 34) break;
        toward(h, q[0], q[1] - 14); yield; // (straight at it: whichever way is longer, so it stays behind the flake)
      }
    }
  },
  function* zip(h) {
    for (let i = 0; i < 8 && !h.ws.tale.shut[3]; i++) { yield* h.walk({ x: T.zipX(h.ws.tale.zip) - 20, y: T.TUNNELS[3].y + 30 }, 20); for (let n = 0; n < 700 && !h.ws.tale.shut[3]; n++) { h.keys(h.me.x < T.zipX(h.ws.tale.zip) + 30 ? 1 : 0, 0, true); yield; } }
  },
];

/** The fight, the way anybody would do it: off the swelling ground, out of the line, then hit it. */
export function* parasite(h) {
  const at = () => ({ x: h.me.x - W.ARENA.x, y: h.me.y - W.ARENA.y }), to = (x, y, e) => toward(h, W.ARENA.x + Math.max(-420, Math.min(420, x)), W.ARENA.y + Math.max(-144, Math.min(240, y)), e, 5);
  for (let n = 0; n < 40000 && h.ws.worm; n++) {
    yield; const f = h.ws.worm, w = h.me.worm; if (!w || !f) continue; const m = at();
    const d = Math.hypot(m.x - f.x, m.y - f.y), away = r => { // the freest of eight ways out, and the one you are on already if it is as good
      let best = null, most = -1; for (let k = 0; k < 8; k++) { const x = Math.max(-415, Math.min(415, f.x + Math.cos(k * 0.785) * r)), y = Math.max(-140, Math.min(236, f.y + Math.sin(k * 0.785) * r)), v = Math.hypot(x - f.x, y - f.y) - Math.hypot(x - m.x, y - m.y) * 0.6 + k; if (v > most) { most = v; best = [x, y]; } } to(...best); };
    if (h.slow && ((f.st === 'swell' && f.s < h.slow) || (f.st === 'up' && f.s < W.AIM + h.slow * 0.6))) { h.keys(); continue; } // (for the tests: somebody slower)
    if (f.st === 'hold') { h.keys(0, 0, n % 14 < 7); continue; }
    if (['lie', 'stun', 'stuck'].includes(f.st) && !f.dying) { if (d < W.REACH - 12) h.keys(0, 0, n % 10 < 5); else to(f.x, f.y); continue; }
    if (f.st === 'swell' && d < 130) { away(180); continue; }
    if (f.st === 'up') { const c = Math.cos(f.a), s = Math.sin(f.a), side = Math.sign(-(m.x - f.x) * s + (m.y - f.y) * c) || 1; to(m.x - s * side * 90, m.y + c * side * 90); continue; }
    const gob = f.gobs.find(q => Math.hypot(q.x - m.x, q.y - m.y) < 110); if (gob) { const side = Math.sign(-(m.x - gob.x) * gob.vy + (m.y - gob.y) * gob.vx) || 1; to(m.x - gob.vy * side * 30, m.y + gob.vx * side * 30); continue; }
    if (f.phase === 1 && W.openHoles(f).length > 1) {
      const hole = f.holes.filter((q, k) => !q.gone && !(k === f.k && ['peek', 'spit', 'seek'].includes(f.st))).sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0];
      if (hole) { if (Math.hypot(hole.x - m.x, hole.y - m.y) < 78) h.keys(0, 0, true); else to(hole.x, hole.y); continue; }
    }
    if (d < 120) away(170); else h.keys();
  }
  h.keys();
}

export function* derma(h) {
  for (let i = 0; i < 4000 && !h.ws.tale?.stage && !T.beaten(h.ws); i++) { h.keys(); yield; }
  for (let tries = 0; tries < 12 && T.shuts(h.ws) < 4; tries++) {
    const k = T.TUNNELS.map((q, i) => i).filter(i => !h.ws.tale.shut[i] && T.ready(h.ws.tale, i)).sort((a, b) => gap(T.TUNNELS[a], h.me) - gap(T.TUNNELS[b], h.me))[0]; if (k === undefined) break;
    yield* h.far(T.TUNNELS[k], 170); yield* DO[k](h); yield* h.wait(30);
  }
  for (let tries = 0; tries < 6 && !h.ws.tale.cure; tries++) {
    let best = null; for (const r of [1500, 3500, 7000]) { for (const q of poolsIn(h.me.x - r, h.me.y - r, h.me.x + r, h.me.y + r)) if (!best || gap(q, h.me) < gap(best, h.me)) best = q; if (best) break; }
    if (!best) break; const by = () => wet(best, h.me.x, h.me.y) < 1.35; yield* h.far({ x: best.x, y: best.y + best.ry * 1.1 + 20 }, 40, by); yield* h.hold(() => h.ws.tale.cure, 260);
  }
  for (let tries = 0; tries < 10 && !T.beaten(h.ws); tries++) { if (!h.ws.worm) { yield* h.far({ x: NAVEL.x, y: NAVEL.y + 180 }, 50); yield* h.use(); } yield* parasite(h); yield* h.wait(50); }
}
