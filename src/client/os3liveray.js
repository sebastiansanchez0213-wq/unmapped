// The ray under you, drawn fresh every frame so it moves like the animal it is: its wings ripple from root to tip with
// each stroke, it leans into a turn, its tail follows late, it blinks, and it leaves the water stirred up behind it.

const N = 66, MID = 33, PX = 3;
const INK = { deep: [17, 30, 52], dim: [34, 58, 90], mid: [54, 88, 126], light: [98, 136, 172], pale: [172, 208, 230], line: [4, 7, 16], eye: [255, 208, 90] };
const hsh = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };

let sheet = null;
function body(h, f, bank, blink) {
  sheet ??= Object.assign(document.createElement('canvas'), { width: N, height: N });
  const ctx = sheet.getContext('2d'), out = ctx.createImageData(N, N), dots = new Array(N * N).fill(null);
  const fx = Math.cos(h), fy = Math.sin(h);
  const set = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < N && y < N) dots[y * N + x] = c; };
  const spot = (u, v) => [MID + u * fx - v * fy, MID + u * fy + v * fx]; // u ahead of it, v to its side
  const breath = 1 + Math.sin(f * 0.5) * 0.03;

  for (let s = 0; s <= 1; s += 0.012) { // the tail, a wave running down it, swung wide in a turn
    const [x, y] = spot(-9 - s * 19, Math.sin(f * 0.8 - s * 4.5) * 5 * s - bank * s * s * 11);
    set(x, y, INK.dim); if (s < 0.55) { set(x + 1, y, INK.mid); set(x, y + 1, INK.deep); }
    if (s > 0.96) set(x, y, INK.pale);
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = x - MID, dy = y - MID, u = dx * fx + dy * fy, v = -dx * fy + dy * fx, side = v < 0 ? -1 : 1;
    const wide = 23 * breath * (1 - Math.max(0, bank * side) * 0.28); // the wing on the inside of a turn tucks in
    let t = Math.abs(v) / wide;
    const lift = Math.sin(f - Math.min(1, t) * 2.2); // the stroke travels out along the wing
    t /= 1 - 0.24 * Math.max(0, lift) * Math.min(1, t); // a raised wing looks shorter from above
    if (t > 1) continue;
    const swept = u + lift * 7.5 * t * t; // and its tip trails behind the stroke
    const front = 16 * (1 - t) ** 1.15 - 4 * t, back = -11 * (1 - t) ** 0.75 - 7 * t;
    if (swept > front || swept < back) continue;
    const slope = Math.cos(f - t * 2.2) * t; // which way this bit of wing is tilted to the light
    let c = slope > 0.38 ? INK.light : slope < -0.38 ? INK.deep : t > 0.62 ? INK.dim : INK.mid;
    if (front - swept < 1.7) c = lift > 0.1 ? INK.pale : INK.light;
    else if (swept - back < 1.7) c = INK.deep;
    else if ((swept / 11) ** 2 + (v / 10) ** 2 < 1) c = hsh(Math.round(u), Math.round(v)) > 0.85 ? INK.mid : INK.light;
    else if (hsh(Math.round(swept), Math.round(v)) > 0.945) c = INK.pale;
    else if ((Math.abs(v) + swept * 1.5 + 60) % 6 < 1 && t > 0.35) c = slope > 0 ? INK.mid : INK.dim; // ribs
    set(x, y, c);
  }
  for (const u of [-9, -6, -3, 0]) for (let v = -1; v <= 1; v++) set(...spot(u, v), v ? INK.dim : INK.deep); // spine
  for (const side of [-1, 1]) {
    const curl = Math.sin(f * 0.7 + side) * 1.4; // the two horns by its mouth, feeling the water
    for (let k = 0; k < 6; k++) { const [x, y] = spot(13 + k, side * (4 + (k > 3 ? curl * 0.7 : 0))); set(x, y, k > 3 ? INK.light : INK.mid); set(x + 1, y, INK.mid); }
    const [x, y] = spot(10, side * 6.5);
    for (let j = -1; j <= 2; j++) for (let i = -1; i <= 2; i++) set(x + i - 0.5, y + j - 0.5, !blink && i >= 0 && j >= 0 && i < 2 && j < 2 ? INK.eye : INK.line);
  }

  const paint = (x, y, c, a = 255) => { const p = (y * N + x) * 4; out.data[p] = c[0]; out.data[p + 1] = c[1]; out.data[p + 2] = c[2]; out.data[p + 3] = a; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (dots[y * N + x]) paint(x, y, dots[y * N + x]);
    else if (dots[y * N + x - 1] || dots[y * N + x + 1] || dots[(y - 1) * N + x] || dots[(y + 1) * N + x]) paint(x, y, INK.line);
  }
  ctx.putImageData(out, 0, 0);
  return sheet;
}

/** Where on the screen your ray was last drawn: the mouse steers from here. */
export const onScreen = { x: 480, y: 320 };
const wake = [];
let beat = 0, then = 0;
/** Foam peeling off both sides as it goes, and a ring of it thrown out by every stroke. */
function stir(ctx, s, x, y, cx, cy, clock) {
  if (clock < then || clock - then > 60) wake.length = 0;
  const v = Math.abs(s.v ?? 0), down = Math.sin(s.f ?? 0) < 0 ? 1 : 0;
  if (clock !== then) {
    if (v > 1.2 && clock % 3 === 0) wake.push({ x, y, h: s.h, born: clock, v });
    if (down && !beat && v > 0.4) wake.push({ x, y, h: s.h, born: clock, ring: true });
    beat = down;
    then = clock;
  }
  while (wake.length && (clock - wake[0].born > 70 || wake.length > 60)) wake.shift();
  const dab = (px, py, w) => ctx.fillRect(Math.round((px - cx) / PX) * PX, Math.round((py - cy) / PX) * PX, w, PX);
  for (const w of wake) {
    const age = clock - w.born, fade = 1 - age / 70, fx = Math.cos(w.h), fy = Math.sin(w.h);
    ctx.fillStyle = `rgba(214,244,255,${(w.ring ? 0.5 : 0.75) * fade})`;
    if (w.ring) for (let a = 0; a < 6.28; a += 0.3) { if ((a * 10 | 0) % 3) dab(w.x + Math.cos(a) * (40 + age * 1.1), w.y + Math.sin(a) * (30 + age * 0.8), PX * 2); }
    else for (const side of [-1, 1]) { const out = 22 + age * 0.9; dab(w.x - fx * 30 - fy * side * out, w.y - fy * 30 + fx * side * out, PX * (fade > 0.5 ? 3 : 2)); }
  }
}

/** Draw the ray you are on. `s` is how it is moving: heading h, speed v, wing stroke f, lean bank. */
export function liveRay(ctx, s, x, y, cx, cy, clock, { land = false } = {}) {
  const f = s.f ?? clock * 0.05, v = Math.abs(s.v ?? 0), h = (s.h ?? Math.PI / 2) + Math.sin(f * 0.5) * 0.05;
  Object.assign(onScreen, { x: x - cx, y: y - cy });
  if (!land) stir(ctx, { ...s, f }, x, y, cx, cy, clock);
  const image = body(Math.round(h * 32 / Math.PI) * Math.PI / 32, f, s.bank ?? 0, clock % 230 < 8);
  const heave = Math.round(Math.sin(f - 1.4) * (v > 0.5 ? 2 : 1)) * PX, sx = Math.round(x - cx), sy = Math.round(y - cy);
  const size = N * PX;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.filter = 'brightness(0)'; ctx.globalAlpha = 0.25; // its shadow on the bottom, sliding as it rises and sinks
  ctx.drawImage(image, sx - size / 2 + 10, sy - size / 2 + 18 - heave, size, size);
  ctx.filter = land ? 'sepia(0.8) brightness(0.8)' : 'none'; ctx.globalAlpha = 1;
  ctx.drawImage(image, sx - size / 2, sy - size / 2 + 6 + heave, size, size);
  ctx.restore();
}
