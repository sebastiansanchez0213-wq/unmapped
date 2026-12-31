// The crew's one bag (Inventory.java): five places, shared, and only while somebody carries the bag itself.
// Planets put what you collect here. No drawing, no input.

import { ITEMS } from './items.js';

export const BAG_LIMIT = 5, TOOL_LIMIT = 3, CARGO_LIMIT = 8;

/** What analysing earns: at so many different finds, this. */
export const LAB = [[2, 'bag', 'BAG HOLDS 7'], [4, 'legs', 'WALK FASTER'], [7, 'quick', 'ANALYSE TWICE AS FAST'],
  [10, 'bag', 'BAG HOLDS 10'], [14, 'breath', 'SPRINT TWICE AS LONG'], [20, 'legs', 'WALK FASTER STILL']];
/** How many of one kind of reward the crew have earned. */
export const earned = (p, kind) => LAB.filter(([at, k]) => k === kind && p.known.length >= at).length;
export const bagLimit = p => BAG_LIMIT + [0, 2, 5][earned(p, 'bag')];

export const addToBag = (p, id) => p.tools.includes('bag') && p.bag.length < bagLimit(p) && !!p.bag.push(id);

export const itemName = id => ITEMS[id]?.[0] ?? id.replace(/^sample_/, '').replaceAll('_', ' ');
export const itemText = id => ITEMS[id]?.[1] ?? 'An unfamiliar sample. Its chemical signature has been recorded.';

/** Something was collected. With no room for it, it lies at your feet until somebody picks it up. */
export function gain(state, player, id) {
  const p = state.primer;
  if (!p || addToBag(p, id)) return;
  const at = player ?? Object.values(state.players).find(pl => pl.area === 'planet');
  if (!at) return;
  const near = p.drops.filter(d => d.on === state.landed).length;
  p.drops.push({ type: id, on: state.landed, x: at.x - 24 + (near % 5) * 12, y: at.y + 16 });
  // (only a spare is ever forgotten: the last of anything, like a key, stays where it fell)
  if (p.drops.length > 40) {
    const spare = p.drops.findIndex((d, i) => p.drops.some((e, j) => j > i && e.type === d.type));
    if (spare >= 0) p.drops.splice(spare, 1);
  }
}

/** Something was used up: out of the bag first, then the rocket's cargo, then off the ground. */
export function spend(state, id, n = 1) {
  const p = state.primer;
  if (!p) return;
  for (let k = 0; k < n; k++) {
    let i = p.bag.indexOf(id);
    if (i >= 0) { p.bag.splice(i, 1); continue; }
    i = p.cargo.indexOf(id);
    if (i >= 0) { p.cargo.splice(i, 1); continue; }
    i = p.drops.findIndex(d => d.type === id);
    if (i >= 0) p.drops.splice(i, 1);
  }
}