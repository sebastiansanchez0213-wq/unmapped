// The "Multiplayer" button and the box for creating, joining and leaving a lobby.
// Plain HTML, so that typing a code works with every keyboard.

import { cleanName } from '../sim/names.js';
import { visit } from './visit.js';

const $ = id => document.getElementById(id);

/** The link that brings a friend to this lobby: this page, with the code filled in for them. */
const linkTo = code => `${location.origin}${location.pathname}?join=${code}`;

/** Puts text on the clipboard. The old way is for pages opened by a plain http address on a home network. */
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const box = document.createElement('textarea');
    box.value = text;
    document.body.append(box);
    box.select();
    const done = document.execCommand('copy');
    box.remove();
    return done;
  }
}

/**
 * Copies the lobby's 'code' or its 'link' and returns what to say about it. A page opened at "localhost" has a link
 * that only works on this computer, and says so.
 */
export async function copyLobby(what, code) {
  if (what === 'link' && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) return 'OPEN YOUR SHARED LINK FIRST';
  return await copyText(what === 'link' ? linkTo(code) : code) ? 'COPIED!' : 'COULD NOT COPY';
}

export class LobbyPanel {
  /** `actions` has create(fresh), join(code) and leave(); the first two may throw with a message. */
  constructor(actions) {
    this.actions = actions;
    this.busy = false;

    $('lobby-open').addEventListener('click', () => this.show(!this.isOpen));
    $('lobby-close').addEventListener('click', () => this.show(false));
    $('lobby-create').addEventListener('click', () => this.attempt(() => actions.create(false)));
    $('lobby-new').addEventListener('click', () => this.attempt(() => actions.create(true)));
    $('lobby-leave').addEventListener('click', () => {
      actions.leave();
      this.message('You left the lobby.');
    });
    for (const [id, what, label] of [['lobby-copy', 'code', 'COPY CODE'], ['lobby-link', 'link', 'COPY LINK']]) {
      const button = $(id);
      let timer;
      button.addEventListener('click', async () => {
        button.textContent = await copyLobby(what, $('lobby-shown').textContent);
        button.blur(); // so that keys go back to the game
        clearTimeout(timer);
        timer = setTimeout(() => { button.textContent = label; }, 2500);
      });
    }
    $('lobby-join').addEventListener('submit', e => {
      e.preventDefault();
      const code = $('lobby-code').value.trim();
      if (!/^\d{6}$/.test(code)) {
        this.message('A lobby code is 6 digits.');
        return;
      }
      this.attempt(() => actions.join(code));
    });
    $('lobby-code').addEventListener('input', e => {
      e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6);
    });
    // the name is cleaned as soon as you leave the box, so you see what others will see
    $('lobby-name').value = cleanName(visit.getItem('unmapped.name') || '');
    $('lobby-name').addEventListener('change', e => {
      e.target.value = cleanName(e.target.value);
      visit.setItem('unmapped.name', e.target.value);
    });
    const asked = new URLSearchParams(location.search).get('join'); // somebody's link: the code is already in
    if (/^\d{6}$/.test(asked ?? '')) {
      $('lobby-code').value = asked;
      this.show(true);
      this.message('Press JOIN to join your friends.');
    }
    window.addEventListener('keydown', e => {
      if (this.isOpen && e.key === 'Escape') this.show(false);
    });
  }

  get name() {
    return cleanName($('lobby-name').value);
  }

  get isOpen() {
    return !$('lobby-box').hidden;
  }

  show(open) {
    $('lobby-box').hidden = !open;
    if (!open) document.activeElement?.blur(); // so that keys go back to the ship
  }

  message(text) {
    $('lobby-message').textContent = text;
  }

  async attempt(action) {
    if (this.busy) return;
    this.busy = true;
    this.message('Connecting...');
    try {
      await action();
      this.message('');
    } catch (error) {
      this.message(error.message);
    }
    this.busy = false;
  }

  /** Show the lobby we are in, or null for single player. */
  setLobby(lobby) {
    $('lobby-out').hidden = !!lobby;
    $('lobby-in').hidden = !lobby;
    if (!lobby) {
      $('lobby-open').textContent = 'MULTIPLAYER';
      return;
    }
    const players = lobby.players === 1 ? '1 player' : `${lobby.players} players`;
    $('lobby-open').textContent = `LOBBY ${lobby.code} - ${players}`;
    $('lobby-shown').textContent = lobby.code;
    $('lobby-count').textContent = `${players}. ${lobby.isHost
      ? 'You are the host: if you leave, the lobby closes.'
      : 'You are aboard the host\'s ship.'}`;
  }
}
