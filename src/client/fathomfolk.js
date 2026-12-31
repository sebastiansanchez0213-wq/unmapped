// The Murrin, the people of Lull, painted at 3 px a dot. There is one people here and one body: a tall mantle with a fin
// rippling down each side, a bowed pale head under its rim, four short arms and two long ones that end in a paddle. They
// are told apart as people are: by size and age, by the pattern a family has in its skin, by their colour, and by what
// they wear and carry. They speak with light that runs over the skin. Drawing only.

import { tone, mix, hash, dot, get, rect, line, poly, quad, lump, bar, part, at, picture, rough } from './dots.js';

const INK = '#0c1230', LIT = '#e2f2ff', GLOW = '#58c0ff', PALE = '#c8dcff', ROPE = '#8fb2ea', GOLD = '#f0b840', BONE = '#b9c4ee', IRON = '#6f93d0', WOOD = '#4a62a8', flo = Math.floor;
const spr = (name, w, h, fn) => picture(`fathom:folk:${name}`, w, h, () => { const was = rough(0); fn(); rough(was); });

// ---- the body
export const W = 56, H = 62; const MID = 28, BASE = 60;
/** size: [half width of the mantle, its height, half width of the head, its height, length of the arms, how far the tip leans] */
const SIZE = { adult: [7.4, 25, 6.4, 9, 9, -2], tall: [6.6, 31, 5.8, 9, 10, -2.5], big: [10, 25, 8, 10, 9, -1], slim: [5.8, 25, 5.6, 8, 9, -3], young: [5.6, 17, 5.6, 8, 7, -1.5], hatch: [4, 8, 4.6, 6, 5, 0], elder: [7.4, 20, 6.2, 9, 9, 8] };
const PROFILE = [[0, 0.1], [0.1, 0.42], [0.28, 0.76], [0.55, 1], [0.82, 1.02], [1, 0.88]];
const prof = v => { for (let i = 1; i < PROFILE.length; i++) if (v <= PROFILE[i][0]) { const [a, b] = PROFILE[i - 1], [c, d] = PROFILE[i]; return b + (d - b) * (v - a) / (c - a); } return 0.88; };
/** The patterns families have: u across (-1 to 1), v down (0 to 1), x and y in dots. */
const MARK = {
  bars: (x, y) => y % 5 < 2, rings: (x, y, u, v) => { const d = Math.min(Math.hypot(u * 7, (v - 0.36) * 24), Math.hypot(u * 7, (v - 0.8) * 24)); return d > 2 && d < 3.7 || d < 0.8; }, freckles: (x, y) => hash(x >> 1, y >> 1, 161) < 0.17, waves: (x, y) => flo(y + Math.sin(x * 0.75) * 1.6 + 40) % 6 < 2,
  chevrons: (x, y, u) => flo(y - Math.abs(u) * 5 + 40) % 6 < 2, patches: (x, y) => hash(x >> 2, y >> 2, 162) < 0.36, stripes: (x, y, u) => flo((u + 2) * 5) % 3 === 0, plain: () => false,
};
let bare = []; // the dots of the mantle that no clothes cover: where the skin can speak

function body(o, f, held = true) {
  const [w, m, hw, hh, a, L] = SIZE[o.size], hb = BASE - a, ht = hb - hh, y1 = ht + 3, y0 = y1 - m, c = o.skin, head = tone(mix(c, '#cfe0ff', 0.45), 0.05), ph = f * Math.PI / 2, X = v => MID + L * (1 - v) ** 1.4, V = y => (y - y0) / m, hx = MID + 1, hy = ht + hh / 2 + 0.6, small = o.size === 'hatch';
  const g = { o, f, w, m, hw, hh, a, y0, y1, X, V, hx, hy, hb, tip: [X(0.03), y0], half: v => w * prof(v), c, head };
  g.rh = o.hold && held ? [MID + w + 5.5, hy - 1 + (f % 2)] : [MID + w + 3 + Math.sin(ph) * 0.8, BASE - 3]; g.lh = o.size === 'elder' ? [MID - w - 6, BASE - 1] : [MID - w - 2.5 - Math.sin(ph) * 0.8, BASE - 4 - (o.left ? 9 : 0)]; // (whoever holds something lifts that arm)
  const long = (s, h, far) => { const q = far ? tone(c, -0.2) : tone(c, 0.05); bar([[hx + s * (hw - 2), hy + 1, small ? 1 : 1.5], [hx + s * (w + 1.5), (hy + h[1]) / 2 + 2.5, small ? 0.8 : 1.2], [h[0], h[1], small ? 0.7 : 1]], q); if (!small) poly([[h[0] - 2, h[1] - 1], [h[0], h[1] - 3], [h[0] + 2, h[1] - 1], [h[0] + 2, h[1] + 2], [h[0], h[1] + 3.4], [h[0] - 2, h[1] + 2]], tone(q, 0.16)); };
  long(-1, g.lh, true); if (o.back) o.back.forEach(k => WEAR[k](g));
  // the fins: a frill down each side that ripples
  for (const s of [-1, 1]) part((x, y) => { const v = V(y); if (v < 0.13 || v > 0.93) return false; const e = (x - X(v)) * s - w * prof(v), wd = (w / 7) * (1.9 + 1.5 * Math.sin(v * 12 - ph + (s > 0 ? 1.4 : 0))) * Math.min(1, (v - 0.1) * 6, (0.96 - v) * 9); return e > -1.5 && e < wd + 0.6; }, [MID - w - 12, y0, MID + w + 12, y1], mix(c, '#a8ccff', 0.34), (x, y, q) => (y % 3 === 0 ? tone(q, -0.22) : q), { light: 0.18, shade: 0.16 });
  // the four short arms
  for (let i = 0; i < 4; i++) { const d = (i - 1.5) * (hw * 0.52), k = Math.sin(ph + i * 1.7) * 1.1; bar([[hx + d * 0.8, hb - 2, small ? 1.1 : 1.6], [hx + d * 1.15 + k * 0.5, hb + a * 0.45, small ? 0.9 : 1.3], [hx + d * 1.3 + k, BASE - 1 - (i % 2) * 1.4, 0.6]], i % 2 ? tone(head, -0.12) : head, (x, y, q) => (y % 3 === 0 ? tone(q, -0.16) : q), { light: 0.16 }); }
  // the head, bowed a little, and the eyes low on either side
  lump(hx, ht + hh / 2 + 0.4, hw, hh / 2 + 0.6, head, null, { ph: 1.2, k: 0.03, light: 0.14, shade: 0.24 });
  // the mantle
  const mk = MARK[o.mark], mc = o.tint; bare = []; part((x, y) => { const v = V(y); return v >= 0 && v <= 1 && Math.abs(x - X(v)) <= w * prof(v); }, [MID - w - Math.abs(L) - 2, y0, MID + w + Math.abs(L) + 2, y1], c, (x, y, q) => { const v = V(y), u = (x + 0.5 - X(v)) / (w * prof(v) || 1); return y > y1 - 2.5 ? tone(q, -0.2) : v > 0.06 && mk(x, y, u, v) ? mc : q; }, { light: 0.22, shade: 0.26 });
  for (let y = Math.ceil(y0); y < y1 - 1; y++) for (let x = 0; x < W; x++) { const v = V(y + 0.5), u = (x + 0.5 - X(v)) / (w * prof(v)); if (Math.abs(u) < 0.98) bare.push([x, y, u, v, get(x, y)]); }
  // eyes: small and dark, a W in each, under a heavy lid
  const ey = Math.round(hy); for (const s of [-1, 1]) { const ex = Math.round(hx + s * (hw - (small ? 1.6 : 2.6)) - (small ? 1.5 : 2.5)); if (small) { rect(ex, ey, 3, 2, INK); dot(ex + 1, ey, '#7fa6d8'); } else { rect(ex, ey - 1, 5, 4, INK); rect(ex, ey - 1, 5, 1, tone(c, -0.3)); for (const [i, j] of [[1, 0], [2, 0], [3, 0], [1, 1], [3, 1], [0, 2], [2, 2], [4, 2]]) dot(ex + i, ey + j, '#86aee0'); } }
  if (!small) { rect(Math.round(hx) - 1, Math.round(hb) - 2, 2, 1, tone(head, -0.4)); dot(Math.round(hx - hw * 0.3), Math.round(hb) - 3, tone(head, -0.2)); dot(Math.round(hx + hw * 0.3), Math.round(hb) - 3, tone(head, -0.2)); }
  if (o.wear) o.wear.forEach(k => WEAR[k](g)); if (o.hat) HAT[o.hat](g, Math.round(g.tip[0]), Math.round(y0));
  long(1, g.rh, false); if (o.hold && held) HOLD[o.hold](g, Math.round(g.rh[0]), Math.round(g.rh[1])); if (o.left) HOLD[o.left](g, Math.round(g.lh[0]), Math.round(g.lh[1]));
  bare = bare.filter(([x, y, , , q]) => get(x, y) === q);
}
/** Colours the dots of the mantle for which test(u, v, x, y) holds: whatever is worn close to the skin. */
const dress = (g, test, col, edge = null) => { for (let y = Math.ceil(g.y0); y <= g.y1; y++) for (let x = 0; x < W; x++) { const v = g.V(y + 0.5); if (v < 0 || v > 1) continue; const u = (x + 0.5 - g.X(v)) / g.half(v); if (Math.abs(u) > 1 || !test(u, v, x, y)) continue; const e = edge && (!test(u, v - 1.4 / g.m, x, y - 1) || !test(u, v + 1.4 / g.m, x, y + 1)); dot(x, y, e ? edge : u > 0.6 ? tone(col, -0.24) : u < -0.66 ? tone(col, 0.18) : x % 5 === 0 ? tone(col, -0.1) : col); } };
const sideAt = (g, v, s) => [Math.round(g.X(v) + s * g.half(v)), Math.round(g.y0 + v * g.m)];

// ---- what they wear
const WEAR = {
  collar: g => { for (let i = -3; i <= 3; i++) { const x = Math.round(g.X(1) + i * g.w * 0.31), y = Math.round(g.y1) - 2 + (Math.abs(i) > 2 ? -1 : 0); poly([[x - 1.5, y + 3], [x - 1.5, y], [x + 1.5, y], [x + 1.5, y + 3], [x, y + 4]], i % 2 ? '#e4ecff' : '#9cc0ff', null, { light: 0.2 }); } },
  belt: g => { dress(g, (u, v) => v > 0.68 && v < 0.79, '#26356e', '#121b44'); const [x, y] = sideAt(g, 0.73, 0); rect(x - 2, y - 1, 4, 4, GOLD); rect(x - 1, y, 2, 2, '#26356e'); },
  tools: g => { WEAR.belt(g); const [x, y] = sideAt(g, 0.8, -0.6), [x2, y2] = sideAt(g, 0.8, 0.55); rect(x, y, 2, 6, IRON); rect(x - 1, y + 5, 4, 2, PALE); rect(x2, y2, 2, 5, WOOD); rect(x2 - 1, y2 + 4, 4, 3, IRON); rect(x2 + 3, y2, 1, 6, PALE); },
  apron: g => { dress(g, (u, v) => v > 0.46 && Math.abs(u) < 0.66, '#c4d6fa', '#7c98d8'); dress(g, (u, v) => v > 0.44 && v < 0.5, '#7c98d8'); const [x, y] = sideAt(g, 0.8, 0); rect(x - 2, y, 5, 3, '#8fabe4'); rect(x - 2, y, 5, 1, '#5b76bc'); },
  smock: g => dress(g, (u, v) => v > 0.36, g.o.cloth ?? '#3a68b8', '#1c2f66'),
  sash: g => dress(g, (u, v) => Math.abs(u - (v - 0.6) * 3.4) < 0.4, g.o.cloth ?? '#e4ecff'),
  shawl: g => { dress(g, (u, v, x) => v > 0.24 && v < 0.6 + ((x + 40) % 4 < 2 ? 0.05 : 0), g.o.cloth ?? '#7a58c0', '#38246c'); },
  scarf: g => { const c = g.o.cloth ?? '#e08a4a'; dress(g, (u, v) => v > 0.82, c, tone(c, -0.3)); const [x, y] = sideAt(g, 0.9, -1); poly([[x + 1, y - 2], [x - 5, y - 3 + (g.f % 2)], [x - 11, y + (g.f > 1 ? 1 : -1)], [x - 11, y + 4], [x - 4, y + 2], [x + 1, y + 2]], c, (a, b, q) => ((a + 60) % 4 === 0 ? tone(q, -0.25) : q)); },
  satchel: g => { dress(g, (u, v) => v > 0.3 && Math.abs(u - (0.62 - v) * -2.6) < 0.16, '#26356e'); const [x, y] = sideAt(g, 0.82, 0.75); quad(x - 4, y - 2, 9, 7, '#4a62b0', null, { light: 0.24 }); rect(x - 3, y, 7, 1, '#26356e'); rect(x, y, 2, 2, GOLD); },
  net: g => { for (const [x, y] of bare) if (g.V(y) > 0.3 && g.V(y) < 0.94 && ((x + y) % 4 === 0 || (x - y + 80) % 4 === 0)) dot(x, y, '#b4d0fa'); for (const u of [-0.7, 0, 0.7]) { const [x, y] = sideAt(g, 0.93, u); rect(x - 1, y - 1, 3, 3, '#e4ecff'); dot(x + 1, y + 1, '#8fabe4'); } },
  coat: g => { dress(g, (u, v) => v > 0.2, '#1f3570', '#101c44'); dress(g, (u, v) => v > 0.3 && Math.abs(u) < 0.13, '#101c44'); for (const v of [0.4, 0.58, 0.76]) { const [x, y] = sideAt(g, v, 0.32); rect(x, y, 2, 2, GOLD); dot(x + 1, y + 1, '#a8742a'); } },
  robe: g => { dress(g, (u, v) => v > 0.12, g.o.cloth ?? '#22307a', '#141d50'); dress(g, (u, v) => v > 0.88 && v < 0.95, GOLD); dress(g, (u, v) => v > 0.12 && Math.abs(u) < 0.1, tone(g.o.cloth ?? '#22307a', 0.2)); },
  beard: g => { for (let i = -3; i <= 3; i++) { const x = g.hx + i * 1.9, n = 11 - Math.abs(i) * 1.6; bar([[x, g.hb - 3, 1.1], [x + Math.sin(g.f * 1.57 + i) * 0.9, g.hb + n * 0.5, 1], [x + Math.sin(g.f * 1.57 + i + 1) * 1.6, g.hb + n, 0.5]], i % 2 ? '#2f7aa0' : '#4a9cc0'); } },
  glasses: g => { const y = Math.round(g.hy); for (const s of [-1, 1]) { const x = Math.round(g.hx + s * (g.hw - 2.6) - 2.5); rect(x - 1, y - 2, 7, 1, PALE); rect(x - 1, y + 3, 7, 1, PALE); rect(x - 1, y - 2, 1, 6, PALE); rect(x + 5, y - 2, 1, 6, PALE); } rect(Math.round(g.hx) - 1, y, 2, 1, PALE); },
  goggles: g => { const y = Math.round(g.y1) - 5; dress(g, (u, v) => v > 0.83 && v < 0.9, '#26356e'); for (const s of [-1, 1]) { const x = Math.round(g.X(0.9) + s * 3.6); quad(x - 3, y - 2, 6, 5, IRON); rect(x - 1, y, 3, 2, GLOW); dot(x - 1, y, LIT); } },
  beads: g => { for (let i = -4; i <= 4; i++) { const x = Math.round(g.X(0.5) + i * g.w * 0.21), y = Math.round(g.y0 + g.m * 0.42 + (16 - i * i) * 0.36); rect(x, y, 2, 2, i % 2 ? GLOW : '#e4ecff'); dot(x + 1, y + 1, '#4a78c8'); } },
  plaster: g => { const [x, y] = sideAt(g, 0.42, -0.2); line(x - 2, y - 2, x + 3, y + 3, '#e4ecff', 2); line(x + 3, y - 2, x - 2, y + 3, '#c4d6fa', 2); },
  pack: g => { const [x, y] = sideAt(g, 0.5, -1); quad(x - 8, y - 8, 10, 17, '#3c56a4', (a, b, q) => ((b + 1) % 5 === 0 ? tone(q, -0.3) : q)); bar([[x - 9, y - 10, 1.8], [x + 1, y - 10, 1.8]], '#9cc0ff'); rect(x - 6, y - 1, 4, 3, GOLD); },
};
const HAT = {
  crown: (g, x, y) => { poly([[x - 5, y + 4], [x - 6, y - 3], [x - 3, y], [x, y - 5], [x + 3, y], [x + 6, y - 3], [x + 5, y + 4]], GOLD); rect(x - 4, y + 2, 9, 1, '#b07c28'); dot(x, y - 1, GLOW); },
  helmet: (g, x, y) => { poly([[x - 6, y + 4], [x - 6, y], [x - 3, y - 4], [x + 3, y - 4], [x + 6, y], [x + 6, y + 4]], '#7f9cd8'); quad(x - 8, y + 3, 17, 2, '#5a78bc'); quad(x + 1, y - 3, 5, 5, '#26356e'); rect(x + 2, y - 2, 3, 3, '#fff0b0'); },
  nightcap: (g, x, y) => { const s = g.f % 2; poly([[x - 6, y + 6], [x - 5, y - 1], [x - 1, y - 5], [x + 6, y - 5 + s], [x + 11, y + 1 + s], [x + 8, y + 1 + s], [x + 4, y - 1], [x + 6, y + 6]], '#8a78e0', (a, b, q) => (flo((a + b) / 3) % 2 ? '#d8e4ff' : q)); quad(x - 7, y + 5, 14, 3, '#e4ecff'); lump(x + 10, y + 3 + s, 2.2, 2.2, '#e4ecff', null, { ph: 1 }); },
  cap: (g, x, y) => { poly([[x - 6, y + 6], [x - 6, y + 1], [x - 3, y - 3], [x + 3, y - 3], [x + 6, y + 1], [x + 6, y + 6]], g.o.cap ?? '#5a50c0', (a, b, q) => (a % 3 === 0 ? tone(q, -0.24) : q)); quad(x - 7, y + 4, 14, 3, tone(g.o.cap ?? '#5a50c0', 0.24)); lump(x, y - 4, 2, 2, '#e4ecff', null, { ph: 2 }); },
  shell: (g, x, y) => { poly([[x - 7, y + 5], [x - 4, y - 2], [x + 1, y - 7], [x + 4, y - 6], [x + 7, y + 5]], '#a8bef4', (a, b, q) => (flo((b * 1.2 + a * 0.5 + 60) / 2) % 2 ? tone(q, -0.24) : q)); },
  brim: (g, x, y) => { quad(x - 10, y + 3, 20, 3, g.o.cap ?? '#38529c'); poly([[x - 5, y + 3], [x - 4, y - 3], [x + 4, y - 3], [x + 5, y + 3]], g.o.cap ?? '#38529c'); rect(x - 4, y + 1, 9, 2, '#e4ecff'); },
  bow: (g, x, y) => { poly([[x, y + 3], [x - 6, y - 1], [x - 6, y + 6]], '#e4ecff'); poly([[x, y + 3], [x + 6, y - 1], [x + 6, y + 6]], '#e4ecff'); rect(x - 1, y + 2, 3, 3, GLOW); },
  peak: (g, x, y) => { poly([[x - 6, y + 4], [x - 5, y - 2], [x + 5, y - 2], [x + 6, y + 4]], '#2a448e'); quad(x - 1, y + 3, 11, 2, '#1c2f66'); rect(x - 1, y, 3, 3, GOLD); },
  weed: (g, x, y) => { for (const [a, b, c] of [[-5, -3, '#3f8fc4'], [-2, -6, '#58b0dc'], [2, -5, '#3f8fc4'], [5, -2, '#58b0dc']]) bar([[x + a * 0.5, y + 4, 1.1], [x + a, y + b + (g.f % 2 && a > 0 ? 1 : 0), 0.7]], c); },
};
const HOLD = {
  staff: (g, x, y) => { rect(x, y - 24, 2, 38, '#1c2f66'); rect(x, y - 24, 1, 38, IRON); quad(x - 3, y - 32, 8, 9, '#26356e'); rect(x - 1, y - 30, 4, 5, GLOW); rect(x, y - 29, 2, 3, LIT); rect(x - 3, y - 33, 8, 1, PALE); },
  slate: (g, x, y) => { quad(x - 4, y - 7, 12, 11, WOOD); rect(x - 2, y - 5, 8, 7, '#0a1640'); rect(x - 1, y - 4, 5, 1, PALE); rect(x - 1, y - 2, 3, 1, PALE); rect(x - 1, y, 6, 1, PALE); },
  book: (g, x, y) => { quad(x - 4, y - 5, 10, 8, '#6a50b8'); rect(x - 3, y - 4, 4, 6, '#e4ecff'); rect(x + 1, y - 4, 4, 6, '#c4d6fa'); rect(x + 1, y - 4, 1, 6, '#7c98d8'); },
  basket: (g, x, y) => { bar([[x - 4, y + 3, 0.7], [x, y - 1, 0.7], [x + 5, y + 3, 0.7]], ROPE); for (const [a, c] of [[-3, '#9cc0ff'], [1, '#8a78e0'], [4, '#e4ecff']]) lump(x + a, y + 3, 2, 2, c, null, { ph: a }); quad(x - 5, y + 4, 12, 7, WOOD, (a, b, q) => ((a + (b >> 1) * 2) % 4 === 0 ? tone(q, -0.32) : q)); },
  hoop: (g, x, y) => { line(x, y + 8, x + 5, y - 12, WOOD, 2); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; dot(x + 7 + Math.cos(a) * 5, y - 16 + Math.sin(a) * 5, i % 2 ? PALE : IRON); } for (let b = -3; b < 6; b++) for (let a = -3; a < 4; a++) if ((a + b + 20) % 2 === 0 && Math.abs(a) < 5 - Math.max(0, b)) dot(x + 7 + a, y - 15 + b, '#8fb2ea'); },
  keys: (g, x, y) => { for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; dot(x + Math.cos(a) * 3, y + 4 + Math.sin(a) * 3, GOLD); } for (const d of [-2, 1, 4]) { rect(x + d, y + 6, 1, 6, d === 1 ? GOLD : PALE); rect(x + d, y + 10, 2, 1, d === 1 ? GOLD : PALE); } },
  needles: (g, x, y) => { line(x - 5, y - 9, x + 5, y + 1, '#e4ecff'); line(x + 7, y - 9, x - 3, y + 1, '#e4ecff'); quad(x - 5, y + 1, 12, 12, '#8a78e0', (a, b, q) => (flo(b / 2) % 3 === 0 ? '#e4ecff' : (a + b) % 2 ? tone(q, -0.18) : q)); },
  spanner: (g, x, y) => { line(x - 1, y + 5, x + 3, y - 8, IRON, 2); poly([[x + 1, y - 8], [x + 1, y - 13], [x + 3, y - 10], [x + 6, y - 11], [x + 6, y - 7]], PALE); },
  broom: (g, x, y) => { line(x + 1, y - 12, x + 1, y + 6, WOOD, 2); poly([[x - 3, y + 6], [x + 5, y + 6], [x + 7, y + 14], [x - 5, y + 14]], '#8fb2ea', (a, b, q) => (a % 2 ? tone(q, -0.28) : q)); },
  lens: (g, x, y) => { line(x, y + 3, x, y - 3, WOOD, 2); lump(x + 0.5, y - 7, 4.4, 4.4, GOLD, (a, b, q) => (Math.hypot(a - x, b - y + 7) < 3 ? '#a8dcff' : q), { ph: 0, k: 0 }); dot(x - 1, y - 9, '#ffffff'); },
  bottle: (g, x, y) => { quad(x - 2, y - 5, 6, 9, '#3f8fd8'); rect(x - 1, y - 1, 4, 3, LIT); rect(x - 1, y - 7, 4, 2, BONE); },
  spear: (g, x, y) => { rect(x, y - 26, 2, 40, '#1c2f66'); rect(x, y - 26, 1, 40, IRON); poly([[x - 3, y - 25], [x + 1, y - 33], [x + 5, y - 25]], '#e4ecff'); rect(x - 1, y - 24, 4, 1, GOLD); },
  cup: (g, x, y) => { quad(x - 3, y - 4, 7, 6, '#c4d6fa'); rect(x - 2, y - 4, 5, 1, '#3f8fd8'); },
  drum: (g, x, y) => { quad(x - 5, y, 11, 8, '#6a50b8', (a, b, q) => ((a + b) % 5 === 0 ? GOLD : q)); rect(x - 5, y - 1, 11, 2, '#e4ecff'); },
  child: (g, x, y) => at(x - MID + 2, y - BASE + 12, () => { const was = bare; body(CHILD, g.f, false); bare = was; }),
  child2: (g, x, y) => at(x - MID - 2, y - BASE + 12, () => { const was = bare; body(CHILD2, g.f, false); bare = was; }),
};
const CHILD = { size: 'hatch', skin: '#8ea8f0', mark: 'freckles', tint: '#dce8ff' }, CHILD2 = { size: 'hatch', skin: '#a48ae8', mark: 'plain', tint: '#dce8ff' };

// ---- who they are: size, skin, the family's pattern and its colour, what they wear, what they hold
const who = (size, skin, mark, tint, wear = [], hat, hold, more) => ({ size, skin, mark, tint, wear, hat, hold, ...more });
const CROWD = [
  who('adult', '#4a62c4', 'bars', '#8fb2f4', ['collar'], null, 'basket'), who('tall', '#6a58c4', 'rings', '#b8a6f4', ['apron'], null, 'broom'), who('big', '#3f74c0', 'freckles', '#a8d0fa', ['tools'], 'helmet', 'spanner'), who('slim', '#8c78dc', 'waves', '#dcd0ff', ['satchel'], 'bow', 'book'),
  who('elder', '#7f98d8', 'bars', '#c8dcff', ['shawl'], null, null), who('young', '#5a86e0', 'freckles', '#cfe4ff', ['satchel'], 'cap', null), who('adult', '#9ab0ec', 'chevrons', '#5470c0', ['net'], null, 'hoop'), who('big', '#5648ac', 'waves', '#9a86ec', ['apron'], 'brim', 'cup', { cap: '#d8e4ff' }),
  who('adult', '#3c58a8', 'rings', '#7cb0f0', ['shawl'], null, 'child', { cloth: '#8fabe4' }), who('slim', '#4c8ccc', 'bars', '#c4e6ff', ['sash'], 'peak', 'staff'), who('tall', '#a89ae8', 'freckles', '#6452b8', ['beads'], null, 'lens'), who('young', '#7a62cc', 'waves', '#c8b8fa', ['scarf'], null, 'slate', { cloth: '#58c0ff' }),
  who('elder', '#5a5cb8', 'rings', '#a4a8f0', ['glasses'], 'brim', null, { cap: '#26356e' }), who('adult', '#6c94e4', 'patches', '#3f5cae', ['smock'], 'cap', 'bottle', { cloth: '#d0defc', cap: '#3f74c0' }), who('big', '#7a86d8', 'chevrons', '#c0ccff', ['belt'], null, 'drum'), who('slim', '#3a4c9c', 'freckles', '#9cc4ff', ['collar', 'beads'], 'shell', null),
  who('tall', '#4470b8', 'stripes', '#8cb8ec', ['tools'], null, 'staff', { back: ['pack'] }), who('adult', '#b4c4f4', 'waves', '#7088d0', ['apron', 'glasses'], null, 'slate'), who('young', '#9a84e4', 'bars', '#e0d4ff', [], 'weed', 'cup'), who('adult', '#5450b0', 'plain', '#8c88e0', ['sash'], null, 'child2', { left: 'basket', cloth: '#9cc0ff' }),
  who('big', '#8898e4', 'rings', '#d4dcff', ['scarf'], 'cap', null, { cloth: '#6a50b8', cap: '#6a50b8' }), who('slim', '#6078cc', 'chevrons', '#a8bcf8', ['net', 'goggles'], null, 'hoop'), who('tall', '#8468cc', 'bars', '#ccb8fa', ['robe'], null, 'keys', { cloth: '#2a4a96' }), who('elder', '#a4b8ec', 'freckles', '#6880c8', ['scarf'], 'cap', null, { cloth: '#8fabe4', cap: '#8fabe4' }),
  who('adult', '#386cb0', 'chevrons', '#7cc0f4', ['tools', 'goggles'], null, 'spanner'), who('young', '#4a50b4', 'rings', '#a0a8f8', ['plaster'], 'shell', 'drum'), who('tall', '#7490dc', 'waves', '#c4d8ff', ['collar'], 'brim', 'book'), who('big', '#5a68bc', 'patches', '#8ca0ec', ['smock', 'belt'], 'helmet', 'basket', { cloth: '#7f9cd8' }),
];
export const VOICES = ['#e07ab8', '#e89c5c', '#ecd888', '#58d0c0', '#7c9cff']; // (the five singers, in the same order as the bells)
const NAMED = {
  ollo: who('adult', '#8fa6e4', 'waves', '#d4e2ff', ['smock'], 'nightcap', null, { cloth: '#6e84d0' }), weft: who('elder', '#8a70d4', 'rings', '#d0c0ff', ['shawl', 'glasses'], null, 'needles', { cloth: '#e4ecff' }), moss: who('big', '#7f94c8', 'freckles', '#c0d0f4', ['coat', 'beard'], 'peak', 'staff'),
  warden: who('tall', '#4c62bc', 'bars', '#a8c0fa', ['sash'], 'helmet', 'spear', { cloth: '#e4ecff' }), copyist: who('slim', '#a08ce0', 'patches', '#5e4cac', ['apron', 'goggles'], null, 'spanner'), flat: who('tall', '#a8b8ec', 'plain', '#dce8ff', ['robe'], null, 'staff'), teacher: who('adult', '#6a84dc', 'chevrons', '#c4d4ff', ['collar', 'glasses'], null, 'book'),
  healer: who('adult', '#b0ccf8', 'waves', '#f0f8ff', ['apron', 'sash'], null, 'bottle', { cloth: '#58c0ff' }), landlord: who('big', '#6450b4', 'bars', '#a890ec', ['belt'], 'brim', 'keys', { cap: '#3a2c7c' }), granny: who('elder', '#9c8ce0', 'rings', '#dcd0ff', ['scarf', 'glasses'], 'bow', 'needles', { cloth: '#e08a4a' }),
  glim: who('young', '#9cd0ff', 'freckles', '#f0faff', ['beads'], 'weed', null), glim2: who('young', '#3a5c94', 'freckles', '#5c84c0', ['beads'], 'weed', null), sleeper: who('big', '#6c80d0', 'bars', '#b4c4f8', ['tools'], 'nightcap', null),
  pupil0: who('young', '#5a86e0', 'bars', '#cfe4ff', ['satchel'], null, null), pupil1: who('young', '#8c74dc', 'freckles', '#dccfff', [], 'bow', null), pupil2: who('young', '#6ea4e8', 'rings', '#e0f0ff', ['scarf'], 'cap', null, { cloth: '#8a78e0' }), pupil3: who('young', '#5c58c0', 'chevrons', '#b0b0fa', ['plaster'], 'weed', null), hatch: who('hatch', '#8ea8f0', 'freckles', '#dce8ff', [], null, null),
};
VOICES.forEach((c, i) => { NAMED[`voice${i}`] = who(['big', 'adult', 'tall', 'adult', 'slim'][i], ['#4c4cac', '#5a68c4', '#7470cc', '#5a80cc', '#8ca4ec'][i], ['bars', 'waves', 'chevrons', 'rings', 'freckles'][i], c, ['collar', 'sash'], null, null, { cloth: c }); });
const LOOKS = Object.fromEntries([...CROWD.map((q, i) => [`m${i}`, q]), ...Object.entries(NAMED)]);
export const MANY = CROWD.length, PEOPLE_KINDS = Object.keys(LOOKS);
const skins = new Map();
/** Somebody; f, 0 to 3, is where the fins are in their ripple. */
export const person = (k, f = 0) => spr(`${k}${f}`, W, H, () => { body(LOOKS[k], f); skins.set(`${k}${f}`, bare); });
/** How each family's skin moves while it speaks; n goes from 0 to 5. */
const SPEAK = {
  bars: (u, v, n) => (v * 4 + 6 - n / 6) % 1 < 0.42, rings: (u, v, n) => (Math.hypot(u * 0.8, (v - 0.56) * 2.4) * 2 + 6 - n / 6) % 1 < 0.42, freckles: (u, v, n, x, y) => hash(x >> 1, y >> 1, 170 + n) < 0.3, waves: (u, v, n) => (v * 3.4 + Math.sin(u * 3.4) * 0.16 + 6 - n / 6) % 1 < 0.4,
  chevrons: (u, v, n) => (v * 3.6 - Math.abs(u) * 0.5 + 6 - n / 6) % 1 < 0.42, patches: (u, v, n, x, y) => hash(x >> 2, y >> 2, 180 + n) < 0.42, stripes: (u, v, n) => ((u + 1) * 2 + 6 - n / 6) % 1 < 0.42, plain: (u, v, n) => Math.abs(v - (n + 0.5) / 6) < 0.12,
  home: (u, v, n) => Math.abs(v - 1.02 + n / 5) < 0.17,
};
/** The light on somebody's skin at step n of saying something ('home' is the one word that all of them say alike), as a picture to lay over them. */
export const lit = (k, f, n, word = null) => { person(k, f); return spr(`${k}${f}lit${n}${word ?? ''}`, W, H, () => { const q = SPEAK[word ?? LOOKS[k].mark], c = word === 'home' ? ['#ffd070', '#fff0c0'] : k.startsWith('voice') ? [VOICES[+k[5]], '#ffffff'] : ['#8fd0ff', '#ecf8ff']; for (const [x, y, u, v] of skins.get(`${k}${f}`)) if (q(u, v, n, x, y)) dot(x, y, Math.abs(u) < 0.6 ? c[1] : c[0]); }); };

/** A lamp with fire in it. */
export const lampling = f => spr(`lampling${f}`, 7, 9, () => { rect(1, 2, 5, 6, '#4a2c24'); rect(2, 3, 3, 4, f ? '#ffb050' : '#ff9a3c'); rect(3, 4, 1, 2, '#fff4c8'); rect(1, 1, 5, 1, '#a09cd0'); dot(3, 0, '#4c3379'); });
/** Small harmless swimmers, each of them hardly more than one idea: three folds, a hoop, a pair of tongs, a kite with its beads. f: open or shut. */
const TINY = [['#c48a72', '..oo..oo..oo..|.olaoolaoolao.|.oladoladolado|..oladoladoaao|...oladoladowo|..oladoladoaao|.oladoladolado|.oadooadooado.|..oo..oo..oo..', '..oo.oo.oo....|.olaolaolao...|..olaolaolao..|...olaolaolao.|....olaolaolwo|...odaodaodao.|..odaodaodao..|.odaodaodao...|..oo.oo.oo....'],
  ['#c8a468', '......oooo....|.....ollaao...|ooo.olaooaao..|wwaoolo..oado.|.ooowao..oado.|waaoolo..oado.|ooo.olaooado..|.....oaaddo...|......oooo....', '.......ooo....|......ollao...|.oo..olaoado..|owaoolao.oado.|.owwaaao.oado.|owaoolao.oado.|.oo..oaoado...|......oaddo...|.......ooo....'],
  ['#94a884', '......oooooo..|...ooollllaao.|.oollaaaddoowo|olaaaddoo..oo.|owddoo........|olaaaaoo..oo..|.oodaaaaoowwo.|...ooodddddao.|......oooooo..', '..............|...ooooooo....|.oollllaaaooo.|olaaaaaaaaaawo|owooooooooooo.|olaaaaaaaaaawo|.oodddddddooo.|...ooooooo....|..............'],
  ['#b494ac', '.........oo...|........olao..|.......olaado.|oo....olwaaado|owo.oooaawaado|.oowlo.oaaado.|...oo...oado..|.........oo...|..............', '.........oo...|........olao..|...oo..olaado.|.oowloolwaaado|owo..ooaawaado|oo.....oaaado.|........oado..|.........oo...|..............']];
export const fish = (c, f = 0) => spr(`fish${c}${f}`, 14, 9, () => { const k = TINY[c][0], C = { o: tone(k, -0.72), l: tone(k, 0.36), a: k, d: tone(k, -0.3), w: '#f0e6d0' }; TINY[c][f + 1].split('|').forEach((r, y) => [...r].forEach((q, x) => { if (C[q]) dot(x, y, C[q]); })); });
export const sheet = () => Object.fromEntries(PEOPLE_KINDS.map(k => [k, () => person(k)]));
