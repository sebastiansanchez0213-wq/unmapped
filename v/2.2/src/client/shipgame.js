// The hands-on panels that open over the deck (ShipGame.java): join the wires, stop the needle in the green,
// scrub the filter, and the laboratory's upgrade list; plus memory pads, zapping, sorting, a keypad and a
// pressure gauge. A panel belongs to the player who opened it; only the
// result goes to the shared ship. The ship keeps running behind them, so Q walks away at any moment.

import { sfx } from './audio.js';
import { VIEW_W, VIEW_H } from '../sim/space.js';
import * as S from '../sim/shipsim.js';
import { rgb } from './g.js';
import { textWidth } from './pixeltext.js';

const X = 250, Y = 130, WIDE = 620, TALL = 360;
const COLOUR = ['RED', 'GOLD', 'GREEN', 'BLUE'];
const TINT = [rgb(230, 80, 70), rgb(240, 196, 70), rgb(90, 200, 110), rgb(80, 150, 240)];
const socketY = i => Y + 100 + i * 60;
const KIND = ['METAL', 'ICE', 'FOOD'];
const KIND_TINT = [rgb(150, 156, 170), rgb(110, 200, 240), rgb(130, 190, 90)];
const padX = i => X + 70 + i * 130; // four memory pads, 100 wide
const binX = i => X + 70 + i * 170; // three sorting bins, 140 wide
const keyAt = i => ({ x: X + 190 + (i % 3) * 84, y: Y + 66 + Math.floor(i / 3) * 80 });
const within = (p, x, y, w, h) => p && p.x >= x && p.x < x + w && p.y >= y && p.y < y + h;
const randomInt = n => Math.floor(Math.random() * n);

function shuffled() {
  const a = [0, 1, 2, 3];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export class ShipGame {
  /** `won()` gives the command to send when the panel is finished. */
  constructor(kind, title, won = () => null) {
    Object.assign(this, { kind, title, won, clock: 0, wrong: 0, over: 0, joined: 0, hits: 0, pick: 0, needle: 0 });
    this.left = shuffled();
    this.right = shuffled();
    this.zone = 0.2 + Math.random() * 0.6;
    this.dirt = Array.from({ length: 7 }, () => ({ x: X + 130 + randomInt(WIDE - 260), y: Y + 100 + randomInt(180), left: 45 }));
    this.cx = X + WIDE / 2;
    this.cy = Y + 190;
    this.mouse = null;
    if (kind === S.MEMORY) { this.seq = Array.from({ length: 5 }, () => randomInt(4)); this.round = 3; this.at = 0; this.show = 0; }
    if (kind === S.ZAP) {
      this.bits = Array.from({ length: 7 }, () => ({ x: X + 60 + randomInt(WIDE - 120), y: Y + 80 + randomInt(200),
        vx: (Math.random() < 0.5 ? -1 : 1) * (0.7 + Math.random() * 1.3), vy: (Math.random() - 0.5) * 2.2, gone: 0 }));
    }
    if (kind === S.SORT) this.queue = Array.from({ length: 8 }, () => randomInt(3));
    if (kind === S.KEYPAD) {
      this.keypad = [1, 2, 3, 4, 5, 6, 7, 8, 9];
      for (let i = 8; i > 0; i--) { const j = randomInt(i + 1); [this.keypad[i], this.keypad[j]] = [this.keypad[j], this.keypad[i]]; }
      this.next = 1;
    }
    if (kind === S.BALANCE) { this.level = 0.2; this.lift = 0; this.filled = 0; }
  }

  miss() {
    this.wrong = 30;
    sfx('deny', 70);
  }

  win() {
    this.over = 35;
    sfx('craft', 90);
  }

  /** One tick of working the panel. Returns { commands, done }. */
  update(input) {
    const { pressed, held, mouse } = input;
    const click = input.clicks[0];
    this.clock++;
    if (this.wrong > 0) this.wrong--;
    if (this.over > 0) {
      if (--this.over > 0) return { commands: [], done: false };
      const command = this.won();
      return { commands: command ? [command] : [], done: true };
    }
    const quit = pressed.has('q') || pressed.has('escape')
      || (click && click.x > X + WIDE - 110 && click.x < X + WIDE && click.y > Y && click.y < Y + 36);
    if (quit) return { commands: [], done: true };

    const tap = pressed.has('e') || pressed.has(' ');
    let number = [1, 2, 3, 4, 5, 6, 7, 8, 9].findIndex(n => pressed.has(String(n)));
    const moved = this.mouse && (mouse.x !== this.mouse.x || mouse.y !== this.mouse.y);
    this.mouse = { x: mouse.x, y: mouse.y };
    const commands = [];

    if (this.kind === S.WIRES) {
      if (click && click.x > X + 400) for (let i = 0; i < 4; i++) if (Math.abs(click.y - socketY(i)) < 28) number = i;
      if (number >= 0 && number <= 3 && this.joined < 4) {
        if (this.right[number] === this.left[this.joined]) {
          sfx('blip', 80);
          if (++this.joined === 4) { this.over = 35; sfx('craft', 90); }
        } else {
          this.joined = 0;
          this.wrong = 30;
          sfx('deny', 70);
        }
      }
    } else if (this.kind === S.DIAL) {
      this.needle = 0.5 + 0.5 * Math.sin(this.clock * (0.035 + this.hits * 0.012));
      if (tap || click) {
        if (Math.abs(this.needle - this.zone) < 0.085) {
          sfx('blip', 80);
          if (++this.hits >= 3) { this.over = 35; sfx('craft', 90); }
          else this.zone = 0.15 + Math.random() * 0.7;
        } else {
          this.hits = Math.max(0, this.hits - 1);
          this.wrong = 30;
          sfx('deny', 70);
        }
      }
    } else if (this.kind === S.SCRUB) {
      if (moved || click) { this.cx = mouse.x; this.cy = mouse.y; }
      if (held.has('a') || held.has('arrowleft')) this.cx -= 6;
      if (held.has('d') || held.has('arrowright')) this.cx += 6;
      if (held.has('w') || held.has('arrowup')) this.cy -= 6;
      if (held.has('s') || held.has('arrowdown')) this.cy += 6;
      this.cx = Math.max(X + 20, Math.min(X + WIDE - 20, this.cx));
      this.cy = Math.max(Y + 60, Math.min(Y + TALL - 30, this.cy));
      let dirty = 0;
      for (const d of this.dirt) {
        if (d.left > 0 && Math.hypot(d.x - this.cx, d.y - this.cy) < 34) {
          if (held.has('e') || held.has(' ')) d.left -= 1.5;
          if (click) d.left -= 16;
        }
        if (d.left > 0) dirty++;
      }
      if (dirty === 0) { this.over = 35; sfx('craft', 90); }
    } else if (this.kind === S.MEMORY) {
      this.show++;
      if (this.show > this.round * 30 + 10) { // your turn
        for (let i = 0; i < 4; i++) if (within(click, padX(i), Y + 120, 100, 110)) number = i;
        if (number >= 0 && number < 4) {
          this.pressedPad = { i: number, t: this.clock };
          if (number !== this.seq[this.at]) { this.at = 0; this.show = -20; this.miss(); }
          else {
            sfx('blip', 80);
            if (++this.at === this.round) {
              if (this.round === 5) this.win();
              else { this.round++; this.at = 0; this.show = -20; }
            }
          }
        }
      }
    } else if (this.kind === S.ZAP) {
      if (moved || click) { this.cx = mouse.x; this.cy = mouse.y; }
      if (held.has('a') || held.has('arrowleft')) this.cx -= 7;
      if (held.has('d') || held.has('arrowright')) this.cx += 7;
      if (held.has('w') || held.has('arrowup')) this.cy -= 7;
      if (held.has('s') || held.has('arrowdown')) this.cy += 7;
      for (const b of this.bits) {
        if (b.gone) { b.gone++; continue; }
        b.x += b.vx;
        b.y += b.vy;
        if (b.x < X + 40 || b.x > X + WIDE - 40) b.vx = -b.vx;
        if (b.y < Y + 70 || b.y > Y + 300) b.vy = -b.vy;
      }
      if (tap || click) {
        const hit = this.bits.find(b => !b.gone && Math.hypot(b.x - this.cx, b.y - this.cy) < 30);
        if (hit) { hit.gone = 1; sfx('blip', 80); if (this.bits.every(b => b.gone)) this.win(); }
        else sfx('deny', 40);
      }
    } else if (this.kind === S.SORT) {
      for (let i = 0; i < 3; i++) if (within(click, binX(i), Y + 210, 140, 90)) number = i;
      if (number >= 0 && number < 3 && this.queue.length > 0) {
        if (number === this.queue[0]) { this.queue.shift(); sfx('blip', 80); if (this.queue.length === 0) this.win(); }
        else { this.queue.push(randomInt(3)); this.miss(); } // a mistake costs you one more
      }
    } else if (this.kind === S.KEYPAD) {
      if (pressed.has('a') || pressed.has('arrowleft')) this.pick = (this.pick + 8) % 9;
      if (pressed.has('d') || pressed.has('arrowright')) this.pick = (this.pick + 1) % 9;
      if (pressed.has('w') || pressed.has('arrowup')) this.pick = (this.pick + 6) % 9;
      if (pressed.has('s') || pressed.has('arrowdown')) this.pick = (this.pick + 3) % 9;
      let choose = tap ? this.pick : -1;
      for (let i = 0; i < 9; i++) if (within(click, keyAt(i).x, keyAt(i).y, 72, 68)) choose = this.pick = i;
      if (choose >= 0 && this.keypad[choose] >= this.next) {
        if (this.keypad[choose] === this.next) { sfx('blip', 80); if (++this.next > 9) this.win(); }
        else { this.next = 1; this.miss(); }
      }
    } else if (this.kind === S.BALANCE) {
      const pushing = held.has('e') || held.has(' ') || mouse.down;
      this.lift = Math.max(-0.012, Math.min(0.012, this.lift + (pushing ? 0.0008 : -0.0008)));
      this.level += this.lift;
      if (this.level < 0 || this.level > 1) { this.level = Math.max(0, Math.min(1, this.level)); this.lift = 0; }
      this.zone = 0.5 + 0.28 * Math.sin(this.clock * 0.012);
      this.filled = Math.max(0, this.filled + (Math.abs(this.level - this.zone) < 0.13 ? 1 : -0.4));
      if (this.filled >= 170) this.win();
    } else {
      const n = S.UPGRADE.length;
      if (pressed.has('w') || pressed.has('arrowup')) this.pick = (this.pick + n - 1) % n;
      if (pressed.has('s') || pressed.has('arrowdown')) this.pick = (this.pick + 1) % n;
      let choose = tap;
      if (click && click.x > X + 20 && click.x < X + WIDE - 20 && click.y >= Y + 62 && click.y < Y + 62 + n * 44) {
        this.pick = Math.floor((click.y - Y - 62) / 44);
        choose = true;
      }
      if (number >= 0 && number < n) { this.pick = number; choose = true; }
      if (choose) commands.push({ type: 'buy', upgrade: this.pick });
    }
    return { commands, done: false };
  }

  /** `message` is what the ship last said to this player (the laboratory shows it). */
  draw(g, state, message) {
    const a = state.aboard;
    g.color(0, 0, 0, 120); g.fill(190, 0, VIEW_W - 190, VIEW_H);
    g.color(24, 24, 28); g.fill(X, Y, WIDE, TALL);
    g.color(...(this.wrong > 0 ? [255, 90, 70] : [220, 220, 220])); g.rect(X, Y, WIDE - 1, TALL - 1); g.rect(X + 3, Y + 3, WIDE - 7, TALL - 7);
    g.text(this.title, X + 18, Y + 16, 2, '#fff');
    g.text('Q: CLOSE', X + WIDE - 84, Y + 20, 1, rgb(200, 160, 120));
    let help;
    if (this.kind === S.WIRES) {
      help = 'JOIN EACH WIRE TO THE SOCKET OF ITS OWN COLOUR: PRESS 1-4 OR CLICK THE SOCKET.';
      for (let i = 0; i < 4; i++) {
        const y = socketY(i);
        g.color(TINT[this.left[i]]); g.fill(X + 40, y - 14, 120, 28);
        g.shadowed(COLOUR[this.left[i]], X + 52, y - 6, 2, '#fff');
        g.color(TINT[this.right[i]]); g.fill(X + 430, y - 14, 120, 28);
        g.shadowed(`${i + 1}  ${COLOUR[this.right[i]]}`, X + 442, y - 6, 2, '#fff');
        if (i === this.joined && this.over === 0 && Math.trunc(this.clock / 12) % 2 === 0) {
          g.color('#fff'); g.rect(X + 35, y - 19, 129, 37); g.rect(X + 36, y - 18, 127, 35);
        }
      }
      for (let i = 0; i < this.joined; i++) {
        const to = this.right.indexOf(this.left[i]);
        g.color(TINT[this.left[i]]);
        for (let t = -3; t <= 3; t++) g.line(X + 160, socketY(i) + t, X + 430, socketY(to) + t);
      }
    } else if (this.kind === S.DIAL) {
      help = 'PRESS SPACE, E OR CLICK WHILE THE NEEDLE IS IN THE GREEN. THREE TIMES.';
      const bx = X + 60, bw = WIDE - 120, by = Y + 150;
      g.color(50, 54, 62); g.fill(bx, by, bw, 60);
      g.color(70, 190, 100); g.fill(bx + (this.zone - 0.085) * bw, by, 0.17 * bw, 60);
      g.color(150, 150, 160);
      for (let k = 0; k <= 20; k++) g.fill(bx + k * bw / 20, by + 60, 2, k % 5 === 0 ? 14 : 7);
      g.color('#fff'); g.fill(bx + this.needle * bw - 3, by - 16, 6, 92);
      for (let k = 0; k < 3; k++) {
        g.color(...(k < this.hits ? [90, 230, 130] : [70, 70, 78])); g.oval(X + WIDE / 2 - 60 + k * 44, Y + 260, 30, 30);
      }
    } else if (this.kind === S.SCRUB) {
      help = 'MOVE THE BRUSH (MOUSE OR WASD) OVER THE GRIME AND HOLD E, OR CLICK IT.';
      g.color(176, 186, 190); g.fill(X + 100, Y + 78, WIDE - 200, 224);
      g.color(130, 140, 148);
      for (let k = X + 112; k < X + WIDE - 104; k += 16) g.fill(k, Y + 82, 5, 216);
      for (const d of this.dirt) {
        if (d.left <= 0) continue;
        const alpha = Math.min(235, 80 + d.left * 3.5);
        g.color(92, 70, 42, alpha); g.oval(d.x - 26, d.y - 20, 52, 40);
        g.color(60, 48, 30, alpha); g.oval(d.x - 14, d.y - 12, 24, 20);
      }
      g.color(250, 220, 120); g.ring(this.cx - 24, this.cy - 24, 48, 48); g.ring(this.cx - 23, this.cy - 23, 46, 46);
      g.fill(this.cx - 3, this.cy - 3, 7, 7);
    } else if (this.kind === S.MEMORY) {
      const watching = this.show <= this.round * 30 + 10;
      help = 'WATCH THE PADS LIGHT UP, THEN REPEAT THEM: PRESS 1-4 OR CLICK. THREE ROUNDS.';
      const lit = watching ? (this.show >= 0 && this.show % 30 < 20 && Math.floor(this.show / 30) < this.round ? this.seq[Math.floor(this.show / 30)] : -1)
        : this.pressedPad && this.clock - this.pressedPad.t < 12 ? this.pressedPad.i : -1;
      for (let i = 0; i < 4; i++) {
        g.color(TINT[i]); g.fill(padX(i), Y + 120, 100, 110);
        if (i !== lit) { g.color(0, 0, 0, 165); g.fill(padX(i), Y + 120, 100, 110); }
        g.label(String(i + 1), padX(i) + 50, Y + 165, 3, '#fff');
      }
      g.label(watching ? 'WATCH...' : `YOUR TURN ${this.at} / ${this.round}`, X + WIDE / 2, Y + 262, 2, watching ? rgb(255, 214, 90) : rgb(120, 255, 160));
    } else if (this.kind === S.ZAP) {
      help = 'ZAP EVERY LAST ONE: CLICK IT, OR AIM WITH WASD AND PRESS E.';
      g.color(10, 12, 22); g.fill(X + 16, Y + 50, WIDE - 32, 275);
      g.color(180, 190, 220);
      for (let k = 0; k < 30; k++) g.fill(X + 20 + k * 97 % (WIDE - 44), Y + 54 + k * 53 % 266, 2, 2);
      for (const b of this.bits) {
        if (b.gone > 14) continue;
        if (b.gone) { g.color(255, 220, 90); g.ring(b.x - b.gone * 2, b.y - b.gone * 2, b.gone * 4, b.gone * 4); continue; }
        g.color(120, 96, 84); g.oval(b.x - 18, b.y - 15, 36, 30);
        g.color(170, 140, 118); g.oval(b.x - 11, b.y - 11, 16, 12);
        g.color(255, 90, 70); g.fill(b.x - 7, b.y + 1, 5, 5); g.fill(b.x + 4, b.y + 1, 5, 5);
      }
      g.color(110, 255, 200); g.ring(this.cx - 20, this.cy - 20, 40, 40); g.fill(this.cx - 28, this.cy - 1, 18, 3); g.fill(this.cx + 10, this.cy - 1, 18, 3);
      g.fill(this.cx - 1, this.cy - 28, 3, 18); g.fill(this.cx - 1, this.cy + 10, 3, 18);
    } else if (this.kind === S.SORT) {
      help = 'PUT EACH ITEM IN ITS OWN BIN: PRESS 1-3 OR CLICK THE BIN. A MISTAKE ADDS ONE.';
      this.queue.slice(0, 6).forEach((kind, i) => {
        const size = i === 0 ? 70 : 38, x = i === 0 ? X + 80 : X + 180 + (i - 1) * 52, y = Y + (i === 0 ? 90 : 112);
        g.color(KIND_TINT[kind]); g.fill(x, y, size, size);
        g.color(0, 0, 0, 90); g.rect(x + 4, y + 4, size - 9, size - 9);
        if (i === 0) g.label(KIND[kind], x + 35, y + 30, 2, '#fff');
      });
      g.text(`LEFT: ${this.queue.length}`, X + 470, Y + 122, 2, rgb(255, 214, 90));
      for (let i = 0; i < 3; i++) {
        g.color(36, 38, 46); g.fill(binX(i), Y + 210, 140, 90);
        g.color(KIND_TINT[i]); g.fill(binX(i), Y + 210, 140, 8); g.rect(binX(i), Y + 210, 139, 89);
        g.label(`${i + 1}  ${KIND[i]}`, binX(i) + 70, Y + 250, 2, '#fff');
      }
    } else if (this.kind === S.KEYPAD) {
      help = 'PRESS 1 TO 9 IN ORDER: CLICK THEM, OR MOVE WITH WASD AND PRESS E.';
      this.keypad.forEach((n, i) => {
        const { x, y } = keyAt(i), done = n < this.next;
        g.color(...(done ? [50, 130, 90] : [52, 58, 74])); g.fill(x, y, 72, 68);
        if (i === this.pick) { g.color(255, 214, 90); g.rect(x, y, 71, 67); g.rect(x + 1, y + 1, 69, 65); }
        g.label(String(n), x + 36, y + 24, 3, '#fff');
      });
      g.text(`NEXT: ${Math.min(9, this.next)}`, X + 470, Y + 160, 2, rgb(255, 214, 90));
    } else if (this.kind === S.BALANCE) {
      help = 'HOLD E, SPACE OR THE MOUSE TO RAISE THE PRESSURE. KEEP IT IN THE GREEN.';
      const top = Y + 62, tall = 250, at = v => top + (1 - v) * tall;
      g.color(50, 54, 62); g.fill(X + 200, top, 80, tall);
      g.color(70, 190, 100); g.fill(X + 200, at(Math.min(1, this.zone + 0.13)), 80, 0.26 * tall);
      g.color('#fff'); g.fill(X + 186, at(this.level) - 3, 108, 7);
      g.color(50, 54, 62); g.fill(X + 380, top, 40, tall);
      g.color(255, 214, 90); g.fill(X + 380, at(Math.min(1, this.filled / 170)), 40, tall * Math.min(1, this.filled / 170));
      g.text('PRESSURE', X + 208, top - 12, 1, rgb(200, 210, 230));
      g.text('DONE', X + 387, top - 12, 1, rgb(200, 210, 230));
    } else {
      help = 'W/S AND E, THE NUMBER KEYS, OR CLICK. PARTS COME FROM THE DUTY LOG AND SALVAGE.';
      g.text(`PARTS ${a.parts}`, X + WIDE - 220, Y + 18, 2, rgb(255, 214, 90));
      S.UPGRADE.forEach((name, i) => {
        const y = Y + 62 + i * 44;
        g.color(...(i === this.pick ? [60, 66, 80] : [36, 38, 46])); g.fill(X + 20, y, WIDE - 40, 40);
        if (i === this.pick) { g.color(255, 214, 90); g.rect(X + 20, y, WIDE - 41, 39); }
        g.text(`${i + 1}  ${name}`, X + 32, y + 7, 2, '#fff');
        g.text(S.UPGRADE_DOES[i], X + 56, y + 28, 1, rgb(170, 180, 200));
        for (let k = 0; k < S.TOP_LEVEL; k++) {
          g.color(...(k < a.level[i] ? [90, 230, 130] : [80, 80, 90])); g.fill(X + 390 + k * 26, y + 10, 20, 18);
        }
        const top = a.level[i] >= S.TOP_LEVEL;
        const price = top ? 'DONE' : `${S.cost(a, i)} PARTS`;
        g.text(price, X + 478, y + 14, textWidth(price, 2) <= 110 ? 2 : 1, top ? rgb(90, 230, 130) : a.parts >= S.cost(a, i) ? rgb(255, 214, 90) : rgb(140, 130, 120));
      });
      if (message) g.text(message, X + 18, Y + TALL - 36, 1, rgb(255, 214, 90));
    }
    g.text(help, X + 18, Y + TALL - 22, 1, rgb(190, 200, 215));
    if (this.over > 0) g.label('DONE!', X + WIDE / 2, Y + 44, 4, rgb(120, 255, 160));
  }
}
