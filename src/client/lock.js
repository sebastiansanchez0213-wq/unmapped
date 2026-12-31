// The locked door on the title screen. What lies behind it stays shut until the right word has been typed there, and
// is shut again the next time the page is opened. Only the word's fingerprint is kept here, never the word.

import { drawText, textWidth } from './pixeltext.js';
import { sfx } from './audio.js';

const PRINT = '8616234ebedd9e290d72f2e4a7623e87831f7c6234974553232df04627bac337', BOX = [280, 250, 400, 130];
let open = false;
export const unlocked = () => open;

async function fits(word) {
  const sum = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`unmapped title:${word}`));
  return [...new Uint8Array(sum)].map(b => b.toString(16).padStart(2, '0')).join('') === PRINT;
}

/** The box that asks. */
export class Lock {
  constructor() {
    this.up = false; this.text = ''; this.wrong = 0; this.done = false;
    window.addEventListener('keydown', e => {
      if (!this.up || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape') this.close();
      else if (e.key === 'Backspace') this.text = this.text.slice(0, -1);
      else if (e.key === 'Enter') this.try();
      else if (e.key.length === 1 && this.text.length < 40) this.text += e.key;
      e.preventDefault();
    });
  }

  ask() { this.up = true; this.text = ''; this.wrong = 0; this.done = false; sfx('open', 60); }
  close() { this.up = false; this.text = ''; }

  async try() {
    const word = this.text.trim().toLowerCase(); this.text = '';
    if (await fits(word)) { open = true; this.done = true; this.close(); sfx('glint', 90); } else { this.wrong = 60; sfx('deny', 70); }
  }

  /** True on the tick after the right word. */
  took() { const was = this.done; this.done = false; return was; }

  draw(ctx) {
    if (!this.up) return;
    if (this.wrong > 0) this.wrong--;
    const [x, y, w, h] = BOX, stars = '*'.repeat(Math.min(24, this.text.length));
    ctx.fillStyle = 'rgba(8,6,20,0.96)'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = this.wrong ? '#d85048' : 'rgb(255,214,90)'; ctx.fillRect(x, y, w, 4);
    drawText(ctx, 'PASSWORD', x + 24, y + 24, 2, '#fff');
    ctx.fillStyle = 'rgb(30,28,56)'; ctx.fillRect(x + 24, y + 52, w - 48, 32);
    drawText(ctx, stars, x + 34, y + 62, 2, 'rgb(255,232,170)');
    ctx.fillStyle = 'rgb(255,232,170)'; ctx.fillRect(x + 36 + textWidth(stars, 2), y + 60, 4, 16);
    drawText(ctx, this.wrong ? 'NO.' : 'ENTER: OK     ESC: BACK', x + 24, y + 100, 1, this.wrong ? '#f08070' : 'rgb(180,190,230)');
  }
}