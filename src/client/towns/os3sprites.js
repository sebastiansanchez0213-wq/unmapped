// The Lacunari of the two old towns, drawn from letter art.

const shade = (c, k) => `rgb(${c.map(v => Math.max(0, Math.min(255, Math.round(v * (1 + k)))))})`;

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
