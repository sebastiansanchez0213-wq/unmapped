// Hush: the country in the east. Three great reeds of glass that wake a sleeper, the gap the Muffle has stuffed with felt,
// the herd that comes to a beat, and the animals that are of some use. No drawing, no input.

import { TALLS, SLEEPER, MUFFLE, TRUNKS, HERD, ROOT, MIMICS, PRICK, country, plantsIn } from './hushmap.js';
import { FOOT, S, WILD_HP, say, tell, me, people, nearest, sound, heard, stroll, dist, freeNear } from './hushcore.js';

// ---- the glass: three great reeds, and two who sleep to them
export const SING_T = 640, NAP = [20700, 1930], CALL = [20700, 3560], BED2 = [21880, 4760];
export const newGlass = () => ({ sing: [-9999, -9999, -9999], s: 'sleep', t: 0, x: NAP[0], y: NAP[1], face: -1, i: 0 });
export const newGreat = () => ({ s: 'sleep', t: 0, x: SLEEPER.x, y: SLEEPER.y, face: -1, i: 0 });
export const singing = ws => ws.glass.sing.filter(b => ws.beat - b < SING_T).length;
export function strikeTall(ws, p, i) {
  const n = singing(ws), was = ws.beat - ws.glass.sing[i] < SING_T; ws.glass.sing[i] = ws.beat; sound(ws, TALLS[i][0], TALLS[i][1], 1600, 'sing', { i });
  if (ws.step === S.GLASS && ws.glass.s === 'sleep') say(p, singing(ws) === 3 ? 'ALL THREE AT ONCE. SOMETHING IS WAKING UP.' : was || n === 0 ? 'IT SINGS FOR A WHILE. NOW ANOTHER ONE, BEFORE IT STOPS.' : 'TWO SING TOGETHER. ONE MORE, QUICKLY.');
}
const line = (o, path, sp) => { const [x, y] = path[o.i]; if (stroll(o, x, y, sp, () => false)) { o.i++; if (o.i >= path.length) { o.i = 0; return true; } } o.go = 1; return false; };
export function glassTick(ws, players) {
  const g = ws.glass, G = ws.great, [p, d] = nearest(players, g.x, g.y); g.t++; G.t++; g.go = 0; G.go = 0;
  if (ws.step < S.GLASS || (g.s === 'home' && G.s === 'rest')) return;
  // a bird shows how it goes: it sits down on the first reed, the reed sings, and one quill of the small one lights up
  if (g.s === 'sleep' && p && d < 1500 && ws.beat % 420 === 60 && singing(ws) === 0) { ws.glass.sing[0] = ws.beat - SING_T + 170; ws.perch = ws.beat; sound(ws, TALLS[0][0], TALLS[0][1], 700, 'sing', { i: 0 }); }
  if (g.s === 'sleep') { if (singing(ws) === 3) { g.s = 'up'; g.t = 0; } }
  else if (g.s === 'up') { if (g.t === 60) tell(players, g.x, g.y, 1200, 'IT IS AWAKE. FOLLOW THE SMALL ONE.'); if (g.t > 80) { g.s = 'go'; g.t = 0; g.i = 0; } }
  else if (g.s === 'go') { if (d < 520 || g.y < 2100) { if (line(g, [[20560, 2300], [20700, 2720], CALL], 2.5)) { g.s = 'call'; g.t = 0; } } else g.face = p && p.x < g.x ? -1 : 1; }
  else if (g.s === 'call') { if (g.t % 60 === 20) sound(ws, g.x, g.y, 420, 'call'); if (g.t > 90) { g.s = 'after'; g.t = 0; G.s = 'up'; G.t = 0; tell(players, g.x, g.y, 1200, 'THE GREAT ONE HEARS IT. THE GROUND SHAKES.'); } }
  else if (g.s === 'after') { if (G.s === 'walk' && G.i > 0) { stroll(g, G.x - 210, G.y + 40, 2.3, () => false); g.go = 1; } if (G.s === 'rest') { if (stroll(g, BED2[0] - 230, BED2[1] + 60, 2, () => false)) g.s = 'home'; g.go = 1; } }
  if (G.s === 'up') { if (G.t % 30 === 10) sound(ws, G.x, G.y, 500, 'burl'); if (G.t > 110) { G.s = 'walk'; G.t = 0; G.i = 0; G.face = 1; } }
  else if (G.s === 'walk') { if (G.t % 34 === 0) sound(ws, G.x, G.y, 240, 'burl'); if (line(G, [[20780, 4480], BED2], 2.1)) { G.s = 'rest'; G.t = 0; } if (ws.step === S.GLASS && G.y > 4330) { ws.step = ws.minis?.muffle.done ? S.VIOLET : S.MUTE; // (somebody may have been there first)
      tell(players, SLEEPER.x, SLEEPER.y, 2600, 'THE WAY SOUTH IS OPEN.'); } }
}
/** Walking against the glass makes it ring. */
export function brush(ws, p) {
  const h = me(p), x = p.x, y = p.y + FOOT; if (ws.beat - (h.rang ?? -99) < 26 || x < 14000) return; // (there is glass in the belt round the field, too)
  const o = plantsIn(x - 46, y - 34, x + 46, y + 40).find(q => q.k === 'glass' || q.k === 'shard'); if (!o) return;
  h.rang = ws.beat; ws.rung = [o.x, o.y, ws.beat]; sound(ws, o.x, o.y, 340, 'glass');
  if (!(ws.taught & 4096)) { ws.taught |= 4096; say(p, 'GLASS RINGS WHEN YOU BRUSH IT. KEEP TO THE PATH.'); }
}

// ---- the violet wood: they come to a beat
const WAY = [HERD, [20200, 8820], [TRUNKS[0][0] + 190, TRUNKS[0][1] + 170], [19160, 9420], [18520, 10020], [TRUNKS[1][0] + 180, TRUNKS[1][1] + 160], [17460, 9860], [17060, 8860], [16760, 7960], [TRUNKS[2][0] + 90, TRUNKS[2][1] + 130], [16180, 7710], [15700, 7590]], AT = [2, 5, 9];
export const newThuds = () => ({ x: HERD[0], y: HERD[1], i: 0, to: 0, s: 'graze', t: 0, face: -1, at: -1 });
export const KNOCK = [11, 70, 13]; // the shortest and the longest gap between knocks, and how uneven they may be
export function knock(ws, p, i) {
  const k = ws.knocks && ws.knocks.i === i ? ws.knocks : { i, b: [] }, last = k.b.at(-1); if (last !== undefined && ws.beat - last > KNOCK[1]) k.b = [];
  if (last !== undefined && ws.beat - last < 5) return; k.b = [...k.b, ws.beat].slice(-4); ws.knocks = k; ws.thump = [i, ws.beat]; sound(ws, TRUNKS[i][0], TRUNKS[i][1], 420, 'knock');
  const gaps = k.b.slice(1).map((b, n) => b - k.b[n]), odd = gaps.length ? Math.max(...gaps) - Math.min(...gaps) : 0; k.ok = odd <= KNOCK[2] && gaps.every(g => g >= KNOCK[0]);
  if (!k.ok) { k.b = [ws.beat]; say(p, 'UNEVEN. KNOCK LIKE A HEART: ONE, TWO, THREE, FOUR.'); return; }
  if (k.b.length < 4) return; k.b = []; const h = ws.thuds, far = dist(h, TRUNKS[i][0], TRUNKS[i][1]);
  if (far > 3300) say(p, 'NOBODY NEAR ENOUGH TO HEAR THAT.');
  else if (h.to === AT[i] || h.at === i) say(p, 'THEY ARE ALREADY DANCING TO THIS ONE.');
  else { h.to = AT[i]; h.s = 'come'; h.t = 0; say(p, 'A BEAT. THE SHAGGY ONES ARE COMING.'); }
}
export const beats = ws => (ws.step > S.VIOLET ? 3 : Math.max(0, ws.thuds.at + 1));
export function thudsTick(ws, players) {
  const h = ws.thuds; h.t++; h.go = 0; const [p, d] = nearest(players, TRUNKS[0][0], TRUNKS[0][1]);
  if (ws.step === S.VIOLET && h.at < 0 && h.s === 'graze' && p && d < 1100) { const k = ws.beat % 230; if (k < 80 && k % 20 === 0) { ws.tap = ws.beat; sound(ws, TRUNKS[0][0], TRUNKS[0][1] - 20, 180, 'tap'); } } // the knocker shows the beat, and a young one dances
  if (h.s === 'come') {
    const way = Math.sign(h.to - h.i); if (!way) { h.s = 'dance'; h.t = 0; h.at = AT.indexOf(h.i); if (h.at === 2 && !ws.root) { h.s = 'charge'; h.t = 0; } else tell(players, h.x, h.y, 1500, h.at === 0 ? 'THEY LOVE A BEAT. THE NEXT LOG IS SOUTH-WEST.' : 'ONE LOG MORE, WEST, WHERE A ROOT SHUTS THE WAY.'); return; }
    h.go = 1; const [x, y] = WAY[h.i + way]; if (stroll(h, x, y, 3.1, () => false)) h.i += way; if (h.t % 26 === 0) sound(ws, h.x, h.y, 200, 'thud');
  } else if (h.s === 'charge') { // carried away by it, they do not stop
    h.go = 2; const [x, y] = h.t < 40 ? WAY[9] : WAY[10]; if (h.t > 40) stroll(h, x, y, 5.4, () => false); if (h.t % 12 === 0) sound(ws, h.x, h.y, 260, 'thud');
    if (!ws.root && h.x < ROOT.x1 + 60) { ws.root = 1; ws.rootAt = ws.beat; sound(ws, ROOT.x1, h.y, 900, 'burl'); if (ws.step === S.VIOLET) ws.step = S.HOLLOW; tell(players, h.x, h.y, 2200, 'STRAIGHT THROUGH THE ROOT. DOWN THERE IT IS DARK.'); }
    if (h.x < WAY[10][0] + 6) { h.s = 'back'; h.t = 0; }
  } else if (h.s === 'back') { h.go = 1; if (stroll(h, 16960, 8480, 1.8, () => false)) { h.s = 'graze'; h.i = 7; h.to = 7; h.at = 2; } }
  else h.face = h.t % 300 > 150 ? 1 : -1;
}

// ---- the ones that are of some use
export const newMimics = () => MIMICS.map(() => ({ k: null, r: 0, t: 0 }));
export const FLOCKS = [[3420, 8560], [7560, 2560], [17260, 3560], [21560, 9340], [20160, 6060], [7300, 11200], [13300, 3150]];
export const newFlocks = () => FLOCKS.map(([x, y]) => ({ x, y, s: 'sit', t: 0, z: 0 }));
export function folkTick(ws, players, fresh) {
  // says again whatever it heard last, a while after
  MIMICS.forEach(([x, y], i) => { const m = ws.mimics[i], s = fresh.find(q => !['copy', 'breath', 'mom', 'burl', 'thud', 'tap'].includes(q.k) && !q.lost && Math.hypot(q.x - x, q.y - y) < Math.max(q.r, 190)); if (s && !(m.t > 0)) { m.k = s.k; m.r = Math.max(260, Math.min(700, s.r)); m.t = 76; m.face = s.x < x ? -1 : 1; } if (m.t > 0 && --m.t === 0) { sound(ws, x, y, m.r, 'copy', { as: m.k }); m.said = ws.beat; } });
  // settles only where it is quiet, and it is good to have it settle on you
  for (const f of ws.flocks) {
    f.t++; const loud = heard(fresh, f.x, f.y, 200, 0), [p, d] = nearest(players, f.x, f.y), h = p && me(p);
    if (loud && !ws.won && f.s !== 'up') { f.s = 'up'; f.t = 0; f.dx = Math.sign(f.x - loud.x) || 1; continue; } if (loud && !ws.won) f.t = Math.min(f.t, 60);
    if (f.s === 'up') { f.z = Math.min(1, f.t / 40); if (f.t > 330 || (p && f.t > 150 && h.still > 70 && d < 700)) { f.s = 'down'; f.t = 0; if (p && h.still > 70 && d < 700) { f.x = Math.round(p.x); f.y = Math.round(p.y + FOOT); f.on = p.id; } } }
    else if (f.s === 'down') { f.z = Math.max(0, 1 - f.t / 40); if (f.t > 40) { f.s = 'sit'; f.t = 0; } }
    else if (p && d < 300 && h.still > 90) { if (f.on !== p.id && d > 30) { f.s = 'up'; f.t = 120; continue; } if (f.t % 90 === 89 && Number.isFinite(h.wp) && h.wp < WILD_HP) { h.wp++; say(p, 'THEY SETTLE ON YOU. IT IS WARM.'); } } else if (f.on && d > 340) f.on = null;
  }
  // cannot stand a high note
  const k = ws.prick; k.t++;
  if (k.s === 'in') { const hi = fresh.find(q => ['sing', 'chime', 'glass'].includes(q.k) && Math.hypot(q.x - PRICK.x, q.y - PRICK.y) < Math.max(620, q.r)); if (hi) { k.s = 'off'; k.t = 0; tell(players, PRICK.x, PRICK.y, 900, 'A HIGH NOTE. OFF THEY GO.'); } else { const [p, d] = nearest(players, PRICK.x, PRICK.y); if (p && d < 330 && !(ws.taught & 8192)) { ws.taught |= 8192; say(p, 'PRICKLES, TOO MANY TO PASS. THEY FLINCH AT THE GLASS.'); } } }
  else if (k.t > 1500 && !people(players).some(p => p.x > PRICK.x0 - 320 && p.y < PRICK.y1 + 260)) { k.s = 'in'; k.t = 0; }
}
/** What stands in the way, in the east, as the story has left it. */
export function eastShut(ws, x, y) {
  const box = (b, m = 8) => x > b.x0 - m && x < b.x1 + m && y > b.y0 - m && y < b.y1 + m, post = (px, py, w, d) => Math.abs(px - x) < w && y > py - d && y < py + 6;
  if (x < 15000 || x > 24000) return false;
  if (['sleep', 'up'].includes(ws.great.s) && box(SLEEPER)) return true;
  if (ws.great.s === 'rest' && Math.abs(x - ws.great.x) < 190 && y > ws.great.y - 60 && y < ws.great.y + 10) return true;
  if (ws.step <= S.MUTE && box(MUFFLE)) return true;
  if (!ws.root && box(ROOT)) return true;
  if (ws.prick.s === 'in' && box(PRICK, 0)) return true;
  if (ws.glass.s === 'sleep' && Math.abs(x - ws.glass.x) < 58 && y > ws.glass.y - 28 && y < ws.glass.y + 8) return true;
  return TALLS.some(([a, b]) => post(a, b, 30, 22)) || TRUNKS.some(([a, b]) => post(a, b, 62, 26)) || MIMICS.some(([a, b]) => post(a, b, 16, 12));
}
export { AT, freeNear };
