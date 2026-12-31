// Every piece of Derma, the skin planet, for the Test world's hall (kit.js says how such a list is written).
// There are no villages and no villagers here, so there are no folk.

import * as S from '../../sim/derma.js';
import { spot, hash } from '../../sim/smallplanet.js';
import { stateOf } from '../../sim/testworld.js';
import * as P from '../dermabeastdots.js';
import { standingBeasts, paintBeasts } from '../dermabeastart.js';
import { standingLife } from '../dermalife.js';
import { standingFlora } from '../dermaflora.js';
import { paintOdd, standingOdd } from '../dermaodd.js';
import { drawSight, drawCurio, drawFind, drawTame } from '../dermafolk.js';
import { ART } from '../worldart.js';
import { poses, patches } from '../parasiteart.js';
import { drawCrewMember } from '../outfitart.js';
import { paint } from './kit.js';

// a piece whose foot is simply the bottom middle of what was painted
const low = how => f => { const c = how(f); if (c) { c.fx = c.width >> 1; c.fy = c.height; } return c; };
const Q = { n: 4, every: 9 };

// ---- the four in the skin
const X = 17600, Y = 3850;
const beast = (kind, mode, more = {}) => low(paint((g, x, y, f) => {
  const b = { kind, x: X, y: Y, hp: 3, awake: true, mode, timer: 60, cool: 0, hurt: 0, stare: 0, to: [X + 1, Y], ...(kind === 'spine' ? { body: Array.from({ length: 8 }, (_, i) => [X + (i + 1) * 38, Y + Math.round(Math.sin(i * 0.8) * 24)]) } : {}), ...more };
  standingBeasts(g, { beasts: [b], odd: S.ODD.map(() => true) }, X - x, Y - y, 900 + f * 5, null).find(o => o.id === 'beast 0')?.draw();
}));
const under = low(paint((g, x, y, f) => paintBeasts(g, { beasts: [{ kind: 'listener', x: X, y: Y, mode: 'rest', timer: 0 }] }, X - x, Y - y + 60, 900 + f * 5)));
const husk = v => () => P.husk(v);

// ---- the small ones: found where a herd of that kind really lives (the same sum as dermalife.js makes)
const HOME = [['finger', 'mite', 'finger'], ['louse', 'mite'], ['mite', 'finger'], ['freckle'], ['downy'], ['mite', 'finger'], ['crab'], ['worm'], ['limpet']];
function herds(kind) {
  const out = [];
  for (let j = 1; j < 20 && out.length < 8; j++) for (let i = 1; i < 28 && out.length < 8; i++) {
    const s = spot(820, 6100, 0.74, i, j); if (!s) continue; const r = S.region(s[0], s[1]);
    if (HOME[r][Math.floor(hash(i, j, 6101) * HOME[r].length)] === kind) out.push([s[0], s[1], `life ${i},${j},`]);
  }
  return out;
}
const small = (kind, n) => { let list = null; return low(f => { for (const [hx, hy, id] of (list ??= herds(kind))) { const c = paint((g, x, y) => standingLife(g.ctx, hx - x, hy - y, 900 + f * 9).find(o => o.id === id + n)?.draw())(f); if (c) return c; } return null; }); };
const tame = (k, up = 0) => low(paint((g, x, y, f) => drawTame(g.ctx, { k, face: 1, key: 'a' }, x, y, up, f * [7, 16, 9, 1][k])));

// ---- what grows: each one a real one from the map, the first of its sort
let all = null;
const things = () => (all ??= S.things(0, 0, S.MW, S.MH));
const flora = (kind, nth = 0, pick = () => true) => { let t = null; return low(paint((g, x, y) => {
  t ??= things().filter(q => q.kind === kind && pick(q))[nth]; if (!t) return;
  standingFlora(g.ctx, t.x - x, t.y - y, 0, null).find(o => o.y === t.y - 4)?.draw();
})); };
const grows = (name, kind, looks = 1) => Array.from({ length: looks }, (_, k) => [looks > 1 ? `${name} ${k + 1}` : name, flora(kind, 0, q => q.v % looks === k), {}]);
const hair = (name, v, r) => [name, flora('hair', 0, q => q.v === v && (r === undefined || q.r === r)), {}];

// ---- the oddities
const seen = { odd: S.ODD.map(() => true), valve: false, listened: false };
const odd = (o, ws = seen, stands = null) => low(paint((g, x, y, f) => {
  const cx = o.x - x, cy = o.y - y + 100;
  if (!stands) paintOdd(g.ctx, ws, cx, cy, 900 + f * 10);
  else { if (stands === 'oddity 6') paintOdd(g.ctx, ws, cx, cy, 900); standingOdd(g.ctx, ws, cx, cy, 900 + f * 10).find(q => q.id === stands)?.draw(); }
}));

// ---- the curios, the six wonders and what lies about, all in fair skin's colours
const curio = (sort, on = 0) => low(paint((g, x, y, f) => drawCurio(g.ctx, sort, X, Y, X - x, Y - y, 34 * f + 1, on, null)));
const sight = (i, moving = 0) => low(paint((g, x, y, f) => drawSight(g.ctx, i, X, Y, X - x, Y - y, f * 6 + 1, moving, null)));
const find = (what, h) => low(paint((g, x, y) => drawFind(g.ctx, { x: X, y: Y, h, what }, X - x, Y - y, 500, false)));

// ---- a ragged round piece of the painted ground
const patch = at => low(paint((g, x, y) => {
  const [px, py, rx = 190, ry = 130] = at(), c = g.ctx; c.save(); c.beginPath();
  for (let i = 0; i < 90; i++) { const a = i / 90 * Math.PI * 2, k = 0.9 + hash(i, 3, 41) * 0.12; c[i ? 'lineTo' : 'moveTo'](Math.round((x + Math.cos(a) * rx * k) / 4) * 4, Math.round((y - ry + Math.sin(a) * ry * k) / 4) * 4); }
  c.clip(); ART.Derma.paint(g, { ...stateOf('Derma'), beasts: [] }, Math.round(px - x), Math.round(py - y + ry), 900, null); c.restore();
}));
const poolPiece = k => patch(() => { const p = S.poolsIn(6000, 3000, 20000, 15000).filter(q => q.rx < 300 && q.ry < 200)[k]; return [p.x, p.y, p.rx * 1.25, p.ry * 1.3]; });
const ground = (x, y) => patch(() => [x, y]);
// calm pieces of each kind of skin: no pools, no oddities, next to nothing growing
const FAIR = [12800, 14848], SCALP = [8704, 6656], FRECK = [16896, 6144], SCARS = [22272, 16384], DRY = [1280, 5120], NAILS = [20480, 5120];

// ---- the Parasite, its tunnels, and the skin on your suit
const worm = f => () => f(poses), skinned = n => low(paint((g, x, y) => { drawCrewMember(g.ctx, 0, x, y - 30, 60, 'down', false, 0); patches(g.ctx, { tale: { stage: n } }, { face: 'down' }, x, y - 30); }));

export default [
  ['THE PARASITE', FAIR, [
    ['PARASITE, RISEN', f => poses.up([0, 1, 2, 1][f], 0), { d: 6, n: 4, every: 10 }], ['PARASITE, HOOKS SHUT', worm(p => p.up(1, 1)), { d: 6 }], ['PARASITE, HIT', worm(p => p.up(1, 0, 1)), { d: 6 }],
    ['PARASITE, LYING', worm(p => p.lie(0)), { d: 6 }], ['PARASITE, THROWN DOWN', worm(p => p.lie(3)), { d: 6 }],
    ['LUMP UNDER THE SKIN', f => poses.bulge(1, f), { d: 6, n: 3, every: 7 }], ['SWELLING GROUND', f => poses.bulge(2, f), { d: 6, n: 3, every: 4 }],
    ['TUNNEL MOUTH', worm(p => p.hole(0)), { d: 6 }], ['MOUTH, HALF SHUT', worm(p => p.hole(2)), { d: 6 }], ['MOUTH, SHUT', worm(p => p.hole(4)), { d: 6 }], ['PORE, PUSHED UP', f => poses.pore(1 + f), { d: 6, n: 2, every: 9 }],
    ['DRY FLAKE', worm(p => p.flake(0)), { d: 6 }], ['RING OF FOLDS', worm(p => p.ring()), { d: 6 }], ...[1, 2, 3, 4].map(n => [`SKIN ON YOUR SUIT ${n}`, skinned(n), {}]),
  ]],
  ['THE FOUR IN THE SKIN', FAIR, [
    ['CRAWLING SPINE', beast('spine', 'hunt'), { n: 6, every: 6 }], ['SPINE, REARING', beast('spine', 'rear'), Q],
    ['STARER', beast('starer', 'frozen'), { n: 1 }], ['STARER, RUNNING', beast('starer', 'hunt'), { n: 6, every: 5 }], ['STARER, BLINKING', beast('starer', 'blink'), { n: 1 }],
    ['LISTENER, UNDER SKIN', under, Q], ['LISTENER, PEEKING', beast('listener', 'peek', { timer: 100 }), Q], ['LISTENER, BURSTING', beast('listener', 'burst', { timer: 8 }), Q],
    ['LEAPER', beast('leaper', 'rest'), { n: 6, every: 9 }], ['LEAPER, CROUCHING', beast('leaper', 'crouch'), Q], ['LEAPER, ON ITS BACK', beast('leaper', 'tangled'), { n: 6, every: 5 }],
    ['DEAD BEAST', husk(0), { d: 4 }],
  ]],
  ['LITTLE CREATURES', FAIR, [
    ['FINGER SPROUT 1', small('finger', 0), Q], ['FINGER SPROUT 2', small('finger', 1), Q], ['MARCHING MITE', small('mite', 0), Q],
    ['BIG LOUSE', small('louse', 0), Q], ['FRECKLE BUG', small('freckle', 0), {}], ['DOWNY', small('downy', 0), {}],
    ['SKIN CRAB', small('crab', 0), Q], ['SKIN WORM', small('worm', 0), Q], ['LIMPET 1', small('limpet', 0), {}], ['LIMPET 2', small('limpet', 1), {}],
    ['SKIN MOTH', tame(0, 0), { n: 2, every: 7, air: 30 }], ['PORE WORM', tame(1), { n: 2, every: 16 }], ['DUST MITE', tame(2), { n: 2, every: 9 }], ['FUZZ HOPPER', tame(3), {}], ['HOPPER, JUMPING', tame(3, 9), {}],
  ]],
  ['HAIR AND BRAIDS', SCALP, [
    hair('HAIR, TALL', 1), hair('HAIR, TWO STEMS', 2), hair('HAIR, SPLIT END', 3), hair('HAIR, CLUMP', 4), hair('HAIR, BENT', 5), hair('HAIR, SINGLE', 0),
    hair('OLD DRY HAIR', 1, S.DRY), ...grows('NEW BRISTLES', 'bristle'), ...grows('BRAID', 'braid'), ...grows('HAIR WITH NITS', 'nits'), ...grows('CUT STUMP', 'stump'),
  ]],
  ['MOLES AND BUMPS', FRECK, [
    ...grows('MOLE', 'mole'), ...grows('FLAT MOLE', 'flat'), ...grows('SKIN TAG', 'tag'), ...grows('GOOSE BUMP', 'bump'), ...grows('BUMP CLUSTER', 'bumps'), ...grows('WAX MOUND', 'wax'),
  ]],
  ['FOLDS AND PORES', FAIR, [...grows('EAR', 'ear'), ...grows('SKIN ROLLS', 'rolls', 2), ...grows('OPEN PORE', 'pore'), ...grows('OLD GIANT HAIR', 'elder')]],
  ['SCARS AND STITCHES', SCARS, [...grows('STAPLE', 'staple'), ...grows('KNOTTED SCAR', 'keloid'), ...grows('STITCH LOOP', 'loop')]],
  ['DRY SKIN AND VEINS', DRY, [...grows('SKIN CURL', 'curl'), ...grows('FLAKE STACK', 'flakes'), ...grows('DRY CRAG', 'crag'), ...grows('VEIN KNOT', 'knot'), ...grows('BLUE BLISTER', 'blister'), ...grows('VEIN ARCH', 'arch')]],
  ['NAILS AND HORNS', NAILS, [...grows('NAIL', 'nail'), ...grows('HORN', 'horn'), ...grows('NAIL SPIKES', 'spikes', 2)]],
  ['ODDITIES', FAIR, [
    ['FINGERPRINT WHORL', odd(S.ODD[0])], ['ANCHOR TATTOO', odd(S.ODD[1])], ['LOST BUTTON', odd(S.ODD[2])], ['ZIPPER SCAR', odd(S.ODD[3])], ['STITCHED CUT', odd(S.ODD[4])], ['FRECKLE STARS', odd(S.ODD[5])],
    ['LOOSE TOOTH', odd(S.ODD[6], seen, 'oddity 6')], ['BAND-AID', odd(S.ODD[7])], ['RING ON A HAIR', odd(S.ODD[8], seen, 'oddity 8')],
  ]],
  ['NAVEL AND VALVE', FAIR, [
    ['THE NAVEL', odd(S.NAVEL)], ['NAVEL, BREATHING', odd(S.NAVEL, { ...seen, listened: true }), { n: 8, every: 10 }],
    ['PRESSURE VALVE', odd(S.VALVE, seen, 'valve'), { n: 6, every: 8 }], ['VALVE, OPEN', odd(S.VALVE, { ...seen, valve: true }, 'valve')],
  ]],
  ['CURIOS', FAIR, [
    ['SNEEZING PORE', curio('launch')], ['SWALLOWING MOUTH', curio('door'), { n: 3, every: 18 }], ['FAT BLISTER', curio('gift')], ['POINTING FINGER', curio('guide')], ['YAWNING LUMP', curio('show')], ['LUMP, YAWNING WIDE', curio('show', 60), { n: 6, every: 20 }],
  ]],
  ['THE SIX WONDERS', FAIR, [
    ['FALLEN EYELASH', sight(0)], ['BOUNCING BLISTER', sight(1)], ['SWEAT SPRING', sight(2), { n: 3, every: 16 }], ['OLD SPLINTER', sight(3)], ['TICKLE PATCH', sight(4)], ['DRUM MEMBRANE', sight(5)],
  ]],
  ['POOLS AND GROUND', null, [
    ['SWEAT POOL 1', poolPiece(0)], ['SWEAT POOL 2', poolPiece(1)], ['FAIR SKIN', ground(...FAIR)], ['SCALP SKIN', ground(9411, 4671)], ['THE FINGERTIP', ground(6547, 4262)], ['FRECKLES', ground(13502, 4671)],
    ['GOOSE BUMP SKIN', ground(1229, 1100)], ['SCAR LINES', ground(18411, 11216)], ['CREASED SKIN', ground(1638, 5080)], ['SKIN OVER VEINS', ground(7365, 11625)],
  ]],
  ['THINGS TO FIND', null, [
    ['SALT GRAINS', find('coins', 0.02)], ['SWOLLEN POUCH', find('cache', 0.02)], ['SCAB CRUST', find('heap', 0.001)],
  ]],
];
