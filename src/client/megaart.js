// What a civilisation far up the Kardashev scale leaves standing about: machines the size of hills, most of them not
// touching the ground. All in square pixels, four paces to a dot, with the foot at (x, y).

const D = 4;

export const MEGAS = ['monolith', 'reactor', 'gate', 'needle', 'dome', 'pylons'];

/** k scales the whole drawing; U is how many screen pixels to a dot (1 when painting a small canvas to lay down later). */
export function pen(ctx, x, y, k = 1, U = D) {
  const size = v => Math.max(1, k === 1 ? Math.round(v) : Math.ceil(v * k - 0.01));
  const R = (dx, dy, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x / U + dx * k) * U, Math.round(y / U + dy * k) * U, size(w) * U, size(h) * U); };
  /** A filled ellipse in rows. */
  const oval = (dx, dy, rx, ry, col) => { for (let j = -Math.ceil(ry); j <= ry; j++) { const k = 1 - (j / ry) ** 2; if (k > 0) { const w = Math.round(rx * Math.sqrt(k)); R(dx - w, dy + j, w * 2 + 1, 1, col); } } };
  /** A tilted ring of dots; `half` is 0 for the far side, 1 for the near side. */
  const ring = (dx, dy, rx, ry, col, half, size = 2) => {
    for (let n = 0; n < rx * 5; n++) {
      const a = n / (rx * 5) * 6.2832;
      if ((Math.sin(a) >= 0 ? 1 : 0) === half) R(dx + Math.cos(a) * rx - size / 2, dy + Math.sin(a) * ry, size, size, col);
    }
  };
  return { R, oval, ring };
}

const rgba = ([r, g, b], a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;

const DRAW = {
  // a black slab as tall as a tower block, hanging in the air, written on in light
  monolith({ R, oval }, glow, t, seed) {
    const up = 14 + Math.round(Math.sin(t * 0.03 + seed) * 3);
    oval(0, 0, 20, 6, 'rgba(0,0,0,0.45)');
    for (let j = 0; j < up; j += 3) R(-3 + (j % 2), -j - 2, 6 - (j % 2) * 2, 2, rgba(glow, 0.5));
    for (let j = 0; j < 96; j++) {
      const half = j < 14 ? 4 + j : j > 82 ? 18 - (j - 82) : 18, y = -up - j;
      R(-half, y, half * 2, 1, '#10121c'); R(-half, y, half * 0.7, 1, '#262a40'); R(half - 2, y, 2, 1, '#05060a');
      R(-half - 1, y, 1, 1, rgba(glow, 0.8)); R(half, y, 1, 1, rgba(glow, 0.8));
    }
    for (let j = 0; j < 11; j++) {
      const on = (Math.floor(t / 9) + j + seed) % 5 !== 0;
      for (let i = 0; i < 4; i++) if ((seed * 7 + j * 3 + i * 5) % 3) R(-10 + i * 6, -up - 14 - j * 6, 3 + (i + j) % 2, 2, rgba(glow, on ? 0.95 : 0.25));
    }
    for (let k = 0; k < 3; k++) { const a = t * 0.02 + k * 2.09; R(Math.cos(a) * 30 - 3, -up - 54 + Math.sin(a) * 10, 6, 10, '#1c2034'); R(Math.cos(a) * 30 - 1, -up - 52 + Math.sin(a) * 10, 2, 6, rgba(glow)); }
  },
  // a caged star: a ball of light inside turning rings, over its own furnace
  reactor({ R, oval, ring }, glow, t, seed) {
    oval(0, 0, 38, 11, '#1a1d2c'); oval(0, -2, 32, 8, '#343a56'); oval(0, -3, 20, 5, rgba(glow, 0.8)); oval(0, -3, 10, 3, '#ffffff');
    for (const s of [-1, 1]) for (let j = 0; j < 44; j++) R(s * (32 - j * 0.35) - 3, -j - 2, 6, 1, j % 9 < 2 ? rgba(glow) : '#2a3048');
    const y = -58 + Math.round(Math.sin(t * 0.04 + seed) * 2), spin = t * 0.03 + seed;
    for (let j = -2; j > y + 14; j -= 3) R(-2 + Math.sin(j * 0.4 + t * 0.3) * 2, j, 4, 2, rgba(glow, 0.7));
    const rings = [[34, 9 * Math.abs(Math.sin(spin)) + 2], [28, 24 * Math.abs(Math.cos(spin * 0.7)) + 2], [23, 6]];
    for (const [rx, ry] of rings) ring(0, y, rx, ry, '#8a94c0', 0);
    oval(0, y, 18, 18, rgba(glow, 0.18)); oval(0, y, 13, 13, rgba(glow, 0.55)); oval(0, y, 9, 9, rgba(glow)); oval(-2, y - 2, 4, 4, '#ffffff');
    for (const [rx, ry] of rings) ring(0, y, rx, ry, '#e4eaff', 1);
  },
  // a ring tall enough to fly a moon through, with somewhere else showing inside it
  gate({ R, oval }, glow, t, seed) {
    oval(0, 0, 40, 9, 'rgba(0,0,0,0.4)');
    for (const s of [-1, 1]) { R(s * 30 - 7, -22, 14, 22, '#242940'); R(s * 30 - 5, -22, 3, 22, '#4a5278'); R(s * 30 - 7, -14, 14, 2, rgba(glow)); }
    const cy = -58;
    oval(0, cy, 40, 44, '#171a28'); oval(0, cy, 37, 41, '#4a5278'); oval(0, cy, 31, 35, '#242940'); oval(0, cy, 28, 32, '#05060f');
    for (let n = 0; n < 130; n++) {
      const r = ((n * 0.037 + t * 0.006) % 1), a = n * 2.4 + t * 0.02 + r * 5;
      R(Math.cos(a) * r * 26, cy + Math.sin(a) * r * 30, r > 0.6 ? 2 : 1, r > 0.6 ? 2 : 1, n % 4 ? rgba(glow, 1.1 - r * 0.6) : '#ffffff');
    }
    for (let k = 0; k < 12; k++) { const a = k / 12 * 6.2832; R(Math.cos(a) * 34 - 2, cy + Math.sin(a) * 38 - 2, 4, 4, (Math.floor(t / 6) + k + seed) % 12 < 3 ? '#ffffff' : rgba(glow)); }
  },
  // a needle that goes up past the top of the sky, threaded with floating decks
  needle({ R, oval, ring }, glow, t, seed) {
    oval(0, 0, 24, 7, '#1a1d2c');
    for (let j = 0; j < 190; j++) {
      const half = Math.max(1, 12 * (1 - j / 200) ** 1.6);
      R(-half, -j - 2, half * 2, 1, '#2c3250'); R(-half, -j - 2, Math.max(1, half * 0.6), 1, '#58628e');
      if ((j + Math.floor(t / 2)) % 17 < 3) R(-1, -j - 2, 2, 1, rgba(glow));
    }
    for (let k = 0; k < 4; k++) {
      const y = -34 - k * 36 + Math.round(Math.sin(t * 0.03 + k + seed) * 3), rx = 28 - k * 5;
      ring(0, y, rx, rx * 0.28, '#7a84b0', 0, 3); oval(0, y + 1, 7 - k, 3, '#1a1d2c'); ring(0, y, rx, rx * 0.28, '#dce4ff', 1, 3);
      ring(0, y + 3, rx, rx * 0.28, rgba(glow), 1, 2);
    }
    R(-1, -330, 2, 138, rgba(glow, 0.45));
  },
  // a lid of woven force over something that is thinking
  dome({ R, oval }, glow, t, seed) {
    oval(0, 0, 44, 13, '#1a1d2c'); oval(0, -2, 40, 10, '#343a56');
    oval(0, -22, 8, 14, '#10121c'); oval(0, -24, 4, 8 + Math.sin(t * 0.08 + seed) * 2, rgba(glow));
    for (let j = 0; j < 48; j++) {
      const half = Math.round(39 * Math.sqrt(1 - (j / 48) ** 2));
      R(-half, -j - 4, half * 2, 1, rgba(glow, 0.13));
      R(-half, -j - 4, 2, 1, rgba(glow)); R(half - 2, -j - 4, 2, 1, rgba(glow));
      for (let i = -half + 4; i < half - 3; i++) if ((j % 12 === 0 && i % 2 === 0) || (((i + (Math.floor(j / 12) % 2) * 8) % 16 + 16) % 16 === 0 && j % 2 === 0)) R(i, -j - 4, 1, 1, rgba(glow, 0.75));
    }
    R(-2, -66, 4, 14, '#dce4ff'); R(-1, -150, 2, 84, rgba(glow, (Math.floor(t / 20) + seed) % 3 ? 0.5 : 0.15));
  },
  // crystals taller than houses ever get, passing lightning between them
  pylons({ R, oval }, glow, t, seed) {
    oval(0, 0, 42, 11, '#1a1d2c'); oval(0, -1, 30, 7, rgba(glow, 0.3));
    const posts = [[-28, 54, 7], [0, 82, 9], [28, 62, 7]];
    for (const [x, h, w] of posts) for (let j = 0; j < h; j++) {
      const half = j > h - 14 ? w * (h - j) / 14 : w * (0.7 + 0.3 * Math.min(1, j / 12));
      R(x - half, -j - 2, half * 2, 1, rgba(glow, 0.55)); R(x - half, -j - 2, half * 0.7, 1, '#eef6ff'); R(x + half * 0.4, -j - 2, half * 0.6, 1, '#20263e');
    }
    for (let k = 0; k < 2; k++) {
      const [ax, ah] = posts[k], [bx, bh] = posts[k + 1];
      if ((Math.floor(t / 5) + k * 3 + seed) % 7 > 3) continue;
      for (let n = 0; n <= 24; n++) R(ax + (bx - ax) * n / 24, -(ah + (bh - ah) * n / 24) + Math.sin(n * 2.7 + t) * 4, 2, 2, '#ffffff');
    }
  },
};

export function mega(ctx, kind, x, y, glow, t, seed, k = 1, U = D) {
  DRAW[kind](pen(ctx, x, y, k, U), glow, t, seed % 97);
}
