// What the abilities look like (sim/moves.js). Everything is drawn in square pixels on a 3 px grid, the size of the pixels in the
// player's own figure: the slash, the dash's afterimages, the bolts, the hook and its chain, the fire, the lock-on corners, the two
// boxes at the bottom (Z and C), the question beside a hidden item, and the admin's list (I).

import { bound, keyName } from './binds.js';
import { carried, CHARGED, TOGGLES, toggledOn, juice, JUICE, JUICE_MIN, MOVES, MOVE_IDS, HIDDEN, RANGE, PASSIVE, kit, nearSpot } from '../sim/moves.js';
import { targets } from '../sim/movehits.js';
import { VIEW_W as W, VIEW_H as H } from '../sim/space.js';
import { drawCrewMember } from './outfitart.js';
import { drawText, textWidth } from './pixeltext.js';
import { sfx } from './audio.js';

const P = 3;
let admin = false, slot = 0, hover = null, heard = 0, sent = '', shown = null, cheered = '', saw = 0;
const inside = (x, y, [bx, by, bw, bh]) => x >= bx && x < bx + bw && y >= by && y < by + bh;
const SLOT = i => (i === 2 ? [W - 108, H - 128, 94, 56] : [W - 210 + i * 102, H - 66, 94, 56]); // (2: the on-and-off one, TAB, above the others)
let adminScroll = 0; // how far down the list of abilities is scrolled, in pixels
const LIST_TOP = 90, LIST_H = 482, ROW_H = 68;
const scrollMax = () => Math.max(0, Math.ceil(MOVE_IDS.length / 3) * ROW_H + 8 - LIST_H);
const scrollBy = d => { adminScroll = Math.max(0, Math.min(scrollMax(), adminScroll + d)); };
if (typeof window !== 'undefined') window.addEventListener('wheel', e => { if (admin) scrollBy(Math.sign(e.deltaY) * ROW_H); }, { passive: true });
const CELL = i => [66 + (i % 3) * 278, 96 + Math.floor(i / 3) * ROW_H - adminScroll, 270, 64];
const SLOTPICK = i => [590 + i * 130, 52, 120, 30];
const lift = player => (player.area === 'deck' ? 86 : 0); // aboard, the boxes sit above the prompt bar and the deck's plan
const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

// ---- square pixels ----
const snap = v => Math.round(v / P) * P;
/** One block, `s` across, centred, on the grid. */
function px(ctx, x, y, s, col) { const d = Math.max(P, snap(s)); ctx.fillStyle = col; ctx.fillRect(snap(x - d / 2), snap(y - d / 2), d, d); }
/** A filled round blob built from rows of blocks. */
function disc(ctx, x, y, r, col, squash = 1) {
  ctx.fillStyle = col;
  for (let j = -r * squash; j <= r * squash; j += P) { const w = Math.sqrt(Math.max(0, r * r - (j / squash) ** 2)); if (w >= 1) ctx.fillRect(snap(x - w), snap(y + j), Math.max(P, snap(w * 2)), P); }
}
/** A ring of blocks. */
function ring(ctx, x, y, r, s, col, squash = 0.55) { const n = Math.max(12, Math.round(r * 6.3 / (s * 1.2))); for (let i = 0; i < n; i++) { const a = i / n * 6.283; px(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r * squash, s, col); } }
function line(ctx, ax, ay, bx, by, s, col) { const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / s)); for (let i = 0; i <= n; i++) px(ctx, ax + (bx - ax) * i / n, ay + (by - ay) * i / n, s, col); }
const rnd = (a, b) => ((Math.imul(a ^ 0x5bd1, 2654435761) + Math.imul(b + 7, 40503)) >>> 8) % 1000 / 1000; // the same every frame

// ---- aiming ----
/** The two buttons under a found item. */
const INTO = i => [W / 2 - 260 + i * 265, H - 128, 255, 32];
/** Keys and clicks. `view` turns a place on screen into a place in the world. Returns the commands; `.used` are the clicks it took. */
import { inSewer } from '../sim/works.js';
const hurtAt = new Map(); let hurtOn = null; // what was last hurt, and when: only those show a bar
const ACT = ['act1', 'act2', 'act3']; // the slots' names (client/binds.js)
export function moveInput(input, state, player, view, seen = [], fire = false) {
  const out = [], { pressed } = input;
  out.used = new Set();
  if ((player.area !== 'planet' && player.area !== 'deck') || player.mini?.id) { admin = false; shown = null; return out; }
  const k = kit(player), won = player.got ? player.got.id + !!player.got.learned : '';
  if (won !== cheered) { cheered = won; if (won) sfx('glint', 100); }
  if (pressed.has('i')) { admin = !admin; adminScroll = 0; sfx(admin ? 'open' : 'close', 60); }
  if (admin) {
    if (pressed.has('escape')) admin = false;
    if (pressed.has('arrowdown') || pressed.has('s')) scrollBy(ROW_H);
    if (pressed.has('arrowup') || pressed.has('w')) scrollBy(-ROW_H);
    for (const c of input.clicks) out.used.add(c);
  }
  if (admin) {
    if (pressed.has('1')) slot = 0;
    if (pressed.has('2')) slot = 1;
    for (const c of input.clicks) {
      for (const i of [0, 1]) if (inside(c.x, c.y, SLOTPICK(i))) slot = i;
      const n = c.y >= LIST_TOP && c.y <= LIST_TOP + LIST_H ? MOVE_IDS.findIndex((_, i) => inside(c.x, c.y, CELL(i))) : -1;
      if (n >= 0) { out.push({ type: 'moveAdmin', id: MOVE_IDS[n], slot }); sfx('select', 60); }
    }
    return out;
  }
  // what could be aimed at: every creature, and every thing drawn
  const at = input.mouse && Number.isFinite(input.mouse.x) ? view?.(input.mouse) : null;
  const near = player.area === 'planet' ? seen.filter(s => s.key !== 'rocket' && Math.hypot(s.fx - player.x, s.fy - player.y) < 620) : [];
  const thing = s => [String(s.key), Math.round(s.fx), Math.round(s.fy), Math.round(s.x1 - s.x0), Math.round(s.y1 - s.y0)];
  const things = () => near.slice(0, 150).map(thing);
  const all = player.area === 'planet' ? targets(state).filter(t => !t.secret).map(t => ({ ...t, cy: t.y - 16 })) : [];
  // something is hidden near: say what is about, so it has a thing to be behind
  if (player.area === 'planet' && state.tick - saw >= 30 && state.hidden?.[state.landed]?.some(s => !s.open && !s.on && Math.hypot(s.x - player.x, s.y - player.y) < 900)) { saw = state.tick; out.push({ type: 'moveSee', things: things() }); }
  for (const s of near) {
    const key = 'p:' + s.key, h = Math.min(120, s.y1 - s.y0), known = all.find(t => t.key === key);
    if (known) Object.assign(known, { cy: s.fy - h / 2, thing: s });
    else if (!all.some(t => Math.hypot(t.x - s.fx, t.y - s.fy) < 46)) all.push({ key, x: s.fx, y: s.fy, cy: s.fy - h / 2, r: Math.min(60, Math.max(12, Math.min(s.x1 - s.x0, h) / 2)), thing: s });
  }
  const under = w => all.map(t => [Math.hypot(t.x - w.x, t.cy - w.y) - t.r, t]).filter(([d]) => d < 16).sort((a, b) => a[0] - b[0])[0]?.[1];
  const lockOn = t => out.push({ type: 'moveLock', key: t.key, ...(t.thing ? { things: [thing(t.thing)] } : {}) });
  hover = at ? under(at)?.key ?? null : null;
  for (const c of input.clicks) { // a click on a creature or a thing picks it; a click on empty ground lets go
    if ([0, 1, 2].some(i => (i < 2 || k.tog) && inside(c.x, c.y + lift(player), SLOT(i)))) continue;
    const w = view?.(c), t = w && under(w);
    if (t) { lockOn(t); out.used.add(c); sfx('select', 50); }
    else if (k.lock) out.push({ type: 'moveLock', key: null });
    // and if an ability is on the click, it goes off there (not on the notepad, the tabs, the top or the slots)
    const i = [0, 1].find(n => bound(ACT[n]) === 'mouse');
    if (fire && i !== undefined && !out.used.has(input.mouse) && c.y > 46 && c.x < 920 && !(c.x < 182 && c.y > 90 && c.y < 345))
      out.push({ type: 'move', slot: i, things: things(), ...(w ? { ax: Math.round(w.x), ay: Math.round(w.y) } : {}) });
  }
  if (pressed.has('x')) { // step through what is in reach, nearest first
    const reach = all.map(t => [Math.hypot(t.x - player.x, t.y - player.y), t]).filter(([d]) => d < RANGE).sort((a, b) => a[0] - b[0]).map(q => q[1]);
    const next = reach[(reach.findIndex(t => t.key === k.lock) + 1) % Math.max(1, reach.length)];
    if (next) { lockOn(next); sfx('select', 50); }
  }
  const grabbing = k.slots.includes('grapple');
  shown = all.find(t => t.key === k.lock) ?? (grabbing ? all.find(t => t.key === hover) : null) ?? null;
  if (at && state.moveFx?.some(f => f.kind === 'bolt' && f.who === player.id)) { // shots in the air chase the mouse
    const ax = Math.round(at.x), ay = Math.round(at.y), now = ax + ' ' + ay;
    if (sent !== now) { sent = now; out.push({ type: 'moveAim', ax, ay }); }
  } else sent = '';
  const lying = !player.engrave && nearSpot(state, player); // 1 or 2 (or a click) puts it in place of that move
  if (lying && !carried(k).includes(lying.holds ?? lying.id)) for (const i of [0, 1]) {
    const tog = TOGGLES.has(lying.holds ?? lying.id), click = input.clicks.find(c => inside(c.x, c.y, INTO(i)));
    if (click) out.used.add(click);
    if (click || pressed.has(String(i + 1)) || (tog && pressed.has('act3'))) { out.push({ type: 'moveTake', slot: i }); sfx('glint', 90); break; }
  }
  for (const [i, key] of ACT.entries()) {
    if (i === 2) continue; // (TAB is the deck's status board; there are only two powers)
    const click = input.clicks.find(c => inside(c.x, c.y + lift(player), SLOT(i)));
    if (click) out.used.add(click);
    if (i < 2 && CHARGED.has(k.slots[i]) && bound(key) !== 'mouse' && !click) { // hold to charge, let go to use
      if (pressed.has(key)) out.push({ type: 'moveHold', slot: i });
      else if (k.charging?.slot === i && !input.held.has(key)) out.push({ type: 'move', slot: i, release: true, things: things(), ...(at ? { ax: Math.round(at.x), ay: Math.round(at.y) } : {}) });
      continue;
    }
    if (pressed.has(key) || click) out.push({ type: 'move', slot: i, things: things(), ...(at && !click ? { ax: Math.round(at.x), ay: Math.round(at.y) } : {}), ...(CHARGED.has(k.slots[i]) ? { release: true } : {}) });
  }
  return out;
}export const moveMenuUp = () => admin;

import { shokFrame } from './shokart.js';
// ---- the pictures ----
const SOUND = { slash: ['tip', 70], dash: ['pop', 55], bolt: ['select', 45], hook: ['tip', 50], fireball: ['pop', 70], boom: ['splash', 100], impact: ['glass', 45], thunder: ['splash', 90], whip: ['tip', 100], jaws: ['pop', 90], pendulum: ['select', 60], cog: ['tip', 80], pulse: ['tip', 100], spikes: ['tip', 90], halo: ['glint', 90], stop: ['glass', 90], rewind: ['glint', 70], beam: ['select', 90], echo: ['glass', 80], aura: ['glint', 80], wisp: ['open', 40], blister: ['pop', 50], blink: ['glint', 90], pop: ['splash', 90] };

/** 7 by 7 pictures, one to an ability. */
const ICONS = {
  slashdash: '....###/...###./.#.###./.##.#../###..#./.#...../#......', gustdash: '.####../#...#../..###.#/...#..#/.###.#./#...#../.####..',
  springdash: '..###../.#####./..###../...#.../..###../.#####./#######', echodash: '#..#..#/.#..#.#/..#.#.#/#######/..#.#.#/.#..#.#/#..#..#',
  whip: '.....#./....#../...#.../#.##.../.##..../#....../.......', jaws: '#######/#.#.#.#/......./......./#.#.#.#/#######/.......', pendulum: '...#.../...#.../...#.../...#.../..###../.#####./..###..', cog: '.#.#.#./#######/.##.##./#######/.##.##./#######/.#.#.#.',
  slingshot: '#.....#/#.....#/.#...#./..###../...#.../...#.../...#...', chargedash: '#..#..#/.#.#.#./..###../#######/..###../.#.#.#./#..#..#',
  slam: '...#.../...#.../.#####./...#.../#######/.#...#./#.....#', greatsword: '......#/.....##/....##./...##../#.##.../.##..../#.#....',
  slash: '....###/...###./..###../.###.../###..../.#...../#......', dash: '#..#.../.#..#../..#..#./...#..#/..#..#./.#..#../#..#...',
  homing: '.##..../####.../.##..##/....####/..##.##/.####../..##...', grapple: '#...#../#...#../.###.../..#..../...#.../....#../.....##',
  fire: '...#.../..##.../..###../.#####./##.####/##..###/.#####.',
  float: '...#.../..###../.#####./...#.../.#...#./###.###/.#...#.', thunder: '...###./..###../.###.../######./..###../.##..../##.....',
  pulse: '######./#####../###..../##...../##...../#....../.......', blister: '...#.../..###../.#####./##.####/#######/.#####./#.#.#.#', blink: '#....../.#...#./....###/...##.#/....###/.#...#./#......',
  lash: '..####./.#....#/#....../#..##../#...#../.#...../..####.', spikes: '...#.../...#.../.#.#.../.#.#.#./.#.#.#./##.####/#######',
  wisps: '.#...../###..#./.#..###/.....#./..#..../.###.../..#....', stop: '#######/.#...#./..#.#../...#.../..#.#../.#.#.#./#######',
  rewind: '..#..../.##..../#######/.##..#./..#..#./.....#./..###..', beam: '#...#../.#..#../..###../#######/..###../.#.#.../#...#..',
  veil: '..###../.#...#./#..#..#/#.###.#/#..#..#/.#...#./..###..', echo: '....#../..#..#./#..#..#/#..#..#/#..#..#/..#..#./....#..',
  halo: '..###../.#...#./..###../...#.../..###../..###../.#####.',
  rod: '..###../.#####./#######/#######/.#####./.......' + '/.......',
};
export function icon(ctx, id, x, y, s = 3) {
  ctx.fillStyle = rgb(MOVES[id][3]);
  ICONS[id].split('/').forEach((row, j) => { for (let i = 0; i < 7; i++) if (row[i] === '#') ctx.fillRect(Math.round(x - 3.5 * s) + i * s, Math.round(y - 3.5 * s) + j * s, s, s); });
}

/** Four corners round a creature. */
function brackets(ctx, x, y, r, col, clock) {
  const g = r + Math.round(Math.sin(clock * 0.12) * 2) * P;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const cx = x + sx * g, cy = y + sy * g * 0.8;
    for (const [w, c] of [[P * 2, 'rgba(20,10,30,0.85)'], [P, col]]) { line(ctx, cx, cy, cx - sx * 12, cy, w, c); line(ctx, cx, cy, cx, cy - sy * 10, w, c); }
  }
}

function slash(ctx, f, x, y) {
  const u = f.t / f.life, sweep = 2.7, lead = Math.min(1, f.t / 6), tail = Math.max(0, (f.t - 4) / (f.life - 4));
  const from = f.angle - f.flip * sweep / 2;
  for (let i = 0; i <= 46; i++) { // first a dark edge, so it reads on pale cloud as well as at night
    const s = i / 46;
    if (s > lead || s < tail) continue;
    const a = from + f.flip * sweep * s, thick = Math.sin(s * Math.PI) * 26 * (1 - u * 0.5);
    for (const rr of [83, 78 - thick - 5]) px(ctx, x + Math.cos(a) * rr, y - 18 + Math.sin(a) * rr * 0.72, 6, `rgba(34,36,92,${0.75 * (1 - u)})`);
  }
  for (let i = 0; i <= 46; i++) { // a crescent: thick in the middle, thinning to both tips, the tail catching up with the edge
    const s = i / 46;
    if (s > lead || s < tail) continue;
    const a = from + f.flip * sweep * s, thick = Math.sin(s * Math.PI) * 26 * (1 - u * 0.5), age = lead - s;
    for (let r = 0; r <= thick; r += P) {
      const rr = 78 - r, col = r < 6 ? '#ffffff' : r < 12 ? 'rgba(214,240,255,0.95)' : r < 18 ? 'rgba(120,190,255,0.85)' : 'rgba(80,110,220,0.55)';
      px(ctx, x + Math.cos(a) * rr, y - 18 + Math.sin(a) * rr * 0.72, P + 1, age > 0.55 ? 'rgba(120,170,255,0.45)' : col);
    }
  }
  if (f.t < 9) { const a = from + f.flip * sweep * lead; for (let j = 0; j < 5; j++) { const d = 80 + j * 7 + rnd(f.n, j) * 10; px(ctx, x + Math.cos(a + (j - 2) * 0.09) * d, y - 18 + Math.sin(a + (j - 2) * 0.09) * d * 0.72, j % 2 ? 3 : 6, '#fff'); } }
}

function dashTrail(ctx, f, cx, cy, outfit) {
  const fade = f.t <= 12 ? 1 : 1 - (f.t - 12) / 14, n = f.trail.length;
  for (let i = 0; i < n - 1; i += 2) { // afterimages of you, fainter the older they are
    const [wx, wy] = f.trail[i];
    ctx.save();
    ctx.globalAlpha = Math.max(0, (i + 1) / n * 0.55 * fade);
    drawCrewMember(ctx, outfit, wx - cx, wy - cy - f.lift, 60, f.face, false, 1);
    ctx.restore();
  }
  for (let j = 0; j < 9; j++) { // speed lines
    const k = Math.floor(rnd(f.n, j) * Math.max(1, n - 1)), [wx, wy] = f.trail[k], side = (rnd(f.n, j + 20) - 0.5) * 52, len = 20 + rnd(f.n, j + 40) * 40;
    const x = wx - cx - f.dy * side, y = wy - cy - f.lift - 22 + f.dx * side * 0.6;
    const VT = { slashdash: ['255,110,120', '140,20,40'], echodash: ['215,170,255', '80,36,150'], firedash: ['255,200,80', '170,50,10'], frostdash: ['230,248,255', '70,120,180'], thunderdash: ['255,244,120', '130,110,0'], gustdash: ['240,252,255', '90,130,160'], springdash: ['190,255,170', '60,150,70'] }[f.variant] ?? ['225,248,255', '40,60,130'];
    line(ctx, x, y + P, x - f.dx * len * fade, y - f.dy * len * fade + P, P, `rgba(${VT[1]},${0.6 * fade})`);
    line(ctx, x, y, x - f.dx * len * fade, y - f.dy * len * fade, P, `rgba(${VT[0]},${0.95 * fade})`);
  }
  if (f.variant === 'slashdash') for (let i = 1; i < n; i += 3) { const [wx, wy] = f.trail[i], x = wx - cx, y = wy - cy - f.lift - 20; line(ctx, x - 22, y + 20, x + 22, y - 20, P * 2, `rgba(255,70,85,${0.95 * fade})`); line(ctx, x - 22, y + 20 + P, x + 22, y - 20 + P, P, `rgba(130,16,36,${0.85 * fade})`); line(ctx, x - 10, y + 8, x + 10, y - 8, P, `rgba(255,220,220,${0.9 * fade})`); } // the cuts it leaves across the air
  if (f.variant === 'thunderdash' && n > 1) { let px0 = f.trail[0][0] - cx, py0 = f.trail[0][1] - cy - f.lift - 20; for (let i = 1; i < n; i++) { const nx = f.trail[i][0] - cx + (rnd(f.n, i) - 0.5) * 30, ny = f.trail[i][1] - cy - f.lift - 20 + (rnd(f.n, i + 70) - 0.5) * 30; line(ctx, px0, py0, nx, ny, P, `rgba(255,244,110,${fade})`); px0 = nx; py0 = ny; } }
  if (f.variant === 'gustdash') for (let k = 0; k < 6; k++) { const [wx, wy] = f.trail[Math.min(n - 1, Math.floor(k / 6 * n))], a = f.t * 0.4 + k; px(ctx, wx - cx + Math.cos(a) * 40, wy - cy - f.lift - 18 + Math.sin(a) * 26, P * 2, `rgba(240,252,255,${0.9 * fade})`); }
  if (f.variant === 'slashdash') for (let i = 1; i < n; i += 3) { const [wx, wy] = f.trail[i], x = wx - cx, y = wy - cy - f.lift - 20; line(ctx, x - 22, y + 20, x + 22, y - 20, P * 2, `rgba(255,70,85,${0.95 * fade})`); line(ctx, x - 22, y + 20 + P, x + 22, y - 20 + P, P, `rgba(130,16,36,${0.85 * fade})`); line(ctx, x - 10, y + 8, x + 10, y - 8, P, `rgba(255,220,220,${0.9 * fade})`); } // the cuts it leaves across the air
  if (f.variant === 'thunderdash' && n > 1) { let px0 = f.trail[0][0] - cx, py0 = f.trail[0][1] - cy - f.lift - 20; for (let i = 1; i < n; i++) { const nx = f.trail[i][0] - cx + (rnd(f.n, i) - 0.5) * 30, ny = f.trail[i][1] - cy - f.lift - 20 + (rnd(f.n, i + 70) - 0.5) * 30; line(ctx, px0, py0, nx, ny, P, `rgba(255,244,110,${fade})`); px0 = nx; py0 = ny; } }
  if (f.variant === 'gustdash') for (let k = 0; k < 6; k++) { const [wx, wy] = f.trail[Math.min(n - 1, Math.floor(k / 6 * n))], a = f.t * 0.4 + k; px(ctx, wx - cx + Math.cos(a) * 40, wy - cy - f.lift - 18 + Math.sin(a) * 26, P * 2, `rgba(240,252,255,${0.9 * fade})`); }
  const [sx, sy] = f.trail[0]; // the kick of dust where you left from
  for (let j = 0; j < 8; j++) { const u = Math.min(1, f.t / 20), a = Math.PI + Math.atan2(f.dy, f.dx) + (rnd(f.n, j + 60) - 0.5) * 2; disc(ctx, sx - cx + Math.cos(a) * u * 46, sy - cy - f.lift + Math.sin(a) * u * 30 + 4, 8 * (1 - u) + 1, `rgba(236,230,214,${0.8 * (1 - u)})`); }
}

function bolt(ctx, f, x, y, cx, cy) {
  f.trail.forEach(([wx, wy], i) => { const k = (i + 1) / f.trail.length; disc(ctx, wx - cx, wy - cy - f.lift, 2 + k * 5, `rgba(${40 + k * 90 | 0},${170 + k * 85 | 0},${110 + k * 60 | 0},${k * 0.75})`); });
  disc(ctx, x, y, 14, 'rgba(90,255,150,0.4)');
  disc(ctx, x, y, 11, 'rgb(12,68,50)');
  disc(ctx, x, y, 8, 'rgb(90,235,140)');
  disc(ctx, x, y, 5, 'rgb(214,255,226)');
  px(ctx, x, y, 3, '#fff');
  const a = f.t * 0.6;
  for (let i = 0; i < 3; i++) px(ctx, x + Math.cos(a + i * 2.09) * 13, y + Math.sin(a + i * 2.09) * 13, 3, '#d8ffe4');
}

/** A small piece of cloud: a white puff of square pixels with a pale blue underside, and a trail of smaller puffs. */
function cloudshot(ctx, f, x, y, cx, cy) {
  f.trail.forEach(([wx, wy], i) => { const k = (i + 1) / f.trail.length; px(ctx, wx - cx, wy - cy - f.lift, 4 + k * 8, `rgba(235,246,255,${k * 0.6})`); });
  const w = Math.sin(f.t * 0.5) * 2;
  px(ctx, x, y + 3, 18, f.tint ?? '#a8cdf4');
  px(ctx, x - 7, y + w, 14, '#e6f2ff'); px(ctx, x + 7, y - w, 14, '#e6f2ff');
  px(ctx, x, y - 4, 16, '#ffffff'); px(ctx, x - 3, y - 6, 6, '#ffffff');
}

function hook(ctx, f, p, cx, cy) {
  const ax = p.x - cx, ay = p.y - cy - f.lift - 22, bx = f.hx - cx, by = f.hy - cy - f.lift;
  const d = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(d / 9)), nx = -(by - ay) / (d || 1), ny = (bx - ax) / (d || 1);
  const slack = f.s === 'out' ? 9 : f.s === 'back' ? 16 : 2;
  for (let i = 0; i < n; i++) { // the chain: alternating links, waving while it flies, humming while it hauls
    const s = i / n, w = Math.sin(s * Math.PI) * Math.sin(s * 14 - f.t * 0.9) * slack;
    const x = ax + (bx - ax) * s + nx * w, y = ay + (by - ay) * s + ny * w;
    px(ctx, x, y, i % 2 ? 9 : 6, '#3a2c24');
    px(ctx, x, y - (i % 2 ? 0 : 1), i % 2 ? 3 : 6, i % 2 ? '#8a6a48' : '#dcb678');
  }
  const a = Math.atan2(by - ay, bx - ax), claw = f.s === 'reel' ? 0.35 : 0.9; // the claw shuts on what it has
  for (const side of [-1, 1]) {
    const m = [bx + Math.cos(a + side * claw * 1.8) * 12, by + Math.sin(a + side * claw * 1.8) * 12], tip = [m[0] + Math.cos(a - side * claw * 0.4) * 11, m[1] + Math.sin(a - side * claw * 0.4) * 11];
    line(ctx, bx, by, m[0], m[1], 6, '#4a4e5c'); line(ctx, m[0], m[1], tip[0], tip[1], 6, '#4a4e5c');
    line(ctx, bx, by, m[0], m[1], 3, '#d6dbe8'); line(ctx, m[0], m[1], tip[0], tip[1], 3, '#fff');
  }
  disc(ctx, bx, by, 6, '#8d93a6');
}

/** One lick of flame, `h` tall, standing on (x, y). */
function flame(ctx, x, y, h, clock, seed) {
  for (let j = 0; j < h; j += P) {
    const k = j / h, w = (1 - k) * h * 0.42 + 2, sway = Math.sin(clock * 0.23 + seed + j * 0.14) * k * 9;
    ctx.fillStyle = k > 0.7 ? 'rgba(200,52,40,0.85)' : 'rgb(240,104,30)';
    ctx.fillRect(snap(x + sway - w), snap(y - j), snap(w * 2), P);
    if (k < 0.62) { ctx.fillStyle = 'rgb(255,176,44)'; ctx.fillRect(snap(x + sway - w * 0.62), snap(y - j), Math.max(P, snap(w * 1.24)), P); }
    if (k < 0.36) { ctx.fillStyle = 'rgb(255,238,150)'; ctx.fillRect(snap(x + sway - w * 0.3), snap(y - j), Math.max(P, snap(w * 0.6)), P); }
  }
}

function fireball(ctx, f, x, y, cx, cy, clock) {
  if (f.stone) { // a stone: a small grey lump with a few specks following it
    disc(ctx, x, y, 5 + 4 * (1 - f.z / 150), 'rgba(30,20,30,0.3)', 0.5);
    const by = y - f.z, s = f.stone === 'stone3' ? 12 : f.stone === 'stone2' ? 10 : 8;
    f.trail.forEach(([wx, wy], i) => px(ctx, wx - cx, wy - cy - f.lift, 4, `rgba(220,210,190,${(i + 1) / f.trail.length * 0.6})`));
    ctx.fillStyle = '#4a4440'; ctx.fillRect(Math.round(x - s / 2 - 2), Math.round(by - s / 2 - 2), s + 4, s + 4);
    ctx.fillStyle = '#b8aa94'; ctx.fillRect(Math.round(x - s / 2), Math.round(by - s / 2), s, s);
    ctx.fillStyle = '#e8dcc4'; ctx.fillRect(Math.round(x - s / 2), Math.round(by - s / 2), s / 2, s / 2);
    return;
  }
  disc(ctx, x, y, 6 + 8 * (1 - f.z / 150), 'rgba(30,10,20,0.35)', 0.5); // its shadow on the ground
  const by = y - f.z;
  f.trail.forEach(([wx, wy], i) => { const k = (i + 1) / f.trail.length; disc(ctx, wx - cx + (rnd(f.n, i) - 0.5) * 8, wy - cy - f.lift + (rnd(f.n, i + 9) - 0.5) * 8, 3 + k * 9, k < 0.4 ? `rgba(90,70,80,${k})` : `rgba(240,${60 + k * 110 | 0},30,${k * 0.85})`); });
  disc(ctx, x, by, 17 + (clock % 4 < 2 ? 2 : 0), 'rgba(255,110,30,0.4)');
  disc(ctx, x, by, 13, 'rgb(236,86,28)'); disc(ctx, x, by, 9, 'rgb(255,170,40)'); disc(ctx, x - 2, by - 2, 5, 'rgb(255,244,190)');
}

/** The greatsword: a broad steel blade that swings through its arc, with a trail of pale light behind it. The last swing of the combo is a full circle with a ring of light. */
function sweep(ctx, f, x, y) {
  const u = f.t / f.life, sw = Math.min(1, f.t / (f.life * 0.55)), fade = Math.max(0, 1 - u * u), cy = y - 22, arc = f.arc ?? 1.35, dir = f.flip ?? 1;
  const at = s => f.ang + dir * (-arc + 2 * arc * s); // the angle of the blade once it is s of the way through
  for (let i = 0; i < 3; i++) for (let s = 0; s <= sw; s += 0.025) { // the trail: three bands of pixel light
    const r = f.r * (0.62 + i * 0.16), ang = at(s), tail = Math.max(0, 1 - (sw - s) * 2.4);
    if (tail <= 0.05) continue;
    px(ctx, x + Math.cos(ang) * r, cy + Math.sin(ang) * r * 0.78, 4 + (i === 1 ? 4 : 0), i === 1 ? `rgba(255,255,255,${fade * tail})` : i === 0 ? `rgba(120,160,230,${fade * tail * 0.75})` : `rgba(215,232,255,${fade * tail * 0.85})`);
  }
  if (u < 0.88) { // the blade itself: a grip, a gold guard, and a broad steel blade with a dark outline, a bright edge and a point
    const ang = at(sw), ca = Math.cos(ang), sa = Math.sin(ang) * 0.78, L = f.r * 0.92;
    const at2 = d => [x + ca * d, cy + sa * d];
    const seg = (d0, d1, w, col) => { const [x0, y0] = at2(d0), [x1, y1] = at2(d1); line(ctx, x0, y0, x1, y1, w, col); };
    seg(4, 30, 10, '#2a1a0c'); seg(4, 30, 6, '#8a5a30'); // the grip
    seg(30, L, 18, '#18243c'); seg(30, L - 6, 12, '#aebfdc'); seg(34, L - 10, 5, '#ffffff'); seg(L - 6, L + 8, 8, '#ffffff'); // the blade, its edge and its point
    const [gx, gy] = at2(30); line(ctx, gx - sa / 0.78 * 14, gy + ca * 14 * 0.78, gx + sa / 0.78 * 14, gy - ca * 14 * 0.78, 8, '#ffd860'); // the guard
  }  if (f.big) { // the finisher: a ring of light goes out where the blade passed
    const rr = f.r * Math.min(1, f.t / 8);
    for (let a = 0; a < Math.PI * 2; a += 0.12) px(ctx, x + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.78, 6, `rgba(255,236,170,${fade * 0.9})`);
  }
}/** The echo of a dash: a pale ghost of you that waits, then runs back along the path. */
function echoGhost(ctx, f, x, y, cx, cy, outfit) {
  const wait = f.t <= 22, a = wait ? 0.28 + Math.sin(f.t * 0.6) * 0.1 : 0.6 * (1 - Math.max(0, f.t - 40) / 6);
  ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.filter = 'sepia(1) hue-rotate(235deg) saturate(3.2) brightness(1.05)'; drawCrewMember(ctx, outfit, x, y, 60, f.face, false, 1); ctx.restore(); // (a purple ghost)
  if (!wait) line(ctx, f.ex - cx, f.ey - cy - 20, x, y - 20, 4, 'rgba(190,130,255,0.6)');
}

function boom(ctx, f, x, y) {
  const t = f.t, u = t / f.life;
  if (t < 4) disc(ctx, x, y - 14, 46 + t * 12, `rgba(255,250,220,${0.85 - t * 0.18})`);
  if (t < 20) ring(ctx, x, y, 20 + t * 6.5, t < 10 ? 9 : 6, `rgba(255,${230 - t * 6},140,${1 - t / 20})`);
  for (let i = 0; i < 14; i++) { // the fire itself: blobs thrown outward, cooling as they go
    const a = i * 0.449 + rnd(f.n, i), d = Math.min(1, t / 13) * (22 + rnd(f.n, i + 30) * 52), r = (20 - t * 0.75) * (0.6 + rnd(f.n, i + 50) * 0.7);
    if (r <= 2) continue;
    const bx = x + Math.cos(a) * d, by = y - 14 + Math.sin(a) * d * 0.65 - t * 0.9;
    disc(ctx, bx, by, r, t < 7 ? 'rgb(255,168,40)' : t < 14 ? 'rgb(232,84,30)' : 'rgb(150,44,48)');
    if (t < 12) disc(ctx, bx, by - 2, r * 0.55, t < 6 ? 'rgb(255,244,180)' : 'rgb(255,178,50)');
  }
  for (let i = 0; i < 12; i++) { const a = rnd(f.n, i + 70) * 6.283, v = 3 + rnd(f.n, i + 90) * 4, s = t * v; px(ctx, x + Math.cos(a) * s, y - 14 + Math.sin(a) * s * 0.6 - t * 3 + t * t * 0.14, 6 - u * 4, t < 18 ? '#ffe68a' : '#ff8c30'); }
  if (t > 10) for (let i = 0; i < 6; i++) { const k = (t - 10) / 24; disc(ctx, x + (rnd(f.n, i + 110) - 0.5) * 80, y - 20 - k * 60 - rnd(f.n, i + 120) * 22, 8 + k * 12, `rgba(72,60,74,${0.6 * (1 - k)})`); }
}

function burn(ctx, f, x, y, clock) {
  const k = Math.min(1, (f.life - f.t) / 40), S = f.s ?? 1;
  if (f.ice) { // a patch of ice: a pale frozen ring with shards standing up out of it
    disc(ctx, x, y, 56 * S, `rgba(140,190,235,${0.5 * k})`, 0.5);
    disc(ctx, x, y, 40 * S, `rgba(226,246,255,${0.55 * k})`, 0.5);
    for (let i = 0; i < 5; i++) { const sx = x + (rnd(f.n, i) - 0.5) * 70 * S, h = (10 + rnd(f.n, i + 9) * 22) * S * k; for (let j = 0; j < h; j += 4) px(ctx, sx, y - j, 4, j % 8 ? '#e6f6ff' : '#9cd0f4'); px(ctx, sx, y - h, 4, '#ffffff'); }
    return;
  }
  disc(ctx, x, y, 56 * S, `rgba(52,24,24,${0.55 * k})`, 0.5);
  disc(ctx, x, y, 40 * S, `rgba(200,70,30,${0.3 * k})`, 0.5);
  [[-38, 2, 30], [-14, -12, 44], [16, -8, 36], [38, 6, 28], [2, 12, 50], [-24, 16, 24], [26, 18, 26]].forEach(([dx, dy, h], i) => flame(ctx, x + dx * S, y + dy * S, h * S * k * (0.85 + 0.15 * Math.sin(clock * 0.3 + i * 2)), clock, i * 1.7 + f.n));
  for (let i = 0; i < 7; i++) { const t = (clock * 1.4 + i * 23) % 60; px(ctx, x + (rnd(f.n, i) - 0.5) * 80 * S + Math.sin(t * 0.2 + i) * 5, y - t * 1.3 * S, 3, `rgba(255,${200 - t * 2},80,${(1 - t / 60) * k})`); }
}

const HITS = { cloud: ['255,255,255', '170,215,250'], slash: ['255,255,255', '150,200,255'], bolt: ['224,255,232', '80,230,130'], hook: ['255,236,190', '220,160,80'], fire: ['255,240,170', '255,120,40'] };
function impact(ctx, f, x, y) {
  const u = f.t / f.life, [a, b] = HITS[f.col] ?? HITS.slash;
  if (f.t < 5) disc(ctx, x, y, 17 - f.t * 2, `rgba(${a},0.95)`);
  for (let i = 0; i < 8; i++) { // a star of short strokes flying out
    const an = i * 0.785 + 0.39, r0 = 10 + u * 34, r1 = r0 + (i % 2 ? 14 : 24) * (1 - u);
    line(ctx, x + Math.cos(an) * r0, y + Math.sin(an) * r0, x + Math.cos(an) * r1, y + Math.sin(an) * r1, i % 2 ? 3 : 6, `rgba(${i % 2 ? b : a},${1 - u})`);
  }
  for (let i = 0; i < 6; i++) { const an = rnd(f.n, i) * 6.283, s = f.t * (2 + rnd(f.n, i + 6) * 3); px(ctx, x + Math.cos(an) * s, y + Math.sin(an) * s + f.t * f.t * 0.12, 6 - u * 4, `rgb(${b})`); }
}

/** The lock-on, the items lying about and everything in the air. `ground` is what lies under people's feet, `air` what goes over them. */
export function drawMoves(ctx, state, cx, cy, clock, where = state.landed, layer = 'air', me = null) {
  if ((state.moveN ?? 0) < heard) heard = 0; // (another game)
  for (const f of state.moveFx ?? []) { // each thing is heard once
    if (f.n > heard) { heard = f.n; const s = SOUND[f.kind]; if (s && f.on === where) sfx(...s); }
  }
  const all = (state.moveFx ?? []).filter(f => f.on === where);
  if (layer === 'ground') {
    for (const f of all) if (f.kind === 'bump') bumpAt(ctx, f, f.x - cx, f.y - cy - (f.lift ?? 0), me, cx, cy);
    for (const f of all) {
      const x = f.x - cx, y = f.y - cy - (f.lift ?? 0);
      if (f.kind === 'scorch') { const k = 1 - f.t / f.life; disc(ctx, x, y, 17, `rgba(16,60,44,${0.45 * k})`, 0.5); ring(ctx, x, y, 22, 3, `rgba(130,255,170,${0.7 * k})`, 0.5); }
      else if (f.kind === 'burn') burn(ctx, f, x, y, clock);
    }
    return;
  }
  for (const f of all) {
    const x = f.x - cx, y = f.y - cy - (f.lift ?? 0), p = state.players[f.who];
    if (f.kind === 'slash') slash(ctx, f, x, y);
    else if (f.kind === 'dash') dashTrail(ctx, f, cx, cy, p?.outfit);
    else if (f.kind === 'bolt') bolt(ctx, f, x, y, cx, cy);
    else if (f.kind === 'cloudshot') cloudshot(ctx, f, x, y, cx, cy);
    else if (f.kind === 'hook' && p) hook(ctx, f, p, cx, cy);
    else if (f.kind === 'fireball') fireball(ctx, f, x, y, cx, cy, clock);
    else if (f.kind === 'boom') boom(ctx, f, x, y);
    else if (f.kind === 'sweep') sweep(ctx, f, x, y);
    else if (f.kind === 'echoghost') echoGhost(ctx, f, x, y, cx, cy, p?.outfit);
    else if (f.kind === 'impact') impact(ctx, f, x, y);
    else if (POWER[f.kind]) POWER[f.kind](ctx, f, x, y, clock, cx, cy, p);
    else if (f.kind === 'dust') for (let i = 0; i < 6; i++) { const u = f.t / f.life; disc(ctx, x + (rnd(f.n, i) - 0.5) * (20 + u * 50), y - u * 12 * rnd(f.n, i + 3), 7 * (1 - u) + 2, `rgba(226,216,196,${0.75 * (1 - u)})`); }
  }
  for (const s of me?.puppet ? [] : state.hidden?.[where] ?? []) relic(ctx, state, s, s.x - cx, s.y - cy, clock, me);
  for (const p of Object.values(state.players)) if (p.area === 'planet' && where === state.landed && p.kit?.charging) { // the charge: a row of pixels that fills, and a flash when it is full
    const q = Math.min(1, p.kit.charging.t / 60), x = p.x - cx, y = p.y - cy - (p.lift ?? 0) - 74;
    for (let i = 0; i < 10; i++) px(ctx, x - 40 + i * 8, y, 6, i < q * 10 ? (q >= 1 && clock % 6 < 3 ? '#ffffff' : '#ffe060') : 'rgba(30,30,60,0.55)');
    ring(ctx, x, y + 70, 20 + q * 26, 3, `rgba(255,224,96,${0.3 + q * 0.4})`, 0.5);
  }
  for (const p of Object.values(state.players)) if (p.area === 'planet' && where === state.landed) {
    if (p.engrave) engraved(ctx, p, p.x - cx, p.y - cy - (p.lift ?? 0), clock);
  }
  if (me && where === state.landed && me.area === 'planet') {
    const all = targets(state);
    if (hurtOn !== where) { hurtOn = where; hurtAt.clear(); }
    const sewer = inSewer(state, me);
    for (const t of all) { // health (in the sewer only for a few seconds after a blow, so none is left lying about)
      if (!t.max || t.own) continue; // (own: it is given its bar where it is drawn)
      let was = hurtAt.get(t.key);
      if (!was) hurtAt.set(t.key, was = { hp: t.max, t: -1e9 });
      if (t.hp < was.hp) was.t = state.tick;
      was.hp = t.hp;
      if (sewer ? !(t.boss && !t.tame) && (t.hp >= t.max || state.tick - was.t > 150) : t.tame && t.hp >= t.max) continue;
      const x = t.x - cx, y = t.y - cy - 16 - (t.boss ? Math.min(170, t.r + 20) : t.r >= 40 ? 126 : t.r + 22); // (above the big ones' backs)
      if (x < -80 || x > W + 80 || y < -40 || y > H + 40) continue;
      const w = t.boss ? 120 : 36, h = t.boss ? 9 : 6, left = Math.max(0, Math.min(1, t.hp / t.max));
      ctx.fillStyle = 'rgb(18,10,26)'; ctx.fillRect(snap(x - w / 2) - 3, snap(y) - 3, w + 6, h + 6);
      ctx.fillStyle = 'rgb(70,24,40)'; ctx.fillRect(snap(x - w / 2), snap(y), w, h);
      ctx.fillStyle = left > 0.5 ? 'rgb(120,230,110)' : left > 0.25 ? 'rgb(250,200,70)' : 'rgb(240,80,80)'; ctx.fillRect(snap(x - w / 2), snap(y), snap(w * left), h);
      ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(snap(x - w / 2), snap(y), snap(w * left), 2);
    }
    if (shown) { // what you have picked
      const t = all.find(q => q.key === shown.key) ?? shown, x = t.x - cx, y = (t.prop || shown.thing ? shown.cy + (t.y - shown.y) : t.y - 16) - cy, h = t.r + 12 + Math.sin(clock * 0.15) * 3;
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        for (const [w, col] of [[9, 'rgb(20,14,34)'], [3, kit(me).lock === t.key ? '#ffd65a' : '#fff']]) { line(ctx, x + sx * h, y + sy * h, x + sx * (h - 12), y + sy * h, w, col); line(ctx, x + sx * h, y + sy * h, x + sx * h, y + sy * (h - 12), w, col); }
      }
      const name = shown.key.startsWith('p:') ? shown.key.slice(2).replace(/[\d,.\-: ]+$/, '').replace(/^~.*/, '') || 'THING' : shown.key.startsWith('z') ? 'HIDING PLACE' : 'CREATURE';
      small(ctx, `${name.toUpperCase()}${kit(me).lock === t.key ? '' : '  (CLICK)'}   X: NEXT`, x, y - h - 34, kit(me).lock === t.key ? '#ffd65a' : '#fff');
    }  }
}

// ---- the planets' powers ----
/** A jagged stroke from a to b, the same all tick. */
function jag(ctx, ax, ay, bx, by, seed, wide) {
  const n = Math.max(3, Math.round(Math.hypot(bx - ax, by - ay) / 26));
  let [x, y] = [ax, ay];
  for (let i = 1; i <= n; i++) {
    const s = i / n, o = i === n ? 0 : 20, nx = ax + (bx - ax) * s + (rnd(seed, i) - 0.5) * o * 2, ny = ay + (by - ay) * s + (rnd(seed, i + 40) - 0.5) * o;
    line(ctx, x, y, nx, ny, wide + 9, 'rgba(120,90,20,0.55)'); line(ctx, x, y, nx, ny, wide + 3, '#ffe04a'); line(ctx, x, y, nx, ny, Math.max(3, wide - 3), '#fff');
    [x, y] = [nx, ny];
  }
}
/** Four-point star. */
const star = (ctx, x, y, r, col) => { ctx.fillStyle = col; ctx.fillRect(snap(x - r), snap(y) - 1, snap(r * 2), P); ctx.fillRect(snap(x) - 1, snap(y - r), P, snap(r * 2)); px(ctx, x, y, 6, '#fff'); };

/** A little shok, in 3 px squares: a plated red worm with a ridge of bone down its back and a head that opens in toothed jaws. `left`: which way it faces. `open` 0 to 1. */
function miniShok(ctx, cx, cy, left, open, wave, fade, biting) {
  const cells = new Map(), put = (c, j, col) => cells.set(c + ',' + j, col);
  const HIDEC = ['#ff6a66', '#e22b3c', '#b3132f', '#830c27'], BONEC = '#fbe9cf', DARK = '#43050f', EDGE = '#14030a';
  const g = Math.round(open * 2.4);
  for (let c = 0; c <= 17; c++) {
    const mid = Math.round(Math.sin(c * 0.55 + wave) * 1.4 * Math.min(1, c / 8)), th = c < 5 ? 3 : Math.max(0.8, 3.6 - (c - 5) * 0.22);
    for (let j = -5; j <= 5; j++) {
      const dj = j - mid;
      if (Math.abs(dj) > th) continue;
      put(c, j, dj < -1.5 ? HIDEC[0] : dj < 0.6 ? HIDEC[1] : dj < 2 ? HIDEC[2] : HIDEC[3]);
    }
    if (c > 5 && c % 3 === 2) put(c, Math.round(-th) + mid - 1, BONEC); // the ridge of bone hooks
  }
  for (let c = 0; c <= 4; c++) for (let j = -g; j <= g; j++) if (g > 0 || (c === 0 && j === 0)) put(c, j, c < 2 ? DARK : '#7a0c1c'); // the gullet
  if (g > 0) for (let c = 0; c <= 4; c += 2) { put(c, -g - 1, BONEC); put(c, g + 1, BONEC); put(c, -g, c === 0 ? BONEC : DARK); put(c, g, c === 0 ? BONEC : DARK); } // the teeth
  else { put(0, 0, BONEC); put(1, -1, BONEC); put(1, 1, BONEC); }
  const edge = [];
  for (const k of cells.keys()) { const [c, j] = k.split(',').map(Number); for (const [dc, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!cells.has((c + dc) + ',' + (j + dj))) edge.push([c + dc, j + dj]); }
  for (const [c, j] of edge) if (!cells.has(c + ',' + j)) cells.set(c + ',' + j, EDGE);
  ctx.save(); ctx.globalAlpha = fade;
  for (const [k, col] of cells) { const [c, j] = k.split(',').map(Number); ctx.fillStyle = col; ctx.fillRect(snap(cx + (left ? c - 6 : -c + 6) * P - (left ? 0 : P)), snap(cy + j * P), P, P); }
  if (biting) { ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(snap(cx - 6 * P), snap(cy - 6 * P), 12 * P, 12 * P); }
  ctx.restore();
}
const POWER = {
  aura(ctx, f, x, y, clock, cx, cy, p) {
    if (!p) return;
    const px0 = p.x - cx, py0 = p.y - cy - (f.lift ?? 0), fade = Math.min(1, (f.life - f.t) / 20);
    if (f.power === 'float') { // wind turning under you, feathers coming off
      const h = p.floatY ?? 0;
      for (let i = 0; i < 3; i++) ring(ctx, px0, py0 + 24 - i * h / 3, 30 - i * 6 + Math.sin(clock * 0.2 + i * 2) * 4, 3, `rgba(${i ? '255,255,255' : '90,160,220'},${0.85 * fade})`, 0.3);
      for (let i = 0; i < 6; i++) { const u = (clock * 0.9 + i * 17) % 50 / 50, fx = px0 + Math.sin(i * 2.4 + clock * 0.05) * (24 + u * 20), fy = py0 - h + 10 + u * 44; line(ctx, fx - 6, fy - 3, fx + 6, fy + 3, 3, `rgba(70,120,190,${(1 - u) * fade})`); line(ctx, fx - 6, fy - 6, fx + 4, fy, 3, `rgba(255,255,255,${(1 - u) * fade})`); }
    } else if (f.power === 'veil') { // a pale shell about you, turning
      const cy0 = py0 - 14;
      disc(ctx, px0, cy0, 36, `rgba(214,196,255,${0.2 * fade})`, 1.15);
      ring(ctx, px0, cy0, 38, 3, `rgba(240,232,255,${0.9 * fade})`, 1.15);
      for (let i = 0; i < 14; i++) { const a = i * 0.449 + clock * 0.05, s = Math.sin(a * 2 + clock * 0.02); px(ctx, px0 + Math.cos(a) * 36 * Math.abs(s), cy0 + Math.sin(a) * 42, 6, `rgba(255,255,255,${(0.4 + 0.5 * Math.abs(Math.sin(clock * 0.1 + i))) * fade})`); }
      line(ctx, px0 - 26, cy0 - 14, px0 - 12, cy0 - 32, 6, `rgba(255,255,255,${0.7 * fade})`);
    }
  },
  thunder(ctx, f, x, y, clock) {
    if (f.t < 10) { ring(ctx, x, y, 46 - f.t * 3, 6, '#ffe04a'); disc(ctx, x, y, 20, `rgba(60,50,90,${f.t / 16})`, 0.45); for (let i = 0; i < 5; i++) disc(ctx, x - 60 + i * 30 + Math.sin(clock * 0.3 + i) * 4, y - 310 + (i % 2) * 14, 30, 'rgb(84,78,120)', 0.6); return; }
    const u = (f.t - 10) / (f.life - 10);
    for (let i = 0; i < 5; i++) disc(ctx, x - 60 + i * 30, y - 310 + (i % 2) * 14 - u * 30, 30 * (1 - u), `rgba(84,78,120,${1 - u})`, 0.6);
    if (f.t < 13) { ctx.fillStyle = 'rgba(255,255,230,0.35)'; ctx.fillRect(0, 0, W, H); }
    if (f.t < 24) { jag(ctx, x + 10, y - 300, x, y - 6, f.n + (f.t >> 1), 12); jag(ctx, x + 6, y - 190, x - 60, y - 90, f.n + 9 + (f.t >> 1), 3); jag(ctx, x + 2, y - 130, x + 70, y - 40, f.n + 21 + (f.t >> 1), 3); }
    disc(ctx, x, y - 6, 34 * (1 - u), `rgba(255,246,170,${0.9 - u})`, 0.6);
    ring(ctx, x, y, u * 100, 6, `rgba(255,230,80,${1 - u})`);
    if (f.t < 24) for (let i = 1; i < f.chain.length; i++) jag(ctx, x + f.chain[i - 1][0] - f.x, y + f.chain[i - 1][1] - f.y - 14, x + f.chain[i][0] - f.x, y + f.chain[i][1] - f.y - 14, f.n + i * 7 + (f.t >> 1), 6);
  },
  pulse(ctx, f, x, y) { // the thrown rib, turning end over end, with its ghosts behind it
    const u = f.t / f.life;
    for (let ghost = 3; ghost >= 0; ghost--) {
      const spin = (f.t - ghost * 2) * 0.55, fade = ghost ? 0.3 - ghost * 0.07 : 1;
      const gx = x - (f.dx * Math.cos(u * Math.PI) - f.dy * Math.cos(u * Math.PI * 2) * 0.4) * ghost * 18;
      const gy = y - 20 - (f.dy * Math.cos(u * Math.PI) + f.dx * Math.cos(u * Math.PI * 2) * 0.4) * ghost * 18;
      for (const arm of [0, 1.9]) for (let k = 0; k <= 6; k++) { // two curved arms from one elbow
        const at = spin + arm + k * 0.07 * (arm ? -1 : 1), r = k * 6;
        const bx = gx + Math.cos(at) * r, by = gy + Math.sin(at) * r * 0.75;
        if (!ghost) px(ctx, bx, by, 15 - k, 'rgba(40,6,20,1)');
        px(ctx, bx, by, 11 - k, k > 4 ? `rgba(255,92,120,${fade})` : `rgba(246,232,212,${fade})`);
      }
    }
  },
  whip(ctx, f, x, y) { // a braided leather cord in an S-curve that snaps straight, trailing ghosts, and cracks at a frayed tip
    const hy = y - 22, fade = Math.max(0, Math.min(1, (f.life - f.t) / 7));
    const shape = t => { // where the cord is at tick t: it unrolls out of a curl, goes straight at the crack, then falls slack
      const ext = Math.min(1, t / 6), L = 330 * ext, slack = t > 8 ? Math.min(1, (t - 8) / 10) : 0, pts = [];
      for (let i = 0; i <= 22; i++) {
        const s = i / 22, bend = (1 - ext) * Math.sin(s * 5.5 + 0.8) * 70 * s + slack * Math.sin(s * 3.1) * 46 * s, lift = slack * s * s * 26;
        pts.push([x + f.dx * L * s * (1 - slack * 0.18) - f.dy * bend, hy + f.dy * L * s * 0.8 * (1 - slack * 0.18) + f.dx * bend + lift]);
      }
      return pts;
    };
    for (const [back, a] of [[4, 0.12], [3, 0.18], [2, 0.26], [1, 0.4]]) { // ghosts of where it just was
      if (f.t - back < 1) continue;
      const g = shape(f.t - back);
      for (let i = 2; i < g.length; i += 2) px(ctx, g[i][0], g[i][1], 6, `rgba(255,120,150,${a * fade})`);
    }
    const pts = shape(f.t);
    for (let i = pts.length - 1; i >= 1; i--) { // the braid: four tones in turn, a dark edge round it, thinner toward the tip
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], s = i / pts.length, wd = 12 - s * 6;
      for (let k = 0; k < 4; k++) {
        const u = k / 4, mx = ax + (bx - ax) * u, my = ay + (by - ay) * u;
        px(ctx, mx, my, wd + 3, `rgba(60,10,26,${fade})`);
      }
    }
    for (let i = pts.length - 1; i >= 1; i--) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], s = i / pts.length, wd = 12 - s * 6;
      for (let k = 0; k < 4; k++) {
        const u = k / 4, mx = ax + (bx - ax) * u, my = ay + (by - ay) * u, tone = (i * 4 + k) % 4;
        px(ctx, mx, my, wd, `rgba(${['150,28,56', '214,60,96', '246,120,146', '214,60,96'][tone]},${fade})`);
        if (tone === 2) px(ctx, mx - 1, my - wd / 3, 3, `rgba(255,214,224,${fade})`); // a glint on the lit strand
      }
    }
    px(ctx, x + f.dx * 12, hy + f.dy * 10, 12, `rgba(60,28,20,${fade})`); px(ctx, x + f.dx * 12, hy + f.dy * 10, 8, `rgba(124,70,40,${fade})`); // the leather grip
    for (let i = 0; i < 3; i++) px(ctx, x + f.dx * (4 + i * 6), hy + f.dy * (3 + i * 5) + 8, 4, `rgba(255,214,120,${fade})`); // its brass bands
    const [tx, ty] = pts[pts.length - 1];
    for (let i = 0; i < 4; i++) px(ctx, tx + f.dx * (i * 5) + (i % 2 ? 4 : -4), ty + f.dy * (i * 4) + (i % 2 ? -4 : 4), 4, `rgba(255,190,206,${fade})`); // the frayed popper
    if (f.t >= 6 && f.t < 15) { // the crack: a white ring and a star, sparks and a few drops
      const u = (f.t - 6) / 9;
      ring(ctx, tx, ty, 8 + u * 36, 6, `rgba(255,246,214,${1 - u})`, 0.8); ring(ctx, tx, ty, 4 + u * 20, 3, `rgba(255,120,150,${1 - u})`, 0.8); star(ctx, tx, ty, 20 * (1 - u * 0.4), `rgba(255,255,255,${1 - u})`);
      for (let i = 0; i < 10; i++) { const a = i * 0.628 + 0.3, r = 12 + u * (30 + (i % 3) * 14); px(ctx, tx + Math.cos(a) * r, ty + Math.sin(a) * r * 0.8 + u * u * 16, 6 - u * 3, i % 2 ? `rgba(255,150,170,${1 - u})` : `rgba(255,236,200,${1 - u})`); }
    }
  },
  whipOld(ctx, f, x, y) { // (the first draft)
    const ext = Math.min(1, f.t / 6), fade = Math.max(0, Math.min(1, (f.life - f.t) / 8)), hy = y - 22, L = 330 * ext;
    const pts = [];
    for (let i = 0; i <= 18; i++) { const s = i / 18, wave = Math.sin(s * 9 - f.t * 0.95) * 22 * (1 - ext * 0.45) * Math.sin(s * 3.14); pts.push([x + f.dx * L * s - f.dy * wave, hy + f.dy * L * s * 0.8 + f.dx * wave]); }
    for (let i = 1; i < pts.length; i++) { const s = i / pts.length, w = 11 - s * 6; line(ctx, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], w + 3, `rgba(70,10,30,${fade})`); }
    for (let i = 1; i < pts.length; i++) { const s = i / pts.length, w = 11 - s * 6; line(ctx, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], w, `rgba(${s > 0.8 ? '255,190,205' : '232,84,116'},${fade})`); line(ctx, pts[i - 1][0], pts[i - 1][1] - 3, pts[i][0], pts[i][1] - 3, 3, `rgba(255,170,190,${fade * 0.8})`); }
    px(ctx, x + f.dx * 14, hy + f.dy * 11, 9, `rgba(90,30,40,${fade})`); // the grip
    if (f.t >= 6 && f.t < 14) { // the crack: a ring and sparks where the tip was
      const [tx, ty] = pts[pts.length - 1], u = (f.t - 6) / 8;
      ring(ctx, tx, ty, 10 + u * 30, 6, `rgba(255,240,200,${1 - u})`, 0.8); star(ctx, tx, ty, 18 * (1 - u * 0.5), `rgba(255,255,255,${1 - u})`);
      for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.3; px(ctx, tx + Math.cos(a) * (12 + u * 40), ty + Math.sin(a) * (12 + u * 40) * 0.8, 6 - u * 3, `rgba(255,130,150,${1 - u})`); }
    }
  },
  shokpet(ctx, f, x, y) { // a living shok: it rises out of the ground, lopes after its prey, rears with its jaws wide, snaps, and rests
    if (f.wait > 0) return;
    const sx = x + (f.px - f.x), sy = y + (f.py - f.y), S = 0.6, left = f.face < 0;
    const rise = f.s === 'rise' ? Math.min(1, f.w / 14) : 1, out = Math.max(0, Math.min(1, (f.life - f.t) / 20));
    const loping = f.s === 'hunt' && f.moving ? Math.abs(Math.sin(f.t * 0.28)) : 0;
    const arch = f.s === 'wind' ? 0.6 + 0.4 * Math.min(1, f.w / 14) : f.s === 'rise' ? 0.2 : loping * 0.7;
    const gape = f.s === 'wind' ? 0.6 + 0.4 * Math.min(1, f.w / 12) : f.s === 'rest' ? (f.w < 5 ? 0.05 : 0.3) : f.s === 'rise' ? 0.2 : 0.35 + loping * 0.3;
    const img = shokFrame({ arch, gape, phase: f.t * 0.04, wave: f.s === 'hunt' ? 0.5 : 0.25 }), w = img.width * S, h = img.height * S, lift = arch * 22;
    disc(ctx, sx, sy + 10, 40 - arch * 10, `rgba(20,6,12,${0.3 * out * rise})`, 0.3);
    ctx.save(); ctx.globalAlpha = out * rise; ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(sx), Math.round(sy - lift - h * 0.45 + (1 - rise) * 30)); if (!left) ctx.scale(-1, 1); // the picture faces left
    ctx.drawImage(img, Math.round(-w * 0.3), 0, Math.round(w), Math.round(h)); ctx.restore();
    if (f.s === 'rest' && f.w < 8) { const bx = sx + (left ? -36 : 36), v = f.w / 8; ring(ctx, bx, sy - 8, 10 + v * 40, 6, `rgba(255,248,224,${(1 - v) * out})`, 0.8); star(ctx, bx, sy - 8, 20 * (1 - v * 0.4), `rgba(255,255,255,${(1 - v) * out})`); }
    if (f.s === 'rise' && f.w < 12) for (let i = 0; i < 6; i++) px(ctx, sx + (i - 2.5) * 12, sy + 8 - f.w * (1 + i % 3), 6, 'rgba(120,80,60,0.8)'); // dirt flung up
  },
  jaws(ctx, f, x, y) { // (second draft) two real shoks (the plated blood worm), one after the other: each rears up, leaps, lands with its four jaws wide and snaps shut
    const hy = y - 22, a = f.angle, S = 0.6;
    for (const k of [0, 1]) {
      const u = f.t - k * 10;
      if (u < 0 || u > 42) continue;
      const lean = u < 18 ? u / 18 : 1, e = lean * lean * (3 - 2 * lean), arch = u < 18 ? Math.sin(Math.PI * u / 18) : u < 24 ? Math.max(0, 0.25 - (u - 18) * 0.04) : 0;
      const ang = a + (k ? 0.3 : -0.3), reach = 30 + 160 * e, sx = x + Math.cos(ang) * reach, sy = hy + Math.sin(ang) * reach * 0.8, left = Math.cos(ang) < 0;
      const gape = u < 14 ? 0.5 + u * 0.035 : u < 22 ? 1 : u < 25 ? 1 - (u - 22) * 0.3 : 0.1 + Math.min(0.3, (u - 25) * 0.02);
      const fade = u > 34 ? Math.max(0, 1 - (u - 34) / 8) : 1, wave = u < 26 ? 0.5 : 0.2;
      const img = shokFrame({ arch, gape, phase: f.t * 0.05 + k * 0.4, wave }), w = img.width * S, h = img.height * S, lift = arch * 34;
      disc(ctx, sx, sy + 16, 40 - arch * 14, `rgba(20,6,12,${0.28 * fade})`, 0.3); // its shadow on the ground
      ctx.save(); ctx.globalAlpha = fade; ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(sx), Math.round(sy - lift - h * 0.45)); if (!left) ctx.scale(-1, 1); // the picture faces left
      ctx.drawImage(img, Math.round(-w * 0.3), 0, Math.round(w), Math.round(h)); ctx.restore();
      if (u >= 22 && u < 31) { const bx = sx + (left ? -34 : 34), v = (u - 22) / 9; ring(ctx, bx, sy - 6, 10 + v * 44, 6, `rgba(255,248,224,${(1 - v) * fade})`, 0.8); star(ctx, bx, sy - 6, 22 * (1 - v * 0.4), `rgba(255,255,255,${(1 - v) * fade})`); } // the bite
    }
  },
  jawsMini(ctx, f, x, y) { // (third draft) two little shoks leap out, jaws wide, and snap shut where they land
    const hy = y - 22, a = f.angle;
    for (const k of [0, 1]) {
      const d = k * 4, u = Math.max(0, Math.min(1, (f.t - d) / 10)), e = u * u * (3 - 2 * u);
      if (f.t < d) continue;
      const ang = a + (k ? 0.3 : -0.3), reach = 26 + 150 * e, arch = Math.sin(u * Math.PI);
      const sx = x + Math.cos(ang) * reach, sy = hy + Math.sin(ang) * reach * 0.8, fade = Math.max(0, Math.min(1, 1 - (f.t - d - 14) / 8));
      if (fade <= 0) continue;
      const gx = sx, gy = sy + 14; // the ground under it
      disc(ctx, gx, gy + 6, 16 - arch * 4, `rgba(20,6,12,${0.3 * fade})`, 0.4);
      const open = u < 0.72 ? 0.5 + 0.5 * Math.sin(Math.min(1, u * 3) * 1.57) : 0, left = Math.cos(ang) < 0;
      miniShok(ctx, sx, sy - arch * 30, left, open, f.t * 0.45 + k * 2, fade, u >= 0.72);
      if (u >= 0.72 && u < 0.95) { ring(ctx, sx + (left ? -18 : 18), sy - 4, 12 + (u - 0.72) * 90, 4, `rgba(255,250,230,${(1 - (u - 0.72) * 4) * fade})`, 0.8); star(ctx, sx + (left ? -18 : 18), sy - 4, 12, `rgba(255,255,255,${(1 - (u - 0.72) * 4) * fade})`); }
    }
  },
  jawsMouth(ctx, f, x, y) { // (second draft) a real mouth: dark inside, a tongue, pink gums and big white teeth, snapping shut twice
    const hy = y - 22, bx = x + f.dx * 26, by = hy + f.dy * 20, a = f.angle, fade = Math.max(0, Math.min(1, (f.life - f.t) / 6));
    const gap = f.t < 8 ? 1.0 - 0.9 * (f.t / 8) ** 2 : f.t < 12 ? 0.1 : f.t < 15 ? 0.1 + 0.8 * (f.t - 12) / 3 : f.t < 17 ? 0.9 - 0.8 * (f.t - 15) / 2 : 0.1;
    const R = 120, at = (ang, d) => [bx + Math.cos(ang) * d, by + Math.sin(ang) * d * 0.8];
    for (let d = 14; d <= R; d += 6) { // the dark inside of the mouth, between the jaws
      const [u0, v0] = at(a - gap, d), [u1, v1] = at(a + gap, d);
      for (let k = 0; k <= 5; k++) px(ctx, u0 + (u1 - u0) * k / 5, v0 + (v1 - v0) * k / 5, 8, `rgba(${d < 50 ? '70,10,30' : '40,6,22'},${fade})`);
    }
    if (gap > 0.3) for (let d = 20; d <= 70; d += 6) { const [tx, ty] = at(a, d); px(ctx, tx, ty + 3, 10 - d / 14, `rgba(${(d / 6) % 2 ? '240,96,128' : '214,70,106'},${fade})`); } // a tongue
    for (const side of [-1, 1]) {
      const ang = a + side * gap;
      for (let d = 12; d <= R; d += 6) { const [gx, gy] = at(ang, d), w = 22 - d * 0.09; px(ctx, gx, gy, w + 4, `rgba(50,12,22,${fade})`); } // the outline
      for (let d = 12; d <= R; d += 6) { const [gx, gy] = at(ang, d), w = 22 - d * 0.09; px(ctx, gx, gy, w, `rgba(${d % 12 ? '236,128,126' : '214,100,108'},${fade})`); px(ctx, gx - 2, gy - 4 * side, 4, `rgba(255,190,180,${fade})`); } // gum, lit on the outside
      for (let d = 30; d <= R - 4; d += 14) { // teeth: big pale pegs along the inside edge, getting smaller toward the tip, each with a point
        const [gx, gy] = at(ang, d), nx = -Math.sin(ang) * -side, ny = Math.cos(ang) * -side * 0.8, tall = 22 - d * 0.1;
        for (let k = 0; k < tall; k += 4) px(ctx, gx + nx * (9 + k), gy + ny * (9 + k), Math.max(4, 11 - k * 0.45), `rgba(${k < 3 ? '90,60,50' : '255,252,240'},${fade})`);
        px(ctx, gx + nx * (9 + tall), gy + ny * (9 + tall), 4, `rgba(255,255,255,${fade})`);
      }
    }
    disc(ctx, bx, by, 18, `rgba(50,12,22,${fade})`, 0.8); disc(ctx, bx, by, 14, `rgba(184,72,90,${fade})`, 0.8); // the hinge
    if (f.t === 8 || f.t === 16) { const [cx2, cy2] = at(a, R * 0.8); ring(ctx, cx2, cy2, 28, 6, 'rgba(255,255,255,0.95)', 0.8); star(ctx, cx2, cy2, 22, 'rgba(255,250,230,0.95)'); for (let i = 0; i < 8; i++) px(ctx, cx2 + Math.cos(i * 0.785) * 40, cy2 + Math.sin(i * 0.785) * 32, 6, 'rgba(255,255,255,0.9)'); }
  },
  jawsOld(ctx, f, x, y) { // (the first draft)
    const hy = y - 22, bx = x + f.dx * 22, by = hy + f.dy * 18, a = f.angle;
    const gap = f.t < 8 ? 1.0 - 0.88 * (f.t / 8) ** 2 : f.t < 12 ? 0.12 : f.t < 15 ? 0.12 + 0.75 * (f.t - 12) / 3 : f.t < 17 ? 0.87 - 0.75 * (f.t - 15) / 2 : 0.12;
    const fade = Math.max(0, Math.min(1, (f.life - f.t) / 6));
    for (const side of [-1, 1]) {
      const ang = a + side * gap, ex = Math.cos(ang), ey = Math.sin(ang) * 0.8;
      for (let i = 1; i <= 8; i++) px(ctx, bx + ex * i * 15, by + ey * i * 15, 20 - i * 1.4, `rgba(60,16,26,${fade})`);
      for (let i = 1; i <= 8; i++) px(ctx, bx + ex * i * 15, by + ey * i * 15, 16 - i * 1.4, `rgba(${i % 2 ? '214,112,100' : '236,140,120'},${fade})`);
      for (let i = 2; i <= 8; i++) px(ctx, bx + ex * i * 15 - Math.sin(ang) * side * -9, by + ey * i * 15 + Math.cos(ang) * side * -7, 6, `rgba(255,248,232,${fade})`); // the teeth, on the inside
    }
    disc(ctx, bx, by, 15, `rgba(120,30,50,${fade})`, 0.8); // the hinge
    if (f.t === 8 || f.t === 16) ring(ctx, bx + f.dx * 100, by + f.dy * 80, 34, 6, 'rgba(255,255,255,0.9)', 0.8);
  },
  pendulum(ctx, f, x, y) { // a brass weight on a chain, circling you
    const fade = Math.max(0, Math.min(1, Math.min(f.t / 4, (f.left + 0.1) * 3))), hy = y - 22, stk = f.stack ?? 1;
    const pos = k => [x + Math.cos(k) * 120, hy + Math.sin(k) * 76];
    const a = f.ang; // half a turn per click
    for (let g = 5 + stk * 2; g >= 1; g--) { const [gx, gy] = pos(a - g * (0.12 + stk * 0.03)); disc(ctx, gx, gy, Math.max(4, 14 - g * 0.8), `rgba(${200 + stk * 11},${170 - stk * 14},255,${fade * 0.1 * (6 + stk - g * 0.6)})`); } // its ghosts: longer the more it has picked up
    const [bx, by] = pos(a);
    for (let i = 1; i <= 8; i++) { const s = i / 8; px(ctx, x + (bx - x) * s, hy + (by - hy) * s, 6, `rgba(${i % 2 ? '150,110,50' : '236,200,110'},${fade})`); }
    disc(ctx, bx, by, 19, `rgba(60,40,12,${fade})`); disc(ctx, bx, by, 16, `rgba(190,140,50,${fade})`); disc(ctx, bx - 3, by - 3, 10, `rgba(236,200,110,${fade})`); disc(ctx, bx - 6, by - 6, 4, `rgba(255,250,220,${fade})`);
    ring(ctx, x, hy, 120, 3, `rgba(190,160,255,${fade * 0.2})`, 0.63);
  },
  cog(ctx, f, x, y) { // a brass cog flung out, spinning, that comes back to you
    const hy = y - 22, fade = Math.max(0, Math.min(1, Math.min(f.t / 4, (f.life - f.t) / 6))), at = t => { const d = 330 * Math.sin(Math.PI * Math.max(0, Math.min(f.life, t)) / f.life); return [x + f.dx * d, hy + f.dy * d * 0.8]; };
    for (let g = 6; g >= 1; g--) { const [gx, gy] = at(f.t - g * 1.5); disc(ctx, gx, gy, 20 - g, `rgba(236,200,110,${fade * 0.07 * (7 - g)})`); } // its trail
    const [cx, cy] = at(f.t), spin = f.t * 0.5, R = 27;
    for (let i = 0; i < 8; i++) { const a = spin + i * Math.PI / 4; px(ctx, cx + Math.cos(a) * (R + 4), cy + Math.sin(a) * (R + 4) * 0.85, 12, `rgba(60,40,12,${fade})`); px(ctx, cx + Math.cos(a) * (R + 4), cy + Math.sin(a) * (R + 4) * 0.85, 9, `rgba(214,164,64,${fade})`); } // the teeth
    disc(ctx, cx, cy, R + 2, `rgba(60,40,12,${fade})`, 0.85); disc(ctx, cx, cy, R - 1, `rgba(190,140,50,${fade})`, 0.85); disc(ctx, cx - 4, cy - 4, R - 9, `rgba(236,200,110,${fade})`, 0.85);
    for (let i = 0; i < 4; i++) { const a = spin * 1.0 + i * Math.PI / 2 + 0.4; px(ctx, cx + Math.cos(a) * 15, cy + Math.sin(a) * 13, 6, `rgba(120,80,30,${fade})`); } // four spokes' rivets
    disc(ctx, cx, cy, 8, `rgba(40,26,8,${fade})`, 0.85); px(ctx, cx - 6, cy - 8, 3, `rgba(255,250,220,${fade})`);
  },
  sand(ctx, f, x, y, clock) { // a ring of sand with an hourglass at its heart
    const grow = Math.min(1, f.t / 12), fade = Math.max(0, Math.min(1, (f.life - f.t) / 20)), r = 130 * grow;
    disc(ctx, x, y, r, `rgba(240,208,130,${0.22 * fade})`, 0.72); ring(ctx, x, y, r, 6, `rgba(255,226,150,${0.9 * fade})`, 0.72); ring(ctx, x, y, r - 12, 3, `rgba(200,150,70,${0.7 * fade})`, 0.72);
    for (let i = 0; i < 22; i++) { const a = i * 2.4 + clock * 0.012 * (i % 2 ? 1 : -1), d = r * (0.2 + (i % 7) * 0.11), u = (clock * 0.7 + i * 17) % 60 / 60; px(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.72 - u * 28, 4, `rgba(255,236,170,${(1 - u) * fade})`); }
    const hy = y - 46, f2 = (clock % 80) / 80; // the hourglass: the top empties into the bottom
    for (let i = -2; i <= 2; i++) { px(ctx, x + i * 8, hy - 34, 8, `rgba(120,80,30,${fade})`); px(ctx, x + i * 8, hy + 34, 8, `rgba(120,80,30,${fade})`); }
    for (let j = 0; j < 7; j++) { const w = Math.abs(3 - j) * 3 + 2; for (let i = -w; i <= w; i += 4) { const upper = j < 3; px(ctx, x + i, hy - 26 + j * 8, 4, `rgba(220,240,255,${fade * 0.6})`); if (upper ? j > 3 * f2 : j > 3 + 3 * (1 - f2)) px(ctx, x + i, hy - 26 + j * 8, 4, `rgba(255,214,120,${fade})`); } }
    for (let j = 0; j < 4; j++) px(ctx, x, hy - 6 + j * 6, 3, `rgba(255,214,120,${fade * (1 - j * 0.2)})`);
    px(ctx, x - 22, hy - 30, 6, `rgba(70,46,14,${fade})`); px(ctx, x + 22, hy - 30, 6, `rgba(70,46,14,${fade})`);
  },
  lash(ctx, f, x, y) { // (taken out) a knotted cord whipped all the way round you
    const u = Math.min(1, f.t / 18), fade = Math.min(1, (f.life - f.t) / 8), head = f.angle + u * 6.6;
    for (let k = 0; k < 16; k++) { // the sweep it leaves
      const a = head - k * 0.16;
      if (a < f.angle) break;
      px(ctx, x + Math.cos(a) * 128, y - 14 + Math.sin(a) * 82, 9, `rgba(255,150,170,${(1 - k / 16) * fade})`);
    }
    let [ox, oy] = [x, y - 16];
    for (let i = 1; i <= 16; i++) { // the cord, trailing behind its tip
      const s = i / 16, a = head - (1 - s) * 1.6, r = 130 * s, nx = x + Math.cos(a) * r, ny = y - 16 + Math.sin(a) * r * 0.64;
      line(ctx, ox, oy, nx, ny, 12 - s * 7 + 3, `rgba(60,8,26,${fade})`); line(ctx, ox, oy, nx, ny, 12 - s * 7, `rgba(200,70,110,${fade})`);
      if (i % 3 === 0) disc(ctx, nx, ny, 8 - s * 3, `rgba(232,130,150,${fade})`);
      [ox, oy] = [nx, ny];
    }
    disc(ctx, ox, oy, 8, `rgba(255,236,224,${fade})`);
  },  spikes(ctx, f, x, y) {
    for (let k = 1; k <= 7; k++) {
      const age = f.t - k * 4, d = 30 + k * 58;
      if (age < 0) continue;
      const rise = Math.min(1, age / 4) * (age > 30 ? Math.max(0, 1 - (age - 30) / 12) : 1), bx = x + f.dx * d, by = y + f.dy * d + 12;
      if (rise <= 0) continue;
      disc(ctx, bx, by, 26, 'rgba(70,52,44,0.75)', 0.4);
      for (const [ox, h, lean] of [[-13, 44, -10], [12, 36, 9], [0, 68, f.dx * 12]]) for (let j = 0; j < h * rise; j += P) { const s = j / h, w = (1 - s) * 8 + 1; ctx.fillStyle = s > 0.82 ? '#fff' : '#e8dcc0'; ctx.fillRect(snap(bx + ox + lean * s - w), snap(by - j), snap(w * 2), P); ctx.fillStyle = '#9c8464'; ctx.fillRect(snap(bx + ox + lean * s + w - P), snap(by - j), P, P); }
      if (age < 9) for (let i = 0; i < 7; i++) px(ctx, bx + (rnd(f.n + k, i) - 0.5) * 70, by - age * 5 * rnd(f.n + k, i + 7) - 4, 6, i % 2 ? '#8a6e54' : '#d8c8a8');
    }
  },
  wisp(ctx, f, x, y, clock, cx, cy) {
    f.trail.forEach(([wx, wy], i) => { const k = (i + 1) / f.trail.length; disc(ctx, wx - cx, wy - cy - (f.lift ?? 0), 2 + k * 7, `rgba(60,220,180,${k * 0.55})`); });
    disc(ctx, x, y, 17 + Math.sin(clock * 0.2 + f.i) * 3, 'rgba(90,255,210,0.28)');
    for (let j = 0; j < 18; j += P) { const w = (1 - j / 18) * 8 + 1; ctx.fillStyle = '#4ce8bc'; ctx.fillRect(snap(x + Math.sin(clock * 0.3 + j * 0.3) * j * 0.15 - w), snap(y - j), snap(w * 2), P); }
    disc(ctx, x, y, 9, '#8cffdc'); disc(ctx, x, y - 1, 5, '#eafff8'); px(ctx, x - 3, y - 2, 3, '#14403a'); px(ctx, x + 4, y - 2, 3, '#14403a');
  },
  stop(ctx, f, x, y, clock) {
    const grow = Math.min(1, f.t / 16), fade = Math.min(1, (f.life - f.t) / 24), r = 520 * grow;
    ctx.fillStyle = `rgba(60,80,170,${0.2 * fade})`; ctx.fillRect(0, 0, W, H);
    ring(ctx, x, y, r, 6, `rgba(210,225,255,${0.9 * fade})`); ring(ctx, x, y, r - 14, 3, `rgba(130,160,255,${0.7 * fade})`);
    ring(ctx, x, y - 90, 34, 6, `rgba(30,30,80,${fade})`, 1); ring(ctx, x, y - 90, 28, 3, `rgba(220,232,255,${fade})`, 1); // the stopped clock
    for (let i = 0; i < 12; i++) px(ctx, x + Math.sin(i * 0.524) * 21, y - 90 - Math.cos(i * 0.524) * 21, 3, `rgba(255,255,255,${fade})`);
    const a = f.t < 16 ? f.t * 0.8 : 1.1;
    line(ctx, x, y - 90, x + Math.sin(a) * 20, y - 90 - Math.cos(a) * 20, 3, `rgba(255,255,255,${fade})`); line(ctx, x, y - 90, x - 10, y - 96, 6, `rgba(255,255,255,${fade})`);
    for (let i = 0; i < 40; i++) star(ctx, rnd(f.n, i) * W, rnd(f.n, i + 50) * H, 3 + (i % 3) * 3, `rgba(200,218,255,${fade * (0.35 + 0.4 * (((clock >> 5) + i) % 2))})`);
  },
  rewind(ctx, f, x, y, clock, cx, cy) {
    const u = Math.min(1, f.t / 14), fade = 1 - Math.max(0, f.t - 14) / 16;
    const ax = f.sx - cx, ay = f.sy - cy - (f.lift ?? 0) - 16, bx = f.tx - cx, by = f.ty - cy - (f.lift ?? 0) - 16;
    for (let i = 0; i <= 22; i++) { const s = i / 22, w = Math.sin(s * 18 - f.t * 0.8) * 16 * Math.sin(s * 3.14); px(ctx, ax + (bx - ax) * s + w, ay + (by - ay) * s - w, s < u ? 6 : 3, `rgba(200,160,255,${fade * (s < u ? 1 : 0.4)})`); }
    for (const [gx, gy] of [[ax, ay], [bx, by]]) { ring(ctx, gx, gy, 14 + f.t, 3, `rgba(225,205,255,${fade})`, 1); line(ctx, gx, gy, gx + Math.sin(-f.t * 0.6) * 14, gy - Math.cos(-f.t * 0.6) * 14, 3, `rgba(255,255,255,${fade})`); }
  },
  beam(ctx, f, x, y, clock) {
    const charge = Math.min(1, f.t / 7), hy = y - 22;
    if (f.t < 7) { for (let i = 0; i < 8; i++) { const a = i * 0.785 + f.t * 0.4, r = 46 * (1 - charge) + 8; px(ctx, x + Math.cos(a) * r, hy + Math.sin(a) * r, 6, '#9effb8'); } return; }
    const w = 30 * Math.min(1, (f.life - f.t) / 8);
    for (const [wide, col] of [[w + 9, 'rgba(8,80,40,0.6)'], [w, 'rgb(40,214,110)'], [w * 0.55, 'rgb(170,255,190)'], [w * 0.25, '#fff']]) line(ctx, x + f.dx * 26, hy + f.dy * 26, x + f.dx * RANGE, hy + f.dy * RANGE, wide, col);
    for (let i = 0; i < 14; i++) { const d = 30 + ((i * 37 + clock * 19) % (RANGE - 30)), o = (rnd(f.n + (clock >> 1), i) - 0.5) * 54; line(ctx, x + f.dx * d, hy + f.dy * d, x + f.dx * (d + 14) - f.dy * o, hy + f.dy * (d + 14) + f.dx * o, 3, '#d8ffe0'); }
    disc(ctx, x + f.dx * RANGE, hy + f.dy * RANGE, w * 0.8, 'rgba(170,255,190,0.85)'); disc(ctx, x + f.dx * 26, hy + f.dy * 26, w * 0.7, '#fff');
  },
  echo(ctx, f, x, y) { // your shout, going out in rings
    const k = 1 - f.t / f.life;
    for (let i = 0; i < 4; i++) {
      const r = 30 + f.t * 8 * (f.sc ?? 1) - i * 34;
      if (r < 12) continue;
      const a = k * (1 - i * 0.2);
      ring(ctx, x, y - 6, r, 9 - i * 2, `rgba(40,80,150,${a * 0.6})`, 0.62);
      ring(ctx, x, y - 9, r, 6 - i, `rgba(210,240,255,${a})`, 0.62);
    }
    for (let i = 0; i < 18; i++) { const a = i * 0.349, r = 40 + f.t * 8; line(ctx, x + Math.cos(a) * r, y - 8 + Math.sin(a) * r * 0.62, x + Math.cos(a) * (r + 14), y - 8 + Math.sin(a) * (r + 14) * 0.62, 3, `rgba(255,255,255,${k * 0.8})`); }
  },  halo(ctx, f, x, y, clock) {
    const open = Math.min(1, f.t / 20), strike = f.t >= 20, fade = Math.min(1, (f.life - f.t) / 10), w = strike ? 64 * fade : 6;
    ring(ctx, x, y, 70 * open, 6, `rgba(255,236,160,${fade})`, 0.5); ring(ctx, x, y, 48 * open, 3, `rgba(255,255,255,${fade})`, 0.5);
    for (let i = 0; i < 8; i++) { const a = i * 0.785 + clock * 0.05; star(ctx, x + Math.cos(a) * 70 * open, y + Math.sin(a) * 35 * open, 9, `rgba(255,236,160,${fade})`); }
    for (const [m, col] of [[1, 'rgba(255,214,90,0.4)'], [0.66, 'rgba(255,240,170,0.75)'], [0.3, 'rgba(255,255,255,0.95)']]) { ctx.fillStyle = col; ctx.fillRect(snap(x - w * m), 0, Math.max(P, snap(w * m * 2)), snap(y)); if (strike) disc(ctx, x, y, w * m, col, 0.45); }
    if (strike) for (let i = 0; i < 16; i++) { const u = (clock * 2.2 + i * 13) % 80 / 80; px(ctx, x + (rnd(f.n, i) - 0.5) * 110, y - u * 190, 6 - u * 3, `rgba(255,246,200,${(1 - u) * fade})`); }
    const hy = y - 190 + Math.sin(clock * 0.1) * 5;
    ring(ctx, x, hy, 36 * open, 9, `rgba(160,110,20,${fade})`, 0.35); ring(ctx, x, hy - 3, 36 * open, 6, `rgba(255,230,130,${fade})`, 0.35);
  },
  blister(ctx, f, x, y, clock) { // a swollen pod, beating faster once it is ready
    const beat = Math.sin(clock * (f.t > 20 ? 0.3 : 0.1)), r = Math.min(1, f.t / 12) * (17 + beat * 2);
    disc(ctx, x, y + 9, r + 7, 'rgba(60,6,20,0.45)', 0.4);
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.5; line(ctx, x, y + 6, x + Math.cos(a) * (r + 14), y + 6 + Math.sin(a) * (r + 6) * 0.5, 3, '#7c1430'); }
    disc(ctx, x, y, r, '#5c0c26', 0.85); disc(ctx, x, y - 2, r - 4, '#d0284c', 0.85); disc(ctx, x - 5, y - 7, r * 0.3, '#ff9aae');
    if (f.t > 20 && beat > 0.6) ring(ctx, x, y + 6, r + 16, 3, 'rgba(255,90,120,0.7)', 0.45);
  },
  pop(ctx, f, x, y) {
    const u = f.t / f.life;
    disc(ctx, x, y - 6, 20 + u * 60, `rgba(200,30,70,${0.6 * (1 - u)})`, 0.7);
    ring(ctx, x, y, 20 + u * 90, 9 * (1 - u) + 3, `rgba(255,130,150,${1 - u})`, 0.6);
    for (let i = 0; i < 18; i++) { const a = rnd(f.n, i) * 6.283, v = 3 + rnd(f.n, i + 18) * 5; px(ctx, x + Math.cos(a) * f.t * v, y + Math.sin(a) * f.t * v * 0.6 - f.t * 3 + f.t * f.t * 0.22, 12 - u * 8, i % 3 ? '#d0284c' : '#ffb0c0'); }
  },
  blink(ctx, f, x, y, clock, cx, cy) { // you come apart where you were and draw together where you are
    const u = f.t / f.life, lift = f.lift ?? 0, ax = f.sx - cx, ay = f.sy - cy - lift - 16, bx = f.tx - cx, by = f.ty - cy - lift - 16;
    for (let i = 0; i < 24; i++) {
      const a = rnd(f.n, i) * 6.283, d = rnd(f.n, i + 24) * 26 + 8, out = d + u * 34, back = d * (1 - u) * 2.4;
      px(ctx, ax + Math.cos(a) * out, ay + Math.sin(a) * out * 1.3, 9 - u * 6, `rgba(190,150,255,${1 - u})`);
      px(ctx, bx + Math.cos(a) * back, by + Math.sin(a) * back * 1.3, 6, `rgba(235,220,255,${1 - u * 0.6})`);
    }
    for (let i = 0; i <= 10; i++) { const s = i / 10; if (s > u * 2 - 1 && s < u * 2) px(ctx, ax + (bx - ax) * s, ay + (by - ay) * s, 9, 'rgba(210,180,255,0.8)'); }
    if (f.t < 8) for (const [gx, gy] of [[ax, ay], [bx, by]]) { ctx.fillStyle = `rgba(230,215,255,${1 - f.t / 8})`; ctx.fillRect(snap(gx - 9 + f.t), snap(gy - 45), Math.max(3, 18 - f.t * 2), 78); }
  },
};

// ---- the world itself feels it: whatever is drawn where a blow lands sheds bits of its own colour and shudders ----
const bumps = new Map();
function bumped(ctx, f, x, y) {
  let b = bumps.get(f.n);
  if (!b) {
    const cols = [];
    for (let i = 0; i < 5; i++) {
      const sx = Math.round(x + (rnd(f.n, i) - 0.5) * 40), sy = Math.round(y - 4 - rnd(f.n, i + 5) * 34);
      if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue;
      const [r, g, bl] = ctx.getImageData(sx, sy, 1, 1).data;
      cols.push([r, g, bl]);
    }
    bumps.set(f.n, b = { cols });
    if (bumps.size > 200) bumps.delete(bumps.keys().next().value);
  }
  return b;
}
function bumpAt(ctx, f, x, y, p, cx, cy) {
  if (x < -40 || x > W + 40 || y < -20 || y > H + 60) return;
  const { cols } = bumped(ctx, f, x, y), u = f.t / f.life;
  if (f.t < 14 && (!p || Math.hypot(p.x - cx - x, p.y - cy - y) > 90)) { // the thing there shakes: its own picture, rocked from side to side
    const sx = Math.round(x - 30), sy = Math.round(y - 62), push = Math.round(Math.sin(f.t * 1.7) * (1 - f.t / 14) * 2) * P;
    if (push && sx >= 0 && sy >= 0 && sx + 60 <= W && sy + 62 <= H) for (let row = 0; row < 62; row += 12) { const o = Math.round(push * (1 - row / 62) / P) * P; if (o) ctx.drawImage(ctx.canvas, sx, sy + row, 60, 12, sx + o, sy + row, 60, 12); }
  }
  cols.forEach(([r, g, bl], i) => { // bits flying off it
    for (let j = 0; j < 2; j++) {
      const a = -1.57 + (rnd(f.n, i * 2 + j) - 0.5) * 3, v = 2 + rnd(f.n, i + j * 9 + 20) * 3.4, bx = x + Math.cos(a) * v * f.t, by = y - 24 + Math.sin(a) * v * f.t + 0.22 * f.t * f.t;
      px(ctx, bx, by, j ? 6 : 9, `rgba(${r},${g},${bl},${1 - u * u})`);
      px(ctx, bx - 1, by - 2, 3, `rgba(${Math.min(255, r + 70)},${Math.min(255, g + 70)},${Math.min(255, bl + 70)},${1 - u})`);
    }
  });
}

// ---- the hidden items: each is a real thing, lying under something ----
// O outline, A its colour, B light, C dark, W white, . nothing
const ITEM_ART = {
  slash: ['.......OW.', '......OWBO', '.....OWBO.', '....OWBO..', '.O.OWBO...', '.OOWBO....', '..OBO.....', '.OCCOO....', 'OCCO......', '.OO.......'],
  dash: ['..OOOO....', '.OBAAAO...', '.OAAAAO...', '.OAAAAOW..', '.OAAAAO.WW', '.OAAAAOOO.', '.OACAAAAAO', '.OCCCCCCCO', '..OOOOOOO.', '.W.WW.....'],
  blink: ['.OOOOOOOO.', 'OCAAAAAAAO', 'OCABBBBBAO', 'OCAAAWAAAO', 'OCAAWWWAAO', 'OCAAAWAAAO', 'OCABBBBBAO', 'OCAAAAAAAO', 'OOWWWWWWWO', '.OOOOOOOO.'],
  float: ['.......OO.', '.....OOBWO', '....OABWAO', '...OABWAO.', '..OABWAAO.', '.OABWAAO..', '.OAWAAO...', '.OWAOO....', 'OWOO......', 'OO........'],
  thunder: ['...OOOO...', '...OCCO...', '...OBBO...', '..OBBBBO..', '.OBBAWBBO.', 'OBBAWABBBO', 'OBBAAWABBO', 'OBBBAWBBBO', '.OBBWBBBO.', '..OOOOOO..'],
  pulse: ['OOOOOOOOO.', 'OWWBBAAAAO', 'OWAAAAACCO', 'OBAAOOOOO.', 'OBACO.....', 'OAACO.....', 'OAACO.....', 'OACO......', 'OCCO......', '.OO.......'],
  blister: ['....OO....', '...OCCO...', '..OOAAOO..', '.OBBAAAAO.', 'OBWAAAAAAO', 'OBAAACAAAO', 'OAAAAAACCO', 'OAAACAACCO', '.OAAACCCO.', '..OOOOOO..'],
  grapple: ['..OOOOOO..', '.OAAAAAAO.', 'OAACCCCAAO', 'OACOOOOCAO', 'OACOBBOCAO', 'OACOOOCCAO', 'OAACCCAAAO', '.OAAAAAOCO', '..OOOOO.OCO', '.........O.'],
  lash: ['OO........', 'OWO.......', '.OWAO.....', '..OAAO....', '...OCAO...', '....OAAO..', '.....OCAO.', '......OAWO', '.......OWO', '........OO'],
  spikes: ['.OO....OO.', 'OWWO..OWWO', 'OWAAOOAAWO', '.OAAAAAAO.', '..OAAAACO.', '..OAAAACO.', '.OAAACAAO.', 'OWAAOOCAWO', 'OWWO..OWWO', '.OO....OO.'],
  wisps: ['.....O....', '....OAO...', '...OABO...', '..OAABAO..', '.OAABBAAO.', '.OAWWBWWAO', '.OAOWBOWAO', '.OAABBBAAO', '..OAAAAAO.', '...OOOOO..'],
  stop: ['....OO....', '...O..O...', '..OOOOOO..', '.OAWWWWAO.', 'OAWWOWWWAO', 'OAWWOWWWAO', 'OAWWOOOWAO', 'OAWWWWWWAO', '.OAWWWWAO.', '..OOOOOO..'],
  rewind: ['........OO', '.......OWO', '......OAO.', '.....OAO..', '....OAO...', '...OAO....', '.OOAO.....', 'OBAAO.....', 'OAWAO.....', '.OOO......'],
  homing: ['..O.O.O...', '.OOOOOOOO.', 'OOCCCCCCOO', '.OCAAAACO.', 'OOCABBACOO', '.OCABWACO.', 'OOCAAAACOO', '.OCCCCCCO.', 'OOOOOOOOOO', '..O.O.O...'],
  beam: ['..OOOOOO..', '..OCCCCO..', '...OBBO...', '..OAAAAO..', '...OAAO...', '..OAAAAO..', '...OAAO...', '..OAAAAO..', '...OBBO...', '..OCCCCO..'],
  veil: ['..OO......', '.OBWOOO...', '.OAAABWOO.', 'OAAAAAAABO', 'OAACAAAAAO', '.OAAAACAAO', '.OCAAAAAO.', '..OCAAOCO.', '...OOCO.O.', '.....O....'],
  echo: ['....OO....', '...OCCO...', '..OBAAAO..', '.OBWAAAAO.', '.OBAAAAAO.', '.OBAAAAAO.', 'OBAAAAAAAO', 'OCCCCCCCCO', '.OOOWWOOO.', '....OO....'],
  fire: ['.....O....', '....OBO...', '...OBWO...', '..OOBBOO..', '.OCAAAACO.', 'OCAOCAOCCO', 'OCCAACCOCO', 'OCOCCOCAAO', '.OCCCCCCO.', '..OOOOOO..'],
  whip: ['..OOOO....', '.OBAAAO...', 'OBO..OAO..', 'OA....OAO.', 'OAO...OBAO', '.OAOOOOBAO', '..OAAAAAO.', '.OAO.OOO..', 'OAO.......', 'OWO.......'],
  jaws: ['OOOOOOOOOO', 'OWOWOWOWWO', 'OAWAWAWAAO', '.OAAAAAAO.', '..OCCCCO..', '..OAAAAO..', '.OAWAWAAO.', 'OAOWOWOAAO', 'OOOOOOOOOO', '..........'],
  pendulum: ['....OO....', '....OW....', '....OW....', '....OA....', '...OAAO...', '..OBAAAO..', '.OBWAAACO.', '.OAAAAACO.', '..OCAACO..', '...OOOO...'],
  cog: ['..O.OO.O..', '.OAOBBOAO.', 'OBABBBBABO', '.OBBOOBBO.', 'OBBOWWOBBO', 'OCBOWWOBCO', '.OCCOOCCO.', 'OCACCCCACO', '.OCOAAOCO.', '..O.OO.O..'],
  halo: ['..........', '..OOOOOO..', '.OBWWWBBO.', 'OBOOOOOOAO', 'OAO....OAO', 'OAO....OAO', 'OAAOOOOAAO', '.OAAAAAAO.', '..OOOOOO..', '..........'],
};
function item(ctx, id, x, y, s = 4) {
  const rows = ITEM_ART[id], [r, g, b] = MOVES[id][3];
  if (!rows) return;
  const ink = { O: 'rgb(20,14,34)', A: `rgb(${r},${g},${b})`, B: `rgb(${Math.min(255, r + 90)},${Math.min(255, g + 90)},${Math.min(255, b + 90)})`, C: `rgb(${r * 0.55 | 0},${g * 0.55 | 0},${b * 0.55 | 0})`, W: '#fff' };
  const x0 = Math.round(x - 5 * s), y0 = Math.round(y - 5 * s);
  rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (ink[row[i]]) { ctx.fillStyle = ink[row[i]]; ctx.fillRect(x0 + i * s, y0 + j * s, s, s); } });
}
const block = (ctx, x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(snap(x), snap(y), snap(w), snap(h)); };
/** A hidden item. Still hidden, nothing shows but, close by, the odd small glint on whatever it is behind. */
function relic(ctx, state, s, x, y, clock, me) {
  if (!MOVES[s.holds ?? s.id] || x < -80 || x > W + 80 || y < -90 || y > H + 80) return;
  if (!s.open) {
    if (me && Math.hypot(x - W / 2, y - H / 2) < 260 && (clock + s.x) % 170 < 14) star(ctx, x + 10, y - 18, 8 - ((clock + s.x) % 170) / 3, '#fff');
    return;
  }
  const id = s.holds ?? s.id, bob = Math.sin(clock * 0.06 + s.x) * 4, col = MOVES[id][3];
  disc(ctx, x, y + 12, 24, 'rgba(20,12,28,0.35)', 0.35);
  disc(ctx, x, y - 12 + bob, 30, rgb(col, 0.22));
  item(ctx, id, x, y - 12 + bob, 4);
  if (clock % 40 < 20) star(ctx, x + 22, y - 30 + bob, 6, '#fff');
}/** The item going into you: it rises, turns to light, and writes itself on you. */
function engraved(ctx, p, x, y, clock) {
  const e = p.engrave, u = e.t / 150, col = MOVES[e.id][3], cy = y - 16;
  disc(ctx, x, cy + 40, 46, rgb(col, 0.18 + 0.1 * Math.sin(clock * 0.3)), 0.35);
  if (u < 0.55) item(ctx, e.id, x, cy - 56 + (u / 0.55) ** 2 * 56, Math.max(2, 4 - Math.floor(u * 3)));
  else disc(ctx, x, cy, 30 * (1 - u) + 6, rgb(col, 0.8));
  for (let i = 0; i < 10; i++) { // marks circling in, then sinking into the skin
    const a = i * 0.628 + clock * 0.08, r = 56 * (1 - Math.max(0, u - 0.35) / 0.65) + 8, mx = x + Math.cos(a) * r, my = cy + Math.sin(a) * r * 0.8;
    block(ctx, mx - 3, my - 3, 6, 6, rgb(col)); if (i % 2) block(ctx, mx + 3, my - 6, 3, 9, '#fff'); else block(ctx, mx - 6, my + 3, 9, 3, '#fff');
  }
  for (let i = 0; i < 5; i++) if (u > 0.3 + i * 0.12) line(ctx, x - 12 + i * 6, cy - 8 + (i % 2) * 14, x - 6 + i * 6, cy + 4 + (i % 3) * 8, 3, '#fff');
  if (u > 0.92) disc(ctx, x, cy, (u - 0.92) * 900, rgb(col, (1 - u) * 8));
}
// ---- boxes and words ----
function box(ctx, r, edge, fill = 'rgba(14,12,34,0.92)') { ctx.fillStyle = edge; ctx.fillRect(r[0] - 3, r[1] - 3, r[2] + 6, r[3] + 6); ctx.fillStyle = fill; ctx.fillRect(...r); }
const small = (ctx, s, x, y, col = '#fff', k = 1) => drawText(ctx, s, Math.round(x - textWidth(s, k) / 2), y, k, col);

/** A new power: the screen darkens about you, light breaks out of you, and its name comes down. */
function learned(ctx, player) {
  const g = player.got, t = g.t, [name, about, , col] = MOVES[g.id], cx = W / 2, cy = H / 2 - 16;
  const fade = Math.min(1, (240 - t) / 30), dark = Math.min(1, t / 20) * 0.78 * fade;
  ctx.fillStyle = `rgba(6,3,16,${dark})`; ctx.fillRect(0, 0, W, H);
  const burst = Math.min(1, t / 36);
  for (let i = 0; i < 18; i++) { // rays turning
    const a = i * 0.349 + t * 0.012, far = 80 + burst * (i % 2 ? 420 : 300);
    line(ctx, cx + Math.cos(a) * 92, cy + Math.sin(a) * 92, cx + Math.cos(a) * far, cy + Math.sin(a) * far, i % 2 ? 9 : 3, rgb(col, (i % 2 ? 0.28 : 0.6) * fade));
  }
  for (const [at, wide] of [[0, 12], [10, 6], [22, 3]]) { const u = (t - at) / 40; if (u > 0 && u < 1) ring(ctx, cx, cy, u * 420, wide, rgb(col, 1 - u), 1); }
  for (let i = 0; i < 46; i++) { // sparks pouring upward
    const u = ((t * (1.4 + (i % 5) * 0.3) + i * 23) % 90) / 90, x = cx + Math.sin(i * 2.4) * (60 + (i * 37) % 300);
    ctx.fillStyle = rgb(col, (1 - u) * fade); ctx.fillRect(snap(x), snap(H - u * H), P * (1 + (i % 2)), P * (2 + (i % 3)));
  }
  const pop = t < 30 ? Math.max(1, Math.round(16 - (t / 30) * 6)) : 10, bob = Math.sin(t * 0.07) * 6;
  disc(ctx, cx, cy + bob, 86, `rgba(14,8,30,${0.92 * fade})`); ring(ctx, cx, cy + bob, 86, 9, rgb(col, fade), 1); ring(ctx, cx, cy + bob, 72, 3, `rgba(255,255,255,${0.7 * fade})`, 1);
  if (fade > 0.5) item(ctx, g.id, cx, cy + bob, pop);
  for (let i = 0; i < 8; i++) { const a = i * 0.785 - t * 0.03; star(ctx, cx + Math.cos(a) * 112, cy + Math.sin(a) * 112, 12, rgb(col, fade)); }
  if (t > 28 && fade > 0.5) small(ctx, 'NEW POWER', cx, snap(Math.min(96, (t - 28) * 8)), '#ffd65a', 3);
  if (t > 46 && fade > 0.5) small(ctx, name, cx, cy + 140, '#fff', 4);
  if (t > 64 && fade > 0.5) small(ctx, about.toUpperCase(), cx, cy + 190, rgb(col), 2);
  if (t > 90 && fade > 0.5) small(ctx, PASSIVE.has(g.id) ? 'IT WORKS BY ITSELF WHILE IT IS IN A SLOT' : `${keyName(ACT[g.slot])} TO USE IT`, cx, cy + 224, '#ffd65a', 2);
  if (t < 8) { ctx.fillStyle = `rgba(255,255,255,${1 - t / 8})`; ctx.fillRect(0, 0, W, H); }
}

export function hudMoves(ctx, state, player) {
  if ((player.area !== 'planet' && player.area !== 'deck') || player.mini?.id || state.worlds?.Empyrean?.puppet?.cine !== undefined && player.puppet) return;
  const k = kit(player), up = lift(player);
  for (const i of [0, 1]) {
    const r = SLOT(i).map((v, j) => (j === 1 ? v - up : v)), id = i === 2 ? k.tog : k.slots[i], [name, , cool, col] = MOVES[id];
    box(ctx, r, rgb(col));
    icon(ctx, id, r[0] + r[2] / 2, r[1] + 21);
    small(ctx, i === 1 && k.tog === 'wisps' && k.ghosts !== false ? 'SEND LIGHTS' : name, r[0] + r[2] / 2, r[1] + 42);
    drawText(ctx, keyName(ACT[i]), r[0] + 5, r[1] + 5, keyName(ACT[i]).length > 1 ? 1 : 2, '#ffd65a');
    if (k.cool[i]) { ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(r[0], r[1], r[2], Math.round(r[3] * k.cool[i] / cool)); }
    if (TOGGLES.has(id)) {
      const on = toggledOn(state, player, id);
      box(ctx, [r[0] + r[2] - 33, r[1] + 6, 28, 13], on ? '#ffffff' : '#4a4670', on ? '#1c9c50' : '#242038');
      small(ctx, on ? 'ON' : 'OFF', r[0] + r[2] - 19, r[1] + 9, on ? '#ffffff' : '#a8a4c8');
      if (id === 'veil' || id === 'stop') { ctx.fillStyle = '#100c20'; ctx.fillRect(r[0], r[1] + r[3] - 6, r[2], 6); ctx.fillStyle = juice(player, id) < JUICE_MIN ? '#f06050' : rgb(col); ctx.fillRect(r[0], r[1] + r[3] - 6, Math.round(r[2] * juice(player, id) / JUICE), 6); }
    }
    if (player.puppet) { // his, now
      ctx.fillStyle = 'rgba(20,0,10,0.75)'; ctx.fillRect(r[0], r[1], r[2], r[3]);
      line(ctx, r[0] + 8, r[1] + 8, r[0] + r[2] - 8, r[1] + r[3] - 8, 6, '#c02848'); line(ctx, r[0] + r[2] - 8, r[1] + 8, r[0] + 8, r[1] + r[3] - 8, 6, '#c02848');
      small(ctx, 'TAKEN', r[0] + r[2] / 2, r[1] + 22, '#ff8aa0', 2);
    }
  }
  if (player.got?.learned) return learned(ctx, player);
  const s = !player.engrave && nearSpot(state, player), id = s && (s.holds ?? s.id);
  if (s && !admin && MOVES[id] && !carried(k).includes(id)) {
    const [name, about, , col, thing] = MOVES[id], r = [W / 2 - 270, H - 208, 540, 124];
    box(ctx, r, rgb(col));
    item(ctx, id, r[0] + 30, r[1] + 26, 4);
    small(ctx, `${thing ?? 'YOU FOUND'}: ${name}`, W / 2, r[1] + 12, rgb(col), 2);
    small(ctx, about.toUpperCase(), W / 2, r[1] + 40);
    const tog = false;
    small(ctx, tog ? 'IT GOES ON ITS OWN BUTTON:' : 'REPLACE ONE OF YOUR MOVES WITH IT:', W / 2, r[1] + 58, '#ffd65a');
    if (tog) { const b = INTO(0); box(ctx, b, '#ffd65a'); small(ctx, `TAKE IT (${keyName('act3')}: ON AND OFF)`, b[0] + b[2] / 2, b[1] + 9); }
    for (const i of tog ? [] : [0, 1]) { const b = INTO(i); box(ctx, b, '#ffd65a'); small(ctx, `${i + 1}: REPLACE ${MOVES[k.slots[i]][0]} (${keyName(ACT[i])})`, b[0] + b[2] / 2, b[1] + 9); }
  }
  if (!admin) return;
  box(ctx, [50, 30, W - 100, 540], '#ffd65a', 'rgba(8,6,20,0.96)');
  drawText(ctx, 'ADMIN: ABILITIES  (I CLOSES)', 70, 58, 2, '#fff');
  for (const i of [0, 1]) { const r = SLOTPICK(i); box(ctx, r, slot === i ? '#ffd65a' : '#4a4670'); small(ctx, `${i + 1}: ${keyName(ACT[i])} SLOT`, r[0] + r[2] / 2, r[1] + 10); }
  const where = id => Object.keys(HIDDEN).find(p => HIDDEN[p].includes(id)) ?? 'START';
  ctx.save(); ctx.beginPath(); ctx.rect(56, LIST_TOP, W - 112, LIST_H); ctx.clip();
  MOVE_IDS.forEach((id, i) => {
    const r = CELL(i), [name, about, , col] = MOVES[id], on = carried(k).indexOf(id);
    if (r[1] + r[3] < LIST_TOP || r[1] > LIST_TOP + LIST_H) return;
    box(ctx, r, on >= 0 ? '#ffd65a' : rgb(col, 0.7));
    icon(ctx, id, r[0] + 26, r[1] + 34, 5);
    drawText(ctx, name, r[0] + 52, r[1] + 8, 2, '#fff');
    drawText(ctx, about.toUpperCase().slice(0, 36), r[0] + 52, r[1] + 34, 1, 'rgb(205,210,240)');
    drawText(ctx, `${where(id).toUpperCase()}${on >= 0 ? on === 2 ? `  -  ON ${keyName('act3')}` : `  -  IN SLOT ${on + 1}` : PASSIVE.has(id) ? '  -  WORKS BY ITSELF' : ''}`, r[0] + 52, r[1] + 52, 1, 'rgb(150,160,210)');
  });
  ctx.restore();
  if (scrollMax() > 0) { // a scroll bar down the right edge, and a hint
    const tr = LIST_H - 8, bar = Math.max(30, Math.round(tr * LIST_H / (LIST_H + scrollMax())));
    ctx.fillStyle = 'rgba(74,70,112,0.7)'; ctx.fillRect(W - 62, LIST_TOP + 4, 8, tr);
    ctx.fillStyle = '#ffd65a'; ctx.fillRect(W - 62, LIST_TOP + 4 + Math.round((tr - bar) * adminScroll / scrollMax()), 8, bar);
    small(ctx, 'SCROLL: WHEEL OR UP / DOWN', 500, 72, 'rgb(150,160,210)', 1);
  }
}