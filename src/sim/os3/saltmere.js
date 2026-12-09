// SALTMERE, the water town of the Tidefolk: boardwalks in a great wheel, houses on stilts, and the sea in between.
// Drawn on the same sheet as Gloamhold: squares of 200 paces, 34 across and 26 down.

export const STREETS = [
  [[17, 0.2], [17, 12], [17, 25]],                                                  // the causeway straight through
  [[3, 13], [17, 13], [31, 13]],                                                    // the cross walk
  [[11, 8], [23, 8], [26, 13], [23, 18], [11, 18], [8, 13], [11, 8]],               // the inner wheel
  [[7, 4], [27, 4], [31, 13], [27, 22], [7, 22], [3, 13], [7, 4]],                  // the outer wheel
];
export const LANES = [[[11, 8], [7, 4]], [[23, 8], [27, 4]], [[11, 18], [7, 22]], [[23, 18], [27, 22]]];

// kind, where, what it is called, how it looks
export const DOORS = [
  ['trial', 21, 2.6, 'TIDE TRIAL', 'trial'],
  ['civic', 12.6, 2.6, 'THE NET HOUSE', 'hall'],
  ['civic', 14, 6.6, 'EBB SHRINE', 'chapel'],
  ['shop', 20.4, 6.6, 'SALT TRADER', 'shop'],
  ['rest', 12, 11.5, 'THE HAMMOCKS', 'rest'],
  ['civic', 22, 11.5, 'THE EEL AND OAR', 'tavern'],
  ['civic', 13.4, 16.5, 'THE DRY ROOM', 'library'],
  ['civic', 21, 20.5, 'THE LIGHTHOUSE', 'school'],
];

// the open decks: the middle of the wheel, and a landing in front of every door
export const SQUARES = [[14.4, 11, 19.6, 15], ...DOORS.map(([, i, j]) => [i - 1.4, j + 0.7, i + 1.4, j + 1.6])];

export const PARKS = [
  ['THE REED RAFTS', 4.4, 6, 8.4, 10, [['shellbit', 7], ['parasol', 7]]],
  ['EELGRASS SHALLOWS', 25.6, 6, 29.6, 10, [['wispbone', 7], ['shellbit', 8]]],
  ['KELP GARDEN', 4.4, 16, 8.4, 20, [['parasol', 8], ['drift', 8]]],
  ['THE LOW MARSH', 25.6, 16, 29.6, 20, [['scree', 8], ['knuckleworm', 8]]],
];

// name, left top right bottom, a colour offset, the order houses stand in, the shape they are built
export const HOODS = [
  ['LANTERN DOCKS', 0, 0, 34, 9, 0, 'CCDCICCD', 0],
  ['THE WHEEL', 0, 9, 34, 17, 12, 'CDCCICDC', 2],
  ['THE DEEP END', 0, 17, 34, 26, 24, 'CCICDCCI', 6],
];
