// Every piece of Circuitra, for the Test world's hall (kit.js says how such a list is written).

import * as M from '../circuitmachines.js';
import { giant } from '../circuitthings.js';
import { pipe } from '../circuitruins.js';
import { smallOnes } from '../circuitwilds.js';
import { BugDesktop } from '../bugdesktop.js';
import * as K from '../../sim/sparkking.js';
import { paint, item, many } from './kit.js';

const D = { d: 4 }, D3 = { d: 3 };
// ---- the small things and animals, out of smallOnes(): kind, which of three, the country, a frame of two
const ZONED = [0, 1, 9, 11, 4], BLINKS = [3, 8, 9];
const small = (k, v = 0, z = 0, f = 0) => { let at = 0; for (let j = 0; j < k; j++) at += 3 * (ZONED.includes(j) ? 4 : 1) * (BLINKS.includes(j) ? 2 : 1); const zs = ZONED.includes(k) ? 4 : 1, fs = BLINKS.includes(k) ? 2 : 1; return smallOnes()[at + v * zs * fs + (ZONED.includes(k) ? z : 0) * fs + (f % fs)](); };
const beast = (name, k, every, air = 0) => [name, f => smallOnes().at(-10 + k * 2 + (f & 1))(), { d: 3, n: 2, every, air }];
// ---- wire snakes (drawn straight onto the screen)
const snake = i => paint((g, x, y, f) => M.snake(g.ctx, { dir: 0, body: Array.from({ length: 14 }, (_, j) => [52 - j * 9, Math.round(Math.sin(j * 0.7 + f * 1.05) * 14)]) }, i, -x, -(y - 24), f * 6));
// ---- the Bug, on its old desktop (the game draws it 1.6 times as big as its own dots)
const bug = (name, set, o = {}) => [name, paint((g, x, y, f) => { const b = new BugDesktop(); Object.assign(b, { t: 8 + f * 5 }, set); g.ctx.translate(x, y); g.ctx.scale(1.6, 1.6); b.drawBug(g, 0, -38, !!set.copy); }), { n: 2, every: 10, ...o }];
/** One thing of the desktop: the whole of it drawn without its ground, and only the box [x, y, w, h] kept. */
const desk = (name, set, [bx, by, bw, bh], o = {}) => [name, paint((g, x, y, f) => {
  const b = new BugDesktop(); Object.assign(b, { t: 20 + f * 7, msgT: 0, bx: -500, by: -500, mx: -500, my: -500, backups: [] }, set);
  const own = b.window; b.window = function (gg, wx, wy, w, h, title) { if (title !== 'HEART.EXE') own.call(this, gg, wx, wy, w, h, title); };
  const quiet = Object.create(g); quiet.fill = (a, c, w, h) => { if (w < 600) g.fill(a, c, w, h); }; quiet.text = (s, a, c, ...r) => { if (!/CLICK A RED|HEARTBEAT|PULSE|WHILE|WAKE|^\s*\}/.test(s)) g.text(s, a, c, ...r); };
  g.ctx.translate(x - (bx + bw / 2) * 1.6, y - (by + bh) * 1.6); g.ctx.beginPath(); g.ctx.rect(bx * 1.6, by * 1.6, bw * 1.6, bh * 1.6); g.ctx.clip(); b.draw(quiet);
}), o];
const HM = { x: 2150, y: 700 };

const SAND = [3000, 3880], ASH = [4840, 3000], GLASS = [4680, 520], RUST = [1000, 2920], BOARD = [2760, 840]; // a clean stretch of each country (the hall paints it without the machines)
const big = (name, k, n) => many(name, n, v => giant(k, v), D);
export default [
  ['ANIMALS AND FOES', SAND, [
    ['BUG', f => M.bug(f & 1), { d: 3, n: 2, every: 6 }], ['STATIC MOTH', f => M.moth(f & 3), { d: 3, n: 4, every: 5, air: 36 }],
    ['RED WIRE SNAKE', snake(0), { n: 6, every: 7 }], ['BLUE WIRE SNAKE', snake(1), { n: 6, every: 7 }], ['YELLOW WIRE SNAKE', snake(2), { n: 6, every: 7 }], ['PURPLE WIRE SNAKE', snake(3), { n: 6, every: 7 }],
    beast('CURSOR MOUSE', 0, 8), beast('PIXEL CRAB', 1, 8), beast('GLOWFLY', 2, 4, 30), beast('SOLDER SNAIL', 3, 16), beast('HOVER DRONE', 4, 4, 34),
  ]],
  ['THE BUG IN THE VAULT', BOARD, [
    bug('THE BUG', {}), bug('THE BUG, STUNNED', { stunT: 200 }), bug('BUG COPY', { copy: true }),
    desk('BACKUP ZIP', { backups: [{ x: 300, y: 100, binned: false }] }, [268, 80, 64, 46]), desk('RECYCLE BIN', {}, [496, 264, 72, 76]), desk('RECYCLE BIN, FULL', { binHasBug: true, stunT: 60 }, [494, 256, 76, 100], { n: 4, every: 6 }),
    desk('ERROR WINDOW', { popups: [{ x: 100, y: 100, w: 118, h: 54, open: true, text: 'ERROR 0X0F' }] }, [100, 100, 122, 58]), desk('WINDOW ABOUT TO OPEN', { popups: [{ x: 100, y: 100, w: 118, h: 54, open: false }] }, [100, 100, 118, 54], { n: 2, every: 8 }),
    desk('CAPTCHA WINDOW', { captcha: { word: 'qzxv', typed: 'q', t: 220 } }, [150, 150, 304, 92]), desk('YOUR MOUSE ARROW', { mx: 300, my: 100 }, [299, 99, 26, 38]),
    desk('GHOST MOUSE ARROW', { ghostOn: true, gx: 300, gy: 100, trail: Array.from({ length: 150 }, () => [300, 100]) }, [299, 99, 18, 26]),
    desk('BUG GLITCH', { glitches: [{ x: 300, y: 100, life: 100 }] }, [280, 80, 40, 40], { n: 6, every: 4 }),
  ]],
  ['MACHINES', BOARD, [
    ['TERMINAL', f => M.terminal(f), { d: 4, n: 8, every: 8 }],
    ['POWER CORE, OFF', () => M.core(false, 0), D], ['POWER CORE, ON', f => M.core(true, f), { d: 4, n: 6, every: 8 }],
    ['MEMORY BANK, OFF', () => M.memory(false, 0, 0), D], ['MEMORY BANK, ON', f => M.memory(true, 3, f), { d: 4, n: 6, every: 8 }],
    ['ANTENNA, OFF', () => M.antenna(false, 0), D], ['ANTENNA, ON', f => M.antenna(true, f), { d: 4, n: 8, every: 8 }],
    ['ROOT, ASLEEP', () => M.root(false, 0), D], ['ROOT, AWAKE', f => M.root(true, f), { d: 4, n: 8, every: 8 }],
    ['VAULT, SEALED', () => M.vault(0, 0), D], ['VAULT, AWAKE', f => M.vault(1, f), { d: 4, n: 2, every: 16 }], ['VAULT, BUG GONE', () => M.vault(2, 0), D],
    ...many('SERVER', 4, v => M.server(v, false, v), D), ['SERVER, ON', f => M.server(0, true, f), { d: 4, n: 4, every: 8 }],
  ]],
  ['PADS AND PUZZLE', BOARD, [
    ['JUMP PAD, OFF', () => M.jump(false), D], ['JUMP PAD, ON', () => M.jump(true), D],
    ...['GREEN', 'AMBER', 'RED', 'BLUE'].map((c, k) => [`${c} MEMORY PAD`, f => M.chime(k, f), { d: 4, n: 2, every: 30 }]), ['MEMORY PAD, WRONG', () => M.chime(0, 2), D],
    ['CIRCUIT BOARD BED', () => M.bed(), D], ['CORNER TILE', () => M.tile(3, false, false, false), D], ['CORNER TILE, LIVE', () => M.tile(3, true, false, false), D],
    ['STRAIGHT TILE', () => M.tile(5, false, false, true), D], ['CHOSEN TILE', () => M.tile(10, false, true, false), D], ['IN AND OUT WIRE', () => M.stub(false), D], ['IN AND OUT WIRE, LIVE', () => M.stub(true), D],
    ['LAKE PIPE, STEEL', f => pipe(0, f), { d: 4, n: 3, every: 5 }], ['LAKE PIPE, COPPER', f => pipe(1, f), { d: 4, n: 3, every: 5 }],
  ]],
  ['BLACK SAND GROWTH', SAND, [...big('HORSESHOE MAGNET', 'shoe', 2), ...big('GROUND ROD', 'rod', 2), ...big('GIANT COIL', 'coil', 2)]],
  ['ASH HEAT SINKS', ASH, [...big('FIN BLOCK', 'fins', 4), ...big('BIG FAN', 'fan', 2), ...big('PLATE STACK', 'stack', 2)]],
  ['GLASS COUNTRY', GLASS, [...big('GLASS PANE', 'pane', 4), ...big('GLASS SHARDS', 'shard', 3), ...big('GLASS TUBE', 'tube', 2)]],
  ['RUST COUNTRY', RUST, [...big('GIANT COG', 'cog', 3), ...big('GIANT SCREW', 'screw', 3), ...big('CABLE TRUNK', 'trunk', 2), ...big('SCRAP MOUND', 'heap', 2)]],
  ['CHIPS AND PARTS', BOARD, [...big('CHIP HOUSE', 'chip', 4), ...big('CAPACITOR TOWER', 'can', 4), ...big('GIANT RESISTOR', 'ohm', 3), ...big('CRYSTAL CAN', 'xtal', 2)]],
  ['SMALL THINGS', SAND, [
    ['CHIPS OF SAND GLASS', () => small(0, 0, 0), D], ['CLINKER BITS', () => small(0, 1, 1), D], ['GLASS SPLINTERS', () => small(0, 2, 2), D], ['LOOSE BOLTS', () => small(0, 0, 4), D],
    ['BLACK GLASS ROCK', () => small(1, 0, 0), D], ['BLACK GLASS ROCK 2', () => small(1, 1, 0), D], ['RUST ROCK', () => small(1, 2, 3), D],
    ['RED CABLE COIL', () => small(2, 0), D], ['BLUE CABLE COIL', () => small(2, 1), D], ['YELLOW CABLE COIL', () => small(2, 2), D],
    ['OLD MONITOR', f => small(3, 0, 0, f), { d: 4, n: 2, every: 16 }], ['OLD MONITOR 2', f => small(3, 1, 0, f), { d: 4, n: 2, every: 16 }],
    ['SCRAP HEAP', () => small(4, 0, 0), D], ['SCRAP HEAP 2', () => small(4, 1, 1), D], ['SCRAP HEAP 3', () => small(4, 2, 3), D],
    ['SUPPLY CRATE', () => small(5, 0), D], ['SUPPLY CRATE 2', () => small(5, 1), D], ['SUPPLY CRATE 3', () => small(5, 2), D],
  ]],
  ['MORE SMALL THINGS', BOARD, [
    ['ORANGE CAPACITOR', () => small(6, 0), D], ['BLUE CAPACITOR', () => small(6, 1), D], ['RED CAPACITOR', () => small(6, 2), D],
    ['CABLE POLE', () => small(7, 0), D], ['CABLE POLE 2', () => small(7, 1), D], ['CABLE POLE 3', () => small(7, 2), D],
    ['FIBRE FERN', f => small(8, 0, 0, f), { d: 4, n: 2, every: 26 }], ['FIBRE FERN 2', f => small(8, 1, 0, f), { d: 4, n: 2, every: 26 }], ['FIBRE FERN 3', f => small(8, 2, 0, f), { d: 4, n: 2, every: 26 }],
    ['STANDING BATTERY', f => small(9, 0, 0, f), { d: 4, n: 2, every: 20 }], ['COOLANT PUDDLE', () => small(10, 0), D],
    ['ROBOT HEAD', () => small(11, 0, 0), D], ['ROBOT HEAD 2', () => small(11, 1, 0), D], ['ROBOT HEAD 3', () => small(11, 2, 0), D],
  ]],
  ['THINGS TO FIND', null, [
    ['GROUNDING ROD, LYING', f => M.rod(f), { d: 4, n: 2, every: 24 }], ['DATA SHARD, LYING', f => M.shard(f), { d: 4, n: 2, every: 24 }],
    ['GROUNDING ROD', item('grounding_rod'), D3], ['DATA SHARD', item('data_shard'), D3], ['SCRAP METAL', item('scrap_metal'), D3], ['BATTERY CELL', item('battery_cell'), D3], ['BUG SHELL', item('bug_shell'), D3], ['ROOT KEY', item('root_key'), D3],
  ]],
];
