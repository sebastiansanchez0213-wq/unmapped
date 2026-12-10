// TEALMERE, the water town of the Tidefolk: boardwalks in a great wheel, houses on stilts, and the sea in between.
// Drawn on the same sheet as Gloamhold: squares of 200 paces, 34 across and 26 down.

const path = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n).map(v => Math.round(v * 100) / 100));
/** A lopsided ring round the middle, bulging in and out. */
const ring = (rx, ry, lobes, turn, depth, n) => path(n, t => {
  const a = t * Math.PI * 2, r = 1 + depth * Math.sin(a * lobes + turn) + depth * 0.45 * Math.sin(a * (lobes + 2) + turn * 2);
  return [17 + Math.cos(a) * rx * r, 13 + Math.sin(a) * ry * r];
});

export const STREETS = [
  path(18, t => [17 + Math.sin((t * 25 - 13) / 2.6) * 2.6, 0.4 + t * 24.8]),   // the long snake, north to south
  path(24, t => [2 + t * 30, 13 + Math.sin((t * 30 - 15) / 3) * 2.4]),         // and the one that crosses it
  ring(6.4, 4.8, 3, 0.7, 0.2, 22),
  ring(12.6, 9.8, 4, 2.2, 0.13, 40),
];
export const LANES = [
  path(7, t => [11 - t * 6 + Math.sin(t * 5) * 1.4, 9 - t * 6]),
  path(7, t => [23 + t * 5, 8.6 - t * 5 + Math.sin(t * 6) * 1.5]),
  path(7, t => [11 - t * 5 - Math.sin(t * 5) * 1.2, 17.4 + t * 5.4]),
  path(7, t => [23 + t * 6, 17 + t * 4.4 - Math.sin(t * 6) * 1.5]),
];
/** Narrow crooked alleys cut every which way between the houses. */
const part = v => v - Math.floor(v);
export const ALLEYS = Array.from({ length: 24 }, (_, k) => {
  const s = n => part(Math.abs(Math.sin(k * 91.7 + n * 37.3) * 43758.5));
  const i = 3 + s(1) * 28, j = 2 + s(2) * 22, a = s(3) * 6.28, long = 1.8 + s(4) * 2.4;
  return path(6, t => [i + Math.cos(a) * t * long + Math.sin(t * 7 + k) * 0.35, j + Math.sin(a) * t * long + Math.cos(t * 6 + k) * 0.35]);
});
/** Houses and shops that stand by themselves: where, and how much water is left round each. */
export const LONE = [[13.6, 14.6, 1.25], [20.4, 15.3, 1.4], [21.7, 13.1, 1], [14.7, 9.7, 1.1], [19.3, 9.3, 1], [18.7, 17.2, 1.1], [6, 7, 1.4], [28, 19, 1.5], [8, 19.5, 1.3], [26.5, 6.5, 1.3]];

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
export const SQUARES = [[16.1, 12.4, 18, 13.8], ...DOORS.map(([, i, j]) => [i - 0.75, j + 0.8, i + 0.75, j + 1.3])]; // kept clear of houses: open water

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
