// Everything written over the deck (ShipHud.java): the side panel, the prompt bar and the status board.

import { VIEW_W, VIEW_H } from '../sim/space.js';
import * as D from '../sim/deck.js';
import * as S from '../sim/shipsim.js';
import { OUTFITS } from '../sim/crew.js';
import { rgb, wrap } from './g.js';
import { textWidth } from './pixeltext.js';
import { cellMiddle } from '../sim/shipsim.js';

export const SIDE = 190;
export const TABS = ['SYSTEMS', 'DECK PLAN', 'DUTY LOG', 'UPGRADES'];
const GAUGE = ['FUEL', 'OXYGEN', 'POWER', 'HULL', 'SHIELD', 'HEALTH', 'WATER', 'FILTER', 'COOLANT', 'HEAT'];
const SECTION = ['HULL AND FLIGHT', 'POWER', 'LIFE'];
const IN_SECTION = [[3, 4, 0], [2, 9, 8], [1, 6, 7, 5]];
const ACCENT = [rgb(110, 170, 240), rgb(240, 170, 70), rgb(110, 210, 130)];
const GOLD = rgb(255, 214, 90), PALE = rgb(224, 227, 229), DIM = rgb(150, 156, 166);

function value(state, k) {
  const s = state.systems, a = state.aboard;
  const v = [s.fuel, s.oxygen, s.power, s.hull, s.shield, s.crewHealth, a.water, a.filter, a.coolant, a.heat][k];
  return Math.max(0, Math.min(100, Math.round(v)));
}

function colour(state, k, clock) {
  const v = value(state, k);
  const bad = k === 9 ? v >= 80 : v < 25, warn = k === 9 ? v >= 65 : v < 50;
  if (bad) return Math.trunc(clock / 15) % 2 === 0 ? rgb(255, 90, 70) : rgb(180, 50, 40);
  return warn ? rgb(240, 190, 80) : rgb(110, 210, 150);
}

function heading(g, text, y, accent) {
  g.color(44, 46, 54); g.fill(4, y, SIDE - 8, 14);
  g.color(accent); g.fill(4, y, 4, 14);
  g.text(text, 14, y + 4, 1, '#fff');
  return y + 18;
}

/** The side panel. `tracked` is the duty-log place the arrow follows, or -1. */
export function sidePanel(g, state, clock, hall, room, alerts, tracked, code) {
  const a = state.aboard, sys = state.systems;
  g.color(18, 18, 22); g.fill(0, 0, SIDE, VIEW_H);
  g.color(220, 220, 220); g.fill(SIDE - 2, 0, 2, VIEW_H);
  g.text(hall, 10, 8, 1, DIM);
  g.text(room, 10, 20, textWidth(room, 2) <= SIDE - 16 ? 2 : 1, '#fff');
  let y = 40;
  SECTION.forEach((name, s) => {
    y = heading(g, name, y, ACCENT[s]);
    for (const k of IN_SECTION[s]) {
      g.text(GAUGE[k], 10, y + 2, 1, PALE);
      g.color(46, 50, 60); g.fill(70, y, 86, 11);
      g.color(colour(state, k, clock)); g.fill(72, y + 2, Math.trunc(82 * value(state, k) / 100), 7);
      const n = String(value(state, k));
      g.text(n, SIDE - 8 - textWidth(n, 1), y + 2, 1, colour(state, k, clock));
      y += 15;
    }
    y += 3;
  });

  y = heading(g, 'STORES', y, GOLD);
  g.text(`CRATES ${sys.supplyCrates}/8`, 10, y, 1, PALE);
  g.text(`PARTS ${a.parts}`, 108, y, 1, GOLD);
  g.text(`FOOD ${a.food}`, 10, y + 13, 1, PALE);
  if (a.meal > 0) g.text(`WELL FED ${a.meal}`, 80, y + 13, 1, rgb(150, 240, 160));
  g.text(`REACTOR ${a.reactor === 0 ? 'OFF' : a.reactor === 1 ? 'LOW' : 'HIGH'}`, 10, y + 26, 1, DIM);
  g.text(`PUMP ${a.pumpOn ? 'ON' : 'OFF'}`, 108, y + 26, 1, DIM);
  g.text(`GREEN ${sys.greenhouseOn ? 'ON' : 'OFF'}`, 10, y + 39, 1, DIM);
  g.text(`AUTO ${a.navAssist ? 'ON' : 'OFF'}`, 108, y + 39, 1, DIM);
  y += 55;

  const calm = alerts.length === 0;
  y = heading(g, calm ? 'ALERTS: NONE' : `ALERTS: ${alerts.length}`, y, calm ? rgb(110, 210, 150) : rgb(255, 90, 70));
  for (const alert of alerts.slice(0, 3)) {
    for (const line of wrap(alert, SIDE - 18)) {
      g.text(line, 10, y, 1, rgb(255, 140, 110));
      y += 11;
    }
  }
  y += 4;

  y = heading(g, 'DUTY LOG   F: FOLLOW', y, GOLD);
  if (S.jobCount(a) === 0) g.text('NOTHING TO DO. NICE.', 10, y, 1, DIM);
  a.job.forEach((job, i) => {
    if (job === 0) return;
    const kind = job - 1;
    if (i === tracked) { g.color(70, 60, 26); g.fill(4, y - 3, SIDE - 8, 25); }
    g.text(S.JOB[kind], 10, y, 1, i === tracked ? GOLD : PALE);
    g.text(`${D.whereIs(S.JOB_AT[kind])}  +${S.JOB_PAY[kind]}`, 10, y + 11, 1, DIM);
    if (state.progress.done.includes('Primer') && !state.school) { // how long before it turns into trouble
      const left = Math.max(0, Math.ceil(S.DUTY_LIMIT - (a.jobAge?.[i] ?? 0))), time = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
      g.text(time, SIDE - 8 - textWidth(time), y + 11, 1, left <= S.URGENT ? rgb(255, 90, 70) : DIM);
    }
    y += 27;
  });
  if (code) g.text(`LOBBY ${code}`, 10, VIEW_H - 28, 1, GOLD);
  g.text('TAB: STATUS BOARD', 10, VIEW_H - 14, 1, DIM);
}

/** The little tab on the panel's edge that tucks it away and brings it back. */
export const sideTabRect = shown => ({ x: shown ? SIDE : 0, y: VIEW_H / 2 - 46, w: 20, h: 92 });
export function sideTab(g, shown, alerts) {
  const r = sideTabRect(shown);
  g.color(18, 18, 22); g.fill(r.x, r.y, r.w, r.h);
  g.color(220, 220, 220); g.fill(r.x + r.w - 2, r.y, 2, r.h); g.fill(r.x, r.y, r.w, 2); g.fill(r.x, r.y + r.h - 2, r.w, 2);
  const warn = !shown && alerts.length > 0;
  [...(shown ? 'HIDE' : 'SHIP')].forEach((letter, i) => g.text(letter, r.x + 5, r.y + 14 + i * 14, 1, warn ? rgb(255, 120, 100) : '#fff'));
  g.text('Q', r.x + 5, r.y + 76, 1, GOLD);
}

/** The bar along the bottom of the deck: what E would do now, and what last happened. */
export function prompt(g, text, notice) {
  const x = SIDE + 8, w = VIEW_W - SIDE - 190, y = VIEW_H - 66;
  g.color(14, 14, 14, 230); g.fill(x, y, w, 58);
  g.color(91, 106, 116); g.rect(x, y, w - 1, 57);
  g.text(text, x + 10, y + 8, textWidth(text, 2) <= w - 16 ? 2 : 1, rgb(194, 235, 208));
  let line = y + 30;
  for (const s of wrap(notice, w - 20)) {
    g.text(s, x + 10, line, 1, PALE);
    line += 12;
    if (line > y + 46) break;
  }
}

/** The deck drawn small: red where something is wrong, gold for the pilot seat, a dot for everyone aboard. */
export function plan(g, state, me, x, y, scale, clock) {
  const a = state.aboard, deck = D.deckLayout(a.layout);
  const at = (v) => Math.trunc(v / scale);
  g.color(14, 14, 14, 230); g.fill(x - 4, y - 4, at(D.MAP_W) + 8, at(D.MAP_H) + 8);
  g.color(130, 130, 130);
  for (const r of deck.walled) g.fill(x + at(r.x), y + at(r.y), at(r.w), at(r.h));
  g.color(236, 198, 96);
  for (const d of deck.doors) g.fill(x + at(d.x + d.w / 2) - 1, y + at(d.y + d.h / 2) - 1, 3, 3);
  for (let i = 0; i < 10; i++) {
    const r = deck.rooms[i];
    if (a.fault[i] === S.NONE) g.color(205, 205, 205);
    else g.color(...(Math.trunc(clock / 15) % 2 === 0 ? [255, 80, 60] : [140, 40, 30]));
    g.fill(x + at(r.x), y + at(r.y), at(r.w), at(r.h));
  }
  g.color(110, 255, 170);
  for (const s of a.salvage || []) g.fill(x + at(s.x) - 1, y + at(s.y) - 1, 4, 4);
  g.color(255, 140, 30);
  for (const key of Object.keys(a.fire)) {
    const m = cellMiddle(Number(key));
    g.fill(x + at(m.x - 30), y + at(m.y - 30), 3, 3);
  }
  g.color(255, 210, 70); g.fill(x + at(deck.seat.x) - 3, y + at(deck.seat.y) - 3, 6, 6);
  for (const j of a.job) {
    if (!j) continue;
    const s = deck.spots[S.JOB_AT[j - 1]];
    g.color(255, 240, 60); g.fill(x + at(s.x) - 2, y + at(s.y) - 5, 4, 10);
  }
  for (const p of Object.values(state.players)) {
    if (p.area !== 'deck') continue;
    const px = x + at(p.x), py = y + at(p.y);
    g.color('#000'); g.fill(px - 3, py - 3, 7, 7);
    g.color(p.id === me ? rgb(90, 220, 255) : OUTFITS[p.outfit]?.suit || '#fff'); g.fill(px - 2, py - 2, 5, 5);
  }
}

function planNames(g, state, x, y, scale) {
  const deck = D.deckLayout(state.aboard.layout);
  const name = (text, r) => g.label(text, x + (r.x + r.w / 2) / scale, y + (r.y + r.h / 2) / scale - 4, 1, '#fff');
  D.MAIN_NAME.forEach((n, m) => name(n, deck.mains[m]));
  name('NAV', deck.rooms[D.NAV]);
  D.SIDE_NAME.forEach((n, s) => name(n.split(' ')[n.startsWith('CREW') ? 1 : 0], deck.sides[s]));
}

export const tabRect = i => ({ x: 52, y: 100 + i * 52, w: 161, h: 45 });

export function board(g, state, me, tab, clock, alerts) {
  const a = state.aboard;
  g.color(0, 0, 0, 170); g.fill(0, 0, VIEW_W, VIEW_H);
  g.color(20, 20, 22); g.fill(40, 40, 880, 560);
  g.color(190, 190, 190); g.rect(40, 40, 879, 559); g.rect(43, 43, 873, 553);
  g.text('SHIP STATUS', 60, 60, 3, rgb(200, 240, 250));
  TABS.forEach((name, i) => {
    const y = 100 + i * 52;
    g.color(...(i === tab ? [224, 224, 224] : [46, 48, 56])); g.fill(52, y, 160, 44);
    g.text(`${i + 1} ${name}`, 62, y + 15, textWidth(`${i + 1} ${name}`, 2) <= 148 ? 2 : 1, i === tab ? rgb(20, 20, 24) : PALE);
  });
  g.color(90, 90, 100); g.fill(228, 96, 2, 460);
  const x = 252;
  if (tab === 0) {
    let y = 98;
    SECTION.forEach((name, s) => {
      g.color(ACCENT[s]); g.fill(x, y, 6, 14);
      g.text(name, x + 14, y, 2, '#fff');
      y += 22;
      for (const k of IN_SECTION[s]) {
        g.text(GAUGE[k], x + 14, y + 3, 2, PALE);
        g.color(36, 44, 56); g.fill(x + 140, y, 244, 20);
        g.color(colour(state, k, clock));
        for (let b = 0; b < Math.trunc(value(state, k) * 24 / 100); b++) g.fill(x + 142 + b * 10, y + 2, 8, 16);
        g.text(String(value(state, k)), x + 394, y + 3, 2, colour(state, k, clock));
        y += 28;
      }
      y += 8;
    });
    g.text('ALERTS', 720, 98, 2, '#fff');
    let ay = 124;
    if (alerts.length === 0) g.text('ALL NORMAL', 720, ay, 2, rgb(110, 210, 150));
    for (const alert of alerts.slice(0, 8)) {
      for (const line of wrap(alert, 180)) {
        g.text(line, 720, ay, 1, rgb(255, 140, 110));
        ay += 14;
      }
    }
  } else if (tab === 1) {
    plan(g, state, me, 262, 130, 10, clock);
    planNames(g, state, 262, 130, 10);
    g.text('BLUE DOT: YOU.   OTHER DOTS: CREW.   GOLD: PILOT SEAT.   RED: TROUBLE.', x, 350, 1, DIM);
    g.text('ORANGE SPECKS: FIRE.   GREEN SPECKS: SALVAGE.   YELLOW MARKS: DUTIES.', x, 366, 1, DIM);
  } else if (tab === 2) {
    g.text('DUTIES PAY IN PARTS. GO THERE AND PRESS E. EVERY FIFTH ONE PAYS A CRATE TOO.', x, 100, 1, DIM);
    a.job.forEach((job, i) => {
      const y = 118 + i * 49;
      g.color(36, 38, 46); g.fill(x, y, 640, 44);
      if (job === 0) { g.text('NO DUTY POSTED', x + 16, y + 15, 2, rgb(110, 116, 126)); return; }
      const kind = job - 1;
      g.text(S.JOB[kind], x + 16, y + 7, 2, '#fff');
      g.text(`IN ${D.whereIs(S.JOB_AT[kind])}`, x + 16, y + 29, 1, DIM);
      g.text(`+${S.JOB_PAY[kind]} PARTS`, x + 520, y + 16, 2, GOLD);
    });
    g.text(`DUTIES DONE: ${a.jobsDone}`, x, 320, 2, PALE);
    g.text('AROUND THE SHIP', x, 356, 2, '#fff');
    ['CREW QUARTERS: SLEEP TO GET YOUR HEALTH BACK. THE LOCKERS CHANGE YOUR OUTFIT.', 'GREENHOUSE: HARVEST RIPE PLANTERS FOR FOOD.',
      'GALLEY: 2 FOOD MAKE A MEAL (HEALTH, AND FASTER REPAIRS).', 'LABORATORY: SPEND PARTS ON UPGRADES.',
      'CARGO HOLD: BUILD A CRATE FROM 3 PARTS.', 'AIRLOCK: CAST A LINE OUT FOR SALVAGE.',
    ].forEach((tip, i) => g.text(tip, x, 384 + i * 20, 1, PALE));
  } else {
    g.text(`PARTS ${a.parts}     BUY THESE IN THE LABORATORY.`, x, 100, 2, GOLD);
    S.UPGRADE.forEach((name, i) => {
      const y = 134 + i * 62;
      g.color(36, 38, 46); g.fill(x, y, 640, 52);
      g.text(name, x + 16, y + 10, 2, '#fff');
      g.text(S.UPGRADE_DOES[i], x + 16, y + 34, 1, DIM);
      for (let k = 0; k < S.TOP_LEVEL; k++) {
        g.color(...(k < a.level[i] ? [90, 230, 130] : [80, 80, 90])); g.fill(x + 556 + k * 32, y + 14, 24, 24);
      }
    });
  }
  g.text('1-4, W/S OR CLICK: CHANGE TAB.    E OR TAB: CLOSE.', 60, 574, 1, DIM);
}
