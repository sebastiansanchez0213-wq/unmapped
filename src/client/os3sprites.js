// Alien pixel art for Osseon 3.0. Left halves only (mirrored), 8 wide: o outline, a body, b shade, c light,
// g glow, w eye, k pupil. Evolved forms wear the same shape larger, with a crest.

const ART = {
  hound: ['..o.....', '.oco....', '.oaao..o', '.oaaaooa', '..oaaaaa', '..oawkaa', '..oaaaab', '...obaao', '...ooggo', '..oaaaaa', '.oaabaaa', '.oabbaac', '.oao.oac', '.oao.obb', 'oaao.ooo', 'ooo.....'],
  grub: ['......og', '.....ogg', '......oo', '....oooo', '...oaaaa', '..oacccc', '..oawkca', '..oawwaa', '.oaaaaaa', '.obbbbbb', '.oaaaggg', '.oaagggg', '.obbbggg', '..oaaagg', '..oobooo', '..o.o.o.'],
  ray: ['........', '.......o', '......oa', '.....oac', '....oawk', '...oaaaa', '..oaaaac', 'o.oaaacc', 'oooaaacg', 'oaaaaagg', 'obbaaacc', '.oobbaaa', '...ooobb', '......og', '.......o', '......og'],
  mole: ['........', '....oooo', '...occcc', '..ocaaaa', '..oaaaaa', '.oaawkaa', '.oaaaaab', '.oaaaobb', 'oaaaaaoo', 'oabaaaaa', 'oabbaaac', 'ocoaaacc', 'owcobaaa', 'owowobba', '.o.oobbo', '...ooooo'],
  tick: ['........', '........', 'o....ooo', '.o..ogga', '..ooaagg', 'o..oaaaa', '.oowkawk', '...oawaa', 'oooaaaaa', '..oabaab', '.o.oabbb', 'o.ooobbb', '..o..ooo', '.o..o...', 'o..o....', '........'],
  wisp: ['.......o', '......oc', '.....occ', '....ocaa', '...ocaaa', 'g..oawka', '.g.oaaaa', 'gg.oaaak', '.g..oaaa', '....oaac', '.....oac', '....o.oa', '...g..oa', '......oc', '.....g.o', '.......g'],
  crab: ['........', 'oo......', 'oco.....', 'occo....', '.oco.wo.', '..oo.oo.', '...oooooo', '..oacccc', 'o.oaaaaa', '.ooabaab', '..oaaaaa', 'o.obbbbb', '.oooooooo', '.o.o.o..', 'o.o.o...', '........'],
  squid: ['.......o', '.....ooc', '....occa', '...ocaaa', '..ocaaaa', '..oawwaa', '..oawkaa', '..oaaaaa', '...oaaag', '...obbbb', '..oaoaoa', '..oaoaoa', '.oao.oao', '.oco.oco', 'oco..oc.', 'o....o..'],
  stilt: ['......oo', '.....occ', '....ocwk', '....ocaa', '.....oaa', '......oa', '....oooa', '...oaaaa', '..oaobag', '..oo.oba', '.....oab', '....oa..', '....oa..', '...oa...', '...oa...', '..ooo...'],
  gulper: ['....oooo', '..ooaaaa', '.oaaaaaa', 'oawkaaaa', 'oawwaaaa', 'oaaaaaaa', 'ooooooooo', 'owowowow', 'okkkkkkk', 'okkkkgkk', 'owowowow', 'oooooooo', 'obbbbbbb', '.obbbccc', '..oobbbb', '....oooo'],
  // townsfolk of other shapes, for the keepers
  elder: ['....oooo', '...ogggg', '..ooaaaa', '..oawkaw', '..oaaaaa', '...oaaag', '....oaaa', '...obbbb', '..obaabg', '.oaobaab', '.oaobbab', '.oco.baa', '..o.obbb', '....obbb', '...obbob', '...ooooo'],
  trader: ['........', '.o....oo', '.go..oaa', '..o.oaaa', '..ooawaw', '...oakak', '...oaaaa', '..oocccc', '.oaaoccc', 'oaoaaooc', 'oc.oaaaa', 'o..obbbb', '..oaaaaa', '..oaoooa', '..oo..oo', '........'],
  mender: ['.....ooo', '....occc', '...occcc', '...ocgcg', '...occcc', '....occc', '.....ooa', '...ooaaa', '..oaaaga', '.ocoaggg', '.oooaaga', '...oaaaa', '..oaaaaa', '..oabbbb', '.oabbbbb', '.ooooooo'],
};
const cache = new Map();
const shade = (c, k) => `rgb(${c.map(v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)))).join()})`;

/** One alien, standing with its feet at (x, y). px is the size of its dots. */
export function alien(ctx, kind, col, x, y, px = 3, { flip = false, flash = false, big = false, alpha = 1 } = {}) {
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
