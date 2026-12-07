// THE SCORE (web only): every place's music, written here from nothing. Each world has a voice of its own (its scale,
// metre, instruments and percussion), and each place in a world its own tune in that voice. The same name always makes
// the same piece. Pure arithmetic: no sound is played here (composer-worker.js runs it, audio.js plays it).

import { PIECES } from './pieces.js';
import { perform } from './score.js';

export const RATE = 32000;

// ---- chance, the same every time ----

function chance(name) {
  let s = 2166136261;
  for (const c of name) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  return () => {
    s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909);
    s = (s + 1831565813) | 0;
    return ((s >>> 0) % 100000) / 100000;
  };
}

// ---- the instruments ----

const TABLE = 4096, SINE = new Float32Array(TABLE);
for (let i = 0; i < TABLE; i++) SINE[i] = Math.sin(i / TABLE * Math.PI * 2);
const sin = phase => SINE[(phase * TABLE) & (TABLE - 1)]; // (phase in turns, never below nought)
const hz = midi => 440 * 2 ** ((midi - 69) / 12);

/** Adds a sound `seconds` long into the mix at `at` (samples): wave(t, i) gives it, `pan` -1 to 1, `wet` to the hall. */
function put(mix, at, seconds, gain, pan, wet, wave) {
  const n = Math.min(Math.round(seconds * RATE), mix.l.length - at);
  const l = gain * Math.sqrt((1 - pan) / 2), r = gain * Math.sqrt((1 + pan) / 2);
  for (let i = 0; i < n; i++) {
    const v = wave(i / RATE, i) * Math.min(1, i / 40, (n - i) / 300);
    mix.l[at + i] += v * l;
    mix.r[at + i] += v * r;
    mix.send[at + i] += v * gain * wet;
  }
}

const rise = (t, a) => (t < a ? t / a : 1);
const fall = (t, len, r) => (t < len ? 1 : Math.max(0, 1 - (t - len) / r));
const noise = rng => { let s = 1 + Math.floor(rng * 9999); return () => ((s = (s * 16807) % 2147483647) / 1073741823.5) - 1; };

// each: (mix, at, length in seconds, midi note, loudness, pan, hall)
const VOICES = {
  bell(mix, at, len, m, g, p, w) {
    const f = hz(m);
    put(mix, at, len + 1.2, g, p, w, t => sin(f * t + sin(f * 3.5 * t) * 0.35 * Math.exp(-t * 4) + 8) * Math.exp(-t * 2.2));
  },
  glass(mix, at, len, m, g, p, w) {
    const f = hz(m);
    put(mix, at, len + 1.6, g, p, w, t => rise(t, 0.03) * (sin(f * t) + 0.35 * sin(f * 2.76 * t) * Math.exp(-t * 3) + 0.15 * sin(f * 5.4 * t) * Math.exp(-t * 6)) * Math.exp(-t * 1.4) * 0.8);
  },
  box(mix, at, len, m, g, p, w) { // a music box
    const f = hz(m);
    put(mix, at, 1.4, g, p, w, t => (sin(f * t) + 0.4 * sin(f * 3 * t) * Math.exp(-t * 8) + 0.2 * sin(f * 5.93 * t) * Math.exp(-t * 14)) * Math.exp(-t * 3.4));
  },
  marimba(mix, at, len, m, g, p, w) {
    const f = hz(m);
    put(mix, at, 0.7, g, p, w, t => (sin(f * t) * Math.exp(-t * 6) + 0.45 * sin(f * 4 * t) * Math.exp(-t * 22)) * rise(t, 0.003));
  },
  kalimba(mix, at, len, m, g, p, w) {
    const f = hz(m);
    put(mix, at, 1.1, g, p, w, t => sin(f * t + 0.12 * sin(f * 5 * t) * Math.exp(-t * 18) + 8) * Math.exp(-t * 4));
  },
  pluck(mix, at, len, m, g, p, w) { // a string, plucked (Karplus and Strong)
    const n = Math.max(2, Math.round(RATE / hz(m))), line = new Float32Array(n), hiss = noise(m / 128);
    for (let i = 0; i < n; i++) line[i] = hiss();
    let k = 0;
    put(mix, at, Math.min(2, len + 0.6), g * 0.9, p, w, () => {
      const v = line[k], next = line[(k + 1) % n];
      line[k] = (v + next) * 0.4975;
      k = (k + 1) % n;
      return v;
    });
  },
  harp(mix, at, len, m, g, p, w) { // brighter and shorter: a harpsichord
    const f = hz(m);
    put(mix, at, Math.min(1, len + 0.3), g * 0.5, p, w, t => {
      let v = 0;
      for (let k = 1; k <= 7; k++) v += sin(f * k * t) * Math.exp(-t * (2.5 + k * 1.1)) / Math.sqrt(k);
      return v;
    });
  },
  pad(mix, at, len, m, g, p, w) {
    const f = hz(m);
    let low = 0;
    put(mix, at, len + 0.7, g, p, w, t => {
      const saw = ((f * 0.996 * t) % 1) + ((f * t + 0.33) % 1) + ((f * 1.004 * t + 0.66) % 1) - 1.5;
      low += (saw - low) * (0.07 + 0.03 * sin(t * 0.11 + 1));
      return low * 1.2 * rise(t, Math.min(0.6, len / 3)) * fall(t, len, 0.7);
    });
  },
  choir(mix, at, len, m, g, p, w) {
    const f = hz(m);
    put(mix, at, len + 0.6, g * 0.6, p, w, t => {
      const v = f * t + 0.004 * f / 5.2 * sin(5.2 * t) + 8;
      return (sin(v) + 0.5 * sin(v * 2) + 0.38 * sin(v * 3) + 0.12 * sin(v * 5) + 0.7 * sin(v * 1.006)) * rise(t, Math.min(0.35, len / 2)) * fall(t, len, 0.6) * 0.5;
    });
  },
  organ(mix, at, len, m, g, p, w) {
    const f = hz(m);
    put(mix, at, len + 0.2, g * 0.5, p, w, t => (sin(f * t) + 0.5 * sin(f * 2 * t) + 0.3 * sin(f * 3.01 * t) + 0.2 * sin(f * 4 * t)) * rise(t, 0.04) * fall(t, len, 0.18) * (0.9 + 0.1 * sin(6 * t)) * 0.6);
  },
  flute(mix, at, len, m, g, p, w) {
    const f = hz(m), hiss = noise(m / 128);
    let air = 0;
    put(mix, at, len + 0.2, g, p, w, t => {
      const v = f * t + 0.006 * f / 5 * sin(5 * t) * rise(t, 0.4) + 8;
      air += (hiss() - air) * 0.25;
      return (sin(v) + 0.18 * sin(v * 2) + air * (0.1 + 0.3 * Math.exp(-t * 12))) * rise(t, 0.06) * fall(t, len, 0.15) * 0.85;
    });
  },
  strings(mix, at, len, m, g, p, w) {
    const f = hz(m);
    let low = 0;
    put(mix, at, len + 0.3, g, p, w, t => {
      const v = f * t + 0.005 * f / 5.8 * sin(5.8 * t) * rise(t, 0.3) + 8;
      low += (((v % 1) + ((v * 1.007) % 1) - 1) - low) * 0.18;
      return low * rise(t, 0.12) * fall(t, len, 0.25);
    });
  },
  brass(mix, at, len, m, g, p, w) {
    const f = hz(m);
    let low = 0;
    put(mix, at, len + 0.15, g, p, w, t => {
      low += ((((f * t) % 1) + ((f * 1.003 * t) % 1) - 1) - low) * (0.06 + 0.28 * Math.min(1, t * 12) * Math.exp(-t * 1.5));
      return low * 1.1 * rise(t, 0.03) * fall(t, len, 0.12);
    });
  },
  chip(mix, at, len, m, g, p, w) {
    const f = hz(m);
    put(mix, at, len, g * 0.35, p, w, t => (((f * t) % 1) < 0.22 + 0.18 * sin(t * 0.7 + 1) ? 1 : -1) * (1 - 0.5 * t / len));
  },
  theremin(mix, at, len, m, g, p, w) {
    const f = hz(m), from = hz(m - 3);
    let phase = 0;
    put(mix, at, len + 0.25, g, p, w, t => {
      phase += (from + (f - from) * Math.min(1, t / 0.12)) * (1 + 0.012 * sin(5.5 * t + 1) * rise(t, 0.2)) / RATE;
      return (sin(phase) + 0.12 * sin(phase * 2)) * rise(t, 0.09) * fall(t, len, 0.2);
    });
  },
  blip(mix, at, len, m, g, p, w) { // something wet
    const f = hz(m);
    put(mix, at, 0.45, g, p, w, t => sin(f * t + f * 0.025 * (1 - Math.exp(-t * 28)) + 8) * Math.exp(-t * 7) * rise(t, 0.004));
  },
  grit(mix, at, len, m, g, p, w) { // a bass driven until it snarls: for fights
    const f = hz(m);
    let low = 0;
    put(mix, at, len + 0.05, g, p, w, t => {
      const saw = ((f * t) % 1) + ((f * 1.011 * t + 0.4) % 1) - 1 + (((f * 0.5 * t) % 1) < 0.5 ? 0.35 : -0.35);
      low += (Math.max(-0.7, Math.min(0.7, saw * 3)) - low) * (0.08 + 0.3 * Math.exp(-t * 14));
      return low * rise(t, 0.004) * fall(t, len, 0.04);
    });
  },
  sub(mix, at, len, m, g, p, w) {
    const f = hz(m);
    put(mix, at, len + 0.1, g, p, w, t => (sin(f * t) + 0.25 * sin(f * 2 * t) + 0.08 * sin(f * 3 * t)) * rise(t, 0.012) * fall(t, len, 0.08) * (0.7 + 0.3 * Math.exp(-t * 3)));
  },
  // ---- the wider band (each place picks its own) ----
  accordion(mix, at, len, m, g, p, w) { // a musette: two reeds a hair apart, the bellows breathing
    const f = hz(m);
    put(mix, at, len + 0.12, g * 0.42, p, w, t => {
      let v = 0;
      for (let k = 1; k <= 6; k++) v += (sin(f * k * t + 8) + sin(f * 1.0042 * k * t + 8.4)) * (k % 2 ? 1 : 0.55) / k;
      return v * (0.88 + 0.12 * sin(5.7 * t)) * rise(t, 0.035) * fall(t, len, 0.1);
    });
  },
  oboe(mix, at, len, m, g, p, w) { // a nasal reed with a vibrato that arrives late
    const f = hz(m);
    put(mix, at, len + 0.15, g * 0.7, p, w, t => {
      const v = f * t + 0.005 * f / 5.3 * sin(5.3 * t) * rise(t, 0.35) + 8;
      return (sin(v) + 0.85 * sin(v * 2) + 0.62 * sin(v * 3) + 0.38 * sin(v * 4) + 0.2 * sin(v * 5) + 0.1 * sin(v * 7)) * rise(t, 0.05) * fall(t, len, 0.12) * 0.55;
    });
  },
  steel(mix, at, len, m, g, p, w) { // a steel pan
    const f = hz(m);
    put(mix, at, 0.9, g, p, w, t => (sin(f * t + 8) * Math.exp(-t * 3.2) + 0.55 * sin(f * 2 * t + 8) * Math.exp(-t * 4.5) + 0.22 * sin(f * 3.01 * t + 8) * Math.exp(-t * 7) + 0.1 * sin(f * 4.2 * t + 8) * Math.exp(-t * 12)) * rise(t, 0.002));
  },
  banjo(mix, at, len, m, g, p, w) { // a short bright string with a twang
    const n = Math.max(2, Math.round(RATE / hz(m))), line = new Float32Array(n), hiss = noise(m / 111);
    for (let i = 0; i < n; i++) line[i] = hiss() * (i % 2 ? 1 : 0.6);
    let k = 0;
    put(mix, at, Math.min(0.9, len + 0.15), g * 0.95, p, w, () => { const v = line[k]; line[k] = (v + line[(k + 1) % n]) * 0.48; k = (k + 1) % n; return v; });
  },
  glassharm(mix, at, len, m, g, p, w) { // a glass harmonica: wet fingers on turning glass
    const f = hz(m);
    put(mix, at, len + 1.1, g, p, w, t => (sin(f * t + 8) + 0.28 * sin(f * 2.003 * t + 8) + 0.09 * sin(f * 3 * t + 8) + 0.6 * sin(f * 1.003 * t + 9)) * rise(t, 0.28) * fall(t, len, 1) * (1 + 0.05 * sin(3.7 * t)) * 0.6);
  },
  dx(mix, at, len, m, g, p, w) { // an FM bell, glassy
    const f = hz(m);
    put(mix, at, Math.min(3, len + 1.2), g, p, w, t => sin(f * t + 2.2 * Math.exp(-t * 5) * sin(f * 3.5 * t + 8) + 8) * Math.exp(-t * 1.5) * rise(t, 0.002));
  },
  upright(mix, at, len, m, g, p, w) { // a plucked double bass
    const f = hz(m), thud = noise(m / 53);
    put(mix, at, Math.min(1.3, len + 0.25), g, p, w, t => (sin(f * t + 8) * Math.exp(-t * 3.2) + 0.5 * sin(f * 2 * t + 8) * Math.exp(-t * 6) + 0.2 * sin(f * 3 * t + 8) * Math.exp(-t * 9) + thud() * 0.05 * Math.exp(-t * 80)) * rise(t, 0.004) * 1.2);
  },
  contra(mix, at, len, m, g, p, w) { // a bowed double bass, slow to speak
    const f = hz(m);
    let low = 0;
    put(mix, at, len + 0.3, g, p, w, t => {
      const saw = ((f * t) % 1) * 2 - 1 + (((f * 1.004 * t + 0.5) % 1) * 2 - 1);
      low += (saw * 0.5 - low) * 0.05;
      return low * 2.2 * rise(t, 0.1) * fall(t, len, 0.3) * (0.92 + 0.08 * sin(4.4 * t));
    });
  },
  dsaw(mix, at, len, m, g, p, w) { // a detuned synth lead, the filter breathing
    const f = hz(m);
    let low = 0;
    put(mix, at, len + 0.12, g, p, w, t => {
      const saw = ((f * 0.992 * t) % 1) + ((f * t + 0.3) % 1) + ((f * 1.009 * t + 0.6) % 1) - 1.5;
      low += (saw - low) * (0.05 + 0.2 * Math.exp(-t * 6) + 0.04 * sin(t * 1.3));
      return low * 1.4 * rise(t, 0.01) * fall(t, len, 0.1);
    });
  },
  koto(mix, at, len, m, g, p, w) { // a plucked board of strings, the note bent as it is struck
    const f = hz(m);
    put(mix, at, Math.min(1.8, len + 0.6), g, p, w, t => { const b = f * t * (1 + 0.025 * Math.exp(-t * 16)); return (sin(b + 8) * Math.exp(-t * 2.6) + 0.5 * sin(b * 2 + 8) * Math.exp(-t * 4) + 0.3 * sin(b * 3 + 8) * Math.exp(-t * 7) + 0.15 * sin(b * 5 + 8) * Math.exp(-t * 12)) * rise(t, 0.002); });
  },
  pizz(mix, at, len, m, g, p, w) { // pizzicato strings
    const f = hz(m);
    put(mix, at, 0.5, g, p, w, t => (sin(f * t + 8) + 0.5 * sin(f * 2 * t + 8) * Math.exp(-t * 14) + 0.3 * sin(f * 3 * t + 8) * Math.exp(-t * 25)) * Math.exp(-t * 9) * rise(t, 0.002));
  },
};

// each: (mix, at, loudness, pan)
const DRUMS = {
  kick: (mix, at, g) => put(mix, at, 0.28, g, 0, 0.02, t => sin(48 * t + 3.2 * (1 - Math.exp(-t * 32)) + 8) * Math.exp(-t * 11)),
  snare: (mix, at, g, p) => { const h = noise(0.3); put(mix, at, 0.22, g, p, 0.18, t => (h() * 0.8 + sin(190 * t) * 0.5) * Math.exp(-t * 22)); },
  hat: (mix, at, g, p) => { const h = noise(0.7); let was = 0; put(mix, at, 0.06, g, p, 0.03, t => { const v = h(), out = v - was; was = v; return out * 0.7 * Math.exp(-t * 70); }); },
  shaker: (mix, at, g, p) => { const h = noise(0.1); let was = 0; put(mix, at, 0.12, g, p, 0.05, t => { const v = h(), out = v - was; was = v; return out * 0.5 * rise(t, 0.025) * Math.exp(-t * 28); }); },
  wood: (mix, at, g, p) => put(mix, at, 0.12, g, p, 0.2, t => (sin(780 * t) + 0.6 * sin(1130 * t)) * Math.exp(-t * 48) * 0.7),
  tick: (mix, at, g, p) => put(mix, at, 0.05, g, p, 0.12, t => (sin(2400 * t) + 0.5 * sin(3700 * t)) * Math.exp(-t * 110)),
  tock: (mix, at, g, p) => put(mix, at, 0.07, g, p, 0.12, t => (sin(1500 * t) + 0.5 * sin(2300 * t)) * Math.exp(-t * 80)),
  tom: (mix, at, g, p) => put(mix, at, 0.4, g, p, 0.15, t => sin(90 * t + 1.4 * (1 - Math.exp(-t * 18)) + 8) * Math.exp(-t * 8)),
  heart: (mix, at, g) => { for (const [d, s] of [[0, 1], [0.17, 0.7]]) put(mix, at + Math.round(d * RATE), 0.22, g * s, 0, 0.05, t => sin(44 * t + 0.9 * (1 - Math.exp(-t * 20)) + 8) * Math.exp(-t * 16)); },
  drip: (mix, at, g, p) => put(mix, at, 0.2, g, p, 0.7, t => sin(900 * t + 5000 * t * t + 8) * Math.exp(-t * 24)),
  crash: (mix, at, g, p) => { const h = noise(0.5); let was = 0; put(mix, at, 1.6, g, p, 0.3, t => { const v = h(), out = v - was * 0.6; was = v; return out * 0.7 * Math.exp(-t * 2.6); }); },
  timpani: (mix, at, g, p) => { const h = noise(0.9); put(mix, at, 0.9, g, p, 0.35, t => (sin(58 * t + 1.1 * (1 - Math.exp(-t * 9)) + 8) + 0.5 * sin(87 * t + 8) * Math.exp(-t * 7) + h() * 0.4 * Math.exp(-t * 60)) * Math.exp(-t * 4.2)); },
  riser: (mix, at, g, p, seconds) => { const h = noise(0.2); let low = 0; put(mix, at, seconds, g, p, 0.2, t => { const u = t / seconds; low += (h() - low) * (0.02 + 0.6 * u * u); return low * u * u; }); },
  clank: (mix, at, g, p) => put(mix, at, 0.35, g, p, 0.2, t => (sin(523 * t) + sin(877 * t) + sin(1393 * t) + sin(2087 * t)) * Math.exp(-t * 14) * 0.28),
  brush: (mix, at, g, p) => { const h = noise(0.37); let low = 0; put(mix, at, 0.3, g, p, 0.1, t => { low += (h() - low) * 0.35; return low * rise(t, 0.07) * Math.exp(-t * 9); }); },
  conga: (mix, at, g, p) => { const h = noise(0.44); put(mix, at, 0.35, g, p, 0.15, t => (sin(215 * t + 22 * (1 - Math.exp(-t * 50)) + 8) * Math.exp(-t * 13) + h() * 0.25 * Math.exp(-t * 90))); },
  bongo: (mix, at, g, p) => { const h = noise(0.58); put(mix, at, 0.2, g, p, 0.12, t => (sin(390 * t + 30 * (1 - Math.exp(-t * 60)) + 8) * Math.exp(-t * 24) + h() * 0.2 * Math.exp(-t * 120))); },
  cowbell: (mix, at, g, p) => put(mix, at, 0.3, g, p, 0.1, t => (sin(562 * t) + sin(845 * t) * 0.8) * Math.exp(-t * 17) * 0.45),
  triangle: (mix, at, g, p) => put(mix, at, 1.4, g, p, 0.3, t => (sin(4860 * t) + 0.5 * sin(7340 * t + 1) + 0.25 * sin(9700 * t + 2)) * Math.exp(-t * 3.5) * 0.35),
  tamb: (mix, at, g, p) => { const h = noise(0.66); let was = 0; put(mix, at, 0.25, g, p, 0.1, t => { const v = h(), out = v - was; was = v; return (out * 0.5 + sin(7400 * t) * 0.25 * Math.exp(-t * 30)) * Math.exp(-t * 16); }); },
  gong: (mix, at, g) => put(mix, at, 4, g, 0, 0.6, t => (sin(97 * t) + 0.8 * sin(143 * t + 1) + 0.6 * sin(211 * t + 2) + 0.4 * sin(305 * t + 3) + 0.25 * sin(447 * t + 4)) * Math.exp(-t * 0.9) * rise(t, 0.02) * 0.3),
  k808: (mix, at, g) => put(mix, at, 1.0, g, 0, 0.02, t => sin(41 * t + 5 * (1 - Math.exp(-t * 16)) + 8) * Math.exp(-t * 3.2)),
  snap: (mix, at, g, p) => { const h = noise(0.29); put(mix, at, 0.12, g, p, 0.2, t => (h() * 0.5 + sin(1900 * t) * 0.6) * Math.exp(-t * 70)); },
  cajon: (mix, at, g, p) => { const h = noise(0.52); put(mix, at, 0.25, g, p, 0.14, t => (sin(110 * t + 30 * (1 - Math.exp(-t * 40)) + 8) * Math.exp(-t * 16) + h() * 0.4 * Math.exp(-t * 38))); },
};

// ---- the voices of the worlds ----

const MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 10], DORIAN = [0, 2, 3, 5, 7, 9, 10], PHRYGIAN = [0, 1, 4, 5, 7, 8, 10],
  LYDIAN = [0, 2, 4, 6, 7, 9, 11], HARMONIC = [0, 2, 3, 5, 7, 8, 11], MIXO = [0, 2, 4, 5, 7, 9, 10], WHOLE = [0, 2, 4, 6, 8, 10],
  PENTA = [0, 2, 4, 7, 9], MINPENTA = [0, 3, 5, 7, 10], HIRA = [0, 2, 3, 7, 8], BLUES = [0, 3, 5, 6, 7, 10], ACOUSTIC = [0, 2, 4, 6, 7, 9, 10],
  LOCRIAN = [0, 1, 3, 5, 6, 8, 10];

// bpm; steps: sixteenths in a bar (12 is three beats, 20 five, 14 seven eighths); lead, back (chords) and arp
// instruments; bass: 'long' | 'walk' | 'pulse' | 'oom'; drums: a line a bar, one letter a sixteenth ('x' loud, 'o' soft);
// busy: how many notes the tune has (0 to 1); hall: how much room; swing
const style = (bpm, scale, root, lead, back, arp, bass, drums, more = {}) => ({ bpm, scale, root, lead, back, arp, bass, drums, steps: 16, busy: 0.5, hall: 0.28, swing: 0, ...more });

const WORLDS = {
  title: style(84, LYDIAN, 62, 'bell', 'strings', 'harp', 'long', { shaker: '....o.......o...' }, { busy: 0.35, hall: 0.42 }),
  space: style(64, LYDIAN, 57, 'glass', 'pad', 'bell', 'long', {}, { busy: 0.2, hall: 0.55 }),
  primer: style(104, PENTA, 60, 'kalimba', 'pad', 'marimba', 'oom', { kick: 'x.......x.......', shaker: '..o...o...o...o.', wood: '....x.......x..o' }),
  victory: style(116, MAJOR, 60, 'brass', 'strings', 'bell', 'walk', { kick: 'x.......x.......', snare: '....x.......x.oo', hat: 'o.o.o.o.o.o.o.o.' }, { busy: 0.55 }),
  osseon: style(88, PHRYGIAN, 52, 'oboe', 'choir', 'koto', 'long', { conga: 'x..o..x...x.o...', tom: 'x.........o.....', shaker: '..o...o...o...o.' }, { busy: 0.45, hall: 0.36 }),
  tempus: style(112, DORIAN, 62, 'dx', 'pad', 'pizz', 'pulse', { tick: 'x.......x.......', tock: '....x.......x...', triangle: '............o...' }, { steps: 14, busy: 0.55 }),
  ysmere: style(96, LYDIAN, 64, 'accordion', 'strings', 'pizz', 'oom', { tick: 'x.....x.....', tock: '...x.....x..' }, { steps: 12, busy: 0.6 }),
  corona: style(72, HARMONIC, 50, 'oboe', 'strings', 'koto', 'long', { heart: 'x.......x.......' }, { busy: 0.4, hall: 0.34 }),
  flesheng: style(94, MINOR, 48, 'accordion', 'choir', 'blip', 'pulse', { cajon: 'x..x..o.x..x.o..', heart: 'x...............', drip: '.......o.....o..' }, { busy: 0.6 }),
  vigil: style(68, WHOLE, 58, 'glassharm', 'pad', 'dx', 'long', { drip: '....o...........' }, { busy: 0.25, hall: 0.55 }),
  gambit: style(128, HARMONIC, 57, 'harp', 'strings', 'pizz', 'walk', { wood: 'x...o...o...', triangle: '........o...' }, { steps: 12, busy: 0.75, hall: 0.24 }),
  circuitra: style(138, MINPENTA, 57, 'dsaw', 'pad', 'chip', 'pulse', { k808: 'x..x....x.x.....', snap: '....x.......x...', hat: '..x...x...x...xo', cowbell: '............o...' }, { busy: 0.7, hall: 0.18 }),
  doodlum: style(108, MIXO, 60, 'steel', 'accordion', 'banjo', 'walk', { cajon: 'x.......x.......', tamb: 'o.ooo.ooo.ooo.oo', snap: '....x.......x...' }, { swing: 0.3, busy: 0.65, hall: 0.2 }),
  SunlightsCanvas: style(92, MAJOR, 65, 'flute', 'strings', 'harp', 'long', {}, { steps: 12, busy: 0.4, hall: 0.4 }),
  hollowhall: style(86, HARMONIC, 62, 'box', 'choir', 'box', 'oom', { tick: '....o...o...' }, { steps: 12, busy: 0.45, hall: 0.5 }),
  tesseron: style(100, ACOUSTIC, 61, 'dx', 'glassharm', 'marimba', 'pulse', { conga: 'x.....x...x.........', cowbell: '..o.o...o.o...o.o.o.', wood: '........x.........x.' }, { steps: 20, busy: 0.5, hall: 0.4 }),
  null: style(60, HIRA, 55, 'koto', 'pad', 'glassharm', 'long', { drip: '..........o.....' }, { busy: 0.16, hall: 0.6 }),
  corridor: style(76, LOCRIAN, 60, 'glassharm', 'organ', 'box', 'long', { tick: 'x...x...x...' }, { steps: 12, busy: 0.28, hall: 0.55 }),
  empyrean: style(70, MAJOR, 60, 'choir', 'strings', 'harp', 'long', {}, { busy: 0.3, hall: 0.6 }),
  midden: style(90, BLUES, 50, 'accordion', 'pad', 'banjo', 'walk', { clank: 'x.....o...x.....', cajon: '....x.......x.o.', cowbell: '..o...o...o...o.' }, { swing: 0.35, busy: 0.45 }),
  derma: style(66, DORIAN, 55, 'kalimba', 'choir', 'dx', 'long', { heart: 'x...............' }, { busy: 0.3, hall: 0.4 }),
  lethe: style(46, PHRYGIAN, 49, 'theremin', 'pad', 'box', 'long', {}, { steps: 12, busy: 0.2, hall: 0.65 }),
  mire: style(74, MINPENTA, 50, 'oboe', 'pad', 'blip', 'long', { drip: '...o.....o....o.', tom: 'x.........x.....' }, { swing: 0.2, busy: 0.35, hall: 0.4 }),
  puppet: style(96, HARMONIC, 50, 'box', 'organ', 'pluck', 'oom', {}, { steps: 12 }),
  tune: style(124, MAJOR, 60, 'chip', 'strings', 'pluck', 'walk', { kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'x.o.x.o.x.o.x.o.' }, { busy: 0.65, hall: 0.2 }),
};

// the pieces with names of their own: whose voice they borrow, and the title they go by
const NAMED = {
  pause_boss: ['tempus', 'Stop the Clock'], corridor_veil: ['corridor', 'The Bell After Home Time'], empyrean_dawn: ['empyrean', 'Above the Last Cloud'],
  ambient_ionosphere: ['midden', 'Rubbish Village Lamps'], mysteric_milkyway: ['space', 'A River of Far Lights'], mellow_atmosphere: ['derma', 'Warm and Breathing'],
  atmospheric_piano: ['title', 'Before the Strings'], horizon: ['empyrean', 'Onward'], rogue_planet: ['lethe', 'The Village That Forgets'],
  midden_flaking: ['midden', 'Tin Can Shuffle'], midden_overcome: ['midden', 'Heap upon Heap'], midden_lackluster: ['midden', 'Fog on the Mountain'], midden_shifting: ['midden', 'Things that Slide'],
  SunlightsCanvas: ['SunlightsCanvas', null],
};
export const titleOf = name => PIECES[name]?.title ?? NAMED[name]?.[1] ?? null;

/** Whether the score has this piece (his own two themes stay as they are). */
export const composed = name => name !== 'puppet' && name !== 'puppet_dying' && !!(PIECES[name] || NAMED[name] || WORLDS[name.split('_')[0]]);

const FIGHT = /(boss|warden|duel|storm)/;

/** The voice of one piece: its world's, turned a little for the place, and hard driven for a fight. */
export function voiceOf(name) {
  const family = NAMED[name]?.[0] ?? name.split('_')[0], base = WORLDS[family], rng = chance(`voice ${name}`);
  const v = { ...base };
  if (name !== family) {
    v.bpm = Math.round(base.bpm * (0.9 + rng() * 0.22));
    v.root = base.root + [0, 2, -2, 3, -3, 5][Math.floor(rng() * 6)];
    v.busy = Math.max(0.15, Math.min(0.8, base.busy + rng() * 0.3 - 0.15));
    if (base.steps === 16 && !FIGHT.test(name)) { const r = rng(); if (r < 0.22) v.steps = 12; else if (r < 0.3) v.steps = 20; }
    if (rng() < 0.4) v.arp = base.lead === 'brass' ? base.arp : base.lead;
    if (rng() < 0.3) v.lead = base.arp === 'chip' ? base.lead : base.arp;
  }
  if (FIGHT.test(name)) {
    const n = base.steps;
    const line = hits => Array.from({ length: n }, (_, i) => (hits(i) ? 'x' : '.')).join('');
    Object.assign(v, { fight: true, bpm: Math.min(172, Math.max(150, Math.round(base.bpm * 1.45))), lead: 'brass', arp: base.lead, back: 'strings', bass: 'drive', busy: 0.8, hall: 0.24, swing: 0,
      scale: [MAJOR, LYDIAN, MIXO, ACOUSTIC, PENTA, WHOLE].includes(base.scale) ? HARMONIC : base.scale === DORIAN || base.scale === MINPENTA ? PHRYGIAN : base.scale,
      drums: { ...base.drums, kick: line(i => i % 4 === 0 || i % 8 === 3 || i % 16 === 14), snare: line(i => i % 8 === 4), hat: line(() => true), tom: line(i => i >= n - 3), timpani: line(i => i === 0) } });
  }
  return v;
}

// ---- writing it ----

/** The whole piece: { left, right } of one loop. */
export function compose(name) {
  // the pieces written out by hand (pieces.js) are played by score.js, with this file's instruments and kit
  if (PIECES[name]) return perform(PIECES[name], { RATE, VOICES, DRUMS, put, hz, sin, rise, fall, noise, chance, level });
  const v = voiceOf(name), rng = chance(name), pick = list => list[Math.floor(rng() * list.length)];
  const six = 60 / v.bpm / 4, bar = v.steps * six, beat = v.steps % 4 === 0 ? 4 : v.steps === 14 ? 2 : 3;
  const sections = bar > 3 ? ['intro', 'a', 'b', 'a2'] : ['intro', 'a', 'a2', 'b', 'a3'];
  const barsIn = s => (s === 'intro' ? 4 : 8);
  const total = sections.reduce((n, s) => n + barsIn(s), 0), length = Math.round(total * bar * RATE), tail = RATE * 3;
  const mix = { l: new Float32Array(length + tail), r: new Float32Array(length + tail), send: new Float32Array(length + tail) };
  const when = (barNo, step) => Math.round((barNo * bar + (step + (step % 4 === 2 ? v.swing * 2 : 0)) * six) * RATE);

  // the notes of the scale, counted from the root: step 0 is the root, 7 (or 5, or 6) the octave above
  const n = v.scale.length;
  const note = d => v.root + 12 * Math.floor(d / n) + v.scale[((d % n) + n) % n];
  // chords are built every other step of the scale on these degrees
  const moves = n >= 7 ? [[0, 5, 3, 4], [0, 3, 5, 4], [0, 4, 5, 3], [0, 2, 3, 4], [0, 6, 5, 4], [0, 1, 4, 0], [0, 5, 1, 4]]
    : [[0, 2, 3, 1], [0, 3, 1, 2], [0, 1, 3, 2], [0, 4, 2, 3]];
  // (a fight leans on the step just above home, and on the fifth: it never settles)
  const grim = n >= 7 ? [[0, 1, 0, 4], [0, 5, 6, 4], [0, 0, 5, 4], [0, 1, 5, 4]] : moves;
  const chordsA = pick(v.fight ? grim : moves), chordsB = pick(v.fight ? grim : moves).map((d, i) => (i === 0 ? (chordsA[2] || 3) : d));
  const tones = d => [d, d + 2, d + 4];

  // a motif: two bars of rhythm and steps, kept and said again
  const motif = () => {
    const out = [];
    let at = 0, degree = pick(tones(0)) + n;
    while (at < v.steps * 2) {
      const strong = at % beat === 0;
      let len = rng() < v.busy ? pick([2, 2, beat, 1]) : pick([beat, beat * 2, beat, 6]);
      len = Math.min(len, v.steps * 2 - at, v.steps - (at % v.steps));
      if (len < 1) len = 1;
      const rest = !strong && rng() < 0.12 + (1 - v.busy) * 0.2;
      degree += rng() < 0.7 ? pick([-1, 1, 1, -1, 0]) : pick([-3, -2, 2, 3, 4]);
      degree = Math.max(n - 3, Math.min(n * 2 + 2, degree));
      if (!rest) out.push({ at, len, degree, strong });
      at += len;
    }
    return out;
  };
  const A = motif(), answer = motif(), B = motif(), B2 = motif();

  /** A note of the tune moved onto the chord, if it lands on a beat. */
  const fit = (d, chord, strong) => {
    if (!strong) return d;
    for (const off of [0, -1, 1, -2, 2]) if (tones(chord).some(t => (((d + off - t) % n) + n) % n === 0)) return d + off;
    return d;
  };
  const sing = (barNo, phrase, chords, k, voice, gain, pan, lift = 0, thin = false) => {
    for (const x of phrase) {
      if (thin && !x.strong) continue;
      const b = barNo + Math.floor(x.at / v.steps), chord = chords[(k + Math.floor(x.at / v.steps)) % 4];
      const d = fit(x.degree, chord, x.strong) + lift;
      VOICES[voice](mix, when(b, x.at % v.steps), x.len * six * 0.95, note(d), gain * (x.strong ? 1 : 0.82), pan + (rng() - 0.5) * 0.12, v.hall);
    }
  };

  let at = 0;
  for (const section of sections) {
    const bars = barsIn(section), chords = section === 'b' ? chordsB : chordsA, intro = section === 'intro';
    for (let i = 0; i < bars; i++) {
      const barNo = at + i, last = i === bars - 1, chord = last && !intro ? (chords === chordsB ? 4 % n : chords[3]) : chords[i % 4];
      // the chord, held
      tones(chord).forEach((d, k) => VOICES[v.back](mix, when(barNo, 0), bar * 0.96, note(d), 0.055, (k - 1) * 0.55, v.hall));
      // the bass
      const low = d => note(d) - (v.root > 58 ? 24 : 12);
      const bass = (step, len, d, g = 0.2) => VOICES.sub(mix, when(barNo, step), len * six, low(d), g, 0, 0.04);
      if (v.fight) { // the engine: a gallop that never stops, stabs against it, and a blow on every fourth bar
        for (let s = 0; s < v.steps; s++) {
          if (s % 4 === 1) continue;
          VOICES.grit(mix, when(barNo, s), six * 0.8, low(chord + (s % 8 === 6 ? n : s === v.steps - 1 ? 1 : 0)), s % 4 === 0 ? 0.15 : 0.1, 0, 0.03);
        }
        bass(0, v.steps * 0.5, chord, 0.15);
        if (!intro || i >= 2) {
          for (const s of [0, 3, 6, 10]) if (s < v.steps) tones(chord).forEach((d, k) => VOICES.brass(mix, when(barNo, s), six * 1.4, note(d), s ? 0.045 : 0.065, (k - 1) * 0.5, v.hall));
        }
        if (i % 4 === 0) {
          DRUMS.crash(mix, when(barNo, 0), 0.1, -0.3);
          [0, 4, 7].forEach((d, k) => VOICES.choir(mix, when(barNo, 0), bar * 1.5, note(chord + d), 0.07, (k - 1) * 0.6, 0.5));
        }
        if (last) { // winding up for what is next
          DRUMS.riser(mix, when(barNo, 0), 0.2, 0, bar);
          for (let s = v.steps / 2; s < v.steps; s++) DRUMS.snare(mix, when(barNo, Math.floor(s)), 0.04 + 0.09 * (s - v.steps / 2) / (v.steps / 2), 0.1);
        }
      }
      if (v.bass !== 'drive' && (!intro || i >= 2)) {
        if (v.bass === 'long') bass(0, v.steps * 0.9, chord, 0.17);
        else if (v.bass === 'oom') for (let s = 0; s < v.steps; s += beat * 2) { bass(s, beat * 0.8, chord); if (s + beat < v.steps) bass(s + beat, beat * 0.7, chord + 4, 0.13); }
        else if (v.bass === 'walk') for (let s = 0, k = 0; s < v.steps; s += beat, k++) bass(s, beat * 0.85, s + beat >= v.steps ? chords[(i + 1) % 4] - 1 : chord + [0, 2, 4, 2, 5][k % 5], 0.17);
        else for (let s = 0; s < v.steps; s += 2) bass(s, 1.5, s % (beat * 2) === beat ? chord + n : chord, s % beat === 0 ? 0.18 : 0.11);
      }
      // the figure turning underneath
      const figure = [0, 1, 2, 3, 2, 1], every = v.busy > 0.55 ? 2 : v.busy > 0.3 ? beat === 3 ? 3 : 4 : beat * 2;
      if (section !== 'a' || i >= 4 || v.busy > 0.5) {
        for (let s = 0, k = 0; s < v.steps; s += every, k++) {
          const t = figure[(k + (section === 'b' ? 2 : 0)) % figure.length];
          VOICES[v.arp](mix, when(barNo, s), every * six * 0.9, note(t === 3 ? chord + n : chord + t * 2) + (v.root < 56 ? 12 : 0), intro ? 0.07 : 0.045, k % 2 ? 0.45 : -0.45, v.hall);
        }
      }
      // percussion: nothing at first, and a fill at the end of a section
      if (v.fight || !intro || i >= 2) {
        for (const [drum, line] of Object.entries(v.drums)) {
          for (let s = 0; s < v.steps; s++) {
            const hit = line[s % line.length];
            if (hit === '.' || hit === undefined) continue;
            if (!v.fight && section === 'a' && i < 4 && !['kick', 'heart', 'tick', 'tock', 'drip', 'wood'].includes(drum)) continue;
            const g = { kick: 0.3, snare: 0.13, hat: 0.05, shaker: 0.05, wood: 0.1, tick: 0.075, tock: 0.065, tom: 0.17, heart: 0.34, drip: 0.06, clank: 0.07, timpani: 0.26, brush: 0.07, conga: 0.2, bongo: 0.12, cowbell: 0.05, triangle: 0.05, tamb: 0.06, gong: 0.3, k808: 0.34, snap: 0.1, cajon: 0.2 }[drum] ?? 0.1;
            DRUMS[drum](mix, when(barNo, s), g * (hit === 'o' ? 0.55 : 1), { hat: 0.35, shaker: -0.4, wood: 0.25, tick: -0.25, tock: 0.25, drip: pick([-0.7, 0.7]), clank: -0.5, conga: -0.3, bongo: 0.3, tamb: 0.3, triangle: 0.4 }[drum] ?? 0);
          }
        }
        if (last && v.drums.kick) for (let k = 0; k < 4; k++) DRUMS.tom(mix, when(barNo, v.steps - 4 + k), 0.1 + k * 0.035, (k - 1.5) * 0.3);
      }
    }
    // the tune, two bars at a time: said, answered, said again, and brought home
    if (!intro) {
      const phrases = section === 'b' ? [B, B2, B, null] : [A, answer, A, null];
      phrases.forEach((phrase, p) => {
        const k = p * 2, barNo = at + k;
        if (v.fight && phrase) sing(barNo, phrase, chords, k, 'strings', 0.07, 0.3, n + (section === 'b' ? 2 : 0)); // the tune again, an octave up
        if (phrase) sing(barNo, phrase, chords, k, v.lead, v.fight ? 0.22 : 0.17, -0.08, section === 'b' ? 2 : 0);
        else { // home: the first half of the motif, then a long note on the root
          const half = (section === 'b' ? B : A).filter(x => x.at < v.steps);
          sing(barNo, half, chords, k, v.lead, 0.17, -0.08);
          VOICES[v.lead](mix, when(barNo + 1, 0), bar * 0.8, note(section === 'b' ? n + 4 : n), 0.18, -0.08, v.hall);
        }
        if (section === 'a2' || section === 'a3') { // a second voice answers underneath, a third away
          sing(barNo, phrase ?? answer, chords, k, section === 'a3' ? v.arp : v.back, 0.05, 0.4, 2, true);
        }
        if (section === 'a3' && phrase && v.busy > 0.4) sing(barNo, phrase, chords, k, 'bell', 0.035, 0.55, n, true);
      });
    }
    at += bars;
  }

  hall(mix, six);
  for (const side of [mix.l, mix.r]) for (let i = 0; i < tail; i++) side[i] += side[length + i]; // the end rings into the beginning
  return level(mix.l.subarray(0, length), mix.r.subarray(0, length), v.fight ? 0.19 : 0.14);
}

/** A room round it all: four combs and an echo that answers from side to side. */
function hall(mix, six) {
  const size = mix.send.length;
  for (const [side, delays] of [[mix.l, [1117, 1361, 1559, 1777]], [mix.r, [1187, 1433, 1627, 1867]]]) {
    for (const d of delays) {
      const line = new Float32Array(d);
      let low = 0;
      for (let i = 0, k = 0; i < size; i++, k = k + 1 === d ? 0 : k + 1) {
        const out = line[k];
        low += (out - low) * 0.45;
        line[k] = mix.send[i] + low * 0.8;
        side[i] += out * 0.22;
      }
    }
  }
  const echo = Math.round(six * 6 * RATE);
  for (let i = echo; i < size; i++) {
    mix.l[i] += mix.r[i - echo] * 0.11;
    mix.r[i] += mix.l[i - echo] * 0.11;
  }
}

/** The same loudness for every piece (a fight's a notch up), and nothing over the top. */
function level(left, right, loud) {
  let sum = 0;
  for (let i = 0; i < left.length; i++) sum += left[i] * left[i] + right[i] * right[i];
  const gain = loud / Math.sqrt(sum / (left.length * 2) || 1);
  for (const side of [left, right]) {
    for (let i = 0; i < side.length; i++) {
      const v = side[i] * gain;
      side[i] = v / (1 + Math.abs(v) ** 3) ** (1 / 3);
    }
  }
  return { left, right };
}
