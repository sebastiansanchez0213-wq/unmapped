// The creatures on screen (sim/pals.js): themselves, wild and trailing after you; the ringed ways down; and the places
// below. Square pixels only.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { roam } from './roam.js';
import * as P from '../sim/pals.js';
import { rgb } from './g.js';
import { drawCreature } from './palpics.js';
import { allOf } from './natives.js';
import { textWidth } from './pixeltext.js';

const COLOUR = { dig: [236, 226, 196], swim: [90, 180, 240], glow: [240, 150, 210], stride: [210, 150, 100], float: [190, 130, 240], smash: [160, 200, 100], reveal: [255, 200, 90], pull: [232, 198, 106], climb: [180, 230, 255], gnaw: [255, 120, 110], unlock: [110, 240, 170] };

const alien = (g, kind, x, y, clock, goingLeft = false, trailing = false, wary = false, moving = trailing) => {
  g.color(0, 0, 0, 70); g.fill(x - (trailing ? 16 : 34), y - 3, trailing ? 32 : 68, 6);
  drawCreature(g, kind, x, y, clock, { goingLeft, trailing, wary, moving });
};

const trails = new Map(); // who is being followed, and where -> where they have just been
/** Your creatures, a few steps behind you. `inside`: aboard the ship, floating after you, your tamed animals too (on
 *  the ground those walk by themselves, hover.js). Places are the ship's own aboard, the planet's outside. */
export function followers(g, state, player, cx, cy, inside = false) {
  const key = `${player.id} ${inside}`;
  // (a Lusk walking with you as crew is not drawn twice)
  const own = (state.pals?.got ?? []).filter(kind => !(kind === 'climb' && state.players[9]?.kind === 'lusk')).map(kind => ({ kind }));
  if (inside) own.push(...(state.pets ?? []).map(([, , from, which]) => ({ from, which })));
  let t = trails.get(key);
  if (!t || Math.hypot(t[0].x - player.x, t[0].y - player.y) > 300) trails.set(key, t = [{ x: player.x, y: player.y }]);
  if (Math.hypot(t[0].x - player.x, t[0].y - player.y) > 8) { t.unshift({ x: player.x, y: player.y }); if (t.length > 130) t.pop(); }
  const gap = inside ? 6 : 10;
  return own.map((one, i) => {
    const n = Math.min(t.length - 1, (i + 1) * gap), at = t[n], short = t.length <= (i + 1) * gap;
    // before you have moved far: in a line outside, in a close bunch aboard
    const x = at.x - (!short ? 0 : inside ? 46 + i % 4 * 40 : (i + 1) * 54), up = short && inside ? Math.floor(i / 4) * 34 : 0;
    const p = roam(` ${i}`, x, at.y - up, state.tick, { keep: 0, spread: inside ? 50 : 100 });
    const goingLeft = p.moving ? p.left : t[Math.max(0, n - 3)].x < at.x, bob = inside ? Math.round(Math.sin(state.tick * 0.05 + i) * 5) : 0;
    const sx = Math.round(p.x - cx), sy = Math.round(p.y - cy) + 26 + bob, clock = state.tick + i * 4;
    const draw = !one.kind ? () => allOf(one.from)[one.which]?.draw(g, sx, sy, clock, goingLeft)
      : inside ? () => drawCreature(g, one.kind, sx, sy, clock, { goingLeft, trailing: true, moving: p.moving })
        : () => alien(g, one.kind, sx, sy, clock, goingLeft, true, false, p.moving);
    return { id: `pal-${one.kind ?? i}`, y: p.y, draw };
  });
}

const label = (g, text, x, y, ink) => g.shadowed(text, Math.round(x - textWidth(text, 2) / 2), Math.round(y), 2, rgb(...ink));
function bar(g, player, cx, cy) {
  const w = player.palWork;
  if (!w || w.t <= 0) return;
  const x = Math.round(player.x - cx) - 26, y = Math.round(player.y - cy) - 60;
  g.color(16, 12, 20); g.fill(x - 2, y - 2, 56, 10);
  g.color(140, 255, 170); g.fill(x, y, Math.round(52 * w.t / w.of), 6);
}

const box = (g, colour, x, y, w, h) => { g.color(...colour); g.fill(Math.round(x), Math.round(y), w, h); };
/** One of the Bellback's three little bells. */
function bell(g, x, y, n, lit) {
  const c = lit ? [255, 250, 190] : [200, 154, 68];
  box(g, [18, 12, 22], x - 20, y - 36, 40, 38);
  box(g, c, x - 8, y - 34, 16, 8); box(g, c, x - 12, y - 26, 24, 16); box(g, c, x - 18, y - 10, 36, 8);
  box(g, [18, 12, 22], x - 4, y - 2, 8, 6);
  if (lit) for (const [dx, dy] of [[-30, -28], [24, -28], [-4, -50]]) box(g, c, x + dx, y + dy, 6, 6);
  label(g, `${n}`, x, y + 8, [255, 232, 140]);
}

/** The line from its hook to whoever has hold, how far you have got, and what to do now. */
function tugging(g, state, w, x, y, cx, cy) {
  const p = state.players[w.by];
  if (!p) return;
  const yank = w.t >= P.SLACK, hx = x + (w.left ? -44 : 44), hy = y - 92, px = Math.round(p.x - cx), py = Math.round(p.y - cy);
  const n = Math.max(1, Math.ceil(Math.hypot(px - hx, py - hy) / 8)), shake = yank ? (state.tick % 4 < 2 ? 3 : -3) : 0;
  for (let k = 0; k <= n; k++) box(g, yank ? [255, 110, 90] : [232, 198, 106], hx + (px - hx) * k / n - 3, hy + (py - hy) * k / n - 3 + (k % 2 ? shake : 0), 6, 6);
  box(g, [16, 12, 20], x - 52, y - 176, 104, 10); box(g, [140, 255, 170], x - 50, y - 174, Math.round(100 * w.n / P.TUG), 6);
  label(g, yank ? 'STOP! HOLD E' : w.t >= P.SLACK - P.BRACE ? 'GET READY...' : 'PULL AWAY!', x, y - 204, yank ? [255, 110, 90] : [255, 250, 190]);
}

function wildThing(g, state, w, cx, cy) {
  const x = Math.round(w.x - cx), y = Math.round(w.y - cy), clock = state.tick, pal = P.PALS[w.kind];
  const high = w.kind === 'stride' ? 290 : w.kind === 'pull' || w.kind === 'climb' ? 150 : 130;
  if (w.kind === 'dig' && w.s === 'under') { // the sand heaving where it is coming
    const mx = Math.round(w.mark.x - cx), my = Math.round(w.mark.y - cy), hot = w.t >= P.STRIKE - 40;
    for (let k = 0; k < 14; k++) box(g, hot ? [255, 90, 70] : [214, 190, 140], mx + ((k * 37 + clock * (hot ? 3 : 1)) % 100) - 54, my + ((k * 23) % 40) - 20 - (clock + k * 5) % 10, 8, 8);
    return;
  }
  if (w.kind === 'gnaw' && w.treat) for (const [dx, dy] of [[-10, 0], [2, -8], [8, 4]]) box(g, [255, 150, 130], w.treat.x - cx + dx, w.treat.y - cy + dy, 8, 8);
  const gait = w.kind === 'climb' && w.s === 'pace' ? P.GAITS[Math.floor(w.t / P.GAIT) % P.GAITS.length] : null;
  alien(g, w.kind, x, y, gait === 'run' ? clock * 2 : clock, !!w.left, false, w.kind === 'glow' && w.n < P.CALM, !!gait && gait !== 'stand');
  if (w.kind === 'pull' && w.s === 'tug') tugging(g, state, w, x, y, cx, cy);
  label(g, pal.name, x, y - high, COLOUR[w.kind]);
  if (Math.hypot(x - W / 2, y - H / 2) < 300) { // when you are by it: what it does, and how to win it
    const does = `IT CAN ${P.DOES[w.kind]}`;
    g.shadowed(does, Math.round(x - textWidth(does) / 2), y + 14, 1, rgb(...COLOUR[w.kind]));
    g.shadowed(pal.how, Math.round(x - textWidth(pal.how) / 2), y + 28, 1, '#fff');
  }
  if (w.kind === 'glow') { // how calm it is
    box(g, [16, 12, 20], x - 42, y - high + 22, 84, 10); box(g, [140, 255, 170], x - 40, y - high + 24, Math.round(80 * w.n / P.CALM), 6);
  } else if (w.kind === 'reveal') { // its eyes: open, or shut
    const open = w.t < P.WATCH;
    for (const dx of [-22, 8]) { box(g, [16, 12, 20], x + dx - 2, y - high + 20, 18, open ? 18 : 8); box(g, open ? [255, 250, 240] : [150, 90, 100], x + dx, y - high + 22, 14, open ? 14 : 4); if (open) box(g, [154, 32, 64], x + dx + 4, y - high + 26, 6, 6); }
  } else if (gait) { // what it is doing, and how well you are keeping step
    label(g, { walk: 'WALK', run: 'RUN! (SHIFT)', stand: 'STAND STILL' }[gait], x, y - high - 22, [255, 250, 190]);
    box(g, [16, 12, 20], x - 52, y - high + 22, 104, 10); box(g, [140, 255, 170], x - 50, y - high + 24, Math.round(100 * w.n / P.PACE), 6);
  } else if (w.kind === 'gnaw' && w.s === 'lead') label(g, w.treat ? 'SNIFF...' : 'E: DROP A TREAT', x, y - high + 20, [255, 232, 140]);
  else if (w.kind === 'unlock') {
    label(g, `CLICK IT  ${w.n}/${P.CLICKS}`, x, y - high + 20, [255, 255, 255]);
    for (const [dx, dy] of [[-56, -92], [44, -92], [-56, 8], [44, 8]]) box(g, COLOUR.unlock, x + dx, y + dy, 12, 4);
  } else if (w.kind === 'dig' || w.kind === 'stride') label(g, `${w.n}/${w.kind === 'dig' ? 3 : 2}`, x, y - high + 20, [255, 255, 255]);
}

/** On the planet: the wild ones, and the ways down. */
export function palStanding(g, state, cx, cy) {
  const things = [];
  for (const w of P.wildsOn(state)) {
    things.push({ id: `wild-${w.kind}`, y: w.y, draw: () => wildThing(g, state, w, cx, cy) });
    if (w.kind !== 'smash') continue;
    P.bellsOf(state).forEach((b, i) => things.push({ id: `bell-${i}`, y: b.y, draw: () => {
      const playing = w.s === 'play' && P.TUNE[Math.floor(w.t / P.NOTE)] === i && w.t % P.NOTE < P.NOTE * 0.7;
      bell(g, Math.round(b.x - cx), Math.round(b.y - cy), i + 1, playing || (w.rung?.i === i && state.tick - w.rung.at < 18));
    } }));
  }
  for (const door of P.doorsOn(state)) things.push({ id: `door-${door.id}`, y: door.y - 40, draw: () => {
    const d = P.DEPTHS[door.id], x = Math.round(door.x - cx), y = Math.round(door.y - cy);
    g.color(14, 10, 18); g.fill(x - 34, y - 20, 68, 40); g.fill(x - 24, y - 28, 48, 56);
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * Math.PI * 2, kind = d.needs[k % d.needs.length];
      g.color(...COLOUR[kind]); g.fill(x + Math.round(Math.cos(a) * 40) - 4, y + Math.round(Math.sin(a) * 30) - 4, 8, 8);
    }
    label(g, d.name, x, y - 60, [255, 255, 255]);
    label(g, d.needs.map(k => P.PALS[k].can).join(' + '), x, y + 40, COLOUR[d.needs[0]]);
  } });
  return things;
}

/** Down below: everything on the screen. `drawYou(player, x, y)` draws a crew member. */
export function drawDepth(g, state, me, cx, cy, drawYou) {
  const id = me.deep.id, m = P.mapOf(id), C = P.CELL, clock = state.tick, d = P.DEPTHS[id];
  const done = state.pals.done[id] ?? [];
  const earth = COLOUR[d.needs[0]].map(v => Math.round(v * 0.28));
  g.color(10, 8, 14); g.fill(0, 0, W, H);
  for (let y = Math.floor(cy / C); y <= (cy + H) / C; y++) {
    for (let x = Math.floor(cx / C); x <= (cx + W) / C; x++) {
      const c = P.cellAt(state, id, (x + 0.5) * C, (y + 0.5) * C), sx = x * C - cx, sy = y * C - cy;
      g.color(...(c === '#' || c === 'h' ? [28, 24, 36] : c === '~' ? [30, 84, 140] : c === 's' ? [128, 88, 54] : c === 'r' ? [96, 90, 88] : earth));
      g.fill(sx, sy, C, C);
      if (c === '#' && P.cellAt(state, id, (x + 0.5) * C, (y + 1.5) * C) !== '#') { // the face of the rock, over open ground
        g.color(60, 52, 72); g.fill(sx, sy + C - 22, C, 18);
        g.color(14, 10, 18); g.fill(sx, sy + C - 4, C, 4); g.fill(sx + (x * 29 % 5) * 16 + 12, sy + C - 22, 4, 18);
      }
      if (c === 'o' || c === 'g') { // a pit, or a gap with nothing under it
        g.color(...(c === 'o' ? [20, 12, 10] : [36, 14, 62])); g.fill(sx + 10, sy + 10, C - 20, C - 20);
        g.color(...(c === 'o' ? [6, 4, 4] : [12, 6, 30])); g.fill(sx + 22, sy + 26, C - 44, C - 48);
        if (c === 'g') for (let k = 0; k < 5; k++) { g.color(220, 190, 255); g.fill(sx + 16 + (x * 31 + k * 29) % 60, sy + 16 + (y * 17 + k * 23 + Math.floor(clock / 10)) % 60, 4, 4); }
        continue;
      }
      if (c === 'p') { g.color(30, 24, 22); for (let k = 0; k < 4; k++) g.fill(sx + 10 + k * 22, sy, 10, C); g.color(176, 144, 74); for (let k = 0; k < 4; k++) g.fill(sx + 12 + k * 22, sy, 6, C); g.fill(sx, sy + 22, C, 8); g.fill(sx, sy + C - 30, C, 8); continue; }
      if (c === 'c') { for (let k = 0; k < 5; k++) { g.color(150, 40, 50); g.fill(sx + 6 + k * 19, sy, 8, C); g.color(220, 110, 100); g.fill(sx, sy + 6 + k * 19, C, 6); } continue; }
      if (c === 'k') { g.color(20, 30, 28); g.fill(sx, sy, C, C); g.color(60, 110, 96); g.fill(sx + 8, sy + 8, C - 16, C - 16); g.color(...COLOUR.unlock); g.fill(sx + C / 2 - 10, sy + 30, 20, 20); g.fill(sx + C / 2 - 4, sy + 50, 8, 18); continue; }
      if (c === 'l') { g.color(150, 140, 160); g.fill(sx, sy + 20, C, 12); g.color(104, 96, 118); g.fill(sx, sy + 32, C, C - 44); g.color(40, 34, 52); g.fill(sx, sy + C - 12, C, 12); continue; }
      if (c === 'r') { g.color(36, 32, 32); for (let k = 0; k < 7; k++) { g.fill(sx + 20 + k * 8, sy + 14 + (k % 2) * 10 + k * 6, 10, 5); g.fill(sx + 66 - k * 7, sy + 40 + k * 5, 8, 5); } }
      if (c === 'h') { // looks like rock; now and then it catches the light
        const near = Math.hypot((x + 0.5) * C - me.x, (y + 0.5) * C - me.y) < 240;
        if (near) for (let k = 0; k < 3; k++) if ((Math.floor(clock / 12) + k * 3 + x + y) % 7 === 0) { g.color(255, 214, 110); g.fill(sx + 18 + k * 26, sy + 20 + k * 20, 6, 6); }
        continue;
      }
      for (let k = 0; k < 9; k++) {
        const u = (x * 37 + y * 91 + k * 53) % 11, v = (x * 71 + y * 29 + k * 17) % 11;
        g.color(...(c === '~' ? [120, 190, 240, 90] : c === 's' ? [90, 60, 36] : [255, 255, 255, c === '#' ? 18 : 12]));
        g.fill(sx + u * 8 + (c === '~' ? Math.round(Math.sin(clock * 0.05 + k) * 3) * 3 : 0), sy + v * 8, c === '~' ? 18 : 8, c === '~' ? 4 : 8);
      }
    }
  }
  const at = p => [Math.round(p.x - cx), Math.round(p.y - cy)];
  { // the way out
    const [x, y] = at(m.start);
    g.color(255, 240, 190, 90); g.fill(x - 30, y - 40, 60, 70);
    for (let k = 0; k < 4; k++) { g.color(150, 110, 70); g.fill(x - 16, y - 34 + k * 18, 32, 6); }
    label(g, 'E: CLIMB OUT', x, y + 36, [255, 240, 190]);
  }
  m.jobs.forEach((job, i) => {
    const [x, y] = at(job), over = done.includes(i), col = COLOUR[job.kind];
    if (job.kind === 'dig') {
      g.color(...(over ? [40, 28, 20] : [150, 104, 62])); g.fill(x - 26, y - 4, 52, 18); g.fill(x - 16, y - 14, 32, 10);
    } else if (job.kind === 'swim') {
      g.color(...(over ? [60, 90, 120] : [240, 250, 255])); g.fill(x - 8, y - 8, 16, 16);
      for (let k = 0; k < 3 && !over; k++) g.fill(x - 14 + k * 12, y - 18 - ((clock + k * 20) % 40), 5, 5);
    } else if (job.kind === 'glow') {
      g.color(80, 70, 90); g.fill(x - 8, y - 6, 16, 26);
      g.color(...(over ? col : [60, 56, 70])); g.fill(x - 12, y - 26, 24, 22);
    } else if (job.kind === 'smash') { // a boulder, then rubble
      g.color(110, 104, 100);
      if (over) for (let k = 0; k < 6; k++) g.fill(x - 30 + k * 11, y + 4 + (k % 2) * 6, 8, 7);
      else { g.fill(x - 24, y - 26, 48, 44); g.fill(x - 30, y - 12, 60, 26); g.color(36, 32, 32); g.fill(x - 4, y - 22, 5, 18); g.fill(x - 14, y - 6, 16, 5); g.fill(x + 2, y - 4, 5, 16); }
    } else if (job.kind === 'climb') { // a ladder up to a ledge, a flag on it once you have been
      g.color(150, 110, 70); g.fill(x - 14, y - 40, 5, 56); g.fill(x + 9, y - 40, 5, 56);
      for (let k = 0; k < 4; k++) g.fill(x - 14, y - 32 + k * 14, 28, 5);
      g.color(...(over ? col : [96, 86, 110])); g.fill(x - 4, y - 62, 4, 22); g.fill(x, y - 62, 18, 12);
    } else if (job.kind === 'gnaw') { // a knot of cords, then loose ends
      g.color(190, 60, 66);
      if (over) for (let k = 0; k < 5; k++) g.fill(x - 28 + k * 12, y + 4 + (k % 2) * 8, 14, 5);
      else { g.fill(x - 30, y - 6, 60, 10); g.fill(x - 6, y - 30, 12, 52); g.color(230, 120, 110); g.fill(x - 16, y - 16, 32, 30); }
    } else if (job.kind === 'unlock') { // a lock panel
      g.color(40, 60, 56); g.fill(x - 20, y - 34, 40, 48);
      g.color(...(over ? col : [255, 100, 90])); g.fill(x - 8, y - 24, 16, 12); g.fill(x - 3, y - 12, 6, 16);
    } else if (job.kind === 'pull') { // a lever, thrown one way or the other
      g.color(90, 84, 96); g.fill(x - 22, y - 2, 44, 18);
      for (let k = 0; k < 5; k++) { g.color(150, 110, 70); g.fill(x - 4 + (over ? 1 : -1) * k * 5, y - 8 - k * 6, 8, 8); }
      g.color(...(over ? [140, 255, 170] : col)); g.fill(x - 8 + (over ? 25 : -25), y - 42, 16, 14);
    } else { // a marker on a far stand: stride and float to it, or reveal what is written there
      g.color(60, 50, 70); g.fill(x - 22, y - 2, 44, 16);
      g.color(...(over ? col : [96, 86, 110])); g.fill(x - 4, y - 30, 8, 30); g.fill(x - 16, y - 30, 32, 12);
    }
    if (!over) label(g, `HOLD E: ${P.PALS[job.kind].can}`, x, y + 22, col);
  });
  { // the chest
    const [x, y] = at(m.find), taken = state.pals.found.includes(id), open = done.length === m.jobs.length;
    g.color(100, 66, 30); g.fill(x - 24, y - 18, 48, 36);
    g.color(255, 204, 64); g.fill(x - 24, y - 4, 48, 6); g.fill(x - 4, y - 8, 8, 16);
    if (taken) { g.color(20, 14, 10); g.fill(x - 20, y - 16, 40, 12); }
    else label(g, open ? 'E: OPEN' : 'LOCKED', x, y - 40, open ? [140, 255, 170] : [255, 150, 130]);
  }
  for (const f of followers(g, state, me, cx, cy)) f.draw();
  for (const p of Object.values(state.players)) if (p.area === 'planet' && p.deep?.id === id) drawYou(p, ...at(p));
  if (d.needs.includes('glow')) { // the dark, held back by the Vesper and by every lamp you have lit
    const lights = [{ x: me.x, y: me.y, r: 190 }, { ...m.start, r: 110 }, ...m.jobs.filter((j, i) => j.kind === 'glow').map(j => ({ ...j, r: done.includes(m.jobs.findIndex(o => o.x === j.x && o.y === j.y)) ? 240 : 46 }))];
    const S = 16, dark = [rgb(2, 2, 8, 150), rgb(2, 2, 8, 246)];
    for (let y = 0; y < H; y += S) {
      for (let x = 0; x < W; x += S) {
        let near = 9;
        for (const l of lights) near = Math.min(near, Math.max(Math.abs(x + cx + S / 2 - l.x), Math.abs(y + cy + S / 2 - l.y)) / l.r); // square light
        if (near < 0.75) continue;
        g.color(dark[near < 1 ? 0 : 1]); g.fill(x, y, S, S);
      }
    }
  }
  bar(g, me, cx, cy);
  g.shadowed(`${d.name}    JOBS ${done.length}/${m.jobs.length}`, 14, 12, 2, rgb(255, 236, 170));
}

export { bar as palBar };
