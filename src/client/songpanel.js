// The SOUNDTRACKS tab of admin (hover) mode: K opens a list of every song in the game, each by its title; click one to
// hear it now (it plays until you click STOP or another one), up and down or the wheel scroll. A star marks the pieces
// that were written by hand (pieces.js). It takes the K key and its own clicks; the game's music follows `playing`.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { drawText, textWidth } from './pixeltext.js';
import { inRect } from './widgets.js';
import { songTitle } from './songcard.js';
import { PIECES } from './pieces.js';
import { sfx } from './audio.js';

const NAMES = ['title', 'space', 'primer', 'victory', 'primer_boss', 'horizon', 'puppet', 'tune_road', 'tune_breeze', 'tune_neon', 'ambient_ionosphere', 'atmospheric_piano', 'circuitra', 'circuitra_online', 'corona_bloodstream', 'corona_bruise', 'corona_muscle', 'corona_scar', 'corona_veinride', 'corona_veins', 'corridor_veil', 'doodlum', 'doodlum_canyon', 'doodlum_gallery', 'doodlum_hills', 'doodlum_ink', 'doodlum_marsh', 'doodlum_origami', 'doodlum_splatter', 'empyrean_dawn', 'flesheng', 'flesheng_boss', 'flesheng_fields', 'flesheng_groves', 'flesheng_shore', 'flesheng_village', 'gambit', 'gambit_cathedral', 'gambit_court', 'gambit_duel', 'gambit_gardens', 'gambit_great', 'gambit_wastes', 'hollowhall', 'hollowhall_lit', 'hollowhall_manor', 'hollowhall_torch', 'lethe', 'mellow_atmosphere', 'midden_flaking', 'midden_lackluster', 'midden_overcome', 'midden_shifting', 'mysteric_milkyway', 'null', 'null_city', 'null_home', 'null_ruins', 'osseon_acidsea', 'osseon_boss', 'osseon_dunes', 'osseon_eastbone', 'osseon_gloamhold', 'osseon_marrowgate', 'osseon_plains', 'osseon_shore', 'osseon_soulreach', 'osseon_soulsand', 'pause_boss', 'rogue_planet', 'SunlightsCanvas', 'tempus_desert', 'tempus_frozen', 'tempus_time', 'tesseron', 'tesseron_amber', 'tesseron_coral', 'tesseron_far', 'tesseron_frost', 'tesseron_lime', 'tesseron_prism', 'tesseron_rose', 'tesseron_sky', 'tesseron_violet', 'tesseron_warden', 'vigil', 'vigil_crystal', 'vigil_iris', 'vigil_lake', 'vigil_storm', 'ysmere', 'ysmere_tower'];

const FIGHT = /(boss|warden|duel|storm|puppet)/; // the songs that are for a fight
const PANEL = { x: 60, y: 44, w: W - 120, h: H - 70 };
const COLS = 3, ROW = 20;
const BODY = { x: PANEL.x + 12, y: PANEL.y + 40, w: PANEL.w - 24, h: PANEL.h - 52 };
const COLW = Math.floor(BODY.w / COLS);
const STOP = { x: PANEL.x + PANEL.w - 150, y: PANEL.y + 8, w: 64, h: 22 }, CLOSE = { x: PANEL.x + PANEL.w - 76, y: PANEL.y + 8, w: 64, h: 22 };
const PER_PAGE = Math.floor(BODY.h / ROW) * COLS;

export class SongPanel {
  constructor() { this.open = false; this.page = 0; this.playing = null; this.mouse = { x: 0, y: 0 }; }

  cell(i) { const k = i - this.page * PER_PAGE, rows = Math.floor(BODY.h / ROW); return { x: BODY.x + Math.floor(k / rows) * COLW, y: BODY.y + (k % rows) * ROW, w: COLW - 8, h: ROW - 2 }; }

  /** Takes K, the wheel's keys and its clicks while hover mode is on. */
  update(input, hoverOn) {
    if (!hoverOn) { this.open = false; this.playing = null; return input; }
    const { pressed, clicks } = input;
    if (pressed.has('k')) { this.open = !this.open; sfx('open', 60); }
    this.mouse = input.mouse ?? this.mouse;
    if (!this.open) return input;
    const pages = Math.ceil(NAMES.length / PER_PAGE);
    if (pressed.has('escape') || clicks.some(c => inRect(c, CLOSE))) this.open = false;
    else if (clicks.some(c => inRect(c, STOP))) { this.playing = null; sfx('select', 60); }
    else {
      if (pressed.has('arrowright') || pressed.has('arrowdown')) this.page = Math.min(pages - 1, this.page + 1);
      if (pressed.has('arrowleft') || pressed.has('arrowup')) this.page = Math.max(0, this.page - 1);
      const start = this.page * PER_PAGE;
      NAMES.slice(start, start + PER_PAGE).forEach((name, k) => {
        if (clicks.some(c => inRect(c, this.cell(start + k)))) { this.playing = name; sfx('select', 60); }
      });
    }
    const mine = new Set(['k', 'escape', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown']);
    const keep = c => !inRect(c, PANEL);
    return { ...input, held: new Set([...input.held].filter(x => !mine.has(x))), pressed: new Set([...pressed].filter(x => !mine.has(x))), clicks: clicks.filter(keep), downs: input.downs.filter(keep) };
  }

  draw(ctx, hoverOn) {
    if (!hoverOn) return;
    if (!this.open) { drawText(ctx, 'K: SOUNDTRACKS', 12, H - 14, 1, 'rgb(150,170,230)'); return; }
    const pages = Math.ceil(NAMES.length / PER_PAGE);
    ctx.fillStyle = 'rgba(8,10,20,0.96)';
    ctx.fillRect(PANEL.x, PANEL.y, PANEL.w, PANEL.h);
    ctx.strokeStyle = 'rgb(150,170,230)';
    ctx.strokeRect(PANEL.x + 0.5, PANEL.y + 0.5, PANEL.w - 1, PANEL.h - 1);
    drawText(ctx, 'SOUNDTRACKS', PANEL.x + 12, PANEL.y + 10, 2, '#fff');
    drawText(ctx, `PAGE ${this.page + 1}/${pages}  ARROWS TURN  CLICK PLAYS  * WRITTEN BY HAND  RED = BOSS FIGHT`, PANEL.x + 190, PANEL.y + 15, 1, 'rgb(170,176,200)');
    for (const [r, t] of [[STOP, 'STOP'], [CLOSE, 'CLOSE']]) {
      ctx.fillStyle = 'rgb(48,56,100)';
      ctx.fillRect(r.x, r.y, r.w, r.h);
      drawText(ctx, t, r.x + (r.w - textWidth(t, 1)) / 2, r.y + 8, 1, '#fff');
    }
    const start = this.page * PER_PAGE;
    NAMES.slice(start, start + PER_PAGE).forEach((name, k) => {
      const r = this.cell(start + k), on = this.playing === name, over = inRect(this.mouse, r);
      const fight = FIGHT.test(name);
      ctx.fillStyle = on ? 'rgb(70,110,70)' : fight ? (over ? 'rgb(96,34,44)' : 'rgb(58,20,30)') : over ? 'rgb(40,48,84)' : 'rgb(20,24,42)';
      ctx.fillRect(r.x, r.y, r.w, r.h);
      const title = `${PIECES[name] ? '* ' : ''}${songTitle(name)}`.toUpperCase();
      drawText(ctx, title.length > 30 ? `${title.slice(0, 29)}.` : title, r.x + 6, r.y + 6, 1, PIECES[name] ? 'rgb(255,220,120)' : '#fff');
      if (fight) {
        const tw = textWidth('BOSS', 1) + 8;
        ctx.fillStyle = 'rgb(200,40,56)';
        ctx.fillRect(r.x + r.w - tw - 4, r.y + 3, tw, r.h - 6);
        ctx.fillStyle = 'rgb(255,130,130)';
        ctx.fillRect(r.x + r.w - tw - 4, r.y + 3, tw, 1);
        drawText(ctx, 'BOSS', r.x + r.w - tw, r.y + 6, 1, '#fff');
      }
    });
  }
}


