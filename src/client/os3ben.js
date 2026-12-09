// BEN: the move badges and team badges at the bottom of a fight. Carved pixel stones with a brass rim, one picture
// to a move, filling back up from the bottom as the move reloads.

// 11 by 11 pictures: '#' is the move's colour, '+' its highlight.
const ICON = {
  flick: ['...........', '.......++..', '..##...++#.', '..##....##.', '...........', '.##..++....', '....++##...', '....+###...', '.++..##....', '.+#........', '...........'],
  comet: ['.......###.', '......#+++#', '.....##+++#', '....###+++#', '...######+#', '..##.####..', '.##.####...', '##.###.....', '#.##.......', '.##........', '##.........'],
  ember: ['..+.....+..', '..+#....+#.', '.+##...+##.', '.+###..+###', '+#++#.+#++#', '#+++##+#+++', '#+++##.#+++', '.#+##..#+##', '..##....##.', '...........', '...........'],
  flare: ['.....+.....', '.#...+...#.', '..#..#..#..', '...#+++#...', '....+++....', '++#+++++#++', '....+++....', '...#+++#...', '..#..#..#..', '.#...+...#.', '.....+.....'],
  spore: ['.++........', '+###.......', '+###...++..', '.##...+###.', '......+###.', '.......##..', '..++.......', '.+###......', '.+###..+#..', '..##..+###.', '.......##..'],
  feast: ['....###....', '..##+++##..', '.#++###++#.', '#+########+', '###########', '...+...+...', '....#+#....', '.+..#+#..+.', '+++.#+#.+++', '.+..###..+.', '...........'],
  rend: ['#.........#', '##...#...##', '+##..#..##+', '.+#..##.#+.', '..+#.+#.+..', '...+..+#...', '#..#...+..#', '##.##....##', '+#.+#...##+', '.+..+...+..', '...........'],
  gore: ['+.........+', '++.......++', '#+.......+#', '##+.....+##', '.##+...+##.', '..###+###..', '...#####...', '..##+#+##..', '..#######..', '...#.#.#...', '...........'],
  shard: ['.++........', '+##+.......', '+###.......', '.+###......', '...###.....', '....###....', '.....###...', '......###+.', '.......###+', '.......+##+', '........++.'],
  gaze: ['...........', '...#####...', '.##+++++##.', '#++##+##++#', '+++#...#+++', '+++#...#+++', '#++##+##++#', '.##+++++##.', '...#####...', '..#..#..#..', '.#...#...#.'],
  knife: ['.........++', '........++#', '.......++#.', '......++#..', '.....++#...', '.#..++#....', '.##++#.....', '..##.......', '..###......', '.##.##.....', '##.........'],
  flask: ['....###....', '....#+#....', '....#+#....', '...#+++#...', '..#+++##...', '.#++#####..', '.#+######..', '#+#########', '###########', '.#########.', '..#######..'],
  bite: ['###########', '###########', '#++#...#++#', '#+#.....#+#', '.+.......+.', '...........', '.+.......+.', '..+.....+..', '#+#.+.+.#+#', '###########', '.#########.'],
  spit: ['...........', '...#####...', '..##+++##..', '.##++####..', '.#++######.', '.#+#######.', '.#########.', '.#########.', '..#######..', '...#####...', '...........'],
  glow: ['.....+.....', '.#...+...#.', '..#..#..#..', '...#+++#...', '....+++....', '++#+++++#++', '....+++....', '...#+++#...', '..#..#..#..', '.#...+...#.', '.....+.....'],
  bolt: ['.......###.', '......#+++#', '.....##+++#', '....###+++#', '...######+#', '..##.####..', '.##.####...', '##.###.....', '#.##.......', '.##........', '##.........'],
  slam: ['....###....', '....###....', '....###....', '..#######..', '...#+++#...', '....#+#....', '.....#.....', '+.........+', '.+..###..+.', '###########', '.##.###.##.'],
  tide: ['...........', '....+++....', '..++###+...', '.+###..##..', '+###....#..', '####.......', '#####..+++.', '######+###+', '###########', '###########', '###########'],
  dash: ['...........', '+#...+#....', '.+#...+#...', '..+#...+#..', '...+#...+#.', '....+#...+#', '...+#...+#.', '..+#...+#..', '.+#...+#...', '+#...+#....', '...........'],
};
for (const [id, like] of [['vertebra', 'rend'], ['spinecoil', 'gore'], ['stomp', 'flare'], ['longstride', 'dash'], ['pinch', 'rend'], ['shellspin', 'feast'], ['pelt', 'shard'], ['rockslide', 'spore'], ['smooch', 'feast'], ['bubblebath', 'comet'], ['drizzle', 'ember'], ['upaway', 'flare'], ['stitch', 'flick'], ['tripwire', 'ember'], ['kneecap', 'rend'], ['eightstomp', 'spore'], ['twinblades', 'shard'], ['overhead', 'dash'], ['sournote', 'flare'], ['solo', 'comet'], ['itch', 'spore'], ['lullaby', 'gaze']]) ICON[id] = ICON[like];
const mix = (c, k) => `rgb(${c.map(v => Math.max(0, Math.min(255, Math.round(k < 1 ? v * k : v + (255 - v) * (k - 1))))).join()})`;
const BRASS = [196, 142, 74], STONE = [78, 54, 40];
const stones = new Map();

/** A 26 by 26 carved stone: eight uneven sides, a studded brass rim and a dished middle tinted `col`. */
function stone(col, lit) {
  const key = `${col} ${lit}`;
  let image = stones.get(key);
  if (image) return image;
  image = Object.assign(document.createElement('canvas'), { width: 26, height: 26 });
  const c = image.getContext('2d');
  const dot = (colour, x, y, w = 1, h = 1) => { c.fillStyle = colour; c.fillRect(x, y, w, h); };
  const out = (x, y) => { const u = Math.abs(x - 12.5), v = Math.abs(y - 12.5); return Math.max(u, v, (u + v) * 0.72); };
  for (let y = 0; y < 26; y++) for (let x = 0; x < 26; x++) {
    const d = out(x, y), side = (x - 12.5) + (y - 12.5), n = (Math.sin(x * 12.9 + y * 78.2) * 43758.5) % 1;
    if (d > 13) continue;
    if (d > 12) dot(mix(BRASS, 0.45), x, y);
    else if (d > 10) dot(mix(BRASS, side < -8 ? 1.4 : side > 8 ? 0.68 : 1), x, y);
    else if (d > 9) dot(mix(STONE, 0.5), x, y);
    else {
      const base = lit ? col.map((v, i) => v * 0.42 + STONE[i] * 0.3) : STONE.map(v => v * 0.8);
      dot(mix(base, (side < -7 ? 0.75 : side > 7 ? 1.22 : 1) * (Math.abs(n) > 0.82 ? 0.86 : 1)), x, y);
    }
  }
  for (const [x, y] of [[12, 1], [12, 23], [1, 12], [23, 12]]) { dot(mix(BRASS, 1.6), x, y, 2, 1); dot(mix(BRASS, 0.55), x, y + 1, 2, 1); } // studs
  for (const [x, y] of [[4, 4], [20, 4], [4, 20], [20, 20]]) { dot(mix(BRASS, 1.35), x, y); dot(mix(BRASS, 0.5), x + 1, y + 1); }
  for (const [x, y] of [[8, 5], [9, 6], [9, 7], [18, 17], [17, 18], [7, 16]]) dot('rgba(0,0,0,0.25)', x, y); // cracks
  stones.set(key, image);
  return image;
}

/** A little brass plate with notched corners, centred on x. */
function plate(g, text, x, y, colour) {
  const w = text.length * 6 + 14, left = Math.round(x - w / 2), c = g.ctx;
  const bar = (col, dx, dy, bw, bh) => { c.fillStyle = col; c.fillRect(left + dx, y + dy, bw, bh); };
  bar(mix(BRASS, 0.5), 3, -3, w - 6, 20); bar(mix(BRASS, 0.5), 0, 0, w, 14);
  bar(mix(BRASS, 1), 3, 0, w - 6, 14); bar(mix(STONE, 0.65), 4, 2, w - 8, 10);
  g.label(text, left + w / 2, y + 3, 1, colour);
}

/** One move. (x, y) is the top left of a badge 104 across. wait: how much of the reload is still to go, 1 to 0. */
export function ben(g, x, y, id, col, wait, key, name, clock) {
  const c = g.ctx, size = 104, ready = wait <= 0;
  c.save();
  c.imageSmoothingEnabled = false;
  if (ready) for (const [r, a] of [[8, 0.1], [4, 0.16]]) { // it glows when it is ready
    c.fillStyle = `rgba(${col},${a + 0.05 * Math.sin(clock / 9)})`;
    c.fillRect(x + 16 - r, y - r, size - 32 + r * 2, size + r * 2); c.fillRect(x - r, y + 16 - r, size + r * 2, size - 32 + r * 2);
  }
  c.drawImage(stone(col, false), x, y, size, size);
  const rows = Math.round(26 * (1 - Math.min(1, wait))); // the colour climbs back up
  if (rows) c.drawImage(stone(col, true), 0, 26 - rows, 26, rows, x, y + (26 - rows) * 4, size, rows * 4);
  if (!ready) { c.fillStyle = mix(col, 1.5); c.fillRect(x + 16, y + (26 - Math.max(4, Math.min(22, rows))) * 4, size - 32, 4); }
  (ICON[id] ?? ICON.spit).forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === '.') return;
    const px = x + 30 + i * 4, py = y + 30 + j * 4;
    c.fillStyle = 'rgba(0,0,0,0.4)'; c.fillRect(px + 4, py + 4, 4, 4);
    c.fillStyle = ready ? mix(col, ch === '+' ? 1.7 : 1.1) : mix(col, ch === '+' ? 0.75 : 0.5);
    c.fillRect(px, py, 4, 4);
  }));
  if (ready) { const s = Math.floor(clock / 6) % 14; if (s < 8) { c.fillStyle = '#fff'; c.fillRect(x + 28 + s * 6, y + 12, 4, 4); c.fillRect(x + 24 + s * 6, y + 16, 4, 4); } } // a glint runs along the rim
  c.restore();
  plate(g, key, x + size / 2, y - 8, '#ffe8a0');
  plate(g, name, x + size / 2, y + size - 6, ready ? '#fff' : '#a08a74');
}

/** One of your team: a small stone with its face, and ten pips of health. `face` draws the picture. */
export function teamBen(g, x, y, n, name, health, chosen, face) {
  const c = g.ctx;
  c.save();
  c.imageSmoothingEnabled = false;
  if (chosen) { c.fillStyle = 'rgba(255,226,140,0.28)'; c.fillRect(x + 8, y - 6, 48, 76); c.fillRect(x - 6, y + 8, 76, 48); }
  c.drawImage(stone(chosen ? [255, 200, 100] : [120, 90, 70], chosen), x, y, 64, 64);
  c.globalAlpha = health > 0 ? 1 : 0.3;
  face(x + 32, y + 50);
  c.globalAlpha = 1;
  const full = Math.ceil(health * 10);
  for (let i = 0; i < 10; i++) { // pips, shaped like little drops
    const px = x + 2 + i * 6, col = i < full ? (health > 0.5 ? [110, 240, 170] : health > 0.25 ? [255, 200, 80] : [255, 100, 90]) : [70, 50, 40];
    c.fillStyle = mix(col, 0.5); c.fillRect(px, y + 70, 6, 6); c.fillRect(px + 2, y + 68, 2, 10);
    c.fillStyle = mix(col, 1); c.fillRect(px + 1, y + 71, 4, 4); c.fillRect(px + 2, y + 69, 2, 2);
  }
  c.restore();
  plate(g, `${n} ${name.slice(0, 8)}`, x + 32, y - 8, health > 0 ? '#fff' : '#8c7260');
}
