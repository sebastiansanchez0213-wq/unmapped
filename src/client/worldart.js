// How each planet in sim/worlds.js looks: paint(g, ws, cx, cy, clock, viewer), and `shade` for what falls over the
// view of someone standing outside, `over` for what covers each person standing on it, and for planets with their own
// controls, `input` and `hud`.

import { standingWild } from './wildlife.js';
import { standingHaul } from './haulart.js';
import { paintProving, standingProving, shadeProving } from './provingart.js';
import { indoorsOf } from './indoorsart.js';
import { standingCurios } from './curioart.js';
import { paintDerma, shadeDerma } from './dermaart.js';
import { storyThings, patches } from './parasiteart.js';
import { ARENA as WORMS } from '../sim/parasite.js';
import { standingBeasts } from './dermabeastart.js';
import { standingFolk } from './folkart.js';
import { standingSwarm } from './dermaswarm.js';
import { paintLethe, shadeLethe, bannerLethe } from './letheart.js';
import { standingDread } from './lethedread.js';
import { paintHollow, overHollow, shadeHollow, bannerHollow } from './hollowart.js';
import { paintNull, overNull, shadeNull } from './nullart.js';
import { paintCircuit, standingCircuit, shadeCircuit } from './circuitart.js';
import { paintGambit, overGambit, shadeGambit, inputGambit, hudGambit } from './gambitart.js';
import { paintCorona, underCorona, overCorona, inputCorona, hudCorona, mapUp } from './coronaart.js';
import { standingSpider, lookSpider } from './stiltspider.js';
import { paintVigil, underVigil, overVigil, shadeVigil, hudVigil } from './vigilart.js';
import { paintFlesheng, overFlesheng, shadeFlesheng, inputFlesheng, hudFlesheng, fleshMapUp } from './fleshengart.js';
import { paintEmpyrean, shadeEmpyrean, bannerEmpyrean, hudEmpyrean, cameraEmpyrean } from './empyreanart.js';
import { standingBones } from './bonelandart.js';
import { standingFauna } from './fauna.js';
import { paintTempus, shadeTempus, inputTempus, hudTempus, tempusMapUp, standingTempus, overTempus } from './tempusart.js';
import { paintOsseon, standingPosts, underOsseon, ridingOsseon, overOsseon, shadeOsseon, bannerOsseon, inputOsseon, hudOsseon, osseonMapUp } from './osseonart.js';
import { paintWilds } from './wildsart.js';
import { paintSwarm, standingBots, shadeSwarm, bannerSwarm } from './swarmart.js';
import { standingEmpyrean, hudBiome } from './empyreanwild.js';
import { standingCity } from './cityart.js';
import { standingFight } from './gatefightart.js';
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
import { artTest, bindArt } from './testart.js';
import { paintStorm, standingStorm, ridingStorm, underStorm, overStorm, bannerStorm, inputStorm, hudStorm, stormMapUp, cameraStorm, shadeStorm } from './stormart.js';


import { NEW_ART } from './newart.js';

export const ART = {
  ...NEW_ART, // (each draws everything of its own world)
  Test: artTest,
  Proving: { paint: paintProving, standing: standingProving, shade: shadeProving },
  Stormloom: { paint: paintStorm, standing: standingStorm, riding: ridingStorm, under: underStorm, over: overStorm, banner: bannerStorm, input: inputStorm, hud: hudStorm, captures: stormMapUp, camera: cameraStorm, shade: shadeStorm },
  Derma: {
    paint: paintDerma, shade: shadeDerma, banner: ws => (ws.parasiteBeaten || ws.tale?.old ? `ODDITIES ${ws.odd.filter(Boolean).length} / 9` : `TUNNELS SHUT ${ws.tale?.shut.filter(Boolean).length ?? 0} / 4`),
    camera: (ws, p) => (ws.worm && p.worm ? { x: WORMS.x, y: WORMS.y + 28 } : null), over: (g, o, x, y, ws) => patches(g.ctx, ws, o, x, y),
    standing: (g, ws, cx, cy, clock, viewer, keep) => ws.worm ? storyThings(g.ctx, ws, cx, cy, clock, viewer) : [...standingBeasts(g, ws, cx, cy, clock, viewer), ...storyThings(g.ctx, ws, cx, cy, clock, viewer),
      ...standingFolk('Derma', g, ws, cx, cy, clock, viewer, keep), ...standingSwarm(g, cx, cy, clock, viewer, keep), ...standingCurios('Derma', g, ws, cx, cy, clock, viewer, keep)],
  },
  Lethe: {
    paint: paintLethe, shade: shadeLethe, banner: bannerLethe,
    standing: (g, ws, cx, cy, clock, viewer, keep) => [...standingFolk('Lethe', g, ws, cx, cy, clock, viewer, keep),
      ...standingWild('Lethe', g, ws, cx, cy, clock, viewer, keep), ...standingDread(g, cx, cy, clock, viewer, keep), ...standingCurios('Lethe', g, ws, cx, cy, clock, viewer, keep)],
  },
  Doodlum: { paint: wild('Doodlum', paintDoodlum), shade: shadeDoodlum, banner: bannerDoodlum, input: inputDoodlum, hud: hudDoodlum },
  Hollowhall: { paint: paintHollow, over: overHollow, shade: shadeHollow, banner: bannerHollow },
  Circuitra: { paint: paintCircuit, standing: standingCircuit, shade: shadeCircuit },
  Null: { paint: paintNull, over: overNull, shade: shadeNull },
  Gambit: { paint: wild('Gambit', paintGambit), over: overGambit, shade: shadeGambit, input: inputGambit, hud: hudGambit },
  Corona: { paint: paintCorona, standing: standingSpider, look: lookSpider, under: underCorona, over: overCorona, input: inputCorona, hud: hudCorona, captures: mapUp },
  Vigil: { paint: paintVigil, under: underVigil, over: overVigil, shade: shadeVigil, hud: hudVigil },
  Flesheng: { paint: paintFlesheng, over: overFlesheng, shade: shadeFlesheng, input: inputFlesheng, hud: hudFlesheng, captures: fleshMapUp },
  Empyrean: {
    paint: paintEmpyrean, standing: (g, ws, cx, cy, clock, viewer) => { const out = standingEmpyrean(g, ws, cx, cy, clock, viewer); return viewer?.gate ? standingFight(ws).map(o => ({ ...o, draw: () => o.draw(g.ctx) })) : viewer?.puppet ? out : out.concat(standingCity(g, ws, cx, cy, clock)); }, shade: shadeEmpyrean, banner: bannerEmpyrean,
    hud: (g, ws) => { hudEmpyrean(g, ws); hudBiome(g); }, camera: cameraEmpyrean,
  },
  Tempus: { paint: paintTempus, standing: (g, ws, cx, cy, clock, viewer, ...rest) => [...standingTempus(g, ws, cx, cy, clock, viewer, ...rest), ...standingFauna('Tempus', g, ws, cx, cy, clock, viewer)], over: overTempus, shade: shadeTempus, input: inputTempus, hud: hudTempus, captures: tempusMapUp },
  Swarm: { paint: paintSwarm, standing: standingBots, shade: shadeSwarm, banner: bannerSwarm },
  Osseon: { standing: (g, ws, cx, cy, clock, viewer) => [...standingTowns(g, ws, cx, cy, clock, viewer), ...standingSoul(g, ws, cx, cy, clock), ...standingBones(g, ws, cx, cy, clock, viewer), ...standingPosts(g, cx, cy, clock), ...standingFauna('Osseon', g, ws, cx, cy, clock, viewer)], paint: paintOsseon, under: underOsseon, riding: ridingOsseon, over: overOsseon, shade: shadeOsseon, banner: bannerOsseon, input: inputOsseon, hud: hudOsseon, captures: osseonMapUp },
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
bindArt(ART);
