// The game's own songs and effects (copies of sounds/*.wav and *.mp3). Browsers stay silent until the player has
// pressed a key or clicked, so everything starts then.

import { prefs } from './prefs.js';
import { theme, dirge, ownData, keepSong, dropSong } from './bossmusic.js';
import { tune } from './tunes.js';

const MUSIC_VOLUME = 0.5;
// the songs the game keeps as mp3
const MP3 = /^mus_(corridor_veil|empyrean_dawn|ambient_ionosphere|mysteric_milkyway|mellow_atmosphere|atmospheric_piano|horizon|rogue_planet|midden_)/;
const loudness = () => (prefs.music ? MUSIC_VOLUME * prefs.musicVolume / 100 : 0);
const buffers = new Map(); // name -> promise of a decoded sound, or of null if it is missing
const lastPlayed = new Map();
let context = null;
let wanted = null; // the song that should be playing
let playing = null; // { name, source, gain }

function load(name) {
  let sound = buffers.get(name);
  if (!sound) {
    const get = ext => fetch(`assets/sounds/${name}.${ext}`).then(r => (r.ok ? r.arrayBuffer() : null));
    // the Puppet Master's: your own file if you gave one (and it can be played), or the built-in tune
    const made = () => ownData('boss').then(data => data && context.decodeAudioData(data)).catch(() => null).then(own => own ?? theme(context));
    sound = (name === 'mus_puppet' ? made() : name === 'mus_puppet_dying' ? Promise.resolve().then(() => dirge(context))
      : name.startsWith('mus_tune_') ? Promise.resolve().then(() => tune(context, name.slice(4))) : get(MP3.test(name) ? 'mp3' : 'wav').then(data => data && context.decodeAudioData(data)))
      .catch(() => null)
      .then(done => {
        if (!done) buffers.delete(name); // a song that did not arrive (a restart, a slow link) is asked for again
        return done;
      });
    buffers.set(name, sound);
  }
  return sound;
}

function unlock() {
  context ??= new AudioContext();
  if (context.state === 'suspended') context.resume();
  follow();
}
for (const type of ['keydown', 'pointerdown', 'pointerup', 'mousedown', 'click', 'touchend']) window.addEventListener(type, unlock, true);

/** Is the browser still holding the sound back? (It waits for a click or a key.) */
export const soundBlocked = () => !context || context.state !== 'running';

/** Where the sound begins and ends, in seconds. */
function heard(buffer) {
  const data = buffer.getChannelData(0);
  let a = 0, b = data.length - 1;
  while (a < b && Math.abs(data[a]) < 0.01) a++;
  while (b > a && Math.abs(data[b]) < 0.01) b--;
  return b > a ? [a / buffer.sampleRate, (b + 1) / buffer.sampleRate] : [0, buffer.duration];
}

async function follow() {
  if (!context || playing?.name === wanted) return;
  playing?.source.stop();
  playing = null;
  if (!wanted) return;
  const name = wanted;
  const mine = playing = { name, source: { stop() {} } };
  if (name === 'puppet') load('mus_puppet_dying'); // made ahead of time, so that his death does not stall on it
  const buffer = await load(`mus_${name}`);
  if (playing !== mine) return;
  if (!buffer) { // try it again shortly
    setTimeout(() => { if (playing === mine) { playing = null; follow(); } }, 4000);
    return;
  }
  const source = context.createBufferSource(), gain = context.createGain();
  source.buffer = buffer;
  source.loop = name !== 'puppet_dying'; // his death is played once through
  // a recording often has quiet before and after the song: your boss song loops without it
  const [from, to] = name === 'puppet' ? heard(buffer) : [0, 0];
  Object.assign(source, { loopStart: from, loopEnd: to });
  gain.gain.value = loudness();
  mine.gain = gain;
  source.connect(gain).connect(context.destination);
  source.start(0, from);
  mine.source = source;
}

/** Take a file of yours as the boss's song, or (none) the built-in one. */
export async function bossSong(file) {
  if (file) { // (a screen recording will do: only its sound is used) refuse what cannot be played
    const probe = new OfflineAudioContext(1, 1, 22050);
    await probe.decodeAudioData(await file.arrayBuffer());
    await keepSong(file);
  } else await dropSong();
  const song = 'puppet';
  buffers.delete(`mus_${song}`);
  if (playing?.name === song) {
    playing.source.stop();
    playing = null;
    follow();
  }
}
/** The settings changed. */
export function refreshVolume() {
  if (playing?.gain) playing.gain.gain.value = loudness();
}

/** The song for where this player is. Call as often as you like. */
export function music(name) {
  wanted = name;
  follow();
}

const cries = new Map(); // sounds worked out here rather than loaded

/** Play a sound that `make(rate)` works out (as samples), keeping it under `key`. Volume 0 to 100. */
export function voiced(key, make, volume = 70) {
  if (!context || context.state !== 'running') return;
  let buffer = cries.get(key);
  if (!buffer) {
    const data = make(context.sampleRate);
    buffer = context.createBuffer(1, data.length, context.sampleRate);
    buffer.getChannelData(0).set(data);
    cries.set(key, buffer);
  }
  const source = context.createBufferSource(), gain = context.createGain();
  source.buffer = buffer;
  gain.gain.value = Math.min(1, volume / 100) * prefs.sfxVolume / 80;
  source.connect(gain).connect(context.destination);
  source.start();
}

/** Sfx.play: volume 0 to 100. The same sound is not started twice within 40 ms. */
export async function sfx(name, volume = 70) {
  if (!context || context.state !== 'running' || performance.now() - (lastPlayed.get(name) ?? -100) < 40) return;
  lastPlayed.set(name, performance.now());
  const buffer = await load(`sfx_${name}`);
  if (!buffer) return;
  const source = context.createBufferSource(), gain = context.createGain();
  source.buffer = buffer;
  gain.gain.value = Math.min(1, volume * 1.3 / 100) * prefs.sfxVolume / 80;
  source.connect(gain).connect(context.destination);
  source.start();
}
