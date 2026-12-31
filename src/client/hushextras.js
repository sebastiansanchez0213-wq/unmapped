// What the rest of the client needs to know about Hush: its map colours, hints, planet picture, card and songs.
// One lullaby runs through all of it: whole in the meadow, upside down in the glass, slowed down in the dark, and cut short in the fight.

const bars = (...b) => b.join(' | ');
const sec = (name, prog, lead, more = {}) => ({ name, prog, lead, ...more });

const LULL_A = bars('C5:6 F5:2 A5:4', 'G5:8 E5:4', 'F5:6 D5:2 A4:4', 'Bb4:4 D5:4 F5:4', 'A5:6 C6:2 A5:4', 'G5:4 E5:8', 'D5:4 F5:4 Bb5:4', 'G5:10 r:2');
const LULL_B = bars('D6:6 A5:2 F5:4', 'E5:4 C6:8', 'Bb5:6 A5:2 F5:4', 'A5:8 C5:4', 'Bb4:4 D5:4 G5:4', 'E5:6 G5:6');
const LULL_C = bars('C5:6 F5:2 A5:4', 'G5:8 E5:4', 'F5:6 D5:2 A4:4', 'Bb4:4 D5:4 F5:4', 'A5:6 C6:2 D6:4', 'C6:4 A5:8', 'G5:6 E5:2 C5:4', 'F5:10 r:2');
const DARK_A = bars('A4:8 D5:4 F5:4', 'E5:4 D5:4 r:8', 'Bb4:6 D5:2 G5:8', 'F5:4 E5:4 C#5:4 r:4', 'A5:8 F5:4 D5:4', 'D5:6 r:10', 'G5:4 F5:4 E5:4 D5:4', 'C#5:8 r:8');
const DARK_B = bars('D5:12 r:4', 'A4:4 r:4 F5:8', 'G5:6 Eb5:2 Bb4:8', 'A4:12 r:4');
const HUNT_A = bars('A4:2 C5:2 E5:2 r:2 D#5:2 E5:4', 'A4:2 C5:2 F5:2 r:2 E5:2 C5:4', 'D5:2 F5:2 A5:2 r:2 G#5:2 A5:4', 'B4:4 G#4:4 r:6', 'E5:2 A5:2 C6:2 r:2 B5:2 A5:4', 'C6:4 A5:2 F5:4 r:4', 'F5:4 D5:2 B4:4 G#4:4', 'E5:8 r:6');
const HUNT_B = bars('r:6 E5:2 r:6', 'r:4 F5:2 r:8', 'r:6 E5:2 D#5:2 r:4', 'E5:2 r:12');
const HUNT_C = bars('C5:8 F5:2 A5:4', 'G5:10 E5:4', 'F5:8 D5:2 A4:4', 'C5:10 E5:4', 'A5:8 C6:2 A5:4', 'B5:8 D6:6', 'C6:6 B5:4 A5:4', 'G#5:10 r:4');
const GLASS_A = bars('E5:2 G5:2 B5:4 G5:4', 'F#5:2 A5:2 D6:6 r:2', 'B5:4 G5:2 E5:6', 'D5:4 G5:4 B5:4', 'E5:2 G5:2 C6:4 B5:4', 'A5:6 F#5:2 D5:4', 'F#5:4 D5:2 B4:6', 'E5:10 r:2');
const GLASS_B = bars('C6:6 B5:2 A5:4', 'F#5:4 B5:8', 'G5:2 E5:2 G5:2 C6:6', 'D6:4 A5:4 F#5:4', 'E5:4 A5:4 C6:4', 'B5:6 A5:2 F#5:4', 'G5:4 E5:8', 'F#5:8 r:4');
const WOOD_A = bars('D5:6 G5:2 Bb5:8', 'G5:6 F5:2 D5:8', 'F5:4 D5:4 Bb4:8', 'C5:6 F5:2 A5:8', 'Bb5:6 A5:2 G5:4 D5:4', 'Eb5:4 G5:4 C6:8', 'Bb5:4 G5:4 Eb5:8', 'F#5:10 r:6');
const WOOD_B = bars('r:4 G5:4 r:4 Eb5:4', 'D5:12 r:4', 'r:4 Bb5:4 r:4 G5:4', 'A5:8 F#5:8');
const WILD_A = bars('D5:2 F5:2 A5:2 r:2 A5:2 G5:2', 'E5:2 G5:4 E5:2 C5:4', 'D5:2 F5:2 Bb5:2 r:2 A5:2 F5:2', 'E5:4 C#5:4 r:4', 'A5:2 D6:4 C6:2 A5:4', 'C6:4 A5:2 F5:6', 'G5:2 Bb5:2 D6:4 Bb5:4', 'A5:8 r:4');
const WILD_B = bars('F5:6 Bb5:6', 'G5:6 E5:6', 'A5:4 F5:4 D5:4', 'r:12', 'D6:6 Bb5:6', 'C6:6 G5:6', 'A5:4 C#6:4 E6:4', 'r:12');

export const HUSH = {
  tone: [[106, 76, 152], [40, 170, 164]],
  hints: [
    [['LEAVES WITH EARS'], 'STOP NEAR THEM, TOUCH NOTHING, AND WAIT. EVERY STEP MAKES A RING. A RED RING WAS HEARD.'],
    [['LONGNECK'], 'WALK, DO NOT RUN. STAY BY ITS FRONT LEGS UNTIL IT REACHES FOR A TREE.'],
    [['SWIMMERS'], 'E STEPS ON. ARROW KEYS HOP TO THE BACK THAT LIGHTS UP. A FED ONE DOES NOT DIVE.'],
    [['BURL'], 'STAND BETWEEN IT AND THE THORNS. MAKE NOISE, THEN STEP ASIDE WHEN IT PAWS.'],
    [['GREAT REEDS'], 'E STRIKES A REED. IT SINGS FOR TWELVE SECONDS, SO RUN TO THE NEXT.'],
    [['SMALL SLEEPER'], 'IT WAKES THE GREAT ONE THAT LIES IN THE GAP.'],
    [['MUFFLE'], 'IT JUMPS WHERE THE DARK SPOT IS. STEP OFF IT, THEN HIT THE SOFT SIDE.'],
    [['HOLLOW LOGS'], 'E KNOCKS. COUNT IT OUT: ONE, TWO, THREE, FOUR. THE HERD COMES TO A BEAT.'],
    [['LAMP FLOWER'], 'THEY OPEN IF YOU STAND STILL. THROW A POD TO SEND THE DARK THING AWAY.'],
    [['HILL BREATHES'], 'WALK ONLY WHILE THE HILL GOES UP AND DOWN. STOP WHEN IT STOPS.'],
    [['GOLD CORD'], 'RING A BELL BESIDE A CORD, THEN WALK OFF. IT LEAPS AT THE BELL.'],
  ],
  ball: {
    style: [[106, 76, 152, 255], [40, 170, 164, 255], 'NOTHING HERE TALKS'],
    ground: ({ fill, fbm, c }) => fill((x, y) => {
      const river = Math.abs(x - 26 - Math.round(Math.sin(y * 0.14) * 5)), sx = Math.floor(x / 2) * 2, sy = Math.floor(y / 2) * 2, m = fbm(sx + 9, sy, 7), n = fbm(sx, sy + 40, 5);
      if (river < 2) return river < 1 ? c(96, 220, 214) : c(30, 128, 156); // the big river
      return m > 0.56 ? (n > 0.55 ? c(74, 196, 176) : c(40, 158, 154)) : m < 0.36 ? (n > 0.5 ? c(188, 92, 156) : c(150, 74, 138)) : n > 0.62 ? c(232, 150, 92) : n > 0.48 ? c(124, 92, 170) : c(98, 68, 144);
    }),
  },
  card: {
    back: [62, 40, 104], ink: [168, 240, 224], about: 'A LOUD STEP IS HEARD A LONG WAY OFF',
    art(box, ground) {
      ground(box, [106, 76, 152]); for (const [x, y, w] of [[0, 1, 5], [9, 0, 7], [0, 13, 7], [11, 14, 5]]) box(x, y, w, 2, [40, 158, 154]);
      box(2, 6, 12, 6, [92, 74, 138]); box(3, 5, 9, 1, [92, 74, 138]); box(5, 4, 5, 1, [92, 74, 138]); // a hill, in shelves
      box(3, 5, 4, 1, [54, 176, 160]); box(8, 4, 2, 1, [54, 176, 160]); box(2, 7, 7, 1, [156, 140, 178]); box(7, 9, 6, 1, [156, 140, 178]); box(2, 8, 6, 1, [62, 44, 98]); box(8, 10, 6, 1, [62, 44, 98]); box(10, 7, 3, 1, [40, 158, 154]); box(3, 11, 11, 1, [62, 44, 98]);
      box(5, 1, 1, 3, [94, 68, 98]); box(4, 0, 3, 1, [54, 176, 160]); box(11, 3, 1, 3, [94, 68, 98]); box(10, 2, 3, 1, [96, 220, 196]);
      box(5, 4, 1, 8, [240, 184, 72]); box(4, 12, 1, 2, [190, 132, 44]);
      box(14, 0, 1, 9, [240, 184, 72]); box(14, 9, 1, 5, [190, 132, 44]);
    },
  },
  menu: [[106, 76, 152], [40, 170, 164], [255, 176, 208]],
  songs: { hush: 'The Hill Is Breathing', hush_dark: 'Stand Still, Little Lamp', hush_quiet: 'The Quiet One', hush_glass: 'Everything Rings', hush_violet: 'Four Even Knocks', hush_wild: 'Something Heard You' },
  pieces: {
    hush: {
      title: 'The Hill Is Breathing', bpm: 68, steps: 12, hall: 0.55, loud: 0.12, feel: 1.3, voices: { lead: 'ocarina', pad: 'strings', bass: 'contra', arp: 'harp', counter: 'cello' },
      drums: { breath: { brush: 'o.....o.....' }, walk: { wood: 'x.....o...o.', brush: 'o..o..o..o..' } }, mix: { pad: 0.42 },
      sections: [
        sec('a', 'F C/E Dm Bb F Am Bb C', LULL_A, { bass: 'long', arp: 'broken:2:0', drums: 'breath' }),
        sec('b', 'Dm Am Bb F Gm C', LULL_B, { v: { lead: 'flute' }, bass: 'oom', arp: 'roll:2:0', drums: 'walk' }),
        sec('a2', 'F C/E Dm Bb F Am C F', LULL_C, { double: { voice: 'glassharm', shift: 12, gain: 0.35 }, bass: 'oom', arp: 'broken:2:0', drums: 'walk', vol: 1.05 }),
      ],
    },
    hush_dark: {
      title: 'Stand Still, Little Lamp', bpm: 54, hall: 0.7, loud: 0.11, feel: 1.5, voices: { lead: 'glassharm', pad: 'drone', bass: 'contra', arp: 'vibes', counter: 'cello' },
      drums: { heart: { heart: 'x..o............' }, drip: { drip: '......o.......x.', heart: 'x..o............' } }, mix: { pad: 0.4 },
      sections: [
        sec('a', 'Dm Bbmaj7 Gm A Dm Bbmaj7 Em7b5 A', DARK_A, { bass: 'long', arp: 'broken:4:0', drums: 'heart' }),
        sec('b', 'Gm Dm Eb A', DARK_B, { v: { lead: 'cello' }, bass: 'root', arp: 'roll:4:12', drums: 'drip' }),
        sec('a2', 'Dm Bbmaj7 Gm A Dm Bbmaj7 Em7b5 A', DARK_A, { v: { lead: 'ocarina' }, bass: 'long', arp: 'broken:4:12', drums: 'drip' }),
      ],
    },
    hush_quiet: {
      title: 'The Quiet One', bpm: 126, steps: 14, hall: 0.35, loud: 0.14, voices: { lead: 'violin', pad: 'strings', bass: 'contra', arp: 'pizz', counter: 'horn' },
      drums: { hunt: { taiko: 'x.....x...o...', wood: '..o.o...o.o.o.' }, still: { tick: 'x.......o.....' }, run: { taiko: 'x...o.x...x.o.', shaker: 'o.o.o.o.o.o.o.', wood: '..x...x.....x.' } }, mix: { pad: 0.5 },
      sections: [
        sec('a', 'Am F Dm E Am F Dm E', HUNT_A, { pad: 'stab', stab: [0, 6], bass: 'pulse', arp: 'broken:2:0', drums: 'hunt' }),
        sec('b', 'Am Bb Am E', HUNT_B, { v: { lead: 'pizz' }, bass: 'root', drums: 'still' }), // it listens
        sec('c', 'F C Dm Am F G Am E', HUNT_C, { v: { lead: 'horn' }, double: { voice: 'violin', shift: 12, gain: 0.5 }, bass: 'gallop', arp: 'broken:2:0', drums: 'run', vol: 1.08, hit: 'gong' }), // her lullaby, louder
        sec('b2', 'Am Bb Am E', HUNT_B, { v: { lead: 'pizz' }, bass: 'root', drums: 'still' }),
      ],
    },
    hush_glass: {
      title: 'Everything Rings', bpm: 80, steps: 12, hall: 0.65, loud: 0.11, feel: 1.3, voices: { lead: 'glassharm', pad: 'strings', bass: 'contra', arp: 'vibes', counter: 'cello' },
      drums: { drip: { drip: 'o.....x.....' }, wind: { brush: 'o..o..x..o..', drip: '......o.....' } }, mix: { pad: 0.36 },
      sections: [
        sec('a', 'C D/C Em G C D Bm Em', GLASS_A, { bass: 'long', arp: 'broken:2:12', drums: 'drip' }),
        sec('b', 'Am Bm C D Am Bm C D', GLASS_B, { v: { lead: 'flute' }, bass: 'long', arp: 'roll:2:12', drums: 'wind' }),
        sec('a2', 'C D/C Em G C D Bm Em', GLASS_A, { v: { lead: 'ocarina' }, double: { voice: 'glassharm', shift: 12, gain: 0.3 }, bass: 'oom', arp: 'broken:2:12', drums: 'wind' }),
      ],
    },
    hush_violet: {
      title: 'Four Even Knocks', bpm: 66, hall: 0.6, loud: 0.12, feel: 1.2, voices: { lead: 'cello', pad: 'strings', bass: 'contra', arp: 'harp', counter: 'ocarina' },
      drums: { far: { wood: 'x...x...x...x...' }, herd: { wood: 'x...x...x...x...', taiko: 'o.......o.....o.' } }, mix: { pad: 0.42 },
      sections: [
        sec('a', 'Gm Ebmaj7 Bb F Gm Cm Eb D', WOOD_A, { bass: 'long', arp: 'broken:4:0' }),
        sec('b', 'Cm Gm Eb D', WOOD_B, { v: { lead: 'ocarina' }, bass: 'root', drums: 'far' }), // the logs, and what answers them
        sec('a2', 'Gm Ebmaj7 Bb F Gm Cm Eb D', WOOD_A, { double: { voice: 'ocarina', shift: 12, gain: 0.35 }, bass: 'root', arp: 'broken:4:0', drums: 'herd' }),
      ],
    },
    hush_wild: {
      title: 'Something Heard You', bpm: 128, steps: 12, hall: 0.35, loud: 0.13, voices: { lead: 'horn', pad: 'strings', bass: 'contra', arp: 'pizz', counter: 'violin' },
      drums: { chase: { taiko: 'x..o..x..x..', wood: '..o..o..o..o' }, held: { taiko: 'x...........', tick: '...o..o..o..' } }, mix: { pad: 0.46 },
      sections: [
        sec('a', 'Dm C Bb A Dm F Gm A', WILD_A, { pad: 'stab', stab: [0, 6], bass: 'pulse', arp: 'broken:2:0', drums: 'chase' }),
        sec('b', 'Bb C Dm Dm Bb C A A', WILD_B, { v: { lead: 'violin' }, bass: 'root', drums: 'held' }),
        sec('a2', 'Dm C Bb A Dm F Gm A', WILD_A, { double: { voice: 'violin', shift: 12, gain: 0.45 }, bass: 'gallop', arp: 'broken:2:0', drums: 'chase', vol: 1.06 }),
      ],
    },
  },
};
