// GLOAMHOLD, drawn by hand. Nothing here is rolled at random: move a point and the city moves with it.
// Everything is in squares of 200 paces, on a sheet 56 across and 40 down with the middle of town at (28, 20).

export const SQUARE = 200, ACROSS = 56, DOWN = 40;

// Each street is a line of points, drawn from one end to the other.
export const STREETS = [
  // the high street, north to south, and out to Route 1
  [[28, 1.5], [27.2, 4], [27, 7], [28.2, 9.5], [29.2, 12], [28.4, 15], [28, 17.5], [28, 20], [29, 22.6], [30.2, 25], [29.4, 28], [29.2, 30], [30.2, 32.6], [31.2, 35], [31.8, 37], [32, 39.6]],
  // the long road, west to east
  [[1.5, 19], [5, 20.2], [9, 21], [12, 20.2], [15, 19], [18.5, 19.4], [22, 20.2], [25, 20], [28, 20], [31, 19.4], [34, 19], [37.5, 20.4], [41, 22], [44.5, 21.4], [48, 20], [51, 20.2], [54.5, 21]],
  // the north lane
  [[4, 10], [7, 8.2], [11, 7], [14.5, 7.6], [18, 9], [20.5, 8.4], [23, 7], [27, 7], [30.5, 7.6], [34, 9], [37, 7.8], [40, 6], [43.5, 6.8], [47, 8], [49.5, 7.6], [52, 7]],
  // the south lane, past the landing ground
  [[3.5, 29], [7, 31], [10, 32], [13, 30.8], [16, 29], [20, 30], [24, 32], [26.8, 31.2], [29.2, 30], [32.5, 30.6], [36, 32], [39, 30.8], [42, 29], [46, 29.8], [50, 31], [52.5, 30]],
  // west walk
  [[10, 3], [9.2, 5], [11, 7], [9.8, 10], [8, 13], [8.4, 17], [9, 21], [10.8, 23.5], [12, 26], [11.2, 29], [10, 32], [11.2, 35], [13.5, 37]],
  // east walk
  [[47, 3], [46.2, 5.5], [47, 8], [45.8, 11], [44, 14], [45.6, 17], [48, 20], [46.8, 22.6], [45, 25], [47.2, 28], [50, 31], [49, 34], [46.5, 36.5]],
  // the middle walks
  [[18, 9], [19.4, 11.5], [19, 14], [17, 16.5], [15, 19], [16.2, 21.8], [18, 24], [19.6, 26.5], [20, 30]],
  [[40, 6], [39, 9], [37, 12], [35, 15.5], [34, 19], [35.6, 22.2], [38, 25], [37.4, 28.5], [36, 32], [37.2, 34.8], [39, 37]],
  // cross lanes and the backs of things
  [[8, 13], [11.5, 14.2], [15, 13.2], [19, 14], [23.5, 13], [29.2, 12], [33, 12.8], [37, 12], [40.5, 13.4], [44, 14], [48.5, 13], [52, 14]],
  [[2.5, 25.5], [7, 25], [12, 26], [18, 24], [22, 25.6], [26, 25], [30.2, 25], [34, 26], [38, 25], [41.5, 24.2], [45, 25], [49.5, 26], [53, 25]],
  [[13.5, 37], [18, 35.6], [24, 36], [27.5, 35.2], [31.2, 35], [35, 36.2], [39, 37], [43, 35.8], [46.5, 36.5]],
  [[23, 7], [22.2, 4.5], [22.6, 2.5]],
  [[34, 9], [33.4, 5.5], [34.5, 2.8]],
  [[24, 32], [24, 36]],
  [[23.5, 13], [22.5, 16.5], [22, 20.2]],
];

// Open paved ground: [left, top, right, bottom]
export const SQUARES = [
  [25.8, 18.4, 30.4, 21.8], // the market square
  [19, 28, 22.6, 30.8],     // the landing ground, where the rocket comes down
];

// The doors you can go through: what it is, and where it stands. Every one has a street at its step.
export const DOORS = [
  ['trial', 43.4, 5.7],
  ['shop', 32.4, 18.1],
  ['rest', 23.6, 18.8],
  ['home', 13.2, 29.4],
  ['shop', 12.6, 5.9],
  ['rest', 42.2, 27.8],
];

// The kinds of house. face: 0 at you, 1 away, 2 left, 3 right.
export const HOUSES = {
  A: { w: 285, h: 252, art: 0, face: 0, shape: 'gable' }, // tall and pointed
  B: { w: 285, h: 231, art: 5, face: 0, shape: 'twin' }, // broad
  C: { w: 239, h: 252, art: 10, face: 0, shape: 'dome' }, // round roofed
  D: { w: 194, h: 231, art: 3, face: 0, shape: 'tower' }, // narrow
  E: { w: 285, h: 231, art: 1, face: 0, shape: 'pagoda' }, // back to the street
  F: { w: 239, h: 231, art: 6, face: 0, shape: 'mushroom' },
  G: { w: 239, h: 252, art: 2, face: 0, shape: 'ell' }, // turned side-on
  H: { w: 239, h: 252, art: 9, face: 0, shape: 'dome' },
  I: { w: 194, h: 252, art: 4, face: 0, shape: 'tower' },
  J: { w: 194, h: 252, art: 8, face: 0, shape: 'mushroom' },
};

// The neighbourhoods: where each one is, its colours, and the order its houses stand in along a row.
export const HOODS = [
  // name             left top right bottom  colour  houses
  ['THE HIGH EAVES', 0, 0, 20, 13, 0, 'ACAGBDACHBAE'],
  ['BELLFOUNDERS', 20, 0, 36, 13, 4, 'BABDCEBAACDF'],
  ['THE WARDENS', 36, 0, 56, 13, 8, 'CAACHACGABAD'],
  ['TANNERY ROWS', 0, 13, 17, 26, 12, 'GHIJBGHDFGJAE'],
  ['THE OLD MARKET', 17, 13, 39, 26, 16, 'ABCADBACBDEAC'],
  ['LANTERN HILL', 39, 13, 56, 26, 20, 'CCADBCHAGCDBF'],
  ['THE SANDWARD', 0, 26, 24, 40, 24, 'DDFBEIDJAFDBC'],
  ['THE SOUTH GATE', 24, 26, 40, 40, 28, 'BEAFBHAGBDCEA'],
  ['MARROW END', 40, 26, 56, 40, 32, 'FEIJDFGHEDBAC'],
];
