// THE SILENT BELL: what happens in Gloamhold before the south gate will open and let you onto Route 1.
// Each step: where it happens (a building's name, or a park's number), what the notepad says, who speaks and what
// they say. A step with `fight` is somebody waiting in a park who attacks when you come near.

import { SQUARE, ACROSS, DOWN, PARKS, DOORS } from './gloamhold.js';
import { CITIES } from './data.js';

export const STEPS = [
  { door: 'TOWN HALL', goal: 'SEE THE ELDER AT THE TOWN HALL', lines: [
    'ELDER MOWE: You. From the sky. Did you hear it this morning?',
    'ELDER MOWE: No. Nobody did. The great bell did not ring.',
    'ELDER MOWE: While it rings, the thing under the sand stays asleep. Please... go to the chapel and look.'] },
  { door: 'THE CHAPEL', goal: 'LOOK AT THE BELL IN THE CHAPEL', lines: [
    'SISTER VELL: Look up. The bell is there. Its tongue is not.',
    'SISTER VELL: Somebody climbed up in the night and took it, and left sand all down my stairs.',
    'SISTER VELL: Climbing is thirsty work. Ask at the tavern.'] },
  { door: 'THE TAVERN', goal: 'ASK QUESTIONS AT THE TAVERN', lines: [
    'BARKEEP ODDO: A stranger in a grey hood? Carrying a sack that went CLANK?',
    'BARKEEP ODDO: Paid me in sand. SAND. Then asked where the old books are kept.',
    'BARKEEP ODDO: I told him the library. I have been regretting it ever since.'] },
  { door: 'THE LIBRARY', goal: 'FOLLOW THE STRANGER TO THE LIBRARY', lines: [
    'LIBRARIAN NEE: He tore a page out of my oldest book. I screamed, very quietly.',
    'LIBRARIAN NEE: The page was called HOW TO WAKE THE SOULMAW.',
    'LIBRARIAN NEE: He ran for Moth Green, in the north-west. He has friends in the long grass.'] },
  { park: 0, goal: 'SEARCH MOTH GREEN', who: 'HOODED LOOKOUT', fight: [['drift', 1]], lines: [
    'HOODED LOOKOUT: You did not see me. You are going to un-see me right now!'], after: [
    'HOODED LOOKOUT: Fine! He is hungry, all right? He ordered bread from the bakery. FORTY loaves.'] },
  { door: 'THE BAKERY', goal: 'ASK THE BAKER ABOUT FORTY LOAVES', heal: true, lines: [
    'BAKER PUDD: Forty loaves! Delivered to Sweepers Field, south of the square. For ONE man.',
    'BAKER PUDD: If you are going to have words with him, eat something first.',
    'YOUR TEAM IS FED AND HEALED.'] },
  { park: 5, goal: 'CONFRONT THE THIEF IN SWEEPERS FIELD', who: 'THE HUSH', fight: [['wick', 2], ['drift', 2]], lines: [
    'THE HUSH: One ring of that bell and it sleeps another hundred years.',
    'THE HUSH: I have waited long enough to see it. You are not ringing anything!'], after: [
    'THE HUSH: Take it, then. Take the stupid tongue.',
    'THE HUSH: It is already stirring, you know. I read it the page last night.',
    'YOU GOT THE BELL TONGUE.'] },
  { door: 'THE CHAPEL', goal: 'BRING THE BELL TONGUE TO THE CHAPEL', lines: [
    'SISTER VELL: You have it! Hold the ladder...',
    'B O N G .   B O N G .   B O N G .',
    'SISTER VELL: Hear that? But it rang a day late. Something under the sand heard the silence.',
    'SISTER VELL: Someone must go south and see. Warden Ohm will not open the gate to just anyone. Go to the Bell Trial.'] },
  { door: 'BELL TRIAL', trial: true, goal: 'WIN THE BELL SEAL FROM WARDEN OHM' },
];

export const OVER = STEPS.length;
/** How far through the story this roster is. Anybody who already holds a seal has been through it. */
export const chapter = o => (o.seals.length ? OVER : o.story ?? 0);

const c = CITIES[0];
const px = i => Math.round(c.x - ACROSS * SQUARE / 2 + i * SQUARE), py = j => Math.round(c.y - DOWN * SQUARE / 2 + j * SQUARE);
/** The spot a step happens at: a building's doorstep, or where somebody waits in a park. */
export function spotOf(step) {
  const s = STEPS[step];
  if (!s) return null;
  if (s.park !== undefined) { const [, left, top, , bottom] = PARKS[s.park]; return { x: px(left) + 230, y: Math.round((py(top) + py(bottom)) / 2) }; }
  const [kind, i, j] = DOORS.find(d => d[3] === s.door);
  return { x: px(i), y: py(j) + ({ trial: 360, shop: 300, rest: 300, civic: 370 }[kind]) / 2 + 40 };
}

/** The barred gate at the bottom of town. */
export const SOUTH_GATE = { x: c.x, y: py(DOWN) + 110, ux: 0, uy: 1, need: 'story', route: 0, t: 0 };
