// THE SONG CARD (Music.NowPlaying): when a song starts, a black card with a bobbing double note, NOW PLAYING and the
// song's name slides in from the right under the tabs, stays a few seconds and slides back out.

import { VIEW_W } from '../sim/space.js';
import { prefs } from './prefs.js';
import { soundBlocked } from './audio.js';
import { drawText, textWidth } from './pixeltext.js';
import { SONGS } from './songs.js';
import { titleOf } from './composer.js';

const LIFE = 6600, IN = 280, H = 40, TOP = 52;
const NOTE = [
  '............####', '........########', '....############', '....########..##', '....####......##', '....##........##',
  '....##........##', '....##........##', '....##........##', '....##........##', '....##........##', '....##....######',
  '..####...#######', '.######..#######', '#######...#####.', '#######.........', '.#####..........',
];

/** The name a song is shown under: from the list, or else made from its file name. */
export const songTitle = name => (!prefs.classic && titleOf(name)) || (SONGS[name] ?? name.replace(/_/g, ' '));

let last = null, since = 0;

/** Call every frame with the song that should be playing. `again` makes the card show anew for the same song. */
export function songCard(ctx, name, again = '') {
  // nothing is heard until the browser lets sound through, so the card waits for that too
  if (!name || !prefs.music || soundBlocked()) { last = null; return; }
  const key = `${again}|${name}`, now = performance.now();
  if (key !== last) { last = key; since = now; }
  const t = now - since;
  if (!prefs.names || t > LIFE) return;
  const text = songTitle(name).toUpperCase();
  const w = Math.max(120, 38 + textWidth(text, 1) + 14);
  const part = Math.min(1, t / IN, (LIFE - t) / IN), k = 1 - (1 - part) * (1 - part);
  const x = Math.round(VIEW_W - (w + 40) * k);
  // a black card with its corners stepped off
  ctx.fillStyle = 'rgba(0,0,0,0.88)';
  ctx.fillRect(x + 4, TOP, w - 8, H);
  ctx.fillRect(x + 2, TOP + 2, w - 4, H - 4);
  ctx.fillRect(x, TOP + 4, w, H - 8);
  const ny = TOP + 11 + Math.floor(t / 240) % 2; // the note bobs a pixel to the beat
  for (const [dx, colour] of [[1, '#3c3c3c'], [0, '#fff']]) {
    ctx.fillStyle = colour;
    NOTE.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) if (row[i] === '#') ctx.fillRect(x + 11 + i + dx, ny + j + dx, 1, 1);
    });
  }
  drawText(ctx, 'NOW PLAYING', x + 38, TOP + 8, 1, 'rgb(170,170,170)');
  drawText(ctx, text, x + 38, TOP + 22, 1, '#fff');
}