// THE BOOK (web only): L opens the notebook of tongues, over the game like HoverPanel (update(input, state, me) returns
// { input, commands }; draw(ctx, state, me)). Two tabs:
//   LEXICON  the glyphs you have noticed in each language; click one and press the English letter you think it is (it
//            shows small above the glyph everywhere from then on). The words you have heard are listed with where you
//            heard them; TEACH tells that people the English word, which works only if your letters for it are right.
//   CHAT     talk to a pet (Granford) or to the crew (their own script): compose with the glyph keys, or type your
//            marked letters, and send. They answer from their phrasebook, and what they say is tied to how things are.
// While it is open the game under it gets no keys or clicks. It also draws the little speech bubble when the one with
// you speaks, even when shut. The bot never opens it.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { speakers, langState, tongueOf, alphabet, TONGUE_NAME, WORD_SIGNS } from '../sim/tongue.js';
import { drawText, textWidth } from './pixeltext.js';
import { drawButton, inRect } from './widgets.js';
import { layoutGlyphText, paintLayout, drawGlyph, glyphBox } from './glyphtext.js';
import { LANGS } from './glyphs.js';
import { sfx } from './audio.js';

const BOX = { x: 14, y: 14, w: W - 28, h: H - 28 };
const CLOSE = { x: BOX.x + BOX.w - 38, y: BOX.y + 8, w: 28, h: 24 };
const TABS = [{ id: 'lexicon', text: 'LEXICON', x: BOX.x + 14, y: BOX.y + 8, w: 120, h: 24 }, { id: 'chat', text: 'CHAT', x: BOX.x + 142, y: BOX.y + 8, w: 120, h: 24 }];
const CELL = { w: 56, h: 64, cols: 8 };
const GRID = { x: BOX.x + 20, y: BOX.y + 86 };
const WORDS = { x: 500, y: BOX.y + 86, w: 420, rows: 7, rowH: 52 };
const TEACH = { x: 500, y: 0, w: 120, h: 22 };
const LIST = { x: BOX.x + 14, y: BOX.y + 46, w: 190 };
const LOG = { x: 236, y: BOX.y + 46, w: 690, h: 270 };
const KEYS = { x: 236, y: 0, cols: 14, w: 48, h: 44 };
const BTN = { SEND: { x: 800, y: 0, w: 120, h: 24 }, BACK: { x: 676, y: 0, w: 110, h: 24 }, SPACE: { x: 560, y: 0, w: 106, h: 24 } };

const empty = () => ({ held: new Set(), pressed: new Set(), clicks: [], downs: [], mouse: { x: 0, y: 0, down: false, inside: false } });

export class TonguePanel {
  constructor() {
    this.open = false;
    this.tab = 'lexicon';
    this.lang = 'granford';
    this.picked = null; // glyph key chosen in the lexicon
    this.word = null; // word chosen in the list
    this.scroll = 0;
    this.speaker = null;
    this.draft = [];
    this.met = new Set(); // speakers asked to greet this visit
    this.mouse = { x: 0, y: 0 };
    this.flash = ''; this.flashTick = 0;
  }

  /** Languages worth showing: those with something noticed, or a speaker. */
  langs(state) {
    const t = tongueOf(state), has = new Set(Object.keys(t.langs).filter(l => t.langs[l].seen.length));
    for (const s of speakers(state)) has.add(s.lang);
    return LANGS.filter(l => has.has(l));
  }

  update(input, state, me) {
    const player = state.players?.[me], commands = [];
    if (!player || state.phase === 'lobby' || state.school || state.dead) { this.open = false; return { input, commands }; }
    this.mouse = input.mouse;
    if (!this.open) {
      if (input.pressed.has('l') && !player.mini?.id) { this.show(state, commands); return { input: empty(), commands }; }
      return { input, commands };
    }
    const { pressed, clicks } = input, hit = r => clicks.some(c => inRect(c, r));
    if (pressed.has('escape') || hit(CLOSE)) { this.open = false; sfx('select', 50); return { input: empty(), commands }; }
    if (pressed.has('tab')) this.tab = this.tab === 'lexicon' ? 'chat' : 'lexicon';
    for (const t of TABS) if (hit(t)) this.tab = t.id;
    const langs = this.langs(state);
    if (this.tab === 'lexicon') this.lexicon(input, state, commands, langs);
    else this.chat(input, state, commands);
    return { input: empty(), commands };
  }

  show(state, commands) {
    this.open = true;
    sfx('select', 50);
    commands.push({ type: 'tread' });
    const sp = speakers(state);
    if (!sp.some(s => s.id === this.speaker)) this.speaker = sp[0]?.id ?? null;
    const langs = this.langs(state);
    if (!langs.includes(this.lang)) this.lang = langs[0] ?? 'granford';
  }

  // ---- lexicon ----
  lexicon(input, state, commands, langs) {
    const { pressed, clicks } = input, hit = r => clicks.some(c => inRect(c, r));
    langs.forEach((l, i) => { if (hit(this.chip(i))) { this.lang = l; this.picked = null; this.word = null; this.scroll = 0; } });
    if (langs.length > 1) {
      const at = langs.indexOf(this.lang);
      if (pressed.has('arrowright')) this.lang = langs[(at + 1) % langs.length];
      if (pressed.has('arrowleft')) this.lang = langs[(at + langs.length - 1) % langs.length];
      if (pressed.has('arrowright') || pressed.has('arrowleft')) { this.picked = null; this.word = null; this.scroll = 0; }
    }
    const l = langState(state, this.lang);
    // choose a glyph
    alphabet(this.lang).forEach((k, i) => { if (l.seen.includes(k) && clicks.some(c => inRect(c, this.cell(i)))) this.picked = k; });
    // mark it with a letter, or clear it
    if (this.picked) {
      for (const key of pressed) {
        if (/^[a-z]$/.test(key) && !WORD_SIGNS.includes(this.picked)) commands.push({ type: 'mark', lang: this.lang, glyph: this.picked, letter: key.toUpperCase() });
        else if (key === 'backspace' || key === 'delete') commands.push({ type: 'mark', lang: this.lang, glyph: this.picked, letter: '' });
        else if (key === 'enter' && WORD_SIGNS.includes(this.picked)) commands.push({ type: 'mark', lang: this.lang, glyph: this.picked, letter: this.picked });
      }
    }
    // words
    const words = this.wordList(state);
    if (pressed.has('arrowdown')) this.scroll = Math.min(Math.max(0, words.length - WORDS.rows), this.scroll + 1);
    if (pressed.has('arrowup')) this.scroll = Math.max(0, this.scroll - 1);
    words.slice(this.scroll, this.scroll + WORDS.rows).forEach(([w], i) => { if (clicks.some(c => inRect(c, this.wordRow(i)))) this.word = w; });
    if (this.word && hit(this.teachBox()) && !l.taught.includes(this.word)) commands.push({ type: 'teach', lang: this.lang, word: this.word });
  }

  chip(i) { return { x: BOX.x + 280 + i * 118, y: BOX.y + 8, w: 112, h: 24 }; }
  cell(i) { return { x: GRID.x + (i % CELL.cols) * CELL.w, y: GRID.y + Math.floor(i / CELL.cols) * CELL.h, w: CELL.w - 4, h: CELL.h - 4 }; }
  wordRow(i) { return { x: WORDS.x, y: WORDS.y + i * WORDS.rowH, w: WORDS.w, h: WORDS.rowH - 4 }; }
  teachBox() { return { ...TEACH, y: WORDS.y + WORDS.rows * WORDS.rowH + 40 }; }
  wordList(state) {
    return Object.entries(langState(state, this.lang).words).sort((a, b) => b[1].n - a[1].n || (a[0] < b[0] ? -1 : 1));
  }

  // ---- chat ----
  chat(input, state, commands) {
    const { pressed, clicks } = input, hit = r => clicks.some(c => inRect(c, r));
    const sp = speakers(state);
    sp.forEach((s, i) => { if (clicks.some(c => inRect(c, this.person(i)))) { this.speaker = s.id; this.draft = []; } });
    const who = sp.find(s => s.id === this.speaker) ?? sp[0];
    if (!who) return;
    this.speaker = who.id;
    if (!this.met.has(who.id)) { this.met.add(who.id); commands.push({ type: 'tmeet', speaker: who.id }); }
    const l = langState(state, who.lang), keys = alphabet(who.lang).filter(k => l.seen.includes(k));
    keys.forEach((k, i) => { if (clicks.some(c => inRect(c, this.key(i)))) this.add(k, who); });
    for (const key of pressed) { // typing the letters you have marked sends the glyphs you marked as them
      if (/^[a-z]$/.test(key)) {
        const k = keys.find(g => l.marks[g] === key.toUpperCase());
        if (k) this.add(k, who);
        else this.say('NO GLYPH IS MARKED AS ' + key.toUpperCase() + ' YET');
      } else if (key === ' ') this.add(' ', who);
      else if (key === 'backspace') this.draft.pop();
    }
    if (hit(this.btn('SPACE'))) this.add(' ', who);
    if (hit(this.btn('BACK'))) this.draft.pop();
    if ((hit(this.btn('SEND')) || pressed.has('enter')) && this.draft.length) {
      const text = this.draft.join('').replace(/ +/g, ' ').trim();
      if (text) commands.push({ type: 'tsay', speaker: who.id, text });
      this.draft = [];
    }
  }
  add(k, who) { if (this.draft.length < 36) this.draft.push(k.length > 1 ? (k === 'THE' || k === 'AND' ? ` ${k} ` : k) : k); }
  say(t) { this.flash = t; this.flashTick = 90; }
  person(i) { return { x: LIST.x, y: LIST.y + i * 40, w: LIST.w, h: 36 }; }
  key(i) { return { x: KEYS.x + (i % KEYS.cols) * KEYS.w, y: this.keysTop() + Math.floor(i / KEYS.cols) * KEYS.h, w: KEYS.w - 4, h: KEYS.h - 4 }; }
  keysTop() { return LOG.y + LOG.h + 70; }
  btn(name) { return { ...BTN[name], y: this.keysTop() - 34 }; }

  // ---- drawing ----
  draw(ctx, state, me) {
    const player = state.players?.[me];
    if (!player || state.phase === 'lobby' || state.school || state.dead) return;
    if (!this.open) return this.drawBubble(ctx, state);
    ctx.fillStyle = 'rgba(8,6,16,0.96)';
    ctx.fillRect(BOX.x, BOX.y, BOX.w, BOX.h);
    ctx.fillStyle = 'rgb(255,214,90)';
    for (const r of [[BOX.x, BOX.y, BOX.w, 2], [BOX.x, BOX.y + BOX.h - 2, BOX.w, 2], [BOX.x, BOX.y, 2, BOX.h], [BOX.x + BOX.w - 2, BOX.y, 2, BOX.h]]) ctx.fillRect(...r);
    for (const t of TABS) drawButton(ctx, t, t.text, this.tab === t.id);
    drawButton(ctx, CLOSE, 'X', true);
    if (this.tab === 'lexicon') this.drawLexicon(ctx, state);
    else this.drawChat(ctx, state);
    if (this.flashTick > 0) { this.flashTick--; drawText(ctx, this.flash, BOX.x + 20, BOX.y + BOX.h - 18, 1, 'rgb(255,170,130)'); }
  }

  drawLexicon(ctx, state) {
    const langs = this.langs(state);
    if (!langs.length) return drawText(ctx, 'NOBODY HAS SPOKEN TO YOU YET. TAME A PET, THEN CHAT WITH IT.', BOX.x + 20, BOX.y + 100, 1, 'rgb(190,196,230)');
    langs.forEach((l, i) => drawButton(ctx, this.chip(i), TONGUE_NAME[l], l === this.lang));
    const lang = this.lang, l = langState(state, lang);
    drawText(ctx, `${TONGUE_NAME[lang]}: ${l.seen.length} OF ${alphabet(lang).length} SIGNS NOTICED`, GRID.x, GRID.y - 22, 1, 'rgb(190,196,230)');
    alphabet(lang).forEach((k, i) => {
      const r = this.cell(i), seen = l.seen.includes(k);
      ctx.fillStyle = k === this.picked ? 'rgb(70,56,20)' : seen && inRect(this.mouse, r) ? 'rgb(34,30,56)' : 'rgb(20,16,34)';
      ctx.fillRect(r.x, r.y, r.w, r.h);
      if (!seen) return drawText(ctx, '?', r.x + r.w / 2 - 2, r.y + r.h / 2 - 3, 1, 'rgb(70,70,100)');
      const g = glyphBox(2);
      drawGlyph(ctx, lang, k, r.x + ((r.w - g.w) >> 1), r.y + 6, 2, { mark: l.marks[k] ?? '', picked: this.picked });
      if (WORD_SIGNS.includes(k)) drawText(ctx, k === 'THE' ? 'WORD' : 'WORD', r.x + 12, r.y + r.h - 10, 1, 'rgb(120,120,160)');
    });
    const gy = GRID.y + Math.ceil(alphabet(lang).length / CELL.cols) * CELL.h + 14;
    if (this.picked) {
      drawGlyph(ctx, lang, this.picked, GRID.x + 10, gy, 6, { mark: l.marks[this.picked] ?? '', picked: this.picked });
      const word = WORD_SIGNS.includes(this.picked);
      drawText(ctx, word ? 'PRESS ENTER TO MARK IT AS THE WORD' : 'PRESS THE LETTER YOU THINK IT IS.', GRID.x + 100, gy + 20, 1, 'rgb(255,240,200)');
      drawText(ctx, 'BACKSPACE CLEARS IT.', GRID.x + 100, gy + 34, 1, 'rgb(150,156,190)');
      drawText(ctx, l.marks[this.picked] ? `YOUR GUESS: ${l.marks[this.picked]}` : 'NO GUESS YET', GRID.x + 100, gy + 52, 1, 'rgb(127,224,255)');
    } else drawText(ctx, 'CLICK A SIGN, THEN PRESS ITS LETTER. LEFT AND RIGHT CHANGE LANGUAGE.', GRID.x, gy + 10, 1, 'rgb(150,156,190)');
    // the words heard
    drawText(ctx, 'WORDS YOU HAVE HEARD', WORDS.x, WORDS.y - 22, 1, 'rgb(190,196,230)');
    const words = this.wordList(state);
    if (!words.length) drawText(ctx, 'NONE YET. LISTEN, OR CHAT.', WORDS.x, WORDS.y + 8, 1, 'rgb(120,120,160)');
    words.slice(this.scroll, this.scroll + WORDS.rows).forEach(([w, e], i) => {
      const r = this.wordRow(i), taught = l.taught.includes(w);
      ctx.fillStyle = w === this.word ? 'rgb(60,50,24)' : inRect(this.mouse, r) ? 'rgb(30,26,48)' : 'rgb(18,14,30)';
      ctx.fillRect(r.x, r.y, r.w, r.h);
      const lay = layoutGlyphText(lang, w, { scale: 2, width: 330, marks: l.marks, taught: l.taught });
      paintLayout(ctx, lay, r.x + 8, r.y + 3, { picked: this.picked });
      drawText(ctx, `x${e.n}`, r.x + r.w - 40, r.y + 6, 1, 'rgb(120,120,160)');
      if (taught) drawText(ctx, 'TAUGHT', r.x + r.w - 62, r.y + 28, 1, 'rgb(255,217,107)');
    });
    if (words.length > WORDS.rows) drawText(ctx, `UP AND DOWN: SCROLL (${this.scroll + 1}-${Math.min(words.length, this.scroll + WORDS.rows)} OF ${words.length})`, WORDS.x, WORDS.y + WORDS.rows * WORDS.rowH + 6, 1, 'rgb(120,120,160)');
    if (this.word && l.words[this.word]) {
      const e = l.words[this.word], y = WORDS.y + WORDS.rows * WORDS.rowH + 20;
      drawText(ctx, e.hint || 'HEARD, BUT NOT WHERE', WORDS.x, y, 1, 'rgb(190,196,230)');
      const t = this.teachBox();
      if (l.taught.includes(this.word)) drawText(ctx, `THEY KNOW ${this.word} NOW.`, t.x, t.y + 6, 1, 'rgb(255,217,107)');
      else { drawButton(ctx, t, 'TEACH ENGLISH', true); drawText(ctx, 'WORKS ONLY IF YOUR LETTERS ARE RIGHT', t.x + t.w + 10, t.y + 8, 1, 'rgb(120,120,160)'); }
    }
  }

  drawChat(ctx, state) {
    const sp = speakers(state);
    if (!sp.length) return drawText(ctx, 'YOU HAVE NO ONE TO TALK TO YET. WIN OVER A CREATURE OR TAME A HELPER.', BOX.x + 20, BOX.y + 100, 1, 'rgb(190,196,230)');
    const who = sp.find(s => s.id === this.speaker) ?? sp[0], t = tongueOf(state), l = langState(state, who.lang);
    sp.forEach((s, i) => {
      const r = this.person(i), on = s.id === who.id;
      ctx.fillStyle = on ? 'rgb(60,50,24)' : inRect(this.mouse, r) ? 'rgb(30,26,48)' : 'rgb(18,14,30)';
      ctx.fillRect(r.x, r.y, r.w, r.h);
      drawText(ctx, s.name.slice(0, 24), r.x + 8, r.y + 6, 1, on ? 'rgb(255,240,200)' : 'rgb(190,196,230)');
      drawText(ctx, TONGUE_NAME[s.lang], r.x + 8, r.y + 20, 1, 'rgb(120,120,160)');
    });
    // the log, newest at the bottom
    ctx.fillStyle = 'rgb(14,11,26)';
    ctx.fillRect(LOG.x, LOG.y, LOG.w, LOG.h);
    drawText(ctx, `${who.name} (${TONGUE_NAME[who.lang]})`, LOG.x + 8, LOG.y + 6, 1, 'rgb(255,214,90)');
    let y = LOG.y + LOG.h - 6;
    const opts = { scale: 2, width: LOG.w - 90, marks: l.marks, taught: l.taught };
    for (const m of [...(t.chat[who.id] ?? [])].reverse()) {
      const lay = layoutGlyphText(who.lang, m.text, opts), h = lay.h + (m.hint && m.from === 'them' ? 12 : 0);
      y -= h + 4;
      if (y < LOG.y + 20) break;
      const mine = m.from === 'me';
      drawText(ctx, mine ? 'YOU' : 'THEM', LOG.x + 8, y + 22, 1, mine ? 'rgb(127,224,255)' : 'rgb(255,214,90)');
      paintLayout(ctx, lay, LOG.x + 56, y, {});
      if (m.hint && !mine) drawText(ctx, m.hint, LOG.x + 56, y + lay.h, 1, 'rgb(110,112,150)');
    }
    // what you are writing
    const top = this.keysTop();
    const draft = this.draft.join('');
    const lay = layoutGlyphText(who.lang, draft, { scale: 2, width: 330, marks: l.marks, taught: [] });
    drawText(ctx, 'YOU WRITE:', KEYS.x, top - 62, 1, 'rgb(127,224,255)');
    paintLayout(ctx, lay, KEYS.x + 80, top - 70, {});
    for (const n of ['SPACE', 'BACK', 'SEND']) drawButton(ctx, this.btn(n), n, n !== 'SEND' || this.draft.length > 0);
    const keys = alphabet(who.lang).filter(k => l.seen.includes(k));
    keys.forEach((k, i) => {
      const r = this.key(i);
      ctx.fillStyle = inRect(this.mouse, r) ? 'rgb(44,36,70)' : 'rgb(22,18,38)';
      ctx.fillRect(r.x, r.y, r.w, r.h);
      const g = glyphBox(2);
      drawGlyph(ctx, who.lang, k, r.x + ((r.w - g.w) >> 1), r.y + 2, 2, { mark: l.marks[k] ?? '' });
    });
    drawText(ctx, 'CLICK GLYPHS, OR TYPE THE LETTERS YOU HAVE MARKED. ENTER SENDS.', KEYS.x, this.keysTop() + Math.ceil(keys.length / KEYS.cols) * KEYS.h + 6, 1, 'rgb(120,120,160)');
  }

  /** The one who is with you says something, even with the book shut. */
  drawBubble(ctx, state) {
    const t = state.tongue;
    if (!t) return;
    const b = t.bubble, sp = b && speakers(state).find(s => s.id === b.speaker);
    if (b && sp && state.tick <= b.until) {
      const l = langState(state, b.lang);
      const lay = layoutGlyphText(b.lang, b.text, { scale: 2, width: 480, marks: l.marks, taught: l.taught });
      const w = Math.max(lay.w, textWidth(sp.name, 1)) + 24, h = lay.h + 30, x = Math.round((W - w) / 2), y = H - h - 30;
      ctx.fillStyle = 'rgba(8,6,16,0.9)';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = 'rgb(255,214,90)';
      ctx.fillRect(x, y, w, 2);
      drawText(ctx, sp.name, x + 12, y + 8, 1, 'rgb(255,214,90)');
      paintLayout(ctx, lay, x + 12, y + 20, {});
      drawText(ctx, 'L: BOOK', x + w - 56, y + 8, 1, 'rgb(120,120,160)');
    } else if (t.unread > 0 && state.tick % 100 < 70) drawText(ctx, 'L: SOMEONE SPOKE. OPEN THE BOOK', 14, H - 16, 1, 'rgb(255,214,90)');
  }
}

