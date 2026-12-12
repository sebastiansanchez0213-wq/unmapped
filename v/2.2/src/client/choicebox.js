// The two-way choice box: keys 1 / 2, left / right then E or Enter, or a click.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { rgb, wrap } from './g.js';
import { textWidth } from './pixeltext.js';
import { inRect } from './widgets.js';
import { sfx } from './audio.js';

const BOX = { x: W / 2 - 280, y: H / 2 - 110, w: 560, h: 220 };
const button = k => ({ x: BOX.x + 20 + k * 266, y: BOX.y + BOX.h - 56, w: 254, h: 38 });

export class ChoiceBox {
  constructor() {
    this.picked = 0;
    this.n = null;
  }

  /** Takes the input while a choice is up. */
  update(input, choice, commands) {
    if (this.n !== choice.n) { this.n = choice.n; this.picked = 0; sfx('blip', 60); }
    const { pressed, clicks, mouse } = input;
    let answer = null;
    if (pressed.has('1')) answer = 0;
    if (pressed.has('2')) answer = 1;
    if (pressed.has('arrowleft') || pressed.has('a')) this.picked = 0;
    if (pressed.has('arrowright') || pressed.has('d')) this.picked = 1;
    for (let k = 0; k < 2; k++) if (inRect(mouse, button(k))) this.picked = k;
    if (pressed.has('e') || pressed.has('enter')) answer = this.picked;
    for (const c of clicks) for (let k = 0; k < 2; k++) if (inRect(c, button(k))) answer = k;
    if (answer === null) return;
    sfx('select', 60);
    commands.push({ type: 'choose', k: answer });
  }

  draw(g, choice) {
    g.color(0, 0, 0, 140); g.fill(0, 0, W, H);
    g.color(22, 16, 34, 245); g.fill(BOX.x, BOX.y, BOX.w, BOX.h);
    g.color(190, 160, 255); g.rect(BOX.x, BOX.y, BOX.w - 1, BOX.h - 1);
    wrap(choice.text.toUpperCase(), (BOX.w - 40) / 2).slice(0, 7)
      .forEach((line, i) => g.shadowed(line, BOX.x + 20, BOX.y + 18 + i * 18, 2, rgb(240, 230, 255)));
    choice.options.forEach((text, k) => {
      const b = button(k);
      g.color(...(k === this.picked ? [90, 66, 140] : [46, 34, 70])); g.fill(b.x, b.y, b.w, b.h);
      g.color(...(k === this.picked ? [255, 230, 150] : [140, 120, 180])); g.rect(b.x, b.y, b.w - 1, b.h - 1);
      const label = `${k + 1}  ${text}`, scale = textWidth(label, 2) < b.w - 10 ? 2 : 1;
      g.shadowed(label, b.x + (b.w - textWidth(label, scale)) / 2, b.y + (scale === 2 ? 12 : 15), scale, '#fff');
    });
  }
}
