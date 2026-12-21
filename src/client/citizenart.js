// The townspeople of the two cities: the creatures Seb chose from the concept drawings. Each is painted once, 48 by 48.

  const N = 48;
  // tones: [light, main, shade, line]
  const T = {
    wax: ['#fffdf2', '#f4e8cc', '#dcc8a0', '#8a6c48'], gold: ['#fff2a8', '#f6cc50', '#d09830', '#7c5420'], sky: ['#d4f0ff', '#90c8f4', '#5e98d8', '#30508c'], rose: ['#ffe4ea', '#f8b0c4', '#d47c9c', '#80405c'], leaf: ['#d8f4b8', '#98d080', '#64a45c', '#345c38'], lilac: ['#f0e4ff', '#ccb4f0', '#9c80cc', '#544080'], bread: ['#ffe4a8', '#e8b468', '#c08440', '#6c4420'],
    coal: ['#786478', '#4c3c50', '#34283a', '#140c18'], fire: ['#ffe880', '#ff9c30', '#e05020', '#701810'], blood: ['#ff8c68', '#d44034', '#981c28', '#480c18'], bone: ['#fff8e0', '#e4d4ac', '#b89c70', '#5c4430'], plum: ['#c490d8', '#8c54a4', '#5c3074', '#2c1440'], rust: ['#e8a060', '#b06838', '#784020', '#38180c'],
  };
  function being(paint) {
    const c = new Array(N * N).fill(null), set = (x, y, k) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < N && y < N) c[y * N + x] = k; };
    const shape = (inside, t, band = 2) => { const m = (x, y) => inside(x, y); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (m(x, y)) set(x, y, !m(x - band, y - band) ? t[0] : !m(x + band, y + band) ? t[2] : t[1]); else if (m(x - 1, y) || m(x + 1, y) || m(x, y - 1) || m(x, y + 1)) set(x, y, t[3]); } };
    const b = { set, shape,
      ell: (x0, y0, rx, ry, t, band) => shape((x, y) => ((x - x0) / rx) ** 2 + ((y - y0) / ry) ** 2 <= 1, t, band),
      rect: (x, y, w, h, k) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, k); },
      tube: (pts, r, t, r2 = r, band = 1) => { const q = []; for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k <= 12; k++) { const u = k / 12, v = (i + u) / (pts.length - 1); q.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u, r + (r2 - r) * v]); } shape((x, y) => q.some(p => (x - p[0]) ** 2 + (y - p[1]) ** 2 <= p[2] ** 2), t, band); },
      eye: (x, y, r, iris, lid) => { b.ell(x, y, r + 0.3, r + 0.3, ['#ffffff', '#ffffff', '#d8dcec', '#3c3050'], 1); const q = Math.max(1, Math.round(r * 0.5)); b.rect(x - (q >> 1), y - (q >> 1) + 1, q + 1, q, iris); set(x, y + 1, '#181028'); if (lid) for (let i = -r; i <= r; i++) set(x + i, y - r + 1, lid); },
      grin: (x, y, w, h, up = 0) => { for (let i = 0; i < w; i++) { const lift = Math.round(up * (2 * i / (w - 1) - 1) ** 2); for (let j = 0; j < h; j++) set(x + i, y + j - lift, j === 0 && i % 3 !== 2 || j === h - 1 && i % 3 !== 0 ? '#fff4d4' : '#200810'); } },
    };
    paint(b);
    const v = Object.assign(document.createElement('canvas'), { width: N, height: N }), g = v.getContext('2d');
    c.forEach((k, i) => { if (k) { g.fillStyle = k; g.fillRect(i % N, Math.floor(i / N), 1, 1); } });
    return v;
  }
  const DARK = ['#3c0818', '#2c0410', '#200208', '#140c18'];
  const orb = (b, x, y) => { x = Math.round(x); y = Math.round(y); b.rect(x - 1, y - 1, 2, 2, '#ffd050'); b.set(x, y, '#200810'); };
  const NEW = [
    ['AURELIA', [
      ['KNOTHER', 'A KNOT THAT TIED ITSELF', b => {
        const pts = []; for (let k = 0; k <= 60; k++) { const a = k / 60 * Math.PI * 2; pts.push([24 + (Math.sin(a) + 2 * Math.sin(2 * a)) * 6.2, 20 - (Math.cos(a) - 2 * Math.cos(2 * a)) * 5.6]); }
        b.tube(pts, 3.4, T.lilac, 3.4); b.tube(pts.slice(4, 16), 3.4, T.sky); b.tube(pts.slice(34, 46), 3.4, T.rose);
        b.eye(24, 20, 4, '#4a86dc'); for (const s of [-1, 1]) { b.tube([[24 + s * 5, 34], [24 + s * 8, 43]], 1.6, T.lilac, 0.8); } }],
      ['HOLLOWAY', 'CARRIES A PIECE OF SKY INSIDE', b => {
        for (const x of [17, 31]) b.tube([[x, 36], [x - 1, 44]], 2, T.wax, 1);
        b.shape((x, y) => y > 4 && y < 38 && Math.abs(x - 24) < 14 - Math.max(0, 14 - y) * 0.9, T.wax, 3);
        b.shape((x, y) => y > 9 && y < 34 && Math.abs(x - 24) < 8 - Math.max(0, 16 - y) * 0.9, ['#141c4c', '#1c2868', '#2c3c8c', '#8a6c48'], 3);
        for (const [x, y] of [[20, 18], [27, 15], [29, 27], [19, 30], [24, 22]]) b.set(x, y, '#ffffff'); b.ell(27, 21, 2, 2, T.gold, 1); b.rect(20, 25, 2, 2, '#90c8f4'); b.rect(25, 25, 2, 2, '#90c8f4'); }],
      ['PLEAT', 'UNFOLDS WHEN IT TALKS', b => {
        const tri = (pts, t) => b.shape((x, y) => { let n = 0; for (let i = 0; i < 3; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % 3]; n += (x1 - x0) * (y - y0) - (y1 - y0) * (x - x0) >= 0 ? 1 : -1; } return Math.abs(n) === 3; }, t, 2);
        tri([[24, 22], [3, 8], [10, 34]], T.sky); tri([[24, 22], [45, 8], [38, 34]], T.sky); tri([[24, 3], [13, 24], [35, 24]], T.wax); tri([[13, 24], [35, 24], [24, 44]], T.lilac);
        b.tube([[20, 17], [22, 16]], 0.6, T.coal); b.tube([[26, 16], [28, 17]], 0.6, T.coal); b.ell(24, 29, 5, 3, ['#ffe880', '#ffd050', '#f0a830', '#8a6c48'], 1); }],
    ]],
    ['CINDERHOLD', [
      ['DRIPWALK', 'WALKS ON WHAT FALLS OFF IT', b => {
        for (const [x, l, r] of [[12, 43, 2], [19, 38, 1.6], [27, 44, 2.4], [35, 40, 1.8]]) b.tube([[x, 24], [x, l]], r, T.fire, r * 0.8);
        b.shape((x, y) => y < 28 && ((x - 24) / 17) ** 2 + ((y - 27) / 21) ** 2 <= 1, T.blood, 4);
        for (const [x, y, q] of [[16, 19, 3], [27, 13, 4], [33, 22, 2]]) b.eye(x, y, q, '#ffb020'); b.grin(16, 25, 17, 3, -2); }],
      ['UNZIP', 'KEEPS ITS EYES INSIDE', b => {
        for (const s of [-1, 1]) b.tube([[24 + s * 7, 38], [24 + s * 9, 44]], 2.6, T.coal, 1.6);
        b.ell(24, 23, 14, 18, T.coal, 4); b.shape((x, y) => y > 9 && y < 40 && Math.abs(x - 24) < Math.sin((y - 9) / 31 * 3.14) * 7, DARK, 1);
        for (const [x, y, q] of [[24, 16, 2], [22, 23, 2], [27, 27, 2], [23, 32, 1]]) b.eye(x, y, q, '#e05020');
        for (let y = 10; y < 40; y += 3) { const k = Math.round(Math.sin((y - 9) / 31 * 3.14) * 7); b.rect(23 - k, y, 2, 1, '#e4d4ac'); b.rect(24 + k, y + 1, 2, 1, '#e4d4ac'); } b.rect(23, 5, 3, 5, '#ffd050'); }],
      ['ORBITAL', 'ONE MOUTH AND ITS MOONS', b => {
        b.shape((x, y) => { const d = ((x - 24) / 21) ** 2 + ((y - 23) / 9) ** 2; return d <= 1 && d > 0.78; }, T.bone, 1);
        b.ell(24, 23, 10, 10, T.plum, 3); b.ell(24, 25, 7, 5, DARK, 1); for (let x = 18; x < 31; x += 3) { b.rect(x, 21, 2, 2, '#fff4d4'); b.rect(x + 1, 28, 1, 2, '#fff4d4'); }
        for (const [x, y, q] of [[4, 22, 3.6], [40, 30, 4.4], [34, 9, 3], [13, 37, 2.6]]) { b.ell(x, y, q, q, T.blood, 2); orb(b, x, y); } }],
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
  FOLK.down.push(['CLINKERS', 'LOOK FOR WORK', b => { // now one stacked on another, the top one holding the lamp
      for (const s of [-1, 1]) { b.tube([[24 + s * 7, 36], [24 + s * 14, 37], [24 + s * 16, 44]], 1.4, T.coal, 0.8); b.tube([[24 + s * 6, 38], [24 + s * 8, 44]], 1.4, T.coal, 1); }
      const rock = (x, y, rx, ry) => b.shape((p, q) => Math.max(Math.abs(p - x) / rx, Math.abs(q - y) / ry, (Math.abs(p - x) / rx + Math.abs(q - y) / ry) * 0.74) < 1, T.coal, 3);
      rock(24, 34, 12, 8); rock(22, 21, 9.4, 7); rock(25, 10, 7, 6);
      for (const [x, y, s] of [[24, 34, 2], [22, 21, 1], [25, 10, 0]]) { b.eye(x - 4, y - 2, s > 1 ? 3 : 2, '#e0a020'); b.eye(x + 4, y - 2, 2, '#e05020'); b.grin(x - 5, y + 2, 10, 3, s === 1 ? -2 : 2); }
      for (const [x, y] of [[14, 33], [15, 34], [16, 36], [33, 30], [34, 31], [34, 33], [15, 20], [16, 19], [31, 9], [30, 8], [28, 26], [27, 27], [20, 14], [21, 15]]) b.set(x, y, '#ff9c30');
      b.tube([[31, 22], [40, 18], [40, 12]], 1.2, T.coal); b.rect(38, 13, 5, 1, '#e4d4ac'); b.ell(40, 17, 3, 3.6, T.fire, 1); b.rect(39, 16, 2, 2, '#fffce0'); }], ...NEW[1][1]);

const made = new Map();
/** A city's townsperson number i. */
export function citizen(side, i) {
  const folk = FOLK[side], k = Math.abs(i) % folk.length;
  const name = folk[k][0];
  if (!made.has(name)) made.set(name, being(folk[k][2]));
  return made.get(name);
}
