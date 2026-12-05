// Auto play on Tesseron: the four wings, one W-shard each, carried to the Hypercube.

import { geo, wisp } from '../tesseron.js';

export function* tesseron(h) {
  const ws = h.ws, G = geo(ws.flip);
  const P = (x, y) => ({ x: G.X(x), y: G.Y(y) });
  const mine = () => ws.items.find(i => i.by === h.me.id);

  /** Along the W-scale to `to`. */
  function* slide(to) {
    for (let t = 0, still = 0; t < 600 && Math.abs((h.me.w ?? 50) - to) > 1; t++) {
      const before = h.me.w, gap = to - h.me.w;
      h.keys(0, 0, false, Math.abs(gap) > 8);
      h.send({ type: 'wslide', v: Math.sign(gap) });
      yield;
      still = Math.abs(h.me.w - before) < 0.01 ? still + 1 : 0;
      if (still > 20) { // something solid further along W: step aside
        h.send({ type: 'wslide', v: 0 });
        for (let i = 0; i < 20; i++) { h.keys(t % 2 ? 1 : -1, 0); yield; }
        still = 0;
      }
    }
    h.send({ type: 'wslide', v: 0 });
    yield* h.wait(6);
  }
  /** Straight to a point (through the gaps in the wings' walls). */
  function* line(p, run = true) {
    for (let t = 0; t < 900 && Math.hypot(p.x - h.me.x, p.y - h.me.y) > 7; t++) {
      if (run) h.step(p);
      else {
        const dx = p.x - h.me.x, dy = p.y - h.me.y;
        if (Math.abs(dx) > 3) h.keys(Math.sign(dx), 0);
        else h.keys(0, Math.sign(dy));
      }
      yield;
    }
    h.keys();
  }
  /** Stand by an item and press E until it is in your hands. */
  function* take(i) {
    for (let t = 0; t < 6 && mine() !== ws.items[i]; t++) {
      yield* line({ x: ws.items[i].x, y: ws.items[i].y + 4 });
      yield* h.use();
    }
  }
  function* putDown() {
    for (let t = 0; t < 6 && mine(); t++) yield* h.use();
  }
  /** The shard in your hands, into the Hypercube. */
  function* deliver(k) {
    yield* slide(50);
    const cube = { x: G.cube[0], y: G.cube[1] };
    for (let t = 0; t < 5 && !ws.socketed[k] && mine(); t++) {
      yield* h.walk({ x: cube.x + 105, y: cube.y }, 12);
      yield* h.use();
    }
  }
  /** A cube from where it lies onto a plate, at the W the plate wants. */
  function* press(cube, plate) {
    const [px, py, , lo, hi] = G.plates[plate];
    if (ws.pressed[plate]) return;
    const it = ws.items[cube];
    yield* slide(50);
    yield* h.walk({ x: it.x + 70, y: it.y }, 20);
    yield* slide(it.w);
    yield* take(cube);
    yield* slide((lo + hi) / 2);
    yield* h.walk({ x: px, y: py - 4 }, 8);
    yield* line({ x: px, y: py - 4 });
    yield* putDown();
  }

  if (mine()?.t === 0) yield* putDown();

  const wings = [
    function* east() {
      yield* slide(50);
      yield* h.walk(P(2340, 1200), 14);
      yield* line(P(2340, 1200));
      yield* slide(75);
      yield* line(P(2550, 1200));
      yield* slide(30);
      yield* take(3);
      yield* line(P(2550, 1200));
      yield* slide(75);
      yield* line(P(2340, 1200));
    },
    function* north() {
      yield* press(0, 0);
      yield* slide(40);
      yield* h.walk(P(1600, 760), 12);
      yield* line(P(1600, 760));
      yield* line(P(1600, 560));
      yield* take(4);
      yield* line(P(1600, 560));
      yield* line(P(1600, 760));
    },
    function* west() {
      yield* press(1, 1);
      yield* press(2, 2);
      yield* slide(60);
      yield* h.walk(P(860, 1200), 12);
      yield* line(P(860, 1200));
      yield* line(P(520, 1200));
      yield* take(5);
      yield* line(P(520, 1200));
      yield* line(P(860, 1200));
    },
    function* south() {
      const zaps = h.me.zapped ?? 0, thrown = () => (h.me.zapped ?? 0) > zaps;
      /** Will a wisp cross your path if you set off now, from here to `to`, then along W to `toW`? */
      const clear = (to, toW) => {
        const from = { x: h.me.x, y: h.me.y }, w = h.me.w;
        const walk = Math.hypot(to.x - from.x, to.y - from.y) / 3, turn = Math.abs(toW - w) / 1.2;
        for (let t = 0; t < walk + turn + 30; t += 3) {
          const k = Math.min(1, t / Math.max(1, walk));
          const x = from.x + (to.x - from.x) * k, y = from.y + (to.y - from.y) * k;
          const at = w + Math.sign(toW - w) * Math.min(Math.abs(toW - w), Math.max(0, t - walk) * 1.2);
          for (let n = 0; n < 3; n++) {
            const [wx, wy, ww] = wisp(G, n, h.state.tick + t);
            if (Math.abs(ww - at) < 13 && Math.hypot(wx - x, wy - y) < 58) return false;
          }
        }
        return true;
      };
      function* leg(to, toW) {
        for (let t = 0; t < 1500 && !thrown() && !clear(to, toW); t++) { h.keys(); yield; }
        if (thrown()) return;
        yield* line(to, false);
        if (!thrown() && Math.abs(h.me.w - toW) > 1) yield* slide(toW);
      }
      yield* slide(45);
      yield* h.walk(P(2160, 2000), 12);
      yield* line(P(2160, 2000));
      for (const [x, w] of [[2310, 45], [2500, 45], [2700, 45], [2880, 95], [2990, 95]]) {
        if (thrown()) return;
        yield* leg(P(x, 2000), w);
      }
      if (thrown()) return;
      yield* take(6);
      for (const [x, w] of [[2880, 45], [2700, 45], [2500, 45], [2310, 45], [2160, 45]]) {
        if (thrown()) return;
        yield* leg(P(x, 2000), w);
      }
    },
  ];

  for (let k = 0; k < 4; k++) {
    for (let tries = 0; !ws.socketed[k] && tries < 12; tries++) {
      if (mine() !== ws.items[3 + k]) yield* wings[k]();
      if (mine() === ws.items[3 + k]) yield* deliver(k);
    }
    if (!ws.socketed[k]) return;
  }
  yield* slide(50);
}
