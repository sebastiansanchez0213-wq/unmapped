// Every people builds its own way. A culture is a family of architecture (how its buildings are generated) and the
// ground it lays; the seed of the people then shapes each building, so no two peoples' cities look alike.

import { hash, fbm } from '../sim/smallplanet.js';
import { pen, mega, MEGAS } from './megaart.js';

const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const str = ([r, g, b], a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;
const mod = (v, m) => ((v % m) + m) % m;

const pals = new Map();
/** A people's colours: their family's materials, tinted their own colour. */
function palette(d) {
  const key = `${d.culture} ${d.glow}`;
  let p = pals.get(key);
  if (p) return p;
  const [body, floor] = CULTURES[d.culture].stuff, b = mix(body, d.glow, 0.22);
  p = { glow: d.glow, g: a => str(d.glow, a), body: str(b), light: str(mix(b, [255, 255, 255], 0.5)), dark: str(mix(b, [0, 0, 10], 0.55)), ink: str(mix(b, [0, 0, 10], 0.8)), floor: mix(floor, d.glow, 0.12) };
  pals.set(key, p);
  return p;
}

const BUILD = {
  // ---- grown crystal: shards that carry light upward, with splinters hanging in the air round them ----
  crystal({ R, oval }, P, t, s, n) {
    const q = k => hash(s, k, 71), one = n % 3 === 0, count = one ? 1 : 3 + Math.floor(q(n) * 5);
    oval(0, 0, 30, 8, 'rgba(0,0,0,0.4)'); oval(0, -1, 22, 5, P.g(0.35));
    for (let c = 0; c < count; c++) {
      const x = one ? 0 : (c - (count - 1) / 2) * (46 / count) + (hash(s, c + n, 72) - 0.5) * 6;
      const h = one ? 100 + q(2) * 40 : 36 + hash(s, c + n, 73) * 74, w = one ? 13 : 4 + hash(s, c, 74) * 5, lean = one ? 0 : (hash(s, c + n, 75) - 0.5) * 0.45;
      for (let j = 0; j < h; j++) {
        const half = Math.max(0.5, Math.min(w, (h - j) * 0.45, 2 + j * 0.7)), cx = x + lean * j, y = -j - 2;
        R(cx - half, y, half * 2, 1, P.body); R(cx - half, y, half * 0.7, 1, P.light); R(cx + half * 0.35, y, half * 0.65, 1, P.dark);
        if ((j + Math.floor(t / 3) + c * 7) % 23 < 2) R(cx - half, y, half * 2, 1, P.g(0.95));
        else if (j % 9 === (c * 3) % 9) R(cx - half * 0.2, y, half * 0.6, 1, P.g(0.7));
      }
    }
    for (let k = 0; k < 6; k++) {
      const a = t * 0.015 + k * 1.05 + s, x = Math.cos(a) * (24 + k * 3), y = -64 - q(k + 5) * 46 + Math.sin(t * 0.04 + k) * 3;
      R(x - 1, y - 3, 2, 1, P.light); R(x - 2, y - 2, 4, 3, P.body); R(x - 1, y + 1, 2, 2, P.dark); R(x, y - 1, 1, 1, P.g(1));
    }
  },
  // ---- grown, not built: a trunk that forks and forks, a lit pod at the end of every twig ----
  grown({ R, oval }, P, t, s, n) {
    const sway = Math.sin(t * 0.02 + n) * 0.06;
    oval(0, 0, 26, 7, 'rgba(0,0,0,0.4)'); oval(0, -1, 14, 4, P.dark);
    const branch = (x, y, a, len, w, depth, id) => {
      for (let k = 0; k < len; k++) {
        const bx = x + Math.cos(a) * k + Math.sin(k * 0.35 + id) * 1.3, by = y + Math.sin(a) * k;
        R(bx - w / 2, by, w, 2, k % 6 === 0 ? P.dark : P.body); R(bx - w / 2, by, Math.max(1, w / 3), 2, P.light);
        if (k % 7 === 3 && w > 2) R(bx, by, 1, 1, P.g(1));
      }
      const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
      if (depth === 0) { const beat = 0.6 + 0.4 * Math.sin(t * 0.07 + id); oval(ex, ey, 5, 5, P.g(0.28 * beat)); oval(ex, ey, 3, 3, P.g(0.9)); R(ex - 1, ey - 1, 1, 1, '#ffffff'); return; }
      const forks = hash(s, id, 76) > 0.7 ? 3 : 2;
      for (let f = 0; f < forks; f++) branch(ex, ey, a + (f - (forks - 1) / 2) * (0.75 + hash(s, id + f, 77) * 0.4) + sway * (5 - depth), len * (0.6 + hash(s, id * 3 + f, 78) * 0.16), Math.max(1, w * 0.62), depth - 1, id * 3 + f + 1);
    };
    branch(0, -2, -1.5708 + (hash(s, n, 79) - 0.5) * 0.3, 34 + hash(s, n, 80) * 14, 7, 4, n % 40);
  },
  // ---- a hive: thousands of six-sided cells piled into a mound, lit where someone is home ----
  hive({ R, oval }, P, t, s, n) {
    const twin = n % 3 === 1, rows = 20 + Math.floor(hash(s, n, 81) * 12);
    oval(0, 0, 34, 9, 'rgba(0,0,0,0.4)');
    for (const [ox, k] of twin ? [[-15, 0.7], [14, 1]] : [[0, 1]]) for (let r = 0; r < rows * k; r++) {
      const wide = Math.round((twin ? 3.2 : 5.5) * Math.sqrt(1 - (r / (rows * k)) ** 2.4) + 0.4);
      for (let c = -wide; c <= wide; c++) {
        if (n % 3 === 2 && r < rows * 0.45 && Math.abs(c) < 2) continue; // a gate through the middle
        const x = ox + c * 6 + (r % 2) * 3, y = -r * 4 - 6, id = r * 31 + c;
        const lit = hash(s + Math.floor((t + id * 9) / 90), id, 82) > 0.78, open = hash(s, id, 83) > 0.86;
        R(x - 3, y, 6, 5, P.ink); R(x - 2, y, 4, 4, open ? '#06060c' : lit ? P.g(1) : c < -wide * 0.3 ? P.light : c > wide * 0.4 ? P.dark : P.body);
        if (lit && !open) R(x - 1, y + 1, 2, 2, '#ffffff');
      }
    }
    for (let k = 0; k < 9; k++) { const a = t * 0.05 + k * 0.7, rr = 20 + (k % 3) * 9; R(Math.cos(a) * rr, -30 - k * 9 + Math.sin(a * 1.3) * 6, 2, 1, k % 2 ? P.g(1) : P.light); }
  },
  // ---- nothing touches the ground: stepped stone hanging in the air on a thread of light ----
  floating({ R, oval }, P, t, s, n) {
    const bob = Math.round(Math.sin(t * 0.03 + n) * 3), steps = 5 + Math.floor(hash(s, n, 84) * 4), v = n % 3;
    oval(0, 0, 30, 8, 'rgba(0,0,0,0.45)'); oval(0, -1, 9, 3, P.g(0.8)); oval(0, -1, 4, 1, '#ffffff');
    for (let j = 2; j < 24 + bob; j += 2) R(-1 + Math.sin(j * 0.5 + t * 0.2), -j, 2, 1, P.g(0.75));
    for (let k = 0; k < steps; k++) {
      const up = v === 2 ? steps - 1 - k : k, half = 5 + up * (v === 1 ? 3 : 5.5), x = v === 1 ? Math.round(Math.sin(t * 0.02 + k * 1.3) * 9) : 0, y = -24 - bob - k * (v === 1 ? 13 : 9);
      R(x - half, y - 8, half * 2, 8, P.body); R(x - half, y - 8, half * 0.5, 8, P.light); R(x + half * 0.5, y - 8, half * 0.5, 8, P.dark);
      R(x - half, y - 1, half * 2, 1, P.g(0.9)); R(x - half, y - 9, half * 2, 1, P.light);
      for (let w = -half + 3; w < half - 2; w += 5) R(x + w, y - 5, 2, 2, (w + k + Math.floor(t / 30)) % 4 ? P.ink : P.g(1));
    }
    const top = -24 - bob - steps * (v === 1 ? 13 : 9) - 8;
    R(-3, top - 4, 6, 6, P.g(1)); R(-1, top - 2, 2, 2, '#ffffff'); oval(0, top - 1, 8, 8, P.g(0.2));
    for (let k = 0; k < 4; k++) { const a = t * 0.025 + k * 1.57; R(Math.cos(a) * 38 - 2, top + 30 + Math.sin(a) * 9, 5, 5, P.body); R(Math.cos(a) * 38 - 2, top + 30 + Math.sin(a) * 9, 2, 5, P.light); }
  },
  // ---- a shell wound up into a tower, a ramp of windows turning round it all the way to the horn ----
  shell({ R, oval }, P, t, s, n) {
    const h = 70 + hash(s, n, 85) * 50, w = 15 + hash(s, n, 86) * 9, turn = 0.2 + hash(s, 1, 87) * 0.14;
    oval(0, 0, w + 10, 8, 'rgba(0,0,0,0.4)');
    for (let j = 0; j < h; j++) {
      const half = w * (1 - j / h) ** 0.75 + 1.5 + Math.sin(j * turn * 2) * 1.2, y = -j - 2, a = j * turn + n;
      R(-half, y, half * 2, 1, P.body); R(-half, y, half * 0.55, 1, P.light); R(half * 0.5, y, half * 0.5, 1, P.dark);
      if (Math.cos(a) > -0.15) { const x = Math.sin(a) * half * 0.9; R(x - 2, y, 4, 1, P.ink); if (j % 3 === 0) R(x - 1, y, 2, 1, (j + Math.floor(t / 12)) % 9 < 6 ? P.g(1) : P.dark); }
      if (Math.abs(Math.sin(a)) > 0.985) R(-half - 1, y, half * 2 + 2, 1, P.light);
    }
    for (let k = 0; k < 26; k++) { const a = k * 0.5 - t * 0.04, r = 2 + k * 0.7; R(Math.cos(a) * r - 1, -h - 6 - k * 1.1 + Math.sin(a) * r * 0.35, 2, 2, P.g(1 - k / 30)); }
  },
  // ---- they live under caps: tall stalks, shelves of glowing gills, spores going up like smoke ----
  fungal({ R, oval }, P, t, s, n) {
    const h = 60 + hash(s, n, 88) * 50, caps = 1 + (n % 3), bend = (hash(s, n, 89) - 0.5) * 0.5;
    const cx = j => Math.sin(j / h * 2.2) * bend * 26;
    oval(0, 0, 24, 7, 'rgba(0,0,0,0.4)');
    for (let j = 0; j < h; j++) { const half = 4 + (1 - j / h) * 3; R(cx(j) - half, -j - 2, half * 2, 1, j % 8 ? P.light : P.body); R(cx(j) + half * 0.3, -j - 2, half * 0.7, 1, P.body); if (j % 11 === 4) R(cx(j) - 1, -j - 2, 2, 1, P.g(1)); }
    for (let c = caps - 1; c >= 0; c--) {
      const at = h * (1 - c * 0.3), x = cx(at), y = -at - 2, rx = 30 - c * 7 + hash(s, c, 90) * 6, ry = 9 - c;
      for (let j = -ry; j <= 0; j++) { const half = Math.round(rx * Math.sqrt(1 - (j / ry) ** 2)); R(x - half, y + j, half * 2, 1, P.body); R(x - half, y + j, half * 0.5, 1, P.light); R(x + half * 0.55, y + j, half * 0.45, 1, P.dark); }
      for (let k = 0; k < 7; k++) R(x + (hash(s, k + c * 9, 91) - 0.5) * rx * 1.5, y - 2 - hash(k, s, 92) * (ry - 3), 3, 2, P.light);
      R(x - rx, y + 1, rx * 2, 2, P.ink);
      for (let i = -rx + 1; i < rx; i += 2) R(x + i, y + 1, 1, 2 + (Math.abs(i) < rx * 0.6 ? 1 : 0), P.g(0.5 + 0.5 * Math.sin(t * 0.06 + i * 0.4 + c)));
      for (let k = 0; k < 8; k++) { const life = (t * 0.5 + k * 23 + c * 11) % 70; R(x + (hash(k, c + s, 93) - 0.5) * rx * 2.2 + Math.sin(life * 0.1 + k) * 4, y - ry - life, 1, 1, P.g(1 - life / 70)); }
    }
  },
  // ---- cubes on cubes on cubes, each one a city, the smallest still bigger than a house ----
  cube({ R, oval }, P, t, s, n) {
    oval(0, 0, 30, 8, 'rgba(0,0,0,0.45)');
    const cube = (x, y, size, depth, id) => {
      const wire = hash(s, id + n, 94) > 0.8 && depth < 3, e = Math.max(1, Math.round(size / 9));
      if (!wire) { R(x - size / 2, y - size, size, size, P.ink); R(x - size / 2, y - size, size, e * 2, P.light); R(x + size / 2 - e * 2, y - size, e * 2, size, P.dark); }
      R(x - size / 2, y - size, size, 1, P.g(1)); R(x - size / 2, y - 1, size, 1, P.g(1)); R(x - size / 2, y - size, 1, size, P.g(1)); R(x + size / 2 - 1, y - size, 1, size, P.g(1));
      if (!wire && size > 7) for (let j = 3; j < size - 2; j += 3) for (let i = 3; i < size - 3; i += 3) if (hash(id + i, j + Math.floor((t + id * 13 + i) / 50), 95) > 0.55) R(x - size / 2 + i, y - size + j, 1, 1, P.g(0.9));
      if (depth === 0 || size < 5) return;
      const kids = 1 + (hash(s, id, 96) > 0.45 ? 1 : 0);
      for (let k = 0; k < kids; k++) cube(x + (kids === 1 ? (hash(s, id, 97) - 0.5) * size * 0.5 : (k - 0.5) * size * 0.62), y - size - (hash(s, id + k, 98) > 0.7 ? 3 + Math.round(Math.sin(t * 0.04 + id) * 2) : 0), size * (0.52 + hash(s, id * 2 + k, 99) * 0.2), depth - 1, id * 2 + k + 1);
    };
    cube(0, -2, 30 + hash(s, n, 100) * 12, 4, n % 30 + 1);
    for (let k = 0; k < 5; k++) { const a = t * 0.02 + k * 1.26, x = Math.cos(a) * 34, y = -70 - k * 9 + Math.sin(a) * 8; R(x - 2, y - 2, 5, 5, P.ink); R(x - 2, y - 2, 5, 1, P.g(1)); R(x - 2, y - 2, 1, 5, P.g(1)); }
  },
  // ---- fire kept as a pet: iron horns bent round a column of it ----
  plasma({ R, oval }, P, t, s, n) {
    const h = 60 + hash(s, n, 101) * 44, horns = 2 + (n % 3 === 2 ? 1 : 0), wide = 18 + hash(s, n, 102) * 8;
    oval(0, 0, wide + 12, 9, 'rgba(0,0,0,0.45)'); oval(0, -2, wide, 6, P.ink); oval(0, -3, wide * 0.6, 3, '#ffb040'); oval(0, -3, wide * 0.3, 2, '#ffffff');
    for (let j = 4; j < h * 0.9; j++) {
      const k = j / (h * 0.9), half = (3 + Math.sin(j * 0.33 - t * 0.25) * 2.5 + Math.sin(j * 0.11 + t * 0.1) * 2) * (1 - k * 0.6) + 1, x = Math.sin(j * 0.12 + t * 0.07) * 2 * k;
      R(x - half - 2, -j, half * 2 + 4, 1, P.g(0.35)); R(x - half, -j, half * 2, 1, k > 0.6 ? P.g(1) : '#ff9030'); R(x - half * 0.5, -j, half, 1, k > 0.75 ? '#ffe0a0' : '#ffe890'); if (k < 0.5) R(x - half * 0.2, -j, Math.max(1, half * 0.4), 1, '#ffffff');
    }
    for (let i = 0; i < horns; i++) {
      const side = horns === 3 && i === 2 ? 0 : i ? 1 : -1;
      for (let j = 0; j < h; j++) {
        const k = j / h, x = side * (wide - Math.sin(k * 1.9) * (wide - 5) * (k > 0.55 ? 1 : k / 0.55) + (k > 0.85 ? (k - 0.85) * 40 : 0)), w = Math.max(1, 5 * (1 - k * 0.8));
        if (side === 0 && j > h * 0.3) break;
        R(x - w, -j - 2, w * 2, 1, P.ink); R(x - w, -j - 2, Math.max(1, w * 0.6), 1, P.body); if (j % 10 < 2) R(x - w, -j - 2, w * 2, 1, P.g(0.9));
      }
    }
    for (let k = 0; k < 10; k++) { const life = (t * 0.7 + k * 19) % 80; R((hash(k, s, 103) - 0.5) * 20 + Math.sin(life * 0.12 + k) * 5, -h * 0.5 - life, 1, 1, life < 40 ? '#ffe890' : P.g(1 - life / 80)); }
  },
};

const GROUND = {
  crystal(wx, wy, r, P) { // cut facets
    const a = (wx + wy) >> 3, b = (wx - wy) >> 3, h = hash(a, b, 104);
    if (mod(wx + wy, 8) === 0 || mod(wx - wy, 8) === 0) return [P.floor, 1.45];
    return h > 0.9 ? [P.glow, 0.75] : [P.floor, 0.72 + ((a * 7 + b * 13) & 3) * 0.11];
  },
  grown(wx, wy, r, P, s) { // skin with veins in it
    const v = Math.abs(fbm(wx, wy, 20, s + 40) - 0.5), w = Math.abs(fbm(wx, wy, 7, s + 41) - 0.5);
    if (v < 0.02) return [P.glow, 0.95];
    return [P.floor, v < 0.045 ? 0.62 : w < 0.03 ? 1.25 : 0.86 + Math.floor(fbm(wx, wy, 9, s + 42) * 3) * 0.09 + (r > 0.92 ? 0.12 : 0)];
  },
  hive(wx, wy, r, P) { // six-sided paving
    const row = Math.floor(wy / 7), ox = wx + (row & 1) * 4, cx = Math.floor(ox / 8), h = hash(cx, row, 105);
    if (mod(ox, 8) === 0 || mod(wy, 7) === 0) return [P.floor, 0.5];
    return h > 0.93 ? [P.glow, 0.9] : [P.floor, 0.8 + (h * 4 | 0) * 0.08];
  },
  floating(wx, wy, r, P) { // squares inside squares
    const m = Math.max(Math.abs(mod(wx, 48) - 24), Math.abs(mod(wy, 48) - 24));
    if (m === 12 || m < 2) return [P.glow, 0.95];
    return [P.floor, m % 6 === 0 ? 0.66 : 0.92 + ((m / 6 | 0) & 1) * 0.12 + (r > 0.95 ? 0.1 : 0)];
  },
  shell(wx, wy, r, P) { // ripples, like scales
    const d = Math.hypot(mod(wx + (Math.floor(wy / 40) & 1) * 20, 40) - 20, mod(wy, 40) - 44) | 0;
    if (d === 30) return [P.glow, 0.85];
    return [P.floor, d % 5 === 0 ? 0.7 : 0.9 + ((d / 5 | 0) & 1) * 0.14];
  },
  fungal(wx, wy, r, P, s) { // a mat of threads
    const v = Math.abs(fbm(wx, wy, 10, s + 43) - 0.5);
    if (hash(wx >> 1, wy >> 1, 106) > 0.988) return [P.glow, 1];
    return [P.floor, v < 0.014 ? 1.5 : 0.78 + Math.floor(fbm(wx, wy, 14, s + 44) * 4) * 0.08 + (r > 0.9 ? 0.1 : r < 0.1 ? -0.1 : 0)];
  },
  cube(wx, wy, r, P) { // a maze of traces
    const h = hash(wx >> 3, wy >> 3, 107), line = h < 0.5 ? mod(wy, 8) === 4 : mod(wx, 8) === 4;
    if (line) return h * 20 % 1 > 0.7 ? [P.glow, 1] : [P.floor, 1.6];
    return [P.floor, ((wx >> 3) + (wy >> 3) & 1 ? 0.8 : 0.95) + (mod(wx, 8) === 0 || mod(wy, 8) === 0 ? -0.2 : 0)];
  },
  plasma(wx, wy, r, P, s) { // cooled rock with the fire still showing through
    const v = Math.abs(fbm(wx, wy, 13, s + 45) - 0.5);
    if (v < 0.012) return [[255, 220, 120], 1];
    if (v < 0.03) return [[255, 120, 30], 0.95];
    return [P.floor, 0.75 + Math.floor(hash(wx >> 2, wy >> 2, 108) * 4) * 0.08];
  },
};

// name, [building material, ground], straight lit lanes on the streets?
export const CULTURES = [
  { id: 'machine', name: 'MACHINE BUILDERS', stuff: [[40, 46, 70], [44, 50, 70]], lanes: true },
  { id: 'crystal', name: 'CRYSTAL GROWERS', stuff: [[150, 200, 230], [70, 96, 130]] },
  { id: 'grown', name: 'LIVING CITIES', stuff: [[190, 110, 130], [96, 60, 84]] },
  { id: 'hive', name: 'HIVE MOUNDS', stuff: [[200, 150, 60], [92, 70, 40]] },
  { id: 'floating', name: 'SKY MASONS', stuff: [[214, 196, 160], [128, 116, 100]], lanes: true },
  { id: 'shell', name: 'SHELL WINDERS', stuff: [[226, 214, 220], [110, 104, 128]] },
  { id: 'fungal', name: 'CAP DWELLERS', stuff: [[210, 190, 220], [58, 50, 76]] },
  { id: 'cube', name: 'THE GRID', stuff: [[30, 30, 44], [22, 24, 36]], lanes: true },
  { id: 'plasma', name: 'FIRE KEEPERS', stuff: [[96, 76, 70], [44, 34, 36]] },
];

/** The colour and brightness of one dot of a people's own ground, or null for the plain plating. */
export function groundOf(d, wx, wy, r) {
  const c = CULTURES[d.culture ?? 0];
  return GROUND[c.id] ? GROUND[c.id](wx, wy, r, palette(d), d.cseed ?? 0) : null;
}

/** One of a people's buildings, its foot at (x, y). `n` picks which; their seed shapes it. */
export function build(ctx, d, x, y, t, n, k = 1, U = 4) {
  const c = CULTURES[d.culture ?? 0];
  if (!BUILD[c.id]) mega(ctx, MEGAS[n % MEGAS.length], x, y, d.glow, t, n, k, U);
  else BUILD[c.id](pen(ctx, x, y, k, U), palette(d), t, (d.cseed ?? 0) + 1, n);
}
