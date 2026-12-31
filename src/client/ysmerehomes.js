// The houses of Ysmere, six pixels to a dot. The Lusk build the way a clockmaker would: towers like grandfather clocks,
// cuckoo houses, hourglasses to live under, a mill of cogs, the House of Hours. The ruin is the same houses two thousand
// years on, fallen in and grown over. The first city, before them, was silver.

import { picture, tone, mix, hash, noise, part, poly, quad, lump, bar, rect, raw, get, line, rough } from './dots.js';
import { KINDS } from '../sim/ysmereplan.js';
import { MID } from './ysmerestreets.js';
import { face } from './timeclocks.js';
import { crown } from './timethings.js';

const TAU = Math.PI * 2;
export const INK = { edge: '#2a1822' }, SOFT = { ...INK, light: 0.16, shade: 0.2 };
export const BRASS = '#d6a03c', SHINE = '#f8dc8e', NIGHT = '#2b1d29', LAMP = '#ffcb72';
/** Room left round a house in its picture, and under its foot. */
export const PAD = 13, FOOT = 5;

// ---- colours: every quarter of the city has its own roofs
export const ROOFS = [['#b8503e', '#a4443c', '#c66a48'], ['#6d8c4a', '#87984e', '#567c56'], ['#84507e', '#9a5c86', '#6d4676'], ['#c48c3c', '#b27636', '#a5643a'], ['#3e8580', '#4f968c', '#35707a'], ['#4c5da0', '#5d6db0', '#424f8c'], ['#3f8ea4', '#58a4b2', '#467ba0'], ['#5c5298', '#6e60aa', '#4c5da0']];
const WALLS = ['#e4c08a', '#eed8ac', '#d6a47c', '#dcc8a0', '#e8c99c'], WOODS = ['#85523a', '#744334', '#946240'], DOORS = ['#a5523c', '#3f7c7c', '#7a4a34', '#54649c', '#8a6a34'];
export const quarter = (x, y) => Math.floor(((Math.atan2(y - MID[1], x - MID[0]) + TAU) % TAU) / TAU * 8) % 8;
export const faded = c => mix(c, '#8d8c7c', 0.52);
function dress([, x, foot, w, , n], old) {
  const of = (list, s) => list[Math.floor(hash(n, s, 71) * list.length)], o = { n, old, C: of(WALLS, 1), R: of(ROOFS[quarter(x + w / 2, foot)], 2), W: of(WOODS, 3), D: of(DOORS, 4), T: '#f4e2ba', S: '#b39a80' };
  if (old) for (const k of 'CRWDTS') o[k] = faded(o[k]); return o;
}

// ---- what they are made of
export const plaster = s => (u, v, c) => { const n = noise(u, v, 11, s); if (n > 0.74) { const r = Math.floor(v / 3); return v % 3 === 0 || (u + (r & 1) * 2 + 80) % 5 === 0 ? tone(c, -0.2) : tone(c, -0.08); } return n < 0.24 ? tone(c, 0.1) : c; }; // (here and there it has come off the bricks)
export const brick = s => (u, v, c) => { const r = Math.floor(v / 4), k = u + (r & 1) * 3 + 90; return v % 4 === 0 || k % 7 === 0 ? tone(c, -0.2) : hash(Math.floor(k / 7), r, s) < 0.25 ? tone(c, -0.09) : c; };
export const tiles = s => (u, v, c) => { const r = Math.floor(v / 4), q = hash(Math.floor((u + (r & 1) * 3 + 90) / 6), r, s); return v % 4 === 3 ? tone(c, -0.26) : v % 4 === 0 ? tone(c, 0.12) : q < 0.18 ? tone(c, -0.12) : q > 0.9 ? tone(c, 0.12) : c; };
const slats = s => (u, v, c) => { const q = hash(Math.floor(u / 4), Math.floor((v + Math.floor(u / 4) * 3) / 6), s); return ((u % 4) + 4) % 4 === 0 ? tone(c, -0.22) : q < 0.18 ? tone(c, -0.12) : q > 0.9 ? tone(c, 0.1) : c; };
export const planks = (u, v, c) => (u % 4 === 0 ? tone(c, -0.24) : hash(u >> 2, v >> 3, 24) < 0.22 ? tone(c, -0.1) : c);

let marks = [];
const wall = (x, y, w, h, o, c = o.C, foot = true) => { quad(x, y, w, h, c, plaster(o.n), SOFT); if (foot) for (let u = x; u < x + w; u++) for (let v = y + h - 3; v < y + h; v++) raw(u, v, tone(o.S, u === x ? 0.2 : u === x + w - 1 ? -0.25 : (u + (v & 1) * 3) % 7 === 0 || v === y + h - 1 ? -0.2 : v === y + h - 3 ? 0.14 : 0)); };
/** Shadow under an eave or a ledge. */
const eave = (x, y, w, c, n = 2) => { for (let v = 0; v < n; v++) rect(x, y + v, w, 1, tone(c, v ? -0.16 : -0.34)); };
/** A flat roof with a rim round it, seen from above; y is its back edge. */
function deck(x, y, w, d, o, c = o.C) { quad(x, y, w, d, tone(c, 0.16), null, SOFT); rect(x + 2, y + 2, w - 4, d - 3, tone(c, -0.14)); rect(x + 2, y + 2, w - 4, 1, tone(c, -0.34)); rect(x + 2, y + 2, 1, d - 3, tone(c, -0.26)); for (let k = 0; k < w / 9; k++) raw(x + 4 + Math.floor(hash(k, o.n, 72) * (w - 8)), y + 4 + Math.floor(hash(k, o.n, 73) * (d - 6)), tone(c, -0.24)); }
function door(x, b, o, tall = 11) {
  poly([[x - 4, b], [x - 4, b - tall + 2], [x - 2, b - tall - 1], [x + 3, b - tall - 1], [x + 5, b - tall + 2], [x + 5, b]], o.T, null, INK);
  poly([[x - 2, b], [x - 2, b - tall + 3], [x - 1, b - tall + 1], [x + 2, b - tall + 1], [x + 3, b - tall + 3], [x + 3, b]], o.old ? '#1c141c' : o.D, o.old ? null : (u, v, c) => (u === x ? tone(c, -0.3) : c), { edge: NIGHT, light: o.old ? 0 : 0.2, shade: o.old ? 0 : 0.2 });
  if (!o.old) raw(x + 1, b - 4, SHINE); quad(x - 5, b - 1, 11, 2, tone(o.S, 0.2), null, INK);
}
/** A window, its panes w by h; `lit` ones glow. */
function win(x, y, o, w = 3, h = 5, lit = hash(x, y, o.n) < 0.55) {
  quad(x - 1, y - 1, w + 2, h + 2, o.old ? tone(o.C, 0.12) : o.T, null, INK); rect(x, y, w, h, o.old ? '#231a24' : lit ? '#f0a848' : '#3d5666'); if (o.old) return;
  rect(x, y, w, h >> 1, lit ? LAMP : '#5f8492'); if (lit) raw(x, y, '#fff0c0'); if (w > 3) rect(x + (w >> 1), y, 1, h, tone(o.T, -0.45));
}
const shutters = (x, y, o, w = 3, h = 5) => { if (!o.old) for (const u of [x - 4, x + w + 2]) { rect(u, y - 1, 2, h + 2, o.R); rect(u, y - 1, 1, h + 2, tone(o.R, 0.2)); rect(u, y + h, 2, 1, tone(o.R, -0.3)); } };
const flowers = (x, y, w, o) => { if (o.old) return; rect(x, y, w, 2, o.W); for (let u = 0; u < w; u++) { raw(x + u, y - 1, u % 2 ? '#66783f' : '#8a9750'); if (hash(u, x, o.n) < 0.45) raw(x + u, y - 2, ['#e8604a', '#f4c860', '#e890a8'][o.n % 3]); } };
/** Its clock. In the living city they all go; in the ruin they stopped in the same minute. */
export function clock(x, y, r, o, rim = BRASS) { const was = rough(o.old ? 0.1 : 0); face(x, y, r, o.old ? '#94814f' : rim, o.old ? '#c2b896' : '#f8efd6'); rough(was); if (o.old && hash(o.n, 9) < 0.6) for (let v = -r; v <= r; v++) for (let u = 0; u <= r; u++) if (u + v * 0.6 > r * 0.75 + (hash(v, o.n, 74) - 0.5) * 2 && Math.hypot(u, v) <= r) raw(x + u, y + v, '#2a2026'); marks.push([o.old ? 'stopped' : 'clock', x, y, r]); }
/** Cloth on two poles, in broad stripes. */
export function canopy(x, y, w, h, c, pole) { for (const u of [x, x + w - 1]) rect(u, y + h, 1, pole, '#5e3c2c'); part((u, v) => u > x - 1 && u < x + w + 1 && v > y && v < y + h + (Math.floor((u - x + 40) / 4) % 2 ? 0 : 1), [x - 1, y, x + w + 1, y + h + 1], c, (u, v, q) => { const k = Math.floor((u - x + 40) / 4) % 2 ? '#f2e4c2' : q; return v >= y + h - 2 ? tone(k, -0.14) : k; }, SOFT); }
const pot = (x, b, leaf = '#66783f') => { lump(x + 0.5, b - 5, 2.8, 2.6, leaf, (u, v, c) => (hash(u, v, 75) < 0.3 ? tone(c, 0.2) : c), { edge: '#26361e', k: 0.12 }); quad(x - 1, b - 3, 3, 3, '#b0643e', null, INK); };
export const knob = (x, y, o, h = 3) => { rect(x, y - h, 1, h, o.old ? '#80704a' : BRASS); if (!o.old) raw(x, y - h, SHINE); };
/** A roof with its ridge from left to right: we see the side that slopes to us. y0 is the ridge, y1 the eaves. */
function pitched(x, y0, w, y1, o, hip = 5, c = o.R) { poly([[x - 2, y1], [x + hip, y0], [x + w - hip, y0], [x + w + 2, y1]], c, tiles(o.n), INK); rect(x + hip, y0 - 1, w - hip * 2, 2, tone(c, 0.26)); rect(x + hip, y0 + 1, w - hip * 2, 1, tone(c, -0.16)); rect(x + hip - 1, y0 - 2, w - hip * 2 + 2, 1, INK.edge); }
/** A pointed roof on a round or square tower: its tip at (x, y0), its eaves `half` to each side at y1, hanging down `sag` in front. */
export function cone(x, y0, y1, half, o, sag = 0, c = o.R, ink = INK) { const at = (u, v) => { const k = (u - x - 0.5) / half, down = sag * Math.sqrt(Math.max(0, 1 - k * k)); return [k, v - down, down]; }; part((u, v) => { const [, q] = at(u, v); return v > y0 && q < y1 && Math.abs(u - x - 0.5) < half * Math.min(1, ((q - y0) / (y1 - y0)) ** 1.12) + 0.6; }, [x - half - 1, y0, x + half + 2, y1 + sag + 1], c, (u, v, q) => { const [k, w] = at(u, v), t = tiles(o.n)(u, Math.round(w) + 400, q); return k > 0.45 ? tone(t, -0.2) : k > 0.08 ? tone(t, -0.09) : k < -0.5 ? tone(t, 0.1) : t; }, { ...ink, light: 0.14, shade: 0.1 }); }

// ---- the houses of the Lusk: o is how it is dressed, x its middle, b its foot, w its width
const LUSK = {
  terrace(o, x, b, w) { // clay rooms stacked in steps, and life on the roofs
    const L = x - (w >> 1), h = 14, w2 = Math.round(w * 0.52), right = hash(o.n, 5) < 0.5, L2 = right ? L + w - w2 - 2 : L + 2, y2 = b - h - 3, x0 = right ? L + 3 : L2 + w2 + 3, room = w - w2 - 8;
    deck(L, b - h - 13, w, 14, o); wall(L2, y2 - 12, w2, 12, o, tone(o.C, 0.06), false); deck(L2, y2 - 21, w2, 10, o, tone(o.C, 0.06)); eave(L2 + 1, y2 - 11, w2 - 2, o.C, 1); win(L2 + 4, y2 - 8, o); win(L2 + w2 - 7, y2 - 8, o);
    if (!o.old) { if (hash(o.n, 6) < 0.6) { rect(x0 + 1, b - h - 8, room - 1, 5, tone(o.C, -0.34)); canopy(x0, b - h - 17, room, 7, o.R, 7); } else { pot(x0 + 3, b - h - 3); pot(x0 + room - 4, b - h - 4, '#7c8a4a'); } if (hash(o.n, 7) < 0.5) canopy(L2 + 4, y2 - 30, w2 - 9, 7, tone(o.R, 0.12), 6); else { pot(L2 + 5, y2 - 14, '#7ba04e'); pot(L2 + w2 - 6, y2 - 15); } line(right ? L2 - 1 : L2 + w2, b - h - 4, right ? L2 - 3 : L2 + w2 + 2, y2 - 14, o.W); }
    wall(L, b - h, w, h, o); for (let u = L + 4; u < L + w - 3; u += 5) if (Math.abs(u - x) > 10) { raw(u, b - h + 2, o.W); raw(u, b - h + 3, tone(o.C, -0.3)); }
    for (const s of [-1, 1]) { const u = x + s * Math.round(w * 0.33) - 1; win(u, b - 9, o); }
    if (hash(o.n, 8) < 0.62) { const p = b - h; poly([[x - 9, p + 1], [x - 9, p - 4], [x - 6, p - 5], [x - 5, p - 9], [x + 6, p - 9], [x + 7, p - 5], [x + 10, p - 4], [x + 10, p + 1]], tone(o.C, 0.08), null, SOFT); clock(x, p - 3, 4, o); } else if (!o.old) canopy(x - 7, b - 17, 15, 5, o.R, 0);
    door(x, b, o, 10);
  },
  gable(o, x, b, w) { // a cuckoo house: the clock in its gable, its weights hung out at the eaves
    const L = x - (w >> 1), R = L + w, h = 17, g = Math.round(w * 0.42), d = 12, y = b - h, a = y - g, m = L + w / 2;
    poly([[L - 4, y + 4], [m, a], [m, a - d], [L - 4, y + 4 - d]], tone(o.R, 0.1), slats(o.n), INK); poly([[m, a], [R + 4, y + 4], [R + 4, y + 4 - d], [m, a - d]], tone(o.R, -0.16), slats(o.n + 1), INK); rect(Math.round(m) - 1, a - d - 1, 2, d + 1, tone(o.R, 0.36));
    { const u = Math.round(m) + 7, v = a - d + 5; quad(u, v, 5, 9, o.S, brick(o.n), INK); quad(u - 1, v - 1, 7, 2, tone(o.S, 0.16), null, INK); if (!o.old) marks.push(['smoke', u + 2, v - 3]); }
    poly([[L, b], [L, y], [m, a + 1], [R, y], [R, b]], o.C, plaster(o.n), SOFT); wall(L, b - 4, w, 4, o); rect(L, b - 5, w, 1, tone(o.C, -0.08));
    const t = o.W; quad(L, y - 1, w, 2, t, null, INK); rect(L + 1, y + 2, 2, h - 6, t); rect(R - 3, y + 2, 2, h - 6, tone(t, -0.14)); line(L + 6, y - 2, L + 10, y - 6, t); line(R - 7, y - 2, R - 11, y - 6, t);
    bar([[L - 5, y + 6, 1.4], [m, a - 1, 1.4]], o.T, null, INK); bar([[m, a - 1, 1.4], [R + 5, y + 6, 1.4]], tone(o.T, -0.16), null, INK); // its carved edge, and the drops under it
    for (let k = 2; k < g + 4; k += 3) { const v = a + k + 2, e = Math.round(k * (w / 2) / g); if (e < w / 2) { raw(Math.round(m) - e, v + 1, tone(o.T, -0.24)); raw(Math.round(m) + e - 1, v + 1, tone(o.T, -0.36)); } }
    clock(Math.round(m - 0.5), y - 5, 4, o, '#a4643a'); knob(Math.round(m) - 1, a - 2, o, 4);
    for (const s of [-1, 1]) { const u = s < 0 ? L + 5 : R - 8; win(u, y + 5, o); shutters(u, y + 5, o); flowers(u - 1, y + 12, 5, o); }
    if (!o.old) for (const [u, l] of [[L - 5, 7], [R + 4, 11]]) { rect(u, y + 7, 1, l, '#8a744a'); lump(u + 0.5, y + 9 + l, 1.7, 2.7, '#6e4632', null, { ...INK, k: 0 }); }
    door(x, b, o);
  },
  long(o, x, b, w, side) { // it stands with its side to you: windows in a row, and the door round the corner
    const L = x - (w >> 1), R = L + w, h = 14, y = b - h, e = side < 0 ? L : R, q = o.n % 3;
    if (q !== 1) { const u = side < 0 ? R - 13 : L + 9; quad(u, y - 20, 5, 9, o.S, brick(o.n), INK); quad(u - 1, y - 21, 7, 2, tone(o.S, 0.16), null, INK); if (!o.old) marks.push(['smoke', u + 2, y - 23]); }
    wall(L, y, w, h, o); eave(L + 1, y + 1, w - 2, o.C); const n = w > 50 ? 4 : 3; for (let k = 0; k < n; k++) { const u = L + Math.round((k + 0.5) * w / n) - 1; win(u, y + 5, o); if (k % 2 === o.n % 2) shutters(u, y + 5, o); else flowers(u - 1, y + 12, 5, o); }
    pitched(L, y - 13, w, y + 2, o);
    { const u = side < 0 ? L + Math.round(w * 0.36) : R - Math.round(w * 0.36); quad(u - 6, y - 9, 13, 9, tone(o.C, 0.06), null, INK); poly([[u - 9, y - 7], [u + 0.5, y - 17], [u + 10, y - 7], [u + 7, y - 7], [u + 0.5, y - 13], [u - 6, y - 7]], tone(o.R, 0.14), null, INK); clock(u, y - 5, 3, o); }
    // the porch: a little roof on a post, the door seen from the side
    const s = side, roof = [[e, b - 14], [e + s * 9, b - 10], [e + s * 9, b - 8], [e, b - 11]]; rect(s > 0 ? e : e - 2, b - 9, 2, 9, NIGHT); rect(s > 0 ? e + 1 : e - 2, b - 8, 1, 7, o.old ? '#1c141c' : LAMP); quad(s > 0 ? e : e - 7, b - 1, 7, 2, tone(o.S, 0.2), null, INK); rect(e + s * 7 - (s < 0 ? 1 : 0), b - 9, 1, 9, o.W); poly(roof, o.R, null, INK);
    if (!o.old) { const u = side < 0 ? R - 6 : L + 6; lump(u, b - 3.4, 3, 3.6, '#9a6238', (p, v, c) => (v % 3 === 0 ? tone(c, -0.3) : c), { ...INK, k: 0 }); }
  },
  case(o, x, b) { // a grandfather clock to live in: polished wood, a glass door five storeys high, and the pendulum behind it
    const c = o.W, light = tone(c, 0.12); quad(x - 13, b - 73, 26, 8, tone(o.R, 0.06), tiles(o.n), INK);
    quad(x - 13, b - 14, 26, 14, c, planks, INK); quad(x - 14, b - 17, 28, 3, light, null, INK); quad(x - 10, b - 48, 20, 31, tone(c, 0.05), planks, INK);
    quad(x - 6, b - 45, 12, 25, o.old ? '#1f1a22' : '#263440', o.old ? null : (u, v, q) => ((u - x + v + 400) % 17 < 3 ? tone(q, 0.2) : q), { edge: o.old ? '#8a7a4c' : BRASS, light: 0, shade: 0 }); if (!o.old) marks.push(['pendulum', x, b - 45, 19]);
    quad(x - 13, b - 51, 26, 3, light, null, INK); quad(x - 12, b - 68, 24, 17, tone(c, 0.1), planks, INK); for (const u of [x - 12, x + 10]) { rect(u, b - 67, 2, 15, o.old ? '#8a7a4c' : BRASS); rect(u, b - 67, 1, 15, o.old ? '#a0905e' : SHINE); }
    clock(x - 1, b - 60, 6, o); for (const s of [-1, 1]) poly([[x + s * 15, b - 67], [x + s * 14, b - 72], [x + s * 8, b - 75], [x + s * 3, b - 71], [x + s * 3, b - 67]], light, null, INK); knob(x - 1, b - 70, o, 7); knob(x - 13, b - 72, o, 4); knob(x + 12, b - 72, o, 4); door(x, b, o, 10);
  },
  turret(o, x, b, w) { // round, with a hat of tiles and a clock hand for a weathervane
    const r = (w >> 1) - 1, h = 27, c = o.C, round = u => 3 * (1 - Math.sqrt(Math.max(0, 1 - ((u - x - 0.5) / (r + 0.5)) ** 2)));
    part((u, v) => Math.abs(u - x - 0.5) < r && v > b - h && v < b - round(u), [x - r, b - h, x + r + 1, b], c, (u, v, q) => { const k = (u - x) / r, t = v > b - 4 - round(u) ? tone(o.S, (u + (v & 1) * 3) % 7 ? 0 : -0.2) : plaster(o.n)(u, v, q); return k > 0.62 ? tone(t, -0.24) : k > 0.25 ? tone(t, -0.11) : k < -0.6 ? tone(t, 0.12) : t; }, { ...INK, light: 0.1, shade: 0.06 });
    for (let u = x - r + 1; u < x + r; u++) { raw(u, b - 12 - Math.round(round(u)), tone(o.T, u > x + 4 ? -0.3 : -0.1)); for (let v = 0; v < 2; v++) raw(u, b - h + 4 - Math.round(round(u)) + v, tone(c, -0.34 + v * 0.14)); }
    for (const s of [-1, 1]) win(x + s * (r - 4) - 1, b - 9, o, 2, 4);
    cone(x, b - 53, b - h + 2, r + 4, o, 4); knob(x, b - 52, o, 4); if (!o.old) { rect(x - 3, b - 55, 7, 1, BRASS); raw(x + 4, b - 56, BRASS); raw(x + 4, b - 54, BRASS); } clock(x, b - 19, 4, o); door(x, b, o, 10);
  },
  glass(o, x, b) { // two bulbs of glass between plates of brass: the house is under them, and the sand is the family's
    const G = o.old ? '#8a7a4c' : BRASS, half = t => 2 + 11 * Math.sqrt(Math.max(0, 1 - t ** 2.1)), y1 = b - 18, neck = b - 37, y2 = b - 56;
    quad(x - 14, b - 14, 28, 14, o.C, brick(o.n), SOFT); wall(x - 14, b - 4, 28, 4, o); for (const s of [-10, 8]) win(x + s, b - 10, o, 2, 4); quad(x - 17, b - 18, 34, 4, G, null, INK);
    part((u, v) => Math.abs(u - x) < half(v > neck ? (y1 - v) / (y1 - neck) : (v - y2) / (neck - y2)), [x - 14, y2, x + 14, y1], o.old ? '#8fa09c' : '#a4d2d6', (u, v, c) => { const a = Math.abs(u + 0.5 - x); if (v > neck ? v > y1 - 9 + a * 0.62 : !o.old && v > y2 + 9 - a * 0.22 + 1) return v > neck && v < y1 - 7.6 + a * 0.62 ? '#f4d48a' : hash(u, v, 76) < 0.16 ? '#c48e44' : '#dcab5c'; return u - x < -5 && u - x > -9 ? tone(c, 0.5) : u - x > 5 ? tone(c, -0.2) : c; }, { edge: '#2c4f5c', light: 0.2, shade: 0.2 });
    if (!o.old) marks.push(['stream', x, neck - 2, y1 - 8]); for (const u of [x - 16, x + 14]) { quad(u, y2, 2, y1 - y2, tone(G, -0.14), (p, v, c) => (v % 9 < 2 ? tone(c, 0.35) : c), INK); }
    quad(x - 17, y2 - 4, 34, 4, G, null, INK); poly([[x - 14, y2 - 4], [x - 9, y2 - 13], [x + 9, y2 - 13], [x + 14, y2 - 4]], o.R, tiles(o.n), INK); rect(x - 9, y2 - 14, 18, 2, tone(o.R, 0.26)); clock(x, y2 - 6, 3, o); knob(x, y2 - 13, o, 5); door(x, b, o, 10);
  },
  dome(o, x, b) { // the observatory: a brass eye that looks for the hour the stars were lit
    const cy = b - 25, rx = 25, ry = 27; quad(x - 31, b - 29, 62, 12, tone(o.C, -0.08), null, SOFT);
    part((u, v) => v < cy && ((u - x) / rx) ** 2 + ((v - cy) / ry) ** 2 < 1, [x - rx, cy - ry, x + rx, cy], o.R, (u, v, c) => { const f = Math.sqrt(Math.max(0.02, 1 - ((v - cy) / ry) ** 2)), k = (u + 0.5 - x) / rx / f; if ([-0.82, -0.44, 0, 0.44, 0.82].some(e => Math.abs(k - e) * rx * f < 0.6)) return tone(c, 0.34); const t = (cy - v) % 8 === 0 ? tone(c, -0.2) : c; return k > 0.5 ? tone(t, -0.24) : k > 0.05 ? tone(t, -0.1) : k < -0.5 ? tone(t, 0.12) : t; }, { ...INK, light: 0.12, shade: 0.1 });
    if (!o.old) { poly([[x + 5, cy - 5], [x + 14, cy - 5], [x + 10, cy - 22], [x + 4, cy - 23]], '#1e1826', null, { edge: SHINE, light: 0, shade: 0 }); bar([[x + 8, cy - 11, 2.2], [x + 20, cy - 22, 2.8]], BRASS, (u, v, c) => ((u + v * 2 + 90) % 9 < 2 ? tone(c, 0.4) : c), INK); lump(x + 21, cy - 23, 2.2, 2.4, '#c8f0f4', null, { ...INK, k: 0 }); }
    quad(x - 27, cy - 2, 54, 4, o.old ? '#9a8a5c' : BRASS, null, INK); quad(x - 4, cy - ry - 5, 8, 6, o.T, null, INK); cone(x - 1, cy - ry - 11, cy - ry - 4, 6, o);
    quad(x - 32, b - 19, 64, 19, o.C, plaster(o.n), SOFT); wall(x - 32, b - 4, 64, 4, o); quad(x - 33, b - 21, 66, 3, o.T, null, INK); eave(x - 31, b - 17, 62, o.C, 1);
    for (const a of [-25, -14, 13, 24]) { poly([[x + a - 3, b - 4], [x + a - 3, b - 12], [x + a - 1, b - 15], [x + a + 2, b - 15], [x + a + 4, b - 12], [x + a + 4, b - 4]], o.old ? '#1f1822' : '#e89c44', o.old ? null : (u, v, c) => (u === x + a ? tone(o.W, -0.1) : v < b - 10 ? LAMP : c), { edge: tone(o.C, -0.5), light: 0, shade: 0 }); }
    poly([[x - 11, b - 19], [x - 9, b - 24], [x, b - 32], [x + 1, b - 32], [x + 10, b - 24], [x + 12, b - 19]], tone(o.C, 0.1), null, SOFT); clock(x, b - 23, 4, o); door(x, b, o, 13);
  },
  bell(o, x, b) { // it rings the quarters
    quad(x - 11, b - 52, 22, 52, o.C, plaster(o.n), SOFT); for (let v = b - 48; v < b - 8; v += 8) for (const u of [x - 11, x + 8]) { rect(u, v, 3, 3, tone(o.S, u < x ? 0.2 : -0.06)); rect(u, v + 3, 3, 1, tone(o.S, -0.2)); }
    quad(x - 13, b - 7, 26, 7, o.S, brick(o.n), INK); quad(x - 12, b - 30, 24, 2, o.T, null, INK); win(x - 1, b - 25, o, 3, 6); clock(x - 1, b - 40, 6, o);
    quad(x - 11, b - 70, 22, 18, tone(o.C, 0.06), null, SOFT); poly([[x - 6, b - 53], [x - 6, b - 64], [x - 3, b - 68], [x + 3, b - 68], [x + 6, b - 64], [x + 6, b - 53]], '#2c2436', null, { edge: tone(o.C, -0.5), light: 0, shade: 0 }); if (o.old) lump(x + 2, b - 55, 3.4, 3, '#94814f', null, INK); else marks.push(['bell', x, b - 66]);
    quad(x - 14, b - 54, 28, 3, o.W, null, INK); for (let u = x - 13; u < x + 14; u += 4) rect(u, b - 57, 1, 3, o.W); rect(x - 14, b - 58, 28, 1, tone(o.W, 0.16)); cone(x - 1, b - 82, b - 68, 15, o); knob(x - 1, b - 80, o, 4); door(x, b, o);
  },
  mill(o, x, b, w) { // the cogs drive every clock in the street
    const L = x - (w >> 1), h = 16, y = b - h, wide = 44; wall(L, y, wide, h, o); eave(L + 1, y + 1, wide - 2, o.C);
    win(L + 6, y + 5, o, 4, 5); flowers(L + 5, y + 12, 6, o); win(L + 31, y + 5, o, 4, 5); pitched(L, y - 15, wide, y + 2, o); quad(L + 13, y - 13, 14, 12, tone(o.C, 0.06), null, INK); poly([[L + 10, y - 10], [L + 20, y - 21], [L + 30, y - 10], [L + 27, y - 10], [L + 20, y - 17], [L + 13, y - 10]], tone(o.R, 0.14), null, INK); clock(L + 19, y - 7, 4, o);
    door(L + 20, b, o); quad(L + wide - 2, b - 14, 12, 3, o.W, planks, INK); quad(L + wide, b - 3, 21, 4, tone(o.W, -0.1), planks, INK); if (o.old) wheel(L + wide + 8, b - 11, 11, 0.2, '#8a7450'); else marks.push(['wheel', L + wide + 8, b - 13]);
  },
  hall(o, x, b, w) { // the House of Hours, where the city's time was kept
    const L = x - (w >> 1), R = L + w, y = b - 21; for (const s of [-1, 1]) { const u = s < 0 ? L + 3 : x + 15; wall(u, y, 25, 21, o); eave(u + 1, y + 1, 23, o.C); pitched(u, y - 13, 25, y + 2, o, 3); for (const k of [4, 14]) win(u + k, y + 6, o, 4, 8, true); }
    for (const s of [-1, 1]) { const u = s < 0 ? L + 4 : R - 5; quad(u - 5, b - 33, 10, 33, tone(o.C, 0.06), plaster(o.n), SOFT); quad(u - 6, b - 6, 12, 6, o.S, brick(o.n), INK); win(u - 1, b - 27, o, 2, 5); win(u - 1, b - 15, o, 2, 5); cone(u - 1, b - 50, b - 31, 8, o); knob(u - 1, b - 49, o, 4); }
    quad(x - 17, b - 58, 34, 8, tone(o.R, 0.04), tiles(o.n), INK); quad(x - 17, b - 50, 34, 50, tone(o.C, 0.1), plaster(o.n), SOFT); quad(x - 19, b - 7, 38, 7, o.S, brick(o.n), INK); quad(x - 18, b - 23, 36, 2, o.T, null, INK);
    poly([[x - 20, b - 50], [x - 16, b - 54], [x - 1, b - 65], [x + 1, b - 65], [x + 16, b - 54], [x + 20, b - 50]], tone(o.R, 0.12), tiles(o.n), INK); quad(x - 5, b - 67, 10, 7, o.T, null, INK); rect(x - 3, b - 66, 6, 5, o.old ? '#231a24' : LAMP); cone(x - 1, b - 77, b - 65, 8, o); knob(x - 1, b - 76, o, 4);
    clock(x - 1, b - 38, 11, o); for (const s of [-1, 1]) { const u = x + s * 15 - 2; if (!o.old) { quad(u, b - 47, 3, 21, o.R, (p, v, c) => (v % 7 === 3 ? BRASS : c), INK); raw(u + 1, b - 25, BRASS); } }
    for (const s of [-1, 1]) { quad(x + s * 11 - 2, b - 20, 4, 18, o.T, null, INK); } poly([[x - 7, b], [x - 7, b - 13], [x - 4, b - 17], [x + 4, b - 17], [x + 7, b - 13], [x + 7, b]], o.old ? '#1c141c' : o.D, o.old ? null : (u, v, c) => (u === x || u === x - 1 ? tone(c, -0.3) : (u - x + 40) % 5 === 0 ? tone(c, 0.14) : c), { edge: o.T, light: 0, shade: 0.1 }); if (!o.old) { raw(x - 3, b - 6, SHINE); raw(x + 2, b - 6, SHINE); }
    quad(x - 11, b - 2, 22, 2, tone(o.S, 0.16), null, INK); quad(x - 13, b, 26, 2, tone(o.S, 0.26), null, INK);
  },
};
/** A toothed wheel of wood and brass. */
export function wheel(cx, cy, r, turn, c, teeth = 12) { part((u, v) => { const x = u - cx, y = v - cy, d = Math.hypot(x, y), a = (Math.atan2(y, x) + turn) / TAU; if (d > (((a * teeth) % 1 + 1) % 1 < 0.5 ? r : r - 2.6)) return false; return d > r * 0.66 || d < r * 0.26 || ((a * 6) % 1 + 1) % 1 < 0.24; }, [cx - r, cy - r, cx + r, cy + r], c, (u, v, q) => (Math.hypot(u + 0.5 - cx, v + 0.5 - cy) < 1.6 ? SHINE : hash(u, v, 77) < 0.12 ? tone(q, -0.14) : q), INK); }

// ---- the ruin
export const LEAF = ['#3c4a30', '#5d6f3f', '#7f8a4e', '#a5ab68'];
/** What the centuries did to a picture: the top fell in along a ragged line, so that you look into empty rooms, and green things moved in. */
export function decay(w, h, b, o, trees = true) {
  const n = o.n, tall = b - (() => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (get(x, y)) return y; return b; })(), lean = hash(n, 1, 61) < 0.5, lost = tall * (0.14 + hash(n, 2, 61) * 0.34), first = [], cut = [];
  for (let x = 0; x < w; x++) { let y = 0; while (y < h && !get(x, y)) y++; first[x] = y; const k = lean ? x / w : 1 - x / w; cut[x] = Math.min(b - 9, Math.round(b - tall + Math.max(0, (k - 0.2) / 0.8) * lost + (noise(x, n, 9, 62) - 0.35) * 13 + Math.floor(hash(x >> 1, n, 63) * 3))); }
  for (let x = 0; x < w; x++) { if (first[x] >= cut[x] || first[x] >= h) continue; const inner = cut[x] - 4 - Math.floor(noise(x, n, 6, 65) * 6); // the back wall, dark, still stands a little higher
    for (let y = first[x]; y < cut[x]; y++) raw(x, y, y < inner ? null : y === inner ? '#4a4140' : hash(x, y >> 1, 66) < 0.12 ? '#3d3436' : '#2e272c'); for (let v = 0; v < 2; v++) if (get(x, cut[x] + v) && b - cut[x] > 5) raw(x, cut[x] + v, tone(o.C, v ? 0.02 : 0.24)); }
  const was = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) was.push(get(x, y)); const at = (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? was[y * w + x] : null);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!at(x, y) && y < b && [at(x - 1, y), at(x + 1, y), at(x, y + 1)].some(c => c && c !== INK.edge)) raw(x, y, INK.edge);
  if (hash(n, 3, 61) < 0.7) { const x = Math.round(w * (lean ? 0.3 : 0.68)), y = b - 12 - Math.floor(hash(n, 4, 61) * 5); for (let v = -4; v < 4; v++) for (let u = -4; u < 5; u++) if (get(x + u, y + v) && u * u / 18 + v * v / 13 + (hash(u, v, n) - 0.5) * 0.4 < 1) raw(x + u, y + v, v < -2 ? '#4a4140' : '#251e24'); } // a hole
  // a tree in the best room
  if (trees && hash(n, 5, 61) < 0.42) { const x = Math.round(w * (lean ? 0.66 : 0.34)), foot = Math.max(cut[x], first[x]), y = foot - 7, r = 9 + Math.floor(hash(n, 6, 61) * 5); if (foot < b - 9) { rect(x - 2, y + 3, 4, 9, INK.edge); rect(x - 1, y + 3, 2, 9, '#6a4f38'); leaves([[x - r * 0.5, y, r * 0.8, r * 0.62], [x + r * 0.6, y - 1, r * 0.8, r * 0.6], [x, y - r * 0.5, r * 0.85, r * 0.62]], n); } }
  const top = x => { let y = 0; while (y < h && (!get(x, y) || get(x, y) === INK.edge)) y++; return y; };
  for (let x = 0; x < w; x++) { const y = top(x); if (y > b - 3) continue; const m = noise(x, n, 7, 67); if (m > 0.42) for (let v = 0; v < 1 + (m - 0.42) * 8; v++) if (get(x, y + v)) raw(x, y + v, LEAF[v ? 1 : 2]); }
  for (let k = 0; k < 4 + (w >> 4); k++) { let x = 3 + Math.floor(hash(k, n, 68) * (w - 6)); const y = top(x), long = 7 + Math.floor(hash(k, n, 69) * tall * 0.55); if (y > b - 6) continue; for (let v = 0; v < long && y + v < b; v++) { if (hash(k, v >> 2, n) < 0.3) x += hash(k, v >> 2, n + 1) < 0.5 ? -1 : 1; if (!get(x, y + v) || get(x, y + v) === INK.edge) continue; raw(x, y + v, LEAF[v % 3 ? 1 : 0]); if (v % 3 === 1 && get(x - 1, y + v)) raw(x - 1, y + v, LEAF[2]); if (v % 4 === 2 && get(x + 1, y + v)) raw(x + 1, y + v, LEAF[1]); if (v % 5 === 3 && get(x + 1, y + v - 1)) raw(x + 1, y + v - 1, LEAF[3]); } }
}
/** Clumps of leaves: [x, y, rx, ry]. */
export function leaves(lobes, s = 0, [dk, c, lt] = LEAF, edge = '#262c1c') { crown(lobes, [edge, dk, mix(dk, c, 0.55), c, mix(c, lt, 0.6), lt], s, 160, 140); } // (the same trees as out in the land)
/** Grass and fallen stones along the foot of a wall. */
export function overgrown(x0, x1, b, n, way = -99) { for (let x = x0; x < x1; x++) { const g = noise(x, n, 6, 82); if (g > 0.44 && Math.abs(x - way) > 6) { const h = 1 + Math.floor((g - 0.44) * 11 + hash(x, n, 83) * 2); for (let v = 0; v < h; v++) raw(x, b - v, LEAF[v === h - 1 ? 2 : v ? 1 : 0]); } } if (x1 - x0 > 26) for (let k = 0; k < 3; k++) { const x = x0 + 3 + Math.floor(hash(k, n, 84) * (x1 - x0 - 6)), r = 2 + hash(k, n, 85) * 2; if (Math.abs(x - way) > 10) lump(x, b - 1, r + 1, r, '#9a917c', null, { ...INK, n: 3.4, k: 0.06 }); } }

// ---- the first city: silver that was poured, not laid
export const SILVER = '#c6d2e8', PALE = '#eef4fd', STEEL = '#8696ba', DEEP = '#5a688e', GLOW = '#8fe8ff', WHITE = '#e2faff', COLD = { edge: '#2b3454' };
const metal = (x, half, seam = 17) => (u, v, c) => { const k = (u + 0.5 - x) / half(v), t = seam && v % seam === 0 ? tone(c, -0.12) : c; return k < -0.52 ? mix(t, '#ffffff', 0.55) : k < 0.12 ? t : k < 0.6 ? mix(t, STEEL, 0.5) : mix(t, STEEL, 0.95); };
const SHEEN = { ...COLD, light: 0.12, shade: 0.12 };
const gate = (x, b, h = 14, c = GLOW) => { poly([[x - 5, b], [x - 5, b - h + 4], [x, b - h - 2], [x + 1, b - h - 2], [x + 6, b - h + 4], [x + 6, b]], PALE, null, COLD); poly([[x - 3, b], [x - 3, b - h + 5], [x, b - h + 1], [x + 1, b - h + 1], [x + 4, b - h + 5], [x + 4, b]], c, (u, v, q) => (v > b - h * 0.45 ? mix(q, '#ffffff', 0.6) : q), { edge: STEEL, light: 0, shade: 0 }); quad(x - 6, b - 1, 13, 2, PALE, null, COLD); };
const FIRST = {
  spire(o, x, b) {
    const half = v => { const t = b - v; return t < 5 ? 20 : t < 18 ? 20 - (t - 5) * 0.62 : t < 62 ? 12 - (t - 18) * 0.07 : 9 - (t - 62) * 0.05; }, kind = o.n % 4, m = x + 0.5;
    for (const s of [-1, 1]) poly([[m + s * 21, b], [m + s * 17, b], [m + s * 10, b - 46], [m + s * 13, b - 40]], s < 0 ? PALE : STEEL, null, COLD);
    part((u, v) => v > b - 98 && v < b && Math.abs(u - m) < half(v), [x - 21, b - 98, x + 22, b], SILVER, metal(m, half), SHEEN); for (const t of [32, 62, 92]) { const r = half(b - t) + 2; quad(m - r, b - t - 2, r * 2, 4, PALE, (u, v, c) => (u > m + 2 ? mix(c, STEEL, 0.5) : c), COLD); }
    for (const [t, l] of [[58, 21], [88, 21]]) rect(x, b - t, 2, l, GLOW); for (const t of [40, 48, 70, 78]) { rect(x - 5, b - t, 2, 3, DEEP); rect(x + 5, b - t, 2, 3, DEEP); }
    if (kind === 0) { poly([[m - 5, b - 96], [m, b - 127], [m + 5, b - 96]], SILVER, metal(m, () => 5, 0), COLD); const ring = f => part((u, v) => { const q = ((u - m) / 14) ** 2 + ((v - b + 108) / 5) ** 2; return q < 1 && q > 0.46 && (f ? v > b - 108 : v <= b - 108); }, [m - 15, b - 114, m + 15, b - 102], PALE, null, COLD); ring(true); }
    else if (kind === 1) { part((u, v) => Math.hypot(u - m, v - b + 109) < 14 && Math.hypot(u - m, v - b + 116) > 12.5, [m - 15, b - 124, m + 15, b - 94], SILVER, (u, v, c) => (u < m - 4 ? PALE : u > m + 5 ? STEEL : c), COLD); lump(m, b - 112, 4.5, 4.5, GLOW, (u, v, c) => (u < m && v < b - 112 ? WHITE : c), { edge: '#4a86b4', k: 0, light: 0, shade: 0 }); }
    else if (kind === 2) { for (const s of [-1, 1]) bar([[m + s * 6, b - 95, 1.4], [m + s * 9, b - 104, 1.2], [m + s * 7, b - 110, 0.8]], s < 0 ? PALE : STEEL, null, COLD); poly([[m, b - 127], [m + 7, b - 112], [m, b - 99], [m - 7, b - 112]], '#a4e6f8', (u, v, c) => (u < m ? (v < b - 112 ? WHITE : '#bdf0fb') : v < b - 112 ? c : '#5fb4dc'), { edge: '#336a9c', light: 0, shade: 0 }); }
    else for (const [a, h, c] of [[-8, 20, PALE], [9, 24, STEEL], [0, 32, SILVER]]) poly([[m + a * 0.6 - 4, b - 94], [m + a * 0.6 + 4, b - 94], [m + a * 1.2, b - 94 - h]], c, null, COLD);
    gate(x, b, 15);
  },
  archive(o, x, b) { // where the first city wrote down every hour there ever was
    const m = x + 0.5, half = v => { const t = b - v; return t < 6 ? 29 : t < 22 ? 29 - (t - 6) * 0.6 : 19.5 - (t - 22) * 0.07; };
    for (const s of [-1, 1]) { part((u, v) => v > b - 84 && v < b && Math.abs(u - m - s * 21) < (v < b - 70 ? (v - b + 84) * 0.45 : 6.5), [m + s * 21 - 8, b - 84, m + s * 21 + 8, b], SILVER, metal(m + s * 21, () => 6.5), COLD); for (let k = 0; k < 4; k++) rect(m + s * 21 - 0.5, b - 64 + k * 12, 1, 6, '#ffd884'); }
    part((u, v) => v > b - 112 && v < b && Math.abs(u - m) < half(v), [m - 30, b - 112, m + 30, b], SILVER, metal(m, half), SHEEN); for (const t of [36, 104]) { const r = half(b - t) + 2; quad(m - r, b - t - 2, r * 2, 4, '#f0d79a', (u, v, c) => (u > m + 3 ? tone(c, -0.2) : c), COLD); }
    face(x, b - 74, 12, '#e8bf62', '#fff6d8'); marks.push(['clock', x, b - 74, 12]); for (const s of [-9, -4, 1, 6]) rect(x + s, b - 54, 3, 13, s === 1 || s === -4 ? '#ffe9a8' : '#ffcf72');
    poly([[m - 15, b - 108], [m - 6, b - 128], [m, b - 145], [m + 6, b - 128], [m + 15, b - 108]], '#f4cf7c', (u, v, c) => ((u - m) / 15 < -0.2 ? '#fff0c0' : u > m + 3 ? '#d09a48' : c), { edge: '#6a4a24', light: 0.1, shade: 0.1 }); gate(x, b, 19, '#ffd476');
  },
  pod(o, x, b, w) { // three sheets of silver folded over each other, and light in the folds
    const m = x + 0.5, f = o.n % 2 ? -1 : 1, hue = ['#8fe8ff', '#b9c8ff', '#9ff0dc'][o.n % 3];
    const sheet = (at, r, H, c, more = 0) => { const mid = t => at + f * (t / H) ** 2 * r * 0.75, half = t => r * Math.max(0, 1 - (Math.max(0, t) / H) ** 1.9) + more; part((u, v) => { const t = b - v; return t > 0 && t < H + more && Math.abs(u - mid(t)) < half(t); }, [at - r * 2, b - H - 2, at + r * 2, b], c, more ? null : (u, v, q) => { const t = b - v, k = (u + 0.5 - mid(t)) / Math.max(1, half(t)); return k < -0.5 ? mix(q, '#ffffff', 0.6) : k < 0.1 ? q : k < 0.6 ? mix(q, STEEL, 0.55) : STEEL; }, more ? { edge: STEEL, light: 0, shade: 0 } : SHEEN); };
    sheet(m + f * w * 0.17, w * 0.3, 36, mix(SILVER, STEEL, 0.45)); sheet(m + f * w * 0.03, w * 0.36, 27, hue, 1); sheet(m + f * w * 0.03, w * 0.36, 27, mix(SILVER, STEEL, 0.15)); sheet(m - f * w * 0.08, w * 0.4, 18, hue, 1); sheet(m - f * w * 0.08, w * 0.4, 18, SILVER);
    for (const [a, h] of [[0.33, 21], [0.4, 14]]) { const u = Math.round(m + f * w * a); rect(u, b - h, 2, 4, DEEP); rect(u, b - h, 2, 1, hue); } gate(x, b, 12, hue);
  },
  leaf(o, x, b, w) { // a sail of silver, bent by a wind that blew four thousand years ago
    const m = x + 0.5, flip = o.n % 2 ? -1 : 1, H = 53, lean = t => flip * (t / H) ** 2 * 8, half = t => (w / 2) * Math.max(0, 1 - (t / H) ** 1.7), hue = ['#8fe8ff', '#ffe2a4', '#b9c8ff'][o.n % 3];
    part((u, v) => { const t = b - v; return t > 0 && t < H && Math.abs(u - m - lean(t)) < half(t); }, [m - w / 2 - 9, b - H, m + w / 2 + 9, b], SILVER, (u, v, c) => { const t = b - v, k = (u + 0.5 - m - lean(t)) / Math.max(1, half(t)), rib = Math.abs(k - 0.08); return rib < 1.1 / Math.max(2, half(t)) && t > 17 ? hue : k < -0.45 ? mix(c, '#ffffff', 0.6) : k < 0.08 ? mix(c, '#ffffff', 0.18) : k < 0.55 ? mix(c, STEEL, 0.55) : STEEL; }, SHEEN);
    for (const t of [24, 33]) { const u = Math.round(m + lean(t) - half(t) * 0.5); rect(u, b - t, 3, 4, DEEP); rect(u, b - t, 3, 1, hue); } gate(x, b, 13, hue);
  },
  twin(o, x, b) {
    const m = x + 0.5, tower = (c, h, r) => { part((u, v) => v > b - h && v < b && Math.abs(u - c) < r - (b - v) * 0.02 + (v > b - 6 ? 2 : 0), [c - r - 2, b - h, c + r + 2, b], SILVER, metal(c, () => r), SHEEN); cone(Math.round(c - 0.5), b - h - 14, b - h + 1, r + 2, { n: o.n, R: '#7f92c4' }, 0, '#7f92c4', COLD); rect(c - 0.5, b - h + 6, 1, h - 26, GLOW); quad(c - r - 1, b - h + 1, r * 2 + 2, 3, PALE, null, COLD); };
    tower(m - 18, 54, 8); tower(m + 18, 42, 8); part((u, v) => v > b - 34 && v < b - 28 + ((u - m) / 11) ** 2 * 4 && Math.abs(u - m) < 11, [m - 11, b - 34, m + 11, b - 24], PALE, null, COLD);
    quad(m - 13, b - 17, 26, 17, SILVER, metal(m, () => 13, 0), SHEEN); quad(m - 14, b - 19, 28, 3, PALE, null, COLD); gate(x, b, 12);
  },
};

const kept = new Map();
/** A picture of something in the city, w by h dots, its foot `foot` dots from the top; what moves on it is in .marks. */
export function build(key, w, h, foot, ragged, paint) {
  let c = kept.get(key); if (c) return c;
  marks = []; c = picture(key, w, h, () => { const was = rough(ragged); paint(foot); rough(was); });
  c.marks = marks; c.foot = foot; marks = []; kept.set(key, c); return c;
}
const nameOf = (house, era) => `ysmere house ${era} ${house[5]} ${house[1]},${house[2]}`;
export const ready = (house, era) => kept.has(nameOf(house, era));
/** The picture of a house in one age. Its left side is PAD dots in, its foot FOOT dots from the bottom. */
export function houseArt(house, era) {
  const [k, left, , w, way, n, side = 0] = house, key = nameOf(house, era), c = kept.get(key); if (c) return c;
  const { name, high } = KINDS[k], W = w + PAD * 2, H = high + FOOT + 9, x = PAD + (w >> 1);
  return build(key, W, H, H - FOOT, [0.16, 0.05, 0][era], b => { const o = dress(house, era === 0); if (era === 2) FIRST[name](o, x, b, w); else { LUSK[name](o, x, b, w, side); if (!era) { decay(W, H, b, o); overgrown(PAD - 3, W - PAD + 3, b, n, PAD + way - left); } } });
}
