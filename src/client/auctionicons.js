// The pictures of everything the Auction Moon sells: drawn small by hand (8 by 8), then doubled, smoothed, lit from the
// upper left and outlined. Drawing only.

const INKS = { w: '#f4f0fa', k: '#2a2450', y: '#ffd650', r: '#e0505c', p: '#d868d0', g: '#64d078', o: '#c89060', c: '#70d8f0', b: '#5478e0' };
const ART = {
  au_noodle: '..w..w../...w..w./..w..w../yyyyyyyy/rrrrrrrr/.rrrrrr./..rrrr../........',
  au_syrup: '...ww.../...kk.../..pppp../.pppppp./.pwpppp./.pppppp./.pppppp./..pppp..',
  au_drops: '...y..../..yy..y./.yyyy.yy/.ywyy.yy/yyyyyy../yyyyyy../.yyyy.../........',
  au_seed: '.....gg./....gg../...oo.../..oooo../.oowooo./.oooooo./..oooo../...oo...',
  au_fuel: '..kkkk../..k..k../.rrrrrr./.rwrrrr./.rryyrr./.rryyrr./.rrrrrr./.rrrrrr.',
  au_air: '..cccc../.cwcccc./ccccccwc/cccwcccc/.cccccc./...gg.../..gg..../...gg...',
  au_putty: '......../..wwww../.kkkkkk./.bbbbbb./.bwbbbb./.bbbbbb./.kkkkkk./........',
  au_salt: '...kk.../..kkkk../..cccc../.cwcccc./.cccccc./.cccwcc./.cccccc./..cccc..',
  au_pickle: '......y./.....yy./...ggg../..ggggg./.ggwggg./.ggggg../..ggg.../y.......',
  au_balm: '......../.kkkkkk./.pppppp./pppwwppp/ppwwwwpp/pppwwppp/.pppppp./........',
  au_bolts: '.kkkkkk./kbbbbbbk/k.w..w.k/kwwwwwwk/k.ww.wwk/kbbbbbbk/kbbbbbbk/.kkkkkk.',
  au_plum: '....gg../...g..../..pppp../.pwpppp./pppppppp/pppppppp/.pppppp./..pppp..',
  au_trade: '..cccc../.c....cc/c.....c./......../......../.p.....p/pp....p./..pppp..',
  au_giant: '...yy.../..yyyy../.yyyyyy./yyyyyyyy/...yy.../...yy.../.yyyyyy./........',
  au_small: '......../.bbbbbb./...bb.../...bb.../bbbbbbbb/.bbbbbb./..bbbb../...bb...',
  au_ghost: '..wwww../.wwwwww./.wkwwkw./wwkwwkww/wwwwwwww/wwwwwwww/wwwwwwww/w.ww.ww.',
  au_soles: '.yy...../.yy...../.....yy./.....yy./.yy...../.yyy..../.....yy./.....yyy',
  au_moons: '...ww.../...ww.../......../..bbbb../..bbbb../yy....pp/yy....pp/........',
  au_board: '......../......../.......c/cccccccc/.cwwwwc./..b..b../.yy..yy./........',
  au_stilts: '.o....o./.o....o./.ooo.oo./.o....o./.o....o./.o....o./.o....o./.kk...kk',
  au_beetle: '.k....k./..k..k../..gggg../.gwgggg./kggggggk/.gggggg./kggggggk/.k....k.',
  au_crown: '......../y..y..y./yy.y.yy./yyyyyyy./yryyyry./yyyyyyy./......../........',
  au_cape: '..yyyy../..bbbb../.bbbwbb./.bbbbbb./bbwbbbbb/bbbbbwbb/bbbbbbbb/b.bb.bb.',
  au_mask: 'o......o/.o....o./..oooo../.oooooo./okkookko/okwookwo/.oooooo./..o..o..',
  au_puff: '...g..../..ggg.../.ggggg../ggkggkg./ggggggg./.ggggg../..g.g.../........',
  au_jelly: '..cccc../.cwcccc./cccccccc/ckccccko/cccccccc/.c.cc.c./.c..c..c/c..c..c.',
  au_bubbles: '.....cc./....c..c/.....cc./..cc..../.c..c.../..cc..../kkkk..../...kkkkk',
  au_music: '.....yy./.....y.y/.....y../...yyy../...yyy../oooooooo/obbbbbbo/oooooooo',
  au_book: 'kkkkkkk./kpppppyk/kppyppyk/kpyyypyk/kppyppyk/kpppppyk/kwwwwwwk/.kkkkkk.',
  au_dream_weight: '..kkkk../..k..k../.kkkkkk./kkkkkkkk/kkwkkkkk/kkkkkkkk/.kkkkkk./........',
  au_dream_shadow: '..kk..../.kkkk.../..kk..../.kkkk.pp/k.kk.pkp/..kk..pp/.k..k.../.k..k...',
  au_dream_door: '.cccccc./cwwccccc/cwwwwccc/cccccccc/.c.c.c../c.c.c.c./......../........',
  au_dream_name: '.yyyyyy./y......y/y.yyyy.y/y.y..y.y/y.yy.y.y/y....y.y/.yyyy..y/........',
};
// The admin's pet, from a picture of bead art that was handed over, one letter to a bead.
const BEADS = ['#3d3e3a', '#5e6567', '#efe9c6', '#dbb69c', '#a7afb5', '#fefadc', '#8b614d', '#90877a', '#ae7b5c', '#ccc2b5', '#d77456', '#999ca2', '#fdbc8b', '#67493e'];
const MIMI = [
  '.........aa..............', '........aab..............', '.......aba...............', '.......abba..............', '.......acba..............', '.......acda..............',
  '......accda..............', '......accea..............', '......accccaa...aaaaaa...', '.....acccccccaaacccbbba..', '....acccccccccdcccccbba..', '...acebccfccccccccdeaaba.',
  '...agaeccceadcccdddadhaa.', '..aiibccceabbccdddaj.cjj.', '..akacccfbabaccdbaj...c..', '..jaacccccbaccfdda..laab.', '..jacbbecmmkccddda.aagia.', '...eaccbbamkfdddaeaaniia.',
  '...chacfdkkdddddaaannnga.', '....accdddddddaahannnnga.', '....accccdinbaej.aannaaj.', '...acbccfcddah..eaaaajj..', '...acbcbccddda..annae....', '...acccbcccddae.anaa.....',
  '.eadccccccddddaaaaej.....', 'aaccdccccddddddaal.......', 'eabbccebdcebcebbaj.......', '.aaacabbbcabbcaaa........', '..aaaaabaaaabaa..........', '.....aaaab..aa...........'];
/** The pet itself, `s` screen dots to a bead. */
export function mimiCanvas(s = 2) {
  const key = `mimi${s}`;
  if (!made.has(key)) {
    const c = Object.assign(document.createElement('canvas'), { width: 25 * s, height: MIMI.length * s }), ctx = c.getContext('2d');
    MIMI.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') { ctx.fillStyle = BEADS[ch.charCodeAt(0) - 97]; ctx.fillRect(x * s, y * s, s, s); } }));
    made.set(key, c);
  }
  return made.get(key);
}

const grid = id => ART[id].split('/').map(r => [...r].map(c => INKS[c] ?? null));
const shade = (hex, k) => `rgb(${[1, 3, 5].map(i => Math.round(Math.max(0, Math.min(255, parseInt(hex.slice(i, i + 2), 16) * k + (k > 1 ? 26 : 0))))).join()})`;

/** The thing at twice the size: corners smoothed (Scale2x), lit, outlined. 18 by 18; null is nothing. */
function detail(src) {
  const at = (x, y) => src[y]?.[x] ?? null, big = Array.from({ length: 18 }, () => Array(18).fill(null));
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const p = at(x, y), a = at(x, y - 1), b = at(x + 1, y), c = at(x - 1, y), d = at(x, y + 1);
    big[y * 2 + 1][x * 2 + 1] = c === a && c !== d && a !== b ? a : p;
    big[y * 2 + 1][x * 2 + 2] = a === b && a !== c && b !== d ? b : p;
    big[y * 2 + 2][x * 2 + 1] = d === c && d !== b && c !== a ? c : p;
    big[y * 2 + 2][x * 2 + 2] = b === d && b !== a && d !== c ? d : p;
  }
  return big.map((row, y) => row.map((col, x) => {
    if (!col) return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => big[y + j]?.[x + i]) ? '#0a0820' : null;
    const lit = !big[y - 1]?.[x] || !big[y]?.[x - 1], low = !big[y + 1]?.[x] || !big[y]?.[x + 1];
    return shade(col, lit ? 1.12 : low ? 0.62 : (x + y > 20 ? 0.84 : (x * 7 + y * 3) % 13 === 0 ? 1.08 : 1));
  }));
}
const made = new Map();
/** A canvas of the thing, `s` screen dots to one of its own. */
export function iconCanvas(id, s = 2) {
  const key = id + s;
  if (!made.has(key)) {
    const c = Object.assign(document.createElement('canvas'), { width: 18 * s, height: 18 * s }), ctx = c.getContext('2d');
    detail(grid(id)).forEach((row, y) => row.forEach((col, x) => { if (col) { ctx.fillStyle = col; ctx.fillRect(x * s, y * s, s, s); } }));
    made.set(key, c);
  }
  return made.get(key);
}
/** The same thing small and flat (8 by 8), for a counter: `R` paints one of the drawing's own dots. */
export const flatIcon = (R, id, x, y) => grid(id).forEach((row, j) => row.forEach((col, i) => { if (col) R(x + i, y + j, 1, 1, col); }));
const urls = {};
/** For the bag, and for where it lies (null for anything not from the market). */
export function goodPicture(id) {
  if (id === 'au_mimi') return (urls[id] ??= mimiCanvas(1).toDataURL());
  if (!ART[id]) return null;
  return (urls[id] ??= iconCanvas(id, 2).toDataURL());
}
