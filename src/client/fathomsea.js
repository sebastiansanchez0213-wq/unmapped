// Fathom's floor and its water: the sea bed, the paving of Lull, the holes in the ground, and what the water does (moving
// light, specks, bubbles, shoals, the dark, the beam). Everything on the one 4 px grid. Drawing only.

import { tone, mix, hash, fbm, dot, get, rect, line, poly, quad, land, picture, rough, stamp } from './dots.js';
import * as L from '../sim/fathomlay.js';
import { SHADES, ray, WIDE } from '../sim/fathom.js';
import { fish } from './fathomfolk.js';

const flo = Math.floor;
// ---- how far a spot is from a street, looked up on a 20 px grid that fills itself
const GW = 480, GH = 440, grid = new Int16Array(GW * GH).fill(32767);
const g1 = (i, j) => { if (i < 0 || j < 0 || i >= GW || j >= GH) return 400; const k = j * GW + i; if (grid[k] === 32767) grid[k] = Math.max(-400, Math.min(400, L.toStreet(i * 20, j * 20))); return grid[k]; };
export const street = (x, y) => { const u = x / 20, v = y / 20, i = flo(u), j = flo(v), a = u - i, b = v - j; return (g1(i, j) * (1 - a) + g1(i + 1, j) * a) * (1 - b) + (g1(i, j + 1) * (1 - a) + g1(i + 1, j + 1) * a) * b; };

// ---- colours of the ground
const SEA = '#143b82', SILT = '#10306e', LITTER = '#0e2d62', ASH = '#201e5e', PALE = '#5680c6', SHELLY = '#335aa6', ROCK = '#2c50a0', CHALK = '#28509e';
const PAVE = ['#28509c', '#203f90', '#2c56a4', '#1e3f7c', '#2e3088'];
const pave = (x, y, d) => { // flat stones in rows, a few of them gone
  const c = PAVE[d], s = [6, 9, 7, 6, 8][d], r = flo((y + (d === 1 ? 0 : Math.round(fbm(x, y, 30, 7) * 3))) / s), m = (y + (d === 1 ? 0 : Math.round(fbm(x, y, 30, 7) * 3))) % s, W = [8, 14, 11, 16, 9][d] + flo(hash(r, d, 1) * 4), u = x + flo(hash(r, d, 2) * W) + 900, n = flo(u / W), i = u % W, h = hash(n, r, 3 + d);
  if (h < 0.09) return null; if (m === s - 1 || i === 0) return tone(c, -0.13); return h < 0.24 ? tone(c, -0.045) : h > 0.84 ? tone(c, 0.045) : c;
};
const face = (x, k, c, deep) => { const r = flo(k / 5), m = k % 5, u = x + flo(hash(r, 8, 4) * 13), i = u % 13, h = hash(flo(u / 13), r, 5), q = mix(c, deep, Math.min(0.75, k / 24)); return k === 0 ? tone(c, 0.34) : k === 1 ? tone(c, 0.14) : m === 4 || i === 0 ? tone(q, -0.3) : h < 0.3 ? tone(q, -0.1) : h > 0.8 ? tone(q, 0.1) : q; };
const holeK = new Int32Array(65536).fill(-1), holeV = new Int8Array(65536), hole = (X0, Y0) => { const x = (X0 - 2) / 4, y = (Y0 - 2) / 4; if (x !== (x | 0) || y !== (y | 0)) return hole0(X0, Y0); const i = ((x & 255) << 8) | (y & 255), k = (x + 1024) * 8192 + y + 1024; if (holeK[i] !== k) { holeK[i] = k; holeV[i] = hole0(X0, Y0); } return holeV[i]; }; // (asked again and again for the same dot)
const upK = new Int32Array(65536).fill(-1), upV = new Uint8Array(65536), upAt = (x, y) => { const i = ((x & 255) << 8) | (y & 255), k = (x + 1024) * 8192 + y + 1024; if (upK[i] !== k) { upK[i] = k; upV[i] = fbm(x, y, 30, 61) > 0.55 ? 1 : 0; } return upV[i]; };
const hole0 = (X0, Y0) => { const X = X0 + (hash(flo(X0 / 20), flo(Y0 / 12), 62) - 0.5) * 16, Y = Y0 + (hash(flo(X0 / 28), 3, 63) - 0.5) * 20; return at0(X, Y); }, at0 = (X, Y) => (L.rim(X, Y) < 0 ? (X > L.trenchW(Y) && X < L.trenchE(Y) ? 1 : 4) : X > 9100 && X < 11050 ? (X > L.trenchW(Y) && X < L.trenchE(Y) ? 1 : 0) : Y > 8600 ? (L.inBoil(X, Y) ? 2 : 0) : X > 6100 && X < 8500 && Y > 3100 && Y < 4160 ? (L.inGully(X, Y) ? 3 : 0) : 0);
/** Past the edge of the floor it goes down in broken steps: 1, 2, 3, and then only dark. */
const step = (X, Y) => { const n = (hash(flo(X / 24), flo(Y / 16), 64) - 0.5) * 22, d = -L.rim(X + n, Y + n) + (fbm(X / 4, Y / 4, 19, 65) - 0.5) * 90; return d < 0 ? 0 : d < 74 ? 1 : d < 150 ? 2 : d < 236 ? 3 : 4; };
const LEDGE = ['', '#16377a', '#102860', '#0a1a46', '#050d2a'];
function brink(x, y, X, Y, n, r) {
  if (L.rim(X, Y) < -345) return n > 0.58 ? tone(LEDGE[4], 0.05) : r < 0.0012 ? '#4ab8ff' : LEDGE[4]; // (far out: only dark)
  const s = Math.max(1, step(X, Y)), c = LEDGE[s], over = k => (hole(X, Y - k * 4) === 4 ? Math.max(1, step(X, Y - k * 4)) : 0); if (over(10) < s || over(5) < s || over(2) < s) for (let k = 1; k < 11; k++) { const up = over(k); if (up < s) return face(x, k - 1, up ? LEDGE[up] : STONE[1], LEDGE[Math.min(4, s + 1)]); }
  if (s === 4) return n > 0.58 ? tone(c, 0.05) : r < 0.0012 ? '#4ab8ff' : c; if (step(X, Y + 8) > s || step(X + 8, Y) > s || step(X - 8, Y) > s) return tone(c, r < 0.3 ? 0.3 : 0.18); const j = flo((y + flo(fbm(x, 4, 12, 66) * 7)) / 6), m = (y + flo(fbm(x, 4, 12, 66) * 7)) % 6; return (m === 5 || (x + j * 7) % 15 === 0) && n > 0.42 ? tone(c, -0.24) : n > 0.57 ? tone(c, 0.09) : n < 0.43 ? tone(c, -0.12) : c;
}
const FACE = 21, DEEP = ['', '#061136', '#130f3c', '#0b2658'], STONE = ['', '#24448a', '#2d2b76', '#28529a'];
/** Long things asleep under the sand: only the bulge of a backbone, a curve of ribs, a row of tips. */
function buried(x, y, c) {
  const i = flo(x / 110), j = flo(y / 74), h = hash(i, j, 81); if (h > 0.5) return c; const L = 26 + flo(hash(i, j, 82) * 22), u = x - i * 110 - 55 + flo(hash(i, j, 83) * 20 - 10), v = y - j * 74 - 37 + flo(hash(i, j, 84) * 20 - 10), s = h < 0.25 ? 1 : -1; if (Math.abs(u) > L || Math.abs(v) > 24) return c;
  const mid = Math.round(Math.sin(u / 15 * s + j) * 4 + u * 0.12 * s), k = 1 - Math.abs(u) / L, d = v - mid, w = 2 + Math.round(k * 3); if (Math.abs(d) <= w) return d === -w ? tone(c, 0.24) : d === w ? tone(c, -0.26) : (u + 200) % 6 === 0 ? tone(c, -0.14) : d < 0 ? tone(c, 0.1) : tone(c, -0.05);
  const p = (u + 200 + flo(Math.abs(d) / 3) * s) % 6, len = 5 + k * 15; return p < 2 && Math.abs(d) < len && Math.abs(u) < L - 4 ? (p === 0 ? tone(c, d < 0 ? 0.18 : 0.1) : tone(c, -0.18)) : c;
}
function colour(x, y) {
  const X = x * 4 + 2, Y = y * 4 + 2; const n = fbm(x, y, 17, 3), r = hash(x, y, 44), hl = hole(X, Y); if (hl === 4) return brink(x, y, X, Y, n, r);
  if (hl) { if (!(hole(X, Y - 12) === hl && hole(X, Y - 32) === hl && hole(X, Y - 56) === hl && hole(X, Y - FACE * 4) === hl)) for (let k = 0; k < FACE; k++) if (hole(X, Y - k * 4 - 4) !== hl) return face(x, k, STONE[hl], DEEP[hl]); const c = DEEP[hl], q = fbm(x, y, 26, 12); if (hl === 2) { const e = Math.abs(fbm(x, y, 21, 15) - 0.5) + (fbm(x, y, 6, 16) - 0.5) * 0.03, s = fbm(x, y, 40, 17), w = Math.max(0, s - 0.44) * 0.26; return e < w * 0.3 ? '#ffc060' : e < w * 0.62 ? '#e8702c' : e < w ? '#7a2c4a' : e < w + 0.012 ? '#0a0826' : (y + flo(fbm(x, 2, 12, 18) * 9)) % 11 === 0 && q > 0.46 ? tone(c, 0.16) : q > 0.55 ? tone(c, 0.07) : c; }
  const up = j => upAt(x, y - j); if (up(0)) return up(2) ? (q > 0.6 ? mix(c, '#2c62c4', 0.3) : mix(c, '#2c62c4', 0.2)) : mix(c, '#5a96f0', 0.46); if (up(7) || up(4)) for (let j = 1; j < 8; j++) if (up(j)) return j === 4 || (x + flo(j / 4) * 5) % 9 === 0 ? tone(c, -0.36) : tone(c, 0.05 - j * 0.03); return q > 0.6 ? mix(c, '#2c62c4', 0.1) : q < 0.42 ? tone(c, -0.3) : r < 0.0016 ? '#4ab8ff' : c; }
  const lip = (X > 3000 && X < 11050 || X < 560 || Y < 560 || X > L.MW - 560 || Y > L.MH - 560) && (hole(X, Y + 8) || hole(X + 8, Y) || hole(X - 8, Y)); if (lip) return tone(X > 9100 ? '#3f68b0' : ROCK, r < 0.3 ? 0.3 : 0.2);
  const plain = L.inPlain(X + (fbm(x, y, 9, 21) - 0.5) * 120, Y + (fbm(x, y, 9, 22) - 0.5) * 160);
  if (plain) { const w = (y + Math.round(Math.sin(x / 19 + fbm(x, y, 30, 23) * 9) * 2.4) + 4000) % 9, z = fbm(x, y, 22, 24), c = n > 0.58 ? tone(PALE, 0.08) : n < 0.42 ? tone(PALE, -0.09) : PALE; return z > 0.44 && w === 0 ? tone(c, -0.17) : z > 0.44 && w === 8 ? tone(c, 0.18) : r < 0.0014 ? '#c4deff' : r > 0.9986 ? '#34589e' : buried(x, y, c); }
  const city = X > 1900 && X < 9400 && Y > 1200 && Y < 8700, d = city || (Y > 5400 && Y < 5900 && X < 9400) ? street(X, Y) + (fbm(x, y, 7, 25) - 0.5) * 26 : 99, town = L.inCity(X + (fbm(x, y, 12, 26) - 0.5) * 240, Y + (fbm(x, y, 12, 27) - 0.5) * 240, 1 + 0.07 * Math.sin(X / 430 + Y / 610) + 0.05 * Math.sin(X / 170 - Y / 230)) && !(X > 6160 + 60 * Math.sin(Y / 90) + (n - 0.5) * 260 && Y < 4200 + 46 * Math.sin(X / 113) + (n - 0.5) * 260);
  const jx = (fbm(x, y, 13, 36) - 0.5) * 260 + (r - 0.5) * 16, jy = (fbm(x, y, 13, 37) - 0.5) * 260;
  if (d < 0) { if (town) { const q = pave(x, y, L.district(X + jx, Y + jy)); if (q && !(d > -14 && fbm(x, y, 5, 28) > 0.5)) return q; } const c = town ? tone(PAVE[L.district(X + jx, Y + jy)], -0.22) : SHELLY, e = n > 0.57 ? tone(c, 0.08) : n < 0.43 ? tone(c, -0.1) : c; return d > -5 ? tone(e, -0.2) : r < 0.02 ? tone(e, 0.22) : r > 0.985 ? tone(e, -0.2) : e; }
  if (d < 5 && town) return tone(SILT, -0.34);
  const wood = L.inForest(X + (fbm(x, y, 9, 29) - 0.5) * 110, Y + (fbm(x, y, 9, 30) - 0.5) * 110), hot = Y > 8010 + (fbm(x, y, 20, 31) - 0.5) * 500 + 210 * Math.sin(X / 610 + 1) + 70 * Math.sin(X / 190) + Math.max(0, 3900 - X) * 0.5 && X > 2500 + (n - 0.5) * 500 + 380 * Math.sin(Y / 560 + 1) + 110 * Math.sin(Y / 170) && X < L.trenchW(Y) + 80, bones = !town && !hot && X < 4000 && Y > 6200 && L.inBones(X + (fbm(x, y, 11, 38) - 0.5) * 420, Y + (fbm(x, y, 11, 39) - 0.5) * 420), base = town ? SILT : wood ? LITTER : hot ? ASH : bones ? CHALK : SEA; let c = n > 0.6 ? tone(base, 0.035) : n < 0.38 ? tone(base, -0.05) : base;
  const p = fbm(x + 70, y, 24, 32); if (bones) { const h = hash(flo(x / 7), flo(y / 5), 40); if (h < 0.016) { const i = x % 7, j = y % 5; if (j === 2 && i > 0 && i < 6 || (i === 1 || i === 5) && (j === 1 || j === 3)) return j === 3 ? tone(CHALK, -0.2) : '#7ea0dc'; } if (n > 0.54) return tone(CHALK, 0.09); if ((y + flo(fbm(x, 6, 14, 41) * 12)) % 13 === 0 && fbm(x, y, 20, 42) > 0.5) return tone(CHALK, -0.16); } else if (!town && !hot && !wood && p > 0.63) c = p < 0.642 ? '#174188' : '#18448c'; // a patch of paler grit
  if (wood && fbm(x, y, 8, 33) > 0.66) c = r < 0.5 ? '#113468' : '#12386e'; if (hot && fbm(x, y, 9, 34) > 0.68) c = r < 0.5 ? '#2a266e' : '#302668'; if (town && fbm(x, y, 11, 35) > 0.66) c = '#123474';
  return r < 0.0015 ? tone(c, 0.34) : r > 0.9985 ? tone(c, -0.3) : c;
}
function marks(x0, y0, n) { // small things lying about, one to a square of 18 by 14 dots, no two squares alike
  for (let j = flo(y0 / 14) - 1; j * 14 < y0 + n; j++) for (let i = flo(x0 / 18) - 1; i * 18 < x0 + n; i++) {
    const x = i * 18 + flo(hash(i, j, 53) * 14), y = j * 14 + flo(hash(i, j, 54) * 10), k = hash(i, j, 55), X = x * 4, Y = y * 4; if (k > 0.5 || hash(i, j, 56) > 0.34 || X < 0 || Y < 0 || hole(X, Y) || hole(X, Y + 12) || hole(X, Y - 90)) continue; const c = get(x, y) ?? colour(x, y), P = L.inPlain(X, Y);
    if (k < 0.16) { rect(x, y, 3, 1, tone(c, -0.26)); dot(x + 1, y - 1, tone(c, 0.24)); dot(x, y - 1, tone(c, 0.12)); } else if (k < 0.24) { rect(x, y, 3, 2, '#7ea8e4'); dot(x + 1, y, '#4670b8'); rect(x, y + 2, 3, 1, tone(c, -0.3)); } else if (k < 0.3) { rect(x, y, 4, 2, P ? '#3c64ac' : '#26509a'); rect(x, y, 3, 1, P ? '#8ab4ec' : '#4678c4'); rect(x + 1, y + 2, 4, 1, tone(c, -0.3)); }
    else if (k < 0.4 && !P) for (const [a, b] of [[0, 0], [2, 1], [1, -2], [4, 0]]) { dot(x + a, y + b, '#3f9cec'); dot(x + a, y + b + 1, '#1c549c'); } else if (k < 0.46 && !P) for (const [a, b] of [[0, 0], [2, -1], [3, 1]]) { dot(x + a, y + b, '#8a8cf4'); dot(x + a, y + b + 1, tone(c, -0.3)); } else if (k < 0.5) { rect(x, y, 5, 1, tone(c, 0.16)); rect(x + 1, y + 1, 5, 1, tone(c, -0.18)); } else if (P) { rect(x, y, 2, 1, '#9cc4f8'); rect(x + 3, y + 1, 2, 1, '#9cc4f8'); rect(x, y + 1, 2, 1, tone(c, -0.3)); }
  }
}
export const floor = land(colour, { keep: 170, after: marks });
export const lies = (ctx, c, x, y, cx, cy, d) => stamp(ctx, c, x, y, cx, cy, d); // something flat on the ground

// ---- painting ahead, a square or a picture a frame
const done = new Set(), dummy = { imageSmoothingEnabled: false, drawImage() {} };
export function ahead(cx, cy, vx, vy, later, budget = 3) {
  const t0 = performance.now(), X = Math.round(cx / 256), Y = Math.round(cy / 256), list = []; for (let j = -1; j < 5; j++) for (let i = -2; i < 7; i++) list.push([X + i, Y + j, Math.abs(i - 2 - Math.sign(vx) * 2) + Math.abs(j - 1.5 - Math.sign(vy) * 1.5)]); list.sort((a, b) => a[2] - b[2]);
  for (const [i, j] of list) { const k = i * 1000 + j; if (done.has(k)) continue; done.add(k); if (done.size > 140) done.delete(done.values().next().value); floor(dummy, i * 256, j * 256, 1, 1); if (performance.now() - t0 > budget) return; }
  for (const f of later) { if (performance.now() - t0 > budget) return; f(); }
}

// ---- light, dark and glow: all in flat steps of one dot
const masks = new Map();
/** A flat pool of light: three steps, ragged edges. As a picture whose alpha is the light. */
export function pool(r, rgb = [255, 255, 255], a = 1) {
  const key = `${r},${rgb},${a}`; let c = masks.get(key); if (c) return c; const w = r * 2 + 4, h = Math.round(r * 1.5) + 4; c = Object.assign(document.createElement('canvas'), { width: w, height: h }); const k = c.getContext('2d'), im = k.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = Math.hypot(x - w / 2, (y - h / 2) * 1.34) / r + (hash(x >> 2, y >> 1, r) - 0.5) * 0.07, v = d < 0.5 ? 1 : d < 0.76 ? 0.66 : d < 1 ? 0.33 : 0; im.data.set([...rgb, Math.round(255 * v * a)], (y * w + x) * 4); } k.putImageData(im, 0, 0); masks.set(key, c); return c;
}
export function glow(ctx, x, y, r, rgb, a) { const p = pool(r, rgb, a); ctx.imageSmoothingEnabled = false; ctx.drawImage(p, Math.round(x / 4) * 4 - p.width * 2, Math.round(y / 4) * 4 - p.height * 2, p.width * 4, p.height * 4); }
const sheet = (w = 241, h = 161) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); return [c, c.getContext('2d')]; };
let morning = null;
/** Warm light leaning in from the right, in ragged steps, the whole picture wide. */
export function dawn() { if (morning) return morning; const [c, k] = sheet(240, 160); for (let y = 0; y < 160; y++) for (let s = 0; s < 5; s++) { const x = 240 - Math.round([128, 92, 62, 36, 16][s] * (0.62 + 0.38 * Math.sin(y / 160 * Math.PI)) + (hash(y >> 1, s, 86) - 0.5) * 7); k.fillStyle = 'rgba(255,186,84,0.16)'; k.fillRect(x, y, 240 - x, 1); } return (morning = c); }
let night = null, beam = null; const WARM = [255, 238, 210];
/** Night over the whole view, `k` deep: every colour multiplied by `rgb`, so it stays rich. Lights in it: [x, y, r, how strong, colour] on the screen. `wedge` is the beam's picture. */
export function dark(ctx, k, lights, cx, cy, wedge, rgb = [118, 138, 204]) {
  night ??= sheet(); const [c, n] = night, ox = ((cx % 4) + 4) % 4, oy = ((cy % 4) + 4) % 4; n.globalCompositeOperation = 'source-over'; n.globalAlpha = 1; n.fillStyle = `rgb(${rgb.map(v => Math.round(255 + (v - 255) * k))})`; n.fillRect(0, 0, 241, 161); n.globalCompositeOperation = 'lighten';
  if (wedge) n.drawImage(wedge, 0, 0); for (const [x, y, r, a = 1, col = WARM] of lights) { const p = pool(r, col); n.globalAlpha = a; n.drawImage(p, Math.round((x + ox) / 4 - p.width / 2), Math.round((y + oy) / 4 - p.height / 2)); } n.globalAlpha = 1; ctx.imageSmoothingEnabled = false; ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(c, -ox, -oy, 964, 644); ctx.globalCompositeOperation = 'source-over';
}
/** What lies in each shelter's shade, as a picture on the dot grid. */
const cast = i => { const s = SHADES[i], x1 = s.x + 20, x0 = s.x - s.far - 20, w = Math.ceil((x1 - x0) / 4), h = 64, y0 = s.y + Math.sin(s.a) * s.far / 2 - 128; return { x: Math.round(x0 / 4) * 4, y: Math.round(y0 / 4) * 4, c: picture(`fathom:cast${i}`, w, h, () => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = x * 4 + x0 - s.x, dy = y * 4 + y0 - s.y, u = dx * Math.cos(s.a) + dy * Math.sin(s.a), v = Math.abs(-dx * Math.sin(s.a) + dy * Math.cos(s.a)); if (u > -6 && u < s.far + (hash(y >> 1, i, 3) - 0.5) * 30 && v < s.hw * (1 - u / s.far * 0.35)) dot(x, y, '#141030'); } }) }; };
export function shades(ctx, cx, cy, a = 0.3) { ctx.globalAlpha = a; ctx.imageSmoothingEnabled = false; SHADES.forEach((s, i) => { if (s.x < cx - 60 || s.x > cx + 1500 || s.y < cy - 200 || s.y > cy + 860) return; const q = cast(i); ctx.drawImage(q.c, q.x - cx, q.y - cy, q.c.width * 4, q.c.height * 4); }); ctx.globalAlpha = 1; }
/** The lighthouse's beam as it lies on the ground, with the shades cut out of it. */
export function wedge(ws, cx, cy, side = 1) {
  beam ??= sheet(); const [c, n] = beam, ox = ((cx % 4) + 4) % 4, oy = ((cy % 4) + 4) % 4, a = ray(ws), { x: LX, y: LY } = L.LIGHT; n.globalCompositeOperation = 'source-over'; n.clearRect(0, 0, 241, 161);
  for (const [w, col] of [[WIDE * side, 'rgba(255,190,96,0.72)'], [WIDE * 0.55 * side, 'rgba(255,226,150,1)']]) { n.fillStyle = col; for (let j = 0; j < 161; j++) { const dy = cy - oy + j * 4 + 2 - LY, xs = [a - w, a + w].map(b => { const s = Math.sin(b); return Math.abs(s) < 1e-4 || dy / s < 0 ? null : dy / s * Math.cos(b); }); let [p, q] = xs; if (p === null && q === null) continue; if (p === null) p = -9e4; if (q === null) q = -9e4; const x0 = (Math.min(p, q) + LX - cx + ox) / 4, x1 = (Math.max(p, q) + LX - cx + ox) / 4, A = Math.max(0, Math.round(x0)), B = Math.min(241, Math.round(x1)); if (B > A) n.fillRect(A, j, B - A, 1); } }
  n.globalCompositeOperation = 'destination-out'; SHADES.forEach((s, i) => { if (s.x < cx - 60 || s.x > cx + 1500 || s.y < cy - 200 || s.y > cy + 860) return; const q = cast(i); n.drawImage(q.c, Math.round((q.x - cx + ox) / 4), Math.round((q.y - cy + oy) / 4)); }); return c;
}
export const showWedge = (ctx, c, cx, cy, a) => { const ox = ((cx % 4) + 4) % 4, oy = ((cy % 4) + 4) % 4; ctx.globalAlpha = a; ctx.imageSmoothingEnabled = false; ctx.drawImage(c, -ox, -oy, 964, 644); ctx.globalAlpha = 1; };

// ---- moving light on the floor: a loose net, drifting
const net = i => picture(`fathom:net${i}`, 96, 60, () => { for (let y = 0; y < 60; y++) for (let x = 0; x < 96; x++) { const e = Math.min(x, 95 - x, (y * 1.3), (59 - y) * 1.3) / 22, v = Math.abs(fbm(x + i * 300, y * 1.5, 15, 41) - 0.5); if (v < 0.075 * Math.min(1, e) && e > 0.1) dot(x, y, v < 0.03 ? '#bcdcff' : '#5c9cf4'); } });
export function patches(ctx, cx, cy, t, k = 0.13) { ctx.globalAlpha = k; const W = 620, Hh = 420; for (let j = flo(cy / Hh) - 1; j * Hh < cy + 640; j++) for (let i = flo(cx / W) - 1; i * W < cx + 960; i++) { const h = hash(i, j, 91); if (h > 0.3) continue; const x = i * W + hash(i, j, 92) * 260 + Math.sin(t / 260 + h * 9) * 90, y = j * Hh + hash(i, j, 93) * 160 + Math.cos(t / 310 + h * 7) * 50; const p = net(flo(h * 40) % 3); stamp(ctx, p, x + 190, y + 240, cx, cy); } ctx.globalAlpha = 1; }
/** Specks that hang in the water and slide by a little slower than the ground. */
export function specks(ctx, cx, cy, t, n = 14) { ctx.fillStyle = 'rgba(150,196,255,0.5)'; for (let i = 0; i < n; i++) { const px = hash(i, 1, 94) * 1100 - cx * 0.25 * (0.6 + hash(i, 2, 94)) + Math.sin(t / 90 + i) * 16, py = hash(i, 3, 94) * 760 - cy * 0.25 * (0.6 + hash(i, 2, 94)) + t * (0.1 + hash(i, 4, 94) * 0.2); ctx.fillRect(flo((((px % 1000) + 1000) % 1000 - 20) / 4) * 4, flo((((py % 700) + 700) % 700 - 30) / 4) * 4, 4, 4); } }
/** A thread of square bubbles going up from (x, y) on the screen. */
export function bubbles(ctx, x, y, t, s, n = 5, up = 150, col = '#c4e4ff') { for (let i = 0; i < n; i++) { const u = ((t / 110 + i / n + hash(s, i, 95)) % 1), px = x + Math.sin(u * 9 + i + s) * 10, r = i % 2 ? 8 : 4; ctx.fillStyle = u > 0.85 ? '#4c8ce0' : col; const X = Math.round(px / 4) * 4, Y = Math.round((y - u * up) / 4) * 4; ctx.fillRect(X, Y, r, r); if (r > 4) { ctx.fillStyle = '#2c6cc8'; ctx.fillRect(X + 4, Y + 4, 4, 4); } } }

// ---- depth: clear round the middle of the view, and with every ragged step outward a little bluer and darker; and light from far above
let deep = null;
export function depth(ctx, k = 1) {
  if (!deep) { const [c, q] = sheet(240, 160), im = q.createImageData(240, 160); for (let y = 0; y < 160; y++) for (let x = 0; x < 240; x++) { const d = Math.hypot((x - 120) / 120, (y - 78) / 84) + (hash(x >> 2, y >> 1, 71) - 0.5) * 0.05 + (fbm(x, y, 30, 72) - 0.5) * 0.24, s = d < 0.62 ? 0 : d < 0.78 ? 1 : d < 0.93 ? 2 : d < 1.08 ? 3 : d < 1.22 ? 4 : 5; im.data.set([3, 10, 52, [0, 26, 56, 88, 118, 146][s]], (y * 240 + x) * 4); } q.putImageData(im, 0, 0); deep = c; }
  ctx.globalAlpha = k; ctx.imageSmoothingEnabled = false; ctx.drawImage(deep, 0, 0, 960, 640); ctx.globalAlpha = 1;
}
const far = new WeakMap(), SINK = [15, 42, 104];
/** The same picture pushed back into the deep: every colour k of the way to the dark sea, so that its inner marks go flat too. */
export function back(c, k = 0.5) {
  let m = far.get(c); if (!m) far.set(c, m = {}); if (m[k]) return m[k]; const o = Object.assign(document.createElement('canvas'), { width: c.width, height: c.height }), q = o.getContext('2d'); q.drawImage(c, 0, 0); const im = q.getImageData(0, 0, o.width, o.height), d = im.data;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3]) for (let j = 0; j < 3; j++) d[i + j] = Math.round(d[i + j] + (SINK[j] - d[i + j]) * k); q.putImageData(im, 0, 0); return (m[k] = o);
}
// ---- the only animals: now and then, far from the town, a school of small silver fish, turning one after another
const FAR = []; for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const h = hash(i, j, 97), x = i * 1120 + 560, y = j * 1180 + 620; if (h < 0.075 && !L.inCity(x, y, 1.45) && Math.hypot(x - L.PAD.x, y - L.PAD.y) > 1100) FAR.push([x, y, h]); } FAR.splice(1); // (one school in the whole sea: nearly everything alive here is a Murrin)
/** Where the schools are now: [x, y]. */
export const schools = t => FAR.map(([x, y, h]) => { const a = t / 420 + h * 20; return [x + Math.sin(a) * 330, y + Math.sin(a * 1.7) * 210]; });
export function shoals(ctx, cx, cy, t, viewer, add) {
  for (const [X, Y, h] of FAR) { if (X < cx - 560 || X > cx + 1520 || Y < cy - 420 || Y > cy + 1060) continue; const a = t / 420 + h * 20, k = flo(h * 50) % 4, n = 14 + flo(h * 40), long = 150 + 110 * Math.abs(Math.cos(a));
    add(Y + 260, () => { for (let w = 0; w < n; w++) { const u = hash(w, X, 98), v = hash(w, Y, 99), b = a - w * 0.009; let x = X + Math.sin(b) * 330 + (u - 0.5) * long + Math.sin(t / 26 + w) * 5, y = Y + Math.sin(b * 1.7) * 210 + (v - 0.5) * 110 + Math.sin(t / 34 + w * 2) * 6; if (viewer) { const ex = x - viewer.x, ey = (y - viewer.y) * 1.3, e = Math.hypot(ex, ey) || 1; if (e < 130) { x += ex / e * (130 - e) * 0.9; y += ey / e * (130 - e) * 0.6; } } stamp(ctx, fish(k, flo(t / 9 + w) % 2), x, y, cx, cy, 3, Math.cos(b) < 0); } }); }
}
// ---- things painted flat on the floor
const HOT = ['#100c30', '#8a3a48', '#ff9a4a'];
/** A chimney's mouth, low enough to stand on. s: 0 cool, 1 about to blow, 2 blowing. */
export const mouth = s => picture(`fathom:mouth${s}`, 30, 22, () => { const was = rough(0.1); poly([[3, 20], [1, 12], [6, 4], [13, 1], [22, 2], [28, 9], [28, 17], [24, 20]], '#34328a', (x, y, c) => { const h = hash(x >> 1, y >> 1, 98); return h < 0.14 ? '#c8743c' : h > 0.92 ? '#e8b85c' : (x + y * 2) % 7 === 0 ? tone(c, -0.24) : c; }); poly([[8, 14], [8, 8], [13, 5], [19, 5], [23, 9], [22, 14], [15, 16]], HOT[s], (x, y, c) => (s && Math.abs(x - 15) < 4 && Math.abs(y - 10) < 3 ? (s === 2 ? '#fff0b0' : '#e8803c') : c), { light: -0.2, shade: -0.2, edge: '#1a0e18' }); rough(was); });
export const fire = f => picture(`fathom:fire${f}`, 30, 34, () => { const was = rough(0.1); poly([[2, 33], [4, 24], [9, 20], [21, 20], [26, 25], [28, 33]], '#302e7e', (x, y, c) => (hash(x >> 1, y >> 1, 97) < 0.12 ? '#c8743c' : y % 5 === 0 ? tone(c, -0.26) : c)); poly([[8, 23], [7, 14], [11 + f, 9], [12, 3 + f], [16, 8], [19 - f, 5], [21, 13], [22, 23]], '#f08030', null, { edge: '#8a2c20' }); poly([[11, 23], [11, 16], [14 + f, 11], [17, 15], [19, 23]], '#ffd070', null, { bare: true }); rect(13, 18, 4, 5, '#fff6d0'); rough(was); });
