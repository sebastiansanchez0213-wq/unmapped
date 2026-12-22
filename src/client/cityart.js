// The puppet city in Empyrean: the four district pictures, the walls and gates between them, and the gate puppets
// with their strings. Drawing only.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as C from '../sim/puppetcity.js';
import { district, puppetPicture } from './citydraw.js';
import { rgb } from './g.js';
import { textWidth } from './pixeltext.js';
import { holdBar } from './planetdraw.js';

const pictures = [], puppets = {};
const WALL = [['#160e14', 45], ['#8c7466', 33], ['#c4ac98', 8]];

function sign(g, text, x, y, hot) {
  const wide = textWidth(text, 2) + 16;
  g.color(217, 169, 60); g.fill(x - wide / 2, y, wide, 24);
  g.color(28, 16, 24); g.fill(x - wide / 2 + 3, y + 3, wide - 6, 18);
  g.text(text, Math.round(x - textWidth(text, 2) / 2), Math.round(y + 5), 2, hot ? rgb(255, 150, 130) : rgb(255, 232, 176));
}

function walls(ctx, ws, cx, cy) {
  const { x0, y0, x1, y1 } = C.BOX, mx = x0 + C.DW, my = y0 + C.DH, gates = C.gateList();
  const runs = [[false, x0, y0, y1], [false, x1, y0, y1], [false, mx, y0, y1], [true, y0, x0, x1], [true, y1, x0, x1], [true, my, x0, x1]];
  for (const [across, at, from, to] of runs) {
    let parts = [[from, to]];
    for (const g of gates) {
      if (g.across !== across || Math.abs((across ? g.y : g.x) - at) > 1) continue;
      parts = parts.flatMap(([a, b]) => (g.hi < a || g.lo > b ? [[a, b]] : [[a, g.lo], [g.hi, b]].filter(([p, q]) => q > p)));
    }
    for (const [a, b] of parts) for (const [colour, half] of WALL) {
      ctx.fillStyle = colour;
      if (across) ctx.fillRect(a - cx - 4, at - cy - half, b - a + 8, half * 2); else ctx.fillRect(at - cx - half, a - cy - 4, half * 2, b - a + 8);
    }
  }
  gates.forEach((g, i) => {
    const shut = i < 3 && !ws.gates?.[i];
    const rect = (along, over, long, thick, colour) => { ctx.fillStyle = colour; if (g.across) ctx.fillRect(along - cx, g.y + over - cy, long, thick); else ctx.fillRect(g.x + over - cx, along - cy, thick, long); };
    for (const end of [g.lo - 60, g.hi]) { // the two towers
      rect(end, -70, 60, 140, '#160e14'); rect(end + 6, -62, 48, 124, '#a08878'); rect(end + 6, -62, 10, 124, '#c4ac98'); rect(end + 22, -10, 16, 20, '#ffc457');
    }
    if (shut) {
      rect(g.lo, -28, g.hi - g.lo, 56, '#160e14'); rect(g.lo, -22, g.hi - g.lo, 44, '#8a5a34');
      for (let a = g.lo + 14; a < g.hi - 8; a += 28) rect(a, -22, 6, 44, '#6b4028');
      for (const o of [-12, 8]) rect(g.lo, o, g.hi - g.lo, 6, '#565264');
    }
  });
}

const BOB = [0, 1, 2, 1];
export function paintCity(g, ws, cx, cy, clock) {
  const { x0, y0, x1, y1 } = C.BOX;
  if (cx + W < x0 - 200 || cy + H < y0 - 200 || cx > x1 + 200 || cy > y1 + 200) return;
  const ctx = g.ctx;
  ctx.save(); ctx.imageSmoothingEnabled = false;
  cx = Math.round(cx); cy = Math.round(cy);
  C.ORIGIN.forEach(([x, y], i) => {
    if (x - cx > W || y - cy > H || x + C.DW - cx < 0 || y + C.DH - cy < 0) return;
    const p = (pictures[i] ??= district(i));
    ctx.drawImage(p.view, x - cx, y - cy, C.DW, C.DH);
    for (const [sx, sy, name] of p.signs) sign(g, name, x + sx * C.K - cx, y + sy * C.K - cy);
  });
  walls(ctx, ws, cx, cy);
  C.gateList().forEach((gate, i) => sign(g, i === 3 ? 'THE PUPPET CITY' : ws.gates?.[i] ? `TO ${C.NAMES[i + 1]}` : 'SHUT', gate.x - cx, gate.y - cy - (gate.across ? 100 : 40), i < 3 && !ws.gates?.[i]));
  const awake = C.nextGuard(ws);
  C.guardList().forEach((guard, i) => {
    if (ws.gates?.[i]) return;
    const x = guard.x - cx, y = guard.y - cy, pic = (puppets[guard.puppet] ??= puppetPicture(guard.puppet)), up = BOB[Math.floor(clock / 12) % 4] * 4;
    if (i === awake) guard.pegs.forEach((q, k) => { // its strings, run down to their pegs
      const px = q.x - cx, py = q.y - cy, cut = ws.cut?.[i]?.[k];
      ctx.fillStyle = cut ? '#6a5a50' : '#f4ead2';
      if (!cut) for (let n = 0; n <= 60; n++) ctx.fillRect(Math.round(px + (x - px) * n / 60) - 2, Math.round(py - 20 + (y - 200 - py) * n / 60), 4, 4);
      ctx.fillStyle = '#2a1620'; ctx.fillRect(px - 16, py - 24, 32, 32); ctx.fillStyle = cut ? '#565264' : '#d9a93c'; ctx.fillRect(px - 11, py - 19, 22, 22);
      if (!cut) sign(g, 'HOLD E', px, py + 14);
      if (ws.hold?.i === i && ws.hold.k === k) holdBar(g, px, py - 50, ws.hold.t / C.CUT_TICKS);
    });
    ctx.drawImage(pic, x - 150, y - 122 * 3 - up, 300, 390);
    sign(g, guard.name, x, y + 12);
  });
  if (ws.slam && awake !== null) {
    const { x, y, t } = ws.slam, a = x - cx, b = y - cy, r = C.SLAM_R;
    ctx.fillStyle = t >= 0 ? '#ffd27a' : `rgba(220,50,60,${0.25 + 0.35 * Math.max(0, 1 + t / C.SLAM_WARN)})`;
    if (t >= -C.SLAM_WARN) for (let j = -r; j < r; j += 6) { const w = Math.round(Math.sqrt(r * r - j * j) / 6) * 6; ctx.fillRect(a - w, b + j, w * 2, 6); }
  }
  ctx.restore();
}
