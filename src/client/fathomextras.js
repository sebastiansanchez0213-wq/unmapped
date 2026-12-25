// What the rest of the client needs to know about Fathom: its map colours, hints, planet picture, card and songs.
// One tune runs through all three pieces: the way home. The town hums it, the light sings it back a little wrong,
// and in the fight it is taken back.

const bars = (...b) => b.join(' | ');
const sec = (name, prog, lead, more = {}) => ({ name, prog, lead, ...more });

const HOME_A = bars('D5:4 B4:2 G4:4 A4:2', 'A4:6 F#4:2 D4:4', 'G4:4 B4:2 E5:4 D5:2', 'E5:6 C5:6', 'D5:4 B4:2 G5:4 F#5:2', 'D5:6 F#5:6', 'E5:4 G5:2 E5:4 C5:2', 'D5:10 r:2');
const HOME_B = bars('B5:4 A5:2 G5:4 E5:2', 'F#5:6 D5:6', 'E5:4 F#5:2 G5:4 E5:2', 'D5:12', 'C5:4 D5:2 E5:4 A5:2', 'G5:4 E5:2 C#5:6', 'A5:4 F#5:2 D5:6', 'C5:6 A4:6');
const HOME_C = bars('D5:4 B4:2 G4:4 A4:2', 'A4:6 F#4:2 D4:4', 'G4:4 B4:2 E5:4 D5:2', 'E5:6 G5:6', 'D5:4 B4:2 G4:6', 'C5:4 B4:2 A4:6', 'F#4:4 A4:2 D5:6', 'G4:10 r:2');
const FAR_A = bars('D5:6 B4:2 G4:8', 'A4:4 G4:4 E4:8', 'C5:6 E5:2 A4:8', 'B4:8 D#5:4 r:4', 'D5:6 B4:2 G5:8', 'G5:4 Eb5:4 C5:8', 'D5:6 B4:2 G4:8', 'F#4:8 r:8');
const FAR_B = bars('E5:12 C5:4', 'B4:12 r:4', 'A4:6 C5:2 F5:8', 'D#5:10 r:6');
const BITE_A = bars('E4:2 G4:2 B4:2 E5:4 D5:2 B4:4', 'G5:4 F#5:2 E5:4 B4:2 r:4', 'C5:2 E5:2 G5:2 C6:4 B5:2 G5:4', 'F#5:4 D#5:4 B4:6 r:2', 'E5:2 G5:2 B5:2 E6:4 D6:2 B5:4', 'D6:4 B5:2 G5:4 D5:4 r:2', 'C6:3 A5:3 F#5:2 C5:3 A4:3 r:2', 'B4:4 D#5:4 F#5:4 A5:4');
const BITE_B = bars('B4:12 r:4', 'C5:12 r:4', 'B4:4 E5:12', 'F5:12 r:4');
const BITE_C = bars('D5:6 B4:2 G4:4 A4:4', 'A4:8 F#4:4 D4:4', 'G4:6 B4:2 E5:4 D5:4', 'C5:8 E5:8', 'D5:6 B4:2 G5:4 F#5:4', 'D5:8 F#5:8', 'E5:6 G5:2 E5:4 C5:4', 'D#5:8 F#5:4 r:4');

export const FATHOM = {
  tone: [[18, 58, 134], [52, 60, 172]],
  places: [['LULL', 5200, 5500], ['KELP FOREST', 5700, 1500], ['LONG BONES', 2300, 7600], ['NET LOFT', 7830, 3560], ['CHIMNEYS', 6000, 9300], ['TRENCH', 9800, 3000], ['PALE PLAIN', 12600, 4300], ['THE LIGHT', 14960, 5300]],
  hints: [
    [['OLLO'], 'SWIM PAST HIM, HANG IN HIS WAY, AND KEEP YOUR SHADOW ON HIM A MOMENT.'],
    [['CURRENTS'], 'E TURNS A BIG SHELL AND MOVES THE WATER. SWIM INTO A CURRENT TO RIDE IT.'],
    [['PICKING SONG'], 'E AT THE CHOIR HEARS IT AGAIN. WATCH WHO RISES. EACH BELL HAS ITS SINGER\'S COLOUR.'],
    [['GLIM'], 'NO KICKING. STAY NEAR HER. IF THE BUDS SHUT, WAIT A MOMENT.'],
    [['CHIMNEYS'], 'HANG OVER A CHIMNEY TILL IT BLOWS, THEN SWIM TO THE NEXT LEDGE WHILE YOU ARE UP.'],
    [['LAMP-EATER'], 'WHEN IT BREATHES IN, SWIM AWAY. CUT IT WHILE ITS BELLY SHINES.'], [['DARK LAMPS', 'HALL OF NAMES'], 'A CHILD HAS THE MOTHER\'S SHAPE AND THE FATHER\'S PATTERN. THE SHELLS ARE UPSTAIRS.'],
    [['PALE PLAIN', 'SHADE'], 'WAIT BEHIND THE BIG BONES. SWIM ON WHEN THE LIGHT HAS JUST GONE BY.'],
    [['BITE', 'STRING', 'LIGHTHOUSE'], 'IT BITES THE BRIGHTEST LIGHT. PUT A LAMP BY A GOLD STRING AND GET AWAY.'],
  ],
  ball: {
    style: [[18, 58, 134, 255], [108, 190, 255, 255], 'THE TOWN THAT MAKES LIGHT'],
    ground: ({ fill, fbm, c }) => fill((x, y) => {
      const sx = Math.floor(x / 2) * 2, sy = Math.floor(y / 2) * 2, m = fbm(sx, sy + 20, 8), n = fbm(sx + 50, sy, 5), d = Math.abs(x - 56 - Math.round(Math.sin(y * 0.09) * 4));
      if (x > 82 && Math.abs(y - 48) < 3 && x < 87) return c(255, 214, 130); if (d < 3) return d < 1 ? c(5, 13, 42) : c(12, 30, 76); // the trench, and one warm light far off
      if (x > 58) return n > 0.56 ? c(98, 142, 214) : n < 0.42 ? c(62, 98, 168) : c(82, 124, 194); // the pale plain
      if (Math.hypot(x - 32, (y - 50) * 1.3) < 13) return n > 0.55 ? c(140, 214, 255) : n > 0.46 ? c(74, 110, 214) : c(62, 58, 166); // Lull
      return m > 0.58 ? c(24, 76, 148) : m > 0.5 ? c(22, 66, 146) : m < 0.36 ? c(38, 34, 104) : c(18, 52, 122);
    }),
  },
  card: {
    back: [8, 24, 66], ink: [255, 228, 176], about: 'EVERYBODY IS SWIMMING HOME. IT IS NOT THAT WAY',
    art(box, ground) {
      ground(box, [14, 44, 110]); box(0, 12, 16, 4, [82, 124, 194]); box(0, 12, 16, 1, [120, 162, 226]); // the plain
      box(10, 5, 4, 8, [52, 68, 150]); box(9, 11, 6, 2, [36, 46, 112]); box(10, 7, 4, 1, [104, 134, 208]); box(11, 9, 1, 2, [32, 18, 36]); // the tower
      box(9, 1, 6, 4, [255, 168, 70]); box(10, 1, 4, 3, [255, 224, 140]); box(11, 2, 2, 1, [255, 250, 220]); box(9, 0, 6, 1, [92, 46, 66]); box(0, 5, 9, 1, [240, 184, 64]);
      for (const [x, c] of [[1, [70, 110, 214]], [4, [112, 90, 210]], [7, [96, 190, 255]]]) { box(x, 9, 2, 3, c); box(x, 9, 2, 1, [206, 228, 255]); box(x + 1, 9, 1, 1, [16, 26, 42]); }
      box(8, 13, 1, 2, [120, 116, 120]); box(15, 12, 1, 3, [120, 116, 120]); box(12, 14, 2, 2, [120, 116, 120]); // teeth, just showing
    },
  },
  menu: [[38, 108, 116], [224, 104, 72], [255, 214, 130]],
  songs: { fathom: 'Everybody Is Swimming Home', fathom_plain: 'The Light Knows Your Name', fathom_boss: 'The Lighthouse Is Hungry' },
  pieces: {
    fathom: {
      title: 'Everybody Is Swimming Home', bpm: 78, steps: 12, hall: 0.5, loud: 0.12, feel: 1.3, voices: { lead: 'accordion', pad: 'choir', bass: 'upright', arp: 'marimba', counter: 'glass' },
      drums: { drip: { drip: 'o.....o..x..' }, walk: { wood: 'x.....o.....', shaker: 'o..o..o..o..', drip: '....x.....o.' }, swim: { cajon: 'x.....x..o..', shaker: 'o.oo.oo.oo.o' } }, mix: { pad: 0.38 },
      sections: [
        sec('a', 'G D/F# Em C G Bm C D', HOME_A, { bass: 'long', arp: 'broken:2:0', drums: 'drip' }),
        sec('b', 'Em Bm C G Am A D D7', HOME_B, { v: { lead: 'vibes' }, double: { voice: 'accordion', shift: -12, gain: 0.35 }, bass: 'oom', arp: 'roll:2:0', drums: 'walk' }),
        sec('a2', 'G D/F# Em C G/B Am D G', HOME_C, { double: { voice: 'glass', shift: 12, gain: 0.3 }, bass: 'oom', arp: 'broken:2:0', drums: 'swim', vol: 1.05 }),
      ],
    },
    fathom_plain: {
      title: 'The Light Knows Your Name', bpm: 52, hall: 0.75, loud: 0.11, feel: 1.5, voices: { lead: 'theremin', pad: 'drone', bass: 'sub', arp: 'glass', counter: 'choir' },
      drums: { deep: { heart: 'x...........o...' }, far: { heart: 'x...........o...', drip: '......o.......x.' } }, mix: { pad: 0.42 },
      sections: [
        sec('a', 'Em C Am B Em Cm G B', FAR_A, { bass: 'long', arp: 'broken:4:12', drums: 'deep' }),
        sec('b', 'Am Em F B', FAR_B, { v: { lead: 'choir' }, bass: 'root', arp: 'roll:4:12', drums: 'far' }),
        sec('a2', 'Em C Am B Em Cm G B', FAR_A, { v: { lead: 'accordion' }, bass: 'long', arp: 'broken:4:0', drums: 'far' }),
      ],
    },
    fathom_boss: {
      title: 'The Lighthouse Is Hungry', bpm: 138, hall: 0.4, loud: 0.14, voices: { lead: 'brass', pad: 'organ', bass: 'contra', arp: 'pluck', counter: 'choir' },
      drums: { chase: { taiko: 'x..x..x.x..x..o.', shaker: 'o.o.o.o.o.o.o.o.' }, breath: { heart: 'x.......x.......', tick: '....o.......o...' }, home: { kick: 'x.....x.x.....x.', snare: '....x.......x...', taiko: 'x..x..x.x..x..x.', shaker: 'oooooooooooooooo' } }, mix: { pad: 0.4 },
      sections: [
        sec('a', 'Em Em C B Em G F#dim B', BITE_A, { pad: 'stab', bass: 'gallop', arp: 'up:2:0', drums: 'chase', hit: 'boom' }),
        sec('b', 'Em F Em F', BITE_B, { v: { lead: 'choir' }, bass: 'pulse', drums: 'breath', riser: true }), // it breathes in
        sec('c', 'G D Em C G Bm C B', BITE_C, { v: { lead: 'horn' }, double: { voice: 'brass', shift: 12, gain: 0.4 }, bass: 'gallop', arp: 'broken:2:0', drums: 'home', vol: 1.08, hit: 'crash' }), // the tune, taken back
        sec('a2', 'Em Em C B Em G F#dim B', BITE_A, { v: { lead: 'violin' }, pad: 'stab', bass: 'pulse', arp: 'up:2:0', drums: 'chase' }),
      ],
    },
  },
};
