// What is remembered for this visit only. Reload the page and it is all as new: name, outfit, settings, endings seen.
// Only a saved game (the save slots and save files) outlasts the page.

const kept = new Map();
export const visit = {
  getItem: key => kept.get(key) ?? null,
  setItem: (key, value) => { kept.set(key, String(value)); },
};
