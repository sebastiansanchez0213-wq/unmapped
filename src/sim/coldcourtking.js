// THE KING of Coldcourt (coldcourt.js): a very small King in a suit of ice armour as tall as a house, held up by a gold
// string through the helmet. Four hundred of his staff are in there with him, because the first one climbed in and the next
// one always does the same. You never hurt them: you make him lose his balance, a plate springs open, and a whistle is a
// loud noise, so out they run. Three ways, once each:
//   0  he stamps where you stand. Get him to stamp on ice he has cracked already, and his boot goes through (twice: he has two)
//   1  he sweeps his sceptre, and his robe flies out behind him. Pull it, and everybody who is out pulls it too
//   2  he walks at you. Pull a winch while he is under a chandelier (one knocks his crown crooked, the other brings him down)
// Then nobody is left inside, and he gets up all the same: a helmet and two gloves on a gold string. One of them lifts you, so they all do.
// Give him his soup, and then cut the string. No drawing, no input.

import { hash } from './smallplanet.js';

export const STAGE = { x: 7800, y: 2200 }; // the middle of the screen while you fight
export const FLOOR = { x0: -432, x1: 432, y0: -40, y1: 286 };
export const HEARTS = 5, REST = 500, INTRO = 170, INV = 70, REEL = 330, DYING = 260, FREED = [0, 130, 260, 400];
export const LAMPS = [[-215, 150], [215, 150]], WINCH = [[-408, 60], [408, 60]], DROP = 15;
export const LIFTT = 48, LOCK = 25, WAVE = 3.1, REACH = 250, TRIP = 120;

export const walled = (wx, wy) => { const x = wx - STAGE.x, y = wy - STAGE.y; return x < FLOOR.x0 || x > FLOOR.x1 || y < FLOOR.y0 || y > FLOOR.y1; };
const say = (p, text) => { p.notice = text; p.noticeId = (p.noticeId ?? 0) + 1; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function begin(ws, out) {
  ws.fight = { t: -INTRO, x: 0, y: 70, st: 'stand', s: 0, n: 0, phase: 0, face: 1, cracks: [], waves: [], ice: [], lamp: [0, 0], lean: 0, dying: 0, soup: false, gl: [[-330, 40, 0], [330, 40, 0]] };
  out.forEach((p, k) => { Object.assign(p, { x: STAGE.x + (k - (out.length - 1) / 2) * 50, y: STAGE.y + 250, frozen: 60, king: { hp: HEARTS, inv: 60 } }); });
}
/** The fight one step from done: everybody is out, the soup has gone in, the helmet is stuck, and only the string is left. */
export function lastStep(ws, out) {
  begin(ws, out);
  Object.assign(ws.fight, { t: 1, y: 150, phase: 3, st: 'stuck', s: -400, soup: true, out: -999 });
  for (const p of out) { p.frozen = 0; p.king.held = true; say(p, 'ONE STEP LEFT. E: CUT THE GOLD STRING'); } // (held: only a new press of E counts)
}
const set = (f, st) => { f.st = st; f.s = 0; f.kept = 0; };
/** Where the open plate is, on the floor, while he is off his balance. */
export const plate = f => [f.x + (f.phase === 1 ? -f.dir * 96 : f.phase === 2 ? 0 : 96) * (f.phase === 0 && f.x > 250 ? -1 : 1), f.y + (f.phase === 2 ? 62 : 34)];
/** Where the end of the robe lies after a sweep. */
export const hem = f => [clamp(f.x - f.dir * 150, FLOOR.x0 + 30, FLOOR.x1 - 30), f.y + 26];
/** The two ways through a ring of ice: it is broken where the cracks run. */
export const gap = (w, a) => { let d = Math.abs(a - w.a) % Math.PI; if (d > Math.PI / 2) d = Math.PI - d; return d < 0.4; };
export const ring = (dx, dy) => Math.max(Math.abs(dx), Math.abs(dy) * 1.3, (Math.abs(dx) + Math.abs(dy) * 1.3) * 0.72); // a stepped ring, not a round one

/** Off his balance: only a stumble the first time (no plate opens), if this trick takes two. */
function trip(f, here, dir, text) { set(f, 'trip'); f.hits = 1; f.dir = dir; f.lean = dir; f.waves = []; f.ice = []; f.cracks = []; for (const p of here) say(p, text); }
function reel(f, here, dir, text) { set(f, 'reel'); f.dir = dir; f.lean = dir; f.waves = []; f.ice = []; for (const p of here) say(p, text); }

function choose(f, who) {
  const n = f.n++, x = clamp(who.x - STAGE.x, FLOOR.x0 + 50, FLOOR.x1 - 50), y = clamp(who.y - STAGE.y, FLOOR.y0 + 50, FLOOR.y1 - 14);
  const way = [['stamp', 'stamp', 'sweep', 'stamp', 'ice'], ['stamp', 'sweep', 'ice', 'sweep'], ['ice', 'walk', 'walk', 'sweep', 'walk', 'stamp']][f.phase][n % [5, 4, 6][f.phase]];
  if (way === 'stamp') { set(f, 'lift'); f.to = [x, y]; f.from = [f.x, f.y]; } else if (way === 'sweep') { set(f, 'sweep'); f.dir = x < f.x ? -1 : 1; } else if (way === 'ice') {
    set(f, 'call');
    for (let k = 0; k < 5 + f.phase * 2; k++) f.ice.push({ t: -46 - k * 7, x: k === 0 ? x : clamp(x + (hash(n, k, 91) - 0.5) * 560, FLOOR.x0 + 30, FLOOR.x1 - 30), y: k === 0 ? y : FLOOR.y0 + 40 + hash(n, k, 92) * 310 });
  } else set(f, 'chase');
}

/** Is this spot being hit now? */
function strikes(f, p) {
  const x = p.x - STAGE.x, y = p.y - STAGE.y;
  if (f.st === 'land' && f.s < 6 && Math.hypot(x - f.x, (y - f.y) * 1.3) < 66) return 'stamp';
  if (f.st === 'sweep' && f.s >= SWING && f.s < SWING + 12 && swept(f, x, y)) return 'sweep';
  if (f.st === 'slam' && f.s >= 34 && f.s < 41 && Math.hypot(x - f.x, (y - f.y) * 1.3) < 68) return 'slam';
  if (f.st === 'clap' && f.gl.some(g => Math.abs(y - g[1]) < 40 && Math.abs(x - g[0]) < 48 && f.s > 38)) return 'clap';
  for (const w of f.waves) if (w.t > 0) { const dx = x - w.x, dy = y - w.y; if (Math.abs(ring(dx, dy) - 50 - w.t * WAVE) < 13 && !gap(w, Math.atan2(dy, dx))) return 'wave'; }
  for (const i of f.ice) if (i.t >= 0 && i.t < 9 && Math.hypot(x - i.x, (y - i.y) * 1.3) < 38) return 'ice';
  return null;
}
export const SWING = 46;
/** Is (x, y) in the half circle the sceptre goes through? */
export const swept = (f, x, y) => (x - f.x) * f.dir > -26 && Math.hypot(x - f.x, (y - f.y) * 1.35) < REACH;

/** One tick. 'won' or 'lost' when it is over. */
export function tick(ws, out) {
  const f = ws.fight, here = out.filter(p => p.king);
  if (!f) { for (const p of here) delete p.king; return null; }
  if (!here.length) { ws.fight = null; return null; }
  if (f.dying) { if (++f.dying < DYING) return null; ws.fight = null; return 'won'; }
  if (++f.t < 0) { if (f.t === -120) for (const p of here) say(p, 'THE KING STANDS UP'); if (f.t === -1) for (const p of here) say(p, 'CRACKED ICE WILL NOT HOLD HIM. GET HIM TO STAMP ON IT AGAIN'); return null; }
  f.s++;
  f.lean *= f.st === 'reel' ? 1 : 0.86;
  f.waves = f.waves.filter(w => ++w.t < 150);
  f.ice = f.ice.filter(i => ++i.t < 16);
  for (const k of [0, 1]) if (f.lamp[k] > 0 && ++f.lamp[k] > 330) f.lamp[k] = 0; // the staff wind it up again
  const up = here.filter(p => !(p.king.down > 0)), who = (up.length ? up : here).reduce((a, b) => (Math.hypot(a.x - STAGE.x - f.x, a.y - STAGE.y - f.y) < Math.hypot(b.x - STAGE.x - f.x, b.y - STAGE.y - f.y) ? a : b));
  const wx = who.x - STAGE.x, wy = who.y - STAGE.y, quick = 1 + f.phase * 0.12;

  if (f.st === 'stand') { f.face = wx < f.x ? -1 : 1; if (f.s > 34 / quick) choose(f, who); }
  else if (f.st === 'lift') { // one boot goes up; its shadow follows you, and then it stays where it is
    if (f.s < LOCK) f.to = [f.to[0] + (clamp(wx, FLOOR.x0 + 40, FLOOR.x1 - 40) - f.to[0]) * 0.34, f.to[1] + (clamp(wy, FLOOR.y0 + 50, FLOOR.y1 - 14) - f.to[1]) * 0.34];
    const u = Math.min(1, f.s / LIFTT); f.x = f.from[0] + (f.to[0] - f.from[0]) * u; f.y = f.from[1] + (f.to[1] - f.from[1]) * u; f.face = f.to[0] < f.from[0] ? -1 : 1;
    if (f.s >= LIFTT) {
      const c = f.cracks.findIndex(q => Math.hypot(q[0] - f.x, (q[1] - f.y) * 1.3) < 64);
      if (f.phase === 0 && c >= 0 && !f.hits) { f.hole = f.cracks[c]; trip(f, here, f.x > 250 ? 1 : -1, 'ONE BOOT IN! HE PULLS IT OUT AGAIN. NOW THE OTHER ONE'); }
      else if (f.phase === 0 && c >= 0) { f.hole = f.cracks[c]; reel(f, here, f.x > 250 ? 1 : -1, 'HIS BOOT GOES THROUGH! E AT THE OPEN PLATE: WHISTLE'); }
      else { set(f, 'land'); f.shake = (f.shake ?? 0) + 1; if (f.cracks.length >= 4) f.cracks.shift(); f.cracks.push([Math.round(f.x), Math.round(f.y)]); const a = Math.atan2(wy - f.y, wx - f.x) + (hash(f.n, 1, 93) < 0.5 ? -1 : 1) * (0.5 + hash(f.n, 2, 93) * 0.5); f.waves.push({ x: f.x, y: f.y, t: -16, a }); if (f.phase > 1) f.waves.push({ x: f.x, y: f.y, t: -64, a: a + 1.2 }); }
    }
  } else if (f.st === 'land') { if (f.s > (f.phase === 0 ? 64 : 48)) set(f, 'stand'); }
  else if (f.st === 'sweep') { if (f.s > SWING + 14) set(f, 'swept'); }
  else if (f.st === 'swept') { if (f.s > (f.phase === 1 ? 105 : 46)) set(f, 'stand'); }
  else if (f.st === 'call') { if (f.s > 96) set(f, 'stand'); }
  else if (f.st === 'chase') { // slow, on one good leg, straight at you
    const d = Math.hypot(wx - f.x, wy - f.y) || 1; f.face = wx < f.x ? -1 : 1;
    if (d > 118) { f.x += (wx - f.x) / d * 1.9; f.y += (wy - f.y) / d * 1.5; } else if (f.s > 40) { set(f, 'sweep'); f.dir = f.face; }
    if (f.s > 260) set(f, 'stand');
  } else if (f.st === 'trip') { if (f.s > TRIP) { f.lean = 0; f.hole = null; set(f, 'stand'); } }
  else if (f.st === 'reel') { if (f.s > REEL) { f.lean = 0; f.hole = null; set(f, 'stand'); for (const p of here) say(p, 'HE HEAVES HIMSELF UPRIGHT. AGAIN!'); } }
  else if (f.st === 'empty') { if (f.s === 100) for (const p of here) say(p, 'THAT WAS ALL OF THEM. THE SUIT IS EMPTY.'); if (f.s > 210) { set(f, 'hang'); f.x = 0; f.y = 90; for (const p of here) say(p, 'THE HELMET GETS UP ANYWAY. ONE LIFTS YOU. SO THEY ALL DO'); } }
  else if (f.st === 'hang') { f.x += (clamp(wx, -330, 330) - f.x) * 0.03; f.y += (clamp(wy - 60, -10, 200) - f.y) * 0.03; f.gl.forEach((g, k) => { g[0] += ((k ? 380 : -380) - g[0]) * 0.1; g[1] += (wy - g[1]) * 0.06; }); if (f.s > 62) { set(f, f.n++ % 2 ? 'slam' : 'clap'); f.to = [wx, wy]; f.lane = f.gl.map(g => g[1]); } }
  else if (f.st === 'clap') { f.gl.forEach((g, k) => { if (f.s < 28) g[1] += (wy + (k ? 34 : -34) - g[1]) * 0.12; else if (f.s > 38) g[0] += (k ? -1 : 1) * 11; g[1] = clamp(g[1], FLOOR.y0 + 30, FLOOR.y1 - 6); }); if (f.s > 38 + 72) set(f, 'hang'); }
  else if (f.st === 'slam') {
    if (f.s < 14) f.to = [f.to[0] + (clamp(wx, -390, 390) - f.to[0]) * 0.3, f.to[1] + (clamp(wy, -10, 270) - f.to[1]) * 0.3];
    if (f.s <= 34) { f.x += (f.to[0] - f.x) * 0.2; f.y += (f.to[1] - f.y) * 0.2; } if (f.s === 35) { f.shake = (f.shake ?? 0) + 1; f.waves.push({ x: f.x, y: f.y, t: -12, a: Math.atan2(wy - f.y, wx - f.x) + 0.5 }); }
    if (f.s === 44) { set(f, 'stuck'); for (const p of here) say(p, f.soup ? 'IT IS STUCK FAST. E: CUT THE GOLD STRING' : 'IT IS STUCK FAST. E: GIVE THE KING HIS SOUP'); }
  } else if (f.st === 'stuck') { if (f.s > 175) set(f, 'hang'); }
  if (!['hang', 'clap', 'slam', 'stuck', 'empty'].includes(f.st)) { f.x = clamp(f.x, FLOOR.x0 + 40, FLOOR.x1 - 40); f.y = clamp(f.y, 10, FLOOR.y1 - 10); }

  // a chandelier on its way down
  for (const k of [0, 1]) if (f.lamp[k] === DROP) {
    f.shake = (f.shake ?? 0) + 1;
    if (f.phase === 2 && !['reel', 'trip', 'empty'].includes(f.st) && Math.hypot(f.x - LAMPS[k][0], (f.y - LAMPS[k][1]) * 1.1) < 105) { f.x = LAMPS[k][0]; if (!f.hits) trip(f, here, 0, 'BONNNG! HIS CROWN IS ON SIDEWAYS. NOW THE OTHER CHANDELIER'); else reel(f, here, 0, 'RIGHT ON THE CROWN! E AT THE OPEN PLATE: WHISTLE'); } else for (const p of here) say(p, 'IT HITS THE FLOOR. WAIT UNTIL HE STANDS IN ITS SHADOW');
  }

  for (const p of here) {
    const x = p.x - STAGE.x, y = p.y - STAGE.y, tap = p.keys?.e && !p.king.held;
    if (p.king.inv > 0) p.king.inv--;
    if (p.king.down > 0) { // out of hearts, but somebody else is still standing: a rest at the side, longer each time (or until the next plate opens)
      p.frozen = 2; p.lift = 0; p.king.held = !!p.keys?.e;
      if (--p.king.down === 0) { p.king.hp = Math.max(2, p.king.hp); p.king.inv = 120; say(p, 'THEY PUT YOU BACK ON YOUR FEET'); }
      continue;
    }
    p.lift = f.phase === 3 && f.st !== 'empty' ? 18 + (p.moving ? Math.round(Math.abs(Math.sin(f.t * 0.4)) * 4) : 0) : 0; // (on their shoulders)
    if (tap) {
      if (f.st === 'reel') { const q = plate(f); if (Math.hypot(x - q[0], y - q[1]) < 120) free(f, here); }
      else if (f.phase === 1 && f.st === 'swept') { const q = hem(f); if (Math.hypot(x - q[0], y - q[1]) < 92) reel(f, here, f.dir, 'YOU PULL, SO THEY ALL PULL. OVER HE GOES! E AT THE OPEN PLATE'); }
      else if (f.st === 'stuck' && Math.hypot(x - f.x, y - f.y) < 125) {
        if (!f.soup) { f.soup = true; f.x = clamp(f.x, -330, 330); set(f, 'hang'); f.s = -70; for (const q of here) say(q, 'THE ICE MELTS. SOMEBODY SMALL IS IN THERE, TIED TO THE STRING'); } else { f.dying = 1; f.waves = []; f.ice = []; for (const q of here) say(q, 'SNIP.'); return null; }
      } else for (const k of [0, 1]) if (f.phase === 2 && f.lamp[k] === 0 && Math.hypot(x - WINCH[k][0], y - WINCH[k][1]) < 84) f.lamp[k] = 1;
    }
    p.king.held = !!p.keys?.e;
    if (p.king.inv <= 0 && !p.hover?.on && !p.untouched && !['reel', 'trip', 'empty'].includes(f.st)) {
      const by = strikes(f, p); if (!by) continue;
      p.king.hp--; p.king.inv = INV; p.zapped = (p.zapped ?? 0) + 1;
      const d = Math.hypot(x - f.x, y - f.y) || 1, push = by === 'sweep' ? 14 : 7; for (let k = 0; k < 8; k++) if (!walled(p.x + (x - f.x) / d * push, p.y + (y - f.y) / d * push)) { p.x += (x - f.x) / d * push; p.y += (y - f.y) / d * push; }
      if (p.king.hp <= 0) {
        if (!here.some(q => q !== p && !(q.king.down > 0))) { ws.fight = null; return 'lost'; }
        p.king.rests = (p.king.rests ?? 0) + 1; p.king.down = REST * (p.king.rests * 2 - 1); delete p.drift; Object.assign(p, { x: STAGE.x + (f.x > 0 ? -400 : 400), y: STAGE.y + 270 }); say(p, 'THEY CARRY YOU TO THE SIDE. REST A MOMENT');
      }
    }
  }
  return null;
}
/** For the players' moves (movehits.js): what a blow on him does. It never opens a plate or skips anything. Enough of them (POISE) and he
    staggers and forgets what he was about to do; then he stands firm for a while. While he is down anyway, a blow keeps him there a little longer. */
export const POISE = 18, FIRM = 420, KEPT = 90;
export function foe(ws) {
  const f = ws.fight, idle = () => f.t < 0 || f.dying || f.st === 'empty', rock = s => { if (!idle() && !['reel', 'trip'].includes(f.st)) f.lean = s * 0.3; };
  return {
    x: STAGE.x + f.x, y: STAGE.y + f.y - 24, r: f.phase === 3 ? 56 : 74, key: 'ccking', hp: POISE - (f.poise ?? 0), max: POISE, own: true, boss: true, fight: true,
    hit(p, all, dmg = 3) {
      if (idle()) return; const s = p.x < STAGE.x + f.x ? 1 : -1, here = (all ?? [p]).filter(q => q.king);
      if (f.st === 'trip') return; if (['reel', 'stuck'].includes(f.st)) { const more = Math.min(4, KEPT - (f.kept ?? 0), Math.max(0, f.s)); if (more > 0) { f.kept = (f.kept ?? 0) + more; f.s -= more; } return; }
      rock(s); if (f.t < (f.firm ?? 0)) return; f.poise = (f.poise ?? 0) + dmg; if (!f.told) { f.told = 1; say(p, 'CLANG. HE WOBBLES. GO ON, AND HE STAGGERS'); }
      if (f.poise < POISE) return; f.poise = 0; f.firm = f.t + FIRM; f.waves = []; f.ice = [];
      if (f.phase === 3) { set(f, 'hang'); f.s = -70; } else { set(f, 'trip'); f.hole = null; f.dir = s; f.lean = s; } for (const q of here) say(q, 'HE STAGGERS! CATCH YOUR BREATH');
    },
    push: dx => rock(Math.sign(dx) || 1), pull: x => rock(Math.sign(x - STAGE.x - f.x) || 1), hold: () => {},
  };
}
/** The plate is open and you whistle: a loud noise, so out they all run, and stand behind whoever is nearest. */
function free(f, here) {
  f.phase++; f.hits = 0; f.out = f.t; f.outAt = plate({ ...f, phase: f.phase - 1 }); f.n = 0; f.lean = 0; f.hole = null; f.cracks = [];
  if (f.phase < 3) { set(f, 'stand'); f.s = -90; } else { set(f, 'empty'); f.fallAt = [f.x, f.y]; }
  for (const p of here) { p.king.hp = Math.min(HEARTS, p.king.hp + 1); if (p.king.down > 1) p.king.down = 1; say(p, ['', 'OUT THEY COME! NOW HE LIMPS. WHEN HE SWEEPS, GRAB HIS ROBE FROM BEHIND (E)', 'MORE OF THEM! LURE HIM UNDER A CHANDELIER, THEN PULL ITS WINCH (E)', 'THE LAST OF THEM TUMBLE OUT, AND THE SUIT FALLS DOWN'][f.phase]); }
}
