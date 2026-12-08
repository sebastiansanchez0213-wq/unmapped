// Where the second round of HOLLOWHALL puts things (sim/hollowdeep.js), in the moor's own unmirrored numbers. Plain data
// with no imports, so the moor's builder can keep the scenery off these spots without a loop between modules.

export const NEW_W = 14000, NEW_H = 11000, OLD_W = 10000, OLD_H = 8000;
/** The catacombs: a maze of crypts, 25 by 10 squares of 280 px, south of the first moor. */
export const CAT = { x: 0, y: 8100, cols: 25, rows: 10, cell: 280, half: 12 };
export const catCell = (c, r) => [CAT.x + c * CAT.cell + CAT.cell / 2, CAT.y + r * CAT.cell + CAT.cell / 2];

export const SP = {
  keeper: [10800, 900],
  fruit: [[10500, 300], [11300, 600], [12100, 300], [13000, 700], [13600, 1500], [12500, 1800], [11200, 2300], [13300, 3300]],
  ferry: [10600, 6000],
  lanterns: [[10800, 4500], [12200, 4200], [13400, 5200], [11000, 6800], [12600, 7200], [13500, 7700]],
  coins: [[3000, 4500], [7000, 2500], [12000, 2800], [13000, 6200], [3600, 7500], [8500, 9500]],
  catKeeper: [980, 7850],
  seals: [catCell(24, 0), catCell(24, 9), catCell(0, 9), catCell(12, 5)],
  gate: catCell(12, 9),
  widow: [10500, 9500],
  sconces: [[10040, 9100], [10960, 9100], [10040, 9900], [10960, 9900]],
  widow2: [10500, 9780],
  names: [[9000, 2100], [11500, 1200], [13400, 2600], [10300, 4800], [13000, 6300], [11500, 7300], catCell(6, 2), catCell(18, 6), [8200, 10500], [12800, 10400]],
  warden: [6400, 7700],
  knightSeals: [[11800, 2900], [12600, 5900], [8800, 9800]],
  choir: [[2200, 3200], [7800, 1800], [4300, 7300], [12000, 3500], [9500, 10300]],
  conductor: [3800, 4800],
  knights: [[11800, 2600, 400, 0], [11800, 3300, 400, 0], [12400, 5500, 0, 500], [9000, 9500, 500, 0], [9000, 10100, 500, 0], [1000, 7600, 700, 0]],
  worms: [[10900, 2500], [12800, 1200], [13500, 3800], [11500, 5300], [13000, 6700], [10500, 7500], [8000, 9300], [9600, 10500], [12000, 10600], [13300, 9800], [9300, 3500], [9500, 6800]],
  moths: [[11200, 4500], [12000, 5200], [13000, 4700], [11800, 6400], [12800, 7000], [10700, 7400], [13400, 7500], [12200, 6000]],
};
export const ALL = [SP.keeper, ...SP.fruit, SP.ferry, ...SP.lanterns, ...SP.coins, SP.catKeeper, ...SP.seals, SP.gate, SP.widow, ...SP.sconces, SP.widow2, ...SP.names,
  SP.warden, ...SP.knightSeals, ...SP.choir, SP.conductor, ...SP.knights.map(k => [k[0] + k[2] / 2, k[1] + k[3] / 2]), ...SP.worms, ...SP.moths];
