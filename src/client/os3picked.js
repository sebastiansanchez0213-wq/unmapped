// The aliens picked from the idea sheets, drawn one dot to a square.

// dark, middle, light, accent
const PAL = {
  water: [[22, 48, 104], [58, 120, 206], [150, 208, 250], [140, 240, 224]],
  fire: [[112, 30, 14], [226, 90, 32], [252, 152, 62], [255, 222, 92]],
  grass: [[28, 68, 30], [82, 146, 58], [148, 200, 84], [232, 140, 160]],
  rock: [[54, 46, 40], [126, 112, 96], [176, 162, 142], [190, 146, 106]],
  bone: [[108, 84, 62], [214, 196, 164], [248, 238, 214], [160, 112, 80]],
  ghost: [[30, 14, 52], [84, 48, 124], [132, 94, 176], [188, 158, 255]],
};
const S = 28;
function draw(body, feats, eyes, type, n) {
  const g = new Map(), set = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < S && y < S) g.set(y * S + x, c); };
  const ell = (cx, cy, rx, ry, c = 'b') => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x - cx) / (rx + .3)) ** 2 + ((y - cy) / (ry + .3)) ** 2 <= 1) set(x, y, c); };
  const rect = (x, y, w, h, c = 'b') => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, c); };
  const line = (x0, y0, x1, y1, c = 'b', t = 1) => { const k = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= k; i++) rect(Math.round(x0 + (x1 - x0) * i / k), Math.round(y0 + (y1 - y0) * i / k), t, t, c); };
  const v = (n * 7) % 3 - 1, w = (n * 5) % 3 - 1; // so no two of a shape are quite alike
  let top = 9, cx = 14, ex = 14, ey = 15, gap = 3, L = 7, R = 21, mid = 16;
  const legs = (xs, y, h = 3) => xs.forEach(x => { rect(x, y, 2, h, 'd'); rect(x - 1, y + h - 1, 3, 1, 'd'); });
  switch (body) {
    case 'blob': ell(14, 18 + v, 7 + w, 5 - v); ell(14, 15 + v, 5 + w, 4); top = 11 + v; ey = 16 + v; break;
    case 'round': ell(14, 15, 7 + w, 7 + w); legs([10, 16], 21, 3); top = 8 - w; ey = 14; L = 7 - w; R = 21 + w; break;
    case 'tall': ell(14, 15, 4 + w, 8); legs([11, 15], 22, 3); top = 7; ey = 12; gap = 2; L = 10 - w; R = 18 + w; break;
    case 'wide': ell(14, 17, 10, 5 + v); legs([6, 10, 16, 20], 21, 3); top = 12 - v; ey = 16; gap = 4; L = 4; R = 24; break;
    case 'stump': rect(8 - w, 9, 12 + w * 2, 12); legs([10, 16], 21, 3); top = 9; ey = 14; L = 8 - w; R = 20 + w; break;
    case 'biped': ell(14, 11, 6 + w, 5); ell(14, 18, 4, 4); legs([11, 15], 21, 4); rect(8, 16, 2, 3, 'd'); rect(18, 16, 2, 3, 'd'); top = 6; ey = 11; L = 8 - w; R = 20 + w; mid = 18; break;
    case 'quad': ell(16, 17, 8, 4 + v); ell(9, 13 + w, 5, 4); legs([9, 13, 18, 22], 20, 5); cx = ex = 9; ey = 13 + w; gap = 2; top = 9 + w; L = 4; R = 23; break;
    case 'bird': ell(14, 15, 5 + w, 6); line(7, 15, 4, 19, 'd', 3); line(20, 15, 23, 19, 'd', 3); legs([11, 16], 21, 4); rect(13, 17, 3, 2, 'a'); top = 9; ey = 13; gap = 2; break;
    case 'frog': ell(14, 18, 8, 4); ell(10, 13, 3, 3); ell(18, 13, 3, 3); legs([5, 21], 20, 4); top = 11; ey = 13; gap = 4; L = 6; R = 22; break;
    case 'fish': ell(12, 15 + v, 8, 5 + w); line(19, 15 + v, 24, 10 + v, 'b', 2); line(19, 15 + v, 24, 19 + v, 'b', 2); rect(22, 12 + v, 3, 6, 'd'); cx = ex = 9; ey = 14 + v; gap = 2; top = 10 + v - w; L = 4; R = 20; break;
    case 'serpent': for (let i = 0; i < 20; i++) ell(21 - i * .75, 20 - Math.sin(i * (.45 + w * .05)) * 3 - (i > 13 ? (i - 13) * 1.4 : 0), 2 + (i > 16 ? 1 : 0), 2 + (i > 16 ? 1 : 0)); cx = ex = 8; ey = 9 + Math.round(-w); gap = 2; top = 5; L = 5; R = 22; break;
    case 'worm': for (let i = 4; i >= 0; i--) ell(7 + i * 3.6, 19 - (i % 2) * (1 + v), 3.5 - i * .2, 3.5 - i * .2, i % 2 ? 's' : 'b'); ell(7, 15, 4, 4); cx = ex = 7; ey = 15; gap = 2; top = 11; L = 3; R = 23; break;
    case 'jelly': ell(14, 11, 7 + w, 5); for (let i = 0; i < 5; i++) for (let j = 0; j < 8 + (i % 2) * 2; j++) set(8 + i * 3 + Math.round(Math.sin(j * .8 + i + n)), 15 + j, 'd'); top = 6; ey = 11; break;
    case 'wraith': ell(14, 11, 6 + w, 5); rect(8 - w, 11, 13 + w * 2, 8); for (let i = 0; i < 4; i++) rect(8 + i * 3 + (n % 2), 19, 2, 3 + ((i + n) % 3)); rect(5 - w, 15, 3, 2, 'd'); rect(21 + w, 15, 3, 2, 'd'); top = 6; ey = 12; break;
    case 'crab': ell(14, 17, 7, 4 + v); line(7, 17, 3, 12, 'd', 2); line(20, 17, 24, 12, 'd', 2); ell(4, 10, 2, 3); ell(24, 10, 2, 3); legs([8, 12, 15, 19], 20, 4); top = 13 - v; ey = 16; L = 7; R = 21; break;
    case 'beetle': ell(14, 17, 7 + w, 5); rect(14, 12, 1, 10, 'd'); ell(14, 11, 4, 3, 's'); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) line(14 + s * 6, 15 + i * 3, 14 + s * 10, 17 + i * 3, 'd'); top = 8; ey = 11; gap = 2; break;
    case 'spider': ell(14, 15, 5 + w, 4 + w); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const kx = 14 + s * (8 + i % 2 * 2), ky = 9 + i * 3; line(14 + s * 3, 15, kx, ky, 'd'); line(kx, ky, kx + s * 2, ky + 7, 'd'); } top = 11 - w; ey = 15; gap = 2; L = 9; R = 19; break;
    case 'snail': case 'shell': ell(17, 14, 7, 7, 'a'); ell(17, 14, 4, 4, 's'); ell(18, 14, 2, 2, 'a'); ell(10, 20, 7, 3); ell(7, 17, 3, 4); cx = ex = 7; ey = 17; gap = 2; top = 13; L = 4; R = 23; break;
    case 'ray': ell(14, 15, 5, 4); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) rect(14 + s * (3 + i), 14 - Math.floor(i / 3) + v, 1, Math.max(1, 5 - Math.floor(i / 2))); line(14, 19, 17 + w * 3, 26, 'd'); top = 11; ey = 14; L = 3; R = 25; break;
    case 'mushroom': ell(14, 11, 10 + w, 5, 'a'); rect(10, 14, 9, 8); legs([10, 16], 21, 3); for (const [x, y] of [[8, 9], [13, 7], [19, 10]]) rect(x, y, 2, 2, 'l'); top = 6; ey = 17; gap = 2; mid = 19; break;
    case 'cluster': for (const [x, y, r] of [[9, 20, 4], [19, 20, 4], [14, 15, 4], [7, 13, 3], [21, 12 + w, 3], [14, 8 + v, 3]]) { ell(x, y, r, r, (x + y + n) % 2 ? 'b' : 's'); rect(x - 2, y, 1, 2, 'k'); rect(x + 1, y, 1, 2, 'k'); } top = 5 + v; ey = 15; break;
  }
  const has = f => feats.includes(f);
  if (has('wings')) for (const s of [-1, 1]) for (let i = 0; i < 7; i++) rect(cx + s * (6 + i), mid - 6 - Math.floor(i / 2), 1, 7 - i, i % 2 ? 'a' : 'd');
  if (has('horns')) for (const s of [-1, 1]) { line(cx + s * 3, top + 1, cx + s * 6, top - 3, 'a', 2); line(cx + s * 6, top - 3, cx + s * 5, top - 5, 'a'); }
  if (has('horn')) line(cx - 1, top, cx - 4, top - 7, 'a', 2);
  if (has('antlers')) for (const s of [-1, 1]) { line(cx + s * 2, top, cx + s * 7, top - 5, 'a'); line(cx + s * 4, top - 2, cx + s * 3, top - 6, 'a'); line(cx + s * 6, top - 4, cx + s * 9, top - 3, 'a'); }
  if (has('ears')) for (const s of [-1, 1]) { ell(cx + s * 5, top - 1, 2, 3); rect(cx + s * 5, top - 2, 1, 3, 'a'); }
  if (has('crown')) { rect(cx - 4, top - 2, 9, 2, 'a'); for (const i of [-4, 0, 4]) rect(cx + i, top - 4, 1, 2, 'a'); }
  if (has('crest')) for (let i = 0; i < 4; i++) line(cx - 2 + i * 2, top + 1, cx - 2 + i * 3, top - 4 + i, 'a');
  if (has('hat')) { rect(cx - 7, top, 15, 2, 'd'); rect(cx - 3, top - 4, 7, 4, 'd'); rect(cx - 3, top - 1, 7, 1, 'a'); }
  if (has('spikes')) for (let i = -5; i <= 5; i += 3) { const y = top + Math.abs(i) / 3; rect(cx + i, y - 2, 1, 3, 'a'); rect(cx + i, y - 3, 1, 1, 'l'); }
  if (has('leaf')) { line(cx, top, cx, top - 3, 'v'); ell(cx - 3, top - 4, 2, 1, 'V'); ell(cx + 3, top - 5, 2, 1, 'V'); }
  if (has('flame')) { ell(cx, top - 2, 3, 2, 'F'); line(cx - 1, top - 3, cx + 1, top - 7, 'F', 2); rect(cx - 1, top - 2, 2, 2, 'Y'); }
  if (has('antenna')) for (const s of [-1, 1]) { line(cx + s * 2, top, cx + s * 5, top - 5, 'd'); rect(cx + s * 5 - 1, top - 7, 2, 2, 'a'); }
  if (has('stalks')) for (const s of [-1, 1]) line(cx + s * 2, top, cx + s * 4, top - 5, 'b', 2);
  if (has('lamp')) { line(cx, top, cx - 4, top - 5, 'd'); line(cx - 4, top - 5, cx - 7, top - 3, 'd'); rect(cx - 9, top - 3, 3, 3, 'Y'); }
  if (has('tube')) { line(cx - 4, ey + 3, cx - 9, ey + 1, 'a', 2); rect(cx - 10, ey - 2, 2, 4, 'a'); }
  if (has('tail')) { line(R - 1, mid + 2, R + 3, mid - 1, 'b', 2); line(R + 3, mid - 1, R + 2, mid - 5, 'a', 2); }
  if (has('fin')) for (let i = 0; i < 6; i++) rect(cx - 1 + i, top - 4 + Math.abs(i - 2), 1, 5 - Math.abs(i - 2), 'a');
  if (has('gills')) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) line(cx + s * 3, ey - 2 + i * 2, cx + s * 7, ey - 5 + i * 3, 'a');
  if (has('mane')) for (let a = 0; a < 12; a++) { const t = a / 12 * 6.283; if (Math.sin(t) < .5) rect(cx + Math.cos(t) * 8 - 1, ey + Math.sin(t) * 7 - 1, 3, 3, 'a'); }
  if (has('crystals')) for (const [dx, h] of [[3, 6], [6, 4], [0, 3]]) { line(cx + dx, top + 2, cx + dx + 1, top + 2 - h, 'C', 2); rect(cx + dx + 1, top + 2 - h, 1, 2, 'w'); }
  if (has('ribs')) for (let i = 0; i < 3; i++) rect(cx - 4, ey + 3 + i * 2, 9, 1, 'w');
  // the face
  if (body !== 'cluster') {
    const y = ey, a = ex - gap, b = ex + gap - 1;
    const yel = (x, y, s = 2) => { rect(x, y, s, s, 'Y'); rect(x + (s > 2 ? 1 : 0), y + (s > 2 ? 1 : 0), s > 2 ? 2 : 1, s > 2 ? 2 : 1, 'k'); };
    if (eyes === '1') { rect(ex - 3, y - 2, 6, 4, 'w'); rect(ex - 2, y - 3, 4, 6, 'w'); rect(ex - 1, y - 1, 2, 2, 'k'); }
    if (eyes === '2') { rect(a, y - 1, 2, 2, 'k'); rect(b, y - 1, 2, 2, 'k'); }
    if (eyes === 'g') { yel(a, y - 1); yel(b, y - 1); }
    if (eyes === '3') { yel(a - 1, y); yel(ex - 1, y - 3); yel(b + 1, y); }
    if (eyes === 'm') for (const [dx, dy] of [[-4, -1], [-2, 1], [-1, -3], [2, -1], [3, 2], [1, 1]]) set(ex + dx, y + dy, 'Y');
    if (eyes === 's') { rect(a, y, 3, 1, 'k'); rect(b, y, 3, 1, 'k'); }
    if (eyes === 'v') { rect(a - 1, y - 1, b - a + 4, 2, 'k'); rect(a, y - 1, 2, 1, 'Y'); rect(b, y - 1, 2, 1, 'Y'); }
    if (eyes === 'x') for (const s of [-1, 1]) { line(ex + s, y - 1, ex + s * 4, y - 7, 'd'); rect(ex + s * 4 - 1, y - 9, 3, 3, 'Y'); set(ex + s * 4, y - 8, 'k'); }
    if (eyes === '2' || eyes === 'g') rect(ex - 1, y + 3, 2, 1, 'd');
  }
  if (has('tusks')) for (const s of [-1, 1]) { rect(ex + s * 3 - 1, ey + 2, 1, 4, 'w'); rect(ex + s * 3 - 1 + s, ey + 5, 1, 1, 'w'); }
  return g;
}
function paint(ctx, g, type, X, Y, k) {
  const [dark, mid, light, acc] = PAL[type];
  const fixed = { k: [14, 8, 6], Y: [255, 226, 120], w: [246, 240, 224], F: [240, 100, 30], v: [60, 100, 40], V: [140, 200, 80], C: [150, 214, 220] };
  const base = { b: mid, s: mid.map(v => v * .8), l: light, d: dark.map((v, i) => (v + mid[i]) / 2), a: acc };
  let y0 = S, y1 = 0; for (const key of g.keys()) { const y = Math.floor(key / S); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  for (const [key, ch] of g) {
    const x = key % S, y = Math.floor(key / S), edge = [1, -1, S, -S].some(o => !g.has(key + o));
    let c = fixed[ch] ?? base[ch];
    if (!fixed[ch]) {
      if (edge) c = c.map((v, i) => (v + dark[i] * 2) / 3);
      else if (ch === 'b' && !g.has(key - S * 2)) c = light;
      else if (ch === 'b' && !g.has(key + S * 2)) c = mid.map(v => v * .8);
    }
    ctx.fillStyle = `rgb(${c.map(Math.round)})`;
    ctx.fillRect(X + x * k, Y + (y - y1) * k, k, k);
  }
}
// which shape, what it has on it, what kind of eyes, its type, and which number of that type it was
const PICKED = {
  leechee: ['worm', ['tusks'], '1', 'water', 32],
  fumaro: ['jelly', ['flame'], 'g', 'fire', 14],
  tindrin: ['spider', ['flame'], 'm', 'fire', 26],
  craggler: ['spider', ['spikes'], 'm', 'rock', 21],
  scapula: ['ray', ['wings'], '2', 'bone', 13],
  hollowex: ['tall', ['ribs'], '1', 'bone', 30],
  soulmite: ['spider', ['antenna'], 'g', 'ghost', 32],
};
export const PICKED_ART = Object.keys(PICKED);
export function pickedImage(kind, flash) {
  const [body, feats, eyes, type, n] = PICKED[kind], g = draw(body, feats, eyes, type, n);
  let x0 = S, x1 = 0, y0 = S, y1 = 0;
  for (const key of g.keys()) { const x = key % S, y = Math.floor(key / S); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const image = Object.assign(document.createElement('canvas'), { width: x1 - x0 + 1, height: y1 - y0 + 1 }), c = image.getContext('2d');
  paint(c, g, type, -x0, y1 - y0, 1);
  if (flash) { c.globalCompositeOperation = 'source-in'; c.fillStyle = '#fff'; c.fillRect(0, 0, image.width, image.height); }
  return image;
}