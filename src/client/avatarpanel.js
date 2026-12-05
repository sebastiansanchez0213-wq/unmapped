// YOUR AVATAR: the box for choosing your name and what you wear. Plain HTML, like the lobby box, so that typing
// works with every keyboard.

import { cleanName } from '../sim/names.js';
import { OUTFITS, validOutfit } from '../sim/crew.js';
import { drawCrewMember } from './outfitart.js';
import { sfx } from './audio.js';
import { visit } from './visit.js';

const $ = id => document.getElementById(id);
const stored = key => visit.getItem(`unmapped.${key}`);

export class AvatarPanel {
  /** `changed()` is called whenever the name or outfit has been saved. */
  constructor(changed) {
    this.changed = changed;
    this.then = null; // what to do after DONE (carry on into the game)
    $('avatar-prev').addEventListener('click', () => this.turn(-1));
    $('avatar-next').addEventListener('click', () => this.turn(1));
    $('avatar-close').addEventListener('click', () => this.close(false));
    $('avatar-form').addEventListener('submit', e => {
      e.preventDefault();
      this.close(true);
    });
    // the name is cleaned as soon as you leave the box, so you see what others will see
    $('avatar-name').addEventListener('change', e => { e.target.value = cleanName(e.target.value); });
    window.addEventListener('keydown', e => {
      if (!this.isOpen) return;
      if (e.key === 'Escape') this.close(false);
      else if (e.target !== $('avatar-name') && e.key === 'ArrowLeft') this.turn(-1);
      else if (e.target !== $('avatar-name') && e.key === 'ArrowRight') this.turn(1);
    });
  }

  get name() {
    return cleanName(stored('name') || '');
  }

  get outfit() {
    const n = Number(stored('outfit'));
    return validOutfit(n) ? n : 0;
  }

  /** Has this player ever chosen? */
  get chosen() {
    return stored('avatar') === '1';
  }

  get isOpen() {
    return !$('avatar-box').hidden;
  }

  open(then = null) {
    this.then = then;
    this.pick = this.outfit;
    $('avatar-name').value = this.name;
    $('avatar-box').hidden = false;
    this.show();
    $('avatar-name').focus();
    sfx('open');
  }

  turn(by) {
    this.pick = (this.pick + by + OUTFITS.length) % OUTFITS.length;
    document.activeElement?.blur();
    this.show();
    sfx('select');
  }

  show() {
    const ctx = $('avatar-view').getContext('2d');
    ctx.clearRect(0, 0, 240, 240);
    drawCrewMember(ctx, this.pick, 120, 124, 220);
    $('avatar-outfit').textContent = `${OUTFITS[this.pick].name}  ${this.pick + 1}/${OUTFITS.length}`;
  }

  close(keep) {
    if (keep) {
      visit.setItem('unmapped.name', cleanName($('avatar-name').value));
      visit.setItem('unmapped.outfit', this.pick);
      visit.setItem('unmapped.avatar', '1');
      $('lobby-name').value = this.name; // the lobby box asks for the same name
      this.changed();
    }
    $('avatar-box').hidden = true;
    document.activeElement?.blur(); // so that keys go back to the game
    const then = this.then;
    this.then = null;
    if (keep) then?.();
    else sfx('close');
  }
}
