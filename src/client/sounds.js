// The noises the ship, the Pause and Tempus's time make (ShipInterior, ShipHazards, PauseBoss, TimeTools, Allay),
// heard by watching what changes from one tick to the next.

import * as S from '../sim/shipsim.js';
import { H_GEAR, H_GAZE, H_PEND, DYING, EXPOSED } from '../sim/pause.js';
import { HAPPY, SCARED, ANGRY } from '../sim/tempustime.js';
import { sfx } from './audio.js';

const SAID = [
  [/ARRIVED/, 'glint', 80], [/ALARM/, 'horn', 70], [/HARVESTED|SALVAGED/, 'pickup', 80],
  [/FIRE OUT|DEALT WITH|REPAIRED|PATCHED|HOT MEAL|BUILT A CRATE|FABRICATED|SLEPT/, 'craft', 80],
];

export class Soundscape {
  constructor() { this.last = null; }

  tick(state, me) {
    const player = state.players[me];
    if (!player) return;
    const a = state.aboard, ws = state.worlds?.[state.landed], boss = ws?.freeze?.boss;
    const belt = player.area === 'planet' ? ws?.belt : null;
    const now = {
      time: belt ? {
        stop: belt.stop, slow: belt.slow, back: belt.back, dials: Object.keys(ws.dial ?? {}).length, blooms: Object.keys(ws.bloom ?? {}).length,
        moods: Object.fromEntries(Object.entries(ws.ghosts).map(([k, g]) => [k, g.mood])),
      } : null,
      notice: player.noticeId, sitting: player.sitting > 0, faults: S.faults(a), doors: a.doorOpen.filter(Boolean).length,
      spraying: !!player.spraying, fixT: player.fixing >= 0 ? player.fixT : 0, opening: player.opening ?? -1,
      boss: boss ? { state: boss.state, t: boss.t, card: boss.card, slow: boss.slow, hz: boss.hz.map(h => `${h[0]}:${h[1]}:${h[2]}`), wound: state.worlds[state.landed].clockBack ?? 0 } : null,
    };
    const was = this.last;
    this.last = now;
    if (!was) return;
    if (now.notice !== was.notice) {
      if (/made!/.test(player.notice)) sfx('craft');
      else if (/STILL WINDING UP/.test(player.notice)) sfx('deny', 60);
    }
    this.hearTime(state, now.time, was.time);
    if (player.area === 'deck') {
      if (now.notice !== was.notice) {
        const hit = SAID.find(([re]) => re.test(player.notice));
        if (hit) sfx(hit[1], hit[2]);
      }
      if (now.sitting && !was.sitting) sfx('launch', 60);
      if (now.faults > was.faults && !state.landed) sfx('horn', 60);
      if (now.doors > was.doors) sfx('craft', 60);
      if (now.opening >= 0 && was.opening < 0) sfx('tip', 40);
      if (now.spraying && state.tick % 24 === 0) sfx('tip', 40);
      if (now.fixT > was.fixT && now.fixT % 20 === 0) sfx('tip', 50);
    }
    const b = now.boss, p = was.boss;
    if (!b) return;
    if (!p) { sfx('slam', 100); return; }
    if (b.state !== p.state) {
      if (b.state === DYING) { sfx('bosshit', 100); sfx('victory', 90); }
      else if (b.state === EXPOSED) sfx('slam', 80);
    }
    if (b.slow > 0 && p.slow === 0) sfx('glint', 100);
    const old = new Set(p.hz);
    for (const key of b.hz) {
      if (old.has(key)) continue;
      const kind = Number(key.split(':')[0]);
      sfx(kind === H_GAZE ? 'warn' : kind === H_PEND ? 'reel' : kind === H_GEAR ? 'swing' : 'tip', 60);
      break;
    }
    if (b.hz.length < p.hz.length) sfx('crumble', 45);
    if (b.wound > p.wound && Math.floor(b.wound / 6) !== Math.floor(p.wound / 6)) sfx('tip', 70);
  }

  hearTime(state, t, p) {
    if (!t || !p) return;
    if (t.stop > p.stop) { sfx('glint', 100); sfx('tip', 90); }
    if (t.slow > p.slow) sfx('reel', 80);
    if (p.stop === 1 && t.stop === 0) sfx('tip', 80);
    if (p.slow === 1 && t.slow === 0) sfx('tip', 70);
    if (t.back && state.tick % 24 === 0) sfx('tip', 30);
    if (t.dials > p.dials) { sfx('glint', 90); sfx('victory', 60); }
    if (t.blooms > p.blooms) sfx('glint', 90);
    for (const [k, mood] of Object.entries(t.moods)) {
      if (p.moods[k] !== undefined) continue; // only a ghost just woken
      if (mood === HAPPY) sfx('eat', 60);
      else if (mood === SCARED) sfx('close', 60);
      else if (mood === ANGRY) sfx('hit', 60);
    }
  }
}