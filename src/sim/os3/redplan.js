// CINDERWELL, the red city. Same sheet as Gloamhold (34 squares across, 26 down). One crooked road comes in through
// the Maw Gate at the bottom, forks at a lopsided square, and the lanes wander off from there into seven neighbourhoods.

// a smooth curve through a few points
const bend = pts => pts.slice(1).reduce((out, to, k) => {
  const a = pts[Math.max(0, k - 1)], b = pts[k], d = pts[Math.min(pts.length - 1, k + 2)];
  for (let n = 1; n <= 4; n++) {
    const t = n / 4;
    out.push([0, 1].map(i => 0.5 * (2 * b[i] + (to[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * to[i] - d[i]) * t * t + (3 * b[i] - a[i] - 3 * to[i] + d[i]) * t * t * t)));
  }
  return out;
}, [pts[0]]);

/** Where the Maw Gate stands, across the road in. */
export const GATE = [17, 25.1];

export const STREETS = [
  [[17, 25.9], [17, 23], [14.4, 21.2], [13.6, 18.2], [16.8, 16.4], [17.2, 13]], // in from the gate
  [[17.2, 13], [20.6, 11.6], [20.8, 8.2], [24.8, 7.4], [25.8, 4], [29.2, 3.6]],
  [[17.2, 13], [13.8, 10.4], [10.2, 11.4], [8.4, 8], [10.2, 4.8], [7.2, 3.2]],
  [[15.2, 13.2], [10.8, 15.2], [7, 13.6], [3.4, 15.6], [2, 18.4]],
  [[19.4, 13.4], [23.2, 14.8], [25.2, 12], [29, 12.8], [31.8, 10]],
].map(bend);

export const LANES = [
  [[17, 23], [20.8, 22.2], [22.8, 18.6], [27, 19.6], [30.2, 16.6], [29, 12.8]],
  [[13.6, 18.2], [9.8, 19.4], [8.4, 22.4], [4.8, 21.2], [3.4, 15.6]],
  [[10.2, 4.8], [13.8, 3.4], [16.6, 6], [20.8, 8.2]],
  [[16.6, 6], [18.6, 2.4], [22.4, 2.4], [25.8, 4]],
  [[8.4, 8], [4.8, 9.4], [3.6, 12.4], [7, 13.6]],
  [[22.8, 18.6], [20.4, 16.2], [23.2, 14.8]],
  [[25.8, 4], [28.8, 7.8], [25.2, 12]],
  // dead ends
  [[10.2, 11.4], [12.6, 8]], [[9.8, 19.4], [11.8, 16.8], [10.6, 16.2]], [[27, 19.6], [27.8, 22.6], [25.8, 23.2]], [[24.8, 7.4], [22.8, 4.8]], [[14.4, 21.2], [11.8, 22.8]],
].map(bend);

export const SQUARES = [
  [15, 11.6, 19, 14.6],
  [16.4, 10.6, 20, 12.8],
];

export const DOORS = [
  ['trial', 27.6, 2, 'BELL TRIAL', 'trial'],
  ['civic', 12.4, 6.2, 'THE CHAPEL', 'chapel'],
  ['civic', 13.8, 12.4, 'TOWN HALL', 'hall'],
  ['shop', 21.2, 12.8, 'TRADER', 'shop'],
  ['civic', 8, 16.2, 'THE TAVERN', 'tavern'],
  ['rest', 5, 6, 'REST HOUSE', 'rest'],
  ['civic', 27, 9.6, 'THE SCHOOL', 'school'],
  ['civic', 22.2, 5.4, 'THE LIBRARY', 'library'],
  ['civic', 25.6, 17.2, 'THE BATHHOUSE', 'bath'],
  ['rest', 19.6, 19.4, 'SOUTH INN', 'rest'],
  ['shop', 11.8, 20.6, 'THE BAKERY', 'shop'],
];

// The neighbourhoods: name, left top right bottom, roof colour, and what gets built there, the commonest letters most:
// p plain, s small, t tall, l long, H horned, B butcher, K bakery, T trader.
export const HOODS = [
  ['THE HORNS', 0, 0, 13, 10, 0, 'HHpHstp'],
  ['HIGH SPIRES', 13, 0, 34, 9, 1, 'ttptHts'],
  ['THE BLACK STALLS', 11, 9, 23, 17, 2, 'BKTpTBls'],
  ['LONG ROW', 23, 9, 34, 17, 0, 'llplsHl'],
  ['ASH LANES', 0, 10, 11, 26, 1, 'sssptsl'],
  ['GATESIDE', 11, 17, 23, 26, 0, 'ppKsHpB'],
  ['THE EMBERS', 23, 17, 34, 26, 2, 'psplpHs'],
];
