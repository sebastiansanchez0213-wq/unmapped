// Every piece of Coldcourt, for the Test world's hall (kit.js says how such a list is written).

import * as M from '../../sim/coldcourtmap.js';
import { HOMES, origin } from '../../sim/coldcourthomes.js';
import { stateOf } from '../../sim/testworld.js';
import { G } from '../g.js';
import { picture, rough, D } from '../coldcourtkit.js';
import { NATURE, ROOFTOP } from '../coldcourtdots.js';
import { COUNTRY } from '../coldcourtwilds.js';
import { VILLAGE } from '../coldcourthomesart.js';
import { FURNITURE, HANGING, MACHINES, arch } from '../coldcourtrooms.js';
import { POSES, SHEET, floor as foeFloor, foesThings } from '../coldcourtfoesart.js';
import { mini, drawLoad } from '../coldcourtstaffart.js';
import { pc, sm, fightThings } from '../coldcourtkingart.js';
import { STAGE } from '../../sim/coldcourtking.js';
import { artColdcourt as ART } from '../coldcourtart.js';
import { paint, inside, many } from './kit.js';

// ---- things that are a picture of their own: set, kind, look
const thing = (set, k, v = 0) => () => { const d = set[k], [w, h] = d.size(v); return picture(`gal${d.m}${k}${v}`, w, h, () => d.p(v, w >> 1, h - d.m)); };
const t = (set, name, k, v = 0) => [name, thing(set, k, v), { d: D, low: set[k].m }];
const some = (set, name, k, vs) => vs.map((v, i) => t(set, vs.length > 1 ? `${name} ${i + 1}` : name, k, v));
const own = (name, key, w, h, p, o = {}) => [name, () => picture('gal' + key, w, h, () => { rough(0); p(); }), { d: D, ...o }];
// ---- creatures
const at = {}; { let i = 0; for (const [k, poses] of SHEET) for (const p of poses) (at[k] ??= {})[p] = POSES[i++]; }
const foe = (name, k, poses, every = 8, o = {}) => [name, f => at[k][poses[f % poses.length]](), { d: D, low: 2, n: poses.length, every, ...o }];
/** A foe that is put together on the screen, at (0, 0) of a made-up wild. */
const built = (name, state, n = 8) => [name, paint((g, x, y, f) => { const ws = { t: 8 + f * 6, wild: { on: { a: { x: 0, y: 0, dx: 1, dy: 0, z: 0, hurt: 0, i: 0, ...state(f) } }, puffs: [], drops: [] } }, list = []; foesThings(g.ctx, ws, -x, -y, (v, draw) => list.push({ v, draw }), () => true); list.sort((a, b) => a.v - b.v).forEach(q => q.draw()); }), { n, every: 9 }];
const drop = k => paint((g, x, y, f) => foeFloor(g.ctx, { t: 60 + f * 8, wild: { on: {}, puffs: [], drops: [{ x: 0, y: 0, k, t: 0 }] } }, -x, -y + 8));
// ---- the little helpers
const helper = (name, job, pose, fur = 0, every = 8, carry = '', dir = 'down') => [name, f => mini(job, pose, dir, f, fur, carry), { d: 1, low: 12, n: 4, every }];
const load = (name, k) => [name, paint((g, x, y) => drawLoad(g.ctx, { thing: k, x, y, dir: 'right', fell: -1 }, 0, 0))];
// ---- the King
const fight = (o) => paint((g, x, y, f) => {
  const s = { t: 40 + f * 6, x: 0, y: 0, st: 'stand', s: 0, n: 0, phase: 0, face: 1, dir: 1, cracks: [], waves: [], ice: [], lamp: [0, 0], lean: 0, dying: 0, soup: false, to: [120, 0], out: -999, gl: [[-260, 20, 0], [260, 20, 0]], ...o };
  const list = fightThings(g.ctx, { t: s.t, fight: s }, STAGE.x - x, STAGE.y - y);
  list.filter(q => q.y - STAGE.y <= 16).sort((a, b) => a.y - b.y).forEach(q => q.draw());
});
const king = (name, o, n = 6) => [name, fight(o), { n, every: 9 }];
// ---- a part of the castle or its ground, drawn as the game draws it, screen by screen
const scene = ([l, top, r, b], stand = true) => () => {
  const w = r - l, h = b - top, c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d'), g = new G(x), ws = stateOf('Coldcourt'), list = [];
  const viewer = { id: 'nobody', x: (l + r) / 2, y: (top + b) / 2, area: 'planet', keys: {}, tools: [] };
  const tiles = []; for (let j = 0; j * 640 < h; j++) for (let i = 0; i * 960 < w; i++) tiles.push([i * 960, j * 640]);
  const draw = ([u, v], fn) => { x.save(); x.translate(u, v); fn(); x.restore(); };
  x.imageSmoothingEnabled = false;
  for (const q of tiles) draw(q, () => { x.beginPath(); x.rect(0, 0, 960, 640); x.clip(); ART.paint(g, ws, l + q[0], top + q[1] + 26, 900, viewer); });
  if (stand) for (const q of tiles) draw(q, () => { for (const o of ART.standing(g, ws, l + q[0], top + q[1] + 26, 900, viewer, null, { players: {} })) if (o && o.y !== 6405) list.push({ ...o, q }); });
  list.sort((a, b) => a.y - b.y).forEach(o => draw(o.q, () => o.draw()));
  c.fx = w >> 1; c.fy = h; return c;
};
const room = (name, key) => { const [a, b, c, d] = M.ROOMS[key]; return [name, scene([a - M.CAP, b - M.WF - M.CAP, c + M.CAP, d + M.CAP]), { k: 0.4 }]; };
const home = (i) => { const [ox, oy] = origin(i); return [`INSIDE ${HOMES[i].name.replace('THE ', '')}`, inside('Coldcourt', { x: ox + 480, y: oy + 500 }, ox, oy + 26), { k: 0.4 }]; };

const SNOW = [5300, 7560]; // open snow
const HOUSE = ['SOUP HOUSE', 'MITTEN HOUSE', 'BELL MENDER', 'SLED SHOP', 'ICE CUTTER', 'TALL INN', 'TOY MAKER'];
const JOBS = [['COOK', 'cook'], ['SCRUBBER', 'scrub'], ['GUARD', 'guard'], ['WASHER', 'wash'], ['LAMP LIGHTER', 'lamp'], ['PAGE', 'page'], ['STOKER', 'stoker'], ['DUSTER', 'dust'], ['BELL RINGER', 'bell'], ['KNITTER', 'knit'], ['CLERK', 'clerk'], ['SHOVELLER', 'shovel'], ['SMALL ONE', 'kid'], ['BARE HEADED', 'bare'], ['LITTLE KING', 'king']];
const DOES = [['CARRYING', 'carry', 'bare'], ['SKATING', 'skate', 'kid'], ['FALLEN OVER', 'fall', 'cook'], ['PANICKING', 'panic', 'page'], ['SITTING', 'sit', 'wash'], ['ASLEEP', 'sleep', 'stoker'], ['HOLDING UP', 'hold', 'guard'], ['REACHING', 'reach', 'dust'], ['CLIMBING', 'climb', 'bell'], ['GIVING', 'give', 'page'], ['DRILLING', 'drill', 'guard'], ['SALUTING', 'salute', 'guard'],
  ['HOPPING', 'hop', 'kid'], ['THROWING SNOW', 'throw', 'kid'], ['DANCING', 'dance', 'lamp'], ['WARMING', 'warm', 'clerk'], ['SHIVERING', 'shiver', 'bare'], ['MELTING', 'melt', 'bare'], ['DIPPING', 'dip', 'wash'], ['SINGING', 'sing', 'bell'], ['CHEERING', 'cheer', 'shovel'], ['KNITTING', 'knit', 'knit'], ['SHOVELLING', 'shovel', 'shovel'], ['STOKING', 'stoke', 'stoker'], ['SCRUBBING', 'scrub', 'scrub'], ['FOLDING', 'fold', 'wash'], ['SAWING', 'saw', 'scrub'], ['FEASTING', 'feast', 'cook']];

export default [
  ['CREATURES', SNOW, [
    foe('SNOW DIGGER', 'burrow', ['flop', 'dig'], 12), foe('SNOW DIGGER, LEAPING', 'burrow', ['leap'], 8, { air: 24 }), foe('ICE HOUND', 'hound', ['run0', 'run1'], 7), foe('ICE HOUND, CROUCHED', 'hound', ['crouch', 'dash', 'skid'], 14),
    foe('FROST JELLY', 'jelly', ['bob0', 'bob1'], 16, { air: 44 }), foe('FROST JELLY, SWOLLEN', 'jelly', ['swell', 'drop', 'dizzy', 'cling'], 18, { air: 24 }), foe('TUSKER', 'tusker', ['walk0', 'walk1'], 12), foe('TUSKER, CHARGING', 'tusker', ['paw', 'charge', 'stuck'], 16),
    foe('SNOW NEST', 'nest', ['sit', 'gape'], 30), foe('SCALDLING', 'scald', ['hop', 'puff', 'dart', 'pant'], 9), built('ICE EEL', f => ({ k: 'eel', st: 'idle', t: f * 4 })), foe('EEL HEAD, BITING', 'eelhead', ['shut', 'open'], 14),
    foe('SITTING STONE', 'crab', ['stone']), foe('STONE CRAB', 'crab', ['side0', 'side1'], 10), foe('STONE CRAB, CLAWS UP', 'crab', ['raise', 'jam'], 24), foe('ICE BAT', 'bat', ['flap0', 'flap1'], 5, { air: 60 }), foe('ICE BAT, HANGING', 'bat', ['hang', 'fall', 'jam'], 22, { air: 40 }),
    foe('WALKING ARMOUR', 'armour', ['walk0', 'walk1'], 12), foe('ARMOUR, CLUB UP', 'armour', ['stand', 'lift', 'jam'], 24), foe('BITING TRUNK', 'mimic', ['idle', 'creak'], 26), foe('BITING TRUNK, OPEN', 'mimic', ['bite', 'hop'], 12), foe('LINT', 'lint', ['hop', 'puff'], 12), foe('LINT, ROLLING', 'lint', ['roll0', 'roll1', 'fray'], 8),
  ]],
  ['THE THREE BIG ONES', SNOW, [
    foe('THE LOST WASH', 'heap', ['sit', 'squat', 'jump'], 18), built('LOST WASH, SOCK ARM', f => ({ k: 'heap', st: 'lean', side: 1, t: 20 + f * 3 })), foe('LOST WASH, OPEN', 'heap', ['open']),
    foe('THE OLD KETTLE', 'kettle', ['shut', 'boil0', 'boil1'], 14), foe('OLD KETTLE, RUNNING', 'kettle', ['run0', 'run1'], 7), foe('OLD KETTLE, DRY', 'kettle', ['dry']), built('KETTLE STEAM SPOUT', f => ({ k: 'kettle', st: 'spout', t: 4 + f * 4, jets: [[90, 20], [170, -10]] }), 6),
    foe('THE PALE PIKE', 'pike', ['leap']), foe('PALE PIKE, STUCK', 'pike', ['stuck0', 'stuck1'], 16),
    ...['RED', 'BLUE', 'GOLD', 'GREEN'].map((c, i) => foe(`${c} SOCK`, 'sock', [String(i)])),
  ]],
  ['THE ICE KING', SNOW, [
    king('THE KING', {}), king('KING, WALKING', { st: 'walk' }), king('KING, SCEPTRE SWEEP', { st: 'sweep', s: 50 }), king('KING, STAMPING', { st: 'lift', s: 30 }), king('KING, CHEST OPEN', { st: 'reel', s: 40 }),
    king('KING, COAT FLUNG', { phase: 1, st: 'swept', s: 30 }), king('KING, UNDER THE LAMP', { phase: 2, st: 'reel', s: 60 }),
    king('HELMET AND GLOVES', { phase: 3, st: 'float' }), king('HELMET, STUCK', { phase: 3, st: 'stuck', s: 140, soup: true }), king('THE EMPTY CLOTHES', { phase: 3, st: 'empty', s: 200, fallAt: [0, 0] }),
    ['KING ICE SPIKES', () => sm('spike'), { d: D }], ['KING ICICLE', () => sm('icicle'), { d: D }], ['SMASHED ICICLE', () => sm('smash'), { d: D }], ['FLOOR CRACK', () => sm('crack'), { d: D }], ['HOLE IN THE FLOOR', () => sm('hole'), { d: D }],
    ['KING GLOVE', () => pc('glove'), { d: D }], ['KING HEAD', () => pc('head'), { d: D }], ['KING SCEPTRE', () => pc('sceptre'), { d: D }],
  ]],
  ['THE LITTLE HELPERS', SNOW, [...JOBS.map(([n, j], i) => helper(n, j, 'walk', i % 4, 7)), ...[0, 1, 2, 3].map(c => helper(`STANDING ${['BLUE', 'DEEP BLUE', 'PALE BLUE', 'VIOLET'][c]}`, 'bare', 'idle', c, 14))]],
  ['HELPERS AT WORK', SNOW, DOES.map(([n, p, j], i) => helper(n, j, p, i % 4, p === 'sleep' || p === 'sit' ? 30 : 9, p === 'idle' ? 'lantern' : ''))],
  ['THINGS THEY HOLD', SNOW, [...[['WITH SOUP', 'soup', 'cook'], ['WITH A MITTEN', 'mitten', 'knit'], ['WITH A LETTER', 'letter', 'page'], ['WITH A LANTERN', 'lantern', 'lamp'], ['WITH A SHEET', 'sheet', 'wash'], ['WITH AN OAR', 'oar', 'scrub']].map(([n, c, j], i) => helper(`HELPER ${n}`, j, 'walk', i % 4, 8, c, 'right')),
    load('CARRIED LOG', 'log'), load('CARRIED MITTEN', 'mitten'), load('CARRIED KEY', 'key'), load('CARRIED SPOON', 'spoon'), load('CARRIED CARPET', 'carpet'), load('CARRIED MIRROR', 'mirror'), load('CARRIED PILLOW', 'pillow'),
  ]],
  ['BLACK PINES AND WOOD', SNOW, [
    ...[0, 1, 2, 3, 5].map((v, i) => t(NATURE, `SNOW PINE ${i + 1}`, 'pine', v)), ...some(COUNTRY, 'BLACK PINE', 'gloom', [0, 1, 2, 3]), ...some(COUNTRY, 'DEAD TREE', 'dead', [0, 1, 2]), ...some(COUNTRY, 'STUMP', 'stump', [0, 1]), ...some(COUNTRY, 'BLUE CAPS', 'cap', [0, 1, 2]),
  ]],
  ['LOW PLANTS', SNOW, [
    ...some(NATURE, 'BERRY BUSH', 'berry', [0, 1, 2]), ...some(NATURE, 'FROST FERN', 'fern', [0, 1, 2, 3]), ...some(COUNTRY, 'MOSS CUSHION', 'moss', [0, 1, 2, 3]), ...some(COUNTRY, 'REEDS', 'reed', [0, 1, 2]), ...some(COUNTRY, 'SHORE WEED', 'kelp', [0, 1, 2]), ...some(COUNTRY, 'DRIFTWOOD', 'driftwood', [0, 1, 2]),
  ]],
  ['ICE', SNOW, [...some(COUNTRY, 'ICE TOWER', 'serac', [0, 1, 2, 3]), ...some(COUNTRY, 'ICE BLADE', 'blade', [0, 1, 2]), ...some(COUNTRY, 'LAKE ICE BLOCK', 'block', [0, 1, 2]), ...some(NATURE, 'SNOW BANK', 'snowbank', [0, 1, 2])]],
  ['ROCKS AND BONES', SNOW, [...some(NATURE, 'SNOW ROCK', 'rock', [0, 1, 2, 3, 4]), ...some(COUNTRY, 'BASALT', 'basalt', [0, 1, 2, 3]), ...some(COUNTRY, 'SHORE BOULDER', 'boulder', [0, 1, 2]), ...some(COUNTRY, 'OLD RIBS', 'rib', [0, 1]), ...some(COUNTRY, 'HOT GEYSER', 'geyser', [0, 1])]],
  ['VILLAGE HOUSES', SNOW, HOUSE.flatMap((n, i) => [t(VILLAGE, n, 'home', i * 2), t(VILLAGE, `${n}, LIT`, 'home', i * 2 + 1)])],
  ['HOUSE SIGNS', SNOW, HOUSE.map((n, i) => t(VILLAGE, `SIGN, ${n.replace('TALL ', '')}`, 'board', i))],
  ['STREET THINGS', SNOW, [
    ...some(NATURE, 'STREET LAMP', 'lampost', [0, 1, 2]), t(NATURE, 'SNOWMAN', 'snowman'), t(NATURE, 'OUTDOOR STOVE', 'stove'), ...some(NATURE, 'SLEDGE', 'sledge', [0, 1, 2, 3]), ...some(NATURE, 'LOG PILE', 'log', [0, 1, 2]), ...some(VILLAGE, 'WOOD PILE', 'woodpile', [0, 1]), ...some(VILLAGE, 'SAW TRESTLE', 'trestle', [0, 1]), t(VILLAGE, 'FIRE PIT', 'firepit'),
    ['BONFIRE', paint((g, x, y, f) => { const ws = stateOf('Coldcourt'), was = [ws.step, ws.won]; ws.step = 8; ws.won = true; try { const [a, b] = M.FIRE; ART.standing(g, ws, a - x, b - y + 26, 900 + f * 8, { id: 'nobody', x: -1e6, y: -1e6, area: 'planet', keys: {}, tools: [] }, null, { players: {} }).filter(o => o.y === b).forEach(o => o.draw()); } finally { [ws.step, ws.won] = was; } }), { n: 6, every: 6 }],
  ]],
  ['THE KINGS NOTICES', SNOW, [...['SIGN: DO NOT LOOK', 'SIGN: NOT SOUP', 'SIGN: MINE', 'SIGN: THAT FIRE', 'SIGN: NO', 'SIGN: ALL WARM THINGS'].map((n, i) => t(NATURE, n, 'sign', i)), ['TICKET BOX', thing(FURNITURE, 'stand', 0), { d: D, low: 5 }]]],
  ['CASTLE OUTSIDE', SNOW, [
    ...['CASTLE TOWER 1', 'CASTLE TOWER 2', 'CASTLE TOWER 3', 'CASTLE TOWER 4', 'GATE TOWER'].map((n, i) => t(NATURE, n, 'tower', i)),
    ...ROOFTOP.map((p, i) => own(`ROOF PIECE ${i + 1}`, 'roof' + i, 34, 48, () => p(17, 48))),
    own('PORTCULLIS', 'port', 54, 60, () => MACHINES.portcullis.p(0, 27, 60)), t(MACHINES, 'SIDE GATE', 'sidegate'),
    own('OPEN DOORWAY', 'arch0', 60, 40, () => arch(48, '#7c8acc', false, 30, 40)), own('SHUT DOOR', 'arch1', 60, 40, () => arch(48, '#7c8acc', true, 30, 40)),
  ]],
  ['GATE AND BRIDGE', SNOW, [['CASTLE GATE AND WALL', scene([7200, 6240, 8400, 6860]), { k: 0.5 }], ['THE BRIDGE', scene([7500, 6760, 8100, 7180], false), { k: 0.5 }]]],
  ['CASTLE ROOMS', null, [room('GATE HALL', 'gate'), room('GREAT KITCHEN', 'kitchen'), room('CASTLE YARD', 'yard'), room('PORTRAIT GALLERY', 'gallery')]],
  ['LAUNDRY AND STAIRS', null, [room('LAUNDRY 1', 'wash1'), room('LAUNDRY 2', 'wash2'), room('BELL STAIRS', 'bells'), room('ARMOURY', 'arms')]],
  ['UPPER CASTLE', null, [room('ROYAL BEDROOM', 'bed'), room('THRONE HALL', 'throne'), room('STAFF ROOMS', 'staff'), room('CRAWL WAY', 'crawl')]],
  ['INSIDE THE HOUSES', null, HOMES.map((_, i) => home(i))],
  ['WALL THINGS', null, [
    ...some(HANGING, 'BANNER', 'banner', [0, 1, 2]), ...some(HANGING, 'CASTLE WINDOW', 'window', [0, 1, 2]), ...some(HANGING, 'WALL SHELF', 'shelf', [0, 1]), t(HANGING, 'HANGING PANS', 'pans'), t(HANGING, 'WALL CLOCK', 'clock'), ...some(HANGING, 'NOTICE BOARD', 'notice', [0, 1]), ...some(HANGING, 'TOWEL RAIL', 'towels', [0, 1]),
    t(HANGING, 'WALL CANDLE', 'sconce'), t(HANGING, 'CROSSED SPEARS', 'spears'), t(HANGING, 'PULL ROPE', 'rope'), ...some(HANGING, 'CHILD DRAWING', 'drawing', [0, 1, 2]), t(HANGING, 'SOUP HATCH', 'hatch', 0), t(HANGING, 'SOUP HATCH, SHUT', 'hatch', 1), ...some(HANGING, 'KING PORTRAIT', 'portrait', [0, 1, 2, 3]),
  ]],
  ['KITCHEN THINGS', null, [t(FURNITURE, 'BIG HEARTH', 'hearth'), ...some(FURNITURE, 'CAULDRON', 'cauldron', [0, 1, 2]), t(FURNITURE, 'COOKING TABLE', 'table', 0), t(FURNITURE, 'FEAST TABLE', 'table', 1), t(FURNITURE, 'PLATE RACK', 'plates', 0), t(FURNITURE, 'PLATE STACK', 'plates', 1), ...some(FURNITURE, 'SACK', 'sack', [0, 1, 2]), t(FURNITURE, 'GIANT CARROT', 'carrot'), ...some(FURNITURE, 'BASKET', 'basket', [0, 1, 2]), ...some(FURNITURE, 'CRATE', 'crate', [0, 1, 2]), ...some(FURNITURE, 'CASK', 'cask', [0, 1])]],
  ['HALL FURNITURE', null, [t(FURNITURE, 'TICKET TABLE', 'machine'), t(FURNITURE, 'LONG BENCH', 'bench', 0), t(FURNITURE, 'LONG BENCH 2', 'bench', 1), t(FURNITURE, 'COAT RACK', 'rack'), t(FURNITURE, 'UMBRELLA STAND', 'umbrella'), ...some(FURNITURE, 'PILLAR', 'pillar', [0, 1]), t(FURNITURE, 'CANDLE, SHORT', 'candle', 0), t(FURNITURE, 'CANDLE, TALL', 'candle', 1), t(FURNITURE, 'YARD STATUE', 'statue'), t(FURNITURE, 'THE THRONE', 'throne'), ...some(FURNITURE, 'DINING CHAIR', 'chair', [0, 1]), t(FURNITURE, 'SLEEPING TUSKER', 'tusker', 0), t(FURNITURE, 'TUSKER, ONE EYE', 'tusker', 1)]],
  ['ROOM FURNITURE', null, [...some(FURNITURE, 'WASH TUBS', 'tubs', [0, 1]), ...some(FURNITURE, 'SOAP', 'soap', [0, 1, 2]), t(FURNITURE, 'LINE POLE', 'mast'), ...some(FURNITURE, 'CURTAIN', 'curtain', [0, 1]), t(FURNITURE, 'PAINTERS EASEL', 'easel'), ...some(FURNITURE, 'SHIELD RACK', 'shieldrack', [0, 1]), ...[0, 1, 2, 4].map((v, i) => t(FURNITURE, `ICE SUIT ${i + 1}`, 'suit', v)), t(FURNITURE, 'ROYAL BED', 'bed'), ...some(FURNITURE, 'CUSHION', 'cushion', [0, 1]),
    ...some(FURNITURE, 'STAFF BUNK', 'bunk', [0, 2, 4]), t(FURNITURE, 'SMALL STOVE', 'ministove'), t(FURNITURE, 'BOILER', 'boiler'), ...some(FURNITURE, 'SMALL TABLE', 'minitable', [0, 1, 2])]],
  ['PUZZLE MACHINES', null, [t(MACHINES, 'BELL LIFT', 'lift'), t(MACHINES, 'WEIGHING PAN', 'pan', 0), t(MACHINES, 'PAN, FULL', 'pan', 1), t(MACHINES, 'BRASS BELL', 'bell', 0), t(MACHINES, 'SILVER BELL', 'bell', 1), t(MACHINES, 'GREAT BELL', 'bell', 2), ...some(MACHINES, 'PIPE FLAP', 'flap', [0, 1, 2]), t(MACHINES, 'STOVE RING', 'ring', 0), t(MACHINES, 'STOVE RING, LIT', 'ring', 1),
    ...some(MACHINES, 'THING IN THE WASH', 'washing', [0, 1, 2, 3]), t(MACHINES, 'RIDING TUB', 'tub'), t(MACHINES, 'PLANK BRIDGE', 'plank'), t(MACHINES, 'SOUP BOWL', 'bowl'), t(MACHINES, 'WINCH', 'winch', 0), t(MACHINES, 'CHANDELIER', 'chandelier', 0), t(MACHINES, 'CHANDELIER, BROKEN', 'chandelier', 1)]],
  ['THINGS TO PICK UP', null, [['HEART', drop('heart'), { n: 4, every: 9 }], ['KETTLE PIECE', drop('part'), { n: 4, every: 9 }], t(MACHINES, 'BOWL OF SOUP', 'bowl')]],
];
