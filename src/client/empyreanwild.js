// Empyrean's biomes (web only): the one sheet of cloud above the line and the one floor of rock below it are broken into
// lands of their own, each with its ground, its forest and its animals. Everything follows from where it is and the
// clock, so nothing is saved, and none of it is solid or does any harm. How it all looks is in empyreanlands.js.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as E from '../sim/empyrean.js';
import * as Boss from '../sim/puppet.js';
import * as V from '../sim/heaven.js';
import { hash, noise, nearest } from '../sim/smallplanet.js';
import { peeper } from './citizenart.js';
import { scatter, holdBar } from './planetdraw.js';
import { rgb } from './g.js';
import { textWidth } from './pixeltext.js';
import { standingSpools } from './spoolart.js';
import { landOf, landHere, growth, shade, stand, thing, ventFire } from './empyreanlands.js';

// the same growths small and in letters, for the gardens of other planets (floraart.js): a outline, b main, c light, d shade, e trunk, f trunk shade
const COTTON = ['..aaa...aaa.', '.accba.accba', '.abbda.abbda', '..aea.g.ae..', '...ea.ggae..', '...feagge...', '....eaae....', '.....eef....', '.....ef.....', '....eeff....'];
const CROOK = ['....aaa....', '...accba...', '...aca.a.aa', '...abaa.acb', '....aba.abc', '.aaa.ba..ab', 'acba.ba.aba', 'abc..abaab.', '.ab...bbb..', '..aba.bd...', '....abbd...', '.....bd....'];
const GILT = ['.....aaaaa....', '...aaccccbaa..', '..accbbbbbbda.', '..abbbddbbbda.', '...aadfeddaaa.', '.aaa..efaccba.', 'accbaaefabbbda', 'abbbdeefeedda.', '.addaaef.aaa..', '......ef......', '......ef......', '.....aeef.....', '....aeeeff....'];
const SPINDLE = ['....e....', '...aca...', '..accba..', '..abdba..', '.acbbbda.', '.abdbcba.', '.acbbbda.', '.abdbcba.', '..abbda..', '..acbda..', '...aba...', '....e....', '....ef...', '...eeff..'];
const WEEPING = ['....aaaaaa....', '..aaccccbbaa..', '.accbbccbbbda.', 'acbbbbbbbbbbda', 'abbdbbbebbdbba', 'abdab.befbdabd', 'ab.ab..ef.b.ab', 'b..b...ef...bc', 'c..b..eef...b.', '...c..ef....c.', '......ef......', '......ef......', '.....eeff.....'];
const PLUM = ['......aaaa....', '.aaa.accbba...', 'accbaabbbbda..', 'abbbda.eaa....', '.aaeea.e.aaa..', '....eeee.acbba', '......ef.abbda', '......efeeaaa.', '.....eef......', '.....ef.......', '.....ef.......', '....eeff......'];
const PRISMS = ['.....aa.....', '....acba....', '....acba.aa.', '.aa.acbaacba', 'acbaacbaacda', 'acbaacbaacda', '.acbacbaaca.', '.acbacbacda.', '..acacbaca..', '..acacdaca..', '..aacacdaa..'];
const SHARDS = ['....aa......', '...acba.aa..', '.a.acbaacba.', 'acaacbaacda.', 'acbacbaaca..', '.acacbacda..', '.acbcbaca...', '..acacdaa...', '..aaaaaa....'];
const BURNT = ['.a.....a....', 'aea...aea.a.', '.aea..aeaaea', '..aea.aefea.', 'a..aeaefea..', 'aea.aeefa...', '.aeeaeefa...', '..aaaeefa...', '.....aefa...', '.....aefa...', '....aeefaa..', '...aefaefea.'];
const CORAL = ['g..g...g..', 'a.ga.g.ag.', '.aea.aea.g', 'g.aeaea.ae', 'aeaeaeaea.', '.aeeeeea..', '..aeeea...', '..aaaaa...'];
const CRAG = ['....a.......', '...aca......', '...acbda..a.', '..acbbda.aca', '..acbbdaacbd', '.acbbbbdacbd', '.acbgbbbdbbd', 'acbbgbbbbbbd', 'aaaagaaaaaaa'];

// each land: its ground (four flat tones), what grows (small, in letters: art, colours, size of a square) and how thickly
export const LANDS = {
  meadow: {
    name: 'THE CLOUD MEADOWS', ground: ['#a4ab86', '#969f7b', '#b1b591', '#e8dfcd'], thick: 0.16,
    grows: [[COTTON, ['#7d7092', '#e4d9cc', '#fbf6ea', '#c9bcbf', '#8c7d78', '#5d5052', '#87955f'], 5], [CROOK, ['#4b5340', '#87955f', '#b5bd8c', '#66724c'], 6]],
  },
  golden: {
    name: 'THE GOLDEN WOOD', ground: ['#bf9b59', '#b08a4e', '#cbaa68', '#e6cd8e'], thick: 0.45,
    grows: [[GILT, ['#4c2e26', '#cb9a3e', '#f4dc94', '#ad7a30', '#7a5644', '#4e2f30'], 7], [SPINDLE, ['#4a2a28', '#bd833a', '#ecca84', '#8a5630', '#7a5644', '#4e2f30'], 7]],
  },
  blossom: {
    name: 'THE BLOSSOM ORCHARD', ground: ['#c7a39e', '#ba9294', '#d2b2a8', '#ead0c0'], thick: 0.46,
    grows: [[WEEPING, ['#5e3850', '#c78b8d', '#f3d8c8', '#ae6f7a', '#6c4a58', '#46303e'], 7], [PLUM, ['#77607c', '#e2d2c6', '#fdf7ea', '#c9b5b2', '#6c4a58', '#46303e'], 7]],
  },
  crystal: {
    name: 'THE CRYSTAL GROVE', ground: ['#9fb0c0', '#90a2b8', '#aebecb', '#dbe6e4'], thick: 0.4,
    grows: [[PRISMS, ['#3f4f78', '#a6c0d2', '#f2f8f0', '#6680a8'], 7], [SHARDS, ['#46406e', '#aca4cc', '#f1eef2', '#6d649c'], 6]],
  },
  ash: {
    name: 'THE ASH FOREST', ground: ['#716968', '#655d5e', '#7d7572', '#968c85'], thick: 0.55,
    grows: [[BURNT, ['#2a2028', '#4d4046', '#7d6d70', '#3a2f36', '#4d4046', '#2f252c'], 7], [BURNT, ['#4b4248', '#8d8385', '#c4bbb6', '#6b6166', '#8d8385', '#635a60'], 6]],
  },
  ember: {
    name: 'THE EMBER FIELDS', ground: ['#4f2a2b', '#432327', '#5c3432', '#7d4c43'], thick: 0.26,
    grows: [[CORAL, ['#24121c', '#46303a', '#6b4c52', '#3a2028', '#5a3e48', '#3a2028', '#f0a042'], 6], [BURNT, ['#24121c', '#46303a', '#6b4c52', '#3a2028', '#46303a', '#2e1c26'], 6]],
  },
  obsidian: {
    name: 'THE OBSIDIAN CRAGS', ground: ['#312645', '#271d39', '#3e3257', '#8472a4'], thick: 0.42,
    grows: [[CRAG, ['#0f0918', '#413357', '#b3a2d6', '#1d142c', '#413357', '#1d142c', '#d9632a'], 7], [CRAG, ['#1d1826', '#655d70', '#aba4b4', '#363040', '#655d70', '#363040', '#4d4658'], 6]],
  },
};

const blessed = (ws, x, y) => E.heaven(ws, x, y);

/** Which land a place is in. */
export const landAt = (ws, x, y) => landOf(blessed(ws, x, y), noise(x / 2300, y / 2300, 641), noise(x / 1900, y / 1900, 642));

/** One flat colour of the ground there (the ground itself is painted by empyreanlands.js). */
export function groundOf(ws, i, j, x, y) {
  const n = noise(x / 130, y / 130, 645);
  return LANDS[landAt(ws, x, y)].ground[hash(i, j, 646) > 0.985 ? 3 : n > 0.62 ? 2 : n < 0.36 ? 1 : 0];
}

// nothing grows where something already is
import { inCity } from '../sim/puppetcity.js';
const kept = () => [[E.WX, E.PAD.y, 900], [E.HEAVEN.x, E.HEAVEN.y, 600], [E.PAD.x, E.PAD.y, 420],
  ...[V.PIP, ...(V.BELLS ?? []), ...(V.STARS ?? []), ...(V.MASKS ?? [])].filter(Boolean).map(p => [p[0] ?? p.x, p[1] ?? p.y, 150])];
const ventIn = (ws, x, y) => !ws.won && !E.heaven(ws, x, y) && Math.hypot(x - E.PAD.x, y - E.PAD.y) > 500 && !inCity(x, y);
/** Whether something `tall` pixels high would stand on the red carpet to the town (cityart.js) or on the seam between the two halves of the world, or hide them. */
const CARPET = [[7060, 15046], [9000, 15110], [11200, 14990], [13400, 15120], [15040, 15370], [17900, 16280]];
const inTheWay = (ws, x, y, tall) => {
  const near = to => y - to > -54 && y - to < 54 + tall;
  if (!ws.won && near(E.edge(x))) return true;
  for (let i = 1; i < CARPET.length; i++) { const [a, b] = CARPET[i - 1], [c, d] = CARPET[i]; if (x >= a - 40 && x < c && near(b + (d - b) * (x - a) / (c - a) + 8)) return true; }
  return false;
};

let looking = null;

/** The trees, the things and the animals near the view, as things that stand on the ground. */
export function standingEmpyrean(g, ws, cx, cy, clock, viewer) {
  looking = { ws, viewer };
  if (Boss.fighting(ws) && viewer?.puppet) return [];
  const ctx = g.ctx, out = [], busy = kept(), records = E.DEEDS.map((_, i) => E.spot(ws, i)), top = E.top(ws), bottom = E.bottom(ws);
  const put = (id, y, draw) => out.push({ id, y: y - 24, draw }); // (you sort by your middle, they by their foot)
  const free = (x, y) => !inCity(x, y) && !inCity(x, y + 160) && !inCity(x + 120, y) && y > top + 40 && y < bottom - 20 && !busy.some(([a, b, r]) => Math.abs(x - a) < r && Math.abs(y - b) < r)
    && !records.some(([a, b]) => Math.abs(x - a) < 150 && y - b > -140 && y - b < 270);
  const each = (cell, wide, low, f) => {
    for (let j = Math.floor((cy - 40) / cell); j <= Math.floor((cy + H + low) / cell); j++) {
      for (let i = Math.floor((cx - wide) / cell); i <= Math.floor((cx + W + wide) / cell); i++) {
        const x = Math.round((i + 0.15 + hash(i, j, 650 + cell) * 0.7) * cell), y = Math.round((j + 0.15 + hash(i, j, 651 + cell) * 0.7) * cell);
        if (free(x, y)) f(i, j, x, y);
      }
    }
  };
  each(170, 170, 260, (i, j, x, y) => {
    const land = landHere(ws, x, y);
    if (hash(i, j, 652) > LANDS[land].thick * (0.45 + noise(x / 700, y / 700, 656) * 1.1) || inTheWay(ws, x, y, 60)) return; // thickets and clearings
    const thing0 = nearest(520, 621, 0.4, x, y), fire = nearest(700, 611, 0.4, x, y);
    if ((thing0 && thing0[3] < 125) || (fire && fire[3] < 130 && ventIn(ws, fire[0], fire[1]))) return;
    const [c, w] = growth(land, hash(i, j, 653));
    put(`grown ${i},${j}`, y, () => { shade(ctx, x, y, w, cx, cy, !blessed(ws, x, y)); stand(ctx, c, x, y, cx, cy, viewer, hash(i, j, 654) > 0.5); });
  });
  // heaven: pillars, white trees, little clouds; hell: horns of rock and chains
  scatter(520, 621, 0.4, 230, cx, cy, (x, y, h) => {
    if (inCity(x, y) || inCity(x, y + 120) || Math.hypot(x - E.HEAVEN.x, y - E.HEAVEN.y) < 600 || Math.hypot(x - E.PAD.x, y - E.PAD.y) < 300 || y < top || y > bottom || inTheWay(ws, x, y, 100)) return;
    const v = h * 1000 % 1 < 0.5 ? 0 : 1, flip = h > 0.3;
    if (E.heaven(ws, x, y)) put(`pillar ${x},${y}`, y, () => thing(ctx, h < 0.13 ? 'pillar' : h < 0.26 ? 'feathered' : 'cloudlet', v, x, y, cx, cy, viewer, flip));
    else if (!ws.won) put(`spire ${x},${y}`, y, () => thing(ctx, h < 0.2 ? 'spire' : 'chain', v, x, y, cx, cy, viewer, false, true));
  });
  if (!ws.won) scatter(700, 611, 0.4, 170, cx, cy, (x, y, h) => { if (ventIn(ws, x, y) && E.vent(h, ws.clock) > 0.6) out.push({ y: y - 16, draw: () => ventFire(ctx, x, y, clock + h * 60, cx, cy) }); }); // (their mouths lie on the ground: empyreanart.js)
  E.DEEDS.forEach(([, name], i) => { // engraved records
    if (ws.deed[i] === E.NONE) return;
    const [x, y] = records[i], up = ws.deed[i] === E.HELPED || ws.atoned[i];
    if (x < cx - 120 || x > cx + W + 120 || y < cy - 20 || y > cy + H + 180) return;
    put(`record ${i}`, y, () => {
      thing(ctx, 'record', up ? 1 : 0, x, y, cx, cy, null, false, !up);
      g.shadowed(name, x - cx - textWidth(name) / 2, y - cy - 156, 1, up ? rgb(255, 236, 170) : rgb(255, 140, 120));
      if (ws.atoneWho === i) holdBar(g, x - cx, y - cy - 112, ws.atoneT / E.ATONE);
    });
  });
  each(380, 130, 130, (i, j, x, y) => { // Peepers, wandering about their own patch
    if (hash(i, j, 655) > 0.5) return;
    const seed = hash(i, j, 657) * 1000, a = clock * 0.008 + seed, px = x + Math.sin(a) * 90, py = y + Math.sin(a * 0.7) * 40;
    put(`peeper ${i},${j}`, py, () => {
      const im = peeper(Math.floor(clock / 5 + seed));
      shade(ctx, px, py, 8, cx, cy, !blessed(ws, px, py));
      ctx.drawImage(im, Math.round(px - cx - im.width / 2), Math.round(py - cy - im.height + 6));
    });
  });
  return out.concat(standingSpools(ctx, ws, cx, cy, clock, viewer));
}

/** The name of the land you are in, at the top of the screen. */
export function hudBiome(g) {
  const { ws, viewer } = looking ?? {};
  if (!viewer || (Boss.fighting(ws) && viewer.puppet)) return;
  if (inCity(viewer.x, viewer.y)) return; // (the town has its own signs)
  const name = LANDS[landAt(ws, viewer.x, viewer.y)].name;
  g.shadowed(name, W / 2 - textWidth(name) / 2, 30, 1, blessed(ws, viewer.x, viewer.y) ? '#fff2b8' : '#ffb090');
}
