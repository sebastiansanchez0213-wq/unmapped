// THE PIECES (web only): music written out by hand, tune by tune, for the places that are heard most. Everywhere else
// the game still writes its own (composer.js). Notation: see score.js. Lengths are sixteenths (4 is a beat).
// Every piece is a loop: the last bar leads back into the first.

const bars = (...b) => b.join(' | ');

const HZ_A = bars('E5:8 G5:4 B5:4', 'C6:8 B5:4 G5:4', 'D6:8 B5:4 G5:4', 'F#5:8 A5:4 D6:4', 'E5:8 G5:4 B5:4', 'C6:6 B5:2 G5:8', 'A5:8 C6:4 E6:4', 'D#6:8 B5:8');
const BULW_B = bars('G5:2 G5:2 G5:4 A#5:8', 'G#5:4 G5:4 F5:8', 'D#5:2 D#5:2 D#5:4 G5:8', 'F5:4 D5:4 B4:8', 'C6:4 A#5:4 G5:8', 'G#5:4 F5:4 C5:8', 'D#5:4 F5:4 G5:4 G#5:4', 'G5:12 r:4');
const CR_B = bars('F6:6 E6:2 D6:8', 'D6:4 C6:2 A#5:2 D6:8', 'C6:6 A5:2 F5:8', 'G5:4 C6:4 E6:8', 'A6:4 F6:4 D6:8', 'F6:4 D6:4 A#5:8', 'G6:4 F6:4 D6:4 A#5:4', 'A5:12 r:4');
const SQ_B = bars('E6:4 E6:2 D6:2 C6:8', 'A5:2 B5:2 C6:2 D6:2 E6:8', 'C6:4 C6:2 A5:2 F5:8', 'G#5:4 B5:4 E6:8', 'A6:4 G6:2 E6:2 C6:8', 'D6:4 F6:4 A5:8', 'C6:2 D6:2 E6:2 F6:2 E6:4 C6:4', 'E6:12 r:4');
const BULW_A = bars('C5:4 C5:2 D#5:2 G5:8', 'G5:4 F5:2 D#5:2 C5:8', 'D#5:4 D#5:2 F5:2 G#5:8', 'G5:6 F5:2 D5:4 B4:4', 'C5:4 C5:2 D#5:2 G5:8', 'F5:4 G#5:4 C6:8', 'G#5:4 G5:4 D#5:4 F5:4', 'D5:8 G5:4 B4:4');
const HZ_B = bars('B5:6 G5:2 E5:8', 'G5:4 C6:4 E6:8', 'D6:6 B5:2 G5:8', 'A5:4 F#5:4 D5:8', 'E6:8 B5:4 G5:4', 'E6:4 G5:4 C6:8', 'C6:6 A5:2 E5:8', 'B5:12 r:4');
const VT_B = bars('D6:4 D6:2 D#6:2 F6:8', 'G6:4 F6:4 D6:8', 'D#6:4 D6:2 A#5:2 G5:8', 'A5:4 C6:4 F6:8', 'G6:2 G6:2 F6:2 D#6:2 D6:8', 'C6:4 D#6:4 G6:8', 'G6:4 F6:2 D#6:2 D6:4 A#5:4', 'G5:12 r:4');
const CR_A = bars('D6:4 A5:4 F5:4 A5:4', 'D6:4 C6:4 A#5:8', 'C6:4 A5:4 F5:8', 'E6:4 C6:4 G5:8', 'D6:4 A5:4 F5:4 D6:4', 'F6:4 D6:4 A#5:8', 'G5:4 A#5:4 D6:4 G6:4', 'E6:4 C#6:4 A5:8');
const SQ_A = bars('A5:2 C6:2 E6:2 C6:2 A5:2 C6:2 E6:4', 'E6:2 D6:2 C6:2 D6:2 E6:8', 'F5:2 A5:2 C6:2 A5:2 F5:2 A5:2 C6:4', 'G#5:2 B5:2 E6:2 B5:2 G#5:4 B5:4', 'A5:2 C6:2 E6:2 C6:2 A5:2 E5:2 A5:4', 'D6:4 C6:2 A5:2 F5:4 A5:4', 'F6:2 E6:2 D6:2 C6:2 A5:8', 'G#5:6 B5:2 E6:8');
const VT_A = bars('G5:2 G5:2 A#5:2 D6:2 G5:2 A#5:2 D6:4', 'D6:2 C6:2 A#5:2 G5:2 D5:8', 'D#5:2 G5:2 A#5:2 G5:2 D#5:2 G5:2 A#5:4', 'F5:2 A5:2 C6:2 A5:2 F5:8', 'G5:2 A#5:2 D6:2 A#5:2 G5:2 D6:2 G6:4', 'C6:2 D#6:2 G6:4 D#6:2 C6:2 G5:2 r:2', 'D#6:4 D6:4 A#5:4 G5:4', 'F6:4 D6:4 A5:8');

// ======================================================================= the title: Unmapped
const TITLE_A = bars(
  'F#5:4 A5:6 G5:2 F#5:4', 'E5:4 C#5:4 E5:8', 'D5:4 F#5:6 B5:2 A5:4', 'G5:8 F#5:4 E5:4',
  'F#5:4 A5:6 G5:2 F#5:4', 'E5:4 A5:6 C#6:2 B5:4', 'B5:6 A5:2 G5:4 F#5:4', 'E5:12 r:4');
const TITLE_B = bars(
  'B5:4 D6:6 B5:2 A5:4', 'A5:4 F#5:4 A5:8', 'G5:4 B5:6 E6:2 D6:4', 'C#6:8 E6:4 D6:2 C#6:2',
  'D6:6 B5:2 G5:4 B5:4', 'A5:4 F#5:2 A5:2 D6:8', 'E6:6 D6:2 B5:4 A5:4', 'C#6:12 r:4');

// ======================================================================= space: drifting
const SPACE_A = bars('E5:10 C#5:6', 'B4:6 F#5:10', 'A5:12 G#5:2 F#5:2', 'F#5:8 A5:4 E5:4', 'C#6:6 B5:2 A5:8', 'B5:8 F#5:4 E5:4', 'A5:6 F#5:2 D5:8', 'G#5:12 B5:4');
const SPACE_B = bars('C#6:6 E6:2 C#6:8', 'A5:8 F#5:4 A5:4', 'E6:12 C#6:4', 'B5:6 G#5:2 E5:8', 'C#6:4 E6:4 A6:8', 'F#6:8 E6:4 C#6:4', 'D6:6 C#6:2 B5:8', 'G#5:16');

// ======================================================================= the Primer: a school day
const PRIMER_A = bars(
  'E5:2 G5:2 E5:2 C5:2 D5:4 E5:4', 'B4:2 D5:2 G5:4 F5:2 D5:2 B4:4', 'C5:2 E5:2 A5:4 G5:2 E5:2 C5:4', 'A4:2 C5:2 F5:4 E5:2 C5:2 A4:4',
  'E5:2 G5:2 C6:4 B5:2 G5:2 E5:4', 'D5:2 G5:2 B5:4 A5:2 G5:2 D5:4', 'C5:2 F5:2 A5:4 G5:2 F5:2 C5:4', 'D5:4 G5:4 B5:4 D6:4');
const PRIMER_B = bars(
  'E6:6 D6:2 C6:8', 'A5:6 C6:2 F6:8', 'G5:4 E6:4 D6:4 C6:4', 'B5:6 D6:2 G6:8',
  'E6:6 D6:2 C6:4 E6:4', 'F6:4 E6:2 D6:2 C6:8', 'D6:6 B5:2 G5:4 A5:4', 'C6:12 r:4');

// ======================================================================= victory
const VICTORY_A = bars('G4:4 C5:4 E5:6 G5:2', 'A5:6 G5:2 F5:4 A5:4', 'G5:4 E5:4 C5:4 E5:4', 'F5:4 A5:4 C6:8', 'B5:6 A5:2 G5:4 D5:4', 'C6:6 B5:2 A5:4 E5:4', 'D6:4 B5:4 G5:4 B5:4', 'C6:12 r:4');
const VICTORY_B = bars('C6:6 A5:2 F5:4 A5:4', 'E6:6 C6:2 G5:8', 'B5:4 D6:4 G6:8', 'E6:6 C6:2 A5:8', 'A5:4 C6:4 F6:8', 'G6:6 E6:2 C6:8', 'D6:4 F6:4 E6:4 D6:4', 'C6:16');

// ======================================================================= Osseon, the bone plains
const BONE_A = bars('B4:6 E5:2 G5:4 F5:4', 'A5:6 G5:2 F5:4 C5:4', 'E5:4 G5:4 B5:4 G5:4', 'F5:6 E5:2 D5:8', 'B4:6 E5:2 G5:4 B5:4', 'C6:6 B5:2 A5:4 F5:4', 'D6:6 B5:2 G5:4 D5:4', 'F5:8 E5:8');
const BONE_B = bars('E6:6 C6:2 A5:8', 'D6:6 B5:2 G5:8', 'C6:6 A5:2 F5:8', 'G5:4 B5:4 E6:8', 'C6:4 E6:4 A6:8', 'B5:4 D6:4 G6:8', 'F6:6 E6:2 C6:8', 'G#5:6 B5:2 E6:8');

// ======================================================================= Osseon, the boss
const WAR_A = bars(
  'E5:3 E5:1 G5:4 B5:4 A5:2 G5:2', 'G5:3 G5:1 E5:4 C6:4 B5:2 A5:2', 'A5:3 A5:1 C6:4 E6:4 D6:2 C6:2', 'D#6:4 F#6:4 B5:4 A5:4',
  'E5:3 E5:1 G5:4 B5:4 E6:4', 'G6:4 E6:4 C6:4 G5:4', 'F#6:6 A5:2 D6:8', 'B5:2 D#6:2 F#6:2 A6:2 G6:4 F#6:4');
const WAR_B = bars('C6:6 E6:2 G6:8', 'D6:6 F#6:2 A6:8', 'G6:4 B6:4 E6:8', 'D#6:4 F#6:4 A6:4 F#6:4', 'E6:4 G6:4 C6:8', 'A5:4 D6:4 F#6:8', 'F#6:6 D#6:2 B5:8', 'A5:2 B5:2 D#6:2 F#6:2 A6:8');

// ======================================================================= Tempus, the clock
const TIME_A = bars(
  'D5:2 F5:2 A5:4 G5:2 F5:2 E5:4', 'D5:2 G5:2 B5:4 A5:2 G5:2 D5:4', 'F5:2 A5:2 C6:4 B5:2 A5:2 F5:4', 'E5:2 G5:2 C6:4 G5:2 E5:2 C5:4',
  'D5:2 F5:2 A5:4 C6:4 D6:4', 'B5:4 G5:4 D5:4 G5:4', 'A5:4 F5:4 C5:4 F5:4', 'E5:4 G5:4 C6:8');
const TIME_B = bars('E6:6 C6:2 A5:8', 'G5:6 B5:2 E6:8', 'A5:4 C6:4 F6:8', 'D6:6 B5:2 G5:8', 'C6:4 E6:4 A6:8', 'F6:6 D6:2 A5:8', 'B5:4 D6:4 G6:8', 'E6:12 r:4');
const TIME_COUNTER = bars('A4:16', 'G4:16', 'F4:16', 'E4:16', 'C5:16', 'D5:16', 'B4:16', 'C5:16');

// ======================================================================= Gambit, a chess game in a garden
const GAMBIT_A = bars('A5:4 C6:2 B5:2 A5:4 E5:4', 'F5:4 A5:2 G5:2 F5:4 D5:4', 'G#5:4 B5:2 A5:2 G#5:4 E5:4', 'A5:8 C6:4 E6:4', 'A5:4 C6:2 B5:2 A5:4 F5:4', 'D6:4 F6:2 E6:2 D6:4 A5:4', 'G#5:2 B5:2 D6:4 C6:2 B5:2 G#5:4', 'A5:12 r:4');
const GAMBIT_B = bars('E6:6 G6:2 C6:8', 'D6:6 B5:2 G5:8', 'C6:4 E6:4 A6:8', 'G#5:4 B5:4 E6:8', 'A5:4 C6:4 F6:8', 'G5:4 C6:4 E6:8', 'D6:6 B5:2 G#5:8', 'E5:4 A5:4 C6:8');

// ======================================================================= Gambit, the duel
const DUEL_A = bars('A5:6 r:2 E5:2 A5:2 C6:4', 'A5:6 r:2 F5:2 A5:2 C6:4', 'D6:6 r:2 A5:2 D6:2 F6:4', 'G#5:4 B5:4 D6:4 B5:4', 'C6:6 r:2 B5:2 A5:2 E5:4', 'F6:6 r:2 E6:2 C6:2 A5:4', 'G#5:2 B5:2 E6:4 D6:4 B5:4', 'E6:2 D6:2 B5:2 G#5:2 E5:8');
const DUEL_B = bars('D6:4 F6:4 A6:8', 'C6:4 E6:4 A6:8', 'B5:4 D6:4 F6:8', 'G#5:4 B5:4 E6:8', 'F6:6 E6:2 D6:8', 'E6:6 C6:2 A5:8', 'B5:2 D6:2 G#5:4 B5:2 E6:2 G#6:4', 'A5:8 E5:8');

// ======================================================================= Circuitra, a machine at night
const CIRC_A = bars('B5:4 E6:4 D6:2 B5:2 G5:4', 'C6:4 E6:4 D6:2 C6:2 G5:4', 'B5:4 D6:4 G6:4 D6:4', 'A5:4 D6:4 F#6:4 A6:4', 'B5:4 E6:4 G6:2 F#6:2 E6:4', 'G6:4 E6:4 C6:8', 'D6:4 F#6:4 A6:4 F#6:4', 'A5:8 D6:4 r:4');
const CIRC_B = bars('A5:4 C6:4 E6:8', 'G5:4 B5:4 E6:8', 'G5:4 C6:4 E6:8', 'F#5:4 A5:4 D6:8', 'C6:2 E6:2 A6:4 G6:4 E6:4', 'E6:4 G6:4 B6:4 G6:4', 'F#6:4 A6:4 F#6:8', 'D6:12 r:4');

// ======================================================================= Vigil, a quiet that listens
const VIGIL_A = bars('G5:8 E5:4 G5:4', 'F#5:6 A5:2 D6:8', 'E5:6 C6:2 A5:8', 'G5:6 B5:2 E6:8', 'E6:8 D6:4 C6:4', 'D6:6 F#6:2 A6:8', 'F#6:6 D6:2 B5:8', 'B5:12 G5:4');
const VIGIL_B = bars('C6:6 E6:2 A6:8', 'G6:6 E6:2 B5:8', 'G5:4 C6:4 E6:8', 'F#6:6 A6:2 D6:8', 'E6:6 C6:2 A5:8', 'B5:6 G5:2 E5:8', 'A5:4 D6:4 F#6:8', 'G5:12 r:4');

// ======================================================================= Null, what is left
const NULL_A = bars('A4:6 D5:2 F5:8', 'D5:8 A4:8', 'G4:6 Bb4:2 D5:8', 'C#5:8 E5:8', 'F5:6 E5:2 D5:8', 'F5:8 D5:4 Bb4:4', 'D5:6 C5:2 Bb4:8', 'A4:16');
const NULL_B = bars('Bb5:8 G5:4 D5:4', 'A5:8 F5:4 D5:4', 'D6:8 Bb5:4 F5:4', 'E5:6 G5:2 C#6:8', 'G5:6 Bb5:2 D6:8', 'F5:6 A5:2 D6:8', 'F6:8 D6:4 Bb5:4', 'A5:12 r:4');

// ======================================================================= Corona, the muscle
const MUSCLE_A = bars('E4:8 G4:4 B4:4', 'A4:6 C5:2 E5:8', 'D#5:4 F#5:4 B4:8', 'E5:12 D5:4', 'G4:4 C5:4 E5:8', 'C5:6 E5:2 A5:8', 'D#5:4 F#5:4 A5:4 F#5:4', 'B4:8 D#5:4 F#5:4');
const MUSCLE_B = bars('A5:6 C6:2 E6:8', 'G5:6 B5:2 E6:8', 'E6:6 C6:2 G5:8', 'F#5:6 D#5:2 B5:8', 'C6:4 E6:4 A6:8', 'B5:4 G5:4 E5:8', 'D#6:4 F#6:4 B5:8', 'E5:12 r:4');

// ======================================================================= Empyrean, above the last cloud
const SKY_A = bars('E5:8 G5:4 C6:4', 'D6:6 B5:2 G5:8', 'C6:8 A5:4 E5:4', 'A5:6 C6:2 F6:8', 'E6:8 C6:4 G5:4', 'D6:8 B5:4 G5:4', 'A5:4 C6:4 F6:8', 'D6:12 B5:4');
const SKY_B = bars('A5:6 C6:2 F6:8', 'G6:6 E6:2 C6:8', 'D6:6 G6:2 B5:8', 'C6:6 E6:2 A6:8', 'A5:4 C6:4 F6:4 A6:4', 'G6:8 E6:4 C6:4', 'B5:4 D6:4 G6:8', 'C6:16');

// ======================================================================= Lethe, a room that forgets you
const LETHE_A = bars('B4:12 C5:4', 'A4:8 C5:8', 'G4:12 F#4:4', 'F4:8 D5:8', 'E4:16', 'C5:12 B4:4', 'F4:6 B4:2 D5:8', 'B4:16');
const LETHE_B = bars('A5:12 G5:4', 'B5:8 G5:8', 'D6:12 B5:4', 'G5:8 B5:8', 'E6:12 C6:4', 'B5:8 G5:8', 'A5:6 C6:2 F6:8', 'B5:16');


// ======================================================================= Flesheng, the feast
const FEAST_A = bars(
  'E5:2 E5:2 r:2 G5:2 F#5:2 E5:2 r:2 B4:2', 'E5:2 E5:2 r:2 G5:2 A5:2 B5:2 r:2 E6:2', 'F5:2 F5:2 r:2 A5:2 G5:2 F5:2 r:2 C5:2', 'E5:4 G5:4 B5:4 D#6:4',
  'B5:2 B5:2 r:2 E6:2 D6:2 B5:2 r:2 G5:2', 'E6:2 E6:2 r:2 G6:2 F#6:2 E6:2 r:2 B5:2', 'A5:2 C6:2 F6:4 E6:2 C6:2 A5:4', 'B5:2 D6:2 F6:2 B6:2 A6:4 F6:4');
const FEAST_B = bars('A5:6 C6:2 E6:8', 'G5:6 B5:2 E6:8', 'F5:6 A5:2 C6:8', 'E5:4 G5:4 B5:4 E6:4', 'A5:6 C6:2 E6:4 A6:4', 'G6:6 E6:2 B5:8', 'C6:4 A5:4 F5:4 A5:4', 'B5:2 D6:2 F6:2 B6:2 F6:8');

// ======================================================================= Tempus, the Pause
const STOP_A = bars(
  'D5:2 D5:2 F5:2 A5:2 D6:4 A5:4', 'D6:2 D6:2 C6:2 A5:2 F5:4 A5:4', 'Bb5:2 Bb5:2 D6:2 F6:2 D6:4 Bb5:4', 'C#6:2 C#6:2 E6:2 A6:2 G6:4 E6:4',
  'D6:2 F6:2 A6:2 F6:2 D6:4 A5:4', 'G5:2 Bb5:2 D6:2 G6:2 F6:4 D6:4', 'F6:4 D6:4 Bb5:4 D6:4', 'E6:2 C#6:2 A5:2 E5:2 A5:8');
const STOP_B = bars('G5:6 Bb5:2 D6:8', 'D6:6 F6:2 A6:8', 'Bb5:6 D6:2 F6:8', 'C#6:6 E6:2 A6:8', 'G6:4 F6:4 D6:4 Bb5:4', 'A5:4 D6:4 F6:4 A6:4', 'E6:2 C#6:2 E6:2 A6:2 G6:8', 'A6:2 G6:2 F6:2 E6:2 D6:8');

// ======================================================================= Primer, the Spark King
const SPARK_A = bars(
  'G5:2 G5:2 Bb5:2 D6:2 G6:4 D6:4', 'Eb6:2 Eb6:2 D6:2 Bb5:2 G5:4 Bb5:4', 'C6:2 Eb6:2 G6:4 F6:2 Eb6:2 C6:4', 'D6:2 F#6:2 A6:4 F#6:4 D6:4',
  'G5:2 Bb5:2 D6:2 G6:2 Bb6:4 G6:4', 'G6:4 Eb6:4 Bb5:4 Eb6:4', 'F#6:2 A6:2 F#6:2 D6:2 A5:8', 'A5:2 D6:2 F#6:2 A6:2 G6:2 F#6:2 D6:4');
const SPARK_B = bars('C6:6 Eb6:2 G6:8', 'D6:6 G6:2 Bb6:8', 'Eb6:6 G6:2 Bb6:8', 'D6:6 F#6:2 A6:8', 'C6:4 Eb6:4 G6:8', 'Bb5:4 D6:4 G6:8', 'F#6:4 A6:4 D6:8', 'A6:2 G6:2 F#6:2 E6:2 D6:8');

const soft = { kick: 'x.......x.......', shaker: '..o...o...o...o.' };

// ======================================================================= Vesper: the storm crown
const CROWN_A = bars(
  'E5:2 r:2 E5:2 G5:2 B5:6 A5:2', 'G5:2 F#5:2 G5:4 E5:8', 'C6:4 B5:2 G5:2 E5:4 G5:4', 'F#5:4 D#5:2 F#5:2 B5:8',
  'E5:2 r:2 E5:2 G5:2 B5:4 E6:4', 'C6:4 E6:2 C6:2 A5:8', 'G5:2 C6:2 E6:4 D6:4 C6:4', 'B5:6 A5:2 F#5:4 D#5:4');
const CROWN_B = bars(
  'A5:6 C6:2 E6:8', 'B5:6 G5:2 E5:8', 'G5:4 C6:4 E6:4 G6:4', 'F#6:8 D#6:4 B5:4',
  'E6:6 C6:2 A5:4 C6:4', 'B5:4 E6:4 G6:8', 'A6:6 F6:2 C6:4 A5:4', 'B5:4 D#6:4 F#6:4 B6:4');
export const PIECES = {
  flesheng_boss: {
    title: 'Feast of the Blood Sea', bpm: 164, hall: 0.28, loud: 0.19, fill: 'snare2', voices: { lead: 'violin', pad: 'choir', bass: 'grit', arp: 'blip', counter: 'accordion' },
    drums: {
      hunt: { kick2: 'x..x..x.x..x..x.', snare2: '....x.......x...', hat: 'o.o.o.o.o.o.o.o.', taiko: 'x.......x.......' },
      frenzy: { kick2: 'x.x.x.x.x.x.x.x.', snare2: '....x...x...x.x.', ohat: '..x...x...x...x.', taiko: 'x...x...x...x...' },
    },
    sections: [
      { name: 'intro', prog: 'Em Em F Bdim', pad: 'pulse', bass: 'gallop', drums: 'hunt', hit: 'boom', arp: 'up:1:0', vol: 0.9 },
      { name: 'a', prog: 'Em Em F Em Em Em F Bdim', lead: FEAST_A, double: { voice: 'strings', shift: 12, gain: 0.5 }, pad: 'pulse', bass: 'gallop', drums: 'hunt', hit: 'crash', fill: true, riser: true, vol: 1.05 },
      { name: 'b', prog: 'Am Em F Em Am Em F Bdim', lead: FEAST_B, counter: bars('A4:16', 'E4:16', 'F4:16', 'G4:16', 'A4:16', 'G4:16', 'F4:16', 'F4:16'), v: { lead: 'violin', counter: 'choir' }, double: { voice: 'brass', shift: -12, gain: 0.6 }, pad: 'pulse', bass: 'gallop', drums: 'frenzy', hit: 'crash', fill: true, riser: true, vol: 1.12 },
      { name: 'a2', prog: 'Em Em F Em Em Em F Bdim', lead: FEAST_A, double: { voice: 'violin', shift: 12, gain: 0.6 }, pad: 'pulse', bass: 'gallop', drums: 'frenzy', hit: 'crash', fill: true, vol: 1.18, ramp: 1.1 },
    ],
  },

  pause_boss: {
    title: 'Stop the Clock', bpm: 168, hall: 0.24, loud: 0.19, fill: 'snare2', voices: { lead: 'vibes', pad: 'organ', bass: 'moog', arp: 'marimba', counter: 'cello' },
    drums: {
      tick: { tick: 'x.x.x.x.x.x.x.x.', tock: '..o...o...o...o.', kick2: 'x.......x.......', taiko: 'x...............' },
      chase: { kick2: 'x..x..x.x..x..x.', snare2: '....x.......x...', tick: 'x.x.x.x.x.x.x.x.', hat: 'o.o.o.o.o.o.o.o.', taiko: 'x.......x.......' },
    },
    sections: [
      { name: 'intro', prog: 'Dm Dm Bb A', pad: 'pulse', bass: 'gallop', drums: 'tick', hit: 'boom', arp: 'up:1:0', vol: 0.9 },
      { name: 'a', prog: 'Dm Dm Bb A Dm Gm Bb A', lead: STOP_A, double: { voice: 'strings', shift: 12, gain: 0.5 }, pad: 'pulse', bass: 'gallop', drums: 'chase', hit: 'crash', fill: true, riser: true, vol: 1.05 },
      { name: 'b', prog: 'Gm Dm Bb A Gm Dm A A', lead: STOP_B, v: { lead: 'violin' }, counter: bars('G4:16', 'F4:16', 'D4:16', 'E4:16', 'D4:16', 'F4:16', 'E4:16', 'D4:16'), double: { voice: 'brass', shift: -12, gain: 0.6 }, pad: 'pulse', bass: 'gallop', drums: 'chase', hit: 'crash', fill: true, riser: true, vol: 1.12 },
      { name: 'a2', prog: 'Dm Dm Bb A Dm Gm Bb A', lead: STOP_A, double: { voice: 'violin', shift: 12, gain: 0.6 }, pad: 'pulse', bass: 'gallop', drums: 'chase', hit: 'crash', fill: true, vol: 1.18, ramp: 1.1 },
    ],
  },

  bulwark_boss: {
    title: 'The Thunderhead', bpm: 146, hall: 0.22, loud: 0.19, pump: 0.4, fill: 'snare2', voices: { lead: 'brass', pad: 'organ', bass: 'moog', arp: 'pluck', counter: 'cello' },
    drums: {
      march: { kick2: 'x.......x.......', taiko: 'x..x..x.x.......', tick: 'x.x.x.x.x.x.x.x.' },
      storm: { kick2: 'x.x.x.x.x.x.x.x.', snare2: '....x.......x..x', hat: 'oooooooooooooooo', taiko: 'x.......x.....x.' },
    },
    sections: [
      { name: 'intro', prog: 'Cm Cm Ab G', pad: 'pulse', bass: 'gallop', drums: 'march', hit: 'boom', arp: 'up:1:0', vol: 0.95, riser: true },
      { name: 'a', prog: 'Cm Cm Ab G Cm Fm Ab G', lead: BULW_A, double: { voice: 'brass', shift: -12, gain: 0.6 }, pad: 'pulse', bass: 'gallop', drums: 'storm', arp: 'up:1:0', hit: 'crash', fill: true, riser: true, vol: 1.08 },
      { name: 'b', prog: 'Fm Cm Ab G Fm Cm Ab G', lead: BULW_B, v: { lead: 'violin' }, double: { voice: 'synth', shift: -12, gain: 0.5 }, pad: 'pulse', bass: 'gallop', drums: 'storm', hit: 'crash', fill: true, riser: true, vol: 1.12 },
      { name: 'a2', prog: 'Cm Cm Ab G Cm Fm Ab G', lead: BULW_A, double: { voice: 'violin', shift: 12, gain: 0.6 }, pad: 'pulse', bass: 'gallop', drums: 'storm', arp: 'up:1:0', hit: 'crash', fill: true, vol: 1.2, ramp: 1.1 },
    ],
  },
  squall_boss: {
    title: 'Windshear', bpm: 176, hall: 0.22, loud: 0.19, pump: 0.4, fill: 'snare2', voices: { lead: 'synth', pad: 'strings', bass: 'moog', arp: 'pluck', counter: 'violin' },
    drums: {
      march: { kick2: 'x.......x.......', taiko: 'x..x..x.x.......', tick: 'x.x.x.x.x.x.x.x.' },
      storm: { kick2: 'x.x.x.x.x.x.x.x.', snare2: '....x.......x..x', hat: 'oooooooooooooooo', taiko: 'x.......x.....x.' },
    },
    sections: [
      { name: 'intro', prog: 'Am Am F E', pad: 'pulse', bass: 'gallop', drums: 'march', hit: 'boom', arp: 'up:1:0', vol: 0.95, riser: true },
      { name: 'a', prog: 'Am Am F E Am Dm F E', lead: SQ_A, double: { voice: 'violin', shift: -12, gain: 0.6 }, pad: 'pulse', bass: 'gallop', drums: 'storm', arp: 'up:1:0', hit: 'crash', fill: true, riser: true, vol: 1.08 },
      { name: 'b', prog: 'Dm Am F E Dm Am F E', lead: SQ_B, v: { lead: 'violin' }, double: { voice: 'synth', shift: -12, gain: 0.5 }, pad: 'pulse', bass: 'gallop', drums: 'storm', hit: 'crash', fill: true, riser: true, vol: 1.12 },
      { name: 'a2', prog: 'Am Am F E Am Dm F E', lead: SQ_A, double: { voice: 'violin', shift: 12, gain: 0.6 }, pad: 'pulse', bass: 'gallop', drums: 'storm', arp: 'up:1:0', hit: 'crash', fill: true, vol: 1.2, ramp: 1.1 },
    ],
  },
  haze_boss: {
    title: 'The Fog Bell', bpm: 132, hall: 0.22, loud: 0.19, pump: 0.4, fill: 'snare2', voices: { lead: 'vibes', pad: 'strings', bass: 'moog', arp: 'marimba', counter: 'cello' },
    drums: {
      march: { kick2: 'x.......x.......', taiko: 'x..x..x.x.......', tick: 'x.x.x.x.x.x.x.x.' },
      storm: { kick2: 'x.x.x.x.x.x.x.x.', snare2: '....x.......x..x', hat: 'oooooooooooooooo', taiko: 'x.......x.....x.' },
    },
    sections: [
      { name: 'intro', prog: 'Em C G D', pad: 'pulse', bass: 'gallop', drums: 'march', hit: 'boom', arp: 'up:1:0', vol: 0.95, riser: true },
      { name: 'a', prog: 'Em C G D Em C Am B', lead: HZ_A, double: { voice: 'strings', shift: -12, gain: 0.6 }, pad: 'pulse', bass: 'gallop', drums: 'storm', arp: 'up:1:0', hit: 'crash', fill: true, riser: true, vol: 1.08 },
      { name: 'b', prog: 'C G D Em C G Am B', lead: HZ_B, v: { lead: 'violin' }, double: { voice: 'synth', shift: -12, gain: 0.5 }, pad: 'pulse', bass: 'gallop', drums: 'storm', hit: 'crash', fill: true, riser: true, vol: 1.12 },
      { name: 'a2', prog: 'Em C G D Em C Am B', lead: HZ_A, double: { voice: 'violin', shift: 12, gain: 0.6 }, pad: 'pulse', bass: 'gallop', drums: 'storm', arp: 'up:1:0', hit: 'crash', fill: true, vol: 1.2, ramp: 1.1 },
    ],
  },
  cirra_boss: {
    title: 'Hard Frost', bpm: 140, hall: 0.22, loud: 0.19, pump: 0.4, fill: 'snare2', voices: { lead: 'epiano', pad: 'strings', bass: 'moog', arp: 'pluck', counter: 'cello' },
    drums: {
      march: { kick2: 'x.......x.......', taiko: 'x..x..x.x.......', tick: 'x.x.x.x.x.x.x.x.' },
      storm: { kick2: 'x.x.x.x.x.x.x.x.', snare2: '....x.......x..x', hat: 'oooooooooooooooo', taiko: 'x.......x.....x.' },
    },
    sections: [
      { name: 'intro', prog: 'Dm Bb F C', pad: 'pulse', bass: 'gallop', drums: 'march', hit: 'boom', arp: 'up:1:0', vol: 0.95, riser: true },
      { name: 'a', prog: 'Dm Bb F C Dm Bb Gm A', lead: CR_A, double: { voice: 'vibes', shift: -12, gain: 0.6 }, pad: 'pulse', bass: 'gallop', drums: 'storm', arp: 'up:1:0', hit: 'crash', fill: true, riser: true, vol: 1.08 },
      { name: 'b', prog: 'Bb F C Dm Bb Gm A A', lead: CR_B, v: { lead: 'violin' }, double: { voice: 'synth', shift: -12, gain: 0.5 }, pad: 'pulse', bass: 'gallop', drums: 'storm', hit: 'crash', fill: true, riser: true, vol: 1.12 },
      { name: 'a2', prog: 'Dm Bb F C Dm Bb Gm A', lead: CR_A, double: { voice: 'violin', shift: 12, gain: 0.6 }, pad: 'pulse', bass: 'gallop', drums: 'storm', arp: 'up:1:0', hit: 'crash', fill: true, vol: 1.2, ramp: 1.1 },
    ],
  },
  volta_boss: {
    title: 'Live Wire', bpm: 184, hall: 0.22, loud: 0.19, pump: 0.4, fill: 'snare2', voices: { lead: 'synth', pad: 'super', bass: 'moog', arp: 'pluck', counter: 'epiano' },
    drums: {
      march: { kick2: 'x.......x.......', taiko: 'x..x..x.x.......', tick: 'x.x.x.x.x.x.x.x.' },
      storm: { kick2: 'x.x.x.x.x.x.x.x.', snare2: '....x.......x..x', hat: 'oooooooooooooooo', taiko: 'x.......x.....x.' },
    },
    sections: [
      { name: 'intro', prog: 'Gm Gm Eb F', pad: 'pulse', bass: 'gallop', drums: 'march', hit: 'boom', arp: 'up:1:0', vol: 0.95, riser: true },
      { name: 'a', prog: 'Gm Gm Eb F Gm Cm Eb F', lead: VT_A, double: { voice: 'brass', shift: -12, gain: 0.6 }, pad: 'pulse', bass: 'gallop', drums: 'storm', arp: 'up:1:0', hit: 'crash', fill: true, riser: true, vol: 1.08 },
      { name: 'b', prog: 'Cm Gm Eb F Cm Gm Eb F', lead: VT_B, v: { lead: 'violin' }, double: { voice: 'synth', shift: -12, gain: 0.5 }, pad: 'pulse', bass: 'gallop', drums: 'storm', hit: 'crash', fill: true, riser: true, vol: 1.12 },
      { name: 'a2', prog: 'Gm Gm Eb F Gm Cm Eb F', lead: VT_A, double: { voice: 'violin', shift: 12, gain: 0.6 }, pad: 'pulse', bass: 'gallop', drums: 'storm', arp: 'up:1:0', hit: 'crash', fill: true, vol: 1.2, ramp: 1.1 },
    ],
  },
  vesper_boss: {
    title: 'The Storm Crown', bpm: 178, hall: 0.22, loud: 0.19, pump: 0.45, fill: 'snare2', voices: { lead: 'synth', pad: 'organ', bass: 'moog', arp: 'pluck', counter: 'cello' },
    drums: {
      march: { kick2: 'x.......x.......', taiko: 'x..x..x.x.......', tick: 'x.x.x.x.x.x.x.x.' },
      storm: { kick2: 'x.x.x.x.x.x.x.x.', snare2: '....x.......x..x', hat: 'oooooooooooooooo', taiko: 'x.......x.....x.' },
    },
    sections: [
      { name: 'intro', prog: 'Em Em C B', pad: 'pulse', bass: 'gallop', drums: 'march', hit: 'boom', arp: 'up:1:0', vol: 0.95, riser: true },
      { name: 'a', prog: 'Em Em C B Em Am C B', lead: CROWN_A, double: { voice: 'brass', shift: -12, gain: 0.6 }, pad: 'pulse', bass: 'gallop', drums: 'storm', arp: 'up:1:0', hit: 'crash', fill: true, riser: true, vol: 1.08 },
      { name: 'b', prog: 'Am Em C B Am Em F B', lead: CROWN_B, v: { lead: 'violin' }, double: { voice: 'synth', shift: -12, gain: 0.5 }, pad: 'pulse', bass: 'gallop', drums: 'storm', hit: 'crash', fill: true, riser: true, vol: 1.12 },
      { name: 'a2', prog: 'Em Em C B Em Am C B', lead: CROWN_A, double: { voice: 'violin', shift: 12, gain: 0.6 }, pad: 'pulse', bass: 'gallop', drums: 'storm', arp: 'up:1:0', hit: 'crash', fill: true, vol: 1.2, ramp: 1.1 },
    ],
  },

  primer_boss: {    title: 'The Spark King', bpm: 152, hall: 0.2, loud: 0.18, pump: 0.4, fill: 'snare2', voices: { lead: 'synth', pad: 'super', bass: 'moog', arp: 'pluck', counter: 'epiano' },
    drums: { four: { kick2: 'x...x...x...x...', snare2: '....x.......x...', hat: 'o.o.o.o.o.o.o.o.', ohat: '..x...x...x...x.' } },
    sections: [
      { name: 'intro', prog: 'Gm Eb Cm D', pad: 'pulse', bass: 'gallop', drums: 'four', hit: 'boom', arp: 'up:1:0', vol: 0.9 },
      { name: 'a', prog: 'Gm Eb Cm D Gm Eb D D', lead: SPARK_A, double: { voice: 'synth', shift: 12, gain: 0.4 }, pad: 'pulse', bass: 'gallop', drums: 'four', hit: 'crash', fill: true, riser: true, vol: 1.05 },
      { name: 'b', prog: 'Cm Gm Eb D Cm Gm D D', lead: SPARK_B, v: { lead: 'epiano' }, double: { voice: 'synth', shift: -12, gain: 0.5 }, pad: 'pulse', bass: 'gallop', drums: 'four', hit: 'crash', fill: true, riser: true, vol: 1.12 },
      { name: 'a2', prog: 'Gm Eb Cm D Gm Eb D D', lead: SPARK_A, double: { voice: 'brass', shift: 0, gain: 0.5 }, pad: 'pulse', bass: 'gallop', drums: 'four', hit: 'crash', fill: true, vol: 1.18, ramp: 1.1 },
    ],
  },

  title: {
    title: 'Unmapped', bpm: 88, hall: 0.45, loud: 0.13, voices: { lead: 'piano', pad: 'strings', bass: 'cello', arp: 'nylon', counter: 'violin' },
    drums: { soft, full: { kick2: 'x.......x.....x.', snare2: '....x.......x...', hat: 'o.o.o.o.o.o.o.o.', shaker: '..o...o...o...o.' } },
    sections: [
      { name: 'intro', prog: 'D A Bm Gmaj7', lead: bars('F#5:6 E5:2 D5:8', 'E5:6 C#5:2 A4:8', 'D5:6 F#5:2 B5:8', 'A5:6 G5:2 F#5:4 E5:4'), pad: 'whole', arp: 'ping:2', vol: 0.8, bass: 'none' },
      { name: 'a', prog: 'D A Bm G D A G A', lead: TITLE_A, arp: 'up:2', bass: 'root', vol: 1 },
      { name: 'b', prog: 'G D/F# Em A G D Asus4 A', lead: TITLE_B, v: { lead: 'violin' }, arp: 'up:2', bass: 'oom', drums: 'soft', hit: 'crash', vol: 1.05, ramp: 1.12 },
      { name: 'a2', prog: 'D A Bm G D A G A', lead: TITLE_A, v: { lead: 'violin' }, double: { voice: 'piano', shift: -12, gain: 0.7 }, arp: 'up:2', bass: 'pulse', drums: 'full', hit: 'crash', fill: true, vol: 1.12 },
      { name: 'outro', prog: 'G D/F# Em A', lead: bars('D6:8 B5:4 G5:4', 'A5:6 F#5:2 D5:8', 'G5:4 B5:4 E6:8', 'C#6:12 r:4'), arp: 'ping:2', bass: 'long', vol: 0.8 },
    ],
  },

  space: {
    title: 'Drifting Past the Last Light', bpm: 62, hall: 0.62, loud: 0.12, voices: { lead: 'glass', pad: 'super', bass: 'drone', arp: 'nylon', counter: 'cello' },
    drums: {}, mix: { pad: 0.42 },
    sections: [
      { name: 'intro', prog: 'Amaj7 Bsus2 F#m7 Dmaj7', arp: 'ping:4:12', vol: 0.7, bass: 'long' },
      { name: 'a', prog: 'Amaj7 Bsus2 F#m7 Dmaj7 Amaj7 Bsus2 Dmaj7 E', lead: SPACE_A, arp: 'broken:4:12', bass: 'long' },
      { name: 'b', prog: 'F#m7 Dmaj7 Amaj7 E F#m7 Dmaj7 Bsus2 E', lead: SPACE_B, v: { lead: 'ocarina' }, counter: bars('C#4:16', 'A3:16', 'E4:16', 'B3:16', 'C#4:16', 'A3:16', 'F#3:16', 'G#3:16'), arp: 'ping:2:12', bass: 'long', hit: 'boom', vol: 1.05 },
      { name: 'outro', prog: 'Amaj7 Bsus2 F#m7 Dmaj7', lead: bars('r:16', 'E5:8 C#5:8', 'A4:16', 'r:16'), arp: 'ping:4:12', bass: 'long', vol: 0.7 },
    ],
  },

  primer: {
    title: 'First Day of Class', bpm: 108, hall: 0.24, loud: 0.13, voices: { lead: 'kalimba', pad: 'epiano', bass: 'moog', arp: 'marimba', counter: 'flute' },
    drums: { a: { kick2: 'x.......x.......', rim: '....x.......x...', hat: 'o.o.o.o.o.o.o.o.' }, b: { kick2: 'x...x...x...x...', clap: '....x.......x...', hat: 'o.o.o.o.o.o.o.o.', shaker: '.o.o.o.o.o.o.o.o' } },
    swing: 0.12,
    sections: [
      { name: 'intro', prog: 'C G Am F', arp: 'up:2', pad: 'stab', stab: [0, 6, 10], bass: 'none', vol: 0.8 },
      { name: 'a', prog: 'C G Am F C G F G', lead: PRIMER_A, pad: 'stab', stab: [0, 6, 10], bass: 'oom', arp: 'broken:2', drums: 'a' },
      { name: 'b', prog: 'Am F C G Am F G C', lead: PRIMER_B, v: { lead: 'flute' }, pad: 'stab', stab: [2, 6, 10, 14], bass: 'walk', arp: 'broken:2', drums: 'b', hit: 'crash', fill: true },
      { name: 'a2', prog: 'C G Am F C G F G', lead: PRIMER_A, v: { lead: 'marimba', arp: 'kalimba' }, double: { voice: 'flute', shift: 12, gain: 0.55 }, pad: 'stab', stab: [0, 6, 10], bass: 'sync', arp: 'up:2', drums: 'b', vol: 1.08 },
    ],
  },

  victory: {
    title: 'Fanfare for the Unmapped', bpm: 120, hall: 0.34, loud: 0.15, voices: { lead: 'horn', pad: 'strings', bass: 'cello', arp: 'bell', counter: 'violin' },
    drums: { march: { kick2: 'x...x...x...x...', snare2: '..x.x...x.x.x...', ride: 'o.o.o.o.o.o.o.o.' } },
    sections: [
      { name: 'a', prog: 'C F C/E F G Am G C', lead: VICTORY_A, double: { voice: 'brass', shift: 0, gain: 0.5 }, bass: 'walk', pad: 'whole', drums: 'march', hit: 'crash', fill: true },
      { name: 'b', prog: 'F C G Am F C G C', lead: VICTORY_B, v: { lead: 'violin' }, double: { voice: 'horn', shift: -12, gain: 0.7 }, bass: 'pulse', pad: 'whole', arp: 'up:2:12', drums: 'march', hit: 'crash', fill: true, vol: 1.1 },
    ],
  },

  osseon_plains: {
    title: 'Walking the Bone Plains', bpm: 92, hall: 0.4, loud: 0.13, voices: { lead: 'flute', pad: 'choir', bass: 'cello', arp: 'marimba', counter: 'ocarina' },
    drums: { tribal: { taiko: 'x.......x..x....', shaker: '..o...o...o...o.', wood: '....o.......o...' }, deep: { taiko: 'x.....x.x.......', shaker: 'o.o.o.o.o.o.o.o.', rim: '....x.......x..o' } },
    sections: [
      { name: 'intro', prog: 'Em F Em Dm', arp: 'roll:4', bass: 'long', pad: 'whole', drums: 'tribal', vol: 0.75 },
      { name: 'a', prog: 'Em F Em Dm Em F G F', lead: BONE_A, bass: 'oom', arp: 'roll:2', drums: 'tribal' },
      { name: 'b', prog: 'Am G F Em Am G F E', lead: BONE_B, v: { lead: 'ocarina' }, counter: bars('E4:8 C4:8', 'D4:8 B3:8', 'C4:8 A3:8', 'B3:8 G3:8', 'E4:8 C4:8', 'D4:8 B3:8', 'A3:8 C4:8', 'B3:16'), bass: 'sync', arp: 'roll:2', drums: 'deep', hit: 'taiko', fill: true, vol: 1.1 },
      { name: 'a2', prog: 'Em F Em Dm Em F G F', lead: BONE_A, double: { voice: 'ocarina', shift: 12, gain: 0.5 }, bass: 'oom', arp: 'roll:2', drums: 'deep', vol: 1.05 },
    ],
  },

  osseon_boss: {
    title: 'The Marrow King', bpm: 160, hall: 0.26, loud: 0.19, fill: 'snare2', voices: { lead: 'horn', pad: 'choir', bass: 'grit', arp: 'koto', counter: 'violin' },
    drums: {
      war: { kick2: 'x..x..x.x..x..x.', snare2: '....x.......x...', hat: 'o.o.o.o.o.o.o.o.', ohat: '.......x.......x', taiko: 'x.......x.......' },
      wall: { kick2: 'x.x.x.x.x.x.x.x.', snare2: '....x.......x.x.', ride: 'o.o.o.o.o.o.o.o.', taiko: 'x...x...x...x...' },
    },
    sections: [
      { name: 'intro', prog: 'Em Em C B7', pad: 'pulse', bass: 'gallop', drums: 'war', hit: 'boom', arp: 'up:1:0', v: { arp: 'pluck' }, vol: 0.9 },
      { name: 'a', prog: 'Em C Am B7 Em C D B7', lead: WAR_A, double: { voice: 'strings', shift: 12, gain: 0.5 }, pad: 'pulse', bass: 'gallop', drums: 'war', hit: 'crash', fill: true, riser: true, vol: 1.05 },
      { name: 'b', prog: 'C D Em B7 C D B7 B7', lead: WAR_B, counter: bars('E4:16', 'F#4:16', 'G4:16', 'D#4:16', 'E4:16', 'F#4:16', 'D#4:16', 'F#4:16'), v: { lead: 'violin', counter: 'horn' }, double: { voice: 'brass', shift: -12, gain: 0.6 }, pad: 'pulse', bass: 'gallop', drums: 'wall', hit: 'crash', fill: true, riser: true, vol: 1.1 },
      { name: 'a2', prog: 'Em C Am B7 Em C D B7', lead: WAR_A, double: { voice: 'violin', shift: 12, gain: 0.6 }, pad: 'pulse', bass: 'gallop', drums: 'wall', hit: 'crash', fill: true, vol: 1.15, ramp: 1.1 },
    ],
  },

  tempus_time: {
    title: 'The Hour That Will Not Hold', bpm: 112, hall: 0.3, loud: 0.13, voices: { lead: 'vibes', pad: 'super', bass: 'moog', arp: 'marimba', counter: 'cello' },
    drums: { clock: { tick: 'x.x.x.x.x.x.x.x.', tock: '..o...o...o...o.', kick2: 'x.......x.......' }, drive: { tick: 'x.x.x.x.x.x.x.x.', kick2: 'x...x...x...x...', clap: '....x.......x...', hat: '.o.o.o.o.o.o.o.o' } },
    sections: [
      { name: 'intro', prog: 'Dm7 G Dm7 C', arp: 'up:1:0', pad: 'stab', stab: [0, 8], bass: 'none', drums: 'clock', vol: 0.8 },
      { name: 'a', prog: 'Dm7 G Dm7 C Dm7 G F C', lead: TIME_A, arp: 'up:1:0', pad: 'stab', stab: [0, 6, 10], bass: 'pulse', drums: 'clock' },
      { name: 'b', prog: 'Am7 Em7 F G Am7 Dm7 G C', lead: TIME_B, v: { lead: 'epiano' }, counter: TIME_COUNTER, arp: 'up:2:0', pad: 'stab', stab: [0, 6, 10], bass: 'sync', drums: 'drive', hit: 'crash', fill: true, vol: 1.08 },
      { name: 'a2', prog: 'Dm7 G Dm7 C Dm7 G F C', lead: TIME_A, v: { lead: 'epiano' }, double: { voice: 'vibes', shift: 12, gain: 0.5 }, counter: TIME_COUNTER, arp: 'up:1:0', pad: 'stab', stab: [0, 6, 10], bass: 'pulse', drums: 'drive', vol: 1.1 },
    ],
  },

  gambit: {
    title: 'A Game in the Garden', bpm: 126, hall: 0.26, loud: 0.13, voices: { lead: 'harp', pad: 'strings', bass: 'cello', arp: 'harp', counter: 'violin' },
    drums: { court: { wood: 'x...o...x...o...', tick: '..o...o...o...o.' } },
    sections: [
      { name: 'intro', prog: 'Am Dm E7 Am', arp: 'up:2:0', pad: 'whole', bass: 'walk', vol: 0.8 },
      { name: 'a', prog: 'Am Dm E7 Am F Dm E7 Am', lead: GAMBIT_A, arp: 'ping:2:-12', bass: 'walk', pad: 'whole', drums: 'court' },
      { name: 'b', prog: 'C G Am E7 F C E7 Am', lead: GAMBIT_B, v: { lead: 'violin' }, arp: 'ping:2:-12', bass: 'walk', pad: 'whole', drums: 'court', hit: 'crash', vol: 1.08 },
      { name: 'a2', prog: 'Am Dm E7 Am F Dm E7 Am', lead: GAMBIT_A, double: { voice: 'violin', shift: 12, gain: 0.45 }, arp: 'ping:1:-12', bass: 'pulse', pad: 'whole', drums: 'court', fill: true, vol: 1.1 },
    ],
  },

  gambit_duel: {
    title: 'Mate in Nine', bpm: 140, hall: 0.3, loud: 0.17, fill: 'snare2', voices: { lead: 'organ', pad: 'strings', bass: 'contra', arp: 'harp', counter: 'horn' },
    drums: { tense: { timpani: 'x.......x.......', rim: '....x.......x...' }, hard: { kick2: 'x.....x.x.......', snare2: '....x.......x...', hat: 'o.o.o.o.o.o.o.o.', timpani: 'x.......x.......' } },
    sections: [
      { name: 'a', prog: 'Am F Dm E7 Am F E7 E7', lead: DUEL_A, arp: 'up:2:-12', pad: 'stab', stab: [0, 6, 10], bass: 'gallop', drums: 'tense', hit: 'boom', vol: 0.95 },
      { name: 'b', prog: 'Dm Am Bdim E7 Dm Am E7 Am', lead: DUEL_B, double: { voice: 'horn', shift: -12, gain: 0.5 }, arp: 'up:1:-12', pad: 'pulse', bass: 'gallop', drums: 'hard', hit: 'crash', fill: true, riser: true, vol: 1.1 },
      { name: 'a2', prog: 'Am F Dm E7 Am F E7 E7', lead: DUEL_A, double: { voice: 'strings', shift: 12, gain: 0.5 }, arp: 'up:1:-12', pad: 'pulse', bass: 'gallop', drums: 'hard', hit: 'crash', fill: true, vol: 1.15 },
    ],
  },

  circuitra: {
    title: 'Nightshift', bpm: 128, hall: 0.2, loud: 0.15, pump: 0.55, voices: { lead: 'synth', pad: 'super', bass: 'moog', arp: 'pluck', counter: 'epiano' },
    drums: { four: { kick2: 'x...x...x...x...', clap: '....x.......x...', hat: 'o.o.o.o.o.o.o.o.', ohat: '..x...x...x...x.' }, lite: { kick2: 'x...x...x...x...', hat: '..o...o...o...o.' } },
    sections: [
      { name: 'intro', prog: 'Em C G D', arp: 'up:2:0', pad: 'whole', bass: 'pulse', drums: 'lite', vol: 0.85 },
      { name: 'a', prog: 'Em C G D Em C D D', lead: CIRC_A, arp: 'up:2:0', pad: 'whole', bass: 'pulse', drums: 'four', hit: 'crash' },
      { name: 'b', prog: 'Am Em C D Am Em D D', lead: CIRC_B, v: { lead: 'epiano' }, double: { voice: 'synth', shift: 12, gain: 0.35 }, arp: 'up:1:0', pad: 'whole', bass: 'pulse', drums: 'four', fill: true, riser: true, vol: 1.05 },
      { name: 'a2', prog: 'Em C G D Em C D D', lead: CIRC_A, double: { voice: 'synth', shift: 12, gain: 0.5 }, counter: bars('G4:16', 'E4:16', 'D4:16', 'F#4:16', 'G4:16', 'E4:16', 'F#4:16', 'F#4:16'), arp: 'up:1:0', pad: 'whole', bass: 'pulse', drums: 'four', hit: 'crash', fill: true, vol: 1.12 },
    ],
  },

  vigil: {
    title: 'The Listening Hour', bpm: 68, hall: 0.6, loud: 0.12, voices: { lead: 'ocarina', pad: 'super', bass: 'drone', arp: 'vibes', counter: 'cello' },
    drums: {}, mix: { pad: 0.42 },
    sections: [
      { name: 'intro', prog: 'Cmaj7 D Am7 Em7', arp: 'ping:4:12', bass: 'long', vol: 0.7 },
      { name: 'a', prog: 'Cmaj7 D Am7 Em7 Cmaj7 D Bm7 Em7', lead: VIGIL_A, arp: 'broken:4:12', bass: 'long' },
      { name: 'b', prog: 'Am7 Em7 Cmaj7 D Am7 Em7 D Em7', lead: VIGIL_B, v: { lead: 'glass' }, counter: bars('E4:16', 'B3:16', 'G3:16', 'A3:16', 'E4:16', 'B3:16', 'A3:16', 'G3:16'), arp: 'ping:2:12', bass: 'long', hit: 'boom', vol: 1.05 },
      { name: 'a2', prog: 'Cmaj7 D Am7 Em7 Cmaj7 D Bm7 Em7', lead: VIGIL_A, v: { lead: 'glass' }, arp: 'ping:4:12', bass: 'long', vol: 0.9 },
    ],
  },

  null: {
    title: 'What the Silence Kept', bpm: 58, hall: 0.65, loud: 0.11, voices: { lead: 'piano', pad: 'drone', bass: 'drone', arp: 'bell', counter: 'cello' },
    drums: { low: { boom: 'x...............' } }, mix: { pad: 0.35, arp: 0.3 },
    sections: [
      { name: 'a', prog: 'Dm Bbmaj7 Gm7 A Dm Bbmaj7 Gm7 Dm', lead: NULL_A, pad: 'whole', bass: 'long', arp: 'broken:8:12' },
      { name: 'b', prog: 'Gm7 Dm Bbmaj7 A Gm7 Dm Bbmaj7 A', lead: NULL_B, v: { lead: 'piano' }, counter: bars('G3:16', 'D4:16', 'Bb3:16', 'E3:16', 'G3:16', 'D4:16', 'Bb3:16', 'E3:16'), pad: 'whole', bass: 'long', arp: 'broken:4:12', drums: 'low', vol: 1.05 },
    ],
  },

  corona_muscle: {
    title: 'Under the Skin', bpm: 72, hall: 0.34, loud: 0.13, voices: { lead: 'cello', pad: 'organ', bass: 'sub', arp: 'pluck', counter: 'choir' },
    drums: { heart: { heart: 'x.......x.......', tom: '..............o.' } },
    sections: [
      { name: 'a', prog: 'Em Am B7 Em C Am B7 B7', lead: MUSCLE_A, pad: 'whole', bass: 'long', arp: 'broken:4:-12', drums: 'heart' },
      { name: 'b', prog: 'Am Em C B7 Am Em B7 Em', lead: MUSCLE_B, v: { lead: 'violin' }, counter: bars('C4:16', 'B3:16', 'G3:16', 'F#3:16', 'C4:16', 'G3:16', 'F#3:16', 'E3:16'), pad: 'whole', bass: 'oom', arp: 'broken:2:-12', drums: 'heart', hit: 'boom', vol: 1.06 },
    ],
  },

  empyrean_dawn: {
    title: 'Above the Last Cloud', bpm: 70, hall: 0.6, loud: 0.13, voices: { lead: 'choir', pad: 'strings', bass: 'cello', arp: 'nylon', counter: 'horn' },
    drums: { sun: { timpani: 'x...............' } },
    sections: [
      { name: 'a', prog: 'C G Am F C G F G', lead: SKY_A, pad: 'whole', bass: 'long', arp: 'ping:2:0' },
      { name: 'b', prog: 'F C G Am F C G C', lead: SKY_B, counter: bars('C5:16', 'E5:16', 'D5:16', 'E5:16', 'C5:16', 'E5:16', 'D5:16', 'E5:16'), double: { voice: 'violin', shift: 12, gain: 0.4 }, pad: 'whole', bass: 'oom', arp: 'ping:2:0', drums: 'sun', hit: 'crash', fill: true, vol: 1.1, ramp: 1.12 },
    ],
  },

  lethe: {
    title: 'A Room That Forgets You', bpm: 46, hall: 0.7, loud: 0.11, voices: { lead: 'theremin', pad: 'drone', bass: 'sub', arp: 'box', counter: 'cello' },
    drums: { low: { boom: 'x...............' } }, mix: { pad: 0.4 },
    sections: [
      { name: 'a', prog: 'Em Fmaj7 Em Bdim Em Fmaj7 Bdim Em', lead: LETHE_A, pad: 'whole', bass: 'long', arp: 'broken:4:12' },
      { name: 'b', prog: 'Fmaj7 Em Bdim Em C Em Fmaj7 Em', lead: LETHE_B, v: { lead: 'ocarina' }, pad: 'whole', bass: 'long', arp: 'broken:4:12', drums: 'low', vol: 1.05 },
    ],
  },



};

import { MORE } from './pieces_more.js';
Object.assign(PIECES, MORE);
