// The title screen's buttons, each a plain little thing hung in space: a lamp module, a satellite, a crate, a radio relay. They
// sway, so that you see their sides; pointed at, they swing round further and light up.

import { drawText, textWidth } from './pixeltext.js';
import { view, ball, box, rod, tones } from './model3d.js';

const D = 4;
/** Where each one floats (they are not in a row, and are not meant to be). */
export const SPOTS = { PLAY: [92, 478, 272, 96], SETTINGS: [420, 532, 240, 72], TUTORIAL: [576, 432, 216, 84], UPDATES: [722, 530, 176, 84], 'TEST MODE': [56, 410, 150, 44] };

const rnd = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const T = Object.fromEntries(Object.entries({ hull: '#d9672c', hullLit: '#f4844a', seam: '#a8481f', cream: '#e8dcc0', shade: '#bfae8c', iron: '#6c7288', rib: '#50566c', glass: '#6fe3ff', shine: '#d8f8ff',
  sat: '#5d68ac', satLit: '#7c8ad8', satSeam: '#444c86', panel: '#2b4a9a', panelLit: '#3f66c4', glint: '#5f86d8', cell: '#162458', foil: '#c89a3c', foilLit: '#eccb6a', red: '#ff6a4e', out: '#5a2c34', on: '#8aff9a',
  wood: '#8a7040', woodLit: '#ac9056', grain: '#766036', plank: '#55431f', teal: '#25929e', tealLit: '#3fc0c8', tealSeam: '#176470', dark: '#141020', gold: '#c9a024', plate: '#3c341c', plateLit: '#6a5a2c' }).map(([n, v]) => [n, tones(v)]));

/** The same part, painted dot by dot by f(x, y, z). */
const tex = (part, f) => Object.assign(part, { skin: (x, y, z) => [f(x, y, z)] });
const near = (v, w, r = 0.6) => Math.abs(v - w) < r;
const speck = (x, y, often = 0.9) => rnd(Math.floor(x), Math.floor(y)) > often;
const every = (v, n, w = 1) => (((v % n) + n) % n) < w;

/** Each: [width, height in dots, how its parts are made, where the word goes (dots from the middle) and how big]. */
const THINGS = {
  PLAY: [76, 44, (over, beat) => {
    const hull = over ? T.hullLit : T.hull;
    const p = [tex(box(0, 0, 0, 22, 10, 8, hull, 'body'), (x, y) => {
      const port = Math.hypot(Math.abs(x) - 17.5, y);
      if (port < 2.4) return y > 0.6 && Math.abs(x) < 17.5 ? T.shine : T.glass;
      if (port < 3.8) return T.iron;
      if (near(Math.abs(y), 8.4, 0.8) && (near(Math.abs(x), 12.5, 0.8) || near(Math.abs(x), 20.4, 0.8))) return T.cream; // rivets
      if (near(Math.abs(x), 14, 0.6) || near(y, 6.2, 0.6)) return T.seam; // where the plates meet
      if (y < -6) return every(x + y, 6, 3) ? T.cream : T.seam; // a striped skirt
      return speck(x, y) ? T.seam : hull;
    }), tex(box(0, 11, 0, 17, 1, 6, T.cream, 'lid'), x => (every(x, 4) ? T.rib : T.cream))];
    for (const s of [-1, 1]) {
      p.push(tex(box(s * 24.5, 0, 0, 2.5, 7, 6, T.iron, `cap${s}`), (x, y) => (near(Math.abs(y), 5, 0.7) && near(Math.abs(x), 24.5, 0.7) ? T.cream : every(y, 4) ? T.rib : T.iron)));
      p.push(tex(box(s * 28.5, 0, 0, 1.5, 4, 3.5, T.cream, `end${s}`), (x, y) => (Math.abs(y) < 1.8 ? T.dark : T.shade)));
    }
    p.push(...rod([-12, 12, 0], [-15, 17, 0], 0.9, 0.9, T.iron, 'aerial'), ball(-15, 17, 0, 1.9, 1.9, 1.9, T.cream, 'tip'), ball(13, 12.6, 2, 2, 2, 2, beat % 2 || over ? T.on : T.out, 'lamp'));
    return p;
  }, [0, 2], 4],
  SETTINGS: [80, 38, (over, beat) => {
    const body = over ? T.satLit : T.sat, panel = over ? T.panelLit : T.panel;
    const p = [tex(box(0, 0, 0, 20, 8, 7, body, 'body'), (x, y) => {
      if (y < -5) return speck(x * 1.3, y * 2, 0.6) ? T.foilLit : T.foil; // gold foil round its belly
      if (near(Math.abs(y), 6, 0.7) && near(Math.abs(x), 18.2, 0.7)) return T.cream;
      if (near(y, 5, 0.6) || near(y, -4.4, 0.6) || near(Math.abs(x), 16.5, 0.5)) return T.satSeam;
      return speck(x, y) ? T.satSeam : body;
    }), tex(box(0, 8.6, 0, 15, 1, 5, T.iron, 'lid'), x => (every(x, 5) ? T.dark : T.iron))];
    for (const s of [-1, 1]) {
      p.push(box(s * 22, 0, 0, 3, 1, 1, T.iron, 'arm'));
      for (let i = 0; i < 3; i++) for (const y of [-4, 4]) {
        const lit = (i + (y > 0) + beat) % 9 === 0;
        p.push(tex(box(s * (26.5 + i * 3.6), y, 0, 1.5, 3.4, 1, panel, `panel${s}${i}${y}`), (x, v) => (lit ? T.glass : near(v, y, 0.45) ? T.cell : every(x + v, 5) ? T.glint : panel)));
      }
    }
    p.push(ball(16, 9.5, 2, 1.7, 1.7, 1.7, beat % 2 ? T.red : T.out, 'lamp'), ...rod([-14, 9, 0], [-17, 14, 0], 0.9, 0.9, T.iron, 'aerial'), ball(-17, 14, 0, 1.7, 1.7, 1.7, T.cream, 'tip'));
    return p;
  }, [0, 1], 3],
  TUTORIAL: [60, 38, over => {
    const wood = over ? T.woodLit : T.wood;
    const planks = (x, y) => (every(y, 6) ? T.plank : Math.hypot(x + 12, y - 4) < 1.7 || Math.hypot(x - 9, y + 6) < 1.3 ? T.plank : rnd(Math.floor(x / 5), Math.floor(y * 1.3)) > 0.74 ? T.grain : wood);
    const p = [tex(box(0, -1, 0, 23, 9, 8, wood, 'body'), planks), tex(box(0, 9.2, 0, 24, 1.4, 9, wood, 'lid'), (x, y, z) => (every(x, 8) ? T.plank : speck(x, z * 2, 0.82) ? T.grain : wood))];
    for (const s of [-1, 1]) {
      const strap = (x, y) => (every(y, 5) && near(x, s * 20.5, 0.7) ? T.cream : T.iron);
      p.push(tex(box(s * 20.5, -1, 8.4, 1.5, 9, 0.5, T.iron, `strap${s}`), strap), box(s * 20.5, 10.8, 0, 1.5, 0.4, 9.2, T.iron, `strap${s}`));
      p.push(box(s * 20.5, 8.2, 9.2, 2.5, 2, 0.5, T.cream, `clasp${s}`), box(s * 21.6, -8, 8.9, 2.4, 2.4, 0.5, T.rib, `corner${s}`));
    }
    return p;
  }, [0, 3], 3],
  UPDATES: [48, 52, (over, beat) => {
    const teal = over ? T.tealLit : T.teal;
    const p = [tex(box(0, -3, 0, 19, 9, 7, teal, 'body'), (x, y) => {
      const u = y + 3;
      if (near(Math.abs(u), 7.5, 0.7) && near(Math.abs(x), 17.4, 0.7)) return T.cream;
      if (u < -4 && u > -8 && Math.abs(x) < 12) return every(x, 2) && every(u, 2) ? T.dark : teal; // the speaker
      if (u > 4.5 && u < 7 && x > -15 && x < -5 && every(x, 4, 2)) return (Math.floor((x + 16) / 4) + beat) % 3 === 0 ? T.foilLit : T.out; // its little lights
      if ((near(Math.abs(x), 15.6, 0.5) && Math.abs(u) < 6) || (near(Math.abs(u), 6, 0.5) && Math.abs(x) < 16)) return T.tealSeam;
      return speck(x, y) ? T.tealSeam : teal;
    }), tex(box(0, 7, 0, 15, 1, 5, T.iron, 'lid'), x => (every(x, 4) ? T.dark : T.iron))];
    p.push(...rod([7, 8, 0], [9, 13, 0], 1.2, 1.2, T.iron, 'stalk'), tex(ball(9, 15, 0, 7.5, 6.5, 2, T.cream, 'dish'), (x, y) => (Math.floor(Math.hypot((x - 9) / 7.5, (y - 15) / 6.5) * 3.6) % 2 ? T.shade : T.cream)));
    p.push(...rod([9, 15, 2], [9, 15, 6], 0.7, 0.7, T.iron, 'horn'), ball(9, 15, 6, 1.6, 1.6, 1.6, T.red, 'point'), ball(-11, 8.8, 2, 2, 2, 2, beat % 2 || over ? T.on : T.out, 'lamp'));
    return p;
  }, [0, 4], 3],
  'TEST MODE': [46, 22, over => [box(0, 0, 0, 18, 5.5, 4, T.gold, 'frame'), ...[-14, -7, 0, 7, 14].map(x => box(x, 0, 4.2, 1.6, 5.5, 0.4, T.dark, 'stripe')), box(0, 0, 5, 15, 3.4, 0.8, over ? T.plateLit : T.plate, 'plate')], [0, 1], 1],
};

const kept = new Map();
function picture(name, over, yaw, beat) {
  const key = `${name} ${over} ${yaw} ${beat}`; let c = kept.get(key); if (c) return c;
  const [w, h, parts] = THINGS[name];
  c = view(parts(over, beat), yaw * 0.06, { W: w, H: h, foot: Math.round(h / 2), thick: 2, pitch: 0.34 });
  kept.set(key, c); if (kept.size > 400) kept.delete(kept.keys().next().value);
  return c;
}
/** Draws the button called `name` in its place. */
export function spaceButton(ctx, name, over, tick) {
  const [x, y, w, h] = SPOTS[name], [W, H, , word, size] = THINGS[name];
  const yaw = Math.round(Math.sin(tick * 0.014 + x) * (over ? 7 : 4)), beat = Math.floor(tick / (name === 'PLAY' ? 5 : 12)) % 9;
  const lift = Math.round(Math.sin(tick * 0.035 + x) * 3) - (over ? 4 : 0), cx = x + w / 2, cy = y + h / 2 + lift;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(picture(name, over, yaw, beat), Math.round(cx - W * D / 2), Math.round(cy - H * D / 2), W * D, H * D);
  const tx = Math.round(cx + word[0] * D - textWidth(name, size) / 2), ty = Math.round(cy + word[1] * D - 3.5 * size);
  for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) drawText(ctx, name, tx + i * size, ty + j * size, size, '#10080c'); // ringed, to be read on anything
  drawText(ctx, name, tx, ty, size, over ? '#fff6c0' : '#fff');
}
