// Hovermode's screen (Hover.java): O switches it on and off anywhere in a game. While it is on, 1, 2 and 3 pick ZOOM,
// SIZE or SPEED, + and - change it, 0 resets; click yourself for things to give yourself; P lists the planets (easiest
// first, each card in its own colours). A card visits its planet, marks it complete, and has START and END for each
// boss that lives there; the skip to the Everything ending (V) is at the top.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { ZOOMS, SIZES, SPEEDS, GIVE, giveName } from '../sim/hover.js';
import { FIGHTS } from '../sim/bossjump.js';
import { PLANETS, isDone, level, label } from '../sim/starchart.js';
import { CARDS, planetPicture } from './planetcards.js';
import { G, rgb } from './g.js';
import { textWidth } from './pixeltext.js';
import { picture } from './inventory.js';
import { inRect } from './widgets.js';
import { sfx } from './audio.js';

const BOXES = [-1, 0, 1].map(k => ({ x: W / 2 - 66 + k * 138, y: 28, w: 132, h: 22 })); // zoom, size, speed
const CLOSE = { x: W - 40, y: 12, w: 28, h: 26 };
const COLS = 17, CELL = 52;
const cell = i => ({ x: 38 + (i % COLS) * CELL, y: 62 + Math.floor(i / COLS) * CELL, w: CELL - 4, h: CELL - 4 });
const card = i => ({ x: 22 + (i % 3) * 308, y: 42 + Math.floor(i / 3) * 98, w: 300, h: 92 });
const visit = r => ({ x: r.x + 82, y: r.y + 55, w: 76, h: 17 });
const complete = r => ({ x: r.x + 166, y: r.y + 55, w: 96, h: 17 });
const EVERYTHING = { x: 664, y: 12, w: 248, h: 26 }; // skip to the Everything ending
const SHORT = { soulmaw: 'SOULMAW', inkbeard: 'INKBEARD' }; // two bosses share a card there
/** The boss buttons along the bottom of a planet's card: each boss there, with where its START and END are. */
const fights = (name, r) => FIGHTS.filter(f => f.planet === name).map((f, k, all) => {
  const w = all.length > 1 ? 146 : 296, x = r.x + 2 + k * 150, y = r.y + 75;
  return { id: f.id, text: all.length > 1 ? SHORT[f.id] ?? f.name : f.name, x: x + 4, y,
    start: { x: x + w - 74, y, w: 42, h: 15 }, end: { x: x + w - 28, y, w: 28, h: 15 } };
});
// green for the easy ones through to red, and gold for the last
const PIPS = [[110, 220, 110], [180, 220, 90], [240, 214, 80], [250, 158, 70], [240, 84, 70], [255, 232, 150]];
const easiestFirst = () => [...PLANETS].sort((a, b) => level(a) - level(b));
const YOU = { x: W / 2 - 30, y: H / 2 - 30, w: 60, h: 60 }; // outside, the view is centred on you

export class HoverPanel {
  constructor() {
    this.menu = null; // 'items' | 'planets'
    this.pick = 0; // 0: zoom, 1: size, 2: speed
    this.row = 0; // the chosen planet card (easiest first)
    this.mouse = { x: 0, y: 0 };
  }

  /** Takes its own keys and clicks out of this tick's input. Returns { input, commands }. */
  update(input, state, me) {
    const player = state.players[me], commands = [];
    const none = { input, commands };
    if (!player || state.phase === 'lobby' || state.school) return none;
    this.mouse = input.mouse;
    if (input.pressed.has('o')) {
      commands.push({ type: 'hover' });
      this.menu = null;
      sfx('glint', 90);
    }
    if (!player.hover?.on) { this.menu = null; return none; }
    const { pressed, clicks } = input;
    const hit = r => clicks.some(c => inRect(c, r));

    if (pressed.has('p')) this.menu = this.menu === 'planets' ? null : 'planets';
    if (this.menu) {
      if (pressed.has('x') || pressed.has('escape') || hit(CLOSE)) this.menu = null;
      else if (this.menu === 'items') {
        GIVE.forEach((item, i) => { if (hit(cell(i))) { commands.push({ type: 'hoverGive', item }); sfx('select', 60); } });
      } else {
        const order = easiestFirst(), n = order.length, was = this.row;
        if (pressed.has('arrowleft') || pressed.has('a')) this.row = (was + n - 1) % n;
        if (pressed.has('arrowright') || pressed.has('d')) this.row = (was + 1) % n;
        if (pressed.has('arrowup') || pressed.has('w')) this.row = (was + n - 3) % n;
        if (pressed.has('arrowdown') || pressed.has('s')) this.row = (was + 3) % n;
        const go = i => { commands.push({ type: 'hoverVisit', planet: order[i] }); this.menu = null; sfx('open', 70); };
        const finish = i => { commands.push({ type: 'hoverComplete', planet: order[i] }); sfx('select', 60); };
        const battle = (boss, at) => { commands.push({ type: 'hoverBoss', boss, at }); this.menu = null; sfx('open', 70); };
        // 1 and 2: the start and end of the chosen planet's boss; 3 and 4: of its second
        const keyed = ['1', '2', '3', '4'].findIndex(k => pressed.has(k));
        const chosen = keyed < 0 ? null : fights(order[this.row], card(this.row))[keyed >> 1];
        if (pressed.has('v') || hit(EVERYTHING)) {
          commands.push({ type: 'hoverEverything' });
          this.menu = null;
          sfx('open', 70);
        } else if (chosen) battle(chosen.id, keyed & 1 ? 'end' : 'start');
        else if (pressed.has('enter') || pressed.has('e')) go(this.row);
        else if (pressed.has('c')) finish(this.row);
        else {
          order.forEach((name, i) => {
            const there = fights(name, card(i));
            const from = there.find(f => hit(f.start)), to = there.find(f => hit(f.end));
            if (from) battle(from.id, 'start');
            else if (to) battle(to.id, 'end');
            else if (hit(complete(card(i)))) finish(i);
            else if (hit(card(i))) go(i); // anywhere else on its card
          });
        }
      }
      // while a menu is open you stand still
      return { input: { held: new Set(), pressed: new Set(), clicks: [], downs: [], mouse: { x: 0, y: 0, down: false, inside: false } }, commands };
    }

    if (pressed.has('1')) this.pick = 0;
    if (pressed.has('2')) this.pick = 1;
    if (pressed.has('3')) this.pick = 2;
    BOXES.forEach((box, i) => { if (hit(box)) this.pick = i; });
    const d = pressed.has('=') || pressed.has('+') ? 1 : pressed.has('-') ? -1 : 0;
    if (d) commands.push({ type: ['hoverZoom', 'hoverSize', 'hoverSpeed'][this.pick], d });
    if (pressed.has('0')) commands.push({ type: 'hoverReset' });
    if (pressed.has('n')) { commands.push({ type: 'hoverBoss' }); sfx('open', 70); }
    if (player.area === 'planet' && !player.choice && hit(YOU)) this.menu = 'items';

    const mine = new Set(['o', 'p', 'n', '0', '1', '2', '3', '+', '-', '=']);
    const keep = c => !BOXES.some(box => inRect(c, box)) && !(player.area === 'planet' && inRect(c, YOU));
    return {
      input: {
        held: new Set([...input.held].filter(k => !mine.has(k))),
        pressed: new Set([...pressed].filter(k => !mine.has(k))),
        clicks: clicks.filter(keep), downs: input.downs.filter(keep), mouse: input.mouse,
      },
      commands,
    };
  }

  draw(ctx, state, me) {
    const player = state.players[me];
    if (!player?.hover?.on || state.phase === 'lobby') return;
    const g = new G(ctx);
    const button = (r, text, fill, ink = '#fff', scale = 1) => {
      g.color(12, 8, 12); g.fill(r.x - 1, r.y - 1, r.w + 2, r.h + 2);
      g.color(...fill); g.fill(r.x, r.y, r.w, r.h);
      g.text(text, r.x + Math.round((r.w - textWidth(text, scale)) / 2), r.y + Math.round((r.h - 7 * scale) / 2), scale, ink);
    };
    const gold = rgb(255, 232, 140), grey = rgb(196, 190, 176);

    if (!this.menu) {
      const names = [`ZOOM ${ZOOMS[player.hover.zoom ?? 5]}X`, `SIZE ${SIZES[player.hover.size]}X`, `SPEED ${SPEEDS[player.hover.speed]}X`];
      BOXES.forEach((box, i) => button(box, names[i], i === this.pick ? [96, 72, 30] : [30, 24, 28], i === this.pick ? gold : grey, 2));
      const hint = 'HOVERMODE   1/2/3 PICK  +/- CHANGE  0 RESET   CLICK YOURSELF: ITEMS   P: PLANETS + BOSSES   N: ENDING  O: OFF';
      const w = textWidth(hint) + 12;
      g.color(10, 8, 14, 200); g.fill(W / 2 - w / 2, 54, w, 14);
      g.text(hint, W / 2 - w / 2 + 6, 58, 1, gold);
      return;
    }

    g.color(12, 10, 18, 240); g.fill(10, 8, W - 20, H - 16);
    g.color(255, 214, 90); g.fill(10, 8, W - 20, 2);
    button(CLOSE, 'X', [120, 50, 44]);
    if (this.menu === 'items') {
      g.text('CLICK A THING TO GIVE IT TO YOURSELF', 38, 22, 2, gold);
      let over = null;
      GIVE.forEach((item, i) => {
        const r = cell(i), on = inRect(this.mouse, r);
        if (on) over = item;
        g.color(...(on ? [84, 66, 34] : [36, 32, 42])); g.fill(r.x, r.y, r.w, r.h);
        const image = item === 'EMPTY' || item.startsWith('time') && item.length === 5 ? null : picture(item, 'art/items');
        if (image?.complete && image.naturalWidth) ctx.drawImage(image, r.x + 6, r.y + 6, 36, 36);
        else {
          const label = giveName(item).split(' ').slice(0, 3).map(word => word.slice(0, 7));
          label.forEach((word, k) => g.text(word, r.x + Math.round((r.w - textWidth(word)) / 2), r.y + 12 + k * 10, 1, '#fff'));
        }
      });
      const name = over ? giveName(over) : player.notice ?? '';
      g.text(name, W / 2 - textWidth(name, 2) / 2, H - 38, 2, gold);
      return;
    }
    g.text('PLANETS   ARROWS SELECT  ENTER VISIT  C COMPLETE  1/2 BOSS START/END (3/4 SECOND)', 24, 22, 1, gold);
    if (inRect(this.mouse, EVERYTHING)) { g.color(255, 232, 140); g.fill(EVERYTHING.x - 3, EVERYTHING.y - 3, EVERYTHING.w + 6, EVERYTHING.h + 6); }
    button(EVERYTHING, 'SKIP TO EVERYTHING ENDING  (V)', [130, 100, 30]);
    easiestFirst().forEach((name, i) => this.drawCard(g, button, state, name, card(i), i === this.row));
  }
  drawCard(g, button, state, name, r, chosen) {
    const look = CARDS[name], done = isDone(state.progress, name), l = level(name);
    const on = chosen || inRect(this.mouse, r);
    g.color(...(on ? [255, 232, 140] : look.ink.map(v => Math.round(v * 0.55))));
    g.fill(r.x - (on ? 3 : 1), r.y - (on ? 3 : 1), r.w + (on ? 6 : 2), r.h + (on ? 6 : 2));
    g.color(...look.back.map(v => Math.round(v * (on ? 0.8 : 0.6))));
    g.fill(r.x, r.y, r.w, r.h);
    planetPicture(g, name, r.x + 9, r.y + 8, 64);
    g.shadowed(name.toUpperCase(), r.x + 82, r.y + 7, 2, rgb(...look.ink));
    g.text(look.about, r.x + 82, r.y + 27, 1, '#fff');
    g.text(label(name), r.x + 82, r.y + 41, 1, rgb(...look.ink));
    for (let k = 0; k < 6; k++) { // how hard it is, in blocks
      g.color(...(k < l ? PIPS[l - 1] : [20, 16, 22]));
      g.fill(r.x + 212 + k * 13, r.y + 41, 10, 8);
    }
    button(visit(r), 'VISIT', [74, 94, 66]);
    button(complete(r), done ? 'DONE' : 'COMPLETE', done ? [52, 48, 54] : [74, 94, 66], done ? rgb(196, 190, 176) : '#fff');
    for (const f of fights(name, r)) {
      g.text(f.text, f.x, f.y + 4, 1, rgb(255, 232, 140));
      for (const [box, text, fill] of [[f.start, 'START', [74, 94, 66]], [f.end, 'END', [92, 40, 120]]]) {
        if (inRect(this.mouse, box)) { g.color(255, 232, 140); g.fill(box.x - 2, box.y - 2, box.w + 4, box.h + 4); }
        button(box, text, fill);
      }
    }
  }
}
