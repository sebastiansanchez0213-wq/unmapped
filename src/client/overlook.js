// What the Puppet Master's mask shows you (R): his own view. Every world hangs under your hands on its strings, each
// with its boss, and you may look closer at any of them. You only watch: nothing here moves you.
// The good god's R (the wings) is the same view of every world, showing who is calling (sim/good.js) instead: choose a
// calling world and you go down to them. Square pixels.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { PLANETS } from '../sim/starchart.js';
import { took, busy } from '../sim/worn.js';
import { PLEAS } from '../sim/good.js';
import { planetPicture, CARDS } from './planetcards.js';
import { rgb } from './g.js';
import { textWidth } from './pixeltext.js';
import { inRect } from './widgets.js';
import { sfx } from './audio.js';

// every boss, as a little puppet: letter art, one colour a letter
const INK = { k: [18, 10, 24], r: [196, 62, 66], d: [120, 34, 48], w: [238, 232, 222], g: [255, 214, 90], p: [136, 82, 176], v: [86, 50, 120], t: [70, 200, 190], b: [120, 90, 64], n: [92, 220, 130], s: [150, 150, 168] };
const SPRITES = {
  shokking: ['......kkkk......', '....kkrrrrkk....', '...krrwrrwrrk...', '..krrrkrrkrrrk..', '.krrrrrrrrrrrrk.', '.krwkwkwkwkwkrk.', '.krkkkkkkkkkkrk.', '.krkwkwkwkwkwrk.', '..krrrrrrrrrrk..', '...kdk.kk.kdk...', '..kdk.kdk..kdk..', '..kk...kk...kk..'],
  warden: ['kkkkkkkkkkkk....', 'kpppppppppppk...', 'kpkkkkkkkkkpk...', 'kpk.kkkkkkkpkkkk', 'kpk.kvvvvvkpk.vk', 'kpk.kvwwvvkpk.vk', 'kpk.kvwwvvkpk.vk', 'kpk.kkkkkkkpk.vk', 'kpkkkkkkkkkpk.vk', 'kpppppppppppk.vk', 'kkkkkkkkkkkkk.vk', '...kvvvvvvvvvvvk'],
  king: ['.......kk.......', '.....kkggkk.....', '.......kk.......', '....kkvvvvkk....', '...kvvvvvvvvk...', '...kvvwvvwvvk...', '....kvvvvvvk....', '.....kvvvvk.....', '....kggggggk....', '....kvvvvvvk....', '..kkvvvvvvvvkk..', '..kkkkkkkkkkkk..'],
  bug: ['..k..........k..', '...k........k...', '....kk.kk.kk....', '.....knnnnk.....', '.k..knwnnwnk..k.', '..kkkkkkkkkkkk..', '....knnkknnk....', '.kkkknnkknnkkkk.', '....knnkknnk....', '..kkknnkknnkkk..', '.k...kkkkkk...k.', '................'],
  soulmaw: ['...kkkkkkkkkk...', '..kwwwwwwwwwwk..', '.kwwkkwwwwkkwwk.', '.kwwktwwwwktwwk.', '.kwwwwwkkwwwwwk.', '.kkwwwwwwwwwwkk.', '.kwkwkwkwkwkwkk.', '..kkkkkkkkkkkk..', '..kkkkttttkkkk..', '..kwkwkwkwkwkk..', '...kwwwwwwwwk...', '....kkkkkkkk....'],
  inkbeard: ['....kkkkkkkk....', '...kkkkwwkkkk...', '.kkkkkkkkkkkkkk.', '....kttttttk....', '...ktwkttkkkk...', '...kttttttttk...', '...kkkkkkkkkk...', '..kkkkkkkkkkkk..', '.ktk.ktktk.ktk..', '.ktk.ktktk.ktkk.', 'ktk.ktk.ktk..ktk', 'kk..kk...kk...kk'],
  pause: ['k..k........k..k', '.k..k.kkkk.k..k.', '..k.kkvvvvkk.k..', '...kkvwwwwvkk...', 'kkkkvwwkwwwvkkkk', '...kvwwkwwwvk...', 'kkkkvwwkkkwvkkkk', '...kkvwwwwvkk...', '..k.kkvvvvkk.k..', '.k..k.kkkk.k..k.', 'k..k........k..k', '................'],
  chair: ['...g..g..g..g...', '...kkkkkkkkkk...', '...kpppppppk....', '...kpwwppwwpk...', '...kpkwppkwpk...', '...kppppppppk...', '....kpkkkkpk....', '..kkkkkkkkkkkk..', '..kppppppppppk..', '..kkkkkkkkkkkk..', '...kk......kk...', '...kk......kk...'],
};
const BOSSES = {
  Flesheng: [['shokking', 'THE SHOKKING', 'shokkingBeaten']],
  Tesseron: [['warden', 'TESSERACT WARDEN', 'wardenBeaten']],
  Gambit: [['king', 'THE BLACK KING', 'kingBeaten']],
  Circuitra: [['bug', 'THE BUG', 'bugBeaten']],
  Osseon: [['soulmaw', 'THE SOULMAW', 'slain'], ['inkbeard', 'CAPTAIN INKBEARD', 'seaBeaten']],
  Tempus: [['pause', 'THE PAUSE', 'pauseBeaten']],
  Empyrean: [['chair', 'YOUR CHAIR', null]],
};
const GOLD = [240, 200, 90], DARK = [34, 10, 50], GLOVE = [232, 224, 236], CUFF = [118, 44, 150];
const COLS = 6, CW = 156, CH = 172, X0 = (W - COLS * CW) / 2, Y0 = 96;
const cell = i => ({ x: X0 + (i % COLS) * CW + 3, y: Y0 + Math.floor(i / COLS) * CH + 3, w: CW - 6, h: CH - 6 });

const box = (g, colour, x, y, w, h) => { g.color(...colour); g.fill(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

function puppet(g, art, x, y, px, slack) {
  SPRITES[art].forEach((row, j) => [...row].forEach((c, i) => {
    if (c !== '.') box(g, slack ? INK[c].map(v => Math.round(v * 0.55)) : INK[c], x + i * px, y + j * px, px, px);
  }));
}

/** A string from (x0, y0) down to (x1, y1), in little steps; a light runs down it. */
function string(g, x0, y0, x1, y1, clock, k) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 4)), glint = Math.floor((clock * 1.5 + k * 31) % (n + 60));
  for (let i = 0; i <= n; i++) box(g, Math.abs(i - glint) < 3 ? [255, 244, 190] : [150, 116, 52], x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, 2, 3);
}

/** One of your two gloved hands at the top of the view, holding its bar. */
function hand(g, x, y, clock, k) {
  const bob = Math.round(Math.sin(clock * 0.05 + k) * 3);
  box(g, DARK, x - 34, 0, 68, y + bob - 24); box(g, CUFF, x - 31, 0, 62, y + bob - 27); box(g, GOLD, x - 31, y + bob - 34, 62, 5);
  box(g, DARK, x - 36, y + bob - 28, 72, 34); box(g, GLOVE, x - 33, y + bob - 25, 66, 30);
  box(g, DARK, x - 90, y + bob + 14, 180, 12); box(g, [150, 104, 62], x - 87, y + bob + 17, 174, 6);
  for (let i = 0; i < 4; i++) {
    const fx = x - 30 + i * 16, curl = Math.round(Math.sin(clock * 0.09 + i * 1.3 + k) * 3);
    box(g, DARK, fx - 2, y + bob + 2 + curl, 16, 30); box(g, GLOVE, fx + 1, y + bob + 2 + curl, 10, 27);
  }
}

export class Overlook {
  constructor() {
    this.open = false;
    this.pick = 0;
    this.close = false; // looking closer at the chosen world
    this.clock = 0;
    this.kind = null; // 'mask' or 'wings': whose view it is
  }

  /** Takes this tick's input while it is up (or opens on R). True if you are looking, so you stand still. */
  update(input, state, player, commands) {
    this.kind = took(state);
    const may = !!this.kind && !!player.worn && player.area === 'planet' && !busy(state.worlds?.[state.landed], player);
    const { pressed, clicks } = input;
    if (!may) {
      if (!this.open && pressed.has('r') && this.kind && player.worn && player.area === 'planet') sfx('deny', 60);
      this.open = false;
      return false;
    }
    if (!this.open) {
      if (!pressed.has('r')) return false;
      const first = this.kind === 'wings' ? state.good?.calls[0]?.planet : null;
      Object.assign(this, { open: true, close: false, pick: Math.max(0, PLANETS.indexOf(first ?? state.landed)) });
      sfx('open', 70);
      return true;
    }
    this.clock++;
    if (pressed.has('r')) { this.open = false; sfx('pop', 60); return true; }
    if (this.close) {
      if (pressed.has('x') || pressed.has('e') || pressed.has('enter') || clicks.length) { this.close = false; sfx('select', 60); }
      return true;
    }
    if (pressed.has('x')) { this.open = false; sfx('pop', 60); return true; }
    const n = PLANETS.length, was = this.pick;
    if (pressed.has('arrowleft') || pressed.has('a')) this.pick = (was + n - 1) % n;
    if (pressed.has('arrowright') || pressed.has('d')) this.pick = (was + 1) % n;
    if (pressed.has('arrowup') || pressed.has('w')) this.pick = was >= COLS ? was - COLS : was;
    if (pressed.has('arrowdown') || pressed.has('s')) this.pick = was + COLS < n ? was + COLS : was;
    if (was !== this.pick) sfx('tip', 40);
    const hit = PLANETS.findIndex((_, i) => clicks.some(c => inRect(c, cell(i))));
    if (hit >= 0) this.pick = hit;
    if (hit >= 0 || pressed.has('e') || pressed.has('enter')) {
      if (this.kind !== 'wings') { this.close = true; sfx('glint', 60); }
      else if (state.good?.calls.some(c => c.planet === PLANETS[this.pick])) { // down to them
        commands.push({ type: 'answer', planet: PLANETS[this.pick] });
        this.open = false;
        sfx('glint', 90);
      } else sfx('deny', 50); // nobody there is calling
    }
    return true;
  }

  draw(g, state) {
    if (!this.open) return;
    if (this.kind === 'wings') return this.drawCalls(g, state);
    box(g, [14, 6, 26], 0, 0, W, H);
    for (let i = 0; i < 90; i++) box(g, [90, 70, 130], (i * 211) % W, (i * 137 + 29) % H, 2, 2); // far lights
    if (this.close) return this.drawClose(g, state, PLANETS[this.pick]);
    const clock = this.clock;
    PLANETS.forEach((name, i) => { // the strings first, so that the worlds hang in front of them
      const r = cell(i), mid = r.x + r.w / 2, from = mid < W / 2 ? 220 : W - 220;
      string(g, from + (mid - from) * 0.3, 62, mid + (i % 2 ? 14 : -14), r.y + 12, clock, i);
    });
    hand(g, 220, 36, clock, 0);
    hand(g, W - 220, 36, clock, 2);
    g.shadowed('YOUR WORLDS', W / 2 - textWidth('YOUR WORLDS', 3) / 2, 22, 3, rgb(255, 232, 140));
    PLANETS.forEach((name, i) => {
      const r = cell(i), on = i === this.pick, sway = Math.round(Math.sin(clock * 0.04 + i * 1.7) * 4), mid = r.x + r.w / 2 + sway;
      if (on) box(g, [255, 232, 140], r.x - 2, r.y - 2, r.w + 4, r.h + 4);
      box(g, on ? [52, 30, 74] : [30, 16, 48], r.x, r.y, r.w, r.h);
      planetPicture(g, name, mid - 32, r.y + 12, 64);
      const list = BOSSES[name] ?? [];
      list.forEach(([art, , flag], k) => {
        const slack = !!(flag && state.worlds?.[name]?.[flag]), wide = list.length > 1;
        const px = wide ? 3 : 4, x = mid - 8 * px + (wide ? (k * 2 - 1) * 28 : 0);
        const y = r.y + 85 + (slack ? 6 : Math.round(Math.sin(clock * 0.08 + i + k * 2) * 4));
        if (!slack) for (const dx of [3, 13]) string(g, mid + (dx - 8) * 2, r.y + 76, x + dx * px, y + 2, clock, i + dx);
        puppet(g, art, x, y, px, slack);
      });
      const title = name.toUpperCase();
      g.shadowed(title, r.x + r.w / 2 - textWidth(title) / 2, r.y + r.h - 26, 1, rgb(...(CARDS[name]?.ink ?? [255, 255, 255])));
      if (name === state.landed) g.text('YOU ARE HERE', r.x + r.w / 2 - textWidth('YOU ARE HERE') / 2, r.y + r.h - 13, 1, rgb(255, 232, 140));
    });
    const keys = 'ARROWS: LOOK ABOUT    E: LOOK CLOSER    R: LET GO';
    g.text(keys, W / 2 - textWidth(keys) / 2, H - 13, 1, rgb(196, 180, 220));
  }

  /** The good god's view: every world in a morning light, and the three who are calling. */
  drawCalls(g, state) {
    const clock = this.clock, calls = state.good?.calls ?? [];
    box(g, [40, 62, 110], 0, 0, W, H);
    for (let i = 0; i < 9; i++) { // light coming down from above
      for (let y = 0; y < H; y += 8) box(g, [255, 236, 170, 16], i * 120 - 40 + y * 0.35 + Math.sin(clock * 0.02 + i) * 8, y, 34, 8);
    }
    g.shadowed('WHO IS CALLING?', W / 2 - textWidth('WHO IS CALLING?', 3) / 2, 22, 3, rgb(255, 246, 150));
    const count = `ANSWERED: ${state.good?.answered ?? 0}`;
    g.text(count, W / 2 - textWidth(count) / 2, 54, 1, '#fff');
    PLANETS.forEach((name, i) => {
      const r = cell(i), on = i === this.pick, call = calls.find(c => c.planet === name), mid = r.x + r.w / 2;
      const pulse = Math.floor(clock / 14) % 2;
      if (on) box(g, [255, 255, 255], r.x - 3, r.y - 3, r.w + 6, r.h + 6);
      else if (call) box(g, pulse ? [255, 246, 40] : [255, 212, 0], r.x - 2, r.y - 2, r.w + 4, r.h + 4);
      box(g, call ? [96, 112, 170] : [52, 72, 120], r.x, r.y, r.w, r.h);
      planetPicture(g, name, mid - 32, r.y + 12, 64);
      const title = name.toUpperCase();
      g.shadowed(title, mid - textWidth(title) / 2, r.y + 82, 1, rgb(...(CARDS[name]?.ink ?? [255, 255, 255])));
      if (name === state.landed) g.text('YOU ARE HERE', mid - textWidth('YOU ARE HERE') / 2, r.y + r.h - 12, 1, rgb(255, 246, 150));
      if (!call) return;
      const hop = pulse * 3;
      box(g, [30, 20, 10], r.x + r.w - 20, r.y + 4 - hop, 13, 27); box(g, [255, 246, 40], r.x + r.w - 17, r.y + 7 - hop, 7, 13); box(g, [255, 246, 40], r.x + r.w - 17, r.y + 23 - hop, 7, 5);
      const lines = [''];
      for (const word of PLEAS[call.plea][0].split(' ')) {
        const last = lines.length - 1, joined = lines[last] ? `${lines[last]} ${word}` : word;
        if (textWidth(joined) > r.w - 10 && lines[last]) lines.push(word);
        else lines[last] = joined;
      }
      lines.forEach((line, k) => g.text(line, mid - textWidth(line) / 2, r.y + 100 + k * 11, 1, '#fff'));
    });
    const keys = 'ARROWS: LOOK ABOUT    E: GO TO THEM    R: LET GO';
    g.text(keys, W / 2 - textWidth(keys) / 2, H - 13, 1, '#fff');
  }

  drawClose(g, state, name) {
    const clock = this.clock, list = BOSSES[name] ?? [], ink = CARDS[name]?.ink ?? [255, 255, 255];
    hand(g, 240, 40, clock, 0);
    hand(g, 700, 40, clock, 2);
    const sway = Math.round(Math.sin(clock * 0.03) * 6), py = 170;
    for (const dx of [30, 120, 210]) string(g, 240 + (dx - 120) * 0.6, 68, 112 + dx + sway, py, clock, dx);
    planetPicture(g, name, 112 + sway, py, 240);
    g.shadowed(name.toUpperCase(), 232 - textWidth(name.toUpperCase(), 3) / 2, py + 262, 3, rgb(...ink));
    const about = CARDS[name]?.about ?? '';
    g.text(about, 232 - textWidth(about) / 2, py + 292, 1, rgb(220, 214, 230));
    list.forEach(([art, title, flag], k) => { // two bosses stand side by side
      const two = list.length > 1, cx = two ? 590 + k * 240 : 700, px = two ? 10 : 16;
      const slack = !!(flag && state.worlds?.[name]?.[flag]);
      const y = 190 + (slack ? 26 : Math.round(Math.sin(clock * 0.07 + k * 2) * 12));
      const x = cx - 8 * px + (slack ? 0 : Math.round(Math.sin(clock * 0.045 + k) * (two ? 8 : 22)));
      if (!slack) for (const dx of [2, 8, 14]) string(g, cx + (dx - 8) * (two ? 4 : 9), 68, x + dx * px, y + 3 * px, clock, dx + k);
      else for (const dx of [2, 14]) string(g, x + dx * px, y + 3 * px, x + dx * px + (dx - 8) * 3, y + 12 * px + 12, clock, dx);
      puppet(g, art, x, y, px, slack);
      const line = !flag ? 'EMPTY UNTIL YOU SIT IN IT' : slack ? 'CUT LOOSE. IT STAYS DOWN.' : 'IT MOVES WHEN YOU DO.';
      const ty = 190 + 12 * px + 40;
      g.shadowed(title, cx - textWidth(title, 2) / 2, ty, 2, rgb(255, 232, 140));
      g.text(line, cx - textWidth(line) / 2, ty + 22, 1, rgb(220, 214, 230));
    });
    if (!list.length) { // no boss: only its little people, going about
      box(g, [70, 50, 90], 520, 400, 320, 8);
      for (let i = 0; i < 7; i++) {
        const x = 540 + i * 44 + Math.round(Math.sin(clock * 0.02 + i * 2.6) * 18), hop = Math.floor((clock + i * 7) / 12) % 2 * 2;
        string(g, 700 + (i - 3) * 24, 68, x + 5, 372 - hop, clock, i * 5);
        box(g, INK.w, x, 372 - hop, 12, 10); box(g, i % 2 ? INK.p : INK.t, x - 2, 382 - hop, 16, 12); box(g, INK.k, x, 394, 4, 6); box(g, INK.k, x + 8, 394, 4, 6);
      }
      const line = 'NOTHING HERE FIGHTS. THEY GO ABOUT, NOT LOOKING UP.';
      g.text(line, 680 - textWidth(line) / 2, 430, 1, rgb(220, 214, 230));
    }
    const keys = 'E: BACK TO ALL YOUR WORLDS    R: LET GO';
    g.text(keys, W / 2 - textWidth(keys) / 2, H - 13, 1, rgb(196, 180, 220));
  }
}
