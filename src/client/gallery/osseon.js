// Every piece of Osseon, for the Test world's hall (kit.js says how such a list is written).

import * as O from '../../sim/osseon.js';
import * as Town from '../../sim/towns/map.js';
import * as Cave from '../../sim/seacave.js';
import { beast } from '../faunafigs.js';
import { frame, standing } from '../gameart.js';
import { G } from '../g.js';
import { picture } from '../dots.js';
import { house } from '../towns/townart.js';
import { lacunari } from '../towns/os3sprites.js';
import { rayfolk } from '../towns/os3rayfolk.js';
import { liveRay } from '../towns/os3liveray.js';
import { paintDocks } from '../dockart.js';
import { soulHouse, rayPicture } from '../soulreachhomes.js';
import { paintCave } from '../seacaveart.js';
import { drawFight, overOsseon } from '../osseonart.js';
import { drawShard, drawCloud, drawRing, drawLine, drawSpent, drawBurstApart } from '../soulmawart.js';
import { captain, drawTide, drawDrop } from '../tidemotherart.js';
import { paint, from, inside, item, many } from './kit.js';

const at = (x, y, id, set) => from('Osseon', x, y, id, set);
/** Draws with everything outside a box cut away: the box is [left, up, wide, high] from the foot. */
const boxed = (l, u, w, h, draw) => paint((g, x, y, f) => { g.ctx.save(); g.ctx.beginPath(); g.ctx.rect(x + l, y + u, w, h); g.ctx.clip(); draw(g, x, y, f); g.ctx.restore(); });
// ---- the animals
const animal = (name, kind, air = 0, stand = false) => [name, f => beast(kind, stand ? 2 : f), { n: stand ? 1 : 2, every: 9, air }];
const ray = (h, land) => paint((g, x, y, f) => liveRay(g.ctx, { h, v: 0, f: f * 0.8 }, x, y - 60, 0, 0, f * 6, { land }));
// ---- the Soulmaw: the fight's own drawing, with a box round the one part that is wanted
const [RX, RY] = O.RING, far = -1e5;
const maw = (wx, wy, box, state) => boxed(...box, (g, x, y) => drawFight(g, { hits: 0, mx: far, my: far, sx: far, sy: far, marks: [], ...state }, wx - x, wy - y, 900));
const loose = draw => paint((g, x, y, f) => draw(g, x, y - 90, 900 + f * 6));
const [SQX, SQY] = O.squares(0)[Math.floor(O.squares(0).length / 2)];
// ---- Captain Inkbeard: the fight's drawing again, the dimming of the whole screen left out
const dimless = g => Object.assign(Object.create(G.prototype), g, { fill(x, y, w, h) { if (!(w >= 960 && h >= 600)) G.prototype.fill.call(this, x, y, w, h); } });
const X = 200000, Y = 200000;
const tide = (box, more, wx = X, wy = Y) => boxed(...box, (g, x, y, f) => drawTide(dimless(g), { state: 'dive', t: 100, hits: 0, cx: far, cy: far, x: far, y: far, vx: 0, pools: [], arms: [], balls: [], chains: [], kegs: [], junk: [], wound: {}, ...more }, wx - x, wy - y, 900 + f * 7));
// ---- the bones and what grows: one of each, where it stands on the planet
const BONES = O.bonesIn(20000, 10000, 90000, 55000), bone = (k, v) => { const t = BONES.find(q => q.k === k && q.v === v); return t ? at(t.x, t.y, `bone ${t.id}`) : () => null; };
const pair = (name, k, o) => [0, 1].map(v => [`${name} ${v + 1}`, bone(k, v), o]);
// ---- people
const lac = (name, tone, robe) => [name, f => paint((g, x, y) => lacunari(g.ctx, x, y, { tone, robe, way: 0, step: f % 2 }))(), { n: 2, every: 12 }];
const lacSide = (name, tone, way) => [name, f => paint((g, x, y) => lacunari(g.ctx, x, y, { tone, way, step: f % 2 }))(), { n: 2, every: 12 }];
const walker = (name, kind) => [name, paint((g, x, y) => { const i = frame(`osseon/${kind}`, 1); if (i) g.ctx.drawImage(i, x - 15, y - 30, 30, 30); })];
const rider = (name, i, way = 0) => [name, paint((g, x, y, f) => rayfolk(g.ctx, x, y - 30, { i, way, clock: f * 6 })), { n: 8, every: 6 }];
// ---- the houses of the two old towns
const [GLOAM, TEAL] = Town.TOWNS, all = t => Town.housesIn(t, t.x - 9000, t.y - 9000, t.x + 9000, t.y + 9000);
const built = (name, h) => [name, h ? paint((g, x, y) => house(g, h, x, y - h.h / 2, 900)) : () => null];
const civic = (t, name, look) => built(name, all(t).find(h => h.look === look && h.kind !== 'deco'));
const hood = (name, n, face = 0) => built(name, all(GLOAM).find(h => h.kind === 'deco' && h.hood === n && (h.face ?? 0) === face));
// (a house on stilts is put together by lot: the same lots as townart.js draws, to find one of each roof)
const hsh = (x, y) => { const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return n - Math.floor(n); };
const lot = h => { const seed = (h.art ?? 0) * 7 + Math.round(h.w / 8), R = i => hsh(seed + i * 17, i * 31 + 5); return { top: Math.floor(R(4) * 6), shop: h.lone || R(5) > 0.86 }; };
const stilt = (name, top, shop = false) => built(name, all(TEAL).find(h => { if (h.kind !== 'deco') return false; const l = lot(h); return l.top === top && !!l.shop === shop; }));
// ---- Soulreach's houses are ready-made pictures
const art = (path, n = 1, i = 0) => paint((g, x, y) => { const p = frame(path, n, i); if (p) standing(g, p, x, y); });
const flatArt = path => paint((g, x, y) => { const p = frame(path, 1); if (p) g.ctx.drawImage(p, Math.round(x - p.width / 2), y - p.height); });
const soul = (name, wide, high, i) => { const h = O.HOUSES.filter(q => q[3] === wide && q[4] === high)[i]; return [name, h ? paint((g, x, y) => soulHouse(g.ctx, h[0], h[1], h[3], h[4], h[0] - x, h[1] + h[4] / 2 - y)) : () => null, { d: 1 }]; };
// ---- the docks: their pictures are made the first time a dock is drawn
let docked = false;
const dock = (key, w, h) => () => { if (!docked) { const p = O.PIERS[0]; paint(g => paintDocks(g, p.x - 480, p.top - 100, 0))(); docked = true; } return picture(key, w, h, () => {}); };
const deck = () => { const p = O.PIERS[0], whole = dock(`dock deck ${p.i}`, 116, Math.ceil((p.bottom - p.top) / 6) + 24)(), c = Object.assign(document.createElement('canvas'), { width: 116, height: 90 }); c.getContext('2d').drawImage(whole, 0, 0); return c; };
// ---- the streets
const lamp = t => at(t.lamps[0][0], t.lamps[0][1], `l${t.lamps[0][0]},${t.lamps[0][1]}`);
const stone = t => at(t.x, t.y - 124, `n${t.id}`);
const P = O.soulPlaces(), brazier = lit => at(P.braziers[0][0], P.braziers[0][1] + 16, 'braz0', ws => { const was = ws.sr; ws.sr = { met: 1, lit: [lit, 0, 0, 0, 0] }; return () => { ws.sr = was; }; });
const cave = O.seaCave(), [HX, HY] = Cave.hoards(cave)[0];
const chest = opened => paint((g, x, y) => { g.ctx.drawImage = () => {}; g.ctx.save(); g.ctx.beginPath(); g.ctx.rect(x - 34, y - 56, 68, 80); g.ctx.clip(); paintCave(g, cave, HX - x, HY - y + 20, 30, opened ? [0, 1, 2] : []); g.ctx.restore(); delete g.ctx.drawImage; });
const fishing = (kind, glint) => paint((g, x, y) => overOsseon(g, { x: 0, y: 0, work: { kind, x: 0, y: 0, wait: 40, glint } }, x - 30, y - 30));
// ---- the rooms
const room = (name, kind, floor = 0, ray = false) => [name, inside('Osseon', { x: X + 480, y: Y + 270, house: { o: { x: X, y: Y }, look: 'bone', kind, floor, seed: 3, ray } }, X, Y - 50, [0, 50, 960, 540]), { k: 0.4 }];

const SAND = [48200, 38132], SHORE = [69868, 22724], SEA = [59200, 35600], GH = [25988, 24840], TM = [72768, 28056];
export default [
  ['ANIMALS', SAND, [animal('STRIDER', 'strider'), animal('STRIDER, LICKING SAND', 'strider', 0, true), animal('BEETLE', 'beetle'), animal('SHORE CRAB', 'crab'), animal('WADER', 'wader'), animal('WADER, FEEDING', 'wader', 0, true), animal('SKIMMER', 'skimmer', 74)]],
  ['RAYS', SEA, [['ACID RAY, TOWARDS', ray(Math.PI / 2), { n: 8, every: 6 }], ['ACID RAY, SIDEWAYS', ray(0), { n: 8, every: 6 }], ['ACID RAY, AWAY', ray(-Math.PI / 2), { n: 8, every: 6 }]]],
  ['THE SOULMAW', SAND, [
    ['SOULMAW SWARM', loose((g, x, y, c) => drawCloud(g, x, y, false, c)), { n: 6, every: 6 }], ['SOULMAW GATHERED', loose((g, x, y, c) => drawCloud(g, x, y, true, c)), { n: 6, every: 6 }],
    ['SOULMAW RING', loose((g, x, y, c) => drawRing(g, x, y, c)), { n: 6, every: 6 }], ['SOULMAW CHARGING', loose((g, x, y, c) => drawLine(g, x, y, 1, 0, c)), { n: 6, every: 6 }],
    ['MAW SHARD, BURST', loose((g, x, y, c) => drawShard(g, x, y + 80, 3, 1, c))], ['SOULMAW, SPENT', loose((g, x, y, c) => drawSpent(g, x, y + 60, 60, c))], ['SOULMAW, DYING', loose((g, x, y) => drawBurstApart(g, x, y + 40, 40, 900))],
    ['BONE WALL', maw(RX, RY + O.ARENA, [-70, -110, 140, 130], { state: 'chase' })], ['BONE SPINES', maw(RX + 190, RY, [-90, -90, 180, 120], { state: 'attack', attack: 'spines', mx: RX, my: RY, marks: [0], t: 98 })],
    ['SOUL FIRE', maw(SQX, SQY + 40, [-60, -150, 120, 170], { state: 'attack', attack: 'fire', t: 106 })], ['SOUL WAVE', maw(RX, RY + 220, [-110, -70, 220, 100], { state: 'attack', attack: 'wave', t: 206, marks: [[RX, RY, 0, 1]] })],
    ['BURST WARNING', maw(RX, RY + 90, [-100, -200, 200, 220], { state: 'attack', attack: 'burst', marks: [RX, RY], t: 80 })], ['SHADOW OVERHEAD', maw(RX, RY + 100, [-110, -220, 220, 240], { state: 'shadow', sx: RX, sy: RY, t: 45 })],
    ['CHARGE WARNING', maw(RX + 170, RY + 40, [-150, -90, 300, 100], { state: 'attack', attack: 'charge', marks: [RX, RY, 1, 0], t: 50 })],
  ]],
  ['CAPTAIN INKBEARD', SEA, [
    ['CAPTAIN INKBEARD', f => captain(f, 1), { d: 1, n: 4, every: 7 }], ['INKBEARD, STUNNED', f => captain(f, 0), { d: 1, n: 4, every: 7 }], ['INKBEARD, FURIOUS', f => captain(f, 2), { d: 1, n: 4, every: 7 }],
    ['ARM RAISED', tide([-150, -330, 300, 370], { arms: [[X, Y, 0, 40]] }), { n: 4, every: 8 }], ['ARM SLAMMED', tide([-60, -90, 450, 140], { arms: [[X, Y, 0, 70]] })],
    ['GREAT CLAW', tide([-190, -200, 380, 250], { state: 'whirl', t: 100, cx: X, cy: Y - 80 }), { n: 6, every: 8 }], ['CANNON SHOT', tide([-90, -310, 180, 380], { balls: [[X, Y, 36, 72]], gun: [X, Y + 30] })],
    ['INK POOL', tide([-110, -110, 220, 220], { pools: [[X, Y, 200]] }, X, Y + 80)], ['CHAIN AND ANCHORS', tide([-270, -160, 540, 210], { chains: [[X, Y, Math.PI / 2, 60]] }, X, Y + 40)],
    ['POWDER KEG, LIT', tide([-40, -60, 80, 100], { kegs: [[X, Y, 20]] }, X, Y + 24)], ['KEG BLAST', tide([-250, -500, 500, 510], { kegs: [[X, Y, 70]] }, X, Y + 240)],
    ['FLOATING BARREL', tide([-40, -40, 80, 80], { state: 'whirl', t: 100, cx: X, cy: Y, junk: [[300, 0, 0, 0]] }, X + 300, Y + 30)], ['SNAPPED SPAR', tide([-55, -55, 110, 100], { state: 'whirl', t: 100, cx: X, cy: Y, junk: [[300, 0, 0, 1]] }, X + 300, Y + 40)], ['BROKEN CRATE', tide([-40, -40, 80, 80], { state: 'whirl', t: 100, cx: X, cy: Y, junk: [[300, 0, 0, 2]] }, X + 300, Y + 30)],
    ['HIS PARROT', tide([-80, -130, 160, 150], { state: 'parrot', bird: { x: X, y: Y } }, X, Y + 5), { n: 2, every: 6 }], ['THE CANNON', tide([-70, -70, 140, 150], { state: 'surface', t: 1, task: 'gun', gun: [X, Y], x: X, y: Y - 2000, fuse: 0 }, X, Y + 40)],
    ['THE TIDE ORB', paint((g, x, y) => drawDrop(g, [X, Y], X - x, Y - y + 40, 0))],
  ]],
  ['BONES AND ROCKS', SAND, [...pair('GIANT RIBS', 'ribs'), ...pair('GIANT SKULL', 'skull'), ...pair('GIANT SPINE', 'spine'), ...pair('THIGH BONE', 'femur'), ...pair('SEA SHELL', 'conch'), ...pair('TEAL STONES', 'stones')]],
  ['TREES AND PLANTS', SHORE, [...pair('BONE TREE', 'tree'), ...pair('BONE PALM', 'palm'), ...pair('CORAL', 'coral'), ...pair('REEDS', 'reeds'), ...pair('DRY TUFT', 'tuft'), ...[0, 1].map(v => [`SOUL WISP ${v + 1}`, bone('wisp', v), { n: 4, every: 12 }])]],
  ['LACUNARI', SAND, [
    ...[0, 1, 2, 4, 6].map((t, i) => lac(`LACUNARI ${i + 1}`, t)), lacSide('LACUNARI, FROM SIDE', 0, 2), lacSide('LACUNARI, FROM BEHIND', 0, 1), lac('WARDEN YSOL', 0, [200, 144, 48]),
    walker('PIER KEEPER', 'lacuraniwalkdown'), walker('RAY CENTER CLERK', 'lacuranicarverwalkdown'),
  ]],
  ['RAYFOLK', SEA, [...Array.from({ length: 6 }, (_, i) => rider(`RAYFOLK ${i + 1}`, i)), rider('RAYFOLK, FROM SIDE', 0, 3), rider('RAYFOLK, FROM BEHIND', 0, 1)]],
  ['GLOAMHOLD HOUSES', GH, [hood('PEAKED HOUSE', 0), hood('ROUND HUT', 1), hood('TOOTHED TOWER', 2), hood('LONG HOUSE', 3), hood('AWNING HOUSE', 4), hood('TWO ROOF HOUSE', 5), hood('CAP HOUSE', 6), hood('STACKED HOUSE 1', 7), hood('STACKED HOUSE 2', 8), hood('PEAKED HOUSE, BACK', 0, 1), hood('LONG HOUSE, SIDE DOOR', 3, 2)]],
  ['GLOAMHOLD HALLS', GH, [civic(GLOAM, 'TOWN HALL', 'hall'), civic(GLOAM, 'THE CHAPEL', 'chapel'), civic(GLOAM, 'THE SCHOOL', 'school'), civic(GLOAM, 'THE LIBRARY', 'library'), civic(GLOAM, 'THE TAVERN', 'tavern'), civic(GLOAM, 'THE BATHHOUSE', 'bath'), civic(GLOAM, 'BELL TRIAL', 'trial'), civic(GLOAM, 'TRADER', 'shop'), civic(GLOAM, 'REST HOUSE', 'rest')]],
  ['TEALMERE HOUSES', TM, [stilt('POINTED STILT HOUSE', 0), stilt('DOMED STILT HOUSE', 1), stilt('RAILED FLAT HOUSE', 2), stilt('SLOPE ROOF HOUSE', 3), stilt('LOW WIDE HOUSE', 4), stilt('TOP ROOM HOUSE', 5), stilt('STILT SHOP', 0, true), stilt('DOMED STILT SHOP', 1, true)]],
  ['TEALMERE HALLS', TM, [civic(TEAL, 'NET HOUSE', 'hall'), civic(TEAL, 'EBB SHRINE', 'chapel'), civic(TEAL, 'THE LIGHTHOUSE', 'school'), civic(TEAL, 'THE DRY ROOM', 'library'), civic(TEAL, 'EEL AND OAR', 'tavern'), civic(TEAL, 'TIDE TRIAL', 'trial'), civic(TEAL, 'SALT TRADER', 'shop'), civic(TEAL, 'THE HAMMOCKS', 'rest')]],
  ['SOULREACH HOUSES', SAND, [...[0, 1, 2, 3, 4, 5].map(i => soul(`SOUL COTTAGE ${i + 1}`, 185, 151, i * 7)), ...[0, 1, 2, 3].map(i => soul(`SOUL HOUSE ${i + 1}`, 212, 173, i * 9)), ...[0, 1].map(i => soul(`SOUL TALL HOUSE ${i + 1}`, 280, 229, i * 5)), ...[0, 1].map(i => soul(`SOUL LONG HOUSE ${i + 1}`, 520, 270, i * 4))]],
  ['SOULREACH HALLS', SAND, [soul('SOUL SMALL YARD', 300, 300, 0), soul('SOUL GREAT YARD', 480, 480, 0), soul('SOUL GREAT YARD 2', 480, 480, 1), soul('SOUL HALL', 480, 297, 0), soul('SOUL HALL 2', 480, 297, 1), soul('SOUL GREAT HALL', 900, 468, 0), ['RAY CENTER', () => rayPicture(), { d: 4 }]]],
  ['TOWN THINGS', SAND, [
    ['GLOAMHOLD LAMP', lamp(GLOAM)], ['TEALMERE LAMP', lamp(TEAL)], ['GLOAMHOLD SIGN STONE', stone(GLOAM)], ['TEALMERE SIGN STONE', stone(TEAL)],
    ['EXCHANGE SIGN', f => art('osseon/sign', 12, f)(), { d: 1, n: 12, every: 8 }], ['SOUL BRAZIER, COLD', brazier(0)], ['SOUL BRAZIER, LIT', brazier(1), { n: 6, every: 6 }],
    ['WARD LAMP', at(P.ward[0] - 320, P.ward[1] - 170, 'ward-320-170')], ['SOULMAW ARENA FLOOR', flatArt('osseon/bonering'), { d: 1 }],
  ]],
  ['DOCKS AND SEA', SEA, [
    ['DOCK, FAR END', deck], ['ROWING BOAT', dock('dock boat', 25, 38)], ['DOCK CRATE', dock('dock crate', 15, 15)], ['DOCK BARREL', dock('dock barrel', 13, 15)], ['ROPE COIL', dock('dock coil', 13, 9)], ['DOCK LAMP POST', f => { const c = dock('dock lamp', 15, 26)(), k = Object.assign(document.createElement('canvas'), { width: c.width, height: c.height }), x = k.getContext('2d'); x.drawImage(c, 0, 0); x.fillStyle = f % 2 ? '#ffb84a' : '#ffd97a'; x.fillRect(10, 8, 3, 4); x.fillStyle = '#fff4c8'; x.fillRect(11, 9 + (f % 2), 1, 2); return k; }, { n: 2, every: 14 }],
    ['SEA CAVE WALL', boxed(-260, -380, 520, 390, (g, x, y) => paintCave(g, cave, cave.x - x, cave.y - 760 - y + 190, 0, []))], ['SEA CHEST, SHUT', chest(false)], ['SEA CHEST, OPEN', chest(true)],
    ['FISHING LINE', fishing('cast', 0)], ['SIFTING RING', fishing('sift', 0)],
  ]],
  ['INSIDE THE HOUSES', null, [
    room('HOME', 'home'), room('LOFT, BELOW', 'loft'), room('LOFT, ABOVE', 'loft', 1), room('INN', 'inn'), room('INN, ABOVE', 'inn', 1), room('LIBRARY', 'library'), room('LIBRARY, ABOVE', 'library', 1), room('SMITHY', 'smithy'),
    room('SHOP', 'shop'), room('CHAPEL', 'chapel'), room('SCHOOL', 'school'), room('MEETING HALL', 'hall'), room('MEETING HALL, ABOVE', 'hall', 1), room('BATH HOUSE', 'bath'), room('HALL OF TRIALS', 'trial'),
    room('TEALMERE INN', 'inn', 0, true), room('TEALMERE SHOP', 'shop', 0, true), room('TEALMERE CHAPEL', 'chapel', 0, true),
  ]],
  ['THINGS TO FIND', null, [['SOUL GLASS', 'soul_glass'], ['SOUL EMBER', 'soul_ember'], ['SOUL CAP', 'soul_cap'], ['ACID PEARL', 'acid_pearl'], ['FEN CORAL', 'fen_coral'], ['LURE BULB', 'lure_bulb'], ['TIDE CONCH', 'tide_conch'], ['TIDE ORB', 'tide_orb'], ['TIDE PASS', 'tide_pass'], ['SOUL CRESCENT', 'soul_crescent'], ['ECLIPSE STONE', 'eclipse_stone']].map(([name, id]) => [name, item(`sample_${id}`), { d: 3 }])],
];
