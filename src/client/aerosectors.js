// How each sector of the sky city looks (sim/aeroplan.js): its floor, water, lawns and roads, and its own towers,
// homes, plants, lamps and street things. Nothing here is a box: stones, bulbs, domes and ragged heaps only.

const lot = (a, b) => { let h = Math.imul((a | 0) * 374761393 + (b | 0) * 668265263, 1274126177); h = Math.imul(h ^ (h >>> 13), 1911520717); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const mod = (v, m) => ((v % m) + m) % m;
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, k) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); };

// water: [glint, ripple, deep, shallow]; lawn: [kerb, edge, speck, fleck, tuft, light, dark, middle]; chart: [floor, road, tower]
export const LOOK = {
  harbour: { water: ['#e0ffff', '#c8fcff', '#1494d0', '#30c0f0'], lawn: ['#f4faff', '#2c8c30', '#ffffff', '#ffe870', '#90ee48', '#74dc38', '#48bc28', '#5cd02c'], chart: ['#e8f4fe', '#68c8f0', '#48a8f8'] },
  old: { water: ['#d0f4e8', '#a0e0d0', '#2c7c90', '#3898a8'], lawn: ['#d8c498', '#4c7428', '#f8e8c0', '#e04838', '#a0c850', '#8cbc40', '#689428', '#7cac34'], chart: ['#f0dcb0', '#b07840', '#c8503c'] },
  works: { water: ['#c8f8a0', '#a8e870', '#3c7c50', '#58a050'], lawn: ['#b8a078', '#4c5468', '#c8d0dc', '#e8a020', '#8c94a4', '#7c8494', '#646c7c', '#707888'], chart: ['#8c9ab0', '#3c4452', '#e87830'] },
  glass: { water: ['#e8fff4', '#b8f4e0', '#20947c', '#38b498'], lawn: ['#e8f0d8', '#28702c', '#ffffff', '#ff90c0', '#a8e860', '#58c440', '#349828', '#46ae34'], chart: ['#b8e4a8', '#f4f8e8', '#288c48'] },
  lagoon: { water: ['#e0fff8', '#a0fce8', '#0c8ca0', '#14acb8'], lawn: ['#f8e8b8', '#c8a058', '#ffffff', '#ff8860', '#fff0c0', '#f4dca0', '#e0c078', '#ecd08c'], chart: ['#d8a868', '#78502c', '#20a098'] },
  market: { water: ['#fff0fc', '#e8d0ff', '#7048b8', '#9068d8'], lawn: ['#fff0e0', '#a82c68', '#ffffff', '#ffe048', '#ff98c0', '#f874a8', '#d84c88', '#e86098'], chart: ['#ffd0c8', '#c83848', '#ff5890'] },
  night: { water: ['#80f8ff', '#ff70e0', '#14104c', '#1c1868'], lawn: ['#5c48a8', '#180c38', '#80f8ff', '#ff70e0', '#9c70f0', '#40307c', '#2c2058', '#362868'], chart: ['#34306c', '#ff58d0', '#40f0f8'] },
};

// ---- smooth lumpy noise, for patches, sector borders and water ----
export function noise(x, y, size, salt = 0) {
  const u = x / size, v = y / size, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b);
  const at = (p, q) => lot(p + salt * 57, q - salt * 31);
  return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t;
}

// ---- the floors, one dot at a time (i, j are dots; x, y are the world) ----
/** A patch of irregular stones: which one this dot is in, how far from its middle and how close to its edge. */
function stones(i, j, size, wide = 1) {
  const u0 = i / wide, gi = Math.floor(u0 / size), gj = Math.floor(j / size);
  let a = 1e9, b = 1e9, id = 0, dx = 0, dy = 0;
  for (let u = gi - 1; u <= gi + 1; u++) for (let v = gj - 1; v <= gj + 1; v++) {
    const x = u0 - (u + 0.15 + lot(u, v) * 0.7) * size, y = j - (v + 0.15 + lot(v, u + 7) * 0.7) * size, d = Math.hypot(x, y);
    if (d < a) { b = a; a = d; id = u * 131 + v; dx = x; dy = y; } else if (d < b) b = d;
  }
  return { id, gap: b - a, d: a, dx, dy };
}
const pick = (list, k) => list[Math.floor(k * list.length) % list.length];
const FLOOR = {
  harbour(x, y, i, j) { // smooth white pebbles
    const s = stones(i, j, 11);
    if (s.gap < 0.9) return '#c4e0f4';
    return lot(s.id, 3) < 0.5 ? '#eef8fe' : '#e2f2fc';
  },
  old(x, y, i, j) {
    const s = stones(i, j, 8);
    if (s.gap < 1) return '#c4a878';
    return lot(s.id, 3) < 0.5 ? '#f0dcae' : '#e6cc98';
  },
  works(x, y, i, j) { // hammered iron plates, any shape but square
    const s = stones(i, j, 13);
    if (s.gap < 1) return '#56627a';
    return lot(s.id, 5) < 0.5 ? '#98a4bc' : '#8c98ae';
  },
  glass(x, y, i, j) {
    const s = stones(i, j, 14);
    if (s.d < 3.6 && s.gap > 3) return '#e4f0d4';
    return noise(i, j, 8, 4) > 0.58 ? '#74bc60' : '#8cd070';
  },
  lagoon(x, y, i, j) { // warm sand in wind ripples
    const band = mod(j + noise(i, j, 26, 6) * 30, 9);
    return band < 1.2 ? '#d4a468' : '#e8c080';
  },
  market(x, y, i, j) { // loose cobbles, peach drifting into pink
    const s = stones(i, j, 9);
    if (s.gap < 1) return '#fff4e8';
    return noise(i, j, 34, 9) + (lot(s.id, 8) - 0.5) * 0.35 > 0.5 ? '#ffcaa8' : '#ffb2c0';
  },
  night(x, y, i, j) {
    const s = stones(i, j, 12);
    if (s.gap < 1) return noise(i, j, 20, 10) > 0.68 ? '#6c50c8' : '#1c1844';
    if (lot(i, j) < 0.0018) return '#80f8ff';
    return lot(s.id, 2) < 0.5 ? '#34306c' : '#2e2a62';
  },
};
export const floorDot = (sector, x, y, i, j) => (FLOOR[sector] ?? FLOOR.harbour)(x, y, i, j);

/** A road: `d` units from its middle, `along` units from where it starts. */
export function roadDot(sector, d, along, i, j) {
  const s = Math.floor(along / 8), a = Math.floor(d / 8); // in dots: along it, and out from the middle (0..13)
  const edge = a >= 12;
  if (sector === 'old') {
    if (edge) return '#8c6434';
    const c = stones(s, a, 6);
    return c.gap < 0.9 ? '#b88c48' : lot(c.id, 4) < 0.5 ? '#f4c460' : '#e8b450';
  }
  if (sector === 'works') { // a gravel bed with two bright rails
    if (a === 6) return '#e8f0fc';
    if (edge) return '#c88c28';
    return Math.hypot(mod(s, 6) - 3, a - 2) < 1.6 ? '#8c5c38' : '#586070';
  }
  if (sector === 'glass') return edge ? '#3c8c34' : '#f0ecd4';
  if (sector === 'lagoon') return edge ? '#fff0cc' : noise(s, a, 5, 12) > 0.6 ? '#bc8448' : '#a87038';
  if (sector === 'market') {
    if (edge) return '#fff0d8';
    return Math.hypot(mod(s, 11) - 5, a - 4) < 2.5 ? '#ffe048' : '#d84858';
  }
  if (sector === 'night') {
    if (edge) return '#ff58d0';
    return a < 2 && mod(s, 12) < 6 ? '#40f0f8' : '#14102c';
  }
  if (edge) return '#48b8e8';
  return a >= 10 ? '#ffffff' : '#bcecfc';
}

// ---- the standing things ----
export function sectorArt({ R, art, put, fill, P }) {
  /** One row of a rounded body, lit from the left, with a deep coloured rim. */
  const row = (x, y, half, c, u = 0) => {
    for (let dx = -half; dx <= half; dx++) {
      const k = (dx + u) / Math.max(1, half);
      R(x + dx, y, 1, 1, Math.abs(dx) >= half - 1 ? mix(c, '#181038', 0.55) : k < -0.6 ? mix(c, '#ffffff', 0.18) : k < -0.25 ? mix(c, '#ffffff', 0.45) : k > 0.45 ? mix(c, '#181038', 0.28) : c);
    }
  };
  /** A lump: round, but never quite. */
  const blob = (cx, cy, rx, ry, c, rag = 0.1) => {
    const seed = Math.round(cx * 7 + cy * 13 + rx);
    for (let y = -ry - 2; y <= ry + 2; y++) for (let x = -rx - 2; x <= rx + 2; x++) {
      const a = Math.atan2(y / ry, x / rx), edge = 1 + rag * (noise(a * 3 + 10, seed, 1, 3) - 0.5) * 2, d = Math.hypot(x / (rx + 0.3), y / (ry + 0.3)) / edge;
      if (d > 1) continue;
      const lit = Math.hypot(x / rx + 0.38, y / ry + 0.42);
      R(cx + x, cy + y, 1, 1, d > 0.83 && y > -ry * 0.3 ? mix(c, '#181038', 0.5) : d > 0.86 ? mix(c, '#181038', 0.3) : lit < 0.34 ? mix(c, '#ffffff', 0.55) : lit < 0.72 ? mix(c, '#ffffff', 0.18) : y > ry * 0.42 ? mix(c, '#181038', 0.22) : c);
    }
  };
  /** A tall shape of any outline: `half(t)` is its half width, t going from 0 at the top to 1 at the foot. */
  const body = (x, base, h, half, c, lean = 0) => {
    for (let k = 0; k < h; k++) {
      const t = k / h, wide = Math.max(2, Math.round(half(t) + Math.sin(k * 0.23 + h) * 1.1));
      row(x + Math.round(Math.sin(t * Math.PI * 1.3) * lean), base - h + k, wide, c);
    }
  };
  /** A cap: the top of a dome, with a ragged or scalloped lip. */
  const dome = (x, y, rx, ry, c, lip = 0) => {
    for (let k = 0; k < ry; k++) row(x, y - ry + k + 1, Math.max(2, Math.round(rx * Math.sqrt(1 - ((ry - 1 - k) / ry) ** 2))), c);
    if (lip) for (let dx = -rx + 3; dx <= rx - 3; dx += 7) blob(x + dx, y + 1, 4, lip, c, 0.15);
  };
  const port = (x, y, r, glass, rim) => { // a narrow arched window with a glint in it
    const shape = [1, r - 1, r, r, r, r, r, r, r - 1];
    shape.forEach((w, k) => R(x - w - 1, y - 5 + k, w * 2 + 3, 1, rim));
    R(x - 1, y - 6, 3, 1, rim);
    shape.forEach((w, k) => { if (k < 8) R(x - Math.max(0, w - 1), y - 4 + k, Math.max(0, w - 1) * 2 + 1, 1, glass); });
    R(x - 1, y - 2, 1, 4, mix(glass, '#ffffff', 0.6));
  };
  const door = (x, base, r, c, rim) => { dome(x, base - r, r + 3, r + 3, rim); for (let k = 0; k < r; k++) row(x, base - r + k, r + 3, rim); dome(x, base - r + 1, r, r + 1, c); for (let k = 2; k < r; k++) row(x, base - r + k, r, c); };
  const stalk = (x, y, h, wide, c, bend = 0) => { for (let k = 0; k < h; k++) row(x + Math.round(Math.sin(k / h * 2.2) * bend), y - k, wide, c); };
  /** Round windows dotted up a tower, never in straight rows. */
  const lights = (x, base, h, half, colours, seed, every = 26) => {
    for (let y = base - h + 16, n = 0; y < base - 34; y += every, n++) {
      const t = (y - (base - h)) / h, wide = half(t) - 9, count = Math.max(1, Math.round(wide / 9));
      for (let k = 0; k < count; k++) {
        const u = count === 1 ? (n % 2 ? 0.35 : -0.35) : k / (count - 1) * 2 - 1 + (n % 2 ? 0.18 : -0.18);
        port(x + Math.round(u * wide * 0.85), y + Math.round((lot(k + seed, n) - 0.5) * 7), 3, pick(colours, lot(n + seed, k)), '#3c2850');
      }
    }
  };

  const TOWER = {
    old(x, base, w, h) { // a fat stone bell with a curling red hat
      const half = t => (w >> 1) * (0.72 + 0.34 * t * t);
      body(x, base, h, half, '#e4c490');
      lights(x, base, h, half, ['#ffd060', '#4c3850', '#4c3850'], w);
      for (let dx = -Math.round(half(0)); dx <= half(0); dx += 8) blob(x + dx, base - h, 4, 4, '#f0d8a8');
      const rh = Math.round(Math.min(84, w)), rw = Math.round(half(0)) + 4;
      for (let k = 0; k < rh; k++) row(x + Math.round(Math.sin((1 - k / rh) ** 3 * 2.6) * 9), base - h - rh - 2 + k, Math.max(2, Math.round(rw * (k / rh) ** 0.75 + 1)), k % 7 > 4 ? '#b84434' : '#dc5c40');
      blob(x + 5, base - h - rh - 4, 5, 5, '#f8c830');
      if (w >= 40) { const cy = base - h + Math.round(h * 0.2), r = w >> 3; blob(x, cy, r + 3, r + 3, '#a87840', 0.04); blob(x, cy, r, r, '#fff8e0', 0.02); R(x, cy - r + 2, 2, r - 1, '#281c30'); R(x, cy, r - 3, 2, '#281c30'); }
      door(x, base, 9, '#8c4c2c', '#f0d8a8');
    },
    works(x, base, w, h) { // boilers stacked on a waist, with pipes curling round them
      const half = t => (w >> 1) * (0.62 + 0.2 * Math.sin(t * Math.PI * 2.5) ** 2 + 0.18 * t);
      body(x, base, h, half, '#8c98ac');
      const r = Math.round(w * 0.56);
      blob(x, base - h + Math.round(r * 0.7), r, Math.round(r * 0.8), '#98a4b8', 0.05);
      blob(x, base - Math.round(h * 0.4), Math.round(r * 0.95), Math.round(r * 0.7), '#a89484', 0.05);
      for (const y of [base - h + Math.round(r * 0.7), base - Math.round(h * 0.4)]) for (let u = -1; u <= 1.001; u += 0.09) blob(x + Math.round(u * r * 0.95), y + Math.round(Math.sqrt(1 - u * u * 0.9) * 7), 3, 3, '#e87830');
      stalk(x - (w >> 2), base - h + 4, 30, Math.max(4, w >> 3), '#6c7488', -4); blob(x - (w >> 2), base - h - 27, Math.max(6, w >> 2), 5, '#e87830');
      for (let t = 0; t < 1; t += 0.025) blob(x + Math.round((w >> 1) + 5 + Math.sin(t * 7) * 6), base - Math.round(h * 0.75 * (1 - t)), 4, 4, '#b87840', 0.02);
      for (let u = -2; u <= 2; u++) blob(x + Math.round(u * w * 0.24), base - 5, Math.round(w * 0.18) + 4, 7, u % 2 ? '#e8b020' : '#545c70');
      port(x, base - 18, 7, '#ffb040', '#3c4458');
    },
    glass(x, base, w, h) { // a string of glass bubbles with a garden bursting out between them
      const n = Math.max(2, Math.round(h / (w * 0.75))), step = h / n;
      stalk(x, base, h - 8, Math.max(5, w >> 3), '#8c6438');
      for (let f = 0; f < n; f++) {
        const cy = base - Math.round(step * (f + 0.5)), rx = Math.round((w >> 1) * (1 - f * 0.07)), ry = Math.round(step * 0.56);
        blob(x, cy, rx, ry, '#b8f0e0', 0.03);
        for (let k = -1; k <= 1; k++) blob(x + k * Math.round(rx * 0.45), cy + Math.round(ry * 0.3), Math.round(rx * 0.24), Math.round(ry * 0.34), k ? '#48b438' : '#2c9438', 0.25);
        for (let k = 0; k < 5; k++) R(x - rx + 5 + Math.floor(lot(f, k) * (rx * 2 - 10)), cy + Math.floor(lot(k, f) * ry * 0.5), 2, 2, pick(['#ff80b8', '#ffe048', '#ffffff'], lot(k, f + 3)));
        for (let k = -2; k <= 2; k++) blob(x + Math.round(k * rx * 0.45), cy + ry - 1 + Math.round(Math.abs(k) * -3), 6, 5, '#38a83c', 0.3);
      }
      for (const [dx, dy, r] of [[-0.3, 0, 0.26], [0.28, -2, 0.28], [0, -0.2, 0.32]]) blob(x + Math.round(dx * w), base - h - 2 + (dy < -1 ? -2 : Math.round(dy * w)), Math.round(r * w), Math.round(r * w * 0.8), '#48b438', 0.25);
      door(x, base, 9, '#8c6438', '#e8f8e0');
    },
    lagoon(x, base, w, h) { // a bent trunk carrying shell-shaped caps
      const trunk = Math.max(7, w >> 2), lean = Math.round(w * 0.16);
      body(x, base, h, t => trunk + (t > 0.85 ? (t - 0.85) * w * 1.6 : 0), '#c89058', lean);
      for (let k = 12; k < h; k += 11) row(x + Math.round(Math.sin(k / h * Math.PI * 1.3) * lean), base - h + k, trunk - 2, '#a87040');
      const n = Math.max(2, Math.round(h / 52));
      for (let f = n; f >= 1; f--) {
        const t = 1 - f / (n + 0.6), rx = Math.round((w >> 1) * (0.55 + 0.45 * t) + 9), cx = x + Math.round(Math.sin(t * Math.PI * 1.3) * lean), cy = base - h + Math.round(t * h);
        port(cx + (f % 2 ? 4 : -4), cy + 9, 4, '#ffd070', '#3c2414');
        dome(cx, cy, rx, Math.round(rx * 0.42), '#24aca0', 4);
      }
      const top = x + Math.round(Math.sin(0) * lean);
      dome(top, base - h + 2, (w >> 2) + 9, (w >> 2) + 8, '#1c9890', 4); blob(top, base - h - (w >> 2) - 10, 4, 4, '#f0c030');
      door(x + Math.round(Math.sin(Math.PI * 1.3 * 0.92) * lean), base, 8, '#6c4420', '#e8c080');
    },
    market(x, base, w, h) { // swelling striped drums under an onion
      const tint = ['#f04878', '#8858d0', '#28a8b8'][w % 3], half = t => (w >> 1) * (0.78 + 0.2 * Math.abs(Math.sin(t * Math.PI * Math.max(2, Math.round(h / 60)))));
      body(x, base, h, half, '#fff0dc');
      for (let k = 0; k < h; k++) { const t = k / h, wide = Math.round(half(t)) - 2; for (const s of [-0.85, -0.3, 0.25, 0.8]) { const a = Math.round(s * wide), b = Math.round((s + 0.24) * wide); R(x + a, base - h + k, Math.max(1, b - a), 1, s > 0.5 ? mix(tint, '#181038', 0.25) : tint); } }
      const n = Math.max(2, Math.round(h / 60));
      for (let f = 1; f < n; f++) { const t = f / n, y = base - h + Math.round(t * h), wide = Math.round(half(t)) + 6, c = pick(['#ffc828', '#f04878', '#38c0b0'], f / 3); for (let dx = -wide; dx <= wide; dx += 7) blob(x + dx, y + Math.round(Math.sqrt(Math.max(0, 1 - (dx / wide) ** 2)) * 6), 5, 5, (dx / 7) % 2 ? '#fff0dc' : c, 0.08); }
      const r = (w >> 1) + 3;
      blob(x, base - h - Math.round(r * 0.6), r, Math.round(r * 0.78), '#f8b820', 0.03);
      body(x, base - h - Math.round(r * 1.2), Math.round(r * 0.8), t => 2 + t * t * r * 0.5, '#f8b820');
      blob(x, base - h - Math.round(r * 2.05), 4, 4, tint);
      door(x, base, 10, '#8c2c58', '#ffc828');
    },
    night(x, base, w, h) { // a tall glowing seed pod, ringed with light
      const half = t => (w >> 1) * (0.2 + 0.95 * Math.sin((0.08 + t * 0.78) * Math.PI) ** 0.7);
      body(x, base, h, half, '#2c2468', w % 2 ? 5 : -5);
      const neon = w % 2 ? '#40f0f8' : '#ff58d0';
      for (let k = 0; k < h * w / 320; k++) { const y = base - 30 - Math.floor(lot(k, w) * (h - 46)), t = (y - base + h) / h; blob(x + Math.round((lot(w, k) - 0.5) * half(t) * 1.3), y, 3, 3, pick(['#40f0f8', '#ff58d0', '#ffe860', '#a8ff60'], lot(k, h)), 0.05); }
      for (const t of [0.28, 0.62]) { const wide = Math.round(half(t)) + 5, y = base - h + Math.round(t * h); for (let dx = -wide; dx <= wide; dx++) R(x + dx, y + Math.round(Math.sqrt(Math.max(0, 1 - (dx / wide) ** 2)) * 9), 2, 3, neon); }
      stalk(x, base - h + 6, 24, 2, '#a8a0f0', 3); blob(x + 2, base - h - 22, 5, 5, neon);
      for (let u = -1; u <= 1; u++) blob(x + u * Math.round(w * 0.3), base - 5, Math.round(w * 0.2) + 4, 6, '#3c3488');
      door(x, base, 9, '#40f0f8', '#100c30');
    },
  };

  const HOUSE = {
    old(v) { body(38, 56, 30, t => 23 + t * 4, '#f4e0b8'); dome(38, 30, 33, 22, ['#d8583c', '#b84438', '#e07c3c'][v], 3); stalk(55, 16, 12, 3, '#b89870'); port(23, 40, 4, '#ffd060', '#8c5c30'); port(53, 45, 3, '#4c3850', '#8c5c30'); door(37, 56, 6, '#8c4c2c', '#8c5c30'); },
    works(v) { dome(38, 52, 30, 30, ['#909cb0', '#a08878', '#80a098'][v]); for (let u = -1; u <= 1.001; u += 0.12) blob(38 + Math.round(u * 28), 50 + Math.round(Math.sqrt(1 - u * u * 0.9) * 4), 4, 4, '#545c70'); for (let t = 0; t <= 1.001; t += 0.1) blob(38 + Math.round(Math.cos(Math.PI * (1 + t)) * 18), 52 + Math.round(Math.sin(Math.PI * (1 + t)) * 24), 2, 2, '#dce4f0'); stalk(54, 28, 20, 3, '#6c7488', 3); blob(56, 7, 6, 3, '#e87830'); door(38, 55, 8, '#e8a020', '#3c4458'); },
    glass(v) { dome(38, 50, 32, 30, '#c0f0e0'); for (const s of [-0.55, 0.55]) for (let t = 0; t <= 1; t += 0.05) R(38 + Math.round(s * 32 * Math.cos(t * 1.5)), 50 - Math.round(Math.sin(t * 1.5) * 29), 2, 2, '#f4fffc'); for (let x = 9; x < 70; x += 8) { blob(x, 52, 6, 5, '#48b438', 0.3); R(x, 47 + (x % 4), 2, 2, pick(['#ff80b8', '#ffe048', '#ffffff'], lot(x, v))); } door(38, 56, 7, '#8c6438', '#f4f8e8'); },
    lagoon(v) { for (const x of [18, 38, 58]) stalk(x, 58, 12, 2, '#6c4420', x === 38 ? 0 : x < 38 ? -2 : 2); blob(38, 40, 23, 13, '#d8a868', 0.05); dome(38, 33, 33, 24, ['#e8c060', '#d8a848', '#f0d078'][v], 5); for (let k = 0; k < 40; k++) R(10 + Math.floor(lot(k, v) * 54), 16 + Math.floor(lot(v, k) * 18), 1, 4, '#b08028'); door(36, 52, 6, '#3c2414', '#a87040'); port(54, 42, 3, '#ffd070', '#8c5c30'); },
    market(v) { const c = ['#f04878', '#28a8b8', '#8858d0'][v]; for (const x of [14, 62]) stalk(x, 55, 30, 2, '#8c5c30', x < 38 ? -3 : 3); blob(38, 47, 27, 10, '#fff0dc', 0.08); for (let x = 16; x < 64; x += 8) blob(x, 39, 5, 5, pick(['#f04848', '#ffc828', '#58c838', '#ff9830'], lot(x, v))); dome(38, 26, 34, 20, c, 4); for (const s of [-0.6, 0, 0.6]) for (let t = 0; t < 1; t += 0.08) blob(38 + Math.round(s * 34 * t), 7 + Math.round(t * 18), 2, 2, '#fff0dc'); blob(38, 5, 4, 4, '#ffc828'); },
    night(v) { const c = ['#40f0f8', '#ff58d0', '#ffe860'][v]; blob(38, 37, 28, 20, '#342c74', 0.05); for (let t = 0; t < 1; t += 0.04) R(10 + Math.round(t * 56), 36 + Math.round(Math.sin(t * Math.PI) * 8), 3, 3, c); port(22, 33, 4, c, '#100c30'); port(52, 26, 3, c, '#100c30'); door(38, 56, 7, c, '#100c30'); stalk(38, 18, 12, 1, '#a8a0f0', 2); blob(40, 5, 3, 3, c); },
  };

  const TREE = {
    old(r, x, y) { stalk(x, y, 9, 2, '#7c4c28'); body(x, y - 7, r * 3, t => 1 + r * 0.62 * Math.sin(Math.PI * (t * 0.86 + 0.06)) ** 0.7, '#3c8434'); for (let k = 0; k < r; k++) blob(x + Math.round((lot(k, r) - 0.5) * r * 0.7), y - 14 - Math.floor(lot(r, k) * r * 2.4), 2, 3, '#58a040', 0.2); },
    works(r, x, y) { stalk(x, y, r * 2, 4, '#8c98ac', 3); blob(x + 1, y - r * 2 - 5, 9, 8, '#e87830', 0.05); blob(x + 1, y - r * 2 - 11, 6, 3, '#3c4458'); blob(x, y - 2, 9, 4, '#5c6478'); for (let t = 0; t <= 1; t += 0.12) blob(x + Math.round(t * 13), y - r - Math.round(Math.sin(t * 3) * 5), 2, 2, '#b87840'); blob(x + 14, y - r, 3, 3, '#e04848'); },
    glass(r, x, y) { stalk(x, y, r + 6, 2, '#8c5c38', 2); const c = r % 2 ? '#ff94c4' : '#48b438'; for (const [dx, dy, k] of [[-0.7, -1.4, 0.8], [0.7, -1.5, 0.75], [0, -2.1, 0.9], [0.1, -1.2, 0.7]]) blob(x + Math.round(dx * r), y + Math.round(dy * r), Math.round(k * r), Math.round(k * r), c, 0.25); for (let k = 0; k < 8; k++) R(x - r + Math.floor(lot(k, r) * r * 2), y - r * 3 + Math.floor(lot(r, k) * r * 2), 2, 2, '#ffffff'); },
    lagoon(r, x, y) { const top = y - r * 3, bend = Math.round(r * 0.5); for (let k = 0; k < r * 3; k++) row(x + Math.round(Math.sin(k / (r * 3) * 1.6) * bend), y - k, 2 + (k % 5 === 0 ? 1 : 0), '#b88448'); const tx = x + bend; for (const [dx, dy] of [[-1.5, 0.5], [-1.2, -0.6], [0, -1.1], [1.2, -0.5], [1.5, 0.6]]) for (let t = 0.1; t <= 1; t += 0.11) blob(tx + Math.round(dx * r * t), top + Math.round(dy * r * t + 0.7 * r * t * t), Math.max(2, Math.round((1 - t) * 6)), Math.max(2, Math.round((1 - t) * 4)), '#2ca448', 0.3); blob(tx - 2, top + 3, 3, 3, '#a86828'); blob(tx + 3, top + 4, 3, 3, '#a86828'); },
    market(r, x, y) { stalk(x, y, r + 8, 2, '#8c5c30', -2); blob(x, y - r * 2 - 5, r, r + 1, r % 2 ? '#38b8a0' : '#9868d8', 0.14); for (const [dx, dy] of [[-0.7, 0.6], [0.6, 0.9], [0.1, -0.2]]) { R(x + Math.round(dx * r), y - r * 2 - 5 + Math.round(dy * r), 1, 5, '#5c1c48'); blob(x + Math.round(dx * r), y - r * 2 + Math.round(dy * r) + 1, 3, 3, '#ffc828'); } },
    night(r, x, y) { const c = r % 2 ? '#40f0f8' : '#ff58d0'; for (const [dx, tall, wide] of [[-8, r * 1.6, 5], [8, r * 1.3, 4], [0, r * 2.7, 6]]) body(x + dx, y, Math.round(tall), t => 1 + wide * Math.sin(Math.PI * (t * 0.7 + 0.04)), c, dx / 3); blob(x, y, 15, 4, '#6c50c8', 0.2); },
  };

  const LAMP = {
    old() { stalk(9, 40, 28, 2, '#3c3040', 2); blob(10, 9, 6, 7, '#ffd060', 0.03); blob(10, 2, 7, 3, '#3c3040'); blob(9, 40, 5, 3, '#3c3040'); },
    works() { stalk(9, 40, 28, 2, '#6c7488'); blob(9, 9, 7, 7, '#ffa030', 0.03); for (let k = -7; k <= 7; k++) R(9 + k, 9 + Math.round(Math.cos(k / 4) * 2), 1, 1, '#1c2030'); blob(9, 40, 6, 3, '#e87830'); },
    glass() { stalk(9, 40, 30, 1, '#2c8c34', 3); for (let k = 0; k < 6; k++) blob(9 + Math.round(Math.cos(k * 1.05) * 5), 9 + Math.round(Math.sin(k * 1.05) * 5), 3, 3, '#ff94c4', 0.2); blob(9, 9, 4, 4, '#fff088'); blob(4, 28, 4, 2, '#48b438'); },
    lagoon() { stalk(9, 40, 26, 2, '#8c5c30', -2); blob(9, 14, 6, 4, '#c09050'); },
    market() { stalk(4, 40, 38, 1, '#8c5c30'); for (let k = 0; k < 8; k++) R(5 + k, 3 + (k > 5 ? 1 : 0), 1, 1, '#5c1c48'); blob(12, 15, 6, 8, '#f04848', 0.04); blob(12, 7, 4, 2, '#ffc828'); blob(12, 23, 4, 2, '#ffc828'); },
    night() { stalk(9, 40, 32, 1, '#6c50c8', -3); blob(9, 8, 6, 7, '#40f0f8', 0.12); blob(9, 40, 5, 3, '#ff58d0'); },
  };

  /** A seat: a cushion on two curved feet, or a plank of a mushroom cap. */
  const seat = (c, foot) => { for (const x of [16, 40]) stalk(x, 51, 9, 2, foot); blob(28, 40, 20, 5, c, 0.1); blob(28, 33, 17, 4, mix(c, '#ffffff', 0.15), 0.14); };
  const pot = (c, plants, v, flowers) => { blob(28, 44, 17, 8, c, 0.08); for (let k = 0; k < 7; k++) blob(14 + k * 5, 35 - (k % 3) * 3, 5, 5, plants, 0.3); for (let k = 0; k < 7; k++) blob(14 + Math.floor(lot(k, v) * 28), 26 + Math.floor(lot(v, k) * 13), 2, 2, pick(flowers, lot(k, v + 4))); };
  const DECOR = { // planter, bench, column, kiosk
    old: {
      planter(v) { pot('#d8bc8c', '#3c8434', v, ['#e83838', '#f8e048', '#e83838']); },
      bench() { seat('#a86c38', '#3c3040'); },
      column(v) { blob(28, 47, 12, 5, '#c8a878'); if (v) { body(28, 46, 36, t => 2 + t * 4, '#e8cc9c'); blob(28, 10, 4, 4, '#f8c830'); } else { body(28, 46, 24, t => 4 + t * 4, '#8cb4a0'); blob(28, 18, 6, 6, '#8cb4a0'); for (let k = 0; k < 8; k++) blob(34 + k, 24 - k * 2, 2, 2, '#8cb4a0'); } },
      kiosk() { blob(28, 43, 16, 10, '#c8a878', 0.08); for (let k = 0; k < 11; k++) blob(14 + k * 3, 39 + (k % 2) * 6, 3, 2, '#e8d0a0'); blob(28, 35, 12, 4, '#2c5460', 0.04); for (const x of [15, 41]) stalk(x, 36, 18, 2, '#8c5c30'); dome(28, 20, 22, 14, '#d8583c', 3); },
    },
    works: {
      planter(v) { for (const [x, y, r] of [[16, 42, 10], [37, 44, 9], [24 + v * 5, 28, 8]]) { blob(x, y, r, r - 1, '#c89048', 0.05); blob(x, y - r + 4, r - 2, 2, '#e8b870'); for (let k = -r + 2; k < r - 1; k++) R(x + k, y + 2 + Math.round(Math.sin(k / r * 2) * 2), 1, 2, '#6c3c18'); } },
      bench() { seat('#b87840', '#5c6478'); for (let x = 11; x < 48; x += 7) blob(x, 40, 2, 2, '#e8a870'); },
      column(v) { stalk(28, 48, 34, 5, '#8c98ac', 3); blob(28, 49, 11, 4, '#5c6478'); const c = ['#e04848', '#e8b020', '#48a0e0'][v]; blob(29, 14, 10, 10, c, 0.03); blob(29, 14, 6, 6, '#282c38'); blob(29, 14, 2, 2, c); },
      kiosk(v) { blob(28, 36, 19, 17, '#7c889c', 0.08); port(28, 30, 9, '#0c2018', '#545c70'); for (let k = -6; k <= 6; k++) R(28 + k, 30 + Math.round(Math.sin(k * 0.9 + v) * 4), 2, 2, '#60ff80'); blob(21, 45, 3, 3, '#ff5050'); blob(34, 46, 3, 3, '#ffd030'); stalk(42, 24, 16, 3, '#b87840', 3); },
    },
    glass: {
      planter(v) { pot('#d87848', '#48b438', v, ['#ff80b8', '#ffe048', '#b080ff']); },
      bench() { seat('#c89058', '#6c4420'); for (let x = 12; x < 48; x += 9) blob(x, 30, 3, 2, '#48b438', 0.3); },
      column() { for (const s of [-1, 1]) for (let k = 0; k < 46; k += 2) blob(28 + Math.round(Math.sin(k / 7) * 8 * s), 50 - k, 2, 2, '#2c9438'); for (let k = 0; k < 14; k++) { blob(28 + Math.round(Math.sin(k * 3 / 7) * 8 * (k % 2 ? 1 : -1)), 48 - k * 3, 4, 3, '#48b438', 0.3); if (k % 3 === 0) blob(24 + Math.floor(lot(k, 4) * 9), 47 - k * 3, 2, 2, '#ff80b8'); } },
      kiosk() { blob(28, 40, 17, 12, '#a87848', 0.07); dome(28, 30, 24, 20, '#58c440', 4); door(28, 52, 6, '#6c4420', '#c89058'); port(17, 40, 3, '#c0f0e0', '#3c2414'); },
    },
    lagoon: {
      planter(v) { for (const [x, y] of [[16, 41], [32, 45], [42, 37 + v * 3]]) { blob(x, y, 8, 10, '#b87c40', 0.04); for (const dy of [-4, 4]) for (let k = -7; k <= 7; k++) R(x + k, y + dy + Math.round(Math.cos(k / 5) * 2), 1, 1, '#3c3c48'); blob(x, y - 8, 5, 2, '#e8c080'); } },
      bench(v) { blob(28, 41, 24, 7, ['#e85848', '#f0b030', '#3890d0'][v], 0.04); blob(28, 37, 20, 3, '#fff0c0'); blob(28, 37, 13, 2, '#8c5c30'); },
      column(v) { body(28, 51, 40, t => 7 + Math.sin(t * 9) * 2, '#b87840'); for (let k = 0; k < 3; k++) { const y = 18 + k * 12, c = ['#e85848', '#38a898', '#f0b030'][(k + v) % 3]; for (const x of [24, 32]) blob(x, y, 3, 3, c); blob(28, y + 5, 5, 2, '#3c2414'); } blob(28, 10, 9, 5, '#38a898', 0.2); },
      kiosk(v) { blob(28, 42, 16, 10, '#d8a868', 0.07); stalk(28, 34, 20, 2, '#8c5c30', 2); dome(28, 18, 25, 14, ['#f04878', '#f0b030', '#38a898'][v], 4); for (let x = 16; x < 42; x += 7) blob(x, 33, 3, 3, pick(['#ff9830', '#a8e048', '#f04878'], lot(x, v))); },
    },
    market: {
      planter(v) { for (const [x, c] of [[14, '#f04848'], [28, '#ffc828'], [42, ['#58c838', '#9858d0', '#ff9830'][v]]]) { blob(x, 46, 7, 6, '#c89048', 0.1); for (const [dx, dy] of [[-3, 0], [3, 0], [0, -4]]) blob(x + dx, 39 + dy, 3, 3, c); } },
      bench(v) { seat(['#f04878', '#28a8b8', '#8858d0'][v], '#8c5c30'); for (let x = 12; x < 48; x += 8) blob(x, 41, 2, 3, '#ffc828'); },
      column(v) { stalk(27, 52, 46, 2, '#8c5c30'); blob(27, 5, 4, 4, '#ffc828'); const c = ['#f04878', '#28a8b8', '#8858d0'][v]; for (let k = 0; k < 22; k++) R(29, 9 + k, Math.round(18 - k * 0.5 + Math.sin(k * 0.6) * 3), 1, k % 8 < 3 ? mix(c, '#ffffff', 0.3) : c); blob(36, 18, 4, 4, '#ffc828'); blob(27, 52, 8, 3, '#c89048'); },
      kiosk(v) { const c = ['#8858d0', '#f04878', '#28a8b8'][v]; blob(28, 42, 19, 10, '#fff0dc', 0.08); for (const x of [13, 43]) stalk(x, 36, 17, 1, '#8c5c30'); dome(28, 20, 25, 17, c, 4); blob(28, 2, 3, 3, '#ffc828'); blob(28, 32, 8, 5, '#ff9830', 0.2); },
    },
    night: {
      planter(v) { blob(28, 47, 21, 5, '#3c3488', 0.15); for (const [x, tall, r, k] of [[16, 11, 7, 0], [30, 20, 11, 1], [43, 9, 6, 2]]) { stalk(x, 46, tall, 2, '#c0b8ff', 2); dome(x + 1, 47 - tall, r, Math.round(r * 0.7), ['#40f0f8', '#ff58d0', '#a8ff60'][(k + v) % 3]); R(x - 2, 43 - tall, 2, 2, '#ffffff'); } },
      bench(v) { const c = ['#40f0f8', '#ff58d0', '#ffe860'][v]; seat('#3c3488', '#2c2868'); for (let x = 11; x < 46; x += 3) R(x, 41 + Math.round(Math.sin((x - 11) / 34 * Math.PI) * 3), 2, 2, c); },
      column(v) { const c = ['#40f0f8', '#ff58d0', '#a8ff60'][v]; blob(28, 49, 12, 4, '#2c2868'); for (let k = 0; k < 9; k++) blob(28 + Math.round(Math.sin(k * 1.1) * 4), 44 - k * 4, 5 - (k >> 2), 2, c); blob(28, 9, 7, 8, c, 0.05); },
      kiosk(v) { const c = ['#40f0f8', '#ff58d0', '#ffe860'][v]; body(28, 52, 42, t => 9 + 8 * Math.sin(Math.PI * (t * 0.7 + 0.15)), '#2c2468'); for (let k = 0; k < 6; k++) blob(22 + (k % 2) * 11 + Math.floor(lot(k, v) * 3), 18 + k * 4, 3, 3, pick(['#40f0f8', '#ff58d0', '#a8ff60', '#ffe860'], lot(v, k))); door(28, 52, 5, c, '#100c30'); blob(28, 9, 8, 4, c); },
    },
  };

  const towerArt = o => art(`t.${o.d}${o.w},${o.h}`, o.w + 56, o.h + 130, (o.w >> 1) + 28, o.h + 126, () => TOWER[o.d]((o.w >> 1) + 28, o.h + 126, o.w, o.h));
  const houseArt = o => art(`h.${o.d}${o.v}`, 76, 66, 38, 56, () => HOUSE[o.d](o.v));
  const treeArt = o => art(`r.${o.d}${o.r}`, o.r * 4 + 24, o.r * 4 + 18, o.r * 2 + 12, o.r * 4 + 12, () => TREE[o.d](o.r, o.r * 2 + 12, o.r * 4 + 12));
  const lampArt = o => art(`l.${o.d}`, 20, 46, 9, 40, () => LAMP[o.d]());
  const decorArt = o => art(`d.${o.d}${o.style}${o.v}`, 56, 58, 28, 50, () => DECOR[o.d][o.style](o.v));

  /** Draws `o` in its sector's own way. False if this is something every sector shares. */
  return (ctx, o, x, y, clock) => {
    if (o.kind === 'tower') {
      put(ctx, towerArt(o), x, y);
      if (o.d === 'works') for (let k = 0; k < 4; k++) { // smoke from the stack
        const t = ((clock + k * 40) % 160) / 160, s = P * (3 + Math.floor(t * 6));
        fill(ctx, x - (o.w >> 2) * P + t * 120 - s / 2, y - (o.h + 34) * P - t * 200, s, s, `rgba(220,226,236,${0.8 - t * 0.8})`);
      }
    } else if (o.kind === 'house') put(ctx, houseArt(o), x, y);
    else if (o.kind === 'tree') {
      put(ctx, treeArt(o), x, y);
      if (o.d === 'works') for (let k = 0; k < 3; k++) { const t = ((clock + k * 30 + o.r * 7) % 90) / 90; fill(ctx, x + t * 30, y - (o.r * 2 + 18) * P - t * 90, P * 3, P * 3, `rgba(255,255,255,${0.7 - t * 0.7})`); }
    } else if (o.kind === 'lamp') {
      put(ctx, lampArt(o), x, y);
      if (o.d === 'lagoon') { const f = Math.floor(clock / 6 + x) % 3; fill(ctx, x - 12, y - 134 - f * 4, 24, 24, '#ff7020'); fill(ctx, x - 6, y - 128 - f * 4, 12, 18, '#ffd030'); fill(ctx, x - 6 + (f - 1) * 6, y - 146 - f * 4, 12, 12, '#ff9020'); }
    } else if (o.kind === 'decor') put(ctx, decorArt(o), x, y);
    else return false;
    return true;
  };
}
