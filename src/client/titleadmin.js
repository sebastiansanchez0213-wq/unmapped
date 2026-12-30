// The secret admin menu on the title screen (press F): click a planet to start a game standing on it, or double click to pick a stage
// there (arriving, or the start or end of one of its boss fights). Plain drawing and clicks; the title screen starts the game.

import { PLANETS, label } from '../sim/starchart.js';
import { FIGHTS } from '../sim/bossjump.js';
import { CITY_LIST } from '../sim/hover.js';
import { drawText, textWidth } from './pixeltext.js';
import { pixelButton } from './buttons.js';
import { mainColor, css } from './planetart.js';
import { sfx } from './audio.js';

const BOX = [150, 40, 660, 560], COLS = 2, BW = 300, BH = 46, GAP = 12;
const inside = (x, y, [bx, by, bw, bh]) => x >= bx && x < bx + bw && y >= by && y < by + bh;
const cell = i => [BOX[0] + 20 + (i % COLS) * (BW + GAP * 2), BOX[1] + 78 + Math.floor(i / COLS) * (BH + GAP), BW, BH];
const SHOW = [cell(PLANETS.length + 2)[0], cell(PLANETS.length + 2)[1], BW * 2 + GAP * 2, BH]; // the slideshow, the whole width
const BACK = [BOX[0] + BOX[2] - 124, BOX[1] + 14, 104, 30];

export class AdminMenu {
  constructor() { this.reset(); }

  reset() { this.on = false; this.stage = null; this.pending = null; this.t = 0; }

  toggle() { this.on = !this.on; this.stage = null; this.pending = null; sfx(this.on ? 'open' : 'close', 60); }

  /** The stages of a planet: where you arrive, then the start and the end of each fight on it. */
  stagesOf(planet) {
    const list = [{ text: 'ARRIVE', go: { planet } }];
    for (const c of CITY_LIST.filter(c => c.planet === planet)) list.push({ text: c.name, go: { planet, town: c.id } });
    for (const f of FIGHTS.filter(f => f.planet === planet)) {
      list.push({ text: `${f.name} START`, go: { planet, boss: f.id, at: 'start' } });
      list.push({ text: `${f.name} END`, go: { planet, boss: f.id, at: 'end' } });
    }
    return list;
  }

  /** Clicks in, and the chosen place out (or null). */
  update(input) {
    this.t++;
    if (input.pressed.has('escape')) { if (this.stage !== null) this.stage = null; else this.toggle(); return null; }
    if (this.pending && this.t - this.pending.t > 16) { const go = { planet: PLANETS[this.pending.i] }; this.pending = null; return go; }
    for (const { x, y } of input.clicks) {
      if (this.stage !== null) {
        if (inside(x, y, BACK)) { this.stage = null; sfx('close', 60); continue; }
        const list = this.stagesOf(PLANETS[this.stage]), k = list.findIndex((_, i) => inside(x, y, cell(i)));
        if (k >= 0) return list[k].go;
        continue;
      }
      if (inside(x, y, BACK)) { this.toggle(); return null; }
      if (inside(x, y, cell(PLANETS.length))) return { planet: 'Proving' }; // the punching bag yard
      if (inside(x, y, cell(PLANETS.length + 1))) return { planet: 'Test' }; // a piece of every biome
      if (inside(x, y, SHOW)) return { planet: 'Test', slides: true }; // the same, one picture after another
      const i = PLANETS.findIndex((_, k) => inside(x, y, cell(k)));
      if (i < 0) continue;
      if (this.pending?.i === i) { this.stage = i; this.pending = null; sfx('open', 60); } else this.pending = { i, t: this.t };
    }
    return null;
  }

  draw(ctx, mouse) {
    if (!this.on) return;
    ctx.fillStyle = 'rgba(8,6,20,0.94)'; ctx.fillRect(...BOX);
    ctx.fillStyle = 'rgb(255,214,90)'; ctx.fillRect(BOX[0], BOX[1], BOX[2], 3);
    const head = this.stage === null ? 'ADMIN: GO TO ANY PLANET' : `${PLANETS[this.stage].toUpperCase()}: CHOOSE A STAGE`;
    drawText(ctx, head, BOX[0] + 20, BOX[1] + 16, 2, '#fff');
    const hint = this.stage === null ? 'CLICK: GO TO THE PLANET     DOUBLE CLICK: CHOOSE A STAGE' : 'CLICK A STAGE TO START THERE';
    drawText(ctx, hint, BOX[0] + 20, BOX[1] + 50, 1, 'rgb(180,190,230)');
    pixelButton(ctx, BACK, this.stage === null ? 'CLOSE' : 'BACK', { tone: 'blue', over: inside(mouse.x, mouse.y, BACK) });
    const list = this.stage === null ? PLANETS.map(p => ({ text: p.toUpperCase(), planet: p })) : this.stagesOf(PLANETS[this.stage]).map(s => ({ text: s.text, planet: PLANETS[this.stage] }));
    if (this.stage === null) pixelButton(ctx, cell(PLANETS.length), 'PUNCHING BAGS', { tone: 'blue', over: inside(mouse.x, mouse.y, cell(PLANETS.length)) });
    if (this.stage === null) pixelButton(ctx, cell(PLANETS.length + 1), 'TEST: EVERY BIOME', { tone: 'gold', over: inside(mouse.x, mouse.y, cell(PLANETS.length + 1)) });
    if (this.stage === null) pixelButton(ctx, SHOW, 'SLIDESHOW: BIOMES, ANIMALS, EVERY PICTURE', { tone: 'gold', over: inside(mouse.x, mouse.y, SHOW) });
    list.forEach(({ text, planet }, i) => {
      const r = cell(i), over = inside(mouse.x, mouse.y, r);
      ctx.fillStyle = css(mainColor(planet)); ctx.fillRect(r[0] - 3, r[1] - 3, r[2] + 6, r[3] + 6);
      ctx.fillStyle = over ? 'rgb(60,56,100)' : 'rgb(24,22,48)'; ctx.fillRect(...r);
      drawText(ctx, text, r[0] + 14, r[1] + 16, 2, '#fff');
      if (this.stage === null) { const sub = label(planet); drawText(ctx, sub, r[0] + r[2] - 12 - textWidth(sub, 1), r[1] + 20, 1, 'rgb(170,180,220)'); }
    });
  }
}