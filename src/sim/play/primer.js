// PRIMER: Pip's twelve lessons, each done the way you would do it.

import { STATION, WALK, ROCKET, TOOLS, NOTE, SPRINT, DETECT, PICK, BAG, ANALYSE, CRATE, DANGER, TELEPORT, DONE,
  FLAG, CUBE, CRATE_AT, RING, YARD_X0, GATE_X, BOT_X, CUBE_ITEM, isTool } from '../primer.js';

export function* primer(h) {
  const p = () => h.state.primer;
  for (let tries = 0; p().step < DONE && tries < 80; tries++) {
    const step = p().step, done = () => p().step > step;
    if (step === WALK) yield* h.walk(() => ({ x: p().tutor.x, y: p().tutor.y + 30 }), 70, done);
    else if (step === ROCKET) h.send({ type: 'console' });
    else if (step === TOOLS) {
      for (let i = p().cargo.length - 1; i >= 0; i--) {
        if (isTool(p().cargo[i])) h.send({ type: 'takeOut', i });
        yield* h.wait(20);
      }
      h.send({ type: 'cargoClosed' });
    } else if (step === NOTE) {
      h.send({ type: 'note', shown: false });
      yield* h.wait(40);
      h.send({ type: 'note', shown: true });
    } else if (step === SPRINT) {
      yield* h.walk({ x: STATION[ROCKET][0], y: FLAG.y }, 40, done);
      yield* h.walk(FLAG, 40, done);
      if (!done()) yield* h.walk({ x: FLAG.x - 260, y: FLAG.y }, 30, done);
    } else if (step === DETECT) h.send({ type: 'detector' });
    else if (step === PICK) yield* h.go(CUBE, 40);
    else if (step === BAG) {
      h.send({ type: 'bag', open: true });
      yield* h.wait(60);
      h.send({ type: 'bag', open: false });
    } else if (step === ANALYSE) h.send({ type: 'analyze', i: p().bag.indexOf(CUBE_ITEM) });
    else if (step === CRATE) {
      yield* h.walk({ x: CRATE_AT.x, y: CRATE_AT.y + 30 }, 20, done);
      yield* h.hold(done, 200);
    } else if (step === DANGER) {
      // wait short of the sparkbot until it has just gone by, then run for the gate
      yield* h.walk({ x: YARD_X0 + 80, y: 700 }, 20, done);
      for (let t = 0; t < 2000; t++) {
        const bot = p().bot, gap = bot.y - h.me.y;
        if (Math.abs(gap) > 110 && Math.sign(bot.v) === Math.sign(gap) && Math.abs(h.me.x - BOT_X) > 90) break;
        yield* h.wait(1);
      }
      for (let t = 0; t < 400 && !done() && h.me.x < GATE_X + 30; t++) {
        h.keys(1, 0, false, !h.me.winded);
        yield;
        if (h.me.zapped > 0) break;
      }
    } else if (step === TELEPORT) yield* h.go(RING, 40);
    yield* h.wait(30);
  }
}