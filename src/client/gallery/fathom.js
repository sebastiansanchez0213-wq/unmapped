// Every piece of Fathom, for the Test world's hall (kit.js says how such a list is written).

import * as F from '../../sim/fathom.js';
import { house } from '../fathomhouse.js';
import { wild, lure, beacon, fallen, bridge } from '../fathomwild.js';
import * as P from '../fathomfolk.js';
import * as S from '../fathomsea.js';
import * as Fl from '../fathomflow.js';
import * as Bs from '../fathombossart.js';
import * as Rm from '../fathomroomart.js';
import * as Fo from '../fathomfoeart.js';
import * as Tn from '../fathomtown.js';
import { artFathom } from '../fathomart.js';
import { stateOf } from '../../sim/testworld.js';
import { paint, inside, item, many } from './kit.js';

const L = F.Lay, R = F.Rooms, FEET = L.FEET, flo = Math.floor;
const SAND = [2120, 7340], ROAD = [3896, 4276], KELP = [4900, 1700], DARK = [12500, 5600]; // calm pieces of the ground
const ws = () => stateOf('Fathom');
// the game draws what only stands about a shade darker than what matters (fathomart.js)
const NEAR = { lamp: 0, clam: 0, shrine: 0.35, netstair: 0.3, stall: 0.3, rocketshell: 0.1, tooth: 0.2, skull: 0.2, boulder: 0.35, ribcage: 0.3, arch: 0.24, tall: 0.42 };
const w = (k, v = 0, f = 0) => { const p = wild(k, v, f), b = NEAR[k] ?? 0.5; return b ? S.back(p, b) : p; };
const W = (name, k, v = 0, n = 1, every = 26) => [name, f => w(k, v, f), { d: 4, n, every }];
const Ws = (name, k, count, n = 1) => Array.from({ length: count }, (_, v) => W(count > 1 ? `${name} ${v + 1}` : name, k, v, n));
const pic = how => f => how(f);
const still = (name, how, o = {}) => [name, pic(how), { d: 4, ...o }];

// ---- the people
const body = (k, go) => f => Fl.hang({ k, n: 0 }, f * (go ? 4.5 : 9) + 0.1, !!go).pic;
const who = (name, k, go = 0) => [name, body(k, go), { d: 3, n: 8, every: go ? 5 : 9, air: 14 }];
const talking = (name, k) => [name, f => { const h = Fl.hang({ k, n: 0 }, f * 9 + 0.1, false, f % 6), c = document.createElement('canvas'); c.width = h.pic.width; c.height = h.pic.height; const x = c.getContext('2d'); x.drawImage(h.pic, 0, 0); x.drawImage(h.lit, 0, 0); return c; }, { d: 3, n: 6, every: 7, air: 14 }];

// ---- what hunts
const foe = (name, k, s, o = {}, n = 2, every = 14, more = {}) => [name, paint((g, x, y, f) => {
  const a = { k, key: 'g', x: x, y: y - FEET, s, t: 30, a: 0, face: 1, len: 0, hp: 90, wide: 52, ...o };
  const list = [], state = { foes: { g: a }, step: 0, t: 900 + f * every };
  Fo.draw(g.ctx, state, 0, 0, 900 + f * every, (d, draw) => list.push({ d, draw })); list.forEach(q => q.draw());
}), { n, every, ...more }];
const lying = (name, list, o) => [name, paint((g, x, y, f) => { const q = []; Fo.draw(g.ctx, { foes: {}, step: 0, t: 40 + f * 8, ...list(x, y) }, 0, 0, 40 + f * 8, (d, draw) => q.push(draw)); q.forEach(d => d()); }), o];
const beam = ['KEEPER, ITS BEAM', paint((g, x, y, f) => { const k = { k: 'keeper', key: 'g', x: x - 240, y: y - 60, s: 'beam', t: 60, a: 0, face: 1, hp: 84 }; Fo.over(g, { minis: { keeper: { ...k, done: false }, eater: { k: 'eater', done: true } }, foes: {}, step: 0, t: 900 + f * 6 }, { x: -1e6, y: -1e6, fa: {}, hover: { on: true } }, 0, 0, 900 + f * 6); }), { n: 4, every: 6, air: 30 }];

// ---- the false light
const RING = () => wild('tooth', 0);
const own = k => () => Bs.sheet()[k]();
const stalk = f => { const p = lure(f), c = document.createElement('canvas'); c.width = 52; c.height = 62; c.getContext('2d').drawImage(p, 20, 8, 52, 62, 0, 0, 52, 62); return c; };
const strand = ['A GOLD STRING', paint((g, x, y, f) => { for (let i = 0; i < 260; i += 4) { const X = Math.round((x + Math.sin(i / 26 + f) * 3) / 4) * 4; g.ctx.fillStyle = (i + f * 12) % 120 < 16 ? '#fff8d0' : '#f0b840'; g.ctx.fillRect(X, y - i - 4, 4, 4); } }), { n: 6, every: 8 }];

const freight = k => paint((g, x, y) => { const p = L.STREAMS[6].p, [a, b] = L.along(p, k * 330), c = g.ctx; c.save(); c.beginPath(); c.rect(x - 40, y - 130, 80, 130); c.clip(); Tn.cargo(c, ws(), Math.round(a - x), Math.round(b - y + 60), 0, () => {}); c.restore(); });

// ---- what stands on the planet itself, picked out by the line it stands on
const stands = (wy, camx, camy, set = null, wx = null, half = 200) => paint((g, x, y, f) => {
  const state = { ...ws(), ...(set ?? {}) }, cx = Math.round(camx - x), cy = Math.round(camy - y), t = 900 + f * 10; state.t = t;
  const c = g.ctx; c.save(); if (wx !== null) { c.beginPath(); c.rect(wx - cx - half, -520, half * 2, 1500); c.clip(); }
  artFathom.standing(g, state, cx, cy, t, { id: 'nobody', x: -1e6, y: -1e6, area: 'planet', keys: {} }, { touches: () => false, out: (a, b) => ({ x: a, y: b }) }, { players: {} }).filter(o => Math.abs(o.y - (wy - FEET)) < 0.5).forEach(o => o.draw()); c.restore();
});
/** What a part of the game adds on the line wy. */
const moving = (wx, wy, draw) => paint((g, x, y, f) => { const q = []; draw(g.ctx, Math.round(wx - x), Math.round(wy - y), 900 + f * 10, (d, fn) => q.push({ d, fn }), f); q.sort((a, b) => a.d - b.d).forEach(o => o.fn()); });

// ---- the buildings
const h = (id, name) => { const q = L.HOUSES.find(o => (o.id ?? 'market') === id); return [name, () => S.back(house(q.k, q.d, q.v), 0.08), { d: 4 }]; };
const BOARD = () => { const seen = new Set(); return L.SIGNS.filter(s => { const k = `${s.pic}${s.d ?? 2}${s.way ?? 0}`; return !seen.has(k) && seen.add(k); }); };
const sign = (name, i) => [name, paint((g, x, y) => { const s = L.SIGNS[i]; const q = []; const c = g.ctx; c.save(); c.beginPath(); c.rect(x - 60, y - 160, 120, 162); c.clip(); artFathom.standing(g, ws(), Math.round(s.x - x), Math.round(s.y - y), 900, { x: -1e6, y: -1e6, keys: {} }, null, { players: {} }).filter(o => o.y === s.y - FEET).forEach(o => o.draw()); c.restore(); })];
const signAt = pic => L.SIGNS.findIndex(s => s.pic === pic && !s.way);
const arrow = way => L.SIGNS.findIndex(s => s.way === way);

// ---- water on the move
const stream = L.STREAMS[0];
const current = ['STREAM OVER THE ROOFS', paint((g, x, y, f) => { const [wx, wy] = L.along(stream.p, 900), c = g.ctx, cx = Math.round(wx - x), cy = Math.round(wy - y + 140 - FEET); c.save(); c.beginPath(); c.rect(x - 200, y - 270, 400, 270); c.clip(); Fl.streams(c, ws(), cx, cy, 900 + f * 4); c.restore(); }), { n: 6, every: 5 }];
/** A ground current lies flat in the floor's own painting: what is there with it and not without it. */
const ground = ['CURRENT ON THE SAND', paint((g, x, y, f) => {
  const fl = L.FLOWS[0], [wx, wy] = L.along(fl.p, Math.min(300, L.lengths(fl.p).at(-1) / 2)), cx = Math.round(wx - 480), cy = Math.round(wy - 320), t = 900 + f * 4;
  const shot = () => { const c = Object.assign(document.createElement('canvas'), { width: 960, height: 640 }), q = c.getContext('2d', { willReadFrequently: true }); artFathom.paint({ ctx: q, shadowed() {} }, { ...ws(), t, gates: [true, true, true] }, cx, cy, t, null); return q.getImageData(0, 0, 960, 640); };
  const a = shot(), keep = L.FLOWS.splice(0, L.FLOWS.length); let b; try { b = shot(); } finally { L.FLOWS.push(...keep); }
  const u = new Uint32Array(a.data.buffer), v = new Uint32Array(b.data.buffer); for (let i = 0; i < u.length; i++) if (u[i] === v[i] || Math.abs(i % 960 - 480) > 170 || Math.abs(flo(i / 960) - 320) > 120) u[i] = 0;
  const c = Object.assign(document.createElement('canvas'), { width: 960, height: 640 }); c.getContext('2d').putImageData(a, 0, 0); g.ctx.drawImage(c, x - 480, y - 440);
}), { n: 6, every: 4 }];
const race = ['THE RACE, FAST WATER', paint((g, x, y, f) => { const c = g.ctx; c.save(); c.beginPath(); c.rect(x - 200, y - 260, 400, 260); c.clip(); Fl.walls(c, ws(), Math.round(7000 - x), Math.round(3420 - y + 130), 900 + f * 3); c.restore(); }), { n: 6, every: 4 }];
const cold = ['COLD WIND OF THE TRENCH', paint((g, x, y, f) => { const c = g.ctx; c.save(); c.beginPath(); c.rect(x - 200, y - 240, 400, 240); c.clip(); Fl.walls(c, { ...ws(), step: 0 }, Math.round(L.trenchW(5200) - x), Math.round(5200 - y + 120), 900 + f * 3); c.restore(); }), { n: 6, every: 4 }];
const school = (name, k) => [name, paint((g, x, y, f) => { for (let i = 0; i < 11; i++) { const a = (i * 37) % 100 / 100, b = (i * 61) % 100 / 100, c = P.fish(k, (f + i) % 2); g.ctx.imageSmoothingEnabled = false; g.ctx.drawImage(c, Math.round((x - 90 + a * 170 + Math.sin(f / 2 + i) * 6) / 4) * 4, Math.round((y - 110 + b * 90) / 4) * 4, c.width * 4, c.height * 4); } }), { n: 8, every: 9, air: 40 }];

// ---- the rooms
const room = (name, k) => { const r = R.ROOMS[k], m = Rm.middle(k), cx = Math.round(m.x - 480), cy = Math.round(m.y - 320), top = r.y - 190 - cy;
  const how = inside('Fathom', { x: r.cx, y: r.y + r.h - 60 }, cx, cy, [r.x - 24 - cx, top, r.w + 48, r.h + 214]);
  return [name, f => { for (let i = 0; i < 40; i++) Rm.ready(k, 20); const c = how(f); if (c) { c.fx = c.width >> 1; c.fy = c.height; } return c; }, { k: 0.4 }]; };
const mouth = ['THE MOUTH, INSIDE', f => { const A = F.Boss?.ARENA ?? { x: 19000, y: 7600 }; for (let i = 0; i < 20; i++) Bs.ready(30); const state = { ...ws(), t: 900 + f * 10, fight: null }, c = Object.assign(document.createElement('canvas'), { width: 960, height: 640 }), x = c.getContext('2d'), cx = A.x - 480, cy = A.y - 328; Bs.paint(x, state, cx, cy, state.t); Bs.standing(x, state, cx, cy, state.t).sort((a, b) => a.y - b.y).forEach(o => o.draw()); c.fx = 480; c.fy = 640; return c; }, { k: 0.4 }];

// ---- what can be picked up
const shells = R.SHELF.map((_, i) => [`NAME SHELL ${i + 1}`, () => Rm.shellPic(i), { d: 3 }]);

export default [
  ['THE MURRIN, NAMED', ROAD, [
    who('OLLO', 'ollo'), who('GLIM', 'glim'), who('GLIM, LOST AND DIM', 'glim2'), who('WEFT', 'weft'), who('GRANNY PLEAT', 'granny'), who('MOSS', 'moss'), who('THE WARDEN', 'warden'), who('THE COPYIST', 'copyist'), who('FLAT', 'flat'), who('THE TEACHER', 'teacher'),
    who('THE HEALER', 'healer'), who('THE LANDLORD', 'landlord'), who('THE SLEEPER', 'sleeper'), ...[0, 1, 2, 3].map(i => who(`PUPIL ${i + 1}`, `pupil${i}`)), who('THE ONE IN THE WALL', 'hatch'),
  ]],
  ['SINGERS AND TOWNSFOLK', ROAD, [
    ...[0, 1, 2, 3, 4].map(i => talking(`SINGER ${i + 1}`, `voice${i}`)),
    ...['m0', 'm6', 'm1', 'm10', 'm2', 'm7', 'm3', 'm9', 'm4', 'm12', 'm5', 'm11'].map((k, i) => who(`TOWNSFOLK ${i + 1}`, k)),
    who('TOWNSFOLK, SWIMMING', 'm8', 1), talking('TOWNSFOLK, TALKING', 'm13'),
  ]],
  ['FISH AND SMALL LIGHTS', SAND, [
    ...[0, 1, 2, 3].map(k => [`LITTLE FISH ${k + 1}`, f => P.fish(k, f), { d: 4, n: 2, every: 9, air: 40 }]), school('SHOAL 1', 0), school('SHOAL 2', 2),
    ['LAMPLING', f => P.lampling(f), { d: 3, n: 2, every: 9, air: 30 }], still('PAIR OF BEADS', () => wild('ember', 0, 0), {}), ['FREIGHT, BUD', freight(0), {}], ['FREIGHT, BOTTLE', freight(1), {}], ['FREIGHT, LAMP', freight(2), {}],
  ].filter(p => p[0] !== 'PAIR OF BEADS')],
  ['THE THREADER AND LID', SAND, [
    foe('THREADER, IN ITS HOLE', 'eel', 'idle'), foe('THREADER, PEEKING', 'eel', 'peek', { len: 34, t: 30 }), foe('THREADER, STRUCK OUT', 'eel', 'out', { len: 300 }, 4, 7), foe('THREADER, STUCK', 'eel', 'stuck', { len: 200 }, 4, 7),
    foe('THE LID, ASLEEP', 'lid', 'idle'), foe('THE LID, SHAKING', 'lid', 'shake', {}, 2, 2), foe('THE LID, SNAPPING', 'lid', 'snap', { t: 20 }), foe('THE LID, GAPING', 'lid', 'gape'),
  ]],
  ['THE DEAF ONE, GLASS', SAND, [
    foe('THE DEAF ONE', 'deaf', 'idle', { ear: 1 }, 2, 9), foe('DEAF ONE, ARM UP', 'deaf', 'raise', { t: 30 }), foe('DEAF ONE, SLAMMING', 'deaf', 'slam', { t: 4 }),
    foe('THE GLASS', 'glass', 'idle', {}, 6, 6, { air: 20 }), foe('GLASS, POINTING', 'glass', 'point', { a: 0, t: 30 }, 4, 6, { air: 20 }), foe('GLASS, SPREAD OPEN', 'glass', 'loose', { wide: 96 }, 6, 6, { air: 20 }),
    lying('PEARL IT LEAVES', (x, y) => ({ pearls: [{ x, y: y - FEET - 20 }] }), { n: 4, every: 8 }), lying('BURST, WHEN IT DIES', (x, y) => ({ t: 58, gone: [{ x, y: y - 60, t: 40 }] }), {}),
  ]],
  ['THE LAMP-EATER', SAND, [
    foe('LAMP-EATER', 'eater', 'idle', {}, 2, 14), foe('LAMP-EATER, SUCKING', 'eater', 'suck', {}, 4, 6), foe('LAMP-EATER, SOFT', 'eater', 'dizzy', {}, 4, 7), foe('LAMP-EATER, BURSTING', 'eater', 'burst', { t: 40 }, 1, 14),
    lying('ITS INK', (x, y) => ({ ink: [{ x, y: y - 34 }] }), {}),
  ]],
  ['THE OLD KEEPER', KELP, [
    foe('KEEPER, ITS TOWER', 'keeper', 'idle'), foe('KEEPER, COME OUT', 'keeper', 'wake', { t: 10 }, 4, 6), foe('KEEPER, LAMP LIT', 'keeper', 'beam', {}, 2, 20), foe('KEEPER, LAMP OUT', 'keeper', 'dark', {}, 2, 20), beam,
  ]],
  ['THE FALSE LIGHT', DARK, [
    ['THE FALSE LIGHT', paint((g, x, y, f) => { const q = [], c = g.ctx; artFathom.standing(g, { ...ws(), won: false, show: null, t: 900 + f * 16 }, Math.round(L.LIGHT.x - x), Math.round(L.LIGHT.y - y), 900 + f * 16, { x: -1e6, y: -1e6, keys: {} }, null, { players: {} }).filter(o => o.y === L.LIGHT.y - FEET).forEach(o => o.draw()); }), { n: 2, every: 16 }],
    ['FALSE LIGHT, OPENING', paint((g, x, y, f) => { const t = 900 + f * 8; artFathom.standing(g, { ...ws(), won: false, show: { k: 'open', t: 110 + f * 12 }, t }, Math.round(L.LIGHT.x - x), Math.round(L.LIGHT.y - y), t, { x: -1e6, y: -1e6, keys: {} }, null, { players: {} }).filter(o => Math.abs(o.y - L.LIGHT.y) < 420 && !F.walkers(ws()).some(q => Math.abs(q.y - FEET - o.y) < 0.5)).sort((a, b) => a.y - b.y).forEach(o => o.draw()); }), { n: 4, every: 14 }],
    ['ITS LAMP ROOM', stalk, { d: 4, n: 2, every: 10, air: 40 }], still('ITS UPPER JAW', own('jaw')), still('ITS TOOTH', () => w('tooth', 0)), still('BROKEN TOOTH 1', own('stump0')), still('BROKEN TOOTH 2', own('stump1')), still('BROKEN TOOTH 3', own('stump2')),
    still('FALSE LAMP, LIT', own('lamp1')), still('FALSE LAMP, OUT', own('lamp0')), strand, still('THE FALSE LIGHT, CALM', own('face')),
  ]],
  ['KELP AND SEA GRASS', KELP, [...Ws('KELP', 'kelp', 4, 4), ...Ws('TALL KELP', 'tall', 4, 2), ...Ws('SEA GRASS', 'grass', 3, 4), ...Ws('WEED TUFT', 'weed', 3), ...Ws('SEA PEN', 'pen', 4, 2)]],
  ['CORALS', SAND, [...Ws('STAG CORAL', 'staghorn', 4), ...Ws('FAN WEED', 'fanweed', 4), ...Ws('TUBE CORAL', 'tubes', 4), ...Ws('BRAIN CORAL', 'brain', 4), ...Ws('ANEMONE', 'anemone', 4, 2), ...Ws('SHELF CORAL', 'shelf', 4), ...Ws('BARREL SPONGE', 'barrel', 4)]],
  ['ROCKS AND BONES', SAND, [...Ws('ROCK', 'rock', 4), ...Ws('BOULDER', 'boulder', 4), ...Ws('BLACK POSTS', 'posts', 4), ...Ws('CHIMNEY', 'vent', 4, 2), ...Ws('GIANT TOOTH', 'tooth', 4), ...Ws('BACKBONE PIECE', 'vertebra', 3), W('GREAT SKULL', 'skull'), W('GREAT RIBCAGE', 'ribcage'), W('BONE ARCH', 'arch'), W('BONE ARCH, BROKEN', 'arch', 1)]],
  ['SHELLS AND CHIMNEYS', SAND, [
    ...Ws('CLAM', 'clam', 4, 2), W('GREAT SHELL, SHUT', 'gate', 0), ['GREAT SHELL, TURNING', f => w('gate', 0, 1), { d: 4 }], ['GREAT SHELL, OPEN', f => w('gate', 0, 2), { d: 4 }],
    ...[0, 1, 2].map(s => still(['CHIMNEY MOUTH, COOL', 'CHIMNEY MOUTH, WARM', 'CHIMNEY MOUTH, BLOWING'][s], () => S.mouth(s))),
    ['CHIMNEY BURST', paint((g, x, y, f) => { const v = L.VENTS[0], t = L.BLOW + 14 + f * 2 - v.ph; artFathom.standing(g, { ...ws(), t }, Math.round(v.x - x), Math.round(v.y - y), t, { x: -1e6, y: -1e6, keys: {} }, null, { players: {} }).filter(o => o.y === v.y + 4 - FEET).forEach(o => o.draw()); }), { n: 5, every: 4 }],
  ]],
  ['HOUSES OF LULL', ROAD, [
    h('rib', "GRANNY PLEAT'S HOUSE"), h('ollo', "OLLO'S HOUSE"), h('baker', "CRUMB'S BUN HOUSE"), h('school', 'THE TIDE SCHOOL'), h('healer', "THE HEALER'S HOUSE"), h('empty', 'THE LEFT HOUSE'), h('whelk', 'NUMBER NINE, ROOMS'), h('market', 'THE LAMP MARKET'), h('buds', 'THE BUD HOUSE'),
    h('glim', "GLIM'S HOUSE"), h('glass', 'THE GLASS HOUSE'), h('store', 'THE BOTTLE STORE'),
  ]],
  ['THE GREAT HOUSES', ROAD, [
    h('hall', 'THE HALL OF NAMES'), h('works', 'THE LAMP WORKS'), h('lamp', 'THE STRING HOUSE'), h('last', 'THE LAST HOUSE'), h('loft', 'THE NET LOFT'), h('fire', 'THE FIRE HUT'),
    ['GREAT LIGHTHOUSE, DARK', stands(L.TOWER.y, L.TOWER.x, L.TOWER.y, { won: false, step: 0 }, L.TOWER.x)], ['GREAT LIGHTHOUSE, LIT', stands(L.TOWER.y, L.TOWER.x, L.TOWER.y, { won: true, step: 6 }, L.TOWER.x)],
    ['THE FAR BEACON', f => beacon(f), { d: 4, n: 2, every: 20 }], still('FALLEN LIGHTHOUSE', () => fallen()),
  ]],
  ['SIGNS AND LAMPS', ROAD, [
    ...['yarn', 'bed', 'bun', 'book', 'drop', 'plate', 'key', 'scale', 'bud', 'child', 'bottle', 'three', 'flame', 'lamp', 'string', 'eye', 'net', 'vent'].filter(p => signAt(p) >= 0).map(p => sign(`SIGN, ${{ three: 'THREE BOTTLES', child: 'CHILD', scale: 'SCALES', drop: 'DROP', plate: 'PLATE', string: 'STRING' }[p] ?? p.toUpperCase()}`, signAt(p))),
    sign('ARROW SIGN, RIGHT', arrow(1)), sign('ARROW SIGN, LEFT', arrow(-1)),
    ...Ws('STREET LAMP', 'lamp', 1), ['STREET LAMP, LIT', f => wild('lamp', 0, 0), { d: 4 }],
  ]],
  ['STREET THINGS', ROAD, [
    ...Ws('BASKETS', 'baskets', 3), ...Ws('URNS', 'urns', 3), ...Ws('CRATES', 'crates', 3), ...Ws('DRYING RACK', 'rack', 2), ...Ws('STALL', 'stall', 4), ...Ws('BENCH', 'bench', 1), ...Ws('STONE BED', 'bed', 3), W('SHRINE', 'shrine'), W('PLAIN SIGNPOST', 'sign'), W('NET STAIR', 'netstair'), W('SHELL ROCKET', 'rocketshell'),
  ]],
  ['BELLS, GATES, MACHINES', ROAD, [
    ...[0, 1, 2, 3, 4].map(i => [`SINGING BELL ${i + 1}`, f => w(`bell${i}`, 0, f), { d: 4, n: 2, every: 26 }]),
    still('TRENCH BRIDGE', () => bridge()), ['BARRED BRIDGE GATE', stands(5640, 9290, 5600, { step: 0 }, 9290, 80)],
    ['HOLE IN THE WALL', stands(L.HOLE.y - 30, L.HOLE.x, L.HOLE.y, { knock: false }, L.HOLE.x, 120)], ['HOLE, ANSWERING', stands(L.HOLE.y - 30, L.HOLE.x, L.HOLE.y, { knock: true }, L.HOLE.x, 120), { n: 4, every: 9 }],
    ['GOLD STRING ON PEGS', stands(5490, 8300, 5440, { won: false }, 8300, 250), { n: 4, every: 8 }], ['CHIMNEY FIRE', f => S.fire(f), { d: 4, n: 2, every: 8 }],
    ['STREAM HOOP', paint((g, x, y, f) => { const s = L.STOPS[0]; const c = g.ctx; c.save(); c.beginPath(); c.rect(x - 56, y - 184, 112, 186); c.clip(); artFathom.standing(g, { ...ws(), t: f * 8 }, Math.round(s.x - x), Math.round(s.y - y), f * 8, { x: -1e6, y: -1e6, keys: {} }, null, { players: {} }).filter(o => o.y === s.y - FEET).forEach(o => o.draw()); c.restore(); }), { n: 4, every: 8 }],
    ['BELLOWS PUMP', stands(4470, 6170, 4470, { step: 6 }, 6170 - 20, 100), { n: 4, every: 14 }],
    ['FREIGHT LIFT', paint((g, x, y, f) => { const q = L.HOUSES.find(o => o.id === 'works'), wx = q.x + q.hw - 8, wy = q.y, c = g.ctx; c.save(); c.beginPath(); c.rect(x - 90, -520, 250, 1500); c.clip(); artFathom.standing(g, { ...ws(), step: 6, t: f * 60 }, Math.round(wx - x), Math.round(wy - y), f * 60, { x: -1e6, y: -1e6, keys: {} }, null, { players: {} }).filter(o => o.y === wy + 3 - FEET).forEach(o => o.draw()); c.restore(); }), { n: 8, every: 10 }],
    ['LAMP CART', paint((g, x, y, f) => { const p = L.STREETS[0].p, t = f * 7, d = 3830 + (t * 0.7) % 1900, [wx, wy] = L.along(p, d); const c = g.ctx; c.save(); c.beginPath(); c.rect(x - 84, y - 140, 168, 180); c.clip(); artFathom.standing(g, { ...ws(), t }, Math.round(wx - x), Math.round(wy - y), t, { x: -1e6, y: -1e6, keys: {} }, null, { players: {} }).filter(o => Math.abs(o.y - (wy + 14 - FEET)) < 1).slice(0, 1).forEach(o => o.draw()); c.restore(); }), { n: 2, every: 7 }],
    ['SCHOOL SLATE BOARD', stands(4830, 4540, 4900, null, 4560, 100)],
    ...[0, 1, 2].map(v => [`KELP GLOW BUD ${v + 1}`, paint((g, x, y, f) => { const b = Tn.BUDS.find(q => q.v === v), q = []; Tn.buds(g.ctx, Math.round(b.x - x), Math.round(b.y - y), f * 46, (d, fn) => { if (d === b.y) q.push(fn); }); g.ctx.save(); g.ctx.beginPath(); g.ctx.rect(x - 56, y - 130, 112, 140); g.ctx.clip(); q.forEach(d => d()); g.ctx.restore(); }), { n: 2, every: 40 }]),
  ]],
  ['WATER ON THE MOVE', SAND, [current, ground, race, cold]],
  ['ROOMS OF LULL 1', null, [room('HALL OF NAMES, IN', 'hall'), room('SHELF OF SHELLS', 'hall2'), room('STRING HOUSE, IN', 'lamp'), room('THE LOOKOUT', 'lamp2'), room('TIDE SCHOOL, IN', 'school'), room("HEALER'S ROOM", 'healer'), room('NUMBER NINE, IN', 'whelk'), room('NUMBER NINE, UPSTAIRS', 'whelk2'), room("GRANNY PLEAT'S, IN", 'rib'), room("OLLO'S, IN", 'ollo')]],
  ['ROOMS OF LULL 2', null, [room("CRUMB'S, IN", 'baker'), room('THE LEFT HOUSE, IN', 'empty'), room('BUD HOUSE, IN', 'buds'), room("GLIM'S, IN", 'glim'), room('GLASS HOUSE, IN', 'glass'), room('BOTTLE STORE, IN', 'store'), room('LAMP WORKS, IN', 'works'), room('LAST HOUSE, IN', 'last'), room('FIRE HUT, IN', 'fire'), room('GREAT LIGHTHOUSE, IN', 'tower'), mouth]],
  ['THINGS TO FIND', null, shells],
];
