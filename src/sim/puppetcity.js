// The city of Empyrean is the town of veldt.js now (set down there by veldtlink.js). This file keeps the few old names
// that the Puppet Master's fight (puppet.js) and hover mode ask for. No drawing, no input.

import { SITE } from './veldtmap.js';
import { toWorld, inTown } from './veldtplace.js';

/** The great hall's door, where he waits. */
export const DOOR = toWorld(SITE.hall[0], SITE.hall[1]);
/** The town gate. */
export const GATE = toWorld(SITE.gate[0], SITE.gate[1]);
export const inCity = (x, y) => inTown(x, y, 60);
/** Where a jump to a quarter sets you down: wood, band, paint, and the great hall's square. */
export const districtStart = i => toWorld(...[[3900, 5610], [5290, 3830], [7640, 5520], [SITE.hall[0], SITE.hall[1] + 100]][i]);
