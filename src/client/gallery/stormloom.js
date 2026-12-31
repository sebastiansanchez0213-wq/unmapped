// Every piece of Stormloom, for the Test world's hall (kit.js says how such a list is written).

import * as S from '../../sim/stormloom.js';
import * as A from '../../sim/aero.js';
import * as K from '../../sim/works.js';
import { G } from '../g.js';
import { stateOf } from '../../sim/testworld.js';
import { hash } from '../../sim/smallplanet.js';
import { stormBeast } from '../stormbeasts.js';
import { standPicture, berryBush } from '../stormstands.js';
import { putVent, paintBridges } from '../stormscene.js';
import { paintStorm, drawCloudLife } from '../stormart.js';
import { capsule, passers } from '../aeroart.js';
import { paintMarks, paintHatches } from '../worksart.js';
import { poisonPool, runeBlast, beam, stormBead } from '../vesperart.js';
import { picture as myto } from '../mytoart.js';
import { paint, from, flat, inside } from './kit.js';

// ---- helpers: a piece without the words the game writes over it; a change of state for the moment of the drawing
const hush = set => ws => { const undo = set?.(ws), was = G.prototype.label; G.prototype.label = () => {}; return () => { G.prototype.label = was; undo?.(); }; };
const at = (x, y, id, set) => from('Stormloom', x, y, id, hush(set));
const st = () => stateOf('Stormloom');
// ---- the animals
const beast = (name, k, n, step) => [name, paint((g, x, y, f) => stormBeast(g.ctx, x, y, k, f * step, false, 0)), { n, every: 8 }];
const moth = f => { const k = S.FLIERS.findIndex(q => q[0] === 21), p = S.flierAt(k, 900 + f * 10, st()); return at(p.x, p.y, `flier${k}`)(f); };
const cloud = (name, k) => [name, paint((g, x, y, f) => drawCloudLife(g.ctx, x, y, k, f * 12, false)), { n: 10, every: 9 }];
const moto = (name, dye, shape) => [name, f => myto(dye, f % 3 === 0 ? 0 : f % 3 === 1 ? 1 : 2, f, false, shape), { d: 3, n: 4, every: 9 }];
// ---- what stands on the islands
const stand = (name, k, v = 0) => [name, () => standPicture(k, v), { d: 4 }];
const mast = [ 'STORM MAST', f => standPicture('mast', 0, f), { d: 4, n: 4, every: 9 }];
const bush = (name, full) => [name, () => berryBush(full), { d: 4 }];
// ---- things the game paints as the ground: catch the picture it stamps
const catchPic = (cx, cy, want) => () => {
  const c = Object.assign(document.createElement('canvas'), { width: 960, height: 640 }), x = c.getContext('2d'), real = x.drawImage.bind(x); let got = null;
  x.drawImage = (img, ...a) => { if (!got && want(img, a)) got = img; else real(img, ...a); };
  paintStorm(new G(x), st(), cx, cy, 900, { x: -1e6, y: -1e6 }); return got;
};
const cloudIsle = (name, i) => { const [x, y] = S.ISLES[i]; return [name, catchPic(x - 480, y - 320, (img, a) => a.length === 4 && a[2] === img.width * 6 && img.width > 60), { d: 6 }]; };
const PORT = A.PORT, DOCK = A.DOCK;
const passing = (name, kind, v) => [name, () => passers[kind](v).c, { d: 4, air: 60 }];
// ---- the city
const things = (kind, names, pick = o => o.kind === kind) => A.THINGS.map((o, n) => [o, n]).filter(([o]) => pick(o)).slice(0, names.length).map(([o, n], i) => [names[i], at(o.x, o.y, `t${n}`)]);
const byKey = (name, key) => things('bld', [name], o => o.kind === 'bld' && o.key === key)[0];
const houses = (() => { const seen = new Set(), out = []; A.THINGS.forEach((o, n) => { if (o.kind !== 'bld' || o.key) return; const s = o.spec, k = `${s.layers[0].roof} ${s.layers[0].r.length} ${s.layers.length}`; if (seen.has(k) || out.length >= 4) return; seen.add(k); out.push([`SKY HOUSE ${out.length + 1}`, at(o.x, o.y, `t${n}`)]); }); return out; })();
const trees = things('tree', ['CITY TREE 1', 'CITY TREE 2', 'CITY TREE 3'], (() => { const seen = new Set(); return o => o.kind === 'tree' && !seen.has(o.v) && !!seen.add(o.v); })());
const sweep = (name, kind, spot) => { const s = A.SPOTS.find(q => q.kind === kind); return [name, flat('Stormloom', s.x, s.y + spot[2], spot[0], spot[1])]; };
const walker = (name, n) => [name, f => { const p = A.walkerAt(n, 900 + f * 10); return at(p.x, p.y, `cloudfolk${n}`)(f); }, { n: 8, every: 8 }];
const race = A.SPOTS.find(s => s.kind === 'race'), pop = A.SPOTS.find(s => s.kind === 'pop'), mark = A.MARKS[0], pearl = A.PEARLS[0];
const room = k => { const r = A.ROOMS[k]; return [r.name.replace(/^THE /, '').replace('TOP OF THE FIRST TOWER', 'TOP OF FIRST TOWER').slice(0, 24), inside('Stormloom', { x: r.x, y: r.y + 100 }, r.x - 480, r.y - 320), { k: 0.4 }]; };
// ---- the Works, its people, Vesper and what is thrown about
const C = { x: 9000, y: -20000 }; // nothing else is drawn here
const only = patch => ws => { const w = K.grow(ws), keep = { ...w }; Object.assign(w, { mobs: [], bosses: [], shots: [], marks: [], patches: [], poofs: [], twisters: [], chimes: [], winds: [], whirl: null, gust: null, scene: null }, patch); return () => Object.assign(w, keep); };
const person = (name, k) => [name, at(C.x, C.y, 'mob0', only({ mobs: [{ id: 0, k, x: C.x, y: C.y, t: 1, hurt: 0, hp: 1, max: 1, hold: 0 }] })), { n: 10, every: 7 }];
const boss = (name, id, more = {}) => [name, at(C.x, C.y, 'boss0', only({ bosses: [{ n: 0, id, x: C.x, y: C.y, t: 1, hurt: 0, hold: 0, hp: 1, max: 1, open: 0, reel: 0, fade: 0, ...more }] })), { n: 10, every: 7 }];
const shot = (name, c) => [name, f => at(C.x, C.y, 'shot0', only({ shots: [{ x: C.x, y: C.y, vx: 6, vy: 0, c }] }))(f), { n: 8, every: 5 }];
const mk = (name, patch, n = 4) => [name, paint((g, x, y, f) => { const undo = only(patch)(st()); try { paintMarks(g.ctx, st(), C.x - x, C.y - y, 900 + f * 6); } finally { undo(); } }), { n, every: 8 }];
const chime = (name, bub) => [name, at(C.x, C.y, 'chime0', only({ chimes: [{ x: C.x, y: C.y, bub, flash: 0 }] })), { n: 4, every: 10 }];
const works = (name, x, y, id, set, o = {}) => [name, at(x, y, id, set), o];
const gen = (name, i, off) => { const q = K.GENERATORS[i]; return [name, at(q.box[0] + (q.box[2] - q.box[0]) / 2, q.box[3], `gen${i}`, ws => { const w = K.grow(ws), was = w.off; w.off = [off, off, off, off]; return () => { w.off = was; }; }), { n: off ? 1 : 6, every: 6 }]; };
const power = (p) => ws => { const w = K.grow(ws), was = w.power; w.power = p; return () => { w.power = was; }; };
const vent = (name, s, n) => [name, paint((g, x, y, f) => putVent(g.ctx, x, y, typeof s === 'function' ? s(f) : s, 900 + f * 12, 0)), { n, every: 8 }];
/** The clouds' own plants, laid out as stormart.js lays them (plantsOf), to find one of each shape by its id. */
const growth = i => { const [x, y, rx, ry] = S.ISLES[i], list = []; for (let n = 0; n < rx * ry / 800 && list.length < 520; n++) { const px = x + (hash(n, i, 70) * 2 - 1) * rx, py = y + (hash(i, n, 71) * 2 - 1) * ry; if (((px - x) / rx) ** 2 + ((py - y) / ry) ** 2 > 0.8 || S.FLIERS.some(f => f[0] >= 12 && Math.hypot(px - f[1], py - f[2]) < 230) || S.GEYSERS.some(v => Math.hypot(px - v.to[0], py - v.to[1]) < 260) || list.some(p => Math.hypot(p.x - px, p.y - py) < 22)) continue; const h = hash(n, i, 72); list.push({ x: Math.round(px), y: Math.round(py), kind: h < 0.4 ? Math.floor(h * 5) % 2 : h < 0.5 ? 2 : h < 0.62 ? 4 : h < 0.82 ? 5 : 6, n, sc: 0.5 + hash(n, i, 73) * 0.85 }); } return list; };
const cloudPlant = (name, kind, tint = 0) => { const p = growth([...S.CLOUD][0]).filter(q => q.kind === kind && q.n % 5 === tint && Math.hypot(q.x - DOCK.x, q.y - DOCK.y) > 240).sort((a, b) => Math.abs(a.sc - 1.1) - Math.abs(b.sc - 1.1))[0]; return p ? [name, at(p.x, p.y, `plant${p.x},${p.y}`), { n: 4, every: 12 }] : null; };

const LAND = [20760, 17740], RIDGE = LAND, MARSH = [13604, 16576], GLASS = [25096, 16264], SKY = [24200, 19650], DECK = [16000, -19400], WORKS = [16000, -59650];
export default [
  ['MARSH ANIMALS', MARSH, [beast('BOGLET', 20, 10, 7), ['LANTERN MOTH', moth, { n: 8, every: 6 }], beast('MIRE STRIDER', 22, 4, 12)]],
  ['GLASS ANIMALS', GLASS, [beast('PANE CRAWLER', 23, 2, 10), beast('CHIME WISP', 24, 4, 7), beast('PRISMKIN', 25, 6, 13)]],
  ['CLOUD ANIMALS', SKY, [cloud('LANTERNROOT', 15), cloud('HALOWORM', 16), cloud('HYMNSTACK', 17), cloud('KNOTSPIRIT', 19)]],
  ['MYTOCHORPSIS', LAND, [moto('MYTOCHORPSIS 1', 0, 0), moto('MYTOCHORPSIS 2', 1, 1), moto('MYTOCHORPSIS 3', 2, 2), moto('MYTOCHORPSIS 4', 4, 0)]],
  ['ISLAND TREES', LAND, [stand('GIANT SAIL TREE', 'sailG', 0), stand('SAIL TREE 1', 'sail', 1), stand('SAIL TREE 2', 'sail', 2), stand('SAIL TREE 3', 'sail', 3), stand('WIND PINE 1', 'pine', 0), stand('WIND PINE 2', 'pine', 1), stand('KITE TREE 1', 'kite', 0), stand('KITE TREE 2', 'kite', 1), bush('SKYBERRY BUSH', true), bush('PICKED BUSH', false)]],
  ['CLOUD PLANTS', SKY, [cloudPlant('CLOUD TREE 1', 0, 0), cloudPlant('CLOUD TREE 2', 1, 3), cloudPlant('BALLOON POD', 2, 1), cloudPlant('FEATHER GRASS', 4, 4), cloudPlant('CLOUD BUSH', 5, 2), cloudPlant('CLOUD FLOWERS', 6, 0)].filter(Boolean)],
  ['MARSH PLANTS', MARSH, [stand('GIANT POD PLANT', 'podG', 0), stand('POD PLANT 1', 'pod', 1), stand('POD PLANT 2', 'pod', 2), stand('STILT TREE 1', 'stilt', 0), stand('STILT TREE 2', 'stilt', 1)]],
  ['ISLAND ROCKS', RIDGE, [stand('GIANT MESA ROCK', 'mesaG', 0), stand('MESA ROCK', 'mesa', 1), stand('GIANT HOOK STONE', 'hookG', 0), stand('HOOK STONE', 'hook', 0), stand('GIANT RING STONE', 'ringG', 0), stand('RING STONE', 'ring', 1), stand('GIANT STONE HARP', 'harpG', 0), stand('STONE HARP', 'harp', 0), stand('GIANT CHIMNEY', 'chimG', 0), stand('CHIMNEY', 'chim', 0), mast]],
  ['STORM GLASS', GLASS, [stand('GIANT GLASS FORK', 'fulgG', 0), stand('GLASS FORK 1', 'fulg', 0), stand('GLASS FORK 2', 'fulg', 2), stand('GLASS ARCH', 'archG', 0), stand('GLASS SHEETS 1', 'sheet', 0), stand('GLASS SHEETS 2', 'sheet', 1), stand('GLASS SPIRES 1', 'spire', 0), stand('GLASS SPIRES 2', 'spire', 1)]],
  ['VENTS, BRIDGES, WATER', RIDGE, [
    vent('GAS VENT, RESTING', { rest: true }, 8), vent('GAS VENT, RUMBLING', f => ({ warn: true, u: 0.3 + (f % 5) * 0.12 }), 5), vent('GAS VENT, ERUPTING', f => ({ erupting: true, u: 0.1 + f * 0.09 }), 8),
    ['ROPE BRIDGE', paint((g, x, y) => { const [a, b] = S.BRIDGES[0], [ax, ay] = S.ISLES[a], [bx, by] = S.ISLES[b], mx = (ax + bx) / 2, my = (ay + by) / 2; g.ctx.beginPath(); g.ctx.rect(x - 260, y - 300, 520, 500); g.ctx.clip(); paintBridges(g.ctx, mx - x, my - y + 60); })],
    ['BOARDWALK', flat('Stormloom', 14520, 17330, 360, 160)], ['RAIN POND', flat('Stormloom', S.POND.x, S.POND.y + S.POND.ry, 1000, 620)],
    cloudIsle('CLOUD ISLAND 1', [...S.CLOUD][0]), cloudIsle('CLOUD ISLAND 2', [...S.CLOUD][3]),
  ]],
  ['PASSING IN THE SKY', SKY, [passing('CLOUD WHALE', 'whale'), passing('FAR ISLET', 'islet'), passing('HOT BALLOON 1', 'balloon', 0), passing('HOT BALLOON 2', 'balloon', 1), passing('HOT BALLOON 3', 'balloon', 2)]],
  ['THE RIDE UP', LAND, [
    ['CABLE DOCK', at(DOCK.x, DOCK.y, 'dock')], ['CITY PORT', at(PORT.x, PORT.y, 'port')], ['PORT POST', at(PORT.x, PORT.y, 'portpost')],
    ['BUBBLE CAR', paint((g, x, y) => capsule(g.ctx, { ride: { t: 1 }, lift: 0 }, x, y - 30))], ['TUBE POD', paint((g, x, y) => capsule(g.ctx, { hop: { kind: 'tube' }, lift: 0 }, x, y - 30))],
  ]],
  ['CITY BUILDINGS', DECK, [byKey('THE FIRST TOWER', 'tower'), byKey('BOBA BUBBLE HOUSE', 'tea'), byKey('TOY SHOP', 'toy'), byKey('FISH LIBRARY HOUSE', 'fish'), byKey('CLOUD POST HOUSE', 'post'), byKey('PEARL HOUSE', 'home1'), byKey('TIDY POD HOUSE', 'home2'), byKey('ENGINE WINDOW HOUSE', 'engine'), byKey('GLASS ARK', 'green'), ...houses].filter(Boolean)],
  ['CITY GREENERY', DECK, [...trees, ...things('bush', ['CITY BUSH']), ...things('planter', ['FLOWER PLANTER'])]],
  ['CITY THINGS', DECK, [
    ...things('lamp', ['CITY LAMP']), ...things('bench', ['CITY BENCH']), ...things('fountain', ['FOUNTAIN']), ...things('falls', ['WATERFALL']), ...things('turbine', ['WIND ROTOR']), ...things('station', ['TUBE STATION']),
    ...things('post', ['PARCEL POST']), ...things('telescope', ['FAR GLASS']), ...things('stage', ['CLOUD CHOIR STAGE']), ...things('wheel', ['BUBBLE WHEEL']), ...things('arch', ['CITY ARCH']), ...things('pillar', ['CITY PILLAR']),
  ]],
  ['CITY GAMES', DECK, [
    ['RACE RING', at(race.rings[0][0], race.rings[0][1], `ring${race.id}.0`)], ['POP BUBBLE', at(pop.at[0][0], pop.at[0][1], `pop${pop.id}.0`)], ['SIGHT PLAQUE', at(mark.x, mark.y, `sight${mark.id}`)], ['SKY PEARL', at(pearl[0], pearl[1], 'pearl0', ws => { const was = ws.pearls; ws.pearls = []; return () => { ws.pearls = was; }; })],
    sweep('BOUNCE PAD', 'bounce', [220, 180, 90]), sweep('FLOWER BEDS', 'garden', [560, 420, 190]), sweep('CHIME PADS', 'simon', [420, 340, 250]), sweep('LIGHT FLOOR', 'rush', [560, 400, 320]), sweep('KOI POOL', 'feed', [540, 440, -60]),
  ]],
  ['INSIDE THE CITY', null, A.ROOMS.map((_, k) => room(k))],
  ['CLOUD FOLK', DECK, [walker('CLOUD FOLK 1', 0), walker('CLOUD FOLK 2', 1), walker('CLOUD FOLK 3', 2), walker('CLOUD FOLK 4', 3), walker('CLOUD FOLK 5', 4), walker('CLOUD FOLK 6', 5)]],
  ['STORY PEOPLE', DECK, [person('NIMBUS', 'nimbus'), person('VESPER', 'vesper'), person('STILLER', 'stiller'), person('WISP', 'wisp')]],
  ['STILLERS', DECK, [person('STORM PUFF', 'puff'), person('SPITTER', 'spitter'), person('ZAPPER', 'zapper'), person('BRUTE', 'brute')]],
  ['VESPER AND THE CROWD', DECK, [
    boss('VESPER STORM CROWN', 'vesper'), boss('VESPER, WINDED', 'vesper', { open: 60 }), boss('VESPER, MIRROR COPY', 'vesper', { fake: true }),
    boss('SQUALL', 'squall'), boss('HAZE', 'haze'), boss('CIRRA', 'cirra'), boss('VOLTA', 'volta'),
  ]],
  ['WHAT IS THROWN', DECK, [
    shot('VESPER STORM BEAD', 'vesper'), ['VESPER RUNE CIRCLE', paint((g, x, y, f) => runeBlast(g.ctx, x, y, 110, 30 + f * 4, 900 + f * 6)), { n: 6 }], ['RUNE CIRCLE BURSTS', paint((g, x, y, f) => runeBlast(g.ctx, x, y, 110, 56 + f * 2, 900 + f * 6)), { n: 4 }],
    ['VESPER BEAM', paint((g, x, y, f) => beam(g.ctx, x - 200, y - 40, 1, 0, 400, 40, 58 + f, 900 + f * 6)), { n: 4 }], ['VESPER POISON POOL', paint((g, x, y, f) => poisonPool(g.ctx, x, y - 60, 100, 60 + f * 6, 900 + f * 6)), { n: 6 }],
    shot('SQUALL PINWHEEL', 'squall'), shot('HAZE FOG PUFF', 'haze'), shot('CIRRA ICE SHARD', 'cirra'), shot('VOLTA BOLT', 'volta'), shot('STILLER SHOT', 'mob'),
  ]],
  ['FIGHT THINGS', DECK, [
    chime('CHIME IN A BUBBLE', 3), chime('WIND CHIME, FREE', 0),
    ['TWISTER', at(C.x, C.y, 'twister0', only({ twisters: [{ x: C.x, y: C.y, t: 60, r: 90 }] })), { n: 4, every: 6 }],
    ['STORM PUFF MIST', at(C.x, C.y, 'poof0', only({ poofs: [{ x: C.x, y: C.y, t: 14 }] }))],
    mk('DANGER RING', { marks: [{ x: C.x, y: C.y, t: 30, r: 110 }] }), mk('LIGHTNING LINE', { marks: [{ x: C.x, y: C.y, t: 60, line: true, dx: 1, dy: 0, len: 160, w: 40 }] }),
    mk('FROST PATCH', { patches: [{ x: C.x, y: C.y, r: 100, t: 100 }] }), mk('WHIRLPOOL OF WIND', { whirl: { x: C.x, y: C.y } }, 8),
  ]],
  ['THE WORKS', WORKS, [
    works('HEART REACTOR', K.REACTOR.x, K.REACTOR.y + 100, 'reactor', power(100), { n: 8, every: 6 }), works('HEART, FAILING', K.REACTOR.x, K.REACTOR.y + 100, 'reactor', power(20), { n: 8, every: 6 }),
    gen('GENERATOR', 0, false), gen('GENERATOR, STOPPED', 1, true), works('LADDER', K.LADDERS[0][0], K.LADDERS[0][1], 'ladder0'),
    works('NIGHT CONSOLE', K.CONSOLE[0], K.CONSOLE[1], 'console', ws => { const w = K.grow(ws), was = w.step; w.step = K.STEPS.length - 1; return () => { w.step = was; }; }),
    works('STRAW DUMMY', K.DUMMY[0], K.DUMMY[1], 'dummy', only({})),
    ['WORKS HATCH', paint((g, x, y) => { const h = K.HATCHES[0], was = G.prototype.label; G.prototype.label = () => {}; try { paintHatches(g.ctx, g, st(), h.x - x, h.y - y + 40, 0); } finally { G.prototype.label = was; } })],
  ]],
];
