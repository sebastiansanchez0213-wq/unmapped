// MyWorld.java, the title screen: the name hangs over a field of stars that shifts with your mouse while every
// planet circles it. Point at a planet to hear what it is, click it to burst it, point at a letter to make it hop,
// click empty sky for a shooting star. Here it also holds the update board.

import { seenEndings } from './cinema.js';
import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { PLANETS, label } from '../sim/starchart.js';
import { globe, mainColor, blurb, css } from './planetart.js';
import { drawText, drawShadowed, textWidth } from './pixeltext.js';
import { sfx } from './audio.js';
import { UPDATES, VERSION } from './updates.js';
import { pixelButton } from './buttons.js';
import { visit } from './visit.js';
import { AdminMenu } from './titleadmin.js';
import { TestMenu, TEST_LABEL } from './testmode.js';
import { Lock, unlocked } from './lock.js';

const NAME = 'UNMAPPED';
const ALL = ['PLAY', 'SETTINGS', 'TUTORIAL', 'UPDATES', 'TEST MODE']; // everything else is in the settings
const buttons = () => (unlocked() ? ALL : ALL.slice(0, 4));
const TONE = ['gold', 'blue', 'teal', 'green', 'gold'];
const ICON = ['play', 'gear', 'book', 'star', 'play'];
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

const button = i => {
  const BUTTON = buttons(), gap = 12, w = Math.trunc((W - 32 - gap * (ALL.length - 1)) / ALL.length), x0 = W / 2 - Math.trunc((BUTTON.length * w + (BUTTON.length - 1) * gap) / 2);
  return [x0 + i * (w + gap), H - 82, w, 52];
};
const inside = (x, y, [bx, by, bw, bh]) => x >= bx && x < bx + bw && y >= by && y < by + bh;
const letterX = i => W / 2 - NAME.length * 46 / 2 + i * 46;


// the board and its controls
const BOARD = [150, 50, 660, 540];
const FILTER = [BOARD[0] + 20, BOARD[1] + 46, 250, 30];
const CLOSE = [BOARD[0] + BOARD[2] - 110, BOARD[1] + 12, 94, 28];
const UP = [BOARD[0] + BOARD[2] - 96, BOARD[1] + 46, 36, 30];
const DOWN = [BOARD[0] + BOARD[2] - 52, BOARD[1] + 46, 36, 30];
const LIST_TOP = BOARD[1] + 90, LIST_END = BOARD[1] + BOARD[3] - 26;

function wrap(text, wide) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const now = lines[lines.length - 1], next = now ? `${now} ${word}` : word;
    if (textWidth(next, 1) > wide && now) lines.push(word);
    else lines[lines.length - 1] = next;
  }
  return lines;
}
const pretty = date => {
  const [y, m, d] = date.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
};

export class TitleScreen {
  /** `actions` has tutorial(), play(), settings(), avatar(then) and chosen(). */
  constructor(sky, actions) {
    this.sky = sky;
    this.actions = actions;
    this.stars = Array.from({ length: 120 }, () => [Math.floor(Math.random() * W), Math.floor(Math.random() * H), 0.15 + Math.random()]);
    this.hop = new Array(NAME.length).fill(0);
    this.board = false;
    this.admin = new AdminMenu();
    this.lock = new Lock();
    this.test = new TestMenu();
    this.bigOnly = visit.getItem('unmapped.bigOnly') === '1';
    this.first = 0;
    this.reset();
    window.addEventListener('wheel', e => { if (this.board) this.scroll(Math.sign(e.deltaY)); }, { passive: true });
  }

  /** Back to a fresh title screen. */
  reset() {
    this.typed = '';
    this.turbo = false;
    this.tick = 0;
    this.spin = 0;
    this.bits = []; // x, y, vx, vy, life, colour
    this.mx = W / 2;
    this.my = H / 2;
    this.x = this.y = -1;
    this.fade = 0; // counting up to 30 once PLAY is pressed
    this.board = false;
    this.go = null; // a place chosen behind the lock
    this.admin?.reset();
    if (this.test) this.test.on = false;
  }

  orbit(i) {
    const n = PLANETS.length, half = Math.trunc((n + 1) / 2), inner = i < half;
    const a = this.spin * (inner ? 1 : -0.7) + Math.PI * 2 * (inner ? i / half : (i - half) / (n - half));
    return [W / 2 + Math.cos(a) * (inner ? 336 : 442), H * 0.44 + Math.sin(a) * (inner ? 147 : 214), (inner ? 35 : 42) + Math.sin(a) * 11];
  }

  pointed() {
    let found = -1;
    PLANETS.forEach((name, i) => {
      if (name === 'Primer') return;
      const [ox, oy, s] = this.orbit(i);
      if (Math.hypot(this.x - ox, this.y - oy) < s / 2 + 4) found = i;
    });
    return found;
  }

  entries() {
    return this.bigOnly ? UPDATES.filter(u => u.big) : UPDATES;
  }

  scroll(by) {
    this.first = Math.max(0, Math.min(this.entries().length - 5, this.first + by));
  }

  update(input) {
    this.tick++;
    const m = input.mouse;
    if (m.inside) {
      this.mx += (m.x - this.mx) * 0.2;
      this.my += (m.y - this.my) * 0.2;
    }
    this.x = m.inside ? m.x : -1;
    this.y = m.inside ? m.y : -1;
    for (const p of this.bits) { p[0] += p[2]; p[1] += p[3]; p[4]--; }
    this.bits = this.bits.filter(p => p[4] > 0);
    if (this.fade) {
      if (++this.fade >= 30) this.actions.play(this.turbo, this.go);
      return;
    }
    if (this.lock.took()) this.admin.toggle();
    if (this.lock.up) return; // (it takes the keys itself)
    if (this.admin.on) { // the whole screen is its own
      const go = this.admin.update(input);
      if (go) { this.go = go; this.admin.on = false; this.start(); }
      return;
    }
    if (this.test.on) { // the planets under test, the same way
      const go = this.test.update(input);
      if (go) { this.go = go; this.test.on = false; this.start(); }
      return;
    }
    if (this.board) {
      if (input.pressed.has('escape')) this.board = false;
      if (input.pressed.has('arrowdown') || input.pressed.has('s')) this.scroll(1);
      if (input.pressed.has('arrowup') || input.pressed.has('w')) this.scroll(-1);
      for (const { x, y } of input.clicks) {
        if (inside(x, y, CLOSE) || !inside(x, y, BOARD)) { this.board = false; sfx('close'); }
        else if (inside(x, y, FILTER)) {
          this.bigOnly = !this.bigOnly;
          this.first = 0;
          visit.setItem('unmapped.bigOnly', this.bigOnly ? '1' : '0');
          sfx('select');
        } else if (inside(x, y, UP)) this.scroll(-3);
        else if (inside(x, y, DOWN)) this.scroll(3);
      }
      return;
    }
    for (const k of input.pressed) {
      if (k.length !== 1) continue;
      if (k === 'f') { if (unlocked()) this.admin.toggle(); else this.lock.ask(); return; }
      if (!unlocked()) continue;
      this.typed = (this.typed + k).slice(-4);
      if (this.typed === 'crab') { this.typed = ''; this.turbo = true; this.start(); }
    }
    const planet = this.pointed();
    if (planet < 0) this.spin += 0.0035; // they wait while you look at one
    for (let i = 0; i < NAME.length; i++) {
      const lx = letterX(i);
      if (this.x >= lx && this.x < lx + 46 && this.y >= 120 && this.y < 180 && this.hop[i] <= 0) {
        this.hop[i] = Math.PI;
        sfx('blip', 30);
      }
      this.hop[i] = Math.max(0, this.hop[i] - 0.14);
    }
    for (const { x, y } of input.clicks) {
      const BUTTON = buttons(), which = BUTTON.findIndex((_, i) => inside(x, y, button(i)));
      const name = BUTTON[which];
      if (name === 'PLAY') this.start();
      else if (name === 'SETTINGS') this.actions.settings();
      else if (name === 'TUTORIAL') { this.actions.tutorial(); sfx('select'); }
      else if (name === 'UPDATES') this.showUpdates();
      else if (name === 'TEST MODE') this.test.toggle(); // (what is being worked on, to pick from)
      else if (planet >= 0) {
        const [ox, oy] = this.orbit(planet);
        for (let k = 0; k < 40; k++) {
          const a = Math.random() * Math.PI * 2, s = 1 + Math.random() * 3.5;
          this.bits.push([ox, oy, Math.cos(a) * s, Math.sin(a) * s, 20 + Math.floor(Math.random() * 30), mainColor(PLANETS[planet])]);
        }
        sfx('glint', 70);
      } else {
        this.bits.push([x, y, 7 + Math.floor(Math.random() * 5), 2 + Math.floor(Math.random() * 3), 60, [255, 255, 255]]);
        sfx('tip', 40);
      }
    }
    if (input.pressed.has('enter')) this.start();
  }

  showUpdates() {
    this.board = true;
    this.first = 0;
    sfx('open');
  }

  start() {
    if (this.fade) return;
    if (!this.go && !this.actions.chosen()) return this.actions.avatar(() => this.start()); // first time: who are you?
    this.fade = 1;
    sfx('launch', 70);
  }

  draw(ctx) {
    const px = (this.mx - W / 2) / (W / 2), py = (this.my - H / 2) / (H / 2);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.sky, -20 - Math.trunc(px * 12), -15 - Math.trunc(py * 9), W + 40, H + 30);
    const mod = (a, n) => ((Math.floor(a) % n) + n) % n;
    for (const [sx, sy, depth] of this.stars) {
      const a = 90 + Math.trunc(150 * Math.abs(Math.sin(this.tick * 0.02 * depth + sx)));
      ctx.fillStyle = css([220, 235, 255], Math.min(255, a));
      const size = depth > 0.8 ? 2 : 1;
      ctx.fillRect(mod(sx - px * 40 * depth + this.tick * depth * 0.15, W), mod(sy - py * 28 * depth, H), size, size);
    }
    let pointed = -1;
    for (let pass = 0; pass < 2; pass++) { // the far half behind the name, the near half in front
      PLANETS.forEach((name, i) => {
        if (name === 'Primer') return; // only in the tutorial
        const [ox, oy, size] = this.orbit(i);
        if ((oy >= Math.trunc(H * 44 / 100)) !== (pass === 1)) return;
        const over = !this.board && Math.hypot(this.x - ox, this.y - oy) < size / 2 + 4;
        if (over) pointed = i;
        const s = Math.trunc(size * (over ? 1.6 : 1));
        ctx.drawImage(globe(name), Math.trunc(ox) - Math.trunc(s / 2), Math.trunc(oy) - Math.trunc(s / 2), s, s);
      });
      if (pass === 0) this.title(ctx);
    }
    for (const [x, y, vx, vy, life, colour] of this.bits) {
      const paint = css(colour, Math.min(255, life * 9));
      ctx.fillStyle = paint;
      ctx.fillRect(Math.trunc(x), Math.trunc(y), 3, 3);
      ctx.strokeStyle = paint;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(Math.trunc(x) + 0.5, Math.trunc(y) + 0.5);
      ctx.lineTo(Math.trunc(x - vx * 3) + 0.5, Math.trunc(y - vy * 3) + 0.5);
      ctx.stroke();
    }
    if (pointed >= 0) {
      const name = PLANETS[pointed], a = name.toUpperCase(), b = `${label(name)}  -  ${blurb(name)}`;
      const w = Math.max(textWidth(a, 2), textWidth(b, 1)) + 20, top = Math.trunc(H * 236 / 400), mid = W / 2;
      ctx.fillStyle = css([10, 8, 24], 230);
      ctx.fillRect(mid - Math.trunc(w / 2), top, w, 38);
      ctx.fillStyle = css(mainColor(name));
      ctx.fillRect(mid - Math.trunc(w / 2), top, w, 3);
      drawText(ctx, a, mid - Math.trunc(textWidth(a, 2) / 2), top + 8, 2, '#fff');
      drawText(ctx, b, mid - Math.trunc(textWidth(b, 1) / 2), top + 26, 1, 'rgb(200,210,240)');
    }
    this.honours(ctx);
    buttons().forEach((text, i) => pixelButton(ctx, button(i), text, { tone: TONE[i], icon: ICON[i], over: !this.board && inside(this.x, this.y, button(i)), scale: 2 }));
    if (unlocked()) { const [bx, by, bw, bh] = button(ALL.indexOf('TEST MODE')); drawText(ctx, TEST_LABEL, bx + bw / 2 - textWidth(TEST_LABEL, 1) / 2, by + bh + 8, 1, 'rgb(255,214,90)'); }
    const foot = 'POINT AT THE PLANETS.  CLICK THE SKY.';
    drawText(ctx, foot, W / 2 - Math.trunc(textWidth(foot, 1) / 2), H - 12, 1, 'rgb(160,175,220)');
    if (this.board) this.drawBoard(ctx);
    this.admin.draw(ctx, { x: this.x, y: this.y });
    this.lock.draw(ctx);
    this.test.draw(ctx, { x: this.x, y: this.y });
    if (this.fade) {
      ctx.fillStyle = `rgba(0,0,0,${Math.min(1, this.fade / 30)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  /** What this browser has finished: the endings seen, and the gold seal for everything. */
  honours(ctx) {
    const seen = seenEndings(), whole = seen.includes('all'), n = seen.filter(e => e === 'pen' || e === 'wings').length;
    if (!seen.length) return;
    const text = whole ? 'FINISHED: ALL OF IT' : `ENDINGS SEEN: ${n} OF 2`;
    const w = textWidth(text, 2) + 24, x = 16, y = 16; // (MULTIPLAYER has the other corner)
    ctx.fillStyle = whole ? 'rgb(160,116,30)' : 'rgb(48,60,110)';
    ctx.fillRect(x - 3, y - 3, w + 6, 36);
    ctx.fillStyle = whole ? 'rgb(255,222,130)' : 'rgb(16,20,44)';
    ctx.fillRect(x, y, w, 30);
    drawText(ctx, text, x + 12, y + 8, 2, whole ? 'rgb(100,60,10)' : '#fff');
    if (whole) for (let i = 0; i < 6; i++) { // it glints
      if ((this.tick + i * 23) % 90 > 20) continue;
      ctx.fillStyle = '#fff';
      ctx.fillRect(x + (i * 71) % w - 1, y + (i % 2) * 28 - 3, 3, 9);
      ctx.fillRect(x + (i * 71) % w - 4, y + (i % 2) * 28, 9, 3);
    }
  }

  drawButton(ctx, rect, text, main) {
    pixelButton(ctx, rect, text, { tone: main ? 'teal' : 'blue', over: inside(this.x, this.y, rect) });
  }

  title(ctx) {
    for (let i = 0; i < NAME.length; i++) {
      const c = NAME[i], x = letterX(i) + Math.trunc((46 - textWidth(c, 7)) / 2);
      const y = Math.trunc(H * 128 / 400) + Math.trunc(Math.sin(this.tick * 0.04 + i * 0.7) * 6) - Math.trunc(Math.sin(this.hop[i]) * 29);
      for (let d = 6; d > 0; d -= 2) drawText(ctx, c, x + d, y + d, 7, css([20, 30, 70], 200));
      drawText(ctx, c, x - 2, y - 2, 7, 'rgb(120,240,244)');
      drawText(ctx, c, x, y, 7, 'rgb(240,250,255)');
    }
    const sub = 'EVERY WORLD IS WAITING';
    drawShadowed(ctx, sub, W / 2 - Math.trunc(textWidth(sub, 2) / 2), Math.trunc(H * 190 / 400), 2, 'rgb(255,224,140)', '#000');
  }

  drawBoard(ctx) {
    const [x, y, w, h] = BOARD;
    ctx.fillStyle = css([0, 0, 0], 150);
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = css([10, 8, 24], 245);
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgb(120,240,244)';
    ctx.fillRect(x, y, w, 3);
    drawShadowed(ctx, 'UPDATE BOARD', x + 20, y + 16, 3, 'rgb(255,224,140)', '#000');
    this.drawButton(ctx, CLOSE, 'CLOSE', false);
    this.drawButton(ctx, FILTER, this.bigOnly ? 'BIG UPDATES ONLY' : 'ALL UPDATES', this.bigOnly);
    drawText(ctx, 'CLICK TO FILTER', FILTER[0] + FILTER[2] + 16, FILTER[1] + 12, 1, 'rgb(160,175,220)');
    this.drawButton(ctx, UP, '<', false);
    this.drawButton(ctx, DOWN, '>', false);
    const list = this.entries();
    let top = LIST_TOP;
    for (let k = this.first; k < list.length; k++) {
      const u = list[k], lines = wrap(u.text, w - 60), tall = 34 + lines.length * 11;
      if (top + tall > LIST_END) break;
      ctx.fillStyle = u.big ? 'rgb(30,36,74)' : 'rgb(22,22,40)';
      ctx.fillRect(x + 16, top, w - 32, tall - 6);
      ctx.fillStyle = u.big ? 'rgb(255,214,90)' : 'rgb(96,110,160)';
      ctx.fillRect(x + 16, top, 4, tall - 6);
      drawText(ctx, u.title, x + 30, top + 7, u.big ? 2 : 1, u.big ? '#fff' : 'rgb(200,210,240)');
      const tag = `${u.big ? 'BIG' : 'PATCH'}${u.date ? `  ${pretty(u.date)}` : ''}`;
      drawText(ctx, tag, x + w - 28 - textWidth(tag, 1), top + 8, 1, u.big ? 'rgb(255,214,90)' : 'rgb(160,175,220)');
      lines.forEach((line, j) => drawText(ctx, line, x + 30, top + 25 + j * 11, 1, 'rgb(200,210,240)'));
      top += tall;
    }
    const count = `VERSION ${VERSION}.  ${list.length} UPDATE${list.length === 1 ? '' : 'S'}.`;
    drawText(ctx, count, x + w - 20 - textWidth(count, 1), y + h - 17, 1, 'rgb(160,175,220)');
  }
}
