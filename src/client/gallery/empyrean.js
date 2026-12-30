// Every piece of Empyrean (the clouds and the fire, the town of Veldt, the Puppet Master), for the Test world's hall.

import * as E from '../../sim/empyrean.js';
import * as P from '../../sim/puppet.js';
import * as V from '../../sim/veldt.js';
import * as F from '../../sim/gatefight.js';
import * as H from '../../sim/heaven.js';
import * as Bo from '../../sim/veldtboss.js';
import { HOUSES, KINDS } from '../../sim/veldttown.js';
import { roomsOf } from '../../sim/veldtrooms.js';
import { town } from '../../sim/veldtlink.js';
import { TAKES } from '../../sim/story.js';
import { CLOTH, OX, OY } from '../../sim/veldtplace.js';
import { stateOf } from '../../sim/testworld.js';
import { G } from '../g.js';
import { loadOutfitArt } from '../outfitart.js';
import * as Land from '../empyreanlands.js';
import { peeper } from '../citizenart.js';
import { building } from '../veldthouses.js';
import * as Pr from '../veldtprops.js';
import * as M from '../veldtmarks.js';
import { doll, strings, goods, vary } from '../veldtdolls.js';
import { BRIDGE } from '../veldtground.js';
import * as Rm from '../veldtroomart.js';
import * as Roof from '../veldtroofart.js';
import * as Under from '../veldtunder.js';
import * as Loom from '../veldtbossart.js';
import { artVeldt, toolArt } from '../veldtart.js';
import { paintCity } from '../cityart.js';
import { fringe } from '../cityhem.js';
import { gatePuppet } from '../cityfolk.js';
import { paintFight, standingFight } from '../gatefightart.js';
import { paintStage, overStage, paintGates, paintMask, paintMaster, paintHat, maskGrid, tentacle, NECK } from '../puppetart.js';
import { paintHeaven } from '../heavenart.js';
import { drawWings } from '../worngear.js';
import { memoryPause } from '../pauseart.js';
import { captain } from '../tidemotherart.js';
import { BugDesktop } from '../bugdesktop.js';
import { paint, many, tile } from './kit.js';

const S = V.Story;
const PIP = await new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = 'assets/pip.png'; });
await loadOutfitArt(src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; })).catch(() => {}); // (your own doll wears your coat)
const CLOUD = [42500, 7600], HELL = [11000, 20000], TOWN = [18000, 11500]; // calm pieces of the ground
const twn = () => town(stateOf('Empyrean'));

// ---- helpers
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
/** A picture cut to what is in it; its foot is the middle of its bottom edge. */
function trim(c) {
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return null; const p = canvas(x1 - x0 + 1, y1 - y0 + 1); p.getContext('2d').drawImage(c, -x0, -y0); p.fx = p.width >> 1; p.fy = p.height; return p;
}
/** A drawing of the whole screen (960 by 640). */
function screen(draw) { const c = canvas(960, 640), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false; draw(new G(x)); return c; }
/** Only what `with_` paints and `without` does not. */
function only(with_, without, box = [0, 0, 960, 640]) {
  const a = screen(with_), b = screen(without), A = a.getContext('2d').getImageData(0, 0, 960, 640), B = b.getContext('2d').getImageData(0, 0, 960, 640).data;
  const u = new Uint32Array(A.data.buffer), v = new Uint32Array(B.buffer), out = canvas(box[2], box[3]);
  for (let i = 0; i < u.length; i++) if (u[i] === v[i]) u[i] = 0;
  a.getContext('2d').putImageData(A, 0, 0); out.getContext('2d').drawImage(a, -box[0], -box[1]); return trim(out);
}
/** A part [x, y, w, h] of the screen, for rooms and stages. */
const part = (draw, box) => { const c = screen(draw), p = canvas(box[2], box[3]); p.getContext('2d').drawImage(c, -box[0], -box[1]); return trim(p); };
const clip = (g, x, y, w, h, draw) => { g.ctx.save(); g.ctx.beginPath(); g.ctx.rect(x, y, w, h); g.ctx.clip(); draw(); g.ctx.restore(); };
/** A picture drawn in dots, standing `low` dots into the ground. */
const art = (name, how, d = 4, low = 4, more = {}) => [name, f => how(f), { d, low, ...more }];

// ---- the clouds and the fire
const of = (name, kind, v, more) => art(name, () => Land.MAKE[kind](v, more));
const LAND_GROWS = [
  of('COTTON TREE', 'cotton', 2), of('CROOK FERN', 'fern', 1), of('GILT TREE', 'gilt', 2), of('SPINDLE TREE', 'spindle', 2), of('GOLD BRACKEN', 'bracken', 1), of('WEEPING TREE', 'weeping', 2), of('PALE PLUM', 'plum', 1), of('PETAL BUSH', 'petal', 1),
  of('ICE CRYSTALS', 'crystal', 2, 0), of('VIOLET CRYSTALS', 'crystal', 2, 1), of('GLASS TREE', 'glass', 1), of('SHARD FAN', 'fan', 1),
];
const FIRE_GROWS = [of('CHARRED TREE', 'charred', 2), of('ASHEN TREE', 'ashen', 1), of('BURNT STUMP', 'snag', 1), of('EMBER BUSH', 'ember', 1), of('COAL TREE', 'coal', 1), of('FIRE THORNS', 'thorns', 1), of('GLASS CRAG', 'crag', 2), of('SLATE CRAG', 'slate', 1)];
const vent = hot => paint((g, x, y, f) => { Land.ventMouth(g.ctx, x, y - 44, hot, 0, 0); if (hot) Land.ventFire(g.ctx, x, y - 44, f * 5, 0, 0); });
const GROUND_THINGS = [of('HEAVEN PILLAR', 'pillar', 0), of('FEATHER TREE', 'feathered', 1), of('LITTLE CLOUD', 'cloudlet', 0)];
const FIRE_THINGS = [
  of('HELL SPIRE', 'spire', 0), of('HANGING CHAIN', 'chain', 0), of('RECORD OF HARM', 'record', 0), ['FIRE VENT, BURNING', vent(1), { n: 6, every: 6 }], ['FIRE VENT, BANKED', vent(0)], of('RECORD OF HELP', 'record', 1),
];

// ---- animals
const ANIMALS = [
  ['PEEPER', f => peeper(f), { d: 1, low: 6, n: 8, every: 5 }],
  ...['RED', 'GOLD', 'BLUE', 'CREAM', 'BROWN'].flatMap((n, c) => [art(`${n} YARNBACK`, f => Pr.goatArt(c, [0, 1, 0, 2][f % 4]), 4, 4, { n: 4, every: 8 })]),
  art('YARNBACK, GRAZING', () => Pr.goatArt(0, 0, true)),
  ...[0, 1, 2].flatMap(v => [art(`${['CREAM', 'CLAY', 'TEAL'][v]} BIRD`, () => Pr.birdArt(0, v)), art(`${['CREAM', 'CLAY', 'TEAL'][v]} BIRD, FLYING`, f => Pr.birdArt(1 + f % 2, v), 4, 0, { n: 2, every: 6, air: 60 })]),
];

// ---- the dolls of the town
const NAME = { peg: 'PEG DOLL', joint: 'JOINTED DOLL', sack: 'SACK DOLL', horner: 'HORN DOLL', drum: 'DRUM DOLL', pot: 'POT DOLL', faces: 'MASK DOLL', spool: 'SPOOL DOLL', cushion: 'PIN CUSHION DOLL' };
const Q = {}; for (const [q, list] of Object.entries(KINDS)) for (const k of list) Q[k] ??= q;
const folk = (name, kind, q, v, pose, more = {}) => art(name, f => doll(kind, q, v, pose, f % 4), 2, 4, { n: 4, every: 11, ...more });
const WORKERS = Object.keys(NAME).map(k => folk(`${NAME[k]} AT WORK`, k, Q[k], 0, 'work'));
const FREE = Object.keys(NAME).map(k => folk(`${NAME[k]} WALKING`, k, Q[k], 1, 'walk', { every: 8 }));
const strung = (name, kind, q) => [name, paint((g, x, y, f) => { const c = doll(kind, q, 0, 'work', f % 4); g.ctx.drawImage(c, x - 40, y - 84, c.width * 2, c.height * 2); strings(g.ctx, x, y - 72, 0, 0, f * 5); }), { n: 4, every: 8 }];
const POSES = [
  strung('DOLL ON ITS STRINGS', 'peg', 'gate'), folk('DOLL HANGING', 'joint', 'gate', 2, 'hang'), folk('DOLL SITTING', 'sack', 'wool', 0, 'sit'), folk('DOLL LOOKING UP', 'pot', 'dye', 2, 'look'), folk('DOLL PLAYING', 'horner', 'wool', 2, 'play', { every: 8 }),
  ...['gate', 'wool', 'dye', 'loom'].map((q, k) => folk(`${['WOOD', 'BAND', 'PAINT', 'COSTUME'][k]} QUARTER SACK DOLL`, 'sack', q, 2, 'look')),
  art('DOLL UNDER SNOW', () => vary(doll('horner', 'wool', 0, 'work', 0), 'snow'), 2), art('GREY DOLL', () => vary(doll('pot', 'dye', 0, 'work', 0), 'grey'), 2),
  folk('LITTLE GUIDE DOLL', 'peg', 'dye', 4, 'walk', { every: 8 }),
  ...[0, 1, 2, 3].map(q => [`CARRIER ${q + 1}`, paint((g, x, y, f) => { const c = doll(KINDS[S.QNAME[q]][q % 4], S.QNAME[q], q, 'carry', 0), w = goods(q), up = (f % 2) * 2; g.ctx.drawImage(c, x - 40, y - 84 - up, 80, 92); g.ctx.drawImage(w, x - 30, y - 54 - up, 60, 28); }), { n: 2, every: 10 }]),
];
/** Things veldtart draws itself: the town's own list at (x, y), only what stands on that line. */
const townAt = (name, wx, line, half, step, set = {}, o = {}, near = 0.5) => [name, paint((g, x, y, f) => {
  const t = { ...twn(), step, won: false, t: 900 + f * 8, ...set }, cx = Math.round(wx - x), cy = Math.round(line + 26 - y);
  clip(g, x - half, y - 500, half * 2, 640, () => artVeldt.standing(g, t, cx, cy, 900 + f * 8, null).filter(q => Math.abs(q.y - line) < near).forEach(q => q.draw()));
}), o];
const five = [0, 1].map(i => { const t = { five: { o: i, h: [[0, 0, 'down', 0]], k: 9, n: 0 } }, a = V.fiveAt({ ...t }, 0); return townAt(i ? 'YOUR DOLL, SECOND COAT' : 'DOLL OF YOU', a.x, a.y - 26, 34, S.FIVE, t); });

// ---- the guards
const g2 = (name, how, o = {}) => art(name, how, 2, 4, { n: 2, every: 14, ...o });
const GUARDS = [
  g2('SHIELD GUARD', f => M.shieldArt('front', 'go', f % 3)), g2('SHIELD GUARD, SIDE', f => M.shieldArt('side', 'go', f % 3)), g2('SHIELD GUARD, BACK', f => M.shieldArt('back', 'go', f % 3)), g2('SHIELD GUARD, TIRED', () => M.shieldArt('front', 'rest', 0), { n: 1 }),
  g2('JACK IN HIS BOX', f => M.boxArt(f % 4, false), { n: 4, every: 8 }), g2('JACK LEAPING', f => M.jackArt('up', f % 2)), g2('JACK, TIRED', () => M.jackArt('rest', 0), { n: 1 }),
  g2('TEAL TWIN', f => M.twinArt(1, 'go', f % 3)), g2('PURPLE TWIN', f => M.twinArt(0, 'go', f % 3)), g2('TWIN WINDING UP', () => M.twinArt(0, 'wind', 0), { n: 1 }),
  g2('SPITTER', f => M.spitArt('go', f % 2)), g2('SPITTER WINDING UP', () => M.spitArt('wind', 0), { n: 1 }),
  g2('PORTER', f => M.porterArt('front', 'go', f % 3)), g2('PORTER, SIDE', f => M.porterArt('side', 'go', f % 3)), g2('PORTER, BACK', f => M.porterArt('back', 'go', f % 3)), g2('PORTER, TIRED', () => M.porterArt('front', 'rest', 0), { n: 1 }),
  g2('BRIDGE GUARD', f => M.guardArt(f % 2)),
];

// ---- the three gate puppets
const PUP = ['THE HINGE', 'THE LONG MASK', 'THE MARIONETTE'], PULL = ['WINCH', 'MIRROR', 'ANVIL'];
const gp = (i, o) => paint((g, x, y, f) => gatePuppet(g.ctx, i, x, y - 200, f * 6, 3, { ...o, top: y - 440 }));
const gf = (i, more = {}) => ({ gf: { i, t: 100, haz: [], cut: [false, false, false], hold: null, n: 0, px: 0, ...more } });
const haz = (name, i, h, o = {}) => [name, f => only(g => paintFight(g, gf(i, { haz: [{ life: 60, t: 20, ...h }] }), 30), g => paintFight(g, gf(i), 30), h.k === 'gaze' ? [0, 210, 960, 430] : undefined), { d: 1, ...o }];
const post = (name, i, cut) => [name, () => { const P0 = F.ARENAS[i].posts, was = P0[0], cuts = [cut, false, false]; const a = () => screen(g => paintFight(g, gf(i, { cut: cuts }), 30)); return only(g => g.ctx.drawImage(a(), 0, 0), g => { P0[0] = [-2000, -2000]; try { paintFight(g, gf(i, { cut: cuts }), 30); } finally { P0[0] = was; } }, [480 + was[0] - 60, 320 + was[1] - 130, 120, 150]); }, { d: 1 }];
const PUPPETS = [
  ...[0, 1, 2].flatMap(i => [[PUP[i], gp(i, {}), { n: 6, every: 8, k: 0.6 }], [`${PUP[i]}, ANGRY`, gp(i, { angry: true, gazing: i === 1 }), { n: 6, every: 8, k: 0.6 }]]),
  ...[0, 1, 2].flatMap(i => [post(PULL[i], i, false), post(`${PULL[i]}, CUT`, i, true)]),
  ['GALLERY PILLAR', paint((g, x, y) => standingFight(gf(1)).slice(0, 1).forEach(o => { g.ctx.save(); g.ctx.translate(x - (480 + (F.PILLARS[0][0] + F.PILLARS[0][2]) / 2), y - (o.y - F.STAGE.y + 320)); o.draw(g.ctx); g.ctx.restore(); }))],
];
const THROWN = [
  haz('TRAPDOOR, RATTLING', 0, { k: 'trap', tiles: [11], t: -10 }), haz('TRAPDOOR, OPEN', 0, { k: 'trap', tiles: [11] }), haz('CLAPPING SHUTTER', 0, { k: 'sweep', row: 1, dir: 1, t: 30 }),
  haz('GAZE BEAM', 1, { k: 'gaze', from: 0.5, to: 0.5 }), haz('FLYING IVORY MASK', 1, { k: 'face', face: 0, x: -150, y: 90 }), haz('FLYING RED MASK', 1, { k: 'face', face: 1, x: -150, y: 90 }), haz('FLYING PURPLE MASK', 1, { k: 'face', face: 2, x: -150, y: 90 }),
  haz('FORGE FLARE', 2, { k: 'flare', deck: 2 }), haz('SWINGING WEIGHT', 2, { k: 'swing', y: 100, dir: 1, t: 30 }),
  haz('FALLING HEAD', 2, { k: 'limb', limb: 0, x: 0, y: 100, t: 2 }), haz('FALLING LIMB', 2, { k: 'limb', limb: 1, x: 0, y: 100, t: 2 }),
];

// ---- the Unpicker
const boss = more => ({ boss: { ...Bo.fresh(), phase: 'feed', t: 200, ...more }, t: 900 });
const beast = (name, more) => [name, f => { const c = canvas(960, 640), x = c.getContext('2d'); x.imageSmoothingEnabled = false; const ws = boss(more); for (let k = 0; k < 1; k++) Loom.standing(x, ws, Bo.A.x - 480, Bo.A.y - 360, 200 + f * 9).slice(0, 2).forEach(o => o.draw()); return trim(c); }, { d: 1, n: 4, every: 9 }];
const atk = (name, a, o = {}) => [name, () => {
  const c = canvas(960, 640), x = c.getContext('2d'); x.imageSmoothingEnabled = false; const ws = boss({ atk: a }); ws.boss.sh = { x: 0, r: 3, by: 'x' };
  Loom.standing(x, ws, Bo.A.x - 480, Bo.A.y - 360, 200).slice(2).filter(q => q.y < 1e5).forEach(q => q.draw()); return trim(c);
}, { d: 1, ...o }];
const UNPICKER = [
  beast('THE UNPICKER', {}), beast('UNPICKER, SHEARS OPEN', { atk: { k: 'snip', t: 20, x: 0, y: 0 } }), beast('UNPICKER, TIED DOWN', { phase: 'caught', bound: 4, pull: 0 }),
  atk('THROWN SPOOL', { k: 'spool', t: 100, d: 1, y: 0 }), atk('THROWN SHEARS', { k: 'shear', t: 90, d: 1, r: 3 }), atk('FALLING NEEDLES', { k: 'needles', t: 58, p: [[-60, 0], [0, 40], [60, -20]] }),
  ['LOOM SHUTTLE', () => { const c = canvas(960, 640), x = c.getContext('2d'); x.imageSmoothingEnabled = false; const ws = boss({}); ws.boss.sh = { x: 0, r: 3, by: null }; Loom.standing(x, ws, Bo.A.x - 480, Bo.A.y - 360, 200).slice(2).forEach(q => q.draw()); return trim(c); }, { d: 1 }],
  ['UNPICKER ON A ROOF', paint((g, x, y, f) => Loom.lump(g.ctx, x, y - 120, 0, 0, f * 44)), { n: 4, every: 30 }],
];

// ---- the Puppet Master
const stage = (phase, more = () => {}) => { const ws = { puppet: { state: 'fight' }, won: false }; P.startPhase(ws, phase); Object.assign(ws.puppet, { t: 10, haz: [] }); more(ws.puppet); return ws; };
const viewer = { id: 'nobody', x: P.ARENA.x, y: P.ARENA.y, puppet: { hp: 3 }, outfit: 0, kit: { slots: [] } };
const PH = { troupe: 0, duel: 1, pause: 2, shokking: 3, maw: 5, bug: 7, inkbeard: 8, finale: 9 };
const clear = (kind, more, without) => only(g => paintStage(g, stage(PH[kind], more), 40, viewer), g => paintStage(g, stage(PH[kind], without), 40, viewer));
const hz = (name, h, kind = 'duel', o = {}) => [name, f => {
  const draw = list => g => overStage(g, stage(PH[kind], b => { b.haz = list; b.helpers = null; b.bags = null; }), viewer, 20 + f * 4);
  return only(draw([{ x: 0, y: 0, warn: 0, warned: 40, ...h }]), draw([]));
}, { d: 1, n: 3, every: 8, ...o }];
const mask = (name, sad) => [name, paint((g, x, y, f) => {
  const my = y - 190, hung = maskGrid(g, x, my, 1.5);
  NECK.forEach(([dx, dy], k) => { const ax = x + dx, ay = my + dy, bx = ax + (k - 1.5) * 34 + Math.sin(f + k * 1.7) * 7; tentacle(hung, ax, ay, bx, ay + 116, 3, f * 14 + k * 20, 1); });
  paintMask(g, x, my, 1.5, sad);
}), { n: 6, every: 8 }];
const act = (name, kind, more = () => {}) => [name, f => part(g => { const ws = stage(PH[kind], more); paintStage(g, ws, 40 + f * 8, viewer); overStage(g, ws, viewer, 40 + f * 8); }, [0, 0, 960, 600]), { d: 1, k: 0.4, n: 2, every: 20 }];
const MASTER = [
  mask('MIRTH', false), mask('WOE', true),
  ["MASTER'S FACE", paint((g, x, y) => paintMaster(g, x, y - 66, 2))], ["MASTER'S HAT", paint((g, x, y) => paintHat(g, x, y - 6, 5))],
  ['PUPPET MASTER', f => clear('duel', b => { b.me = { x: 0, y: -10, s: 'rest', t: 0 }; b.bags = null; }, b => { b.me = { x: 3000, y: -10, s: 'rest', t: 0 }; b.bags = null; }), { d: 1 }],
  ['MASTER, FALLEN', f => clear('finale', b => { b.cut = b.cut.map(() => true); b.open = 100; b.spot = [0, 40]; }, b => { b.cut = b.cut.map(() => true); b.open = 100; b.spot = [3000, 40]; }), { d: 1 }],
  ['STAGE SANDBAG', () => { const draw = bags => g => overStage(g, stage(0, b => { b.helpers = null; b.bags = bags; }), viewer, 20); return only(draw([{ s: 'up', t: 0, y: 0 }]), draw([]), [70, 0, 270, 560]); }, { d: 1, k: 0.6 }],
  hz('PLAYING CARD', { k: 'shard', look: 'card', vx: 3, vy: 1, r: 12 }), hz('THROWN BELL', { k: 'shard', look: 'bell', vx: 2, vy: 3, r: 14 }), hz('BARBED SHARD', { k: 'shard', vx: 4, vy: 1, r: 10 }),
  hz('SPRUNG JACK BOX', { k: 'spike', pop: true, r: 46 }), hz('FLOOR SPIKES', { k: 'spike', r: 40 }), hz('SAW BLADE', { k: 'beam', vx: 3, x1: 0, x2: 0, y1: -90, y2: 90, w: 30 }),
  hz('STAGE BEAM', { k: 'beam', x1: -130, x2: 130, y1: -20, y2: 20, w: 26 }),
];
const memory = (name, kind, at, { box, ...o } = {}) => [name, f => only(g => paintStage(g, stage(PH[kind], b => { if (at && b.foe) Object.assign(b.foe, at); }), 40 + f * 8, viewer), g => paintStage(g, stage(PH[kind], b => { if (b.foe) b.foe.x = 3000; b.maw = null; b.shok = null; }), 40 + f * 8, viewer), box), { d: 1, n: 3, every: 10, ...o }];
const MEMORY = [
  ['REMEMBERED PAUSE', paint((g, x, y, f) => memoryPause(g, 0, 0, x, y - 60, false, f * 8)), { n: 6, every: 8 }],
  memory('REMEMBERED SHOKKING', 'shokking', { x: 0, y: -20 }), memory('REMEMBERED SOULMAW', 'maw', null, { box: [330, 0, 300, 400] }), ['REMEMBERED BUG', paint((g, x, y, f) => { const b = new BugDesktop(); Object.assign(b, { t: 8 + f * 5 }); g.ctx.translate(x, y); g.ctx.scale(1.6, 1.6); b.drawBug(g, 0, -38, false); }), { n: 2, every: 10 }],
  ['REMEMBERED INKBEARD', f => captain(f, 1), { d: 0.5, n: 4, every: 7 }],
  hz('CURRENT RING', { k: 'ring', rad: 100, gap: 1, arc: 0.9 }, 'bug', { k: 0.8 }), hz('ERROR WINDOW', { k: 'box', bw: 220, bh: 100 }, 'bug'),
];

// ---- the buildings
const BNAME = { market: 'MARKET HALL', dyeshed: 'DYE SHED', barn: 'WOOL BARN', inn: 'INN', school: 'SCHOOL', clinic: 'CLINIC', bakery: 'BAKERY', bell: 'BELL HOUSE', tower: 'WATCH TOWER', guild: 'SPINNERS GUILD', loomhall: 'GREAT HALL', gable: "WEAVER'S HOUSE" };
const ONE = { elder: "ELDER'S HOUSE", shepherd: "SHEPHERD'S HOUSE", weaver: "WEAVER'S HOUSE" };
const house = (b, name, bare = false, how = null) => [name, () => { const c = building(b, bare); return how ? vary(c, how) : c; }, { d: 4, low: 9 }];
const byK = k => HOUSES.find(b => b.k === k);
const QN = { gate: 'WOOD', wool: 'BAND', dye: 'PAINT', loom: 'COSTUME' };
const KN = { lodge: 'LONG HOUSE', tier: 'TWO-ROOF HOUSE', setback: 'STEPPED HOUSE', gable: 'GABLE HOUSE', hut: 'SQUARE HUT', ell: 'WING HOUSE', tent: 'TENT', corner: 'SLANT HOUSE', granary: 'GRANARY', wash: 'WASH HOUSE' };
const kinds = list => list.flatMap(k => Object.keys(QN).flatMap(q => { const b = HOUSES.find(o => o.k === k && o.q === q && !ONE[o.id]); return b ? [house(b, `${QN[q]} ${KN[k]}`)] : []; }));
const byId = id => HOUSES.find(b => b.id === id);
const HOMES = [...kinds(['lodge', 'tier', 'setback', 'gable']), ...['elder', 'shepherd', 'weaver'].map(id => house(byId(id), ONE[id]))];
const HOMES2 = [...kinds(['hut', 'ell', 'tent', 'corner']), house(byId('elder'), "ELDER'S HOUSE, SNOW", false, 'snow'), house(byId('elder'), "ELDER'S HOUSE, GREY", false, 'grey'), house(byId('elder'), "ELDER'S, UNPICKED", true), house(byK('inn'), 'INN, UNPICKED', true), house(byK('loomhall'), 'GREAT HALL, UNPICKED', true)];
const PUBLIC = [...['market', 'barn', 'inn', 'school', 'clinic', 'bakery', 'bell', 'tower', 'guild', 'loomhall', 'dyeshed'].map(k => house(byK(k), BNAME[k])), ...kinds(['granary', 'wash'])];
// ---- street things
const PN = { lamp: 'STREET LAMP', bench: 'BENCH', sign: 'SIGNPOST', barrel: 'BARREL', wheel: 'SPINNING WHEEL', pot: 'FLOWER POT', line: 'WASH LINE', urn: 'URN', jars: 'JARS', cart: 'CART', crates: 'CRATES', bales: 'BALES', trough: 'TROUGH', coop: 'COOP', hay: 'HAY STACK', rack: 'DRYING RACK', vat: 'DYE TUB', statue: 'STATUE', loom: 'OUTDOOR LOOM', kiosk: 'KIOSK', well: 'SMALL WELL', pole: 'PRAYER POLE', stone: 'STANDING STONE', sheaf: 'SHEAF', fire: 'CAMP FIRE', plume: 'PLUME TREE', bush: 'BUSH', stump: 'STUMP', rock: 'ROCK' };
const prop = (k, looks) => looks.map((v, i) => art(looks.length > 1 ? `${PN[k]} ${i + 1}` : PN[k], () => Pr.prop(k, v), 4, 4));
const PLANTS = [
  ...prop('plume', [0, 1, 2, 5]), ...prop('bush', [0, 1, 3]), ...many('FLOWER DRIFT', 4, v => Pr.bloom(v), { d: 4, low: 2 }), ...many('LONG GRASS', 3, v => Pr.tuft(v), { d: 4, low: 2 }),
  ...prop('stump', [0, 1]), ...prop('rock', [0, 1, 2]), art('PLUME TREE, SNOW', () => vary(Pr.prop('plume', 0), 'snow')), art('PLUME TREE, AUTUMN', () => vary(Pr.prop('plume', 2), 'fall')),
];
const STREET = [
  ...prop('lamp', [0, 1, 2]), ...prop('sign', [0, 1]), ...prop('bench', [0, 1]), ...prop('statue', [0, 1, 2]), ...prop('kiosk', [0, 2, 3]), ...prop('cart', [0, 1]), ...prop('well', [0]), ...prop('pole', [0, 1]), ...prop('stone', [0, 1]), ...prop('fire', [0]),
];
const GOODS = [
  ...prop('barrel', [0, 1]), ...prop('crates', [0, 1, 2]), ...prop('bales', [0, 1]), ...prop('pot', [0, 1, 2]), ...prop('urn', [0, 1]), ...prop('jars', [0, 1]), ...prop('line', [0, 1]), ...prop('rack', [0]), ...prop('vat', [0, 1]),
];
const WORK = [...prop('wheel', [0, 1]), ...prop('loom', [0, 1]), ...prop('trough', [0, 2]), ...prop('coop', [2, 3]), ...prop('hay', [0, 3]), ...prop('sheaf', [0, 1])];
const runnerAt = () => paint((g, x, y, f) => clip(g, x - 160, y - 140, 320, 150, () => paintCity(g, stateOf('Empyrean'), 9000 - x, 15110 - y + 60, f * 8, null)));
const hem = () => paint((g, x, y, f) => clip(g, x - 150, y - 170, 250, 200, () => fringe(g.ctx, CLOTH.x0 - Math.round(x), 4000 - Math.round(y), f * 8)));
const bridge = (b, i) => [`BRIDGE ${i + 1}`, () => { const d = b.deck(), r = b.rail?.(); const c = canvas(b.w * 4, Math.max(b.h * 4, 160) + 100), x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(d, 0, 100, b.w * 4, b.h * 4); if (r) x.drawImage(r, 0, 100 + b.y0 + 36 - 88 - b.top, b.w * 4, 160); return trim(c); }, { d: 1 }];
const sign = (name, text) => [name, paint((g, x, y) => M.sign(g, text, x, y, 0, 0))];
const ways = [
  ...BRIDGE.slice(0, 3).map(bridge), art('WOODEN FENCE', () => Pr.fenceArt(48, 0), 4, 4), art('SLANTED FENCE', () => Pr.fenceArt(48, 10), 4, 4), art('TOWN GATE', () => Pr.gateArt()),
  sign('STREET NAME BOARD', 'THE WELL'), art('FOOTLIGHT', f => M.footlight(f % 2), 4, 4, { n: 2, every: 9 }), art('PIN WALL PIN', () => M.pin(0, false)), art('SMALL PIN', () => M.pin(1, true)), art('PIN UNDER SNOW', () => M.pin(0, false, true)),
  ['TOWN CLOTH FRINGE', hem(), { n: 3, every: 10 }], ['RED CARPET RUNNER', runnerAt(), { n: 3, every: 10 }],
];

// ---- the story's things
const m = (name, how, o = {}) => art(name, how, 4, 4, o), an = (n, every = 7) => ({ n, every });
const LEAF = paint((g, x, y) => Under.runStanding(g.ctx, { t: 0 }, V.RUN.x + V.RUN.doors[0][0] - x, V.RUN.y + V.RUN.h - 20 - y, 0).slice(0, 1).forEach(o => o.draw()));
const LEAF_SHUT = paint((g, x, y) => Under.runStanding(g.ctx, { t: 110 }, V.RUN.x + V.RUN.doors[0][0] - x, V.RUN.y + V.RUN.h - 20 - y, 0).slice(0, 1).forEach(o => o.draw()));
const [bx, by] = [HOUSES.find(b => b.id === 'bell').x, HOUSES.find(b => b.id === 'bell').y], hall = HOUSES.find(b => b.id === 'hall');
const WINCH = [
  m('THE WELL', f => M.wellArt(f), an(8)), m('THE WINCH', f => M.winchArt(f), an(8)), m('THE BIG DOOR', f => M.doorArt(f % 2, 0), an(2, 40)), m('BIG DOOR, OPEN', () => M.doorArt(0, 1)),
  m('THE FORGE', f => M.forgeArt(f % 3, false), an(3)), m('FORGE, OPEN', f => M.forgeArt(f % 3, true), an(3)), m('LONG MASK WALL', () => M.maskArt(0, 0)), m('MASK WALL, GONE', () => M.maskArt(0, 1)),
  m('MILL WHEEL, TIED', () => M.millArt(0, 7)), m('MILL WHEEL, TURNING', f => M.millArt(f, 0), an(6, 5)),
];
const FIREDYE = [
  m('BRAZIER, COLD', () => M.brazier(0, 0)), m('BRAZIER, LIT', f => M.brazier(1, f), an(4, 6)), m('CELLAR HATCH', () => M.hatchArt(0)), m('CELLAR HATCH, OPEN', () => M.hatchArt(1)),
  ...[0, 1, 2].map(i => m(`DYE VAT ${i + 1}`, f => Pr.dyeVat(i, i, f % 3), an(3, 8))), ...['#e07c2c', '#3f9a5a', '#8c44a4'].map((c, i) => m(`${['ORANGE', 'GREEN', 'PURPLE'][i]} FLAG`, () => Pr.flagPole(c, true))), m('FLAG POLE, BARE', () => Pr.flagPole('#e07c2c', false)), m('CLOTH BASKET', () => Pr.basketArt()),
  m('REST KETTLE', f => M.kettle(f % 3), an(3, 14)), m('SWING POST', () => M.ringPost(0)), m('SWING POST, READY', () => M.ringPost(1)), m('FLOOR PLATE', () => M.plateArt(0)), m('FLOOR PLATE, DOWN', () => M.plateArt(1)),
];
const BARS = [
  townAt('BELL AND ROPE', V.ROPE[0], by - 25, 140, S.BELL, {}, an(6, 8), 1.5), townAt('GREAT HALL DOOR, OPEN', hall.x, hall.y - 25, 90, S.HALL, {}, an(4, 7)),
  townAt('ROOF LADDER', V.ROOFS[0].ladder[0], V.ROOFS[0].ladder[1] - 25, 34, S.ROOFS_),
  ['RUN DOOR, OPEN', LEAF], ['RUN DOOR, SHUT', LEAF_SHUT],
  ['CELLAR LADDER', paint((g, x, y) => Under.cellarStanding(g.ctx, V.CEL.x + V.CEL.ladders[0][1] - x, V.CEL.y + V.CEL.ladders[0][2] + 6 - y).slice(0, 1).forEach(o => o.draw()))],
  art('COURIER PATCH', f => M.patchArt(f % 4), 4, 4, an(4, 10)), art('PATCH CRATE', () => M.crateArt(0)), art('PATCH CRATE, OPEN', () => M.crateArt(1)),
  ...['THE SHEARS', 'THE LAMP', 'THE MASK', 'NEEDLE AND THREAD'].map((n, k) => [n, () => toolArt(k), { d: 4 }]),
];

// ---- heaven
const heaven = (name, wx, wy, box, sky = {}, o = {}, more = {}) => [name, paint((g, x, y, f) => clip(g, x - box[0] / 2, y - box[1], box[0], box[1] + 24, () => paintHeaven(g, { won: true, after: 1, sky: { ...H.sky({}), ...sky }, deed: E.DEEDS.map(() => E.HELPED), atoned: [], met: [], ...more }, Math.round(wx - x), Math.round(wy - y), f * 9, null, E.DEEDS))), o];
const friend = H.friends({ sky: H.sky({}), deed: E.DEEDS.map(() => E.HELPED), atoned: [] }, E.DEEDS);
const HEAVEN = [
  ["HEAVEN'S GATES", paint((g, x, y, f) => paintGates(g, x, y - 170, f * 8)), { n: 4, every: 8 }],
  ['PIP IN HEAVEN', f => PIP && tile(() => PIP, (16 + f) * 76, 70, 76, 70), { d: 1, low: 6, n: 2, every: 20 }],
  heaven('SONG BELL', H.BELLS[2][0], H.BELLS[2][1], [106, 170]), heaven('GOLDEN FEATHER', H.FEATHERS[0][0] ?? H.FEATHERS[0].x, H.FEATHERS[0][1] ?? H.FEATHERS[0].y, [90, 110], {}, an(6, 8)),
  heaven('WORLD STAR, DARK', ...H.STARS[0], [110, 90]), heaven('WORLD STAR, LIT', ...H.STARS[0], [110, 90], { stars: [...H.WORLD_NAMES] }, an(4, 10)),
  ...friend.slice(0, 3).map((q, i) => heaven(`SOUL FRIEND ${i + 1}`, q.at[0], q.at[1], [130, 110], {}, an(4, 10))),
  ['MASK AND HAT STONE', paint((g, x, y, f) => clip(g, x - 70, y - 190, 140, 230, () => paintHeaven(g, { won: true, after: 1, sky: H.sky({}), deed: [], atoned: [] }, TAKES.mask[0] - x, TAKES.mask[1] - y, f * 9, null, []))), an(4, 10)],
  ['WINGS STONE', paint((g, x, y, f) => clip(g, x - 90, y - 190, 180, 230, () => paintHeaven(g, { won: true, after: 1, sky: H.sky({}), deed: [], atoned: [] }, TAKES.wings[0] - x, TAKES.wings[1] - y, f * 9, null, []))), an(4, 10)],
  ['THE WINGS', paint((g, x, y, f) => drawWings(g, x, y - 60, 0.9, Math.sin(f) * 0.6)), an(6, 8)],
];

// ---- the insides
const RN = { home: 'HOME', inn: 'INN', market: 'MARKET HALL', school: 'SCHOOL', clinic: 'CLINIC', bakery: 'BAKERY', barn: 'BARN', dyeworks: 'DYE WORKS', guild: 'GUILD', bell: 'BELL HOUSE', loft: 'LOFT' };
const roomPic = R => part(g => {
  const t = { ...twn(), step: 0, won: false, t: 900, snip: {} }, p = { x: R.x + R.w / 2, y: R.y + R.h / 2 }, cx = Math.round(R.x + R.w / 2 - 480), cy = Math.round(R.y + R.h / 2 - 42 - 320);
  clip(g, R.x - cx - 24, R.y - cy - 120, R.w + 48, R.h + 160, () => { Rm.paint(g.ctx, t, cx, cy, 30, p); Rm.standing(g.ctx, t, cx, cy, 30, p).sort((a, b) => a.y - b.y).forEach(o => o.draw()); });
}, [0, 0, 960, 640]);
const rooms = () => { const seen = {}, out = []; for (const b of HOUSES) for (const R of roomsOf(b)) { if (!R || (R.up && !roomsOf(b)[0].stairs)) continue; const k = R.kind + (R.up ? ' up' : ''), n = (seen[k] ??= 0); if (n >= (R.kind === 'home' && !R.up ? 4 : 1)) continue; seen[k]++; const name = R.up ? (k === 'loft up' && !out.some(o => o[0] === 'LOFT, UPSTAIRS') ? 'LOFT, UPSTAIRS' : `${RN[roomsOf(b)[0].kind] ?? 'HOUSE'} LOFT`) : `${RN[R.kind] ?? R.kind.toUpperCase()}${R.kind === 'home' ? ` ${n + 1}` : ''}`; if (!out.some(o => o[0] === name)) out.push([name, () => roomPic(R), { d: 1, k: 0.4 }]); } return out; };
const place = (name, draw, box) => [name, () => part(draw, box), { d: 1, k: 0.4 }];
const PLACES = [
  ...[0, 1].map(k => { const R = V.ROOFS[k]; return place(`ROOF PATTERN ${k + 1}`, g => Roof.paint(g.ctx, { roofs: [], weave: [], t: 0 }, R.x0 + R.w / 2 - 480, R.y0 + R.h / 2 - 320, 30, { x: R.x0 + R.w / 2, y: R.y0 + R.h / 2 }), [0, 0, 960, 640]); }),
  place('PLANK CROSSING', g => Roof.paintPlanks(g.ctx, {}, V.PLANK.x - 480, V.PLANK.y - 320), [0, 0, 960, 640]),
  place('MARKET RUN', g => { const cx = V.RUN.x + 520, cy = V.RUN.y - 200; Under.runFloor(g.ctx, cx, cy); Under.runStanding(g.ctx, { t: 0 }, cx, cy, 0).forEach(o => o.draw()); }, [0, 0, 960, 640]),
  place('THE CELLAR', g => { const cx = V.CEL.x + 100, cy = V.CEL.y; Under.cellarFloor(g.ctx, cx, cy); Under.cellarStanding(g.ctx, cx, cy).forEach(o => o.draw()); }, [0, 0, 960, 640]),
  place('GREAT LOOM ARENA', g => { const ws = boss({}), cx = Bo.A.x - 480, cy = Bo.A.y - 386; Loom.paint(g.ctx, ws, cx, cy, 30); Loom.standing(g.ctx, ws, cx, cy, 30).sort((a, b) => a.y - b.y).forEach(o => o.draw()); }, [0, 0, 960, 640]),
  ...['HINGE JOINERY', 'LONG MASK GALLERY', 'MARIONETTE LOFT'].map((n, i) => place(n, g => { paintFight(g, gf(i), 30); standingFight(gf(i)).forEach(o => o.draw(g.ctx)); }, [0, 0, 960, 540])),
];
const STAGES = [act('STAGE: MIRTH AND WOE', 'troupe'), act('STAGE: THE DUEL', 'duel', b => { b.me = { x: 0, y: -60, s: 'fight', t: 0 }; }), act('STAGE: HIS STRINGS', 'finale')];

export default [
  ['CLOUD LANDS', CLOUD, LAND_GROWS],
  ['FIRE LANDS', HELL, [...FIRE_GROWS, ...FIRE_THINGS]],
  ['LINE AND GATES', CLOUD, GROUND_THINGS],
  ['ANIMALS', TOWN, ANIMALS],
  ['DOLLS AT WORK', TOWN, WORKERS],
  ['DOLLS WALKING', TOWN, FREE],
  ['DOLL LOOKS', TOWN, [...POSES, ...five]],
  ['DOLL GUARDS', TOWN, GUARDS],
  ['GATE PUPPETS', null, PUPPETS],
  ['PUPPET ATTACKS', null, THROWN],
  ['THE UNPICKER', null, UNPICKER],
  ['THE PUPPET MASTER', null, MASTER],
  ["MASTER'S MEMORIES", null, MEMORY],
  ['HIS STAGE', null, STAGES],
  ['HOMES', TOWN, HOMES],
  ['HUTS, TENTS, SLANTS', TOWN, HOMES2],
  ['PUBLIC HOUSES', TOWN, PUBLIC],
  ['TREES, PLANTS, ROCKS', TOWN, PLANTS],
  ['STREET THINGS', TOWN, STREET],
  ['POTS, CRATES, CLOTH', TOWN, GOODS],
  ['WORK THINGS', TOWN, WORK],
  ['BRIDGES AND BORDERS', TOWN, ways],
  ['STORY MACHINES', TOWN, WINCH],
  ['FIRE, DYE AND SWINGS', TOWN, FIREDYE],
  ['STORY AND FINDS', TOWN, BARS],
  ['HEAVEN', CLOUD, HEAVEN],
  ['ROOMS', null, rooms()],
  ['STAGES AND PLACES', null, PLACES],
];
