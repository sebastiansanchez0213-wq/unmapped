// THE BOSSES' VOICES (web only): every boss is some kind of beast, and sounds like one. Nothing is recorded: each cry is
// worked out here from a few numbers (a throat, a rattle, a hiss, bubbles), and played when the fight does something.
// Only listening to the state; it changes none of it.

import { voiced } from './audio.js';

/** What each beast is made of. Hz for pitches; the rest from 0 to 1. */
const BEASTS = {
  shokking: { low: 62, saw: 1, rough: 31, noise: 0.35, bubble: 0.8, throat: 520 }, // a wet, gargling worm
  king: { low: 74, saw: 1, rough: 19, noise: 0.2, throat: 380 }, // something very old and large
  bug: { low: 340, saw: 0.8, rough: 118, noise: 0.15, click: 24, clickAt: 3400, throat: 2400 }, // buzzing and chittering
  soulmaw: { low: 260, saw: 0.25, rough: 13, noise: 0.2, click: 55, clickAt: 1300, hiss: 0.35, throat: 1100, waver: 0.12 }, // rattling skulls that wail
  inkbeard: { low: 82, saw: 1, rough: 24, noise: 0.25, bubble: 1, throat: 430, waver: 0.07 }, // a bellow from under water
  pause: { low: 130, saw: 0.5, rough: 59, noise: 0.3, click: 12, clickAt: 1800, hiss: 0.8, throat: 1400 }, // a giant spider, and its clock
  parasite: { low: 116, saw: 0.35, rough: 21, noise: 0.35, hiss: 0.7, bubble: 0.35, throat: 640, waver: 0.09 }, // a wet hiss with no throat to speak of
  puppet: { low: 98, saw: 0.9, rough: 9, noise: 0.2, click: 9, clickAt: 700, throat: 760, waver: 0.2 }, // creaking wood and a bad laugh
};

/** Each kind of cry: how long, where the pitch goes (times the beast's own), and how loud its parts are. */
const CRIES = {
  roar: { long: 1.5, from: 0.9, peak: 1.5, to: 0.65, throat: 1, click: 0.6, hiss: 0.5, loud: 0.95 },
  attack: { long: 0.55, from: 1.3, peak: 1.9, to: 1.1, throat: 0.9, click: 0.8, hiss: 1, loud: 0.8 },
  hurt: { long: 0.5, from: 2.6, peak: 2.2, to: 1.1, throat: 1, click: 0.4, hiss: 0.3, loud: 0.85 },
  die: { long: 2.8, from: 1.8, peak: 1.2, to: 0.35, throat: 1, click: 1, hiss: 0.6, loud: 0.95 },
  idle: { long: 0.9, from: 0.75, peak: 0.9, to: 0.7, throat: 0.45, click: 0.9, hiss: 0.35, loud: 0.4 },
};

/** The cry as samples between -1 and 1, `rate` of them to a second. The same every time it is asked for. */
export function cry(who, what, rate) {
  const b = BEASTS[who], c = CRIES[what], n = Math.floor(c.long * rate), out = new Float32Array(n);
  let seed = who.length * 977 + what.length * 131 + who.charCodeAt(0);
  const random = () => ((seed = (Math.imul(seed, 48271) + 1) >>> 0) / 4294967296);
  let phase = 0, low = 0, band = 0, hissWas = 0, click = 0, clickPhase = 0, bubble = 0, bubblePhase = 0, bubblePitch = 0;
  for (let i = 0; i < n; i++) {
    const t = i / rate, p = i / n;
    const bend = p < 0.3 ? c.from + (c.peak - c.from) * p / 0.3 : c.peak + (c.to - c.peak) * (p - 0.3) / 0.7;
    const pitch = b.low * bend * (1 + (b.waver ?? 0) * Math.sin(t * 2 * Math.PI * 6.5)) * (1 + (random() - 0.5) * 0.04);
    phase = (phase + pitch / rate) % 1;
    const noise = random() * 2 - 1;
    // the throat: a buzz, roughened, then rung through a hollow of its own size
    const buzz = (b.saw * (phase * 2 - 1) + (1 - b.saw) * Math.sin(phase * 2 * Math.PI)) * (0.62 + 0.38 * Math.sin(t * 2 * Math.PI * b.rough)) + noise * b.noise;
    const f = 2 * Math.sin(Math.PI * Math.min(rate / 6, b.throat * (0.7 + 0.5 * bend)) / rate);
    low += f * band;
    band += f * (buzz - low - 0.45 * band);
    let v = (low * 0.45 + band * 0.55) * c.throat;
    if (b.hiss) { // air through its teeth
      v += (noise - hissWas) * b.hiss * c.hiss * 0.35 * (what === 'attack' ? 1 : 0.5 + 0.5 * Math.sin(p * Math.PI));
      hissWas = noise;
    }
    if (b.click) { // bones, legs and mandibles
      if (random() < b.click / rate * (what === 'die' ? 1 - p * 0.7 : 1)) { click = 1; clickPhase = 0; }
      clickPhase += b.clickAt * (0.8 + click * 0.4) / rate;
      v += Math.sin(clickPhase * 2 * Math.PI) * click * c.click * 0.7;
      click *= Math.exp(-260 / rate);
    }
    if (b.bubble) { // blood or sea coming up its throat
      if (random() < 17 / rate) { bubble = 1; bubblePhase = 0; bubblePitch = 110 + random() * 330; }
      bubblePhase += bubblePitch * (2 - bubble) / rate;
      v += Math.sin(bubblePhase * 2 * Math.PI) * bubble * b.bubble * 0.45;
      bubble *= Math.exp(-28 / rate);
    }
    // swell in, hold, die away
    const swell = Math.min(1, t / (what === 'hurt' || what === 'attack' ? 0.02 : 0.12)) * Math.min(1, (1 - p) / (what === 'die' ? 0.6 : 0.3));
    out[i] = Math.tanh(v * 1.7) * swell * c.loud;
  }
  return out;
}

export const BEAST_NAMES = Object.keys(BEASTS), CRY_NAMES = Object.keys(CRIES);

/** What is going on with each boss, as this player would hear it, or null when it is not there. */
function look(state, me) {
  const player = state.players[me], at = state.landed, ws = at ? state.worlds[at] : null;
  const seen = {};
  if (player?.mini?.id === 'chess' && !player.mini.army?.memory) seen.king = { act: 'game', hits: 0 };
  if (player?.mini?.id === 'bug') seen.bug = { act: 'hunt', hits: 0 };
  if (!ws || player?.area !== 'planet') return seen;
  if (at === 'Flesheng' && ws.king) {
    const k = ws.king;
    seen.shokking = { act: `${k.state}${k.state === 'stranded' && k.mood === 2 ? ' lash' : ''}${k.thud > 0 ? ' thud' : ''}`, hits: k.hits, dying: k.state === 'death' };
  }
  if (at === 'Osseon' && ws.fight) seen.soulmaw = { act: `${ws.fight.state} ${ws.fight.attack ?? ''}`, hits: ws.fight.hits, dying: ws.fight.state === 'death', quiet: ws.fight.state === 'chase' };
  if (at === 'Osseon' && ws.tide) seen.inkbeard = { act: ws.tide.state, hits: ws.tide.hits, dying: ws.tide.state === 'death', quiet: ws.tide.state === 'rise' };
  if (at === 'Derma' && ws.worm) seen.parasite = { act: ({ up: 'lash', spit: 'lash', hold: 'thud' })[ws.worm.st] ?? 'chase', hits: ws.worm.hits, dying: ws.worm.dying > 0 };
  if (at === 'Tempus' && ws.freeze?.boss) seen.pause = { act: String(ws.freeze.boss.state), hits: Math.floor((ws.clockBack ?? 0) / 200), dying: ws.freeze.boss.state === 6, quiet: ws.freeze.boss.state === 1 };
  if (at === 'Empyrean' && ws.puppet?.state === 'fight') seen.puppet = { act: String(ws.puppet.phase), hits: -(ws.puppet.hp ?? 0) + (ws.puppet.phase ?? 0) * 100, phase: ws.puppet.phase };
  return seen;
}

// which of these count as it going for you
const CALM = /^(rise|intro|stuck|stranded$|surface|chase|sink|0$|1$|3$|4$|5$)/;

const memory = new Map(); // who -> what it was doing when last looked at

/** Call once a picture. Cries as each boss comes, goes for you, is hurt and dies; mutters in between. */
export function bossVoices(state, me, play = voiced, now = performance.now()) {
  const seen = state && !state.dead ? look(state, me) : {};
  const say = (who, what) => play(`${who} ${what}`, rate => cry(who, what, rate), what === 'idle' ? 55 : 85);
  for (const who of BEAST_NAMES) {
    const is = seen[who], was = memory.get(who);
    if (!is) {
      // some are gone from the state the moment they are beaten
      if (was && !was.dying && state && !state.dead && (who === 'pause' && state.worlds?.Tempus?.pauseBeaten)) say(who, 'die');
      memory.delete(who);
      continue;
    }
    let next = was?.next ?? now + 3500;
    if (!was) say(who, 'roar');
    else if (is.dying) { if (!was.dying) say(who, 'die'); }
    else if (is.hits > was.hits) { say(who, who === 'puppet' && is.phase !== was.phase ? 'roar' : 'hurt'); next = now + 3000; }
    else if (is.act !== was.act && !(who === 'puppet') && (is.act.includes('lash') || is.act.includes('thud') || !CALM.test(is.act))) { say(who, 'attack'); next = now + 3000; }
    else if (now >= next) {
      say(who, who === 'puppet' ? 'attack' : 'idle');
      next = now + 3000 + (Math.floor(now / 7) % 2500);
    }
    memory.set(who, { ...is, next });
  }
}
