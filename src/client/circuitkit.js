// Circuitra's own workshop on top of dots.js: what its things are made of, and the worn print on them. Drawing only.

import { tone, mix, hash, raw, get, rect, poly, part, line, rough, dye } from './dots.js';

/** A dead machine in the dark: everything sinks to black with a breath of its own colour left, and only what is alive, green light, stays lit. */
export function night(c, key = '-') { // the ground (which has no key) is blacker than what stands on it
  if (c[0] !== '#' || c.length !== 7) return c;
  const r = parseInt(c.slice(1, 3), 16), g = parseInt(c.slice(3, 5), 16), b = parseInt(c.slice(5, 7), 16), l = (r * 0.3 + g * 0.59 + b * 0.11) / 255, out = (R, G, B) => '#' + [R, G, B].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  if (g > 148 && g - r > 52 && g >= b - 6) return out(r * 0.36, 74 + g * 0.74, b * 0.78); // the light in it
  if (b > 160 && b - r > 80) return out(r * 0.35, g * 0.72, b * 0.62); // coolant
  if (r > 215 && g > 150 && b < 120) return c; // a lamp
  const k = l ** 2.2, keep = 0.07 + 0.2 * l, f = key ? 1.42 : 0.98;
  return out((2 + k * 56 + r * keep) * f, (6 + k * 84 + g * keep) * f, (8 + k * 74 + b * keep) * f);
}
dye('circuit', night);

export const INK = '#1c1a34';
/** The workshop's upright box, without the general polygon: these machines are made of little else. */
export const quad = (x, y, w, h, col, tex, o) => part((p, q) => p > x && p < x + w && q > y && q < y + h, [x, y, x + w, y + h], col, tex, o);
export const TIN = '#c2c8d0', COPPER = '#c07c44', GOLD = '#d8ac54', MINT = '#6cf0b4', PALE = '#d8fff0', AMBER = '#ffbe5c', GREEN = '#2f7658';

// ---- materials: (x, y, colour) => colour
/** Moulded black resin: big calm patches, a rubbed spot here and there. */
export const resin = (x, y, c) => { const h = hash((x + (y >> 3) * 5) >> 4, y >> 3, 21); return h < 0.24 ? tone(c, -0.1) : h > 0.86 ? tone(c, 0.06) : c; };
/** Sheet metal in courses, no two the same length. */
export const sheet = (x, y, c) => { const r = Math.floor(y / 6), m = ((y % 6) + 6) % 6, w = 13 + ((r * 7) % 9 + 9) % 9, q = x + r * 5 + 400, k = Math.floor(q / w), e = q - k * w, h = hash(k, r, 22); return m === 5 ? tone(c, -0.36) : e === 0 ? tone(c, -0.3) : m === 0 ? tone(c, 0.2) : e === 2 && m === 2 ? tone(c, -0.34) : h < 0.28 ? tone(c, -0.12) : h > 0.76 ? tone(c, 0.1) : c; };
/** Plate that comes off in flakes: overlapping scales, some gone. */
export const flake = (x, y, c) => { const r = Math.floor(y / 5), m = ((y % 5) + 5) % 5, q = x + (r & 1) * 6 + 600, k = Math.floor(q / 11), e = q - k * 11, h = hash(k, r, 23), n = h < 0.5 ? 0 : 1; return m === 4 && e > n && e < 10 - n ? tone(c, -0.36) : e === 0 && m > 0 ? tone(c, -0.24) : m === 0 ? tone(c, 0.18) : h < 0.2 ? tone(c, -0.16) : h > 0.84 ? mix(c, '#e8a860', 0.32) : c; };
/** Wound wire: close turns, each lit on top. */
export const wound = (x, y, c) => { const m = ((x + (y >> 2)) % 4 + 4) % 4; return m === 0 ? tone(c, -0.42) : m === 1 ? tone(c, 0.24) : m === 3 ? tone(c, -0.14) : c; };
/** Blown grey ash in thin layers. */
export const soot = (x, y, c) => { const m = ((y + Math.floor(hash(x >> 3, 4, 24) * 2)) % 7 + 7) % 7; return m === 6 ? tone(c, -0.2) : m === 0 ? tone(c, 0.12) : hash(x >> 2, y >> 1, 25) < 0.07 ? tone(c, -0.2) : c; };

// ---- worn print: 3 by 5 letters, a digit for each row
const F = { A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', J: '11152', K: '55655', L: '44447', M: '57755', N: '65555', O: '25552', P: '65644', Q: '25563', R: '65655', S: '34216', T: '72222', U: '55557', V: '55552', W: '55775', X: '55255', Y: '55222', Z: '71247', 0: '75557', 1: '26227', 2: '61247', 3: '71317', 4: '55711', 5: '74616', 6: '34757', 7: '71122', 8: '75757', 9: '75716', '-': '00700', '.': '00002', '>': '42124', '/': '11244', ':': '02020' };
/** Letters, s dots to a pixel; `wear` is the share that has rubbed off. */
export function print(text, x, y, c, s = 1, wear = 0) {
  [...text].forEach((ch, i) => { const rows = F[ch]; if (rows) for (let j = 0; j < 5; j++) for (let k = 0; k < 3; k++) if (+rows[j] & (4 >> k) && hash(x + i * 4 + k, y + j, 26) >= wear) rect(x + (i * 4 + k) * s, y + j * s, s, s, c); });
}

/** Growth along an edge: blocky patches that hang down in steps from row y. */
export function growth(x0, x1, y, cols, thick = 0.5, long = 7, salt = 1) {
  for (let x = x0; x < x1; x += 2) {
    const n = hash(x >> 3, salt, 27); if (n > thick) continue;
    const l = 1 + Math.floor(hash(x >> 1, salt, 28) * long * (1 - n / thick * 0.6));
    for (let j = -1; j < l; j++) for (let i = 0; i < 2; i++) if (get(x + i, y + j)) raw(x + i, y + j, j === l - 1 ? tone(cols[0], -0.36) : hash((x + i) >> 1, (y + j) >> 1, 29) < 0.35 ? cols[1] : cols[0]);
  }
}
/** A leg of tin: out of the wall at (x, y), down to the ground at row b, its foot turned out on the solder. */
export function leg(x, y, b, bent = 0) {
  rect(x - 1, y - 1, 6, b - y + 2, INK);
  rect(x, y, 4, 2, '#eef2ee');
  for (let j = y + 2; j <= b - 2; j++) { const q = bent && j > y + 4 ? bent : 0; rect(x + q, j, 4, 1, TIN); raw(x + q, j, '#eef2ee'); raw(x + q + 3, j, '#7c86a0'); }
  rect(x - 1 + bent, b - 1, 6, 2, '#a4acb8'); rect(x - 1 + bent, b - 1, 5, 1, '#e4e8e4');
}
/** One of the same from the side: it steps out to the left (s -1) or the right (1). */
export function sideLeg(x, y, s) {
  const at = (a, b, w, h, c) => rect(s < 0 ? x - a - w + 1 : x + a, y + b, w, h, c);
  at(0, -1, 6, 4, INK); at(4, -1, 5, 10, INK); at(6, 5, 7, 4, INK);
  at(0, 0, 6, 2, '#e4e8e4'); at(5, 1, 3, 6, s < 0 ? TIN : '#98a2b4'); at(7, 6, 5, 2, '#b4bcc4');
}
/** A light set in something: a square, with its bright core. */
export const led = (x, y, c, w = 3, h = 2) => { rect(x - 1, y - 1, w + 2, h + 2, INK); rect(x, y, w, h, c); rect(x, y, Math.max(1, w - 1), 1, tone(c, 0.6)); };
/** Ground drifted up against a foot: a ragged heap from x0 to x1 on row b. */
export function drift(x0, x1, b, c, high = 4, salt = 1) {
  for (let x = x0; x < x1; x++) { const u = Math.min(x - x0, x1 - 1 - x), h = Math.min(1 + (u >> 1), 1 + Math.floor(hash(x >> 2, salt, 31) * high + hash(x >> 4, salt, 32) * high)); for (let j = 0; j < h; j++) raw(x, b - j, j === h - 1 ? tone(c, 0.18) : hash(x >> 2, (b - j) >> 1, 33) < 0.25 ? tone(c, -0.12) : c); }
}
export { tone, mix, hash, raw, get, rect, poly, part, line, rough };
