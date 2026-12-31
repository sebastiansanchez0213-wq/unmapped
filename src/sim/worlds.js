// The planets you can walk on, besides Primer (which has its own lessons in primer.js).

import { withCurios } from './curios.js';
import { derma } from './derma.js';
import { circuitra } from './circuitra.js';
import { corona } from './corona.js';
import { flesheng } from './flesheng.js';
import { empyrean } from './empyrean.js';
import { tempus } from './tempus.js';
import { withWilds } from './wilds.js';
import { withFolk } from './folk.js';
import { osseon } from './osseon.js';
import { withTame } from './tame.js';
import { withHaul } from './haul.js';
import { stormloom } from './stormloom.js';
import { proving } from './proving.js';
import { testworld, bind } from './testworld.js';
import { withIndoors } from './indoors.js';
import { NEW_SIMS } from './newsims.js';

// Every planet below gets its survey stations (haul.js) from the line after the list: nothing to do for a new planet.
const PLAIN = { Stormloom: stormloom, Derma: withCurios('Derma', withFolk('Derma', derma)), Circuitra: withWilds('Circuitra', circuitra), Corona: withTame('Corona', corona), Flesheng: flesheng, Empyrean: empyrean, Tempus: withTame('Tempus', tempus), Osseon: withTame('Osseon', osseon) };
export const WORLDS = Object.fromEntries(Object.entries(PLAIN).map(([name, spec]) => [name, withHaul(name, spec)]));
for (const [name, look] of [['Osseon', 'bone'], ['Tempus', 'honey']]) WORLDS[name] = withIndoors(WORLDS[name], name, look); // houses you can walk into
Object.assign(WORLDS, NEW_SIMS);
WORLDS.Test = testworld; // a piece of every biome: the title screen's F menu only
bind(WORLDS);
WORLDS.Proving = proving; // the punching bag yard: admin only, on no chart

/** The names the level system counts: a level opens when the built planets below it are finished. */
export const BUILT = new Set(['Primer', ...Object.keys(WORLDS)]);

