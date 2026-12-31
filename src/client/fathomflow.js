// Moving water you can see, and how the people of Fathom hang in it: streams over the roofs, the Race, the cold wind out
// of the trench, and bodies that sway and flick while they hover. Drawing only.

import { hash } from './dots.js';
import * as F from '../sim/fathom.js';
import { person, lit } from './fathomfolk.js';

const L = F.Lay, W = F.Water, FEET = L.FEET, flo = Math.floor, snap = v => Math.round(v / 4) * 4;

// ---- streaks along a line
const lines = new Map();
function sampled(path) { let s = lines.get(path); if (s) return s; s = []; const n = L.lengths(path).at(-1); for (let d = 0; d < n; d += 12) { const [x, y] = L.along(path, d), [a, b] = L.along(path, Math.min(n, d + 12)), h = Math.hypot(a - x, b - y) || 1; s.push([x, y, (a - x) / h, (b - y) / h]); } for (let i = s.length - 2; i > 0; i--) if (!(Math.abs(s[i][2]) + Math.abs(s[i][3]))) s[i] = s[i - 1]; lines.set(path, s); return s; }
const LANES = [[-44, 330, 0], [-15, 410, 130], [14, 370, 20], [43, 350, 95]], ribbons = new Map(), WIDE = W.STREAM - 4;
/** The body of the streams that run now: a pale band with a bright, broken rim, one square of 128 dots at a time (null where there is none). */
function ribbon(ws, i, j) {
  const on = L.STREAMS.map(s => !s.on || !!s.on(ws)), key = `${i},${j},${on.map(Number).join('')}`; let c = ribbons.get(key); if (c !== undefined) return c; const X = i * 512, Y = j * 512 + FEET, segs = [];
  L.STREAMS.forEach((s, n) => { if (on[n]) for (let k = 1; k < s.p.length; k++) { const [a, b] = s.p[k - 1], [e, f] = s.p[k]; if (Math.max(a, e) > X - 90 && Math.min(a, e) < X + 602 && Math.max(b, f) > Y - 90 && Math.min(b, f) < Y + 602) segs.push([a, b, e - a, f - b, (e - a) ** 2 + (f - b) ** 2]); } }); if (ribbons.size > 60) ribbons.delete(ribbons.keys().next().value);
  if (!segs.length) { ribbons.set(key, null); return null; } c = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }); const q = c.getContext('2d'), im = q.createImageData(128, 128);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const px = X + x * 4 + 2, py = Y + y * 4 + 2; let d = 1e9; for (const [a, b, u, v, n] of segs) { const k = Math.max(0, Math.min(1, ((px - a) * u + (py - b) * v) / n)); d = Math.min(d, Math.hypot(px - a - u * k, py - b - v * k)); } const gx = i * 128 + x, gy = j * 128 + y; d += (hash(gx >> 2, gy >> 2, 87) - 0.5) * 7; if (d > WIDE) continue; const rim = d > WIDE - 7; im.data.set(rim ? [150, 208, 255, hash(gx >> 3, gy >> 3, 88) < 0.3 ? 60 : 120] : d > 26 ? [70, 146, 246, 62] : [96, 172, 255, 84], (y * 128 + x) * 4); }
  q.putImageData(im, 0, 0); ribbons.set(key, c); return c;
}
/** The crests that run down a stream, each bent forward like a small wave. */
function crests(ctx, q, lo, hi, cx, cy, t) {
  for (let k = flo((lo - t * 0.55 % 15) / 15) - 1; ; k++) { const at = k * 15 + t * 0.55 % 15; if (at > hi + 6) return; if (at < 2 || at > q.length - 3) continue; const i = flo(at), e = q[i], f = q[i + 1], u = at - i, X = e[0] + (f[0] - e[0]) * u, Y = e[1] + (f[1] - e[1]) * u - FEET;
    for (let o = -44; o <= 44; o += 4) { const b = 15 - o * o * 0.016, x = snap(X + e[2] * b - e[3] * o) - cx, y = snap(Y + e[3] * b + e[2] * o) - cy; if (x < -8 || x > 960 || y < -8 || y > 640) continue; const m = Math.abs(o); ctx.fillStyle = m < 18 ? '#e6f5ff' : m < 34 ? '#a4d4ff' : '#62a8f4'; ctx.fillRect(x, y, 4, 4); if (m < 30) { ctx.fillStyle = 'rgba(120,190,255,0.5)'; ctx.fillRect(snap(X + e[2] * (b - 6) - e[3] * o) - cx, snap(Y + e[3] * (b - 6) + e[2] * o) - cy, 4, 4); } } }
}
/** The streams that take you along: a band over the roofs, crests that run, and a few long streaks. */
export function streams(ctx, ws, cx, cy, t) {
  ctx.imageSmoothingEnabled = false; for (let j = flo(cy / 512); j * 512 < cy + 640; j++) for (let i = flo(cx / 512); i * 512 < cx + 960; i++) { const c = ribbon(ws, i, j); if (c) ctx.drawImage(c, i * 512 - cx, j * 512 - cy, 512, 512); }
  for (const s of L.STREAMS) { if (s.on && !s.on(ws)) continue; const q = sampled(s.p), n = q.length; let lo = -1, hi = -1; for (let i = 0; i < n; i += 4) if (q[i][0] > cx - 90 && q[i][0] < cx + 1050 && q[i][1] > cy - 90 && q[i][1] < cy + 730) { if (lo < 0) lo = i; hi = i; } if (lo < 0) continue; crests(ctx, q, lo, hi, cx, cy, t);
    for (const [o, gap, from] of LANES) { const g = gap / 12, first = ((t * 0.5 + from / 12) % g), k0 = Math.max(0, flo((lo - first) / g)); for (let k = k0; k * g + first < hi + 10; k++) { const head = flo(k * g + first), len = 4 + flo(hash(k, from, 81) * 5); for (let j = 0; j < len; j++) { const e = q[head - j]; if (!e) continue; const w = Math.sin((head - j) * 0.4 + from) * 3, x = snap(e[0] - e[3] * (o + w)) - cx, y = snap(e[1] - FEET + e[2] * (o + w)) - cy; if (x < -12 || x > 960 || y < -8 || y > 640) continue; ctx.fillStyle = j === 0 ? '#d4ecff' : j < 3 ? '#74b8fa' : '#3474cc'; if (Math.abs(e[2]) > Math.abs(e[3])) ctx.fillRect(x, y, 12, 4); else ctx.fillRect(x, y, 4, 12); } } } }
}
/** The light of the great lamp on the streams: first a bright front that runs out from the tower, and then a row of small lights going round for good. */
export function lightway(ctx, ws, cx, cy, t, glow) {
  const far = F.shine(ws), T = L.TOWER; if (far <= 0) return;
  for (const [n, s] of L.STREAMS.entries()) { if (s.on && !s.on(ws)) continue; const q = sampled(s.p), seen = e => e[0] > cx - 60 && e[0] < cx + 1020 && e[1] > cy - 40 && e[1] < cy + 720;
    if (far < 1e6) for (let i = 0; i < q.length; i++) { const e = q[i], b = far - Math.hypot(e[0] - T.x, e[1] - T.y); if (b < 0 || b > 520 || !seen(e)) continue; const k = 1 - b / 520; for (let o = -52; o <= 52; o += 8) { if (hash(i, o, 89) > k * 2 - 0.1 - Math.abs(o) / 160) continue; ctx.fillStyle = b < 70 ? '#fffbe6' : b < 210 ? '#ffe9a8' : '#ffcf7a'; ctx.fillRect(snap(e[0] - e[3] * o + (hash(o, i, 90) - 0.5) * 12) - cx, snap(e[1] - FEET + e[2] * o) - cy, 8, b < 210 ? 8 : 4); } if (i % 5 === 0 && b < 260) glow(ctx, e[0] - cx, e[1] - FEET - cy, 40, [255, 226, 150], 0.2); }
    for (let a = (t * 0.42 + n * 9) % 26; a < q.length - 1; a += 26) { const i = flo(a), u = a - i, e = q[i], f = q[i + 1], x = e[0] + (f[0] - e[0]) * u, y = e[1] + (f[1] - e[1]) * u - FEET + Math.sin(a * 0.5) * 6; if (!seen(e) || Math.hypot(x - T.x, y - T.y) > far) continue; glow(ctx, x - cx, y - cy, 13, [255, 226, 150], 0.3); const X = snap(x) - cx, Y = snap(y) - cy; ctx.fillStyle = '#ffcf7a'; ctx.fillRect(X - 4, Y, 12, 4); ctx.fillRect(X, Y - 4, 4, 12); ctx.fillStyle = '#fffbe6'; ctx.fillRect(X, Y, 4, 4); }
  }
}
/** Water that does not let you through: the Race round the islands, and the cold wind out of the trench. */
export function walls(ctx, ws, cx, cy, t) {
  const [a, b, c, d] = L.GULLY; if (cx < c && cx + 960 > a && cy < d && cy + 640 > b) { const G = 68; for (let j = flo((cy - 40) / G); j * G < cy + 680; j++) for (let i = flo((cx - 40) / G); i * G < cx + 1000; i++) { const h = hash(i, j, 82), x0 = i * G + h * 60, y0 = j * G + hash(j, i, 83) * 60, u = (t + h * 200) % 34; if (!L.inGully(x0, y0)) continue; const [vx, vy] = W.race(x0, y0), x = x0 + vx * u * 0.7, y = y0 + vy * u * 0.7; if (u < 4 || u > 30 || !L.inGully(x, y)) continue; for (let k = 0; k < 4; k++) { ctx.fillStyle = k === 0 ? '#8cc4ff' : k < 2 ? '#3f80d8' : '#255cb4'; ctx.fillRect(snap(x - vx * k * 1.7) - cx, snap(y - vy * k * 1.7) - cy, 4, 4); } } }
  if (ws.step < 6 && cx < 10700 && cx + 960 > 9200) for (let j = flo(cy / 30); j * 30 < cy + 650; j++) { const y = j * 30 + hash(j, 4, 84) * 18, w0 = L.trenchW(y) - 130, w1 = L.trenchE(y), n = w1 - w0; for (let k = 0; k < 3; k++) { const h = hash(j, k, 85), x = w1 - (t * (8 + h * 4) + h * n * 3 + k * 340) % n, len = 5 + flo(h * 7); if (x < cx - 90 || x > cx + 970) continue; for (let q = 0; q < len; q++) { ctx.fillStyle = q === 0 ? '#e8f4ff' : q < 3 ? '#8cb8f4' : '#3c66bc'; ctx.fillRect(snap(x + q * 12) - cx, snap(y + Math.sin((x + q * 12) / 46) * 5) - cy, 12, 4); } } }
}

// ---- people in the water
const swayed = new Map(), keepTo = (m, n) => { if (m.size > n) for (const k of m.keys()) { m.delete(k); if (m.size <= n * 0.8) break; } };
/** A picture leaning into the way it goes (0 hovering, 1 swimming), its lower half swinging: eight pictures a round. */
function sway(p, key, ph, go) {
  let c = swayed.get(key); if (c) return c; const w = p.width, h = p.height, a = ph * Math.PI / 4; c = Object.assign(document.createElement('canvas'), { width: w + 14, height: h }); const q = c.getContext('2d');
  for (let y = 0; y < h; y++) { const u = y / h, low = Math.max(0, u - 0.56), d = Math.round(go * (0.6 - u) * 11 + Math.sin(a - u * 3.4) * low * (go ? 9 : 4)); q.drawImage(p, 0, y, w, 1, 7 + d, y, w, 1); } swayed.set(key, c); keepTo(swayed, 1500); return c;
}
const body = (k, ph, go) => sway(person(k, ph >> 1), `${k}/${ph}${go}`, ph, go);
/** How somebody hangs there at this moment: { pic, up, lit }: up is how far off the floor, lit the light on the skin (n: 0 to 5, null says nothing). */
export function hang(q, t, moving, n = null, word = null) {
  const s = q.n ?? 0, ph = flo(t / (moving ? 4.5 : 9) + s * 3) % 8, go = moving ? 1 : 0;
  return { pic: body(q.k, ph, go), up: 15 + Math.round(Math.sin(t / 34 + s * 1.7) * 4), lit: n == null ? null : sway(lit(q.k, ph >> 1, n, word), `${q.k}/${ph}${go}/${n}${word ?? ''}`, ph, go) };
}
/** Made one at a time while nothing else is to be done. */
export const ready = (k, go = 0) => { for (let ph = 0; ph < 8; ph++) body(k, ph, go); };
