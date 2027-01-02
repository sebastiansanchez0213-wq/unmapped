// What each boss is made of, and its picture from any side (model3d.js). Each picture is painted once and kept.

import { ball, drum, rod, limb, tones, view, turned } from './model3d.js';

const TAU = Math.PI * 2, round = Math.round;
const scaled = (parts, k) => parts.map(p => ({ ...p, x: p.x * k, y: p.y * k, z: p.z * k, rx: p.rx * k, ry: p.ry * k, rz: p.rz * k }));
const ring = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r]; // a = 0 is the front
const spun = (yaw, x, y, z) => [x * Math.cos(yaw) + z * Math.sin(yaw), y, z * Math.cos(yaw) - x * Math.sin(yaw)];

// ---- the storm bosses: the same puffs as their flat pictures, given places front and back ----
const PUFFS = [ // x, y (from the top), half width, half height, how far forward
  [-7, 12, 6, 5, 3], [7, 11, 6, 6, -2], [1, 6, 7, 6, 0], [-2, 13, 10, 7, 0], [9, 16, 5, 4, 4], [-10, 17, 4, 4, -4], [0, 21, 8, 6, 0],
  [-6, 24, 5, 4, -3], [6, 23, 5, 5, 3], [1, 28, 5, 4, 0], [-2, 33, 3.5, 3, 1], [2, 37, 2.4, 2, 0], [-14, 23, 2.6, 2.4, 2], [15, 20, 3, 2.6, -1],
  [-4, 3, 4, 3, 2], [6, 4, 3, 2.6, -2], [-4, 18, 5, 4, 7], [5, 11, 5, 4, 6], [3, 17, 6, 5, -6], [-4, 10, 5, 5, -6]];

function cloud(L) {
  const s = 0.62 * L.size, body = PUFFS.map(([x, y, a, b, z]) => Object.assign(ball(x * s, (39 - y) * s, z * s, a * s, b * s, a * 0.9 * s, L.tints, 'body'), { soft: true }));
  const parts = [...body];
  const inside = (x, y, z) => body.some(p => ((x - p.x) / p.rx) ** 2 + ((y - p.y) / p.ry) ** 2 + ((z - p.z) / p.rz) ** 2 <= 1);
  const skin = (a, y) => { for (let r = 26 * s; r > 2; r -= 0.5) if (inside(Math.sin(a) * r, y, Math.cos(a) * r)) return r; return 5 * s; };
  if (L.scarf) {
    const y = 24 * s, t = tones(L.scarf);
    for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, [x, , z] = ring(a, skin(a, y) + 0.4, y), [u, , w] = ring(a, skin(a, y) + 0.2, y); parts.push(ball(x, y, z, 2, 2, 2, t, 'scarf'), ball(u, y - 2, w, 1.5, 1.2, 1.5, tones('#a02040'), 'hem')); }
    const [x, , z] = ring(0.75, skin(0.75, y) + 1.5, y);
    parts.push(...rod([x, y, z], [x + 2, y - 12, z + 2], 2.4, 1.8, t, 'scarf'));
  }
  if (L.hat) {
    const y = 38 * s;
    parts.push(drum(0, y - 1, y + 1, 0, 9, 9, tones('#c88010'), 'brim'), drum(0, y + 1, y + 6, 0, 6, 6, tones(L.hat), 'hat'), ball(0, y + 7, 0, 2, 2, 2, tones('#fff0a0'), 'tip'));
  }
  if (L.lantern) {
    const y = 20 * s, [x, , z] = ring(1.45, skin(1.45, y) + 3, y), iron = tones('#101c40');
    parts.push(...rod([x, y + 2, z], [x, y - 3, z], 0.8, 0.8, iron, 'hook'), ball(x, y - 6, z, 3, 4, 3, tones(L.lantern), 'lamp'), drum(x, y - 3, y - 2, z, 3.4, 3.4, iron, 'cap'));
  }
  return parts;
}
const built = new Map();
/** A storm boss from one side: the same size in dots as its flat picture (gw by gh), feet 2 dots up from the bottom. */
export function stormBoss(kind, look, yaw) {
  const s = 0.62 * look.size, W = Math.ceil(44 * s) + 14, H = Math.ceil(40 * s) + 18;
  return turned(`storm ${kind}`, yaw, a => {
    let parts = built.get(kind);
    if (!parts) built.set(kind, parts = cloud(look));
    return view(parts, a, { W, H, foot: H - 7, edge: '#101c40' });
  });
}

// ---- the Crown: a band with its points and stones, a velvet cap and its snow (its legs are the fight's own) ----
const GOLD = ['#fff1b8', '#ffdf84', '#e2a838', '#a06428'], RIM = ['#e2a838', '#e2a838', '#a06428', '#70402c'], VELVET = ['#f07a78', '#d8485c', '#a02c50', '#701c38'];
const SNOW = ['#ffffff', '#f3f8ff', '#c3d4f6', '#8ea4d8'], ICE = ['#f3f8ff', '#a9dcf2', '#456fb8', '#2b4590'], BLUE = ['#f3f8ff', '#62c8f0', '#456fb8', '#2b4590'];

/** `hips` are where its legs join, in dots [x, y] of the flat picture; `way` is its spin (-1: not spinning). */
export function crownBody({ yaw, way, lean, tip, gone, empty, rang, hips, near }) {
  const turn = way >= 0 ? way * Math.PI / 6 : yaw, roll = tip ? -tip * Math.PI / 180 : -Math.atan(lean / 22);
  const c = turned(`crown ${lean} ${tip} ${gone} ${empty} ${rang}`, turn, a => {
    const gold = rang ? ['#ffffff', '#fff6d0', '#ffdf84', '#e2a838'] : GOLD;
    const parts = [drum(0, 0, 10, 0, 26, 26, gold, 'band'), drum(0, -1, 2, 0, 27, 27, RIM, 'trim'), drum(0, 9, 11, 0, 27, 27, RIM, 'lip')];
    if (!empty) parts.push(ball(0, 10, 0, 23, 16.5, 23, VELVET, 'cap'));
    else parts.push(drum(0, 10, 11, 0, 22, 22, tones('#3a1c48'), 'hole'));
    const move = (x, y, z, rx, ry, rz, t, id) => { const [p, q, r] = spun(a, x, y, z); parts.push(ball(p, q, r, rx, ry, rz, t, id)); };
    for (const q of [-1, 1]) { move(q * 23, 11, 0, 8, 4.5, 13, SNOW, 'snow'); move(q * 21, 15, 0, 6, 4, 12, SNOW, 'snow'); move(q * 18, 18.5, 0, 4.5, 3.5, 9, SNOW, 'snow'); }
    for (let i = -3; i <= 3; i++) { move(...ring(0, 27, 5 + i * 1.9), 5.2 - Math.abs(i) * 1.35, 1.5, 2.4, BLUE, 'jewel'); const cut = i > 0 ? '#aee4ff' : i < 0 ? '#456fb8' : '#62c8f0'; parts[parts.length - 1].t = [cut, cut, cut, cut]; } // cut stone: pale above, deep below
    for (const q of [-0.85, 0.85]) move(...ring(q, 26.5, 5), 3, 3, 3, VELVET, `ruby${q}`);
    for (const q of [2.1, Math.PI, -2.1]) move(...ring(q, 26, 5), 2.6, 2.6, 2.6, VELVET, `back${q}`);
    hips.forEach(([x], k) => { // its gold points stay where the legs join; a lost leg leaves its point broken off
      const z = Math.sqrt(Math.max(0, 26 * 26 - x * x)) * (k < near ? 1 : -1), broke = gone >> k & 1;
      parts.push(...rod([x, 1, z], [x * 1.08, broke ? -3 : -10, z * 1.08], 4.4, broke ? 2.6 : 0.6, broke ? ICE : gold, `tine${k}`));
    });
    const out = view(parts, 0, { W: 84, H: 88, foot: 54, edge: '#4a2038', pitch: 0.29, roll });
    return Object.assign(out, { ox: 42, oy: 54 });
  });
  return c;
}

// ---- the Parasite: a pale grub with hooked arms, reared up or lying along the floor ----
const FLESH = ['#fff3e0', '#ecdcc4', '#cfae9a', '#94584e'], HURT = ['#ffffff', '#fff6ea', '#f4dccc', '#d0b0a0'], BACK = ['#ecdcc4', '#cfae9a', '#a87c70', '#6e4440'];
const MAW = ['#c05064', '#8c2c40', '#5a1c30', '#3a1424'], HOLERIM = ['#e4ae93', '#c08474', '#94584e', '#5a2c3c'], DEEP = ['#5a2c3c', '#3a1424', '#2a0c1a', '#1a0610'];
const tooth = ['#ffffff', '#fff2d0', '#d8c0a0', '#a08070'];

export function wormUp(sway, gape, hurt, yaw) {
  return turned(`worm up ${sway} ${gape} ${hurt}`, yaw, a => {
    const p = hurt ? HURT : FLESH, b = hurt ? HURT : BACK, s = sway - 1, q = gape * 6;
    const parts = [drum(0, -2, 0, 0, 13, 13, HOLERIM, 'rim'), drum(0, -1, 1, 0, 9.5, 9.5, DEEP, 'hole')];
    parts.push(...limb([[0, 1, 0, 7.6], [s - 1, 9, 0, 6.8], [s, 19, 0, 7.4]], p, 'body'), ball(s, 20, 0, 8.4, 7, 7.6, p, 'head'));
    for (const q of parts) if (q.id === 'body') q.skin = (x, y, z) => [y % 5 < 1.3 && y < 14 && z > -2 ? b : p]; // three creases low on its front
    for (let i = 0; i < 4; i++) parts.push(ball(s * (i / 4), 6 + i * 6, -6.5, 3, 2.4, 2.4, b, `spine${i}`)); // down its back
    for (const m of [-1, 1]) {
      parts.push(...limb([[m * 5 + s, 20, 0, 5], [m * 18 + s - m * q, 26, 4, 4.2], [m * 26 - s - m * q * 1.6, 37, 9, 3.4], [m * 21 - s - m * q * 1.8, 45, 14, 1.4]], p, `arm${m}`));
      parts.push(...limb([[m * 3 + s, 21, -4, 3], [m * 9 + s * 2 - m * q * 0.6, 33, -8, 3.4], [m * 5 + s - m * q * 0.6, 42, -6, 1.4]], b, `feeler${m}`));
    }
    parts.push(ball(s, 20, 6.4, 3.8 + gape, 7.6 + gape, 2.4, MAW, 'mouth'), ball(s, 20, 8.2, 1.4 + gape * 0.5, 5 + gape, 0.9, DEEP, 'gullet'));
    for (let i = -2; i <= 2; i++) for (const m of [-1, 1]) parts.push(ball(s + m * (3.2 + gape - Math.abs(i) * 0.5), 20 + i * 2.5, 8.4, 0.8, 0.8, 0.8, tooth, `tooth${i}${m}`));
    return view(parts, a, { W: 72, H: 62, foot: 55, edge: '#5a2c3c' });
  });
}
// ---- the Shokking: the plated blood worm of its first picture (shokart.js), given depth ----
// Bone hooks down its back, a forked barb on its tail, four toothed jaws round a dark throat, three gold horns. No eyes.
const SPINE = [[33, 31, 16], [48, 28, 13.5], [63, 36, 12], [79, 40, 10], [95, 38, 7.5], [107, 30, 5], [110, 20, 3], [104, 15, 1.6]]; // as drawn there: [along, down, half thickness]
const SWAY = [0.2, 0.55, 0.9, 1.1, 1.2, 1.2, 1.1, 1], BIG = 1.2;
const flat = c => [c, c, c, c];
const PLATE = ['#ff6a66', '#e22b3c', '#b3132f', '#830c27'], LIP = ['#ff948a', '#ff6a66', '#e22b3c', '#b3132f'], ENDS = ['#e22b3c', '#b3132f', '#830c27', '#55061b'], GROOVE = ['#830c27', '#6a0820', '#55061b', '#3a0412'];
const PALE_UNDER = ['#e0b0b0', '#c89098', '#9a6470', '#6a3a46'], UNDER = ['#b88088', '#9a6470', '#6a3a46', '#46222e'], SEAM = ['#8a5060', '#6a3a46', '#46222e', '#2a101a'], BARB = ['#cfa98a', '#b89074', '#8a6458', '#5a3c34'];
const IVORY = ['#fbe9cf', '#fbe9cf', '#cfa98a', '#8a6458'], GOLDS = ['#f4d478', '#d8a438', '#a06c20', '#6a4410'], GOLDS_DARK = ['#d8a438', '#a06c20', '#6a4410', '#3c1808'], GEM = ['#ff6a66', '#b3132f', '#8c1c2c', '#55061b'];

function spineOf(beat, wave) {
  const pts = SPINE.map(([along, down, r], i) => { const turn = beat / 8 * TAU - i * 0.95; return [Math.cos(turn) * wave * SWAY[i] * 2.4, 50 - down + Math.sin(turn) * wave * SWAY[i] * 2.2, 66 - along, r]; });
  const out = [];
  let far = 0;
  const add = q => { const last = out[out.length - 1]; if (last) far += Math.hypot(q[0] - last.x, q[1] - last.y, q[2] - last.z); out.push({ x: q[0], y: q[1], z: q[2], r: q[3], along: far }); };
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let j = 0; j < 10; j++) {
      const t = j / 10, at = k => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t);
      add([at(0), at(1), at(2), p1[3] + (p2[3] - p1[3]) * t]);
    }
  }
  add(pts[pts.length - 1]);
  return out;
}

export function serpent(gape, beat, wave, yaw, fall = 0) {
  return turned(`shokking ${gape} ${beat} ${wave} ${fall}`, yaw, a => {
    const line = spineOf(beat, wave), parts = [], S = BIG;
    const B = (x, y, z, r, t, id, skin) => { const p = ball(x * S, y * S, z * S, r * S, r * S, r * S, t, id); if (skin) p.skin = skin; parts.push(p); };
    const L = (pts, t, id, skin) => { for (const p of limb(pts.map(([x, y, z, r]) => [x * S, y * S, z * S, r * S]), t, id)) { if (skin) p.skin = skin; parts.push(p); } };
    // the hide: plates in chevrons, lit along the lip of each, paler underneath
    const hide = n => (X, Y, Z) => {
      const x = X / S, y = Y / S, z = Z / S;
      let best = 1e9, s = line[n];
      for (let i = Math.max(0, n - 6); i <= Math.min(line.length - 1, n + 6); i++) { const q = line[i], d = Math.hypot(x - q.x, y - q.y, z - q.z) / q.r; if (d < best) { best = d; s = q; } }
      const nx = x - s.x, ny = y - s.y, nz = z - s.z, side = ny / (Math.hypot(nx, ny, nz) || 1), plate = (s.along + 3 + Math.abs(side) * 4.5) % 8;
      const speck = (Math.floor(x + 40) * 7 + Math.floor(y + z + 90) * 13) % 23 === 0;
      return [side < -0.1 ? (plate < 1.3 ? SEAM : plate < 3.2 || side < -0.66 ? UNDER : PALE_UNDER) : plate < 1.3 ? GROOVE : plate < 2.8 && side > -0.1 ? LIP : plate > 6.4 || speck ? ENDS : PLATE, nx, ny, nz];
    };
    line.forEach((q, n) => B(q.x, q.y, q.z, q.r, PLATE, 'body', hide(n)));
    // the back of it: hooks of bone, swept towards the tail
    const way = i => { const p = line[i], q = line[Math.min(line.length - 1, i + 1)], o = line[Math.max(0, i - 1)], dy = q.y - o.y, dz = q.z - o.z, d = Math.hypot(dy, dz) || 1; return [p, dy / d, dz / d]; };
    for (let next = 15, i = 0; i < line.length - 1; i++) {
      if (line[i].along < next || line[i].r < 3) continue;
      next += 8;
      const [p, uy, uz] = way(i), ny = -uz, nz = uy, tall = 1.2 + p.r * 0.34, y = p.y + ny * (p.r - 2), z = p.z + nz * (p.r - 2);
      L([[p.x, y, z, 2], [p.x, y + ny * (tall * 0.7 + 1) + uy * 1.2, z + nz * (tall * 0.7 + 1) + uz * 1.2, 1.3], [p.x, y + ny * (tall + 2.5) + uy * 3.6, z + nz * (tall + 2.5) + uz * 3.6, 0.4]], IVORY, `hook${i}`);
    }
    { // the forked barb
      const [p, uy, uz] = way(line.length - 1), ny = -uz, nz = uy;
      for (const m of [-1, 1]) L([[p.x, p.y, p.z, 2], [p.x + m * 2, p.y + uy * 3 + ny * m * 6, p.z + uz * 3 + nz * m * 6, 1.5], [p.x + m * 3, p.y + uy * 9 + ny * m * 5, p.z + uz * 9 + nz * m * 5, 0.4]], BARB, `barb${m}`);
    }
    // the head: it turns itself towards you as far as it can, so that you look into its mouth
    const turn = -0.75 * Math.sin(a), c = Math.cos(turn), sn = Math.sin(turn), neck = line[0], H = neck.y;
    const head = (x, y, z, r) => [neck.x + x * c + (z - 33) * sn, y, 33 + (z - 33) * c - x * sn, r];
    const local = (X, Y, Z) => { const dx = X / S - neck.x, dz = Z / S - 33; return [dx * c - dz * sn, Y / S, 33 + dz * c + dx * sn]; };
    const open = 7.5 + gape * 3.5, spread = 0.25 + gape * 0.75;
    { const [x, y, z] = head(0, H, 49 - open * 0.55); // the throat, ring within ring
      B(x, y, z, open, PLATE, 'mouth', (X, Y, Z) => { const [lx, ly] = local(X, Y, Z), d = Math.hypot(lx, ly - H) / open; return [flat(d < 0.3 ? '#12010a' : d < 0.48 ? '#43050f' : d < 0.62 ? '#7a0c1c' : d < 0.76 ? '#43050f' : d < 0.9 ? '#830c27' : '#e22b3c')]; }); }
    for (let i = 0; i < 8; i++) { // teeth round it, pointing in, and a second ring far down
      const q = i / 8 * TAU, sx = Math.sin(q), sy = Math.cos(q), in_ = open - (4.5 + gape * 2.5);
      L([head(sx * open, H + sy * open, 47.5, 1.9), head(sx * in_, H + sy * in_, 49.5 + open * 0.4, 0.45)], IVORY, `tooth${i}`);
      const [x, y, z] = head(sx * open * 0.42, H + sy * open * 0.42, 49.4 + open * 0.36); B(x, y, z, 0.7, IVORY, `deep${i}`);
    }
    for (const [i, deg] of [-48, 48, -132, 132].entries()) { // four jaws folded back off it, each ending in a hook that curls in
      const q = deg * Math.PI / 180, sx = Math.sin(q), sy = Math.cos(q), top = sy > 0, out = 0.08 + spread * 0.62, len = (top ? 13 : 11) + gape * 5, d = Math.hypot(out, 1);
      const r0 = open * 1.05, at = f => { const rad = r0 + len * f * out / d + Math.sin(f * Math.PI) * 1.5; return [sx * rad, H + sy * rad, 45 + len * f / d, rad]; };
      const jaw = (X, Y, Z) => { const [lx, ly, lz] = local(X, Y, Z), f = Math.max(0, Math.min(1, (lz - 45) / (len / d))), mid = at(f)[3], rad = lx * sx + (ly - H) * sy, across = lx * sy - (ly - H) * sx;
        return [rad < mid - 1 ? [flat('#7a0c1c')[0], '#7a0c1c', '#43050f', '#2a030a'] : Math.abs(across) < 0.9 ? LIP : f < 0.22 ? ENDS : PLATE]; };
      const pts = [0, 0.5, 1].map((f, j) => { const [x, y, z] = at(f); return head(x, y, z, [5, 3.9, 1.7][j]); });
      L(pts, PLATE, `jaw${i}`, jaw);
      const [tx, ty, tz] = at(1);
      L([head(tx, ty, tz, 2.4), head(tx - sx * 3, ty - sy * 3, tz + 2.2, 1.7), head(tx - sx * 6, ty - sy * 6, tz + 1.2, 0.5)], IVORY, `fang${i}`);
    }
    // its crown: a brow of old gold and great horns grown out of its head and swept back (it falls off at the end)
    const dx = fall * fall * 0.9, dy = -fall * fall * 1.4;
    const gold = (X, Y, Z) => [Math.floor((X + Y * 2 + Z) / S + 400) % 6 === 0 ? GOLDS_DARK : GOLDS];
    const K = (x, y, z, r) => head(x * 0.72 + dx, 33 + (y - 33) * 0.72 + dy + H - 19, 39 + (z - 39) * 0.72, r === undefined ? r : r * 0.85);
    for (let i = -3; i <= 3; i++) { const q = i * 0.37, [x, y, z] = K(Math.sin(q) * 14.4, 19 + Math.cos(q) * 15, 40); B(x, y, z, 2.6, GOLDS_DARK, 'brow'); if (i % 2 === 0) L([K(Math.sin(q) * 14.4, 19 + Math.cos(q) * 15, 40, 1.8), K(Math.sin(q) * 17, 19 + Math.cos(q) * 18, 39, 0.4)], GOLDS, 'point'); }
    for (const q of [-0.55, 0, 0.55]) { const [x, y, z] = K(Math.sin(q) * 15, 19 + Math.cos(q) * 15.6, 42); B(x, y, z, 1.4, GEM, `gem${q}`); }
    L([K(0, 32, 39, 3.8), K(0, 41, 37, 3), K(0, 47, 31, 1.9), K(0, 49, 21, 0.4)], GOLDS, 'horn0', gold);
    for (const m of [-1, 1]) {
      L([K(m * 9, 29, 41, 3.2), K(m * 16, 35, 42, 2.5), K(m * 18, 43, 39, 1.6), K(m * 15, 47, 31, 0.4)], GOLDS, `horn${m}`, gold);
      L([K(m * 10, 30, 34, 2.5), K(m * 15, 33, 27, 1.7), K(m * 18, 35, 19, 0.5)], GOLDS_DARK, `spur${m}`, gold);
    }
    return Object.assign(view(parts, a, { W: 184, H: 148, foot: 100, edge: '#14030a', pitch: 0.4 }), { foot: 100 });
  });
}
