// The UPDATES tab: a small tab at the top right of every screen. Click it (or press Escape to close) and the list of
// versions opens: newest first, each with what is new, changed and fixed. UP and DOWN (or the buttons) scroll.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { drawText, textWidth } from './pixeltext.js';
import { inRect } from './widgets.js';
import { UPDATES, VERSION } from './updates.js';
import { sfx } from './audio.js';

const TAB = { x: W - 236, y: 4, w: 100, h: 18 }; // (left of the MULTIPLAYER button)
const PANEL = { x: W - 548, y: 26, w: 540, h: H - 40 };
const UP = { x: PANEL.x + PANEL.w - 54, y: PANEL.y + 6, w: 22, h: 18 }, DOWN = { x: PANEL.x + PANEL.w - 28, y: PANEL.y + 6, w: 22, h: 18 };
const BODY = { x: PANEL.x + 12, y: PANEL.y + 34, w: PANEL.w - 24, h: PANEL.h - 44 };

/** The lines of the list, wrapped to the panel: { text, color, scale, gap }. */
function lines() {
  const out = [], max = BODY.w - 8;
  for (const u of UPDATES) {
    out.push({ text: u.title, color: u.big ? 'rgb(255,220,120)' : '#fff', scale: 1, gap: 4 });
    let row = '';
    const rows = [];
    for (const word of u.text.split(' ')) {
      if (row && textWidth(row + ' ' + word, 1) > max) { rows.push(row); row = word; } else row = row ? row + ' ' + word : word;
    }
    rows.push(row);
    rows.forEach(t => out.push({ text: t, color: 'rgb(210,214,230)', scale: 1, gap: 0 }));
    out.push({ text: '', scale: 1, gap: 8 });
  }
  return out;
}
export class UpdatesTab {
  constructor() { this.open = false; this.scroll = 0; this.rows = lines(); }

  total() { return this.rows.reduce((n, r) => n + (r.scale === 2 ? 20 : 11) + r.gap, 0); }

  /** Takes its own clicks and keys; the rest goes on to the game. */
  update(input) {
    const { clicks, pressed } = input, hit = r => clicks.some(c => inRect(c, r)), was = this.open;
    if (hit(TAB)) { this.open = !this.open; sfx('open', 60); }
    else if (this.open && (pressed.has('escape') || (clicks.length && !clicks.some(c => inRect(c, PANEL))))) this.open = false;
    if (!this.open) return was ? { ...input, clicks: [], downs: [] } : input; // (the click that shuts it goes no further)
    const room = Math.max(0, this.total() - BODY.h);
    const step = (pressed.has('arrowdown') || hit(DOWN) ? 40 : 0) - (pressed.has('arrowup') || hit(UP) ? 40 : 0);
    this.scroll = Math.max(0, Math.min(room, this.scroll + step));
    const mine = new Set(['arrowup', 'arrowdown', 'escape']);
    const keep = c => !inRect(c, PANEL) && !inRect(c, TAB);
    return { ...input, held: new Set([...input.held].filter(k => !mine.has(k))), pressed: new Set([...pressed].filter(k => !mine.has(k))), clicks: clicks.filter(keep), downs: input.downs.filter(keep) };
  }

  draw(ctx) {
    ctx.fillStyle = this.open ? 'rgb(70,90,150)' : 'rgb(20,24,40)';
    ctx.fillRect(TAB.x, TAB.y, TAB.w, TAB.h);
    ctx.strokeStyle = 'rgb(150,170,230)';
    ctx.strokeRect(TAB.x + 0.5, TAB.y + 0.5, TAB.w - 1, TAB.h - 1);
    drawText(ctx, `UPDATES V${VERSION}`.slice(0, 16), TAB.x + 6, TAB.y + 5, 1, '#fff');
    if (!this.open) return;
    ctx.fillStyle = 'rgba(8,10,20,0.95)';
    ctx.fillRect(PANEL.x, PANEL.y, PANEL.w, PANEL.h);
    ctx.strokeStyle = 'rgb(150,170,230)';
    ctx.strokeRect(PANEL.x + 0.5, PANEL.y + 0.5, PANEL.w - 1, PANEL.h - 1);
    drawText(ctx, 'UPDATES', PANEL.x + 12, PANEL.y + 10, 2, '#fff');
    for (const [b, t] of [[UP, '^'], [DOWN, 'V']]) { ctx.fillStyle = 'rgb(40,50,90)'; ctx.fillRect(b.x, b.y, b.w, b.h); drawText(ctx, t, b.x + 8, b.y + 6, 1, '#fff'); }
    ctx.save();
    ctx.beginPath();
    ctx.rect(BODY.x, BODY.y, BODY.w, BODY.h);
    ctx.clip();
    let y = BODY.y - this.scroll;
    for (const r of this.rows) {
      if (r.text && y > BODY.y - 20 && y < BODY.y + BODY.h) drawText(ctx, r.text, BODY.x, y, r.scale, r.color);
      y += (r.scale === 2 ? 20 : 11) + r.gap;
    }
    ctx.restore();
  }
}


