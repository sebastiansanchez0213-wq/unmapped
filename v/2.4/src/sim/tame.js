// TAMING (web only). Each alien who can come with you lives wild on its own world (the Lusk's is in pals.js): the
// Lacunari on Osseon, the Hushed on Null and the Clotling on Corona. Walk up to it (never run), hold E to offer
// it something to eat, and follow it when it scampers off. The third time, it is yours. The state is plain data:
// ws.wild on that world, state.tamed (who you have) and state.companion (who is with you now).

import { HELPERS, IDS, tamedBy as tamed, whatItDoes } from './helpers.js';
import { shipKeep } from './shipzone.js';

// (the Lusk is won as one of the creatures now: pals.js)
export const WILD_ON = { Osseon: 'lacunari', Null: 'hushed', Corona: 'corona' };
export const TRUST = 3, FEED_TICKS = 60, HOP_TICKS = 50;
const NEAR = 84, STARTLE = 270;
const SHORT = { lusk: 'LUSK', lacunari: 'LACUNARI', hushed: 'HUSHED ONE', corona: 'CLOTLING' };
const NOBODY = { x: -9999, y: -9999 };

const say = (player, text) => { player.notice = text; player.noticeId++; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

const away = p => p.coronaDeep || p.inside >= 0; // not out on the open ground

/** An open spot between `near` and `far` from a place, trying the way `angle` first; or null. */
function open(state, spec, ws, from, near, far, angle) {
  const keep = shipKeep(state);
  for (let r = near; r <= far; r += 80) {
    for (let k = 0; k < 16; k++) {
      const a = angle + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8;
      const x = Math.round(from.x + Math.cos(a) * r), y = Math.round(from.y + Math.sin(a) * r);
      if (keep.touches(x, y, 60, 70) || [[0, 0], [-30, 0], [30, 0], [0, -30], [0, 30]].some(([dx, dy]) => spec.solid(ws, x + dx, y + dy, NOBODY))) continue;
      return { x, y };
    }
  }
  return null;
}

function wild(state, spec, ws) {
  if (ws.wild || !ws.home) return ws.wild;
  const at = open(state, spec, ws, ws.home, 420, 1100, 0.5);
  if (at) ws.wild = { ...at, trust: 0, fed: 0, hop: 0, from: at, to: at };
  return ws.wild;
}

function hop(state, spec, ws, w, awayFrom) {
  const angle = Math.atan2(w.y - awayFrom.y, w.x - awayFrom.x) + 0.4;
  let to = open(state, spec, ws, w, 340, 640, angle);
  if (!to || dist(to, ws.home) > 1700) to = open(state, spec, ws, ws.home, 420, 1100, angle + 2) ?? w; // never far from the ship
  Object.assign(w, { from: { x: w.x, y: w.y }, to, hop: HOP_TICKS, fed: 0 });
}

function win(state, id, player) {
  const helper = HELPERS.find(h => h.id === id);
  state.tamed = [...new Set([...tamed(state), id])];
  state.justTamed = id; // the page shows who you have
  if (!IDS.includes(state.companion)) state.companion = id;
  say(player, `${helper.name} TRUSTS YOU!`);
  player.talk = { n: (player.talk?.n ?? 0) + 1, lines: [`${helper.name} TRUSTS YOU!`, `${whatItDoes(helper)}.`] };
  state.chat.push({ n: ++state.chatCount, id: 9, name: helper.name, text: 'I AM WITH YOU.', tick: state.tick });
  if (state.chat.length > 20) state.chat.shift();
}

/** The wild one in reach of this player, for the E marker. */
function reach(state, ws, name, player) {
  const w = ws.wild;
  if (!w || w.hop || state.auto || player.bot || away(player) || tamed(state).includes(WILD_ON[name])) return null;
  return dist(player, w) <= NEAR ? { wild: true, x: w.x, y: w.y - 30 } : null;
}

const WILD_ALIENS = false; // nobody to come and find and help
export function withTame(name, spec) {
  const id = WILD_ON[name];
  if (!id || !WILD_ALIENS) return spec;
  return {
    ...spec,
    target: (state, ws, player) => spec.target(state, ws, player) ?? reach(state, ws, name, player),
    use(state, ws, player) {
      if (!spec.target(state, ws, player) && reach(state, ws, name, player)) return say(player, 'HOLD E TO OFFER IT SOMETHING TO EAT.');
      return spec.use(state, ws, player);
    },
    tick(state, ws, out) {
      spec.tick?.(state, ws, out);
      const w = wild(state, spec, ws);
      if (!w) return;
      w.done = tamed(state).includes(id);
      if (w.done) return;
      if (w.hop > 0) { // in the air, to its next hiding place
        const u = 1 - --w.hop / HOP_TICKS;
        w.x = w.from.x + (w.to.x - w.from.x) * u;
        w.y = w.from.y + (w.to.y - w.from.y) * u;
        return;
      }
      const people = out.filter(p => !p.bot && !away(p) && !p.hover?.on);
      const runner = people.find(p => p.moving && p.keys?.shift && !p.winded && dist(p, w) < STARTLE);
      if (runner) {
        say(runner, 'YOU STARTLED IT. WALK UP TO IT, DO NOT RUN.');
        return hop(state, spec, ws, w, runner);
      }
      const feeder = people.find(p => p.keys?.e && !p.moving && dist(p, w) <= NEAR);
      if (!feeder) { w.fed = Math.max(0, w.fed - 2); return; }
      if (++w.fed < FEED_TICKS) return;
      w.fed = 0;
      if (++w.trust >= TRUST) { w.done = true; return win(state, id, feeder); }
      say(feeder, `IT ATE FROM YOUR HAND (${w.trust} OF ${TRUST}). IT SCAMPERS OFF: FOLLOW IT.`);
      hop(state, spec, ws, w, feeder);
    },
    objectives(ws) {
      const rows = spec.objectives(ws), w = ws.wild;
      return [...rows, [`TAME THE WILD ${SHORT[id]} (${w?.done ? TRUST : w?.trust ?? 0}/${TRUST})`, !!w?.done, true]];
    },
  };
}