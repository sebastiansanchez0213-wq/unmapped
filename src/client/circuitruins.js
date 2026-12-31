// Circuitra's big things off the board: cogs, screws, torn cable and flaked mounds in the rust; burnt heatsinks, fallen
// fans and coolers in the ash; display panes, splinters and a picture tube on the glass; magnets and coils in the black
// sand; and the pipes that fill the lakes. Sizes on the ground are in sim/circuitra.js `BIG`. 4 px a dot.

import { picture, bar, lump } from './dots.js';
import { BIG } from '../sim/circuitra.js';
import { INK, TIN, COPPER, GOLD, MINT, PALE, AMBER, resin, sheet, flake, wound, soot, print, growth, led, drift, tone, mix, hash, raw, get, rect, poly, quad, part, line, rough } from './circuitkit.js';
import { SAND, ASH, GLASS, RUST } from './circuitground.js';

const VOID = '#14122a', EMBER = ['#a85a38', '#cc7c48'];
const kept = (n, w, h, f, rag = 0.2) => picture(`circuit ruin ${n}`, w, h, () => { rough(rag); f(h - 3); rough(0); });

// ---- rust
/** A cog standing in the dune up to its axle. */
function cog(v) {
  const [w] = BIG.cog[v], R = (w >> 1) - 1, up = Math.round(R * [1.12, 1.3, 0.96][v]), n = [14, 11, 17][v];
  return kept(`cog ${v}`, w + 16, up + 14, b => {
    const cx = (w >> 1) + 6, cy = b - up + R, col = ['#9c5638', '#7c5a58', '#b06a40'][v], hub = Math.round(R * 0.24), rim = Math.round(R * 0.62), spokes = [5, 4, 6][v];
    const shape = s => (x, y) => { const dx = x - cx - s, dy = y - cy + s, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx) + v; if (y > b) return false; const t = a / 6.2832 * n, gap = t - Math.floor(t) > 0.52; if (r > (gap ? R - 6 : R)) return false; if (r > rim || r < hub + 3) return r > hub * 0.45; const k = a / 6.2832 * spokes, off = Math.abs(k - Math.round(k)) * 6.2832 / spokes * r; return off < 4; };
    const box = [cx - R - 6, cy - R - 6, cx + R + 6, b + 1];
    part(shape(5), box, tone(col, -0.36), null, { light: 0.2 });
    part(shape(0), box, col, (x, y, c) => { const r = Math.hypot(x - cx, y - cy); return Math.abs(r - rim - 3) < 1 ? tone(c, -0.3) : Math.abs(r - rim - 4.4) < 0.8 ? tone(c, 0.2) : flake(x, y, c); });
    drift(2, w + 13, b, RUST, 7, v); drift(8, (w >> 1), b, tone(RUST, 0.06), 9, v + 3);
  }, 0.06);
}
/** Screws taller than you are, driven into the ground by nobody. */
function screw(v) {
  const [w] = BIG.screw[v], tall = [40, 30, 52][v], lean = [0, 5, -4][v];
  return kept(`screw ${v}`, w + 22, tall + 14, b => {
    const cx = (w >> 1) + 11, col = ['#a8aabc', '#b87850', '#9aa2ac'][v], half = [5, 4, 6][v], yt = b - tall + 9, off = y => Math.round(lean * (b - y) / tall);
    for (let y = yt; y <= b; y++) { const j = ((y - yt) % 5 + 5) % 5, o = off(y), l = cx + o - half - (j < 2 ? 1 : 0), r = cx + o + half + (j < 2 ? 1 : 0); for (let x = l - 1; x <= r + 1; x++) { const k = (x - cx - o) + half, m = (((y - yt) * 1 + (x > cx + o ? 1 : 0)) % 5 + 5) % 5; raw(x, y, x < l || x > r ? tone(col, -0.66) : m === 4 ? tone(col, -0.46) : m === 0 ? tone(col, 0.36) : k < 2 ? tone(col, 0.18) : k > half * 1.4 ? tone(col, -0.26) : hash(x >> 1, y >> 2, v) < 0.14 ? '#b06a40' : col); } }
    const o = off(yt), a = cx + o - (w >> 1), z = cx + o + (w >> 1);
    if (v === 1) { poly([[a, yt - 3], [a + 4, yt - 8], [z - 4, yt - 8], [z, yt - 3], [z, yt + 2], [z - 4, yt + 5], [a + 4, yt + 5], [a, yt + 2]], tone(col, -0.16), flake); poly([[a, yt - 3], [a + 4, yt - 8], [z - 4, yt - 8], [z, yt - 3], [z - 4, yt], [a + 4, yt]], tone(col, 0.14)); } // a bolt with six sides
    else { quad(a, yt - 3, z - a, 6, tone(col, -0.14), (x, y, c) => (x % 3 === 0 ? tone(c, -0.26) : c)); poly([[a, yt - 3], [a + 3, yt - 7], [a + 7, yt - 9], [z - 7, yt - 9], [z - 3, yt - 7], [z, yt - 3], [z - 5, yt], [a + 5, yt]], tone(col, 0.14)); if (v) { rect(cx + o - 5, yt - 5, 11, 2, INK); rect(cx + o - 1, yt - 8, 2, 7, INK); } else rect(a + 4, yt - 5, z - a - 8, 2, INK); }
    growth(a + 1, z - 1, yt - 1, EMBER, 0.5, 9, v); drift(1, w + 20, b, RUST, 4, v + 5);
  }, 0.08);
}
/** A trunk of cable, torn across, its cores hanging out in their colours. */
function trunk(v) {
  const [w] = BIG.trunk[v], t = [15, 12][v];
  return kept(`trunk ${v}`, w + 12, t * 2 + 34, b => {
    const x0 = 6, end = x0 + Math.round(w * 0.56), y1 = b - 8 - t, col = '#4e4a68', cores = ['#d0574a', '#d8a640', '#4a78c4', '#e0dccc', '#4aa07c', '#9a5a9c'];
    for (let i = 0; i < 6; i++) { // each core, out of the tear and down to the ground
      const u = i / 5, sy = y1 - t + 5 + u * (t * 2 - 9), far = x0 + w - 6 - hash(i, v, 11) * 14 - (i % 2) * 8, low = b - 3 - (5 - i) * 2.4, top = sy - 5 + u * 6;
      bar([[end - 4, sy, 2.6], [end + (far - end) * 0.45, top, 2.6], [far - 3, low - 9, 2.4], [far, low, 2.2]], cores[(i + v * 2) % 6], (x, y, c) => ((x + y) % 11 === 0 ? tone(c, -0.18) : c)); line(far, low, far + 3, low + 1, COPPER, 1); line(far + 1, low - 1, far + 4, low - 1, GOLD); line(far, low + 1, far + 2, low + 3, '#8c5434');
    }
    bar([[x0 + t - 2, b + 2, t - 1], [x0 + w * 0.24, y1 + 3, t], [end - 7, y1, t]], col, (x, y, c) => { const m = ((x + (y >> 4)) % 9 + 9) % 9, j = y - (y1 - t); return m === 8 ? tone(c, -0.42) : m === 0 ? tone(c, 0.24) : j < 6 ? tone(c, 0.2) : j > t * 1.5 ? tone(c, -0.2) : hash(Math.floor(x / 9), v, 12) < 0.3 ? tone(c, -0.1) : c; });
    for (let y = y1 - t + 1; y < y1 + t; y++) { const n = Math.floor(hash(y >> 1, v, 13) * 6); for (let k = -3; k < n; k++) raw(end + k, y, k === n - 1 ? tone(col, -0.6) : (k + y) % 2 ? '#a8a4b4' : '#6e6a84'); } // the braid under the sheath, frayed
    print(['3KV', '12V'][v], x0 + Math.round(w * 0.24), y1 - 5, '#d8a640', 2);
    growth(x0 + 4, end - 6, y1 - t + 2, EMBER, 0.34, 6, v); for (let x = 0; x < w + 12; x++) for (let y = b + 1; y < b + 3; y++) raw(x, y, null); drift(1, Math.round(w * 0.46), b, RUST, 11, v + 7); drift(Math.round(w * 0.5), w + 4, b, RUST, 2, v + 8);
  });
}
/** Mounds of plate, laid down course on course and flaking. */
function heap(v) {
  const [w] = BIG.heap[v], rows = [7, 5][v];
  return kept(`heap ${v}`, w + 14, rows * 7 + 14, b => {
    for (let r = rows - 1; r >= 0; r--) {
      const in0 = Math.round(r * r * [0.62, 0.8][v] + hash(r, v, 14) * 5), in1 = Math.round(r * r * [0.5, 0.95][v] + hash(r, v, 15) * 5), a = 7 + in0, z = 7 + w - in1, y = b - r * 7; if (z - a < 8) continue;
      let x = a; for (let k = 0; x < z; k++) { const l = Math.min(z - x, 9 + Math.floor(hash(k, r, 16 + v) * 12)), c = ['#a85f3a', '#96523a', '#bc7446', '#8a4e3c'][Math.floor(hash(k, r, 17) * 4)]; quad(x, y - 7 - (hash(k, r, 18) < 0.2 ? 2 : 0), l, 7, c, (p, q, t) => (q === y - 6 ? tone(t, 0.2) : q === y - 2 && hash(p >> 1, r, 19) < 0.5 ? tone(t, -0.28) : hash(p >> 2, q >> 1, 20) < 0.08 ? '#d08a54' : t)); x += l; }
    }
    if (!v) { poly([[30, b], [30, b - 11], [33, b - 14], [40, b - 14], [43, b - 11], [43, b]], VOID); raw(35, b - 7, AMBER); raw(39, b - 6, AMBER); } // something lives in it
    line(w - 6, b - 8, w + 4, b - rows * 6, '#7c86a0'); line(w - 5, b - 8, w + 5, b - rows * 6, TIN); growth(10, w, b - (rows - 2) * 7, ['#5a7a5c', '#7c9c6c'], 0.3, 6, v); drift(1, w + 12, b, RUST, 4, v + 9);
  });
}

// ---- ash
/** Heatsinks, burnt out: rows of fins like standing stones. */
function fins(v) {
  const [w, d] = BIG.fins[v], tall = [36, 28, 24, 44][v], each = [8, 7, 8, 8][v];
  return kept(`fins ${v}`, w + 14, tall + d + 12, b => {
    const x0 = 7, n = Math.floor(w / each), col = ['#67637a', '#5a5c74', '#6e6470', '#5c5870'][v];
    quad(x0 - 1, b - 8, w + 2, 8, tone(col, -0.3), sheet);
    for (let i = 0; i < n; i++) {
      const h = Math.round(tall * (hash(i, v, 21) < 0.22 ? 0.45 + hash(i, v, 22) * 0.25 : 0.86 + hash(i, v, 22) * 0.16)), x = x0 + i * each, y = b - 6 - h, back = Math.min(d - 8, Math.round(h * 0.45)), gone = hash(i, v, 23) < 0.09; if (gone) continue;
      rect(x + each - 3, y + 6, 3, h, VOID);
      quad(x, y - back, each - 3, back, tone(col, 0.24), (p, q, c) => (q % 6 === 0 ? tone(c, -0.14) : c)); // its long top edge, going away from you
      quad(x, y, each - 3, h, col, (p, q, c) => { const u = (q - y) / h; return u < 0.14 ? mix(c, '#8a6a8c', 0.5) : u < 0.3 ? mix(c, '#4e6a94', 0.4) : (q * 3 + i * 7) % 19 < 2 ? tone(c, -0.2) : c; }); // blued by heat at the tip
    }
    drift(1, w + 12, b, ASH, 5, v); drift(4 + v * 9, 30 + v * 9, b, tone(ASH, 0.08), 9, v + 2);
  });
}
/** A cooling fan, off its mount and flat on its back. */
function fan(v) {
  const [w, d] = BIG.fan[v];
  return kept(`fan ${v}`, w + 14, d + 28, b => {
    const x0 = 7, D = d + 8, yt = b - 9 - D, cx = x0 + w / 2, cy = yt + D / 2, col = ['#5e5a74', '#716458'][v], R = w / 2 - 5, k = D / w * 1.06;
    quad(x0, b - 9, w, 9, tone(col, -0.34), sheet); quad(x0, yt, w, D, col, resin);
    const ring = (x, y) => { const dx = Math.abs(x + 0.5 - cx), dy = Math.abs(y + 0.5 - cy) / k; return Math.max(dx, dy, (dx + dy) * 0.74, Math.hypot(dx, dy) * 0.97); };
    for (let y = yt; y < yt + D; y++) for (let x = x0; x < x0 + w; x++) { const r = ring(x, y); if (r > R + 1) continue; if (r > R) { raw(x, y, y < cy ? tone(col, -0.5) : tone(col, 0.3)); continue; } const a = Math.atan2((y - cy) / k, x - cx), t = (a / 6.2832 * 7 + r * 0.035 + 7) % 7, i = Math.floor(t), f = t - i; if (r < 8) { raw(x, y, r > 7 ? tone(col, -0.5) : r > 6 ? tone(col, 0.34) : tone(col, 0.1)); continue; } if ((i === 2 && r > 13) || f > 0.72) raw(x, y, y - cy < -R * k + 5 ? '#0e0c20' : VOID); else raw(x, y, f < 0.1 ? tone(col, 0.44) : f < 0.36 ? tone(col, 0.2) : f > 0.62 ? tone(col, -0.3) : tone(col, 0.05)); }
    for (const [i, j] of [[4, 3], [w - 7, 3], [4, D - 6], [w - 7, D - 6]]) { rect(x0 + i, yt + j, 3, 3, VOID); rect(x0 + i, yt + j + 2, 3, 1, tone(col, 0.3)); }
    print(['80MM', 'FAN 2'][v], x0 + 9, b - 7, tone(col, 0.4)); drift(1, w + 12, b, ASH, 3, v); drift(w - 22, w + 13, b, ASH, 13, v + 4);
  });
}
/** Coolers: thin plates stacked on pipes, gone black. */
function stack(v) {
  const [w] = BIG.stack[v], n = [13, 9][v];
  return kept(`stack ${v}`, w + 14, n * 4 + 26, b => {
    const x0 = 7, yt = b - 9 - n * 4; for (const u of [0.18, 0.4, 0.62, 0.84]) { const x = x0 + Math.round(w * u) - 1; quad(x, yt - 7 - Math.round(hash(x, v, 24) * 3), 4, n * 4 + 12, '#a86a44', (p, q, c) => (p === x ? tone(c, 0.3) : c)); }
    for (let i = 0; i < n; i++) { const y = b - 11 - i * 4, s = hash(i, v, 25), a = x0 + (s < 0.2 ? 2 : 0), z = x0 + w - (s > 0.8 ? 5 : 0); rect(a, y + 2, z - a, 2, '#201d34'); quad(a - (s < 0.1 ? 3 : 0), y, z - a, 2, ['#6e6a80', '#5e5a72', '#7a7488'][Math.floor(hash(i, v, 26) * 3)]); }
    quad(x0 + 4, b - 9, w - 8, 9, '#8a5a40', sheet); poly([[x0 + 1, yt], [x0 + 7, yt - 5], [x0 + w - 2, yt - 5], [x0 + w - 1, yt]], '#8c8898', (x, y, c) => c); growth(x0 + 1, x0 + w - 1, yt + 2, ['#8e8b98', '#b4b1bc'], 0.5, 8, v); drift(1, w + 12, b, ASH, 6, v + 6);
  });
}

// ---- glass
/** Display panes, still on their feet, the top broken away. */
function pane(v) {
  const [w] = BIG.pane[v], tall = [46, 36, 40, 54][v];
  return kept(`pane ${v}`, w + 12, tall + 12, b => {
    const x0 = 6, x1 = x0 + w, y0 = b - tall, top = []; for (let i = 0; i <= 7; i++) top.push([x0 + w * i / 7, y0 + (i === 0 ? [2, 9, 0, 14][v] : hash(i, v, 27) * tall * [0.3, 0.42, 0.5, 0.34][v])]);
    const bars = ['#c8ccd4', '#c8b45c', '#58b4bc', '#58a870', '#a868a4', '#b8545c', '#4a5ab0'];
    poly([...top, [x1, b - 5], [x0, b - 5]], '#2e5070', (x, y, c) => {
      const u = (x - x0) / w, h = y - y0; let k = c;
      if (v === 0) k = u < 0.86 ? tone(bars[Math.max(0, Math.floor(u / 0.86 * 7))], hash(x >> 3, y >> 2, 28) < 0.12 ? -0.3 : -0.12) : '#25405e'; // the test card, still up
      else if (v === 1) k = h % 9 === 4 && hash(x >> 3, h, 29) > 0.25 ? '#8cf4cc' : u > 0.6 ? '#35607e' : c;
      else if (v === 2) { const s = hash(x >> 1, y >> 1, 30); k = u > 0.1 && u < 0.72 && h > 17 && h < 33 ? '#1f3654' : s < 0.24 ? '#48708e' : s > 0.8 ? '#24425f' : c; } else k = (x + y) % 26 < 5 ? '#4a7c96' : (x + y) % 26 < 8 ? '#3d6884' : c;
      return y % 3 === 0 ? tone(k, -0.1) : k;
    }, { edge: '#173048', light: 0.5 });
    if (v === 2) print('NO SIGNAL', x0 + 9, b - 20, '#8cf4cc'); if (v === 3) print('OFF', x0 + 11, b - 18, '#6a9cb4', 1);
    const cx = x0 + w * [0.62, 0.3, 0.84, 0.5][v], cy = b - tall * 0.42; for (let i = 0; i < 6; i++) { const a = i * 1.05 + v, l = 7 + hash(i, v, 31) * 13; let x = cx, y = cy; for (let j = 0; j < l; j++) { const q = get(x, y); if (q && q !== '#173048') { raw(x, y, '#d4f4f0'); if (get(x + 1, y + 1)) raw(x + 1, y + 1, '#1c3a54'); } x += Math.cos(a + (j > l / 2 ? 0.5 : 0)); y += Math.sin(a + (j > l / 2 ? 0.5 : 0)); } }
    quad(x0 - 2, b - 7, w + 4, 7, '#3c3c5c', resin); quad(x0 - 2, y0 + top[0][1] - y0 + 3, 4, b - 7 - top[0][1], '#3c3c5c'); led(x1 - 8, b - 4, v === 1 ? MINT : AMBER, 3, 1); drift(1, w + 10, b, tone(GLASS, -0.18), 2, v);
  }, 0.1);
}
/** Splinters of thick glass, standing where they fell. */
function shard(v) {
  const [w] = BIG.shard[v];
  return kept(`shard ${v}`, w + 14, 54, b => {
    const cx = (w >> 1) + 7, set = [[[-9, 9, 30, -5], [7, 10, 42, 4], [-1, 9, 22, 1]], [[-14, 9, 24, -6], [12, 9, 32, 6], [-3, 11, 46, -2], [6, 8, 18, 3]], [[-6, 8, 36, -7], [5, 9, 26, 5]]][v];
    for (const [x, k, h, l] of set) { const a = cx + x, t = [a + l, b - h]; poly([[a - k / 2, b], [a - k / 2 + l * 0.5, b - h * 0.6], t, [a + k / 2 + l * 0.5, b - h * 0.45], [a + k / 2, b]], '#58aeb4', null, { edge: '#1f5468' }); poly([[a - k / 2 + 1, b - 1], [a - k / 2 + l * 0.5 + 1, b - h * 0.6], t, [a + l * 0.5, b - h * 0.4], [a - 1, b - 1]], '#94dcd4', (p, q, c) => ((p + q) % 13 < 3 ? tone(c, 0.3) : c), { bare: true }); line(a + 1, b - 2, a + l * 0.6 + 1, b - h * 0.5, '#d8fcf4'); }
    drift(2, w + 11, b, tone(GLASS, -0.14), 3, v);
  }, 0.04);
}
/** A picture tube on its side, its gun still warm. */
function tube(v) {
  const [w] = BIG.tube[v], s = v ? 0.84 : 1;
  return kept(`tube ${v}`, w + 14, 56, b => {
    const x0 = 7, F = Math.round(40 * s), H = Math.round(37 * s), yt = b - H, X = x0 + F, c1 = '#5a5c78';
    poly([[X + Math.round(22 * s), b - 21 * s], [x0 + w - 3, b - 20 * s], [x0 + w, b - 18 * s], [x0 + w, b - 11 * s], [x0 + w - 3, b - 9 * s], [X + Math.round(22 * s), b - 8 * s]], '#7ca8ac', (x, y, c) => (x % 7 === 0 ? tone(c, -0.24) : c)); quad(x0 + w - 11, b - Math.round(17 * s), 7, 4, '#ff9a4c', null, { edge: '#8a4a34' }); // the neck, and what glows in it
    poly([[X - 5, yt + 2], [X + 8 * s, yt + 6 * s], [X + 24 * s, b - 23 * s], [X + 24 * s, b - 6 * s], [X + 8 * s, b - 1], [X - 5, b]], c1, (x, y, c) => ((x + ((y - yt) >> 3)) % 8 === 0 ? tone(c, -0.26) : y < yt + 14 ? tone(c, 0.16) : c)); quad(X + 3, yt + 12, 6, 5, '#b8545c');
    poly([[x0 + 3, yt], [X - 4, yt], [X, yt + 4], [X, b - 4], [X - 4, b], [x0 + 3, b], [x0, b - 4], [x0, yt + 4]], '#a8a898'); poly([[x0 + 6, yt + 4], [X - 7, yt + 4], [X - 4, yt + 7], [X - 4, b - 8], [X - 7, b - 5], [x0 + 6, b - 5], [x0 + 3, b - 8], [x0 + 3, yt + 7]], '#3c6464', (x, y, c) => { const i = x - x0, j = y - yt; return i + j < 20 && i + j > 14 ? '#6ea09a' : y % 4 === 0 ? tone(c, -0.14) : j > 13 && j < 25 && i > 11 && i < 28 && hash(x >> 2, y, 32) < 0.5 && y % 2 ? '#8cf4cc' : c; }, { light: 0.1 });
    growth(X - 2, X + 20, yt + 7, ['#3f9a7c', '#62c89e'], 0.5, 9, v); drift(1, w + 12, b, tone(GLASS, -0.16), 3, v);
  }, 0.12);
}

// ---- black sand
/** Iron filings that stand up along the pull of a pole. */
const fur = (x, y, w, up, salt) => { for (let i = 0; i < w; i++) { const h = 2 + Math.floor(hash(i >> 1, salt, 33) * 5), s = (i - w / 2) / w * 1.4; for (let j = 0; j < h; j++) raw(x + i + s * j, y + (up ? -j : j), j === h - 1 ? '#8c88b8' : i % 2 ? '#2c2948' : '#444068'); } };
/** Horseshoe magnets, planted on their poles. */
function shoe(v) {
  const [w] = BIG.shoe[v], tall = [46, 38][v];
  return kept(`shoe ${v}`, w + 16, tall + 16, b => {
    const cx = (w >> 1) + 8, R = w / 2, th = [14, 11][v], cy = b - tall + R * 0.86, tip = b - Math.round(tall * 0.3), col = ['#b04c5e', '#a85a44'][v];
    const shape = s => (x, y) => { const dx = Math.abs(x - cx - s), dy = (y + s - cy) / 0.86; if (y > b - 2) return false; if (dy > 0) return dx < R && dx > R - th; const r = Math.max(Math.hypot(dx, dy), (dx - dy) * 0.76); return r < R && r > R - th; };
    part(shape(4), [cx - R - 5, b - tall - 5, cx + R + 6, b], tone(col, -0.42)); part(shape(0), [cx - R - 5, b - tall - 5, cx + R + 6, b], col, (x, y, c) => { const e = Math.abs(y - tip); return y > tip ? (e < 1 ? '#5a5674' : hash(x >> 2, y >> 2, 34) < 0.2 ? '#b4bccc' : '#c8d0da') : hash(x >> 3, y >> 2, 35) < 0.22 ? tone(c, -0.12) : (y + 3) % 11 === 0 ? tone(c, -0.2) : c; });
    print('N', cx - R + (th >> 1) - 2, b - 10, '#5a5674', 1); print('S', cx + R - (th >> 1) - 1, b - 10, '#5a5674', 1); growth(cx - R + 2, cx + R - 2, b - tall + 3, ['#6b68a4', '#8a86c0'], 0.3, 5, v);
    for (const a of [cx - R - 2, cx + R - th - 1]) { fur(a, b - 3, th + 4, true, a); drift(Math.round(a) - 4, Math.round(a) + th + 8, b, '#3f3d6a', 3, a); }
  }, 0.12);
}
/** Bar magnets set on end, half red, half blue, furred with iron. */
function rod(v) {
  const [w] = BIG.rod[v], tall = [44, 32][v], l = [0, 5][v];
  return kept(`rod ${v}`, w + 20, tall + 20, b => {
    const x0 = 10, y0 = b - tall, half = b - (tall >> 1), k = (q, y) => q + Math.round(l * (b - y) / tall);
    poly([[k(x0, y0), y0], [k(x0 + 5, y0), y0 - 6], [k(x0 + w + 3, y0), y0 - 6], [k(x0 + w, y0), y0]], '#d0707c'); poly([[k(x0 + w, y0), y0], [k(x0 + w + 3, y0), y0 - 6], [x0 + w + 3, b - 5], [x0 + w, b]], '#5a3458');
    poly([[k(x0, y0), y0], [k(x0 + w, y0), y0], [x0 + w, b], [x0, b]], '#b04c5e', (x, y, c) => { const q = y < half ? c : '#4a62b0'; return Math.abs(y - half) < 1 ? '#e0dccc' : (y - y0) % 10 === 9 ? tone(q, -0.24) : hash(x >> 2, y >> 2, 36) < 0.14 ? tone(q, -0.12) : q; });
    print('N', k(x0 + (w >> 1) - 3, half - 14), half - 16, '#f0dcd0', 2); print('S', x0 + (w >> 1) - 2, half + 4, '#d8e0f0', 2); fur(k(x0 - 1, y0) + 1, y0 - 3, w + 3, true, v + 40); fur(x0 - 3, b - 2, w + 7, true, v + 41); drift(3, w + 17, b, '#3f3d6a', 3, v);
  }, 0.12);
}
/** Coils: a ring wound with copper, and a bobbin. */
function coil(v) {
  const [w, d] = BIG.coil[v];
  return kept(`coil ${v}`, w + 14, 50, b => {
    const x0 = 7;
    if (!v) {
      const cx = x0 + w / 2, D = d + 12, cy = b - 9 - D / 2, R = w / 2, k = D / w, r0 = (x, y) => { const dx = Math.abs(x + 0.5 - cx), dy = Math.abs(y + 0.5 - cy) / k; return Math.max(Math.hypot(dx, dy), (dx + dy) * 0.77); }, turn = (x, y) => { const a = Math.atan2((y - cy) / k, x - cx) / 6.2832 * 44; return ((a % 1) + 1) % 1; }, bare = (x, y) => { const a = Math.atan2((y - cy) / k, x - cx); return a > 2.2 && a < 2.75; };
      part((x, y) => { for (let j = 0; j < 9; j++) if (r0(x, y - j) < R) return true; return false; }, [x0 - 1, cy - D / 2 - 1, x0 + w + 1, b], '#8c5434', (x, y, c) => (bare(x, y) ? '#3a3654' : x % 4 === 0 ? tone(c, -0.4) : x % 4 === 1 ? tone(c, 0.2) : c));
      part((x, y) => { const r = r0(x, y); return r < R && r > R * 0.42; }, [x0 - 1, cy - D / 2 - 1, x0 + w + 1, cy + D / 2 + 1], COPPER, (x, y, c) => { const t = turn(x, y); return bare(x, y) ? '#54507a' : t < 0.2 ? tone(c, -0.42) : t < 0.5 ? tone(c, 0.28) : c; });
      for (let y = cy - D / 2; y < cy + D / 2; y++) for (let x = x0; x < x0 + w; x++) if (r0(x, y) < R * 0.42 - 1) raw(x, y, y < cy - 2 ? '#6e4030' : '#2c2948'); bar([[x0 + 5, cy + 6, 1.4], [x0 - 1, b - 5, 1.4], [x0 + 4, b, 1.4]], COPPER);
    } else {
      const flange = (y, h) => { quad(x0, y, w, h, '#4c4870', resin); }; flange(b - 7, 7); quad(x0 + 5, b - 28, w - 10, 21, COPPER, (x, y, c) => { const m = ((y + 60) % 3); const u = (x - x0 - 5) / (w - 10); const q = m === 0 ? tone(c, -0.4) : m === 1 ? tone(c, 0.22) : c; return u > 0.76 ? tone(q, -0.24) : u < 0.12 ? tone(q, 0.14) : q; });
      quad(x0, b - 32, w, 5, tone('#4c4870', -0.2)); poly([[x0, b - 32], [x0 + 5, b - 42], [x0 + w - 5, b - 42], [x0 + w, b - 32]], '#5e5a88', resin); print('100UH', x0 + 13, b - 40, '#a8a4d0'); bar([[x0 + w - 8, b - 16, 1.4], [x0 + w + 2, b - 12, 1.4], [x0 + w + 3, b - 1, 1.4]], COPPER);
    }
    growth(x0 + 4, x0 + w - 4, b - (v ? 30 : 32), ['#6b68a4', '#8a86c0'], 0.3, 4, v); drift(1, w + 12, b, SAND, 4, v);
  });
}

// ---- the lakes' pipes: out of the ground on the far bank, and over the edge
export const PIPE = [44, 14];
export const pipe = (v, f) => kept(`pipe ${v} ${f}`, 72, 66, b => { // its foot is the far edge of the water; b is 18 dots below that
  const e = b - 18, x = 44, col = ['#7c8aa0', '#a87850'][v], band = (p, q, c) => { const m = ((p % 12) + 12) % 12; return m === 0 ? tone(c, -0.42) : m === 1 ? tone(c, 0.3) : c; };
  bar([[4, e - 24, 9], [x - 6, e - 24, 9], [x, e - 20, 9], [x, e - 6, 9]], col, (p, q, c) => { const down = p > x - 9 && q > e - 22, u = down ? p - x + 9 : q - e + 33, k = u < 4 ? tone(c, 0.26) : u > 13 ? tone(c, -0.3) : u > 10 ? tone(c, -0.14) : c; return down ? k : band(p, q, k); });
  quad(x - 11, e - 9, 22, 5, tone(col, -0.14), sheet); quad(x - 13, e - 38, 5, 28, tone(col, -0.06)); for (const k of [10, 26]) { quad(k, e - 15, 5, 15, '#4a4a66'); quad(k - 2, e - 2, 9, 3, '#5e5e7c'); } // flanges and feet
  rect(x - 8, e - 4, 17, 3, VOID);
  for (let y = e - 3; y < b - 1; y++) for (let i = -7; i < 8; i++) { const s = ((y - f * 4 + i * 5) % 12 + 12) % 12; raw(x + i + (hash(y >> 2, i > 0 ? 1 : 2, 37) < 0.3 && Math.abs(i) > 5 ? (i > 0 ? -1 : 1) : 0), y, Math.abs(i) === 7 ? '#2a9fbe' : s < 3 ? '#c4fcf4' : s < 6 ? '#7ce0e4' : '#4cc4d4'); } // what comes out of it
  for (let i = -11; i < 12; i++) { const h = hash(i + f * 31, 5, 38) * 4; for (let j = 0; j < h; j++) raw(x + i, b - 1 - j, '#e4fcf8'); }
  growth(6, x + 6, e - 32, ['#3f9a7c', '#62c89e'], 0.4, 8, v); growth(x - 8, x + 8, e - 5, ['#dfe6d8', '#ffffff'], 0.6, 4, v + 2);
});

export const RUINS = { cog, screw, trunk, heap, fins, fan, stack, pane, shard, tube, shoe, rod, coil };
