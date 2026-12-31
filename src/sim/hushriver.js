// Hush: the river-backs. They drift up and down in five lanes; you hop from one to the next, and they dive when they
// notice you, unless they are eating. No drawing, no input.

import { LANES, DRIFT, wet } from './hushmap.js';
import { FOOT, S, say, me, people, sound, leap, blocked } from './hushcore.js';

const COUNT = [2, 3, 1, 3, 3], WAY = [1, -1, 1, -1, 1];
export const SPEED = 1.25, SHIVER = 96, DIVE = 150, GONE = 120, FED = 900, REACH_X = 215, REACH_Y = 96;
export const newPans = () => COUNT.flatMap((n, l) => Array.from({ length: n }, (_, k) => { const [a, b] = DRIFT[l]; return { l, y: Math.round(a + (b - a) * (k + 0.5) / n), v: WAY[l], t: 0, s: 'up', fed: 0, k: (l * 3 + k) % 4 }; }));
export const panX = o => LANES[o.l];
/** Where your feet are on its back. */
const seat = o => [panX(o), o.y - 14];
const up = o => o.s === 'up' || o.s === 'shiver';

export function pansTick(ws, players) {
  const riders = people(players).filter(p => p.hu?.pan != null);
  ws.pans.forEach((o, i) => {
    const on = riders.filter(p => p.hu.pan === i && !p.hop), [a, b] = DRIFT[o.l];
    if (ws.step === S.RUN && ws.pans.findIndex(q => q.l === o.l) === i) { o.s = 'up'; o.t = 0; const to = Math.max(a, Math.min(b, 2976)); o.y += Math.max(-5, Math.min(5, to - o.y)); return; } // they hold still in a row for whoever is running
    if (o.s === 'down') { if (++o.t > GONE) { o.s = 'rise'; o.t = 0; } return; }
    if (o.s === 'rise') { if (++o.t > 16) { o.s = 'up'; o.t = 0; } return; }
    o.y += o.v * SPEED; if (o.y < a || o.y > b) { o.y = Math.max(a, Math.min(b, o.y)); o.v = -o.v; }
    if (o.fed > 0) o.fed--;
    if (!on.length || o.fed) { o.t = Math.max(0, o.t - 2); o.s = 'up'; return; }
    o.t++; o.s = o.t > SHIVER ? 'shiver' : 'up';
    if (o.t > DIVE) { o.s = 'down'; o.t = 0; sound(ws, panX(o), o.y, 200, 'splash'); for (const p of on) washed(ws, p); }
  });
}
function washed(ws, p) {
  const h = me(p), [x, y] = h.shore ?? [4790, 2980]; h.pan = null; leap(p, x, y, 48, 16, { wet: 1 });
  say(p, ws.fruit > 0 ? 'IT DIVED. ONE THAT IS EATING STAYS UP.' : 'IT DIVED. BE QUICKER THIS TIME.');
}
/** The back that can be reached from (x, y) going `way` (-1 west, 1 east, 0 along the lane, dy up or down). */
export function reach(ws, x, y, lane, way, dy = 0) {
  let best = null, d = 1e9;
  ws.pans.forEach((o, i) => { if (!up(o) || o.l !== lane + way) return; const [sx, sy] = seat(o), ey = sy - y; if (Math.abs(sx - x) > REACH_X + (lane < 0 || lane > 4 ? 60 : 0) || Math.abs(ey) > (way ? REACH_Y : 215) || (!way && ey * dy < 30)) return; const e = Math.hypot(sx - x, ey * 1.2); if (e < d) { best = i; d = e; } });
  return best;
}
const jump = (ws, p, i) => { const h = me(p), [x, y] = seat(ws.pans[i]); h.pan = i; h.cool = 9; leap(p, x, y, 15, 30, { pan: i }); };
/** The back that a player on a back would hop to, going west (-1) or east (1). */
export const hopTo = (ws, p, way) => { const o = ws.pans[me(p).pan]; if (!o) return null; const [x, y] = seat(o); return reach(ws, x, y, o.l, way); };
/** From the bank: the back that E would hop onto. */
export function fromShore(ws, p) {
  if (p.hop || me(p).pan != null || p.y < 2300 || p.y > 3700 || p.x < 4650 || p.x > 6100) return null;
  if (ws.step < S.RIVER) { if (ws.beat % 400 === 0 || !ws.toldRiver) { ws.toldRiver = 1; say(p, 'THE RADIO GOES FAINT HERE. THE FIRST PART IS IN THE WOODS, WEST.'); } return null; }
  const west = p.x < 5350, i = reach(ws, p.x, p.y + FOOT, west ? -1 : 5, west ? 1 : -1);
  return i === null ? null : { x: panX(ws.pans[i]), y: ws.pans[i].y - 20, kind: 'back', i };
}
export function board(ws, p, i) { me(p).shore = [Math.round(p.x), Math.round(p.y + FOOT)]; jump(ws, p, i); }
/** Dry ground to the east or west of a back, near enough to hop to. */
function bank(x, y, way) { for (let r = 70; r <= 260; r += 10) for (const e of [0, -30, 30, -70, 70]) if (!blocked(x + way * r, y + e) && !blocked(x + way * (r + 16), y + e) && wet(x + way * r, y + e) > 10) return [x + way * r, y + e]; return null; }

/** One tick of standing on a back: it carries you, and the arrow keys hop. */
export function onPan(ws, p) {
  const h = me(p), o = ws.pans[h.pan]; if (!o || !up(o)) { washed(ws, p); return; }
  const [x, y] = seat(o); p.x = x; p.y = y - FOOT; p.moving = false; h.still++; h.quiet++;
  if (h.cool > 0) { h.cool--; return; }
  const kx = Math.sign(p.keys?.x ?? 0), ky = Math.sign(p.keys?.y ?? 0); if (!kx && !ky) return;
  if (kx) {
    const i = reach(ws, x, y, o.l, kx); if (i !== null) { p.face = kx < 0 ? 'left' : 'right'; jump(ws, p, i); return; }
    if ((kx < 0 && o.l === 0) || (kx > 0 && o.l === LANES.length - 1)) { const s = bank(x, y, kx); if (s) { p.face = kx < 0 ? 'left' : 'right'; h.pan = null; leap(p, s[0], s[1], 17, 32, { ashore: kx }); } return; }
  }
  if (ky) { const i = reach(ws, x, y, o.l, 0, ky); if (i !== null) { p.face = ky < 0 ? 'up' : 'down'; jump(ws, p, i); } }
}
/** You have come down on a back that has moved on a little, or on the bank. */
export function landed(ws, p, j) {
  const h = me(p); h.cool = 9; sound(ws, p.x, p.y + FOOT, 120, 'step');
  if (j.wet) { h.px = p.x; h.py = p.y; return; }
  if (j.ashore) { h.shore = null; h.px = p.x; h.py = p.y; if (j.ashore > 0 && ws.step === S.RIVER) { ws.step = S.BURL; say(p, 'ACROSS. THE HIGHLAND IS EAST, UP THE RAMP.'); } return; }
  if (!(ws.taught & 32)) { ws.taught |= 32; say(p, 'ARROWS HOP. IT WILL DIVE SOON. E FEEDS IT.'); }
}
export function feed(ws, p) { const o = ws.pans[me(p).pan]; if (!o || o.fed || ws.fruit < 1) return false; ws.fruit--; o.fed = FED; o.s = 'up'; o.t = 0; say(p, 'MUNCH. THIS ONE STAYS UP FOR A WHILE.'); return true; }
