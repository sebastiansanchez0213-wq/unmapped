// How the Soulreach siege looks (sim/soulreach.js): the warden under the lamps, the braziers, the Hollows, the Bone
// Brutes, the Lampless, your blade, and your health.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { MAXHP, BLADE, stats } from '../sim/soulreach.js';
import { soulPlaces } from '../sim/osseon.js';
import { lacunari } from './towns/os3sprites.js';

const D = 3; // one pixel of these, the same as the townsfolk
function pen(ctx, x, y) {
  const ox = Math.round(x / D) * D, oy = Math.round(y / D) * D;
  const R = (dx, dy, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(ox + Math.round(dx) * D, oy + Math.round(dy) * D, Math.max(1, Math.round(w)) * D, Math.max(1, Math.round(h)) * D); };
  const oval = (dx, dy, rx, ry, c) => { for (let j = -Math.ceil(ry); j <= ry; j++) { const k = 1 - (j / ry) ** 2; if (k > 0) { const half = rx * Math.sqrt(k); R(dx - half, dy + j, half * 2 + 1, 1, c); } } };
  return { R, oval };
}

function hollow(ctx, x, y, f, t) {
  const { R, oval } = pen(ctx, x, y), bob = Math.round(Math.sin(t * 0.1 + f.hx) * 1.5), hit = f.flash > 0, up = f.st === 'wind' ? -4 : 0;
  const body = hit ? '#ffffff' : '#2c2048', rim = hit ? '#ffffff' : '#6c50a8';
  oval(0, 2, 8, 2.5, 'rgba(0,0,0,0.35)');
  for (let j = 0; j < 17; j++) { const half = 2 + j * 0.38; R(-half + Math.sin(j * 0.7 + t * 0.15) * (j > 10 ? 1.4 : 0), -20 + j + bob + up, half * 2, 1, body); R(-half, -20 + j + bob + up, 1, 1, rim); }
  for (let k = -2; k <= 2; k++) R(k * 3, -3 + bob + up + (k % 2), 1, 3 + Math.sin(t * 0.2 + k) * 1.5, body);
  oval(0, -19 + bob + up, 6, 5.5, body); oval(0, -18 + bob + up, 4, 3.5, '#0c0818');
  const eye = f.st === 'wind' ? '#ff5060' : '#70f0ff';
  R(-3, -19 + bob + up, 2, 2, eye); R(2, -19 + bob + up, 2, 2, eye);
  for (const side of [-1, 1]) for (let j = 0; j < 7; j++) R(side * (5 + j), -12 + bob + up + (f.st === 'wind' ? -j : j * 0.6), 2, 1, rim); // thin arms
}

function brute(ctx, x, y, f, t) {
  const { R, oval } = pen(ctx, x, y), hit = f.flash > 0, up = f.st === 'wind' ? -5 : 0, step = f.st === 'chase' ? Math.round(Math.sin(t * 0.2) * 2) : 0;
  const bone = hit ? '#ffffff' : '#d8c8a4', dark = hit ? '#ffffff' : '#8c7458';
  oval(0, 2, 17, 4, 'rgba(0,0,0,0.35)');
  for (const side of [-1, 1]) { R(side * 7 - 3, -9 + (side > 0 ? step : -step), 6, 11, dark); R(side * 7 - 4, 0, 9, 3, bone); }
  oval(0, -19 + up, 15, 12, dark); oval(0, -21 + up, 13, 10, bone);
  for (let k = 0; k < 4; k++) R(-9 + k, -23 + k * 4 + up, 18 - k * 2, 2, dark); // ribs
  R(-2, -25 + up, 4, 14, '#7c2c30');
  for (const side of [-1, 1]) {
    oval(side * 17, -22 + up * 2, 6, 6, dark); oval(side * 18, -13 + up * 3, 5, 8, bone); oval(side * 19, -4 + up * 4, 6, 5, dark);
    for (let j = 0; j < 9; j++) R(side * (9 + j * 0.8), -36 - j + up, 3, 2, bone); // horns
  }
  oval(0, -34 + up, 9, 7, bone); R(-6, -36 + up, 4, 3, '#201014'); R(3, -36 + up, 4, 3, '#201014');
  const eye = f.st === 'wind' ? '#ff4040' : '#ffb040';
  R(-5, -35 + up, 2, 2, eye); R(4, -35 + up, 2, 2, eye); R(-4, -30 + up, 9, 2, '#201014'); for (let k = -3; k < 5; k += 2) R(k, -30 + up, 1, 2, bone);
}

function lampless(ctx, x, y, f, t) {
  const { R, oval } = pen(ctx, x, y), hit = f.flash > 0, up = f.st === 'wind' ? -7 : Math.round(Math.sin(t * 0.05) * 3);
  const robe = hit ? '#ffffff' : '#1c1030', fold = hit ? '#ffffff' : '#48286c', trim = hit ? '#ffffff' : '#a070d8';
  oval(0, 3, 28, 6, 'rgba(0,0,0,0.4)');
  for (let j = 0; j < 46; j++) {
    const half = 6 + j * 0.45 + Math.sin(j * 0.5 + t * 0.1) * (j / 18), top = -52 + j + up;
    R(-half, top, half * 2, 1, robe); R(-half, top, 2, 1, trim); R(half - 2, top, 2, 1, trim);
    if (j % 3 === 0) { R(-half * 0.5, top, 2, 3, fold); R(half * 0.4, top, 2, 3, fold); }
  }
  oval(0, -57 + up, 12, 11, robe); oval(0, -55 + up, 8, 8, '#040208');
  for (const [dx, dy] of [[-4, -58], [4, -58], [0, -53], [-3, -50], [3, -50]]) R(dx - 1, dy + up, 2, 2, f.st === 'wind' ? '#ff4060' : '#a0f8ff');
  for (const side of [-1, 1]) { // antlers hung with dead lamps
    for (let j = 0; j < 22; j++) R(side * (6 + j * 1.1), -63 - j * 0.9 + up + Math.sin(j * 0.5) * 2, 3, 2, '#c8b890');
    for (const at of [8, 17]) { const lx = side * (6 + at * 1.1), ly = -62 - at * 0.9 + up; R(lx, ly, 1, 6, '#c8b890'); R(lx - 2, ly + 6, 5, 6, '#302838'); R(lx - 1, ly + 8, 3, 2, '#584c68'); }
    for (let j = 0; j < 20; j++) R(side * (12 + j), -38 + up + (f.st === 'wind' ? -j : j * 0.7), 4, 3, j > 15 ? '#c8b890' : fold); // arms
    for (let c = -1; c <= 1; c++) for (let j = 0; j < 6; j++) R(side * (32 + j + c * 2), -38 + up + (f.st === 'wind' ? -20 - j : 14 + j), 1, 2, '#c8b890');
  }
}

export function standingSoul(g, ws, cx, cy, clock) {
  const P = soulPlaces(), sr = ws.sr, ctx = g.ctx, list = [];
  const seen = (x, y) => x > cx - 200 && x < cx + W + 200 && y > cy - 100 && y < cy + H + 240;
  const add = (id, x, y, draw) => { if (seen(x, y)) list.push({ id, y, draw }); };
  const [wx, wy] = P.warden;
  add('warden', wx, wy + 16, () => {
    lacunari(ctx, wx - cx, wy - cy + 16, { robe: [200, 144, 48], way: 0, step: -1, px: 3 });
    g.label('WARDEN YSOL', wx - cx, wy - cy + 30, 1, '#ffe8a0');
    if (!sr?.met || (sr.won && !sr.paid)) g.label('!', wx - cx, wy - cy - 74 + Math.sin(clock / 10) * 3, 3, '#ffd840');
  });
  for (const [dx, dy] of [[-320, -170], [330, -170], [-320, 240], [330, 240]]) { // the lamps that keep the ward
    const x = P.ward[0] + dx, y = P.ward[1] + dy;
    add(`ward${dx}${dy}`, x, y, () => {
      const { R, oval } = pen(ctx, x - cx, y - cy);
      oval(0, 0, 14, 5, 'rgba(255,200,90,0.18)'); R(-1, -18, 2, 19, '#503c28'); R(-3, -24, 7, 7, '#281c14'); R(-2, -23, 5, 5, '#ffc850'); R(-1, -22, 2, 2, '#fff4c0');
    });
  }
  P.braziers.forEach(([x, y], i) => add(`braz${i}`, x, y, () => {
    const { R, oval } = pen(ctx, x - cx, y - cy), lit = sr?.lit[i];
    if (lit) { oval(0, -2, 34, 15, 'rgba(90,220,255,0.13)'); oval(0, -2, 20, 9, 'rgba(120,240,255,0.18)'); }
    oval(0, 2, 12, 4, 'rgba(0,0,0,0.35)'); R(-3, -8, 6, 11, '#6c5c4c'); R(-7, 1, 14, 3, '#8c7860'); R(-10, -15, 20, 7, '#a89478'); R(-10, -15, 20, 2, '#d8c8a8'); R(-8, -13, 16, 3, '#302420');
    if (lit) for (let k = -3; k <= 3; k++) { const h = 9 - Math.abs(k) * 2 + Math.sin(clock / 5 + k * 2) * 3; R(k * 2 - 1, -15 - h, 3, h, '#40c8ff'); R(k * 2 - 1, -15 - h * 0.55, 2, h * 0.55, '#d0fcff'); }
    else { R(-4, -17, 8, 2, '#201818'); g.label('SOUL BRAZIER', x - cx, y - cy + 20, 1, '#b0e8ff'); }
  }));
  for (const f of sr?.foes ?? []) {
    if (f.dead) continue;
    add(`foe${f.id}`, f.x, f.y, () => {
      const x = f.x - cx, y = f.y - cy, K = stats(f);
      (f.kind === 'hollow' ? hollow : f.kind === 'brute' ? brute : lampless)(ctx, x, y, f, clock);
      if (f.st === 'wind') g.label('!', x, y - (f.kind === 'lampless' ? 290 : f.kind === 'brute' ? 165 : 95), 3, '#ff5050');
      if (f.hp < K.hp && f.kind !== 'lampless') {
        ctx.fillStyle = '#180810'; ctx.fillRect(x - 26, y + 14, 52, 8);
        ctx.fillStyle = '#ff5060'; ctx.fillRect(x - 24, y + 16, Math.round(48 * f.hp / K.hp), 4);
      }
    });
  }
  for (const [i, s] of (sr?.shots ?? []).entries()) add(`shot${i}`, s.x, s.y + 30, () => { const { R } = pen(ctx, s.x - cx, s.y - cy); R(-3, -2, 6, 4, '#40a0ff'); R(-2, -3, 4, 6, '#40a0ff'); R(-1, -1, 3, 3, '#e0ffff'); });
  return list;
}

/** The swing of your blade, drawn over whoever made it. */
export function swingSoul(g, player, x, y, tick) {
  const s = player.swing, age = s ? tick - s.at : 99;
  if (age < 0 || age > 9) return;
  const { R } = pen(g.ctx, x, y - 12);
  for (let k = -9; k <= 9; k++) {
    if (k > -9 + age * 3) break;
    const a = s.a + k * 0.13, r = BLADE / D;
    R(Math.cos(a) * r, Math.sin(a) * r, 3, 3, '#e8fcff'); R(Math.cos(a) * (r - 4), Math.sin(a) * (r - 4), 2, 2, '#70d0ff');
  }
}

export function hudSoul(g, ws, viewer) {
  const P = soulPlaces(), sr = ws.sr;
  if (!viewer || !sr || Math.hypot(viewer.x - P.ward[0], viewer.y - P.ward[1]) > 4200 || !sr.met) return;
  const ctx = g.ctx, hp = viewer.srhp ?? MAXHP;
  ctx.fillStyle = 'rgba(20,10,30,0.75)';
  ctx.fillRect(W / 2 - 96, H - 78, 192, 30);
  for (let i = 0; i < MAXHP; i++) { ctx.fillStyle = i < hp ? '#ff5470' : '#4c2c3c'; ctx.fillRect(W / 2 - 87 + i * 30, H - 71, 24, 16); }
  const boss = sr.foes.find(f => f.kind === 'lampless' && !f.dead);
  if (!boss || Math.hypot(viewer.x - boss.x, viewer.y - boss.y) > 1100) return;
  ctx.fillStyle = '#180820'; ctx.fillRect(W / 2 - 204, 40, 408, 22);
  ctx.fillStyle = '#b060ff'; ctx.fillRect(W / 2 - 200, 44, Math.round(400 * boss.hp / stats(boss).hp), 14);
  g.label('THE LAMPLESS', W / 2, 68, 2, '#e8d0ff');
}
