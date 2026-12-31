// Keyboard and mouse, collected between ticks. Mouse positions are in game pixels (960 x 640).

import { VIEW_W, VIEW_H } from '../sim/space.js';
import { namesFor } from './binds.js';

const NO_SCROLL = new Set(['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab', 'f5']);

export class Input {
  constructor(canvas) {
    this.held = new Set();
    this.pressed = new Set(); // went down since the last tick
    this.mouse = { x: 0, y: 0, down: false, inside: false };
    this.downs = []; // mouse presses since the last tick
    this.clicks = []; // press + release since the last tick

    const at = e => {
      const box = canvas.getBoundingClientRect();
      return {
        x: (e.clientX - box.left) * VIEW_W / box.width,
        y: (e.clientY - box.top) * VIEW_H / box.height,
      };
    };

    window.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target.closest?.('input, button')) return; // typing a lobby code, or pressing a page button
      const key = e.key.toLowerCase();
      if (NO_SCROLL.has(key)) e.preventDefault();
      for (const name of namesFor(key)) {
        if (!e.repeat) this.pressed.add(name);
        this.held.add(name);
      }
    });
    window.addEventListener('keyup', e => { for (const name of namesFor(e.key.toLowerCase())) this.held.delete(name); });
    window.addEventListener('blur', () => {
      this.held.clear();
      this.mouse.down = false;
    });

    canvas.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      Object.assign(this.mouse, at(e), { down: true, inside: true });
      this.downs.push(at(e));
    });
    canvas.addEventListener('pointermove', e => Object.assign(this.mouse, at(e), { inside: true }));
    canvas.addEventListener('pointerup', e => {
      if (e.button !== 0 || !this.mouse.down) return;
      Object.assign(this.mouse, at(e), { down: false });
      this.clicks.push(at(e));
    });
    canvas.addEventListener('pointercancel', () => { this.mouse.down = false; });
  }

  /** Call once at the end of every tick. */
  endTick() {
    this.pressed.clear();
    this.downs.length = 0;
    this.clicks.length = 0;
  }
}
