// DERMA (Derma.java): one endless stretch of skin. Find 6 of the 9 oddities, open the pressure valve, listen at
// the navel. The crew share what has been found. Four things in the skin hunt whoever walks on it (dermabeasts.js).
// No drawing, no input; the state is plain data.

import { noise, nearest } from './smallplanet.js';
import * as Beasts from './dermabeasts.js';
import * as Brutes from './dermabrutes.js';
import { inVillage } from './villages.js';

export const MW = 24000, MH = 18000;
export const PAD = { x: 12000, y: 9000, down: 10200 }; // `down`: where the ship's edge goes when it lies to the north
export const ODD = [[6400, 4600], [17200, 3800], [9800, 13600], [19800, 12400], [4200, 11800], [14200, 6000], [21400, 7600], [8000, 8200], [15600, 15200]]
  .map(([x, y]) => ({ x, y }));
export const NAVEL = { x: 12000, y: 15800 }, VALVE = { x: 7200, y: 6200 };
const LISTEN = { x: NAVEL.x, y: NAVEL.y - 160 };
// the game's other three songs here are mp3s
const MUSIC = ['flesheng', 'mellow_atmosphere', 'corridor_veil', 'atmospheric_piano'];
const ODD_NAME = ['A FINGERPRINT WHORL', 'AN ANCHOR TATTOO', 'A LOST BUTTON', 'A ZIPPER SCAR', 'A STITCHED CUT',
  'A FRECKLE CONSTELLATION', 'A LOOSE TOOTH', 'A BAND-AID', 'A RING ON A HAIR'];
const ODD_TEXT = [
  'The ridges spiral down to a point. Somebody, somewhere, is pressing a very big thumb.',
  "Blue ink, faded and wobbly: an anchor, and a name you can't read under it.",
  'A shirt button the size of a pond. Four holes. Thread still in one of them.',
  'A scar with teeth. It is half undone, and warm air leaks from the gap.',
  'Black thread, neat knots. Whoever sewed this was careful, and in a hurry.',
  'The freckles make the shape of a ladle. Look up: the stars in the sky make the same shape.',
  'A single white tooth lies in a shallow depression.',
  'Peeling at one corner. Underneath, the skin is new and very pink.',
  'A gold ring has slipped down one giant hair. Engraved inside: ALWAYS.'];

/** 0 smooth skin, 1 a hairy stretch, 2 fingerprint ridges, 3 freckled. */
export function region(x, y) {
  if (Math.hypot(x - ODD[0].x, y - ODD[0].y) < 1700) return 2;
  const h = noise(x / 3800, y / 3800, 61);
  return h > 0.62 ? 1 : h < 0.3 ? 3 : 0;
}

export const nearPad = (x, y) => Math.hypot(x - PAD.x, y - PAD.y) <= 300 || Math.hypot(x - PAD.x, y - PAD.down) <= 300;

function solid(ws, x, y) {
  if (x < 40 || y < 40 || x > MW - 40 || y > MH - 40) return true;
  if (Math.hypot(x - NAVEL.x, (y - NAVEL.y) * 1.4) < 150) return true; // the navel's pit
  const m = nearest(900, 71, 0.16, x, y); // moles
  return !!m && Math.hypot(x - m[0], (y - m[1]) * 1.3) < 60 + m[2] * 50 && !nearPad(m[0], m[1]) && !inVillage('Derma', m[0], m[1], 120);
}

const count = list => list.filter(Boolean).length;
const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };

function inReach(ws, player) {
  const list = [];
  const add = (thing, reach, what) => {
    const d = Math.hypot(player.x - thing.x, player.y - thing.y);
    if (d <= reach) list.push({ ...what, d, x: thing.x, y: thing.y });
  };
  ODD.forEach((o, i) => { if (!ws.odd[i]) add(o, 140, { odd: i }); });
  if (!ws.valve) add(VALVE, 170, { valve: true });
  if (!ws.listened) add(LISTEN, 190, { navel: true });
  return list.sort((a, b) => a.d - b.d);
}

export const derma = {
  name: 'Derma',
  mapW: MW,
  mapH: MH,
  pad: PAD,
  create: () => ({ odd: ODD.map(() => false), valve: false, listened: false, beasts: Beasts.make(), brutes: [], slain: {} }),
  solid,

  arrive(state, ws, player) {
    tell(player, 'DERMA: warm, soft, faintly pink, as far as you can see. The ground is skin.', 'Odd things are lost in it. Find six, then open the old pressure valve.', 'Something has been living in it, too. Four somethings. If one finds you, E strikes, but only where it is soft.',
      'Out past the rocket there are bigger brutes as well. Each warns you before it strikes. Move, then hit back.');
  },

  walked() {},
  tick(state, ws, out) {
    Beasts.tick(state, ws, out);
    Brutes.tick(state, ws, out);
  },

  target(state, ws, player) {
    return Beasts.strikable(ws, player) ?? Brutes.strikable(ws, player) ?? (player.skin?.down ? null : inReach(ws, player)[0] ?? null);
  },

  use(state, ws, player) {
    if (Beasts.strike(state, ws, player)) return;
    const t = inReach(ws, player)[0];
    if ((Brutes.strikable(ws, player) || !t) && Brutes.strike(state, ws, player)) return;
    if (!t) return;
    if (t.odd !== undefined) {
      ws.odd[t.odd] = true;
      say(player, `${ODD_NAME[t.odd]} (${count(ws.odd)} OF 9)`);
      tell(player, `${ODD_NAME[t.odd]}.`, ODD_TEXT[t.odd]);
    } else if (t.valve) {
      ws.valve = true;
      say(player, 'PRESSURE VALVE OPEN');
      tell(player, 'The corroded valve turns with a dry squeal. Pressure evens out through the old pipes.', 'The redness around the seam fades.');
    } else if (count(ws.odd) < 6 || !ws.valve) {
      tell(player, 'THE NAVEL: a deep, dark, round pit, and a faint vibration beneath it.', 'Find 6 oddities and open the pressure valve, then come back and listen.');
    } else {
      ws.listened = true;
      say(player, 'THE NAVEL: PRESSURE STEADIED');
      tell(player, 'The vibration settles into a low, even hum. The old pipes are flowing again.', 'Nothing answers. The skin is quiet.');
    }
  },

  objectives(ws) {
    const n = count(ws.odd);
    return [ // the EXTRA line of the game is not needed to leave, so it only shows once it is done
      [n >= 6 ? `ODDITIES: ${n} FOUND` : `FIND 6 ODDITIES LOST IN THE SKIN (${n}/6)`, n >= 6],
      [ws.valve ? 'PRESSURE VALVE: OPEN' : 'OPEN THE PRESSURE VALVE', ws.valve],
      [ws.listened ? 'THE NAVEL: HEARD' : 'LISTEN AT THE NAVEL (SOUTH)', ws.listened],
      [n >= 9 ? 'EVERY ODDITY FOUND' : `FIND ALL 9 ODDITIES (${n}/9)`, n >= 9, true],
      [Beasts.dead(ws) >= 4 ? 'THE SKIN IS STILL' : `KILL THE FOUR THINGS IN THE SKIN (${Beasts.dead(ws)}/4)`, Beasts.dead(ws) >= 4, true],
    ];
  },
  music(ws, player) {
    // one of the things in the skin is up and close
    if ((ws.beasts ?? []).some(b => !b.dead && b.awake && Math.hypot(player.x - b.x, player.y - b.y) < 900)
      || (ws.brutes ?? []).some(b => Brutes.hunting(b) && Math.hypot(player.x - b.x, player.y - b.y) < 600)) return 'flesheng_boss';
    return MUSIC[(player.x >= MW / 2 ? 1 : 0) + (player.y >= MH / 2 ? 2 : 0)];
  },
};
