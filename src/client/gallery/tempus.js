// Every piece of Tempus, for the Test world's hall (kit.js says how such a list is written).

import * as T from '../../sim/tempus.js';
import * as Y from '../../sim/ysmere.js';
import { timeBeast, TIME_KINDS, LOW } from '../timebeasts.js';
import { BIG, SMALL, bush, FOOT } from '../timethings.js';
import { thingArt } from '../ysmerethings.js';
import { memoryPause, paintTime, toolIcon } from '../pauseart.js';
import { frame } from '../gameart.js';
import { paint, from, inside, item, tile, many } from './kit.js';

const at = (x, y, id, set) => from('Tempus', x, y, id, set);
// ---- the animals
const NAME = { purse: 'PURSE', tall: 'TALL DRIFT' }, SLOW = { slab: 14, bell: 14, drift: 18, tall: 18, train: 18, chimney: 22, yoke: 13, knot: 10, wheel: 6, triple: 9 }, AIR = { drift: 84, tall: 90, train: 104 };
const beast = (kind, young) => [`${young ? 'YOUNG ' : ''}${NAME[kind] ?? kind.toUpperCase()}`, f => timeBeast(kind, kind === 'wheel' || kind === 'triple' ? 10 + f : f, young), { low: LOW, n: kind === 'wheel' || kind === 'triple' ? 12 : 4, every: SLOW[kind] ?? 9, air: AIR[kind] ?? 0 }];
// ---- the Pause and the ghosts
const homes = T.ghostHomes(), ghost = k => (g, x, y, f) => { const h = homes[k]; paintTime(g, { ghosts: {}, ghostClock: f * 6 }, h.x - x, h.y - y + 24, 0).ghosts([h]); };
const [SX, SY] = T.SWITCHES[0], sense = tamed => (g, x, y) => paintTime(g, { freeze: { frags: [{ x: 0, y: 0, tamed }], boss: tamed ? { eyeX: 40, eyeY: 40 } : null } }, -x, -y + 18, 0).fragsense();
// ---- the old clocks
const CLOCK = ['POCKET WATCH', 'GRANDFATHER CLOCK', 'STATION CLOCK', 'CUCKOO CLOCK', 'ALARM CLOCK', 'STONE TURRET', 'SUNKEN CLOCK FACE'];
const clocks = CLOCK.flatMap((name, kind) => (kind === 6 ? [1] : [0, 1, 2]).flatMap(high => { const c = T.clocks.find(q => q.kind === kind && (kind === 6 || q.height === high)); return c ? [[kind === 6 ? name : `${name} ${high + 1}`, at(c.x + 35, c.y + 66, `clock ${c.i}`)]] : []; }));
// ---- landmarks and relics
const relic = (list, k, id, set) => at(list[k][0], list[k][1], `${id} ${k}`, set);
const seed = (grown, age) => at(9000, 5000, /^plot/, ws => { const was = ws.plots; ws.plots = [[9000, 5000, grown * T.GROW_TOTAL, age]]; return () => { ws.plots = was; }; });
// ---- the city
const era = e => ws => { const was = ws.ys.era; ws.ys.era = e; return () => { ws.ys.era = was; }; }, U = Y.O[0] * 6, V = Y.O[1] * 6;
/** Up to `each` houses of every kind of an age, no two as wide as each other. */
const houses = (e, each) => { const seen = {}; return Y.housesOf(e).flatMap((h, i) => { const name = Y.kindOf(h).name, l = (seen[name] ??= []); if (l.length >= each || l.includes(h[3])) return []; l.push(h[3]); return [[name.toUpperCase() + (l.length > 1 ? ` ${l.length}` : ''), at(U + (h[1] + h[3] / 2) * 6, V + h[2] * 6, `ys house ${e} ${i}`, era(e))]]; }); };
const tower = (e, k) => { const t = k === 8 || k === 9 ? Y.GATE[k - 8] : Y.TOWERS[k < 8 ? k : k - 2]; return at(U + (t[0] + t[2] / 2) * 6, V + t[1] * 6, `ys tower ${e} ${k}`, era(e)); };
const thing = (what, e, looks) => looks.map((n, i) => [`${{ jars: 'JARS', beam: 'LIGHT POLE' }[what] ?? what.toUpperCase()}${looks.length > 1 ? ` ${i + 1}` : ''}${e ? '' : ', RUINED'}`, () => thingArt(what, n, e), {}]);
const lusk = (name, look) => [name, f => tile(() => frame('ysmere/lusk', 1), f * 128, look * 144, 128, 144), { d: 1, low: 12, n: 16, every: 3 }];
// ---- the rooms
const O = { x: 200000, y: 200000 }, room = (name, kind, floor = 0) => [name, inside('Tempus', { x: O.x + 480, y: O.y + 270, house: { o: O, look: 'honey', kind, floor, seed: 3, era: 1 } }, O.x, O.y - 50, [0, 50, 960, 540]), { k: 0.4 }];

const SAND = [11460, 6140], GRASS = [4740, 6300]; // calm pieces of the land
export default [
  ['ANIMALS', SAND, [...TIME_KINDS.map(k => beast(k)), ...TIME_KINDS.map(k => beast(k, true))]],
  ['THE PAUSE, GHOSTS', SAND, [
    ['THE PAUSE', paint((g, x, y, f) => memoryPause(g, 0, 0, x, y - 60, false, f * 8)), { n: 6, every: 8 }], ['THE PAUSE, OPEN', paint((g, x, y, f) => memoryPause(g, 0, 0, x, y - 60, true, f * 8)), { n: 6, every: 8 }],
    ...many('GHOST', 4, (v, f) => paint(ghost(v * 3))(f), { n: 5, every: 8 }), ['FRAGSENSE', paint(sense(false))], ['FRAGSENSE, WARNING', paint(sense(true))],
    ['FREEZE SWITCH', paint((g, x, y) => paintTime(g, {}, SX - x, SY - y, 0).switches([[SX, SY]]))],
  ]],
  ['TREES AND PLANTS', GRASS, [
    ...many('GREAT TREE', 4, v => BIG.tree(v, v), { low: FOOT }), ...many('DEAD TREE', 4, v => BIG.snag(v, v), { low: FOOT }), ...many('STONE LOG', 2, v => BIG.log(v), { low: FOOT }), ...many('YOUNG TREE', 3, v => SMALL[0](v), { low: FOOT }),
    ...many('BUSH WITH SEEDS', 3, v => bush(v, true), { low: FOOT }), ['BUSH, PICKED', () => bush(1, false), { low: FOOT }], ...many('GREY CAPS', 3, v => SMALL[1](v), { low: FOOT }), ...many('REEDS', 2, v => SMALL[10](v, false), { low: FOOT }), ['REEDS WITH BERRIES', () => SMALL[10](1, true), { low: FOOT }],
    ...many('ECHO PODS', 2, v => SMALL[11](v, false), { low: FOOT }), ['ECHO PODS IN FRUIT', () => SMALL[11](1, true), { low: FOOT }], ...many('WAX BUSH', 3, v => SMALL[14](v), { low: FOOT }),
    ['TIME SEED', seed(0, 0)], ['SPROUT', seed(0.2, 0)], ['BUD', seed(0.45, 0)], ['CLOCK FLOWER', seed(0.8, 0)], ['GLOWLING PLANT', seed(1, 0)], ['PICKED PLANT', seed(1, 1)],
  ]],
  ['ROCKS', SAND, [
    ...many('MESA', 2, v => BIG.mesa(v), { low: FOOT }), ...many('BUTTE', 4, v => BIG.butte(v), { low: FOOT }), ...many('SPIRES', 4, v => BIG.spires(v), { low: FOOT }), ...many('ARCH', 2, v => BIG.arch(v), { low: FOOT }), ...many('WIND FIN', 4, v => BIG.fin(v), { low: FOOT }),
    ...many('BOULDER', 3, v => BIG.boulder(v, 0), { low: FOOT }), ...many('PALE BOULDER', 3, v => BIG.boulder(v, 1), { low: FOOT }), ...many('LOOSE STONES', 3, v => SMALL[2](v), { low: FOOT }), ...many('DUNE GLASS', 3, v => SMALL[3](v), { low: FOOT }), ...many('FROST CRYSTAL', 3, v => SMALL[8](v), { low: FOOT }), ...many('PALE GLASS', 3, v => SMALL[9](v), { low: FOOT }),
  ]],
  ['OLD CLOCKS', SAND, clocks],
  ['LANDMARKS', SAND, [
    ...T.LANDMARK.map(([name], k) => (k ? [name, at(...T.landmarks[k], `landmark ${k}`)] : null)).filter(Boolean),
    ['RUIN', relic(T.RUINS, 0, 'ruin')], ['RUIN, IN ITS OWN TIME', relic(T.RUINS, 0, 'ruin', ws => { const was = ws.ruinOpen; ws.ruinOpen = { ...was, 0: true }; return () => { ws.ruinOpen = was; }; })],
    ['BROKEN SUNDIAL', relic(T.relics.dials, 0, 'dial')], ['SUNDIAL, MENDED', relic(T.relics.dials, 0, 'dial', ws => { const was = ws.dial; ws.dial = { 0: 1 }; return () => { ws.dial = was; }; })],
    ['BLOOMCLOCK, SHUT', relic(T.relics.blooms, 0, 'clock bloom')], ['BLOOMCLOCK, OPEN', relic(T.relics.blooms, 0, 'clock bloom', ws => { const was = ws.bloom; ws.bloom = { 0: 1 }; return () => { ws.bloom = was; }; })],
  ]],
  ['WHO LIVES IN YSMERE', GRASS, [...Array.from({ length: 6 }, (_, k) => lusk(`LUSK ${k + 1}`, k)), ...Array.from({ length: 6 }, (_, k) => lusk(`FIRST LUSK ${k + 1}`, k + 6))]],
  ['HOUSES OF YSMERE', SAND, houses(1, 2)],
  ['YSMERE IN RUINS', GRASS, houses(0, 1)],
  ['THE FIRST CITY', SAND, houses(2, 2)],
  ['STREETS OF YSMERE', SAND, [
    ['GATE', tower(1, 8)], ['GATE POST', tower(1, 9)], ['TOWER 1', tower(1, 0)], ['TOWER 2', tower(1, 3)], ['TOWER 3', tower(1, 12)], ['GATE, RUINED', tower(0, 8)], ['TOWER, RUINED', tower(0, 3)],
    ...thing('tree', 1, [0, 1, 2]), ...thing('stall', 1, [0, 1, 2, 3, 4]), ...thing('well', 1, [1]), ...thing('lamp', 1, [1]), ...thing('jars', 1, [0, 1]), ...thing('tree', 0, [0, 1]), ...thing('stall', 0, [1]), ...thing('well', 0, [1]), ...thing('lamp', 0, [1]), ...thing('jars', 0, [0]),
    ...thing('crystal', 2, [0, 1, 2]), ...thing('beam', 2, [0, 2]), ['SILVER PILLAR', at(Y.PILLARS[0].x, Y.PILLARS[0].y, 'ys silver 0 0', era(2))], ['BRAZIER', at(Y.BRAZIERS[0].x, Y.BRAZIERS[0].y, 'ys silver 1 0', era(2))],
  ]],
  ['INSIDE THE HOUSES', null, [
    room('HOME', 'home'), room('LOFT, BELOW', 'loft'), room('LOFT, ABOVE', 'loft', 1), room('INN', 'inn'), room('INN, ABOVE', 'inn', 1), room('LIBRARY', 'library'), room('LIBRARY, ABOVE', 'library', 1), room('SMITHY', 'smithy'),
    room('SHOP', 'shop'), room('CHAPEL', 'chapel'), room('SCHOOL', 'school'), room('MEETING HALL', 'hall'), room('MEETING HALL, ABOVE', 'hall', 1), room('BATH HOUSE', 'bath'),
  ]],
  ['THINGS TO FIND', null, [
    ...[['TOCKCOIL', 'tockcoil'], ['ECHO LANTERN', 'echo_lantern'], ['GNOMON SPINE', 'gnomon_spine'], ['HOURGLASS', 'hourglass'], ['CLOCK GEAR', 'clock_gear'], ['TIME FRAGMENT', 'time_fragment'], ['SPIRE WOOD', 'spire_wood'], ['GREY CAP', 'fungus_cap'], ['BASALT CHIP', 'basalt_chip'], ['DUNE GLASS', 'dust_glass'],
      ['FROST CRYSTAL', 'rime_crystal'], ['PALE GLASS', 'pale_glass'], ['MARSH MOSS', 'marsh_moss'], ['ECHO POD', 'echo_pod'], ['HOUR WAX', 'hour_wax'], ['MARSH BERRY', 'marsh_berry'], ['ECHO FRUIT', 'echo_fruit'], ['TIME SEED', 'time_seed'], ['GLOWLING', 'glowling'], ['STILLCHARM', 'stillcharm'], ['CHRONOHEART', 'chronoheart'], ['EPOCH KEY', 'epoch_key'], ['EPOCH DIAL', 'epoch_dial'], ['PAUSE CORE', 'pause_core'], ['PAUSE FLESH', 'pause_flesh']].map(([name, id]) => [name, item(id), { d: 3 }]),
    ...['STILLWATCH', 'BACKSPRING', 'DRAGGLASS', 'QUICKENING COIL'].map((name, k) => [name, () => toolIcon(k), { d: 6 }]),
  ]],
];
