// The side tabs on the right edge of the screen, and the board they open (SideMenu.java).
//   MENU     stands a signboard up in front of you: save / load, settings, quests, planets, back to the game
//   QUESTS   the notepad on a planet; the duty board aboard
//   PLANETS  every planet, its difficulty, done or not
//   BADGES   the badge book (badgebook.js); a new badge is announced at the top of the screen
// At the controls there are no quests, so that tab is left out.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { label, isDone } from '../sim/starchart.js';
import { drawText, textWidth } from './pixeltext.js';
import { globe, blurb } from './planetart.js';
import { Inventory } from './inventory.js';
import { BadgeBook, medal } from './badgebook.js';
import { BADGES } from '../sim/badges.js';
import { sfx } from './audio.js';

// PlanetStyle: main, second and trim colours
const STYLE = {
  Space: [[66, 84, 180], [30, 26, 70], [220, 230, 255]],
  Primer: [[86, 176, 132], [52, 44, 94], [240, 210, 80]], Vigil: [[158, 116, 196], [84, 132, 84], [150, 200, 255]],
  Doodlum: [[236, 232, 214], [90, 130, 200], [220, 90, 90]], Hollowhall: [[84, 46, 124], [54, 28, 86], [255, 182, 72]],
  Flesheng: [[170, 44, 73], [92, 20, 40], [250, 220, 220]], Corona: [[200, 60, 60], [110, 30, 60], [255, 190, 90]],
  Tesseron: [[52, 140, 136], [86, 176, 124], [140, 240, 200]], Gambit: [[232, 224, 200], [28, 26, 30], [200, 170, 90]],
  Circuitra: [[24, 52, 40], [10, 18, 16], [90, 255, 150]], Osseon: [[0, 140, 186], [52, 36, 28], [232, 220, 190]],
  Tempus: [[214, 184, 128], [86, 102, 88], [234, 234, 240]], Null: [[60, 60, 72], [14, 12, 20], [200, 80, 220]],
  Corridor: [[206, 184, 140], [80, 120, 110], [200, 70, 70]], Mire: [[116, 84, 52], [64, 46, 30], [150, 170, 80]],
  Midden: [[128, 120, 100], [78, 110, 60], [190, 230, 90]], Derma: [[220, 166, 140], [180, 110, 96], [250, 250, 250]],
  Lethe: [[122, 16, 40], [70, 6, 24], [244, 238, 224]], Empyrean: [[250, 240, 214], [120, 24, 14], [255, 220, 120]],
  Loom: [[196, 168, 128], [150, 80, 72], [255, 214, 90]], Murmur: [[54, 62, 84], [16, 18, 30], [150, 206, 232]], Swarm: [[24, 26, 36], [6, 7, 11], [110, 230, 255]], Slant: [[110, 84, 70], [40, 36, 78], [255, 196, 96]], Foldrock: [[238, 230, 208], [120, 150, 190], [220, 90, 80]],
};

const BUTTON = ['SAVE / LOAD', 'SETTINGS', 'QUESTS', 'PLANETS', 'BACK TO THE GAME'];
const TW = 30, EXT = 10, BW = 300, BH = 300;
const rgb = c => `rgb(${c.join(',')})`;
const dark = c => c.map(v => Math.trunc(v * 2 / 5));
const light = c => c.map(v => Math.min(255, v + 45));
const mix = (a, b) => a.map((v, i) => Math.trunc((v * 2 + b[i]) / 3));
const inkOn = c => (c[0] * 3 + c[1] * 6 + c[2] > 1500 ? 'rgb(20,16,28)' : '#fff');
const inside = (p, x, y, w, h) => p.x >= x && p.x < x + w && p.y >= y && p.y < y + h;
const button = i => [W / 2 - BW / 2 + 24, H / 2 - BH / 2 - 8 + 98 + i * 36, BW - 48, 30];

export class SideMenu {
  /** `actions` has saves(), settings(), quests(): a key to press for you, or null. */
  constructor(actions) {
    this.actions = actions;
    this.list = new Inventory(); // only for its PLANETS panel
    this.ext = [0, 0, 0, 0];
    this.book = new BadgeBook(STYLE);
    this.held = null; // { state, won }: what you had when last looked at
    this.toast = null;
    this.reset();
  }

  reset() {
    this.open = false;
    this.rise = 0;
    this.where = null; // null: no tabs here; 'seat', 'deck' or 'planet'
    this.over = this.overButton = -1;
    this.list.panel = null;
    this.book.up = false;
  }

  /** True while the board or the planet list is up: the game under it gets nothing. */
  get up() { return this.open || this.list.panel !== null || this.book.up; }

  tabs() { return this.where === 'seat' ? ['MENU', 'PLANETS', 'BADGES'] : ['MENU', 'QUESTS', 'PLANETS', 'BADGES']; }

  /** A badge won since the last look is announced. */
  watch(state) {
    if (this.toast && --this.toast.ticks <= 0) this.toast = null;
    if (!state?.progress) return;
    const won = BADGES.map(b => b.has(state));
    const fresh = this.held?.state === state ? won.findIndex((w, i) => w && !this.held.won[i]) : -1;
    if (fresh >= 0) { this.toast = { i: fresh, ticks: 260 }; sfx('pop'); }
    this.held = { state, won };
  }

  /** Each tab's top and height. */
  places() {
    const names = this.tabs(), heights = names.map(n => textWidth(n, 1) + 38);
    let y = Math.max(4, H / 2 - Math.trunc((heights.reduce((a, b) => a + b + 4, -4)) / 2) - 10);
    return names.map((name, i) => {
      const place = { name, y, h: heights[i] };
      y += heights[i] + 4;
      return place;
    });
  }

  showPlanets() {
    this.list.open('planets', []);
    this.list.top = 0;
    sfx('open');
  }

  /** Once a tick, before the screen underneath. Returns the input that screen may have. */
  filter(input, where, state) {
    if (where !== this.where) { this.where = where; this.open = false; this.list.panel = null; this.book.up = false; }
    this.watch(state);
    const quiet = { ...input, held: new Set(), pressed: new Set(), clicks: [], downs: [], mouse: { ...input.mouse, down: false } };
    this.state = state;
    if (!where) return input;
    const m = input.mouse;
    this.rise += ((this.open ? 1 : 0) - this.rise) * 0.25;
    this.over = !this.up && m.inside !== false ? this.places().findIndex((p, i) => inside(m, W - TW - this.ext[i], p.y, TW + this.ext[i], p.h)) : -1;
    this.ext = this.ext.map((v, i) => v + ((i === this.over ? EXT : 0) - v) * 0.35);

    if (this.book.up) {
      this.book.update(input);
      return quiet;
    }
    if (this.list.panel) {
      this.list.progress = state.progress;
      this.list.update(input, state, []);
      return quiet;
    }
    if (this.open) {
      this.overButton = BUTTON.findIndex((_, i) => inside(m, ...button(i)));
      if (input.pressed.has('escape')) { this.open = false; sfx('close'); }
      for (const click of input.clicks) {
        const i = BUTTON.findIndex((_, k) => inside(click, ...button(k)));
        if (i < 0 || !this.open || (i === 2 && this.where === 'seat')) continue;
        this.open = false;
        this.rise = 0;
        if (i === 0) this.actions.saves();
        else if (i === 1) this.actions.settings();
        else if (i === 2) this.asked = true;
        else if (i === 3) this.showPlanets();
        else sfx('close');
      }
      return quiet;
    }
    let pressed = input.pressed;
    const clicks = input.clicks.filter(click => {
      const hit = this.places().find(p => inside(click, W - TW - EXT, p.y, TW + EXT, p.h));
      if (!hit) return true;
      if (hit.name === 'MENU') { this.open = true; sfx('open'); }
      else if (hit.name === 'QUESTS') this.asked = true;
      else if (hit.name === 'BADGES') this.book.open();
      else this.showPlanets();
      return false;
    });
    if (this.asked) { // the notepad or the duty board, by the screen's own key
      this.asked = false;
      const key = this.actions.quests(this.where);
      if (key) pressed = new Set([...pressed, key]);
      sfx('select');
    }
    const downs = (input.downs ?? []).filter(d => !this.places().some(p => inside(d, W - TW - EXT, p.y, TW + EXT, p.h)));
    return this.up ? quiet : { ...input, pressed, clicks, downs };
  }

  draw(ctx) {
    if (!this.where) return;
    const planet = this.state.landed && this.where !== 'seat' ? this.state.landed : 'Space';
    const [main, second, trim] = STYLE[planet] ?? STYLE.Space;
    if (this.book.up) this.book.draw(ctx, this.state);
    else if (this.list.panel) {
      ctx.fillStyle = 'rgba(0,0,0,0.43)';
      ctx.fillRect(0, 0, W, H);
      this.list.progress = this.state.progress;
      this.list.draw(ctx, this.state);
    } else if (this.open) this.board(ctx, planet, main, second, trim);
    else this.pennants(ctx, main, second, trim);
    if (this.toast && !this.up) this.announce(ctx);
  }

  announce(ctx) {
    const badge = BADGES[this.toast.i], x = W / 2 - 150, y = 96;
    ctx.fillStyle = '#f3cf62';
    ctx.fillRect(x - 4, y - 4, 308, 72);
    ctx.fillStyle = '#241a30';
    ctx.fillRect(x, y, 300, 64);
    medal(ctx, this.toast.i, x + 8, y + 6, 4, badge.colours ?? STYLE[badge.planet], true);
    drawText(ctx, 'NEW BADGE!', x + 74, y + 12, 2, '#f3cf62');
    drawText(ctx, badge.name, x + 74, y + 38, 1, '#fff');
  }

  pennants(ctx, main, second, trim) {
    const places = this.places();
    places.forEach(({ name, y, h }, i) => {
      const x = Math.round(W - TW - this.ext[i]), w = W - x;
      const c = i === 0 ? main : i === places.length - 1 ? second : mix(main, second);
      const shape = (sx, sy, sw, sh, colour) => { // square against the screen edge, cut to a point on the left
        ctx.fillStyle = colour;
        for (let q = 0; q < sh; q++) {
          const d = q < 8 ? 8 - q : q >= sh - 8 ? q - (sh - 9) : 0;
          ctx.fillRect(sx + d, sy + q, Math.max(0, sw - d), 1);
        }
      };
      shape(x, y, w, h, rgb(dark(c)));
      shape(x + 2, y + 2, w - 2, h - 4, rgb(i === this.over ? light(c) : c));
      ctx.fillStyle = rgb(trim);
      ctx.fillRect(W - 5, y + 4, 2, h - 8);
      const ink = inkOn(c), cx = x + 15, cy = y + 14;
      ctx.fillStyle = ink;
      if (name === 'MENU') for (let k = 0; k < 3; k++) ctx.fillRect(cx - 6, cy - 5 + k * 4, 12, 2);
      else if (name === 'QUESTS') {
        ctx.fillRect(cx - 5, cy - 6, 11, 1); ctx.fillRect(cx - 5, cy + 6, 11, 1); ctx.fillRect(cx - 5, cy - 6, 1, 12); ctx.fillRect(cx + 5, cy - 6, 1, 13);
        ctx.fillRect(cx - 3, cy - 3, 6, 1); ctx.fillRect(cx - 3, cy, 6, 1); ctx.fillRect(cx - 3, cy + 3, 4, 1);
      } else if (name === 'BADGES') {
        ctx.fillRect(cx - 6, cy - 6, 13, 7); ctx.fillRect(cx - 4, cy + 1, 9, 3); ctx.fillRect(cx - 2, cy + 4, 5, 3);
      } else {
        ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(cx - 8, cy + 3); ctx.lineTo(cx + 8, cy - 3); ctx.stroke();
      }
      ctx.save(); // the name, written sideways
      ctx.translate(cx + 4, y + 24);
      ctx.rotate(Math.PI / 2);
      drawText(ctx, name, 0, 0, 1, ink);
      ctx.restore();
    });
  }

  board(ctx, planet, main, second, trim) {
    const drop = (1 - this.rise) * H * 0.7;
    const fill = (x, y, w, h, colour) => { ctx.fillStyle = colour; ctx.fillRect(x, y, w, h); };
    fill(0, 0, W, H, `rgba(0,0,0,${0.43 * this.rise})`);
    const bx = W / 2 - BW / 2, by = Math.round(H / 2 - BH / 2 - 8 + drop);
    for (const px of [bx + 44, bx + BW - 56]) { // the two posts it stands on
      fill(px - 12, by + BH + 34, 36, 8, 'rgba(0,0,0,0.35)');
      fill(px, by + BH - 4, 12, 40, 'rgb(74,48,30)');
      fill(px + 2, by + BH - 4, 4, 40, 'rgb(110,76,46)');
    }
    fill(bx - 6, by - 6, BW + 12, BH + 12, rgb(dark(second)));
    fill(bx, by, BW, BH, rgb(second));
    fill(bx + 6, by + 6, BW - 12, BH - 12, rgb(dark(main)));
    for (let y = by + 24; y < by + BH - 8; y += 22) fill(bx + 6, y, BW - 12, 2, 'rgba(0,0,0,0.2)');
    fill(bx + 10, by + 10, BW - 20, 72, rgb(main));
    fill(bx + 10, by + 80, BW - 20, 2, rgb(trim));
    const ink = inkOn(main), tx = bx + 86, space = planet === 'Space';
    if (!space) ctx.drawImage(globe(planet), bx + 18, by + 18, 56, 56);
    else for (let k = 0; k < 14; k++) fill(bx + 20 + (k * 37) % 52, by + 20 + (k * 23) % 52, 2, 2, rgb(trim));
    drawText(ctx, planet.toUpperCase(), tx, by + 20, 3, ink);
    drawText(ctx, space ? 'BETWEEN THE WORLDS' : `${label(planet)}${isDone(this.state.progress, planet) ? '  -  DONE' : ''}`, tx, by + 46, 1, ink);
    if (!space) drawText(ctx, blurb(planet), tx, by + 60, 1, ink);
    for (let k = 0; k < 4; k++) fill(bx + (k % 2 ? BW - 5 : 1), by + (k < 2 ? 1 : BH - 5), 4, 4, rgb(trim));
    BUTTON.forEach((text, i) => {
      const [x, ry, w, h] = button(i), y = Math.round(ry + drop);
      const c = i === this.overButton ? light(main) : mix(main, second);
      fill(x, y, w, h, rgb(dark(c)));
      fill(x + 2, y + 2, w - 4, h - 6, rgb(c));
      if (i === this.overButton) { ctx.strokeStyle = rgb(trim); ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); }
      const name = i === 2 && this.where !== 'seat' ? (this.where === 'planet' ? 'QUESTS: NOTEPAD' : 'QUESTS') : text;
      drawText(ctx, name, x + Math.trunc((w - textWidth(name, 2)) / 2), y + 9, 2, i === 2 && this.where === 'seat' ? 'rgb(140,140,150)' : inkOn(c));
    });
  }
}
