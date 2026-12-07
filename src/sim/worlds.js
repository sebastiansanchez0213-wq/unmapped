// The planets you can walk on, besides Primer (which has its own lessons in primer.js).

import { corridor } from './corridor.js';
import { mire } from './mire.js';
import { withCurios } from './curios.js';
import { midden } from './midden.js';
import { derma } from './derma.js';
import { lethe } from './lethe.js';
import { loom } from './loom.js';
import { murmur } from './murmur.js';
import { doodlum } from './doodlum.js';
import { hollowhall } from './hollowhall.js';
import { circuitra } from './circuitra.js';
import { nullWorld } from './null.js';
import { tesseron } from './tesseron.js';
import { gambit } from './gambit.js';
import { corona } from './corona.js';
import { vigil } from './vigil.js';
import { flesheng } from './flesheng.js';
import { empyrean } from './empyrean.js';
import { tempus } from './tempus.js';
import { withWilds } from './wilds.js';
import { withFolk } from './folk.js';
import { osseon } from './osseon.js';
import { withTame } from './tame.js';
import { swarm } from './swarm.js';
import { slant } from './slant.js';
import { foldrock } from './foldrock.js';
import { withHaul } from './haul.js';

// Every planet below gets its survey stations (haul.js) from the line after the list: nothing to do for a new planet.
const PLAIN = { Corridor: corridor, Mire: withCurios('Mire', mire), Midden: withCurios('Midden', withFolk('Midden', midden)), Derma: withCurios('Derma', withFolk('Derma', derma)),
Lethe: withCurios('Lethe', withFolk('Lethe', lethe)), Loom: loom, Murmur: murmur, Doodlum: withWilds('Doodlum', doodlum), Hollowhall: hollowhall, Circuitra: withWilds('Circuitra', circuitra), Null: withTame('Null', nullWorld), Tesseron: tesseron, Gambit: withWilds('Gambit', gambit), Corona: withTame('Corona', corona), Vigil: vigil, Flesheng: flesheng, Empyrean: empyrean, Tempus: withTame('Tempus', tempus), Osseon: withTame('Osseon', osseon), Swarm: swarm, Slant: slant, Foldrock: foldrock };
export const WORLDS = Object.fromEntries(Object.entries(PLAIN).map(([name, spec]) => [name, withHaul(name, spec)]));

/** The names the level system counts: a level opens when the built planets below it are finished. */
export const BUILT = new Set(['Primer', ...Object.keys(WORLDS)]);
