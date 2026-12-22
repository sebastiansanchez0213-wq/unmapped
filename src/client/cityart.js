// The puppet city in Empyrean, from the pictures made ahead of time (tools/city): the ground, then everything that
// stands on it, one by one, so that you pass behind roofs. Drawing only.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as C from '../sim/puppetcity.js';
import { rgb } from './g.js';
import { textWidth } from './pixeltext.js';
import { holdBar } from './planetdraw.js';

const D = C.D, K = C.K;
let pictures = null;
const load = name => Object.assign(new Image(), { src: `assets/city/${name}` });
const sheets = () => (pictures ??= { ground: load('ground.webp'), things: load('things.png') });
const ready = i => i.complete && i.naturalWidth;

function sign(g, text, x, y, hot) {
  const wide = textWidth(text, 2) + 16;
  g.color(217, 169, 60); g.fill(x - wide / 2, y, wide, 24);
  g.color(28, 16, 24); g.fill(x - wide / 2 + 3, y + 3, wide - 6, 18);
  g.text(text, Math.round(x - textWidth(text, 2) / 2), Math.round(y + 5), 2, hot ? rgb(255, 150, 130) : rgb(255, 232, 176));
}

const off = (cx, cy) => cx + W < C.BOX.x0 || cy + H < C.BOX.y0 || cx > C.BOX.x1 || cy > C.BOX.y1;

/** The ground and the walls, and the doors of the gates still shut. */
export function paintCity(g, ws, cx, cy) {
  if (off(cx, cy)) return;
  const { ground } = sheets(), ctx = g.ctx;
  cx = Math.round(cx); cy = Math.round(cy);
  if (ready(ground)) {
    const a = Math.max(0, Math.floor((cx - C.X0) / K)), b = Math.max(0, Math.floor((cy - C.Y0) / K));
    const w = Math.min(D.AW - a, Math.ceil(W / K) + 2), h = Math.min(D.AH - b, Math.ceil(H / K) + 2);
    if (w > 0 && h > 0) {
      ctx.save(); ctx.imageSmoothingEnabled = false;
      ctx.drawImage(ground, a, b, w, h, C.X0 + a * K - cx, C.Y0 + b * K - cy, w * K, h * K);
      ctx.restore();
    }
  }
  C.GATES.forEach((gate, i) => {
    const x = gate.x - cx, y = gate.y - cy, [ux, uy] = gate.along, half = 27 * D.S;
    if (x < -400 || y < -400 || x > W + 400 || y > H + 400) return;
    const block = (t, size, colour) => { ctx.fillStyle = colour; ctx.fillRect(Math.round((x + ux * t) / 5) * 5 - size / 2, Math.round((y + uy * t) / 5) * 5 - size / 2, size, size); };
    if (i < 3 && !ws.gates?.[i]) {
      for (let t = -half; t <= half; t += 10) block(t, 90, '#160e14');
      for (let t = -half; t <= half; t += 10) block(t, 70, Math.round(t / 40) % 2 ? '#8a5a34' : '#6b4028');
      for (let t = -half; t <= half; t += 10) block(t, 10, '#565264');
    }
    for (const t of [-half - 20, half + 20]) { block(t, 130, '#160e14'); block(t, 110, '#a08878'); block(t, 70, '#c4ac98'); block(t, 25, '#ffc457'); }
  });
}

const BOB = [0, 1, 2, 1];
/** Everything that stands: buildings, lamps, stalls, the gate puppets, their pegs and the names over the doors. */
export function standingCity(g, ws, cx, cy, clock) {
  if (off(cx - 300, cy - 400) && off(cx + 300, cy + 400)) return [];
  const { things } = sheets(), ctx = g.ctx, out = [];
  if (!ready(things)) return out;
  cx = Math.round(cx); cy = Math.round(cy);
  const blit = (id, a, b, lift = 0) => {
    const [sx, sy, w, h, ax, ay] = D.sprites[id];
    ctx.save(); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(things, sx, sy, w, h, C.X0 + (a - ax) * K - cx, C.Y0 + (b - ay) * K - cy - lift, w * K, h * K);
    ctx.restore();
  };
  const seen = (id, a, b) => { const [, , w, h, ax, ay] = D.sprites[id], x = C.X0 + (a - ax) * K - cx, y = C.Y0 + (b - ay) * K - cy; return x < W && y < H && x + w * K > 0 && y + h * K > 0; };
  D.placed.forEach(([id, a, b], n) => { if (seen(id, a, b)) out.push({ id: `city ${n}`, y: C.Y0 + b * K, draw: () => blit(id, a, b) }); });
  D.signs.forEach(([a, b, name], n) => {
    const x = C.X0 + a * K - cx, y = C.Y0 + b * K - cy;
    if (x > -200 && x < W + 200 && y > -40 && y < H) out.push({ id: `citysign ${n}`, y: C.Y0 + b * K + 20, draw: () => sign(g, name, x, y) });
  });
  const near = (x, y) => x > -300 && x < W + 300 && y > -100 && y < H + 450;
  C.GATES.forEach((gate, i) => { if (near(gate.x - cx, gate.y - cy)) out.push({ id: `gatesign ${i}`, y: gate.y + 40, draw: () => sign(g, i === 3 ? 'THE PUPPET CITY' : ws.gates?.[i] ? `TO ${C.NAMES[i + 1]}` : 'SHUT', gate.x - cx, gate.y - cy - 130, i < 3 && !ws.gates?.[i]) }); });
  const awake = C.nextGuard(ws);
  C.GUARDS.forEach((guard, i) => {
    if (ws.gates?.[i]) return;
    const x = guard.x - cx, y = guard.y - cy;
    if (near(x, y)) out.push({ id: `guard ${i}`, y: guard.y, draw: () => { blit(D.puppets[i], (guard.x - C.X0) / K, (guard.y - C.Y0) / K, BOB[Math.floor(clock / 12) % 4] * K); sign(g, guard.name, x, y + 12); } });
    if (i !== awake) return;
    guard.pegs.forEach((q, k) => {
      const px = q.x - cx, py = q.y - cy, cut = ws.cut?.[i]?.[k];
      if (!near(px, py)) return;
      out.push({ id: `peg ${k}`, y: q.y, draw: () => {
        if (!cut) { ctx.fillStyle = '#f4ead2'; for (let t = py - 40; t > -10; t -= 10) ctx.fillRect(px - 3 + (Math.floor((t + clock) / 30) % 2) * 2, t, 5, 8); } // its string, up into the dark
        ctx.fillStyle = '#2a1620'; ctx.fillRect(px - 20, py - 40, 40, 45); ctx.fillStyle = cut ? '#565264' : '#d9a93c'; ctx.fillRect(px - 14, py - 34, 28, 30);
        if (!cut) sign(g, 'HOLD E', px, py + 14);
        if (ws.hold?.i === i && ws.hold.k === k) holdBar(g, px, py - 70, ws.hold.t / C.CUT_TICKS);
      } });
    });
  });
  if (ws.slam && awake !== null) {
    const { x, y, t } = ws.slam, a = x - cx, b = y - cy, r = C.SLAM_R;
    if (t >= -C.SLAM_WARN) out.push({ id: 'slam', y: y - r, draw: () => {
      ctx.fillStyle = t >= 0 ? '#ffd27a' : `rgba(220,50,60,${0.25 + 0.35 * Math.max(0, 1 + t / C.SLAM_WARN)})`;
      for (let j = -r; j < r; j += 5) { const w = Math.round(Math.sqrt(r * r - j * j) / 5) * 5; ctx.fillRect(a - w, b + j, w * 2, 5); }
    } });
  }
  return out;
}
