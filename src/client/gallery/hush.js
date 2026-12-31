// Every piece of Hush, for the Test world's hall (kit.js says how such a list is written).

import * as M from '../../sim/hushmap.js';
import { CHIME_AT } from '../../sim/hush.js';
import { UP_AT } from '../../sim/hushquietsim.js';
import { stateOf } from '../../sim/testworld.js';
import * as B from '../hushbeasts.js';
import * as A from '../hushfoes.js';
import * as P from '../hushplants.js';
import * as Mo from '../hushmother.js';
import { quiet } from '../hushquiet.js';
import { artHush } from '../hushart.js';
import { thread, stakesIn } from '../hushshow.js';
import { stamp } from '../dots.js';
import { record } from '../apart.js';
import { paint, many } from './kit.js';

// ---- animals: [name, pictures by number, options]
const step = (f, ...l) => l[f % l.length];
const beast = (name, how, o = {}) => [name, how, { d: 3, low: 2, ...o }], big = (name, how, o = {}) => beast(name, how, { d: 4, ...o });
const foe = beast, boss = big;

// ---- pictures the art file keeps to itself: draw the planet with a made-up state and pick them out by their size
const nobody = { id: 'nobody', x: -1e6, y: -1e6, area: 'planet', keys: {}, tools: [] }, quietShip = { touches: () => false, out: (x, y) => ({ x, y }) };
function grab(x, y, w, h, change, ground = false) {
  return () => {
    const c = Object.assign(document.createElement('canvas'), { width: 960, height: 640 }), ctx = c.getContext('2d'), ws = { ...stateOf('Hush'), ...change }, cx = x - 480, cy = y - 320; let found = null;
    const look = draw => { found ??= record(ctx, draw, true, [1, 0, 0, 1, 0, 0], 0, 0).ops.find(o => o.name === 'drawImage' && o.args[0].width === w && o.args[0].height === h)?.args[0] ?? null; };
    if (ground) look(() => artHush.paint({ ctx }, ws, cx, cy, 900, null));
    else for (const o of artHush.standing({ ctx }, ws, cx, cy, 900, nobody, quietShip, { players: {}, worlds: { Hush: ws }, tick: 900 })) { look(o.draw); if (found) break; }
    return found;
  };
}
const chime = i => [`CHIME ${i + 1}`, grab(CHIME_AT[i][0] + 14, CHIME_AT[i][1], 30, 36, { chimes: [], beat: 900 }), { d: 4, low: 2 }];
const probe = () => grab(9100, 2716, 40, 40, { walls: [0, 0, 0], step: 0, beat: 900 });
const loose = () => grab(M.MOM.x, M.MOM.y, 18, 44, { snap: { b: 890, k: 1, y: M.MOM.y }, beat: 900 });
const bird = f => grab(M.MOM.x, M.MOM.y, 17, 13, { won: false, wake: { t: UP_AT + 100, lift: 0, fx: 0, fy: 0, face: 1 }, beat: f * 4 })();
const crack = () => grab((M.WALLS[0].x0 + M.WALLS[0].x1) / 2, (M.WALLS[0].y0 + M.WALLS[0].y1) / 2, 34, 20, { walls: [1, 1, 1], beat: 900 }, true);

// ---- the gold string between two of its stakes
const string = paint((g, x, y) => {
  const ws = { ...stateOf('Hush'), won: false, goal: null, beat: 900 }, found = [];
  stakesIn(2650 - 480, 7420 - 320, (pic, sx, sy) => found.push([sx, sy]), ws); if (found.length < 2) return;
  const [p, q] = found, cx = Math.round((p[0] + q[0]) / 2) - x, cy = Math.max(p[1], q[1]) - y;
  g.ctx.save(); g.ctx.beginPath(); g.ctx.rect(x - 130, y - 210, 260, 240); g.ctx.clip();
  thread(g.ctx, ws, cx, cy, null); stakesIn(cx, cy, (pic, sx, sy, down) => stamp(g.ctx, pic, sx, sy + down, cx, cy, 4), ws); g.ctx.restore();
});

// ---- the mother: far bigger than the screen, so she is painted a screen at a time and put together
const made = new Map();
function huge(key, draw) {
  return () => {
    if (made.has(key)) return made.get(key);
    const W = 4800, H = 3200, whole = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = whole.getContext('2d', { willReadFrequently: true });
    for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const t = Object.assign(document.createElement('canvas'), { width: 960, height: 640 }), k = t.getContext('2d'); draw(k, M.MOM.x - 2400 + i * 960, M.MOM.y - 2100 + j * 640); x.drawImage(t, i * 960, j * 640); }
    const u = new Uint32Array(x.getImageData(0, 0, W, H).data.buffer); let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let v = 0, n = 0; v < H; v++) for (let w = 0; w < W; w++, n++) if (u[n] >>> 24 > 24) { if (w < x0) x0 = w; if (w > x1) x1 = w; if (v < y0) y0 = v; y1 = v; }
    if (x1 < 0) return null;
    const c = Object.assign(document.createElement('canvas'), { width: x1 - x0 + 1, height: y1 - y0 + 1 }); c.getContext('2d').drawImage(whole, -x0, -y0); c.fx = c.width >> 1; c.fy = c.height; made.set(key, c); return c;
  };
}
const lies = huge('lies', (ctx, cx, cy) => { Mo.asleep(ctx, cx, cy, 0, { mood: 'sleep', beat: 0 }); for (const p of M.ON_MOM) stamp(ctx, P.plant(p.k, p.v, p.c), M.MOM.x + p.x, M.MOM.y + p.y + P.FOOT_AT, cx, cy); for (const [pic, x, y] of Mo.crown(0)) stamp(ctx, pic, x, y, cx, cy); });
const stands = huge('stands', (ctx, cx, cy) => Mo.drawTall(ctx, { x: M.MOM.x, y: M.MOM.y, lift: 520, step: 0, face: -1, down: 0, mood: 'open', toward: 0, beat: 0, mist: 0 }, cx, cy, false));
const head = (name, mood) => [name, () => Mo.sheet()[{ sleep: 0, open: 1, roar: 2 }[mood]][1], { d: 4 }];

// ---- plants and rocks, each in the colours of the country it grows in
const NAMES = { fan: 'FAN TREE', stack: 'TIER TREE', hook: 'LAMP STALK', coil: 'COIL STALK', cup: 'RAIN CUP', veil: 'VEIL TREE', knuckle: 'KNUCKLE ROCK', comb: 'COMB COLUMN', rock: 'ROCK PILE', thorn: 'THORNS', spade: 'SPADE PLANT', twig: 'TWIG BUSH', blade: 'BLADE GRASS', tongue: 'TONGUE LEAF', fold: 'HAND FERN', cap: 'FLAT HATS', reeds: 'REEDS', plum: 'PLUM TOWER', drape: 'CURTAIN TREE', knot: 'ROOT KNOT', fern: 'DARK FERN', glass: 'GLASS STRAWS', shard: 'FALLEN PANE', glim: 'GLASS SPROUTS', bole: 'FELT CAP', shelf: 'SHELF STUMP', puff: 'PUFF BALLS', thread: 'THREAD TUFT' };
const count = {};
/** `list` is [kind, look, look, ...] for each kind; the colours are those of `country`. Numbered in the order they come. */
const grow = (country, ...list) => list.flatMap(([k, ...looks]) => looks.map(v => { const n = (count[k] = (count[k] ?? 0) + 1); return [`${NAMES[k]} ${n}`, () => P.plant(k, v, country), { d: 4, low: 3 }]; }));

// calm pieces of each country: no water, paths or cliffs in them
const MEADOW = [3040, 8320], WOODS = [2320, 1480], SHORE = [4720, 1120], MARSH = [1360, 10960], HIGH = [14560, 4000], HOLLOW = [14680, 9400], VALLEY = [10480, 9040], VIOLET = [17920, 8680], GLASS = [20440, 1360], FLAT = [19000, 4960];
export default [
  ['SMALL ANIMALS', MEADOW, [
    ...[0, 1, 2, 3].map(k => beast(`TUFTLING ${k + 1}`, f => B.tuftling(k, step(f, 'graze', 'graze', 'up', 'a', 'b', 'a', 'b', 'graze')), { n: 8, every: 9 })),
    beast('HOPPER', f => B.hopper(step(f, 0, 0, 0, 1)), { n: 4, every: 7 }), beast('PLATE ARCH', f => B.beetle(f & 1, 1, 0), { n: 2, every: 6 }), beast('PLATE ARCH, CURLED UP', () => B.beetle(0, 0, 1)),
    beast('LAMP STACK', () => B.snail(0)), beast('LAMP STACK, GONE IN', () => B.snail(1)),
    beast('LISTENER 1', f => B.listener(step(f, 'up', 'up', 'up', 'half', 'gone', 'half'), 0), { n: 6, every: 20 }), beast('LISTENER 2', () => B.listener('up', 1)), beast('LISTENER 3', () => B.listener('half', 2)),
    beast('COBBLE, AS A ROCK', () => B.cobble('sit')), beast('COBBLE', f => B.cobble(step(f, 'a', 'b')), { n: 2, every: 8 }),
    beast('STILT, AS A REED', () => B.stilt(0)), beast('STILT', () => B.stilt(1)), beast('WHIRL', f => B.moth(f & 1), { n: 2, every: 6, air: 40 }),
    big('SKY DRUM', f => B.ray(f & 1), { n: 2, every: 16, air: 120 }), beast('LEAPING HOOP', f => B.fish(f & 1), { n: 2, every: 14, air: 20 }),
  ]],
  ['THE CUB', MEADOW, [
    beast('CUB', f => B.cub(step(f, 'a', 'p', 'b', 'q'), 'up'), { n: 4, every: 6 }), beast('CUB, STANDING', f => B.cub('stand', step(f, 'up', 'west', 'split', 'east')), { n: 4, every: 30 }),
    beast('CUB, SITTING', () => B.cub('sit', 'split')), beast('CUB, LYING FLAT', () => B.cub('flat', 'down')), beast('CUB, SWIMMING', () => B.cub('swim', 'up')), beast('CUB, BITING', () => B.cub('stand', 'up', 'bite')),
    beast('EARS OVER THE LEAVES', f => B.peek(f & 1), { n: 2, every: 20 }), beast('HATCHLING', f => B.hatchling(f & 1), { n: 2, every: 8 }),
    beast('SNATCHER', f => B.snatcher(f & 1, 0), { n: 2, every: 6, air: 90 }), beast('SNATCHER WITH FRUIT', f => B.snatcher(f & 1, 1), { n: 2, every: 6, air: 90 }),
    ['DARK FLYER', bird, { d: 3, n: 2, every: 6, air: 100 }],
  ]],
  ['THE BIG ANIMALS', WOODS, [
    ...[0, 1, 2, 3].map(k => big(`LONGNECK ${k + 1}`, f => B.longneck(k, step(f, 'a', 'b')), { n: 2, every: 14 })),
    big('LONGNECK, GRAZING', () => B.longneck(0, 'graze')), big('LONGNECK, PULLING', () => B.longneck(1, 'pull')),
    big('BURL', f => B.burl(step(f, 'a', 'b')), { n: 2, every: 12 }), big('BURL, CHARGING', f => B.burl(step(f, 'run a', 'run b')), { n: 2, every: 6 }), big('BURL, ASLEEP', () => B.burl('sleep')),
    ...[0, 1, 2, 3].map(k => big(`RIVER BACK ${k + 1}`, () => B.pan(k, 'up'))), big('RIVER BACK, EATING', () => B.pan(1, 'eat')), big('RIVER BACK, DIVING', f => B.pan(2, step(f, 'low', 'sink')), { n: 2, every: 30 }),
  ]],
  ['THE BITING KIND', VALLEY, [
    foe('HARK', f => A.hark(step(f, 'a', 'b')), { n: 2, every: 10 }), foe('HARK, REARING', () => A.hark('rear')), foe('HARK, SNAPPING', () => A.hark('snap')),
    foe('YOWL', f => A.yowl(step(f, 'run0', 'run1')), { n: 2, every: 6 }), foe('YOWL, HOWLING', f => A.yowl(step(f, 'howl0', 'howl1')), { n: 2, every: 14 }), foe('YOWL, LYING', () => A.yowl('lie')),
    foe('SHRILL', f => A.shrill(step(f, 'stand', 'stand', 'swell', 'scream', 'gasp')), { n: 5, every: 20 }), foe('SHRILL, SCREAMING', () => A.shrill('scream')),
    foe('MUM, AS A MUSHROOM', () => A.mum('lie')), foe('MUM, CREEPING', f => A.mum(step(f, 'a', 'b')), { n: 2, every: 10 }), foe('MUM, CLAPPING', f => A.mum(step(f, 'lift', 'clap')), { n: 2, every: 24 }),
    foe('PAPER NEST', () => A.nest(0)), foe('PAPER NEST, OPEN', () => A.nest(1)), foe('MIDGE', f => A.midge(f & 1), { n: 2, every: 5, air: 40 }),
    foe('MOCK, AS A STUMP', () => A.mock('idle')), foe('MOCK', f => A.mock(step(f, 'a', 'b')), { n: 2, every: 10 }), foe('MOCK, CLAWING', f => A.mock(step(f, 'raise', 'claw')), { n: 2, every: 20 }),
    foe('TICK', f => A.tick(step(f, 'a', 'b')), { n: 2, every: 10 }), foe('TICK, LEAPING', f => A.tick(step(f, 'crouch', 'leap', 'pant')), { n: 3, every: 16 }),
  ]],
  ['THE TWO BIG ONES', VALLEY, [
    boss('MUFFLE', f => A.muffle(step(f, 'a', 'b')), { n: 2, every: 16 }), boss('MUFFLE, SITTING', () => A.muffle('sit')), boss('MUFFLE, SWELLING', () => A.muffle('swell')), boss('MUFFLE, DRAWING IN', () => A.muffle('draw')), boss('MUFFLE, FLAT', () => A.muffle('flat')),
    boss('CLAPPER', f => A.clapper(step(f, 'a', 'b')), { n: 2, every: 14 }), boss('CLAPPER, TOLLING', () => A.clapper('toll')), boss('CLAPPER, SWINGING', f => A.clapper(step(f, 'sway0', 'sway1')), { n: 2, every: 8 }), boss('CLAPPER, RUSHING', f => A.clapper(step(f, 'run0', 'run1')), { n: 2, every: 6 }), boss('CLAPPER, RUNG', () => A.clapper('rung', 1)),
  ]],
  ['THE QUIET ONE', VALLEY, [
    boss('THE QUIET ONE', f => quiet(step(f, 'stand', 'step')), { low: 3, n: 2, every: 14 }),
    ...[['CROUCHING', 'crouch'], ['FLYING', 'fly'], ['STUCK', 'stuck'], ['RAISING', 'raise'], ['SWEEPING', 'sweep'], ['REARING', 'rear'], ['NODDING', 'nod']].map(([n, p]) => boss(`QUIET ONE, ${n}`, () => quiet(p), { low: 3, air: p === 'fly' ? 60 : 0 })),
  ]],
  ['THE MOTHER', VALLEY, [
    ['THE MOTHER, ASLEEP', lies], ['THE MOTHER, STANDING', stands], head('HER HEAD, ASLEEP', 'sleep'), head('HER HEAD, LISTENING', 'open'), head('HER HEAD, ROARING', 'roar'),
    ['HER ANTLER', () => Mo.sheet()[3][1], { d: 4 }], ['GOLDEN CORD', () => Mo.cord(1, 2).c, { d: 4 }], ['CUT CORD', () => Mo.cord(1, 0).c, { d: 4 }],
  ]],
  ['THE EAST: ANIMALS', VIOLET, [
    big('REED SLEEPER', f => A.sleeper(0, step(f, 'a', 'b'), 7), { n: 2, every: 20 }), big('REED SLEEPER, ASLEEP', () => A.sleeper(0, 'sleep', 0)), big('GREAT SLEEPER', () => A.sleeper(1, 'sleep', 2)),
    ...[0, 1, 2, 3].map(k => big(`SHAGGY ${k + 1}`, f => A.thud(k, step(f, 'a', 'b')), { n: 2, every: 12 })), big('SHAGGY, HOPPING', () => A.thud(0, 'hop'), { air: 12 }),
    beast('RASP', f => A.rasp(f & 1), { n: 2, every: 5 }), beast('MIMIC', f => A.mimic(f % 3), { n: 3, every: 24 }),
    beast('MOTE BIRD', () => A.mote(0)), beast('MOTE BIRD, FLYING', f => A.mote(1 + (f & 1)), { n: 2, every: 5, air: 60 }),
    ...[0, 1, 2].map(k => beast(`PRICKLE ${k + 1}`, f => A.prickle(k, step(f, 0, 0, 0, 1)), { n: 4, every: 20 })), beast('KNOCKER', f => A.knocker(step(f, 0, 0, 1)), { n: 3, every: 12 }),
  ]],
  ['THE EAST: THINGS', VIOLET, [
    ...[0, 1, 2].map(i => big(`SINGING REED ${i + 1}`, f => A.tall(i, i === 1 ? 1 : 0, i === 1 ? (f % 3) - 1 : 0), i === 1 ? { n: 3, every: 4 } : {})),
    big('HOLLOW LOG', () => A.log(0, 0)), ...[0, 1, 2].map(k => big(`FELT WAD ${k + 1}`, () => A.wad(k))),
    big('BELL STONE 1', () => A.stand(0, 0)), big('BELL STONE 2', () => A.stand(1, 0)), big('BELL STONE, RINGING', () => A.stand(2, 1)),
    big('CHATTER SPRING', f => A.spout(f % 3), { n: 3, every: 8 }),
  ]],
  ['THINGS OF THE STORY', MEADOW, [
    ...[0, 1, 2].map(i => big(`FRUIT TREE ${i + 1}`, () => P.fruitTree(i, 4), { low: 3 })), big('FRUIT TREE, PICKED', () => P.fruitTree(0, 0), { low: 3 }),
    big('POD BUSH', () => P.podBush(3), { low: 3 }), big('POD BUSH, PICKED', () => P.podBush(0), { low: 3 }),
    big('SEED BELLS', f => P.bells(step(f, 0, 1, 0, -1), false), { low: 3, n: 4, every: 10 }), big('SEED BELLS, KNOWN', () => P.bells(0, true), { low: 3 }),
    big('THE GREAT EGG', () => P.nest(false), { low: 3 }), big('THE EGG, HATCHED', () => P.nest(true), { low: 3 }), big('OLD STRING', () => P.peg(), { low: 3 }),
    ['GOLD STRING', string], big('STRING STAKE', () => A.stake(0)), ...[0, 1, 2, 3].map(chime),
    big('BOUNCE CAP', f => P.spring(step(f, 0, 0, 0, 1)), { low: 3, n: 4, every: 14 }),
  ]],
  ['THORNS AND THE HOLLOW', HOLLOW, [
    big('THORN WALL 1', () => P.wallThorn(0), { low: 3 }), big('THORN WALL 2', () => P.wallThorn(3), { low: 3 }), big('BROKEN THORNS', () => P.stubs(1), { low: 3 }),
    ['SOMETHING IN THORNS', probe(), { d: 4, low: 2 }], ['CRACKED GROUND TUFT', crack(), { d: 4, low: 2 }],
    ...[['LAMP FLOWER, SHUT', 0], ['LAMP FLOWER, OPENING', 1], ['LAMP FLOWER, HALF', 2], ['LAMP FLOWER, LIT', 3]].map(([n, k]) => big(n, () => P.lamp(k), { low: 3 })),
    big('VINE GATE, SHUT', () => P.vines(2), { low: 3 }), big('VINE GATE, OPENING', () => P.vines(1), { low: 3 }), big('VINE GATE, OPEN', () => P.vines(0), { low: 3 }),
    ['LOOSE STRING', loose(), { d: 4, low: 2, air: 40 }],
  ]],
  ['MEADOW PLANTS', MEADOW, grow('meadow', ['fan', 0], ['comb', 0], ['spade', 0], ['twig', 0], ['blade', 0], ['tongue', 0], ['fold', 0], ['rock', 0]).concat([['HAND FERN, SHUT', () => P.plant('fold', 0, 'meadow', true), { d: 4, low: 3 }]])],
  ['WOODS PLANTS', WOODS, grow('woods', ['fan', 1, 3], ['stack', 0, 2, 4], ['coil', 1], ['cup', 0], ['spade', 1], ['cap', 0], ['fold', 1])],
  ['SHORE AND BANK', SHORE, [...grow('shore', ['reeds', 0, 1], ['blade', 2], ['rock', 2]), ...grow('bank', ['comb', 1], ['twig', 2])]],
  ['MARSH PLANTS', MARSH, grow('marsh', ['cup', 1, 2], ['hook', 0, 1], ['tongue', 2], ['reeds', 3], ['cap', 2])],
  ['HIGHLAND PLANTS', HIGH, grow('high', ['knuckle', 0, 1], ['rock', 3], ['coil', 0, 2], ['comb', 2], ['twig', 3], ['thorn', 0], ['stack', 1])],
  ['HOLLOW PLANTS', HOLLOW, grow('hollow', ['veil', 0, 1, 2, 3], ['thorn', 1], ['cap', 1], ['knuckle', 2], ['rock', 5])],
  ['VALLEY AND STRAND', VALLEY, [...grow('valley', ['tongue', 1], ['fold', 2], ['cup', 3]), ...grow('strand', ['blade', 3], ['hook', 2], ['coil', 3], ['comb', 4], ['rock', 6])]],
  ['VIOLET WOOD', VIOLET, grow('violet', ['plum', 0, 2, 4, 5], ['drape', 0, 1, 2], ['knot', 0, 1, 2], ['fern', 0, 1, 2])],
  ['GLASS FIELD', GLASS, grow('glass', ['glass', 0, 1, 3, 5], ['shard', 0, 1, 2], ['glim', 0, 1, 2])],
  ['THE QUIET FLAT', FLAT, grow('mute', ['bole', 0, 1, 2, 4], ['shelf', 0, 2], ['puff', 0, 1], ['thread', 0, 1])],
  ['THINGS TO FIND', null, [
    ['FRUIT', () => P.fruit(), { d: 4, low: 3 }], ['AIR POD', () => P.pod(), { d: 4, low: 3 }], ['HEART BERRY', () => A.berry(), { d: 3, low: 2 }], ['FLUFF', () => A.fluff(0), { d: 3, low: 2 }],
  ]],
];
