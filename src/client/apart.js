// A thing of its own. Drawing code that puts creatures and objects down along with the ground wraps each one in
// apart(id, draw), so the mask's strings (strings.js) can take hold of that one thing and not the ground under it.
// With nobody holding, apart() only calls draw. Drawing only.

let holder = null; // set by strings.js while a world is drawn: (id, draw, low) => void

export function apart(id, draw, low) {
  if (holder) holder(id, draw, low);
  else draw();
}
export const hold = take => { holder = take; };

const SHAPES = ['save', 'restore', 'translate', 'rotate', 'scale', 'transform', 'beginPath', 'closePath', 'moveTo', 'lineTo', 'rect', 'arc', 'ellipse', 'quadraticCurveTo', 'bezierCurveTo', 'clip'];
const PAINTS = ['fillRect', 'strokeRect', 'fill', 'stroke', 'fillText', 'drawImage'];
const STATE = ['fillStyle', 'strokeStyle', 'globalAlpha', 'lineWidth', 'globalCompositeOperation', 'imageSmoothingEnabled'];

const times = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];

/**
 * Runs `draw`, keeping what it paints on ctx (nothing is painted if `quiet`). `rel` is how ctx's units sit on the screen
 * (a, b, c, d, e, f) and (camX, camY) is where the screen is in the world. The result has the box it covers in the
 * world, its foot (fx, fy), and all that replay() needs to draw it somewhere else.
 */
export function record(ctx, draw, quiet, rel, camX, camY) {
  const ops = [], keep = {}, saved = [];
  let m = rel, path = [], x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const to = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const corners = (x, y, w, h) => [to(x, y), to(x + w, y), to(x, y + h), to(x + w, y + h)];
  const grow = points => {
    for (const [x, y] of points) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  };
  const track = {
    save: () => saved.push(m),
    restore: () => { m = saved.pop() ?? m; },
    translate: (x, y) => { m = times(m, [1, 0, 0, 1, x, y]); },
    rotate: a => { m = times(m, [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]); },
    scale: (x, y) => { m = times(m, [x, 0, 0, y, 0, 0]); },
    transform: (...n) => { m = times(m, n); },
    beginPath: () => { path = []; },
    moveTo: (x, y) => path.push(to(x, y)),
    lineTo: (x, y) => path.push(to(x, y)),
    rect: (x, y, w, h) => path.push(...corners(x, y, w, h)),
    arc: (x, y, r) => path.push(...corners(x - r, y - r, 2 * r, 2 * r)),
    ellipse: (x, y, rx, ry) => path.push(...corners(x - rx, y - ry, 2 * rx, 2 * ry)),
    quadraticCurveTo: (a, b, x, y) => path.push(to(a, b), to(x, y)),
    bezierCurveTo: (a, b, c, d, x, y) => path.push(to(a, b), to(c, d), to(x, y)),
    fillRect: (x, y, w, h) => grow(corners(x, y, w, h)),
    strokeRect: (x, y, w, h) => grow(corners(x, y, w, h)),
    fill: () => grow(path),
    stroke: () => grow(path),
    drawImage: (image, ...a) => {
      const i = a.length === 8 ? 4 : 0;
      grow(corners(a[i], a[i + 1], a.length >= 4 ? a[i + 2] : image.width, a.length >= 4 ? a[i + 3] : image.height));
    },
  };
  for (const name of [...SHAPES, ...PAINTS]) {
    if (typeof ctx[name] !== 'function') continue;
    const real = ctx[name], paints = PAINTS.includes(name);
    keep[name] = { real, own: Object.prototype.hasOwnProperty.call(ctx, name) };
    ctx[name] = (...args) => {
      ops.push({ name, args, state: paints ? STATE.map(k => ctx[k]) : null });
      track[name]?.(...args);
      if (!(quiet && paints)) real.apply(ctx, args);
    };
  }
  try { draw(); } finally {
    for (const [name, { real, own }] of Object.entries(keep)) {
      if (own) ctx[name] = real;
      else delete ctx[name];
    }
  }
  return { ops, rel, camX, camY, x0: x0 + camX, y0: y0 + camY, x1: x1 + camX, y1: y1 + camY, fx: (x0 + x1) / 2 + camX, fy: y1 + camY };
}

/** Draws what record() kept, moved (dx, dy) across the world, on a screen now at (camX, camY). */
export function replay(ctx, s, dx, dy, camX, camY) {
  ctx.save();
  ctx.translate(Math.round(s.camX - camX + dx), Math.round(s.camY - camY + dy));
  ctx.transform(...s.rel);
  for (const { name, args, state } of s.ops) {
    if (state) STATE.forEach((k, i) => { if (state[i] !== undefined) ctx[k] = state[i]; });
    ctx[name](...args);
  }
  ctx.restore();
}
