// The game's own pictures, saved by web/tools/ExportArt.java. Many are strips of equal frames side by side.

const loaded = new Map();

function picture(path) {
  let image = loaded.get(path);
  if (!image) {
    image = new Image();
    image.src = `assets/art/${path}.png`;
    loaded.set(path, image);
  }
  return image.complete && image.naturalWidth ? image : null;
}

const cut = new Map();

/** Frame `i` of a strip of `count`, as its own canvas (mirrored and/or dimmed), or null until it has loaded. */
export function frame(path, count, i = 0, { flip = false, dim = false } = {}) {
  const key = `${path} ${i} ${flip} ${dim}`;
  let canvas = cut.get(key);
  if (canvas) return canvas;
  const image = picture(path);
  if (!image) return null;
  const w = image.naturalWidth / count, h = image.naturalHeight;
  canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d');
  c.imageSmoothingEnabled = false;
  if (flip) {
    c.translate(w, 0);
    c.scale(-1, 1);
  }
  c.drawImage(image, i * w, 0, w, h, 0, 0, w, h);
  if (dim) {
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = 'rgba(0,0,0,0.4)';
    c.fillRect(0, 0, w, h);
  }
  cut.set(key, canvas);
  return canvas;
}

/** Draws a picture centred on (x, y), turned by `angle` radians. */
export function centred(g, image, x, y, angle = 0) {
  if (!image) return;
  if (!angle) return g.image(image, Math.round(x - image.width / 2), Math.round(y - image.height / 2));
  const c = g.ctx;
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.rotate(angle);
  c.drawImage(image, -image.width / 2, -image.height / 2);
  c.restore();
}

/** Draws a picture standing on (x, y). */
export function standing(g, image, x, y) {
  if (image) g.image(image, Math.round(x - image.width / 2), Math.round(y - image.height));
}
