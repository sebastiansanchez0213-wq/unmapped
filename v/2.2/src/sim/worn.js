// WHAT YOU TOOK from the Puppet Master (web only): his mask and hat, or the wings. One or the other, for the whole crew
// (state.progress.took), and each player may put it on or take it off anywhere (player.worn). The wings fly as they do
// in heaven; the mask gives you his long strings (G: catch yourself, an animal, a plant or a thing, and set it
// down anywhere on the screen: longstrings.js), and his view (R: every world and its boss, watched from above, client/overlook.js). Neither
// wings nor mask works in the middle of a fight.

export const took = state => state?.progress?.took ?? null;

/** Is this player in a fight just now? */
export const busy = (ws, player) => !!(player.puppet || player.mini?.id || player.sitting > 0
  || ws?.fight || ws?.tide || ws?.king || ws?.boss || ws?.freeze || ws?.battle);

export const winging = (state, player) => took(state) === 'wings' && !!player.worn && !busy(state.worlds?.[state.landed], player);

// long strings: how far from you they reach (what you can see), and putting them out
export const REACH_X = 480, REACH_Y = 320;
export const canReach = (state, player) => took(state) === 'mask' && !!player.worn && player.area === 'planet'
  && !(player.frozen > 0) && !busy(state.worlds?.[state.landed], player);

/**
 * Runs `act` as if this player stood where their strings are, and then puts them back: nothing it does can move them,
 * knock them down or send them back. False if it tried to take them somewhere (a door).
 */
export function reached(player, act) {
  const was = { ...player }, spot = player.reach;
  Object.assign(player, { x: spot.x, y: spot.y });
  act();
  for (const key of ['ride', 'grip', 'inside']) { // nor take hold of anything that would carry you off
    if (key in was) player[key] = was[key];
    else delete player[key];
  }
  const moved = player.area !== was.area || Math.hypot(player.x - spot.x, player.y - spot.y) > 40;
  if (moved) { // all of you stays here
    for (const key of Object.keys(player)) if (!(key in was) && key !== 'notice') delete player[key];
    const { notice, noticeId } = player;
    Object.assign(player, was, { notice, noticeId });
  } else Object.assign(player, { x: was.x, y: was.y, frozen: was.frozen });
  return !moved;
}
