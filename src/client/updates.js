// The update board: newest first. Add a new entry at the top.
// `big` ones are what "BIG UPDATES ONLY" keeps. Numbering: a small change adds one to the last figure (2.4.6 to
// 2.4.7); only a whole new part of the game moves the middle one (2.4 to 2.5). Keep it to releases worth reading.

export const UPDATES = [
  { big: true, title: 'VERSION 2.4.6: POWERS', text: 'PLANETS HIDE ITEMS BEHIND THE THINGS THAT GROW AND LIE THERE. PICK ONE UP, PRESS B AND ENGRAVE IT INTO YOURSELF FOR A NEW POWER. CREATURES AND OBJECTS CAN BE HIT OR GRABBED (CLICK ONE, OR X). BOSSES ARE VERY TOUGH, AND THE PUPPET MASTER TAKES YOUR POWERS.' },
  { big: true, title: 'VERSION 2.4: STORMLOOM', text: 'A SKY PLANET: CLOUD JUNGLE, LANTERN MARSH, THE GLASS ISLE, GAS VENTS, AND ITS OWN CREATURES. TRAVEL BY MAP.' },
  { big: true, title: 'VERSION 2.2: THE LONG HAUL', text: 'SURVEY STATIONS ON EVERY PLANET, SLANT AND FOLDROCK, AND A SMALLER, BETTER SET OF WORLDS.' },
  { big: true, title: 'VERSION 2.0: THE NEW SCORE', text: 'EVERY PLACE AND BOSS HAS ITS OWN HAND-WRITTEN MUSIC. THE SWARM, THE TONGUES AND THE SOUNDTRACKS TAB.' },
  { big: true, title: 'VERSION 1.5: THE PUPPET MASTER', text: 'A FINAL BOSS, THE BIG BOSS REWORK, THE GODS, HOVER MODE, HEAVEN AND THE ARK.' },
  { big: true, title: 'VERSION 1.0: FIRST FLIGHT', text: 'THE SHIP, THE FIRST PLANETS AND PIP, IN YOUR BROWSER.' },
];
export const VERSION = '2.4.6';

/** Earlier releases, kept playable under v/ (each with its own saves): [label, folder]. */
export const OLD = [['1.0', 'v/1.0/'], ['1.5', 'v/1.5/'], ['2.0', 'v/2.0/'], ['2.2', 'v/2.2/'], ['2.4', 'v/2.4/']];