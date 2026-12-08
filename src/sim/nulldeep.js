// NULL, deeper: the Archivist of Lanternhold and the names that were undeleted, the districts of the last city, the
// four name stones, the First Hole and the Eraser. All of it lives inside the town, where the stones hold and the
// holes cannot come. The table the quest engine (deep.js) walks through. No drawing, no input.

import { geo, TOWN_X, TOWN_W, TOWN_H } from './null.js';
import * as City from './nullcity.js';

const site = (key, kind, name, d0, d1, more = {}) => ({ key, kind, name, d0, d1, ...more });
const act = (id, name) => ({ id, name });
const inside = (ws, x, y, m = 200) => { const t = geo(ws.flip).townY; return x > TOWN_X + m && x < TOWN_X + TOWN_W - m && y > t + m && y < t + TOWN_H - m; };

export const NULL_DEEP = {
  seed: 3318,
  margin: 200,
  keep: 500,
  inside: p => !(p.inside >= 0),
  flood: (ws, pad) => { const t = geo(ws.flip).townY; return { x0: TOWN_X - 100, y0: Math.min(t, pad.y) - 100, x1: TOWN_X + TOWN_W + 100, y1: Math.max(t + TOWN_H, pad.y) + 100 }; },
  // inside the walls, and clear of everything the city already has to use (lamps, the spire, folk, cores, stones)
  ok: (ws, x, y) => {
    if (!inside(ws, x, y)) return false;
    const G = geo(ws.flip), S = City.spots(ws.flip);
    const pts = [...S.lamps, ...S.hides, ...S.banks, S.soup, S.post, S.child, S.bell, G.spire, ...(G.folk ?? []), ...(G.echoes ?? []), ...(G.cores ?? []), ...(G.kin ?? []), ...(G.stones ?? [])];
    return !pts.some(p => p && Math.hypot(p[0] - x, p[1] - y) < 240);
  },
  faint: 'YOU ARE DELETED A LITTLE',
  end: 'THE LAST CITY HAS ITS NAMES BACK. THE ARCHIVIST SMILES, GREY AND GLAD',
  look: { main: [170, 170, 180], second: [86, 86, 100], glow: [255, 244, 210], dark: [28, 28, 36], skin: [210, 208, 214] },
  robes: [[226, 224, 220], [190, 160, 120], [140, 150, 190], [100, 96, 120]],
  ambient: { colour: [220, 220, 230], kind: 'mote' },
  sites: [
    site('vellum', 'npc', 'ARCHIVIST VELLUM', 700, 3200, { look: 0 }),
    site('name', 'relic', 'AN UNDELETED NAME', 900, 5200, { n: 5, spread: 2800, sep: 500 }),
    site('market', 'land', 'THE GLASS MARKET', 1200, 4800, { r: 600, sep: 1100 }),
    site('square', 'land', 'THE FENCED SQUARE', 1200, 4800, { r: 650, sep: 1100 }),
    site('tower', 'land', 'THE TOWER OF NAMES', 1500, 5200, { r: 650, sep: 1100 }),
    site('lamps', 'land', 'THE LAMP QUARTER', 1200, 5200, { r: 650, sep: 1100 }),
    site('mapper', 'npc', 'THE LAST CARTOGRAPHER', 0, 0, { near: 'market', nd: 300, look: 1 }),
    site('wick', 'npc', 'WICK THE LAMP-BOY', 0, 0, { near: 'lamps', nd: 300, look: 3 }),
    site('ash', 'npc', 'OLD ASH', 0, 0, { near: 'tower', nd: 300, look: 2 }),
    site('scratch', 'lore', 'A WALL SCRATCH', 900, 5200, { n: 4, spread: 3200, sep: 500 }),
    site('glass', 'cache', 'A SAND-GLASS', 900, 5200, { n: 4, spread: 3000, sep: 500 }),
    site('pWhite', 'pylon', 'WHITE NAME STONE', 0, 0, { near: 'market', nd: 500, look: 3 }),
    site('pRed', 'pylon', 'RED NAME STONE', 0, 0, { near: 'market', nd: 500, look: 0 }),
    site('pBlue', 'pylon', 'BLUE NAME STONE', 0, 0, { near: 'market', nd: 500, look: 2 }),
    site('pGreen', 'pylon', 'GREEN NAME STONE', 0, 0, { near: 'market', nd: 500, look: 1 }),
    site('post', 'cache', 'A FENCE POST', 900, 5200, { n: 3, spread: 3000, sep: 500 }),
    site('colour', 'cache', 'A SEED OF COLOUR', 1500, 5200, { n: 3, spread: 3400, sep: 500 }),
  ],
  foes: [
    { key: 'sandwisp', type: 'lurker', n: 12, d0: 800, d1: 5400, sep: 450, name: 'SAND WISP', look: 'moth', tint: [70, 70, 84], glow: [255, 244, 210], stats: { speed: 2.4, wind: 26 } },
    { key: 'greyhound', type: 'lurker', n: 10, d0: 800, d1: 5400, sep: 450, name: 'GREY HOUND', look: 'quad', tint: [60, 60, 72], glow: [255, 244, 210], stats: { speed: 2.4 } },
    { key: 'erasing', type: 'lurker', n: 8, d0: 1000, d1: 5400, sep: 450, name: 'ERASING WORM', look: 'worm', tint: [88, 88, 100], glow: [255, 244, 210] },
    { key: 'firsthole', type: 'guardian', at: 'square', name: 'THE FIRST HOLE', look: 'bulb', tint: [30, 30, 40], glow: [255, 244, 210], stats: { hp: 5, shots: 3 } },
    { key: 'eraser', type: 'guardian', at: 'tower', name: 'THE ERASER', look: 'giant', tint: [76, 76, 90], glow: [255, 244, 210], stats: { hp: 6, speed: 2.1, shots: 4, volley: 200 } },
  ],
  people: {
    vellum: { name: 'ARCHIVIST VELLUM', idle: [['"I keep the names. At least, I keep the places where the names were."'], ['"A name written twice lasts twice as long. That is my whole science."'], ['"You are still real. I checked."']] },
    mapper: { name: 'THE LAST CARTOGRAPHER', idle: [['"I draw what is left. It takes a smaller sheet every year."'], ['"The market had eleven stalls. I have eleven. I think."']] },
    wick: { name: 'WICK', idle: [['"I light the lamps! All of them! Nobody else is tall enough, so it is a very important job."'], ['"The nothing does not like light. I am almost completely sure."']] },
    ash: { name: 'OLD ASH', idle: [['"The tower has every name in it. It has been eaten by one."'], ['"The Eraser does not hate us. It just does not know what we are."']] },
  },
  lore: [
    ['A scratch in a wall, deep and angry.', '"THIS WAS A HOUSE. I LIVED HERE. I AM NOT LEAVING."'],
    ['A scratch, shallow and neat.', '"LANTERNHOLD KEPT THE LIGHT ON. THE NOTHING KEPT THE REST."'],
    ['A scratch, half erased.', '"THE FIRST HOLE OPENED IN THE SQUARE. WE FENCED IT. IT ATE THE FENCE."'],
    ['A scratch, very small.', '"IF YOU ARE READING THIS, STAY REAL."'],
  ],
  acts: [act('a', 'THE ARCHIVIST'), act('b', 'THE DISTRICTS'), act('c', 'THE NAME STONES'), act('d', 'THE FIRST HOLE'), act('e', 'THE ERASER')],
  steps: [
    { act: 'a', t: 'talk', who: 'vellum', text: 'MEET ARCHIVIST VELLUM (IN THE CITY)', hint: 'Archivist Vellum sits',
      lines: ['ARCHIVIST VELLUM: "A visitor. And still opaque. Wonderful."', '"The nothing eats names first and sand second. Five names have been scratched into the streets. If you touch them, they come back."', '"Hold E on each UNDELETED NAME. The city is safe from holes, but not from what hunts inside it."'], done: 'FIVE NAMES IN THE STREETS' },
    { act: 'a', t: 'gather', grp: 'name', n: 5, what: 'UNDELETED NAME', text: 'GATHER 5 UNDELETED NAMES IN THE STREETS (HOLD E)', hint: 'The names glow' },
    { act: 'a', t: 'talk', who: 'vellum', text: 'BRING THE NAMES TO ARCHIVIST VELLUM', hint: 'Archivist Vellum waits',
      lines: ['ARCHIVIST VELLUM: "Five names! A whole street, restored."', '"Now see the four districts: the Glass Market, the Fenced Square, the Tower of Names and the Lamp Quarter. Walk into each."'], done: 'WALK THE FOUR DISTRICTS' },
    { act: 'b', t: 'visit', at: 'market', text: 'WALK INTO THE GLASS MARKET', hint: 'The Glass Market lies', done: 'THE GLASS MARKET' },
    { act: 'b', t: 'visit', at: 'square', text: 'WALK INTO THE FENCED SQUARE', hint: 'The Fenced Square lies', done: 'THE FENCED SQUARE' },
    { act: 'b', t: 'visit', at: 'tower', text: 'WALK INTO THE TOWER OF NAMES', hint: 'The Tower of Names lies', done: 'THE TOWER OF NAMES' },
    { act: 'b', t: 'visit', at: 'lamps', text: 'WALK INTO THE LAMP QUARTER', hint: 'The Lamp Quarter lies', done: 'THE LAMP QUARTER' },
    { act: 'b', t: 'read', grp: 'scratch', n: 4, text: 'READ 4 WALL SCRATCHES AROUND THE CITY (E)', hint: 'A wall scratch is', done: 'THE CITY REMEMBERS' },
    { act: 'c', t: 'talk', who: 'mapper', text: 'SPEAK TO THE LAST CARTOGRAPHER AT THE GLASS MARKET', hint: 'The Cartographer draws',
      lines: ['THE LAST CARTOGRAPHER: "Ah, a reader of walls. You will do."', '"Four SAND-GLASSES are lying about the city. Without them the name stones cannot sing. Bring them to me."'], done: 'FIND 4 SAND-GLASSES' },
    { act: 'c', t: 'gather', grp: 'glass', n: 4, what: 'SAND-GLASS', text: 'FIND 4 SAND-GLASSES AROUND THE CITY (HOLD E)', hint: 'The sand-glasses shine' },
    { act: 'c', t: 'talk', who: 'mapper', text: 'GIVE THE CARTOGRAPHER THE SAND-GLASSES', hint: 'The Cartographer waits',
      lines: ['THE LAST CARTOGRAPHER: "Perfect. Now the stones at the market. The order is written on my oldest map."', '"WHITE for the page, RED for the ink, BLUE for the water that dissolves it, GREEN for the plant that remembers. WHITE, RED, BLUE, GREEN."'], done: 'WAKE THE NAME STONES: WHITE, RED, BLUE, GREEN' },
    { act: 'c', t: 'pylons', keys: ['pWhite', 'pRed', 'pBlue', 'pGreen'], text: 'WAKE THE NAME STONES: WHITE, RED, BLUE, GREEN (E)', hint: 'The name stones stand', done: 'THE STONES SING' },
    { act: 'c', t: 'hunt', den: 'sandwisp', total: 6, text: 'THE SONG DRAWS THEM IN: KILL 6 CREATURES (LET THEM LUNGE, THEN CUT, HOLD E)', hint: 'The wisps drift', done: 'THE STREETS ARE QUIETER' },
    { act: 'c', t: 'talk', who: 'mapper', text: 'TELL THE CARTOGRAPHER', hint: 'The Cartographer waits',
      lines: ['THE LAST CARTOGRAPHER: "Good. The map is whole again, a little."', '"Wick, in the Lamp Quarter, knows about the First Hole. Ask him. He is small but he sees everything."'], done: 'FIND WICK AT THE LAMP QUARTER' },
    { act: 'd', t: 'talk', who: 'wick', text: 'FIND WICK AT THE LAMP QUARTER', hint: 'Wick lights lamps',
      lines: ['WICK: "Hello! Yes! The First Hole! It lives in the Fenced Square and it is very, very rude."', '"We need three FENCE POSTS to fence it again, a proper fence. They are lying in the streets. Hold E on them."'], done: 'FIND 3 FENCE POSTS' },
    { act: 'd', t: 'gather', grp: 'post', n: 3, what: 'FENCE POST', text: 'FIND 3 FENCE POSTS IN THE STREETS (HOLD E)', hint: 'The fence posts lie' },
    { act: 'd', t: 'talk', who: 'wick', text: 'BRING THE POSTS TO WICK', hint: 'Wick waits',
      lines: ['WICK: "Posts! Real ones! Now go and cut the First Hole. It lunges, then lies on its back, and it shoots in fans."', '"Five cuts. I will hold the lamp."'], done: 'FIND THE FIRST HOLE AT THE FENCED SQUARE' },
    { act: 'd', t: 'fight', foe: 'firsthole', text: 'BEAT THE FIRST HOLE: DODGE ITS SHOTS AND LUNGE, CUT IT WHEN IT SPRAWLS (HOLD E)', hint: 'The First Hole waits', done: 'THE FIRST HOLE IS FENCED' },
    { act: 'd', t: 'talk', who: 'wick', text: 'TELL WICK', hint: 'Wick waits',
      lines: ['WICK: "You did it! You did it!"', '"Old Ash at the Tower of Names has the next problem. He mutters about the Eraser. He is very sad."'], done: 'FIND OLD ASH AT THE TOWER OF NAMES' },
    { act: 'e', t: 'talk', who: 'ash', text: 'FIND OLD ASH AT THE TOWER OF NAMES', hint: 'Old Ash mutters',
      lines: ['OLD ASH: "The Eraser. Yes. It stands in the tower and takes the names off the walls."', '"It will stop if it sees colour. Three SEEDS OF COLOUR, from the corners of the city. Find them, and cut the thing down."'], done: 'FIND 3 SEEDS OF COLOUR' },
    { act: 'e', t: 'gather', grp: 'colour', n: 3, what: 'SEED OF COLOUR', text: 'FIND 3 SEEDS OF COLOUR (HOLD E)', hint: 'The seeds of colour glow' },
    { act: 'e', t: 'hunt', den: 'erasing', total: 4, text: 'ERASING WORMS CRAWL THE TOWER: KILL 4 CREATURES', hint: 'The erasing worms crawl', done: 'THE TOWER IS OPEN' },
    { act: 'e', t: 'fight', foe: 'eraser', text: 'BEAT THE ERASER: SIX CUTS, IT SHOOTS FOUR AT ONCE', hint: 'The Eraser waits', done: 'THE ERASER IS STILL' },
    { act: 'e', t: 'talk', who: 'vellum', text: 'RETURN TO ARCHIVIST VELLUM', hint: 'Archivist Vellum waits',
      lines: ['ARCHIVIST VELLUM: "I can read the walls again. Every name. Every one."', '"Thank you. I will write yours down. Twice."'], done: 'THE LAST CITY HAS ITS NAMES BACK. THE ARCHIVIST SMILES, GREY AND GLAD' },
  ],
};
