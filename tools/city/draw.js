// The pictures of the puppet city's four districts, drawn a dot at a time. Drawing only.

const streets = () => [], canalLine = () => [];
const smooth = (l, n = 5) => { if (l.length < 2) return l; const o = []; for (let s = 0; s < l.length - 1; s++) { const a = l[Math.max(0, s - 1)], b = l[s], c = l[s + 1], e = l[Math.min(l.length - 1, s + 2)]; for (let k = 0; k < n; k++) { const u = k / n; o.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * u * u * u))); } } o.push(l[l.length - 1]); return o; };

const at = (x, y, fn) => { const a = ox, b = oy; ox += x; oy += y; fn(); ox = a; oy = b; };
let ox = 0, oy = 0, W = 400, H = 270, K = 1, AX = 0, AY = 0; const SX = x => AX + (x - AX) * K, SY = y => AY + (y - AY) * K;
const out = new Array(W * H).fill(null);
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const tone = (c, k) => { const t = k < 0 ? [34, 14, 48] : [255, 246, 214], a = Math.abs(k), v = hex(c); return '#' + v.map((x, i) => Math.round(x + (t[i] - x) * a).toString(16).padStart(2, '0')).join(''); };
const raw = (x, y, c) => { x = Math.round(x) + ox; y = Math.round(y) + oy; if (x >= 0 && y >= 0 && x < W && y < H) out[y * W + x] = c; };
const rect = (x, y, w, h, c) => { const x0 = Math.round(SX(x)), y0 = Math.round(SY(y)), x1 = Math.round(SX(x + w)), y1 = Math.round(SY(y + h)); for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) raw(i, j, c); };
const dot = (x, y, c) => (K === 1 ? raw(x, y, c) : rect(x, y, 1, 1, c));
const line = (x0, y0, x1, y1, c, t = 1) => { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * K) || 1; for (let i = 0; i <= n; i++) rect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), t, t, c); };
// a shaped part: lit top-left, shaded bottom-right, with its own coloured outline
function part(inside, box, col, tex) {
  const [x0, y0, x1, y1] = box.map(Math.round), has = (x, y) => inside(x + 0.5, y + 0.5);
  for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) {
    if (has(x, y)) {
      let c = tex ? tex(x, y, col) : col;
      if (!has(x - 2, y - 2)) c = tone(c, 0.3); else if (!has(x + 2, y + 2)) c = tone(c, -0.3); else if (!has(x + 5, y + 4)) c = tone(c, -0.14);
      raw(x, y, c);
    } else if (has(x - 1, y) || has(x + 1, y) || has(x, y - 1) || has(x, y + 1)) raw(x, y, tone(col, -0.66));
  }
}
const poly = (p0, col, tex, pts = K === 1 ? p0 : p0.map(([x, y]) => [SX(x), SY(y)])) => part((x, y) => { let n = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, ay] = pts[i], [bx, by] = pts[j]; if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) n = !n; } return n; },
  [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))], col, tex);
const blob = (cx, cy, rx, ry, col, lump = 0, tex) => { const ph = rnd() * 6; if (K !== 1) { cx = SX(cx); cy = SY(cy); rx *= K; ry *= K; } part((x, y) => { const a = Math.atan2((y - cy) / ry, (x - cx) / rx), k = 1 + lump * Math.sin(a * 7 + ph); return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= k * k; }, [cx - rx * 1.2, cy - ry * 1.2, cx + rx * 1.2, cy + ry * 1.2], col, tex); };
const planks = (x, y, c) => (x % 6 === 0 ? tone(c, -0.28) : x % 6 === 1 ? tone(c, 0.1) : (y * 7 + Math.floor(x / 6) * 13) % 37 === 0 ? tone(c, -0.34) : ((x * 5 + y * 3) % 23 === 0 ? tone(c, -0.14) : c));
const shingle = (x, y, c) => { const row = Math.floor(y / 5), k = (x + (row % 2) * 4) % 8, m = y % 5; return (m === 4 && k > 0 && k < 7) || (m === 3 && (k === 0 || k === 7)) ? tone(c, -0.4) : m === 0 ? tone(c, 0.18) : (row * 3 + Math.floor((x + (row % 2) * 4) / 8)) % 5 === 0 ? tone(c, -0.14) : c; };
const cloth = (x, y, c) => (x % 7 < 2 ? tone(c, -0.3) : x % 7 === 4 ? tone(c, 0.18) : c);
const weave = (x, y, c) => ((x + y) % 4 === 0 ? tone(c, -0.14) : (x * 3 + y * 7) % 19 === 0 ? tone(c, 0.2) : c);
// a string from the sky, taut, with a knot and a brass hook
const string = (x, y0, y1, sag = 0) => { const n = y1 - y0; for (let i = 0; i <= n; i++) dot(x + Math.sin(i / n * Math.PI) * sag, y0 + i, i % 9 < 7 ? '#f4ead2' : '#b9a98c'); rect(x - 1, y1 - 2, 3, 3, '#d9a93c'); dot(x, y1 - 2, '#fff0b0'); };
const knot = (x, y) => { rect(x - 1, y - 1, 3, 3, '#3a2430'); dot(x, y, '#d9a93c'); };
function win(x, y, w, h, lit = true) { poly([[x - 2, y + 2], [x + w / 2, y - 4], [x + w + 2, y + 2], [x + w + 1, y + h + 1], [x - 1, y + h + 1]], '#5a3424'); rect(x + 1, y + 2, w - 2, h - 2, lit ? '#ffc457' : '#2b1f33'); rect(x + 1, y + 2, w - 2, 3, lit ? '#ffe9a6' : '#41304c'); rect(x + w / 2, y, 1, h, '#5a3424'); rect(x, y + h / 2 + 1, w, 1, '#5a3424'); rect(x - 2, y + h + 1, w + 4, 2, '#8a5a34'); }
function door(x, y, w, h) { poly([[x, y + 6], [x + 3, y + 1], [x + w / 2, y - 1], [x + w - 3, y + 1], [x + w, y + 6], [x + w, y + h], [x, y + h]], '#4f2d22', planks); rect(x + w - 5, y + h / 2, 2, 2, '#e6b84a'); rect(x + 1, y + 9, 4, 1, '#2a1820'); rect(x + 1, y + h - 6, 4, 1, '#2a1820'); }
// ---- the little traveller, for size
function traveller(x, y) { rect(x - 7, y, 16, 2, '#3a2430'); poly([[x - 4, y - 11], [x + 5, y - 11], [x + 4, y - 2], [x - 3, y - 2]], '#e8e4ee'); rect(x - 3, y - 3, 3, 4, '#5a5470'); rect(x + 2, y - 3, 3, 4, '#5a5470'); blob(x + 0.5, y - 16, 6, 6, '#e8e4ee'); blob(x + 1.5, y - 16, 4, 3.4, '#4aa8c8'); }

// ---- puppet people (feet at x, y)
const limb = (ax, ay, bx, by, c, t = 3) => { poly([[ax - t / 2, ay], [ax + t / 2, ay], [bx + t / 2, by], [bx - t / 2, by]], c); blob(bx, by, t * 0.62, t * 0.62, tone(c, -0.12)); };
const shadow = (x, y, r) => { for (let i = -r; i <= r; i++) for (let j = -2; j <= 2; j++) if ((i / r) ** 2 + (j / 2.5) ** 2 < 1 && (i + j) % 2 === 0) dot(x + i, y + j, '#3a2430'); };
function button(x, y, r, c = '#2a1820') { blob(x, y, r, r, c); dot(x - 1, y - 1, '#e8d9b4'); dot(x + 1, y + 1, '#e8d9b4'); }
function marionette(x, y) { // a knot-headed wooden one with too many eyes
  shadow(x, y, 12); limb(x - 4, y - 22, x - 9, y - 12, '#c08a54'); limb(x - 9, y - 12, x - 6, y - 2, '#c08a54'); limb(x + 4, y - 22, x + 10, y - 11, '#c08a54'); limb(x + 10, y - 11, x + 6, y - 2, '#c08a54');
  poly([[x - 7, y - 38], [x + 7, y - 38], [x + 9, y - 22], [x - 9, y - 22]], '#3f7d74', weave);
  limb(x - 7, y - 36, x - 17, y - 32, '#c08a54'); limb(x - 17, y - 32, x - 16, y - 46, '#c08a54'); limb(x + 7, y - 36, x + 15, y - 26, '#c08a54'); limb(x + 15, y - 26, x + 19, y - 16, '#c08a54');
  blob(x, y - 49, 12, 11, '#d8a566', 0.04, (i, j, c) => ((i - x) * (i - x) + (j - y + 49) * (j - y + 49)) % 29 < 4 ? tone(c, -0.2) : c);
  button(x - 5, y - 51, 3.4); button(x + 4, y - 53, 2.2); button(x + 7, y - 47, 1.8); line(x - 5, y - 43, x + 3, y - 42, '#5a2c24'); for (let k = -4; k < 4; k += 2) dot(x + k, y - 41, '#5a2c24');
  line(x - 2, y - 60, x - 8, y - 70, '#6b4028', 2); line(x - 6, y - 67, x - 12, y - 68, '#6b4028'); line(x + 4, y - 59, x + 9, y - 66, '#6b4028', 2);
  string(x - 16, y - 100, y - 48); string(x + 1, y - 104, y - 60); string(x + 19, y - 92, y - 17);
}
function longmask(x, y) { // a tall stilt-legged one in a long split mask
  shadow(x, y, 12); line(x - 4, y - 34, x - 11, y - 16, '#4a3048', 2); line(x - 11, y - 16, x - 8, y, '#4a3048', 2); line(x + 4, y - 34, x + 12, y - 18, '#4a3048', 2); line(x + 12, y - 18, x + 9, y, '#4a3048', 2);
  poly([[x - 8, y - 56], [x + 8, y - 56], [x + 13, y - 28], [x + 6, y - 33], [x + 2, y - 26], [x - 3, y - 33], [x - 8, y - 27], [x - 13, y - 32]], '#7b4f9a', weave);
  for (const s of [-1, 1]) { line(x + s * 7, y - 52, x + s * 19, y - 40, '#d9c8a8', 2); line(x + s * 19, y - 40, x + s * 15, y - 22, '#d9c8a8', 2); for (const k of [-3, 0, 3]) line(x + s * 15, y - 22, x + s * 15 + k, y - 14, '#d9c8a8'); }
  poly([[x - 9, y - 80], [x, y - 86], [x + 9, y - 80], [x + 6, y - 62], [x, y - 50], [x - 6, y - 62]], '#f1e4c8');
  line(x, y - 84, x - 1, y - 52, '#8a6a70'); rect(x - 6, y - 74, 4, 2, '#2a1820'); rect(x + 3, y - 76, 3, 7, '#2a1820'); dot(x + 4, y - 73, '#ffd45a'); rect(x - 5, y - 71, 2, 6, '#b8324a');
  string(x - 6, y - 112, y - 82); string(x + 19, y - 104, y - 41);
}
function hinge(x, y) { // a squat barrel one whose jaw drops open
  shadow(x, y, 18); for (const s of [-1, 1]) { limb(x + s * 8, y - 12, x + s * 11, y - 3, '#565264', 5); }
  blob(x, y - 24, 17, 16, '#a9713f', 0.02, planks); for (const h of [-30, -16]) poly([[x - 16, y + h], [x + 16, y + h], [x + 16, y + h + 3], [x - 16, y + h + 3]], '#565264');
  poly([[x - 12, y - 52], [x + 12, y - 52], [x + 14, y - 40], [x - 14, y - 40]], '#cf9a5c', planks); rect(x - 11, y - 40, 23, 7, '#2a1220'); for (let k = -10; k < 11; k += 4) { rect(x + k, y - 40, 2, 3, '#f1e4c8'); rect(x + k + 1, y - 35, 2, 2, '#f1e4c8'); }
  poly([[x - 13, y - 33], [x + 13, y - 33], [x + 9, y - 26], [x - 9, y - 26]], '#cf9a5c', planks); button(x - 6, y - 47, 3); button(x + 6, y - 47, 3);
  poly([[x - 15, y - 52], [x - 9, y - 62], [x + 2, y - 57], [x + 13, y - 64], [x + 15, y - 52]], '#b8324a', weave);
  for (const s of [-1, 1]) { limb(x + s * 16, y - 30, x + s * 24, y - 20, '#cf9a5c', 4); blob(x + s * 25, y - 17, 4.5, 4.5, '#cf9a5c'); }
  string(x - 24, y - 86, y - 20); string(x + 13, y - 96, y - 62);
}
function sock(x, y) { // a patched cloth creature with a stitched grin and one stalk eye
  shadow(x, y, 16); poly([[x - 14, y], [x - 12, y - 24], [x - 4, y - 40], [x + 10, y - 40], [x + 17, y - 26], [x + 12, y - 18], [x + 15, y], [x + 7, y - 4], [x + 1, y], [x - 6, y - 4]], '#d9785a', weave);
  poly([[x - 9, y - 18], [x + 1, y - 20], [x + 2, y - 8], [x - 8, y - 7]], '#4f9a8e', weave); for (let k = 0; k < 10; k += 3) { dot(x - 9 + k, y - 20, '#f4ead2'); dot(x - 9 + k, y - 7, '#f4ead2'); }
  line(x - 5, y - 28, x + 13, y - 26, '#3a1c28'); for (let k = -4; k < 13; k += 3) line(x + k, y - 30, x + k, y - 24, '#f4ead2');
  line(x + 2, y - 40, x - 3, y - 52, '#d9785a', 3); blob(x - 4, y - 55, 6, 6, '#f1e4c8'); button(x - 4, y - 55, 2.6); button(x + 8, y - 36, 2.6);
  limb(x - 11, y - 22, x - 21, y - 14, '#d9785a', 4); limb(x + 13, y - 24, x + 23, y - 32, '#d9785a', 4); string(x + 23, y - 90, y - 33); string(x - 4, y - 84, y - 60);
}
function caught(x, y) { // an elder strung up, waiting to be freed
  string(x - 18, y - 110, y - 34, -2); string(x + 18, y - 110, y - 40, 2); string(x, y - 110, y - 58);
  poly([[x - 9, y - 40], [x + 9, y - 40], [x + 13, y - 10], [x + 5, y - 14], [x, y - 6], [x - 5, y - 14], [x - 13, y - 10]], '#5a7a9a', weave);
  limb(x - 8, y - 37, x - 18, y - 33, '#b9966a'); limb(x + 8, y - 37, x + 18, y - 40, '#b9966a'); limb(x - 4, y - 14, x - 5, y + 1, '#b9966a'); limb(x + 4, y - 14, x + 7, y - 2, '#b9966a');
  blob(x + 2, y - 49, 10, 10, '#c9a878', 0.06); line(x - 4, y - 50, x, y - 48, '#3a2430'); line(x + 4, y - 48, x + 8, y - 51, '#3a2430');
  poly([[x - 7, y - 45], [x + 11, y - 45], [x + 8, y - 32], [x + 2, y - 24], [x - 3, y - 33]], '#eee6d4', cloth);
  for (const h of [-31, -26, -21]) line(x - 12, y + h, x + 12, y + h + 3, '#f4ead2');
}


const pick = a => a[Math.floor(rnd() * a.length)], int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
let glows = [];
// ---------------- materials
const brick = (x, y, c) => { const r = Math.floor(y / 4), k = (x + (r % 2) * 4) % 8; if (y % 4 === 0 || k === 0) return tone(c, -0.34); const h = (Math.floor((x + (r % 2) * 4) / 8) * 7 + r * 13) % 11; return h === 0 ? tone(c, 0.16) : h === 3 ? tone(c, -0.14) : y % 4 === 1 ? tone(c, 0.08) : c; };
const block = (x, y, c) => { const r = Math.floor(y / 7), k = (x + (r % 2) * 7) % 14; if (y % 7 === 0 || k === 0) return tone(c, -0.36); const h = (Math.floor((x + (r % 2) * 7) / 14) * 5 + r * 11) % 7; return h === 0 ? tone(c, 0.14) : h === 2 ? tone(c, -0.12) : y % 7 === 1 || k === 1 ? tone(c, 0.12) : (x * 5 + y * 9) % 17 === 0 ? tone(c, -0.2) : c; };
const plaster = (x, y, c) => ((x * 7 + y * 13) % 31 === 0 ? tone(c, -0.14) : (x * 11 + y * 5) % 37 === 0 ? tone(c, 0.2) : c);
const quad = (x, y, w, h, col, tex) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], col, tex);
const under = (x, w, base) => { for (let j = 0; j < 7; j++) for (let i = -6 + j; i < w + 8 - j; i++) if (j < 3 || (i + j) % 2 === 0) dot(x + i, base + j, '#140c14'); };
// ---------------- street furniture
const lamp_ = (x, y, col = '#ffbc55') => { for (let i = -3; i <= 3; i++) dot(x + i, y + 1, '#140c14'); quad(x - 1, y - 24, 2, 24, '#2a1c28'); quad(x - 4, y - 32, 9, 9, '#2a1c28'); rect(x - 2, y - 30, 5, 5, col); rect(x - 1, y - 29, 2, 2, '#fff6cc'); glows.push([x, y - 28, 30]); };
const barrel = (x, y) => { blob(x, y - 6, 6, 7, '#8a5a34', 0, planks); rect(x - 6, y - 9, 13, 1, '#565264'); rect(x - 6, y - 4, 13, 1, '#565264'); };
const crates = (x, y) => { for (const [a, b] of [[0, 0], [10, 0], [4, -10]]) { quad(x + a, y - 10 + b, 9, 9, '#a47244', planks); line(x + a, y - 10 + b, x + a + 8, y - 2 + b, '#5d3a26'); } };
const logpile = (x, y) => { for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) { const cx = x + i * 10 + j * 5, cy = y - 6 - j * 8; blob(cx, cy, 5.5, 5.5, '#8a5a34'); blob(cx, cy, 3.5, 3.5, '#dcb478'); dot(cx, cy, '#8a6038'); } };
function hang(x0, y0, x1, y1, kind) { for (let i = 0; i <= 40; i++) { const t = i / 40, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * 9; dot(x, y, '#1c1018'); if (i % 6 === 3) { if (kind === 'lamp') { blob(x, y + 4, 2.6, 3.4, '#ff9a3c'); dot(x, y + 3, '#fff0a0'); glows.push([x, y + 4, 13]); } else poly([[x - 3, y + 1], [x + 4, y + 1], [x, y + 9]], kind[(i / 6 | 0) % kind.length]); } } }
// ---------------- the map: four walled cities, packed, each its own outline, joined by roads
const R = (x, y, w, h, c) => { S.fillStyle = c; S.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const poly2 = (p, col) => { S.beginPath(); p.forEach(([x, y], i) => S[i ? 'lineTo' : 'moveTo'](x, y)); S.closePath(); S.fillStyle = col; S.fill(); };
const stroke = (p, w, col, close) => { S.beginPath(); p.forEach(([x, y], i) => S[i ? 'lineTo' : 'moveTo'](x, y)); if (close) S.closePath(); S.lineWidth = w; S.strokeStyle = col; S.lineJoin = S.lineCap = 'round'; S.stroke(); };
const inside = (pts, x, y) => { let n = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [a, b] = pts[i], [c, d] = pts[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) n = !n; } return n; };
const segd = (x, y, [a, b], [c, d]) => { const dx = c - a, dy = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a - dx * t, y - b - dy * t); };
const near = (ls, x, y) => Math.min(1e9, ...ls.map(l => Math.min(...l.slice(1).map((p, i) => segd(x, y, l[i], p)))));
let T = (s, x, y, size, col = '#fff3d0') => { S.font = `bold ${size}px Consolas, monospace`; S.textAlign = 'center'; S.lineWidth = size / 3.5; S.strokeStyle = '#0f0b12'; S.lineJoin = 'round'; S.strokeText(s, x, y); S.fillStyle = col; S.fillText(s, x, y); };

// ================= houses that face every way: front, back, either side, and corner-on both ways
const P = (p, col, tex) => poly(p, col, tex);
function pane(x, y, w, h, o, skew = 0) { // a window, sheared to lie along a slanted wall
  const lit = rnd() < 0.7;
  P([[x - 2, y - 2], [x + w + 2, y - 2 + skew], [x + w + 2, y + h + 2 + skew], [x - 2, y + h + 2]], '#341c18');
  for (let i = 0; i < w; i++) { const dy = Math.round(skew * i / w); for (let j = 0; j < h; j++) dot(x + i, y + j + dy, i === w >> 1 || j === h >> 1 ? '#3a2018' : lit ? (j < h / 2 ? '#ffd27a' : '#f0a046') : (j < h / 2 ? '#3a2c48' : '#241a2a')); }
  line(x - 2, y + h + 2, x + w + 2, y + h + 2 + skew, o.trim);
  if (lit) glows.push([x + w / 2, y + h / 2 + skew / 2, 13]);
}
function doorway(x, base, w, h, o, skew = 0) {
  P([[x - 2, base - h], [x + w / 2, base - h - 4 + skew / 2], [x + w + 2, base - h + skew], [x + w + 2, base + skew], [x - 2, base]], '#24121a');
  P([[x, base - h + 1], [x + w, base - h + 1 + skew], [x + w, base - 1 + skew], [x, base - 1]], o.door, planks);
  rect(x + w - 3, base - h / 2 + skew, 2, 2, '#ffd86a');
}
const smokeStack = (x, y, o) => { if (rnd() > o.chim) return; const h = int(10, 18); quad(x, y - h, 7, h, o.stack, brick); quad(x - 1, y - h - 3, 9, 3, '#3a2430'); if (rnd() < 0.3) for (let k = 0; k < 3; k++) blob(x + 5 + k * 5, y - h - 9 - k * 8, 4 + k, 3 + k, ['#8a7888', '#736376', '#5c4e64'][k], 0.16); };
const arch = (x, y, w, h) => { const lit = rnd() < 0.75, s = turn % 3, glass = lit ? '#ffc868' : '#2c1c44'; if (s === 0) { quad(x - 1, y - 1, w + 2, h + 2, '#f4eaf2'); rect(x + 1, y + 1, w - 2, h - 2, glass); rect(x + w / 2, y + 1, 1, h - 2, '#5a2a3a'); rect(x + 1, y + h / 2, w - 2, 1, '#5a2a3a'); } else if (s === 1) { quad(x, y, w, h, glass); quad(x - 4, y, 3, h, '#c02840'); quad(x + w + 1, y, 3, h, '#c02840'); quad(x - 1, y - 3, w + 2, 3, '#e8b23c'); } else { quad(x - 1, y + 2, w + 2, h - 2, '#3a2420'); rect(x + 1, y + 4, w - 2, h - 6, glass); quad(x - 3, y + h, w + 6, 3, '#f4eaf2'); for (let i = 0; i < w; i += 3) rect(x + i, y + h - 2, 2, 2, '#4a7a4a'); } if (lit) glows.push([x + w / 2, y + h / 2, 10]); };
// eight quite different royal homes: no two neighbours the same, no pointed caps
let turn = 0;
const columns = (x, b, w, h, n) => { for (let i = 0; i < n; i++) { const c = x + 2 + i * (w - 8) / (n - 1); quad(c, b - h, 4, h, '#f4eaf2', (p, q, col) => (p % 2 ? tone(col, -0.16) : col)); quad(c - 1, b - h - 2, 6, 3, '#e8b23c'); } };
const balcony = (x, y, w) => { quad(x - 2, y, w + 4, 3, '#e8b23c'); for (let i = 0; i <= w; i += 4) rect(x + i, y - 5, 1, 5, '#ffd86a'); rect(x - 1, y - 6, w + 3, 1, '#ffd86a'); };
function royal(cx, b, o) {
  const roof = pick(o.roofs), wall = pick(o.walls), k = (turn++ * 3) % 8, x = cx - 21; under(x - 2, 46, b);
  if (k === 0) { // flat palazzo with a balcony
    quad(x, b - 48, 44, 48, wall, plaster); quad(x - 3, b - 53, 50, 6, '#a892b0', block); for (let i = 0; i < 44; i += 8) quad(x + i, b - 57, 5, 5, '#d8c4d4'); for (const i of [5, 18, 31]) arch(x + i, b - 41, 7, 11); balcony(x + 3, b - 23, 38); doorway(x + 17, b, 10, 18, o); pane(x + 4, b - 16, 7, 9, o); pane(x + 33, b - 16, 7, 9, o);
  } else if (k === 1) { // stepped gable
    quad(x + 5, b - 34, 34, 34, roof, brick); for (let s = 0; s < 4; s++) { quad(x + 5 + s * 4, b - 40 - s * 7, 34 - s * 8, 8, roof, brick); quad(x + 4 + s * 4, b - 41 - s * 7, 36 - s * 8, 2, '#f4eaf2'); } arch(x + 18, b - 50, 8, 9); arch(x + 10, b - 28, 7, 10); arch(x + 27, b - 28, 7, 10); doorway(x + 17, b, 10, 13, o);
  } else if (k === 2) { // long mansard townhouse
    quad(x, b - 30, 44, 30, wall, plaster); columns(x, b, 44, 29, 4); doorway(x + 18, b, 9, 17, o); arch(x + 7, b - 21, 5, 10); arch(x + 32, b - 21, 5, 10); P([[x - 4, b - 29], [x + 3, b - 48], [x + 41, b - 48], [x + 48, b - 29]], roof, shingle); quad(x + 1, b - 51, 42, 4, '#e8b23c'); arch(x + 9, b - 42, 7, 8); arch(x + 28, b - 42, 7, 8);
  } else if (k === 3) { // temple front
    quad(x + 1, b - 34, 42, 34, '#2c1c44'); quad(x + 3, b - 30, 38, 30, wall, plaster); doorway(x + 17, b, 10, 19, o); columns(x, b, 44, 33, 5); quad(x - 3, b - 40, 50, 6, '#d8c4d4', block); P([[x - 4, b - 39], [x + 22, b - 56], [x + 48, b - 39]], '#e4d4dc', plaster); P([[x + 6, b - 41], [x + 22, b - 51], [x + 38, b - 41]], roof); blob(x + 22, b - 45, 3, 3, '#ffd86a'); quad(x - 4, b - 3, 52, 4, '#a892b0', block);
  } else if (k === 4) { // square keep with battlements and banners
    quad(x + 3, b - 52, 38, 52, '#b49ac0', block); for (let i = 0; i < 38; i += 10) quad(x + 3 + i, b - 60, 7, 9, '#b49ac0', block); arch(x + 11, b - 42, 6, 10); arch(x + 27, b - 42, 6, 10); doorway(x + 17, b, 10, 18, o); for (const i of [7, 31]) { quad(x + i, b - 26, 7, 17, '#c02840', cloth); P([[x + i, b - 9], [x + i + 3.5, b - 14], [x + i + 7, b - 9]], '#e8b23c'); }
  } else if (k === 5) { // wide low manor under a broad hipped roof with two dormers
    quad(x - 4, b - 24, 52, 24, wall, o.wtex); doorway(x + 17, b, 10, 17, o); pane(x + 1, b - 18, 9, 10, o); pane(x + 34, b - 18, 9, 10, o); P([[x - 9, b - 23], [x + 8, b - 44], [x + 36, b - 44], [x + 53, b - 23]], roof, shingle); quad(x + 8, b - 46, 28, 3, '#e8b23c'); for (const i of [6, 28]) { quad(x + i, b - 37, 10, 11, '#e4d4dc'); quad(x + i - 2, b - 40, 14, 4, roof); pane(x + i + 2, b - 34, 6, 7, o); }
  } else if (k === 6) { // overhanging half-timbered house
    quad(x + 6, b - 22, 32, 22, '#d8c4d4', block); doorway(x + 17, b, 10, 17, o); quad(x + 1, b - 45, 42, 23, '#ecdcd0', plaster); for (const i of [1, 14, 28, 40]) quad(x + i, b - 45, 3, 23, '#7a1c3c'); line(x + 4, b - 25, x + 14, b - 43, '#7a1c3c', 2); line(x + 31, b - 43, x + 40, b - 25, '#7a1c3c', 2); pane(x + 18, b - 39, 8, 11, o); quad(x - 1, b - 24, 46, 3, '#7a1c3c'); P([[x - 3, b - 44], [x + 2, b - 58], [x + 42, b - 58], [x + 47, b - 44]], roof, shingle); quad(x + 30, b - 68, 7, 11, '#a892b0', brick);
  } else { // shop with a scalloped velvet awning and a roof terrace
    quad(x + 2, b - 40, 40, 40, wall, brick); quad(x - 1, b - 43, 46, 4, '#e8b23c'); for (const i of [6, 14, 30, 36]) { quad(x + i - 1, b - 50, 3, 7, '#3a2420'); blob(x + i, b - 52, 4, 4, '#4a7a4a', 0.2); } arch(x + 9, b - 34, 7, 8); arch(x + 28, b - 34, 7, 8); P([[x, b - 23], [x + 44, b - 23], [x + 47, b - 15], [x - 3, b - 15]], '#c02840', (i, j, c) => (Math.floor(i / 6) % 2 ? '#e8d0a8' : c)); pane(x + 6, b - 13, 13, 10, o); doorway(x + 27, b, 9, 13, o);
  }
}
function faceOn(cx, b, o, front) { // the wall toward us; the roof slopes away behind it
  const w = int(30, 44), h = int(20, 28), x = Math.round(cx - w / 2), y = b - h, rd = int(15, 22), wall = pick(o.walls), roof = pick(o.roofs);
  under(x, w, b); quad(x, y, w, h, wall, o.wtex);
  if (o.beam) { quad(x, y, 3, h, o.beam); quad(x + w - 3, y, 3, h, o.beam); quad(x, y + h / 2 - 1, w, 3, o.beam); }
  const kind = o.roof === 'flat' ? 'flat' : o.roof === 'mix' ? pick(['gable', 'long', 'long']) : pick(['gable', 'long', 'long', 'saw']);
  if (front) { const d = int(5, w - 17); doorway(x + d, b, 10, Math.min(20, h - 4), o); if (d > 16) pane(x + 5, y + 7, 8, 9, o); if (d < w - 28) pane(x + w - 13, y + 7, 8, 9, o); if (h > 27) pane(x + w / 2 - 4, y + 3, 8, 7, o); if (o.awn && rnd() < 0.45) { const c = pick(o.awn); P([[x + d - 5, y + h - 25], [x + d + 15, y + h - 25], [x + d + 18, y + h - 18], [x + d - 8, y + h - 18]], c, (i, j, k) => (Math.floor(i / 5) % 2 ? '#e8d8bc' : k)); } }
  else { pane(x + int(5, 10), y + 6, 6, 7, o); if (w > 42) pane(x + w - 14, y + 9, 6, 7, o); line(x + w * 0.6, y, x + w * 0.6, b - 2, tone(wall, -0.4), 2); if (rnd() < 0.5) { quad(x + w * 0.3, b - 10, 10, 10, '#8a5a34', planks); } }
  if (kind === 'gable') { P([[x - 4, y + 2], [x + w / 2, y - rd], [x + w + 4, y + 2]], roof, o.rtex); line(x - 4, y + 1, x + w / 2, y - rd - 1, tone(roof, 0.35), 2); line(x + w / 2, y - rd - 1, x + w + 4, y + 1, tone(roof, -0.3), 2); if (front) pane(x + w / 2 - 3, y - rd * 0.45, 6, 6, o); }
  else if (kind === 'long') { P([[x - 4, y + 2], [x + 3, y - rd], [x + w - 3, y - rd], [x + w + 4, y + 2]], roof, o.rtex); quad(x + 2, y - rd - 2, w - 4, 3, tone(roof, 0.32)); if (rnd() < 0.3 && front) { quad(x + w / 2 - 7, y - rd * 0.75, 14, 10, wall); pane(x + w / 2 - 4, y - rd * 0.75 + 2, 8, 7, o); P([[x + w / 2 - 10, y - rd * 0.75 + 1], [x + w / 2, y - rd * 0.75 - 9], [x + w / 2 + 10, y - rd * 0.75 + 1]], roof, o.rtex); } smokeStack(x + int(6, w - 14), y - rd + 4, o); }
  else if (kind === 'saw') { const n = Math.round(w / 18); for (let i = 0; i < n; i++) { const a = x - 2 + i * (w + 4) / n, e = x - 2 + (i + 1) * (w + 4) / n; P([[a, y + 2], [a, y - rd], [e, y + 2]], roof, o.rtex); quad(a + 1, y - rd + 6, 3, rd - 8, '#9ad8cc'); } }
  else { quad(x - 2, y - rd, w + 4, rd + 3, tone(wall, -0.22), block); quad(x - 3, y - rd - 3, w + 6, 5, o.trim); quad(x - 3, y - 1, w + 6, 4, o.trim); if (rnd() < 0.45) { P([[x + 4, y - rd + 4], [x + w - 4, y - rd + 4], [x + w - 1, y - rd + 12], [x + 1, y - rd + 12]], roof, (i, j, c) => (Math.floor(i / 5) % 2 ? '#e8d0a8' : c)); } else { smokeStack(x + 5, y - rd + 8, o); smokeStack(x + w - 13, y - rd + 12, o); } }
  quad(x - 4, y + 1, w + 8, 3, tone(roof, -0.45));
}
function sideOn(cx, b, o, dir) { // end-on: a narrow gable end toward us, the ridge running away, and its door on the side that meets the street
  const w = int(22, 30), h = int(20, 27), x = Math.round(cx - w / 2), y = b - h, deep = int(20, 30), wall = pick(o.walls), roof = pick(o.roofs), peak = int(11, 15);
  under(x, w, b);
  const sx = dir < 0 ? x - 10 : x + w, sk = dir < 0 ? 6 : -6; // the strip of side wall we can just see
  P(dir < 0 ? [[sx, y - 8], [x, y], [x, b], [sx, b - 8]] : [[sx, y], [sx + 10, y - 8], [sx + 10, b - 8], [sx, b]], tone(wall, -0.24), o.wtex);
  doorway(sx + 2, b + (dir < 0 ? -6 : -1), 6, 16, o, sk); pane(sx + 3, y + (dir < 0 ? -3 : 1), 4, 7, o, sk * 0.6);
  quad(x, y, w, h, wall, o.wtex); if (o.beam) { quad(x, y, 3, h, o.beam); quad(x + w - 3, y, 3, h, o.beam); quad(x, y, w, 3, o.beam); }
  pane(x + w / 2 - 4, y + 8, 8, 10, o);
  if (o.roof === 'flat') { quad(x - 2, y - deep, w + 4, deep + 3, tone(wall, -0.2), block); quad(x - 3, y - deep - 3, w + 6, 5, o.trim); quad(x - 3, y - 1, w + 6, 4, o.trim); quad(x + 3, y - deep + 5, w - 6, 8, roof, (i, j, c) => (Math.floor(i / 5) % 2 ? '#e8d0a8' : c)); return; }
  P([[x, y + 1], [cx, y - peak], [x + w, y + 1]], wall, o.wtex); pane(cx - 3, y - peak * 0.45, 5, 5, o);
  const ex = dir < 0 ? 9 : 0, ex2 = dir < 0 ? 0 : 9;
  P([[x - 4 - ex, y + 2 - ex], [cx, y - peak - 2], [cx, y - peak - 2 - deep], [x - 4 - ex, y - deep - ex]], tone(roof, 0.16), o.rtex);
  P([[cx, y - peak - 2], [x + w + 4 + ex2, y + 2 - ex2], [x + w + 4 + ex2, y - deep - ex2], [cx, y - peak - 2 - deep]], tone(roof, -0.24), o.rtex);
  line(cx, y - peak - 3 - deep, cx, y - peak - 2, tone(roof, 0.45), 2); line(x - 4, y + 1, cx, y - peak - 3, '#2a1620', 2); line(cx, y - peak - 3, x + w + 4, y + 1, '#2a1620', 2);
  smokeStack(cx + 4, y - deep * 0.6, o);
}
function corner(cx, b, o, dir) { // corner-on: two walls show, at the slant of a slanted street
  const a = int(17, 25), c = int(17, 25), h = int(20, 28), x = Math.round(cx + (a - c) / 2), la = a * 0.5, ra = c * 0.5, wall = pick(o.walls), roof = pick(o.roofs), rh = int(12, 20);
  for (let j = 0; j < 7; j++) for (let i = -a; i < c; i++) if ((i + j) % 2 === 0) dot(x + i, b + j - Math.abs(i) * 0.5, '#140c14');
  const L = [x - a, b - la], F = [x, b], Rr = [x + c, b - ra], B = [x - a + c, b - la - ra], up = ([px, py], k = 0) => [px, py - h - k];
  P([L, F, up(F), up(L)], tone(wall, 0.05), o.wtex); P([F, Rr, up(Rr), up(F)], tone(wall, -0.24), o.wtex);
  if (o.beam) { line(x - 1, b - h, x - 1, b, o.beam, 3); line(L[0], L[1] - h / 2, x, b - h / 2, o.beam, 2); line(x, b - h / 2, Rr[0], Rr[1] - h / 2, o.beam, 2); }
  const lsk = Math.round(8 * 0.5), rsk = -lsk;
  if (dir < 0) { doorway(x - a * 0.62, b - la * 0.62, 8, 18, o, lsk); pane(x - a * 0.28, b - la * 0.28 - h + 6, 6, 8, o, 3); pane(x + c * 0.4, b - ra * 0.4 - h + 7, 7, 8, o, rsk); }
  else { doorway(x + c * 0.3, b - ra * 0.3, 8, 18, o, rsk); pane(x + c * 0.7, b - ra * 0.7 - h + 6, 6, 8, o, -3); pane(x - a * 0.65, b - la * 0.65 - h + 7, 7, 8, o, lsk); }
  const tL = up(L), tF = up(F), tR = up(Rr), tB = up(B);
  if (o.roof === 'flat') { P([tL, tF, tR, tB], tone(wall, -0.15), block); line(tL[0], tL[1], tF[0], tF[1], o.trim, 3); line(tF[0], tF[1], tR[0], tR[1], o.trim, 3); line(tL[0], tL[1], tB[0], tB[1], o.trim, 2); line(tB[0], tB[1], tR[0], tR[1], o.trim, 2); return; }
  const m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - rh];
  const g1 = m(tL, tF), g2 = m(tB, tR);
  P([[tL[0] - 3, tL[1]], [tB[0], tB[1] - 2], g2, g1], tone(roof, -0.1), o.rtex);
  P([g1, g2, [tR[0] + 4, tR[1] + 1], [tF[0], tF[1] + 3]], tone(roof, -0.22), o.rtex);
  P([[tL[0] - 3, tL[1] + 2], g1, [tF[0] + 1, tF[1] + 3]], tone(wall, 0.02), o.wtex);
  line(g1[0], g1[1], g2[0], g2[1], tone(roof, 0.45), 2); line(tL[0] - 3, tL[1] + 1, g1[0], g1[1], tone(roof, 0.25), 2); line(g1[0], g1[1], tF[0] + 1, tF[1] + 2, tone(roof, 0.1), 2);
  smokeStack(Math.round((g1[0] + g2[0]) / 2), Math.round((g1[1] + g2[1]) / 2) + 6, o);
}
const STYLE = [
  { walls: ['#8a4a3c', '#d0aa80', '#96563c', '#c29470'], roofs: ['#a83a38', '#86283e', '#b65a32', '#6e2a4a'], wtex: brick, rtex: shingle, beam: '#4a2a1e', trim: '#c0946a', door: '#5a3222', chim: 0.55, stack: '#7a4a44', roof: 'mix', awn: null },
  { walls: ['#b07c48', '#96683c', '#c29058', '#8a5c3c'], roofs: ['#3f7a74', '#4a6a86', '#5a7a4a', '#2f6460'], wtex: planks, rtex: shingle, beam: null, trim: '#d8c090', door: '#6a4024', chim: 0.25, stack: '#6a6468', roof: 'barn', awn: null },
  { walls: ['#8a4e3c', '#6e4a54', '#a86844', '#5a3e4c'], roofs: ['#c07048', '#8a3a44', '#a88058', '#6e4060'], wtex: block, rtex: shingle, beam: null, trim: '#d09868', door: '#3a1c18', chim: 0.6, stack: '#5a3a42', roof: 'flat', awn: ['#c23c46', '#d98a2c', '#2f8a80', '#7a4f98'] },
  { walls: ['#d8c8dc', '#c4b0d4', '#e4d4c8', '#b49cc4'], roofs: ['#5a3a8a', '#7a2c5a', '#3f4a8a', '#c8942c'], wtex: plaster, rtex: shingle, beam: null, trim: '#e8b23c', door: '#8a2440', chim: 0.15, stack: '#8a7a9c', roof: 'mix', awn: null },
];
// ================= four street plans that have nothing in common
const arc = (cx, cy, r, a0, a1, ky = 0.8) => Array.from({ length: 17 }, (_, i) => { const a = a0 + (a1 - a0) * i / 16; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r * ky]; });
const PLAN = [
  { // old town: a crooked tangle of lanes out of one little square
    st: [[9, [[200, 142], [176, 108], [190, 72], [150, 40], [158, -10]]], [8, [[200, 142], [246, 150], [268, 190], [330, 200], [410, 184]]], [8, [[200, 142], [168, 176], [176, 214], [138, 236], [150, 280]]],
      [5, [[176, 108], [120, 118], [96, 88], [44, 96], [-10, 70]]], [5, [[168, 176], [104, 170], [72, 208], [20, 196], [-10, 214]]], [5, [[246, 150], [262, 100], [318, 88], [330, 40], [382, -10]]], [5, [[268, 190], [248, 240], [280, 280]]], [5, [[318, 88], [372, 120], [410, 104]]], [5, [[96, 88], [88, 40], [56, -10]]]], square: [200, 142, 27] },
  { // workers quarter: towpaths beside a winding canal, and round mill yards with lanes wandering out of them
    st: [[7, [[-10, 100], [50, 108], [105, 188], [200, 232], [290, 184], [410, 196]]], [7, [[-10, 28], [90, 56], [150, 134], [214, 150], [282, 96], [410, 108]]],
      [5, [[300, 50], [262, 18], [200, -10]]], [5, [[300, 50], [282, 96]]], [5, [[300, 50], [352, 66], [410, 40]]], [5, [[220, 70], [150, 134]]], [5, [[220, 70], [262, 62], [300, 50]]], [5, [[220, 70], [180, 30], [120, -10]]],
      [5, [[78, 214], [105, 188]]], [5, [[78, 214], [30, 180], [-10, 188]]], [5, [[78, 214], [116, 252], [150, 280]]], [5, [[350, 108], [362, 192]]], [5, [[90, 56], [58, 108]]], [5, [[214, 150], [200, 232]]], [5, [[290, 184], [330, 240], [320, 280]]]],
    yards: [[300, 50, 27], [78, 214, 30], [222, 68, 19]], canal: [[-10, 62], [62, 84], [128, 166], [208, 192], [286, 140], [410, 154]] },  { // market: one huge curving bazaar, with a comb of thin alleys off it
    st: [[25, [[-10, 182], [80, 148], [200, 132], [300, 158], [410, 122]]], ...[[50, 162, 24], [128, 140, -30], [236, 134, 26], [332, 152, -20]].flatMap(([x, y, s]) => [[4, [[x, y], [x + s, y - 60], [x - s / 2, y - 120], [x, y - 170]]], [4, [[x + 34, y + 4], [x + 34 - s, y + 66], [x + 40 + s / 2, y + 150]]]]), [4, [[-10, 62], [110, 70], [200, 46], [320, 66], [410, 40]]], [4, [[-10, 244], [120, 232], [240, 250], [410, 224]]]], stalls: true },
  { // theatre quarter: a forecourt before the stage, one grand avenue, and crescents curving round them
    st: [[13, [[200, 180], [200, 290]]], [6, arc(200, 118, 118, 0.12, 1.36)], [6, arc(200, 118, 118, 1.78, 3.02)], [5, arc(200, 100, 190, 0.3, 1.45)], [5, arc(200, 100, 190, 1.7, 2.84)],
      [5, arc(-6, 66, 82, -0.5, 1.5)], [5, arc(406, 66, 82, 1.64, 3.64)], [5, [[134, 132], [84, 118], [40, 124], [-10, 150]]], [5, [[266, 132], [316, 118], [360, 124], [410, 150]]]], yards: [[200, 132, 68]], theatre: true },
];
[3, 0, 1, 1].forEach((n, i) => PLAN[i].st.forEach(s => { s[0] += n; })); PLAN[0].square[2] = 34; // (lanes wide enough to see between the roofs)

// ================= the public buildings a real city has: each its own shape, with a sign
let signs = [];
const flag = (x, y, c) => { line(x, y - 14, x, y, '#2a1820'); P([[x + 1, y - 14], [x + 12, y - 11], [x + 1, y - 7]], c); };
const winRow = (x, y, w, n, o, h = 10) => { for (let i = 0; i < n; i++) pane(Math.round(x + (i + 0.5) * w / n - 4), y, 8, h, o); };
const KIND = {
  hall(cx, b, o, roof) { const w = 86, x = cx - w / 2; under(x, w, b); quad(x, b - 34, w, 34, o.walls[1], o.wtex); winRow(x + 2, b - 28, 30, 2, o); winRow(x + w - 32, b - 28, 30, 2, o); doorway(cx - 8, b, 16, 22, o); P([[x - 5, b - 33], [x + 8, b - 52], [x + w - 8, b - 52], [x + w + 5, b - 33]], roof, shingle);
    quad(cx - 10, b - 78, 20, 36, o.walls[0], o.wtex); blob(cx, b - 68, 6, 6, '#f8ecd4'); line(cx, b - 68, cx, b - 72, '#2a1820'); line(cx, b - 68, cx + 3, b - 67, '#2a1820'); P([[cx - 14, b - 78], [cx, b - 98], [cx + 14, b - 78]], roof, shingle); flag(cx, b - 98, '#e8b23c'); },
  market(cx, b, o, roof) { const w = 92, x = cx - w / 2; under(x, w, b); quad(x, b - 28, w, 28, '#2a161e'); for (let i = 0; i < 6; i++) { const a = x + i * w / 6; quad(a, b - 28, 4, 28, o.trim, block); blob(a + w / 12 + 2, b - 6, 5, 4, pick(['#e8b23c', '#7aa85a', '#e0564f', '#c86aa0'])); blob(a + w / 12 - 3, b - 9, 4, 3, pick(['#e8b23c', '#7aa85a', '#e0564f'])); } quad(x + w - 3, b - 28, 4, 28, o.trim, block);
    P([[x - 6, b - 27], [x + 4, b - 46], [cx, b - 54], [x + w - 4, b - 46], [x + w + 6, b - 27]], roof, (i, j, c) => (Math.floor(i / 9) % 2 ? '#e8d8bc' : c)); glows.push([cx, b - 14, 36]); },
  library(cx, b, o, roof) { const w = 70, x = cx - w / 2; under(x, w, b); quad(x, b - 36, w, 36, '#d8ccc0', block); for (let i = 0; i < 5; i++) quad(x + 4 + i * 15, b - 32, 6, 30, '#f4ece0', (p, q, c) => (p % 2 ? tone(c, -0.16) : c)); doorway(cx - 6, b, 12, 22, o); quad(x - 4, b - 3, w + 8, 4, '#a89c90'); P([[x - 6, b - 35], [cx, b - 58], [x + w + 6, b - 35]], roof, shingle); quad(x - 6, b - 37, w + 12, 4, '#e8d8a8'); quad(cx - 8, b - 49, 16, 11, '#e8d8a8'); line(cx, b - 48, cx, b - 40, '#5a3a28'); quad(cx - 6, b - 47, 5, 7, '#8a2c3c'); quad(cx + 2, b - 47, 5, 7, '#2f6a7a'); },
  clinic(cx, b, o, roof) { const w = 62, x = cx - w / 2; under(x, w, b); quad(x, b - 38, w, 38, '#e8e0d8', plaster); winRow(x, b - 32, w, 3, o, 9); doorway(cx - 6, b, 12, 18, o); P([[x - 5, b - 37], [x + 6, b - 56], [x + w - 6, b - 56], [x + w + 5, b - 37]], '#4a8a7a', shingle); blob(cx, b - 46, 8, 8, '#f8f4ea'); rect(cx - 1, b - 51, 4, 11, '#c22e46'); rect(cx - 4, b - 48, 11, 4, '#c22e46'); },
  inn(cx, b, o, roof) { const w = 64, x = cx - w / 2; under(x, w, b); quad(x, b - 24, w, 24, o.walls[0], o.wtex); quad(x - 4, b - 46, w + 8, 23, o.walls[1], plaster); for (const i of [0, 21, 42, 63]) quad(x - 4 + i, b - 46, 3, 23, '#4a2a1e'); winRow(x, b - 41, w, 3, o, 11); doorway(x + 10, b, 14, 19, o); pane(x + 34, b - 17, 18, 10, o); P([[x - 9, b - 45], [x + 8, b - 68], [x + w - 8, b - 68], [x + w + 9, b - 45]], roof, shingle); line(x + w, b - 30, x + w + 12, b - 30, '#2a1820'); quad(x + w + 4, b - 28, 9, 10, '#e8b23c'); rect(x + w + 13, b - 26, 3, 5, '#e8b23c'); rect(x + w + 4, b - 30, 9, 3, '#fff4dc'); smokeStack(x + 10, b - 56, { ...o, chim: 1 }); },
  smithy(cx, b, o, roof) { const w = 64, x = cx - w / 2; under(x, w, b); quad(x, b - 30, w, 30, '#5a4a52', block); quad(x + 5, b - 24, 26, 24, '#1c0e14'); blob(x + 18, b - 8, 9, 9, '#ff7a2c', 0.2); blob(x + 18, b - 6, 5, 6, '#ffe06a', 0.25); glows.push([x + 18, b - 10, 30]); quad(x + 40, b - 10, 16, 5, '#3a3440'); quad(x + 45, b - 6, 6, 6, '#3a3440'); line(x + 46, b - 20, x + 54, b - 11, '#8a5a34', 2); quad(x + 41, b - 23, 9, 6, '#8a8898'); P([[x - 6, b - 29], [x + 6, b - 46], [x + w - 6, b - 46], [x + w + 6, b - 29]], '#4a3a48', shingle); quad(x + 38, b - 68, 12, 26, '#6a4a48', brick); for (let k = 0; k < 3; k++) blob(x + 48 + k * 6, b - 76 - k * 9, 5 + k, 4 + k, '#7a6678', 0.16); },
  bakery(cx, b, o, roof) { const w = 58, x = cx - w / 2; under(x, w, b); quad(x, b - 28, w, 28, o.walls[0], o.wtex); doorway(x + 6, b, 12, 19, o); quad(x + 23, b - 19, 30, 13, '#ffcf7a'); for (let i = 0; i < 4; i++) { blob(x + 28 + i * 7, b - 9, 3.5, 2.5, '#b8782c'); blob(x + 28 + i * 7, b - 15, 2.5, 2, '#d89c48'); } glows.push([x + 38, b - 12, 24]); P([[x + 20, b - 26], [x + 54, b - 26], [x + 58, b - 19], [x + 18, b - 19]], '#c23c46', (i, j, c) => (Math.floor(i / 6) % 2 ? '#f4e4c8' : c)); P([[x - 5, b - 27], [cx, b - 52], [x + w + 5, b - 27]], roof, shingle); blob(cx, b - 37, 8, 5, '#d89c48'); for (let i = -4; i <= 4; i += 4) line(cx + i - 1, b - 40, cx + i + 1, b - 35, '#8a5420'); },
  chapel(cx, b, o, roof) { const w = 52, x = cx - w / 2; under(x, w, b); quad(x, b - 40, w, 40, o.walls[1], block); P([[x - 5, b - 39], [cx, b - 66], [x + w + 5, b - 39]], roof, shingle); blob(cx, b - 40, 8, 8, '#3a2030'); blob(cx, b - 40, 6, 6, '#ffc457'); line(cx - 5, b - 40, cx + 5, b - 40, '#5a2c3a'); line(cx, b - 45, cx, b - 35, '#5a2c3a'); glows.push([cx, b - 40, 22]); doorway(cx - 8, b, 16, 24, o); quad(cx - 7, b - 86, 14, 28, o.walls[1], block); P([[cx - 11, b - 86], [cx, b - 112], [cx + 11, b - 86]], roof, shingle); blob(cx, b - 76, 3, 5, '#d9a93c'); line(cx, b - 120, cx, b - 112, '#e8b23c', 2); },
  school(cx, b, o, roof) { const w = 84, x = cx - w / 2; under(x, w, b); quad(x, b - 38, w, 38, o.walls[0], brick); winRow(x + 2, b - 32, 32, 3, o, 9); winRow(x + w - 34, b - 32, 32, 3, o, 9); doorway(cx - 7, b, 14, 22, o); P([[x - 5, b - 37], [x + 8, b - 55], [x + w - 8, b - 55], [x + w + 5, b - 37]], roof, shingle); quad(cx - 9, b - 68, 18, 20, o.walls[1], o.wtex); blob(cx, b - 58, 5, 6, '#d9a93c'); rect(cx - 6, b - 54, 13, 2, '#8a6a24'); P([[cx - 13, b - 68], [cx, b - 82], [cx + 13, b - 68]], roof, shingle); },
  observatory(cx, b, o, roof) { const w = 58, x = cx - w / 2; under(x, w, b); quad(x, b - 34, w, 34, '#8a80a8', block); winRow(x, b - 27, w, 3, o, 9); doorway(cx - 6, b, 12, 15, o); quad(x - 4, b - 38, w + 8, 6, '#d8c8e4'); blob(cx, b - 40, 24, 24, '#6a8ab0', 0, (i, j, c) => (j > b - 40 ? tone(c, -0.4) : (i - x) % 8 === 0 ? tone(c, -0.22) : c)); quad(x - 4, b - 41, w + 8, 4, '#e8b23c'); line(cx - 2, b - 50, cx + 24, b - 74, '#c8a040', 6); line(cx - 1, b - 51, cx + 22, b - 73, '#f0d880', 2); blob(cx + 26, b - 76, 4, 4, '#bfe8f4'); },
  bath(cx, b, o, roof) { const w = 70, x = cx - w / 2; under(x, w, b); quad(x, b - 26, w, 26, o.walls[0], block); for (let i = 0; i < 3; i++) { blob(x + 14 + i * 21, b - 14, 6, 8, '#2a1a30'); blob(x + 14 + i * 21, b - 13, 4, 6, '#8fd8e0'); } for (const [dx, r] of [[18, 15], [52, 15], [35, 21]]) blob(x + dx, b - 28, r, r * 0.8, roof, 0, (i, j, c) => (j > b - 28 ? tone(c, -0.35) : c)); quad(x - 3, b - 29, w + 6, 4, o.trim); for (let k = 0; k < 4; k++) blob(cx - 8 + k * 6, b - 52 - k * 9, 6 + k, 5 + k, '#d8d0e0', 0.2); },
  bank(cx, b, o, roof) { const w = 66, x = cx - w / 2; under(x, w, b); quad(x, b - 36, w, 36, '#b8a890', block); for (let i = 0; i < 4; i++) quad(x + 6 + i * 17, b - 32, 7, 30, '#e8dcc4', (p, q, c) => (p % 2 ? tone(c, -0.16) : c)); doorway(cx - 6, b, 12, 20, o); P([[x - 6, b - 35], [cx, b - 56], [x + w + 6, b - 35]], '#c8b498', plaster); line(x - 6, b - 36, cx, b - 57, roof, 3); line(cx, b - 57, x + w + 6, b - 36, roof, 3); blob(cx, b - 43, 7, 7, '#e8b23c'); blob(cx, b - 43, 4, 4, '#fff0a8'); },
  park(cx, b) { const w = 80, x = cx - w / 2; quad(x, b - 40, w, 40, '#3f6a3a', (i, j, c) => ((i * 7 + j * 3) % 11 === 0 ? tone(c, 0.2) : (i + j * 5) % 13 === 0 ? tone(c, -0.2) : c)); for (let i = x; i < x + w; i += 6) { rect(i, b - 4, 2, 7, '#8a7a70'); rect(i, b - 44, 2, 7, '#8a7a70'); } blob(cx, b - 18, 13, 7, '#c8b8d8'); blob(cx, b - 19, 10, 5, '#4aa8c8'); line(cx, b - 30, cx, b - 20, '#bfe8f4', 2); for (const [dx, dy] of [[12, 26], [68, 28], [16, 6], [66, 6]]) { rect(x + dx - 1, b - dy - 4, 3, 9, '#5d3a26'); blob(x + dx, b - dy - 9, 9, 9, pick(['#4a8a42', '#6a9a3c', '#c8783c']), 0.14); } },
  grave(cx, b) { const w = 62, x = cx - w / 2; quad(x, b - 36, w, 36, '#3c3444', (i, j, c) => ((i * 5 + j * 7) % 13 === 0 ? tone(c, 0.15) : c)); for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { const gx = x + 6 + i * 12, gy = b - 28 + j * 11; quad(gx, gy - 5, 6, 8, '#a8a0b0'); blob(gx + 3, gy - 5, 3, 3, '#a8a0b0'); } for (let i = x; i < x + w; i += 5) rect(i, b - 3, 1, 7, '#1c1420'); },
};
// what each district has, where it would like to stand, and what its sign says
const PLACES_IN = [
  [['hall', 70, 70, 'TOWN HALL'], ['inn', 330, 80, 'THE HANGING INN'], ['bakery', 64, 232, 'BAKERY'], ['chapel', 344, 236, 'CHAPEL'], ['clinic', 250, 232, 'HEALER'], ['market', 120, 150, 'MARKET HALL'], ['school', 270, 70, 'SCHOOL']],
  [['smithy', 62, 250, 'SMITHY'], ['market', 330, 250, 'TIMBER MARKET'], ['hall', 120, 80, 'GUILD HALL'], ['observatory', 340, 90, 'SURVEY TOWER'], ['bakery', 240, 74, 'BAKERY'], ['inn', 210, 262, 'MILL TAVERN'], ['library', 60, 150, 'WORKSHOP SCHOOL']],
  [['smithy', 70, 84, 'FORGE'], ['bath', 320, 84, 'BATHHOUSE'], ['bank', 160, 80, 'COIN HOUSE'], ['inn', 340, 242, 'EMBER INN'], ['market', 80, 244, 'SPICE HALL'], ['clinic', 240, 74, 'APOTHECARY'], ['grave', 210, 252, 'ASH GARDEN']],
  [['library', 62, 124, 'LIBRARY'], ['observatory', 336, 130, 'OBSERVATORY'], ['bank', 70, 244, 'TICKET HOUSE'], ['chapel', 330, 246, 'CHAPEL OF MASKS'], ['school', 130, 190, 'PUPPET SCHOOL'], ['park', 262, 196, 'GARDENS'], ['bath', 200, 260, 'BATHS']],
];
const SIZE = { hall: [90, 62], market: [100, 44], library: [76, 46], clinic: [66, 46], inn: [72, 52], smithy: [70, 44], bakery: [62, 40], chapel: [54, 60], school: [88, 54], observatory: [62, 52], bath: [72, 40], bank: [70, 44], park: [82, 42], grave: [64, 38] };

// curves through the same points, instead of straight runs between them
const mix = (a, b, k) => { const u = hex(a), v = hex(b); return '#' + u.map((q, j) => Math.round(q + (v[j] - q) * k).toString(16).padStart(2, '0')).join(''); };
const hash2 = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x, y, c) => { const i = Math.floor(x / c), j = Math.floor(y / c), f = x / c - i, g = y / c - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash2(i, j) * (1 - u) + hash2(i + 1, j) * u) * (1 - v) + (hash2(i, j + 1) * (1 - u) + hash2(i + 1, j + 1) * u) * v; };
// rounded stones of uneven size: which stone a dot belongs to, and whether it is on the seam between two
const stone = (x, y) => { const c = 8, i = Math.floor(x / c), j = Math.floor(y / c); let a = 1e9, b = 1e9, id = 0; for (let q = j - 1; q <= j + 1; q++) for (let p = i - 1; p <= i + 1; p++) { const d = Math.hypot(x - (p + hash2(p, q)) * c, (y - (q + hash2(q, p + 7)) * c) * 1.2); if (d < a) { b = a; a = d; id = hash2(p + 3, q + 9); } else if (d < b) b = d; } return [id, b - a < 0.9]; };
for (const p of PLAN) { p.st = p.st.map(([w, l]) => [w, smooth(l, 4)]); if (p.canal) p.canal = smooth(p.canal, 6); }
STYLE[3].roofs = ['#2c6480', '#24486c', '#357a74', '#c4942e']; STYLE[3].walls = ['#cfc0a8', '#b8a890', '#dccdb0'];
function scene(d, i) {
  out.fill(null); glows = []; signs = []; seed = 311 + i * 997;
  const plan = PLAN[i], o = STYLE[i], [base, cob, hi] = d.ground;
  const gap = (x, y) => Math.min(...plan.st.map(([w, l]) => near([l], x, y) - w), plan.yards ? Math.min(...plan.yards.map(([a, b, r]) => Math.hypot(x - a, (y - b) * 1.3) - r)) : plan.square ? Math.hypot(x - plan.square[0], (y - plan.square[1]) * 1.3) - plan.square[2] : 1e9);
  const way = mix(d.road, d.ground[1], 0.34);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const [id, seam] = stone(x, y), patch = vnoise(x, y, 26) - 0.5;
    const soil = tone(seam ? mix(cob, base, 0.55) : id > 0.75 ? mix(cob, hi, 0.6) : id < 0.2 ? mix(cob, base, 0.25) : cob, patch * 0.22);
    const g = gap(x, y) + (vnoise(x + 91, y + 17, 9) - 0.5) * 9 + (hash2(x, y) - 0.5) * 2.5;
    if (g >= 7) { dot(x, y, soil); continue; }
    const worn = vnoise(x + 40, y + 70, 17) - 0.5;
    const walk = tone(seam ? mix(way, base, 0.22) : id > 0.72 ? tone(way, 0.07) : id < 0.25 ? tone(way, -0.07) : way, worn * 0.26 + (g < -7 ? 0.04 : 0));
    const k = Math.max(0, Math.min(1, (g + 2) / 9));
    dot(x, y, k <= 0 ? walk : mix(walk, soil, Math.round(k * 4) / 4));
    if (g > 0 && g < 5 && hash2(y, x) > 0.975) { dot(x, y, '#6a7a44'); dot(x, y - 1, '#8a9a52'); }
  }
  if (plan.canal) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = near([plan.canal], x, y); if (c < 14) dot(x, y, c > 10 ? '#5a4030' : (x + y * 3 + Math.floor(Math.sin((x + y * 9) / 9) * 6)) % 23 < 3 ? '#8fd8d0' : '#2f7e8c'); }
    for (const [x, y] of [[73, 82], [207, 192], [356, 150]]) P([[x - 9, y - 22], [x + 9, y - 22], [x + 9, y + 22], [x - 9, y + 22]], '#a57a48', (p, q, c) => ((p * 2 + q) % 9 < 2 ? tone(c, -0.35) : c)); }
  const clearOfCanal = (x, y, m) => !plan.canal || near([plan.canal], x, y) > m;
  for (let y = 6; y < H + 14; y += 9) for (let x = -6 + (y % 2) * 6; x < W + 8; x += 12) {
    const px = x + int(-2, 2), py = y + int(-1, 1), w = int(13, 19), h = int(10, 13);
    if (![[-7, -7], [7, -7], [0, -3], [-7, 2], [7, 2], [0, -13]].every(([a, b]) => gap(px + a, py + b) > 0) || !clearOfCanal(px, py - 6, 23)) continue;
    const roof = tone(pick(o.roofs), -0.22), wall = tone(pick(o.walls), -0.3), x0 = px - w / 2;
    quad(x0, py - 5, w, 7, wall); if (rnd() < 0.45) { rect(x0 + int(2, w - 5), py - 3, 3, 3, '#ffb84a'); }
    const k = rnd(); if (k < 0.4) P([[x0 - 2, py - 4], [px, py - 4 - h], [x0 + w + 2, py - 4]], roof, shingle); else if (k < 0.75) { P([[x0 - 2, py - 4], [x0 + 2, py - 4 - h], [x0 + w - 2, py - 4 - h], [x0 + w + 2, py - 4]], roof, shingle); } else { quad(x0 - 1, py - 4 - h, w + 2, h, tone(wall, 0.1), block); quad(x0 - 1, py - 5 - h, w + 2, 3, tone(o.trim, -0.3)); if (rnd() < 0.5) blob(px, py - 4 - h / 2, 4, 3, roof); }
  }
  // build: first a row facing every street, then whatever else will fit behind
  const taken = [], list = [];
  const free = (x, y) => { const b = [x - 15, x + 15, y - 16, y];
    if (taken.some(t => b[0] < t[1] && b[1] > t[0] && b[2] < t[3] && b[3] > t[2])) return false;
    for (const px of [x - 15, x, x + 15]) for (const py of [y - 32, y - 22, y - 12, y - 2]) if (gap(px, py) < 0) return false;
    if (plan.canal && near([plan.canal], x, y - 14) < 29) return false;
    if (plan.theatre && Math.abs(x - 200) < 118 && y < 106) return false;
    taken.push(b); return true; };
  const lands = [];
  for (const [kind, px, py, name] of PLACES_IN[i]) { const [w, h] = SIZE[kind]; let done = false;
    for (let r = 0; r < 90 && !done; r += 4) for (let a = 0; a < 6.28 && !done; a += r ? 0.35 : 7) { const x = Math.round(px + Math.cos(a) * r), y = Math.round(py + Math.sin(a) * r), box = [x - w / 2 - 1, x + w / 2 + 1, y - h, y];
      if (box[0] < 2 || box[1] > W - 2 || y > H - 8 || y - h < (i === 3 && Math.abs(x - 200) < 150 ? 104 : 22)) continue;
      if (taken.some(q => box[0] < q[1] && box[1] > q[0] && box[2] < q[3] && box[3] > q[2])) continue;
      let ok = true; for (let qx = -w / 2 + 6; qx <= w / 2 - 6 && ok; qx += 10) for (let qy = -h + 12; qy <= -2 && ok; qy += 9) if (gap(x + qx, y + qy) < -4 || !clearOfCanal(x + qx, y + qy, 17)) ok = false;
      if (ok) { taken.push(box); lands.push([kind, x, y, name]); done = true; } } }
  const place = (x, y) => { if (y < -4 || y > H + 46 || x < -20 || x > W + 20 || !free(x, y)) return;
    let best = [1e9, 0, 1]; for (let a = 0; a < 6.28; a += 0.26) for (let r = 12; r < 80; r += 4) if (gap(x + Math.cos(a) * r, y - 14 + Math.sin(a) * r) < 0) { if (r < best[0]) best = [r, Math.cos(a), Math.sin(a)]; break; }
    list.push([x, y, best[1], best[2]]); };
  for (const [w, l] of plan.st) for (let s = 1; s < l.length; s++) { const [ax, ay] = l[s - 1], [bx, by] = l[s], len = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / len, ny = (bx - ax) / len;
    for (let t = 4; t < len; t += 7) for (const side of [-1, 1]) for (const off of [19, 24, 31, 40]) place(Math.round(ax + (bx - ax) * t / len + nx * side * (w + off)), Math.round(ay + (by - ay) * t / len + ny * side * (w + off) + 14)); }
  for (let y = 4; y < H + 44; y += 4) for (let x = -14; x < W + 14; x += 5) place(x + int(-2, 2), y + int(-1, 1));
  const things = list.map(([x, y, nx, ny]) => [y, () => { if (ny > 0.82) faceOn(x, y, o, true); else if (ny < -0.82) faceOn(x, y, o, false); else if (Math.abs(nx) > 0.86) sideOn(x, y, o, nx < 0 ? -1 : 1); else corner(x, y, o, nx < 0 ? -1 : 1); }]);
  lands.forEach(([kind, x, y, name], n) => { things.push([y, () => KIND[kind](x, y, o, o.roofs[(n + 1) % o.roofs.length])]); signs.push([x, y + 2, name]); });
  if (i === 3) things.push([1, () => { for (let k = 0; k < 4; k++) quad(150 - k * 6, 82 + k * 4, 100 + k * 12, 4, k % 2 ? '#a89c88' : '#d8ccb4', block);
      quad(191, 98, 18, 180, '#9c2438', cloth); quad(191, 98, 2, 180, '#e8b23c'); quad(207, 98, 2, 180, '#e8b23c');
      for (const s of [-1, 1]) { blob(200 + s * 40, 148, 17, 10, '#d8ccb4'); blob(200 + s * 40, 147, 13, 7, '#3a8ab0'); line(200 + s * 40, 134, 200 + s * 40, 146, '#bfe8f4', 2); }
      for (const y of [104, 172, 206, 240]) for (const s of [-1, 1]) lamp_(200 + s * 17, y, '#ffe09a'); }]);
  // what each place keeps in its streets
  if (i === 0) { things.push([120, () => { hang(120, 84, 232, 92, 'lamp'); hang(150, 170, 250, 120, 'lamp'); hang(60, 120, 150, 176, 'lamp'); }]); things.push([146, () => { quad(188, 130, 26, 12, '#8a7a70', block); blob(201, 130, 13, 5, '#4aa8c8'); }]); }
  if (i === 1) { for (const [x, y, r] of plan.yards) { things.push([y - 2, () => { const pts = []; for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283, q = k % 2 ? r * 0.45 : r * 0.45 + 4; pts.push([x + Math.cos(a) * q, y - 9 + Math.sin(a) * q]); } P(pts, '#b8c0cc'); blob(x, y - 9, 4, 4, '#4a3840'); }]); things.push([y + r * 0.6, () => logpile(x - 17, Math.round(y + r * 0.6))]); } }
  if (plan.stalls) for (const [x, y, c] of [[52, 168, '#c23c46'], [112, 142, '#2f8a80'], [146, 166, '#d98a2c'], [224, 128, '#7a4f98'], [262, 172, '#c23c46'], [344, 138, '#2f8a80']]) things.push([y, () => stall(x, y, c)]);
  for (const [w, l] of plan.st) if (w > 8) for (let s = 1; s < l.length; s += (l.length > 6 ? 4 : 1)) { const [x, y] = l[s]; things.push([y + 4, () => lamp_(Math.round(x + w - 4), Math.round(y + 4), d.lamp)]); }
  d.folk.forEach(([fn, x, y]) => things.push([y, () => fn(x, y)]));
  things.sort((a, b) => a[0] - b[0]).forEach(t => t[1]());
  if (plan.theatre) theatre();
  return glows.filter(([x, y]) => x >= 0 && x < W && y >= 0 && y < H && out[(y | 0) * W + (x | 0)] && /^#(f|e|d9|ff)/.test(out[(y | 0) * W + (x | 0)]));
}
function stall(x, b, col) { for (const s of [-18, 16]) quad(x + s, b - 24, 3, 24, '#3a2420'); quad(x - 20, b - 12, 40, 10, '#8a5034', planks); P([[x - 24, b - 24], [x - 16, b - 36], [x + 16, b - 36], [x + 24, b - 24]], col, (i, j, c) => (Math.floor(i / 6) % 2 ? '#eadcc0' : c)); for (let i = 0; i < 5; i++) blob(x - 14 + i * 7, b - 14, 3, 3, ['#e8b23c', '#4f9a8e', '#c86aa0', '#e0564f'][i % 4]); }
function theatre() {
  const c = 200; quad(c - 92, 26, 184, 50, '#d8c8e4', plaster); quad(c - 98, 74, 196, 7, '#8a7a9c', block); quad(c - 40, 40, 80, 34, '#1c0e1c');
  P([[c - 40, 40], [c - 2, 40], [c - 26, 62], [c - 32, 74], [c - 40, 74]], '#b8324a', cloth); P([[c + 40, 40], [c + 2, 40], [c + 26, 62], [c + 32, 74], [c + 40, 74]], '#b8324a', cloth); glows.push([c, 58, 42]);
  for (const k of [-84, -68, -52, 52, 68, 84]) { quad(c + k - 3, 34, 7, 40, '#f4eaf8', (p, q, col) => (p % 2 ? tone(col, -0.16) : col)); quad(c + k - 5, 30, 11, 4, '#e8b23c'); }
  P([[c - 102, 28], [c, -6], [c + 102, 28]], '#5a3a8a', shingle); line(c - 102, 27, c, -7, '#e8b23c', 3); line(c, -7, c + 102, 27, '#e8b23c', 3); quad(c - 102, 26, 204, 5, '#e8b23c');
  blob(c, 14, 11, 12, '#f8ecd4'); rect(c - 7, 9, 5, 6, '#2a1830'); rect(c + 3, 9, 5, 6, '#2a1830'); line(c - 6, 20, c, 23, '#8a2c3c', 2); line(c, 23, c + 7, 20, '#8a2c3c', 2);
}
const bossFig = (x, y) => { P([[x - 13, y - 32], [x + 13, y - 32], [x + 22, y], [x + 9, y - 4], [x, y + 2], [x - 9, y - 4], [x - 22, y]], '#2e2038', weave); P([[x - 5, y - 32], [x + 5, y - 32], [x + 3, y - 6], [x - 3, y - 6]], '#e8b23c', cloth); for (const s of [-1, 1]) { limb(x + s * 12, y - 28, x + s * 27, y - 36, '#2e2038', 5); blob(x + s * 30, y - 38, 3, 3, '#f1e4c8'); line(x + s * 30 - 9, y - 41, x + s * 30 + 9, y - 43, '#8a5a38', 2); } blob(x, y - 41, 9, 10, '#f1e4c8'); button(x - 3, y - 42, 2); button(x + 4, y - 43, 2); rect(x - 13, y - 52, 27, 3, '#1c1426'); quad(x - 8, y - 67, 17, 15, '#1c1426'); rect(x - 7, y - 55, 15, 2, '#b8324a'); };
const D = [
  { name: '1  LANTERN ROW', what: 'a crooked tangle of lanes round one little square', col: '#ff8a70', ground: ['#1c1016', '#38242a', '#46303a'], road: '#d8b890', lamp: '#ffbc55', folk: [[traveller, 206, 170], [marionette, 178, 140], [sock, 236, 154]] },
  { name: '2  SAWDUST YARD', what: 'a winding canal and round mill yards', col: '#8fd8c0', ground: ['#4a3420', '#8a6a44', '#a2825a'], road: '#e0c890', lamp: '#ffd27a', folk: [[traveller, 170, 62], [longmask, 134, 190], [marionette, 250, 176]] },
  { name: '3  CINDER MARKET', what: 'one huge curving bazaar with alleys combed off it', col: '#ffa04a', ground: ['#140a10', '#2e1c26', '#3c2630'], road: '#c89078', lamp: '#ff8a3c', folk: [[traveller, 186, 152], [sock, 82, 170], [longmask, 300, 180], [marionette, 210, 150]] },
  { name: '4  THE THEATRE QUARTER', what: 'one grand avenue, a forecourt, and curving terraces', col: '#9ac8ff', ground: ['#0c1422', '#1e2e46', '#283a56'], road: '#d8c49a', lamp: '#ffe09a', folk: [[traveller, 200, 214], [bossFig, 200, 132], [marionette, 152, 124], [longmask, 250, 122]] },
];
// ================= the map: four cities, each its own outline and street plan, touching only at their gates
function map() {
  S.save(); S.scale(1.249, 1.249); seed = 5;
  for (let k = 0; k < 900; k++) R(rnd() * 1928, rnd() * 1150, 3, 3, pick(['#1a1422', '#1a1422', '#231b30', '#3a2e48']));
  const ring = (cx, cy, r, ky = 0.9) => arc(cx, cy, r, 0, 6.283, ky);
  const C = [
    { shape: [[640, 230], [600, 330], [660, 450], [610, 560], [520, 700], [560, 860], [500, 960], [300, 930], [190, 970], [60, 840], [130, 720], [40, 560], [90, 360], [220, 280], [360, 310], [470, 200]],
      main: [[[630, 390], [520, 440], [440, 530], [330, 560], [230, 500], [65, 460]], [[330, 560], [360, 660], [300, 750], [340, 930]], [[330, 560], [220, 660], [110, 700]], [[440, 530], [470, 640], [430, 780], [480, 900]], [[330, 560], [320, 430], [390, 310]]], lanes: 'tangle' },
    { shape: [[640, 230], [800, 120], [1000, 150], [1090, 90], [1290, 140], [1340, 300], [1280, 420], [1320, 580], [1150, 620], [950, 560], [800, 600], [610, 560], [660, 450], [600, 330]],
      main: [[[630, 390], [760, 350], [860, 420], [990, 450], [1050, 590]], [[860, 420], [900, 300], [1100, 260], [1250, 200]]], river: [[610, 240], [760, 270], [860, 200], [1010, 340], [1180, 380], [1340, 330]], lanes: 'yards' },
    { shape: [[610, 560], [800, 600], [950, 560], [1150, 620], [1320, 580], [1480, 660], [1640, 640], [1860, 700], [1890, 850], [1700, 900], [1620, 1040], [1380, 990], [1180, 1080], [960, 1000], [760, 1060], [620, 940], [500, 960], [560, 860], [520, 700]],
      main: [[[1050, 590], [1010, 760], [1120, 850], [1330, 790], [1480, 830], [1580, 760], [1560, 650]], [[1010, 760], [780, 850], [620, 800]], [[1330, 790], [1400, 920]]], lanes: 'comb' },
    { shape: [[1290, 140], [1470, 110], [1600, 50], [1780, 120], [1890, 280], [1820, 430], [1900, 580], [1860, 700], [1640, 640], [1480, 660], [1320, 580], [1280, 420], [1340, 300]],
      main: [[[1560, 650], [1590, 470]]], lanes: 'rings' },
  ];
  C.forEach(c => { S.save(); S.translate(0, 10); poly2(c.shape, '#060408'); S.restore(); });  C.forEach((c, k) => {
    const d = D[k], o = STYLE[k], floor = d.ground[1], wall = ['#8a6a58', '#a08058', '#6a4450', '#d9a93c'][k];
    poly2(c.shape, floor);
    S.save(); S.beginPath(); c.shape.forEach(([x, y], i) => S[i ? 'lineTo' : 'moveTo'](x, y)); S.closePath(); S.clip();
    const xs = c.shape.map(p => p[0]), ys = c.shape.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), lanes = [];
    if (c.lanes === 'tangle') { for (const l of c.main) for (let s = 1; s < l.length; s++) for (const t of [0.3, 0.75]) for (const side of [-1, 1]) { let x = l[s - 1][0] + (l[s][0] - l[s - 1][0]) * t, y = l[s - 1][1] + (l[s][1] - l[s - 1][1]) * t, a = Math.atan2(l[s][1] - l[s - 1][1], l[s][0] - l[s - 1][0]) + side * 1.57; const al = [[x, y]]; for (let n = 0; n < 5; n++) { a += (rnd() - 0.5) * 1.8; x += Math.cos(a) * 36; y += Math.sin(a) * 36; al.push([x, y]); } lanes.push(al); } }
    else if (c.lanes === 'yards') { for (const [a, b] of [[760, 210], [1130, 250], [880, 490], [1200, 500], [720, 460]]) { lanes.push(ring(a, b, 42)); lanes.push(ring(a, b, 86)); for (let n = 0; n < 5; n++) { const q = n / 5 * 6.283 + a; lanes.push([[a, b], [a + Math.cos(q) * 70, b + Math.sin(q) * 70], [a + Math.cos(q + 0.5) * 150, b + Math.sin(q + 0.5) * 140]]); } } }
    else if (c.lanes === 'comb') { for (const l of c.main) for (let s = 1; s < l.length; s++) { const [ax, ay] = l[s - 1], [bx, by] = l[s], len = Math.hypot(bx - ax, by - ay); for (let t = 20; t < len; t += 44) { const x = ax + (bx - ax) * t / len, y = ay + (by - ay) * t / len, nx = -(by - ay) / len, ny = (bx - ax) / len; lanes.push([[x - nx * 170, y - ny * 170], [x - nx * 80 + 8, y - ny * 80], [x, y], [x + nx * 80 - 8, y + ny * 80], [x + nx * 170, y + ny * 170]]); } } }
    else { for (const r of [115, 180, 250, 320]) { lanes.push(arc(1600, 330, r, 0.15, 1.35, 0.9)); lanes.push(arc(1600, 330, r, 1.8, 3.0, 0.9)); } for (const s of [-1, 1]) for (const r of [90, 150]) lanes.push(arc(1600 + s * 260, 240, r, s > 0 ? 1.9 : -1.1, s > 0 ? 4.2 : 1.2, 0.9)); lanes.push([[1600, 450], [1600, 640]]); for (let n = 0; n < 10; n++) { const a = n / 10 * 6.283 + 0.3;  } }
    lanes.forEach((l, n) => { lanes[n] = smooth(l, 3); }); c.main = c.main.map(l => smooth(l, 5)); if (c.river) c.river = smooth(c.river, 5);
    for (const l of lanes) { stroke(l, k === 3 ? 10 : 8, mix(d.road, d.ground[1], 0.72)); stroke(l, k === 3 ? 6 : 4, mix(d.road, d.ground[1], 0.5)); }
    if (c.river) { stroke(c.river, 34, '#4a3424'); stroke(c.river, 24, '#2f7e8c'); stroke(c.river, 4, '#8fd8d0'); }
    for (const l of c.main) stroke(l, k === 2 ? 40 : 24, mix(d.road, d.ground[1], 0.75));
    for (const l of c.main) stroke(l, k === 2 ? 30 : 17, mix(d.road, d.ground[1], 0.5));
    for (const l of c.main) stroke(l, k === 2 ? 18 : 9, mix(d.road, d.ground[1], 0.34));
    const all = [...lanes, ...c.main], spots = [];
    for (let y = y0 + 8; y < y1; y += 17) for (let x = x0 + int(0, 8); x < x1; x += 14) {
      const mx = x + int(-2, 2), my = y + int(-2, 2);
      if (!inside(c.shape, mx - 20, my) || !inside(c.shape, mx + 20, my) || !inside(c.shape, mx, my - 20) || !inside(c.shape, mx, my + 16) || near(c.main, mx, my) < (k === 2 ? 34 : 26) || near(lanes, mx, my) < 9 || spots.some(([a, b]) => Math.abs(a - mx) < 32 && Math.abs(b - my) < 27)) continue;
      if ((c.river && near([c.river], mx, my) < 23) || (k === 3 && Math.hypot(mx - 1600, my - 360) < 108)) continue; spots.push([mx, my]);
      // upright houses a good size: shadow, wall with door and windows, pitched roof
      const w = int(28, 34), hh = int(11, 14), rh = int(12, 16), roof = pick(o.roofs), wall = pick(o.walls), bx = mx - w / 2, by = my + 2;
      R(bx + 3, by + 4, w, hh, '#120a12'); R(bx - 2, by - 2, w + 4, hh + 4, '#241218'); R(bx, by, w, hh, wall);
      R(mx - 3, by + hh - 8, 6, 8, o.door); for (const s of [-1, 1]) R(mx + s * w * 0.3 - 2, by + 3, 5, 5, rnd() < 0.7 ? '#ffc457' : '#3a2c48');
      poly2([[bx - 6, by + 2], [bx + 4, by - rh - 2], [bx + w - 4, by - rh - 2], [bx + w + 6, by + 2]], '#241218');
      poly2([[bx - 3, by], [bx + 5, by - rh], [bx + w - 5, by - rh], [bx + w + 3, by]], roof); R(bx + 5, by - rh, w - 10, 3, tone(roof, 0.35)); R(bx - 1, by - 3, w + 2, 3, tone(roof, -0.3)); }
    if (k === 3) { const cx = 1600, cy = 360; R(cx - 70, cy - 14, 140, 62, '#d8c8e4'); for (let i = -64; i <= 58; i += 20) R(cx + i, cy - 12, 7, 58, '#f4eaf8'); R(cx - 24, cy + 8, 48, 40, '#1c1020'); poly2([[cx - 24, cy + 8], [cx - 2, cy + 8], [cx - 18, cy + 48], [cx - 24, cy + 48]], '#c22e46'); poly2([[cx + 24, cy + 8], [cx + 2, cy + 8], [cx + 18, cy + 48], [cx + 24, cy + 48]], '#c22e46'); poly2([[cx - 84, cy - 14], [cx, cy - 70], [cx + 84, cy - 14]], '#e8b23c'); poly2([[cx - 68, cy - 19], [cx, cy - 62], [cx + 68, cy - 19]], '#6a46a0'); S.beginPath(); S.arc(cx, cy - 35, 13, 0, 7); S.fillStyle = '#f8ecd4'; S.fill(); R(cx - 7, cy - 41, 5, 7, '#2a1830'); R(cx + 3, cy - 41, 5, 7, '#2a1830'); }
    S.restore();
  });
  C.forEach(c => { stroke(c.shape, 30, '#160e14', true); stroke(c.shape, 20, '#8c7466', true); S.setLineDash([8, 9]); stroke(c.shape, 27, '#8c7466', true); S.setLineDash([]); stroke(c.shape, 3, '#c4ac98', true); });
  C.forEach(c => c.shape.forEach(([x, y]) => { R(x - 14, y - 21, 28, 36, '#160e14'); R(x - 11, y - 17, 22, 29, '#a08878'); R(x - 11, y - 17, 22, 5, '#c4ac98'); poly2([[x - 16, y - 19], [x, y - 40], [x + 16, y - 19]], '#8a3a40'); R(x - 3, y - 7, 6, 9, '#ffc457'); }));
  const gate = (x, y, n) => { for (const s of [-1, 1]) { R(x + s * 44 - 20, y - 68, 40, 112, '#160e14'); R(x + s * 44 - 15, y - 62, 30, 101, '#a08878'); R(x + s * 44 - 15, y - 62, 30, 8, '#c4ac98'); poly2([[x + s * 44 - 24, y - 64], [x + s * 44, y - 102], [x + s * 44 + 24, y - 64]], '#a8433f'); R(x + s * 44 - 4, y - 34, 8, 13, '#ffc457'); }
    R(x - 30, y - 46, 60, 90, '#160e14'); R(x - 27, y - 42, 54, 82, '#d9a93c'); R(x - 22, y - 32, 44, 72, '#6b4028'); R(x - 1, y - 32, 3, 72, '#2a1620'); for (const j of [-18, 14]) R(x - 22, y + j, 44, 6, '#565264'); S.beginPath(); S.arc(x, y - 48, 13, 0, 7); S.fillStyle = '#f8ecd4'; S.fill(); R(x - 7, y - 53, 4, 6, '#2a1830'); R(x + 3, y - 53, 4, 6, '#2a1830'); T(n, x, y + 68, 24, '#ffd86a'); };
  gate(630, 390, 'GATE 1'); gate(1050, 590, 'GATE 2'); gate(1560, 650, 'GATE 3'); gate(65, 460, 'WAY IN');  [['1  LANTERN ROW', 300, 250], ['2  SAWDUST YARD', 880, 60], ['3  CINDER MARKET', 1230, 1125], ['4  THE THEATRE QUARTER', 1630, 70]].forEach(([n, x, y], k) => T(n, x, y, 32, D[k].col));
  S.restore();
}
// ================= chunky views: fewer, much bigger buildings, placed by hand
STYLE[3].roofs = ['#6a2a8a', '#a81e38', '#4a2478', '#8a1a4a']; STYLE[3].walls = ['#e4d0dc', '#cdb4d0', '#ecdcd0'];
Object.assign(D[3], { col: '#e0a0ff', ground: ['#1a0c28', '#3c2058', '#4c2c6c'], road: '#c02840', what: 'a royal court: one red carpet up to the grand theatre' });
D[3].what = 'royal purple homes along winding red streets';
D[2].what = 'a market square with stalls between great halls';
// draw anything bigger than it was made, about the spot it stands on
const grown = (x, y, k, fn) => { K = k; AX = x; AY = y; const n = glows.length; fn(); for (let j = n; j < glows.length; j++) { const g = glows[j]; g[0] = x + (g[0] - x) * k; g[1] = y + (g[1] - y) * k; g[2] *= k; } K = 1; };
let used = [];
const house2 = (o, x, y, way = 'front') => used.push([x - 30, x + 30, y - 68, y]) && [y, () => grown(x, y, 1.55, () => o === STYLE[3] ? royal(x, y, o) : way === 'side' ? sideOn(x, y, o, -1) : way === 'right' ? sideOn(x, y, o, 1) : way === 'corner' ? corner(x, y, o, x < 120 ? -1 : 1) : faceOn(x, y, o, way === 'front'))];
const hallAt = (o, kind, x, y, name, k = 1.25) => used.push([x - SIZE[kind][0] * k / 2, x + SIZE[kind][0] * k / 2, y - SIZE[kind][1] * k, y]) && [y, () => { grown(x, y, k, () => KIND[kind](x, y, o, o.roofs[0])); signs.push([x, Math.min(y + 1, 156), name]); }];
const VIEW = [
  { ways: [[13, [[-14, 100], [44, 84], [104, 102], [168, 82], [254, 98]]], [9, [[78, -10], [72, 40], [88, 92]]], [9, [[166, 86], [150, 128], [156, 176]]]],
    put: o => [house2(o, 34, 62), hallAt(o, 'hall', 126, 56, 'TOWN HALL', 1.05), house2(o, 212, 66, 'side'), house2(o, 34, 164, 'corner'), hallAt(o, 'inn', 104, 178, 'THE HANGING INN', 1.15), hallAt(o, 'bakery', 204, 168, 'BAKERY'),
      [80, () => { hang(62, 40, 100, 48, 'lamp'); hang(150, 52, 190, 34, 'lamp'); }]], folk: [[traveller, 126, 100], [marionette, 62, 104], [sock, 186, 100]] },
  { ways: [[9, [[-14, 76], [60, 72], [120, 84], [180, 78], [254, 88]]], [8, [[-14, 126], [50, 122], [110, 140], [180, 130], [254, 146]]], [7, [[100, -10], [92, 40], [104, 80]]]],
    canal: [[-14, 100], [56, 96], [116, 112], [182, 104], [254, 118]],
    put: o => [hallAt(o, 'smithy', 46, 60, 'SMITHY'), house2(o, 142, 56, 'side'), hallAt(o, 'observatory', 212, 66, 'SURVEY TOWER', 1.1), house2(o, 30, 182), house2(o, 112, 192, 'right'), hallAt(o, 'market', 196, 180, 'TIMBER MARKET', 1.05)],
    folk: [[traveller, 66, 74], [longmask, 34, 80], [marionette, 190, 80]] },
  { ways: [[26, [[-14, 96], [70, 92], [150, 102], [254, 90]]], [9, [[86, -10], [82, 40], [92, 80]]], [9, [[170, 100], [164, 140], [172, 176]]], [9, [[72, 100], [64, 140], [70, 176]]]],
    put: o => [hallAt(o, 'smithy', 40, 62, 'FORGE'), house2(o, 128, 58), hallAt(o, 'bath', 208, 66, 'BATHHOUSE', 1.05), house2(o, 24, 172, 'side'), hallAt(o, 'market', 120, 182, 'SPICE HALL', 1.0), house2(o, 214, 170),
      [96, () => grown(30, 96, 1.15, () => stall(30, 96, '#c23c46'))], [108, () => grown(206, 108, 1.15, () => stall(206, 108, '#2f8a80'))]], folk: [[traveller, 112, 106], [sock, 70, 108], [longmask, 160, 100]] },
  { ways: [[11, [[-14, 88], [60, 100], [120, 86], [190, 104], [254, 92]]], [7, [[118, -10], [126, 40], [118, 86]]], [7, [[60, 100], [74, 140], [62, 182]]], [7, [[184, 104], [168, 140], [178, 182]]]],
    put: o => [house2(o, 46, 62), hallAt(o, 'library', 180, 60, 'LIBRARY', 1.1), house2(o, 252, 66, 'side'), hallAt(o, 'chapel', 16, 170, 'CHAPEL OF MASKS', 0.95), hallAt(o, 'bank', 228, 172, 'TICKET HOUSE', 1.1)],
    folk: [[traveller, 140, 100], [marionette, 84, 108], [longmask, 214, 104]] },
];
// the royal quarter is fitted so that nothing ever stands on the carpet: paths first, then the biggest
// house that fits each bare patch, then smaller ones into what is left
function courtFill(o, ways, things) {
  const X0 = -80, Y0 = -54, VW = 400, VH = 270, path = new Int32Array((VW + 1) * (VH + 1)), seen = new Uint8Array(VW * VH);
  for (let y = 0; y < VH; y++) for (let x = 0; x < VW; x++) {
    const on = ways.some(([w, l]) => near([l], x + X0, y + Y0) < w + 1) ? 1 : 0;
    path[(y + 1) * (VW + 1) + x + 1] = on + path[y * (VW + 1) + x + 1] + path[(y + 1) * (VW + 1) + x] - path[y * (VW + 1) + x];
  }
  const clip = ([a, b, c, d]) => [Math.max(0, Math.round(a - X0)), Math.max(0, Math.round(c - Y0)), Math.min(VW, Math.round(b - X0)), Math.min(VH, Math.round(d - Y0))];
  const clear = box => { if (box[0] < 226 && box[1] > 14 && box[2] < 62 && box[3] > -30) return false; const [a, c, b, d] = clip(box); return b <= a || d <= c || path[d * (VW + 1) + b] - path[c * (VW + 1) + b] - path[d * (VW + 1) + a] + path[c * (VW + 1) + a] === 0; };
  const fresh = box => { const [a, c, b, d] = clip(box); let n = 0; for (let y = c; y < d; y++) for (let x = a; x < b; x++) if (!seen[y * VW + x]) n++; return n; };
  const claim = box => { const [a, c, b, d] = clip(box); for (let y = c; y < d; y++) for (let x = a; x < b; x++) seen[y * VW + x] = 1; };
  // the named halls, each on the clear spot nearest where it would like to be
  for (const [kind, px, py, name, k] of [['library', 180, 58, 'LIBRARY', 1.05], ['chapel', 20, 168, 'CHAPEL OF MASKS', 0.95], ['bank', 230, 176, 'TICKET HOUSE', 1.05]]) {
    const w = SIZE[kind][0] * k / 2, h = SIZE[kind][1] * k;
    spot: for (let r = 0; r < 120; r += 4) for (let q = 0; q < 6.28; q += 0.3) {
      const x = Math.round(px + Math.cos(q) * r), y = Math.round(py + Math.sin(q) * r), box = [x - w - 2, x + w + 2, y - h, y + 4];
      if (clear(box)) { claim(box); things.push(hallAt(o, kind, x, y, name, k)); break spot; }
    }
  }
  for (const [k, least] of [[1.55, 0.4], [1.3, 0.28], [1.1, 0.22], [0.95, 0.18], [0.8, 0.15], [0.68, 0.14]])
    for (let y = -44; y < 290; y += 3) for (let x = -78; x < 336; x += 3) {
      const px = x + int(-2, 2), py = y + int(-2, 2), box = [px - 28 * k, px + 28 * k, py - 62 * k, py + 3 * k];
      const area = (box[1] - box[0]) * (box[3] - box[2]);
      if (!clear(box) || fresh(box) < area * least) continue;
      claim([px - 23 * k, px + 23 * k, py - 52 * k, py]);
      things.push([py, () => grown(px, py, k, () => royal(px, py, o))]);
    }
  for (let y = -36; y < 236; y += 4) for (let x = -76; x < 318; x += 4) { const box = [x - 9, x + 9, y - 24, y + 2]; if (!clear(box) || fresh(box) < 260) continue; claim(box); things.push([y, () => { quad(x - 5, y - 6, 11, 7, '#e8b23c'); rect(x - 1, y - 11, 3, 6, '#3a2420'); blob(x, y - 16, 8, 8, '#2f6a52', 0.14); blob(x - 3, y - 19, 3, 3, '#5a9a62'); }]); } // gold tubs
}
function scene2(i) {
  out.fill(null); glows = []; signs = []; used = []; ox = 80; oy = 54; seed = 311 + i * 997;
  const d = D[i], o = STYLE[i], v = VIEW[i], [base, cob] = d.ground, way = mix(d.road, d.ground[1], 0.3); W = 400; H = 270;
  const ext = l => { const go = (a, b) => { const q = 130 / (Math.hypot(a[0] - b[0], a[1] - b[1]) || 1); return [a[0] + (a[0] - b[0]) * q, a[1] + (a[1] - b[1]) * q]; }, n = l.length, edge = ([x, y]) => x < 0 || y < 0 || x > 240 || y > 170; return [...(edge(l[0]) ? [go(l[0], l[1])] : []), ...l, ...(edge(l[n - 1]) ? [go(l[n - 1], l[n - 2])] : [])]; };
  const ways = streets(i), canal = i === 1 && canalLine();
  for (let y = -54; y < 216; y++) for (let x = -80; x < 320; x++) {
    if (v.royal) { // big calm diamond tiles, then the carpet: clean straight edges, nothing gritty
      const a = Math.floor((x + y * 1.5) / 24), b = Math.floor((x - y * 1.5 + 600) / 24), seam = (x + Math.floor(y * 1.5)) % 24 === 0 || (x - Math.floor(y * 1.5) + 600) % 24 === 0;
      let c = seam ? '#24103a' : (a + b) % 2 ? '#4a2870' : '#391c58';
      const half = 17 + Math.max(0, y - 92) * 0.16, off = Math.abs(x - 120);
      if (y > 88 && off < half) c = off > half - 3 ? '#e8b23c' : off > half - 5 ? '#6a0c22' : off < 1 ? '#b42440' : '#a41c36';
      dot(x, y, c); continue;
    }
    const [id, seam] = stone(x, y), patch = vnoise(x, y, 30) - 0.5;
    const soil = tone(seam ? mix(cob, base, 0.5) : id > 0.75 ? mix(cob, d.ground[2], 0.6) : cob, patch * 0.16);
    const g = Math.min(...ways.map(([w, l]) => near([l], x, y) - w)) + (vnoise(x + 91, y + 17, 11) - 0.5) * 5;
    const walk = tone(seam ? mix(way, base, 0.18) : id > 0.72 ? tone(way, 0.06) : way, patch * 0.12);
    const k = Math.max(0, Math.min(1, (g + 1) / 5));
    let c = mix(walk, soil, Math.round(k * 3) / 3);
    if (i > 0) { // crisp edges and its own surface
      const q = Math.min(...ways.map(([w, l]) => near([l], x, y) - w));
      if (q < 0) {
        const ax = x + 600, ay = y + 600;
        if (i === 1) c = q > -2 ? '#4a2c1c' : ax % 7 === 0 ? '#6a4024' : (ay + Math.floor(ax / 7) * 11) % 23 === 0 ? '#6a4024' : ax % 7 === 1 ? '#d8a86a' : ['#b4804c', '#a87444', '#c08c56'][Math.floor(ax / 7) % 3];
        if (i === 2) { const h = hash2(x, y); c = q > -2 ? '#8a5a3c' : tone(h > 0.965 ? '#8a6a58' : h < 0.035 ? '#f0d8a8' : '#d4a468', (vnoise(x, y, 14) - 0.5) * 0.3); if (ways.some(([w, l]) => w > 12 && Math.abs(near([l], x, y) - w * 0.42) < 1.6)) c = tone('#d4a468', -0.3); }
        if (i === 3) { c = q > -2 ? '#e8b23c' : q > -3 ? '#5a0818' : q > -5 ? '#b81c34' : q > -6 ? '#f0c858' : hash2(x, y) > 0.9 ? '#9c1028' : hash2(y, x) > 0.93 ? '#c22840' : '#ae162e'; }
      }
    }
    if (canal) { const q = near([canal], x, y); if (q < 17) c = q > 13 ? (seam ? '#4a3a30' : '#9a8468') : q > 11 ? '#14303c' : (x + y * 3 + Math.floor(Math.sin(y / 3) * 3)) % 19 < 4 ? '#5ab4c0' : '#2a7a8c'; }
    dot(x, y, c);
  }
  if (canal) { const bx = 152; quad(bx - 11, 88, 22, 44, '#8a5a34', (x, y, c) => (y % 5 === 0 ? tone(c, -0.3) : c)); for (const s of [-13, 11]) quad(bx + s, 86, 3, 48, '#5d3a26'); }
  const things = i === 3 ? [] : v.put(o);
  if (i === 3) courtFill(o, ways, things);
  // fit more big buildings into the ground round them
  const dn = i > 0; if (i === 3) used.push([104, 176, 40, 146]); // the crossing stays open
  for (let gy = -6; gy < (i === 3 ? -99 : 292); gy += i === 1 ? 14 : i === 3 ? 8 : dn ? 11 : 14) for (let gx = -68; gx < 330; gx += i === 1 ? 16 : i === 3 ? 9 : dn ? 13 : 17) {
    const x = gx + int(-5, 5), y = gy + int(-4, 4), box = [x - 29, x + 29, y - 64, y];
    if (used.some(q => { const s = i === 1 ? -1 : i === 3 ? 9 : dn ? 5 : 2, u = i === 1 ? 14 : i === 3 ? 29 : dn ? 22 : 14; return box[0] < q[1] - s && box[1] > q[0] + s && box[2] < q[3] - u && box[3] > q[2] + u; })) continue;
    if ([-24, 0, 24].some(a => (dn ? [-2, -18, -34, -52, -66] : [-2, -20, -38, -54, -68]).some(b => ways.some(([w, l]) => near([l], x + a, y + b) < w + (i === 1 ? 6 : i === 3 ? 0 : dn ? 2 : 1)) || (canal && near([canal], x + a, y + b) < (dn ? 16 : 20))))) continue;
    things.push(house2(o, x, y, pick(['front', 'front', 'front', 'side', 'right', 'corner'])));
  }
  for (const [w, l] of ways) for (let s = 8; s < l.length; s += 11) { const [x, y] = l[s]; things.push([y + 4, () => lamp_(Math.round(x + w - 2), Math.round(y + 4), d.lamp)]); }
  
  things.sort((a, b) => a[0] - b[0]).forEach(t => t[1]());
  if (i === 3) { const a = ox, b = oy; ox = 0; oy = 30; theatre(); ox = a; oy = b; signs.push([120, 58, 'THE GRAND THEATRE']); }
  const lit = glows.map(([x, y, r]) => [x + ox, y + oy, r]); ox = 0; oy = 0; return lit.filter(([x, y]) => x >= 0 && x < W && y >= 0 && y < H);
}

/** One district, painted: a canvas of 400 by 270 dots. */
export function district(i) {
  const lights = scene2(i);
  const view = document.createElement('canvas'); view.width = 400; view.height = 270; const v = view.getContext('2d');
  for (let y = 0; y < 270; y++) for (let x = 0; x < 400; x++) if (out[y * W + x]) { v.fillStyle = out[y * W + x]; v.fillRect(x, y, 1, 1); }
  v.globalCompositeOperation = 'lighter';
  for (const [x, y, r] of lights) { const g = v.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, 'rgba(255,160,60,0.14)'); g.addColorStop(1, 'rgba(255,140,50,0)'); v.fillStyle = g; v.fillRect(x - r, y - r, r * 2, r * 2); }
  return { view, signs: signs.map(([x, y, name]) => [x + 80, y + 54, name]) };
}
const FOLK = { hinge, longmask, marionette };
/** One puppet on its own, its feet at the middle of the bottom edge. */
export function puppetPicture(name) {
  W = 100; H = 130; out.length = W * H; out.fill(null); ox = 0; oy = 0; seed = 5;
  FOLK[name](50, 122);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const v = c.getContext('2d');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (out[y * W + x]) { v.fillStyle = out[y * W + x]; v.fillRect(x, y, 1, 1); }
  W = 400; H = 270; out.length = W * H;
  return c;
}

// ---- for the baker (tools/city/bake.html): anything drawn with these, on a canvas of its own ----
export function shot(w, h, seedNo, fn) {
  W = w; H = h; out.length = w * h; out.fill(null); ox = 0; oy = 0; K = 1; seed = seedNo; glows = []; signs = []; used = [];
  fn();
  return { px: out.slice(0, w * h), glows: glows.slice() };
}
export { royal, faceOn, sideOn, corner, KIND, SIZE, STYLE, D, theatre, stall, lamp_, hinge, longmask, marionette, tone, hex, stone, vnoise, hash2, smooth, mix };