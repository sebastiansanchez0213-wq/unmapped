// The Sand Gullet, a giant: the picture that was approved, drawn once onto a small canvas and blown up in square pixels.

const W = 80, H = 86;
let c = null;
const hash = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
const px = (x, y, col, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
const SKIN = { mid: '#6b4a2f', lit: '#8c6641', dim: '#4e3421', rim: '#311f13' };
const PALE = { mid: '#a4835c', lit: '#c3a578', dim: '#7d5f40', rim: '#4a3421' };
const DARK = { mid: '#4a3120', lit: '#61432b', dim: '#37241a', rim: '#231610' };
const HOLE = '#0e0704', TOOTH = '#d9c39a', TOOTH2 = '#a88c64', EYE = '#ffd020', EYEL = '#fff3a8';

// a part is any shape: lit from the top left, with a rim a shade darker than itself (never black)
function part(inside, shade, pal) {
  for (let y = -4; y < H; y++) for (let x = -2; x < W + 2; x++) {
    if (!inside(x, y)) continue;
    const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
    const s = shade(x, y), n = hash(x, y);
    px(x, y, edge ? pal.rim : s > 0.32 ? (n < 0.12 ? pal.mid : pal.lit) : s < -0.3 ? pal.dim : n < 0.1 ? pal.dim : n > 0.93 ? pal.lit : pal.mid);
  }
}
const ell = (cx, cy, rx, ry, pal = SKIN) => part((x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1, (x, y) => -((x - cx) / rx * 0.55 + (y - cy) / ry * 0.75), pal);
// a limb through some points, [x, y, thickness]
function limb(pts, pal = SKIN) {
  const near = (x, y) => {
    let best = null;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay, ar] = pts[i], [bx, by, br] = pts[i + 1], dx = bx - ax, dy = by - ay;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      const qx = ax + dx * t, qy = ay + dy * t, r = ar + (br - ar) * t, d = Math.hypot(x - qx, y - qy);
      if (!best || d - r < best.k) best = { k: d - r, s: -((x - qx) * 0.6 + (y - qy) * 0.8) / (r || 1) };
    }
    return best;
  };
  part((x, y) => near(x, y).k <= 0, (x, y) => near(x, y).s, pal);
}
const hole = (cx, cy, rx, ry) => { for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) { const k = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; if (k <= 1) px(x, y, HOLE); else if (k <= 1.7) px(x, y, '#2a180e'); } };
const eye = (x, y, big = 2) => { px(x - 1, y - 1, HOLE, big + 2, big + 1); px(x, y, EYE, big, Math.max(1, big - 1)); px(x + (big > 2 ? 1 : 0), y, EYEL); };
const fang = (x, y, len, dir, wide = 2) => { for (let i = 0; i < len; i++) { const w = Math.max(1, Math.round(wide * (1 - i / len))); px(dir[0] ? x + i * dir[0] : x, dir[1] ? y + i * dir[1] : y, i > len * 0.6 ? TOOTH2 : TOOTH, dir[0] ? 1 : w, dir[1] ? 1 : w); } };
function mound(cx, y, w) {
  for (let i = 0; i < 4; i++) { const half = Math.round(w / 2 - i * 5); if (half > 0) { px(cx - half, y - i, ['#1b1009', '#3a2616', '#4a321e', '#5a3d26'][i], half * 2, 1); } }
  for (let i = 0; i < 34; i++) px(cx - w / 2 - 6 + hash(i, w) * (w + 12), y - 3 + hash(w, i) * 6, hash(i, i) > 0.5 ? '#6b4c30' : '#23150c');
}


let made = null;
export function gulletImage() {
  if (made) return made;
  made = document.createElement('canvas');
  made.width = W;
  made.height = H;
  c = made.getContext('2d');
    limb([[66, 80, 6], [70, 66, 4], [76, 62, 1]], DARK);
    const path = [[56, 80, 13], [62, 62, 12], [56, 46, 12], [40, 38, 13], [32, 32, 15]];
    limb(path);
    for (const [x, y, r] of [[60, 71, 12], [61, 58, 11.5], [53, 46, 11.5], [44, 40, 12]]) for (let i = -r; i <= r; i++) px(x + i, y + Math.round((i * i) / (r * 3)), SKIN.rim);
    for (let i = 0; i < 7; i++) { const [x, y] = [[70, 68], [72, 57], [66, 44], [56, 34], [47, 27], [68, 76], [69, 50]][i]; limb([[x - 2, y, 1.6], [x + 5, y - 5, 0.3]], PALE); }
    ell(29, 29, 23, 23); ell(29, 29, 19, 19, DARK); hole(29, 29, 14, 14);
    for (const [r, n, len] of [[17, 18, 6], [10, 12, 4], [5.5, 7, 2]]) for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r; for (let k = 0; k < len; k++) { const d = r - k, w = k < len / 2 ? 2 : 1; px(29 + Math.cos(a) * d - (w - 1) / 2, 29 + Math.sin(a) * d - (w - 1) / 2, k > len * 0.6 ? TOOTH2 : TOOTH, w, w); } }
    for (const [x, y] of [[10, 12], [47, 11], [6, 32], [52, 34]]) eye(x, y, 2);
    mound(56, 81, 46); mound(20, 80, 22);
  return made;
}
