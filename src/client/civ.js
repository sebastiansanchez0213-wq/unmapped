// A whole world out in the galaxies: its land and seas, the city of the people who hold it (districts, streets,
// citizens, markets, a port), its own plants and animals, and what there is to do there: talk, trade, catalogue the
// life, take work from the mission board. Everything is generated from the planet's seed, the same every visit.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { hash, fbm } from '../sim/smallplanet.js';
import { CULTURES, groundOf, build } from './cultures.js';
import { mega } from './megaart.js';
import { creature, plant, stamp, PROP, hsl, str, coin, dots, D } from './civart.js';
import { standing, enemies, master } from './factions.js';
import { drawText, drawShadowed, textWidth } from './pixeltext.js';

export const MW = 9600, MH = 7200, C = { x: 4800, y: 3600 };
const SEA = 0, SHORE = 1, LAND = 2, LUSH = 3, HIGH = 4, PAVE = 5, ROAD = 6, PLAZA = 7, BARREN = 8;
const BLOCK = 600, LANE = 96, IN = BLOCK - LANE;
// what a planet can be: [what to call it, how far its city reaches]
export const TYPES = { capital: ['CAPITAL WORLD', 3000], city: ['CITY WORLD', 2100], colony: ['COLONY', 900], terraform: ['BEING TERRAFORMED', 700], wild: ['WILD AND UNCLAIMED', 0], ruins: ['RUINS OF A LOST PEOPLE', 1500], dead: ['DEAD ROCK', 0] };
export const settled = type => type === 'capital' || type === 'city' || type === 'colony' || type === 'terraform';

export function planetType(g, starN, k, seat) {
  if (seat && k === 1) return 'capital';
  const h = hash(starN * 13 + k, g, 300);
  return h < 0.24 ? 'city' : h < 0.44 ? 'colony' : h < 0.56 ? 'terraform' : h < 0.82 ? 'wild' : h < 0.91 ? 'ruins' : 'dead';
}

const ADJ = ['CRIMSON', 'AMBER', 'GOLDEN', 'VIRIDIAN', 'TEAL', 'AZURE', 'VIOLET', 'ROSE'];
const BIOME = [['JUNGLE', 0.4, 0.42], ['STEPPE', 0.3, 0.62], ['FEN', 0.48, 0.5], ['TUNDRA', 0.36, 0.7], ['DUNE SEA', 0.2, 0.8], ['MOOR', 0.4, 0.55], ['ARCHIPELAGO', 0.55, 0.5], ['HIGHLANDS', 0.3, 0.5]];
/** How a planet looks from orbit and on the ground: colours no Earth has, from its seed. */
export function lookOf(g, starN, k, type) {
  const seed = 1000 + g * 977 + starN * 31 + k, hue = hash(seed, 1, 301) * 360, b = BIOME[Math.floor(hash(seed, 2, 301) * BIOME.length)];
  if (type === 'dead') return { seed, name: 'AIRLESS ROCK', land: hsl(hue, 0.07, 0.4), lush: hsl(hue, 0.07, 0.34), sea: [0, 0, 0], high: hsl(hue, 0.08, 0.56), shore: hsl(hue, 0.07, 0.4), barren: hsl(hue, 0.07, 0.4), seaLevel: -1, lushT: 2 };
  return { seed, name: `${ADJ[Math.floor(hue / 45)]} ${b[0]}`, land: hsl(hue, 0.4, 0.42), lush: hsl(hue + 28, 0.48, 0.31), sea: hsl(hue + 150 + hash(seed, 3, 301) * 90, 0.5, 0.36), high: hsl(hue - 20, 0.14, 0.5), shore: hsl(hue + 40, 0.3, 0.68), barren: hsl(hue + 200, 0.16, 0.36), seaLevel: b[1], lushT: b[2] };
}

// ---- what you carry between worlds, kept in this browser ----
const GOODS = [['STAR SILK', 40], ['ICE WINE', 26], ['LIGHT CELLS', 60], ['SPORE BREAD', 12], ['GRAV STONE', 90], ['MEMORY GLASS', 130], ['LIVING ALLOY', 75], ['SONG CRYSTAL', 48], ['RELIC', 160], ['RARE ORE', 55]];
const RANKS = [[0, 'STRANGER'], [2, 'GUEST'], [5, 'TRADER'], [9, 'ENVOY'], [14, 'FRIEND OF PEOPLES'], [20, 'CITIZEN OF THE GALAXIES']];
const KEY = 'unmapped.beyond';
function load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }
export const S = Object.assign({ credits: 150, hold: 8, boots: 0, cargo: {}, seen: {}, talks: 0, missions: [], done: 0, met: {}, lore: {}, visited: {}, taken: {} }, load() ?? {});
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* a full or private browser: play on */ } };
const carried = () => Object.values(S.cargo).reduce((a, b) => a + b, 0);
const rank = () => RANKS.filter(r => S.done >= r[0]).pop()[1];

/** Everything fixed about one planet. `pol` is its galaxy's politics, `held` the people who hold it (or null). */
export function makeWorld(g, star, p, pol, foe) {
  const look = lookOf(g, star.n, p.k, p.type), seed = look.seed, held = settled(p.type) ? p.held : null;
  const people = held ?? Math.floor(hash(seed, 4, 302) * pol.who.length); // for ruins: whose they might have been
  const d = p.type === 'ruins' ? { name: `w${seed}`, culture: Math.floor(hash(seed, 5, 302) * CULTURES.length), cseed: seed % 50, glow: [150, 150, 160] }
    : { name: `w${seed}`, culture: (g * 2 + people) % CULTURES.length, cseed: g * 10 + people, glow: pol.who[people].colour.map(v => Math.max(80, v)) };
  const w = { key: `${g}.${star.n}.${p.k}`, g, seed, type: p.type, look, held, pol, d, foe: held === null ? null : foe, R: TYPES[p.type][1], name: p.name, blocks: new Map(), cells: new Map(), kinds: new Map() };
  w.sites = [0, 1, 2, 3].map(i => ({ x: C.x + Math.cos(i * 1.57 + 0.6) * 1000, y: C.y + Math.sin(i * 1.57 + 0.6) * 800 }));
  // its own life: a dozen plants and fourteen animals, each with somewhere it lives and something it eats
  const homes = [LAND, LUSH, LUSH, SHORE, HIGH, LAND];
  const flora = p.type === 'dead' ? [] : Array.from({ length: 12 }, (_, i) => ({ id: `f${i}`, seed: seed * 31 + i, habitat: homes[i % 6], size: i % 3 }));
  const fauna = p.type === 'dead' ? [] : Array.from({ length: 14 }, (_, i) => ({ id: `a${i}`, seed: seed * 17 + i + 500, habitat: homes[(i + 2) % 6], z: [0.5, 0.7, 1, 1.3, 0.6, 1.8, 0.8][i % 7], herd: i % 3 !== 0 }));
  for (const f of flora) f.name = plant(f.seed, look.lush, f.size).name;
  for (const a of fauna) a.name = creature(a.seed, false, [255, 255, 255], a.z).name;
  w.life = { flora, fauna };
  w.marks = Array.from({ length: 5 }, (_, i) => {
    const a = i * 1.2566 + hash(seed, i, 303) * 0.8;
    let r = (w.R ? Math.min(w.R * 0.75, 1500) : 1100) + hash(i, seed, 304) * 700, x, y;
    do { x = C.x + Math.cos(a) * r; y = C.y + Math.sin(a) * r * 0.8; r -= 140; } while (r > 300 && terrainAt(w, x, y) === SEA);
    const [name, text] = MARKS[settled(p.type) ? 0 : 1][(i + seed) % 6];
    return { id: `l${i}`, i, x: Math.round(x), y: Math.round(y), r: 70, name: name.replace('@', coin(seed + i, 3)), text, form: settled(p.type) ? 'hall' : p.type === 'dead' ? 'ribs' : ['grove', 'ribs', 'spring'][(i + seed) % 3] };
  });
  w.total = flora.length + fauna.length + w.marks.length;
  return w;
}
const MARKS = [
  [['THE FIRST HOUSE OF @', 'Where they landed, a very long time ago. They keep it lit.'], ['THE LISTENING HALL', 'It hears every word said on the planet, and forgets most of them on purpose.'], ['@ ACADEMY', 'Children here finish all of human science before lunch on the first day.'], ['THE GATE TO ELSEWHERE', 'Step through and you are in another galaxy. They use it to fetch lunch.'], ['HALL OF MAPS', 'Every star they own, hung in the air. You can walk between them.'], ['THE QUIET ENGINE', 'It holds the weather still. Nobody remembers switching it on.']],
  [['THE ELDER GROVE', 'The oldest living things on this world, all one plant underneath.'], ['THE BONES OF @', 'Something this big once walked here. Nothing alive now comes close.'], ['@ SPRING', 'The water glows, and so does anything that drinks it, for a day.'], ['THE STILL GROVE', 'Nothing here moves in any wind. No one knows why.'], ['THE GREAT RIBS', 'They ring when it rains.'], ['THE DEEP SPRING', 'It has no bottom that any instrument has found.']],
];

const pickBy = (h, table) => { let a = 0; for (const [k, n] of table) { a += n; if (h < a) return k; } return table[0][0]; };
function district(w, bx, by) {
  if (bx === 8 && by === 5) return 'civic';
  if (bx === 7 && by === 5) return 'market';
  if (bx === 7 && by === 6) return 'port';
  const h = hash(bx, by, w.seed + 20), d = Math.hypot(bx * BLOCK + 345 - C.x, by * BLOCK + 345 - C.y);
  if (w.type === 'ruins') return 'ruin';
  if (w.foe !== null && hash(by, bx, w.seed + 21) > 0.84) return 'rubble';
  if (w.type === 'colony') return pickBy(h, [['homes', 0.5], ['works', 0.2], ['garden', 0.2], ['market', 0.1]]);
  if (w.type === 'terraform') return pickBy(h, [['homes', 0.5], ['works', 0.5]]);
  return d < 1300 ? pickBy(h, [['towers', 0.38], ['market', 0.1], ['mind', 0.12], ['homes', 0.18], ['garden', 0.12], ['works', 0.1]])
    : pickBy(h, [['homes', 0.4], ['works', 0.18], ['garden', 0.16], ['towers', 0.12], ['market', 0.07], ['port', 0.07]]);
}
const inCity = (w, x, y) => w.R && Math.hypot(x - C.x, (y - C.y) * 1.15) + (fbm(x, y, 700, w.seed + 9) - 0.5) * 600 < w.R;

export function terrainAt(w, x, y) {
  const s = w.seed;
  if (Math.hypot(x - C.x, y - C.y) < 230) return PLAZA;
  if (inCity(w, x, y) && !(w.type === 'ruins' && fbm(x, y, 260, s + 11) > 0.5)) {
    const bx = Math.floor(x / BLOCK), by = Math.floor(y / BLOCK), lx = x - bx * BLOCK, ly = y - by * BLOCK;
    if (lx < LANE || ly < LANE) return ROAD;
    const kind = district(w, bx, by);
    if (kind === 'garden') return Math.hypot(lx - 345, ly - 345) < 100 ? SEA : LUSH;
    return kind === 'civic' || kind === 'market' || kind === 'port' ? PLAZA : PAVE;
  }
  if (w.type === 'dead') return fbm(x, y, 500, s + 3) > 0.6 ? HIGH : BARREN;
  const e = fbm(x, y, 2200, s), m = fbm(x, y, 800, s + 5);
  if (e < w.look.seaLevel) return SEA;
  if (e < w.look.seaLevel + 0.025) return SHORE;
  if (e > 0.72) return HIGH;
  if (w.type === 'terraform' && !w.sites.some(p => Math.hypot(x - p.x, y - p.y) < 520 + (m - 0.5) * 500)) return BARREN; // only green where the machines have reached
  return m > w.look.lushT ? LUSH : LAND;
}

// ---- the ground, in cached tiles of 64 by 64 dots ----
const N = 64, SPAN = N * D, tiles = new Map();
function tile(w, tx, ty) {
  const key = `${w.key} ${tx} ${ty}`;
  let image = tiles.get(key);
  if (image) return image;
  image = Object.assign(document.createElement('canvas'), { width: N, height: N });
  const ctx = image.getContext('2d'), out = ctx.createImageData(N, N), kinds = [], L = w.look;
  for (let j = 0; j <= N; j += 2) for (let i = 0; i <= N; i += 2) kinds[j * (N + 2) + i] = terrainAt(w, tx * SPAN + i * D, ty * SPAN + j * D);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const wx = tx * N + i, wy = ty * N + j, r = hash(wx, wy, 7);
    const si = i + (r > 0.5 ? 2 : 0) & ~1, sj = j + (hash(wx, wy, 8) > 0.5 ? 2 : 0) & ~1, k = kinds[sj * (N + 2) + si];
    let col = [L.sea, L.shore, L.land, L.lush, L.high, null, null, null, L.barren][k], lift = 0.92 + Math.floor(fbm(wx, wy, 26, w.seed + 20) * 4) * 0.05;
    if (k >= PAVE && k <= PLAZA) {
      const own = groundOf(w.d, wx, wy, r);
      [col, lift] = own ?? [[44, 50, 70], wx % 16 === 0 || wy % 16 === 0 ? 0.66 : (wx >> 4) + (wy >> 4) & 1 ? 1.08 : 0.96];
      if (k === ROAD) { lift *= 0.6; const mx = (wx * D) % BLOCK, my = (wy * D) % BLOCK; if ((mx < LANE && Math.abs(mx - 46) < 3 && wy % 8 < 4) || (my < LANE && Math.abs(my - 46) < 3 && wx % 8 < 4)) { col = w.d.glow; lift = 0.9; } }
      else if (k === PLAZA) lift *= 1.18;
      if (w.type === 'ruins') { lift *= 0.7; if (hash(wx >> 1, wy >> 1, 9) > 0.7) { col = L.land; lift = 0.8; } }
    } else if (k === SEA) { if (fbm(wx * 0.5, wy * 2, 11, 5) > 0.72) lift += 0.2; }
    else if (k === HIGH) { lift *= Math.floor(fbm(wx, wy * 3, 9, 6) * 5) % 2 ? 0.84 : 1.08; if (r > 0.94) lift *= 1.25; }
    else if (k === BARREN) { if (hash(wx >> 2, wy >> 2, 10) > 0.93) lift *= 0.7; else if (r > 0.92) lift *= 1.15; }
    else if (k === LUSH) lift *= r > 0.86 ? 1.25 : r < 0.12 ? 0.8 : 1;
    else if (r > 0.94) lift *= 1.18;
    const at = (j * N + i) * 4;
    out.data[at] = col[0] * lift; out.data[at + 1] = col[1] * lift; out.data[at + 2] = col[2] * lift; out.data[at + 3] = 255;
  }
  ctx.putImageData(out, 0, 0);
  if (tiles.size > 200) tiles.delete(tiles.keys().next().value);
  tiles.set(key, image);
  return image;
}

// ---- buildings are painted small on their own canvases a few times a second, then laid down ----
const built = new Map();
function structure(ctx, key, bw, bh, render, sx, sy, t, id, broken) {
  let e = built.get(key);
  if (!e) { e = { c: Object.assign(document.createElement('canvas'), { width: bw, height: bh }), at: -99 }; built.set(key, e); if (built.size > 150) built.delete(built.keys().next().value); }
  if (t - e.at >= 5 + id % 3) {
    const c = e.c.getContext('2d');
    c.clearRect(0, 0, bw, bh);
    render(c, bw >> 1, bh - 14, t);
    if (broken) for (let i = 0; i < bw; i += 5) c.clearRect(i, 0, 5, bh * (0.38 + hash(i, id, 12) * 0.36)); // what is left of it
    e.at = t;
  }
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(e.c, Math.round(sx - (bw >> 1) * D), Math.round(sy - (bh - 14) * D), bw * D, bh * D);
}
const raise = (w, n, k, broken) => (ctx, sx, sy, t, th) => structure(ctx, `${w.key} ${th.x} ${th.y}`, Math.ceil(110 * k + 28), Math.ceil((w.d.culture ? 190 : 240) * k + 22), (c, x, y, tt) => build(c, w.d, x, y, tt, n, k, 1), sx, sy, t, n, broken);
const prop = (w, name, n) => (ctx, sx, sy, t) => PROP[name](ctx, sx, sy, t, w.d.glow, n);

/** What stands in block (bx, by) of the city: made once. Each is { x, y, r?, draw, use? }. */
function blockThings(w, bx, by) {
  const key = bx * 1000 + by;
  let out = w.blocks.get(key);
  if (out) return out;
  out = [];
  const X = bx * BLOCK + LANE, Y = by * BLOCK + LANE, kind = district(w, bx, by), id = Math.abs(bx * 97 + by * 13), h = k => hash(id, k, w.seed + 40);
  const put = (fx, fy, more) => out.push({ x: Math.round(X + fx * IN), y: Math.round(Y + fy * IN), ...more });
  const bld = (fx, fy, k, n, broken) => put(fx, fy, { r: 46 * k + 10, draw: raise(w, n, k, broken) });
  const thing = (fx, fy, name, n, r = 0, use) => put(fx, fy, { r, draw: prop(w, name, n), use });
  const green = (fx, fy, i) => { const f = w.life.flora[(id + i) % Math.max(1, w.life.flora.length)]; if (f) put(fx, fy, { r: f.size === 2 ? 20 : 0, flora: f, draw: (ctx, sx, sy) => stamp(ctx, plant(f.seed, w.look.lush, f.size).image, sx, sy) }); };
  if (inCity(w, X + IN / 2, Y + IN / 2) && terrainAt(w, X + IN / 2, Y + IN / 2) !== SEA + 99) {
    if (kind === 'towers') { bld(0.27, 0.5, 1, id); bld(0.73, 0.58, 0.85 + h(1) * 0.35, id + 1); if (h(2) > 0.4) bld(0.5, 0.95, 0.6, id + 2); thing(0.06, 0.97, 'lamp', id); thing(0.94, 0.3, 'lamp', id); }
    else if (kind === 'homes') { for (let i = 0; i < 6; i++) bld(0.17 + (i % 3) * 0.33 + (h(i) - 0.5) * 0.1, 0.42 + Math.floor(i / 3) * 0.5, 0.36 + h(i + 6) * 0.22, id + i); green(0.34, 0.66, 0); green(0.66, 0.2, 1); thing(0.5, 0.66, 'lamp', id); }
    else if (kind === 'market') { for (let i = 0; i < 6; i++) thing(0.2 + (i % 3) * 0.3, 0.36 + Math.floor(i / 3) * 0.42, 'stall', id + i, 40, { kind: 'trade', label: 'TRADE AT THE STALL' }); thing(0.06, 0.6, 'crates', id, 24); thing(0.94, 0.9, 'crates', id + 1, 24); thing(0.5, 0.97, 'lamp', id); bld(0.9, 0.16, 0.4, id); }
    else if (kind === 'port') {
      for (const [fx, fy, n] of [[0.3, 0.42, 0], [0.72, 0.8, 1]]) { thing(fx, fy - 0.01, 'pad', id); put(fx, fy, { r: 56, draw: (ctx, sx, sy, t) => { const beat = (t + n * 700 + id * 90) % 1400, up = n === 1 && beat > 1000 ? (beat < 1200 ? (beat - 1000) * 1.4 : Math.max(0, (1400 - beat) * 1.4)) : 0; PROP.ship(ctx, sx, sy, t, w.d.glow, w.d.culture + n, up); } }); }
      thing(0.86, 0.3, 'crates', id, 24); thing(0.1, 0.9, 'crates', id + 2, 24); thing(0.6, 0.2, 'board', id, 30, { kind: 'dealer', label: 'SEE THE SHIPWRIGHT' });
    } else if (kind === 'works') { bld(0.3, 0.55, 0.8, id); bld(0.76, 0.5, 0.7, id + 3); thing(0.5, 0.9, 'tank', id, 30); thing(0.14, 0.94, 'tank', id + 1, 30); thing(0.9, 0.94, 'crates', id, 24); }
    else if (kind === 'garden') { for (let i = 0; i < 9; i++) { const a = i * 0.7 + h(i); green(0.5 + Math.cos(a) * (0.3 + h(i + 9) * 0.14), 0.52 + Math.sin(a) * (0.3 + h(i + 18) * 0.12), i); } thing(0.08, 0.5, 'lamp', id); thing(0.92, 0.5, 'lamp', id); }
    else if (kind === 'civic') { bld(0.5, 0.55, 1.6, id); thing(0.5, 0.94, 'board', id, 30, { kind: 'board', label: 'READ THE MISSION BOARD' }); thing(0.2, 0.92, 'banner', id); thing(0.8, 0.92, 'banner', id); thing(0.1, 0.4, 'banner', id); thing(0.9, 0.4, 'banner', id); }
    else if (kind === 'mind') { bld(0.5, 0.6, 1.25, id + 5); thing(0.5, 0.95, 'board', id + 2, 30, { kind: 'lore', label: 'READ THE ARCHIVE' }); thing(0.15, 0.9, 'lamp', id); thing(0.85, 0.9, 'lamp', id); }
    else if (kind === 'rubble') { bld(0.3, 0.55, 0.8, id, true); bld(0.72, 0.6, 0.7, id + 1, true); thing(0.5, 0.8, 'fire', id); thing(0.2, 0.9, 'fire', id); thing(0.85, 0.3, 'fire', id); }
    else if (kind === 'ruin' && terrainAt(w, X + IN / 2, Y + IN / 2) === PAVE) {
      bld(0.4, 0.6, 0.6 + h(1) * 0.6, id, true); if (h(2) > 0.5) bld(0.8, 0.5, 0.5, id + 1, true);
      if (h(3) > 0.55) thing(0.6, 0.9, 'relic', id, 0, { kind: 'take', good: 8, id: `r${id}`, label: 'TAKE THE RELIC' });
    }
  }
  w.blocks.set(key, out);
  return out;
}

/** The wild thing (a plant, or ore on a dead world) growing in cell (cx, cy), or null. */
function cellThing(w, cx, cy) {
  const key = cx * 1000 + cy;
  if (w.cells.has(key)) return w.cells.get(key);
  let out = null;
  const h = hash(cx, cy, w.seed + 30), x = cx * 150 + 20 + hash(cy, cx, w.seed + 31) * 110, y = cy * 150 + 20 + hash(cx + 5, cy, w.seed + 32) * 110, k = terrainAt(w, x, y);
  if (w.type === 'dead') { if (h < 0.035 && Math.hypot(x - C.x, y - C.y) > 300) out = { x, y, r: 30, draw: prop(w, 'ore', cx + cy), use: { kind: 'take', good: 9, id: `o${key}`, label: 'DIG OUT THE ORE' } }; }
  else if (h < ({ [LAND]: 0.3, [LUSH]: 0.85, [SHORE]: 0.14, [HIGH]: 0.12 }[k] ?? 0)) {
    const all = w.life.flora.filter(f => f.habitat === k), f = all[Math.floor(hash(cx, cy, w.seed + 33) * all.length)];
    if (f) out = { x, y, r: f.size === 2 ? 20 : 0, flora: f, draw: (ctx, sx, sy) => stamp(ctx, plant(f.seed, w.look.lush, f.size).image, sx, sy) };
  }
  if (w.cells.size > 9000) w.cells.clear();
  w.cells.set(key, out);
  return out;
}

const NATURAL = {
  grove(ctx, sx, sy, t, w, m) { const f = w.life.flora.find(f => f.size === 2) ?? w.life.flora[0]; for (let i = 0; i < 9; i++) { const a = i * 0.7; stamp(ctx, plant(f.seed + (i % 2), w.look.lush, 2).image, sx + Math.cos(a) * 190, sy + Math.sin(a) * 90 - 40); } },
  ribs(ctx, sx, sy) { const R = dots(ctx, sx, sy); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) for (let j = 0; j < 40; j++) { const k = j / 40; R(s * (34 - Math.sin(k * 2.6) * 30) + (i - 2.5) * 3, -j - 2 + (i - 2.5) * 5, 3, 1, j % 9 ? '#e8e0d0' : '#a8a090'); } R(-40, -4, 80, 3, '#d8d0c0'); },
  spring(ctx, sx, sy, t, w) { const R = dots(ctx, sx, sy), a = str(w.look.sea.map(v => v + 110)); for (let j = -9; j <= 9; j++) { const half = Math.round(30 * Math.sqrt(1 - (j / 9) ** 2)); R(-half, j - 4, half * 2, 1, Math.abs(j) > 7 ? '#8a8a98' : a); } for (let i = 0; i < 12; i++) { const life = (t * 0.5 + i * 11) % 50; R(-20 + (i * 7) % 40 + Math.sin(life * 0.2 + i) * 3, -6 - life, 1, 2, str([255, 255, 255], 1 - life / 50)); } },
};

/** Everything that stays put in a rectangle of the world. */
function statics(w, x0, y0, x1, y1) {
  const out = [];
  if (w.R) for (let by = Math.floor(y0 / BLOCK); by <= Math.floor(y1 / BLOCK); by++) for (let bx = Math.floor(x0 / BLOCK); bx <= Math.floor(x1 / BLOCK); bx++) out.push(...blockThings(w, bx, by));
  for (let cy = Math.floor(y0 / 150); cy <= Math.floor(y1 / 150); cy++) for (let cx = Math.floor(x0 / 150); cx <= Math.floor(x1 / 150); cx++) {
    const th = cellThing(w, cx, cy);
    if (th && !inCity(w, th.x, th.y)) out.push(th);
  }
  for (const m of w.marks) if (m.x > x0 - 300 && m.x < x1 + 300 && m.y > y0 - 300 && m.y < y1 + 300) out.push(m.thing ??= { x: m.x, y: m.y, r: m.r, use: { kind: 'mark', mark: m, label: `LOOK AT ${m.name}` },
    draw: m.form === 'hall' ? (ctx, sx, sy, t) => { raise(w, 900 + m.i * 7, 1.7)(ctx, sx, sy, t, m); label(ctx, m.name, sx, sy + 30); } : (ctx, sx, sy, t) => { NATURAL[m.form](ctx, sx, sy, t, w, m); label(ctx, m.name, sx, sy + 30); } });
  if (w.type === 'terraform') for (const p of w.sites) out.push(p.thing ??= { x: p.x, y: p.y, r: 130, draw: (ctx, sx, sy, t) => structure(ctx, `${w.key} site${p.x}`, 150, 190, (c, x, y, tt) => mega(c, 'reactor', x, y, w.d.glow, tt, 3, 1.6, 1), sx, sy, t, 1) });
  out.push(w.shuttle ??= { x: C.x, y: C.y - 40, r: 44, draw: (ctx, sx, sy) => { PROP.shuttle(ctx, sx, sy); label(ctx, 'YOUR SHUTTLE', sx, sy + 26); } });
  return out;
}
const label = (ctx, text, x, y) => drawShadowed(ctx, text, Math.round(x - textWidth(text, 1) / 2), Math.round(y), 1, '#fff0b0');

export function blocked(w, x, y) {
  if (x < 60 || y < 60 || x > MW - 60 || y > MH - 60 || terrainAt(w, x, y) === SEA) return true;
  return statics(w, x - 260, y - 260, x + 260, y + 260).some(t => t.r && Math.hypot(x - t.x, (y - t.y) * 1.7) < t.r);
}

// ---- the people ----
const peopleOf = (w, sp) => creature(5000 + w.g * 100 + sp, true, w.pol.who[sp].colour, 1.25 + hash(w.g, sp, 310) * 0.5);
const CROWD = { towers: 5, homes: 3, market: 6, port: 4, works: 4, garden: 3, civic: 6, mind: 3, rubble: 3 };
/** Who is out in block (bx, by) right now. They walk the streets round it, or stand about in its square. */
function citizens(w, bx, by, t) {
  const kind = district(w, bx, by), n = Math.round((CROWD[kind] ?? 0) * (w.type === 'capital' ? 1.4 : w.type === 'colony' ? 0.7 : 1)), out = [];
  if (!n || w.held === null || !inCity(w, bx * BLOCK + 345, by * BLOCK + 345)) return out;
  const pol = w.pol, slaves = pol.ties.filter(tie => tie[0] === 'enslaves' && tie[1] === w.held).map(tie => tie[2]), over = master(pol, w.held);
  const guests = pol.ties.filter(tie => tie[0] !== 'war' && (tie[1] === w.held || tie[2] === w.held)).map(tie => (tie[1] === w.held ? tie[2] : tie[1]));
  for (let i = 0; i < n; i++) {
    const id = Math.abs(bx * 97 + by * 13) * 10 + i, h = k => hash(id, k, w.seed + 50);
    let sp = w.held, role = 'citizen';
    if (slaves.length && (kind === 'works' || kind === 'port' ? h(1) < 0.6 : h(1) < 0.12)) { sp = slaves[Math.floor(h(2) * slaves.length)]; role = 'slave'; }
    else if (over && h(1) > 0.86) { sp = over[1]; role = 'overseer'; }
    else if (kind === 'rubble' || (w.foe !== null && h(1) > 0.8)) role = 'soldier';
    else if (guests.length && h(1) > 0.72) { sp = guests[Math.floor(h(2) * guests.length)]; role = 'guest'; }
    let x, y, way;
    if ((kind === 'market' || kind === 'civic' || kind === 'port' || kind === 'garden') && i % 2) { // milling about inside
      const a = t * 0.004 * (0.6 + h(3)) + h(4) * 6.28;
      x = bx * BLOCK + 345 + Math.cos(a) * (60 + h(5) * 130) + (h(6) - 0.5) * 160; y = by * BLOCK + 345 + Math.sin(a * 1.3) * (50 + h(7) * 100) + (h(8) - 0.5) * 120; way = -Math.sin(a);
    } else { // round the block, keeping to one side of the street
      const dir = h(3) > 0.5 ? 1 : -1, u = (((t * (0.5 + h(4) * 0.7) * dir + h(5) * 2400) % 2400) + 2400) % 2400, side = 18 + h(6) * 50, ox = bx * BLOCK + side, oy = by * BLOCK + side;
      [x, y, way] = u < 600 ? [ox + u, oy, dir] : u < 1200 ? [ox + 600, oy + u - 600, dir] : u < 1800 ? [ox + 1800 - u, oy + 600, -dir] : [ox, oy + 2400 - u, -dir];
    }
    out.push({ person: true, id, sp, role, x, y, flip: way < 0, f: Math.floor(t / 12 + id) % 2 });
  }
  return out;
}

/** The animals about: herds and loners, each in the kind of country it lives in. */
function herds(w, x0, y0, x1, y1, t) {
  const out = [];
  if (!w.life.fauna.length) return out;
  for (let cy = Math.floor((y0 - 300) / 700); cy <= Math.floor((y1 + 300) / 700); cy++) for (let cx = Math.floor((x0 - 300) / 700); cx <= Math.floor((x1 + 300) / 700); cx++) {
    const h = k => hash(cx, cy, w.seed + 60 + k);
    if (h(0) > 0.8) continue;
    const hx = cx * 700 + 100 + h(1) * 500, hy = cy * 700 + 100 + h(2) * 500, k = terrainAt(w, hx, hy);
    if (k === SEA || k >= PAVE && k <= PLAZA) continue;
    const all = w.life.fauna.filter(a => a.habitat === k || k === BARREN), a = all[Math.floor(h(3) * all.length)];
    if (!a) continue;
    for (let i = 0; i < (a.herd ? 3 + Math.floor(h(4) * 4) : 1); i++) {
      const ph = t * 0.003 * (1.5 - a.z * 0.4) + h(5) * 6.28 + i * 0.5;
      out.push({ animal: a, id: cx * 7919 + cy * 31 + i, x: hx + Math.cos(ph) * 230 + (i % 3 - 1) * 70 * a.z, y: hy + Math.sin(ph * 1.3) * 140 + (i >> 1) * 46 * a.z, flip: Math.sin(ph) > 0, f: Math.floor(t / 14 + i) % 2 });
    }
  }
  return out;
}

// ---- what they say ----
const HOW = ['WE BUILD NOTHING THAT NEEDS REPAIR. IT IS EASIER.', 'OUR CITIES ARE GROWN FROM ONE SEED CRYSTAL. THIS ONE TOOK A WEEK.', 'THE CITY IS ALIVE. IT KNOWS YOU ARE HERE AND HAS DECIDED IT DOES NOT MIND.', 'EVERY CELL IN THE MOUND IS A FAMILY. I HAVE ELEVEN THOUSAND SISTERS.', 'WE GAVE UP THE GROUND LONG AGO. THE GROUND IS FOR PLANTS.', 'A HOME IS WOUND, NOT BUILT. YOU ADD A TURN FOR EACH CHILD.', 'UNDER THE CAP IT IS ALWAYS EVENING. WE LIKE EVENING.', 'EVERY CUBE HOLDS A CITY THE SIZE OF YOUR WORLD. WE FOLD THEM SMALL.', 'THE FIRE IS A STAR WE KEPT. IT IS QUITE TAME.'];
const HUMAN = ['A HUMAN. I HAVE SEEN ONE IN A BOOK FOR CHILDREN.', 'YOUR WHOLE PLANET RUNS ON LESS POWER THAN THIS STREET LAMP.', 'YOU CAME IN THAT? AND YOU LIVED? REMARKABLE.', 'DO NOT WORRY. WE WERE SMALL ONCE TOO. NOT THIS SMALL, BUT SMALL.', 'YOU STILL BURN THINGS TO MOVE. THAT IS RATHER SWEET.', 'MY CHILD WANTS TO KNOW IF YOU CAN DO A TRICK.'];
function speech(w, c, turn) {
  const pol = w.pol, name = i => pol.who[i].name, me = c.sp, foes = enemies(pol, me), pool = [];
  if (c.role === 'slave') pool.push(`THE ${name(w.held)} OWN US. KEEP YOUR VOICE DOWN.`, 'I CARRY. I DO NOT ASK WHAT IS IN THE BOX.', 'MY WORLD HAD TWO MOONS. I AM TOLD IT STILL DOES.', 'ONE DAY THE COLLARS COME OFF. WE REMEMBER HOW TO BUILD.');
  else if (c.role === 'overseer') pool.push(`THE ${name(w.held)} WORK. WE SEE THAT THEY DO. IT IS A TIDY ARRANGEMENT.`, 'DO NOT TALK TO THEM. THEY HAVE QUOTAS.');
  else if (c.role === 'soldier') pool.push(`THE ${name(w.foe ?? foes[0] ?? me)} TOOK THE NEXT SYSTEM LAST NIGHT. THEY WILL NOT TAKE THIS ONE.`, 'STAY OFF THE ROOFS. THEIR SHIPS SEE HEAT.', 'I WAS A GARDENER, BEFORE.');
  else {
    pool.push(HOW[w.d.culture], HUMAN[(c.id + turn) % HUMAN.length], HUMAN[(c.id * 3 + turn) % HUMAN.length]);
    for (const line of standing(pol, me)) pool.push(line.startsWith('AT WAR') ? `WE ARE AT WAR WITH THE ${name(foes[0])}. I HAVE NOT SEEN MY BROTHER IN A YEAR.` : line.startsWith('AT PEACE') ? 'WE HAVE HAD PEACE FOR NINE THOUSAND YEARS. IT IS GOOD FOR TRADE.' : line.startsWith('ENSLAVES') ? 'THE ONES IN COLLARS? THEY LOST. THAT IS ALL IT IS.' : line.startsWith('ENSLAVED') || line.startsWith('RULED') ? 'WE HAVE MASTERS. WE DO NOT SPEAK OF IT IN THE STREET.' : 'WE RULE OTHERS. THEY ARE BETTER FOR IT. MOSTLY.');
    if (c.role === 'guest') pool.push(`I AM ONLY VISITING. THE ${name(w.held)} MAKE GOOD HOSTS AND TERRIBLE FOOD.`);
    const cheap = GOODS.slice(0, 8).map((good, i) => [price(w, i) / good[1], good[0]]).sort((a, b) => a[0] - b[0])[0];
    pool.push(`${cheap[1]} IS CHEAP HERE. BUY IT AND SELL IT ON ANOTHER WORLD.`, `THIS WORLD HAS ${w.life.fauna.length} KINDS OF ANIMAL. I HAVE SEEN FOUR.`);
  }
  return pool[(c.id + turn * 7) % pool.length];
}
const price = (w, i) => Math.max(2, Math.round(GOODS[i][1] * (0.5 + hash(w.seed, i, 400) * 1.1) * ((w.d.culture + i) % 4 === 0 ? 0.5 : 1)));
const BEHAVE = ['LIVES IN HERDS.', 'HUNTS ALONE.', 'ONLY COMES OUT WHEN THE SUN IS LOW.', 'SINGS TO FIND ITS MATE.', 'IS EATEN BY NEARLY EVERYTHING.', 'CAN COUNT, THE LOCALS SAY.', 'SLEEPS STANDING UP.', 'NEVER STOPS GROWING.'];
const GROW = ['DRINKS LIGHT AND STORES IT.', 'CLOSES WHEN TOUCHED.', 'IS BREWED INTO A DRINK.', 'GLOWS BEFORE RAIN.', 'IS OLDER THAN THE CITY.', 'MOVES A PACE A YEAR.'];
function entry(w, life) {
  const n = Number(life.id.slice(1)), L = w.life;
  if (life.id[0] === 'f') return [`${GROW[(n + w.seed) % GROW.length]} ITS SEEDS RIDE ON THE ${L.fauna[(n * 3) % L.fauna.length].name}.`, `GROWS ${['ON OPEN GROUND', 'IN THE THICK GROWTH', 'ON THE SHORE', 'UP ON THE HIGH ROCK'][[LAND, LUSH, SHORE, HIGH].indexOf(life.habitat)]}.`];
  const food = n % 3 === 0 ? L.fauna[(n + 5) % L.fauna.length].name : L.flora[(n * 5) % L.flora.length].name;
  return [`${life.z > 1.5 ? 'HUGE' : life.z < 0.7 ? 'SMALL' : 'MIDDLING'}. EATS ${food}. ${BEHAVE[(n + w.seed) % BEHAVE.length]}`];
}

function fold(text, wide) {
  const lines = [''];
  for (const word of String(text).toUpperCase().split(' ')) {
    if (textWidth(`${lines[lines.length - 1]} ${word}`, 1) > wide) lines.push(word);
    else lines[lines.length - 1] += (lines[lines.length - 1] ? ' ' : '') + word;
  }
  return lines;
}

/** You, on one world: walking, looking, and the panels that open. */
export class Surface {
  constructor(w) {
    this.w = w; this.t = 0; this.you = { x: C.x, y: C.y + 70, face: 'down', step: 0, moving: false };
    this.panel = null; this.near = null; this.note = null; this.turn = 0;
    this.seen = S.seen[w.key] ??= [];
    if (!S.visited[w.key]) { S.visited[w.key] = 1; this.say(`NEW WORLD: ${w.name}`); }
    if (w.held !== null) S.met[`${w.g}.${w.held}`] = 1;
    save();
  }

  say(text) { this.note = { text, until: this.t + 220 }; }
  pay(n, why) { S.credits += n; this.say(`${why}  +${n} CREDITS`); save(); }
  spot(id) { if (this.seen.includes(id)) return false; this.seen.push(id); this.missions(); save(); return true; }

  offers() { // three jobs, new ones each time one is done
    const w = this.w, g = (w.seed + S.done) % 8, n = 2 + (w.seed + S.done) % 3;
    return [
      { id: `${w.key}:d:${S.done}`, kind: 'deliver', good: g, n, world: w.key, where: w.name, text: `BRING ${n} ${GOODS[g][0]} TO THIS BOARD`, pay: GOODS[g][1] * n * 2 + 60 },
      { id: `${w.key}:c:${S.done}`, kind: 'catalogue', world: w.key, where: w.name, from: this.seen.length, n: Math.min(6, w.total - this.seen.length), text: 'CATALOGUE 6 MORE THINGS ON THIS WORLD', pay: 180 },
      { id: `${w.key}:t:${S.done}`, kind: 'talk', from: S.talks, n: 5, text: 'SPEAK WITH 5 PEOPLE, ANYWHERE', pay: 90 },
    ].filter(o => o.n > 0);
  }
  progress(m) { return m.kind === 'deliver' ? Math.min(m.n, S.cargo[m.good] ?? 0) : m.kind === 'catalogue' ? Math.min(m.n, (S.seen[m.world]?.length ?? 0) - m.from) : Math.min(m.n, S.talks - m.from); }
  /** Pay out what is finished. Deliveries are only handed in at their own board. */
  missions(atBoard = false) {
    for (const m of [...S.missions]) {
      if (this.progress(m) < m.n || (m.kind === 'deliver' && !(atBoard && m.world === this.w.key))) continue;
      if (m.kind === 'deliver') { S.cargo[m.good] -= m.n; if (!S.cargo[m.good]) delete S.cargo[m.good]; }
      S.missions.splice(S.missions.indexOf(m), 1); S.done++;
      this.pay(m.pay, 'MISSION DONE');
    }
  }

  /** Returns true when it has used the escape key (to close a panel). */
  update(input) {
    this.t++;
    const P = input.pressed, k = input.held, you = this.you, w = this.w, p = this.panel;
    const upKey = P.has('w') || P.has('arrowup'), downKey = P.has('s') || P.has('arrowdown'), left = P.has('a') || P.has('arrowleft'), right = P.has('d') || P.has('arrowright');
    if (p) {
      if (P.has('escape') || (P.has('e') && !p.rows) || P.has('j')) { this.panel = null; return true; }
      if (p.rows) {
        if (upKey) p.at = (p.at + p.rows.length - 1) % p.rows.length;
        if (downKey) p.at = (p.at + 1) % p.rows.length;
        if (left || right || P.has('e')) this.choose(p, right || P.has('e') ? 1 : -1);
      }
      return false;
    }
    if (P.has('j') || P.has('tab')) { this.panel = { kind: 'journal' }; return false; }
    const fast = (k.has('shift') ? 11 : 5) + S.boots * 2;
    let dx = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0), dy = (k.has('s') || k.has('arrowdown') ? 1 : 0) - (k.has('w') || k.has('arrowup') ? 1 : 0);
    you.moving = !!(dx || dy);
    if (you.moving) {
      const n = Math.hypot(dx, dy);
      dx *= fast / n; dy *= fast / n;
      if (!blocked(w, you.x + dx, you.y)) you.x += dx;
      if (!blocked(w, you.x, you.y + dy)) you.y += dy;
      you.face = dx ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
      you.step++;
    }
    // the nearest thing worth a look
    let best = null, far = 1e9;
    const reach = (thing, limit, use) => { const d = Math.hypot(thing.x - you.x, thing.y - you.y); if (d < limit && d < far) { far = d; best = { thing, use }; } };
    for (const th of statics(w, you.x - 200, you.y - 200, you.x + 200, you.y + 200)) {
      if (th.use && !(th.use.kind === 'take' && S.taken[`${w.key}${th.use.id}`])) reach(th, th.use.kind === 'mark' ? 210 : 120, th.use);
      else if (th.flora) reach(th, 70, { kind: 'life', life: th.flora, label: this.seen.includes(th.flora.id) ? th.flora.name : 'SCAN THIS PLANT' });
    }
    this.crowd = this.crowd ?? [];
    for (const c of this.crowd) {
      if (c.person) reach(c, 90, { kind: 'talk', who: c, label: `TALK TO THE ${w.pol.who[c.sp].name}` });
      else reach(c, 110, { kind: 'life', life: c.animal, label: this.seen.includes(c.animal.id) ? c.animal.name : 'SCAN THIS ANIMAL' });
    }
    this.near = best;
    if (best && P.has('e')) this.use(best.use);
    return false;
  }

  use(u) {
    const w = this.w;
    if (u.kind === 'talk') {
      const c = u.who; S.talks++; this.turn++; S.met[`${w.g}.${c.sp}`] = 1; this.missions(); save();
      this.panel = { kind: 'text', title: `${w.pol.who[c.sp].name}${c.role === 'slave' ? ', IN A COLLAR' : c.role === 'soldier' ? ', SOLDIER' : c.role === 'overseer' ? ', OVERSEER' : ''}`, lines: fold(speech(w, c, this.turn), 860), face: peopleOf(w, c.sp) };
    } else if (u.kind === 'life') {
      const fresh = this.spot(u.life.id);
      if (fresh) this.pay(15, `CATALOGUED ${u.life.name}`);
      this.panel = { kind: 'text', title: `${u.life.name}  (${this.seen.length} OF ${w.total} ON THIS WORLD)`, lines: entry(w, u.life).flatMap(l => fold(l, 860)) };
    } else if (u.kind === 'mark') {
      if (this.spot(u.mark.id)) this.pay(40, `FOUND ${u.mark.name}`);
      this.panel = { kind: 'text', title: u.mark.name, lines: fold(u.mark.text, 860) };
    } else if (u.kind === 'take') {
      if (carried() >= S.hold) return this.say('YOUR HOLD IS FULL');
      S.taken[`${w.key}${u.id}`] = 1; S.cargo[u.good] = (S.cargo[u.good] ?? 0) + 1; save();
      this.say(`TAKEN: ${GOODS[u.good][0]}. SELL IT AT ANY MARKET.`);
    } else if (u.kind === 'trade') this.panel = { kind: 'trade', at: 0, rows: GOODS.map((_, i) => i) };
    else if (u.kind === 'board') { this.missions(true); this.panel = { kind: 'board', at: 0, rows: this.offers() }; }
    else if (u.kind === 'dealer') this.panel = { kind: 'dealer', at: 0, rows: ['hold', 'boots'] };
    else if (u.kind === 'lore') {
      const sp = w.held, key = `${w.g}.${sp}`, who = w.pol.who[sp].name;
      if (!S.lore[key]) { S.lore[key] = 1; this.pay(60, `LEARNED THE HISTORY OF THE ${who}`); }
      this.panel = { kind: 'text', title: `THE ARCHIVE OF THE ${who}`, face: peopleOf(w, sp), lines: [...fold(`THE ${who} ARE ${CULTURES[w.d.culture].name}. ${HOW[w.d.culture]}`, 860), ...standing(w.pol, sp).flatMap(l => fold(l, 860)), ...fold('THEY PASSED WHERE HUMANITY IS NOW BEFORE YOUR SUN HAD PLANETS.', 860)] };
    }
  }

  choose(p, way) {
    const w = this.w, row = p.rows[p.at];
    if (p.kind === 'trade') {
      const cost = row < 8 ? price(w, row) : GOODS[row][1];
      if (way > 0 && row < 8) { if (S.credits < cost) this.say('NOT ENOUGH CREDITS'); else if (carried() >= S.hold) this.say('YOUR HOLD IS FULL'); else { S.credits -= cost; S.cargo[row] = (S.cargo[row] ?? 0) + 1; } }
      else if (way < 0 && S.cargo[row]) { S.credits += Math.floor(cost * 0.9); if (!--S.cargo[row]) delete S.cargo[row]; }
    } else if (p.kind === 'board') {
      if (S.missions.some(m => m.id === row.id)) this.say('YOU ALREADY HAVE THAT ONE'); else if (S.missions.length >= 4) this.say('FINISH SOME WORK FIRST'); else { S.missions.push(row); this.say('MISSION TAKEN. J SHOWS YOUR JOURNAL.'); }
    } else if (p.kind === 'dealer') {
      const cost = row === 'hold' ? 150 + S.hold * 25 : 400 * (S.boots + 1);
      if (S.credits < cost) this.say('NOT ENOUGH CREDITS'); else if (row === 'boots' && S.boots >= 3) this.say('NO FASTER THAN THAT'); else { S.credits -= cost; if (row === 'hold') S.hold += 4; else S.boots++; }
    }
    save();
  }

  draw(ctx, drawYou) {
    const w = this.w, you = this.you, t = this.t, cx = Math.round((you.x - W / 2) / D) * D, cy = Math.round((you.y - H / 2) / D) * D;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#05040e'; ctx.fillRect(0, 0, W, H);
    for (let ty = Math.floor(cy / SPAN); ty <= (cy + H) / SPAN; ty++) for (let tx = Math.floor(cx / SPAN); tx <= (cx + W) / SPAN; tx++) {
      if (tx >= 0 && ty >= 0 && tx * SPAN < MW && ty * SPAN < MH) ctx.drawImage(tile(w, tx, ty), tx * SPAN - cx, ty * SPAN - cy, SPAN, SPAN);
    }
    const x0 = cx - 300, y0 = cy - 120, x1 = cx + W + 300, y1 = cy + H + 1300, list = [];
    for (const th of statics(w, x0, y0, x1, y1)) if (!(th.use?.kind === 'take' && S.taken[`${w.key}${th.use.id}`])) list.push({ y: th.y, draw: () => th.draw(ctx, th.x - cx, th.y - cy, t, th) });
    const crowd = this.crowd = [];
    if (w.R) for (let by = Math.floor((cy - 200) / BLOCK) - 1; by <= Math.floor((cy + H + 200) / BLOCK); by++) for (let bx = Math.floor((cx - 200) / BLOCK) - 1; bx <= Math.floor((cx + W + 200) / BLOCK); bx++) crowd.push(...citizens(w, bx, by, t));
    crowd.push(...herds(w, cx - 200, cy - 200, cx + W + 200, cy + H + 300, t));
    for (const c of crowd) list.push({ y: c.y, draw: () => {
      const sx = c.x - cx, sy = c.y - cy, body = c.person ? peopleOf(w, c.sp) : creature(c.animal.seed, false, [255, 255, 255], c.animal.z);
      ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(Math.round(sx - body.w), Math.round(sy), body.w * 2, 8);
      stamp(ctx, body.frames[c.f], sx, sy, c.flip);
      if (c.role === 'slave') { const R = dots(ctx, sx, sy); R(-4, -body.h - 6, 8, 6, '#4a4458'); R(-4, -body.h - 6, 8, 1, '#7a7490'); R(-5, -body.h * 0.55, 10, 1, str(w.pol.who[w.held].colour)); }
      if (c.role === 'soldier') { const R = dots(ctx, sx, sy); R(c.flip ? -9 : 8, -body.h * 0.9, 1, body.h * 0.8, '#c8d0e8'); R(c.flip ? -10 : 7, -body.h * 0.9 - 2, 3, 3, str(w.d.glow)); }
    } });
    list.push({ y: you.y, draw: () => drawYou(ctx, you.x - cx, you.y - cy, you) });
    list.sort((a, b) => a.y - b.y).forEach(s => s.draw());
    if (w.foe !== null) this.war(ctx);
    this.hud(ctx);
  }

  war(ctx) {
    const pol = this.w.pol, t = this.t;
    for (let k = 0; k < 4; k++) {
      const beat = (t + k * 47) % 150, turn = Math.floor((t + k * 47) / 150);
      if (beat > 30) continue;
      const x = hash(k, turn, 95) * W, y = 80 + hash(turn, k, 96) * 420;
      ctx.fillStyle = str(pol.who[k % 2 ? this.w.foe : this.w.held].colour, 1 - beat / 30);
      if (beat < 10) for (let n = 0; n < 24; n++) ctx.fillRect(Math.round((x + (24 - n) * 14) / 4) * 4, Math.round((y - (24 - n) * 18 * (1 - beat / 10) - n) / 4) * 4, 8, 12);
      else for (let n = 0; n < 16; n++) { const r = (beat - 8) * 5; ctx.fillRect(Math.round((x + Math.cos(n * 0.39) * r) / 4) * 4, Math.round((y + Math.sin(n * 0.39) * r * 0.6) / 4) * 4, 8, 8); }
    }
  }

  hud(ctx) {
    const w = this.w, pol = w.pol, mid = (text, y, scale, col) => drawShadowed(ctx, text, Math.round(W / 2 - textWidth(text, scale) / 2), y, scale, col);
    mid(`${w.name}  -  ${w.look.name}`, 16, 2, '#ffffff');
    const who = w.held === null ? TYPES[w.type][0] : `${TYPES[w.type][0]} OF THE ${pol.who[w.held].name}, ${CULTURES[w.d.culture].name}${w.foe !== null ? `  -  UNDER ATTACK BY THE ${pol.who[w.foe].name}` : ''}`;
    mid(who, 38, 1, w.held === null ? '#c0ccff' : str(pol.who[w.held].colour.map(v => Math.min(255, v + 70))));
    drawShadowed(ctx, `${S.credits} CREDITS`, 16, 58, 2, '#ffe488');
    drawShadowed(ctx, `HOLD ${carried()} OF ${S.hold}    LIFE ${this.seen.length} OF ${w.total}    ${rank()}`, 16, 80, 1, '#e0e8ff');
    S.missions.slice(0, 4).forEach((m, i) => drawShadowed(ctx, `${this.progress(m) >= m.n ? 'DONE: ' : ''}${m.text.replace('THIS BOARD', m.where ?? '').replace('ON THIS WORLD', `ON ${m.where ?? ''}`)}  ${this.progress(m)}/${m.n}`, 16, 96 + i * 12, 1, this.progress(m) >= m.n ? '#9affb0' : '#aab6e8'));
    if (this.note && this.t < this.note.until) mid(this.note.text, 110, 2, '#9affb0');
    const p = this.panel;
    if (!p) {
      if (this.near) mid(`E: ${this.near.use.label}`, H - 56, 2, '#fff0a0');
      mid('WASD: WALK   SHIFT: RUN   E: USE   J: JOURNAL   ESC: LEAVE', H - 18, 1, '#aab6e8');
      return;
    }
    const rows = p.kind === 'text' ? p.lines.length : p.kind === 'journal' ? 15 : p.rows.length + 2, h = 54 + rows * 14, y = H - h - 14;
    ctx.fillStyle = 'rgba(8,8,22,0.93)'; ctx.fillRect(30, y, W - 60, h);
    ctx.fillStyle = w.held === null ? '#8a94c0' : str(pol.who[w.held].colour); ctx.fillRect(30, y, W - 60, 3);
    const line = (text, i, col = '#e0e8ff', x = 50) => drawText(ctx, text, x, y + 40 + i * 14, 1, col);
    const head = text => drawText(ctx, text, 50, y + 14, 2, '#ffe488');
    if (p.kind === 'text') {
      head(p.title); p.lines.forEach((l, i) => line(l, i));
      if (p.face) stamp(ctx, p.face.frames[Math.floor(this.t / 20) % 2], W - 110, y - 4);
    } else if (p.kind === 'trade') {
      head(`MARKET   ${S.credits} CREDITS   HOLD ${carried()}/${S.hold}`);
      p.rows.forEach((g, i) => line(`${i === p.at ? '> ' : '  '}${GOODS[g][0].padEnd(14)} ${g < 8 ? `BUY ${String(price(w, g)).padStart(4)}` : '  NOT SOLD'}   SELL ${String(Math.floor((g < 8 ? price(w, g) : GOODS[g][1]) * 0.9)).padStart(4)}   YOU HAVE ${S.cargo[g] ?? 0}`, i, i === p.at ? '#ffffff' : '#aab6e8'));
      line('W/S: CHOOSE   D OR E: BUY ONE   A: SELL ONE   ESC: DONE', p.rows.length + 0.6, '#9affb0');
    } else if (p.kind === 'board') {
      head('MISSION BOARD');
      p.rows.forEach((m, i) => line(`${i === p.at ? '> ' : '  '}${m.text}   PAYS ${m.pay}${S.missions.some(x => x.id === m.id) ? '   (TAKEN)' : ''}`, i, i === p.at ? '#ffffff' : '#aab6e8'));
      line('W/S: CHOOSE   E: TAKE IT   ESC: DONE', p.rows.length + 0.6, '#9affb0');
    } else if (p.kind === 'dealer') {
      head(`SHIPWRIGHT   ${S.credits} CREDITS`);
      line(`${p.at === 0 ? '> ' : '  '}A BIGGER HOLD (+4, NOW ${S.hold})   COSTS ${150 + S.hold * 25}`, 0, p.at === 0 ? '#ffffff' : '#aab6e8');
      line(`${p.at === 1 ? '> ' : '  '}FASTER BOOTS (LEVEL ${S.boots} OF 3)   COSTS ${400 * (S.boots + 1)}`, 1, p.at === 1 ? '#ffffff' : '#aab6e8');
      line('W/S: CHOOSE   E: BUY   ESC: DONE', 2.6, '#9affb0');
    } else {
      head(`JOURNAL   ${rank()}   ${S.credits} CREDITS`);
      const life = Object.values(S.seen).reduce((a, b) => a + b.length, 0), cargo = Object.entries(S.cargo).map(([g, n]) => `${n} ${GOODS[g][0]}`).join(', ') || 'NOTHING';
      line(`WORLDS WALKED: ${Object.keys(S.visited).length}     PEOPLES MET: ${Object.keys(S.met).length}     HISTORIES LEARNED: ${Object.keys(S.lore).length}     THINGS CATALOGUED: ${life}     MISSIONS DONE: ${S.done}`, 0, '#ffffff');
      line(`IN YOUR HOLD (${carried()}/${S.hold}): ${cargo}`, 1);
      line(`ON THIS WORLD: ${this.seen.length} OF ${w.total} CATALOGUED`, 2.5, '#ffe488');
      const names = [...w.life.flora, ...w.life.fauna, ...w.marks].map(l => (this.seen.includes(l.id) ? l.name : '?????'));
      for (let i = 0; i < names.length; i++) drawText(ctx, names[i], 50 + (i % 4) * 215, y + 40 + (3.5 + Math.floor(i / 4)) * 14, 1, names[i] === '?????' ? '#5a6488' : '#9affb0');
      line(S.missions.length ? `WORK: ${S.missions.map(m => m.text.replace('THIS BOARD', m.where ?? '')).join('  /  ')}`.slice(0, 140) : 'NO WORK TAKEN. FIND A MISSION BOARD IN A CITY SQUARE.', 12.5, '#aab6e8');
    }
  }
}
