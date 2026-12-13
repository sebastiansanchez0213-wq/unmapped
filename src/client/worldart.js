// How each planet in sim/worlds.js looks: paint(g, ws, cx, cy, clock, viewer), and `shade` for what falls over the
// view of someone standing outside, `over` for what covers each person standing on it, and for planets with their own
// controls, `input` and `hud`.

import { standingWild } from './wildlife.js';
import { standingHaul } from './haulart.js';
import { paintAuction, standingAuction, shadeAuction } from './auctionart.js';
import { bookInput, bookHud, bookOpen } from './auctionextra.js';
import { hallInput, hallHud, hallOpen } from './exchangeart.js';
import { albumInput, albumHud, albumOpen, albumTakes } from './findart.js';
import { roomOf } from '../sim/auction.js';
import { inHall } from '../sim/exchange.js';
import { paintProving, standingProving, shadeProving } from './provingart.js';
import { indoorsOf } from './indoorsart.js';
import { standingCurios } from './curioart.js';
import { standingBrutes } from './dermabruteart.js';
import { paintDerma, shadeDerma } from './dermaart.js';
import { standingBeasts } from './dermabeastart.js';
import { standingFolk } from './folkart.js';
import { standingSwarm } from './dermaswarm.js';
import { paintLethe, shadeLethe, bannerLethe } from './letheart.js';
import { standingDread } from './lethedread.js';
import { paintHollow, overHollow, shadeHollow, bannerHollow } from './hollowart.js';
import { paintNull, overNull, shadeNull } from './nullart.js';
import { paintCircuit, shadeCircuit } from './circuitart.js';
import { paintGambit, overGambit, shadeGambit, inputGambit, hudGambit } from './gambitart.js';
import { paintCorona, underCorona, overCorona, inputCorona, hudCorona, mapUp } from './coronaart.js';
import { paintVigil, underVigil, overVigil, shadeVigil, hudVigil } from './vigilart.js';
import { paintFlesheng, overFlesheng, shadeFlesheng, inputFlesheng, hudFlesheng, fleshMapUp } from './fleshengart.js';
import { paintEmpyrean, shadeEmpyrean, bannerEmpyrean, hudEmpyrean, cameraEmpyrean } from './empyreanart.js';
import { paintTempus, shadeTempus, inputTempus, hudTempus, tempusMapUp, standingTempus } from './tempusart.js';
import { paintOsseon, underOsseon, ridingOsseon, overOsseon, shadeOsseon, bannerOsseon, inputOsseon, hudOsseon, osseonMapUp } from './osseonart.js';
import { paintWilds } from './wildsart.js';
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

import { standingTowns } from './towns/townart.js';
import { standingSoul } from './soulreachart.js';
import { withMap } from './genericmap.js';
import { paintStorm, standingStorm, ridingStorm, underStorm, overStorm, bannerStorm, inputStorm, hudStorm, stormMapUp } from './stormart.js';

export const ART = {
  Proving: { paint: paintProving, standing: standingProving, shade: shadeProving },
  Auction: { takes: albumTakes, paint: paintAuction, standing: standingAuction, shade: shadeAuction, input: a => { bookInput(a); hallInput(a); albumInput(a); }, page: (g, state) => { bookHud(g, state); hallHud(g, state); albumHud(g, state); }, captures: () => bookOpen() || hallOpen() || albumOpen() },
  Stormloom: { paint: paintStorm, standing: standingStorm, riding: ridingStorm, under: underStorm, over: overStorm, banner: bannerStorm, input: inputStorm, hud: hudStorm, captures: stormMapUp },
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
  Doodlum: { paint: wild('Doodlum', paintDoodlum), shade: shadeDoodlum, banner: bannerDoodlum, input: inputDoodlum, hud: hudDoodlum },
  Hollowhall: { paint: paintHollow, over: overHollow, shade: shadeHollow, banner: bannerHollow },
  Circuitra: { paint: wild('Circuitra', paintCircuit), shade: shadeCircuit },
  Null: { paint: paintNull, over: overNull, shade: shadeNull },
  Gambit: { paint: wild('Gambit', paintGambit), over: overGambit, shade: shadeGambit, input: inputGambit, hud: hudGambit },
  Corona: { paint: paintCorona, under: underCorona, over: overCorona, input: inputCorona, hud: hudCorona, captures: mapUp },
  Vigil: { paint: paintVigil, under: underVigil, over: overVigil, shade: shadeVigil, hud: hudVigil },
  Flesheng: { paint: paintFlesheng, over: overFlesheng, shade: shadeFlesheng, input: inputFlesheng, hud: hudFlesheng, captures: fleshMapUp },
  Empyrean: {
    paint: paintEmpyrean, standing: standingEmpyrean, shade: shadeEmpyrean, banner: bannerEmpyrean,
    hud: (g, ws) => { hudEmpyrean(g, ws); hudBiome(g); }, camera: cameraEmpyrean,
  },
  Tempus: { paint: paintTempus, standing: standingTempus, shade: shadeTempus, input: inputTempus, hud: hudTempus, captures: tempusMapUp },
  Swarm: { paint: paintSwarm, standing: standingBots, shade: shadeSwarm, banner: bannerSwarm },
  Osseon: { standing: (g, ws, cx, cy, clock, viewer) => [...standingTowns(g, ws, cx, cy, clock, viewer), ...standingSoul(g, ws, cx, cy, clock)], paint: paintOsseon, under: underOsseon, riding: ridingOsseon, over: overOsseon, shade: shadeOsseon, banner: bannerOsseon, input: inputOsseon, hud: hudOsseon, captures: osseonMapUp },
};

// every planet gets the M map: its own if it has one, otherwise one sampled from where the ground is solid
for (const name of Object.keys(ART)) if (name !== 'Gambit' && name !== 'Doodlum') ART[name] = withMap(name, ART[name]);

// every planet also shows the survey stations of the Long Haul (sim/haul.js)
for (const name of Object.keys(ART)) {
  const own = ART[name].standing;
  ART[name].standing = (g, ws, cx, cy, clock, viewer, keep, state) => [...(own?.(g, ws, cx, cy, clock, viewer, keep, state) ?? []), ...standingHaul(name, g, ws, cx, cy, clock, viewer)];
}

// the houses you can walk into (sim/indoors.js): last, so that nothing else is drawn in there
for (const name of ['Osseon', 'Tempus']) ART[name] = indoorsOf(ART[name]);
