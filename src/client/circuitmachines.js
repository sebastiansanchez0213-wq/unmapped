// The machines of Circuitra's story, and what crawls about on it: the terminal, the power core and its tiles, the memory
// bank, the antenna and its pads, ROOT, the vault, the servers; bugs, wire snakes and static moths. Drawing only.

import { picture, bar, lump } from './dots.js';
import { INK, TIN, COPPER, GOLD, MINT, PALE, AMBER, resin, sheet, flake, wound, print, growth, leg, led, drift, tone, mix, hash, raw, get, rect, poly, quad, part, line, rough } from './circuitkit.js';

const VERDI = ['#3f9a7c', '#62c89e'], VOID = '#14122a', LIVE = '#58dca0', DEAD = '#26403c', IVORY = '#b9b298', STEEL = '#7a88a0';
const kept = (n, w, h, f, rag = 0.1) => picture(`circuit machine ${n}`, w, h, () => { rough(rag); f(w >> 1, h - 3); rough(0); });

/** The last terminal: an old case on a stalk, a shelf of keys, and a screen that still writes. f: 0 to 7. */
export const terminal = f => kept(`terminal ${f}`, 44, 56, (x, b) => {
  quad(x - 9, b - 9, 18, 9, '#5a5674', sheet); quad(x - 12, b - 3, 24, 3, '#4a4664'); quad(x - 5, b - 17, 10, 9, '#6a6684');
  quad(x - 15, b - 46, 30, 27, IVORY, (p, q, c) => (p > x + 11 ? tone(c, -0.2) : q > b - 24 ? tone(c, -0.12) : hash(p >> 3, q >> 2, 61) < 0.14 ? tone(c, -0.08) : c)); poly([[x - 15, b - 46], [x - 12, b - 51], [x + 13, b - 51], [x + 15, b - 46]], tone(IVORY, 0.2)); for (let i = 0; i < 5; i++) rect(x - 7 + i * 4, b - 49, 2, 2, tone(IVORY, -0.44));
  quad(x - 12, b - 43, 21, 17, '#4c4a62', null, { light: -0.3, shade: -0.4 }); quad(x - 11, b - 42, 19, 15, '#17332e', (p, q, c) => (q % 2 ? tone(c, -0.12) : c), { light: 0, shade: 0, bare: true });
  for (let r = 0; r < 4; r++) { const k = r + (f >> 1), l = 4 + Math.floor(hash(k, 1, 62) * 11); rect(x - 10, b - 40 + r * 3, l, 1, r === 3 ? MINT : '#3cb888'); if (r === 3 && f % 2) rect(x - 9 + l, b - 41 + r * 3, 2, 2, PALE); }
  led(x + 11, b - 30, f % 4 < 2 ? AMBER : '#7a5a3c', 2, 2); print('T1', x - 11, b - 24, '#7c765e');
  poly([[x - 15, b - 19], [x + 15, b - 19], [x + 19, b - 12], [x - 19, b - 12]], tone(IVORY, 0.08)); quad(x - 19, b - 12, 38, 3, tone(IVORY, -0.24)); for (let r = 0; r < 3; r++) for (let i = 0; i < 12 + r; i++) { const p = x - 13 - r + i * 2 + (i >> 2), hot = (i * 5 + r * 3 + f) % 23 === 0; rect(p, b - 18 + r * 2, 1, 1, hot ? AMBER : '#5a5674'); }
  line(x + 14, b - 51, x + 14, b - 55, TIN); raw(x + 14, b - 56, f % 4 < 2 ? MINT : '#3f7a68'); growth(x - 14, x + 14, b - 45, VERDI, 0.3, 6, 1); bar([[x - 16, b - 34, 1.2], [x - 20, b - 26, 1.2], [x - 19, b, 1.2]], '#33304e');
});

/** The power core: a tube of glass between porcelain and copper. f: 0 to 5. */
export const core = (on, f) => kept(`core ${on} ${on ? f : 0}`, 50, 80, (x, b) => {
  quad(x - 17, b - 8, 34, 8, '#4c5470', sheet); quad(x - 14, b - 15, 28, 7, STEEL, sheet); quad(x - 11, b - 19, 22, 4, COPPER, wound);
  for (const s of [-1, 1]) { const q = x + s * 15 - 2; quad(q - 1, b - 58, 6, 44, '#5c6680', sheet); for (let i = 0; i < 7; i++) quad(q - 2, b - 54 + i * 5, 8, 3, COPPER, (p, y, c) => (y % 2 ? tone(c, -0.2) : c)); quad(q - 1, b - 63, 6, 5, '#dcd8cc'); quad(q, b - 67, 4, 4, '#dcd8cc'); if (on && (f + (s > 0 ? 3 : 0)) % 6 < 2) { rect(q + 1, b - 70, 2, 2, PALE); rect(q + s * 2, b - 72, 2, 2, MINT); } }
  quad(x - 9, b - 54, 18, 35, on ? '#2f8f74' : '#2c4654', (p, y, c) => { const u = (p - x + 9) / 18; if (!on) return u < 0.22 ? '#4a6c7a' : y > b - 25 && hash(p >> 1, y, 63) < 0.6 ? '#1f3440' : (y + p) % 17 === 0 ? '#38565f' : c; const w = Math.abs(u - 0.5), k = ((y + f * 3) % 18 + 18) % 18; return w < 0.14 ? PALE : w < 0.26 ? (k < 5 ? PALE : MINT) : k < 3 ? MINT : u < 0.16 ? '#6cd8b4' : c; }, { edge: '#1d2a40' });
  if (!on) { rect(x - 1, b - 53, 2, 33, '#4c6070'); line(x - 5, b - 46, x + 2, b - 38, '#8aa8b0'); line(x + 2, b - 38, x - 1, b - 30, '#8aa8b0'); }
  quad(x - 12, b - 60, 24, 6, COPPER, wound); quad(x - 14, b - 67, 28, 7, STEEL, sheet); quad(x - 9, b - 72, 18, 5, '#dcd8cc', (p, y, c) => (y % 2 ? tone(c, -0.14) : c)); quad(x - 5, b - 76, 10, 4, '#5c6680'); rect(x - 2, b - 75, 4, 2, on ? MINT : DEAD);
  quad(x - 5, b - 12, 10, 8, '#33304e'); rect(x - 2, b - 11, 4, 5, VOID); rect(x - 2, b - 11, 4, 1, on ? MINT : '#6a5a4a'); growth(x - 13, x + 13, b - 14, VERDI, 0.4, 6, 2); growth(x - 13, x + 13, b - 66, ['#a85a38', '#cc7c48'], 0.3, 7, 4);
});

/** The memory bank: eight long cards in one socket, with three places for the shards. f: 0 to 5. */
export const memory = (on, shards, f) => kept(`memory ${on} ${shards} ${on ? f : f >> 2}`, 78, 66, (x, b) => {
  const x0 = x - 33;
  for (let k = 0; k < 8; k++) {
    const q = x0 + 2 + k * 8, h = [44, 46, 45, 46, 40, 46, 45, 43][k], y = b - 12 - h, c = ['#347e5e', '#2f7668', '#3a8660'][k % 3]; rect(q + 6, y + 5, 2, h - 4, VOID);
    poly([[q, y], [q + 3, y - 3], [q + 9, y - 3], [q + 6, y]], tone(c, 0.3)); quad(q, y, 6, h, c); for (let j = 0; j < 4; j++) { quad(q + 1, y + 5 + j * 9, 4, 6, '#3a3856', null, { light: 0.24 }); if (on && (f + k * 2 + j) % 6 < 2) rect(q + 2, y + 7 + j * 9, 2, 1, LIVE); } rect(q, b - 15, 6, 3, GOLD); for (let i = 0; i < 3; i++) rect(q + i * 2, b - 15, 1, 3, '#8a6a34');
    rect(q + 1, y + 2, 3, 1, on ? ((f + k) % 4 ? MINT : PALE) : (k === 7 && f > 2 ? '#7a5a3c' : DEAD));
  }
  quad(x0 - 2, b - 12, 70, 12, '#4a4870', resin); rect(x0 - 1, b - 12, 68, 1, '#8480b0'); for (const s of [x0 - 5, x0 + 67]) quad(s, b - 26, 4, 24, '#dcd8cc', (p, y, c) => (y % 6 === 0 ? tone(c, -0.24) : c));
  for (let i = 0; i < 3; i++) { const q = x - 13 + i * 11, full = on || i < shards; quad(q, b - 10, 7, 8, '#2a2848', null, { light: -0.4, shade: -0.2 }); poly([[q + 3.5, b - 10], [q + 6.5, b - 6], [q + 3.5, b - 2], [q + 0.5, b - 6]], full ? '#7ce8cc' : '#1c1a34', null, { bare: true, light: full ? 0.5 : 0, shade: 0.1 }); }
  print('BANK', x0 + 2, b - 8, '#9a96c8'); print('64K', x0 + 54, b - 8, '#9a96c8'); growth(x0, x0 + 66, b - 11, ['#8e8b98', '#b4b1bc'], 0.4, 6, 3); growth(x0 + 2, x0 + 64, b - 56, VERDI, 0.3, 9, 5);
});

/** The antenna: a mast in red and white, and a dish made of plates. f: 0 to 7. */
export const antenna = (on, f) => kept(`antenna ${on} ${on ? f : f >> 2}`, 66, 82, (x, b) => {
  quad(x - 16, b - 9, 32, 9, '#4a5a74', sheet); quad(x - 12, b - 14, 24, 5, '#6a7a94');
  for (let y = b - 34; y < b - 13; y++) { const h = 5 + Math.floor((y - b + 34) / 5), band = Math.floor((b - y) / 7) % 2 ? '#c8545c' : '#dcd8cc', m = (y - b + 34) % 11; if (m < 2) rect(x - h, y, h * 2, 1, m ? tone(band, -0.3) : '#a8a8b0'); else { const t = Math.round((m - 2) / 9 * (h * 2 - 2)); rect(x - h + t, y, 2, 1, '#8a90a4'); rect(x + h - 2 - t, y, 2, 1, '#6e748c'); } rect(x - h - 2, y, 1, 1, INK); rect(x - h - 1, y, 3, 1, band); raw(x - h - 1, y, tone(band, 0.3)); rect(x + h - 1, y, 3, 1, tone(band, -0.24)); rect(x + h + 2, y, 1, 1, INK); }
  b += 22; // (the dish, low over its mast)
  quad(x - 6, b - 62, 12, 7, '#4a5a74', sheet);
  poly([[x - 27, b - 84], [x - 20, b - 94], [x - 6, b - 98], [x + 10, b - 96], [x + 21, b - 87], [x + 26, b - 75], [x + 20, b - 66], [x + 6, b - 60], [x - 10, b - 61], [x - 22, b - 70]], '#8a98b0', (p, q, c) => ((p - x) % 7 === 0 ? tone(c, -0.2) : c)); // its back edge
  poly([[x - 24, b - 85], [x - 18, b - 92], [x - 6, b - 95], [x + 8, b - 93], [x + 17, b - 86], [x + 21, b - 76], [x + 15, b - 69], [x + 4, b - 65], [x - 9, b - 66], [x - 20, b - 74]], '#c0c8d2', (p, q, c) => { const dx = p - x + 1, dy = (q - b + 80) * 1.3, r = Math.max(Math.hypot(dx, dy), (Math.abs(dx) + Math.abs(dy)) * 0.75), a = Math.atan2(dy, dx) / 6.2832 * 10; return Math.abs(a - Math.round(a)) * r < 0.55 ? tone(c, -0.3) : Math.floor(r) % 9 === 0 ? tone(c, -0.24) : r < 9 ? tone(c, -0.22) : dx + dy < -14 ? tone(c, -0.12) : dx + dy > 16 ? tone(c, 0.24) : c; }, { light: -0.2, shade: -0.35 });
  bar([[x - 1, b - 79, 1.4], [x - 8, b - 88, 1.2]], '#5c6680'); quad(x - 11, b - 92, 5, 5, on ? MINT : '#5c4a5a'); if (hash(1, 2, 3) && on) for (let k = 0; k < 2; k++) { const r = 4 + (f + k * 4) % 8; for (let i = -r; i <= 0; i++) { if (r > 9 && i % 2) continue; raw(x - 9 + i - 1, b - 90 - r - i, r > 7 ? LIVE : PALE); } }
  b -= 22; led(x - 1, b - 38, (f >> 2) % 2 ? '#ff6a6a' : '#6a3a4a', 3, 2); growth(x - 11, x + 11, b - 13, VERDI, 0.5, 5, 6); drift(x - 22, x + 22, b, '#458c90', 3, 6);
});

/** ROOT, the great CPU: a hall on pillars of gold, with the die under its lid; low enough to be seen whole from its door. f: 0 to 7. */
export const root = (on, f) => kept(`root ${on} ${on ? f : f >> 2}`, 132, 96, (x, b) => {
  const col = '#5c4a78', x0 = x - 52, W = 104;
  quad(x0 - 6, b - 6, W + 12, 6, '#4a4668', sheet); quad(x0 - 3, b - 10, W + 6, 4, '#66628a'); rect(x0 + 1, b - 23, W - 2, 14, VOID);
  for (let i = 0; i < 13; i++) { const q = x0 + 3 + i * 8; if (i === 6) continue; quad(q, b - 22, 4, 12, GOLD, (p, y, c) => (p === q ? tone(c, 0.4) : p === q + 3 ? tone(c, -0.3) : c)); quad(q - 1, b - 12, 6, 3, '#b88c40'); } // pins, thick as pillars
  rect(x0 + 49, b - 22, 7, 12, on ? '#2f8f74' : '#0e0c20'); if (on) { rect(x0 + 51, b - 21, 3, 11, MINT); rect(x0 + 52, b - 21, 1, 11, PALE); }
  const yt = b - 41; quad(x0 - 1, yt, W + 2, 19, tone(col, -0.24), (p, y, c) => { const k = y - yt; return k === 9 ? tone(c, -0.34) : k === 10 || k === 0 ? tone(c, 0.18) : hash(p >> 4, k > 9 ? 1 : 0, 64) < 0.3 ? tone(c, -0.1) : c; }); print('ROOT', x - 23, yt + 2, on ? PALE : GOLD, 3); for (let i = 0; i < 4; i++) { led(x0 + 6 + i * 6, yt + 7, on && (f + i) % 4 ? MINT : i === 1 && f > 3 ? AMBER : '#3c3458', 3, 2); led(x0 + W - 27 + i * 6, yt + 7, on && (f + i * 3) % 4 ? MINT : '#3c3458', 3, 2); }
  quad(x0 - 1, yt - 40, W + 2, 40, col, resin); for (let i = 0; i < 24; i++) { rect(x0 + 5 + i * 4, yt - 38, 2, 2, GOLD); rect(x0 + 5 + i * 4, yt - 3, 2, 2, GOLD); } for (let i = 0; i < 7; i++) { rect(x0 + 1, yt - 33 + i * 4, 3, 2, GOLD); rect(x0 + W - 4, yt - 33 + i * 4, 3, 2, GOLD); }
  quad(x - 34, yt - 34, 68, 29, GOLD, (p, y, c) => (hash(p >> 3, y >> 2, 65) < 0.18 ? tone(c, -0.12) : c)); quad(x - 29, yt - 31, 58, 23, '#1d2a40', null, { light: -0.3, shade: 0 });
  for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) { const q = x - 27 + i * 8, y = yt - 29 + j * 7, hot = on && (i * 3 + j * 5 + f) % 8 < 4, big = i === 3 && j === 1; quad(q, y, 6, 5, big ? (on ? PALE : '#4a5a7a') : hot ? LIVE : on ? '#2f8f74' : ['#34466a', '#3c4a62', '#2c3c5c'][(i * 5 + j * 3) % 3], (p, z, c) => (z % 2 && !big ? tone(c, -0.16) : c), { bare: true, light: 0.24 }); }
  if (!on) { let q = x - 24, y = yt - 30; for (let i = 0; i < 40 && y < yt - 9; i++) { raw(q, y, '#0c0a1c'); raw(q + 1, y, '#8a9ab8'); q += hash(i, 1, 66) < 0.8 ? 1 : 0; y += hash(i, 2, 66) < 0.52 ? 1 : 0; } }
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const y = b - 10 - i * 9, q = x + s * 57 - 5; quad(q, y - 2, 11, 3, '#8a98b0'); rect(q + 1, y + 2, 9, 5, '#2a2848'); rect(q + 3, y + 2, 2, 5, COPPER); rect(q + 7, y + 2, 2, 5, '#8c5434'); } // the coolers either side
  growth(x0, x0 + 26, yt + 1, VERDI, 0.7, 11, 7); growth(x0 + W - 24, x0 + W, yt + 1, VERDI, 0.7, 9, 9); growth(x0, x0 + W, yt - 39, VERDI, 0.3, 6, 8);
});
/** The vault: a computer in armour, with one square lock. s: 0 sealed, 1 awake, 2 emptied; f 0 or 1. */
export const vault = (s, f) => kept(`vault ${s} ${f}`, 48, 58, (x, b) => {
  quad(x - 18, b - 40, 36, 40, '#5a6884', sheet); poly([[x - 18, b - 40], [x - 14, b - 49], [x + 14, b - 49], [x + 18, b - 40]], '#7a88a4'); quad(x - 13, b - 34, 26, 29, '#3c4664', (p, y, c) => ((p + y) % 9 === 0 ? tone(c, 0.1) : c)); for (const [i, j] of [[-16, -38], [14, -38], [-16, -4], [14, -4]]) rect(x + i, b + j, 2, 2, '#a4b2c8');
  quad(x - 7, b - 26, 14, 14, '#8a98b4'); quad(x - 4, b - 23, 8, 8, s === 2 ? '#3f9a7c' : s && f ? '#ff6a6a' : '#2a2848'); for (const [i, j, w, h] of [[-10, -20, 3, 2], [7, -20, 3, 2], [-1, -29, 2, 3], [-1, -12, 2, 3]]) rect(x + i, b + j, w, h, '#a4b2c8');
  for (let k = 0; k < 5; k++) led(x - 13 + k * 6, b - 46, s === 2 ? MINT : f || k % 2 ? '#e0505c' : '#7a3444', 2, 2); growth(x - 17, x + 17, b - 39, VERDI, 0.4, 7, 9);
});

/** Servers, in fours: no two of a row in the same state. f: 0 to 3. */
export const server = (v, on, f) => kept(`server ${v} ${on} ${on ? f : f >> 1}`, 30, 52, (x, b) => {
  const c = ['#5a6688', '#66628a', '#4e6a80', '#6e6478'][v], h = [36, 36, 30, 36][v], y = b - h; poly([[x - 9, y], [x - 7, y - 8], [x + 9, y - 8], [x + 9, y]], tone(c, 0.24)); quad(x - 9, y, 18, h, tone(c, -0.1)); quad(x - 7, y + 2, 14, h - 5, '#23213e', null, { light: -0.2, shade: 0 });
  for (let k = 0; k * 6 < h - 9; k++) { const q = y + 3 + k * 6, out = v === 1 && k === 3 ? 2 : 0; if (v === 3 && k === 2) { line(x - 5, q, x + 2, q + 4, '#d0574a'); line(x + 4, q, x, q + 5, '#4a78c4'); continue; } quad(x - 6, q + out, 12, 4, out ? tone(c, 0.24) : tone(c, 0.04)); for (let i = 0; i < 3; i++) rect(x - 5 + i * 2, q + 1 + out, 1, 1, on && (f + k + i * 2) % 4 < 2 ? (i ? MINT : AMBER) : k === 1 && v === 2 && f > 1 && !i ? AMBER : '#23213e'); rect(x + 2, q + 1 + out, 3, 2, tone(c, -0.36)); }
  if (v === 0) growth(x - 8, x + 8, y + 1, VERDI, 0.7, 10, 3); else growth(x - 8, x + 8, y + 1, VERDI, 0.3, 6, 3 + v); if (v === 3) { line(x + 9, b - 6, x + 12, b, '#d0574a'); line(x + 12, b, x + 14, b, '#d0574a'); }
});

// ---- the floor of the story
/** One tile of the core's circuit: which sides its copper meets (1 north, 2 east, 4 south, 8 west), is it alive, are you on it. */
export const tile = (m, lit, here, alt) => picture(`circuit tile ${m} ${lit} ${here} ${alt}`, 15, 15, () => {
  const base = here ? '#5c78a4' : alt ? '#46507a' : '#3e476e'; rect(0, 0, 15, 15, tone(base, -0.42)); rect(1, 1, 13, 13, base); rect(1, 1, 13, 1, tone(base, here ? 0.6 : 0.2)); rect(1, 1, 1, 13, tone(base, here ? 0.6 : 0.14)); if (here) { rect(1, 13, 13, 1, tone(base, 0.6)); rect(13, 1, 1, 13, tone(base, 0.6)); } for (const [a, b] of [[2, 2], [12, 2], [2, 12], [12, 12]]) raw(a, b, tone(base, -0.3));
  const arms = [[1, 5, 0, 5, 9], [2, 6, 5, 9, 5], [4, 5, 6, 5, 9], [8, 0, 5, 9, 5]], c = lit ? LIVE : '#a86c40', hi = lit ? PALE : '#d89a60', lo = lit ? '#2f8f74' : '#6e4430';
  for (const [bit, x, y, w, h] of arms) if (m & bit) rect(x, y, w, h, INK); rect(5, 5, 5, 5, INK);
  for (const [bit, x, y, w, h] of arms) if (m & bit) { if (h === 9) { rect(x + 1, y, 3, h, c); rect(x + 1, y, 1, h, hi); rect(x + 3, y, 1, h, lo); } else { rect(x, y + 1, w, 3, c); rect(x, y + 1, w, 1, hi); rect(x, y + 3, w, 1, lo); } } rect(6, 6, 3, 3, hi); raw(7, 7, lit ? '#ffffff' : lo);
});
/** The frame the tiles lie in, 4 by 3 of them. */
export const bed = () => picture('circuit bed', 68, 53, () => { quad(1, 1, 66, 51, '#6a7694', sheet); rect(4, 4, 60, 45, VOID); });
/** A stub of the line in or out. */
export const stub = lit => picture(`circuit stub ${lit}`, 9, 5, () => { rect(0, 0, 9, 5, INK); rect(0, 1, 9, 3, lit ? LIVE : '#a86c40'); rect(0, 1, 9, 1, lit ? PALE : '#d89a60'); });
/** A plate that sends you to the next machine that is awake. */
export const jump = on => kept(`jump ${on}`, 28, 21, (x, b) => { const cut = (a, y0, y1, k) => [[x - a, y0 + k], [x - a + k, y0], [x + a - k, y0], [x + a, y0 + k], [x + a, y1 - k], [x + a - k, y1], [x - a + k, y1], [x - a, y1 - k]]; poly(cut(12, b - 15, b, 4), '#6a7694'); poly(cut(9, b - 13, b - 3, 3), on ? '#2f8f74' : '#33405a', null, { light: -0.3, shade: 0.1 }); poly(cut(6, b - 11, b - 5, 2), on ? LIVE : '#26304a', null, { bare: true }); if (on) rect(x - 3, b - 9, 6, 2, PALE); for (const s of [-11, 9]) rect(x + s, b - 9, 2, 3, on ? MINT : '#4a5674'); });
export const PADS = ['#4cc890', '#e8a848', '#d85c78', '#5a8ee0'];
/** One of the antenna's four pads, 20 by 15. s: 0 quiet, 1 lit, 2 wrong. */
export const chime = (k, s) => picture(`circuit chime ${k} ${s}`, 20, 15, () => { const c = s === 2 ? '#c43c4c' : PADS[k]; rect(0, 0, 20, 15, INK); rect(1, 1, 18, 13, '#8a98b0'); rect(1, 1, 18, 1, '#d0d8e4'); rect(1, 13, 18, 1, '#5a6684'); rect(2, 2, 16, 11, INK); const d = s ? c : mix(c, '#23213e', 0.5); rect(3, 3, 14, 9, d); rect(3, 3, 14, 1, tone(d, s ? 0.6 : 0.2)); rect(3, 3, 1, 9, tone(d, 0.2)); if (s) rect(6, 5, 8, 5, tone(c, 0.55)); const mark = [[[9, 5], [8, 6], [9, 6], [10, 6], [9, 7], [9, 8], [9, 9]], [[7, 6], [8, 6], [9, 6], [10, 6], [11, 6], [7, 8], [8, 8], [9, 8], [10, 8], [11, 8]], [[8, 5], [11, 5], [9, 6], [10, 6], [9, 7], [10, 7], [8, 8], [11, 8]], [[7, 7], [8, 6], [9, 5], [10, 5], [11, 6], [12, 7], [8, 8], [11, 8], [9, 9], [10, 9]]][k]; for (const [a, b] of mark) raw(a, b, s ? '#ffffff' : tone(d, 0.5)); });
export const rod = f => kept(`rod ${f}`, 16, 28, (x, b) => { for (let y = b - 20; y <= b; y++) { rect(x - 2, y, 1, 1, INK); rect(x - 1, y, 3, 1, y % 5 === 0 ? '#8a5a34' : COPPER); raw(x - 1, y, '#f0b880'); rect(x + 2, y, 1, 1, INK); } quad(x - 4, b - 22, 9, 4, '#a4b2c8'); line(x + 4, b - 20, x + 6, b - 12, '#d8c040'); line(x + 6, b - 12, x + 4, b - 7, '#3f9a5c'); if (f) { rect(x - 1, b - 25, 2, 2, PALE); raw(x + 2, b - 24, PALE); } });
export const shard = f => kept(`data ${f}`, 18, 24, (x, b) => { poly([[x, b - 20], [x + 5, b - 12], [x + 3, b - 3], [x - 3, b - 3], [x - 5, b - 11]], '#6cdcc4', null, { edge: '#1f5468' }); poly([[x, b - 19], [x + 1, b - 11], [x - 2, b - 4], [x - 4, b - 11]], '#c0fcec', null, { bare: true, light: 0, shade: 0 }); rect(x - 3, b - 3, 7, 3, GOLD); for (let i = 0; i < 3; i++) raw(x - 2 + i * 2, b - 2, '#8a6a34'); if (f) { raw(x + 4, b - 18, PALE); raw(x + 5, b - 19, PALE); raw(x + 6, b - 18, PALE); raw(x + 5, b - 17, PALE); } });

// ---- what crawls: 3 px a dot
/** The bugs are strips of a torn picture, out of line with each other, with two curly brackets to bite with. */
const BRACE = ['..##', '.##.', '.#..', '##..', '#...', '##..', '.#..', '.##.', '..##'];
/** A bug: the little cousin of the one in the vault, on legs of broken trace. f: 0 or 1. */
export const bug = f => picture(`bright bug ${f}`, 34, 25, () => {
  const x = 17, b = 22, E = '#0c1f24', thin = (p, c) => { for (let i = 1; i < p.length; i++) line(p[i - 1][0] - 1, p[i - 1][1] - 1, p[i][0] - 1, p[i][1] - 1, E, 3); for (let i = 1; i < p.length; i++) line(...p[i - 1], ...p[i], c); };
  for (const [a, k, t, h, o] of [[-5, -10, -14, 9, 0], [5, 10, 14, 7, 1], [-5, -9, -10, 3, 1], [5, 11, 12, 1, 0]]) { const u = (o + f) % 2, ky = b - 8 - h + u; thin([[x + a, b - 9], [x + k, ky], [x + t, b - u * 2]], '#86c4a8'); rect(x + k, ky, 2, 1, '#d69a58'); }
  const strip = (l, r, y, h, c) => { rect(x + l - 1, y - 1, r - l + 2, h + 2, E); rect(x + l, y, r - l, h, c); rect(x + l, y, r - l, 1, tone(c, 0.4)); rect(x + r - 2, y + 1, 2, h - 1, tone(c, -0.3)); };
  strip(-3, 4, b - 18, 2, '#5b8f84'); strip(-7 - f, 4 - f, b - 15, 3, '#437a70'); strip(-5 + f, 8 + f, b - 11, 3, '#80587e'); strip(-6, 5, b - 7, 3, '#437a70');
  raw(x - 10 - f, b - 14, '#5b8f84'); raw(x + 10 + f, b - 10, '#a07a9c'); rect(x - 3, b - 9, 6, 7, E);
  for (const [i, j] of [[0, -18], [0, -17], [1, -16], [1, -15], [0, -14], [-1, -13], [0, -12], [1, -11], [1, -10], [0, -9], [-1, -8], [-1, -7], [0, -6], [1, -5], [0, -4]]) raw(x + i, b + j, f && j % 2 ? '#b83c3c' : '#ff6a58');
  for (const edge of [true, false]) BRACE.forEach((r, j) => [...r].forEach((c, i) => { if (c === '#') for (const [X, d] of [[x - 7 - f, 1], [x + 7 + f, -1]]) { const p = X + d * i, y = b - 9 + j; if (edge) rect(p - 1, y - 1, 3, 3, E); else raw(p, y, i > 1 || j < 3 ? '#f2efd4' : '#bcc4a4'); } }));
});
/** Static moths: wings of white noise. f: 0 to 3. */
export const moth = f => kept(`moth ${f}`, 24, 18, (x, b) => { const up = f % 2; for (const s of [-1, 1]) for (let j = 0; j < 9; j++) { const w = Math.round((up ? 9 - Math.abs(j - 3) * 1.3 : 7 - Math.abs(j - 5) * 1.1)); for (let i = 1; i < w; i++) { const h = hash(i * s + 20, j + f * 13, 67); raw(x + s * i, b - 12 + j - (up ? 2 : 0) + (i >> 2) * (up ? -1 : 1), i === w - 1 ? INK : h < 0.3 ? '#4a4868' : h < 0.62 ? '#a4a8bc' : h < 0.92 ? '#e8ecf0' : MINT); } } rect(x - 1, b - 12, 2, 9, INK); raw(x - 1, b - 10, '#6a6a8c'); raw(x, b - 7, '#6a6a8c'); raw(x - 2, b - 14, INK); raw(x + 1, b - 14, INK); }, 0);

const WIRES = [['#c4504c', '#ec9280', '#7c2c40'], ['#4a78c4', '#92b6ee', '#2a4480'], ['#d0a03c', '#f4d684', '#80582c'], ['#8a56a0', '#c89adc', '#4c3064'], ['#77869a', '#b4c2cc', '#46526c']];
/** A wire snake: two live wires that go round each other, with nothing in between. Where they come apart in front, bare, is the bite. */
export function snake(ctx, k, i, cx, cy, clock) {
  const S = v => Math.round(v / 4) * 4, box = (x, y, w, h, q) => { ctx.fillStyle = q; ctx.fillRect(x, y, w, h); }, p = [], wire = [WIRES[i % 4], WIRES[4]];
  let len = 0; for (let j = 1; j < k.body.length; j++) { const [a, b] = k.body[j - 1], [c, d] = k.body[j], l = Math.hypot(c - a, d - b); if (l) for (let q = (4 - len % 4) % 4; q < l; q += 4) p.push([a + (c - a) * q / l, b + (d - b) * q / l, len + q]); len += l; }
  if (!p.length) p.push([...k.body[0], 0]);
  const way = [[1, 0], [0, 1], [-1, 0], [0, -1]][k.dir], turn = p.map((_, j) => { const [a, b] = p[Math.max(0, j - 5)], [c, d] = p[Math.min(p.length - 1, j + 5)], l = Math.hypot(a - c, b - d); return l ? [(a - c) / l, (b - d) / l] : way; });
  const dots = p.flatMap(([x, y, s], j) => [0, 1].map(w => { const a = s * 0.062 + clock * 0.06 + w * Math.PI, wide = 14 * Math.min(1, 0.45 + (len - s) / 60), v = Math.sin(a) * wide, [dx, dy] = turn[j]; return { w, s, up: Math.cos(a), x: S(x - dy * v - cx), y: S(y + dx * v - cy) }; }));
  ctx.globalAlpha = 0.34; ctx.fillStyle = '#0a0a18'; const lay = new Set(); for (const [x, y] of p) { const X = S(x - cx), Y = S(y - cy) + 12, id = `${X} ${Y}`; if (!lay.has(id)) { lay.add(id); ctx.fillRect(X - 4, Y, 4, 4); } } ctx.globalAlpha = 1;
  for (const over of [false, true]) {
    const l = dots.filter(q => q.up >= 0 === over); for (const q of dots) if (over ? q.up > 0.35 : q.up <= 0.35) box(q.x - 6, q.y - 6, 12, 16, INK);
    for (const q of l) box(q.x - 4, q.y - 4, 8, 8, wire[q.w][over ? 1 : 0]);
    for (const q of l) box(q.x - 4, q.y, 8, 8, wire[q.w][over ? 0 : 2]); // (what is left of the first is its lit back)
    if (over) for (const q of l) if (q.w === 0 && (q.s + clock * 2) % 72 < 8) box(q.x - 4, q.y - 4, 8, 8, PALE);
  }
  // in front: a collar on each, then bare copper, bent in like a pair of tongs
  const [hx, hy] = [S(k.body[0][0] - cx), S(k.body[0][1] - cy)], [dx, dy] = way, open = clock % 40 < 20 ? 0 : 4, at = (f, o) => [S(hx + dx * f - dy * o), S(hy + dy * f + dx * o) - 4];
  for (const pass of [0, 1]) for (const w of [0, 1]) {
    const o = w ? -1 : 1, [c, hi] = wire[w];
    [[0, 6], [4, 10], [8, 12 + open], [12, 14 + open], [16, 14 + open], [20, 14 + open], [24, 12 + open], [28, 8 + open], [32, 4 + open]].forEach(([f, q], j) => { const [x, y] = at(f, q * o), r = j < 4 ? 6 : 4; if (!pass) box(x - r - 4, y - r - 4, r * 2 + 8, r * 2 + 8, INK); else if (j < 4) { box(x - 6, y - 6, 12, 12, c); box(x - 6, y - 6, 12, 4, hi); } else { box(x - 4, y - 4, 8, 8, j === 4 ? '#8a5230' : '#d69058'); if (j > 4) box(x - 4, y - 4, 4, 4, '#ffd8a0'); } });
  }
  if (clock % 24 < 9) for (const [f, o] of [[26, -6], [30, -2], [26, 2], [30, 6], [34, 0]]) { const [x, y] = at(f, o); box(x - 2, y - 2, 4, 4, o === 2 ? '#ffffff' : (clock >> 2) % 2 ? MINT : PALE); }
}
