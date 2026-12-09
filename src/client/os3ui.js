// Screens of Osseon 3.0: the encounter flash, the battle, the trader, the sidebar (creatures, planet map, space map),
// and the keys for all of them.

import * as M from '../sim/os3/map.js';
import { SPECIES, MOVES, ITEMS, TOOLS, CITIES, ROUTES, CURRENCY } from '../sim/os3/data.js';
import { roster, actor, maxHp, toolsOf, YOU_HP, AW, AH } from '../sim/os3/battle.js';
import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { alien } from './os3sprites.js';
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
const FAR = [['THE VERTEBRAL FIELDS', 66000, 11000], ['THE KNUCKLE ISLES', 83000, 52000], ['THE WIDOW\'S COAST', 17000, 45000], ['THE LAST STEPS', 15000, 59000], ['THE BLUESAND REACH', 64000, 49000], ['THE GRAVEBELL SHELF', 27000, 13000]];

const TABS = ['CREATURES', 'PLANET MAP', 'SPACE MAP'];
let tab = null, last = {}, ended = null;
const box = (g, c, x, y, w, h) => { g.color(...c); g.fill(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const panel = (g, x, y, w, h) => { box(g, [120, 240, 255], x - 3, y - 3, w + 6, h + 6); box(g, [14, 12, 30, 245], x, y, w, h); };
const bar = (g, x, y, w, k, c) => { box(g, [8, 6, 18], x - 2, y - 2, w + 4, 12); box(g, [60, 52, 80], x, y, w, 8); box(g, c, x, y, w * Math.max(0, k), 8); };
const left = (g, text, x, y, s, c) => g.label(text, x + text.length * 3 * s, y, s, c);
const life = k => (k > 0.5 ? [110, 240, 170] : k > 0.25 ? [255, 214, 90] : [255, 100, 100]);

export const capturesOs3 = () => !!tab;

export function inputOs3({ input, state, ws, player, commands, busy }) {
  last = { state, ws, player };
  const os = player.os;
  if (!os || !ws.os3) return;
  const hit = k => input.pressed.has(k), send = o => commands.push({ type: 'os', ...o });
  if (ws.ended && ended === null) ended = 0;
  if (ended > 0 && hit('enter')) ended = -1;
  if (os.mode === 'BATTLE') {
    tab = null;
    ['j', 'k', 'l'].forEach((key, k) => hit(key) && send({ act: 'attack', k }));
    if (hit(' ')) send({ act: 'dodge' });
    if (hit('q')) send({ act: 'orb' });
    if (hit('h')) send({ act: 'salve' });
    if (hit('x')) send({ act: 'flee' });
    for (let n = 0; n < 4; n++) if (hit(String(n + 1))) send({ act: 'swap', n });
    return;
  }
  if (os.mode === 'BOSS') {
    if (hit('j')) send({ act: 'attack', k: 0 });
    if (hit('l')) send({ act: 'attack', k: 1 });
    if (hit('k')) send({ act: 'regrow' });
    if (hit('h')) send({ act: 'salve' });
    return;
  }
  if (os.shop) {
    Object.keys(ITEMS).forEach((item, i) => hit(String(i + 1)) && send({ act: 'buy', item }));
    if (hit('x') || hit('escape')) send({ act: 'close' });
    return;
  }
  if (busy) return;
  if (hit('m')) tab = tab === 1 ? null : 1;
  if (hit('c')) tab = tab === 0 ? null : 0;
  if (hit('tab')) tab = tab === null ? 0 : null;
  if (hit('escape')) tab = null;
  if (hit('h')) send({ act: 'salve' });
  for (const c of input.clicks) {
    if (c.x > W - 34 && c.y > 70 && c.y < 160) { tab = tab === null ? 0 : null; continue; }
    if (tab === null) continue;
    if (c.y > 54 && c.y < 90) { const i = Math.floor((c.x - 150) / 224); if (i >= 0 && i < 3) tab = i; }
    else if (tab === 0 && c.x > 170 && c.x < 790) {
      const o = roster(state), i = Math.floor((c.y - 130) / 74);
      if (i >= 0 && i < o.party.length) send({ act: 'field', i });
      const b = Math.floor((c.y - 390) / 26) * 3 + Math.floor((c.x - 175) / 205);
      if (c.y > 390 && b >= 0 && b < o.box.length) send({ act: 'field', box: b });
    }
  }
}

function hpRow(g, x, y, name, lvl, hp, max, w = 220) {
  left(g, `${name}  LV ${lvl}`, x, y, 1, '#fff');
  bar(g, x, y + 12, w, hp / max, life(hp / max));
  left(g, `${Math.ceil(hp)}/${max}`, x + w + 8, y + 12, 1, '#bff6ff');
}

function fighter(g, o, b, x, y, flip, flash) {
  const me = b.me === 0 ? null : SPECIES[o.party[b.me - 1].sp];
  if (me) alien(g.ctx, me.art, me.col, x, y + 24, me.big ? 6 : 5, { flip, flash, big: me.big });
  else { // you: the suit and its visor
    for (const [c, dx, dy, w, h] of [[[20, 16, 34], -18, -46, 36, 36], [[232, 238, 248], -15, -43, 30, 30], [[40, 190, 220], -9, -36, 22, 14], [[20, 16, 34], -15, -12, 30, 30], [[200, 208, 224], -12, -10, 24, 18], [[150, 158, 180], -12, 8, 9, 14], [[150, 158, 180], 3, 8, 9, 14]]) box(g, flash ? [255, 255, 255] : c, x + (flip ? -dx - w : dx), y + dy, w, h);
  }
}

function battle(g, state, os, clock) {
  const b = os.b, o = roster(state), e = b.foes[b.f], s = SPECIES[e.sp], cx = W / 2, cy = H / 2 - 10;
  box(g, [10, 10, 28], 0, 0, W, H);
  for (let i = 0; i < 90; i++) box(g, [120, 200, 255, 60 + 60 * Math.sin(clock / 30 + i)], (i * 137) % W, (i * 71) % 190, 4, 4);
  box(g, [78, 68, 92], cx - AW - 50, cy - AH - 30, AW * 2 + 100, AH * 2 + 80);
  for (let j = 0; j < 14; j++) for (let i = 0; i < 24; i++) if ((i * 7 + j * 13) % 5 === 0) box(g, [98, 88, 110], cx - AW - 30 + i * 35, cy - AH - 10 + j * 33, 12, 4);
  for (let i = 0; i < W; i += 24) { const h = 8 + Math.sin(clock / 25 + i / 50) * 5; box(g, [40, 190, 225], i, cy + AH + 50 - h, 24, h + 6); box(g, [190, 255, 255], i, cy + AH + 50 - h, 24, 3); }
  for (let i = 0; i < 12; i++) { const x = cx - AW - 40 + i * 74; box(g, [200, 190, 170], x, cy - AH - 70 + (i % 3) * 8, 12, 50); box(g, [200, 190, 170], x - 8, cy - AH - 66 + (i % 3) * 8, 28, 8); }
  const t = e.tele;
  if (t) { // what is coming, before it comes
    const k = 1 - t.t / t.of, m = MOVES[t.id];
    if (t.r) { g.color(255, 90, 90, 60 + k * 90); g.oval(cx + t.x - t.r, cy + t.y - t.r * 0.8, t.r * 2, t.r * 1.6); g.color(255, 190, 190, 120); g.oval(cx + t.x - t.r * k, cy + t.y - t.r * k * 0.8, t.r * 2 * k, t.r * k * 1.6); }
    else if (m.kind !== 'heal') for (let d = 30; d < 460; d += 22) box(g, [255, 90, 90, 70 + k * 150], cx + e.x + t.ux * d - 4, cy + e.y + t.uy * d - 4, 8, 8);
    g.label(m.name, cx + e.x, cy + e.y - (s.big ? 124 : 96), 1, '#ffb0b0');
  }
  const draw = [[b.y, () => {
    box(g, [8, 6, 18, 110], cx + b.x - 26, cy + b.y + 18, 52, 10);
    if (b.dodge > 0) fighter(g, o, b, cx + b.x - b.roll[0] * 36, cy + b.y - b.roll[1] * 36, e.x < b.x, true);
    fighter(g, o, b, cx + b.x, cy + b.y, e.x < b.x, b.hurt % 6 > 3);
  }], [e.y, () => {
    if (e.held || b.over === 'caught') return;
    box(g, [8, 6, 18, 110], cx + e.x - 30, cy + e.y + 18, 60, 10);
    alien(g.ctx, s.art, s.col, cx + e.x, cy + e.y + 24 - (e.stun ? 0 : Math.abs(Math.sin(clock / 11)) * 5), s.big ? 6 : 5, { flip: e.x > b.x, flash: e.hurt % 6 > 3, big: s.big });
    if (e.stun) for (let i = 0; i < 3; i++) box(g, [255, 240, 150], cx + e.x + Math.cos(clock / 8 + i * 2.1) * 30, cy + e.y - 60 + Math.sin(clock / 8 + i * 2.1) * 8, 6, 6);
  }]];
  draw.sort((p, q) => p[0] - q[0]).forEach(d => d[1]());
  for (const p of b.shots) { box(g, [...p.col, 80], cx + p.x - 12, cy + p.y - 12, 24, 24); box(g, p.col, cx + p.x - 6, cy + p.y - 6, 12, 12); box(g, [255, 255, 255], cx + p.x - 3, cy + p.y - 3, 6, 6); }
  if (b.orb) { // the Jelly Orb: white jelly you can see through
    const q = b.orb, wob = q.phase === 'hold' ? Math.sin(q.t / 3) * Math.max(0, 8 - q.t / 3) : 0, x = cx + q.x + wob, y = cy + q.y;
    if (q.phase === 'hold') alien(g.ctx, s.art, s.col, x, y + 16, 2, { alpha: 0.75 });
    g.color(240, 250, 255, 90); g.oval(x - 27, y - 27, 54, 54);
    g.color(255, 255, 255, 190); g.ring(x - 27, y - 27, 54, 54);
    box(g, [255, 255, 255, 230], x - 16, y - 17, 9, 6); box(g, [255, 255, 255, 150], x - 18, y - 9, 6, 6); box(g, [255, 255, 255, 110], x + 9, y + 12, 9, 6);
  }
  for (const p of b.pops) {
    if (p.r) { g.color(...p.col, p.t * 10); g.ring(cx + p.x - p.r * (1 - p.t / 30), cy + p.y - p.r * (1 - p.t / 30) * 0.8, p.r * 2 * (1 - p.t / 30), p.r * 1.6 * (1 - p.t / 30)); }
    else g.label(p.text, cx + p.x, cy + p.y - (40 - p.t), 2, `rgb(${p.col})`);
  }
  panel(g, 20, 16, 290, 40);
  const me = actor(o, b);
  hpRow(g, 32, 22, me.name, me.lvl, me.hp, me.max);
  panel(g, W - 310, 16, 290, 40);
  hpRow(g, W - 298, 22, s.name, e.lvl, e.hp, maxHp(e));
  g.label(b.kind === 'wild' ? 'A WILD ALIEN!' : b.name, W / 2, 20, 1, '#ffe8a0');
  if (b.kind !== 'wild') b.foes.forEach((f, i) => box(g, f.hp > 0 ? [120, 240, 255] : [70, 60, 90], W / 2 - b.foes.length * 9 + i * 18, 36, 12, 12));
  if (b.kind === 'wild' && e.hp / maxHp(e) <= 0.6 && !b.orb && !b.over) g.label('Q: THROW A JELLY ORB', W / 2, 40, 1, '#fff');
  // your team
  [['YOU', o.hp / YOU_HP(o)], ...o.party.map(m => [SPECIES[m.sp].name, m.hp / maxHp(m)])].forEach(([name, k], i) => {
    const x = 20 + i * 140;
    panel(g, x, H - 96, 126, 28);
    if (b.me === i) box(g, [255, 232, 160], x, H - 96, 126, 3);
    left(g, `${i + 1} ${name.slice(0, 16)}`, x + 6, H - 90, 1, k > 0 ? '#fff' : '#776e8c');
    bar(g, x + 6, H - 78, 112, k, life(k));
  });
  me.moves.forEach((id, i) => {
    const m = MOVES[id], x = 20 + i * 172, cd = (b.cd[`${b.me}${id}`] ?? 0) / m.cd;
    panel(g, x, H - 52, 158, 24);
    box(g, [70, 130, 160, 150], x, H - 52, 158 * cd, 24);
    left(g, `${'JKL'[i]} ${m.name}${m.acid ? ` (${o.acid})` : ''}`, x + 8, H - 44, 1, cd ? '#8a86a8' : '#bff6ff');
  });
  left(g, `SPACE DODGE   Q ORB (${o.orb})   H SALVE (${o.salve})   1-4 SWAP${b.kind === 'wild' ? '   X FLEE' : ''}`, 20, H - 16, 1, '#ffe8a0');
  const big = b.over === 'won' ? 'YOU WIN!' : b.over === 'lost' ? 'ALL DOWN...' : b.over === 'caught' ? `CAUGHT ${s.name}!` : b.wait > 0 ? b.msg || 'READY...' : '';
  if (big) { box(g, [8, 6, 18, 190], 0, cy - 34, W, 52); g.label(big, cx, cy - 18, 3, '#ffe8a0'); }
}

function shop(g, state) {
  const o = roster(state);
  panel(g, 230, 150, 500, 250);
  g.label(`TRADER    ${o.glint} ${CURRENCY}`, W / 2, 166, 2, '#ffe8a0');
  Object.values(ITEMS).forEach((it, i) => {
    left(g, `${i + 1}  ${it.name} x${it.gives}   ${it.cost} ${CURRENCY}`, 256, 206 + i * 52, 2, o.glint >= it.cost ? '#fff' : '#776e8c');
    left(g, it.desc, 284, 230 + i * 52, 1, '#9fd8e8');
  });
  g.label(`YOU HAVE: ${o.orb} ORBS, ${o.acid} ACID, ${o.salve} SALVE.   X CLOSES`, W / 2, 374, 1, '#bff6ff');
}

function creatures(g, state) {
  const o = roster(state);
  o.party.forEach((m, i) => {
    const s = SPECIES[m.sp], y = 130 + i * 74;
    box(g, [34, 30, 58], 170, y, 620, 66);
    alien(g.ctx, s.art, s.col, 205, y + 60, 3, { big: s.big });
    hpRow(g, 245, y + 10, s.name, m.lvl, m.hp, maxHp(m), 150);
    left(g, s.moves.map(id => MOVES[id].name).join(', '), 245, y + 38, 1, '#bff6ff');
    left(g, s.tool ? `${TOOLS[s.tool].name}: ${TOOLS[s.tool].does}` : s.evo ? `CHANGES AT LV ${s.evo[0]}` : '', 245, y + 52, 1, '#ffe8a0');
    left(g, i ? 'CLICK: SEND FIRST' : 'GOES FIRST', 665, y + 10, 1, '#9fd8e8');
  });
  left(g, o.box.length ? 'IN YOUR BAG (CLICK TO BRING OUT)' : 'CATCH MORE: WALK THE TUFTED SAND ON THE ROUTES.', 175, 370, 1, '#9fd8e8');
  o.box.slice(0, 18).forEach((m, i) => left(g, `${SPECIES[m.sp].name} LV ${m.lvl}`, 175 + (i % 3) * 205, 392 + Math.floor(i / 3) * 26, 1, '#fff'));
  const have = toolsOf(o);
  left(g, `TOOLS: ${Object.entries(TOOLS).map(([k, t]) => (have.has(k) ? t.name : '???')).join('  ')}`, 175, 552, 1, '#ffe8a0');
  left(g, `MET ${Object.keys(o.seen).length} OF ${Object.keys(SPECIES).length}    ${o.glint} ${CURRENCY}`, 560, 552, 1, '#bff6ff');
}

function planetMap(g, state, ws, p) {
  const o = roster(state), k = 640 / MW;
  const at = (x, y) => [160 + x * k, 112 + y * k];
  g.ctx.imageSmoothingEnabled = false;
  g.ctx.drawImage(globe(), 160, 112, 640, 427);
  for (const [name, x, y] of FAR) g.label(name, ...at(x, y), 1, '#a8b4e0');
  const line = (a, b, c, w) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4); for (let i = 0; i <= n; i++) box(g, c, a[0] + (b[0] - a[0]) * i / n - w / 2, a[1] + (b[1] - a[1]) * i / n - w / 2, w, w); };
  ROUTES.forEach(r => r.segs.forEach(s => {
    const mid = (s.at + s.l / 2 - r.lead) / r.len, sea = r.sea && mid >= r.sea[0] && mid <= r.sea[1];
    line(at(s.ax, s.ay), at(s.ax + s.ux * s.l, s.ay + s.uy * s.l), sea ? [110, 240, 255] : [240, 222, 180], 4);
  }));
  M.GATES.forEach(gt => { const open = gt.need.startsWith('seal:') ? ws.seals.includes(+gt.need.slice(5)) : ws.tools.includes(gt.need); const [x, y] = at(gt.x, gt.y); box(g, open ? [110, 240, 170] : [255, 100, 100], x - 3, y - 3, 6, 6); });
  M.OUTPOSTS.forEach(q => { const [x, y] = at(q.x, q.y); box(g, [255, 255, 255], x - 2, y - 2, 5, 5); });
  CITIES.forEach((c, i) => {
    const [x, y] = at(c.x, c.y);
    box(g, [20, 14, 30], x - 9, y - 9, 18, 18); box(g, [240, 226, 200], x - 7, y - 7, 14, 14); box(g, ws.seals.includes(i) ? [255, 190, 40] : c.tint, x - 4, y - 4, 8, 8);
    g.label(`${i + 1} ${c.name}`, x, i % 2 ? y - 21 : y + 13, 1, '#ffe8a0');
  });
  const [rx, ry] = at(...M.ARENA_AT);
  g.color(226, 214, 190); g.ring(rx - 14, ry - 14, 28, 28);
  g.label('THE SOULMAW', rx, ry + 18, 1, '#ff9a9a');
  const room = M.inRooms(p.y) ? M.roomOf(p.x, p.y)?.at : null, [px, py] = at(room?.x ?? p.x, room?.y ?? p.y);
  box(g, [255, 255, 255], px - 6, py - 6, 12, 12); box(g, [255, 70, 90], px - 4, py - 4, 8, 8);
  g.label('YOU', px, py + 10, 1, '#fff');
  left(g, `SEALS ${o.seals.length}/5    RED: SHUT GATE    WHITE: OUTPOST`, 170, 556, 1, '#9fd8e8');
}

const WORLDS8 = [['OSSEON', [90, 200, 230]], ['DERMA', [220, 150, 140]], ['CORONA', [255, 190, 90]], ['FLESHENG', [200, 90, 100]], ['VIGIL', [190, 190, 240]], ['CIRCUITRA', [110, 220, 140]], ['TEMPUS', [210, 190, 120]], ['EMPYREAN', [250, 245, 220]]];
function spaceMap(g, ws, clock) {
  for (let i = 0; i < 70; i++) box(g, [200, 220, 255, 120], 165 + (i * 97) % 630, 110 + (i * 53) % 450, 3, 3);
  WORLDS8.forEach(([name, c], i) => {
    const x = 240 + (i % 4) * 160, y = 230 + Math.floor(i / 4) * 200, open = i === 0, col = open ? c : c.map(v => v * 0.25 + 20);
    g.color(...col); g.oval(x - 36, y - 36, 72, 72);
    box(g, [255, 255, 255, open ? 90 : 25], x - 20, y - 22, 21, 9);
    if (i < 7) box(g, [90, 90, 130], i === 3 ? x : x + 46, i === 3 ? y + 66 : y, i === 3 ? 4 : 68, 4);
    if (open) { g.color(255, 232, 160, 150 + 90 * Math.sin(clock / 20)); g.ring(x - 48, y - 48, 96, 96); }
    g.label(name, x, y + 52, 1, open ? '#fff' : '#8a86a8');
    g.label(open ? (ws.slain ? 'COMPLETE' : 'YOU ARE HERE') : i === 1 && ws.slain ? 'TO BE CONTINUED' : 'LOCKED', x, y + 66, 1, open ? '#ffe8a0' : '#8a86a8');
  });
  g.label(ws.slain ? 'YOUR ROCKET IS FREE TO FLY.' : 'THE ROCKET IS GROUNDED UNTIL THE SOULMAW FALLS.', W / 2, 540, 1, '#bff6ff');
}

/** The next thing to do, as a spot in the world. */
function goal(ws) {
  if (!ws.caught) { const z = M.ZONES[0]; return [z.x, z.y]; }
  const i = CITIES.findIndex((c, n) => !ws.seals.includes(n));
  if (i < 0) return ws.slain ? null : M.ARENA_AT;
  const hall = M.TOWNS[i].doors.find(d => d.kind === 'trial');
  return hall ? [hall.x, hall.y + 90] : [M.TOWNS[i].x, M.TOWNS[i].y];
}

export function hudOs3(g, ws) {
  const { state, player: p } = last, os = p?.os, clock = seen.clock;
  if (!os || !ws.os3) return;
  if (os.mode === 'BATTLE' && os.b) return battle(g, state, os, clock);
  if (os.mode === 'ENCOUNTER') { // the world closes in
    const k = os.t / 55;
    if (os.t % 12 < 5 && os.t < 30) box(g, [200, 250, 255, 150], 0, 0, W, H);
    for (let i = 0; i < 10; i++) box(g, [8, 6, 18], i % 2 ? W - W * k * 1.1 : 0, i * H / 10, W * k * 1.1, H / 10 + 1);
    g.label('!', W / 2, H / 2 - 20, 6, '#ffe8a0');
    return;
  }
  const o = roster(state);
  panel(g, W / 2 - 190, H - 30, 380, 18);
  g.label(os.mode === 'BOSS' ? `J KNIFE  L ACID (${o.acid})  K REGROW (SAND ${ws.maw?.sand ?? 0})  E CORE` : `${o.glint} ${CURRENCY}  ORBS ${o.orb}   WASD  E TALK  M MAP  C CREATURES  H HEAL`, W / 2, H - 25, 1, '#bff6ff');
  if (ws.fight) { g.label(`THE SOULMAW   SHARDS ${ws.fight.hits}/3`, W / 2, 18, 2, '#ff9a9a'); bar(g, W / 2 - 150, 40, 300, ws.fight.state === 'stuck' ? 1 : ws.fight.cycle / 3600, [190, 150, 255]); }
  else if (tab === null && !os.shop && !M.inRooms(p.y)) { // an arrow to the next goal
    const to = goal(ws);
    if (to && Math.hypot(to[0] - p.x, to[1] - p.y) > 380) {
      const a = Math.atan2(to[1] - p.y, to[0] - p.x);
      for (let i = 0; i < 4; i++) box(g, [255, 226, 130, 240], W / 2 + Math.cos(a) * (150 + i * 9) - 7 + i * 1.5, H / 2 + Math.sin(a) * (150 + i * 9) - 7 + i * 1.5, 14 - i * 3, 14 - i * 3);
    }
  }
  if (os.shop) shop(g, state);
  // the sidebar's handle
  panel(g, W - 28, 72, 24, 86);
  [...'TEAM'].forEach((c, i) => g.label(c, W - 16, 82 + i * 18, 1, '#bff6ff'));
  if (tab !== null) {
    panel(g, 150, 54, 660, 520);
    TABS.forEach((name, i) => { box(g, i === tab ? [70, 130, 160] : [34, 30, 58], 156 + i * 218, 60, 212, 30); g.label(name, 262 + i * 218, 70, 1, '#fff'); });
    if (tab === 0) creatures(g, state); else if (tab === 1) planetMap(g, state, ws, p); else spaceMap(g, ws, clock);
  }
  if (ended !== null && ended >= 0) {
    ended++;
    if (ended > 150) {
      box(g, [6, 5, 14, Math.min(235, (ended - 150) * 4)], 0, 0, W, H);
      g.label('OSSEON IS FREE', W / 2, 220, 4, '#bff6ff');
      g.label('TO BE CONTINUED', W / 2, 300, 5, '#ffe8a0');
      g.label('PRESS ENTER', W / 2, 400, 2, '#fff');
    }
  }
}
