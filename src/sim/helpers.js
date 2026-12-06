// THE ONE WHO COMES WITH YOU (web only): playing alone, you may take along one alien you have tamed (tame.js), and
// with none, the helper modes bring BOLT the robot: a second body, so that only SPECTATOR ever works yours. It
// is the crewmate of bot.js: it mends, harvests, does a planet's notepad on its own, flies and takes your orders.
// Each kind is also good at one thing. `state.companion` is its id, or 'none'; `state.tamed` is who you have.
// (This file imports nothing.)

export const HELPER_SEAT = 9; // the player number it sits in (BOT_ID)

export const HELPERS = [
  { id: 'lusk', name: 'TUFT', kind: 'A LUSK OF YSMERE', perk: ['LONG LEGS: YOU WALK', 'FASTER OUTSIDE'] },
  { id: 'lacunari', name: 'QUILL', kind: 'A LACUNARI OF THE BONE CITY', perk: ['DEFT HANDS: DUTIES AND', 'WIRING IN HALF THE TIME'] },
  { id: 'hushed', name: 'WISP', kind: 'ONE OF THE HUSHED OF NULL', perk: ['QUIETING: THINGS BREAK', 'ABOARD LESS OFTEN'] },
  { id: 'corona', name: 'EMBER', kind: 'A CLOTLING OF CORONA', perk: ['WARMTH: THE GARDEN', 'GROWS TWICE AS FAST'] },
];
export const IDS = HELPERS.map(h => h.id);
/** In words, for when one becomes yours. */
export const whatItDoes = h => `${h.name} IS YOURS. WHILE IT COMES WITH YOU: ${h.perk.join(' ')}`;
export const ROBOT = { id: 'bolt', name: 'BOLT' }; // not tamed, not chosen: there when no alien is
export const HOME_WORLD = { lusk: 'TEMPUS', lacunari: 'OSSEON', hushed: 'NULL', corona: 'CORONA' };
/** Who this voyage has tamed. (A save from before taming counts whoever was with it.) */
export const tamedBy = state => state?.tamed ?? (IDS.includes(state?.companion) ? [state.companion] : []);
/** Is anyone with you at all? */
export const withYou = state => IDS.includes(state?.companion);

export const helperOf = state => HELPERS.find(h => h.id === state?.companion) ?? ROBOT;
/** Is that kind of helper aboard this ship just now? */
export const has = (state, id) => !!state.players?.[HELPER_SEAT]?.bot && helperOf(state).id === id;