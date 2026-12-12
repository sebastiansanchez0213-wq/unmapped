// Settings.java: what you can adjust. They last as long as the page does: a reload puts them back as they were.

const DEFAULTS = { musicVolume: 100, sfxVolume: 80, music: true, classic: false, names: true, shadows: true, autosave: true, sidebar: true, botMode: 0, botSpeed: 2, skipTutorial: false, clock: false };

export const prefs = { ...DEFAULTS };

export const savePrefs = () => {}; // (nothing is written: see client/visit.js)
