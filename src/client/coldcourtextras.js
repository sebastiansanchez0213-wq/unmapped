// What the rest of the client needs to know about Coldcourt: its map colours, names on the map, hints, planet picture,
// card and songs. One small tune runs through all three pieces, the march the staff all walk to because the front one
// does: whole and proud of itself outside, on tiptoe in the halls, and in the fight it is what comes tumbling out of the King.

const bars = (...b) => b.join(' | ');
const sec = (name, prog, lead, more = {}) => ({ name, prog, lead, ...more });

const MARCH = ['D5:2 G5:2 r:2 G5:2 A5:2 B5:4 r:2', 'A5:2 F#5:2 r:2 F#5:2 A5:4 D5:4', 'E5:2 G5:2 r:2 G5:2 B5:2 E6:4 r:2', 'D6:2 B5:2 r:2 B5:2 F#5:6 r:2', 'C6:2 B5:2 A5:2 G5:2 E5:4 G5:4', 'D5:2 G5:2 B5:2 D6:2 B5:6 r:2'];
const MARCH_A = bars(...MARCH, 'C6:2 C6:2 r:2 B5:2 A5:4 E5:4', 'F#5:2 A5:2 D6:4 r:4 D5:2 D5:2');
const MARCH_B = bars('B5:6 G5:2 E5:4 G5:4', 'A5:4 G5:4 E5:8', 'D5:4 G5:4 B5:4 D6:4', 'C6:2 B5:2 A5:8 r:4', 'B5:6 C6:2 D6:4 E6:4', 'E6:4 C6:4 G5:8', 'A5:4 C6:4 E6:4 D6:2 C6:2', 'B5:4 A5:8 r:4');
const MARCH_C = bars(...MARCH, 'C6:2 C6:2 r:2 B5:2 A5:2 G#5:2 G5:2 F#5:2', 'G5:4 r:4 D5:2 r:2 G5:4'); // somebody slips
const HALL_A = bars('B4:2 E5:2 r:2 F#5:2 G5:4', 'F#5:2 D#5:2 r:2 B4:2 D#5:4', 'E5:2 G5:2 r:2 A5:2 B5:4', 'C6:4 A5:2 E5:4 r:2', 'G5:2 E5:2 C5:4 E5:4', 'D5:2 G5:2 B5:4 r:4', 'A5:2 C6:2 B5:2 A5:2 F#5:4', 'D#5:8 r:4');
const HALL_B = bars('C5:6 E5:6', 'B4:8 r:4', 'A4:4 C5:4 F5:4', 'D#5:6 F#5:2 r:4');
const KING_A = bars('E5:2 r:1 E5:1 G5:2 F#5:2 E5:4 B4:4', 'G5:2 r:1 G5:1 C6:2 B5:2 G5:4 E5:4', 'A5:2 r:1 A5:1 C6:2 B5:2 A5:4 E5:4', 'F#5:4 D#5:4 B4:8', 'B5:2 r:1 B5:1 E6:2 D6:2 B5:4 G5:4', 'D6:6 B5:2 G5:4 D5:4', 'C6:4 A5:4 F5:4 A5:4', 'B5:6 A5:2 F#5:4 D#5:4');
const KING_B = bars('E5:8 r:8', 'G5:4 F#5:4 E5:8', 'F5:8 r:8', 'A5:4 G5:4 F5:8', 'A5:8 r:8', 'C6:4 B5:4 A5:8', 'B5:8 A5:8', 'F#5:8 D#5:8');
const KING_C = bars(MARCH[0], MARCH[1], MARCH[2], 'E6:4 C6:4 G5:8', 'D6:4 B5:4 G5:4 D5:4', 'A5:4 F#5:4 D5:8', 'E5:4 G5:4 C6:8', 'B5:8 D#5:4 F#5:4');

export const COLDCOURT = {
  tone: [[150, 178, 226], [96, 78, 168]],
  places: [['VILLAGE', 7150, 8110], ['GATE', 7800, 6740], ['KITCHENS', 5420, 5600], ['LAUNDRY', 10100, 5200], ['PORTRAITS', 5430, 4230], ['THRONE HALL', 7800, 2700], ['DARK WOOD', 2310, 2310], ['GLACIER', 14190, 2310], ['HOT SPRINGS', 14410, 6270], ['BLACK LAKE', 13000, 10230]],
  hints: [
    [['CASTLE GATE'], 'WALK TO AND FRO ON THE MAT. THEN PRESS E AT THE RED TICKET BOX, AND WAIT.'],
    [['SOUP'], 'TURN AND STOP GENTLY, OR IT SLOPS OUT. THEY WILL NOT LOOK WHERE THEY GO: YOU MUST.'],
    [['SOCKS'], 'STAY OFF THE SIDE IT LEANS TO. CUT IT WHEN IT HAS BURST OPEN.'],
    [['TUB'], 'THE TUB STOPS ONLY AGAINST SOMETHING. PLAN BACKWARDS FROM THE GOLD CORNERS.'],
    [['PORTRAITS'], 'MOVE WHILE THEIR EYES ARE SHUT. THE LAST ONES NEVER BLINK: USE THE MIRROR.'],
    [['BELL STAIRS'], 'COUNT THE FOOTPRINTS ON THE PAN. WHISTLE UP ONLY AS MANY AS THAT.'],
    [['OWN SUIT'], 'IT IS THE ONE IN THE PAINTING: RED PLUME, FIVE POINTS, A MOON.'],
    [['STOVE'], 'SET THE FLAPS BEFORE YOU LET THE SPARK OUT. SHOO THE SMALLEST ONE OFF THEM.'],
    [['FACE THE KING'], 'YOU CANNOT HIT HIM. MAKE HIM FALL OVER, THEN PRESS E AT THE OPEN PLATE.'],
  ],
  ball: {
    style: [[150, 178, 226, 255], [96, 78, 168, 255], 'WIPE YOUR FEET'],
    ground: ({ fill, fbm, c }) => fill((x, y) => {
      const sx = Math.floor(x / 2) * 2, sy = Math.floor(y / 2) * 2, m = fbm(sx + 5, sy, 8), n = fbm(sx, sy + 30, 5), u = x - 50, v = y - 38;
      if (Math.abs(u) < 17 && Math.abs(v) < 13) { // the castle: roofs, a yard, four towers, lit windows
        const tower = Math.abs(u) > 12 && Math.abs(v) > 8; if (tower) return Math.abs(u) > 15 || Math.abs(v) > 11 ? c(84, 74, 150) : c(236, 244, 255);
        if (Math.abs(u) < 5 && Math.abs(v - 1) < 5) return c(126, 178, 224); if (v === 12) return u % 3 === 0 ? c(255, 196, 96) : c(120, 132, 204); return y % 3 === 0 ? c(78, 62, 140) : (sx + sy) % 8 < 3 ? c(214, 228, 250) : c(104, 84, 172);
      }
      if (Math.abs(u) < 21 && Math.abs(v) < 17) return c(118, 172, 222);
      if (Math.abs(u + 2) < 14 && v > 20 && v < 31 && ((x >> 1) * 13 + (y >> 1) * 29 + (x >> 1) * (y >> 1)) % 7 < 2) return (x + y) % 2 ? c(206, 72, 84) : c(255, 200, 100); // the village
      return m > 0.58 ? (n > 0.5 ? c(116, 92, 178) : c(98, 78, 160)) : m < 0.38 ? ((x + y * 2) % 5 < 2 ? c(38, 96, 104) : c(56, 126, 128)) : n > 0.56 ? c(212, 226, 250) : n < 0.44 ? c(142, 160, 216) : c(172, 192, 234);
    }),
  },
  card: {
    back: [58, 48, 116], ink: [206, 226, 255], about: 'NOBODY HAS EVER SEEN HIM EAT',
    art(box, ground) {
      ground(box, [130, 150, 214]); for (const [x, y, w] of [[0, 1, 4], [11, 2, 5], [0, 12, 3], [13, 11, 3]]) box(x, y, w, 2, [212, 228, 252]);
      box(3, 5, 10, 8, [74, 72, 140]); box(4, 6, 8, 6, [132, 152, 224]); box(4, 6, 8, 1, [184, 204, 248]); box(3, 4, 10, 1, [240, 190, 72]); for (const x of [3, 6, 9, 12]) box(x, 2, 1, 2, [240, 190, 72]); // the helmet and its crown
      box(5, 8, 6, 2, [26, 18, 56]); for (const x of [5, 7, 9]) box(x, 8, 1, 1, [255, 244, 192]); box(6, 9, 1, 1, [255, 244, 192]); box(10, 9, 1, 1, [255, 244, 192]); // too many eyes
      box(8, 0, 1, 3, [255, 216, 96]); box(5, 13, 2, 2, [206, 72, 84]); box(9, 13, 2, 2, [92, 140, 208]); box(5, 14, 2, 1, [240, 236, 252]); box(9, 14, 2, 1, [240, 236, 252]);
    },
  },
  menu: [[150, 178, 226], [96, 78, 168], [224, 88, 92]],
  songs: { coldcourt: 'Wipe Your Feet', coldcourt_halls: 'His Spare Socks', coldcourt_king: 'Four Hundred Pairs of Hands' },
  pieces: {
    coldcourt: {
      title: 'Wipe Your Feet', bpm: 108, swing: 0.1, hall: 0.35, loud: 0.12, feel: 1.1, voices: { lead: 'ocarina', pad: 'strings', bass: 'contra', arp: 'pizz', counter: 'cello' },
      drums: { small: { wood: 'x...x...x...x.x.', tamb: '....o.......o...' }, busy: { wood: 'x.o.x.o.x.o.x.oo', tamb: '....x.......x...', triangle: 'o...............' } }, mix: { pad: 0.36 },
      sections: [
        sec('a', 'G D/F# Em Bm C G/B Am D', MARCH_A, { bass: 'oom', arp: 'broken:2:0', drums: 'small' }),
        sec('b', 'Em C G D Em C Am D', MARCH_B, { v: { lead: 'oboe' }, bass: 'walk', arp: 'up:2:0', drums: 'busy' }),
        sec('a2', 'G D/F# Em Bm C G/B D G', MARCH_C, { double: { voice: 'glassharm', shift: 12, gain: 0.3 }, bass: 'oom', arp: 'broken:2:0', drums: 'busy', vol: 1.05 }),
      ],
    },
    coldcourt_halls: {
      title: 'His Spare Socks', bpm: 92, steps: 12, hall: 0.6, loud: 0.11, feel: 1.3, voices: { lead: 'pizz', pad: 'strings', bass: 'contra', arp: 'glassharm', counter: 'oboe' },
      drums: { toes: { tick: 'x...o...o...', brush: 'o.....o.....' }, drip: { drip: '....o.....x.', tick: 'x...........' } }, mix: { pad: 0.34 },
      sections: [
        sec('a', 'Em B7 Em Am C G Am B7', HALL_A, { bass: 'oom', drums: 'toes' }),
        sec('b', 'Am Em F B7', HALL_B, { v: { lead: 'cello' }, bass: 'long', arp: 'roll:2:12', drums: 'drip' }),
        sec('a2', 'Em B7 Em Am C G Am B7', HALL_A, { v: { lead: 'oboe' }, double: { voice: 'pizz', shift: 0, gain: 0.5 }, bass: 'oom', arp: 'broken:4:12', drums: 'toes' }),
      ],
    },
    coldcourt_king: {
      title: 'Four Hundred Pairs of Hands', bpm: 134, hall: 0.4, loud: 0.14, voices: { lead: 'organ', pad: 'strings', bass: 'contra', arp: 'pizz', counter: 'cello' },
      drums: { stamp: { taiko: 'x.....x.x.......', tamb: '....o.......o...' }, heavy: { taiko: 'x.......x.......', boom: 'x...............', tick: 'o.o.o.o.o.o.o.o.' }, out: { taiko: 'x...x...x...x.x.', tamb: '..x...x...x...x.', wood: 'x.o.x.o.x.o.x.oo' } }, mix: { pad: 0.46 },
      sections: [
        sec('a', 'Em C Am B7 Em G F B7', KING_A, { pad: 'stab', stab: [0, 6, 8], bass: 'gallop', arp: 'broken:2:0', drums: 'stamp' }),
        sec('b', 'Em Em F F Am Am B7 B7', KING_B, { v: { lead: 'cello' }, double: { voice: 'organ', shift: -12, gain: 0.5 }, bass: 'pulse', arp: 'up:2:0', drums: 'heavy' }), // the boots
        sec('c', 'G D Em C G D C B7', KING_C, { v: { lead: 'ocarina' }, double: { voice: 'violin', shift: 0, gain: 0.6 }, bass: 'oom', arp: 'broken:2:0', drums: 'out', vol: 1.08 }), // and out they come
      ],
    },
  },
};
