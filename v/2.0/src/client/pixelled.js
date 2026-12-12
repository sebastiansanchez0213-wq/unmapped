// Hard, square pixels for drawn shapes, so that they sit with the pictures.

/** The same drawing calls as `g`, but everything lands whole cells of a grid fixed at (ox, oy): hard, square pixels. */
export function pixelled(g, ox = 0, oy = 0, n = 5) {
  const col = x => Math.round((x - ox) / n), line = y => Math.round((y - oy) / n);
  const q = {
    ctx: g.ctx,
    color: (...c) => g.color(...c),
    label: (...a) => g.label(...a),
    text: (...a) => g.text(...a),
    shadowed: (...a) => g.shadowed(...a),
    fill(x, y, w, h) {
      const a = col(x), b = line(y);
      g.fill(ox + a * n, oy + b * n, Math.max(1, col(x + w) - a) * n, Math.max(1, line(y + h) - b) * n);
    },
    poly(xs, ys) {
      const top = Math.floor((Math.min(...ys) - oy) / n), end = Math.ceil((Math.max(...ys) - oy) / n);
      for (let row = top; row < end; row++) {
        const y = oy + (row + 0.5) * n, cuts = [];
        for (let i = 0, j = xs.length - 1; i < xs.length; j = i++) {
          if ((ys[i] > y) !== (ys[j] > y)) cuts.push(xs[i] + (y - ys[i]) / (ys[j] - ys[i]) * (xs[j] - xs[i]));
        }
        cuts.sort((a, b) => a - b);
        for (let k = 0; k + 1 < cuts.length; k += 2) {
          const a = col(cuts[k]);
          let b = col(cuts[k + 1]);
          if (b <= a && cuts[k + 1] - cuts[k] > n * 0.3) b = a + 1; // a thin thing keeps one cell
          if (b > a) g.fill(ox + a * n, oy + row * n, (b - a) * n, n);
        }
      }
    },
  };
  return q;
}
