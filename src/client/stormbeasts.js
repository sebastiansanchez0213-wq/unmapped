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
/** A pale shell in courses, high up on six jointed legs, a blue lamp hung under its rim. */
const strider = f => picture(`sb-strider-${f}`, 64, 58, () => {
  const b = 55, r = rough(0.2), at = [[-25, 0], [-15, 2], [-5, 1], [7, 3], [17, 0], [27, 2]];
  at.forEach(([dx, p], i) => { const up = (f + p) % 4 === 0 ? 5 : 0, s = ((f + p) % 4 - 1.5) * 2; bar([[32 + dx * 0.55, 24, 1.5], [32 + dx * 0.98 + s * 0.4, 17 + (i % 2) * 3, 1.3], [32 + dx * 1.05 + s, b - 14 - up, 1], [32 + dx + s, b - up, 0.8]], i % 2 ? '#3c6a78' : '#4c808a', (X, Y, k) => (Y % 9 < 2 ? tone(k, 0.4) : k), { rag: 0 }); });
  for (let i = 0; i < 17; i++) { const L = 3 + hash(i, 1, 21) * 7; for (let j = 0; j < L; j++) dot(17 + i * 2 + (j >> 2), 24 + j, j > L - 2 ? '#d8f0ec' : i % 2 ? '#6f9aa0' : '#4c7a84'); }
  poly([[12, 24], [11, 18], [16, 10], [25, 5], [37, 4], [47, 8], [53, 16], [54, 23], [46, 26], [20, 26]], '#b9ccd0', (X, Y, k) => { const v = Y + ((X - 33) / 9) ** 2 * 0.8, row = Math.floor(v / 6), m = v - row * 6, q = (X + (row & 1) * 4 + 40) % 8, cut = m > 4 + (q === 0 || q === 7 ? -2 : q === 1 || q === 6 ? -1 : 0); return cut ? tone(k, q === 0 || q === 7 || m > 5 ? -0.36 : -0.18) : m < 1.2 ? tone(k, 0.3) : hash(Math.floor((X + (row & 1) * 4) / 8), row, 22) < 0.3 ? tone(k, -0.1) : k; });
  rect(41, 20, 9, 9, '#1c3450'); rect(42, 21, 7, 7, '#3c86c8'); rect(43, 22, 5, 5, '#7cc4f0'); rect(44, 23, 2, 2, '#e4f8ff'); rough(r);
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
  else if (k === 22) { const f = Math.floor(t / 12) % 4; ctx.fillStyle = 'rgba(200,240,232,0.5)'; [-25, -15, -5, 7, 17, 27].forEach((dx, i) => { if ((f + i) % 3) ctx.fillRect(sway(x + (flip ? -dx : dx) * 3 - 9), sway(y + 3), 18, 3); }); put(strider(f)); }
  else if (k === 23) { shade(ctx, x, y, 96); put(crawler(Math.floor(t / 10) % 2, mood > 0.35 || t % 90 < 24 ? 1 : 0)); }
  else if (k === 24) { shade(ctx, x, y + 3, 60); put(chime(mood > 0.3 || t % 260 < 60 ? Math.floor(t / 7) % 4 : 1), -18 + sway(Math.sin(t * 0.05) * 9)); }
  else if (k === 25) { const hop = Math.max(0, Math.sin(t * 0.08 + x * 0.01)) * (mood > 0.4 ? 0 : 21); shade(ctx, x, y, 54); put(prism(hop > 6 ? 1 : 0), -sway(hop)); }
}
