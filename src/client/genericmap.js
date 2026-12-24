// M for the planets that have no map of their own: the ground sampled from where you can and cannot walk, in chunky
// 4-dot pixels, with the rocket and you on it. withMap(name, art) adds it to a planet's drawing hooks.

import { VIEW_W as W } from '../sim/space.js';
import { WORLDS } from '../sim/worlds.js';
import { hash, fbm } from '../sim/smallplanet.js';
import { NEWS } from './newworlds.js';

const TONE = { // [ground, the dark of walls and water]
  Derma: [[220, 166, 140], [120, 60, 60]], Lethe: [[150, 30, 60], [40, 4, 16]], Circuitra: [[40, 110, 80], [10, 22, 20]],
  Empyrean: [[250, 240, 214], [150, 60, 30]], Swarm: [[40, 44, 60], [8, 9, 14]], Vigil: [[150, 140, 120], [30, 28, 26]],
  Null: [[70, 70, 90], [14, 12, 20]], Hollowhall: [[100, 60, 150], [28, 14, 44]], Doodlum: [[236, 232, 214], [90, 130, 200]],
};
const CELL = 4, MAXW = 744, MAXH = 540;
const pictures = new Map();

/** The newer planets have a true miniature of themselves, baked once: assets/maps/<name>.png (2 dots to a pixel). */
const minis = new Map();
function mini(name) {
  if (!NEWS[name]) return null;
  if (!minis.has(name)) minis.set(name, Object.assign(new Image(), { src: `assets/maps/${name.toLowerCase()}.png` }));
  const i = minis.get(name);
  return i.complete && i.naturalWidth ? { canvas: i, w: i.naturalWidth * 2, h: i.naturalHeight * 2, sc: i.naturalWidth * 2 / WORLDS[name].mapW } : null;
}

function picture(name, ws) {
  const done = pictures.get(name);
  if (done) return done;
  const spec = WORLDS[name], [ground, dark] = TONE[name] ?? NEWS[name]?.tone ?? [[150, 150, 150], [30, 30, 30]];
  const sc = Math.min(MAXW / spec.mapW, MAXH / spec.mapH), w = Math.floor(spec.mapW * sc / CELL), h = Math.floor(spec.mapH * sc / CELL);
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h }), ctx = canvas.getContext('2d'), img = ctx.createImageData(w, h);
  const sx = spec.mapW / w, sy = spec.mapH / h, blocked = new Uint8Array(w * h), probe = { x: 0, y: 0, keys: {}, tools: [] };
  const wall = (x, y) => { probe.x = x; probe.y = y; try { return !!spec.solid(ws, x, y, probe); } catch { return false; } };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) blocked[j * w + i] = wall((i + 0.5) * sx, (j + 0.5) * sy) ? 1 : 0;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = j * w + i, n = fbm(i, j, 7, 91) - 0.5, r = hash(i, j, 92);
    const near = !blocked[k] && ((i > 0 && blocked[k - 1]) || (i < w - 1 && blocked[k + 1]) || (j > 0 && blocked[k - w]) || (j < h - 1 && blocked[k + w]));
    let c = blocked[k] ? dark.map(v => v * (0.85 + n * 0.4 + (r > 0.95 ? 0.15 : 0))) : ground.map(v => v * (1 + n * 0.28) + (r > 0.96 ? 14 : r < 0.03 ? -12 : 0));
    if (near) c = c.map(v => v * 0.75); // the rim where the ground meets a wall
    img.data.set([c[0], c[1], c[2], 255], k * 4);
  }
  ctx.putImageData(img, 0, 0);
  const out = { canvas, w: w * CELL, h: h * CELL, sc: w * CELL / spec.mapW };
  pictures.set(name, out);
  return out;
}

/** Adds the map to a planet's drawing hooks, unless it already has one of its own. */
export function withMap(name, art) {
  if (art.captures || !WORLDS[name]) return art;
  let open = false, seen = null;
  const input = art.input, hud = art.hud;
  return {
    ...art,
    captures: () => open,
    input(args) {
      input?.(args);
      seen = { player: args.player, ws: args.ws };
      if (!args.busy && args.input.pressed.has('m')) open = !open;
      else if (args.input.pressed.has('escape')) open = false;
    },
    hud(g, ws) {
      hud?.(g, ws);
      if (!open || !seen?.player) return;
      const spec = WORLDS[name], pic = mini(name) ?? picture(name, ws), ox = Math.round((W - pic.w) / 2), oy = 34;
      g.color(12, 10, 24, 244);
      g.fill(ox - 8, 4, pic.w + 16, pic.h + 54);
      const ctx = g.ctx, was = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(pic.canvas, ox, oy, pic.w, pic.h);
      ctx.imageSmoothingEnabled = was;
      const at = (x, y) => [Math.round(ox + x * pic.sc), Math.round(oy + y * pic.sc)];
      const pin = (x, y, col, name2) => { const [px, py] = at(x, y); g.color(18, 10, 26); g.fill(px - 4, py - 4, 9, 9); g.color(...col); g.fill(px - 3, py - 3, 7, 7); if (name2) g.label(name2, px, py + 9, 1, '#ffd65a'); };
      g.label(`${name.toUpperCase()}   (M CLOSES)`, W / 2, 12, 2, '#fff');
      for (const [words, x, y] of NEWS[name]?.places ?? []) {
        const [px, py] = at(x, y), half = Math.ceil(words.length * 3) + 6;
        g.color(18, 10, 26, 214);
        g.fill(px - half, py - 8, half * 2, 15);
        g.label(words, px, py, 1, '#ffe9b0');
      }
      pin(spec.pad.x, spec.pad.y, [255, 214, 90], 'ROCKET');
      const goal = NEWS[name] ? spec.next?.(ws, seen.player) : null; // where the story goes on
      if (goal) pin(goal.x ?? goal[0], goal.y ?? goal[1], [120, 230, 140], 'NEXT');
      if (Math.floor(Date.now() / 350) % 2) pin(seen.player.x, seen.player.y, [230, 60, 60]);
      g.label(NEWS[name] ? 'RED: YOU     GREEN: WHERE TO GO' : 'RED: YOU     DARK: WALLS, WATER OR EMPTY AIR', W / 2, oy + pic.h + 14, 1, '#e8e0f4');
    },
  };
}