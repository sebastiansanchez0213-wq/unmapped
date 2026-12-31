// The seven houses of Coldcourt's village, which you can walk into (E at the door): whose they are, what is in them, and
// what you can do there. Each room is one still picture, 240 by 160 dots, below the southern end of the map, where
// nobody can walk. Whatever you do in a house lights its window. Plain rules; no drawing, no input.

const W = 960, H = 640, TOP = 13200, GAP = 1300;
/** x, y: the doorstep outside. who: the owner's hat, and where he stands (px in the room). block: what is in the way in there: [left, back, right, front]. */
export const HOMES = [
  { id: 'soup', name: 'SOUP HOUSE', x: 6640, y: 8140, who: ['cook', 640, 372], block: [[300, 200, 700, 344], [100, 440, 330, 500], [752, 200, 880, 300]] },
  { id: 'mitten', name: 'MITTEN HOUSE', x: 5860, y: 8230, who: ['knit', 236, 400], block: [[84, 200, 876, 262], [690, 420, 850, 480]] },
  { id: 'bell', name: 'BELL MENDER', x: 6200, y: 7850, who: ['bell', 700, 470], block: [[84, 200, 876, 272], [740, 380, 876, 460]] },
  { id: 'sled', name: 'SLED SHOP', x: 5160, y: 8330, who: ['shovel', 330, 420], block: [[84, 200, 876, 256], [120, 380, 290, 440]] },
  { id: 'ice', name: 'ICE CUTTER', x: 6020, y: 8880, who: ['scrub', 480, 480], block: [[84, 200, 876, 240], [140, 330, 268, 396], [316, 330, 444, 396], [516, 330, 644, 396], [692, 330, 820, 396]] },
  { id: 'inn', name: 'THE INN', x: 8420, y: 8170, who: ['clerk', 200, 470], block: [[84, 200, 876, 372], [110, 490, 280, 540]] },
  { id: 'toys', name: 'TOY MAKER', x: 4700, y: 7920, who: ['lamp', 640, 330], block: [[84, 200, 876, 256], [270, 372, 690, 452]] },
];
export const ROOMTOP = TOP - 200, FLOOR = [92, 224, 868, 604], DOORWAY = [480, 580];
export const origin = i => [600 + i * GAP, TOP];
/** Which house is (x, y) inside of, or -1. */
export function homeAt(x, y) { if (!(y > TOP)) return -1; const i = Math.floor((x - 600) / GAP); return i >= 0 && i < HOMES.length && x - 600 - i * GAP < W && y < TOP + H ? i : -1; }
export function homeSolid(x, y) {
  const i = homeAt(x, y); if (i < 0) return true; const [ox, oy] = origin(i), u = x - ox, v = y - oy;
  return u < FLOOR[0] || u > FLOOR[2] || v < FLOOR[1] || v > FLOOR[3] || HOMES[i].block.some(b => u > b[0] && u < b[2] && v > b[1] && v < b[3]);
}
export const inHome = (i, x, y) => { const [a, b] = origin(i); return [a + x, b + y]; };
export const BELLS4 = [[200, 312], [340, 312], [500, 312], [660, 312]], ICE4 = [[204, 424], [380, 424], [580, 424], [756, 424]];
const SPOT = { soup: [[500, 372], 74], mitten: [[800, 380], 80], sled: [[600, 330], 90], inn: [[560, 400], 120], toys: [[480, 480], 110] };

const fresh = () => ({ lit: HOMES.map(() => false), n: HOMES.map(() => 0), pull: -9999, wind: -9999, rung: 0, ring: [-999, -999, -999, -999], fell: -9999, ice: [0, 0, 0, 0], chip: [-99, -99, -99, -99], bed: -9999 });
export const home = ws => (ws.home?.ice ? ws.home : (ws.home = fresh()));
/** Is there light in the window? Every step of the story lights one, and so does whatever you do inside. */
export const lit = (ws, i) => !!(ws?.won || (ws?.step ?? 0) > i || ws?.home?.lit?.[i]);
/** How big the fire on the square is, from 0 (nearly out) to 8. */
export const blaze = ws => (ws.won ? 8 : Math.min(7, Math.max(ws.step ?? 0, HOMES.filter((_, i) => lit(ws, i)).length)));

/** What there is to press E at in house `i`: [place, reach, what, how high the mark is]. */
export function spots(ws, i) {
  const h = HOMES[i], out = [[inHome(i, ...DOORWAY), 62, { out: i }, 0], [inHome(i, h.who[1], h.who[2]), 64, { owner: i }, 0]], s = SPOT[h.id], hm = ws.home;
  if (s) out.push([inHome(i, ...s[0]), s[1], { thing: i }, 40]);
  if (h.id === 'bell') BELLS4.forEach((b, k) => out.push([inHome(i, ...b), 60, { bell: k }, 60]));
  if (h.id === 'ice') ICE4.forEach((b, k) => { if ((hm?.ice?.[k] ?? 0) < 3) out.push([inHome(i, ...b), 70, { block: k }, 60]); });
  return out;
}
const WORD = {
  soup: ['COOK: SOUP.', 'He tastes your bowl to see if it is soup. It was.', 'The King has had all the good bits. This is the rest.'],
  mitten: ['KNITTER: BIG?', 'They were told that the King\'s hands are cold.', 'Nobody has ever seen his hands.'],
  bell: ['MENDER: BONG?', 'He hits a bell with his head, to see if it is mended.', 'From small to big, it is a tune. He has never got to the end.'],
  sled: ['SLEDDER: WHEE.', 'There is a hole in his wall, the shape of a sled.', 'There is one in the wall across the street, too.'],
  ice: ['CUTTER: ICE.', 'He saws it into blocks, and stacks them. He lives in the stack.', 'There are things in some of them.'],
  inn: ['INNKEEPER: TALL?', 'He holds a tape against you, and shakes his head.', 'The bed is for one very tall guest. The guest has never come.'],
  toys: ['TOY MAKER: KING.', 'He can make anything, as long as it is a king.', 'He made a horse once. It is a king, lying down.'],
};
const say = (p, t) => { p.notice = t; p.noticeId = (p.noticeId ?? 0) + 1; }, tell = (p, ...l) => { p.talk = { n: (p.talk?.n ?? 0) + 1, lines: l }; };
const light = (ws, i, p, t) => { const h = home(ws); if (h.lit[i]) return say(p, t); const was = lit(ws, i); h.lit[i] = true; say(p, was ? t : `${t}. A WINDOW LIGHTS UP`); };
const FOUND = ['A BOOT. THE KING HAS BEEN LOOKING FOR IT', 'A FISH. IT LOOKS ANNOYED, AND LEAVES', 'ONE OF THEM. HE WALKS OFF, AND DOES NOT ASK', 'A SHIP PART! HOW DID THAT GET IN THERE?'];
/** E in a house. heal(p): warm through. Returns true if it did something. */
export function use(ws, p, t, state, heal) {
  const h = home(ws), T = ws.t ?? 0;
  if (t.owner !== undefined) return tell(p, ...WORD[HOMES[t.owner].id]);
  if (t.bell !== undefined) {
    h.ring[t.bell] = T; if (h.rung === 4) h.rung = 0; h.rung = t.bell === h.rung ? h.rung + 1 : t.bell === 0 ? 1 : 0;
    if (h.rung === 4) { h.fell = T; h.ring = [T, T + 8, T + 16, T + 24]; return light(ws, 2, p, 'THE WHOLE TUNE! ALL THE SNOW FALLS OFF THE ROOF, ONTO HIM'); }
    return say(p, h.rung ? ['', 'BING', 'BING, BANG', 'BING, BANG, BONG...'][h.rung] : 'CLONK. FROM SMALL TO BIG');
  }
  if (t.block !== undefined) {
    const k = t.block, n = ++h.ice[k]; h.chip[k] = T; if (n < 3) return say(p, n === 1 ? 'CHIP' : 'CRACK. ONCE MORE');
    if (k === 3 && !h.paid) { h.paid = true; if (state?.aboard) state.aboard.parts = Math.min(99, (state.aboard.parts ?? 0) + 2); } return light(ws, 4, p, FOUND[k]);
  }
  const id = HOMES[t.thing].id, n = ++h.n[t.thing];
  if (id === 'soup') { heal?.(p); return light(ws, 0, p, ['HOT SOUP. YOU ARE WARM TO THE TOES', 'HOT SOUP. THERE WAS A SPOON IN IT, AND A COOK', 'HOT SOUP. IT TASTES OF MITTEN'][(n - 1) % 3]); }
  if (id === 'mitten') { if (T - h.pull < 620) return say(p, 'THEY ARE STILL KNITTING IT UP AGAIN'); h.pull = T; if (!ws.warmhands) { ws.warmhands = true; return light(ws, 1, p, 'YOU PULL A THREAD. OH NO. THEY GIVE YOU MITTENS, SO THAT YOU STOP'); } return light(ws, 1, p, 'YOU PULL A THREAD. OH NO'); }
  if (id === 'sled') { if (ws.sled) return say(p, 'YOU HAVE ONE. THE HILL IS FAR EAST, WHERE THE ROAD ENDS'); ws.sled = true; return light(ws, 3, p, 'A SLED! THE HILL IS FAR EAST, WHERE THE ROAD ENDS'); }
  if (id === 'inn') { heal?.(p); h.bed = T; return light(ws, 5, p, ['YOU LIE DOWN. SIX OF THEM ARE KEEPING IT WARM', 'YOUR FEET DO NOT EVEN REACH THE PILLOW', 'THE GUEST BOOK HAS ONE LINE IN IT: TOMORROW'][(n - 1) % 3]); }
  if (T - h.wind < 260) return say(p, 'THEY ARE STILL FALLING OFF'); h.wind = T; return light(ws, 6, p, ['HE WINDS THEM UP. THEY ALL WALK OFF THE TABLE', 'AGAIN. NOT ONE OF THEM LOOKS WHERE HE IS GOING', 'THIS ONE LOOKS LIKE YOU. IT HAS A CROWN ON'][(n - 1) % 3]);
}
