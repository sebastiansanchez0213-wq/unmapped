// NULL (Null.java): grey sand that is being deleted. Holes of nothing open in it; step on one and you are put back
// at the ship. The Hushed live in Lanternhold, the last patch of colour: bring their four little ones home. Extras:
// five escape cores, twelve echoes, and (very hard) holding the world together at its anchor stones and spire.
// No drawing, no input. The town is built the same on every screen from fixed seeds; only what changes is state.
// When the ship's airlock faces the other way the whole planet is mirrored north to south (`ws.flip`).

import { gain } from './bag.js';
import * as City from './nullcity.js';
import { JavaRandom, nextRandom } from './rng.js';
import { airlockRoom, farSideUp } from './deck.js';

export const MW = 16000, MH = 12000, TC = 52, B = 16, SAFE = 220;
export const TOWN_X = 3588, TOWN_W = 8840, TOWN_H = 5824, CN = 170, RN = 112, C0 = 69, R0 = 1;
export const MIDC = CN >> 1, MIDR = RN >> 1; // in the town's own cells
export const ROOM_X = 14300, ROOM_Y = 10500, ROOM_W = 760, ROOM_H = 360;
export const PAD = { x: 8000, y: 6000, down: 6000 };
export const ANCHOR_HOLD = 480, SPIRE_HOLD = 720, ROT_FULL = 36000, FOLK = 160;
const STONES = [[2000, 2000], [14000, 2400], [2400, 9800], [11200, 10400]];

export const ECHO = [
  'ECHO: "...a city here. Glass towers. We called it Halden. Nobody remembers it now, not even the sand."',
  'ECHO: "The first hole opened in the market square. We put a fence round it. By morning the fence was gone too."',
  'ECHO: "It isn\'t hungry. It doesn\'t want anything. It\'s just... tidying up. Like we were a mistake."',
  'ECHO: "My daughter drew a picture of the sea. I can\'t remember if we had a sea."',
  'ECHO: "The cores powered the old gates. If anyone finds this: they still hold. Take them and RUN."',
  'ECHO: "Every name I say out loud, it deletes faster. So I\'ve stopped saying them."',
  'ECHO: "The colour went first. Then the birds. Then the word for birds."',
  'ECHO: "Some of the holes walk now. They follow footsteps. Don\'t leave many."',
  'ECHO: "We were the last world on the edge of the map. Past us there\'s nothing. Now we\'re the nothing."',
  'ECHO: "I left my name in the wall of the tower so something would keep it. ............ (it\'s been deleted)."',
  'ECHO: "If you can hear this, you\'re still real. Stay that way."',
  'ECHO: "Grey. Grey. Grey. Grey. Grey. Grey."'];
const FOLK_NAME = ['OSSA', 'TELLIN', 'MOTH-OF-WIRE', 'GRAYLE', 'BEN-OF-NINE', 'LUME', 'SIFT', 'OLD VARREN', 'PELLA', 'KITTERLY'];
const FOLK_SAY = [
  "We light every lantern every night. The nothing doesn't like light. ...We think. We hope.",
  "The east wall was there yesterday. I touched it. Today my hand remembers it and the wall doesn't.",
  'I count the flagstones each morning. Four hundred and twelve. Last week it was four hundred and forty.',
  "Don't stand on the edge stones. They hum before they go. Listen.",
  "We used to be a whole country. Now we're a square. Next year, a dot?",
  "My little ones went out to fetch sand-glass and didn't come back. Elder Marrow says they're only lost. Only lost.",
  "If we stop being remembered, do we stop? I write my name on my hands every day. Just in case.",
  'I was here when the first hole opened. It was small. Everything starts small.',
  'You came from the sky. Is it still there? Is it grey up there too?',
  "We sing at the edge. Old songs. If the nothing is listening, maybe it'll want to hear the end."];
const ROOM_SAY = [
  "A visitor? Nobody visits. Sit, sit. Mind the chair, it's missing a leg. It was missing a whole chair last week.",
  "We keep the curtains shut. If you can't see the nothing, maybe it can't see you.",
  "My grandmother's house was three streets over. Then two. Now it's... here. This is her house. It moved.",
  "I've packed a bag. I don't know where I'd go. But it's packed.",
  "Every night we light one more candle. There are forty-one now. Don't count them, it makes them nervous.",
  "Listen. Hear that? That's the walls humming. They do that before.",
  "You're the one bringing the little ones home? Bless you. Bless your strange round head.",
  "Shh. The baby's asleep. Well, she's a lamp. But she's asleep."];

// ---- the city plan ----

const ROADS = [
  [3, 0, 56, 166, 56],
  [2, 83, 0, 81, 10, 86, 22, 84, 34, 83, 53], [2, 83, 59, 80, 70, 85, 82, 82, 96, 84, 111],
  [2, 0, 8, 22, 22, 44, 36, 79, 53], [2, 166, 104, 140, 90, 112, 74, 87, 59],
  [2, 166, 6, 130, 24, 104, 40, 87, 53], [2, 0, 108, 30, 92, 56, 74, 79, 59],
  [2, 70, 36, 96, 36, 108, 46, 108, 66, 96, 76, 70, 76, 58, 66, 58, 46, 70, 36],
  [1, 20, 0, 18, 12, 24, 24, 16, 38, 20, 56], [1, 40, 0, 44, 10, 38, 20, 46, 30], [2, 0, 30, 12, 28, 24, 34, 36, 30, 50, 26],
  [1, 60, 0, 62, 18, 56, 30], [2, 0, 44, 14, 46, 30, 48, 50, 46, 58, 46], [1, 30, 10, 34, 18], [1, 70, 10, 74, 24],
  [1, 110, 0, 108, 14, 116, 26], [2, 140, 0, 144, 12, 136, 22, 146, 34, 150, 56], [2, 166, 30, 150, 32, 132, 40, 108, 46],
  [1, 120, 56, 124, 40], [1, 100, 0, 104, 20], [1, 92, 10, 96, 24], [1, 154, 40, 160, 50],
  [2, 20, 56, 24, 70, 14, 84, 18, 111], [2, 0, 76, 20, 78, 40, 72, 56, 74], [1, 40, 56, 44, 68, 36, 84, 46, 100, 52, 111],
  [1, 58, 66, 62, 84, 64, 111], [2, 0, 98, 24, 100, 46, 100], [1, 30, 62, 34, 66], [1, 10, 64, 12, 72],
  [2, 120, 56, 116, 70, 126, 84, 120, 111], [2, 108, 66, 120, 70, 144, 68, 166, 72], [1, 144, 56, 148, 74, 140, 90],
  [1, 96, 76, 100, 90, 96, 111], [2, 126, 84, 150, 86, 166, 84], [1, 140, 90, 150, 100, 166, 96], [1, 70, 86, 76, 100], [1, 130, 60, 134, 66]];
const CANAL = [0, 87, 20, 90, 40, 88, 56, 92, 72, 88, 92, 90, 110, 94, 130, 92, 150, 96, 166, 94];

const hn = (x, y) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) & 0xffff) / 65535;
};
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const a = hn(xi, yi), b = hn(xi + 1, yi), c = hn(xi, yi + 1), d = hn(xi + 1, yi + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const fringeAt = (x, y) => {
  const m = Math.min(x, y, CN - 1 - x, RN - 1 - y);
  const n = 2 + 11 * (0.6 * vnoise(x / 11, y / 11) + 0.4 * vnoise(x / 4 + 50, y / 4 + 50));
  return Math.max(0, Math.min(1, (m - n * 0.35) / (n * 0.65)));
};

function planCity() {
  const plan = new Uint8Array(CN * RN), wet = new Uint8Array(CN * RN); // 0 a block, 1 street, 2 canal
  const stroke = (w, x0, y0, x1, y1, v, water) => {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 3) + 1;
    for (let t = 0; t <= n; t++) {
      const x = Math.round(x0 + (x1 - x0) * t / n), y = Math.round(y0 + (y1 - y0) * t / n);
      const a = w === 3 ? -1 : 0, b = w === 1 ? 0 : 1;
      for (let dy = a; dy <= b; dy++) {
        for (let dx = a; dx <= b; dx++) {
          const xx = x + dx, yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= CN || yy >= RN) continue;
          const i = yy * CN + xx;
          if (water) { wet[i] = 1; if (plan[i] !== 1) plan[i] = 2; } else plan[i] = v;
        }
      }
    }
  };
  for (const road of ROADS) for (let i = 1; i + 3 < road.length; i += 2) stroke(road[0], road[i], road[i + 1], road[i + 2], road[i + 3], 1, false);
  for (let i = 0; i + 3 < CANAL.length; i += 2) stroke(2, CANAL[i], CANAL[i + 1], CANAL[i + 2], CANAL[i + 3], 2, true);
  for (let y = 0; y < RN; y++) for (let x = 0; x < CN; x++) if (Math.abs(x - MIDC) <= 4 && Math.abs(y - MIDR) <= 3) plan[y * CN + x] = 1; // the plaza
  // every road joins up
  for (let pass = 0; pass < 50; pass++) {
    const comp = new Int32Array(CN * RN).fill(-1), cells = [];
    let main = -1, most = 0;
    for (let i = 0; i < CN * RN; i++) {
      if (plan[i] !== 1 || comp[i] >= 0) continue;
      const q = [i], nc = cells.length;
      comp[i] = nc;
      for (let h = 0; h < q.length; h++) {
        const c = q[h], x = c % CN, y = Math.floor(c / CN);
        for (const d of [x > 0 ? c - 1 : -1, x < CN - 1 ? c + 1 : -1, y > 0 ? c - CN : -1, y < RN - 1 ? c + CN : -1]) {
          if (d >= 0 && plan[d] === 1 && comp[d] < 0) { comp[d] = nc; q.push(d); }
        }
      }
      cells.push(q);
      if (q.length > most) { most = q.length; main = nc; }
    }
    if (cells.length <= 1) break;
    const c = main === 0 ? 1 : 0, mine = cells[c].slice().sort((a, b) => a - b), theirs = cells[main].slice().sort((a, b) => a - b);
    let best = Infinity, from = 0, to = 0;
    for (const i of mine) {
      for (const j of theirs) {
        const dx = i % CN - j % CN, dy = Math.floor(i / CN) - Math.floor(j / CN), d = dx * dx + dy * dy;
        if (d < best) { best = d; from = i; to = j; }
      }
    }
    const ax = from % CN, ay = Math.floor(from / CN), bx = to % CN, by = Math.floor(to / CN);
    stroke(1, ax, ay, bx, ay, 1, false);
    stroke(1, bx, ay, bx, by, 1, false);
  }
  const fr = Float32Array.from({ length: CN * RN }, (_, i) => fringeAt(i % CN, Math.floor(i / CN)));
  return { plan, wet, fr };
}

function buildHouses(plan, fr, townY) {
  const r = new JavaRandom(7771), taken = new Uint8Array(CN * RN), cellB = new Uint8Array(CN * RN), lotAt = new Uint8Array(CN * RN);
  const buildings = [], lots = [];
  const free = i => plan[i] === 0 && !taken[i];
  for (let ly = 1; ly < RN - 1; ly++) {
    for (let lx = 1; lx < CN - 1; lx++) {
      if (!free(ly * CN + lx)) continue;
      if (fr[ly * CN + lx] < 1) { taken[ly * CN + lx] = 1; continue; }
      const cap = 4 + r.nextInt(5);
      let w = 0, d = 0, best = -1, run = Infinity;
      for (let dd = 1; dd <= 5 && ly + dd - 1 < RN - 1; dd++) {
        const yy = ly + dd - 1;
        let ww = 0;
        while (ww < cap && lx + ww < CN - 1 && free(yy * CN + lx + ww) && fr[yy * CN + lx + ww] >= 1) ww++;
        run = Math.min(run, ww);
        if (run === 0) break;
        const score = run * dd * 10 - Math.abs(run - dd) * 3 + (run >= 3 ? 40 : 0) + (dd >= 2 ? 30 : 0);
        if (score > best) { best = score; w = run; d = dd; }
      }
      for (let yy = 0; yy < d; yy++) for (let q = 0; q < w; q++) taken[(ly + yy) * CN + lx + q] = 1;
      if (w >= 4 && d >= 3 && r.nextInt(9) === 0) {
        const kind = lots.length % 4;
        lots.push([lx, ly, lx + w - 1, ly + d - 1, kind]);
        for (let yy = 0; yy < d; yy++) for (let q = 0; q < w; q++) lotAt[(ly + yy) * CN + lx + q] = kind + 1;
      } else if (w * d >= 4 && w >= 2 && d >= 2) buildings.push([lx, ly, lx + w - 1, ly + d - 1, 100 + r.nextInt(130), r.nextInt(1 << 20)]);
      else for (let yy = 0; yy < d; yy++) for (let q = 0; q < w; q++) taken[(ly + yy) * CN + lx + q] = 0;
    }
  }
  for (let ly = 1; ly < RN - 1; ly++) {
    for (let lx = 1; lx < CN - 1; lx++) {
      if (!free(ly * CN + lx)) continue;
      let w = 0;
      while (w < 7 && lx + w < CN - 1 && free(ly * CN + lx + w) && fr[ly * CN + lx + w] >= 1) w++;
      if (w < 2) continue;
      for (let q = 0; q < w; q++) taken[ly * CN + lx + q] = 1;
      buildings.push([lx, ly, lx + w - 1, ly, 100 + r.nextInt(130), r.nextInt(1 << 20)]);
    }
  }
  buildings.sort((a, b) => a[3] - b[3]);
  for (const b of buildings) for (let y = b[1]; y <= b[3]; y++) for (let x = b[0]; x <= b[2]; x++) cellB[y * CN + x] = y === b[3] ? 2 : 1;
  return { buildings, lots, cellB, lotAt, townY };
}

// ---- the whole planet's fixed things, for one orientation ----

const clampX = x => Math.max(300, Math.min(MW - 300, x));
const clampY = y => Math.max(300, Math.min(MH - 300, y));
const inTownFlat = (x, y, m) => x > TOWN_X - m && x < TOWN_X + TOWN_W + m && y > TC - m && y < TC + TOWN_H + m;
/** Where the parked ship lies (unmirrored): nothing to find may be under it. */
const underShip = (x, y, m = 0) => x > 3300 - m && x < 11500 + m && y > 5980 - m && y < 7750 + m;

const made = [null, null];
export function geo(flip) {
  const have = made[flip ? 1 : 0];
  if (have) return have;
  const flat = planCity(); // the plan as the Java game has it
  const r = new JavaRandom(9090);
  const cores = [];
  for (let k = 0; k < 5; k++) {
    const a = k * Math.PI * 2 / 5 + r.nextDouble() * 0.8, d = 2600 + r.nextDouble() * 2600;
    const c = [clampX(PAD.x + Math.cos(a) * d), clampY(PAD.y + Math.sin(a) * d * 0.8)];
    for (let t = 0; t < 40 && inTownFlat(c[0], c[1], 400); t++) {
      c[1] = clampY(TC + TOWN_H + 700 + r.nextDouble() * 4000);
      c[0] = clampX(1000 + r.nextDouble() * (MW - 2000));
    }
    if (underShip(c[0], c[1], 80)) c[1] = 7900 + k * 60;
    if (c[0] > ROOM_X - 400 && (c[1] > ROOM_Y - 400 || c[1] < MH - ROOM_Y + 400)) c[0] = ROOM_X - 600;
    cores.push(c);
  }
  const street = (lx, ly) => lx < 0 || ly < 0 || lx >= CN || ly >= RN || flat.plan[ly * CN + lx] === 1;
  const kin = [];
  for (let k = 0; k < 4; k++) {
    let lx, ly, t = 0;
    do {
      lx = 2 + r.nextInt(CN - 4);
      ly = 2 + r.nextInt(RN - 4);
      t++;
    } while (t < 5000 && (!street(lx, ly) || Math.hypot((lx + C0) * TC - 8008, (ly + R0) * TC - 2964) < 2000 || (lx < CN / 2) !== (k % 2 === 0) || (ly < RN / 2) !== (k < 2)));
    kin.push([TOWN_X + lx * TC + TC / 2, TC + ly * TC + TC / 2]);
  }
  const folk = [];
  for (let k = 0; k < FOLK; k++) {
    let lx, ly;
    do { lx = r.nextInt(CN); ly = r.nextInt(RN); } while (!street(lx, ly));
    r.nextInt(20); r.nextInt(16);
    const dir = r.nextInt(4), speed = 0.4 + r.nextDouble() * 0.5;
    const [dx, dy] = [[1, 0], [0, 1], [1, 0], [0, 1]][dir]; // they walk their own bit of lane, there and back
    let back = 0, on = 0;
    while (back < 8 && street(lx - dx * (back + 1), ly - dy * (back + 1))) back++;
    while (on < 8 && street(lx + dx * (on + 1), ly + dy * (on + 1))) on++;
    folk.push({ x: TOWN_X + (lx - back * dx) * TC + TC / 2, y: TC + (ly - back * dy) * TC + TC / 2, dx, dy, len: (back + on) * TC, speed, at: k * 97 });
  }
  const ruins = [];
  for (let k = 0; k < 70; k++) {
    const x = 400 + r.nextDouble() * (MW - 800), y = 400 + r.nextDouble() * (MH - 800);
    if (Math.hypot(x - PAD.x, y - PAD.y) < 600 || inTownFlat(x, y, 500)) continue;
    const ru = [x, y, 120 + r.nextInt(260), 80 + r.nextInt(160), 0.2 + r.nextDouble() * 0.6, r.nextInt(100000)];
    const byRooms = x + ru[2] > ROOM_X - 400 && Math.min(y, MH - y - ru[3]) < MH - ROOM_Y + 400 && Math.max(y, MH - y) > ROOM_Y - 700; // the corner kept for indoors
    if (!underShip(x, y, 400) && !byRooms) ruins.push(ru);
  }
  const echoes = Array.from({ length: 12 }, (_, k) => {
    const ru = ruins[Math.floor(k * ruins.length / 12)];
    return [ru[0] + ru[2] / 2, ru[1] + ru[3] + 40];
  });
  const nulls = Array.from({ length: 9 }, () => {
    const a = r.nextDouble() * Math.PI * 2, d = 1500 + r.nextDouble() * 4000;
    return [clampX(PAD.x + Math.cos(a) * d), clampY(PAD.y + Math.sin(a) * d), r.nextDouble() * 6];
  });

  const townY = flip ? MH - TC - TOWN_H : TC;
  let { plan, wet, fr } = flat;
  const Y = y => (flip ? MH - y : y);
  if (flip) {
    const turn = a => { const out = new a.constructor(a.length); for (let y = 0; y < RN; y++) out.set(a.subarray((RN - 1 - y) * CN, (RN - y) * CN), y * CN); return out; };
    [plan, wet, fr] = [turn(plan), turn(wet), turn(fr)];
    for (const list of [cores, kin, nulls]) for (const p of list) p[1] = Y(p[1]);
    for (const f of folk) { f.y = Y(f.y); f.dy = -f.dy; }
    for (let k = 0; k < 12; k++) {
      const ru = ruins[Math.floor(k * ruins.length / 12)];
      echoes[k][1] = Y(ru[1] + ru[3]) + ru[3] + 40;
    }
    for (const ru of ruins) ru[1] = Y(ru[1] + ru[3]);
  }
  const spire = [TOWN_X + TOWN_W / 2, townY + TOWN_H / 2];
  return made[flip ? 1 : 0] = {
    plan, wet, fr, cores, kin, folk, ruins, echoes, nulls, spire, ...buildHouses(plan, fr, townY),
    stones: STONES.map(([x, y]) => [x, Y(y)]),
  };
}

export const inTown = (G, x, y, m = 0) => x > TOWN_X - m && x < TOWN_X + TOWN_W + m && y > G.townY - m && y < G.townY + TOWN_H + m;
export const cellOf = (G, x, y) => [Math.floor((x - TOWN_X) / TC), Math.floor((y - G.townY) / TC)];
export const isStreet = (G, lx, ly) => lx < 0 || ly < 0 || lx >= CN || ly >= RN || G.plan[ly * CN + lx] === 1;
export const doorOf = (G, b) => [TOWN_X + (b[0] + b[2] + 1) * TC / 2, G.townY + (b[3] + 1) * TC + 8];

export function folkAt(G, k, tick) {
  const f = G.folk[k];
  if (f.len === 0) return { x: f.x, y: f.y, west: false };
  const s = (tick * f.speed + f.at) % (2 * f.len), on = s < f.len, d = on ? s : 2 * f.len - s;
  return { x: f.x + f.dx * d, y: f.y + f.dy * d, west: f.dx !== 0 && !on };
}

// ---- the holes: square cells of sand switched off ----

export const SHAPES = [
  '#'.repeat(25), '.###.###############.###.', '..#....#..#####..#....#..', '##...##...##...##########', '###########..##..##..##..',
  '######...##...##...######', '###..###...###...###..###', '.....###############.....', '#....##...###..####.#####'];
export const holeR = (h, tick) => Math.min(h.m, (h.warned ? h.m * 0.4 : h.m) + Math.max(0, tick - h.t0) * 0.25);
export const warning = (h, tick) => tick < h.t0;
const base = (h, r, cx, cy) => {
  r = Math.max(B * 0.75, r);
  const u = ((cx + 0.5) * B - h.x) / r, v = ((cy + 0.5) * B - h.y) / r;
  if (Math.abs(u) > 1 || Math.abs(v) > 1) return false;
  if (r < B * 1.6) return true;
  return SHAPES[h.s][Math.min(4, Math.trunc((v + 1) * 2.5)) * 5 + Math.min(4, Math.trunc((u + 1) * 2.5))] === '#';
};
export function inHole(h, r, cx, cy) {
  const inside = base(h, r, cx, cy);
  const edge = inside ? !(base(h, r, cx + 1, cy) && base(h, r, cx - 1, cy) && base(h, r, cx, cy + 1) && base(h, r, cx, cy - 1))
    : base(h, r, cx + 1, cy) || base(h, r, cx - 1, cy) || base(h, r, cx, cy + 1) || base(h, r, cx, cy - 1);
  if (!edge) return inside;
  const bite = (((Math.imul(cx, 73856093) ^ Math.imul(cy, 19349663) ^ h.d) >>> 3) % 100);
  return inside ? bite >= 30 : bite < 22 * Math.min(1, r / h.m);
}

export function inRuin(G, x, y) {
  for (const ru of G.ruins) {
    if (x < ru[0] - 10 || x > ru[0] + ru[2] + 10 || y < ru[1] - 10 || y > ru[1] + ru[3] + 10) continue;
    const edge = x < ru[0] + 16 || x > ru[0] + ru[2] - 16 || y < ru[1] + 16 || y > ru[1] + ru[3] - 16;
    if (!edge) continue;
    const cell = Math.trunc((x - ru[0]) / 24) * 31 + Math.trunc((y - ru[1]) / 24) * 17 + ru[5];
    const v = (cell * 2654435761) % 100;
    if ((v < 0 ? v + 100 : v) / 100 > ru[4]) return true;
  }
  return false;
}

// ---- the story ----

const say = (player, text) => { player.notice = text; player.noticeId++; };
const tell = (player, ...lines) => { player.talk = { n: (player.talk?.n ?? 0) + 1, lines }; };
const count = list => list.filter(Boolean).length;
export const ready = ws => ws.lantern && count(ws.echoes) >= 12;

/** The inside of house `b`: the furniture [kind, x, y, w, h] and the family [x, y, what they say]. */
export function room(G, bi) {
  const r = new JavaRandom(G.buildings[bi][5]);
  const furn = [[0, ROOM_X + 60, ROOM_Y + 90, 140, 70]];
  furn.push([1, ROOM_X + 300 + r.nextInt(120), ROOM_Y + 190 + r.nextInt(80), 100, 50]);
  furn.push([2, ROOM_X + 420, ROOM_Y + 72, 160, 26], [3, ROOM_X + ROOM_W - 110, ROOM_Y + 90, 60, 50]);
  for (let k = 0, n = 2 + r.nextInt(3); k < n; k++) furn.push([4, ROOM_X + 40 + r.nextInt(ROOM_W - 120), ROOM_Y + ROOM_H - 120 - r.nextInt(60), 36, 30]);
  const n = 1 + r.nextInt(3), residents = [];
  for (let k = 0; k < 3; k++) {
    const x = k < n ? ROOM_X + 120 + k * 220 + r.nextInt(60) : -1, y = ROOM_Y + 190 + r.nextInt(150), line = r.nextInt(ROOM_SAY.length);
    if (x > 0) residents.push([x, y, line, k]);
  }
  return { furn, residents };
}
const inRoomArea = (x, y) => x > ROOM_X - 300 && x < ROOM_X + ROOM_W + 300 && y > ROOM_Y - 300 && y < ROOM_Y + ROOM_H + 300;
const doorway = (x, y) => y > ROOM_Y + ROOM_H - 30 && Math.abs(x - (ROOM_X + ROOM_W / 2)) < 40;

function isVoid(ws, x, y, tick) {
  if (x < 60 || y < 60 || x > MW - 60 || y > MH - 60) return true;
  if (inTown(geo(ws.flip), x, y)) return false; // Lanternhold's stones hold
  for (const h of ws.holes) {
    if (warning(h, tick)) continue;
    const r = holeR(h, tick);
    if (Math.abs(x - h.x) < r + B && Math.abs(y - h.y) < r + B && inHole(h, r, Math.floor(x / B), Math.floor(y / B))) return true;
  }
  return false;
}

function solid(ws, x, y, player) {
  const G = geo(ws.flip);
  if (player?.inside >= 0) {
    if (x < ROOM_X + 24 || x > ROOM_X + ROOM_W - 24 || y < ROOM_Y + 80 || y > ROOM_Y + ROOM_H - 8) return !doorway(x, y);
    return room(G, player.inside).furn.some(f => x > f[1] - 6 && x < f[1] + f[3] + 6 && y > f[2] && y < f[2] + f[4] + 6);
  }
  if ((!player?.untouched && isVoid(ws, x, y, ws.now)) || inRuin(G, x, y)) return true; // (the untouched walk over what is gone)
  if (inTown(G, x, y)) {
    const [lx, ly] = cellOf(G, x, y);
    if (lx >= 0 && ly >= 0 && lx < CN && ly < RN && (G.cellB[ly * CN + lx] === 2 || G.plan[ly * CN + lx] === 2)) return true;
    for (const lot of G.lots) {
      if (lot[4] !== 2) continue;
      const wx = TOWN_X + (lot[0] + lot[2] + 1) * TC / 2, wy = G.townY + (lot[1] + lot[3] + 1) * TC / 2;
      if (Math.abs(x - wx) < 34 && Math.abs(y - wy) < 26) return true;
    }
  }
  return false;
}

function create(state) {
  const flip = !farSideUp(airlockRoom(state.aboard.layout));
  const G = geo(flip);
  return {
    flip, now: state.tick, clock: 0, spawnT: 120, carried: 0, installed: 0, done: false, saved: false,
    elderMet: false, lantern: false, rot: 0, home: { x: PAD.x, y: PAD.y },
    coreGot: [false, false, false, false, false], echoes: new Array(12).fill(false), anchored: [false, false, false, false],
    kinHome: [false, false, false, false], kin: G.kin.map(([x, y]) => ({ x, y, who: 0 })),
    nulls: G.nulls.map(([x, y, phase]) => ({ x, y, phase, t: 0 })), holes: [],
    anchorK: -1, anchorT: 0, anchorBest: [0, 0, 0, 0], spireT: 0, spireBest: 0, finale: false,
  };
}

function spawnHole(state, ws, x, y, m, warn) {
  if (Math.hypot(x - ws.home.x, y - ws.home.y) < SAFE + m || inTown(geo(ws.flip), x, y, m + 40)) return;
  const flatY = ws.flip ? MH - y : y;
  if (underShip(x, flatY, m)) return;
  const stones = geo(ws.flip).stones;
  if (ws.anchored.some((a, k) => a && Math.hypot(x - stones[k][0], y - stones[k][1]) < 360 + m)) return;
  if (geo(ws.flip).cores.some(([a, b]) => Math.hypot(x - a, y - b) < 90 + m)) return;
  push(state, ws, x, y, m, warn);
}
function push(state, ws, x, y, m, warn) {
  const small = m < B * 1.6;
  ws.holes.push({
    x: Math.round(x / B) * B, y: Math.round(y / B) * B, m: Math.round(m), t0: state.tick + warn, warned: warn > 0,
    s: small ? 0 : Math.floor(nextRandom(state) * SHAPES.length), d: Math.floor(nextRandom(state) * (1 << 20)),
  });
  if (ws.holes.length > 300) ws.holes.shift();
}

function remove(state, ws, player, why) {
  if ((player.hover?.on || player.untouched)) return;
  player.deletedT = 90;
  player.zapped = (player.zapped ?? 0) + 1;
  const near = h => Math.hypot(h.x - player.x, h.y - player.y) < 700;
  if (ws.finale || count(ws.anchored) > 0 || ready(ws)) ws.holes = ws.holes.filter(h => !near(h));
  ws.anchorT = 0;
  ws.anchorK = -1;
  ws.finale = false;
  ws.spireT = ws.spireBest;
  const stones = geo(ws.flip).stones;
  let refuge = null;
  stones.forEach(([x, y], k) => {
    if (ws.anchored[k] && (!refuge || Math.hypot(x - player.x, y - player.y) < Math.hypot(refuge[0] - player.x, refuge[1] - player.y))) refuge = [x, y];
  });
  const toStone = refuge && Math.hypot(player.x - refuge[0], player.y - refuge[1]) < Math.hypot(player.x - ws.home.x, player.y - ws.home.y);
  Object.assign(player, toStone ? { x: refuge[0] + 70, y: refuge[1] + 60 } : { x: ws.home.x, y: ws.home.y }, { frozen: 60 });
  say(player, `${why}. YOU WERE DELETED... AND PUT BACK TOGETHER AT ${toStone ? 'AN ANCHOR STONE' : 'YOUR SHIP'}`);
}

function save(state, ws, out) {
  (state.deeds ??= {}).null_world = 'helped';
  Object.assign(ws, { saved: true, rot: 0, spireT: 0, finale: false, holes: [], nulls: [], anchorT: 0 });
  gain(state, out[0], 'null_heart');
  for (const p of out) tell(p, 'The spire rings like a bell. The holes close. Colour pours back into the sand, and the sky comes up gold.',
    'ELDER MARROW: Remembered. All of it. Take the HEART OF NULL, walker: carry it, and no road on any world will tire you.');
}

/** Hold E at each anchor stone while holes open all round you, then hold the spire through the last collapse. */
function rescue(state, ws, out) {
  if (ws.saved) return;
  const G = geo(ws.flip);
  let holder = null, stone = -1;
  for (const p of out) {
    if (!p.keys.e || p.inside >= 0) continue;
    const k = G.stones.findIndex(([x, y], i) => !ws.anchored[i] && Math.hypot(p.x - x, p.y - y) < 110);
    if (k >= 0 && ready(ws) && !holder) { holder = p; stone = k; }
  }
  if (holder) {
    if (ws.anchorK !== stone) {
      ws.anchorK = stone;
      ws.anchorT = ws.anchorBest[stone];
      say(holder, ws.anchorT > 0 ? `THE ANCHOR REMEMBERS YOU: ${Math.trunc(ws.anchorT * 100 / ANCHOR_HOLD)}%. HOLD ON.` : 'THE ANCHOR WAKES. THE NOTHING HAS NOTICED. DO NOT LET GO.');
    }
    ws.anchorT++;
    const quarter = ANCHOR_HOLD / 4;
    if (Math.floor(ws.anchorT / quarter) * quarter > ws.anchorBest[stone] && ws.anchorT < ANCHOR_HOLD) {
      ws.anchorBest[stone] = Math.floor(ws.anchorT / quarter) * quarter;
      say(holder, `THE ANCHOR HOLDS AT ${Math.trunc(ws.anchorBest[stone] * 100 / ANCHOR_HOLD)}%`);
    }
    if (ws.clock % 30 === 0) {
      const a = nextRandom(state) * Math.PI * 2, d = nextRandom(state) * 100;
      push(state, ws, holder.x + Math.cos(a) * d, holder.y + Math.sin(a) * d, 34 + nextRandom(state) * 30, 80);
    }
    if (ws.anchorT === 60 || ws.anchorT === 280) ws.nulls.push({ x: holder.x + (nextRandom(state) < 0.5 ? 520 : -520), y: holder.y + nextRandom(state) * 300 - 150, phase: 0, t: 0 });
    if (ws.anchorT >= ANCHOR_HOLD) {
      ws.anchored[stone] = true;
      ws.anchorT = 0;
      ws.anchorK = -1;
      ws.holes = ws.holes.filter(h => Math.hypot(h.x - holder.x, h.y - holder.y) >= 700);
      say(holder, `ANCHORED  ${count(ws.anchored)}/4${count(ws.anchored) >= 4 ? '   NOW HOLD THE GREAT SPIRE' : ''}`);
    }
  } else if (ws.anchorT > 0) ws.anchorT = Math.max(0, ws.anchorT - 3);

  ws.finale = false;
  if (count(ws.anchored) < 4) return;
  const at = out.find(p => p.keys.e && p.inside < 0 && Math.hypot(p.x - G.spire[0], p.y - G.spire[1] - 70) < 170);
  if (at) {
    ws.finale = true;
    if (ws.spireT === 0) say(at, 'THE WHOLE SKY IS COMING DOWN. HOLD ON.');
    ws.spireT = Math.max(ws.spireT, ws.spireBest) + 1;
    const third = SPIRE_HOLD / 3;
    if (Math.floor(ws.spireT / third) * third > ws.spireBest && ws.spireT < SPIRE_HOLD) {
      ws.spireBest = Math.floor(ws.spireT / third) * third;
      say(at, `THE SPIRE HOLDS AT ${Math.trunc(ws.spireBest * 100 / SPIRE_HOLD)}%`);
    }
    if (ws.clock % Math.max(14, 30 - Math.floor(ws.spireT / 40)) === 0) {
      const a = nextRandom(state) * Math.PI * 2, d = nextRandom(state) * 120;
      push(state, ws, at.x + Math.cos(a) * d, at.y + Math.sin(a) * d, 32 + nextRandom(state) * 34, 70);
    }
    if (ws.spireT >= SPIRE_HOLD) save(state, ws, out);
  } else if (ws.spireT > ws.spireBest) {
    ws.spireT = Math.max(ws.spireBest, ws.spireT - 2);
    ws.finale = true;
  }
}

function inReach(ws, player, tick) {
  const G = geo(ws.flip), list = [];
  const add = (x, y, reach, what, up) => {
    const d = Math.hypot(player.x - x, player.y - y);
    if (d < reach) list.push({ ...what, d, x, y: y - up });
  };
  if (player.inside >= 0) {
    for (const [x, y, line] of room(G, player.inside).residents) add(x, y, 50, { resident: line }, 30);
    return list.sort((a, b) => a.d - b.d);
  }
  if (inTown(G, player.x, player.y)) {
    let best = null, near = 46;
    G.buildings.forEach((b, i) => {
      const [x, y] = doorOf(G, b);
      if (Math.abs(y - player.y) > 60 || Math.abs(x - player.x) > 60) return;
      const d = Math.hypot(player.x - x, player.y - y);
      if (d < near) { near = d; best = { door: i, d, x, y: y - 30 }; }
    });
    if (best) list.push(best);
    for (let k = 0; k < FOLK; k++) {
      const f = folkAt(G, k, tick);
      add(f.x, f.y, 50, { folk: k }, 30);
    }
    add(G.spire[0], G.spire[1] + 70, 70, { elder: true }, 40);
  }
  ws.coreGot.forEach((got, k) => { if (!got) add(G.cores[k][0], G.cores[k][1], 60, { core: k }, 30); });
  ws.echoes.forEach((got, k) => { if (!got) add(G.echoes[k][0], G.echoes[k][1], 60, { echo: k }, 20); });
  ws.kin.forEach((k, i) => { if (!ws.kinHome[i] && !k.who) add(k.x, k.y, 60, { kin: i }, 20); });
  if (ws.carried > 0) add(ws.home.x, ws.home.y, 110, { drive: true }, 40);
  if (!ws.saved && !ready(ws)) ws.anchored.forEach((a, k) => { if (!a) add(G.stones[k][0], G.stones[k][1], 110, { stone: k }, 80); });
  else ws.anchored.forEach((a, k) => { if (!a && !ws.saved) add(G.stones[k][0], G.stones[k][1], 110, { hold: k }, 80); });
  return list.sort((a, b) => a.d - b.d);
}

function elder(ws, player) {
  const home = count(ws.kinHome), echoes = count(ws.echoes);
  if (!ws.elderMet) {
    ws.elderMet = true;
    return tell(player, 'ELDER MARROW OF THE HUSHED: A walker! A real one, with colour in you! We are the Hushed. This is Lanternhold, all that is left of our country. Every night the edges go a little further.',
      "Four of our little ones ran off into the city when the last wall fell, and never came back. They're hiding in its far corners, one in each. Find them and bring them here to the spire, and I'll give you the last thing we can give.");
  }
  if (home < 4) return tell(player, `ELDER MARROW: ${home} of our 4 little ones are home. The others are hiding in the far corners of the city, one in each. They glow faintly, like a lantern turned down low.`, 'Walk up to one and press E: it will follow you home.');
  if (!ws.lantern) {
    ws.lantern = true;
    return tell(player, "ELDER MARROW: All of them. All four. ...Take this: the LANTERN OF THE HUSHED. The nothing is slower where it shines. Our walls already crumble less.", "And when you leave, walker: remember us. Remembering is the only thing it can't delete.");
  }
  if (ws.saved) return tell(player, 'ELDER MARROW: Look at it. LOOK at it. Welcome home, walker.');
  tell(player, 'ELDER MARROW: Go well, walker. Keep us remembered. ...Unless you mean to try the impossible: Null can still be held.',
    `Gather all 12 echoes (${echoes}/12), wake the 4 ANCHOR STONES at the corners of the world (${count(ws.anchored)}/4), then hold this spire. It will be very hard.`);
}

/** The city's own things, when nothing of the story is in the way (and the computer is not playing). */
const cityReach = (state, ws, player) => (state.auto && !state.auto.extras ? null : City.reach(ws, player));
/** What E means now: a parcel door or a line in the water first, then the story, then the rest of the city. */
function pick(state, ws, player) {
  const here = cityReach(state, ws, player);
  if (here && (here.city === 'deliver' || here.city === 'pull')) return here;
  const story = inReach(ws, player, state.tick)[0];
  // a passer-by or a front door gives way to the lantern or the stall you are standing at
  if (here && (!story || story.folk !== undefined || story.door !== undefined)) return here;
  return story ?? null;
}

function use(state, ws, player) {
  const t = pick(state, ws, player);
  if (!t) return;
  if (t.city) return City.use(state, ws, player, t);
  const G = geo(ws.flip);
  if (t.resident !== undefined) tell(player, `ONE OF THE HUSHED: ${ROOM_SAY[t.resident]}`);
  else if (t.door !== undefined) {
    const [x, y] = doorOf(G, G.buildings[t.door]);
    Object.assign(player, { inside: t.door, back: { x, y: y + 34 }, x: ROOM_X + ROOM_W / 2, y: ROOM_Y + ROOM_H - 50 });
  } else if (t.folk !== undefined) tell(player, `${FOLK_NAME[t.folk % FOLK_NAME.length]} OF THE HUSHED: ${FOLK_SAY[t.folk % FOLK_SAY.length]}`);
  else if (t.elder) elder(ws, player);
  else if (t.core !== undefined) {
    ws.coreGot[t.core] = true;
    ws.carried++;
    say(player, `AN ESCAPE CORE! (${count(ws.coreGot)}/5)  THE GROUND SHUDDERS: IT'S DELETING FASTER NOW`);
  } else if (t.echo !== undefined) {
    ws.echoes[t.echo] = true;
    tell(player, ECHO[t.echo], `(${count(ws.echoes)} of 12 echoes)`);
  } else if (t.kin !== undefined) {
    ws.kin[t.kin].who = player.id;
    say(player, ws.elderMet ? 'A LOST LITTLE ONE OF THE HUSHED! IT TAKES YOUR HAND. LEAD IT TO THE SPIRE' : 'A SMALL GLOWING CREATURE, LOST. IT FOLLOWS YOU. (TAKE IT TO THE GREAT SPIRE IN THE CITY)');
  } else if (t.drive) {
    ws.installed += ws.carried;
    ws.carried = 0;
    if (ws.installed >= 5 && !ws.done) {
      ws.done = true;
      tell(player, 'The fifth core clunks into the drive. It catches, roars, and the whole ship shakes awake.', 'Behind you the dunes are coming apart in silence. Get to the pilot seat and GO.');
    } else say(player, `CORES IN THE DRIVE: ${ws.installed}/5`);
  } else if (t.stone !== undefined) {
    tell(player, 'An ANCHOR STONE, dead and grey. Something could hold this world here by it.', `It answers only to someone who carries the Hushed's lantern and all 12 echoes. (${count(ws.echoes)}/12)`);
  }
}

export const nullWorld = {
  name: 'Null',
  mapW: MW,
  mapH: MH,
  pad: PAD,
  create,
  solid,

  arrive(state, ws, player) {
    Object.assign(player, { inside: -1, deletedT: 0 });
    tell(player, 'NULL: grey sand, grey dunes, grey sky. Not a sound. Then, a little way off, a patch of sand flickers... and is simply GONE.',
      'Lights shine from a city. And five ESCAPE CORES lie out in the dunes, before there is no sand left to walk on.');
  },

  walked(state, ws, player) {
    player.inside ??= -1;
    if (player.deletedT > 0) player.deletedT--;
    if (player.souped > 0) player.souped--;
    if (player.inside >= 0) {
      if (player.y > ROOM_Y + ROOM_H - 26 && Math.abs(player.x - (ROOM_X + ROOM_W / 2)) < 40) {
        Object.assign(player, player.back);
        player.inside = -1;
      }
      return;
    }
    if (inRoomArea(player.x, player.y)) {
      const [x, y] = geo(ws.flip).spire;
      Object.assign(player, { x: x + 60, y: y + 120 });
    }
    if (!(player.deletedT > 0) && isVoid(ws, player.x, player.y + 4, state.tick)) remove(state, ws, player, 'THE SAND UNDER YOU WAS DELETED');
  },

  tick(state, ws, everyone) {
    ws.now = state.tick;
    City.tick(ws, everyone);
    const out = everyone.filter(p => !(p.inside >= 0));
    if (everyone.length === 0) return;
    ws.clock++;
    const G = geo(ws.flip), cores = count(ws.coreGot);
    if (!ws.done && !ws.saved && out.length && --ws.spawnT <= 0) {
      ws.spawnT = Math.max(25, 110 - cores * 16 - Math.floor(ws.clock / 600));
      if (ws.lantern) ws.spawnT = Math.floor(ws.spawnT * 3 / 2);
      const p = out[Math.floor(nextRandom(state) * out.length)];
      const a = nextRandom(state) * Math.PI * 2;
      let d = 200 + nextRandom(state) * 1100;
      if (Math.floor(nextRandom(state) * (7 - Math.min(4, cores))) === 0) d = nextRandom(state) * 60; // right where you stand
      spawnHole(state, ws, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d * 0.8, 40 + nextRandom(state) * (90 + cores * 40), 110);
    }
    if (ws.clock % 100 === 0) ws.holes = ws.holes.filter(h => everyone.some(p => Math.hypot(h.x - p.x, h.y - p.y) <= 4000));
    if (!ws.saved && ws.rot < ROT_FULL && ++ws.rot === ROT_FULL) (state.deeds ??= {}).null_world = 'hurt';
    rescue(state, ws, out);

    for (const n of ws.nulls) {
      let p = null, d = Infinity;
      for (const o of out) {
        const to = Math.hypot(o.x - n.x, o.y - n.y);
        if (to < d) { d = to; p = o; }
      }
      n.phase += 0.02;
      const chasing = p && d < 900, speed = chasing ? 1.1 + cores * 0.15 : 0.4;
      const dx = p ? p.x - n.x : 0, dy = p ? p.y - n.y : 0, l = Math.max(1, Math.hypot(dx, dy));
      n.x += chasing ? dx / l * speed : Math.cos(n.phase) * speed;
      n.y += chasing ? dy / l * speed : Math.sin(n.phase * 0.7) * speed;
      if (p && Math.hypot(n.x - ws.home.x, n.y - ws.home.y) < SAFE + 60) { n.x -= dx / l * 4; n.y -= dy / l * 4; }
      if (inTown(G, n.x, n.y, 60)) {
        const tx = n.x - G.spire[0], ty = n.y - G.spire[1], td = Math.max(1, Math.hypot(tx, ty));
        n.x += tx / td * 4;
        n.y += ty / td * 4;
      }
      n.x = Math.round(n.x * 10) / 10;
      n.y = Math.round(n.y * 10) / 10;
      if (++n.t > 45 && d < 1800) { n.t = 0; spawnHole(state, ws, n.x, n.y, 26, 25); }
      if (p && d < 26 && !(p.deletedT > 0)) remove(state, ws, p, 'A NULL CAUGHT YOU');
    }

    ws.kin.forEach((k, i) => {
      if (ws.kinHome[i] || !k.who) return;
      const p = everyone.find(o => o.id === k.who);
      if (!p) { k.who = 0; return; }
      if (p.inside >= 0) return;
      const d = Math.hypot(p.x - k.x, p.y - k.y);
      if (d > 50) {
        const speed = Math.min(7, (d - 40) * 0.08);
        k.x = Math.round((k.x + (p.x - k.x) / d * speed) * 10) / 10;
        k.y = Math.round((k.y + (p.y - k.y) / d * speed) * 10) / 10;
      }
      if (!inTown(G, k.x, k.y) && isVoid(ws, k.x, k.y, state.tick)) {
        Object.assign(k, { who: 0, x: clampX(k.x + 200), y: clampY(k.y + 120) });
        say(p, 'THE LITTLE ONE JUMPED BACK FROM THE NOTHING! GO BACK FOR IT');
      }
      if (Math.hypot(k.x - G.spire[0], k.y - G.spire[1]) < 320) {
        ws.kinHome[i] = true;
        k.who = 0;
        const n = count(ws.kinHome);
        say(p, `HOME! (${n}/4)  ${n >= 4 ? 'TELL ELDER MARROW AT THE SPIRE' : 'THE TOWN CHEERS, VERY QUIETLY'}`);
      }
    });
  },

  target(state, ws, player) {
    return pick(state, ws, player);
  },

  speed: (ws, player) => (player.souped > 0 ? 1.3 : 1),

  use,

  objectives(ws) {
    const home = count(ws.kinHome), echoes = count(ws.echoes);
    const rows = [[home >= 4 ? 'THE LOST LITTLE ONES: ALL HOME' : `BRING THE HUSHED'S 4 LOST LITTLE ONES TO THE SPIRE (${home}/4)`, home >= 4]];
    if (home < 4) rows.push([`THE CITY IS ${ws.flip ? 'SOUTH' : 'NORTH'} OF YOUR SHIP. ONE HIDES IN EACH FAR CORNER OF IT`, false, true]);
    rows.push([`ESCAPE: 5 CORES FOR YOUR DRIVE (${ws.installed}/5)`, ws.done, true], [`ECHOES IN THE RUINS (${echoes}/12)`, echoes >= 12, true]);
    if (ws.lantern) rows.push([ws.saved ? 'NULL IS SAVED' : `SAVE NULL (HARD): ECHOES ${echoes}/12, ANCHORS ${count(ws.anchored)}/4, THEN THE SPIRE`, ws.saved, true]);
    const c = City.city(ws), lit = c.lamps.filter(Boolean).length;
    if (ws.elderMet) rows.push([`CITY: LANTERNS LIT ${lit}/${City.LAMPS}   GLASS ${c.glass}`, lit >= City.LAMPS, true]);
    return rows;
  },

  /** Where the next thing to do is, for the arrow: [x, y, name], or null. */
  next(ws, player) {
    if (player.inside >= 0) return null;
    const G = geo(ws.flip), spire = [G.spire[0], G.spire[1] + 70];
    if (!ws.elderMet) return [...spire, 'LIGHTS?'];
    const following = ws.kin.some((k, i) => k.who && !ws.kinHome[i]);
    if (following) return [...spire, 'THE SPIRE'];
    let best = null;
    ws.kin.forEach((k, i) => {
      if (!ws.kinHome[i] && (!best || Math.hypot(k.x - player.x, k.y - player.y) < Math.hypot(best.x - player.x, best.y - player.y))) best = k;
    });
    if (best) return [best.x, best.y, 'A LOST LITTLE ONE'];
    if (!ws.lantern) return [...spire, 'ELDER MARROW'];
    return null;
  },

  music(ws, player) {
    if (player?.inside >= 0) return 'null_home';
    if (!player) return 'null';
    const G = geo(ws.flip);
    if (inTown(G, player.x, player.y, 300)) return 'null_city';
    const ruin = G.ruins.some(ru => Math.abs(player.x - ru[0] - ru[2] / 2) < ru[2] / 2 + 350 && Math.abs(player.y - ru[1] - ru[3] / 2) < ru[3] / 2 + 350);
    return ruin ? 'null_ruins' : 'null';
  },
};
