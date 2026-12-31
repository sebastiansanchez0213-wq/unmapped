// Every piece of Corona, for the Test world's hall (kit.js says how such a list is written).
// There is no boss and nothing has young. The only hunters are in the blood (RIMJAW and SIPHON).

import * as C from '../../sim/corona.js';
import * as M from '../../sim/coronamap.js';
import { growth, plant, pulse } from '../coronaplants.js';
import { giant } from '../coronagiants.js';
import { beast, plate, spark, swimmer } from '../coronabeasts.js';
import { snail, swarm, wayUp } from '../coronalifeart.js';
import { ground, windows } from '../coronaground.js';
import { paintCorona } from '../coronaart.js';
import { drawHelper } from '../helperart.js';
import { frame, centred, standing } from '../gameart.js';
import { stamp, hash } from '../dots.js';
import { stateOf } from '../../sim/testworld.js';
import { paint, item, many } from './kit.js';

// calm pieces of the four countries, and of the blood
const MUSCLE = [47112, 7951], VEIN = [57610, 8422], SCAR = [59239, 14074], BRUISE = [18695, 27105], BLOOD = (() => { for (const s of M.sewers.pieces) { const x = (s[0] + s[2]) / 2, y = (s[1] + s[3]) / 2; if (Math.abs(s[3] - s[1]) < Math.abs(s[2] - s[0]) * 0.12 && x > 3000 && x < M.MW - 3000 && !M.mouths.some(m => Math.hypot(m[0] - x, m[1] - y) < 2600) && Math.hypot(C.PACEMAKER[0] - x, C.PACEMAKER[1] - y) > 2600) return [Math.round(x), Math.round(y) + C.DY]; } return [62600, 67400]; })();
const D = { d: 4, low: 3 }; // growths and big things: 4 px a dot, three dots of room below the foot

// ---- the animals on the ground (sp as in sim/herd.js), 3 px a dot
const animal = (name, sp, n, every, more = () => ({}), o = {}) => [name, f => beast({ sp, x: 0, y: 0, anim: 0, hop: 0, ...more(f) }, f * every), { d: 3, low: 3, n, every, ...o }];
const wheel = (name, sp) => animal(name, sp, 4, 8, f => ({ x: f * 7 + 1 }));
const shellBeat = (name, beat, cut, n = 1) => [name, paint((g, x, y, f) => snail(g.ctx, x, y - 4, 0, 0, beat || f === 1, false, cut)), { n, every: 14 }];
const clotling = (name, moving) => [name, paint((g, x, y, f) => drawHelper(g.ctx, 'corona', x, y - 27, 'right', moving, moving ? f * 7 : f * 24)), { n: moving ? 4 : 2, every: moving ? 7 : 24 }];

// ---- the veinstrider: twenty plates, head first, in the colour of the country it is heading for
const strider = hue => paint((g, x, y, f) => {
  const Y = k => y - 100 + Math.sin(k / 130) * 46;
  for (let k = 19; k >= 0; k--) { const d = k * 44, a = Math.atan2(Y(d - 10) - Y(d + 10), 20); stamp(g.ctx, plate(k === 0 ? 0 : k === 19 ? 2 : 1, a, hue, (f + k) % 2), x + 420 - d, Y(d) + 78, 0, 0, 3); }
});

// ---- the marker over a growth that holds a piece you still need: the game draws it last, so everything else goes nowhere
const nowhere = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => ({ data: [], addColorStop() {} })), set: (o, k, v) => { o[k] = v; return true; } });
const marker = paint((g, x, y, f) => {
  const ws = { ...stateOf('Corona'), piece: [false, false, false, false], armor: false, herd: [], cut: {}, snails: {} };
  for (let gx = Math.floor(MUSCLE[0] / C.TG) - 30; gx < Math.floor(MUSCLE[0] / C.TG) + 30; gx++) {
    for (let gy = 8; gy < 24; gy++) {
      const it = C.growth(ws.up, 0, gx, gy);
      if (!it || it.kind > 3) continue;
      const only = { ...ws, piece: [0, 1, 2, 3].map(k => k !== it.kind) }, camX = Math.round(it.x) - 480, camY = Math.round(it.y) - 320;
      let drawn = false;
      const fake = { ctx: nowhere, label() {}, color: (...c) => g.color(...c), fill: (a, b, w, h) => { if (Math.abs(a + camX - it.x) < 30) { drawn = true; g.fill(a - 480 + x, b - 320 + y + 190, w, h); } } };
      paintCorona(fake, only, camX, camY, f * 8, null);
      if (drawn) return;
    }
  }
});

// ---- what lies flat in the ground: a ragged patch of it, cut out round a spot
const patch = (wx, wy, rx, ry, more) => paint((g, x, y, f) => {
  const c = g.ctx, camX = Math.round(wx - x), camY = Math.round(wy - y + ry);
  c.save(); c.beginPath();
  for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2, k = 1 + Math.sin(a * 5) * 0.04 + ((i * 37) % 11) / 160; c[i ? 'lineTo' : 'moveTo'](Math.round((x + Math.cos(a) * rx * k) / 4) * 4, Math.round((y - ry + Math.sin(a) * ry * k) / 4) * 4); }
  c.clip(); ground(c, camX, camY); more?.(c, camX, camY, f); c.restore();
});
const mouth = (name, kind) => { const m = M.mouths.find(q => q[2] === kind); return [name, patch(m[0], m[1], 220, 172)]; };
const pool = (() => { for (let y = 3000; y < 43000; y += 1500) for (let x = 3000; x < 66000; x += 1500) { const l = C.landmarksIn(x, y, x + 1500, y + 1500).find(q => q.k === 'pool'); if (l) return l; } })();
/** A spot on a vessel of one country: one with a window in it (`glass`), or with none near. Which have one is worked out as coronaground.js does. */
const glazed = (s, i) => Math.hypot(s[2] - s[0], s[3] - s[1]) > 330 && hash(i, 7, 101) < (M.biome(s[0], s[1]) === M.VEINS ? 0.6 : 0.14);
const onVessel = (country, glass) => {
  const list = M.vessels.pieces;
  for (let i = 0; i < list.length; i++) {
    const s = list[i], x = s[0] + (s[2] - s[0]) / 4, y = s[1] + (s[3] - s[1]) / 4;
    if (M.biome(x, y) !== country || Math.abs(s[3] - s[1]) > Math.abs(s[2] - s[0]) * 0.35 || glazed(s, i) !== !!glass) continue;
    const near = list.some((o, k) => k !== i && Math.hypot(o[0] + (o[2] - o[0]) / 4 - x, o[1] + (o[3] - o[1]) / 4 - y) < 450 && (Math.abs(k - i) > 3 || (!glass && glazed(o, k))));
    if (!near) return [x, y];
  }
  return [list[0][0], list[0][1]];
};
const vessel = (name, country) => { const [x, y] = onVessel(country); return [name, patch(x, y, 190, 150)]; };
const glassed = (() => { const [x, y] = onVessel(M.VEINS, true); return ['VESSEL WINDOW', patch(x, y, 190, 150, (c, cx, cy, f) => windows(c, cx, cy, f * 12)), { n: 6, every: 6 }]; })();

// ---- the big things, three of each
const big = (name, k) => many(name, 3, v => giant({ k, v }), D);
// ---- the growths
const tall = (name, kind) => many(name, 4, v => growth(kind, v, 0), D);
const low = (name, kind, n = 3) => many(name, n, v => growth(kind, v, 0), D);
const own = (name, b, kind, n = 3) => many(name, n, v => plant(b, kind, v), D);
const tree = (country, b) => [
  [`${country} PULSE TREE`, f => pulse(3, f, b, 0), { ...D, n: 2, every: 24 }], [`${country} TREE, 2 BULBS`, () => pulse(2, 0, b, 1), D],
  [`${country} TREE, 1 BULB`, () => pulse(1, 0, b, 0), D], [`${country} TREE, PICKED`, () => pulse(0, 0, b, 1), D],
];

// ---- in the blood
const swim = (name, type, every) => [name, f => swimmer(type, f), { d: 3, n: 2, every, air: 16 }];
const clot = v => [`CLOT ADRIFT ${v + 1}`, paint((g, x, y) => { const c = frame(`corona/plant6_${v}_5`, 1); if (c) centred(g, c, x, y - (c.naturalHeight || c.height) / 2); }), { air: 10 }];
const platelets = (name, deep) => [name, paint((g, x, y, f) => {
  const o = { id: `hall ${deep} ${f}`, x: 0, y: 0, coronaDeep: deep }, none = { ctx: nowhere, image() {}, drawImage() {} };
  for (let t = 0; t <= 60; t += 5) { try { swarm(none, o, x, y - 30, f * 61 + t); } catch { /* the first calls only move them */ } }
  swarm(g, o, x, y - 30, f * 61 + 60);
}), { n: 8, every: 6 }];

const FIND = [['PULSE BULB', 'pulse_bulb'], ['TUMOR LUMP', 'tumor_lump'], ['SAC FLUID', 'sac_fluid'], ['SUTURE THREAD', 'suture_thread'], ['BRUISE JELLY', 'bruise_jelly'], ['FAT CELL', 'fat_cell'], ['NODULE', 'nodule'],
  ['CLOT CHUNK', 'clot_chunk'], ['SCAB', 'scab'], ['BLISTER FLUID', 'blister_fluid'], ['CYST PEARL', 'cyst_pearl'], ['CILIA STRAND', 'cilia_strand'], ['ORRERY BULB', 'orrery_bulb'], ['FAN PEARL', 'fan_pearl'], ['GRISTLE PEARL', 'gristle_pearl'], ['SKITTERLEG LEG', 'skitterleg'], ['STALKCOIL BUD', 'stalkcoil'], ['PACEMAKER', 'pacemaker']];

export default [
  ['ANIMALS', MUSCLE, [wheel('RIBROLLER', 0), wheel('CRESTWHEEL', 3), animal('NEEDLEFIN', 4, 4, 7), shellBeat('HEARTSNAIL', false, false, 2), shellBeat('HEARTSNAIL, CUT', false, true)]],
  ['VEIN AND BRUISE BEASTS', MUSCLE, [
    animal('TWIN ORRERY', 6, 8, 9), animal('TWIN ORRERY, PICKED', 6, 8, 9, () => ({ done: true })), animal('LANTERN ORRERY', 10, 8, 9), animal('LANTERN, PICKED', 10, 8, 9, () => ({ done: true })),
    animal('IRISPOD, SHUT', 7, 1, 10), animal('IRISPOD, OPEN', 7, 1, 10, () => ({ anim: 1 })), animal('SKITTERLEG', 8, 2, 8, f => ({ anim: f })), animal('STALKCOIL', 9, 2, 10, f => ({ anim: f })),
    animal('SPIRAL SENTINEL, SHUT', 11, 1, 10), animal('SPIRAL SENTINEL, OPEN', 11, 1, 10, () => ({ anim: 1 })),
  ]],
  ['VEINSTRIDERS', MUSCLE, ['RED', 'VIOLET', 'PALE', 'OLIVE'].map((n, hue) => [`${n} VEINSTRIDER`, strider(hue), { n: 2, every: 5 }])],
  ['CLOTLINGS AND MARKERS', MUSCLE, [clotling('CLOTLING', false), clotling('CLOTLING, HOPPING', true), platelets('PLATELET SWARM', false), ['PIECE MARKER', marker, { n: 2, every: 8 }]]],

  ['MUSCLE BIG THINGS', MUSCLE, [...big('CUT MUSCLE STUMP', 'stump'), ...big('GRISTLE GATE', 'gate'), ...big('CORD KNOT', 'knot')]],
  ['MUSCLE PLANTS', MUSCLE, [...own('STRAP LEAVES', 0, 0), ...own('MUSCLE REEDS', 0, 1), ...own('BOUND BOULDER', 0, 2, 4), ...own('MUSCLE CUP', 0, 3)]],
  ['MUSCLE PICKINGS', MUSCLE, [...tall('TUMOR FIST', 0), ...low('NODULE CLUMP', 5), ...low('MUSCLE CILIA', 10, 1), ...tree('MUSCLE', 0)]],

  ['VEIN BIG THINGS', VEIN, [...big('LACE CROWN TREE', 'crown'), ...big('CUT PIPES', 'pipes'), ...big('VESSEL LOOP', 'loop')]],
  ['VEIN PLANTS', VEIN, [...own('LACE BUSH', 1, 0), ...own('BEAD STRINGS', 1, 1), ...own('VESSEL STUBS', 1, 2), ...own('BLUE COMB', 1, 3)]],
  ['VEIN PICKINGS', VEIN, [...tall('HANGING SACS', 1), ...low('CLOT SLABS', 6), ['VEIN CILIA', () => growth(10, 0, 1), D], ...tree('VEIN', 1)]],

  ['SCAR BIG THINGS', SCAR, [...big('SCAR MESA', 'mesa'), ...big('LEFT NEEDLE', 'needle'), ...big('ROLLED SKIN', 'bale')]],
  ['SCAR PLANTS', SCAR, [...own('SCAR SLAB', 2, 0, 4), ...own('SCAR BRISTLES', 2, 1), ...own('SCAR PINS', 2, 2), ...own('SCAR CURL', 2, 3)]],
  ['SCAR PICKINGS', SCAR, [...tall('SUTURE CROOK', 2), ...low('SCAB STACK', 7), ['SCAR CILIA', () => growth(10, 0, 2), D], ...tree('SCAR', 2), ...tall('FAT HEAP', 4), ...low('CYST PAIR', 9)]],

  ['BRUISE BIG THINGS', BRUISE, [...big('SLACK BLISTER', 'blister'), ...big('BAG STALK', 'bags'), ['BRUISE POOL', patch(pool.x, pool.y - 80, 210, 120)]]],
  ['BRUISE PLANTS', BRUISE, [...own('SAGGING BULBS', 3, 0), ...own('DRIP STALKS', 3, 1), ...own('MOULD MOUND', 3, 2), ...own('BUBBLE CLUSTER', 3, 3)]],
  ['BRUISE PICKINGS', BRUISE, [...tall('BRUISE JELLY STACK', 3), ...low('BLISTER', 8), ['BRUISE CILIA', () => growth(10, 0, 3), D], ...tree('BRUISE', 3)]],

  ['MOUTHS AND VESSELS', null, [mouth('ARTERY CAVE MOUTH', 0), mouth('VEIN CAVE MOUTH', 1), vessel('MUSCLE VESSEL', M.MUSCLE), vessel('VEIN VESSEL', M.VEINS), vessel('SCAR VESSEL', M.SCAR), vessel('BRUISE VESSEL', M.BRUISE), glassed]],
  ['IN THE BLOOD', BLOOD, [
    swim('RIMJAW', 0, 14), swim('DRIFT STAR', 1, 22), swim('SIPHON', 2, 7), swim('LEVIATHAN', 3, 16),
    ['BLOOD CELL', paint((g, x, y, f) => { const c = frame('corona/blood5', 2, f); if (c) standing(g, c, x, y); }), { n: 2, every: 40, air: 10 }], clot(0), clot(1), platelets('SWARM, IN THE BLOOD', true),
    ['PACEMAKER, AT REST', () => spark(0), { d: 4, air: 10 }], ['PACEMAKER, ON BEAT', paint((g, x, y) => { wayUp(g.ctx, x, y - 70, 0, 0, 1.25, '255,206,130'); stamp(g.ctx, spark(1), x, y, 0, 0); })],
    ['WAY UP, LIGHT', paint((g, x, y) => wayUp(g.ctx, x, y - 70, 0, 0))],
  ]],
  ['THINGS TO FIND', null, [...FIND.map(([name, id]) => [name, item(`sample_${id}`), { d: 3 }]), ['SNAIL MEAT', item('snail_meat'), { d: 3 }], ['PLATELET SWARM, BAGGED', item('plateletswarm'), { d: 3 }]]],
];
