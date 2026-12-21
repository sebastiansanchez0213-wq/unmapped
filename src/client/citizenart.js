// The townspeople of the two cities: the creatures Seb chose from the concept drawings. Each is painted once, 48 by 48.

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
  const DARK = ['#3c0818', '#2c0410', '#200208', '#140c18'];
  const orb = (b, x, y) => { x = Math.round(x); y = Math.round(y); b.rect(x - 1, y - 1, 2, 2, '#ffd050'); b.set(x, y, '#200810'); };
  const NEW = [
    ['AURELIA', [
      ['PLEAT', 'UNFOLDS WHEN IT TALKS', b => {
        const tri = (pts, t) => b.shape((x, y) => { let n = 0; for (let i = 0; i < 3; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % 3]; n += (x1 - x0) * (y - y0) - (y1 - y0) * (x - x0) >= 0 ? 1 : -1; } return Math.abs(n) === 3; }, t, 2);
        tri([[24, 22], [3, 8], [10, 34]], T.sky); tri([[24, 22], [45, 8], [38, 34]], T.sky); tri([[24, 3], [13, 24], [35, 24]], T.wax); tri([[13, 24], [35, 24], [24, 44]], T.lilac);
        b.tube([[20, 17], [22, 16]], 0.6, T.coal); b.tube([[26, 16], [28, 17]], 0.6, T.coal); b.ell(24, 29, 5, 3, ['#ffe880', '#ffd050', '#f0a830', '#8a6c48'], 1); }],
    ]],
    ['CINDERHOLD', [
      ['ORBITAL', 'ONE MOUTH AND ITS MOONS', (b, p) => {
        const moons = [[0, 3.6], [1.7, 4.4], [3.1, 3], [4.6, 2.6]].map(([a, q]) => [24 + Math.cos(a + p) * 19, 23 + Math.sin(a + p) * 11, q, Math.sin(a + p)]);
        const moon = ([x, y, q]) => { b.ell(x, y, q, q, T.blood, 2); orb(b, x, y); };
        b.shape((x, y) => { const d = ((x - 24) / 21) ** 2 + ((y - 23) / 9) ** 2; return d <= 1 && d > 0.78; }, T.bone, 1);
        moons.filter(m => m[3] < 0).forEach(moon);
        b.ell(24, 23, 10, 10, T.plum, 3); b.ell(24, 25, 7, 5, DARK, 1); for (let x = 18; x < 31; x += 3) { b.rect(x, 21, 2, 2, '#fff4d4'); b.rect(x + 1, 28, 1, 2, '#fff4d4'); }
        moons.filter(m => m[3] >= 0).forEach(moon); }],
    ]],
  ];
  const FOLK = {
    up: [['PEEPER', 'KEEPS THE WATCH', b => { // an eye on far too many legs
        for (const [a, k] of [[8, 14], [14, 18], [20, 21], [28, 27], [34, 30], [40, 34]]) b.tube([[k, 26], [(a + k) / 2 + (a < 24 ? -4 : 4), 31], [a, 43]], 1.1, T.sky, 0.6);
        b.ell(24, 17, 14, 13, ['#ffffff', '#f4f4ff', '#ccd4ee', '#44588c'], 3); b.ell(23, 18, 7, 7, T.gold, 2); b.ell(23, 18, 3, 5, ['#3c2c5c', '#241a40', '#241a40', '#140c28']); b.rect(19, 13, 3, 3, '#ffffff');
        for (const x of [13, 18, 24, 30, 35]) b.tube([[x, x === 24 ? 4 : x === 18 || x === 30 ? 5 : 8], [x + (x - 24) * 0.25, x === 24 ? 0 : x === 18 || x === 30 ? 1 : 4]], 0.7, T.gold); }]],
    down: [['SOOTWING', 'SWEEPS CHIMNEYS', b => { // a moth wearing someone's face
        for (const s of [-1, 1]) { b.shape((x, y) => { const u = (x - 24) * s; return u > 2 && u < 21 && y > 14 - u * 0.5 && y < 27 - Math.max(0, u - 15) * 1.6; }, T.rust, 2); b.shape((x, y) => { const u = (x - 24) * s; return u > 2 && u < 15 && y > 26 && y < 41 - Math.abs(u - 8) * 0.9; }, T.blood, 2); b.ell(24 + s * 14, 16, 3, 4, T.fire, 1); b.set(24 + s * 14, 16, '#200810'); b.ell(24 + s * 9, 33, 2, 2.6, T.fire, 1); b.tube([[24 + s * 2, 8], [24 + s * 7, 3], [24 + s * 11, 3]], 0.7, T.bone); }
        b.shape((x, y) => y > 16 && y < 43 && Math.abs(x - 24) < 5 - Math.max(0, y - 32) * 0.35, T.coal); for (const y of [23, 28, 33]) b.rect(20, y, 8, 1, '#786478');
        b.shape((x, y) => y > 5 && y < 21 && Math.abs(x - 24) < (y < 14 ? 6.5 : 6.5 - (y - 14) * 0.6), T.bone); b.rect(19, 10, 3, 4, '#200810'); b.rect(26, 10, 3, 4, '#200810'); b.set(20, 12, '#ff9c30'); b.set(27, 12, '#ff9c30'); b.rect(23, 15, 2, 1, '#5c4430'); for (let i = 0; i < 6; i++) b.set(21 + i, 18, i % 2 ? '#fff4d4' : '#200810'); }],
    ['POTWORM', 'HAULS THE WATER', b => { // a long worm that never leaves its pot
        for (const x of [14, 21, 28, 34]) b.tube([[x, 40], [x, 43]], 1.4, T.rust); b.tube([[24, 34], [20, 24], [29, 18], [23, 9]], 5, T.plum, 4.4, 2); for (const [x, y, w] of [[18, 28, 8], [20, 23, 8], [25, 18, 7], [22, 13, 7]]) b.rect(x, y, w, 1, '#5c3074');
        b.ell(22, 8, 6.5, 6, T.plum, 2); b.ell(21, 9, 4, 3.6, ['#3c0818', '#2c0410', '#200208', '#2c1440']); for (const [x, y] of [[18, 7], [21, 6], [24, 7], [18, 11], [21, 12], [24, 11]]) b.rect(x, y, 1, 2, '#fff4d4'); for (const [x, y] of [[17, 3], [22, 1], [27, 4]]) { b.rect(x, y, 2, 2, '#ffd050'); b.set(x + 1, y + 1, '#200810'); }
        b.shape((x, y) => y > 29 && y < 42 && Math.abs(x - 24) < 12 - Math.max(0, y - 36) * 0.8 - (y < 32 ? 1 : 0), T.rust, 3); b.ell(24, 30, 13, 2, T.rust, 1); b.tube([[24, 30], [24, 26]], 4.4, T.plum); for (const [x, y] of [[29, 33], [28, 34], [29, 35], [28, 36], [27, 37], [30, 36]]) b.set(x, y, '#38180c'); for (const s of [-1, 1]) { b.tube([[24 + s * 12, 33], [24 + s * 17, 35], [24 + s * 14, 38]], 1, T.rust); } }]],
  };
  FOLK.up.push(...NEW[0][1]);
  FOLK.up.push(['COILKIN', 'SPRINGS FROM PLACE TO PLACE', b => { // an angel on a spring: cream coils, pale blue wings, a ring of gold over its head
    const cream = ['#fffdf2', '#f4e8c8', '#d0b890', '#7c6450'], pale = ['#f0fbff', '#c0e4fc', '#8cb8e8', '#3c5890'];
    for (const s of [-1, 1]) for (const [y, far, drop] of [[17, 21, -6], [22, 20, 0], [27, 17, 5]]) b.tube([[24 + s * 7, 24], [24 + s * 14, y - 1], [24 + s * far, y + drop]], 2.6, pale, 0.8);
    b.ell(24, 43, 11, 2.2, cream, 1); for (let n = 0; n < 4; n++) { const y = 39 - n * 6; b.tube([[15 + n, y], [24, y + 3], [33 - n, y - 1], [24, y - 4], [16 + n, y - 5]], 1.5, cream); b.rect(23, y + 2, 2, 2, '#f4cc4c'); }
    b.ell(24, 13, 8, 7, cream, 2); b.ell(24, 13, 4, 4, ['#ffffff', '#f4f8ff', '#ccd8ee', '#44588c']); b.ell(24, 14, 2, 2.4, pale, 1); b.rect(23, 12, 2, 2, '#ffffff'); b.rect(21, 18, 6, 1, '#a47c60');
    for (let a = 0; a < 6.3; a += 0.1) b.set(Math.round(24 + Math.cos(a) * 9), Math.round(3 + Math.sin(a) * 2.2), Math.sin(a) > 0 ? '#e8b428' : '#fff4a0');
  }]);
  FOLK.down.push(...NEW[1][1]);

/** How each of them gets about: (x, y) of a frame to (x, y) of the drawing, p going once round in a stride. */
const WALKS = {
  PEEPER: (x, y, p) => { // a scuttle: every other leg lifts and reaches while the rest push
    if (y <= 27) return [x, y - Math.sin(2 * p)];
    const s = Math.floor(x / 6) % 2 ? 1 : -1, low = (y - 27) / 16;
    return [x - s * Math.cos(p) * 2.5 * low, y + Math.max(0, s * Math.sin(p)) * 4 * low];
  },
  PLEAT: (x, y, p) => { const out = Math.max(0, Math.abs(x - 24) - 9) / 12; return [x, y + 2 + Math.sin(p) * 2 + Math.sin(p + 1.2) * 6 * out]; }, // it floats, and beats its folds
  COILKIN: (x, y, p) => { // it springs: squashed down, then up off the ground, wings following
    const hop = Math.max(0, Math.sin(p)) * 6, tall = 1 + 0.16 * Math.sin(p), flap = y < 34 ? Math.max(0, Math.abs(x - 24) - 9) / 12 : 0;
    return [x, 43 - (43 - y - hop) / tall + Math.sin(p + 1.6) * 4 * flap];
  },
  SOOTWING: (x, y, p) => { const u = x - 24, m = 1 - 0.45 * (0.5 - 0.5 * Math.cos(2 * p)); return [Math.abs(u) > 5 ? 24 + Math.sign(u) * (5 + (Math.abs(u) - 5) / m) : x, y + 3 + Math.sin(p) * 3]; }, // a fluttering, wavering flight
  POTWORM: (x, y, p) => { const hop = Math.abs(Math.sin(p)) * 3; return [y < 29 ? x - Math.sin(p + y * 0.2) * 4 * (29 - y) / 24 : x - (y > 40 ? Math.sin(p) * 2 : 0), y + hop]; }, // the pot hops, the worm sways
  ORBITAL: (x, y, p) => [x, y + 2 + Math.sin(p) * 2], // it drifts, and its moons go round
};
export const FRAMES = 8;
const made = new Map();
/** A city's townsperson number i, at frame f of its walk. */
export function citizen(side, i, f = 0) {
  const folk = FOLK[side], [name, , draw] = folk[Math.abs(i) % folk.length], k = name + (f % FRAMES);
  if (!made.has(k)) made.set(k, being(draw, WALKS[name], (f % FRAMES) / FRAMES * Math.PI * 2));
  return made.get(k);
}