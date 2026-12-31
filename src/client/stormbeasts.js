// The animals of Lantern Marsh and the Glass Isle, 3 pixels a dot: the Boglet, the Mire Strider, the Pane Crawler, the
// Chime Wisp and the Prismkin. (The Lantern Moth and everything in the clouds are in stormart.js.) None has a face.

import * as K from './dots.js';

const { tone, hash, dot, rect, line, poly, bar, part, picture, stamp, rough, P } = K;
const sway = (v, d = P) => Math.round(v / d) * d;
const shade = (ctx, x, y, w) => { ctx.fillStyle = 'rgba(26,22,48,0.3)'; ctx.fillRect(sway(x - w / 2), sway(y - 6), w, 9); ctx.fillRect(sway(x - w / 2 + 9), sway(y - 9), w - 18, 15); };
const facet = (x, y, c) => ((x + y * 2) % 11 === 0 ? tone(c, 0.36) : (x + y * 2) % 11 === 1 ? tone(c, 0.18) : c);

/** A pouch of moss on three splayed legs, with a throat it can blow up. puff 0 to 2, air: in the middle of a hop. */
const boglet = (puff, air) => picture(`sb-bog-${puff}-${air}`, 40, 34, () => {
  const b = 31, y = air ? b - 9 : b - 6, c = '#3f8266', r = rough(0.3);
  for (const [dx, k] of [[-12, 0], [2, 1], [13, 0]]) bar(air ? [[20 + dx * 0.5, y, 2.2], [20 + dx * 1.05, y + 5, 1.6], [20 + dx * 0.7, y + 9, 1]] : [[20 + dx * 0.5, y, 2.6], [20 + dx * 1.15, y - 3, 2], [20 + dx * 1.3, b, 1.2], [20 + dx * 1.3 + 3, b, 1]], k ? '#2f6654' : '#37735c', null, { rag: 0 });
  poly([[8, y], [7, y - 6], [11, y - 13], [18, y - 16], [26, y - 14], [31, y - 8], [31, y - 1], [25, y + 3], [13, y + 3]], c, (X, Y, k) => { const row = Math.floor(Y / 4), e = (X + (row & 1) * 3) % 6, m = Y % 4; return m === 3 && e > 0 && e < 5 ? tone(k, -0.32) : m === 0 && e > 1 && e < 4 ? tone(k, 0.24) : hash(Math.floor((X + (row & 1) * 3) / 6), row, 5) < 0.3 ? tone(k, -0.12) : k; });
  const w = 5 + puff * 2.6, h = 4 + puff * 2.4; part((X, Y) => Math.abs((X - 29) / w) ** 2.6 + Math.abs((Y - y + 3) / h) ** 2.6 < 1, [29 - w, y - 3 - h, 29 + w, y - 3 + h], puff ? '#dc8494' : '#8fb89c', (X, Y, k) => ((X - 29 + 30) % 4 === 0 ? tone(k, -0.2) : k), { rag: 0 });
  for (let i = 0; i < 3; i++) line(15 + i * 4, y - 9 + i, 14 + i * 4, y - 5 + i, '#1f4a42'); // the slits it breathes through
  for (const [dx, h2] of [[14, 9], [19, 12], [23, 8]]) { for (let j = 0; j < h2; j++) dot(dx - (j >> 2), y - 15 - j + (dx === 19 ? 0 : 1), j > h2 - 4 ? '#8a5a4c' : '#6a9a6c'); } rough(r);
});
/** A hammock that wades: a long bag of skin slung between two pairs of stilts whose tops stand over it, glowing where the lamplight it has strained out of the marsh lies in it. */
const strider = f => picture(`sb-strider-${f}`, 72, 62, () => {
  const b = 59, r = rough(0.12), sag = [0, 1.4, 0, -1.4][f], sw = [1, 0, -1, 0][f], SKIN = '#b8805c', STILT = '#cfc2a4', INK = '#2c1a30';
  const foot = i => { const p = (f + [0, 2, 1, 3][i]) % 4; return [[0, -3, 0, 3][p], p === 1 ? 5 : 0]; }; // [along, lifted]
  const stilt = (i, tx, ty, kx, fx, far) => { const [s, up] = foot(i), c = far ? tone(STILT, -0.42) : STILT; bar([[tx + sw, ty, 2.2], [kx + sw + s * 0.4, 30 - up, 1.4], [fx + s, b - 5 - up, 1.2], [fx + s, b - up, 1.2]], c, (X, Y, k) => (Y > b - 13 - up ? tone(k, -0.4) : Y % 9 === 0 ? tone(k, -0.34) : k), { rag: 0, edge: INK }); };
  const post = (x, y, h, lean) => { bar([[x + sw, y, 2.6], [x + sw + lean, y - h, 1.6]], STILT, null, { rag: 0, edge: INK }); poly([[x + sw + lean - 3, y - h + 1], [x + sw + lean - 2, y - h - 3], [x + sw + lean + 2, y - h - 3], [x + sw + lean + 3, y - h + 1]], '#8c5a50', null, { rag: 0, edge: INK }); };
  stilt(1, 20, 12, 21, 23, 1); stilt(3, 55, 9, 54, 50, 1);
  // the bag: its far lip, the dark inside, what it breathes through, then its near side hanging low
  const X0 = 13 + sw, X1 = 61 + sw, arc = x => Math.sin(Math.PI * Math.max(0, Math.min(1, (x - X0) / (X1 - X0)))), low = x => { const t = (x - X0) / (X1 - X0); return 15 - t * 3 + arc(x) ** 0.8 * (26 + sag) + Math.sin(t * 9) * 1.2; }, lip = x => 13 - (x - X0) / (X1 - X0) * 3 + arc(x) * (9 + sag * 0.5);
  part((x, y) => x > X0 && x < X1 && y > lip(x) - 4 * arc(x) && y < lip(x) + 4, [X0, 4, X1, 30], '#5c3040', null, { rag: 0, edge: INK, light: 0.3, shade: 0 });
  for (const [x, h, l] of [[29, 11, -2], [35, 15, 1], [42, 9, 3]]) { const y = lip(x) + 3; bar([[x + sw, y, 2], [x + sw + l * 0.6, y - h * 0.6, 1.7], [x + sw + l, y - h, 2.2]], '#8c6a6c', (X, Y, k) => (Y % 4 === 0 ? tone(k, -0.3) : k), { rag: 0, edge: INK }); rect(x + sw + l - 1, y - h - 1, 3, 1, INK); }
  part((x, y) => x > X0 && x < X1 && y > lip(x) && y < low(x), [X0, 8, X1, 48], SKIN, (x, y, k) => { // drawn into folds that all run to the two ends it hangs by
    const t = (x + 0.5 - X0) / (X1 - X0), u = (y + 0.5 - lip(x)) / Math.max(1, low(x) - lip(x)), g = u * 5.2 + Math.sin(t * 7) * 0.25, m = g - Math.floor(g); if (u < 0.11) return '#e8c49a';
    const glow = u > 0.5 && Math.abs(t - 0.5) < 0.3; return m < 0.2 ? tone(k, -0.34) : m < 0.4 && !glow ? tone(k, 0.14) : k; }, { rag: 0.1, edge: INK, light: 0.16, shade: 0.34 });
  for (const [x, y, w] of [[26, 28, 3], [34, 32, 4], [43, 28, 3], [31, 24, 2], [40, 35, 2]]) { const Y = y + sag; rect(x + sw - 1, Y, w + 2, w, '#d89448'); rect(x + sw, Y - 1, w, w + 2, '#d89448'); rect(x + sw, Y, w, w - 1, '#ffd88c'); dot(x + sw, Y, '#fff6d0'); }
  for (const [x, l] of [[24, 4], [30, 7], [37, 5], [45, 8], [50, 3]]) { const y = Math.round(low(x + sw)); for (let j = 1; j < l; j++) dot(x + sw - (f === 1 && j > 3 ? 1 : 0), y + j, j === l - 1 ? '#a8dccc' : '#6c4450'); }
  stilt(0, 13, 15, 9, 8, 0); stilt(2, 61, 12, 65, 64, 0); post(13, 16, 7, -2); post(61, 13, 6, 2); rough(r);
});
/** Six panes round a hexagon, a warm light inside, six short feet. */
const crawler = (f, lit) => picture(`sb-crawl-${f}-${lit}`, 46, 30, () => {
  const b = 26, r = rough(0.1); for (const [i, dx] of [-16, -9, -2, 5, 12, 18].entries()) { const u = (i + f) % 2; bar([[23 + dx * 0.8, b - 7, 1.3], [23 + dx * 1.06 + u * 2, b - 1 - u, 1]], '#54688f', null, { rag: 0 }); }
  const H = [[4, b - 11], [12, b - 20], [31, b - 21], [42, b - 13], [34, b - 4], [13, b - 3]], M = [23, b - 12]; poly(H.map(([x, y]) => [x, y + 3]), '#5a6ea4'); H.forEach((p, i) => { const q = H[(i + 1) % 6]; poly([p, q, M], ['#8fb0d0', '#a4c4dc', '#b0b8e0', '#8c98cc', '#7c8cc0', '#88a0d0'][i], facet, { light: 0.4, shade: 0.16, edge: '#4a5688' }); });
  const w = lit ? 5 : 3; rect(M[0] - w, M[1] - 2 - (lit ? 1 : 0), w * 2, lit ? 6 : 4, '#d88850'); rect(M[0] - w + 1, M[1] - 1 - (lit ? 1 : 0), w * 2 - 2, lit ? 4 : 2, '#ffd884'); if (lit) rect(M[0] - 2, M[1] - 1, 3, 2, '#fff8dc'); rough(r);
});
/** Three bells of glass and the threads they hang from, which hang from nothing. f swings the clappers. */
const chime = f => picture(`sb-chime-${f}`, 52, 62, () => {
  const s = [-1, 0, 1, 0][f], bell = (x, y, k, c) => { for (let j = 0; j < 16 * k; j++) if (j % 3) dot(x - (j >> 3), y - 6 * k - j, j % 6 ? '#e8dcf0' : '#b8a4d0'); poly([[x - 7 * k + s, y + 7 * k], [x - 5 * k, y - 3 * k], [x - 2 * k, y - 7 * k], [x + 2 * k, y - 7 * k], [x + 5 * k, y - 3 * k], [x + 7 * k + s, y + 7 * k], [x + s, y + 9 * k]], c, (X, Y, q) => ((X - x + 40) % 5 < 1 ? tone(q, 0.44) : Math.round(Y - y) === Math.round(4 * k) ? tone(q, -0.3) : q), { rag: 0.1, light: 0.5 }); line(x + s, y + 8 * k, x + s * 3, y + 12 * k, '#7a5a80'); rect(x + s * 3 - 1, y + 12 * k, 3, 3, '#f0b48c'); };
  bell(38, 31, 0.82, '#c08cb4'); bell(13, 36, 0.9, '#7fb0c8'); bell(26, 24, 1.12, '#9a94d0');
});
/** A stone of cut glass that has got up and walked. */
const prism = air => picture(`sb-prism-${air}`, 34, 40, () => {
  const b = 37, y = air ? b - 7 : b - 4, r = rough(0.06); for (const dx of air ? [-3, 1, 5] : [-7, 0, 7]) bar([[17 + dx * 0.6, y - 1, 1.3], [17 + dx, y + (air ? 6 : 4), 0.9]], '#6472a8', null, { rag: 0 });
  poly([[21, y - 2], [23, y - 17], [28, y - 21], [31, y - 14], [28, y - 1]], '#7ab4c4', facet); poly([[4, y - 1], [3, y - 11], [7, y - 16], [11, y - 10], [12, y]], '#c890b0', facet);
  poly([[9, y], [8, y - 18], [15, y - 31], [17, y]], '#b4acdc', facet, { light: 0.5 }); poly([[17, y], [15, y - 31], [23, y - 20], [24, y - 2]], '#8a88c4', facet, { shade: 0.36 }); rough(r);
});

/** One of them at (x, y) on the screen; mood (0 to 1) is how much it has noticed you. */
export function stormBeast(ctx, x, y, k, t, flip, mood = 0) {
  const put = (img, dy = 0) => stamp(ctx, img, x, y + 6 + dy, 0, 0, P, flip);
  if (k === 20) { const j = Math.sin(t * 0.09 + x * 0.01), hop = Math.max(0, j) * (mood > 0.4 ? 6 : 24); shade(ctx, x, y, 72); put(boglet(mood > 0.55 ? 2 : mood > 0.2 ? 1 : 0, hop > 6 ? 1 : 0), -sway(hop)); }
  else if (k === 22) { const f = Math.floor(t / 12) % 4; ctx.fillStyle = 'rgba(200,240,232,0.5)'; [-28, -13, 14, 28].forEach((dx, i) => { if ((f + i) % 3) ctx.fillRect(sway(x + (flip ? -dx : dx) * 3 - 9), sway(y + 3), 18, 3); }); put(strider(f)); }
  else if (k === 23) { shade(ctx, x, y, 96); put(crawler(Math.floor(t / 10) % 2, mood > 0.35 || t % 90 < 24 ? 1 : 0)); }
  else if (k === 24) { shade(ctx, x, y + 3, 60); put(chime(mood > 0.3 || t % 260 < 60 ? Math.floor(t / 7) % 4 : 1), -18 + sway(Math.sin(t * 0.05) * 9)); }
  else if (k === 25) { const hop = Math.max(0, Math.sin(t * 0.08 + x * 0.01)) * (mood > 0.4 ? 0 : 21); shade(ctx, x, y, 54); put(prism(hop > 6 ? 1 : 0), -sway(hop)); }
}
