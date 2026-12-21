// Empyrean's biomes (web only): the one sheet of cloud above the line and the one floor of rock below it are broken into
// lands of their own, each with its ground, its forest and its animals. Everything follows from where it is and the
// clock, so nothing is saved, and none of it is solid or does any harm. Square pixels.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as E from '../sim/empyrean.js';
import * as Boss from '../sim/puppet.js';
import * as V from '../sim/heaven.js';
import { hash, noise } from '../sim/smallplanet.js';
import { critter } from './goodart.js';
import { alien } from './natives.js';
import { sprite, shadow } from './planetdraw.js';
import { rgb } from './g.js';
import { textWidth } from './pixeltext.js';
import { cityAt, CITIES, town } from '../sim/warcity.js';
import { standingWar } from './warart.js';

const shades = list => list.map(c => rgb(...c));

// trees and growths, one letter a square: a outline, b main, c light, d shade, e trunk, f trunk shade
const CROWN = ['.....aaaa.....', '...aaccbbaa...', '..abccbbbbba..', '.abcbbbbcbbda.', '.abbbbbccbbda.', 'abccbbbbbbbbda', 'abcbbbbbbbcbda', '.abbbdbbccbda.', '..addbbbbdda..', '...aaaefaaa...', '.....aefa.....', '.....aefa.....', '....aeefaa....'];
const PINE = ['.....aa.....', '....acba....', '...acbbda...', '..acbbbbda..', '...abbbda...', '..acbbbbda..', '.acbbbbbbda.', '..abbbbbda..', '.acbbbbbbda.', 'acbbbbbbbbda', 'aaaaaefaaaaa', '....aefa....', '....aefa....'];
const CRYSTAL = ['.....a......', '....aca.....', '....acba..a.', '.a..acbda.ac', 'aca.acbdaacb', 'acbaacbdacbd', 'acbdacbdacbd', 'acbdacbdacbd', 'aaaaaaaaaaaa'];
const DEAD = ['.a.....a....', 'aea...aea.a.', '.aea..aeaaea', '..aea.aefea.', 'a..aeaefea..', 'aea.aeefa...', '.aeeaeefa...', '..aaaeefa...', '.....aefa...', '.....aefa...', '....aeefaa..', '...aefaefea.'];
const CRAG = ['....a.......', '...aca......', '...acbda..a.', '..acbbda.aca', '..acbbdaacbd', '.acbbbbdacbd', '.acbbbbbdbbd', 'acbbbbbbbbbd', 'aaaaaaaaaaaa'];
const BUSH = ['...aaa....', '..acbbaaa.', '.acbbacbba', 'acbbbbbbda', '.addbbdda.', '..aaaaaa..'];

const tree = (main, light, dark, trunk = [150, 114, 80]) => shades([[40, 28, 30], main, light, dark, trunk, trunk.map(v => Math.round(v * 0.65))]);

// each land: its ground (mostly the first), what grows (art, colours, size of a square), how thickly, and who lives there
export const LANDS = {
  meadow: {
    name: 'THE CLOUD MEADOWS', ground: shades([[226, 240, 214], [212, 230, 198], [240, 250, 228], [255, 236, 160]]), thick: 0.14,
    grows: [[BUSH, tree([150, 206, 130], [200, 238, 170], [104, 164, 104]), 5], [CROWN, tree([160, 214, 140], [208, 244, 180], [112, 170, 112]), 7]],
    life: ['CHOIR WORM', 'WINGED KNOT', 'TOWER SNAIL'],
  },
  golden: {
    name: 'THE GOLDEN WOOD', ground: shades([[238, 214, 134], [226, 198, 112], [250, 230, 160], [255, 248, 210]]), thick: 0.85,
    grows: [[CROWN, tree([255, 204, 40], [255, 240, 120], [214, 146, 20]), 8], [PINE, tree([240, 180, 30], [255, 226, 90], [190, 124, 16]), 8]],
    life: ['HALO STRIDER', 'EYE WHEEL', 'WINGED KNOT'],
  },
  blossom: {
    name: 'THE BLOSSOM ORCHARD', ground: shades([[244, 214, 224], [236, 198, 212], [252, 230, 238], [255, 255, 255]]), thick: 0.55,
    grows: [[CROWN, tree([255, 156, 196], [255, 214, 232], [210, 104, 150]), 7], [CROWN, tree([250, 244, 250], [255, 255, 255], [214, 196, 224]), 6]],
    life: ['SERAPH JELLY', 'CHOIR WORM', 'HALO STRIDER'],
  },
  crystal: {
    name: 'THE CRYSTAL GROVE', ground: shades([[196, 222, 248], [176, 206, 240], [214, 236, 255], [255, 255, 255]]), thick: 0.5,
    grows: [[CRYSTAL, tree([130, 196, 255], [220, 244, 255], [86, 136, 214]), 8], [CRYSTAL, tree([184, 160, 255], [232, 220, 255], [128, 104, 206]), 6]],
    life: ['SERAPH JELLY', 'TOWER SNAIL', 'EYE WHEEL'],
  },
  ash: {
    name: 'THE ASH FOREST', ground: shades([[70, 62, 62], [58, 50, 52], [86, 76, 72], [130, 118, 108]]), thick: 0.8,
    grows: [[DEAD, tree([60, 52, 52], [100, 90, 86], [36, 30, 32], [66, 54, 50]), 8], [DEAD, tree([60, 52, 52], [100, 90, 86], [36, 30, 32], [96, 82, 76]), 6]],
    life: ['HOOK DRIFTER', 'SIGNAL NECK', 'GRINNING STOOL'],
  },
  ember: {
    name: 'THE EMBER FIELDS', ground: shades([[96, 30, 14], [78, 22, 12], [120, 40, 16], [255, 140, 36]]), thick: 0.28,
    grows: [[BUSH, tree([226, 90, 24], [255, 196, 50], [150, 40, 16]), 6], [DEAD, tree([60, 30, 24], [120, 60, 40], [34, 16, 14], [90, 40, 28]), 6]],
    life: ['GRINNING STOOL', 'MANY EYE', 'HOOK DRIFTER'],
  },
  obsidian: {
    name: 'THE OBSIDIAN CRAGS', ground: shades([[34, 22, 44], [24, 16, 32], [48, 32, 60], [150, 100, 190]]), thick: 0.55,
    grows: [[CRAG, tree([66, 46, 90], [150, 112, 196], [34, 22, 48]), 9], [CRAG, tree([46, 40, 58], [110, 100, 134], [24, 20, 32]), 7]],
    life: ['MANY EYE', 'HOOK DRIFTER', 'SIGNAL NECK'],
  },
};

const blessed = (ws, x, y) => E.heaven(ws, x, y);

/** Which land a place is in. */
export function landAt(ws, x, y) {
  const n = noise(x / 2300, y / 2300, 641), m = noise(x / 1900, y / 1900, 642);
  if (blessed(ws, x, y)) return n < 0.4 ? 'golden' : n > 0.62 ? 'crystal' : m > 0.55 ? 'blossom' : 'meadow';
  return n < 0.44 ? 'ash' : n > 0.6 ? 'obsidian' : 'ember';
}

// the land under the floating homes is dead: bare cracked earth, nothing growing and nothing living
const BARREN = shades([[196, 180, 164], [178, 162, 148], [210, 196, 180], [134, 118, 110]]);
let isles = null;
const barren = (x, y, r) => (isles ??= town('up').list.filter(b => b.kind === 'skyisle')).some(b => Math.abs(x - b.x) < r && Math.abs(y - b.y) < r && Math.hypot(x - b.x, y - b.y) < r);

/** The ground colour there (a square of the ground picture), with ragged borders between lands. */
export function groundOf(ws, i, j, x, y) {
  if (barren(x + (hash(i, j, 647) - 0.5) * 160, y + (hash(i, j, 648) - 0.5) * 160, 520)) return BARREN[hash(i, j, 646) > 0.93 ? 3 : noise(x / 90, y / 90, 649) > 0.6 ? 2 : noise(x / 130, y / 130, 645) < 0.4 ? 1 : 0];
  const land = LANDS[landAt(ws, x + (hash(i, j, 643) - 0.5) * 120, y + (hash(i, j, 644) - 0.5) * 120)];
  const n = noise(x / 130, y / 130, 645), speck = hash(i, j, 646);
  return land.ground[speck > 0.985 ? 3 : n > 0.62 ? 2 : n < 0.36 ? 1 : 0];
}

// nothing grows where something already is
const kept = () => [[E.WX, E.PAD.y, 900], [E.HEAVEN.x, E.HEAVEN.y, 600], [E.PAD.x, E.PAD.y, 420],
  ...[V.PIP, ...(V.BELLS ?? []), ...(V.STARS ?? []), ...(V.MASKS ?? [])].filter(Boolean).map(p => [p[0] ?? p.x, p[1] ?? p.y, 150])];

let looking = null;

/** The trees and the animals near the view, as things that stand on the ground. */
export function standingEmpyrean(g, ws, cx, cy, clock, viewer) {
  looking = { ws, viewer };
  if (Boss.fighting(ws) && viewer?.puppet) return [];
  const out = [], busy = kept(), records = E.DEEDS.map((_, i) => E.spot(ws, i));
  const free = (x, y) => !E.cleared(x, y) && !barren(x, y, 540) && y > E.top(ws) + 40 && y < E.bottom(ws) - 20 && !busy.some(([a, b, r]) => Math.abs(x - a) < r && Math.abs(y - b) < r)
    && !records.some(([a, b]) => Math.abs(x - a) < 140 && Math.abs(y - b) < 140);
  const each = (cell, pad, f) => {
    for (let j = Math.floor((cy - 40) / cell); j <= Math.floor((cy + H + pad) / cell); j++) {
      for (let i = Math.floor((cx - pad) / cell); i <= Math.floor((cx + W + pad) / cell); i++) {
        const x = Math.round((i + 0.15 + hash(i, j, 650 + cell) * 0.7) * cell), y = Math.round((j + 0.15 + hash(i, j, 651 + cell) * 0.7) * cell);
        if (free(x, y)) f(i, j, x, y);
      }
    }
  };
  each(170, 130, (i, j, x, y) => {
    const land = LANDS[landAt(ws, x, y)];
    if (hash(i, j, 652) > land.thick) return;
    const [art, colours, px] = land.grows[hash(i, j, 653) < 0.6 ? 0 : 1];
    out.push({ id: `grown ${i},${j}`, y, draw: () => {
      shadow(g, x - cx, y - cy, art[0].length * px * 0.7);
      sprite(g, art, colours, x - cx, y - cy, px, hash(i, j, 654) > 0.5);
    } });
  });
  each(380, 90, (i, j, x, y) => {
    if (hash(i, j, 655) > 0.7) return;
    const land = LANDS[landAt(ws, x, y)], animal = alien(land.life[Math.floor(hash(i, j, 656) * land.life.length)]);
    const seed = Math.floor(hash(i, j, 657) * 1000);
    out.push({ id: `beast ${i},${j}`, y, draw: () => critter(g, animal, x, y, seed, 99, clock, cx, cy) });
  });
  return [...out, ...standingWar(g, ws, cx, cy, clock, viewer)];
}

/** The name of the land you are in, at the top of the screen. */
export function hudBiome(g) {
  const { ws, viewer } = looking ?? {};
  if (!viewer || (Boss.fighting(ws) && viewer.puppet)) return;
  const town = cityAt(viewer.x, viewer.y), name = town ? CITIES[town.side].name : E.cleared(viewer.x, viewer.y) ? 'THE FRONT' : LANDS[landAt(ws, viewer.x, viewer.y)].name;
  g.shadowed(name, W / 2 - textWidth(name) / 2, 30, 1, blessed(ws, viewer.x, viewer.y) ? '#fff2b8' : '#ffb090');
}
