// The notepad's sheet: old paper torn out in a hurry. Drawn once at a quarter of the size, so its dots are the game's.

const made = new Map();
const rnd = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const smooth = (x, s) => { const i = Math.floor(x), t = x - i; return rnd(i, s) * (1 - t) + rnd(i + 1, s) * t; };
const patch = (x, y, s) => { const i = Math.floor(y), t = y - i; return smooth(x + i * 17.3, s) * (1 - t) + smooth(x + (i + 1) * 17.3, s) * t; };

/** A sheet w by h pixels. Draw it at (x, y); it has a ragged edge all round and its own shadow. */
export function sheet(w, h) {
  const id = `${w}x${h}`;
  if (made.has(id)) return made.get(id);
  const D = 4, W = Math.ceil(w / D), H = Math.ceil(h / D), c = document.createElement('canvas');
  c.width = W + 4; c.height = H + 4;
  const g = c.getContext('2d'), dot = (x, y, rgb, a = 1) => { g.fillStyle = `rgba(${rgb},${a})`; g.fillRect(x, y, 1, 1); };
  const ear = 13; // the corner that is turned up
  const on = (i, j) => {
    const left = smooth(j / 5, 3) * 3 + rnd(j, 4) * 1.2, right = W - smooth(j / 6, 5) * 3 - rnd(j, 6) * 1.2;
    const top = 1 + smooth(i / 4, 7) * 2 + (i % 12 < 4 && rnd(Math.floor(i / 12), 8) > 0.72 ? 3 : 0); // a hole or two ripped out of the spiral
    const bottom = H - 1 - smooth(i / 9, 9) * 5 - rnd(i, 10) * 2 - (rnd(Math.floor(i / 7), 11) > 0.86 ? 3 : 0);
    if (i < left || i >= right || j < top || j >= bottom) return false;
    return (W - i) + (H - j) > ear + 2; // (that corner is folded over)
  };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (on(i, j)) dot(i + 3, j + 3, '0,0,0', 0.45);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    if (!on(i, j)) continue;
    const edge = Math.min(i, W - i, j, H - j), age = Math.max(0, 1 - edge / 16);
    let r = 232, gr = 219, b = 184;
    const grain = (rnd(i, j) - 0.5) * 12, blot = patch(i / 22, j / 18, 21) - 0.5;
    r += grain + blot * 22 - age * 34; gr += grain + blot * 24 - age * 44; b += grain + blot * 28 - age * 52;
    // two stains: where a mug stood, and where something dripped
    for (const [sx, sy, sr, ring] of [[W * 0.78, H * 0.72, 17, true], [W * 0.16, H * 0.9, 9, false]]) {
      const d = Math.max(Math.abs(i - sx), Math.abs(j - sy)) * 0.6 + Math.hypot(i - sx, j - sy) * 0.4 + (patch(i / 4, j / 4, 31) - 0.5) * 7;
      const k = ring ? (Math.abs(d - sr) < 1.6 ? 0.75 : d < sr ? 0.18 : 0) : (d < sr ? 0.34 + (d > sr - 1.6 ? 0.25 : 0) : 0);
      r -= k * 70; gr -= k * 88; b -= k * 98;
    }
    // it has been folded twice
    for (const [x0, slope, s] of [[W * 0.55, 0.16, 1], [H * 0.47, -0.07, 0]]) {
      const d = s ? i - (x0 + (j - H / 2) * slope) : j - (x0 + (i - W / 2) * slope);
      if (Math.abs(d) < 1) { r += 16; gr += 17; b += 18; } else if (d >= 1 && d < 2.5) { r -= 20; gr -= 22; b -= 22; }
    }
    if (j > 20 && j % 9 === 4 && rnd(Math.floor(i / 3), j) > 0.16) { r -= 30; gr -= 20; b -= 6; } // faded ruled lines
    if ((i === 12 || i === 13) && rnd(j, 44) > 0.1) { r -= 4; gr -= 70; b -= 66; } // the margin
    if (rnd(i + 91, j + 17) > 0.992) { r -= 46; gr -= 52; b -= 56; } // specks
    dot(i + 1, j + 1, `${Math.round(r)},${Math.round(gr)},${Math.round(b)}`);
    if (!on(i - 1, j) || !on(i + 1, j) || !on(i, j - 1) || !on(i, j + 1)) dot(i + 1, j + 1, '92,68,44', 0.55);
  }
  for (let k = 0; k <= ear; k++) for (let m = 0; m <= k; m++) { // the turned corner: its back, and the shade under it
    const i = W - 1 - ear + m, j = H - 1 - k;
    dot(i + 1, j + 1, m === k || m === 0 || k === ear ? '112,86,56' : '204,186,148');
  }
  for (let j = 0; j < 7; j++) for (let i = 0; i < 24; i++) { // a bit of tape holding it together
    const x = W - 44 + i, y = 1 + j + Math.floor(i / 6);
    if ((i === 0 || i === 23) && rnd(j, 55) > 0.5) continue;
    dot(x, y, '214,196,120', 0.62 + rnd(i, j) * 0.12);
  }
  made.set(id, { image: c, w: c.width * D, h: c.height * D });
  return made.get(id);
}
