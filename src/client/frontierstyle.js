// How the frontier planets look in the lists and from space: colours, the line under the name, and the small card
// picture (16 by 16 squares), all made from each planet's palette (sim/frontier/specs.js).

import { FRONTIER } from '../sim/frontier/specs.js';
import { hash } from '../sim/smallplanet.js';
import { javaHash } from '../sim/rng.js';

/** For planetart.js: name: [main, second, blurb] with colours as [r, g, b, a]. */
export const frontierStyle = () => Object.fromEntries(FRONTIER.map(p => [p.name, [[...p.pal[2], 255], [...p.pal[0], 255], p.blurb]]));
/** For inventory.js and sidemenu.js: name: [main, second, trim]. */
export const frontierTriples = () => Object.fromEntries(FRONTIER.map(p => [p.name, [p.pal[2], p.pal[0], p.pal[4]]]));

export function frontierCards() {
  const cards = {};
  for (const p of FRONTIER) {
    const [d, m, c, f, e] = p.pal, seed = Math.abs(javaHash(p.name)) % 5000;
    cards[p.name] = {
      back: d.map(v => Math.round(v * 0.8)), ink: c, about: p.blurb,
      art(box) {
        box(0, 0, 16, 16, m);
        for (let i = 0; i < 18; i++) box(Math.floor(hash(i, 1, seed) * 16), Math.floor(hash(i, 2, seed) * 16), 1 + (i & 1), 1, i % 3 ? d : c);
        box(0, 10, 16, 6, d);
        for (let i = 0; i < 4; i++) { const x = 1 + i * 4 + Math.floor(hash(i, 3, seed) * 2), h = 3 + Math.floor(hash(i, 4, seed) * 5); box(x, 10 - h, 2, h, c); box(x, 10 - h, 2, 1, e); }
        box(11, 2, 3, 3, e); box(12, 3, 1, 1, [255, 255, 255]);
        box(6, 11, 4, 3, f);
      },
    };
  }
  return cards;
}
