// Corona's animals, 3 pixels a dot: wheels of rib, needles that swim in the air, bulbs that circle nothing, pods sunk to
// the lip in the ground. Each has colours that stand out in the country it lives in. Pictures only, painted once each.

import * as K from './dots.js';

const { tone, hash, dot, rect, line, poly, quad, lump, bar, part, picture } = K;
const W = 48, H = 50, X = 24, B = 46, BONE = '#ecd6bc', TAU = Math.PI * 2;
const cutR = (dx, dy) => Math.max(Math.abs(dx), Math.abs(dy), (Math.abs(dx) + Math.abs(dy)) * 0.73); // round, with the corners cut
const turn = (dx, dy, n, ph) => { const a = ((Math.atan2(dy, dx) / TAU + 1) * n + ph) % 1; return a < 0 ? a + 1 : a; };
const worn = (x, y, c) => { const h = hash(x >> 1, y >> 1, 401); return h < 0.16 ? tone(c, -0.1) : h > 0.88 ? tone(c, 0.1) : c; };
const bulb = (x, y, r, c, core) => lump(x, y, r, r, c, (q, s, k) => (cutR(q - x, s - y) < r * 0.5 ? core : k), { rag: 0, n: 3.4, k: 0.02 });
/** A wheel: rim from r0 to r1, cut into n pieces, turned by ph (0 to 1 is one piece). */
const rim = (cx, cy, r0, r1, n, ph, c, gap = 0.16) => part((x, y) => { const e = cutR(x - cx, y - cy); return e <= r1 && e >= r0; }, [cx - r1, cy - r1, cx + r1, cy + r1], c, (x, y, k) => { const a = turn(x + 0.5 - cx, y + 0.5 - cy, n, ph); return a < gap ? tone(k, -0.5) : a < gap + 0.14 ? tone(k, 0.24) : worn(x, y, k); }, { rag: 0 });

const DRAW = {
  0: (f, done) => { // RIBROLLER: a hoop of ribs with a wet red hub
    const y = B - 15, p = f / 4; for (let i = 0; i < 8; i++) { const a = (i - p) / 8 * TAU + 0.1, u = Math.cos(a), v = Math.sin(a), s = 1 / Math.max(Math.abs(u), Math.abs(v), (Math.abs(u) + Math.abs(v)) * 0.73); if (y + v * s * 16 < B + 1) quad(X + u * s * 15 - 1.5, y + v * s * 15 - 1.5, 3, 3, '#c89a80', null, { rag: 0 }); }
    for (let i = 0; i < 4; i++) { const a = (i * 2 - p) / 8 * TAU; bar([[X, y, 1.6], [X + Math.cos(a) * 11, y + Math.sin(a) * 11, 1]], '#a82c40', null, { rag: 0 }); } rim(X, y, 9.6, 14, 8, p, BONE);
    lump(X, y, 5.4, 5.4, '#c83a4c', worn, { rag: 0, n: 2.8, k: 0.03 }); rect(X - 2, y - 1, 5, 2, '#4a0c24'); rect(X - 3, y - 4, 2, 1, '#ffb0a8');
  },
  3: f => { // CRESTWHEEL: the wheel turns, the crest never does
    const y = B - 13, p = f / 4; for (const [a, h] of [[-9, 13], [-5, 18], [0, 21], [5, 18], [9, 12]]) { poly([[X + a * 0.5 - 2, y - 8], [X + a * 0.5 + 2, y - 8], [X + a * 1.5 + 1, y - 8 - h], [X + a * 1.5 - 1, y - 8 - h]], a % 2 ? '#e8843c' : '#d86a34', null, { rag: 0 }); dot(X + a * 1.5, y - 9 - h, '#ffe0a0'); }
    lump(X, y, 12.6, 12.6, '#54529c', (q, r, k) => { const e = cutR(q + 0.5 - X, r + 0.5 - y), a = turn(q + 0.5 - X, r + 0.5 - y, 6, p); return e > 9.4 ? (a < 0.2 ? tone(k, -0.5) : tone(k, 0.18)) : e > 8.4 ? tone(k, -0.4) : a < 0.24 ? '#8a86d0' : worn(q, r, k); }, { rag: 0, n: 2.7, k: 0.01 });
    quad(X - 3, y - 12, 6, 13, '#e0b48c', worn, { rag: 0 }); rect(X - 1, y - 2, 2, 2, '#4a2a2c');
  },
  4: f => { // NEEDLEFIN: a bone needle with a skin vane wound round it, screwing itself through the air
    const y = B - 22 - (f === 1 ? 1 : 0), ph = f * Math.PI / 2;
    const th = x => (x - X) * 0.46 - ph, wide = x => 3.5 + 7.5 * Math.sin(Math.max(0, Math.min(1, (x - (X - 17)) / 27)) * 2.6 + 0.25);
    const vane = front => part((x, r) => { if (x < X - 17 || x > X + 10 || (Math.cos(th(x)) > 0) !== front) return false; const e = Math.sin(th(x)) * wide(x), v = r - y; return e > 0 ? v >= -1 && v <= e + 1 : v <= 1 && v >= e - 1; }, [X - 18, y - 12, X + 11, y + 12], front ? '#8aaed6' : '#3a4674',
      (q, r, k) => (Math.floor(q + Math.abs(r - y) * 0.5 + 400) % 4 === 0 ? tone(k, -0.28) : Math.abs(r - y) > Math.abs(Math.sin(th(q)) * wide(q)) - 1 ? tone(k, 0.3) : k), { rag: 0 });
    for (const [d, l, s] of [[-2, 8, 1], [0, 5, -1], [2, 6, 1]]) { let px = X - 15, py = y + d * 0.5; for (let i = 1; i <= l; i += 2) { const nx = X - 15 - i, ny = y + d + Math.round(Math.sin(i * 0.8 + ph) * s * 1.6); line(px, py, nx, ny, i > l - 3 ? '#8aaed6' : '#4e6298'); px = nx; py = ny; } }
    vane(false);
    bar([[X - 17, y, 1], [X - 6, y, 1.8], [X + 8, y, 2.4]], '#4e6298', (q, r, k) => (q % 4 === 0 ? tone(k, -0.34) : k), { rag: 0 });
    vane(true);
    lump(X + 9, y, 3.4, 3.8, '#6a3c74', worn, { rag: 0, n: 2.4, k: 0.1, ph: 1 }); bar([[X + 10, y, 1.4], [X + 17, y + 0.4, 0.9], [X + 23, y + 1, 0.5]], BONE, null, { rag: 0 }); dot(X + 14, y - 2, BONE); dot(X + 15, y - 3, BONE);
  },
  6: (f, done) => orrery(f, done ? 1 : 2, '#f0b844', '#fff0b0', '#d8c4e8'),
  7: f => { // IRISPOD: shut like a fist, or open to the ring
    const open = f % 2, y = B - 7; lump(X, B - 3, 17, 5, '#4c2c6c', worn, { rag: 0.2 }); if (!open) { poly([[X - 12, B - 2], [X - 13, B - 11], [X - 7, B - 20], [X, B - 23], [X + 7, B - 20], [X + 13, B - 11], [X + 12, B - 2]], '#d04c84', (q, r, k) => { const s = Math.round((q - X) * (1 + (B - r) * 0.012)) + 400; return s % 6 === 4 ? tone(k, -0.4) : s % 6 === 5 ? tone(k, 0.24) : worn(q, r, k); }, { rag: 0 }); rect(X - 1, B - 22, 3, 2, '#ffc850'); return; }
    for (const [a, e, w, h] of [[-15, -8, 8, 6], [15, -8, 8, 6], [-9, -17, 7, 7], [9, -17, 7, 7], [0, -20, 7, 7], [-10, -1, 8, 5], [10, -1, 8, 5]]) lump(X + a, y + e + 4, w, h, e < -10 ? '#b83a74' : '#d85890', (q, r, k) => ((q + r + 400) % 5 === 0 ? tone(k, -0.16) : k), { rag: 0, n: 2.6, k: 0.03 });
    lump(X, y - 3, 10, 8, '#f0a83c', (q, r) => { const e = cutR((q - X) * 0.8, r - y + 3); return e < 2.4 ? '#2a0c2c' : e < 3.4 ? '#8c3020' : Math.floor(e * 1.2) % 2 ? '#ffd070' : '#e8903c'; }, { rag: 0, n: 2.6, k: 0.02 });
  },
  8: f => { // SKITTERLEG: a small slab a long way up
    const y = B - 23 - (f % 2) * 2, s = f % 2 ? 1 : -1; for (const [i, a] of [-16, -9, -3, 4, 10, 17].entries()) { const k = i % 2 ? s : -s, kx = X + a * 0.75, ky = y - 5 + Math.abs(a) * 0.16, ex = X + a + k * 2, c = i % 2 ? '#e8a8b8' : '#c87898'; for (const o of [1, 0]) { line(X + a * 0.35, y + 1 + o, kx, ky + o, o ? '#4a1c3c' : c, 2); line(kx, ky + o, ex + o, B - (k > 0 ? 2 : 0), o ? '#4a1c3c' : c, o ? 1 : 2); } rect(kx - 1, ky - 1, 3, 3, '#fff0f0'); }
    poly([[X - 10, y + 3], [X - 9, y - 3], [X - 3, y - 6], [X + 6, y - 5], [X + 11, y - 1], [X + 9, y + 4], [X, y + 5]], '#f0c4c8', (q, r, k) => ((q + 400) % 4 === 0 ? tone(k, -0.24) : k), { rag: 0 }); rect(X - 6, y - 5, 9, 1, '#fff6f0');
  },
  9: f => { // STALKCOIL: a spring with a bud on the end
    const n = 5, g = f % 2 ? 6.4 : 4.4; lump(X, B - 2, 9, 3.4, '#8c3c2c', worn, { rag: 0 }); for (let i = 0; i < n; i++) { const y = B - 4 - i * g, d = i % 2 ? 1 : -1; bar([[X - d * 7, y, 2], [X + d * 7, y - g + 1, 2]], ['#e8803c', '#f0984c'][i % 2], (q, r, k) => ((q + 400) % 5 === 0 ? tone(k, -0.24) : k), { rag: 0 }); }
    const y = B - 6 - n * g; poly([[X - 5, y + 2], [X - 6, y - 4], [X, y - 10], [X + 6, y - 4], [X + 5, y + 2]], '#d83c50', (q, r, k) => ((q - X + 400) % 4 === 2 ? tone(k, -0.32) : k), { rag: 0 }); rect(X - 1, y - 9, 2, 3, '#ffe0a0');
  },
  10: (f, done) => orrery(f, done ? 2 : 3, '#ffc454', '#fff8d0', '#8a7ab8', true),
  11: f => { // SPIRAL SENTINEL: a tower of shell, sunk to its shoulders
    const open = f % 2; lump(X, B - 2, 17, 4.4, '#54486c', worn, { rag: 0.2 }); poly([[X - 14, B - 2], [X - 11, B - 14], [X - 8, B - 26], [X - 3, B - 38], [X + 2, B - 40], [X + 6, B - 32], [X + 10, B - 17], [X + 14, B - 2]], '#c8bce8', (q, r, k) => { const m = Math.floor(r + (q - X) * 0.45 + 400) % 8; return m === 0 ? tone(k, -0.5) : m === 1 ? tone(k, 0.4) : m > 5 ? tone(k, -0.16) : worn(q, r, k); }, { rag: 0 });
    if (open) { poly([[X - 5, B - 11], [X - 1, B - 19], [X + 5, B - 17], [X + 6, B - 10], [X + 1, B - 7]], '#ffcf5c', (q, r, k) => (cutR(q - X, r - B + 13) < 3 ? '#fff6cc' : k), { rag: 0 }); } else line(X - 5, B - 12, X + 6, B - 16, '#4a3c78', 2);
  },
};
function orrery(f, n, c, core, arm, lamps = false) { // bulbs going round and round a small bone
  const y = B - 25, list = []; for (let i = 0; i < n; i++) { const a = (f / 8 + i / n) * TAU; list.push([Math.cos(a) * 17, Math.sin(a) * 6 + (lamps ? 3 : 0), Math.sin(a)]); } list.sort((a, b) => a[2] - b[2]);
  const one = ([a, e]) => { line(X, y + 1, X + a, y + e - (lamps ? 6 : 0) + 1, '#2c1a3c'); line(X, y, X + a, y + e - (lamps ? 6 : 0), arm); if (lamps) { quad(X + a - 3.5, y + e - 5, 7, 9, c, (q, r, k) => (Math.abs(q - X - a) < 2 && r > y + e - 3 && r < y + e + 2 ? core : k), { rag: 0 }); quad(X + a - 4.5, y + e - 7, 9, 2, '#5c4a88', null, { rag: 0 }); } else bulb(X + a, y + e, 5.4, c, core); };
  list.filter(l => l[2] < 0).forEach(one); for (let j = 0; j < 11; j++) dot(X + Math.round(Math.sin(j * 0.7 + f * 0.8) * 1.6), y + 5 + j, j % 3 ? arm : tone(arm, -0.4)); poly([[X - 4, y + 5], [X - 5, y - 2], [X, y - 8], [X + 5, y - 2], [X + 4, y + 5]], BONE, (q, r, k) => ((r + 400) % 4 === 0 ? tone(k, -0.26) : k), { rag: 0 }); list.filter(l => l[2] >= 0).forEach(one);
}
/** How wide each one's shadow is, in dots of the ground. */
export const WIDE = { 0: 16, 3: 15, 4: 18, 6: 14, 7: 0, 8: 20, 9: 11, 10: 14, 11: 0 };
/** Species `sp` as it is now: which way its wheel stands, whether it is open, how far round its bulbs are. */
export function beast(c, clock) {
  const f = c.sp === 0 || c.sp === 3 ? (((Math.floor((c.x + c.y * 0.6) / 7) * (c.left ? -1 : 1)) % 4) + 4) % 4 : c.sp === 4 ? Math.floor(clock / 7) % 4 : c.sp === 6 || c.sp === 10 ? Math.floor(clock / (c.hop > 0 ? 4 : 9)) % 8 : c.anim ? 1 : 0, done = (c.sp === 6 || c.sp === 10) && c.done ? 1 : 0;
  return picture(`corona beast ${c.sp} ${f} ${done}`, W, H, () => DRAW[c.sp]?.(f, done));
}
// ---- the veinstrider: plated from end to end, as wide as you are tall, on legs that never stop
const HUES = [['#d85c40', '#8c2832', '#f2caa2'], ['#c45cb4', '#642c7c', '#ffc8e4'], ['#e8caa8', '#a0605c', '#8a86bc'], ['#b6b250', '#5e5c36', '#a488c8']], TURNS = 32;
/** One plate of it (0 the head, 1 the back, 2 the tail), pointing along `a`, in a country's colour, on one foot or the other. */
export function plate(kind, a, hue, step) {
  const q = ((Math.round(a / TAU * TURNS) % TURNS) + TURNS) % TURNS;
  return picture(`corona strider ${kind} ${q} ${hue} ${step}`, 52, 52, () => {
    const cs = Math.cos(q / TURNS * TAU), sn = Math.sin(q / TURNS * TAU), [c, dark, trim] = HUES[hue], at = (u, v) => [26 + u * cs - v * sn, 26 + u * sn + v * cs], turned = f => (x, y) => { const dx = x - 26, dy = y - 26; return f(dx * cs + dy * sn, dy * cs - dx * sn); };
    for (const s of [-1, 1]) for (const [i, u] of (kind === 2 ? [3] : [-4, 4]).entries()) { const k = (i + step + (s > 0 ? 1 : 0)) % 2 ? 3 : -3, [x0, y0] = at(u, s * 7), [x1, y1] = at(u + k * 0.5, s * 13), [x2, y2] = at(u + k, s * 18); bar([[x0, y0, 1.5], [x1, y1, 1.3], [x2, y2, 0.8]], dark, null, { rag: 0 }); }
    if (kind === 0) for (const s of [-1, 1]) { const p = [[9, 4], [17, 8 + step], [22, 6 + step * 2]].map(([u, v]) => at(u, v * s)); bar(p.map(([x, y], i) => [x, y, 1.1 - i * 0.3]), trim, null, { rag: 0 }); }
    if (kind === 2) for (const s of [-1, 1]) { const p = [[-8, 2], [-18, 5]].map(([u, v]) => at(u, v * s)); bar(p.map(([x, y], i) => [x, y, 1.4 - i * 0.8]), trim, null, { rag: 0 }); }
    const wide = u => (kind === 0 ? (u > 2 ? 10 - (u - 2) * 0.55 : 10) : kind === 2 ? 10 - (9 - u) * 0.42 : 10) - (u > 5 && kind ? (u - 5) * 0.5 : 0), from = kind === 2 ? -12 : -9, to = kind === 0 ? 13 : 9;
    part(turned((u, v) => u > from && u < to && Math.abs(v) < wide(u)), [6, 6, 46, 46], c, (x, y, k) => turned((u, v) => {
      const e = Math.abs(v) / wide(u); if (u < from + 2.6) return tone(k, -0.42); if (u < from + 4.4 && kind) return tone(trim, -0.06); if (Math.abs(v) < 1.6) return u % 5 < 1 && u > 0 ? tone(trim, -0.3) : trim;
      if (e > 0.5 && e < 0.62) return tone(k, -0.3); if (kind === 0 && u > 5 && e > 0.62) return dark; return Math.abs((u + 40) % 6) < 1 && e > 0.62 ? tone(k, -0.2) : worn(x, y, k);
    })(x + 0.5, y + 0.5), { rag: 0, light: 0.34, shade: 0.4 });
  });
}
/** The pacemaker: a knot of nerve with the spark in it, at rest or on the beat. */
export const spark = on => picture(`corona spark ${on}`, 44, 36, () => {
  const x = 22, y = 18, r = on ? 9 : 7; for (const [a, l, w] of [[-2.7, 19, 6], [-2, 15, -4], [-1.1, 15, 5], [-0.3, 19, -5], [0.5, 18, 5], [1.3, 14, -4], [2.2, 15, 4], [2.9, 19, -4]]) { const c = Math.cos(a), s = Math.sin(a) * 0.8; bar([[x, y, 2.4], [x + c * l * 0.55 - s * w * 0.5, y + s * l * 0.55 + c * w * 0.5, 1.4], [x + c * l, y + s * l, 0.7]], '#f0c89c', (q, e, k) => ((q + e + 400) % 5 === 0 ? tone(k, -0.26) : k), { rag: 0 }); rect(x + c * l - 1, y + s * l - 1, 2, 2, on ? '#fff8d8' : '#ffb060'); }
  lump(x, y, r + 1, r, '#e8784a', (q, e, k) => { const d = cutR(q - x, e - y); return d < r * 0.4 ? '#fffbe8' : d < r * 0.66 ? '#ffe08c' : Math.floor(q * 0.6 + e + 400) % 4 === 0 ? tone(k, -0.3) : on ? '#ffa850' : k; }, { rag: 0, n: 3, k: 0.05 });
});
// ---- in the blood: cold colours, so that you see them coming (0 the rimjaw, 1 the star, 2 the siphon, 3 the leviathan); all swim to the right
const SWIM = [
  [54, 34, f => { // a ring of teeth with a tail
    const y = 17, w = f ? 1 : -1; bar([[32, y, 6], [22, y + 3 * w, 4.6], [12, y - 3 * w, 2.8], [3, y + 2 * w, 1]], '#3f7c8c', (q, r, k) => ((q + 400) % 5 === 0 ? tone(k, -0.36) : k), { rag: 0 }); for (const s of [-1, 1]) poly([[26, y + s * 4], [18, y + s * 11 + w], [31, y + s * 6]], '#6cb0b4', null, { rag: 0 });
    lump(38, y, 11, 12, '#4a92a0', worn, { rag: 0, n: 2.6, k: 0.03 }); lump(41, y, 7, 8.4, '#1c0a1c', null, { rag: 0, n: 2.6, k: 0 }); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, e = f ? 5 : 6; rect(41 + Math.cos(a) * e - 1, y + Math.sin(a) * (e + 1) - 1, 2, 2, '#f4e8d0'); }
  }],
  [44, 42, f => { // the drift star: a holed husk with loose barbs, a pale grain knocking about inside it
    const s = f ? 1 : -1, spur = (pts, c) => bar(pts, c, (q, r, e) => ((q + r * 2 + 400) % 6 === 0 ? tone(e, -0.3) : e), { rag: 0 });
    spur([[20, 16, 2.6], [13, 9 - s, 1.8], [12 + s * 2, 2, 1.1], [17 + s * 2, 3, 0.5]], '#9c82e0');
    spur([[28, 20, 3], [36, 17 + s, 2], [42, 21 + s * 2, 1.2], [39, 25 + s * 2, 0.5]], '#8468cc');
    spur([[18, 25, 2.8], [13, 32 + s, 2], [5, 33 - s, 1.2], [4, 29 - s, 0.5]], '#7c62c4');
    spur([[25, 27, 2], [27 + s * 2, 35, 1.3], [24 + s * 3, 40, 0.5]], '#6c52ac');
    const holes = [[18, 17, 3.6, 3.2], [27, 23, 4.8, 4.4], [19, 26, 2.4, 2.2]], body = [[13, 17], [15, 11], [22, 9], [25, 13], [31, 13], [33, 19], [35, 25], [30, 31], [22, 30], [17, 32], [12, 27], [15, 22]];
    part((x, y) => K.inPoly(body, x, y) && !holes.some(([a, b, rx, ry]) => ((x - a) / rx) ** 2 + ((y - b) / ry) ** 2 < 1), [12, 9, 35, 32], '#8f74d4', (q, r, e) => ((q * 3 + r * 5 + 400) % 11 === 0 ? tone(e, 0.34) : worn(q, r, e)), { rag: 0 });
    line(26, 19, 27 + s, 22, '#5a3c94'); lump(27 + s * 1.4, 23 - s * 0.8, 2.6, 2.2, '#e8d8ff', null, { rag: 0, n: 2.4, k: 0.14, ph: f * 2 });
    for (const [a, b] of [[23, 11], [32, 17], [14, 24], [24, 29]]) { dot(a, b, '#d8c4ff'); dot(a + 1, b, '#b8a0ec'); }
  }],
  [42, 24, f => { // a small bell that drinks
    for (const [i, d] of [-5, -2, 2, 5].entries()) { let px = 20, py = 12 + d; for (let k = 1; k < 5; k++) { const nx = 20 - k * 4, ny = 12 + d * (1 + k * 0.1) + ((k + i + f) % 2 ? 2 : -2); line(px, py + 1, nx, ny + 1, '#4a3a18'); line(px, py, nx, ny, '#e0c878'); px = nx; py = ny; } }
    poly([[18, 4], [28, 5], [32, 9], [32, 15], [28, 19], [18, 20]], '#d8b44c', (q, r, k) => ((r + 400) % 4 === 0 ? tone(k, -0.26) : k), { rag: 0 }); bar([[31, 12, 2], [36, 12, 1.6], [40, 12 + (f ? 1 : -1), 1.2]], '#f0dca0', null, { rag: 0 }); rect(22, 6, 4, 2, '#fff4c8');
  }],
  [112, 50, f => { // as long as a street is wide: lopsided open bells strung on a keel of bone, rowing with hooked paddles
    const w = f ? 2 : -2, hide = (q, r, k) => ((q + Math.floor((r + 400) / 5) * 4 + 400) % 13 === 0 || (r + 400) % 6 === 0 ? tone(k, -0.22) : worn(q, r, k));
    for (const [pts, c] of [[[[22, 25, 2.4], [12, 19 + w, 1.6], [3, 21 - w, 0.8]], '#5468a8'], [[[22, 29, 2.6], [13, 33 - w, 1.8], [6, 32 + w, 1.2], [2, 36 + w, 0.6]], '#46569a'], [[[24, 31, 1.6], [18, 40 + w, 1], [10, 41 - w, 0.5]], '#7a8cb0']]) bar(pts, c, null, { rag: 0 });
    for (const [x, y, s, len] of [[35, 34, 1, 11], [55, 37, -1, 9], [76, 39, 1, 8]]) bar([[x, y - 4, 2.6], [x - 5 + s * w, y + len * 0.55, 1.6], [x - 11 + s * w * 2, y + len * 0.7, 2.4], [x - 15 + s * w * 2, y + len * 0.45, 0.7]], '#7486bc', (q, r, k) => ((q + 400) % 4 === 0 ? tone(k, -0.26) : k), { rag: 0 });
    bar([[18, 28, 2], [40, 36, 2.4], [70, 39, 2.4], [96, 37, 1.4]], '#b4c4d8', (q, r, k) => (q % 6 === 0 ? tone(k, -0.45) : k), { rag: 0 });
    const bell = (pts, c) => poly(pts, c, hide, { rag: 0.12, shade: 0.4 });
    // the front bell, open: its dark inside and the pale hair in it
    bell([[60, 19], [70, 12], [82, 13], [92, 7 + w], [103, 5 + w], [99, 14], [106, 18], [101, 24], [108, 33], [103, 43 - w], [92, 38], [78, 39], [66, 34]], '#3a4c88');
    poly([[93, 13 + w], [99, 16], [96, 24], [101, 33], [97, 38 - w], [90, 33], [88, 22]], '#140c28', null, { rag: 0.1, light: 0, shade: 0, edge: '#a8b8dc' });
    for (let i = 0; i < 6; i++) { const y0 = 16 + i * 3.4, x0 = 91 + (i % 3), l = 5 + (i * 3) % 5; line(x0, y0, x0 + l, y0 + 2 + (i % 2 ? w * 0.5 : -w * 0.3), i % 2 ? '#e8d8b0' : '#a89878'); }
    // the bells behind it
    bell([[44, 23], [50, 17], [57, 17], [64, 9 - w], [69, 13], [66, 20], [72, 27], [67, 36 + w], [59, 34], [48, 34]], '#47599a');
    bell([[25, 21], [31, 16], [36, 9], [44, 4 + w], [47, 10], [53, 9 + w], [50, 18], [55, 27], [49, 34], [53, 42 + w], [41, 39], [32, 34], [26, 31]], '#34427c');
    bell([[15, 24], [20, 20], [30, 15 - w], [29, 22], [35, 25], [31, 30], [34, 36 + w], [23, 33], [16, 30]], '#5468a8');
    for (const pts of [[[64, 10 - w], [68, 14], [66, 20], [71, 27], [67, 35 + w]], [[46, 6 + w], [50, 10], [49, 18], [54, 27], [49, 34], [52, 41 + w]], [[30, 16 - w], [29, 22], [34, 26], [31, 30], [33, 35 + w]]]) for (let i = 1; i < pts.length; i++) line(...pts[i - 1], ...pts[i], '#94a8d8');
    for (const [a, b, l, h] of [[76, 17, -5, 8], [57, 19, -3, 5], [39, 17, -6, 7]]) bar([[a, b, 1.6], [a + l * 0.5, b - h * 0.8 + w * 0.5, 1], [a + l, b - h + w, 0.5]], BONE, null, { rag: 0 });
    for (const [a, b] of [[39, 24], [43, 28], [58, 23], [74, 27], [79, 22], [82, 30]]) { rect(a, b, 3, 2, '#8cf0e8'); dot(a, b, '#e0fff8'); }
  }],
];
export const swimmer = (type, f) => picture(`corona swim ${type} ${f}`, SWIM[type][0], SWIM[type][1], () => SWIM[type][2](f));
