// Usernames: what characters they may have, and starring out bad words. The host cleans every name, so a
// guest cannot get round the filter by changing their own page.

export const NAME_LENGTH = 12;

// The lists are stored rotated by 13 letters, so that the file does not read as a page of swearing.
const rot13 = word => word.replace(/[a-z]/g, c => String.fromCharCode((c.charCodeAt(0) - 97 + 13) % 26 + 97)).toUpperCase();

// caught anywhere in the name, even spread out with spaces
const ANYWHERE = ('shpx shx cuhpx fuvg ovgpu phag avttre avttn snttbg chffl cravf intvan juber fyhg onfgneq nffubyr qvyqb cbea '
  + 'anmv uvgyre ergneq xvxr jnax wvmm obare oybjwbo genaal xxx qvpxurnq pbpxfhpxre encvfg').split(' ');
// caught only as a word of their own, because they hide inside innocent ones (GRASS, PEACOCK, SPICE)
const WHOLE = 'nff nefr phz gvg frk snt encr qvpx pbpx nany nahf ubr fcvp puvax pbba qlxr cvff xlf'.split(' ');

// "FUUUCK" counts the same as the word: each letter may be repeated
const stretched = word => [...word].map(c => `${c}+`).join('');
const anywhere = ANYWHERE.map(w => new RegExp(stretched(rot13(w)), 'g'));
const whole = WHOLE.map(w => new RegExp(`^${stretched(rot13(w))}S*$`));

// digits and signs people use in place of letters
const LOOKS_LIKE = { 0: 'O', 1: 'I', 3: 'E', 4: 'A', 5: 'S', 7: 'T', 8: 'B', '@': 'A', $: 'S', '!': 'I' };
const plain = text => [...text].map(c => LOOKS_LIKE[c] || c).join('');

/** The name as it will be shown: capitals, digits and spaces, with bad words starred. May be ''. */
export function cleanName(raw) {
  if (typeof raw !== 'string') return '';
  const typed = raw.slice(0, 40).toUpperCase().replace(/[^A-Z0-9@$!* ]/g, '').replace(/ +/g, ' ').trim().slice(0, NAME_LENGTH).trim();
  const starred = new Array(typed.length).fill(false);
  const star = (from, length, places) => {
    for (let i = from; i < from + length; i++) starred[places[i]] = true;
  };

  // the whole name with the spaces taken out, remembering where each letter was
  const places = [...typed].map((c, i) => i).filter(i => typed[i] !== ' ');
  const joined = plain(places.map(i => typed[i]).join(''));
  for (const bad of anywhere) {
    for (const hit of joined.matchAll(bad)) star(hit.index, hit[0].length, places);
  }

  // word by word, both as read with look-alikes and with digits dropped off the ends
  for (const word of typed.matchAll(/[^ ]+/g)) {
    const bare = word[0].replace(/^[0-9]+|[0-9]+$/g, '');
    if (whole.some(bad => bad.test(plain(word[0])) || bad.test(plain(bare)))) {
      for (let i = 0; i < word[0].length; i++) starred[word.index + i] = true;
    }
  }

  return [...typed].map((c, i) => (starred[i] ? '*' : c === '@' || c === '$' || c === '!' ? '' : c)).join('');
}

export const displayName = player => player.name || `PLAYER ${player.id}`;

export const CHAT_LENGTH = 100;

/**
 * A chat message with bad words starred. Unlike a name it is checked word by word, so that two innocent words
 * side by side ("PUSH IT") are left alone; only letters typed one at a time ("F U C K") are read together.
 */
export function cleanChat(raw) {
  if (typeof raw !== 'string') return '';
  const text = raw.slice(0, 200).replace(/[^\x20-\x7e]/g, '').replace(/ +/g, ' ').trim().slice(0, CHAT_LENGTH);
  const spelled = /(?<![^ ])(?:[^ ] ){2,}[^ ](?![^ ])/g;
  const words = /[^ ]+/g;
  const letters = [...text];
  const check = (from, piece) => {
    const places = [...piece].map((c, i) => from + i).filter(i => /[A-Za-z0-9@$!]/.test(text[i]));
    let typed = places.map(i => text[i]).join('').toUpperCase();
    const trailing = typed.length - typed.replace(/!+$/, '').length; // "!" at the end is punctuation, not an I
    typed = typed.slice(0, typed.length - trailing);
    for (const bad of anywhere) {
      for (const hit of plain(typed).matchAll(bad)) {
        for (let i = hit.index; i < hit.index + hit[0].length; i++) letters[places[i]] = '*';
      }
    }
    const bare = typed.replace(/^[0-9]+|[0-9]+$/g, '');
    if (whole.some(bad => bad.test(plain(typed)) || bad.test(plain(bare)))) {
      for (let i = 0; i < typed.length; i++) letters[places[i]] = '*';
    }
  };
  for (const pattern of [words, spelled]) {
    for (const hit of text.matchAll(pattern)) check(hit.index, hit[0]);
  }
  return letters.join('');
}
