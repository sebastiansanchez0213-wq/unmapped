// The inventory (Inventory.java), the bag (BagView), research pages (ItemView), the rocket's console and cargo
// (RocketConsole, RocketInventory) and the rocket detector (RocketDetectorView), laid out as the game lays them
// out. Which panel is open and what is selected is this player's own; what is carried is in the shared state.
// The item pictures in assets/items were drawn by the game's own code.

import { VIEW_W, VIEW_H } from '../sim/space.js';
import * as P from '../sim/primer.js';
import { sfx } from './audio.js';
import { itemName, itemText, bagLimit, hasRoom, kinds, LAB } from '../sim/bag.js';
import { ITEMS } from '../sim/items.js';
import { toolIcon } from './pauseart.js';
import { PLANETS, level, label, isDone, unlocked, maxLevel } from '../sim/starchart.js';

const SIZE = { inv: [220, 396], bag: [640, 408], console: [300, 236], cargo: [560, 350], view: [560, 350], detector: [300, 150], planets: [380, 320] };
// PlanetStyle's main colour for each planet
const PLANET_RGB = { Primer: [86, 176, 132], Vigil: [158, 116, 196], Doodlum: [236, 232, 214], Hollowhall: [84, 46, 124], Flesheng: [170, 44, 73],
  Corona: [200, 60, 60], Gambit: [232, 224, 200], Circuitra: [24, 52, 40], Osseon: [0, 140, 186], Tempus: [214, 184, 128],
  Null: [60, 60, 72], Stormloom: [236, 140, 110], Derma: [220, 166, 140], Lethe: [122, 16, 40],
  Empyrean: [250, 240, 214], Swarm: [24, 26, 36], Hush: [122, 88, 168], Fathom: [40, 96, 190], Coldcourt: [160, 190, 240], Lodestone: [150, 158, 174], Mossvale: [108, 140, 58] };
const PLANET_ORDER = [...PLANETS].sort((a, b) => level(a) - level(b)); // easiest first
const LIST_ROWS = 8, LIST_Y = 58, ROW = 26, LIST_MAX = PLANET_ORDER.length - LIST_ROWS;
const TIME_NAME = ['STILLWATCH', 'BACKSPRING', 'DRAGGLASS', 'QUICKENING COIL'];
const TIME_ABOUT = [
  'A pocket watch whose face is frost. Tap 1: the world around you stops for six seconds (even the quicksand).',
  'A spring wound the wrong way. Hold 2: the world runs backwards around you while you walk. Mends shattered sundials.',
  'An hourglass full of amber, not sand. Tap 3: for ten seconds everything, you too, runs at half speed.',
  "A brass coil that hums and won't sit still. Hold 4: everything, you too, runs twice as fast. Opens bloomclocks."];
const TIME_RECIPE = [['Clock Gear', 'Rime Crystal', 'Time Fragment'], ['Tockcoil', 'Clock Gear', 'Echo Pod'],
  ['Hourglass', 'Pale Glass', 'Marsh Moss'], ['Gnomon Spine', 'Dust Glass', 'Spire Wood']];

const images = {};
export function picture(name, folder = 'items') {
  const key = `${folder}/${name}`;
  if (!images[key]) {
    images[key] = new Image();
    images[key].src = `assets/${key}.png`;
  }
  return images[key];
}
const ready = image => image.complete && image.naturalWidth > 0;

const nameOf = t => (P.isTool(t) ? P.TOOL_NAME[t] : itemName(t));
const NOTES_SHOWN = 6;
/** Where the nth of `count` things lies in a list: big rows, then small ones, then two columns of small ones. */
const rowAt = (n, count) => (count <= 5 ? [13, 85 + n * 38, 178, 34] : count <= 10 ? [13, 85 + n * 20, 178, 16] : [13 + Math.floor(n / 11) * 90, 85 + n % 11 * 18, 88, 16]);
const many = (p, t) => p.bag.filter(q => q === t).length;
const inBox = (x, y, bx, by, bw, bh) => x >= bx && y >= by && x < bx + bw && y < by + bh;
const rgb = (r, g, b, a = 255) => `rgba(${r},${g},${b},${a / 255})`;
const mmss = ticks => { const s = Math.ceil(ticks / 50); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

export class Inventory {
  constructor() {
    for (const name of ['bag', 'rocketfinder', 'liquiddetector', 'baginventory', 'cube23', 'cube26', 'cube28', 'cube56', 'fragment0', 'fragment1', 'fragment2', 'fragment3']) picture(name);
    this.panel = null; // 'inv', 'bag', 'console', 'cargo', 'view' or 'detector'
    this.equipped = null;
    this.message = '';
    this.noticeT = 0;
  }

  /** While a research page is up you stand still (in your pack you can still walk). */
  get holds() { return this.panel === 'view' || this.panel === 'planets'; }

  say(text) { this.message = text; this.noticeT = 200; }

  open(panel, commands) {
    const was = this.panel;
    this.panel = panel;
    if (was === 'bag' && panel !== 'bag') commands.push({ type: 'bag', open: false });
    if (was === 'cargo' && panel !== 'cargo') commands.push({ type: 'cargoClosed' });
    if (panel === 'bag') {
      this.selected = 0;
      this.message = '';
      commands.push({ type: 'bag', open: true });
    } else this.noticeT = 0;
    if (panel === 'inv') this.shown = null;
    if (panel === 'console') commands.push({ type: 'console' });
    if (panel === 'cargo') Object.assign(this, { tab: 'bag', bagIndex: 0, toolIndex: -1, cargoIndex: -1, picked: null, pickFromBag: true });
    if (panel === 'detector') commands.push({ type: 'detector' });
  }

  research(mode, p) {
    this.open('view', []);
    this.mode = mode; // 0 inventory, 1 discoveries, 2 crafting
    this.recipe = 1; // (page 0 was the marrow spear, which nothing could be gathered for)
    this.pick = mode === 1 ? p.known[0] ?? null : p.bag[0] ?? null;
    this.page = 0;
  }

  /** F. */
  toggle(commands) {
    if (this.panel === 'inv' || this.panel === 'bag') { sfx('close'); this.open(null, commands); return; }
    if (this.panel === 'view' || this.panel === 'console' || this.panel === 'cargo') return;
    sfx('open');
    this.open(this.hasBag ? 'bag' : 'inv', commands);
  }

  origin() {
    const [w, h] = SIZE[this.panel];
    return [VIEW_W / 2 - w / 2, VIEW_H / 2 - h / 2];
  }

  /** Takes the keys and clicks meant for the open panel. Returns the clicks that missed it. */
  update(input, state, commands) {
    const p = state.primer;
    if (this.noticeT > 0) this.noticeT--;
    this.progress = state.progress;
    this.hasBag = p.tools.includes('bag'); // F opens the whole pack, or only your tools while the bag lies in the rocket
    // things are dropped, used up and handed over while a panel is open: never go on showing what is gone
    if (this.shown && !p.bag.includes(this.shown)) this.shown = null;
    if (this.panel === 'view' && this.mode === 0 && !p.bag.includes(this.pick)) this.pick = p.bag[0] ?? null;
    if (this.panel === 'cargo' && this.picked && ![p.bag, p.tools, p.cargo].some(l => l.includes(this.picked))) this.picked = null;
    if (this.equipped && !p.tools.includes(this.equipped)) this.equipped = null;
    if (this.panel === 'bag' && !this.hasBag) this.open('inv', commands);
    if (!this.panel) return input.clicks;
    if (this.panel === 'planets') { // arrows or W / S scroll
      const step = (input.pressed.has('arrowdown') || input.pressed.has('s') ? 1 : 0) - (input.pressed.has('arrowup') || input.pressed.has('w') ? 1 : 0);
      this.top = Math.max(0, Math.min(LIST_MAX, this.top + step));
    }
    if (input.pressed.has('escape') || (input.pressed.has('e') && (this.panel === 'inv' || this.panel === 'bag'))) {
      sfx('close');
      this.open(null, commands);
      return [];
    }
    const [ox, oy] = this.origin(), [w, h] = SIZE[this.panel];
    const missed = [];
    for (const click of input.clicks) {
      if (!this.panel) break;
      const x = click.x - ox, y = click.y - oy;
      if (inBox(x, y, 0, 0, w, h)) this[`${this.panel}Click`](x, y, p, commands);
      else missed.push(click);
    }
    return missed;
  }

  // ---- clicks, in each panel's own coordinates ----

  invClick(x, y, p, commands) {
    for (let i = 0; i < p.tools.length; i++) {
      const cx = 110 + (i - 1) * 60;
      if (!inBox(x, y, cx - 20, 41, 40, 40)) continue;
      const t = p.tools[i];
      if (t !== 'bag') this.equipped = t;
      if (t === 'bag') this.open('bag', commands);
      else if (t === 'rocketfinder') this.open('detector', commands);
      else this.research(0, p);
      return;
    }
    if (p.tools.includes('bag')) {
      for (let i = 0; i < p.bag.length; i++) {
        if (inBox(x, y, 19, 100 + i * 26, 28, 26)) { this.shown = p.bag[i]; return; }
      }
    }
    this.open(null, commands); // a click anywhere else on the panel closes it
  }

  /** Where things lie in the pack: the three tools, then the bag, seven to a row. */
  toolBox(i) { return [16 + i * 62, 54]; }
  bagBox(n) { return [16 + n % 7 * 44, 152 + Math.floor(n / 7) * 44]; }

  bagClick(x, y, p, commands) {
    if (inBox(x, y, 606, 8, 26, 24)) { this.open(null, commands); return; }
    for (let i = 0; i < p.tools.length; i++) {
      const [bx, by] = this.toolBox(i), t = p.tools[i];
      if (!inBox(x, y, bx, by, 56, 56)) continue;
      if (t === 'bag') return;
      this.equipped = t;
      if (t === 'rocketfinder') this.open('detector', commands);
      else { this.open(null, commands); this.research(0, p); }
      return;
    }
    const list = kinds(p);
    for (let n = 0; n < bagLimit(p); n++) {
      const [bx, by] = this.bagBox(n);
      if (inBox(x, y, bx, by, 40, 40)) { this.selected = n; this.message = list[n] ? '' : 'Empty place.'; }
    }
    const type = list[this.selected], at = p.bag.indexOf(type);
    if (type && inBox(x, y, 344, 282, 130, 30)) {
      if (!p.tools.includes('liquiddetector')) this.message = 'The analysis tool is in the rocket.';
      else if (p.known.includes(type)) this.message = 'Already analysed.';
      else if (p.analysing) this.message = `Already analysing ${nameOf(p.analysingItem)}.`;
      else { this.message = ''; commands.push({ type: 'analyze', i: at }); }
    } else if (type && inBox(x, y, 480, 282, 144, 30)) {
      if (!p.tools.includes('liquiddetector')) this.message = 'The analysis tool is in the rocket.';
      else if (p.bag.every(t => p.known.includes(t))) this.message = 'Everything in here is analysed.';
      else { this.message = ''; commands.push({ type: 'analyze', all: true }); }
    } else if (type && inBox(x, y, 344, 318, 88, 26)) {
      this.message = `Dropped ${nameOf(type)}.`;
      sfx('close');
      commands.push({ type: 'drop', i: at });
    } else if (inBox(x, y, 438, 318, 90, 26)) { this.open(null, commands); this.research(1, p); }
    else if (inBox(x, y, 534, 318, 90, 26)) { this.open(null, commands); this.research(2, p); }
  }

  consoleClick(x, y, p, commands) {
    if (inBox(x, y, 270, 10, 20, 20)) this.open(null, commands);
    else if (inBox(x, y, 30, 66, 240, 32)) this.open('cargo', commands);
    else if (inBox(x, y, 30, 162, 240, 32)) {
      this.top = 0;
      this.open('planets', commands);
    }
    else if (inBox(x, y, 30, 116, 240, 32)) { // lift-off is only from the pilot seat
      if (p.step >= P.DONE) this.say('Sit in the PILOT SEAT in NAVIGATION.');
      else { this.open(null, commands); this.refused = true; }
    }
  }

  planetsClick(x, y, p, commands) {
    const by = LIST_Y + LIST_ROWS * ROW + 8;
    if (inBox(x, y, 350, 10, 20, 20)) this.open(null, commands);
    else if (inBox(x, y, 20, by, 166, 20)) this.top = Math.max(0, this.top - 3);
    else if (inBox(x, y, 194, by, 166, 20)) this.top = Math.min(LIST_MAX, this.top + 3);
  }

  cargoClick(x, y, p, commands) {
    if (inBox(x, y, 530, 10, 20, 20)) { this.open(null, commands); return; }
    const pickFrom = (list, i) => { this.picked = list[i] ?? this.picked; };
    for (const [tab, at, list, index] of [['bag', 13, kinds(p), 'bagIndex'], ['tools', 73, p.tools, 'toolIndex'], ['cargo', 133, p.cargo, 'cargoIndex']]) {
      if (!inBox(x, y, at, 40, 58, 22)) continue;
      this.tab = tab;
      if (this[index] < 0 && list.length > 0) this[index] = 0;
      pickFrom(list, this[index]);
      return;
    }
    if (inBox(x, y, 13, 288, 178, 28)) { this.move(p, commands); return; }
    if (inBox(x, y, 205, 288, 320, 28)) { this.say('Analyse with the analysis tool, from your bag.'); return; }
    const list = this.tab === 'cargo' ? p.cargo : this.tab === 'tools' ? p.tools : kinds(p), index = this.tab === 'cargo' ? 'cargoIndex' : this.tab === 'tools' ? 'toolIndex' : 'bagIndex';
    list.forEach((t, n) => {
      if (inBox(x, y, ...(this.tab === 'cargo' ? [13, 70 + n * 26, 178, 24] : this.tab === 'tools' ? [13, 70 + n * 38, 178, 34] : rowAt(n, list.length)))) { this[index] = n; this.picked = t; }
    });
  }

  /** TAKE OUT, or STORE IN ROCKET. */
  move(p, commands) {
    if (this.tab === 'cargo') {
      const t = p.cargo[this.cargoIndex];
      if (!t) return this.say('Select a cargo item first.');
      if (P.isTool(t) && p.tools.length >= P.TOOL_LIMIT) return this.say('All three tool slots are full.');
      if (!P.isTool(t) && !p.tools.includes('bag')) return this.say('Your bag is in the cargo. Take it first.');
      if (!P.isTool(t) && !hasRoom(p, t)) return this.say('Your sample bag is full.');
      commands.push({ type: 'takeOut', i: this.cargoIndex });
      this.cargoIndex = Math.min(this.cargoIndex, p.cargo.length - 2);
      this.picked = t;
      return this.say(P.isTool(t) ? `Took the ${nameOf(t).toLowerCase()}.` : `Took ${nameOf(t)} into your bag.`);
    }
    const tools = this.tab === 'tools';
    const index = tools ? 'toolIndex' : 'bagIndex', list = tools ? p.tools : kinds(p);
    const t = list[this[index]];
    if (!t) return this.say(tools ? 'Select a tool first.' : 'Select a bag specimen first.');
    if (p.cargo.length >= P.CARGO_LIMIT) return this.say('Rocket cargo is full.');
    if (t === 'bag' && p.bag.length > 0) return this.say('Empty the bag before you leave it here.');
    commands.push({ type: tools ? 'storeTool' : 'storeItem', i: tools ? this[index] : p.bag.indexOf(t) });
    if (tools || many(p, t) < 2) this[index] = Math.min(this[index], list.length - 2);
    this.picked = t;
    if (this.equipped === t) this.equipped = null;
    return this.say(tools ? `Stored the ${nameOf(t).toLowerCase()} in the rocket.` : `Stored ${nameOf(t)} in the rocket.`);
  }

  detectorClick(x, y, p, commands) { this.open(null, commands); }

  viewClick(x, y, p, commands) {
    if (inBox(x, y, 532, 4, 26, 26)) { this.open(null, commands); return; }
    if (inBox(x, y, 14, 40, 88, 25)) { this.mode = 0; return; }
    if (inBox(x, y, 110, 40, 106, 25)) { this.mode = 1; this.pick = p.known[0] ?? null; this.page = 0; return; }
    if (inBox(x, y, 224, 40, 100, 25)) { this.mode = 2; return; }
    if (this.mode === 0) {
      if (inBox(x, y, 205, 288, 320, 28)) {
        if (!p.tools.includes('liquiddetector')) this.say('The analysis tool is in the rocket.');
        else if (!this.pick) this.say('Select a specimen.');
        else if (p.known.includes(this.pick)) this.say('Already analysed.');
        else if (p.analysing) this.say(`Already analysing ${nameOf(p.analysingItem)}.`);
        else { this.say('Analysing...'); commands.push({ type: 'analyze', i: p.bag.indexOf(this.pick) }); }
      }
      kinds(p).forEach((t, n, all) => { if (inBox(x, y, ...rowAt(n, all.length))) this.pick = t; });
    } else if (this.mode === 1) {
      p.known.slice(this.page * NOTES_SHOWN, (this.page + 1) * NOTES_SHOWN).forEach((t, n) => { if (inBox(x, y, 13, 85 + n * 31, 178, 27)) this.pick = t; });
      if (p.known.length > NOTES_SHOWN && inBox(x, y, 13, 288, 178, 28)) this.page = (this.page + 1) % Math.ceil(p.known.length / NOTES_SHOWN);
    } else if (inBox(x, y, 14, 288, 170, 28)) this.recipe = this.recipe % 8 + 1;
    else if (inBox(x, y, 205, 288, 132, 28)) {
      if (this.recipe >= 3) commands.push({ type: 'craft', recipe: this.recipe });
      else this.say(this.craftAnswer(p));
    }
  }

  /** Nothing on Primer can be crafted yet: the game's own refusals. */
  craftAnswer(p) {
    const r = this.recipe;
    if (r === 1) return 'You need the Tide Orb in your bag.';
    if (r === 2) return 'Need the four parts in the bag.';
    if (r === 3) return p.tools.length >= P.TOOL_LIMIT ? 'Your carried tool slots are full.' : 'Need 1 spire wood, 1 time fragment and 1 rime crystal in the bag.';
    if (r === 4) return 'Need the Hollow Heart, 1 Pause Flesh and 1 Glowling in the bag.';
    const parts = TIME_RECIPE[r - 5].map(t => `1 ${t.toLowerCase()}`);
    return `Need ${parts[0]}, ${parts[1]} and ${parts[2]} in the bag.`;
  }

  // ---- drawing ----

  draw(ctx, state, player) {
    if (!this.panel) return;
    const [ox, oy] = this.origin();
    ctx.save();
    ctx.translate(ox, oy);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    this[`${this.panel}Draw`](ctx, state.primer, state, player);
    ctx.restore();
  }

  box(ctx, x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }
  frame(ctx, x, y, w, h, color) { ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w, h); }
  text(ctx, s, x, y, color, font = '12px sans-serif') { ctx.fillStyle = color; ctx.font = font; ctx.fillText(s, x, y); }

  /** The game's word wrap: lines of up to `columns` letters. */
  wrap(ctx, s, x, y, columns, color, step = 16, font = '12px sans-serif', lines = 99) {
    let line = '', count = 0;
    for (const word of s.split(' ')) {
      if (line && (line + word).length > columns) {
        this.text(ctx, line, x, y, color, font);
        y += step;
        if (++count >= lines) return;
        line = '';
      }
      line += `${word} `;
    }
    if (line) this.text(ctx, line, x, y, color, font);
  }

  /** A tool's or an item's picture, fitted into a square. */
  icon(ctx, t, x, y, size) {
    const image = ['bag', 'rocketfinder', 'liquiddetector'].includes(t) ? picture(t) : t === P.CUBE_ITEM || (!ITEMS[t] && !P.isTool(t))
      ? picture(`cube${[23, 26, 28, 56].reduce((a, b) => (Math.abs(b - size) < Math.abs(a - size) ? b : a))}`) : picture(t, 'art/items');
    if (!ready(image)) return;
    const k = size / Math.max(image.naturalWidth, image.naturalHeight);
    const w = Math.max(1, Math.round(image.naturalWidth * k)), h = Math.max(1, Math.round(image.naturalHeight * k));
    ctx.drawImage(image, x + (size - w) / 2, y + (size - h) / 2, w, h);
  }

  invDraw(ctx, p, state) {
    const PW = 220, PH = 396, bold = 'bold 14px monospace', mono = '10px monospace';
    this.box(ctx, 0, 0, PW, PH, rgb(30, 6, 17, 245));
    this.frame(ctx, 0, 0, PW - 1, PH - 1, rgb(175, 44, 73));
    this.text(ctx, 'INVENTORY', 12, 20, rgb(255, 190, 200), bold);
    this.text(ctx, `TOOLS ${p.tools.length} / ${P.TOOL_LIMIT}`, 12, 34, rgb(255, 190, 200), mono);
    for (let i = 0; i < P.TOOL_LIMIT; i++) {
      const cx = 110 + (i - 1) * 60;
      this.box(ctx, cx - 23, 38, 46, 46, rgb(12, 2, 8));
      this.box(ctx, cx - 22, 39, 44, 44, rgb(64, 22, 40));
      this.frame(ctx, cx - 22, 39, 43, 43, rgb(110, 40, 66));
      const t = p.tools[i];
      if (!t) { this.text(ctx, 'EMPTY', cx - 15, 65, rgb(150, 90, 110), mono); continue; }
      this.icon(ctx, t, cx - 19, 42, 38);
      if (t === 'bag') {
        this.box(ctx, cx - 7, 67, 26, 13, rgb(25, 0, 9, 230));
        this.text(ctx, `${p.bag.length}/${P.BAG_LIMIT}`, cx - 6, 78, '#fff', '10px sans-serif');
      } else if (t === this.equipped) {
        this.frame(ctx, cx - 20, 41, 39, 39, rgb(255, 155, 170));
        this.frame(ctx, cx - 19, 42, 37, 37, rgb(255, 155, 170));
      }
    }
    const bag = p.tools.includes('bag');
    this.text(ctx, bag ? `BAG ${p.bag.length} / ${P.BAG_LIMIT}` : 'NO BAG (IT IS IN THE ROCKET)', 12, 98, rgb(255, 190, 200), mono);
    this.text(ctx, 'CARRYING', 12, 246, rgb(255, 190, 200), mono);
    this.text(ctx, 'Select item for details', 12, PH - 10, rgb(255, 190, 200), mono);
    if (bag) {
      p.bag.forEach((t, i) => {
        this.icon(ctx, t, 19, 100 + i * 26, 28);
        this.text(ctx, nameOf(t), 52, 118 + i * 26, rgb(235, 207, 216), mono);
      });
    }
    // keepsakes: yours, but they take no room
    const o = state.worlds?.Osseon;
    const kept = !o ? [] : [o.halves > 0 && `Tide Coins x${o.halves / 2}`, o.rod && 'Fishing Rod', o.sieve && 'Sifter', o.horn && 'Grave Horn'].filter(Boolean);
    if (kept.length === 0) this.text(ctx, 'Nothing yet.', 80, 246, rgb(150, 90, 110), mono);
    kept.forEach((name, i) => this.text(ctx, name, 12 + (i % 2) * 106, 262 + Math.floor(i / 2) * 14, rgb(235, 207, 216), mono));
    if (this.shown) {
      this.box(ctx, 8, 294, 204, 82, rgb(43, 15, 34));
      this.text(ctx, nameOf(this.shown), 13, 310, rgb(255, 207, 192), 'bold 11px monospace');
      this.wrap(ctx, p.known.includes(this.shown) ? itemText(this.shown) : 'Not analysed.', 13, 325, 30, rgb(231, 211, 219), 12, mono, 4);
    }
  }

  bagDraw(ctx, p, state) {
    const [W, H] = SIZE.bag, pink = rgb(255, 190, 200), pale = rgb(240, 214, 222), dim = rgb(150, 96, 114), mono = '11px monospace', bold = 'bold 14px monospace';
    const place = (x, y, t, on, s = 56) => {
      this.box(ctx, x, y, s, s, on ? rgb(255, 170, 190) : rgb(12, 2, 8));
      this.box(ctx, x + 2, y + 2, s - 4, s - 4, t ? rgb(134, 108, 122) : rgb(52, 18, 34)); // (light behind a thing, so that the dark ones show)
      if (t) this.icon(ctx, t, x + (s > 40 ? 8 : 5), y + (s > 40 ? 8 : 5), s > 40 ? 40 : 30);
    };
    const button = (label, x, y, w, h, on = true) => {
      this.box(ctx, x, y, w, h, on ? rgb(150, 34, 66) : rgb(58, 24, 38));
      this.text(ctx, label, x + Math.round((w - label.length * 7) / 2), y + h / 2 + 4, on ? '#fff' : dim, '12px monospace');
    };
    this.box(ctx, 0, 0, W, H, rgb(30, 6, 17, 250));
    this.frame(ctx, 0, 0, W - 1, H - 1, rgb(175, 44, 73));
    this.text(ctx, 'YOUR PACK', 16, 26, pink, 'bold 17px monospace');
    button('X', 606, 8, 26, 24);
    this.text(ctx, `TOOLS ${p.tools.length} / ${P.TOOL_LIMIT}`, 16, 47, pink, mono);
    for (let i = 0; i < P.TOOL_LIMIT; i++) { const [x, y] = this.toolBox(i); place(x, y, p.tools[i], p.tools[i] && p.tools[i] === this.equipped); }
    // the bag, with the places you have not earned yet shut
    const limit = bagLimit(p), list = kinds(p);
    this.selected = Math.max(0, Math.min(this.selected ?? 0, limit - 1));
    this.text(ctx, `BAG ${list.length} / ${limit}`, 16, 144, pink, mono);
    for (let n = 0; n < 21; n++) {
      const [x, y] = this.bagBox(n), t = list[n];
      if (n >= limit) { this.box(ctx, x, y, 40, 40, rgb(20, 6, 13)); this.box(ctx, x + 14, y + 19, 12, 3, rgb(70, 30, 46)); continue; }
      place(x, y, t, n === this.selected, 40);
      if (!t) continue;
      const count = many(p, t);
      if (!p.known.includes(t)) { this.box(ctx, x + 27, y + 3, 10, 12, rgb(255, 214, 110)); this.text(ctx, '?', x + 29, y + 13, rgb(40, 14, 24), 'bold 11px monospace'); }
      if (count > 1) { const w = `x${count}`.length * 6 + 3; this.box(ctx, x + 38 - w, y + 26, w, 12, rgb(12, 2, 8)); this.text(ctx, `x${count}`, x + 40 - w, y + 36, '#fff', '10px monospace'); }
      if (p.analysing > 0 && p.analysingItem === t) this.box(ctx, x + 2, y + 35, Math.round(36 * (1 - p.analysing / p.analyseOf)), 3, rgb(255, 214, 110));
    }    // keepsakes: yours, but they take no room
    const o = state.worlds?.Osseon;
    const kept = !o ? [] : [o.halves > 0 && `Tide Coins x${o.halves / 2}`, o.rod && 'Fishing Rod', o.sieve && 'Sifter', o.horn && 'Grave Horn'].filter(Boolean);
    if (kept.length) this.text(ctx, `ALSO: ${kept.join(', ')}`.slice(0, 46), 16, 300, pale, mono);
    if (this.message) this.text(ctx, this.message.slice(0, 44), 16, 320, pink, mono);
    // what is picked out
    const type = list[this.selected], known = type && p.known.includes(type);
    this.box(ctx, 344, 42, 280, 232, rgb(43, 15, 34));
    if (!type) this.wrap(ctx, 'Pick things up out there and they land in here.', 360, 74, 34, pale, 17, '12px monospace');
    else {
      this.box(ctx, 356, 54, 84, 84, rgb(134, 108, 122));
      this.icon(ctx, type, 364, 62, 68);
      this.wrap(ctx, nameOf(type), 452, 72, 18, '#fff', 18, bold, 2);
      this.text(ctx, known ? 'ANALYSED' : 'UNKNOWN', 452, 112, known ? rgb(150, 230, 170) : rgb(255, 214, 110), mono);
      this.wrap(ctx, known ? itemText(type) : 'Nobody knows what this is yet. Analyse it to find out: every new find earns a ship part, and enough of them make your pack and your legs better.', 356, 158, 36, pale, 16, '12px monospace', 7);
    }
    const tool = p.tools.includes('liquiddetector'), left = p.bag.some(t => !p.known.includes(t));
    button(p.analysing ? `${mmss(p.analysing)} LEFT` : 'ANALYZE', 344, 282, 130, 30, type && !known && tool && !p.analysing);
    button(p.analyseAll ? 'DOING ALL' : 'ANALYZE ALL', 480, 282, 144, 30, tool && left && !p.analyseAll);
    button('DROP', 344, 318, 88, 26, !!type);
    button('NOTES', 438, 318, 90, 26);
    button('CRAFT', 534, 318, 90, 26);
    // what all the finds have earned
    const n = p.known.length, next = LAB.find(([at]) => n < at), most = LAB[LAB.length - 1][0], x0 = 16, w = W - 32;
    this.text(ctx, `FINDS ANALYSED: ${n}`, x0, 366, pink, mono);
    const word = next ? `AT ${next[0]}: ${next[2]}` : 'EVERY REWARD EARNED';
    this.text(ctx, word, W - 16 - word.length * 6.6, 366, rgb(255, 214, 110), mono);
    this.box(ctx, x0, 374, w, 12, rgb(12, 2, 8));
    this.box(ctx, x0 + 2, 376, Math.round((w - 4) * Math.min(1, n / most)), 8, rgb(255, 214, 110));
    for (const [at] of LAB) {
      const x = Math.min(x0 + w - 4, Math.round(x0 + w * at / most) - 2);
      this.box(ctx, x, 371, 4, 18, n >= at ? rgb(150, 230, 170) : dim);
      this.text(ctx, String(at), x - (at > 9 ? 5 : 1), 401, n >= at ? rgb(150, 230, 170) : dim, '10px monospace');
    }
  }

  consoleDraw(ctx, p) {
    const W = 300, H = 236, pale = rgb(140, 210, 255);
    this.box(ctx, 0, 0, W, H, rgb(4, 12, 26, 250));
    this.frame(ctx, 0, 0, W - 1, H - 1, rgb(64, 150, 255));
    this.text(ctx, 'ROCKET', 14, 24, pale);
    this.box(ctx, W - 30, 10, 20, 20, rgb(120, 40, 60));
    this.text(ctx, 'X', W - 23, 24, '#fff');
    this.text(ctx, `Cargo hold: ${p.cargo.length} / ${P.CARGO_LIMIT} specimens`, 14, 48, rgb(200, 225, 245));
    for (const [y, color, label, x] of [[66, rgb(18, 60, 120), 'CARGO & ANALYSIS', 92], [116, rgb(140, 40, 40), 'LAUNCH ROCKET', 98], [162, rgb(70, 50, 130), 'PLANETS & DIFFICULTY', 80]]) {
      this.box(ctx, 30, y, 240, 32, color);
      this.text(ctx, label, x, y + 20, '#fff');
    }
    this.text(ctx, this.noticeT > 0 ? this.message : 'ESC to close', 14, H - 12, pale);
  }

  /** Every planet, easiest first, and whether you have finished it, can visit it, or not yet (PlanetList.java). */
  planetsDraw(ctx, p, state) {
    const W = 380, H = 320, progress = state.progress;
    this.box(ctx, 0, 0, W, H, rgb(10, 8, 24, 245));
    this.frame(ctx, 0, 0, W - 1, H - 1, rgb(150, 120, 255));
    this.text(ctx, 'PLANETS', 14, 24, rgb(210, 190, 255));
    this.box(ctx, W - 30, 10, 20, 20, rgb(120, 40, 60));
    this.text(ctx, 'X', W - 23, 24, '#fff');
    this.text(ctx, `YOU CAN VISIT UP TO LEVEL ${maxLevel(progress)}: FINISH THEM ALL TO GO HIGHER`, 14, 46, rgb(170, 160, 210), '10px monospace');
    for (let r = 0; r < LIST_ROWS; r++) {
      const name = PLANET_ORDER[this.top + r], y = LIST_Y + r * ROW;
      const done = isDone(progress, name), open = unlocked(progress, name);
      this.box(ctx, 14, y, W - 28, ROW - 4, done ? rgb(30, 60, 40) : open ? rgb(34, 28, 66) : rgb(20, 18, 28));
      this.box(ctx, 14, y, 5, ROW - 4, rgb(...PLANET_RGB[name] ?? [120, 120, 140]));
      this.text(ctx, open || done ? name.toUpperCase() : '???', 24, y + 15, open || done ? '#fff' : rgb(110, 104, 130));
      this.text(ctx, label(name), 150, y + 15, rgb(255, 214, 110), '10px monospace');
      this.text(ctx, done ? 'DONE' : open ? 'OPEN' : 'LOCKED', W - 64, y + 15, done ? rgb(120, 255, 150) : open ? rgb(190, 180, 255) : rgb(120, 110, 140), '10px monospace');
    }
    const by = LIST_Y + LIST_ROWS * ROW + 8;
    for (const [x, word, on] of [[20, 'UP', this.top > 0], [194, 'DOWN', this.top < LIST_MAX]]) {
      this.box(ctx, x, by, 166, 20, on ? rgb(60, 50, 110) : rgb(24, 20, 40));
      this.text(ctx, word, x + 70, by + 14, on ? '#fff' : rgb(90, 84, 110));
    }
    this.text(ctx, 'ARROW KEYS SCROLL   ESC CLOSES', 14, H - 8, rgb(140, 130, 180), '10px monospace');
  }

  /** The left-hand list, material pictures and frame that the cargo screen and the research pages share. */
  material(ctx, t) {
    const pale = rgb(140, 210, 255);
    this.text(ctx, nameOf(t), 205, 88, pale);
    this.icon(ctx, t, 220, 109, 56);
    if (P.isTool(t)) return;
    this.text(ctx, 'FRAGMENTS', 305, 89, pale);
    for (let n = 0; n < 4; n++) {
      const x = 304 + n % 2 * 43, y = 99 + Math.floor(n / 2) * 43;
      this.box(ctx, x - 2, y - 2, 36, 36, rgb(14, 34, 64));
      const art = picture(`fragment${n}`);
      if (ready(art)) ctx.drawImage(art, x, y);
    }
  }

  cargoDraw(ctx, p) {
    const W = 560, H = 350, pale = rgb(140, 210, 255), soft = rgb(200, 225, 245), on = rgb(22, 70, 140), off = rgb(10, 26, 50);
    this.box(ctx, 0, 0, W, H, rgb(15, 20, 35, 250));
    this.frame(ctx, 0, 0, W - 1, H - 1, rgb(80, 150, 255));
    this.text(ctx, 'ROCKET CARGO & ANALYSIS', 14, 24, pale);
    this.box(ctx, W - 30, 10, 20, 20, rgb(120, 40, 60));
    this.text(ctx, 'X', W - 23, 24, '#fff');
    this.box(ctx, 195, 76, 1, 245, rgb(40, 90, 160));
    const small = '10px sans-serif';
    for (const [tab, x] of [['bag', 13], ['tools', 73], ['cargo', 133]]) this.box(ctx, x, 40, 58, 22, this.tab === tab ? on : off);
    this.text(ctx, p.tools.includes('bag') ? `BAG ${kinds(p).length}/${bagLimit(p)}` : 'NO BAG', 18, 55, '#fff', small);
    this.text(ctx, `TOOLS ${p.tools.length}/${P.TOOL_LIMIT}`, 76, 55, '#fff', small);
    this.text(ctx, `CARGO ${p.cargo.length}/${P.CARGO_LIMIT}`, 136, 55, '#fff', small);
    const bigButton = (label, x) => { this.box(ctx, 13, 288, 178, 28, rgb(18, 60, 120)); this.text(ctx, label, x, 306, '#fff'); };
    if (this.tab === 'cargo') {
      p.cargo.forEach((t, n) => {
        const y = 70 + n * 26;
        this.box(ctx, 13, y, 178, 24, n === this.cargoIndex ? on : off);
        this.icon(ctx, t, 17, y + 2, 20);
        this.text(ctx, nameOf(t), 44, y + 17, '#fff');
      });
      if (p.cargo.length === 0) this.text(ctx, 'Rocket cargo is empty.', 17, 96, soft);
      bigButton('<- TAKE OUT', 58);
    } else {
      const tools = this.tab === 'tools', list = tools ? p.tools : kinds(p);
      list.forEach((t, n) => {
        const [x, y, w, h] = tools ? [13, 70 + n * 38, 178, 34] : rowAt(n, list.length);
        this.box(ctx, x, y, w, h, n === (tools ? this.toolIndex : this.bagIndex) ? on : off);
        this.icon(ctx, t, x + 4, y + (h > 20 ? 3 : 0), h > 20 ? 28 : 16);
        const word = nameOf(t) + (!tools && many(p, t) > 1 ? ` x${many(p, t)}` : '');
        this.text(ctx, w < 100 ? word.slice(0, 12) : word, x + (h > 20 ? 37 : 23), y + (h > 20 ? 21 : 12), '#fff', w < 100 ? '9px sans-serif' : undefined);
      });
      if (tools) {
        for (let n = p.tools.length; n < P.TOOL_LIMIT; n++) {
          this.box(ctx, 13, 70 + n * 38, 178, 34, rgb(10, 20, 36));
          this.text(ctx, 'Empty slot', 50, 91 + n * 38, rgb(90, 120, 160));
        }
      } else if (!p.tools.includes('bag')) this.text(ctx, 'Your bag is in the cargo.', 17, 110, soft);
      else if (p.bag.length === 0) this.text(ctx, 'Your sample bag is empty.', 17, 110, soft);
      bigButton('STORE IN ROCKET ->', 37);
    }
    if (!this.picked) this.text(ctx, 'Select a material to analyze.', 205, 110, soft);
    else {
      const tool = P.isTool(this.picked);
      this.material(ctx, this.picked);
      this.wrap(ctx, tool ? 'A tool. It takes one of your three tool slots.' : p.known.includes(this.picked) ? itemText(this.picked) : 'Not analysed.', 205, 207, 48, soft);
      if (!tool && !p.known.includes(this.picked)) this.text(ctx, 'Analyse it with the analysis tool, from your bag.', 205, 306, rgb(90, 120, 160));
    }
    if (this.noticeT > 0) this.text(ctx, this.message, 14, 342, pale);
  }

  viewDraw(ctx, p) {
    const W = 560, H = 350, pale = rgb(140, 210, 255), soft = rgb(200, 225, 245), on = rgb(22, 70, 140), off = rgb(10, 26, 50);
    const button = (label, x, y, w) => { this.box(ctx, x, y, w, 25, rgb(18, 60, 120)); this.text(ctx, label, x + 8, y + 17, '#fff'); };
    this.box(ctx, 0, 0, W, H, rgb(4, 12, 26, 250));
    this.frame(ctx, 0, 0, W - 1, H - 1, rgb(64, 150, 255));
    this.text(ctx, 'RESEARCH / INVENTORY', 14, 24, pale);
    this.box(ctx, W - 28, 5, 24, 24, rgb(20, 70, 140));
    this.text(ctx, 'X', W - 21, 23, '#fff', '20px sans-serif');
    button('INVENTORY', 14, 40, 88);
    button('DISCOVERIES', 110, 40, 106);
    button('CRAFTING', 224, 40, 100);
    this.box(ctx, 195, 76, 1, 245, rgb(40, 90, 160));
    const material = known => {
      if (!this.pick) { this.wrap(ctx, 'Collect a material, then select it here to inspect its fragments.', 205, 110, 45, soft); return; }
      this.material(ctx, this.pick);
      this.wrap(ctx, known ? itemText(this.pick) : 'Not analysed.', 205, 207, 49, soft);
    };
    if (this.mode === 0) {
      kinds(p).forEach((t, n, all) => {
        const [x, y, w, h] = rowAt(n, all.length);
        this.box(ctx, x, y, w, h, t === this.pick ? on : off);
        this.icon(ctx, t, x + 4, y + (h > 20 ? 3 : 0), h > 20 ? 28 : 16);
        const word = nameOf(t) + (many(p, t) > 1 ? ` x${many(p, t)}` : '');
        this.text(ctx, w < 100 ? word.slice(0, 12) : word, x + (h > 20 ? 37 : 23), y + (h > 20 ? 21 : 12), '#fff', w < 100 ? '9px sans-serif' : undefined);
      });
      if (p.bag.length === 0) this.wrap(ctx, 'Your sample bag is empty.', 17, 110, 23, soft);
      material(p.known.includes(this.pick));
      if (this.pick) {
        if (p.analysing) {
          button(`ANALYSING ${nameOf(p.analysingItem).toUpperCase()}  ${mmss(p.analysing)}`, 205, 288, 320);
          this.box(ctx, 205, 314, Math.round(320 * (1 - p.analysing / p.analyseOf)), 4, rgb(80, 190, 255));
        } else if (!p.known.includes(this.pick)) button(p.tools.includes('liquiddetector') ? 'ANALYZE' : 'ANALYZE (TAKE THE ANALYSIS TOOL FROM THE ROCKET)', 205, 288, 320);
      }
    } else if (this.mode === 1) {
      this.text(ctx, `Recorded: ${p.known.length}`, 15, 79, pale);
      p.known.slice(this.page * NOTES_SHOWN, (this.page + 1) * NOTES_SHOWN).forEach((t, n) => {
        const y = 85 + n * 31;
        this.box(ctx, 13, y, 178, 27, this.pick === t ? on : off);
        this.icon(ctx, t, 17, y + 2, 23);
        this.text(ctx, nameOf(t), 45, y + 18, '#fff');
      });
      if (p.known.length > NOTES_SHOWN) button('MORE >', 13, 288, 178);
      if (p.known.length === 0) this.wrap(ctx, 'No discoveries yet. Take samples to the rocket to analyze.', 17, 111, 24, soft);
      material(true);
    } else this.craftingDraw(ctx, p, button);
    if (this.noticeT > 0) this.text(ctx, this.message.length > 76 ? `${this.message.slice(0, 73)}...` : this.message, 14, 342, pale);
  }

  craftingDraw(ctx, p, button) {
    const r = this.recipe, pale = rgb(140, 210, 255), soft = rgb(200, 225, 245);
    if (r >= 5) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(toolIcon(r - 5), 39, 111, 108, 108);
    }
    else if (r !== 3) {
      const art = picture(r === 1 ? 'recipe_eclipse' : r === 2 ? 'recipe_armor' : 'recipe_heart');
      if (ready(art)) ctx.drawImage(art, 39, 111);
    }
    button('NEXT RECIPE >', 14, 288, 170);
    const lines = (list, y, step) => list.forEach((line, i) => this.text(ctx, line, 205, y + i * step, '#fff'));
    const have = (name, id, of = 1) => `${name}: ${Math.min(of, p.bag.filter(t => t === id).length)} / ${of}`;
    const title = s => this.text(ctx, s, 205, 103, pale);
    const about = s => this.wrap(ctx, s, 205, 127, 48, soft);
    let craft = 'CRAFT';
    if (r === 1) {
      title('ECLIPSE STONE');
      const need = (name, id) => `${have(name, id)}  (${p.known.includes(id) ? 'analysed' : 'not analysed'})`;
      lines([need('Tide orb', 'sample_tide_orb'), need('Soul crescent', 'sample_soul_crescent')], 211, 20);
      this.text(ctx, 'Both must be analysed to craft', 205, 275, pale);
    } else if (r === 2) {
      title('PLATELET SWARM');
      about("A shell of clotted flesh. Carry it and the bloodstream's monsters can barely hurt you. Takes a tool slot.");
      lines([['Tumor Lump', 'sample_tumor_lump'], ['Sac Fluid', 'sample_sac_fluid'], ['Suture Thread', 'sample_suture_thread'], ['Bruise Jelly', 'sample_bruise_jelly']].map(([n, id]) => `${have(n, id)}${p.known.includes(id) ? '' : '  (analyse)'}`), 195, 18);
      craft = 'CRAFT ARMOR';
    } else if (r === 3) {
      title('STILLCHARM');
      about('A small tool. Press X during a frozen moment to end the freeze at once, from anywhere on the planet. Takes a tool slot.');
      lines([have('Spire wood', 'spire_wood'), have('Time fragment', 'time_fragment'), have('Rime crystal', 'rime_crystal')], 195, 18);
    } else if (r === 4) {
      title('CHRONOHEART');
      about("Ysmere's heart, made to beat again. Set it in the fountain in the city's square.");
      lines([have('Hollow heart', 'hollow_heart'), have('Pause flesh', 'pause_flesh'), have('Glowling', 'glowling')], 195, 18);
    } else {
      title(`${TIME_NAME[r - 5]}${p.timeTools?.[r - 5] ? '  (YOU HAVE IT)' : ''}`);
      about(`${TIME_ABOUT[r - 5]} Hangs on your time belt; takes no bag space.`);
      lines(TIME_RECIPE[r - 5].map(n => have(n, n.toLowerCase().replaceAll(' ', '_'))), 213, 18);
    }
    button(craft, 205, 288, 132);
  }

  detectorDraw(ctx, p, state, player) {
    const W = 300, H = 150;
    this.box(ctx, 0, 0, W, H, rgb(4, 12, 26, 250));
    this.frame(ctx, 0, 0, W - 1, H - 1, rgb(64, 150, 255));
    this.text(ctx, 'ROCKET DETECTOR', 14, 24, '#fff');
    const { console } = P.shipPlace(state);
    const dx = console.x - player.x, dy = console.y - player.y, d = Math.hypot(dx, dy);
    this.text(ctx, `Distance: ${Math.floor(d)} px`, 14, 50, rgb(140, 210, 255));
    const cx = W / 2, cy = H - 40, radius = 30, k = radius / Math.max(1, d);
    ctx.strokeStyle = rgb(30, 60, 100);
    ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = ctx.fillStyle = '#f00';
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + dx * k, cy + dy * k); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + dx * k, cy + dy * k, 3, 0, Math.PI * 2); ctx.fill();
    this.text(ctx, 'Click or ESC to close', 14, H - 10, '#fff');
  }
}
