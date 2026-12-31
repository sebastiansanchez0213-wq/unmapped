// Coldcourt's staff, dot by dot: chipped out of ice, up to your knee, two crumbs of coal for eyes and an icicle for a
// nose, each with a corner missing somewhere; what they wear is warm-coloured, and there is a hat and a tool for every
// job. Nine dots wide and about thirteen high at 3 px a dot. Also what they carry, alone or ten together.
// `mini` gives one picture for a job, a pose, a way of facing and a frame (0 to 3); each is painted once. Drawing only.

import { P, tone, mix, hash, grid, on, canvasOf, dot, get, rect, line, poly, quad, bar, lump, stack, icicles, course, rows, knit, steel, picture, rough, RED, AMBER, GOLD, BRASS, WOOD, INK, SNOWLIT } from './coldcourtkit.js';

const FUR = ['#74b0e8', '#5c7cdc', '#94d4ee', '#7466d4'], EDGE = '#141c4c', WHITE = '#eefaff', MIT = '#e0404c', BOOT = '#6c3c3c', DRIP = '#bfe8fc';
const CW = 26, CH = 30, CX = 13, B = 26; // the picture, its middle, its foot
/** what they wear: the cloth on the body, and the hat (painted with its brim at y) */
const WEAR = {
  cook: ['#f6dcb8', (x, y) => { rect(x - 2, y - 1, 5, 1, '#d4cce8'); rect(x - 3, y - 4, 7, 3, '#ffffff'); rect(x - 2, y - 5, 5, 1, '#ffffff'); dot(x + 3, y - 3, '#c4bcdc'); dot(x + 3, y - 2, '#c4bcdc'); dot(x - 1, y - 3, '#d4cce8'); dot(x + 1, y - 3, '#d4cce8'); }],
  scrub: ['#d8783c', (x, y) => { rect(x - 3, y - 2, 7, 2, '#e89048'); rect(x - 2, y - 3, 5, 1, '#f8b870'); dot(x + 4, y - 1, '#b05828'); dot(x + 4, y, '#b05828'); dot(x - 1, y - 2, '#ffffff'); dot(x + 1, y - 1, '#ffffff'); }],
  guard: ['#b84034', (x, y) => { rect(x - 4, y - 1, 9, 2, '#c88a3c'); rect(x - 3, y - 4, 7, 3, '#e8b050'); rect(x + 1, y - 4, 3, 5, '#b07430'); rect(x, y - 6, 1, 2, RED); rect(x + 1, y - 7, 2, 2, RED); rect(x - 3, y + 1, 1, 1, '#e8b050'); rect(x + 3, y + 1, 1, 1, '#b07430'); }],
  wash: ['#f0a8bc', (x, y) => { rect(x - 3, y - 2, 7, 2, '#f8c4d0'); rect(x - 2, y - 3, 5, 1, '#ffe0e8'); dot(x - 4, y - 1, '#e07c98'); dot(x + 4, y - 1, '#e07c98'); rect(x - 1, y - 4, 1, 2, '#c89858'); rect(x + 1, y - 4, 1, 2, '#c89858'); }],
  lamp: ['#a85830', (x, y) => { rect(x - 4, y - 1, 9, 1, '#2c2450'); rect(x - 2, y - 5, 5, 4, '#3c3464'); rect(x - 2, y - 2, 5, 1, AMBER); rect(x - 2, y - 5, 1, 3, '#5c5490'); }],
  page: ['#c84858', (x, y) => { rect(x - 3, y - 2, 7, 2, '#d85868'); rect(x - 3, y - 1, 7, 1, GOLD); dot(x + 3, y - 3, '#ffffff'); rect(x + 3, y - 6, 1, 3, '#f4f0ff'); dot(x + 4, y - 5, '#f4f0ff'); }],
  stoker: ['#6c4c50', (x, y) => { rect(x - 3, y - 2, 7, 2, '#7c5448'); rect(x - 2, y - 3, 5, 1, '#94685c'); rect(x - 4, y - 1, 3, 1, '#4c3038'); dot(x, y - 2, '#d8dcf0'); dot(x + 1, y - 2, '#d8dcf0'); }],
  dust: ['#d07098', (x, y) => { rect(x - 3, y - 1, 7, 1, '#f4f0ff'); rect(x - 2, y - 2, 5, 1, '#f4f0ff'); for (const k of [-3, 0, 3]) dot(x + k, y - 3 + (k ? 1 : 0), '#e8b8e8'); }],
  bell: ['#c88428', (x, y) => { rect(x - 3, y - 2, 7, 2, '#c84434'); rect(x - 1, y - 5, 3, 3, GOLD); rect(x - 2, y - 3, 5, 1, GOLD); dot(x - 1, y - 5, '#fff0b0'); }],
  knit: ['#e8923c', (x, y) => { for (let i = 0; i < 4; i++) rect(x - 3 + i, y - 1 - i, 7 - i * 2, 1, i % 2 ? '#fbe0b0' : '#e87848'); rect(x, y - 6, 2, 2, '#ffffff'); }],
  clerk: ['#8c6c30', (x, y) => { rect(x - 4, y - 1, 9, 1, '#5c4424'); rect(x - 3, y - 2, 7, 1, '#a88444'); rect(x + 3, y - 4, 1, 3, '#f8f0d0'); }],
  shovel: ['#c84c3c', (x, y) => { for (let i = 0; i < 4; i++) rect(x - 3 + (i > 1 ? 1 : 0), y - 1 - i, 7 - (i > 1 ? 2 : 0), 1, i === 0 ? '#fff0d8' : i % 2 ? '#d85060' : '#f0b048'); rect(x, y - 6, 1, 2, '#eef4ff'); }],
  kid: ['#f0c050', (x, y) => { rect(x - 2, y - 2, 5, 2, '#68b088'); rect(x - 1, y - 3, 3, 1, '#8cd0a8'); dot(x, y - 4, '#ffffff'); }],
  king: ['#8c2c5c', (x, y) => { rect(x - 3, y - 2, 7, 2, GOLD); for (const i of [-3, 0, 3]) rect(x + i, y - 4, 1, 2, '#ffe890'); dot(x, y - 1, RED); }], // the same size as everybody
  bare: ['#c86c4c', (x, y) => { for (const [k, h] of [[-2, 2], [0, 3], [2, 1]]) { rect(x + k, y - h, 1, h, '#c8f0ff'); dot(x + k, y - h, '#ffffff'); } }],
};
const hand = (x, y) => { rect(x, y, 2, 2, MIT); dot(x, y, '#ff8088'); };
/** The lump of ice each of them is: light where it faces the light, dark on the other side, paler in the middle. v: which one. */
const HEADS = [ // rows of the head: l light, m middle, d dark, c the pale core, # a crack, . chipped away
  ['.lmmd..', 'llmmmd.', 'llccm#d', 'lmccm#d', 'lmmm#dd', '.mmmdd.'],
  ['..lmmd.', '.lmmmdd', 'l#cccmd', 'l#ccmmd', 'llmmmd.', 'lmmmd..'],
  ['.llmmd.', 'llmmmmd', 'lmccmmd', 'lm#cmdd', 'l#mmmd.', '.mmmd..'],
  ['llmmd..', 'llmmmd.', 'lmmcc#d', 'mmmc#md', '.mm#mdd', '..mmdd.'],
];
const SPIKES = [[[-4, 2, 'l'], [-4, 3, 'l'], [-5, 1, 'l'], [4, 1, 'm'], [4, 2, 'd'], [5, 0, 'l'], [5, 4, 'd']], [[4, 2, 'd'], [4, 3, 'd'], [5, 2, 'm'], [6, 1, 'l'], [-4, 0, 'l'], [-4, 1, 'l'], [-5, 4, 'l']], [[-4, 3, 'l'], [-5, 2, 'l'], [-6, 1, 'l'], [4, 0, 'm'], [4, 1, 'd'], [5, -1, 'l']], [[4, 1, 'd'], [4, 2, 'd'], [5, 0, 'm'], [-4, 1, 'l'], [-4, 2, 'l'], [-5, 0, 'l'], [5, 4, 'd']]]; // splinters that stick out
/** Head and body, feet at y; look: -1 left, 0 at you, 1 right, 2 away. */
function body(x, y, wear, fur, look, { shut, fright, feet = 0, squat = 0, mouth = 0 } = {}) {
  const c = wear[0], t = y - 10 + squat, v = Math.max(0, FUR.indexOf(fur)), h = 3 - Math.min(2, squat), C = { l: mix(fur, '#f4feff', 0.74), m: fur, d: mix(fur, '#1c2470', 0.5), c: mix(fur, '#ffffff', 0.58), '#': mix(fur, '#141c60', 0.62) };
  if (feet !== null) { const f = [[-3, 1], [-4, 1], [-3, 2], [-1, 0]][feet]; for (const [i, k] of f.entries()) rect(x + k, y - 1 - (feet === 1 && i === 0 || feet === 2 && i === 1 ? 1 : 0), 3, 1, BOOT); }
  HEADS[v].forEach((r, j) => [...r].forEach((q, i) => { if (q !== '.') dot(x - 3 + i, t + j, C[q]); }));
  for (const [a, b, q] of SPIKES[v]) dot(x + a, t + b, C[q]); rect(x - 4, t + 6, 9, h, c); rect(x - 4, t + 6, 1, h, tone(c, 0.24)); rect(x + 3, t + 6, 2, h, tone(c, -0.24)); rect(x - 2, t + 6 + h, 2, 1, C.m); rect(x + 1, t + 6 + h, 2, 1, C.d); // a little of it shows under the coat
  rect(x - 4, t + 6, 2, 1, '#ffffff'); rect(x + 3, t + 6, 2, 1, '#dcf0ff'); dot(x - 4, t + 7, '#dcf0ff'); if (v & 1) dot(x + 4, t + 7, '#ffffff'); // frost on the shoulders
  if (look === 2) dot(x, t + 7, tone(c, -0.4));
  else {
    const e = x + (look > 0 ? 1 : look < 0 ? -1 : 0), n = '#ffffff';
    if (shut) for (const s of [-2, 1]) rect(e + s, t + 3, 2, 1, C['#']); else if (v === 2) rect(e - 2, t + (fright ? 1 : 2), 5, 1, INK); else for (const s of [-1, 1]) dot(e + s * (look ? 1 : 2) + (look ? s === look ? 0 : -s + s : 0), t + (fright ? 1 : 2), INK); // coal, or a slit
    if (look) { rect(look > 0 ? x + 4 : x - 5, t + 3, 2, 1, n); dot(look > 0 ? x + 6 : x - 6, t + 3 + (v & 1), DRIP); } else { dot(e, t + 3, n); dot(e, t + 4, DRIP); if (v !== 2) dot(e, t + 5, DRIP); } // the nose is an icicle
    if (v & 1) for (const [k, L] of [[-2, 2], [-1, 1], [1, 3], [2, 1]]) { rect(e + k, t + 5, 1, L, DRIP); dot(e + k, t + 4 + L, n); } // and so is the beard
    if (mouth) rect(e + (look ? -look : 1), t + 4, 2, Math.min(2, mouth), '#142058');
  }
  if (v === 0 || v === 3) dot(x + (v ? -2 : 1), t, '#ffffff'); wear[1](x, t);
  return t;
}
const TOOL = { // things held by one, their foot at (x, y)
  soup: (x, y) => { rect(x - 3, y - 3, 9, 3, '#5a74c0'); rect(x - 2, y, 7, 1, '#40549c'); rect(x - 3, y - 4, 9, 1, '#f08848'); dot(x - 1, y - 6, '#ffffff'); dot(x + 2, y - 7, '#ffffff'); dot(x + 4, y - 6, '#dce4fa'); }, blanket: (x, y) => { rect(x - 4, y - 5, 11, 5, '#d04858'); rect(x - 4, y - 5, 11, 1, '#f08c94'); for (const k of [-2, 1, 4]) rect(x + k, y - 4, 1, 4, '#f0c060'); rect(x - 4, y - 1, 11, 1, '#9c3044'); }, ice: (x, y) => { rect(x - 2, y - 6, 7, 6, '#9cd4f4'); rect(x - 2, y - 6, 7, 1, '#ffffff'); rect(x - 2, y - 6, 1, 6, '#e0f4ff'); rect(x + 4, y - 5, 1, 5, '#5c94cc'); dot(x + 1, y - 3, '#ffffff'); },
  mitten: (x, y) => { rect(x - 2, y - 5, 5, 4, MIT); rect(x + 3, y - 3, 2, 2, MIT); rect(x - 2, y - 1, 5, 1, '#f8f0ff'); }, brush: (x, y) => { rect(x - 3, y - 4, 7, 2, '#d8a868'); for (let i = -3; i < 4; i += 2) rect(x + i, y - 2, 1, 2, '#f4faff'); },
  letter: (x, y) => { rect(x - 2, y - 4, 6, 4, '#fbf4e4'); dot(x, y - 3, '#a898c8'); dot(x + 1, y - 2, RED); dot(x + 2, y - 3, '#a898c8'); }, basket: (x, y) => { rect(x - 3, y - 3, 8, 3, '#b88454'); rect(x - 3, y - 2, 8, 1, '#8c5c40'); rect(x - 2, y - 5, 3, 2, '#e8e4f8'); rect(x + 1, y - 5, 3, 2, '#e890a8'); }, fish: (x, y) => { rect(x - 3, y - 4, 7, 3, '#6cb4d0'); rect(x - 3, y - 4, 7, 1, '#b0e0ec'); rect(x + 4, y - 5, 2, 5, '#4c90b4'); dot(x - 2, y - 3, INK); }, parcel: (x, y) => { rect(x - 2, y - 5, 6, 5, '#c89868'); rect(x, y - 5, 1, 5, RED); rect(x - 2, y - 3, 6, 1, RED); },
  lantern: (x, y) => { rect(x - 1, y - 6, 4, 1, '#3c3464'); rect(x - 1, y - 5, 4, 4, '#ffd070'); rect(x, y - 4, 2, 2, '#fff6cc'); rect(x - 1, y - 1, 4, 1, '#3c3464'); }, coal: (x, y) => { rect(x - 3, y - 3, 8, 3, '#7c5a48'); rect(x - 2, y - 5, 3, 2, '#2c2440'); rect(x + 1, y - 5, 3, 2, '#40345c'); dot(x + 1, y - 5, '#7c70a4'); }, yarn: (x, y) => { rect(x - 2, y - 5, 5, 5, '#e05870'); rect(x - 1, y - 4, 3, 1, '#f48ca0'); rect(x - 2, y - 2, 5, 1, '#a83450'); }, bread: (x, y) => { rect(x - 4, y - 3, 10, 3, '#d89a50'); rect(x - 4, y - 3, 10, 1, '#f0c480'); for (const k of [-2, 1, 4]) dot(x + k, y - 2, '#a06830'); },
  sheet: (x, y) => { rect(x - 4, y - 4, 10, 4, '#f0ecfc'); rect(x - 4, y - 2, 10, 1, '#c4bce4'); }, sock: (x, y) => { rect(x - 1, y - 7, 3, 5, '#d84c5c'); rect(x - 1, y - 7, 3, 1, '#f8f0ff'); rect(x - 1, y - 2, 6, 2, '#d84c5c'); dot(x + 4, y - 1, '#f8f0ff'); }, plate: (x, y) => { rect(x - 3, y - 2, 8, 2, '#eeeafa'); rect(x - 2, y - 2, 6, 1, '#a8bce4'); }, onion: (x, y) => { rect(x - 1, y - 4, 4, 4, '#e0b8d0'); rect(x, y - 5, 2, 1, '#a8c878'); }, slice: (x, y) => { rect(x - 3, y - 4, 8, 4, '#f08c44'); rect(x - 2, y - 3, 6, 2, '#ffb870'); },
  oar: (x, y) => { rect(x + 1, y - 9, 1, 12, '#c89868'); rect(x, y + 1, 3, 4, '#a87848'); }, peg: (x, y) => { rect(x - 1, y - 6, 1, 6, '#d8a868'); rect(x + 1, y - 6, 1, 6, '#d8a868'); rect(x - 1, y - 4, 3, 1, '#a0a8d0'); }, rag: (x, y) => { rect(x - 1, y - 3, 4, 3, '#f0d878'); dot(x + 3, y, '#d8b850'); }, spear: (x, y) => { rect(x + 1, y - 10, 1, 13, '#c89868'); rect(x, y - 12, 3, 3, '#d0d8f4'); }, mug: (x, y) => { rect(x - 1, y - 3, 3, 3, '#c89868'); rect(x - 1, y - 4, 3, 1, '#fff8f0'); dot(x + 2, y - 2, '#c89868'); }, wood: (x, y) => { rect(x - 4, y - 2, 10, 2, '#9c6850'); rect(x - 3, y - 4, 8, 2, '#b88060'); dot(x + 5, y - 1, '#e8c090'); dot(x + 4, y - 3, '#e8c090'); },
};
const star = (x, y) => { dot(x, y, '#ffe070'); dot(x - 1, y, '#fff6c0'); dot(x + 1, y, '#fff6c0'); dot(x, y - 1, '#fff6c0'); dot(x, y + 1, '#fff6c0'); };

/** pose(x, y, wear, fur, look, f, carry): paints the whole person, feet at (x, y). */
const POSE = {
  idle: (x, y, w, c, l, f, k) => { const t = body(x, y, w, c, l, { shut: f === 3 }); hand(x - 5, t + 5); hand(x + 4, t + 5); if (k) TOOL[k]?.(x + (l < 0 ? -5 : 4), t + 6); },
  walk: (x, y, w, c, l, f, k) => { const up = f % 2, t = body(x, y - up, w, c, l, { feet: [1, 0, 2, 0][f] }); if (k) { const top = t - 2; for (const [a, q] of [[-5, mix(c, '#f4feff', 0.5)], [4, mix(c, '#1c2470', 0.3)]]) { rect(x + a, top + 2, 2, 5, q); rect(x + a, top, 2, 2, MIT); } if (k === 'wood') { rect(x - 8, top - 3, 17, 3, '#9c6850'); rect(x - 8, top - 3, 17, 1, '#c89070'); rect(x - 6, top - 6, 14, 3, '#b07858'); rect(x - 6, top - 6, 14, 1, '#d8a480'); rect(x + 7, top - 3, 2, 3, '#ecc898'); rect(x + 6, top - 6, 2, 3, '#ecc898'); } else if (k === 'blanket') { rect(x - 7, top - 5, 15, 5, '#d04858'); rect(x - 7, top - 5, 15, 1, '#f08c94'); for (const j of [-4, 0, 4]) rect(x + j, top - 4, 2, 4, '#f0c060'); rect(x - 7, top - 1, 15, 1, '#9c3044'); } else if (k === 'soup') { rect(x - 7, top - 4, 15, 3, '#6c84d8'); rect(x - 5, top - 1, 11, 1, '#40549c'); rect(x - 6, top - 5, 13, 1, '#f08848'); for (const j of [-3, 1, 5]) dot(x + j, top - 7 - ((f + j) & 1), '#ffffff'); } else if (k === 'coal') { rect(x - 6, top - 3, 13, 3, '#8c6450'); for (const j of [-5, -1, 3]) { rect(x + j, top - 6, 4, 3, '#2c2440'); dot(x + j, top - 6, '#8c80b4'); } dot(x, top - 5, '#f07838'); } else TOOL[k]?.(x, top); } else { hand(x - 5, t + 4 + (f === 0 ? 1 : f === 2 ? -1 : 0)); hand(x + 4, t + 4 + (f === 2 ? 1 : f === 0 ? -1 : 0)); } },
  carry: (x, y, w, c, l, f) => { const t = body(x, y - (f % 2), w, c, l, { feet: [1, 0, 2, 0][f], fright: true }); hand(x - 4, t - 3); hand(x + 3, t - 3); },
  skate: (x, y, w, c, l, f, k) => { const s = l < 0 ? -1 : 1, t = body(x, y - 1, w, c, l, { feet: null, mouth: 1 }); rect(x - 2 * s - (s < 0 ? 1 : 0), y - 2, 2, 1, BOOT); rect(x - (f < 2 ? 5 : 3) * s - 1, y - (f < 2 ? 3 : 2), 3, 1, BOOT); rect(x - 2, y - 1, 5, 1, '#d8e8ff'); hand(x - 6, t + 3 + (f % 2)); hand(x + 5, t + 4 - (f % 2)); },
  fall: (x, y, w, c, l, f) => { // flat out, feet in the air, hat gone
    const s = l < 0 ? -1 : 1, Y = y - 1; rect(x - 4, Y - 4, 9, 4, c); rect(x - 3, Y - 5, 7, 1, tone(c, 0.18)); rect(x - 4, Y - 1, 9, 1, tone(c, -0.24)); const b = x + (s > 0 ? 3 : -4); rect(b, Y - 4, 2, 4, w[0]); const h = x + (s > 0 ? -3 : 1); rect(h, Y - 5, 2, 2, mix(c, '#ffffff', 0.5)); dot(h, Y - 3 - (f >> 1), INK); dot(h + 3, Y - 4 + (f >> 1), INK); rect(h + 1, Y - 6, 1, 2, '#ffffff'); dot(x - s * 7, Y - 1, '#c8f0ff'); dot(x - s * 8, Y - 3 - (f % 2), '#ffffff'); // a chip has come off
    rect(b + s * 2, Y - 5 - (f % 2) * 2, 2, 2, BOOT); rect(b + s * 2, Y - 2 - ((f + 1) % 2) * 2, 2, 2, BOOT); hand(x - s * 5 - (s < 0 ? 1 : 0), Y - 6 - (f % 2)); hand(x - 1, Y - 7 + (f % 2)); star(x - s * 3 + (f - 1) * 2, Y - 10 - (f % 2)); w[1](x - s * 7, y); },
  panic: (x, y, w, c, l, f) => { const t = body(x, y - (f % 2) * 2, w, c, [0, 1, 0, -1][f], { fright: true, mouth: 2, feet: [1, 2, 2, 1][f] }); hand(x - 5, t - 2 + (f % 2) * 2); hand(x + 4, t - (f % 2) * 2); },
  sit: (x, y, w, c, l, f, k) => { const t = body(x, y - 1, w, c, l, { feet: null, squat: 1, shut: f === 3 }); rect(x - 4, y - 1, 2, 1, BOOT); rect(x + 3, y - 1, 2, 1, BOOT); hand(x - 4, t + 5); hand(x + 3, t + 5); if (k) TOOL[k]?.(x + 4, t + 6); },
  sleep: (x, y, w, c, l, f) => { const Y = y - 1; rect(x - 5, Y - 3, 5, 3, c); rect(x - 4, Y - 4, 4, 1, tone(c, 0.16)); rect(x, Y - 4 + (f > 1 ? 0 : 0), 6, 4, '#c05868'); rect(x, Y - 4 - (f > 1 ? 1 : 0), 6, 1, '#e08890'); rect(x + 2, Y - 3, 1, 3, '#903850'); rect(x - 4, Y - 2, 2, 1, INK); if (w === WEAR.king) { rect(x - 8, Y - 5, 2, 4, GOLD); for (const i of [-5, -3, -2]) rect(x - 10, Y + i, 2, 1, '#ffe890'); } else { rect(x - 7, Y - 4, 3, 2, '#68b088'); dot(x - 8, Y - 2, WHITE); } if (f > 1) { rect(x - 2, Y - 10, 3, 1, WHITE); dot(x, Y - 9, WHITE); dot(x - 1, Y - 8, WHITE); rect(x - 2, Y - 7, 3, 1, WHITE); } else dot(x - 1, Y - 6, WHITE); },
  hold: (x, y, w, c, l, f) => { const t = body(x, y, w, c, [0, 1, 0, -1][f], { fright: true }); hand(x - 4, t - 4); hand(x + 3, t - 4); },
  reach: (x, y, w, c, l, f) => { const t = body(x, y, w, c, 2, {}); hand(x + 3, t - 5 - (f % 2)); hand(x - 5, t + 4); rect(x + 4, t - 12 - (f % 2), 1, 8, '#c89868'); rect(x + 2 + (f > 1 ? 1 : 0), t - 16 - (f % 2), 5, 4, '#f0b8d8'); rect(x + 2, t - 14 - (f % 2), 5, 1, '#d088b0'); },
  climb: (x, y, w, c, l, f, k) => { const t = body(x, y, w, c, 2, { feet: [1, 0, 2, 0][f] }); hand(x - 3, t - 1 - (f < 2 ? 1 : 0)); hand(x + 2, t - 1 - (f < 2 ? 0 : 1)); if (k) TOOL[k]?.(x, t + 7); },
  give: (x, y, w, c, l, f, k) => { const s = l < 0 ? -1 : 1, t = body(x, y, w, c, l, {}); hand(x + s * 5 - (s < 0 ? 1 : 0), t + 3); hand(x + s * 4 - (s < 0 ? 1 : 0), t + 5); if (k) TOOL[k]?.(x + s * 6, t + 4); },
  drill: (x, y, w, c, l, f) => { const t = body(x, y, w, c, l, { feet: f < 2 ? 1 : 2 }); TOOL.spear(x + 4, t + 7); hand(x + 4, t + 3); hand(x - 5, t + 5); },
  salute: (x, y, w, c, l, f) => { const t = body(x, y - (f === 1 ? 1 : 0), w, c, 0, { mouth: f > 1 ? 1 : 0 }); hand(x + 3, t); hand(x - 5, t + 5); },
  lost: (x, y, w, c, l, f, k) => { TOOL[k]?.(x, y); }, // nobody: only what somebody was carrying
  dip: (x, y, w, c, l, f) => { const t = body(x, y + 3 + (f % 2), w, c, l, { fright: f !== 3, shut: f === 3, mouth: f % 2 }); hand(x - 6, t + 4 - (f % 2)); hand(x + 5, t + 3 + (f % 2)); rect(x - 7, y - 1, 15, 1, '#ffd890'); }, // up to the neck in soup
  hop: (x, y, w, c, l, f, k) => { const u = [0, 2, 3, 1][f], t = body(x, y - u, w, c, l, { feet: f ? 2 : 0 }); hand(x - 5, t + 3 - u); hand(x + 4, t + 3 - u); if (k) TOOL[k]?.(x, t - 3); },
  throw: (x, y, w, c, l, f) => { const s = l < 0 ? -1 : 1, t = body(x, y, w, c, l, { mouth: 1, feet: 1 }); hand(x - s * 5 - (s < 0 ? 0 : 1), t - 2 + (f % 2)); rect(x - s * 5 - 1, t - 5 + (f % 2), 3, 3, '#eef6ff'); hand(x + s * 4, t + 4); },
  dance: (x, y, w, c, l, f) => { const s = [-1, 1, 1, -1][f], t = body(x + (f % 2 ? s : 0), y - (f % 2), w, c, [0, 1, 0, -1][f], { feet: [1, 0, 2, 3][f], mouth: 1 }); hand(x - 5, t + (f < 2 ? -2 : 4)); hand(x + 4, t + (f < 2 ? 4 : -2)); },
  warm: (x, y, w, c, l, f) => { const t = body(x, y, w, c, l, { shut: f > 1 }); const s = l < 0 ? -1 : 1; hand(x + s * 4 - (s < 0 ? 1 : 0), t + 3); hand(x + s * 5 - (s < 0 ? 1 : 0), t + 5); rect(x - 2, t + 4, 1, 1, '#f08ca0'); },
  melt: (x, y, w, c, l, f) => { // it was so nice there that he stayed too long
    for (const [a, b, n] of [[-8, 0, 17], [-10, 1, 20], [-7, 2, 13]]) rect(x + a, y - 2 + b, n, 1, b === 1 ? '#a8dcf4' : '#7cc0e8'); rect(x - 6, y - 2, 4, 1, '#ffffff'); rect(x - 4, y - 5, 9, 3, w[0]); rect(x - 5, y - 3, 11, 1, tone(w[0], -0.2)); rect(x - 4, y - 5, 2, 1, '#ffffff');
    const t = y - 9; rect(x - 3, t + 1, 6, 3, c); rect(x - 2, t, 4, 1, mix(c, '#ffffff', 0.5)); rect(x - 3, t + 1, 1, 3, mix(c, '#ffffff', 0.5)); rect(x + 2, t + 2, 1, 3, mix(c, '#1c2470', 0.4)); for (const k of [-2, 1]) dot(x + k, t + 2, INK); rect(x - 1, t + 3, 1, 2 + (f >> 1), '#ffffff'); dot(x + 4, y - 6 + f, DRIP); w[1](x + 1, t + 1);
  },
  shiver: (x, y, w, c, l, f) => { const t = body(x + (f % 2), y, w, mix(c, '#8cc4f0', 0.4), l, { fright: true, squat: 1 }); hand(x - 2 + (f % 2), t + 4); hand(x + 1 + (f % 2), t + 4); if (f > 1) { dot(x + 7, t, '#eaf6ff'); dot(x + 8, t - 1, '#eaf6ff'); } },
  sing: (x, y, w, c, l, f) => { const t = body(x, y, w, c, 0, { shut: f < 2, mouth: 2 }); hand(x - 5, t + 5); hand(x + 4, t + 5); if (f === 1 || f === 2) { rect(x + 6, t - 7 + f, 1, 4, '#ffe070'); dot(x + 5, t - 4 + f, '#ffe070'); dot(x + 7, t - 7 + f, '#ffe070'); } },
  cheer: (x, y, w, c, l, f, k) => { const u = f === 1 || f === 2 ? 2 : 0, t = body(x, y - u, w, c, 0, { mouth: 1, feet: u ? 2 : 0 }); hand(x - 5, t - 3); hand(x + 4, t - 3 + (f === 3 ? 1 : 0)); if (k) TOOL[k]?.(x + 5, t - 3); },
  knit: (x, y, w, c, l, f) => { const t = body(x, y - 1, w, c, 0, { feet: null, squat: 1, shut: f === 0 }); rect(x - 4, y - 1, 2, 1, BOOT); rect(x + 3, y - 1, 2, 1, BOOT); line(x - 4, t + 1 + (f % 2), x + 4, t + 3, '#e05870'); line(x - 4, t + 5, x + 4, t + 4 + (f % 2), '#f48ca0'); line(x + 3, t + 5, x + 7, y - 2, '#e05870'); rect(x - 2, t + 6, 5, 2, '#e05870'); hand(x - 5, t + 5); hand(x + 4, t + 5); rect(x + 7, y - 3, 3, 3, '#e05870'); },
  shovel: (x, y, w, c, l, f) => { const s = l < 0 ? -1 : 1, t = body(x, y, w, c, l, { feet: f % 2 }); const u = f < 2 ? 0 : 4; line(x + s * 2, t + 4, x + s * 8, y - 2 - u, '#c89868'); rect(x + s * 8 - 1, y - 3 - u, 4, 3, '#a0a8d0'); if (f > 1) rect(x + s * 8 - 1, y - 6 - u, 4, 3, '#eef6ff'); hand(x + s * 3, t + 4); hand(x + s * 5, t + 6 - (u >> 1)); },
  stoke: (x, y, w, c, l, f) => { const t = body(x, y, w, c, 2, { feet: f % 2 }); line(x + 4, t + 6, x + 4, t - 3 - (f % 2) * 3, '#c89868'); rect(x + 3, t - 6 - (f % 2) * 3, 4, 3, '#2c2440'); hand(x + 3, t + 3); hand(x + 3, t); },
  scrub: (x, y, w, c, l, f) => { const s = l < 0 ? -1 : 1, t = body(x, y - 1, w, c, l, { feet: null, squat: 1 }); rect(x - s * 4 - 1, y - 1, 3, 1, BOOT); hand(x + s * 4, t + 6); hand(x + s * 6 - 1, t + 6); rect(x + s * 6 - 2, y - 2, 6, 2, '#d8a868'); for (let i = 0; i < 4; i++) rect(x + s * 6 - 4 + i * 3, y - 1 - ((i + f) % 2), 2, 1 + ((i + f) % 2), '#f4faff'); },
  fold: (x, y, w, c, l, f) => { const t = body(x, y, w, c, l, {}); rect(x - 4, t + 4, 9, f < 2 ? 5 : 3, '#f0ecfc'); rect(x - 4, t + (f < 2 ? 8 : 6), 9, 1, '#b8b0dc'); hand(x - 6, t + 3 + (f % 2)); hand(x + 5, t + 3 + (f % 2)); },
  saw: (x, y, w, c, l, f) => { const s = l < 0 ? -1 : 1, t = body(x + (f % 2) * s, y, w, c, l, { feet: f % 2 ? 1 : 2 }); rect(x + (s > 0 ? 3 : -11) + (f % 2) * s, t + 4, 9, 2, '#d0d8f4'); for (let i = 0; i < 9; i += 2) dot(x + (s > 0 ? 3 : -11) + (f % 2) * s + i, t + 6, '#a0a8d0'); hand(x + s * 3 + (f % 2) * s, t + 3); },
  feast: (x, y, w, c, l, f, k) => { const t = body(x, y, w, c, l, { feet: null, squat: 1, shut: f === 0, mouth: f % 2 }); hand(x - 4, t + 4 + (f % 2)); hand(x + 3, t + 4 - (f % 2)); if (k) TOOL[k]?.(x + 4, t + 5 - (f % 2)); rect(x + 6, y - 2, 4, 2, '#f08c44'); },
  bounce: (x, y, w, c, l, f) => POSE.cheer(x, y, w, c, l, 1 + (f % 2)),
};
const kept = new Map();
/** One picture. dir: left, right, up, down. */
export function mini(job, pose, dir, f, fur = 0, carry = '') {
  const flip = dir === 'left', key = `${job}|${pose}|${flip ? 'right' : dir}|${f}|${fur}|${carry ?? ''}`; let c = kept.get(key);
  if (!c) {
    const g = grid(CW, CH); const w = WEAR[job] ?? WEAR.bare, fn = POSE[pose] ?? POSE.idle; fn(CX, B, w, FUR[fur], dir === 'up' ? 2 : dir === 'down' ? 0 : 1, f, carry || null); if (pose === 'dip') for (let i = B * CW; i < g.a.length; i++) g.a[i] = 0;
    const a = g.a.slice(); for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (!a[y * CW + x] && ((x && a[y * CW + x - 1]) || (x < CW - 1 && a[y * CW + x + 1]) || (y && a[(y - 1) * CW + x]) || (y < CH - 1 && a[(y + 1) * CW + x]))) g.a[y * CW + x] = EDGE;
    const small = canvasOf(g); c = document.createElement('canvas'); c.width = CW * P; c.height = CH * P; const k = c.getContext('2d'); k.imageSmoothingEnabled = false; k.drawImage(small, 0, 0, c.width, c.height); kept.set(key, c);
  }
  return c;
}
const SPEED = { walk: 6, carry: 7, skate: 9, fall: 7, panic: 5, sit: 40, sleep: 34, hold: 26, reach: 8, climb: 8, give: 20, drill: 11, salute: 14, hop: 6, throw: 8, dance: 9, warm: 30, shiver: 3, melt: 22, dip: 14, lost: 999, sing: 13, cheer: 8, knit: 9, shovel: 12, stoke: 12, scrub: 6, fold: 14, saw: 7, feast: 12, bounce: 6, idle: 26 };
/** Draws somebody with their feet at (x, y) of the world. m: { x, y, job, pose, dir, t, carry, lift, k } */
export function drawMini(ctx, m, cx, cy, shadow = true) {
  const X = Math.round(m.x / P) * P - cx, F = Math.round(m.y / P) * P - cy, Y = F - Math.round((m.lift ?? 0) / P) * P; if (X < -60 || X > 1020 || Y < -20 || Y > 740) return;
  const pose = m.pose === 'warm' && m.k % 9 === 4 ? 'melt' : m.pose, c = mini(m.job, pose, m.dir ?? 'down', Math.floor((m.t ?? 0) / (SPEED[pose] ?? 12)) & 3, m.k % 4, m.carry);
  if (m.pose === 'warm' && pose !== 'melt') { const w = 5 + (m.k * 7) % 4; ctx.fillStyle = 'rgba(168,224,250,0.75)'; ctx.fillRect(X - w * 3, F, w * 6 + 3, 3); ctx.fillRect(X - w * 3 + 6, F + 3, w * 6 - 6, 3); ctx.fillStyle = '#ffffff'; ctx.fillRect(X - 6, F, 6, 3); } // wet where they stand
  if (shadow && !(m.lift > 8) && m.pose !== 'lost') { ctx.fillStyle = 'rgba(38,30,92,0.34)'; ctx.fillRect(X - 12, F - 3, 27, 3); ctx.fillRect(X - 9, F, 21, 3); }
  if (m.dir === 'left') { ctx.save(); ctx.translate(X + 2, Y); ctx.scale(-1, 1); ctx.drawImage(c, -CX * P, -B * P); ctx.restore(); } else ctx.drawImage(c, X - CX * P, Y - B * P);
  if (m.ball) { const [s, u] = m.ball, bx = Math.round((X - s * (20 + u * 250)) / P) * P, by = Math.round((Y - 24 - Math.sin(u * Math.PI) * 60) / P) * P; ctx.fillStyle = '#5a68b4'; ctx.fillRect(bx - 3, by - 3, 12, 12); ctx.fillStyle = '#f0f7ff'; ctx.fillRect(bx, by, 6, 6); }
}

// ---- big things carried by many: 3 px a dot, foot in the middle of the bottom edge
const L = {
  log: [54, 20, (x, b) => { quad(x - 24, b - 12, 48, 11, '#8c5c54', rows({ h: 4, l: 14, k: 0.08 })); quad(x + 19, b - 12, 6, 11, '#e0b080'); rect(x + 21, b - 8, 2, 3, '#b07c50'); rect(x - 14, b - 14, 20, 2, SNOWLIT); quad(x - 8, b - 17, 3, 5, '#7c4c48'); }],
  mitten: [48, 26, (x, b) => { stack(x - 2, b - 19, b - 1, 12, 18, '#d8404c', knit, { h: 4, q: 1, s: 2, j: 0 }); quad(x + 14, b - 18, 8, 17, '#f4eefa'); quad(x - 8, b - 24, 10, 7, '#d8404c', knit); }],
  key: [60, 24, (x, b) => { quad(x - 28, b - 18, 16, 16, GOLD, steel); quad(x - 24, b - 14, 8, 8, '#8284bc', null, { edge: tone(GOLD, -0.6) }); quad(x - 12, b - 12, 38, 5, GOLD); quad(x + 14, b - 8, 4, 7, GOLD); quad(x + 21, b - 8, 4, 5, GOLD); }],
  spoon: [80, 20, (x, b) => { lump(x - 28, b - 8, 10, 7, '#c0c8ec', null, { k: 0 }); lump(x - 28, b - 8, 6, 4, '#8c98cc', null, { k: 0 }); quad(x - 19, b - 9, 50, 3, '#c0c8ec'); quad(x + 28, b - 11, 9, 7, '#c0c8ec'); }],
  carpet: [104, 26, (x, b) => { quad(x - 48, b - 20, 96, 18, '#a83450', (p, q, c) => ((q - b + 40) % 9 === 0 ? tone(c, -0.3) : (p * 2 + q) % 13 === 0 ? GOLD : c)); for (const s of [-50, 45]) { quad(x + s, b - 20, 6, 18, GOLD); rect(x + s + 2, b - 14, 2, 6, '#7c2c48'); } for (const k of [-20, 16]) quad(x + k, b - 21, 3, 20, '#5c78b0'); }],
  mirror: [88, 66, (x, b) => { quad(x - 41, b - 60, 82, 56, GOLD, (p, q, c) => ((p + q * 2) % 11 === 0 ? tone(c, 0.3) : c)); quad(x - 36, b - 55, 72, 46, '#94bce8', (p, q, c) => { const v = (p + q * 2 + 900) % 60; return v < 9 ? '#d4ecfc' : v < 13 ? '#b4d4f4' : q > b - 24 ? tone(c, -0.1) : c; }); for (const [i, j] of [[-43, 62], [36, 62], [-43, 9], [36, 9]]) quad(x + i, b - j, 7, 7, tone(GOLD, 0.2)); }],
  pillow: [52, 24, (x, b) => { lump(x, b - 10, 23, 9, '#ece6fa', (p, q, c) => ((p - q * 2 + 900) % 14 === 0 ? tone(c, -0.12) : c), { k: 0.04, ph: 1 }); for (const s of [-22, 20]) rect(x + s, b - 4, 3, 4, '#e890a8'); }],
};
export function drawLoad(ctx, h, cx, cy) {
  const [w, H, f] = L[h.thing], c = picture('ccload' + h.thing, w, H, () => { rough(0); f(w >> 1, H); }), down = h.fell >= 0, X = Math.round((h.x - w * P / 2) / P) * P - cx, Y = Math.round((h.y - H * P) / P) * P - cy - (down ? 9 : h.thing === 'mirror' ? 18 : 27); if (X > 960 || X + w * P < 0 || Y > 640 || Y + H * P < 0) return;
  ctx.imageSmoothingEnabled = false; if (h.dir === 'left') { ctx.save(); ctx.translate(X + w * P, Y); ctx.scale(-1, 1); ctx.drawImage(c, 0, 0, w * P, H * P); ctx.restore(); } else ctx.drawImage(c, X, Y, w * P, H * P);
}
/** The noises they make, one now and then for a whole crew: a word at the most. (`warm` is for whoever has found something warm.) */
export const WORDS = {
  line: ['OOP.', 'THIS WAY?', 'MITTEN?', 'HUP. HUP.', 'OW.', 'HM.'], queue: ['HM.', 'NOW?', 'OOH.'], haul: ['HUP. HUP.', 'HEAVY.', 'THIS WAY?'], scrub: ['SCRUB.', 'WET.'], heap: ['UP.', 'UP?', 'WOBBLE.'], crowd: ['COLD.', 'SOUP?', 'HM.', 'OOH.'],
  relay: ['HERE.', 'HERE?'], drill: ['STAMP.', 'STAMP?'], snowball: ['SNOW!', 'OW.'], warm: ['WARM.', 'WARM!', 'MM.'], bump: ['OOF.', 'WALL.', 'WALL?'], soup: ['SOUP!', 'WET.'], won: ['KING!', 'SOUP!', 'SHH.', 'WARM.'],
};
export { TOOL, WEAR };
