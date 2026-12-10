// GLOAMHOLD, drawn by hand. Nothing here is rolled at random: move a point and the city moves with it.
// Everything is in squares of 200 paces, on a sheet 34 across and 26 down with the town square in the middle.
// It is a middle-sized town on purpose: two main roads cross at the square, and one ring road goes round.

export const SQUARE = 200, ACROSS = 34, DOWN = 26;

// Each street is a line of points, drawn from one end to the other. It is laid out the way a real town is: two main
// roads that cross at the square, an avenue looping round the middle, and side streets that run square to them and
// always lead somewhere.
export const STREETS = [
  // the high street, north to south, and out to Route 1
  [[17, 1.5], [17, 25.8]],
  // the long road, west to east
  [[1.2, 12.8], [32.8, 12.8]],
  // the avenue, with its corners rounded
  [[7.2, 4.9], [26.8, 4.9], [27.8, 5.3], [28.2, 6.3], [28.2, 19.5], [27.8, 20.5], [26.8, 20.9], [7.2, 20.9], [6.2, 20.5], [5.8, 19.5], [5.8, 6.3], [6.2, 5.3], [7.2, 4.9]],
];

// Side streets: every one starts and ends on another road.
export const LANES = [
  [[11.4, 2], [11.4, 23.8]],
  [[22.8, 2], [22.8, 23.8]],
  // the back street along the top, and the one along the bottom
  [[5.8, 6.3], [5.8, 3], [6.8, 2], [27.2, 2], [28.2, 3], [28.2, 6.3]],
  [[5.8, 19.5], [5.8, 22.8], [6.8, 23.8], [27.2, 23.8], [28.2, 22.8], [28.2, 19.5]],
  // out to the houses at the edges
  [[2.2, 12.8], [2.2, 20.9], [5.8, 20.9]],
  [[32.1, 12.8], [32.1, 5.4], [31.6, 4.9], [28.2, 4.9]],
  [[32.1, 12.8], [32.1, 20.4], [31.6, 20.9], [28.2, 20.9]],
];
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
