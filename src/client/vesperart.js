// How Vesper's attacks look: the storm bead (their shots), the rune circle that warns of a blast and then bursts into
// a violet flower, the beam (a warning of chevrons, then a column of light with thorns), and the poison pool with
// bubbles and blooming flowers. All in the Works' big square pixels (4 px), four clean tones lit from the top left,
// a dark outline, no speckle. Vesper's colours: violet, pale lilac, a gold crown and a poison green.

const P = 4;
const snap = v => Math.round(v / P) * P;
const fill = (ctx, x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(snap(x), snap(y), Math.max(P, snap(w)), Math.max(P, snap(h))); };
const cell = (ctx, x, y, c) => { ctx.fillStyle = c; ctx.fillRect(snap(x), snap(y), P, P); };
export const VIOLET = ['#f4e4ff', '#c890ff', '#8a44d8', '#4a1c82']; // pale, light, mid, dark
export const OUTLINE = '#2a0e4a', GREEN = '#7cff40', GREEN_DARK = '#2fa040', GOLD = '#ffd860', PINK = '#ff7ad0', WHITE = '#ffffff';
const disc = (ctx, x, y, rx, ry, c) => { for (let v = -ry; v < ry; v += P) { const half = rx * Math.sqrt(Math.max(0, 1 - ((v + P / 2) / ry) ** 2)); if (half >= P) fill(ctx, x - half, y + v, half * 2, P, c); } };

/** The storm bead: a blunt violet orb with a green heart, a glint, and four thorns that turn round it. */
export function stormBead(ctx, x, y, clock, ang = 0) {
  const inside = (i, j) => i * i + j * j <= 10;
  for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) {
    if (!inside(i, j)) continue;
    const edge = !inside(i + 1, j) || !inside(i - 1, j) || !inside(i, j + 1) || !inside(i, j - 1);
    const d = (i + 1.2) ** 2 + (j + 1.2) ** 2;
    const c = edge ? OUTLINE : d <= 2.5 ? VIOLET[0] : d <= 9 ? VIOLET[1] : d <= 21 ? VIOLET[2] : VIOLET[3];
    cell(ctx, x + i * P - P / 2, y + j * P - P / 2, c);
  }
  for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) cell(ctx, x + i * P - P / 2 + (i - 0) * 0, y + j * P - P / 2, (i + j) % 2 ? GREEN : '#c8ff90'); // the green heart
  cell(ctx, x - 2 * P - P / 2, y - 2 * P - P / 2, WHITE); // the glint
  const a = clock * 0.09 + ang; // four thorns turning round it, each two cells long
  for (let k = 0; k < 4; k++) for (let d = 0; d < 2; d++) {
    const t = a + k * Math.PI / 2, r = (4.2 + d * 1.3) * P;
    cell(ctx, x + Math.cos(t) * r - P / 2, y + Math.sin(t) * r - P / 2, d ? VIOLET[1] : VIOLET[2]);
  }
  for (let k = 1; k <= 3; k++) { // a short fading tail behind it
    const tx = x - Math.cos(ang) * (7 + k * 6) , ty = y - Math.sin(ang) * (7 + k * 6);
    cell(ctx, tx - P / 2, ty - P / 2, k === 1 ? VIOLET[2] : k === 2 ? VIOLET[3] : OUTLINE);
  }
}

// ---- the rune circle -------------------------------------------------------------------------------------------------
const GLYPHS = [ // three little 3 x 3 runes
  ['.#.', '###', '.#.'], ['#.#', '.#.', '#.#'], ['###', '#.#', '#..'],
];
const glyph = (ctx, gx, gy, n, c) => { const g = GLYPHS[n % 3]; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) if (g[j][i] === '#') cell(ctx, gx + (i - 1) * P, gy + (j - 1) * P, c); };
/** A blast that is about to land: a ring of runes, a star that fills, then a violet flower of light. `t` runs from below zero up to 55 and beyond, as the red circles do. */
export function runeBlast(ctx, x, y, r, t, clock) {
  const ry = r / 1.5, k = Math.max(0, Math.min(1, t / 55));
  if (t >= 55) { // the blast: a white flash, eight petals, a crown of thorns
    const f = Math.min(1, (t - 55) / 8);
    disc(ctx, x, y, r, ry, 'rgba(200,144,255,0.55)'); disc(ctx, x, y, r * 0.8, ry * 0.8, 'rgba(244,228,255,0.85)'); disc(ctx, x, y, r * 0.45, ry * 0.45, WHITE);
    for (let a = 0; a < 8; a++) {
      const th = a * Math.PI / 4 + clock * 0.02;
      for (let s = 1; s <= r / P - 1; s++) {
        const rr = s * P, wdt = s < r / P * 0.35 ? 3 : s < r / P * 0.7 ? 2 : 1, tone = s < r / P * 0.4 ? VIOLET[0] : s < r / P * 0.75 ? VIOLET[1] : VIOLET[2];
        for (let w = -(wdt - 1); w <= wdt - 1; w++) cell(ctx, x + Math.cos(th) * rr - Math.sin(th) * w * P - P / 2, y + (Math.sin(th) * rr + Math.cos(th) * w * P) / 1.5 - P / 2, tone);
      }
    }
    for (let a = 0; a < 16; a++) { const th = a * Math.PI / 8, rr = r * (1.05 + 0.1 * (a % 2)); cell(ctx, x + Math.cos(th) * rr - P / 2, y + Math.sin(th) * rr / 1.5 - P / 2, a % 2 ? OUTLINE : VIOLET[1]); if (a % 2 === 0) cell(ctx, x + Math.cos(th) * (rr + P) - P / 2, y + Math.sin(th) * (rr + P) / 1.5 - P / 2, GOLD); }
    if (f < 1) disc(ctx, x, y, r * 1.1, ry * 1.1, 'rgba(255,255,255,' + (0.5 * (1 - f)).toFixed(2) + ')');
    return;
  }
  const late = k > 0.7 && clock % 10 < 5, ink = late ? PINK : VIOLET[1];
  disc(ctx, x, y, r, ry, 'rgba(74,28,130,0.30)'); // the shadow of the blast, on the floor
  disc(ctx, x, y, r * k, ry * k, 'rgba(138,68,216,0.32)'); // and the light that fills it
  const n = Math.max(10, Math.round(r * 2 * Math.PI / 22)), turn = clock * 0.012;
  for (let i = 0; i < n; i++) { const th = i * Math.PI * 2 / n + turn; glyph(ctx, x + Math.cos(th) * r, y + Math.sin(th) * ry, i, i % 2 ? ink : VIOLET[2]); }
  for (let i = 0; i < 28; i++) { const th = i * Math.PI * 2 / 28 - turn * 2; if (i % 2) cell(ctx, x + Math.cos(th) * r * k - P / 2, y + Math.sin(th) * ry * k - P / 2, VIOLET[0]); } // a ring that closes in
  const arm = 2 + Math.round(k * 7); // a star in the middle that grows
  for (let s = 1; s <= arm; s++) { cell(ctx, x + s * P - P / 2, y - P / 2, VIOLET[s > arm - 2 ? 0 : 1]); cell(ctx, x - s * P - P / 2, y - P / 2, VIOLET[s > arm - 2 ? 0 : 1]); cell(ctx, x - P / 2, y + s * P * 0.66 - P / 2, VIOLET[s > arm - 2 ? 0 : 1]); cell(ctx, x - P / 2, y - s * P * 0.66 - P / 2, VIOLET[s > arm - 2 ? 0 : 1]); }
  for (let s = 1; s <= arm / 2; s++) for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) cell(ctx, x + a * s * P - P / 2, y + b * s * P * 0.66 - P / 2, VIOLET[2]);
  cell(ctx, x - P / 2, y - P / 2, WHITE);
}

// ---- the beam ----------------------------------------------------------------------------------------------------------
/** A beam through (x, y) along (dx, dy): chevrons warn of it, then a column of light with thorns on its edges. `ok(bx, by)` says whether a point is on screen. */
export function beam(ctx, x, y, dx, dy, len, w, t, clock, ok = () => true) {
  const nx = -dy, ny = dx, k = Math.max(0, Math.min(1, t / 55));
  if (t >= 55) {
    for (let u = -len; u < len; u += 16) {
      const bx = x + dx * u, by = y + dy * u;
      if (!ok(bx, by)) continue;
      const wob = Math.sin(u * 0.05 - clock * 0.4) * 3;
      for (let v = -w; v <= w; v += 8) {
        const q = Math.abs(v) / w, c = q > 0.78 ? VIOLET[2] : q > 0.5 ? VIOLET[1] : q > 0.22 ? VIOLET[0] : WHITE;
        fill(ctx, bx + nx * (v + wob) - 8, by + ny * (v + wob) - 8, 16, 16, c);
      }
      for (const s of [-1, 1]) fill(ctx, bx + nx * (w + 8) * s - 4, by + ny * (w + 8) * s - 4, 8, 8, OUTLINE);
      if (((u / 16) | 0) % 4 === 0) for (const s of [-1, 1]) { // thorns that flick in and out along both edges
        const out = 8 + ((Math.floor(clock / 3) + (u >> 4)) % 3) * 8;
        fill(ctx, bx + nx * (w + 8 + out) * s - 4, by + ny * (w + 8 + out) * s - 4, 8, 8, VIOLET[1]);
        fill(ctx, bx + nx * (w + 8 + out + 8) * s - 4, by + ny * (w + 8 + out + 8) * s - 4, 8, 8, VIOLET[2]);
      }
      if ((((u * 7 + clock * 13) | 0) % 64) < 16 && ((u / 16) | 0) % 2 === 0) fill(ctx, bx + nx * ((((u * 3) | 0) % (w * 2)) - w) - 4, by + ny * ((((u * 3) | 0) % (w * 2)) - w) - 4, 8, 8, GOLD); // gold sparks
    }
    return;
  }
  const late = k > 0.7 && clock % 10 < 5, ink = late ? PINK : VIOLET[1];
  for (let u = -len; u < len; u += 16) {
    const bx = x + dx * u, by = y + dy * u;
    if (!ok(bx, by)) continue;
    const e = Math.max(0, w * k);
    fill(ctx, bx + nx * 0 - 8, by + ny * 0 - 8, 16, 16, 'rgba(138,68,216,' + (0.06 + 0.1 * k).toFixed(2) + ')');
    for (let v = -e; v <= e; v += 16) fill(ctx, bx + nx * v - 8, by + ny * v - 8, 16, 16, 'rgba(138,68,216,' + (0.07 + 0.08 * k).toFixed(2) + ')');
    if (((u / 16) | 0) % 3 === 0) for (const s of [-1, 1]) { // chevrons along both edges, pointing the way the beam will go
      const ex = bx + nx * w * s, ey = by + ny * w * s;
      cell(ctx, ex, ey, ink); cell(ctx, ex - dx * P - nx * P * s, ey - dy * P - ny * P * s, VIOLET[2]); cell(ctx, ex - dx * P + nx * P * s, ey - dy * P + ny * P * s, VIOLET[2]);
    }
    if (((u / 16) | 0) % 2 === 0) fill(ctx, bx - 4, by - 4, 8, 8, k > 0.85 ? VIOLET[0] : VIOLET[2]); // a dashed line down the middle
  }
}

// ---- the poison pool --------------------------------------------------------------------------------------------------
/** A pool of Vesper's poison: dark violet in four clean bands, green bubbles that swell and pop, and three flowers that bloom on it. `t` starts at -40 and grows. */
export function poisonPool(ctx, x, y, r, t, clock) {
  const grow = Math.min(1, (t + 40) / 40), rr = r * grow, ry = rr / 1.5;
  if (rr < P * 2) return;
  disc(ctx, x, y, rr + P, ry + P, OUTLINE);
  disc(ctx, x, y, rr, ry, VIOLET[3]);
  disc(ctx, x + rr * 0.04, y - ry * 0.05, rr * 0.82, ry * 0.8, '#5a2496');
  disc(ctx, x - rr * 0.1, y - ry * 0.18, rr * 0.56, ry * 0.5, VIOLET[2]);
  disc(ctx, x - rr * 0.22, y - ry * 0.32, rr * 0.26, ry * 0.22, VIOLET[1]);
  for (let i = 0; i < 6; i++) cell(ctx, x - rr * 0.5 + i * P - P, y - ry * 0.62 + (i % 2) * P * 0.5, VIOLET[0]); // a shine along the top edge
  if (rr < 50) return;
  for (let b = 0; b < 5; b++) { // bubbles: swell, then pop
    const ph = (clock * 0.02 + b * 0.37) % 1, th = b * 2.4 + 0.7, bx = x + Math.cos(th) * rr * 0.55, by = y + Math.sin(th) * ry * 0.5 - ph * 10;
    if (ph < 0.8) { const s = ph < 0.3 ? 1 : 2; cell(ctx, bx, by, GREEN_DARK); if (s === 2) { cell(ctx, bx + P, by, GREEN); cell(ctx, bx, by + P, GREEN); cell(ctx, bx + P, by + P, GREEN_DARK); cell(ctx, bx, by, '#c8ff90'); } else cell(ctx, bx, by, GREEN); }
    else for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) cell(ctx, bx + i * P * 1.5, by + j * P * 1.5, '#c8ff90');
  }
  const fl = Math.max(0, Math.min(1, (t + 40) / 40 - 0.3)) / 0.7;
  if (fl > 0.3) for (let f = 0; f < 3; f++) { // three poison flowers
    const th = f * 2.1 + 0.4, fx = x + Math.cos(th) * rr * 0.62, fy = y + Math.sin(th) * ry * 0.62, h = Math.round(fl * 3);
    for (let s = 0; s < h; s++) cell(ctx, fx, fy - s * P, s % 2 ? GREEN : GREEN_DARK);
    const top = fy - h * P;
    if (fl > 0.6) { for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) cell(ctx, fx + i * P, top + j * P, VIOLET[1]); cell(ctx, fx, top, clock % 40 < 20 ? PINK : GOLD); }
    else cell(ctx, fx, top, VIOLET[2]);
  }
}
