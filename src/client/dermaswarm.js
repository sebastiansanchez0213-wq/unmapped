// The small life of Derma, everywhere: hands that walk, ears, fingers, mouths, eyes in lumps, nail beetles, clouds of
// mites. None of it bites. Where each one is follows from the clock and fixed numbers, so nothing is saved; how they
// react to you (hide, watch, run, come to look) is drawn for the one looking.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { PAD, MW, MH } from '../sim/derma.js';
import { PLACES } from '../sim/villages.js';
import { spot, hash } from '../sim/smallplanet.js';
import { rgb } from './g.js';
import { standingLife } from './dermalife.js';

// a dark, b skin, c pale, d fold, e white, f black, g red, h hair, i nail
export const PAL = [rgb(66, 22, 34), rgb(204, 114, 108), rgb(240, 172, 158), rgb(158, 70, 82), rgb(248, 240, 220), rgb(16, 4, 10),
  rgb(200, 40, 58), rgb(92, 56, 40), rgb(250, 212, 208)];

// Two pictures each. `move`: wander, hop, creep (inches along), watch (stays put), duck (a hole it hides in),
// fly, swarm. `shy`: runs from you; `keen`: comes to look; `still`: freezes while you are near.
export const KINDS = [
  { name: 'HAND SPIDER', move: 'wander', still: true, speed: 0.022, art: [
    ['...aaaaa....', '..abccbbaa..', '.abcccbbbba.', '.abbbbbbbbba', 'abdabdabdaba', 'ab.ab..ab.ab', 'ai.ai..ai.ai'],
    ['...aaaaa....', '..abccbbaa..', '.abcccbbbba.', 'abbbbbbbbbba', 'ab.abdabd.ab', 'ai.ab..ab.ai', '...ai..ai...']] },
  { name: 'EAR CRAWLER', move: 'wander', shy: true, speed: 0.016, art: [
    ['..aaaa..', '.abccba.', 'abcddbba', 'abdbbdba', 'abbddbba', '.abbbba.', '..aaaa..', '.a.a.a.a'],
    ['..aaaa..', '.abccba.', 'abcddbba', 'abdbbdba', 'abbddbba', '.abbbba.', '..aaaa..', 'a.a.a.a.']] },
  { name: 'FINGERLING', move: 'creep', speed: 0.05, art: [
    ['.........aaa', '.aaaaaaaaiia', 'abbcccbbbiia', 'abdbbdbbdbba', '.aaaaaaaaaa.'],
    ['...aaaa.....', '..abccba.aaa', '.abdbbdbaiia', 'abbaaabbbiia', 'aba...abbbba', '.a.....aaaa.']] },
  { name: 'BLINKER', move: 'watch', art: [
    ['....aaaa....', '..aabccbaa..', '.abccbbbbba.', '.abdddddbba.', 'abbbbbbbbbba', 'abdbbbbbbdba', '.aaaaaaaaaa.'],
    ['....aaaa....', '..aaeeeeaa..', '.aeeeffeeea.', '.abeeffeeba.', 'abbbeeeebbba', 'abdbbbbbbdba', '.aaaaaaaaaa.']] },
  { name: 'MOUTHLET', move: 'hop', keen: true, speed: 0.03, art: [
    ['..aaaaaa..', '.acccccca.', 'abbbbbbbba', 'agggggggga', 'abbbbbbbba', '.abbbbbba.', '..a....a..'],
    ['..aaaaaa..', '.acccccca.', 'aeaeaeaeaa', 'affggggffa', 'aaeaeaeaea', '.abbbbbba.', '..a....a..']] },
  { name: 'TONGUE SLUG', move: 'wander', speed: 0.006, art: [
    ['.......a.a..', '......aeaea.', '......afafa.', '..aaaacccca.', '.acccgcccca.', 'accccgcccaa.', '.aaaaaaaaa..'],
    ['......a...a.', '......ea..ea', '......afa.fa', '..aaaacccca.', '.acccgcccca.', 'accccgcccaa.', '.aaaaaaaaa..']] },
  { name: 'NAIL BEETLE', move: 'wander', shy: true, speed: 0.027, art: [
    ['...aaaa...', '..aiieia..', '.aiieiiia.', '.aiiiiiia.', 'daccccccad', '.a.a..a.a.'],
    ['...aaaa...', '..aiieia..', '.aiieiiia.', '.aiiiiiia.', '.acccccca.', 'a.a....a.a']] },
  { name: 'NOSE SNUFFLER', move: 'wander', keen: true, speed: 0.012, art: [
    ['....aaa...', '...abcba..', '...abcba..', '..abbcbba.', '.abbccbbba', '.abfabafba', '..aaaaaaa.', '..a.....a.'],
    ['....aaa...', '...abcba..', '...abcba..', '..abbcbba.', '.abbccbbba', '.abffbffba', '..aaaaaaa.', '...a...a..']] },
  { name: 'TOOTH TICK', move: 'hop', shy: true, speed: 0.038, art: [
    ['.aaaaaa.', 'aeeeeeea', 'aefeefea', 'aeeeeeea', 'aeeaaeea', '.aa..aa.', 'a......a'],
    ['.aaaaaa.', 'aeeeeeea', 'aefeefea', 'aeeeeeea', 'aeeaaeea', '.aa..aa.', '.a....a.']] },
  { name: 'PORE WORM', move: 'duck', art: [
    ['...aaa...', '..aecea..', '..afcfa..', '...aca...', '...adca..', '..aacaa..', '.addaddaa', 'adffffffd', '.aaaaaaa.'],
    ['..aaa....', '.aecea...', '.afcfa...', '..aca....', '...adca..', '..aacaa..', '.addaddaa', 'adffffffd', '.aaaaaaa.']] },
  { name: 'EYELID MOTH', move: 'fly', speed: 0.02, art: [
    ['ab......ba', 'abb....bba', 'abcbaabcba', '.abbeebba.', '..aafeaa..', '....aa....', '...h..h...'],
    ['..........', '..........', 'aaaaeeaaaa', 'abcbfebcba', 'abb.aa.bba', 'a...aa...a', '...h..h...']] },
  { name: 'SKIN MITE', move: 'swarm', speed: 0.06, art: [
    ['.aa.', 'acba', 'a..a'],
    ['.aa.', 'acba', '.aa.']] },
];
const HOLE = ['.aaaaaaa.', 'adffffffd', '.aaaaaaa.'];
export const NAMES = KINDS.map(k => k.name);

const CELL = 205, SEED = 6100;

const keptOff = (x, y) => x < 60 || y < 60 || x > MW - 60 || y > MH - 60
  || Math.hypot(x - PAD.x, y - PAD.y) < 380 || Math.hypot(x - PAD.x, y - PAD.down) < 380
  || PLACES.Derma.villages.some(v => Math.hypot(x - v.x, y - v.y) < 360);

/** Where one of them is at `clock`, and what it is doing. */
export function place(kind, home, n, h, clock, viewer) {
  const t = clock * (kind.speed ?? 0) + n * 2.3 + h * 40;
  const spread = kind.move === 'swarm' ? 46 : 62;
  let x = home[0] + (n % 3 - 1) * spread + (hash(n, 3, SEED) - 0.5) * 50, y = home[1] + (Math.floor(n / 3) % 3 - 1) * spread * 0.6;
  let up = 0, face = 1, frame = Math.floor(clock / 8 + n) % 2, hidden = false;
  const d = viewer ? Math.hypot(x - viewer.x, y - viewer.y) : 9999;
  if (kind.move === 'watch') {
    frame = d < 220 && Math.floor(clock / 6 + h * 100 + n * 13) % 29 ? 1 : 0; // it opens when you are near, and blinks
    face = viewer && viewer.x < x ? -1 : 1;
  } else if (kind.move === 'duck') {
    hidden = d < 130;
    frame = Math.floor(clock / 22 + n + h * 9) % 2;
  } else {
    const going = !(kind.still && d < 160);
    const at = going ? t : n * 2.3 + h * 40;
    const wide = kind.move === 'fly' ? 120 : kind.move === 'swarm' ? 22 : 56;
    x += Math.sin(at) * wide;
    y += Math.sin(at * 0.73 + n) * wide * 0.5;
    face = Math.cos(at) >= 0 ? 1 : -1;
    if (!going) frame = 0;
    if (kind.move === 'hop') up = Math.abs(Math.sin(t * 3)) * 16;
    if (kind.move === 'creep') frame = Math.floor(t * 3) % 2 ? 1 : 0;
    if (kind.move === 'fly') { up = 44 + Math.sin(t * 2.7) * 10; frame = Math.floor(clock / 6 + n) % 2; }
    if (kind.move === 'swarm') { x += Math.sin(clock * 0.2 + n * 5) * 7; y += Math.cos(clock * 0.17 + n * 3) * 5; frame = Math.floor(clock / 3 + n) % 2; }
    if (viewer && d > 1) {
      const dx = (x - viewer.x) / d, dy = (y - viewer.y) / d;
      if ((kind.shy || kind.move === 'swarm') && d < 170) { // away from your boots
        const push = (170 - d) * 0.85;
        x += dx * push; y += dy * push; face = dx >= 0 ? 1 : -1;
      } else if (kind.keen && d < 280 && d > 64) { // over to look
        const pull = Math.min(d - 64, (280 - d) * 0.5);
        x -= dx * pull; y -= dy * pull; face = dx >= 0 ? -1 : 1;
      }
    }
  }
  return { x, y, up, face, frame, hidden };
}

/** Everything small and alive near the view: Derma's own herds are in dermalife.js. (KINDS, PAL and place are for other planets.) */
export const standingSwarm = (g, cx, cy, clock, viewer, keep) => standingLife(g.ctx, cx, cy, clock, viewer, keep);
