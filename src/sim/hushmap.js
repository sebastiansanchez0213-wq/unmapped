// Hush: the land. Where the river runs, how high the ground is, where the animal trails go, what grows where, and the
// spots the story uses. All worked out from numbers, the same every visit. No drawing, no input. Everything is in world
// pixels, and a place is always where something's FEET are (a player's middle is FOOT above their feet).

export const MW = 24000, MH = 12000, FOOT = 26;
export const PAD = { x: 2300, y: 7700, down: 7700 };
export const FACE = 60; // how tall one step of ground is

export const hash = (x, y, s = 0) => { let h = Math.imul(Math.floor(x) | 0, 374761393) ^ Math.imul(Math.floor(y) | 0, 668265263) ^ Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const ease = t => t * t * (3 - 2 * t);
export const noise = (x, y, c, s = 0) => { x /= c; y /= c; const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j); return (hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u) * (1 - v) + (hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u) * v; };
export const fbm = (x, y, c, s = 0) => noise(x, y, c, s) * 0.68 + noise(x, y, c / 2.6, s + 9) * 0.32;
const inPoly = (pts, x, y) => { let n = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, ay] = pts[i], [bx, by] = pts[j]; if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) n = !n; } return n; };
const segd = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return [Math.hypot(x - ax - dx * t, y - ay - dy * t), t]; };

// ---- water
/** The river: x, y, half the width of the water. It is a lake where the big backs drift. */
export const BED = [[5900, -300, 90], [5600, 900, 105], [5860, 1700, 150], [5450, 2350, 320], [5350, 3000, 430], [5500, 3650, 300], [5860, 4300, 130], [5480, 5300, 115], [5700, 6500, 115], [5400, 7700, 125], [5700, 8900, 115], [5350, 10200, 130], [5600, 12300, 125]];
export const POOLS = [[1250, 10150, 330, 190], [2450, 9750, 200, 120], [3350, 11050, 300, 140], [3950, 9950, 180, 110], [3560, 1420, 190, 110], [8050, 2010, 225, 115], [13450, 1250, 240, 130], [14650, 7350, 250, 140], [13750, 10150, 300, 130], [9000, 11500, 250, 90], [15050, 2500, 200, 120], [11500, 9330, 230, 110], [7900, 5200, 210, 110],
  [17350, 3150, 230, 120], [21950, 3050, 200, 110], [22650, 6550, 220, 120], [20450, 9850, 270, 140], [23150, 9500, 180, 110], [17650, 11150, 260, 130], [22300, 10250, 170, 100]];
export const riverX = y => { for (let i = 1; i < BED.length; i++) if (y <= BED[i][1]) { const [a, b] = [BED[i - 1], BED[i]]; return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); } return 5600; };

// ---- high ground: [height, corners]. The hollow (below 0) counts where nothing higher stands.
export const MESAS = [
  [1, [[-500, -500], [4300, -500], [4150, 1200], [4350, 2300], [4200, 3300], [4320, 4300], [3700, 4950], [2600, 5150], [1500, 5000], [600, 5300], [-500, 5200]]], // the fruit woods
  [1, [[3000, 6250], [3700, 6050], [4350, 6300], [4450, 6900], [3900, 7150], [3250, 7000], [2950, 6700]]], // the knoll by the landing
  [2, [[700, 1700], [1700, 1450], [2400, 1800], [2350, 2500], [1500, 2750], [750, 2500]]], // the chime terrace
  [1, [[600, 8900], [1300, 8700], [1950, 8950], [1850, 9450], [1000, 9600], [550, 9350]]], // the marsh knoll
  [1, [[6950, -500], [16640, -500], [16560, 200], [16020, 620], [15650, 1180], [15720, 1720], [16080, 2160], [16150, 2420], [16150, 2700], [16720, 3000], [16940, 3460], [16560, 4100], [17080, 4460], [17240, 4860], [16700, 5120], [16100, 4760], [15600, 5020], [15150, 4780], [14600, 4650], [13000, 4450], [11800, 4620], [10000, 4400], [8400, 4620], [7300, 4450], [6900, 3700], [7000, 3000], [6900, 2300], [6850, 1000]]], // the highland
  [2, [[8880, -500], [9320, -500], [9380, 900], [9270, 2430], [8950, 2450], [8830, 1200]]], [2, [[8960, 2980], [9260, 2990], [9380, 3700], [9320, 4800], [8980, 4800], [8900, 3600]]],
  [2, [[9220, 1850], [10180, 1800], [10200, 2080], [9250, 2250]]], [2, [[10720, 1790], [11780, 1850], [11750, 2250], [10700, 2070]]],
  [2, [[11700, 1330], [12100, 1300], [12150, 2600], [12100, 4800], [11700, 4800], [11650, 2500]]], [2, [[11650, -500], [12150, -500], [12120, 760], [11690, 780]]],
  [2, [[7500, 900], [8250, 700], [8520, 1100], [8300, 1500], [7700, 1420]]], [2, [[13900, 700], [15000, 500], [15400, 1100], [14900, 1600], [14100, 1420]]], [2, [[12900, 2900], [13500, 2700], [13900, 3100], [13500, 3600], [12950, 3500]]],
  [1, [[6450, 4200], [7300, 4200], [7450, 5500], [7250, 7000], [7500, 8600], [7350, 10300], [6600, 10400], [6700, 8600], [6450, 7000], [6650, 5500]]], // the west rim of the valley
  [1, [[6600, 10000], [8500, 9750], [10500, 10000], [12400, 9750], [12700, 10600], [10500, 10650], [8500, 10450], [6600, 10700]]], // the south rim
  [1, [[12500, 4300], [13200, 4300], [13640, 4900], [13480, 5380], [13020, 5820], [12860, 6420], [13180, 6900], [13400, 7260], [13100, 7820], [13000, 8350], [12550, 8400], [12380, 7700], [12640, 7000], [12480, 6300], [12330, 5600], [12620, 5000]]], [1, [[12500, 8920], [13000, 8940], [13040, 9320], [13420, 9720], [13260, 10200], [13050, 10800], [12400, 10800], [12260, 10200], [12560, 9600]]], // between the valley and the hollow
  [1, [[12500, 10450], [13050, 10180], [13620, 10520], [14250, 10620], [14800, 10220], [15350, 10360], [15800, 10680], [16500, 10450], [16500, 11000], [14000, 11150], [12400, 11000]]],
  [1, [[15950, 10300], [16450, 10250], [16720, 10680], [16520, 11150], [16360, 11600], [16700, 12050], [16500, 12600], [15950, 12600], [16200, 12000], [16060, 11550], [16120, 11100]]], // and down into the sea
  [1, [[15900, 3620], [16700, 3420], [17250, 3600], [17850, 4020], [18500, 3800], [19150, 3300], [19800, 3420], [20530, 3740], [20540, 4130], [19850, 3960], [19250, 3780], [18650, 4300], [17900, 4560], [17150, 4180], [16700, 3980], [15900, 4300]]], [1, [[20870, 3740], [21450, 3420], [22100, 3700], [22850, 4240], [23600, 3900], [24600, 3480], [24600, 4000], [23700, 4380], [22900, 4740], [22150, 4240], [21500, 3880], [20860, 4130]]], // between the glass and the quiet flat
  [1, [[15700, 7050], [16150, 6800], [16700, 6740], [17250, 6980], [17800, 7480], [18530, 7400], [18520, 7780], [17850, 7960], [17300, 7440], [16800, 7230], [16400, 7180], [15700, 7380]]], [1, [[18870, 7400], [19500, 7180], [20150, 7360], [20800, 7860], [21500, 7700], [22200, 7260], [22950, 7480], [23700, 7980], [24600, 7560], [24600, 8040], [23700, 8440], [22900, 7920], [22250, 7700], [21600, 8140], [20800, 8290], [20100, 7820], [19500, 7640], [18880, 7780]]], // and between that and the violet wood
  [1, [[16900, 450], [17900, 300], [18250, 850], [17600, 1230], [16950, 1050]]], [1, [[22560, -400], [22860, -400], [22880, 500], [22830, 1000], [22600, 1010], [22540, 500]]], [1, [[22590, 1560], [22840, 1540], [23600, 1660], [24600, 1600], [24600, 1900], [23500, 1960], [22640, 1860]]],
  [-1, [[12800, 4300], [15500, 4300], [16100, 4850], [16080, 5300], [15640, 5760], [15700, 6150], [16280, 6330], [16420, 6640], [16050, 7060], [15990, 7480], [16000, 7920], [15560, 8300], [15330, 8800], [15720, 9250], [16420, 9430], [16680, 9850], [16250, 10380], [16000, 10900], [12800, 10900]]], // the dark hollow
].map(([z, pts]) => ({ z, pts, x0: Math.min(...pts.map(p => p[0])), y0: Math.min(...pts.map(p => p[1])), x1: Math.max(...pts.map(p => p[0])), y1: Math.max(...pts.map(p => p[1])) }));

/** Where you can walk up: [middle x, middle y, width, height]. */
export const RAMPS = [
  [2390, 5160, 190, 190], [4250, 2990, 260, 170], [1100, 5190, 170, 190], [3620, 7110, 170, 170], [1560, 2770, 170, 170], [1250, 9580, 170, 170], [6960, 3000, 260, 190], // the west, and up from the crossing
  [9750, 1830, 180, 130], [12140, 3300, 180, 170], [12130, 250, 180, 170], [8000, 1490, 170, 170], [14500, 1540, 170, 170], [13350, 3630, 170, 170], // the highland's ledges
  [16010, 7700, 300, 230], [12890, 8660, 460, 240], // down into the hollow, and out of it
  [16160, 2560, 290, 190], [17550, 1200, 180, 180], // from the highland down into the glass, and a shelf there
  [6550, 6200, 200, 170], [9500, 10600, 170, 170], [13300, 11080, 170, 180], // up on the rims
].map(([x, y, w, h]) => ({ x, y, w, h }));

/** Animal trails, worn into the ground. */
export const TRAILS = [
  [[2300, 7780], [2650, 7420], [2900, 6700], [2560, 6000], [2390, 5400], [2390, 5000], [2480, 4400], [2700, 3700], [3300, 3200], [3900, 3020], [4700, 2960]], // to the fruit woods and the river
  [[2300, 7780], [1750, 8250], [1950, 9050], [1750, 9600], [2250, 10500], [3700, 10560], [4500, 9700], [4500, 8300], [3500, 7560], [2650, 7420]], // the marsh round
  [[2700, 3700], [1700, 3300], [1560, 2900], [1560, 2500]], [[1700, 3300], [560, 2900], [500, 1300], [1700, 900], [3000, 900], [3850, 2000], [3300, 3200]],
  [[4500, 8300], [4750, 6500], [4600, 5300], [4700, 4000], [4700, 2960]], [[2560, 6000], [1100, 5750], [1100, 4900], [1700, 3300]], [[1100, 5750], [800, 6600], [1000, 7700], [1750, 8250]], [[3620, 7560], [3620, 6700]], [[1750, 9600], [1250, 9720], [1250, 9200]],
  [[6000, 2960], [6960, 3000], [7900, 3080], [8500, 2720], [9110, 2720], [9800, 2950], [10450, 2950], [10450, 1930], [10650, 1200], [11300, 1050], [11900, 1050], [12600, 1650], [13000, 2300], [14300, 2500], [14700, 2740], [15400, 2740], [15760, 2560], [16160, 2560], [17000, 2350], [18100, 2720], [19200, 2250], [20100, 2350], [20700, 2700], [20700, 3400], [20700, 4500], [20500, 5200], [19300, 5800], [18700, 6500], [18700, 7600], [18800, 8200], [19500, 8640], [19100, 9500], [18400, 10180], [17400, 9800], [17000, 8800], [16720, 7900], [16300, 7700], [15640, 7560], [15000, 6500]], // the highland, the glass, the quiet flat, the violet wood, and down
  [[19200, 2250], [18600, 1250], [19800, 700], [21600, 800], [22250, 1300], [21600, 2450], [20700, 2700]], [[22250, 1300], [23150, 1200]], [[18600, 1250], [17550, 1300], [17550, 900]],
  [[20500, 5200], [21900, 5500], [22900, 5700], [23000, 6900], [21200, 6900], [19900, 6500], [19300, 5800]], [[19300, 5800], [17600, 5300], [16800, 5900], [17500, 6600], [18700, 6500]],
  [[19500, 8640], [21000, 8900], [22500, 9000], [23000, 10400], [21800, 11300], [20200, 11200], [19100, 10700], [18400, 10180]], [[21000, 8900], [21400, 10100], [21800, 11300]], [[18400, 10180], [17000, 10700], [16950, 11400]],
  [[7900, 3080], [7700, 2300], [8000, 1600]], [[9800, 2950], [10150, 3700], [10300, 4250]], [[14300, 2500], [14500, 1700]],
  [[6000, 2960], [6250, 4000], [6130, 5300], [6280, 6200], [6100, 7700], [6330, 8900], [6000, 10200], [6400, 11200], [8500, 11050], [10000, 11300], [12300, 11300], [14500, 11450], [15800, 11500]], // down the far bank to the south strand
  [[14300, 5500], [15000, 6500], [13950, 7400], [14900, 8500], [13600, 9000], [13250, 8680], [12500, 8680], [11700, 8500], [10500, 8420], [9400, 8420], [8500, 8250], [8050, 7600], [8050, 6200], [9000, 5400], [10700, 5400], [11800, 6200], [11800, 8300]], // the hollow, and round the sleeper
  [[10500, 8420], [10580, 7600], [10440, 7220], [10360, 6860], [9980, 6700], [9500, 6690], [9100, 6500], [8960, 6320], [9000, 5400]], // and one that goes straight over the hill, as if it were one
];

// ---- the places the story uses
export const CUB_SPOTS = [[2744, 7260], [2976, 6884], [2800, 6460]]; // three spade thickets, each a little further on
export const GROVE = { x: 2700, y: 3700, x0: 1900, x1: 3500, y0: 3150, y1: 4500 };
export const FRUIT_TREES = [[2060, 3500], [2440, 3290], [3000, 3420], [3340, 3760], [2960, 4120], [2300, 4060]];
export const LANES = [5030, 5190, 5350, 5510, 5670]; // where the river-backs drift
export const LAKE = { y0: 2430, y1: 3570, west: 4850, east: 5850 };
export const WALLS = [ // the thorns the burl breaks: a box, and which way it must be coming
  { x0: 9010, x1: 9190, y0: 2400, y1: 3040, way: [1, 0] }, { x0: 10130, x1: 10770, y0: 1850, y1: 2030, way: [0, -1] }, { x0: 11810, x1: 11990, y0: 730, y1: 1400, way: [1, 0] },
];
export const FIELDS = [[8050, 2750], [10380, 2960], [10450, 1080], [13000, 2100]]; // where the burl grazes, before and after each wall
export const FAR_BELL = [12110, 1090]; // it hangs behind the third thorns
export const LAMPS = [[14300, 5560], [15040, 6520], [13900, 7480], [14960, 8560], [13560, 9080]];
export const GATE = { x0: 12650, x1: 12830, y0: 8400, y1: 8960 }; // the folded vines
export const OVERLOOK = [10300, 4290], EGG = [14700, 11330], CHIMES = [1540, 2160], CHIME_R = 150;
export const SPRINGS = [[3560, 6560], [3860, 6420], [3240, 6520], [1000, 9120], [8080, 980], [14600, 1000], [7700, 11300]]; // caps that throw you up
export const MOM = { x: 9700, y: 6950, rx: 1420, ry: 640 }; // the hill that is not a hill
export const FACE_AT = [8420, 7700]; // in front of her
export const STONES = [[12250, 8700], [10900, 8640], [9600, 8620]]; // where you are put back, crossing the valley
export const CORDS = [[[9010, 6060], [8890, 8020]], [[9760, 5960], [9700, 8120]], [[10560, 6040], [10660, 8020]]];
export const cordX = (k, y) => { const [[ax, ay], [bx, by]] = CORDS[k]; const u = Math.max(0, Math.min(1, (y - ay) / (by - ay))); return ax + (bx - ax) * u + [-92, 74, 96][k] * Math.sin(u * Math.PI) + [16, -22, 14][k] * Math.sin(u * Math.PI * 3); }; // they hang loose, over her side and down
export const BELLS = [[0, 7150], [1, 6700], [1, 7520], [2, 7060]].map(([k, y]) => [Math.round(cordX(k, y) + 40), y]).concat([[9330, 7330], [10130, 6900]]); // the last two hang by no cord
// ---- the country in the east: glass, silence, and the violet wood
export const TALLS = [[20060, 1960], [20720, 1640], [21360, 1980]]; // three great reeds, low, middle and high
export const SLEEPER = { x: 20700, y: 3990, x0: 20380, x1: 21020, y0: 3790, y1: 4110 }; // what lies in the gap behind them
export const FELT = { x: 18700, y: 7600, x0: 18400, x1: 19000, y0: 7440, y1: 7740 }, SOFT = [18700, 6760]; // old felt stops up the next one; and the open ground before it
export const TRUNKS = [[19560, 8540], [18380, 10080], [16640, 7600]], HERD = [20700, 9050]; // hollow logs, and who comes to a beat
export const ROOT = { x0: 15990, x1: 16410, y0: 7510, y1: 7900 }; // the root that shuts the way down
export const RASPS = [[18080, 9330], [19640, 10320], [17240, 8480], [3300, 10380], [1240, 7180], [6330, 7300]]; // so loud that nobody hears you beside one
export const MIMICS = [[18860, 9060], [17760, 10480], [21400, 9700], [1420, 3900], [17550, 760]]; // they say again whatever they heard last
export const RESTS = [[3010, 8130], [4180, 9080], [6260, 3380], [6210, 8300], [9200, 11130], [13460, 1780], [18060, 2360], [20420, 4860], [18990, 8300], [15560, 7330], [21900, 8700], [7820, 2180]]; // little springs that chatter: nothing hears you there
export const PRICK = { x: 22700, y: 1290, x0: 22560, x1: 22860, y0: 980, y1: 1580 }; // prickles; they cannot stand a high note
export const TUFT = [10700, 11280], STANDS = [[10260, 11130], [11160, 11090], [10360, 11500], [11080, 11470]]; // the standing stones on the strand, and the felt that lies among them
export const SECRET = [[15820, 11480], [23150, 1180]]; // two spots kept free, for something to be found
/** Bushes with loose pods: in the highland, in the hollow, and round the sleeper. */
export const PODS = [[11180, 1330], [11380, 860], [14080, 5760], [14760, 6700], [14220, 7700], [14650, 8760], [13840, 9280], [9130, 7820], [9960, 7900], [10880, 7560], [10330, 6420], [9300, 6480], [8560, 8070], [4640, 8900], [7900, 3400], [19540, 1900], [21700, 2300], [19000, 8900], [17150, 9500], [21300, 11000], [9900, 11160], [15500, 7480]];

// ---- looking things up quickly: what lies near each 256 pixel square
const TILE = 256, tiles = new Map();
const edgeFar = (pts, x, y) => { let d = 1e9; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) d = Math.min(d, segd(x, y, pts[j][0], pts[j][1], pts[i][0], pts[i][1])[0]); return d; };
export function tile(x, y) {
  const i = Math.floor(x / TILE), j = Math.floor(y / TILE), key = i * 1009 + j;
  let t = tiles.get(key);
  if (t) return t;
  const x0 = i * TILE, y0 = j * TILE, mx = x0 + TILE / 2, my = y0 + TILE / 2, M = 620, box = m => m.x0 - M < x0 + TILE && m.x1 + M > x0 && m.y0 - M < y0 + TILE && m.y1 + M > y0;
  const mesas = MESAS.filter(box), near = mesas.some(m => edgeFar(m.pts, mx, my) < 540);
  t = {
    mesas, flat: near || (mesas.length && (x0 < 500 || y0 < 500 || x0 > MW - 760 || y0 > MH - 760)) ? null : 0, river: x0 > 4200 && x0 < 6600, edge: x0 < 500 || y0 < 500 || x0 > MW - 760 || y0 > MH - 760,
    pools: POOLS.filter(([a, b, rx, ry]) => Math.abs(a - mx) < rx + 330 && Math.abs(b - my) < ry + 330),
    ramps: RAMPS.filter(r => Math.abs(r.x - mx) < r.w / 2 + 180 && Math.abs(r.y - my) < r.h / 2 + 180), trails: [],
  };
  for (const line of TRAILS) for (let k = 1; k < line.length; k++) { const [a, b] = [line[k - 1], line[k]]; if (segd(mx, my, a[0], a[1], b[0], b[1])[0] < 420) t.trails.push([a[0], a[1], b[0], b[1]]); }
  if (t.flat !== null) { let z = -9, low = 0; for (const m of mesas) if (inPoly(m.pts, mx, my)) { if (m.z < 0) low = m.z; else z = Math.max(z, m.z); } t.flat = z > -9 ? z : low; }
  if (tiles.size > 5200) tiles.clear();
  tiles.set(key, t);
  return t;
}

// ---- the ledges wander: one slow bend for the whole land, held still near the ramps and the places the story uses
const STILL = () => still ??= [...RAMPS.map(r => [r.x, r.y]), ...FIELDS, ...LAMPS, ...SPRINGS, ...STONES, ...FRUIT_TREES, ...CUB_SPOTS, ...WALLS.map(w => [(w.x0 + w.x1) / 2, (w.y0 + w.y1) / 2]), FAR_BELL, OVERLOOK, EGG, CHIMES, FACE_AT, [GATE.x0, 8680], [PAD.x, PAD.y], [SLEEPER.x, SLEEPER.y - 60], [FELT.x, FELT.y], SOFT, ...TALLS, ...TRUNKS, ...SECRET, [PRICK.x, PRICK.y], TUFT, ...STANDS, ...RESTS, ...BED.slice(3, 6)];
let still = null; const bends = new Map(), BC = 160;
function bendAt(i, j) { // on a coarse grid, blended between
  const key = i * 4096 + j, was = bends.get(key); if (was) return was;
  const x = i * BC, y = j * BC; let d = 9999; for (const s of STILL()) d = Math.min(d, Math.hypot(x - s[0], y - s[1])); const k = Math.max(0, Math.min(1, (d - 330) / 520));
  const v = [((noise(x, y, 1150, 91) - 0.5) * 760 + (noise(x, y, 460, 93) - 0.5) * 260) * k, ((noise(x, y, 1150, 92) - 0.5) * 760 + (noise(x, y, 460, 94) - 0.5) * 260) * k, k]; bends.set(key, v); return v;
}
function bend(x, y) { const i = Math.floor(x / BC), j = Math.floor(y / BC), u = x / BC - i, v = y / BC - j, a = bendAt(i, j), b = bendAt(i + 1, j), c = bendAt(i, j + 1), d = bendAt(i + 1, j + 1); return [0, 1].map(n => (a[n] * (1 - u) + b[n] * u) * (1 - v) + (c[n] * (1 - u) + d[n] * u) * v); }

/** 0 at the places the story uses, 1 well away from them: there the borders may wander. */
function loose(x, y) { const i = Math.floor(x / BC), j = Math.floor(y / BC), u = x / BC - i, v = y / BC - j; return (bendAt(i, j)[2] * (1 - u) + bendAt(i + 1, j)[2] * u) * (1 - v) + (bendAt(i, j + 1)[2] * (1 - u) + bendAt(i + 1, j + 1)[2] * u) * v; }

/** How high the ground is here: 0, 1 or 2 steps up, or 1 down. */
export function level(x, y, t = tile(x, y)) {
  if (t.flat !== null) return t.flat;
  if (t.edge && rim(x, y) + (fbm(x / 4, y / 4, 15, 41) - 0.5) * 36 < 10) return 0; // the land ends in the sea
  x = Math.floor(x / 8) * 8 + 4; y = Math.floor(y / 8) * 8 + 4;
  const [bx, by] = bend(x, y), wx = x + bx + (fbm(x / 4, y / 4, 26, 43) - 0.5) * 110, wy = y + by + (fbm(Math.floor(x / 24) * 6, y / 4, 26, 44) - 0.5) * 110; // (it steps, a few dots at a time)
  let z = -9, low = 0;
  for (const m of t.mesas) { if (wx < m.x0 || wx > m.x1 || wy < m.y0 || wy > m.y1 || (m.z > 0 && m.z <= z)) continue; if (inPoly(m.pts, wx, wy)) { if (m.z < 0) low = m.z; else z = m.z; } }
  return z > -9 ? z : low;
}
/** How far from the water's edge, in pixels: below 0 is in the water. */
export function wet(x, y, t = tile(x, y)) {
  let d = t.edge ? rim(x, y) : 999;
  if (t.river) for (let i = 1; i < BED.length; i++) { const a = BED[i - 1], b = BED[i]; if (y < a[1] - 700 || y > b[1] + 700) continue; const [e, u] = segd(x, y, a[0], a[1], b[0], b[1]); d = Math.min(d, e - a[2] - (b[2] - a[2]) * u); }
  for (const [px, py, rx, ry] of t.pools) { const a = Math.floor(x / 12) * 12 + 6, b = Math.floor(y / 8) * 8 + 4; d = Math.min(d, ((Math.abs((a - px) / rx) ** 3 + Math.abs((b - py) / ry) ** 3) ** (1 / 3) - 0.94 + (noise(a, b, 120, 61) - 0.5) * 0.62) * Math.min(rx, ry)); } // corners and bays, no ovals
  return d > 400 ? d : d + (fbm(x / 4, y / 4, 15, 41) - 0.5) * 36;
}
export const inRamp = (x, y, t = tile(x, y)) => t.ramps.find(r => Math.abs(x - r.x) <= r.w / 2 && Math.abs(y - r.y) <= r.h / 2);
export function trail(x, y, t = tile(x, y)) { let d = 999; for (const s of t.trails) d = Math.min(d, segd(x, y, s[0], s[1], s[2], s[3])[0]); return d; }
/** How far in from the sea that closes the map: below 0 is in it. */
export const rim = (x, y) => Math.min(x, y, MW - x, MH - y) - 100 - noise(x, y, 820, 48) * 200 + (fbm(x / 4, y / 4, 34, 47) - 0.5) * 130;
/** Is this the front of a ledge, or its edge? */
export function cliff(x, y, t = tile(x, y)) {
  if (t.flat !== null || (t.ramps.length && inRamp(x, y, t))) return false;
  const z = level(x, y);
  for (let k = 8; k < FACE * 2; k += 13) { const up = level(x, y - k); if (up > z && k < (up - z) * FACE + 6) return true; }
  return level(x - 11, y) !== z || level(x + 11, y) !== z || level(x, y + 11) !== z || level(x, y - 6) !== z;
}
export const inMom = (x, y, m = 1) => (Math.abs(x - MOM.x) / (MOM.rx * m)) ** 2.4 + (Math.abs(y - MOM.y) / (MOM.ry * m)) ** 2.4 < 1;
// where the glass ends and the quiet begins, and where the quiet ends and the wood begins: along the middle of the ledges, more or less
const GLASS_END = [[15000, 3950], [15900, 3930], [16700, 3700], [17250, 3890], [17880, 4290], [18580, 4050], [19200, 3540], [19820, 3690], [20535, 3935], [20865, 3935], [21480, 3650], [22120, 3970], [22880, 4490], [23650, 4140], [24600, 3740]];
const QUIET_END = [[15000, 7260], [15900, 7120], [16500, 6980], [17000, 7030], [17500, 7400], [18000, 7760], [18525, 7770], [18875, 7770], [19500, 7410], [20120, 7590], [20800, 8075], [21550, 7920], [22220, 7480], [22920, 7700], [23700, 8210], [24600, 7800]];
const HIGH_END = [[0, 17050], [450, 16600], [1050, 15640], [1700, 15720], [2300, 16250], [2750, 16500], [3300, 17150], [3850, 16500], [4400, 17150], [4900, 17000], [5700, 16300]]; // (y first) where the highland ends
const along = (l, x) => { for (let i = 1; i < l.length; i++) if (x <= l[i][0]) { const [a, b] = [l[i - 1], l[i]]; return a[1] + (b[1] - a[1]) * Math.max(0, x - a[0]) / (b[0] - a[0]); } return l.at(-1)[1]; };
/** Which country this is. (Where a ledge parts two of them, the ledge is more or less the border: tongues of one reach over into the other.) */
export function country(x, y, t = tile(x, y)) {
  const w = (fbm(x / 4, y / 4, 60, 81) - 0.5) * 500, z = level(x, y, t);
  const s = x > 6200 ? w * 0.9 + ((noise(x, y, 980, 86) - 0.5) * 1000 + (noise(x, y, 330, 87) - 0.5) * 520) * loose(x, y) + (noise(x, y, 84, 88) - 0.5) * 80 : w;
  if (x > 14900 && z >= 0) {
    if (y > 10250 ? x + s * 0.7 > 16280 : y < (z > 0 ? 5700 : 4900) ? x + s * 1.1 + (z > 0 ? 0 : Math.max(0, y - 4300) * 1.6) > along(HIGH_END, y) : true) return y + s * 0.8 < along(GLASS_END, x) ? 'glass' : y + s * 0.8 < along(QUIET_END, x) ? 'mute' : 'violet';
    return y > 10250 ? 'strand' : 'high';
  }
  if (z === 0 && x < 2300 && y > 4300 && y < 10000 && Math.hypot((x - 500) / 1050, (y - 7050) / 1750) + (noise(x, y, 620, 85) - 0.5) * 0.9 + w * 0.0009 < 1) return 'violet'; // a copse of it near the landing
  if (x < riverX(y)) return y < 5600 && x < 4600 && z > 0 ? 'woods' : y + w > 9000 ? 'marsh' : y + w * 0.7 < 4900 ? 'shore' : 'meadow';
  if (y > 10420 + s * 0.7) return 'strand';
  if (z < 0) return 'hollow';
  if (x > 6500 && y + s * 1.2 < 5000 && z > 0) return 'high';
  if (x + s * 0.9 > 7200 && y > 4000) return 'valley';
  return y + w * 0.7 < 4200 ? 'shore' : 'bank';
}
// ---- what grows where: thick groves of two or three kinds, and open ground between them
const BIG = { fan: [16, 14], stack: [16, 14], hook: [14, 12], coil: [16, 14], cup: [16, 14], veil: [18, 14], knuckle: [26, 16], comb: [14, 12], rock: [44, 20], thorn: [54, 18], plum: [30, 18], drape: [18, 14], knot: [46, 16], glass: [16, 12], shard: [38, 18], bole: [20, 14], shelf: [38, 18] };
const MIX = {
  meadow: { fan: 3, stack: 2, comb: 4, rock: 1.6, hook: 0.7, spade: 4, twig: 5, blade: 4, tongue: 1.6, fold: 3.4, cap: 1 },
  woods: { fan: 5, stack: 7, coil: 1.6, cup: 1.6, rock: 1.2, spade: 4, twig: 3, tongue: 2, fold: 2.4, cap: 3 },
  shore: { rock: 2.4, fan: 1.6, comb: 1.4, spade: 3, blade: 5, twig: 3, fold: 1.6 },
  marsh: { cup: 3, hook: 3.4, comb: 1.4, rock: 1.2, fan: 1, blade: 6, tongue: 4, spade: 2, cap: 2 },
  high: { rock: 4, coil: 3.4, knuckle: 1.1, comb: 4, stack: 1.6, thorn: 0.6, spade: 3, twig: 6, blade: 2, fold: 1.6 },
  hollow: { veil: 6, rock: 3, thorn: 2, hook: 0.6, knuckle: 1, cap: 5, spade: 2, blade: 2 },
  valley: { fan: 2, cup: 2.4, stack: 1.4, hook: 1, rock: 1, tongue: 5, fold: 4.5, spade: 3, blade: 3, twig: 2 },
  strand: { hook: 3, coil: 2, comb: 3, rock: 3, knuckle: 1, blade: 5, twig: 4, spade: 3, cap: 2 },
  violet: { plum: 9, drape: 4, knot: 1.6, rock: 0.5, fern: 6, cap: 2.4, fold: 1.4, blade: 2, tongue: 0.8 },
  glass: { glass: 9, shard: 3, rock: 0.8, comb: 0.5, glim: 6, twig: 1.4, spade: 0.8 },
  mute: { bole: 10, shelf: 3, rock: 0.8, puff: 2.6, cap: 1.6, fern: 1.4, thread: 6 },
  bank: { rock: 2, stack: 2, comb: 2, hook: 1.4, blade: 5, spade: 4, twig: 4, fold: 2, tongue: 1 },
};
export const VARIANTS = { fan: 5, stack: 5, hook: 3, coil: 4, cup: 4, veil: 5, knuckle: 4, comb: 5, rock: 7, thorn: 4, spade: 5, twig: 5, blade: 4, tongue: 4, fold: 3, cap: 4, reeds: 4, plum: 6, drape: 4, knot: 4, glass: 6, shard: 4, bole: 6, shelf: 4, fern: 4, glim: 4, puff: 4, thread: 3 };
const THIN = [[580, 4020], [540, 10300], [500, 8060], [3860, 5760], [4180, 620]]; // a little more air here
const CLEAR = [[PAD.x + 20, PAD.y + 30, 290], ...LAMPS.map(([x, y]) => [x, y, 150]), [...OVERLOOK, 150], [...EGG, 170], [...CHIMES, 270], ...SPRINGS.map(([x, y]) => [x, y, 130]), [...FACE_AT, 330], [9100, 2720, 460], [8300, 2740, 420], [10450, 2350, 420], [10450, 2950, 330], [11500, 1080, 470], [12350, 1080, 330],
  [12740, 8680, 420], [5000, 2960, 330], [5950, 2960, 280], [MOM.x, 8420, 200], ...PODS.map(([x, y]) => [x, y, 90]), ...CUB_SPOTS.map(([x, y]) => [x, y, 110]), ...FRUIT_TREES.map(([x, y]) => [x, y, 120]), [2700, 3780, 330], [...FAR_BELL, 90], [6960, 3000, 200], [16160, 2560, 260], [16010, 7700, 260], [16560, 7700, 330], ...TALLS.map(([x, y]) => [x, y, 190]), [SLEEPER.x, SLEEPER.y, 400], [SLEEPER.x, 3500, 300], [SLEEPER.x, 4500, 260], [...SOFT, 470], [FELT.x, FELT.y, 420], [FELT.x, 8060, 260],
  ...TRUNKS.map(([x, y]) => [x + 50, y + 130, 290]), [...HERD, 260], ...RESTS.map(([x, y]) => [x, y, 130]), ...SECRET.map(([x, y]) => [x, y, 150]), [PRICK.x, PRICK.y, 330], [...TUFT, 430], ...RASPS.map(([x, y]) => [x, y, 90]), ...MIMICS.map(([x, y]) => [x, y, 80])];
const CELL = 480, cells = new Map();
/** The plants and rocks of one 480 pixel square: { x, y, k, v, big, hw, dp, c }. */
export function plantsOf(i, j) {
  const key = i * 1009 + j;
  let out = cells.get(key);
  if (out) return out;
  out = [];
  let seed = (Math.abs(i * 7919 + j * 104729) % 2147483000) + 11;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  r(); r();
  const free = (x, y, d) => out.every(p => Math.hypot(p.x - x, (p.y - y) * 1.6) > (p.big ? d : Math.min(d, 34)));
  const put = (x, y, k, f, c) => out.push({ x, y, k, v: Math.floor(f * VARIANTS[k]), big: !!BIG[k], hw: BIG[k]?.[0] ?? 0, dp: BIG[k]?.[1] ?? 0, c });
  for (let n = 0; n < 74; n++) {
    const x = Math.round((i + r()) * CELL / 4) * 4, y = Math.round((j + r()) * CELL / 4) * 4, a = r(), b = r(), f = r();
    if (x < 30 || y < 30 || x > MW - 30 || y > MH - 30) continue;
    const t = tile(x, y), e = t.edge ? rim(x, y) : 999; if (THIN.some(([q, s]) => Math.abs(q - x) < 560 && Math.abs(s - y) < 420) && hash(x >> 2, y >> 2, 74) < 0.36) continue;
    const crowd = noise(x, y, 1300, 79); if (hash(x >> 2, y >> 2, 77) < (crowd < 0.42 ? 0.76 : crowd > 0.6 ? 0.1 : 0.44)) continue; // (thick in some places, bare in others)
    if (e < 14) continue; // the sea
    if (inMom(x, y, 1.12) || (x > 7930 && x < 8840 && y > 7120 && y < 7640)) continue; // (the second is a boulder at its west end)
    const w = wet(x, y, t);
    if (w < 8) continue;
    if (w < 60) { if (a < (e < 90 ? 0.1 : 0.4) && free(x, y, 40) && !cliff(x, y, t) && Math.abs(y - 2960) > 110) put(x, y, 'reeds', f, country(x, y)); continue; }
    const g = fbm(x / 4, y / 4, 100, 71), core = g > 0.545, fringe = g > 0.5;
    if (a > (core ? 1 : fringe ? 0.5 : 0.17)) continue; const low = !fringe && a > 0.07; // out in the open, mostly low things
    const belt = x > 12000 || x < 1900 ? 640 : 0, c = belt ? country(x + (hash(x, y, 75) - 0.5) * belt, y + (hash(x, y, 76) - 0.5) * belt) : country(x, y), mix = MIX[c], kinds = Object.keys(mix), grove = Math.floor(hash(Math.floor((x + g * 300) / 640), Math.floor((y + g * 260) / 560), 72) * 9973); // each grove has its favourites
    const want = kinds.map((k, q) => (low && BIG[k] ? 0 : mix[k]) * (0.12 + 3.4 * hash(q, grove, 73) ** 3) * (BIG[k] && !core ? 0.5 : 1)), sum = want.reduce((s, q) => s + q, 0);
    let left = b * sum, k = kinds[0];
    for (let q = 0; q < kinds.length; q++) { k = kinds[q]; left -= want[q]; if (left < 0) break; }
    const big = BIG[k], way = trail(x, y, t);
    if (big ? way < 92 || w < 54 || !free(x, y, k === 'rock' ? 96 : core ? (c === 'hollow' || c === 'valley' ? 86 : c === 'violet' ? 104 : c === 'mute' ? 78 : 64) : 96) : way < 38 || !free(x, y, core ? 34 : 46)) continue;
    if (CLEAR.some(([cx, cy, cr], q) => Math.hypot(cx - x, cy - y) < (big || !q ? cr : cr * 0.45))) continue;
    if (big ? [[0, 0], [-60, 0], [60, 0], [0, 40], [0, -70], [0, -130]].some(([q, s]) => cliff(x + q, y + s)) : cliff(x, y, t) || cliff(x, y - 30) || cliff(x, y + 16)) continue;
    if (t.ramps.some(q => Math.abs(q.x - x) < q.w / 2 + 70 && Math.abs(q.y - y) < q.h / 2 + 90)) continue;
    put(x, y, k, f, c);
  }
  out.sort((p, q) => p.y - q.y);
  if (cells.size > 1500) cells.clear();
  cells.set(key, out);
  return out;
}
/** Everything growing with its foot in this box. */
export function plantsIn(x0, y0, x1, y1) {
  const out = [];
  for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (const p of plantsOf(i, j)) if (p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1) out.push(p);
  return out;
}
/** What grows on her back, from her middle. */
export const ON_MOM = [];
{ let s = 4243; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; r();
  const keep = (x, y) => CORDS.some((_, k) => Math.abs(cordX(k, MOM.y + y) - MOM.x - x) < 92) || BELLS.some(([a, b]) => Math.hypot(a - MOM.x - x, b - MOM.y - y) < 90 || (Math.abs(a + 20 - MOM.x - x) < 130 && MOM.y + y > b - 40 && MOM.y + y < b + 210)) || PODS.some(([a, b]) => Math.hypot(a - MOM.x - x, b - MOM.y - y) < 80);
  for (let n = 0; n < 500 && ON_MOM.length < 60; n++) {
    const x = Math.round((r() * 2 - 1) * 1150 / 4) * 4, y = Math.round((r() * 2 - 1) * 440 / 4) * 4, k = ['fan', 'spade', 'stack', 'tongue', 'fold', 'twig', 'spade', 'blade', 'rock', 'comb', 'fold', 'blade'][Math.floor(r() * 12)], big = BIG[k], v = Math.floor(r() * VARIANTS[k]), clump = noise(x, y, 260, 77) > 0.42;
    if (!clump || x < -820 || (Math.abs(x) / 1150) ** 2.2 + (Math.abs(y + 40) / 430) ** 2.2 > 1 || keep(x, y) || ON_MOM.some(p => Math.hypot(p.x - x, (p.y - y) * 1.4) < (big && p.big ? 110 : 50))) continue;
    ON_MOM.push({ x, y, k, v, big: !!big, hw: big?.[0] ?? 0, dp: big?.[1] ?? 0, c: 'valley' });
  }
  ON_MOM.sort((a, b) => a.y - b.y); }

/** The front of the boulder at the hill's west end: too steep to climb. */
export const boulder = (x, y) => (Math.abs(x - MOM.x + 1310) / 410) ** 3 + (Math.abs(y - MOM.y - 500) / 140) ** 3 < 1;
const trunk = (list, x, y) => list.some(p => p.big && Math.abs(p.x - x) < p.hw + 6 && y > p.y - p.dp - 2 && y < p.y + 8);
/** Ledges, water and the edge of the world: what stops even the big ones. (x, y) is where the feet are. */
export function rocky(x, y) {
  const t = tile(x, y);
  if (x < 40 || y < 40 || x > MW - 40 || y > MH - 40) return true;
  return ((t.edge || t.river || t.pools.length) && wet(x, y, t) < 4) || cliff(x, y, t);
}
/** Solid ground, leaving out whatever the story puts there: (x, y) is where the feet are. */
export function blocked(x, y) {
  if (rocky(x, y)) return true;
  const j = Math.floor(y / CELL), a = Math.floor((x - 62) / CELL), b = Math.floor((x + 62) / CELL), c = Math.floor((y + 26) / CELL);
  for (let q = a; q <= b; q++) { if (trunk(plantsOf(q, j), x, y)) return true; if (c !== j && trunk(plantsOf(q, c), x, y)) return true; }
  return false;
}
/** The trees on her back while she lies there, and the boulder, are solid too. */
export const onMomBlocked = (x, y) => { const dx = x - MOM.x, dy = y - MOM.y; return trunk(ON_MOM, dx, dy) || boulder(x, y); };
/** The pool she slept beside: below 0 is in the water. */
export const bedPool = (a, b) => { const x = Math.floor((a + hash(Math.floor(b / 12), 3, 67) * 10) / 16) * 16, y = Math.floor(b / 12) * 12; return (Math.abs(x - MOM.x - 260) / 340) ** 2.6 + (Math.abs(y - MOM.y - 60) / 136) ** 2.6 + (fbm(Math.floor(x / 4), Math.floor(y / 4), 24, 66) - 0.5) * 1.3 - 1; }; // the water that gathered under her; its edge goes in steps
/** How far up and down each river-back can drift: [top, bottom] of every lane, always in deep water. */
export const DRIFT = LANES.map(x => { let a = 2960, b = 2960; const deep = y => wet(x - 56, y) < -6 && wet(x + 56, y) < -6; while (a > LAKE.y0 && deep(a - 40)) a -= 10; while (b < LAKE.y1 && deep(b + 40)) b += 10; return [a, b]; });