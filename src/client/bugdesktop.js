// THE BUG (BugDesktop.java): the boss inside Circuitra's vault. You are the mouse on an old desktop. Fix the three
// broken lines of code, or get the bug and its backups into the recycle bin and empty it. It is played on this
// player's own screen; only the result goes back to the planet.

import { rounded } from './solid.js';
import { VIEW_W, VIEW_H } from '../sim/space.js';
import { textWidth } from './pixeltext.js';
import { sfx } from './audio.js';
import { rgb } from './g.js';
import { picture, tone, rect, raw, line } from './dots.js';

const W = 600, H = 400;
const CODE_X = 24, CODE_Y = 40, CODE_W = 300, CODE_H = 196, BIN_X = 532, BIN_Y = 300;
const CODE = ['void heartbeat() {', '  int pulse = 0;', '  while (alive) {', '    pulse = pluse + 1;', '    if (pulse > 60) rest();', '    retrun pulse;', '  }', '  sytem.wake(ROOT);', '}'];
const BUG_LINE = [3, 5, 7], WRONG = ['pluse', 'retrun', 'sytem'], RIGHT = ['pulse', 'return', 'system'];
const lineY = i => CODE_Y + 26 + i * 18;
const count = list => list.filter(Boolean).length;
const overBin = (x, y) => Math.abs(x - BIN_X) < 40 && Math.abs(y - BIN_Y) < 44;

export class BugDesktop {
  constructor() {
    Object.assign(this, {
      t: 0, lives: 7, captcha: null, mirror: 0, hurtCool: 0, clicks: 0, clickT: 0, stunT: 0, typing: -1, typed: '', shake: 0, endT: 0, won: false, lost: false,
      fixed: [false, false, false], mx: W / 2, my: H / 2, bx: 420, by: 140, bvx: 0, bvy: 0, dragging: false, binHasBug: false,
      backups: [{ x: 470, y: 60, binned: false }], dragBackup: -1, glitches: [], trail: [], ghostOn: false, gx: -100, gy: -100,
      msg: 'YOU ARE THE MOUSE. DELETE THE BUG!', msgT: 200, wasDown: false,
      popups: [], copies: [], specials: 0, nextSpecial: 300, bot: false,
    });
    sfx('glint', 90);
  }

  say(text) { this.msg = text; this.msgT = 150; }
  win(text) { this.won = true; this.msg = text; this.msgT = 999; sfx('victory', 100); }
  backupsLeft() { return this.backups.filter(b => !b.binned).length; }

  emptyBin() {
    sfx('crumble', 90);
    this.backups = this.backups.filter(b => !b.binned);
    if (!this.binHasBug) return this.say('BACKUPS DELETED');
    if (this.backupsLeft() > 0) {
      const b = this.backups.shift();
      Object.assign(this, { binHasBug: false, stunT: 0, bx: b.x, by: b.y });
      sfx('roar', 80);
      return this.say('RESTORED FROM BACKUP.ZIP! BIN THE BACKUPS FIRST');
    }
    this.win('THE BUG IS DELETED. THE RECYCLE BIN IS EMPTY.');
  }

  /**
   * THE BUG'S OWN TRICKS (it uses them in turn, faster as the code is mended):
   * ERROR WINDOWS pop up (a dotted outline first): one opening on you hurts, and they cover whatever is under them until their X is clicked;
   * a FORK BOMB splits it into copies that chase you (click each away; the real one is marked);
   * a CAPTCHA: type its letters before the time runs out;
   * MIRRORED MOUSE: your cursor goes the other way to your hand for a while, while the copies of the windows keep coming.
   */
  special() {
    const kind = ['popup', 'captcha', 'fork', 'mirror'][this.specials++ % 4];
    this.nextSpecial = Math.max(190, 380 - 55 * (count(this.fixed) + (this.ghostOn ? 1 : 0)));
    if (kind === 'popup') {
      const line = this.fixed.indexOf(false), texts = ['ERROR 0X0F', 'NOT RESPONDING', 'BUG.EXE CRASHED', 'DISK FULL', 'UPDATE NOW?'];
      const spots = [[40 + Math.random() * 380, 40 + Math.random() * 250], [this.mx - 59, this.my - 27], [40 + Math.random() * 380, 40 + Math.random() * 250]];
      if (line >= 0) spots.push([CODE_X + 30 + Math.random() * 60, lineY(BUG_LINE[line]) - 22]); // right over the line you need
      for (const [x, y] of spots) this.popups.push({ x: Math.round(x), y: Math.round(y), w: 118, h: 54, t: 0, open: false, text: texts[Math.floor(Math.random() * texts.length)] });
      this.say('ERROR WINDOWS! CLOSE THEM WITH THEIR X');
    } else if (kind === 'fork') {
      for (let k = 0; k < 4; k++) this.copies.push({ x: this.bx, y: this.by, vx: Math.cos(k * 1.57 + this.t) * 3, vy: Math.sin(k * 1.57 + this.t) * 3, life: 560 });
      this.say('FORK BOMB! CLICK THE COPIES AWAY. THE REAL ONE IS MARKED');
      sfx('roar', 70);
    } else if (kind === 'captcha') {
      const word = Array.from({ length: 5 }, () => 'bcdfghjkmnpqrtvwxz'[Math.floor(Math.random() * 18)]).join('');
      this.captcha = { word, typed: '', t: 360 };
      Object.assign(this, { typing: -1, typed: '' });
      this.say('PROVE YOU ARE NOT A BOT: TYPE THE LETTERS');
      sfx('deny', 70);
    } else {
      this.mirror = 330;
      this.say('MOUSE DRIVER CORRUPTED! EVERYTHING IS BACKWARDS');
      sfx('roar', 60);
    }
  }

  /** The tricks, one tick. True if one of them lands on the mouse this tick. */
  tickSpecials(mx, my) {
    let hit = false;
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.t++;
      if (p.t === 48) {
        p.open = true;
        this.shake = Math.max(this.shake, 8);
        sfx('slam', 50);
        if (mx > p.x - 4 && mx < p.x + p.w + 4 && my > p.y - 4 && my < p.y + p.h + 4) hit = true;
      }
      if (p.t > 1000) this.popups.splice(i, 1);
    }
    for (const c of this.copies) {
      const dx = mx - c.x, dy = my - c.y, d = Math.hypot(dx, dy) + 0.01;
      c.vx += dx / d * 0.1;
      c.vy += dy / d * 0.1;
      const v = Math.hypot(c.vx, c.vy);
      if (v > 1.5) { c.vx *= 1.5 / v; c.vy *= 1.5 / v; }
      c.x = Math.max(40, Math.min(W - 40, c.x + c.vx));
      c.y = Math.max(40, Math.min(H - 56, c.y + c.vy));
      c.life--;
      if (Math.abs(mx - c.x) < 34 && Math.abs(my - c.y) < 28) hit = true;
    }
    this.copies = this.copies.filter(c => c.life > 0);
    if (this.captcha && --this.captcha.t <= 0) { this.captcha = null; hit = true; }
    if (this.mirror > 0) this.mirror--;
    return hit;
  }
  /** Auto play: the clicks and keys it would use. It fixes the three lines of code, one letter at a time. */
  botInput() {
    const at = (x, y) => ({ x: x * VIEW_W / W, y: y * VIEW_H / H });
    const input = { held: new Set(), pressed: new Set(), clicks: [], downs: [], mouse: { ...at(8, 8), down: false, inside: true } };
    this.bot = true; // (auto play is not hurt by the bug's tricks, as nothing is in the second round)
    const i = this.fixed.indexOf(false);
    const pop = this.popups.find(p => p.open);
    if (this.captcha && this.t % 6 === 0) { input.pressed.add(this.captcha.word[this.captcha.typed.length]); return input; }
    if (pop && !this.won && !this.lost && this.t % 8 === 0) { // the error windows first: their X
      const x = at(pop.x + pop.w - 8, pop.y + 8);
      input.downs.push(x);
      Object.assign(input.mouse, x);
      return input;
    }
    if (this.won || this.lost || i < 0 || this.t % 8) return input;
    if (this.typing !== i) {
      const line = at(CODE_X + 60, lineY(BUG_LINE[i]) + 3);
      input.downs.push(line);
      Object.assign(input.mouse, line);
    } else input.pressed.add(this.typed.length < RIGHT[i].length ? RIGHT[i][this.typed.length] : 'enter');
    return input;
  }

  /** One tick. Returns true or false when the game is over (won or lost), else undefined. */
  update(input) {
    this.t++;
    this.mx = input.mouse.x * W / VIEW_W;
    this.my = input.mouse.y * H / VIEW_H;
    const press = input.downs.length > 0, release = this.wasDown && !input.mouse.down;
    if (press) {
      this.mx = input.downs[0].x * W / VIEW_W;
      this.my = input.downs[0].y * H / VIEW_H;
    }
    this.wasDown = input.mouse.down;
    if (this.mirror > 0) { this.mx = W - this.mx; this.my = H - this.my; }
    if (this.won || this.lost) return ++this.endT > 150 ? this.won : undefined;
    for (const key of ['msgT', 'hurtCool', 'shake']) if (this[key] > 0) this[key]--;
    if (this.clickT > 0) this.clickT--; else this.clicks = 0;

    if (this.captcha) {
      for (const key of input.pressed) {
        const c = this.captcha;
        if (!c || key.length !== 1) continue;
        if (key.toLowerCase() !== c.word[c.typed.length]) { c.typed = ''; this.shake = 10; sfx('deny', 70); continue; }
        c.typed += key.toLowerCase();
        sfx('tip', 40);
        if (c.typed === c.word) { this.captcha = null; this.say('VERIFIED. FOR NOW.'); sfx('select', 70); }
      }
    } else if (this.typing >= 0) {
      for (const key of input.pressed) {
        if (key === 'enter') {
          if (this.typed.toLowerCase() === RIGHT[this.typing]) {
            this.fixed[this.typing] = true;
            sfx('victory', 70);
            this.say(`FIXED: ${RIGHT[this.typing].toUpperCase()}`);
            Object.assign(this, { typing: -1, typed: '', ghostOn: true });
            if (this.fixed.every(Boolean)) this.win('SEGMENTATION FAULT. THE BUG HAS NOTHING LEFT TO LIVE IN.');
          } else { sfx('deny', 80); this.shake = 16; this.typed = ''; }
          break;
        }
        if (key === 'backspace') this.typed = this.typed.slice(0, -1);
        else if (key === 'escape') { this.typing = -1; this.typed = ''; }
        else if (key.length === 1 && this.typed.length < 12) { this.typed += key; sfx('tip', 40); }
      }
    }

    const { mx, my } = this;
    // an open error window takes the click: only its X does anything
    const pop = press ? this.popups.findIndex(p => p.open && mx >= p.x && mx < p.x + p.w && my >= p.y && my < p.y + p.h) : -1;
    if (pop >= 0) {
      const p = this.popups[pop];
      if (mx >= p.x + p.w - 16 && my < p.y + 16) { this.popups.splice(pop, 1); sfx('select', 60); this.say(this.popups.length ? 'CLOSED ONE' : 'ALL CLOSED'); }
      else sfx('deny', 50);
    }
    if (press && pop < 0) {
      if ((this.binHasBug || this.backups.some(b => b.binned)) && mx > BIN_X - 34 && mx < BIN_X + 34 && my > BIN_Y + 40 && my < BIN_Y + 56) {
        this.emptyBin();
        return undefined;
      }
      for (let i = 0; i < 3; i++) {
        if (!this.fixed[i] && mx > CODE_X + 6 && mx < CODE_X + CODE_W - 6 && Math.abs(my - lineY(BUG_LINE[i]) - 3) < 7) { this.typing = i; this.typed = ''; sfx('select', 60); }
      }
      this.backups.forEach((b, i) => { if (!b.binned && Math.abs(mx - b.x) < 20 && Math.abs(my - b.y) < 22) this.dragBackup = i; });
      const copy = this.copies.findIndex(c => Math.abs(mx - c.x) < 44 && Math.abs(my - c.y) < 38);
      if (this.dragBackup < 0 && copy >= 0) {
        this.copies.splice(copy, 1);
        sfx('hit', 60);
        this.say(this.copies.length ? 'A COPY POPPED' : 'ALL THE COPIES ARE GONE');
      } else if (this.dragBackup < 0 && !this.binHasBug && Math.abs(mx - this.bx) < 48 && Math.abs(my - this.by) < 42) {
        if (this.stunT > 0) this.dragging = true;
        else {
          this.clicks++;
          this.clickT = 90;
          sfx('hit', 60);
          this.bvx += (this.bx - mx) * 0.08;
          this.bvy += (this.by - my) * 0.08;
          if (this.clicks >= 6) { this.stunT = 300; this.clicks = 0; this.ghostOn = true; this.copies = []; this.mirror = 0; sfx('slam', 80); this.say('STUNNED! DRAG IT TO THE RECYCLE BIN'); }
          else this.say(`CLICK ${6 - this.clicks} MORE TIMES, FAST!`);
        }
      }
    }
    if (this.dragBackup >= 0) {
      const b = this.backups[this.dragBackup];
      b.x = mx;
      b.y = my;
      if (release || !input.mouse.down) {
        if (overBin(mx, my)) { b.binned = true; sfx('pickup', 70); this.say('BACKUP IN THE BIN'); }
        this.dragBackup = -1;
      }
    }
    if (this.dragging) {
      this.bx = mx;
      this.by = my;
      if (release || !input.mouse.down) {
        this.dragging = false;
        if (overBin(mx, my)) {
          this.binHasBug = true;
          sfx('slam', 90);
          this.say(this.backupsLeft() > 0 ? 'IN THE BIN! BUT A BACKUP.ZIP IS STILL OUT. BIN IT TOO, THEN EMPTY' : 'IN THE BIN! CLICK EMPTY, QUICK!');
          this.stunT = Math.max(this.stunT, 600);
        }
      }
    }

    if (this.binHasBug) {
      if (--this.stunT <= 0) { Object.assign(this, { binHasBug: false, bx: BIN_X, by: BIN_Y - 40, bvy: -4 }); sfx('roar', 80); this.say('IT CLIMBED OUT OF THE BIN!'); }
    } else if (!this.dragging) {
      if (this.stunT > 0) { this.stunT--; this.bvx *= 0.8; this.bvy *= 0.8; }
      else {
        const dx = mx - this.bx, dy = my - this.by, d = Math.hypot(dx, dy) + 0.01;
        if (--this.nextSpecial <= 0) this.special();
        const speed = 1.15 + 0.22 * (count(this.fixed) + (this.ghostOn ? 1 : 0));
        this.bvx += dx / d * 0.12;
        this.bvy += dy / d * 0.12;
        const v = Math.hypot(this.bvx, this.bvy);
        if (v > speed) { this.bvx *= speed / v; this.bvy *= speed / v; }
        if (this.t % 150 === 0) this.glitches.push({ x: this.bx, y: this.by, life: 240 });
        if (this.t % 1800 === 900 && this.backupsLeft() < 1) {
          this.backups.push({ x: 40 + Math.random() * 500, y: 260 + Math.random() * 60, binned: false });
          this.say('THE BUG MADE A BACKUP!');
          sfx('blip', 70);
        }
      }
      this.bx = Math.max(50, Math.min(W - 50, this.bx + this.bvx));
      this.by = Math.max(50, Math.min(H - 60, this.by + this.bvy));
      if (this.typing >= 0 && this.bx > CODE_X && this.bx < CODE_X + CODE_W && Math.abs(this.by - lineY(BUG_LINE[this.typing])) < 30 && this.t % 90 === 0) {
        this.typed = '';
        this.say("IT'S CHEWING YOUR LINE!");
      }
    }
    this.glitches = this.glitches.filter(g => --g.life > 0);
    const trick = this.tickSpecials(mx, my);
    // the ghost: a backup of you, three seconds behind
    this.trail.push([mx, my]);
    if (this.trail.length > 150) [this.gx, this.gy] = this.trail.shift();
    if (this.hurtCool === 0) {
      let hit = !this.binHasBug && !this.dragging && this.stunT === 0 && Math.abs(mx - this.bx) < 40 && Math.abs(my - this.by) < 34;
      if (this.ghostOn && count(this.fixed) + (this.binHasBug ? 1 : 0) >= 2 && this.trail.length >= 150 && Math.hypot(mx - this.gx, my - this.gy) < 8) hit = true;
      if (this.glitches.some(g => Math.abs(mx - g.x) < 14 && Math.abs(my - g.y) < 14)) hit = true;
      if (trick) hit = true;
      if (hit && !this.bot) {
        this.lives--;
        this.hurtCool = 90;
        this.shake = 20;
        sfx('bite', 90);
        this.say(this.lives > 0 ? `OUCH! ${this.lives} LIVES LEFT` : 'CRASHED!');
        if (this.lives <= 0) { this.lost = true; this.msg = 'THE COMPUTER SPAT YOU OUT. TRY AGAIN FROM THE VAULT.'; this.msgT = 999; }
      }
    }
    return undefined;
  }

  draw(g) {
    const ctx = g.ctx, t = this.t;
    ctx.save();
    ctx.scale(VIEW_W / W, VIEW_H / H);
    const sx = this.shake > 0 ? Math.floor(Math.random() * 7) - 3 : 0, sy = this.shake > 0 ? Math.floor(Math.random() * 7) - 3 : 0;
    g.color(20, 110, 110); g.fill(0, 0, W, H);
    g.color(16, 100, 100);
    for (let y = 0; y < H; y += 4) g.fill(0, y, W, 1);
    this.window(g, CODE_X + sx, CODE_Y + sy, CODE_W, CODE_H, 'HEART.EXE');
    CODE.forEach((text, i) => {
      const bug = BUG_LINE.indexOf(i);
      let line = text, colour = rgb(40, 230, 120);
      if (bug >= 0 && this.fixed[bug]) { line = line.replace(WRONG[bug], RIGHT[bug]); colour = rgb(170, 255, 200); }
      else if (bug >= 0) {
        colour = (Math.trunc(t / 8) + i) % 3 === 0 ? rgb(255, 80, 80) : rgb(255, 200, 80);
        g.color(120, 20, 30, 120); g.fill(CODE_X + 6 + sx, lineY(i) - 3 + sy, CODE_W - 12, 13);
      }
      g.text(line.toUpperCase(), CODE_X + 10 + sx, lineY(i) + sy, 1, colour);
    });
    g.text('CLICK A RED LINE TO FIX IT', CODE_X + 10 + sx, CODE_Y + CODE_H - 14 + sy, 1, rgb(150, 200, 190));
    // the recycle bin
    const binned = this.binHasBug || this.backups.some(b => b.binned);
    g.color(200, 210, 220); g.fill(BIN_X - 22, BIN_Y - 26, 44, 52);
    g.color(150, 160, 170);
    for (let k = 0; k < 4; k++) g.fill(BIN_X - 16 + k * 10, BIN_Y - 20, 4, 42);
    g.color(120, 130, 140); g.fill(BIN_X - 26, BIN_Y - 32, 52, 7);
    if (binned) { g.color(60, 200, 80); g.fill(BIN_X - 20, BIN_Y - 36 - (this.binHasBug ? Math.trunc(Math.abs(Math.sin(t * 0.3) * 6)) : 0), 40, 8); }
    g.shadowed('RECYCLE BIN', BIN_X - 33, BIN_Y + 30, 1, '#fff');
    if (binned) { g.color(190, 60, 60); g.fill(BIN_X - 34, BIN_Y + 40, 68, 16); g.text('EMPTY', BIN_X - 14, BIN_Y + 45, 1, '#fff'); }
    for (const b of this.backups) {
      if (b.binned) continue;
      g.color(240, 220, 120); g.fill(b.x - 14, b.y - 18, 28, 30);
      g.color(120, 90, 40);
      for (let k = 0; k < 6; k++) g.fill(b.x - 2, b.y - 16 + k * 5, 4, 2);
      g.shadowed('BACKUP.ZIP', b.x - 28, b.y + 16, 1, '#fff');
    }
    for (const gl of this.glitches) {
      for (let k = 0; k < 4; k++) { g.color(Math.random() * 255, 0, Math.random() * 255); g.fill(gl.x - 12 + Math.random() * 18, gl.y - 12 + Math.random() * 18, 6, 6); }
    }
    for (const c of this.copies) if (c.life > 90 || Math.trunc(t / 4) % 2) this.drawBug(g, Math.round(c.x) + sx, Math.round(c.y) + sy, true);
    if (!this.binHasBug) this.drawBug(g, Math.round(this.bx) + sx, Math.round(this.by) + sy);
    g.color(190, 190, 196); g.fill(0, H - 22, W, 22);
    g.color(240, 240, 244); g.fill(0, H - 22, W, 2);
    g.color(150, 150, 158); g.fill(4, H - 18, 50, 16);
    g.text('START', 12, H - 13, 1, '#000');
    g.text('ROOT OS', W - 60, H - 13, 1, rgb(40, 40, 60));
    this.cursor(g, 340, H - 19, [255, 255, 255, 255], 1);
    g.text(`X ${this.lives}`, 356, H - 16, 1, '#fff');
    if (this.typing >= 0) {
      const x = 120, y = 250;
      g.color(0, 0, 0, 120); g.fill(x + 4, y + 4, 300, 70);
      this.window(g, x + sx, y + sy, 300, 66, 'FIX.EXE');
      g.text(`"${WRONG[this.typing].toUpperCase()}" SHOULD BE:`, x + 10 + sx, y + 24 + sy, 1, rgb(30, 30, 40));
      g.color(255, 255, 255); g.fill(x + 10 + sx, y + 36 + sy, 280, 16);
      g.text(this.typed.toUpperCase() + (Math.trunc(t / 15) % 2 === 0 ? '_' : ' '), x + 14 + sx, y + 40 + sy, 1, rgb(20, 20, 30));
      g.text('TYPE IT, THEN ENTER (ESC TO CLOSE)', x + 10 + sx, y + 56 + sy, 1, rgb(80, 80, 90));
    }
    for (const p of this.popups) {
      if (!p.open) { // about to open: a dotted outline
        g.color(255, 80, 80, Math.trunc(t / 5) % 2 ? 230 : 120);
        for (let k = 0; k < p.w; k += 12) { g.fill(p.x + k, p.y, 6, 3); g.fill(p.x + k, p.y + p.h - 3, 6, 3); }
        for (let k = 0; k < p.h; k += 12) { g.fill(p.x, p.y + k, 3, 6); g.fill(p.x + p.w - 3, p.y + k, 3, 6); }
        continue;
      }
      this.window(g, p.x + sx, p.y + sy, p.w, p.h, 'ERROR');
      g.color(200, 40, 40); g.fill(p.x + p.w - 14 + sx, p.y + 4 + sy, 10, 10);
      g.text('X', p.x + p.w - 12 + sx, p.y + 6 + sy, 1, '#fff');
      g.text(p.text, p.x + 8 + sx, p.y + 26 + sy, 1, rgb(30, 30, 40));
      g.text('CLICK THE X', p.x + 8 + sx, p.y + 40 + sy, 1, rgb(90, 90, 100));
    }
    if (this.captcha) {
      const c = this.captcha, x = 150, y = 150;
      g.color(0, 0, 0, 120); g.fill(x + 4, y + 4, 300, 92);
      this.window(g, x + sx, y + sy, 300, 88, 'VERIFY.EXE');
      g.text('TYPE THESE LETTERS', x + 10 + sx, y + 22 + sy, 1, rgb(30, 30, 40));
      [...c.word].forEach((ch, i) => { const done = i < c.typed.length; g.color(...(done ? [90, 210, 120] : [255, 255, 255])); g.fill(x + 22 + i * 54 + sx, y + 36 + sy, 40, 30); g.text(ch.toUpperCase(), x + 34 + i * 54 + sx + (i % 2 ? 2 : -1), y + 42 + sy + (i % 3) * 2, 3, rgb(20, 20, 40)); });
      g.color(200, 40, 40); g.fill(x + 10 + sx, y + 74 + sy, 280 * c.t / 360, 8);
    }
    if (this.mirror > 0 && Math.trunc(t / 8) % 2) g.shadowed('MOUSE REVERSED', W / 2 - 40, 30, 1, rgb(255, 120, 255));
    if (this.ghostOn && this.trail.length >= 150) this.cursor(g, this.gx, this.gy, [255, 120, 255, 150], 2);
    if (this.msgT > 0) {
      const w = textWidth(this.msg);
      g.color(10, 20, 30, 220); g.fill(W / 2 - w / 2 - 8, 8, w + 16, 16);
      g.text(this.msg, W / 2 - w / 2, 13, 1, this.won ? rgb(150, 255, 160) : this.lost ? rgb(255, 150, 150) : rgb(255, 236, 160));
    }
    if (this.won) {
      const s = 'YOU SQUASHED THE BUG!', w = textWidth(s, 3);
      g.color(10, 20, 30, 220); g.fill(W / 2 - w / 2 - 12, 170, w + 24, 40);
      g.text(s, W / 2 - w / 2, 180, 3, rgb(255, 230, 120));
    }
    this.cursor(g, this.mx, this.my, this.hurtCool > 0 && Math.trunc(t / 4) % 2 === 0 ? [255, 90, 90, 255] : [255, 255, 255, 255], 3);
    ctx.restore();
  }

  window(g, x, y, w, h, title) {
    g.color(10, 10, 14); g.fill(x + 3, y + 3, w, h);
    g.color(200, 200, 206); g.fill(x, y, w, h);
    g.color(20, 30, 60); g.fill(x + 3, y + 3, w - 6, 13);
    g.text(title, x + 7, y + 6, 1, '#fff');
    g.color(200, 200, 206); g.fill(x + w - 15, y + 5, 9, 9);
    if (title === 'HEART.EXE') { g.color(8, 16, 12); g.fill(x + 4, y + 18, w - 8, h - 22); }
  }

  cursor(g, x, y, c, unit) {
    const art = ['X.......', 'XX......', 'XWX.....', 'XWWX....', 'XWWWX...', 'XWWWWX..', 'XWWWWWX.', 'XWWWXXXX', 'XWXWX...', 'XX.XWX..', 'X...XWX.', '....XX..'];
    art.forEach((row, j) => [...row].forEach((ch, i) => {
      if (ch === '.') return;
      g.color(...(ch === 'X' ? [0, 0, 0, c[3]] : c));
      g.fill(Math.round(x) + i * unit, Math.round(y) + j * unit, unit, unit);
    }));
  }

  drawBug(g, x, y, copy = false) {
    const flipped = !copy && this.stunT > 0, t = this.t, u = 3, { ctx } = g;
    const art = bugArt(copy ? 'copy' : flipped ? 'back' : 'bug', Math.trunc(t / 5) % 2), left = Math.round(x) - BUG_W * u / 2, top = Math.round(y) + 38 - BUG_H * u;
    ctx.imageSmoothingEnabled = false;
    if (!flipped && t % 60 < 8) { // the picture of it slips: every strip goes its own way
      for (let j = 0, k = 0; j < BUG_H; k++) { const n = Math.min(2 + (k * 7 + 3) % 4, BUG_H - j), jolt = [0, 3, -4, 0, 6, -2, 0, -7][(k * 5 + Math.trunc(t / 2) * 3) % 8]; ctx.drawImage(art, 0, j, BUG_W, n, left + jolt * u, top + j * u, BUG_W * u, n * u); j += n; }
    } else ctx.drawImage(art, left, top, BUG_W * u, BUG_H * u);
    if (copy) g.shadowed('COPY', x - 12, y - 65, 1, rgb(200, 230, 220));
    else if (flipped) g.shadowed(`STUNNED ${Math.trunc(this.stunT / 60) + 1}`, x - 26, y - 54, 1, rgb(255, 230, 120));
    else g.shadowed('THE BUG', x - 20, y - 65, 1, rgb(255, 120, 120));
  }
}

// ---- what the bug is: strips of a torn picture that no longer line up, a red fault down through them, legs of broken
// trace, and a pair of curly brackets for jaws. 3 pixels a dot.
const BUG_W = 50, BUG_H = 31, JAW = ['...##', '..##.', '.##..', '.##..', '.##..', '##...', '#....', '##...', '.##..', '.##..', '.##..', '..##.', '...##'];
const LOOK = {
  bug: { a: '#2f5c4e', b: '#4a8068', c: '#7a4c72', d: '#a4aeb0', leg: '#1b3a38', lit: '#6cc09a', joint: '#d08c4c', jaw: '#f2efd4', low: '#aab094', hot: '#ff5a48', void: '#0b0711', edge: '#06141a' },
  copy: { a: '#7fb0a4', b: '#94c0b2', c: '#a8a8b8', d: '#8a9cb0', leg: '#5f9088', lit: '#b4dccc', joint: '#d8c890', jaw: '#e4ead8', low: '#a4b8a8', hot: '#ffd860', void: '#2c5654', edge: '#174240' },
};
const bugArt = (kind, f) => rounded(picture(`desktop ${kind} ${f}`, BUG_W, BUG_H, () => {
  const X = 25, B = 30, C = LOOK[kind] ?? LOOK.bug, E = C.edge;
  const leg = (pts, gap = 0) => { // gap: the piece of it that has come away from the last one
    const q = pts.slice(1).map((p, i) => { const o = pts[i]; return i + 1 === gap ? [(o[0] + p[0]) / 2 + 2, (o[1] + p[1]) / 2 + 1, ...p] : [...o, ...p]; });
    for (const [x0, y0, x1, y1] of q) line(x0 - 1, y0 - 1, x1 - 1, y1 - 1, E, y1 > y0 + 5 ? 3 : 4);
    q.forEach(([x0, y0, x1, y1], i) => { line(x0, y0, x1, y1, C.leg, i === q.length - 1 ? 1 : 2); line(x0, y0, x1, y1, C.lit); }); rect(pts[1][0], pts[1][1], 2, 2, C.joint);
  };
  const strip = (y, h, l, r, c, look = 0, edge = true) => { // look: 1 chequered, a picture that was never found; 2 a line of somebody's text
    if (edge) rect(X + l - 1, y - 1, r - l + 2, h + 2, E); for (let j = 0; j < h; j++) for (let i = l; i < r; i++) raw(X + i, y + j, look === 1 ? (((i + 40) >> 1) + (j >> 1)) % 2 ? c : tone(c, -0.45) : look === 2 && j > 0 && i % 5 && (i * 3 + 90) % 7 < 4 ? tone(c, -0.5) : j === 0 ? tone(c, 0.34) : i > r - 4 ? tone(c, -0.3) : c);
  };
  const jaw = (x, y, d, drop = 0) => { for (const edge of [true, false]) JAW.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '#') return; const p = x + d * i, q = y + j + (drop ? i >> 1 : 0); if (edge) rect(p - 1, q - 1, 3, 3, E); else raw(p, q, i > 2 || j < 4 ? C.jaw : C.low); })); };
  if (kind === 'back') { // on its back, with its legs drawn in: the board it was cut from shows
    for (const [a, k, h, e, i] of [[-13, -20, 9, -14, 0], [-8, -13, 5, -7, 1], [-3, -5, 8, -1, 0], [5, 8, 4, 3, 1], [10, 15, 7, 9, 0], [14, 21, 11, 16, 1]]) leg([[X + a, B - 9], [X + k, h + (i === f ? 1 : 0)], [X + e, h + 5 + (i === f ? 2 : 0)]]);
    strip(B - 3, 3, -9, 11, C.a); strip(B - 7, 4, -17, 13, C.c, 1); strip(B - 12, 5, -13, 17, C.b); strip(B - 15, 3, -9, 10, '#5f8a70');
    for (const [a, b, w, h] of [[-7, -13, 8, 1], [1, -13, 1, 4], [1, -10, 9, 1], [-11, -9, 7, 1], [-5, -12, 1, 4]]) rect(X + a, B + b, w, h, C.joint); for (const [a, b] of [[-11, -9], [9, -10], [3, -9]]) rect(X + a, B + b, 2, 2, '#e8c888'); line(X - 1, B - 6, X + 2, B - 3, '#6a2430');
    jaw(X - 22, B - 13, 1, 1); jaw(X + 23, B - 12, -1, 1); return;
  }
  const s = f ? 1 : 0; // the far legs, then the near ones, then the strips
  leg([[X - 8, 12], [X - 14, 2 + s], [X - 18, 15 + s]]); leg([[X + 8, 12], [X + 15, 4 - s], [X + 18, 16 - s]], 2);
  leg([[X - 9, 14], [X - 20, 6 - s], [X - 23, B - s * 2]]); leg([[X - 9, 17], [X - 17, 13 + s], [X - 18, B - 2 + s]], 2); leg([[X + 9, 15], [X + 20, 8 + s], [X + 23, B - 1 + s]]); leg([[X + 8, 19], [X + 15, 16 - s], [X + 17, B - s]]);
  for (const edge of [true, false]) for (const [y, h, l, r, c, look] of [[2, 3, -6, 4, C.b], [5, 3, -11, 7, C.a], [8, 2, -7, 14, C.d, 2], [10, 4, -15, 9, C.b], [14, 4, -11, 15, C.c, 1], [18, 3, -14, 10, C.a], [21, 4, -9, 11, C.b]]) { if (edge) rect(X + l - 1, y - 1, r - l + 2, h + 2, E); else strip(y, h, l, r, c, look, false); }
  for (const [i, j, c] of [[16, 9, C.d], [18, 10, C.d], [-18, 12, C.b], [17, 16, C.c], [-17, 19, C.a], [6, 3, C.b]]) rect(X + i, j + (i & 1 ? s : 0), 2, 1, c);
  rect(X - 6, 14, 12, 11, E); rect(X - 5, 15, 10, 9, C.void); rect(X - 7, 17, 2, 5, C.void); rect(X + 5, 16, 2, 4, C.void); // nothing is in there
  for (const [i, j, w] of [[-2, 2, 1], [-2, 3, 1], [-2, 4, 1], [-1, 5, 1], [0, 6, 1], [0, 7, 1], [-1, 8, 1], [-2, 9, 1], [-1, 10, 2], [1, 11, 1], [1, 12, 1], [0, 13, 1], [-1, 14, 2], [-3, 15, 2], [-3, 16, 1], [-2, 17, 4], [1, 18, 2], [2, 19, 1], [0, 20, 2], [-1, 21, 1], [-1, 22, 1]]) { rect(X + i, j, w + 1, 1, tone(C.hot, -0.45)); rect(X + i, j, w, 1, f && j % 4 === 0 ? tone(C.hot, 0.5) : C.hot); }
  jaw(X - 12 - s, 17, 1); jaw(X + 12 + s, 17, -1);
  if (kind === 'copy') for (const j of [6, 12, 13, 20, 26]) for (let i = 0; i < BUG_W; i++) raw(i, j, null); // a poor copy: whole lines of it are missing
}));
