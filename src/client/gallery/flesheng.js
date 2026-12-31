// Every piece of Flesheng, for the Test world's hall (kit.js says how such a list is written).

import '../fleshgore.js'; // (first: it dyes every flesh picture to blood colours)
import { spurts } from '../fleshgore.js';
import * as Fl from '../fleshflora.js';
import * as Gi from '../fleshgiants.js';
import * as Be from '../fleshbeasts.js';
import { raw } from '../fleshraw.js';
import { shokFrame, slither } from '../shokart.js';
import { paintKing, paintKingGround } from '../shokkingart.js';
import * as K from '../../sim/shokking.js';
import * as L from '../../sim/fleshland.js';
import { hash } from '../dots.js';
import { paint, item, many } from './kit.js';

const BEAT = [0, 1, 2, 3, 3, 2, 1, 0];
// ---- the trees and the giants: 4 px to a dot, 7 empty rows under the foot
const P = { d: 4, low: 7 };
const giant = (name, k, v = 0, c = 0, o = P) => [name, () => Gi.giant(k, v, c), o];
// ---- the small life and the Wrangler: 3 px to a dot
const mite = (name, kind, eighth) => [name, f => Be.mite(f, eighth, kind), { d: 3, low: 3, n: 2, every: 9 }];
const pest = (name, pale) => [name, f => Be.pest(f, pale, 0), { d: 3, low: 1, n: 2, every: 6 }];
const wr = (name, poses, flat = 1) => [name, f => { const c = Be.wrangler(poses[f % poses.length]); if (flat === 1) return c; const s = Object.assign(document.createElement('canvas'), { width: c.width, height: Math.round(c.height * flat) }), x = s.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(c, 0, 0, s.width, s.height); return s; }, { d: 3, low: Math.round(5 * flat), n: poses.length, every: 9 }];
// ---- the shok, as fleshengart.js draws it (240 by 108, its middle 36 px over its spot)
const shok = (name, gape, wave, { sx = 1, sy = 1, tilt = 0, rate = 0.13 } = {}) => [name, paint((g, x, y, f) => {
  const c = g.ctx; c.save(); c.imageSmoothingEnabled = false; c.translate(x, y - 36); c.rotate(tilt * (f % 2 ? 1 : -1)); c.scale(sx, sy);
  slither(c, shokFrame({ gape: gape + Math.sin(f * Math.PI / 4) * 0.1 }), 240, 108, { clock: f * 6, wave, rate }); c.restore();
}), { n: 8, every: 6 }];
// ---- the Shokking: made-up states, as sim/shokking.js would leave them
const king = (name, state, more, n = 8, every = 6, t0 = 0, dt = 6, dy = 33) => [name, paint((g, x, y, f) => {
  const k = { x, y: y - dy, state, t: t0 + f * dt, hits: 0, from: 0, mood: 0, cut: 0, pain: 0, thud: 0, young: [], vx: -4, vy: 0, fx: x, fy: y, tx: x - 100, ty: y, ...more };
  paintKing(g, { king: k }, 0, 0, 40 + f * every, null);
  g.ctx.clearRect(x - 110, y - dy + 55, 220, 45); // (its words and its cutting bar are not part of it)
}), { n, every }];
const nowhere = { x: -1e5, y: -1e5, state: 'none', young: [] };
const ground = (g, k, clock, stake) => paintKingGround(g, { king: k, stake }, 0, 0, clock);
const young = (name, age, n = 6, every = 4) => [name, paint((g, x, y, f) => ground(g, { ...nowhere, young: [[x, y - 8, age + (n > 1 ? f : 0)]] }, f * every)), { n, every }];
const tongue = paint((g, x, y, f) => {
  const k = { x: x + 300, y: y - 40, state: 'tongue', t: 60, hits: 0, from: 0, young: [], pain: 0, thud: 0, lick: { a: Math.PI, t: K.LICK_WARN + 6 + f, who: null } };
  ground(g, k, f * 6); paintKing(g, { king: k }, 0, 0, f * 6, null);
});
const isle = paint((g, x, y, f) => { const c = g.ctx, r = K.isleR(0) + 20; c.save(); c.beginPath(); c.ellipse(x, y - 52, r, r / 1.4 + 6, 0, 0, 7); c.clip(); ground(g, { ...nowhere, state: 'islands', tide: 0, hits: 0, isles: [[x, y - 55]] }, f * 8); c.restore(); });
const burrow = (name, t) => [name, paint((g, x, y, f) => ground(g, { x, y: y - 60, state: 'burrow', t: t + f, hits: 0, young: [] }, f * 4)), { n: 6, every: 4 }];
const stake = paint((g, x, y, f) => ground(g, nowhere, f * 20, [x, y - 12]));
// ---- what moves in the ground
const living = (name, shape) => [name, f => raw(shape, BEAT[f]), { d: 4, n: 8, every: 11 }];
const wound = (() => { // the first wound that would open (fleshgore.js), to have something for the camera to look at
  for (let i = 60; i < 90; i++) for (let j = 40; j < 70; j++) {
    const x = (i + 0.15 + hash(i, j, 442) * 0.7) * 520, y = (j + 0.15 + hash(i, j, 443) * 0.7) * 520;
    if (hash(i, j, 444) < 0.22 && L.seaness(x, y) < 0.02 && !L.blocked(x, y)) return [Math.round(x / 4) * 4, Math.round(y / 4) * 4];
  }
})();
const spurt = paint((g, x, y, f) => { const c = g.ctx; c.save(); c.beginPath(); c.rect(x - 130, y - 130, 260, 170); c.clip(); spurts(c, wound[0] - x, wound[1] - y, f * 6); c.restore(); });

const FOREST = [21623, 50069], FIELDS = [92928, 28677], GROVE = [62101, 46707], BONES = [27700, 56880]; // calm pieces of four countries
export default [
  ['SMALL LIFE', FOREST, [
    mite('WILD MITE', 'wild', 6), mite('TAME MITE', 'tame', 4), mite('FRIEND MITE', 'friend', 2),
    ...['wild', 'tame', 'friend'].map(k => [`CURLED ${k.toUpperCase()} MITE`, () => Be.curled(k), { d: 3, low: 1 }]),
    pest('PEST', 0), pest('PALE PEST', 1),
  ]],
  ['THE WRANGLER', GROVE, [
    wr('WRANGLER', ['walk0', 'walk1']), wr('WRANGLER REARING', ['rear']), wr('WRANGLER LUNGING', ['lunge']), wr('WRANGLER SPRAWLED', ['lunge'], 0.72),
    ['WRANGLER SPIT', () => Be.gob(), { d: 4, air: 30 }], ['WRANGLER MOUTH', () => Be.hole(5), { d: 4, low: 2 }],
  ]],
  ['THE SHOK', BONES, [
    shok('SHOK', 0.35, 0.9), shok('SHOK LUNGING', 0.9, 0.6, { sx: 1.1, sy: 0.86, rate: 0.3 }), shok('SHOK STRANDED', 0.25, 0.25, { sy: 0.92, sx: 1.04 }), shok('SHOK THRASHING', 1, 1, { tilt: 0.22, rate: 0.26 }),
  ]],
  ['THE SHOKKING', BONES, [
    king('SHOKKING RISING', 'rise', {}, 8, 6, 90, 8), king('SHOKKING COILING', 'roll', {}, 6, 6, 30, 3), king('SHOKKING WHEEL', 'roll', {}, 8, 3, K.AIM + 4, 1, 40),
    king('SHOKKING BROODING', 'brood', {}, 8, 4, 10, 4), king('SHOKKING TIDE LEAP', 'islands', { tide: K.ISLE_WARN + 4 }, 8, 6, 100, 6, 9),
    king('SHOKKING LYING', 'stranded', { mood: 0 }), king('SHOKKING SWELLING', 'stranded', { mood: 1, t: 150 }, 6, 4, 140, 4), king('SHOKKING LASHING', 'stranded', { mood: 2 }, 8, 4),
    king('SHOKKING DYING', 'death', {}, 8, 6, 8, 4),
  ]],
  ['WHAT THE KING THROWS', BONES, [
    ['SHOKKING TONGUE', tongue, { n: 4, every: 6 }], young('BROOD EGG', 24), young('BROOD YOUNG', 90, 8, 3), young('BROOD SWELLING', K.YOUNG_SWELL + 20), young('BROOD BURST', K.YOUNG_END + 1, 1),
    burrow('SHOKKING TUNNEL', 30), burrow('SHOKKING BURST MOUND', K.tunnelTime(0) + K.SWELL - 8), ['TIDE ISLAND', isle], ['BAIT STAKE', stake, { n: 2, every: 20 }],
  ]],
  ['FOREST TREES', FOREST, [
    ...[['TIER TREE', 0, 0], ['UMBRELLA TREE', 1, 0], ['LUNG TREE', 2, 0], ['GILL TREE', 3, 0], ['DRAPE TREE', 4, 0], ['DARK TIER TREE', 0, 1], ['DARK UMBRELLA TREE', 1, 1], ['PALE LUNG TREE', 2, 2], ['PALE GILL TREE', 3, 2]].map(([n, v, c]) => [n, () => Fl.tree(v, c), P]),
    ['BLED TREE', () => Fl.tree(0, 0, true), P],
    ...many('FOREST GRASS', 2, v => Fl.tuft(v), P), ...many('FRILL SPROUT', 2, v => Fl.tuft(v + 2), P),
  ]],
  ['GIANTS OF THE FOREST', FOREST, [
    giant('ELDER TREE', 'elder', 0, 0), giant('DARK ELDER TREE', 'elder', 1, 1), giant('FALLEN WINDPIPE', 'log', 0, 0), giant('DARK WINDPIPE', 'log', 1, 1),
    giant('SKIN POST', 'post', 0, 0), giant('SKIN CURTAIN', 'curtain', 0, 0), giant('DARK SKIN CURTAIN', 'curtain', 1, 1),
    ...many('CORD HARP', 1, () => Gi.giant('harp', 0, 0), P), ...many('MUSCLE KNOT', 3, v => Gi.giant('knot', v, 0), P), ...many('CUT VESSEL', 3, v => Gi.giant('vessel', v, 0), P),
  ]],
  ['FLESH FIELDS', FIELDS, [
    giant('TONGUE BUTTON', 'papilla', 0), giant('SMALL BUTTON', 'papilla', 3), giant('TONGUE HOOKS', 'papilla', 1), giant('THREE HOOKS', 'papilla', 2),
    giant('BOOK PLATES 1', 'leaf', 0), giant('BOOK PLATES 2', 'leaf', 1), giant('PINK BUDS 1', 'bit', 4), giant('PINK BUDS 2', 'bit', 5),
    living('LIVING GROUND 1', 1), living('LIVING GROUND 2', 3), living('LIVING GROUND 3', 4), ['GROUND SWALLOWING', f => Be.gulp(f), { d: 4, low: 2, n: 9, every: 8 }], ['SPURTING WOUND', spurt, { n: 12, every: 6 }],
  ]],
  ['WHITE GROVE', GROVE, [
    ...many('WHITE TREE', 4, v => Fl.coral(v), P), ['CUT WHITE TREE', () => Fl.coral(0, true), P],
    ['RING TREE 1', () => Fl.ringTree(0), P], ['RING TREE 2', () => Fl.ringTree(3), P], ['RING SAC TREE 1', () => Fl.ringTree(4), P], ['RING SAC TREE 2', () => Fl.ringTree(7), P], ['CUT RING TREE', () => Fl.ringTree(1, true), P],
    ...many('LACE FAN', 3, v => Gi.giant('fan', v, 0), P), living('PALE LIVING GROUND', 8), living('GROVE LIVING GROUND', 6),
  ]],
  ['BONES', BONES, [
    giant('RIB 1', 'rib', 0), giant('RIB 2', 'rib', 1), giant('RIB 3', 'rib', 2), giant('BROKEN RIB 1', 'stub', 0), giant('BROKEN RIB 2', 'stub', 1), giant('SPINE BONE', 'vert', 0),
    giant('GIANT TOOTH 1', 'tooth', 0), giant('GIANT TOOTH 2', 'tooth', 1), giant('GIANT TOOTH 3', 'tooth', 2), giant('GIANT TOOTH 4', 'tooth', 3), giant('TOOTH HOLE', 'socket', 0),
    giant('LEG BONE 1', 'femur', 0), giant('LEG BONE 2', 'femur', 1), giant('BONE SHARDS 1', 'bit', 0), giant('BONE SHARDS 2', 'bit', 1),
  ]],
  ['FAT AND MARROW', BONES, [
    ...many('FAT MOUND', 3, v => Gi.giant('mound', v, 0), P), ...many('FAT PILLAR', 2, v => Gi.giant('tallow', v, 0), P), giant('FAT LUMPS', 'bit', 2),
    ...many('MARROW PIT', 3, v => Gi.giant('pit', v, 0), P), ...many('MARROW SPONGE', 3, v => Gi.giant('sponge', v, 0), P),
  ]],
  ['CLOTS AND THE SHORE', FOREST, [
    ...many('CLOT HEAP', 3, v => Gi.giant('clot', v, 0), P), ...many('BLOOD BASIN', 3, v => Gi.giant('basin', v, 0), P), giant('CLOT DROPS', 'bit', 6),
    ...many('BRISTLE COMB', 2, v => Gi.giant('comb', v, 0), P), ...many('SHORE SHELL', 2, v => Gi.giant('shell', v, 0), P), ...many('SEA PIPES', 3, v => Gi.giant('pile', v, 0), P),
  ]],
  ['THINGS TO FIND', null, [
    ...[['WHITE TISSUE', 'white_tissue'], ['TREE BLOOD', 'tree_blood'], ['OCEAN BLOOD', 'ocean_blood'], ['SHOK MEAT', 'shok_meat'], ['MITE MEAT', 'mite_meat'], ['MEATMITE TREAT', 'meatmite_treat']].map(([name, id]) => [name, item(id), { d: 3 }]),
    ['TREAT ON THE GROUND', () => Be.treat(), { d: 3, low: 1 }],
  ]],
];
