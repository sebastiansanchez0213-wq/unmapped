// The insides of Lull's houses. They lie off the east edge of the map, one after another. No drawing, no input.
// A room is a floor from (x, y), w by h; its back wall stands above y. Things: [kind, x, ground line, half width, depth,
// what E does there (fathom.js)] from the room's middle. Who: [look, x, y, who, when ('won', 'before' it, or 'lamp': while the great lamp waits to be lit)].

import { door } from './fathomlay.js';

const at = (i, w, h) => ({ x: 17200 + (i % 4) * 1700 - w / 2, y: 1200 + Math.floor(i / 4) * 1300, w, h }), more = (i, w, h) => ({ x: 24000 + (i % 3) * 1700 - w / 2, y: 1200 + Math.floor(i / 3) * 1200, w, h });
export const ROOMS = {
  hall: { ...at(0, 920, 400), out: 'hall', up: ['hall2', 390], title: 'THE HALL OF NAMES', things: [['pillar', -250, 250, 24, 26], ['pillar', 250, 250, 24, 26], ['desk', -390, 330, 58, 40]], who: [['flat', -330, 300, 'flat']] },
  hall2: { ...at(1, 760, 320), down: ['hall', 390], title: 'THE SHELF OF SHELLS', things: [['chest', 300, 200, 46, 34], ['chest', -310, 230, 46, 34]], who: [] },
  lamp: { ...at(2, 560, 340), out: 'lamp', up: ['lamp2', 190], title: 'THE STRING HOUSE', things: [['table', -40, 210, 92, 50], ['stool', -160, 230, 18, 16], ['stool', 80, 236, 18, 16], ['coats', -190, 4, 70, 4]], who: [] },
  lamp2: { ...at(3, 460, 280), down: ['lamp', 190], title: 'THE LOOKOUT', things: [['spyglass', 70, 170, 34, 26], ['cage', -120, 150, 54, 40]], who: [] },
  school: { ...at(4, 720, 380), out: 'school', title: 'THE TIDE SCHOOL', things: [['board', 0, 6, 120, 6], ['form', -170, 210, 76, 24], ['form', 170, 210, 76, 24], ['form', -170, 310, 76, 24], ['form', 170, 310, 76, 24]], who: [['m26', 0, 110, 'teacher'], ['pupil2', -205, 180, 'pupil'], ['pupil3', 140, 180, 'pupil'], ['m5', 205, 280, 'pupil'], ['m18', -170, 280, 'pupil']] },
  healer: { ...at(5, 640, 360), out: 'healer', title: 'THE HEALER\'S', things: [['bed', -210, 150, 56, 60], ['bed', -70, 150, 56, 60], ['bed', 210, 150, 56, 60], ['jars', 270, 290, 34, 30]], who: [['healer', 80, 230, 'healer']] },
  whelk: { ...at(6, 460, 320), out: 'whelk', up: ['whelk2', 140], title: 'NUMBER NINE', things: [['table', 60, 240, 92, 50], ['stove', -160, 130, 44, 40, 'stone']], who: [['landlord', -60, 250, 'landlord']] },
  whelk2: { ...at(7, 400, 280), down: ['whelk', 140], title: 'UPSTAIRS', things: [['tub', -30, 190, 104, 60]], who: [] },
  rib: { ...at(8, 600, 360), out: 'rib', title: 'GRANNY PLEAT\'S', things: [['chair', 150, 200, 44, 30], ['stove', -210, 130, 44, 40, 'stone'], ['wool', 10, 300, 90, 30]], who: [['granny', 130, 236, 'granny']] },
  // one room each: whose it is, what it is for, what you can do in it
  ollo: { ...more(0, 440, 300), out: 'ollo', title: 'OLLO\'S', things: [['hammock', -90, 170, 84, 40, 'tuck'], ['coats', 110, 4, 70, 4]], who: [] },
  baker: { ...more(1, 480, 320), out: 'baker', title: 'CRUMB\'S BUNS', things: [['stove', -130, 130, 44, 40, 'bake'], ['table', 90, 230, 92, 50, 'buns']], who: [['m7', -20, 190, 'baker']] },
  empty: { ...more(2, 460, 320), out: 'empty', title: 'SOMEBODY LEFT', things: [['window', 0, 6, 60, 6, 'window'], ['table', -60, 210, 92, 50, 'supper'], ['stool', 70, 230, 18, 16]], who: [['m8', 110, 220, 'family', 'won'], ['m23', -170, 250, 'family', 'won']] },
  buds: { ...more(3, 520, 320), out: 'buds', title: 'THE BUD HOUSE', things: [['budrack', -110, 120, 100, 20, 'pinch'], ['budrack', 130, 120, 100, 20, 'pinch']], who: [['m22', 10, 220, 'brine']] },
  glim: { ...more(4, 460, 300), out: 'glim', title: 'GLIM\'S', things: [['drawings', 0, 6, 80, 6, 'drawing'], ['hammock', -120, 190, 84, 40, 'glimbed']], who: [['m19', 90, 210, 'mother'], ['m13', 170, 240, 'father', 'won']] },
  glass: { ...more(5, 560, 340), out: 'glass', title: 'THE GLASS HOUSE', things: [['furnace', -140, 140, 70, 50, 'blow'], ['bottles', 150, 110, 90, 20, 'tap']], who: [['m2', 0, 210, 'vitra']] },
  store: { ...more(6, 560, 320), out: 'store', title: 'BOTTLES, COUNTED', things: [['bottles', -150, 110, 90, 20, 'tap'], ['bottles', 60, 110, 90, 20, 'tap'], ['desk', 200, 240, 58, 40, 'count']], who: [['m17', 120, 250, 'tally']] },
  works: { ...more(7, 640, 360), out: 'works', title: 'THE LAMP WORKS', things: [['lampbench', -90, 220, 100, 40, 'make'], ['bottles', 180, 110, 90, 20, 'tap']], who: [['m24', -10, 260, 'wick'], ['m27', 210, 250, 'wick2']] },
  last: { ...more(8, 440, 300), out: 'last', title: 'THE LAST HOUSE', things: [['window', -60, 6, 60, 6, 'dark'], ['chair', 90, 190, 44, 30, 'chair']], who: [['m12', -10, 210, 'last']] },
  fire: { ...more(9, 440, 300), out: 'fire', title: 'THE FIRE HUT', things: [['stove', -110, 140, 44, 40, 'kettle'], ['chair', 110, 200, 44, 30, 'chair']], who: [['m4', 20, 210, 'ember']] },
  tower: { ...more(10, 560, 380), out: 'tower', title: 'THE GREAT LIGHTHOUSE', things: [['greatlamp', 0, 210, 90, 60, 'great'], ['desk', -200, 290, 58, 40, 'keeper']], who: [['m9', 150, 280, 'spill'], ['moss', -80, 330, 'moss', 'lamp'], ['glim', 70, 340, 'glim', 'lamp']] },
};
export const IDS = Object.keys(ROOMS), DOOR = 44;
for (const k of IDS) { const r = ROOMS[k]; r.id = k; r.cx = r.x + r.w / 2; }
export const roomAt = (x, y) => (x < 16100 ? null : IDS.find(k => { const r = ROOMS[k]; return x > r.x - 60 && x < r.x + r.w + 60 && y > r.y - 200 && y < r.y + r.h + 140; }) ?? null);
/** Who is at home. */
export const people = (r, ws) => r.who.filter(q => !q[4] || (q[4] === 'lamp' ? ws.step === 7 && !ws.won : (q[4] === 'won') === !!ws.won));
/** The Hall: three families along the back wall (mother, a dark niche, father), and six shells upstairs. */
export const SHAPES = ['TALL', 'FAN', 'COIL'], MARKS = ['STRIPES', 'SPOTS', 'ZIGZAGS'];
export const FAMILY = [{ x: -240, shape: 0, mark: 1 }, { x: 0, shape: 1, mark: 2 }, { x: 240, shape: 2, mark: 0 }]; // the child has the mother's shape and the father's marks
export const SHELF = [[0, 2], [1, 2], [2, 1], [0, 1], [2, 0], [1, 0]], shelfX = i => -200 + i * 80;
export function inRoom(k, x, y) { // solid?
  const r = ROOMS[k], f = y + 26, a = x - r.cx; if (x < r.x + 16 || x > r.x + r.w - 16 || f < r.y + 10) return true;
  if (f > r.y + r.h - 4) return !(r.out && Math.abs(a) < DOOR && f < r.y + r.h + 60);
  return false; // (you swim over the furniture)
}
export const inside = k => { const r = ROOMS[k]; return { x: r.cx, y: r.y + r.h - 60 }; };
export const stairs = (k, way) => { const r = ROOMS[k], s = way === 'up' ? r.up : r.down; return s && { x: r.cx + (way === 'up' ? s[1] : r.id === 'hall2' ? 330 : r.id === 'lamp2' ? 170 : 140), y: r.y + 6, to: s[0] }; };
export const DOORS = ['hall', 'lamp', 'school', 'healer', 'whelk', 'rib', 'ollo', 'baker', 'empty', 'buds', 'glim', 'glass', 'store', 'works', 'last', 'fire', 'tower'].map(id => ({ id, ...door(id) }));
