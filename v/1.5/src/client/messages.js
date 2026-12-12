// Speech boxes only this player sees. They sit over whichever screen is showing.

import { drawDialogue, dialogueOver } from './widgets.js';

export class Messages {
  constructor() {
    this.queue = [];
    this.typed = 0;
  }

  get open() {
    return this.queue.length > 0;
  }

  say(...texts) {
    if (!this.open) this.typed = 0;
    this.queue.push(...texts);
  }

  /** Called when the simulation reports something. */
  notify(event) {
    if (event.type === 'landed') {
      this.say(`${event.planet.toUpperCase()} IS NOT IN THE BROWSER VERSION YET. THE ROCKET WAITS BESIDE IT.`);
    } else if (event.type === 'rescue') {
      this.say('EMERGENCY RESCUE: THE SHIP WAS TOWED BACK TO THE STARTING BEACON.', 'Your systems are stable, but the supplies are gone.');
    }
  }

  update(input) {
    this.typed++;
    if (this.open && (input.clicks.length > 0 || input.pressed.has('enter') || input.pressed.has(' ') || dialogueOver(this.queue[0], this.typed, 1))) {
      this.queue.shift();
      this.typed = 0;
    }
  }

  draw(ctx) {
    if (this.open) drawDialogue(ctx, this.queue[0], this.typed);
  }
}
