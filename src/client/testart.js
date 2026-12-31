// TEST: how the gallery of every planet is drawn (its plan is in sim/testworld.js). A biome's plot is a window onto the
// real planet, painted by that planet's own code, so whatever changes there changes here. The pieces to the left stand on
// their planet's own ground, each with its name (gallery/kit.js). Between the plots: dark paths with a sign over every
// plot. At the foot of the screen: what lies which way. M: the map, with a picture of every plot.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { PLOTS, PIECES, ROWS, SW, SH, TOP, MID, AVE, STEP_Y, PAD, plotAt, stateOf, nextTo, front } from '../sim/testworld.js';
import { land, tone, hash, noise } from './dots.js';
import { shade, bareGround } from './bonelandart.js';
import { bareLand } from './empyreanlands.js';
import { covers } from './cityart.js';
import { lawn as cityLawn } from './aeroart.js';
import { onDeck } from '../sim/aero.js';
import { bindKit, piecesOf, pictureOf, tidy, lie } from './gallery/kit.js';
import { ground as circuit } from './circuitground.js';
import { ground as flesh } from './fleshground.js';
import { ground as heart } from './coronaground.js';
import { ground as skin } from './dermaskin.js';
import { G } from './g.js';
import { slidesUp, openSlides, slidesInput, drawSlides } from './slides.js';

let ART = {}, primer = null, lawn = null, late = [];
/** worldart.js hands over its painters, and the planet screen the one for Primer. */
export const bindArt = a => { ART = a; bindKit(a); };
export const bindPrimer = (f, ground) => { primer = f; lawn = ground; };
export const troubles = new Map();
const tried = (what, f) => { try { return f(); } catch (e) { if (!troubles.has(what)) troubles.set(what, e.message); return null; } };

// ---- the paths: slabs of dark stone, no two the same length
const slabs = (dark, pale, plain, joint) => land((x, y) => {
  const r = Math.floor(y / 11), m = y - r * 11, w = 17 + ((r * 7) % 11 + 11) % 11, q = x + r * 13, k = Math.floor(q / w), e = q - k * w, h = hash(k, r, 501), c = h < 0.3 ? dark : h > 0.75 ? pale : plain;
  if (m === 0 || e === 0) return joint; if (m === 1 || e === 1) return tone(c, 0.14); if (m === 10 || e === w - 1) return tone(c, -0.14);
  return noise(x, y, 9, 502) > 0.8 ? tone(c, -0.1) : c;
}, { n: 32, keep: 260 });
const slab = slabs('#2a2836', '#343244', '#2f2d3d', '#1b1926'), broad = slabs('#4a3f3c', '#5a4c46', '#524541', '#332a2a'); // (the broad way is warmer, so that you know it)

const quiet = { touches: () => false, out: (x, y) => ({ x, y }) }; // (no ship stands on these)
/** The planet's painter for one plot, with the camera at (cx, cy) of that planet. */
function world(g, p, cx, cy, clock, viewer) {
  if (p.planet === 'Primer') { tried('Primer', () => primer?.(g, cx, cy, clock)); return []; }
  const art = ART[p.planet], ws = stateOf(p.planet); if (!art || !ws) return [];
  const undo = tried(`${p.planet} pose`, () => p.pose?.(ws)); // (Ysmere in another age)
  if (p.room && !(viewer && Math.abs(viewer.x - p.sx) < SW / 2 && Math.abs(viewer.y - p.sy) < SH / 2)) { viewer = Object.create(viewer ?? {}); viewer.x = p.sx; viewer.y = p.sy; } // (a room opens to whoever is in it: seen from outside, as if you stood in its middle)
  tried(`${p.planet} paint`, () => art.paint(g, ws, cx, cy, clock, viewer));
  const list = tried(`${p.planet} standing`, () => art.standing?.(g, ws, cx, cy, clock, viewer, quiet, null)) ?? []; undo?.(); return list;
}
const seen = (viewer, dx, dy) => { const v = Object.create(viewer ?? {}); v.x = (viewer?.x ?? -9999) + dx; v.y = (viewer?.y ?? -9999) + dy; return v; };
const inView = (cx, cy) => [...PLOTS, ...PIECES].filter(p => p.x < cx + W && p.x + SW > cx && p.y < cy + H + 100 && p.y + SH > cy);
const within = (ctx, p, cx, cy, f) => { ctx.save(); ctx.beginPath(); ctx.rect(p.x - cx, p.y - cy, SW, SH); ctx.clip(); tried(`${p.planet} things`, f); ctx.restore(); };

// ---- the pieces, each on its foot with its name under it
let began = 0, fresh = 0; const may = () => fresh++ < 1 || performance.now() - began < 8; // (a few new pictures a frame, so that nothing stutters)
/** Everything that stands on a plot of pieces, the plot's corner being at (X, Y) of the screen: its shadows and names at once, itself as { y, draw }. */
function hall(g, p, X, Y, clock, ready = may) {
  const ctx = g.ctx, list = piecesOf(p.planet), out = []; if (!list) return out;
  for (const [n, x, y, k, low, dark] of p.put) {
    if (X + x < -900 || X + x > W + 900 || Y + y < -60 || Y + y > H + 900) continue;
    const piece = list[n]; if (!piece) continue; const o = piece[2] ?? {}, c = pictureOf(piece, (o.n ?? 1) > 1 ? Math.floor(clock / (o.every ?? 10)) % o.n : 0, ready), [l, up, w, h] = c ? lie(c, o) : [0, 0, 0, 0], air = (o.air ?? 0) * k;
    if (c && dark) shade(ctx, X + x, Y + y, dark, 0, 0);
    const wide = piece[0].length * 6 + 12, down = Y + y + low + 10; ctx.fillStyle = 'rgba(14,12,22,0.82)'; ctx.fillRect(X + x - Math.round(wide / 2), down, wide, 14); g.label(piece[0], X + x, down + 4, 1, '#f4ecd8');
    if (c) out.push({ y: y - 24, draw: () => { ctx.imageSmoothingEnabled = c.fx !== undefined && k < 1; ctx.drawImage(c, X + x - Math.round(l * k), Y + y - Math.round(up * k + air + (air ? Math.sin((clock + n * 40) * 0.03) * 8 : 0)), Math.round(w * k), Math.round(h * k)); ctx.imageSmoothingEnabled = false; } });
  }
  return out;
}
const FAR = seen(null, 0, 0), BARE = { Circuitra: (g, ws, cx, cy) => circuit(g.ctx, ws.flip, cx, cy), Flesheng: (g, ws, cx, cy) => flesh(g.ctx, cx, cy), Corona: (g, ws, cx, cy) => heart(g.ctx, cx, cy), Derma: (g, ws, cx, cy) => skin(g.ctx, cx, cy), Osseon: (g, ws, cx, cy) => bareGround(g.ctx, cx, cy), Empyrean: (g, ws, cx, cy, clock, viewer) => (covers(cx, cy) ? ART.Empyrean.paint(g, ws, cx, cy, clock, viewer) : bareLand(g.ctx, ws, cx, cy)), Stormloom: (g, ws, cx, cy, clock, viewer) => (onDeck(cx + 480, cy + 320) ? cityLawn(g.ctx, cx, cy) : ART.Stormloom.paint(g, ws, cx, cy, clock, viewer)) }; // (whoever looks at it is not on that planet; and the bare ground of those whose painter puts plants and machines on it too)
/** The planet's own ground under them, or the dark floor. */
function under(g, p, X, Y, clock) {
  if (p.bare) { g.ctx.fillStyle = '#23212e'; g.ctx.fillRect(X, Y, SW, SH); return; } const cx = p.sx - SW / 2 - X, cy = p.sy - SH / 2 - Y, art = ART[p.planet], ws = stateOf(p.planet);
  if (p.planet === 'Primer') tried('Primer', () => lawn?.(g, cx, cy)); else if (art && ws) tried(`${p.planet} paint`, () => (BARE[p.planet] ?? art.paint)(g, ws, cx, cy, clock, FAR));
}
/** A screen of the ground a plot of pieces stands on, (x, y) further into it: for the photographs. */
export const underOne = (g, p, x, y) => under(g, p, -x, -y, 900);
/** A whole plot of pieces on a canvas: for the photographs. Nothing until all its pictures are there. */
export function shootHall(p, clock, scale = 1) {
  const list = piecesOf(p.planet); if (!list || p.put.some(([n]) => list[n] && !pictureOf(list[n], 0))) return null;
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(SW * scale), height: Math.round(SH * scale) }), ctx = c.getContext('2d'); ctx.scale(scale, scale);
  const one = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = one.getContext('2d'), g = new G(x); // (a planet paints one screen at a time)
  for (let j = 0; j * H < SH; j++) for (let i = 0; i * W < SW; i++) { x.imageSmoothingEnabled = false; x.fillStyle = '#0e0c16'; x.fillRect(0, 0, W, H); under(g, p, -i * W, -j * H, clock); hall(g, p, -i * W, -j * H, clock, () => true).sort((a, b) => a.y - b.y).forEach(s => s.draw()); ctx.drawImage(one, i * W, j * H); }
  return c;
}

/** A biome over the whole screen, alive, with nobody in it: for the slideshow. */
function biome(g, p, clock) { const cx = Math.round(p.sx - W / 2), cy = Math.round(p.sy - H / 2); world(g, p, cx, cy, clock, seen(null, 0, 0)).filter(Boolean).sort((a, b) => a.y - b.y).forEach(s => tried(`${p.planet} things`, () => s.draw())); }

/** One plot from its middle, on a canvas of its own: for the map and for photographs. */
export function shoot(p, clock, times = 1, w = W, h = H) {
  const big = Object.assign(document.createElement('canvas'), { width: W, height: H }), ctx = big.getContext('2d'), g = new G(ctx), cx = Math.round(p.sx - W / 2), cy = Math.round(p.sy - H / 2);
  for (let k = 0; k < times; k++) { ctx.imageSmoothingEnabled = false; ctx.save(); const list = world(g, p, cx, cy, clock + k, seen(null, 0, 0)); list.filter(Boolean).sort((a, b) => a.y - b.y).forEach(s => tried(`${p.planet} things`, () => s.draw())); ctx.restore(); }
  if (w === W) return big; const small = Object.assign(document.createElement('canvas'), { width: w, height: h }), c = small.getContext('2d'); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(big, 0, 0, w, h); return small;
}

// ---- signs
const GOLD = '#ffd65a', PALE = '#e8e0f4';
const arrow = (ctx, x, y, way, c) => { ctx.fillStyle = c; for (let k = 0; k < 4; k++) { const a = 2 + k * 4, b = k * 4; if (way === 'left') ctx.fillRect(x + b, y - a, 4, a * 2); if (way === 'right') ctx.fillRect(x - b, y - a, 4, a * 2); if (way === 'up') ctx.fillRect(x - a, y + b, a * 2, 4); if (way === 'down') ctx.fillRect(x - a, y - b, a * 2, 4); } };
function board(g, x, y, big, small) {
  const ctx = g.ctx, w = Math.max(big.length * 12, small.length * 6) + 44; ctx.fillStyle = '#15131e'; ctx.fillRect(x - w / 2 + 16, y + 22, 8, 30); ctx.fillRect(x + w / 2 - 24, y + 22, 8, 30);
  ctx.fillStyle = '#1a1210'; ctx.fillRect(x - w / 2 - 4, y - 30, w + 8, 60); ctx.fillStyle = '#6a4a30'; ctx.fillRect(x - w / 2, y - 26, w, 52); ctx.fillStyle = '#7e5a3a'; ctx.fillRect(x - w / 2, y - 26, w, 4); ctx.fillStyle = '#553a26'; ctx.fillRect(x - w / 2, y - 2, w, 4); ctx.fillRect(x - w / 2, y + 22, w, 4);
  g.label(big, x, y - 9, 2, '#fff2d0'); g.label(small, x, y + 14, 1, GOLD);
}

/** A neighbour's name in the banner, long ones on two lines, so that it stays clear of the arrows. */
function beside(g, name, x) {
  const cuts = name.length < 31 ? [] : [...name.matchAll(/ /g)].map(m => m.index), k = cuts.length ? cuts.reduce((a, b) => (Math.abs(b - name.length / 2) < Math.abs(a - name.length / 2) ? b : a)) : 0;
  (k ? [name.slice(0, k), name.slice(k + 1)] : [name]).forEach((s, i) => g.label(s, x, H - 37 + (k ? i * 11 - 7 : 0), 1, '#fff'));
}

/** The broad way down the middle, and at every row the board that says which planet this is and what lies on each side. */
function way(g, cx, cy) {
  const ctx = g.ctx, x = MID - cx; ctx.save(); ctx.beginPath(); ctx.rect(x, 0, AVE, H); ctx.clip(); broad(ctx, cx, cy, W, H); ctx.restore(); ctx.fillStyle = '#1b1622'; ctx.fillRect(x - 6, 0, 6, H); ctx.fillRect(x + AVE, 0, 6, H);
  ROWS.forEach(([planet], r) => { const y = TOP + r * STEP_Y + 180 - cy; if (y > -120 && y < H + 80) board(g, x + AVE / 2, y, planet.toUpperCase(), '<  EVERY PIECE OF IT        ITS BIOMES  >'); });
  const y = PAD.y + 186 - cy; if (y > -80 && y < H + 80) board(g, x + AVE / 2, y, 'EVERY PLANET, ONE TO A ROW', '<  TO THE LEFT: EVERY PIECE, WITH ITS NAME        TO THE RIGHT: THE BIOMES  >');
}

export const artTest = {
  paint(g, ws, cx, cy, clock, viewer) {
    const ctx = g.ctx; slab(ctx, cx, cy, W, H); began = performance.now(); fresh = 0; tidy();
    late = []; if (MID + AVE > cx && MID < cx + W) way(g, cx, cy);
    for (const p of inView(cx, cy)) {
      const dx = p.sx - SW / 2 - p.x, dy = p.sy - SH / 2 - p.y, mine = viewer && plotAt(viewer.x, viewer.y) === p;
      ctx.fillStyle = '#0e0c16'; ctx.fillRect(p.x - cx - 12, p.y - cy - 12, SW + 24, SH + 24); ctx.fillStyle = mine ? GOLD : '#6e6884'; ctx.fillRect(p.x - cx - 8, p.y - cy - 8, SW + 16, SH + 16);
      if (p.put) within(ctx, p, cx, cy, () => {
        under(g, p, p.x - cx, p.y - cy, clock); const list = hall(g, p, p.x - cx, p.y - cy, clock);
        if (mine) late.push(...list.map(s => ({ y: s.y + p.y, draw: () => within(ctx, p, cx, cy, () => s.draw()) }))); else list.sort((a, b) => a.y - b.y).forEach(s => tried(`${p.planet} pieces`, () => s.draw()));
      });
      else within(ctx, p, cx, cy, () => {
        const list = world(g, p, cx + dx, cy + dy, clock, seen(viewer, dx, dy)).filter(Boolean);
        if (mine) late.push(...list.map(s => ({ y: s.y - dy, draw: () => within(ctx, p, cx, cy, () => s.draw()) }))); // sorted with whoever walks there
        else list.sort((a, b) => a.y - b.y).forEach(s => tried(`${p.planet} things`, () => s.draw()));
      });
      if (p.y - cy > -20 && p.y - cy < H + 80) board(g, p.x + SW / 2 - cx, p.y - 74 - cy, p.name, p.planet.toUpperCase());
    }
  },
  standing: () => late,
  over(g, o, x, y) {
    const p = plotAt(o.x, o.y); if (!p || p.put || !ART[p.planet]?.over) return; const v = seen(o, p.sx - SW / 2 - p.x, p.sy - SH / 2 - p.y);
    tried(`${p.planet} over`, () => ART[p.planet].over(g, v, x, y, stateOf(p.planet)));
  },
  captures: () => open || slidesUp(),
  input({ input, busy, player }) {
    if (slidesUp()) { stood ??= [player.x, player.y]; [player.x, player.y] = stood; slidesInput(input); at = player; return; } stood = null; // (you stay where you are)
    if (!busy && input.pressed.has('m')) { open = !open; if (open) { const r = Math.max(0, Math.min(ROWS.length - 1, Math.floor((player.y - TOP + 180) / STEP_Y))); pick = r; page = plotAt(player.x, player.y)?.put || !PIECES.length ? 0 : page; } } else if (input.pressed.has('escape')) open = false;
    at = player; mouse = input.mouse ?? mouse;
    if (open && (input.pressed.has('arrowleft') || input.pressed.has('arrowright'))) page = 1 - page;
    if (open && !page) pick = (pick + (input.pressed.has('arrowdown') ? 1 : 0) + (input.pressed.has('arrowup') ? ROWS.length - 1 : 0)) % ROWS.length;
    if (open) for (const c of input.clicks) { const p = shown().find(q => hit(q, c)); if (c.y < 24) page = c.x < 416 ? 0 : 1; else if (!page && c.x < 118 && c.y > Y0 && c.y < Y0 + ROWS.length * 42) pick = Math.floor((c.y - Y0) / 42); else if (p) { [player.x, player.y] = front(p); open = false; } else if (c.x > 380 && c.x < 580 && c.y > H - 34) { [player.x, player.y] = [PAD.x, 580]; open = false; } else if (c.x > 590 && c.x < 700 && c.y > H - 34) { openSlides(page ? 0 : 2); open = false; } }
  },
  page(g, state) { if (slidesUp()) drawSlides(g, state.tick, { biome, under }); },
  hud(g) {
    if (slidesUp() || !at) return; if (open) return chart(g);
    const ctx = g.ctx, here = plotAt(at.x, at.y), n = nextTo(at.x, at.y);
    ctx.fillStyle = 'rgba(14,12,22,0.86)'; ctx.fillRect(W / 2 - 230, H - 104, 460, 98); ctx.fillStyle = '#6e6884'; ctx.fillRect(W / 2 - 230, H - 104, 460, 2);
    g.label(here ? `${here.planet.toUpperCase()}: ${here.name}` : at.x >= MID && at.x < MID + AVE ? 'THE BROAD WAY   (M: MAP)' : 'THE PATHS   (M: MAP)', W / 2, H - 58, here && here.name.length > 18 ? 1 : 2, here ? GOLD : PALE);
    const say = (p, x, y, way) => { if (!p) return; const words = way === 'up' || way === 'down' ? `${p.planet.toUpperCase()}: ${p.name}` : p.name; g.label(words, x, y, 1, '#fff'); };
    arrow(ctx, W / 2 - 150, H - 98, 'up', GOLD); say(n.up, W / 2, H - 88, 'up'); arrow(ctx, W / 2 - 150, H - 12, 'down', GOLD); say(n.down, W / 2, H - 16, 'down');
    if (n.left) { arrow(ctx, W / 2 - 222, H - 36, 'left', GOLD); beside(g, n.left.name, W / 2 - 112); } if (n.right) { arrow(ctx, W / 2 + 218, H - 36, 'right', GOLD); beside(g, n.right.name, W / 2 + 112); }
  },
};

// ---- the map: two pages, the pieces and the biomes
let stood = null, open = false, page = 0, pick = 0, at = null, mouse = { x: 0, y: 0 };
const TW = 66, TH = 38, X0 = 92, Y0 = 28, shown = () => (page ? PLOTS : PIECES.filter(p => p.row === pick)), nth = p => -1 - p.col;
/** Where a plot is on the map: the biomes all at once, the pieces one planet at a time, six to a row. */
const box = p => (p.put ? [128 + (nth(p) % 6) * 138, Y0 + Math.floor(nth(p) / 6) * 105, 132, 88] : [X0 + p.col * (TW + 5), Y0 + p.row * (TH + 5), TW, TH]), hit = (p, c) => { const [x, y, w, h] = box(p); return c.x >= x && c.x < x + w && c.y >= y && c.y < y + h; };
/** The pictures of a planet's plots, made beforehand: the pieces six to a row, 132 by 88 each; the biomes in one row, 132 by 76 each. */
const sheets = new Map(), sheetOf = planet => { if (!sheets.has(planet)) sheets.set(planet, Object.assign(new Image(), { src: `assets/maps/test_${planet.toLowerCase()}.webp` })); return sheets.get(planet); };
/** The dark planet, small, lies in black: its pictures on the map are laid on themselves once more. */
const twice = (ctx, x, y, w, h) => { const k = ctx.getTransform(); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(ctx.canvas, x * k.a + k.e, y * k.d + k.f, w * k.a, h * k.d, x, y, w, h); ctx.globalCompositeOperation = 'source-over'; };
function chart(g) {
  const ctx = g.ctx; ctx.fillStyle = '#0e0c16'; ctx.fillRect(0, 0, W, H); ['EVERY PIECE OF EVERY PLANET', 'EVERY BIOME OF EVERY PLANET'].forEach((s, i) => { ctx.fillStyle = page === i ? '#6a4a30' : '#241f30'; ctx.fillRect(i ? 418 : 128, 2, 286, 18); g.label(s, i ? 561 : 271, 8, 1, page === i ? '#fff2d0' : '#9a92b0'); });
  if (page) ROWS.forEach(([planet], r) => g.label(planet.toUpperCase(), 46, Y0 + r * (TH + 5) + TH / 2, 1, GOLD));
  else ROWS.forEach(([planet], r) => { const on = mouse.x < 118 && Math.floor((mouse.y - Y0) / 42) === r; ctx.fillStyle = r === pick ? '#6a4a30' : on ? '#3a3248' : '#241f30'; ctx.fillRect(6, Y0 + r * 42, 112, 38); g.label(planet.toUpperCase(), 62, Y0 + r * 42 + 11, 1, r === pick ? '#fff2d0' : GOLD); g.label(`${PIECES.filter(p => p.row === r).reduce((a, p) => a + p.put.length, 0)} PIECES`, 62, Y0 + r * 42 + 24, 1, '#9a92b0'); });
  let over = null; const me = plotAt(at.x, at.y), list = shown();
  for (const p of list) {
    const [x, y, w, h] = box(p), on = hit(p, mouse); if (on) over = p;
    ctx.fillStyle = me === p ? '#ff4a4a' : on ? '#ffffff' : '#4a4560'; ctx.fillRect(x - 2, y - 2, w + 4, h + 4); ctx.fillStyle = '#1a1826'; ctx.fillRect(x, y, w, h); ctx.imageSmoothingEnabled = true;
    if (p.put) { const all = sheetOf(p.planet); if (all.complete && all.naturalWidth) ctx.drawImage(all, (nth(p) % 6) * 132, Math.floor(nth(p) / 6) * 88, 132, 88, x, y, w, h); if (p.planet === 'Circuitra') twice(ctx, x, y, w, h); ctx.imageSmoothingEnabled = false; g.label(p.name.length > 22 ? `${p.name.slice(0, 20)}..` : p.name, x + w / 2, y + h + 5, 1, on ? GOLD : PALE); } else { const c = sheetOf(`biomes_${p.planet}`), there = c.complete && c.naturalWidth; if (there) ctx.drawImage(c, p.col * 132, 0, 132, 76, x, y, w, h); if (there && p.planet === 'Circuitra') twice(ctx, x, y, w, h); ctx.imageSmoothingEnabled = false; }
  }
  if (!list.length) g.label('NOTHING HERE YET', 540, 280, 2, PALE);
  if (me && list.includes(me) && Math.floor(Date.now() / 350) % 2) { const [bx, by, bw, bh] = box(me), sx = Math.round(bx + (at.x - me.x) / SW * bw), sy = Math.round(by + (at.y - me.y) / SH * bh); ctx.fillStyle = '#fff'; ctx.fillRect(sx - 5, sy - 5, 10, 10); ctx.fillStyle = '#ff3a3a'; ctx.fillRect(sx - 3, sy - 3, 6, 6); }
  g.label(over ? `${over.planet.toUpperCase()}: ${over.name}` : 'CLICK A PICTURE TO GO THERE', W / 2, H - 78, over && over.name.length < 40 ? 2 : 1, over ? GOLD : PALE); g.label(page ? 'LEFT AND RIGHT: THE PIECES.   M CLOSES.' : 'UP AND DOWN: ANOTHER PLANET.   LEFT AND RIGHT: THE BIOMES.   M CLOSES.', W / 2, H - 50, 1, '#9a92b0');
  ctx.fillStyle = '#6a4a30'; ctx.fillRect(380, H - 32, 200, 22); g.label('BACK TO THE SHIP', W / 2, H - 21, 1, '#fff2d0'); ctx.fillStyle = '#6a4a30'; ctx.fillRect(590, H - 32, 110, 22); g.label('SLIDESHOW', 645, H - 21, 1, '#fff2d0');
}