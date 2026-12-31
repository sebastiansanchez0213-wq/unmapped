// THE ROOMS BEHIND FOUR GATES of the town: the joinery behind the big door, the gallery behind the long wall in Mask
// Square, the loft over the forge, the costume store in the north. Nobody is in them. The last strings that tie each gate shut run through its room, to
// three things they are tied to: hold E at each, the strings drop, and the gate swings open. No drawing, no input.

export const STAGE = { x: 84000, y: 8000 }; // the middle of the screen while you are in one (in the town's own numbers, past its rooms)
export const CUT_TICKS = 45, INTRO = 70, FALLING = 100; // to cut a string; the way in; and the strings coming down
export const OPENS = ['THE BIG DOOR SWINGS OPEN', 'THE LONG WALL OPENS', 'THE FORGE SWINGS OPEN', 'THE COSTUME STORE OPENS'];
export const inStage = (x, y) => Math.abs(x - STAGE.x) < 900 && Math.abs(y - STAGE.y) < 900;

// the joinery's floor: eight boards by three
export const TILE = { x0: -432, y0: -72, w: 108, h: 105, cols: 8, rows: 3 };
// the gallery's pillars (their feet), [x0, y0, x1, y1]
export const PILLARS = [[-252, 30, -180, 72], [180, 30, 252, 72], [-126, 156, -54, 198], [54, 156, 126, 198]];
// the loft's walkways
export const DECKS = [[-444, 66, -234, 252], [234, 66, 444, 252], [-105, -18, 105, 66], [-147, 105, 147, 252]];
export const BRIDGES = [[-240, 141, -141, 195], [141, 141, 240, 195], [-33, 60, 33, 111]];

export const ARENAS = [
  { posts: [[-378, 186], [0, 24], [378, 186]], spawn: [0, 190] },
  { posts: [[-390, 150], [0, 36], [390, 150]], spawn: [0, 110] },
  { posts: [[-366, 165], [0, 27], [366, 165]], spawn: [0, 190] },
  { posts: [[-330, 170], [0, 30], [330, 170]], spawn: [0, 190] },
];
const inRect = ([a, b, c, d], x, y) => x >= a && x <= c && y >= b && y <= d;

export const at = ([x, y]) => ({ x: STAGE.x + x, y: STAGE.y + y });
/** What you cannot walk into, in room `i`. */
export function walled(wx, wy, i = 0) {
  const x = wx - STAGE.x, y = wy - STAGE.y;
  if (i === 2) return !DECKS.some(r => inRect(r, x, y)) && !BRIDGES.some(r => inRect(r, x, y));
  if (x < -432 || x > 432 || y < -68 || y > 242) return true;
  return i === 1 && PILLARS.some(r => inRect(r, x, y));
}

const say = (player, text) => { player.notice = text; player.noticeId = (player.noticeId ?? 0) + 1; };

/** Everyone in `out` into room `i`. `p.vg` marks them as in there. */
export function begin(ws, i, out) {
  ws.gf = { i, t: -INTRO, cut: [false, false, false], hold: null, fell: 0 };
  out.forEach((p, k) => { Object.assign(p, at([ARENAS[i].spawn[0] + k * 40, ARENAS[i].spawn[1]]), { vg: { in: 1 }, frozen: 40 }); for (const f of ['hop', 'watch', 'drift', 'vscene']) delete p[f]; });
}

/** `over(i, here)` when the strings are down. */
export function tick(ws, out, over) {
  const f = ws.gf, here = out.filter(p => p.vg); if (!f) return;
  if (!here.length) { ws.gf = null; return; }
  if (++f.t < 0) return;
  if (f.fell > 0) { if (++f.fell > FALLING) { ws.gf = null; over(f.i, here); } return; }
  let holding = null;
  for (const p of here) {
    if (!p.keys?.e) continue;
    const k = ARENAS[f.i].posts.findIndex((q, n) => !f.cut[n] && Math.hypot(p.x - STAGE.x - q[0], p.y - STAGE.y - q[1]) < 75);
    if (k >= 0) { holding = k; break; }
  }
  if (holding === null) { f.hold = null; return; }
  f.hold = f.hold?.k === holding ? { k: holding, t: f.hold.t + 1 } : { k: holding, t: 1 };
  if (f.hold.t < CUT_TICKS) return;
  f.cut[holding] = true; f.at = f.t; f.last = holding; f.hold = null;
  const n = f.cut.filter(Boolean).length;
  if (n < 3) { for (const p of here) say(p, `SNAP. THE STRING RUNS OUT THROUGH THE ROOF  ${n}/3`); return; }
  f.fell = 1; for (const p of here) say(p, 'ALL THE STRINGS LET GO');
}
