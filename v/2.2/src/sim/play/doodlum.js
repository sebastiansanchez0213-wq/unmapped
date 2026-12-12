// DOODLUM: the Muse's pencil, the dotted heart, the star's dots, a bucket bridge over the ink, the blue well,
// five doodles in colour, the Great Blank, the two stray tools, and a walk over all eight pages. Strokes are drawn
// a piece at a time, from beside the picture (paint on dry land is a wall).

import { MW, MH, Y, SPOT, HEART, DOTS, TOOL_SPOT, PAGE, riverAt, pageOf, coloured, BLANK_W, BLANK_H } from '../doodlum.js';

function* stroke(h, tool, colour, from, to) {
  h.send({ type: 'draw', tool, colour, x0: from.x, y0: from.y, x1: to.x, y1: to.y });
  yield* h.wait(5);
}

export function* doodlum(h) {
  const ws = h.ws, at = ([x, y], dx = 0, dy = 0) => ({ x: x + dx, y: Y(ws, y) + dy });
  for (let tries = 0; !ws.talked && tries < 6; tries++) yield* h.go(at(SPOT.muse, 40, 20), 30);
  // red: round the heart
  for (let tries = 0; !ws.red && tries < 4; tries++) {
    yield* h.walk(at(SPOT.heart, 0, 230), 40);
    for (let k = 0; k < HEART.length && !ws.red; k++) {
      const [a, b] = HEART[k], [c, d] = HEART[(k + 1) % HEART.length];
      yield* stroke(h, 0, 0, at(SPOT.heart, a, b), at(SPOT.heart, c, d));
    }
  }
  // yellow: one to eight, and back to one
  for (let tries = 0; !ws.yellow && tries < 4; tries++) {
    yield* h.walk(at(SPOT.star, 0, 230), 40);
    for (let k = 0; k < 9 && !ws.yellow; k++) {
      const [a, b] = DOTS[(k + 7) % 8], [c, d] = DOTS[k % 8];
      yield* stroke(h, 0, 0, k === 0 ? at(SPOT.star, c, d) : at(SPOT.star, a, b), at(SPOT.star, c, d));
    }
  }
  for (const k of [2, 4]) for (let tries = 0; !ws.tools[k] && tries < 4; tries++) yield* h.go(at(TOOL_SPOT[k]), 30);
  // over the ink: pour the bucket across it until the far side can be walked to
  for (let tries = 0; !ws.blue && tries < 6; tries++) {
    const x = SPOT.blue[0] + (tries % 2 ? -1 : 1) * tries * 60;
    yield* h.walk({ x, y: Y(ws, riverAt(x) + 110) }, 40);
    for (let dy = 40; dy >= -40; dy -= 20) {
      const p = { x, y: Y(ws, riverAt(x) + dy) };
      yield* stroke(h, 3, 1, p, p);
    }
    yield* h.go(at(SPOT.blue, 0, 36), 30);
  }
  // five doodles in colour
  for (let tries = 0; coloured(ws) < 5 && tries < 30; tries++) {
    const d = h.closest(ws.doodles.filter(g => !g.col));
    yield* h.walk(() => ({ x: d.x, y: d.y + 120 }), 100, () => d.col);
    yield* stroke(h, 0, 1, { x: d.x - 14, y: d.y - 16 }, { x: d.x + 14, y: d.y - 16 });
  }
  // the Great Blank, in bands of three colours
  for (let tries = 0; !ws.bloomed && ws.tools[1] && tries < 3; tries++) {
    const [bx, by] = [SPOT.blank[0], Y(ws, SPOT.blank[1])];
    yield* h.walk({ x: bx, y: by + BLANK_H / 2 + 70 }, 50);
    const colours = [1, 2, 3].filter(c => [ws.red, ws.yellow, ws.blue][c - 1]);
    for (let row = 0, y = by - BLANK_H / 2 + 10; y < by + BLANK_H / 2; y += 26, row++) {
      yield* stroke(h, 1, colours[row % colours.length], { x: bx - BLANK_W / 2 + 12, y }, { x: bx + BLANK_W / 2 - 12, y });
    }
    yield* h.wait(60);
  }
  // every page
  for (let page = 0; page < PAGE.length; page++) {
    if (ws.pages[page]) continue;
    const spots = [], solid = h.blocked();
    for (let y = 200; y < MH; y += 200) {
      for (let x = 200; x < MW; x += 200) if (pageOf(x, Y(ws, y)) === page && !solid(x, y)) spots.push({ x, y });
    }
    spots.sort((a, b) => Math.hypot(a.x - h.me.x, a.y - h.me.y) - Math.hypot(b.x - h.me.x, b.y - h.me.y));
    for (let i = 0; i < spots.length && !ws.pages[page]; i += Math.max(1, Math.floor(spots.length / 5))) {
      yield* h.walk(spots[i], 60, () => ws.pages[page]);
    }
  }
}