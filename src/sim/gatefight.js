// THREE OF THE FOUR LEADERS of the town, each in a place of its own (the fourth is the Unpicker, veldtboss.js). Each has
// its own floor and its own cruelty:
//   THE HINGE, its joinery: a floor of trapdoors that drop away, and shutters that clap across a row of them.
//   THE LONG MASK, its gallery: a gaze that sweeps the hall (pillars hide you), and faces that fly after you.
//   THE OLD MARIONETTE, the forge loft: walkways over the furnaces, that flare; it swings across them, and sheds limbs.
// In each, hold E at the three places its strings are tied. No drawing, no input.

export const STAGE = { x: 84000, y: 8000 }; // the middle of the screen while you fight (in the town's own numbers, past its rooms)
export const HEARTS = 4, CUT_TICKS = 70, INTRO = 130, INV = 75;
export const NAMES = ['THE HINGE', 'THE LONG MASK', 'THE OLD MARIONETTE'];
export const inStage = (x, y) => Math.abs(x - STAGE.x) < 900 && Math.abs(y - STAGE.y) < 900;

// the joinery: eight boards by three
export const TILE = { x0: -432, y0: -72, w: 108, h: 105, cols: 8, rows: 3 };
export const tileAt = (x, y) => { const c = Math.floor((x - TILE.x0) / TILE.w), r = Math.floor((y - TILE.y0) / TILE.h); return c >= 0 && c < TILE.cols && r >= 0 && r < TILE.rows ? r * TILE.cols + c : -1; };
// the gallery's pillars (their feet), [x0, y0, x1, y1]
export const PILLARS = [[-252, 30, -180, 72], [180, 30, 252, 72], [-126, 156, -54, 198], [54, 156, 126, 198]];
// the loft's walkways
export const DECKS = [[-444, 66, -234, 252], [234, 66, 444, 252], [-105, -18, 105, 66], [-147, 105, 147, 252]];
export const BRIDGES = [[-240, 141, -141, 195], [141, 141, 240, 195], [-33, 60, 33, 111]];

export const ARENAS = [
  { posts: [[-378, 186], [0, 24], [378, 186]], spawn: [0, 190] },
  { posts: [[-390, 150], [0, 36], [390, 150]], spawn: [0, 110] },
  { posts: [[-366, 165], [0, 27], [366, 165]], spawn: [0, 190] },
];
const inRect = ([a, b, c, d], x, y) => x >= a && x <= c && y >= b && y <= d;

export const at = ([x, y]) => ({ x: STAGE.x + x, y: STAGE.y + y });
/** What you cannot walk into, on floor `i`. */
export function walled(wx, wy, i = 0) {
  const x = wx - STAGE.x, y = wy - STAGE.y;
  if (i === 2) return !DECKS.some(r => inRect(r, x, y)) && !BRIDGES.some(r => inRect(r, x, y));
  if (x < -432 || x > 432 || y < -68 || y > 242) return true;
  return i === 1 && PILLARS.some(r => inRect(r, x, y));
}

const say = (player, text) => { player.notice = text; player.noticeId = (player.noticeId ?? 0) + 1; };

/** Everyone in `out` onto floor `i`. `more`: hearts beyond the usual. */
export function begin(ws, i, out, more = 0) {
  ws.gf = { i, t: -INTRO, haz: [], cut: [false, false, false], hold: null, n: 0, px: 0 };
  out.forEach((p, k) => { Object.assign(p, at([ARENAS[i].spawn[0] + k * 40, ARENAS[i].spawn[1]]), { vg: { hp: HEARTS + more, most: HEARTS + more, inv: 90 }, frozen: 80 }); for (const f of ['hop', 'watch', 'drift', 'vscene']) delete p[f]; });
}
/** One cord from done, for a look at the end of it. */
export function toEnd(ws) { ws.gf.cut = [true, false, true]; ws.gf.t = 0; }

// a fixed scramble, so that everyone sees the same fight
const roll = (n, k) => { const s = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

/** The puppets' attacks. Every hazard's `t` counts up to 0 (the warning), and then it is live for `life` ticks. */
function attack(ws, who, cuts) {
  const f = ws.gf, n = f.n++, x = Math.round(who.x - STAGE.x), y = Math.round(who.y - STAGE.y);
  const add = (warn, life, h) => f.haz.push({ t: -warn, life, ...h });
  if (f.i === 0) {
    const mine = tileAt(x, y), safe = new Set(ARENAS[0].posts.map(q => tileAt(...q)));
    const drop = (tiles, warn) => add(warn, 55, { k: 'trap', tiles: tiles.filter(q => q >= 0 && !safe.has(q)) });
    const way = n % 3;
    if (way === 0) drop([mine, ...[...Array(4 + cuts * 2)].map((q, k) => Math.floor(roll(n, k) * 24))], 65 - cuts * 7);
    else if (way === 1) { // the shutters clap along a row (and, angrier, along a second one the other way)
      const row = Math.max(0, Math.min(2, Math.floor((y - TILE.y0) / TILE.h)));
      add(60 - cuts * 8, 92, { k: 'sweep', row, dir: n % 2 ? 1 : -1 });
      if (cuts > 0) add(100 - cuts * 8, 92, { k: 'sweep', row: (row + (n % 2 ? 1 : 2)) % 3, dir: n % 2 ? -1 : 1 });
    } else { // every other board, then the rest
      const half = k => [...Array(24).keys()].filter(q => ((q % 8) + Math.floor(q / 8)) % 2 === k);
      drop(half(n % 2), 70 - cuts * 6);
      if (cuts > 0) drop(half((n + 1) % 2), 130 - cuts * 10);
    }
  } else if (f.i === 1) {
    if (n % 2 === 0) add(55 - cuts * 6, 95 - cuts * 10, { k: 'gaze', from: n % 4 ? 2.95 : 0.19, to: n % 4 ? 0.19 : 2.95 });
    else for (let k = 0; k <= cuts + 1; k++) add(30 + k * 22, 190, { k: 'face', x: -300 + 200 * ((n + k) % 4), y: -60, face: (n + k) % 3 });
  } else {
    const way = n % 3;
    if (way === 0) { // a deck flares (the one you are on), and, angrier, one more
      let d = DECKS.findIndex(r => inRect(r, x, y));
      if (d < 0) d = n % 4;
      add(70 - cuts * 8, 45, { k: 'flare', deck: d });
      if (cuts > 1) add(85 - cuts * 8, 45, { k: 'flare', deck: (d + 1 + (n % 3)) % 4 });
    } else if (way === 1) add(60 - cuts * 8, 80, { k: 'swing', y: Math.max(-40, Math.min(215, y)), dir: n % 2 ? 1 : -1 });
    else {
      add(55, 14, { k: 'limb', x, y, limb: 0 });
      for (let k = 0; k < 3 + cuts * 2; k++) { const r = DECKS[(n + k) % 4]; add(65 + k * 9, 14, { k: 'limb', x: Math.round(r[0] + 30 + roll(n, k) * (r[2] - r[0] - 60)), y: Math.round(r[1] + 25 + roll(k, n) * (r[3] - r[1] - 50)), limb: k % 3 }); }
    }
  }
}

/** Where the gaze is looking from, and whether a pillar is between it and (x, y). */
export const EYE = [0, -150];
function hidden(x, y) {
  for (let s = 0.1; s < 1; s += 0.02) {
    const a = EYE[0] + (x - EYE[0]) * s, b = EYE[1] + (y - EYE[1]) * s;
    if (PILLARS.some(([x0, y0, x1, y1]) => a >= x0 && a <= x1 && b >= y0 - 60 && b <= y1)) return true;
  }
  return false;
}
export const gazeAngle = h => h.from + (h.to - h.from) * Math.max(0, Math.min(1, h.t / h.life));
export const sweepX = h => h.dir * (-480 + Math.max(0, h.t) * (960 / h.life));

function struck(h, x, y) {
  if (h.k === 'trap') return h.t > 4 && h.tiles.includes(tileAt(x, y));
  if (h.k === 'sweep') return Math.abs(x - sweepX(h)) < 34 && Math.floor((y - TILE.y0) / TILE.h) === h.row;
  if (h.k === 'gaze') return Math.abs(Math.atan2(y - EYE[1], x - EYE[0]) - gazeAngle(h)) < 0.075 && !hidden(x, y);
  if (h.k === 'face') return Math.hypot(x - h.x, y - h.y) < 30;
  if (h.k === 'flare') return inRect(DECKS[h.deck], x, y);
  if (h.k === 'swing') return Math.abs(x - sweepX(h)) < 48 && Math.abs(y - h.y) < 40;
  return h.t <= 6 && Math.hypot(x - h.x, y - h.y) < 46; // a limb landing
}

/** `over(i, here, won)` when it is won or lost. */
/** Where the leader hangs just now: it swings wider with every cord that is cut. [x, y] from the middle of the stage. */
export const swing = f => { const cuts = f.cut.filter(Boolean).length; return [Math.sin(f.t / (52 - cuts * 10)) * (60 + cuts * 45) * (f.daze > 0 ? 0.4 : 1), f.i === 2 ? -170 : -150]; };
/** What the players' moves can hit. Blows never cut a cord: enough of them and it reels, stops attacking for a while, and cords give way twice as fast. */
export const SORE = 30, DAZE = 150, CALM = 420;
export function foe(ws) {
  const f = ws.gf; if (!f || f.t < 0) return []; const [x, y] = swing(f);
  return [{ x: STAGE.x + x, y: STAGE.y + y + 24, r: f.i === 2 ? 96 : 84, key: 'vl' + f.i, boss: true, fight: true, max: SORE, hp: SORE - (f.sore ?? 0), hit(p, out, dmg) {
    f.sting = 9; if (f.calm > 0) return; f.sore = (f.sore ?? 0) + Math.max(0, Math.min(dmg || 0, 10)); if (f.sore < SORE) return;
    f.sore = 0; f.daze = DAZE; f.calm = CALM; f.haz = []; for (const q of out ?? [p]) if (q.vg) say(q, 'IT REELS! CUT A CORD, QUICK');
  } }];
}
export function tick(ws, out, over) {
  const f = ws.gf, here = out.filter(p => p.vg);
  if (!f) return;
  if (!here.length) { ws.gf = null; return; }
  if (++f.t < 0) return;
  const cuts = f.cut.filter(Boolean).length;
  if (f.sting > 0) f.sting--; if (f.calm > 0) f.calm--; if (f.daze > 0) f.daze--;
  if (!(f.daze > 0) && f.t % (150 - cuts * 24) === 1) attack(ws, here[f.n % here.length], cuts);
  for (const h of f.haz) {
    h.t++;
    if (h.t < 0) continue;
    if (h.k === 'face') { // it follows the nearest of you, until a pillar stops it
      const to = here.reduce((a, b) => (Math.hypot(b.x - STAGE.x - h.x, b.y - STAGE.y - h.y) < Math.hypot(a.x - STAGE.x - h.x, a.y - STAGE.y - h.y) ? b : a));
      const dx = to.x - STAGE.x - h.x, dy = to.y - STAGE.y - h.y, d = Math.hypot(dx, dy) || 1, v = 1.7 + cuts * 0.3;
      h.x += dx / d * v; h.y += dy / d * v;
      if (PILLARS.some(r => inRect(r, h.x, h.y))) h.t = h.life;
    }
    for (const p of here) if (h.t < h.life && p.vg.inv <= 0 && !p.untouched && struck(h, p.x - STAGE.x, p.y - STAGE.y)) {
      p.vg.hp--;
      p.vg.inv = INV;
      p.zapped = (p.zapped ?? 0) + 1;
      if (h.k === 'face') h.t = h.life;
    }
  }
  f.haz = f.haz.filter(h => h.t < h.life + 12);
  for (const p of here) if (p.vg.inv > 0) p.vg.inv--;
  if (here.every(p => p.vg.hp <= 0)) { ws.gf = null; return over(f.i, here, false); }
  let holding = null;
  for (const p of here) {
    if (!p.keys?.e || p.vg.hp <= 0) continue;
    const k = ARENAS[f.i].posts.findIndex((q, n) => !f.cut[n] && Math.hypot(p.x - STAGE.x - q[0], p.y - STAGE.y - q[1]) < 75);
    if (k >= 0) { holding = k; break; }
  }
  if (holding === null) { f.hold = null; return; }
  f.hold = f.hold?.k === holding ? { k: holding, t: f.hold.t + (f.daze > 0 ? 2 : 1) } : { k: holding, t: 1 };
  if (f.hold.t < CUT_TICKS) return;
  f.cut[holding] = true;
  f.hold = null;
  f.haz = [];
  if (!f.cut.every(Boolean)) { for (const p of here) say(p, 'SNAP. IT GETS ANGRIER'); return; }
  ws.gf = null;
  over(f.i, here, true);
}
