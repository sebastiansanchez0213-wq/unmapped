// The animals of Osseon and Tempus, dot by dot, six pixels to a dot. All look to the right. The first two pictures of
// each are its steps, the third is how it stands when it has stopped.

import { fig } from './dots.js';

const legsOf = (body, a, b) => [[...body, ...a], [...body, ...b]];
const BEASTS = {
  // ---- Osseon
  strider: () => { // four bone vanes with skin between them, on five pins; standing, it lets its mop of tongues down and licks the sand
    const sail = ['........b...........', '.......bb...b.......', '.......bm..bb.......', '..b....bm..bm..b....', '..bb...bmm.bm.bb....', '...bm..bmmbbmbbm....', '...bmm.bmmbmmbm.....', '....bmmbmmbmmbb.....', '....shhhhhhhhhhs....', '...hhhhddhhhhhhhh...', '...hhddhhhhddhhhhtt.', '....hhhhhhhhhhhh.tt.'];
    const walk = ['...l..dddddddd..t.t.', '..l...l..l...l..t.t.', '..l...l..l...l....t.', '.l....l..l....l.....', '.l....l...l...l.....', '.l....l...l....l....', 'll...ll..ll....ll...'];
    const step = ['...l..dddddddd.t.t..', '...l..l..l..l..t.t..', '....l.l..l..l..t....', '....l.l..l..l.......', '...l..l...l..l......', '...l..l...l..l......', '..ll.ll..ll.ll......'];
    const lick = ['...l..dddddddd.ttt..', '..l...l..l...l.ttt..', '..l...l..l...l..tt..', '.l....l..l....l.tt..', '.l....l...l...l.tt..', '.l....l...l....ltt..', 'll...ll..ll...tllttt'];
    return { pal: { h: '#a8957a', b: '#e4d8bc', m: '#4e7470', s: '#cdbd9b', d: '#7a6650', l: '#8d7a62', t: '#b0746c' }, edge: '#2a1c1c', art: [...legsOf(sail, walk, step), [...sail, ...lick]] };
  },
  beetle: () => { // three knobs grown together, rowing on a row of bristles, one crooked stalk
    const knobs = ['.........a...', '..hh.....a...', '.hhhh...a....', '.hddhhhaa....', 'hhdhhhdhhh...', 'hhhhhhddhhhh.', 'hpphhhhhhdhh.', 'hhhhpphhhpphh', '.nnnnnnnnnnn.'];
    return { pal: { h: '#bca98a', d: '#7e6c56', p: '#4e7470', a: '#c67e68', n: '#5f4c44', l: '#8d7c60' }, edge: '#241818', art: [[...knobs, '.l.l..l.l..l.'], [...knobs, 'l..l.l..l.l..'], [...knobs, '..l.l..l..l..']] };
  },
  crab: () => { // a huddle of crooked chimneys on a frilled skirt
    const stacks = ['.....rrr......', '.....ror......', '.....qpp.rrr..', '.rrr.ppp.ror..', '.ror.ppq.qpp..', '.qpppppppppp..', '.ppppqpppqppp.', 'cccppcccppccc.', 'ccccccccccccc.'];
    return { pal: { p: '#b4705e', q: '#8a4a44', o: '#2a1418', r: '#d89a86', c: '#3f8a80', f: '#6ab0a0', glow: 'o' }, edge: '#241820', art: [[...stacks, 'f.f.ff.f.ff.f.'], [...stacks, '.f.ff.f.ff.f.f'], [...stacks, 'ff.f.ff.f.f.ff']] };
  },
  wader: c => waderOf(c),
  skimmer: () => ({ pal: { w: '#74bccf', d: '#4c93ac', t: '#3f7f98' }, edge: '#1c3a46', art: [
    ['........w.......', '.......www......', '......wwwww.....', '.....wwdwwwww...', 'ttttwwwddwwwwww.', '.....wwdwwwww...', '......wwwww.....', '.......www......', '........w.......'],
    ['................', '........w.......', '.......wwww.....', '.....wwdwwwww...', 'ttttwwwddwwwwww.', '.....wwdwwwww...', '.......wwww.....', '........w.......', '................'],
    ['................', '.......www......', '......wwwww.....', '.....wwdwwwww...', 'ttttwwwddwwwwww.', '.....wwdwwwww...', '......wwwww.....', '.......www......', '................']] }),
  // ---- Tempus
  tortoise: () => { // a sundial on its back: the shadow of the fin goes round with the hours
    const body = ['........gg.........', '........ggg........', '.....sssgggs.......', '...ssssqgggsss.....', '..sssqsssssqssss...', '..ssssssqsssssss.hh', '.sssqsssssssqssshhk', '.bbbbbbbbbbbbbbbhhh']; return { pal: { g: '#b08c50', s: '#8c7f58', q: '#685d42', b: '#c2a880', h: '#b89a6a', k: '#1c1414', l: '#9a7c52', glow: 'k' }, edge: '#2c2018', art: [...legsOf(body, ['..ll....ll..hh.....', '.ll....ll...l......'], ['...ll....ll.hh.....', '...ll...ll..l......']), [...body, '..ll.....ll..h.....']] }; },
  hare: () => ({ pal: { h: '#cbae88', d: '#a68b69', k: '#241820', n: '#a8746c', e: '#a98d6e', t: '#efe2c8', glow: 'k' }, edge: '#33242c', art: [ // one ear is the minute hand, the other the hour hand
    ['.........e.....', '........ee.e...', '.......ee.ee...', '.......hhhh....', '......hhhkhn...', '..hhhhhhhhh....', 'thhhhhhhhh.....', 'thhhhhhhh......', '..hh.....hh....', '.hh........h...'],
    ['...............', '.........e.....', '........ee.e...', '.......ee.ee...', '.......hhhh....', '..hhhhhhkhn....', '.hhhhhhhhh.....', 'thhhhhhhh......', 'thhhhhhh.......', '...dd.dd.......'],
    ['.......e.......', '.......e.......', '.......e.ee....', '.......ee......', '......hhhh.....', '......hhkhn....', '..hhhhhhhh.....', '.hhhhhhhh......', 'thhhhhhh.......', '.ddd..dd.......']] }),
  winder: () => { // a tin beetle; somebody wound it up once, and the key is still turning
    const tin = ['....sssssss...', '..ssslsssssss.', '.ssslsssssssss', '.sslssssssssek', '.sssssssssssss', '..bbbbbbbbbbb.']; const wide = ['...kk.kk......', '...kkkkk......', '...kk.kk......', '.....k........'], thin = ['.....k........', '.....k........', '.....k........', '.....k........'];
    return { pal: { s: '#6d8fa8', l: '#a8c8d8', b: '#3c4c60', e: '#ffd878', k: '#d8a848', d: '#3c4c60', glow: 'e' }, edge: '#181c28', art: [[...wide, ...tin, '...d...d..d...'], [...thin, ...tin, '..d...d..d....'], [...wide, ...tin, '..d...d...d...']] };
  },
  heron: () => { // its beak and its tail tell the time
    const up = ['.........hh.....', '........hhkooooo', '.........hh.....', '..........h.....', '.........hh.....', '.........h......', '...hhhhhhh......', '..hhhhhhhh......', 'tthhhhhhh.......', '.tthhhhh........'], down = ['................', '................', '................', '................', '................', '................', '...hhhhhhh......', '..hhhhhhhhhh....', 'tthhhhhhh.hh....', '.tthhhhh...hh...'];
    return { pal: { h: '#e4e6dc', t: '#8898a0', k: '#141820', o: '#e8a848', l: '#48403c', glow: 'k' }, edge: '#22303a', art: [[...up, '....l..l........', '....l..l........', '...l....l.......', '...l....l.......', '..ll....ll......'], [...up, '....l.l.........', '....l.l.........', '....ll..........', '....l.l.........', '....ll.ll.......'], [...down, '....l..l...hh...', '....l..l...hk...', '....l..l....o...', '....l..l....o...', '....ll.ll...o...']] };
  },
  toad: () => ({ pal: { g: '#6d9a58', d: '#4c7444', w: '#c8d29a', k: '#141c14', y: '#e8c048', glow: 'ky' }, edge: '#1c2c20', art: [['......yy...', '..ggggykg..', '.gdgggggggg', 'gggdgggwwww', 'gdggggwwww.', 'ggg..gg.gg.'], ['.........yy', '.....ggggyk', '..ggdgggggg', 'gggdgggwwww', 'dd..ggwww..', 'd....d.....'], ['......yy...', '..ggggykg..', '.gdgggggggg', 'gggdgggwwww', 'gdggggwwww.', 'ggg..gg.gg.']] }),
  stag: season => { // its antlers keep the season of its wood
    const body = ['...........a.a.aa.', '...........aaaaa..', '............aa.a..', '.............aa...', '............hhh...', '...........hhkhh..', '...........hhhhhn.', '..tt......hhhh....', '..thhhhhhhhhhh....', '...hhhhhhhhhhh....', '...hhhwwwhhhhh....', '...hhhwwwwhhh.....'], A = ['#f4a8c4', '#6aa84c', '#e08a34', '#e8f2fc', '#d9c9a4'][season] ?? '#e8f2fc', H = ['#b88468', '#a8744c', '#9c6440', '#cfd4e0', '#a5795a'][season] ?? '#b88468';
    const grazing = ['..................', '..................', '..................', '..................', '..................', '..................', '..................', '..tt..............', '..thhhhhhhhhh.....', '...hhhhhhhhhhh....', '...hhhwwwhhhhhh...', '...hhhwwwwhh.hh...', '...hh.hh..hh..hhaa', '...h...h..h.h.hhka', '...h...h..h..hhhhh', '...f...f..f..fhhhn'];
    return { pal: { a: A, h: H, k: '#181018', n: '#3a2428', w: '#ecdcc8', t: '#ecdcc8', f: '#3a2428', glow: 'k' }, edge: '#2c1c24', art: [...legsOf(body, ['...hh.hh..hh.hh...', '..h....h..h...h...', '..h....h..h....h..', '.f....f..f.....f..'], ['...hh.hh..hh.hh...', '....h.h....h.h....', '....hh.....hh.....', '....f.f....f.f....']), grazing] };
  },
  swift: () => ({ pal: { w: '#f2eeff', b: '#b9b0e4', y: '#ffb43c', glow: 'y' }, edge: '#352a6a', art: [ // a bird stopped in the middle of a wingbeat, until you come near
    ['ww............ww', '.wwww......wwww.', '..wwwww..wwwww..', '.....wwbbww.....', '......bbbb......', '.......bby......', '......b.........'], ['................', '................', '......bbb.......', '...wwwbbbbwww...', '.wwwwwbbbbywwww.', 'wwww..bb....wwww', 'w....b.........w'], ['..ww........ww..', '...www....www...', '....wwwwwwww....', '......wbbw......', '......bbbb......', '.......bby......', '......b.........']] }),
  waxsnail: () => { // it carries the end of a candle about
    const house = ['....cccccc....', '....ccdccc....', '...cccdcccc...', '...ccccdccc.e.', '...cdcccccc.e.', '..ssccccccssss', '.sssssssssssss']; return { pal: { c: '#efe0c0', d: '#cdb48c', s: '#c08a78', e: '#e8b0a0', f: '#ff9a34', y: '#fff0a0', k: '#3a2028', glow: 'fy' }, edge: '#2c1420', art: [['.......f......', '......ff......', '......yf......', '.......k......', ...house], ['......f.......', '......ff......', '......fy......', '.......k......', ...house], ['.......f......', '......fff.....', '......yf......', '.......k......', ...house]] };
  },
  moth: () => ({ pal: { w: '#e8cfa0', d: '#a8784c', b: '#5a3a34' }, edge: '#28141c', art: [['ww..ww', 'wdbbdw', '.wbbw.', '..bb..'], ['......', '.wbbw.', 'wdbbdw', '.wbbw.'], ['ww..ww', 'wdbbdw', '.wbbw.', '..bb..']] }),
};
function waderOf(c = '#e4d8c0') { // a tall hooked blade of shell on three stilts, a comb of red threads under the hook; feeding, it tips over and rakes the shallows
  const hook = ['....hhhhhh.....', '..hhhhhhhhhh...', '.hhh.p.p.phhhh.', '.hh..c.c.c..hhh', '.hh..c.c.c...h.', '.hh..p.c.c.....', '.hhh...p.p.....', '..hhh..........', '..hhhhhhhh.....', '...hhtthhtt....'];
  const over = ['...............', '...............', '...............', '....hhhh.......', '..hhhhhhhh.....', '.hhh...hhhhh...', '.hh......hhhh..', '.hhh.......hhh.', '..hhhhhhhh..hh.', '...hhtthhtt.phh'];
  return { pal: { h: c, t: '#b8a88c', p: '#8a4a44', c: '#c67e68', l: '#8d7c6a' }, edge: '#26201c', art: [
    [...hook, '...l..l...l....', '..l...l....l...', '..l...l....l...', '.ll..ll...ll...'],
    [...hook, '...l..l...l....', '...l...l..l....', '....l..l..l....', '...ll.ll.ll....'],
    [...over, '...l..l...l.cph', '..l...l....lc.c', '..l...l....lc.c', '.ll..ll...llc.c']] };
}
const kept = new Map();
/** Picture f (0, 1 a step, 2 standing) of an animal; `v` is its colour, or its season. */
export function beast(kind, f, v = '') { const key = `${kind} ${v}`; let all = kept.get(key); if (!all) { const b = BEASTS[kind](v === '' ? undefined : v); kept.set(key, all = b.art.map(rows => fig(rows, b.pal, true, b.edge))); } return all[f]; }
export const BEAST_KINDS = Object.keys(BEASTS);
