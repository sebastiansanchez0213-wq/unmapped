// The keys you can change (SETTINGS, CONTROLS). The game keeps listening for its usual names: whatever key you choose for
// an action is turned into that action's name on the way in.

import { prefs, savePrefs } from './prefs.js';

/** [the name the game listens for, what it says, the key to begin with]. 'mouse' is a left click. */
export const ACTIONS = [['act1', 'ABILITY 1', 'mouse'], ['act2', 'ABILITY 2', ' '], ['act3', 'TOGGLE POWER', 'tab'], ['shift', 'SPRINT', 'shift'], ['e', 'USE', 'e'],
  ['w', 'UP', 'w'], ['s', 'DOWN', 's'], ['a', 'LEFT', 'a'], ['d', 'RIGHT', 'd'],
  ['f', 'BAG AND TOOLS', 'f'], ['m', 'MAP', 'm'], ['j', 'NOTEPAD ON / OFF', 'j'], ['q', 'MASK AND HAT', 'q'], ['g', 'STRINGS / PLANET CLUMP / FOLD DRIVE', 'g'],
  ['r', 'VIEW / RESIGN CHESS', 'r'], ['h', 'SHIP READOUTS', 'h'], ['i', 'CHOOSE YOUR ATTACKS', 'i'], ['v', 'FREEZE THE ARK', 'v']];
const ALWAYS = [' ', 'enter', 'escape', 'tab']; // these also stay themselves, for boxes and menus
export const bound = id => prefs.binds?.[id] ?? ACTIONS.find(a => a[0] === id)[2];
export const keyName = id => { const k = bound(id); return k === 'mouse' ? 'CLICK' : k === ' ' ? 'SPACE' : k.replace('arrow', '').toUpperCase(); };

/** What the game is told when this key goes down. */
export function namesFor(key) {
  const out = ACTIONS.filter(([id]) => bound(id) === key).map(([id]) => id);
  const moved = ACTIONS.some(([id]) => id === key); // its own name belongs to an action that has been given another key
  if ((!moved && !out.length) || ALWAYS.includes(key)) out.push(key);
  return out;
}

let waiting = null;
export const listening = () => waiting;
/** The next key or click becomes the key for this action. */
export function listen(id) { waiting = id; }

function take(key) {
  const id = waiting, was = bound(id), other = ACTIONS.find(([o]) => o !== id && bound(o) === key);
  waiting = null;
  prefs.binds = { ...prefs.binds, [id]: key, ...(other ? { [other[0]]: was } : {}) }; // two cannot share: they swap
  savePrefs();
}
window.addEventListener('keydown', e => {
  if (!waiting || e.repeat) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  const key = e.key.toLowerCase();
  if (key === 'escape') waiting = null;
  else take(key);
}, true);
window.addEventListener('pointerup', e => { if (waiting && e.button === 0) { e.stopImmediatePropagation(); take('mouse'); } }, true);