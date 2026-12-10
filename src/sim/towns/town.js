// Things to do in town: the long-grass parks, the duelists who wait in them, the lost bell chimes, and the errands.

import { SQUARE, ACROSS, DOWN, PARKS } from './gloamhold.js';
import { CITIES } from './data.js';
import * as SALT from './saltmere.js';

/** The four you may choose your first friend from, one of each type. */
export const STARTERS = ['knuckleworm', 'peglet', 'shellbit', 'scree'];

const across = (c, i) => Math.round(c.x - ACROSS * SQUARE / 2 + i * SQUARE), down = (c, j) => Math.round(c.y - DOWN * SQUARE / 2 + j * SQUARE);
const c = CITIES[0];
const px = i => across(c, i), py = j => down(c, j);

/** The parks, in paces. */
export const GREENS = [PARKS, SALT.PARKS].flatMap((list, city) => list.map(([name, l, t, r, b, wild]) => ({ city, name, x0: across(CITIES[city], l), y0: down(CITIES[city], t), x1: across(CITIES[city], r), y1: down(CITIES[city], b), wild })))
  .map((g, n) => ({ ...g, n }));
// the newcomers, and which parks they moved into
for (const [n, sp, lvl] of [[0, 'soulmite', 3], [1, 'fumaro', 4], [3, 'hollowex', 4], [4, 'tindrin', 4], [6, 'scapula', 4], [7, 'craggler', 6], [8, 'leechee', 7], [9, 'leechee', 8], [10, 'soulmite', 8], [11, 'craggler', 8]]) GREENS[n].wild = [...GREENS[n].wild, [sp, lvl]];
export const parkAt = (x, y) => GREENS.find(g => x > g.x0 && x < g.x1 && y > g.y0 && y < g.y1) ?? null;

const DUELS = [
  ['GRASS SITTER MOLL', [['drift', 3]], 'Shh. You will scare them. Or I will.'],
  ['PETAL KEEPER AMM', [['parasol', 3]], 'Nobody walks on my beds without a bout.'],
  ['BELL BOY TIK', [['wick', 4]], 'I ring, you fight.'],
  ['OLD NETTER SABE', [['drift', 4], ['wick', 3]], 'Sixty years in this grass. Show me one thing new.'],
  ['LAMPLIGHTER ORRIN', [['wick', 5]], 'Mine burns hotter.'],
  ['SWEEPER JUNE', [['wispbone', 4]], 'You are standing where I sweep.'],
  ['THE TWICE LOST', [['parasol', 5], ['drift', 5]], 'Have you seen the way out? No? Then fight.'],
  ['HEDGE DUKE VARR', [['duskhorn', 6]], 'This park is mine. The paper says so. I wrote the paper.'],
  ['REED CUTTER PASH', [['shellbit', 8]], '(Whispering) Fight me quietly.'],
  ['EEL CHILD NUB', [['wispbone', 8], ['drift', 8]], 'The eels said you would come. They said you would lose.'],
  ['KELP FARMER UNA', [['parasol', 9]], 'You are standing on supper.'],
  ['MARSH PILOT GORO', [['scree', 9], ['shellbit', 9]], 'I know every sandbar. You know none.'],
];
export const DUELISTS = GREENS.map((g, n) => ({ id: `park${n}`, x: g.x1 - 110, y: Math.round((g.y0 + g.y1) / 2) + 40, name: DUELS[n][0], team: DUELS[n][1], line: DUELS[n][2] }));

// one chime hidden in each park, and the rest at the far ends of streets and lanes
export const CHIMES = [
  ...GREENS.filter(g => !g.city).map(g => [g.x0 + 90, g.y0 + 80]),
  ...[[3, 3.6], [31, 3.8], [3.4, 23], [31, 22.6], [11.4, 23.8], [22.6, 24], [1.4, 13], [32.6, 12.8], [17, 1.8], [17, 25.4], [6, 5], [28, 20]].map(([i, j]) => [px(i), py(j)]),
].map(([x, y], id) => ({ id, x, y }));

const count = o => Object.keys(o ?? {}).length;
/** The errands: what to do, how far you are, and what it pays (glint, jelly orbs). */
export const errands = o => [
  ['chimes', 'FIND THE LOST BELL CHIMES', count(o.chimes), CHIMES.length, 150, 5],
  ['duels', 'BEAT THE PARK DUELISTS', DUELISTS.slice(0, PARKS.length).filter(d => o.beaten[d.id]).length, PARKS.length, 120, 4],
  ['parks', 'WIN A WILD FIGHT IN EVERY PARK', Object.keys(o.parks ?? {}).filter(n => n < PARKS.length).length, PARKS.length, 100, 4],
  ['visit', 'STEP INTO EVERY KIND OF PUBLIC BUILDING', count(o.visited), 9, 60, 3],
  ['kinds', 'BEFRIEND FIVE KINDS OF ALIEN', Math.min(5, count(o.kinds)), 5, 100, 5],
];
