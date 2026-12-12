// THE TONGUES (web only). Every alien or creature you can talk to has its own written language (client/glyphs.js draws
// them). What they say is shown as glyphs and never turns into English by itself. You pick the letters up over time
// (`seen`), MARK a glyph with the English letter you think it is (`marks`: a guess, nothing checks it until you teach),
// and may TEACH a creature's people an English word you have decoded correctly (`taught`): after that, that word is
// shown in English where they say it. Pets (the creatures of pals.js) write Granford; the crew (helpers.js) write their
// own people's script. Everything here is plain data in state.tongue (saved with the game); no drawing, no input.
//
//   state.tongue = { langs: { [lang]: { seen: [glyph keys], marks: { key: 'A' }, taught: ['WORD'], words: { WORD: { n, hint } } } },
//                    chat: { [speaker]: [{ from: 'me' | 'them', text, tick, hint? }] }, pending: [...], bubble, unread, order }
//
// Commands (from any player): { type: 'mark', lang, glyph, letter }  ('' clears), { type: 'teach', lang, word },
// { type: 'tmeet', speaker }, { type: 'tsay', speaker, text }.

import { PALS, stateOf as palsOf } from './pals.js';
import { HELPERS, tamedBy, helperOf } from './helpers.js';

export const TONGUES = ['granford', 'hushed', 'clotling', 'lusk', 'scratch'];
export const CREW_TONGUE = { lusk: 'lusk', lacunari: 'scratch', hushed: 'hushed', corona: 'clotling' };
export const TONGUE_NAME = { granford: 'GRANFORD', hushed: 'HUSHED', clotling: 'CLOTLING', lusk: 'LUSK', scratch: 'SCRATCH' };
export const WORD_SIGNS = ['THE', 'AND'];
const ALIAS = { Q: 'K', Z: 'S' }, SPELT = { X: 'KS' }; // Granford has no Q, Z or X of its own (same as glyphs.js)
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const FIRST_KEYS = 6; // letters known on first meeting
export const REVEAL_EVERY = 1500; // ticks (30 s) between one more glyph being noticed
const MAX_LOG = 30, MAX_TEXT = 40, REPLY_AFTER = 45;

const hash = (...n) => { let h = 0x9e3779b9; for (const v of n) { h = Math.imul(h ^ (v | 0), 0x85ebca6b); h ^= h >>> 13; } return (h ^ (h >>> 16)) >>> 0; };
const pick = (list, ...salt) => list[hash(...salt) % list.length];
const strHash = s => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0, 7);

// ---- who speaks what ----
/** Everyone you can talk to just now: pets you have won (Granford) and the crew you have tamed (their own people's script). */
export function speakers(state) {
  const list = [];
  for (const kind of palsOf(state).got) if (PALS[kind]) list.push({ id: kind, name: PALS[kind].name, lang: 'granford', kind: 'pal' });
  for (const id of tamedBy(state)) {
    const h = HELPERS.find(x => x.id === id);
    if (h) list.push({ id: `crew:${id}`, name: h.name, lang: CREW_TONGUE[id], kind: 'crew' });
  }
  return list;
}
export const speakerOf = (state, id) => speakers(state).find(s => s.id === id) ?? null;

export function tongueOf(state) {
  const t = (state.tongue ??= { langs: {}, chat: {}, pending: [], bubble: null, unread: 0, order: {}, said: {} });
  t.langs ??= {}; t.chat ??= {}; t.pending ??= []; t.order ??= {}; t.said ??= {};
  return t;
}
export function langState(state, lang) {
  const l = (tongueOf(state).langs[lang] ??= { seen: [], marks: {}, taught: [], words: {} });
  return l;
}

// ---- signs (the same cutting up as glyphs.js spell(), without drawing) ----
/** Text as signs: [{ key, double, word }] with { key: ' ' } between words; anything not a letter is skipped. */
export function signs(lang, text) {
  const out = [];
  for (const w of String(text).toUpperCase().split(/(\s+|[^A-Z\s])/).filter(x => x !== '')) {
    if (/^\s+$/.test(w)) { out.push({ key: ' ' }); continue; }
    if (!/^[A-Z]+$/.test(w)) continue;
    if (WORD_SIGNS.includes(w)) { out.push({ key: w, word: true }); continue; }
    const letters = lang === 'granford' ? [...w].flatMap(c => [...(SPELT[c] ?? c)]) : [...w];
    for (let i = 0; i < letters.length; i++) {
      const c = letters[i], same = letters[i + 1] === c;
      out.push({ key: lang === 'granford' ? (ALIAS[c] ?? c) : c, double: same });
      if (same) i++;
    }
  }
  return out;
}
export const keysOf = (lang, text) => [...new Set(signs(lang, text).map(s => s.key).filter(k => k !== ' '))];

/** Every glyph key a language has: the 26 letters (Granford: 23) and the two word signs. */
export const alphabet = lang => [...(lang === 'granford' ? ALPHABET.split('').filter(c => !ALIAS[c] && c !== 'X') : ALPHABET.split('')), ...WORD_SIGNS];

// ---- what the player knows ----
function notice(state, lang, keys) {
  const l = langState(state, lang);
  let fresh = 0;
  for (const k of keys) if (!l.seen.includes(k)) { l.seen.push(k); fresh++; }
  return fresh;
}
/** The order glyphs come to be noticed in when nobody has spoken them: the same for a whole game. */
function orderOf(state, lang) {
  const t = tongueOf(state);
  return (t.order[lang] ??= alphabet(lang).map(k => [hash(state.rngSeed ?? 1, strHash(lang), strHash(k)), k]).sort((a, b) => a[0] - b[0]).map(x => x[1]));
}
/** On first meeting a language, a few of its letters are noticed. */
function firstContact(state, lang) {
  const l = langState(state, lang);
  if (l.met) return;
  l.met = true;
  notice(state, lang, orderOf(state, lang).filter(k => !WORD_SIGNS.includes(k)).slice(0, FIRST_KEYS));
}

/** The English letter(s) a glyph may be marked as: a letter for a letter, the word itself for THE and AND. */
export const markValid = (key, letter) => (WORD_SIGNS.includes(key) ? letter === key : /^[A-Z]$/.test(letter));

/** Has the player marked every glyph of a word correctly? (This is the only thing teaching checks.) */
export function decoded(state, lang, word) {
  const marks = langState(state, lang).marks, parts = signs(lang, word).filter(s => s.key !== ' ');
  return parts.length > 0 && parts.every(s => marks[s.key] === s.key);
}
/** How many glyphs of a word are marked right, and how many it has (for the notebook). */
export function progressOf(state, lang, word) {
  const marks = langState(state, lang).marks, parts = [...new Map(signs(lang, word).filter(s => s.key !== ' ').map(s => [s.key, s])).values()];
  return { right: parts.filter(s => marks[s.key] === s.key).length, of: parts.length };
}

// ---- things said ----
function hear(state, lang, text, hint) {
  const l = langState(state, lang);
  notice(state, lang, keysOf(lang, text));
  for (const w of new Set(String(text).toUpperCase().split(/[^A-Z]+/).filter(Boolean))) {
    const e = (l.words[w] ??= { n: 0, hint: hint ?? '' });
    e.n++;
    if (!e.hint && hint) e.hint = hint;
  }
}

function log(state, id, entry) {
  const t = tongueOf(state), list = (t.chat[id] ??= []);
  list.push(entry);
  if (list.length > MAX_LOG) list.shift();
}

/** The speaker says something now (not from you): it is heard, noticed and kept. */
function say(state, sp, text, hint, bubble) {
  const t = tongueOf(state);
  log(state, sp.id, { from: 'them', text, tick: state.tick, hint });
  hear(state, sp.lang, text, hint);
  t.unread++;
  if (bubble) t.bubble = { speaker: sp.id, lang: sp.lang, text, until: state.tick + 420 };
}

// ---- the phrasebook ----
const TOPICS = [
  { keys: ['HELLO', 'HI', 'HEY', 'GREETINGS'], says: ['HELLO FRIEND', 'HI', 'HELLO AND WELCOME'], hint: 'SAID WHEN YOU GREETED IT' },
  { keys: ['HOW', 'WELL', 'FINE'], says: ['I AM WELL', 'I AM GOOD AND WELL'], hint: 'SAID WHEN YOU ASKED HOW IT WAS' },
  { keys: ['FOOD', 'EAT', 'HUNGRY'], says: ['I LIKE FOOD', 'FOOD IS GOOD'], hint: 'SAID WHEN YOU ASKED ABOUT FOOD' },
  { keys: ['HELP'], says: ['I WILL HELP', 'YES I WILL HELP YOU'], hint: 'SAID WHEN YOU ASKED FOR HELP' },
  { keys: ['THANKS', 'THANK'], says: ['YOU ARE KIND', 'THE PLEASURE IS MINE'], hint: 'SAID WHEN YOU THANKED IT' },
  { keys: ['NAME', 'WHO'], says: ['I AM {NAME}', 'MY NAME IS {NAME}'], hint: 'SAID WHEN YOU ASKED WHO IT WAS' },
  { keys: ['FRIEND', 'FRIENDS'], says: ['YOU ARE MY FRIEND', 'WE ARE FRIENDS'], hint: 'SAID WHEN YOU CALLED IT FRIEND' },
  { keys: ['PLAY', 'GAME', 'FUN'], says: ['LET US PLAY', 'I LIKE TO PLAY'], hint: 'SAID WHEN YOU ASKED TO PLAY' },
  { keys: ['HOME', 'WORLD'], says: ['HOME IS FAR', 'I MISS HOME'], hint: 'SAID WHEN YOU ASKED ABOUT HOME' },
  { keys: ['YES'], says: ['YES'], hint: 'SAID WHEN YOU SAID YES' },
  { keys: ['NO'], says: ['NO'], hint: 'SAID WHEN YOU SAID NO' },
  { keys: ['SAD', 'CRY'], says: ['DO NOT BE SAD', 'I AM HERE'], hint: 'SAID WHEN YOU SAID YOU WERE SAD' },
  { keys: ['HAPPY', 'GLAD'], says: ['I AM HAPPY TOO', 'GOOD'], hint: 'SAID WHEN YOU SAID YOU WERE HAPPY' },
  { keys: ['DANGER', 'SCARED', 'AFRAID', 'FEAR'], says: ['I AM NOT AFRAID', 'STAY CLOSE TO ME'], hint: 'SAID WHEN YOU TALKED OF FEAR' },
  { keys: ['SUN', 'STAR', 'STARS', 'SKY', 'SPACE'], says: ['THE SKY IS BIG AND OLD', 'THE STARS ARE FAR'], hint: 'SAID WHEN YOU TALKED OF THE SKY' },
  { keys: ['LOVE', 'LIKE'], says: ['I LIKE YOU', 'YOU ARE GOOD'], hint: 'SAID WHEN YOU SAID YOU LIKED IT' },
  { keys: ['WHERE', 'GO'], says: ['FOLLOW ME', 'LET US GO'], hint: 'SAID WHEN YOU ASKED WHERE TO GO' },
  { keys: ['GOOD', 'NICE'], says: ['YOU ARE GOOD', 'THANK YOU'], hint: 'SAID WHEN YOU PRAISED IT' },
  { keys: ['CAN', 'DO', 'ABLE'], says: ['I CAN {CAN}'], hint: 'SAID WHEN YOU ASKED WHAT IT COULD DO' },
  { keys: ['BYE', 'GOODBYE', 'LEAVE'], says: ['BYE FRIEND', 'GO WELL'], hint: 'SAID WHEN YOU SAID GOODBYE' },
  { keys: ['SHIP', 'ROCKET'], says: ['THE SHIP IS GOOD', 'I LIKE THE SHIP'], hint: 'SAID WHEN YOU TALKED OF THE SHIP' },
];
const PUZZLED = ['SAY IT AGAIN', 'I DO NOT KNOW', 'WHAT'];
const MOODS = ['BIG', 'STRANGE', 'OLD', 'QUIET', 'WIDE'];

const upper = s => s.replace(/[^A-Za-z ]/g, '').toUpperCase();
const fill = (text, sp) => text.replace('{NAME}', sp.name.replace(/[^A-Z]/g, ' ').trim()).replace('{CAN}', sp.kind === 'pal' ? PALS[sp.id].can : 'HELP');

/** What the speaker says about how things are just now (tied to the game's state). */
function aboutNow(state, sp, n) {
  const g = state.systems ?? {}, planet = state.landed ? String(state.landed).toUpperCase() : null;
  if (g.crewHealth < 40) return ['YOU ARE HURT AND I AM HERE', 'SAID WHILE THE CREW WAS HURT'];
  if (g.oxygen < 30) return ['THE AIR IS BAD. HURRY', 'SAID WHILE THE AIR WAS RUNNING OUT'];
  if (g.hull < 40) return ['THE SHIP IS HURT', 'SAID WHILE THE SHIP WAS DAMAGED'];
  if (g.fuel < 20) return ['THE SHIP IS HUNGRY', 'SAID WHILE THE FUEL WAS LOW'];
  if (planet) return [`${planet} IS ${pick(MOODS, n, strHash(planet))}`, `SAID WHILE YOU WERE ON ${planet}`];
  if (state.ship?.speed > 0) return ['WE ARE GOING FAST', 'SAID WHILE THE SHIP WAS FLYING'];
  return ['THE STARS ARE FAR', 'SAID WHILE YOU WERE IN SPACE'];
}

function queueReply(state, sp, text, hint, delay = REPLY_AFTER) {
  tongueOf(state).pending.push({ at: state.tick + delay, speaker: sp.id, text, hint });
}

/** The reply to what you said: a phrasebook topic by what it says, else something about now, else puzzlement. */
function replyTo(state, sp, text) {
  const t = tongueOf(state), n = (t.said[sp.id] = (t.said[sp.id] ?? 0) + 1);
  const words = new Set(text.split(' ').filter(Boolean));
  const topic = TOPICS.find(x => x.keys.some(k => words.has(k)));
  if (topic) return queueReply(state, sp, fill(pick(topic.says, n, strHash(sp.id)), sp), topic.hint);
  if (words.size && n % 2 === 0) { const [line, hint] = aboutNow(state, sp, n); return queueReply(state, sp, line, hint); }
  return queueReply(state, sp, pick(PUZZLED, n, strHash(sp.id)), 'SAID WHEN IT DID NOT KNOW WHAT YOU MEANT');
}

// ---- commands ----
const speak = (player, text) => { if (player) { player.notice = text; player.noticeId = (player.noticeId ?? 0) + 1; } };

/** Returns true when it was one of ours. */
export function tongueCommand(state, player, c) {
  switch (c.type) {
    case 'mark': {
      if (!TONGUES.includes(c.lang)) return true;
      const l = langState(state, c.lang), key = String(c.glyph);
      if (!l.seen.includes(key)) return true;
      const letter = String(c.letter ?? '').toUpperCase();
      if (letter === '') delete l.marks[key];
      else if (markValid(key, letter)) l.marks[key] = letter;
      return true;
    }
    case 'teach': {
      if (!TONGUES.includes(c.lang)) return true;
      const l = langState(state, c.lang), word = String(c.word ?? '').toUpperCase();
      if (!l.words[word] || l.taught.includes(word)) return true;
      if (!decoded(state, c.lang, word)) return speak(player, 'YOUR LETTERS FOR THAT WORD ARE NOT ALL RIGHT YET.') || true;
      l.taught.push(word);
      speak(player, `YOU TAUGHT THEM "${word}".`);
      return true;
    }
    case 'tread': // the panel was opened: what was said is read
      if (state.tongue) state.tongue.unread = 0;
      return true;
    case 'tmeet': {
      const sp = speakerOf(state, c.speaker);
      if (!sp) return true;
      firstContact(state, sp.lang);
      if (!(tongueOf(state).chat[sp.id]?.length) && !tongueOf(state).pending.some(p => p.speaker === sp.id)) {
        queueReply(state, sp, 'HELLO', 'SAID WHEN YOU FIRST MET', 10);
        queueReply(state, sp, `I AM ${fill('{NAME}', sp)}`, 'SAID WHEN IT TOLD YOU WHO IT WAS', 130);
      }
      return true;
    }
    case 'tsay': {
      const sp = speakerOf(state, c.speaker);
      if (!sp) return true;
      const text = upper(String(c.text ?? '')).replace(/ +/g, ' ').trim().slice(0, MAX_TEXT);
      if (!text || state.tick - (player?.tongueAt ?? -100) < 20) return true;
      if (player) player.tongueAt = state.tick;
      const l = langState(state, sp.lang);
      if (!keysOf(sp.lang, text).every(k => l.seen.includes(k))) return true; // only glyphs you have noticed
      firstContact(state, sp.lang);
      log(state, sp.id, { from: 'me', text, tick: state.tick });
      replyTo(state, sp, text);
      return true;
    }
  }
  return false;
}

// ---- time ----
export function tickTongue(state) {
  const t = state.tongue;
  if (!t) return; // nothing has been said yet in this game
  if (t.pending.length) {
    const due = t.pending.filter(p => p.at <= state.tick);
    if (due.length) {
      t.pending = t.pending.filter(p => p.at > state.tick);
      for (const p of due) {
        const sp = speakerOf(state, p.speaker);
        if (sp) say(state, sp, p.text, p.hint, false);
      }
    }
  }
  if (t.bubble && state.tick > t.bubble.until) t.bubble = null;
  if (state.tick % REVEAL_EVERY === 0) { // one more glyph is noticed in every language you have met
    for (const [lang, l] of Object.entries(t.langs)) {
      if (!l.met) continue;
      const next = orderOf(state, lang).find(k => !l.seen.includes(k));
      if (next) l.seen.push(next);
    }
  }
  // the one who is with you sometimes speaks (in its own people's script) about how things are
  const crew = state.companion && state.companion !== 'none' && !state.school && state.phase !== 'lobby' ? helperOf(state) : null;
  if (crew?.id && state.tick % 200 === 0 && CREW_TONGUE[crew.id]) {
    const sp = speakerOf(state, `crew:${crew.id}`);
    const every = 2400 + hash(state.rngSeed ?? 1, state.tick / 200 | 0) % 2400;
    if (sp && state.tick - (t.lastCrew ?? -99999) > every) {
      t.lastCrew = state.tick;
      firstContact(state, sp.lang);
      const [line, hint] = aboutNow(state, sp, state.tick / 200 | 0);
      say(state, sp, line, hint, true);
    }
  }
}

// ---- for the screens ----
/** Words of a line as shown: taught words are English, the rest are still glyphs. [{ word, english }] */
export function shown(state, lang, text) {
  const taught = langState(state, lang).taught;
  return String(text).split(' ').filter(Boolean).map(word => ({ word, english: taught.includes(word) }));
}
export const unread = state => state.tongue?.unread ?? 0;
