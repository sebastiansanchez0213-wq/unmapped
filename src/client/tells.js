// Small things in every other boss fight that give the Puppet Master away (web only). Easy to miss on purpose: a pair
// of strings over the boss that only now and then catch the light, two gloved fingertips dipping in at the top of the
// screen, and cut strings dropping when it dies. Nothing is said about any of it. Square pixels; drawing only.

import { VIEW_W as W } from '../sim/space.js';

// where each fight's boss is, and the flag that says it is beaten
const FIGHTS = [
  { planet: 'Flesheng', flag: 'shokkingBeaten', at: ws => ws.king && [ws.king.x, ws.king.y - 40] },
  { planet: 'Osseon', flag: 'slain', at: ws => ws.fight && [ws.fight.mx, ws.fight.my - 50] },
  { planet: 'Osseon', flag: 'seaBeaten', at: ws => ws.tide && [ws.tide.x, ws.tide.y - 60] },
  { planet: 'Derma', flag: 'parasiteBeaten', at: ws => ws.worm && ws.worm.t > 0 && [ws.worm.x + 12000, ws.worm.y + 15660] },
  { planet: 'Tempus', flag: 'pauseBeaten', at: ws => ws.freeze?.boss && [ws.freeze.boss.coreX, ws.freeze.boss.coreY - 40] },
];
const GLINT = 360, GLINT_FOR = 70, DIP = 950, DIP_FOR = 60;
const last = new Map(); // flag -> { x, y, n } where its boss was last seen
const falls = [];

const box = (g, r, gr, b, a, x, y, w, h) => { g.color(r, gr, b, a); g.fill(Math.round(x), Math.round(y), w, h); };
/** Rises and falls over `span` ticks, 0 to 1 to 0; 0 outside it. */
const pulse = (t, span) => (t < span ? Math.sin(t / span * Math.PI) : 0);

/** Two gloved fingertips come down over the top edge, curl once, and are gone. */
function fingers(g, x, clock) {
  const d = pulse(clock % DIP, DIP_FOR);
  if (!d) return;
  for (const [dx, long] of [[0, 30], [22, 22]]) {
    const len = Math.round(long * d / 4) * 4;
    box(g, 34, 10, 50, 230, x + dx - 3, 0, 18, len + 3);
    box(g, 232, 224, 236, 230, x + dx, 0, 12, len);
  }
}

/** Two strings from the sky down to (x, y), seen only while a light runs down them. */
function strings(g, x, y, clock) {
  const t = clock % GLINT, a = pulse(t, GLINT_FOR);
  if (!a || y < 8) return;
  for (const dx of [-26, 22]) {
    const head = y * t / GLINT_FOR;
    for (let py = 0; py < y; py += 4) box(g, 255, 226, 140, (Math.abs(py - head) < 28 ? 220 : 60) * a, x + dx * (0.4 + 0.6 * py / y), py, 2, 4);
  }
}

/** Over the world, with the view's top left at (camX, camY). */
export function drawTells(g, state, camX, camY) {
  const ws = state.worlds?.[state.landed], clock = state.tick;
  if (!ws) return;
  for (const f of FIGHTS) {
    if (f.planet !== state.landed) continue;
    const spot = f.at(ws), key = f.flag;
    if (spot) {
      last.set(key, { x: spot[0], y: spot[1], at: clock });
      strings(g, spot[0] - camX, spot[1] - camY, clock);
      fingers(g, W * 0.7, clock);
    }
    const seen = last.get(key);
    if (!spot && seen && !seen.fell && ws[key] && clock >= seen.at && clock - seen.at < 500) { // beaten and gone just now: someone lets go of the strings
      falls.push({ x: seen.x, y: seen.y, at: clock, planet: f.planet });
      seen.fell = true;
    }
  }
  for (const fall of falls) {
    const age = clock - fall.at;
    if (fall.planet !== state.landed || age < 0 || age > 200) continue;
    for (const [dx, lag] of [[-26, 0], [22, 14]]) {
      const bottom = Math.min(fall.y + 40 - camY, (age - lag) * 9);
      for (let k = 0; k < 26 && age > lag; k++) {
        const py = bottom - k * 4, curl = bottom >= fall.y + 40 - camY ? Math.round(Math.sin(k * 0.8) * Math.min(10, k)) : 0;
        box(g, 240, 200, 90, 255 * Math.min(1, (200 - age) / 60), fall.x + dx - camX + curl, py, 2, 4);
      }
    }
  }
}

/** Over the fights that take the whole screen: the Black King's board and the Bug's computer. */
export function drawMiniTells(g, id, clock) {
  if (id === 'chess') {
    strings(g, W / 2, 96, clock);
    fingers(g, W / 2 - 17, clock + DIP / 2);
  } else if (id === 'bug') {
    const t = clock % 800;
    if (t < 40 && t % 12 < 9) g.text('> strings.exe  owner: P_MASTER', 8, 6, 1, 'rgba(240,200,90,0.75)');
  }
}
