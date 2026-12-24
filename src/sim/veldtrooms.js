// Veldt: the rooms. Every house you can enter has its own room past the edge of the map (upstairs is the next one), so
// where you stand says which house you are in. A room is a floor seen from above with its back wall standing behind.

import { HOUSES } from './veldttown.js';
import { MW, hash } from './veldtmap.js';

const COLS = 40, WIDE = 1500, HIGH = 1300, OFF = MW + 1000, ROWY = 900;
export const FAR = OFF + COLS * WIDE; // past this are the stages (roofs, planks, the great loom)
export const OPEN = HOUSES.filter(b => b.in);
const slot = new Map(OPEN.map((b, i) => [b.i, i])), kept = new Map();

/** What stands in rooms: [half width, how deep]. (0: flat, or on the wall) */
export const FURNITURE = { bed: [44, 40], stove: [30, 26], shelf: [46, 14], table: [40, 26], stool: [12, 10], loom: [52, 22], chest: [26, 18], jars: [24, 14], rug: [0, 0], stairs: [40, 34], down: [0, 0], lamp: [8, 8], basket: [18, 14], cradle: [26, 16], barrel: [18, 14], counter: [90, 20], oven: [66, 34], desk: [26, 14], board: [0, 0], cot: [36, 34], screen: [34, 8], hay: [48, 28], vat: [40, 26], rack: [46, 12], spindle: [22, 14], window: [0, 0], cloth: [0, 0], goods: [54, 24], pillar: [12, 12], bench: [52, 12], bolt: [34, 18], bell: [0, 0], plant: [16, 12], mirror: [0, 0], wheel: [30, 14], books: [40, 14] };

/** Who is in, and where, for the special rooms. */
const FIXED = {
  inn: { w: 760, h: 420, items: [['counter', 200, 96], ['shelf', 150, 14], ['shelf', 250, 14], ['stove', 690, 40], ['table', 180, 260], ['stool', 120, 262], ['stool', 240, 262], ['table', 420, 180], ['stool', 360, 182], ['stool', 482, 182], ['table', 590, 300], ['stool', 530, 302], ['stool', 652, 302], ['rug', 390, 300], ['window', 420], ['window', 560], ['lamp', 40, 60], ['stairs', 700, 170], ['barrel', 40, 380], ['barrel', 80, 392]], folk: [['peddler', 200, 66, 'inn'], ['brute', 180, 226, 'drink'], ['snail', 420, 146, 'drink'], ['heron', 652, 336, 'drink']] },
  market: { w: 900, h: 460, items: [['goods', 130, 130, 0], ['goods', 330, 130, 1], ['goods', 560, 130, 2], ['goods', 770, 130, 3], ['goods', 130, 310, 4], ['goods', 330, 310, 5], ['goods', 560, 310, 0], ['goods', 770, 310, 1], ['bolt', 60, 30], ['bolt', 450, 30], ['bolt', 840, 30], ['pillar', 230, 220], ['pillar', 670, 220], ['pillar', 230, 400], ['pillar', 670, 400], ['cloth', 230], ['cloth', 670], ['lamp', 450, 210]], folk: [['potcrab', 130, 92, 'market'], ['moth', 560, 92, 'market'], ['stack', 330, 272, 'market'], ['peddler', 770, 272, 'market'], ['horned', 450, 340, 'shop']] },
  school: { w: 680, h: 420, items: [['board', 300], ['desk', 180, 190], ['desk', 300, 190], ['desk', 420, 190], ['desk', 180, 290], ['desk', 300, 290], ['desk', 420, 290], ['books', 560, 14], ['books', 620, 130], ['plant', 40, 40], ['window', 480], ['stove', 640, 330], ['rug', 300, 90]], folk: [['masked', 380, 80, 'school'], ['kid', 180, 156, 'pupil'], ['kid', 300, 156, 'pupil'], ['kid', 420, 256, 'pupil'], ['kid', 180, 256, 'pupil']] },
  clinic: { w: 660, h: 400, items: [['cot', 110, 90], ['cot', 230, 90], ['screen', 330, 100], ['cot', 430, 90], ['cot', 550, 90], ['shelf', 600, 14], ['table', 130, 270], ['jars', 560, 270], ['window', 170], ['window', 490], ['basket', 60, 330], ['lamp', 330, 30]], folk: [['moth', 330, 190, 'clinic'], ['horned', 164, 130, 'patient'], ['button', 484, 130, 'patient']] },
  bakery: { w: 560, h: 360, items: [['oven', 430, 70], ['counter', 180, 150], ['shelf', 120, 14], ['shelf', 230, 14], ['barrel', 40, 60], ['barrel', 48, 96], ['basket', 330, 250], ['table', 450, 230], ['window', 320]], folk: [['potcrab', 180, 116, 'bakery'], ['kid', 340, 190, 'shop']] },
  barn: { w: 860, h: 480, items: [['hay', 90, 70], ['hay', 200, 50], ['hay', 120, 160], ['hay', 770, 60], ['hay', 700, 130], ['hay', 790, 190], ['pillar', 290, 180], ['pillar', 570, 180], ['pillar', 290, 340], ['pillar', 570, 340], ['wheel', 430, 60], ['basket', 390, 110], ['basket', 480, 110], ['bolt', 90, 400], ['barrel', 800, 430], ['stairs', 640, 40]], folk: [['brute', 430, 170, 'barn'], ['snail', 640, 300, 'barn'], ['goat', 200, 300, 'goat'], ['goat', 720, 330, 'goat']] },
  dyeworks: { w: 820, h: 440, items: [['vat', 130, 120, 0], ['vat', 270, 120, 1], ['vat', 410, 120, 2], ['vat', 550, 120, 3], ['rack', 200, 280, 0], ['rack', 400, 280, 1], ['rack', 600, 280, 2], ['stove', 760, 60], ['jars', 700, 40], ['cloth', 340], ['cloth', 620], ['barrel', 40, 380], ['barrel', 780, 390]], folk: [['heron', 340, 170, 'dye'], ['potcrab', 680, 200, 'dye'], ['heron', 500, 340, 'dye']] },
  guild: { w: 820, h: 440, items: [['loom', 130, 90], ['loom', 290, 90], ['loom', 530, 90], ['loom', 690, 90], ['wheel', 130, 260], ['wheel', 270, 260], ['wheel', 550, 260], ['wheel', 690, 260], ['bolt', 60, 380], ['bolt', 760, 380], ['cloth', 210], ['cloth', 610], ['spindle', 410, 40], ['rug', 410, 260]], folk: [['spindle', 410, 110, 'guild'], ['weaver', 130, 124, 'spin'], ['weaver', 530, 124, 'spin'], ['moth', 270, 296, 'spin'], ['spindle', 690, 296, 'spin']] },
  bell: { w: 420, h: 360, items: [['stairs', 350, 60], ['bell', 210], ['jars', 50, 40], ['bench', 90, 200], ['lamp', 380, 200], ['barrel', 50, 310]], folk: [['lamp', 150, 130, 'ringer']] },
};

/** The room at slot n (house * 2 + floor). */
function build(n) {
  const b = OPEN[n >> 1], up = n & 1; if (!b) return null; const x = OFF + (n % COLS) * WIDE + 200, y = ROWY + Math.floor(n / COLS) * HIGH, s = b.seed, r = k => hash(s, k, up + 40), base = { n, b, up, x, y, q: b.q, id: b.id };
  if (FIXED[b.in]) { const f = FIXED[b.in], w = up ? 460 : f.w, h = up ? 320 : f.h; return up ? done({ ...base, kind: 'loft', w, h, door: null, items: [['down', 380, 60], ['bed', 80, 60, 1], ['bed', 200, 60, 2], ['chest', 290, 24], ['rug', 220, 190], ['window', 140]], folk: b.in === 'inn' ? [['button', 220, 200, 'guest']] : [] }) : done({ ...base, kind: b.in, w, h, door: [w / 2, h], items: f.items, folk: f.folk }); }
  const tent = b.k === 'tent', w = tent ? 340 : 400 + Math.floor(r(1) * 5) * 32, h = tent ? 260 : 270 + Math.floor(r(2) * 4) * 24, m = r(3) < 0.5, X = v => (m ? w - v : v), items = [], folk = [], two = b.in === 'loft';
  if (up) {
    items.push(['down', X(w - 70), 60], ['bed', X(70), 60, Math.floor(r(4) * 4)], ['window', X(170)], ['rug', X(w * 0.42), h * 0.62], ['chest', X(150), 26]); if (r(5) < 0.5) items.push(['cradle', X(80), h - 60]); else items.push(['books', X(90), h - 50]); if (r(6) < 0.5) items.push(['mirror', X(w * 0.62)]); if (r(7) < 0.6) items.push(['basket', X(w - 60), h - 40]); if (r(8) < 0.55) folk.push([['kid', 'button', 'snail'][Math.floor(r(9) * 3)], X(w * 0.45), h * 0.62, 'upstairs']);
    if (b.id === 'chase1' || b.id === 'chase2') items.push(['open', X(w * 0.5)]);
    return done({ ...base, kind: 'loft', w, h, door: null, items, folk });
  }
  const plan = Math.floor(r(4) * 4), door = Math.round(w / 2 + (r(5) - 0.5) * w * 0.3);
  if (two) items.push(['stairs', X(w - 62), 46]);
  items.push(['stove', X(two ? w - 160 : w - 50), 34]);
  if (plan === 0) items.push(['loom', X(90), 40], ['basket', X(170), 30], ['rug', w / 2, h * 0.58], ['table', X(w * 0.36), h * 0.6], ['stool', X(w * 0.36 - 62), h * 0.6 + 4], ['stool', X(w * 0.36 + 62), h * 0.6 + 4]);
  if (plan === 1) items.push(['shelf', X(80), 14], ['jars', X(160), 18], ['table', X(110), h * 0.52], ['stool', X(48), h * 0.52], ['stool', X(172), h * 0.52], ['rug', X(w * 0.66), h * 0.62], ['spindle', X(w - 50), h * 0.7]);
  if (plan === 2) items.push(['bed', X(60), 56, Math.floor(r(6) * 4)], ['chest', X(150), 22], ['rug', w / 2, h * 0.6], ['wheel', X(w * 0.3), h * 0.66], ['basket', X(w * 0.3 + 60), h * 0.7]);
  if (plan === 3) items.push(['books', X(70), 14], ['desk', X(150), 24], ['rug', X(w * 0.4), h * 0.56], ['loom', X(80), h * 0.7], ['plant', X(w - 40), h - 40]);
  if (!two && plan !== 2 && !tent) items.push(['bed', X(w - 130), 54, Math.floor(r(6) * 4)]);
  items.push(['window', X(w * 0.42)]); if (r(7) < 0.6) items.push(['cloth', X(w * 0.62)]); if (r(8) < 0.5) items.push(['barrel', X(34), h - 34]); if (r(9) < 0.4) items.push(['jars', X(w - 40), h - 26]); items.push(['lamp', X(w * 0.72), h * 0.9]);
  if (r(10) < 0.62) folk.push([['horned', 'hooded', 'button', 'snail', 'weaver', 'moth', 'kid', 'stack'][Math.floor(r(11) * 8)], X(w * 0.6), h * 0.5, b.bare ? 'blankhome' : 'home']);
  return done({ ...base, kind: 'home', w, h, door: [door, h], items, folk });
}
/** Rows into objects; whatever would stand on the way in or out, or in something else, is left out. */
function done(R) {
  const out = []; for (const [k, x, y, v] of R.items) { const [w, d] = FURNITURE[k] ?? [0, 0], it = { k, x: Math.round(x / 4) * 4, y: Math.round((y ?? 0) / 4) * 4, v: v ?? 0, w, d }; if (it.y && it.y < d + 4) it.y = d + 4; if (w && (it.x < w || it.x > R.w - w || it.y > R.h - 4)) { it.x = Math.max(w + 2, Math.min(R.w - w - 2, it.x)); it.y = Math.min(R.h - 6, it.y); } if (w && R.door && Math.abs(it.x - R.door[0]) < w + 40 && it.y > R.h - 90) continue; if (w && out.some(o => o.w && Math.abs(o.x - it.x) < o.w + w + 3 && it.y > o.y - o.d - 3 && it.y - d < o.y + 3)) continue; out.push(it); }
  R.items = out; R.stairs = out.find(i => i.k === 'stairs') ?? null; R.down = out.find(i => i.k === 'down') ?? null; R.open = out.find(i => i.k === 'open') ?? null; if (!R.up && R.stairs && !(R.b.in === 'loft' || FIXED[R.b.in])) R.stairs = null;
  R.folk = R.folk.map(([kind, x, y, say], i) => { let X = Math.round(x), Y = Math.round(y); for (let r = 0; r < 200 && inThing(R, X, Y, 12); r += 6) { X = Math.round(x + Math.cos(r) * r * 0.6); Y = Math.round(Math.max(26, Math.min(R.h - 40, y + Math.sin(r) * r * 0.4))); } return { i: 1000 + R.n * 8 + i, kind, x: R.x + X, y: R.y + Y, say, flip: x > R.w / 2, q: R.q, room: R.n }; });
  return R;
}
const inThing = (R, x, y, r) => R.items.some(i => i.w && Math.abs(x - i.x) < i.w + r * 0.6 && y > i.y - i.d - r * 0.4 && y < i.y + r * 0.6);
export const room = n => { let r = kept.get(n); if (r === undefined) kept.set(n, r = build(n)); return r; };
export const roomsOf = b => { const i = slot.get(b.i); return i === undefined ? [null, null] : [room(i * 2), room(i * 2 + 1)]; };
export const hasUp = R => !!R.stairs;
/** The room a spot is in, or null. */
export function roomAt(x, y) { if (x < OFF || x >= FAR) return null; const c = Math.floor((x - OFF) / WIDE), r = Math.floor((y - ROWY + 400) / HIGH); return r < 0 ? null : room(r * COLS + c); }
/** Feet at (x, y) in room R: is that a wall or a piece of furniture? The doorway at the bottom is open. */
export function roomSolid(R, x, y) {
  const a = x - R.x, b = y - R.y; if (R.door && Math.abs(a - R.door[0]) < 26 && b > R.h - 20) return b > R.h + 34;
  return a < 14 || a > R.w - 14 || b < 14 || b > R.h - 6 || inThing(R, a, b, 12);
}
