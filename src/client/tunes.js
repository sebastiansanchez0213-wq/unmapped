// ORIGINAL SONGS (web only), written for the routes and made here from square waves, triangles and noise.
// A bar is eight eighth-notes: a note (E5), '-' to hold it, '.' to rest. Each chord lasts one bar.

const SONGS = {
  // bright and walking: the first road out
  tune_road: {
    bpm: 132, drums: 'march', duty: 0.5,
    chords: 'C G Am F C G F G Am F C G Am F G G',
    lead: `E5 - G5 C6 - B5 G5 . | D5 - G5 B5 - A5 G5 . | C5 E5 A5 - G5 - E5 . | F5 - A5 G5 F5 E5 D5 .
      E5 - G5 C6 - D6 E6 . | D6 - B5 G5 - A5 B5 . | C6 - A5 F5 - A5 C6 . | B5 - - - D6 - G5 .
      A5 A5 . E5 A5 - C6 - | A5 - F5 - C5 F5 A5 - | G5 G5 . E5 G5 - C6 - | B5 - G5 - D5 G5 B5 -
      C6 - B5 A5 E5 - A5 - | F5 - G5 A5 C6 - A5 - | G5 - A5 B5 D6 - B5 - | G5 - - - . G4 B4 D5`,
  },
  // light and swaying
  tune_breeze: {
    bpm: 112, drums: 'soft', duty: 0.25,
    chords: 'F Am Bb C F Dm Gm C Bb C Am Dm Bb C F F',
    lead: `A5 - - C6 A5 - F5 - | E5 - - A5 C6 - - . | D6 - C6 Bb5 - F5 - - | G5 - - E5 C5 - . .
      A5 - - C6 F6 - E6 - | D6 - A5 - F5 - . . | Bb5 - A5 G5 - D5 G5 - | E5 - - - . C5 E5 G5
      F5 - Bb5 - D6 - C6 Bb5 | C6 - G5 - E5 - - . | C6 - A5 - E5 - A5 - | F5 - - D5 A5 - - .
      D5 F5 Bb5 - A5 - F5 - | E5 G5 C6 - Bb5 - G5 - | A5 - - - F5 - C5 - | F5 - - - . . . .`,
  },
  // quick, for neon planets
  tune_neon: {
    bpm: 146, drums: 'drive', duty: 0.125,
    chords: 'Am Am F G Am Am F E Dm Am E Am Dm F E E',
    lead: `A5 . E5 A5 . C6 B5 . | A5 . E5 A5 . E6 D6 C6 | A5 . F5 A5 . C6 A5 F5 | B5 . G5 B5 . D6 B5 G5
      A5 . E5 A5 . C6 B5 . | A5 . C6 E6 . D6 C6 B5 | C6 - A5 F5 C6 - A5 F5 | B5 - Ab5 E5 B5 - - .
      D5 F5 A5 D6 - A5 F5 . | C5 E5 A5 C6 - A5 E5 . | B4 E5 Ab5 B5 - Ab5 E5 . | A5 - - E5 C5 - . .
      D6 - C6 A5 F5 - A5 - | C6 - A5 F5 C5 - F5 - | E5 - Ab5 B5 E6 - D6 - | B5 - - - E5 - . .`,
  },
  // slow and wide, for the far roads
  tune_drift: {
    bpm: 86, drums: 'none', duty: 0.5,
    chords: 'Em C G D Em C Am B C D Em Em C Am B Em',
    lead: `B5 - - - G5 - E5 - | G5 - - - - - E5 G5 | D6 - - - B5 - G5 - | A5 - - - - - . .
      B5 - - E6 D6 - B5 - | C6 - - - G5 - E5 - | A5 - - C6 B5 - A5 - | Gb5 - - - B5 - . .
      E5 - G5 - C6 - - - | Gb5 - A5 - D6 - - - | E6 - - - D6 - B5 - | G5 - - - - - . .
      C6 - B5 - G5 - E5 - | A5 - - - E5 - C5 - | Eb5 - Gb5 - B5 - A5 - | E5 - - - - - . .`,
  },
  // proud and rolling, for the long hauls
  tune_long: {
    bpm: 124, drums: 'march', duty: 0.25,
    chords: 'D A Bm G D A G A G D Em A Bm G A D',
    lead: `D5 - - A5 - Gb5 A5 - | E5 - - A5 - Db6 B5 A5 | B5 - Gb5 D5 - Gb5 B5 - | G5 - - B5 D6 - - .
      A5 - - D6 - E6 Gb6 - | E6 - Db6 A5 - E5 A5 - | B5 - D6 B5 G5 - D5 - | E5 - - - A5 - . .
      G5 - B5 D6 - B5 G5 - | Gb5 - A5 D6 - A5 Gb5 - | E5 - G5 B5 - G5 E5 - | A5 - - Db6 E6 - - .
      D6 - B5 - Gb5 - B5 - | D6 - B5 - G5 - B5 - | Db6 - E6 - A5 - Db6 - | D6 - - - - - . .`,
  },
  // the waystation: warm, a shop bell in it
  tune_town: {
    bpm: 100, drums: 'soft', duty: 0.25,
    chords: 'G Em C D G Em Am D C D Bm Em C D G G',
    lead: `B5 D6 B5 - G5 - D5 - | G5 B5 G5 - E5 - . . | C6 E6 C6 - G5 - E5 - | Gb5 A5 D6 - A5 - . .
      B5 - D6 - G6 - D6 - | E6 - B5 - G5 - E5 - | A5 - C6 - E6 - C6 - | D6 - A5 - Gb5 - . .
      E5 G5 C6 - - - E6 - | D6 - A5 - - - Gb5 - | D6 - B5 - Gb5 - B5 - | G5 - - - E5 - . .
      C6 - B5 - A5 - G5 - | A5 - D6 - C6 - A5 - | G5 - B5 - D6 - B5 - | G5 - - - . . . .`,
  },
  // another pilot wants a race
  tune_rival: {
    bpm: 168, drums: 'drive', duty: 0.125,
    chords: 'Em Em C D Em Em Am B C D Em Em Am C B B',
    lead: `E5 G5 B5 E6 . E6 D6 B5 | E5 G5 B5 E6 . G6 Gb6 D6 | E6 . C6 G5 E6 . C6 G5 | Gb6 . D6 A5 Gb6 . D6 A5
      B5 B5 . G5 B5 - E6 - | B5 B5 . G5 B5 - G6 - | A5 C6 E6 C6 A5 C6 E6 C6 | B5 Eb6 Gb6 Eb6 B5 - . .
      C6 - - E6 - C6 G5 - | D6 - - Gb6 - D6 A5 - | E6 - - B5 E6 - G6 - | Gb6 - E6 - B5 - . .
      E6 D6 C6 B5 A5 B5 C6 E6 | G6 E6 C6 G5 C6 E6 G6 E6 | Gb6 - Eb6 - B5 - Gb5 - | B5 B5 B5 . B5 B5 B5 .`,
  },
};

export const TUNES = Object.keys(SONGS);

const SEMI = { C: 0, Db: 1, D: 2, Eb: 3, E: 4, F: 5, Gb: 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };
const hz = midi => 440 * 2 ** ((midi - 69) / 12);
const midiOf = note => 12 * (Number(note.at(-1)) + 1) + SEMI[note.slice(0, -1)];

/** [start, length, midi] for every note of the tune, in eighths. */
export function notesOf(name) {
  const tokens = SONGS[name].lead.split(/[\s|]+/).filter(Boolean), out = [];
  let held = null;
  tokens.forEach((t, i) => {
    if (t === '-') { if (held) held[1]++; return; }
    held = t === '.' ? null : [i, 1, midiOf(t)];
    if (held) out.push(held);
  });
  return { steps: tokens.length, notes: out };
}

/** The whole loop as a sound. */
export function tune(context, name) {
  const song = SONGS[name], rate = 22050, { steps, notes } = notesOf(name), step = Math.round(rate * 30 / song.bpm);
  const buffer = context.createBuffer(1, steps * step, rate), out = buffer.getChannelData(0), length = out.length;
  const voice = (at, len, freq, gain, wave, decay) => {
    for (let i = 0; i < len && at + i < length; i++) {
      const phase = (i * freq / rate) % 1;
      const edge = Math.min(1, i / 60, (len - i) / 200);
      out[at + i] += wave(phase) * gain * edge * (1 - decay * i / len);
    }
  };
  const square = duty => p => (p < duty ? 1 : -1);
  const triangle = p => 4 * Math.abs(p - 0.5) - 1;
  for (const [start, len, midi] of notes) {
    voice(start * step, Math.round(len * step * 0.94), hz(midi), 0.11, square(song.duty), 0.45);
    voice(start * step + step * 3 / 2 | 0, Math.round(len * step * 0.7), hz(midi), 0.025, square(song.duty), 0.6); // its echo
  }
  song.chords.split(' ').forEach((chord, bar) => {
    const minor = chord.endsWith('m'), root = 36 + SEMI[minor ? chord.slice(0, -1) : chord], tones = [0, minor ? 3 : 4, 7, 12];
    const at = bar * 8 * step;
    for (let i = 0; i < 8; i++) {
      const bass = song.drums === 'none' ? (i === 0 ? 0 : null) : i % 2 ? (song.drums === 'drive' ? 12 : null) : [0, 7, 0, 7][i / 2];
      if (bass !== null) voice(at + i * step, step * (song.drums === 'none' ? 8 : 1), hz(root + bass), 0.2, triangle, 0.5);
      voice(at + i * step, step, hz(root + 24 + tones[[0, 1, 2, 3, 2, 1, 2, 1][i]]), song.drums === 'none' ? 0.05 : 0.035, square(0.5), 0.8); // the rolling chord
    }
  });
  if (song.drums !== 'none') {
    let seed = 1;
    const hiss = () => ((seed = (seed * 16807) % 2147483647) / 1073741823.5) - 1;
    for (let i = 0; i < steps; i++) {
      const at = i * step, beat = i % 8;
      if (beat === 0 || beat === 4 || (song.drums === 'drive' && beat === 3)) { // kick
        let p = 0;
        for (let k = 0; k < 1800 && at + k < length; k++) { p += (120 - 80 * k / 1800) / rate; out[at + k] += triangle(p % 1) * 0.26 * (1 - k / 1800); }
      }
      if (beat === 2 || beat === 6) for (let k = 0; k < 2200 && at + k < length; k++) out[at + k] += hiss() * (song.drums === 'soft' ? 0.05 : 0.11) * (1 - k / 2200) ** 2; // snare
      if (song.drums !== 'soft' || i % 2) for (let k = 0; k < 450 && at + k < length; k++) out[at + k] += hiss() * 0.035 * (1 - k / 450); // hat
    }
  }
  return buffer;
}
