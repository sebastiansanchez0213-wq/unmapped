// What the rest of the client needs to know about Veldt: its map colours, hints, planet picture, card and songs.
// One tune, three ways: woven whole in the daytime, with half its notes pulled out at night, and cut up in the fight.

const bars = (...b) => b.join(' | ');
const sec = (name, prog, lead, more = {}) => ({ name, prog, lead, ...more });

const WEAVE_A = bars('A4:2 C5:2 E5:2 D5:2 C5:2 E5:2', 'D5:4 B4:2 G4:4 B4:2', 'D5:2 F#5:2 A5:2 G5:2 F#5:2 D5:2', 'E5:6 C5:4 r:2', 'G5:2 E5:2 G5:2 C6:4 B5:2', 'A5:2 G5:2 D5:2 B4:4 D5:2', 'F5:2 A5:2 C6:2 B5:2 A5:2 F5:2', 'E5:4 D5:2 B4:4 r:2');
const WEAVE_B = bars('A5:4 C6:2 A5:4 F5:2', 'G5:4 E5:2 G5:6', 'F5:4 A5:2 D6:4 C6:2', 'B5:2 A5:2 G5:2 E5:6', 'A5:4 C6:2 E6:4 D6:2', 'D6:2 B5:2 G5:2 B5:4 D6:2', 'C6:4 G5:2 E5:4 G5:2', 'G#5:4 B5:2 E5:4 r:2');
const WEAVE_C = bars('A4:2 C5:2 E5:2 D5:2 C5:2 E5:2', 'D5:4 B4:2 G4:4 B4:2', 'D5:2 F#5:2 A5:2 G5:2 F#5:2 D5:2', 'E5:4 G5:2 A5:6', 'G5:2 E5:2 G5:2 C6:4 B5:2', 'A5:2 G5:2 D5:2 B4:4 D5:2', 'C5:4 E5:2 G#4:4 B4:2', 'A4:10 r:2');
const BARE_A = bars('A4:2 r:2 E5:2 r:2 C5:4', 'D5:6 r:6', 'D5:2 r:2 A5:4 r:4', 'E5:6 r:6', 'G5:2 r:4 C6:6', 'r:4 D5:2 B4:6', 'F5:2 r:4 B5:4 r:2', 'E5:6 r:6');
const BARE_B = bars('A4:6 C5:6', 'B4:6 r:6', 'F4:6 A4:6', 'G#4:8 r:4');
const SNIP_A = bars('A5:3 E5:3 A5:2 G#5:2', 'A5:3 C6:3 B5:2 A5:2', 'F5:3 A5:3 C6:2 A5:2', 'G#5:3 E5:3 r:4', 'A5:3 E5:3 A5:2 B5:2', 'D6:3 C6:3 A5:2 F5:2', 'F5:2 A5:2 C6:2 D6:2 F6:2', 'E6:6 r:4');
const SNIP_B = bars('E5:1 r:2 E5:1 r:2 F5:1 r:3', 'r:3 F5:1 r:2 D5:1 r:3', 'E5:1 r:2 A5:1 r:2 G#5:1 r:3', 'r:6 B4:2 E5:2');
const SNIP_C = bars('G5:4 E5:2 C6:4', 'B5:4 G5:2 D5:4', 'F5:4 A5:2 D6:4', 'C6:4 B5:2 A5:4', 'A5:4 C6:2 F6:4', 'D6:4 B5:2 G5:4', 'G#5:4 B5:2 E6:4', 'A5:8 r:2');

export const VELDT = {
  places: [['GATE QUARTER', 5000, 6700], ['WOOL QUARTER', 5500, 3000], ['DYE WORKS', 7700, 5700], ['LOOM QUARTER', 10300, 5700]], // names on the M map
  tone: [[185, 131, 80], [140, 138, 68]],
  hints: [
    [['ELDER BY THE GATE'], 'FOLLOW THE GOLD STRING FROM YOUR ROCKET. THE ELDER HAS BIG CURLED HORNS.'],
    [['COLOURED GOATS'], 'GOATS RUN AWAY FROM YOU. GET BEHIND ONE AND WALK IT TO THE PEN.'],
    [['CLOTHS AT THE VATS'], 'DIP ONLY WHILE A VAT IS BRIGHT. RED AND YELLOW GIVE ORANGE.'],
    [['BARE ROOFS'], 'CLIMB THE LADDER. LOOK AT THE BRIGHT PART AND CARRY THE PATTERN ON.'],
    [['GOLD THREAD'], 'STAY CLOSE BEHIND ITS END. IT GOES IN AT DOORS, UP STAIRS, OVER PLANKS.'],
    [['WATCH-TOWER'], 'CLIMB IT, THEN LOOK ROUND WITH THE ARROWS. ONE ROOF BREATHES.'],
    [['BELL HOUSE'], 'PULL WITH E WHEN THE KNOT IS LOW AND GOLD. FOUR GOOD PULLS.'],
    [['UNPICKER'], 'IT PUTS A LEG IN A HOLE. RUN THE SHUTTLE ALONG THAT HOLE TO TIE IT.'],
  ],
  ball: {
    style: [[185, 131, 80, 255], [140, 138, 68, 255], 'THE TOWN THAT WEAVES'],
    ground: ({ fill, fbm, c }) => fill((x, y) => {
      const sx = Math.floor(x / 2) * 2, sy = Math.floor(y / 2) * 2, m = fbm(sx + 9, sy, 7), n = fbm(sx, sy + 40, 5), band = ((y % 26) + 26) % 26, z = Math.abs((x % 8) - 4);
      if (band < 7 && y > 8) return band === 0 || band === 6 ? c(122, 40, 50) : band - 1 === z || band - 1 === 4 - z ? c(244, 214, 140) : c(176, 58, 56); // it is woven, all the way round
      return m > 0.58 ? c(96, 128, 74) : n > 0.6 ? c(216, 178, 98) : n > 0.44 ? c(188, 146, 78) : c(156, 134, 66);
    }),
  },
  card: {
    back: [104, 44, 48], ink: [255, 232, 180], about: 'EVERY ROOF REMEMBERS SOMEBODY',
    art(box, ground) {
      ground(box, [168, 150, 76]); for (const [x, y, w] of [[0, 1, 4], [11, 0, 5], [0, 12, 3], [13, 11, 3]]) box(x, y, w, 2, [196, 178, 98]);
      box(6, 0, 4, 1, [122, 44, 48]); box(5, 1, 6, 1, [168, 70, 58]); box(4, 2, 8, 1, [168, 70, 58]); box(3, 3, 10, 3, [226, 184, 104]); for (const x of [3, 6, 9, 12]) { box(x, 4, 1, 1, [168, 40, 60]); if (x < 12) { box(x + 1, 3, 1, 1, [47, 106, 108]); box(x + 1, 5, 1, 1, [47, 106, 108]); } } box(2, 6, 12, 1, [150, 58, 52]); box(1, 7, 14, 1, [104, 40, 44]); // the roof, and what it remembers
      box(3, 8, 10, 6, [196, 146, 92]); box(3, 8, 10, 1, [140, 98, 66]); box(4, 10, 2, 2, [255, 214, 116]); box(10, 10, 2, 2, [255, 214, 116]); box(7, 10, 2, 4, [47, 124, 122]); box(8, 11, 1, 3, [255, 178, 84]);
      for (const [x, y] of [[0, 15], [1, 14], [2, 14], [3, 15], [4, 15], [5, 14], [6, 14], [7, 15], [8, 14], [9, 15], [10, 15], [11, 14], [12, 14], [13, 15], [14, 14], [15, 13]]) box(x, y, 1, 1, [255, 204, 70]); // and somebody's gold string
    },
  },
  menu: [[185, 131, 80], [140, 138, 68], [255, 220, 130]],
  songs: { veldt: 'Over One, Under One', veldt_night: 'Somebody Is Pulling the Threads', veldt_boss: 'The Unpicker' },
  pieces: {
    veldt: {
      title: 'Over One, Under One', bpm: 104, steps: 12, hall: 0.3, loud: 0.13, feel: 1.1, voices: { lead: 'accordion', pad: 'strings', bass: 'contra', arp: 'harp', counter: 'oboe' },
      drums: { loom: { wood: 'x..o..x.o...', brush: 'o.o.o.o.o.o.' }, street: { bongo: 'x.....x...o.', wood: '..o..o..o..o', shaker: 'o.oo.oo.oo.o' } }, mix: { pad: 0.32 },
      sections: [
        sec('a', 'Am G D Am C G F Em', WEAVE_A, { v: { lead: 'pizz' }, bass: 'root', arp: 'broken:2:0', drums: 'loom' }),
        sec('a2', 'Am G D Am C G F Em', WEAVE_A, { bass: 'oom', arp: 'broken:2:0', drums: 'street' }),
        sec('b', 'F C Dm Am F G C E', WEAVE_B, { v: { lead: 'violin' }, bass: 'oom', arp: 'roll:2:0', drums: 'street', vol: 1.04 }),
        sec('c', 'Am G D Am C G E Am', WEAVE_C, { double: { voice: 'ocarina', shift: 12, gain: 0.34 }, bass: 'oom', arp: 'broken:2:0', drums: 'street' }),
      ],
    },
    veldt_night: {
      title: 'Somebody Is Pulling the Threads', bpm: 66, steps: 12, hall: 0.6, loud: 0.11, feel: 1.5, voices: { lead: 'box', pad: 'drone', bass: 'contra', arp: 'vibes', counter: 'cello' },
      drums: { drip: { tick: 'x.....o.....', heart: 'x..o........' }, step: { tick: 'x..o..x..o..', heart: 'x..o........', drip: '........o...' } }, mix: { pad: 0.4 },
      sections: [
        sec('a', 'Am G D Am C G F Em', BARE_A, { bass: 'long', arp: 'broken:6:0', drums: 'drip' }),
        sec('b', 'Am Em F E', BARE_B, { v: { lead: 'cello' }, bass: 'root', arp: 'roll:2:12', drums: 'step' }),
        sec('a2', 'Am G D Am C G F Em', BARE_A, { v: { lead: 'ocarina' }, bass: 'long', arp: 'broken:4:0', drums: 'step' }),
      ],
    },
    veldt_boss: {
      title: 'The Unpicker', bpm: 136, steps: 10, hall: 0.32, loud: 0.14, voices: { lead: 'violin', pad: 'strings', bass: 'contra', arp: 'pizz', counter: 'horn' },
      drums: { snip: { taiko: 'x.....x...', tick: 'x..x..x.x.', wood: '...x....o.' }, wait: { tick: 'x..x......', heart: 'x..o......' }, whole: { taiko: 'x...x.x...', bongo: 'x..x..x.x.', shaker: 'oooooooooo' } }, mix: { pad: 0.5 },
      sections: [
        sec('a', 'Am Am F E Am Dm F E', SNIP_A, { pad: 'stab', stab: [0, 3, 6], bass: 'pulse', arp: 'broken:2:0', drums: 'snip' }),
        sec('b', 'Am Bb Am E', SNIP_B, { v: { lead: 'pizz' }, bass: 'root', drums: 'wait' }),
        sec('a2', 'Am Am F E Am Dm F E', SNIP_A, { double: { voice: 'horn', shift: -12, gain: 0.5 }, pad: 'stab', stab: [0, 3, 6], bass: 'gallop', arp: 'broken:2:0', drums: 'snip', vol: 1.05 }),
        sec('c', 'C G Dm Am F G E Am', SNIP_C, { v: { lead: 'horn' }, double: { voice: 'violin', shift: 12, gain: 0.5 }, bass: 'pulse', arp: 'broken:2:0', drums: 'whole', vol: 1.08, hit: 'gong' }), // the town's own tune, holding
      ],
    },
  },
};
