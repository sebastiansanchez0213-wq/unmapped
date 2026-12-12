// The Planet Clump as a tool, on any planet: G spreads it under your feet. For a few seconds the ground cannot hurt
// you (mud, sinking, sparks, bites) and you move a little faster; then it gathers itself again and needs a rest.
// No drawing, no input.

export const CLUMP = 'microbot_clump';
export const SPREAD_TICKS = 480, REST_TICKS = 600, SWIFT = 1.25;

const say = (player, text) => { player.notice = text; player.noticeId++; };

/** G was pressed. */
export function useSwarm(state, player) {
  if (player.area !== 'planet') return;
  if (!state.primer?.bag.includes(CLUMP)) return say(player, 'YOU HAVE NO CLUMP OF SWARM IN YOUR BAG.');
  if (player.swarm > 0) return;
  if (player.swarmRest > 0) return say(player, 'THE CLUMP IS GATHERING ITSELF AGAIN.');
  player.swarm = SPREAD_TICKS;
  player.swarmRest = SPREAD_TICKS + REST_TICKS;
  player.untouched = true;
  player.swarmMade = true;
  say(player, 'THE CLUMP SPREADS UNDER YOU');
}

/** Once a tick for each player outside. */
export function tickSwarm(state, player) {
  if (player.swarmRest > 0) player.swarmRest--;
  if (!(player.swarm > 0)) return;
  if (--player.swarm > 0) { player.untouched = true; return; }
  if (player.swarmMade) { delete player.swarmMade; if (!state.auto?.extras) delete player.untouched; }
  say(player, 'THE CLUMP GATHERS ITSELF AGAIN');
}

/** Walking speed while it carries you. */
export const swift = player => (player.swarm > 0 ? SWIFT : 1);
