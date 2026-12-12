// Abilities. Everyone starts with a SLASH and a DASH, in two slots (keys Z and C). Three more lie hidden on the planets: walk to one and
// press 1 or 2 to swap it for one of yours, and the one you gave up stays lying there. They are aimed with the mouse; click a creature to
// lock on to it. Plain state, no drawing.

import { WORLDS } from './worlds.js';
import { targets } from './movehits.js';

// id: [name, what it does, ticks before it can be used again, colour]
export const MOVES = {
  slash: ['SLASH', 'A quick cut toward where you aim.', 22, [235, 244, 255]],
  dash: ['DASH', 'Burst forward the way you are moving.', 45, [150, 215, 255]],
  homing: ['HOMING SHOTS', 'Three bolts that curve in on your target.', 75, [190, 120, 255]],
  grapple: ['GRAPPLE', 'Hook a creature and drag it to you.', 80, [235, 190, 110]],
  fire: ['FIREBALL', 'Lob fire. It bursts and the ground burns.', 120, [255, 130, 40]],
};
export const MOVE_IDS = Object.keys(MOVES);
/** Where the hidden ones lie. */
export const HIDDEN = { Stormloom: ['homing', 'grapple'], Corona: ['fire'] };
export const RANGE = 460;

export function kit(player) {
  const k = (player.kit ??= { slots: ['slash', 'dash'], cool: [0, 0], n: 0 });
  for (const i of [0, 1]) if (!MOVES[k.slots[i]]) k.slots[i] = i ? 'dash' : 'slash'; // (an ability that has since been taken out)
  return k;
}

const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const world = state => WORLDS[state.landed];
const free = (state, x, y, player) => !world(state)?.solid?.(state.worlds[state.landed], x, y, player);
/** Move as far that way as the ground allows. */
function slide(state, p, dx, dy, far) {
  for (let i = 0; i < far; i += 8) {
    if (free(state, p.x + dx * 8, p.y, p)) p.x += dx * 8;
    if (free(state, p.x, p.y + dy * 8, p)) p.y += dy * 8;
  }
}

export function spots(state) {
  const name = state.landed, list = HIDDEN[name];
  if (!list) return null;
  const all = (state.moveSpots ??= {});
  if (all[name]?.every(s => MOVES[s.id]) && all[name].length === list.length) return all[name];
  const p = Object.values(state.players).find(q => q.area === 'planet');
  if (!p || !world(state)) return null;
  all[name] = list.map((id, k) => {
    for (let n = 0; n < 60; n++) {
      const a = k * 2.4 + n * 0.83 + name.length, r = 700 + k * 420 + (n % 7) * 90, x = Math.round(p.x + Math.cos(a) * r), y = Math.round(p.y + Math.sin(a) * r);
      if (free(state, x, y, p) && free(state, x + 40, y, p) && free(state, x, y + 40, p)) return { id, x, y };
    }
    return { id, x: Math.round(p.x + 80 + k * 70), y: Math.round(p.y + 90) };
  });
  return all[name];
}
export const nearSpot = (state, p) => (p.area === 'planet' ? spots(state)?.find(s => Math.hypot(s.x - p.x, s.y - p.y) < 70) : null);

function add(state, o) {
  const f = { t: 0, on: state.landed, n: (state.moveN = (state.moveN ?? 0) + 1), ...o };
  (state.moveFx ??= []).push(f);
  if (state.moveFx.length > 90) state.moveFx.shift();
  return f;
}

const crew = state => Object.values(state.players).filter(q => q.area === 'planet' && !q.deep);
/** A blow on one creature: it is shoved away from (x, y), hurt, and a burst marks the spot. */
function strike(state, p, t, x, y, push, col) {
  const d = Math.hypot(t.x - x, t.y - y) || 1;
  t.push?.((t.x - x) / d * push, (t.y - y) / d * push);
  t.hit?.(p, crew(state));
  add(state, { kind: 'impact', x: t.x, y: t.y - 14, life: 16, col, lift: p.lift ?? 0, on: state.landed });
}
/** Everything within r of (x, y). */
function blast(state, p, x, y, r, push, col) {
  if (p.area !== 'planet') return;
  for (const t of targets(state)) if (Math.hypot(t.x - x, t.y - y) <= r + t.r) strike(state, p, t, x, y, push, col);
}

/** What and where this cast is aimed: the locked creature, or the one under the mouse, or the mouse itself. */
function aim(state, p, c) {
  const all = p.area === 'planet' ? targets(state) : [], k = kit(p);
  let t = all.find(q => q.key === k.lock && Math.hypot(q.x - p.x, q.y - p.y) < 700);
  const mouse = Number.isFinite(c.ax) && Number.isFinite(c.ay);
  if (!t) {
    let best = mouse ? 60 : 420;
    for (const q of all) {
      const d = mouse ? Math.hypot(q.x - c.ax, q.y - 14 - c.ay) - q.r : Math.hypot(q.x - p.x, q.y - p.y);
      if (d < best && Math.hypot(q.x - p.x, q.y - p.y) < RANGE + 80) { best = d; t = q; }
    }
  }
  const face = DIRS[p.face] ?? [0, 1];
  let x = t ? t.x : mouse ? c.ax : p.x + face[0] * 220, y = t ? t.y : mouse ? c.ay : p.y + face[1] * 220;
  const far = Math.hypot(x - p.x, y - p.y);
  if (!t && far > RANGE) { x = p.x + (x - p.x) / far * RANGE; y = p.y + (y - p.y) / far * RANGE; }
  const d = Math.hypot(x - p.x, y - p.y), dx = d > 8 ? (x - p.x) / d : face[0], dy = d > 8 ? (y - p.y) / d : face[1];
  return { t, x, y, dx, dy };
}

function use(state, p, c) {
  const slot = c.slot ? 1 : 0, k = kit(p), id = k.slots[slot];
  if (k.cool[slot] > 0 || (p.area !== 'planet' && p.area !== 'deck') || p.deep || p.mini?.id) return;
  k.cool[slot] = MOVES[id][2];
  k.n++;
  const a = aim(state, p, c), deck = p.area === 'deck';
  const base = { x: p.x, y: p.y, who: p.id, lift: deck ? 0 : p.lift ?? 0, on: deck ? 'deck' : state.landed };
  const face = () => { p.face = Math.abs(a.dx) > Math.abs(a.dy) ? (a.dx < 0 ? 'left' : 'right') : a.dy < 0 ? 'up' : 'down'; };
  if (id === 'dash') { // the way you are walking; standing still, toward the mouse
    const kx = p.keys?.x ?? 0, ky = p.keys?.y ?? 0, d = Math.hypot(kx, ky);
    const dx = d ? kx / d : a.dx, dy = d ? ky / d : a.dy;
    add(state, { ...base, kind: 'dash', dx, dy, face: p.face, life: 26, trail: [[p.x, p.y]] });
    if (deck) { p.vx = dx * 9; p.vy = dy * 9; }
    return;
  }
  face();
  if (id === 'slash') {
    add(state, { ...base, kind: 'slash', angle: Math.atan2(a.dy, a.dx), flip: k.n % 2 ? 1 : -1, life: 16 });
    if (!deck) {
      slide(state, p, a.dx, a.dy, 24);
      for (const t of targets(state)) {
        const d = Math.hypot(t.x - p.x, t.y - p.y);
        if (d <= 100 + t.r && (d < 50 || ((t.x - p.x) * a.dx + (t.y - p.y) * a.dy) / d > 0.2)) strike(state, p, t, p.x, p.y, 46, 'slash');
      }
    }
  } else if (id === 'homing') {
    [-1, 0.15, 1].forEach((side, i) => add(state, {
      ...base, kind: 'bolt', key: a.t?.key, sx: p.x, sy: p.y - 24, tx: a.x, ty: a.y - (a.t ? 14 : 0), y: p.y - 24,
      mx: p.x + a.dx * 70 - a.dy * side * 190, my: p.y - 24 + a.dy * 70 + a.dx * side * 190 - 40,
      dur: 28 + i * 7, life: 28 + i * 7, trail: [],
    }));
  } else if (id === 'grapple') {
    add(state, { ...base, kind: 'hook', key: a.t?.key, tx: a.x, ty: a.y - 14, hx: p.x, hy: p.y - 20, s: 'out', life: 400 });
  } else if (id === 'fire') {
    const dur = 24 + Math.round(Math.hypot(a.x - p.x, a.y - p.y) / 40);
    add(state, { ...base, kind: 'fireball', key: a.t?.key, sx: p.x, sy: p.y, tx: a.x, ty: a.y, z: 26, dur, life: dur, trail: [] });
  }
}

/** True if the command was about abilities. */
export function movesCommand(state, player, c) {
  if (c.type === 'move') { use(state, player, c); return true; }
  if (c.type === 'moveLock') { kit(player).lock = c.key ?? null; return true; }
  if (c.type === 'moveSwap') { // take the one lying here in place of one of yours, which is left in its stead
    const s = nearSpot(state, player), k = kit(player), slot = c.slot ? 1 : 0;
    if (s && !k.slots.includes(s.id)) { const old = k.slots[slot]; k.slots[slot] = s.id; k.cool[slot] = 0; s.id = old; }
    return true;
  }
  if (c.type === 'moveAdmin' && MOVES[c.id]) { // the admin's I menu
    const k = kit(player), slot = c.slot ? 1 : 0, other = 1 - slot;
    if (k.slots[other] === c.id) k.slots[other] = k.slots[slot];
    k.slots[slot] = c.id; k.cool[slot] = 0;
    return true;
  }
  return false;
}

/** One tick of one thing in the air. */
function step(state, f) {
  f.t++;
  const p = state.players[f.who];
  if (!p) return;
  const found = () => (f.key && f.on === state.landed ? targets(state).find(t => t.key === f.key) : null);
  if (f.kind === 'dash') {
    if (f.t <= 12) {
      if (p.area === 'planet') slide(state, p, f.dx, f.dy, 16);
      f.trail.push([p.x, p.y]);
    }
  } else if (f.kind === 'bolt') {
    const t = found();
    if (t) { f.tx = t.x; f.ty = t.y - 14; }
    const u = Math.min(1, f.t / f.dur), e = u * u * (1.6 - 0.6 * u), v = 1 - e; // slow out, hard in
    f.trail.push([f.x, f.y]);
    if (f.trail.length > 9) f.trail.shift();
    f.x = v * v * f.sx + 2 * v * e * f.mx + e * e * f.tx;
    f.y = v * v * f.sy + 2 * v * e * f.my + e * e * f.ty;
    if (f.t >= f.dur) {
      if (t) strike(state, p, t, p.x, p.y, 26, 'bolt');
      else {
        add(state, { kind: 'impact', x: f.tx, y: f.ty, life: 16, col: 'bolt', lift: f.lift, on: f.on });
        if (p.area === 'planet') blast(state, p, f.tx, f.ty + 14, 34, 20, 'bolt');
      }
      add(state, { kind: 'scorch', x: f.tx, y: f.ty + 14, life: 90, lift: f.lift, on: f.on, col: 'bolt' });
    }
  } else if (f.kind === 'hook') {
    const hx = p.x, hy = p.y - 20, t = found();
    if (f.s === 'out') {
      if (t) { f.tx = t.x; f.ty = t.y - 14; }
      const d = Math.hypot(f.tx - f.hx, f.ty - f.hy);
      if (d <= 30) {
        f.st = 0;
        if (t?.pull) { f.s = 'reel'; add(state, { kind: 'impact', x: f.tx, y: f.ty, life: 14, col: 'hook', lift: f.lift, on: f.on }); }
        else { f.s = 'back'; if (t) strike(state, p, t, p.x, p.y, 0, 'hook'); else add(state, { kind: 'dust', x: f.tx, y: f.ty + 14, life: 20, lift: f.lift, on: f.on }); }
      } else { f.hx += (f.tx - f.hx) / d * 30; f.hy += (f.ty - f.hy) / d * 30; }
      if (f.t > 40) f.s = 'back';
    } else if (f.s === 'reel') {
      if (!t) { f.s = 'back'; return; }
      p.frozen = Math.max(p.frozen ?? 0, 2); // you stand your ground; it is the other one that comes
      f.st++;
      const d = Math.hypot(t.x - p.x, t.y - p.y), go = Math.min(3 + f.st * 1.3, 17); // the line takes up, then yanks
      if (d <= 66 || f.st > 80) { strike(state, p, t, p.x, p.y, 16, 'hook'); add(state, { kind: 'dust', x: t.x, y: t.y, life: 20, lift: f.lift, on: f.on }); f.t = f.life; return; }
      const x = t.x + (p.x - t.x) / d * go, y = t.y + (p.y - t.y) / d * go;
      t.pull(x, y);
      t.hold?.(30);
      f.hx = x; f.hy = y - 14;
      if (f.st % 4 === 0) add(state, { kind: 'dust', x, y, life: 14, lift: f.lift, on: f.on });
    } else {
      const d = Math.hypot(hx - f.hx, hy - f.hy);
      if (d <= 40) f.t = f.life;
      else { f.hx += (hx - f.hx) / d * 38; f.hy += (hy - f.hy) / d * 38; }
    }
  } else if (f.kind === 'fireball') {
    const t = found();
    if (t) { f.tx = t.x; f.ty = t.y; }
    const u = Math.min(1, f.t / f.dur);
    f.trail.push([f.x, f.y - f.z]);
    if (f.trail.length > 10) f.trail.shift();
    f.x = f.sx + (f.tx - f.sx) * u;
    f.y = f.sy + (f.ty - f.sy) * u;
    f.z = 26 * (1 - u) + Math.sin(u * Math.PI) * 120;
    if (f.t >= f.dur) {
      add(state, { kind: 'boom', x: f.tx, y: f.ty, life: 34, lift: f.lift, on: f.on });
      add(state, { kind: 'burn', x: f.tx, y: f.ty, life: 160, lift: f.lift, on: f.on, who: f.who });
      blast(state, p, f.tx, f.ty, 80, 70, 'fire');
    }
  } else if (f.kind === 'burn' && f.t % 36 === 0 && f.t < 150) blast(state, p, f.x, f.y, 62, 0, 'fire');
}

/** Once a tick: cooldowns, and everything still in the air. */
export function movesTick(state) {
  for (const p of Object.values(state.players)) if (p.kit) p.kit.cool = p.kit.cool.map(c => Math.max(0, c - 1));
  spots(state);
  if (!state.moveFx?.length) return;
  for (const f of [...state.moveFx]) step(state, f);
  state.moveFx = state.moveFx.filter(f => f.t < f.life && (f.on === state.landed || f.on === 'deck'));
}