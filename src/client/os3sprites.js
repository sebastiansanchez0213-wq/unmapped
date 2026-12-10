import { DRIFTERS, drifter } from './os3drift.js';
// Alien pixel art for Osseon 3.0. Left halves only (mirrored), 8 wide: o outline, a body, b shade, c light,
// g glow, w eye, k pupil. Evolved forms wear the same shape larger, with a crest.

const ART = {
  hound: ['.......o', '.....ooa', '....oaaa', '...oacww', '..oacwww', '..oawwkk', '..oawwkk', '..oaawww', '...oaaaa', '....obgb', '...oboob', '..obo.ob', '..oo..ob', '.obo..oo', '.oco..oc', 'ooo...oo'],
  grub: ['g.......', 'og......', '.og.oooo', '..ooaccc', '..oacccc', '.oawkacc', '.oawwaaa', '.oaaaawk', '.oaaaaaa', '..obbbbb', '...ogggg', '..o.oggg', '.o..o.og', '.g.o..o.', '..g..o..', '.....g..'],
  ray: ['........', '.......o', '......oa', '.....oac', '....oawk', '...oaaaa', '..oaaaac', 'o.oaaacc', 'oooaaacg', 'oaaaaagg', 'obbaaacc', '.oobbaaa', '...ooobb', '......og', '.......o', '......og'],
  mole: ['..o.....', '.owo....', '.okooooo', '..oaaawk', '.ooaaaww', 'oaaawkaa', 'oaaawwaa', 'oawkaaaa', 'oawwaaaa', 'oaaaaaaa', 'obaaoooo', 'obaowowo', 'obaokkkk', '.obaowow', '..obbooo', '.oco.oco'],
  tick: ['....oooo', '..ooacac', '.oacacac', 'oacacaca', 'oaacacab', 'oawwabab', 'oawkaaaa', '.oaaaawk', '..ooaaaa', '...obbbb', '..obobob', '..ob.ob.', '.ob..ob.', '.og..og.', '..o...o.', '........'],
  wisp: ['......og', '...g..oo', '.g...ooo', '....oacc', 'g..oacww', '..oacwwk', '..oawwkg', 'gooawwkk', 'oggooaww', '.ooggoaa', '....oggg', '...g.ooo', '......oa', '..g...oa', '.......o', '....g...'],
  crab: ['o......o', 'oc....oc', '.oa..oac', '..oaooaa', '...oawaa', '..ooakaa', 'oooaaaoo', 'caaaaowk', 'oooaaowo', '..oaaaoo', '...oaaaa', '..oaooaa', '.oa..oaa', 'oc....oc', 'o......o', '........'],
  squid: ['.......o', '.....ooc', '....occa', '...ocaaa', '..ocaaaa', '..oawwaa', '..oawkaa', '..oaaaaa', '...oaaag', '...obbbb', '..oaoaoa', '..oaoaoa', '.oao.oao', '.oco.oco', 'oco..oc.', 'o....o..'],
  stilt: ['......oo', '.....occ', '....ocwk', '....ocaa', '.....oaa', '......oa', '....oooa', '...oaaaa', '..oaobag', '..oo.oba', '.....oab', '....oa..', '....oa..', '...oa...', '...oa...', '..ooo...'],
  gulper: ['....oooo', '..ooaaaa', '.oaaaaaa', 'oawkaaaa', 'oawwaaaa', 'oaaaaaaa', 'ooooooooo', 'owowowow', 'okkkkkkk', 'okkkkgkk', 'owowowow', 'oooooooo', 'obbbbbbb', '.obbbccc', '..oobbbb', '....oooo'],
  // townsfolk of other shapes, for the keepers
  elder: ['....oooo', '...ogggg', '..ooaaaa', '..oawkaw', '..oaaaaa', '...oaaag', '....oaaa', '...obbbb', '..obaabg', '.oaobaab', '.oaobbab', '.oco.baa', '..o.obbb', '....obbb', '...obbob', '...ooooo'],
  trader: ['........', '.o....oo', '.go..oaa', '..o.oaaa', '..ooawaw', '...oakak', '...oaaaa', '..oocccc', '.oaaoccc', 'oaoaaooc', 'oc.oaaaa', 'o..obbbb', '..oaaaaa', '..oaoooa', '..oo..oo', '........'],
  mender: ['.....ooo', '....occc', '...occcc', '...ocgcg', '...occcc', '....occc', '.....ooa', '...ooaaa', '..oaaaga', '.ocoaggg', '.oooaaga', '...oaaaa', '..oaaaaa', '..oabbbb', '.oabbbbb', '.ooooooo'],
};
const cache = new Map();
const floaters = new Map();
const shade = (c, k) => `rgb(${c.map(v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)))).join()})`;

/** One alien, standing with its feet at (x, y). px is the size of its dots. */
export function alien(ctx, kind, col, x, y, px = 3, { flip = false, flash = false, big = false, alpha = 1 } = {}) {
  if (kind in DRIFTERS) {
    const dots = Math.max(1, Math.round(px * (kind === 'peglet' ? 0.95 : ['knuckleworm', 'shellbit', 'scree'].includes(kind) ? 0.52 : 0.6))), now = performance.now() / 1000;
    const wisp = kind === 'wispbone';
    // the bone's eye darts about and blinks; its flame flickers
    const flame = wisp ? Math.floor(now * 9) % 3 : 0, eye = !wisp ? 0 : now % 3.7 < 0.14 ? 'shut' : [0, 0, -1, -1, 0, 1, 1, 0][Math.floor(now * 1.6) % 8];
    const id = `${kind} ${flash} ${flame} ${eye}`;
    let image = floaters.get(id);
    if (!image) floaters.set(id, image = drifter(kind, flash, flame, eye));
    const w = image.width, h = image.height;
    // each has its own way of moving: [how fast, how high it rises, how much it squashes, how far its tail swings, how much it rocks]
    const [rate, rise, squash, swing, rock] = { knuckleworm: [4, 3, 0.07, 1.4, 0.05], peglet: [5, 4, 0.06, 0, 0.08], shellbit: [2.6, 2, 0.08, 0.8, 0.03], scree: [8, 5, 0.1, 0, 0.06], drift: [3.4, 3, 0.05, 1.8, 0.04], parasol: [3, 6, 0.14, 1.6, 0], duskhorn: [5.2, 5, 0.12, 0.7, 0.09], wick: [6.4, 4, 0.09, 1.2, 0.14], wispbone: [3.2, 3, 0, 0, 0.05] }[kind] ?? [4, 3, 0.05, 1, 0];
    const beat = now * rate, hop = kind === 'duskhorn' ? Math.abs(Math.sin(beat)) : (Math.sin(beat) + 1) / 2;
    const flat = squash * (kind === 'duskhorn' ? Math.max(0, 1 - hop * 3) * 2 - hop * 0.5 : -Math.sin(beat + 0.7)); // squashed when it lands, stretched when it leaps
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = alpha;
    ctx.translate(Math.round(x), Math.round(y + (wisp ? -4 : 3) * dots - hop * rise * dots));
    if (flip) ctx.scale(-1, 1);
    ctx.rotate(Math.sin(beat * 0.5) * rock);
    ctx.scale(1 + flat, 1 - flat);
    if (wisp) for (let i = 0; i < w; i++) { // a wave runs down the bone, from the fire to the tip
      const wave = i > 10 ? Math.round(Math.sin(now * 7 - i * 0.28) * Math.min(1.6, (i - 10) / 9)) : 0;
      ctx.drawImage(image, i, 0, 1, h, (i - w / 2) * dots, (wave - h) * dots, dots, h * dots);
    } else for (let j = 0; j < h; j++) { // the lower down, the further it trails
      const low = Math.max(0, (j - h * 0.55) / (h * 0.45)), sway = Math.round(Math.sin(beat * 1.6 - j * 0.42) * swing * low);
      ctx.drawImage(image, 0, j, w, 1, (sway - w / 2) * dots, (j - h) * dots, w * dots, dots);
    }
    ctx.restore();
    return;
  }
  const key = `${kind} ${col} ${px} ${flash} ${big}`;
  let image = cache.get(key);
  if (!image) {
    const rows = ART[kind] ?? ART.wisp, top = big ? 3 : 0;
    image = document.createElement('canvas');
    image.width = 16 * px;
    image.height = (16 + top) * px;
    const c = image.getContext('2d');
    const ink = { o: '#140f22', a: shade(col, 0), b: shade(col, -0.35), c: shade(col, 0.45), g: '#8ff6ff', w: '#f4fbff', k: '#0b0814' };
    const dot = (ch, i, j) => { c.fillStyle = flash && ch !== 'o' ? '#fff' : ink[ch]; c.fillRect(i * px, j * px, px, px); };
    rows.forEach((row, j) => { for (let i = 0; i < 8; i++) if (ink[row[i]]) { dot(row[i], i, j + top); dot(row[i], 15 - i, j + top); } });
    if (big) [[4, 1], [5, 2], [7, 0], [7, 1], [7, 2]].forEach(([i, j]) => { dot('g', i, j); dot('g', 15 - i, j); });
    cache.set(key, image);
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(Math.round(x), Math.round(y - image.height));
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(image, -image.width / 2, 0);
  ctx.restore();
}

// ---- the Lacunari: a hooded cloak that reaches the ground, and two yellow eyes in the dark of it.
// Every cloak is brown, no two quite the same shade. ----
export const FRONT = ['......oo', '....ooaa', '...oacca', '..oaccoo', '..oacokk', '..oaokkk', '..oaokgk', '..oaokgk', '..oaaokk', '..oaaaoo', '..oaabaa', '.oaaabaa', '.oaabaaa', '.oaabaab', '.oaabaab', 'oaaabaab', 'oaabaaab', 'oaabaaab'];
export const BACK = ['......oo', '....ooaa', '...oaaaa', '..oaaaab', '..oaaaab', '..oaaaab', '..oaaaab', '..oaaaab', '..oaaaab', '..oaaaab', '..oaabab', '.oaaabab', '.oaabaab', '.oaabaab', '.oaabaab', 'oaaabaab', 'oaabaaab', 'oaabaaab'];
export const SIDE = ['......oooo', '....ooaaaao', '...oaccaaaao', '..ocoooaaaaao', '..ookkkoaaaaao', '..okkkkkoaaaaao', '..okgkgkoaaaaao', '..okgkgkoaaaaao', '...okkkoaaaaao', '....oooaaaaabo', '....oaaaaabaabo', '...oaaaaaabaabo', '...oaaaaabaaabo', '...oaaaaabaaabo', '..oaaaaaabaaabo', '..oaaaaabaaaaabo', '.oaaaaaabaaaaabo', '.oaaaaabaaaaabbo'];
export const ROBES = [[66, 43, 29], [50, 32, 22], [80, 56, 37], [40, 27, 21], [72, 51, 39], [60, 37, 21], [86, 65, 47], [52, 40, 33]];
const robed = new Map();

/** One Lacunari with its feet at (x, y). way: 0 towards you, 1 away, 2 left, 3 right. step: 0 or 1 while walking, -1 standing. */
export function lacunari(ctx, x, y, { tone = 0, way = 0, step = -1, px = 3, robe: own } = {}) {
  const robe = own ?? ROBES[tone % ROBES.length], key = `${own ?? tone % ROBES.length} ${way} ${step} ${px}`;
  let image = robed.get(key);
  if (!image) {
    image = Object.assign(document.createElement('canvas'), { width: 16 * px, height: 19 * px });
    const c = image.getContext('2d');
    const ink = { o: '#120a0a', a: shade(robe, 0), b: shade(robe, -0.32), c: shade(robe, 0.32), k: '#120a0c', g: '#ffd848' };
    const dot = (ch, i, j) => { if (ink[ch]) { c.fillStyle = ink[ch]; c.fillRect(i * px, j * px, px, px); } };
    const rows = way === 0 ? FRONT : way === 1 ? BACK : SIDE;
    rows.forEach((row, j) => {
      if (way < 2) for (let i = 0; i < 8; i++) { dot(row[i], i, j); dot(row[i], 15 - i, j); }
      else for (let i = 0; i < row.length; i++) dot(row[i], way === 2 ? i : 15 - i, j);
    });
    // the hem, swinging as it goes
    for (let i = 0; i < 16; i++) if (rows.at(-1)[way < 2 ? Math.min(i, 15 - i) : way === 2 ? i : 15 - i] && (i + Math.max(0, step) * 2) % 4 < 2) dot('b', i, 18);
    robed.set(key, image);
  }
  ctx.drawImage(image, Math.round(x - image.width / 2), Math.round(y - image.height));
}
