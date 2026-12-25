// HOVERMODE's boss jumps (web only): straight to the start of any boss fight, or to its end. For the fights played on
// the planet, "end" is the fight one blow from done, so the last blow and what follows can be seen. The two fights
// played on a screen of their own (the chess game and the Bug) end as won. Plain state; no drawing, no input.
//
// `out` is everyone standing on the planet (the ship has just landed there) and `me` the one who asked.

import * as Boss from './puppet.js';
import * as King from './shokking.js';
import * as Tide from './tidemother.js';
import * as Cave from './seacave.js';
import * as Pause from './pause.js';
import * as Time from './tempustime.js';
import { kingJump } from './gambit.js';
import { circuitra, PLACE, at as circuitAt } from './circuitra.js';
import { mawBegin, RING, SHARDS, seaCave } from './osseon.js';
import { gain } from './bag.js';
import * as Works from './works.js';
import { NEW_SIMS } from './newsims.js';
import { toCity, toLeader } from './veldtlink.js';

export const FIGHTS = [
  { id: 'shokking', name: 'THE SHOKKING', planet: 'Flesheng' },
  { id: 'bug', name: 'THE BUG', planet: 'Circuitra' },
  { id: 'soulmaw', name: 'THE SOULMAW', planet: 'Osseon' },
  { id: 'inkbeard', name: 'CAPTAIN INKBEARD', planet: 'Osseon' },
  { id: 'pause', name: 'THE PAUSE', planet: 'Tempus' },
  { id: 'puppet', name: 'THE PUPPET MASTER', planet: 'Empyrean' },
  { id: 'leader0', name: 'THE HINGE', planet: 'Empyrean' },
  { id: 'leader1', name: 'OLD MARIONETTE', planet: 'Empyrean' },
  { id: 'leader2', name: 'THE LONG MASK', planet: 'Empyrean' },
  { id: 'leader3', name: 'THE UNPICKER', planet: 'Empyrean' },
  { id: 'vesper', name: 'VESPER', planet: 'Stormloom' },
  { id: 'quiet', name: 'THE QUIET ONE', planet: 'Hush' },
  { id: 'lure', name: 'THE LIGHTHOUSE', planet: 'Fathom' },
  { id: 'cold', name: 'THE KING', planet: 'Coldcourt' },
];

const put = (out, x, y) => out.forEach((p, k) => Object.assign(p, { x: Math.round(x + k * 36), y: Math.round(y), frozen: 0 }));
const note = (out, text) => { for (const p of out) { p.notice = text; p.noticeId = (p.noticeId ?? 0) + 1; } };

/** Down to one of the Works fights. The team fights need the rod too, so it is lent as in the story. */
function worksJump(ws, out, id, end) {
  ws.city = true;
  for (const p of out) { delete p.ride; delete p.works; }
  Works.toFight(ws, out, id);
  const w = ws.works;
  if (w.rod === 'none') w.rod = 'loan';
  if (end) w.end = true; // one blow from done
}

const JUMPS = {
  vesper(state, ws, out, me, end) {
    ws.city = true;
    for (const p of out) { delete p.ride; delete p.works; }
    Works.toFight(ws, out, 'vesper'); if (ws.works.rod === 'none') ws.works.rod = 'loan';
    if (end) ws.works.end = true; // one blow from done
  },
  // the cloud bosses under the sky city: the fight itself, with the cutscene before it skipped
  squall(state, ws, out, me, end) { worksJump(ws, out, 'squall', end); },
  shokking(state, ws, out, me, end) {
    const [x, y] = King.stakeOf(ws);
    ws.meat = Math.max(ws.meat ?? 0, 1);
    ws.shokkingBeaten = false;
    put(out, x, y + 40);
    King.summon(ws, me, out);
    if (!end) return;
    Object.assign(ws.king, { state: 'stranded', t: 0, x, y: y - 150, tx: x, ty: y - 150, hits: King.HITS - 1 });
    note(out, 'ONE CUT LEFT: HOLD E');
  },

  king(state, ws, out, me, end) {
    kingJump(state, ws, me, end);
  },

  bug(state, ws, out, me, end) {
    const [x, y] = circuitAt(ws, PLACE.vault);
    Object.assign(ws, { rebooted: true, bugBeaten: false });
    put(out, x, y + 60);
    if (!state.primer.bag.includes('root_key')) gain(state, me, 'root_key');
    me.mini = { n: state.tick + 1, id: 'bug' };
    if (end) circuitra.command(state, ws, me, { type: 'miniDone', won: true });
  },

  soulmaw(state, ws, out, me, end) {
    const [x, y] = RING;
    Object.assign(ws, { slain: false, tide: null });
    put(out, x, y + 100);
    mawBegin(ws, out);
    if (!end) return;
    Object.assign(ws.fight, { state: 'stuck', t: 0, step: 0, hits: SHARDS - 1, mx: x, my: y, sx: x, sy: y });
    note(out, 'ONE SHARD LEFT: PRESS E AT ITS CORE');
  },

  inkbeard(state, ws, out, me, end) {
    const cave = seaCave();
    Object.assign(ws, { checkedIn: true, conch: true, orb: false, seaBeaten: false, drop: null, fight: null });
    if (!state.primer.bag.includes('sample_tide_conch')) gain(state, me, 'sample_tide_conch');
    put(out, cave.x, cave.y + 120);
    Tide.summon(ws, me, out, cave);
    ws.tide.out = Cave.washed(cave);
    if (!end) return;
    Object.assign(ws.tide, { state: 'surface', t: 0, hits: Tide.HITS - 1, x: cave.x, y: cave.y });
    put(out, ws.tide.gun[0], ws.tide.gun[1] + 40);
    note(out, 'ONE LIFE LEFT: HOLD E AT HIS CANNON');
  },

  pause(state, ws, out, me, end) {
    ws.freeze = null;
    ws.clockBack = 0;
    Time.startFreeze(state, ws, me, out);
    if (!end) return;
    // down over its heart beside you, nearly wound back to midnight
    ws.clockBack = Pause.WIND_TOTAL - 100;
    const b = ws.freeze.boss;
    Object.assign(b, { state: Pause.EXPOSED, t: 0, step: 0, drop: 1, coreX: me.x + 60, coreY: me.y, eyeX: me.x + 60, eyeY: me.y });
    note(out, 'NEARLY MIDNIGHT: HOLD E AT ITS HEART');
  },

  puppet(state, ws, out, me, end) {
    delete ws.puppet;
    for (const p of out) delete p.puppet;
    Object.assign(ws, { won: false, after: 0, wonT: 0 });
    Boss.begin(ws, out);
    if (end) Boss.toTheEnd(ws, out);
  },

  /** The gate of the city in Empyrean, everything still to do. */
  city(state, ws, out) { toCity(state, ws, out); },
};
for (const i of [0, 1, 2, 3]) JUMPS['leader' + i] = (state, ws, out, me, end) => toLeader(state, ws, out, i, end); // the city's four leaders

/** The newer worlds set up their own fight: toBoss() in their sim. */
export function jump(state, ws, out, me, id, end) {
  if (JUMPS[id]) return JUMPS[id](state, ws, out, me, end);
  const f = FIGHTS.find(q => q.id === id); NEW_SIMS[f?.planet]?.toBoss?.(state, ws, out, me, end);
}
