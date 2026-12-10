// Screens of Osseon: your health and moves, the choice between two new moves, the trader, the map, and the keys for all of it.

import * as M from '../sim/os3/map.js';
import { ITEMS, CURRENCY } from '../sim/os3/data.js';
import { roster } from '../sim/os3/battle.js';
import * as R from '../sim/os3/roam.js';
import * as Q from '../sim/os3/quest.js';
import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { ben } from './os3ben.js';
import { seen } from './os3art.js';
import { amount, SEA, BLUE, MW, MH } from '../sim/osseon.js';
let land = null;
/** All of Osseon from above, painted once. */
function globe() {
  if (land) return land;
  land = Object.assign(document.createElement('canvas'), { width: 160, height: 107 });
  const c = land.getContext('2d');
  for (let j = 0; j < 107; j++) for (let i = 0; i < 160; i++) {
    const x = (i + 0.5) / 160 * MW, y = (j + 0.5) / 107 * MH, n = (i * 7 + j * 13) % 11 === 0;
    c.fillStyle = amount(SEA, x, y) >= 0.5 ? (n ? '#1b7a84' : '#156a76') : amount(BLUE, x, y) > 0.5 ? (n ? '#8a6c52' : '#7c604a') : n ? '#654636' : '#573c30';
    c.fillRect(i, j, 1, 1);
  }
  return land;
}
const box = (g, c, x, y, w, h) => { g.color(...c); g.fill(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const panel = (g, x, y, w, h) => { box(g, [18, 10, 7], x - 7, y - 7, w + 14, h + 14); box(g, [212, 160, 88], x - 4, y - 4, w + 8, h + 8); box(g, [40, 26, 19, 248], x, y, w, h); };
const bar = (g, x, y, w, k, c) => { box(g, [8, 6, 18], x - 2, y - 2, w + 4, 12); box(g, [76, 54, 40], x, y, w, 8); box(g, c, x, y, w * Math.max(0, Math.min(1, k)), 8); };
const left = (g, text, x, y, s, c) => g.label(text, x + text.length * 3 * s, y, s, c);

let tab = null, last = {}, ended = null; // tab: 'map' or 'admin'
export const capturesOs3 = () => !!tab;

const there = (x, y) => () => ({ x, y });
const ADMIN = [
  ['MONEY AND SALVE', 'rich'], ['HEAL', 'heal'], ['LEVEL UP', 'level'], ['FORGET ALL MOVES', 'forget'],
  ['NEXT QUEST STEP', 'step'], ['SEND ALIENS NOW', 'swarm'], ['FIGHT THE SOULMAW', 'maw'],
  ['GO TO GLOAMHOLD', 'go', () => there(M.TOWNS[0].x, M.TOWNS[0].y + 60)()], ['GO TO SALTMERE', 'go', () => there(M.TOWNS[1].x, M.TOWNS[1].y + 60)()],
  ['GO TO THE SEA CAVE', 'go', () => { const c = Q.places().cave; return { x: c.x, y: c.y + 80 }; }],
];
const adminSpot = n => [166 + (n % 2) * 322, 130 + Math.floor(n / 2) * 52];
const cardAt = i => ({ x: 190 + i * 300, y: 92, w: 280, h: 118 });
const inside = (c, r) => c.x >= r.x && c.x <= r.x + r.w && c.y >= r.y && c.y <= r.y + r.h;

export function inputOs3({ input, state, ws, player, commands, busy }) {
  last = { state, ws, player };
  const os = player.os;
  if (!os || !ws.os3) return;
  const hit = k => input.pressed.has(k), send = o => commands.push({ type: 'os', ...o });
  if (ws.ended && ended === null) ended = 0;
  if (ended > 0 && hit('enter')) ended = -1;
  if (os.shop) {
    Object.keys(ITEMS).filter(k => k !== 'orb').forEach((item, i) => hit(String(i + 1)) && send({ act: 'buy', item }));
    if (hit('x') || hit('escape')) send({ act: 'close' });
    return;
  }
  if (busy) return;
  if (!player.hover?.on && tab === 'admin') tab = null;
  if (player.hover?.on && hit('z')) tab = tab === 'admin' ? null : 'admin';
  if (hit('m')) tab = tab === 'map' ? null : 'map';
  if (hit('escape')) tab = null;
  if (tab) {
    for (const c of input.clicks) {
      if (tab === 'admin') {
        const i = ADMIN.findIndex((_, n) => { const [x, y] = adminSpot(n); return inside(c, { x, y, w: 306, h: 40 }); });
        if (i >= 0) { const [, act, more] = ADMIN[i]; send({ act: 'admin', do: act, ...more?.() }); if (act === 'go' || act === 'maw' || act === 'swarm') tab = null; }
      } else if (player.hover?.on && inside(c, { x: 160, y: 112, w: 640, h: 427 })) { // admin: click the map to go there
        send({ act: 'admin', do: 'go', x: (c.x - 160) * MW / 640, y: (c.y - 112) * MW / 640 });
        tab = null;
      }
    }
    return;
  }
  const h = R.hero(roster(state));
  if (R.offer(h)) { // two new moves on offer: 1 or 2, or click one
    for (let n = 0; n < 2; n++) if (hit(String(n + 1)) || input.clicks.some(c => inside(c, cardAt(n)))) return send({ act: 'pick', n });
  }
  if (input.clicks.length || hit('j')) send({ act: 'attack', k: 'click' });
  if (hit('q')) send({ act: 'attack', k: 'q' });
  if (hit('r')) send({ act: 'attack', k: 'r' });
  if (hit(' ')) send({ act: 'dash' });
  if (hit('h')) send({ act: 'salve' });
}

function moves(g, state, p, clock) {
  const o = roster(state), h = R.hero(o), k = R.kit(h), f = p.os.f, max = R.maxHp(h), hp = Math.max(0, f?.hp ?? max);
  // health, level and how far to the next one
  panel(g, 14, H - 104, 232, 60);
  left(g, `LEVEL ${h.lvl}`, 22, H - 98, 2, '#ffe8a0');
  left(g, `${o.glint} ${CURRENCY}`, 140, H - 95, 1, '#ffe4b8');
  bar(g, 22, H - 76, 160, hp / max, hp / max > 0.5 ? [110, 240, 170] : hp / max > 0.25 ? [255, 200, 80] : [255, 100, 90]);
  left(g, `${Math.ceil(hp)}/${max}`, 190, H - 76, 1, '#fff');
  bar(g, 22, H - 58, 216, h.xp / R.need(h.lvl), [190, 150, 255]);
  const slots = [['click', 'CLICK'], ['q', 'Q'], ['r', 'R'], ['dash', 'SPACE']];
  slots.forEach(([slot, key], i) => {
    const m = R.MOVES[k[slot]], x = 316 + i * 88, y = H - 96;
    if (!m) {
      box(g, [18, 10, 7, 180], x + 6, y + 6, 56, 56);
      g.label(key, x + 34, y + 20, 1, '#a08a74');
      g.label(`LV ${slot === 'q' ? 2 : 3}`, x + 34, y + 38, 1, '#a08a74');
      return;
    }
    const c = g.ctx;
    c.save(); c.translate(x, y); c.scale(0.66, 0.66);
    ben(g, 0, 0, m.icon, m.col, (f?.cd?.[slot] ?? 0) / m.cd, key, m.name, clock);
    c.restore();
  });
  left(g, `H SALVE (${o.salve})   M MAP`, 690, H - 40, 1, '#ffe4b8');
}

function choose(g, state, clock) {
  const pair = R.offer(R.hero(roster(state)));
  if (!pair) return;
  const [slot, a, b] = pair, where = { click: 'YOUR CLICK', q: 'YOUR Q', r: 'YOUR R', dash: 'YOUR DASH', perk: 'YOU' }[slot];
  g.label(`NEW MOVE FOR ${where}. CHOOSE ONE:`, W / 2, 62, 2, '#ffe8a0');
  [a, b].forEach((id, n) => {
    const m = R.MOVES[id], r = cardAt(n);
    panel(g, r.x, r.y, r.w, r.h);
    box(g, m.col, r.x + 8, r.y + 8, r.w - 16, 5);
    g.label(`${n + 1}: ${m.name}`, r.x + r.w / 2, r.y + 28, 2, '#fff');
    const words = m.desc.split(' '), lines = [''];
    for (const w of words) if ((lines.at(-1) + w).length > 38) lines.push(`${w} `); else lines[lines.length - 1] += `${w} `;
    lines.forEach((t, i) => g.label(t.trim(), r.x + r.w / 2, r.y + 56 + i * 16, 1, '#ffe4b8'));
    g.label(`PRESS ${n + 1} OR CLICK`, r.x + r.w / 2, r.y + 96, 1, Math.floor(clock / 20) % 2 ? '#ffe8a0' : '#c8a878');
  });
}

function shop(g, state) {
  const o = roster(state);
  panel(g, 270, 170, 420, 200);
  g.label('TRADER', W / 2, 184, 3, '#ffe8a0');
  Object.entries(ITEMS).filter(([k]) => k !== 'orb').forEach(([k, it], i) => {
    left(g, `${i + 1}  ${it.name}  ${it.cost} ${CURRENCY}  (YOU HAVE ${o[k]})`, 290, 230 + i * 36, 1, '#fff');
  });
  g.label(`YOU HAVE ${o.glint} ${CURRENCY}     X TO LEAVE`, W / 2, 340, 1, '#ffe4b8');
}

/** The next thing to do that is nearest to you. */
function goal(state, ws, p) {
  if (!ws.bag) return null;
  const open = Q.steps(ws, roster(state)).filter(([, done, at]) => !done && at);
  return open.sort((a, b) => Math.hypot(a[2][0] - p.x, a[2][1] - p.y) - Math.hypot(b[2][0] - p.x, b[2][1] - p.y))[0]?.[2] ?? null;
}

function planetMap(g, state, ws, p) {
  panel(g, 150, 66, 660, 520);
  g.label('OSSEON', W / 2, 78, 3, '#ffe8a0');
  g.ctx.imageSmoothingEnabled = false;
  g.ctx.drawImage(globe(), 160, 112, 640, 427);
  const at = (x, y) => [160 + x * 640 / MW, 112 + y * 640 / MW];
  const mark = (x, y, text, col) => { const [a, b] = at(x, y); box(g, [20, 10, 6], a - 6, b - 6, 12, 12); box(g, col, a - 4, b - 4, 8, 8); if (text) g.label(text, a, b + 10, 1, '#fff'); };
  for (const t of M.TOWNS) mark(t.x, t.y, t.name, [255, 214, 130]);
  mark(M.ARENA_AT[0], M.ARENA_AT[1], 'RING OF BONES', [230, 220, 200]);
  const cave = Q.places().cave;
  mark(cave.x, cave.y, 'SEA CAVE', [110, 230, 220]);
  const to = goal(state, ws, p);
  if (to) mark(to[0], to[1], 'GO HERE', Math.floor(seen.clock / 15) % 2 ? [255, 90, 70] : [255, 220, 90]);
  if (!M.inRooms(p.y)) mark(p.x, p.y, 'YOU', [150, 255, 190]);
  g.label(p.hover?.on ? 'CLICK THE MAP TO GO THERE.  M TO CLOSE' : 'M TO CLOSE', W / 2, 560, 1, '#ffe4b8');
}

/** The ray is bucking: a big arrow for which way to lean, and how many you have left. */
function bucking(g, b) {
  const cx = W / 2, cy = 150, turn = { up: 0, right: 1, down: 2, left: 3 }[b.want];
  panel(g, cx - 110, cy - 96, 220, 192);
  g.label('HOLD ON! PRESS', cx, cy - 86, 2, '#ffe8a0');
  const put = (x, y, w, h) => { // drawn pointing up, then turned a quarter at a time
    for (let i = 0; i < turn; i++) [x, y, w, h] = [-y - h, x, h, w];
    box(g, [110, 240, 215], cx + x, cy + y, w, h);
  };
  for (let i = 0; i < 5; i++) put(-8 - i * 8, -44 + i * 8, 16 + i * 16, 8);
  put(-14, -4, 28, 44);
  for (let i = 0; i < Q.HOLD; i++) box(g, i < b.n ? [255, 214, 80] : [90, 66, 48], cx - 81 + i * 28, cy + 58, 20, 12);
  box(g, [220, 80, 60], cx - 80, cy + 78, 160 * Math.max(0, b.t) / 200, 8);
}

export function hudOs3(g, ws) {
  const { state, player: p } = last, os = p?.os, clock = seen.clock;
  if (!os || !ws.os3) return;
  if (ws.buck?.who === p.id) bucking(g, ws.buck);
  if (ws.fight) {
    const boss = ws.mobs?.find(m => m.boss);
    if (boss) {
      panel(g, W / 2 - 222, 14, 444, 40);
      g.label('THE SOULMAW', W / 2, 20, 2, '#ffb0a0');
      bar(g, W / 2 - 210, 40, 420, boss.hp / boss.max, ws.fight.state === 'stuck' ? [255, 214, 80] : [220, 60, 50]);
    }
    moves(g, state, p, clock);
    const f = os.f;
    if (f?.hurt > 130) { const a = (f.hurt - 130) * 6; for (const [x, y, w, h] of [[0, 0, W, 16], [0, H - 16, W, 16], [0, 16, 16, H - 32], [W - 16, 16, 16, H - 32]]) box(g, [220, 40, 30, a], x, y, w, h); }
  } else {
    if (!tab && !os.shop && !M.inRooms(p.y)) { // an arrow to the next goal
      const to = goal(state, ws, p);
      if (to && Math.hypot(to[0] - p.x, to[1] - p.y) > 300) {
        const a = Math.atan2(to[1] - p.y, to[0] - p.x);
        for (let i = 0; i < 4; i++) box(g, [255, 226, 130, 240], W / 2 + Math.cos(a) * (150 + i * 9) - 7 + i * 1.5, H / 2 + Math.sin(a) * (150 + i * 9) - 7 + i * 1.5, 14 - i * 3, 14 - i * 3);
      }
    }
    const f = os.f;
    if (f?.hurt > 130) { const a = (f.hurt - 130) * 6; for (const [x, y, w, h] of [[0, 0, W, 16], [0, H - 16, W, 16], [0, 16, 16, H - 32], [W - 16, 16, 16, H - 32]]) box(g, [220, 40, 30, a], x, y, w, h); }
    moves(g, state, p, clock);
    if (!tab && !os.shop) choose(g, state, clock);
  }
  if (os.shop) shop(g, state);
  if (p.hover?.on) { panel(g, 8, 76, 128, 26); g.label('ADMIN (Z)', 72, 82, 2, '#ffe8a0'); }
  if (tab === 'map') planetMap(g, state, ws, p);
  if (tab === 'admin') {
    panel(g, 150, 66, 660, 520);
    g.label('ADMIN', W / 2, 82, 3, '#ffe8a0');
    ADMIN.forEach(([name], n) => { const [x, y] = adminSpot(n); box(g, [96, 64, 40], x, y, 306, 40); g.label(name, x + 153, y + 15, 1, '#fff'); });
  }
  if (ended !== null && ended >= 0) {
    ended++;
    if (ended > 150) {
      box(g, [6, 5, 14, Math.min(235, (ended - 150) * 4)], 0, 0, W, H);
      g.label('THE SOULMAW IS DEAD', W / 2, 240, 4, '#ffe4b8');
      g.label('THE SOUL CRESCENT IS YOURS', W / 2, 320, 3, '#ffe8a0');
      g.label('PRESS ENTER', W / 2, 400, 2, '#fff');
    }
  }
}