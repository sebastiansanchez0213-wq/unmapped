// Osseon's docks: crooked boardwalks out over the acid, made of thick boards that nobody cut to the same length. Each
// is one picture, painted when you first come near, 6 px a dot like the towns. The lamps and the boats move on top of it.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as O from '../sim/osseon.js';
import { picture, hash, tone, rect, raw, line, quad, lump, poly } from './dots.js';

const D = 6, BOARD = 4; // a board is 4 dots deep
const WOOD = ['#8a5c38', '#7a4e30', '#966842', '#6e4630', '#83603f'], OLD = '#6f6252', NEW = '#b08250', GAP = '#24150f', INK = { edge: '#24150f' };
const snap = v => Math.round(v / D) * D;
const box = p => ({ x: snap(p.x) - 58 * D, y: snap(p.top) - 14 * D, w: 116, h: Math.ceil((p.bottom - p.top) / D) + 24 });

/** The boards of one dock from its far end to the shore: [row, first dot, last dot, which]. */
function boards(p) {
  const b = box(p), out = [];
  for (let n = 0, y = 14; y * D + b.y < p.bottom; n++, y += BOARD) {
    const wy = b.y + (y + 2) * D, c = (O.pierCentre(p, wy) - b.x) / D, hw = O.pierHalf(p, wy) / D;
    out.push([y, Math.round(c - hw + hash(n, p.i, 1) * 3 - 1.5), Math.round(c + hw + hash(n, p.i, 2) * 3 - 1.5), n]);
  }
  return out;
}
const post = (x, y, tall, seed) => {
  quad(x - 2, y - tall, 4, tall + 3, '#6a4429', (u, v, c) => (hash(u, v >> 1, seed) < 0.2 ? tone(c, -0.2) : c), INK); rect(x - 2, y - tall, 4, 2, '#b98a58');
  if (hash(seed, 3) < 0.45) { rect(x - 2, y - tall + 4, 4, 1, '#c9ac74'); rect(x - 2, y - tall + 5, 4, 1, '#8f7548'); } // rope wound round it
  if (hash(seed, 4) < 0.5) { rect(x - 2, y, 4, 2, '#3f7a62'); raw(x + 1, y - 1, '#3f7a62'); } // weed at the waterline
};
const crate = () => picture('dock crate', 15, 15, () => { quad(1, 3, 12, 10, '#8f6238', (u, v, c) => (v === 7 || v === 8 ? tone(c, -0.16) : u === 4 || u === 9 ? tone(c, -0.26) : c), INK); rect(1, 3, 12, 2, '#c0925c'); });
const barrel = () => picture('dock barrel', 13, 15, () => { lump(6, 8, 5, 6, '#7d5232', (u, v, c) => (v === 5 || v === 11 ? '#4d5560' : u % 3 === 0 ? tone(c, -0.2) : c), { ...INK, n: 3.4, k: 0 }); lump(6, 3, 4, 1.6, '#a87a4a', null, { ...INK, k: 0 }); });
const coil = () => picture('dock coil', 13, 9, () => { lump(6, 5, 5, 3, '#c2a268', (u, v, c) => ((u + v) % 3 === 0 ? tone(c, -0.26) : c), { edge: '#4a341c', k: 0 }); rect(5, 4, 3, 1, '#4a341c'); });
const boat = () => picture('dock boat', 25, 38, () => {
  poly([[12, 1], [20, 9], [21, 28], [17, 35], [7, 35], [3, 28], [4, 9]], '#7a4c30', null, INK);
  poly([[12, 5], [17, 11], [18, 27], [15, 32], [9, 32], [6, 27], [7, 11]], '#3a241a', null, { bare: true, light: 0, shade: 0.2 });
  for (const y of [13, 24]) quad(6, y, 12, 3, '#a8784a', null, INK); line(18, 6, 15, 30, '#c9a06a'); poly([[13, 28], [17, 28], [16, 35], [13, 35]], '#c9a06a', null, INK); // two seats and an oar
});
const lampPost = () => picture('dock lamp', 15, 26, () => { quad(5, 4, 3, 20, '#5e3d26', null, INK); rect(5, 4, 8, 2, '#6a4429'); quad(9, 7, 5, 6, '#2e2620', null, INK); });

function deck(p) {
  const b = box(p);
  return picture(`dock deck ${p.i}`, b.w, b.h, () => {
    const rows = boards(p), mid = y => (O.pierCentre(p, b.y + y * D) - b.x) / D;
    for (const [y] of rows) for (const s of [-1, 1]) rect(mid(y) + s * 7 - 1, y, 3, BOARD, (y >> 2) % 2 ? '#2f1d14' : '#38241a'); // the beams below, seen through the gaps
    for (const [y, x0, x1, n] of rows) {
      const r = hash(n, p.i, 7); if (r < 0.035 && n > 4) continue; // one has fallen in
      const c = r > 0.93 ? NEW : r > 0.8 ? OLD : WOOD[Math.floor(hash(n, p.i, 8) * WOOD.length)], cut = r < 0.1 ? Math.round(4 + hash(n, 9) * 7) : 0, a = x0 + (n % 2 ? cut : 0), z = x1 - (n % 2 ? 0 : cut) + (r > 0.74 && r < 0.8 ? 3 : 0);
      rect(a, y, z - a, 1, tone(c, 0.24)); rect(a, y + 1, z - a, 2, c); rect(a, y + 3, z - a, 1, GAP);
      for (let x = a; x < z; x++) if (hash(x >> 2, n, p.i + 11) < 0.2) raw(x, y + 1 + (n + (x >> 2)) % 2, tone(c, -0.16)); // its grain
      raw(a, y, tone(c, -0.1)); raw(z - 1, y + 1, tone(c, -0.26)); raw(z - 1, y + 2, tone(c, -0.26));
      for (const x of [a + 2, z - 4]) raw(x, y + 1, '#2c1c14'); // nails
      if (cut) { raw(n % 2 ? a - 1 : z, y + 1, tone(c, -0.1)); raw(n % 2 ? a - 2 : z + 1, y + 2, GAP); } // splinters
      if (hash(n, p.i, 12) < 0.12) { const u = hash(n, 13) < 0.5 ? a + 1 : z - 6; rect(u, y + 1, 5, 2, '#58734a'); rect(u + 1, y, 3, 1, '#7d9a5e'); } // moss
    }
    for (const s of [-1, 1]) { // the posts, and the rope that hangs from one to the next
      let was = null;
      for (let y = 16 + Math.floor(hash(p.i, 5 + s) * 6); y < b.h - 12; y += 21 + Math.floor(hash(y, p.i, 14) * 9)) {
        const x = Math.round(mid(y) + s * (O.pierHalf(p, b.y + y * D) / D + 3)), tall = 7 + Math.floor(hash(y, p.i, 15) * 4), top = [x, y - tall + 4];
        if (was) for (let k = 0; k <= 30; k++) { const u = k / 30, rx = was[0] + (top[0] - was[0]) * u + s * Math.sin(u * Math.PI) * 2, ry = was[1] + (top[1] - was[1]) * u; raw(rx, ry, k % 4 === 0 ? '#8f7548' : '#c9ac74'); }
        was = top; post(x, y, tall, y * 7 + p.i + s);
      }
    }
  });
}
/** Where a dock's lamps are, and its odds and ends: found once. */
const fittings = new Map();
function fitted(p) {
  let f = fittings.get(p.i); if (f) return f; const at = (y, side, out) => [snap(O.pierCentre(p, y) + side * (O.pierHalf(p, y) + out)), snap(y)];
  f = { lamps: [at(p.top + 40, -1, 12), at(p.top + 470, 1, 12), at(p.shore + 40, -1, 12)], things: [[barrel, ...at(p.top + 66, 1, -34)], [crate, ...at(p.top + 60, 1, -92)], [coil, ...at(p.top + 116, -1, -44)], [barrel, ...at(p.shore + 130, 1, -30)]], boat: p.i % 2 ? null : at(p.top + 330, p.i ? -1 : 1, 92) };
  if (p.i === 0) { const [kx, ky] = O.KEEPER; f.lamps.push([snap(kx - 78), snap(ky + 6)]); f.things.push([crate, snap(kx + 58), snap(ky + 12)], [crate, snap(kx + 52), snap(ky - 34)], [barrel, snap(kx - 52), snap(ky - 40)]); }
  fittings.set(p.i, f); return f;
}
const put = (ctx, c, x, y, ox, oy) => ctx.drawImage(c, snap(x - c.width * D / 2) - ox, snap(y - c.height * D) - oy, c.width * D, c.height * D);
const shadows = new Map();
/** The same picture all in one dark colour. */
function shadowOf(key, c) { let s = shadows.get(key); if (!s) { s = Object.assign(document.createElement('canvas'), { width: c.width, height: c.height }); const k = s.getContext('2d'); k.drawImage(c, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = '#061a22'; k.fillRect(0, 0, c.width, c.height); shadows.set(key, s); } return s; }

export function paintDocks(g, ox, oy, clock) {
  const ctx = g.ctx; ctx.imageSmoothingEnabled = false;
  for (const p of O.PIERS) {
    const b = box(p); if (b.x > ox + W || b.x + b.w * D < ox || b.y > oy + H || b.y + b.h * D < oy) continue;
    const c = deck(p), f = fitted(p), x = b.x - ox, y = b.y - oy;
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, Math.max(0, p.shore - 6 - oy)); ctx.clip(); ctx.globalAlpha = 0.34; ctx.drawImage(shadowOf(p.i, c), x + 2 * D, y + 3 * D, b.w * D, b.h * D); ctx.restore(); // its shadow on the water
    if (f.boat) { const up = Math.floor(clock / 40) % 2 * D; ctx.globalAlpha = 0.34; put(ctx, shadowOf('boat', boat()), f.boat[0] + D, f.boat[1] + 2 * D, ox, oy); ctx.globalAlpha = 1; put(ctx, boat(), f.boat[0], f.boat[1] - up, ox, oy); }
    ctx.drawImage(c, x, y, b.w * D, b.h * D);
    for (const [what, u, v] of f.things) put(ctx, what(), u, v, ox, oy);
    for (const [u, v] of f.lamps) {
      if (v < oy - 60 || v > oy + H + 200) continue; const low = Math.floor(clock / 14 + u) % 6 === 0, lx = u + 4 * D - ox, ly = v - 16 * D - oy;
      ctx.fillStyle = 'rgba(255,190,90,0.10)'; for (const [r, h] of [[14, 9], [9, 12], [11, 6]]) ctx.fillRect(lx - r * D, ly - h * D + 2 * D, r * 2 * D, h * 2 * D);
      put(ctx, lampPost(), u, v, ox, oy); ctx.fillStyle = low ? '#ffb84a' : '#ffd97a'; ctx.fillRect(lx - D, ly - D, 3 * D, 4 * D); ctx.fillStyle = '#fff4c8'; ctx.fillRect(lx, ly + (low ? D : 0), D, 2 * D);
    }
  }
}
