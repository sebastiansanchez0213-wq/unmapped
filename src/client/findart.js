// How the things to find look (sim/finds.js): the treasures and their sparkle, the lucky crates, the golden trader, the
// card that comes up for a find, the warmer-or-colder line and the album (C). All square pixels; no circles.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { hash } from '../sim/auction.js';
import { stampOf, STAMPS } from '../sim/malls.js';
import { SETS, SET_NAMES, TOTAL, RARITY, PRIZE, layout, book, has, crateReady, golden, rarityOf } from '../sim/finds.js';
import { inHall } from '../sim/exchange.js';
import { rgb } from './g.js';
import { textWidth } from './pixeltext.js';
import { sfx } from './audio.js';

const P = 3;
const box = (ctx, x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x / P) * P, Math.round(y / P) * P, Math.round(w / P) * P, Math.round(h / P) * P); };
const edged = (ctx, x, y, w, h, col) => { box(ctx, x - 3, y - 3, w + 6, h + 6, '#0a0820'); box(ctx, x, y, w, h, col); };
const middle = (g, text, x, y, s, col) => g.text(text, Math.round(x - textWidth(text, s) / 2), Math.round(y), s, col);

// 9 by 9: A the colour, L its light, D its shade
const SHAPES = {
  gem: '....L..../...LAA.../..LLAAD../.LLAAADD./.LAAAADD./..AAADD../...ADD.../....D..../.........',
  orb: '........./..LAAA.../.LLAAAAD./.LAAAAAD./.AAAAAAD./.AAAAADD./..AADDD../..DDDDD../.........',
  cup: '........./.LLLLLLL./.LAAAAAD./..LAAAD../..LAAAD../...AAA.../....D..../..ADDDD../.........',
  key: '..LAA..../.LA.AD.../.A...D.../.AA.DD.../..ADD..../....AD.../.....AD../.....ADD./......AD.',
  bell: '....D..../...LAA.../..LAAAD../..LAAAD../..LAAAD../.LAAAAAD./.LLLAADDD/....D..../.........',
  heart: '........./.LA..AD../LLAAAAAD./LAAAAAAD./.AAAAAD../..AAAD.../...AD..../....D..../.........',
  jar: '..DDDDD../...LAD.../..L...D../.L.....D./.LAAAAAD./.LAAAAAD./.LAAAAAD./..DDDDD../.........',
  die: '........./.LLLLLLD./.LAAAAAD./.LADADAD./.LAAAAAD./.LADADAD./.LAAAAAD./.DDDDDDD./.........',
  glove: '.L.L.L.../.A.A.A.../.A.A.A.L./.AAAAA.A./.LAAAAAD./.LAAAAD../..AAAD.../..DDDD.../.........',
  star: '....L..../....A..../...LAA.../LAAAAAAAD/..AAAAD../...AAD.../..AA.AD../.A.....D./.........',
  coin: '........./...LLL.../..LAAAD../.LADDDAD./.LADLDAD./.LADDDAD./..AAAAD../...DDD.../.........',
  scale: '....A..../LAAAAAAAD/.A..A..A./A.A.A.A.A/LLL.A.LLL/....A..../....A..../..LAAAD../.........',
  fan: '.L..L..L./.LA.A.AD./..LAAAD../..LAAAD../...AAA.../....D..../....D..../...LAD.../.........',
  tooth: '........./.LAA.AAD./.LAAAAAD./.LAAAAAD./..LAAAD../..AA.AD../..A...D../..A...D../.........',
  letter: '........./LLLLLLLLL/LDAAAAADL/LAADADAAL/LAAADAAAL/LAAAAAAAL/DDDDDDDDD/........./.........',
  crown: '........./L...L...L/LA.LAD.AD/LAALAADAD/LAAAAAAAD/LDADADADD/LAAAAAAAD/DDDDDDDDD/.........',
  flower: '...LA..../.LA.D.LA./.AADDDAA./..DLLLD../.DDLLLDD./.LADDDLA./.AA.D.AA./....D..../...DD....',
  leaf: '......LL./....LLAA./...LAAAD./..LAADAD./.LAADAAD./.AADAAD../.ADDDD.../.D......./D........',
  bug: '.D.....D./..D...D../...LAD.../.DLADAAD./..LADAD../.DLADAAD./..LADAD../.D.ADD.D./.........',
  mushroom: '........./...LLA.../.LLAAAAD./LLALAAADD/AAAAAADDD/...LAD.../...LAD.../..LAAAD../.........',
  lantern: '....D..../...DDD.../..LAAAD../.LALALAD./.LALALAD./.LALALAD./..LAAAD../...DDD.../....A....',
  mask: '........./.LLAAAAD./LAAAAAAAD/LA..A..AD/LAAAAAAAD/.AAD.DAD./..AAAAD../...DDD.../.........',
  shell: '........./....LAA../..LLADAD./.LADAADAD/LADAADAAD/LAAADAADD/.DDDDDDD./...DD..../.........',
  fish: '........./........./...LLA..D/.LAAAAADD/LA.AADAAD/.AAAAADDD/...AAD..D/........./.........',
  ring: '........./..LAAAD../.LD...LD./.A.....A./.A.....A./.AL...AD./..ALAAD../........./.........',
  rocket: '....L..../...LAD.../...ADD.../...LAD.../..ALAAD../.AALAADD./.A.LAD.D./....D..../...D.D...',
  cog: '....A..../.AA.A.AA./.ALAAAAD./..AAAAA../AAAD.DAAA/..AA.AD../.AAAAAAD./.AA.A.DD./....D....',
};
const ROW_TONES = [[240, 160, 255], [210, 245, 255], [255, 222, 110], [150, 255, 150], [110, 255, 210], [120, 250, 240], [150, 190, 255], [255, 170, 100], [255, 186, 96]];
const TONES = [['#80e0e8', '#e0fcff', '#38809c'], ['#b890f8', '#ecdcff', '#6840a8'], ['#ffd650', '#fff6c0', '#b07c10']]; // by rarity
/** The shape at twice the detail, corners smoothed (Scale2x): 18 by 18, drawn with the same dots as everything else. */
function fine(rows) {
  const at = (x, y) => rows[y]?.[x] ?? '.', out = Array.from({ length: rows.length * 2 }, () => Array(rows.length * 2).fill('.'));
  for (let y = 0; y < rows.length; y++) for (let x = 0; x < rows.length; x++) {
    const p = at(x, y), a = at(x, y - 1), b = at(x + 1, y), c = at(x - 1, y), d = at(x, y + 1);
    out[y * 2][x * 2] = c === a && c !== d && a !== b ? a : p;
    out[y * 2][x * 2 + 1] = a === b && a !== c && b !== d ? b : p;
    out[y * 2 + 1][x * 2] = d === c && d !== b && c !== a ? c : p;
    out[y * 2 + 1][x * 2 + 1] = b === d && b !== a && d !== c ? d : p;
  }
  return out.map(r => r.join(''));
}
function shape(ctx, name, x, y, s, tone, big = false) {
  const [A, L, D] = tone, ink = { A, L, D };
  const rows = big ? fine(SHAPES[name].split('/')) : SHAPES[name].split('/');
  rows.forEach((row, j) => [...row].forEach((ch, i) => { // a dark rim first
    if (ch === '.') return;
    ctx.fillStyle = '#0a0820';
    ctx.fillRect(x + i * s - s, y + j * s, s * 3, s); ctx.fillRect(x + i * s, y + j * s - s, s, s * 3);
  }));
  rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ink[ch]) { ctx.fillStyle = ink[ch]; ctx.fillRect(x + i * s, y + j * s, s, s); } }));
}
const glitter = (ctx, x, y, clock, seed, col, wide) => {
  for (let k = 0; k < 4; k++) {
    const t = (clock + seed * 17 + k * 23) % 60;
    if (t > 30) continue;
    const px = x + (hash(seed + k, Math.floor((clock + seed * 17 + k * 23) / 60)) - 0.5) * wide, py = y - hash(k, seed) * wide * 0.8, s = t < 15 ? 6 : 3;
    box(ctx, px - s, py, s * 2 + 3, 3, col); box(ctx, px, py - s, 3, s * 2 + 3, col);
  }
};

/** Everything findable that is in sight, standing on the ground (for standingAuction). `whole` draws one of the Ouroth. */
export function standingFinds(g, state, ws, cx, cy, clock, whole) {
  const ctx = g.ctx, out = [], seen = p => p.x > cx - 120 && p.x < cx + W + 120 && p.y > cy - 40 && p.y < cy + H + 160;
  const { treasures, crates } = layout();
  for (const c of treasures) {
    if (has(state, c.id) || !seen(c)) continue;
    out.push({ id: `treasure ${c.id}`, y: c.y + 80, draw: () => { // (in front of anyone standing near, so it can be seen)
      const r = rarityOf(c.k), x = Math.round((c.x - cx) / P) * P, y = Math.round((c.y - cy) / P) * P, bob = Math.round(Math.sin(clock * 0.07 + c.id) * 2) * P;
      box(ctx, x - 15, y - 3, 30, 6, '#00000050');
      box(ctx, x - 21, y - 6, 42, 9, TONES[r][0] + '33');
      shape(ctx, c.shape, x - 27, y - 60 + bob, 3, TONES[r], true);
      glitter(ctx, x, y - 6, clock, c.id, r === 2 ? '#fff0a0' : '#ffffff', r ? 72 : 48);
      if (r === 2) for (let j = 0; j < 12; j++) box(ctx, x - 3, y - 48 - j * 12, 6, 9, `rgba(255,220,90,${0.45 - j * 0.035})`);
    } });
  }
  for (const b of crates) {
    if (!seen(b)) continue;
    const full = crateReady(state, ws, b.i);
    out.push({ id: `crate ${b.i}`, y: b.y + (full ? 60 : 0), draw: () => {
      const x = Math.round((b.x - cx) / P) * P, y = Math.round((b.y - cy) / P) * P, hop = full && (clock + b.i * 41) % 150 < 14 ? 6 : 0;
      box(ctx, x - 27, y - 3, 54, 9, '#00000050');
      edged(ctx, x - 24, y - 30 - hop, 48, 30, full ? '#8c5c30' : '#4c3c38');
      for (const k of [-18, 12]) box(ctx, x + k, y - 30 - hop, 6, 30, full ? '#e8c060' : '#807068');
      if (full) { edged(ctx, x - 27, y - 42 - hop, 54, 12, '#a87040'); box(ctx, x - 27, y - 42 - hop, 54, 3, '#d8a060'); box(ctx, x - 6, y - 33 - hop, 12, 12, '#fff0a0'); box(ctx, x - 3, y - 30 - hop, 6, 6, '#b07c10'); glitter(ctx, x, y - 24, clock, b.i + 500, '#fff0a0', 66); }
      else edged(ctx, x - 24, y - 51, 48, 12, '#3c2c28');
    } });
  }
  const gold = golden(state, ws);
  if (seen(gold)) out.push({ id: 'au golden', y: gold.y + 80, draw: () => {
    const x = gold.x - cx, y = gold.y - cy;
    box(ctx, x - 45, y - 9, 90, 15, '#ffd65044');
    whole(ctx, x, y, 3, clock, gold.away, 5);
    glitter(ctx, x, y - 30, clock, 900, '#fff0a0', 110); glitter(ctx, x, y - 70, clock, 950, '#ffffff', 80);
    g.label('THE GOLDEN TRADER', x, y + 8, 1, '#ffd650');
  } });
  return out;
}

// ---- on the screen ----
const BUTTON = { x: 396, y: 88, w: 168, h: 24 };
const album = { open: false, at: -1, known: null, card: null, until: 0 };
export const albumOpen = () => album.open;
export const albumTakes = c => c.x >= BUTTON.x && c.x < BUTTON.x + BUTTON.w && c.y >= BUTTON.y && c.y < BUTTON.y + BUTTON.h;
export function albumInput({ input, state, player, commands }) {
  const hit = (c, r) => c.x >= r.x && c.x < r.x + r.w && c.y >= r.y && c.y < r.y + r.h;
  if (inHall(player.x)) { album.open = false; return; }
  if (input.pressed.has('c') || input.clicks.some(c => hit(c, BUTTON))) { album.open = !album.open; sfx(album.open ? 'open' : 'close', 60); return; }
  if (!album.open) return;
  if (input.pressed.has('escape') || input.clicks.some(c => hit(c, { x: 836, y: 44, w: 30, h: 26 }))) album.open = false;
  const m = input.mouse;
  album.at = -1;
  if (m && m.x >= 372 && m.x < 372 + 8 * 56 && m.y >= 104 && m.y < 104 + 9 * 46) album.at = Math.floor((m.y - 104) / 46) * 8 + Math.floor((m.x - 372) / 56);
}

const DIRS = (dx, dy) => [Math.abs(dy) > Math.abs(dx) * 0.4 ? (dy < 0 ? 'NORTH' : 'SOUTH') : '', Math.abs(dx) > Math.abs(dy) * 0.4 ? (dx < 0 ? 'WEST' : 'EAST') : ''].filter(Boolean).join('-');
/** The count, warmer or colder, the golden trader's whereabouts, and the card for a new find (over the street). */
export function shadeFinds(g, state, ws, player, clock) {
  const ctx = g.ctx, b = book(state), got = b.got;
  edged(ctx, BUTTON.x, BUTTON.y, BUTTON.w, BUTTON.h, '#242c68');
  middle(g, `TREASURES ${got.length}/${TOTAL}   C`, BUTTON.x + BUTTON.w / 2, BUTTON.y + 8, 1, rgb(255, 226, 140));
  let best = null, d = 760;
  for (const c of layout().treasures) { const e = Math.hypot(c.x - player.x, c.y - player.y); if (e < d && !got.includes(c.id)) { d = e; best = c; } }
  let line = 120;
  if (best) {
    const heat = d < 200 ? 2 : d < 420 ? 1 : 0, beat = Math.floor(clock / (heat === 2 ? 8 : heat ? 16 : 30)) % 2;
    const text = ['SOMETHING GLINTS NEARBY', `WARMER... ${DIRS(best.x - player.x, best.y - player.y)}`, 'VERY CLOSE!'][heat];
    middle(g, text, W / 2, line, 2, rgb(...[[150, 200, 255], [255, 200, 120], [255, 120, 140]][heat], beat ? 255 : 170));
    line += 20;
  }
  const gold = golden(state, ws), far = Math.hypot(gold.x - player.x, gold.y - player.y);
  if (far > 420 && far < 3800) middle(g, `THE GOLDEN TRADER IS ${Math.max(1, Math.round(far / 960))} SCREENS ${DIRS(gold.x - player.x, gold.y - player.y)}`, W / 2, line, 1, rgb(255, 214, 80));
  // a new one in the book: show it off
  if (album.known === null || got.length < album.known) album.known = got.length;
  if (got.length > album.known) { album.known = got.length; album.card = got.at(-1); album.until = performance.now() + 4000; sfx('glint', 100); if (rarityOf(album.card % 8) === 2) sfx('splash', 90); }
  if (album.card !== null && performance.now() < album.until) {
    const q = Math.floor(album.card / 8), k = album.card % 8, r = rarityOf(k), [name, form] = SETS[q][k];
    const wide = Math.max(360, textWidth(name, 2) + 60), x = W / 2 - wide / 2, y = H - 250;
    edged(ctx, x, y, wide, 150, ['#1c4858', '#3c2470', '#7c5810'][r]); box(ctx, x + 6, y + 6, wide - 12, 3, TONES[r][0]); box(ctx, x + 6, y + 141, wide - 12, 3, TONES[r][0]);
    shape(ctx, form, W / 2 - 27, y + 18, 3, TONES[r], true);
    glitter(ctx, W / 2, y + 70, clock, 1234, '#ffffff', 150);
    middle(g, name, W / 2, y + 84, 2, rgb(255, 255, 255));
    middle(g, `${RARITY[r]}  +${PRIZE[r]} GLINTS`, W / 2, y + 108, 2, rgb(255, 226, 140));
    middle(g, `${SETS[q].filter((_, i) => got.includes(q * 8 + i)).length} OF 8 FROM ${SET_NAMES[q]}`, W / 2, y + 130, 1, rgb(190, 200, 240));
  }
}

/** The album: a row to a quarter, what you have and the shape of what you have not. */
export function albumHud(g, state) {
  if (!album.open) return;
  const ctx = g.ctx, got = book(state).got;
  edged(ctx, 88, 40, 784, 500, '#241a54'); box(ctx, 97, 49, 766, 482, '#32286c');
  middle(g, `YOUR TREASURES: ${got.length} OF ${TOTAL}`, W / 2, 56, 2, rgb(255, 226, 140));
  middle(g, 'X', 851, 50, 2, rgb(255, 160, 170));
  g.text('COMMON 3   RARE 8   LEGENDARY 25   FULL ROW +40', 372, 84, 1, rgb(170, 185, 240));
  g.text(`STAMPS ${stampOf(state).length}/${STAMPS}`, 112, 84, 1, rgb(255, 226, 140));
  SETS.forEach((set, q) => {
    const y = 104 + q * 46, n = set.filter((_, k) => got.includes(q * 8 + k)).length;
    g.text(SET_NAMES[q], 112, y + 10, 1, rgb(...ROW_TONES[q]));
    g.text(`${n}/8${n === 8 ? '  COMPLETE!' : ''}`, 112, y + 24, 1, rgb(150, 160, 210));
    set.forEach(([, form], k) => {
      const x = 372 + k * 56, mine = got.includes(q * 8 + k), r = rarityOf(k);
      box(ctx, x + 3, y + 3, 48, 40, album.at === q * 8 + k ? '#6a7cd0' : r === 2 ? '#4c3c18' : r ? '#3a2860' : '#1c1844');
      if (mine) shape(ctx, form, x + 14, y + 10, 3, TONES[r]);
      else shape(ctx, form, x + 14, y + 10, 3, ['#141030', '#141030', '#141030']);
    });
  });
  if (album.at >= 0) {
    const q = Math.floor(album.at / 8), k = album.at % 8, r = rarityOf(k);
    middle(g, got.includes(album.at) ? `${SETS[q][k][0]}  (${RARITY[r]})` : `NOT FOUND YET  (${RARITY[r]})${r === 2 ? ': LOOK IN THE CORNERS OF A GREAT SQUARE' : ''}`, W / 2, 520, 1, rgb(255, 255, 255));
  }
}
