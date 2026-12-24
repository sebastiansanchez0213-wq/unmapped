// VELDT: a town in long golden grass where everything a person remembers is woven into the pattern on their own roof.
// Someone pulls the patterns out at night and winds them on the Puppet Master's gold string. No drawing, no input.
//
// The way through: the elder who has forgotten their name; three coloured goats to herd home; three cloths to dye in
// vats that must be caught at the boil; three roofs to weave again, over and under; the loose thread to follow through
// a house and over the roofs; the one roof that moves, seen from the watch-tower; the bell that brings the town out;
// and the Unpicker, on the great loom (veldtboss.js).

import { MW, MH, PAD, SITE, PEN, CART, STRING, DYE, LANES, along, long, quarterAt, laneDist } from './veldtmap.js';
import { HOUSES, PEOPLE, BLANKS, WALKERS, walkerAt, byId, blocked, clear, wet, bridged, standing } from './veldttown.js';
import { roomAt, roomSolid, roomsOf, room, hasUp, FAR } from './veldtrooms.js';
import * as Boss from './veldtboss.js';
import * as Say from './veldtsay.js';

export { MW, MH, PAD, MW as mapW };
const { hypot, abs, min, max, floor, round, cos, sin, PI } = Math;
const say = (p, s) => { p.notice = s; p.noticeId = (p.noticeId ?? 0) + 1; };
const talk = (p, lines) => { p.talk = { n: (p.talk?.n ?? 0) + 1, lines }; };
const buzz = p => { p.zapped = (p.zapped ?? 0) + 1; };
const far = (p, x, y) => hypot(p.x - x, p.y + 24 - y);
export const [ELDER, GOATS, DYES, ROOFS_, CHASE, LOOK, BELL, HALL, DONE] = [0, 1, 2, 3, 4, 5, 6, 7, 8];
/** Dark from the last roof until the patterns come home. */
export const night = ws => ws.step >= CHASE && !ws.won;

// ---- the stages, past the rooms: three roofs, the planks, and the great loom
const SX = 80000;
export const inTown = x => x < MW + 400;
export const ROOFS = [
  { id: 'elder', lx: 84, cols: 5, rows: 3, seen: 4, over: (c, r) => (c + r) % 2 === 0 },
  { id: 'shepherd', lx: -92, cols: 6, rows: 4, seen: 4, over: (c, r) => ((c - r) % 4 + 4) % 4 < 2 },
  { id: 'weaver', lx: 60, cols: 6, rows: 5, seen: 6, over: (c, r) => abs(c % 6 - 3) === abs(r - 2) },
].map((r, k) => { const b = byId(r.id), w = (r.cols + r.seen) * 64, h = r.rows * 48; return { ...r, k, b, x: SX + k * 2000, y: 2000, w, h, x0: SX + k * 2000 - w / 2, y0: 2000 - h / 2, ladder: [b.x + r.lx, b.y] }; });
export const roofAt = (x, y) => (x > FAR && y < 3500 ? ROOFS[round((x - SX) / 2000)] ?? null : null);
/** Which crossing of a roof the feet are on: [column among the open ones, row] or null. */
export function crossing(R, x, y) { const c = floor((x - R.x0) / 64) - R.seen, r = floor((y + 24 - R.y0) / 48); return c >= 0 && c < R.cols && r >= 0 && r < R.rows ? [c, r] : null; }
export const right = (R, w, c, r) => (w[r * R.cols + c] === '1') === R.over(c + R.seen, r);
export const columnRight = (R, w, c) => { for (let r = 0; r < R.rows; r++) if (!right(R, w, c, r)) return false; return true; };
const tangled = R => { let s = ''; for (let r = 0; r < R.rows; r++) for (let c = 0; c < R.cols; c++) s += (R.over(c + R.seen, r) !== ((c * 7 + r * 5 + R.k) % 5 < 2 || (c === R.cols - 1 && r === 0))) ? '1' : '0'; return s; };

export const PLANK = { x: SX, y: 5000, roofs: [[-560, -250, -110, 120], [-30, 230, -170, 90], [450, 760, -110, 130]], planks: [[-260, -20, 30], [220, 460, -70]] };
export const onPlank = (x, y) => x > FAR && y > 3500 && y < 6500;
/** Which roof of the crossing holds these feet (3: a plank; -1: nothing). */
export function plankFloor(x, y) { const a = x - PLANK.x, b = y + 24 - PLANK.y, i = PLANK.roofs.findIndex(([x0, x1, y0, y1]) => a > x0 && a < x1 && b > y0 && b < y1); return i >= 0 ? i : PLANK.planks.some(([x0, x1, py]) => a > x0 && a < x1 && abs(b - py) < 27) ? 3 : -1; }

// ---- the loose thread's way: through lanes, a house, over the planks, another house, and out again
const chaseA = byId('chase1'), chaseB = byId('chase2');
const inRoom = (R, pts) => ({ n: R.n, pts: pts.map(([x, y]) => [R.x + x, R.y + y]) });
const LEGS = (() => {
  const [a0, a1] = roomsOf(chaseA), [b0, b1] = roomsOf(chaseB), up = (R, S, y) => [[R.door[0], R.h], [R.door[0], y], [S.x, y], [S.x, S.y + 8]], over = R => [[R.down.x, R.down.y + 20], [R.down.x, 150], [R.open.x, 150], [R.open.x, 12]];
  return [
    { town: true, pts: [[11100, 5050], [10960, 5090], [11000, 5400], [11040, 5680], [10900, 5760], [chaseA.dx, chaseA.dy + 14]] },
    inRoom(a0, up(a0, a0.stairs, 190)), inRoom(a1, over(a1)),
    { plank: true, pts: [[PLANK.x - 500, PLANK.y + 30], [PLANK.x - 10, PLANK.y + 30], [PLANK.x + 100, PLANK.y - 70], [PLANK.x + 480, PLANK.y - 70], [PLANK.x + 730, PLANK.y - 20]] },
    inRoom(b1, over(b1).reverse()), inRoom(b0, up(b0, b0.stairs, 190).reverse()),
    { town: true, pts: [[chaseB.dx, chaseB.dy + 14], [10240, 6560], [9960, 6615], [9740, 6660], [9756, 6590]] },
  ];
})();
export const legOf = ws => LEGS[ws.thread?.l ?? 0];
const onLeg = (L, p) => (L.town ? inTown(p.x) : L.plank ? onPlank(p.x, p.y) : roomAt(p.x, p.y)?.n === L.n);
export const threadAt = ws => along(legOf(ws).pts, ws.thread?.s ?? 0);

/** Where the Unpicker walks when it is seen: over the roofs, to the Loom Hall. */
export const STRIDE = [[10480, 2700], [10640, 3150], [10300, 3700], [10560, 4150], [10440, 4420]], STRIDING = 330;
const mover = byId('mover');

// ---- the crowd that comes when the bell rings
const BRING = [CART.slice(11), CART.slice(12), CART.slice(12), [[11400, 4900], [10960, 5080], [10620, 5030]]];
export const CROWD = Array.from({ length: 44 }, (_, i) => { const g = i % 4, k = floor(i / 4), sx = (k % 2 ? 1 : -1) * (74 + floor(k / 2) * 46 + (g * 17) % 30), to = clear(SITE.plaza[0] + sx, SITE.plaza[1] + 20 + g * 36 - (k % 3) * 10), pts = [...BRING[g], to]; return { i, g, k, pts, n: long(pts), kind: ['horned', 'heron', 'brute', 'spindle', 'hooded', 'moth', 'snail', 'masked', 'button', 'lamp', 'stack', 'peddler'][(i * 5) % 12] }; });
export function crowdAt(ws, c) { const t0 = ws.rung?.[c.g]; if (t0 === undefined) return null; const s = (ws.t - t0) * 2.7 - c.k * 44; if (s < 0) return null; const [x, y, dx] = along(c.pts, s); return { x, y, still: s >= c.n, flip: s >= c.n ? x > SITE.plaza[0] : dx < 0 }; }

// ---- people with a part in the story, and small things to find
export const CAST = Object.fromEntries(Object.entries({ elder: ['elder', ...SITE.elder], herder: ['brute', 5444, 4628], dyer: ['heron', 7560, 5268], owner: ['snail', byId('shepherd').dx + 60, byId('shepherd').dy + 28], weaver: ['weaver', byId('weaver').dx - 60, byId('weaver').dy + 30], ringer: ['lamp', 9290, 5486] }).map(([k, [kind, x, y]]) => { const [a, b] = clear(x, y); return [k, { kind, x: a, y: b }]; }));
export const NIBS = [[4560, 6470], [7990, 6900], [5200, 2720], [10660, 3060], [2900, 6700]].map(p => clear(...p));
export const WELL = clear(7120, 4640), TEA = clear(4420, 2130), BALL = [5390, 7250], CROW = clear(3050, 7050);
export const FLOCKS = [[1500, 5000], [3000, 7900], [2900, 4500], [12900, 5400], [8700, 9100], [12500, 7600], [6400, 9300]].map(p => clear(...p));
export const CARTS = [{ x: CART[0][0], y: CART[0][1] }, { x: CART.at(-1)[0], y: CART.at(-1)[1] }];
export const ROPE = [byId('bell').x + 56, byId('bell').y + 6];
const BEAT = [112, 94, 80, 68, 100];
/** How far through its swing the bell is (0.5: the knot is at its lowest, pull now). */
export const swing = ws => ((ws.t - (ws.bell?.t0 ?? 0)) % BEAT[min(4, ws.bell?.n ?? 0)]) / BEAT[min(4, ws.bell?.n ?? 0)];
export const low = ws => abs(swing(ws) - 0.5) < 0.14;
/** 0 dull, 1 warming, 2 bright (dip now), 3 spent; and how far through that. */
export function vat(ws, i) { const h = (ws.t + i * 83) % 250; return h < 100 ? [0, h / 100] : h < 150 ? [1, (h - 100) / 50] : h < 232 ? [2, (h - 150) / 82] : [3, (h - 232) / 18]; }
export const WANT = [3, 6, 5]; // orange, green, purple: red is 1, yellow 2, blue 4; 8 is mud

/** Is this house's pattern gone just now? They come home one by one, nearest the Loom Hall first. */
export function bareNow(ws, b) {
  if (!b.bare) return false; if (ws.won) return (ws.t - (ws.fly ?? 0)) * 16 < hypot(b.x - SITE.hall[0], b.y - SITE.hall[1]);
  const k = ROOFS.findIndex(r => r.b === b); return k < 0 || !ws.roofs[k];
}

// ---- goats: they know the way home, but only go when you are behind them
const F = 32, FX = 3300, FY = 2500, FW = 128, FH = 168; let field = null, front = null;
function flow() { // (worked out a little at a time, once)
  if (!field) { field = new Int16Array(FW * FH).fill(-1); const s = floor((PEN.y - FY) / F) * FW + floor((PEN.x - FX) / F); field[s] = 0; front = [s]; }
  for (let n = 0; n < 260 && front.length; n++) { const k = front.shift(), i = k % FW, j = floor(k / FW); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= FW || y >= FH || field[y * FW + x] !== -1) continue; if (blocked(FX + x * F + 16, FY + y * F + 16, 12)) field[y * FW + x] = -2; else { field[y * FW + x] = field[k] + 1; front.push(y * FW + x); } } }
}
export const homeward = (x, y) => { // toward the middle of the next square on the way home
  const i = floor((x - FX) / F), j = floor((y - FY) / F); if (!field || i < 1 || j < 1 || i > FW - 2 || j > FH - 2) return null; let best = field[j * FW + i], d = null; if (best < 0) best = 9999; const open = (a, b) => field[(j + b) * FW + i + a] >= 0;
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const v = field[(j + b) * FW + i + a]; if (v < 0 || v >= best || (a && b && !(open(a, 0) && open(0, b)))) continue; best = v; const X = FX + (i + a + 0.5) * F - x, Y = FY + (j + b + 0.5) * F - y, n = hypot(X, Y) || 1; d = [X / n, Y / n]; }
  return d;
};export const penned = (x, y) => abs(x - PEN.x) < PEN.hw - 14 && abs(y - PEN.y) < PEN.hh - 14;
export const herd = () => ({ goats: [[0, 5560, 6120], [1, 4240, 5290], [2, 5280, 3560]].map(([c, x, y]) => { const [a, b] = clear(x, y); return { c, x: a, y: b, in: 0, hx: 1, hy: 0, run: 0, m: 0, stuck: 0 }; }) });
function goat(ws, g, out) {
  const p = out.filter(q => inTown(q.x)).sort((a, b) => far(a, g.x, g.y) - far(b, g.x, g.y))[0], d = p ? far(p, g.x, g.y) : 1e9; g.m = 0;
  if (g.in) { if ((ws.t + g.c * 40) % 130 < 26) { const a = (floor((ws.t + g.c * 40) / 130) * 2.4 + g.c) % 6.28, x = g.x + cos(a) * 1.2, y = g.y + sin(a) * 0.8; if (penned(x, y) && !blocked(x, y, 10)) { g.x = x; g.y = y; g.hx = cos(a); g.m = 1; } } return; }
  const go = (x, y, v) => { let moved = false; if (!blocked(g.x + x * v, g.y, 11)) { g.x += x * v; moved = true; } if (!blocked(g.x, g.y + y * v, 11)) { g.y += y * v; moved = true; } if (moved) { g.hx = x; g.hy = y; g.m = 1; } return moved; };
  const h = homeward(g.x, g.y), closeHome = abs(g.x - PEN.x) < 250 && abs(g.y - PEN.y) < 120;
  if (g.run > 0) { g.run--; if (h && !go(h[0], h[1], 4.4)) { g.x = (floor((g.x + h[0] * F - FX) / F) + 0.5) * F + FX; g.y = (floor((g.y + h[1] * F - FY) / F) + 0.5) * F + FY; g.m = 1; } } // (over a corner it hops)
  else if (d < 175 || (closeHome && d < 420)) {
    const ax = (g.x - p.x) / (d || 1), ay = (g.y - p.y - 24) / (d || 1); let best = null, score = -0.35;
    if (h && (closeHome || ax * h[0] + ay * h[1] > 0.05)) { if (go(h[0], h[1], d < 100 ? 3.9 : 2.9)) g.stuck = 0; else if (++g.stuck > 6) { g.run = 8; g.stuck = 0; } } else {
    if (h && ax * h[0] + ay * h[1] < -0.3) { if (d < 82) { g.run = 36; say(p, 'IT JUMPS RIGHT PAST YOU'); } else if (d < 150) go(ax, ay, 1.1); return; } // (you are in its way home: it backs off, then jumps past)
    for (let k = 0; k < 16; k++) { const a = k * PI / 8, x = cos(a), y = sin(a); if (blocked(g.x + x * 18, g.y + y * 18, 11) || blocked(g.x + x * 40, g.y + y * 40, 8)) continue; const s = x * ax + y * ay + (h ? (x * h[0] + y * h[1]) * (closeHome ? 1.6 : 0.75) : 0) + (x * g.hx + y * g.hy) * 0.2; if (s > score) { score = s; best = [x, y]; } }
    if (best && go(best[0], best[1], d < 100 ? 3.9 : 2.9)) g.stuck = 0; else if ((g.stuck = (g.stuck ?? 0) + 1) > 20) { g.run = 30; g.stuck = 0; } }
  } else if ((ws.t + g.c * 61) % 210 < 24) { const a = floor((ws.t + g.c * 61) / 210) * 2.1; go(cos(a), sin(a) * 0.7, 0.9); }
  if (penned(g.x, g.y)) { g.in = 1; const n = ws.goats.filter(q => q.in).length; for (const q of out) if (far(q, g.x, g.y) < 900) say(q, `THE ${['RED', 'YELLOW', 'BLUE'][g.c]} GOAT IS IN  ${n}/3`); if (n === 3) advance(ws, DYES, out, 'ALL HOME. THE DYE WORKS WANTS THAT WOOL'); }
}

function advance(ws, step, out, line) { if (ws.step >= step) return; ws.step = step; ws.since = ws.t; if (line) for (const p of out ?? []) say(p, line); }
const put = (p, x, y, face = 'down') => { Object.assign(p, { x: round(x), y: round(y), face, frozen: 10, vfade: 16 }); delete p.drift; };
const outside = (p, b) => put(p, b.dx, b.dy + 2, 'down');
const go = (p, R, x, y, face) => put(p, R.x + x, R.y + y - 24, face);

/** Everything E could do from here: { x, y (where the arrow points), d (how near), f }. */
function acts(ws, p) {
  const list = [], add = (x, y, r, f, lift = 62, first = 0) => { const d = far(p, x, y); if (d < r) list.push({ x, y: y - lift, d: d - first, f }); };
  if (p.hop || p.watch) return list;
  const after = ws.won ? 1 : 0, chat = (q, pools) => () => { const a = pools[after] ?? pools[0]; p.vsay = (p.vsay ?? 0) + 1; talk(p, [a[(q.i + p.vsay) % a.length]]); };
  const R = roomAt(p.x, p.y);
  if (R) {
    if (R.stairs) add(R.x + R.stairs.x, R.y + R.stairs.y + 14, 54, () => { const U = room(R.n + 1); go(p, U, U.down.x, U.down.y + 34, 'down'); }, 96);
    if (R.down) add(R.x + R.down.x, R.y + R.down.y, 56, () => { const D = room(R.n - 1); go(p, D, D.stairs.x, D.stairs.y + 26, 'down'); }, 20);
    if (R.open) add(R.x + R.open.x, R.y + 20, 60, () => { const first = R.id === 'chase1'; put(p, PLANK.x + (first ? -500 : 700), PLANK.y + (first ? 6 : -40), first ? 'right' : 'left'); p.vroof = first ? 0 : 2; say(p, first ? 'OUT OVER THE LANE. MIND THE PLANKS' : 'BACK OVER THE PLANKS'); }, 90);
    for (const q of R.folk) add(q.x, q.y, 74, chat(q, Say.INSIDE[q.say] ?? Say.INSIDE.home));
    return list;
  }
  if (onPlank(p.x, p.y)) { for (const [k, x, b] of [[0, -540, chaseA], [2, 740, chaseB]]) add(PLANK.x + x, PLANK.y - 10, 66, () => { const U = roomsOf(b)[1]; go(p, U, U.open.x, 44, 'down'); }, 40); return list; }
  const S = roofAt(p.x, p.y);
  if (S) {
    const at = crossing(S, p.x, p.y);
    if (at && !ws.roofs[S.k]) list.push({ x: S.x0 + (at[0] + S.seen) * 64 + 32, y: S.y0 + at[1] * 48 + 10, d: 0, f: () => flip(ws, S, at, p) });
    add(S.x - S.w / 2 + 30, S.y + S.h / 2 + 74, 60, () => { p.vfade = 16; put(p, S.ladder[0], S.ladder[1] + 4, 'down'); }, 50); return list;
  }
  if (Boss.inArena(p.x, p.y)) return list;
  if (!inTown(p.x)) return list;
  // the story
  const C = CAST, wait = Say.ELDER.wait[max(0, min(6, ws.step - 1))];
  add(C.elder.x, C.elder.y, 84, () => { if (ws.step === ELDER) { talk(p, Say.ELDER.first); advance(ws, GOATS, null); } else talk(p, ws.won ? Say.ELDER.after : ws.roofs[0] && ws.step === ROOFS_ ? ['HORNBUTTON. HORNBUTTON. IT GROWS ON YOU. LIKE MOSS.'] : wait); }, 96, 20);
  add(C.herder.x, C.herder.y, 74, () => talk(p, [ws.won ? 'THE GOATS SHUT THE GATE THEMSELVES NOW.' : ws.step === GOATS ? 'THEY RUN FROM YOU. SO STAND WHERE THEY SHOULD NOT GO.' : ws.step > GOATS ? 'GOOD HERDING. YOU SMELL LIKE ONE OF THEM.' : 'I HAD THREE GOATS. NOW I HAVE A GATE.']), 100);
  add(C.dyer.x, C.dyer.y, 70, () => talk(p, [ws.won ? 'WE DYED THE RIVER FOR YOU. IT DID NOT ASK.' : ws.step === DYES ? 'DIP TWICE. ONLY WHEN IT BOILS BRIGHT. MATCH THE FLAGS.' : ws.step > DYES ? 'LOVELY. THAT PURPLE WILL OUTLIVE US.' : 'NO WOOL, NO COLOUR. THE GOATS ARE LATE.']), 90);
  add(C.owner.x, C.owner.y, 70, () => talk(p, [ws.won || ws.roofs[1] ? 'I REMEMBER EVERY GOAT. SOME OF THEM UNKINDLY.' : 'I LIVE IN THIS SHELL. I THINK THE HOUSE IS A FRIEND.']), 80);
  add(C.weaver.x, C.weaver.y, 70, () => talk(p, [ws.won || ws.roofs[2] ? 'FOUR ARMS AND I STILL COULD NOT HOLD ON TO IT.' : 'FOUR ARMS. NO IDEA WHAT FOR.']), 90);
  add(C.ringer.x, C.ringer.y, 70, () => talk(p, [ws.won ? 'RING IT WHENEVER YOU LIKE. NOBODY SLEEPS ANYWAY.' : 'WATCH THE KNOT. PULL WHEN IT HANGS LOW.']), 90);
  if (ws.step >= DYES && !ws.won || ws.step > DYES) dyeing(ws, p, add);
  for (const r of ROOFS) if (ws.step >= ROOFS_ && !(ws.roofs[r.k] && ws.step === ROOFS_)) add(r.ladder[0], r.ladder[1] + 8, 48, () => { ws.weave[r.k] ??= tangled(r); put(p, r.x - r.w / 2 + 40, r.y + r.h / 2 + 34, 'up'); say(p, ws.roofs[r.k] ? 'IT IS WHOLE. IT HUMS UNDER YOUR BOOTS' : r.k ? 'CARRY THE PATTERN ON. E TURNS A CROSSING' : 'CARRY THE PATTERN ON: OVER, UNDER. E TURNS A CROSSING'); }, 110, 10); else if (ws.step < ROOFS_) add(r.ladder[0], r.ladder[1] + 8, 40, () => say(p, 'A LADDER, AND NOTHING TO WEAVE WITH YET'), 110);
  const T = byId('tower'); add(T.x, T.y + 16, 62, () => { p.watch = { x: T.x, y: T.y - 300 }; say(p, ws.step === LOOK ? 'LOOK AROUND. PRESS E ON THE ROOF THAT MOVES' : 'THE WHOLE TOWN. E ON THE TOWER TO CLIMB DOWN'); }, 120);
  add(ROPE[0], ROPE[1], 50, () => ring(ws, p), 60, 12);
  for (let k = 0; k < 2; k++) if (abs(p.x - CARTS[k].x) < 90) add(CARTS[k].x, CARTS[k].y, 70, () => { p.hop = { kind: 'cart', s: k ? long(CART) : 0, d: k ? -1 : 1 }; say(p, 'THE WOOL CART. IT GOES ONE WAY AND THEN THE OTHER'); }, 90);
  // small things
  add(...WELL, 66, () => { p.vecho = (p.vecho ?? 0) + 1; talk(p, [['YOU SAY HELLO. THE WELL SAYS: HELLO AGAIN.', 'YOU SAY NOTHING. THE WELL SAYS: SPEAK UP.', 'YOU SAY GOODBYE. THE WELL SAYS: NOT YET.', 'THE WELL SAYS YOUR NAME. YOU NEVER TOLD IT.'][(p.vecho - 1) % 4]]); }, 70);
  add(...TEA, 86, () => { p.vtea = (p.vtea ?? 0) + 1; talk(p, [['THE GOATS STOP TALKING. ONE OFFERS YOU A CUP.', 'IT IS GRASS TEA. IT IS QUITE GOOD.', 'THEY WAIT, POLITELY, UNTIL YOU GO.'][(p.vtea - 1) % 3]]); }, 60);
  NIBS.forEach(([x, y], i) => { if (!(ws.nibs[i] > 0)) add(x, y, 56, () => { if (p.vnib) ws.nibs[p.vnib.i] = 0; ws.nibs[i] = 1; p.vnib = { i, x, y }; say(p, 'IT IS YOURS NOW. IT HAS DECIDED'); }, 40); });
  // people and doors
  for (const q of standing(p.x - 90, p.y - 60, p.x + 90, p.y + 130)) { if (q.blank !== undefined) { const b = bareNow(ws, HOUSES[q.blank]); add(q.x, q.y, 66, () => { const a = Say.BLANK[b ? 0 : 1]; p.vsay = (p.vsay ?? 0) + 1; talk(p, [a[(q.i + p.vsay) % a.length]]); }); } else if (!night(ws) || q.i % 3 === 0) add(q.x, q.y, 66, night(ws) ? chat(q, [ws.step >= HALL ? Say.LAMPS : Say.NIGHT]) : chat(q, Say.STREET[q.q])); }
  if (!night(ws)) for (const w of WALKERS) { const a = walkerAt(w, ws.t); if (far(p, a.x, a.y) < 60) add(a.x, a.y, 60, chat(w, Say.STREET[w.q])); }
  if (ws.step === HALL) for (const c of CROWD) { const a = crowdAt(ws, c); if (a?.still && far(p, a.x, a.y) < 60) add(a.x, a.y, 56, chat(c, [Say.LAMPS])); }
  for (const b of HOUSES) if (b.in && abs(b.dx - p.x) < 60 && abs(b.dy - p.y) < 90) add(b.dx, b.dy + 14, 46, () => enter(ws, p, b), 100, 4);
  return list;
}
function enter(ws, p, b) { const [R] = roomsOf(b); if (!R) return; go(p, R, R.door[0], R.h - 30, 'up'); }

function dyeing(ws, p, add) {
  const held = p.vcloth, on = ws.step === DYES;
  add(...DYE.basket, 60, () => { p.vcloth = 0; say(p, on ? 'A WHITE CLOTH. TWO DIPS MAKE A NEW COLOUR' : 'A WHITE CLOTH, FOR FUN'); }, 46);
  DYE.vats.forEach(([x, y], i) => add(x, y + 14, 66, () => {
    if (held === undefined || held === null) return say(p, 'YOU NEED A CLOTH. THE BASKET IS BY THE WALL'); if (held === 8) return say(p, 'MUD IS MUD. RINSE IT IN THE TROUGH');
    const [s] = vat(ws, i), c = 1 << i; p.vdip = ws.t; p.frozen = 16; if (s !== 2) { p.vcloth = 8; buzz(p); return say(p, 'TOO EARLY! IT CAME OUT MUD. WAIT FOR THE BRIGHT BOIL'); }
    if (held & c) return say(p, 'IT IS AS ' + ['RED', 'YELLOW', 'BLUE'][i] + ' AS IT GETS'); const two = [1, 2, 4].filter(k => held & k).length; if (two > 1) { p.vcloth = 8; return say(p, 'THREE COLOURS MAKE MUD'); }
    p.vcloth = held | c; say(p, two ? `${{ 3: 'ORANGE', 6: 'GREEN', 5: 'PURPLE' }[held | c]}! HANG IT UNDER ITS FLAG` : `${['RED', 'YELLOW', 'BLUE'][i]}. ONE MORE DIP, IN ANOTHER VAT`);
  }, 70, 8));
  add(...DYE.trough, 66, () => { if (held === undefined || held === null) return say(p, 'WATER. IT REMEMBERS EVERY COLOUR'); p.vcloth = 0; say(p, 'WHITE AGAIN. NOBODY SAW'); }, 46);
  DYE.poles.forEach(([x, y], i) => { if (on && !ws.hung[i]) add(x, y + 10, 52, () => {
    if (held === undefined || held === null) return say(p, `THIS FLAG WANTS ${['ORANGE', 'GREEN', 'PURPLE'][i]}`); if (held !== WANT[i]) return say(p, held === 8 ? 'IT WANTS A COLOUR. THAT IS A PUDDLE' : `THIS FLAG WANTS ${['ORANGE', 'GREEN', 'PURPLE'][i]}`);
    ws.hung[i] = ws.t || 1; p.vcloth = null; const n = ws.hung.filter(Boolean).length; say(p, `THAT IS THE ONE  ${n}/3`); if (n === 3) advance(ws, ROOFS_, [p], 'THREE COLOURS OF ROOF THREAD. NOW FOR THE ELDER\'S ROOF');
  }, 110, 6); });
}

function flip(ws, S, [c, r], p) {
  const w = ws.weave[S.k] ?? tangled(S), i = r * S.cols + c; if (columnRight(S, w, c)) return say(p, 'THAT ROW IS RIGHT. LEAVE IT BE'); ws.weave[S.k] = w.slice(0, i) + (w[i] === '1' ? '0' : '1') + w.slice(i + 1); ws.flipped = [S.k, c, r, ws.t];
  if (Array.from({ length: S.cols }, (_, k) => columnRight(S, ws.weave[S.k], k)).every(Boolean)) {
    ws.roofs[S.k] = ws.t || 1; const n = ws.roofs.filter(Boolean).length; talk(p, Say.OWNERS[S.k]); if (n === 3) advance(ws, CHASE, [p], 'IT GETS DARK. SOMETHING GOLD IS MOVING IN THE LANE'); else say(p, `THE ROOF REMEMBERS  ${n}/3`);
  }
}

function ring(ws, p) {
  ws.bell ??= { n: 0, t0: 0 }; p.vpull = ws.t; const playing = ws.step === BELL;
  if (!low(ws)) { ws.clunk = ws.t; buzz(p); return say(p, 'CLUNK. PULL WHEN THE KNOT IS LOW AND GOLD'); }
  ws.dong = ws.t; if (!playing) return say(p, ws.won ? 'DONG. SOMEBODY CHEERS' : ws.step < BELL ? 'DONG. NOTHING TO TELL THEM YET' : 'DONG. THEY ARE ALREADY OUT');
  ws.bell.n++; ws.bell.t0 = ws.t; ws.rung[ws.bell.n - 1] = ws.t; const who = ['THE GATE QUARTER', 'THE DYE QUARTER', 'THE WOOL QUARTER', 'THE LOOM QUARTER'][ws.bell.n - 1];
  if (ws.bell.n >= 4) { ws.open = ws.t; advance(ws, HALL, [p], 'EVERYONE IS OUT. THE LOOM HALL DOOR IS OPENING'); } else say(p, `DONG! ${who} COMES WITH LAMPS`);
}

function thread(ws, out) {
  const th = ws.thread ??= { l: 0, s: 0, far: 0 }, L = LEGS[th.l], here = out.filter(p => onLeg(L, p));
  // on to the next leg as soon as whoever follows it gets there (somebody waiting elsewhere in town neither holds it back nor hurries it)
  const N = LEGS[th.l + 1], there = N ? out.filter(p => onLeg(N, p)) : []; if (there.length && (!here.length || !N.town || there.some(p => far(p, ...N.pts[0]) < 500))) { th.l++; th.s = 0; th.far = 0; return; }
  if (!here.length) return; const n = long(L.pts), [x, y] = along(L.pts, th.s), d = min(...here.map(p => far(p, x, y)));
  th.m = 0; if (th.s < n) { const v = d < 90 ? 5 : d < 300 ? 3.3 : d < 430 ? 1.5 : 0; if (v) { th.s = min(n, th.s + v); th.m = 1; } }
  else if (th.l === LEGS.length - 1) { if (d < 330) advance(ws, LOOK, out, 'IT WENT UP AND OVER THE ROOFS. CLIMB THE WATCH-TOWER'); }
  if (L.town && d > 640) { if (++th.far > 160) { th.far = 0; let s = 0; for (let i = 1; i < L.pts.length; i++) { const e = long(L.pts.slice(0, i + 1)); if (e < th.s - 40) s = e; } th.s = s; for (const p of here) if (far(p, x, y) < 2500) say(p, 'LOST IT. A GOLD LOOP IS LEFT AT THE LAST CORNER'); } } else th.far = 0;
}

function watching(ws, p) {
  const w = p.watch; if (!inTown(p.x)) { p.watch = null; return; } p.frozen = 3;
  if (ws.walk) { const [x, y] = along(STRIDE, long(STRIDE) * min(1, (ws.t - ws.walk) / STRIDING)); w.x += (x - w.x) * 0.08; w.y += (y - w.y) * 0.08; if (ws.t - ws.walk > STRIDING + 60) { p.watch = null; } return; }
  const v = p.keys?.shift ? 17 : 11; w.x = max(3500, min(11900, w.x + (p.keys?.x ?? 0) * v)); w.y = max(1900, min(8100, w.y + (p.keys?.y ?? 0) * v));
}
export const spotted = (ws, p) => !!p.watch && ws.step === LOOK && !ws.walk && hypot(p.watch.x - mover.x, p.watch.y - (mover.y - 150)) < 150;

const lost = p => { delete p.vb; put(p, SITE.plaza[0] - 40, SITE.plaza[1] + 130, 'up'); p.frozen = 40; p.vdaze = 220; say(p, 'IT UNPICKED YOU. THE TOWN KNITS YOU BACK. TRY AGAIN'); };
const fixed = ws => { ws.goats ??= herd().goats; ws.hung ??= [0, 0, 0]; ws.roofs ??= [0, 0, 0]; ws.weave ??= [null, null, null]; ws.nibs ??= [0, 0, 0, 0, 0]; ws.rung ??= []; ws.bell ??= { n: 0, t0: 0 }; ws.ball ??= { x: BALL[0], y: BALL[1], vx: 0, vy: 0, a: 0 }; ws.crow ??= { x: CROW[0], y: CROW[1] }; ws.flocks ??= FLOCKS.map(() => -9999); ws.t ??= 0; ws.step ??= 0; return ws; };

export const veldt = {
  name: 'Veldt', mapW: MW, mapH: MH, pad: PAD,
  create: () => fixed({ t: 0, step: 0, won: false }),
  arrive(state, ws, p) { fixed(ws); delete p.vb; delete p.watch; delete p.hop; delete p.vcloth; if (p.vnib) { ws.nibs[p.vnib.i] = 0; delete p.vnib; } if (!ws.won && ws.step === ELDER) say(p, 'VELDT. THE ROOFS HERE REMEMBER. MOST OF THEM'); },
  solid(ws, x, y, p) {
    if (inTown(x)) return blocked(x, y + 24, 10); const R = roomAt(x, y); if (R) return roomSolid(R, x, y + 24);
    const S = roofAt(x, y); if (S) return abs(x - S.x) > S.w / 2 + 22 || abs(y + 24 - S.y) > S.h / 2 + 84;
    if (onPlank(x, y)) return x < PLANK.x - 556 || x > PLANK.x + 756 || abs(y + 24 - PLANK.y) > 240; if (Boss.inArena(x, y)) return Boss.solid(ws, x, y); return x < FAR && x > MW ? true : false;
  },
  /** Round a corner instead of stopping on it: pressed against something, you slip along it to the way through. */
  slide(ws, p, x, y) {
    const dx = x - p.x, dy = y - p.y; if ((dx && dy) || !veldt.solid(ws, x, y, p)) return [x, y]; const clear2 = (a, b, n) => !veldt.solid(ws, a + (dx ? Math.sign(dx) * n : 0), b + (dx ? 0 : Math.sign(dy) * n), p);
    for (const [ks, way] of [[[1, 2, 3, 6, 9, 12, 15, 18, 21], [0, 7, 16, 26]], [[3, 6, 9, 12, 15, 18, 21], [0, 7]]]) for (const k of ks) for (const s of [-1, 1]) { const a = dx ? p.x : p.x + s * k, b = dx ? p.y + s * k : p.y; if (way.every(n => clear2(a, b, n))) return dx ? [p.x, p.y + s * min(3, k)] : [p.x + s * min(3, k), p.y]; }
    return [x, y];
  },
  speed: (ws, p) => (p.vb ? 1.34 : inTown(p.x) ? 1.15 : 1),
  free: (ws, p) => !!p.vb || (p.x > FAR && !p.watch),
  walked(state, ws, p) {
    if (p.vfade > 0) p.vfade--; if (p.vdaze > 0) p.vdaze--; if (p.hop || p.watch) return; const R = roomAt(p.x, p.y);
    if (R) { if (R.door && p.y + 24 > R.y + R.h + 12) outside(p, R.b); return; }
    if (onPlank(p.x, p.y)) { const f = plankFloor(p.x, p.y); if (f >= 0) { if (f < 3) p.vroof = f; p.voff = 0; } else if ((p.voff = (p.voff ?? 0) + 1) > 5) { p.voff = 0; const [x0, x1, y0, y1] = PLANK.roofs[p.vroof ?? 0]; put(p, PLANK.x + (x0 + x1) / 2, PLANK.y + (y0 + y1) / 2, 'down'); buzz(p); say(p, 'YOU FELL IN THE HAY. IT WAS DELIGHTED'); } return; }
    if (Boss.inArena(p.x, p.y)) { if (!p.vb || !ws.boss) { delete p.vb; if (ws.won) put(p, SITE.plaza[0], SITE.plaza[1], 'down'); else lost(p); } return; }
    if (p.x > MW && !inTown(p.x) && !roofAt(p.x, p.y)) return put(p, PAD.x, PAD.y + 120);
    if (!inTown(p.x)) return; if (p.vb) delete p.vb;
    if (ws.step === HALL && ws.open && ws.t - ws.open > 60 && !(p.vdaze > 0) && far(p, SITE.hall[0], SITE.hall[1] + 20) < 200) { p.hop = { kind: 'pulled', t: 0, n: 54, x0: p.x, y0: p.y }; say(p, 'THE THREADS HAVE YOU. IN YOU GO'); }
  },
  tick(state, ws, out) {
    fixed(ws); ws.t++; const town = out.filter(p => inTown(p.x));
    if (ws.step <= GOATS) flow(); if (ws.step === GOATS) for (const g of ws.goats) goat(ws, g, out); else if (ws.step > GOATS) for (const g of ws.goats) { if (!g.in) { g.in = 1; [g.x, g.y] = [PEN.x + (g.c - 1) * 60, PEN.y + (g.c % 2) * 30]; } goat(ws, g, []); }
    if (ws.step === CHASE) thread(ws, out);
    if (ws.walk && ws.t - ws.walk > STRIDING && ws.step === LOOK) advance(ws, BELL, out, 'IT WENT INTO THE LOOM HALL. RING THE BELL HOUSE');
    for (const p of out) {
      if (p.watch) watching(ws, p); if (p.hop?.kind === 'cart') { const h = p.hop, n = long(CART), slow = min(h.s, n - h.s); h.s += h.d * min(9, 2.4 + slow / 26); const [x, y, dx] = along(CART, max(0, min(n, h.s))); p.x = x; p.y = y - 40; p.face = dx * h.d > 0 ? 'right' : 'left'; if (h.s <= 0 || h.s >= n || (p.keys?.e && slow > 200 && !blocked(x, y + 44, 12) && (h.off = (h.off ?? 0) + 1) > 24)) { delete p.hop; const [a, b] = clear(x, y + 40); p.x = a; p.y = b - 24; } }
      if (p.hop?.kind === 'pulled') { const h = p.hop; h.t++; const k = min(1, h.t / h.n), e = k * k; p.x = h.x0 + (SITE.hall[0] - h.x0) * e; p.y = h.y0 + (SITE.hall[1] - 30 - h.y0) * e; if (h.t >= h.n) { p.vfade = 20; Boss.enter(ws, p, out.filter(q => q.vb).length); } }
      if (p.vnib) { const v = p.vnib, d = hypot(p.x - v.x, p.y + 24 - v.y); if (d > 700) { v.x = p.x - 30; v.y = p.y + 26; } else if (d > 58) { const s = min(5.2, 1.4 + (d - 58) * 0.06); v.x += (p.x - v.x) / d * s; v.y += (p.y + 24 - v.y) / d * s; v.m = 1; } else v.m = 0; }
    }
    if (ws.boss) Boss.tick(ws, out, who => { ws.won = true; ws.fly = ws.t; advance(ws, DONE, null); who.forEach((p, k) => { delete p.vb; put(p, SITE.plaza[0] + (k - (who.length - 1) / 2) * 50, SITE.plaza[1] - 40, 'down'); p.frozen = 60; say(p, 'EVERY PATTERN IS FLYING HOME'); }); }, lost);
    // the ball, the scarecrow, the birds
    const b = ws.ball; for (const p of town) { const d = far(p, b.x, b.y); if (d < 30 && p.moving) { b.vx = (b.x - p.x) / (d || 1) * 8; b.vy = (b.y - p.y - 24) / (d || 1) * 8; } }
    if (abs(b.vx) + abs(b.vy) > 0.2) { if (blocked(b.x + b.vx, b.y, 10)) b.vx *= -0.8; else b.x += b.vx; if (blocked(b.x, b.y + b.vy, 10)) b.vy *= -0.8; else b.y += b.vy; b.a += hypot(b.vx, b.vy); b.vx *= 0.975; b.vy *= 0.975; } if (wet(b.x, b.y, 6) && !bridged(b.x, b.y)) Object.assign(b, { x: BALL[0], y: BALL[1], vx: 0, vy: 0 });
    if (town.length) { const c = ws.crow, p = town.reduce((m, q) => (far(q, c.x, c.y) < far(m, c.x, c.y) ? q : m)), d = far(p, c.x, c.y); if (d < 620) { const looking = p.face === 'left' ? c.x < p.x : p.face === 'right' ? c.x > p.x : p.face === 'up' ? c.y < p.y : c.y > p.y; if (!looking && d > 60) { const x = c.x + (p.x - c.x) / d * 2.4, y = c.y + (p.y + 24 - c.y) / d * 2.4; if (!blocked(x, y, 12) && !quarterAt(x, y)) { c.x = x; c.y = y; } } else if (d <= 66 && !(ws.boo > ws.t)) { ws.boo = ws.t + 700; say(p, 'BOO, SAYS THE SCARECROW. VERY SOFTLY'); } } else if (hypot(c.x - CROW[0], c.y - CROW[1]) > 4 && d > 900) { c.x = CROW[0]; c.y = CROW[1]; } }
    FLOCKS.forEach(([x, y], i) => { if (ws.t - ws.flocks[i] > 900 && town.some(p => far(p, x, y) < 150)) ws.flocks[i] = ws.t; });
  },
  target(state, ws, p) { const t = Boss.inArena(p.x, p.y) ? Boss.target(ws, p) : null; if (t) return t; let best = null; for (const a of acts(ws, p)) if (!best || a.d < best.d) best = a; return best && { x: best.x, y: best.y }; },
  use(state, ws, p) {
    if (p.watch) {
      if (ws.walk) return; if (spotted(ws, p)) { ws.walk = ws.t; for (const q of Object.values(state?.players ?? { p })) if (q === p || q.watch) say(q, 'THAT IS NOT A ROOF'); return; }
      const T = byId('tower'); if (hypot(p.watch.x - T.x, p.watch.y - T.y + 200) < 230) { p.watch = null; p.frozen = 0; return say(p, 'DOWN THE LADDER'); } return say(p, ws.step === LOOK ? 'JUST A ROOF. IT IS HOLDING STILL' : 'A FINE ROOF');
    }
    let best = null; for (const a of acts(ws, p)) if (!best || a.d < best.d) best = a; best?.f();
  },
  next(ws, p) {
    if (ws.won) return null; if (Boss.inArena(p.x, p.y)) return Boss.next2(ws, p); if (p.watch) return null;
    const R = roomAt(p.x, p.y), L = legOf(ws); if (R || onPlank(p.x, p.y)) { if (ws.step === CHASE) { const [x, y] = threadAt(ws); if (onLeg(L, p)) return { x, y }; } if (R) return R.door ? { x: R.x + R.door[0], y: R.y + R.h } : { x: R.x + R.down.x, y: R.y + R.down.y }; return { x: PLANK.x + 740, y: PLANK.y - 10 }; }
    const S = roofAt(p.x, p.y); if (S) return ws.roofs[S.k] ? { x: S.x - S.w / 2 + 30, y: S.y + S.h / 2 + 74 } : null;
    const spot = ([x, y]) => ({ x, y });
    if (ws.step === ELDER) return spot(SITE.elder); if (ws.step === GOATS) { const g = ws.goats.filter(q => !q.in).sort((a, b) => far(p, a.x, a.y) - far(p, b.x, b.y))[0]; return !g ? null : far(p, g.x, g.y) < 260 ? { x: PEN.x - 150, y: PEN.y + 15 } : { x: g.x, y: g.y }; }
    if (ws.step === DYES) return spot(SITE.dye); if (ws.step === ROOFS_) { const r = ROOFS.find(q => !ws.roofs[q.k]); return r ? spot(r.ladder) : null; }
    if (ws.step === CHASE) { if (L.town) { const [x, y] = threadAt(ws); return { x, y }; } const b = ws.thread.l < 4 ? chaseA : chaseB; return { x: b.dx, y: b.dy }; }
    if (ws.step === LOOK) return { x: byId('tower').x, y: byId('tower').y + 16 }; if (ws.step === BELL) return { x: ROPE[0], y: ROPE[1] }; return spot(SITE.hall);
  },
  objectives(ws) {
    const s = ws.step ?? 0, list = [['TALK TO THE ELDER BY THE GATE', s > ELDER], [`HERD THE COLOURED GOATS INTO THE PEN  ${(ws.goats ?? []).filter(g => g.in).length}/3`, s > GOATS], [`DYE THREE CLOTHS AT THE VATS  ${(ws.hung ?? []).filter(Boolean).length}/3`, s > DYES], [`WEAVE THREE BARE ROOFS AGAIN  ${(ws.roofs ?? []).filter(Boolean).length}/3`, s > ROOFS_], ['FOLLOW THE GOLD THREAD', s > CHASE], ['FIND THE MOVING ROOF FROM THE WATCH-TOWER', s > LOOK], [`RING THE BELL HOUSE  ${min(4, ws.bell?.n ?? 0)}/4`, s > BELL], ['STOP THE UNPICKER IN THE LOOM HALL', !!ws.won]];
    return ws.won ? list : list.slice(0, s + 1);
  },
  music: (ws, p) => (p?.vb ? 'veldt_boss' : night(ws) ? 'veldt_night' : 'veldt'),
};
