// Hovermode's screen (Hover.java): O switches it on and off anywhere in a game. While it is on, 1, 2 and 3 pick ZOOM,
// SIZE or SPEED, + and - change it, 0 resets; click yourself for the animals to spawn and the things to give yourself:
// click an animal, + and - say how many, then click the ground where they go. P lists the planets (easiest
// first, one long bar each in its own colours, scrolled by the wheel, the arrows or the bar at the side). A bar visits
// its planet, marks it complete, and has START and END for each boss that lives there; the skip to the Everything
// ending (V) is at the top.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { ZOOMS, SIZES, SPEEDS, GIVE, giveName, CITY_LIST } from '../sim/hover.js';
import { FIGHTS } from '../sim/bossjump.js';
import { PLANETS, isDone, level, label } from '../sim/starchart.js';
import { CARDS, planetPicture } from './planetcards.js';
import { G, rgb } from './g.js';
import { textWidth } from './pixeltext.js';
import { picture } from './inventory.js';
import { inRect } from './widgets.js';
import { allOf } from './natives.js';
import { sfx } from './audio.js';
import { unlocked } from './lock.js';

const BOXES = [-1, 0, 1].map(k => ({ x: W / 2 - 66 + k * 138, y: 28, w: 132, h: 22 })); // zoom, size, speed
const CLOSE = { x: W - 40, y: 12, w: 28, h: 26 };
const TP = { x: W - 200, y: 28, w: 156, h: 22 }; // AUTO TP: straight to heaven's gates
const NEXT = { x: W - 368, y: 28, w: 156, h: 22 }; // does the step on the notepad for you
const COLS = 17, CELL = 52;
const cell = i => ({ x: 38 + (i % COLS) * CELL, y: 62 + Math.floor(i / COLS) * CELL, w: CELL - 4, h: CELL - 4 });
// the planet list: one bar under another, seen through LIST
const LIST = { x: 16, y: 44, w: 906, h: H - 56 };
const BAR = 72, STEP = BAR + 6;
const TRACK = { x: W - 34, y: LIST.y, w: 18, h: LIST.h };
const furthest = n => Math.max(0, n * STEP + 2 - LIST.h);
const card = (i, scroll = 0) => ({ x: LIST.x + 6, y: LIST.y + 4 + i * STEP - scroll, w: LIST.w - 12, h: BAR });
const visit = r => ({ x: r.x + 308, y: r.y + 28, w: 76, h: 17 });
const complete = r => ({ x: r.x + 392, y: r.y + 28, w: 96, h: 17 });
const skyCity = r => ({ x: r.x + r.w - 372, y: r.y + 14, w: 156, h: 17 }); // on Stormloom's bar
const EVERYTHING = { x: 664, y: 12, w: 248, h: 26 }; // skip to the Everything ending
/** Each city's button sits on its own world's bar (the sky city has its own, lower down). */
const cityButtons = (name, r) => CITY_LIST.filter(c => c.planet === name && c.id !== 'sky').map((c, i, all) => { const w = all.length > 3 ? 50 : all.length > 2 ? 64 : 90; return { id: c.id, text: c.name, x: r.x + 308 + i * (w + (w > 50 ? 6 : 3)), y: r.y + 7, w, h: 16 }; });
const SHORT = { soulmaw: 'SOULMAW', inkbeard: 'INKBEARD' }; // two bosses share a card there
/** The boss buttons at the right of a planet's bar: each boss there, with where its START and END are. */
const MANY = 3, ROW = 22; // a planet with more fights than this keeps them in a drop-down under one button
const dropBtn = r => ({ x: r.x + r.w - 372, y: r.y + 40, w: 156, h: 17 }); // (the sky city's button is above)
/** The drop-down: below the button (or lifted so that it stays on the screen). */
const dropPanel = (name, r) => {
  const n = FIGHTS.filter(f => f.planet === name).length, b = dropBtn(r), h = n * ROW + 10;
  return { x: b.x - 6, y: Math.max(40, Math.min(b.y + b.h + 2, H - 8 - h)), w: 384, h };
};
const fights = (name, r) => {
  const mine = FIGHTS.filter(f => f.planet === name), many = mine.length > MANY, p = many ? dropPanel(name, r) : null;
  return mine.map((f, k, all) => {
    const x = many ? p.x + 6 : r.x + r.w - 372, y = many ? p.y + 5 + k * ROW : r.y + (all.length > 1 ? 16 + k * 24 : 28);
    return { id: f.id, text: all.length > 1 ? SHORT[f.id] ?? f.name : f.name, x, y,
      start: { x: x + 288, y, w: 42, h: 17 }, end: { x: x + 336, y, w: 28, h: 17 } };
  });
};
/** Which planet's drop-down is open: the mouse is on its button or on the list. */
const dropOpen = (mouse, order, scroll) => order.find((name, i) => {
  if (FIGHTS.filter(f => f.planet === name).length <= MANY) return false;
  const r = card(i, scroll);
  return (inRect(mouse, dropBtn(r)) && inRect(mouse, LIST)) || inRect(mouse, dropPanel(name, r));
}) ?? null;
// green for the easy ones through to red, and gold for the last
const PIPS = [[110, 220, 110], [180, 220, 90], [240, 214, 80], [250, 158, 70], [240, 84, 70], [255, 232, 150]];
const easiestFirst = () => [...PLANETS].sort((a, b) => level(a) - level(b));
const YOU = { x: W / 2 - 30, y: H / 2 - 30, w: 60, h: 60 }; // outside, the view is centred on you

// the two tabs of the menu you get by clicking yourself, and the animals' grid
const TAB_A = { x: 38, y: 18, w: 104, h: 24 }, TAB_I = { x: 148, y: 18, w: 90, h: 24 };
const NONE = { x: 700, y: 18, w: 196, h: 24 }; // remove all animals
const HERD = { x: 26, y: 52, w: 908, h: H - 96 }, ACROSS = 7, WIDE = 128, TALL = 92;
let every = null;
/** Every animal of every world, each once. */
function herd() {
  if (!every) {
    const named = new Map();
    for (const planet of PLANETS) allOf(planet).forEach((a, i) => { if (!named.has(a.name)) named.set(a.name, { from: planet, i, name: a.name }); });
    every = [...named.values()];
  }
  return every;
}
const SEARCH = { x: 344, y: 18, w: 188, h: 24 };
const pen = (k, scroll) => ({ x: HERD.x + 6 + (k % ACROSS) * WIDE, y: HERD.y + 4 + Math.floor(k / ACROSS) * TALL - scroll, w: WIDE - 6, h: TALL - 6 });
const lowest = (n = herd().length) => Math.max(0, Math.ceil(n / ACROSS) * TALL + 8 - HERD.h);

export class HoverPanel {
  constructor() {
    this.menu = null; // 'animals' | 'items' | 'planets'
    this.placing = null; // an animal picked, waiting for a click on the ground: { from, i, name, n }
    this.down = 0; // how far down the animals
    this.query = ''; // what has been typed in the search box
    this.pick = 0; // 0: zoom, 1: size, 2: speed
    this.row = 0; // the chosen planet bar (easiest first)
    this.scroll = 0; // how far down the list, in pixels
    this.mouse = { x: 0, y: 0 };
    globalThis.window?.addEventListener('wheel', e => {
      const d = e.deltaY * (e.deltaMode === 1 ? 30 : 1);
      if (this.menu === 'planets') this.slide(this.scroll + d);
      if (this.menu === 'animals') this.down = Math.round(Math.max(0, Math.min(lowest(this.animals().length), this.down + d)));
    }, { passive: true });
  }

  /** True while a search box is taking the letters. */
  typing() { return this.menu === 'animals' || this.menu === 'items'; }
  matches(name) { return name.toUpperCase().includes(this.query.toUpperCase().trim()); }
  animals() { return herd().filter(a => this.matches(a.name)); }
  items() { return GIVE.filter(item => this.matches(giveName(item))); }

  slide(to) { this.scroll = Math.round(Math.max(0, Math.min(furthest(PLANETS.length), to))); }

  /** Bring the chosen bar into view. */
  show() {
    const top = this.row * STEP;
    this.slide(Math.max(Math.min(this.scroll, top), top + STEP + 2 - LIST.h));
  }

  /** Takes its own keys and clicks out of this tick's input. Returns { input, commands }. */
  update(input, state, me) {
    const player = state.players[me], commands = [];
    const none = { input, commands };
    if (!player || state.phase === 'lobby' || state.school) return none;
    if (!unlocked()) { // (a save made with it on wakes up without it)
      this.menu = this.placing = null;
      if (player.hover?.on) commands.push({ type: 'hover' });
      return none;
    }
    this.mouse = input.mouse;
    const searching = this.typing();
    if (searching) { // the letters go into the search box
      for (const k of input.pressed) {
        if (/^[a-z0-9 ]$/.test(k) && this.query.length < 18) this.query += k;
        else if (k === 'backspace') this.query = this.query.slice(0, -1);
        else continue;
        this.down = 0;
      }
    } else this.query = '';
    if (!searching && input.pressed.has('o')) {
      commands.push({ type: 'hover' });
      this.menu = null;
      sfx('glint', 90);
    }
    if (!player.hover?.on) { this.menu = null; this.placing = null; return none; }
    const { pressed, clicks } = input;
    const hit = r => clicks.some(c => inRect(c, r));

    if (!searching && pressed.has('p')) {
      this.menu = this.menu === 'planets' ? null : 'planets';
      this.placing = null;
      if (this.menu) this.show();
    }
    if (this.menu) {
      if ((!searching && pressed.has('x')) || pressed.has('escape') || hit(CLOSE)) this.menu = null;
      else if (this.menu === 'animals') {
        const step = (pressed.has('arrowdown') ? TALL : 0) - (pressed.has('arrowup') ? TALL : 0), found = this.animals();
        this.down = Math.max(0, Math.min(lowest(found.length), this.down + step));
        if (hit(TAB_I)) this.menu = 'items';
        else if (hit(NONE)) { commands.push({ type: 'hoverSpawnClear' }); this.menu = null; sfx('pop', 60); }
        else {
          const seen = clicks.filter(c => inRect(c, HERD));
          const k = found.findIndex((a, i) => seen.some(c => inRect(c, pen(i, this.down))));
          if (k >= 0) { this.placing = { ...found[k], n: 1 }; this.menu = null; sfx('select', 60); }
        }
      } else if (this.menu === 'items') {
        if (hit(TAB_A)) this.menu = 'animals';
        this.items().forEach((item, i) => { if (hit(cell(i))) { commands.push({ type: 'hoverGive', item }); sfx('select', 60); } });
      } else {
        const order = easiestFirst(), n = order.length, was = this.row;
        if (pressed.has('arrowup') || pressed.has('w') || pressed.has('arrowleft') || pressed.has('a')) this.row = (was + n - 1) % n;
        if (pressed.has('arrowdown') || pressed.has('s') || pressed.has('arrowright') || pressed.has('d')) this.row = (was + 1) % n;
        if (this.row !== was) this.show();
        // the bar at the side: click or drag it
        const { mouse } = input;
        if (mouse.down && inRect(mouse, TRACK)) this.slide((mouse.y - TRACK.y) / TRACK.h * (n * STEP) - LIST.h / 2);
        const seen = clicks.filter(c => inRect(c, LIST)), press = r => seen.some(c => inRect(c, r));
        const go = i => { commands.push({ type: 'hoverVisit', planet: order[i] }); this.menu = null; sfx('open', 70); };
        const up = () => { commands.push({ type: 'hoverSkyCity' }); this.menu = null; sfx('open', 70); };
        const town = id => { commands.push({ type: 'hoverCity', city: id }); this.menu = null; sfx('open', 70); };
        const finish = i => { commands.push({ type: 'hoverComplete', planet: order[i] }); sfx('select', 60); };
        const battle = (boss, at) => { commands.push({ type: 'hoverBoss', boss, at }); this.menu = null; sfx('open', 70); };
        // 1 and 2: the start and end of the chosen planet's boss; 3 and 4: of its second
        const keyed = ['1', '2', '3', '4'].findIndex(k => pressed.has(k));
        const nth = order[this.row] === 'Stormloom' ? keyed - 1 : keyed; // (there, 1 is the sky city)
        const chosen = nth < 0 ? null : fights(order[this.row], card(this.row))[nth >> 1]; // (the first fights of a long list)
        if (pressed.has('v') || hit(EVERYTHING)) {
          commands.push({ type: 'hoverEverything' });
          this.menu = null;
          sfx('open', 70);
        } else if (chosen) battle(chosen.id, nth & 1 ? 'end' : 'start');
        else if (keyed === 0 && order[this.row] === 'Stormloom') up();
        else if (pressed.has('enter') || pressed.has('e')) go(this.row);
        else if (pressed.has('c')) finish(this.row);
        else {
          const open = dropOpen(input.mouse, order, this.scroll);
          const hit = open && fights(open, card(order.indexOf(open), this.scroll)).find(f => press(f.start) || press(f.end));
          if (hit) { const f = fights(open, card(order.indexOf(open), this.scroll)).find(q => q.id === hit.id); battle(f.id, press(f.start) ? 'start' : 'end'); return { input: { held: new Set(), pressed: new Set(), clicks: [], downs: [], mouse: { x: 0, y: 0, down: false, inside: false } }, commands }; }
          order.forEach((name, i) => {
            const r = card(i, this.scroll), there = FIGHTS.filter(f => f.planet === name).length > MANY ? [] : fights(name, r);
            const from = there.find(f => press(f.start)), to = there.find(f => press(f.end)), city = cityButtons(name, r).find(press);
            if (city) town(city.id);
            else if (from) battle(from.id, 'start');
            else if (to) battle(to.id, 'end');
            else if (name === 'Stormloom' && press(skyCity(r))) up();
            else if (press(complete(r))) finish(i);
            else if (press(r)) go(i); // anywhere else on its bar
          });
        }
      }
      // while a menu is open you stand still
      return { input: { held: new Set(), pressed: new Set(), clicks: [], downs: [], mouse: { x: 0, y: 0, down: false, inside: false } }, commands };
    }

    if (this.placing) { // + and - say how many; the next click on the ground puts them there
      const p = this.placing, d = pressed.has('=') || pressed.has('+') ? 1 : pressed.has('-') ? -1 : 0;
      p.n = Math.max(1, Math.min(20, p.n + d));
      const at = clicks.find(c => !BOXES.some(box => inRect(c, box)) && !inRect(c, TP));
      if (pressed.has('x') || pressed.has('escape')) this.placing = null;
      else if (at) {
        const zoom = ZOOMS[player.hover.zoom ?? 5]; // (the view is centred on you)
        commands.push({ type: 'hoverSpawn', from: p.from, i: p.i, n: p.n, name: p.name, dx: (at.x - W / 2) / zoom, dy: (at.y - H / 2) / zoom });
        this.placing = null;
        sfx('open', 70);
      }
      const mine = new Set(['x', 'escape', '+', '-', '=', 'f']);
      return { input: { ...input, held: new Set([...input.held].filter(k => !mine.has(k))), pressed: new Set([...pressed].filter(k => !mine.has(k))), clicks: [], downs: [] }, commands };
    }

    if (pressed.has('1')) this.pick = 0;
    if (pressed.has('2')) this.pick = 1;
    if (pressed.has('3')) this.pick = 2;
    BOXES.forEach((box, i) => { if (hit(box)) this.pick = i; });
    if (hit(TP)) { commands.push({ type: 'hoverHeaven' }); sfx('open', 70); }
    const d = pressed.has('=') || pressed.has('+') ? 1 : pressed.has('-') ? -1 : 0;
    if (d) commands.push({ type: ['hoverZoom', 'hoverSize', 'hoverSpeed'][this.pick], d });
    if (pressed.has('0')) commands.push({ type: 'hoverReset' });
    if (pressed.has('b') || hit(NEXT)) { commands.push({ type: 'hoverStep' }); sfx('open', 70); }
    if (pressed.has('n')) { commands.push({ type: 'hoverBoss' }); sfx('open', 70); }
    if (player.area === 'planet' && !player.choice && hit(YOU)) this.menu = 'animals';

    const mine = new Set(['o', 'p', 'n', 'b', '0', '1', '2', '3', '+', '-', '=']);
    const keep = c => ![...BOXES, TP, NEXT].some(box => inRect(c, box)) && !(player.area === 'planet' && inRect(c, YOU));
    return {
      input: {
        held: new Set([...input.held].filter(k => !mine.has(k))),
        pressed: new Set([...pressed].filter(k => !mine.has(k))),
        clicks: clicks.filter(keep), downs: input.downs.filter(keep), mouse: input.mouse,
      },
      commands,
    };
  }

  searchBox(g) {
    const s = SEARCH;
    g.color(255, 214, 90); g.fill(s.x - 2, s.y - 2, s.w + 4, s.h + 4);
    g.color(24, 20, 36); g.fill(s.x, s.y, s.w, s.h);
    const on = Math.floor(Date.now() / 450) % 2 ? '_' : '';
    g.text(this.query ? this.query.toUpperCase() + on : `TYPE TO SEARCH${on}`, s.x + 8, s.y + 5, 2, this.query ? '#fff' : rgb(140, 130, 160));
  }

  draw(ctx, state, me) {
    const player = state.players[me];
    const g = new G(ctx);
    if (state.auto?.skip) {
      const text = 'SKIPPING THE STEP...', w = textWidth(text, 3) + 32;
      g.color(10, 8, 14, 220); g.fill(W / 2 - w / 2, 60, w, 37);
      g.text(text, W / 2 - w / 2 + 16, 68, 3, rgb(255, 232, 140));
      return;
    }
    if (!player?.hover?.on || state.phase === 'lobby') return;
    const button = (r, text, fill, ink = '#fff', scale = 1) => {
      g.color(12, 8, 12); g.fill(r.x - 1, r.y - 1, r.w + 2, r.h + 2);
      g.color(...fill); g.fill(r.x, r.y, r.w, r.h);
      g.text(text, r.x + Math.round((r.w - textWidth(text, scale)) / 2), r.y + Math.round((r.h - 7 * scale) / 2), scale, ink);
    };
    const gold = rgb(255, 232, 140), grey = rgb(196, 190, 176);

    if (!this.menu) {
      const names = [`ZOOM ${ZOOMS[player.hover.zoom ?? 5]}X`, `SIZE ${SIZES[player.hover.size]}X`, `SPEED ${SPEEDS[player.hover.speed]}X`];
      BOXES.forEach((box, i) => button(box, names[i], i === this.pick ? [96, 72, 30] : [30, 24, 28], i === this.pick ? gold : grey, 2));
      button(TP, 'AUTO TP: HEAVEN', inRect(this.mouse, TP) ? [150, 116, 36] : [96, 72, 30], gold);
      button(NEXT, 'SKIP STEP  (B)', inRect(this.mouse, NEXT) ? [70, 130, 80] : [50, 96, 62], gold);
      const hint = 'HOVERMODE   1/2/3 PICK  +/- CHANGE  0 RESET   CLICK YOURSELF: ANIMALS + ITEMS   P: PLANETS + BOSSES   B: SKIP STEP  N: ENDING  O: OFF';
      const w = textWidth(hint) + 12;
      g.color(10, 8, 14, 200); g.fill(W / 2 - w / 2, 54, w, 14);
      g.text(hint, W / 2 - w / 2 + 6, 58, 1, gold);
      if (this.placing) {
        const text = `CLICK THE GROUND: ${this.placing.n} X ${this.placing.name}`;
        const keys = '+ - HOW MANY    X CANCEL', wide = Math.max(textWidth(text, 2), textWidth(keys)) + 16;
        g.color(10, 8, 14, 220); g.fill(W / 2 - wide / 2, 74, wide, 38);
        g.text(text, W / 2 - textWidth(text, 2) / 2, 79, 2, '#fff');
        g.text(keys, W / 2 - textWidth(keys) / 2, 99, 1, gold);
      }
      return;
    }

    g.color(12, 10, 18, 240); g.fill(10, 8, W - 20, H - 16);
    g.color(255, 214, 90); g.fill(10, 8, W - 20, 2);
    button(CLOSE, 'X', [120, 50, 44]);
    if (this.menu !== 'planets') {
      button(TAB_A, 'ANIMALS', this.menu === 'animals' ? [120, 96, 50] : [60, 52, 64], gold, 2);
      button(TAB_I, 'ITEMS', this.menu === 'items' ? [120, 96, 50] : [60, 52, 64], gold, 2);
    }
    if (this.menu === 'animals') {
      this.searchBox(g);
      button(NONE, 'REMOVE ALL ANIMALS', [120, 50, 44]);
      ctx.save();
      ctx.beginPath();
      ctx.rect(HERD.x, HERD.y, HERD.w, HERD.h);
      ctx.clip();
      this.animals().forEach((a, k) => {
        const r = pen(k, this.down);
        if (r.y + r.h < HERD.y || r.y > HERD.y + HERD.h) return;
        const on = inRect(this.mouse, r) && inRect(this.mouse, HERD);
        g.color(...(on ? [84, 66, 34] : [36, 32, 42])); g.fill(r.x, r.y, r.w, r.h);
        ctx.save();
        ctx.translate(r.x + r.w / 2, r.y + r.h - 16);
        ctx.scale(0.7, 0.7);
        allOf(a.from)[a.i].draw(g, 0, 0, state.tick, false);
        ctx.restore();
        g.text(a.name, r.x + Math.round((r.w - textWidth(a.name)) / 2), r.y + r.h - 11, 1, on ? gold : '#fff');
      });
      ctx.restore();
      const more = 'CLICK ONE, THEN THE GROUND.  WHEEL OR UP / DOWN FOR MORE';
      g.text(more, W / 2 - textWidth(more) / 2, H - 28, 1, grey);
      return;
    }
    if (this.menu === 'items') {
      this.searchBox(g);
      g.text('CLICK A THING TO HAVE IT', 548, 26, 1, gold);
      let over = null;
      this.items().forEach((item, i) => {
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
    g.text('PLANETS   WHEEL SCROLL  ENTER VISIT  C COMPLETE  1/2 BOSS (3/4 SECOND)', 24, 22, 1, gold);
    if (inRect(this.mouse, EVERYTHING)) { g.color(255, 232, 140); g.fill(EVERYTHING.x - 3, EVERYTHING.y - 3, EVERYTHING.w + 6, EVERYTHING.h + 6); }
    button(EVERYTHING, 'SKIP TO EVERYTHING ENDING  (V)', [130, 100, 30]);
    ctx.save();
    ctx.beginPath();
    ctx.rect(LIST.x, LIST.y, LIST.w, LIST.h);
    ctx.clip();
    easiestFirst().forEach((name, i) => {
      const r = card(i, this.scroll);
      if (r.y + r.h > LIST.y && r.y < LIST.y + LIST.h) this.drawCard(g, button, state, name, r, i === this.row);
    });
    ctx.restore();
    this.dropped = dropOpen(this.mouse, easiestFirst(), this.scroll);
    if (this.dropped) { // the open drop-down, over everything
      const name = this.dropped, r = card(easiestFirst().indexOf(name), this.scroll), p = dropPanel(name, r);
      g.color(255, 232, 140); g.fill(p.x - 2, p.y - 2, p.w + 4, p.h + 4);
      g.color(30, 24, 38); g.fill(p.x, p.y, p.w, p.h);
      for (const f of fights(name, r)) {
        g.text(f.text, f.x, f.y + 5, 1, rgb(255, 232, 140));
        for (const [box, text, fill] of [[f.start, 'START', [74, 94, 66]], [f.end, 'END', [92, 40, 120]]]) {
          if (inRect(this.mouse, box)) { g.color(255, 255, 255); g.fill(box.x - 2, box.y - 2, box.w + 4, box.h + 4); }
          button(box, text, fill);
        }
      }
    }
    const all = PLANETS.length * STEP + 2, thumb = Math.round(TRACK.h * Math.min(1, LIST.h / all));
    g.color(36, 32, 42); g.fill(TRACK.x, TRACK.y, TRACK.w, TRACK.h);
    g.color(255, 214, 90); g.fill(TRACK.x + 3, TRACK.y + Math.round((TRACK.h - thumb) * (this.scroll / (furthest(PLANETS.length) || 1))), TRACK.w - 6, thumb);
  }
  drawCard(g, button, state, name, r, chosen) {
    const look = CARDS[name], done = isDone(state.progress, name), l = level(name);
    const on = chosen || inRect(this.mouse, r) && inRect(this.mouse, LIST);
    g.color(...(on ? [255, 232, 140] : look.ink.map(v => Math.round(v * 0.55))));
    g.fill(r.x - (on ? 3 : 1), r.y - (on ? 3 : 1), r.w + (on ? 6 : 2), r.h + (on ? 6 : 2));
    g.color(...look.back.map(v => Math.round(v * (on ? 0.8 : 0.6))));
    g.fill(r.x, r.y, r.w, r.h);
    planetPicture(g, name, r.x + 8, r.y + 4, 64);
    g.shadowed(name.toUpperCase(), r.x + 82, r.y + 10, 2, rgb(...look.ink));
    g.text(look.about, r.x + 82, r.y + 34, 1, '#fff');
    g.text(label(name), r.x + 82, r.y + 52, 1, rgb(...look.ink));
    for (let k = 0; k < 6; k++) { // how hard it is, in blocks
      g.color(...(k < l ? PIPS[l - 1] : [20, 16, 22]));
      g.fill(r.x + 308 + k * 13, r.y + 52, 10, 8);
    }
    for (const box of cityButtons(name, r)) {
      if (inRect(this.mouse, box)) { g.color(255, 232, 140); g.fill(box.x - 2, box.y - 2, box.w + 4, box.h + 4); }
      button(box, box.text, [40, 120, 190]);
    }
    button(visit(r), 'VISIT', [74, 94, 66]);
    button(complete(r), done ? 'DONE' : 'COMPLETE', done ? [52, 48, 54] : [74, 94, 66], done ? rgb(196, 190, 176) : '#fff');
    if (name === 'Stormloom') {
      const box = skyCity(r);
      if (inRect(this.mouse, box)) { g.color(255, 232, 140); g.fill(box.x - 2, box.y - 2, box.w + 4, box.h + 4); }
      button(box, 'GO TO SKY CITY  (1)', [40, 120, 190]);
    }
    if (FIGHTS.filter(f => f.planet === name).length > MANY) {
      const box = dropBtn(r), open = this.dropped === name;
      if (open || inRect(this.mouse, box)) { g.color(255, 232, 140); g.fill(box.x - 2, box.y - 2, box.w + 4, box.h + 4); }
      button(box, 'BOSS FIGHTS  v', [150, 60, 60]);
      return;
    }
    for (const f of fights(name, r)) {
      g.text(f.text, f.x, f.y + 5, 1, rgb(255, 232, 140));
      for (const [box, text, fill] of [[f.start, 'START', [74, 94, 66]], [f.end, 'END', [92, 40, 120]]]) {
        if (inRect(this.mouse, box)) { g.color(255, 232, 140); g.fill(box.x - 2, box.y - 2, box.w + 4, box.h + 4); }
        button(box, text, fill);
      }
    }
  }
}
