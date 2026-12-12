// Murmur on screen. The ground and everything on it is painted, and then the dark is laid over all of it except where
// a noise is still ringing: it spreads from the noise as an eight-sided front, and fades as the noise dies. Square pixels.

import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import * as M from '../sim/murmur.js';
import { hash } from '../sim/smallplanet.js';
import { rgb } from './g.js';
import { sprite, pixels } from './planetdraw.js';
import { sfx } from './audio.js';

const GROUND = [[62, 70, 86], [54, 60, 76], [74, 84, 100], [40, 46, 62]].map(c => rgb(...c));
const PAL = [rgb(14, 12, 20), rgb(150, 160, 178), rgb(206, 214, 228), rgb(92, 98, 120), rgb(222, 184, 90), rgb(140, 104, 44), rgb(226, 196, 190), rgb(160, 60, 80), rgb(120, 220, 230)];
const ROCK = ['....aaaa....', '..aaccbbaa..', '.accbbbbbda.', '.acbbbbbdda.', 'acbbbbbbbdda', 'abbbbbbbddda', 'abbbbbdddddd', '.aaaaaaaaaa.'];
const TONGUE = ['..eee..', '..efe..', '...e...', '...e...', '..eee..', '.eeeee.', '.efffe.', '..eee..'];
const CHIME = ['fffffffff', 'f.......f', 'f.e.e.e.f', 'f.e.e.e.f', 'f.e.e.e.f', 'f...e.e.f', 'f...e...f', 'f.......f'];
const VOICE = ['..aaaa..', '.acccca.', 'acaccaca', 'acccccca', 'accaacca', '.acaaca.', '.acccca.', 'aaaaaaaa'];
const BELL = ['.......aa.......', '......aeea......', '....aaeeeeaa....', '...aeeceeeefa...', '..aeeceeeeeffa..', '..aeceeeeeeffa..', '..aeceeeeeeffa..', '.aeeceeeeeefffa.', '.aeceeeeeeefffa.', 'aeeeeeeeeeeffffa', 'affffffffffffffa', '.aaaaaaaaaaaaaa.'];
// a listener: no eyes, two great ears and a long mouth, on thin legs
const LISTENER = [
  ['gg.........gg', 'ghg.......ghg', 'ghhg.....ghhg', 'ghhhgaaaghhhg', '.ghggbbbgghg.', '..ggbbbbbgg..', '....bbbbb....', '....aaaaa....', '....hhhhh....', '.....bbb.....', '...bbbbbbb...', '..b.b...b.b..', '..b.b...b.b..', '.b..b...b..b.'],
  ['.............', 'gg.........gg', 'ghg.......ghg', 'ghhggaaagghhg', '.ghhgbbbghhg.', '..ggbbbbbgg..', '....bbbbb....', '....aaaaa....', '....ahhha....', '.....bbb.....', '...bbbbbbb...', '...bb...bb...', '..b..b.b..b..', '..b..b.b..b..'],
];

export function paintMurmur(g, ws, cx, cy, clock) {
  pixels(g, 10, cx, cy, (i, j) => {
    const h = hash(i, j, 921);
    return GROUND[h > 0.96 ? 2 : h < 0.06 ? 3 : hash(i >> 3, j >> 3, 922) > 0.55 ? 1 : 0];
  });
  const on = (x, y, pad = 120) => x - cx > -pad && y - cy > -pad && x - cx < W + pad && y - cy < H + pad;
  for (let j = Math.floor((cy - 200) / 330); j <= Math.floor((cy + H + 200) / 330); j++) {
    for (let i = Math.floor((cx - 200) / 330); i <= Math.floor((cx + W + 200) / 330); i++) {
      const r = M.rockAt((i + 0.5) * 330, (j + 0.5) * 330);
      if (!r || Math.floor(r[0] / 330) !== i || Math.floor(r[1] / 330) !== j) continue;
      sprite(g, ROCK, PAL, r[0] - cx, r[1] + r[2] * 0.6 - cy, Math.max(4, Math.round(r[2] / 6)), hash(i, j, 923) > 0.5);
    }
  }
  // the edge of the ship's hum: pale studs they will not cross
  const along = M.PAD.down - M.PAD.y, round = Math.PI * 2 * M.SAFE + along * 2;
  for (let k = 0; k < round; k += 70) {
    const arc = Math.PI * M.SAFE;
    let x, y;
    if (k < arc) { x = M.PAD.x + Math.cos(Math.PI + k / M.SAFE) * M.SAFE; y = M.PAD.y + Math.sin(Math.PI + k / M.SAFE) * M.SAFE; }
    else if (k < arc + along) { x = M.PAD.x + M.SAFE; y = M.PAD.y + k - arc; }
    else if (k < arc * 2 + along) { x = M.PAD.x + Math.cos((k - arc - along) / M.SAFE) * M.SAFE; y = M.PAD.down + Math.sin((k - arc - along) / M.SAFE) * M.SAFE; }
    else { x = M.PAD.x - M.SAFE; y = M.PAD.down - (k - arc * 2 - along); }
    if (!on(x, y, 20)) continue;
    g.color(120, 220, 230); g.fill(x - cx - 4, y - cy - 4, 8, 8);
  }
  M.TONGUES.forEach((t, i) => { if (!ws.tongue[i] && on(t.x, t.y)) sprite(g, TONGUE, PAL, t.x - cx, t.y - cy + (Math.floor(clock / 12) % 2) * 3, 6); });
  M.CHIMES.forEach((c, i) => {
    if (!on(c.x, c.y)) return;
    sprite(g, CHIME, PAL, c.x - cx + (ws.chime[i] ? (Math.floor(clock / 3) % 2) * 4 - 2 : 0), c.y - cy, 7);
  });
  M.ECHOES.forEach((e, i) => { if (on(e.x, e.y)) sprite(g, VOICE, ws.echo[i] ? [PAL[0], PAL[1], PAL[3]] : PAL, e.x - cx, e.y - cy, 7); });
  if (on(M.BELL.x, M.BELL.y, 220)) {
    const a = M.BELL.x - cx, b = M.BELL.y - cy;
    g.color(60, 44, 30); g.fill(a - 110, b - 190, 14, 200); g.fill(a + 96, b - 190, 14, 200); g.fill(a - 120, b - 196, 240, 18);
    sprite(g, BELL, PAL, a + (ws.rung ? Math.round(Math.sin(clock * 0.2) * 6) : 0), b - 20, 10);
    for (let i = 0; i < 3; i++) if (!ws.rung && ws.tongue[i]) sprite(g, TONGUE, PAL, a - 50 + i * 50, b + 20, 4);
  }
  for (const l of ws.listeners) {
    if (!on(l.x, l.y)) continue;
    const a = l.x - cx, b = l.y - cy;
    if (l.s === 'sleep') { sprite(g, LISTENER[0].slice(0, 9), PAL, a, b, 5); continue; }
    sprite(g, LISTENER[Math.floor(clock / (l.s === 'hunt' ? 5 : 14)) % 2], PAL, a, b, 6, l.face < 0);
  }
}

const CELL = 10, STEPS = 6;
const SHADE = Array.from({ length: STEPS + 1 }, (_, i) => rgb(2, 2, 7, Math.round(255 * i / STEPS)));
const far = (dx, dy) => { dx = Math.abs(dx); dy = Math.abs(dy); return Math.max(dx, dy, (dx + dy) * 0.72); }; // eight-sided

// the noises already sounded on this machine
const heard = new WeakSet();
function sounds(ws, me) {
  for (const n of ws.noise) {
    if (n.t > 6 || heard.has(n)) continue;
    heard.add(n);
    const d = Math.hypot(n.x - me.x, n.y - me.y);
    if (d > 900) continue;
    if (n.k === 'clap') sfx('pop', 90);
    else if (n.k === 'chime' || n.k === 'hum') sfx('tip', d < 400 ? 70 : 35);
    else if (n.k === 'click') sfx('select', d < 300 ? 40 : 15);
    else if (n.k === 'bell') sfx('roar', 90);
  }
}

/** The dark, over the ground, the ship and everyone; then the few things that show through it. */
export function shadeMurmur(g, ws, sx, sy, clock, me) {
  const cx = me.x - sx, cy = me.y - sy;
  sounds(ws, me);
  const live = ws.noise.map(n => {
    const k = M.NOISE[n.k], r = k.r * Math.min(1, (n.t + 3) / 22);
    return { x: n.x - cx, y: n.y - cy, r, front: n.t < 24, fade: Math.min(1, (k.life - n.t) / (k.life * 0.45)) };
  }).filter(n => n.x + n.r > 0 && n.x - n.r < W && n.y + n.r > 0 && n.y - n.r < H);
  for (let y = 0; y < H; y += CELL) {
    let from = 0, shade = -1;
    for (let x = 0; x <= W; x += CELL) {
      let s = -1;
      if (x < W) {
        const mx = x + CELL / 2, my = y + CELL / 2;
        let light = far(mx - sx, (my - sy + 20)) < 34 ? 0.55 : 0; // your own outline, and no more
        for (const n of live) {
          const d = far(mx - n.x, my - n.y);
          if (d >= n.r) continue;
          light = Math.max(light, n.fade * Math.min(1, 0.45 + (n.r - d) / n.r * 1.6));
        }
        s = Math.round((1 - light) * STEPS);
      }
      if (s === shade) continue;
      if (shade > 0) { g.color(SHADE[shade]); g.fill(from, y, x - from, CELL); }
      from = x;
      shade = s;
    }
  }
  // the front of a noise, going out
  for (const n of live) {
    if (!n.front) continue;
    g.color(170, 220, 240, 150);
    const steps = Math.max(24, Math.round(n.r / 7));
    for (let k = 0; k < steps; k++) {
      const a = k / steps * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), t = n.r / far(c, s);
      g.fill(Math.round((n.x + c * t) / 5) * 5, Math.round((n.y + s * t) / 5) * 5, 5, 5);
    }
  }
  // marks at the edge: where a tongue is humming, and always the way home
  const mark = (wx, wy, colour, label) => {
    const dx = wx - me.x, dy = wy - me.y;
    if (Math.abs(dx) < W / 2 - 40 && Math.abs(dy) < H / 2 - 40) return;
    const t = Math.min((W / 2 - 40) / Math.abs(dx || 1), (H / 2 - 70) / Math.abs(dy || 1));
    const x = Math.round(W / 2 + dx * t), y = Math.round(H / 2 + dy * t);
    g.color(...colour); g.fill(x - 6, y - 6, 12, 12);
    g.label(label, x, y + 10, 1, rgb(...colour));
  };
  for (const n of ws.noise) {
    const i = M.TONGUES.findIndex(t => t.x === n.x && t.y === n.y);
    if (n.k === 'hum' && i >= 0 && !ws.tongue[i]) mark(n.x, n.y, [255, 214, 120, Math.round(255 * (1 - n.t / M.NOISE.hum.life))], 'HUM');
  }
  if (ws.tongue.every(Boolean) && !ws.rung) mark(M.BELL.x, M.BELL.y, [255, 214, 120, 150], 'BELL');
  mark(M.PAD.x, M.PAD.y, [120, 220, 230, 110], 'SHIP');
  const wait = Math.max(0, (ws.clap[me.id] ?? 0) - ws.ticks);
  g.label(wait ? 'CLAP...' : 'SPACE: CLAP', W / 2, H - 52, 1, wait ? rgb(110, 130, 150) : rgb(200, 236, 250));
}

/** SPACE claps. */
export function inputMurmur({ input, commands, busy }) {
  if (!busy && input.pressed.has(' ')) commands.push({ type: 'clap' });
}
