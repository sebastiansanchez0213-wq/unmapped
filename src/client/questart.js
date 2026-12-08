// The long quest chain on screen (sim/deep.js): people, relics, tablets, pylons, landmarks, the creatures and their
// shots, drifting motes. All of it in hard square pixels (3 px cells) from the planet's own palette.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { CFG, deepOf, stepOf, foeInfo, FAINT, hs } from '../sim/deep.js';
import { rgb } from './g.js';
import { pixelled } from './pixelled.js';
import { textWidth } from './pixeltext.js';

const CELL = 3;
const box = (g, c, x, y, w, h) => { g.color(...c); g.fill(x, y, w, h); };
const poly = (g, c, pts) => { g.color(...c); g.poly(pts.map(p => p[0]), pts.map(p => p[1])); };
const dark = (c, k = 0.55) => c.map(v => Math.round(v * k));
const lift = (c, k = 0.5) => c.map(v => Math.round(v + (255 - v) * k));
const PYLON = [[236, 70, 70], [90, 220, 110], [90, 150, 255], [244, 244, 236]];

const label = (screen, text, x, y, col = [255, 236, 170]) => {
  const w = textWidth(text);
  box(screen, [16, 10, 20, 205], x - w / 2 - 4, y - 3, w + 8, 13);
  screen.text(text, x - w / 2, y, 1, rgb(...col));
};

// Four odd body plans for the people (no bodies with heads and limbs): look 0 a tower of hollow rings, 1 a colony of
// cells round a lit core, 2 a bell that is mostly sound, 3 a small weather with a lantern in it.
export function npc(g, x, y, P, look, clock) {
  const c = clock * 0.07 + x * 0.01, hov = Math.round(Math.sin(c) * 2) * CELL, base = y - 18 + hov;
  box(g, [10, 6, 12, 90], x - 30, y - 6, 60, 6); box(g, [10, 6, 12, 60], x - 18, y - 12, 36, 6);
  const eye = (ex, ey, s = 1) => { box(g, [20, 12, 20], ex, ey, 6 * s, 9 * s); box(g, P.glow, ex + (Math.sin(c * 2) > 0 ? 3 : 0) * s, ey + 3 * s, 3 * s, 3 * s); };
  if (look === 0) { // the ring tower: five hollow rings leaning on each other
    for (let i = 0; i < 5; i++) {
      const w = 54 - i * 7, sx = Math.round(Math.sin(c * 1.3 + i * 0.8) * 4) * 2, ry = base - i * 21, col = i % 2 ? P.main : P.second;
      box(g, dark(col, 0.55), x - w / 2 + sx - 3, ry - 21, w + 6, 24); box(g, col, x - w / 2 + sx, ry - 18, w, 18);
      box(g, [14, 8, 18], x - w / 2 + sx + 9, ry - 12, w - 18, 6);
      if ((i + (clock >> 5)) % 5 === 0) box(g, P.glow, x - w / 2 + sx + 12, ry - 12, w - 24, 6);
    }
    eye(x - 3 + Math.round(Math.sin(c * 1.3 + 3.2) * 4) * 2, base - 4 * 21 - 12);
  } else if (look === 1) { // the colony: cells on threads orbiting a lit core
    box(g, [...P.glow, 70 + Math.sin(c * 2) * 30], x - 27, base - 78, 54, 54);
    for (let i = 0; i < 9; i++) {
      const a = c * (i % 2 ? 1 : -1.3) + i * 0.7, r = 18 + (i % 3) * 14, cx2 = x + Math.cos(a) * r * 1.2, cy2 = base - 51 + Math.sin(a) * r * 0.8, s = 9 + (i % 3) * 3;
      box(g, [...dark(P.second, 0.5), 160], x + Math.cos(a) * r * 0.5 - 1, base - 51 + Math.sin(a) * r * 0.3, 3, 3);
      box(g, dark(P.main), cx2 - s / 2 - 3, cy2 - s / 2 - 3, s + 6, s + 6); box(g, i % 2 ? P.main : P.second, cx2 - s / 2, cy2 - s / 2, s, s); box(g, P.glow, cx2 - 1, cy2 - 1, 3, 3);
    }
    box(g, lift(P.glow, 0.5), x - 9, base - 60, 18, 18); eye(x - 3, base - 57, 0.8);
  } else if (look === 2) { // the bell: a hollow shell with the sound rippling off it
    for (let i = 0; i < 4; i++) { const rr = ((clock * 0.8 + i * 18) % 72), al = 150 - rr * 2; if (al > 0) { box(g, [...P.glow, al], x - 12 - rr, base - 66 - rr * 0.2, 3, 30 + rr * 0.4); box(g, [...P.glow, al], x + 9 + rr, base - 66 - rr * 0.2, 3, 30 + rr * 0.4); } }
    poly(g, dark(P.main), [[x - 33, base], [x - 21, base - 78], [x + 21, base - 78], [x + 33, base]]);
    poly(g, P.main, [[x - 27, base - 3], [x - 18, base - 75], [x + 18, base - 75], [x + 27, base - 3]]);
    box(g, [14, 8, 18], x - 21, base - 6, 42, 9); const sw = Math.round(Math.sin(c * 3) * 6); box(g, P.second, x - 3 + sw, base - 9, 6, 15);
    eye(x - 15, base - 54, 0.8); eye(x + 9, base - 54, 0.8);
    box(g, P.second, x - 6, base - 90, 12, 12);
  } else { // the weather: a small cloud that rains, with a lantern swinging inside
    for (const [dx, dy, w, h] of [[-30, -78, 36, 24], [-9, -90, 42, 33], [12, -75, 33, 21], [-18, -66, 45, 21]]) { box(g, dark(lift(P.main, 0.3), 0.7), x + dx - 3, base + dy - 3, w + 6, h + 6); }
    for (const [dx, dy, w, h] of [[-30, -78, 36, 24], [-9, -90, 42, 33], [12, -75, 33, 21], [-18, -66, 45, 21]]) { box(g, lift(P.main, 0.3), x + dx, base + dy, w, h); }
    const sw2 = Math.round(Math.sin(c * 2) * 6); box(g, dark(P.second), x - 1 + sw2 / 2, base - 48, 3, 18);
    box(g, [255, 226, 150, 110 + Math.sin(c * 4) * 50], x - 12 + sw2, base - 33, 24, 27); box(g, [255, 240, 190], x - 6 + sw2, base - 27, 12, 15);
    for (let i = 0; i < 7; i++) { const dy2 = (clock * 1.6 + i * 23) % 60; box(g, [...lift(P.glow, 0.4), 200 - dy2 * 2.5], x - 33 + i * 11, base - 48 + dy2, 3, 6); }
    eye(x - 15, base - 72, 0.8); eye(x + 6, base - 72, 0.8);
  }
}
export function relic(g, x, y, P, clock, k) {
  const fl = Math.round(Math.sin(clock * 0.06 + k) * 4) * 1.5, g2 = 130 + Math.sin(clock * 0.1 + k) * 70;
  box(g, [...P.glow, 40], x - 24, y - 54 + fl, 48, 48);
  poly(g, dark(P.glow, 0.7), [[x, y - 66 + fl], [x - 15, y - 36 + fl], [x, y - 9 + fl], [x + 15, y - 36 + fl]]);
  poly(g, P.glow, [[x, y - 60 + fl], [x - 9, y - 38 + fl], [x, y - 18 + fl], [x + 9, y - 38 + fl]]);
  box(g, [255, 255, 255, g2], x - 3, y - 48 + fl, 3, 9);
  for (let j = 0; j < 3; j++) { const a = clock * 0.05 + j * 2.1 + k; box(g, [...P.glow, 190], x + Math.cos(a) * 24, y - 36 + fl + Math.sin(a) * 15, 3, 3); }
}

export function cache(g, x, y, P, clock, k) {
  box(g, dark(P.second), x - 21, y - 24, 42, 24); box(g, P.second, x - 18, y - 21, 36, 18);
  box(g, dark(P.main), x - 21, y - 33, 42, 12); box(g, P.main, x - 18, y - 30, 36, 6);
  box(g, [...P.glow, 140 + Math.sin(clock * 0.1 + k) * 80], x - 6, y - 24, 12, 9);
  for (let j = 0; j < 2; j++) box(g, [...P.glow, 200], x - 12 + ((clock * 0.4 + j * 17 + k * 7) % 30), y - 40 - ((clock * 0.5 + j * 13) % 20), 3, 3);
}

export function lore(g, x, y, P, read, clock) {
  box(g, dark(P.second, 0.5), x - 24, y - 6, 48, 6);
  poly(g, dark(P.second, 0.8), [[x - 21, y - 3], [x - 18, y - 84], [x, y - 93], [x + 18, y - 84], [x + 21, y - 3]]);
  poly(g, P.second, [[x - 15, y - 6], [x - 12, y - 81], [x, y - 87], [x + 12, y - 81], [x + 15, y - 6]]);
  for (let j = 0; j < 5; j++) box(g, [...P.glow, read ? 70 : 150 + Math.sin(clock * 0.08 + j) * 60], x - 9 + (j % 2) * 3, y - 75 + j * 12, 12 - (j % 3) * 3, 3);
}

export function pylon(g, x, y, look, lit, live, clock) {
  const c = PYLON[look % 4], a = lit ? 230 : live ? 110 + Math.sin(clock * 0.08) * 40 : 55;
  box(g, [50, 44, 54], x - 21, y - 9, 42, 9);
  poly(g, [70, 62, 76], [[x - 15, y - 6], [x - 12, y - 96], [x + 12, y - 96], [x + 15, y - 6]]);
  box(g, [...c, a], x - 6, y - 90, 12, 72);
  box(g, [...c, lit ? 255 : 120], x - 12, y - 108, 24, 15);
  if (lit) { box(g, [...c, 70], x - 18, y - 300, 36, 200); box(g, [...c, 140], x - 6, y - 300, 12, 200); }
}

export function land(g, x, y, P, name, clock) {
  for (const dx of [-60, 54]) { box(g, dark(P.second, 0.7), x + dx, y - 150, 12, 150); box(g, P.second, x + dx + 3, y - 147, 6, 144); }
  box(g, dark(P.second, 0.7), x - 63, y - 162, 129, 12); box(g, P.main, x - 60, y - 159, 123, 6);
  for (let j = 0; j < 4; j++) box(g, [...P.glow, 80 + ((clock * 2 + j * 40) % 100)], x - 45 + j * 27, y - 144 + ((clock + j * 31) % 120), 6, 9);
  for (let j = 0; j < 7; j++) { const a = j * 0.9 + hs(x | 0, j, 3) * 0.5, d = 150 + (j % 3) * 70; box(g, dark(P.second, 0.6), x + Math.cos(a) * d - 9, y - 3 + Math.sin(a) * d * 0.5 - 21, 18, 24); box(g, P.second, x + Math.cos(a) * d - 6, y - 3 + Math.sin(a) * d * 0.5 - 24, 12, 24); }
}

// ---- creatures: a silhouette each, the planet's colours, and one pose per state ----

const ALIAS = { leech: 'worm', hound: 'quad', warden: 'giant', root: 'bulb' };

export function foe(g, f, T, P, clock) {
  const x = Math.round(f.x), y = Math.round(f.y), big = T.def.type === 'guardian', k = big ? 2.4 : 1, dir = f.dx < 0 ? -1 : 1;
  const sil = ALIAS[T.def.look] ?? T.def.look, tint = T.def.tint ?? P.main, hi = T.def.glow ?? P.glow;
  const up = f.st === 'sprawl', flash = f.st === 'wind' || f.st === 'aim', moving = f.st === 'stalk' || f.st === 'lunge' || f.st === 'home';
  const vy = up ? 0.5 : 1;
  const shake = flash ? ((clock % 4 < 2) ? 3 : -3) : 0;
  const ph = clock * (moving ? 0.35 : 0.06) + (f.hx % 13);
  const bx = (c, ox, oy, w, h) => { const xx = x + shake + (dir < 0 ? -ox - w : ox) * k; box(g, c, Math.round(xx), Math.round(y + oy * k * vy), Math.round(w * k) || 1, Math.round(h * k * vy) || 1); };
  const body = flash ? lift(tint, 0.35) : tint;
  if (sil === 'worm') { // a ribbon of beads with a ring mouth at each end and no head
    for (let i = 7; i >= 0; i--) {
      const sx = (i * 10 + Math.sin(ph + i * 0.9) * (moving ? 8 : 3)) * -1, w = 15 - (i % 4 === 0 ? 0 : 3), sy = -w - (up ? -4 : Math.abs(Math.sin(ph + i)) * 5);
      bx(dark(body, 0.6), sx - 1, sy - 1, w + 2, w + 2); bx(i % 2 ? body : lift(body, 0.12), sx, sy, w, w);
      if (i % 3 === 1) { bx([20, 8, 14], sx + 4, sy + 4, 6, 6); bx(hi, sx + 6 + Math.round(Math.sin(ph + i)), sy + 6, 3, 3); }
    }
    for (const [mx, my] of [[4, -22], [-82 + Math.sin(ph + 7 * 0.9) * 3, -16]]) { bx(up ? lift(hi, 0.3) : [20, 8, 14], mx, my, 15, 15); bx(body, mx + 4, my + 4, 7, 7); bx(hi, mx + 6, my + 6, 3, 3); for (let r = 0; r < 4; r++) bx([244, 236, 228], mx + (r % 2 ? 15 : -3), my + r * 3, 3, 3); }
  } else if (sil === 'quad') { // a swarm: hollow-hearted cloud of shards that is one animal
    const n = 9, spread = moving ? 34 : 24;
    bx([...hi, 60 + Math.sin(ph) * 30], -spread, -54 - spread * 0.4, spread * 2, spread * 1.5);
    for (let i = 0; i < n; i++) {
      const a = ph * (i % 2 ? 1 : -1.2) + i * 0.7, r = 18 + (i % 3) * 10 + (moving ? 8 : 0), sx = Math.cos(a) * r * 1.2, sy = -34 + Math.sin(a) * r * 0.75, s = 9 + (i % 3) * 3;
      bx(dark(body, 0.5), sx - s / 2 - 1, sy - s / 2 - 1, s + 2, s + 2); bx(i % 2 ? body : lift(body, 0.15), sx - s / 2, sy - s / 2, s, s);
      if (i % 3 === 0) { bx([20, 8, 14], sx - 2, sy - 2, 5, 5); bx(hi, sx - 1, sy - 1, 3, 3); }
      bx(dark(body, 0.45), sx * 0.45 - 1, -34 + (sy + 34) * 0.45, 3, 3);
    }
    for (let j = 0; j < 3; j++) bx([240, 232, 220], -3 + j * 4, -36, 2, 6);
  } else if (sil === 'giant') { // a totem of hollow blocks that slide against each other round one tall eye
    for (let i = 0; i < 6; i++) {
      const w = 54 - (i % 2) * 10, sxo = Math.round(Math.sin(ph * 0.7 + i * 0.9) * (flash ? 8 : 4)), ry = -i * 18 - 18;
      bx(dark(body, 0.5), -w / 2 + sxo - 2, ry - 2, w + 4, 20); bx(i % 2 ? body : P.second, -w / 2 + sxo, ry, w, 16); bx([14, 8, 20], -w / 2 + 8 + sxo, ry + 5, w - 16, 6);
      if ((i + (clock >> 4)) % 6 === 0) bx(hi, -w / 2 + 14 + sxo, ry + 5, w - 28, 6);
    }
    const ex = Math.max(-6, Math.min(6, (f.dx ?? 0) * 6)); bx(lift(hi, flash ? 0.7 : 0.2), -9, -78, 18, 21); bx([14, 8, 20], ex - 3, -72, 6, 12);
    for (let j = 0; j < 5; j++) bx([...hi, 190], 24 + Math.sin(ph + j) * 3, -96 + j * 18 + (flash ? -6 : 0), 3, 9);
  } else if (sil === 'bulb') {
    const open = f.st === 'aim' || f.st === 'wind';
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 - 2.7, len = 56 + (i % 3) * 14;
      for (let j = 1; j < 7; j++) { const w = 8 - j; bx(dark(body, 0.5), Math.cos(a) * len * j / 6 + Math.sin(ph + i + j) * 4 - 4, Math.sin(a) * len * j / 6 * 0.5 - 5, w + 2, w + 2); }
    }
    bx(dark(body, 0.55), -32, -62, 64, 62); bx(body, -28, -58, 56, 54); bx(lift(body, 0.15), -20, -52, 24, 20);
    bx(open ? lift(hi, 0.6) : dark(hi, 0.4), -14, -34, 28, open ? 22 : 8); bx([20, 6, 12], -9, -30, 18, open ? 14 : 3);
  } else if (sil === 'eye') {
    const fl = Math.round(Math.sin(ph) * 5);
    bx(dark(body, 0.6), -33, -75 + fl, 66, 51); bx(up ? dark(body, 0.5) : [244, 240, 236], -27, -69 + fl, 54, 39);
    const ix = Math.max(-12, Math.min(12, (f.dx ?? 0) * 12));
    bx(hi, ix - 9, -63 + fl, 21, 27); bx([14, 8, 20], ix - 3, -57 + fl, 9, 15);
    for (let i = -3; i <= 3; i++) bx(dark(body, 0.4), i * 9 - 2, -81 + fl - Math.abs(i) % 2 * 4, 3, 9);
    for (let i = -2; i <= 2; i++) bx(dark(body, 0.5), i * 12, -24 + fl, 4, 18 + Math.round(Math.sin(ph + i) * 4));
  } else if (sil === 'star') {
    const r = 1 + Math.sin(ph) * 0.1;
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + ph * 0.1; for (let j = 1; j <= 4; j++) bx(i % 2 ? dark(body, 0.6) : body, Math.cos(a) * j * 9 * r - 3, -36 + Math.sin(a) * j * 9 * r - 3, 7, 7); }
    bx(lift(hi, 0.3), -9, -45, 18, 18); bx([14, 8, 20], -3, -39, 6, 6);
  } else { // three panels of light that fold and unfold, trailing dust
    const fl = Math.round(Math.sin(ph * 2) * 8);
    for (const [i, s] of [[0, -1], [1, 0], [2, 1]]) {
      const ox = s * 24, h2 = 30 + Math.abs(fl) * (i === 1 ? 0.5 : 1), sk = s * fl * 0.6;
      poly(g, dark(body, 0.7), [[x + shake + ox * k, y - (51 + h2) * k * vy], [x + shake + (ox + 12 + sk) * k, y - 30 * k * vy], [x + shake + (ox - 12 + sk) * k, y - 30 * k * vy]]);
      poly(g, i === 1 ? lift(body, 0.3) : body, [[x + shake + ox * k, y - (48 + h2) * k * vy], [x + shake + (ox + 8 + sk) * k, y - 33 * k * vy], [x + shake + (ox - 8 + sk) * k, y - 33 * k * vy]]);
    }
    bx(hi, -3, -40, 6, 6);
    for (let j = 0; j < 5; j++) bx([...hi, 170 - j * 30], Math.sin(ph + j) * 9, -26 + j * 6, 3, 3);
  }  if (up) { const w = 64; box(g, [20, 10, 20, 210], x - w / 2, y - Math.round(100 * k) - 12, w, 7); box(g, [255, 226, 92], x - w / 2 + 1, y - Math.round(100 * k) - 11, Math.round((w - 2) * Math.min(1, f.hold / T.cut)), 5); }
}

export function standingDeep(name, screen, ws, cx, cy, clock, viewer, keep) {
  const cfg = CFG[name], D = ws.deep;
  if (!cfg || !D?.sites) return [];
  const P = cfg.look, st = stepOf(cfg, D), items = [], g3 = (x, y) => pixelled(screen, x, y, CELL);
  const view = (x, y, m = 260) => x > cx - m && x < cx + W + m && y > cy - m - 200 && y < cy + H + m;
  const near = (x, y, d = 240) => viewer && Math.hypot(viewer.x - x, viewer.y - y) < d;
  for (const [key, s] of Object.entries(D.sites)) {
    if (!view(s.x, s.y, s.kind === 'land' ? 420 : 160)) continue;
    if ((s.kind === 'relic' || s.kind === 'cache') && D.taken[key]) continue;
    const x = Math.round(s.x - cx), y = Math.round(s.y - cy), k = s.i ?? 0;
    items.push({ id: `deep ${key}`, y: s.y, draw: () => {
      box(screen, [0, 0, 0, 55], x - 33, y - 4, 66, 9);
      const g = g3(x, y);
      if (s.kind === 'npc') { const robe = cfg.robes?.[s.look ?? 0]; npc(g, x, y, robe ? { ...P, main: robe, second: dark(robe, 0.6) } : P, s.look ?? 0, clock); }
      else if (s.kind === 'relic') relic(g, x, y, P, clock, k);
      else if (s.kind === 'cache') cache(g, x, y, P, clock, k);
      else if (s.kind === 'lore') lore(g, x, y, P, !!D.taken[key], clock);
      else if (s.kind === 'pylon') {
        const order = st?.t === 'pylons' ? st.keys : null, lit = order ? order.indexOf(key) < D.n && order.indexOf(key) >= 0 : false;
        pylon(g, x, y, s.look ?? 0, lit, !!order, clock);
      } else if (s.kind === 'land') land(g, x, y, P, s.name, clock);
      if (near(s.x, s.y, s.kind === 'land' ? 380 : 200)) {
        const top = s.kind === 'npc' ? 124 : s.kind === 'land' ? 180 : s.kind === 'pylon' ? 124 : 100;
        label(screen, s.name + (['npc', 'lore', 'pylon', 'relic', 'cache'].includes(s.kind) ? '  (E)' : ''), x, y - top);
      }
    } });
  }
  for (const f of Object.values(D.foes)) {
    if (f.dead || !view(f.x, f.y, 200)) continue;
    const T = foeInfo(name, f);
    items.push({ id: `deepfoe ${f.key}`, y: f.y, draw: () => {
      const x = Math.round(f.x - cx), y = Math.round(f.y - cy);
      box(screen, [0, 0, 0, 60], x - (T.def.type === 'guardian' ? 70 : 28), y - 4, T.def.type === 'guardian' ? 140 : 56, 10);
      foe(pixelled(screen, x, y, CELL), { ...f, x, y }, T, P, clock);
      if (T.def.type === 'guardian' && f.st !== 'idle') { // its cuts left
        const w = 14 * T.hp, y0 = y - 300;
        box(screen, [20, 10, 20, 220], x - w / 2 - 2, y0 - 2, w + 4, 12);
        for (let i = 0; i < T.hp; i++) box(screen, i < f.hp ? [226, 60, 70] : [70, 40, 50], x - w / 2 + i * 14 + 1, y0, 12, 8);
        label(screen, T.def.name, x, y0 - 18, [255, 190, 170]);
      } else if (near(f.x, f.y, 420) && f.st === 'idle') label(screen, T.def.name, x, y - (T.def.type === 'guardian' ? 280 : 70), [255, 190, 170]);
    } });
  }
  if (D.shots.length) items.push({ id: 'deepshots', y: cy + H, draw: () => {
    for (const s of D.shots) {
      const x = Math.round(s.x - cx), y = Math.round(s.y - cy);
      box(screen, [...P.glow, 90], x - s.vx * 3 - 4, y - s.vy * 3 - 4, 12, 12);
      box(screen, [255, 255, 255, 230], x - 3, y - 3, 9, 9); box(screen, [...P.glow, 255], x - 6, y - 6, 3, 15); box(screen, [...P.glow, 255], x - 6, y - 6, 15, 3);
    }
  } });
  if (viewer) {
    const x = Math.round(viewer.x - cx), y = Math.round(viewer.y - cy);
    if (viewer.dhold > 0) items.push({ id: 'deephold', y: viewer.y + 2, draw: () => { box(screen, [20, 10, 20, 220], x - 22, y - 70, 44, 8); box(screen, [255, 226, 92], x - 21, y - 69, Math.round(42 * Math.min(1, viewer.dhold)), 6); } });
    if (viewer.dhp > 0) items.push({ id: 'deephp', y: viewer.y + 2, draw: () => { for (let i = 0; i < FAINT; i++) box(screen, i < FAINT - viewer.dhp ? [226, 60, 70] : [70, 40, 50], x - 27 + i * 15, y - 84, 12, 9); } });
  }
  // motes of the planet, drifting about, from fixed numbers
  const a = cfg.ambient;
  if (a) items.push({ id: 'deepmotes', y: cy + H + 10, draw: () => {
    const C = 330;
    for (let j = Math.floor((cy - 40) / C); j <= Math.floor((cy + H + 40) / C); j++) for (let i = Math.floor((cx - 40) / C); i <= Math.floor((cx + W + 40) / C); i++) {
      for (let n = 0; n < 2; n++) {
        const u = hs(i, j, 500 + n), v = hs(i, j, 700 + n), t = clock * (0.012 + u * 0.01) + u * 40;
        const x = Math.round(i * C + u * C + Math.sin(t) * 40 - cx), y = Math.round(j * C + v * C + Math.cos(t * 0.8) * 30 - cy);
        const al = 90 + Math.sin(t * 3) * 70;
        box(screen, [...a.colour, al], x, y, 3, 3); if (u > 0.6) box(screen, [...a.colour, al * 0.5], x + 3, y, 3, 3);
      }
    }
  } });
  return items;
}




