// What stands in each room: [thing, left, top, wide, tall], measured from the room's top left. The same list is what
// gets drawn and what you bump into. The room is 620 by 400; you come in at the bottom middle.

/** The ordinary houses open into one of these six. */
export const HOMES = [
  [['bed', 44, 130, 90, 130], ['table', 440, 230, 110, 66], ['stool', 478, 316, 36, 30], ['shelf', 470, 100, 110, 52]],
  [['hearth', 450, 94, 120, 76], ['table', 70, 240, 130, 70], ['stool', 40, 330, 36, 30], ['stool', 190, 330, 36, 30], ['barrel', 44, 110, 40, 50]],
  [['bed', 44, 120, 90, 120], ['bed', 44, 262, 90, 120], ['chest', 480, 300, 76, 44], ['plant', 540, 106, 40, 54], ['chest', 480, 110, 50, 40]],
  [['loom', 54, 124, 140, 96], ['basket', 460, 250, 46, 40], ['basket', 520, 290, 46, 40], ['basket', 458, 330, 46, 40], ['shelf', 450, 100, 120, 52]],
  [['stove', 480, 100, 90, 90], ['table', 76, 262, 110, 64], ['crate', 44, 108, 44, 44], ['crate', 96, 118, 44, 44], ['barrel', 520, 300, 40, 50]],
  [['books', 44, 98, 160, 62], ['table', 430, 236, 140, 60], ['stool', 480, 316, 36, 30], ['plant', 540, 106, 40, 54], ['bed', 44, 260, 90, 120]],
];

const pairs = (kind, spots, w, h) => spots.map(([x, y]) => [kind, x, y, w, h]);
const PUBLIC = {
  hall: [['table', 60, 220, 150, 66], ['table', 410, 220, 150, 66], ...pairs('stool', [[80, 310], [160, 310], [430, 310], [510, 310]], 36, 30), ['plant', 40, 106, 40, 54], ['plant', 540, 106, 40, 54]],
  chapel: [...pairs('pew', [[54, 200], [54, 262], [54, 324], [416, 200], [416, 262], [416, 324]], 150, 28), ...pairs('candles', [[150, 106], [440, 106]], 36, 56)],
  tavern: [...pairs('table', [[70, 200], [110, 310], [440, 200], [420, 310]], 84, 50), ...pairs('barrel', [[40, 104], [88, 104], [136, 104], [492, 104], [540, 104]], 40, 50)],
  school: [...pairs('desk', [[54, 200], [138, 200], [54, 270], [138, 270], [54, 340], [138, 340], [420, 200], [504, 200], [420, 270], [504, 270], [420, 340], [504, 340]], 62, 30)],
  library: pairs('books', [[40, 100], [430, 100], [40, 208], [430, 208], [40, 316], [430, 316]], 150, 54),
  bath: pairs('pool', [[48, 160], [412, 160]], 160, 180),
  shop: [...pairs('crate', [[56, 262], [108, 284], [64, 320], [484, 262]], 44, 44), ...pairs('barrel', [[520, 300], [468, 322]], 40, 50), ...pairs('shelf', [[44, 100], [466, 100]], 110, 52)],
  rest: [...pairs('bed', [[60, 150], [160, 150], [370, 240], [470, 240]], 80, 120), ['plant', 540, 106, 40, 54]],
  trial: pairs('brazier', [[96, 160], [96, 250], [96, 330], [500, 160], [500, 250], [500, 330]], 28, 36),
};

export function furnitureOf(r) {
  if (r.kind === 'outpost') return [['crate', 80, 100, 44, 44], ['barrel', 500, 100, 40, 50]];
  if (r.kind === 'home') return HOMES[r.variant ?? 0];
  return PUBLIC[r.at.look] ?? PUBLIC.shop;
}
