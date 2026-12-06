// The frontier planets on screen (see sim/frontier). One painter draws them all: the ground (ten patterns), props and
// creatures (ten and six little pixel shapes), then each module's own furniture, the altar and the stones. Colours come
// from each planet's palette, so every world looks its own. Square pixels only.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { hash, noise } from '../sim/smallplanet.js';
import { rgb } from './g.js';
import { sprite, scatter, cachedPixels, holdBar } from './planetdraw.js';
import { javaHash } from '../sim/rng.js';
import { FRONTIER, specOf } from '../sim/frontier/specs.js';
import { ALTAR, LORE_AT, SLOTS, MW, MH, PAD } from '../sim/frontier/world.js';
import { MODULES, PAD_AT, ferryDx, lowTide, sentryAt, sightOf, GROW, MZ, mazeOrigin } from '../sim/frontier/modules.js';

const PROPS = [
  ['..ddd..', '.ddddd.', 'ddedded', '..bbb..', '..bab..', '..bab..', '.aaaaa.'], // a lamp mushroom
  ['...c...', '...c...', '..bcb..', '..bcb..', '.bbcbb.', '.bbbbb.', 'aaaaaaa'], // a spire
  ['..bbb..', '.bbccb.', 'bbccccb', 'bcceccb', 'bcceccb', 'bbbbbbb', 'aaaaaaa'], // a dome hut
  ['.c...c.', '.cc.cc.', '.bcbcb.', 'bbbcbbb', 'bbbbbbb', 'aabbbaa'], // a crystal cluster
  ['.ddddd.', 'ddddddd', '.ddedd.', '...b...', '...b...', '...b...', '..aba..'], // a stalk tree
  ['..bbb..', '.b...b.', '.b.c.b.', '..bcb..', '.b.c.b.', '.b...b.', '..bbb..'], // a coil
  ['..bbb..', '.bebeb.', '.bbbbb.', '..bcb..', '.bbbbb.', '..bcb..', '.aaaaa.'], // a totem
  ['..bbb..', '.bcccb.', 'bcceecb', 'bcceecb', '.bcccb.', '..bbb..', '..bab..'], // an eye pod
  ['...e...', '...c...', '...c...', '..bcb..', '...c...', '...c...', '.aaaaa.'], // an antenna
  ['..cc...', '.cddc..', '.cddc.c', '..cc.cdc', '.cdc.cdc', 'cdddc.c.', '.ccc....'], // a stack of bubbles
];
const BEASTS = [
  [['.b...b.', '.bbbbb.', 'bbebebb', '.bbbbb.', '.b.b.b.'], ['.b...b.', '.bbbbb.', 'bbebebb', '.bbbbb.', 'b.b.b.b']],
  [['..bbb..', '.bbbbb.', 'bbdbdbb', 'bbbbbbb', 'a.a.a.a'], ['..bbb..', '.bbbbb.', 'bbdbdbb', 'bbbbbbb', '.a.a.a.']],
  [['b.....b', '.b.b.b.', '..bbb..', '.bbebb.', '..bbb..'], ['.b...b.', 'b.b.b.b', '..bbb..', '.bbebb.', '..bbb..']],
  [['..ccc..', '.cdcdc.', '.ccccc.', '..bbb..', '.b.b.b.'], ['..ccc..', '.cdcdc.', '.ccccc.', '..bbb..', 'b.b.b.b']],
  [['bb.....', 'bbbbbbb', 'bebbbbb', 'bbbbbbb', '.b.b.b.'], ['.bb....', 'bbbbbbb', 'bebbbbb', 'bbbbbbb', 'b.b.b.b']],
  [['..e.e..', '.bbbbb.', 'bbbbbbb', '.bbbbb.', '..b.b..'], ['.e...e.', '.bbbbb.', 'bbbbbbb', '.bbbbb.', '.b...b.']],
];
const HOUSE = ['..bb..', '.bccb.', 'bccccb', 'bcdecb', 'bccccb', 'bcbbcb', 'aaaaaa'];
const FOLK_SPRITE = ['.bcb.', 'bcecb', '.bbb.', 'bbbbb', '.b.b.'];

const looks = new Map();
/** The planet's colours, worked out once: the palette as css, and each darker or lighter. */
function look(spec) {
  let l = looks.get(spec.name);
  if (!l) {
    const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
    const [d, m, c, f, e] = spec.pal;
    looks.set(spec.name, l = { css: spec.pal.map(p => rgb(...p)), rgb: spec.pal, deep: rgb(...mix(d, [0, 0, 0], 0.4)), pale: rgb(...mix(c, [255, 255, 255], 0.35)), mid2: rgb(...mix(m, d, 0.5)), seed: Math.abs(javaHash(spec.name)) % 9000 + 11, f, e });
  }
  return l;
}

const GROUND = [
  (i, j, L, s) => (((i + j) >> 2) & 1 ? (hash(i, j, s) > 0.97 ? L.css[2] : L.css[1]) : L.css[0]),
  (i, j, L, s) => { const b = hash(i >> 2, j >> 2, s); return (i & 3) === 0 || (j & 3) === 0 ? L.css[0] : b > 0.6 ? L.css[1] : b > 0.2 ? L.mid2 : L.css[0]; },
  (i, j, L, s) => { const v = Math.sin((i + j * 0.6) / 6 + noise(i / 14, j / 14, s) * 3); return v > 0.5 ? L.css[2] : v > -0.2 ? L.css[1] : L.css[0]; },
  (i, j, L, s) => { const h = hash(i, j, s); return h > 0.985 ? L.css[2] : h > 0.9 ? L.css[1] : L.css[0]; },
  (i, j, L, s) => (((i >> 2) + (j >> 2)) & 1 ? L.css[1] : hash(i, j, s) > 0.95 ? L.css[2] : L.mid2),
  (i, j, L, s) => { const v = noise(i / 12, j / 12, s); return v > 0.62 ? L.css[2] : v > 0.4 ? L.css[1] : L.css[0]; },
  (i, j, L, s) => (i % 9 === 0 || j % 9 === 0 ? L.css[2] : hash(i >> 3, j >> 3, s) > 0.5 ? L.css[1] : L.mid2),
  (i, j, L, s) => { const o = ((j >> 1) & 1) * 2; return ((i + o) & 3) === 0 ? L.css[0] : ((i + o) >> 2) % 3 === 0 ? L.css[2] : L.css[1]; },
  (i, j, L, s) => { const b = Math.floor(i / 6), h = hash(b, 1, s); return h > 0.66 ? L.css[1] : h > 0.33 ? L.mid2 : L.css[0]; },
  (i, j, L, s) => (((i + j) % 8 === 0 || ((i - j) % 8 + 8) % 8 === 0) ? L.css[2] : hash(i >> 2, j >> 2, s) > 0.5 ? L.css[1] : L.css[0]),
];

const inZone = (x, y) => SLOTS.some(([sx, sy]) => Math.abs(x - sx) < 760 && Math.abs(y - sy) < 700) || Math.hypot(x - PAD.x, y - PAD.y) < 520 || Math.hypot(x - ALTAR.x, y - ALTAR.y) < 300;

export function paintFrontier(spec) {
  const L = look(spec);
  return function paint(g, ws, cx, cy, clock) {
    const ctx = g.ctx;
    cachedPixels(g, spec.name, 16, cx, cy, (i, j) => GROUND[spec.ground](i, j, L, L.seed));
    const box = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x - cx), Math.round(y - cy), w, h); };
    const on = (x, y, pad = 200) => x - cx > -pad && y - cy > -pad && x - cx < W + pad && y - cy < H + pad;
    const pal = L.css;

    // props and creatures, thinly scattered over everything but the working ground
    scatter(380, L.seed, 0.4, 80, cx, cy, (x, y, h, i, j) => {
      if (inZone(x, y)) return;
      sprite(g, PROPS[spec.props[h > 0.5 ? 1 : 0]], pal, x - cx, y - cy, h > 0.8 ? 6 : 4);
    });
    scatter(900, L.seed + 3, 0.5, 160, cx, cy, (x, y, h, i, j) => {
      const bx = x + Math.sin(clock / 70 + h * 9) * 90, by = y + Math.cos(clock / 90 + h * 7) * 60;
      if (inZone(bx, by)) return;
      const frame = Math.floor(clock / 14 + h * 5) % 2;
      sprite(g, BEASTS[spec.creature][frame], pal, bx - cx, by - cy, 5, Math.cos(clock / 70 + h * 9) < 0);
    });

    // the stones to read
    LORE_AT.forEach(([x, y], k) => {
      if (!on(x, y)) return;
      box(x - 16, y - 40, 32, 44, L.deep); box(x - 12, y - 36, 24, 36, pal[2]);
      for (let r = 0; r < 3; r++) box(x - 8, y - 30 + r * 9, 16 - (r % 2) * 6, 3, ws.lore[k] ? pal[4] : pal[0]);
    });

    ws.mods.forEach((m, mi) => MOD_PAINT[m.kind]?.(m, ws, { L, box, on, g, ctx, cx, cy, clock, mi, pal }));

    // the altar
    if (on(ALTAR.x, ALTAR.y)) {
      const n = ws.mods.filter(m => MOD_DONE(m)).length, lit = ws.won ? 4 : n;
      box(ALTAR.x - 70, ALTAR.y - 20, 140, 50, L.deep); box(ALTAR.x - 60, ALTAR.y - 30, 120, 50, pal[1]);
      box(ALTAR.x - 40, ALTAR.y - 70, 80, 44, pal[2]); box(ALTAR.x - 30, ALTAR.y - 62, 60, 30, L.deep);
      for (let k = 0; k < 4; k++) box(ALTAR.x - 28 + k * 15, ALTAR.y - 58, 11, 22, k < lit ? pal[4] : pal[0]);
      if (ws.won) for (let k = 0; k < 6; k++) box(ALTAR.x - 34 + k * 12, ALTAR.y - 100 - ((Math.floor(clock / 5) + k * 7) % 9) * 8, 6, 6, pal[4]);
      g.label(spec.name.toUpperCase(), ALTAR.x - cx, ALTAR.y + 56 - cy, 2, '#fff2d8');
    }
  };
}

const MOD_DONE = m => MODULES[m.kind].done(m);
const FOLK = [[-320, -120], [320, -120], [0, 260]], SOURCE = [[-660, 250], [660, 250], [0, -520]];

// ---------------------------------------------------------------- the modules
const at = (m, dx, dy) => ({ x: m.at.x + dx, y: m.at.y + dy });
const MOD_PAINT = {
  nodes(m, ws, { L, box, on, g, cx, cy, clock, mi, pal }) {
    m.pos.forEach((p, k) => {
      if (!on(p.x, p.y)) return;
      box(p.x - 14, p.y - 44, 28, 48, L.deep); box(p.x - 10, p.y - 40, 20, 40, pal[1]);
      const lit = m.lit[k], pulse = Math.floor(clock / 8 + k * 3) % 3;
      box(p.x - 12, p.y - 66, 24, 24, lit ? pal[4] : pal[0]);
      if (lit) for (const [dx, dy] of [[-22, -54], [22, -54], [0, -78], [0, -34]]) box(p.x + dx - 3, p.y + dy - 3 - pulse * 2, 6, 6, pal[4]);
      holdBar(g, p.x - cx, p.y - cy + 20, (ws.held[`${mi}:n${k}`] ?? 0) / 90);
    });
  },
  fetch(m, ws, { L, box, on, clock, pal }) {
    m.pos.forEach((p, k) => {
      if (m.got[k] || !on(p.x, p.y)) return;
      const bob = Math.round(Math.sin(clock / 12 + k * 2) * 2) * 2;
      box(p.x - 10, p.y - 16 + bob, 20, 20, pal[3]); box(p.x - 5, p.y - 22 + bob, 10, 8, pal[4]); box(p.x - 14, p.y + 6, 28, 5, 'rgba(0,0,0,.25)');
    });
    if (on(m.at.x, m.at.y)) {
      box(m.at.x - 38, m.at.y - 30, 76, 46, L.deep); box(m.at.x - 32, m.at.y - 26, 64, 38, pal[1]); box(m.at.x - 28, m.at.y - 26, 56, 8, L.deep);
      for (let k = 0; k < m.n; k++) box(m.at.x - 24 + k * 14, m.at.y - 8, 10, 14, k < m.put ? pal[4] : pal[0]);
    }
  },
  lights(m, ws, { L, box, on, clock, pal }) {
    for (let k = 0; k < 9; k++) {
      const p = at(m, ((k % 3) - 1) * 130, (Math.floor(k / 3) - 1) * 130);
      if (!on(p.x, p.y)) continue;
      box(p.x - 52, p.y - 52, 104, 104, L.deep); box(p.x - 46, p.y - 46, 92, 92, m.g[k] ? pal[4] : pal[0]);
      if (m.g[k]) box(p.x - 30, p.y - 30, 60, 60, L.pale); else box(p.x - 20, p.y - 20, 40, 40, L.mid2);
    }
  },
  sequence(m, ws, { L, box, on, g, cx, cy, clock, pal }) {
    PAD_AT.forEach(([dx, dy], k) => {
      const p = at(m, dx, dy);
      if (!on(p.x, p.y)) return;
      const lit = m.flash === k;
      box(p.x - 48, p.y - 48, 96, 96, L.deep);
      box(p.x - 42, p.y - 42, 84, 84, lit ? pal[4] : [pal[1], pal[3], pal[2], pal[0]][k]);
      if (lit) box(p.x - 26, p.y - 26, 52, 52, L.pale);
    });
    if (on(m.at.x, m.at.y)) {
      box(m.at.x - 30, m.at.y - 30, 60, 60, L.deep); box(m.at.x - 24, m.at.y - 24, 48, 48, m.phase === 'idle' ? pal[2] : pal[0]);
      g.label(m.phase === 'show' ? 'WATCH' : m.phase === 'input' ? 'NOW YOU' : m.fin ? 'DONE' : 'PLINTH (E)', m.at.x - cx, m.at.y + 60 - cy, 2, '#fff2d8');
    }
  },
  ferry(m, ws, { L, box, on, clock, pal }) {
    if (!on(m.at.x + 250, m.at.y, 800)) return;
    box(m.at.x - 200, m.at.y - 620, 400, 1240, L.deep);
    box(m.at.x + 200, m.at.y - 620, 500, 320, L.deep); box(m.at.x + 200, m.at.y + 300, 500, 320, L.deep);
    for (let y = -600; y < 600; y += 40) for (let x = -190; x < 690; x += 48) if (hash(x, y, L.seed) > 0.8 && !(x >= 200 && Math.abs(y) < 300)) box(m.at.x + x, m.at.y + y + (Math.floor(clock / 20) % 2) * 6, 22, 5, L.mid2);
    box(m.at.x + 200, m.at.y - 300, 500, 600, pal[1]); box(m.at.x + 210, m.at.y - 290, 480, 580, pal[2]);
    for (let k = 0; k < 8; k++) box(m.at.x + 230 + k * 56, m.at.y - 270 + (k % 3) * 40, 14, 14, pal[1]);
    const px = m.at.x + ferryDx(ws.t);
    box(px - 56, m.at.y - 56, 112, 112, L.deep); box(px - 50, m.at.y - 50, 100, 100, pal[3]);
    for (let k = 0; k < 4; k++) box(px - 46, m.at.y - 40 + k * 22, 92, 6, pal[0]);
    box(m.at.x - 300, m.at.y - 8, 100, 16, pal[1]);
    if (!m.got) { const p = at(m, 470, 0); box(p.x - 14, p.y - 30, 28, 28, pal[4]); box(p.x - 8, p.y - 24, 16, 16, L.pale); }
  },
  tide(m, ws, { L, box, on, clock, pal }) {
    if (!on(m.at.x + 200, m.at.y, 800)) return;
    const low = lowTide(ws.t);
    box(m.at.x - 300, m.at.y - 450, 1000, 900, L.deep);
    for (let y = -440; y < 440; y += 36) for (let x = -290; x < 690; x += 44) if (hash(x, y, L.seed + 1) > 0.55) box(m.at.x + x + (Math.floor(clock / 16 + y) % 3) * 6, m.at.y + y, 24, 6, pal[2]);
    box(m.at.x + 300, m.at.y - 250, 400, 500, pal[1]); box(m.at.x + 310, m.at.y - 240, 380, 480, pal[2]);
    box(m.at.x - 300, m.at.y - 100, 600, 200, low ? pal[1] : 'rgba(255,255,255,.12)');
    if (low) for (let x = -290; x < 290; x += 40) box(m.at.x + x, m.at.y - 90 + (x / 40 & 1) * 100, 18, 8, pal[0]);
    if (!m.got) { const p = at(m, 480, 0); box(p.x - 14, p.y - 20, 28, 20, pal[3]); box(p.x - 8, p.y - 30, 16, 12, pal[4]); }
  },
  patrol(m, ws, { L, box, on, g, cx, cy, clock, pal }) {
    if (!on(m.at.x, m.at.y, 800)) return;
    const R = sightOf(m);
    ctxTint(g, cx, cy, m.at.x - 520, m.at.y - 470, 1040, 940, m.off ? 'rgba(80,220,120,.07)' : 'rgba(200,40,60,.08)');
    for (let k = 0; k < m.count; k++) {
      const s = sentryAt(m, k, ws.t);
      if (!m.off) { box(s.x - R, s.y - R, R * 2, R * 2, 'rgba(255,60,70,.13)'); box(s.x - R / 2, s.y - R / 2, R, R, 'rgba(255,90,90,.12)'); }
      box(s.x - 18, s.y - 70, 36, 70, '#22232c'); box(s.x - 12, s.y - 64, 24, 40, '#4a4c5c');
      box(s.x - 14, s.y - 56, 28, 8, m.off ? '#2a3a2a' : '#ff3c46'); box(s.x - 24, s.y - 40, 8, 30, '#22232c'); box(s.x + 16, s.y - 40, 8, 30, '#22232c');
    }
    const j = m.at;
    box(j.x - 26, j.y - 20, 52, 28, '#22232c'); box(j.x - 18, j.y - 100, 36, 84, '#2e2f3a'); box(j.x - 4, j.y - 130, 8, 34, '#22232c');
    box(j.x - 10, j.y - 70, 20, 20, m.off ? '#70ff90' : '#ff4650');
    if (!m.off) for (let k = 0; k < 3; k++) box(j.x - 30 - k * 12, j.y - 132 - ((Math.floor(clock / 8) + k) % 3) * 4, 6, 6, '#ff9096');
    holdBar(g, j.x - cx, j.y - cy + 30, (ws.held[`${ws.mods.indexOf(m)}:jammer`] ?? 0) / 120);
  },
  folk(m, ws, { L, box, on, g, cx, cy, clock, pal }) {
    if (!on(m.at.x, m.at.y, 900)) return;
    for (const [dx, dy] of [[-480, -260], [-160, -330], [160, -330], [480, -260], [-560, 40], [560, 40], [-160, 130], [160, 130], [-400, 380], [400, 380]]) {
      const p = at(m, dx, dy);
      sprite(g, HOUSE, pal, p.x - cx, p.y + 40 - cy, 8);
    }
    FOLK.forEach(([dx, dy], k) => {
      const p = at(m, dx, dy), bob = Math.round(Math.sin(clock / 10 + k) * 2) * 2;
      sprite(g, FOLK_SPRITE, pal, p.x - cx, p.y - cy + bob, 8);
      if (m.stage[k] < 3) box(p.x - 6, p.y - 76 + bob, 12, 12, m.stage[k] === 2 ? pal[3] : m.stage[k] === 1 ? pal[4] : pal[2]); // what it wants
      else box(p.x - 6, p.y - 76 + bob, 12, 12, pal[1]);
    });
    SOURCE.forEach(([dx, dy], k) => {
      if (m.stage[k] !== 1) return;
      const p = at(m, dx, dy);
      for (let a = 0; a < 5; a++) box(p.x - 30 + a * 14, p.y - 10 - (a % 2) * 8, 16, 16, pal[3]);
      box(p.x - 10, p.y - 34, 20, 8, pal[4]);
    });
  },
  grow(m, ws, { L, box, on, clock, pal }) {
    const w = at(m, 0, -200);
    if (on(w.x, w.y)) { box(w.x - 34, w.y - 30, 68, 44, L.deep); box(w.x - 26, w.y - 24, 52, 32, pal[1]); box(w.x - 16, w.y - 20, 32, 20, 'rgba(120,200,255,.8)'); box(w.x - 30, w.y - 58, 8, 30, L.deep); box(w.x + 22, w.y - 58, 8, 30, L.deep); box(w.x - 30, w.y - 62, 60, 8, L.deep); }
    for (let k = 0; k < m.n; k++) {
      const p = at(m, (k - 1.5) * 180, 120);
      if (!on(p.x, p.y)) continue;
      box(p.x - 54, p.y - 40, 108, 80, L.deep); box(p.x - 48, p.y - 34, 96, 68, L.mid2);
      const s = m.pl[k], stage = s === -1 ? -1 : s === -2 ? 3 : Math.min(2, Math.floor((ws.t - s) / (GROW / 3)));
      if (stage >= 0) { box(p.x - 3, p.y - 12 - stage * 14, 6, 14 + stage * 14, pal[3]); if (stage >= 1) box(p.x - 14, p.y - 18 - stage * 6, 12, 8, pal[3]); }
      if (stage === 2) box(p.x - 10, p.y - 52, 20, 20, pal[4]);
      if (stage === 3) box(p.x - 12, p.y - 6, 24, 12, pal[1]);
    }
  },
  maze(m, ws, { L, box, on, pal }) {
    const o = mazeOrigin(m);
    if (!on(m.at.x, m.at.y, 700)) return;
    box(o.x, o.y, MZ.cols * MZ.cw, MZ.rows * MZ.ch, 'rgba(0,0,0,.18)');
    for (let i = 0; i <= MZ.cols; i++) for (let j = 0; j < MZ.rows; j++) if (m.v[i][j]) { box(o.x + i * MZ.cw - 9, o.y + j * MZ.ch - 9, 18, MZ.ch + 18, L.deep); box(o.x + i * MZ.cw - 6, o.y + j * MZ.ch - 6, 12, MZ.ch + 12, pal[2]); }
    for (let i = 0; i < MZ.cols; i++) for (let j = 0; j <= MZ.rows; j++) if (m.h[i][j]) { box(o.x + i * MZ.cw - 9, o.y + j * MZ.ch - 9, MZ.cw + 18, 18, L.deep); box(o.x + i * MZ.cw - 6, o.y + j * MZ.ch - 6, MZ.cw + 12, 12, pal[2]); }
    if (!m.got) { const p = { x: o.x + (m.goal[0] + 0.5) * MZ.cw, y: o.y + (m.goal[1] + 0.5) * MZ.ch }; box(p.x - 16, p.y - 16, 32, 32, pal[4]); box(p.x - 8, p.y - 8, 16, 16, L.pale); }
  },
};

function ctxTint(g, cx, cy, x, y, w, h, colour) { g.ctx.fillStyle = colour; g.ctx.fillRect(Math.round(x - cx), Math.round(y - cy), w, h); }

export const bannerFrontier = ws => `${ws.mods.filter(m => MOD_DONE(m)).length} / ${ws.mods.length} DONE`;
void FRONTIER; void specOf; void MW; void MH;
