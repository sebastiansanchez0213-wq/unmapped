// THE SILENT BELL: what happens in Gloamhold before the south gate will open and let you onto Route 1.
// Each step: where it happens (a building's name, or a park's number), what the notepad says, who speaks and what
// they say. A step with `fight` is somebody waiting in a park who attacks when you come near.

import { SQUARE, ACROSS, DOWN, PARKS, DOORS } from './gloamhold.js';
import { CITIES } from './data.js';
import { RING } from '../osseon.js';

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

  // CHAPTER 2: THE ROAD SOUTH
  { at: [39800, 28400], goal: 'FOLLOW THE SAND TRAIL INTO THE EAST MEADOW', lines: [
    'CHAPTER 2: THE ROAD SOUTH',
    'Sandy footprints end in a trampled circle. Many people knelt here.',
    'A scrap of paper: THE CHOIR MEETS AGAIN IN THE FAR WEST GRASS. BRING YOUR VOICE.'] },
  { at: [30300, 31200], goal: 'FIND THE CHOIR IN THE WEST MEADOW', who: 'CHOIR SINGER', fight: [['wick', 4], ['wispbone', 4]], lines: [
    'CHOIR SINGER: La, la... oh. You are not one of us.',
    'CHOIR SINGER: The Hush was only our thief. You will not spoil the waking!'], after: [
    'CHOIR SINGER: The Cantor took a digging cart through the gatehouse. I am saying no more. La.'] },
  { door: 'THE KNUCKLE GATEHOUSE', goal: 'ASK AT THE KNUCKLE GATEHOUSE', heal: true, lines: [
    'TOLL SPEAKER NIM: A tall one in white? Came through with a cart and a lot of shovels.',
    'TOLL SPEAKER NIM: Paid the builders to dig him a hole, down at the end of the road.',
    'TOLL SPEAKER NIM: Sit. Drink something. YOUR TEAM IS HEALED.'] },

  // CHAPTER 3: THE HOLE AT THE END OF THE ROAD
  { at: [35610, 42880], goal: 'TALK TO FOREMAN BEX AT THE BUILDING SITE', lines: [
    'CHAPTER 3: THE HOLE AT THE END OF THE ROAD',
    'FOREMAN BEX: The man in white? Paid us to dig. Said it was for a cellar.',
    'FOREMAN BEX: At the bottom there is a TOOTH. As big as a house. And it is warm.',
    'FOREMAN BEX: His diggers ran off south-west with what they chipped from it.'] },
  { at: [32700, 42300], goal: 'CATCH THE DIGGERS IN THE SOUTH-WEST GRASS', who: 'CHOIR DIGGERS', fight: [['parasol', 5], ['duskhorn', 5]], lines: [
    'CHOIR DIGGERS: One chip of that tooth and it will know its way up. Hands off!'], after: [
    'CHOIR DIGGERS: The Cantor is reading the old stones in the eastern dunes. He cries when he reads them.'] },
  { at: [38650, 39600], goal: 'READ THE OLD STONES IN THE FAR EAST', lines: [
    'The stones are carved with one long story.',
    'THE SOULMAW EATS VOICES. THOSE IT SWALLOWS ARE NOT DEAD, ONLY QUIET. THE BELL SINGS IT TO SLEEP.',
    'Fresh chalk underneath: LISE, DAUGHTER OF ORREN. SEVEN YEARS QUIET. I AM COMING.'] },
  { door: 'THE KNUCKLE GATEHOUSE', goal: 'ELDER MOWE IS WAITING AT THE GATEHOUSE', heal: true, lines: [
    'ELDER MOWE: Orren is my brother. The Cantor is my brother.',
    'ELDER MOWE: It swallowed his girl. I rang the bell so it would sleep, with her still inside.',
    'ELDER MOWE: If he wakes it, it eats the whole town. Unless someone strong is standing there to beat it.',
    'ELDER MOWE: Take my hand. There. YOUR TEAM IS HEALED. Go to the Ring of Bones.'] },

  // CHAPTER 4: THE RING OF BONES
  { at: [RING[0] + 20, RING[1] + 430], big: true, goal: 'STOP THE CANTOR AT THE RING OF BONES', who: 'THE CANTOR', fight: [['wispbone', 6], ['parasol', 6], ['duskhorn', 6]], lines: [
    'CHAPTER 4: THE RING OF BONES',
    'THE CANTOR: Seven years I have not heard her voice. One more verse and the sand opens.',
    'THE CANTOR: Stand aside, sky-walker!'], after: [
    'THE CANTOR: You are strong... then be strong for her. I already sang the last line.',
    'The ground shakes under the ring of bones. Step into it when you are ready.'] },
  { at: [RING[0], RING[1]], boss: true, goal: 'WAKE AND BEAT THE SOULMAW', after: [
    'The Soulmaw opens its mouth one last time, and hundreds of voices fly out of it.',
    'One of them is small, and it is asking for its father.',
    'Somebody carries you, cheering, all the way home. Go and see Elder Mowe.'] },

  // THE END
  { door: 'TOWN HALL', goal: 'GO HOME TO ELDER MOWE', heal: true, lines: [
    'ELDER MOWE: Listen. Do you hear them? Everybody talking at once. Seven years of things to say.',
    'LISE: Are you the one from the sky? My dad says sorry. He says it a lot.',
    'ELDER MOWE: The bell can ring just to tell the time now. Your rocket is free whenever you want it.',
    'THE END OF THE SILENT BELL. Thank you, friend.',
    'ELDER MOWE: Oh, and a letter came from SALTMERE, past the building site. It is very damp. They need help.'] },

  // PART 2: THE TIDE THAT STAYED OUT
  { door: 'THE NET HOUSE', goal: 'SALTMERE: ASK AT THE NET HOUSE', lines: [
    'PART 2: THE TIDE THAT STAYED OUT',
    'NET MOTHER ILU: (Very quietly.) Four days ago the tide went out. It has not come all the way back.',
    'NET MOTHER ILU: Soon our houses will sit in the mud. We would rather die. Ask at the Ebb Shrine.'] },
  { door: 'EBB SHRINE', goal: 'LISTEN AT THE EBB SHRINE', lines: [
    'SHRINE KEEPER OM: Put your ear to the floor. Hear that? Hammering.',
    'SHRINE KEEPER OM: Somebody is building a wall across the sea, and selling the dry land behind it.',
    'SHRINE KEEPER OM: His workmen drink at the Kelp Garden.'] },
  { at: [33550, 51200], big: true, goal: 'STOP THE DAM BUILDER IN THE KELP GARDEN', who: 'THE DAM BUILDER', fight: [['scree', 9], ['duskhorn', 9], ['shellbit', 10]], lines: [
    'THE DAM BUILDER: Do you know what dry land sells for? Nobody here does either. That is the beauty of it.',
    'THE DAM BUILDER: Out of my way!'], after: [
    'THE DAM BUILDER: Fine. FINE. I will pull the plug out. It was a very good wall.'] },
  { door: 'THE LIGHTHOUSE', goal: 'WATCH THE TIDE FROM THE LIGHTHOUSE', heal: true, lines: [
    'LAMP KEEPER VEY: Here she comes... all the way in. Look at them cheering. Silently.',
    'LAMP KEEPER VEY: Saltmere owes you. The Tidemother will see you now, if you want her seal.',
    'THE END OF PART 2.'] },
];

/** The south gate opens once the story gets this far. */
export const GATE = STEPS.findIndex(s => s.trial) + 1;
/** Buildings outside town that the story uses; map.js fills this in. */
export const SPOTS = {};

export const OVER = STEPS.length;
/** How far through the story this roster is. Anybody who already holds a seal has been through it. */
export const chapter = o => (o.seals.length ? Math.max(GATE, o.story ?? 0) : o.story ?? 0);

const c = CITIES[0];
const px = i => Math.round(c.x - ACROSS * SQUARE / 2 + i * SQUARE), py = j => Math.round(c.y - DOWN * SQUARE / 2 + j * SQUARE);
/** The spot a step happens at: a building's doorstep, or where somebody waits in a park. */
export function spotOf(step) {
  const s = STEPS[step];
  if (!s) return null;
  if (s.at) return { x: s.at[0], y: s.at[1] };
  if (SPOTS[s.door]) return SPOTS[s.door];
  if (s.park !== undefined) { const [, left, top, , bottom] = PARKS[s.park]; return { x: px(left) + 230, y: Math.round((py(top) + py(bottom)) / 2) }; }
  const [kind, i, j] = DOORS.find(d => d[3] === s.door);
  return { x: px(i), y: py(j) + ({ trial: 360, shop: 300, rest: 300, civic: 370 }[kind]) / 2 + 40 };
}

/** The barred gate at the bottom of town. */
export const SOUTH_GATE = { x: c.x, y: py(DOWN) + 110, ux: 0, uy: 1, need: 'story', route: 0, t: 0 };
