// How Flesheng looks: the ground (Flesheng.java's own painter), the living ground and trees (the game's pictures),
// the shok and the map.

import { spurts } from './fleshgore.js';
import { VIEW_W, VIEW_H } from '../sim/space.js';
import * as L from '../sim/fleshland.js';
import * as F from '../sim/flesheng.js';
import { paintKingGround, paintKing, hudKing } from './shokkingart.js';
import { shokFrame, swing, slither } from './shokart.js';
import { rgb } from './g.js';
import { drawRain, rainAt } from './bloodrain.js';
import { apart } from './apart.js';
import { stamp } from './dots.js';
import { lay, ahead, MAPPED } from './fleshground.js';
import * as Fl from './fleshflora.js';
import * as Gi from './fleshgiants.js';
import { drawRaw, warmRaw } from './fleshraw.js';
import * as Be from './fleshbeasts.js';

// ---- what stands on the ground ----

const FLAT = { vert: 1, socket: 1, pit: 1, basin: 1 };
/** How far to either side of its foot a thing hides you, and how wide its shadow is. */
const HIDES = { red: 112, grove: 64, rib: 72, vessel: 76, white: 70, elder: 270, log: 210, post: 50, curtain: 134, papilla: 84, leaf: 190, clot: 130, harp: 170, knot: 116, fan: 110, comb: 150, shell: 114 };
const SHADOW = { red: 150, grove: 88, white: 130, rib: 70, stub: 64, vessel: 170, tuft: 48, bit: 60, elder: 420, log: 400, post: 140, papilla: 150, leaf: 390, clot: 260, harp: 370, knot: 280, fan: 70, comb: 310, shell: 240 };function pictureOf(t, ws) {
  if (t.k === 'red') return Fl.tree(t.v, t.c, ws.cut[t.id]);
  if (t.k === 'grove') return Fl.ringTree(t.v, ws.cut[t.id]);
  if (t.k === 'white') return Fl.coral(t.v, ws.cut[t.id]);
  return t.k === 'tuft' ? Fl.tuft(t.v) : Gi.giant(t.k, t.v, HUED[t.k] ? t.c : 0);
}
const HUED = { elder: 1, log: 1, post: 1, curtain: 1 }, DOWN = 28; // the empty rows under a picture's foot
const put = (ctx, t, ws, camX, camY) => stamp(ctx, pictureOf(t, ws), t.x, t.y + DOWN, camX, camY, 4, t.flip);
/** A flat shadow in steps, on the dots. */
const shade = (ctx, x, y, w, cx, cy) => { const X = Math.round((x - w / 2) / 4) * 4 - cx, Y = Math.round(y / 4) * 4 - cy, W = Math.round(w / 4) * 4; ctx.fillStyle = 'rgba(34,10,34,0.34)'; ctx.fillRect(X + 8, Y - 8, W - 16, 4); ctx.fillRect(X, Y - 4, W, 8); ctx.fillRect(X + 8, Y + 4, W - 20, 4); ctx.fillRect(X + 24, Y + 8, W - 56, 4); };
let veils = new Map(), front = [], warm = new Set(); // (veils: things you are behind, and how much of them still shows)
function stands(g, ws, camX, camY, viewer, beasts) {
  const ctx = g.ctx, aboard = viewer && viewer.area !== 'planet', vx = viewer?.x ?? -1e6, vf = (viewer?.y ?? 0) + L.FOOT, next = new Map();
  let list = L.thingsIn(camX - 360, camY - 40, camX + VIEW_W + 360, camY + VIEW_H + 700); if (aboard) list = list.filter(t => !L.underShip(ws.up, t.x, t.y));
  list.sort((a, b) => a.y - b.y); for (const t of list) if (FLAT[t.k]) put(ctx, t, ws, camX, camY); else if (SHADOW[t.k]) shade(ctx, t.x, t.y, SHADOW[t.k], camX, camY);
  front = list.filter(t => !FLAT[t.k]); const hurry = performance.now() + 26, seen = aboard ? [] : [[vx, vf]]; // (you show through)
  let n = 0; beasts.sort((a, b) => a.y - b.y); const until = y => { while (n < beasts.length && beasts[n].y <= y) beasts[n++].draw(); };
  for (const t of front) {
    until(t.y); const key = `${t.k}${t.v}${t.c}`; if (!warm.has(key)) { if (performance.now() > hurry) continue; warm.add(key); }
    const hide = HIDES[t.k] && seen.some(([x, f]) => t.y > f + 4 && Math.abs(t.x - x) < HIDES[t.k] && f - 26 > t.y - t.h), was = veils.get(t.id) ?? 1, a = Math.max(0.42, Math.min(1, was + (hide ? -0.06 : 0.06))); if (a < 1) next.set(t.id, a);
    apart(`flesh ${t.id}`, () => { ctx.globalAlpha = a; put(ctx, t, ws, camX, camY); ctx.globalAlpha = 1; });
  }
  until(1e9);  veils = next;
}
/** Pictures and ground just out of sight, a few milliseconds a frame. */
function prepare(ws, camX, camY) {
  const until = performance.now() + 3; ahead(camX, camY, until);
  if (performance.now() < until && warmRaw(L.patchesIn(ws.up, camX - 700, camY - 500, camX + VIEW_W + 700, camY + VIEW_H + 500))) return;
  for (const t of L.thingsIn(camX - 700, camY - 500, camX + VIEW_W + 700, camY + VIEW_H + 900)) { if (performance.now() > until) return; const k = `${t.k}${t.v}${t.c}`; if (!warm.has(k)) { warm.add(k); pictureOf(t, ws); } }
}
// ---- the shok ----

const SW = 240, SH = 108;
const clamp01 = v => Math.max(0, Math.min(1, v));

/** The shok's body in each thing it does: its pose (shokart.js) and how it is squashed (`sx`, `sy`) and tipped. */
function shokMoves(s, clock) {
  const m = { pose: { phase: clock / 36, wave: 0.9, gape: 0.3 + Math.sin(clock * 0.09) * 0.12 }, sx: 1, sy: 1, tilt: 0, shake: 0 };
  const squash = n => { m.sy *= 1 - n; m.sx *= 1 + n * 0.7; };
  if (s.state === 'emerging') m.pose = { phase: clock / 30, wave: 0.75, gape: 0.3 + 0.7 * clamp01((s.t / F.EMERGE - 0.6) * 3) };
  else if (s.state === 'diving') m.pose = { phase: clock / 22, wave: 1, gape: 0.3 };
  else if (s.state === 'charging') { // crouches to spring
    const p = clamp01(s.t / 12);
    m.pose = { gape: 0.3 + 0.5 * p };
    squash(0.28 * p);
    m.shake = clock % 4 < 2 ? 2 : -2;
  } else if (s.state === 'leaping') { // the lunge: drawn out while it is fastest, jaws opening
    const p = clamp01(s.t / s.long), speed = Math.sin(p * Math.PI);
    m.pose = { gape: 0.45 + 0.55 * p, wave: 0.6, phase: clock / 18 };
    squash(-0.14 * speed);
  } else if (s.state === 'stranded') {
    if (s.t < 28) squash(0.34 * (1 - s.t / 28) * Math.cos(s.t / 28 * 9)); // it lands, and wobbles
    if (s.mood === 2) {
      m.pose = { gape: 1, phase: clock / 14, wave: 1 };
      m.tilt = Math.sin(clock * 0.45) * 0.22;
    } else if (s.mood === 1) {
      m.pose = { gape: 0.65, phase: clock / 24, wave: 0.75 };
      m.shake = clock % 4 < 2 ? 4 : -4;
    } else {
      m.pose = { gape: 0.25 + Math.sin(clock * 0.08) * 0.15, phase: clock / 80, wave: 0.25 };
      squash(0.06 + Math.sin(clock * 0.08) * 0.04);
    }
    if (s.cut > 0) m.shake += clock % 4 < 2 ? 3 : -3;
  } // else: along the ground, all in the slither
  return m;
}
function drawShok(g, s, camX, camY, clock) {
  const x = s.x - camX, y = s.y - camY, ctx = g.ctx, leaping = s.state === 'leaping';
  // the wriggle is made by the slices (slither), smooth every picture; the frame only works the jaws
  const m = shokMoves(s, clock), image = shokFrame({ gape: m.pose.gape });
  if (leaping) { // where its lunge will end
    g.color(255, 220, 120, 120 + 100 * Math.abs(Math.sin(clock * 0.2)));
    g.ring(s.tx - camX - 90, s.ty - camY - 40, 180, 80);
  }
  if (!image) return;
  const up = s.state === 'emerging' ? Math.min(1, s.t / F.EMERGE) : s.state === 'diving' ? Math.max(0, 1 - s.t / F.DIVE) : 1;
  if (up < 1) { // coming up out of the blood, or going back under
    for (let k = 0; k < 3; k++) {
      const r = 60 + ((clock * 2 + k * 40) % 120);
      g.color(255, 140, 120, 150 - r * 0.7);
      g.ring(x - r, y - r * 0.4, r * 2, r * 0.8);
    }
  }
  // it points the way it is going, whichever way that is; lying stranded, it stays as it landed
  const lie = swing('shok', s.heading);
  ctx.save();
  ctx.translate(x + m.shake, y - 36); // (its middle: it turns about this)
  ctx.rotate(lie.angle);
  if (lie.mirror) ctx.scale(-1, 1);
  ctx.rotate(m.tilt);
  const shown = Math.max(0.02, up);
  const grown = 0.35 + 0.65 * shown; // it swells up out of the blood, and shrinks back under (turned any way)
  ctx.scale(m.sx * grown, m.sy * grown);
  ctx.globalAlpha = Math.min(1, shown * 1.4);
  slither(ctx, image, SW, SH, { clock, wave: m.pose.wave ?? 0, rate: m.pose.wave > 0.8 ? 0.2 : 0.12, bend: s.state === 'stranded' ? 0 : lie.bend });
  ctx.restore();
  if (s.state === 'stranded') {
    const words = s.mood === 2 ? 'LOOK OUT!' : s.cut > 0 ? `CUTTING ${s.cuts}/3` : `HOLD E  ${s.cuts}/3`;
    g.label(words, x, y - SW / 2 - 40, 2, s.mood === 2 ? rgb(255, 120, 100) : '#fff');
    if (s.cut > 0) bar(g, x, y - SW / 2 - 26, s.cut / 65);
  }
}

function bar(g, x, y, part) {
  g.color(20, 6, 8, 220);
  g.fill(x - 26, y, 52, 7);
  g.color(255, 224, 130);
  g.fill(x - 25, y + 1, 50 * Math.max(0, Math.min(1, part)), 5);
}

/** A picture with its foot at (x, y) on the screen, snapped to the world's dots; `part` of it shows. */
function show(ctx, c, x, y, camX, camY, d, { flip = false, part = 1, flat = 1 } = {}) {
  const w = c.width * d, rows = Math.max(1, Math.round(c.height * part)), h = Math.round(c.height * flat) * d * part, X = Math.round((x - w / 2) / d) * d - camX, Y = Math.round((y - h) / d) * d - camY;
  ctx.imageSmoothingEnabled = false; ctx.save(); ctx.translate(flip ? X + w : X, Y); if (flip) ctx.scale(-1, 1); ctx.drawImage(c, 0, 0, c.width, rows, 0, 0, w, h); ctx.restore();
}
// ---- the world ----

let last = { clock: 0, viewer: null, ws: null };

function smallLife(g, ws, camX, camY, clock) {
  const ctx = g.ctx, out = [];
  for (const q of ws.pests ?? []) out.push({ y: q.y + 8, draw: () => apart(`pest ${ws.pests.indexOf(q)}`, () => show(ctx, Be.pest(q.den && !q.up ? (q.still ? 0 : Math.floor(clock / 12) % 2) : Math.floor(clock / 6) % 2, q.pale ? 1 : 0, q.flash > 0 ? 1 : 0), q.x, q.y + 9, camX, camY, 3, { part: Math.max(0.1, Math.min(1, q.age / 22)) })) });
  return out;
}
export function paintFlesheng(g, ws, camX, camY, clock, viewer) {
  last = { clock, viewer, ws };
  const ctx = g.ctx, smooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  camX = Math.round(camX); camY = Math.round(camY);
  lay(ctx, camX, camY); prepare(ws, camX, camY);
  spurts(ctx, camX, camY, clock);
  // the living ground, breathing
  for (const p of L.patchesIn(ws.up, camX - 300, camY - 300, camX + VIEW_W + 300, camY + VIEW_H + 300)) {
    drawRaw(ctx, p, camX, camY, clock);
  }
  stands(g, ws, camX, camY, viewer, smallLife(g, ws, camX, camY, clock));
  paintKingGround(g, ws, camX, camY, clock, viewer ? [viewer] : []);
  for (const [at, words, up] of [[ws.fed, 'OPEN: HOLD E', 170], [ws.soft, 'SOFT: HOLD E', 245], [ws.loose, 'THIS END IS STILL TIED', 60]]) if (at) g.label(words, at.x - camX, at.y - camY - up, 1, rgb(255, 214, 190));
  if (ws.shok) apart('shok', () => drawShok(g, ws.shok, camX, camY, clock));
  paintKing(g, ws, camX, camY, clock, viewer);
  ctx.imageSmoothingEnabled = smooth;
}

/** After each of the crew: any tree they are behind, and the ground closing over them. */
export function overFlesheng(g, o, x, y, ws) {
  const camX = Math.round(o.x - x), camY = Math.round(o.y - y), ctx = g.ctx, foot = o.y + L.FOOT + 2, near = front.filter(t => t.y > foot && !veils.has(t.id) && Math.abs(t.x - o.x) < 380 && t.y - t.h < o.y + 40);
  if (near.length) { // whatever is nearer than you is drawn again, just where you are
    ctx.save(); ctx.beginPath(); ctx.rect(x - 32, y - 44, 64, 78); ctx.clip(); ctx.imageSmoothingEnabled = false;
    for (const t of near) put(ctx, t, ws, camX, camY);
    ctx.restore();
  }  if (o.eaten) {
    show(ctx, Be.gulp(Math.min(8, Math.floor(o.eaten.t / 8))), o.x, o.y + 40, camX, camY, 4);
  }
}

export function shadeFlesheng(g, ws, x, y, clock, player) {
  drawRain(g, rainAt(ws, clock), player.x - x, player.y - y, clock);
  if (player.burn > 0) {
    g.color(220, 10, 20, Math.min(200, 40 + player.burn * 6));
    g.fill(0, 0, VIEW_W, VIEW_H);
  }
  if (player.sink >= F.WARN_FROM && !player.eaten) {
    const k = (player.sink - F.WARN_FROM) / (F.EAT_AFTER - F.WARN_FROM);
    g.color(150, 0, 30, 40 + 80 * k * Math.abs(Math.sin(clock * 0.25)));
    g.fill(0, 0, VIEW_W, VIEW_H);
    g.label('THE GROUND IS OPENING. MOVE!', VIEW_W / 2, 40, 2, rgb(255, 190, 180));
  }
}

// ---- the map ----

const MAP_W = 780, MAP_H = 520, MAP_X = (VIEW_W - MAP_W) / 2, MAP_Y = (VIEW_H - MAP_H) / 2;
let open = false, drawn = null;
function chart() {
  if (drawn) return drawn;
  drawn = document.createElement('canvas');
  drawn.width = MAP_W;
  drawn.height = MAP_H;
  const m = drawn.getContext('2d');
  for (let y = 0; y < MAP_H; y += 4) {
    for (let x = 0; x < MAP_W; x += 4) {
      const wx = (x + 2) * L.MW / MAP_W, wy = (y + 2) * L.MH / MAP_H;
      m.fillStyle = L.isSea(wx, wy) ? '#b61020' : MAPPED[L.landAt(wx, wy)];
      m.fillRect(x, y, 4, 4);
    }
  }  return drawn;
}

export const fleshMapUp = () => open;

export function inputFlesheng({ input, busy, ws, camera, commands }) {
  if (!busy && !open) { // click a pest to hit it
    for (const c of input.clicks) {
      const q = ws.pests?.find(o => Math.abs(c.x + camera.x - o.x) < 20 && Math.abs(c.y + camera.y - (o.y - 12)) < 20);
      if (q) commands.push({ type: 'swat', n: q.n });
    }
  }
  if (!busy && input.pressed.has('m')) open = !open;
  else if (input.pressed.has('escape')) open = false;
}

export function hudFlesheng(g) {
  const v = last.viewer;
  if (!v) return;
  if (last.ws) hudKing(g, last.ws, v);
  if (v.hold > 0) {
    bar(g, VIEW_W / 2, VIEW_H / 2 - 62, v.hold);
    g.label('HARVESTING', VIEW_W / 2, VIEW_H / 2 - 74, 1, '#fff');
  }
  if (!open) return;
  g.color(20, 0, 6, 220);
  g.fill(MAP_X - 8, MAP_Y - 28, MAP_W + 16, MAP_H + 58);
  g.image(chart(), MAP_X, MAP_Y);
  g.label('FLESHENG   (M CLOSES)', VIEW_W / 2, MAP_Y - 20, 2, '#fff');
  [L.FOREST, L.FIELD, L.GROVE, L.MARSH, L.POOLS, L.THICKET].forEach((land, i) => { // which colour is which country
    const x = MAP_X + 2 + i * 108, y = MAP_Y + MAP_H + 12;
    g.ctx.fillStyle = '#fff'; g.ctx.fillRect(x - 2, y - 2, 14, 14); g.ctx.fillStyle = MAPPED[land]; g.ctx.fillRect(x, y, 10, 10);
    g.text(L.BIOME_NAME[land].toUpperCase(), x + 18, y + 1, 1, '#fff');
  });
  const dot = (x, y, c, name) => {
    const px = MAP_X + x * MAP_W / L.MW, py = MAP_Y + y * MAP_H / L.MH;
    g.color(...c);
    g.fill(px - 4, py - 4, 9, 9);
    g.label(name, px, py - 16, 1, '#fff');
  };
  dot(L.PAD.x, L.PAD.y, [255, 214, 90], 'ROCKET');
  dot(L.grove.x, L.grove.y, [255, 255, 255], 'WHITE GROVE');
  dot(v.x, v.y, [90, 220, 255], 'YOU');
}
