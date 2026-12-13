// THE BUG (BugDesktop.java): the boss inside Circuitra's vault. You are the mouse on an old desktop. Fix the three
// broken lines of code, or get the bug and its backups into the recycle bin and empty it. It is played on this
// player's own screen; only the result goes back to the planet.

import { VIEW_W, VIEW_H } from '../sim/space.js';
import { textWidth } from './pixeltext.js';
import { sfx } from './audio.js';
import { petFace } from './petart.js';
import { rgb } from './g.js';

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
  /** Your pet is in here too, a second pointer: it shuts a window, or gets a click in on the bug. R: all windows shut. */
  helper(input) {
    const p = (this.petAt ??= { x: 60, y: H - 60, wait: 200, cool: 0, what: null });
    if (p.cool > 0) p.cool--;
    if (input.pressed?.has('r') && p.cool === 0) {
      this.popups.length = 0; this.copies = []; this.mirror = 0; p.cool = 1200;
      sfx('slam', 70); this.say('YOUR PET CLEARS THE SCREEN');
    }
    const pop = this.popups.find(q => q.open), bug = !this.binHasBug && !this.dragging && this.stunT === 0;
    const to = p.wait > 0 ? { x: 70 + Math.sin(this.t * 0.02) * 30, y: H - 80 } : pop ? { x: pop.x + pop.w - 9, y: pop.y + 9 } : bug ? { x: this.bx, y: this.by } : { x: 70, y: H - 80 };
    if (p.wait > 0) p.wait--;
    const dx = to.x - p.x, dy = to.y - p.y, d = Math.hypot(dx, dy), step = Math.min(d, 2 + d * 0.05);
    if (d > 1) { p.x += dx / d * step; p.y += dy / d * step; }
    if (p.wait > 0 || d > 14) return;
    if (pop) { this.popups.splice(this.popups.indexOf(pop), 1); p.wait = 150; sfx('select', 50); }
    else if (bug && this.clicks > 0 && this.clicks < 5) { this.clicks++; this.clickT = 90; p.wait = 260; sfx('hit', 50); }
  }

  update(input) {
    this.t++;
    if (this.pet && !this.won && !this.lost) this.helper(input);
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
    if (this.pet && this.petAt) { // your pet's pointer, with your pet riding it
      const p = this.petAt;
      petFace(g, this.pet, Math.round(p.x) + 26, Math.round(p.y) + 52, t);
      this.cursor(g, p.x, p.y, [255, 214, 90, 255], 2);
      g.shadowed(p.cool > 0 ? `PET: ${Math.ceil(p.cool / 60)}` : 'R: PET CLEARS THE SCREEN', 8, H - 14, 1, rgb(255, 214, 90));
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
    const flipped = !copy && this.stunT > 0, t = this.t, u = 6, leg = Math.trunc(t / 5) % 2;
    const art = flipped
      ? ['..L.L.L.L.L.L..', '...LLLLLLLLL...', '..SSSSSSSSSSS..', '.SSHHHHHHHHHSS.', '.SHHHHHHHHHHHS.', '.SSHHHHHHHHHSS.', '..SSSSSSSSSSS..', '....SSSSSSS....']
      : ['...A.......A...', '....A.....A....', '.....HHHHH.....', '....HEHHHEH....', '..SSSSSSSSSSS..', '.SSGSSSGSSSGSS.', 'LSSSGGGSGGGSSSL', '.SSGSSSGSSSGSS.', 'LSSSSSSSSSSSSSL', '.SSSGGSSSGGSSS.', 'LSSSSSSSSSSSSSL', '..SSSSSSSSSSS..', '....SSSSSSS....'];
    const colours = copy // a copy is paler, with yellow eyes
      ? { S: [70, 120, 110], G: [150, 210, 190], H: [50, 70, 70], E: [255, 230, 60], A: [150, 220, 190], L: [40, 60, 56] }
      : { S: [30, 90, 50], G: [90, 230, 120], H: [20, 40, 30], E: [255, 50, 50], A: [120, 220, 140], L: [20, 30, 24] };
    const glitch = !flipped && t % 60 < 6;
    art.forEach((row, j) => [...row].forEach((ch, i) => {
      if (ch === '.') return;
      const jolt = glitch && j % 3 === t % 3 ? Math.floor(Math.random() * 9) - 4 : 0;
      const kick = ch === 'L' ? (leg === 0 ? -1 : 1) * (j % 4 === 0 ? 1 : -1) : 0;
      g.color(...colours[ch]);
      g.fill(x - 45 + i * u + jolt * 2 + kick * u, y - 40 + j * u, u, u);
    }));
    if (copy) g.shadowed('COPY', x - 12, y - 54, 1, rgb(200, 230, 220));
    else if (flipped) g.shadowed(`STUNNED ${Math.trunc(this.stunT / 60) + 1}`, x - 26, y - 54, 1, rgb(255, 230, 120));
    else g.shadowed('THE BUG', x - 20, y - 54, 1, rgb(255, 120, 120));
  }
}
