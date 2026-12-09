// The planets you can walk on, besides Primer (which has its own lessons in primer.js).

import { withCurios } from './curios.js';
import { derma } from './derma.js';
import { circuitra } from './circuitra.js';
import { corona } from './corona.js';
import { vigil } from './vigil.js';
import { flesheng } from './flesheng.js';
import { empyrean } from './empyrean.js';
import { tempus } from './tempus.js';
import { withWilds } from './wilds.js';
import { withFolk } from './folk.js';
import { osseon } from './osseon.js';
import { withBoneRoads } from './osseonquest.js';
import { withTimeRoads } from './tempusquest.js';
import { withDermaCity } from './dermacity.js';
import { withLongCircuit } from './circuitraquest.js';
import { withTame } from './tame.js';
import { withHaul } from './haul.js';
import { withDeep } from './deep.js';
import { FLESH_DEEP } from './fleshdeep.js';
import { CORONA_DEEP } from './coronadeep.js';
import { VIGIL_DEEP } from './vigildeep.js';

// Every planet below gets its survey stations (haul.js) from the line after the list: nothing to do for a new planet.
const PLAIN = { Derma: withCurios('Derma', withFolk('Derma', derma)),
Circuitra: withWilds('Circuitra', circuitra), Corona: withDeep('Corona', withTame('Corona', corona), CORONA_DEEP), Vigil: withDeep('Vigil', vigil, VIGIL_DEEP), Flesheng: withDeep('Flesheng', flesheng, FLESH_DEEP), Empyrean: empyrean, Tempus: withTame('Tempus', tempus), Osseon: withTame('Osseon', osseon) };
// the second-round quest kit wraps (kept off the long line above so that nobody's edit of it clashes)
PLAIN.Osseon = withBoneRoads(PLAIN.Osseon);
PLAIN.Tempus = withTimeRoads(PLAIN.Tempus);
PLAIN.Derma = withDermaCity(PLAIN.Derma);
PLAIN.Circuitra = withLongCircuit(PLAIN.Circuitra);
export const WORLDS = Object.fromEntries(Object.entries(PLAIN).map(([name, spec]) => [name, withHaul(name, spec)]));

/** The names the level system counts: a level opens when the built planets below it are finished. */
export const BUILT = new Set(['Primer', ...Object.keys(WORLDS)]);

