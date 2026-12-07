// MORE HAND-WRITTEN PIECES (web only): one for most places people walk through, each with its own band, tempo, metre and
// mode so no two worlds sound like the same machine. Notation: see score.js. Lengths are sixteenths; `steps` is the
// length of a bar in sixteenths (8 a march, 10 five-eighths, 12 a waltz or a 6/8, 14 seven-eighths, 20 five-four).

const bars = (...b) => b.join(' | ');
const sec = (name, prog, lead, more = {}) => ({ name, prog, lead, ...more });

// ======================================================================= Osseon
// the dunes: 6/8, a reed over a bowed drone, Phrygian, a six-bar line and a five-bar answer
const DUNE_A = bars('D5:6 Eb5:2 D5:4', 'F5:4 G5:4 A5:4', 'Bb5:6 A5:2 G5:4', 'F5:6 Eb5:2 C5:4', 'Eb5:4 F5:2 G5:6', 'D5:10 r:2');
const DUNE_B = bars('G5:6 A5:2 Bb5:4', 'A5:6 G5:2 F5:4', 'Eb5:4 F5:4 G5:4', 'F5:6 Eb5:2 D5:4', 'D5:8 r:4');
// the shore: a waltz that rolls in and out, glass and harp
const TIDE_A = bars('E5:8 C5:4', 'F5:6 A5:6', 'G5:8 E5:4', 'D5:6 B4:6', 'C5:8 E5:4', 'A5:6 C6:6', 'B5:8 G#5:4', 'A5:12');
const TIDE_B = bars('A5:6 G5:2 F5:4', 'E5:8 G5:4', 'D5:6 G5:6', 'C6:8 B5:4', 'A5:6 F5:6', 'G#5:8 r:4');
// the lantern town: a slow swinging street, accordion and brushes
const LANTERN_A = bars('A5:4 C6:2 A5:2 G5:4 F5:4', 'Bb5:6 A5:2 F5:4 D5:4', 'C6:4 A5:4 F5:4 A5:4', 'G5:8 E5:4 G5:4', 'A5:4 C6:2 D6:2 C6:4 A5:4', 'Bb5:4 D6:4 C6:4 Bb5:4', 'A5:6 G5:2 E5:8', 'F5:12 r:4');
const LANTERN_B = bars('D6:6 C6:2 A5:8', 'Bb5:6 D6:2 G6:8', 'F6:4 D6:4 Bb5:8', 'E6:6 C6:2 G5:8', 'F6:4 A5:4 D6:8', 'C6:12 r:4');
// the bazaar: a crowd, phrygian-dominant, hand drums
const BAZAAR_A = bars('D5:2 Eb5:2 F#5:4 G5:2 F#5:2 Eb5:4', 'Eb5:2 F#5:2 G5:4 A5:4 G5:4', 'F#5:2 G5:2 A5:4 Bb5:4 A5:4', 'G5:4 F#5:4 Eb5:4 D5:4', 'G5:2 A5:2 Bb5:4 A5:4 G5:4', 'F#5:4 A5:4 D6:8', 'C6:2 Bb5:2 A5:2 G5:2 F#5:4 Eb5:4', 'D5:8 r:8');
const BAZAAR_B = bars('Bb5:4 A5:4 G5:4 A5:4', 'F#5:6 G5:2 A5:8', 'Bb5:4 C6:4 Bb5:4 G5:4', 'A5:8 D5:4 r:4');
// the march at the gate: eight sixteenths to the bar
const GATE_A = bars('E5:4 E5:2 G5:2', 'B5:6 A5:2', 'G5:4 E5:2 G5:2', 'F#5:6 D5:2', 'E5:4 G5:2 B5:2', 'C6:6 B5:2', 'A5:4 F#5:2 D#5:2', 'E5:8');
const GATE_B = bars('G5:4 A5:2 B5:2', 'A5:6 F#5:2', 'G5:4 E5:4', 'D#5:4 F#5:4');
// the choir: five-four, voices only
const REACH_A = bars('E5:8 D5:4 C5:8', 'C5:8 A4:4 F5:8', 'D5:12 F5:8', 'E5:8 G#5:4 B5:8', 'A5:20');
const REACH_B = bars('A5:12 C6:8', 'C6:8 B5:4 A5:8', 'D6:8 C6:4 A5:8', 'E6:12 C6:8', 'F5:8 A5:4 C6:8', 'B5:8 G#5:4 E5:8', 'A5:20');
// the lament: one violin, a drone, rests, no pulse
const LAMENT_A = bars('r:4 A5:8 G5:4', 'F5:6 D5:2 r:2 Bb5:6', 'Bb5:8 A5:4 G5:4', 'E5:8 C#5:6 r:2', 'D5:16', 'F5:4 G5:4 Bb5:8', 'A5:6 r:10');
const LAMENT_B = bars('G5:8 Bb5:8', 'A5:6 F5:2 D5:8', 'C#5:8 E5:8', 'D5:16');
// the acid sea: seven-eighths, bubbling
const ACID_A = bars('E5:2 F5:2 E5:2 r:2 G5:2 F5:2 E5:2', 'B5:6 A5:2 G5:2 F5:4', 'C6:2 B5:2 A5:2 B5:2 G5:6', 'F5:4 E5:4 r:2 E5:4', 'E5:2 G5:2 B5:2 E6:2 D6:2 B5:2 G5:2', 'F6:6 E6:2 B5:6');
const ACID_B = bars('C6:6 B5:2 A5:6', 'G5:4 A5:4 B5:6', 'C6:2 D6:2 E6:6 D6:4', 'E6:10 r:4');

// ======================================================================= Tempus and Ysmere
const SANDS_A = bars('A5:6 B5:2 C6:6', 'E6:4 D6:2 C6:4 B5:4', 'G#5:6 B5:2 E6:6', 'C6:4 B5:2 A5:8', 'D6:6 C6:2 A5:6', 'B5:4 G#5:4 E5:6');
const SANDS_B = bars('F6:6 E6:2 D6:6', 'C6:4 D6:2 E6:8', 'B5:4 G#5:4 E5:6', 'A5:6 C6:2 E6:6', 'A5:14');
const FROZEN_A = bars('E6:8 r:8', 'F#6:6 r:2 D6:8', 'B5:12 r:4', 'G5:8 B5:8', 'E6:4 r:4 G6:8', 'F#6:16');
const FROZEN_B = bars('C6:12 r:4', 'B5:4 r:4 G5:8', 'A5:8 C6:8', 'D6:16');
const CAFE_A = bars('B5:6 D6:2 B5:4', 'G5:6 E5:2 G5:4', 'E5:4 G5:4 C6:4', 'D6:8 A5:4', 'B5:4 D6:4 G6:4', 'G6:6 E6:2 B5:4', 'A5:6 C6:2 E6:4', 'D6:8 F#5:4');
const CAFE_B = bars('E6:6 D6:2 C6:4', 'D6:6 B5:2 G5:4', 'C6:4 E6:4 A6:4', 'F#6:8 D6:4', 'E6:4 C6:4 A5:4', 'D6:12');
const SPIRE_A = bars('D5:8 F5:4 A5:8', 'B5:12 G5:8', 'E5:8 G5:4 C6:8', 'A5:20', 'Bb5:8 A5:4 F5:8', 'G5:8 E5:4 C5:8', 'D5:12 F5:8', 'A4:20');
const SPIRE_B = bars('D6:8 C6:4 Bb5:8', 'C6:8 E6:4 G6:8', 'A6:12 F6:8', 'D6:8 Bb5:4 D6:8', 'E6:20');

// ======================================================================= Gambit
const GARDEN_A = bars('E5:2 G5:2 C6:2 B5:2 G5:2 E5:2', 'D5:2 G5:2 B5:2 A5:2 G5:2 D5:2', 'C5:2 E5:2 A5:2 G5:2 E5:2 C5:2', 'B4:2 E5:2 G5:2 B5:2 G5:2 E5:2', 'A4:2 C5:2 F5:2 A5:2 F5:2 C5:2', 'G4:2 C5:2 E5:2 G5:2 E5:2 C5:2', 'B4:2 D5:2 G5:2 F5:2 D5:2 B4:2', 'C5:12');
const GARDEN_B = bars('A5:4 F5:2 C6:6', 'G5:4 E5:2 C6:6', 'B5:6 D6:6', 'C6:12');
const NAVE_A = bars('D5:8 F5:4 A5:4', 'G5:8 Bb5:8', 'A5:12 C#6:4', 'D6:16', 'D6:8 C6:4 Bb5:4', 'A5:8 F5:8', 'G5:8 E5:8', 'A5:16');
const NAVE_B = bars('Bb5:8 A5:8', 'C#6:8 E6:8', 'F6:12 D6:4', 'A5:16');
const MINUET_A = bars('G5:6 Bb5:2 D6:4', 'D6:6 C6:2 A5:4', 'Bb5:4 G5:4 D5:4', 'C6:6 Eb6:2 G5:4', 'A5:4 C6:4 F#5:4', 'G5:6 D5:2 G5:4', 'Eb6:8 C6:4', 'D6:8 r:4');
const MINUET_B = bars('Bb5:6 D6:2 F6:4', 'A5:6 C6:2 F6:4', 'G5:4 Eb6:4 G6:4', 'F#6:8 D6:4');
const WASTE_A = bars('A4:8 r:8', 'E5:4 r:4 C5:8', 'D5:6 r:2 F5:8', 'A4:16');
const WASTE_B = bars('C5:8 E5:8', 'G5:12 r:4', 'F5:8 A5:4 r:4', 'E5:16');

// ======================================================================= Circuitra
const ONLINE_A = bars('A5:2 C6:2 E6:4 D6:2 C6:2 A5:4', 'G5:2 A5:2 C6:4 B5:2 A5:2 G5:4', 'F5:2 A5:2 C6:4 A5:4 F5:4', 'G5:4 B5:4 D6:8', 'A5:2 C6:2 E6:2 A6:2 G6:4 E6:4', 'F6:4 E6:4 D6:4 C6:4', 'F5:2 A5:2 C6:2 F6:2 E6:4 C6:4', 'D6:6 B5:2 G5:8');
const ONLINE_B = bars('D6:4 F6:4 A6:8', 'C6:4 E6:4 A6:8', 'B5:4 D6:4 G6:8', 'E6:6 G#6:2 B6:8');
const SWARM_A = bars('E5:2 F5:2 G5:2 E5:2 B5:4 A5:2 G5:2 F5:2 E5:2', 'F5:2 G5:2 A5:2 F5:2 C6:4 B5:2 A5:2 G5:2 F5:2', 'E5:2 G5:2 B5:2 E6:2 D6:4 B5:2 G5:2 E5:2 B4:2', 'F5:2 A5:2 C6:2 F6:2 E6:4 C6:2 A5:2 F5:2 C5:2', 'D5:2 F5:2 A5:2 D6:2 C6:4 A5:2 F5:2 D5:2 A4:2', 'E5:4 B5:4 E6:8 D6:2 B5:2');
const SWARM_B = bars('A5:4 C6:4 E6:12', 'G5:4 B5:4 E6:12', 'C6:4 E6:4 G6:12', 'D#6:8 B5:4 F#5:8');
const FIELD_X = 'C5:2 E5:2 G5:2 E5:2 C5:2 E5:2 G5:2 C6:2', FIELD_Y = 'D5:2 G5:2 B5:2 G5:2 D5:2 G5:2 B5:2 D6:2', FIELD_Z = 'E5:2 A5:2 C6:2 A5:2 E5:2 A5:2 C6:2 E6:2', FIELD_W = 'F5:2 A5:2 C6:2 A5:2 F5:2 A5:2 C6:2 F6:2';
const FIELD_A = bars(FIELD_X, FIELD_Y, FIELD_Z, FIELD_W, FIELD_X, FIELD_Y, FIELD_W, FIELD_Y);
const FIELD_C = bars('r:3 G4:3 C5:3 E5:3 C5:4', 'r:3 G4:3 B4:3 D5:3 B4:4', 'r:3 A4:3 C5:3 E5:3 C5:4', 'r:3 A4:3 C5:3 F5:3 C5:4', 'r:3 G4:3 C5:3 E5:3 C5:4', 'r:3 G4:3 B4:3 D5:3 B4:4', 'r:3 A4:3 C5:3 F5:3 C5:4', 'r:3 G4:3 B4:3 D5:3 B4:4');
const CORE_A = bars('B4:16', 'G5:12 F#5:4', 'E5:8 C5:8', 'B4:16', 'E5:8 G5:8', 'F#5:12 r:4');

// ======================================================================= Doodlum
const MARGIN_A = bars('D5:2 G5:2 B5:2 D6:2 B5:4 G5:4', 'E5:2 G5:2 C6:4 B5:2 G5:2 E5:4', 'F#5:4 A5:4 D6:4 A5:4', 'B5:6 G5:2 D5:8', 'E5:4 G5:4 B5:2 A5:2 G5:4', 'E5:2 G5:2 C6:4 E6:4 C6:4', 'D6:4 C6:4 A5:4 F#5:4', 'G5:12 r:4');
const MARGIN_B = bars('E6:6 D6:2 C6:8', 'D6:6 B5:2 G5:8', 'A5:4 D6:4 F#6:8', 'G6:8 D6:4 B5:4');
const PENCIL_A = bars('C6:2 r:2 G5:2 r:2 E5:2 G5:2 C6:4', 'A5:2 r:2 E5:2 r:2 C5:2 E5:2 A5:4', 'F5:2 A5:2 C6:2 r:2 F6:4 E6:4', 'D6:4 B5:2 G5:2 D6:8', 'C6:2 r:2 G5:2 r:2 E5:2 G5:2 C6:4', 'E6:2 r:2 C6:2 r:2 A5:2 C6:2 E6:4', 'F6:4 E6:2 D6:2 C6:4 B5:4', 'C6:8 r:8');
const PENCIL_B = bars('A5:2 C6:2 F6:4 E6:2 C6:2 A5:4', 'B5:2 D6:2 G6:4 F6:2 D6:2 B5:4', 'G5:2 B5:2 E6:4 B5:2 G5:2 E5:4', 'A5:2 C6:2 E6:4 A6:4 E6:4', 'D6:6 F6:2 A6:8', 'G6:8 D6:4 B5:4');
const MARSH_A = bars('A5:6 C6:2 A5:4', 'B5:6 D6:2 B5:4', 'C6:4 E6:4 C6:4', 'A5:8 G5:4', 'F5:6 A5:2 C6:4', 'D6:8 B5:4');
const MARSH_B = bars('D6:6 C6:2 A5:4', 'C6:6 E6:2 A5:4', 'Bb5:4 D6:4 F6:4', 'D6:8 B5:4', 'A5:12');
const INK_A = bars('A5:4 C6:2 D6:2 Eb6:2 E6:2', 'G5:6 E5:6', 'A5:4 C6:2 D6:2 Eb6:2 E6:2', 'C6:8 r:4', 'D6:6 C6:2 A5:4', 'F5:6 A5:2 C6:4', 'E5:4 G5:2 A5:6', 'A5:8 r:4', 'B5:6 G#5:2 E5:4', 'F5:6 D5:2 F5:4', 'E5:4 C5:2 A4:6', 'E5:4 G#5:4 B5:4');
const CRANE_A = bars('F#5:4 A5:4 D6:4', 'E6:6 C#6:2 A5:4', 'D6:4 B5:4 F#5:4', 'G5:6 B5:2 D6:4', 'F#5:4 A5:4 D6:4', 'E6:4 G6:4 E6:4', 'F#6:6 D6:2 A5:4', 'D6:12');
const CRANE_B = bars('B5:4 D6:4 G6:4', 'A5:4 D6:4 F#6:4', 'E6:6 G6:2 A6:4', 'F#6:8 D6:4');
const STOMP_A = bars('E5:2 G#5:2 B5:4 A5:2 G#5:2 E5:4', 'A5:2 C#6:2 E6:4 D6:2 C#6:2 A5:4', 'B5:4 D#6:4 F#6:4 D#6:4', 'E6:8 B5:4 G#5:4', 'G#5:2 B5:2 E6:4 D6:2 B5:2 G#5:4', 'A5:4 C#6:4 E6:4 C#6:4', 'B5:6 D#6:2 F#6:8', 'E6:12 r:4');
const STOMP_B = bars('C#6:6 B5:2 G#5:8', 'A5:4 C#6:4 E6:8', 'D#6:4 F#6:4 B5:8', 'E6:8 r:8');
const GALLERY_A = bars('F5:4 A5:4 C6:8', 'B5:6 G5:2 D5:8', 'E5:8 G5:4 B5:4', 'A5:6 F5:2 C5:8', 'D5:4 F5:4 A5:8', 'G#5:6 B5:2 E5:8', 'C6:8 A5:4 E5:4', 'C#5:8 E5:4 G5:4');

// ======================================================================= the fleshy and the haunted
const FLESH_A = bars('B4:4 E5:2 G5:6', 'A5:6 G5:2 E5:4', 'G5:4 B5:2 E6:6', 'D#6:6 B5:2 F#5:4', 'E6:4 C6:2 G5:6', 'E5:12');
const FLESH_B = bars('C6:6 A5:2 E5:4', 'D6:4 F#6:2 A6:6', 'D6:6 B5:2 F#5:4', 'D#6:4 F#6:4 A6:4', 'B5:12');
const HEARTH_A = bars('D5:4 G5:4 Bb5:4 A5:4', 'G5:6 Bb5:2 Eb6:8', 'D6:4 Bb5:4 F5:8', 'A5:6 C6:2 F6:8', 'G5:4 Bb5:4 D6:4 Bb5:4', 'Eb6:8 G5:4 Bb5:4', 'C6:6 A5:2 F5:8', 'G5:12 r:4');
const HEARTH_B = bars('C6:6 Bb5:2 G5:8', 'Bb5:4 D6:4 G6:8', 'F6:6 C6:2 A5:8', 'G5:16');
const VEINS_A = bars('B5:2 D6:2 F#6:2 D6:2 B5:2', 'G5:2 B5:2 D6:2 B5:4', 'F#5:2 A#5:2 C#6:2 F#6:4', 'B5:4 D6:2 F#6:4', 'A5:2 B5:2 D6:2 F#6:2 E6:2', 'D6:6 B5:4', 'E6:2 D6:2 C#6:2 A#5:4', 'B5:10');
const VEINS_B = bars('G6:4 F#6:2 E6:4', 'F#6:4 D6:2 B5:4', 'E6:2 D6:2 B5:2 G5:4', 'F#5:2 A#5:2 C#6:2 F#6:4');
const LAKE_A = bars('C#6:8 A5:4', 'D6:6 F#6:6', 'E6:8 C#6:4', 'B5:12', 'A5:6 C#6:6', 'F#6:8 E6:4', 'D6:6 B5:6', 'C#6:12');
const MANOR_A = bars('G5:4 C6:4 Eb6:4', 'D6:6 B5:2 G5:4', 'C6:4 Eb6:4 G6:4', 'F6:6 Ab5:2 C6:4', 'B5:4 D6:4 G6:4', 'Eb6:6 C6:2 G5:4', 'Ab5:4 C6:4 Eb6:4', 'G5:12');
const CITY_A = bars('F5:6 A5:2 C6:8', 'B5:6 G5:2 D5:8', 'E5:8 G5:4 B5:4', 'C#6:6 A5:2 E5:8', 'D5:4 F5:4 A5:4 C6:4', 'B5:4 G5:4 F5:8', 'E5:6 G5:2 B5:8', 'A5:12 r:4');
const FOUR_A = bars('E5:8 G5:4 B5:8', 'F#5:8 A5:4 D6:8', 'G5:8 B5:4 E6:8', 'F#6:12 C6:8', 'D6:8 B5:4 G5:8', 'C#6:8 E6:4 A6:8', 'F#6:8 D6:4 A5:8', 'E6:20');

const brush = { brush: 'o.o.o.o.o.o.o.o.' };

export const MORE = {
  osseon_dunes: {
    title: 'Dunes of Dust and Marrow', bpm: 76, steps: 12, hall: 0.5, loud: 0.12, feel: 1.5, voices: { lead: 'oboe', pad: 'drone', bass: 'contra', arp: 'koto', counter: 'flute' },
    drums: { frame: { conga: 'x..o..x.o...', brush: 'o.o.o.o.o.o.' }, deep: { gong: 'x...........', conga: 'x.....x.o...' } }, mix: { pad: 0.4 },
    sections: [
      sec('a', 'Dm Eb Dm Cm Eb Dm', DUNE_A, { bass: 'long', arp: 'broken:4:0', drums: 'frame' }),
      sec('b', 'Gm Dm Eb Dm Dm', DUNE_B, { v: { lead: 'flute' }, bass: 'oom', arp: 'roll:2:0', drums: 'deep', hit: 'gong' }),
      sec('a2', 'Dm Eb Dm Cm Eb Dm', DUNE_A, { double: { voice: 'flute', shift: 12, gain: 0.4 }, bass: 'long', arp: 'broken:2:0', drums: 'frame', vol: 1.05 }),
    ],
  },
  osseon_shore: {
    title: 'Calcium Tide', bpm: 66, steps: 12, hall: 0.55, loud: 0.12, feel: 1.4, voices: { lead: 'glassharm', pad: 'strings', bass: 'contra', arp: 'harp', counter: 'cello' },
    drums: { wave: { brush: 'o...x.......', gong: 'x...........' }, ebb: { brush: 'o.o...o.....' } }, mix: { pad: 0.45 },
    sections: [
      sec('a', 'Am F C G Am F E Am', TIDE_A, { bass: 'oom', arp: 'roll:2:0', drums: 'ebb', hit: 'gong' }),
      sec('b', 'F C G Am F E', TIDE_B, { v: { lead: 'violin' }, bass: 'oom', arp: 'roll:2:12', drums: 'wave' }),
      sec('a2', 'Am F C G Am F E Am', TIDE_A, { v: { lead: 'flute' }, double: { voice: 'glassharm', shift: -12, gain: 0.5 }, bass: 'oom', arp: 'roll:2:0', drums: 'wave' }),
    ],
  },
  osseon_gloamhold: {
    title: 'Gloamhold Lanterns', bpm: 84, swing: 0.28, hall: 0.3, loud: 0.13, voices: { lead: 'accordion', pad: 'organ', bass: 'upright', arp: 'pizz', counter: 'oboe' },
    drums: { lamp: { brush: 'o.o.o.o.o.o.o.o.', snap: '....x.......x...', cajon: 'x.......x.....x.' } },
    sections: [
      sec('a', 'F Bb F C F Bb C F', LANTERN_A, { pad: 'stab', stab: [0, 10], bass: 'walk', arp: 'broken:2:0', drums: 'lamp' }),
      sec('b', 'Dm Gm Bb C Dm C', LANTERN_B, { v: { lead: 'oboe' }, counter: bars('F4:16', 'D4:16', 'D4:16', 'C4:16', 'A3:16', 'G3:16'), pad: 'stab', stab: [0, 6, 10], bass: 'walk', arp: 'broken:2:0', drums: 'lamp', hit: 'tamb' }),
      sec('a2', 'F Bb F C F Bb C F', LANTERN_A, { double: { voice: 'pizz', shift: 12, gain: 0.6 }, pad: 'stab', stab: [0, 10], bass: 'walk', arp: 'broken:2:0', drums: 'lamp', vol: 1.05 }),
    ],
  },
  osseon_eastbone: {
    title: 'Eastbone Bazaar', bpm: 118, hall: 0.22, loud: 0.14, voices: { lead: 'oboe', pad: 'accordion', bass: 'upright', arp: 'banjo', counter: 'accordion' },
    drums: { souk: { conga: 'x..x..x.x.x.....', bongo: '..o...o...o.o.o.', tamb: 'o.o.o.o.o.o.o.o.', cowbell: '....o.......o...' } },
    sections: [
      sec('a', 'D Eb D D Gm D Eb D', BAZAAR_A, { pad: 'stab', stab: [0, 6, 10], bass: 'sync', arp: 'broken:2:0', drums: 'souk' }),
      sec('b', 'Gm D Eb D', BAZAAR_B, { v: { lead: 'accordion' }, pad: 'stab', stab: [0, 6, 10], bass: 'sync', arp: 'up:2:0', drums: 'souk', hit: 'crash', fill: true }),
      sec('a2', 'D Eb D D Gm D Eb D', BAZAAR_A, { double: { voice: 'accordion', shift: 0, gain: 0.5 }, pad: 'stab', stab: [0, 6, 10], bass: 'sync', arp: 'broken:2:0', drums: 'souk', fill: true, vol: 1.08 }),
    ],
  },
  osseon_marrowgate: {
    title: 'Marrowgate March', bpm: 104, steps: 8, hall: 0.35, loud: 0.15, fill: 'snare2', voices: { lead: 'horn', pad: 'organ', bass: 'contra', arp: 'pizz', counter: 'strings' },
    drums: { march: { taiko: 'x...x...', snare2: '..o.o.xx' } },
    sections: [
      sec('a', 'Em Em C D Em Am B7 Em', GATE_A, { bass: 'oom', pad: 'whole', drums: 'march', hit: 'boom', vol: 0.95 }),
      sec('b', 'C D Em B7', GATE_B, { v: { lead: 'strings' }, double: { voice: 'horn', shift: -12, gain: 0.6 }, bass: 'oom', pad: 'whole', drums: 'march', fill: true }),
      sec('a2', 'Em Em C D Em Am B7 Em', GATE_A, { double: { voice: 'brass', shift: 0, gain: 0.5 }, bass: 'oom', pad: 'whole', drums: 'march', hit: 'crash', fill: true, vol: 1.08 }),
    ],
  },
  osseon_soulreach: {
    title: 'Soulreach Choir', bpm: 56, steps: 20, hall: 0.72, loud: 0.12, feel: 1.6, voices: { lead: 'choir', pad: 'choir', bass: 'contra', arp: 'glassharm', counter: 'glassharm' },
    drums: {}, mix: { pad: 0.4, counter: 0.5 },
    sections: [
      sec('a', 'Am F Dm E Am', REACH_A, { pad: 'whole', bass: 'long' }),
      sec('b', 'F Am Dm Am F E Am', REACH_B, { counter: bars('F4:20', 'E4:20', 'D4:20', 'C4:20', 'A3:20', 'B3:20', 'A3:20'), pad: 'whole', bass: 'long', vol: 1.05 }),
      sec('a2', 'Am F Dm E Am', REACH_A, { v: { lead: 'glassharm' }, double: { voice: 'choir', shift: -12, gain: 0.5 }, pad: 'whole', bass: 'long' }),
    ],
  },
  osseon_soulsand: {
    title: 'Soulsand Lament', bpm: 50, hall: 0.7, loud: 0.11, feel: 2.4, voices: { lead: 'violin', pad: 'drone', bass: 'contra', arp: 'glass', counter: 'cello' },
    drums: {}, mix: { pad: 0.35 },
    sections: [
      sec('a', 'Dm Bb Gm A Dm Bb A', LAMENT_A, { pad: 'whole', bass: 'long' }),
      sec('b', 'Gm Dm A Dm', LAMENT_B, { v: { lead: 'cello' }, pad: 'whole', bass: 'long', arp: 'broken:8:12', vol: 0.95 }),
    ],
  },
  osseon_acidsea: {
    title: 'The Acid Sea', bpm: 132, steps: 14, hall: 0.3, loud: 0.14, voices: { lead: 'dsaw', pad: 'super', bass: 'moog', arp: 'blip', counter: 'epiano' },
    drums: { acid: { k808: 'x...x...x.x...', hat: '..o...o...o...', cowbell: '.......o......' } },
    sections: [
      sec('a', 'Em Em F Em Em F', ACID_A, { pad: 'pulse', bass: 'sync', arp: 'up:2:0', drums: 'acid' }),
      sec('b', 'C Am F Em', ACID_B, { v: { lead: 'epiano' }, pad: 'pulse', bass: 'sync', arp: 'up:1:0', drums: 'acid', hit: 'crash', fill: true }),
      sec('a2', 'Em Em F Em Em F', ACID_A, { double: { voice: 'dsaw', shift: 12, gain: 0.4 }, pad: 'pulse', bass: 'sync', arp: 'up:2:0', drums: 'acid', fill: true, vol: 1.08 }),
    ],
  },

  tempus_desert: {
    title: 'Sands of the Hourglass', bpm: 108, steps: 14, hall: 0.42, loud: 0.13, voices: { lead: 'oboe', pad: 'super', bass: 'upright', arp: 'koto', counter: 'ocarina' },
    drums: { sand: { conga: 'x...x.....x...', tick: 'x.x.x.x.x.x.x.', tock: '..o...o...o...' } }, mix: { pad: 0.4 },
    sections: [
      sec('a', 'Am Am E Am Dm E', SANDS_A, { pad: 'whole', bass: 'sync', arp: 'broken:2:0', drums: 'sand' }),
      sec('b', 'Dm Am E Am Am', SANDS_B, { v: { lead: 'ocarina' }, pad: 'whole', bass: 'sync', arp: 'up:2:0', drums: 'sand', hit: 'triangle' }),
      sec('a2', 'Am Am E Am Dm E', SANDS_A, { v: { lead: 'ocarina' }, double: { voice: 'oboe', shift: -12, gain: 0.5 }, pad: 'whole', bass: 'sync', arp: 'broken:2:0', drums: 'sand', vol: 1.05 }),
    ],
  },
  tempus_frozen: {
    title: 'Frozen Second', bpm: 48, hall: 0.75, loud: 0.11, feel: 2, voices: { lead: 'dx', pad: 'glassharm', bass: 'drone', arp: 'tubular', counter: 'cello' },
    drums: {}, mix: { pad: 0.4, arp: 0.35 },
    sections: [
      sec('a', 'Cmaj7 D Bm7 Em7 Cmaj7 D', FROZEN_A, { pad: 'whole', bass: 'long', arp: 'broken:8:12', hit: 'gong' }),
      sec('b', 'Am7 Em7 Fmaj7 G', FROZEN_B, { v: { lead: 'glassharm' }, pad: 'whole', bass: 'long', arp: 'ping:8:12' }),
    ],
  },
  ysmere: {
    title: 'A Thousand Clocks, One Waltz', bpm: 112, steps: 12, hall: 0.28, loud: 0.13, voices: { lead: 'accordion', pad: 'strings', bass: 'upright', arp: 'pizz', counter: 'violin' },
    drums: { clocks: { tick: 'x.x.x.x.x.x.', tock: '..o...o...o.', brush: 'o...o...o...' } },
    sections: [
      sec('a', 'G Em C D G Em Am D', CAFE_A, { pad: 'stab', stab: [4, 8], bass: 'oom', arp: 'broken:2:0', drums: 'clocks' }),
      sec('b', 'C G Am D C D', CAFE_B, { v: { lead: 'violin' }, pad: 'stab', stab: [4, 8], bass: 'oom', arp: 'up:2:0', drums: 'clocks', hit: 'triangle' }),
      sec('a2', 'G Em C D G Em Am D', CAFE_A, { double: { voice: 'violin', shift: 12, gain: 0.5 }, pad: 'stab', stab: [4, 8], bass: 'oom', arp: 'broken:2:0', drums: 'clocks', vol: 1.06 }),
    ],
  },
  ysmere_tower: {
    title: 'The Archive Spire', bpm: 80, steps: 20, hall: 0.5, loud: 0.12, voices: { lead: 'piano', pad: 'strings', bass: 'cello', arp: 'nylon', counter: 'violin' },
    drums: { tolls: { triangle: 'x...............o...', tick: 'x...x...x...x...x...' } },
    sections: [
      sec('a', 'Dm7 G Am7 Dm7 Bbmaj7 C Dm7 A', SPIRE_A, { pad: 'whole', bass: 'long', arp: 'up:4:0', drums: 'tolls' }),
      sec('b', 'Gm7 C Fmaj7 Bbmaj7 A', SPIRE_B, { v: { lead: 'violin' }, pad: 'whole', bass: 'oom', arp: 'ping:4:0', drums: 'tolls', hit: 'gong', vol: 1.05 }),
    ],
  },

  gambit_gardens: {
    title: 'Hedge of Knights', bpm: 92, steps: 12, hall: 0.3, loud: 0.12, voices: { lead: 'harp', pad: 'strings', bass: 'cello', arp: 'pizz', counter: 'oboe' },
    drums: { garden: { triangle: 'x.....o.....', wood: '....o...o...' } },
    sections: [
      sec('a', 'C G Am Em F C G C', GARDEN_A, { pad: 'stab', stab: [6], bass: 'oom', arp: 'roll:2:-12', drums: 'garden' }),
      sec('b', 'F C G C', GARDEN_B, { v: { lead: 'oboe' }, pad: 'stab', stab: [0, 6], bass: 'oom', arp: 'roll:2:-12', drums: 'garden', vol: 1.05 }),
      sec('a2', 'C G Am Em F C G C', GARDEN_A, { double: { voice: 'oboe', shift: 12, gain: 0.35 }, pad: 'stab', stab: [6], bass: 'oom', arp: 'roll:2:-12', drums: 'garden' }),
    ],
  },
  gambit_cathedral: {
    title: "The Bishop's Cathedral", bpm: 58, hall: 0.8, loud: 0.12, feel: 1.5, voices: { lead: 'organ', pad: 'choir', bass: 'contra', arp: 'tubular', counter: 'glassharm' },
    drums: {}, mix: { pad: 0.45, arp: 0.4 },
    sections: [
      sec('a', 'Dm Gm A Dm Bb F C A', NAVE_A, { pad: 'whole', bass: 'long', arp: 'broken:8:12', hit: 'gong' }),
      sec('b', 'Gm A Bb A', NAVE_B, { v: { lead: 'choir' }, pad: 'whole', bass: 'long', arp: 'ping:8:12', vol: 1.05 }),
    ],
  },
  gambit_court: {
    title: 'Court of Rooks', bpm: 126, steps: 12, hall: 0.3, loud: 0.13, voices: { lead: 'horn', pad: 'strings', bass: 'cello', arp: 'harp', counter: 'violin' },
    drums: { court: { wood: 'x...x...x...', timpani: 'x...........' } },
    sections: [
      sec('a', 'Gm D Gm Cm D Gm Eb D', MINUET_A, { pad: 'stab', stab: [4, 8], bass: 'oom', drums: 'court' }),
      sec('b', 'Bb F Cm D', MINUET_B, { v: { lead: 'violin' }, pad: 'stab', stab: [4, 8], bass: 'oom', arp: 'roll:2:0', drums: 'court', hit: 'crash' }),
      sec('a2', 'Gm D Gm Cm D Gm Eb D', MINUET_A, { double: { voice: 'violin', shift: 12, gain: 0.5 }, pad: 'stab', stab: [4, 8], bass: 'oom', arp: 'roll:2:0', drums: 'court', fill: true, vol: 1.08 }),
    ],
  },
  gambit_wastes: {
    title: 'Endgame Wastes', bpm: 52, hall: 0.7, loud: 0.11, feel: 2, voices: { lead: 'piano', pad: 'drone', bass: 'sub', arp: 'dx', counter: 'cello' },
    drums: {}, mix: { pad: 0.35, arp: 0.35 },
    sections: [
      sec('a', 'Am Em F Dm', WASTE_A, { pad: 'whole', bass: 'long', arp: 'broken:8:12' }),
      sec('b', 'F C Dm Am', WASTE_B, { counter: bars('F4:16', 'E4:16', 'D4:16', 'C4:16'), pad: 'whole', bass: 'long', arp: 'broken:8:12' }),
    ],
  },

  circuitra_online: {
    title: 'System Online', bpm: 152, hall: 0.16, loud: 0.15, pump: 0.4, fill: 'snare2', voices: { lead: 'dsaw', pad: 'super', bass: 'moog', arp: 'chip', counter: 'epiano' },
    drums: { brk: { k808: 'x..x......x..x..', snare2: '....x.......x.x.', hat: 'o.o.o.o.oo.o.o.o', cowbell: '.......o........' }, lite: { k808: 'x.....x...x.....', snap: '....x.......x...' } },
    sections: [
      sec('intro', 'Am Am F E', null, { pad: 'pulse', bass: 'sync', arp: 'up:1:0', drums: 'lite', vol: 0.85 }),
      sec('a', 'Am Am F G Am Am F E', ONLINE_A, { pad: 'pulse', bass: 'sync', arp: 'up:2:0', drums: 'brk', hit: 'crash' }),
      sec('b', 'Dm Am G E', ONLINE_B, { v: { lead: 'epiano' }, double: { voice: 'dsaw', shift: 12, gain: 0.35 }, pad: 'pulse', bass: 'sync', arp: 'up:1:0', drums: 'brk', fill: true, riser: true }),
      sec('a2', 'Am Am F G Am Am F E', ONLINE_A, { double: { voice: 'dsaw', shift: 12, gain: 0.5 }, pad: 'pulse', bass: 'sync', arp: 'up:1:0', drums: 'brk', hit: 'crash', fill: true, vol: 1.1 }),
    ],
  },
  circuitra_swarm: {
    title: 'A Million Small Hands', bpm: 160, steps: 20, hall: 0.18, loud: 0.15, voices: { lead: 'chip', pad: 'super', bass: 'moog', arp: 'chip', counter: 'dsaw' },
    drums: { swarm: { k808: 'x...x...x...x.x.x...', hat: 'oxoxoxoxoxoxoxoxoxox', snap: '....x.......x...x...' } },
    sections: [
      sec('a', 'Em F Em F Dm Em', SWARM_A, { pad: 'pulse', bass: 'gallop', arp: 'up:1:12', drums: 'swarm' }),
      sec('b', 'Am Em C B', SWARM_B, { v: { lead: 'dsaw' }, pad: 'pulse', bass: 'gallop', arp: 'up:1:0', drums: 'swarm', hit: 'crash', fill: true, riser: true }),
      sec('a2', 'Em F Em F Dm Em', SWARM_A, { double: { voice: 'chip', shift: 12, gain: 0.7 }, pad: 'pulse', bass: 'gallop', arp: 'up:1:12', drums: 'swarm', fill: true, vol: 1.1 }),
    ],
  },
  circuitra_swarmfield: {
    title: 'Rebuilding Itself', bpm: 100, hall: 0.28, loud: 0.12, feel: 0.6, voices: { lead: 'marimba', pad: 'super', bass: 'upright', arp: 'vibes', counter: 'kalimba' },
    drums: { tick: { tick: 'x.x.x.x.x.x.x.x.' } }, mix: { pad: 0.3, counter: 0.7 },
    sections: [
      sec('a', 'C G Am F C G F G', FIELD_A, { counter: FIELD_C, pad: 'whole', bass: 'oom', arp: 'ping:4:12', drums: 'tick' }),
      sec('b', 'C G Am F C G F G', FIELD_A, { v: { lead: 'vibes', counter: 'marimba' }, counter: FIELD_C, pad: 'whole', bass: 'oom', arp: 'up:2:12', drums: 'tick', vol: 1.05 }),
    ],
  },
  circuitra_swarmcore: {
    title: 'The Core Hums', bpm: 56, hall: 0.6, loud: 0.11, voices: { lead: 'glassharm', pad: 'drone', bass: 'drone', arp: 'dx', counter: 'dsaw' },
    drums: { thrum: { k808: 'x...............' } }, mix: { pad: 0.4, arp: 0.3 },
    sections: [
      sec('a', 'Em Cmaj7 Am7 Em Cmaj7 B', CORE_A, { pad: 'whole', bass: 'long', arp: 'up:4:12', drums: 'thrum' }),
    ],
  },

  doodlum: {
    title: 'Notebook Margins', bpm: 116, swing: 0.25, hall: 0.2, loud: 0.13, voices: { lead: 'steel', pad: 'accordion', bass: 'upright', arp: 'banjo', counter: 'ocarina' },
    drums: { scribble: { cajon: 'x.......x...x...', snap: '....x.......x...', tamb: 'o.o.o.o.o.o.o.o.' } },
    sections: [
      sec('a', 'G C D G Em C D G', MARGIN_A, { pad: 'stab', stab: [6, 10], bass: 'walk', arp: 'broken:2:0', drums: 'scribble' }),
      sec('b', 'C G D G', MARGIN_B, { v: { lead: 'ocarina' }, pad: 'stab', stab: [6, 10], bass: 'walk', arp: 'broken:2:0', drums: 'scribble', hit: 'tamb', fill: true }),
      sec('a2', 'G C D G Em C D G', MARGIN_A, { double: { voice: 'banjo', shift: 12, gain: 0.5 }, pad: 'stab', stab: [6, 10], bass: 'walk', arp: 'broken:2:0', drums: 'scribble', vol: 1.06 }),
    ],
  },
  doodlum_hills: {
    title: 'Pencil-Line Hills', bpm: 132, hall: 0.2, loud: 0.12, voices: { lead: 'pizz', pad: 'strings', bass: 'upright', arp: 'marimba', counter: 'flute' },
    drums: { skip: { cajon: 'x.....x.....x...', wood: '..o...o...o...o.' } },
    sections: [
      sec('a', 'C Am F G C Am F G', PENCIL_A, { pad: 'stab', stab: [0, 6], bass: 'walk', arp: 'broken:2:0', drums: 'skip' }),
      sec('b', 'F G Em Am Dm G', PENCIL_B, { v: { lead: 'marimba' }, pad: 'stab', stab: [0, 6], bass: 'walk', arp: 'up:2:0', drums: 'skip', fill: true }),
      sec('a2', 'C Am F G C Am F G', PENCIL_A, { double: { voice: 'flute', shift: 12, gain: 0.4 }, pad: 'stab', stab: [0, 6], bass: 'walk', arp: 'broken:2:0', drums: 'skip', vol: 1.05 }),
    ],
  },
  doodlum_marsh: {
    title: 'Watercolour Drift', bpm: 70, steps: 12, hall: 0.55, loud: 0.12, voices: { lead: 'vibes', pad: 'super', bass: 'upright', arp: 'nylon', counter: 'ocarina' },
    drums: { drops: { brush: 'o...o...o...', triangle: 'x...........' } }, mix: { pad: 0.4 },
    sections: [
      sec('a', 'Fmaj7 G Am7 Fmaj7 G C', MARSH_A, { pad: 'whole', bass: 'long', arp: 'roll:2:12', drums: 'drops' }),
      sec('b', 'Dm7 Am7 Bb G F', MARSH_B, { v: { lead: 'glassharm' }, pad: 'whole', bass: 'long', arp: 'roll:2:12', drums: 'drops' }),
      sec('a2', 'Fmaj7 G Am7 Fmaj7 G C', MARSH_A, { v: { lead: 'ocarina' }, pad: 'whole', bass: 'long', arp: 'roll:2:12', drums: 'drops', vol: 1.04 }),
    ],
  },
  doodlum_ink: {
    title: 'Ink River Blues', bpm: 62, steps: 12, swing: 0.2, hall: 0.3, loud: 0.12, feel: 1.5, voices: { lead: 'piano', pad: 'organ', bass: 'upright', arp: 'epiano', counter: 'oboe' },
    drums: { slow: { brush: 'x..o..x..o..', cajon: 'x.....o.....' } }, mix: { pad: 0.35 },
    sections: [
      sec('a', 'Am Am Am Am Dm Dm Am Am E7 Dm Am E7', INK_A, { pad: 'whole', bass: 'walk', drums: 'slow' }),
      sec('a2', 'Am Am Am Am Dm Dm Am Am E7 Dm Am E7', INK_A, { v: { lead: 'oboe' }, double: { voice: 'piano', shift: -12, gain: 0.5 }, pad: 'whole', bass: 'walk', drums: 'slow', vol: 1.05 }),
    ],
  },
  doodlum_origami: {
    title: 'Paper Crane Waltz', bpm: 138, steps: 12, hall: 0.3, loud: 0.12, voices: { lead: 'koto', pad: 'strings', bass: 'upright', arp: 'box', counter: 'flute' },
    drums: { fold: { wood: 'x.....o.....' } },
    sections: [
      sec('a', 'D A Bm G D A G D', CRANE_A, { pad: 'stab', stab: [4, 8], bass: 'oom', arp: 'roll:2:12', drums: 'fold' }),
      sec('b', 'G D A Bm', CRANE_B, { v: { lead: 'box' }, pad: 'stab', stab: [4, 8], bass: 'oom', arp: 'roll:2:12', drums: 'fold', hit: 'triangle' }),
      sec('a2', 'D A Bm G D A G D', CRANE_A, { double: { voice: 'flute', shift: 12, gain: 0.4 }, pad: 'stab', stab: [4, 8], bass: 'oom', arp: 'roll:2:12', drums: 'fold', vol: 1.04 }),
    ],
  },
  doodlum_splatter: {
    title: 'Splatter Plains Stomp', bpm: 124, hall: 0.15, loud: 0.14, voices: { lead: 'banjo', pad: 'accordion', bass: 'upright', arp: 'steel', counter: 'accordion' },
    drums: { stomp: { cajon: 'x...x...x...x...', clap: '....x.......x...', tamb: 'o.o.o.o.o.o.o.oo' } },
    sections: [
      sec('a', 'E A B E E A B E', STOMP_A, { pad: 'stab', stab: [2, 6, 10, 14], bass: 'oom', drums: 'stomp' }),
      sec('b', 'C#m A B E', STOMP_B, { v: { lead: 'steel' }, pad: 'stab', stab: [2, 6, 10, 14], bass: 'oom', drums: 'stomp', hit: 'crash', fill: true }),
      sec('a2', 'E A B E E A B E', STOMP_A, { double: { voice: 'accordion', shift: 0, gain: 0.5 }, pad: 'stab', stab: [2, 6, 10, 14], bass: 'oom', drums: 'stomp', fill: true, vol: 1.08 }),
    ],
  },
  doodlum_gallery: {
    title: 'Gallery After Hours', bpm: 76, swing: 0.3, hall: 0.4, loud: 0.12, voices: { lead: 'vibes', pad: 'epiano', bass: 'upright', arp: 'pizz', counter: 'oboe' },
    drums: { late: { brush: 'o.o.o.o.o.o.o.o.', snap: '....x.......x...' } },
    sections: [
      sec('a', 'Dm7 G Cmaj7 Fmaj7 Bm7b5 E Am7 A', GALLERY_A, { pad: 'stab', stab: [0, 10], bass: 'walk', drums: 'late' }),
      sec('a2', 'Dm7 G Cmaj7 Fmaj7 Bm7b5 E Am7 A', GALLERY_A, { v: { lead: 'oboe' }, pad: 'stab', stab: [0, 10], bass: 'walk', drums: 'late', vol: 1.04 }),
    ],
  },

  flesheng: {
    title: 'Pulse of the Living Ground', bpm: 88, steps: 12, hall: 0.35, loud: 0.13, voices: { lead: 'accordion', pad: 'choir', bass: 'contra', arp: 'blip', counter: 'choir' },
    drums: { beat: { heart: 'x.....x.o...', cajon: '..o...o.o...', drip: '.....o.....o' } },
    sections: [
      sec('a', 'Em Am Em B7 C Em', FLESH_A, { pad: 'whole', bass: 'oom', arp: 'roll:2:0', drums: 'beat' }),
      sec('b', 'Am D Bm B7 Em', FLESH_B, { v: { lead: 'choir' }, pad: 'whole', bass: 'oom', arp: 'roll:2:0', drums: 'beat' }),
      sec('a2', 'Em Am Em B7 C Em', FLESH_A, { double: { voice: 'blip', shift: 12, gain: 0.4 }, pad: 'whole', bass: 'oom', arp: 'roll:2:0', drums: 'beat', vol: 1.05 }),
    ],
  },
  flesheng_village: {
    title: 'Hearth of the Fleshfolk', bpm: 76, hall: 0.3, loud: 0.12, voices: { lead: 'ocarina', pad: 'organ', bass: 'cello', arp: 'banjo', counter: 'choir' },
    drums: { hearth: { cajon: 'x.......x.....x.', brush: 'o.o.o.o.o.o.o.o.', tamb: '....o.......o...' } },
    sections: [
      sec('a', 'Gm Eb Bb F Gm Eb F Gm', HEARTH_A, { pad: 'whole', bass: 'oom', arp: 'broken:2:0', drums: 'hearth' }),
      sec('b', 'Cm Gm F Gm', HEARTH_B, { v: { lead: 'accordion' }, pad: 'whole', bass: 'oom', arp: 'broken:2:0', drums: 'hearth' }),
      sec('a2', 'Gm Eb Bb F Gm Eb F Gm', HEARTH_A, { double: { voice: 'choir', shift: 12, gain: 0.4 }, pad: 'whole', bass: 'oom', arp: 'broken:2:0', drums: 'hearth', vol: 1.04 }),
    ],
  },
  corona_veins: {
    title: 'Running Red', bpm: 144, steps: 10, hall: 0.25, loud: 0.14, voices: { lead: 'violin', pad: 'strings', bass: 'moog', arp: 'pluck', counter: 'oboe' },
    drums: { run: { heart: 'x....x....', tom: '..o...o.o.', hat: 'o.o.o.o.o.' } },
    sections: [
      sec('a', 'Bm G F# Bm Bm G F# Bm', VEINS_A, { pad: 'pulse', bass: 'pulse', arp: 'up:2:0', drums: 'run' }),
      sec('b', 'Em Bm G F#', VEINS_B, { v: { lead: 'oboe' }, pad: 'pulse', bass: 'pulse', arp: 'up:1:0', drums: 'run', hit: 'crash', fill: true }),
      sec('a2', 'Bm G F# Bm Bm G F# Bm', VEINS_A, { double: { voice: 'violin', shift: 12, gain: 0.45 }, pad: 'pulse', bass: 'pulse', arp: 'up:2:0', drums: 'run', fill: true, vol: 1.08 }),
    ],
  },
  vigil_lake: {
    title: 'Weeping Beds', bpm: 60, steps: 12, hall: 0.7, loud: 0.11, feel: 1.5, voices: { lead: 'glassharm', pad: 'super', bass: 'drone', arp: 'dx', counter: 'cello' },
    drums: { drip: { drip: '....o.......', triangle: '..........o.' } }, mix: { pad: 0.4, arp: 0.35 },
    sections: [
      sec('a', 'F#m D A E F#m D Bm C#', LAKE_A, { pad: 'whole', bass: 'long', arp: 'broken:4:12', drums: 'drip' }),
    ],
  },
  hollowhall_manor: {
    title: "Knock Knock Who's Dead?", bpm: 72, steps: 12, hall: 0.55, loud: 0.12, voices: { lead: 'box', pad: 'organ', bass: 'contra', arp: 'glassharm', counter: 'cello' },
    drums: { knock: { tick: 'x.....x.....', wood: '..........o.' } }, mix: { pad: 0.4 },
    sections: [
      sec('a', 'Cm G Cm Fm G Cm Ab G', MANOR_A, { pad: 'whole', bass: 'oom', arp: 'roll:2:12', drums: 'knock' }),
      sec('a2', 'Cm G Cm Fm G Cm Ab G', MANOR_A, { v: { lead: 'glassharm' }, double: { voice: 'box', shift: 12, gain: 0.6 }, pad: 'whole', bass: 'oom', arp: 'roll:2:12', drums: 'knock', vol: 1.03 }),
    ],
  },
  null_city: {
    title: 'Lanternhold After Dark', bpm: 72, swing: 0.3, hall: 0.4, loud: 0.12, voices: { lead: 'dx', pad: 'epiano', bass: 'upright', arp: 'pizz', counter: 'oboe' },
    drums: { late: { brush: 'o.o.o.o.o.o.o.o.', snap: '....x.......x...' } },
    sections: [
      sec('a', 'Dm7 G Cmaj7 A Dm7 G Em7 A', CITY_A, { pad: 'stab', stab: [0, 10], bass: 'walk', drums: 'late' }),
      sec('a2', 'Dm7 G Cmaj7 A Dm7 G Em7 A', CITY_A, { v: { lead: 'oboe' }, pad: 'stab', stab: [0, 10], bass: 'walk', drums: 'late', vol: 1.04 }),
    ],
  },
  tesseron: {
    title: 'Four Dimensions of Quiet', bpm: 96, steps: 20, hall: 0.45, loud: 0.12, voices: { lead: 'dx', pad: 'glassharm', bass: 'upright', arp: 'marimba', counter: 'cello' },
    drums: { fold: { conga: 'x.....x...x.........', cowbell: '..o.o...o.o...o.o.o.' } }, mix: { pad: 0.4 },
    sections: [
      sec('a', 'Cmaj7 D Em7 F#m7b5 G A7 D C', FOUR_A, { pad: 'whole', bass: 'sync', arp: 'broken:4:0', drums: 'fold' }),
      sec('a2', 'Cmaj7 D Em7 F#m7b5 G A7 D C', FOUR_A, { v: { lead: 'glassharm' }, pad: 'whole', bass: 'sync', arp: 'up:2:0', drums: 'fold', vol: 1.05 }),
    ],
  },
};
