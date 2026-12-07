// How each planet in sim/worlds.js looks: paint(g, ws, cx, cy, clock, viewer), and `shade` for what falls over the
// view of someone standing outside, `over` for what covers each person standing on it, and for planets with their own
// controls, `input` and `hud`.

import { paintCorridor, shadeCorridor } from './corridorart.js';
import { standingWild } from './wildlife.js';
import { standingHaul } from './haulart.js';
import { standingCurios } from './curioart.js';
import { standingBrutes } from './dermabruteart.js';
import { paintMire, shadeMire, overMire } from './mireart.js';
import { paintMidden, shadeMidden, overMidden } from './middenart.js';
import { paintDerma, shadeDerma } from './dermaart.js';
import { standingBeasts } from './dermabeastart.js';
import { standingFolk, standingPeaks } from './folkart.js';
import { standingSwarm } from './dermaswarm.js';
import { paintLethe, shadeLethe, bannerLethe } from './letheart.js';
import { standingDread } from './lethedread.js';
import { paintLoom } from './loomart.js';
import { paintMurmur, shadeMurmur, inputMurmur } from './murmurart.js';
import { paintHollow, overHollow, shadeHollow, bannerHollow } from './hollowart.js';
import { paintNull, overNull, shadeNull } from './nullart.js';
import { paintCircuit, shadeCircuit } from './circuitart.js';
import { paintTesseron, overTesseron, shadeTesseron, inputTesseron } from './tesseronart.js';
import { paintGambit, overGambit, shadeGambit, inputGambit, hudGambit } from './gambitart.js';
import { paintCorona, underCorona, overCorona, inputCorona, hudCorona, mapUp } from './coronaart.js';
import { paintVigil, underVigil, overVigil, shadeVigil, hudVigil } from './vigilart.js';
import { paintFlesheng, overFlesheng, shadeFlesheng, inputFlesheng, hudFlesheng, fleshMapUp } from './fleshengart.js';
import { paintEmpyrean, shadeEmpyrean, bannerEmpyrean, hudEmpyrean, cameraEmpyrean } from './empyreanart.js';
import { paintTempus, shadeTempus, inputTempus, hudTempus, tempusMapUp, standingTempus } from './tempusart.js';
import { paintOsseon, underOsseon, ridingOsseon, overOsseon, shadeOsseon, bannerOsseon, inputOsseon, hudOsseon, osseonMapUp } from './osseonart.js';
import { paintWilds } from './wildsart.js';
import { paintSlant, standingSlant, bannerSlant, shadeSlant } from './slantart.js';
import { paintFoldrock, standingFoldrock, bannerFoldrock } from './foldrockart.js';
import { paintSwarm, standingBots, shadeSwarm, bannerSwarm } from './swarmart.js';
import { standingEmpyrean, hudBiome } from './empyreanwild.js';
import { endWash } from './doodletint.js';
import { paintDoodlum, shadeDoodlum, bannerDoodlum, inputDoodlum, hudDoodlum } from './doodleart.js';

/** A planet's own ground, then its rocks and animals. */
const wild = (name, paint) => (g, ws, cx, cy, clock, viewer) => {
  paint(g, ws, cx, cy, clock, viewer);
  if (!viewer || viewer.gambitRoom === undefined || viewer.gambitRoom === null) paintWilds(name, g, ws, cx, cy, clock);
  if (name === 'Doodlum') endWash(g);
};

export const ART = {
  Corridor: { paint: paintCorridor, shade: shadeCorridor, banner: ws => (ws.loops > 0 ? `LOOP ${ws.loops}` : null) },
  Mire: {
    paint: paintMire, shade: shadeMire, over: overMire,
    standing: (g, ws, cx, cy, clock, viewer, keep) => [...standingWild('Mire', g, ws, cx, cy, clock, viewer, keep), ...standingCurios('Mire', g, ws, cx, cy, clock, viewer, keep)],
  },
  Midden: {
    paint: paintMidden, shade: shadeMidden, over: overMidden,
    standing: (g, ws, cx, cy, clock, viewer, keep) => [...standingPeaks(g, cx, cy), ...standingFolk('Midden', g, ws, cx, cy, clock, viewer, keep),
      ...standingWild('Midden', g, ws, cx, cy, clock, viewer, keep), ...standingCurios('Midden', g, ws, cx, cy, clock, viewer, keep)],
  },
  Derma: {
    paint: paintDerma, shade: shadeDerma, banner: ws => `ODDITIES ${ws.odd.filter(Boolean).length} / 9`,
    standing: (g, ws, cx, cy, clock, viewer, keep) => [...standingBeasts(g, ws, cx, cy, clock, viewer), ...standingBrutes(g, ws, cx, cy, clock, viewer),
      ...standingFolk('Derma', g, ws, cx, cy, clock, viewer, keep), ...standingSwarm(g, cx, cy, clock, viewer, keep), ...standingCurios('Derma', g, ws, cx, cy, clock, viewer, keep)],
  },
  Lethe: {
    paint: paintLethe, shade: shadeLethe, banner: bannerLethe,
    standing: (g, ws, cx, cy, clock, viewer, keep) => [...standingFolk('Lethe', g, ws, cx, cy, clock, viewer, keep),
      ...standingWild('Lethe', g, ws, cx, cy, clock, viewer, keep), ...standingDread(g, cx, cy, clock, viewer, keep), ...standingCurios('Lethe', g, ws, cx, cy, clock, viewer, keep)],
  },
  Loom: { paint: paintLoom, banner: ws => `SPOOLS ${ws.spool.filter(Boolean).length} / 3` },
  Murmur: { paint: paintMurmur, shade: shadeMurmur, input: inputMurmur },
  Doodlum: { paint: wild('Doodlum', paintDoodlum), shade: shadeDoodlum, banner: bannerDoodlum, input: inputDoodlum, hud: hudDoodlum },
  Hollowhall: { paint: paintHollow, over: overHollow, shade: shadeHollow, banner: bannerHollow },
  Circuitra: { paint: wild('Circuitra', paintCircuit), shade: shadeCircuit },
  Null: { paint: paintNull, over: overNull, shade: shadeNull },
  Gambit: { paint: wild('Gambit', paintGambit), over: overGambit, shade: shadeGambit, input: inputGambit, hud: hudGambit },
  Tesseron: { paint: paintTesseron, over: overTesseron, shade: shadeTesseron, input: inputTesseron },
  Corona: { paint: paintCorona, under: underCorona, over: overCorona, input: inputCorona, hud: hudCorona, captures: mapUp },
  Vigil: { paint: paintVigil, under: underVigil, over: overVigil, shade: shadeVigil, hud: hudVigil },
  Flesheng: { paint: paintFlesheng, over: overFlesheng, shade: shadeFlesheng, input: inputFlesheng, hud: hudFlesheng, captures: fleshMapUp },
  Empyrean: {
    paint: paintEmpyrean, standing: standingEmpyrean, shade: shadeEmpyrean, banner: bannerEmpyrean,
    hud: (g, ws) => { hudEmpyrean(g, ws); hudBiome(g); }, camera: cameraEmpyrean,
  },
  Tempus: { paint: paintTempus, standing: standingTempus, shade: shadeTempus, input: inputTempus, hud: hudTempus, captures: tempusMapUp },
  Slant: { paint: paintSlant, standing: standingSlant, banner: bannerSlant, shade: shadeSlant },
  Foldrock: { paint: paintFoldrock, standing: standingFoldrock, banner: bannerFoldrock },
  Swarm: { paint: paintSwarm, standing: standingBots, shade: shadeSwarm, banner: bannerSwarm },
  Osseon: { paint: paintOsseon, under: underOsseon, riding: ridingOsseon, over: overOsseon, shade: shadeOsseon, banner: bannerOsseon, input: inputOsseon, hud: hudOsseon, captures: osseonMapUp },
};

// every planet also shows the survey stations of the Long Haul (sim/haul.js)
for (const name of Object.keys(ART)) {
  const own = ART[name].standing;
  ART[name].standing = (g, ws, cx, cy, clock, viewer, keep) => [...(own?.(g, ws, cx, cy, clock, viewer, keep) ?? []), ...standingHaul(name, g, ws, cx, cy, clock, viewer)];
}
