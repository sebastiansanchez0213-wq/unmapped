// Lull at work, and what leads you through it. Light is all this town makes: buds from the kelp ride the light current to
// the glass house, go on as bottles, leave the lamp works as lamps, and are carried along Light Road to the great
// lighthouse, whose beam goes over every roof. Here are the tower and its beam, the current's freight, the big signs, the
// people at work, the stones that light up ahead of you, and Glim, who swims in front, waits, and looks back. Drawing only.

import { stamp, picture, poly, quad, rect, dot, line, bar, tone, hash, rough, get, at } from './dots.js';
import * as F from '../sim/fathom.js';

const L = F.Lay, FEET = L.FEET, flo = Math.floor, snap = v => Math.round(v / 4) * 4, SH = 'rgba(14,14,40,0.36)';
const INK = '#060f2c', WOOD = '#345ca8', IRON = '#5a86cc', PALE = '#aeccf8', LIT = '#dcf0ff', GLOW = '#40b0fa', ROPE = '#8cb4ee', GOLD = '#f0b840', DARK = '#0c1c48';
const pic = (name, w, h, fn) => picture(`fathom:t:${name}`, w, h, () => { const was = rough(0); fn(); rough(was); });

// ---- the big signs
const ICON = Object.fromEntries(Object.entries({
  tower: '....www....|...wgggw...|....ggg....|...wwwww...|....wbw....|....www....|....wbw....|...wwwww...|...wwbww...|..wwwwwww..', bud: '.....w.....|....wbw....|...wbbbw...|...wbbbw...|....wbw....|.....d.....|..d..d.....|..ddddd.d..|.....dddd..|.....d.....',
  bottle: '....www....|.....w.....|....www....|...w...w...|..w.....w..|..wbbbbbw..|..wbwbbbw..|..wbbbbbw..|..wbbbbbw..|...wwwww...', three: '..ww...ww..|..ww...ww..|.wwww.wwww.|.wbbw.wbbw.|.wbbw.wbbw.|.wbbw.wbbw.|.wwww.wwww.|...........|.g.g.g.g.g.|.g.g.g.g.g.',
  lamp: '.....w.....|...wwwww...|..w.....w..|..w.ggg.w..|..w.gwg.w..|..w.gwg.w..|..w.ggg.w..|..w.....w..|..wwwwwww..|...wwwww...', flame: '.....g.....|....gg.....|....ggg.g..|...gggggg..|..ggwgggg..|..gwwwggg..|..gwwwwgg..|...gwwwg...|.wwwwwwwww.|..wwwwwww..',
  book: '...........|.wwww.wwww.|.wddw.wddw.|.wwwwdwwww.|.wddwdwddw.|.wwwwdwwww.|.wddwdwddw.|.wwwwdwwww.|..bbbbbbb..|...........', bed: '...........|.d.........|.d.........|.d.ww......|.dwwwwbbbb.|.dwwwbbbbbd|.dddddddddd|.d........d|.d........d|...........',
  bun: '...........|....www....|..wwgggww..|.wgggggggw.|.wgwggwggw.|.wgggggggw.|.wgggggggw.|..wwwwwww..|...........|...........', yarn: 'w.......w..|.w.....w...|..w.ppw....|..pwwpp....|.ppwpwpp...|.pwppwpp...|.ppwwppp...|..pppwp....|...ppp.wwww|...........',
  drop: '.....b.....|.....b.....|....bbb....|...bbbbb...|..bbbwbbb..|..bbwwwbb..|..bbbwbbb..|...bbbbb...|....bbb....|...........', plate: '...........|.w.......w.|.w.wwwww.w.|www.....www|www.www.www|.w.w...w.w.|.w.w...w.w.|.w..www..w.|.w.......w.|...........',
  key: '...........|...ggg.....|..g...g....|..g...ggggg|..g...g.g.g|...ggg.....|...........|...........|...........|...........', scale: '.....w.....|.wwwwwwwww.|.w...w...w.|w.w..w..w.w|www..w..www|.....w.....|.....w.....|...wwwww...|...........|...........',
  child: '.....b.....|....bbb....|....bbb....|...bbbbb...|...wwwww...|...wdwdw...|...wwwww...|...w.w.w...|...w.w.w...|...........', string: 'g..........|.gg........|...gg......|.....gg....|.......gg..|..w......g.|.www.....g.|w.w.w...g..|.www...g...|...........',
  eye: '...........|...wwwww...|..w.....w..|.w..bbb..w.|w..bbdbb..w|.w..bbb..w.|..w.....w..|...wwwww...|...........|...........', net: '.wwwwwwwww.|.w.w.w.w.w.|..w.w.w.w..|..ww.w.ww..|...w.w.w...|...ww.ww...|....w.w....|....www....|.....w.....|...........',
  vent: '....w.w....|...w...w...|....w.w....|...g.g.g...|...ggggg...|...ddgdd...|..dddgddd..|..ddddddd..|.ddddddddd.|...........', note: '....wwwww..|....w...w..|....w...w..|....w...w..|....w...w..|..www.www..|.wwww.www..|..ww...w...|...........|...........',
  bone: '...........|.ww.....ww.|wwww...wwww|.wwwwwwwww.|..wwwwwww..|.wwwwwwwww.|wwww...wwww|.ww.....ww.|...........|...........', wave: '...........|...ww......|..w..w..w..|.w....ww..w|...........|...bb......|..b..b..b..|.b....bb..b|...........|...........',
}).map(([k, v]) => [k, v.split('|')]));
const INKS = { w: LIT, b: GLOW, g: GOLD, p: '#9a8cf4', d: IRON }, icon = (k, x, y) => ICON[k].forEach((r, j) => { for (let i = 0; i < 11; i++) if (INKS[r[i]]) dot(x + i, y + j, INKS[r[i]]); });
const FRAME = ['#7aa4e8', '#3fb4e0', '#f0b840', '#9a8cf4', '#e89a58'];
/** A board on a post, with one picture in the colour of its quarter; `way` makes it an arrow. */
const board = (k, d, way = 0) => pic(`sign${k}${d}${way}`, 30, 40, () => { const c = FRAME[d]; rect(14, 18, 3, 22, INK); rect(15, 18, 1, 22, IRON); if (way) { const a = way > 0 ? [[2, 2], [22, 2], [28, 9], [22, 17], [2, 17]] : [[28, 2], [8, 2], [2, 9], [8, 17], [28, 17]]; poly(a, c); poly(a.map(([x, y]) => [x + (x < 15 ? 2 : -2), y + (y < 9 ? 2 : y > 9 ? -2 : 0)]), '#0a1840', null, { bare: true }); icon(k, way > 0 ? 6 : 13, 4); } else { quad(6, 1, 19, 17, c); rect(8, 3, 15, 13, '#0a1840'); icon(k, 10, 4); } });
const hoop = f => pic(`hoop${f}`, 26, 44, () => { rect(12, 24, 2, 20, INK); rect(12, 24, 1, 20, IRON); for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283, q = (i + f * 5) % 20 < 6; rect(12 + Math.cos(a) * 10, 12 + Math.sin(a) * 10, 2, 2, q ? '#ffffff' : i % 10 < 5 ? '#8cc8ff' : '#4a8ee0'); } icon('wave', 8, 8); });

// ---- the great lighthouse
const course = (x, y, c) => { const r = flo(y / 7), u = (x + (r % 2) * 6) % 12; return y % 7 === 6 || u === 0 ? tone(c, -0.3) : y % 7 === 0 || u === 1 ? tone(c, 0.12) : hash(flo((x + (r % 2) * 6) / 12), r, 7) < 0.2 ? tone(c, -0.1) : c; };
const tower = on => pic(`tower${on}`, 80, 122, () => {
  const x = 40, b = 121, S = '#4a76cc'; poly([[x - 25, b - 12], [x - 17, b - 82], [x + 17, b - 82], [x + 25, b - 12]], S, course); quad(x - 32, b - 13, 64, 13, '#3c62b4', course); quad(x - 28, b - 17, 56, 4, PALE); quad(x - 23, b - 48, 46, 4, '#6a98e4');
  for (const s of [-1, 1]) { quad(x + s * 24 - 5, b - 30, 10, 14, '#3c62b4', course); poly([[x + s * 24 - 6, b - 30], [x + s * 24, b - 37], [x + s * 24 + 6, b - 30]], PALE); rect(x + s * 24 - 2, b - 26, 4, 6, on ? GLOW : DARK); }
  poly([[x - 9, b - 1], [x - 9, b - 18], [x - 5, b - 24], [x + 5, b - 24], [x + 9, b - 18], [x + 9, b - 1]], '#1a2f72'); poly([[x - 6, b - 1], [x - 6, b - 17], [x - 3, b - 21], [x + 3, b - 21], [x + 6, b - 17], [x + 6, b - 1]], on ? '#3a8ee4' : '#0c1c48', null, { bare: true });
  for (const [d, h] of [[-9, 36], [7, 40], [-3, 60], [8, 68]]) { quad(x + d - 1, b - h, 6, 8, '#1a2f72'); rect(x + d + 1, b - h + 2, 2, 4, on ? LIT : '#22428c'); }
  quad(x - 25, b - 87, 50, 5, PALE); for (let i = 0; i < 13; i++) rect(x - 24 + i * 4, b - 93, 1, 6, IRON); rect(x - 25, b - 94, 50, 1, PALE);
  quad(x - 14, b - 111, 28, 24, on ? '#58b8ff' : '#16306e'); if (on) { rect(x - 11, b - 108, 22, 18, '#b8e4ff'); rect(x - 7, b - 106, 14, 14, '#ffffff'); } else { rect(x - 4, b - 101, 8, 8, '#2a5cae'); rect(x - 2, b - 99, 4, 4, on === 0 ? '#7cc0f8' : '#4a90e0'); } for (const d of [-14, -5, 4, 13]) rect(x + d, b - 111, 1, 24, '#22428c');
  poly([[x - 19, b - 111], [x - 8, b - 119], [x + 8, b - 119], [x + 19, b - 111]], '#7a62dc', (i, j, c) => (i % 5 === 0 ? tone(c, -0.26) : c)); quad(x - 2, b - 121, 4, 4, GOLD);
});
/** How strong its light is now: a tired flicker, then whole. */
export const power = (ws, t) => (ws.show?.k === 'home' && ws.show.t < F.CATCH ? 0.3 + 0.5 * ws.show.t / F.CATCH + (flo(t / 5) % 7 === 0 ? -0.1 : 0) : ws.won ? 1 : 0.2 + 0.05 * ws.step + (hash(flo(t / 7), 3, 5) < 0.18 ? -0.14 : 0));
/** The beam goes round over the roofs, so that from anywhere in town you can see where the lighthouse stands. */
export function beam(ctx, ws, cx, cy, t) {
  const X = L.TOWER.x, Y = L.TOWER.y - 400, d = Math.hypot(cx + 480 - X, cy + 320 - Y), k = power(ws, t); if (d > 3600 || k < 0.1) return; const a0 = t / 190, W = 0.075;
  for (const [w, al] of [[W, 0.05 + k * 0.05], [W * 0.5, 0.04 + k * 0.07]]) { ctx.fillStyle = `rgba(150,208,255,${al * Math.max(0.35, 1 - d / 4200)})`; for (const a of [a0, a0 + Math.PI]) for (let j = 0; j < 80; j++) { const dy = snap(cy) + j * 8 + 4 - Y, s1 = Math.sin(a - w), s2 = Math.sin(a + w), f = s => (Math.abs(s) < 1e-3 || dy / s < 0 ? null : dy / s); let p = f(s1), q = f(s2); if (p === null && q === null) continue; p = p === null ? Math.sign(Math.cos(a)) * 9e3 : p * Math.cos(a - w); q = q === null ? Math.sign(Math.cos(a)) * 9e3 : q * Math.cos(a + w); const x0 = Math.max(0, snap(Math.min(p, q) + X - cx)), x1 = Math.min(960, snap(Math.max(p, q) + X - cx)); if (x1 > x0) ctx.fillRect(x0, snap(cy) + j * 8 - cy, x1 - x0, 8); } }
}

// ---- people at work, one task to a place
const pump = f => pic(`pump${f}`, 44, 42, () => { const up = [0, 3, 6, 3][f]; rect(3, 38, 38, 4, INK); quad(4, 37, 36, 4, WOOD); poly([[8, 37], [28, 37], [26, 26 - up], [10, 26 - up]], '#6a5ad0', (x, y, c) => ((y + up) % 4 === 0 ? tone(c, -0.34) : (y + up) % 4 === 1 ? tone(c, 0.2) : c)); quad(7, 22 - up, 22, 4, WOOD); bar([[18, 22 - up, 1.4], [34, 12 + up, 1.4], [41, 9 + up * 1.6, 1.2]], IRON); quad(39, 7 + flo(up * 1.6), 4, 5, PALE); rect(32, 14 + up, 3, 23 - up, INK); rect(33, 14 + up, 1, 23 - up, IRON); bar([[8, 33, 2], [3, 31, 2], [3, 18, 2]], '#3f68c0', (x, y, c) => (y % 5 === 0 ? tone(c, -0.3) : c)); quad(0, 14, 7, 5, PALE); }); // the bellows of the glass house
const arm = () => pic('arm', 26, 20, () => { rect(0, 6, 22, 4, INK); rect(0, 7, 21, 2, WOOD); line(2, 18, 13, 8, INK, 3); line(2, 18, 13, 8, IRON); quad(16, 3, 9, 9, IRON); rect(19, 6, 3, 3, INK); dot(17, 4, PALE); });
const load = on => pic(`load${on}`, 24, 24, () => { line(12, 0, 3, 11, ROPE); line(12, 0, 21, 11, ROPE); poly([[2, 11], [22, 11], [19, 22], [5, 22]], WOOD, (x, y, c) => ((x + (y >> 1) * 2) % 4 === 0 ? tone(c, -0.34) : c)); for (const x of [5, 11, 16]) { quad(x - 1, 5, 5, 7, '#22428c'); rect(x, 7, 3, 4, on ? LIT : '#3c66bc'); } });
const cart = (f, on) => pic(`cart${f}${on}`, 40, 28, () => { bar([[29, 17, 1], [38, 13, 1]], WOOD); for (const x of [4, 11, 18, 25]) { quad(x, 3 + x % 2, 6, 9, '#22428c'); rect(x + 1, 5 + x % 2, 4, 5, on ? LIT : '#3c66bc'); if (on) rect(x + 2, 6 + x % 2, 2, 3, '#ffffff'); } poly([[2, 12], [31, 12], [28, 21], [5, 21]], '#4a68c8', (x, y, c) => (x % 7 === 0 ? tone(c, -0.3) : c)); quad(1, 10, 32, 3, WOOD); for (const x of [6, 21]) { quad(x, 18, 8, 8, IRON); if (f) { rect(x + 3, 19, 2, 6, INK); rect(x + 1, 21, 6, 2, INK); } else { rect(x + 1, 19, 2, 2, INK); rect(x + 5, 23, 2, 2, INK); rect(x + 5, 19, 2, 2, INK); rect(x + 1, 23, 2, 2, INK); } } });
const lesson = i => pic(`board${i}`, 46, 40, () => { for (const x of [6, 38]) { rect(x, 26, 3, 14, INK); rect(x + 1, 26, 1, 13, IRON); } quad(1, 2, 44, 27, WOOD); rect(4, 5, 38, 21, '#081640'); [['bud'], ['bud', 'bottle'], ['bud', 'bottle', 'lamp'], ['bottle', 'lamp', 'tower']][i].forEach((k, j) => icon(k, 6 + j * 12, 10)); });
const LESSON = { x: 4540, y: 4900 }, AT = [['m6', 5270, 3560, 0], ['m21', 5860, 3420, 1]];
/** Everything of it that is in the view, for the list of standing things. `folk` draws a person. */
export function works(ctx, ws, cx, cy, t, add, folk, glow, bubbles) {
  if (cx > 9400) return; const seen = (x, y, m = 200) => x > cx - m && x < cx + 960 + m && y > cy - m && y < cy + 640 + m + 260, sh = (x, y, w) => { ctx.fillStyle = SH; ctx.fillRect(snap(x - w / 2) - cx, snap(y) - cy, snap(w), 8); };
  for (const s of L.SIGNS) if (seen(s.x, s.y, 60)) add(s.y, () => { sh(s.x, s.y, 24); stamp(ctx, board(s.pic, s.d ?? 2, s.way ?? 0), s.x, s.y + 4, cx, cy); });
  for (const s of L.STOPS) if ((!L.STREAMS[s.i].on || L.STREAMS[s.i].on(ws)) && seen(s.x, s.y, 60)) add(s.y, () => { sh(s.x, s.y, 24); stamp(ctx, hoop(flo(t / 8) % 4), s.x, s.y + 4, cx, cy); });
  const T = L.TOWER, k = power(ws, t); if (seen(T.x, T.y, 420)) add(T.y, () => { sh(T.x, T.y, 260); const on = k > 0.9 ? 1 : 0; glow(ctx, T.x - cx, T.y - 396 - cy, on ? 84 : 34, [140, 206, 255], on ? 0.34 : 0.1 + k * 0.4); stamp(ctx, tower(on), T.x, T.y + 4, cx, cy); if (!on && k > 0.12) glow(ctx, T.x - cx, T.y - 392 - cy, 12, [190, 230, 255], k); });
  { const x = 6170, y = 4470; if (seen(x, y)) add(y, () => { const on = ws.step >= 5 || ws.won, f = on ? flo(t / 14) % 4 : 0; stamp(ctx, pump(f), x, y + 4, cx, cy); if (on) bubbles(ctx, x - 78 - cx, y - 112 - cy, t, 1, 5, 120); folk(ctx, { k: 'm14', n: 1 }, x + 92, y + 6 + [0, 4, 8, 4][f], cx, cy, t, { flip: true }); }); }
  { const h = L.HOUSES.find(q => q.id === 'works'), x = h.x + h.hw - 8, y = h.y, top = y - h.h * 0.72, on = F.glows(ws, 4) ? 1 : 0; if (seen(x, y)) add(y + 3, () => { const u = (t * 0.5 % 760) / 760, v = u < 0.4 ? u / 0.4 : u < 0.5 ? 1 : u < 0.9 ? (0.9 - u) / 0.4 : 0, Y = y - 104 - v * (y - top - 130), X = snap(x + 80); ctx.fillStyle = '#8cb4ee'; ctx.fillRect(X - cx, snap(top) + 8 - cy, 4, snap(Y - top) - 8); stamp(ctx, arm(), x + 46, top + 60, cx, cy); stamp(ctx, load(on), x + 82, Y + 96, cx, cy); folk(ctx, { k: 'm24', n: 2 }, x + 62, y + 22, cx, cy, t, { flip: true }); }); }
  { const { x, y } = LESSON; if (seen(x, y, 300)) { const c = t % 420; add(y - 70, () => { stamp(ctx, lesson(flo(t / 420) % 4), x + 20, y - 70, cx, cy); folk(ctx, { k: 'teacher', n: 4, talk: c < 260 }, x + 150, y - 62, cx, cy, t, { flip: true }); }); [[-54, 20], [36, 44]].forEach(([a, b], i) => add(y + b, () => folk(ctx, { k: `pupil${i}`, n: i + 5, talk: c > 300 && c < 400 }, x + a, y + b, cx, cy, t, { flip: i % 2 > 0 }))); } }
  { const p = L.STREETS[0].p, a = 3830, n = 1900, u = (t * 0.7) % (n * 2), back = u > n, d = a + (back ? n * 2 - u : u), [x, y] = L.along(p, d), [x2, y2] = L.along(p, d + (back ? -84 : 84)), on = F.glows(ws, 4) && back ? 1 : 0; if (seen(x, y, 120)) { add(y + 14, () => { sh(x, y + 14, 120); stamp(ctx, cart(flo(t / 7) % 2, on), x, y + 18, cx, cy, 4, back); }); add(y2 + 14, () => folk(ctx, { k: 'm20', n: 3 }, x2 + (back ? -30 : 30), y2 + 14, cx, cy, t, { walk: true, flip: back })); } } // full of lamps on the way to the tower
  for (const [q, x, y, f] of AT) if (seen(x, y, 80)) add(y, () => { folk(ctx, { k: q, n: f + 7 }, x, y - Math.abs(Math.sin(t / 60 + f)) * 26, cx, cy, t, { flip: !!f }); stamp(ctx, bud(f, flo(t / 46) % 2), x + (f ? -64 : 64), y + 10, cx, cy); });
}

// ---- the freight of the light current: a bud, then a bottle, then a lamp, each in the arms of a carrier: a handle that swims, with a row of paddles on its back
const freight = (k, on) => pic(`freight${k}${on}`, 23, 32, () => at(0, 5, () => {
  const c = on ? GLOW : '#7f98bc', w = on ? '#ffffff' : '#c4cede', HAULER = '#bc8068', CUFF = '#dcc49c', band = (x, y, t) => ((x + y * 2 + 60) % 6 === 0 ? tone(t, -0.22) : t);
  if (k === 0) { poly([[6, 17], [8, 12], [11, 9], [15, 13], [17, 18], [14, 23], [11, 25], [8, 23]], on ? '#7cc8ff' : '#8a9c98'); poly([[9, 18], [11, 12], [14, 18], [11, 23]], w, null, { rag: 0 }); }
  else if (k === 1) { quad(10, 9, 4, 5, '#a8886c'); poly([[6, 17], [9, 13], [15, 13], [17, 17], [17, 24], [15, 26], [8, 26], [6, 24]], on ? '#4a8ce0' : '#647ca8'); rect(8, 18, 8, 6, c); rect(9, 19, 3, 4, w); }
  else { rect(9, 9, 6, 2, '#a8886c'); quad(6, 12, 12, 14, '#7a6058'); rect(8, 14, 8, 10, c); rect(9, 16, 5, 6, w); rect(12, 14, 1, 10, '#7a6058'); }
  bar([[5, 17, 1.7], [3.5, 12, 2], [6, 7, 2.5], [11, 5, 2.8], [16, 6.6, 2.5], [19, 12, 2], [18, 17, 1.7]], HAULER, band);
  for (const [x, y] of [[3, 16], [16, 16]]) quad(x, y, 4, 3, CUFF);
  for (const [x, y, l] of [[4, 4, -2], [9, 2, -1], [14, 2, 1], [18, 5, 2]]) poly([[x - 1, y + 1], [x - 1 + l, y - 4], [x + 2 + l, y - 4], [x + 2, y + 1]], CUFF, null, { rag: 0 }); }));
export function cargo(ctx, ws, cx, cy, t, glow) { const p = L.STREAMS[6].p, n = L.lengths(p).at(-1), on = F.glows(ws, 1); for (let i = 0; i * 330 < n; i++) { const d = (i * 330 + t * 2.4) % n, [x, y] = L.along(p, d); if (x < cx - 40 || x > cx + 1000 || y < cy - 40 || y > cy + 720) continue; const Y = y - FEET + Math.sin(t / 20 + i * 2) * 8, l = on || i % 4 === 1 && hash(flo(t / 9), i, 3) > 0.2; if (l) glow(ctx, x - cx, Y - 24 - cy, 18, [150, 214, 255], on ? 0.34 : 0.16); stamp(ctx, freight(d < n * 0.42 ? 0 : d < n * 0.72 ? 1 : 2, l ? 1 : 0), x, Y, cx, cy); } }

// ---- glow buds along the trail in the kelp: they are all the light there is in there
export const BUDS = [];
{ const n = L.lengths(L.TRAIL).at(-1); for (let d = 90, i = 0; d < n - 60; d += 256, i++) { const [x, y] = L.along(L.TRAIL, d), [a, b] = L.along(L.TRAIL, d + 8), g = Math.atan2(b - y, a - x) + (i % 2 ? 1 : -1) * Math.PI / 2, r = 96 + hash(i, 2, 91) * 26; BUDS.push({ x: snap(x + Math.cos(g) * r), y: snap(y + Math.sin(g) * r * 0.8 + 40), v: i % 3, i }); } }
const bud = (v, f) => pic(`bud${v}${f}`, 26, 30, () => { const s = [[[12, 5], [5, 13], [19, 11]], [[8, 4], [17, 9]], [[13, 3], [6, 9], [20, 8], [15, 15]]][v]; for (const [x, y] of s) { line(13, 29, (x + 13) / 2 + (f ? 1 : 0), (y + 29) / 2, '#0e2d62', 3); line(13, 29, (x + 13) / 2 + (f ? 1 : 0), (y + 29) / 2, '#2a68b8'); line((x + 13) / 2 + (f ? 1 : 0), (y + 29) / 2, x + f, y + 2, '#2a68b8'); } for (const [x, y] of s) { poly([[x - 3 + f, y + 3], [x + f, y - 2], [x + 4 + f, y + 3], [x + f, y + 6]], '#7cc8ff'); rect(x - 1 + f, y, 3, 3, '#e4f6ff'); } for (const x of [8, 10, 16, 18]) line(13, 29, x, 24, '#1c549c'); });
/** The buds in the view, for the list of standing things; and their light, as holes in the dark. */
export function buds(ctx, cx, cy, t, add) { for (const b of BUDS) if (b.x > cx - 60 && b.x < cx + 1020 && b.y > cy - 20 && b.y < cy + 760) add(b.y, () => stamp(ctx, bud(b.v, flo((t + b.i * 20) / 46) % 2), b.x, b.y + 4, cx, cy)); }
export const budLights = (cx, cy, t) => BUDS.filter(b => b.x > cx - 120 && b.x < cx + 1080 && b.y > cy - 60 && b.y < cy + 800).map(b => [b.x - cx, b.y - 74 - cy, 16 + (flo((t + b.i * 31) / 24) % 5 === 0 ? 2 : 0), 0.95, [170, 214, 255]]);

// ---- what leads you: stones in the ground that light up ahead one after another, and Glim
const GAP = 110, ways = new Map();
const stones = p => { let s = ways.get(p); if (s) return s; const n = L.lengths(p).at(-1); s = []; for (let d = 0; d <= n; d += GAP) s.push(L.along(p, d)); ways.set(p, s); return s; };
const nearest = (s, x, y) => { let b = 0, d = 1e9; s.forEach(([a, c], i) => { const e = Math.hypot(a - x, c - y); if (e < d) { d = e; b = i; } }); return [b, d]; };
const stone = f => pic(`stone${f}`, 9, 7, () => { poly([[0, 3], [4, 0], [8, 3], [4, 6]], ['#1c3f8c', '#3f86dc', '#8cd0ff', '#eaf8ff'][f]); if (f) rect(3, 2, 3, 3, ['', '#8cd0ff', '#dff4ff', '#ffffff'][f]); });
export function lights(ctx, ws, cx, cy, t, p, glow) { const way = p && F.leads(ws, p); if (!way) return; const s = stones(way), [i0, d] = nearest(s, p.x, p.y + FEET); for (let i = Math.max(0, i0 - 3); i < s.length && i < i0 + 10; i++) { const [x, y] = s[i]; if (x < cx - 30 || x > cx + 990 || y < cy - 20 || y > cy + 680) continue; const k = i - i0, u = ((t / 7 - k) % 12 + 12) % 12, f = k < 0 || d > 900 ? 0 : u < 1 ? 3 : u < 3 ? 2 : 1; if (f > 1) glow(ctx, x - cx, y - 10 - cy, 9, [120, 200, 255], 0.3); stamp(ctx, stone(f), x, y, cx, cy); } }
const glim = { x: 0, y: 0, face: 1, still: 0 };
/** Where Glim is for this viewer, or null: ahead of you on the way, never quite out of sight, looking back while you dawdle. */
export function guide(ws, p, t) {
  if (!p || p.x > 16000 || ws.won || ws.show) return null; const way = F.leads(ws, p), s = ws.glim; if (!way || ws.step === 3 && s?.x && Math.hypot(s.x - p.x, s.y - p.y) < 900) return null; const q = stones(way), [i, d] = nearest(q, p.x, p.y + FEET), end = q.at(-1); if (p.moving) glim.last = t; if (F.Foes.danger(ws, p) || d > 700 && t - (glim.last ?? 0) < 90) return null; // (she keeps out of a fight, and lets you wander)
  let [x, y] = d > 260 ? q[i] : q[Math.min(q.length - 1, i + 2)]; const a = Math.hypot(x - p.x, y - p.y - FEET) || 1; if (a > 230) { x = p.x + (x - p.x) / a * 230; y = p.y + FEET + (y - p.y - FEET) / a * 230; } if (Math.hypot(end[0] - p.x, end[1] - p.y) > 2 * GAP && a < 130) { x += (x - p.x) / a * 60; y += (y - p.y - FEET) / a * 60; }
  if (Math.hypot(glim.x - p.x, glim.y - p.y) > 1100) { glim.x = x; glim.y = y; } const dx = x - glim.x, dy = y - glim.y, n = Math.hypot(dx, dy), v = Math.min(n, Math.min(13, n * 0.07)); if (n > 8) { glim.x += dx / n * v; glim.y += dy / n * v; } glim.still = v > 1.4 ? 0 : glim.still + 1; if (v > 1.4) glim.face = Math.sign(dx) || glim.face; else if (glim.still > 20) glim.face = Math.sign(p.x - glim.x) || 1;
  return { x: glim.x, y: glim.y, flip: glim.face < 0, walk: v > 1.4, talk: glim.still > 60 && t % 160 < 80 };
}

// ---- words: the name of a place when you come to it, and what is on the sign beside you
const here = { name: '', t: -999 };
export function words(g, ws, p, cx, cy, t) {
  if (p.x > 16000 || ws.show) return; const X = p.x, Y = p.y + FEET, q = L.PLACES.find(([, x, y, r]) => Math.hypot(x - X, y - Y) < r); if (q && q[0] !== here.name) { here.name = q[0]; here.t = t; } if (!q) here.name = null; const u = t - here.t, naming = here.name && u >= 0 && u < 150; if (naming) { const w = here.name.length * 18; g.shadowed(here.name, 480 - w / 2, 92 - Math.max(0, 8 - u) * 3, 3, '#dcf0ff'); }
  let best = null, bd = 190; for (const l of [L.SIGNS, L.STOPS]) for (const s of l) { if (s.i != null && L.STREAMS[s.i].on && !L.STREAMS[s.i].on(ws)) continue; const d = Math.hypot(s.x - X, (s.y - Y) * 1.1); if (d < bd) { bd = d; best = s; } } if (best && !naming) { const w = best.name.length * 12; g.shadowed(best.name, Math.max(8, Math.min(952 - w, snap(best.x - w / 2) - cx)), snap(best.y - 196) - cy, 2, best.i != null ? '#a8dcff' : '#ffe9b8'); }
}
export const FIRST = [() => tower(0), () => tower(1), arm, ...[0, 1, 2].flatMap(i => [() => bud(i, 0), () => bud(i, 1), () => freight(i, 0), () => freight(i, 1)]), ...[0, 1, 2, 3].flatMap(i => [() => pump(i), () => lesson(i), () => hoop(i), () => stone(i)]), ...[0, 1].flatMap(i => [() => load(i), () => cart(i, 0), () => cart(i, 1)]), ...L.SIGNS.map(s => () => board(s.pic, s.d ?? 2, s.way ?? 0))];
void get;
