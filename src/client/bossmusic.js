// The Puppet Master's song. The built-in one is our own tune, made here out of simple waves. You may use a song of your
// own instead (a file you have): it is kept in this browser only and is never part of the game's files.

const RATE = 22050, BEAT = 60 / 148, BAR = BEAT * 4;
const CHORDS = [[50, 53, 57], [50, 53, 57], [46, 50, 53], [48, 52, 55], [50, 53, 57], [53, 57, 60], [43, 46, 50], [45, 49, 52]];
// the lead, in eighth notes: a note number, 0 a rest, -1 the note goes on
const LEAD = [
  74, -1, 77, 76, 74, -1, 69, -1, 72, 74, -1, 69, 65, -1, 67, 69,
  70, -1, 74, 77, -1, 74, 70, -1, 72, -1, 76, 79, -1, 76, 72, 76,
  81, -1, 77, 74, 81, -1, 77, 74, 77, -1, 81, 84, -1, 81, 77, 79,
  79, -1, 74, 70, 79, -1, 82, -1, 81, -1, 76, 73, 76, 79, 81, 85,
];
const hz = n => 440 * 2 ** ((n - 69) / 12);
const square = (p, duty = 0.5) => (p % 1 < duty ? 1 : -1);
const triangle = p => 4 * Math.abs((p % 1) - 0.5) - 1;

/** Render the loop: twice through the eight bars, the second time with the lead doubled. */
export function theme(context) {
  const buffer = context.createBuffer(1, Math.round(RATE * BAR * 16), RATE), out = buffer.getChannelData(0);
  let noise = 1;
  const hiss = () => { noise = (noise * 16807) % 2147483647; return noise / 1073741824 - 1; };
  const add = (start, length, wave) => {
    const from = Math.round(start * RATE), n = Math.round(length * RATE);
    for (let i = 0; i < n && from + i < out.length; i++) out[from + i] += wave(i / RATE, i / n);
  };
  const tone = (start, length, note, volume, shape, vibrato = 0) => add(start, length, (t, u) =>
    shape(hz(note) * (t + (vibrato ? Math.sin(t * 38) * vibrato : 0))) * volume * Math.min(1, t * 200) * (1 - u * u * 0.7));
  for (let bar = 0; bar < 16; bar++) {
    const t = bar * BAR, chord = CHORDS[bar % 8], second = bar >= 8;
    for (let e = 0; e < 8; e++) {
      tone(t + e * BEAT / 2, BEAT / 2 * 0.85, chord[0] - 12 + (e % 2 ? 12 : 0), 0.17, triangle);
      tone(t + e * BEAT / 2, BEAT / 2 * 0.6, chord[0] - 12 + (e % 2 ? 12 : 0), 0.05, p => square(p));
      add(t + e * BEAT / 2, e % 2 ? 0.07 : 0.03, (s, u) => hiss() * 0.07 * (1 - u) ** 2); // hat
    }
    for (let s = 0; s < 16; s++) tone(t + s * BEAT / 4, BEAT / 4 * 0.8, chord[[0, 1, 2, 1][s % 4]] + 12 + (s % 8 > 3 ? 12 : 0), 0.045, p => square(p, 0.25));
    for (const beat of [0, 2, 2.5]) add(t + beat * BEAT, 0.14, (s, u) => Math.sin(2 * Math.PI * (130 * s - 280 * s * s)) * 0.5 * (1 - u));
    for (const beat of [1, 3]) add(t + beat * BEAT, 0.13, (s, u) => (hiss() * 0.24 + Math.sin(s * 1200) * 0.08) * (1 - u) ** 2);
  }
  for (let k = 0; k < 128; k++) {
    const note = LEAD[k % 64];
    if (note <= 0) continue;
    let held = 1;
    while (LEAD[(k + held) % 64] === -1) held++;
    const start = k * BEAT / 2, length = held * BEAT / 2 * 0.92;
    tone(start, length, note, 0.13, p => square(p, 0.5), 0.0005);
    if (k >= 64) tone(start, length, note - 12, 0.08, p => square(p, 0.125));
    else tone(start + BEAT * 0.75, length * 0.6, note, 0.035, p => square(p, 0.25)); // an echo
  }
  for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i] * 1.2) * 0.8;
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
