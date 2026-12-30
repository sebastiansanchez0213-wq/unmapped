// Where Osseon's great bones stand, and the little that grows between them. Few and far apart: the sand is the rest.
// (How they look: client/bonelandart.js.) No drawing.

const SITE = 860;
/** Half the width and the depth of each one's foot, in px. Nothing wide here: you walk through it. */
export const SIZE = { ribs: [204, 26], skull: [124, 34], spine: [186, 20], tree: [18, 14], femur: [28, 18], conch: [92, 28], coral: [26, 14], palm: [16, 12] };
const VALLEY = ['ribs', 'tree', 'skull', 'tree', 'spine', 'femur', 'ribs', 'tree'], SHORE = ['palm', 'coral', 'conch', 'palm', 'palm'];
const GROVE = { valley: ['tree', 'tree', 'femur'], shore: ['palm', 'palm', 'coral'] };
const LOW = { valley: ['tuft', 'wisp', 'tuft'], shore: ['reeds', 'stones', 'reeds'] };

/** hash(i, j, salt); ground(x, y): 'valley' or 'shore'; free(x, y, half width): may something stand here? */
export function bonesOf({ hash, ground, free }) {
  const cells = new Map();
  const cell = (i, j) => {
    const key = i * 4096 + j; let out = cells.get(key); if (out) return out; out = [];
    const put = (k, x, y, h) => { x = Math.round(x / 4) * 4; y = Math.round(y / 4) * 4; if (free(x, y, SIZE[k]?.[0] ?? 0)) out.push({ id: `${key}.${out.length}`, k, x, y, v: (h >>> 7) % 2, flip: (h & 64) > 0 }); };
    const h = hash(i, j, 71), x = (i + 0.24 + (h % 520) / 1000) * SITE, y = (j + 0.24 + ((h >>> 10) % 520) / 1000) * SITE, list = ground(x, y) === 'shore' ? SHORE : VALLEY;
    const crowd = (hash(i >> 2, j >> 2, 75) % 1000) / 1000, bare = crowd < 0.36, thick = crowd > 0.66; // some stretches are bare sand, some are thick with it
    if ((h >>> 21) % 10 < (bare ? 3 : thick ? 10 : 8)) put(list[hash(i, j, 72) % list.length], x, y, h);
    if (thick) for (let n = 0; n < 5; n++) { const q = hash(i * 9 + n, j, 76), u = (i + 0.08 + (q % 840) / 1000) * SITE, w = (j + 0.08 + ((q >>> 10) % 840) / 1000) * SITE, k = GROVE[ground(u, w)][(q >>> 20) % 3], hw = SIZE[k][0]; if (out.every(o => Math.abs(o.x - u) > (SIZE[o.k]?.[0] ?? 0) + hw + 56 || Math.abs(o.y - w) > 130)) put(k, u, w, q); }
    for (let n = 0; n < (bare ? 1 : thick ? 7 : 3); n++) { const q = hash(i * 11 + n, j, 73), u = (i + (q % 1000) / 1000) * SITE, w = (j + ((q >>> 10) % 1000) / 1000) * SITE; put(LOW[ground(u, w)][(q >>> 20) % 3], u, w, q); }
    if (cells.size > 3000) cells.clear();
    cells.set(key, out); return out;
  };
  /** Everything whose foot is in this box. */
  const inside = (x0, y0, x1, y1) => { const out = []; for (let j = Math.floor(y0 / SITE); j <= Math.floor(y1 / SITE); j++) for (let i = Math.floor(x0 / SITE); i <= Math.floor(x1 / SITE); i++) for (const t of cell(i, j)) if (t.x >= x0 && t.x <= x1 && t.y >= y0 && t.y <= y1) out.push(t); return out; };
  /** Your feet (24 px below your middle) would be in one. */
  const blocks = (x, y) => inside(x - 230, y - 20, x + 230, y + 70).some(t => SIZE[t.k] && Math.abs(x - t.x) < SIZE[t.k][0] + 10 && y + 24 > t.y - SIZE[t.k][1] && y + 24 < t.y + 6);
  return { inside, blocks };
}
