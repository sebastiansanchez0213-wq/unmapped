// GLOAMHOLD, drawn by hand. Nothing here is rolled at random: move a point and the city moves with it.
// Everything is in squares of 200 paces, on a sheet 34 across and 26 down with the town square in the middle.
// It is a middle-sized town on purpose: two main roads cross at the square, and one ring road goes round.

export const SQUARE = 200, ACROSS = 34, DOWN = 26;

// Each street is a few points that a smooth curve is run through. It is an old town that grew bit by bit: four roads
// wander out of the square, and the lanes between them went wherever people happened to build.
const bend = pts => pts.slice(1).reduce((out, to, k) => {
  const a = pts[Math.max(0, k - 1)], b = pts[k], d = pts[Math.min(pts.length - 1, k + 2)];
  for (let n = 1; n <= 4; n++) {
    const t = n / 4;
    out.push([0, 1].map(i => 0.5 * (2 * b[i] + (to[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * to[i] - d[i]) * t * t + (3 * b[i] - a[i] - 3 * to[i] + d[i]) * t * t * t)));
  }
  return out;
}, [pts[0]]);

export const STREETS = [
  // the four old roads out of the square, none of them straight
  [[17, 1.5], [15.1, 3.7], [15.9, 6.5], [18.3, 8.7], [17.6, 11], [17, 12.8]],
  [[17, 12.8], [16.1, 15.3], [13.7, 17.3], [14.6, 20.5], [17.9, 22.6], [17, 25.8]],
  [[17, 12.8], [13.6, 11.9], [10.4, 13.5], [7.5, 11.5], [4.4, 12.3], [1.2, 13.6]],
  [[17, 12.8], [20.7, 13.7], [23.3, 11.5], [26.8, 10.3], [29.5, 12.5], [32.8, 12.8]],
].map(bend);

export const LANES = [
  // the old cart road off to the north east, and the way down to the landing ground
  [[17, 12.8], [18.8, 11.4], [21.5, 9], [22.1, 5.9], [26.3, 3.9], [30, 5.5]],
  [[10.4, 13.5], [9.3, 16.1], [6.9, 18.5], [3.9, 20.9]],
  // whatever got built in between
  [[15.9, 6.5], [12.5, 5.3], [8.9, 7.3], [7.5, 11.5]],
  [[12.5, 5.3], [10.4, 2.7], [6.5, 3.7], [4.5, 7.1], [4.4, 12.3]],
  [[22.1, 5.9], [19.3, 3.1], [15.1, 3.7]],
  [[26.3, 3.9], [27.7, 7.1], [26.8, 10.3]],
  [[29.5, 12.5], [30.7, 16.5], [26.9, 18.3], [24.5, 21.9], [17.9, 22.6]],
  [[23.3, 11.5], [24.3, 15.5], [26.9, 18.3]],
  [[16.1, 15.3], [19.9, 17.5], [24.3, 15.5]],
  [[13.7, 17.3], [11.4, 15.6], [9.3, 16.1]],
  [[6.9, 18.5], [10.3, 21.9], [14.6, 20.5]],
  // dead ends, going nowhere but somebody's door
  [[4.4, 12.3], [2.6, 15.6], [3.5, 17.5]],
  [[26.9, 18.3], [29.7, 21.1]],
  [[8.9, 7.3], [11.3, 9.7]],
  [[19.9, 17.5], [20.7, 20.1]],
  [[30, 5.5], [31.4, 8.4]],
  [[10.3, 21.9], [9.4, 24]],
].map(bend);
// Open paved ground: [left, top, right, bottom]
export const SQUARES = [
  [13.4, 10.6, 20.8, 15.4], // the town square
  [5, 17.2, 9, 20.6],       // the landing ground, where the rocket comes down
];

// The parks: long grass where wild aliens live. Name, left top right bottom, and who lives there.
export const PARKS = [
  ['MOTH GREEN', 7, 5.8, 10.7, 9.6, [['drift', 2], ['drift', 3], ['wick', 2]]],
  ['THE PETAL BEDS', 23.7, 5.6, 27.3, 9, [['parasol', 3], ['drift', 3], ['parasol', 4]]],
  ['CHIME MEADOW', 12.1, 5.6, 16.2, 7.8, [['wick', 3], ['drift', 3], ['wick', 4]]],
  ['THE WEST WILDS', 1.2, 5.8, 5.2, 10, [['drift', 4], ['wispbone', 3], ['parasol', 4]]],
  ['LANTERN GRASS', 24, 13.9, 27.3, 17.6, [['wick', 4], ['wick', 5], ['wispbone', 4]]],
  ['SWEEPERS FIELD', 12.1, 15.9, 16, 18, [['wispbone', 3], ['drift', 3], ['wick', 3]]],
  ['THE LOST LAWN', 18, 15.9, 22.2, 18, [['parasol', 4], ['drift', 4], ['wispbone', 5]]],
  ['THE DUKES HEDGE', 28.9, 14.2, 31.6, 18.8, [['duskhorn', 5], ['parasol', 5], ['duskhorn', 6]]],
];

// The buildings you can tell the town by, and every one you can walk into: kind, where, what it is called, how it looks.
export const DOORS = [
  ['trial', 20.2, 3.2, 'BELL TRIAL', 'trial'],
  ['civic', 14.2, 3.2, 'THE CHAPEL', 'chapel'],
  ['civic', 14.6, 9.2, 'TOWN HALL', 'hall'],
  ['shop', 20, 9.3, 'TRADER', 'shop'],
  ['civic', 8.6, 11.1, 'THE TAVERN', 'tavern'],
  ['rest', 3.2, 11.2, 'REST HOUSE', 'rest'],
  ['civic', 25.7, 10.8, 'THE SCHOOL', 'school'],
  ['civic', 30.2, 11.2, 'THE LIBRARY', 'library'],
  ['civic', 20, 19.2, 'THE BATHHOUSE', 'bath'],
  ['rest', 14, 19.1, 'SOUTH INN', 'rest'],
  ['shop', 25.6, 19.3, 'THE BAKERY', 'shop'],
];

// The kinds of house.
export const HOUSES = {
  A: { w: 285, h: 252, art: 0, shape: 'gable' },
  B: { w: 285, h: 231, art: 5, shape: 'twin' },
  C: { w: 239, h: 252, art: 10, shape: 'dome' },
  D: { w: 194, h: 231, art: 3, shape: 'tower' },
  I: { w: 194, h: 252, art: 4, shape: 'tower' },
};

// The parts of town: name, left top right bottom, a colour offset, the order houses stand in, and the shape they are built.
export const HOODS = [
  ['THE BELL QUARTER', 0, 0, 22, 8, 0, 'ACADBAIB', 0],
  ['THE GARDENS', 22, 0, 34, 9, 8, 'CBDACIAB', 6],
  ['THE MARKET', 0, 8, 12, 16, 12, 'BACBDABI', 4],
  ['TOWN SQUARE', 12, 8, 22, 16, 16, 'ABCADBAC', 5],
  ['SCHOOL ROW', 22, 9, 34, 17, 20, 'DADICBAD', 2],
  ['THE LANDING FIELD', 0, 16, 12, 26, 24, 'BACBDABC', 3],
  ['THE SOUTH GATE', 12, 16, 22, 26, 28, 'CBCADCAB', 1],
  ['HEARTHSIDE', 22, 17, 34, 26, 32, 'ACBDACBI', 8],
];
