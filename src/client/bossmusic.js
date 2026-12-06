// The Puppet Master's song. The built-in one is our own tune, made here out of simple waves. You may use a song of your
// own instead (a file you have): it is kept in this browser only and is never part of the game's files.

const RATE = 22050, BEAT = 60 / 160, BAR = BEAT * 4, SIX = BEAT / 4;
// D minor, leaning on the E flat above home: the verse, the long climb, and the top of it
const VERSE = [[50, 53, 57], [50, 53, 57], [51, 55, 58], [50, 53, 57], [50, 53, 57], [53, 57, 60], [51, 55, 58], [49, 52, 57]];
const CLIMB = [[46, 50, 53], [48, 52, 55], [50, 53, 57], [50, 53, 57], [43, 46, 50], [44, 48, 51], [45, 49, 52], [45, 49, 52]];
// the lead, in eighth notes: a note number, 0 a rest, -1 the note goes on
const LEAD = [
  74, -1, 77, 76, 74, -1, 69, -1, 72, 74, -1, 69, 65, -1, 67, 69,
  70, -1, 75, 79, -1, 75, 70, -1, 74, -1, 69, -1, 65, 69, 74, 77,
  81, -1, 77, 74, 81, -1, 77, 74, 77, -1, 81, 84, -1, 81, 77, 79,
  79, -1, 75, 70, 79, -1, 82, -1, 81, -1, 76, 73, 76, 79, 81, 85,
];
const SOAR = [ // over the climb: long notes, higher and higher
  77, -1, -1, -1, 74, -1, 77, -1, 79, -1, -1, -1, 76, -1, 79, -1,
  81, -1, -1, -1, -1, -1, 82, 81, 77, -1, -1, -1, 74, -1, -1, -1,
  79, -1, -1, 82, -1, -1, 86, -1, 87, -1, -1, 84, -1, -1, 80, -1,
  85, -1, -1, -1, 81, -1, -1, -1, 85, -1, 88, -1, 85, -1, 81, -1,
];
// the strings being pulled: a music box that turns the whole way through
const BOX = [86, 89, 93, 89, 86, 89, 94, 89];
const hz = n => 440 * 2 ** ((n - 69) / 12);
const square = (p, duty = 0.5) => (p % 1 < duty ? 1 : -1);
const triangle = p => 4 * Math.abs((p % 1) - 0.5) - 1;

/**
 * Render the loop: four bars of him arriving, then eight of the tune, eight of the climb, and eight with everything
 * at once. Organ, choir, brass, a snarling bass at the gallop, timpani and crashes.
 */
export function theme(context) {
  const BARS = 28;
  const buffer = context.createBuffer(1, Math.round(RATE * BAR * BARS), RATE), out = buffer.getChannelData(0);
  const hall = new Float32Array(out.length); // what goes round the room
  let noise = 1;
  const hiss = () => { noise = (noise * 16807) % 2147483647; return noise / 1073741824 - 1; };
  // (a sound past the end comes round to the beginning, so the loop has no seam)
  const add = (start, length, wave, wet = 0) => {
    const from = Math.round(start * RATE), n = Math.round(length * RATE);
    for (let i = 0; i < n; i++) {
      const v = wave(i / RATE, i / n) * Math.min(1, (n - i) / 200), at = (from + i) % out.length;
      out[at] += v;
      if (wet) hall[at] += v * wet;
    }
  };
  const sine = p => Math.sin(2 * Math.PI * p);
  const saw = p => 2 * (p % 1) - 1;

  const kick = (t, v = 0.6) => add(t, 0.2, (s, u) => sine(48 * s + 3.4 * (1 - Math.exp(-s * 30))) * v * (1 - u));
  const snare = (t, v = 0.28) => add(t, 0.18, (s, u) => (hiss() * 0.85 + sine(185 * s) * 0.5) * v * (1 - u) ** 2, 0.25);
  const hat = (t, v) => { let was = 0; add(t, 0.04, (s, u) => { const h = hiss(), o = h - was; was = h; return o * v * (1 - u) ** 2; }); };
  const crash = (t, v = 0.2) => { let was = 0; add(t, 1.7, (s) => { const h = hiss(), o = h - was * 0.6; was = h; return o * v * Math.exp(-s * 2.4); }, 0.35); };
  const timpani = (t, note, v = 0.5) => add(t, 0.9, s => (sine(hz(note) * s + 0.8 * (1 - Math.exp(-s * 10))) + 0.4 * sine(hz(note) * 1.5 * s) * Math.exp(-s * 8)) * v * Math.exp(-s * 4), 0.4);
  const bass = (t, len, note, v) => {
    let low = 0;
    add(t, len, (s, u) => {
      low += (Math.max(-0.75, Math.min(0.75, (saw(hz(note) * s) + saw(hz(note) * 1.012 * s) + square(hz(note) / 2 * s) * 0.4) * 2.6)) - low) * (0.14 + 0.4 * Math.exp(-s * 16));
      return low * v * Math.min(1, s * 300) * (1 - u * 0.4);
    });
  };
  const chug = (t, len, root, v) => { // a power chord, driven hard and muted
    let low = 0;
    add(t, len, (s, u) => {
      low += (Math.tanh((saw(hz(root) * s) + saw(hz(root + 7) * 1.004 * s) + saw(hz(root + 12) * 0.996 * s)) * 3) - low) * 0.32;
      return low * v * Math.min(1, s * 300) * (1 - u) ** 0.5;
    });
  };
  const organ = (t, len, note, v) => add(t, len, (s, u) =>
    (sine(hz(note) * s) + 0.7 * sine(hz(note) * 2.003 * s) + 0.5 * sine(hz(note) * 3 * s) + 0.35 * sine(hz(note) * 4.006 * s) + 0.2 * sine(hz(note) * 8 * s))
    * v * Math.min(1, s * 30) * Math.min(1, (1 - u) * 8), 0.3);
  const choir = (t, len, note, v) => add(t, len, (s, u) => {
    const p = hz(note) * s + 0.0011 * hz(note) * sine(5.3 * s);
    return (sine(p) + 0.55 * sine(p * 2) + 0.45 * sine(p * 3) + 0.2 * sine(p * 5) + 0.8 * sine(p * 1.007)) * v * Math.min(1, s * 5) * Math.min(1, (1 - u) * 4);
  }, 0.5);
  const brass = (t, len, note, v) => {
    let low = 0;
    add(t, len, (s, u) => {
      const p = hz(note) * s + 0.0006 * Math.sin(s * 38) * hz(note);
      low += (saw(p) + saw(p * 1.005) + saw(p * 0.5) * 0.4 - low) * (0.1 + 0.42 * Math.min(1, s * 20) * Math.exp(-s * 1.6));
      return low * v * Math.min(1, s * 90) * (1 - u * u * 0.6);
    }, 0.3);
  };
  const tine = (t, note, v) => add(t, 0.5, s => (sine(hz(note) * s) + 0.35 * sine(hz(note) * 3 * s)) * v * Math.exp(-s * 8), 0.4);
  const riser = (t, len, v) => { let low = 0; add(t, len, (s, u) => { low += (hiss() - low) * (0.02 + 0.7 * u * u); return (low + sine(110 * s + 90 * s * u * u) * 0.25) * v * u * u; }); };

  /** The tune from `notes`, starting at bar `from`, on brass (and `up` semitones with it). */
  const tune = (notes, from, volume, up) => {
    for (let k = 0; k < 64; k++) {
      if (notes[k] <= 0) continue;
      let held = 1;
      while (notes[(k + held) % 64] === -1 && k + held < 64) held++;
      const start = from * BAR + k * BEAT / 2, length = held * BEAT / 2 * 0.93;
      brass(start, length, notes[k] - 12, volume);
      if (up !== null) brass(start, length, notes[k] - 12 + up, volume * 0.6);
    }
  };

  for (let bar = 0; bar < BARS; bar++) {
    const t = bar * BAR;
    const part = bar < 4 ? 'arrive' : bar < 12 ? 'verse' : bar < 20 ? 'climb' : 'all';
    const chord = part === 'arrive' ? VERSE[[0, 0, 2, 7][bar]] : part === 'climb' ? CLIMB[bar - 12] : VERSE[(bar - 4) % 8];
    const root = chord[0] - 12, top = part === 'all';
    // the strings being pulled
    for (let e = 0; e < 8; e++) tine(t + e * BEAT / 2, BOX[(e + bar) % 8] - (bar % 8 === 7 ? 1 : 0), part === 'arrive' ? 0.11 : 0.045);
    if ((bar - 4) % 8 === 0 || bar === 0) crash(t, 0.26);
    if (part === 'arrive') { // great blows, an organ, and something winding up
      for (const note of [root - 12, ...chord]) organ(t, BAR * 0.97, note, 0.055);
      choir(t, BAR, chord[0] + 12, 0.045);
      for (const beat of bar < 3 ? [0, 1.5] : [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.25, 3.5, 3.75]) {
        timpani(t + beat * BEAT, root - 12 + (bar === 3 ? Math.floor(beat) : 0), 0.55);
        kick(t + beat * BEAT, 0.5);
      }
      if (bar === 2) riser(t, BAR * 2, 0.34);
      continue;
    }
    // the gallop: bass and chords
    for (let s = 0; s < 16; s++) {
      if (s % 4 === 1) continue;
      const note = root - 12 + (s % 8 === 6 ? 12 : s === 15 ? 1 : 0);
      bass(t + s * SIX, SIX * 0.85, note, s % 4 === 0 ? 0.2 : 0.14);
    }
    for (const s of part === 'climb' ? [0, 8] : [0, 3, 6, 8, 11, 14]) chug(t + s * SIX, part === 'climb' ? SIX * 7 : SIX * 1.8, root, 0.09);
    // drums: two feet at the top
    for (let s = 0; s < 16; s++) {
      if (top ? s % 2 === 0 || s % 4 === 3 : [0, 3, 8, 10, 11].includes(s)) kick(t + s * SIX, s % 4 === 0 ? 0.6 : 0.38);
      if (s % 8 === 4) snare(t + s * SIX, 0.32);
      hat(t + s * SIX, s % 4 === 2 ? 0.1 : 0.05);
    }
    if (bar % 4 === 3) for (let k = 0; k < 4; k++) timpani(t + (12 + k) * SIX, root + 5 - k * 2, 0.22 + k * 0.07);
    if (part !== 'verse') {
      for (const note of chord) organ(t, BAR * 0.96, note, 0.036);
      choir(t, BAR, chord[0] + 12, 0.05);
      choir(t, BAR, chord[2] + 12, 0.04);
    } else if (bar % 2 === 0) choir(t, BAR * 0.5, chord[0] + 12, 0.07); // a shout
    if (part === 'climb') for (let s = 0; s < 16; s++) add(t + s * SIX, SIX * 0.8, (u, v) => square(hz(chord[s % 3] + (s % 6 > 2 ? 24 : 12)) * u, 0.25) * 0.045 * (1 - v));
    if (bar === 11 || bar === 19 || bar === 27) {
      riser(t, BAR, 0.3);
      for (let s = 8; s < 16; s++) snare(t + s * SIX, 0.08 + (s - 8) * 0.03);
    }
  }
  tune(LEAD, 4, 0.1, null);
  tune(SOAR, 12, 0.11, 12);
  tune(LEAD, 20, 0.11, 12);
  for (let bar = 20; bar < 28; bar++) organ(bar * BAR, BAR * 0.96, VERSE[bar % 8 === 4 ? 0 : (bar - 4) % 8][0] - 24, 0.07); // the lowest pipes under all of it

  // the room: three echoes feeding themselves
  for (const delay of [1117, 1777, 2633]) {
    const line = new Float32Array(delay);
    for (let i = 0, k = 0; i < out.length; i++, k = (k + 1) % delay) {
      const echo = line[k];
      line[k] = hall[i] + echo * 0.62;
      out[i] += echo * 0.2;
    }
  }
  let sum = 0;
  for (let i = 0; i < out.length; i++) sum += out[i] * out[i];
  const gain = 0.27 / Math.sqrt(sum / out.length);
  for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i] * gain * 1.15) * 0.9;
  return buffer;
}

/**
 * While he dies: his own tune coming apart, on a music box. Played once, in step with the death scene: the first lines
 * slow down and sag out of tune, a low organ holds under them, a crash when his face bursts (6 s), then something
 * quiet and in a major key as it is over.
 */
export function dirge(context) {
  const buffer = context.createBuffer(1, RATE * 14, RATE), out = buffer.getChannelData(0);
  let noise = 7;
  const hiss = () => { noise = (noise * 16807) % 2147483647; return noise / 1073741824 - 1; };
  const add = (start, length, wave) => {
    const from = Math.round(start * RATE), n = Math.round(length * RATE);
    for (let i = 0; i < n && from + i < out.length; i++) out[from + i] += wave(i / RATE, i / n);
  };
  const sine = p => Math.sin(2 * Math.PI * p);
  // a struck tine: bright at once, then a long fade; `sag` lets the pitch droop
  const bell = (start, note, volume, sag = 0) => add(start, 2.2, t => {
    const p = hz(note) * (t - sag * t * t / 2);
    return (sine(p) + 0.35 * sine(p * 2) + 0.12 * sine(p * 4.2)) * volume * Math.min(1, t * 400) * Math.exp(-t * 2.6);
  });
  const organ = (start, length, note, volume) => add(start, length, (t, u) =>
    (triangle(hz(note) * t) + 0.4 * sine(hz(note) * 2.003 * t)) * volume * Math.min(1, t * 3) * Math.min(1, (1 - u) * 4));
  // the lead, slower and slower
  let at = 0.2, gap = 0.24;
  [74, 77, 76, 74, 69, 72, 74, 69, 65, 67, 69, 65, 62].forEach((note, i) => {
    bell(at, note, 0.22, i * 0.004);
    at += gap;
    gap *= 1.09;
  });
  for (const [start, length, root] of [[0, 2.1, 38], [2, 2.1, 37], [4, 2.1, 36]]) for (const above of [0, 7, 15]) organ(start, length, root + above, 0.07);
  for (let t = 0, step = 0.5; t < 5.8; t += step, step = Math.max(0.18, step * 0.9)) add(t, 0.16, (s, u) => sine(70 * s - 90 * s * s) * 0.4 * (1 - u)); // a failing heart
  // his face bursts
  add(6, 1.8, (s, u) => hiss() * 0.5 * (1 - u) ** 3 + sine(55 * s - 12 * s * s) * 0.5 * (1 - u) ** 2);
  [86, 81, 77, 74, 70, 65].forEach((note, i) => bell(6 + i * 0.07, note, 0.12, 0.05));
  // and it is over
  for (const above of [0, 7, 12, 16]) organ(7.4, 6.4, 50 + above, 0.05);
  [74, 78, 81, 86, 81, 90].forEach((note, i) => bell(7.8 + i * 0.7, note, 0.14));
  for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i] * 1.2) * 0.8;
  return buffer;
}

// ---- your own song ----

const open = () => new Promise((resolve, reject) => {
  const request = indexedDB.open('unmapped-songs', 1);
  request.onupgradeneeded = () => request.result.createObjectStore('songs');
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});
async function store(mode, run) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const request = run(db.transaction('songs', mode).objectStore('songs'));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// the Puppet Master's fight takes a song of yours
const KEY = { boss: 'unmapped.bossSong' };
const names = { boss: null }; // the files in use, if any
for (const slot in KEY) try { names[slot] = localStorage.getItem(KEY[slot]); } catch { /* no storage here */ }
export const ownSong = (slot = 'boss') => names[slot];
/** The bytes of your song, or null. */
export const ownData = (slot = 'boss') => (names[slot] ? store('readonly', s => s.get(slot)).then(blob => blob?.arrayBuffer() ?? null).catch(() => null) : Promise.resolve(null));

export async function keepSong(file, slot = 'boss') {
  await store('readwrite', s => s.put(file, slot));
  names[slot] = file.name;
  localStorage.setItem(KEY[slot], file.name);
}
export async function dropSong(slot = 'boss') {
  names[slot] = null;
  localStorage.removeItem(KEY[slot]);
  await store('readwrite', s => s.delete(slot)).catch(() => {});
}
