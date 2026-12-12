// THE BIG ONES (web only): large hostile things that live all over Derma's skin, besides the four named hunters.
// Each has one move it warns you of, and is soft only just after it. No drawing, no input; ws.brutes is plain data.
//
//   knuckle  a walking fist. It rears, then slams the ground all round it, and sticks there.
//   gulper   a mound with a mouth. It opens wide, then lashes its tongue where you stood, and the tongue lies slack.
//   bull     bristled and horned. It paws, charges in a straight line, and ends up dazed.
//
// They keep to their own ground: walk far enough off and they go home and heal. A killed one stays dead.

import { spot, hash } from './smallplanet.js';
import { inVillage } from './villages.js';
import { PAD, MW, MH, NAVEL } from './derma.js';
import { bite, skin, safe } from './dermabeasts.js';
import { shipKeep } from './shipzone.js';

export const KINDS = ['knuckle', 'gulper', 'bull'];
export const NAME = { knuckle: 'A KNUCKLE HULK', gulper: 'A GAPING MOUND', bull: 'A BRISTLE BULL' };
export const HINT = {
  knuckle: 'WHEN IT REARS, GET CLEAR. STRIKE WHILE ITS FIST IS STUCK.',
  gulper: 'STEP ASIDE WHEN IT GAPES. STRIKE WHILE ITS TONGUE LIES SLACK.',
  bull: 'IT CHARGES IN A STRAIGHT LINE. STRIKE WHILE IT IS DAZED.',
};
export const HP = { knuckle: 3, gulper: 3, bull: 4 };
export const REACH = 135, SLAM = 160;
const SOFT = { knuckle: 'stuck', gulper: 'slack', bull: 'dazed' };
const CELL = 2300, SEED = 7300, SIGHT = 700, LEASH = 1100;

const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
const say = (player, text) => { player.notice = text; player.noticeId++; };

/** Where they live near a box: [{ key, kind, x, y }]. The same every visit. */
export function dens(x0, y0, x1, y1) {
  const out = [];
  for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) {
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) {
      const s = spot(CELL, SEED, 0.75, i, j);
      if (!s) continue;
      const [x, y] = s;
      if (x < 300 || y < 300 || x > MW - 300 || y > MH - 300) continue;
      if (dist(x, y, PAD.x, PAD.y) < 1500 || dist(x, y, PAD.x, PAD.down) < 1500 || dist(x, y, NAVEL.x, NAVEL.y) < 600) continue;
      if (inVillage('Derma', x, y, 600)) continue;
      out.push({ key: `${i},${j}`, kind: KINDS[Math.floor(hash(i, j, SEED + 5) * KINDS.length)], x, y });
    }
  }
  return out;
}

const fresh = d => ({ key: d.key, kind: d.kind, hx: d.x, hy: d.y, x: d.x, y: d.y, hp: HP[d.kind], mode: 'idle', timer: 0, cool: 0, hurt: 0, vx: 1, vy: 0, aim: [d.x, d.y], face: 1 });

export const soft = b => b.mode === SOFT[b.kind];
const alive = b => b.mode !== 'dead';
export const hunting = b => alive(b) && b.mode !== 'idle';

export function strikable(ws, player) {
  if (player.skin?.down) return null;
  let best = null;
  (ws.brutes ?? []).forEach((b, i) => {
    if (!soft(b)) return;
    const d = dist(player.x, player.y, b.x, b.y);
    if (d <= REACH && (!best || d < best.d)) best = { brute: i, d, x: b.x, y: b.y };
  });
  return best;
}

/** E, with one of them about. True if the blow was spent on it. */
export function strike(state, ws, player) {
  const me = skin(player);
  if (me.down) return true;
  const t = strikable(ws, player);
  if (!t && !(ws.brutes ?? []).some(b => hunting(b) && dist(player.x, player.y, b.x, b.y) <= REACH)) return false;
  if (me.swing > 0) return true;
  me.swing = 24;
  if (!t) { say(player, 'ITS HIDE TURNS YOUR BLOW'); return true; }
  const b = ws.brutes[t.brute];
  player.zapped = (player.zapped ?? 0) + 1;
  b.hurt = 24;
  if (--b.hp > 0) {
    say(player, `IT BELLOWS (${b.hp} MORE)`);
    Object.assign(b, { mode: 'walk', timer: 0, cool: 45 });
    return true;
  }
  Object.assign(b, { mode: 'dead', timer: 900 });
  (ws.slain ??= {})[b.key] = true;
  if (ws.folk) ws.folk.coins += 6;
  say(player, `${NAME[b.kind]} IS DOWN${ws.folk ? `: +6 FRECKLES (${ws.folk.coins})` : ''}`);
  return true;
}

/** Toward (tx, ty), never into the village, the rocket's clearing or the ship. False if something was in the way. */
function walk(b, tx, ty, speed, keep) {
  const d = dist(b.x, b.y, tx, ty);
  if (d < 0.5) return true;
  const go = Math.min(speed, d);
  const x = b.x + (tx - b.x) / d * go, y = b.y + (ty - b.y) / d * go;
  if (x < 80 || y < 80 || x > MW - 80 || y > MH - 80 || safe(x, y) || keep.touches(x, y, 80, 70)) return false;
  Object.assign(b, { x, y, face: tx >= b.x ? 1 : -1 });
  return true;
}

/** How far (px, py) is from the line from a to b. */
function offLine(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, long = dx * dx + dy * dy || 1;
  const u = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / long));
  return dist(px, py, ax + dx * u, ay + dy * u);
}

const HUNT = {
  knuckle(b, prey, d, cast, keep) {
    if (b.mode === 'windup') {
      if (--b.timer <= 0) {
        Object.assign(b, { mode: 'slam', timer: 12 });
        for (const p of cast) if (dist(p.x, p.y, b.x, b.y) < SLAM) bite(p);
      }
    } else if (b.mode === 'slam') { if (--b.timer <= 0) Object.assign(b, { mode: 'stuck', timer: 80 }); }
    else if (b.mode === 'stuck') { if (--b.timer <= 0) Object.assign(b, { mode: 'walk', cool: 50 }); }
    else {
      b.mode = 'walk';
      if (d > 90) walk(b, prey.x, prey.y, 2.6, keep);
      if (b.cool === 0 && d < 140) Object.assign(b, { mode: 'windup', timer: 40 });
    }
  },
  gulper(b, prey, d, cast) {
    if (b.mode === 'gape') {
      if (--b.timer > 0) return;
      Object.assign(b, { mode: 'lash', timer: 14 });
      for (const p of cast) if (offLine(p.x, p.y, b.x, b.y, ...b.aim) < 44) bite(p);
    } else if (b.mode === 'lash') { if (--b.timer <= 0) Object.assign(b, { mode: 'slack', timer: 90 }); }
    else if (b.mode === 'slack') { if (--b.timer <= 0) Object.assign(b, { mode: 'walk', cool: 60 }); }
    else {
      b.mode = 'walk';
      b.face = prey.x >= b.x ? 1 : -1;
      if (b.cool === 0 && d < 360) {
        const long = Math.min(400, d + 40) / (d || 1);
        Object.assign(b, { mode: 'gape', timer: 36, aim: [b.x + (prey.x - b.x) * long, b.y + (prey.y - b.y) * long] });
      }
    }
  },
  bull(b, prey, d, cast, keep) {
    if (b.mode === 'paw') {
      b.face = prey.x >= b.x ? 1 : -1;
      if (b.timer > 10) Object.assign(b, { vx: (prey.x - b.x) / (d || 1), vy: (prey.y - b.y) / (d || 1) }); // then it is committed
      if (--b.timer <= 0) Object.assign(b, { mode: 'charge', timer: 42 });
    } else if (b.mode === 'charge') {
      const clear = walk(b, b.x + b.vx * 60, b.y + b.vy * 60, 10, keep);
      for (const p of cast) if (dist(p.x, p.y, b.x, b.y) < 62) bite(p);
      if (!clear || --b.timer <= 0) Object.assign(b, { mode: 'dazed', timer: 90 });
    } else if (b.mode === 'dazed') { if (--b.timer <= 0) Object.assign(b, { mode: 'walk', cool: 45 }); }
    else {
      b.mode = 'walk';
      if (d > 300) walk(b, prey.x, prey.y, 2, keep);
      if (b.cool === 0 && d < 430) Object.assign(b, { mode: 'paw', timer: 36 });
    }
  },
};

/** One tick, after the four hunters. `out`: the crew on the ground. The computer, playing, meets none of them. */
export function tick(state, ws, out) {
  ws.slain ??= {};
  if (state.auto || !out.length) { ws.brutes = []; return; }
  ws.brutes ??= [];
  const keep = shipKeep(state);
  if (state.tick % 25 === 0 || !ws.brutes.length && state.tick % 5 === 0) {
    for (const p of out) {
      for (const den of dens(p.x - 1700, p.y - 1700, p.x + 1700, p.y + 1700)) {
        if (!ws.slain[den.key] && !ws.brutes.some(b => b.key === den.key) && !keep.touches(den.x, den.y, 120, 130)) ws.brutes.push(fresh(den));
      }
    }
    ws.brutes = ws.brutes.filter(b => out.some(p => dist(p.x, p.y, b.x, b.y) < 2600));
  }
  const cast = out.filter(p => !skin(p).down && !safe(p.x, p.y) && !keep.touches(p.x, p.y, 0, 0));
  for (const b of ws.brutes) {
    if (b.hurt > 0) b.hurt--;
    if (b.cool > 0) b.cool--;
    if (b.mode === 'dead') { if (b.timer > 0) b.timer--; continue; }
    let prey = null, d = Infinity;
    for (const p of cast) {
      const far = dist(p.x, p.y, b.x, b.y);
      if (far < d) { prey = p; d = far; }
    }
    const busy = b.mode !== 'idle' && b.mode !== 'walk'; // a move once begun is finished
    if (!prey || !busy && (d > SIGHT || dist(b.x, b.y, b.hx, b.hy) > LEASH)) {
      b.mode = 'idle';
      walk(b, b.hx, b.hy, 2, keep);
      if (dist(b.x, b.y, b.hx, b.hy) < 8) b.hp = HP[b.kind];
      continue;
    }
    if (b.mode === 'idle') {
      if (dist(b.x, b.y, b.hx, b.hy) > LEASH - 200) { walk(b, b.hx, b.hy, 2.4, keep); continue; }
      Object.assign(b, { mode: 'walk', cool: 45 });
    }
    HUNT[b.kind](b, prey, d, cast, keep);
  }
  ws.brutes = ws.brutes.filter(b => b.mode !== 'dead' || b.timer > 0);
}