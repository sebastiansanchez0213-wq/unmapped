// The pet on screen (sim/petpower.js): trotting after you, going in at a boss, the dark hands, what its powers look
// like, and its card with the R power. Square pixels only.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { PETS, activePet, bossNear } from '../sim/petpower.js';
import { PALS } from '../sim/pals.js';
import { roam } from './roam.js';
import { drawCreature } from './palpics.js';
import { iconCanvas, mimiCanvas } from './auctionicons.js';
import { allOf } from './natives.js';
import { G, rgb } from './g.js';
import { drawText, textWidth } from './pixeltext.js';
import { sfx } from './audio.js';

const P = 3; // the one pixel
const snap = v => Math.round(v / P) * P;
const dot = (g, x, y, w = P, h = w) => g.fill(snap(x), snap(y), w, h);

// ---- MIMIKYU: itself, with its two dark hands reaching out from under the costume ----

// a right hand, its long fingers hooked down, the thumb out to one side; `o` the lit rim, `d` the dark, `m` the
// violet in it, `c` the claws
const HAND = [
  '.....oooooo......',
  '...ooddddddoo....',
  '..oddmmmmddddo...',
  '.odmmmmmddddddoo.',
  '.oddmmddddddddddo',
  'oddddddddddddoddo',
  'oddoddoddoddo.odo',
  'oddoddoddoddo.oco',
  'odo.odo.odoodo.c.',
  'odo.odo.odo.odo..',
  'oco.odo.odo.oco..',
  '.c..oco.oco..c...',
  '.....c...c.......',
];
const INK = { o: '#c896ff', d: '#160826', m: '#4c2486', c: '#ffffff' };
function hand(g, x, y, flip, s = P) {
  HAND.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === '.') return;
    g.color(INK[ch]);
    g.fill(snap(x) + ((flip ? row.length - 1 - i : i) - 8) * s, snap(y) + (j - 6) * s, s, s);
  }));
}
/** An arm of shadow from (x, y) to (tx, ty), writhing, thinner toward the wrist. */
function arm(g, x, y, tx, ty, clock, seed) {
  const len = Math.hypot(tx - x, ty - y), n = Math.max(6, Math.round(len / 7)), nx = -(ty - y) / (len || 1), ny = (tx - x) / (len || 1);
  for (const [col, extra] of [['#8a4cd8', 6], ['#160826', 0]]) {
    g.color(col);
    for (let k = 0; k <= n; k++) {
      const q = k / n, wave = Math.sin(q * 7 - clock * 0.13 + seed) * 11 * Math.sin(q * Math.PI), size = snap(15 - q * 7) + extra;
      dot(g, x + (tx - x) * q + nx * wave - size / 2, y + (ty - y) * q + ny * wave - size / 2 - Math.sin(q * Math.PI) * 14, size);
    }
  }
}
/** Both hands out from under it, standing at (x, y), or reaching for `reach` = [x, y, how far 0..1]. */
function darkHands(g, x, y, clock, reach, slam) {
  g.color(20, 4, 36, 150); g.fill(snap(x) - 36, snap(y) - 6, 72, 12); g.fill(snap(x) - 24, snap(y) - 9, 48, 18);
  for (const side of [-1, 1]) {
    let hx = x + side * (62 + Math.sin(clock * 0.05 + side) * 6), hy = y - 15 + Math.sin(clock * 0.07 + side * 2) * 7;
    if (reach && (slam || side === (reach[0] < x ? -1 : 1))) {
      const [tx, ty, f] = reach;
      hx += (tx + (slam ? side * 30 : 0) - hx) * f;
      hy += (ty - (slam ? 80 * Math.sin(Math.min(1, f) * Math.PI) : 0) - hy) * f;
    }
    arm(g, x + side * 15, y - 9, hx, hy, clock, side * 2);
    hand(g, hx, hy + 9, side < 0, reach && slam ? P * 2 : P);
  }
}

/** Mimikyu itself, hopping along. */
function costume(g, x, y, clock, goingLeft, moving) {
  const img = mimiCanvas(3), hop = Math.abs(Math.sin(clock * 0.12)) * (moving ? 15 : 3), c = g.ctx;
  c.save();
  c.translate(x, y - hop);
  if (!goingLeft) c.scale(-1, 1);
  c.imageSmoothingEnabled = false;
  c.drawImage(img, -Math.round(img.width / 2), -img.height + 3);
  c.restore();
}

// ---- any pet ----

/** The ring of its own colour under it, so that it stands out on any ground, and a mote or two about it. */
function ring(g, ink, x, y, clock) {
  g.color(0, 0, 0, 110); g.fill(x - 24, y - 3, 48, 9);
  for (let k = 0; k < 14; k++) {
    const a = k / 14 * Math.PI * 2 + clock * 0.02;
    g.color(...ink, k % 2 ? 230 : 120); dot(g, x + Math.cos(a) * 30, y + 1 + Math.sin(a) * 9);
  }
  for (let k = 0; k < 2; k++) {
    const q = (clock * 0.011 + k * 0.5) % 1;
    g.color(...ink, 255 * (1 - q)); dot(g, x + Math.sin(clock * 0.03 + k * 3) * 30, y - 8 - q * 56);
    dot(g, x + Math.sin(clock * 0.03 + k * 3) * 30 - P, y - 8 - q * 56 + P, P * 3, P);
  }
}
/** The pet `id` with its feet at (x, y). */
function body(g, id, x, y, clock, goingLeft, moving) {
  const info = PETS[id];
  ring(g, info.ink, x, y, clock);
  if (PALS[id]) return drawCreature(g, id, x, y, clock, { goingLeft, trailing: true, moving });
  const img = iconCanvas(id, 3), float = id === 'au_jelly';
  const up = float ? 48 + Math.sin(clock * 0.05) * 9 : Math.abs(Math.sin(clock * 0.12)) * (moving ? 18 : 3);
  if (float) { g.color(...info.ink, 40); g.fill(x - 36, snap(y - up - 57), 72, 66); g.fill(x - 24, snap(y - up - 69), 48, 90); }
  const c = g.ctx;
  c.save(); c.translate(x, y - up);
  if (!goingLeft) c.scale(-1, 1);
  c.imageSmoothingEnabled = false;
  c.drawImage(img, -Math.round(img.width / 2), -img.height + 6);
  c.restore();
}

// ---- what its powers look like ----

const BURSTS = { burst: 90, slam: 130, web: 420 };
function effect(g, f, q, ink, fromX, fromY, x, y) {
  const col = a => g.color(...ink, a), white = a => g.color(255, 255, 255, a);
  if (BURSTS[f.kind]) {
    const r = BURSTS[f.kind] * (f.kind === 'web' ? Math.min(1, q * 8) : q), n = Math.max(20, Math.round(r / 6));
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2;
      col(f.kind === 'web' ? 150 : 255 * (1 - q)); dot(g, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.6, P * 2);
      if (f.kind === 'web' && k % 6 === 0) for (let s = 1; s < 9; s++) dot(g, x + Math.cos(a) * r * s / 9, y + Math.sin(a) * r * 0.6 * s / 9);
      else if (k % 2 === 0) { white(220 * (1 - q)); dot(g, x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.45); }
    }
  } else if (f.kind === 'bite') {
    for (let k = -1; k <= 1; k++) for (let s = 0; s < 9; s++) { col(255 * (1 - q * 0.7)); dot(g, x + k * 15 - 12 + s * 3, y - 24 + s * 6 * Math.min(1, q * 3), P * 2, P * 2); }
  } else if (f.kind === 'spit' || f.kind === 'quill') {
    const t = Math.min(1, q * 2);
    for (let s = 0; s < 6; s++) { const u = Math.max(0, t - s * 0.05); col(255 - s * 36); dot(g, fromX + (x - fromX) * u, fromY + (y - fromY) * u - Math.sin(u * Math.PI) * (f.kind === 'spit' ? 60 : 0), P * (f.kind === 'spit' ? 3 : 2)); }
    if (q > 0.5) for (let k = 0; k < 8; k++) { white(255 * (1 - q) * 2); dot(g, x + Math.cos(k) * q * 30, y + Math.sin(k * 2.3) * q * 30); }
  } else if (f.kind === 'lash' || f.kind === 'zap') {
    const out = Math.sin(Math.min(1, q) * Math.PI), n = 24;
    for (let k = 0; k <= n * out; k++) {
      const u = k / n, jag = f.kind === 'zap' ? (k % 2 ? 12 : -12) : Math.sin(u * 9 + q * 12) * 9;
      col(255); dot(g, fromX + (x - fromX) * u, fromY + (y - fromY) * u + jag, P * (f.kind === 'zap' ? 2 : 4));
      if (k % 3 === 0) { white(200); dot(g, fromX + (x - fromX) * u, fromY + (y - fromY) * u + jag); }
    }
  } else if (f.kind === 'spark') {
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, r = 12 + q * 48 + (k % 3) * 6; col(255 * (1 - q)); dot(g, x + Math.cos(a) * r, y + Math.sin(a) * r, P * 2); white(255 * (1 - q)); dot(g, x + Math.cos(a) * r, y + Math.sin(a) * r); }
  }
}

/** Your pet, and everyone else's. `inside`: aboard the ship, floating after you with your tamed animals. */
export function petsOnScreen(g, state, me, cx, cy, inside = false) {
  const list = [], clock = state.tick;
  const out = inside ? [me] : Object.values(state.players).filter(p => p.area === 'planet' && !p.deep);
  for (const player of out) {
    const id = activePet(state, player);
    if (id) {
      const info = PETS[id], fight = !inside && player.petAt, mimi = id === 'au_mimi';
      const p = fight ? { x: player.petAt.x, y: player.petAt.y, left: player.petAt.left, moving: true }
        : roam(`${player.id} ${id} ${inside}`, player.x, player.y, clock, inside ? { spread: 50 } : {});
      const x = Math.round(p.x - cx), y = Math.round(p.y - cy) + 27; // (its feet)
      const f = player.petFx && clock - player.petFx.at < player.petFx.life && !inside ? player.petFx : null;
      const q = f ? (clock - f.at) / f.life : 0;
      list.push({ id: `pet-${player.id}`, y: p.y + (fight ? 300 : 0), draw: () => {
        if (!mimi) body(g, id, x, y, clock + player.id * 7, p.left, p.moving);
        else {
          const grab = f && (f.kind === 'grab' || f.kind === 'slam');
          const haul = player.petPull;
          darkHands(g, x, y, clock, haul ? [haul.x - cx, haul.y - cy, 1] : grab ? [f.tx - cx, f.ty - cy, Math.sin(Math.min(1, q * 1.2) * Math.PI)] : null, f?.kind === 'slam');
          costume(g, x, y, clock, p.left, p.moving); // drawn over the roots of its arms
        }
        if (player.petShield > 0) for (let k = 0; k < 24; k++) { // the ward about you
          const a = k / 24 * Math.PI * 2 + clock * 0.05;
          g.color(...info.ink, player.petShield < 45 && clock % 10 < 5 ? 80 : 230); dot(g, player.x - cx + Math.cos(a) * 36, player.y - cy + Math.sin(a) * 42, P * 2);
        }
      } });
      if (f) list.push({ id: `petfx-${player.id}`, y: f.ty - cy > y ? f.ty + 200 : p.y + 200, draw: () => effect(g, f, q, info.ink, x, y - 30, f.tx - cx, f.ty - cy) });
    }
  }
  if (inside) (state.pets ?? []).forEach(([, , from, which], i) => { // your tamed animals float along too
    const at = roam(` tame ${i}`, me.x - 60 - i % 4 * 50, me.y - Math.floor(i / 4) * 34, clock, { keep: 0, spread: 50 });
    list.push({ id: `tame-${i}`, y: at.y, draw: () => allOf(from)[which]?.draw(g, Math.round(at.x - cx), Math.round(at.y - cy) + 26, clock + i * 4, at.left) });
  });
  return list;
}

/** Just the pet, small, standing on (x, y): for the card, and the Bug's desktop. */
export function petFace(g, id, x, y, clock) {
  if (id === 'au_mimi') { const img = mimiCanvas(2); g.ctx.imageSmoothingEnabled = false; return g.ctx.drawImage(img, x - Math.round(img.width / 2), y - img.height); }
  if (PALS[id]) return drawCreature(g, id, x, y, clock, { trailing: true, moving: false });
  const img = iconCanvas(id, 3);
  g.ctx.imageSmoothingEnabled = false;
  g.ctx.drawImage(img, x - 27, y - 45);
}

// ---- its card: what R will do now ----

const card = slot => [slot[0], slot[1] - 68, 196, slot[3]]; // above the two moves
const swap = slot => [slot[0], slot[1] - 89, 196, 17];
const inside = (x, y, [bx, by, bw, bh]) => x >= bx && x < bx + bw && y >= by && y < by + bh;
let slotAt = [750, 574, 94, 56]; // as moveart.js places its first slot
let had = '';

/** P swaps, R (or a click on the card) uses. Clicks on the card are added to `out.used`. */
export function petInput(input, state, player, view, out) {
  if (player.area !== 'planet' || player.deep) return;
  const id = activePet(state, player), on = [];
  for (const c of input.clicks) {
    if (id && inside(c.x, c.y, card(slotAt))) { on.push('use'); out.used.add(c); }
    else if (id && inside(c.x, c.y, swap(slotAt))) { on.push('next'); out.used.add(c); }
  }
  if (input.pressed.has('p') || on.includes('next')) { out.push({ type: 'petNext' }); sfx('select', 60); }
  if (input.pressed.has('r') || on.includes('use')) {
    const at = !on.length && input.mouse && Number.isFinite(input.mouse.x) ? view?.(input.mouse) : null;
    out.push({ type: 'petUse', ...(at ? { ax: Math.round(at.x), ay: Math.round(at.y) } : {}) });
    if (id) sfx('glint', 80);
  }
}

export function hudPet(ctx, state, player, slot) {
  slotAt = slot;
  if (player.area !== 'planet' || player.deep) return;
  const id = activePet(state, player);
  if (!id) return;
  const info = PETS[id], fight = !!bossNear(state, player), way = fight ? 'fight' : 'out', power = info[way];
  const r = card(slot), s = swap(slot), g = new G(ctx);
  const edge = fight ? '#ff5470' : rgb(...info.ink);
  const box = (b, fill) => { ctx.fillStyle = edge; ctx.fillRect(b[0] - 3, b[1] - 3, b[2] + 6, b[3] + 6); ctx.fillStyle = fill; ctx.fillRect(...b); };
  box(r, 'rgba(14,12,34,0.94)');
  box(s, 'rgba(14,12,34,0.94)');
  const fits = text => (textWidth(text, 2) <= r[2] - 66 ? 2 : 1);
  drawText(ctx, `P: ${info.name}`, Math.round(s[0] + s[2] / 2 - textWidth(`P: ${info.name}`, 1) / 2), s[1] + 4, 1, '#fff');
  // its face
  ctx.save();
  ctx.beginPath(); ctx.rect(r[0], r[1], 56, r[3]); ctx.clip();
  petFace(g, id, r[0] + 30, r[1] + 48, state.tick);
  ctx.restore();
  drawText(ctx, 'R', r[0] + r[2] - 14, r[1] + 5, 2, '#ffd65a');
  drawText(ctx, fight ? 'FIGHT' : 'PET', r[0] + 60, r[1] + 9, 1, fight ? '#ff8aa0' : 'rgb(170,180,220)');
  drawText(ctx, power.name, r[0] + 60, r[1] + 30, fits(power.name), '#fff');
  const cool = player.petCool?.[way] ?? 0;
  if (cool > 0) { ctx.fillStyle = 'rgba(0,0,0,0.66)'; ctx.fillRect(r[0], r[1], r[2], Math.round(r[3] * cool / power.cool)); }
  // for a little after it changes, what its two powers are
  const key = `${id} ${way}`;
  if (key !== had.key) had = { key, at: state.tick };
  if (state.tick - had.at < 200 && state.tick >= had.at) {
    const text = power.about.toUpperCase(), w = textWidth(text, 1) + 20, x = W - w - 12;
    ctx.fillStyle = 'rgba(14,12,34,0.92)'; ctx.fillRect(x, s[1] - 26, w, 19);
    drawText(ctx, text, x + 10, s[1] - 20, 1, '#ffd65a');
  }
}
