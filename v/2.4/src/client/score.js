// THE HAND-WRITTEN SCORE (web only): the engine that plays pieces written out note by note (pieces.js). Chords are named
// (Am, F, C/E, Dm7, Bsus2...), the tunes are written as notes with their lengths in sixteenths ("E5:4 G5:2 r:2 |"),
// and this works out the rest: voice-led chords, bass lines, arpeggios, drums, fills, a room round it all and a
// sidechain pump. It borrows the instruments and the drum kit from composer.js (passed in as `T`) and adds better
// ones: a piano, an electric piano, bowed strings, synth leads and basses, horns, an ocarina, and a fuller kit.

// ---- reading the notation ----

const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const flat = a => (a === '#' ? 1 : a === 'b' ? -1 : 0);

/** A note name (C4 is middle C) as a midi number. */
export function pitch(text) {
  const m = /^([A-G])([b#]?)(-?\d)$/.exec(text);
  if (!m) throw new Error(`not a note: ${text}`);
  return 12 * (+m[3] + 1) + PC[m[1]] + flat(m[2]);
}
const pitchClass = text => {
  const m = /^([A-G])([b#]?)$/.exec(text);
  if (!m) throw new Error(`not a note name: ${text}`);
  return (PC[m[1]] + flat(m[2]) + 12) % 12;
};

const QUALITY = {
  '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], sus2: [0, 2, 7], sus4: [0, 5, 7], dim: [0, 3, 6], aug: [0, 4, 8],
  add9: [0, 4, 7, 14], m9: [0, 3, 7, 10, 14], 9: [0, 4, 7, 10, 14], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], dim7: [0, 3, 6, 9], m7b5: [0, 3, 6, 10], 5: [0, 7],
  maj9: [0, 4, 7, 11, 14], m11: [0, 3, 7, 10, 17],
};

/** "Am7", "C/E", "Bbmaj7": { root, ints, bass } (pitch classes; ints are semitones above the root). */
export function chord(symbol) {
  const [main, low] = symbol.split('/');
  const m = /^([A-G][b#]?)(.*)$/.exec(main);
  if (!m || !QUALITY[m[2]]) throw new Error(`not a chord: ${symbol}`);
  const root = pitchClass(m[1]);
  return { root, ints: QUALITY[m[2]], bass: low ? pitchClass(low) : root, symbol };
}

/** A tune: bars split by "|", each a run of "note:length" (notes joined by + sound together; r is a rest). */
export function melody(text, where = 'a tune') {
  return text.split('|').map((bar, i) => {
    let at = 0;
    const events = [];
    for (const token of bar.trim().split(/\s+/)) {
      if (!token) continue;
      const [name, length] = token.split(':'), len = +length;
      if (!(len > 0)) throw new Error(`${where}, bar ${i + 1}: "${token}" has no length`);
      if (name !== 'r') events.push({ at, len, notes: name.split('+').map(pitch) });
      at += len;
    }
    return { events, total: at };
  });
}

// ---- voicing the chords ----

/** The chord's notes, close together, moved as little as it can from the last chord's. */
function voicing(ch, previous) {
  const pcs = [...new Set(ch.ints.map(i => (ch.root + i) % 12))];
  const options = pcs.map(pc => { const out = []; for (let p = 53; p <= 77; p++) if (p % 12 === pc) out.push(p); return out; });
  let best = null, bestCost = Infinity;
  const walk = (k, chosen) => {
    if (k === options.length) {
      const sorted = [...chosen].sort((a, b) => a - b);
      if (sorted[sorted.length - 1] - sorted[0] > 15) return;
      const mean = sorted.reduce((a, b) => a + b, 0) / sorted.length;
      const cost = previous ? sorted.reduce((s, p, i) => s + Math.abs(p - (previous[i] ?? previous[previous.length - 1])), 0) + Math.abs(sorted.length - previous.length) * 3 : Math.abs(mean - 63);
      if (cost + Math.abs(mean - 63) * 0.15 < bestCost) { bestCost = cost + Math.abs(mean - 63) * 0.15; best = sorted; }
      return;
    }
    for (const p of options[k]) walk(k + 1, [...chosen, p]);
  };
  walk(0, []);
  return best ?? pcs.map((pc, i) => 60 + pc + i);
}

/** The bass note of a chord, down in the bottom octave. */
const lowest = (pc, floor = 29) => { let p = floor; while (p % 12 !== pc) p++; return p; };

// ---- better instruments (added to the ones composer.js has) ----

function extend(T) {
  const { VOICES, DRUMS, put, hz, sin, rise, fall, noise, RATE } = T;
  if (VOICES.piano) return;
  const lp = fc => 1 - Math.exp(-2 * Math.PI * Math.min(fc, RATE * 0.42) / RATE); // one pole's step, for a cutoff in Hz
  const saw = ph => (ph % 1) * 2 - 1;

  Object.assign(VOICES, {
    // a piano: a stack of slightly stretched partials, each dying at its own rate, a second string beating, a felt knock
    piano(mix, at, len, m, g, p, w) {
      const f = hz(m), d0 = 0.7 + Math.max(0, m - 30) * 0.05, hit = noise(m / 97), N = m < 60 ? 10 : m < 84 ? 7 : 4;
      const fr = [], amp = [], dec = [];
      for (let k = 1; k <= N; k++) { fr.push(f * k * Math.sqrt(1 + 0.00035 * k * k)); amp.push((0.25 + Math.abs(Math.sin(k * Math.PI * 0.14))) / k ** 0.95); dec.push(d0 * (1 + 0.5 * (k - 1))); }
      let air = 0;
      put(mix, at, Math.min(5, Math.max(len, 0.25) + 0.9 + (100 - m) * 0.02), g * 1.2, p, w, t => {
        let v = 0;
        for (let k = 0; k < N; k++) v += sin(fr[k] * t + 8) * amp[k] * Math.exp(-t * dec[k]);
        v += sin(f * 1.0008 * t + 8.3) * 0.45 * Math.exp(-t * d0);
        air += (hit() - air) * 0.3;
        v += air * 0.14 * Math.exp(-t * 90);
        return v * (t < len + 0.1 ? 1 : Math.exp(-(t - len - 0.1) * 6)) * rise(t, 0.002);
      });
    },
    // an electric piano: a tine struck, a bark that fades, a slow tremolo
    epiano(mix, at, len, m, g, p, w) {
      const f = hz(m);
      put(mix, at, Math.min(4, len + 1.5), g, p, w, t => {
        const e = Math.exp(-t * 1.7);
        return (sin(f * t + 0.8 * Math.exp(-t * 3.2) * sin(f * t + 8) + 8) + 0.2 * sin(f * 7 * t + 8) * Math.exp(-t * 18) + 0.05 * sin(f * 2 * t + 8)) * e
          * (1 + 0.14 * sin(5.4 * t)) * (t < len ? 1 : Math.exp(-(t - len) * 8)) * rise(t, 0.003);
      });
    },
    // one bowed string (the cello's low and dark)
    cello(mix, at, len, m, g, p, w) {
      const f = hz(m), k = lp(f * 4.5);
      let a = 0, b = 0, p1 = 0, p2 = 0;
      put(mix, at, len + 0.4, g, p, w, t => {
        const vib = 1 + 0.0042 * sin(5.2 * t + 1) * Math.min(1, Math.max(0, (t - 0.15) / 0.5));
        p1 += f * vib / RATE; p2 += f * 1.0035 * vib / RATE;
        a += ((saw(p1) + saw(p2)) * 0.5 - a) * k; b += (a - b) * k;
        return b * 1.6 * rise(t, 0.08) * fall(t, len, 0.35);
      });
    },
    // a solo violin: brighter, with a vibrato that comes in late and a little rosin
    violin(mix, at, len, m, g, p, w) {
      const f = hz(m), k = lp(f * 7), rosin = noise(m / 131);
      let a = 0, b = 0, p1 = 0, p2 = 0, air = 0;
      put(mix, at, len + 0.3, g, p, w, t => {
        const vib = 1 + 0.0072 * sin(5.9 * t) * Math.min(1, Math.max(0, (t - 0.2) / 0.4));
        p1 += f * vib / RATE; p2 += f * 1.0025 * vib / RATE;
        air += (rosin() - air) * 0.4;
        a += ((saw(p1) + saw(p2)) * 0.5 - a) * k; b += (a - b) * k;
        return (b * 1.3 + air * 0.04 * Math.exp(-t * 10)) * rise(t, 0.07) * fall(t, len, 0.25);
      });
    },
    // a synth lead: two saws and a sub, the filter opening on the front of each note
    synth(mix, at, len, m, g, p, w) {
      const f = hz(m);
      let a = 0, b = 0, p1 = 0, p2 = 0;
      put(mix, at, len + 0.25, g, p, w, t => {
        p1 += f * 1.004 / RATE; p2 += f * 0.996 / RATE;
        const k = lp(f * (2.5 + 9 * Math.exp(-t * 8)));
        a += ((saw(p1) + saw(p2)) * 0.5 + ((f * 0.5 * t) % 1 < 0.5 ? 0.22 : -0.22) - a) * k; b += (a - b) * k;
        return b * 1.3 * rise(t, 0.006) * fall(t, len, 0.18);
      });
    },
    // a wide, warm pad of five saws
    super(mix, at, len, m, g, p, w) {
      const f = hz(m), k = lp(f * 3 + 300), spread = [-0.0065, -0.003, 0, 0.0033, 0.0068], ph = [0, 0.2, 0.4, 0.6, 0.8];
      let a = 0, b = 0;
      put(mix, at, len + 0.9, g, p, w, t => {
        let x = 0;
        for (let i = 0; i < 5; i++) { ph[i] += f * (1 + spread[i]) / RATE; x += ph[i] % 1; }
        a += (x / 2.5 - 1 - a) * k; b += (a - b) * k;
        return b * 1.4 * rise(t, Math.min(0.5, len / 3)) * fall(t, len, 0.9);
      });
    },
    // a bass: saw and square, the filter snapping shut, a little drive
    moog(mix, at, len, m, g, p, w) {
      const f = hz(m);
      let a = 0, b = 0, ph = 0;
      put(mix, at, len + 0.06, g, p, w, t => {
        ph += f / RATE;
        const x = saw(ph) * 0.6 + (ph % 1 < 0.5 ? 0.4 : -0.4);
        const k = lp(f * (3 + 11 * Math.exp(-t * 11)));
        a += (x - a) * k; b += (a - b) * k;
        return Math.tanh(b * 2.2) * 0.85 * rise(t, 0.004) * fall(t, len, 0.05);
      });
    },
    // a horn: round, a slow swell onto the note
    horn(mix, at, len, m, g, p, w) {
      const f = hz(m), k = lp(f * 3.2);
      let a = 0, b = 0, p1 = 0, p2 = 0;
      put(mix, at, len + 0.2, g, p, w, t => {
        p1 += f / RATE; p2 += f * 1.002 / RATE;
        a += ((saw(p1) + saw(p2)) * 0.5 * (0.7 + 0.3 * Math.min(1, t * 8)) - a) * k; b += (a - b) * k;
        return b * 1.5 * rise(t, 0.07) * fall(t, len, 0.15);
      });
    },
    // an ocarina: nearly a pure tone, breath in it
    ocarina(mix, at, len, m, g, p, w) {
      const f = hz(m), breath = noise(m / 77);
      let ph = 0, air = 0;
      put(mix, at, len + 0.25, g, p, w, t => {
        ph += f * (1 + 0.006 * sin(5 * t) * Math.min(1, t / 0.5)) / RATE;
        air += (breath() - air) * 0.3;
        return (sin(ph) + 0.14 * sin(ph * 2) + 0.04 * sin(ph * 3) + air * 0.05) * rise(t, 0.06) * fall(t, len, 0.18);
      });
    },
    // a nylon harp: a long ring
    nylon(mix, at, len, m, g, p, w) {
      const f = hz(m);
      put(mix, at, Math.min(3.2, len + 1.6), g, p, w, t => (sin(f * t + 8) * Math.exp(-t * 1.8) + 0.4 * sin(f * 2 * t + 8) * Math.exp(-t * 3.4) + 0.18 * sin(f * 3 * t + 8) * Math.exp(-t * 5.5) + 0.07 * sin(f * 5 * t + 8) * Math.exp(-t * 9)) * rise(t, 0.002));
    },
    // a vibraphone
    vibes(mix, at, len, m, g, p, w) {
      const f = hz(m);
      put(mix, at, Math.min(3.5, len + 1.6), g, p, w, t => (sin(f * t + 8) * (1 + 0.28 * sin(5.6 * t)) * Math.exp(-t * 1.2) + 0.22 * sin(f * 4 * t + 8) * Math.exp(-t * 5)) * rise(t, 0.002));
    },
    // a tubular bell
    tubular(mix, at, len, m, g, p, w) {
      const f = hz(m);
      put(mix, at, 3.6, g, p, w, t => (sin(f * t + 8) * Math.exp(-t * 1.0) + 0.7 * sin(f * 2.76 * t + 8) * Math.exp(-t * 1.5) + 0.5 * sin(f * 5.4 * t + 8) * Math.exp(-t * 2.4) + 0.35 * sin(f * 8.93 * t + 8) * Math.exp(-t * 3.6)) * rise(t, 0.001));
    },
    // a low drone that breathes
    drone(mix, at, len, m, g, p, w) {
      const f = hz(m);
      let a = 0, b = 0, p1 = 0, p2 = 0;
      put(mix, at, len + 1.4, g, p, w, t => {
        p1 += f / RATE; p2 += f * 1.003 / RATE;
        const k = lp(f * (1.6 + 1.1 * sin(0.17 * t + f * 0.01)));
        a += ((saw(p1) + saw(p2)) * 0.5 + sin(f * t + 8) * 0.6 - a) * k; b += (a - b) * k;
        return b * 1.5 * rise(t, Math.min(1.4, len / 2)) * fall(t, len, 1.4);
      });
    },
  });

  Object.assign(DRUMS, {
    kick2: (mix, at, g) => { const h = noise(0.41); put(mix, at, 0.42, g, 0, 0.03, t => (sin(46 * t + 4.2 * (1 - Math.exp(-t * 26)) + 8) * Math.exp(-t * 8.5) + h() * 0.22 * Math.exp(-t * 420)) * 1.1); },
    clap: (mix, at, g, p) => {
      const h = noise(0.6);
      let was = 0;
      put(mix, at, 0.4, g, p, 0.3, t => {
        const v = h(), x = v - was * 0.6;
        was = v;
        const e = t < 0.008 ? 1 : t < 0.012 ? 0 : t < 0.02 ? 0.9 : t < 0.024 ? 0 : t < 0.03 ? 0.8 : 0;
        return x * (e + 0.7 * (t > 0.03 ? Math.exp(-(t - 0.03) * 22) : 0));
      });
    },
    ohat: (mix, at, g, p) => { const h = noise(0.55); let was = 0; put(mix, at, 0.3, g, p, 0.06, t => { const v = h(), x = v - was; was = v; return x * 0.7 * Math.exp(-t * 15); }); },
    taiko: (mix, at, g, p) => { const h = noise(0.83); put(mix, at, 1.2, g, p, 0.38, t => (sin(62 * t + 1.3 * (1 - Math.exp(-t * 10)) + 8) * Math.exp(-t * 3.4) + 0.5 * sin(95 * t + 8) * Math.exp(-t * 9) + h() * 0.45 * Math.exp(-t * 80)) * 1.1); },
    snare2: (mix, at, g, p) => {
      const h = noise(0.3);
      let was = 0;
      put(mix, at, 0.34, g, p, 0.3, t => { const v = h(), x = v - was * 0.4; was = v; return (x * 0.85 + sin(185 * t + 8) * 0.5 * Math.exp(-t * 26) + sin(330 * t + 8) * 0.25 * Math.exp(-t * 34)) * Math.exp(-t * 15); });
    },
    ride: (mix, at, g, p) => { const h = noise(0.77); let was = 0; put(mix, at, 1.1, g, p, 0.25, t => { const v = h(), x = v - was; was = v; return (x * 0.3 + (sin(4100 * t + 8) + sin(5300 * t + 9.1) + sin(6900 * t + 8.4)) * 0.09) * Math.exp(-t * 5.5); }); },
    rim: (mix, at, g, p) => put(mix, at, 0.06, g, p, 0.15, t => (sin(1700 * t + 8) + 0.6 * sin(2600 * t + 8)) * Math.exp(-t * 110)),
    boom: (mix, at, g) => put(mix, at, 2.4, g, 0, 0.5, t => (sin(38 * t + 1.2 * (1 - Math.exp(-t * 6)) + 8) + 0.3 * sin(76 * t + 8) * Math.exp(-t * 3)) * Math.exp(-t * 1.5)),
  });
}

// the drums' loudness and place in the room
const DRUM_GAIN = { kick: 0.3, kick2: 0.34, snare: 0.13, snare2: 0.16, clap: 0.12, hat: 0.05, ohat: 0.05, shaker: 0.05, wood: 0.1, tick: 0.075, tock: 0.065, tom: 0.17, heart: 0.34, drip: 0.06, clank: 0.07, timpani: 0.26, taiko: 0.3, ride: 0.05, rim: 0.07, boom: 0.3, crash: 0.1, brush: 0.07, conga: 0.2, bongo: 0.12, cowbell: 0.05, triangle: 0.05, tamb: 0.06, gong: 0.3, k808: 0.34, snap: 0.1, cajon: 0.2 };
const DRUM_PAN = { hat: 0.35, ohat: -0.3, shaker: -0.4, wood: 0.25, tick: -0.25, tock: 0.25, drip: 0.6, clank: -0.5, ride: 0.4, rim: -0.2, clap: 0.05, conga: -0.3, bongo: 0.3, tamb: 0.3, triangle: 0.4, cowbell: -0.2, brush: -0.15 };

// ---- balancing the instruments: every voice is measured once, so a gain of 1 means about the same loudness ----

function calibrate(T) {
  const { VOICES, RATE } = T, scale = {};
  return name => {
    if (scale[name] !== undefined) return scale[name];
    const test = { l: new Float32Array(RATE * 2), r: new Float32Array(RATE * 2), send: new Float32Array(RATE * 2) };
    VOICES[name](test, 0, 0.9, 60, 1, 0, 0);
    let peak = 0, sum = 0;
    for (let i = 0; i < RATE * 1.2; i++) { peak = Math.max(peak, Math.abs(test.l[i])); sum += test.l[i] * test.l[i]; }
    const loud = 0.5 * peak + 1.5 * Math.sqrt(sum / (RATE * 1.2));
    return (scale[name] = Math.max(0.12, Math.min(8, 0.25 / (loud || 1))));
  };
}

// ---- the room ----

/** Pre-delay, two allpass diffusers, then six damped combs a side, the sides a little apart. */
function room(mix, RATE, hall) {
  const n = mix.send.length, pre = Math.round(RATE * 0.018);
  const x = new Float32Array(n);
  for (let i = pre; i < n; i++) x[i] = mix.send[i - pre];
  for (const [d, g] of [[89, 0.6], [149, 0.55], [233, 0.52], [337, 0.5]]) {
    const line = new Float32Array(d);
    for (let i = 0, k = 0; i < n; i++, k = k + 1 === d ? 0 : k + 1) {
      const delayed = line[k], input = x[i] + delayed * g;
      line[k] = input;
      x[i] = delayed - input * g;
    }
  }
  const feedback = Math.min(0.93, 0.78 + hall * 0.24);
  for (const [side, delays] of [[mix.l, [1031, 1187, 1327, 1453, 1571, 1693]], [mix.r, [1061, 1223, 1361, 1499, 1607, 1741]]]) {
    for (const d of delays) {
      const line = new Float32Array(d);
      let low = 0;
      for (let i = 0, k = 0; i < n; i++, k = k + 1 === d ? 0 : k + 1) {
        const out = line[k];
        low += (out - low) * 0.38;
        line[k] = x[i] + low * feedback;
        side[i] += out * 0.16;
      }
    }
  }
}

// ---- playing a piece ----

const ARP = { up: [0, 1, 2, 3, 4, 3, 2, 1], ping: [0, 1, 2, 3, 2, 1], broken: [0, 2, 1, 2], roll: [0, 1, 2], climb: [0, 1, 2, 3, 4, 5, 6, 7] };

/** The whole piece, one loop: { left, right }. */
export function perform(piece, T) {
  extend(T);
  const { VOICES, DRUMS, RATE } = T, cal = calibrate(T);
  const steps = piece.steps ?? 16, six = 60 / piece.bpm / 4, bar = steps * six, swing = piece.swing ?? 0, hall = piece.hall ?? 0.4;
  const secs = piece.sections.map(s => ({ ...s, prog: s.prog.trim().split(/\s+/).map(b => b.split('.').map(chord)) }));
  const total = secs.reduce((n, s) => n + s.prog.length, 0), length = Math.round(total * bar * RATE), tail = RATE * 4;
  const make = () => ({ l: new Float32Array(length + tail), r: new Float32Array(length + tail), send: new Float32Array(length + tail) });
  const main = make(), duck = piece.pump ? make() : main;
  const rng = T.chance(piece.title ?? 'piece');
  const feel = piece.feel ?? 1, loopSeconds = total * bar;
  // the whole band speeds and slackens a little, together, and comes back to where it began for the loop
  const drift = t => feel * (0.016 * Math.sin(2 * Math.PI * Math.max(1, Math.round(loopSeconds / 9)) * t / loopSeconds + 1.3) + 0.009 * Math.sin(2 * Math.PI * Math.max(1, Math.round(loopSeconds / 3.7)) * t / loopSeconds + 0.4));
  const when = (barNo, step, shift = 0) => Math.max(0, Math.round((barNo * bar + (step + (step % 4 === 2 ? swing * 2 : 0)) * six + drift(barNo * bar + step * six) + shift * feel) * RATE));
  const say = (mix, voice, at, len, note, gain, pan, wet) => VOICES[voice](mix, at, len, note + (rng() - 0.5) * 0.14 * feel, gain * cal(voice), pan, wet); // (a few cents either way)
  const roll = (rng() * 6.28);
  const mixes = piece.mix ?? {};
  const level = role => mixes[role] ?? { lead: 1, counter: 0.55, double: 0.5, pad: 0.5, arp: 0.42, bass: 0.8 }[role];

  let barNo = 0, last = null;
  secs.forEach(s => {
    const bars = s.prog.length, voices = { ...piece.voices, ...s.v }, vol = s.vol ?? 1, ramp = s.ramp ?? 1;
    const tunes = {};
    for (const role of ['lead', 'counter']) {
      if (!s[role]) continue;
      tunes[role] = melody(s[role], `${piece.title} / ${s.name} / ${role}`);
      if (tunes[role].length !== bars) throw new Error(`${piece.title} / ${s.name} / ${role}: ${tunes[role].length} bars for ${bars} chords`);
      tunes[role].forEach((b, i) => { if (b.total !== steps) throw new Error(`${piece.title} / ${s.name} / ${role}: bar ${i + 1} is ${b.total} sixteenths, not ${steps}`); });
    }
    const drums = s.drums ? piece.drums[s.drums] : null;
    if (s.drums && !drums) throw new Error(`${piece.title}: no drum part called ${s.drums}`);
    const arp = (s.arp ?? 'none').split(':'), pad = s.pad ?? 'whole', bassStyle = s.bass ?? 'root';

    for (let i = 0; i < bars; i++) {
      const b = barNo + i, v = vol * (1 + (ramp - 1) * i / Math.max(1, bars - 1)), end = i === bars - 1, chords = s.prog[i], span = steps / chords.length;
      const pump = piece.pump ? duck : main;

      chords.forEach((ch, ci) => {
        const t0 = ci * span, notes = last = voicing(ch, last), n = notes.length;
        const hold = span * six;
        // the chord
        if (pad === 'whole') notes.forEach((note, k) => say(pump, voices.pad, when(b, t0, k * 0.009 + (rng() - 0.5) * 0.008), hold * 0.98, note, level('pad') * v * (0.94 + 0.1 * Math.sin(roll + b * 0.7)) / Math.sqrt(n), (k - (n - 1) / 2) * 0.35, hall * 1.1));
        else if (pad === 'stab' || pad === 'pulse') {
          const hits = pad === 'pulse' ? Array.from({ length: Math.floor(span / 2) }, (_, k) => k * 2) : (s.stab ?? [0, 6, 10]).filter(x => x < span);
          for (const x of hits) notes.forEach((note, k) => say(pump, voices.pad, when(b, t0 + x, (rng() - 0.5) * 0.008), six * (pad === 'pulse' ? 1.6 : 2.2), note, level('pad') * v * (x === 0 ? 1 : 0.8) * (0.85 + rng() * 0.3) / Math.sqrt(n), (k - (n - 1) / 2) * 0.3, hall));
        }
        // the bass
        const root = lowest(ch.bass), fifth = root + 7;
        const low = (x, len, note, gain = 0.85) => { if (x < span) say(main, voices.bass, when(b, t0 + x, -0.004 + (rng() - 0.5) * 0.008), len * six * (0.88 + rng() * 0.12), note, level('bass') * v * gain * (0.88 + rng() * 0.24), 0, 0.03); };
        if (rng() < 0.16 * feel && bassStyle !== 'none' && span >= 8 && ci === chords.length - 1) low(span - 1, 0.9, lowest(ch.bass) + 12, 0.45); // an octave pickup into the next chord
        if (bassStyle === 'root' || bassStyle === 'long') low(0, span * (bassStyle === 'long' ? 0.98 : 0.85), root);
        else if (bassStyle === 'oom') { low(0, span / 2 * 0.9, root); low(span / 2, span / 2 * 0.85, fifth, 0.65); }
        else if (bassStyle === 'pulse') for (let x = 0; x < span; x += 2) low(x, 1.7, x % 8 === 6 ? root + 12 : root, x % 4 === 0 ? 0.9 : 0.62);
        else if (bassStyle === 'walk') [0, 7, 12, 7].forEach((o, k) => low(k * 4, 3.4, root + o, k === 0 ? 0.95 : 0.7));
        else if (bassStyle === 'sync') for (const x of [0, 3, 6, 10, 12]) low(x, 2.2, x === 6 ? fifth : root, x === 0 ? 0.95 : 0.7);
        else if (bassStyle === 'gallop') for (let x = 0; x < span; x++) { if (x % 4 !== 1) low(x, 0.85, root + (x % 8 === 6 ? 12 : 0), x % 4 === 0 ? 0.9 : 0.6); }
        // the figure turning
        if (arp[0] !== 'none') {
          const every = +(arp[1] ?? 2), lift = +(arp[2] ?? 0), shape = ARP[arp[0]] ?? ARP.up;
          const pool = [...notes.map(x => x + lift), ...notes.map(x => x + 12 + lift), ...notes.map(x => x + 24 + lift)];
          for (let x = 0, k = 0; x < span; x += every, k++) { if (rng() < 0.04 * feel) continue; say(pump, voices.arp, when(b, t0 + x, (rng() - 0.5) * 0.01), every * six * (0.8 + rng() * 0.18), pool[shape[k % shape.length]], level('arp') * v * (x % 4 === 0 ? 1 : 0.74) * (0.8 + rng() * 0.4), k % 2 ? 0.4 : -0.4, hall); }
        }
      });

      // the tunes
      for (const [role, voiceName, pan] of [['lead', voices.lead, -0.06], ['counter', voices.counter, 0.28]]) {
        if (!tunes[role]) continue;
        for (const e of tunes[role][i].events) {
          const lag = 0.008 + (rng() - 0.5) * 0.018 + (e.len >= 8 ? 0.006 : 0), beat = e.at % 4 === 0;
          const arc = 1 + 0.14 * Math.sin(Math.PI * (e.at + e.len / 2) / steps) * feel + (i % 4 === 3 ? -0.05 : 0); // each bar swells and settles
          const hold = e.len * six * (e.len <= 2 ? 0.78 + rng() * 0.12 : 0.9 + rng() * 0.09);
          for (const note of e.notes) {
            say(role === 'counter' ? pump : main, voiceName, when(b, e.at, lag), hold, note, level(role) * v * arc * (beat ? 1 : 0.84) * (0.88 + rng() * 0.22), pan, hall);
            if (s.double) say(main, s.double.voice, when(b, e.at, lag + 0.004), hold, note + (s.double.shift ?? 12), level('double') * v * arc * (s.double.gain ?? 1) * (0.9 + rng() * 0.2), 0.25, hall);
          }
        }
      }

      // the kit, a fill and a rise at the end of the section, a blow at the start
      if (drums) {
        for (const [name, line] of Object.entries(drums)) {
          for (let x = 0; x < steps; x++) {
            const hit = line[x % line.length];
            if (!hit || hit === '.') continue;
            if (end && s.fill && x >= steps - 4 && ['kick', 'kick2', 'snare', 'snare2', 'clap', 'hat'].includes(name)) continue;
            if ((name === 'hat' || name === 'shaker' || name === 'tick') && rng() < 0.06 * feel) continue; // (a hand slips)
            const sit = ({ kick: -0.003, kick2: -0.003, snare: 0.006, snare2: 0.006, clap: 0.005, taiko: 0.002 })[name] ?? 0;
            const push = (name === 'hat' || name === 'ohat' || name === 'ride') && x % 4 === 2 ? 1.18 : (name === 'hat' && x % 2 === 1 ? 0.8 : 1);
            DRUMS[name](main, when(b, x, sit + (rng() - 0.5) * 0.007), (DRUM_GAIN[name] ?? 0.1) * v * push * (hit === 'o' ? 0.55 : 1) * (0.84 + rng() * 0.3), DRUM_PAN[name] ?? 0);
          }
        }
        for (const snare of ['snare2', 'snare']) { // quiet ghost notes round the backbeat, and now and then a kick before the bar
          if (drums[snare] && !(end && s.fill)) for (const x of [7, 9, 15, 11]) if (x < steps && drums[snare][x] === '.' && rng() < 0.2 * feel) DRUMS[snare](main, when(b, x, 0.006), (DRUM_GAIN[snare] ?? 0.1) * v * 0.28, 0.1);
        }
        for (const kick of ['kick2', 'kick']) if (drums[kick] && !(end && s.fill) && drums[kick][steps - 2] === '.' && rng() < 0.18 * feel) DRUMS[kick](main, when(b, steps - 2, -0.002), (DRUM_GAIN[kick] ?? 0.3) * v * 0.55, 0);
        if (end && s.fill) {
          const kit = piece.fill ?? 'snare2';
          for (let x = steps - 8; x < steps; x++) DRUMS[kit](main, when(b, x), (DRUM_GAIN[kit] ?? 0.1) * (0.35 + 0.65 * (x - steps + 8) / 7) * v, (x % 2 ? 0.2 : -0.2));
          if (kit !== 'taiko') for (let x = steps - 4; x < steps; x++) DRUMS.taiko(main, when(b, x), 0.12 + (x - steps + 4) * 0.04, (x - steps + 2) * 0.3);
        }
      }
      if (i === 0 && s.hit) DRUMS[s.hit](main, when(b, 0), (DRUM_GAIN[s.hit] ?? 0.1) * 1.1 * v, s.hit === 'crash' ? -0.3 : 0);
      if (end && s.riser) DRUMS.riser(main, when(b, 0), 0.2, 0, bar);
    }
    barNo += bars;
  });

  // the sidechain: what sits under the kick gets out of its way
  if (piece.pump) {
    const beat = six * 4 * RATE;
    for (let i = 0; i < length + tail; i++) {
      const near = (i % beat) / RATE, duckEnv = 1 - piece.pump * Math.exp(-near * 9) * (near < 0.5 ? 1 : 0);
      main.l[i] += duck.l[i] * duckEnv; main.r[i] += duck.r[i] * duckEnv; main.send[i] += duck.send[i] * duckEnv;
    }
  }

  room(main, RATE, hall);
  for (const side of [main.l, main.r]) for (let i = 0; i < tail; i++) side[i] += side[length + i]; // the end rings into the beginning
  return T.level(main.l.subarray(0, length), main.r.subarray(0, length), piece.loud ?? 0.14);
}

