// Screens of Osseon 3.0: the encounter flash, the battle, the trader, the sidebar (creatures, planet map, space map),
// and the keys for all of them.

import * as M from '../sim/os3/map.js';
import { SPECIES, MOVES, ITEMS, TOOLS, CITIES, ROUTES, CURRENCY, BEATS } from '../sim/os3/data.js';
import { roster, actor, maxHp, toolsOf, YOU_HP, AW, AH, DODGE_CD, HASTE } from '../sim/os3/battle.js';
import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { ben, teamBen } from './os3ben.js';
import { drawCrewMember } from './outfitart.js';
import { SITE } from '../sim/os3/wildroad.js';
import { OVER, GATE, spotOf } from '../sim/os3/story.js';
import { waveAt, TIDE, WARN, SWEEP } from '../sim/os3/battle.js';
import { STARTERS } from '../sim/os3/town.js';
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
const panel = (g, x, y, w, h) => { box(g, [18, 10, 7], x - 7, y - 7, w + 14, h + 14); box(g, [212, 160, 88], x - 4, y - 4, w + 8, h + 8); box(g, [40, 26, 19, 248], x, y, w, h); box(g, [255, 220, 160, 40], x, y, w, 3); };
const bar = (g, x, y, w, k, c) => { box(g, [8, 6, 18], x - 2, y - 2, w + 4, 12); box(g, [76, 54, 40], x, y, w, 8); box(g, c, x, y, w * Math.max(0, k), 8); };
const left = (g, text, x, y, s, c) => g.label(text, x + text.length * 3 * s, y, s, c);
const life = k => (k > 0.5 ? [110, 240, 170] : k > 0.25 ? [255, 214, 90] : [255, 100, 100]);

export const capturesOs3 = () => !!tab || !!last?.player?.os?.pick;

const ABOUT = { knuckleworm: ['SPARE BONES THAT', 'TRAVEL TOGETHER.'], peglet: ['A BABY STILTON.', 'KEEPS ON GOING.'], shellbit: ['BORROWED A SHELL.', 'HARD TO HURT.'], scree: ['A HUDDLE OF ROCKS.', 'VERY QUICK.'] };
const TYPE_COL = { water: '#6fb0ff', fire: '#ff8438', grass: '#8fd45c', rock: '#bfb0a0', bone: '#f0e2c4', ghost: '#b488e8' };
const BEATS_SAY = Object.fromEntries(Object.entries(BEATS).map(([a, b]) => [a, `BEATS ${b.toUpperCase()}`]));
const cardAt = i => ({ x: W / 2 - 462 + i * 234, y: 180, w: 220, h: 300 });
function picker(g, clock) {
  box(g, [10, 6, 4, 190], 0, 0, W, H);
  g.label('CHOOSE YOUR FIRST FRIEND', W / 2, 118, 3, '#ffe8b0');
  g.label('IT IS FREE. CLICK ONE, OR PRESS 1, 2, 3 OR 4.', W / 2, 150, 1, '#e0c8a0');
  STARTERS.forEach((sp, i) => {
    const c = cardAt(i), s = SPECIES[sp], mid = c.x + c.w / 2;
    panel(g, c.x, c.y, c.w, c.h);
    alien(g.ctx, s.art, s.col, mid, c.y + 155 + Math.round(Math.sin(clock / 18 + i * 2) * 4), 7);
    g.label(s.name, mid, c.y + 190, 2, '#ffe8b0');
    g.label(s.type.toUpperCase(), mid, c.y + 216, 2, TYPE_COL[s.type]);
    g.label(BEATS_SAY[s.type], mid, c.y + 238, 1, TYPE_COL[s.type]);
    ABOUT[sp].forEach((line, j) => g.label(line, mid, c.y + 262 + j * 16, 1, '#e0c8a0'));
    g.label(`${i + 1}`, c.x + 16, c.y + 18, 2, '#ffd860');
  });
}

// the admin page: [what the button says, what it does, anything it needs]
const there = (x, y) => () => ({ x, y });
const trialDoor = () => { const h = M.TOWNS[0].doors.find(d => d.kind === 'trial'); return { x: h.x, y: h.y + h.h / 2 + 40 }; };
const onRoad = t => () => { const q = M.pointAt(ROUTES[0], t); return { x: q.x, y: q.y }; };
const ADMIN = [
  ['SKIP STORY STEP', 'story'], ['MONEY AND ITEMS', 'rich'], ['HEAL EVERYONE', 'heal'],
  ['GIVE ME DRIFT', 'give', () => ({ arg: 'drift' })], ['GIVE ME WICK', 'give', () => ({ arg: 'wick' })],
  ['GIVE ME PARASOL', 'give', () => ({ arg: 'parasol' })], ['GIVE ME DUSKHORN', 'give', () => ({ arg: 'duskhorn' })],
  ['GIVE ME WISPBONE', 'give', () => ({ arg: 'wispbone' })], ['TEAM +5 LEVELS', 'level'], ['GET THE SEAL', 'seal'],
  ['BEAT ALL TRAINERS', 'trainers'], ['UNLOCK THE ROCKET', 'free'],
  ['FIGHT THE SOULMAW', 'maw'], ['GO: ROCKET', 'go', there(M.PAD.x, M.PAD.y + 40)],
  ['GO: CITY CENTRE', 'go', there(M.TOWNS[0].x, M.TOWNS[0].y)], ['GO: BUILD SITE', 'go', there(35700, 42750)], ['GO: SALTMERE', 'go', there(35700, 50200)], ['GO: TRIAL HALL', 'go', trialDoor],
  ['GO: ROUTE 1', 'go', onRoad(0.08)], ['GO: GATEHOUSE', 'go', onRoad(0.58)],
];
const adminSpot = n => [170 + (n % 2) * 314, 104 + Math.floor(n / 2) * 44];
function adminPage(g) {
  g.label('ADMIN: CLICK ANYTHING', W / 2, 70, 2, '#ffe8a0');
  ADMIN.forEach(([name], i) => { const [x, y] = adminSpot(i); box(g, [158, 104, 50], x, y, 306, 38); box(g, [64, 42, 30], x + 3, y + 3, 300, 32); g.label(name, x + 153, y + 12, 2, '#fff'); });
  g.label('YOU WALK THROUGH WALLS AND CANNOT BE HURT.  V WINS A BATTLE.', W / 2, 510, 1, '#ffe4b8');
  g.label('ON THE PLANET MAP (M), CLICK ANYWHERE TO GO THERE.', W / 2, 530, 1, '#ffe4b8');
}

export function inputOs3({ input, state, ws, player, commands, busy }) {
  last = { state, ws, player };
  const os = player.os;
  if (!os || !ws.os3) return;
  const hit = k => input.pressed.has(k), send = o => commands.push({ type: 'os', ...o });
  if (ws.ended && ended === null) ended = 0;
  if (ended > 0 && hit('enter')) ended = -1;
  if (os.mode === 'BATTLE') {
    tab = null;
    if (player.hover?.on && hit('v')) send({ act: 'admin', do: 'win' });
    if (input.clicks.length || hit('j')) send({ act: 'attack', k: 0 }); // the mini
    if (hit('e') || hit('k')) send({ act: 'attack', k: 1 }); // the medium
    if (hit(' ') || hit('shift')) send({ act: 'dodge' }); // the dash
    if (hit('q')) send({ act: 'orb' });
    if (hit('h')) send({ act: 'salve' });
    if (hit('x')) send({ act: 'flee' });
    for (let n = 0; n < 4; n++) if (hit(String(n + 1))) send({ act: 'swap', n });
    return;
  }
  if (os.mode === 'BOSS') {
    if (hit('j') || input.clicks.length) send({ act: 'attack', k: 0 });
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
  if (os.pick) { // nothing else until you have chosen
    STARTERS.forEach((sp, i) => {
      const c = cardAt(i);
      if (hit(String(i + 1)) || input.clicks.some(k => k.x >= c.x && k.x <= c.x + c.w && k.y >= c.y && k.y <= c.y + c.h)) send({ act: 'starter', sp });
    });
    return;
  }
  if (!player.hover?.on && tab === 3) tab = null;
  if (player.hover?.on && hit('z')) tab = tab === 3 ? null : 3;
  if (hit('m')) tab = tab === 1 ? null : 1;
  if (hit('c')) tab = tab === 0 ? null : 0;
  if (hit('tab')) tab = tab === null ? 0 : null;
  if (hit('escape')) tab = null;
  if (hit('h')) send({ act: 'salve' });
  for (const c of input.clicks) {
    if (c.x > W - 34 && c.y > 70 && c.y < 160) { tab = tab === null ? 0 : null; continue; }
    if (player.hover?.on && c.x < 140 && c.y > 72 && c.y < 106) { tab = tab === 3 ? null : 3; continue; }
    if (tab === null) continue;
    if (tab === 3) {
      const i = ADMIN.findIndex((_, n) => { const [x, y] = adminSpot(n); return c.x > x && c.x < x + 306 && c.y > y && c.y < y + 38; });
      if (i >= 0) { const [, act, more] = ADMIN[i]; send({ act: 'admin', do: act, ...more?.() }); if (act === 'go' || act === 'maw') tab = null; continue; }
    }
    if (tab === 1 && player.hover?.on && c.x > 160 && c.x < 800 && c.y > 112 && c.y < 539) { // admin: click the planet map to go there
      send({ act: 'admin', do: 'go', x: (c.x - 160) * MW / 640, y: (c.y - 112) * MW / 640 }); tab = null; continue;
    }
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
  left(g, `${Math.ceil(hp)}/${max}`, x + w + 8, y + 12, 1, '#ffe4b8');
}

function fighter(g, o, b, x, y, flip, flash) {
  const me = b.me === 0 ? null : SPECIES[o.party[b.me - 1].sp];
  if (me) alien(g.ctx, me.art, me.col, x, y + 24, me.big ? 6 : 5, { flip, flash, big: me.big });
  else { // you: your own sprite, in your own outfit, facing the way you are going
    const k = last.player?.keys, walking = k?.x || k?.y ? Math.floor(performance.now() / 150) % 2 : 0;
    const face = Math.abs(b.fx) >= Math.abs(b.fy) * 0.9 ? (b.fx < 0 ? 'left' : 'right') : b.fy < 0 ? 'up' : 'down';
    g.ctx.save();
    if (flash) g.ctx.filter = 'brightness(4)';
    drawCrewMember(g.ctx, last.player?.outfit, x, y - 24, 96, face, false, walking);
    g.ctx.restore();
  }
}

/** One chunk of light, on the 4-pace grid. */
const dot = (g, x, y, s, c, a = 255) => box(g, [c[0], c[1], c[2], a], Math.round((x - s / 2) / 4) * 4, Math.round((y - s / 2) / 4) * 4, Math.max(4, Math.round(s / 4) * 4), Math.max(4, Math.round(s / 4) * 4));
const glow = (g, x, y, s, c, a = 255) => { dot(g, x, y, s * 2.6, c, a * 0.16); dot(g, x, y, s * 1.7, c, a * 0.34); dot(g, x, y, s, c, a); dot(g, x, y, s * 0.45, [255, 255, 255], a); };
const noise = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
const bolt = (g, x0, y0, x1, y1, c, a, seed) => { // a jagged arc of power
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 7), len = Math.hypot(x1 - x0, y1 - y0) || 1;
  for (let i = 0; i <= n; i++) { const k = i / n, j = (noise(seed + Math.floor(k * 6)) - 0.5) * 26 * Math.sin(k * Math.PI); dot(g, x0 + (x1 - x0) * k - (y1 - y0) / len * j, y0 + (y1 - y0) * k + (x1 - x0) / len * j, 6, i % 3 ? c : [255, 255, 255], a); }
};

function effect(g, v, ox, oy) {
  const k = v.t / v.of, x = ox + v.x, y = oy + v.y, c = v.col, a = 255 * Math.min(1, (1 - k) * 1.8);
  if (v.k === 'slash') { // three rifts torn through the air, one after another
    for (let j = 0; j < 3; j++) {
      const t = Math.max(0, Math.min(1, k * 2.4 - j * 0.25)), r = 30 + j * 15;
      for (let i = 0; i <= 22 * t; i++) { const s = i / 22, ang = v.a - 1.5 + s * 3 * (j === 1 ? -1 : 1) + (j === 1 ? 3 : 0), w = Math.sin(s * Math.PI) * 16 + 4; glow(g, x + Math.cos(ang) * r, y + Math.sin(ang) * r * 0.85, w * (1 - k * 0.6), c, a); }
    }
    for (let i = 0; i < 10; i++) { const ang = v.a + (noise(i) - 0.5) * 2.4, d = 40 + k * 90 * noise(i + 3); dot(g, x + Math.cos(ang) * d, y + Math.sin(ang) * d, 8 * (1 - k), [255, 255, 255], a); }
  } else if (v.k === 'nova') { // the ground flashes, a wall of power rolls out, lightning follows it
    const R = (v.r ?? 100) * (1 - (1 - k) ** 3);
    g.color(...c, 90 * (1 - k)); g.oval(x - R, y - R * 0.7, R * 2, R * 1.4);
    for (let i = 0; i < 56; i++) { const ang = i / 56 * 6.283, h = 14 + noise(i + 1) * 34; glow(g, x + Math.cos(ang) * R, y + Math.sin(ang) * R * 0.7, 10 * (1 - k * 0.5), c, a); dot(g, x + Math.cos(ang) * R, y + Math.sin(ang) * R * 0.7 - h * (1 - k), 6, c, a * 0.7); dot(g, x + Math.cos(ang + 0.3) * R * 0.62, y + Math.sin(ang + 0.3) * R * 0.43, 6, [255, 255, 255], a * 0.8); }
    for (let i = 0; i < 7; i++) { const ang = i * 0.9 + Math.floor(v.t / 4); bolt(g, x, y - 10, x + Math.cos(ang) * R, y + Math.sin(ang) * R * 0.7, c, a, i + Math.floor(v.t / 3) * 11); }
    if (v.t < 8) glow(g, x, y - 16, 70 - v.t * 6, c);
  } else if (v.k === 'hit') { // shards flying
    if (v.t < 7) { glow(g, x, y, 44 - v.t * 4, c); for (let i = 1; i < 7; i++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) dot(g, x + dx * i * 11, y + dy * i * 11, 9 - i, [255, 255, 255], 255 - v.t * 30); }
    for (let i = 0; i < 18; i++) { const ang = noise(i + v.x) * 6.283, d = 12 + k * (40 + noise(i) * 60); dot(g, x + Math.cos(ang) * d, y + Math.sin(ang) * d + k * k * 40, 12 * (1 - k), i % 3 ? c : [255, 255, 255], a); }
  } else if (v.k === 'warp') { // a tear along the way, with ghosts left in it
    for (let i = 0; i < 12; i++) { const s = i / 11; if (s > k * 2.2) break; const px = x + v.dx * s, py = y + v.dy * s, fade = a * (0.3 + s * 0.7); box(g, [...c, fade * 0.5], px - 14 + (noise(i + v.t) - 0.5) * 20, py - 24, 28, 4); box(g, [...c, fade * 0.35], px - 22 + (noise(i * 3 + v.t) - 0.5) * 20, py - 4, 44, 4); glow(g, px, py, 14 * (1 - k * 0.5), c, fade); }
    bolt(g, x, y, x + v.dx * Math.min(1, k * 2), y + v.dy * Math.min(1, k * 2), c, a, v.t);
  } else if (v.k === 'bloom') { // light winding upward
    g.color(...c, 110 * (1 - k)); g.oval(x - 46, y + 6, 92, 28);
    for (let i = 0; i < 26; i++) { const s = (i / 26 + k * 1.3) % 1, ang = s * 11 + i, r = 40 * (1 - s * 0.5); glow(g, x + Math.cos(ang) * r, y + 24 - s * 100 + Math.sin(ang) * 8, 7 * (1 - s) + 3, c, a * (1 - s * 0.6)); }
  } else if (v.k === 'cast') { // drawn in, then loosed
    for (let i = 0; i < 12; i++) { const ang = i / 12 * 6.283 + k * 2; glow(g, x + Math.cos(ang) * 40 * (1 - k), y + Math.sin(ang) * 40 * (1 - k), 8, c, a); }
    glow(g, x, y, 10 + k * 26, c, a);
  }
}

/** The ground of the arena: soul sand, or a raft of bone on the acid; painted once of each. */
const stages = {};
function stage(sea) {
  if (stages[sea]) return stages[sea];
  const s = stages[sea] = Object.assign(document.createElement('canvas'), { width: 240, height: 160 }), c = s.getContext('2d');
  const put = (col, x, y, w = 1, h = 1) => { c.fillStyle = `rgb(${col})`; c.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h)); };
  const sky = sea ? [[4, 14, 26], [6, 26, 40], [8, 42, 54], [14, 64, 72]] : [[16, 8, 14], [30, 14, 18], [48, 22, 22], [74, 36, 26]];
  for (let y = 0; y < 46; y++) for (let x = 0; x < 240; x++) { const band = y / 12; put(sky[Math.min(3, Math.floor(band) + ((band % 1) > 0.75 && (x + y) % 2 ? 1 : 0))], x, y); }
  for (let i = 0; i < 60; i++) put(sea ? [150, 240, 230] : [255, 196, 130], noise(i) * 240, noise(i + 9) * 30);
  for (const [layer, col] of [[0, sea ? [10, 40, 50] : [44, 22, 22]], [1, sea ? [6, 26, 36] : [28, 14, 16]]]) // far ridges and the ribs of dead giants
    for (let x = 0; x < 240; x++) { const h = 8 + layer * 4 + Math.sin(x / (17 - layer * 6) + layer * 4) * 5 + noise(Math.floor(x / 4) + layer * 70) * 4; put(col, x, 46 + layer * 3 - h, 1, h); }
  for (let i = 0; i < 7; i++) { const x = 12 + i * 36 + noise(i) * 10; for (let y = 0; y < 26; y++) put(sea ? [60, 110, 108] : [120, 90, 70], x + Math.sin(y / 26 * 2.2) * 9 * (i % 2 ? 1 : -1), 48 - y, y > 18 ? 1 : 3, 1); }
  const floor = sea ? [[20, 64, 70], [26, 78, 82], [34, 94, 96]] : [[62, 42, 32], [74, 52, 38], [90, 64, 46]];
  for (let y = 46; y < 160; y++) for (let x = 0; x < 240; x++) {
    const deep = (y - 46) / 114, n = noise(Math.floor(x / 3) * 7 + Math.floor(y / 2) * 131);
    const ring = Math.abs(Math.hypot((x - 120) / 116, (y - 99) / 56) - 1) < 0.025, inner = Math.hypot((x - 120) / 116, (y - 99) / 56) < 1;
    let col = floor[n > 0.82 ? 2 : n < 0.3 ? 0 : 1].map(v => v * (inner ? 1.12 : 0.8) * (0.8 + deep * 0.35));
    if (ring) col = sea ? [110, 220, 196] : [176, 122, 76];
    put(col.map(Math.round), x, y);
  }
  return s;
}

function tide(g, b, cx, cy) {
  const wave = waveAt(b), k = b.t % TIDE;
  if (wave === null) {
    if (k >= TIDE - SWEEP - WARN) {
      if (Math.floor(k / 8) % 2) { box(g, [90, 200, 220, 120], cx - AW - 40, cy - AH - 30, 26, AH * 2 + 90); g.label('THE TIDE IS COMING: DODGE THROUGH IT', W / 2, 92, 2, '#bff4ff'); }
    }
    return;
  }
  const x = Math.round(cx + wave);
  box(g, [40, 130, 160, 90], x - 90, cy - AH - 30, 60, AH * 2 + 90); box(g, [70, 180, 200, 160], x - 36, cy - AH - 30, 52, AH * 2 + 90);
  for (let y = cy - AH - 30; y < cy + AH + 60; y += 24) box(g, [225, 252, 255, 230], x + 12 + (y / 24 + Math.floor(b.t / 4)) % 3 * 6, y, 14, 14);
}

function battle(g, state, os, clock) {
  const b = os.b, o = roster(state), e = b.foes[b.f], s = SPECIES[e.sp], sea = !!last.player && (M.terrain(last.player.x, last.player.y) === M.ACID || !!M.townAt(last.player.x, last.player.y)?.water);
  const shake = b.shake ?? 0, sx = shake ? Math.round((noise(clock) - 0.5) * shake) * 2 : 0, sy = shake ? Math.round((noise(clock + 5) - 0.5) * shake) * 2 : 0;
  const cx = W / 2 + sx, cy = H / 2 - 10 + sy;
  g.ctx.imageSmoothingEnabled = false;
  g.ctx.drawImage(stage(sea), sx - 8, sy - 8, W + 16, H + 16);
  for (let i = 0; i < 50; i++) { const p = (clock / (140 + (i % 7) * 30) + noise(i)) % 1; dot(g, noise(i + 40) * W + Math.sin(clock / 40 + i) * 20, H - p * H, 4, sea ? [150, 255, 230] : [255, 170, 90], 200 * Math.sin(p * 3.14)); }
  for (let i = 0; i < W; i += 16) { const h = 12 + Math.round((Math.sin(clock / 22 + i / 46) * 8) / 4) * 4; box(g, [28, 150, 150], i, cy + AH + 84 - h, 16, 200); box(g, [150, 255, 232], i, cy + AH + 84 - h, 16, 4); box(g, [90, 255, 220, 40], i, cy + AH + 68 - h, 16, 16); }
  const mine = b.me === 0 ? [150, 240, 255] : SPECIES[o.party[b.me - 1].sp].col, theirs = s.col;
  g.ctx.save(); // pulled back, so there is more room to move in
  g.ctx.translate(W / 2, H / 2 + 20); g.ctx.scale(0.76, 0.76); g.ctx.translate(-W / 2, -(H / 2 + 20));
  // auras on the floor
  for (const [x, y, c] of [[b.x, b.y, mine], [e.x, e.y, theirs]]) { g.color(...c, 40 + 20 * Math.sin(clock / 12)); g.oval(cx + x - 52, cy + y + 6, 104, 38); g.color(6, 3, 6, 150); g.oval(cx + x - 30, cy + y + 15, 60, 20); }
  const t = e.tele;
  if (t) { // what is coming, before it comes
    const k = 1 - t.t / t.of, m = MOVES[t.id], c = m.col ?? [255, 90, 90];
    if (t.r) { g.color(255, 60, 60, 40 + k * 80); g.oval(cx + t.x - t.r, cy + t.y - t.r * 0.7, t.r * 2, t.r * 1.4); for (let i = 0; i < 36; i++) { const ang = i / 36 * 6.283 + clock / 30; dot(g, cx + t.x + Math.cos(ang) * t.r, cy + t.y + Math.sin(ang) * t.r * 0.7, 8, [255, 110, 110], 160 + 90 * k); } }
    else if (m.kind !== 'heal') for (let d = 40; d < 460; d += 20) dot(g, cx + e.x + t.ux * d, cy + e.y - 10 + t.uy * d, (d + clock * 3) % 60 < 20 ? 12 : 8, [255, 90, 90], 70 + k * 170);
    for (let i = 0; i < 16; i++) { const p = (k * 2.5 + noise(i)) % 1, ang = noise(i + 7) * 6.283; glow(g, cx + e.x + Math.cos(ang) * 80 * (1 - p), cy + e.y - 20 + Math.sin(ang) * 60 * (1 - p), 6, c, 255 * p); } // gathering
    g.label(m.name, cx + e.x, cy + e.y - (s.big ? 140 : 112), 2, `rgb(${c})`);
  }
  const draw = [[b.y, () => {
    const px = cx + b.x, py = cy + b.y - Math.abs(Math.round(Math.sin(clock / 10) * 3));
    if (b.dodge > 0 || b.dash) for (let i = 3; i > 0; i--) { g.ctx.globalAlpha = 0.5 - i * 0.13; fighter(g, o, b, px - (b.dash ? b.dash.vx * 2.4 : b.roll[0] * 22) * i, py - (b.dash ? b.dash.vy * 2.4 : b.roll[1] * 22) * i, e.x < b.x, true); }
    g.ctx.globalAlpha = 1;
    fighter(g, o, b, px, py, e.x < b.x, b.hurt % 6 > 3);
  }], [e.y, () => {
    if (e.held || b.over === 'caught') return;
    const px = cx + e.x + (e.hurt ? Math.round(noise(clock) * 12 - 6) : 0), py = cy + e.y + 24 - (e.stun ? 0 : Math.abs(Math.sin(clock / 11)) * 7);
    alien(g.ctx, s.art, s.col, px, py + (t ? Math.round(Math.sin(clock * 1.4) * 3) : 0), s.big ? 8 : 6, { flip: e.x > b.x, flash: e.hurt % 6 > 3, big: s.big });
    if (e.stun) for (let i = 0; i < 5; i++) glow(g, px + Math.cos(clock / 8 + i * 1.26) * 40, py - 90 + Math.sin(clock / 8 + i * 1.26) * 12, 7, [255, 240, 150]);
  }]];
  draw.sort((p, q) => p[0] - q[0]).forEach(d => d[1]());
  for (const q of b.traps ?? []) { // a glowing wire strung along the ground
    for (let i = -5; i <= 5; i++) dot(g, cx + q.x + i * 9, cy + q.y + 16 + (i % 2) * 7, 8, Math.floor(clock / 6 + i) % 3 ? q.col : [255, 240, 180]);
    for (const s of [-52, 52]) box(g, [60, 30, 16], cx + q.x + s - 4, cy + q.y + 2, 8, 22);
  }
  for (const q of b.falls ?? []) { // a shadow that grows, and the thing coming down onto it
    const k = 1 - q.t / q.of, w = 16 + k * 44;
    box(g, [0, 0, 0, 90], cx + q.x - w / 2, cy + q.y + 12, w, 10);
    if (q.t < 24) { const y = cy + q.y - q.t * 13; box(g, q.col, cx + q.x - 11, y - 11, 22, 22); box(g, [255, 246, 220], cx + q.x - 5, y - 5, 8, 8); box(g, [...q.col, 120], cx + q.x - 5, y - 36, 10, 22); }
  }
  for (const p of b.shots) { // comets
    const len = Math.hypot(p.vx, p.vy) || 1;
    for (let i = 9; i > 0; i--) dot(g, cx + p.x - p.vx * i * 1.7 + Math.sin(clock + i * 2) * i, cy + p.y - p.vy * i * 1.7 + Math.cos(clock + i * 2) * i, 22 - i * 2, p.col, 210 - i * 20);
    glow(g, cx + p.x, cy + p.y, 18, p.col);
    for (let i = 0; i < 3; i++) { const ang = clock / 3 + i * 2.1; dot(g, cx + p.x + Math.cos(ang) * 20 - p.vx / len * 6, cy + p.y + Math.sin(ang) * 20, 6, [255, 255, 255]); }
  }
  for (const v of b.vfx ?? []) effect(g, v, cx, cy);
  if (b.orb) { // the Jelly Orb: white jelly you can see through
    const q = b.orb, wob = q.phase === 'hold' ? Math.sin(q.t / 3) * Math.max(0, 8 - q.t / 3) : 0, x = cx + q.x + wob, y = cy + q.y;
    if (q.phase === 'hold') { alien(g.ctx, s.art, s.col, x, y + 16, 2, { alpha: 0.75 }); for (let i = 0; i < 14; i++) { const ang = i * 0.45 - clock / 14; dot(g, x + Math.cos(ang) * (38 + (q.t % 30) / 2), y + Math.sin(ang) * (38 + (q.t % 30) / 2), 6, [255, 255, 255], 255 - (q.t % 30) * 8); } }
    else for (let i = 1; i < 8; i++) dot(g, x - (e.x - q.x) * i * 0.05, y - (e.y - q.y) * i * 0.05, 20 - i * 2, [255, 255, 255], 150 - i * 18);
    g.color(240, 250, 255, 90); g.oval(x - 27, y - 27, 54, 54);
    g.color(255, 255, 255, 190); g.ring(x - 27, y - 27, 54, 54);
    box(g, [255, 255, 255, 230], x - 16, y - 17, 9, 6); box(g, [255, 255, 255, 150], x - 18, y - 9, 6, 6); box(g, [255, 255, 255, 110], x + 9, y + 12, 9, 6);
  }
  if (b.over === 'caught') for (let i = 0; i < 24; i++) { const p = (clock / 40 + noise(i)) % 1; glow(g, cx + e.x + Math.cos(i * 2.6) * p * 110, cy + e.y + Math.sin(i * 2.6) * p * 80 - p * 30, 9, i % 2 ? [255, 240, 150] : [255, 255, 255], 255 * (1 - p)); }
  for (const p of b.pops) g.label(p.text, cx + p.x, cy + p.y - (40 - p.t), p.t > 32 ? 4 : 3, `rgb(${p.col})`);
  g.ctx.restore();
  panel(g, 20, 16, 290, 40);
  const me = actor(o, b);
  hpRow(g, 32, 22, me.name, me.lvl, me.hp, me.max);
  panel(g, W - 310, 16, 290, 40);
  hpRow(g, W - 298, 22, s.name, e.lvl, e.hp, maxHp(e));
  g.label(b.kind === 'wild' ? 'A WILD ALIEN!' : b.name, W / 2, 20, 1, '#ffe8a0');
  if (b.kind !== 'wild') b.foes.forEach((f, i) => box(g, f.hp > 0 ? [120, 240, 255] : [70, 60, 90], W / 2 - b.foes.length * 9 + i * 18, 36, 12, 12));
  if (b.kind === 'wild' && e.hp / maxHp(e) <= 0.6 && !b.orb && !b.over) g.label('Q: THROW A JELLY ORB', W / 2, 40, 1, '#fff');
  // your team, and under it your three moves: "ben"
  [['YOU', o.hp / YOU_HP(o), null], ...o.party.map(m => [SPECIES[m.sp].name, m.hp / maxHp(m), SPECIES[m.sp]])].forEach(([name, k, sp], i) => {
    teamBen(g, 20 + i * 80, H - 228, i + 1, name, k, b.me === i, (fx, fy) => {
      if (sp) return alien(g.ctx, sp.art, sp.col, fx, fy - 4, 2);
      drawCrewMember(g.ctx, last.player?.outfit, fx, fy - 18, 40, 'down', false, 0);
    });
  });
  me.moves.slice(0, 2).forEach((id, i) => { const m = MOVES[id]; ben(g, 20 + i * 124, H - 132, id, m.col ?? [120, 200, 255], (b.cd[`${b.me}${id}`] ?? 0) / Math.round(m.cd * HASTE), i ? 'E' : 'CLICK', m.name, clock); });
  ben(g, 268, H - 132, 'dash', [255, 200, 110], b.dcd / DODGE_CD, 'SPACE', 'DASH', clock);
  left(g, `Q ORB (${o.orb})   H SALVE (${o.salve})   1-4 SWAP${b.kind === 'wild' ? '   X FLEE' : ''}`, 20, H - 16, 1, '#ffe8a0');
  if (b.tide && !b.over) tide(g, b, cx, cy);
  const big = b.over === 'won' ? 'YOU WIN!' : b.over === 'lost' ? 'ALL DOWN...' : b.over === 'caught' ? `CAUGHT ${s.name}!` : b.wait > 0 ? b.msg || 'READY...' : '';
  if (big) { box(g, [8, 6, 18, 190], 0, cy - 34, W, 52); g.label(big, cx, cy - 18, 3, '#ffe8a0'); }
}

function shop(g, state) {
  const o = roster(state);
  panel(g, 230, 150, 500, 250);
  g.label(`TRADER    ${o.glint} ${CURRENCY}`, W / 2, 166, 2, '#ffe8a0');
  Object.values(ITEMS).forEach((it, i) => {
    left(g, `${i + 1}  ${it.name} x${it.gives}   ${it.cost} ${CURRENCY}`, 256, 206 + i * 52, 2, o.glint >= it.cost ? '#fff' : '#8c7260');
    left(g, it.desc, 284, 230 + i * 52, 1, '#d8b890');
  });
  g.label(`YOU HAVE: ${o.orb} ORBS, ${o.acid} ACID, ${o.salve} SALVE.   X CLOSES`, W / 2, 374, 1, '#ffe4b8');
}

function creatures(g, state) {
  const o = roster(state);
  o.party.forEach((m, i) => {
    const s = SPECIES[m.sp], y = 130 + i * 74;
    box(g, [64, 42, 30], 170, y, 620, 66);
    alien(g.ctx, s.art, s.col, 205, y + 60, 3, { big: s.big });
    hpRow(g, 245, y + 10, s.name, m.lvl, m.hp, maxHp(m), 150);
    left(g, s.moves.map(id => MOVES[id].name).join(', '), 245, y + 38, 1, '#ffe4b8');
    left(g, s.tool ? `${TOOLS[s.tool].name}: ${TOOLS[s.tool].does}` : s.evo ? `CHANGES AT LV ${s.evo[0]}` : '', 245, y + 52, 1, '#ffe8a0');
    left(g, i ? 'CLICK: SEND FIRST' : 'GOES FIRST', 665, y + 10, 1, '#d8b890');
  });
  left(g, o.box.length ? 'IN YOUR BAG (CLICK TO BRING OUT)' : 'CATCH MORE: WALK THE TUFTED SAND ON THE ROUTES.', 175, 370, 1, '#d8b890');
  o.box.slice(0, 18).forEach((m, i) => left(g, `${SPECIES[m.sp].name} LV ${m.lvl}`, 175 + (i % 3) * 205, 392 + Math.floor(i / 3) * 26, 1, '#fff'));
  const have = toolsOf(o);
  left(g, `TOOLS: ${Object.entries(TOOLS).map(([k, t]) => (have.has(k) ? t.name : '???')).join('  ')}`, 175, 552, 1, '#ffe8a0');
  left(g, `MET ${Object.keys(o.seen).length} OF ${Object.keys(SPECIES).length}    ${o.glint} ${CURRENCY}`, 560, 552, 1, '#ffe4b8');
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
  for (const s of M.FORKS) line(at(s.ax, s.ay), at(s.ax + s.ux * s.l, s.ay + s.uy * s.l), [186, 164, 126], 3);
  g.label('BUILDING SITE', ...at(SITE.x, SITE.y + 900), 1, '#ffd860');
  M.GATES.forEach(gt => { const open = gt.need === 'story' ? ws.story >= GATE : gt.need.startsWith('seal:') ? ws.seals.includes(+gt.need.slice(5)) : ws.tools.includes(gt.need); const [x, y] = at(gt.x, gt.y); box(g, open ? [110, 240, 170] : [255, 100, 100], x - 3, y - 3, 6, 6); });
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
  left(g, `SEALS ${Math.min(o.seals.length, CITIES.length)}/${CITIES.length}    RED: SHUT GATE    WHITE: OUTPOST`, 170, 556, 1, '#d8b890');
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
    g.label(name, x, y + 52, 1, open ? '#fff' : '#a08a74');
    g.label(open ? (ws.slain ? 'COMPLETE' : 'YOU ARE HERE') : i === 1 && ws.slain ? 'TO BE CONTINUED' : 'LOCKED', x, y + 66, 1, open ? '#ffe8a0' : '#a08a74');
  });
  g.label(ws.slain ? 'YOUR ROCKET IS FREE TO FLY.' : 'THE ROCKET IS GROUNDED UNTIL THE SOULMAW FALLS.', W / 2, 540, 1, '#ffe4b8');
}

/** The next thing to do, as a spot in the world. */
function goal(ws) {
  if ((ws.story ?? OVER) < OVER) { const q = spotOf(ws.story); return [q.x, q.y]; }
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
  if (os.pick) return picker(g, clock);
  if (os.mode === 'ENCOUNTER') { // the world closes in
    const k = os.t / 55;
    if (os.t % 12 < 5 && os.t < 30) box(g, [200, 250, 255, 150], 0, 0, W, H);
    for (let i = 0; i < 10; i++) box(g, [8, 6, 18], i % 2 ? W - W * k * 1.1 : 0, i * H / 10, W * k * 1.1, H / 10 + 1);
    g.label('!', W / 2, H / 2 - 20, 6, '#ffe8a0');
    return;
  }
  const o = roster(state);
  panel(g, W / 2 - 190, H - 30, 380, 18);
  g.label(os.mode === 'BOSS' ? `J KNIFE  L ACID (${o.acid})  K REGROW (SAND ${ws.maw?.sand ?? 0})  E CORE` : `${o.glint} ${CURRENCY}  ORBS ${o.orb}   WASD  E TALK  M MAP  C CREATURES  H HEAL`, W / 2, H - 25, 1, '#ffe4b8');
  if (ws.fight) { g.label(`THE SOULMAW   SHARDS ${ws.fight.hits}/3`, W / 2, 18, 2, '#ff9a9a'); bar(g, W / 2 - 150, 40, 300, ws.fight.state === 'stuck' ? 1 : ws.fight.cycle / 3600, [190, 150, 255]); }
  else if (tab === null && !os.shop && !M.inRooms(p.y)) { // an arrow to the next goal
    const to = goal(ws);
    if (to && Math.hypot(to[0] - p.x, to[1] - p.y) > 380) {
      const a = Math.atan2(to[1] - p.y, to[0] - p.x);
      for (let i = 0; i < 4; i++) box(g, [255, 226, 130, 240], W / 2 + Math.cos(a) * (150 + i * 9) - 7 + i * 1.5, H / 2 + Math.sin(a) * (150 + i * 9) - 7 + i * 1.5, 14 - i * 3, 14 - i * 3);
    }
  }
  if (os.shop) shop(g, state);
  const hood = !M.inRooms(p.y) && !ws.fight && M.hoodAt(p.x, p.y);
  if (hood) { panel(g, 10, H - 40, 236, 28); g.label(hood.name, 128, H - 33, 2, '#ffe8a0'); }
  // the sidebar's handle
  panel(g, W - 28, 72, 24, 86);
  [...'TEAM'].forEach((c, i) => g.label(c, W - 16, 82 + i * 18, 1, '#ffe4b8'));
  if (p.hover?.on) { panel(g, 8, 76, 128, 26); g.label('ADMIN (Z)', 72, 82, 2, '#ffe8a0'); }
  if (tab !== null) {
    panel(g, 150, 54, 660, 520);
    if (tab !== 3) TABS.forEach((name, i) => { box(g, i === tab ? [158, 104, 50] : [64, 42, 30], 156 + i * 218, 60, 212, 30); g.label(name, 262 + i * 218, 70, 1, '#fff'); });
    if (tab === 3) adminPage(g); else if (tab === 0) creatures(g, state); else if (tab === 1) planetMap(g, state, ws, p); else spaceMap(g, ws, clock);
  }
  if (ended !== null && ended >= 0) {
    ended++;
    if (ended > 150) {
      box(g, [6, 5, 14, Math.min(235, (ended - 150) * 4)], 0, 0, W, H);
      g.label('OSSEON IS FREE', W / 2, 220, 4, '#ffe4b8');
      g.label('TO BE CONTINUED', W / 2, 300, 5, '#ffe8a0');
      g.label('PRESS ENTER', W / 2, 400, 2, '#fff');
    }
  }
}
