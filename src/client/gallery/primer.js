// Every piece of Primer, the training planet, for the Test world's hall (kit.js says how such a list is written).
// Its painter draws everything at once, so each thing is picked out of it by the name it is drawn under (apart.js).

import * as P from '../../sim/primer.js';
import { PrimerScreen } from '../primerscreen.js';
import { DeckScreen } from '../deckscreen.js';
import { drawHelper } from '../helperart.js';
import * as Art from '../primerart.js';
import { paint, item, tile } from './kit.js';

const S = PrimerScreen.prototype;
// a piece whose foot is simply the bottom middle of what was painted
const low = how => f => { const c = how(f); if (c) { c.fx = c.width >> 1; c.fy = c.height; } return c; };
const picture = src => { let i = null; return () => { if (!i) { i = new Image(); i.src = src; } return i.complete && i.naturalWidth ? i : null; }; };
const pip = picture('assets/pip.png'), ship = picture('assets/rocket.png');
const state = (more = {}) => ({ step: 0, crate: 0, crateBroken: false, cubeOut: true, bot: { y: 700 }, tutor: { x: 640, y: 660 }, ...more });

const NAMES = { 'YOUR ROCKET': 'ROCKET SIGN', NOTEPAD: 'NOTEPAD SIGN', 'SPRINT TRACK': 'SPRINT SIGN', 'PICK UP': 'PICK UP SIGN', 'BAG + ANALYSIS': 'BAG SIGN', 'HOLD E': 'HOLD E SIGN', 'DANGER YARD': 'DANGER SIGN', TELEPORT: 'TELEPORT SIGN' };
const sign = (s, lit = false) => paint((g, x, y) => Art.sign(g, s, lit, x, y));
// a piece of the ground itself
const ground = (x, y, w, h) => low(paint((g, fx, fy) => {
  const cx = x + w / 2 - fx, cy = y + h - fy, c = g.ctx;
  c.save(); c.beginPath(); c.rect(x - cx, y - cy, w, h); c.clip(); Art.ground(g, cx, cy); c.restore();
}));
// what stands along a line from north to south, drawn as the game draws it: everything called `id` between two heights
const along = (id, x, y0, y1, step) => low(paint((g, fx, fy, f) => {
  const cx = x - fx, cy = y1 - fy; Art.standing(g, state({ step, crateBroken: true, cubeOut: false }), cx, cy, f * 10).filter(s => s.id === id && s.y > y0 - 30 && s.y < y1 - 26).sort((a, b) => a.y - b.y).forEach(s => s.draw());
}));
// ---- who is there
const helper = kind => low(paint((g, x, y, f) => drawHelper(g.ctx, kind, x, y - 27, 'down', true, f * 7)));
const pipFrame = (first) => f => { const i = pip(); return i && tile(() => i, (first + f) * 76, 0, 76, 70); };
const calling = low(paint((g, x, y, f) => { const i = pip(); if (i) S.drawPip.call({ pip: i, pipLast: { x: 640, y: 660, moving: false, left: false, clock: f * 20 }, heard: -1 }, g, state(), 640 - x, 660 - y, f * 20); }));
const rocket = low(paint((g, x, y) => { const i = ship(); if (i) S.drawRocket.call({ rocket: i }, g, x, y); }));
const parked = low(paint((g, x, y) => {
  const s = { landed: 'Primer', aboard: { layout: 1 } }, r = P.hullRect(P.shipPlace(s));
  DeckScreen.prototype.drawPad.call({}, g, s, (r.x0 + r.x1) / 2 - x, r.y1 - y);
}));
const bot = low(paint((g, x, y, f) => Art.bot(g, state(), P.BOT_X - x, 700 + 28 - y, f * 3)));
// the yellow arrow with an E that stands over what can be used
const arrow = low(paint((g, x, y, f) => S.drawArrow.call({ arrowTick: f * 4 }, g, { landed: 'Primer', primer: state({ tutor: { x: -999, y: 0 } }) }, { x: P.CUBE.x, y: P.CUBE.y }, P.CUBE.x - x, P.CUBE.y - y)));

// the three tools are big pictures the bag shows small: here at 96 px
const tool = name => { const get = picture(`assets/items/${name}.png`); return () => { const i = get(); if (!i) return null; const c = Object.assign(document.createElement('canvas'), { width: 96, height: 96 }); c.getContext('2d').drawImage(i, 0, 0, 96, 96); return c; }; };

const HERE = [1260, 700];
export default [
  ['PIP AND FRIENDS', HERE, [
    ['PIP, SITTING', pipFrame(16), { d: 1, low: 6, n: 2, every: 20 }], ['PIP, WALKING', pipFrame(0), { d: 1, low: 6, n: 16, every: 3 }], ['PIP, WANTS TO TALK', calling, { n: 2, every: 20 }],
    ['LACUNARI FRIEND', helper('lacunari'), { n: 2, every: 8 }], ['BOLT THE ROBOT', helper('bolt'), { n: 2, every: 7 }], ['WISP', helper('hushed'), { n: 4, every: 9 }], ['EMBER', helper('corona'), { n: 4, every: 7 }],
    ['YOUR ROCKET', rocket], ['PARKED SHIP', parked],
  ]],
  ['SIGNS', HERE, [...Art.SIGNS.map(s => [NAMES[s.text], sign(s)]), ['SIGN, LIT UP', sign(Art.SIGNS[2], true)]]],
  ['TRAINING THINGS', HERE, [
    ['RED FLAG', f => Art.flag(false, f), { d: 4, n: 4, every: 9 }], ['GREEN FLAG', f => Art.flag(true, f), { d: 4, n: 4, every: 9 }], ['CRATE', () => Art.crate(), { d: 4 }],
    ['YARD FENCE', along('fence', P.YARD_X0, 440, 600, 0)], ['YARD GATE, SHUT', along('gate', P.GATE_X, 560, 860, 0), { n: 4, every: 5 }], ['YARD GATE, OPEN', along('gate', P.GATE_X, 560, 860, 99), { n: 4, every: 5 }],
    ['SPARKBOT', bot, { n: 8, every: 3 }], ['TELEPORT RING', f => Art.ring(f), { d: 4, n: 6, every: 7 }], ['PRACTICE CUBE', () => Art.cube(), { d: 3 }], ['USE ARROW', arrow, { n: 6, every: 4 }],
  ]],
  ['GROUND AND FLOWERS', null, [
    ['GRASS', ground(600, 480, 240, 120)], ['PATH', ground(800, 620, 240, 140)], ['DANGER YARD FLOOR', ground(2080, 480, 240, 160)], ['THE THICKET', ground(1000, 260, 320, 200)], ['LANDING PLACE', ground(180, 250, 260, 180)],
    ...['GOLD CUP', 'ROSE STAR', 'PALE BELLS', 'RUST THISTLE'].map((name, k) => [name, () => Art.flower(k), { d: 3 }]),
  ]],
  ['THINGS YOU ARE GIVEN', null, [
    ['SAMPLE BAG', tool('bag'), { d: 1 }], ['ROCKET DETECTOR', tool('rocketfinder'), { d: 1 }], ['ANALYSIS TOOL', tool('liquiddetector'), { d: 1 }], ['CUBE IN THE BAG', item('practice_cube'), { d: 3 }],
  ]],
];
