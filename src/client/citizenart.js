// The Peeper, who wanders Empyrean: an eye on far too many legs. Painted once for each step of its walk, 48 by 48.

  const N = 48;
  // tones: [light, main, shade, line]
  const T = {
    wax: ['#fffdf2', '#f4e8cc', '#dcc8a0', '#8a6c48'], gold: ['#fff2a8', '#f6cc50', '#d09830', '#7c5420'], sky: ['#d4f0ff', '#90c8f4', '#5e98d8', '#30508c'], rose: ['#ffe4ea', '#f8b0c4', '#d47c9c', '#80405c'], leaf: ['#d8f4b8', '#98d080', '#64a45c', '#345c38'], lilac: ['#f0e4ff', '#ccb4f0', '#9c80cc', '#544080'], bread: ['#ffe4a8', '#e8b468', '#c08440', '#6c4420'],
    coal: ['#786478', '#4c3c50', '#34283a', '#140c18'], fire: ['#ffe880', '#ff9c30', '#e05020', '#701810'], blood: ['#ff8c68', '#d44034', '#981c28', '#480c18'], bone: ['#fff8e0', '#e4d4ac', '#b89c70', '#5c4430'], plum: ['#c490d8', '#8c54a4', '#5c3074', '#2c1440'], rust: ['#e8a060', '#b06838', '#784020', '#38180c'],
  };
  function being(paint, warp, p = 0) {
    const c = new Array(N * N).fill(null), set = (x, y, k) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < N && y < N) c[y * N + x] = k; };
    const shape = (inside, t, band = 2) => { const m = (x, y) => inside(x, y); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (m(x, y)) set(x, y, !m(x - band, y - band) ? t[0] : !m(x + band, y + band) ? t[2] : t[1]); else if (m(x - 1, y) || m(x + 1, y) || m(x, y - 1) || m(x, y + 1)) set(x, y, t[3]); } };
    const b = { set, shape,
      ell: (x0, y0, rx, ry, t, band) => shape((x, y) => ((x - x0) / rx) ** 2 + ((y - y0) / ry) ** 2 <= 1, t, band),
      rect: (x, y, w, h, k) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, k); },
      tube: (pts, r, t, r2 = r, band = 1) => { const q = []; for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k <= 12; k++) { const u = k / 12, v = (i + u) / (pts.length - 1); q.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u, r + (r2 - r) * v]); } shape((x, y) => q.some(p => (x - p[0]) ** 2 + (y - p[1]) ** 2 <= p[2] ** 2), t, band); },
      eye: (x, y, r, iris, lid) => { b.ell(x, y, r + 0.3, r + 0.3, ['#ffffff', '#ffffff', '#d8dcec', '#3c3050'], 1); const q = Math.max(1, Math.round(r * 0.5)); b.rect(x - (q >> 1), y - (q >> 1) + 1, q + 1, q, iris); set(x, y + 1, '#181028'); if (lid) for (let i = -r; i <= r; i++) set(x + i, y - r + 1, lid); },
      grin: (x, y, w, h, up = 0) => { for (let i = 0; i < w; i++) { const lift = Math.round(up * (2 * i / (w - 1) - 1) ** 2); for (let j = 0; j < h; j++) set(x + i, y + j - lift, j === 0 && i % 3 !== 2 || j === h - 1 && i % 3 !== 0 ? '#fff4d4' : '#200810'); } },
    };
    paint(b, p);
    // the walk: every square of the frame says which square of the drawing it shows (with room round it to move in)
    const v = Object.assign(document.createElement('canvas'), { width: N + 8, height: N + 8 }), g = v.getContext('2d');
    for (let y = -8; y < N; y++) for (let x = -4; x < N + 4; x++) {
      const [a, d] = warp ? warp(x, y, p) : [x, y], sx = Math.round(a), sy = Math.round(d), k = sx >= 0 && sy >= 0 && sx < N && sy < N ? c[sy * N + sx] : null;
      if (k) { g.fillStyle = k; g.fillRect(x + 4, y + 8, 1, 1); }
    }
    return v;
  }
const paint = b => { // an eye on far too many legs
        for (const [a, k] of [[8, 14], [14, 18], [20, 21], [28, 27], [34, 30], [40, 34]]) b.tube([[k, 26], [(a + k) / 2 + (a < 24 ? -4 : 4), 31], [a, 43]], 1.1, T.sky, 0.6);
        b.ell(24, 17, 14, 13, ['#ffffff', '#f4f4ff', '#ccd4ee', '#44588c'], 3); b.ell(23, 18, 7, 7, T.gold, 2); b.ell(23, 18, 3, 5, ['#3c2c5c', '#241a40', '#241a40', '#140c28']); b.rect(19, 13, 3, 3, '#ffffff');
        for (const x of [13, 18, 24, 30, 35]) b.tube([[x, x === 24 ? 4 : x === 18 || x === 30 ? 5 : 8], [x + (x - 24) * 0.25, x === 24 ? 0 : x === 18 || x === 30 ? 1 : 4]], 0.7, T.gold); };

/** Its scuttle: every other leg lifts and reaches while the rest push. (x, y) of a frame to (x, y) of the drawing. */
function step(x, y, p) {
  if (y <= 27) return [x, y - Math.sin(2 * p)];
  const s = Math.floor(x / 6) % 2 ? 1 : -1, low = (y - 27) / 16;
  return [x - s * Math.cos(p) * 2.5 * low, y + Math.max(0, s * Math.sin(p)) * 4 * low];
}
const FRAMES = 8, made = [];
/** The Peeper at frame f of its walk. */
export const peeper = f => (made[f % FRAMES] ??= being(paint, step, (f % FRAMES) / FRAMES * Math.PI * 2));
