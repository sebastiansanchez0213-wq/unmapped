// THE GOLD STRING (web only). The Puppet Master's strings run from world to world: every planet you finish leaves one
// loose end in your hands, and it points at the next. Leaving a world says where the string goes; landing on the next
// says where it came from, so the planets read as one road. Plain data in state.progress; no drawing, no input.

import { PLANETS } from './starchart.js';

/** What you see as the ship lifts off: where the loose end points next. */
const LEAVING = {
  Primer: 'PIP: SEE THE GOLD STRING IN THE CLOUDS? IT STARTS HERE IN MY YARD. FOLLOW IT UP TO STORMLOOM, THEN DOWN TO THE LIVING GROUND.',
  Stormloom: 'A GOLD STRING TRAILS OFF THE LAST ISLAND AND FALLS TOWARD A RED, BEATING WORLD: FLESHENG.',
  Flesheng: 'THE STRING LEAVES THE FLESH ALONG A VEIN OF LIGHT, TOWARD A GIANT HEART: CORONA.',
  Corona: 'ONE STRING IS STILL TIED TO THE GIANT\'S HEART. IT LEADS TO A WORLD THAT LOOKS BACK AT YOU: DERMA.',
  Derma: 'THE STRING PULLS TIGHT, AWAY FROM THE SKIN, TOWARD A DEAD MACHINE THE SIZE OF A WORLD: CIRCUITRA.',
  Circuitra: 'THE MACHINE\'S LAST SIGNAL SPLITS THE STRING IN TWO: ONE END TO A WORLD OF BONE (OSSEON), ONE TO A WORLD OF STOPPED CLOCKS (TEMPUS).',
  Osseon: 'THE BONE WORLD\'S STRING GOES UP, AND UP, PAST EVERY SKY YOU HAVE FLOWN. IF TEMPUS IS DONE TOO, IT LEADS TO EMPYREAN.',
  Tempus: 'THE CLOCK WORLD\'S STRING RUNS BACKWARD THROUGH TIME AND UP. IF OSSEON IS DONE TOO, IT LEADS TO EMPYREAN.',
};

/** What you read as the ship settles: where this world's end of the string came from. */
const ARRIVING = {
  Stormloom: ['THE GOLD STRING FROM PIP\'S YARD IS TIED TO THE FIRST ISLAND\'S BRIDGE.', 'SOMEONE HAS BEEN PULLING IT.'],
  Flesheng: ['THE STRING FROM THE SKY ISLANDS SINKS INTO THE GROUND HERE, AND THE GROUND TWITCHES.', 'THE WORLD IS ALIVE, AND IT FEELS THE STRING TOO.'],
  Corona: ['THE STRING FROM THE LIVING GROUND RUNS IN THROUGH THE MUSCLE, INTO THE GIANT\'S HEART.', 'IT BEATS TO THE TUNE OF SOMETHING ELSE.'],
  Derma: ['THE STRING FROM THE HEART LIES ACROSS THE SKIN LIKE A HAIR.', 'THE SKIN WATCHES YOU FOLLOW IT.'],
  Circuitra: ['THE STRING FROM THE SKIN IS PLUGGED INTO THE MACHINE LIKE A CABLE.', 'THE MACHINE WAS LISTENING TO SOMETHING. IT HAS STOPPED.'],
  Osseon: ['THE MACHINE\'S STRING IS WOUND ROUND A RIB OF THE BONE WORLD.', 'THE LACUNARI WERE TIED TO IT FOR LONGER THAN THEY CAN SAY.'],
  Tempus: ['THE STRING FROM THE MACHINE GOES SLACK AT THE FIRST CLOCK, AND STAYS THERE.', 'IT HAS BEEN PULLING AT THE SAME MINUTE FOR A VERY LONG TIME.'],
  Empyrean: ['EVERY STRING YOU FOLLOWED MEETS HERE, IN ONE HAND, ABOVE THE LAST CLOUD.', 'THE HAND IS WAITING FOR YOU TO ARRIVE.'],
};

const say = (p, text) => { p.notice = text; p.noticeId = (p.noticeId ?? 0) + 1; };
const strings = state => (state.progress.strings ??= []);

/** The ship lifts off a finished world: the string in your hands points on. */
export function leaving(state, name) {
  const got = strings(state);
  if (!got.includes(name)) got.push(name);
  const text = LEAVING[name];
  if (!text || state.school) return;
  const n = got.filter(p => PLANETS.includes(p)).length;
  for (const p of Object.values(state.players)) if (!p.bot) say(p, `${text}   (STRING ${n} OF ${PLANETS.length - 1})`);
}

/** The ship comes down on a world: the first time, say where its end of the string came from. */
export function arriving(state, name) {
  const seen = (state.progress.arrived ??= []);
  if (seen.includes(name) || !ARRIVING[name] || state.school) return;
  seen.push(name);
  for (const p of Object.values(state.players)) if (!p.bot) p.talk = { n: (p.talk?.n ?? 0) + 1, lines: [...ARRIVING[name]] };
}