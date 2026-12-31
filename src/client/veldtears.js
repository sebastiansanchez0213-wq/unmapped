// What the town sounds like: heard by watching what is said to you and what changes round you (nothing here changes the town).

import { sfx } from './audio.js';
import { RUN, shutter, place } from '../sim/veldt.js';

const SAID = [
  [/^SNA?I?P|CUT YOU LOOSE|CUTS ITS OWN/, 'glass', 55], [/^DONG/, 'horn', 60], [/A PATCH|MORE HEART/, 'victory', 60], [/FOLDS UP|COMES APART\. YOU|YOU WON/, 'victory', 90], [/THROWS YOU OUT|IT UNPICKED|IT WON/, 'death', 60],
  [/CAME APART/, 'death', 70], [/^CLANG|ONLY THE BOX/, 'tip', 90], [/^CLAP/, 'slam', 80], [/^CLINK|THE ONE  |IS THE ONE|NOW THEY/, 'pickup', 80], [/^CLUNK|WINCH|LETS GO/, 'reel', 80], [/BURNING STICK|IT CATCHES/, 'erupt', 35],
  [/FIRE WENT OUT|COLD AS|MUD|TOO EARLY|NOT LATE|NEED A CLOTH|LOCKED|TOO DARK|TOO THICK|HOLDING STILL|LEAVE IT BE|GUARD IT|STILL ACROSS/, 'deny', 60], [/WHITE CLOTH|WHITE AGAIN|COLOUR|IT IS AS/, 'splash', 60], [/REMEMBERS ITS PATTERN|ALL FOUR LEGS|WOVEN IN|GOOD AS NEW/, 'craft', 80],
  [/NOT A ROOF|ROOF STANDS|STRINGS HAVE YOU|DOOR IS WARM/, 'roar', 60], [/^WHEEE/, 'launch', 45], [/HAY/, 'crumble', 60], [/PAST YOU/, 'swing', 60], [/FLATTENED|STITCHED|CLOTHESLINED|STRAIGHT DOWN|DOOR IS SHUT|CAME DOWN|^SNIP!|NEEDLE LEG|SHEARS GOT/, 'hit', 80],
  [/REELS|DROPS ITS SCISSORS/, 'bosshit', 80], [/WOBBLES|FLINCHES|GETS UP AGAIN/, 'tip', 70], [/SHUTTLE/, 'pickup', 60], [/WEST GATE|LADDER|CELLAR|ON THE ROOFS|FOLLOW THE THREAD/, 'door', 60], [/READY|STEADY|GO WHEN/, 'blip', 70],
];
const was = { id: -1, t: 0, step: -1, free: 0, land: 0, foes: '' };
/** `p` counts in the town's own numbers. */
export function listen(ws, p) {
  if (!p || ws.t === was.t) return; const far = ws.t < was.t || ws.t - was.t > 40, t = ws.t; was.t = t;
  if (p.noticeId !== was.id) { was.id = p.noticeId; if (!far) { const hit = SAID.find(([re]) => re.test(p.notice ?? '')); if (hit) sfx(hit[1], hit[2]); } }
  const free = Object.keys(ws.snip ?? {}).length + (ws.gate ?? []).filter(Boolean).length + (ws.mill ?? []).filter(Boolean).length; if (free > was.free && !far) sfx('glass', 45); was.free = free;
  if (ws.step !== was.step) { if (!far && was.step >= 0) sfx('glint', 80); was.step = ws.step; }
  if (p.vhold?.n && p.vhold.t % 12 === 1) sfx('tip', 35); // the shears at work, or the winch
  if (place(p) === 'run') for (let i = 0; i < RUN.doors.length; i++) if (Math.abs(RUN.x + RUN.doors[i][0] - p.x) < 420 && shutter(ws, i) === 2 && shutter({ t: t - 1 }, i) !== 2) sfx('close', 40); // the clapping doors
  for (const f of ws.foes ?? []) if (!f.free && f.t === (f.k === 'jack' ? 26 : f.k === 'porter' ? 32 : 1) && f.s === 'hit' && Math.hypot(f.x - p.x, f.y - p.y) < 520) sfx(f.k === 'jack' || f.k === 'porter' ? 'slam' : 'swing', 50);
}
