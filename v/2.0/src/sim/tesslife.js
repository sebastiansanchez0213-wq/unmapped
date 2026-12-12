// TESSERON'S WILDLIFE (web only): a food web that goes on without you, in x, y and W.
//   SHEETBACKS graze the blooms in herds, raise calves and flee hunters.
//   FOLD STALKERS hunt them from further along W, where a herd cannot see them, then slide in to strike.
//   LATTICE CRABS clean up what is left, and a bloom grows back where they have fed.
//   SPARK DRIFTERS carry pollen: they bring eaten blooms back.
//   DUNE FOLDERS live in burrows and escape by folding away along W.
// Plain JSON in ws.life = {beasts: [[x, y, w, kind, home, hunger, doing, timer, face]], bones: [[x, y, w, bites]]}.
// No drawing, no input.

import { JavaRandom, nextRandom } from './rng.js';

export const SHEETBACK = 0, CALF = 1, STALKER = 2, CRAB = 3, DRIFTER = 4, FOLDER = 5;
export const IDLE = 0, SEEK = 1, FLEE = 2, EAT = 3, STRIKE = 4, HIDE = 5;
export const KIND_NAME = ['A SHEETBACK', 'A SHEETBACK CALF', 'A FOLD STALKER', 'A LATTICE CRAB', 'A SPARK DRIFTER', 'A DUNE FOLDER'];

const HERDS = 14, HERD = 5, HERD_MAX = 7, STALKERS = 12, CRABS = 28, DRIFTERS = 34, FOLDERS = 28;
const tenth = v => Math.round(v * 10) / 10;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrapW = w => tenth(clamp(w, 0, 100));

const made = new WeakMap();
/** Where things live: spots among the blooms, the same every visit. */
export function homes(G, keep) {
  let list = made.get(G);
  if (list) return list;
  const r = new JavaRandom(555);
  list = [];
  for (let tries = 0; list.length < HERDS + STALKERS + CRABS + DRIFTERS + FOLDERS && tries < 4000; tries++) {
    const b = G.blooms[r.nextInt(G.blooms.length)], w = 15 + r.nextInt(70);
    if (!keep || keep(b[0], b[1])) list.push([Math.round(b[0]), Math.round(b[1]), w]);
  }
  // the first herd and a few others are close to where you land
  made.set(G, list);
  return list;
}

const born = (h, k, kind, home, spread) => [tenth(h[0] + Math.cos(k * 2.4) * spread), tenth(h[1] + Math.sin(k * 2.4) * spread), wrapW(h[2] + (k % 3) - 1), kind, home, (k * 17) % 40, IDLE, 0, 1];

export function ensure(ws, G, keep) {
  if (ws.life) return ws.life;
  const list = homes(G, keep), beasts = [];
  let at = 0;
  for (let h = 0; h < HERDS; h++, at++) for (let k = 0; k < HERD; k++) beasts.push(born(list[at], k, k === 4 ? CALF : SHEETBACK, at, 60));
  for (const [kind, n] of [[STALKER, STALKERS], [CRAB, CRABS], [DRIFTER, DRIFTERS], [FOLDER, FOLDERS]]) {
    for (let k = 0; k < n; k++, at++) beasts.push(born(list[at % list.length], k, kind, at % list.length, kind === STALKER ? 220 : 40));
  }
  return (ws.life = { beasts, bones: [] });
}

/** The nearest of `list` (each [x, y, ...]) that passes, within `reach`. */
function nearest(list, x, y, reach, test) {
  let best = null, bd = reach;
  for (const o of list) {
    if (test && !test(o)) continue;
    const d = Math.abs(o[0] - x) + Math.abs(o[1] - y);
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}
function bloomNear(G, ws, x, y, reach, eaten) {
  let best = -1, bd = reach;
  for (let k = 0; k < G.blooms.length; k++) {
    const b = G.blooms[k], d = Math.abs(b[0] - x) + Math.abs(b[1] - y);
    if (d < bd && !!ws.eaten[k] === eaten) { bd = d; best = k; }
  }
  return best;
}

export function tickLife(state, ws, G, out, move, keep) {
  const life = ensure(ws, G, keep), list = homes(G, keep), tick = state.tick;
  const random = () => nextRandom(state);
  const toward = (a, x, y, speed) => {
    const d = Math.hypot(x - a[0], y - a[1]);
    if (d < 1) return 0;
    a[8] = x < a[0] ? -1 : 1;
    move(state, ws, a, (x - a[0]) / d * Math.min(speed, d), (y - a[1]) / d * Math.min(speed, d));
    return d;
  };
  const away = (a, x, y, speed) => toward(a, a[0] * 2 - x, a[1] * 2 - y, speed);
  const drift = (a, i, speed) => move(state, ws, a, Math.cos(tick * 0.006 + i * 2.1) * speed, Math.sin(tick * 0.008 + i * 1.3) * speed);
  let dead = false;

  life.beasts.forEach((a, i) => {
    if (a[6] === -1) return;
    let near = null, nd = 1800;
    for (const p of out) {
      const d = Math.hypot(p.x - a[0], p.y - a[1]);
      if (d < nd) { nd = d; near = p; }
    }
    if (!near) return; // only the ones somebody could come upon are lively
    const kind = a[3], home = list[a[4]];
    if (a[7] > 0) a[7]--;

    if (kind === SHEETBACK || kind === CALF) {
      a[5] = Math.min(100, a[5] + 0.025);
      const hunter = nearest(life.beasts, a[0], a[1], 420, o => o[3] === STALKER && o[6] !== EAT && Math.abs(o[2] - a[2]) < 18);
      if (hunter) { // the herd can only flee what is near it in W too
        a[6] = FLEE;
        away(a, hunter[0], hunter[1], kind === CALF ? 1.9 : 1.6);
        return;
      }
      if (a[6] === FLEE) a[6] = IDLE;
      if (kind === CALF) { // calves stay by a grown one
        const adult = nearest(life.beasts, a[0], a[1], 900, o => o[3] === SHEETBACK && o[4] === a[4] && o[6] !== -1);
        if (adult && Math.hypot(adult[0] - a[0], adult[1] - a[1]) > 50) toward(a, adult[0], adult[1], 1.1);
        else drift(a, i, 0.25);
        if (adult) a[2] = wrapW(a[2] + clamp(adult[2] - a[2], -0.2, 0.2));
        return;
      }
      if (a[6] === EAT) {
        if (!a[7]) a[6] = IDLE;
        return;
      }
      if (a[5] > 35) {
        if ((tick + i) % 40 === 0 || a[6] !== SEEK) {
          const k = bloomNear(G, ws, a[0], a[1], 700, false);
          a[6] = k < 0 ? IDLE : SEEK;
        }
        const k = bloomNear(G, ws, a[0], a[1], 700, false);
        if (k >= 0) {
          const b = G.blooms[k];
          if (toward(a, b[0], b[1], 0.8) < 20) {
            ws.eaten[k] = tick + 2400;
            Object.assign(a, { 5: Math.max(0, a[5] - 35), 6: EAT, 7: 120 });
          }
          return;
        }
        if (a[5] >= 100 && random() < 0.002) { // nothing left to graze
          a[6] = -1;
          dead = true;
          life.bones.push([a[0], a[1], a[2], 3]);
        }
      }
      if (Math.hypot(home[0] - a[0], home[1] - a[1]) > 260) toward(a, home[0], home[1], 0.6);
      else drift(a, i, 0.3);
      a[2] = wrapW(a[2] + clamp(home[2] - a[2], -0.05, 0.05));
      return;
    }

    if (kind === STALKER) {
      if (a[6] === EAT) { // fed: it lies up for a while
        if (!a[7]) a[6] = IDLE;
        return;
      }
      // you, in its slice and close: it folds away
      if (nd < 110 && Math.abs(near.w - a[2]) < 12) {
        a[6] = HIDE;
        a[7] = 160;
      }
      if (a[6] === HIDE) {
        a[2] = wrapW(a[2] + (a[2] > near.w ? 0.9 : -0.9));
        away(a, near.x, near.y, 1.4);
        if (!a[7]) a[6] = IDLE;
        return;
      }
      a[5] = Math.min(100, a[5] + 0.05);
      const prey = a[5] > 30 && nearest(life.beasts, a[0], a[1], 1000, o => (o[3] === SHEETBACK || o[3] === CALF) && o[6] !== -1);
      if (!prey) {
        a[6] = IDLE;
        if (Math.hypot(home[0] - a[0], home[1] - a[1]) > 600) toward(a, home[0], home[1], 0.7);
        else drift(a, i, 0.6);
        return;
      }
      const d = Math.hypot(prey[0] - a[0], prey[1] - a[1]);
      if (d > 90 && a[6] !== STRIKE) { // stalking: out of the herd's sight, further along W
        a[6] = SEEK;
        const lurk = prey[2] > 50 ? prey[2] - 32 : prey[2] + 32;
        a[2] = wrapW(a[2] + clamp(lurk - a[2], -0.5, 0.5));
        toward(a, prey[0], prey[1], 1.2);
      } else { // the strike: slide into its slice
        a[6] = STRIKE;
        a[2] = wrapW(a[2] + clamp(prey[2] - a[2], -1.4, 1.4));
        toward(a, prey[0], prey[1], 2.5);
        if (d < 24 && Math.abs(prey[2] - a[2]) < 5) {
          prey[6] = -1;
          dead = true;
          life.bones.push([prey[0], prey[1], prey[2], prey[3] === CALF ? 2 : 4]);
          Object.assign(a, { 5: 0, 6: EAT, 7: 900 });
        } else if (d > 500) a[6] = IDLE;
      }
      return;
    }

    if (kind === CRAB) {
      if (nd < 90 && Math.abs(near.w - a[2]) < 12) { a[6] = HIDE; a[7] = 60; }
      if (a[6] === HIDE) { if (!a[7]) a[6] = IDLE; return; }
      const bone = nearest(life.bones, a[0], a[1], 900);
      if (!bone) { a[6] = IDLE; drift(a, i, 0.45); return; }
      a[2] = wrapW(a[2] + clamp(bone[2] - a[2], -0.3, 0.3));
      if (toward(a, bone[0], bone[1], 0.9) < 22) {
        a[6] = EAT;
        if ((tick + i) % 90 === 0 && bone[3] > 0 && --bone[3] === 0) {
          const k = bloomNear(G, ws, bone[0], bone[1], 500, true); // and something grows there again
          if (k >= 0) delete ws.eaten[k];
        }
      } else a[6] = SEEK;
      return;
    }

    if (kind === DRIFTER) {
      if (a[6] === EAT) {
        if (!a[7]) a[6] = IDLE;
        return;
      }
      const k = bloomNear(G, ws, a[0], a[1], 800, true);
      if (k >= 0) {
        const b = G.blooms[k];
        a[6] = SEEK;
        if (toward(a, b[0] + Math.sin(tick * 0.1 + i) * 8, b[1], 1.3) < 16) {
          delete ws.eaten[k];
          a[6] = EAT;
          a[7] = 150;
        }
      } else {
        a[6] = IDLE;
        if (Math.hypot(home[0] - a[0], home[1] - a[1]) > 400) toward(a, home[0], home[1], 0.8);
        else drift(a, i, 1);
      }
      a[2] = wrapW(a[2] + Math.sin(tick * 0.01 + i) * 0.12);
      return;
    }

    // a dune folder: up out of its burrow, and gone along W at the first fright
    const fright = (nd < 150 && Math.abs(near.w - a[2]) < 14) || nearest(life.beasts, a[0], a[1], 200, o => o[3] === STALKER && Math.abs(o[2] - a[2]) < 14);
    if (fright && a[6] !== HIDE) { a[6] = HIDE; a[7] = 220; a[8] = a[2] >= (near.w ?? 50) ? 1 : -1; }
    if (a[6] === HIDE) {
      if (a[7] > 160) a[2] = wrapW(a[2] + a[8] * 0.6);
      if (!a[7]) a[6] = IDLE;
      return;
    }
    a[2] = wrapW(a[2] + clamp(home[2] - a[2], -0.3, 0.3));
    a[6] = Math.floor((tick + i * 97) / 420) % 3 === 0 ? IDLE : EAT; // looking about, or head down
  });

  if (dead) life.beasts = life.beasts.filter(a => a[6] !== -1);
  if (life.bones.length > 14) life.bones.splice(0, life.bones.length - 14);
  life.bones = life.bones.filter(b => b[3] > 0);

  // calves grow, more are born to well-fed herds, and an empty home is settled again
  if (tick % 900 === 0) {
    for (const a of life.beasts) if (a[3] === CALF && random() < 0.3) a[3] = SHEETBACK;
    for (let h = 0; h < HERDS; h++) {
      const herd = life.beasts.filter(a => (a[3] === SHEETBACK || a[3] === CALF) && a[4] === h);
      if (!herd.length) {
        for (let k = 0; k < 2; k++) life.beasts.push(born(list[h], k, SHEETBACK, h, 60));
      } else if (herd.length < HERD_MAX) {
        const parents = herd.filter(a => a[3] === SHEETBACK && a[5] < 60);
        if (parents.length >= 2 && random() < 0.25) life.beasts.push([parents[0][0] + 20, parents[0][1], parents[0][2], CALF, h, 0, IDLE, 0, 1]);
      }
    }
  }
}

/** What E would watch: the nearest creature in your slice, or null. */
export function watchable(ws, player) {
  if (!ws.life) return null;
  const W = player.w ?? 50;
  return nearest(ws.life.beasts, player.x, player.y, 90, a => Math.abs(a[2] - W) < 9);
}

/** What it is up to, in words. */
export function watch(ws, a) {
  const kind = a[3], doing = a[6];
  const herd = ws.life.beasts.filter(o => (o[3] === SHEETBACK || o[3] === CALF) && o[4] === a[4]).length;
  const what = kind === SHEETBACK ? (doing === FLEE ? 'RUNNING FROM A HUNTER' : doing === EAT ? 'GRAZING A PRISM BLOOM' : a[5] > 35 ? 'HUNGRY, LOOKING FOR A BLOOM' : `CHEWING IT OVER. HERD OF ${herd}`)
    : kind === CALF ? 'STAYING CLOSE TO THE GROWN ONES'
      : kind === STALKER ? (doing === EAT ? 'FULL AND RESTING' : doing === SEEK ? 'STALKING FROM FURTHER ALONG W' : doing === STRIKE ? 'SLIDING IN TO STRIKE' : 'ON THE PROWL')
        : kind === CRAB ? (doing === HIDE ? 'TUCKED INTO ITS SHELL' : doing === EAT ? 'CLEANING THE BONES' : 'SCUTTLING ABOUT')
          : kind === DRIFTER ? (doing === EAT ? 'DUSTING A BLOOM BACK TO LIFE' : 'CARRYING POLLEN')
            : doing === HIDE ? 'FOLDING AWAY' : doing === EAT ? 'NOSE DOWN IN THE SAND' : 'WATCHING YOU FROM ITS BURROW';
  return `${KIND_NAME[kind]}: ${what}`;
}
