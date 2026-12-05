// The small wildlife of Midden, Mire and Lethe: plenty of it, each planet its own. None of it bites. Like the life of
// Derma it follows from the clock and fixed numbers, so nothing is saved; how it takes to you is drawn for the one
// looking.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as M from '../sim/mire.js';
import { PLACES } from '../sim/villages.js';
import { WORLDS } from '../sim/worlds.js';
import { spot, hash } from '../sim/smallplanet.js';
import { place } from './dermaswarm.js';
import { rgb } from './g.js';
import { sprite } from './planetdraw.js';

// a outline, b body, c light, d shade, e white, f black, g red, h yellow, i green, j blue, k brown, l grey, m pink, n orange, o purple
const pal = (b, c, d) => ['#14101a', b, c, d, '#f4f0e4', '#0c080c', '#d2384c', '#ffdc6e', '#7eae4c', '#62a8d8', '#7a5034', '#9a9ca0', '#f09cb0', '#e08c3c', '#8c60b0'];

// `on` (Mire only): 'water' lives in it, 'land' keeps off it, anything else goes anywhere.
export const WILD = {
  Midden: [
    { name: 'RUBBISH ROACH', move: 'swarm', speed: 0.07, px: 3, pal: pal('#8a4a2c', '#c07040', '#5c2c18'), art: [
      ['.bcb.', 'bbbbb', 'a.a.a'], ['.bcb.', 'bbbbb', '.a.a.']] },
    { name: 'BOTTLE HERMIT', move: 'wander', speed: 0.006, px: 3, pal: pal('#5a9a6a', '#a8e0b0', '#34603e'), art: [
      ['....aaaa....', '...abccba...', '..abcbbbbaa.', '..abbbbbbbha', '..adbbbbda..', 'aea.adddaaa.', 'afakkkkkkka.', '.aa.a.a.a.a.'],
      ['....aaaa....', '...abccba...', '..abcbbbbaa.', '..abbbbbbbha', '..adbbbbda..', 'aea.adddaaa.', 'afakkkkkkka.', '.a.a.a.a.a..']] },
    { name: 'TIN FOX', move: 'wander', shy: true, speed: 0.03, px: 3, pal: pal('#b8742c', '#e8ac58', '#6c4018'), art: [
      ['a.a.........', 'abba......a.', 'abfba....ab.', 'abbbbaaaacba', '.aelbbbbbba.', '..abllllba..', '..ab.ab.ab..', '..a...a..a..'],
      ['a.a.........', 'abba.....a..', 'abfba....ab.', 'abbbbaaaacba', '.aelbbbbbba.', '..abllllba..', '...abab.ab..', '...a..a..a..']] },
    { name: 'RAG KITE', move: 'fly', speed: 0.012, px: 4, pal: pal('#7a4a86', '#b884c0', '#4a2c54'), art: [
      ['a...........a', 'ab.........ba', 'abb..aaa..bba', '.abbacccabba.', '..abbfcfbba..', '....abbba....', '.....ada.....', '......d......', '.....d.......'],
      ['.............', '.............', 'aaaaaaaaaaaaa', 'abbbacccabbba', '.abbbfcfbbba.', '..a.abbba.a..', '.....ada.....', '.....d.......', '......d......']] },
    { name: 'SPRING RAT', move: 'hop', shy: true, speed: 0.034, px: 3, pal: pal('#84786c', '#b4a894', '#54483c'), art: [
      ['.m...m..', '.mbbbm..', 'bfbbbfb.', 'bbbmbbbm', '.bbbbb.m', '..lll..m', '.l......', '..lll...'],
      ['.m...m..', '.mbbbm..', 'bfbbbfb.', 'bbbmbbbm', '.bbbbb.m', '..l.l..m', '..l.l...', '........']] },
    { name: 'LAMP GNAT', move: 'fly', speed: 0.028, px: 3, pal: pal('#d8d070', '#fff8b0', '#807830'), art: [
      ['l...l', 'llall', '.bcb.', '.cec.', '..h..'], ['.....', '..a..', 'lbcbl', 'lcecl', '..h..']] },
    { name: 'OLD BOILER BADGER', move: 'wander', keen: true, speed: 0.009, px: 5, pal: pal('#8c9098', '#c8ccd0', '#585c64'), art: [
      ['....aaaaaaa....', '..aabcccccbaa..', '.abbcbbbbbbbba.', 'abbbbgbbbbbbbba', 'aeffebbbbbbbbba', 'aeffeddddddddda', '.aaaaaaaaaaaaa.', '..kk...kk..kk..'],
      ['....aaaaaaa....', '..aabcccccbaa..', '.abbcbbbbbbbba.', 'abbbbgbbbbbbbba', 'aeffebbbbbbbbba', 'aeffeddddddddda', '.aaaaaaaaaaaaa.', '...kk.kk...kk..']] },
    { name: 'PEEPING CAN', move: 'duck', px: 4, pal: pal('#a04c40', '#d88070', '#602820'), art: [
      ['.aaaaaaa.', 'aeffaffea', 'aeefaeefa', '.aaaaaaa.', '.abcbbba.', '.abccbba.', '.abcbbba.', '.aaaaaaa.'],
      ['.........', '.aaaaaaa.', 'aeefaeefa', '.aaaaaaa.', '.abcbbba.', '.abccbba.', '.abcbbba.', '.aaaaaaa.']] },
  ],
  Mire: [
    { name: 'BOG HOPPER', move: 'hop', shy: true, speed: 0.026, px: 3, pal: pal('#5c8c3c', '#a0cc60', '#365a22'), art: [
      ['.ee..ee.', 'aefaaefa', 'abbbbbba', 'abccccba', 'bbbbbbbb', 'b.a..a.b'], ['.ee..ee.', 'aefaaefa', 'abbbbbba', 'abccccba', 'abbbbbba', '.bb..bb.']] },
    { name: 'WILL MOTH', move: 'fly', speed: 0.014, px: 3, glow: [190, 255, 150], pal: pal('#a8e888', '#e8ffd0', '#6ca858'), art: [
      ['bb.....bb', 'bcb.a.bcb', '.bcbebcb.', '..bbebb..', '....a....'], ['.........', '..b.a.b..', 'bbcbebcbb', '.bbbebbb.', '....a....']] },
    { name: 'REED HERON', move: 'watch', on: 'land', px: 4, pal: pal('#8c98a4', '#c8d4dc', '#58646c'), art: [
      ['..aaa....', '.abfbnnn.', '..aba....', '..ab.....', '..aba....', '.abccbaa.', 'abccbbbda', '.abbbdda.', '...n.n...', '...n.n...', '..nn.nn..'],
      ['.........', '..aaa....', '.abebnnn.', '..aba....', '..aba....', '.abccbaa.', 'abccbbbda', '.abbbdda.', '...n.n...', '...n.n...', '..nn.nn..']] },
    { name: 'MUD EEL', move: 'creep', speed: 0.03, px: 4, on: 'water', pal: pal('#34403a', '#6c8470', '#1c241e'), art: [
      ['..........aaa.', '.aaa.....abhba', 'abbba...abbbba', 'a..abbbbba....', '....aaaaa.....'],
      ['..........aaa.', '.......aaabhba', '..aaa..abbbbba', '.abbbbbbba....', 'aba.aaaaa.....']] },
    { name: 'LEECH KNOT', move: 'swarm', speed: 0.05, px: 3, pal: pal('#5a2434', '#94485c', '#34101c'), art: [
      ['bb..', '.cbb', '...b'], ['.bb.', 'bc.b', 'b...']] },
    { name: 'PAD TURTLE', move: 'wander', speed: 0.005, px: 4, on: 'water', pal: pal('#4c7048', '#84ac70', '#2c4430'), art: [
      ['...mm.......', '...mhm......', '..aaaaaa....', '.abcicbba.aa', 'abicbicbbabf', 'adddddddddbb', '.jjjjjjjjjj.'],
      ['...mm.......', '..mhm.......', '..aaaaaa....', '.abcicbba...', 'abicbicbbaaa', 'addddddddabf', '.jjjjjjjjjj.']] },
    { name: 'NEEDLEWING', move: 'fly', speed: 0.045, px: 3, pal: pal('#3c9cc4', '#90e0f0', '#246080'), art: [
      ['ee....ee.', '.eee.eee.', 'bbbbbbbcf', '.........'], ['.........', '..e..e...', 'bbbbbbbcf', '.eee.eee.']] },
    { name: 'MOSS BOAR', move: 'wander', keen: true, speed: 0.01, px: 4, on: 'land', pal: pal('#6a5838', '#8cac4c', '#3c3020'), art: [
      ['...c.c.c.c...', '..cccccccccc.', 'a.abbbbbbbbba', 'abbbbbbbbbbbd', 'afbbbbbbbbbbd', 'mmbebbbbbbbd.', 'mm.ad...ad.ad', '...a.....a..a'],
      ['...c.c.c.c...', '..cccccccccc.', 'a.abbbbbbbbba', 'abbbbbbbbbbbd', 'afbbbbbbbbbbd', 'mmbebbbbbbbd.', 'mm..ad.ad..ad', '....a..a....a']] },
    { name: 'DEEP EYES', move: 'duck', px: 4, on: 'water', pal: pal('#2c3c30', '#4c6450', '#182018'), art: [
      ['..aa...aa..', '.ahfa.ahfa.', '.ahfa.ahfa.', 'abbbbabbbba', 'jjjjjjjjjjj'], ['...........', '..aa...aa..', '.aaaa.aaaa.', 'abbbbabbbba', 'jjjjjjjjjjj']] },
  ],
  Lethe: [
    { name: 'GRINNER', move: 'hop', shy: true, speed: 0.03, px: 6, pal: pal('#c86878', '#f09cac', '#7c2c40'), art: [ // a set of teeth, on its own
      ['.bbbbbbbbb.', 'bcbbbbbbbbb', 'beaeaeaeaeb', 'beaeaeaeaeb', '.fffffffff.', 'beaeaeaeaeb', 'bdddddddddb', '.d.......d.'],
      ['.bbbbbbbbb.', 'bcbbbbbbbbb', 'beaeaeaeaeb', 'bdddddddddb', 'beaeaeaeaeb', '.ddddddddd.', '..d.....d..', '...........']] },
    { name: 'FIVE LEGS', move: 'wander', shy: true, speed: 0.026, px: 6, pal: pal('#d8ccc8', '#f4ece8', '#9c8c90'), art: [ // a hand, walking
      ['....aaaaaa....', '..aabcccccbaa.', 'aabbbbbbbbbbbb', 'a.abbbbbbbbddd', 'b.a.b..b..b...', 'b.a.b..b..b...', 'e.e.e..e..e...'],
      ['....aaaaaa....', '..aabcccccbaa.', 'aabbbbbbbbbbbb', 'a.abbbbbbbbddd', '.b.a..bb...b..', '.b.a.b..b...b.', '.e.e.e..e...e.']] },
    { name: 'LONG NECK', move: 'watch', px: 6, pal: pal('#cfc4be', '#efe6e0', '#8a7c80'), art: [ // it only watches
      ['.aaaaa.', 'accccca', 'afcccfa', 'afcccfa', 'acccgca', '.abbba.', '..aba..', '..aba..', '..aba..', '..aba..', '..aba..', '..aba..', '..aba..', '..aba..', '..aba..', '.abbba.', 'abbbbba', 'a.a.a.a', 'a.a.a.a'],
      ['.......', '.aaaaa.', 'accccca', 'aeeceea', 'aefcefa', 'aggggga', '.agfga.', '..aba..', '..aba..', '..aba..', '..aba..', '..aba..', '..aba..', '..aba..', '..aba..', '.abbba.', 'abbbbba', 'a.a.a.a', 'a.a.a.a']] },
    { name: 'EAR MOTH', move: 'fly', speed: 0.016, px: 5, pal: pal('#e0a890', '#f8d0bc', '#9c6050'), art: [
      ['.aaa.....aaa.', 'abbba...abbba', 'abdcba.abcdba', 'abdacbfbcadba', 'abddbafabddba', '.abbbafabbba.', '..aaa.f.aaa..', '......g......'],
      ['.............', '..aa.....aa..', '.abba...abba.', '.abdba.abdba.', '.abdabfbadba.', '.abdbafabdba.', '..abbafabba..', '...aa.g.aa...']] },
    { name: 'THE LOOKERS', move: 'duck', px: 5, pal: pal('#8c2438', '#c05468', '#4c0c1c'), art: [ // eyes on stalks, up out of the velvet
      ['.aaa.......aaa.', 'aeefa.aaa.aeeea', 'aeeea.aeefaaefa', '.aba..aeeea.aaa', '.ab...aaaa...ba', '..ab...ab...ba.', '..ab...ab..ab..', 'aabbaaabbaaabba'],
      ['...............', '.aaa..aaa..aaa.', 'afeea.aeeeaaeea', 'aeeea.afeeaaefa', '.aaa..aaaa..aaa', '..ab...ab...ba.', '..ab...ab..ab..', 'aabbaaabbaaabba']] },
    { name: 'BACKWARDS ONE', move: 'creep', keen: true, speed: 0.02, px: 6, pal: pal('#b8a4a8', '#e0d0d0', '#706068'), art: [ // on all fours, its face the wrong way up
      ['...aaaaaaaa.....', '..abccccccba....', '.abbbbbbbbbbaaaa', '.ab.abbbbba.abgb', 'ab...a...a..befe', 'ab...ab..ab.bbbb', 'a.....a...a.....', 'aa....aa..aa....'],
      ['................', '...aaaaaaaa.....', '..abccccccbaaaaa', '.abbbbbbbbbbabgb', '.ab.abbbbba.befe', '..ab.ab..ab.bbbb', '..a...a...a.....', '..aa..aa..aa....']] },
    { name: 'PALE FEEDERS', move: 'swarm', speed: 0.05, px: 4, pal: pal('#e8e0d0', '#fffaf0', '#a89c88'), art: [ // grubs with one eye each
      ['.bb..', 'bfcbb', '.bbbd'], ['..bb.', '.bfcb', 'bbbd.']] },
    { name: 'WRONG STAG', move: 'wander', speed: 0.007, px: 7, pal: pal('#5c1828', '#8c3044', '#34081a'), art: [ // too many legs, and a face
      ['e.e..e.........', '.ee.ee.........', '..eee..........', '.aeeea.........', '.efefe.........', '.eeaee.........', '..aaabaaaaaaa..', '...abcccbbbbba.', '....abbbbbbbda.', '....a.a.a.a.aa.', '....a.a.a.a.a.a', '....a.a.a.a.a.a'],
      ['e.e..e.........', '.ee.ee.........', '..eee..........', '.aeeea.........', '.efefe.........', '.eaaae.........', '..aaabaaaaaaa..', '...abcccbbbbba.', '....abbbbbbbda.', '.....aa.aa.aaa.', '....a.a.a.a.a.a', '...a..a..aa.a..']] },
  ],
};
const SIZE = { Midden: [24000, 18000], Mire: [M.MW, M.MH], Lethe: [24000, 18000] };
const SEED = { Midden: 6210, Mire: 6320, Lethe: 6430 };
const CELL = 300, CHANCE = 0.62, NOBODY = { x: -9999, y: -9999 };

/** May something live here? */
function fits(name, ws, kind, x, y) {
  const [mw, mh] = SIZE[name];
  if (x < 80 || y < 80 || x > mw - 80 || y > mh - 80) return false;
  if (name === 'Mire') return kind.on === 'water' ? M.ground(x, y) === 2 : kind.on === 'land' ? M.ground(x, y) !== 2 : true;
  return !PLACES[name].villages.some(v => Math.hypot(x - v.x, y - v.y) < 360) && !WORLDS[name].solid(ws, x, y, NOBODY);
}

/** Everything wild near the view, to be drawn in turn with whoever stands about. */
export function standingWild(name, g, ws, cx, cy, clock, viewer, keep) {
  const kinds = WILD[name], seed = SEED[name], out = [];
  for (let j = Math.floor((cy - 220) / CELL); j <= Math.floor((cy + H + 240) / CELL); j++) {
    for (let i = Math.floor((cx - 220) / CELL); i <= Math.floor((cx + W + 220) / CELL); i++) {
      const home = spot(CELL, seed, CHANCE, i, j);
      if (!home) continue;
      const h = home[2];
      let kind = kinds[Math.floor(hash(i, j, seed + 1) * kinds.length)];
      if (name === 'Mire' && !fits(name, ws, kind, home[0], home[1])) { // somebody who does live in this sort of place
        const able = kinds.filter(k => fits(name, ws, k, home[0], home[1]));
        if (!able.length) continue;
        kind = able[Math.floor(hash(i, j, seed + 3) * able.length)];
      }
      if (!fits(name, ws, kind, home[0], home[1]) || keep?.touches(home[0], home[1], 100, 60)) continue;
      const big = kind.px >= 5 || kind.move === 'watch' || kind.move === 'duck';
      const herd = kind.move === 'swarm' ? 7 + Math.floor(hash(i, j, seed + 2) * 5) : big ? 1 : 1 + Math.floor(hash(i, j, seed + 2) * 3);
      for (let n = 0; n < herd; n++) {
        const c = place(kind, home, n, h, clock, viewer), rows = c.hidden ? null : kind.art[c.frame];
        if (!rows) continue; // gone into its hole, or under
        let { x: wx, y: wy } = c;
        if (name === 'Mire' && kind.on && !fits(name, ws, kind, wx, wy)) [wx, wy] = home;
        const px = kind.px, wide = rows[0].length * px, tall = rows.length * px;
        const at = keep ? keep.out(wx, wy, wide / 2, tall + c.up) : { x: wx, y: wy };
        if (!at) continue;
        const x = Math.round((at.x - cx) / px) * px, y = Math.round((at.y - cy) / px) * px;
        if (x < -80 || y < -20 || x > W + 80 || y > H + 130) continue;
        out.push({
          y: at.y,
          id: `w${i},${j},${n}`, // (so a moved one stays moved as it wanders)
          draw: () => {
            if (kind.move !== 'swarm' && kind.on !== 'water') { g.color(0, 0, 0, 60); g.fill(x - wide / 2 + px, y - px, wide - px * 2, px * 2); }
            const up = Math.round(c.up / px) * px;
            if (kind.glow) { g.color(...kind.glow, 36); g.fill(x - wide, y - up - tall - px * 3, wide * 2, tall + px * 6); }
            sprite(g, rows, kind.pal, x, y - up, px, c.face < 0);
            if (kind.on === 'water') { g.color(110, 130, 90, 150); g.fill(x - wide / 2 - px * 2, y - px, wide + px * 4, px); }
          },
        });
      }
    }
  }
  return out;
}