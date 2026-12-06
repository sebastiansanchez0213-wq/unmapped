// Draws speech as glyphs (web only). A sign is a 7 x 9 pixel glyph; above it, smaller, goes the English letter the player has
// MARKED it as (if any), and above that a bar when the sign stands for a doubled letter. Words the player has taught
// are shown in English instead (see sim/tongue.js). Nothing here ever turns glyphs into English by itself.

import { glyphOf, spell, GLYPH_W, GLYPH_H, DOUBLE_BAR } from './glyphs.js';
import { drawText, textWidth } from './pixeltext.js';

const paths = new Map();
function pathOf(lang, key, rows) {
  const id = `${lang}:${key}`;
  let p = paths.get(id);
  if (!p) {
    p = new Path2D();
    rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] === '#') p.rect(x, y, 1, 1); });
    paths.set(id, p);
  }
  return p;
}

const MARK_H = 9; // the small letter's row (5 x 7 font plus a pixel either side)
const barH = s => s + 1;

/**
 * Where everything of a line of speech goes. `o`: { scale = 3, width = 400, taught = [], marks = {} }.
 * Returns { items, w, h }; an item is a sign { x, y, key, lang, rows, double, mark } or an English word { x, y, english }.
 */
export function layoutGlyphText(lang, text, o = {}) {
  const s = o.scale ?? 3, width = o.width ?? 400, taught = o.taught ?? [], marks = o.marks ?? {};
  const signW = GLYPH_W * s, adv = signW + 2 * s, rowH = MARK_H + barH(s) + GLYPH_H * s + 8;
  const items = [];
  let x = 0, row = 0, w = 0;
  const place = (need, then) => { // start a new row when the word does not fit
    if (x > 0 && x + need > width) { x = 0; row++; }
    then();
  };
  for (const word of String(text).toUpperCase().split(/ +/).filter(Boolean)) {
    if (taught.includes(word)) {
      const need = textWidth(word, 2);
      place(need, () => { items.push({ x, y: row * rowH + MARK_H + barH(s) + ((GLYPH_H * s - 14) >> 1), english: word, lang }); x += need + adv; });
    } else {
      const signs = spell(lang, word).filter(g => g.glyph);
      const need = signs.length * adv - 2 * s;
      place(need, () => {
        for (const g of signs) {
          items.push({ x, y: row * rowH, key: g.key, lang, rows: g.glyph, double: !!g.double, mark: marks[g.key] ?? '', scale: s });
          x += adv;
        }
        x += adv - s; // a space between words
      });
    }
    w = Math.max(w, x);
  }
  return { items, w: Math.min(w, width), h: (row + 1) * rowH, rowH };
}

/** Draw a laid-out line at (x, y). `o`: { color, markColor, englishColor, dim: keys not to ink } */
export function paintLayout(ctx, lay, x, y, o = {}) {
  const ink = o.color ?? '#efe3c2', markInk = o.markColor ?? '#7fe0ff', english = o.englishColor ?? '#ffd96b';
  for (const it of lay.items) {
    const px = Math.round(x + it.x), py = Math.round(y + it.y);
    if (it.english) { drawText(ctx, it.english, px, py, 2, english); continue; }
    const s = it.scale;
    if (it.mark) {
      const label = it.mark, mw = textWidth(label, 1);
      drawText(ctx, label, px + ((GLYPH_W * s - mw) >> 1), py + 1, 1, markInk);
    }
    if (it.double) { // a line over the sign: written twice
      const bar = pathOf('bar', DOUBLE_BAR, [DOUBLE_BAR]);
      ctx.save();
      ctx.translate(px, py + MARK_H);
      ctx.scale(s, 1);
      ctx.fillStyle = ink;
      ctx.fill(bar);
      ctx.restore();
    }
    ctx.save();
    ctx.translate(px, py + MARK_H + barH(s));
    ctx.scale(s, s);
    ctx.fillStyle = o.picked === it.key ? '#ffe9a0' : ink;
    ctx.fill(pathOf(it.lang, it.key, it.rows));
    ctx.restore();
  }
}

/** One call: lay out and draw. Returns the layout (its h is the height used). */
export function drawGlyphText(ctx, lang, text, x, y, o = {}) {
  const lay = layoutGlyphText(lang, text, o);
  paintLayout(ctx, lay, x, y, o);
  return lay;
}

/** A single glyph (as in the lexicon's grid), with its marked letter above it. */
export function drawGlyph(ctx, lang, key, x, y, s, o = {}) {
  const rows = glyphOf(lang, key);
  if (!rows) return;
  const lay = { items: [{ x: 0, y: 0, key, lang, rows, double: false, mark: o.mark ?? '', scale: s }] };
  paintLayout(ctx, lay, x, y, o);
}
export const glyphBox = s => ({ w: GLYPH_W * s, h: MARK_H + barH(s) + GLYPH_H * s });
