// The SAVE AND LOAD menu (SaveGame.Menu) and the SETTINGS panel (Settings.Panel), over whatever is on screen.

import { VIEW_W, VIEW_H } from '../sim/space.js';
import { helperOf, tamedBy } from '../sim/helpers.js';
import { drawText, textWidth } from './pixeltext.js';
import { sfx, refreshVolume, bossSong } from './audio.js';
import { ownSong } from './bossmusic.js';
import { pixelButton } from './buttons.js';

/** The browser's own file box, to choose a song. */
function chooseSong() {
  const picker = Object.assign(document.createElement('input'), { type: 'file', accept: 'audio/*,video/*' });
  picker.onchange = () => picker.files[0] && bossSong(picker.files[0]).catch(() => alert('That file has no sound this browser can play.'));
  picker.click();
}
import { prefs, savePrefs } from './prefs.js';
import { ACTIONS, keyName, listen, listening } from './binds.js';
import { AUTO_NAME } from '../sim/autoplay.js';

const MODE_SHORT = ['OFF', 'ASSIST', 'COWORK', 'HEAVY', 'SPECTATE'];
const turn = (n, count, d) => (n + (d || 1) + count) % count;
import * as S from './saves.js';
import { askPass, closePass, passOpen } from './passbox.js';

const inside = (x, y, [bx, by, bw, bh]) => x >= bx && y >= by && x < bx + bw && y < by + bh;
const fill = (ctx, [x, y, w, h], colour) => { ctx.fillStyle = colour; ctx.fillRect(x, y, w, h); };
const middle = (ctx, text, cx, y, scale, colour) => drawText(ctx, text, Math.round(cx - textWidth(text, scale) / 2), y, scale, colour);

const SAVE_BOX = [VIEW_W / 2 - 210, VIEW_H / 2 - 191, 420, 382];
const SLOT_NAME = { auto: 'AUTO', auto_previous: 'OLDER', file: 'FILE' };
const nameOf = slot => SLOT_NAME[slot] ?? `SLOT ${slot}`;
const isAuto = slot => slot.startsWith('auto'); // written for you, with no SAVE button
const SET_BOX = [VIEW_W / 2 - 230, VIEW_H / 2 - 230, 460, 460];
const LIST = [SET_BOX[0] + 12, SET_BOX[1] + 54, 410, 374]; // the part that scrolls
const ROW = 36;

// ESC in the middle of a game: [what it says, colour, what it does]
const PAUSE_BOX = [VIEW_W / 2 - 170, VIEW_H / 2 - 165, 340, 330];
const PAUSE = [
  ['RESUME', 'green', menus => menus.close()],
  ['SETTINGS', 'blue', menus => menus.show('settings')],
  ['SAVE AND LOAD', 'blue', menus => menus.show('save')],
  ['FULL SCREEN', 'teal', () => fullScreen()],
  ['QUIT TO TITLE', 'red', menus => menus.quit()],
];
const pauseButton = i => [PAUSE_BOX[0] + 40, PAUSE_BOX[1] + 68 + i * 46, 260, 34];
function fullScreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(() => {});
}

const onOff = key => [() => (prefs[key] ? 'ON' : 'OFF'), () => { prefs[key] = !prefs[key]; }];
const volume = key => [() => `${prefs[key]}%`, d => { prefs[key] = Math.max(0, Math.min(100, prefs[key] + 10 * d)); }];

/** Everything in the settings, top to bottom, for where you are: headings, buttons and things to adjust. */
function rows(game) {
  const state = game.current(), title = game.atTitle(), list = [];
  const head = name => list.push({ head: name });
  const press = (name, run, tone) => list.push({ name, run, tone });
  const set = (name, value, change, step) => list.push({ name, value, change, step });
  if (title) { // what used to crowd the title screen
    head('YOUR GAME');
    press('SAVE AND LOAD', menus => menus.show('save'), 'green');
    press('NEW GAME', menus => menus.newGame(), 'red');
    press('AVATAR', menus => { menus.close(); game.avatar(); });
    press('MULTIPLAYER', menus => { menus.close(); game.multiplayer(); });
    press('WHAT IS NEW', menus => { menus.close(); game.updates(); }, 'teal');
  }
  head('GAMEPLAY');
  if (!title) press('SAVE AND LOAD', menus => menus.show('save'), 'green');
  set('AUTOSAVE', ...onOff('autosave'));
  set('SKIP TUTORIAL', ...onOff('skipTutorial'));
  set('PLAY TIMER', ...onOff('clock')); // how long you have been playing, in real time (CRAB shows it too)
  if (state && tamedBy(state).length) { // only those you have tamed can be chosen
    set('HELPER', () => helperOf(state).name, d => {
      const ids = [...tamedBy(state), 'none'], at = Math.max(0, ids.indexOf(state.companion ?? 'none'));
      state.companion = ids[turn(at, ids.length, d)];
      if (state.companion !== 'none' && !prefs.botMode) prefs.botMode = 2;
    });
  }
  set('HELPER MODE', () => MODE_SHORT[prefs.botMode], d => { prefs.botMode = turn(prefs.botMode, MODE_SHORT.length, d); });
  if (prefs.botMode === 4) set('SPECTATE SPEED', () => AUTO_NAME[prefs.botSpeed], d => { prefs.botSpeed = turn(prefs.botSpeed - 1, AUTO_NAME.length - 1, d) + 1; });
  head('CONTROLS');
  for (const [id, name] of ACTIONS) set(name, () => (listening() === id ? 'PRESS...' : keyName(id)), () => listen(id));
  head('SOUND AND PICTURE');
  press('FULL SCREEN', () => fullScreen(), 'teal');
  set('MUSIC', ...onOff('music'));
  set('SCORE', () => (prefs.classic ? 'CLASSIC' : 'NEW'), () => { prefs.classic = !prefs.classic; }); // the new music, or the old recordings
  set('MUSIC VOLUME', ...volume('musicVolume'), true);
  set('SOUND VOLUME', ...volume('sfxVolume'), true);
  set('SONG NAMES', ...onOff('names'));
  set('SHADOWS', ...onOff('shadows'));
  // + chooses a file of yours for the last boss fight; - goes back to the built-in song
  set('BOSS SONG', () => (ownSong() ? 'YOURS' : 'IMPORT'), d => (d < 0 ? bossSong(null) : chooseSong()));
  return list;
}

const furthest = list => Math.max(0, list.length * ROW - LIST[3]);
export class Menus {
  /** `game` has current() (the state to save, or null in a lobby), open(state) to play a loaded one, atTitle(), and
   *  newGame(), avatar(), multiplayer() and updates() for the title screen's own entries. */
  constructor(game) {
    this.game = game;
    this.panel = null; // 'save' or 'settings'
    this.note = '';
    this.noteT = 0;
    this.confirm = null;
    this.scrolled = 0;
    this.mouse = { x: -1, y: -1 };
    window.addEventListener('wheel', e => { if (this.panel === 'settings') this.scroll(Math.sign(e.deltaY) * ROW); }, { passive: true });
  }

  scroll(by) {
    this.scrolled = Math.max(0, Math.min(furthest(rows(this.game)), this.scrolled + by));
  }

  newGame() {
    if (this.confirm !== 'new') { this.confirm = 'new'; sfx('blip'); return; }
    this.close();
    this.game.newGame();
  }

  get up() { return this.panel !== null; }

  quit() { // asks twice, so a slip does not throw you out
    if (this.confirm !== 'quit') { this.confirm = 'quit'; sfx('blip'); return; }
    this.close();
    this.game.quit();
  }

  show(panel) {
    this.panel = panel;
    this.scrolled = 0;
    this.note = '';
    this.confirm = null;
    sfx('open');
  }

  close() {
    closePass();
    this.panel = null;
    sfx('close');
  }

  say(text) {
    this.note = text;
    this.noteT = 150;
    this.confirm = null;
  }

  button(row, k) { // k 0 SAVE, 1 LOAD
    return [SAVE_BOX[0] + SAVE_BOX[2] - 150 + k * 72, SAVE_BOX[1] + 62 + row * 52 + 10, 64, 26];
  }

  update(input) {
    if (this.noteT > 0 && --this.noteT === 0) this.note = '';
    if (passOpen()) return; // the password box has the keys and clicks
    if (input.pressed.has('f5')) return this.panel ? this.close() : this.show('save');
    if (!this.panel) return;
    if (input.pressed.has('escape')) return this.close();
    this.mouse = input.mouse;
    if (this.panel === 'settings') {
      if (input.pressed.has('arrowdown') || input.pressed.has('s')) this.scroll(ROW);
      if (input.pressed.has('arrowup') || input.pressed.has('w')) this.scroll(-ROW);
    }
    for (const { x, y } of input.clicks) {
      if (this.panel === 'save') this.saveClick(x, y);
      else if (this.panel === 'settings') this.settingsClick(x, y);
      else if (this.panel === 'pause') {
        const hit = PAUSE.findIndex((_, i) => inside(x, y, pauseButton(i)));
        if (hit >= 0) { sfx('select'); PAUSE[hit][2](this); }
      }
    }
  }

  saveClick(x, y) {
    const [bx, by, w, h] = SAVE_BOX;
    if (inside(x, y, [bx + w - 34, by + 12, 22, 22])) return this.close();
    if (inside(x, y, [bx + w / 2 - 60, by + h - 52, 120, 24])) return this.show('settings');
    [...S.SLOTS, 'file'].forEach((slot, i) => {
      for (let k = 0; k < 2; k++) {
        if ((isAuto(slot) && k === 0) || !inside(x, y, this.button(i, k)) || this.panel !== 'save') continue;
        if (k === 0) this.saveTo(slot);
        else this.loadFrom(slot);
      }
    });
  }

  /** The game to save, or null after saying why not. */
  savable() {
    const state = this.game.current();
    const why = state ? S.cannotSave(state) : 'NOT IN A LOBBY AS A GUEST.';
    if (why) { this.say(why); sfx('deny'); return null; }
    return state;
  }

  saveTo(slot) {
    if (!this.savable()) return;
    if (slot === 'file') {
      S.download(this.game.current());
      this.say('SAVE FILE MADE: LOOK IN YOUR DOWNLOADS.');
      sfx('craft');
      return;
    }
    const old = S.info(slot)?.lock;
    askPass({
      title: old ? `SLOT ${slot} PASSWORD, TO SAVE OVER IT` : `MAKE A PASSWORD FOR SLOT ${slot}`,
      twice: !old,
      erase: old ? () => { S.erase(slot); this.say(`SLOT ${slot} ERASED.`); } : undefined,
      submit: pass => {
        if (old && !S.opens(old, pass)) { sfx('deny'); return 'Wrong password.'; }
        const state = this.savable();
        if (!state) return null;
        if (S.write(slot, state, old ?? S.lockFor(pass))) { this.say(`SAVED IN SLOT ${slot}.`); sfx('craft'); }
        else { this.say('COULD NOT SAVE.'); sfx('deny'); }
        return null;
      },
    });
  }

  /** Plays a loaded state, if one may be played just now. */
  play(state) {
    if (this.game.open(state)) return this.close();
    this.say('LEAVE THE LOBBY TO LOAD.');
    sfx('deny');
  }

  loadFrom(slot) {
    if (slot === 'file') {
      S.chooseFile(state => {
        if (state) this.play(state);
        else { this.say('THAT IS NOT AN UNMAPPED SAVE FILE.'); sfx('deny'); }
      });
      return;
    }
    const saved = S.info(slot);
    if (!saved) { this.say('THAT SLOT IS EMPTY.'); sfx('deny'); return; }
    if (!saved.lock) { // the autosave, or a slot saved before there were passwords
      if (this.confirm !== slot) { this.confirm = slot; sfx('blip'); } else this.play(S.load(slot));
      return;
    }
    askPass({
      title: `SLOT ${slot} PASSWORD`,
      erase: () => { S.erase(slot); this.say(`SLOT ${slot} ERASED.`); },
      submit: pass => {
        if (!S.opens(saved.lock, pass)) { sfx('deny'); return 'Wrong password.'; }
        this.play(S.load(slot));
        return null;
      },
    });
  }
  settingsClick(x, y) {
    const [bx, by, w, h] = SET_BOX, [lx, ly, lw, lh] = LIST;
    if (inside(x, y, [bx + w - 34, by + 12, 22, 22])) return this.close();
    if (inside(x, y, [lx + lw + 6, ly, 22, 22])) return this.scroll(-ROW * 3);
    if (inside(x, y, [lx + lw + 6, ly + lh - 22, 22, 22])) return this.scroll(ROW * 3);
    if (!inside(x, y, LIST)) return;
    const row = rows(this.game)[Math.floor((y - ly + this.scrolled) / ROW)];
    if (!row || row.head) return;
    if (row.run) { sfx('select'); return row.run(this); }
    const rx = x - lx;
    const d = inside(rx, 0, [226, -1, 30, 2]) ? -1 : inside(rx, 0, [368, -1, 30, 2]) ? 1 : !row.step && rx >= 258 && rx < 366 ? 1 : 0;
    if (!d) return;
    row.change(d);
    savePrefs();
    refreshVolume();
    sfx('select');
  }

  drawSettings(ctx) {
    const [bx, by, w, h] = SET_BOX, [lx, ly, lw, lh] = LIST, list = rows(this.game), { x: mx, y: my } = this.mouse;
    this.scrolled = Math.min(this.scrolled, furthest(list));
    const over = rect => my >= ly && my < ly + lh && inside(mx, my, rect);
    ctx.save();
    ctx.beginPath();
    ctx.rect(lx - 4, ly, lw + 8, lh);
    ctx.clip();
    list.forEach((row, i) => {
      const y = ly + i * ROW - this.scrolled;
      if (y < ly - ROW || y > ly + lh) return;
      if (row.head) {
        drawText(ctx, row.head, lx + 4, y + 14, 2, 'rgb(255,224,130)');
        fill(ctx, [lx + 4, y + 31, lw - 8, 2], 'rgb(90,84,140)');
      } else if (row.run) {
        const rect = [lx + 40, y + 5, lw - 80, 28];
        pixelButton(ctx, rect, row.name === 'NEW GAME' && this.confirm === 'new' ? 'CLICK AGAIN TO START OVER' : row.name, { tone: row.tone ?? 'blue', over: over(rect) });
      } else {
        fill(ctx, [lx, y + 3, lw, 30], 'rgb(30,28,54)');
        drawText(ctx, row.name, lx + 10, y + 11, 2, 'rgb(200,204,240)');
        for (const [x, sign] of [[226, '-'], [368, '+']]) pixelButton(ctx, [lx + x, y + 6, 30, 24], sign, { over: over([lx + x, y + 6, 30, 24]) });
        middle(ctx, row.value(), lx + 312, y + 11, 2, 'rgb(255,224,130)');
      }
    });
    ctx.restore();
    // the scroll bar
    const most = furthest(list), track = lh - 56, bar = Math.max(30, Math.round(track * lh / (list.length * ROW)));
    if (!most) return;
    pixelButton(ctx, [lx + lw + 6, ly, 22, 22], '^', { tone: this.scrolled ? 'blue' : 'grey' });
    pixelButton(ctx, [lx + lw + 6, ly + lh - 22, 22, 22], 'V', { tone: this.scrolled < most ? 'blue' : 'grey' });
    fill(ctx, [lx + lw + 12, ly + 28, 10, track], 'rgb(30,28,54)');
    fill(ctx, [lx + lw + 12, ly + 28 + Math.round((track - bar) * Math.min(1, this.scrolled / most)), 10, bar], 'rgb(143,162,240)');
  }

  drawPause(ctx) {
    const [bx, by, w, h] = PAUSE_BOX, { x, y } = this.mouse;
    fill(ctx, [bx, by, w, h], 'rgba(12,10,24,0.97)');
    for (const r of [[bx, by, w, 3], [bx, by + h - 3, w, 3], [bx, by, 3, h], [bx + w - 3, by, 3, h]]) fill(ctx, r, 'rgb(120,140,255)');
    middle(ctx, 'PAUSED', bx + w / 2, by + 24, 4, 'rgb(255,224,130)');
    PAUSE.forEach(([name, tone], i) => {
      const rect = pauseButton(i);
      pixelButton(ctx, rect, tone === 'red' && this.confirm === 'quit' ? 'CLICK AGAIN TO QUIT' : name, { tone, over: inside(x, y, rect) });
    });
    middle(ctx, 'ESC RESUMES', bx + w / 2, by + h - 20, 1, 'rgb(150,150,190)');
  }

  draw(ctx) {
    if (!this.panel) return;
    fill(ctx, [0, 0, VIEW_W, VIEW_H], 'rgba(0,0,0,0.5)');
    if (this.panel === 'pause') return this.drawPause(ctx);
    const save = this.panel === 'save', [bx, by, w, h] = save ? SAVE_BOX : SET_BOX;
    fill(ctx, [bx, by, w, h], save ? 'rgba(10,8,14,0.96)' : 'rgba(12,10,24,0.97)');
    const edge = save ? 'rgb(176,132,88)' : 'rgb(120,140,255)';
    for (const r of [[bx, by, w, 3], [bx, by + h - 3, w, 3], [bx, by, 3, h], [bx + w - 3, by, 3, h]]) fill(ctx, r, edge);
    drawText(ctx, save ? 'SAVE  AND  LOAD' : 'SETTINGS', bx + 16, by + 16, 3, 'rgb(236,230,208)');
    fill(ctx, [bx + w - 34, by + 12, 22, 22], 'rgb(150,50,70)');
    drawText(ctx, 'X', bx + w - 27, by + 19, 2, '#fff');
    if (!save) {
      this.drawSettings(ctx);
      middle(ctx, 'SCROLL FOR MORE     ESC CLOSES', bx + w / 2, by + h - 18, 1, 'rgb(150,150,190)');
      return;
    }
    const state = this.game.current(), why = state ? S.cannotSave(state) : 'NOT IN A LOBBY AS A GUEST.';
    [...S.SLOTS, 'file'].forEach((slot, i) => {
      const y = by + 62 + i * 52, file = slot === 'file', saved = file ? null : S.info(slot);
      fill(ctx, [bx + 12, y, w - 24, 46], 'rgb(34,28,30)');
      drawText(ctx, nameOf(slot), bx + 22, y + 8, 2, isAuto(slot) ? 'rgb(150,226,255)' : file ? 'rgb(160,240,170)' : 'rgb(255,232,140)');
      const when = saved && new Date(saved.when).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
      drawText(ctx, file ? 'KEEP IT, OR CARRY IT ELSEWHERE' : saved ? `${saved.where}   ${when}`.toUpperCase() : 'EMPTY', bx + 22, y + 30, 1, 'rgb(200,194,180)');
      for (let k = 0; k < 2; k++) {
        if (isAuto(slot) && k === 0) continue;
        const b = this.button(i, k), ok = k === 0 ? !why : file || !!saved;
        fill(ctx, b, '#000');
        fill(ctx, [b[0] + 2, b[1] + 2, b[2] - 4, b[3] - 4], ok ? (k === 0 ? 'rgb(90,150,80)' : 'rgb(70,120,170)') : 'rgb(70,64,60)');
        middle(ctx, k === 0 ? 'SAVE' : 'LOAD', b[0] + b[2] / 2, b[1] + 6, 2, ok ? '#fff' : 'rgb(140,130,124)');
      }
    });
    fill(ctx, [bx + w / 2 - 60, by + h - 52, 120, 24], 'rgb(80,96,200)');
    middle(ctx, 'SETTINGS', bx + w / 2, by + h - 47, 2, '#fff');
    const n = this.confirm ? `LOAD ${nameOf(this.confirm)}? CLICK LOAD AGAIN` : this.note || (why && state?.phase !== 'lobby' ? `SAVING: ${why}` : 'F5 OR ESC TO CLOSE');
    middle(ctx, n, bx + w / 2, by + h - 20, 1, 'rgb(255,200,120)');
  }
}