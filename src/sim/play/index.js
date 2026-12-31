// The planets auto play has been taught, each a generator that does the notepad.

import { primer } from './primer.js';
import { derma } from './derma.js';
import { lethe } from './lethe.js';
import { hollowhall } from './hollowhall.js';
import { empyrean } from './empyrean.js';
import { circuitra } from './circuitra.js';
import { doodlum } from './doodlum.js';
import { vigil } from './vigil.js';
import { flesheng } from './flesheng.js';
import { nullPlanet } from './null.js';
import { gambit } from './gambit.js';
import { corona } from './corona.js';
import { tempus } from './tempus.js';
import { osseon } from './osseon.js';
import { swarm } from './swarm.js';
import { hush } from './hush.js';
import { stormAuto } from '../stormloom.js';

// Stormloom's flying is not taught: the notepad is simply filled in
function* stormPlay(h) { stormAuto(h.state.worlds.Stormloom); yield* h.wait(60); }

export const PLAYS = { Stormloom: stormPlay, Primer: primer, Derma: derma, Lethe: lethe, Hollowhall: hollowhall, Empyrean: empyrean,
  Circuitra: circuitra, Doodlum: doodlum, Vigil: vigil, Flesheng: flesheng, Null: nullPlanet,
  Gambit: gambit,
  Corona: corona, Tempus: tempus, Osseon: osseon, Swarm: swarm, Hush: hush };
