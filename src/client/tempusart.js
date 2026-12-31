// How Tempus looks: the ground, the great clocks, the trees and rocks (all the game's own pictures), what lies
// about, the ruins and landmarks, and a map.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as T from '../sim/tempus.js';
import { water, DEEP } from '../sim/timelands.js';
import { rgb } from './g.js';
import { frame, centred } from './gameart.js';
import { memoryPause, paintTime, skyTime, hudTime, inputTime, itemPicture } from './pauseart.js';
import { paintYsmere, standingYsmere, skyYsmere, hudYsmere, cityChart } from './ysmereart.js';
import { HALT, found as cityFound } from '../sim/ysmere.js';
import { apart } from './apart.js';
import { timeGround, flatTimeland, standingTimeland, airTimeland } from './timeland.js';
import { RAMP } from './timeground.js';
import { timeSwitch } from './timeswitch.js';
import { stamp } from './dots.js';

// ---- the world ----

let last = { ws: null, viewer: null };

/** Only the ground, with nothing growing or lying on it (a memory of the place). False until its pictures are in. */
export function groundTempus(g, camX, camY) {
  const ox = Math.round(camX), oy = Math.round(camY);
  timeGround(g.ctx, ox, oy);
  return true;
}

export function paintTempus(g, ws, camX, camY, clock, viewer) {
  last = { ws, viewer, camX, camY };
  const ctx = g.ctx, smooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  const ox = Math.round(camX), oy = Math.round(camY);
  timeGround(ctx, ox, oy);
  const on = (x, y, pad) => x > camX - pad && x < camX + W + pad && y > camY - pad && y < camY + H + pad;
  flatTimeland(g, ws, camX, camY, clock);
  paintYsmere(g, ws, camX, camY, clock);
  const time = paintTime(g, ws, camX, camY, clock), boss = ws.freeze?.boss;
  const lies = (what, x, y) => {
    if (!on(x, y, 40)) return;
    g.color(0, 0, 0, 50);
    g.oval(x - camX - 12, y - camY + 6, 24, 9);
    const bob = y - camY - 6 + Math.round(Math.sin(clock * 0.08 + x) * 3);
    if (['hourglass', 'clock_gear', 'marsh_moss'].includes(what)) {
      const image = itemPicture(what);
      if (image.complete && image.naturalWidth) g.ctx.drawImage(image, x - camX - 15, bob - 15, 30, 30);
    } else centred(g, frame(`tempus/${what}`, 1), x - camX, bob);
  };
  for (const p of T.pickups) if (!ws.taken[p.i]) apart(`pickup ${p.i}`, () => lies(p.what, p.x, p.y));
  ws.dropped.forEach(([x, y], i) => apart(`dropped ${i}`, () => lies('time_fragment', x, y)));
  time.arena();
  ctx.imageSmoothingEnabled = smooth;
}

/** The blue film over everything while you rewind, gold while you wind forward. */
export function shadeTempus(g, ws, x, y, clock, player) {
  airTimeland(g, ws, last.camX, last.camY, player);
  skyYsmere(g, ws, last.camX, last.camY, clock);
  if (ws.ys.halt > 0) { // time catches on the way to an older age: something big looks at you through it
    const k = Math.sin(ws.ys.halt / HALT * Math.PI), was = g.ctx.globalAlpha;
    g.color(112, 108, 128, 110 * k); g.fill(0, 0, W, H);
    g.ctx.globalAlpha = was * 0.45 * k; memoryPause(g, 0, 0, W / 2, 190, false, clock); g.ctx.globalAlpha = was;
  }
  skyTime(g, ws, last.camX, last.camY, player);
  const t = ws.time[player.id];
  if (player.windingFwd) { // winding forward: old gold film
    g.color(200, 150, 60, 70);
    g.fill(0, 0, W, H);
    g.label('WINDING FORWARD', W / 2, 40, 2, '#fff');
    g.label(`+${Math.floor((t?.wound ?? 0) / 300)} YEARS`, W / 2, 62, 1, '#fff');
    if (ws.plots?.length) {
      const best = Math.min(1, Math.max(0, ...ws.plots.filter(p => p[3] === 0).map(p => p[2] / T.GROW_TOTAL)));
      g.color(0, 0, 0, 140);
      g.fill(W / 2 - 80, 74, 160, 8);
      g.color(255, 214, 92);
      g.fill(W / 2 - 80, 74, Math.round(160 * best), 8);
      g.label(best >= 1 ? 'YOUR PLANT HAS FRUITED' : 'YOUR PLANT GROWS', W / 2, 88, 1, rgb(255, 240, 200));
    }
  }
  if (!t || t.rewind <= 0) return;
  g.color(40, 90, 220, 90);
  g.fill(0, 0, W, H);
  g.color(200, 225, 255, 60);
  for (let k = 0; k < 40; k++) g.fill((k * 193 + clock * 7) % W, (k * 277 + clock * 13) % H, 2, 6);
  g.label(`REWINDING ${Math.ceil(t.rewind / 50)}s`, W / 2, 40, 2, '#fff');
}

// ---- the map ----

const MW = 780, MH = 546, MX = (W - MW) / 2, MY = (H - MH) / 2 + 10;
/** The planet as you would see it from the rocket, three pixels to a dot (baked from the land itself). */
const chart = Object.assign(new Image(), { src: 'assets/maps/tempus.png' });
let open = false;

export const tempusMapUp = () => open;

let fwd = false;
export function inputTempus(args) {
  const { input, busy, player, commands } = args;
  inputTime(args);
  const t = !busy && input.held.has('t') && !!player.nearClock;
  if (t !== fwd || (t && !player.windKey)) {
    commands.push({ type: 'windFwd', on: t });
    fwd = t;
  }
  if (!busy && input.pressed.has('m')) open = !open;
  else if (input.pressed.has('escape')) open = false;
}

export function hudTempus(g, ws) {
  const v = last.viewer;
  hudTime(g, ws);
  hudYsmere(g, ws, v, last.camX, last.camY);
  if (!open || !v) return;
  g.color(12, 10, 24, 225);
  g.fill(MX - 8, MY - 26, MW + 16, MH + 34);
  g.ctx.imageSmoothingEnabled = false; if (chart.complete && chart.naturalWidth) g.ctx.drawImage(chart, MX, MY, MW, MH);
  if (!cityFound(ws) && chart.complete && chart.naturalWidth) { // the green place where it lies is on the baked map: dunes from farther south go over it until you have been there
    const k = chart.naturalWidth / MW, c = g.ctx, x = MX + 624, y = MY + 224; c.save(); c.beginPath();
    for (let v = 0; v < 192; v += 6) { const half = Math.round(Math.sqrt(1 - ((v - 93) / 104) ** 2) * 100 / 3) * 3 || 0; c.rect(x - half, y + v, half * 2, 6); }
    c.clip(); c.drawImage(chart, 331 * k, 229 * k, 202 * k, 194 * k, x - 101, y, 202, 194); c.restore();
  }
  if (cityFound(ws)) { // the city, in the age it is in
    const [c, x, y] = cityChart(ws.ys.era, 3 * T.MW / MW);
    g.ctx.imageSmoothingEnabled = false; g.ctx.drawImage(c, Math.round(MX + x * MW / T.MW), Math.round(MY + y * MH / T.MH), c.width * 3, c.height * 3);
    g.label('YSMERE', MX + 15750 * MW / T.MW, MY + 10830 * MH / T.MH, 1, '#fff');
  }
  g.label('TEMPUS   (M CLOSES)', W / 2, MY - 20, 2, '#fff');
  const dot = (x, y, c, name) => {
    const px = MX + x * MW / T.MW, py = MY + y * MH / T.MH;
    g.color(...c);
    g.fill(px - 3, py - 3, 7, 7);
    if (name) g.label(name, px, py - 14, 1, '#fff');
  };
  T.landmarks.forEach(([x, y], k) => { if (ws.found[k]) dot(x, y, [120, 220, 255], T.LANDMARK[k][0]); }); // (only what you have found)
  for (const [b, x, y] of [[T.STONE, 8600, 2700], [T.RIVER, 2500, 7700], [T.DUNES, 12200, 11600]]) if (ws.seen[T.VISITABLE.indexOf(b)]) g.label(T.BIOME_NAME[b], MX + x * MW / T.MW, MY + y * MH / T.MH, 1, '#ffe08a');
  dot(T.PAD.x, T.PAD.y, [255, 214, 90], 'ROCKET');
  dot(v.x, v.y, [255, 80, 80]);
  g.label('YOU', MX + v.x * MW / T.MW, MY + v.y * MH / T.MH + 8, 1, '#ff9a8a');
}

/** The freeze switches: the hand is up while time runs, and down while it stands still. */
const standingSwitches = (g, ws, camX, camY, clock) => T.SWITCHES.filter(([x, y]) => x > camX - 100 && x < camX + W + 100 && y > camY - 40 && y < camY + H + 160).map(([x, y]) => ({ id: `time switch ${x},${y}`, y: y - 24, draw: () => apart(`time switch ${x},${y}`, () => stamp(g.ctx, timeSwitch(ws.freeze ? 1 : 0, ws.freeze ? 0 : Math.floor(clock / 40) % 2), x + 12, y + 4, Math.round(camX), Math.round(camY), 4)) }));
export const standingTempus = (g, ws, camX, camY, clock, viewer, ...rest) => [...standingSwitches(g, ws, camX, camY, clock), ...standingYsmere(g, ws, camX, camY, clock, viewer, ...rest), ...standingTimeland(g, ws, camX, camY, clock, viewer)];

/** Wading: the water comes up over your feet, and over your knees where it is deeper. */
export function overTempus(g, o, x, y, ws) {
  if (ws.freeze || o.hover?.on || o.lift) return; const w = water(o.x, o.y + 24); if (w < 6) return;
  const ctx = g.ctx, P = RAMP.water, n = w > 90 ? 3 : w > 30 ? 2 : 1, X = Math.round(x / 6) * 6, foot = Math.round((y + 30) / 6) * 6, c = P[w < 14 ? 4 : w < 55 ? 3 : w < DEEP - 30 ? 2 : 1], t = Math.floor(ws.clock / 9) % 4;
  ctx.fillStyle = c; ctx.fillRect(X - 18, foot - n * 6, 36, n * 6); ctx.fillStyle = P[5]; ctx.fillRect(X - 18, foot - n * 6, 6, 6); ctx.fillRect(X + 12, foot - n * 6, 6, 6);
  if (o.moving) { ctx.fillStyle = P[4]; const a = 24 + t * 6; ctx.fillRect(X - a, foot - 6, 12, 6); ctx.fillRect(X + a - 12, foot - 6, 12, 6); }
}
