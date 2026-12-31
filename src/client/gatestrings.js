// The strings that hold a gate of the town shut: from its top up into the sky. When the last of them is cut inside they
// shake, let go, and come down in loops in front of the gate as it swings open. Drawing only.

const { round, sin, abs, min } = Math, D = 4, snap = v => round(v / D) * D;
const TIE = [-0.86, -0.5, -0.17, 0.2, 0.55, 0.9], LEAN = [-70, -26, -44, 38, 20, 66];
const put = (ctx, x, y, c, dark = true) => { if (y < -8 || y > 648 || x < -8 || x > 968) return; if (dark) { ctx.fillStyle = '#4a3028'; ctx.fillRect(x + D, y + D, D, D); } ctx.fillStyle = c; ctx.fillRect(x, y, D, D); };

/** (x, y): the foot of the gate on the screen; half its width, its height; `k` ticks since they were cut (-1: still tied). */
export function gateStrings(ctx, x, y, half, high, k, clock) {
  TIE.forEach((u, i) => {
    const go = k < 0 ? 0 : k - 6 - i * 5, ax = x + u * half, ay = y - high + abs(u) * 60; // (the ends are tied along the top)
    if (go <= 0) { const pull = k >= 0 ? sin(k * 1.9 + i) * 5 : sin(clock / 40 + i * 2) * 2; for (let n = 0; n < 170; n++) { const v = n / 60, yy = snap(ay - n * D); if (yy < -8) break; put(ctx, snap(ax + LEAN[i] * v + pull * sin(v * 3)), yy, (n + (clock >> 2)) % 41 === 0 ? '#fff6c0' : n % 6 === 0 ? '#b0945c' : '#e0c890'); } if (k < 0 || k % 4 < 2) for (let n = -2; n < 3; n++) put(ctx, snap(ax) + n * D, snap(ay), '#c23c62'); return; }
    const fall = go * go * 0.55; // the whole string comes down, curling
    for (let n = 0; n < 90; n++) { const yy = ay - n * 7 + fall * 1.2; if (yy > y + 22 + i * 3 || yy < -8) continue; put(ctx, snap(ax + LEAN[i] * n * 0.012 + sin(n * 0.24 + go * 0.2 + i) * min(26, go * 1.6)), snap(yy), n % 6 === 0 ? '#b0945c' : '#e0c890'); }
    if (go > 16) for (let n = 0; n < min(44, (go - 16) * 3); n++) { const a = n * 0.42 + i; put(ctx, snap(ax + Math.cos(a) * (12 + n * 0.5)), snap(y + 24 + (i % 3) * 7 + sin(a) * (4 + n * 0.12)), n % 5 === 0 ? '#b0945c' : '#e0c890'); }
  });
}