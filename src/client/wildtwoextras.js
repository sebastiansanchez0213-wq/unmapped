// What the rest of the client needs to know about Lodestone and Mossvale: map colours, names on the map, hints,
// planet pictures, cards and songs.

const bars = (...b) => b.join(' | ');
const sec = (name, prog, lead, more = {}) => ({ name, prog, lead, ...more });

const RING = bars('E5:8 B5:8', 'D5:4 G5:4 A5:8', 'C5:8 E5:8', 'B4:12 r:4', 'E5:4 F#5:4 G5:4 B5:4', 'A5:8 D5:8', 'C5:4 E5:4 A5:4 G5:4', 'F#5:12 r:4');
const DAMP = bars('D5:6 F5:2 A5:8', 'G5:4 E5:4 C5:8', 'F5:6 A5:2 C6:8', 'A#5:4 G5:4 D5:8', 'D5:4 E5:4 F5:4 G5:4', 'A5:12 r:4', 'G5:4 F5:4 E5:4 C5:4', 'D5:12 r:4');

export const LODESTONE = {
  tone: [[126, 133, 146], [40, 44, 58]],
  places: [['BEACON', 8000, 5500], ['WEST LAKE', 3170, 7170], ['EAST LAKE', 13000, 7500], ['NORTH LAKE', 8000, 1920], ['METAL WOODS', 4830, 4170], ['REED FLATS', 2830, 8830], ['FLOWER BEDS', 13000, 9170], ['SHARD BARRENS', 11330, 5500]],
  hints: [
    [['BROKEN BEACON'], 'GO NORTH FROM THE SHIP TO THE BROKEN STUMP, AND PRESS E.'],
    [['PICK UP THE MAGNET'], 'THE MAGNET LIES NORTH-WEST OF THE SHIP. PRESS E TO TAKE IT.'],
    [['DIG UP'], 'STAND BY A BURIED PIECE AND PRESS E, THEN STAY CLOSE. FOR THE LAKES, USE THE POST ON THE BANK.'],
    [['REBUILD'], 'CARRY THE PIECES BACK: PRESS E AT THE BEACON.'],
  ],
  ball: {
    style: [[150, 158, 174, 255], [44, 48, 64, 255], 'MIND THE SHINE'],
    ground: ({ fill, fbm, c }) => fill((x, y) => { const n = fbm(x, y, 6); return (x + y * 3 + (n * 40 | 0)) % 17 < 2 ? c(226, 232, 244) : n > 0.56 ? c(142, 150, 166) : n < 0.42 ? c(92, 99, 116) : c(118, 126, 142); }),
  },
  card: {
    back: [52, 58, 74], ink: [222, 230, 244], about: 'EVERYTHING SHINES',
    art(box, ground) { ground(box, [126, 133, 146]); box(7, 1, 2, 12, [220, 228, 244]); box(8, 3, 2, 10, [62, 68, 84]); box(5, 12, 7, 2, [62, 68, 84]); for (const [x, y] of [[1, 6], [12, 8], [3, 11]]) { box(x, y, 3, 2, [196, 204, 220]); box(x + 1, y + 2, 1, 3, [62, 68, 84]); } },
  },
  menu: [[150, 158, 174], [44, 48, 64], [232, 118, 46]],
  songs: { lodestone: 'Every Leaf a Bell' },
  pieces: {
    lodestone: { title: 'Every Leaf a Bell', bpm: 84, hall: 0.65, loud: 0.11, feel: 1.1, voices: { lead: 'glassharm', pad: 'strings', bass: 'contra', arp: 'pizz', counter: 'cello' }, mix: { pad: 0.32 },
      sections: [sec('a', 'Em G C B7 Em D Am B7', RING, { bass: 'long', arp: 'broken:2:0' })] },
  },
};

export const MOSSVALE = {
  tone: [[76, 108, 48], [28, 44, 24]],
  places: [['GREAT TREE', 8000, 4830], ['POWDER BEDS', 12670, 5670], ['MOSSWOOD', 4170, 3000], ['THE SOAK', 3330, 8170], ['GLOWCAP HOLLOWS', 13170, 5000], ['SUN MEADOW', 10500, 8670]],
  hints: [
    [['CURING POWDER'], 'THE POWDER BEDS ARE IN THE GLOWCAP HOLLOWS, NORTH-EAST OF THE SHIP. PRESS E.'],
    [['RING YOUR SHIP'], 'PRESS E AT EACH OF THE SIX PALE MARKS ROUND THE SHIP.'],
    [['GREAT TREE'], 'FILL THE POUCH AT THE POWDER BEDS, THEN POUR (E) ON THE FOUR ROOTS OF THE TREE, NORTH.'],
    [['GLOW BERRIES'], 'THEY HANG LOW ROUND THE FOOT OF THE TREE. PRESS E.'],
  ],
  ball: {
    style: [[108, 140, 58, 255], [30, 48, 26, 255], 'SOFT UNDERFOOT'],
    ground: ({ fill, fbm, c }) => fill((x, y) => { const n = fbm(x, y, 8), m = fbm(x + 40, y, 3); return n > 0.6 ? (m > 0.5 ? c(128, 160, 62) : c(108, 140, 52)) : n > 0.42 ? c(76, 108, 44) : (x + y) % 5 === 0 ? c(40, 62, 32) : c(52, 80, 36); }),
  },
  card: {
    back: [38, 56, 30], ink: [214, 240, 180], about: 'IT GREW OVER THE MAP',
    art(box, ground) { ground(box, [66, 96, 42]); box(7, 8, 3, 6, [92, 72, 46]); box(3, 3, 11, 6, [108, 140, 58]); box(5, 2, 7, 2, [140, 170, 70]); for (const x of [4, 7, 12]) box(x, 9, 1, 3, [124, 154, 72]); box(2, 12, 3, 2, [168, 240, 176]); box(13, 11, 2, 2, [240, 216, 112]); },
  },
  menu: [[108, 140, 58], [30, 48, 26], [240, 216, 112]],
  songs: { mossvale: 'Moss on the Moss' },
  pieces: {
    mossvale: { title: 'Moss on the Moss', bpm: 76, swing: 0.12, hall: 0.55, loud: 0.11, feel: 1.3, voices: { lead: 'ocarina', pad: 'strings', bass: 'contra', arp: 'pizz', counter: 'oboe' }, mix: { pad: 0.34 },
      sections: [sec('a', 'Dm C F Gm Dm Am C Dm', DAMP, { bass: 'oom', arp: 'broken:4:12' })] },
  },
};
