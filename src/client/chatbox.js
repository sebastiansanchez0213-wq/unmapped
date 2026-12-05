// The lobby chat: a CHAT button, the last few messages, and a box to type in (T opens it). Plain HTML, so
// that typing works with every keyboard. Messages are only ever put on the page as text.

const $ = id => document.getElementById(id);
const SHOWN_TICKS = 500; // a message stays up for ten seconds with the box shut

export class ChatBox {
  /** `onTyping()` is called when the box takes the keyboard. */
  constructor(onTyping) {
    this.outgoing = []; // typed, not yet sent
    this.drawn = '';
    this.active = false;
    $('chat-open').addEventListener('click', () => this.open());
    $('chat-form').addEventListener('submit', e => {
      e.preventDefault();
      const text = $('chat-text').value.trim();
      if (text) this.outgoing.push({ type: 'chat', text });
      this.close();
    });
    $('chat-text').addEventListener('keydown', e => {
      if (e.key === 'Escape') this.close();
      e.stopPropagation(); // what is typed here is not a game key
    });
    window.addEventListener('keydown', e => {
      if (!this.active || this.busy || e.ctrlKey || e.metaKey || e.altKey || e.key.toLowerCase() !== 't') return;
      if (e.target.closest?.('input')) return;
      e.preventDefault();
      this.open();
    });
    $('chat-text').addEventListener('focus', onTyping);
  }

  get typing() {
    return !$('chat-form').hidden;
  }

  open() {
    $('chat-form').hidden = false;
    $('chat-text').focus();
  }

  close() {
    $('chat-text').value = '';
    $('chat-text').blur();
    $('chat-form').hidden = true;
  }

  take() {
    return this.outgoing.splice(0);
  }

  /** Called every frame. `state` is null outside a lobby. */
  show(state) {
    if (this.active !== !!state) {
      this.active = !!state;
      $('chat').hidden = !state;
      if (!state) this.close();
    }
    if (!state) return;
    const lines = (state.chat || []).filter(m => this.typing || state.tick - m.tick < SHOWN_TICKS).slice(-6);
    const key = lines.map(m => m.n).join();
    if (key === this.drawn) return;
    this.drawn = key;
    $('chat-log').replaceChildren(...lines.map(m => {
      const line = document.createElement('div');
      const who = document.createElement('b');
      who.textContent = `${m.name}: `;
      line.append(who, m.text);
      return line;
    }));
  }
}
