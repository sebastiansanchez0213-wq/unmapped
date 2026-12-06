// THE ALPHABETS (web only). Every people has its own writing: a glyph for each letter, drawn as hard square pixels,
// 7 wide and 9 tall. GRANFORD is hand made (the first glyph written beside each letter; it has no Q, X or Z: Q is
// written as K, Z as S and X as K then S). The others are made from a seed in their own style, so each looks like
// a different hand: HUSHED (thin combs), CLOTLING (fat blocks), LUSK (stars joined by lines), SCRATCH (the Lacunari's claw strokes in bone). Only drawing data and
// shapes live here; what a player has learned is plain data in sim/tongue.js.

export const GLYPH_W = 7, GLYPH_H = 9;

const centred = rows => {
  const top = (GLYPH_H - rows.length) >> 1;
  return [...Array(top).fill('.'.repeat(GLYPH_W)), ...rows, ...Array(GLYPH_H - rows.length - top).fill('.'.repeat(GLYPH_W))];
};

// ---- Granford, by hand ----
const GRANFORD = {
  A: ['...#...', '..#.#..', '..#.#..', '.#...#.', '.#...#.', '.#...#.', '##...##'], // (rounded: the feet are short)
  B: ['..#.#..', '..#.#..', '..#.#..', '..#.#..', '..#.#..', '..#.#..', '..#.#..'],
  C: ['....#..', '....#..', '....#..', '....#..', '.####..', '....#..', '....#..', '....#..'], // a stem with a bar pointing left from its middle
  D: ['..###..', '.#...#.', '.#.....', '.#.....', '.#.....', '.#.....', '.#.....', '.#.....'], // a candy cane
  E: ['...#...', '.#####.', '...#...', '.#####.', '...#...', '.#####.', '...#...'],
  F: ['..###..', '.......', '.#####.', '..#.#..', '..#.#..', '..#.#..'], // a small pi with a short line above
  G: ['...#...', '..###..', '.#.#.#.', '.#.#.#.', '..###..', '...#...', '...#...'],
  H: ['#..#..#', '#..#..#', '#..#..#', '#..#..#', '#######', '...#...', '...#...', '...#...'], // the M with its middle line pointing down
  I: ['...#...', '...#...', '.#####.', '...#...', '...#...', '...#...', '...#...', '...#...'], // a cross
  J: ['...#...', '...#.##', '..###..', '##.#...', '..###..', '...#.##', '..###..', '##.#...', '...#...'], // a stem with one squiggle winding across it
  K: ['.####..', '.#..#..', '.#..#..', '.####..', '....#..', '....##.', '....#..'], // a small q with a line from low on it pointing right
  L: ['..###..', '.#...#.', '.....#.', '....#..', '...#...', '...#...', '...#...', '...#...'], // the top half of a question mark, its stem running straight down
  M: ['#..#..#', '#..#..#', '#..#..#', '#..#..#', '#######'],
  N: ['...#...', '...#...', '..#.#..', '#.#.#.#', '#.#.#.#', '.##.##.', '.#...#.', '.#...#.'], // a W with its middle point stretched up
  O: ['.#...#.', '.#...#.', '..#.#..', '...#...', '..#.#..', '.#...#.', '.#...#.'],
  P: ['..###..', '.#...#.', '..###..', '...#...', '...#...', '.#####.'],
  R: ['.#####.', '.#...#.', '..#.#..', '..#.#..', '...#...', '...#...', '..#.#..', '..#.#..', '.#...#.'], // a thin x closed at the top into one loop
  S: ['..###..', '.#...#.', '.#.....', '.#.....', '.#...#.', '..###..'], // just a c
  T: ['.#.....', '.#.....', '.###...', '.#..#..', '.#..#..', '.###...', '.#.....', '.#.....'], // a thorn
  U: ['...#...', '..#.#..', '.#...#.', '.#...#.'],
  V: ['.#...#.', '..#.#..', '...#...', '..#.#..', '.#...#.', '...#...', '...#...', '...#...', '...#...'], // an x on a stem
  W: ['.#...#.', '.......', '..###..', '.#...#.', '.#...#.', '..###..'],
  Y: ['...###.', '...#...', '###....', '...#...', '...###.'],
};
// whole words with a sign of their own (Granford): THE is a 4 with a line through it, AND the ampersand
const WORDS = {
  THE: ['....#..', '.#..#..', '.#..#..', '.#..#..', '.####..', '....#..', '....#..', '#######', '....#..'],
  AND: ['..##...', '.#..#..', '.#..#..', '..##...', '.###..#', '#..##.#', '#...##.', '.#..##.', '..##..#'],
};
/** A line over a sign means it is written twice. */
export const DOUBLE_BAR = '.#####.';
export const WORD_SIGNS = ['THE', 'AND'];
// letters the people has no sign of of their own, written with another's
export const ALIAS = { Q: 'K', Z: 'S' };
export const SPELT = { X: 'KS' };

// ---- the made ones ----
const mix = (a, b) => { let h = (a ^ 0x9e3779b9) + Math.imul(b + 1, 0x85ebca6b); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); return (h ^ (h >>> 13)) >>> 0; };
const rng = seed => { let s = seed >>> 0 || 1; return () => { s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x7f4a7c15 >>> 0; return (s >>> 8) / 16777216; }; };
const blank = () => Array.from({ length: GLYPH_H }, () => Array(GLYPH_W).fill(0));
const put = (g, x, y) => { if (x >= 0 && x < GLYPH_W && y >= 0 && y < GLYPH_H) g[y][x] = 1; };
const line = (g, x0, y0, x1, y1) => {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 0; i <= n; i++) put(g, Math.round(x0 + (x1 - x0) * i / (n || 1)), Math.round(y0 + (y1 - y0) * i / (n || 1)));
};
const whole = (r, a, b) => a + Math.floor(r() * (b - a + 1));

/** A thin comb: a stem with ticks off it and a dot above or below. */
function comb(r) {
  const g = blank(), x = whole(r, 2, 4), y0 = whole(r, 0, 2), y1 = whole(r, 6, 8);
  line(g, x, y0, x, y1);
  for (let k = whole(r, 2, 3); k > 0; k--) {
    const y = whole(r, y0, y1), len = whole(r, 1, 2), dir = r() < 0.5 ? -1 : 1;
    line(g, x, y, x + dir * len, y);
    if (r() < 0.4) put(g, x + dir * (len + 1), y - 1);
  }
  if (r() < 0.7) put(g, x + (r() < 0.5 ? -2 : 2), r() < 0.5 ? 0 : 8);
  return g;
}
/** Fat blocks: two by two squares joined into a lump. */
function lump(r) {
  const g = blank(), cells = [[whole(r, 0, 2), whole(r, 0, 3)]];
  for (let k = 40, want = whole(r, 4, 6); k > 0 && cells.length < want; k--) {
    const [cx, cy] = cells[whole(r, 0, cells.length - 1)], [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][whole(r, 0, 3)];
    if (cx + dx >= 0 && cx + dx < 3 && cy + dy >= 0 && cy + dy < 4 && !cells.some(c => c[0] === cx + dx && c[1] === cy + dy)) cells.push([cx + dx, cy + dy]);
  }
  for (const [cx, cy] of cells) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) put(g, cx * 2 + i, cy * 2 + j);
  return g;
}
/** Stars: a few points joined by two lines. */
function stars(r) {
  const g = blank(), pts = Array.from({ length: whole(r, 3, 4) }, () => [whole(r, 0, 6), whole(r, 0, 8)]);
  for (let i = 1; i < pts.length; i++) if (r() < 0.75) line(g, ...pts[i - 1], ...pts[i]);
  for (const [x, y] of pts) { put(g, x, y); if (r() < 0.5) put(g, x + 1, y); }
  return g;
}
/** Scratches: the Lacunari cut their words into bone with a claw: two or three long strokes, one nicked across. */
function scratch(r) {
  const g = blank(), edge = () => {
    const side = whole(r, 0, 3);
    return side < 2 ? [whole(r, 0, 6), side ? 8 : 0] : [side === 2 ? 0 : 6, whole(r, 0, 8)];
  };
  const strokes = [];
  for (let k = whole(r, 2, 3); k > 0; k--) {
    const a = edge(), b = edge();
    if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < 5) continue;
    strokes.push([a, b]);
    line(g, ...a, ...b);
  }
  if (strokes.length) { // a short nick across one of them
    const [a, b] = strokes[whole(r, 0, strokes.length - 1)], t = 0.3 + r() * 0.4;
    const x = Math.round(a[0] + (b[0] - a[0]) * t), y = Math.round(a[1] + (b[1] - a[1]) * t);
    line(g, x - 1, y - 1, x + 1, y + 1);
  }
  return g;
}
const STYLE = { hushed: comb, clotling: lump, lusk: stars, scratch };
const ink = g => g.flat().reduce((a, b) => a + b, 0);
const apart = (a, b) => a.flat().reduce((n, v, i) => n + (v !== b.flat()[i] ? 1 : 0), 0);

function made(lang) {
  const make = STYLE[lang], out = {};
  let salt = [...lang].reduce((h, c) => mix(h, c.charCodeAt(0)), 7);
  const done = [];
  for (const letter of [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', ...WORD_SIGNS]) {
    for (let tries = 0; tries < 400; tries++) {
      const g = make(rng(mix(salt, letter.charCodeAt(0) * 7 + letter.length + tries * 131)));
      if (ink(g) >= 7 && done.every(o => apart(o, g) >= 9 - Math.min(5, tries >> 6))) { done.push(g); out[letter] = g.map(row => row.map(v => (v ? '#' : '.')).join('')); break; }
    }
  }
  return out;
}

export const LANGS = ['granford', 'hushed', 'clotling', 'lusk', 'scratch'];
const cache = {};

/** The glyph for a letter in a language: nine strings of seven characters, '#' where it is inked. */
export function glyphOf(lang, letter) {
  if (!cache[lang]) {
    cache[lang] = lang === 'granford'
      ? Object.fromEntries(Object.entries({ ...GRANFORD, ...WORDS }).map(([k, rows]) => [k, centred(rows)]))
      : made(lang);
  }
  const key = lang === 'granford' ? (ALIAS[letter] ?? letter) : letter;
  return cache[lang][key] ?? null;
}

/**
 * Text as signs: [{ key, glyph, double, word }]. THE and AND are one sign each; a letter written twice running is one
 * sign with a line over it; X is K then S in Granford; anything that is not a letter is { key: ' ' } or { key, punct }.
 */
export function spell(lang, text) {
  const out = [], words = text.toUpperCase().split(/(\s+|[^A-Z\s])/).filter(w => w !== '');
  for (const w of words) {
    if (/^\s+$/.test(w)) { out.push({ key: ' ' }); continue; }
    if (!/^[A-Z]+$/.test(w)) { out.push({ key: w, punct: true }); continue; }
    if (WORD_SIGNS.includes(w)) { out.push({ key: w, glyph: glyphOf(lang, w), word: true }); continue; }
    const letters = lang === 'granford' ? [...w].flatMap(c => [...(SPELT[c] ?? c)]) : [...w];
    for (let i = 0; i < letters.length; i++) {
      const c = letters[i], same = letters[i + 1] === c;
      out.push({ key: lang === 'granford' ? (ALIAS[c] ?? c) : c, glyph: glyphOf(lang, c), double: same });
      if (same) i++;
    }
  }
  return out;
}

/** Which letters have a sign of their own in this language. */
export const signs = lang => (lang === 'granford' ? Object.keys(GRANFORD) : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''));
