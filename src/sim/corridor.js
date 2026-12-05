// CORRIDOR (Corridor.java): a school that never ends. Find 3 homework pages, open locker 207, hand it all in
// at the office. The crew share one school. No drawing, no input; the state is plain data.

import { hash } from './smallplanet.js';
import { mod } from './mathutil.js';

export const B = 1200, HALL = 220, WALL = 40;
const COLS = 20, ROWS = 15;
export const W = COLS * B, H = ROWS * B;
const M = 2 * B, PX = (COLS - 4) * B, PY = (ROWS - 4) * B; // the loop: how far before it repeats
export const CLASS = 0, LIBRARY = 1, LAB = 2, ART = 3, MUSIC = 4, CAFE = 5, CLOSET = 6, TOILETS = 7, OFFICE_ROOM = 8;
export const KIND = ['CLASSROOM', 'LIBRARY', 'SCIENCE LAB', 'ART ROOM', 'MUSIC ROOM', 'CAFETERIA', 'JANITOR', 'RESTROOMS', 'OFFICE'];
const PAGE_ROOM = [[5, 4], [15, 9], [8, 11]];
const OFFICE_B = [16, 6];
export const LOCKER = { x: 12 * B + 640, y: 4 * B + 60 };

export const bx = x => Math.floor(x / B);
export const by = y => Math.floor(y / B);
/** Which repeat of the school a block is (the loop makes block 18 the same as block 2). */
export const px = b => mod(b - 2, COLS - 4);
export const py = b => mod(b - 2, ROWS - 4);
export const roomX = b => b * B + (HALL + WALL + B) / 2;
export const roomY = b => b * B + (HALL + WALL + B) / 2;
export const doorX = b => b * B + 710;
export const OFFICE = { x: roomX(OFFICE_B[0]), y: roomY(OFFICE_B[1]) - 200 };

export function kind(a, b) {
  const i = px(a), j = py(b);
  if (i === px(OFFICE_B[0]) && j === py(OFFICE_B[1])) return OFFICE_ROOM;
  const h = hash(i, j, 77);
  return h < 0.42 ? CLASS : h < 0.52 ? LIBRARY : h < 0.62 ? LAB : h < 0.70 ? ART : h < 0.77 ? MUSIC : h < 0.84 ? CAFE : h < 0.92 ? TOILETS : CLOSET;
}

export function number(a, b) {
  let n = 100 + py(b) * 9 + px(a) * 3 % 97;
  if (n === 207) n++;
  return `${n}`;
}

export const hall = (x, y) => mod(Math.trunc(x), B) < HALL || mod(Math.trunc(y), B) < HALL;

/** 0 hall, 1 wall, 2 room floor. */
export function at(x, y) {
  const a = mod(Math.trunc(x), B), b = mod(Math.trunc(y), B);
  if (a < HALL || b < HALL) return 0;
  if (b < HALL + WALL && Math.abs(a - 710) < 80) return 2; // the door
  if (a < HALL + WALL || a >= B - WALL || b < HALL + WALL || b >= B - WALL) return 1;
  return 2;
}

export const pagePos = (i, clock) => ({
  x: roomX(PAGE_ROOM[i][0]) + (i - 1) * 180,
  y: roomY(PAGE_ROOM[i][1]) + 140 + Math.sin(clock * 0.04 + i) * 6,
});

const count = pages => pages.filter(Boolean).length;
const near = (p, t, r) => Math.hypot(p.x - t.x, p.y - t.y) < r;
const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const INTRO = ['CORRIDOR: lockers and humming lights, as far as you can see. And further. And round again.',
  'Three pages of your homework blew into the empty classrooms. Find them, then hand them in at the office.'];
const LINES = ['', 'THE SAME HALL AGAIN.', "WASN'T THIS DOOR OPEN?", 'THE LIGHTS ARE GETTING WORSE.', 'YOUR NAME IS SCRATCHED INTO THE LOCKERS.',
  'YOU HAVE ALWAYS BEEN HERE.', 'THE BELL WILL NEVER RING.'];

function take(ws, player, i) {
  ws.page[i] = true;
  say(player, `HOMEWORK PAGE ${count(ws.page)} OF 3`);
}

export const corridor = {
  name: 'Corridor',
  mapW: W,
  mapH: H,
  pad: { x: 10 * B + 110, y: 7 * B + 110 },
  create: () => ({ page: [false, false, false], bag: false, handed: false, loops: 0 }),
  solid: (ws, x, y) => x < 40 || y < 40 || x > W - 40 || y > H - 40 || at(x, y) === 1,

  arrive(state, ws, player) {
    tell(player, ...INTRO);
  },

  /** The planet's rules for one player outside, once a tick. */
  walked(state, ws, player) {
    // the loop: far enough out, you are quietly carried one whole school back, where everything looks the same
    let x = player.x, y = player.y;
    if (x < M) x += PX; else if (x > W - M) x -= PX;
    if (y < M) y += PY; else if (y > H - M) y -= PY;
    if (x !== player.x || y !== player.y) {
      Object.assign(player, { x, y });
      ws.loops++;
      say(player, LINES[Math.min(ws.loops, LINES.length - 1)]);
    }
    for (let i = 0; i < 3; i++) if (!ws.page[i] && near(player, pagePos(i, state.tick), 70)) take(ws, player, i);
  },

  /** What E would use from where the player stands: { x, y } for the arrow, or null. */
  target(state, ws, player) {
    for (let i = 0; i < 3; i++) {
      const g = pagePos(i, state.tick);
      if (!ws.page[i] && near(player, g, 120)) return { x: g.x, y: g.y, page: i };
    }
    if (!ws.bag && near(player, LOCKER, 110)) return { x: LOCKER.x, y: LOCKER.y, locker: true };
    if (!ws.handed && near(player, OFFICE, 120)) return { x: OFFICE.x, y: OFFICE.y, office: true };
    return null;
  },

  use(state, ws, player) {
    const t = this.target(state, ws, player);
    if (!t) return;
    if (t.page !== undefined) take(ws, player, t.page);
    else if (t.locker) {
      if (count(ws.page) < 3) tell(player, 'LOCKER 207. The combination is scribbled across your three homework pages.', 'Find all the pages first.');
      else { ws.bag = true; say(player, 'YOUR BACKPACK! (12-34-07)'); }
    } else if (!ws.bag) tell(player, 'THE EMPTY OFFICE: the desk is covered in dust. Locker 207 is still locked.', 'Find all three pages to recover the combination.');
    else {
      ws.handed = true;
      ws.loops = 0;
      say(player, 'HANDED IN!');
      tell(player, 'The papers slide into the empty in-tray.', 'The final bell rings once. For a moment, every light in the school comes on.');
    }
  },

  /** The notepad: [text, done]. */
  objectives: ws => [
    [count(ws.page) >= 3 ? 'HOMEWORK PAGES: ALL 3 FOUND' : `FIND YOUR HOMEWORK PAGES IN THE CLASSROOMS (${count(ws.page)}/3)`, count(ws.page) >= 3],
    [ws.bag ? 'BACKPACK: GOT IT' : 'OPEN LOCKER 207', ws.bag],
    [ws.handed ? 'HOMEWORK: HANDED IN' : 'HAND IT IN AT THE OFFICE', ws.handed],
  ],
  music: ws => (ws.loops < 3 ? 'doodlum' : ws.loops > 3 && ws.loops % 2 === 0 ? 'hollowhall' : 'corridor_veil'),
};
