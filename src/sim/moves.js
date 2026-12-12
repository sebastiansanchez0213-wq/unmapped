// Abilities. Everyone starts with a SLASH and a DASH, in two slots (keys Z and C). More lie hidden on the planets: walk to one and press
// 1 or 2 to swap it for one of yours, and the one you gave up stays lying there. There are only ever two. Plain state, no drawing.

import { WORLDS } from './worlds.js';
import { FLIERS, flierAt } from './stormloom.js';
import { enemies } from './movehits.js';

// id: [name, what it does, ticks before it can be used again, colour]
export const MOVES = {
  slash: ['SLASH', 'A quick cut in front of you.', 24, [240, 244, 255]],
  dash: ['DASH', 'Shoot forward a short way.', 45, [180, 220, 255]],
  homing: ['HOMING SHOTS', 'Three bolts that turn and chase the nearest creature.', 70, [200, 120, 255]],
  fire: ['FIRE', 'A trail of flames that keeps burning where you were.', 120, [255, 120, 40]],
  water: ['WATER', 'A wide wave that shoves everything back.', 90, [70, 170, 240]],
  earth: ['EARTH', 'A ring of rock bursts up round you.', 140, [170, 130, 80]],
  air: ['AIR', 'A gust that blows things away and throws you forward.', 80, [220, 250, 240]],
  blink: ['BLINK', 'Be somewhere else, past anything in the way.', 75, [150, 110, 255]],
  spin: ['SPIN SLASH', 'Cut everything round you at once.', 60, [255, 250, 180]],
  pound: ['GROUND POUND', 'Jump, then slam down with a shockwave.', 100, [200, 160, 120]],
  boomerang: ['BOOMERANG', 'A blade that flies out and comes back, cutting both ways.', 80, [255, 210, 90]],
  spark: ['CHAIN SPARK', 'Lightning that jumps from one creature to the next.', 90, [255, 240, 90]],
  shards: ['GLASS SHARDS', 'A fan of sharp glass.', 55, [180, 230, 255]],
  lantern: ['LANTERN BOMB', 'Lob a lamp. It glows, then bursts.', 110, [255, 220, 110]],
  snag: ['TIME SNAG', 'Stop the nearest creature dead for a while.', 160, [120, 230, 200]],
  well: ['GRAVITY WELL', 'A spot that drags everything into a heap.', 150, [120, 80, 200]],
  frost: ['FROST NOVA', 'A burst of cold that freezes all round you.', 150, [190, 240, 255]],
  meteor: ['METEOR', 'Call a burning rock down ahead of you.', 180, [255, 90, 60]],
  vines: ['VINE SNARE', 'Vines that hold whatever walks into them.', 110, [90, 200, 110]],
  echo: ['ECHO', 'Leave a copy of yourself that bursts a moment later.', 90, [160, 200, 255]],
  orbit: ['ORBIT ORBS', 'Three orbs circle you and cut what they touch.', 200, [255, 150, 210]],
  grapple: ['GRAPPLE', 'Fire a line and yank yourself along it.', 70, [200, 180, 150]],
  bubble: ['BUBBLE SHIELD', 'A bubble that shoves away anything that comes close.', 220, [140, 220, 255]],
  tornado: ['TORNADO', 'A spinning wind that wanders off and flings what it meets.', 150, [190, 210, 200]],
  starfall: ['STARFALL', 'Stars drop all over the ground ahead.', 190, [255, 230, 150]],
  mine: ['SPRING MINE', 'Leave it on the ground. It bursts when something treads near.', 80, [255, 110, 160]],
  swarm: ['FIREFLY SWARM', 'A cloud of fireflies that hunts on its own.', 160, [190, 255, 110]],
  quake: ['QUAKE LINE', 'Split the ground in a long line ahead.', 140, [210, 150, 90]],
  rainbow: ['RAINBOW DASH', 'A long, fast dash that leaves colours that cut.', 110, [255, 120, 190]],
  thunder: ['THUNDERCLAP', 'One huge clap that stops everything near.', 220, [255, 255, 180]],
  mirror: ['MIRROR RUSH', 'Two copies of you rush out to both sides and strike.', 100, [200, 230, 255]],
  beam: ['SUN BEAM', 'A straight beam of light through everything ahead.', 130, [255, 245, 160]],
};
export const MOVE_IDS = Object.keys(MOVES);
/** Where the hidden ones lie: which planet holds what. */
export const HIDDEN = {
  Stormloom: ['water', 'air', 'shards', 'lantern', 'vines', 'bubble', 'swarm', 'thunder'],
  Flesheng: ['spin', 'pound', 'echo', 'grapple'],
  Corona: ['fire', 'beam', 'meteor', 'starfall'],
  Derma: ['earth', 'boomerang', 'quake'],
  Circuitra: ['spark', 'homing', 'orbit', 'mine'],
  Osseon: ['blink', 'well', 'tornado'],
  Tempus: ['snag', 'frost', 'rainbow', 'mirror'],
};

export const kit = player => (player.kit ??= { slots: ['slash', 'dash'], cool: [0, 0], n: 0 });

const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const aim = p => { const k = p.keys ?? {}; if (k.x || k.y) { const d = Math.hypot(k.x, k.y); return [k.x / d, k.y / d]; } return DIRS[p.face] ?? [0, 1]; };
const world = state => WORLDS[state.landed];
const free = (state, x, y, player) => !world(state)?.solid?.(state.worlds[state.landed], x, y, player);
/** Move as far that way as the ground allows. */
function slide(state, p, dx, dy, far) {
  for (let i = 0; i < far; i += 8) {
    if (free(state, p.x + dx * 8, p.y, p)) p.x += dx * 8;
    if (free(state, p.x, p.y + dy * 8, p)) p.y += dy * 8;
  }
}

/** Where the hidden ability items are on the planet under the ship: found once, from where you first stand, and kept. */
export function spots(state) {
  const name = state.landed, list = HIDDEN[name];
  if (!list) return null;
  const all = (state.moveSpots ??= {});
  if (all[name]) return all[name];
  const p = Object.values(state.players).find(q => q.area === 'planet');
  if (!p || !world(state)) return null;
  all[name] = list.map((id, k) => {
    for (let n = 0; n < 60; n++) {
      const a = k * 2.4 + n * 0.83 + name.length, r = 700 + k * 260 + (n % 7) * 90, x = Math.round(p.x + Math.cos(a) * r), y = Math.round(p.y + Math.sin(a) * r);
      if (free(state, x, y, p) && free(state, x + 40, y, p) && free(state, x, y + 40, p)) return { id, x, y };
    }
    return { id, x: Math.round(p.x + 80 + k * 70), y: Math.round(p.y + 90) };
  });
  return all[name];
}
export const nearSpot = (state, p) => (p.area === 'planet' ? spots(state)?.find(s => Math.hypot(s.x - p.x, s.y - p.y) < 70) : null);

/** Hit whatever lives there: knock it away from (x, y), hurt what can be hurt, and hold it for `hold` ticks. */
function strikeAt(state, p, x, y, r, push, hold = 0) {
  if (p?.area === 'deck') return 0;
  const ws = state.worlds?.[state.landed];
  let hit = 0;
  if (!ws) return 0;
  if (state.landed === 'Stormloom') {
    FLIERS.forEach((_, k) => {
      const f = flierAt(k, state.tick, ws), d = Math.hypot(f.x - x, f.y - y);
      if (d > r) return;
      const c = ((ws.cl ??= {})[k] ??= { ox: 0, oy: 0, mood: 0 }), ux = (f.x - x) / (d || 1), uy = (f.y - y) / (d || 1);
      c.ox += ux * push; c.oy += uy * push; c.mood = 1; hit++;
      if (hold) c.held = { until: state.tick + hold, x: f.x, y: f.y };
    });
  }
  const out = Object.values(state.players).filter(q => q.area === 'planet' && !q.deep);
  for (const e of enemies(state)) {
    const d = Math.hypot(e.x - x, e.y - y);
    if (d > r + e.r) continue;
    if (hold) e.hold?.(hold);
    if (e.push && d > 0) e.push((e.x - x) / d * push, (e.y - y) / d * push);
    e.hit(p, out);
    hit++;
  }
  return hit;
}

/** The nearest creature to (x, y) within r, as [x, y]. */
function nearest(state, x, y, r, skip = []) {
  const ws = state.worlds?.[state.landed];
  let best = null, d = r;
  if (!ws) return null;
  const look = (px, py, key) => { const e = Math.hypot(px - x, py - y); if (e < d && !skip.includes(key)) { d = e; best = [px, py, key]; } };
  if (state.landed === 'Stormloom') FLIERS.forEach((_, k) => { const f = flierAt(k, state.tick, ws); look(f.x, f.y, 'f' + k); });
  for (const e of enemies(state)) look(e.x, e.y, e.key);
  return best;
}

const add = (state, o) => { (state.moveFx ??= []).push({ t: 0, on: state.landed, ...o }); if (state.moveFx.length > 80) state.moveFx.shift(); };

function use(state, p, slot) {
  const k = kit(p), id = k.slots[slot];
  if (k.cool[slot] > 0 || (p.area !== 'planet' && p.area !== 'deck') || p.deep || p.mini?.id) return; // (p.talk stays set after a talk is over, so it says nothing here)
  k.cool[slot] = MOVES[id][2];
  k.n++;
  const [dx, dy] = aim(p), at = { x: p.x, y: p.y, dx, dy, who: p.id }, ahead = d => [p.x + dx * d, p.y + dy * d];
  const fx = (kind, more = {}) => add(state, { kind, ...at, ...more });
  const hit = (x, y, r, push, hold) => strikeAt(state, p, x, y, r, push, hold);
  if (p.area === 'deck') { // aboard: the same picture, and the ones that move you give you a kick off (nothing here to hurt)
    add(state, { kind: id === 'slash' ? 'slash' : id === 'spin' ? 'spin' : 'streak', ...at, on: 'deck', life: id === 'slash' ? 12 : 18 });
    if (['dash', 'blink', 'grapple', 'rainbow', 'air'].includes(id)) { p.vx = dx * 9; p.vy = dy * 9; }
    return;
  }
  if (id === 'slash') { fx('slash', { life: 12 }); hit(...ahead(50), 80, 60); }
  else if (id === 'dash') { fx('streak', { life: 16 }); slide(state, p, dx, dy, 190); }
  else if (id === 'spin') { fx('spin', { life: 18 }); hit(p.x, p.y, 130, 90); }
  else if (id === 'homing') for (const s of [-0.7, 0, 0.7]) fx('homing', { life: 120, vx: (dx - dy * s) * 6, vy: (dy + dx * s) * 6 });
  else if (id === 'shards') for (const s of [-0.5, -0.25, 0, 0.25, 0.5]) fx('shard', { life: 36, vx: (dx - dy * s) * 11, vy: (dy + dx * s) * 11 });
  else if (id === 'boomerang') fx('boomerang', { life: 70, vx: dx * 11, vy: dy * 11 });
  else if (id === 'fire') fx('fire', { life: 130 });
  else if (id === 'water') fx('wave', { life: 34, vx: dx * 9, vy: dy * 9 });
  else if (id === 'earth') { fx('rocks', { life: 70 }); hit(p.x, p.y, 120, 130, 40); }
  else if (id === 'air') { fx('gust', { life: 24 }); hit(...ahead(90), 150, 220); slide(state, p, dx, dy, 110); }
  else if (id === 'blink') { fx('puff', { life: 20 }); for (let d = 280; d > 40; d -= 20) if (free(state, p.x + dx * d, p.y + dy * d, p)) { p.x += dx * d; p.y += dy * d; break; } add(state, { kind: 'puff', x: p.x, y: p.y, life: 20 }); }
  else if (id === 'pound') fx('pound', { life: 34 });
  else if (id === 'spark') { const chain = [[p.x, p.y]], seen = []; let [x, y] = [p.x, p.y]; for (let i = 0; i < 4; i++) { const n = nearest(state, x, y, 320, seen); if (!n) break; [x, y] = n; seen.push(n[2]); chain.push([x, y]); hit(x, y, 20, 40, 30); } if (chain.length === 1) chain.push(ahead(160)); fx('spark', { life: 16, chain }); }
  else if (id === 'lantern') fx('lantern', { life: 60, tx: p.x + dx * 220, ty: p.y + dy * 220 });
  else if (id === 'snag') { const n = nearest(state, p.x, p.y, 420); if (n) { hit(n[0], n[1], 20, 0, 260); fx('snag', { life: 260, x: n[0], y: n[1] }); } else k.cool[slot] = 20; }
  else if (id === 'well') { const [x, y] = ahead(180); fx('well', { life: 90, x, y }); }
  else if (id === 'frost') { fx('frost', { life: 40 }); hit(p.x, p.y, 200, 0, 180); }
  else if (id === 'meteor') { const [x, y] = ahead(220); fx('meteor', { life: 56, x, y }); }
  else if (id === 'vines') { const [x, y] = ahead(110); fx('vines', { life: 240, x, y }); }
  else if (id === 'echo') fx('echo', { life: 45 });
  else if (id === 'grapple') { const [x, y] = [p.x, p.y]; slide(state, p, dx, dy, 340); add(state, { kind: 'line', x, y, tx: p.x, ty: p.y, life: 14 }); hit(p.x, p.y, 70, 60); }
  else if (id === 'bubble') fx('bubble', { life: 160 });
  else if (id === 'thunder') { fx('thunder', { life: 30 }); hit(p.x, p.y, 420, 40, 150); }
  else if (id === 'mirror') { fx('mirror', { life: 26 }); for (const d of [-1, 1]) for (let i = 1; i <= 3; i++) hit(p.x - dy * d * i * 70, p.y + dx * d * i * 70, 55, 60); }
  else if (id === 'tornado') fx('tornado', { life: 150, vx: dx * 3.5, vy: dy * 3.5 });
  else if (id === 'starfall') { const [x, y] = ahead(230); fx('stars', { life: 80, x, y }); }
  else if (id === 'mine') fx('mine', { life: 600 });
  else if (id === 'swarm') fx('flies', { life: 240 });
  else if (id === 'quake') { fx('quake', { life: 50 }); for (let d = 60; d < 480; d += 60) hit(...ahead(d), 60, 70, 30); }
  else if (id === 'rainbow') { const [x, y] = [p.x, p.y]; slide(state, p, dx, dy, 340); add(state, { kind: 'rainbow', x, y, tx: p.x, ty: p.y, who: p.id, life: 60 }); }
  else if (id === 'orbit') fx('orbit', { life: 180 });
  else if (id === 'beam') { fx('beam', { life: 22 }); for (let d = 40; d < 520; d += 60) hit(...ahead(d), 45, 40); }
}

/** True if the command was about abilities. */
export function movesCommand(state, player, c) {
  if (c.type === 'move') { use(state, player, c.slot ? 1 : 0); return true; }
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

/** Once a tick: cooldowns, and everything still in the air. */
export function movesTick(state) {
  const crew = Object.values(state.players);
  for (const p of crew) if (p.kit) p.kit.cool = p.kit.cool.map(c => Math.max(0, c - 1));
  spots(state);
  if (!state.moveFx?.length) return;
  for (const f of state.moveFx) {
    f.t++;
    const p = state.players[f.who], hit = (r, push, hold) => (p ? strikeAt(state, p, f.x, f.y, r, push, hold) : 0);
    if (f.kind === 'homing') {
      const n = nearest(state, f.x, f.y, 420);
      if (n && f.t > 8) { const d = Math.hypot(n[0] - f.x, n[1] - f.y) || 1; f.vx += (n[0] - f.x) / d * 0.9; f.vy += (n[1] - f.y) / d * 0.9; const v = Math.hypot(f.vx, f.vy); if (v > 9) { f.vx *= 9 / v; f.vy *= 9 / v; } }
      f.x += f.vx; f.y += f.vy;
      if (hit(30, 50)) f.t = f.life;
    } else if (f.kind === 'shard') { f.x += f.vx; f.y += f.vy; if (hit(28, 40)) f.t = f.life; }
    else if (f.kind === 'boomerang') { if (p && f.t > 26) { const d = Math.hypot(p.x - f.x, p.y - f.y) || 1; f.vx += (p.x - f.x) / d * 1.2; f.vy += (p.y - f.y) / d * 1.2; if (d < 30) f.t = f.life; } f.x += f.vx; f.y += f.vy; if (f.t % 6 === 0) hit(44, 45); }
    else if (f.kind === 'wave') { f.x += f.vx; f.y += f.vy; if (f.t % 4 === 0) hit(90, 50); }
    else if (f.kind === 'fire') { if (p && f.t < 80 && f.t % 6 === 0) (f.trail ??= []).push([p.x, p.y]); if (f.t % 20 === 0) for (const [x, y] of f.trail ?? []) strikeAt(state, p, x, y, 40, 30); }
    else if (f.kind === 'pound') { if (f.t === 24) hit(180, 140, 40); }
    else if (f.kind === 'lantern') { if (f.t < 30) { f.x += (f.tx - f.x) / (30 - f.t + 1); f.y += (f.ty - f.y) / (30 - f.t + 1); } if (f.t === 48) hit(150, 120, 30); }
    else if (f.kind === 'well') { if (f.t % 3 === 0) hit(260, -9); }
    else if (f.kind === 'meteor') { if (f.t === 40) hit(160, 160, 40); }
    else if (f.kind === 'vines') { if (f.t % 15 === 0) hit(80, 0, 20); }
    else if (f.kind === 'echo') { if (f.t === 34) hit(140, 110); }
    else if (f.kind === 'bubble' && p) { f.x = p.x; f.y = p.y; if (f.t % 5 === 0) hit(95, 60); }
    else if (f.kind === 'tornado') { f.x += f.vx + Math.sin(f.t * 0.2) * 3; f.y += f.vy + Math.cos(f.t * 0.17) * 3; if (f.t % 6 === 0) hit(80, 80); }
    else if (f.kind === 'stars') { if (f.t % 10 === 0) strikeAt(state, p, f.x + Math.cos(f.t) * 110, f.y + Math.sin(f.t * 1.7) * 70, 70, 60); }
    else if (f.kind === 'mine') { if (f.t > 30 && f.t % 6 === 0 && nearest(state, f.x, f.y, 90)) { hit(160, 150, 30); add(state, { kind: 'frost', x: f.x, y: f.y, life: 30 }); f.t = f.life; } }
    else if (f.kind === 'flies') { const n = nearest(state, f.x, f.y, 500) ?? (p ? [p.x, p.y - 40] : null); if (n) { const d = Math.hypot(n[0] - f.x, n[1] - f.y) || 1; f.x += (n[0] - f.x) / d * Math.min(4, d); f.y += (n[1] - f.y) / d * Math.min(4, d); } if (f.t % 14 === 0) hit(50, 30); }
    else if (f.kind === 'rainbow') { if (f.t % 10 === 1) for (let i = 0; i <= 5; i++) strikeAt(state, p, f.x + (f.tx - f.x) * i / 5, f.y + (f.ty - f.y) * i / 5, 45, 50); }
    else if (f.kind === 'orbit' && p) { f.x = p.x; f.y = p.y; if (f.t % 8 === 0) for (let i = 0; i < 3; i++) { const a = f.t * 0.12 + i * 2.09; strikeAt(state, p, p.x + Math.cos(a) * 80, p.y + Math.sin(a) * 55, 40, 40); } }
  }
  state.moveFx = state.moveFx.filter(f => f.t < f.life && (f.on === state.landed || f.on === 'deck'));
}