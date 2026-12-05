// Flight school (ShipTutorial.java): Pip leads you through each job on a ship of its own, so your real flight is
// untouched. `state.school` = { step, done }. The deck and space report what you did. No drawing, no input.

export const EVENT = ['push', 'grab', 'board', 'door', 'reactor', 'fire', 'breach', 'crate', 'seat',
  'steer', 'fast', 'slow', 'chart', 'deck', 'back', 'end'];
const TAKES_YOU = ['seat', 'deck', 'back', 'end']; // these cannot be skipped
export const CLIENT_DOES = ['board', 'chart']; // things only the player's own screen knows about

/** You did something; if it is the job in hand, it is done. */
export function did(state, what) {
  const s = state.school;
  if (s && s.done === 0 && EVENT[s.step] === what) s.done = 1;
}

export const canSkip = school => school.done === 0 && !TAKES_YOU.includes(EVENT[school.step]);

/** Where the arrow should point: a system room, -2 for the pilot seat, -1 for nothing. */
export function target(state, D) {
  const s = state.school;
  if (!s || s.done > 0) return -1;
  const e = EVENT[s.step];
  if (e === 'reactor') return D.REACTOR;
  if (e === 'fire') return D.GREEN;
  if (e === 'breach' || e === 'crate') return D.STORE;
  return e === 'seat' || e === 'back' ? -2 : -1;
}