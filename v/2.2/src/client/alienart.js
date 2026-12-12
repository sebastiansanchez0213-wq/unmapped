// The animals of Empyrean (web only): nothing here is anything you know. Letter art, two frames each, square pixels.
// a outline, b body, c light, d shade, e white, f black, g glow

import { rgb } from './g.js';

const make = (body, light, dark, glow, px, flies, a, b) => ({ pal: [[26, 18, 34], body, light, dark, [255, 255, 252], [16, 10, 20], glow].map(c => rgb(...c)), px, flies, art: [a, b] });

export const ALIENS = {
  // heaven
  'HALO STRIDER': make([232, 224, 255], [255, 255, 255], [162, 146, 214], [255, 224, 60], 3, false,
    ['...ggggggg...', '..g.......g..', '...ggggggg...', '.....aaa.....', '....abcba....', '...abeeeba...', '...abeffea...', '...abbeeda...', '....adbda....', '...a.a.a.a...', '..a..a.a..a..', '..a.a...a.a..', '.a..a...a..a.', '.g..g...g..g.'],
    ['.............', '...ggggggg...', '..g.......g..', '...ggggggg...', '.....aaa.....', '....abcba....', '...abeeeba...', '...abffeea...', '...abbeeda...', '....adbda....', '..a..a.a..a..', '..a.a...a.a..', '..a.a...a.a..', '..g.g...g.g..']),
  'SERAPH JELLY': make([255, 168, 214], [255, 226, 244], [196, 96, 170], [130, 240, 255], 3, true,
    ['.....aaaa.....', '...aaccccaa...', '..acbbbbbbca..', '.acbeebbeebca.', '.abbefbbfebba.', '.abbbbeebbbba.', '.adbbbfebbbda.', '..adddddddda..', '..a.a.aa.a.a..', '..b.b.bb.b.b..', '.b..b.b..b..b.', '.g..g.g..g..g.'],
    ['.....aaaa.....', '...aaccccaa...', '..acbbbbbbca..', '.acbeebbeebca.', '.abbfebbefbba.', '.abbbbeebbbba.', '.adbbbefbbbda.', '..adddddddda..', '..a.a.aa.a.a..', '...b.b..b.b...', '...b..bb..b...', '...g..gg..g...']),
  'EYE WHEEL': make([255, 206, 70], [255, 244, 160], [190, 128, 24], [120, 220, 255], 3, true,
    ['....aaaaa....', '..aaceeecaa..', '.aebbfefbbea.', '.abbaaaaabba.', 'acea.....aeca', 'aefa.ggg.afea', 'acea.gfg.aeca', 'aefa.ggg.afea', 'acea.....aeca', '.abbaaaaabba.', '.aebbfefbbea.', '..aadeeedaa..', '....aaaaa....'],
    ['....aaaaa....', '..aacfefcaa..', '.afbbeeebbfa.', '.abbaaaaabba.', 'aefa.....afea', 'acea.....aeca', 'aefa.ggg.afea', 'acea.....aeca', 'aefa.....afea', '.abbaaaaabba.', '.afbbeeebbfa.', '..aadfefdaa..', '....aaaaa....']),
  'CHOIR WORM': make([150, 236, 210], [220, 255, 240], [78, 168, 160], [255, 170, 200], 3, false,
    ['...........aaaa...', '..........aceeca..', '..........aefefa..', '....aaa...abbbba..', '...acbca..abffba..', '...aefba.aabggba..', '.aaabffaacbabbda..', 'acbabbdaefbaadda..', 'aefaaddabffa.aa...', 'abfa.aa.abbda.....', '.aa......aaa......'],
    ['...........aaaa...', '..........aceeca..', '...........aefefa.', '...........abbbba.', '....aaa...aabffba.', '...acbca.acbabbda.', '.aaaefba.aefbadda.', 'acbabffaaabffaaa..', 'aefabbdaa.abbda...', 'abfaadda...aaa....', '.aa..aa...........']),
  'TOWER SNAIL': make([186, 160, 250], [226, 214, 255], [124, 98, 190], [255, 232, 90], 3, false,
    ['......g.......', '.....aca......', '.....acba.....', '....acfbda....', '....abbbda....', '...acfbfbda...', '...abbbbbda...', '..acfbfbfbda..', '..abbbbbbbda.g', '..adddddddda.a', '...aaaaaaaa.ae', '.accccccccccea', 'abbbbbbbbbbbfa', '.aaaaaaaaaaaa.'],
    ['......g.......', '.....aca......', '.....acba.....', '....acgbda....', '....abbbda....', '...acgbgbda...', '...abbbbbda...', '..acgbgbgbda..', '..abbbbbbbdag.', '..adddddddda.a', '...aaaaaaaa.ea', '.accccccccccea', 'abbbbbbbbbbbfa', '.aaaaaaaaaaaa.']),
  'WINGED KNOT': make([250, 250, 255], [255, 255, 255], [170, 190, 230], [255, 200, 60], 3, true,
    ['aa..........aa', 'acaa......aaca', 'abccaa..aaccba', '.aabbcaacbbaa.', 'aaa.abeebaaaaa', 'acccaefeeaccca', '.abbbaeeabbba.', '..aaacbbcaaa..', '..acbaggabca..', '.acba....abca.', '.aaa......aaa.'],
    ['..............', '..............', '....aaaaaa....', '.aaacbeebcaaa.', 'accbbefeebbcca', 'abbaaaeeaaabba', 'acccacbbcaccca', '.abbbaggabbba.', '..aaa....aaa..', '..a........a..', '..............']),
  // below the line
  'GRINNING STOOL': make([196, 70, 60], [244, 130, 90], [120, 34, 40], [255, 210, 60], 3, false,
    ['...aaaaaaaa...', '..accccccccca.', '.acbfbbbbfbbda', 'abbbbbbbbbbbba', 'aeaeaeaeaeaeaa', 'affffffffffffa', 'aaeaeaeaeaeaea', 'abbbbbbbbbbbda', '.addddddddddda', '..aa.aa.aa.aa.', '..a..a..a..a..', '.aa..aa.aa..aa'],
    ['..............', '...aaaaaaaa...', '..accccccccca.', '.acbgbbbbgbbda', 'abbbbbbbbbbbba', 'aeaeaeaeaeaeaa', 'aaeaeaeaeaeaea', 'abbbbbbbbbbbda', '.addddddddddda', '..aa.aa.aa.aa.', '.aa..aa.aa..aa', '..............']),
  'MANY EYE': make([92, 70, 120], [150, 118, 190], [52, 38, 74], [255, 120, 40], 3, false,
    ['....aaaaaa....', '..aaccccccaa..', '.acgfbbgfbbca.', '.abbbbbbbbgfa.', 'abgfbgfgbbbbba', 'abbbbbbbbgfbda', '.adbgfbbbbbda.', '..addddddddaa.', '.aa.a.aa.a.aa.', 'a..a..aa..a..a', 'a.a........a.a'],
    ['....aaaaaa....', '..aaccccccaa..', '.acfgbbfgbbca.', '.abbbbbbbbfga.', 'abfgbfgfbbbbba', 'abbbbbbbbfgbda', '.adbfgbbbbbda.', '..addddddddaa.', '..aa.aaaa.aa..', '.a..a.aa.a..a.', '.a..a....a..a.']),
  'SIGNAL NECK': make([120, 110, 100], [176, 164, 148], [72, 64, 62], [255, 90, 40], 3, false,
    ['.........aaaa.', '........aggfga', '........agffga', '.........aggga', '..........aba.', '.........aba..', '........aba...', '........aba...', '..aaaaaaaba...', '.accccccbbda..', 'acbbbbbbbbda..', '.adda..adda...', '..aa....aa....', '..a.a...a.a...'],
    ['..........aaaa', '.........agfgg', '.........affga', '..........agga', '..........aba.', '.........aba..', '.........aba..', '........aba...', '..aaaaaaaba...', '.accccccbbda..', 'acbbbbbbbbda..', '.adda..adda...', '...aa..aa.....', '...a....a.....']),
  'HOOK DRIFTER': make([60, 44, 66], [112, 86, 124], [34, 24, 42], [255, 150, 40], 3, true,
    ['a............a', 'aa..........aa', 'aba..aaaa..aba', 'abbaacccbaabba', '.abbbgfgfbbba.', '..aabbbbbbaa..', '....abeeba....', '.....afea.....', '......bb......', '.....b..b.....', '.....a...a....', '....aa..aa....'],
    ['..............', '.....aaaa.....', '..aaacccbaaa..', '.abbbgfgfbbba.', 'abbabbbbbbabba', 'aba.abeeba.aba', 'aa...afea...aa', 'a.....bb.....a', '.....b..b.....', '....b....b....', '....a....a....', '..............']),
};

export const HEAVENLY = ['HALO STRIDER', 'SERAPH JELLY', 'EYE WHEEL', 'CHOIR WORM', 'TOWER SNAIL', 'WINGED KNOT'];
