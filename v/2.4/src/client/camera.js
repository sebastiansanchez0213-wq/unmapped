// The camera keeps the ship in the middle of the screen.

import { VIEW_W, VIEW_H } from '../sim/space.js';

export class Camera {
  constructor() {
    this.x = 0;
    this.y = 0;
  }

  follow(ship) {
    this.x = ship.x;
    this.y = ship.y;
  }

  toScreen(x, y) {
    return { x: x - this.x + VIEW_W / 2, y: y - this.y + VIEW_H / 2 };
  }
}
