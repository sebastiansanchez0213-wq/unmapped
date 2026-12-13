// THE PUNCHING YARD: a test world for trying powers. It is not on the star chart and no story leads to it: only the admin
// menu on the title screen (F) and hovermode go here. Press I for any power. The state is the bags and their marks.

export const MW = 2400, MH = 1800, PAD = { x: 420, y: 1500 };

/** [kind, x, y]. bag: hangs and swings. heavy: barely moves. dummy: walks back and forth. pot: bursts and comes back. */
const LAYOUT = [
  ['bag', 760, 1250], ['bag', 920, 1250], ['bag', 1080, 1250], // a row, for lines and beams
  ['bag', 1500, 1180], ['bag', 1590, 1110], ['bag', 1680, 1180], ['bag', 1540, 1270], ['bag', 1640, 1270], // a knot, for blasts
  ['heavy', 1200, 820],
  ['dummy', 700, 620], ['dummy', 1700, 560], // moving, for seekers
  ['pot', 2000, 1360], ['pot', 2070, 1360], ['pot', 2140, 1360], ['pot', 2000, 1440], ['pot', 2070, 1440], ['pot', 2140, 1440],
  ['bag', 420, 420], ['bag', 2100, 380], // far off, for long reach
];
export const SIZE = { bag: 26, heavy: 44, dummy: 24, pot: 18 };
const HEALTH = { bag: 60, heavy: 300, dummy: 40, pot: 6 };
const BACK = 150; // ticks before a broken one is hung up again

export const create = () => ({
  clock: 0, total: 0,
  bags: LAYOUT.map(([kind, x, y]) => ({ kind, x, y, hx: x, hy: y, vx: 0, vy: 0, hp: HEALTH[kind], max: HEALTH[kind], hurt: 0, held: 0, down: 0, last: 0, taken: 0 })),
});

/** A blow on one (movehits.js calls this). */
export function punch(ws, b, damage) {
  if (b.down) return;
  b.hurt = 16;
  b.last = damage;
  b.taken += damage;
  ws.total += damage;
  b.hp -= damage;
  if (b.hp <= 0) b.down = BACK;
}

function tick(state, ws) {
  ws.clock++;
  for (const b of ws.bags) {
    if (b.hurt) b.hurt--;
    if (b.down) { if (--b.down === 0) Object.assign(b, { hp: b.max, taken: 0, x: b.hx, y: b.hy, vx: 0, vy: 0 }); continue; }
    if (b.held) { b.held--; continue; }
    const hx = b.kind === 'dummy' ? b.hx + Math.sin(ws.clock * 0.02 + b.hy) * 260 : b.hx, pull = b.kind === 'heavy' ? 0.08 : 0.04;
    b.vx = (b.vx + (hx - b.x) * pull) * 0.86;
    b.vy = (b.vy + (b.hy - b.y) * pull) * 0.86;
    b.x += b.vx;
    b.y += b.vy;
  }
}

export const proving = {
  name: 'Proving',
  mapW: MW,
  mapH: MH,
  pad: PAD,
  create,
  music: () => 'tune_town',
  solid: (ws, x, y) => x < 40 || y < 260 || x > MW - 40 || y > MH - 40,
  arrive(state, ws, player) { player.notice = 'THE PUNCHING YARD. PRESS I FOR ANY POWER. HIT WHATEVER YOU LIKE.'; player.noticeId = (player.noticeId ?? 0) + 1; },
  walked() {},
  tick,
  command: () => false,
  target: () => null,
  use() {},
  objectives: () => [['PRESS I: PICK ANY POWER', false, true], ['HIT THE BAGS. THEY COME BACK.', false, true]],
};
