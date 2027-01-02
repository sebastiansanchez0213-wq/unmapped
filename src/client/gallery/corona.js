// Every piece of Corona, for the Test world's hall (kit.js says how such a list is written).
// There is no boss and nothing has young. The only hunters are in the blood (RIMJAW and SIPHON).

import * as C from '../../sim/corona.js';
import * as M from '../../sim/coronamap.js';
import { ground, worm, beast, pacemaker, glint, growthImage, treeImage } from '../coronaart.js';
import { spiderHead } from '../stiltspider.js';
import { swarm } from '../coronalifeart.js';
import { drawHelper } from '../helperart.js';
import { frame } from '../gameart.js';
import { paint, item, many } from './kit.js';

// calm pieces of the four countries, and of the blood
const MUSCLE = [47112, 7951], VEIN = [57610, 8422], SCAR = [59239, 14074], BRUISE = [18695, 27105], BLOOD = (() => { for (const s of M.sewers.pieces) { const x = (s[0] + s[2]) / 2, y = (s[1] + s[3]) / 2; if (Math.abs(s[3] - s[1]) < Math.abs(s[2] - s[0]) * 0.12 && x > 3000 && x < M.MW - 3000 && !M.mouths.some(m => Math.hypot(m[0] - x, m[1] - y) < 2600) && Math.hypot(C.PACEMAKER[0] - x, C.PACEMAKER[1] - y) > 2600) return [Math.round(x), Math.round(y) + C.DY]; } return [62600, 67400]; })();
const P = { d: 1 }; // the game's own pictures: a pixel is a pixel

// ---- the animals on the ground (sp as in sim/herd.js), in the colours of the country each is at home in
const animal = (name, sp, home, every = 14) => [name, f => frame(`corona/species${sp}`, 10, home * 2 + f), { ...P, n: 2, every }];
const pose = (name, sp, home, anim) => [name, () => frame(`corona/species${sp}`, 10, home * 2 + anim), P];
const heartsnail = ['HEARTSNAIL', paint((g, x, y, f) => {
  const c = frame('corona/snail', 1), at = f * 6, k = 1 + 0.16 * (Math.exp(-at / 8) + 0.5 * Math.exp(-Math.max(0, at - 18) / 8)); if (!c) return;
  g.ctx.translate(x, y - c.width / 2 - 6); g.ctx.rotate(-Math.PI / 2); g.ctx.drawImage(c, -c.width * k / 2, -c.height * k / 2, c.width * k, c.height * k);
}), { n: 20, every: 6 }];
const clotling = (name, moving) => [name, paint((g, x, y, f) => drawHelper(g.ctx, 'corona', x, y - 27, 'right', moving, moving ? f * 7 : f * 24)), { n: moving ? 4 : 2, every: moving ? 7 : 24 }];
/** A veinstrider, head first: it has the colours of the country it is heading for. */
const strider = hue => paint((g, x, y) => worm(g, d => [x + 420 - d, y - 60 + Math.sin(d / 130) * 26, Math.atan2(Math.sin((d - 10) / 130) * 26 - Math.sin((d + 10) / 130) * 26, 20)], hue, 0, 0));

// ---- what lies flat in the ground: a ragged patch of it, cut out round a spot
const patch = (wx, wy, rx, ry) => paint((g, x, y) => {
  const c = g.ctx, camX = Math.round(wx - x), camY = Math.round(wy - y + ry);
  c.save(); c.beginPath();
  for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2, k = 1 + Math.sin(a * 5) * 0.04 + ((i * 37) % 11) / 160; c[i ? 'lineTo' : 'moveTo'](Math.round((x + Math.cos(a) * rx * k) / 4) * 4, Math.round((y - ry + Math.sin(a) * ry * k) / 4) * 4); }
  c.clip(); ground(c, camX, camY); c.restore();
});
const mouth = (name, kind) => { const m = M.mouths.find(q => q[2] === kind); return [name, patch(m[0], m[1], 220, 172)]; };
const vessel = (() => {
  const list = M.vessels.pieces, s = list.find((s, i) => Math.abs(s[3] - s[1]) < Math.abs(s[2] - s[0]) * 0.35 && !list.some((o, k) => Math.abs(k - i) > 3 && Math.hypot(o[0] - s[0], o[1] - s[1]) < 450)) ?? list[0];
  return ['VESSEL', patch(s[0] + (s[2] - s[0]) / 4, s[1] + (s[3] - s[1]) / 4, 190, 150)];
})();

// ---- what grows. A growth beats every so often; `biome` is the country it stands in, and gives it its colours
const grows = (name, kind, biome) => [0, 1].map(variant => [`${name} ${variant + 1}`, f => growthImage({ kind, biome, variant }, f, false), { ...P, n: 2, every: 14 }]);
const stump = (name, kind, biome) => [`${name}, CUT`, () => growthImage({ kind, biome, variant: 0 }, 0, true), P];
const tree = (country, biome) => [
  [`${country} PULSE TREE`, f => treeImage(3, f === 1, biome), { ...P, n: 2, every: 24 }], ...[2, 1].map(n => [`${country} TREE, ${n} BULB${n > 1 ? 'S' : ''}`, () => treeImage(n, false, biome), P]),
  [`${country} TREE, PICKED`, () => treeImage(0, false, biome), P],
];
const plant = (name, kind, biome) => many(name, 2, v => frame(`corona/plant${kind}_${v}_${biome}`, 1), P);

// ---- in the blood
const swim = (name, type, every) => [name, paint((g, x, y, f) => beast(g, type, x, y, false, f * every)), { n: 2, every, air: 16 }];
const clot = v => [`CLOT ADRIFT ${v + 1}`, () => frame(`corona/plant6_${v}_5`, 1), { ...P, air: 10 }];
const nowhere = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => ({ data: [], addColorStop() {} })), set: (o, k, v) => { o[k] = v; return true; } });
const platelets = (name, deep) => [name, paint((g, x, y, f) => {
  const o = { id: `hall ${deep} ${f}`, x: 0, y: 0, coronaDeep: deep }, none = { ctx: nowhere, image() {}, drawImage() {} };
  for (let t = 0; t <= 60; t += 5) { try { swarm(none, o, x, y - 30, f * 61 + t); } catch { /* the first calls only move them */ } }
  swarm(g, o, x, y - 30, f * 61 + 60);
}), { n: 8, every: 6 }];
const marker = v => [`PIECE MARKER ${v + 1}`, paint((g, x, y, f) => glint(g, v, x, y - 30, f * 8)), { n: 2, every: 8 }];

const FIND = [['PULSE BULB', 'pulse_bulb'], ['TUMOR LUMP', 'tumor_lump'], ['SAC FLUID', 'sac_fluid'], ['SUTURE THREAD', 'suture_thread'], ['BRUISE JELLY', 'bruise_jelly'], ['FAT CELL', 'fat_cell'], ['NODULE', 'nodule'],
  ['CLOT CHUNK', 'clot_chunk'], ['SCAB', 'scab'], ['BLISTER FLUID', 'blister_fluid'], ['CYST PEARL', 'cyst_pearl'], ['CILIA STRAND', 'cilia_strand'], ['ORRERY BULB', 'orrery_bulb'], ['FAN PEARL', 'fan_pearl'], ['GRISTLE PEARL', 'gristle_pearl'], ['SKITTERLEG LEG', 'skitterleg'], ['STALKCOIL BUD', 'stalkcoil'], ['PACEMAKER', 'pacemaker']];

export default [
  ['ANIMALS', MUSCLE, [animal('RIBROLLER', 0, 0), animal('CRESTWHEEL', 3, 2), animal('NEEDLEFIN', 4, 2), heartsnail]],
  ['VEIN AND BRUISE BEASTS', MUSCLE, [
    animal('TWIN ORRERY', 6, 1), pose('IRISPOD, SHUT', 7, 1, 0), pose('IRISPOD, OPEN', 7, 1, 1), animal('SKITTERLEG', 8, 1, 8),
    animal('STALKCOIL', 9, 3, 10), animal('LANTERN ORRERY', 10, 3), pose('SPIRAL SENTINEL, SHUT', 11, 3, 0), pose('SPIRAL SENTINEL, OPEN', 11, 3, 1),
  ]],
  ['THE STILT SPIDER', MUSCLE, [['STILT SPIDER', () => spiderHead(), P]]],
  ['VEINSTRIDERS', MUSCLE, [['MUSCLE VEINSTRIDER', strider(0)], ['VEIN VEINSTRIDER', strider(1)], ['SCAR VEINSTRIDER', strider(2)], ['BRUISE VEINSTRIDER', strider(3)]]],
  ['CLOTLINGS AND MARKERS', MUSCLE, [clotling('CLOTLING', false), clotling('CLOTLING, HOPPING', true), platelets('PLATELET SWARM', false), marker(0), marker(1), marker(2), marker(3)]],

  ['MUSCLE GROWTHS', MUSCLE, [...grows('TUMOR GROWTH', 0, 0), stump('TUMOR GROWTH', 0, 0), ...grows('NODULES', 5, 0), ...grows('MUSCLE CILIA', 10, 0), ...tree('MUSCLE', 0)]],
  ['MUSCLE PLANTS', MUSCLE, [...plant('MUSCLE BUSH', 4, 0), ...plant('MUSCLE GRISTLE ROCK', 5, 0), ...plant('MUSCLE POLYPS', 2, 0), ...plant('MUSCLE VALVE FLOWER', 3, 0)]],

  ['VEIN GROWTHS', VEIN, [...grows('SAC GROWTH', 1, 1), stump('SAC GROWTH', 1, 1), ...grows('CLOTS', 6, 1), ...grows('VEIN CILIA', 10, 1), ...tree('VEIN', 1)]],
  ['VEIN PLANTS', VEIN, [...plant('VEIN FLESH TREE', 0, 1), ...plant('VEIN ARTERY PALM', 1, 1), ...plant('VEIN POLYPS', 2, 1), ...plant('VEIN VALVE FLOWER', 3, 1)]],

  ['SCAR GROWTHS', SCAR, [...grows('SUTURE GROWTH', 2, 2), stump('SUTURE GROWTH', 2, 2), ...grows('SCAR FAT GROWTH', 4, 2), ...grows('SCABS', 7, 2), ...grows('SCAR CYSTS', 9, 2), ...grows('SCAR CILIA', 10, 2), ...tree('SCAR', 2)]],
  ['SCAR PLANTS', SCAR, [...plant('SCAR GRISTLE ROCK', 5, 2), ...plant('SCAR VALVE FLOWER', 3, 2), ...plant('SCAR FLESH TREE', 0, 2)]],

  ['BRUISE GROWTHS', BRUISE, [...grows('JELLY GROWTH', 3, 3), stump('JELLY GROWTH', 3, 3), ...grows('BRUISE FAT GROWTH', 4, 3), ...grows('BLISTERS', 8, 3), ...grows('BRUISE CYSTS', 9, 3), ...grows('BRUISE CILIA', 10, 3), ...tree('BRUISE', 3)]],
  ['BRUISE PLANTS', BRUISE, [...plant('BRUISE ARTERY PALM', 1, 3), ...plant('BRUISE POLYPS', 2, 3), ...plant('BRUISE BUSH', 4, 3)]],

  ['MOUTHS AND VESSELS', null, [mouth('ARTERY CAVE MOUTH', 0), mouth('VEIN CAVE MOUTH', 1), vessel]],
  ['IN THE BLOOD', BLOOD, [
    swim('RIMJAW', 0, 14), swim('DRIFT STAR', 1, 22), swim('SIPHON', 2, 7), swim('LEVIATHAN', 3, 6),
    ['BLOOD CELL', f => frame('corona/blood5', 2, f), { ...P, n: 2, every: 40, air: 10 }], clot(0), clot(1), platelets('SWARM, IN THE BLOOD', true),
    ['PACEMAKER', paint((g, x, y, f) => pacemaker(g, x, y - 40, f * 6, false)), { n: 12, every: 6 }],
  ]],
  ['THINGS TO FIND', null, [...FIND.map(([name, id]) => [name, item(`sample_${id}`), { d: 3 }]), ['SNAIL MEAT', item('snail_meat'), { d: 3 }], ['PLATELET SWARM, BAGGED', item('plateletswarm'), { d: 3 }]]],
];
