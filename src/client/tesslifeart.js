// How Tesseron's wildlife looks (sim/tesslife.js). Letter pictures in square pixels, tinted by their W: a creature
// shrinks and thins as your slice leaves it. Drawn on tesseronart's half-size canvas.

import * as L from '../sim/tesslife.js';
import { frac } from '../sim/tesseron.js';
import { apart } from './apart.js';

// a: body, b: shade, c: light, d: dark legs, e: eye, w: white
const ART = {
  sheet: [
    '.....cccccc.......', '...ccaaaaaacc.....', '..caawaaawaaac....', '.caaaaaaaaaaaac...', '.baaawaaawaaaaabcc', 'bbaaaaaaaaaaaabaec',
    '.bbaaaaaaaaaabbaaa', '..bbbbbbbbbbbb.bb.', '..dd.dd..dd.dd....', '..dd.dd..dd.dd....'],
  calf: ['...cccc.....', '.caawaac....', 'caaaaaaaccc.', 'baaaaaabaec.', '.bbbbbbbaa..', '.d.d..d.d...'],
  stalker: [
    '..................bb..', '.............b...baab.', '....bbbbbb..bab.baeaab', '..bbaaaaaabbaaabaaaaww', 'bbaacaacaacaaaaaaaab..', 'b.baaaaaaaaaaaaabbb...',
    '...ba.ab....ba.ab.....', '..bd...d...bd...d.....', '..d....dd..d....dd....'],
  crab: ['.c......c.', 'cc.cccc.cc', '.bcawwacb.', '.beaaaaeb.', 'bbaaaaaabb', 'd.dbbbbd.d', 'd.d....d.d'],
  hidden: ['...cccc...', '..cawwac..', '.baaaaaab.', 'bbbbbbbbbb'],
  drifter: ['cc.....cc', 'cac...cac', '.caacaac.', '..cawac..', '.caacaac.', 'cac...cac'],
  folder: ['.b....b.', '.ab..ba.', '.aaaaaa.', 'aeaaaaea', 'aaawwaaa', '.aawwaa.', '.baaaab.'],
  burrow: ['..bbbbbb..', 'bbddddddbb', '.bbbbbbbb.'],
  bones: ['..w...w...w.', '.w.w.w.w.w..', 'wwwwwwwwwwww', '.w.w.w.w.w.w', '..w...w.....'],
};
const HUE = [200, 170, 330, 20, 55, 40]; // by kind
const made = new Map();

function hsv(h, s, v) {
  const f = n => {
    const k = (n + h / 60) % 6;
    return Math.round(255 * v * (1 - s * Math.max(0, Math.min(1, Math.min(k, 4 - k)))));
  };
  return `rgb(${f(5)},${f(3)},${f(1)})`;
}

/** One picture, one cell to a pixel. */
function sprite(name, hue) {
  const key = `${name}${hue}`;
  let c = made.get(key);
  if (c) return c;
  const rows = ART[name], colour = { a: hsv(hue, 0.55, 0.9), b: hsv(hue, 0.7, 0.55), c: hsv(hue, 0.3, 1), d: hsv(hue, 0.7, 0.25), e: '#080610', w: '#f4f8ff' };
  c = Object.assign(document.createElement('canvas'), { width: rows[0].length, height: rows.length });
  const g = c.getContext('2d');
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) if (row[i] !== '.') { g.fillStyle = colour[row[i]]; g.fillRect(i, j, 1, 1); }
  });
  made.set(key, c);
  return c;
}

/** `at` gives the screen's half-size spot of a world place; `W` is the viewer's slice. */
export function paintLife(g, ws, at, onScreen, W, clock) {
  if (!ws.life) return;
  const ctx = g.ctx;
  const put = (name, hue, x, y, cell, flip, alpha, bob = 0) => {
    const image = sprite(name, hue), wide = Math.max(2, Math.round(image.width * cell)), tall = Math.max(2, Math.round(image.height * cell));
    const [X, Y] = at(x, y);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.imageSmoothingEnabled = false;
    ctx.translate(X, Y + bob);
    if (flip < 0) ctx.scale(-1, 1);
    ctx.drawImage(image, -Math.round(wide / 2), -tall + 2, wide, tall);
    ctx.restore();
  };
  for (const [x, y, w] of ws.life.bones) {
    if (onScreen(x, y, 40) && Math.abs(w - W) < 30) apart(`bones ${x},${y}`, () => put('bones', 40, x, y, 2, 1, 1 - Math.abs(w - W) / 40));
  }
  const order = ws.life.beasts.filter(a => onScreen(a[0], a[1], 70)).sort((a, b) => a[1] - b[1]);
  order.forEach(a => apart(`life ${ws.life.beasts.indexOf(a)}`, () => {
    const [x, y, w, kind, home, , doing, , face] = a, off = Math.abs(w - W), full = frac(off, 30);
    const hue = (HUE[kind] + (kind <= L.CALF ? home * 23 : home * 7) % 60) % 360;
    const [X, Y] = at(x, y);
    if (full < 0) { // out of your slice: a hunter about to arrive gives itself away
      if (kind === L.STALKER && off < 45) {
        g.color(255, 110, 200, 150);
        for (let k = -8; k <= 8; k += 4) { g.fill(X + k, Y - 12, 2, 1); g.fill(X + k, Y + 1, 2, 1); }
      }
      return;
    }
    const alpha = 0.35 + 0.65 * full, size = 0.65 + 0.35 * full;
    if (kind === L.FOLDER) {
      put('burrow', hue, x, y + 4, 2, 1, alpha);
      if (doing !== L.HIDE) put('folder', hue, x, y, 1.8 * size, 1, alpha, doing === L.EAT ? 3 : -1);
      return;
    }
    const step = doing === L.EAT || doing === L.HIDE ? 0 : Math.floor(clock / (doing === L.FLEE || doing === L.STRIKE ? 4 : 10) + x / 40) % 2;
    g.color(0, 0, 0, 60);
    const shade = kind === L.STALKER ? 20 : kind === L.SHEETBACK ? 16 : 8;
    g.fill(X - shade, Y, shade * 2, 3);
    if (kind === L.DRIFTER) {
      put('drifter', hue, x, y, 1.4 * size, Math.floor(clock / 7 + y) % 2 ? 1 : -1, alpha, -14 - Math.round(Math.sin(clock * 0.1 + x) * 3));
      g.color(255, 250, 190, 200 * alpha); g.fill(X - 3 + (Math.floor(clock / 5) % 3) * 3, Y - 6, 1, 1);
      return;
    }
    const name = kind === L.SHEETBACK ? 'sheet' : kind === L.CALF ? 'calf' : kind === L.STALKER ? 'stalker' : doing === L.HIDE ? 'hidden' : 'crab';
    put(name, hue, x, y, 2 * size, face, alpha, -step);
    if (kind === L.STALKER && doing === L.STRIKE) { g.color(255, 80, 120, 220); g.fill(X - 1, Y - 28, 2, 5); g.fill(X - 1, Y - 21, 2, 2); }
  }));
}
