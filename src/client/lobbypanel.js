// The "Multiplayer" button and the box for creating, joining and leaving a lobby.
// Plain HTML, so that typing a code works with every keyboard.

import { cleanName } from '../sim/names.js';
import { visit } from './visit.js';

const $ = id => document.getElementById(id);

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
    $('lobby-copy').addEventListener('click', async () => {
      const button = $('lobby-copy');
      const copied = await copyText($('lobby-shown').textContent);
      button.textContent = copied ? 'COPIED!' : 'COULD NOT COPY';
      button.blur(); // so that keys go back to the game
      clearTimeout(this.copyTimer);
      this.copyTimer = setTimeout(() => { button.textContent = 'COPY CODE'; }, 1500);
    });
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
