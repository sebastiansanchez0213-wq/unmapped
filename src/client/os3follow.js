// Your team on the move: each one walks its own way, and turns to face where it is going.

import { drifter, DRIFTERS } from './os3drift.js';
import { starterImage, STARTER_ART } from './os3starters.js';
import { alien } from './os3sprites.js';

const cache = new Map();
function picture(art, view) {
  const key = `${art} ${view}`;
  let image = cache.get(key);
  if (!image) cache.set(key, image = STARTER_ART.includes(art) ? starterImage(art, false, view) : drifter(art, false, 0, 0));
  return image;
}

/**
 * One follower with its feet at (x, y). way: 'left', 'right', 'up' (its back to you) or 'down'.
 * walking: is it on the move; beat: a number that climbs while it walks.
 */
export function follower(ctx, s, x, y, way, walking, beat) {
  if (!(s.art in DRIFTERS)) return alien(ctx, s.art, s.col, x, y, 3, { flip: way === 'right' });
  const side = way === 'left' || way === 'right';
  const image = picture(s.art, way === 'up' ? 'back' : side ? 'side' : 'front'), w = image.width, h = image.height;
  const little = s.art === 'peglet', D = little ? 3 : 2; // Peglet has fewer, bigger squares
  const step = walking ? Math.floor(beat) % 4 : -1; // 0 together, 1 one foot up, 2 together, 3 the other
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(x), Math.round(y));
  if (way === 'right') ctx.scale(-1, 1); // they are all drawn heading left
  const put = (sx, sy, sw, sh, dx, dy) => ctx.drawImage(image, sx, sy, sw, sh, (sx - w / 2 + dx) * D, (sy - h + dy) * D, sw * D, sh * D);
  if (s.art === 'fumaro' || s.art === 'scapula') { // these two never touch the ground
    put(0, 0, w, h, 0, -6 + Math.round(Math.sin(beat * (walking ? 1.2 : 0.8)) * 2));
  } else if (s.art === 'knuckleworm' || s.art === 'wispbone' || s.art === 'leechee') { // a hump runs down its back as it crawls
    for (let i = 0; i < w; i++) put(i, 0, 1, h, 0, walking ? -Math.max(0, Math.round(Math.sin(beat * 1.9 - i * 0.32) * 3)) : Math.round(Math.sin(beat - i * 0.2) * 0.6));
  } else if (s.art === 'scree') { // every rock hops on its own
    const third = Math.ceil(w / 3);
    for (let k = 0; k < 3; k++) put(k * third, 0, Math.min(third, w - k * third), h, 0, walking ? -Math.round(Math.abs(Math.sin(beat * 1.6 + k * 1.4)) * 4) : 0);
  } else { // legs: the bottom of the picture, split down the middle and lifted turn and turn about
    const legs = Math.floor(h * (s.art === 'shellbit' ? 0.78 : 0.7)), half = Math.floor(w / 2);
    const up = step === 1 || step === 3 ? -1 : walking ? 0 : Math.sin(beat) > 0.6 ? -1 : 0;
    const stride = side ? (little ? 1 : 2) : 0, lift = little ? -1 : -3;
    put(0, legs, half, h - legs, step === 1 ? -stride : step === 3 ? stride : 0, step === 1 ? lift : 0);
    put(half, legs, w - half, h - legs, step === 3 ? -stride : step === 1 ? stride : 0, step === 3 ? lift : 0);
    if (walking) ctx.rotate(step === 1 ? 0.07 : step === 3 ? -0.07 : 0); // it rocks from foot to foot
    put(0, 0, w, legs + 1, 0, up);
  }
  ctx.restore();
}
