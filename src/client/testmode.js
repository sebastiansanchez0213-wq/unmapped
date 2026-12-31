// The TEST MODE button on the title screen: a list of whatever is being worked on just now, each with a way straight in
// and a way straight to its boss. Keep TESTING pointed at the things under test. Plain drawing and clicks; the title
// screen starts the game.

import { PLANETS } from '../sim/starchart.js';
import { FIGHTS } from '../sim/bossjump.js';
import { drawText, textWidth } from './pixeltext.js';
import { pixelButton } from './buttons.js';
import { mainColor, blurb, css } from './planetart.js';
import { sfx } from './audio.js';

export const TESTING = ['Hush', 'Fathom', 'Coldcourt', 'Empyrean'].filter(p => PLANETS.includes(p)); // (on Empyrean: the city)
export const TEST_LABEL = 'THE NEW PLANETS';

const BOX = [60, 44, 840, 540], CW = 392, CH = 216, GAP = 16;
const card = i => [BOX[0] + 20 + (i % 2) * (CW + GAP), BOX[1] + 78 + Math.floor(i / 2) * (CH + GAP), CW, CH];
const VISIT = i => { const [x, y, , h] = card(i); return [x + 204, y + h - 106, 176, 40]; };
const BOSS = i => { const [x, y, , h] = card(i); return [x + 204, y + h - 56, 176, 40]; };
const CLOSE = [BOX[0] + BOX[2] - 124, BOX[1] + 16, 104, 30];
const inside = (x, y, [bx, by, bw, bh]) => x >= bx && x < bx + bw && y >= by && y < by + bh;
const fightOf = planet => FIGHTS.find(f => (planet === 'Empyrean' ? f.id === 'leader0' : f.planet === planet));
const NAME = { Empyrean: 'THE CITY' }, SAY = { Empyrean: 'THE PUPPET MASTER\'S CITY IN EMPYREAN. FOUR QUARTERS, FOUR LEADERS, THEN HIM.' };

/** The planet from far above: the same small map that M opens there. */
const maps = {};
function mapOf(name) {
  if (!maps[name]) { maps[name] = new Image(); maps[name].src = `assets/maps/${name.toLowerCase()}.png`; }
  return maps[name].complete && maps[name].naturalWidth ? maps[name] : null;
}
function lines(text, wide) {
  const out = [''];
  for (const word of text.split(' ')) {
    const now = out[out.length - 1], next = now ? `${now} ${word}` : word;
    if (now && textWidth(next, 1) > wide) out.push(word); else out[out.length - 1] = next;
  }
  return out;
}

export class TestMenu {
  constructor() { this.on = false; }

  toggle() { this.on = !this.on; sfx(this.on ? 'open' : 'close', 60); }

  /** Clicks in, and the chosen place out (or null). */
  update(input) {
    if (input.pressed.has('escape')) { this.toggle(); return null; }
    for (const { x, y } of input.clicks) {
      if (inside(x, y, CLOSE) || !inside(x, y, BOX)) { this.toggle(); return null; }
      for (const [i, planet] of TESTING.entries()) {
        const f = fightOf(planet);
        if (f && inside(x, y, BOSS(i))) return { planet, boss: f.id, at: 'start', test: true };
        if (inside(x, y, card(i))) return { planet, city: planet === 'Empyrean', test: true };
      }
    }
    return null;
  }

  draw(ctx, { x: mx, y: my }) {
    if (!this.on) return;
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, 960, 640);
    ctx.fillStyle = 'rgb(10,8,24)'; ctx.fillRect(...BOX);
    ctx.fillStyle = 'rgb(255,214,90)'; ctx.fillRect(BOX[0], BOX[1], BOX[2], 4);
    drawText(ctx, `TEST MODE: ${TEST_LABEL}`, BOX[0] + 20, BOX[1] + 18, 3, '#fff');
    drawText(ctx, 'GO AND SEE A PLANET, OR GO STRAIGHT TO ITS BOSS. YOUR OWN GAME WAITS, AND IS NOT AUTOSAVED OVER.', BOX[0] + 20, BOX[1] + 54, 1, 'rgb(180,190,230)');
    pixelButton(ctx, CLOSE, 'CLOSE', { tone: 'blue', over: inside(mx, my, CLOSE) });
    TESTING.forEach((planet, i) => {
      const [x, y, w, h] = card(i), f = fightOf(planet), onBoss = f && inside(mx, my, BOSS(i)), over = inside(mx, my, card(i));
      ctx.fillStyle = css(mainColor(planet)); ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
      ctx.fillStyle = over ? 'rgb(44,40,84)' : 'rgb(24,22,48)'; ctx.fillRect(x, y, w, h);
      const map = mapOf(planet), mw = 180, mh = h - 24;
      ctx.fillStyle = '#06060e'; ctx.fillRect(x + 12, y + 12, mw, mh);
      if (map) { // the middle of it, filling the frame
        const k = Math.min(map.naturalWidth / mw, map.naturalHeight / mh), sw = mw * k, sh = mh * k;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(map, (map.naturalWidth - sw) / 2, (map.naturalHeight - sh) / 2, sw, sh, x + 12, y + 12, mw, mh);
      }
      drawText(ctx, NAME[planet] ?? planet.toUpperCase(), x + 204, y + 16, 3, '#fff');
      lines(SAY[planet] ?? blurb(planet).toUpperCase(), 176).slice(0, 4).forEach((line, k) => drawText(ctx, line, x + 204, y + 50 + k * 12, 1, 'rgb(200,210,240)'));
      pixelButton(ctx, VISIT(i), 'GO THERE', { tone: 'gold', over: over && !onBoss });
      if (f) pixelButton(ctx, BOSS(i), planet === 'Empyrean' ? 'FIRST LEADER' : 'BOSS', { tone: 'teal', over: onBoss });
    });
  }
}
