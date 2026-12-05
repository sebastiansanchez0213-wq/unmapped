// Shown when you have tamed one: the four aliens you can tame, who you have, and who comes along (or nobody).

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { HELPERS, HOME_WORLD, tamedBy } from '../sim/helpers.js';
import { drawText, textWidth } from './pixeltext.js';
import { drawHelper } from './helperart.js';
import { sfx } from './audio.js';

const CARD_W = 214, CARD_H = 300, GAP = 14, TOP = 150;
const LEFT = (W - HELPERS.length * CARD_W - (HELPERS.length - 1) * GAP) / 2;
const CARDS = HELPERS.map((h, i) => [LEFT + i * (CARD_W + GAP), TOP, CARD_W, CARD_H]);
const ALONE = [W / 2 - 110, TOP + CARD_H + 36, 220, 40];
const inside = (p, [x, y, w, h]) => p.x >= x && p.y >= y && p.x < x + w && p.y < y + h;
const middle = (ctx, text, cx, y, scale, colour) => drawText(ctx, text, Math.round(cx - textWidth(text, scale) / 2), y, scale, colour);
const box = (ctx, [x, y, w, h], colour) => { ctx.fillStyle = colour; ctx.fillRect(x, y, w, h); };

export class HelperPanel {
  constructor() {
    this.picked = 0; // 0 to 3 are the aliens, 4 is going alone
    this.clock = 0;
  }

  /** The id chosen this tick ('none' for nobody), or null. Only the ones you have tamed can be chosen. */
  update(input, state) {
    this.clock++;
    const mine = tamedBy(state);
    if (this.picked < 4 && !mine.includes(HELPERS[this.picked].id)) this.picked = Math.max(0, HELPERS.findIndex(h => mine.includes(h.id)));
    const { pressed, clicks, mouse } = input, was = this.picked;
    if (pressed.has('arrowleft') || pressed.has('a')) this.picked = this.picked === 4 ? 0 : (this.picked + 3) % 4;
    if (pressed.has('arrowright') || pressed.has('d')) this.picked = this.picked === 4 ? 3 : (this.picked + 1) % 4;
    if (pressed.has('arrowdown') || pressed.has('s')) this.picked = 4;
    if ((pressed.has('arrowup') || pressed.has('w')) && this.picked === 4) this.picked = 0;
    if (mouse.inside) {
      const over = [...CARDS, ALONE].findIndex(r => inside(mouse, r));
      if (over >= 0) this.picked = over;
    }
    if (this.picked !== was) sfx('click');
    const clicked = clicks.some(c => [...CARDS, ALONE].some(r => inside(c, r)));
    if (!clicked && !pressed.has('enter') && !pressed.has('e')) return null;
    if (this.picked < 4 && !mine.includes(HELPERS[this.picked].id)) return null; // still wild
    sfx('open');
    return this.picked === 4 ? 'none' : HELPERS[this.picked].id;
  }

  draw(ctx, state) {
    const mine = tamedBy(state);
    box(ctx, [0, 0, W, H], '#080a18');
    for (let i = 0; i < 90; i++) box(ctx, [(i * 167 + 31) % W, (i * 97 + 13) % H, i % 7 ? 2 : 4, i % 7 ? 2 : 4], i % 3 ? '#4c5480' : '#c8ceee');
    middle(ctx, 'WHO COMES WITH YOU?', W / 2, 56, 4, '#ffe8a0');
    middle(ctx, `TAMED ${mine.length} OF 4. IT DOES THE NOTEPAD ON ITS OWN, MENDS THE SHIP, FLIES AND TAKES ORDERS (T).`, W / 2, 108, 1, '#c8d2f4');
    HELPERS.forEach((h, i) => {
      const [x, y, w] = CARDS[i], on = this.picked === i;
      box(ctx, [x - 3, y - 3, w + 6, CARD_H + 6], on ? '#ffd65a' : '#39406a');
      box(ctx, CARDS[i], on ? '#1c2244' : '#11142c');
      box(ctx, [x + 12, y + 12, w - 24, 150], '#070914');
      box(ctx, [x + 30, y + 146, w - 60, 6], '#2a3058');
      ctx.save();
      ctx.translate(x + w / 2, y + 92);
      ctx.scale(2, 2);
      drawHelper(ctx, h.id, 0, 0, 'down', on, this.clock);
      ctx.restore();
      if (!mine.includes(h.id)) { // still out there, wild
        box(ctx, [x + 12, y + 12, w - 24, 150], 'rgba(6,8,18,0.86)');
        middle(ctx, '?', x + w / 2, y + 56, 8, '#5a648c');
        middle(ctx, h.name, x + w / 2, y + 178, 3, '#5a648c');
        middle(ctx, 'STILL WILD', x + w / 2, y + 226, 2, '#9aa4d0');
        middle(ctx, `TAME IT ON ${HOME_WORLD[h.id]}`, x + w / 2, y + 256, 1, '#ffd65a');
        return;
      }
      middle(ctx, h.name, x + w / 2, y + 178, 3, on ? '#fff' : '#c8d2f4');
      middle(ctx, h.kind, x + w / 2, y + 210, 1, '#9aa4d0');
      h.perk.forEach((line, k) => middle(ctx, line, x + w / 2, y + 244 + k * 16, 1, '#a8f0b8'));
    });
    box(ctx, ALONE, this.picked === 4 ? '#ffd65a' : '#39406a');
    box(ctx, [ALONE[0] + 3, ALONE[1] + 3, ALONE[2] - 6, ALONE[3] - 6], '#11142c');
    middle(ctx, 'GO ALONE', W / 2, ALONE[1] + 13, 2, '#fff');
    middle(ctx, 'ARROWS AND E, OR CLICK. YOU CAN CHANGE THIS IN SETTINGS.', W / 2, H - 34, 1, '#8890c0');
  }
}