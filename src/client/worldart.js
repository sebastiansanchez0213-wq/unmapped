// How each planet in sim/worlds.js looks: paint(g, ws, cx, cy, clock, viewer), and `shade` for what falls over the
// view of someone standing outside, `over` for what covers each person standing on it, and for planets with their own
// controls, `input` and `hud`.

import { standingWild } from './wildlife.js';
import { standingHaul } from './haulart.js';
import { standingDeep } from './questart.js';
import { standingQuest } from './kitart.js';
import { standingCity } from './cityart.js';
import { standingCurios } from './curioart.js';
import { standingBrutes } from './dermabruteart.js';
import { paintDerma, shadeDerma } from './dermaart.js';
import { standingBeasts } from './dermabeastart.js';
import { standingFolk } from './folkart.js';
import { standingDeeper } from './deeperart.js';
import { standingSwarm } from './dermaswarm.js';
import { paintCircuit, shadeCircuit } from './circuitart.js';
import { paintCorona, underCorona, overCorona, inputCorona, hudCorona, mapUp } from './coronaart.js';
import { paintVigil, underVigil, overVigil, shadeVigil, hudVigil } from './vigilart.js';
import { paintFlesheng, overFlesheng, shadeFlesheng, inputFlesheng, hudFlesheng, fleshMapUp } from './fleshengart.js';
import { paintEmpyrean, shadeEmpyrean, bannerEmpyrean, hudEmpyrean, cameraEmpyrean } from './empyreanart.js';
import { paintTempus, shadeTempus, inputTempus, hudTempus, tempusMapUp, standingTempus } from './tempusart.js';
import { paintOs3, standingOs3, underOs3, shadeOs3 } from './os3art.js';
import { inputOs3, hudOs3, capturesOs3 } from './os3ui.js';
import { paintWilds } from './wildsart.js';
import { standingEmpyrean, hudBiome } from './empyreanwild.js';

/** A planet's own ground, then its rocks and animals. */
const wild = (name, paint) => (g, ws, cx, cy, clock, viewer) => {
  paint(g, ws, cx, cy, clock, viewer);
  if (!viewer || viewer.gambitRoom === undefined || viewer.gambitRoom === null) paintWilds(name, g, ws, cx, cy, clock);
};

export const ART = {
  Derma: {
    paint: paintDerma, shade: shadeDerma, banner: ws => `ODDITIES ${ws.odd.filter(Boolean).length} / 9`,
    standing: (g, ws, cx, cy, clock, viewer, keep) => [...standingBeasts(g, ws, cx, cy, clock, viewer), ...standingBrutes(g, ws, cx, cy, clock, viewer),
      ...standingFolk('Derma', g, ws, cx, cy, clock, viewer, keep), ...standingSwarm(g, cx, cy, clock, viewer, keep), ...standingCurios('Derma', g, ws, cx, cy, clock, viewer, keep), ...standingDeeper('Derma', g, ws, cx, cy, clock, viewer)],
  },
  Circuitra: { paint: wild('Circuitra', paintCircuit), shade: shadeCircuit },
  Corona: { paint: paintCorona, under: underCorona, over: overCorona, input: inputCorona, hud: hudCorona, captures: mapUp },
  Vigil: { paint: paintVigil, under: underVigil, over: overVigil, shade: shadeVigil, hud: hudVigil },
  Flesheng: { paint: paintFlesheng, over: overFlesheng, shade: shadeFlesheng, input: inputFlesheng, hud: hudFlesheng, captures: fleshMapUp },
  Empyrean: {
    paint: paintEmpyrean, standing: standingEmpyrean, shade: shadeEmpyrean, banner: bannerEmpyrean,
    hud: (g, ws) => { hudEmpyrean(g, ws); hudBiome(g); }, camera: cameraEmpyrean,
  },
  Tempus: { paint: paintTempus, standing: standingTempus, shade: shadeTempus, input: inputTempus, hud: hudTempus, captures: tempusMapUp },
  Osseon: { paint: paintOs3, standing: standingOs3, under: underOs3, shade: shadeOs3, input: inputOs3, hud: hudOs3, captures: capturesOs3, fighting: p => p.os?.mode === 'BATTLE' || p.os?.mode === 'ENCOUNTER', full: p => p.os?.mode === 'BATTLE' || p.os?.mode === 'ENCOUNTER' || capturesOs3() },
};

// every planet also shows the survey stations of the Long Haul (sim/haul.js)
for (const name of Object.keys(ART)) {
  const own = ART[name].standing;
  ART[name].standing = (g, ws, cx, cy, clock, viewer, keep) => [...(own?.(g, ws, cx, cy, clock, viewer, keep) ?? []), ...standingDeep(name, g, ws, cx, cy, clock, viewer, keep), ...standingHaul(name, g, ws, cx, cy, clock, viewer), ...standingQuest(name, g, ws, cx, cy, clock, viewer), ...standingCity(name, g, ws, cx, cy, clock, viewer)];
}


