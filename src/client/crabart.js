// Type CRAB on the title screen and the bot plays the whole game, as this: a crab, wherever the astronaut would be drawn.

const INK = { k: '#5a1820', o: '#e0502c', l: '#ff8a50', d: '#b03424', s: '#ffb878', e: '#ffffff' };
// half of it, left to right; the other half is its mirror image
const TOP = ['..kk.kk.....', '.koo.kok.kk.', '.kooookk.ke.', '.koooook..o.', '..kooook..o.', '...kok.kkkkk', '...kokkoooll', '....kkoollll', '...kkooolllo'];
const LEGS = [
  ['..k.koooooos', '.k.kkoooosoo', 'k.k.kooooooo', '..k..koodddd', '.k..k.kkkkkk', '...k........'],
  ['...kkoooooos', '..k.koooosoo', '.k.kkooooooo', '.k.k.koodddd', '...k..kkkkkk', '..k.........'],
];
const kept = new Map();
function picture(frame, back) {
  const key = `${frame} ${back}`;
  let c = kept.get(key);
  if (c) return c;
  const rows = [...TOP, ...LEGS[frame]];
  c = Object.assign(document.createElement('canvas'), { width: 24, height: rows.length });
  const x = c.getContext('2d');
  rows.forEach((row, j) => [...row].forEach((q, i) => {
    if (q === '.') return;
    x.fillStyle = INK[back && q === 'e' ? 'k' : q];
    x.fillRect(i, j, 1, 1);
    x.fillStyle = INK[q === 'e' ? 'k' : q]; // (the glint is on the same side of both eyes)
    x.fillRect(23 - i, j, 1, 1);
  }));
  kept.set(key, c);
  return c;
}
/** Centred on (x, y) like any astronaut `size` pixels square, its feet where theirs would be. */
export function drawCrab(ctx, x, y, size, face, frame, float) {
  const c = picture(frame % 2, face === 'up'), d = size / 20, w = c.width * d, h = c.height * d;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(x), Math.round(y));
  if (float && float.mode !== 'hold') ctx.rotate(Math.sin(float.t * 0.028) * 0.2);
  ctx.drawImage(c, Math.round(-w / 2), Math.round(size / 2 - h), Math.round(w), Math.round(h));
  ctx.restore();
}
