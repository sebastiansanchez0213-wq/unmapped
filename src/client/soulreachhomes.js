// Soulreach's houses: rib and hide, dark timber, cracked clay and bone shingles, crooked chimneys burning the
// blue-green soul fire. Every house is put together by lot from where it stands, so no two are alike; each is painted
// once and kept. The door is always in the middle of the front, and the walls end where the game's own box does.
// Drawing only.

import { picture, stamp, tone, hash, noise, rnd, pick, int, raw, get, line, rect, part, inPoly, segd, lump, mix, under } from './dots.js';
import { frame as stored } from './gameart.js';

// The workshop's poly and bar, remembering which dots they cover: it asks that many times over for every dot, and the
// Ray Center's roofs are wide.
function kept(inside, box, col, tex, o) {
  const x0 = Math.floor(box[0]) - 6, y0 = Math.floor(box[1]) - 6, w = Math.ceil(box[2]) - x0 + 12, hi = Math.ceil(box[3]) - y0 + 12, seen = new Uint8Array(w * hi);
  part((x, y) => { const i = Math.floor(x) - x0, j = Math.floor(y) - y0; if (i < 0 || j < 0 || i >= w || j >= hi) return inside(x, y); const k = j * w + i; if (!seen[k]) seen[k] = inside(x, y) ? 2 : 1; return seen[k] === 2; }, box, col, tex, o);
}
const poly = (pts, col, tex, o) => kept((x, y) => inPoly(pts, x, y), [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))], col, tex, o);
const bar = (pts, col, tex, o) => kept((x, y) => { for (let i = 1; i < pts.length; i++) { const [d, t] = segd(x, y, pts[i - 1], pts[i]); if (d <= pts[i - 1][2] + (pts[i][2] - pts[i - 1][2]) * t) return true; } return false; }, [Math.min(...pts.map(p => p[0] - p[2])), Math.min(...pts.map(p => p[1] - p[2])), Math.max(...pts.map(p => p[0] + p[2])), Math.max(...pts.map(p => p[1] + p[2]))], col, tex, o);

const PAD = 6, UP = 12, LOW = 4;                  // dots: room at the sides, above the box, and under it for the shadow
const CLAY = ['#92684e', '#7e5c50', '#9c7a58', '#86584a', '#736258', '#8c7460'];
const WOOD = ['#543a30', '#46322e', '#5e422e', '#4c3a36', '#624436'];
const HIDE = ['#94704e', '#7a5646', '#86605c', '#66685a', '#a0825e', '#6c4c44'];
const BONE = ['#b4a482', '#9c9078', '#c0b08a', '#8e8474'];
const SLATE = ['#5a4a52', '#4e4450', '#634c46', '#47505a'];
const FRAME = '#35221e', RIB = '#cdbd97', SOOT = '#1c1216';
const TEAL = ['#135a66', '#1f9c98', '#3fd6bc', '#92f6da', '#e2fff2'];

// ---- what things are made of
const shingles = (salt, high = 5) => (x, y, c) => {
  const row = Math.floor((y + (hash(x >> 3, 1, salt) < 0.5 ? 0 : 1)) / high), m = (y + (hash(x >> 3, 1, salt) < 0.5 ? 0 : 1)) % high, k = x + Math.floor(hash(row, 2, salt) * 9), tile = Math.floor(k / 6), t = hash(tile, row, salt);
  if (k % 6 === 0 && m > 0) return tone(c, -0.4);
  if (m === high - 1) return t < 0.3 ? tone(c, -0.5) : tone(c, -0.34);
  if (m === high - 2 && t < 0.3) return tone(c, -0.42);       // a broken corner
  if (t > 0.9) return mix(c, '#3c6460', 0.45);                // stained by the smoke
  return m === 0 ? tone(c, 0.16) : t < 0.2 ? tone(c, -0.14) : t > 0.72 ? tone(c, 0.09) : c;
};
const clay = salt => (x, y, c) => {
  const n = noise(x, y, 11, salt), crack = noise(x, y, 7, salt + 3);
  if (Math.abs(crack - 0.5) < 0.018 && noise(x, y, 15, salt + 5) > 0.52) return tone(c, -0.42);
  return n > 0.66 ? tone(c, 0.09) : n < 0.33 ? tone(c, -0.1) : c;
};
const timber = salt => (x, y, c) => {
  const k = x + salt, b = Math.floor(k / 5), t = hash(b, 7, salt);
  return k % 5 === 0 ? tone(c, -0.45) : k % 5 === 1 ? tone(c, 0.13) : (y + b * 13) % 17 === 0 ? tone(c, -0.3) : t < 0.3 ? tone(c, -0.13) : t > 0.82 ? tone(c, 0.08) : c;
};
const skin = salt => (x, y, c) => {
  const n = noise(x, y, 9, salt);
  if ((x * 3 + y * 7 + salt) % 47 === 0) return tone(c, -0.3);
  return n > 0.64 ? tone(c, 0.1) : n < 0.34 ? tone(c, -0.12) : c;
};
const stonework = salt => (x, y, c) => {
  const row = Math.floor(y / 4), k = x + (row % 2) * 4 + Math.floor(hash(row, 4, salt) * 5), t = hash(Math.floor(k / 8), row, salt);
  if (y % 4 === 0 || k % 8 === 0) return tone(c, -0.42);
  return t > 0.7 ? tone(c, 0.14) : t < 0.25 ? tone(c, -0.14) : c;
};

// ---- soul fire and what it lights
/** A tongue of soul fire standing on (x, y). */
function flame(x, y, high, wide) {
  const lean = rnd() < 0.5 ? -1 : 1;
  for (let j = 0; j < high; j++) {
    const k = j / high, half = Math.max(0, Math.round(wide / 2 * (1 - k * k) + (j % 3 === 1 ? 0.6 : 0))), off = Math.round(Math.sin(j * 0.9) * lean * k * 1.6);
    for (let i = -half; i <= half; i++) {
      const inner = Math.abs(i) / (half + 0.5);
      raw(x + i + off, y - j, inner < 0.4 && k < 0.35 ? TEAL[4] : inner < 0.6 && k < 0.62 ? TEAL[3] : inner < 0.85 ? TEAL[2] : TEAL[1]);
    }
  }
  raw(x + lean * 2, y - high - 1, TEAL[2]); raw(x - lean, y - high - 3, TEAL[1]);
}
/** A crooked chimney from (x, y) up to about `top`, burning. */
function chimney(x, y, top, stuff) {
  const bend = int(-3, 3), mid = Math.round((y + top) / 2), ex = x - int(-1, 2), c = stuff === 'bone' ? pick(BONE) : pick(CLAY);
  bar([[x, y, 3.4], [x + bend, mid, 2.7], [ex, top, 2.5]], c, stuff === 'bone' ? (u, v, col) => (v % 4 === 0 ? tone(col, -0.4) : col) : stonework(int(1, 99)));
  poly([[ex - 4, top - 1], [ex + 4, top - 2], [ex + 3, top + 2], [ex - 3, top + 2]], tone(c, -0.18));
  rect(ex - 2, top - 2, 5, 1, SOOT);
  flame(ex, top - 2, int(5, 9), 4);
}
const glassTone = k => (k < 0.34 ? TEAL[3] : k < 0.72 ? TEAL[2] : TEAL[1]);
/** A lit window with its foot at (x, y): 'slit' is tall and pointed, 'skew' a crooked square, 'splay' wider below. */
function window_(x, y, w, h, kind, trim = RIB) {
  const lean = int(-1, 1);
  const pts = kind === 'slit' ? [[x, y], [x, y - h + 3], [x + w / 2 + lean, y - h - 1], [x + w, y - h + 4], [x + w, y]]
    : kind === 'splay' ? [[x - 1, y], [x + 1 + lean, y - h], [x + w - 1 + lean, y - h + 1], [x + w + 1, y]]
      : [[x, y], [x + lean, y - h], [x + w + lean, y - h + int(-2, 1)], [x + w, y - int(0, 1)]];
  const big = pts.map(([px, py]) => [px + (px < x + w / 2 ? -1.6 : px > x + w / 2 ? 1.6 : 0), py + (py < y - h / 2 ? -1.6 : 1.4)]);
  poly(big, FRAME);
  const bx = Math.round(x + w / 2), by = Math.round(y - h / 2);
  poly(pts, TEAL[2], (u, v) => (u === bx || (v === by && h > 6) ? '#1d3a3e' : u < x + 2 && v < by ? TEAL[4] : glassTone((v - (y - h)) / h)), { light: 0, shade: 0, edge: '#123c42' });
  line(x - 2, y + 2, x + w + 2, y + 2 - (rnd() < 0.4 ? 1 : 0), trim);
  line(x - 1, y + 3, x + w + 1, y + 3, tone(trim, -0.55));
  for (let i = 1; i < w; i++) { const c = get(x + i, y + 4); if (c) raw(x + i, y + 4, mix(c, TEAL[2], 0.34)); }
}
/** A soul lamp hung from a bone hook. */
function lantern(x, y, side) {
  line(x, y - 3, x + side * 3, y - 4, RIB); line(x + side * 3, y - 4, x + side * 3, y - 2, '#8a7c62');
  const lx = x + side * 3;
  poly([[lx - 2, y - 1], [lx + 1, y - 2], [lx + 3, y + 1], [lx + 1, y + 5], [lx - 1, y + 4]], TEAL[2], (u, v) => (v < y + 1 ? TEAL[3] : TEAL[2]), { edge: FRAME });
  raw(lx, y + 1, TEAL[4]);
  line(lx - 2, y - 2, lx + 2, y - 2, FRAME); line(lx - 1, y - 3, lx + 1, y - 3, FRAME); line(lx - 1, y + 5, lx + 1, y + 5, FRAME); line(lx, y - 1, lx, y + 4, '#1d3a3e');
}
/** The door, in the middle at mx with its foot on the base line. */
function door(mx, base, w, h) {
  const l = mx - (w >> 1), r = l + w, lean = int(-1, 1), style = int(0, 3), c = pick(WOOD);
  const top = base - h;
  poly([[l - 2, base], [l - 2, top - 1], [mx + lean, top - (style ? 4 : 2)], [r + 2, top], [r + 2, base]], FRAME);
  poly([[l, base], [l, top + 1], [mx + lean, top - (style ? 2 : 0)], [r, top + 2], [r, base]], tone(c, 0.12), (u, v, col) => ((u - l) % 4 === 0 ? tone(col, -0.45) : (u - l) % 4 === 1 ? tone(col, 0.14) : col));
  for (const v of [top + 4, base - 4]) { line(l + 1, v, r - 1, v, '#6a6470'); line(l + 1, v + 1, r - 1, v + 1, '#2c2630'); }
  rect(style === 2 ? l + 2 : r - 3, base - Math.round(h * 0.45), 2, 2, '#f0e0b0');
  // the bones round it
  if (style === 0) { bar([[l - 3, base, 1.6], [l - 3, top, 1.3]], RIB); bar([[r + 3, base, 1.6], [r + 2, top + 1, 1.3]], RIB); bar([[l - 5, top - 1, 1.3], [mx, top - 3, 1.7], [r + 5, top, 1]], RIB); }
  else if (style === 1) { bar([[l - 3, base, 1.8], [l - 4, top + 3, 1.6], [mx + 2 + lean, top - 5, 0.8]], RIB); bar([[r + 3, base, 1.8], [r + 4, top + 3, 1.6], [mx - 2 + lean, top - 5, 0.8]], RIB); }
  else if (style === 3) {
    const post = pick(WOOD);
    bar([[l - 3, base, 1.6], [l - 3, top, 1.4]], post, timber(1)); bar([[r + 3, base, 1.6], [r + 3, top, 1.4]], post, timber(3));
    poly([[l - 7, top + int(0, 2)], [l - 2, top - 5], [mx + lean * 2, top - int(6, 8)], [r + 3, top - 4], [r + 7, top + int(0, 2)], [mx + 3, top - 1], [mx - 4, top + 1]], pick(HIDE), skin(int(1, 99)));
    line(l - 6, top + 1, mx - 4, top + 1, '#d8c8a4'); }
  else { bar([[l - 4, top + 1, 1.8], [r + 4, top - 2, 1.4]], pick(WOOD)); lump(mx + lean, top - 3, 3, 2.4, RIB, null, { k: 0.25 }); }
  poly([[l - 2, base], [r + 2, base], [r + 4, base + 2], [l - 3, base + 2]], '#8a7666');
}

// ---- roofs (seen from the front and above): x0..x1 across, from about `top` down to the eave
/** Where the ridge runs: a few points, sagging and crooked. */
function ridge(x0, x1, top, drop) {
  const n = x1 - x0 > 60 ? int(3, 4) : int(2, 3), inL = int(2, Math.max(3, (x1 - x0) >> 3)), inR = int(2, Math.max(3, (x1 - x0) >> 3)), pts = [];
  for (let i = 0; i <= n; i++) {
    const x = x0 + inL + (x1 - x0 - inL - inR) * i / n + (i && i < n ? int(-3, 3) : 0), end = i === 0 || i === n;
    pts.push([Math.round(x), top + (end ? int(0, drop) : int(1, drop + 3))]);
  }
  return pts;
}
const yAlong = (pts, x) => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i]; return ay + (by - ay) * Math.max(0, x - ax) / (bx - ax || 1); } return pts.at(-1)[1]; };
/** The eave's lower edge: ragged, and never level. */
function eaveLine(x0, x1, eave) {
  const out = [];
  for (let x = x1 + 3; x > x0 - 3; x -= int(5, 9)) out.push([x, eave + int(-1, 2)]);
  out.push([x0 - 3, eave + int(-1, 3)]);
  return out;
}
function boneRoof(x0, x1, top, eave) {
  const r = ridge(x0, x1, top, Math.max(2, (eave - top) >> 3)), c = pick(rnd() < 0.55 ? BONE.slice(1) : SLATE);
  poly([[x0 - 3, eave], ...r, ...eaveLine(x0, x1, eave)], c, shingles(int(1, 999), int(5, 6)));
  bar(r.map(([x, y]) => [x, y, 1.6]), RIB, (u, v, col) => (u % 7 === 0 ? tone(col, -0.45) : col));
  for (const [x, y] of [r[0], r.at(-1)]) bar([[x, y + 1, 1.7], [x + (x < (x0 + x1) / 2 ? -3 : 3), y - int(3, 6), 0.7]], RIB);
}
function hideRoof(x0, x1, top, eave) {
  const r = ridge(x0, x1, top + 2, Math.max(2, (eave - top) >> 3)), c = pick(HIDE);
  poly([[x0 - 3, eave], ...r, ...eaveLine(x0, x1, eave)], c, skin(int(1, 999)));
  // patches, stitched on
  for (let k = int(1, 3); k > 0; k--) {
    const px = int(x0 + 4, x1 - 12), py = int(Math.round(yAlong(r, px)) + 4, Math.max(Math.round(yAlong(r, px)) + 5, eave - 9)), pw = int(7, 13), ph = int(5, 9), pc = pick(HIDE);
    poly([[px, py + int(0, 2)], [px + pw, py], [px + pw - int(0, 3), py + ph], [px + int(0, 3), py + ph + 1]], pc, skin(int(1, 99)));
    for (let i = 1; i < pw; i += 3) rect(px + i, py, 1, 2, '#d8c8a4');
  }
  // the ribs it is stretched over, their ends standing out above the ridge
  const gap = int(12, 19);
  for (let x = x0 + int(3, 8); x < x1 - 2; x += gap + int(-2, 3)) {
    const y = Math.round(yAlong(r, x)), lean = (x - (x0 + x1) / 2) / (x1 - x0), tip = int(2, 5);
    const bow = (lean < 0 ? -1 : 1) * int(2, 5);
    bar([[x - bow, y - tip, 0.7], [x, y + 1, 1.5], [x + bow, (y + eave) / 2, 1.4], [x + Math.round(bow * 0.4), eave + int(0, 2), 0.9]], RIB);
  }
  line(x0 - 1, eave - 2, x1 + 1, eave - 2 + int(-1, 1), tone(c, -0.45));
}
function shedRoof(x0, x1, top, eave) {
  const left = rnd() < 0.5, hi = top, lo = top + Math.round((eave - top) * (0.3 + rnd() * 0.22)), c = pick(rnd() < 0.5 ? WOOD : SLATE);
  const a = left ? hi : lo, b = left ? lo : hi, m = Math.round(x0 + (x1 - x0) * (0.35 + rnd() * 0.3));
  poly([[x0 - 3, eave], [x0 - 1, a], [m, (a + b) / 2 + int(-2, 2)], [x1 + 2, b], ...eaveLine(x0, x1, eave)], c, shingles(int(1, 999), int(4, 6)));
  bar([[x0 - 3, a + 1, 1.5], [m, (a + b) / 2 + 1, 1.5], [x1 + 4, b + 1, 1.5]], pick(WOOD), timber(2));
  // stones and a long bone holding it down
  for (let k = int(1, 3); k > 0; k--) { const px = int(x0 + 4, x1 - 5), py = int(Math.round((a + b) / 2) + 6, Math.max(Math.round((a + b) / 2) + 7, eave - 4)); lump(px, py, int(2, 4), 2, pick(CLAY), null, { k: 0.2 }); }
  const bx = int(x0 + 4, Math.max(x0 + 5, x1 - 18));
  bar([[bx, eave - 5, 1.4], [bx + int(9, 16), eave - int(6, 11), 1]], RIB);
}
/** A steep gable that faces you: the tall face shows, the two slopes run back from it. */
function gableRoof(x0, x1, top, eave) {
  const w = x1 - x0, ax = Math.round(x0 + w * (0.36 + rnd() * 0.28)), ay = top + Math.round((eave - top) * 0.18), c = pick(rnd() < 0.5 ? BONE.slice(1) : HIDE), back = top;
  poly([[x0 - 3, eave], [x0 + 2, eave - (eave - ay) * 0.45], [ax - 3, back], [ax + 4, back + int(0, 2)], [x1 - 1, eave - (eave - ay) * 0.5], [x1 + 3, eave], [ax, ay]], c, shingles(int(1, 999), 5));
  const wc = pick(rnd() < 0.5 ? WOOD : CLAY);
  poly([[x0 + 3, eave + 1], [ax, ay + 5], [x1 - 3, eave + 1]], wc, rnd() < 0.5 ? timber(int(0, 4)) : clay(int(1, 99)));
  bar([[x0 - 3, eave + 1, 2], [ax, ay + 1, 1.7], [ax + int(4, 7), ay - int(5, 8), 0.8]], RIB, (u, v, col) => ((u + v) % 9 === 0 ? tone(col, -0.35) : col));
  bar([[x1 + 3, eave + 1, 2], [ax, ay + 1, 1.7], [ax - int(4, 7), ay - int(5, 8), 0.8]], RIB, (u, v, col) => ((u - v + 90) % 9 === 0 ? tone(col, -0.35) : col));
  const high = eave - ay;
  if (high > 15 && w > 24) window_(ax - 3, eave - 2, 5, Math.min(11, high - 9), 'slit');
}
/** A flat clay roof, its rim built up unevenly, with a hatch the fire shows through. */
function clayRoof(x0, x1, top, eave) {
  const c = pick(CLAY), t = top + int(3, 7), tall = rnd() < 0.5, sink = Math.round((eave - t) * (0.2 + rnd() * 0.2)), m = x0 + (x1 - x0) * (0.3 + rnd() * 0.4);
  const tl = t + (tall ? int(0, 2) : sink), tr = t + (tall ? sink : int(0, 2)), inL = int(1, 6), inR = int(1, 6);
  const far = [[x0 + inL, tl], [m, t + int(-2, 3)], [x1 - inR, tr]];
  poly([[x0 - 1, eave], ...far, [x1 + 1, eave]], tone(c, -0.14), clay(int(1, 99)));
  const rim = (px, py) => lump(px, py, 2.6 + rnd() * 2.4, 2 + rnd() * 1.8, c, clay(7), { k: 0.14 });
  for (let x = x0 + inL + 2; x < x1 - inR; x += int(5, 8)) rim(x, Math.round(yAlong(far, x)) + int(-1, 1));
  for (let y = tl + 4; y < eave - 3; y += int(4, 7)) rim(x0 + 2 + inL * (eave - y) / (eave - tl), y);
  for (let y = tr + 4; y < eave - 3; y += int(4, 7)) rim(x1 - 2 - inR * (eave - y) / (eave - tr), y);
  const cx = tall ? x0 + inL + 5 : x1 - inR - 5, cy = tall ? tl : tr;
  rim(cx - 2, cy - 2); rim(cx + 3, cy - 1); rim(cx - 1, cy - 5);
  bar([[cx, cy - 6, 0.9], [cx + (tall ? -3 : 3), cy - 11, 0.6]], RIB);
  const hx = int(x0 + 6, x1 - 14), hy = int(t + 5, Math.max(t + 6, eave - 12)), hw = int(7, 11);
  poly([[hx, hy], [hx + hw, hy + 1], [hx + hw - 1, hy + 7], [hx + 1, hy + 6]], SOOT, null, { edge: FRAME });
  flame(hx + (hw >> 1), hy + 5, int(7, 10), 5);
  line(hx - 1, hy + 7, hx + hw, hy + 8, RIB);
  for (let x = x0 - 1; x < x1; x += int(6, 9)) bar([[x, eave - 1, 1.2], [x + 1, eave + 3, 1]], pick(WOOD));   // beam ends
  line(x0 - 1, eave - 3, x1 + 1, eave - 3 + int(-1, 1), tone(c, 0.2));
}
const ROOFS = { bone: boneRoof, hide: hideRoof, shed: shedRoof, gable: gableRoof, clay: clayRoof };

// ---- one part of a house: a front wall with a roof on it
function wall(x0, x1, eave, base, kind) {
  const c = pick(kind === 'timber' ? WOOD : kind === 'bone' ? BONE.slice(1) : kind === 'hide' ? HIDE : CLAY);
  const tex = kind === 'timber' ? timber(int(0, 4)) : kind === 'bone' ? stonework(int(1, 99)) : kind === 'hide' ? skin(int(1, 99)) : clay(int(1, 99));
  poly([[x0 + int(0, 3), eave - 2], [x1 - int(0, 3), eave - 2], [x1 - int(0, 1), base], [x0 + int(0, 1), base]], c, tex);
  // the eave's shadow
  for (let x = x0 - 1; x <= x1 + 1; x++) for (let j = 0; j < 5; j++) { const g = get(x, eave + j); if (g && (j < 3 || (x + j) % 2 === 0)) raw(x, eave + j, mix(g, '#1a0c20', 0.38)); }
  if (kind === 'clay' || kind === 'hide') {
    const n = Math.max(1, Math.round((x1 - x0) / 26));
    for (let i = 0; i <= n; i++) { const x = Math.round(x0 + 2 + (x1 - x0 - 4) * i / n); bar([[x + int(-2, 2), eave - 1, 1.4], [x, base, 1.8]], kind === 'hide' ? RIB : pick(WOOD), kind === 'hide' ? null : timber(1)); }
  }
  for (let x = x0 + 2; x < x1 - 1; x += int(5, 9)) lump(x, base - 1, 2.4 + rnd() * 2, 1.7 + rnd(), '#6c5a58', null, { k: 0.18 });
}
/** Windows along a wall between a and b. */
function windows(a, b, eave, base, kind) {
  const room = b - a, high = base - eave;
  if (room < 8) return;
  if (room < 18) { const w = Math.min(7, room - 3); window_(a + ((room - w) >> 1) + int(-1, 1), base - int(5, 7), w, Math.min(high - 9, int(7, 10)), kind); return; }
  const n = Math.max(1, Math.floor(room / int(17, 24))), step = room / n;
  for (let i = 0; i < n; i++) {
    const w = kind === 'slit' ? int(4, 5) : int(6, 9), h = kind === 'slit' ? Math.min(high - 8, int(10, 15)) : Math.min(high - 9, int(6, 10));
    window_(Math.round(a + step * i + (step - w) / 2) + int(-2, 2), base - int(5, 7), w, Math.max(5, h), kind);
  }
}
// ---- things left lying by the walls
const THINGS = [
  (x, base) => { for (let i = 0; i < 3; i++) bar([[x - 4 + i * 3, base, 1.4], [x - 2 + i * 3 + int(-1, 2), base - int(8, 13), 0.7]], RIB); },  // ribs stood up to dry
  (x, base) => { lump(x, base - 3, 4.5, 3.6, pick(CLAY), null, { k: 0.14 }); rect(x - 2, base - 7, 5, 2, SOOT); flame(x, base - 7, int(5, 7), 4); },  // a fire pot
  (x, base) => { for (let j = 0; j < 3; j++) for (let i = 0; i < 3 - j; i++) lump(x - 5 + i * 5 + j * 2, base - 2 - j * 3, 2.7, 2, pick(WOOD), null, { k: 0.1 }); },  // wood
  (x, base) => { bar([[x - 5, base, 0.9], [x - 4, base - 12, 0.9]], RIB); bar([[x + 5, base, 0.9], [x + 4, base - 11, 0.9]], RIB); poly([[x - 4, base - 10], [x + 4, base - 9], [x + 3, base - 4], [x, base - 2], [x - 3, base - 5]], pick(HIDE), skin(3)); line(x - 5, base - 11, x + 5, base - 10, '#d8c8a4'); },  // a hide on a frame
  (x, base) => { lump(x - 2, base - 2, 3.5, 2.6, pick(BONE), null, { k: 0.2 }); lump(x + 3, base - 1.5, 3, 2, pick(BONE), null, { k: 0.2 }); bar([[x - 6, base, 1], [x + 1, base - 6, 0.8]], RIB); },  // bones
];
const thing = (x, base) => pick(THINGS)(x, base);

const WALLS = ['clay', 'clay', 'timber', 'timber', 'bone', 'hide'];
/**
 * A part: walls from x0 to x1 and a roof from about `top`. `clear` is [a, b] to keep free of windows (the door).
 */
function part_(x0, x1, top, base, wallHigh, roof, clear = null, smoke = true) {
  const eave = base - wallHigh, kind = pick(WALLS), win = pick(['slit', 'skew', 'splay', 'skew']);
  wall(x0, x1, eave, base, kind);
  if (clear) { windows(x0 + 3, clear[0], eave, base, win); windows(clear[1], x1 - 3, eave, base, win); }
  else windows(x0 + 3, x1 - 3, eave, base, win);
  // the chimney goes behind or before the roof's ridge
  const side = rnd() < 0.5, cx = side ? int(x0 + 6, x0 + Math.max(7, (x1 - x0) >> 2)) : int(x1 - Math.max(7, (x1 - x0) >> 2), x1 - 6);
  const behind = smoke && rnd() < 0.6, up = Math.max(1, top - int(2, 6));
  if (behind) chimney(cx, top + 14, up, rnd() < 0.3 ? 'bone' : 'clay');
  ROOFS[roof](x0, x1, top, eave);
  if (smoke && !behind) chimney(cx, Math.min(eave - 6, top + int(16, 24)), Math.max(8, top - int(0, 4) + 2), rnd() < 0.3 ? 'bone' : 'clay');
}
const roofLot = (not = []) => { let r; do r = pick(['bone', 'bone', 'hide', 'hide', 'shed', 'gable', 'gable', 'clay']); while (not.includes(r)); return r; };

// ---- the whole house, by its size
function cottage(W, H, L, B) {
  const mx = L + (W >> 1), R = L + W, wh = Math.min(28, Math.round(H * 0.45)), dw = W > 60 ? 13 : 11, dh = Math.min(wh - 3, 19);
  const annex = rnd() < 0.72 && W >= 44, side = rnd() < 0.5 ? -1 : 1, main = roofLot();
  if (annex) {
    const cut = Math.max(dw / 2 + 7, W * (0.2 + rnd() * 0.08));
    const split = Math.round(mx + side * cut), wide = side > 0 ? [L, split] : [split, R], slim = side > 0 ? [split - 2, R] : [L, split + 2];
    const low = Math.round(H * (0.28 + rnd() * 0.2));
    part_(slim[0], slim[1], B - H + low, B, wh - int(1, 3), pick(['shed', 'hide', 'bone', 'clay'].filter(r => r !== main && (slim[1] - slim[0] > 17 || r !== 'clay'))), slim[0] < mx + dw && slim[1] > mx - dw ? [mx - dw / 2 - 5, mx + dw / 2 + 5] : null, rnd() < 0.3);
    part_(wide[0], wide[1], B - H + int(-3, 3), B, wh + int(0, 2), main, [mx - (dw >> 1) - 6, mx + (dw >> 1) + 6]);
  } else part_(L, R, B - H + int(-3, 3), B, wh, main, [mx - (dw >> 1) - 6, mx + (dw >> 1) + 6]);
  door(mx, B, dw, dh);
  if (rnd() < 0.7) lantern(mx + (rnd() < 0.5 ? -1 : 1) * ((dw >> 1) + 4), B - dh + 1, rnd() < 0.5 ? -1 : 1);
  if (rnd() < 0.62) thing(rnd() < 0.5 ? L + int(1, 6) : R - int(1, 6), B);
}
function longhouse(W, H, L, B) {
  const mx = L + (W >> 1), R = L + W, wh = Math.round(H * 0.42), dw = 15, dh = Math.min(wh - 4, 21);
  const a = Math.round(L + W * (0.26 + rnd() * 0.07)), b = Math.round(R - W * (0.26 + rnd() * 0.07));
  const main = roofLot(['shed', 'clay']), one = roofLot([main]), two = roofLot([main, one]);
  part_(L, a + 3, B - H + int(8, 20), B, wh - int(2, 5), one);
  part_(b - 3, R, B - H + int(8, 20), B, wh - int(0, 4), two);
  part_(a, b, B - H + int(-4, 1), B, wh + int(1, 3), main, [mx - (dw >> 1) - 7, mx + (dw >> 1) + 7]);
  chimney(int(a + 6, a + 14), B - H + 20, B - H + int(-4, 2), 'clay');
  door(mx, B, dw, dh);
  lantern(mx - (dw >> 1) - 5, B - dh + 2, -1); lantern(mx + (dw >> 1) + 5, B - dh + 2, 1);
  thing(L + int(3, 10), B); thing(R - int(3, 10), B);
}
/** A wing that runs from front to back: its ridge goes up the picture. */
function wing(x0, x1, top, foot) {
  const mid = Math.round((x0 + x1) / 2), c = pick(rnd() < 0.5 ? BONE.slice(1) : rnd() < 0.5 ? HIDE : SLATE), tex = shingles(int(1, 999), 5), j = () => int(-2, 2);
  const r = [[mid + j(), top + 2], [mid + j() * 2, (top * 2 + foot) / 3], [mid + j() * 2, (top + foot * 2) / 3], [mid + j(), foot - 4]];
  poly([[x0 - 1, top + int(13, 19)], ...r, [x0 + j(), foot], [x0 - 2, (top + foot) / 2]], tone(c, 0.1), tex);
  poly([[x1 + 1, top + int(13, 19)], [x1 + 2, (top + foot) / 2], [x1 - j(), foot], ...[...r].reverse()], tone(c, -0.22), tex);
  for (let i = int(0, 1); i < 2; i++) { const y = Math.round(top + (foot - top) * (i + 0.4 + rnd() * 0.3) / 2.4); bar([[x0 + 3, y + int(5, 9), 0.7], [mid, y, 1.2], [x1 - 3, y + int(4, 10), 0.7]], '#a4947a'); }
  bar(r.map(([x, y]) => [x, y, 1.8]), RIB, (u, v, col) => (v % 7 === 0 ? tone(col, -0.45) : col));
  bar([[r[0][0], top + 3, 1.6], [r[0][0] + j() * 2, top - int(3, 6), 0.7]], RIB);
}
/** The yard houses: a tall range at the back, two wings, a fire in the yard between and the door range in front. */
function yard(W, H, L, B) {
  const mx = L + (W >> 1), R = L + W, side = Math.round(W * (0.24 + rnd() * 0.05)), top = B - H, frontTop = B - Math.round(H * 0.4), dw = 15;
  // the yard's floor, trodden clay
  poly([[L + side - 6, top + H * 0.3], [R - side + 6, top + H * 0.3], [R - side + 6, frontTop + 14], [L + side - 6, frontTop + 14]], '#57403a', clay(int(1, 99)));
  const backMain = roofLot(['shed', 'clay', 'hide']);
  part_(L + int(2, 8), R - int(2, 8), top + int(-2, 3), top + Math.round(H * 0.42), Math.round(H * 0.17), backMain);
  wing(L, L + side + int(-3, 3), top + Math.round(H * 0.26), frontTop + int(8, 14));
  wing(R - side + int(-3, 3), R, top + Math.round(H * (0.24 + rnd() * 0.08)), frontTop + int(8, 14));
  // what stands in the yard
  const fy = Math.round(top + H * 0.57), fx = mx + int(-8, 8);
  for (let i = 0; i < 9; i++) lump(fx - 9 + i * 2.3, fy + (i % 2) * 2 + (i > 1 && i < 7 ? 2 : -1), 2.2, 1.8, '#76625a', null, { k: 0.2 });
  flame(fx, fy + 1, int(13, 17), 9); flame(fx - 5, fy + 2, 7, 4); flame(fx + 5, fy + 2, 8, 4);
  thing(fx - int(14, 18), fy + 4); thing(fx + int(14, 18), fy + int(-3, 5));
  part_(L, R, frontTop + int(-2, 3), B, Math.round(H * 0.22), roofLot(['shed', 'clay', 'gable']), [mx - 22, mx + 22]);
  gableRoof(mx - 19, mx + 19, frontTop - int(8, 12), B - Math.round(H * 0.22) + 1);
  door(mx, B, dw, Math.min(22, Math.round(H * 0.22) - 3));
  lantern(mx - 13, B - 18, -1); lantern(mx + 13, B - 18, 1);
  thing(L + int(6, 12), B); thing(R - int(6, 12), B);
}
/** The wide halls: a great roof behind, a row of unlike parts before it. */
function hall(W, H, L, B) {
  const mx = L + (W >> 1), R = L + W, top = B - H, wh = Math.round(H * 0.3), dw = 17;
  const backMain = roofLot(['shed', 'clay', 'gable', 'hide']);
  part_(L + 4, R - 4, top + int(-2, 2), top + Math.round(H * 0.6), Math.round(H * 0.14), backMain);
  if (W > 160) { wing(L + Math.round(W * 0.18), L + Math.round(W * 0.34), top + 6, top + Math.round(H * 0.62)); wing(R - Math.round(W * 0.36), R - Math.round(W * 0.2), top + 10, top + Math.round(H * 0.62)); }
  const n = W > 160 ? 5 : 3, cuts = [L];
  for (let i = 1; i < n; i++) cuts.push(Math.round(L + W * i / n + int(-5, 5)));
  cuts.push(R);
  let last = backMain;
  const order = [...Array(n).keys()].sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2));
  for (const i of order) {
    const centre = i === (n - 1) / 2, r = centre ? 'gable' : roofLot([last, 'gable']); last = r;
    part_(cuts[i] - (i ? 2 : 0), cuts[i + 1] + (i < n - 1 ? 2 : 0), centre ? top + Math.round(H * 0.2) : top + Math.round(H * (0.38 + rnd() * 0.14)), B, centre ? wh + 4 : wh - int(0, 5), r, centre ? [mx - 14, mx + 14] : null, !centre && rnd() < 0.6);
  }
  door(mx, B, dw, wh - 2);
  lantern(mx - 15, B - wh + 8, -1); lantern(mx + 15, B - wh + 8, 1);
  thing(L + int(4, 12), B); thing(R - int(4, 12), B); thing(Math.round(L + W * 0.3), B + 1);
}

/** The picture of the house that stands at (x, y) in the world, w by h. */
export function soulPicture(x, y, w, h) {
  const W = Math.round(w / 4), H = Math.round(h / 4);
  return picture(`soulreach-home ${x},${y} ${w}x${h}`, W + PAD * 2, H + UP + LOW, () => {
    const L = PAD, B = UP + H;
    under(L + 1, W - 2, B);
    (H >= 100 ? yard : W >= 100 ? (H >= 72 ? hall : longhouse) : cottage)(W, H, L, B);
  });
}
/** Draws it: (x, y) is the middle of its box, as the game keeps it, and (ox, oy) the camera. */
export function soulHouse(ctx, x, y, w, h, ox, oy) {
  const d = 4, W = Math.round(w / d) + PAD * 2, H = Math.round(h / d) + UP + LOW;
  const X = Math.round(x - W * d / 2) - ox, Y = Math.round(y + h / 2 + LOW * d - H * d) - oy;
  if (X > 960 || Y > 640 || X + W * d < 0 || Y + H * d < 0) return;     // (off the screen: not even painted yet)
  stamp(ctx, soulPicture(x, y, w, h), x, y + h / 2 + LOW * d, ox, oy);
}

// ---- the Ray Center: the rays' big hall by the water. Its great roof is a ray's back, swimming at you: the tail runs
// back to a soul fire, the wings spread over the aisles, and the two horns of its head hang either side of the door.
const RW = 600, RH = 375, RUP = 22;                // dots: the hall's box, and the room above it
const DEEP = '#2f5c66', AISLE = '#4a3a40', STONE = '#8d765f';
/** A wing's rows of slates, bent the way its ribs run. */
const rayskin = mid => (x, y, c) => {
  const u = Math.abs(x - mid), v = Math.round(y + Math.pow(u / 60, 2) * 4), row = Math.floor(v / 8), k = u + Math.floor(hash(row, 3, 21) * 11), t = hash(Math.floor(k / 11), row, 22);
  const lit = x < mid ? tone(c, 0.07) : tone(c, -0.09);
  if (v % 8 === 7) return tone(lit, -0.3);
  if (k % 11 === 0) return tone(lit, -0.24);
  return v % 8 === 0 ? tone(lit, 0.13) : t < 0.18 ? tone(lit, -0.11) : t > 0.85 ? mix(lit, '#6aa49c', 0.3) : lit;
};
function tower(x0, x1, top, foot) {
  const mx = Math.round((x0 + x1) / 2);
  poly([[x0 + 5, top + 42], [x1 - 6, top + 40], [x1, foot], [x0, foot]], STONE, stonework(31));
  window_(mx - 6, top + 112, 11, 38, 'slit');
  window_(mx - 4, top + 158, 8, 24, 'slit');
  poly([[x0 - 4, top + 48], [x0 + 12, top + 30], [mx - 3, top + 22], [x1 - 10, top + 34], [x1 + 4, top + 45], [mx, top + 58]], '#55424a', shingles(61, 6));
  bar([[x0 - 4, top + 49, 2], [mx, top + 59, 2.4], [x1 + 4, top + 46, 2]], RIB);
  // the bowl the fire stands in, held up by three ribs
  for (const [a, b] of [[-17, -2], [15, 3], [1, 0]]) bar([[mx + a, top + 34, 2.4], [mx + a * 0.9, top + 18, 2], [mx + b * 3, top + 14, 1.2]], RIB);
  poly([[mx - 14, top + 16], [mx + 13, top + 14], [mx + 8, top + 27], [mx - 9, top + 28]], '#5c4a48', stonework(5));
  flame(mx - 1, top + 15, 27, 17); flame(mx - 8, top + 15, 13, 7); flame(mx + 7, top + 15, 17, 8);
}
/** A buttress: a great rib standing against the wall, curling over the eave. */
function buttress(x, eave, base, lean) {
  bar([[x - lean * 3, base, 7], [x - lean, eave + 40, 5.2], [x + lean * 2, eave + 4, 3.8], [x + lean * 7, eave - 14, 2.4], [x + lean * 14, eave - 22, 0.9]], RIB,
    (u, v, col) => (v % 19 === 0 ? tone(col, -0.34) : hash(u >> 1, v >> 2, 4) < 0.12 ? tone(col, -0.12) : col));
  lump(x - lean * 3, base - 3, 10, 5, '#6c5a58', null, { k: 0.12 });
}
function tallWindow(x, foot, w, h) {
  const half = w / 2;
  poly([[x - 3, foot + 2], [x - 3, foot - h + 10], [x + half, foot - h - 5], [x + w + 3, foot - h + 11], [x + w + 3, foot + 2]], FRAME);
  poly([[x, foot], [x, foot - h + 11], [x + half, foot - h], [x + w, foot - h + 12], [x + w, foot]], TEAL[2], (u, v) => (u === Math.round(x + half) || (foot - v) % 14 === 0 ? '#1d3a3e' : (u - x) < 3 && v < foot - h * 0.6 ? TEAL[4] : glassTone((v - (foot - h)) / h)), { light: 0, shade: 0, edge: '#123c42' });
  bar([[x - 4, foot + 3, 1.8], [x + w + 4, foot + 2, 1.8]], RIB);
  for (let j = 5; j < 9; j++) for (let i = 1; i < w; i++) { const c = get(x + i, foot + j); if (c) raw(x + i, foot + j, mix(c, TEAL[2], j < 7 ? 0.34 : 0.16)); }
}
function rayCenter() {
  const L = PAD, R = L + RW, B = RUP + RH, mid = L + RW / 2, eave = B - 100;
  under(L + 2, RW - 4, B);
  // ---- the aisles' low roofs, out to the corners, their back edge broken
  const back = [[L - 3, eave]];
  for (let i = 0; i <= 14; i++) { const x = L + RW * i / 14, d = Math.abs(i - 7) / 7; back.push([x + (i % 14 ? int(-7, 7) : 0), RUP + 30 + Math.round((1 - d) * -16) + int(-7, 9)]); }
  back.push([R + 3, eave]);
  poly(back, AISLE, shingles(41, 8));
  // curved rafters, and a few dormers with someone's lamp in them
  for (let x = L + 84; x < R - 70; x += int(46, 62)) {
    const s = x < mid ? -1 : 1;
    if (Math.abs(x - mid) > 60) bar([[x - s * int(12, 18), RUP + int(36, 50), 0.8], [x + s * 3, RUP + 92, 2.4], [x + s * int(6, 11), (RUP + eave) / 2 + 34, 3], [x, eave + 2, 1.8]], '#a89876', (u, v, col) => (v % 17 === 0 ? tone(col, -0.34) : col));
  }
  for (const [dx, y] of [[-205, 112], [-127, 90], [142, 96], [222, 118]]) {
    const x = Math.round(mid + dx), by = RUP + y;
    poly([[x - 17, by - 16], [x - 2, by - 34], [x + 17, by - 17], [x + 13, by + 7], [x - 13, by + 8]], STONE, clay(23));
    window_(x - 5, by + 2, 9, 22, 'slit');
    bar([[x - 22, by - 11, 2.4], [x - 2, by - 34, 2], [x + 4, by - 43, 0.8]], RIB); bar([[x + 22, by - 12, 2.4], [x - 2, by - 34, 2], [x - 8, by - 42, 0.8]], tone(RIB, -0.1));
  }
  tower(L - 2, L + 66, -2, RUP + 176); tower(R - 64, R + 2, 3, RUP + 172);
  // ---- the front wall
  poly([[L + 2, eave - 4], [R - 2, eave - 4], [R, B], [L, B]], STONE, (x, y, c) => (y > B - 17 ? stonework(8)(x, y, '#6d5a56') : clay(12)(x, y, stonework(7)(x, y, c))));
  for (let x = L - 1; x <= R + 1; x++) for (let j = 0; j < 12; j++) { const g = get(x, eave + j); if (g && (j < 8 || (x + j) % 2 === 0)) raw(x, eave + j, mix(g, '#1a0c20', 0.36)); }
  for (const side of [-1, 1]) {
    for (const d of [104, 146, 188, 230]) tallWindow(Math.round(mid + side * d - 7) + int(-2, 2), B - 24 - int(0, 3), 14, 56 + int(-3, 4) - (d > 200 ? 6 : 0));
    for (const d of [83, 167, 251, 294]) buttress(Math.round(mid + side * d), eave, B, side);
    tallWindow(Math.round(mid + side * 273 - 6), B - 25, 11, 46);
  }
  // ---- the great back
  const wing_ = s => [[mid + s * 13, RUP + 8], [mid + s * 24, RUP + 62], [mid + s * 62, RUP + 108], [mid + s * 132, RUP + 142], [mid + s * 214, RUP + 163], [mid + s * 290, eave - 100], [mid + s * 304, eave - 76], [mid + s * 268, eave - 56], [mid + s * 214, eave - 24], [mid + s * 150, eave - 3], [mid + s * 92, eave + 8], [mid + s * 40, eave + 4]];
  const shape = [...wing_(1), [mid, eave + 10], ...wing_(-1).reverse()];
  const sh = shape.map(([x, y]) => [x + 9, y + 11]);
  for (let y = RUP; y < eave + 26; y++) for (let x = L; x < R; x++) if (inPoly(sh, x, y)) { const g = get(x, y); if (g) raw(x, y, mix(g, '#160a1c', 0.34)); }
  poly(shape, DEEP, rayskin(mid), { rag: 0.1 });
  // ribs fanning out from the backbone: [from y, out to, at y]
  for (const s of [-1, 1]) {
    for (const [y0, dx, y1] of [[RUP + 118, 70, RUP + 118], [RUP + 150, 156, RUP + 157], [RUP + 182, 248, RUP + 178], [RUP + 212, 292, eave - 82], [RUP + 232, 236, eave - 42], [RUP + 248, 162, eave - 9], [RUP + 258, 84, eave + 3]]) {
      const bow = (y1 - y0) * 0.5 - 22;
      bar([[mid + s * 8, y0, 4.2], [mid + s * dx * 0.36, y0 + bow * 0.55, 3.3], [mid + s * dx * 0.7, y0 + bow, 2.3], [mid + s * dx, y1, 1]], s < 0 ? RIB : tone(RIB, -0.12), (u, v, col) => (Math.abs(u - mid) % 21 === 0 ? tone(col, -0.34) : col));
    }
    // the wings' front edge, a bone rim with soul lamps
    bar([[mid + s * 304, eave - 76, 2], [mid + s * 268, eave - 56, 3], [mid + s * 214, eave - 24, 3.4], [mid + s * 150, eave - 3, 3.6], [mid + s * 92, eave + 8, 3.6], [mid + s * 40, eave + 4, 3]], '#b8a886');
    for (const [dx, y] of [[268, eave - 52], [172, eave - 6]]) lantern(mid + s * dx - s * 3, y + 6, s);
    // pale blotches, as on a ray
    for (const [dx, y, rx] of [[118, RUP + 176, 8], [196, RUP + 196, 6], [92, RUP + 222, 5], [150, RUP + 214, 3]]) lump(mid + s * dx + int(-7, 7), y + int(-5, 5), rx, rx * 0.6, s < 0 ? '#5a8c88' : '#487a7c', rayskin(mid), { k: 0.3, light: 0.1, shade: 0.1, edge: s < 0 ? '#3c6c70' : '#305c64' });
  }
  // the backbone: from the tail to the head, each bone bigger than the last
  bar([[mid, RUP - 6, 1.5], [mid - 2, RUP + 40, 4], [mid + 1, RUP + 100, 7], [mid, eave - 30, 10]], '#9d8f72');
  for (let y = RUP + 14, k = 0; y < eave - 36; y += 9 + k * 1.1, k++) {
    const r = 4 + k * 1.05, x = mid + int(-1, 1);
    for (const s of [-1, 1]) bar([[x, y, r * 0.3], [x + s * (r + 2), y + int(-1, 2), r * 0.24], [x + s * (r + 6), y + int(2, 5), 0.8]], '#b4a584');
    lump(x, y, r * 0.78, r * 0.6 + 1, RIB, (u, v, col) => (Math.abs(u - x) < 1.5 && v < y + r * 0.3 ? tone(col, 0.25) : col), { k: 0.2 });
  }
  flame(Math.round(mid), RUP - 2, 17, 9);
  // ---- the door's great gable, standing up out of the head
  const peak = eave - 62;
  poly([[mid - 56, eave + 14], [mid, peak], [mid + 56, eave + 14], [mid + 52, B], [mid - 52, B]], tone(STONE, 0.1), clay(19));
  bar([[mid - 66, eave + 24, 5], [mid - 30, eave - 22, 4.2], [mid, peak - 1, 3.6], [mid + 14, peak - 19, 1]], RIB);
  bar([[mid + 66, eave + 24, 5], [mid + 30, eave - 22, 4.2], [mid, peak - 1, 3.6], [mid - 14, peak - 19, 1]], tone(RIB, -0.1));
  for (const [dx, h] of [[-17, 19], [-5, 29], [9, 19]]) window_(Math.round(mid + dx), eave + 2, 8, h, 'slit');
  // the horns of the head
  for (const s of [-1, 1]) bar([[mid + s * 74, eave - 16, 10], [mid + s * 88, eave + 10, 8], [mid + s * 82, eave + 34, 5], [mid + s * 66, eave + 46, 1.4]], DEEP, (x, y, c) => ((y + Math.floor(Math.abs(x - mid) / 3)) % 8 === 7 ? tone(c, -0.3) : x < mid ? tone(c, 0.1) : c));
  for (const s of [-1, 1]) bar([[mid + s * 80, eave - 20, 1.6], [mid + s * 97, eave + 9, 2], [mid + s * 89, eave + 36, 1.6], [mid + s * 67, eave + 47, 0.6]], s < 0 ? '#b8a886' : '#a4947a');
  // the door: two tall leaves inside three pointed rows of bone
  const top = B - 76;
  poly([[mid - 35, B], [mid - 35, top + 12], [mid, top - 17], [mid + 35, top + 12], [mid + 35, B]], FRAME);
  poly([[mid - 25, B], [mid - 25, top + 17], [mid, top - 3], [mid + 25, top + 17], [mid + 25, B]], '#5e4034', (x, y, c) => {
    const u = x - mid;
    if (u === 0 || u === -1) return '#1c1012';
    if (y > B - 62 && (B - y) % 22 < 3) return (x % 5 ? '#6e6874' : '#c8c0b0');
    return ((u % 7) + 7) % 7 === 0 ? tone(c, -0.42) : ((u % 7) + 7) % 7 === 1 ? tone(c, 0.14) : u < 0 ? c : tone(c, -0.1);
  });
  for (const s of [-1, 1]) {
    bar([[mid + s * 31, B, 3.4], [mid + s * 31, top + 13, 3], [mid + s * 14, top - 3, 2.6], [mid - s * 4, top - 18, 1.2]], RIB, (x, y, c) => (y % 13 === 0 ? tone(c, -0.3) : c));
    rect(mid + (s < 0 ? -8 : 4), B - 33, 4, 4, '#f0e0b0'); rect(mid + (s < 0 ? -7 : 5), B - 29, 2, 3, '#8a7c62');
    // a soul brazier each side
    const bx = Math.round(mid + s * 57);
    for (const a of [-8, 8]) bar([[bx + a, B + 1, 2], [bx, B - 14, 1.6], [bx - a, B - 25, 1.4]], RIB);
    poly([[bx - 11, B - 30], [bx + 11, B - 30], [bx + 6, B - 21], [bx - 6, B - 21]], '#5c4a48');
    flame(bx, B - 30, 21, 13); flame(bx - 6, B - 30, 10, 6); flame(bx + 6, B - 30, 12, 6);
  }
  // steps down to the clerk
  poly([[mid - 39, B - 3], [mid + 39, B - 3], [mid + 44, B + 1], [mid - 44, B + 1]], '#a08c74');
  poly([[mid - 45, B + 1], [mid + 45, B + 1], [mid + 51, B + 4], [mid - 50, B + 4]], '#7c6a5c');
}
/** The hall as painted here. It takes most of a second, so the game shows the picture of it kept in assets/art/osseon/raycenter.png (a pixel to a dot): save it again after a change up there. */
export const rayPicture = () => picture('soulreach-ray center', RW + PAD * 2, RH + RUP + LOW, rayCenter);
/** Draws the Ray Center: (hx, hy) is the corner of its box, hw by hh, and (ox, oy) the camera. */
export function rayCentre(ctx, hx, hy, hw, hh, ox, oy) { const c = stored('osseon/raycenter', 1); if (c) stamp(ctx, c, hx + hw / 2, hy + hh + LOW * 4, ox, oy); }
