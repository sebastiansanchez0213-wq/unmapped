// WildArt: the game's own pictures of the little things and animals, drawn where sim/wilds.js says they lie.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { WILDS, wildsOf, near, beastAt, FLY, HOP } from '../sim/wilds.js';
import { WORLDS } from '../sim/worlds.js';
import { frame } from './gameart.js';
import { thing } from './doodletint.js';
import { RGB } from './doodleart.js';
import { apart } from './apart.js';

export function paintWilds(name, g, ws, camX, camY, tick) {
  if (!ws.wild) return;
  const cfg = WILDS[name], made = wildsOf(name, WORLDS[name]), dir = `wilds${cfg.n}`;
  const flip = y => (cfg.flips ? cfg.flips(ws, y) : y);
  const [a, b] = [flip(camY - 120), flip(camY + H + 300)];
  const y0 = Math.min(a, b), y1 = Math.max(a, b), x0 = camX - 200, x1 = camX + W + 200;
  const list = [];
  const put = (image, x, foot, sort, key, name) => { if (image) list.push([sort, image, Math.round(x - camX - image.width / 2), Math.round(foot - camY - image.height), key, name]); };
  for (const t of near(made, x0, y0, x1, y1)) {
    if (ws.wild.gone[t.i]) continue;
    const animated = (cfg.n === 1 && [3, 6, 8, 9].includes(t.k)) || (cfg.n === 0 && t.k === 4);
    const image = frame(`${dir}/t${t.k}_${cfg.n === 0 ? t.zone : 0}_${t.seed % 3}_${animated ? Math.floor(tick / 10) % 4 : 0}`, 1);
    const left = (ws.wild.shake[t.i] ?? 0) - tick, shake = left > 0 && left <= 10 ? Math.sin(left * 2) * 2 : 0;
    const y = flip(t.y);
    put(image, t.x + shake, y + 4, cfg.kinds[t.k].ground ? y - 1000 : y, undefined, `wild tree ${t.i}`);
  }
  for (const c of made.beasts) {
    const pet = ws.wild.pets[c.i], home = pet && pet.until > tick ? pet : c;
    if (home.x < x0 - 60 || home.x > x1 + 60 || home.y < y0 - 60 || home.y > y1 + 60) continue;
    const at = beastAt(cfg, ws, c, tick), move = cfg.beasts[c.k].move, y = flip(at.y);
    const z = move === FLY ? 26 + Math.sin((tick + c.t) * 0.07 + c.k) * 8 : move === HOP ? Math.max(0, Math.sin((tick + c.t) / 16 * Math.PI)) * 8 : 0;
    put(frame(`${dir}/b${c.k}_${Math.floor((tick + c.t) / 6) % 2}_${at.vx < -0.05 ? 1 : 0}`, 1), at.x, y + 4 - z, y, `beast${c.i}`, `wild beast ${c.i}`);
    if (z > 4) put(frame('wilds0/shadow', 1), at.x, y + 6, y - 2000);
    if (pet && tick - pet.petted < 50) { // hearts
      const age = tick - pet.petted;
      g.color(255, 90, 120, Math.min(255, (50 - age) * 8));
      for (let k = 0; k < 4; k++) {
        const sx = Math.round(at.x - camX + (k * 7) % 20 - 10 + Math.sin(k * 2 + tick * 0.1) * 3), sy = Math.round(y - camY - 30 - age * 0.6 - k * 4);
        g.fill(sx - 4, sy - 2, 3, 3); g.fill(sx + 1, sy - 2, 3, 3); g.fill(sx - 5, sy, 10, 3); g.fill(sx - 3, sy + 3, 6, 2); g.fill(sx - 1, sy + 5, 2, 2);
      }
    }
  }
  list.sort((p, q) => p[0] - q[0]);
  for (const [, image, x, y, key, name2] of list) {
    const draw = () => {
    if (name === 'Doodlum') thing(g, ws, image, x, y, camX, camY, RGB, key);
    else g.image(image, x, y);
    };
    if (name2) apart(name2, draw);
    else draw();
  }
}